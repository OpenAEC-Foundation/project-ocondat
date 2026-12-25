// The load charts of the cranes and the lift plan that is drawn with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { documentOf } from '../import-library-parts.mjs';
import { FAMILIES } from '../import-cranes.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf } from '../src/geometry.mjs';
import { capacity, columnsOf, forModel, lengthsFor, loadOf, radiiOf, rowOf, valuesFor, withoutShapes } from '../src/load-chart.mjs';
import { LAYERS, bearing, checksOf, cornersOf, crossing, distance, feetOf, fits, gapTo, headOf, lengthFor, marksOf, overlap, pathOf, placed, planDocument, reachOf, ringsOf, roomOver, stance, tailOf } from '../src/lift-plan.mjs';

const cranes = new Map(FAMILIES.map((f) => [f.id, readFamily(JSON.parse(documentOf(f).document))]));
const near = (a, b, slack, what = '') => assert.ok(Math.abs(a - b) <= slack, `${what} ${a} is not ${b}`);

for (const [id, family] of cranes) {
  test(`${id}: the model stands at every load of its chart`, () => {
    const chart = family.loadChart;
    const own = withoutShapes(family); const type = family.types[0].path;
    const radiusAt = (values, angle) => resolve(own, type, { ...forModel(family, values), [chart.angleParameter]: angle }).values[chart.radiusParameter] / 1000;
    assert.ok(chart.source && /^https:/.test(chart.url) && chart.consulted);
    for (const column of chart.columns) {
      assert.equal(column.radii.length, column.loads.length);
      column.radii.forEach((radius, i) => {
        assert.ok(column.loads[i] > 0 && (!i || radius > column.radii[i - 1]), `${column.length} ${radius}`);
        const { values } = resolve(own, type, forModel(family, valuesFor(chart, column.length, radius, radiusAt)));
        assert.equal(capacity(chart, values).load, column.loads[i], `${column.length} m at ${radius} m`);
      });
    }
  });
}

test('between two rows and between two lengths the smallest load counts, and outside the chart none', () => {
  const chart = { lengthParameter: 'lg', radiusParameter: 'R', conditions: [{ parameter: 'werk', value: 1 }], columns: [{ length: 10, radii: [3, 4, 6], loads: [20, 22, 9] }, { length: 14, radii: [4, 6, 8], loads: [18, 10, 6] }] };
  const [short, long] = chart.columns;
  assert.equal(loadOf(short, 3.5), 20); assert.equal(loadOf(short, 4), 22); assert.equal(loadOf(short, 5), 9);
  assert.equal(loadOf(short, 6.1), null); assert.equal(loadOf(short, 2.5), null); assert.equal(rowOf(long, 8), 2);
  assert.deepEqual([columnsOf(chart, 10), columnsOf(chart, 12), columnsOf(chart, 20), columnsOf(chart, 5)], [[0], [0, 1], [], []]);
  assert.equal(capacity(chart, { lg: 12000, R: 6000, werk: 1 }).load, 9);
  assert.equal(capacity(chart, { lg: 12000, R: 6000, werk: 0 }).load, null);
  assert.deepEqual(lengthsFor(chart, 9.5, 6).map((c) => c.length), [14]);
  assert.deepEqual(radiiOf(chart), [3, 4, 6, 8]);
});

const PLAN = { crane: { x: 0, y: 0 }, turn: 0, show: 'place', around: false, load: 2.5, gear: 0.5, wide: 3, deep: 1, loadTurn: 0, pick: { x: -14, y: 0 }, place: { x: 0, y: 14 }, areas: [] };
const planFor = (id, more = {}) => { const family = cranes.get(id); const plan = { ...structuredClone(PLAN), ...more }; plan.length = more.length ?? lengthFor(plan, family.loadChart); return { family, plan, chart: family.loadChart }; };
const standsOf = ({ family, plan }) => Object.fromEntries(['pick', 'place'].map((k) => [k, stance(family, family.types[0], plan, plan[k], resolve)]));
const hookOf = (made) => made.solids.filter((s) => s.id.startsWith('haakblok'));

