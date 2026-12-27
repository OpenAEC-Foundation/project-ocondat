import test from 'node:test';
import assert from 'node:assert/strict';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { behind, bentAlong, inTriangles, pierced, rounded, sliceOf, welded, within } from '../src/cutting.mjs';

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

test('a rounded corner takes away what lies outside the circle', () => {
  const cut = within(box(0, 4000, 0, 3000, 0, 100), rounded(4000, 3000, 1000));
  closed(cut);
  assert.ok(cut.faces.length < 250, `${cut.faces.length} faces`);
  near(volume(cut), (4000 * 3000 - (4 - Math.PI) * 1e6) * 100, 2e-3);
});

test('an opening goes right through', () => {
  const parts = pierced(box(0, 5000, -50, 50, 0, 2600), [1000, 2000, 900, 2300]);
  assert.equal(parts.length, 4);
  near(parts.reduce((sum, m) => sum + volume(m), 0), (5000 * 2600 - 1000 * 1400) * 100);
  const whole = box(0, 500, -50, 50, 0, 100);
  assert.deepEqual(pierced(whole, [1000, 2000, 900, 2300]), [whole]);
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
