// Foundations, girders, bridges, lamps, equipment, kitchens, sanitary ware, doors and roof lights.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { FAMILIES as STRUCTURES } from '../import-structures.mjs';
import { FAMILIES as TECHNICAL } from '../import-technical.mjs';
import { FAMILIES as FITTINGS } from '../import-fittings.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const ALL = [...STRUCTURES, ...TECHNICAL, ...FITTINGS];
const made = new Map(ALL.map((thing) => { const { path, document } = documentOf(thing); return [thing.id, { thing, path, document, family: readFamily(JSON.parse(document)) }]; }));
const solidsOf = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type}`, values).solids; };
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const near = (a, b, slack, what) => assert.ok(Math.abs(a - b) <= slack, `${what}: ${a} is not ${b}`);
const volume = (solid) => volumeOf(meshOf(solid));

test('the files are what the scripts make', () => {
  assert.equal(made.size, ALL.length);
  for (const { path, document } of made.values()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size, and the smallest and a large choice, has closed shapes that face outwards', () => {
  for (const [id, { family }] of made) {
    assert.ok(family.types.some((t) => t.id === family.identity.preview), id);
    const own = family.parameters.filter((p) => p.role === 'instance');
    const jobs = [...family.types.map((t) => [t, undefined]), ...own.flatMap((p) => [p.minimum, p.maximum ?? p.default.number * 1.7].map((v) => [family.types.at(-1), { [p.name]: v }]))];
    for (const [type, values] of jobs) {
      for (const solid of resolve(family, type.path, values).solids) {
        const { points, faces } = meshOf(solid);
        const edges = new Map();
        const key = (i) => points[i].map((v) => Math.round(v * 1e4)).join();
        const add = (name, n) => edges.set(name, (edges.get(name) ?? 0) + n);
        for (const t of faces) t.forEach((a, k) => { const [p, q] = [key(a), key(t[(k + 1) % 3])]; if (p !== q) { add(`${p}>${q}`, 1); add(`${q}>${p}`, -1); } });
        const what = `${id} ${type.id} ${JSON.stringify(values ?? {})} ${solid.id}`;
        assert.ok([...edges.values()].every((n) => n === 0), `${what} is open`);
        assert.ok(volumeOf({ points, faces }) > 0, what);
      }
    }
  }
});

test('every colour belongs to a part that exists', () => {
  for (const { thing } of made.values()) {
    const ids = new Set(solidsOf(thing.id, thing.types[0].id).flatMap((s) => [s.id, s.id.replace(/-\d+$/, '')]));
    for (const part of Object.keys(thing.colours ?? {})) assert.ok(ids.has(part), `${thing.id} ${part}`);
  }
});

test('a pile keeps its distance to its neighbours and to the edge of the cap', () => {
  for (const [id, count] of [['poer-twee-palen', 2], ['poer-drie-palen', 3], ['poer-vier-palen', 4], ['poer-vijf-palen', 5], ['poer-zes-palen', 6]]) {
    for (const { id: type, values } of made.get(id).thing.types) {
      const solids = solidsOf(id, type);
      const piles = solids.filter((s) => s.id.startsWith('paal')).map((s) => [0, 1].map((i) => { const [a, b] = extent([s], i); return (a + b) / 2; }));
      assert.equal(piles.length, count);
      const least = Math.min(...piles.flatMap((p, i) => piles.slice(i + 1).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
      near(least, values.s, 0.5, `${id} ${type} spacing`);
      const cap = meshOf(solids.find((s) => s.id === 'poer')).points;
      const corners = [...new Map(cap.map(([x, y]) => [`${Math.round(x)},${Math.round(y)}`, [x, y]])).values()].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
      const edge = Math.min(...piles.flatMap(([x, y]) => corners.map(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % corners.length]; return Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / Math.hypot(bx - ax, by - ay); })));
      near(edge, values.u, 0.5, `${id} ${type} edge`);
    }
  }
});

test('the openings take their share of the web', () => {
  for (const [id, area] of [['raatligger', (v) => (Math.sqrt(3) / 2) * v.ho ** 2], ['cellenligger', (v) => (Math.PI / 4) * v.do ** 2]]) {
    for (const { id: type, values } of made.get(id).thing.types) {
      const web = solidsOf(id, type).find((s) => s.id === 'lijf');
      const [x0, x1] = extent([web], 0);
      const whole = (x1 - x0) * (values.h - 2 * values.tf) * values.tw;
      const gone = (whole - volume(web)) / values.tw / area(values);
      near(gone, 8, 0.06, `${id} ${type}`);
    }
  }
});

test('a mesh has a bar at every step', () => {
  for (const { id, values } of made.get('bouwstaalnet').thing.types) {
    const bars = solidsOf('bouwstaalnet', id);
    assert.equal(bars.filter((s) => s.id.startsWith('langsstaaf')).length, Math.floor(2000 / values.s) + 1, id);
    assert.equal(bars.filter((s) => s.id.startsWith('dwarsstaaf')).length, Math.floor(5000 / values.s) + 1, id);
    near(extent(bars, 0).reduce((a, b) => a + b), 5000, 1, id);
  }
});

test('cabinets and sanitary ware are as wide and deep as their size says', () => {
  for (const id of ['keukenladekast', 'keukenkast-hoog', 'fornuis', 'vriezer', 'bidet', 'bad-vrijstaand', 'whirlpool', 'spoeltafel', 'studiecel', 'bibliotheekstelling', 'afvalscheider']) {
    for (const { id: type, values } of made.get(id).thing.types) {
      const solids = solidsOf(id, type);
      [values.b, values.l].forEach((v, i) => { const [low, high] = extent(solids, i); near(high - low, v, 32, `${id} ${type} ${'xy'[i]}`); });
    }
  }
});
