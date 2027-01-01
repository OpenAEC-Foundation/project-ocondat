// The retaining walls of Bosch Beton: the sections against the stated weights, and the corner elements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NODE_TYPES, readFamily, resolve } from '../src/engine.mjs';
import { meshOf, solidVolume, volumeOf } from '../src/geometry.mjs';
import { FAMILIES } from '../import-bosch.mjs';

const read = (f) => readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/${f.folder}/${f.id}/family.ifcx`, import.meta.url))));

test('every section has the volume that belongs to the weight on its sheet', () => {
  for (const family of FAMILIES.map(read)) for (const type of family.types) {
    const { solids, values } = resolve(family, type.path);
    const density = (values.massa * 1e9) / solids.reduce((sum, s) => sum + solidVolume(s), 0);
    assert.ok(density > 2290 && density < 2460, `${type.id}: ${density.toFixed(0)} kg/m³`);
  }
});

test('a corner element is one closed body, with its heel round the outside', () => {
  const outline = [[-200, 0], [400, 0], [400, 100], [100, 100], [100, 1000], [0, 1000], [0, 100], [-200, 100]].map((p) => [...p, 0]);
  const { solids: [corner] } = NODE_TYPES['corner@1'].run({ profile: [outline], length: 1995, material: 'x' }, 'corner');
  // Each strip of the section, times its length round the corner on both legs.
  const expected = 600 * 100 * 2 * (1995 - 100) + 100 * 900 * 2 * (1995 - 50);
  assert.ok(Math.abs(volumeOf(meshOf(corner)) - expected) < 1);
  assert.throws(() => NODE_TYPES['corner@1'].run({ profile: [outline], length: 300, material: 'x' }, 'corner'), /too short/);
});
