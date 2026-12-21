import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { familiesFor } from '../src/hatch.mjs';
import { build, outlineOf } from '../import-sheet-piles.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const source = JSON.parse(readFileSync(new URL('../sources/open-geotechniek-studio/sheet-piles.json', import.meta.url), 'utf8'));
const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} is not ${b}`);
const family = (id) => readFamily(JSON.parse(library(`shared/profiles/${id}/family.ifcx`)));

test('the sheet pile families are the ones in the library, and only profiles with a real outline are in', () => {
  const made = build();
  assert.deepEqual(made.map((f) => f.path.split('/').pop()), ['damwand-az', 'damwand-au', 'damwand-pu', 'damwand-gu']);
  for (const { path, document } of made) assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
  assert.equal(made.reduce((n, f) => n + f.sizes, 0), 77);
  assert.equal(outlineOf(source.profiles.find((p) => p.manufacturer === 'Nippon Steel')), null);
});

test('an outline is the pile of the catalogue: as high as the wall, a little wider than the pile for its interlocks', () => {
  for (const id of ['damwand-az']) {
    const piles = family(id);
    for (const type of piles.types) {
      const { profiles, values } = resolve(piles, type.path);
      const points = profiles[0].loops[0];
      const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
      close(Math.max(...ys) - Math.min(...ys), values.h, 0.01 * values.h);
      const width = Math.max(...xs) - Math.min(...xs);
      assert.ok(width > values.b && width < values.b * 1.08, `${type.name}: ${width} for a pile of ${values.b}`);
    }
  }
});

test('the drawn steel is that of the catalogue, within the spread of one rolling group', () => {
  for (const id of ['damwand-az', 'damwand-au', 'damwand-pu', 'damwand-gu']) {
    const piles = family(id);
    assert.deepEqual([piles.identity.lod, piles.identity.material], [300, 'steel']);
    const ratios = piles.types.map((type) => {
      const { profiles, values } = resolve(piles, type.path);
      assert.ok(profiles[0].area > 0, 'counter-clockwise');
      return profiles[0].area / 100 / (values.b / 1000) / values.A;
    });
    // Per rolling group the catalogue draws one outline; thinner and thicker piles share it.
    assert.ok(ratios.every((r) => r > 0.85 && r < 1.25), `${id}: ${ratios.map((r) => r.toFixed(2)).join(' ')}`);
    assert.ok(ratios.some((r) => Math.abs(r - 1) < 0.03), `${id} has a pile whose drawing fits`);
  }
});

test('a size keeps the values per metre of wall that the catalogue gives', () => {
  const piles = family('damwand-az');
  const { values } = resolve(piles, piles.types.find((t) => t.name === 'AZ 18-800').path);
  assert.deepEqual([values.b, values.h, values.tf, values.tw, values.A, values.G, values.I, values.Wel, values.Wpl], [800, 449, 8.5, 8.5, 128.6, 100.9, 41320, 1840, 2135]);
  assert.ok(piles.provenance.sources[0].url.startsWith('https://'));
  const pu = family('damwand-pu');
  assert.equal(new Set(pu.types.map((t) => t.id)).size, pu.types.length);
  assert.ok(pu.types.some((t) => t.id === 'pu-18-plus-1') && pu.types.some((t) => t.id === 'pu-18-1'));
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
