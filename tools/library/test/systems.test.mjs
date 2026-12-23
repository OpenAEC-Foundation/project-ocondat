// Building systems, brick bonds, rails and the colours of a section.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES as SYSTEMS_MADE } from '../import-systems.mjs';
import { FAMILIES as TRACK, areaAndAxis } from '../import-track.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { derivedFiles, loadLibrary } from '../build.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, shownMeshes, volumeOf } from '../src/geometry.mjs';
import { hatchParts, sectionStyle } from '../src/hatch.mjs';
import { BONDS, courseOf, opened } from '../src/layers.mjs';
import { areaOf } from '../src/profiles.mjs';
import { SYSTEMS, systemOf } from '../src/systems.mjs';
import { drawingOf } from '../src/views.mjs';

const text = (f) => readFileSync(new URL(`../../../library/nl/${f.folder}/${f.id}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const family = (id) => readFamily(JSON.parse(text([...SYSTEMS_MADE, ...TRACK].find((f) => f.id === id))));
const extent = (solids, axis) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[axis])); return [Math.min(...all), Math.max(...all)]; };
const near = (a, b, part) => assert.ok(Math.abs(a / b - 1) < part, `${a} is not ${b}`);

test('the systems and the track in the library are those of their importers', () => {
  for (const f of [...SYSTEMS_MADE, ...TRACK]) assert.equal(documentOf(f).document, text(f), f.id);
});

test('a build-up is as thick as its layers and its parts fill it without overlap', () => {
  for (const { id } of SYSTEMS_MADE) {
    const f = family(id);
    for (const type of f.types) {
      const { solids, profiles, values } = resolve(f, type.path);
      const floor = type.shape.build.lay === 'floor';
      const [low, high] = extent(solids, floor ? 2 : 1);
      assert.ok(Math.abs(high - low - values.d) < 0.06, `${id} ${type.id}: ${high - low} is not ${values.d}`);
      const layers = type.shape.build.layers;
      const room = values.L * values.h * layers.reduce((sum, l) => sum + l.thickness, 0);
      const filled = solids.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0);
      assert.ok(filled > 0 && filled <= room * 1.0001, `${id} ${type.id}`);
      const cut = profiles.filter((p) => !p.plain).reduce((sum, p) => sum + areaOf(p.loops), 0);
      assert.ok(cut <= values.L * (values.d + 0.06), `${id} ${type.id}: the cut is too large`);
    }
  }
});

test('a timber frame has its studs on centre between two plates, and follows another spacing', () => {
  const f = family('hsb-buitenwand');
  const type = f.types.find((t) => t.id === 'hsb-184');
  const studs = (values) => resolve(f, type.path, values).solids.find((s) => s.id === 'laag-2').boxes;
  assert.deepEqual(studs({}).map((b) => b[0]), [0, 600, 1200, 1762]);
  assert.deepEqual(studs({ hoh: 400 }).map((b) => b[0]), [0, 400, 800, 1200, 1600, 1762]);
  assert.deepEqual(studs({}).map((b) => [b[4], b[5]])[0], [38, 1162]);
  const plates = resolve(f, type.path).solids.find((s) => s.id === 'laag-2-regel').boxes;
  assert.deepEqual(plates.map((b) => [b[4], b[5]]), [[0, 38], [1162, 1200]]);
});

test('the bonds shift their bricks as they should, and no joint runs through where it must not', () => {
  const unit = [220, 62.5, 10];
  const heads = (bond, course) => courseOf(bond, course, unit, 1320).map(([a]) => a);
  assert.deepEqual(heads('stretcher', 0).slice(0, 3), [0, 220, 440]);
  assert.deepEqual(heads('stretcher', 1).slice(0, 3), [0, 110, 330]);
  assert.deepEqual(heads('stack', 1), heads('stack', 0));
  assert.deepEqual([1, 2, 3].map((c) => heads('raking', c)[1]), [55, 110, 165]);
  assert.deepEqual(heads('english', 1).slice(1, 4), [55, 165, 275]);
  assert.equal(heads('english', 2)[1], 220);
  assert.equal(heads('cross', 2)[1], 110);
  for (const bond of BONDS.filter((b) => b !== 'stack')) for (let c = 0; c < 8; c += 1) {
    const shared = heads(bond, c).slice(1).filter((x) => heads(bond, c + 1).slice(1).some((y) => Math.abs(x - y) < 10));
    assert.deepEqual(shared, [], `${bond}, course ${c}`);
  }
});

test('a brick bond follows the size of the brick and its joints', () => {
  const f = family('metselverband');
  const type = f.types.find((t) => t.id === 'halfsteens-waal');
  const plain = resolve(f, type.path);
  assert.equal(plain.values.lagenmaat, 62.5);
  const { solids, profiles, values } = resolve(f, type.path, { ls: 240, hs: 71, d: 115, sv: 12, lv: 12, vd: 8, L: 1260, h: 830 });
  assert.equal(values.lagenmaat, 83);
  const [bricks, joints] = solids;
  assert.deepEqual(bricks.boxes[0], [0, 240, -57.5, 57.5, 0, 71]);
  assert.equal(bricks.boxes.filter((b) => b[4] === 0).length, 5);
  assert.equal(new Set(bricks.boxes.map((b) => b[4])).size, 10);
  assert.equal(joints.boxes[0][2], -57.5 + 8);
  // The drawing shows the same bricks as the model.
  assert.deepEqual(profiles.slice(1).map((p) => [p.loops[0][0][0], p.loops[0][1][0], p.loops[0][0][1], p.loops[0][2][1]]), bricks.boxes.map(([a, b, , , c, d]) => [a, b, c, d]));
  assert.throws(() => resolve(f, type.path, { d: 20, vd: 30 }), /deeper/);
  const shown = shownMeshes(solids).filter((m) => m.solid.single);
  assert.equal(shown.reduce((sum, m) => sum + m.solid.boxes.length, 0), bricks.boxes.length);
  assert.ok(shown.length > 1);
});

test('an opened build-up shows every layer', () => {
  const f = family('hsb-buitenwand');
  const { solids } = resolve(f, f.types.find((t) => t.id === 'hsb-184-hout').path);
  const ends = opened(solids).map((s) => [s.rank, extent([s], 0)[1]]).sort((a, b) => a[0] - b[0]);
  assert.equal(new Set(solids.map((s) => s.rank)).size, new Set(ends.map(([rank]) => rank)).size);
  near(ends.at(-1)[1], 1800, 1e-6);
  assert.ok(ends[0][1] < 500);
});

test('a rail weighs what its supplier states, and its neutral axis fits', () => {
  const rail = family('spoorstaaf');
  assert.equal(rail.types.length, 27);
  for (const type of rail.types) near((resolve(rail, type.path).solids[0] && areaAndAxis(type.values).area) * 0.00785, type.values.G, 0.005);
  // Published for 54E1 and 60E1: the neutral axis from the foot, and the height where the foot meets in the middle.
  for (const [id, axis, foot] of [['54e1', 75.1, 30.2], ['60e1', 80.9, 31.5]]) {
    const { values } = rail.types.find((t) => t.id === id);
    assert.ok(Math.abs(values.h - areaAndAxis(values).axis - axis) < 1, id);
    assert.ok(Math.abs(values.hf - foot) < 1.5, id);
  }
  const grooved = family('groefrail');
  for (const type of grooved.types) near(volumeOf(meshOf(resolve(grooved, type.path).solids[0])) * 7.85e-6, type.values.G, 0.02);
});

test('the track has its gauge between the rail heads and its top at zero', () => {
  const f = family('ballastspoor');
  for (const type of f.types) {
    const { solids } = resolve(f, type.path);
    const rails = solids.filter((s) => s.part.ifc === 'IfcRail');
    assert.ok(Math.abs(extent(rails, 2)[1]) < 0.2);
    // Between the feet lies the gauge, less what the feet stick out past the heads.
    const { b, k } = type.values;
    assert.ok(Math.abs(extent([rails[1]], 1)[0] - extent([rails[0]], 1)[1] - (1435 + k - b)) < 0.01, type.id);
    assert.equal(solids.filter((s) => s.id.startsWith('dwarsligger')).length, 4);
  }
});

test('every part of a section has the colour of its material; steel stays black', () => {
  const { families, materials, hatches } = loadLibrary();
  const of = (id) => families.find((f) => f.family.identity.id === id).family;
  const look = (id) => { const f = of(id); const r = hatchParts(resolve(f, f.types[0].path), f, materials, hatches); return drawingOf(r.solids, r.profiles).filter((l) => l.layer === 'section' || l.layer === 'insulation'); };
  const wall = look('nl-hsb-buitenwand');
  assert.ok(wall.length > 8 && wall.every((l) => l.fill || l.solid));
  assert.ok(wall.some((l) => l.fill === materials.get('hout-vuren').colour && l.hatch.key === 'nen47-12'));
  const track = look('nl-ballastspoor');
  assert.ok(!sectionStyle(of('nl-ballastspoor'), {}, materials, hatches).solid);
  for (const name of ['grondstof-grind', 'beton-prefab']) assert.ok(track.some((l) => l.fill === materials.get(name).colour && !l.solid), name);
  assert.deepEqual(look('nl-dwarsligger-beton').map((l) => l.fill), [materials.get('beton-prefab').colour]);
  assert.ok(look('nl-kanaalplaatvloer').every((l) => l.fill));
  assert.ok(look('nl-staalframewand').some((l) => l.solid));
  const beam = of('nl-balk-beton');
  assert.deepEqual(sectionStyle(beam, resolve(beam, beam.types[0].path).values, materials, hatches).fill, materials.get('beton').colour);
  assert.equal(sectionStyle(beam, { material: 'generiek' }, materials, hatches).fill, undefined);
  assert.deepEqual(sectionStyle(of('hea'), {}, materials, hatches), { solid: [0, 0, 0] });
});

test('the colours in the 2D file run from 0 to 255, as IFCCAD has them', () => {
  const library = loadLibrary();
  const families = library.families.filter((f) => f.family.identity.id === 'nl-hsb-buitenwand');
  const file = derivedFiles({ ...library, families, details: [], symbolSets: [] }).find((d) => d.file.endsWith('2d.ifcx'));
  const colours = JSON.parse(file.content).data.map((n) => n.attributes?.['ifccad::entity']?.appearance?.color?.value?.rgb).filter(Boolean).map(String);
  assert.ok(colours.includes(library.materials.get('isolatie-steenwol').colour.map((v) => Math.round(v * 255)).join()));
});

test('every system group is used, and names real families', () => {
  const groups = loadLibrary().families.map(({ family: { identity } }) => systemOf(identity.id, identity.category)).filter(Boolean);
  assert.deepEqual([...new Set(groups)].sort(), [...SYSTEMS].sort());
  for (const f of [...SYSTEMS_MADE, TRACK.at(-1)]) assert.ok(systemOf(`nl-${f.id}`, f.category), f.id);
});

test('nothing in the library speaks of the program its older parts were drawn in', () => {
  const name = new RegExp(['re', 'vit|\\.r', 'fa\\b|\\.r', 'vt\\b'].join(''), 'i');
  for (const { file, text: content } of loadLibrary().families) assert.ok(!name.test(content), file);
  assert.ok(!name.test(readFileSync(new URL('../site/en.js', import.meta.url), 'utf8')));
});
