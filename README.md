# Minecraft Server Utilities

Kleine Werkzeuge für Betreiber von Minecraft-Servern (Java Edition), direkt im Browser.

**Online:** <https://thecraftedtech.github.io/minecraft-server-utilities/> · [Deutsch](https://thecraftedtech.github.io/minecraft-server-utilities/de/) · [English](https://thecraftedtech.github.io/minecraft-server-utilities/en/)

![Minecraft Server Utilities](assets/social/home-de.png)

Reines HTML, CSS und JavaScript ohne Abhängigkeiten. Dateien und Bilder verlassen den Browser nicht.

## Werkzeuge

| Seite | Adresse (je unter `/de/` und `/en/`) | Zweck |
|---|---|---|
| Startseite | `/` | Übersicht aller Werkzeuge |
| server.properties Editor | `server-properties-editor/` | Erstellen, importieren, bearbeiten, mit MOTD-Vorschau und Server-Icon |
| MOTD-Generator | `motd-generator/` | MOTD gestalten und in drei Schreibweisen kopieren |
| Server-Icon | `server-icon-maker/` | Bild zu `server-icon.png` (64 × 64) zuschneiden |
| Farbcodes | `color-codes/` | Nachschlagen und kopieren |

Die Adresse `/` leitet je nach gespeicherter Wahl oder Browsersprache auf `/de/` oder `/en/` weiter.

Unbekannte Adressen zeigen `404.html` in der passenden Sprache. Die Seite nutzt feste Pfade ab `/minecraft-server-utilities/` und sieht deshalb nur unter diesem Pfad richtig aus, nicht beim lokalen Start im Projektordner.

Icon und MOTD wandern innerhalb eines Browser-Tabs zwischen den Werkzeugen mit.

### Editor im Detail

- Versionen von 1.7.10 bis 26.3, angezeigt werden nur die unterstützten Felder
- Automatische Versionserkennung beim Import
- Unbekannte Einträge bleiben erhalten. Einträge, die die gewählte Version nicht kennt, werden aufgelistet und nur auf Wunsch exportiert
- Beim Versionswechsel werden Schreibweisen umgerechnet (z. B. `gamemode=1` und `gamemode=creative`)

## Lokal starten

Die App nutzt JavaScript-Module. Diese lädt der Browser nicht direkt von der Festplatte, deshalb ist ein beliebiger Webserver nötig:

```bash
python -m http.server 8000
```

Danach <http://localhost:8000> öffnen. Die eingebettete Visitenkarte im Footer wird von der Live-Seite geladen.

## Veröffentlichen

GitHub Pages: Quelle **Deploy from a branch**, Branch `main`, Ordner `/ (root)`. Die erzeugten Dateien sind eingecheckt, GitHub baut nichts.

### Repository umbenennen

1. Auf GitHub umbenennen.
2. In `tools/site.config.mjs` `REPOSITORY_NAME` anpassen, dann `npm run build` und committen.
3. Search Console und die `robots.txt` der Hauptseite auf die neue Adresse umstellen.

GitHub Pages leitet die **alte Adresse nicht weiter**. Deshalb am besten umbenennen, bevor die Seite bekannt ist.

## Ändern und bauen

`index.html`, `404.html`, alles in `de/` und `en/`, `sitemap.xml` und `site.webmanifest` werden **erzeugt**. Nicht von Hand ändern, sondern:

| Was ändern | Wo | Danach |
|---|---|---|
| Texte, Meta-Angaben, FAQ | `js/i18n/` | `npm run build` |
| Aufbau der Seiten | `tools/layout.mjs`, `tools/pages.mjs` | `npm run build` |
| Adresse, Datum der Sitemap | `tools/site.config.mjs` | `npm run build` |
| Pixel-Schrift | `js/modules/motd/font.js` | `python tools/build_font.py` (braucht `fonttools`, `brotli`) |
| Logo und Favicons | `js/core/pixelArt.js` | `node tools/build-icons.mjs`, dann `npm run build` |
| Hintergrundtexturen | `tools/build-textures.mjs` | `node tools/build-textures.mjs` |

Die Bilder in `assets/screenshots/` und `assets/social/` sind Aufnahmen der App und müssen bei größeren Design-Änderungen neu erstellt werden.

```bash
npm test
```

Benötigt Node.js 20 oder neuer, keine Installation von Paketen. Die Tests schlagen auch an, wenn `npm run build` vergessen wurde oder ein interner Link ins Leere führt.

## Aufbau

