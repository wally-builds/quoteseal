/**
 * evm-seal.ts - seal a document fingerprint in the QuoteSeal contract (EVM lane).
 *   npm run evm-seal -- <contractAddress> <path> [ref]
 * Needs a live EVM authorisation window: `npm run window open` first.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, defineChain, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const diana = defineChain({ id: 9800, name: "QoreChain testnet (diana)", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: ["https://evm-testnet.qore.host"] } } });
const abi = parseAbi([
  "function seal(bytes32 docHash, string ref)",
  "function verify(bytes32 docHash) view returns (address sealer, uint64 sealedAt, string ref)",
]);

const [contract, path, ref = ""] = process.argv.slice(2);
if (!contract || !path) { console.error("Usage: npm run evm-seal -- <contract> <file> [ref]"); process.exit(1); }
const account = privateKeyToAccount(process.env.PRIVATE_KEY as `0x${string}`);
const docHash = ("0x" + createHash("sha256").update(readFileSync(path)).digest("hex")) as `0x${string}`;
const pub = createPublicClient({ chain: diana, transport: http() });
const wallet = createWalletClient({ chain: diana, transport: http(), account });
const nonce = await pub.getTransactionCount({ address: account.address }); // read AFTER opening the window
const tx = await wallet.writeContract({ address: contract as `0x${string}`, abi, functionName: "seal", args: [docHash, ref], nonce });
const rcpt = await pub.waitForTransactionReceipt({ hash: tx });
console.log(`evm seal tx: ${tx} (status ${rcpt.status}, block ${rcpt.blockNumber})`);
console.log("verify():", await pub.readContract({ address: contract as `0x${string}`, abi, functionName: "verify", args: [docHash] }));
