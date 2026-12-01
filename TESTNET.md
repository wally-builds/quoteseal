# Testnet addresses and proof (qorechain-diana, EVM chain 9800)

All transactions below were sent on 2026-12-01 from the project account and can be checked on the public REST endpoint `https://api-testnet.qore.host` or the explorer `https://explore.qore.network` (testnet).

- Project account: `qor102uap0wr77sv254nwpu6zfy2wxq2sgzwxk6p7j` (EVM `0x7aB9d0bDC3F7a0c552b37079a1248A7180a8204E`), ML-DSA-87 key registered
- Hybrid-signed seal tx (secp256k1 + ML-DSA-87, `pqc_hybrid_verify` = verified, height 11063835): `F52965E9ABDEBC67BB08AA089DFA8265C31DCE4F797A5A5319484624A50E2DB5`
  - sealed document: `samples/PI-2026-001.txt`, SHA-256 `ca016391d3a4506f269032b0aff1cf7e25c3bb5cf9be7483fc6bd04ce62e9411`, ref `PI-2026-001`
- EVM authorisation window opened (hybrid-signed native message): `1C5DC7106421CB9A62818D5566C76E243FDDD512B9F451DC81D6DA1CD749B7ED`
- QuoteSeal registry contract: `0xe261843CeEe2466BCaC0F5e0D33De7C1A44Acb24`
- EVM seal tx (block 11064015, status success): `0x89a759fc0f7f9181326bf51af8af4abb5265ebcfd11875f1144d9863259060d5`
- QoreX link proof (registration): `B80624778E9B73CA29CAB466869130C3D27827AB224E33A4DAA6257481A97E10`

Check it yourself: open https://quoteseal.tariffdata.workers.dev , drop `samples/PI-2026-001.txt` into step 2, paste the seal tx hash into step 4 and press Verify.
