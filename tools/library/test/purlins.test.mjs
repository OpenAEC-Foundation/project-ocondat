import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { folded, propertiesOf } from '../src/cold-formed.mjs';
import { FAMILIES, HARDEMAN, SADEF, sectionOf } from '../import-purlins.mjs';

const near = (found, wanted, part, what) => assert.ok(Math.abs(found / wanted - 1) <= part, `${what}: ${found} is not ${wanted}`);
const extent = (loop, i) => [Math.min(...loop.map((p) => p[i])), Math.max(...loop.map((p) => p[i]))];
const width = (loop, i) => { const [a, b] = extent(loop, i); return b - a; };

test('a folded strip keeps its thickness and has the area of its middle line', () => {
  const { A, Iy } = propertiesOf(folded([[0, 0], [100, 0]], 2, 3));
  near(A, 200, 1e-9, 'area'); near(Iy, (100 * 8) / 12, 1e-6, 'Iy');
  // A right angle with a middle radius of 4: two legs of 46 and a quarter circle.
  near(propertiesOf(folded([[50, 0], [0, 0], [0, 50]], 2, 3, 64)).A, 2 * (92 + 2 * Math.PI), 1e-3, 'corner');
});

test('every size is as high and wide as its table says, with the area and stiffness of the table', () => {
  assert.deepEqual(Object.entries(SADEF.series).map(([k, rows]) => [k, rows.length]), [['zed', 39], ['sigma', 18], ['sigma-plus', 31]]);
  for (const [kind, rows] of Object.entries(SADEF.series)) {
    for (const r of rows) {
      const loop = sectionOf(kind, r);
      near(width(loop, 1), r.h, 1e-4, `${r.name} height`);
      near(width(loop, 0), kind === 'zed' ? r.b1 + r.b2 - r.t : r.b, 1e-4, `${r.name} width`);
      const { A, Iy, Iz } = propertiesOf(loop);
      near(A / 100, r.A, 0.03, `${r.name} A`); near(Iy / 1e4, r.Iy, 0.04, `${r.name} Iy`); near(Iz / 1e4, r.Iz, 0.09, `${r.name} Iz`);
    }
  }
});

test('the table itself holds together: mass with area, Wy with Iy', () => {
  for (const r of Object.values(SADEF.series).flat()) {
    assert.ok(r.G / r.A > 0.785 && r.G / r.A < 0.81, `${r.name}: ${r.G / r.A}`);
    near(r.Wy, r.Iy / (r.h / 20), 0.07, `${r.name} Wy`);
  }
  // The brochure gives the 200+ a Wy up to 7 percent below Iy over half the height.
  const family = FAMILIES.find((f) => f.id === 'gording-hardeman-sigma');
  assert.equal(HARDEMAN.series.sigma.length, 26);
  for (const { name, values } of family.types) near(values.Wy, values.Iy / (values.h / 20), name.includes('200+') ? 0.07 : 0.015, `${name} Wy`);
});

test('the sections of Hardeman come near the masses and values of the brochure', () => {
  for (const { name, values: r, shape } of FAMILIES.at(-1).types) {
    const loop = shape.profiles[0].loops[0];
    near(width(loop, 1), r.h, 1e-4, `${name} height`); near(width(loop, 0), r.b, 1e-4, `${name} width`);
    const { A, Iy, Iz } = propertiesOf(loop);
    // The brochure rounds the mass to a strip width; the lightest 200+ is off by itself.
    near((A * 7.85) / 1000, r.G, 0.1, `${name} G`); near(Iy / 1e4, r.Iy, 0.08, `${name} Iy`); near(Iz / 1e4, r.Iz, 0.08, `${name} Iz`);
  }
});

test('a purlin in the library is its section drawn out along x, with its underside at zero', () => {
  for (const { id, types } of FAMILIES) {
    const family = readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/28-draagconstructie/${id}/family.ifcx`, import.meta.url), 'utf8')));
    assert.deepEqual(family.types.map((t) => t.id), types.map((t) => t.id));
    assert.equal(new Set(types.map((t) => t.id)).size, types.length);
    for (const [i, type] of family.types.entries()) {
      const { solids } = resolve(family, type.path, { L: 2000 });
      const mesh = meshOf(solids[0]);
      assert.deepEqual(extent(mesh.points, 0), [0, 2000]);
      near(extent(mesh.points, 2)[0] + 1, 1, 1e-6, `${type.name} underside`);
      near(volumeOf(mesh), propertiesOf(types[i].shape.profiles[0].loops[0]).A * 2000, 1e-6, type.name);
    }
  }
});
