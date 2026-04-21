const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { validateUtilityContractDefinition } = require("./utility-standard-profiles");

require("./load-env");

const DEFAULT_CONFIG_PATH = "./configs/examples/demo-membership.erc721.example.json";
const PINATA_ENDPOINT = "https://api.pinata.cloud/pinning/pinFileToIPFS";
const DEFAULT_IMAGE_EXTENSIONS = [".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif"];
const DEFAULT_ANIMATION_EXTENSIONS = [".mp4", ".webm", ".mov"];
const DEFAULT_AUDIO_EXTENSIONS = [".mp3", ".wav", ".ogg", ".m4a", ".aac"];

function parseArgs() {
  const args = process.argv.slice(2);
  const deploy = args.includes("--deploy");
  const positional = args.filter((arg) => !arg.startsWith("--"));

  return {
    deploy,
    configPath: path.resolve(process.cwd(), positional[0] || DEFAULT_CONFIG_PATH),
    network: positional[1] || undefined,
  };
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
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

function buildMetadataDocument(config, contract, metadataConfig, mint, uploadedMedia) {
  const tokenId = mint.tokenId;
  const defaultAttributes = Array.isArray(metadataConfig.attributes) ? metadataConfig.attributes : [];
  const mintAttributes = Array.isArray(mint.attributes) ? mint.attributes : [];
  const attributes = [...defaultAttributes, ...mintAttributes];

  if (!attributes.some((attribute) => attribute && attribute.trait_type === "Token ID")) {
    attributes.push({
      trait_type: "Token ID",
      value: String(tokenId),
    });
  }

  const document = {
    name: renderTemplate(metadataConfig.nameTemplate || `${contract.name} #{tokenId}`, tokenId),
    description: metadataConfig.description || `${contract.name} replica on Sepolia.`,
    image: uploadedMedia.imageUri,
    attributes,
    properties: {
      tokenId: String(tokenId),
      profile: contract.profile || contract.standard,
      referenceContract: config.reference?.mainnetContract || "",
      ...(mint.properties && typeof mint.properties === "object" && !Array.isArray(mint.properties)
        ? mint.properties
        : {}),
    },
  };

  if (uploadedMedia.animationUri) {
    document.animation_url = uploadedMedia.animationUri;
  }

  if (uploadedMedia.audioUri) {
    document.audio_url = uploadedMedia.audioUri;
  }

  const externalUrl =
    mint.external_url ||
    mint.externalURL ||
    (metadataConfig.externalUrlBase
      ? joinUri(metadataConfig.externalUrlBase, String(tokenId))
      : undefined);

  if (externalUrl) {
    document.external_url = externalUrl;
  }

  return document;
}

function buildContractMetadataDocument(config, contract, metadataConfig, contractMetadataConfig, uploadedMedia) {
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

  if (uploadedMedia.imageUri) {
    document.image = uploadedMedia.imageUri;
  }

  if (uploadedMedia.bannerImageUri) {
    document.banner_image = uploadedMedia.bannerImageUri;
  }

  if (uploadedMedia.featuredImageUri) {
    document.featured_image = uploadedMedia.featuredImageUri;
  }

  if (uploadedMedia.animationUri) {
    document.animation_url = uploadedMedia.animationUri;
  }

  if (uploadedMedia.audioUri) {
    document.audio_url = uploadedMedia.audioUri;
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

async function uploadFileToPinata(filePath, displayName) {
  const jwt = process.env.PINATA_JWT;
  const apiKey = process.env.PINATA_API_KEY;
  const apiSecret = process.env.PINATA_API_SECRET;

  if (!jwt && !(apiKey && apiSecret)) {
    throw new Error("PINATA_JWT or PINATA_API_KEY with PINATA_API_SECRET is required for automatic media upload.");
  }

  const buffer = fs.readFileSync(filePath);
  const metadata = {
    name: displayName || path.basename(filePath),
  };

  const buildFormData = () => {
    const formData = new FormData();
    const blob = new Blob([buffer]);

    formData.append("file", blob, displayName || path.basename(filePath));
    formData.append("pinataMetadata", JSON.stringify(metadata));

    return formData;
  };

  const tryUpload = async (headers) => {
    const response = await fetch(PINATA_ENDPOINT, {
      method: "POST",
      headers,
      body: buildFormData(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      const error = new Error(
        `Pinata upload failed for ${filePath}: ${response.status} ${errorText}`
      );
      error.status = response.status;
      error.errorText = errorText;
      throw error;
    }

    const result = await response.json();
    return `ipfs://${result.IpfsHash}`;
  };

  if (jwt) {
    try {
      return await tryUpload({
        Authorization: `Bearer ${jwt}`,
      });
    } catch (error) {
      const canFallbackToApiKey =
        apiKey &&
        apiSecret &&
        error.status === 403 &&
        typeof error.errorText === "string" &&
        error.errorText.includes("NO_SCOPES_FOUND");

      if (!canFallbackToApiKey) {
        throw error;
      }
    }
  }

  return tryUpload({
    pinata_api_key: apiKey,
    pinata_secret_api_key: apiSecret,
  });
}

function resolveNetwork(config, cliNetwork) {
  if (cliNetwork) {
    return cliNetwork;
  }

  if (typeof config.network === "string" && config.network.trim()) {
    return config.network.trim();
  }

  return "sepolia";
}

function normalizeExtensionList(value, fallbackList) {
  if (!Array.isArray(value) || value.length === 0) {
    return fallbackList;
  }

  return value.map((entry) => {
    const normalized = String(entry || "").trim().toLowerCase();
    return normalized.startsWith(".") ? normalized : `.${normalized}`;
  });
}

function hasKnownExtension(fileName, extensions) {
  const lowerCaseName = fileName.toLowerCase();
  return extensions.some((extension) => lowerCaseName.endsWith(extension));
}

function stripKnownExtension(fileName, extensions) {
  const lowerCaseName = fileName.toLowerCase();

  for (const extension of extensions) {
    if (lowerCaseName.endsWith(extension)) {
      return fileName.slice(0, -extension.length);
    }
  }

  return fileName;
}

function resolveMediaFile(mediaDir, fileNameOrTemplate, tokenId, label, extensions, required) {
  const renderedFileName = renderTemplate(fileNameOrTemplate, tokenId);
  const absoluteExactPath = path.resolve(process.cwd(), mediaDir, renderedFileName);

  if (fs.existsSync(absoluteExactPath)) {
    return {
      filePath: absoluteExactPath,
      fileName: path.basename(absoluteExactPath),
    };
  }

  const baseFileName = hasKnownExtension(renderedFileName, extensions)
    ? stripKnownExtension(renderedFileName, extensions)
    : renderedFileName;

  for (const extension of extensions) {
    const candidateFileName = `${baseFileName}${extension}`;
    const candidatePath = path.resolve(process.cwd(), mediaDir, candidateFileName);

    if (fs.existsSync(candidatePath)) {
      return {
        filePath: candidatePath,
        fileName: candidateFileName,
      };
    }
  }

  if (required) {
    throw new Error(
      `${label} file not found for token ${tokenId}. Checked ${baseFileName} with extensions: ${extensions.join(", ")}`
    );
  }

  return undefined;
}

function resolveCollectionMediaFile(mediaDir, fileName, label, extensions, required) {
  if (!fileName) {
    if (required) {
      throw new Error(`${label} file name is required.`);
    }

    return undefined;
  }

  const absoluteExactPath = path.resolve(process.cwd(), mediaDir, fileName);

  if (fs.existsSync(absoluteExactPath)) {
    return {
      filePath: absoluteExactPath,
      fileName: path.basename(absoluteExactPath),
    };
  }

  const baseFileName = hasKnownExtension(fileName, extensions)
    ? stripKnownExtension(fileName, extensions)
    : fileName;

  for (const extension of extensions) {
    const candidateFileName = `${baseFileName}${extension}`;
    const candidatePath = path.resolve(process.cwd(), mediaDir, candidateFileName);

    if (fs.existsSync(candidatePath)) {
      return {
        filePath: candidatePath,
        fileName: candidateFileName,
      };
    }
  }

  if (required) {
    throw new Error(
      `${label} file not found. Checked ${baseFileName} with extensions: ${extensions.join(", ")}`
    );
  }

  return undefined;
}

async function main() {
  const { deploy, configPath, network: cliNetwork } = parseArgs();
  const config = readJson(configPath);
  const contract = config.contracts?.[0];

  if (!contract) {
    throw new Error("No contract found in config.");
  }

  validateUtilityContractDefinition(contract, "contracts[0]");

  if (!Array.isArray(contract.mints) || contract.mints.length === 0) {
    throw new Error("No mints found in config.");
  }

  const metadataConfig = contract.metadata || {};
  const contractMetadataConfig =
    contract.contractMetadata && typeof contract.contractMetadata === "object" && !Array.isArray(contract.contractMetadata)
      ? contract.contractMetadata
      : undefined;
  const collectionSlug = slugify(contract.name);
  const mediaDir = metadataConfig.mediaDir || `./media/${collectionSlug}`;
  const metadataOutputDir = path.resolve(
    process.cwd(),
    metadataConfig.outputDir || `./metadata/${collectionSlug}`
  );
  const preparedConfigDir = path.resolve(process.cwd(), "./prepared");
  const configBaseName = path.basename(configPath, path.extname(configPath));
  const preparedConfigPath = path.join(preparedConfigDir, `${configBaseName}.prepared.json`);
  const imageFileTemplate = metadataConfig.imageFileTemplate || "asset-{tokenId}.png";
  const animationFileTemplate = metadataConfig.animationFileTemplate || "asset-{tokenId}.mp4";
  const imageExtensions = normalizeExtensionList(
    metadataConfig.imageExtensions,
    DEFAULT_IMAGE_EXTENSIONS
  );
  const animationExtensions = normalizeExtensionList(
    metadataConfig.animationExtensions,
    DEFAULT_ANIMATION_EXTENSIONS
  );
  const audioExtensions = normalizeExtensionList(
    metadataConfig.audioExtensions,
    DEFAULT_AUDIO_EXTENSIONS
  );

  ensureDir(metadataOutputDir);
  ensureDir(preparedConfigDir);

  const preparedConfig = JSON.parse(JSON.stringify(config));
  const preparedContract = preparedConfig.contracts[0];
  const uploadSummary = [];

  for (let index = 0; index < preparedContract.mints.length; index += 1) {
    const mint = preparedContract.mints[index];
    const tokenId = mint.tokenId;

    if (!mint.tokenURI) {
      throw new Error(`Missing tokenURI for mint tokenId=${tokenId}.`);
    }

    const resolvedImage = resolveMediaFile(
      mediaDir,
      mint.imageFile || imageFileTemplate,
      tokenId,
      "Image",
      imageExtensions,
      true
    );
    const imageUri = await uploadFileToPinata(resolvedImage.filePath, resolvedImage.fileName);

    let animationUri;
    const resolvedAnimation = resolveMediaFile(
      mediaDir,
      mint.animationFile || animationFileTemplate,
      tokenId,
      "Animation",
      animationExtensions,
      false
    );

    if (resolvedAnimation) {
      animationUri = await uploadFileToPinata(
        resolvedAnimation.filePath,
        resolvedAnimation.fileName
      );
    }

    let audioUri;
    const resolvedAudio = metadataConfig.audioFileTemplate || mint.audioFile
      ? resolveMediaFile(
          mediaDir,
          mint.audioFile || metadataConfig.audioFileTemplate,
          tokenId,
          "Audio",
          audioExtensions,
          false
        )
      : undefined;

    if (resolvedAudio) {
      audioUri = await uploadFileToPinata(resolvedAudio.filePath, resolvedAudio.fileName);
    }

    const metadataDocument = buildMetadataDocument(config, contract, metadataConfig, mint, {
      imageUri,
      animationUri,
      audioUri,
    });

    const metadataFilePath = path.join(metadataOutputDir, mint.tokenURI);
    fs.writeFileSync(metadataFilePath, `${JSON.stringify(metadataDocument, null, 2)}\n`);

    const metadataUri = await uploadFileToPinata(metadataFilePath, mint.tokenURI);

    mint.image = imageUri;
    mint.tokenURI = metadataUri;

    if (animationUri) {
      mint.animation_url = animationUri;
    }

    if (audioUri) {
      mint.audio_url = audioUri;
    }

    uploadSummary.push({
      tokenId: String(tokenId),
      image: imageUri,
      metadata: metadataUri,
      animation: animationUri || "",
      audio: audioUri || "",
    });
  }

  if (contractMetadataConfig) {
    const contractMediaDir = contractMetadataConfig.mediaDir || mediaDir;
    const contractImage = resolveCollectionMediaFile(
      contractMediaDir,
      contractMetadataConfig.imageFile,
      "Collection image",
      imageExtensions,
      true
    );
    const bannerImage = contractMetadataConfig.bannerImageFile
      ? resolveCollectionMediaFile(
          contractMediaDir,
          contractMetadataConfig.bannerImageFile,
          "Collection banner image",
          imageExtensions,
          false
        )
      : undefined;
    const featuredImage = contractMetadataConfig.featuredImageFile
      ? resolveCollectionMediaFile(
          contractMediaDir,
          contractMetadataConfig.featuredImageFile,
          "Collection featured image",
          imageExtensions,
          false
        )
      : undefined;
    const animationAsset = contractMetadataConfig.animationFile
      ? resolveCollectionMediaFile(
          contractMediaDir,
          contractMetadataConfig.animationFile,
          "Collection animation",
          animationExtensions,
          false
        )
      : undefined;
    const audioAsset = contractMetadataConfig.audioFile
      ? resolveCollectionMediaFile(
          contractMediaDir,
          contractMetadataConfig.audioFile,
          "Collection audio",
          audioExtensions,
          false
        )
      : undefined;

    const contractImageUri = await uploadFileToPinata(contractImage.filePath, contractImage.fileName);
    const bannerImageUri = bannerImage
      ? await uploadFileToPinata(bannerImage.filePath, bannerImage.fileName)
      : undefined;
    const featuredImageUri = featuredImage
      ? await uploadFileToPinata(featuredImage.filePath, featuredImage.fileName)
      : undefined;
    const contractAnimationUri = animationAsset
      ? await uploadFileToPinata(animationAsset.filePath, animationAsset.fileName)
      : undefined;
    const contractAudioUri = audioAsset
      ? await uploadFileToPinata(audioAsset.filePath, audioAsset.fileName)
      : undefined;
    const contractMetadataDocument = buildContractMetadataDocument(
      config,
      contract,
      metadataConfig,
      contractMetadataConfig,
      {
        imageUri: contractImageUri,
        bannerImageUri,
        featuredImageUri,
        animationUri: contractAnimationUri,
        audioUri: contractAudioUri,
      }
    );
    const contractMetadataFileName =
      contractMetadataConfig.outputFile || `${collectionSlug}-contract.json`;
    const contractMetadataPath = path.join(metadataOutputDir, contractMetadataFileName);

    fs.writeFileSync(
      contractMetadataPath,
      `${JSON.stringify(contractMetadataDocument, null, 2)}\n`
    );

    preparedContract.contractURI = await uploadFileToPinata(
      contractMetadataPath,
      contractMetadataFileName
    );

    uploadSummary.push({
      tokenId: "contract",
      image: contractImageUri,
      metadata: preparedContract.contractURI,
      animation: contractAnimationUri || "",
      audio: contractAudioUri || "",
    });
  }

  preparedContract.baseTokenURI = "";
  fs.writeFileSync(preparedConfigPath, `${JSON.stringify(preparedConfig, null, 2)}\n`);

  console.log("Prepared config:", preparedConfigPath);
  console.table(uploadSummary);

  if (!deploy) {
    return;
  }

  const network = resolveNetwork(preparedConfig, cliNetwork);
  const result = spawnSync(
    process.execPath,
    [path.resolve(process.cwd(), "./scripts/deploy.js"), preparedConfigPath, network],
    {
      stdio: "inherit",
      env: process.env,
    }
  );

  if (result.error) {
    throw result.error;
  }

  process.exit(result.status ?? 0);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});