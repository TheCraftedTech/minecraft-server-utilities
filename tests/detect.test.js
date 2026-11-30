import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectVersion } from '../js/modules/server-properties/detect.js';
import { getSchema } from '../js/modules/server-properties/schema.js';
import { VERSIONS } from '../js/modules/server-properties/versions.js';

/** A file as the server of `version` would generate it. */
const generated = (version) => new Map(getSchema(version).map((definition) => [definition.key, definition.default]));
const shape = (version) => JSON.stringify([...generated(version)]);

test('recognises the generated file of every release', () => {
  for (const version of VERSIONS) {
    const result = detectVersion(generated(version), VERSIONS[0]);
    const keys = (v) => [...generated(v).keys()].join();
    assert.equal(keys(result.version), keys(version), `${version} detected as ${result.version}`);
  }
});

test('keeps the preferred version when it fits equally well', () => {
  assert.equal(shape('1.21.9'), shape('1.21.10'));
  assert.equal(detectVersion(generated('1.21.10'), '1.21.9').version, '1.21.9');
  const result = detectVersion(generated('1.21.10'), '26.3');
  assert.deepEqual([result.version, result.oldest, result.newest], ['1.21.10', '1.21.9', '1.21.10']);
});

test('tolerates obsolete keys left over after an upgrade', () => {
  const upgraded = new Map([...generated('26.3'), ['pvp', 'true'], ['allow-nether', 'true'], ['spawn-npcs', 'true'], ['spawn-monsters', 'true']]);
  assert.equal(detectVersion(upgraded, '1.12.2').version, '26.3');
});

test('ignores unknown keys', () => {
  const file = new Map([...generated('1.16.5'), ['some-fork-option', 'x']]);
  assert.equal(detectVersion(file, '26.3').version, '1.16.5');
});

test('a sparse file only changes the version if something does not fit', () => {
  assert.equal(detectVersion(new Map([['motd', 'Hi']]), '1.20.4').version, '1.20.4');
  const legacy = detectVersion(new Map([['motd', 'Hi'], ['gamemode', '1'], ['pvp', 'false']]), '26.3');
  assert.equal(legacy.complete, false);
  assert.equal(legacy.version, '1.13.2');
});
