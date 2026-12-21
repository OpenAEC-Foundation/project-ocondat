import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { build, shapeOf } from '../import-floors.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a size becomes regions with holes and loose lines, centred with y up', () => {
  const square = (x, y, s) => [x, y, x + s, y, x + s, y + s, x, y + s];
  const shape = shapeOf({ w: 100, h: 60, paths: [
    { c: 1, m: 'c', p: [0, 0, 100, 0, 100, 40, 0, 40] },
    { c: 1, m: 'c', p: square(10, 10, 20) },
    { c: 1, m: 'i', p: [0, 40, 100, 40, 100, 60, 0, 60] },
    { c: 0, m: 'x', p: [0, 20, 100, 20] },
  ] });
  assert.equal(shape.regions.length, 2);
  const [concrete, insulation] = shape.regions;
  assert.deepEqual([concrete.material, concrete.loops.length, insulation.material], ['concrete', 2, 'insulation']);
  assert.deepEqual(concrete.loops[0][0], [-50, -10]);
  assert.deepEqual(shape.lines, [[[-50, 10], [50, 10]]]);
});

test('the floor families are the ones in the library', () => {
  const made = build();
  assert.deepEqual(made.map((f) => f.path.split('/').pop()), ['kanaalplaatvloer', 'isolatieplaatvloer', 'ps-isolatievloer']);
  for (const { path, document } of made) assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
});

test('every floor size has a shape that fits its width and depth', () => {
  let sizes = 0;
  for (const id of ['kanaalplaatvloer', 'isolatieplaatvloer', 'ps-isolatievloer']) {
    const family = readFamily(JSON.parse(library(`nl/23-vloeren/${id}/family.ifcx`)));
    for (const type of family.types) {
      sizes += 1;
      const { profiles, values } = resolve(family, type.path);
      const points = profiles.flatMap((p) => p.loops.flat());
      const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
      assert.ok(Math.max(...xs) - Math.min(...xs) <= values.b + 0.01, `${type.name} is wider than ${values.b}`);
      assert.ok(Math.max(...ys) - Math.min(...ys) <= values.h + 0.01, `${type.name} is deeper than ${values.h}`);
      const area = profiles.reduce((sum, p) => sum + p.area, 0);
      assert.ok(area > 0 && area <= values.b * values.h, type.name);
    }
  }
  assert.equal(sizes, 59);
});

test('loose pieces that meet end to end become one outline', () => {
  const shape = shapeOf({ w: 10, h: 10, paths: [
    { c: 0, m: 'c', p: [0, 0, 10, 0] }, { c: 0, m: 'x', p: [10, 10, 10, 0] }, { c: 0, m: 'c', p: [10, 10, 0, 10] }, { c: 0, m: 'c', p: [0, 10, 0, 0] },
  ] });
  assert.equal(shape.regions.length, 1);
  assert.equal(shape.regions[0].loops[0].length, 4);
  assert.equal(shape.lines, undefined);
});

test('a hollow core slab is concrete with its cores left open', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/kanaalplaatvloer/family.ifcx')));
  const { profiles } = resolve(family, family.types.find((t) => t.id === '200-standaard').path);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].material, 'concrete');
  assert.equal(profiles[0].loops.length, 8);
  assert.ok(profiles[0].area < 1196 * 200 * 0.75);
});
