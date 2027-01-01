// Cranes, scaffolding, lifts and lorries on a building site, and the nodes they are made with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { FAMILIES as CRANES } from '../import-cranes.mjs';
import { FAMILIES as LIFTS } from '../import-lifts.mjs';
import { FAMILIES as SCAFFOLD } from '../import-scaffold.mjs';
import { block, lattice, on, pose, rods, round } from '../machines.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const ALL = [...CRANES, ...SCAFFOLD, ...LIFTS];
const made = new Map(ALL.map((thing) => { const { path, document } = documentOf(thing); return [thing.id, { thing, path, document, family: readFamily(JSON.parse(document)) }]; }));
const solidsOf = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type ?? family.types[0].id}`, values).solids; };
const extent = (solids, i) => { let [low, high] = [Infinity, -Infinity]; for (const s of solids) for (const p of meshOf(s).points) { low = Math.min(low, p[i]); high = Math.max(high, p[i]); } return [low, high]; };
const near = (a, b, slack, what) => assert.ok(Math.abs(a - b) <= slack, `${what}: ${a} is not ${b}`);

test('the files are what the scripts make', () => {
  assert.equal(made.size, ALL.length);
  for (const { path, document } of made.values()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every component has closed shapes that face outwards', () => {
  for (const [id, { family }] of made) {
    const lorry = family.parameters.some((p) => p.name === 'werk');
    for (const values of [undefined, ...(lorry ? [{ werk: false }] : [])]) {
      for (const solid of resolve(family, family.types[0].path, values).solids) {
        const { points, faces } = meshOf(solid);
        const edges = new Map(); const keys = points.map((p) => p.map((v) => Math.round(v * 1e4)).join());
        for (const t of faces) t.forEach((a, k) => { const [p, q] = [keys[a], keys[t[(k + 1) % 3]]]; if (p !== q) { const [name, n] = p < q ? [`${p}>${q}`, 1] : [`${q}>${p}`, -1]; edges.set(name, (edges.get(name) ?? 0) + n); } });
        assert.ok([...edges.values()].every((n) => n === 0), `${id} ${solid.id} is open`);
        assert.ok(volumeOf({ points, faces }) > 0, `${id} ${solid.id}`);
      }
    }
  }
});

test('a crane folds up for the road, no wider than the lorry with its mirrors', () => {
  for (const { id } of CRANES.filter((c) => c.id.startsWith('telescoopkraan'))) {
    const { family } = made.get(id);
    const { values, solids } = resolve(family, family.types[0].path, { werk: false });
    const [low, high] = extent(solids, 1);
    near(high - low, values.b + 300, 300, `${id} wide`);
    near(extent(solids, 2)[1], values.h, 250, `${id} high`);
    const [out] = [extent(solidsOf(id), 1)];
    assert.ok(out[1] - out[0] > values.bs - 100, id);
  }
});

test('the scaffold builds itself from bays and lifts', () => {
  const { family } = made.get('gevelsteiger');
  const long = family.parameters.find((p) => p.role === 'instance' && p.kind === 'integer' && p.name === 'n');
  assert.ok(long, 'a number of bays');
  const [a, b] = [3, 5].map((n) => extent(solidsOf('gevelsteiger', undefined, { n }), 0));
  const bay = resolve(family, family.types[0].path).values.lv;
  near((b[1] - b[0]) - (a[1] - a[0]), 2 * bay, 1, 'two bays more');
  const [c, d] = [2, 4].map((m) => extent(solidsOf('gevelsteiger', undefined, { m }), 2)[1]);
  near(d - c, 4000, 1, 'two lifts more');
});

// The nodes that these components are made with, on their own.
const drawn = (...nodes) => {
  const thing = SCAFFOLD.find((f) => f.id === 'steigerligger');
  const family = readFamily(JSON.parse(documentOf({ ...thing, colours: {}, nodes: nodes.flat(9).map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { name: 'material', text: 'staal' } : i)) })) }).document));
  return resolve(family, `${family.path}/types/l2070`).solids;
};
const box = (...at) => block('blok', [0, 10], [0, 20], [0, 30], 'zinc', ...at);
test('a pose moves, turns, repeats and leaves out what stands on it', () => {
  const at = (solids) => [0, 1, 2].map((i) => extent(solids, i).map((v) => Math.round(v)));
  assert.deepEqual(at(drawn(pose('plek', { dx: 100, dy: -50, dz: 'l' }), on('plek', box()))), [[100, 110], [-50, -30], [2070, 2100]]);
  const many = drawn(pose('rij', { countX: 3, stepX: 100, countY: 2, stepY: 50 }), on('rij', box()));
  near(many.reduce((sum, solid) => sum + volumeOf(meshOf(solid)), 0), 6 * 6000, 1, 'six blocks'); assert.deepEqual(at(many), [[0, 210], [0, 70], [0, 30]]);
  assert.equal(drawn(pose('weg', { countX: 'if(l > 1, 0, 1)' }), on('weg', box()), round('rest', 'z', [[0, 0], [0, 5], [9, 5], [9, 0]], 'zinc')).length, 1);
  assert.deepEqual(at(drawn(pose('zwenk', { swing: 90 }), on('zwenk', box()))), [[-20, 0], [0, 10], [0, 30]]);
  // One pose in another: first the inner one, then the outer.
  assert.deepEqual(at(drawn(pose('buiten', { dx: 1000 }), pose('binnen', { dy: 7 }, 'buiten'), on('binnen', box()))), [[1000, 1010], [7, 27], [0, 30]]);
});
test('rods and lattices are bars between points', () => {
  const [bar] = drawn(rods('staaf', [[[0, 0, 0], ['l', 0, 0]], [[0, 100, 0], [0, 100, 500]]], 20, 'zinc', 4));
  // Two square bars, 20 mm over their sides.
  near(volumeOf(meshOf(bar)), 400 * (2070 + 500), 1, 'two bars');
  const frame = drawn(lattice('vakwerk', 'square', { length: 4000, bays: 4, b: 1000, h: 800, chord: 60, brace: 30 }, 'zinc'));
  near(extent(frame, 0)[1] - extent(frame, 0)[0], 4000, 35, 'length');
  near(extent(frame, 1)[1] - extent(frame, 1)[0], 1000, 65, 'width');
  near(extent(frame, 2)[1] - extent(frame, 2)[0], 800, 65, 'height');
  assert.equal(frame.find((s) => s.id === 'vakwerk-1').lines.length, 4);
  assert.throws(() => drawn(lattice('vakwerk', 'square', { length: 4000, bays: 0, b: 1000, h: 800, chord: 60, brace: 30 }, 'zinc')), /whole number/);
});
test('slewing by a quarter turn takes the boom from the length to the width', () => {
  const [ahead, aside] = [0, 90].map((s) => solidsOf('telescoopkraan-60t', undefined, { s }));
  near(extent(ahead, 0)[0], extent(aside, 1)[0], 1, 'the boom head');
});
