import test from 'node:test';
import assert from 'node:assert/strict';
import { areaOf, circleHollow, iShape, lShape, rectangle, rectangleHollow, solidCircle, tShape, uShape } from '../src/profiles.mjs';

const near = (actual, expected, tolerance) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected} ± ${tolerance}`);
};
const mass = (loops) => (areaOf(loops) * 7850) / 1e6;

test('area of a parallel I-shape equals the textbook formula', () => {
  const [h, b, tw, tf, r] = [190, 200, 6.5, 10, 18];
  near(areaOf(iShape({ h, b, tw, tf, r })), 2 * b * tf + (h - 2 * tf) * tw + (4 - Math.PI) * r * r, 1e-6);
});

test('mass per metre matches published values within 1.5%', () => {
  // Reference masses in kg/m as published by Bouwen met Staal.
  const cases = [
    ['HEA 200', iShape({ h: 190, b: 200, tw: 6.5, tf: 10, r: 18 }), 42.3],
    ['HEM 300', iShape({ h: 340, b: 310, tw: 21, tf: 39, r: 27 }), 238],
    ['IPE 200', iShape({ h: 200, b: 100, tw: 5.6, tf: 8.5, r: 12 }), 22.4],
    ['INP 200', iShape({ h: 200, b: 90, tw: 7.5, tf: 11.3, r: 7.5, r2: 4.5, slope: 14 }), 26.2],
    ['UNP 200', uShape({ h: 200, b: 75, tw: 8.5, tf: 11.5, r: 11.5, r2: 6, slope: 8 }), 25.3],
    ['UPE 200', uShape({ h: 200, b: 80, tw: 6, tf: 11, r: 13 }), 22.8],
  ];
  for (const [name, loops, published] of cases) near(mass(loops) / published, 1, 0.015, name);
});

test('other shapes give their known areas', () => {
  near(areaOf(circleHollow({ d: 168.3, t: 8 })), (Math.PI / 4) * (168.3 ** 2 - 152.3 ** 2), 1e-6);
  near(areaOf(rectangle({ b: 40, h: 4 })), 160, 1e-9);
  near(areaOf(solidCircle({ d: 8 })), Math.PI * 16, 1e-9);
  near(areaOf(rectangleHollow({ h: 100, b: 100, t: 5, ro: 0, ri: 0 })), 100 * 100 - 90 * 90, 1e-9);
  near(areaOf(rectangleHollow({ h: 100, b: 100, t: 5, ro: 7.5, ri: 5 })), 10000 - (4 - Math.PI) * 56.25 - (8100 - (4 - Math.PI) * 25), 1e-6);
  near(areaOf(lShape({ h: 100, b: 100, t: 10, r: 12, r2: 6 })), 1920, 20);
  near(areaOf(tShape({ h: 50, b: 50, tw: 6, tf: 6, r: 6, r2: 3, r3: 2 })), 50 * 6 + 44 * 6 + 20, 15);
});

test('profiles are centred on their bounding box and run counter-clockwise', () => {
  for (const loops of [uShape({ h: 200, b: 75, tw: 8.5, tf: 11.5, r: 11.5 }), lShape({ h: 80, b: 40, t: 6, r: 6 })]) {
    const xs = loops[0].map((p) => p[0]);
    const ys = loops[0].map((p) => p[1]);
    near(Math.min(...xs) + Math.max(...xs), 0, 1e-9);
    near(Math.min(...ys) + Math.max(...ys), 0, 1e-9);
    assert.ok(areaOf(loops) > 0);
  }
});

test('impossible sizes are errors', () => {
  assert.throws(() => iShape({ h: 100, b: 100, tw: 6, tf: 60, r: 0 }), /do not fit/);
  assert.throws(() => circleHollow({ d: 20, t: 10 }), /too thick/);
  assert.throws(() => lShape({ h: 0, b: 10, t: 1 }), /larger than 0/);
  assert.throws(() => iShape({ h: 100, b: 50, tw: 5, tf: 8, r: 40 }), /radius is too large/);
});
