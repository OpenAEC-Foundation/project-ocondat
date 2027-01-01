// The model and the views of every component; in parts, so that they can run at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { VIEWS, bodyOf, flatOnly, viewOf } from '../src/views.mjs';

const { families } = loadLibrary();

export const checkBodies = (part, parts) => test(`every family has a model and three views, also when it is stored as a cross-section, part ${part} of ${parts}`, () => {
  for (const { family } of families.filter((_, i) => i % parts === part - 1)) {
    const made = resolve(family, family.types[0].path);
    const solids = bodyOf(made, family);
    // A sign for a drawing has no body, and only the pile symbol is one.
    if (flatOnly(family, made)) { assert.deepEqual([family.identity.id, solids.length], ['nl-paalsymbool', 0]); continue; }
    assert.ok(solids.length, family.identity.id);
    for (const solid of solids) assert.ok(volumeOf(meshOf(solid)) > 0, `${family.identity.id} ${solid.id}`);
    for (const name of Object.keys(VIEWS)) assert.ok(viewOf(solids, name).lines.some((l) => l.layer === 'elevation'), `${family.identity.id} ${name}`);
  }
});
