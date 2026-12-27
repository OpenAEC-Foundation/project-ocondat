import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { maker } from '../src/derive.mjs';
import { onlySize, representations } from '../src/ifcx.mjs';

const library = loadLibrary();
const of = (id) => library.families.find((f) => f.family.identity.id === id);
const fresh = ({ family, document, text }) => representations(family, document, text, library.materials, library.materialSource.document.header.id, library.hatches);

test('a kept drawing and model are the same as new ones', () => {
  const documents = maker(library);
  for (const id of ['nl-vast-kozijn', 'nl-tuile-du-nord', 'hea', 'nl-paalsymbool-rond-kruis']) {
    documents(of(id));
    assert.deepEqual(documents(of(id)), fresh(of(id)), id);
  }
});

test('a drawing or model that would grow too large holds the example size only, and says so', () => {
  const large = fresh(of('nl-zuil-corinthisch'));
  const { preview, id } = of('nl-zuil-corinthisch').family.identity;
  for (const content of Object.values(large)) {
    assert.equal(onlySize(content), preview);
    const types = new Set(JSON.parse(content).data.map((n) => /\/types\/([^/]+)/.exec(n.path)?.[1]).filter(Boolean));
    assert.deepEqual([...types], [preview], id);
  }
  const small = fresh(of('nl-vast-kozijn'));
  assert.equal(onlySize(small['2d.ifcx']), undefined);
});
