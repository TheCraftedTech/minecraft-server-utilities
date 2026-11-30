import { el } from '../../../core/dom.js';
import { icon } from '../../../core/pixelArt.js';
import { versionSelect } from './versionSelect.js';

/** Hidden file input plus the button that opens it. */
export function importButton({ label, onFile, primary = false }) {
  const input = el('input', {
    type: 'file',
    class: 'properties-input',
    accept: '.properties,text/plain',
    hidden: true,
    onChange: () => {
      const [file] = input.files;
      input.value = ''; // allow picking the same file again
      if (file) onFile(file);
    },
  });
  return el('span', { class: 'file-button' },
    el('button', { type: 'button', class: primary ? 'button button-primary' : 'button', onClick: () => input.click() }, label),
    input);
}

/** The start menu: choose a version, then import or create. */
export function startView({ i18n, version, onVersion, onCreate, onFile }) {
  const importCard = el(
    'section',
    {
      class: 'menu-card dropzone',
      onDragover: (event) => {
        event.preventDefault();
        importCard.classList.add('is-over');
      },
      onDragleave: () => importCard.classList.remove('is-over'),
      onDrop: (event) => {
        event.preventDefault();
        importCard.classList.remove('is-over');
        const [file] = event.dataTransfer.files;
        if (file) onFile(file);
      },
    },
    icon('import', { className: 'pixel-icon icon-large' }),
    el('h2', {}, i18n.t('start.importTitle')),
    el('p', {}, i18n.t('start.importText')),
    importButton({ label: i18n.t('start.importButton'), onFile }),
  );

  return el(
    'div', { class: 'start panel' },
    el('div', { class: 'start-version' },
      versionSelect({ i18n, value: version, onChange: onVersion }),
      el('p', { class: 'hint' }, i18n.t('version.help'))),
    el('div', { class: 'menu-cards' },
      el('section', { class: 'menu-card' },
        icon('create', { className: 'pixel-icon icon-large' }),
        el('h2', {}, i18n.t('start.newTitle')),
        el('p', {}, i18n.t('start.newText')),
        el('button', { type: 'button', class: 'button button-primary', onClick: onCreate }, i18n.t('start.newButton'))),
      importCard),
  );
}
