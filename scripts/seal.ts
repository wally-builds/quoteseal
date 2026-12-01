/**
 * seal.ts - QuoteSeal on QoreChain's native lane.
 *
 *   npm run seal -- file <path> [ref]   hash a document and seal it in a hybrid-signed tx
 *   npm run seal -- hash <sha256> [ref] seal a hash you already have
 *   npm run seal -- verify <txHash>     read the tx back: memo, PQCHybridSignature, pqc_hybrid_verify
 *
 * The seal is a 1 uqor MsgSend to yourself whose memo is
 *   quoteseal:v1:<sha256 hex>:<ref>
 * signed with BOTH the classical secp256k1 key and the ML-DSA-87 key. The chain
 * checks both and emits pqc_hybrid_verify. Account setup is the same as `npm run window`.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { StargateClient } from "@cosmjs/stargate";
import { EthNativeSigner, isValidRecoveryCode, unifiedAccountFromSeed, deriveUnifiedAccount, type UnifiedAccount } from "@qorechain/sdk";

const NET = { chainId: "qorechain-diana", rest: "https://api-testnet.qore.host", rpc: "https://rpc-testnet.qore.host" };
const EXPLORER = "https://explore.qore.network";
const FEE = { amount: [{ denom: "uqor", amount: "100000" }], gas: "800000" };

export function sealMemo(sha256Hex: string, ref = ""): string {
  if (!/^[0-9a-f]{64}$/.test(sha256Hex)) throw new Error("hash must be 64 lowercase hex characters (SHA-256)");
  const clean = ref.replace(/[^A-Za-z0-9._\-/ ]/g, "").slice(0, 64);
  return `quoteseal:v1:${sha256Hex}${clean ? ":" + clean : ""}`;
}

export function parseMemo(memo: string): { hash: string; ref: string } | null {
  const m = /^quoteseal:v1:([0-9a-f]{64})(?::(.*))?$/.exec(memo ?? "");
  return m ? { hash: m[1], ref: m[2] ?? "" } : null;
}

async function account(): Promise<UnifiedAccount> {
  const mnemonic = process.env.QORE_MNEMONIC?.trim();
  if (mnemonic) return deriveUnifiedAccount(mnemonic, 0);
  const key = process.env.PRIVATE_KEY?.trim();
  const rc = process.env.QORE_PQC_RECOVERY_CODE?.trim();
  if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key) || !rc || !isValidRecoveryCode(rc)) {
    throw new Error("Set PRIVATE_KEY and QORE_PQC_RECOVERY_CODE (or QORE_MNEMONIC) in .env - see README");
  }
  return unifiedAccountFromSeed(Uint8Array.from(Buffer.from(key.slice(2), "hex")), { recoveryCode: rc });
}

async function seq(address: string): Promise<{ accountNumber: bigint; sequence: bigint }> {
  const res = await fetch(`${NET.rest}/cosmos/auth/v1beta1/accounts/${address}`);
  if (res.status === 404) throw new Error(`${address} is not on chain yet: claim test QOR from the faucet first`);
  if (!res.ok) throw new Error(`account query failed: HTTP ${res.status}`);
  const body = (await res.json()) as { account?: Record<string, unknown> };
  const acc = (body.account?.base_account ?? body.account ?? {}) as Record<string, string>;
  return { accountNumber: BigInt(acc.account_number ?? "0"), sequence: BigInt(acc.sequence ?? "0") };
}

async function sealHash(sha: string, ref: string): Promise<void> {
  const acc = await account();
  const memo = sealMemo(sha, ref);
  const { accountNumber, sequence } = await seq(acc.cosmos);
  const signer = new EthNativeSigner(acc, { signMode: "hybrid", rest: NET.rest });
  const transport = await StargateClient.connect(NET.rpc);
  try {
    const res = await signer.signAndBroadcast(transport, {
      chainId: NET.chainId, accountNumber, sequence, fee: FEE, memo,
      messages: [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value: { fromAddress: acc.cosmos, toAddress: acc.cosmos, amount: [{ denom: "uqor", amount: "1" }] } }],
    });
    if (res.code !== 0) throw new Error(`chain refused the seal: code ${res.code} ${res.rawLog ?? ""}`);
    console.log(`sealed:   ${sha}`);
    console.log(`memo:     ${memo}`);
    console.log(`tx:       ${res.transactionHash}`);
    console.log(`explorer: ${EXPLORER} (testnet) -> search ${res.transactionHash}`);
    console.log(`verify:   npm run seal -- verify ${res.transactionHash}`);
  } finally {
    transport.disconnect();
  }
}

export async function verifyTx(txHash: string, fetchImpl: typeof fetch = fetch): Promise<{ hash: string; ref: string; signer: string; height: string; hybrid: boolean; verified: boolean }> {
  const res = await fetchImpl(`${NET.rest}/cosmos/tx/v1beta1/txs/${txHash.toUpperCase()}`);
  if (!res.ok) throw new Error(`tx ${txHash} not found (HTTP ${res.status})`);
  const body = (await res.json()) as any;
  const memo: string = body.tx?.body?.memo ?? "";
  const parsed = parseMemo(memo);
  if (!parsed) throw new Error(`tx ${txHash} is not a QuoteSeal (memo: ${JSON.stringify(memo)})`);
  const exts: any[] = [...(body.tx?.body?.extension_options ?? []), ...(body.tx?.body?.non_critical_extension_options ?? [])];
  const hybrid = exts.some((e) => String(e["@type"] ?? "").includes("PQCHybridSignature"));
  const events: any[] = body.tx_response?.events ?? [];
  const verified = events.some((e) => e.type === "pqc_hybrid_verify" && (e.attributes ?? []).some((a: any) => a.key === "status" && a.value === "verified"));
  const signer = body.tx?.body?.messages?.[0]?.from_address ?? "";
  return { ...parsed, signer, height: body.tx_response?.height ?? "", hybrid, verified };
}

async function main(): Promise<void> {
  const [cmd, arg, ref = ""] = process.argv.slice(2);
  if (cmd === "file" && arg) {
    const sha = createHash("sha256").update(readFileSync(arg)).digest("hex");
    return sealHash(sha, ref);
  }
  if (cmd === "hash" && arg) return sealHash(arg.toLowerCase(), ref);
  if (cmd === "verify" && arg) {
    const r = await verifyTx(arg);
    console.log(`document SHA-256: ${r.hash}${r.ref ? `  (ref ${r.ref})` : ""}`);
    console.log(`sealed by:        ${r.signer} at height ${r.height}`);
    console.log(`PQCHybridSignature extension: ${r.hybrid ? "present" : "MISSING"}`);
    console.log(`pqc_hybrid_verify:            ${r.verified ? "verified" : "NOT verified"}`);
    if (!r.hybrid || !r.verified) process.exitCode = 2;
    return;
  }
  console.error("Usage: npm run seal -- file <path> [ref] | hash <sha256> [ref] | verify <txHash>");
  process.exitCode = 1;
}

if (process.argv[1]?.endsWith("seal.ts")) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
