import { useEffect, useState } from "react";
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";
import { createClient } from "@qorechain/sdk";

// QuoteSeal web app (generated with `create-qorechain-dapp web -t fullstack-web`, then extended).
// Connects the QoreX wallet, fingerprints a trade document in the browser (SHA-256,
// the file never leaves the page) and seals the fingerprint in a hybrid-signed
// (secp256k1 + ML-DSA-87) QoreChain transaction. Anyone can verify a seal by tx hash.

const CHAIN_ID = "qorechain-diana";
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "https://api-testnet.qore.host";
const EXPLORER = "https://explore.qore.network";

type QorexNative = {
  capabilities?: string[];
  enable(chainId: string): Promise<void>;
  getKey(chainId: string): Promise<{ bech32Address: string; algo: string }>;
  signAndBroadcast(req: {
    chainId: string;
    messages: { typeUrl: string; value: Uint8Array }[];
    memo?: string;
    gasLimit?: number;
  }): Promise<{ txHash: string; code: number; height?: number; shield?: string }>;
};
declare global {
  interface Window { qorex?: { native?: QorexNative } }
}

export function sealMemo(sha256Hex: string, ref = ""): string {
  const clean = ref.replace(/[^A-Za-z0-9._\-/ ]/g, "").slice(0, 64);
  return `quoteseal:v1:${sha256Hex}${clean ? ":" + clean : ""}`;
}

async function sha256Hex(file: File): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

interface Verdict { hash: string; ref: string; signer: string; height: string; hybrid: boolean; verified: boolean }

async function verifyTx(txHash: string): Promise<Verdict> {
  const res = await fetch(`${REST_URL}/cosmos/tx/v1beta1/txs/${txHash.trim().toUpperCase()}`);
  if (!res.ok) throw new Error(`Transaction not found (HTTP ${res.status})`);
  const body = await res.json();
  const memo: string = body.tx?.body?.memo ?? "";
  const m = /^quoteseal:v1:([0-9a-f]{64})(?::(.*))?$/.exec(memo);
  if (!m) throw new Error("This transaction is not a QuoteSeal");
  const exts: any[] = [...(body.tx?.body?.extension_options ?? []), ...(body.tx?.body?.non_critical_extension_options ?? [])];
  const events: any[] = body.tx_response?.events ?? [];
  return {
    hash: m[1], ref: m[2] ?? "",
    signer: body.tx?.body?.messages?.[0]?.from_address ?? "",
    height: body.tx_response?.height ?? "",
    hybrid: exts.some((e) => String(e["@type"] ?? "").includes("PQCHybridSignature")),
    verified: events.some((e) => e.type === "pqc_hybrid_verify" && (e.attributes ?? []).some((a: any) => a.key === "status" && a.value === "verified")),
  };
}

const box: React.CSSProperties = { border: "1px solid #ddd", borderRadius: 8, padding: "1rem", marginTop: "1rem" };

