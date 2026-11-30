import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GLYPHS } from '../js/modules/motd-preview/font.js';
import { parseFormatted, stripFormatting, wrapLines } from '../js/modules/motd-preview/motd.js';

const textOf = (line) => line.map((cell) => cell.char).join('');
const parse = (text) => parseFormatted(text, '#808080');

test('colour codes reset styles, style codes stack, §r restores the base', () => {
  const [line] = parse('§l§oa§cb§nc§rd');
  assert.deepEqual([line[0].bold, line[0].italic], [true, true]);
  assert.deepEqual([line[1].color, line[1].bold], ['#FF5555', false]);
  assert.equal(line[2].underline, true);
  assert.deepEqual([line[3].color, line[3].underline], ['#808080', false]);
});

test('formatting continues on the second line', () => {
  const lines = parse('§aone\ntwo');
  assert.equal(lines.length, 2);
  assert.equal(lines[1][0].color, '#55FF55');
});

test('unknown and dangling codes are swallowed', () => {
  assert.equal(textOf(parse('a§zb§')[0]), 'ab');
  assert.equal(stripFormatting('§aa§'), 'a');
});

test('wraps at spaces and splits long words', () => {
  const wrap = (text, width) => wrapLines(parse(text), width, () => 1).map(textOf);
  assert.deepEqual(wrap('hello world', 8), ['hello', 'world']);
  assert.deepEqual(wrap('abcdefgh', 3), ['abc', 'def', 'gh']);
  assert.deepEqual(wrap('ab cd', 2), ['ab', 'cd']);
  assert.deepEqual(wrap('a\n\nb', 8), ['a', '', 'b']);
});

test('glyphs are well formed and match game widths', () => {
  for (const [char, glyph] of GLYPHS) {
    assert.ok(glyph.rows.length <= 8, char);
    for (const row of glyph.rows) assert.match(row, /^[#.]+$/, char);
    const widths = new Set(glyph.rows.map((row) => row.length));
    assert.equal(widths.size, 1, `uneven rows in ${char}`);
  }
  for (let code = 33; code < 127; code += 1) assert.ok(GLYPHS.has(String.fromCharCode(code)), String.fromCharCode(code));
  const advances = { A: 6, I: 4, i: 2, l: 3, t: 4, f: 5, k: 5, '.': 2, '@': 7 };
  for (const [char, advance] of Object.entries(advances)) assert.equal(GLYPHS.get(char).advance, advance, char);
});
