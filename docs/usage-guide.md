# Bedienungsanleitung

Diese Anleitung zeigt den genauen Bedienpfad fuer das Repo, zuerst mit der mitversionierten Demo-Config und danach mit einer eigenen Collection.

## Demo ohne Upload

Die Demo-Config liegt in `configs/examples/demo-membership.erc721.example.json` und ist absichtlich klein gehalten.

### 1. Abhaengigkeiten installieren

```bash
npm install
```

### 2. Token-Bilder generieren

```bash
npm run example:media
```

Erwartetes Ergebnis:

- SVG-Dateien in `media/demo-membership/`

### 3. Token-Metadaten erzeugen

```bash
npm run example:metadata
```

Erwartetes Ergebnis:

- JSON-Dateien in `metadata/demo-membership/`

### 4. Lokal deployen

```bash
npm run example:deploy:hardhat
```

Erwartetes Ergebnis:

- lokaler Hardhat-Deploy
- neue Datei in `deployments/`

Dieser Flow benoetigt weder Pinata noch Sepolia-Zugangsdaten.

## Eigene Collection anlegen

### 1. Config auswaehlen

Fuer einfache Collections:

- `configs/examples/demo-membership.erc721.example.json` kopieren

Fuer Utility-Collections:

- `configs/templates/utility-pass-basic.erc721.template.json`
- `configs/templates/utility-pass-role-based.erc721.template.json`
- `configs/templates/utility-edition.erc1155.template.json`

### 2. Config anpassen

Passe mindestens diese Bereiche an:

- `reference`
- `contracts[0].name`
- `contracts[0].symbol`
- `contracts[0].metadata`
- `contracts[0].mints`

Bei Utility-Profilen zusaetzlich:

- `contracts[0].contractMetadata`

### 3. Medien erzeugen oder ablegen

Wenn du generische SVG-Token erstellen willst:

```bash
npm run media:generate -- ./configs/deine-collection.json
```

Wenn du eigene Dateien verwenden willst, lege sie direkt in `contracts[0].metadata.mediaDir` ab.

### 4. Metadaten lokal erzeugen

```bash
npm run metadata:generate -- ./configs/deine-collection.json
```

Das Skript liest die Config und schreibt die Token-Metadaten in `contracts[0].metadata.outputDir`.

### 5. Upload und Prepared-Config erzeugen

Dafuer brauchst du Pinata-Zugangsdaten in `.env` oder `.env.local`.

```bash
npm run prepare:media -- ./configs/deine-collection.json
```

Das Skript:

- laedt die referenzierten Medien hoch
- schreibt finale Metadaten mit IPFS-Links
- laedt diese Metadaten hoch
- erzeugt eine neue Datei in `prepared/`

### 6. Nach Hardhat oder Sepolia deployen

Lokal:

```bash
npm run deploy -- ./configs/deine-collection.json hardhat
```

Nach Sepolia mit vorbereiteter Config:

```bash
npm run deploy -- ./prepared/deine-collection.prepared.json sepolia
```

Direkt aus dem Prepare-Flow heraus:

```bash
npm run deploy:auto -- ./configs/deine-collection.json sepolia
```

## Was welches Skript macht

- `scripts/generate-media.js`: generiert statische SVG-Token-Bilder fuer die in der Config beschriebenen Mints
- `scripts/generate-metadata.js`: erzeugt lokale Token- und optional Contract-Metadaten aus einer Config
- `scripts/prepare-media.js`: laedt Medien und Metadaten hoch und erzeugt eine deploybare Prepared-Config
- `scripts/deploy.js`: startet Hardhat-Deploys anhand einer Config-Datei

## Typische Fehlerquellen

1. Die Dateinamen in `mints[]` stimmen nicht mit den echten Medien-Dateien ueberein.
2. `tokenURI` fehlt in einem Mint-Eintrag.
3. Bei Utility-Profilen fehlen Pflichtfelder in `metadata` oder `contractMetadata`.
4. Fuer `prepare:media` fehlen Pinata-Zugangsdaten.
5. Fuer Sepolia fehlt `SEPOLIA_RPC_URL` oder `PRIVATE_KEY`.