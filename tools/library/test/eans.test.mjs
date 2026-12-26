import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEans } from '../src/validate.mjs';

const family = (...products) => [{ types: products.map((product, i) => ({ path: `/t${i}`, product })) }];

test('an EAN has a right check digit and belongs to one article', () => {
  // The example of the numbering organisation: 8, 12 and 13 digits.
  for (const ean of ['4006381333931', '96385074', '036000291452']) assert.deepEqual(checkEans(family({ ean, manufacturer: 'A', article: '1' })), [], ean);
  for (const ean of ['4006381333932', '12345', '40063813339AB']) assert.equal(checkEans(family({ ean, manufacturer: 'A', article: '1' })).length, 1, ean);
  const ean = '4006381333931'; assert.equal(checkEans(family({ ean, manufacturer: 'A', article: '1' }, { ean, manufacturer: 'A', article: '1' })).length, 0);
  assert.match(checkEans(family({ ean, manufacturer: 'A', article: '1' }, { ean, manufacturer: 'A', article: '2' }))[0], /already belongs to A 1/);
});
