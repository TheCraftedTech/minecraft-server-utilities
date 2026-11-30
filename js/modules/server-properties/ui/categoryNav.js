/** Side menu of the editor: jumps to sections, marks the visible one and shows problems. */
import { el } from '../../../core/dom.js';
import { icon } from '../../../core/pixelArt.js';

/**
 * @param {object} options
 * @param {{ id: string, icon: string, label: string, count?: number }[]} options.items
 *        in the same order as the sections on the page; `id` is the section element id
 */
export function categoryNav({ i18n, items }) {
  const links = new Map();
  const list = items.map((item) => {
    const badge = el('span', { class: 'nav-badge' }, item.count === undefined ? '' : String(item.count));
    // buttons instead of #anchors: they do not touch the browser history
    const link = el('button', {
      type: 'button',
      class: 'nav-link',
      'data-target': item.id,
      onClick: () => {
        document.getElementById(item.id).scrollIntoView({ block: 'start' });
        activate(item.id);
        locked = Date.now() + 600; // keep the choice while the page scrolls
      },
    }, icon(item.icon), el('span', { class: 'nav-label' }, item.label), badge);
    links.set(item.id, { link, badge, item });
    return el('li', {}, link);
  });

  const element = el('nav', { class: 'category-nav', 'aria-label': i18n.t('toolbar.categories') },
    el('p', { class: 'nav-title' }, i18n.t('toolbar.categories')),
    el('ul', {}, list));

  let locked = 0;
  function activate(id) {
    for (const [key, { link }] of links) {
      if (key === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  /** Marks the last section whose top has passed the upper part of the window. */
  function spy() {
    if (Date.now() < locked) return;
    const limit = window.innerHeight * 0.45;
    let current = items[0].id;
    for (const { id } of items) {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= limit) current = id;
    }
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    activate(atEnd ? items[items.length - 1].id : current);
  }

  const abort = new AbortController();
  window.addEventListener('scroll', spy, { passive: true, signal: abort.signal });
  activate(items[0].id);

  return {
    element,
    /** @param {Map<string, { errors: number, warnings: number }>} problems by section id */
    setProblems(problems) {
      for (const [id, { badge, item }] of links) {
        const { errors = 0, warnings = 0 } = problems.get(id) ?? {};
        badge.textContent = errors || warnings || (item.count ?? '');
        badge.dataset.level = errors ? 'error' : warnings ? 'warning' : '';
        badge.title = errors || warnings ? i18n.t('export.problems', { errors, warnings }) : '';
      }
    },
    destroy: () => abort.abort(),
  };
}
