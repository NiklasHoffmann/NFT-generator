# NFT Generator

Generischer NFT-Generator auf Hardhat-Basis fuer JSON-definierte ERC-721- und ERC-1155-Collections. Das Repo deckt vier Schritte ab: lokale Medien erzeugen, Metadaten generieren, Medien und Metadaten optional zu Pinata hochladen und die fertige Config deployen.

Die oeffentliche Repo-Version ist bewusst generisch gehalten:

- konkrete Projekt-Configs werden nicht mitversioniert
- generierte Medien, Deployments, Prepared-Files und generierte Metadaten werden ignoriert
- es gibt genau eine nachvollziehbare Demo-Config
- die Templates fuer Utility-Profile bleiben als Startpunkte erhalten

## Voraussetzungen

- Node.js 18 oder neuer
- npm
- fuer Sepolia-Deploys: RPC-URL und Private Key
- fuer `prepare:media`: Pinata-Zugangsdaten

## Installation

```bash
npm install
```

Optional `.env.example` nach `.env` oder `.env.local` kopieren und befuellen:

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_wallet_private_key_with_or_without_0x

DEPLOY_OWNER=0x1234567890abcdef1234567890abcdef12345678
DEPLOY_RECIPIENT=0xabcdefabcdefabcdefabcdefabcdefabcdefabcd
DEFAULT_ROYALTY_RECEIVER=0x1234567890abcdef1234567890abcdef12345678
DEFAULT_ROYALTY_BPS=500

PINATA_JWT=your_pinata_jwt
PINATA_API_KEY=your_pinata_api_key
PINATA_API_SECRET=your_pinata_api_secret
```

## Repo-Aufbau

- `contracts/`: Solidity-Contracts
- `scripts/`: Generator-, Metadata-, Upload- und Deploy-Skripte
- `configs/templates/`: Utility-Templates
- `configs/examples/`: einziges mitversioniertes Demo-Beispiel
- `docs/`: Bedienung und Schema-Dokumentation

## Schnellstart

Die kuerzeste Demo ist eine kleine ERC-721-Collection mit zwei Tokens.

1. SVG-Bilder aus der Demo-Config erzeugen:

```bash
npm run example:media
```

2. Lokale Token-Metadaten erzeugen:

```bash
npm run example:metadata
```

3. Lokal auf Hardhat deployen:

```bash
npm run example:deploy:hardhat
```

Damit kannst du den gesamten Grundflow ohne Pinata und ohne Sepolia pruefen.

## So bedienst du den Generator

### 1. Eigene Config anlegen

Nutze entweder:

- `configs/examples/demo-membership.erc721.example.json` als schlanke ERC-721-Basis
- `configs/templates/utility-pass-basic.erc721.template.json`
- `configs/templates/utility-pass-role-based.erc721.template.json`
- `configs/templates/utility-edition.erc1155.template.json`

### 2. Medien erzeugen oder ablegen

Fuer einfache statische Token-Bilder:

```bash
npm run media:generate -- ./configs/deine-collection.json
```

Das Skript `scripts/generate-media.js` erzeugt Token-Bilder anhand der `mints[]` und schreibt sie in `mediaDir`.

Wenn du statt generierter SVGs eigene Dateien verwenden willst, lege sie direkt im konfigurierten `mediaDir` ab.

### 3. Lokale Metadaten generieren

```bash
npm run metadata:generate -- ./configs/deine-collection.json
```

Ergebnis: JSON-Dateien in `metadata.outputDir`.

### 4. Medien und Metadaten zu Pinata hochladen

```bash
npm run prepare:media -- ./configs/deine-collection.json
```

Ergebnis:

- Upload der referenzierten Medien
- Upload der erzeugten Token-Metadaten
- neue Datei in `prepared/`, die direkt fuer Deploys nutzbar ist

### 5. Deployen

Mit Original-Config:

```bash
npm run deploy -- ./configs/deine-collection.json sepolia
```

Mit vorbereiteter Config:

```bash
npm run deploy -- ./prepared/deine-collection.prepared.json sepolia
```

Komplett automatisch nach dem Upload:

```bash
npm run deploy:auto -- ./configs/deine-collection.json sepolia
```

## Exakter Demo-Flow

Der komplette Bedienpfad mit der mitversionierten Beispiel-Config steht in `docs/usage-guide.md`.

## Utility-Profile

Fuer Collections mit verpflichtendem Medienstack und klaren Profilregeln:

- `utility-pass-basic`
- `utility-pass-role-based`
- `utility-edition`

Details stehen in `docs/utility-token-standards.md`.
Die konkrete Ausfuellhilfe steht in `docs/filling-utility-templates.md`.

## Lizenz

Das komplette Repository steht unter der Apache License 2.0, sofern bei einzelnen Dateien oder Inhalten nichts anderes vermerkt ist.

Siehe `LICENSE`.

## Wichtige Ausgabeordner

- `media/`: lokal erzeugte oder abgelegte Token- und Collection-Medien
- `metadata/`: lokal erzeugte Token- und optional Contract-Metadaten
- `prepared/`: fuer Deploys vorbereitete Configs mit finalen IPFS-URIs
- `deployments/`: Deploy-Ergebnisse mit Contract-Adressen

Diese Ordner sind absichtlich in `.gitignore`, damit die Repo-Version sauber und generisch bleibt.