import { el } from '../../../core/dom.js';
import { LATEST_VERSION, VERSION_GROUPS } from '../versions.js';

/** Dropdown of all supported releases, newest first. */
export function versionSelect({ i18n, value, onChange }) {
  const groups = [...VERSION_GROUPS].reverse().map((group) =>
    el(
      'optgroup', { label: `Minecraft ${group.label}` },
      [...group.versions].reverse().map((version) =>
        el('option', { value: version }, version === LATEST_VERSION ? `${version} (${i18n.t('version.latest')})` : version)),
    ));
  return el(
    'label', { class: 'version-select' },
    el('span', {}, i18n.t('version.label')),
    el('select', { id: 'version', value, onChange: (event) => onChange(event.target.value) }, groups),
  );
}
