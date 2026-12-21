import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { familiesFor } from '../src/hatch.mjs';
import { sheetPile } from '../src/profiles.mjs';
import { FLANGE_SHARE, build, sketchOf } from '../import-sheet-piles.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const source = JSON.parse(readFileSync(new URL('../sources/open-geotechniek-studio/sheet-piles.json', import.meta.url), 'utf8'));
const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} is not ${b}`);
const box = (loops) => { const p = loops.flat(); return [Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1]))]; };

test('the sheet pile families are the ones in the library and hold every profile of the source', () => {
  const made = build();
  assert.equal(made.length, 12);
  for (const { path, document } of made) assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
  assert.equal(made.reduce((n, f) => n + f.sizes, 0), source.profiles.length);
});

test('a sketch is as wide and as high as the catalogue says', () => {
  const [w, h] = box(sheetPile({ kind: 'Z', b: 800, hp: 449, tf: 8.5, tw: 8.5, f: 280 }));
  close(w, 800);
  close(h, 449);
  const [uw, uh] = box(sheetPile({ kind: 'U', b: 750, hp: 204, tf: 10, tw: 8.3, f: 337.5 }));
  close(uw, 750);
  close(uh, 204);
  assert.deepEqual(box(sheetPile({ kind: 'straight', b: 500, tw: 11 })), [500, 11]);
  assert.throws(() => sheetPile({ kind: 'U', b: 100, hp: 10, tf: 20, tw: 5, f: 45 }), /do not fit/);
});

test('a U pile is half as high as its wall; its flange width is an assumption', () => {
  const au = source.profiles.find((p) => p.id === 'AU 14');
  const sketch = sketchOf(au);
  assert.equal(sketch.hp, au.wallHeightMm / 2);
  assert.equal(sketch.f, au.widthMm * FLANGE_SHARE.U);
  assert.equal(sketchOf({ ...au, flangeMm: null }), null);
});

test('a size keeps the values per metre of wall that the catalogue gives', () => {
  const family = readFamily(JSON.parse(library('shared/profiles/damwand-az/family.ifcx')));
  assert.deepEqual([family.identity.lod, family.identity.material], [200, 'steel']);
  const { values, profiles } = resolve(family, family.types.find((t) => t.name === 'AZ 18-800').path);
  assert.deepEqual([values.b, values.h, values.A, values.G, values.I, values.Wel, values.Wpl], [800, 449, 128.6, 100.9, 41320, 1840, 2135]);
  // Without interlocks the sketch has less steel than the catalogue.
  assert.ok(profiles[0].area / 100 / 0.8 < values.A);
  assert.ok(family.provenance.sources[0].url.startsWith('https://'));
});

test('two sizes that differ by a plus and a minus keep their own id', () => {
  const family = readFamily(JSON.parse(library('shared/profiles/damwand-pu/family.ifcx')));
  assert.equal(new Set(family.types.map((t) => t.id)).size, family.types.length);
  assert.ok(family.types.some((t) => t.id === 'pu-18-plus-1') && family.types.some((t) => t.id === 'pu-18-1'));
});

test('a hatch that fits the thickness draws whole crosses from face to face', () => {
  const hatch = { key: 'nen47-17', fit: 'thickness', families: [{ angle: 120, base: [0, 0], spacing: 1 }, { angle: 60, base: [0, 0], spacing: 1 }] };
  const families = familiesFor(hatch, { x0: 0, y0: 0, x1: 1000, y1: 110 }, 10);
  assert.deepEqual(families.map((f) => Math.round(f.angle)), [60, 120]);
  // A line under 60 degrees crosses 110 mm in 110 / tan(60) along the wall; two of them make one cross.
  close(families[0].spacing / Math.sin(Math.PI / 3), 2 * 110 / Math.tan(Math.PI / 3), 1e-3);
  assert.deepEqual(families[0].base, [0, 0]);
  const upright = familiesFor(hatch, { x0: 0, y0: 0, x1: 110, y1: 1000 }, 10);
  assert.deepEqual(upright.map((f) => Math.round(f.angle)), [150, 210]);
  const plain = familiesFor({ families: [{ angle: 45, base: [1, 2], spacing: 1.125 }] }, { x0: 0, y0: 0, x1: 5, y1: 5 }, 10);
  assert.deepEqual(plain, [{ angle: 45, base: [10, 20], spacing: 11.25 }]);
});
