/** Stand-alone MOTD generator: preview, editor and copyable results. */
import { copyWithFeedback } from '../../core/clipboard.js';
import { el } from '../../core/dom.js';
import { loadIcon, loadMotd, saveMotd, sendMotdToEditor } from '../../core/handoff.js';
import { icon } from '../../core/pixelArt.js';
import { pagePath } from '../../core/site.js';
import { motdField } from '../motd/editor.js';
import { createMotdPreview } from '../motd/preview.js';
import { motdFormats } from './formats.js';

const DEFAULT_MOTD = '§a§lMy Minecraft Server\n§7Join us §b§ntoday§r§7!';

export function mount(root, { i18n, siteRoot }) {
  const preview = createMotdPreview(i18n, { settingsOpen: true, withMax: true });
  let motd = loadMotd() ?? DEFAULT_MOTD;

  const storedIcon = loadIcon();
  if (storedIcon) {
    const image = new Image();
    image.src = storedIcon;
    image.decode().then(() => preview.setIcon(image), () => {});
  }

  function render() {
    const t = (key) => i18n.t(`motdPage.${key}`);
    const outputs = new Map();

    function update(next) {
      motd = next;
      saveMotd(motd);
      preview.update({ motd, max: preview.max, reachable: true });
      for (const [name, text] of Object.entries(motdFormats(motd))) outputs.get(name).value = text;
    }

    const rows = Object.keys(motdFormats(motd)).map((name) => {
      const output = el('input', { type: 'text', id: `output-${name}`, class: 'output', readonly: true });
      outputs.set(name, output);
      const button = el('button', {
        type: 'button', class: 'button button-small', onClick: () => copyWithFeedback(button, output.value, i18n),
      }, i18n.t('copy.action'));
      return el('div', { class: 'output-row' },
        el('label', { for: output.id }, t(`formats.${name}`)),
        el('div', { class: 'output-line' }, output, button));
    });

    const editor = motdField({
      i18n, id: 'motd', describedBy: 'motd-hint', value: motd, onChange: update,
    });
    const reset = el('button', {
      type: 'button',
      class: 'button button-small',
      onClick: () => {
        editor.querySelector('textarea').value = DEFAULT_MOTD;
        update(DEFAULT_MOTD);
      },
    }, t('example'));

    preview.translate();
    root.replaceChildren(el('div', { class: 'tool' },
      preview.element,
      el('section', { class: 'panel section section-motd' },
        el('header', { class: 'panel-head' }, icon('motd'), el('h2', {}, t('editorTitle'))),
        el('div', { class: 'panel-body padded' },
          el('p', { id: 'motd-hint', class: 'hint' }, t('hint')),
          editor,
          el('div', { class: 'button-row' }, reset))),
      el('section', { class: 'panel section section-output' },
        el('header', { class: 'panel-head' }, icon('preserved'), el('h2', {}, t('outputTitle'))),
        el('div', { class: 'panel-body padded' },
          rows,
          el('div', { class: 'button-row' },
            el('button', {
              type: 'button',
              class: 'button button-primary',
              id: 'use-in-editor',
              onClick: () => {
                sendMotdToEditor(motd);
                location.assign(new URL(pagePath(i18n.language, 'editor'), siteRoot));
              },
            }, t('useInEditor')))))));
    update(motd);
  }

  i18n.subscribe(render);
  render();
}
