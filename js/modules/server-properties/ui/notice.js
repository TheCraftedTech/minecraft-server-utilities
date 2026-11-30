/** Feedback after an import or a version switch. */
import { el } from '../../../core/dom.js';

/**
 * @param {object} options
 * @param {{ type: 'detected' | 'switched' } & object} options.notice plain data, so it can be re-translated
 */
export function noticeBox({ i18n, notice, onUndo, onClose }) {
  const t = (key, params) => i18n.t(`notice.${key}`, params);
  const content = [];

  if (notice.type === 'detected') {
    const { version, previous, oldest, newest, complete } = notice;
    const range = oldest === newest ? newest : `${oldest} – ${newest}`;
    if (version !== previous) {
      content.push(
        el('p', {}, el('strong', {}, t('detected', { version })), ' ', oldest === newest ? '' : t('range', { range })),
        el('button', { type: 'button', class: 'button button-small', onClick: () => onUndo(previous) }, t('use', { version: previous })));
    } else {
      content.push(el('p', {}, complete ? t('matches', { version, range }) : t('kept', { version })));
    }
  } else {
    const { version, added, removed } = notice;
    const counts = added.length || removed.length
      ? t('changes', { added: added.length, removed: removed.length })
      : t('noChanges');
    content.push(el('p', {}, el('strong', {}, t('switched', { version })), ' ', counts));
    const list = (key, keys) => keys.length > 0 &&
      el('p', {}, `${t(key)}: `, keys.map((name) => [el('code', {}, name), ' ']));
    if (added.length || removed.length) {
      content.push(el('details', {}, el('summary', {}, t('details')), list('added', added), list('removed', removed)));
    }
  }

  return el('div', { class: 'notice', role: 'status' },
    el('div', { class: 'notice-text' }, content),
    el('button', { type: 'button', class: 'notice-close', 'aria-label': t('close'), onClick: onClose }, '×'));
}