```
css/styles.css
assets/                      Schrift, Icons, Texturen, Screenshots, Vorschaubilder
de/, en/                     erzeugte Seiten
js/
  main.js                    Rahmen jeder Seite: Sprache, Links, Laden des Werkzeugs
  redirect.js                Weiterleitung der Adresse /
  not-found.js               Sprache der Fehlerseite
  core/                      Seitenplan, DOM-Helfer, i18n, Pixel-Art, Übergabe zwischen Seiten
  i18n/                      alle Texte (site.*.js: Seiteninhalte)
  modules/
    server-properties/       Editor: Katalog, Versionen, Prüfung, Erkennung, Dateiformat, Oberfläche
    motd/                    gemeinsam: Formatierungscodes, Pixelschrift, Vorschau, Eingabefeld
    motd-generator/          Seite MOTD-Generator
    server-icon/             Zuschnitt und Seite Server-Icon
    color-codes/             Kopierknöpfe der Farbcode-Seite
tools/                       Generatoren
tests/
```

## Erweitern

**Neue Minecraft-Version:** in `versions.js` eintragen. Ändert sich die `server.properties`, in `catalog.js` `since`, `until` oder `variants` anpassen. Neue Properties brauchen außerdem `label` und `help` in beiden Sprachdateien. Danach `npm run build` und `npm test`.

**Neues Werkzeug** (z. B. Whitelist-Editor):

1. In `js/core/site.js` zu `PAGES` und `TOOLS` hinzufügen.
2. Texte in `js/i18n/site.de.js` und `site.en.js` ergänzen (`nav`, `pages.<name>`, Karte unter `pages.home.tools`).
3. In `tools/pages.mjs` unter `RENDERERS` eintragen.
4. Modul unter `js/modules/` anlegen, `mount(container, { i18n, siteRoot })` exportieren und in `js/main.js` zu `TOOLS` hinzufügen.
5. Vorschaubild `assets/social/<name>-<sprache>.png` (1200 × 630) ablegen, `npm run build`, `npm test`.

## Suchmaschinen

Vorhanden: eigene Seite je Werkzeug und Sprache mit eigenem Titel, Beschreibung, `hreflang`, Vorschaubild und strukturierten Daten (`WebApplication`, `FAQPage`, `BreadcrumbList`), interne Verlinkung, Sitemap mit Bildern, Favicons.

Einmalig von Hand zu erledigen:

1. In der [Google Search Console](https://search.google.com/search-console) die Seite bestätigen und unter **Sitemaps** `minecraft-server-utilities/sitemap.xml` einreichen.
2. `robots.txt` gilt nur im Stammverzeichnis einer Domain. Deshalb liegt hier keine. Im Repository der Hauptseite diese Zeile ergänzen:
   `Sitemap: https://thecraftedtech.github.io/minecraft-server-utilities/sitemap.xml`
3. Von der Hauptseite (z. B. der Projektübersicht) auf die Werkzeuge verlinken.

## Datengrundlage und Grenzen

- Welche Schlüssel eine Version kennt sowie die Zahlen- und Ja/Nein-Standardwerte wurden mit den offiziellen Server-Jars abgeglichen (Stichprobe von 37 Releases zwischen 1.7.10 und 26.3, dazwischenliegende Patch-Versionen folgen den ermittelten Grenzen). Text- und Auswahl-Standardwerte, Wertebereiche und Beschreibungen sind nicht vollständig automatisch geprüft; sie orientieren sich unter anderem am [Minecraft Wiki](https://minecraft.wiki/w/Server.properties).
- Die Versionserkennung ist eine Schätzung. Versionen mit identischer `server.properties` lassen sich nicht unterscheiden.
- Nur Vanilla. Zusätzliche Einstellungen von Spigot, Paper und anderen liegen in eigenen Dateien. Hex-Farben (`§x…`) zeigt die Vorschau nicht an.
- Die Vorschau ist eine Nachbildung mit eigener Pixelschrift. Zeichen ohne eigenes Zeichenbild werden mit einer Systemschrift dargestellt, ihre Breite kann abweichen.
- Beim Export werden Sonderzeichen als `\uXXXX` geschrieben, damit auch Versionen vor 1.20 sie richtig lesen. Kommentare einer importierten Datei werden nicht übernommen.

## Lizenz

[MIT](LICENSE) © 2026 TheCraftedTech. Minecraft ist eine Marke von Microsoft; die Lizenz gibt keine Rechte daran.

---

Gebaut von [TheCraftedTech](https://thecraftedtech.github.io/). Kein offizielles Minecraft-Produkt. Weder von Mojang noch von Microsoft genehmigt oder mit ihnen verbunden.
