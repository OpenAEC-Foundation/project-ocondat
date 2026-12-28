import assert from 'node:assert/strict';
import test from 'node:test';
import { SERIES } from '../import-steel-ipe.mjs';

test('the sizes of IPE A and IPE O give the mass in the table', () => {
  for (const { name, rows } of SERIES) for (const [size, h, b, tw, tf, r, mass] of rows) {
    const area = 2 * b * tf + (h - 2 * tf) * tw + (4 - Math.PI) * r * r;
    assert.ok(Math.abs(area * 0.00785 - mass) / mass < 0.012, `${name} ${size}: ${(area * 0.00785).toFixed(1)} and ${mass}`);
  }
});
