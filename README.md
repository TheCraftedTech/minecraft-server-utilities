# Minecraft server.properties Editor

`server.properties` für Minecraft-Server (Java Edition) im Browser erstellen, importieren und bearbeiten, mit Live-Vorschau der Serverliste und eigenem Server-Icon.

**Online:** <https://thecraftedtech.github.io/mc-server-editor/> · [Deutsch](https://thecraftedtech.github.io/mc-server-editor/de/)

![Vorschau des Editors](assets/og-image-de.png)

Reines HTML, CSS und JavaScript ohne Abhängigkeiten. Dateien und Bilder verlassen den Browser nicht.

## Funktionen

- Versionsauswahl von 1.7.10 bis 26.3, angezeigt werden nur die unterstützten Felder
- Import (Dateiauswahl oder Drag & Drop) mit automatischer Versionserkennung, oder neue Datei mit Standardwerten
- Passende Eingabefelder mit Erklärung und Prüfung, Seitenmenü mit Fehlerzählern
- MOTD-Editor mit Formatierungscodes und Vorschau wie in der Serverliste
- Server-Icon: Bild zuschneiden und als `server-icon.png` (64 × 64) herunterladen
- Oberfläche auf Deutsch und Englisch, je mit eigener Adresse (`/` und `/de/`)
- Export als `server.properties`

Unbekannte Einträge einer importierten Datei bleiben erhalten. Einträge, die die gewählte Version nicht kennt, werden aufgelistet und nur auf Wunsch exportiert. Beim Versionswechsel werden Schreibweisen umgerechnet (z. B. `gamemode=1` und `gamemode=creative`), und eine Meldung nennt neue und ausgeblendete Einstellungen.

## Lokal starten

Die App nutzt JavaScript-Module. Diese lädt der Browser nicht direkt von der Festplatte, deshalb ist ein beliebiger Webserver nötig:

```bash
python -m http.server 8000
```

Danach <http://localhost:8000> öffnen. Die eingebettete Visitenkarte im Footer wird von der Live-Seite geladen.

## Veröffentlichen

GitHub Pages: Quelle **Deploy from a branch**, Branch `main`, Ordner `/ (root)`. Die erzeugten Dateien sind eingecheckt, GitHub baut nichts.

## Ändern und bauen

`index.html`, `de/index.html`, `sitemap.xml` und `site.webmanifest` werden **erzeugt**. Nicht von Hand ändern, sondern:

| Was ändern | Wo | Danach |
|---|---|---|
| Texte, Meta-Angaben, FAQ | `js/i18n/` | `npm run build` |
| Aufbau der Seite, Adresse, Datum der Sitemap | `tools/pages.mjs` | `npm run build` |
| Pixel-Schrift | `js/modules/motd-preview/font.js` | `python tools/build_font.py` (braucht `fonttools`, `brotli`) |
| Logo und Favicons | `js/core/pixelArt.js` | `node tools/build-icons.mjs`, dann `npm run build` |
| Hintergrundtexturen | `tools/build-textures.mjs` | `node tools/build-textures.mjs` |

Die Bilder in `assets/screenshots/` und `assets/og-image-*.png` sind Aufnahmen der App und müssen bei größeren Design-Änderungen neu erstellt werden.

```bash
npm test
```

Benötigt Node.js 20 oder neuer, keine Installation von Paketen. Die Tests schlagen auch an, wenn `npm run build` vergessen wurde.

## Aufbau

```
css/styles.css
assets/                      Schrift, Icons, Texturen, Screenshots, Vorschaubilder
js/
  main.js                    App-Rahmen: Sprache, Einbinden der Module
  core/                      DOM-Helfer, i18n, Pixel-Art, Versionsvergleich, Download
  i18n/                      alle Texte (landing.*.js: Startseite und Footer)
  modules/
    server-properties/
      catalog.js             alle Properties mit Typ, Standardwert, Versionen
      versions.js            Releases im Dropdown
      schema.js              Auflösen je Version, Normalisieren, Prüfen
      detect.js              Version einer importierten Datei erkennen
      format.js              .properties lesen und schreiben
      state.js               Bearbeitungszustand (ohne DOM)
      ui/                    Ansichten und Eingabefelder
    motd-preview/            Formatierungscodes, Pixelschrift, Canvas-Darstellung
    server-icon/             Zuschnitt und Export des Server-Icons
tools/                       Generatoren
tests/
```

## Erweitern

**Neue Minecraft-Version:** in `versions.js` eintragen. Ändert sich die `server.properties`, in `catalog.js` `since`, `until` oder `variants` anpassen. Neue Properties brauchen außerdem `label` und `help` in beiden Sprachdateien. Danach `npm run build` (die Seitentexte nennen die neueste Version) und `npm test`.

**Neues Modul** (z. B. Whitelist-Editor): unter `js/modules/` anlegen. Ein eigenständiger Bereich exportiert `mount(container, { i18n })` und kommt in `js/main.js` zu `MODULES`. Ein Abschnitt innerhalb des Editors wird wie `server-icon` in `ui/editorView.js` eingehängt.

## Suchmaschinen

Vorhanden: eigene Seiten je Sprache mit `hreflang`, Titel und Beschreibung, Open-Graph-Bild, strukturierte Daten (`WebApplication`, `FAQPage`), Sitemap mit Bildern, Favicons.

Einmalig von Hand zu erledigen:

1. In der [Google Search Console](https://search.google.com/search-console) eine Property für `https://thecraftedtech.github.io/` (oder das Unterverzeichnis) anlegen und unter **Sitemaps** `mc-server-editor/sitemap.xml` einreichen.
2. `robots.txt` gilt nur im Stammverzeichnis einer Domain. Deshalb liegt hier keine. Im Repository der Hauptseite diese Zeile ergänzen:
   `Sitemap: https://thecraftedtech.github.io/mc-server-editor/sitemap.xml`
3. Von der Hauptseite (z. B. der Projektübersicht) auf den Editor verlinken.

## Datengrundlage und Grenzen

- Welche Schlüssel eine Version kennt sowie die Zahlen- und Ja/Nein-Standardwerte wurden mit den offiziellen Server-Jars abgeglichen (Stichprobe von 37 Releases zwischen 1.7.10 und 26.3, dazwischenliegende Patch-Versionen folgen den ermittelten Grenzen). Text- und Auswahl-Standardwerte, Wertebereiche und Beschreibungen sind nicht vollständig automatisch geprüft; sie orientieren sich unter anderem am [Minecraft Wiki](https://minecraft.wiki/w/Server.properties).
- Die Versionserkennung ist eine Schätzung. Versionen mit identischer `server.properties` lassen sich nicht unterscheiden.
- Nur Vanilla. Zusätzliche Einstellungen von Spigot, Paper und anderen liegen in eigenen Dateien. Hex-Farben (`§x…`) zeigt die Vorschau nicht an.
- Die Vorschau ist eine Nachbildung mit eigener Pixelschrift. Zeichen ohne eigenes Zeichenbild werden mit einer Systemschrift dargestellt, ihre Breite kann abweichen.
- Beim Export werden Sonderzeichen als `\uXXXX` geschrieben, damit auch Versionen vor 1.20 sie richtig lesen. Kommentare einer importierten Datei werden nicht übernommen.

---

Gebaut von [TheCraftedTech](https://thecraftedtech.github.io/). Kein offizielles Minecraft-Produkt. Weder von Mojang noch von Microsoft genehmigt oder mit ihnen verbunden.
