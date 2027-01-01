// Drain and water pipe parts of Geberit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { PIPES, build } from '../import-geberit-pipes.mjs';
import { NODE_TYPES, readFamily, resolve } from '../src/engine.mjs';
import { viewOf } from '../src/views.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const made = new Map(build().map(({ path, document }) => [path.split('/').at(-1), { path, document, family: readFamily(JSON.parse(document)) }]));
const solidsOf = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type}`, values).solids; };
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const reach = (solids, i, low, high, slack = 0.5) => { const [a, b] = extent(solids, i); assert.ok(Math.abs(a - low) <= slack && Math.abs(b - high) <= slack, `${a}..${b} is not ${low}..${high}`); };

test('the files are what the script makes', () => {
  for (const { path, document } of made.values()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size has closed shapes that face outwards, and a preview', () => {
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

test('every colour belongs to a part that exists', () => {
  for (const thing of PIPES) {
    const ids = new Set(solidsOf(thing.id, thing.types[0].id).flatMap((s) => [s.id, s.id.replace(/-\d+$/, '')]));
    for (const part of Object.keys(thing.colours ?? {})) assert.ok(ids.has(part), `${thing.id} ${part}`);
  }
});

test('an article number belongs to one size', () => {
  const seen = new Set();
  for (const thing of PIPES) for (const { aliases = [] } of thing.types) for (const art of aliases.filter((a) => /^\d{3}\.\d{3}\.\d{2}\.\d$|^\d{5}$/.test(a))) {
    assert.ok(!seen.has(art), `${thing.id} ${art}`);
    seen.add(art);
  }
  assert.ok(seen.size > 1300, `${seen.size}`);
});

test('a fitting reaches as far as its table says', () => {
  const of = (id, pick) => made.get(id).family.types.find((t) => pick.every((v) => t.values[v[0]] === v[1]));
  const check = (id, pick, axis, low, high) => reach(solidsOf(id, of(id, pick).id), axis, low, high, 0.6);
  const value = (id, pick, name) => of(id, pick).values[name];
  for (const [id, pick] of [['geberit-pe-t-stuk', [['d', 110], ['angle', 90]]], ['geberit-silent-t-stuk', [['d', 90], ['angle', 90]]]]) {
    check(id, pick, 2, -value(id, pick, 'l1'), value(id, pick, 'l2'));
    check(id, pick, 0, -value(id, pick, 'l3'), value(id, pick, 'd') / 2);
  }
  for (const id of ['geberit-mapress-staal-t-stuk', 'geberit-mapress-rvs-t-stuk', 'geberit-mapress-koper-t-stuk']) {
    const l = value(id, [['d', 28]], 'l');
    check(id, [['d', 28]], 0, -l / 2, l / 2);
    assert.ok(Math.abs(extent(solidsOf(id, of(id, [['d', 28]]).id), 2)[1] - value(id, [['d', 28]], 'l1')) < 0.6, id);
  }
  const flange = of('geberit-mapress-staal-flens', [['d', 54]]);
  reach(solidsOf('geberit-mapress-staal-flens', flange.id), 1, -flange.values.dm / 2, flange.values.dm / 2, 0.6);
});

test('a piece can point any way, and a nut has six sides', () => {
  const turn = (more) => NODE_TYPES['turn@1'].run({ section: [[[0, 0], [0, 5], [50, 5], [50, 0]]], material: 'metaal', ...more }, 'a').solids;
  reach(turn({ lean: 90 }), 2, 0, 50);
  reach(turn({ lean: 0, swing: 90 }), 1, 0, 50);
  reach(turn({ lean: 90, dx: 100 }), 0, 95, 105);
  const nut = meshOf(turn({ sides: 6 })[0]);
  assert.ok(Math.abs(volumeOf(nut) - 50 * 25 * 1.5 * Math.sqrt(3)) < 1);
});

test('a tee has an open branch, and refuses one that is wider than the run', () => {
  const tee = (more) => NODE_TYPES['tee@1'].run({ x0: -100, x1: 100, d: 60, di: 50, db: 40, dbi: 30, angle: 90, length: 90, material: 'metaal', ...more }, 'a').solids;
  reach(tee({}), 2, -30, 90);
  const solid = volumeOf(meshOf(tee({})[0]));
  const walls = (Math.PI / 4) * ((60 ** 2 - 50 ** 2) * 200 + (40 ** 2 - 30 ** 2) * 62);
  assert.ok(Math.abs(solid / walls - 1) < 0.05, `${solid} ${walls}`);
  assert.throws(() => tee({ db: 61 }));
});

test('lines in a drawing run on, and bolts have no axis of their own', () => {
  const lines = (id) => viewOf(solidsOf(id, made.get(id).family.identity.preview), 'top').lines;
  assert.equal(lines('geberit-pluvia-trechter').filter((l) => l.layer === 'axis').length, 2);
  const seen = lines('geberit-pe-verloopstuk').filter((l) => l.layer !== 'axis');
  assert.ok(seen.length < 12, `${seen.length}`);
  assert.ok(seen.some((l) => l.outline.length > 12 && Math.hypot(l.outline[0][0] - l.outline.at(-1)[0], l.outline[0][1] - l.outline.at(-1)[1]) < 0.1));
});
