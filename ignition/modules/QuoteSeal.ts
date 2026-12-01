import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("QuoteSealModule", (m) => {
  const quoteSeal = m.contract("QuoteSeal");
  return { quoteSeal };
});
