import assert from 'node:assert/strict';
import { test } from 'node:test';
import { motdFormats } from '../js/modules/motd-generator/formats.js';
import { parseProperties } from '../js/modules/server-properties/format.js';

const motd = '§a§lHi: A&B §x\n§7second';

test('offers the MOTD in all three spellings', () => {
  assert.deepEqual(motdFormats(motd), {
    properties: 'motd=\\u00A7a\\u00A7lHi\\: A&B \\u00A7x\\n\\u00A77second',
    section: '§a§lHi: A&B §x\\n§7second',
    // only real codes become &, other text stays as it is
    ampersand: '&a&lHi: A&B §x\\n&7second',
  });
});

test('the properties line reads back as the same MOTD', () => {
  assert.equal(parseProperties(motdFormats(motd).properties).get('motd'), motd);
});
