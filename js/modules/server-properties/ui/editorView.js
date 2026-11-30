import { el } from '../../../core/dom.js';
import { icon } from '../../../core/pixelArt.js';
import { CATEGORIES } from '../catalog.js';
import { categoryNav } from './categoryNav.js';
import { createField } from './field.js';
import { preservedPanel } from './preservedPanel.js';
import { importButton } from './startView.js';
import { versionSelect } from './versionSelect.js';

/**
 * @returns {{ element: HTMLElement, refresh: () => void, destroy: () => void }}
 *          `refresh` updates preview and validation without rebuilding the form
 */
export function editorView({ i18n, state, preview, serverIcon, notice, onCreate, onFile, onExport }) {
  const fields = new Map();
  const sections = [];

  for (const category of CATEGORIES) {
    const definitions = state.schema.filter((definition) => definition.category === category);
    if (definitions.length === 0) continue;
    const rows = definitions.map((definition) => {
      const field = createField({
        i18n,
        definition,
        value: state.get(definition.key),
        onChange: (value) => state.set(definition.key, value),
      });
      fields.set(definition.key, field);
      return field.element;
    });
    const id = `section-${category}`;
    const label = i18n.t(`categories.${category}`);
    sections.push({
      id,
      icon: category,
      label,
      count: definitions.length,
      keys: definitions.map((definition) => definition.key),
      element: el('section', { class: `panel section section-${category}`, id },
        el('header', { class: 'panel-head' }, icon(category), el('h2', {}, label)),
        el('div', { class: 'panel-body' }, rows)),
    });
  }

  // the server icon sits right after the general settings
  sections.splice(1, 0, { id: 'section-icon', icon: 'icon', label: i18n.t('serverIcon.title'), keys: [], element: serverIcon.element });

  const preserved = preservedPanel({
    i18n,
    entries: state.preserved(),
    onToggle: (key, included) => state.setIncluded(key, included),
  });
  if (preserved) {
    sections.push({ id: 'section-preserved', icon: 'preserved', label: i18n.t('preserved.title'), keys: [], element: preserved });
  }

  const nav = categoryNav({ i18n, items: sections });

  const summary = el('p', { class: 'summary', role: 'status' });
  const exportButton = (label = 'export.button') =>
    el('button', { type: 'button', class: 'button button-primary button-download', onClick: onExport }, i18n.t(label));
  const iconButton = el('button', { type: 'button', class: 'button', onClick: () => serverIcon.download() }, i18n.t('serverIcon.download'));

  const toolbar = el('div', { class: 'toolbar panel' },
    versionSelect({ i18n, value: state.version, onChange: (version) => state.setVersion(version) }),
    el('p', { class: 'toolbar-file' },
      state.fileName ? i18n.t('toolbar.imported', { name: state.fileName }) : i18n.t('toolbar.new')),
    el('div', { class: 'button-row' },
      importButton({ label: i18n.t('toolbar.import'), onFile }),
      el('button', { type: 'button', class: 'button', onClick: onCreate }, i18n.t('toolbar.reset')),
      exportButton('export.short')));

  const element = el('div', { class: 'editor' },
    toolbar,
    notice,
    el('div', { class: 'editor-body' },
      nav.element,
      el('div', { class: 'editor-main' },
        preview.element,
        sections.map((section) => section.element),
        el('div', { class: 'panel export' }, summary, el('div', { class: 'button-row' }, iconButton, exportButton())))));

  function refresh() {
    const issues = state.issues();
    const problems = new Map();
    let errors = 0;
    let warnings = 0;
    for (const section of sections) {
      const count = { errors: 0, warnings: 0 };
      for (const key of section.keys) {
        const issue = issues.get(key);
        fields.get(key).showIssue(issue);
        if (issue?.level === 'error') count.errors += 1;
        if (issue?.level === 'warning') count.warnings += 1;
      }
      problems.set(section.id, count);
      errors += count.errors;
      warnings += count.warnings;
    }
    nav.setProblems(problems);
    summary.textContent = errors || warnings
      ? i18n.t('export.problems', { errors, warnings })
      : i18n.t('export.ready', { count: state.exportEntries().length });
    summary.dataset.level = errors ? 'error' : warnings ? 'warning' : 'ok';
    iconButton.hidden = !serverIcon.hasIcon;

    preview.update({
      motd: state.get('motd'),
      max: state.get('max-players'),
      reachable: state.get('enable-status') !== 'false',
    });
  }

  return {
    element,
    refresh,
    /** Called when only the server icon changed. */
    refreshIcon() { iconButton.hidden = !serverIcon.hasIcon; },
    destroy: nav.destroy,
  };
}
