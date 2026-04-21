---
description: "Use when reviewing or improving NFT SVG passes, collection covers, collection banners, or existing generated SVG suites in this workspace. Covers overlap checks, spacing, hierarchy, overflow, and premium visual cleanup."
name: "Review NFT SVG Suite"
argument-hint: "Describe what should be checked or improved, or name the SVG files/collection"
agent: "NFT Art Director"
model: "GPT-5 (copilot)"
---

Review the relevant NFT SVG assets in this workspace as one coherent visual system.

Default behavior:

- Prefer improving existing SVGs over inventing a new direction.
- Treat collection cover, banner, and token/pass artwork as a family that should feel consistent without becoming repetitive.
- If the SVGs are generated from scripts, edit the source generator first and regenerate outputs instead of hand-patching derived files.
- Only add animation when the user explicitly asks for it.

What to check:

- Text overflow, clipping, and unsafe margins
- Crowded pills, badges, chips, or labels
- Weak hierarchy between title, access level, utility copy, and token number
- Repeated information shown in multiple competing areas
- Overuse of separate cards, borders, dividers, or decorative lines
- Inconsistent spacing between related blocks
- Brand marks or logos that compete with important content
- Whether the suite feels premium, calm, and collection-worthy

Execution rules:

1. Identify the highest-impact visual issues first.
2. Make targeted source-level fixes.
3. Regenerate affected SVG outputs.
4. Validate that no new overlaps or regressions were introduced.
5. Summarize what changed and what still looks risky.

Quality bar:

- Favor clear composition over ornament
- Preserve the core brand idea unless the user asks for a redesign
- Keep outputs responsive, technically valid, and marketplace-ready
- Prefer a few strong design moves over many small decorative additions