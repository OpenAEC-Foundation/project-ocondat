// Components out of the other 3BM libraries: piles, pads, concrete members, stairs, railings, fasteners and trims.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { FAMILIES, build } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { drawingOf } from '../src/views.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const family = (id) => { const f = FAMILIES.find((x) => x.id === id); return readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/${f.folder}/${id}/family.ifcx`, import.meta.url), 'utf8'))); };
const solidsOf = (id, type, values) => { const f = family(id); return resolve(f, `${f.path}/types/${type}`, values).solids; };
const volume = (solids) => solids.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0);
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const near = (a, b, part = 1e-6) => assert.ok(Math.abs(a / b - 1) < part, `${a} is not ${b}`);

test('the files are what the script makes', () => {
  for (const { path, document } of build()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every mesh is closed and faces outwards', () => {
  for (const { id } of FAMILIES) {
    const f = family(id);
    assert.ok(f.types.some((t) => t.id === f.identity.preview), id);
    for (const type of f.types) {
      for (const solid of resolve(f, type.path).solids) {
        const { points, faces } = meshOf(solid);
        const edges = new Map();
        const key = (i) => points[i].map((v) => Math.round(v * 1e4)).join();
        for (const t of faces) t.forEach((a, k) => { const [p, q] = [key(a), key(t[(k + 1) % 3])]; if (p !== q) { edges.set(`${p}>${q}`, (edges.get(`${p}>${q}`) ?? 0) + 1); edges.set(`${q}>${p}`, (edges.get(`${q}>${p}`) ?? 0) - 1); } });
        assert.ok([...edges.values()].every((n) => n === 0), `${id} ${type.id} ${solid.id} is open`);
        assert.ok(volumeOf({ points, faces }) > 0, `${id} ${type.id} ${solid.id}`);
      }
    }
  }
});

test('a tapered pad has the volume of a cut-off pyramid', () => {
  // It stands on a plinth of 40 mm with straight sides, and its upper edge is eased a little.
  const concrete = solidsOf('poer-trapezium', '500-250-650').filter((s) => s.material === 'beton');
  const wanted = 500 ** 2 * 40 + (610 / 3) * (500 ** 2 + 250 ** 2 + 500 * 250);
  assert.ok(Math.abs(volume(concrete) / wanted - 1) < 0.02, `${volume(concrete)} is not ${wanted}`);
});

test('a flight climbs its risers, and its top is level with the landing', () => {
  const flight = solidsOf('betontrap', '9x166-7x240');
  near(extent(flight, 2)[1], 9 * 166.7);
  assert.equal(extent(flight, 2)[0], 0);
  near(extent(flight, 1)[1], 9 * 240 + 100);
  near(extent(flight, 0)[1], 1200);
  // A slab too thin for the nib cannot be made.
  assert.throws(() => solidsOf('betontrap', '9x166-7x240', { t: 80 }), /too thin/);
});

test('the bars of a railing stay within their largest distance, at any length', () => {
  for (const L of [300, 777, 1500, 2999]) {
    const bars = solidsOf('balustrade-spijlen', 'h1000', { L }).filter((s) => s.id.startsWith('spijl'));
    const x = bars.map((s) => (extent([s], 0)[0] + extent([s], 0)[1]) / 2);
    const steps = [10, ...x, L - 10].slice(1).map((v, i, all) => v - (i ? all[i - 1] : 10));
    assert.ok(steps.every((s) => s <= 100 + 1e-6 && Math.abs(s - steps[0]) < 1e-6), `${L}: ${steps}`);
  }
});

test('a part that is seen is drawn from the front with its plan below it', () => {
  const lines = drawingOf(solidsOf('poer-trapezium', '500-250-650'));
  const front = lines.filter((l) => l.view === 'front').flatMap((l) => l.outline.map((p) => p[1]));
  const plan = lines.filter((l) => !l.view).flatMap((l) => l.outline.map((p) => p[1]));
  assert.ok(front.length && plan.length);
  // The pad of 650 mm with the anchor and the levelling plate on it.
  near(Math.max(...front) - Math.min(...front), 746);
  assert.ok(Math.max(...plan) < Math.min(...front));
});

test('the sides and flanges of a joist hanger stand on its bottom plate', () => {
  const solids = solidsOf('balkschoen', '96x196');
  assert.deepEqual(extent(solids, 2), [-4, 196]);
  assert.deepEqual(extent(solids, 1), [0, 98]);
  for (const side of solids.filter((s) => s.id.startsWith('zijde'))) assert.deepEqual(extent([side], 2), [0, 196]);
});

test('every note and source of these components is there in English', () => {
  const english = readFileSync(new URL('../site/en.js', import.meta.url), 'utf8');
  for (const f of FAMILIES) for (const text of [f.note, ...f.sources.map((s) => s.use), ...f.classification.map((c) => c.reason).filter(Boolean)]) assert.ok(english.includes(`'${text}':`), text);
});
