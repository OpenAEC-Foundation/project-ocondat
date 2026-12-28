import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, references } from '../src/formula.mjs';

const look = (values) => (name) => values[name];

test('arithmetic follows the usual order', () => {
  assert.equal(evaluate('2+3*4'), 14);
  assert.equal(evaluate('(2 + 3) * 4'), 20);
  assert.equal(evaluate('10 - 3 - 2'), 5);
  assert.equal(evaluate('2 * -3'), -6);
  assert.equal(evaluate('.5 * 4'), 2);
});

test('functions, constants and names', () => {
  assert.equal(evaluate('if(a > 2, max(a, 5), 0)', look({ a: 3 })), 5);
  assert.equal(evaluate('round(pi, 2)'), 3.14);
  assert.equal(evaluate('sqrt(9) + min(4, 2)'), 5);
  assert.equal(evaluate('on', look({ on: false })), false);
  assert.deepEqual(references('a * (b + a) + pi'), ['a', 'b']);
});

test('only the chosen branch is worked out', () => {
  assert.equal(evaluate('if(n == 0, 0, 1 / n)', look({ n: 0 })), 0);
});

test('mistakes are errors', () => {
  const wrong = ['1/0', 'nope', 'a.constructor', 'constructor(1)', 'toString(1)', '2 +', '(1', '1 2', 'sqrt(-1)', 'if(1,2,3)', 'min()', '', '"a"'];
  for (const text of wrong) assert.throws(() => evaluate(text, () => undefined), /Formula/, text);
});

test('a choice is compared with text between quotes', () => {
  const look = (name) => ({ vorm: 'rond' })[name];
  assert.equal(evaluate("if(vorm == 'rond', 1, 2)", look), 1);
  assert.equal(evaluate("vorm != 'rond'", look), false);
  assert.deepEqual(references("vorm == 'rond'"), ['vorm']);
  assert.throws(() => evaluate("'rond' + 1"), /needs a finite number/);
  assert.throws(() => evaluate("vorm == 'rond", look), /unexpected character/);
});
