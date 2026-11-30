import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createState } from '../js/modules/server-properties/state.js';

const exported = (state) => Object.fromEntries(state.exportEntries());

test('untouched fields follow the version, edited ones stay', () => {
  const state = createState('26.3');
  state.createNew();
  state.set('gamemode', 'creative');
  state.setVersion('1.12.2');
  assert.equal(state.get('gamemode'), '1');
  assert.equal(state.get('white-list'), 'false');
  state.setVersion('26.3');
  assert.equal(state.get('gamemode'), 'creative');
  assert.equal(state.get('white-list'), 'true');
});

test('export contains only supported keys, plus unknown imported ones', () => {
  const state = createState('26.3');
  state.load([['pvp', 'false'], ['my-fork-setting', '7'], ['motd', 'Hi']], 'server.properties');
  const result = exported(state);
  assert.equal(result.motd, 'Hi');
  assert.equal(result['my-fork-setting'], '7');
  assert.ok(!('pvp' in result));
  assert.deepEqual(state.preserved().map((entry) => [entry.key, entry.reason, entry.included]), [
    ['pvp', 'unsupported', false],
    ['my-fork-setting', 'unknown', true],
  ]);
  state.setIncluded('pvp', true);
  state.setIncluded('my-fork-setting', false);
  assert.equal(exported(state).pvp, 'false');
  assert.ok(!('my-fork-setting' in exported(state)));
});

test('a hidden value returns with its field', () => {
  const state = createState('26.3');
  state.load([['pvp', 'false']], 'server.properties');
  state.setVersion('1.20.4');
  assert.equal(state.get('pvp'), 'false');
});

test('tracks unsaved changes and reports issues', () => {
  const state = createState('26.3');
  state.createNew();
  assert.equal(state.dirty, false);
  state.set('view-distance', '99');
  state.set('enable-rcon', 'true');
  assert.equal(state.dirty, true);
  assert.equal(state.issues().get('view-distance').code, 'range');
  assert.equal(state.issues().get('rcon.password').code, 'rconPassword');
  state.createNew();
  assert.equal(state.get('view-distance'), '10');
  assert.equal(state.dirty, false);
});
