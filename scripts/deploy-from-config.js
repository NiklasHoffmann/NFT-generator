const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const {
  isReplicaErc721Profile,
  validateUtilityContractDefinition,
} = require("./utility-standard-profiles");

const DEFAULT_CONFIG_PATH = "./configs/examples/demo-membership.erc721.example.json";

function resolveConfigPath() {
  const inputPath = process.env.TOKEN_CONFIG || DEFAULT_CONFIG_PATH;

  return path.isAbsolute(inputPath)
    ? inputPath
    : path.resolve(process.cwd(), inputPath);
}

function readConfig(configPath) {
  if (!fs.existsSync(configPath)) {
    throw new Error(
      `Config file not found: ${configPath}\n` +
        "Use ./configs/examples/demo-membership.erc721.example.json or pass a path, e.g. npm run deploy -- ./configs/examples/demo-membership.erc721.example.json"
    );
  }

  let parsed;

  try {
    parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    throw new Error(`Invalid JSON in ${configPath}: ${error.message}`);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Config root must be a JSON object.");
  }

  const entries = Array.isArray(parsed.contracts) ? parsed.contracts : parsed.tokens;

  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("Config must contain a non-empty contracts array.");
  }

  return parsed;
}

function requireString(value, fieldName) {
  const normalized = typeof value === "string" ? value.trim() : "";

  if (!normalized) {
    throw new Error(`${fieldName} is required.`);
  }

  return normalized;
}

function optionalString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalAddress(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return hre.ethers.ZeroAddress;
  }

  return requireAddress(value, fieldName);
}

function requireWholeNumberString(value, fieldName) {
  const normalized = String(value ?? "").trim();

  if (!/^\d+$/.test(normalized)) {
    throw new Error(`${fieldName} must be a whole number string.`);
  }

  return normalized;
}

function requireAddress(value, fieldName) {
  const normalized = requireString(value, fieldName);

  if (!hre.ethers.isAddress(normalized)) {
    throw new Error(`${fieldName} is not a valid address.`);
  }

  return normalized;
}

function parseOptionalRoyaltyBps(value, fallbackValue) {
  const source = value ?? fallbackValue;

  if (source === undefined || source === null || source === "") {
    return 0;
  }

  const parsed = Number(source);

  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000) {
    throw new Error("royaltyBps must be an integer between 0 and 10000.");
  }

  return parsed;
}

function parseOptionalDecimals(value) {
  const parsed = value === undefined ? 18 : Number(value);

  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 255) {
    throw new Error("decimals must be an integer between 0 and 255.");
  }

  return parsed;
}

function getEntries(config) {
  return Array.isArray(config.contracts) ? config.contracts : config.tokens;
}

function inferStandard(entry) {
  if (entry && typeof entry === "object" && !Array.isArray(entry)) {
    if (typeof entry.standard === "string" && entry.standard.trim()) {
      return entry.standard.trim().toLowerCase();
    }

    if (Object.hasOwn(entry, "initialSupply")) {
      return "erc20";
    }
  }

  throw new Error("Each contract entry needs a standard or recognizable shape.");
}

function normalizeDisplay(entry) {
  if (!entry.display || typeof entry.display !== "object" || Array.isArray(entry.display)) {
    return undefined;
  }

  const display = {};
  const description = optionalString(entry.display.description);
  const logo = optionalString(entry.display.logo);
  const website = optionalString(entry.display.website);

  if (description) {
    display.description = description;
  }

  if (logo) {
    display.logo = logo;
  }

  if (website) {
    display.website = website;
  }

  return Object.keys(display).length > 0 ? display : undefined;
}

function normalizeErc20(entry, index, defaults) {
  const owner = entry.owner ? requireAddress(entry.owner, `contracts[${index}].owner`) : defaults.owner;
  const recipient = entry.recipient || entry.initialRecipient
    ? requireAddress(entry.recipient || entry.initialRecipient, `contracts[${index}].recipient`)
    : defaults.recipient || owner;

  return {
    standard: "erc20",
    name: requireString(entry.name, `contracts[${index}].name`),
    symbol: requireString(entry.symbol, `contracts[${index}].symbol`),
    decimals: parseOptionalDecimals(entry.decimals),
    initialSupply: requireWholeNumberString(entry.initialSupply, `contracts[${index}].initialSupply`),
    owner,
    recipient,
    display: normalizeDisplay(entry),
  };
}