export function App(): JSX.Element {
  const client = createClient({ network: "testnet", endpoints: { rest: REST_URL } });
  const [hasQorex, setHasQorex] = useState(false);
  const [address, setAddress] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [hash, setHash] = useState("");
  const [ref, setRef] = useState("");
  const [sealTx, setSealTx] = useState<{ txHash: string; shield?: string } | null>(null);
  const [checkHash, setCheckHash] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [match, setMatch] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setHasQorex(!!window.qorex?.native), 300);
    return () => clearTimeout(t);
  }, []);

  async function run(fn: () => Promise<void>): Promise<void> {
    setError(""); setBusy(true);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }

  const connect = () => run(async () => {
    const q = window.qorex?.native;
    if (!q) throw new Error("QoreX not found. Install the QoreX extension and switch it to testnet (diana).");
    await q.enable(CHAIN_ID);
    const key = await q.getKey(CHAIN_ID);
    setAddress(key.bech32Address);
  });

  const pick = (f: File | null) => run(async () => {
    setFile(f); setSealTx(null); setHash(f ? await sha256Hex(f) : "");
  });

  const seal = () => run(async () => {
    const q = window.qorex?.native;
    if (!q || !address) throw new Error("Connect QoreX first");
    if (!q.capabilities?.includes("signAndBroadcast")) throw new Error("Please update QoreX (signAndBroadcast needed)");
    const value = MsgSend.encode(MsgSend.fromPartial({ fromAddress: address, toAddress: address, amount: [{ denom: "uqor", amount: "1" }] })).finish();
    const res = await q.signAndBroadcast({ chainId: CHAIN_ID, messages: [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value }], memo: sealMemo(hash, ref), gasLimit: 400000 });
    if (res.code !== 0) throw new Error(`Chain refused the seal (code ${res.code})`);
    setSealTx({ txHash: res.txHash, shield: res.shield });
    setCheckHash(res.txHash);
  });

  const verify = () => run(async () => {
    const v = await verifyTx(checkHash);
    setVerdict(v);
    setMatch(hash ? v.hash === hash : null);
  });

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 760, margin: "2rem auto", padding: "0 1rem", lineHeight: 1.5 }}>
      <h1>QuoteSeal</h1>
      <p style={{ color: "#555" }}>
        Post-quantum seals for trade documents. A buyer receives a quotation or proforma invoice;
        the supplier's seal on QoreChain proves the exact file existed, unchanged, and was sealed by an account
        whose key a quantum computer or a stolen classical key alone cannot forge.
        Network <code>{client.network.chainId}</code> &middot; REST <code>{REST_URL}</code>
      </p>

      <section style={box}>
        <h2>1. Connect QoreX</h2>
        {address ? <p>Connected: <code>{address}</code></p> : (
          <button onClick={connect} disabled={busy}>{hasQorex ? "Connect QoreX" : "Connect QoreX (extension not detected yet)"}</button>
        )}
      </section>

      <section style={box}>
        <h2>2. Fingerprint a document</h2>
        <input type="file" onChange={(e) => pick(e.target.files?.[0] ?? null)} aria-label="Document" />
        {file && <p>{file.name} &middot; {file.size} bytes<br />SHA-256 <code style={{ wordBreak: "break-all" }}>{hash}</code></p>}
        <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Reference, e.g. PI-2026-001 (optional)" style={{ width: "100%", padding: "0.4rem" }} />
      </section>

      <section style={box}>
        <h2>3. Seal it (hybrid-signed)</h2>
        <button onClick={seal} disabled={busy || !hash || !address}>Seal with QoreX</button>
        {sealTx && <p>Sealed in <code>{sealTx.txHash}</code> (QoreX shield: <b>{sealTx.shield ?? "n/a"}</b>). Look it up on <a href={EXPLORER} target="_blank" rel="noreferrer">the explorer</a> (testnet).</p>}
      </section>

      <section style={box}>
        <h2>4. Verify a seal</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input value={checkHash} onChange={(e) => setCheckHash(e.target.value)} placeholder="Seal transaction hash" style={{ flex: 1, padding: "0.4rem" }} />
          <button onClick={verify} disabled={busy || !checkHash}>Verify</button>
        </div>
        {verdict && (
          <ul>
            <li>Document SHA-256: <code style={{ wordBreak: "break-all" }}>{verdict.hash}</code>{verdict.ref && <> (ref {verdict.ref})</>}</li>
            <li>Sealed by <code>{verdict.signer}</code> at height {verdict.height}</li>
            <li>PQCHybridSignature extension: <b>{verdict.hybrid ? "present" : "missing"}</b></li>
            <li>Chain verdict pqc_hybrid_verify: <b>{verdict.verified ? "verified" : "not verified"}</b></li>
            {match !== null && <li>Your file {match ? <b style={{ color: "green" }}>matches</b> : <b style={{ color: "#b00020" }}>does NOT match</b>} this seal</li>}
          </ul>
        )}
      </section>

      {error && <p style={{ color: "#b00020" }} role="alert">{error}</p>}
      <p style={{ color: "#777", fontSize: 13, marginTop: "2rem" }}>Testnet only. The document never leaves your browser; only its SHA-256 goes on chain.</p>
    </main>
  );
}
