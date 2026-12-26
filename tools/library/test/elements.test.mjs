import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES, massOf } from '../import-elements.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { bodyOf } from '../src/views.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const family = (id) => { const f = FAMILIES.find((x) => x.id === id); return readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/${f.folder}/${id}/family.ifcx`, import.meta.url), 'utf8'))); };
const near = (a, b, part = 1e-3) => assert.ok(Math.abs(a / b - 1) < part, `${a} is not ${b}`);

test('the drawn sections weigh what the maker states', () => {
  const types = FAMILIES.filter((f) => f.category === 'precast').flatMap((f) => f.types).filter((t) => t.values.G);
  assert.equal(types.length, 191);
  const off = types.filter((t) => Math.abs(t.values.G / massOf(t.shape.regions[0].loops[0]) - 1) > 0.06);
  assert.deepEqual(off.map((t) => t.product.article).sort(), ['AB 50/65x180', 'RD 50/90x155', 'SAS 83x100', 'SAV 99x100', 'ZV 310x240']);
  // Each of these is named in the note of its family.
  for (const t of off) assert.ok(FAMILIES.find((f) => f.types.includes(t)).note.includes(t.product.article));
});

test('a stud wall has the thickness of its layers, and its parts do not overlap', () => {
  const wall = family('metalstudwand');
  assert.equal(wall.types.length, 18);
  for (const type of wall.types) {
    const { d, stijl, voor, achter } = type.values;
    assert.equal(d, stijl + (voor + achter) * 12.5);
    const solids = bodyOf(resolve(wall, type.path), wall, 1000);
    const ys = solids.flatMap((s) => meshOf(s).points.map((p) => p[1]));
    near(Math.max(...ys) - Math.min(...ys), d);
    const boards = solids.filter((s) => s.material === 'gips');
    assert.equal(boards.length, voor + achter);
    near(boards.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0), (voor + achter) * 12.5 * 1200 * 1000);
    assert.ok(solids.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0) <= d * 1200 * 1000 * 1.0001 + 2 * 50 * 0.6 * 1000 * 2);
  }
});

test('a pit holds its bottom and four walls', () => {
  const pit = family('put-beton');
  const type = pit.types.find((t) => t.id === '800x800x1200');
  const { solids } = resolve(pit, type.path);
  // The rebate for the lid and the mortar joints take a little off the plain box.
  near(solids.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0), 800 * 800 * 1200 - 600 * 600 * 1100, 0.02);
});
