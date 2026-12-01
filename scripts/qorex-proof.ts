/**
 * qorex-proof.ts - registration step 4 ("Send the proof by hand") without the QoreX app.
 *
 *   npm run qorex-proof -- "<memo shown on build.qorechain.io/register>"
 *
 * Sends exactly 0.000001 QOR (1 uqor) from the project account to itself on testnet
 * qorechain-diana, with the given memo, signed in hybrid mode (secp256k1 + ML-DSA-87),
 * which is what the register page checks (self-send, amount 1 uqor, exact memo, hybrid sig).
 * Prereqs: account funded from the faucet (>= ~0.2 QOR) and `npm run window register` done once.
 * Prints only the tx hash; never prints keys.
 */
import { StargateClient } from "@cosmjs/stargate";
import { EthNativeSigner, isValidRecoveryCode, unifiedAccountFromSeed, deriveUnifiedAccount, type UnifiedAccount } from "@qorechain/sdk";

const NET = { chainId: "qorechain-diana", rest: "https://api-testnet.qore.host", rpc: "https://rpc-testnet.qore.host" };
const FEE = { amount: [{ denom: "uqor", amount: "100000" }], gas: "800000" };

async function account(): Promise<UnifiedAccount> {
  const mnemonic = process.env.QORE_MNEMONIC?.trim();
  if (mnemonic) return deriveUnifiedAccount(mnemonic, 0);
  const key = process.env.PRIVATE_KEY?.trim();
  const rc = process.env.QORE_PQC_RECOVERY_CODE?.trim();
  if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key) || !rc || !isValidRecoveryCode(rc)) throw new Error("Set PRIVATE_KEY and QORE_PQC_RECOVERY_CODE in .env");
  return unifiedAccountFromSeed(Uint8Array.from(Buffer.from(key.slice(2), "hex")), { recoveryCode: rc });
}

async function main(): Promise<void> {
  const memo = process.argv[2];
  if (!memo) throw new Error('usage: npm run qorex-proof -- "<memo>"');
  const acc = await account();
  const res0 = await fetch(`${NET.rest}/cosmos/auth/v1beta1/accounts/${acc.cosmos}`);
  if (res0.status === 404) throw new Error(`${acc.cosmos} not on chain yet: claim test QOR from the faucet first`);
  const body = (await res0.json()) as any;
  const a = body.account?.base_account ?? body.account ?? {};
  const signer = new EthNativeSigner(acc, { signMode: "hybrid", rest: NET.rest });
  const transport = await StargateClient.connect(NET.rpc);
  try {
    const res = await signer.signAndBroadcast(transport, {
      chainId: NET.chainId, accountNumber: BigInt(a.account_number ?? "0"), sequence: BigInt(a.sequence ?? "0"), fee: FEE, memo,
      messages: [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value: { fromAddress: acc.cosmos, toAddress: acc.cosmos, amount: [{ denom: "uqor", amount: "1" }] } }],
    });
    if (res.code !== 0) throw new Error(`chain refused: code ${res.code} ${res.rawLog ?? ""}`);
    console.log(`address: ${acc.cosmos}`);
    console.log(`tx:      ${res.transactionHash}`);
  } finally {
    transport.disconnect();
  }
}

main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
