/** server.properties editor module: wires state, views, import and export. */
import { el } from '../../core/dom.js';
import { downloadTextFile } from '../../core/download.js';
import { takeMotdForEditor } from '../../core/handoff.js';
import { createMotdPreview } from '../motd/preview.js';
import { createServerIcon } from '../server-icon/index.js';
import { detectVersion } from './detect.js';
import { decodeBytes, parseProperties, serializeProperties } from './format.js';
import { isKnownKey } from './schema.js';
import { createState } from './state.js';
import { editorView } from './ui/editorView.js';
import { noticeBox } from './ui/notice.js';
import { startView } from './ui/startView.js';

const MAX_FILE_BYTES = 1024 * 1024;

export function mount(root, { i18n }) {
  const state = createState();
  const preview = createMotdPreview(i18n);
  let editor = null;
  const serverIcon = createServerIcon(i18n, {
    onChange: (canvas) => {
      preview.setIcon(canvas);
      editor?.refreshIcon();
    },
  });
  const alert = el('p', { class: 'alert', role: 'alert', hidden: true });
  const content = el('div');
  root.append(alert, content);

  let editing = false;
  let notice = null; // data of the message shown above the form
  let silent = false; // true while a version change must not create a notice

  function showError(message) {
    alert.textContent = message ?? '';
    alert.hidden = !message;
    if (message) alert.scrollIntoView({ block: 'nearest' });
  }

  function buildNotice() {
    return notice && noticeBox({
      i18n,
      notice,
      onUndo: (version) => {
        silent = true;
        notice = null;
        state.setVersion(version);
        silent = false;
      },
      onClose: () => {
        notice = null;
        content.querySelector('.notice')?.remove();
      },
    });
  }

  function render() {
    editor?.destroy();
    editor = null;
    document.body.dataset.view = editing ? 'editor' : 'start';
    if (editing) {
      preview.translate();
      serverIcon.translate();
      const next = editorView({
        i18n, state, preview, serverIcon, notice: buildNotice(), onCreate: createNew, onFile: importFile, onExport: exportFile,
      });
      content.replaceChildren(next.element);
      editor = next;
      editor.refresh();
    } else {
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

  /** Switches to the editor and shows its top, below the page header. */
  function openEditor(change) {
    const entering = !editing;
    editing = true;
    change();
    if (entering) window.scrollTo(0, 0);
    else content.scrollIntoView({ block: 'start' });
  }

  function createNew() {
    if (!mayDiscard()) return;
    showError(null);
    notice = null;
    openEditor(() => state.createNew());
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
    const detected = detectVersion(entries, state.version);
    // a sparse file that fits the selected version says nothing worth reporting
    notice = detected.complete || detected.version !== state.version
      ? { type: 'detected', previous: state.version, ...detected }
      : null;
    openEditor(() => state.load(entries, file.name, detected.version));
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
      if (!silent) {
        notice = editing ? { type: 'switched', version: state.version, added: change.added, removed: change.removed } : null;
      }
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

  const motd = takeMotdForEditor();
  if (motd !== null) {
    createNew();
    state.set('motd', motd);
    render();
  }
}
