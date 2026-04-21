require("@nomicfoundation/hardhat-toolbox");
require("./scripts/load-env");

function normalizePrivateKey(privateKey) {
  if (!privateKey || typeof privateKey !== "string") {
    return undefined;
  }

  const trimmed = privateKey.trim();
  if (!trimmed) {
    return undefined;
  }

  const normalized = trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;

  if (!/^0x[0-9a-fA-F]{64}$/.test(normalized)) {
    console.warn("Ignoring invalid PRIVATE_KEY from environment. Expected 32-byte hex with or without 0x prefix.");
    return undefined;
  }

  return normalized;
}

const sepoliaPrivateKey = normalizePrivateKey(process.env.PRIVATE_KEY);

module.exports = {
  solidity: {
    version: "0.8.26",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
      evmVersion: "cancun",
    },
  },
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: sepoliaPrivateKey ? [sepoliaPrivateKey] : [],
    },
  },
};