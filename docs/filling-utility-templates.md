# Utility Templates Befuellen

Diese Anleitung beschreibt, wie du die Utility-Templates in diesem Repo sauber befuellst und welche Eingaben wir brauchen, damit daraus echte NFT-Configs, Medien und Metadaten gebaut werden koennen.

## Ziel

Am Ende brauchst du immer vier sauber abgestimmte Bausteine:

1. eine Config in `configs/`
2. die Medien in `media/{slug}/`
3. generierte Metadaten in `metadata/{slug}/`
4. nach dem Upload eine `prepared`-Config mit finalen IPFS-URIs

Wenn einer dieser Bausteine nicht sauber vorbereitet ist, faellt der Flow spaetestens bei Metadata-Generierung, Prepare oder Deploy auseinander.

## Reihenfolge

Arbeite am besten immer in dieser Reihenfolge:

1. Profil waehlen
2. Collection und Tokenstruktur festlegen
3. Config fuellen
4. Dateinamen fuer alle Medien festschreiben
5. Medien produzieren oder generieren
6. Metadata lokal erzeugen
7. Medien und Metadata hochladen
8. mit der `prepared`-Config deployen

## Welches Profil wann?

### `utility-pass-basic`

Nimm dieses Profil, wenn du einfache ERC-721 Utility-Paesse brauchst und keine Rollen wie `minter` oder `redeemer` benoetigst.

### `utility-pass-role-based`

Nimm dieses Profil, wenn du Auralis-aehnliche Collections mit Rollen, spaeterem Minting oder Redeem-Logik brauchst.

### `utility-edition`

Nimm dieses Profil, wenn mehrere Exemplare pro Token-ID existieren sollen. Dann ist `amount` pro Mint Pflicht.

## Welche Eingaben wir mindestens brauchen

### A. Collection-Grunddaten

Diese Angaben sind immer Pflicht:

- Collection-Name
- Symbol
- Standard: ERC-721 oder ERC-1155
- gewuenschtes Profil
- Netzwerk, in der Regel `sepolia`
- maximale Anzahl an Token oder Editions
- Website oder externe Zielseite
- kurze und lange Beschreibung der Collection
- Brand- oder Projektname
- Anzahl und Namen der Kollaborateure

### B. Contract-Entscheidungen

Diese Angaben entscheiden ueber das technische Setup:

- soll es 1 Token pro ID geben oder mehrere Exemplare pro ID?
- braucht das Projekt Rollen wie `minter` oder `redeemer`?
- soll es Royalties geben oder bleiben sie bei `0`?
- gibt es einen festen Owner oder soll lokal der Deployer benutzt werden?
- gibt es spaeter einen `tokenDataContract` oder bleibt der leer?

### C. Token-Plan

Fuer jedes Mint brauchen wir mindestens:

- `tokenId`
- `tokenURI` Dateiname
- Tier- oder Produktname
- kurzer Nutzen oder Anspruch des Tokens
- welche Eigenschaften als `attributes` sichtbar sein sollen
- welche technischen oder internen Werte in `properties` stehen sollen
- bei ERC-1155: `amount`

### D. Medienplan

Fuer jeden Utility-Standard in diesem Repo sind diese Medien Pflicht:

- Token-Bild
- Token-Animation
- Token-Audio
- Collection-Cover
- Collection-Banner
- Collection-Featured-Image
- Collection-Animation
- Collection-Audio

Ohne diese Dateien wird der Prepare-Flow fuer Utility-Profile bewusst fehlschlagen.

## Welche Felder in der Config du befuellen musst

### `reference`

- `name`: offizieller Projekt- oder Collection-Name
- `standard`: `erc721` oder `erc1155`
- `maxSupply`: gesamte geplante Menge
- `mainnetContract`: nur setzen, wenn es eine reale Referenz gibt, sonst leer lassen

### Contract-Ebene

- `standard`: muss zum Profil passen
- `profile`: eines der Utility-Profile
- `name`: Contract-Name
- `symbol`: Ticker oder Kurzsymbol
- `contractURI`: Platzhalter lassen, bis der Upload gelaufen ist
- `baseTokenURI` oder `baseURI`: Platzhalter lassen, bis der Upload gelaufen ist

### `metadata`

Hier definierst du das Token-Muster:

- `mediaDir`: lokaler Medienordner
- `outputDir`: lokaler Metadata-Ordner
- `nameTemplate`: z. B. `Northstar Access Pass #{tokenId}`
- `description`: gemeinsame Grundbeschreibung fuer alle Token
- `imageBaseURI`, `animationBaseURI`, `audioBaseURI`: bis zum Upload Platzhalter
- `imageFileTemplate`, `animationFileTemplate`, `audioFileTemplate`: Dateinamensmuster
- `externalUrlBase`: Basis fuer spaetere `external_url`
- `attributes`: Traits, die jedes Token teilt

### `contractMetadata`

