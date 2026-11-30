/**
 * Static page texts. tools/build-pages.mjs writes them into the HTML so that
 * search engines can read them; the app swaps them on a language change.
 * `{first}`, `{latest}` are filled with the supported version range.
 */
export default {
  app: {
    documentTitle: 'Minecraft server.properties Editor & MOTD Generator',
    metaDescription: 'Free server.properties editor for Minecraft Java Edition {first} to {latest}: MOTD generator with live preview, server icon maker, file import and download.',
    brand: 'server.properties Editor',
    language: 'Language',
    skip: 'Skip to the editor',
  },
  hero: {
    title: 'Minecraft server.properties Editor',
    subtitle: 'Configure your server, design the MOTD and make a server icon, with a live preview just like the server list.',
    free: 'Free',
    noAccount: 'No account',
    local: 'Runs in your browser',
  },
  landing: {
    featuresTitle: 'Everything for your server configuration',
    features: {
      versions: { title: 'Made for your version', text: 'From {first} to {latest}: you only see settings your version really knows. Imports detect the version automatically.' },
      motd: { title: 'MOTD generator', text: 'Insert colours and formatting with one click and see at once how your server looks in the multiplayer list.' },
      icon: { title: 'Server icon maker', text: 'Turn any picture into a 64 × 64 pixel server-icon.png, crop it and download it.' },
      private: { title: 'Your data stays with you', text: 'Files and images are processed in your browser only and are not uploaded anywhere.' },
    },
    shotsTitle: 'A look at the editor',
    shots: {
      motd: { src: 'assets/screenshots/motd-en.webp', alt: 'MOTD editor with a colourful preview of the Minecraft server list', caption: 'Colourful MOTD with live preview' },
      settings: { src: 'assets/screenshots/settings-en.webp', alt: 'server.properties settings with a category menu and explanations', caption: 'Every setting explained' },
      icon: { src: 'assets/screenshots/icon-en.webp', alt: 'Server icon editor cropping an image to 64 by 64 pixels', caption: 'Crop and save your server icon' },
    },
    stepsTitle: 'Done in three steps',
    steps: {
      one: { title: 'Pick a version', text: 'Choose your Minecraft version or import your existing server.properties.' },
      two: { title: 'Configure', text: 'Adjust gameplay, world, performance and MOTD. Invalid values are marked immediately.' },
      three: { title: 'Download', text: 'Download server.properties and server-icon.png, put them into your server folder and restart.' },
    },
    faqTitle: 'Frequently asked questions',
    faq: {
      what: { q: 'What is server.properties?', a: 'The text file in which a Minecraft Java Edition server stores its basic settings, such as game mode, difficulty, port, whitelist and the MOTD.' },
      where: { q: 'Where is server.properties?', a: 'In the main folder of your server. The server creates it on first start. Restart the server after changing it.' },
      color: { q: 'How do I colour the MOTD?', a: 'With formatting codes starting with the § sign, such as §a for green or §l for bold. The editor inserts them with one click and encodes them correctly when saving.' },
      icon: { q: 'How do I add a server icon?', a: 'Create a 64 × 64 pixel PNG named server-icon.png in the editor, put it next to server.properties and restart the server.' },
      versions: { q: 'Which versions are supported?', a: 'Java Edition from {first} to {latest}. Bedrock servers use a different file and are not supported.' },
      upload: { q: 'Is my file uploaded?', a: 'No. The editor runs entirely in your browser. Passwords inside the file never leave your computer either.' },
    },
  },
  footer: {
    about: 'A tool for setting up Minecraft servers quickly, without wrestling with text files.',
    toolTitle: 'This project',
    source: 'Source code on GitHub',
    issue: 'Report a problem',
    wiki: 'server.properties on the Minecraft Wiki',
    moreTitle: 'More from TheCraftedTech',
    website: 'Website',
    projects: 'Other projects',
    builtBy: 'Built by',
    cardTitle: 'Business card of TheCraftedTech',
    privacy: 'Everything runs in your browser. No file is uploaded.',
    disclaimer: 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.',
  },
};
