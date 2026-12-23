// Parts of building services: ducts, pipes, sanitary ware, cable trays, outlets and luminaires.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SERVICES, build } from '../import-services.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const made = new Map(build().map(({ path, document }) => [path.split('/').at(-1), { path, document, family: readFamily(JSON.parse(document)) }]));
const solidsOf = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type}`, values).solids; };
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const near = (a, b, part = 1e-6) => assert.ok(Math.abs(a / b - 1) < part, `${a} is not ${b}`);

test('the files are what the script makes', () => {
  for (const { path, document } of made.values()) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size has a closed shape that faces outwards, and a preview', () => {
  for (const [id, { family }] of made) {
    assert.ok(family.types.some((t) => t.id === family.identity.preview), id);
    for (const type of family.types) {
      for (const solid of resolve(family, type.path).solids) {
        const { points, faces } = meshOf(solid);
        const edges = new Map();
        const key = (i) => points[i].map((v) => Math.round(v * 1e4)).join();
        const add = (name, n) => edges.set(name, (edges.get(name) ?? 0) + n);
        for (const t of faces) t.forEach((a, k) => { const [p, q] = [key(a), key(t[(k + 1) % 3])]; if (p !== q) { add(`${p}>${q}`, 1); add(`${q}>${p}`, -1); } });
        assert.ok([...edges.values()].every((n) => n === 0), `${id} ${type.id} ${solid.id} is open`);
        assert.ok(volumeOf({ points, faces }) > 0, `${id} ${type.id} ${solid.id}`);
      }
    }
  }
});

test('a round bend ends square to its angle, at the radius of its centre line', () => {
  // 90 degrees: the outside of the bend lies at half the diameter below the axis, its end R + s above it.
  const [z0, z1] = extent(solidsOf('bocht-rond', 'd200'), 2);
  near(z0, -100, 1e-3);
  near(z1, 250);
  const wide = extent(solidsOf('bocht-rond', 'd200', { a: 45 }), 2)[1];
  assert.ok(wide < z1 && wide > 100);
});

test('a rectangular bend has the volume of its four sheets', () => {
  const volume = solidsOf('bocht-rechthoekig', '400x300').reduce((sum, s) => sum + volumeOf(meshOf(s)), 0);
  const ring = (a, b) => (Math.PI / 4) * (b * b - a * a);
  near(volume, 2 * ring(100, 500) + 298 * (ring(100, 101) + ring(499, 500)), 5e-3);
});

test('the walls of a bend stand on the edges of its bottom, and a toilet hangs on the wall', () => {
  for (const [id, inner, outer] of [['bocht-rechthoekig', 'binnenwand', 'buitenwand'], ['bocht-kabelgoot', 'binnenrand', 'buitenrand']]) {
    const solids = solidsOf(id, id === 'bocht-kabelgoot' ? '300x60' : '400x300');
    const [floor, small, large] = ['bodem', inner, outer].map((name) => solids.filter((s) => s.id === name));
    for (const i of [0, 1]) {
      near(extent(floor, i)[1], extent(large, i)[1]);
      near(extent(small, i)[1], 101);
      assert.ok(Math.abs(extent(floor, i)[0]) < 1e-6 && Math.abs(extent(small, i)[0]) < 1e-6);
    }
  }
  for (const s of solidsOf('wandcloset', '355x530')) { const [y0, y1] = extent([s], 1); assert.ok(y0 > -1e-6 && y1 < 530 + 1e-6, s.id); }
});

test('a longer ladder gets more rungs, and a manifold one connection per circuit', () => {
  const rungs = (L) => solidsOf('ladderbaan', '300x100', { L }).filter((s) => s.id.startsWith('sport')).length;
  assert.deepEqual([rungs(1500), rungs(3000)], [5, 10]);
  for (const n of [2, 14]) assert.equal(solidsOf('verdeler-vloerverwarming', `n${n}`).filter((s) => s.id.startsWith('aanvoeren')).length, n);
});

test('outlets stay inside their frame', () => {
  for (const n of [1, 4]) {
    const solids = solidsOf('wandcontactdoos', `n${n}`);
    const [frame, cups] = [solids.filter((s) => s.id === 'afdekraam'), solids.filter((s) => s.id.startsWith('contact'))];
    assert.equal(cups.length, 3 * n);
    assert.ok(extent(cups, 1)[0] > extent(frame, 1)[0] && extent(cups, 1)[1] < extent(frame, 1)[1]);
  }
});

test('every part names its source and what is assumed', () => {
  for (const f of SERVICES) assert.ok(f.note.length > 30 && f.sources[0].consulted, f.id);
});
