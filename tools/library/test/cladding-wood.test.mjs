// Zinc roofs, timber cladding and the timber of a merchant, and the node that repeats a section.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { FAMILIES as CLADDING } from '../import-cladding.mjs';
import { FAMILIES as WOOD } from '../import-wood.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const ALL = [...CLADDING, ...WOOD];
const made = new Map(ALL.map((thing) => { const { path, document } = documentOf(thing); return [thing.id, { thing, path, document, family: readFamily(JSON.parse(document)) }]; }));
const shapes = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type ?? family.types[0].id}`, values); };
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const named = (made, id) => made.solids.filter((s) => s.id.replace(/-\d+$/, '') === id);
const inside = ([x, y], ring) => ring.reduce((yes, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !yes : yes; }, false);

test('the files are what the scripts make', () => {
  assert.equal(made.size, ALL.length);
  for (const { path, document } of made.values()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every type has closed shapes that face outwards', () => {
  for (const [id, { family }] of made) for (const type of family.types) {
    const { solids, profiles } = resolve(family, type.path);
    assert.ok(solids.length > 0 && (profiles.length > 0 || solids.some((s) => s.views)), `${id} ${type.id}`);
    for (const solid of solids) {
      const { points, faces } = meshOf(solid);
      const edges = new Map(); const keys = points.map((p) => p.map((v) => Math.round(v * 1e4)).join());
      for (const t of faces) t.forEach((a, k) => { const [p, q] = [keys[a], keys[t[(k + 1) % 3]]]; if (p !== q) { const [name, n] = p < q ? [`${p}>${q}`, 1] : [`${q}>${p}`, -1]; edges.set(name, (edges.get(name) ?? 0) + n); } });
      assert.ok([...edges.values()].every((n) => n === 0), `${id} ${type.id} ${solid.id} is open`);
      assert.ok(volumeOf({ points, faces }) > 0, `${id} ${type.id} ${solid.id}`);
    }
  }
});

test('the row node repeats one section and leaves it out at zero', () => {
  const [some, more] = [2, 5].map((n) => shapes('zweeds-rabat', undefined, { n }));
  assert.equal(more.solids.length - some.solids.length, 3 * ((some.solids.length - shapes('zweeds-rabat', undefined, { n: 1 }).solids.length)));
  assert.ok(shapes('felsplaat-zink').profiles.length > shapes('felsplaat-zink', undefined, { beschot: false }).profiles.length);
});

test('zinc strips lie at the working width, and grow with it', () => {
  for (const [n, bw] of [[1, 300], [4, 430], [3, 530]]) {
    const [low, high] = extent(shapes('felsplaat-zink', undefined, { n, bw, beschot: false, mat: false }).solids, 1);
    assert.ok(Math.abs(high - low - n * bw) < 10, `${n} x ${bw}: ${high - low}`);
  }
  const [narrow, wide] = [500, 700].map((bd) => extent(shapes('roevenbekleding-zink', undefined, { n: 2, bd }).solids, 1));
  assert.ok(Math.abs((wide[1] - wide[0]) - (narrow[1] - narrow[0]) - 400) < 1e-6);
});

test('no two parts of the zinc roofs and the cladding run through each other', () => {
  for (const { id } of CLADDING) {
    const { profiles } = shapes(id);
    const rings = profiles.map((p) => ({ id: p.id, ring: (p.loops ?? p.outline?.loops ?? [p.points])[0].map((q) => (Array.isArray(q) ? q : [q.x, q.y])) }));
    for (const a of rings) for (const b of rings) if (a !== b) {
      const middle = a.ring.map((p, i) => { const q = a.ring[(i + 1) % a.ring.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
      for (const p of [...a.ring, ...middle]) {
        const around = [[0.02, 0.013], [-0.02, 0.013], [0.013, -0.02], [-0.013, -0.02]].map(([x, y]) => [p[0] + x, p[1] + y]);
        assert.ok(!around.every((q) => inside(q, b.ring)), `${id}: ${a.id} is inside ${b.id} at ${p}`);
      }
    }
  }
});

test('timber of the merchant has its size, its lengths and its supplier', () => {
  for (const { id, types } of WOOD) for (const t of types) {
    assert.equal(t.product.manufacturer, 'Verdouw', `${id} ${t.id}`);
    const [across, up] = id.startsWith('tuinpaal') ? [1, 0] : [1, 2];
    const { solids } = shapes(id, t.id);
    const size = (i) => { const [low, high] = extent(solids.filter((s) => !s.id.startsWith('band')), i); return high - low; };
    assert.ok(size(across) >= t.values.b - 1e-6 && size(across) <= t.values.b + 9, `${id} ${t.id} wide ${size(across)}`);
    assert.ok(Math.abs(size(up) - t.values.h) < 0.2, `${id} ${t.id} thick ${size(up)}`);
  }
  assert.match(WOOD.find((f) => f.id === 'sls-vuren').types.find((t) => t.values.b === 140).product.article, /lengte .*600 cm/);
});
