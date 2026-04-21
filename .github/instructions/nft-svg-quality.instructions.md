---
description: "Use when editing or reviewing NFT SVG files, collection covers, collection banners, token pass artwork, or SVG generator scripts in this repo. Covers premium layout hierarchy, spacing, text wrapping, calm composition, and generator-first fixes."
name: "NFT SVG Quality"
applyTo:
  - "scripts/**/*.js"
  - "media/**/*.svg"
---

# NFT SVG Quality Rules

- For generated assets, change the generator before changing emitted SVG files. In this repo, prefer editing the generator script that actually produces the affected assets.
- Treat layout failures as correctness bugs. Text clipping, overlapping badges, cramped corners, and accidental duplication are not acceptable cosmetic leftovers.
- Keep one dominant focal area per asset. Secondary metadata must support the composition rather than compete with it.
- Prefer calm, premium layouts. Avoid piling up multiple cards, thick borders, divider lines, and decorative pills unless they add clear structure.
- Long labels must be wrapped deliberately. Do not rely on lucky text lengths.
- Keep token numbers visually subordinate and away from the strongest brand mark or icon.
- Make utility or unlock information easy to scan, with enough surrounding space to feel intentional.
- Use logos and brand motifs sparingly. Small marks are better than repeated large symbols.
- Preserve family resemblance across pass SVGs, the collection cover, and the banner, but avoid repeating the same content blocks in all three.
- When a change touches generated visuals, regenerate the outputs and verify the affected files before considering the task done.