import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../src/heat.mjs';

const rect = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]];
/** Mean temperature of the cells of one conductivity that touch a point. */
function at(r, x, y, only) {
  let [sum, n] = [0, 0];
  for (let j = 0; j < r.ny; j += 1) {
    for (let i = 0; i < r.nx; i += 1) {
      const c = j * r.nx + i;
      if (!r.conductivity[c] || (only && r.conductivity[c] !== only)) continue;
      if (x >= r.xs[i] - 1e-6 && x <= r.xs[i + 1] + 1e-6 && y >= r.ys[j] - 1e-6 && y <= r.ys[j + 1] + 1e-6) { sum += r.temperature[c]; n += 1; }
    }
  }
  return sum / n;
}
const close = (found, wanted, tolerance, name) => assert.ok(Math.abs(found - wanted) <= tolerance, `${name}: ${found} is not ${wanted}`);

test('a wall of layers gives the heat flow of the hand calculation', () => {
  const r = solve({
    parts: [{ loops: rect(0, 0, 100, 500), conductivity: 0.5 }, { loops: rect(100, 0, 220, 500), conductivity: 0.04 }],
    zones: [{ x0: -10, y0: 0, x1: 0, y1: 500, temperature: 20, resistance: 0.13 }, { x0: 220, y0: 0, x1: 230, y1: 500, temperature: 0, resistance: 0.04 }],
  });
  close(r.flow[0], (20 * 0.5) / (0.13 + 0.2 + 3 + 0.04), 1e-9, 'flow');
  close(r.flow[0] + r.flow[1], 0, 1e-8, 'balance');
});

test('ISO 10211 case 1: half a square column', () => {
  const zone = (x0, y0, x1, y1, temperature) => ({ x0, y0, x1, y1, temperature, resistance: 1e-9 });
  const r = solve({ parts: [{ loops: rect(0, 0, 1000, 2000), conductivity: 1 }], zones: [zone(0, 2000, 1000, 2010, 20), zone(1000, 0, 1010, 2000, 0), zone(0, -10, 1000, 0, 0)], fine: 2, coarse: 8 });
  const table = [[9.7, 13.4, 14.7, 15.1], [5.3, 8.6, 10.3, 10.8], [3.2, 5.6, 7.0, 7.5], [2.0, 3.6, 4.7, 5.0], [1.3, 2.3, 3.0, 3.2], [0.7, 1.4, 1.8, 1.9], [0.3, 0.6, 0.8, 0.9]];
  table.forEach((row, j) => row.forEach((wanted, i) => close(at(r, 750 - i * 250, 1750 - j * 250), wanted, 0.1, `row ${j + 1}, column ${i + 1}`)));
});

test('ISO 10211 case 2: metal through insulation', () => {
  const down = (x0, y0, x1, y1) => rect(x0, -y1, x1, -y0);
  const aluminium = 230;
  const r = solve({
    parts: [[down(0, 0, 500, 6), 1.15], [down(0, 6, 500, 46), 0.029], [down(0, 6, 15, 11), 0.12], [down(0, 11, 15, 12.5), aluminium], [down(0, 12.5, 1.5, 46), aluminium], [down(0, 46, 500, 47.5), aluminium]].map(([loops, conductivity]) => ({ loops, conductivity })),
    zones: [{ x0: 0, y0: 0, x1: 500, y1: 10, temperature: 0, resistance: 0.06 }, { x0: 0, y0: -60, x1: 500, y1: -47.5, temperature: 20, resistance: 0.11 }],
    fine: 0.2, coarse: 4,
  });
  close(Math.abs(r.flow[0]), 9.5, 0.1, 'flow');
  for (const [name, x, y, wanted, only] of [['A', 0, 0, 7.1], ['B', 500, 0, 0.8], ['C', 0, 6, 7.9], ['D', 15, 6, 6.3], ['E', 500, 6, 0.8], ['F', 0, 11, 16.4, aluminium], ['G', 15, 11, 16.3, aluminium], ['H', 0, 47.5, 16.8], ['I', 500, 47.5, 18.3]]) close(at(r, x, -y, only), wanted, 0.1, name);
});
