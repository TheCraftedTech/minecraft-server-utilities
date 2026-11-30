/**
 * Application shell: language handling and mounting of feature modules.
 * A new module exports `mount(container, { i18n })` and is added to MODULES.
 */
import { el } from './core/dom.js';
import { createI18n } from './core/i18n.js';
import de from './i18n/de.js';
import en from './i18n/en.js';
import { mountServerProperties } from './modules/server-properties/index.js';

const MODULES = [mountServerProperties];

const i18n = createI18n({ de, en });

function translateShell() {
  document.documentElement.lang = i18n.language;
  document.title = i18n.t('app.documentTitle');
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = i18n.t(node.dataset.i18n);

  const toggle = document.getElementById('language-toggle');
  toggle.setAttribute('aria-label', i18n.t('app.language'));
  toggle.replaceChildren(...i18n.languages.map((language) =>
    el('button', {
      type: 'button',
      lang: language,
      'aria-pressed': String(language === i18n.language),
      onClick: () => {
        i18n.setLanguage(language);
        toggle.querySelector(`[lang="${language}"]`).focus();
      },
    }, language.toUpperCase())));
}

i18n.subscribe(translateShell);
translateShell();

const app = document.getElementById('app');
app.replaceChildren();
for (const mount of MODULES) {
  const container = el('div', { class: 'module' });
  app.append(container);
  mount(container, { i18n });
}