Hier definierst du die Collection-Darstellung:

- `outputFile`: Dateiname der Contract-Metadata
- `mediaDir`: meist derselbe Ordner wie bei `metadata.mediaDir`
- `name`, `description`
- alle Collection-Dateien fuer Bild, Banner, Featured, Animation, Audio
- `externalLink`
- `collaborators`
- `seller_fee_basis_points`
- `attributes`
- `properties`

### `mints[]`

Jeder Eintrag beschreibt genau ein NFT oder eine Edition:

- `tokenId`
- `tokenURI`
- `imageFile`
- `animationFile`
- `audioFile`
- `attributes`
- `properties`
- bei ERC-1155 zusaetzlich `amount`
- bei role-based ERC-721 optional zusaetzlich `creator`, `feeRecipients`, `feeBps`

## Benennung sauber halten

Halte Dateinamen und Tokenstruktur immer strikt synchron.

Empfehlung:

- `pass-1.json`, `pass-1.svg`, `pass-1-motion.svg`, `pass-1-preview.wav`
- `pass-2.json`, `pass-2.svg`, `pass-2-motion.svg`, `pass-2-preview.wav`

Bei ERC-1155 analog mit `edition-{tokenId}` oder einem anderen klaren Muster.

Wichtig ist nicht das konkrete Wort, sondern die Konsistenz zwischen:

- `metadata.*FileTemplate`
- `mints[].tokenURI`
- `mints[].imageFile`
- `mints[].animationFile`
- `mints[].audioFile`
- den realen Dateien in `media/{slug}/`

## Welche Eingabe du mir geben kannst, damit ich eine Collection fuer dich baue

Wenn du willst, dass ich eine neue Collection direkt fuer dich erstelle, ist dieses Input-Format am saubersten:

### Kurzbriefing

- Projektname
- Symbol
- Profil
- Standard
- Anzahl der Token oder Editionen
- Liste der Tiers oder Produkte
- Nutzen pro Tier
- Website
- Brandname
- Royalty ja oder nein
- Rollen noetig ja oder nein

### Medienbriefing

- visuelle Richtung
- pro Token: Motiv oder Kernaussage
- pro Token: Animationsidee
- pro Token: Audioidee oder Audio-Datei
- Collection-Cover-Idee
- Banner-Idee
- Featured-Image-Idee
- Collection-Loop-Idee
- Collection-Audio-Idee

### Trait-Briefing

- welche Attribute sichtbar sein sollen
- welche Properties intern bleiben sollen
- welche Begriffe fuer Tiers und Entitlements benutzt werden sollen

## Minimalbeispiel fuer ein Creator-Briefing

```text
Projektname: Atlas Pass
Symbol: ATLAS
Profil: utility-pass-basic
Standard: ERC-721
Anzahl Token: 3
Tiers:
- Starter: Dashboard Access
- Pro: Dashboard + Asset Library
- Founding: All Access + Early Drops
Website: https://example.com/atlas
Brand: Atlas
Royalty: 0
Rollen: nein
Look: clean, premium, calm, technical
Audio: pro Token kurzer synth tone
```

Mit so einem Briefing kann ich bereits die Config, die Trait-Struktur und den Dateivertrag sauber aufsetzen.

## Praktische Startpunkte im Repo

- einfacher Start fuer den generischen Flow: `configs/examples/demo-membership.erc721.example.json`
- generische Vorlagen: `configs/templates/`
- Standards: `docs/utility-token-standards.md`
- genauer Bedienpfad: `docs/usage-guide.md`

## Checkliste vor dem ersten Run

Bevor du `metadata:generate` oder `prepare:media` startest, pruefe diese Punkte:

1. Das richtige Profil ist gesetzt.
2. Alle Pflichtfelder in `metadata` und `contractMetadata` sind ausgefuellt.
3. Jeder Mint hat `tokenId`, `tokenURI`, `imageFile`, `animationFile`, `audioFile`, `attributes` und `properties`.
4. Bei ERC-1155 hat jeder Mint auch `amount`.
5. Alle genannten Dateien liegen wirklich im passenden `mediaDir`.
6. Die Dateinamen in der Config stimmen exakt mit den realen Dateien ueberein.
7. `contractURI` und Base-URIs sind noch Platzhalter, solange kein Upload erfolgt ist.

## Empfohlene Befehle

Fuer eine neue Collection auf Basis eines Templates:

```bash
npm run metadata:generate -- ./configs/deine-collection.json
npm run prepare:media -- ./configs/deine-collection.json
npm run deploy -- ./prepared/deine-collection.prepared.json sepolia
```

Wenn du zuerst eine einfache Demo pruefen willst:

```bash
npm run example:media
npm run example:metadata
npm run example:deploy:hardhat
```

Wenn du mir als Nächstes die echten Collection-Daten gibst, kann ich die Northstar-Starterdatei direkt in deine echte Utility-Collection umwandeln.