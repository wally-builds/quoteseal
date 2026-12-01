# AI usage

QuoteSeal was built with an AI coding agent (Muse) working under the direction of the project owner.

- **AI-generated:** the QuoteSeal contract and tests, the memo format, `scripts/seal.ts`, `scripts/evm-seal.ts`,
  `scripts/onchain-proof.sh`, the React app on top of the `fullstack-web` scaffold, README and demo script.
- **Workflow:** the agent read the official Build Before Q-Day docs (Workshop 1, QoreX dApp integration,
  rules, FAQ), scaffolded with `create-qorechain-dapp`, wrote code, ran `hardhat test` and the node tests after
  every change, type-checked, built the web app and deployed it, then ran the testnet proof.
- **Human contribution:** problem choice (edited-invoice fraud in cross-border machinery trade, which the owner
  works in), approval of the scope, registration and submission.
- **Checks kept by hand:** secrets never committed (`.env` in `.gitignore`), testnet-only throwaway account,
  every claim in the README tied to a command whose output was seen.
