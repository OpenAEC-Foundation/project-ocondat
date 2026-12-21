import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { readMaterials } from '../src/ifcx.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(`../../../library/${path}`, import.meta.url)));
const materials = readMaterials(read('nl/materials/materials.ifcx'));
const family = (path) => readFamily(read(`${path}/family.ifcx`));
const wall = family('nl/21-wanden/wand');
const floor = family('nl/23-vloeren/vloer');

test('all INB materials are there, once each, with category and colour', () => {
  assert.equal(materials.size, 110);
  for (const m of materials.values()) {
    assert.ok(m.category, m.id);
    assert.equal(m.colour.length, 3, m.id);
  }
  assert.equal(materials.get('beton-c20-25').grade, 'C20/25');
});

test('wall and floor types keep thickness and a known material', () => {
  assert.deepEqual([wall.types.length, floor.types.length], [36, 35]);
  for (const f of [wall, floor]) {
    for (const t of f.types) {
      assert.ok(materials.has(t.values.material), `${t.id}: ${t.values.material}`);
      const { profiles } = resolve(f, t.path);
      assert.equal(profiles[0].area, 1000 * t.values.d, t.id);
    }
  }
  const brick = wall.types.find((t) => t.aliases.includes('mw_100'));
  assert.deepEqual([brick.name, brick.values.d, brick.values.material], ['metselwerk, 100 mm', 100, 'metselwerk']);
});

test('rectangles, circles and bar diameters come from the template', () => {
  assert.equal(family('shared/profiles/rechthoek').types.length, 44);
  assert.equal(family('shared/profiles/cirkel').types.find((t) => t.name === 'GEN R300').values.d, 300);
  const bars = family('nl/24-wapening/wapeningsstaaf');
  assert.equal(bars.types.length, 13);
  assert.ok(bars.types.some((t) => t.name === 'Ø 12'));
});

test('template content keeps its licence until its contributors agree', () => {
  for (const f of [wall, floor]) assert.deepEqual([f.identity.license, f.identity.licenseStatus], ['LGPL-3.0', 'awaiting-consent']);
});
