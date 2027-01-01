// Every size of every screw as a mesh, dealt over several test files that run beside each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../import-screws.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const HANDS = 4;
const closed = ({ faces }) => {
  const edges = new Set(faces.flatMap((f) => f.map((a, k) => `${a}>${f[(k + 1) % 3]}`)));
  return edges.size === faces.length * 3 && [...edges].every((e) => edges.has(e.split('>').reverse().join('>')));
};

export function dealt(hand) {
  test(`every screw is closed, up close and from afar, and keeps its sizes, part ${hand + 1} of ${HANDS}`, () => {
    const all = build().flatMap(({ document }) => { const f = readFamily(JSON.parse(document)); return f.types.map((type) => [f, type]); });
    for (const [f, type] of all.filter((_, i) => i % HANDS === hand)) {
      const { solids, values } = resolve(f, type.path);
      const screw = solids.find((s) => s.screw);
      for (const fine of [1, 3]) {
        const mesh = meshOf(screw, fine);
        assert.ok(closed(mesh) && volumeOf(mesh) > 0, `${type.path} at ${fine}`);
        const xs = mesh.points.map((p) => p[0]);
        const [least, most] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b))];
        assert.deepEqual([least, most], [0, values.l], type.path);
        const wide = 2 * mesh.points.reduce((r, p) => Math.max(r, Math.hypot(p[1], p[2] - (screw.at?.[1] ?? 0))), 0);
        assert.ok(Math.abs(wide / values.dk - 1) < 0.35, `${type.path} is ${wide} wide`);
      }
    }
  });
}
