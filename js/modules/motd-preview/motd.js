/** Parsing and line layout for legacy (§) formatted Minecraft text. Free of DOM access. */

export const FORMAT_PREFIX = '§';

export const COLORS = {
  0: { name: 'black', hex: '#000000' },
  1: { name: 'dark_blue', hex: '#0000AA' },
  2: { name: 'dark_green', hex: '#00AA00' },
  3: { name: 'dark_aqua', hex: '#00AAAA' },
  4: { name: 'dark_red', hex: '#AA0000' },
  5: { name: 'dark_purple', hex: '#AA00AA' },
  6: { name: 'gold', hex: '#FFAA00' },
  7: { name: 'gray', hex: '#AAAAAA' },
  8: { name: 'dark_gray', hex: '#555555' },
  9: { name: 'blue', hex: '#5555FF' },
  a: { name: 'green', hex: '#55FF55' },
  b: { name: 'aqua', hex: '#55FFFF' },
  c: { name: 'red', hex: '#FF5555' },
  d: { name: 'light_purple', hex: '#FF55FF' },
  e: { name: 'yellow', hex: '#FFFF55' },
  f: { name: 'white', hex: '#FFFFFF' },
};

export const STYLES = { k: 'obfuscated', l: 'bold', m: 'strikethrough', n: 'underline', o: 'italic', r: 'reset' };

const plainStyle = (color) => ({ color, bold: false, italic: false, underline: false, strikethrough: false, obfuscated: false });

/**
 * @param {string} text may contain § codes and newlines
 * @param {string} baseColor colour used until a colour code appears and after §r
 * @returns {object[][]} one array of styled characters per explicit line
 */
export function parseFormatted(text, baseColor) {
  const lines = [[]];
  let style = plainStyle(baseColor);
  const chars = Array.from(text); // keeps surrogate pairs together
  for (let i = 0; i < chars.length; i += 1) {
    const char = chars[i];
    if (char === FORMAT_PREFIX) {
      const code = (chars[i + 1] ?? '').toLowerCase();
      i += 1; // like the game, swallow unknown codes too
      if (Object.hasOwn(COLORS, code)) style = plainStyle(COLORS[code].hex); // colours reset styles
      else if (code === 'r') style = plainStyle(baseColor);
      else if (Object.hasOwn(STYLES, code)) style = { ...style, [STYLES[code]]: true };
    } else if (char === '\n') {
      lines.push([]);
    } else if (char !== '\r') {
      lines[lines.length - 1].push({ ...style, char });
    }
  }
  return lines;
}

/**
 * Wraps lines to `maxWidth`, preferring to break at spaces.
 * @param {object[][]} lines
 * @param {number} maxWidth
 * @param {(glyph: object) => number} measure advance width of a styled character
 */
export function wrapLines(lines, maxWidth, measure) {
  const result = [];
  for (const line of lines) {
    let rest = line;
    do {
      let width = 0;
      let end = 0;
      while (end < rest.length && width + measure(rest[end]) <= maxWidth) {
        width += measure(rest[end]);
        end += 1;
      }
      if (end >= rest.length) {
        result.push(rest);
        break;
      }
      if (end === 0) end = 1;
      let space = end;
      while (space > 0 && rest[space]?.char !== ' ') space -= 1;
      const breakAtSpace = space > 0;
      result.push(rest.slice(0, breakAtSpace ? space : end));
      rest = rest.slice(breakAtSpace ? space + 1 : end);
    } while (rest.length > 0);
  }
  return result;
}

export const stripFormatting = (text) => text.replace(/§[\s\S]?/g, '');
