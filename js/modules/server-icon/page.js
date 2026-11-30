/** Stand-alone server icon maker: the cropper plus a server list preview. */
import { el } from '../../core/dom.js';
import { loadMotd } from '../../core/handoff.js';
import { createMotdPreview } from '../motd/preview.js';
import { createServerIcon } from './index.js';

export function mount(root, { i18n }) {
  const preview = createMotdPreview(i18n, { withMax: true });
  const serverIcon = createServerIcon(i18n, { onChange: (canvas) => preview.setIcon(canvas) });

  function render() {
    preview.translate();
    preview.update({ motd: loadMotd() ?? 'A Minecraft Server', max: preview.max, reachable: true });
    serverIcon.translate();
  }

  root.replaceChildren(el('div', { class: 'tool' }, serverIcon.element, preview.element));
  i18n.subscribe(render);
  render();
}
