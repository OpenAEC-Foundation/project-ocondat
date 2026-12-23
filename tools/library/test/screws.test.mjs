// Screws: their shape, the packages they are sold in, and the Gyproc walls and drawings that came with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES, build } from '../import-screws.mjs';
import { build as elements } from '../import-elements.mjs';
import { BLOCKS } from '../import-symbols.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { drawingOf } from '../src/views.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { areaOf, cShape } from '../src/profiles.mjs';
import { boundsOf, cadNodes } from '../src/symbols.mjs';

const family = (id) => readFamily(JSON.parse(build().find((f) => f.path.endsWith(`/${id}`)).document));
const near = (a, b, part) => assert.ok(Math.abs(a / b - 1) < part, `${a} is not ${b}`);
const closed = ({ faces }) => {
  const edges = new Set(faces.flatMap((f) => f.map((a, k) => `${a}>${f[(k + 1) % 3]}`)));
  return edges.size === faces.length * 3 && [...edges].every((e) => edges.has(e.split('>').reverse().join('>')));
};

test('the files are what the script makes', () => {
  for (const { path, document } of build()) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every screw is closed, up close and from afar, and keeps its sizes', () => {
  for (const { id } of FAMILIES) {
    const f = family(id);
    for (const type of f.types) {
      const { solids, values } = resolve(f, type.path);
      const screw = solids.find((s) => s.screw);
      for (const fine of [1, 3]) {
        const mesh = meshOf(screw, fine);
        assert.ok(closed(mesh) && volumeOf(mesh) > 0, `${id} ${type.id} at ${fine}`);
        const xs = mesh.points.map((p) => p[0]);
        assert.deepEqual([Math.min(...xs), Math.max(...xs)], [0, values.l]);
        near(Math.max(...mesh.points.map((p) => Math.hypot(p[1], p[2] - (screw.at?.[1] ?? 0)))) * 2, values.dk, 0.35);
      }
    }
  }
});

test('a screw weighs between a rod of its core and a rod of its thread', () => {
  const f = family('schroef-torx');
  const { solids: [s], values: v } = resolve(f, `${f.path}/types/5x80`);
  const rod = (d) => (Math.PI / 4) * d * d * v.l;
  const volume = volumeOf(meshOf(s, 3));
  assert.ok(volume > rod(v.di) * 0.95 && volume < rod(v.d), String(volume));
});

test('a screw is drawn with teeth, and its recess in the head', () => {
  const f = family('schroef-torx');
  const { solids, profiles } = resolve(f, `${f.path}/types/5x80`);
  const lines = drawingOf(solids, profiles);
  const side = lines.filter((l) => l.view === 'side' && l.layer !== 'axis');
  assert.ok(Math.max(...side.map((l) => l.outline.length)) > 100);
  assert.ok(lines.some((l) => l.view !== 'side' && l.outline.length === 72));
});

test('sizes that cannot be made are refused', () => {
  const f = family('schroef-torx');
  assert.throws(() => resolve(f, `${f.path}/types/5x80`, { ld: 79 }), /thread does not fit/);
  assert.throws(() => resolve(f, `${f.path}/types/5x80`, { ld: 5 }), /thread does not fit/);
});

test('a box holds strips and a strip holds screws, and each has a source', () => {
  const f = family('gipsplaatschroef-band');
  for (const type of f.types) {
    const [strip, box] = type.packages;
    assert.equal(strip.contains, type.path);
    assert.equal(box.contains, strip.path);
    assert.equal(strip.quantity * box.quantity, 1000);
  }
  for (const { id } of FAMILIES) for (const p of family(id).types.flatMap((t) => t.packages)) assert.ok(/^https:/.test(p.url) && p.consulted && p.source && p.quantity > 0, p.path);
});

test('the layers of every Gyproc wall add up to its thickness', () => {
  const f = readFamily(JSON.parse(elements().find((x) => x.path.endsWith('/metalstudwand-gyproc')).document));
  assert.equal(f.types.length, 111);
  for (const type of f.types) {
    const { profiles, values } = resolve(f, type.path);
    const ys = profiles.flatMap((p) => p.loops.flat().map(([, y]) => y));
    near(Math.max(...ys) - Math.min(...ys), values.d, 1e-9);
    assert.equal(profiles.filter((p) => p.material === 'isolatie-steenwol').length, 3 * values.isolatie, type.id);
    assert.equal(profiles.filter((p) => p.material === 'staal-thermisch-verzinkt').length, 2 * values.rijen, type.id);
  }
});

test('a cold-formed channel has the area of its strip', () => {
  // Five straights and four bends round the middle of the plate.
  const [h, b, t, c, ro] = [150, 50, 2, 10, 3];
  const strip = (h - 2 * ro) + 2 * (b - 2 * ro) + 2 * (c - ro) + 4 * (Math.PI / 2) * (ro - t / 2);
  near(areaOf(cShape({ h, b, t, c, ro, ri: ro - t })), strip * t, 1e-9);
  assert.throws(() => cShape({ h: 20, b: 50, t: 2, c: 10 }), /fit together/);
});

test('a drawing in real size stays within its box and comes out of the CAD file in that size', () => {
  for (const [key, { symbols, groups }] of Object.entries(BLOCKS)) {
    for (const s of symbols) {
      const [x0, y0, x1, y1] = boundsOf(s.marks);
      assert.ok(x0 >= 0 && y0 >= 0 && x1 <= s.size[0] + 0.01 && y1 <= s.size[1] + 0.01, `${key} ${s.id}`);
      assert.ok(groups.some((g) => g.key === s.group) && s.scale >= 1, s.id);
    }
  }
  const bath = BLOCKS.tekenblokken.symbols.find((s) => s.id === 'ligbad-1524-x-762');
  const xs = cadNodes('/x', 'x', [{ ...bath, path: '/b', name: 'b' }]).flatMap((n) => n.attributes['ifccad::geom::planarPolyline']?.vertices ?? []).map((p) => p[0]);
  near(Math.max(...xs) - Math.min(...xs), 1524, 0.001);
});
