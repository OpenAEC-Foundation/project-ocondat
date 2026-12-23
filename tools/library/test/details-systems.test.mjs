// Serial housing: one house, thirty places, four building systems.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadLibrary } from '../build.mjs';
import { SYSTEMS } from '../housing-places.mjs';
import { compose, vary } from '../src/detail.mjs';
import { SYSTEM_NAMES, wordsOf } from '../src/sheet.mjs';

const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const housing = library.details.map((d) => d.detail).filter((d) => d.place);
const fixed = (detail, system) => Object.fromEntries((detail.systems.find((s) => s.system === system).values ?? []).map((v) => [v.parameter, v.number]));
const partsIn = (place, system) => {
  const detail = housing.find((d) => d.place === place && d.systems.some((s) => s.system === system));
  return compose(vary(detail, fixed(detail, system)), families).map((p) => p.component.type);
};

test('every place in the house has one detail in every system, under one name and number', () => {
  const places = [...new Set(housing.map((d) => d.place))];
  assert.equal(places.length, 30);
  for (const place of places) {
    const here = housing.filter((d) => d.place === place);
    for (const system of SYSTEMS) assert.equal(here.filter((d) => d.systems.some((s) => s.system === system)).length, 1, `${place}: ${system}`);
    assert.equal(new Set(here.map((d) => d.number + JSON.stringify(d.names))).size, 1, place);
  }
  assert.equal(new Set(housing.map((d) => d.number)).size, 30);
  assert.deepEqual([Object.keys(SYSTEM_NAMES.nl), Object.keys(SYSTEM_NAMES.en)], [SYSTEMS, SYSTEMS]);
});

test('a detail is built in the material of its system', () => {
  const brick = /kalkzandsteen-|kimblok|poriso-/;
  const own = { kalkzandsteen: /kalkzandsteen-/, gietbouw: /wand-gestort-/, hsb: /houten-deel\//, clt: /clt-paneel\// };
  for (const place of ['fundering-langsgevel', 'fundering-kopgevel', 'fundering-woningscheiding', 'verdiepingsvloer-langsgevel', 'verdiepingsvloer-kopgevel', 'verdiepingsvloer-woningscheiding', 'dak-woningscheiding', 'aanbouw-dakrand']) {
    for (const system of SYSTEMS) {
      const types = partsIn(place, system);
      assert.ok(types.some((t) => own[system].test(t)), `${place} in ${system}`);
      if (system !== 'kalkzandsteen') assert.ok(!types.some((t) => brick.test(t)), `${place} in ${system} still has masonry walls`);
      if (place.startsWith('verdiepingsvloer') && system !== 'kalkzandsteen') assert.ok(!types.some((t) => t.includes('/kanaalplaat-')), `${place} in ${system}`);
    }
  }
});

test('the title block names the system', () => {
  const find = (id) => housing.find((d) => d.id === id);
  assert.equal(wordsOf(find('fundering-hsb-langsgevel'), 'Bouwkundig').view[1], 'Bouwkundig, HSB');
  assert.equal(wordsOf(find('fundering-ks-langsgevel'), 'Bouwkundig').view[1], 'Bouwkundig');
  assert.equal(wordsOf(find('fundering-ks-langsgevel'), 'Bouwkundig', 'nl', 'gietbouw').view[1], 'Bouwkundig, gietbouw');
});
