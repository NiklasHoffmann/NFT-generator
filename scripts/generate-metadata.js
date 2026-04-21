const fs = require("fs");
const path = require("path");
const { validateUtilityContractDefinition } = require("./utility-standard-profiles");

require("./load-env");

const DEFAULT_CONFIG_PATH = "./configs/examples/demo-membership.erc721.example.json";

const [, , configArg] = process.argv;
const configPath = path.resolve(process.cwd(), configArg || DEFAULT_CONFIG_PATH);

function readConfig(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function renderTemplate(template, tokenId) {
  return String(template || "").replaceAll("{tokenId}", String(tokenId));
}

function joinUri(baseUri, fileName) {
  if (!baseUri) {
    return undefined;
  }

  return `${baseUri.replace(/\/+$/, "")}/${fileName.replace(/^\/+/, "")}`;
}

function slugify(value) {
  return String(value || "collection")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeAttributes(defaultAttributes, mintAttributes, tokenId) {
  const attributes = [];

  if (Array.isArray(defaultAttributes)) {
    attributes.push(...defaultAttributes);
  }

  if (Array.isArray(mintAttributes)) {
    attributes.push(...mintAttributes);
  }

  if (!attributes.some((attribute) => attribute && attribute.trait_type === "Token ID")) {
    attributes.push({
      trait_type: "Token ID",
      value: String(tokenId),
    });
  }

  return attributes;
}

function buildTokenMetadataDocument(config, contract, metadataConfig, mint) {
  const tokenId = mint.tokenId;
  const imageBaseURI = metadataConfig.imageBaseURI || "ipfs://REPLACE_WITH_IMAGE_FOLDER_CID";
  const imageFileTemplate = metadataConfig.imageFileTemplate || "asset-{tokenId}.png";
  const animationBaseURI = metadataConfig.animationBaseURI || "";
  const animationFileTemplate = metadataConfig.animationFileTemplate || "asset-{tokenId}.mp4";
  const audioBaseURI = metadataConfig.audioBaseURI || "";
  const audioFileTemplate = metadataConfig.audioFileTemplate || "";
  const externalUrlBase = metadataConfig.externalUrlBase || "";

  const metadataDoc = {
    name: renderTemplate(metadataConfig.nameTemplate || `${contract.name} #{tokenId}`, tokenId),
    description: metadataConfig.description || `${contract.name} replica on Sepolia.`,
    image:
      mint.image ||
      joinUri(imageBaseURI, renderTemplate(imageFileTemplate, tokenId)),
    attributes: normalizeAttributes(metadataConfig.attributes, mint.attributes, tokenId),
    properties: {
      tokenId: String(tokenId),
      profile: contract.profile || contract.standard,
      referenceContract: config.reference?.mainnetContract || "",
      ...(mint.properties && typeof mint.properties === "object" && !Array.isArray(mint.properties)
        ? mint.properties
        : {}),
    },
  };

  const animationUrl =
    mint.animation_url ||
    mint.animationURL ||
    (animationBaseURI
      ? joinUri(animationBaseURI, renderTemplate(animationFileTemplate, tokenId))
      : undefined);

  if (animationUrl) {
    metadataDoc.animation_url = animationUrl;
  }

  const audioUrl =
    mint.audio_url ||
    mint.audioURL ||
    (audioBaseURI && audioFileTemplate
      ? joinUri(audioBaseURI, renderTemplate(audioFileTemplate, tokenId))
      : undefined);

  if (audioUrl) {
    metadataDoc.audio_url = audioUrl;
  }

  const externalUrl =
    mint.external_url ||
    mint.externalURL ||
    (externalUrlBase ? joinUri(externalUrlBase, String(tokenId)) : undefined);

  if (externalUrl) {
    metadataDoc.external_url = externalUrl;
  }

  return metadataDoc;
}

function buildContractMetadataDocument(config, contract, metadataConfig, contractMetadataConfig) {
  if (!contractMetadataConfig || typeof contractMetadataConfig !== "object" || Array.isArray(contractMetadataConfig)) {
    return undefined;
  }

  const imageUrl =
    contractMetadataConfig.image ||
    (contractMetadataConfig.imageBaseURI && contractMetadataConfig.imageFile
      ? joinUri(contractMetadataConfig.imageBaseURI, contractMetadataConfig.imageFile)
      : undefined);
  const bannerImageUrl =
    contractMetadataConfig.banner_image ||
    (contractMetadataConfig.bannerImageBaseURI && contractMetadataConfig.bannerImageFile
      ? joinUri(contractMetadataConfig.bannerImageBaseURI, contractMetadataConfig.bannerImageFile)
      : undefined);
  const featuredImageUrl =
    contractMetadataConfig.featured_image ||
    (contractMetadataConfig.featuredImageBaseURI && contractMetadataConfig.featuredImageFile
      ? joinUri(contractMetadataConfig.featuredImageBaseURI, contractMetadataConfig.featuredImageFile)
      : undefined);
  const animationUrl =
    contractMetadataConfig.animation_url ||
    (contractMetadataConfig.animationBaseURI && contractMetadataConfig.animationFile
      ? joinUri(contractMetadataConfig.animationBaseURI, contractMetadataConfig.animationFile)
      : undefined);
  const audioUrl =
    contractMetadataConfig.audio_url ||
    (contractMetadataConfig.audioBaseURI && contractMetadataConfig.audioFile
      ? joinUri(contractMetadataConfig.audioBaseURI, contractMetadataConfig.audioFile)
      : undefined);
  const collaborators = Array.isArray(contractMetadataConfig.collaborators)
    ? contractMetadataConfig.collaborators.filter((entry) => typeof entry === "string" && entry.trim())
    : [];
  const properties = {
    standard: contract.standard,
    profile: contract.profile || contract.standard,
    symbol: contract.symbol,
    network: config.network || "",
    tokenCount: Array.isArray(contract.mints) ? contract.mints.length : 0,
    ...(contractMetadataConfig.properties && typeof contractMetadataConfig.properties === "object" && !Array.isArray(contractMetadataConfig.properties)
      ? contractMetadataConfig.properties
      : {}),
  };
  const document = {
    name: contractMetadataConfig.name || contract.name,
    description:
      contractMetadataConfig.description ||
      contract.display?.description ||
      metadataConfig.description ||
      `${contract.name} contract metadata`,
    external_link:
      contractMetadataConfig.external_link ||
      contractMetadataConfig.externalLink ||
      contract.display?.website ||
      undefined,
    attributes: Array.isArray(contractMetadataConfig.attributes)
      ? contractMetadataConfig.attributes
      : [],
    properties,
  };

  if (imageUrl) {
    document.image = imageUrl;
  }

  if (bannerImageUrl) {
    document.banner_image = bannerImageUrl;
  }

  if (featuredImageUrl) {
    document.featured_image = featuredImageUrl;
  }

  if (animationUrl) {
    document.animation_url = animationUrl;
  }

  if (audioUrl) {
    document.audio_url = audioUrl;
  }

  if (collaborators.length > 0) {
    document.collaborators = collaborators;
  }

  if (contractMetadataConfig.seller_fee_basis_points !== undefined) {
    document.seller_fee_basis_points = Number(contractMetadataConfig.seller_fee_basis_points);
  }

  if (typeof contractMetadataConfig.fee_recipient === "string" && contractMetadataConfig.fee_recipient.trim()) {
    document.fee_recipient = contractMetadataConfig.fee_recipient.trim();
  }

  return document;
}

function main() {
  const config = readConfig(configPath);
  const contract = config.contracts?.[0];

  if (!contract) {
    throw new Error("No contract found in config.");
  }

  validateUtilityContractDefinition(contract, "contracts[0]");

  if (!Array.isArray(contract.mints) || contract.mints.length === 0) {
    throw new Error("No mints found in config.");
  }

  const metadata = contract.metadata || {};
  const contractMetadata =
    contract.contractMetadata && typeof contract.contractMetadata === "object" && !Array.isArray(contract.contractMetadata)
      ? contract.contractMetadata
      : undefined;
  const fallbackOutputDir = `./metadata/${slugify(contract.name)}`;
  const outputDir = path.resolve(process.cwd(), metadata.outputDir || fallbackOutputDir);

  ensureDir(outputDir);

  const generatedFiles = [];

  for (const mint of contract.mints) {
    const tokenId = mint.tokenId;
    const tokenURIFile = mint.tokenURI;

    if (!tokenURIFile) {
      throw new Error(`Mint ${tokenId} is missing tokenURI.`);
    }

    const metadataDoc = buildTokenMetadataDocument(config, contract, metadata, mint);

    const filePath = path.join(outputDir, tokenURIFile);
    fs.writeFileSync(filePath, `${JSON.stringify(metadataDoc, null, 2)}\n`);
    generatedFiles.push(filePath);
  }

  if (contractMetadata) {
    const contractMetadataDoc = buildContractMetadataDocument(
      config,
      contract,
      metadata,
      contractMetadata
    );

    if (contractMetadataDoc) {
      const contractMetadataFileName =
        contractMetadata.outputFile || `${slugify(contract.name)}-contract.json`;
      const contractMetadataPath = path.join(outputDir, contractMetadataFileName);

      fs.writeFileSync(contractMetadataPath, `${JSON.stringify(contractMetadataDoc, null, 2)}\n`);
      generatedFiles.push(contractMetadataPath);
    }
  }

  console.log(`Generated ${generatedFiles.length} metadata files in ${outputDir}`);
  console.table(
    generatedFiles.map((filePath) => ({
      file: path.basename(filePath),
      path: filePath,
    }))
  );
}

main();