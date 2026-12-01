#!/usr/bin/env bash
# Runs the full on-chain proof on the QoreChain testnet after the account has test QOR.
set -euo pipefail
npm run -s window status
npm run -s window register || true
sleep 6
npm run -s seal -- file samples/PI-2026-001.txt PI-2026-001 | tee /tmp/seal.out
TX=$(grep '^tx:' /tmp/seal.out | awk '{print $2}')
sleep 6
npm run -s seal -- verify "$TX"
npm run -s window open
sleep 12
npx hardhat ignition deploy ignition/modules/QuoteSeal.ts --network qorechainTestnet | tee /tmp/deploy.out
ADDR=$(grep -oE '0x[0-9a-fA-F]{40}' /tmp/deploy.out | tail -1)
npm run -s evm-seal -- "$ADDR" samples/PI-2026-001.txt PI-2026-001
