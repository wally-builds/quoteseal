import assert from "node:assert/strict";
import { test } from "node:test";
import { sealMemo, parseMemo, verifyTx } from "../scripts/seal.js";

const H = "a".repeat(64);
test("memo round trip", () => {
  const m = sealMemo(H, "PI-2026-001");
  assert.equal(m, `quoteseal:v1:${H}:PI-2026-001`);
  assert.deepEqual(parseMemo(m), { hash: H, ref: "PI-2026-001" });
  assert.ok(Buffer.byteLength(sealMemo(H, "x".repeat(200))) <= 256);
});
test("bad hash refused", () => assert.throws(() => sealMemo("xyz")));
test("verifyTx reads hybrid proof", async () => {
  const fake = (async () => new Response(JSON.stringify({
    tx: { body: { memo: `quoteseal:v1:${H}`, messages: [{ from_address: "qor1abc" }], extension_options: [{ "@type": "/qorechain.pqc.v1.PQCHybridSignature" }] } },
    tx_response: { height: "42", events: [{ type: "pqc_hybrid_verify", attributes: [{ key: "status", value: "verified" }] }] },
  }))) as typeof fetch;
  const r = await verifyTx("AB", fake);
  assert.equal(r.hybrid, true); assert.equal(r.verified, true); assert.equal(r.signer, "qor1abc");
});
