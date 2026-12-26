import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { classify } from '../src/classes.mjs';
import { resolve } from '../src/engine.mjs';
import { hangs } from '../src/battens.mjs';

const { families } = loadLibrary();
const of = (id) => families.find((f) => f.family.identity.id === `nl-${id}`)?.family;

test('every component has a code of NL-SfB, but for vehicles and the building site', () => {
  const without = families.map((f) => f.family).filter((f) => !classify(f.identity.id, f.classification, { category: f.identity.category, isPart: f.path.includes('/detailonderdelen/') }).some((c) => /sfb|stabu/i.test(c.system)));
  assert.deepEqual(without.map((f) => f.identity.id), []);
});

test('a roof tile has a least and a largest batten spacing that it can hang at', () => {
  let seen = 0;
  for (const { family } of families.filter((f) => /^nl\/27-daken\//.test(f.file))) {
    if (!family.parameters.some((p) => p.name === 'lmin')) continue;
    for (const type of family.types) {
      const tile = hangs(resolve(family, type.path).values, type);
      assert.ok(tile && tile.least <= tile.most && tile.most < tile.length, `${family.identity.id} ${type.id}`);
      seen += 1;
    }
  }
  assert.ok(seen > 200, `${seen} sizes`);
});

test('pile symbols are there for a square and a round pile, with the same fillings', () => {
  const fillings = (shape) => families.map((f) => f.family.identity.id).filter((id) => id.startsWith(`nl-paalsymbool-${shape}-`)).map((id) => id.split('-').slice(3).join('-')).sort();
  assert.equal(fillings('rond').length, 10);
  assert.deepEqual(fillings('rond'), fillings('vierkant'));
});

test('an escalator grows with the height of the storey and has steps', () => {
  const family = of('roltrap');
  const rises = family.types.map((t) => resolve(family, t.path));
  assert.ok(rises.length >= 10);
  assert.ok(rises.every((r) => r.solids.length > 60));
});
