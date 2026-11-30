import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ICONS } from '../js/core/pixelArt.js';
import {
  clampPlacement, destinationRect, fitZoom, sliderFromZoom, zoomFromSlider, zoomTo,
} from '../js/modules/server-icon/geometry.js';

const wide = { width: 200, height: 100 };
const centred = { zoom: 1, x: 0, y: 0 };

test('fill covers the square and crops the longer side', () => {
  assert.deepEqual(destinationRect(wide, centred), { x: -32, y: 0, width: 128, height: 64, scale: 0.64 });
});

test('fit shows the whole image', () => {
  const rect = destinationRect(wide, { ...centred, zoom: fitZoom(wide) });
  assert.deepEqual([rect.x, rect.y, rect.width, rect.height], [0, 16, 64, 32]);
});

test('panning never leaves a gap or pushes the image out', () => {
  assert.deepEqual(clampPlacement(wide, { zoom: 1, x: 500, y: 500 }), { zoom: 1, x: 32, y: 0 });
  assert.deepEqual(clampPlacement(wide, { zoom: 0.5, x: -500, y: -500 }), { zoom: 0.5, x: 0, y: -16 });
});

test('zoom stays within its limits and keeps the centre', () => {
  assert.equal(zoomTo(wide, centred, 100).zoom, 8);
  assert.equal(zoomTo(wide, centred, 0.01).zoom, 0.5);
  assert.equal(zoomTo(wide, { zoom: 1, x: 10, y: 0 }, 2).x, 20);
});

test('slider and zoom are inverse', () => {
  for (const position of [0, 0.25, 0.5, 1]) {
    assert.ok(Math.abs(sliderFromZoom(wide, zoomFromSlider(wide, position)) - position) < 1e-9);
  }
});

test('pixel art icons are square', () => {
  for (const [name, rows] of Object.entries(ICONS)) {
    for (const row of rows) assert.equal(row.length, rows.length, name);
  }
});
