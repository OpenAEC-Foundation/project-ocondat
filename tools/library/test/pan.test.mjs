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
