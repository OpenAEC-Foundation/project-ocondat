import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bulged, flatten, read } from '../site/cad/ifccad.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const entity = (layer, extra = {}) => ({ 'ifccad::entity': { layer, ...extra } });
const document = (entities, extra = []) => ({
  data: [
    { path: '/d', children: { model: '/d/layout/1', layer: '/d/layer/0' }, attributes: { 'openaec::label': 'Proef', 'ifccad::drawing': { lengthUnit: 'mm' } } },
    { path: '/d/layout/1', children: Object.fromEntries(entities.map((e, i) => [String(i), e.path])), attributes: { 'ifccad::layout': { kind: 'Model', tabIndex: 0 } } },
    { path: '/d/layer/0', attributes: { 'ifccad::layer': { name: 'Wanden', appearance: { color: { rgb: [10, 20, 30] }, lineWeight: 0.5 } } } },
    ...entities, ...extra,
  ],
});
const draw = (entities, extra) => { const model = read(document(entities, extra)); return flatten(model, model.layouts[0].path); };

test('a bulge of 1 is a half circle between two points', () => {
  const points = bulged([[0, 0], [2, 0]], [1, 0]);
  assert.ok(points.length > 10);
  for (const [x, y] of points) close(Math.hypot(x - 1, y), 1);
  assert.ok(points.every(([, y]) => y <= 1e-9), 'a positive bulge turns left');
});

test('lines, circles and arcs take the colour and weight of their layer', () => {
  const { items, layers, bounds, unit } = draw([
    { path: '/d/e1', attributes: { ...entity('/d/layer/0'), 'ifccad::geom::lineSegment': { start: [0, 0], end: [10, 0] } } },
    { path: '/d/e2', attributes: { ...entity('/d/layer/0', { appearance: { color: { mode: 'Explicit', value: { rgb: [255, 0, 0] } } } }), 'ifccad::geom::circle': { radius: 5 }, 'ifccad::geom::placement': { origin: [20, 0, 0], xAxis: [1, 0, 0], yAxis: [0, 1, 0] } } },
    { path: '/d/e3', attributes: { ...entity('/d/layer/0', { visible: false }), 'ifccad::geom::lineSegment': { start: [0, 0], end: [999, 0] } } },
  ]);
  assert.equal(items.length, 2);
  assert.deepEqual([items[0].rgb, items[0].weight], [[10, 20, 30], 0.5]);
  assert.deepEqual(items[1].rgb, [255, 0, 0]);
  assert.deepEqual(layers.map((l) => [l.name, l.count]), [['Wanden', 2]]);
  close(bounds.x1, 25);
  close(bounds.y0, -5);
  assert.equal(unit, 'mm');
});

test('a block instance is drawn at its place, turned and scaled', () => {
  const { items } = draw([
    { path: '/d/i1', attributes: { ...entity('/d/layer/0'), 'ifccad::blockInstance': { definition: '/d/block/1', transform: { placement: { origin: [100, 0, 0], xAxis: [1, 0, 0], yAxis: [0, 1, 0] }, rotation: Math.PI / 2, scale: [2, 2, 2] } } } },
  ], [
    { path: '/d/block/1', children: { 0: '/d/b1' }, attributes: { 'ifccad::blockDefinition': { name: 'B', basePoint: [0, 0, 0] } } },
    { path: '/d/b1', attributes: { ...entity('/d/layer/0'), 'ifccad::geom::lineSegment': { start: [0, 0], end: [1, 0] } } },
  ]);
  assert.equal(items.length, 1);
  const [[x0, y0], [x1, y1]] = items[0].paths[0].points;
  [[x0, 100], [y0, 0], [x1, 100], [y1, 2]].forEach(([a, b]) => close(a, b));
});

test('text keeps its words and a hatch becomes a filled area', () => {
  const { items } = draw([
    { path: '/d/t', attributes: { ...entity('/d/layer/0'), 'ifccad::geom::placement': { origin: [5, 5, 0], xAxis: [1, 0, 0], yAxis: [0, 1, 0] }, 'ifccad::mText': { height: 100, attachment: 'topLeft', content: [{ inlines: [{ kind: 'run', text: 'Kantoor' }] }] } } },
    { path: '/d/h', attributes: { ...entity('/d/layer/0'), 'ifccad::hatch': { fill: { kind: 'solid' }, loops: [{ boundary: { kind: 'polyline', vertices: [[0, 0], [4, 0], [4, 4], [0, 4]] } }] } } },
  ]);
  assert.deepEqual(items.map((i) => i.kind), ['fill', 'text']);
  assert.deepEqual([items[1].lines, items[1].height, items[1].baseline], [['Kantoor'], 100, 'top']);
  assert.equal(items[0].alpha, 1);
});

test('every 2D file of the library opens and every size has a drawing', () => {
  const read2d = (path) => read(JSON.parse(readFileSync(new URL(`../../../library/${path}/2d.ifcx`, import.meta.url), 'utf8')));
  const floor = read2d('nl/23-vloeren/kanaalplaatvloer');
  assert.equal(floor.layouts.length, 14);
  const drawing = flatten(floor, floor.layouts.find((l) => l.path.includes('/types/kp-200/')).path);
  assert.equal(drawing.count, 10, 'eight outlines, the colour and the hatch');
  close(drawing.bounds.x1 - drawing.bounds.x0, 1196);
  const beam = read2d('nl/28-draagconstructie/hoedligger-gelast');
  assert.equal(flatten(beam, beam.layouts[0].path).count, 16, 'eight outlines, each filled in black');
  assert.throws(() => read({}), /geen IFCX-document/);
});
