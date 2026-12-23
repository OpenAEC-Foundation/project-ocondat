// What the pictures of the site rely on: a look for every material, and models that exist.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { KINDS, grainOf, surfaceOf } from '../site/surface.js';

const API = new URL('../../../dist/library/api/v1/', import.meta.url);
const json = async (path) => JSON.parse(await readFile(new URL(path, API), 'utf8'));
const list = await json('nl/index.json');

test('every material has a look: a known structure and a colour that is not the black of a drawing', async () => {
  const documents = await Promise.all(list.materials.map((file) => json(file.url)));
  const materials = documents.flatMap((d) => d.data).map((n) => n.attributes?.['openaec::library::material']).filter(Boolean);
  assert.ok(materials.length > 100);
  for (const material of materials) {
    const look = surfaceOf(material.id, material);
    assert.ok(look.kind in KINDS, material.id);
    assert.ok(look.colour.length === 3 && look.colour.every((v) => v >= 0 && v <= 1), material.id);
    assert.ok(Math.max(...look.colour) > 0.05, material.id);
    assert.ok(look.shine >= 0 && look.shine <= 1 && look.opacity > 0, material.id);
  }
  assert.equal(surfaceOf('staal', { colour: [0, 0, 0], opacity: 1 }).kind, 'metal');
  assert.ok(surfaceOf('glas-helder', { colour: [0.9, 0.9, 0.9], opacity: 0.99 }).opacity < 0.5);
});

test('the grain follows a beam that is cut short, and the length of a board that lies across', () => {
  const outline = (b, h) => [[0, 0], [b, 0], [b, h], [0, h]];
  const solid = (material, b, h, length, axis) => ({ kind: 'extrusion', material, outline: outline(b, h), length, axis });
  assert.equal(grainOf(solid('hout-vuren', 71, 221, 155), []), 0);
  assert.equal(grainOf(solid('hout-vuren', 71, 221, 155, 'z'), []), 2);
  assert.equal(grainOf(solid('hout-vuren-clt', 2400, 40, 150), [[0, 0, 0], [150, 2400, 40]]), 1);
  assert.equal(grainOf(solid('staal', 2400, 40, 150), []), 0);
});

test('the start page shows only components that are in the library', async () => {
  const source = await readFile(new URL('../site/covers.js', import.meta.url), 'utf8');
  const block = source.slice(source.indexOf('const FAMILIES'), source.indexOf('};', source.indexOf('const FAMILIES')));
  const ids = [...block.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.ok(ids.length > 30);
  for (const id of ids) assert.ok(list.families.some((f) => f.id === id), id);
  assert.equal(list.symbols.samples.length, 4);
  assert.equal(list.symbols.componentSamples.length, 4);
});
