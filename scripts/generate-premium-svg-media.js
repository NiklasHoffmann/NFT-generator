const fs = require("fs");
const path = require("path");

require("./load-env");

const DEFAULT_CONFIG_PATH = "./configs/examples/demo-membership.erc721.example.json";

function parseArgs() {
  const [, , configArg] = process.argv;
  return {
    configPath: path.resolve(process.cwd(), configArg || DEFAULT_CONFIG_PATH),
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

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function seededValue(seed, min, max) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const normalized = x - Math.floor(x);
  return min + normalized * (max - min);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractAttributeValue(attributes, traitName, fallback) {
  if (!Array.isArray(attributes)) {
    return fallback;
  }

  const normalizedTarget = String(traitName || "").toLowerCase();
  const found = attributes.find((attribute) => {
    const trait = String(attribute?.trait_type || "").toLowerCase();
    return trait === normalizedTarget;
  });

  if (!found || found.value === undefined || found.value === null || found.value === "") {
    return fallback;
  }

  return String(found.value);
}

function pickPalette(tokenNumber) {
  const palettes = [
    ["#ff007a", "#7f5cff", "#1fd6ff", "#0b1220"],
    ["#ff6a00", "#ee0979", "#6a00ff", "#120f20"],
    ["#29f19c", "#00b8d9", "#5b86e5", "#0b1420"],
    ["#f857a6", "#ff5858", "#ffc371", "#1a1022"],
    ["#3a1c71", "#d76d77", "#ffaf7b", "#140f1f"],
  ];

  return palettes[(tokenNumber - 1) % palettes.length];
}

function buildChartPath(seed, baseY, amplitude, stepX, points) {
  let pathData = "";

  for (let i = 0; i < points; i += 1) {
    const x = 170 + i * stepX;
    const wobble = seededValue(seed + i, -amplitude, amplitude);
    const y = baseY + wobble;

    pathData += i === 0 ? `M ${x} ${y}` : ` C ${x - 40} ${y - 28}, ${x - 16} ${y + 28}, ${x} ${y}`;
  }

  return pathData;
}

function buildGenericSvg(params) {
  const {
    tokenId,
    title,
    lineOne,
    lineTwo,
    lineThree,
    brand,
    collection,
    palette,
  } = params;

  const [accentA, accentB, accentC, bgBase] = palette;
  const tokenNumber = Number(tokenId);
  const chartA = buildChartPath(tokenNumber + 0.25, 820, 90, 88, 10);
  const chartB = buildChartPath(tokenNumber + 1.25, 890, 64, 88, 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" role="img" aria-label="${escapeXml(title)}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accentA}" />
      <stop offset="52%" stop-color="${accentB}" />
      <stop offset="100%" stop-color="${accentC}" />
    </linearGradient>
    <radialGradient id="glowGrad" cx="50%" cy="40%" r="70%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="glassGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08" />
    </linearGradient>
    <filter id="noiseFilter" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer>
        <feFuncA type="table" tableValues="0 0.05" />
      </feComponentTransfer>
    </filter>
    <pattern id="gridPattern" width="44" height="44" patternUnits="userSpaceOnUse">
      <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1" />
    </pattern>
    <clipPath id="cardClip">
      <rect x="96" y="96" width="1008" height="1008" rx="56" />
    </clipPath>
  </defs>
  <rect width="1200" height="1200" fill="${bgBase}" />
  <rect width="1200" height="1200" fill="url(#bgGrad)" opacity="0.2" />
  <g clip-path="url(#cardClip)">
    <rect x="96" y="96" width="1008" height="1008" rx="56" fill="url(#bgGrad)" opacity="0.2" />
    <rect x="96" y="96" width="1008" height="1008" rx="56" fill="url(#gridPattern)" />
    <rect x="96" y="96" width="1008" height="1008" rx="56" fill="url(#glowGrad)" />
  </g>
  <rect x="96" y="96" width="1008" height="1008" rx="56" fill="none" stroke="#ffffff" stroke-opacity="0.22" />
  <rect x="128" y="128" width="944" height="944" rx="42" fill="#0b0f18" fill-opacity="0.82" />
  <rect x="128" y="128" width="944" height="944" rx="42" fill="url(#glassGrad)" />
  <rect x="128" y="128" width="944" height="944" rx="42" filter="url(#noiseFilter)" />

  <text x="184" y="222" fill="#ffffff" font-size="34" font-family="Georgia, serif" letter-spacing="2">${escapeXml(brand.toUpperCase())}</text>
  <text x="184" y="272" fill="#c8d1f5" font-size="22" font-family="Georgia, serif" letter-spacing="1">${escapeXml(collection)}</text>

  <text x="184" y="390" fill="#ffffff" font-size="66" font-family="Georgia, serif">${escapeXml(title)}</text>
  <text x="184" y="460" fill="#d6ddff" font-size="34" font-family="Georgia, serif">${escapeXml(lineOne)}</text>
  <text x="184" y="516" fill="#d6ddff" font-size="34" font-family="Georgia, serif">${escapeXml(lineTwo)}</text>
  <text x="184" y="572" fill="#d6ddff" font-size="34" font-family="Georgia, serif">${escapeXml(lineThree)}</text>

  <g>
    <path d="${chartA}" stroke="${accentA}" stroke-width="14" fill="none" stroke-linecap="round" opacity="0.9" />
    <path d="${chartB}" stroke="${accentC}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.9" />
  </g>

  <circle cx="950" cy="244" r="96" fill="#ffffff" fill-opacity="0.09" />
  <circle cx="950" cy="244" r="70" fill="${accentB}" fill-opacity="0.35" />
  <circle cx="950" cy="244" r="38" fill="#ffffff" fill-opacity="0.75" />

  <rect x="184" y="958" width="860" height="78" rx="18" fill="#0a0e17" stroke="#ffffff" stroke-opacity="0.16" />
  <text x="220" y="1008" fill="#f4f7ff" font-size="28" font-family="Georgia, serif">Token #${escapeXml(tokenId)}  ·  Replica Media v2</text>
</svg>
`;
}

function pickNounsPalette(tokenNumber) {
  const palettes = [
    ["#ffd54a", "#f4a3ff", "#5be0ff", "#101626"],
    ["#ff8ad8", "#ffd166", "#5de2c2", "#121327"],
    ["#5be0ff", "#ff6b6b", "#ffe66d", "#102020"],
    ["#b8ff5c", "#ff8f5c", "#8c7bff", "#181629"],
    ["#ffcf5b", "#5bd0ff", "#ff5bbd", "#111528"],
  ];

  return palettes[(tokenNumber - 1) % palettes.length];
}

function buildNounsSvg(params) {
  const { tokenId, title, brand, collection, mintAttributes } = params;
  const tokenNumber = Number(tokenId);
  const [bgA, bgB, bgC, frameBg] = pickNounsPalette(tokenNumber);
  const px = 26;
  const originX = 340;
  const originY = 270;
  const headTrait = extractAttributeValue(mintAttributes, "Head", "Classic Noun");
  const glassesTrait = extractAttributeValue(mintAttributes, "Glasses", "Noggle Red");
  const backgroundTrait = extractAttributeValue(mintAttributes, "Background", "Pop Tone");

  const bodyHue = ["#f8d9b6", "#f3c49d", "#ffd5bf", "#f1be95", "#eecaa8"][tokenNumber % 5];
  const shirtHue = ["#4dd3ff", "#7dfc8a", "#ffc857", "#ff7eb6", "#8f9cff"][tokenNumber % 5];

  const drawPixel = (x, y, w, h, color) => `<rect x="${originX + x * px}" y="${originY + y * px}" width="${w * px}" height="${h * px}" fill="${color}"/>`;

  const face = [
    drawPixel(2, 0, 12, 1, bodyHue),
    drawPixel(1, 1, 14, 1, bodyHue),
    drawPixel(1, 2, 14, 1, bodyHue),
    drawPixel(0, 3, 16, 5, bodyHue),
    drawPixel(1, 8, 14, 1, bodyHue),
    drawPixel(2, 9, 12, 1, bodyHue),
    drawPixel(3, 10, 10, 1, bodyHue),
    drawPixel(5, 11, 6, 1, bodyHue),
  ].join("\n    ");

  const shirt = [
    drawPixel(4, 12, 8, 1, shirtHue),
    drawPixel(3, 13, 10, 1, shirtHue),
    drawPixel(2, 14, 12, 1, shirtHue),
    drawPixel(1, 15, 14, 1, shirtHue),
  ].join("\n    ");

  const noggles = [
    drawPixel(3, 5, 4, 3, "#ff4040"),
    drawPixel(9, 5, 4, 3, "#ff4040"),
    drawPixel(7, 6, 2, 1, "#ff4040"),
    drawPixel(4, 6, 2, 1, "#ffffff"),
    drawPixel(10, 6, 2, 1, "#ffffff"),
    drawPixel(4, 6, 1, 1, "#101010"),
    drawPixel(10, 6, 1, 1, "#101010"),
  ].join("\n    ");

  const accentBlocks = Array.from({ length: 12 }, (_, index) => {
    const x = 120 + (index % 6) * 146;
    const y = 850 + Math.floor(index / 6) * 70;
    const color = index % 3 === 0 ? bgA : index % 3 === 1 ? bgB : bgC;
    return `<rect x="${x}" y="${y}" width="128" height="52" rx="10" fill="${color}" opacity="0.22"/>`;
  }).join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" role="img" aria-label="${escapeXml(title)}">
  <defs>
    <linearGradient id="nounBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgA}"/>
      <stop offset="48%" stop-color="${bgB}"/>
      <stop offset="100%" stop-color="${bgC}"/>
    </linearGradient>
    <pattern id="pixelGrid" width="26" height="26" patternUnits="userSpaceOnUse">
      <path d="M 26 0 L 0 0 0 26" fill="none" stroke="#000" stroke-opacity="0.08" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="1200" fill="${frameBg}"/>
  <rect width="1200" height="1200" fill="url(#nounBg)" opacity="0.20"/>
  <rect x="84" y="84" width="1032" height="1032" rx="40" fill="#0e1323"/>
  <rect x="116" y="116" width="968" height="968" rx="28" fill="#f8f8f8"/>
  <rect x="116" y="116" width="968" height="968" rx="28" fill="url(#pixelGrid)"/>
  <rect x="116" y="116" width="968" height="190" rx="28" fill="url(#nounBg)" opacity="0.25"/>

  <text x="168" y="198" fill="#101010" font-size="56" font-family="'Trebuchet MS', 'Verdana', sans-serif" font-weight="700">${escapeXml(brand.toUpperCase())}</text>
  <text x="168" y="252" fill="#2b2b2b" font-size="28" font-family="'Trebuchet MS', 'Verdana', sans-serif">${escapeXml(collection)} · TOKEN #${escapeXml(tokenId)}</text>

  <g>
    ${face}
    ${shirt}
    ${noggles}
  </g>

  <g>
    ${accentBlocks}
  </g>

  <rect x="140" y="960" width="920" height="90" rx="16" fill="#0f1426"/>
  <text x="170" y="1005" fill="#ffffff" font-size="28" font-family="'Trebuchet MS', 'Verdana', sans-serif">Head: ${escapeXml(headTrait)}</text>
  <text x="170" y="1038" fill="#d0d4e8" font-size="23" font-family="'Trebuchet MS', 'Verdana', sans-serif">Glasses: ${escapeXml(glassesTrait)} · BG: ${escapeXml(backgroundTrait)}</text>
</svg>
`;
}

function pickUniswapPalette(tokenNumber) {
  const palettes = [
    ["#ff007a", "#7f5cff", "#1fd6ff", "#0b1020"],
    ["#ff6a00", "#ee0979", "#7b2cff", "#130f1f"],
    ["#23d5ab", "#23a6d5", "#9a5cff", "#0a1322"],
    ["#ff4d6d", "#ff9f1c", "#2ec4b6", "#1a1020"],
  ];

  return palettes[(tokenNumber - 1) % palettes.length];
}

function buildUniswapSvg(params) {
  const { tokenId, title, lineOne, lineTwo, lineThree, brand, collection, mintAttributes } = params;
  const tokenNumber = Number(tokenId);
  const [accentA, accentB, accentC, bgBase] = pickUniswapPalette(tokenNumber);
  const pairTrait = extractAttributeValue(mintAttributes, "Pair", lineOne);
  const feeTrait = extractAttributeValue(mintAttributes, "Fee Tier", lineTwo);
  const rangeTrait = extractAttributeValue(mintAttributes, "Range", lineThree);

  const curveA = buildChartPath(tokenNumber + 0.32, 740, 120, 90, 10);
  const curveB = buildChartPath(tokenNumber + 1.17, 840, 88, 90, 10);
  const curveC = buildChartPath(tokenNumber + 2.47, 930, 58, 90, 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" role="img" aria-label="${escapeXml(title)}">
  <defs>
    <linearGradient id="uniBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accentA}"/>
      <stop offset="52%" stop-color="${accentB}"/>
      <stop offset="100%" stop-color="${accentC}"/>
    </linearGradient>
    <radialGradient id="bubbleA" cx="35%" cy="30%" r="55%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bubbleB" cx="70%" cy="22%" r="40%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="1200" fill="${bgBase}"/>
  <rect x="70" y="70" width="1060" height="1060" rx="52" fill="#0a0f1f"/>
  <rect x="100" y="100" width="1000" height="1000" rx="40" fill="url(#uniBg)" opacity="0.20"/>
  <rect x="100" y="100" width="1000" height="1000" rx="40" fill="url(#bubbleA)"/>
  <rect x="100" y="100" width="1000" height="1000" rx="40" fill="url(#bubbleB)"/>

  <text x="160" y="206" fill="#f5f7ff" font-size="38" font-family="'Trebuchet MS', 'Verdana', sans-serif" font-weight="700">${escapeXml(brand.toUpperCase())}</text>
  <text x="160" y="252" fill="#cad1f8" font-size="24" font-family="'Trebuchet MS', 'Verdana', sans-serif">${escapeXml(collection)} · POSITION #${escapeXml(tokenId)}</text>

  <text x="160" y="360" fill="#ffffff" font-size="62" font-family="Georgia, serif">${escapeXml(title)}</text>
  <text x="160" y="424" fill="#d7ddff" font-size="34" font-family="Georgia, serif">${escapeXml(pairTrait)}</text>
  <text x="160" y="474" fill="#d7ddff" font-size="34" font-family="Georgia, serif">${escapeXml(feeTrait)}</text>
  <text x="160" y="524" fill="#d7ddff" font-size="34" font-family="Georgia, serif">${escapeXml(rangeTrait)}</text>

  <rect x="160" y="580" width="880" height="360" rx="28" fill="#090d17" fill-opacity="0.72" stroke="#ffffff" stroke-opacity="0.12"/>
  <path d="${curveA}" stroke="${accentA}" stroke-width="14" fill="none" stroke-linecap="round" opacity="0.92"/>
  <path d="${curveB}" stroke="${accentB}" stroke-width="11" fill="none" stroke-linecap="round" opacity="0.92"/>
  <path d="${curveC}" stroke="${accentC}" stroke-width="9" fill="none" stroke-linecap="round" opacity="0.92"/>

  <rect x="880" y="170" width="150" height="78" rx="16" fill="#ffffff" fill-opacity="0.16"/>
  <text x="955" y="220" text-anchor="middle" fill="#ffffff" font-size="28" font-family="'Trebuchet MS', 'Verdana', sans-serif">LP</text>

  <rect x="160" y="980" width="880" height="78" rx="16" fill="#0a0f1c" stroke="#ffffff" stroke-opacity="0.14"/>
  <text x="188" y="1028" fill="#f4f7ff" font-size="28" font-family="'Trebuchet MS', 'Verdana', sans-serif">Concentrated Liquidity Replica · Token #${escapeXml(tokenId)}</text>
</svg>
`;
}

function resolveStyleProfile(config, contract) {
  const hint = `${config.reference?.project || ""} ${contract.name || ""} ${contract.symbol || ""}`;
  const slug = slugify(hint);

  if (slug.includes("noun")) {
    return "nouns";
  }

  if (slug.includes("uniswap") || slug.includes("uni")) {
    return "uniswap";
  }

  return "default";
}

function getPrimaryAttribute(attributes, fallback) {
  if (!Array.isArray(attributes) || attributes.length === 0) {
    return fallback;
  }

  const attr = attributes[0] || {};
  return `${attr.trait_type || "Trait"}: ${attr.value || fallback}`;
}

function getSecondaryAttribute(attributes, fallback) {
  if (!Array.isArray(attributes) || attributes.length < 2) {
    return fallback;
  }

  const attr = attributes[1] || {};
  return `${attr.trait_type || "Trait"}: ${attr.value || fallback}`;
}

function generateCollectionMedia(configPath) {
  const config = readJson(configPath);
  const contract = config.contracts?.[0];

  if (!contract) {
    throw new Error("No contract entry found in config.");
  }

  const metadata = contract.metadata || {};
  const mediaDir = path.resolve(process.cwd(), metadata.mediaDir || "./media/generated");
  const imageTemplate = metadata.imageFileTemplate || "asset-{tokenId}.svg";
  const nameTemplate = metadata.nameTemplate || `${contract.name} #{tokenId}`;
  const styleProfile = resolveStyleProfile(config, contract);

  if (!Array.isArray(contract.mints) || contract.mints.length === 0) {
    throw new Error("No mints defined in config.");
  }

  ensureDir(mediaDir);

  const writtenFiles = [];

  for (const mint of contract.mints) {
    const tokenId = String(mint.tokenId);
    const fileName = renderTemplate(mint.imageFile || imageTemplate, tokenId);
    const filePath = path.resolve(mediaDir, fileName);
    const title = renderTemplate(nameTemplate, tokenId);
    const palette = pickPalette(Number(tokenId));

    const lineOne = getPrimaryAttribute(mint.attributes, "Replica Position");
    const lineTwo = getSecondaryAttribute(mint.attributes, "Network: Sepolia");
    const lineThree = `Standard: ${String(contract.standard || "erc721").toUpperCase()}`;

    const baseParams = {
      tokenId,
      title,
      lineOne,
      lineTwo,
      lineThree,
      brand: config.reference?.project || contract.name,
      collection: contract.symbol || contract.name,
      palette,
      mintAttributes: mint.attributes || [],
    };

    const svg =
      styleProfile === "nouns"
        ? buildNounsSvg(baseParams)
        : styleProfile === "uniswap"
          ? buildUniswapSvg(baseParams)
          : buildGenericSvg(baseParams);

    fs.writeFileSync(filePath, svg, "utf8");
    writtenFiles.push(filePath);
  }

  return {
    mediaDir,
    count: writtenFiles.length,
    styleProfile,
    files: writtenFiles,
  };
}

function main() {
  const { configPath } = parseArgs();
  const result = generateCollectionMedia(configPath);

  console.log(`Generated ${result.count} premium SVG files in ${result.mediaDir}`);
  console.log(`Style profile: ${result.styleProfile}`);
  console.table(
    result.files.map((filePath) => ({
      file: path.basename(filePath),
      path: filePath,
    }))
  );
}

main();
