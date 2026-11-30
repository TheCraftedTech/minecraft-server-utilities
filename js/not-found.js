/*
 * Error page only: shows it in the visitor's language. A language folder in the
 * requested address wins, then the stored choice, then the browser language.
 */
import { createI18n } from './core/i18n.js';
import { translateDocument } from './core/translate.js';
import de from './i18n/de.js';
import en from './i18n/en.js';
import { LATEST_VERSION, VERSIONS } from './modules/server-properties/versions.js';

const siteRoot = new URL('../', import.meta.url);
const params = { first: VERSIONS[0], latest: LATEST_VERSION };
const dictionaries = { de, en };

const folder = location.pathname.slice(siteRoot.pathname.length).split('/')[0];
const i18n = createI18n(dictionaries, { initial: Object.hasOwn(dictionaries, folder) ? folder : undefined });

function translate() {
  translateDocument({ i18n, siteRoot, params });
  document.title = i18n.t('notFound.title');
  document.querySelector('meta[name="description"]').content = i18n.t('notFound.description');
}

// switching stays on this page, so the visitor sees the message in the other language
document.getElementById('language-toggle').addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  i18n.setLanguage(link.lang);
});

i18n.subscribe(translate);
translate();
