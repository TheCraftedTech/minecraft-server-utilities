# mc-server-editor

`server.properties` für Minecraft-Server (Java Edition) im Browser erstellen, importieren und bearbeiten, mit Live-Vorschau der Serverliste. Reines HTML, CSS und JavaScript ohne Build-Schritt und ohne Abhängigkeiten. Dateien verlassen den Browser nicht.

## Funktionen

- Versionsauswahl von 1.7.10 bis 26.3, angezeigt werden nur die unterstützten Felder
- Import (Dateiauswahl oder Drag & Drop) oder neue Datei mit den Standardwerten der Version
- Passende Eingabefelder mit Erklärung und Prüfung
- MOTD-Editor mit Formatierungscodes und Vorschau wie in der Serverliste
- Oberfläche auf Deutsch und Englisch
- Export als `server.properties`

Unbekannte Einträge einer importierten Datei bleiben erhalten. Einträge, die die gewählte Version nicht kennt, werden aufgelistet und nur auf Wunsch exportiert. Beim Versionswechsel werden Schreibweisen umgerechnet (z. B. `gamemode=1` und `gamemode=creative`).

## Lokal starten

Die App nutzt JavaScript-Module. Diese lädt der Browser nicht direkt von der Festplatte, deshalb ist ein beliebiger Webserver nötig:

```bash
python -m http.server 8000
```

Danach <http://localhost:8000> öffnen.

## Auf GitHub Pages veröffentlichen

Im Repository unter **Settings → Pages** als Quelle **Deploy from a branch** wählen, Branch `main`, Ordner `/ (root)`.

## Tests

Benötigt Node.js 20 oder neuer, keine Installation von Paketen.

```bash
npm test
```

## Aufbau

```
index.html
css/styles.css
js/
  main.js                    App-Rahmen: Sprache, Einbinden der Module
  core/                      DOM-Helfer, i18n, Versionsvergleich, Download
  i18n/de.js, en.js          alle Texte
  modules/
    server-properties/
      catalog.js             alle Properties mit Typ, Standardwert, Versionen
      versions.js            Releases im Dropdown
      schema.js              Auflösen je Version, Normalisieren, Prüfen
      format.js              .properties lesen und schreiben
      state.js               Bearbeitungszustand (ohne DOM)
      ui/                    Ansichten und Eingabefelder
    motd-preview/            Formatierungscodes, Pixelschrift, Canvas-Darstellung
tests/
```

## Erweitern

**Neue Minecraft-Version:** in `versions.js` eintragen. Ändert sich die `server.properties`, in `catalog.js` `since`, `until` oder `variants` anpassen. Neue Properties brauchen außerdem `label` und `help` in beiden Sprachdateien. `npm test` meldet fehlende Texte und ungültige Standardwerte.

**Neues Modul** (z. B. Whitelist-Editor): unter `js/modules/` anlegen, eine Funktion `mount(container, { i18n })` exportieren und in `js/main.js` zu `MODULES` hinzufügen. Eine Navigation zwischen mehreren Modulen gibt es noch nicht.

**Server-Icon** (Phase 2): Die Vorschau bietet dafür `setIcon(image)`.

## Datengrundlage und Grenzen

- Welche Schlüssel eine Version kennt sowie die Zahlen- und Ja/Nein-Standardwerte wurden mit den offiziellen Server-Jars abgeglichen (Stichprobe von 37 Releases zwischen 1.7.10 und 26.3, dazwischenliegende Patch-Versionen folgen den ermittelten Grenzen). Text- und Auswahl-Standardwerte, Wertebereiche und Beschreibungen sind nicht vollständig automatisch geprüft; sie orientieren sich unter anderem am [Minecraft Wiki](https://minecraft.wiki/w/Server.properties).
- Nur Vanilla. Zusätzliche Einstellungen von Spigot, Paper und anderen liegen in eigenen Dateien. Hex-Farben (`§x…`) zeigt die Vorschau nicht an.
- Die Vorschau ist eine Nachbildung mit eigener Pixelschrift. Zeichen ohne eigenes Zeichenbild werden mit einer Systemschrift dargestellt, ihre Breite kann abweichen.
- Beim Export werden Sonderzeichen als `\uXXXX` geschrieben, damit auch Versionen vor 1.20 sie richtig lesen. Kommentare einer importierten Datei werden nicht übernommen.

---

Kein offizielles Minecraft-Produkt. Weder von Mojang noch von Microsoft genehmigt oder mit ihnen verbunden.
