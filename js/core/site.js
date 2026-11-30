/**
 * Map of the website, shared by the page generator and the app. Every page lives
 * at `<language>/<folder>/index.html`.
 *
 * Adding a tool: add it here, give it texts in js/i18n/site.*.js, a body in
 * tools/pages.mjs and, if it is interactive, a loader in js/main.js.
 */
export const LANGUAGE_CODES = ['en', 'de'];

export const PAGES = {
  home: { folder: '', icon: 'logo' },
  editor: { folder: 'server-properties-editor/', icon: 'general' },
  motd: { folder: 'motd-generator/', icon: 'motd' },
  icon: { folder: 'server-icon-maker/', icon: 'icon' },
  colors: { folder: 'color-codes/', icon: 'palette' },
};

/** Pages offered as tools in menus and on the home page, in this order. */
export const TOOLS = ['editor', 'motd', 'icon', 'colors'];

/** Path of a page relative to the site root. */
export const pagePath = (language, page) => `${language}/${PAGES[page].folder}`;
