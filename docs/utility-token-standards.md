# Utility Token Standards

Dieses Repo nutzt fuer Utility-NFTs ein gemeinsames Basisschema mit drei Profilen. Ziel ist eine wiederverwendbare, oeffentlich verteilbare Struktur fuer Collections mit klar definierten Contract-, Metadata- und Medienanforderungen.

## Profile

### `utility-pass-basic`

- Standard: `erc721`
- Contract-Ziel: `MockERC721Collection`
- Einsatzzweck: einfache Utility-Paesse ohne Rollenlogik
- Medienpflicht: Token-Bild, Token-Animation, Token-Audio, Collection-Cover, Collection-Banner, Collection-Featured-Image, Collection-Animation, Collection-Audio

### `utility-pass-role-based`

- Standard: `erc721`
- Contract-Ziel: `ReplicaNamelessToken`
- Einsatzzweck: Utility-Paesse mit `minters`, `redeemers` oder spaeterer Batch-Seeding-Logik
- Legacy-Alias im Repo: `auralis-access`

### `utility-edition`

- Standard: `erc1155`
- Contract-Ziel: `MockERC1155Collection`
- Einsatzzweck: Utility-Produkte mit mehrfacher Auflage pro Token-ID
- Zusatzpflicht pro Mint: `amount`

## Gemeinsames Basisschema

Alle Utility-Profile verwenden dasselbe Grundgeruest:

```json
{
  "network": "sepolia",
  "reference": {
    "name": "Collection Name",
    "standard": "erc721",
    "maxSupply": "2"
  },
  "contracts": [
    {
      "standard": "erc721",
      "profile": "utility-pass-basic",
      "name": "Collection Name",
      "symbol": "UTIL",
      "contractURI": "ipfs://REPLACE_WITH_CONTRACT_METADATA_CID",
      "baseTokenURI": "ipfs://REPLACE_WITH_TOKEN_BASE_CID/",
      "metadata": {},
      "contractMetadata": {},
      "display": {},
      "mints": []
    }
  ]
}
```

## Pflichtfelder fuer Utility-Profile

### `metadata`

- `mediaDir`
- `outputDir`
- `nameTemplate`
- `description`
- `imageBaseURI`
- `imageFileTemplate`
- `imageExtensions`
- `animationBaseURI`
- `animationFileTemplate`
- `animationExtensions`
- `audioBaseURI`
- `audioFileTemplate`
- `audioExtensions`
- `externalUrlBase`
- `attributes`

### `contractMetadata`

- `outputFile`
- `mediaDir`
- `name`
- `description`
- `imageBaseURI`
- `imageFile`
- `bannerImageBaseURI`
- `bannerImageFile`
- `featuredImageBaseURI`
- `featuredImageFile`
- `animationBaseURI`
- `animationFile`
- `audioBaseURI`
- `audioFile`
- `externalLink`
- `collaborators`
- `attributes`
- `properties`

### `mints[]`

- `tokenId`
- `tokenURI`
- `imageFile`
- `animationFile`
- `audioFile`
- `attributes`
- `properties`
- fuer `utility-edition` zusaetzlich `amount`

## Contract-Mapping

- `utility-pass-basic` deployt ueber `MockERC721Collection`
- `utility-pass-role-based` deployt ueber `ReplicaNamelessToken`
- `utility-edition` deployt ueber `MockERC1155Collection`

## Dateivertrag

- Configs liegen in `configs/`
- Token-Medien liegen in `media/{slug}/`
- Generierte Token- und Contract-Metadaten landen in `metadata/{slug}/`
- Uploadte und deployment-bereite Configs landen in `prepared/`
- die oeffentliche Repo-Version enthaelt nur Templates und ein Demo-Beispiel unter `configs/examples/`

## Templates

Startpunkte fuer neue Utility-Collections:

- `configs/templates/utility-pass-basic.erc721.template.json`
- `configs/templates/utility-pass-role-based.erc721.template.json`
- `configs/templates/utility-edition.erc1155.template.json`
- `configs/examples/demo-membership.erc721.example.json` als schlanke Referenz fuer den allgemeinen JSON-Flow

## Pipeline-Regeln

- `scripts/generate-metadata.js` validiert Utility-Pflichtfelder vor der Metadata-Erzeugung.
- `scripts/prepare-media.js` validiert dieselben Pflichtfelder vor Upload und Prepared-Config-Erzeugung.
- `scripts/deploy-from-config.js` validiert Utility-Profile waehrend der Config-Normalisierung und mappt `utility-pass-role-based` auf `ReplicaNamelessToken`.
- Royalties bleiben standardmaessig optional; fuer die Utility-Templates sind sie initial auf `0` vorgesehen.

## Praktischer Einsatz

Fuer oeffentliche Repos empfiehlt sich dieser Ablauf:

1. Template nach `configs/` kopieren und lokal ausfuellen.
2. Medien in `metadata.mediaDir` ablegen.
3. `npm run metadata:generate -- ./configs/deine-datei.json`.
4. `npm run prepare:media -- ./configs/deine-datei.json`.
5. `npm run deploy -- ./prepared/deine-datei.prepared.json sepolia`.