import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeBytes, parseProperties, serializeProperties } from '../js/modules/server-properties/format.js';

const parse = (text) => Object.fromEntries(parseProperties(text));

test('parses separators, comments and blank lines', () => {
  assert.deepEqual(parse('# comment\n! other\n\n a=1\nb: 2\nc 3\nd\ne = x=y \n'), { a: '1', b: '2', c: '3', d: '', e: 'x=y ' });
});

test('decodes escapes the way the server writes them', () => {
  assert.deepEqual(parse('motd=\\u00A7aHi\\nthere\nlevel-type=minecraft\\:flat\nlevel-name=C\\:\\\\worlds'), {
    motd: '§aHi\nthere',
    'level-type': 'minecraft:flat',
    'level-name': 'C:\\worlds',
  });
});

test('joins continued lines, handles CRLF and a byte order mark', () => {
  assert.deepEqual(parse('\uFEFFmotd=one \\\r\n    two\r\nnext=a\\\\\r\nlast=b'), { motd: 'one two', next: 'a\\', last: 'b' });
});

test('the later duplicate wins', () => {
  assert.deepEqual(parse('a=1\na=2'), { a: '2' });
});

test('falls back to ISO-8859-1 for bytes that are not UTF-8', () => {
  assert.equal(decodeBytes(new Uint8Array([0x6d, 0x3d, 0xa7, 0x80])), 'm=§\u0080');
  assert.equal(decodeBytes(new TextEncoder().encode('m=§♥')), 'm=§♥');
});

test('writes ASCII only output with a header', () => {
  const output = serializeProperties([['motd', '§a ♥\nline'], ['level-type', 'minecraft:normal']]);
  assert.match(output, /^#Minecraft server properties\n#.+\n/);
  assert.match(output, /^motd=\\u00A7a \\u2665\\nline$/m);
  assert.match(output, /^level-type=minecraft\\:normal$/m);
  assert.ok(/^[\x20-\x7e\n]*$/.test(output));
});

test('round trips awkward keys and values', () => {
  const entries = [
    ['a b:c=d#', ' leading and trailing '],
    ['path', 'C:\\x\\'],
    ['emoji', '😀 ü \t\f\r\n'],
    ['__proto__', '#!'],
    ['empty', ''],
  ];
  assert.deepEqual([...parseProperties(serializeProperties(entries))], entries);
});
