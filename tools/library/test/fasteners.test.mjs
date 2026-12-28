// Nuts, bolts, cast-in items and the products of Duco and Storax: closed bodies, codes and one name per material.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { NODE_TYPES, readFamily, resolve } from '../src/engine.mjs';
import { meshOf } from '../src/geometry.mjs';
import { classify } from '../src/classes.mjs';
import { DOUBLES } from '../src/materials.mjs';
import { FAMILIES as FASTENERS } from '../import-fasteners.mjs';
import { FAMILIES as CAST_IN } from '../import-cast-in.mjs';
import { FAMILIES as DUCO } from '../import-duco.mjs';
import { FAMILIES as LOUVRES } from '../import-storax.mjs';
import { FAMILIES as HATCHES } from '../import-storax-building.mjs';
import { FAMILIES as CRANES } from '../import-abus.mjs';

const root = new URL('../../../library/nl/', import.meta.url);
const read = (f) => readFamily(JSON.parse(readFileSync(new URL(`${f.folder}/${f.id}/family.ifcx`, root))));
const width = (points, axis) => Math.max(...points.map((p) => p[axis])) - Math.min(...points.map((p) => p[axis]));

test('a hexagon nut has its width across the flats and rounded corners', () => {
  const family = read(FASTENERS.find((f) => f.id === 'zeskantmoer'));
  const type = family.types.find((t) => /m16/.test(t.id));
  const { solids } = resolve(family, `${family.path}/types/${type.id}`);
  const points = solids.flatMap((s) => meshOf(s).points);
  const spans = [1, 2].map((axis) => width(points, axis)).sort((a, b) => a - b);
  assert.ok(Math.abs(spans[0] - 24) < 0.01, `${spans[0]}`);
  assert.ok(spans[1] > 26 && spans[1] < 24 / Math.cos(Math.PI / 6) + 0.01, `${spans[1]}`);
});

test('the first size of every new component has closed solids', () => {
  for (const f of [...FASTENERS, ...CAST_IN, ...DUCO, ...LOUVRES, ...HATCHES, ...CRANES]) {
    const family = read(f);
    const { solids } = resolve(family, `${family.path}/types/${family.types[0].id}`);
    assert.ok(solids.length > 0, f.id);
    for (const p of f.parameters) assert.ok(Array.isArray(p.names) && p.names.length === 2, `${f.id} ${p.name} has no names in both languages`);
    for (const solid of solids) {
      const { faces } = meshOf(solid);
      const edges = new Set(faces.flatMap(([a, b, c]) => [`${a}-${b}`, `${b}-${c}`, `${c}-${a}`]));
      for (const e of edges) assert.ok(edges.has(e.split('-').reverse().join('-')), `${f.id} ${solid.id} open at ${e}`);
    }
  }
});

test('a component gets the codes of the systems that know it', () => {
  const codes = (id, own = []) => Object.fromEntries(classify(id, own).map((c) => [c.system, c.code]));
  assert.deepEqual(codes('nl-zeskantmoer'), { 'ETIM 10.1': 'EC003863' });
  const floor = codes('nl-kanaalplaatvloer', [{ system: 'NL-SfB 2005', code: '23' }]);
  assert.deepEqual([floor['NL-SfB 2005'], floor.STABU2], ['23.21', '23']);
  // STABU divides by kind of work and NL-SfB by building element: a wall of brick is another number in each.
  const wall = codes('nl-calduran-wand', [{ system: 'NL-SfB 2005', code: '21.11' }]);
  assert.deepEqual([wall['NL-SfB 2005'], wall.STABU2], ['21.11', '22']);
});

test('no component uses a second name for a material', () => {
  for (const folder of readdirSync(root).filter((d) => /^\d\d-|bevestig|instort/.test(d))) for (const id of readdirSync(new URL(`${folder}/`, root))) {
    let text; try { text = readFileSync(new URL(`${folder}/${id}/family.ifcx`, root), 'utf8'); } catch { continue; }
    for (const [, name] of text.matchAll(/"material": ?"([^"]+)"/g)) assert.ok(!DOUBLES.has(name), `${id}: ${name}`);
  }
});

test('a drawn section turns and moves, and a type without that section is refused', () => {
  const family = read(LOUVRES.find((f) => f.id === 'storax-lamellenwand'));
  const type = family.types[0];
  const run = NODE_TYPES['typeProfile@1'].run;
  const [name, loops] = [type.shape.profiles[0].name, type.shape.profiles[0].loops];
  const [[y, z]] = loops[0];
  const [[at]] = run({ name, angle: 90, dy: 10, dz: 5 }, 'n', type).profile;
  assert.ok(Math.abs(at[0] - (10 - z)) < 1e-9 && Math.abs(at[1] - (5 + y)) < 1e-9);
  assert.throws(() => run({ name: 'x' }, 'n', type), /no section "x"/);
});
