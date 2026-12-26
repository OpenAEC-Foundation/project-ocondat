import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hangs, upSlope } from '../src/battens.mjs';

const tile = { length: 420, thickness: 14, least: 320, most: 350 };

test('tiles overlap by their length less the batten spacing', () => {
  for (const lath of [320, 350]) {
    const s = upSlope(tile, lath);
    assert.equal(s.overlap, 420 - lath);
    assert.deepEqual(s.hooks, [0, lath, 2 * lath]);
    assert.equal(s.head - s.foot, 420 - lath);
  }
});

test('the foot of a tile rests on the tile below it', () => {
  const { tiles, foot } = upSlope(tile, 340);
  // The top of the lower tile at the place where the upper one ends.
  const [low, up] = tiles;
  const [a, b] = [low.at(-1), low.at(-2)];
  const top = a[1] + ((b[1] - a[1]) * (foot - a[0])) / (b[0] - a[0]);
  assert.ok(Math.abs(up[0][1] - top) < 0.01);
});

test('only a tile that hangs on battens has this section', () => {
  assert.equal(hangs({ l: 420, b: 260 }), null);
  assert.equal(hangs({ l: 300, lmin: 320, lmax: 340 }), null);
  assert.deepEqual(hangs({ l: 420, t: 14, lmin: 320, lmax: 350 }), tile);
  assert.equal(hangs({ l: 420, lmin: 320, lmax: 350 }, { shape: { tile: { thickness: 12 } } }).thickness, 12);
});
