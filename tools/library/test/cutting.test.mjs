import test from 'node:test';
import assert from 'node:assert/strict';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { behind, bentAlong, inCells, inTriangles, pierced, sliceOf, welded } from '../src/cutting.mjs';
import { areaOf, cellsOf, isSimple, openingOf, rectangle, rounded, spansAt, tidied, without } from '../src/contour.mjs';

const box = (x0, x1, y0, y1, z0, z1) => welded(meshOf({ kind: 'blocks', boxes: [[x0, x1, y0, y1, z0, z1]] }));
const near = (a, b, part = 1e-6) => assert.ok(Math.abs(a - b) <= Math.abs(b) * part + 1e-6, `${a} is not ${b}`);
const volume = (mesh) => volumeOf(inTriangles(mesh));
/** A body that is closed has the same volume wherever it lies; one with an open side has not. */
const closed = (mesh) => near(volume({ ...mesh, points: mesh.points.map(([x, y, z]) => [x + 9e3, y - 7e3, z + 8e3]) }), volume(mesh), 1e-5);
const slab = welded(meshOf({ kind: 'extrusion', id: 'plank', x0: 0, length: 5000, outline: [[0, 0, 0], [1196, 0, 0], [1196, 200, 0], [0, 200, 0]], holes: [150, 340, 530, 720, 910].map((y) => [[y, 100, -1], [y + 140, 100, -1]]) }));

test('a box is cut straight and at an angle, and stays closed', () => {
  const cut = behind(box(0, 100, 0, 50, 0, 20), [1, 0, 0], 30);
  near(volume(cut), 30 * 50 * 20);
  closed(cut);
  const h = Math.SQRT1_2;
  const slanted = behind(box(0, 100, 0, 100, 0, 20), [h, h, 0], 100 * h);
  near(volume(slanted), 5000 * 20);
  closed(slanted);
  assert.equal(behind(box(0, 10, 0, 10, 0, 10), [1, 0, 0], -1).faces.length, 0);
});

test('a plane through a side or a corner changes nothing it should not', () => {
  const whole = box(0, 100, 0, 50, 0, 20);
  assert.equal(behind(whole, [1, 0, 0], 100), whole);
  assert.equal(behind(whole, [1, 0, 0], 0).faces.length, 0);
});

test('the slab of these tests weighs less for its voids', () => near(volume(slab), 5000 * (1196 * 200 - 5 * 4900 * Math.PI), 0.03));

test('a slab with round voids keeps its voids where it is sawn, along and across', () => {
  const whole = volume(slab);
  const half = behind(slab, [1, 0, 0], 2500);
  near(volume(half), whole / 2, 1e-4);
  closed(half);
  // Sawn lengthwise through the third void.
  const left = behind(slab, [0, 1, 0], 600);
  const right = behind(slab, [0, -1, 0], -600);
  near(volume(left) + volume(right), whole, 1e-4);
  closed(left);
  closed(right);
  // At an angle through all of them.
  const n = [Math.cos(0.6), Math.sin(0.6), 0];
  near(volume(behind(slab, n, 1500)) + volume(behind(slab, n.map((v) => -v), -1500)), whole, 1e-4);
});

/** Every side of a face is that of exactly one other face, the other way round: nothing is open and nothing is double. */
const sealed = (mesh, text = '') => {
  const sides = new Map();
  for (const f of mesh.faces) f.forEach((a, i) => { const k = `${a} ${f[(i + 1) % f.length]}`; sides.set(k, (sides.get(k) ?? 0) + 1); });
  for (const [k, count] of sides) assert.equal(sides.get(k.split(' ').reverse().join(' ')), count, `${text} open at ${k}`);
};
const shape = [[0, 0], [5000, 0], [5000, 2000], [2300, 2000], [2300, 3500], [0, 3500]];

test('a rounded corner takes away what lies outside the circle', () => {
  const cut = inCells(box(0, 4000, 0, 3000, 0, 100), cellsOf(rounded(rectangle(4000, 3000), 1000)));
  sealed(cut);
  assert.ok(cut.faces.length < 250, `${cut.faces.length} faces`);
  near(volume(cut), (4000 * 3000 - (4 - Math.PI) * 1e6) * 100, 2e-3);
  // A hollow corner gets its curve on the other side.
  const one = areaOf(rounded(shape, 400)) - areaOf(shape);
  near(one, -(5 - 1) * (4 - Math.PI) * 0.25 * 160000, 0.02);
});

