/**
 * Server icon maker: turns any image into the 64×64 server-icon.png the server
 * expects. Independent of server.properties; it only reports the result through
 * `onChange`.
 */
import { el } from '../../core/dom.js';
import { downloadBlob } from '../../core/download.js';
import { loadIcon, saveIcon } from '../../core/handoff.js';
import { icon } from '../../core/pixelArt.js';
import { clampPlacement, destinationRect, fitZoom, ICON_SIZE, sliderFromZoom, zoomFromSlider, zoomTo } from './geometry.js';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const FILE_NAME = 'server-icon.png';

/**
 * @param {{ t: (key: string, params?: object) => string }} i18n
 * @param {{ onChange: (icon: HTMLCanvasElement | null) => void }} options
 */
export function createServerIcon(i18n, { onChange }) {
  const output = el('canvas', { width: String(ICON_SIZE), height: String(ICON_SIZE) });
  const context = output.getContext('2d');

  let source = null; // ImageBitmap
  let fileName = '';
  let placement = { zoom: 1, x: 0, y: 0 };
  let smooth = true;
  let errorKey = null;
  const reductions = []; // progressively halved copies of the source

  const element = el('section', { class: 'panel section', id: 'section-icon' });
  let stage = null;
  let thumbnails = [];
  let slider = null;

  /** Smallest pre-scaled copy that is still larger than needed; avoids aliasing. */
  function sampleFor(scale) {
    let level = 0;
    let remaining = scale;
    while (smooth && remaining < 0.5) {
      const previous = reductions[level - 1] ?? source;
      if (previous.width < 2 || previous.height < 2) break;
      if (!reductions[level]) {
        const half = el('canvas', { width: String(Math.round(previous.width / 2)), height: String(Math.round(previous.height / 2)) });
        const ctx = half.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(previous, 0, 0, half.width, half.height);
        reductions[level] = half;
      }
      level += 1;
      remaining *= 2;
    }
    return level === 0 ? source : reductions[level - 1];
  }

  function copyTo(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (source) ctx.drawImage(output, 0, 0, canvas.width, canvas.height);
  }

  function paint() {
    context.clearRect(0, 0, ICON_SIZE, ICON_SIZE);
    if (source) {
      const rect = destinationRect(source, placement);
      context.imageSmoothingEnabled = smooth;
      context.imageSmoothingQuality = 'high';
      context.drawImage(sampleFor(rect.scale), rect.x, rect.y, rect.width, rect.height);
    }
    if (stage) copyTo(stage);
    thumbnails.forEach(copyTo);
    if (slider) slider.value = String(Math.round(sliderFromZoom(source, placement.zoom) * 1000));
    onChange(source ? output : null);
  }

  /** Remembers the result for the other tool pages. */
  function remember() {
    saveIcon(source ? output.toDataURL('image/png') : null);
  }

  /** Continues with the icon made on another page, if there is one. */
  async function restore() {
    const dataUrl = loadIcon();
    if (!dataUrl?.startsWith('data:image/png;base64,')) return;
    const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (char) => char.charCodeAt(0));
    try {
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      if (source) return; // the user was faster
      source = bitmap;
      smooth = false; // already icon sized: keep every pixel
      render();
    } catch {
      saveIcon(null);
    }
  }

  function place(next) {
    placement = clampPlacement(source, next);
    paint();
    remember();
  }

  async function load(file) {
    errorKey = null;
    let bitmap;
    try {
      if (file.size > MAX_FILE_BYTES) throw new RangeError('too large');
      bitmap = await createImageBitmap(file);
    } catch (error) {
      errorKey = error instanceof RangeError ? 'serverIcon.tooLarge' : 'serverIcon.unreadable';
      fileName = file.name;
      render();
      return;
    }
    source?.close();
    source = bitmap;
    reductions.length = 0;
    fileName = file.name;
    // small images are usually pixel art and should stay sharp
    smooth = Math.max(bitmap.width, bitmap.height) > ICON_SIZE;
    placement = { zoom: 1, x: 0, y: 0 };
    render();
    remember();
  }

  function remove() {
    source?.close();
    source = null;
    reductions.length = 0;
    errorKey = null;
    render();
    remember();
  }

  function download() {
    if (source) output.toBlob((blob) => downloadBlob(FILE_NAME, blob), 'image/png');
  }

  function dragToMove(canvas) {
    let last = null;
    canvas.addEventListener('pointerdown', (event) => {
      last = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!last) return;
      const perPixel = ICON_SIZE / canvas.getBoundingClientRect().width;
      place({
        ...placement,
        x: placement.x + (event.clientX - last.x) * perPixel,
        y: placement.y + (event.clientY - last.y) * perPixel,
      });
      last = { x: event.clientX, y: event.clientY };
    });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = null; });
    canvas.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!step) return;
      event.preventDefault();
      place({ ...placement, x: placement.x + step[0], y: placement.y + step[1] });
    });
  }

  /** Rebuilds the translated markup; the loaded image and its placement stay. */
  function render() {
    const t = (key, params) => i18n.t(`serverIcon.${key}`, params);

    const input = el('input', {
      type: 'file',
      id: 'icon-file',
      accept: 'image/png,image/jpeg,image/gif,image/webp,image/bmp',
      hidden: true,
      onChange: () => {
        const [file] = input.files;
        input.value = '';
        if (file) load(file);
      },
    });
    const choose = (primary) => el('button', {
      type: 'button',
      class: primary ? 'button button-primary' : 'button',
      onClick: () => input.click(),
    }, t(source ? 'replace' : 'choose'));

    stage = null;
    slider = null;
    thumbnails = [];

    let area;
    let controls = null;
    if (source) {
      stage = el('canvas', { class: 'icon-stage checker', width: '256', height: '256', tabindex: '0', role: 'img', 'aria-label': t('stage') });
      dragToMove(stage);
      area = el('div', { class: 'icon-area' }, stage, el('p', { class: 'hint' }, t('dragHint')));

      slider = el('input', {
        type: 'range', id: 'icon-zoom', min: '0', max: '1000', step: '1',
        onInput: () => {
          placement = zoomTo(source, placement, zoomFromSlider(source, slider.value / 1000));
          paint();
          remember();
        },
      });
      const scaling = el('select', {
        id: 'icon-scaling',
        value: smooth ? 'smooth' : 'pixel',
        onChange: () => {
          smooth = scaling.value === 'smooth';
          paint();
          remember();
        },
      }, el('option', { value: 'smooth' }, t('smooth')), el('option', { value: 'pixel' }, t('pixel')));

      thumbnails = [64, 32].map((size) => el('canvas', { class: 'checker', width: String(size), height: String(size), style: `width: ${size}px` }));

      controls = [
        el('label', { class: 'control' }, el('span', {}, t('zoom')), slider),
        el('div', { class: 'button-row' },
          el('button', { type: 'button', class: 'button button-small', onClick: () => place({ zoom: 1, x: 0, y: 0 }) }, t('fill')),
          el('button', { type: 'button', class: 'button button-small', onClick: () => place({ zoom: fitZoom(source), x: 0, y: 0 }) }, t('fit'))),
        el('label', { class: 'control' }, el('span', {}, t('scaling')), scaling),
        el('div', { class: 'icon-thumbs' }, thumbnails, el('span', { class: 'hint' }, t('result'))),
        el('div', { class: 'button-row' },
          el('button', { type: 'button', class: 'button button-primary', id: 'icon-download', onClick: download }, t('download')),
          choose(false),
          el('button', { type: 'button', class: 'button button-danger', onClick: remove }, t('remove'))),
      ];
    } else {
      area = el('div', { class: 'icon-area' },
        el('div', { class: 'icon-empty' }, icon('icon', { className: 'pixel-icon icon-large' }), el('p', {}, t('drop')), choose(true)));
    }

    area.addEventListener('dragover', (event) => {
      event.preventDefault();
      area.classList.add('is-over');
    });
    area.addEventListener('dragleave', () => area.classList.remove('is-over'));
    area.addEventListener('drop', (event) => {
      event.preventDefault();
      area.classList.remove('is-over');
      const [file] = event.dataTransfer.files;
      if (file) load(file);
    });

    element.replaceChildren(
      el('header', { class: 'panel-head' }, icon('icon'), el('h2', {}, t('title'))),
      el('div', { class: 'panel-body' },
        errorKey && el('p', { class: 'alert', role: 'alert' }, i18n.t(errorKey, { name: fileName })),
        el('div', { class: 'icon-editor' },
          area,
          el('div', { class: 'icon-side' },
            el('p', {}, t('help')),
            controls,
            el('p', { class: 'hint' }, t('usage')))),
        input),
    );
    paint();
  }

  restore();

  return {
    element,
    translate: render,
    get hasIcon() { return source !== null; },
    download,
  };
}
