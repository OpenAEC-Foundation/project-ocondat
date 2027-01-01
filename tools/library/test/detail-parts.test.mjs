import assert from 'node:assert/strict';
import test from 'node:test';
import { resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { bodyOf } from '../src/views.mjs';
import { families } from './drawings.mjs';

test('every size of a detail part has a model, not only the first', () => {
  for (const family of families.values()) for (const type of family.types) {
    for (const solid of bodyOf(resolve(family, type.path), family)) assert.ok(volumeOf(meshOf(solid)) > 0, `${type.path} ${solid.id}`);
  }
});
