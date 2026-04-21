const UTILITY_PROFILE_RULES = {
  "utility-pass-basic": {
    standard: "erc721",
    deployment: "mock-erc721",
  },
  "utility-pass-role-based": {
    standard: "erc721",
    deployment: "replica-erc721",
  },
  "utility-edition": {
    standard: "erc1155",
    deployment: "mock-erc1155",
  },
};

const LEGACY_PROFILE_ALIASES = {
  "auralis-access": "utility-pass-role-based",
};

const REPLICA_ERC721_PROFILES = new Set([
  "flyfish-club",
  "nameless-token",
  "auralis-access",
  "utility-pass-role-based",
]);

function normalizeProfileName(profile) {
  return typeof profile === "string" ? profile.trim().toLowerCase() : "";
}

function getUtilityProfile(profile) {
  const normalized = normalizeProfileName(profile);

  if (!normalized) {
    return "";
  }

  if (UTILITY_PROFILE_RULES[normalized]) {
    return normalized;
  }

  return LEGACY_PROFILE_ALIASES[normalized] || "";
}

function isReplicaErc721Profile(profile) {
  return REPLICA_ERC721_PROFILES.has(normalizeProfileName(profile));
}

function requireNonEmptyString(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} is required for utility profiles.`);
  }
}

function requireObject(value, fieldName) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${fieldName} must be an object for utility profiles.`);
  }
}

function requireArray(value, fieldName) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${fieldName} must be a non-empty array for utility profiles.`);
  }
}

function validateUtilityContractDefinition(contract, fieldName) {
  const utilityProfile = getUtilityProfile(contract.profile);

  if (!utilityProfile) {
    return;
  }

  const rules = UTILITY_PROFILE_RULES[utilityProfile];

  if (contract.standard !== rules.standard) {
    throw new Error(
      `${fieldName}.profile ${utilityProfile} requires standard ${rules.standard}.`
    );
  }

  requireObject(contract.metadata, `${fieldName}.metadata`);
  requireObject(contract.contractMetadata, `${fieldName}.contractMetadata`);
  requireArray(contract.mints, `${fieldName}.mints`);

  const metadata = contract.metadata;
  const contractMetadata = contract.contractMetadata;

  requireNonEmptyString(metadata.mediaDir, `${fieldName}.metadata.mediaDir`);
  requireNonEmptyString(metadata.outputDir, `${fieldName}.metadata.outputDir`);
  requireNonEmptyString(metadata.nameTemplate, `${fieldName}.metadata.nameTemplate`);
  requireNonEmptyString(metadata.description, `${fieldName}.metadata.description`);
  requireNonEmptyString(metadata.imageBaseURI, `${fieldName}.metadata.imageBaseURI`);
  requireNonEmptyString(metadata.imageFileTemplate, `${fieldName}.metadata.imageFileTemplate`);
  requireArray(metadata.imageExtensions, `${fieldName}.metadata.imageExtensions`);
  requireNonEmptyString(metadata.animationBaseURI, `${fieldName}.metadata.animationBaseURI`);
  requireNonEmptyString(metadata.animationFileTemplate, `${fieldName}.metadata.animationFileTemplate`);
  requireArray(metadata.animationExtensions, `${fieldName}.metadata.animationExtensions`);
  requireNonEmptyString(metadata.audioBaseURI, `${fieldName}.metadata.audioBaseURI`);
  requireNonEmptyString(metadata.audioFileTemplate, `${fieldName}.metadata.audioFileTemplate`);
  requireArray(metadata.audioExtensions, `${fieldName}.metadata.audioExtensions`);
  requireNonEmptyString(metadata.externalUrlBase, `${fieldName}.metadata.externalUrlBase`);
  requireArray(metadata.attributes, `${fieldName}.metadata.attributes`);

  requireNonEmptyString(contractMetadata.outputFile, `${fieldName}.contractMetadata.outputFile`);
  requireNonEmptyString(contractMetadata.mediaDir, `${fieldName}.contractMetadata.mediaDir`);
  requireNonEmptyString(contractMetadata.name, `${fieldName}.contractMetadata.name`);
  requireNonEmptyString(contractMetadata.description, `${fieldName}.contractMetadata.description`);
  requireNonEmptyString(contractMetadata.imageBaseURI, `${fieldName}.contractMetadata.imageBaseURI`);
  requireNonEmptyString(contractMetadata.imageFile, `${fieldName}.contractMetadata.imageFile`);
  requireNonEmptyString(
    contractMetadata.bannerImageBaseURI,
    `${fieldName}.contractMetadata.bannerImageBaseURI`
  );
  requireNonEmptyString(contractMetadata.bannerImageFile, `${fieldName}.contractMetadata.bannerImageFile`);
  requireNonEmptyString(
    contractMetadata.featuredImageBaseURI,
    `${fieldName}.contractMetadata.featuredImageBaseURI`
  );
  requireNonEmptyString(
    contractMetadata.featuredImageFile,
    `${fieldName}.contractMetadata.featuredImageFile`
  );
  requireNonEmptyString(
    contractMetadata.animationBaseURI,
    `${fieldName}.contractMetadata.animationBaseURI`
  );
  requireNonEmptyString(contractMetadata.animationFile, `${fieldName}.contractMetadata.animationFile`);
  requireNonEmptyString(contractMetadata.audioBaseURI, `${fieldName}.contractMetadata.audioBaseURI`);
  requireNonEmptyString(contractMetadata.audioFile, `${fieldName}.contractMetadata.audioFile`);
  requireNonEmptyString(contractMetadata.externalLink, `${fieldName}.contractMetadata.externalLink`);
  requireArray(contractMetadata.collaborators, `${fieldName}.contractMetadata.collaborators`);
  requireArray(contractMetadata.attributes, `${fieldName}.contractMetadata.attributes`);
  requireObject(contractMetadata.properties, `${fieldName}.contractMetadata.properties`);

  contract.mints.forEach((mint, mintIndex) => {
    const mintFieldName = `${fieldName}.mints[${mintIndex}]`;

    requireObject(mint, mintFieldName);
    requireNonEmptyString(mint.tokenId, `${mintFieldName}.tokenId`);
    requireNonEmptyString(mint.tokenURI, `${mintFieldName}.tokenURI`);
    requireNonEmptyString(mint.imageFile, `${mintFieldName}.imageFile`);
    requireNonEmptyString(mint.animationFile, `${mintFieldName}.animationFile`);
    requireNonEmptyString(mint.audioFile, `${mintFieldName}.audioFile`);
    requireArray(mint.attributes, `${mintFieldName}.attributes`);
    requireObject(mint.properties, `${mintFieldName}.properties`);

    if (rules.standard === "erc1155") {
      requireNonEmptyString(mint.amount, `${mintFieldName}.amount`);
    }
  });
}

module.exports = {
  getUtilityProfile,
  isReplicaErc721Profile,
  normalizeProfileName,
  validateUtilityContractDefinition,
};