test('an outline knows when it crosses itself, and loses the corners it does not need', () => {
  assert.ok(isSimple(shape));
  assert.ok(!isSimple([[0, 0], [1000, 1000], [1000, 0], [0, 1000]]));
  assert.ok(!isSimple([[0, 0], [1000, 0]]));
  assert.deepEqual(tidied([[0, 1000], [500, 1000], [1000, 1000], [1000, 0], [1000, 0], [0, 0]]).length, 4);
  assert.deepEqual(spansAt([[0, 0], [900, 0], [900, 500], [600, 500], [600, 200], [300, 200], [300, 500], [0, 500]], 300), [[0, 300], [600, 900]]);
});

test('a shape with a hollow corner is sawn without a seam, also through round voids', () => {
  for (const [name, mesh] of [['slab', slab], ['box', box(0, 5000, 0, 1196, 0, 200)]]) {
    const outline = [[0, 0], [5000, 0], [4400, 700], [2300, 500], [2000, 1196], [0, 900]];
    const cells = cellsOf(outline);
    near(cells.reduce((sum, c) => sum + areaOf(c.map(([p]) => p)), 0), areaOf(outline));
    const cut = inCells(mesh, cells);
    sealed(cut, name);
    if (name === 'box') near(volume(cut), areaOf(outline) * 200, 1e-6);
    // The shape and what is left beside it make the whole again.
    else near(volume(cut) / volume(mesh), areaOf(outline) / (5000 * 1196), 0.03);
  }
});

test('an opening goes right through, square or round, in the middle or over the edge', () => {
  const wall = box(0, 5000, -50, 50, 0, 2600);
  const door = pierced(wall, openingOf({ at: 1000, sill: 900, width: 1000, height: 1400 }), true);
  sealed(door);
  near(volume(door), (5000 * 2600 - 1000 * 1400) * 100);
  const round = openingOf({ at: 1000, sill: 900, width: 700, round: true });
  near(areaOf(round), Math.PI * 350 * 350, 1e-9);
  for (const at of [900, -300, 4700, 2150]) for (const [name, mesh] of [['wall', wall], ['slab', slab]]) for (const o of [{ at, sill: 300, width: 600, height: 500 }, { at, sill: 850, width: 600, round: true }]) {
    const cut = pierced(mesh, openingOf(o), name === 'wall');
    sealed(cut, `${name} ${JSON.stringify(o)}`);
    assert.ok(volume(cut) < volume(mesh));
    const size = name === 'wall' ? [5000, 2600, 100] : null;
    if (size) near(volume(cut), without([rectangle(size[0], size[1])], [openingOf(o)]).reduce((sum, a) => sum + areaOf(a), 0) * size[2], 1e-5);
  }
  const whole = box(0, 500, -50, 50, 0, 100);
  assert.equal(pierced(whole, openingOf({ at: 1000, sill: 900, width: 1000, height: 1400 }), true), whole);
});

test('two openings that overlap are taken off once', () => {
  const [a, b] = [{ at: 100, sill: 100, width: 400, height: 400 }, { at: 300, sill: 300, width: 400, height: 400 }].map(openingOf);
  near(without([rectangle(1000, 1000)], [a, b]).reduce((sum, p) => sum + areaOf(p), 0), 1e6 - 2 * 160000 + 40000);
  const cut = pierced(pierced(box(0, 1000, 0, 1000, 0, 10), a), b);
  sealed(cut);
  near(volume(cut), (1e6 - 2 * 160000 + 40000) * 10);
});

test('a wall on a curve keeps its volume and its height', () => {
  const wall = bentAlong(box(0, 3000, -50, 50, 0, 2600), 2000);
  closed(wall);
  near(volume(wall), 3000 * 100 * 2600, 2e-3);
  const away = wall.points.map(([x, y]) => Math.hypot(x, y - 2000));
  near(Math.min(...away), 1950, 1e-6);
  near(Math.max(...away), 2050, 1e-6);
});

test('a cut through a slab gives its outline with the voids as holes', () => {
  const [area, ...rest] = sliceOf(slab, [1, 0, 0], 1234.5);
  assert.equal(rest.length, 0);
  assert.equal(area.length, 6);
  assert.equal(area[0].length, 4);
  const [xs, ys] = [0, 1].map((k) => area[0].map((p) => p[k]));
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [0, 1196, 0, 200]);
  assert.deepEqual(sliceOf(slab, [1, 0, 0], 9000), []);
});
