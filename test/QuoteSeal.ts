import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { keccak256, toHex, zeroHash } from "viem";

describe("QuoteSeal", async () => {
  const { viem } = await network.connect();
  const [alice, bob] = await viem.getWalletClients();
  const doc = keccak256(toHex("PI-2026-001 sachet water line FOB Guangzhou"));

  it("seals a document and returns it on verify", async () => {
    const qs = await viem.deployContract("QuoteSeal");
    await viem.assertions.emit(qs.write.seal([doc, "PI-2026-001"]), qs, "Sealed");
    const [sealer, sealedAt, ref] = (await qs.read.verify([doc])) as readonly [string, bigint, string];
    assert.equal(sealer.toLowerCase(), alice.account.address.toLowerCase());
    assert.ok(sealedAt > 0n);
    assert.equal(ref, "PI-2026-001");
    assert.equal(await qs.read.sealCount([alice.account.address]), 1n);
  });

  it("refuses to seal the same document twice", async () => {
    const qs = await viem.deployContract("QuoteSeal");
    await qs.write.seal([doc, "first"]);
    await viem.assertions.revertWithCustomError(
      qs.write.seal([doc, "second"], { account: bob.account }),
      qs,
      "AlreadySealed",
    );
  });

  it("refuses an empty hash and a long reference", async () => {
    const qs = await viem.deployContract("QuoteSeal");
    await viem.assertions.revertWithCustomError(qs.write.seal([zeroHash, "x"]), qs, "EmptyHash");
    await viem.assertions.revertWithCustomError(qs.write.seal([doc, "x".repeat(65)]), qs, "RefTooLong");
  });

  it("returns the zero address for an unknown document", async () => {
    const qs = await viem.deployContract("QuoteSeal");
    const [sealer] = (await qs.read.verify([keccak256(toHex("never sealed"))])) as readonly [string, bigint, string];
    assert.equal(sealer, "0x0000000000000000000000000000000000000000");
  });
});
