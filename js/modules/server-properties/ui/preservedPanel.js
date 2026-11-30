import { el } from '../../../core/dom.js';
import { icon } from '../../../core/pixelArt.js';

/** Imported or hidden entries that have no field in the selected version. */
export function preservedPanel({ i18n, entries, onToggle }) {
  if (entries.length === 0) return null;
  const rows = entries.map((entry) =>
    el('li', {},
      el('label', {},
        el('input', { type: 'checkbox', checked: entry.included, onChange: (event) => onToggle(entry.key, event.target.checked) }),
        el('code', {}, `${entry.key}=${/password|secret/i.test(entry.key) && entry.value ? '••••••' : entry.value}`)),
      el('span', { class: `badge badge-${entry.reason}` }, i18n.t(`preserved.${entry.reason}`))));
  return el(
    'section', { class: 'panel section preserved', id: 'section-preserved' },
    el('header', { class: 'panel-head' }, icon('preserved'), el('h2', {}, i18n.t('preserved.title'))),
    el('div', { class: 'panel-body' },
      el('p', { class: 'hint' }, i18n.t('preserved.help')),
      el('ul', {}, rows)),
  );
}
