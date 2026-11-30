/**
 * Placement of a source image inside the square server icon. Free of DOM access.
 *
 * `zoom` is relative to "fill": 1 covers the whole square, values below 1 show
 * more of the image with transparent bars. `x` / `y` move the image away from
 * the centre, measured in icon pixels.
 */
export const ICON_SIZE = 64;
const MAX_ZOOM = 8;

/** Zoom at which the whole image is visible. */
export const fitZoom = ({ width, height }) => Math.min(width, height) / Math.max(width, height);

export const zoomRange = (source) => ({ min: fitZoom(source), max: MAX_ZOOM });

/** Slider position (0…1) to zoom, logarithmic so every step feels equally large. */
export function zoomFromSlider(source, position) {
  const { min, max } = zoomRange(source);
  return min * (max / min) ** position;
}

export function sliderFromZoom(source, zoom) {
  const { min, max } = zoomRange(source);
  return Math.log(zoom / min) / Math.log(max / min);
}

function sizeAt(source, zoom) {
  const scale = (ICON_SIZE / Math.min(source.width, source.height)) * zoom;
  return { scale, width: source.width * scale, height: source.height * scale };
}

/** An image larger than the icon may not leave gaps; a smaller one stays inside. */
function clampAxis(offset, size) {
  const limit = Math.abs(size - ICON_SIZE) / 2;
  return Math.min(limit, Math.max(-limit, offset)) || 0;
}

export function clampPlacement(source, { zoom, x, y }) {
  const { min, max } = zoomRange(source);
  const bounded = Math.min(max, Math.max(min, zoom));
  const size = sizeAt(source, bounded);
  return { zoom: bounded, x: clampAxis(x, size.width), y: clampAxis(y, size.height) };
}

/** Changes the zoom while keeping the centre of the icon on the same image point. */
export function zoomTo(source, placement, zoom) {
  const { min, max } = zoomRange(source);
  const next = Math.min(max, Math.max(min, zoom));
  const factor = next / placement.zoom;
  return clampPlacement(source, { zoom: next, x: placement.x * factor, y: placement.y * factor });
}

/** @returns {{ x: number, y: number, width: number, height: number, scale: number }} destination in icon pixels */
export function destinationRect(source, placement) {
  const size = sizeAt(source, placement.zoom);
  return {
    x: (ICON_SIZE - size.width) / 2 + placement.x,
    y: (ICON_SIZE - size.height) / 2 + placement.y,
    ...size,
  };
}
