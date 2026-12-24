import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, solidVolume } from '../src/geometry.mjs';
import { bodyOf } from '../src/views.mjs';
import { build, shapeOf } from '../import-floors.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const ALL = ['kanaalplaatvloer', 'isolatieplaatvloer', 'ps-isolatievloer', 'breedplaatvloer', 'bollenplaatvloer', 'tt-plaatvloer', 'staalplaatbetonvloer', 'ribbenvloer', 'combinatievloer', 'appartementenvloer', 'leidingplaatvloer', 'massieve-plaatvloer', 'siegwartvloer'];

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
  assert.deepEqual([concrete.material, concrete.loops.length, insulation.material], ['beton-prefab', 2, 'isolatie-eps']);
  assert.deepEqual(concrete.loops[0][0], [-50, -10]);
  assert.deepEqual(shape.lines, [[[-50, 10], [50, 10]]]);
});

test('the floor families are the ones in the library', () => {
  const made = build();
  assert.deepEqual(made.map((f) => f.path.split('/').pop()), ALL);
  for (const { path, document } of made) assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
});

test('every floor size has a shape that fits its width and depth', () => {
  let sizes = 0;
  for (const id of ALL) {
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
  assert.equal(sizes, 118);
});

test('loose pieces that meet end to end become one outline', () => {
  const shape = shapeOf({ w: 10, h: 10, paths: [
    { c: 0, m: 'c', p: [0, 0, 10, 0] }, { c: 0, m: 'x', p: [10, 10, 10, 0] }, { c: 0, m: 'c', p: [10, 10, 0, 10] }, { c: 0, m: 'c', p: [0, 10, 0, 0] },
  ] });
  assert.equal(shape.regions.length, 1);
  assert.equal(shape.regions[0].loops[0].length, 4);
  assert.equal(shape.lines, undefined);
});

test('a hollow core slab keeps its real section, named by its depth', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/kanaalplaatvloer/family.ifcx')));
  assert.deepEqual(family.types.map((t) => t.name).slice(0, 4), ['Kanaalplaat 150 pasplaat', 'Kanaalplaat 150', 'Kanaalplaat 200 pasplaat', 'Kanaalplaat 200']);
  const { profiles, values } = resolve(family, family.types.find((t) => t.id === 'kp-200').path);
  assert.equal(values.b, 1196);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].material, 'beton-prefab');
  assert.equal(profiles[0].loops.length, 8, 'the outline with its edge profile, and seven cores');
  assert.ok(profiles[0].loops[0].length > 10, 'the edges are profiled, not straight');
  assert.ok(Math.abs(profiles[0].area - 144514) < 1);
  assert.equal(profiles[0].hatch.key, 'nen47-6');
});

test('the materials of a floor do not overlap: their areas add up to no more than the block', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/staalplaatbetonvloer/family.ifcx')));
  for (const type of family.types) {
    const { profiles } = resolve(family, type.path);
    const steel = profiles.filter((p) => p.material === 'staal');
    assert.ok(steel.length && steel.every((p) => p.solid), type.name);
    // The sheet is thin: about a millimetre over its unrolled width.
    assert.ok(steel.reduce((sum, p) => sum + p.area, 0) < 6000, type.name);
  }
});

test('the balls of a bubble deck fill the openings of the concrete, and stand on the plate in 3D', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/bollenplaatvloer/family.ifcx')));
  for (const type of family.types) {
    const result = resolve(family, type.path);
    const balls = result.profiles.filter((p) => p.ball);
    const { d } = balls[0].ball;
    const concrete = result.profiles.filter((p) => !p.open).reduce((sum, p) => sum + p.area, 0);
    const open = result.values.b * result.values.h - concrete;
    assert.ok(Math.abs(open / (balls.length * Math.PI * (d / 2) ** 2) - 1) < 0.02, type.name);
    const solids = bodyOf(result, family);
    const round = solids.filter((s) => s.kind === 'turn');
    assert.ok(round.length >= balls.length * 2, type.name);
    assert.ok(Math.abs(solidVolume(round[0]) / ((Math.PI * d ** 3) / 6) - 1) < 0.03, type.name);
    const ys = meshOf(round[0]).points.map((p) => p[1]);
    assert.ok(Math.abs((Math.max(...ys) + Math.min(...ys)) / 2 - round[0].at[0]) < 1e-6, type.name);
  }
});

test('lugs under a ribbed floor: left and right apart, at each end, in place of the insulation', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/ribbenvloer/family.ifcx')));
  const volume = (solids, material) => solids.filter((s) => s.material === material).reduce((sum, s) => sum + solidVolume(s), 0);
  for (const type of family.types) {
    const bodies = (values, length = 4000) => bodyOf(resolve(family, type.path, values), family, length);
    const plain = bodies({});
    assert.equal(plain.filter((s) => s.id.includes('lug')).length, 0, type.name);
    const left = bodies({ nokLinks: true });
    const lugs = left.filter((s) => s.id.includes('lug'));
    assert.equal(lugs.length, 5, type.name);
    assert.ok(lugs.every((s) => s.outline.every(([y]) => y < 0)), type.name);
    assert.equal(lugs[0].x0, 0);
    assert.equal(lugs.at(-1).x0 + lugs.at(-1).length, 4000);
    assert.ok(lugs.every((s, i) => !i || s.x0 - lugs[i - 1].x0 <= 1000), type.name);
    const both = bodies({ nokLinks: true, nokRechts: true });
    assert.equal(both.filter((s) => s.id.includes('lug')).length, 10, type.name);
    // What the concrete gains the insulation loses.
    const gain = volume(both, 'beton-prefab') - volume(plain, 'beton-prefab');
    const loss = volume(plain, 'isolatie-eps') - volume(both, 'isolatie-eps');
    assert.ok(gain > 0 && Math.abs(loss / gain - 1) < 0.02, `${type.name}: ${gain} and ${loss}`);
  }
});

test('floors say from when they were used, with the source', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/siegwartvloer/family.ifcx')));
  assert.equal(family.period.from, 1900);
  assert.equal(family.identity.historic, true);
  assert.ok(family.provenance.sources.some((s) => s.use === 'De toepassingsperiode' && s.url.startsWith('https://')));
});
