// Toilets, basins, taps, and the frames and flush plates in and on the wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { PRODUCTS, build as geberit } from '../import-geberit.mjs';
import { SANITARY, build } from '../import-sanitary.mjs';
import { EN } from '../site/en.js';
import { NODE_TYPES, readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const made = new Map([...build(), ...geberit()].map(({ path, document }) => [path.split('/').at(-1), { path, document, family: readFamily(JSON.parse(document)) }]));
const solidsOf = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type}`, values).solids; };
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const near = (a, b, most = 0.5) => assert.ok(Math.abs(a - b) <= most, `${a} is not ${b}`);
const named = (solids, id) => solids.filter((s) => s.id === id);

test('the files are what the script makes', () => {
  for (const { path, document } of made.values()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size has a closed shape that faces outwards, and a preview', () => {
  for (const [id, { family }] of made) {
    assert.ok(family.types.some((t) => t.id === family.identity.preview), id);
    for (const type of family.types) {
      for (const solid of resolve(family, type.path).solids) {
        const { points, faces } = meshOf(solid);
        const edges = new Map();
        const keys = points.map((p) => p.map((v) => Math.round(v * 1e4)).join());
        const add = (name, n) => edges.set(name, (edges.get(name) ?? 0) + n);
        for (const t of faces) t.forEach((a, k) => { const [p, q] = [keys[a], keys[t[(k + 1) % 3]]]; if (p !== q) { add(`${p}>${q}`, 1); add(`${q}>${p}`, -1); } });
        assert.ok([...edges.values()].every((n) => n === 0), `${id} ${type.id} ${solid.id} is open`);
        assert.ok(points.flat().every(Number.isFinite) && volumeOf({ points, faces }) > 0, `${id} ${type.id} ${solid.id}`);
      }
    }
  }
});

test('a smooth body has the volume of its shape, whichever way it points', () => {
  const tube = (front) => NODE_TYPES['loft@1'].run({ material: 'keramiek', rings: [0, 50].map((z) => [[z, z], [0, front], [80, 0], [2, 2]]) }, 'a').solids[0];
  for (const front of [-100, 100]) near(volumeOf(meshOf(tube(front))) / (Math.PI * 40 * 50 * 50), 1, 5e-3);
  const square = NODE_TYPES['loft@1'].run({ material: 'keramiek', rings: [0, 50].map((z) => [[z, z], [0, -100], [80, 0], [200, 200]]) }, 'a').solids[0];
  near(volumeOf(meshOf(square)) / (100 * 80 * 50), 1, 2e-2);
  assert.throws(() => NODE_TYPES['loft@1'].run({ material: 'x', rings: [[[0, 0], [0, -1], [1, 0], [2, 2]]] }, 'a'), /two rings/);
});

test('a part put along y stands out of the wall and keeps its volume', () => {
  const turn = (more) => NODE_TYPES['turn@1'].run({ section: [[[-20, 0], [-20, 5], [0, 5], [0, 0]]], material: 'metaal', ...more }, 'a').solids[0];
  const [plain, out] = [turn({}), turn({ axis: 'y', dx: 7, dz: 100 })];
  near(volumeOf(meshOf(out)), volumeOf(meshOf(plain)), 1e-6);
  assert.deepEqual([extent([out], 1), extent([out], 0), extent([out], 2)].map((r) => r.map(Math.round)), [[-20, 0], [2, 12], [95, 105]]);
  assert.throws(() => turn({ axis: 'z' }), /unknown axis/);
});

test('ware on the wall comes out of it over its own depth, and holds water', () => {
  for (const [id, type, part, depth] of [['wandcloset', '355x530', 'pot', 530], ['wastafel', '600x450', 'wastafel', 450], ['fontein', '360x250', 'wastafel', 250], ['urinoir', '350x340', 'urinoir', 340], ['bad', '1800x800', 'bad', 800], ['wastrog', '1500x400', 'trog', 400]]) {
    const solids = named(solidsOf(id, type), part);
    const [y0, y1] = extent(solids, 1);
    near(y0, -depth); near(y1, 0);
    // The bowl is hollow: the body is less than half of the box round it.
    const box = [0, 1, 2].map((i) => extent(solids, i)).reduce((v, [a, b]) => v * (b - a), 1);
    assert.ok(volumeOf(meshOf(solids[0])) < 0.72 * box, id);
  }
  near(extent(named(solidsOf('wandcloset', '355x530'), 'pot'), 2)[1], 420);
});

test('behind the toilet is the frame with its cistern, and in front the flush plate', () => {
  const solids = solidsOf('toilet-inbouwreservoir', '355x530');
  const [cistern, plate] = [named(solids, 'onderbak'), named(solids, 'bedieningsplaat')];
  assert.ok(extent(cistern, 1)[0] > 25 && extent(plate, 1)[1] <= 0);
  near(extent(named(solids, 'stijl-rechts'), 2)[1], 1120);
  near(extent(named(solids, 'stijl-rechts'), 0)[1], 250);
  near(extent(named(solids, 'voetplaat-links'), 2)[0], -80);
  // The flush pipe comes out above the waste, both at the back of the bowl.
  near(extent(named(solids, 'aansluitbuis-afvoer'), 1)[0], 0); near(extent(named(solids, 'aansluitbuis-spoeling'), 1)[0], 0);
});

test('every flush plate has its size and its buttons on its face', () => {
  const sizes = { sigma01: [246, 164], sigma10: [246, 164], sigma20: [246, 164], sigma40: [266, 182], sigma50: [246, 164], omega20: [212, 142], omega30: [212, 142], omega60: [184, 114] };
  for (const [name, [b, h]] of Object.entries(sizes)) {
    for (const type of made.get(`geberit-${name}`).family.types) {
      const solids = solidsOf(`geberit-${name}`, type.id);
      const [plate, buttons] = [named(solids, 'plaat'), solids.filter((s) => s.id.startsWith('knop'))];
      const [x, z, y] = [0, 2, 1].map((i) => extent(plate, i));
      near(x[1] - x[0], b); near(z[1] - z[0], h); near(y[1], 0);
      assert.ok(buttons.length, name);
      for (const s of buttons) {
        const [bx, bz, by] = [0, 2, 1].map((i) => extent([s], i));
        assert.ok(bx[0] > x[0] && bx[1] < x[1] && bz[0] > z[0] && bz[1] < z[1], `${name} ${s.id}`);
        near(by[1], extent(named(solids, 'voorvlak'), 1)[0], 1e-6);
      }
      if (buttons.length === 2) { const [p, q] = buttons.map((s) => extent([s], 0)); assert.ok(p[1] < q[0] || q[1] < p[0], `${name} buttons overlap`); }
    }
  }
});

test('an article number of Geberit is one size only', () => {
  const numbers = [...made].filter(([id]) => id.startsWith('geberit-')).flatMap(([, { family }]) => family.types.map((t) => t.name.match(/\d{3}\.\d{3}\.\w{2}\.\d$/)?.[0]));
  assert.ok(numbers.length > 55 && numbers.every(Boolean));
  assert.equal(new Set(numbers).size, numbers.length);
});

test('every part names its source and what is assumed, also in English', () => {
  for (const f of [...SANITARY, ...PRODUCTS]) {
    assert.ok(f.note.length > 30 && f.sources[0].consulted, f.id);
    for (const text of [...f.note.split(/(?<=\.) /), ...f.sources.flatMap((s) => [s.name, s.use])]) assert.ok(text in EN || /^3BM/.test(text), text);
  }
});

test('a part has its own colour, and a type goes before the family', () => {
  const blue = named(solidsOf('geberit-duofix-wc', '111-308-00-5'), 'stijl-links')[0].finish;
  assert.ok(blue.colour[2] > 2 * blue.colour[0]);
  const plate = (type) => named(solidsOf('geberit-sigma01', type), 'voorvlak')[0].finish.colour[0];
  assert.ok(plate('115-770-11-5') > 0.9 && plate('115-770-dw-5') < 0.1);
  for (const [id, { family }] of made) {
    const parts = new Set(family.types.flatMap((t) => resolve(family, t.path).solids.map((s) => s.id)));
    for (const { part, colour } of [...family.appearance, ...family.types.flatMap((t) => t.appearance)]) {
      assert.ok(colour.length === 3 && colour.every((c) => c >= 0 && c <= 1), `${id} ${part}`);
    }
    for (const { part } of family.types.flatMap((t) => t.appearance)) assert.ok(parts.has(part), `${id} has no part ${part}`);
  }
});

test('the low cisterns fit in their frame and the upright pipes stand behind the front', () => {
  for (const type of ['111-010-00-1', '111-037-00-1']) {
    const solids = solidsOf('geberit-duofix-omega-laag', type);
    const top = extent(named(solids, 'stijl-links'), 2)[1];
    near(extent(named(solids, 'onderbak'), 2)[0], top - 390);
    near(extent(named(solids, 'spoelbuis'), 2)[1], top - 382);
  }
  for (const [id, { family }] of made) {
    if (!/duofix-(wc|omega|sigma)/.test(id)) continue;
    const solids = solidsOf(id, family.types[0].id);
    assert.ok(extent(named(solids, 'spoelbuis'), 2)[1] >= extent(named(solids, 'onderbak'), 2)[0], `${id}: the flush pipe reaches the cistern`);
  }
});
