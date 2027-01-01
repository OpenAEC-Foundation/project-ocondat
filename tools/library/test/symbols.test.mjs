import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { NAMES, SETS, SOURCE, build, components, pathPoints, readSvg } from '../import-symbols.mjs';
import { FAMILIES } from '../import-world-steel.mjs';
import { SOURCE as DECKS } from '../import-roofs.mjs';
import { boundsOf, cadNodes, component, hatchMarks, inputsOf, startOf, strokes, svgOf } from '../src/symbols.mjs';
import { flatten, read } from '../site/cad/ifccad.js';
import * as templates from '../vendor/open-pdf-studio/templates.mjs';
import { templateOf } from '../src/components.mjs';

const root = new URL('../../../library/', import.meta.url);
const near = (a, b, tolerance, text) => assert.ok(Math.abs(a - b) <= tolerance, `${text ?? ''} ${a} is not ${b}`);

test('every symbol, stamp and hatch of the source is there, once and with two names', () => {
  for (const c of SOURCE.collections) {
    const set = SETS.find((s) => s.id === c.id);
    assert.equal(set.symbols.length, Object.keys(c.symbols ?? {}).length + (c.stamps?.length ?? 0) + (c.hatches?.length ?? 0), c.id);
    assert.ok(set.group, `${c.id} has no group`);
    for (const s of set.symbols) assert.ok(s.names.nl && s.names.en && s.marks.length, `${c.id}/${s.id}`);
  }
  assert.ok(NAMES.size > 300);
});

