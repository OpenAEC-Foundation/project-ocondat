// Brick supports, and the choice of brick, colour and joint in a brick bond.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES } from '../import-masonry.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { bracketsAt } from '../src/facade.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { surfaceOf } from '../site/surface.js';

const text = (id, folder = '21-wanden') => readFileSync(new URL(`../../../library/nl/${folder}/${id}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const load = (id, folder) => readFamily(JSON.parse(text(id, folder)));

test('the brick supports in the library are those of their importer', () => {
  for (const f of FAMILIES) assert.equal(documentOf(f).document, text(f.id), f.id);
});
test('brackets keep the largest spacing and the same distance to both ends', () => {
  assert.deepEqual(bracketsAt(1000, 500, 250), [250, 750]);
  assert.deepEqual(bracketsAt(500, 500, 250), [250]);
  for (const length of [900, 1510, 2990]) {
    const at = bracketsAt(length, 500, 150);
    assert.ok(at.every((x, i) => !i || x - at[i - 1] <= 500.001));
    assert.ok(Math.abs(at[0] - (length - at.at(-1))) < 1e-6);
  }
  assert.throws(() => bracketsAt(100, 500, 150));
});
test('every size of a brick support gives closed solids that reach across the cavity', () => {
  for (const { id } of FAMILIES) {
    const f = load(id);
    for (const type of f.types) {
      const { solids, values } = resolve(f, type.path);
      assert.equal(new Set(solids.map((s) => s.id)).size, solids.length, `${id} ${type.id}: an id occurs twice`);
      for (const s of solids) assert.ok(volumeOf(meshOf(s)) > 0, `${id} ${type.id} ${s.id}`);
      const y = solids.flatMap((s) => meshOf(s).points.map((p) => p[1]));
      assert.ok(Math.min(...y) < -80 && Math.max(...y) > 0, `${id} ${type.id} ${JSON.stringify(values)}`);
    }
  }
});
test('a brick bond takes the chosen brick, colour and joint', () => {
  const f = load('metselverband', 'systemen');
  const type = f.types.find((t) => t.id === 'halfsteens-waal');
  const { solids } = resolve(f, type.path, { steen: 'metselwerk-geel', voeg: 'mortel-antraciet' });
  const used = new Set(solids.map((s) => s.material));
  assert.ok(used.has('metselwerk-geel') && used.has('mortel-antraciet') && !used.has('metselwerk-baksteen'), [...used].join());
  const seen = surfaceOf('metselwerk-geel', { colour: [0.8, 0.7, 0.4], opacity: 1 });
  assert.deepEqual([seen.kind, seen.colour], ['brick', [0.8, 0.7, 0.4]]);
});
