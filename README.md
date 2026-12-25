# Map Presenter

Eine lokale, datengetriebene Webanwendung für interaktive Kampagnenkarten und bildschirmfüllende Screenshot-Präsentationen. Sie eignet sich für Pen-&-Paper-Kampagnen, Weltkarten, Reiseübersichten und andere locationsbasierte Präsentationen.

## Funktionen

- responsive Kartenansicht mit normalisierten Markern
- durchsuchbare POI-Liste, auch ohne gesetzte Marker verwendbar
- beliebig viele Kampagnen in einer Installation, Inhalte getrennt vom App-Code
- integrierter Markereditor mit JSON-Export
- bildschirmfüllender Präsentationsmodus
- Steuerung über Maus, Pfeiltasten, Leertaste und Escape
- Vollbildmodus und Vorladen benachbarter Bilder
- Orte auf der Karte verstecken und nach und nach enthüllen
- lokale JSON-Konfiguration ohne Backend oder Datenbank
- Inhaltsmanager zum Hochladen von Karten und Slides
- lokale Browser-Datenbank mit ZIP-Import und -Export
- vollständig offline nutzbar
- optional als statische Website (z. B. Cloudflare Pages), Bilder bleiben auf dem eigenen Rechner

## Voraussetzungen

- Node.js 20 oder neuer
- npm

## Installation und Start

```powershell
npm install
npm run dev
```

Unter Windows kann anschließend auch `Start_MapPresenter.cmd` doppelt angeklickt werden. Beim ersten `npm install` wird automatisch eine neutrale Demo-Kampagne eingerichtet, sofern im Kampagnen-Ordner noch keine Kampagne liegt.

## Produktions-Build

```powershell
npm run build
npm run preview
```

