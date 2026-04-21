---
description: "Use when user asks for mock NFTs for a brand/project or provides a mainnet contract address and wants a replica-ready setup with config, media, metadata, Pinata upload, and prepared deploy file."
name: "Create Mock NFT Replica"
argument-hint: "Project name or mainnet address, optional token count, optional style notes (example: linksdao or 0x..., 10, membership style)"
agent: "agent"
---

Create a replica-ready NFT mock package in this workspace for the requested project.

User input:

- Target project/collection name and/or mainnet contract address
- Optional token count (default: 10)
- Optional style notes

Goals:

1. Choose the most replica-faithful token standard automatically (`erc721` or `erc1155`; use `erc20` only if clearly token-like and non-NFT).
2. Prefer mainnet-address-driven replication whenever an address is provided.
3. Prepare all data and assets so the user only needs to trigger deploy.
4. Do not run Sepolia deploy unless the user explicitly asks.

Mainnet address rules:

- If the user provides a contract address, treat it as the primary source of truth.
- Resolve network and token standard from on-chain/public verified data when possible.
- Use observed metadata style (name/symbol/token naming conventions) to shape the replica config.
- Persist the address in `reference.mainnetContract` in the generated config.
- If multiple contracts exist for one brand and no address is provided, choose the best candidate and clearly state the assumption.

Workspace rules:

- Reuse existing deployment pipeline and scripts in [scripts/deploy.js](../../scripts/deploy.js), [scripts/deploy-from-config.js](../../scripts/deploy-from-config.js), [scripts/generate-metadata.js](../../scripts/generate-metadata.js), and [scripts/prepare-media.js](../../scripts/prepare-media.js).
- Prefer premium layered SVG media generation with [scripts/generate-media.js](../../scripts/generate-media.js) before metadata generation.
- Place new files under:
  - `configs/<slug>.<standard>.sepolia.json`
  - `media/<slug>/...`
  - `metadata/<slug>/...` (generated)
  - `prepared/<slug>.<standard>.sepolia.prepared.json` (generated)
- Keep existing Flyfish and Blockbar files intact.

Execution steps:

1. Resolve reference first:
  - If address is supplied: analyze that contract first.
  - If only a name is supplied: find best mainnet reference address and mention confidence/assumption.
2. Infer standard with short rationale based on address data and public signals (supply/edition mechanics, known collection behavior, fungible vs non-fungible semantics).
3. Create a new config file with:
   - network `sepolia`
  - `reference.mainnetContract` when available
   - metadata block (`mediaDir`, `outputDir`, `nameTemplate`, `description`, image templates/extensions)
   - deterministic mints for the requested count
   - realistic attributes and display metadata
4. Generate themed local media files (SVG preferred) for each token, using premium visual quality:
  - strong art direction and palette
  - layered depth (gradients, glow, subtle texture/noise)
  - clear typographic hierarchy
  - collection-specific motifs rather than generic placeholders
5. Generate metadata from config.
6. Run media preparation/upload to Pinata to create final IPFS-linked prepared config.
7. Validate by compiling and doing a local `hardhat` deploy from the prepared config.

Output requirements:

- Report resolved mainnet reference address (or explicitly state none found).
- Report chosen standard and reason.
- Report created/updated file paths.
- Report whether metadata generation and media preparation succeeded.
- Report final deploy command the user can run for Sepolia.
- If any external info is uncertain, state assumptions clearly.

Safety and quality:

- Prefer minimal, targeted edits.
- Preserve existing project conventions.
- If required credentials are missing (for example Pinata keys), stop at the highest completed stage and provide exact next command.
