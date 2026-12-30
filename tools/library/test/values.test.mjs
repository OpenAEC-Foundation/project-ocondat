import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadLibrary } from '../build.mjs';
import { build } from '../import-materials.mjs';
import { insulating, buildUp, compose } from '../src/detail.mjs';
import { framesOf, heatOfBuildUp, leakOf, rcOf, uwOf } from '../src/thermal.mjs';
import { checkValues } from '../src/validate.mjs';

const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const documents = library.valueSources.map((s) => s.document);
const rows = (attribute) => documents.flatMap((d) => d.data).map((n) => n.attributes[attribute]).filter(Boolean);
const close = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);
const detail = (number) => library.details.find((d) => d.detail.number === number).detail;

test('the tables are the ones the script writes, and follow the rules', () => {
  for (const { file, text } of build()) assert.equal(text, readFileSync(new URL(`../../../library/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), file);
  assert.deepEqual(checkValues(documents, library.materials, library.details.map((d) => d.detail)), []);
});

test('a value without a source, or a board that does not add up, is reported', () => {
  const wrong = structuredClone(documents);
  const nodes = wrong.flatMap((d) => d.data);
  delete nodes.find((n) => n.attributes['openaec::material::grade']).attributes['openaec::material::grade'].source;
  nodes.find((n) => n.attributes['openaec::material::product']).attributes['openaec::material::product'].boards[0].resistance = 9;
  assert.equal(checkValues(wrong, library.materials).length, 2);
});

test('well known classes have their values', () => {
  const value = (name, quantity, standard = '') => rows('openaec::material::grade').find((g) => g.name === name && g.standard.includes(standard)).values.find((v) => v.quantity === quantity).value;
  assert.deepEqual([value('C20/25', 'fck'), value('C20/25', 'fck_cube'), value('S235', 'fy'), value('C24', 'fmk', '338'), value('B25', 'fcd'), value('B25', 'E'), value('QR24', 'fyd', '1962')], [20, 25, 235, 24, 15, 28500, 209]);
  for (const g of rows('openaec::material::grade').filter((r) => r.period === 'historic')) assert.match(g.url, /^https:/, g.name);
});

const MATERIALS = new Map([['wool', { conductivity: 0.04 }], ['board', { conductivity: 0.25 }]]);
test('Rc by hand: a wall without and with studs', () => {
  const layers = [{ material: 'board', thickness: 12.5 }, { material: 'wool', thickness: 200 }, { thickness: 40 }];
  close(rcOf(layers, MATERIALS).rc, 0.05 + 5 + 0.18, 1e-9);
  // 10% wood of 0.13: upper limit 1/(0.9/5.4 + 0.1/1.93846), lower limit 0.4 + 1/(0.9/5 + 0.1/1.53846).
  const r = rcOf(layers, MATERIALS, { studs: new Map([[layers[1], { width: 60, conductivity: 0.13 }]]) });
  close(r.upper, 1 / (0.9 / 5.4 + 0.1 / (0.4 + 0.2 / 0.13)), 1e-9);
  close(r.lower, 0.4 + 1 / (0.9 / 5 + 0.1 / (0.2 / 0.13)), 1e-9);
  close(r.rc, (r.upper + r.lower) / 2 - 0.17, 1e-9);
});

test('every build-up of the details has an Rc, except where both sides are outside', () => {
  // An old wall takes a thin internal insulation only, so that it stays warm enough to dry.
  // The existing facade in a renovation is an old cavity wall without insulation; only its inner leaf counts.
  // Two insulated timber-frame leaves with wool between them come to more than a facade.
  for (const { detail: d } of library.details) {
    const parts = compose(d, families);
    for (const b of d.buildUps) {
      const heat = heatOfBuildUp(b.use, buildUp(d, insulating(parts), b.id), parts, library.properties);
      if (b.use === 'outside') assert.equal(heat, null); else assert.ok(heat.rc > (b.use === 'inner-wall' || b.use === 'inner-floor' ? 0.2 : d.number.startsWith('R-') ? 1 : d.id.startsWith('verbouw-') && b.id === 'gevel' ? 0.1 : 1.5) && heat.rc < (b.use === 'inner-wall' ? 11 : 9) && heat.rc <= heat.plain + 1e-9, `${d.number} ${b.id}`);
    }
  }
});

test('Uf: the heat adds up, and a finer mesh gives the same', () => {
  for (const [number, count] of [['D-301', 1], ['D-303', 2], ['D-304', 1], ['D-502', 1]]) {
    const frames = framesOf(detail(number), families, library.properties);
    assert.equal(frames.length, count, number);
    for (const f of frames) { assert.ok(f.balance < 1e-6); assert.ok(f.Uf > 0.8 && f.Uf < 2.2, `${number} ${f.Uf}`); }
  }
  const [plain, fine] = [{}, { fine: 1, coarse: 8 }].map((mesh) => framesOf(detail('D-301'), families, library.properties, mesh)[0].Uf);
  close(plain, fine, 0.01 * fine);
});

test('Uw and the leak by hand', () => {
  // 1.0 x 1.0 m, frame 100 mm: glass 0.64 m2, frame 0.36 m2, edge 3.2 m.
  close(uwOf({ width: 1000, height: 1000, frame: 100, Ug: 1.1, Uf: 1.4, psi: 0.04 }).Uw, 0.64 * 1.1 + 0.36 * 1.4 + 3.2 * 0.04, 1e-9);
  assert.throws(() => uwOf({ width: 200, height: 1000, frame: 100, Ug: 1, Uf: 1, psi: 0 }), /no room/);
  close(leakOf({ rate: 0.36, pressure: 10 }, 10), 1, 1e-9);
  close(leakOf({ rate: 0.36, pressure: 80 }, 10), 0.25, 1e-9);
});
