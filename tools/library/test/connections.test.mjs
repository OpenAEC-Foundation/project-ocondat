import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { lineworkOf, meshOf, solidVolume, volumeOf } from '../src/geometry.mjs';
import { quantitiesOf } from '../src/quantities.mjs';
import { checkProducts } from '../src/validate.mjs';
import { build } from '../import-prefab.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const made = build();
const families = made.map(({ document }) => readFamily(JSON.parse(document)));
const of = (id) => families.find((f) => f.identity.id === id);
const materials = new Map([['staal', { density: 7850 }], ['staal-rvs', { density: 7900 }], ['betonstaal', { density: 7850 }], ['staal-thermisch-verzinkt', {}]]);
const weigh = (family, type, values) => quantitiesOf(family, resolve(family, type.path, values), materials);

/** Every edge of a closed mesh is walked once in each direction. */
function closed({ faces }) {
  const edges = new Map();
  for (const f of faces) f.forEach((a, i) => { const key = `${a}-${f[(i + 1) % 3]}`; edges.set(key, (edges.get(key) ?? 0) + 1); });
  return [...edges].every(([key, n]) => edges.get(key.split('-').reverse().join('-')) === n);
}

test('the families are the ones in the library', () => {
  for (const { path, document } of made) assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
});

test('every part is a closed body, turned outward, with a mesh close to its exact volume', () => {
  for (const family of families) {
    for (const type of family.types) {
      for (const solid of resolve(family, type.path).solids) {
        const mesh = meshOf(solid);
        assert.ok(closed(mesh), `${type.name} ${solid.id} is open`);
        const [round, exact] = [volumeOf(mesh), solidVolume(solid)];
        assert.ok(round > 0, `${type.name} ${solid.id} is inside out`);
        assert.ok(Math.abs(round / exact - 1) < 0.03, `${type.name} ${solid.id}: ${round} is not ${exact}`);
      }
    }
  }
});

test('a straight bar weighs what its size says, also when it is bent', () => {
  const bar = of('stek-recht');
  const twenty = bar.types.find((t) => t.name.startsWith('Stek R20'));
  assert.ok(Math.abs(weigh(bar, twenty).mass - (Math.PI / 4) * 0.02 ** 2 * 1.42 * 7850) < 1e-9);
  const pin = of('haarspeld');
  // Straight 450 + 2 x 250, less what two bends of radius 40 save.
  const length = 950 - 2 * (80 - (Math.PI / 2) * 40);
  assert.ok(Math.abs(weigh(pin, pin.types[0]).mass - (Math.PI / 4) * 0.016 ** 2 * (length / 1000) * 7850) < 1e-6);
});

test('a part left off the drawing keeps its model and its weight', () => {
  for (const family of families) {
    const type = family.types[0];
    const [on, off] = [resolve(family, type.path), resolve(family, type.path, { tekening: false })];
    assert.equal(on.drawn, true);
    assert.equal(off.drawn, false);
    assert.ok(lineworkOf(on.solids, on.profiles).length > 0);
    assert.equal(off.solids.length, on.solids.length);
    assert.equal(weigh(family, type, { tekening: false }).mass, weigh(family, type).mass);
    assert.ok(weigh(family, type).mass > 0);
  }
});

test('every product points at a generic size of its thread and back', () => {
  assert.deepEqual(checkProducts(families), []);
  const types = new Map(families.flatMap((f) => f.types.map((t) => [t.path, t])));
  const products = [...types.values()].filter((t) => t.product);
  assert.equal(products.length, 155);
  for (const p of products) {
    const [target] = p.links.filter((l) => l.relation === 'generic');
    const generic = types.get(target.target);
    assert.equal(generic.product, undefined);
    for (const name of ['M', 'd', 'B']) if (name in p.values) assert.equal(p.values[name], generic.values[name], `${p.name} ${name}`);
  }
});

test('a link that does not point back is a problem', () => {
  const [a, b] = [{ path: '/a', links: [{ relation: 'generic', target: '/b' }] }, { path: '/b', links: [] }];
  assert.equal(checkProducts([{ types: [a, b] }]).length, 1);
  assert.equal(checkProducts([{ types: [a] }]).length, 1);
});

test('the weight of a duct follows its sheet, not the height of its ribs', () => {
  const duct = of('gaine');
  const { mass, stated } = weigh(duct, duct.types[0]);
  assert.equal(stated, true);
  assert.ok(Math.abs(mass - Math.PI * 0.045 * 0.0003 * 0.45 * 7850) < 1e-3);
  assert.ok(weigh(duct, duct.types[0], { s: 0.6 }).mass > 1.9 * mass);
});

test('a starter box holds the stirrups that fit its length', () => {
  const box = of('hakron-comax-n');
  const count = (name) => resolve(box, box.types.find((t) => t.name === name).path).solids.filter((s) => s.kind === 'bar').length;
  assert.equal(count('Comax N 190 Ø10-150'), 8);
  assert.equal(count('Comax N 190 Ø10-200'), 6);
});

test('a bend that does not fit says so', () => {
  const bent = of('stekanker-gebogen');
  assert.throws(() => resolve(bent, bent.types[0].path, { a: 45 }), /no room for the bend/);
});
