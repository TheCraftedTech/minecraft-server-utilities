/**
 * Shell of every page: language handling, links between pages and loading of the
 * page's tool. A tool module exports `mount(container, { i18n, siteRoot })`.
 *
 * Pages are pre-rendered per language (tools/pages.mjs). Switching the language
 * swaps the texts in place, so nothing the user entered gets lost.
 */
import { createI18n } from './core/i18n.js';
import { pagePath } from './core/site.js';
import de from './i18n/de.js';
import en from './i18n/en.js';
import { LATEST_VERSION, VERSIONS } from './modules/server-properties/versions.js';

/** Loaded on demand, so that each page only fetches what it needs. */
const TOOLS = {
  editor: () => import('./modules/server-properties/index.js'),
  motd: () => import('./modules/motd-generator/index.js'),
  icon: () => import('./modules/server-icon/page.js'),
  colors: () => import('./modules/color-codes/index.js'),
};

const siteRoot = new URL('../', import.meta.url);
const { page } = document.body.dataset;
const PARAMS = { first: VERSIONS[0], latest: LATEST_VERSION };

// The address changes with the language, so relative references must not stay relative.
for (const node of document.querySelectorAll('link[href], img[src]')) {
  const attribute = node.hasAttribute('href') ? 'href' : 'src';
  node.setAttribute(attribute, node[attribute]);
}

// The language in the address wins; every page is available in each language.
const i18n = createI18n({ de, en }, { initial: document.documentElement.lang });
const toggle = document.getElementById('language-toggle');

function translateShell() {
  const t = (key) => i18n.t(key, PARAMS);
  const { language } = i18n;
  document.documentElement.lang = language;
  document.title = t(`pages.${page}.title`);
  document.querySelector('meta[name="description"]').content = t(`pages.${page}.description`);
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-alt]')) node.alt = t(node.dataset.i18nAlt);
  for (const node of document.querySelectorAll('[data-i18n-title]')) node.title = t(node.dataset.i18nTitle);
  for (const node of document.querySelectorAll('[data-i18n-label]')) node.setAttribute('aria-label', t(node.dataset.i18nLabel));
  for (const node of document.querySelectorAll('[data-i18n-src]')) {
    const src = new URL(t(node.dataset.i18nSrc), siteRoot).href;
    if (node.src !== src) node.src = src;
  }
  for (const link of document.querySelectorAll('a[data-page]')) link.href = new URL(pagePath(language, link.dataset.page), siteRoot);
  for (const link of toggle.querySelectorAll('a')) {
    link.href = new URL(pagePath(link.lang, page), siteRoot);
    if (link.lang === language) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  const address = new URL(pagePath(language, page), siteRoot);
  if (address.pathname !== location.pathname.replace(/index\.html$/, '')) {
    history.replaceState(null, '', address + location.hash);
  }
}

toggle.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  i18n.setLanguage(link.lang);
});

i18n.subscribe(translateShell);
translateShell();
i18n.remember();

const app = document.getElementById('app');
if (app && TOOLS[page]) {
  TOOLS[page]().then(({ mount }) => {
    app.replaceChildren();
    mount(app, { i18n, siteRoot });
  });
}
