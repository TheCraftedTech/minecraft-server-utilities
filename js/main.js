/**
 * Application shell: language handling and mounting of feature modules.
 * A new module exports `mount(container, { i18n })` and is added to MODULES.
 *
 * The pages are pre-rendered per language (tools/build-pages.mjs). Switching the
 * language swaps the texts in place, so nothing the user entered gets lost.
 */
import { el } from './core/dom.js';
import { createI18n } from './core/i18n.js';
import de from './i18n/de.js';
import en from './i18n/en.js';
import { mountServerProperties } from './modules/server-properties/index.js';
import { LATEST_VERSION, VERSIONS } from './modules/server-properties/versions.js';

const MODULES = [mountServerProperties];

const SITE_ROOT = new URL('../', import.meta.url);
const PAGE_PATHS = { en: '', de: 'de/' };
const PARAMS = { first: VERSIONS[0], latest: LATEST_VERSION };

// The address changes with the language, so relative references must not stay relative.
for (const node of document.querySelectorAll('link[href], img[src]')) {
  const attribute = node.hasAttribute('href') ? 'href' : 'src';
  node.setAttribute(attribute, node[attribute]);
}
const toggle = document.getElementById('language-toggle');
for (const link of toggle.querySelectorAll('a')) link.href = new URL(PAGE_PATHS[link.lang], SITE_ROOT);

// A language specific URL such as /de/ wins; the root page follows the visitor.
const pageLanguage = document.documentElement.lang;
const i18n = createI18n({ de, en }, { initial: pageLanguage === 'en' ? undefined : pageLanguage });

function translateShell() {
  const t = (key) => i18n.t(key, PARAMS);
  document.documentElement.lang = i18n.language;
  document.title = t('app.documentTitle');
  document.querySelector('meta[name="description"]').content = t('app.metaDescription');
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-alt]')) node.alt = t(node.dataset.i18nAlt);
  for (const node of document.querySelectorAll('[data-i18n-title]')) node.title = t(node.dataset.i18nTitle);
  for (const node of document.querySelectorAll('[data-i18n-src]')) {
    const src = new URL(t(node.dataset.i18nSrc), SITE_ROOT).href;
    if (node.src !== src) node.src = src;
  }
  toggle.setAttribute('aria-label', t('app.language'));
  for (const link of toggle.querySelectorAll('a')) {
    if (link.lang === i18n.language) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  const address = new URL(PAGE_PATHS[i18n.language], SITE_ROOT);
  if (address.pathname !== location.pathname) history.replaceState(null, '', address + location.hash);
}

toggle.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  i18n.setLanguage(link.lang);
});

i18n.subscribe(translateShell);
translateShell();

const app = document.getElementById('app');
app.replaceChildren();
for (const mount of MODULES) {
  const container = el('div', { class: 'module' });
  app.append(container);
  mount(container, { i18n });
}
