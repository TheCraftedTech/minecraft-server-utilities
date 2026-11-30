/**
 * Static page texts. tools/build-pages.mjs writes them into the HTML so that
 * search engines can read them; the app swaps them on a language change.
 * `{first}`, `{latest}` are filled with the supported version range.
 */
export default {
  app: {
    documentTitle: 'Minecraft server.properties Editor & MOTD-Generator',
    metaDescription: 'Kostenloser server.properties Editor für Minecraft Java {first} bis {latest}: MOTD-Generator mit Live-Vorschau, Server-Icon erstellen, Datei importieren.',
    brand: 'server.properties Editor',
    language: 'Sprache',
    skip: 'Zum Editor springen',
  },
  hero: {
    title: 'Minecraft server.properties Editor',
    subtitle: 'Server einstellen, MOTD gestalten und Server-Icon erstellen – mit Live-Vorschau wie in der Serverliste.',
    free: 'Kostenlos',
    noAccount: 'Ohne Anmeldung',
    local: 'Läuft in deinem Browser',
  },
  landing: {
    featuresTitle: 'Alles für deine Serverkonfiguration',
    features: {
      versions: { title: 'Passend zur Version', text: 'Von {first} bis {latest}: Du siehst nur Einstellungen, die deine Version wirklich kennt. Beim Import wird die Version automatisch erkannt.' },
      motd: { title: 'MOTD-Generator', text: 'Farben und Formatierungen per Klick einfügen und sofort sehen, wie dein Server in der Multiplayer-Liste aussieht.' },
      icon: { title: 'Server-Icon erstellen', text: 'Aus jedem Bild eine server-icon.png in 64 × 64 Pixeln machen, zuschneiden und herunterladen.' },
      private: { title: 'Deine Daten bleiben bei dir', text: 'Dateien und Bilder werden nur in deinem Browser verarbeitet und nirgendwohin hochgeladen.' },
    },
    shotsTitle: 'So sieht der Editor aus',
    shots: {
      motd: { src: 'assets/screenshots/motd-de.webp', alt: 'MOTD-Editor mit bunter Vorschau der Minecraft-Serverliste', caption: 'MOTD mit Farben und Live-Vorschau' },
      settings: { src: 'assets/screenshots/settings-de.webp', alt: 'Einstellungen der server.properties mit Kategorienmenü und Erklärungen', caption: 'Jede Einstellung verständlich erklärt' },
      icon: { src: 'assets/screenshots/icon-de.webp', alt: 'Server-Icon-Editor, der ein Bild auf 64 mal 64 Pixel zuschneidet', caption: 'Server-Icon zuschneiden und speichern' },
    },
    stepsTitle: 'In drei Schritten fertig',
    steps: {
      one: { title: 'Version wählen', text: 'Wähle deine Minecraft-Version oder importiere deine vorhandene server.properties.' },
      two: { title: 'Einstellen', text: 'Passe Spielregeln, Welt, Leistung und MOTD an. Ungültige Werte werden sofort markiert.' },
      three: { title: 'Herunterladen', text: 'Lade server.properties und server-icon.png herunter, lege sie in deinen Serverordner und starte neu.' },
    },
    faqTitle: 'Häufige Fragen',
    faq: {
      what: { q: 'Was ist die server.properties?', a: 'Die Textdatei, in der ein Minecraft-Server der Java Edition seine Grundeinstellungen speichert, zum Beispiel Spielmodus, Schwierigkeit, Port, Whitelist und die MOTD.' },
      where: { q: 'Wo finde ich die server.properties?', a: 'Im Hauptordner deines Servers. Der Server legt sie beim ersten Start an. Nach Änderungen musst du ihn neu starten.' },
      color: { q: 'Wie mache ich die MOTD bunt?', a: 'Mit Formatierungscodes, die mit dem Zeichen § beginnen, etwa §a für Grün oder §l für Fettschrift. Im Editor fügst du sie per Klick ein, beim Speichern werden sie richtig kodiert.' },
      icon: { q: 'Wie füge ich ein Server-Icon hinzu?', a: 'Erstelle im Editor eine 64 × 64 Pixel große PNG-Datei mit dem Namen server-icon.png, lege sie neben die server.properties und starte den Server neu.' },
      versions: { q: 'Welche Versionen werden unterstützt?', a: 'Die Java Edition von {first} bis {latest}. Bedrock-Server nutzen eine andere Datei und werden nicht unterstützt.' },
      upload: { q: 'Wird meine Datei hochgeladen?', a: 'Nein. Der Editor läuft vollständig in deinem Browser. Auch Passwörter in der Datei verlassen deinen Rechner nicht.' },
    },
  },
  footer: {
    about: 'Ein Werkzeug, um Minecraft-Server schnell und ohne Textdatei-Frust einzurichten.',
    toolTitle: 'Dieses Projekt',
    source: 'Quellcode auf GitHub',
    issue: 'Fehler melden',
    wiki: 'server.properties im Minecraft Wiki',
    moreTitle: 'Mehr von TheCraftedTech',
    website: 'Website',
    projects: 'Weitere Projekte',
    builtBy: 'Gebaut von',
    cardTitle: 'Visitenkarte von TheCraftedTech',
    privacy: 'Alles läuft in deinem Browser. Es wird keine Datei hochgeladen.',
    disclaimer: 'Kein offizielles Minecraft-Produkt. Weder von Mojang noch von Microsoft genehmigt oder mit ihnen verbunden.',
  },
};
