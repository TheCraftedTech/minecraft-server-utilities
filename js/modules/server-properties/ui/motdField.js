/** MOTD editor: two line text area with buttons that insert formatting codes. */
import { el } from '../../../core/dom.js';
import { COLORS, FORMAT_PREFIX, STYLES } from '../../motd-preview/motd.js';

const MAX_LINES = 2;

/** Merges surplus lines into the last visible one. */
function limitLines(text) {
  const lines = text.split('\n');
  if (lines.length <= MAX_LINES) return text;
  return [...lines.slice(0, MAX_LINES - 1), lines.slice(MAX_LINES - 1).join('')].join('\n');
}

export function motdField({ i18n, id, describedBy, value, onChange }) {
  const area = el('textarea', {
    id,
    class: 'motd-input',
    rows: '2',
    spellcheck: 'false',
    'aria-describedby': describedBy,
    value,
    onKeydown: (event) => {
      if (event.key === 'Enter' && area.value.split('\n').length >= MAX_LINES) event.preventDefault();
    },
    onInput: () => {
      const limited = limitLines(area.value);
      if (limited !== area.value) area.value = limited;
      onChange(area.value);
    },
  });

  /** Inserts a code at the cursor; a selection is wrapped and reset afterwards. */
  function apply(code) {
    const { selectionStart: start, selectionEnd: end, value: current } = area;
    const selected = current.slice(start, end);
    const prefix = FORMAT_PREFIX + code;
    const suffix = selected && code !== 'r' ? `${FORMAT_PREFIX}r` : '';
    area.setRangeText(prefix + selected + suffix, start, end, 'end');
    area.focus();
    onChange(area.value);
  }

  const button = (code, label, props, content) =>
    el('button', {
      type: 'button',
      title: `${label} (${FORMAT_PREFIX}${code})`,
      'aria-label': label,
      onClick: () => apply(code),
      ...props,
    }, content);

  const colors = Object.entries(COLORS).map(([code, color]) =>
    button(code, i18n.t(`motd.colors.${color.name}`), { class: 'swatch', style: `--swatch: ${color.hex}` }, code));

  const styles = Object.entries(STYLES).map(([code, name]) =>
    button(code, i18n.t(`motd.styles.${name}`), { class: `style-button style-${name}` }, i18n.t(`motd.short.${name}`)));

  return el(
    'div', { class: 'motd-editor' },
    el('div', { class: 'motd-toolbar', role: 'toolbar', 'aria-label': i18n.t('motd.toolbar') },
      el('div', { class: 'motd-group' }, colors),
      el('div', { class: 'motd-group' }, styles)),
    area,
  );
}