function normalizeErc721Mints(mints, index, defaults) {
  if (mints === undefined) {
    return [];
  }

  if (!Array.isArray(mints)) {
    throw new Error(`contracts[${index}].mints must be an array.`);
  }

  return mints.map((mint, mintIndex) => {
    if (!mint || typeof mint !== "object" || Array.isArray(mint)) {
      throw new Error(`contracts[${index}].mints[${mintIndex}] must be an object.`);
    }

    return {
      creator: mint.creator
        ? requireAddress(mint.creator, `contracts[${index}].mints[${mintIndex}].creator`)
        : hre.ethers.ZeroAddress,
      to: requireAddress(
        mint.to || mint.recipient || defaults.recipient || defaults.owner,
        `contracts[${index}].mints[${mintIndex}].to`
      ),
      tokenId: requireWholeNumberString(
        mint.tokenId,
        `contracts[${index}].mints[${mintIndex}].tokenId`
      ),
      tokenURI: optionalString(mint.tokenURI),
      feeRecipients: Array.isArray(mint.feeRecipients)
        ? mint.feeRecipients.map((recipient, feeIndex) =>
            requireAddress(
              recipient,
              `contracts[${index}].mints[${mintIndex}].feeRecipients[${feeIndex}]`
            )
          )
        : [],
      feeBps: Array.isArray(mint.feeBps)
        ? mint.feeBps.map((bps, feeIndex) => {
            const parsed = Number(bps);

            if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000) {
              throw new Error(
                `contracts[${index}].mints[${mintIndex}].feeBps[${feeIndex}] must be an integer between 0 and 10000.`
              );
            }

            return parsed;
          })
        : [],
    };
  });
}

function normalizeErc1155Mints(mints, index, defaults) {
  if (mints === undefined) {
    return [];
  }

  if (!Array.isArray(mints)) {
    throw new Error(`contracts[${index}].mints must be an array.`);
  }

  return mints.map((mint, mintIndex) => {
    if (!mint || typeof mint !== "object" || Array.isArray(mint)) {
      throw new Error(`contracts[${index}].mints[${mintIndex}] must be an object.`);
    }

    return {
      to: requireAddress(
        mint.to || mint.recipient || defaults.recipient || defaults.owner,
        `contracts[${index}].mints[${mintIndex}].to`
      ),
      tokenId: requireWholeNumberString(
        mint.tokenId,
        `contracts[${index}].mints[${mintIndex}].tokenId`
      ),
      amount: requireWholeNumberString(
        mint.amount,
        `contracts[${index}].mints[${mintIndex}].amount`
      ),
      tokenURI: optionalString(mint.tokenURI),
    };
  });
}

function normalizeErc721(entry, index, defaults) {
  const owner = entry.owner ? requireAddress(entry.owner, `contracts[${index}].owner`) : defaults.owner;
  const royaltyBps = parseOptionalRoyaltyBps(entry.royaltyBps, defaults.royaltyBps);
  const royaltyReceiver = royaltyBps > 0
    ? requireAddress(
        entry.royaltyReceiver || defaults.royaltyReceiver || owner,
        `contracts[${index}].royaltyReceiver`
      )
    : hre.ethers.ZeroAddress;

  return {
    standard: "erc721",
    profile: optionalString(entry.profile).toLowerCase(),
    name: requireString(entry.name, `contracts[${index}].name`),
    symbol: requireString(entry.symbol, `contracts[${index}].symbol`),
    owner,
    baseTokenURI: optionalString(entry.baseTokenURI),
    contractURI: optionalString(entry.contractURI),
    tokenDataContract: optionalAddress(
      entry.tokenDataContract,
      `contracts[${index}].tokenDataContract`
    ),
    minters: Array.isArray(entry.minters)
      ? entry.minters.map((minter, minterIndex) =>
          requireAddress(minter, `contracts[${index}].minters[${minterIndex}]`)
        )
      : [],
    redeemers: Array.isArray(entry.redeemers)
      ? entry.redeemers.map((redeemer, redeemerIndex) =>
          requireAddress(redeemer, `contracts[${index}].redeemers[${redeemerIndex}]`)
        )
      : [],
    royaltyBps,
    royaltyReceiver,
    mints: normalizeErc721Mints(entry.mints, index, { owner, recipient: defaults.recipient }),
    display: normalizeDisplay(entry),
  };
}

function normalizeErc1155(entry, index, defaults) {
  const owner = entry.owner ? requireAddress(entry.owner, `contracts[${index}].owner`) : defaults.owner;
  const royaltyBps = parseOptionalRoyaltyBps(entry.royaltyBps, defaults.royaltyBps);
  const royaltyReceiver = royaltyBps > 0
    ? requireAddress(
        entry.royaltyReceiver || defaults.royaltyReceiver || owner,
        `contracts[${index}].royaltyReceiver`
      )
    : hre.ethers.ZeroAddress;

  return {
    standard: "erc1155",
    name: requireString(entry.name, `contracts[${index}].name`),
    symbol: optionalString(entry.symbol),
    owner,
    baseURI: optionalString(entry.baseURI),
    contractURI: optionalString(entry.contractURI),
    royaltyBps,
    royaltyReceiver,
    mints: normalizeErc1155Mints(entry.mints, index, { owner, recipient: defaults.recipient }),
    display: normalizeDisplay(entry),
  };
}

