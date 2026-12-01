# QoreChain Build Before Q-Day: Quantum Pass submission sheet

Deadline: **2026-12-02 23:59 UTC (2026-12-03 07:59 Beijing)**. Only commits dated 2026-11-04 or later count.

## Registration (build.qorechain.io)
Registration is complete only when GitHub, X and a QoreX testnet address are all connected.

## Project form
- **Project name:** QuoteSeal
- **Level:** Quantum Pass (solo)
- **Tagline:** Post-quantum seals for trade documents. Prove a quotation or invoice is the exact file the supplier issued.
- **Description:** Invoice-tampering fraud hits cross-border buyers. QuoteSeal works like this:
  - The supplier connects QoreX.
  - The supplier fingerprints a quotation or PI in the browser (SHA-256; the file never leaves the page).
  - The fingerprint is sealed in a QoreX-sent, hybrid-signed (secp256k1 + ML-DSA-87) transaction.
  - The buyer drops in the file they received plus the tx hash. The app reads the chain and shows the PQCHybridSignature extension, the pqc_hybrid_verify verdict, and whether the file matches.
  - An EVM QuoteSeal registry contract, deployed through a hybrid-opened window, adds an on-contract lookup.
- **Repo:** https://github.com/wally-builds/quoteseal (public, MIT)
- **Live demo:** https://quoteseal.tariffdata.workers.dev
- **Video (≤3 min):** media/quoteseal-demo.mp4 (≈1:49). Upload to YouTube (unlisted is fine) and paste the link.
- **Featured image:** media/featured.png (1200×630)
- **Testnet addresses:**
  - QoreX address: the address the browser creates
  - CLI address: qor102uap0wr77sv254nwpu6zfy2wxq2sgzwxk6p7j
  - Contract address: from TESTNET.md after deployment
- **AI-native:** tick it. AI_USAGE.md is in the repo.
- **Region:** Asia-Pacific (China)
- After saving, press **Check again**.
