# Map Presenter

Eine lokale, datengetriebene Webanwendung für interaktive Kampagnenkarten und bildschirmfüllende Screenshot-Präsentationen. Sie eignet sich für Pen-&-Paper-Kampagnen, Weltkarten, Reiseübersichten und andere locationsbasierte Präsentationen.

## Funktionen

- responsive Kartenansicht mit normalisierten Markern
- durchsuchbare POI-Liste, auch ohne gesetzte Marker verwendbar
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

Unter Windows kann anschließend auch `Start_MapPresenter.cmd` doppelt angeklickt werden. Beim ersten `npm install` wird automatisch ein neutrales Demo-Projekt eingerichtet, sofern noch keine eigenen Daten vorhanden sind.

## Produktions-Build

```powershell
npm run build
npm run preview
```

Der Inhalt von `dist/` kann über jeden einfachen statischen Webserver ausgeliefert werden. Zur Laufzeit werden keine externen Dienste benötigt.

## Eigene Kampagne einrichten

### Über die Anwendung

Über **Inhalte** in der Kopfzeile öffnet sich der integrierte Inhaltsmanager. Dort können ohne manuelle Dateibearbeitung:

- neue Karten und Regionen angelegt werden,
- neue POIs mit mehreren Slides hinzugefügt werden,
- weitere Slides an bestehende POIs angehängt werden,
- Kampagnendaten und Bilder als ZIP gesichert werden,
- zuvor exportierte ZIP-Backups wieder importiert werden.

Hochgeladene Inhalte werden in der lokalen Browser-Datenbank (IndexedDB) gespeichert und mit den statischen JSON-Daten zusammengeführt. Sie sind an das jeweilige Browserprofil gebunden. Für Übertragung, Sicherung oder einen Browserwechsel sollte regelmäßig ein ZIP-Backup exportiert werden.

Der Button **Änderungen anwenden** lädt die Anwendung neu und aktiviert neu hinzugefügte Karten und Präsentationen.

### Über Projektdateien

Kampagnendaten und Medien liegen lokal unter `public/` und werden absichtlich nicht in Git aufgenommen:

```text
public/
├── assets/
│   ├── maps/
│   │   └── meine-karte.webp
│   └── presentations/
│       └── alte-ruinen/
│           ├── 001.webp
│           └── 002.webp
└── data/
    ├── regions.json
    ├── locations.json
    └── presentations.json
```

Neutrale Vorlagen befinden sich unter `examples/demo-project/`. `npm run setup:demo` kopiert fehlende Demodateien, überschreibt aber niemals vorhandene Kampagnendaten.

### Region hinzufügen

`public/data/regions.json`:

```json
[
  {
    "id": "meine-region",
    "name": "Meine Region",
    "map": "/assets/maps/meine-karte.webp",
    "featuredPresentationId": "treffpunkt",
    "featuredLabel": "Treffpunkt"
  }
]
```

Für mehrere Karten werden einfach weitere Einträge ergänzt. Locations und Präsentationen werden über ihr jeweiliges `region`-Feld zugeordnet. Sobald mindestens zwei Regionen vorhanden sind, erscheint in der Kopfzeile automatisch eine Kartenauswahl.

### Präsentation hinzufügen

`public/data/presentations.json`:

```json
{
  "id": "alte-ruinen",
  "title": "Alte Ruinen",
  "region": "meine-region",
  "slides": [
    "/assets/presentations/alte-ruinen/001.webp",
    "/assets/presentations/alte-ruinen/002.webp"
  ]
}
```

Slides sollten mit führenden Nullen benannt werden. Das vollständige Bild bleibt durch `object-fit: contain` sichtbar und wird nicht verzerrt.

### Marker positionieren

1. Anwendung starten.
2. **Marker bearbeiten** auswählen.
3. Einen POI aus der Liste wählen.
4. Auf die gewünschte Kartenposition klicken.
5. Weitere Marker setzen oder verschieben.
6. **JSON exportieren** auswählen.
7. Die heruntergeladene Datei als `public/data/locations.json` speichern.

Die Koordinaten werden als Prozentwerte zwischen 0 und 100 gespeichert und skalieren deshalb gemeinsam mit dem Kartenbild.

## Obsidian-Präsentationen importieren

Das Importskript liest WebP-Verweise aus Obsidian-Markdown, übernimmt deren Reihenfolge und kopiert die Bilder in nummerierte Präsentationsordner. Dateien im Vault werden nicht verändert.

```powershell
node scripts/import-obsidian-presentations.mjs --vault "D:\MeinVault" --slides "Regions\MeineRegion\Slides"
```

Aus Sicherheitsgründen überschreibt der Importer keine bereits vorhandenen Präsentationsordner.

## Tests

```powershell
npm test
```

## Kampagnendaten und Urheberrecht

Karten, Screenshots und exportierte Konfigurationen bleiben standardmäßig außerhalb des Repositorys. Veröffentliche eigene Kampagnenmedien nur, wenn du die erforderlichen Rechte dafür besitzt.
