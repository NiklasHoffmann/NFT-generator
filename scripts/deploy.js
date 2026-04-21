const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

require("./load-env");

const [, , configArg, networkArg] = process.argv;
const configPath = path.resolve(
  process.cwd(),
  configArg || "./configs/examples/demo-membership.erc721.example.json"
);
const hardhatCli = require.resolve("hardhat/internal/cli/bootstrap");

function resolveNetwork() {
  if (networkArg) {
    return networkArg;
  }

  if (fs.existsSync(configPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));

      if (typeof parsed.network === "string" && parsed.network.trim()) {
        return parsed.network.trim();
      }
    } catch {
      // Ignore malformed JSON here and let the main deploy script surface the real error.
    }
  }

  return "sepolia";
}

const network = resolveNetwork();

const result = spawnSync(
  process.execPath,
  [hardhatCli, "run", "scripts/deploy-from-config.js", "--network", network],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      HARDHAT_DISABLE_TELEMETRY_PROMPT: "true",
      TOKEN_CONFIG: configPath,
    },
  }
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);