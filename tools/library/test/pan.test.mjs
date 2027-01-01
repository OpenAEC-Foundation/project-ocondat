import test from 'node:test';
import assert from 'node:assert/strict';
import { panFrom, panOf } from '../src/pan.mjs';

const extent = (solids) => { const p = solids.flatMap((s) => s.points ?? s.vertices); return [0, 1, 2].map((k) => { const v = p.map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; }); };
/** Every edge of a closed skin belongs to two faces that run along it in opposite directions. */
const loose = ({ faces }) => { const edges = new Map(); for (const f of faces) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; edges.set(`${a} ${b}`, (edges.get(`${a} ${b}`) ?? 0) + 1); }); return [...edges].filter(([key, n]) => { const [a, b] = key.split(' '); return edges.get(`${b} ${a}`) !== n; }).length; };

for (const form of ['wave', 'roll', 'troughs', 'flat', 'double']) {
  test(`a ${form} tile has its sizes and a closed skin`, () => {
    const tile = { form, width: 260, length: 410, cover: 205, height: 65, thickness: 13, lath: [320, 350] }; const solids = panFrom(tile); const [x, y] = extent(solids);
    assert.ok(Math.abs(x[1] - x[0] - 260) < 3, `width ${x}`); assert.ok(Math.abs(y[1] - y[0] - 410) < 3, `length ${y}`);
    for (const s of solids) assert.equal(loose(s), 0, s.id);
    assert.ok(extent(panFrom(tile, { side: 'links' }))[2][0] < extent(solids)[2][0] - 40, 'a verge tile hangs down at its side');
  });
}
test('a plain tile is flat, and a tile that cannot be is refused', () => {
  const [x, y, z] = extent(panFrom({ form: 'leipan', width: 165, length: 270, cover: 165, height: 13, thickness: 13, lath: [80, 110] })); assert.ok(x[1] - x[0] <= 166 && y[1] - y[0] <= 271 && z[1] - z[0] < 40);
  assert.throws(() => panOf({ b: 200, l: 400, c: 210, lath: 300, t: 13, h: 50 }, { form: 'wave' }), /within its sizes/); assert.throws(() => panOf({ b: 200, l: 400, c: 180, lath: 300, t: 13, h: 50 }, { form: 'x' }), /Unknown form/);
});

/** Where a line along x at (y, z) runs through the solids, as pairs of in and out. */
const across = (solids, y, z) => {
  const at = solids.flatMap(({ points, faces }) => faces.flatMap(([a, b, c]) => {
    const [p, q, r] = [points[a], points[b], points[c]]; const d = (q[1] - p[1]) * (r[2] - p[2]) - (r[1] - p[1]) * (q[2] - p[2]); if (Math.abs(d) < 1e-9) return [];
    const [u, v] = [((y - p[1]) * (r[2] - p[2]) - (r[1] - p[1]) * (z - p[2])) / d, ((q[1] - p[1]) * (z - p[2]) - (y - p[1]) * (q[2] - p[2])) / d]; return u < 0 || v < 0 || u + v > 1 ? [] : [p[0] + u * (q[0] - p[0]) + v * (r[0] - p[0])];
  })).sort((a, b) => a - b);
  return [at[0], at[1], at.at(-2), at.at(-1)];
};
const EDGES = { schuin: {}, trap: { style: 'trap', notch: 95 }, overstek: { overhang: 60, rib: 14 } };
for (const [name, edge] of Object.entries(EDGES)) test(`the side of a verge tile (${name}) falls outside that of the tile below`, () => {
  for (const form of ['wave', 'roll', 'troughs', 'flat']) {
    const tile = { form, width: 260, length: 410, cover: 205, height: 65, thickness: 13, lath: [320, 350] };
    for (const kind of ['links', 'rechts']) {
      const solids = panFrom(tile, { verge: { kind, wide: 260, foot: 95, head: 65, ...edge } }); const [x, , z] = extent(solids);
      for (const s of solids) assert.equal(loose(s), 0, `${form} ${kind} ${s.id}`);
      assert.ok(Math.abs(x[1] - x[0] - 260) < 3 && Math.abs(z[0] + 95) < 2, `${form} ${kind}: ${x} ${z}`);
      for (const lath of tile.lath) for (const y of [52.3, 54.1]) for (const deep of [-20, -45]) {
        const [upper, lower] = [across(solids, y, deep), across(solids, y + lath, deep)]; const gap = kind === 'links' ? lower[0] - upper[1] : upper[2] - lower[3];
        assert.ok(gap > 0, `${form} ${kind}: ${gap} mm at ${lath}`);
      }
    }
  }
});
test('a bent tile keeps its skin closed, with and without a side', () => {
  const tile = { form: 'roll', width: 255, length: 322, cover: 225, height: 39, thickness: 12, lath: [235, 260] };
  for (const bend of [{ above: 225, below: 100, angle: 135, radius: 70, flat: 'kop' }, { above: 300, below: 60, angle: 70, radius: 40, flat: 'voet' }]) for (const verge of [undefined, { kind: 'links', wide: 258, foot: 92, head: 65 }, { kind: 'rechts', wide: 255, foot: 92, head: 65 }]) {
    const solids = panFrom(tile, { bend, verge }); for (const s of solids) assert.equal(loose(s), 0, `${bend.flat} ${verge?.kind}`);
    if (verge) assert.ok(extent(solids)[2][0] < -85, `${bend.flat} ${verge.kind}: the side hangs down`);
  }
});
