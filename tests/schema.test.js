import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareVersions } from '../js/core/version.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { CATEGORIES, PROPERTIES } from '../js/modules/server-properties/catalog.js';
import { getSchema, normalizeValue, validateValue } from '../js/modules/server-properties/schema.js';
import { VERSIONS } from '../js/modules/server-properties/versions.js';

const find = (version, key) => getSchema(version).find((definition) => definition.key === key);

test('versions are listed in ascending order', () => {
  for (let i = 1; i < VERSIONS.length; i += 1) assert.ok(compareVersions(VERSIONS[i - 1], VERSIONS[i]) < 0, VERSIONS[i]);
});

test('catalog keys are unique and categorised', () => {
  assert.equal(new Set(PROPERTIES.map((property) => property.key)).size, PROPERTIES.length);
  for (const property of PROPERTIES) assert.ok(CATEGORIES.includes(property.category), property.key);
});

test('every default of every version is valid', () => {
  for (const version of VERSIONS) {
    for (const definition of getSchema(version)) {
      assert.equal(validateValue(definition, definition.default), null, `${version} ${definition.key}`);
    }
  }
});

test('every property and option is translated', () => {
  for (const dictionary of [de, en]) {
    for (const { key } of PROPERTIES) assert.ok(dictionary.fields[key]?.label && dictionary.fields[key]?.help, key);
    for (const version of VERSIONS) {
      for (const definition of getSchema(version).filter((d) => d.type === 'enum')) {
        const labels = dictionary.options[definition.key];
        assert.ok(labels, definition.key);
        if (definition.key === 'text-filtering-version') continue;
        for (const option of definition.options) assert.ok(labels[option.id], `${definition.key}.${option.id}`);
      }
    }
  }
});

test('both languages have the same structure', () => {
  const paths = (node, prefix = '') => Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? paths(value, `${prefix}${key}/`) : [`${prefix}${key}`]);
  assert.deepEqual(paths(de).sort(), paths(en).sort());
});

test('keys appear and disappear at the right releases', () => {
  const has = (version, key) => Boolean(find(version, key));
  assert.deepEqual([has('1.8', 'broadcast-rcon-to-ops'), has('1.8.1', 'broadcast-rcon-to-ops')], [false, true]);
  assert.deepEqual([has('1.8.9', 'resource-pack-sha1'), has('1.9', 'resource-pack-sha1')], [false, true]);
  assert.deepEqual([has('1.17.1', 'simulation-distance'), has('1.18', 'simulation-distance')], [false, true]);
  assert.deepEqual([has('1.19.2', 'previews-chat'), has('1.19.3', 'previews-chat')], [true, false]);
  assert.deepEqual([has('1.21.8', 'pvp'), has('1.21.9', 'pvp')], [true, false]);
  assert.deepEqual([has('26.1.2', 'chat-spam-threshold-seconds'), has('26.2', 'chat-spam-threshold-seconds')], [false, true]);
});

test('defaults follow the version', () => {
  assert.equal(find('1.13.2', 'gamemode').default, '0');
  assert.equal(find('1.14', 'gamemode').default, 'survival');
  assert.equal(find('26.2', 'white-list').default, 'false');
  assert.equal(find('26.3', 'white-list').default, 'true');
  assert.equal(find('1.19', 'enforce-secure-profile').default, 'false');
  assert.equal(find('1.19.1', 'enforce-secure-profile').default, 'true');
  assert.equal(find('1.18.1', 'level-type').default, 'default');
  assert.equal(find('1.19', 'level-type').default, 'minecraft:normal');
});

test('enum values are translated between version spellings', () => {
  assert.equal(normalizeValue(find('1.12.2', 'gamemode'), 'creative'), '1');
  assert.equal(normalizeValue(find('1.20', 'gamemode'), '1'), 'creative');
  assert.equal(normalizeValue(find('1.12.2', 'level-type'), 'minecraft:large_biomes'), 'LARGEBIOMES');
  assert.equal(normalizeValue(find('26.3', 'level-type'), 'FLAT'), 'minecraft:flat');
  assert.equal(normalizeValue(find('1.7.10', 'gamemode'), 'spectator'), 'spectator');
  assert.equal(normalizeValue(find('26.3', 'difficulty'), 'nonsense'), 'nonsense');
});

test('validation covers types, bounds and 64 bit numbers', () => {
  const tick = find('26.3', 'max-tick-time');
  assert.equal(validateValue(tick, '9223372036854775807'), null);
  assert.equal(validateValue(tick, '9223372036854775808').code, 'range');
  assert.equal(validateValue(tick, '1.5').code, 'int');
  assert.equal(validateValue(tick, '').code, 'int');
  assert.equal(validateValue(find('26.3', 'view-distance'), '2').code, 'range');
  assert.equal(validateValue(find('26.3', 'pvp') ?? find('1.20', 'pvp'), 'yes').code, 'bool');
  assert.equal(validateValue(find('26.3', 'level-type'), 'mypack:sky').level, 'warning');
  assert.equal(validateValue(find('26.3', 'resource-pack-sha1'), 'abc').code, 'sha1');
});
