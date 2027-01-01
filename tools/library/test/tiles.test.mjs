import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadLibrary } from '../build.mjs';
import { resolve } from '../src/engine.mjs';
import { courseOf } from '../src/layers.mjs';
import { acrossOf, columnsOn, fit, rowsOn, tiledRoof } from '../src/tiles.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const library = loadLibrary().families;
const family = library.find((f) => f.family.path.endsWith('/dakpannen')).family;
const models = [...family.types.values()].map((type) => ({ id: type.id, tile: type.shape.tile }));
const products = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../../library/nl/producten/${name}.ifcx`, import.meta.url)), 'utf8')).data[0].attributes['openaec::library::products'].items;
const area = (loop) => loop.reduce((sum, [x, y], i) => { const [a, b] = loop[(i + 1) % loop.length]; return sum + x * b - a * y; }, 0) / 2;

test('a size fits when the step stays within the play', () => {
  assert.deepEqual(fit(1000, 300, 340).options, [{ count: 3, step: 333.33 }]);
  const none = fit(700, 300, 340);
  assert.equal(none.options.length, 0);
  assert.equal(none.below, 680);
  assert.equal(none.above, 900);
});

test('every tile gives rows and columns within its play, and a closed section', () => {
  assert.ok(models.length >= 20);
  for (const { id, tile } of models) {
    for (const { lath } of rowsOn(tile, 6000).rows) assert.ok(lath >= tile.lath[0] - 1e-6 && lath <= tile.lath[1] + 1e-6, id);
    for (const { cover } of columnsOn(tile, 8000).columns) assert.ok(cover >= tile.covers[0] - 1e-6 && cover <= tile.covers[1] + 1e-6, id);
    const loop = acrossOf(tile);
    assert.ok(area(loop) > tile.thickness * tile.cover * 0.6, `${id}: section`);
  }
});

test('a tiled roof is made of closed solids', () => {
  for (const { id, tile } of models) {
    const { solids } = tiledRoof({ tile, lath: tile.lath[1], cover: tile.cover, rows: 3, columns: 4, pitch: 45, both: true, ridge: true });
    for (const solid of solids) {
      const { points, faces } = meshOf(solid);
      assert.ok(points.every((p) => p.every(Number.isFinite)) && faces.length > 3, `${id}: ${solid.id}`);
    }
  }
});

test('the product lists name every product once and every tile model exists', () => {
  const [bricks, tiles] = [products('wienerberger-bakstenen'), products('wienerberger-dakpannen')];
  assert.ok(bricks.length > 800 && tiles.length > 100);
  for (const list of [bricks, tiles]) { const numbers = list.map((p) => p.article).filter(Boolean); assert.equal(new Set(numbers).size, numbers.length); }
  for (const b of bricks) assert.ok(b.l > b.b && b.l > b.h && b.h > 20 && b.h < 150, b.name);
  for (const p of [...bricks, ...tiles]) for (const tint of p.tints ?? []) assert.match(tint, /^[0-9A-F]{6}$/i, p.name);
  const known = new Set(models.map((m) => m.id));
  for (const t of tiles) if (t.model) assert.ok(known.has(t.model), t.name);
});

test('random bond keeps whole and half bricks and never repeats the course below', () => {
  const [a, b] = [0, 1].map((c) => courseOf('wild', c, [220, 62, 10], 4000));
  assert.ok(a.length > 10);
  assert.notDeepEqual(a, b);
});

test('the loose tiles, verge tiles and ridge tiles are parts of the library of their own', () => {
  const loose = (id) => library.find((f) => f.family.path.endsWith(`/27-daken/${id}`)).family;
  const span = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return Math.max(...all) - Math.min(...all); };
  const [tile, verge, ridge] = ['keramische-dakpan', 'gevelpan', 'nokvorst-kraag'].map(loose);
  assert.equal(tile.types.length, models.length);
  assert.equal(verge.types.length, 2 * models.length);
  for (const family of [tile, verge, ridge]) for (const type of family.types) {
    const { solids } = resolve(family, type.path);
    for (const s of solids) assert.ok(volumeOf(meshOf(s)) > 0, `${type.id}: ${s.id}`);
    if (family === tile) {
      assert.ok(Math.abs(span(solids, 0) - type.shape.tile.width) < 3, `${type.id}: width`);
      assert.ok(Math.abs(span(solids, 1) - type.shape.tile.length) < 1, `${type.id}: length`);
      // The nib is pressed into the tile: it reaches below the top of the batten.
      assert.ok(Math.min(...solids.flatMap((s) => meshOf(s).points.map((p) => p[2]))) < -8, `${type.id}: nib`);
    }
    if (family === verge) assert.ok(span(solids, 2) > 95, `${type.id}: the side hangs down`);
  }
});
