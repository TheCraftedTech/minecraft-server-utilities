/** server.properties editor module: wires state, views, import and export. */
import { el } from '../../core/dom.js';
import { downloadTextFile } from '../../core/download.js';
import { createMotdPreview } from '../motd-preview/index.js';
import { decodeBytes, parseProperties, serializeProperties } from './format.js';
import { isKnownKey } from './schema.js';
import { createState } from './state.js';
import { editorView } from './ui/editorView.js';
import { startView } from './ui/startView.js';

const MAX_FILE_BYTES = 1024 * 1024;

export function mountServerProperties(root, { i18n }) {
  const state = createState();
  const preview = createMotdPreview(i18n);
  const alert = el('p', { class: 'alert', role: 'alert', hidden: true });
  const content = el('div');
  root.append(alert, content);

  let editing = false;
  let editor = null;

  function showError(message) {
    alert.textContent = message ?? '';
    alert.hidden = !message;
    if (message) alert.scrollIntoView({ block: 'nearest' });
  }

  function render() {
    if (editing) {
      editor = editorView({ i18n, state, preview, onCreate: createNew, onFile: importFile, onExport: exportFile });
      content.replaceChildren(editor.element);
      preview.translate();
      editor.refresh();
    } else {
      editor = null;
      content.replaceChildren(startView({
        i18n,
        version: state.version,
        onVersion: (version) => state.setVersion(version),
        onCreate: createNew,
        onFile: importFile,
      }));
    }
  }

  const mayDiscard = () => !state.dirty || window.confirm(i18n.t('toolbar.discard'));

  function createNew() {
    if (!mayDiscard()) return;
    showError(null);
    editing = true;
    state.createNew();
    window.scrollTo(0, 0);
  }

  async function importFile(file) {
    showError(null);
    let entries;
    try {
      if (file.size > MAX_FILE_BYTES) return showError(i18n.t('import.tooLarge', { name: file.name }));
      entries = parseProperties(decodeBytes(new Uint8Array(await file.arrayBuffer())));
    } catch {
      return showError(i18n.t('import.unreadable', { name: file.name }));
    }
    if (![...entries.keys()].some(isKnownKey)) return showError(i18n.t('import.invalid', { name: file.name }));
    if (!mayDiscard()) return undefined;
    editing = true;
    state.load(entries, file.name);
    window.scrollTo(0, 0);
    return undefined;
  }

  function exportFile() {
    const broken = [...state.issues()].filter(([, issue]) => issue.level === 'error').map(([key]) => key);
    if (broken.length > 0 && !window.confirm(i18n.t('export.confirm', { keys: broken.join(', ') }))) return;
    downloadTextFile('server.properties', serializeProperties(state.exportEntries()));
    state.markSaved();
  }

  state.subscribe((change) => {
    if (change.type === 'document') render();
    else if (change.type === 'version') {
      const { scrollY } = window;
      render();
      window.scrollTo(0, scrollY);
      document.getElementById('version')?.focus({ preventScroll: true });
    } else editor?.refresh();
  });

  // a file dropped next to the drop zone must not navigate away from unsaved work
  window.addEventListener('dragover', (event) => event.preventDefault());
  window.addEventListener('drop', (event) => event.preventDefault());
  window.addEventListener('beforeunload', (event) => {
    if (state.dirty) event.preventDefault();
  });

  i18n.subscribe(() => {
    showError(null);
    render();
  });
  render();
}
