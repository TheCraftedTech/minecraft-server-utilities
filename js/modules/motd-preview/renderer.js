/** Draws a multiplayer server list entry onto a canvas, in GUI pixels. */
import { GLYPHS, SPACE_ADVANCE } from './font.js';
import { parseFormatted, wrapLines } from './motd.js';

export const WIDTH = 313;
export const HEIGHT = 44;

const ENTRY = { x: 4, y: 4, width: 305, height: 36 };
const ICON_SIZE = 32;
const TEXT_X = ENTRY.x + ICON_SIZE + 3;
const MOTD_WIDTH = ENTRY.width - ICON_SIZE - 2;
const LINE_HEIGHT = 9;
const WHITE = '#FFFFFF';
const GRAY = '#808080';
const COUNT_COLOR = '#AAAAAA';

const FALLBACK_FONT = '8px "Segoe UI Symbol", "Noto Sans Symbols", sans-serif';

const glyphsByAdvance = new Map();
for (const glyph of GLYPHS.values()) {
  if (!glyphsByAdvance.has(glyph.advance)) glyphsByAdvance.set(glyph.advance, []);
  glyphsByAdvance.get(glyph.advance).push(glyph);
}

const measureCache = new Map();

function baseAdvance(ctx, char) {
  if (char === ' ') return SPACE_ADVANCE;
  const glyph = GLYPHS.get(char);
  if (glyph) return glyph.advance;
  if (!measureCache.has(char)) {
    ctx.save();
    ctx.font = FALLBACK_FONT;
    measureCache.set(char, Math.ceil(ctx.measureText(char).width) + 1);
    ctx.restore();
  }
  return measureCache.get(char);
}

const advanceOf = (ctx, cell) => baseAdvance(ctx, cell.char) + (cell.bold ? 1 : 0);

const shade = (hex) => {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift) => ((value >> shift) & 0xff) >> 2;
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
};

