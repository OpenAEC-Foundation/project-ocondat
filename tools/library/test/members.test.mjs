import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { sectionStyle } from '../src/hatch.mjs';
import { MEMBERS, build } from '../import-members.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const family = (path) => readFamily(JSON.parse(library(`${path}/family.ifcx`)));
const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} is not ${b}`);

test('the beam and column families are the ones in the library', () => {
  const made = build();
  assert.equal(made.length, MEMBERS.beam.length + MEMBERS.column.length);
  for (const { path, document } of made) assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
});

test('a beam is its section drawn out along x, with the assembly codes of a steel frame', () => {
  const beam = family('nl/28-draagconstructie/ligger-hea');
  const section = family('shared/profiles/hea');
  assert.deepEqual(beam.classification.map((c) => [c.system, c.code]), [['IFC 4.3', 'IfcBeam'], ['NL-SfB 2005', '28.11'], ['STABU2', '25.31']]);
  assert.equal(beam.identity.material, 'steel');
  const type = beam.types.find((t) => t.id === 'hea-200');
  assert.equal(type.name, 'Ligger HEA 200');
  const { solids, profiles } = resolve(beam, type.path, { L: 4000 });
  assert.equal(profiles.length, 0, 'the member replaces its section');
  const area = resolve(section, section.types.find((t) => t.id === 'hea-200').path).profiles[0].area;
  // Arcs become short straight pieces in the mesh, so the volume differs a little from area x length.
  close(volumeOf(meshOf(solids[0])) / (area * 4000), 1, 0.004);
  const xs = meshOf(solids[0]).points.map((p) => p[0]);
  assert.deepEqual([Math.min(...xs), Math.max(...xs)], [0, 4000]);
});

test('a column stands up, and a hollow section stays hollow', () => {
  const column = family('nl/28-draagconstructie/kolom-koker-warm');
  assert.equal(column.classification[0].code, 'IfcColumn');
  const type = column.types[10];
  const { solids, values } = resolve(column, type.path);
  assert.equal(values.L, 500);
  assert.equal(solids[0].holes.length, 1);
  const mesh = meshOf(solids[0]);
  const zs = mesh.points.map((p) => p[2]);
  assert.deepEqual([Math.min(...zs), Math.max(...zs)], [0, 500]);
  const section = family('shared/profiles/koker-warm');
  const area = resolve(section, section.types[10].path).profiles[0].area;
  close(volumeOf(mesh) / (area * 500), 1, 0.004);
});

test('steel is cut in solid black; other materials get the hatch of their pattern', () => {
  const steel = { identity: { material: 'steel' } };
  assert.deepEqual(sectionStyle(steel, {}, new Map(), new Map()), { solid: [0, 0, 0] });
  const materials = new Map([['pir', { pattern: 'NEN47_17_isolatie' }], ['staal', { pattern: 'NEN47_18_staal' }], ['beton', { pattern: 'NEN47_5_gewapend_beton_tpg' }]]);
  const hatches = new Map([['nen47-17', { key: 'nen47-17', families: [{ angle: 60, base: [0, 0], spacing: 1 }] }]]);
  const wall = { identity: {} };
  assert.equal(sectionStyle(wall, { material: 'pir' }, materials, hatches).hatch.key, 'nen47-17');
  assert.deepEqual(sectionStyle(wall, { material: 'staal' }, materials, hatches), { solid: [0, 0, 0] });
  assert.deepEqual(sectionStyle(wall, { material: 'beton' }, materials, hatches), {}, 'no hatch of line families for this sign');
});

test('insulation is hatched with crossing lines under 60 degrees', async () => {
  const { hatches } = await import('../import-standards.mjs');
  const { familiesOf } = await import('../src/hatch.mjs');
  const families = familiesOf(hatches().find((h) => h.key === 'nen47-17'));
  const [low, high] = families.map((f) => f.angle).sort((a, b) => a - b);
  close(low, 60, 1e-4);
  close(high, 120, 1e-4);
  const drawing = JSON.parse(library('nl/21-wanden/wand/2d.ifcx'));
  const hatch = drawing.data.find((n) => n.path.includes('/types/isolatie-pir-110/') && n.attributes['ifccad::hatch']?.fill.name).attributes['ifccad::hatch'];
  assert.equal(hatch.fill.name, 'nen47-17');
  const turns = hatch.fill.families[0].angle / (Math.PI / 3);
  close(turns, Math.round(turns), 1e-5);
});
