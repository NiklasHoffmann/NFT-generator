const { spawnSync } = require("child_process");

const hardhatCli = require.resolve("hardhat/internal/cli/bootstrap");
const hardhatArgs = process.argv.slice(2);

const result = spawnSync(process.execPath, [hardhatCli, ...hardhatArgs], {
  stdio: "inherit",
  env: {
    ...process.env,
    HARDHAT_DISABLE_TELEMETRY_PROMPT: "true",
  },
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);