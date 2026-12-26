// The files a visitor makes on the page: drawing and model in the formats of other programs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { classify } from '../src/classes.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { colladaOf, drawingCommands, ifccadOf, modelCommands, pdfOf, sheetOf, svgOf } from '../src/export.mjs';
import { sectionStyle } from '../src/hatch.mjs';
import { levelsOf, shownAt } from '../src/level.mjs';

const root = new URL('../../../library/nl/', import.meta.url);
const read = (path) => readFamily(JSON.parse(readFileSync(new URL(`${path}/family.ifcx`, root), 'utf8')));
const look = { title: 'Proef', colourOf: () => ({ colour: [0.5, 0.5, 0.5], opacity: 1 }), materialName: (id) => id };
const made = (path, values) => {
  const family = read(path);
  const result = resolve(family, family.types[0].path, values);
  const style = sectionStyle(family, result.values ?? {}, new Map(), new Map());
  return { family, result, style, sheet: sheetOf(result, style, { number: String }) };
};

test('a drawing has its sizes in SVG and PDF', () => {
  const { sheet } = made('28-draagconstructie/ligger-ipe');
  const svg = svgOf(sheet, { title: 'IPE 80' });
  assert.match(svg, /width="[\d.]+mm"/);
  assert.match(svg, />46</);
  assert.match(svg, />80</);
  const pdf = pdfOf(sheet, { title: 'IPE (80)', rows: ['OpenAEC'], scaleText: 'Schaal', number: String });
  const text = typeof pdf === 'string' ? pdf : Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.match(text, /IPE \\\(80\\\)/);
  assert.match(text, /%%EOF\s*$/);
});

test('sizes that are filled in come into the files', () => {
  const beam = made('28-draagconstructie/ligger-ipe');
  const free = beam.family.parameters.find((p) => p.role !== 'fixed' && p.unit === 'mm' && !beam.family.formulas.some((f) => f.parameter === p.name));
  const longer = made('28-draagconstructie/ligger-ipe', { [free.name]: beam.result.values[free.name] * 1.5 });
  assert.notEqual(modelCommands(longer.result.solids, look), modelCommands(beam.result.solids, look));
});

test('the commands for DWG keep to their form', () => {
  const { sheet, result } = made('66-transport/roltrap');
  for (const line of drawingCommands(sheet).split('\n').filter(Boolean)) {
    assert.match(line, /^[LYPFHT] /);
    assert.doesNotMatch(line, /NaN|undefined|Infinity/);
  }
  const model = modelCommands(result.solids, look).split('\n').filter(Boolean);
  assert.ok(model.some((l) => l.startsWith('M ')));
  assert.ok(model.every((l) => !/NaN|undefined|Infinity/.test(l)));
});

test('the model for sketching is in millimetres with Z up', () => {
  const { result } = made('57-luchtbehandeling/bocht-rond');
  const dae = colladaOf(result.solids, look);
  assert.match(dae, /<up_axis>Z_UP<\/up_axis>/);
  assert.match(dae, /meter="0?\.001"/);
  assert.doesNotMatch(dae, /NaN|undefined/);
});

test('a drawing of its own as IFCCAD', () => {
  const { family, result, style } = made('28-draagconstructie/ligger-ipe');
  const type = family.types[0];
  const document = JSON.parse(ifccadOf(result, style, { path: type.path, name: type.name, version: '1.0.0', date: '2026-01-01', values: { h: 80 } }));
  assert.equal(document.header.timestamp, '2026-01-01T00:00:00Z');
  assert.equal(document.data[0].path.startsWith(type.path), true);
  assert.deepEqual(document.data[0].attributes['openaec::library::values'], { h: 80 });
});

test('a lower level of detail draws less in the same room', () => {
  const { family, result } = made('66-transport/roltrap');
  const levels = levelsOf(family.identity.lod, result.solids);
  assert.equal(levels.at(-1), family.identity.lod);
  const counts = levels.map((l) => shownAt(result.solids, l).length);
  assert.equal(counts[0], 1);
  assert.deepEqual(counts, [...counts].sort((a, b) => a - b));
  assert.equal(counts.at(-1), result.solids.length);
});

test('a component that can sit anywhere has the code of its usual place, with the reason', () => {
  const codes = classify('nl-schroef-torx', [{ system: 'NL-SfB 2005', reason: 'x' }], { category: 'fasteners' });
  assert.deepEqual(codes.map((c) => [c.system, c.code, Boolean(c.reason)]).slice(0, 2), [['NL-SfB 2005', '28.11', true], ['STABU-Element', '28.11.11', true]]);
  const crane = classify('nl-telescoopkraan-50t', [{ system: 'NL-SfB 2005', reason: 'x' }], { category: 'site' });
  assert.deepEqual(crane.map((c) => c.code), [undefined, '0.21']);
  assert.equal(classify('nl-bekisting', [{ system: 'NL-SfB 2005', reason: 'x' }], { category: 'parts', isPart: true })[1].code, '0.2');
});
