/** Builds the form row for one property definition. */
import { el } from '../../../core/dom.js';
import { motdField } from '../../motd/editor.js';

const CUSTOM = '\u0000custom';
const MULTILINE = new Set(['generator-settings']);
const UNBOUNDED = new Set(['2147483647', '-2147483647', '9223372036854775807']);

function boolControl({ i18n, base, value, onChange }) {
  const label = el('span', { class: 'switch-label' });
  const show = (checked) => { label.textContent = i18n.t(checked ? 'field.on' : 'field.off'); };
  const input = el('input', {
    ...base,
    type: 'checkbox',
    role: 'switch',
    checked: value === 'true',
    onChange: () => {
      show(input.checked);
      onChange(String(input.checked));
    },
  });
  show(value === 'true');
  return el('span', { class: 'switch' }, input, label);
}

function enumControl({ i18n, definition, base, value, onChange }) {
  const labels = i18n.dictionary.options[definition.key] ?? {};
  const known = definition.options.some((option) => option.value === value);
  const choices = definition.options.map((option) => {
    const label = labels[option.id];
    return el('option', { value: option.value }, label ? `${label} (${option.value})` : option.value);
  });
  if (!known) choices.push(el('option', { value }, i18n.t('field.unrecognised', { value })));
  if (definition.allowCustom) choices.push(el('option', { value: CUSTOM }, i18n.t('field.custom')));

  const custom = el('input', {
    type: 'text',
    class: 'custom-value',
    'aria-label': i18n.t('field.customValue'),
    placeholder: 'namespace:preset',
    value: known ? '' : value,
    hidden: known || !definition.allowCustom,
    onInput: () => onChange(custom.value.trim()),
  });
  const select = el('select', {
    ...base,
    value,
    onChange: () => {
      const isCustom = select.value === CUSTOM;
      custom.hidden = !isCustom;
      if (isCustom) {
        custom.focus();
        if (custom.value) onChange(custom.value.trim());
      } else {
        onChange(select.value);
      }
    },
  }, choices);
  return el('span', { class: 'enum' }, select, definition.allowCustom && custom);
}

function intControl({ definition, base, value, onChange }) {
  return el('input', {
    ...base,
    type: 'number',
    inputmode: 'numeric',
    step: '1',
    min: definition.min,
    max: definition.max,
    value,
    onInput: (event) => onChange(event.target.value),
    // scrolling the page must not silently change a focused number
    onWheel: (event) => event.target.blur(),
  });
}

function textControl({ definition, base, value, onChange }) {
  const props = { ...base, spellcheck: 'false', value, onInput: (event) => onChange(event.target.value) };
  return MULTILINE.has(definition.key)
    ? el('textarea', { ...props, rows: '2' })
    : el('input', { ...props, type: 'text', autocomplete: 'off' });
}

function secretControl({ i18n, base, value, onChange }) {
  const input = el('input', {
    ...base,
    type: 'password',
    autocomplete: 'new-password',
    spellcheck: 'false',
    value,
    onInput: () => onChange(input.value),
  });
  const toggle = el('button', {
    type: 'button',
    class: 'button button-small',
    onClick: () => {
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      toggle.textContent = i18n.t(reveal ? 'field.hide' : 'field.show');
    },
  }, i18n.t('field.show'));
  return el('span', { class: 'secret' }, input, toggle);
}

const CONTROLS = { bool: boolControl, enum: enumControl, int: intControl, string: textControl, secret: secretControl, motd: motdField };

function rangeText(i18n, { min, max }) {
  if (!UNBOUNDED.has(max)) return i18n.t('field.range', { min, max });
  return UNBOUNDED.has(min) ? '' : i18n.t('field.minimum', { min });
}

function defaultText(i18n, definition) {
  if (definition.default === '') return i18n.t('field.defaultEmpty');
  return i18n.t('field.default', { value: definition.default });
}

/**
 * @returns {{ element: HTMLElement, showIssue: (issue: object | undefined) => void }}
 */
export function createField({ i18n, definition, value, onChange }) {
  const id = `field-${definition.key.replaceAll('.', '-')}`;
  const info = i18n.dictionary.fields[definition.key];
  const describedBy = `${id}-help ${id}-message`;
  const base = { id, 'aria-describedby': describedBy };

  const control = CONTROLS[definition.type]({ i18n, definition, id, describedBy, base, value, onChange });
  const message = el('p', { id: `${id}-message`, class: 'field-message', role: 'status' });
  const meta = [definition.type === 'int' ? rangeText(i18n, definition) : '', defaultText(i18n, definition)]
    .filter(Boolean).join(' · ');

  const element = el(
    'div', { class: `field field-${definition.type}` },
    el('div', { class: 'field-text' },
      el('div', { class: 'field-title' },
        el('label', { for: id }, info.label),
        el('code', {}, definition.key)),
      el('p', { id: `${id}-help`, class: 'field-help' }, info.help),
      el('p', { class: 'field-meta' }, meta)),
    el('div', { class: 'field-control' }, control, message),
  );

  return {
    element,
    showIssue(issue) {
      message.textContent = issue ? i18n.t(`issues.${issue.code}`, issue.params) : '';
      element.dataset.level = issue?.level ?? '';
      element.querySelector(`#${id}`)?.setAttribute('aria-invalid', String(issue?.level === 'error'));
    },
  };
}
