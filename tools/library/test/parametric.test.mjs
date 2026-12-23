import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { evaluate } from '../src/formula.mjs';
import { outline } from '../src/profiles.mjs';
import { FAMILIES, convert, translate } from '../import-parametric.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8');
const hat = readFamily(JSON.parse(library('shared/profiles/hoedligger/family.ifcx')));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('angles in formulas are in degrees', () => {
  close(evaluate('tan(45)', () => undefined), 1);
  close(evaluate('cos(60)', () => undefined), 0.5);
  close(evaluate('sin(30)', () => undefined), 0.5);
});

test('an outline puts its loops in the right direction and centres them', () => {
  const [outer, hole] = outline([[[2, 2], [2, 4], [4, 4], [4, 2]], [[0, 0], [10, 0], [10, 6], [0, 6]]]);
  assert.deepEqual(outer, [[-5, -3, 0], [5, -3, 0], [5, 3, 0], [-5, 3, 0]]);
  assert.deepEqual(hole, [[-3, -1, 0], [-3, 1, 0], [-1, 1, 0], [-1, -1, 0]]);
  assert.throws(() => outline([[[0, 0], [1, 0], [2, 0]]]), /no area/);
});

test('a source formula is written with library names, millimetres and degrees', () => {
  const names = new Map([['Web Angle', 'hoek'], ['A', 'helling'], ['parameter -1005531', 'to']]);
  assert.equal(translate('if(tan(90° - Web Angle) * parameter -1005531 > 1 mm, 90° - Web Angle, 0°)', names), 'if(tan(90 - hoek) * to > 1, 90 - hoek, 0)');
  assert.equal(translate('A = 0°', names), 'helling == 0');
  assert.throws(() => translate('parameter -1005599 / 2', names), /not converted/);
  assert.throws(() => translate('function14(A)', names), /not converted/);
});

test('the converted family is the one in the library', () => {
  for (const config of FAMILIES) assert.equal(convert(config).document, library(`${config.path.replace('/library/', '')}/family.ifcx`).replace(/\r\n/g, '\n'));
});

test('every reference plane lands where the source has it', () => {
  const { sources: [profile] } = convert(FAMILIES[0]);
  const { planes } = resolve(hat, hat.types[0].path);
  const found = Object.entries(planes).filter(([name]) => !name.endsWith('0')).map(([, at]) => at).sort((a, b) => a - b);
  const source = profile.reference_planes.filter((p) => Math.abs(p.normal[2]) < 0.5 && ![1, 4].includes(p.reference_kind))
    .map((p) => p.origin[Math.abs(p.normal[0]) > 0.5 ? 0 : 1] * 304.8).sort((a, b) => a - b);
  assert.equal(found.length, source.length);
  found.forEach((at, i) => close(at, source[i]));
});

test('the hat beam follows its parameters', () => {
  const saved = resolve(hat, hat.types[0].path);
  assert.deepEqual([saved.values.h, saved.values.b, saved.values.c, saved.values.helling], [110, 200, 50, 0]);
  close(saved.profiles[0].area, 200 * 10 + 100 * 100 - 80 * 90);
  const wider = resolve(hat, hat.types[0].path, { bu: 300, hw: 150, tw: 12 });
  assert.deepEqual([wider.values.h, wider.values.c], [160, 52]);
  close(wider.profiles[0].area, 300 * 10 + 104 * 150 - 80 * 140);
  assert.throws(() => resolve(hat, hat.types[0].path, { hoek: 80 }), /fixed by the type/);
});

test('the welded beam is four plates and four welds, each an object of its own', async () => {
  const { meshOf, volumeOf } = await import('../src/geometry.mjs');
  const beam = readFamily(JSON.parse(library('nl/28-draagconstructie/hoedligger-gelast/family.ifcx')));
  assert.equal(beam.identity.lod, 400);
  assert.equal(hat.identity.lod, 300);
  const { solids, values } = resolve(beam, beam.types[0].path, { L: 1000 });
  assert.deepEqual(solids.map((s) => s.part.ifc), [...Array(4).fill('IfcPlate'), ...Array(4).fill('IfcFastener')]);
  const leg = 4 * Math.SQRT2;
  close(values.s, leg);
  for (const weld of solids.slice(4)) {
    assert.equal(weld.part.predefinedType, 'WELD');
    close(weld.part.weld.throat, 4);
    close(volumeOf(meshOf(weld)), (leg * leg / 2) * 1000);
  }
  // Plates: bottom flange, two webs under the top plate, top plate set back by the weld leg.
  const volume = solids.slice(0, 4).reduce((sum, s) => sum + volumeOf(meshOf(s)), 0);
  close(volume, (200 * 10 + 2 * 10 * 90 + (100 - 2 * leg) * 10) * 1000);
  const model = JSON.parse(library('nl/28-draagconstructie/hoedligger-gelast/3d.ifcx'));
  // The type object, its body, and then the parts.
  const classes = model.data.slice(0, 10).map((n) => n.attributes['bsi::ifc::class']?.code);
  assert.deepEqual(classes, ['IfcBeam', undefined, ...Array(4).fill('IfcPlate'), ...Array(4).fill('IfcFastener')]);
  assert.equal(model.data[6].attributes['openaec::library::part'].weld.kind, 'fillet');
});

test('every listed THQ size gives the mass per metre of its table', () => {
  const { files: { thq } } = JSON.parse(readFileSync(new URL('../sources/stm/hat-beams.json', import.meta.url), 'utf8'));
  assert.equal(hat.types.length, thq.rows.length + 1);
  for (const row of thq.rows) {
    const type = hat.types.find((t) => t.name === `THQ ${row.h}x${row.tw}-${row.bo}x${row.to}-${row.bu}x${row.tu}`);
    const { profiles, values } = resolve(hat, type.path);
    // The table counts 8000 kg/m3, which leaves room for the welds.
    assert.ok(Math.abs((profiles[0].area * 8000) / 1e6 - row.G) < 0.15, type.name);
    assert.equal(values.h, row.h + row.to + row.tu, type.name);
  }
});
