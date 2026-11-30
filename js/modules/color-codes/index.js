/**
 * The code tables are part of the static page, so that they work without scripts
 * and search engines can read them. This only makes the copy buttons work.
 */
import { copyWithFeedback } from '../../core/clipboard.js';

export function mount(root, { i18n }) {
  for (const button of document.querySelectorAll('button[data-copy]')) button.hidden = false;
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-copy]');
    if (button) copyWithFeedback(button, button.dataset.copy, i18n);
  });
  // a language change rewrites the button texts, so forget the remembered ones
  i18n.subscribe(() => {
    for (const button of document.querySelectorAll('button[data-label]')) delete button.dataset.label;
  });
  root.remove(); // this page has no app area of its own
}
