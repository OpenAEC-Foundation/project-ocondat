// Steel sheets and sandwich panels: the sections against the stated weights, and the last loose parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NODE_TYPES, readFamily, resolve } from '../src/engine.mjs';
import { meshOf, solidVolume, volumeOf } from '../src/geometry.mjs';
import { FAMILIES } from '../import-steel-sheets.mjs';
import { FAMILIES as REST } from '../import-remainder.mjs';

const read = (f) => readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/${f.folder}/${f.id}/family.ifcx`, import.meta.url))));
const area = (loop) => Math.abs(loop.reduce((sum, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return sum + x * v - u * y; }, 0)) / 2;

test('every sheet has the steel that belongs to its stated weight', () => {
  for (const family of FAMILIES.map(read)) for (const type of family.types) {
    if (!type.shape.sheet) continue;
    const { values } = resolve(family, type.path);
    const [line] = NODE_TYPES['sheet@1'].run({ t: 1 }, 'sheet', type).profile;
    const mass = (area(line) / values.bw) * 7.85;
    assert.ok(Math.abs(mass / values.g1 - 1) < 0.09, `${type.id}: ${mass.toFixed(2)} instead of ${values.g1}`);
  }
});

test('a panel has two sheets round its core, and a core that is too thin is refused', () => {
  for (const id of ['sandwichpaneel-gevel', 'sandwichpaneel-dak']) {
    const family = read(FAMILIES.find((f) => f.id === id));
    for (const type of family.types) {
      const { solids } = resolve(family, type.path);
      assert.equal(solids.length, 6, type.id);
      assert.ok(solids.every((s) => solidVolume(s) > 0), type.id);
    }
    assert.throws(() => NODE_TYPES['panel@1'].run({ d: 5, outer: 3, inner: 3 }, 'panel', family.types[0]));
  }
});

test('the loose parts are solid bodies, and a mitred duct bend is hollow', () => {
  for (const family of REST.map(read)) for (const type of family.types) for (const solid of resolve(family, type.path).solids) assert.ok(solidVolume(solid) > 0, `${family.id} ${type.id} ${solid.id}`);
  const bend = read(REST.find((f) => f.id === 'bocht-ovaal'));
  const { solids: [solid], values } = resolve(bend, bend.types[0].path);
  const wall = Math.PI * (values.h - values.t) + 2 * (values.b - values.h);
  assert.ok(volumeOf(meshOf(solid)) < wall * values.t * 2 * values.L);
});
