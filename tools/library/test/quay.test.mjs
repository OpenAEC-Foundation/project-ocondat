// Anchors, walings, combined walls and quay furniture: every size makes closed bodies and has a code of NLCS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES } from '../import-quay.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const made = FAMILIES.map(documentOf);
const families = made.map(({ document }) => readFamily(JSON.parse(document)));
const family = (id) => families.find((f) => f.path.endsWith(`/${id}`));
const first = (f) => f.types[0].path;

test('the files are what the script makes', () => {
  for (const { path, document } of made) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size makes closed bodies', () => {
  for (const f of families) for (const t of f.types) for (const s of resolve(f, t.path).solids) assert.ok(volumeOf(meshOf(s, 1)) > 0, `${t.path} ${s.id}`);
});

test('every part has a code that NLCS knows', () => {
  const list = JSON.parse(readFileSync(new URL('../../../library/shared/codes/nlcs.ifcx', import.meta.url), 'utf8')).data[0].attributes['openaec::library::codelist'];
  const known = new Set(list.codes.map((c) => c.code));
  for (const f of families) { const own = f.classification.filter((c) => c.system === list.system); assert.ok(own.length, f.path); for (const { code } of own) assert.ok(known.has(code), code); }
});

test('a strand anchor has as many strands as its name says', () => {
  const f = family('strengenanker');
  for (const t of f.types) assert.equal(resolve(f, t.path).solids.filter((s) => /^streng-\d+$/.test(s.id)).length, resolve(f, t.path).values.n, t.path);
});

test('the sheet piles of a combined wall fit between the tubes', () => {
  const f = family('combiwand');
  for (const t of f.types) {
    const { solids, values } = resolve(f, t.path, { n: 1 });
    const xs = solids.filter((s) => s.id.startsWith('tussenplank')).flatMap((s) => meshOf(s, 1).points.map((p) => p[0]));
    const room = values.e / 2 - values.d / 2;
    assert.ok(Math.max(...xs) < room && Math.min(...xs) > -room, t.path);
    assert.ok(room - Math.max(...xs) < 60, `${t.path}: the interlock is too far away`);
  }
});

test('a flap valve opens to the water', () => {
  const f = family('damwand-uitstroomklep');
  const front = (a) => Math.min(...resolve(f, first(f), { a }).solids.filter((s) => s.id === 'klep').flatMap((s) => meshOf(s, 1).points.map((p) => p[1])));
  assert.ok(front(60) < front(0) - 50);
});
