import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { familiesOf, linesOver } from '../src/hatch.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { STANDARDS, build, hatches } from '../import-standards.mjs';
import { flatten, read } from '../site/cad/ifccad.js';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const precast = hatches().find((h) => h.key === 'nen47-6');

test('the hatch of precast concrete is lines at 45 degrees, 1.97 mm apart on paper', () => {
  assert.equal(precast.names.nl, 'gewapend beton, prefab');
  assert.deepEqual(familiesOf(precast), [{ angle: 45, base: [0, 0], spacing: 1.96875, width: 0.1429 }]);
});

test('a hatch with dots or areas has no line families', () => {
  assert.equal(familiesOf(hatches().find((h) => h.key === 'nen47-26')), null);
  assert.equal(familiesOf({ tile: [2, 2], angle: 0, scale: [1, 1], marks: [{ kind: 'line', points: [[0, 0], [1, 0]] }] }), null, 'a line that stops inside the tile');
});

test('hatch lines cover a rectangle at their spacing and direction', () => {
  const lines = linesOver([{ angle: 90, base: [0, 0], spacing: 2 }], { x0: 0, y0: 0, x1: 10, y1: 4 });
  assert.ok(lines.length >= 5);
  for (const [[x1], [x2]] of lines) { close(x1, x2); close(Math.round(x1 / 2) * 2, x1); }
  const box = { x0: 0, y0: 0, x1: 100, y1: 100 };
  const count = (scale) => linesOver([{ angle: 0, base: [0, 0], spacing: 1 }], box, scale).length;
  assert.ok(count(10) < count(1) / 5, 'ten times as far apart at a ten times larger scale');
});

test('the standards file is the one in the library and holds every hatch', () => {
  const text = build();
  assert.equal(text, library('shared/standards/hatches.ifcx'));
  const { data } = JSON.parse(text);
  assert.deepEqual(data.filter((n) => n.attributes['openaec::hatchstandard']).map((n) => n.attributes['openaec::hatchstandard'].key), STANDARDS.map((s) => s.key));
  const stored = data.filter((n) => n.attributes['openaec::library::hatch']);
  assert.equal(stored.length, 96);
  assert.equal(stored.filter((n) => n.attributes['openaec::library::hatch'].families).length, 61);
  assert.ok(data[0].attributes['openaec::library::provenance'].sources.every((s) => s.consulted));
});

test('a precast floor carries the precast hatch into its IFCCAD drawing', () => {
  const family = readFamily(JSON.parse(library('nl/23-vloeren/kanaalplaatvloer/family.ifcx')));
  const type = family.types.find((t) => t.id === 'kp-200');
  assert.equal(resolve(family, type.path).profiles[0].hatch.key, 'nen47-6');
  const drawing = JSON.parse(library('nl/23-vloeren/kanaalplaatvloer/2d.ifcx'));
  const hatch = drawing.data.find((n) => n.path.includes('/types/kp-200/') && n.attributes['ifccad::hatch']?.fill.name).attributes['ifccad::hatch'];
  assert.equal(hatch.fill.name, 'nen47-6');
  // Drawn for a scale of 1:10.
  close(hatch.fill.families[0].offset[1], 19.6875);
  close(hatch.fill.families[0].angle, Math.PI / 4);
  assert.equal(hatch.loops.length, 8, 'the outline and seven cores');
  const model = read(drawing);
  const shown = flatten(model, model.layouts.find((l) => l.path.includes('/types/kp-200/')).path);
  assert.deepEqual(shown.items.map((i) => i.kind).filter((k) => k === 'pattern').length, 1);
  close(shown.items.find((i) => i.kind === 'pattern').families[0].spacing, 19.6875);
});

test('the drawing standard is the one in the library, in the form Open BIM Suite gives it', async () => {
  const { buildDrawing } = await import('../import-standards.mjs');
  const text = buildDrawing();
  assert.equal(text, library('shared/standards/drawing.ifcx'));
  const { data } = JSON.parse(text);
  const count = (attribute) => data.filter((n) => n.attributes[attribute]).length;
  assert.deepEqual(['linestyle', 'pen', 'line', 'textstyle', 'kind'].map((k) => count(`openaec::drawing::${k}`)), [15, 9, 11, 5, 20]);
  const source = JSON.parse(readFileSync(new URL('../sources/open-bim-suite/drawing-standard-nl.json', import.meta.url), 'utf8'));
  for (const node of source.data) {
    for (const [attribute, value] of Object.entries(node.attributes)) {
      if (attribute.startsWith('openaec::drawing::')) assert.ok(data.some((n) => JSON.stringify(n.attributes[attribute]) === JSON.stringify(value)), `${attribute} ${value.key}`);
    }
  }
  const hidden = data.find((n) => n.attributes['openaec::drawing::line']?.key === 'hidden').attributes['openaec::drawing::line'];
  assert.deepEqual([hidden.pen, hidden.pattern], ['0.18', 'dashed']);
  assert.ok(data.every((n) => /^\/library\/shared\/standards\/drawing\/nl(\/[a-z0-9-]+)*$/.test(n.path)), 'readable paths');
});
