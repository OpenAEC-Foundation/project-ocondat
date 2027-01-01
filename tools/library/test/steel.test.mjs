import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';

const folder = new URL('../../../library/shared/profiles/', import.meta.url);
const families = readdirSync(folder).map((id) => readFamily(JSON.parse(readFileSync(new URL(`${id}/family.ifcx`, folder)))))
  .filter((f) => f.provenance.source === 'steelprofile.json');
const byId = Object.fromEntries(families.map((f) => [f.identity.id, f]));
const massOf = (family, typeId) => (resolve(family, `${family.path}/types/${typeId}`).profiles[0].area * 7850) / 1e6;

test('all rows of the steel table are in the library', () => {
  const rows = JSON.parse(readFileSync(new URL('../../../steelprofile.json', import.meta.url)));
  const named = new Set(families.flatMap((f) => f.types.flatMap((t) => [t.name, ...t.aliases])).map((n) => n.toLowerCase()));
  const lost = rows.map((r) => Object.keys(r)[0]).filter((key) => !named.has(key.toLowerCase()) && key !== 'CFRHS120X120X0');
  assert.deepEqual(lost, []);
  assert.equal(families.length, 24);
});

test('every size is a profile with an area and no solid', () => {
  for (const family of families) {
    for (const type of family.types) {
      const { solids, profiles } = resolve(family, type.path);
      assert.equal(solids.length, 0, type.path);
      assert.ok(profiles[0].area > 0, type.path);
    }
  }
});

test('masses match published values within 1.5%', () => {
  // Reference masses in kg/m as published by Bouwen met Staal.
  const cases = [['hea', 'hea-200', 42.3], ['hem', 'hem-300', 238], ['ipe', 'ipe-200', 22.4], ['inp', 'inp-200', 26.2], ['unp', 'unp-200', 25.3], ['upe', 'upe-300', 44.4]];
  for (const [family, type, published] of cases) {
    const ratio = massOf(byId[family], type) / published;
    assert.ok(Math.abs(ratio - 1) <= 0.015, `${type}: ${massOf(byId[family], type).toFixed(2)} kg/m`);
  }
});

test('profiles say which IFC profile definition they are, and are no building element', () => {
  for (const family of families) {
    const ifc = family.classification.find((c) => c.system === 'IFC 4.3');
    assert.match(ifc.code, /^Ifc\w+ProfileDef$/, family.path);
    assert.ok(family.classification.find((c) => c.system === 'NL-SfB 2005').reason);
    assert.ok(family.parameters.every((p) => p.symbol && p.ifc), family.path);
    const text = [...family.names, ...family.descriptions].map((t) => t.text).join(' ');
    assert.doesNotMatch(text, /ligger|kolom|beam|column/i, family.path);
  }
});

test('old N.P. names point to the INP size with the same dimensions', () => {
  const inp200 = byId.inp.types.find((t) => t.id === 'inp-200');
  assert.ok(inp200.aliases.includes('20 N.P.'));
});

test('old series are marked as such', () => {
  const old = families.filter((f) => f.identity.historic).map((f) => f.identity.id).sort();
  assert.deepEqual(old, ['die', 'differdinger-b', 'dil', 'din', 'dir']);
});

test('sizes that do not match published tables are marked for review', () => {
  const review = families.flatMap((f) => f.types.filter((t) => t.status === 'review').map((t) => t.name));
  assert.deepEqual(review, ['UPE 80', 'UPE 100', 'UPE 120', 'UPE 140', 'UPE 160', 'UPE 180', 'UPE 200', 'UPE 220', 'UPE 240', 'UPE 270']);
  assert.match(byId.upe.provenance.note, /Te controleren/);
});

test('angle radii follow EN 10056-1 for known sizes', () => {
  // Root and toe radius as published for EN 10056-1 angles.
  const cases = [['l', 'l-50-50-5', 7, 3.5], ['l', 'l-80-80-8', 10, 5], ['l', 'l-100-100-10', 12, 6], ['l', 'l-200-200-20', 18, 9], ['l', 'l-70-70-7', 9, 4.5], ['l-ongelijk', 'l-60-40-6', 6, 3]];
  for (const [family, id, r, r2] of cases) {
    const type = byId[family].types.find((t) => t.id === id);
    assert.ok(type, id);
    assert.deepEqual([type.values.r, type.values.r2], [r, r2], id);
  }
});
