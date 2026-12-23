// Piles: the cut-off level is their zero, and the head above it goes in a later phase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve, NODE_TYPES } from '../src/engine.mjs';
import { meshOf, solidVolume, volumeOf } from '../src/geometry.mjs';
import { drawingOf, viewOf } from '../src/views.mjs';

const IDS = ['heipaal-vierkant', 'heipaal-rond', 'stalen-buispaal-voetplaat', 'stalen-buispaal-schroefpunt', 'mortelschroefpaal', 'schroefinjectiepaal'];
const file = (id) => new URL(`../../../library/nl/17-paalfundering/${id}/family.ifcx`, import.meta.url);
const families = new Map(IDS.map((id) => [id, readFamily(JSON.parse(readFileSync(file(id), 'utf8')))]));
const solidsOf = (id, type, values) => { const f = families.get(id); return resolve(f, `${f.path}/types/${type ?? f.identity.preview}`, values).solids; };
const heights = (solids) => { const z = solids.flatMap((s) => meshOf(s).points.map((p) => p[2])); return [Math.min(...z), Math.max(...z)]; };
const near = (a, b, part = 1e-6) => assert.ok(Math.abs(a - b) <= part * Math.max(1, Math.abs(b)), `${a} is not ${b}`);

test('every pile runs from its toe to its top, with the cut-off level at zero', () => {
  for (const id of IDS) {
    for (const [L, hs] of [[3000, 500], [12000, 750], [8000, 1]]) {
      const solids = solidsOf(id, undefined, { L, hs });
      const head = solids.filter((s) => s.phase);
      assert.deepEqual(head.map((s) => s.phase), [{ demolished: 'cut-off' }], id);
      const [low, high] = heights(head);
      near(low, 0); near(high, hs);
      near(heights(solids)[0], hs - L);
    }
  }
});

test('a pile driven to its level has no head, and a head longer than the pile cannot be made', () => {
  for (const id of IDS) {
    assert.ok(solidsOf(id, undefined, { hs: 0 }).every((s) => !s.phase), id);
    assert.throws(() => solidsOf(id, undefined, { L: 1000, hs: 1000 }), id);
  }
});

test('cutting off takes away exactly the concrete of the head', () => {
  const [shaft, head, ...steel] = solidsOf('heipaal-vierkant', '290x290', { L: 10000, hs: 600 });
  assert.ok(steel.length && steel.every((s) => !s.phase), 'the strands stay when the concrete goes');
  near(solidVolume(shaft), 290 * 290 * 9400);
  near(solidVolume(head), 290 * 290 * 600);
});

test('a blade has the volume of its section times its way round', () => {
  for (const [r0, r1, t, pitch, turns, count] of [[100, 160, 12, 150, 3, 1], [84, 250, 12, 160, 0.5, 2]]) {
    const { solids } = NODE_TYPES['blade@1'].run({ r0, r1, t, pitch, turns, count, z0: 0, material: 'x' }, 'blade');
    assert.equal(solids.length, count);
    for (const s of solids) {
      const exact = Math.PI * (r1 ** 2 - r0 ** 2) * t * turns;
      near(solidVolume(s), exact);
      near(volumeOf(meshOf(s, 8)), exact, 2e-3);
      near(heights([s])[1], pitch * turns + t);
    }
  }
  assert.throws(() => NODE_TYPES['blade@1'].run({ r0: 100, r1: 160, t: 12, pitch: 10, turns: 3, count: 1, z0: 0, material: 'x' }, 'blade'), /runs into itself/);
});

test('the hoops of a cage are at most the asked distance apart, inside the concrete', () => {
  for (const hb of [200, 333, 1000]) {
    const cage = solidsOf('mortelschroefpaal', 'd500', { hb }).filter((s) => s.id.startsWith('korf'));
    const hoops = cage.filter((s) => s.kind === 'sweep').map((s) => s.z0);
    assert.ok(hoops.slice(1).every((z, i) => z - hoops[i] <= hb + 1e-6), String(hb));
    assert.equal(cage.length - hoops.length, 5);
    const reach = Math.max(...cage.flatMap((s) => meshOf(s).points.map(([x, y]) => Math.hypot(x, y))));
    assert.ok(reach <= 250 - 40 + 1e-6, String(reach));
  }
});

test('the drawing shows the head as an area of its own', () => {
  const solids = solidsOf('mortelschroefpaal');
  const gone = drawingOf(solids).filter((l) => l.layer === 'demolished');
  assert.deepEqual(gone.map((l) => l.outline.map((p) => p[1])), [[0, 0, 500, 500]]);
  assert.ok(viewOf(solids, 'front').faces.some((f) => f.demolished));
  assert.ok(drawingOf(solids.filter((s) => !s.phase)).every((l) => l.layer !== 'demolished'));
});

test('the foot plates and grout shafts are those of the sources', () => {
  for (const { values } of families.get('stalen-buispaal-voetplaat').types) assert.equal(values.dv - values.d, 12);
  for (const { values: { d, dg, dp } } of families.get('schroefinjectiepaal').types) assert.ok(d < dg && dg < dp);
});

test('the strands lie evenly round the pile, with their cover, over its whole length', () => {
  for (const [id, reach] of [['heipaal-vierkant', ([x, y]) => Math.max(Math.abs(x), Math.abs(y))], ['heipaal-rond', ([x, y]) => Math.hypot(x, y)]]) {
    const f = families.get(id);
    for (const type of f.types) {
      const solids = solidsOf(id, type.id, { L: 9000 });
      const strands = solids.filter((s) => s.part?.ifc === 'IfcTendon');
      assert.equal(strands.length, type.values.n, type.id);
      near(heights(strands)[0], -8500); near(heights(strands)[1], 500);
      const points = strands.flatMap((s) => meshOf(s, 4).points);
      const wide = Math.max(...points.map(reach));
      assert.ok(wide <= type.values[id === 'heipaal-rond' ? 'd' : 'b'] / 2 - 35 + 1e-6 && wide > type.values[id === 'heipaal-rond' ? 'd' : 'b'] / 2 - 37, `${type.id}: ${wide}`);
      // Balanced round the axis, so that the prestress does not bend the pile.
      for (const i of [0, 1]) near(points.reduce((sum, p) => sum + p[i], 0) / points.length, 0);
    }
  }
});

test('a strand has about the steel of its seven wires, and a spiral the length of its wire', () => {
  const area = solidVolume(solidsOf('heipaal-vierkant', '250x250').find((s) => s.part?.ifc === 'IfcTendon')) / 3000;
  assert.ok(area > 50 && area < 60, String(area));
  for (const shape of ['square', 'round']) {
    const [s] = NODE_TYPES['spiral@1'].run({ width: 200, wire: 4, pitch: 50, z0: 0, length: 404, shape, material: 'x' }, 'spiral').solids;
    near(solidVolume(s), volumeOf(meshOf(s, 8)), 3e-3);
    near(heights([s])[1], 404);
  }
});
