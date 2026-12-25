// The ranges of Calduran, VBI, Van Nieuwpoort and Schöck: the drawings against the weights, areas and numbers of the makers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, solidVolume } from '../src/geometry.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { BRICKS, CHAMFERED, ELEMENTS, FAMILIES as CALDURAN, GLUED, HIGHRISE, JOINTS, MASONRY } from '../import-calduran.mjs';
import { FAMILIES as FLOORS } from '../import-floor-makers.mjs';
import { FAMILIES as ISOKORF } from '../import-schoeck.mjs';

const read = (f) => readFamily(JSON.parse(documentOf(f).document));

test('every calcium silicate block has the volume that belongs to its weight', () => {
  // Blocks have thumb holes that are not drawn, so they may weigh less than their outline.
  for (const family of CALDURAN.map(read)) for (const type of family.types) {
    const { solids, values } = resolve(family, type.path);
    // The makers round to whole kilograms, which says nothing about a block of a few kilograms.
    if (!(values.m >= 9) || /kimblok/.test(family.path)) continue;
    const density = (values.m * 1e9) / solids.reduce((sum, s) => sum + solidVolume(s), 0);
    const [low, high] = /hoogbouw/.test(family.path) ? [2100, 2350] : [1500, 1980];
    assert.ok(density > low && density < high, `${type.id}: ${density.toFixed(0)} kg/m³`);
  }
});

test('the joints of a wall give the number of pieces per m² of the maker', () => {
  for (const [rows, [head, bed]] of [[[...GLUED, ...CHAMFERED, ...ELEMENTS, ...HIGHRISE], JOINTS.glued], [MASONRY, JOINTS.masonry], [BRICKS, JOINTS.brick]]) {
    for (const [l, b, h, , n] of rows) assert.ok(Math.abs(1e6 / ((l + head) * (h + bed)) / n - 1) < 0.02, `${l} x ${b} x ${h}: ${n}`);
  }
});

test('the drawn section of a slab has the concrete area of the maker', () => {
  let compared = 0;
  for (const family of FLOORS.map(read)) for (const type of family.types) {
    const { profiles, values } = resolve(family, type.path);
    if (!values.A || values.bs) continue;
    const area = profiles.filter((p) => p.material === 'beton-prefab').reduce((sum, p) => sum + p.area, 0);
    assert.ok(Math.abs(area / values.A - 1) < 0.006, `${type.id}: ${area.toFixed(0)} for ${values.A} mm²`);
    compared += 1;
  }
  assert.equal(compared, 16);
});

test('a groove takes away concrete and stays above the underside', () => {
  for (const family of FLOORS.map(read)) for (const type of family.types) {
    const { profiles, values } = resolve(family, type.path);
    if (!values.bs) continue;
    const area = profiles.reduce((sum, p) => sum + p.area, 0);
    assert.ok(area < values.A && area > values.A - values.bs * values.ds, type.id);
    assert.ok(values.ds < values.h * 0.6, type.id);
  }
});

test('the bars of an Isokorf stay within the height of the element, for every type at its default height', () => {
  for (const family of ISOKORF.map(read)) for (const type of family.types) {
    const { solids, values } = resolve(family, type.path);
    const heights = solids.flatMap((s) => meshOf(s).points.map((p) => p[2]));
    assert.ok(Math.min(...heights) >= -0.01 && Math.max(...heights) <= values.h + 0.01, type.id);
    assert.equal(solids.filter((s) => s.id.startsWith('dwarskrachtstaaf')).length, values.nd * (/xt-d/.test(family.path) ? 2 : 1));
  }
});
