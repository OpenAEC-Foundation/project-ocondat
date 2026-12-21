import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { evaluate } from '../src/formula.mjs';
import { outline } from '../src/profiles.mjs';
import { FAMILIES, convert, translate } from '../import-revit.mjs';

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
  const names = new Map([['Web Angle', 'hoek'], ['A', 'helling'], ['parameter -1005531', 'tb']]);
  assert.equal(translate('if(tan(90° - Web Angle) * parameter -1005531 > 1 mm, 90° - Web Angle, 0°)', names), 'if(tan(90 - hoek) * tb > 1, 90 - hoek, 0)');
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
  const wider = resolve(hat, hat.types[0].path, { bo: 300, hw: 150, tw: 12 });
  assert.deepEqual([wider.values.h, wider.values.c], [160, 52]);
  close(wider.profiles[0].area, 300 * 10 + 104 * 150 - 80 * 140);
  assert.throws(() => resolve(hat, hat.types[0].path, { hoek: 80 }), /fixed by the type/);
});
