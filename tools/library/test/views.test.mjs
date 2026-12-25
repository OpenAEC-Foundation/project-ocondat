import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadLibrary } from '../build.mjs';
import { resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { VIEWS, bodyOf, viewOf } from '../src/views.mjs';
import { EN } from '../site/en.js';

const library = loadLibrary();

test('every family has a model and three views, also when it is stored as a cross-section', () => {
  for (const { family } of library.families) {
    const solids = bodyOf(resolve(family, family.types[0].path), family);
    assert.ok(solids.length, family.identity.id);
    for (const solid of solids) assert.ok(volumeOf(meshOf(solid)) > 0, `${family.identity.id} ${solid.id}`);
    for (const name of Object.keys(VIEWS)) assert.ok(viewOf(solids, name).lines.some((l) => l.layer === 'elevation'), `${family.identity.id} ${name}`);
  }
});

test('the plates to compose a beam from are wider than nothing and sorted, and the sections exist', () => {
  const composed = library.families.filter(({ family }) => family.composition);
  assert.deepEqual(composed.map(({ family }) => family.identity.id).sort(), ['ifb-ligger', 'sfb-ligger']);
  const ids = new Set(library.families.map(({ family }) => family.identity.id));
  for (const { family: { composition } } of composed) {
    assert.ok(composition.sections.every((id) => ids.has(id)));
    assert.ok(composition.plates.every((p) => p.width > 0 && p.thicknesses.every((t, i) => t > (p.thicknesses[i - 1] ?? 0))));
  }
});

test('an English text has as many changing parts as its Dutch', () => {
  const parts = (text) => text.split('{}').length;
  for (const [nl, en] of Object.entries(EN)) assert.equal(parts(en), parts(nl), nl);
});

test('the families of the suppliers exist', () => {
  const { suppliers } = JSON.parse(readFileSync(new URL('../sources/suppliers.json', import.meta.url), 'utf8'));
  const ids = new Set(library.families.map(({ family }) => family.identity.id));
  const named = new Set(suppliers.map((s) => s.name));
  for (const s of suppliers) assert.ok(s.families.every((id) => ids.has(id)) && s.descriptions.nl && s.descriptions.en, s.id);
  for (const { family } of library.families) for (const t of family.types) if (t.product) assert.ok(named.has(t.product.manufacturer), t.product.manufacturer);
});
