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
- Sichtbarkeit einzelner Locations konfigurierbar
- lokale JSON-Konfiguration ohne Backend oder Datenbank
- Inhaltsmanager zum Hochladen von Karten und Slides
- lokale Browser-Datenbank mit ZIP-Import und -Export
- vollständig offline nutzbar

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

Der Build kopiert alle Kampagnen nach `dist/campaign-files/`. Der Inhalt von `dist/` kann dann über jeden statischen Webserver ausgeliefert werden, der unbekannte Pfade auf `index.html` umleitet. Zur Laufzeit werden keine externen Dienste benötigt.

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
6. **JSON exportieren** auswählen.
7. Die heruntergeladene Datei als `data/locations.json` in den Ordner der Kampagne speichern.

Die Koordinaten werden als Prozentwerte zwischen 0 und 100 gespeichert und skalieren deshalb gemeinsam mit dem Kartenbild.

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
