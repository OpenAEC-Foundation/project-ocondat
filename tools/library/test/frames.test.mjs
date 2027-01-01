import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { drawingOf } from '../src/views.mjs';
import { meshOf, solidVolume, volumeOf } from '../src/geometry.mjs';
import { build } from '../import-frames.mjs';
import { writes } from '../src/replaced.mjs';

const families = build().map(({ document }) => readFamily(JSON.parse(document)));
const family = (id) => families.find((f) => f.identity.id === `nl-${id}`);
const box = (solids) => [0, 1, 2].map((i) => { const v = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...v), Math.max(...v)]; });
const near = (a, b, slack = 1e-6) => assert.ok(Math.abs(a - b) < slack, `${a} is not ${b}`);

test('the files in the library are the ones the script makes', () => {
  for (const { path, document } of build()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../..${path}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document, path);
});

test('every part is closed and faces outwards', () => {
  for (const f of families) for (const type of f.types) {
    const { solids } = resolve(f, type.path);
    for (const s of solids) {
      const mesh = meshOf(s);
      assert.ok(volumeOf(mesh) > 0, `${type.path} ${s.id}`);
      const edges = new Map();
      for (const t of mesh.faces) t.forEach((a, k) => { const b = t[(k + 1) % 3]; edges.set(`${a},${b}`, (edges.get(`${a},${b}`) ?? 0) + 1); });
      for (const key of edges.keys()) assert.ok(edges.has(key.split(',').reverse().join()), `${s.id} is open`);
    }
  }
});

test('a curtain wall measures its grid plus one profile, with a pane in every bay', () => {
  const wall = family('vliesgevel-schuco-fw50');
  const { solids, values } = resolve(wall, wall.types.find((t) => t.id === '3x2-1500x1500').path);
  assert.deepEqual([values.W, values.H], [4550, 3050]);
  const [x, y, z] = box(solids);
  near(x[0], 0); near(x[1], 4550); near(z[0], 0); near(z[1], 3050);
  near(y[1] - y[0], 190);
  assert.equal(solids.filter((s) => s.id.startsWith('stijl')).length, 4);
  assert.equal(solids.filter((s) => s.id.startsWith('regel')).length, 9);
  assert.equal(solids.filter((s) => s.id.startsWith('buitenruit')).length, 6);
  const fin = resolve(wall, wall.types.find((t) => t.id === '3x2-1500x1500-vin').path);
  near(box(fin.solids)[1][0], -105);
  assert.equal(fin.solids.length, solids.length);
});

test('mitred frames fill their size and lose nothing in the corners', () => {
  for (const id of ['raam-vast-reynaers-sl38', 'raam-binnen-reynaers-sl38', 'deur-binnen-reynaers-sl38', 'deur-buiten-reynaers-sl38']) {
    const f = family(id);
    for (const type of f.types) {
      const { solids, values } = resolve(f, type.path);
      const [x, , z] = box(solids);
      near(x[0], 0, 0.01); near(x[1], values.b, 0.01); near(z[0], 0, 0.01); near(z[1], values.h, 0.01);
    }
  }
  const fixed = family('raam-vast-reynaers-sl38');
  const { solids } = resolve(fixed, fixed.types[0].path);
  // Pappus for a ring of straight sides: a mitred member is as long as at its centre of gravity.
  const outline = solids[0].outline;
  const [area, moment] = outline.reduce(([a, m], [x1, y1], i) => { const [x2, y2] = outline[(i + 1) % outline.length]; const c = x1 * y2 - x2 * y1; return [a + c / 2, m + ((x1 + x2) * c) / 6]; }, [0, 0]);
  near(solidVolume(solids[0]), area * (1500 - 48 - (2 * moment) / area), 1);
});

test('the glass lies in the rebate and does not touch the profiles', () => {
  const inside = (outline, [px, py]) => outline.reduce((odd, [x1, y1], i) => { const [x2, y2] = outline[(i + 1) % outline.length]; return (y1 > py) !== (y2 > py) && px < ((x2 - x1) * (py - y1)) / (y2 - y1) + x1 ? !odd : odd; }, false);
  for (const f of families) for (const type of f.types) {
    const { solids } = resolve(f, type.path);
    const struts = solids.filter((s) => s.kind === 'strut' && s.axis === 'z');
    for (const pane of solids.filter((s) => s.material === 'glas')) for (const s of struts) {
      for (const x of [pane.x0, pane.x1]) for (const y of [pane.y0 + 0.5, (pane.y0 + pane.y1) / 2, pane.y1 - 0.5]) assert.ok(!inside(s.outline, [(x - s.at) * s.side, y]), `${type.path}: ${pane.id} in ${s.id}`);
    }
  }
});

test('the drawing shows the front with its real size and a section under it', () => {
  const f = family('raam-vast-reynaers-sl38');
  const { solids, profiles } = resolve(f, f.types.find((t) => t.id === '1800x1500-2').path);
  const lines = drawingOf(solids, profiles);
  const front = lines.filter((l) => l.view === 'front').flatMap((l) => l.outline);
  near(Math.max(...front.map((p) => p[0])) - Math.min(...front.map((p) => p[0])), 1800, 0.01);
  near(Math.max(...front.map((p) => p[1])) - Math.min(...front.map((p) => p[1])), 1500, 0.01);
  assert.equal(lines.filter((l) => l.layer === 'section').length, 3);
  assert.equal(lines.filter((l) => l.layer === 'glass').length, 4);
});

test('a double door has a middle post and two leaves of glass', () => {
  for (const id of ['deur-binnen-reynaers-sl38', 'deur-buiten-reynaers-sl38']) {
    const f = family(id);
    const [single, double] = ['1000x2300', '1800x2300-dubbel'].map((t) => resolve(f, f.types.find((x) => x.id === t).path).solids);
    assert.equal(double.length - single.length, 2);
    assert.ok(double.some((s) => s.id === 'middenstijl') && !single.some((s) => s.id === 'middenstijl'));
  }
});
