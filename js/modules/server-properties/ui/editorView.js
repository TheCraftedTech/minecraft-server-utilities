import { el } from '../../../core/dom.js';
import { CATEGORIES } from '../catalog.js';
import { createField } from './field.js';
import { preservedPanel } from './preservedPanel.js';
import { importButton } from './startView.js';
import { versionSelect } from './versionSelect.js';

/**
 * @returns {{ element: HTMLElement, refresh: () => void }}
 *          `refresh` updates preview and validation without rebuilding the form
 */
export function editorView({ i18n, state, preview, onCreate, onFile, onExport }) {
  const fields = new Map();

  const sections = CATEGORIES.map((category) => {
    const definitions = state.schema.filter((definition) => definition.category === category);
    if (definitions.length === 0) return null;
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
    return {
      category,
      element: el('section', { class: 'card section', id: `section-${category}` },
        el('h2', {}, i18n.t(`categories.${category}`)), rows),
    };
  }).filter(Boolean);

  const preserved = preservedPanel({
    i18n,
    entries: state.preserved(),
    onToggle: (key, included) => state.setIncluded(key, included),
  });

  // buttons instead of #anchors: they do not touch the browser history
  const jump = (id, label) => el('button', {
    type: 'button',
    class: 'nav-link',
    onClick: () => document.getElementById(id).scrollIntoView({ block: 'start' }),
  }, label);

  const nav = el('nav', { class: 'category-nav', 'aria-label': i18n.t('toolbar.categories') },
    sections.map(({ category }) => jump(`section-${category}`, i18n.t(`categories.${category}`))),
    preserved && jump('section-preserved', i18n.t('preserved.title')));

  const summary = el('p', { class: 'summary', role: 'status' });
  const exportButton = () =>
    el('button', { type: 'button', class: 'button button-primary', onClick: onExport }, i18n.t('export.button'));

  const toolbar = el('div', { class: 'toolbar card' },
    versionSelect({ i18n, value: state.version, onChange: (version) => state.setVersion(version) }),
    el('p', { class: 'toolbar-file' },
      state.fileName ? i18n.t('toolbar.imported', { name: state.fileName }) : i18n.t('toolbar.new')),
    el('div', { class: 'toolbar-actions' },
      importButton({ label: i18n.t('toolbar.import'), onFile }),
      el('button', { type: 'button', class: 'button', onClick: onCreate }, i18n.t('toolbar.reset')),
      exportButton()));

  const element = el('div', { class: 'editor' },
    toolbar,
    el('div', { class: 'editor-body' },
      nav,
      el('div', { class: 'editor-main' },
        preview.element,
        sections.map((section) => section.element),
        preserved,
        el('div', { class: 'card export' }, summary, exportButton()))));

  function refresh() {
    const issues = state.issues();
    let errors = 0;
    let warnings = 0;
    for (const [key, field] of fields) {
      const issue = issues.get(key);
      field.showIssue(issue);
      if (issue?.level === 'error') errors += 1;
      if (issue?.level === 'warning') warnings += 1;
    }
    summary.textContent = errors || warnings
      ? i18n.t('export.problems', { errors, warnings })
      : i18n.t('export.ready', { count: state.exportEntries().length });
    summary.dataset.level = errors ? 'error' : warnings ? 'warning' : '';

    preview.update({
      motd: state.get('motd'),
      max: state.get('max-players'),
      reachable: state.get('enable-status') !== 'false',
    });
  }

  return { element, refresh };
}
