/**
 * Live server list preview. Independent of server.properties: callers pass plain
 * values, so later modules (e.g. an icon upload) can reuse it.
 */
import { el } from '../../core/dom.js';
import { drawServerEntry, HEIGHT, WIDTH } from './renderer.js';
import { stripFormatting } from './motd.js';

const OBFUSCATION_FRAME_MS = 60;
const MAX_CSS_WIDTH = WIDTH * 2;

/** Preview-only settings; they are never written to the file. */
const DEFAULT_SIMULATION = { name: 'Minecraft Server', online: 0, bars: 5 };

/**
 * @param {{ t: (key: string) => string }} i18n
 * @param {{ settingsOpen?: boolean, withMax?: boolean }} [options] `withMax` adds a
 *        player limit control for pages that have no max-players field
 */
export function createMotdPreview(i18n, { settingsOpen = false, withMax = false } = {}) {
  const simulation = { ...DEFAULT_SIMULATION };
  let data = { motd: '', max: '20', reachable: true };
  let icon = null;

  const canvas = el('canvas', { class: 'preview-canvas', role: 'img' });
  const ctx = canvas.getContext('2d');
  const note = el('p', { class: 'preview-note', role: 'status' });
  const stage = el('div', { class: 'preview-stage' }, canvas);
  let controls = el('div', { class: 'preview-controls' });
  const summary = el('summary');
  const settings = el('details', { class: 'preview-settings', open: settingsOpen }, summary, controls);
  const element = el('section', { class: 'preview' }, stage, note, settings);

  let frame = null;
  let lastFrame = 0;

  function paint() {
    const result = drawServerEntry(ctx, {
      ...data,
      name: simulation.name,
      online: String(simulation.online),
      bars: simulation.bars,
      unreachableText: i18n.t('preview.unreachable'),
      icon,
    });
    note.textContent = !data.reachable
      ? i18n.t('preview.statusDisabled')
      : result.truncated ? i18n.t('preview.truncated') : '';
    note.hidden = note.textContent === '';
    const animate = result.animated && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && frame === null) frame = requestAnimationFrame(tick);
    if (!animate && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }

  function tick(time) {
    frame = null;
    if (!canvas.isConnected) return;
    if (time - lastFrame >= OBFUSCATION_FRAME_MS) {
      lastFrame = time;
      paint();
    }
    if (frame === null) frame = requestAnimationFrame(tick);
  }

  /**
   * Prefers a whole number of screen pixels per GUI pixel, which stays crisp. If
   * that would leave much of the width unused, draws larger and scales down smoothly.
   */
  function resize() {
    const available = Math.min(stage.clientWidth, MAX_CSS_WIDTH);
    if (!available) return;
    const ratio = window.devicePixelRatio || 1;
    const exact = (available * ratio) / WIDTH;
    const whole = Math.floor(exact);
    const crisp = whole >= 1 && whole / exact > 0.85;
    const scale = crisp ? whole : Math.ceil(exact) * 2;
    canvas.width = WIDTH * scale;
    canvas.height = HEIGHT * scale;
    canvas.style.width = `${crisp ? (WIDTH * scale) / ratio : available}px`;
    canvas.style.imageRendering = crisp ? 'pixelated' : 'auto';
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paint();
  }

  new ResizeObserver(resize).observe(stage);

  function field(labelKey, control) {
    return el('label', { class: 'preview-control' }, el('span', {}, i18n.t(labelKey)), control);
  }

  function buildControls() {
    const name = el('input', {
      type: 'text', value: simulation.name, maxlength: '64',
      onInput: (event) => { simulation.name = event.target.value; paint(); },
    });
    const online = el('input', {
      type: 'number', min: '0', step: '1', value: String(simulation.online),
      onInput: (event) => { simulation.online = Math.max(0, Math.trunc(Number(event.target.value) || 0)); paint(); },
    });
    const ping = el(
      'select',
      { onChange: (event) => { simulation.bars = Number(event.target.value); paint(); } },
      [5, 4, 3, 2, 1, 0].map((bars) =>
        el('option', { value: String(bars), selected: bars === simulation.bars }, i18n.t(`preview.ping.${bars}`))),
    );
    const next = el(
      'div', { class: 'preview-controls' },
      field('preview.serverName', name),
      field('preview.online', online),
      withMax && field('preview.max', el('input', {
        type: 'number', min: '0', step: '1', value: data.max,
        onInput: (event) => { data = { ...data, max: String(Math.max(0, Math.trunc(Number(event.target.value) || 0))) }; paint(); },
      })),
      field('preview.pingLabel', ping),
      el('p', { class: 'preview-hint' }, i18n.t(withMax ? 'preview.onlyPreviewMotd' : 'preview.onlyPreview')),
    );
    controls.replaceWith(next);
    controls = next;
  }

  return {
    element,
    /** @param {{ motd: string, max: string, reachable: boolean }} next */
    update(next) {
      data = next;
      canvas.setAttribute('aria-label', `${i18n.t('preview.title')}: ${stripFormatting(next.motd)}`);
      paint();
    },
    /** Re-creates the translated controls, e.g. after a language change. */
    translate() {
      element.setAttribute('aria-label', i18n.t('preview.title'));
      summary.textContent = i18n.t('preview.settings');
      buildControls();
      paint();
    },
    /** The player limit shown, as set by `update` or its control. */
    get max() { return data.max; },
    /** Shows a custom server icon, or the placeholder for `null`. */
    setIcon(image) {
      icon = image;
      paint();
    },
  };
}