function drawCell(ctx, cell, x, y, color) {
  ctx.fillStyle = color;
  const advance = advanceOf(ctx, cell);
  let glyph = GLYPHS.get(cell.char);
  if (cell.obfuscated && cell.char !== ' ') {
    const pool = glyphsByAdvance.get(baseAdvance(ctx, cell.char)) ?? glyphsByAdvance.get(6);
    glyph = pool[Math.floor(Math.random() * pool.length)];
  }
  const passes = cell.bold ? [0, 1] : [0];
  for (const offset of passes) {
    if (glyph) {
      glyph.rows.forEach((row, rowIndex) => {
        const slant = cell.italic ? 1 - rowIndex * 0.25 : 0;
        for (let column = 0; column < row.length; column += 1) {
          if (row[column] === '#') ctx.fillRect(x + column + offset + slant, y + rowIndex, 1, 1);
        }
      });
    } else if (cell.char !== ' ') {
      ctx.save();
      ctx.font = `${cell.italic ? 'italic ' : ''}${FALLBACK_FONT}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(cell.char, x + offset, y + 7);
      ctx.restore();
    }
  }
  if (cell.strikethrough) ctx.fillRect(x - 1, y + 3, advance + 1, 1);
  if (cell.underline) ctx.fillRect(x - 1, y + 8, advance + 1, 1);
}

/** Draws one line with the game's drop shadow. */
function drawLine(ctx, cells, x, y) {
  for (const shadow of [true, false]) {
    let cursor = x + (shadow ? 1 : 0);
    for (const cell of cells) {
      drawCell(ctx, cell, cursor, y + (shadow ? 1 : 0), shadow ? shade(cell.color) : cell.color);
      cursor += advanceOf(ctx, cell);
    }
  }
}

const widthOf = (ctx, cells) => cells.reduce((sum, cell) => sum + advanceOf(ctx, cell), 0);

/** Deterministic noise so that the procedural textures stay stable between frames. */
const noise = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const DIRT = ['#2b1f15', '#34251a', '#3d2c1e', '#241a12'];
const GRASS = ['#5d9c3a', '#4f8a30', '#6cae45'];
const ICON_DIRT = ['#79553a', '#8a6345', '#684a32', '#96704f'];

function drawBackground(ctx) {
  for (let y = 0; y < HEIGHT; y += 2) {
    for (let x = 0; x < WIDTH; x += 2) {
      ctx.fillStyle = DIRT[Math.floor(noise(x, y) * DIRT.length)];
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // selection frame of the highlighted entry
  ctx.fillStyle = '#808080';
  ctx.fillRect(ENTRY.x - 2, ENTRY.y - 2, ENTRY.width + 4, ENTRY.height + 4);
  ctx.fillStyle = '#000000';
  ctx.fillRect(ENTRY.x - 1, ENTRY.y - 1, ENTRY.width + 2, ENTRY.height + 2);
}

/** @param {CanvasImageSource | null} icon custom server icon, placeholder if null */
function drawIcon(ctx, icon) {
  const { x, y } = ENTRY;
  if (icon) {
    ctx.drawImage(icon, x, y, ICON_SIZE, ICON_SIZE);
    return;
  }
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const grass = row < 2 || (row === 2 && noise(column, 7) > 0.5);
      const palette = grass ? GRASS : ICON_DIRT;
      ctx.fillStyle = palette[Math.floor(noise(column + 3, row + 5) * palette.length)];
      ctx.fillRect(x + column * 4, y + row * 4, 4, 4);
    }
  }
  ctx.save();
  ctx.translate(x + 11, y + 9);
  ctx.scale(2, 2);
  drawLine(ctx, parseFormatted('?', WHITE)[0], 0, 0);
  ctx.restore();
}

/** @param {number} bars 0 (unreachable) to 5 */
function drawPing(ctx, bars) {
  const x = ENTRY.x + ENTRY.width - 15;
  const y = ENTRY.y;
  for (let i = 0; i < 5; i += 1) {
    const height = 3 + i;
    ctx.fillStyle = i < bars ? '#00FF21' : '#3a3a3a';
    ctx.fillRect(x + i * 2, y + 8 - height, 1, height);
  }
  if (bars === 0) {
    ctx.fillStyle = '#FF2020';
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(x + 2 + i, y + 2 + i, 1, 1);
      ctx.fillRect(x + 6 - i, y + 2 + i, 1, 1);
    }
  }
  return x;
}

/**
 * @param {CanvasRenderingContext2D} ctx scaled so that one unit is one GUI pixel
 * @param {{ name: string, motd: string, online: string, max: string, bars: number,
 *           reachable: boolean, unreachableText: string, icon?: CanvasImageSource | null }} entry
 * @returns {{ animated: boolean, truncated: boolean }}
 */
export function drawServerEntry(ctx, entry) {
  ctx.imageSmoothingEnabled = false;
  drawBackground(ctx);
  drawIcon(ctx, entry.icon ?? null);

  const pingX = drawPing(ctx, entry.reachable ? entry.bars : 0);

  let countWidth = 0;
  if (entry.reachable) {
    const count = parseFormatted(`${entry.online}§8/§7${entry.max}`, COUNT_COLOR)[0];
    countWidth = widthOf(ctx, count);
    drawLine(ctx, count, pingX - countWidth - 5, ENTRY.y + 1);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(TEXT_X - 1, ENTRY.y, pingX - countWidth - 9 - TEXT_X, LINE_HEIGHT + 2);
  ctx.clip();
  drawLine(ctx, parseFormatted(entry.name, WHITE)[0], TEXT_X, ENTRY.y + 1);
  ctx.restore();

  const motd = entry.reachable ? entry.motd : `§4${entry.unreachableText}`;
  const lines = wrapLines(parseFormatted(motd, GRAY), MOTD_WIDTH, (cell) => advanceOf(ctx, cell));
  const visible = lines.slice(0, 2);
  visible.forEach((line, index) => drawLine(ctx, line, TEXT_X, ENTRY.y + 12 + index * LINE_HEIGHT));

  return {
    animated: visible.some((line) => line.some((cell) => cell.obfuscated && cell.char !== ' ')),
    truncated: lines.slice(2).some((line) => line.length > 0),
  };
}
