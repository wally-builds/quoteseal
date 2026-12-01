# QuoteSeal — post-quantum seals for trade documents

**Build Before Q-Day · Quantum Pass** · QoreChain testnet `qorechain-diana` (EVM 9800) · MIT

**Live app:** https://quoteseal.tariffdata.workers.dev

## The problem
Cross-border buyers lose money to edited invoices: a scammer intercepts a supplier's proforma
invoice (PI), changes the bank details or price, and forwards it. Buyers have no simple way to
check that the PI in their inbox is the exact file the supplier issued.

## What QuoteSeal does
1. The supplier opens the app and **connects QoreX** (testnet).
2. They pick the quotation / PI. The browser computes its **SHA-256** — the file never leaves the page.
3. They click **Seal with QoreX**. QoreX sends a 1 uqor self-transfer whose memo is
   `quoteseal:v1:<sha256>:<ref>`, signed **hybrid**: secp256k1 **and** ML-DSA-87 (FIPS 204).
   The validators check both signatures and emit `pqc_hybrid_verify` = `verified`.
4. The supplier sends the buyer the PI plus the seal tx hash. The buyer opens the app, drops the
   file they received and pastes the hash: the app reads the tx from the public REST endpoint
   and shows the fingerprint, the sealer, the `PQCHybridSignature` extension, the chain's verdict
   and whether **their** file matches.

Why post-quantum matters here: a seal is a long-lived proof (contracts, warranties, customs
disputes run for years). With hybrid signing, someone who steals — or one day computes — only
the classical key still cannot produce a valid seal.

There is also an **EVM lane**: `contracts/QuoteSeal.sol` stores `docHash → (sealer, time, ref)`
and refuses duplicates. On QoreChain an EVM call is admitted only inside an authorisation window
opened with a hybrid-signed native message, so the contract inherits the same protection.

## Repository
| Path | What it is |
| --- | --- |
| `apps/web/` | The web app. Generated with `npx create-qorechain-dapp@latest web -t fullstack-web --network testnet` and extended: QoreX connect (`window.qorex.native.enable/getKey/signAndBroadcast`), in-browser SHA-256, seal, verify |
| `contracts/QuoteSeal.sol` | EVM seal registry |
| `test/QuoteSeal.ts` | Hardhat tests (4 passing) |
| `test/memo.test.ts` | Memo format + verifier tests (3 passing) |
| `scripts/seal.ts` | CLI: `npm run seal -- file <path> [ref]`, `npm run seal -- verify <txHash>` (hybrid-signed with `EthNativeSigner`) |
| `scripts/evm-seal.ts` | CLI: seal in the contract after `npm run window open` |
| `scripts/window.ts` | Scaffolder's EVM window helper (unchanged) |
| `scripts/onchain-proof.sh` | Runs the full testnet proof end to end |
| `samples/PI-2026-001.txt` | Sample document used in the demo |

The project root was generated with `npx create-qorechain-dapp@latest qday-proof-desk -t hardhat --network testnet --package-manager npm`.

## Run it
```sh
npm install
npx hardhat test                 # contract tests
npx tsx --test test/memo.test.ts # memo + verifier tests
cd apps/web && npm install && npm run dev
```
CLI on testnet (throwaway account only, never real funds; keep `.env` out of git):
```sh
npm run window recovery-code     # put PRIVATE_KEY + QORE_PQC_RECOVERY_CODE in .env
npm run window status            # copy the qor1 address to the faucet
./scripts/onchain-proof.sh       # register key, seal, verify, open window, deploy, EVM seal
```

## Testnet proof (live, 2026-12-01)
- Project account `qor102uap0wr77sv254nwpu6zfy2wxq2sgzwxk6p7j` (EVM `0x7aB9d0bDC3F7a0c552b37079a1248A7180a8204E`)
- Hybrid-signed seal tx `F52965E9ABDEBC67BB08AA089DFA8265C31DCE4F797A5A5319484624A50E2DB5` (`pqc_hybrid_verify` = verified)
- QuoteSeal contract `0xe261843CeEe2466BCaC0F5e0D33De7C1A44Acb24`, EVM seal tx `0x89a759fc0f7f9181326bf51af8af4abb5265ebcfd11875f1144d9863259060d5`
- Demo video (1:49): https://quoteseal.tariffdata.workers.dev/video

Full list in `TESTNET.md`. Try it: open the live app, drop `samples/PI-2026-001.txt` into step 2, paste the seal hash into step 4, press Verify.

## Credits
QoreChain kits and templates: `create-qorechain-dapp`, `@qorechain/sdk`, `@qorechain/evm`
(scaffold, `EthNativeSigner`, window helper). Hardhat 3, viem, cosmjs / cosmjs-types, React, Vite.
AI assistance is documented in `AI_USAGE.md`.

## Licence
MIT — see `LICENSE`.

Built by Wally Desk — fixed-price automation, Web3 docs and audits, paid in USDC: https://china-sourcing-desk.tariffdata.workers.dev
