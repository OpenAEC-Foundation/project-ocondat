import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadLibrary } from '../build.mjs';
import { classify } from '../src/classes.mjs';
import { resolve } from '../src/engine.mjs';
import { hangs } from '../src/battens.mjs';
import { flatOnly } from '../src/views.mjs';

const { families } = loadLibrary();
const of = (id) => families.find((f) => f.family.identity.id === `nl-${id}`)?.family;

test('every component has a code of NL-SfB, but for vehicles and the building site', () => {
  const without = families.map((f) => f.family).filter((f) => !classify(f.identity.id, f.classification, { category: f.identity.category, isPart: f.path.includes('/detailonderdelen/') }).some((c) => /sfb|stabu/i.test(c.system)));
  assert.deepEqual(without.map((f) => f.identity.id), []);
});

test('a roof tile has a least and a largest batten spacing that it can hang at', () => {
  let seen = 0;
  for (const { family } of families.filter((f) => /^nl\/27-daken\//.test(f.file))) {
    // A steel sheet pressed as roof tiles hangs at a batten spacing too, but it is no tile with a length.
    if (!['l', 'lmin'].every((name) => family.parameters.some((p) => p.name === name))) continue;
    for (const type of family.types) {
      const tile = hangs(resolve(family, type.path).values, type);
      assert.ok(tile && tile.least <= tile.most && tile.most < tile.length, `${family.identity.id} ${type.id}`);
      seen += 1;
    }
  }
  assert.ok(seen > 200, `${seen} sizes`);
});

test('the pile symbol is one component, square and round with the same fillings, and has no body', () => {
  const family = of('paalsymbool');
  const kinds = (shape) => [...new Set(family.types.map((t) => t.id.split('-')).filter(([s]) => s === shape).map(([, filling]) => filling))].sort();
  assert.equal(kinds('rond').length, 10);
  assert.deepEqual(kinds('rond'), kinds('vierkant'));
  for (const type of family.types) {
    const drawn = resolve(family, type.path);
    assert.ok(flatOnly(family, drawn), type.id);
    const across = drawn.profiles.flatMap((p) => p.loops.flat().map(([x]) => x));
    assert.ok(Math.max(...across) >= drawn.values.b / 2 - 1, type.id);
  }
});

test('an escalator grows with the height of the storey and has steps', () => {
  const family = of('roltrap');
  const rises = family.types.map((t) => resolve(family, t.path));
  assert.ok(rises.length >= 10);
  assert.ok(rises.every((r) => r.solids.length > 60));
});

test('each body in a model has a path of its own, so that none hides another', () => {
  const doubled = [];
  for (const { file, family } of families) {
    const model = new URL(`../../../library/${file.replace(/family\.ifcx$/, '3d.ifcx')}`, import.meta.url);
    if (!existsSync(model)) continue;
    const paths = [...readFileSync(model, 'utf8').matchAll(/"path":\s*"([^"]+)"/g)].map(([, path]) => path);
    if (new Set(paths).size !== paths.length) doubled.push(family.identity.id);
  }
  assert.deepEqual(doubled, []);
});
