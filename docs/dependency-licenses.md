# Dependency Licenses

This document records the package and dependency licenses currently used by this project.

Scope:

- Included: packages, libraries, and dependencies from the npm project
- Excluded: images, SVGs, audio, fonts, media, copied text, and any non-package assets

This is a technical inventory, not legal advice.

## Sources

- `package.json`
- `package-lock.json`
- installed package metadata from `node_modules/**/package.json`

Audit basis:

- ecosystem: npm
- based on installed packages: yes
- lockfile version: 3
- root package: `mock-token-deployer@1.0.0`
- repository license: `Apache-2.0`

## Direct Dependencies

| Package | Version | License | Category |
| --- | --- | --- | --- |
| `@nomicfoundation/hardhat-toolbox` | `5.0.0` | `MIT` | `devDependency` |
| `@openzeppelin/contracts` | `5.6.1` | `MIT` | `dependency` |
| `dotenv` | `16.6.1` | `BSD-2-Clause` | `devDependency` |
| `hardhat` | `2.28.6` | `MIT` | `devDependency` |

Assessment:

- all direct dependencies currently use permissive licenses
- no direct dependency currently showed an unknown or missing license field

## Installed Dependency Summary

Snapshot totals:

- installed package instances checked: `595`
- unique `name@version` pairs: `539`

By dependency class:

| Class | Count |
| --- | ---: |
| `prod` | `1` |
| `dev` | `584` |
| `devOptional` | `10` |

By license string:

| License | Count |
| --- | ---: |
| `MIT` | `493` |
| `ISC` | `44` |
| `BSD-3-Clause` | `23` |
| `0BSD` | `7` |
| `BSD-2-Clause` | `6` |
| `MPL-2.0` | `6` |
| `Apache-2.0` | `3` |
| `MIT OR CC0-1.0` | `3` |
| `BSD` | `3` |
| `BSD-3-Clause OR MIT` | `1` |
| `MIT AND BSD-3-Clause` | `1` |
| `LGPL-3.0` | `1` |
| `PSF` | `1` |
| `Python-2.0` | `1` |
| `WTFPL` | `1` |
| `WTFPL OR MIT` | `1` |

## Notable Cases

### Unknown Or Missing

No packages with unknown or missing license metadata were found in this snapshot.

### Weak Copyleft

These packages are worth keeping visible in compliance reviews:

| Package | Version | License |
| --- | --- | --- |
| `@ethereumjs/rlp` | `4.0.1` | `MPL-2.0` |
| `@ethereumjs/rlp` | `5.0.2` | `MPL-2.0` |
| `@ethereumjs/util` | `8.1.0` | `MPL-2.0` |
| `@ethereumjs/util` | `9.1.0` | `MPL-2.0` |
| `ethereumjs-util` | `7.1.5` | `MPL-2.0` |
| `rlp` | `2.2.7` | `MPL-2.0` |
| `web3-utils` | `1.10.4` | `LGPL-3.0` |

### Dual Or Multi-License Packages

| Package | Version | License |
| --- | --- | --- |
| `amdefine` | `1.0.1` | `BSD-3-Clause OR MIT` |
| `sha.js` | `2.4.12` | `MIT AND BSD-3-Clause` |
| `string-format` | `2.0.0` | `WTFPL OR MIT` |
| `type-fest` | `0.7.1` | `MIT OR CC0-1.0` |
| `type-fest` | `0.20.2` | `MIT OR CC0-1.0` |
| `type-fest` | `0.21.3` | `MIT OR CC0-1.0` |

### Strong Copyleft

No GPL or AGPL packages were identified in this snapshot.

### "SEE LICENSE IN" Cases

No `SEE LICENSE IN` cases were identified in this snapshot.

## Practical Reading

- Direct dependencies are currently low-risk from a license-type perspective.
- The main review-relevant transitive package is `web3-utils@1.10.4` with `LGPL-3.0`.
- Several Ethereum utility packages are under `MPL-2.0`, which is typically treated as weak copyleft.
- The dependency tree is dominated by permissive licenses.

## Re-Run Guidance

Re-run this inventory whenever one of these changes:

- `package.json`
- `package-lock.json`
- installed dependency versions in `node_modules`

Recommended output fields for future refreshes:

- package name
- version
- license
- direct or transitive status
- noteworthy classification such as permissive, weak copyleft, strong copyleft, or unknown