/** Swaps the pre-rendered texts of a page to the active language, in place. */
import { pagePath } from './site.js';

export function translateDocument({ i18n, siteRoot, params }) {
  const t = (key) => i18n.t(key, params);
  const { language } = i18n;
  document.documentElement.lang = language;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-alt]')) node.alt = t(node.dataset.i18nAlt);
  for (const node of document.querySelectorAll('[data-i18n-title]')) node.title = t(node.dataset.i18nTitle);
  for (const node of document.querySelectorAll('[data-i18n-label]')) node.setAttribute('aria-label', t(node.dataset.i18nLabel));
  for (const node of document.querySelectorAll('[data-i18n-src]')) {
    const src = new URL(t(node.dataset.i18nSrc), siteRoot).href;
    if (node.src !== src) node.src = src;
  }
  for (const link of document.querySelectorAll('a[data-page]')) link.href = new URL(pagePath(language, link.dataset.page), siteRoot);
  for (const link of document.querySelectorAll('#language-toggle a')) {
    if (link.lang === language) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}