test('the written documents are the ones the importer makes', async () => {
  const made = await build();
  for (const { file, text } of made) assert.equal(readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n'), text, file);
  assert.equal(readdirSync(new URL('shared/symbols/', root)).length, made.length);
});

test('SVG paths: curves, arcs and relative commands', () => {
  assert.deepEqual(pathPoints('M1 2h3v4l-3 0z'), [{ points: [[1, 2], [4, 2], [4, 6], [1, 6]], closed: true }]);
  const [half] = pathPoints('M0 0A5 5 0 0 1 10 0');
  for (const [x, y] of half.points) near(Math.hypot(x - 5, y), 5, 1e-9);
  assert.ok(Math.min(...half.points.map((p) => p[1])) < -4.99, 'the arc runs over the top');
  assert.deepEqual(pathPoints('M0 0Q5 10 10 0T20 0')[0].points.at(-1), [20, 0]);
  assert.ok(Math.min(...pathPoints('M0 0Q5 10 10 0T20 0')[0].points.map((p) => p[1])) < -4.9, 'the second curve mirrors the first');
});
test('SVG: transforms add up and unknown parts are refused', () => {
  const { marks } = readSvg('<svg viewBox="0 0 64 64"><g transform="translate(10 0) rotate(90)" stroke="#000"><line x1="0" y1="0" x2="5" y2="0"/></g></svg>');
  assert.deepEqual(marks[0].points, [[10, 0], [10, 5]]);
  assert.throws(() => readSvg('<svg viewBox="0 0 64 64"><use x="1"/></svg>'), /unknown element/);
  assert.throws(() => readSvg('<svg viewBox="0 0 64 64"><line x1="0" class="a"/></svg>'), /unknown attribute/);
});
test('a hatch stays within its loops and keeps its distance', () => {
  const box = [[0, 0], [100, 0], [100, 50], [0, 50]]; const hole = [[40, 10], [60, 10], [60, 40], [40, 40]];
  const lines = hatchMarks([{ angle: 0, offset: [0, 10] }], [box, hole]);
  assert.equal(lines.length, 8, 'five lines, three of them cut in two');
  for (const { points: [[a], [b]] } of lines) assert.ok(b <= 40 || a >= 60 || b - a === 100);
});

test('every component draws with its start values and with each choice', async () => {
  const all = await components();
  assert.equal(all.length, templates.listTemplates().length);
  for (const { template: id } of all) {
    const template = templateOf(templates, id);
    const start = startOf(templates, template);
    for (const p of inputsOf(templates, template)) {
      const values = p.type === 'enum' ? p.options.map((o) => o.value) : p.type === 'boolean' ? [true, false] : [];
      if (p.type === 'enum') assert.ok(values.includes(start[p.key]) && !values.includes(undefined), `${id} ${p.key} does not offer its start value ${start[p.key]}`);
      for (const value of values) {
        const { size, marks } = component(templates, template, { ...structuredClone(start), [p.key]: value });
        assert.ok(size.every((v) => v > 0 && Number.isFinite(v)), `${id} ${p.key}=${value}`);
        const [x0, y0, x1, y1] = boundsOf(marks);
        assert.ok(x0 >= -0.1 && y0 >= -0.1 && x1 <= size[0] + 0.1 && y1 <= size[1] + 0.1, `${id} ${p.key}=${value} is drawn outside its box`);
      }
    }
  }
});
test('a component is drawn to scale', () => {
  const template = templates.getTemplate('aanrecht');
  const { marks, scale } = component(templates, template, startOf(templates, template));
  const xs = marks.filter((m) => m.kind === 'line').flatMap((m) => m.points.map((p) => p[0]));
  near(((Math.max(...xs) - Math.min(...xs)) * scale * 25.4) / 72, 3000, 5);
});

test('text in a symbol cannot become markup', () => {
  const svg = svgOf({ size: [10, 10], marks: [{ kind: 'text', text: '<script>"&', at: [1, 1], height: 3, align: 'start' }] }, '<b>');
  assert.ok(!svg.includes('<script>') && !svg.includes('<b>'));
});
test('a dashed line becomes strokes that run around its corners', () => {
  assert.deepEqual(strokes({ points: [[0, 0], [10, 0]], dash: [4, 2] }).map((s) => s.points), [[[0, 0], [4, 0]], [[6, 0], [10, 0]]]);
  assert.deepEqual(strokes({ points: [[0, 0], [3, 0], [3, 5]], dash: [4, 2] }).map((s) => s.points), [[[0, 0], [3, 0], [3, 1]], [[3, 3], [3, 5]]]);
  assert.equal(strokes({ points: [[0, 0], [1, 0]] }).length, 1);
});
test('the IFCCAD drawing of a set opens in the viewer with all its marks', () => {
  for (const id of ['nen1414-fire', 'nl-stamps']) {
    const set = SETS.find((s) => s.id === id);
    const nodes = cadNodes('/x', set.name.nl, set.symbols.map((s) => ({ ...s, path: `/s/${s.id}`, name: s.names.nl })));
    const drawings = read({ header: {}, imports: [], schemas: {}, data: nodes });
    assert.ok(drawings, id);
    assert.equal(nodes.filter((n) => n.attributes['ifccad::entity']).length, set.symbols.reduce((n, s) => n + s.marks.reduce((k, m) => k + (m.kind === 'line' ? strokes(m).length : 1), 1), 0));
    assert.equal(typeof flatten, 'function');
  }
});

test('foreign steel: the mass from the sizes fits the mass in the name', () => {
  let checked = 0;
  for (const f of FAMILIES) {
    for (const { name, values: v } of f.types) {
      const [, perFoot] = /^[WSC]\d+x([\d.]+)$/.exec(name) ?? [];
      const metric = f.region === 'US' ? null : /^(?:UB|UC|PFC) \d+x\d+x(\d+)$|^\d+U[BC]([\d.]+)$|^W\d+x([\d.]+)$/.exec(name);
      const given = perFoot && f.region === 'US' ? Number(perFoot) * 1.488 : metric ? Number(metric[1] ?? metric[2] ?? metric[3]) : null;
      if (!given) continue;
      const area = 2 * v.b * v.tf + (v.h - 2 * v.tf) * v.tw + (v.r ?? 0) ** 2 * (4 - Math.PI) * (f.node === 'uShape@1' ? 0.5 : 1);
      near((area * 7850) / 1e6 / given, 1, 0.08, `${f.id} ${name}`);
      checked += 1;
    }
  }
  assert.ok(checked > 80, `only ${checked} checked`);
});
test('roof decks: the plate is as long as its strip and weighs what the maker gives', () => {
  for (const { profile: id, line, strip, cover, mass } of DECKS.decks) {
    const length = line.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - line[i][0], y - line[i][1]), 0);
    // The line is read from a drawing; 50R/1000 comes out 2.02 % longer than its strip.
    near(length / strip, 1, 0.025, id);
    for (const [t, kg] of Object.entries(mass)) near((strip * Number(t) * 7.85) / cover, kg, 0.15, `${id} ${t}`);
  }
});
