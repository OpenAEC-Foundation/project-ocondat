// The fixings of Gebr. Bodegraven: folded and punched steel, with the holes that the maker names.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circle, deal, holesOf, strip } from '../folded.mjs';
import { FAMILIES, MISSING } from '../import-bodegraven.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, solidVolume } from '../src/geometry.mjs';

const read = (f) => readFamily(JSON.parse(documentOf(f).document));
const [first, second, third] = [0, 1, 2].map((part) => FAMILIES.filter((_, i) => i % 3 === part).map(read));
const bounds = (solids) => { const all = solids.flatMap((s) => meshOf(s).points); return [0, 1, 2].map((i) => [Math.min(...all.map((p) => p[i])), Math.max(...all.map((p) => p[i]))]); };

test('every hole that the maker names has a place, clear of the edges', () => {
  assert.deepEqual(MISSING, []);
  for (const { id, types } of FAMILIES) for (const type of types) for (const { loops } of type.shape?.parts ?? []) {
    if (loops[0].some(([, , bulge]) => Math.abs(bulge ?? 0) > 0.5)) continue; // A disc has no corners to compare with.
    const [xs, ys] = [0, 1].map((i) => loops[0].map((p) => p[i]));
    for (const p of loops.slice(1).flat()) assert.ok(p[0] > Math.min(...xs) && p[0] < Math.max(...xs) && p[1] > Math.min(...ys) && p[1] < Math.max(...ys), `${id} ${type.id}`);
  }
});

test('every article is in the source, and none is in the library twice within a component', () => {
  const { products } = JSON.parse(readFileSync(new URL('../sources/bodegraven/products.json', import.meta.url), 'utf8'));
  const known = new Set(Object.values(products).flatMap(({ rows }) => rows.map(([article]) => article)));
  for (const { id, types } of FAMILIES) {
    const articles = types.flatMap(({ product }) => product.article.split(' / '));
    assert.equal(new Set(articles).size, articles.length, id);
    for (const article of articles) assert.ok(known.has(article), `${id}: ${article}`);
    assert.equal(new Set(types.map(({ name }) => name)).size, types.length, `${id}: two sizes with one name`);
  }
});

for (const [part, families] of [['first', first], ['second', second], ['third', third]]) {
  test(`the smallest and largest size of every component is a sound body, ${part} part`, () => {
    for (const family of families) for (const type of new Set([family.types[0], family.types.at(-1)])) {
      const { solids } = resolve(family, type.path);
      assert.ok(solids.length && solids.every((s) => solidVolume(s) > 0), `${family.identity?.id ?? family.path} ${type.id}`);
    }
  });
}

test('an angle bracket has the legs and width of the maker', () => {
  const family = read(FAMILIES.find(({ id }) => id === 'gb-hoekanker'));
  for (const type of family.types) {
    const { solids, values } = resolve(family, type.path);
    const [x, y, z] = bounds(solids).map(([a, b]) => b - a);
    for (const [got, want] of [[x, values.b], [y, values.l2], [z, values.l1]]) assert.ok(Math.abs(got - want) < 0.02, `${type.id}: ${got} for ${want}`);
  }
});

test('the legs of a slanted strip meet in their bends', () => {
  const parts = strip('s', [[0, -30], [0, 0], [100, 100], [100, 130]], 20, 2);
  assert.equal(parts.length, 5);
  const [{ aim, move }] = parts.filter((p) => p.aim);
  assert.deepEqual([aim, move], [[45, 90], [0, 0, 0]]);
});

test('holes are read as the maker writes them, and dealt out without touching', () => {
  assert.deepEqual(holesOf({ holes: '2/5-1/11', slots: '9x30' }).map(({ w, l }) => [w, l]), [[9, 30], [11, 11], [5, 5], [5, 5]]);
  const { puts: [put], missed } = deal(holesOf({ holes: '12/5-3/11' }), [[[0, 40], [0, 120]]]);
  assert.equal(missed.length, 0);
  put.forEach((a, i) => put.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.w + b.w) / 2)));
});

test('a hole that only sees other holes still gets its place in the plate', () => {
  // A ring of holes round the middle one hides the outline from it.
  const ring = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).map((a) => circle(30 * Math.cos(a), 30 * Math.sin(a), 11.4).toReversed().map(([x, y]) => [x, y, -1]));
  const plate = { kind: 'extrusion', id: 'plaat', axis: 'z', x0: 0, length: 2, outline: [[-50, -50], [50, -50], [50, 50], [-50, 50]], holes: [circle(0, 0, 40).toReversed().map(([x, y]) => [x, y, -1]), ...ring] };
  const area = 100 * 100 - (Math.PI / 4) * (40 ** 2 + 16 * 11.4 ** 2);
  assert.ok(Math.abs(solidVolume(plate) / (2 * area) - 1) < 0.02);
});
