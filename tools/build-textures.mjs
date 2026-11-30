/**
 * Generates the tiling background textures from seeded noise.
 * Run from the project root:  node tools/build-textures.mjs
 */
import { writeFileSync } from 'node:fs';

const CELL = 4;
const DIRT = ['#8b5a37', '#7d4f30', '#996542', '#6f452a'];
const GRASS = ['#62b138', '#56a030', '#74c447', '#4a8f29'];

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const pick = (colors) => {
  const value = random();
  return colors[value < 0.4 ? 0 : value < 0.65 ? 1 : value < 0.88 ? 2 : 3];
};

function svg(width, height, rects) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects.join('')}</svg>\n`;
}
const rect = (x, y, width, height, fill) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
const save = (name, content) => writeFileSync(new URL(`../assets/textures/${name}`, import.meta.url), content);

const dirt = [];
for (let y = 0; y < 16; y += 1) {
  for (let x = 0; x < 16; x += 1) dirt.push(rect(x * CELL, y * CELL, CELL, CELL, pick(DIRT)));
}
save('dirt.svg', svg(64, 64, dirt));

// grass hanging over dirt, used as the edge between sections
const edge = [];
for (let x = 0; x < 32; x += 1) {
  const depth = 3 + Math.floor(random() * 3);
  for (let y = 0; y < 7; y += 1) edge.push(rect(x * CELL, y * CELL, CELL, CELL, pick(y < depth ? GRASS : DIRT)));
}
save('grass-edge.svg', svg(128, 28, edge));

const cloud = (x, y, blocks) => blocks.map(([cx, cy, width]) => rect(x + cx * 16, y + cy * 16, width * 16, 16, '#fff'));
save('clouds.svg', svg(960, 48, [
  '<g opacity="0.75">',
  // only a shallow band, so that no cloud ends up behind the page title
  ...cloud(48, 0, [[1, 0, 3], [0, 1, 7], [2, 2, 3]]),
  ...cloud(416, 8, [[2, 0, 4], [0, 1, 8]]),
  ...cloud(720, 0, [[0, 0, 4], [1, 1, 6]]),
  '</g>',
]));
console.log('assets/textures written');