function normalizeEntries(config, deployerAddress) {
  const preferDeployerOwner = hre.network.name === "hardhat" || hre.network.name === "localhost";
  const defaultOwner =
    config.defaults?.owner ||
    config.defaultOwner ||
    (preferDeployerOwner ? deployerAddress : process.env.DEPLOY_OWNER) ||
    deployerAddress;
  const defaultRecipient = config.defaults?.recipient || process.env.DEPLOY_RECIPIENT;
  const defaults = {
    owner: requireAddress(defaultOwner, "default owner"),
    recipient: defaultRecipient ? requireAddress(defaultRecipient, "default recipient") : undefined,
    royaltyReceiver: config.defaults?.royaltyReceiver
      ? requireAddress(config.defaults.royaltyReceiver, "defaults.royaltyReceiver")
      : process.env.DEFAULT_ROYALTY_RECEIVER
        ? requireAddress(process.env.DEFAULT_ROYALTY_RECEIVER, "DEFAULT_ROYALTY_RECEIVER")
      : undefined,
    royaltyBps: config.defaults?.royaltyBps ?? process.env.DEFAULT_ROYALTY_BPS,
  };

  return getEntries(config).map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`contracts[${index}] must be an object.`);
    }

    validateUtilityContractDefinition(entry, `contracts[${index}]`);

    const standard = inferStandard(entry);

    if (standard === "erc20") {
      return normalizeErc20(entry, index, defaults);
    }

    if (standard === "erc721") {
      return normalizeErc721(entry, index, defaults);
    }

    if (standard === "erc1155") {
      return normalizeErc1155(entry, index, defaults);
    }

    throw new Error(`contracts[${index}].standard ${standard} is not supported.`);
  });
}

function chunkMints(mints, chunkSize) {
  const chunks = [];

  for (let index = 0; index < mints.length; index += chunkSize) {
    chunks.push(mints.slice(index, index + chunkSize));
  }

  return chunks;
}

function shouldSeedReplicaAfterDeploy(entry) {
  return (
    entry.profile === "auralis-access" ||
    entry.profile === "utility-pass-role-based" ||
    entry.mints.length > 20
  );
}

async function seedReplicaInitialMints(contract, entry) {
  const batchSize = Number(entry.seedBatchSize) > 0 ? Number(entry.seedBatchSize) : 5;
  const mintChunks = chunkMints(entry.mints, batchSize);

  console.log(`Seeding ${entry.mints.length} initial token(s) in ${mintChunks.length} batch(es)...`);

  for (let index = 0; index < mintChunks.length; index += 1) {
    const batch = mintChunks[index];
    const tx = await contract.mintBatchWithData(
      batch.map((mint) => mint.creator),
      batch.map((mint) => mint.to),
      batch.map((mint) => mint.tokenId),
      batch.map((mint) => mint.tokenURI),
      batch.map((mint) => mint.feeRecipients),
      batch.map((mint) => mint.feeBps)
    );

    await tx.wait();
    console.log(`Seed batch ${index + 1}/${mintChunks.length} confirmed.`);
  }
}

