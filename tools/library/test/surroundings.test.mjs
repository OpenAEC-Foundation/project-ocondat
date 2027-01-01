// Roof edges, timber joints, ladders, fences, hardware, furniture and what stands on the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { FAMILIES as ENVELOPE } from '../import-envelope.mjs';
import { FAMILIES as INTERIOR } from '../import-interior.mjs';
import { FAMILIES as SITE } from '../import-site.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const ALL = [...ENVELOPE, ...INTERIOR, ...SITE];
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
    const whole = (p, v) => (p.kind === 'integer' ? Math.round(v) : v);
    const jobs = [...family.types.map((t) => [t, undefined]), ...own.flatMap((p) => [p.minimum, whole(p, p.maximum ?? p.default.number * 1.7)].map((v) => [family.types.at(-1), { [p.name]: v }]))];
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

test('furniture and vehicles are as wide, deep and high as their size says', () => {
  // The hook of a skip stands above a low one.
  const slack = { fiets: 60, bouwcontainer: 300 };
  for (const [id, { thing }] of made) {
    for (const { id: type, values } of thing.types) {
      if (!['b', 'l', 'h'].every((k) => typeof values[k] === 'number') || ['balie', 'dockshelter', 'bloembak', 'plantenbak-beton', 'nokvorst', 'tafeltennistafel', 'bouwkeet'].includes(id)) continue;
      const solids = solidsOf(id, type);
      [values.b, values.l, values.h].forEach((v, i) => { const [low, high] = extent(solids, i); near(high - low, v, slack[id] ?? Math.max(125, 0.04 * v), `${id} ${type} ${'xyz'[i]}`); });
    }
  }
});

test('the strut fills the notch of the beam', () => {
  // What the notch takes from the beam is what the strut has below the top of the beam.
  for (const [id, type] of [['tandverbinding', '100x200'], ['tandverbinding', '80x180'], ['hielverbinding', '100x200']]) {
    const { values } = made.get(id).thing.types.find((t) => t.id === type);
    const [beam, strut] = solidsOf(id, type);
    near(extent([strut], 2)[0], -values.t, 0.01, `${id} depth`);
    const { points } = meshOf(beam);
    const [x0, x1] = extent([beam], 0);
    const notch = (x1 - x0) * values.h * values.b - volume(beam);
    const angle = ((id === 'tandverbinding' ? 45 : 60) * Math.PI) / 180;
    const width = values.h2 / Math.sin(angle);
    const base = id === 'tandverbinding' ? width : (values.t / Math.tan(angle)) + values.t * Math.tan(angle);
    near(notch, (base * values.t * values.b) / 2, 1, `${id} notch`);
    assert.ok(meshOf(strut).points.filter(([, , z]) => z < -1).every(([x, , z]) => points.some(([a, , c]) => Math.hypot(a - x, c - z) < 0.01)), `${id} meets the beam`);
  }
});

test('a ladder has a rung every step and stiles that run on', () => {
  for (const [id, type, rungs, top] of [['ladder', 'h3050', 9, 4120], ['ladder', 'h4635', 15, 5705], ['kooiladder', 'h6100', 19, 7000]]) {
    const solids = solidsOf(id, type);
    const rung = solids.filter((s) => s.id.startsWith('sport'));
    const [low, high] = extent(rung, 2);
    near(high - low, (rungs - 1) * 305 + 20, 1, `${id} ${type}`);
    near(extent(solids, 2)[1], top, 0.5, `${id} top`);
  }
});