test('the crane turns its hook over the place of the load, whatever way the lorry stands', () => {
  for (const id of cranes.keys()) {
    for (const turn of id === 'telescoopkraan-60t' ? [0, 90, -135] : [35]) {
      const made = planFor(id, { turn });
      for (const [key, stand] of Object.entries(standsOf(made))) {
        assert.ok(stand, `${id} reaches ${key}`);
        const points = hookOf(stand.made).flatMap((s) => meshOf(s).points);
        assert.ok(points.length, id);
        const middle = [0, 1].map((i) => { const v = points.map((p) => p[i]); return (Math.min(...v) + Math.max(...v)) / 2000; });
        const at = placed(made.plan, { x: middle[0], y: middle[1] });
        near(distance(at, made.plan[key]), 0, 0.35, `${id} ${turn} ${key}`);
      }
    }
  }
});

test('a crane has its feet where its outriggers stand', () => {
  for (const id of cranes.keys()) {
    const { made } = standsOf(planFor(id)).place;
    const feet = feetOf(made);
    assert.equal(feet.length, 4, id);
    const wide = Math.max(...feet.map((f) => f.y)) - Math.min(...feet.map((f) => f.y));
    near(wide, (made.values.bs ?? made.values.bv) / 1000, 0.7, id);
    assert.ok(tailOf(made.values) > 2 && headOf(made.values) > 5, id);
  }
});

test('the circles are the rows of the chart, and the reach is the farthest that carries the load', () => {
  const { chart } = planFor('telescoopkraan-60t');
  for (const { length, radii, loads } of chart.columns) {
    const rings = ringsOf(chart, length, 3);
    assert.deepEqual(rings.map((r) => [r.radius, r.load]), radii.map((r, i) => [r, loads[i]]));
    const some = ringsOf(chart, length, 3, 4);
    assert.equal(some.at(-1).radius, radii.at(-1));
    assert.ok(some.every((r, i) => !i || r.radius - some[i - 1].radius >= 4 || some.length < 3));
    const reach = reachOf(chart, length, 3);
    if (reach) assert.ok(loadOf(chart.columns.find((c) => c.length === length), reach.to) >= 3);
  }
  assert.equal(reachOf(chart, chart.columns[0].length, 5000), null);
});

test('the shortest boom that carries the load is chosen, and a load that is too heavy fits no crane', () => {
  const { plan, chart } = planFor('telescoopkraan-60t');
  const shorter = chart.columns.filter((c) => c.length < plan.length);
  assert.ok([plan.pick, plan.place].every((p) => loadOf(chart.columns.find((c) => c.length === plan.length), distance(plan.crane, p)) >= 3));
  for (const c of shorter) assert.ok([plan.pick, plan.place].some((p) => (loadOf(c, distance(plan.crane, p)) ?? 0) < 3));
  assert.ok(fits(plan, chart));
  assert.equal(fits({ ...plan, load: 900 }, chart), false);
  assert.equal(lengthFor({ ...plan, load: 900 }, chart), null);
});

test('the load goes the short way round, or the other way when asked', () => {
  near(pathOf(PLAN).turn, -90, 1e-9);
  near(pathOf({ ...PLAN, around: true }).turn, 270, 1e-9);
  const { points } = pathOf({ ...PLAN, place: { x: 0, y: 9 } });
  near(distance(points[0], PLAN.pick), 0, 1e-9); near(distance(points.at(-1), { x: 0, y: 9 }), 0, 1e-9);
  assert.ok(points.slice(0, -1).every((p) => Math.abs(distance(p, PLAN.crane) - 14) < 1e-9));
  near(bearing({ x: 0, y: 0 }, { x: -1, y: 0 }), 180, 1e-9);
});