async function deployEntry(entry) {
  if (entry.standard === "erc20") {
    const factory = await hre.ethers.getContractFactory("MockERC20Token");
    const contract = await factory.deploy(
      entry.name,
      entry.symbol,
      entry.decimals,
      entry.owner,
      entry.recipient,
      entry.initialSupply
    );

    await contract.waitForDeployment();

    return {
      standard: entry.standard,
      name: entry.name,
      symbol: entry.symbol,
      decimals: entry.decimals,
      owner: entry.owner,
      recipient: entry.recipient,
      initialSupply: entry.initialSupply,
      address: await contract.getAddress(),
      display: entry.display,
    };
  }

  if (entry.standard === "erc721") {
    if (isReplicaErc721Profile(entry.profile)) {
      const factory = await hre.ethers.getContractFactory("ReplicaNamelessToken");
      const usePostDeploySeeding = shouldSeedReplicaAfterDeploy(entry);
      const [deployer] = await hre.ethers.getSigners();

      if (usePostDeploySeeding && deployer.address.toLowerCase() !== entry.owner.toLowerCase()) {
        throw new Error(
          `Post-deploy seeding for ${entry.name} requires DEPLOY_OWNER to match the deployer address.`
        );
      }

      const contract = await factory.deploy(
        entry.name,
        entry.symbol,
        entry.tokenDataContract,
        entry.owner,
        entry.contractURI,
        entry.baseTokenURI,
        entry.minters,
        entry.redeemers,
        usePostDeploySeeding ? [] : entry.mints.map((mint) => mint.creator),
        usePostDeploySeeding ? [] : entry.mints.map((mint) => mint.to),
        usePostDeploySeeding ? [] : entry.mints.map((mint) => mint.tokenId),
        usePostDeploySeeding ? [] : entry.mints.map((mint) => mint.tokenURI),
        usePostDeploySeeding ? [] : entry.mints.map((mint) => mint.feeRecipients),
        usePostDeploySeeding ? [] : entry.mints.map((mint) => mint.feeBps)
      );

      await contract.waitForDeployment();

      if (usePostDeploySeeding && entry.mints.length > 0) {
        await seedReplicaInitialMints(contract, entry);
      }

      return {
        standard: entry.standard,
        profile: entry.profile,
        name: entry.name,
        symbol: entry.symbol,
        owner: entry.owner,
        mintedCount: entry.mints.length,
        address: await contract.getAddress(),
        contractURI: entry.contractURI,
        baseTokenURI: entry.baseTokenURI,
        tokenDataContract: entry.tokenDataContract,
        display: entry.display,
      };
    }

    const factory = await hre.ethers.getContractFactory("MockERC721Collection");
    const contract = await factory.deploy(
      entry.name,
      entry.symbol,
      entry.contractURI,
      entry.baseTokenURI,
      entry.owner,
      entry.royaltyReceiver,
      entry.royaltyBps,
      entry.mints.map((mint) => mint.to),
      entry.mints.map((mint) => mint.tokenId),
      entry.mints.map((mint) => mint.tokenURI)
    );

    await contract.waitForDeployment();

    return {
      standard: entry.standard,
      profile: entry.profile,
      name: entry.name,
      symbol: entry.symbol,
      owner: entry.owner,
      royaltyReceiver: entry.royaltyReceiver,
      royaltyBps: entry.royaltyBps,
      mintedCount: entry.mints.length,
      address: await contract.getAddress(),
      contractURI: entry.contractURI,
      baseTokenURI: entry.baseTokenURI,
      display: entry.display,
    };
  }

  const factory = await hre.ethers.getContractFactory("MockERC1155Collection");
  const contract = await factory.deploy(
    entry.name,
    entry.symbol,
    entry.baseURI,
    entry.contractURI,
    entry.owner,
    entry.royaltyReceiver,
    entry.royaltyBps,
    entry.mints.map((mint) => mint.tokenId),
    entry.mints.map((mint) => mint.amount),
    entry.mints.map((mint) => mint.to),
    entry.mints.map((mint) => mint.tokenURI)
  );

  await contract.waitForDeployment();

  return {
    standard: entry.standard,
    name: entry.name,
    symbol: entry.symbol,
    owner: entry.owner,
    royaltyReceiver: entry.royaltyReceiver,
    royaltyBps: entry.royaltyBps,
    mintedCount: entry.mints.length,
    address: await contract.getAddress(),
    contractURI: entry.contractURI,
    baseURI: entry.baseURI,
    display: entry.display,
  };
}

async function main() {
  const configPath = resolveConfigPath();
  const config = readConfig(configPath);
  const [deployer] = await hre.ethers.getSigners();
  const entries = normalizeEntries(config, deployer.address);

  console.log("Network:", hre.network.name);
  console.log("Config:", configPath);
  console.log("Deployer:", deployer.address);
  console.log("Contracts to deploy:", entries.length);

  const deployments = [];

  for (const entry of entries) {
    console.log(`\nDeploying ${entry.standard.toUpperCase()} ${entry.name}...`);
    deployments.push(await deployEntry(entry));
  }

  const output = {
    network: hre.network.name,
    configPath,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    contracts: deployments,
  };

  const safeNetwork = hre.network.name.replace(/[^a-zA-Z0-9_-]/g, "-");
  const timestamp = output.deployedAt.replace(/[.:]/g, "-");
  const outputDir = path.resolve(process.cwd(), "deployments");
  const outputPath = path.join(outputDir, `${safeNetwork}-${timestamp}.json`);

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`);

  console.log("\nDeployment summary:");
  console.table(
    deployments.map((item) => ({
      standard: item.standard,
      profile: item.profile || "",
      name: item.name,
      symbol: item.symbol,
      owner: item.owner,
      recipient: item.recipient || "",
      address: item.address,
    }))
  );
  console.log("Saved deployment file:", outputPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});