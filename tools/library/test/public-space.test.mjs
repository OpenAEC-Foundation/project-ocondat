// The landscape, the sewers and the street: what stands and lies in public space.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { documentOf } from '../import-library-parts.mjs';
import { FAMILIES as LANDSCAPE } from '../import-landscape.mjs';
import { FAMILIES as LIGHTING } from '../import-lighting.mjs';
import { FAMILIES as SEWER } from '../import-sewer.mjs';
import { FAMILIES as STREET } from '../import-street.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, solidVolume } from '../src/geometry.mjs';
import { kindOf } from '../src/classes.mjs';

const ALL = [...LANDSCAPE, ...SEWER, ...STREET, ...LIGHTING];
const shape = (id, type, values) => {
  const family = readFamily(JSON.parse(documentOf(ALL.find((f) => f.id === id)).document));
  return resolve(family, (family.types.find((t) => t.path.endsWith(`/${type}`)) ?? family.types[0]).path, values).solids;
};
const box = (solids) => {
  const points = solids.flatMap((s) => meshOf(s).points);
  return [0, 1, 2].map((i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]);
};

test('every part names its source and the day it was read', () => {
  for (const f of ALL) for (const s of f.sources) assert.match(s.consulted, /^\d{4}-\d\d-\d\d$/, f.id);
});

test('a tree is as high as its type says and another variant is another tree', () => {
  const tree = LANDSCAPE.find((f) => f.id === 'boom-zomereik');
  const { h } = tree.types[0].values;
  const [, , z] = box(shape(tree.id, tree.types[0].id));
  assert.ok(Math.abs(z[1] - h) < 0.12 * h, `${z[1]} against ${h}`);
  assert.deepEqual(box(shape(tree.id)), box(shape(tree.id)));
  assert.notDeepEqual(box(shape(tree.id)), box(shape(tree.id, undefined, { nr: 2 })));
});

test('a radius kerb fills its part of the circle', () => {
  const [kerb] = shape('struyk-bochtband', 'r5');
  // 32 kerbs fill the circle; the section is 300 wide below and 280 at the top.
  const straight = (300 * 120 + 290 * 120) * ((2 * Math.PI) / 32) * 4850;
  assert.ok(Math.abs(solidVolume(kerb) / straight - 1) < 0.02);
});

test('the kerbs weigh what the maker states', () => {
  const kerbs = STREET.find((f) => f.id === 'struyk-band');
  for (const t of kerbs.types) {
    const volume = shape('struyk-band', t.id).reduce((sum, s) => sum + solidVolume(s), 0);
    assert.ok(Math.abs((volume * 2.35e-6) / t.values.m - 1) < 0.08, `${t.id}: ${volume * 2.35e-6} against ${t.values.m}`);
  }
});

test('a signal head has as many lamps as its type says', () => {
  for (const [type, lamps] of [['cilane-1x300', 1], ['cilane-2x200', 2], ['cilane-3x300', 3]]) {
    assert.equal(shape('swarco-verkeerslantaarn', type).filter((s) => /^(rood|geel|groen)-/.test(s.id)).length, lamps);
  }
});

test('the white bands of a traffic light post stand from 600 mm up', () => {
  const [, , z] = box(shape('verkeerslichtmast').filter((s) => s.id.startsWith('band-')));
  assert.deepEqual(z.map(Math.round), [600, 1950]);
});

test('street parts of other sets are shown under the street', () => {
  assert.equal(kindOf('lichtmast', 'electrical'), 'traffic');
  assert.equal(kindOf('fietsenrek', 'site'), 'street');
  assert.equal(kindOf('bank', 'furniture'), 'furniture');
});

test('the overview does not fetch every component at once', () => {
  const app = readFileSync(new URL('../site/app.js', import.meta.url), 'utf8');
  const overview = app.slice(app.indexOf('async function overview('), app.indexOf('function explain('));
  assert.ok(overview.length > 1000);
  assert.doesNotMatch(overview, /Promise\.all\(families/);
  assert.equal(overview.match(/loadFamily\(/g).length, 1, 'only the picture of a tile fetches its component');
});

test('a street luminaire has the length, width and height that its maker states', () => {
  for (const id of ['clearway', 'iridium', 'lumistreet', 'digistreet', 'aluroad']) {
    const luminaire = LIGHTING.find((f) => f.id === `signify-${id}`);
    for (const t of luminaire.types) {
      const [x, y, z] = box(shape(luminaire.id, t.id)).map(([a, b]) => b - a);
      for (const [made, stated] of [[x, t.values.l], [y, t.values.b], [z, t.values.h]]) assert.ok(Math.abs(made - stated) < 1, `${id} ${t.id}: ${made} against ${stated}`);
    }
  }
});