Der Build kopiert alle Kampagnen nach `dist/campaign-files/`. (Für eine Website ohne mitkopierte Bilder siehe [Auf Cloudflare Pages betreiben](#auf-cloudflare-pages-betreiben-bilder-bleiben-lokal).) Der Inhalt von `dist/` kann dann über jeden statischen Webserver ausgeliefert werden, der unbekannte Pfade auf `index.html` umleitet. Zur Laufzeit werden keine externen Dienste benötigt.

## Auf Cloudflare Pages betreiben (Bilder bleiben lokal)

Der Map Presenter kann als reine statische Website im Internet laufen, ohne dass Karten und Screenshots hochgeladen werden. Online liegt nur die App selbst (etwa 0,5 MB). Beim Öffnen fragt sie nach deinem **Kampagnen-Ordner auf diesem Rechner** und liest die Bilder direkt von der Festplatte. Es entstehen keine Speicherkosten, egal wie viele Bilder die Kampagnen haben.

So funktioniert es im Browser:

- **Chrome und Edge:** Beim ersten Mal **Ordner wählen** und den Kampagnen-Ordner auswählen (z. B. `D:\Pen-and-Paper\Kampagnen`). Der Browser merkt sich den Ordner. Nach einem Neustart genügt ein Klick auf **„Kampagnen“ wieder öffnen** und die Bestätigung des Zugriffs.
- **Firefox und Safari:** Der Ordner muss nach jedem Neuladen erneut gewählt werden. Der Browser fragt dabei eventuell, ob die Dateien „hochgeladen“ werden sollen. Das ist nur die Standardformulierung, die Dateien verlassen den Rechner nicht.
- Gewählt werden kann der Kampagnen-Ordner (ein Unterordner pro Kampagne) oder der Ordner einer einzelnen Kampagne. Über **Ordner** in der Kopfzeile lässt sich jederzeit ein anderer Ordner öffnen.
- Die Kampagnen sind nur auf Geräten sichtbar, auf denen der Ordner liegt. Liegt er in einem Cloud-Ordner wie OneDrive oder Dropbox, funktioniert es auf allen Rechnern, die ihn synchronisieren.
- Im Inhaltsmanager hochgeladene Karten und Slides landen wie bisher in der Browser-Datenbank dieses Browsers, nicht bei Cloudflare.

### Einrichten über GitHub (empfohlen)

1. Im Cloudflare-Dashboard **Workers & Pages → Erstellen → Pages → Mit Git verbinden** wählen und dieses Repository auswählen.
2. Build-Einstellungen:
   - Framework-Voreinstellung: **Keine**
   - Build-Befehl: `npm run build:cloudflare`
   - Build-Ausgabeverzeichnis: `dist`
3. **Speichern und bereitstellen.** Nach etwa einer Minute ist die App unter `https://<projektname>.pages.dev` erreichbar. Jeder Push auf den Hauptbranch aktualisiert sie automatisch.

Die Node-Version legt die Datei `.node-version` fest. Weil `dist/` keine `404.html` enthält, leitet Cloudflare Pages alle Pfade wie `/erdnd/location/xyz` automatisch auf die App um.

### Ohne GitHub direkt hochladen

```powershell
npm run build:cloudflare
npx wrangler pages deploy dist --project-name map-presenter
```

Beim ersten Aufruf öffnet `wrangler` ein Browserfenster zur Anmeldung bei Cloudflare.

### Lokal ausprobieren

`npm run dev:folder` startet die App im selben Modus wie auf Cloudflare, also mit Ordnerauswahl statt mit dem Kampagnen-Ordner aus der Konfiguration. Der normale Betrieb mit `npm run dev` bzw. `Start_MapPresenter.cmd` bleibt unverändert.

### Zugriff schützen (optional)

Die App enthält keine Kampagneninhalte, deshalb sieht ein Fremder unter der Adresse nur die leere Ordnerauswahl. Wer die Seite trotzdem nicht öffentlich haben möchte, kann sie in Cloudflare unter **Zero Trust → Access** mit einer Anmeldung per E-Mail-Code schützen (bis 50 Nutzer kostenlos).

## Kampagnen

Der Map Presenter enthält selbst keine Kampagneninhalte. Jede Kampagne ist ein eigener Ordner in einem **Kampagnen-Ordner**, der unabhängig vom App-Code liegt. Eine Installation kann beliebig viele Kampagnen zeigen, z. B. ERDND und PR Dungeon.

```text
Kampagnen/
├── erdnd/
│   ├── campaign.json            { "name": "ERDND" }
│   ├── data/
│   │   ├── regions.json
│   │   ├── locations.json
│   │   └── presentations.json
│   └── assets/
│       ├── maps/
│       │   └── limgrave.webp
│       └── presentations/
│           └── alte-ruinen/
│               ├── 001.webp
│               └── 002.webp
└── pr-dungeon/
    └── …
```

- Der Ordnername ist die ID der Kampagne und erscheint in der URL (`http://localhost:5173/pr-dungeon`). Erlaubt sind Kleinbuchstaben, Ziffern und Bindestriche.
- `campaign.json` ist optional und enthält den Anzeigenamen (`name`) und eine kurze Beschreibung (`description`).
- Fehlende Dateien unter `data/` gelten als leer. Eine neue Kampagne darf also auch ganz ohne Daten starten.
- Bei mehreren Kampagnen zeigt die Startseite eine Auswahl, bei genau einer öffnet sie direkt. Gewechselt wird über den Kampagnennamen oben links.

### Wo liegt der Kampagnen-Ordner?

Standardmäßig ist es `campaigns/` im Projektordner (nicht in Git). Ein beliebiger anderer Ort, z. B. neben deinen Notizen oder in einem Cloud-Ordner, lässt sich auf zwei Wegen festlegen:

1. Datei `map-presenter.config.json` im Projektordner anlegen (Vorlage: `map-presenter.config.example.json`):

   ```json
   { "campaignsDir": "D:\\Pen-and-Paper\\Kampagnen" }
   ```

2. oder die Umgebungsvariable `MAP_PRESENTER_CAMPAIGNS` setzen. Sie hat Vorrang vor der Datei.

Beim Start zeigt die Konsole an, welcher Ordner verwendet wird. Neue Kampagnen und Dateien werden ohne Neustart erkannt, ein Neuladen der Seite genügt.

### Neue Kampagne anlegen

```powershell
npm run new:campaign -- "PR Dungeon"
```

Das legt `pr-dungeon/` mit leeren Datendateien an. Alternativ einfach den Ordner von Hand anlegen.

### Inhalte über die Anwendung pflegen

Über **Inhalte** in der Kopfzeile öffnet sich der Inhaltsmanager der gerade geöffneten Kampagne. Dort können ohne Dateibearbeitung:

- neue Karten und Regionen angelegt werden,
- neue POIs mit mehreren Slides hinzugefügt werden,
- weitere Slides an bestehende POIs angehängt werden,
- Kampagnendaten und Bilder als ZIP gesichert und wieder importiert werden.

Hochgeladene Inhalte werden pro Kampagne getrennt in der Browser-Datenbank (IndexedDB) gespeichert und mit den Dateien aus dem Kampagnen-Ordner zusammengeführt. Sie sind an das Browserprofil gebunden. Für Sicherung oder Browserwechsel regelmäßig ein ZIP-Backup exportieren.

### Region hinzufügen

`data/regions.json` der Kampagne:

```json
[
  {
    "id": "ebene-1",
    "name": "Ebene 1",
    "map": "assets/maps/ebene-1.webp",
    "featuredPresentationId": "eingang",
    "featuredLabel": "Eingang"
  }
]
```

Bildpfade sind relativ zum Ordner der Kampagne. Die ältere Schreibweise `/assets/…` funktioniert weiterhin und zeigt auf denselben Ort. Vollständige URLs (`https://…`) werden unverändert übernommen. Sobald eine Kampagne mindestens zwei Regionen hat, erscheint in der Kopfzeile eine Kartenauswahl.

### Präsentation hinzufügen

`data/presentations.json` der Kampagne:

```json
{
  "id": "alte-ruinen",
  "title": "Alte Ruinen",
  "region": "ebene-1",
  "slides": [
    "assets/presentations/alte-ruinen/001.webp",
    "assets/presentations/alte-ruinen/002.webp"
  ]
}
```

Slides sollten mit führenden Nullen benannt werden. Jedes Bildformat, das der Browser anzeigen kann, funktioniert; WebP ist wegen der kleinen Dateien empfehlenswert. Das vollständige Bild bleibt durch `object-fit: contain` sichtbar und wird nicht verzerrt.

### Marker positionieren

1. Kampagne öffnen.
2. **Marker bearbeiten** auswählen.
3. Einen POI aus der Liste wählen.
4. Auf die gewünschte Kartenposition klicken.
5. Weitere Marker setzen oder verschieben.
6. **Im Ordner speichern** auswählen. Die Koordinaten landen direkt in `data/locations.json` im Ordner der Kampagne.

**Im Ordner speichern** gibt es mit `npm run dev` und auf Cloudflare Pages in Chrome und Edge (der Browser fragt beim ersten Speichern, ob die App in den Ordner schreiben darf). In Firefox und Safari oder bei `npm run preview` stattdessen **JSON exportieren** wählen und die heruntergeladene Datei als `data/locations.json` in den Ordner der Kampagne legen.

Weil Karten, Slides und Koordinaten so alle im Kampagnenordner liegen, lässt er sich auf ein anderes Gerät kopieren oder per OneDrive, Dropbox o. Ä. synchronisieren und dort genauso öffnen. Nur Inhalte, die über **Inhalte** hochgeladen wurden, bleiben im jeweiligen Browser; sie werden mit dem ZIP-Export übertragen.

Die Koordinaten werden als Prozentwerte zwischen 0 und 100 gespeichert und skalieren deshalb gemeinsam mit dem Kartenbild.

### Orte verstecken und enthüllen

Jeder Ort mit gesetztem Marker hat in der Liste **Orte** ein Auge. Ein Klick darauf versteckt den Marker auf der Karte, ein weiterer zeigt ihn wieder. So lassen sich alle Orte vorab setzen und während des Spiels nach und nach enthüllen.

- Versteckte Orte bleiben in der Liste (ausgegraut) und lassen sich dort weiterhin öffnen. Wer den Bildschirm mit Spielern teilt, klappt die Liste über **Orte** am linken Rand ein.
- Unter **Marker bearbeiten** erscheinen versteckte Marker halbtransparent auf der Karte. Beim Verschieben bleiben sie versteckt.
- Der Zustand wird sofort im Browser gespeichert. Mit **Im Ordner speichern** (oder per JSON-Export) landet er zusätzlich als `"visible": false` in `data/locations.json`.

### Umstieg vom alten Format

Frühere Versionen lasen genau eine Kampagne aus `public/data` und `public/assets`. So ziehst du sie in einen Kampagnen-Ordner um:

```powershell
npm run migrate:public -- --id erdnd --name "ERDND"
```

Die Dateien werden kopiert, `public/` bleibt unverändert und kann nach einer Kontrolle gelöscht werden. Inhalte, die früher über **Inhalte** im Browser hochgeladen wurden, bietet der Inhaltsmanager beim ersten Öffnen zur Übernahme in die aktuelle Kampagne an.

## Obsidian-Präsentationen importieren

Das Importskript liest WebP-Verweise aus Obsidian-Markdown, übernimmt deren Reihenfolge und kopiert die Bilder in nummerierte Präsentationsordner der gewählten Kampagne. Dateien im Vault werden nicht verändert, vorhandene Präsentationen anderer Regionen bleiben erhalten.

```powershell
npm run import:obsidian -- --vault "D:\MeinVault" --slides "Regions\MeineRegion\Slides" --campaign erdnd
```

Die Region wird aus dem Ordnernamen abgeleitet (`Regions\MeineRegion\Slides` → `meineregion`) oder mit `--region ID` festgelegt. Aus Sicherheitsgründen überschreibt der Importer keine bereits vorhandenen Präsentationsordner.

## Tests

```powershell
npm test
```

## Kampagnendaten und Urheberrecht

Karten, Screenshots und exportierte Konfigurationen liegen im Kampagnen-Ordner und damit außerhalb des Repositorys. Veröffentliche eigene Kampagnenmedien nur, wenn du die erforderlichen Rechte dafür besitzt.