test('buildings: how far, and where a line crosses', () => {
  const area = { x: 10, y: 0, wide: 4, deep: 2, turn: 0 };
  assert.equal(gapTo(area, { x: 10, y: 0 }), 0); near(gapTo(area, { x: 15, y: 5 }), 5, 1e-9);
  assert.deepEqual(crossing(area, { x: 0, y: 0 }, { x: 20, y: 0 }).map((v) => Math.round(v * 100)), [40, 60]);
  assert.equal(crossing(area, { x: 0, y: 5 }, { x: 20, y: 5 }), null); assert.equal(crossing(area, { x: 0, y: 0 }, { x: 5, y: 0 }), null);
  assert.equal(overlap(area, { x: 13, y: 0, wide: 2.2, deep: 1, turn: 0 }), true); assert.equal(overlap(area, { x: 13, y: 0, wide: 1.8, deep: 1, turn: 0 }), false);
  assert.equal(overlap(area, { x: 13, y: 1.9, wide: 2.2, deep: 2.2, turn: 45 }), false, 'past the corner');
  const turned = { ...area, turn: 90 };
  near(Math.max(...cornersOf(turned).map((p) => p.y)), 2, 1e-9); near(gapTo(turned, { x: 10, y: 3 }), 1, 1e-9);
  // Boom at 45 degrees with its head 20 m up at 20 m: 8 - 0.8 m along (with the room) it is 7.2 m up.
  near(roomOver({ ...area, high: 3 }, { x: 0, y: 0 }, { x: 20, y: 0 }, { head: 20, angle: 45 }), 7.2 - 0.8 - 3, 1e-6);
  near(roomOver({ ...area, high: 3 }, { x: 0, y: 0 }, { x: 20, y: 0 }, { head: 20, angle: null }), 20 - 0.8 - 3, 1e-9);
  assert.equal(roomOver({ ...area, high: 3 }, { x: 0, y: 0 }, { x: 0, y: 20 }, { head: 20, angle: 45 }), null);
});

const reviewOf = (made) => { const stands = standsOf(made); const any = stands.place ?? stands.pick; const feet = feetOf(any.made); const tail = tailOf(any.made.values); return { stands, feet, tail, checks: checksOf(made.plan, made.chart, stands, feet, tail) }; };
test('the checks find a load too heavy, a place too far, a boom that hits and a crane too close', () => {
  const kinds = (made) => reviewOf(made).checks.filter((c) => !c.ok).map((c) => c.kind);
  const area = (more) => ({ id: 'g1', kind: 'building', name: 'A', x: 0, y: 9, wide: 6, deep: 3, high: 4, turn: 0, ...more });
  assert.deepEqual(kinds(planFor('telescoopkraan-60t')), []);
  const own = planFor('telescoopkraan-60t');
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { load: 60, length: own.plan.length })), ['load', 'load']);
  const far = reviewOf(planFor('telescoopkraan-60t', { place: { x: 0, y: 90 }, length: own.plan.length }));
  assert.equal(far.checks[1].load, null); assert.equal(far.checks[1].ok, false);
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { areas: [area({ high: 40 })] })), ['boom']);
  // A level jib passes over what lies behind the load too.
  assert.deepEqual(kinds(planFor('torenkraan-62m', { areas: [area({ y: 19, high: 60 })] })), ['boom']);
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { areas: [area({ y: 19, high: 60 })] })), []);
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { areas: [area({ y: 3, high: 1 })] })).filter((k) => k !== 'boom'), ['feet']);
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { areas: [area({ kind: 'forbidden', x: -10, y: 10, high: 0 })] })), ['forbidden']);
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { around: true, areas: [area({ kind: 'forbidden', x: -10, y: 10, high: 0 })] })), []);
  assert.deepEqual(kinds(planFor('telescoopkraan-60t', { areas: [area({ kind: 'road', y: 0, high: 0, wide: 60 })] })), []);
});

test('the drawing holds real places, and goes to IFCX in millimetres', () => {
  const made = planFor('telescoopkraan-60t', { areas: [{ id: 'g1', kind: 'building', name: 'Hal', x: 0, y: 16, wide: 20, deep: 8, high: 6, turn: 0 }] });
  const review = reviewOf(made);
  const marks = marksOf(made.plan, made.chart, { ...review, drawn: { faces: [{ outline: [[0, 0], [1000, 0], [0, 1000]] }], lines: [{ layer: 'elevation', outline: [[0, 0], [1000, 0]] }] }, scale: 200 });
  assert.ok(marks.every((m) => Object.hasOwn(LAYERS, m.layer)));
  const reach = reachOf(made.chart, made.plan.length, 3);
  assert.ok(marks.some((m) => m.kind === 'circle' && m.radius === reach.to && m.tint));
  const document = planDocument(marks, { name: 'Proef', scale: 200 });
  const text = JSON.stringify(document);
  assert.ok(!text.includes('null') && !text.includes('NaN'));
  const paths = new Set(document.data.map((n) => n.path));
  assert.equal(paths.size, document.data.length);
  const circle = document.data.find((n) => n.attributes['ifccad::geom::planarPolyline']?.vertices[0][0] === Math.round(reach.to * 1000));
  assert.deepEqual(circle.attributes['ifccad::geom::planarPolyline'].bulges, [1, 1]);
  assert.ok(text.includes('"Hal"'));
});
