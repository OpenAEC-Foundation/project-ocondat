import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { findPrice, priceAssembly, readCosts } from '../src/cost.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(`../../../library/${path}`, import.meta.url)));
const hea = readFamily(read('shared/profiles/hea/family.ifcx'));
const costs = readCosts(['resources', 'assemblies', 'prices-2026.51'].map((name) => read(`nl/costs/${name}.ifcx`)));
const price = (type, options = {}) => priceAssembly({
  ...costs,
  assembly: costs.assemblies[0],
  country: 'NL',
  values: resolve(hea, `${hea.path}/types/${type}`).values,
  ...options,
});

test('HEA 200 and HEA 300 each use their own mass', () => {
  const small = price('hea-200');
  assert.deepEqual(small.lines.map((l) => l.amount), [66.56, 15]);
  assert.equal(small.subtotal, 81.56);
  assert.equal(small.complete, true);
  assert.equal(price('hea-300').subtotal, 154.13);
});

test('example prices are reported', () => assert.match(price('hea-200').messages.join(), /voorbeeldprijs/));

test('a missing price is not zero', () => {
  const result = price('hea-200', { prices: costs.prices.slice(1) });
  assert.equal(result.complete, false);
  assert.equal(result.lines[0].amount, null);
  assert.match(result.messages.join(), /geen prijs voor NL/);
});

test('a price from another country is never used', () => {
  assert.equal(price('hea-200', { country: 'BE' }).complete, false);
});

test('a verified price goes before a newer example', () => {
  const base = { resource: '/r', country: 'NL', amount: 1 };
  const prices = [{ ...base, status: 'example', date: '2026-12-01' }, { ...base, status: 'verified', date: '2026-01-01' }];
  assert.equal(findPrice(prices, '/r', 'NL').status, 'verified');
});

test('a price in the wrong unit is refused', () => {
  const prices = structuredClone(costs.prices);
  prices[0].unit = 'EUR/ton';
  assert.throws(() => price('hea-200', { prices }), /does not fit/);
});
