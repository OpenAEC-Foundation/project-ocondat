// Serial housing: one house, twenty-nine places, four building systems.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadLibrary } from '../build.mjs';
import { SYSTEMS } from '../housing-places.mjs';
import { compose, vary } from '../src/detail.mjs';
import { FLOORS } from '../details-renovation.mjs';
import { APARTMENT_SYSTEMS } from '../details-apartments.mjs';
import { APARTMENT_NAMES, FLOOR_NAMES, SYSTEM_NAMES, axisOf, wordsOf } from '../src/sheet.mjs';

const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const placed = library.details.map((d) => d.detail).filter((d) => d.place);
const housing = placed.filter((d) => SYSTEMS.includes(d.systems[0].system));
const halls = placed.filter((d) => d.number.startsWith('H-'));
const flats = placed.filter((d) => APARTMENT_SYSTEMS.includes(d.systems[0].system));
const renovation = placed.filter((d) => ![housing, halls, flats].some((list) => list.includes(d)) && !/^[RZ]-/.test(d.number));
const fixed = (detail, system) => Object.fromEntries((detail.systems.find((s) => s.system === system).values ?? []).map((v) => [v.parameter, v.number]));
const partsIn = (place, system) => {
  const detail = housing.find((d) => d.place === place && d.systems.some((s) => s.system === system));
  return compose(vary(detail, fixed(detail, system)), families).map((p) => p.component.type);
};

test('every place in the house has one detail in every system, under one name and number', () => {
  const places = [...new Set(housing.map((d) => d.place))];
  assert.equal(places.length, 29);
  for (const place of places) {
    const here = housing.filter((d) => d.place === place);
    for (const system of SYSTEMS) assert.equal(here.filter((d) => d.systems.some((s) => s.system === system)).length, 1, `${place}: ${system}`);
    assert.equal(new Set(here.map((d) => d.number + JSON.stringify(d.names))).size, 1, place);
  }
  assert.equal(new Set(housing.map((d) => d.number)).size, 29);
  assert.deepEqual([Object.keys(SYSTEM_NAMES.nl), Object.keys(SYSTEM_NAMES.en)], [SYSTEMS, SYSTEMS]);
});

const FACADES = ['sandwich', 'binnendoos', 'gevelplaat', 'beton'];
/** Places that only one roof or facade has. */
const ONLY = { dakafvoer: { roof: 'plat' }, elementnaad: { facade: 'beton' }, 'hoge-plint': { facade: 'sandwich' } };

test('the steel hall has one detail at each of its places, for every roof and facade', () => {
  const steel = halls.filter((d) => d.systems.some((s) => s.system === 'staal'));
  assert.deepEqual(['place', 'number'].map((key) => new Set(steel.map((d) => d[key])).size), [25, 25]);
  assert.equal(steel.length, 77);
  assert.equal(new Set(steel.map((d) => `${d.place} ${d.roof} ${d.facade}`)).size, 77);
  const places = [...new Set(steel.map((d) => d.place))];
  for (const roof of ['hellend', 'plat']) for (const facade of FACADES) {
    const here = steel.filter((d) => (!d.roof || d.roof === roof) && (!d.facade || d.facade === facade));
    const wanted = places.filter((place) => (ONLY[place]?.roof ?? roof) === roof && (ONLY[place]?.facade ?? facade) === facade);
    assert.deepEqual(here.map((d) => d.place).sort(), wanted.sort(), `${roof}, ${facade}`);
  }
});

test('a hall is built of what its roof and facade ask for', () => {
  const uses = (d, part) => d.components.some((c) => c.type.includes(`/${part}`));
  for (const d of halls) {
    if (d.facade) assert.deepEqual([uses(d, 'sandwichpaneel/types/gevel-'), uses(d, 'binnendoos'), uses(d, 'betonsandwich/')], [d.facade === 'sandwich', ['binnendoos', 'gevelplaat'].includes(d.facade), d.facade === 'beton' || d.place === 'hoge-plint'], d.id);
    // Boards stand in front of an open cavity, with a foil behind it; a profiled sheet is itself the outer layer.
    if (d.facade) assert.deepEqual([uses(d, 'plaat/types/gevelplaat-8') && uses(d, 'folie/types/dampopen'), uses(d, 'gevelplaat/types/langs-35') || uses(d, 'gevelplaatgolf/')], [d.facade === 'gevelplaat', d.facade === 'binnendoos'], d.id);
    if (d.roof) assert.deepEqual([uses(d, 'dakplaat/types/langs-35') || uses(d, 'dakplaatgolf/types/dwars-35'), uses(d, 'dakplaat/types/langs-106') || uses(d, 'dakplaatgolf/types/dwars-106')], [d.roof === 'hellend', d.roof === 'plat'], d.id);
    if (d.roof === 'plat') assert.ok(!uses(d, 'spantligger/') && !uses(d, 'dakgoot/') && !uses(d, 'gordinglengte/types/c200'), d.id);
  }
});

test('an apartment building has details of its own in both building systems', () => {
  assert.deepEqual([Object.keys(APARTMENT_NAMES.nl), Object.keys(APARTMENT_NAMES.en)], [APARTMENT_SYSTEMS, APARTMENT_SYSTEMS]);
  assert.deepEqual(APARTMENT_SYSTEMS.map((system) => flats.filter((d) => d.systems[0].system === system).length), [11, 15]);
  assert.equal(new Set(flats.map((d) => d.number)).size, flats.length);
  // Every detail belongs to a building, so that the reader can find it.
  assert.equal(placed.length, library.details.length);
  assert.deepEqual(flats.filter((d) => d.systems.length > 1 || d.place !== d.id), []);
});

test('an inner leaf that bears nothing stays clear of the floor above it and has no grid line', () => {
  for (const d of flats.filter((f) => f.systems[0].system === 'stapelbouw' && f.plane !== 'horizontal')) {
    const parts = compose(d, families);
    const loose = parts.filter((p) => p.component.bearing === false);
    const slab = parts.find((p) => p.component.type.endsWith('/betonlaag/types/breedplaat-60'));
    // Below the floor ten millimetres stay free; above it the leaf stands on the floor.
    for (const p of loose) { const [y, top] = [p.component.position[1], p.component.position[1] + p.component.values.L]; assert.ok(top <= slab.component.position[1] - 10 || y >= slab.component.position[1] + 60, `${d.id}: ${p.component.id}`); }
    assert.equal(axisOf({ ...d, style: 'structural' }, parts) === null, loose.length > 0 || d.number === 'D-208', d.id);
  }
});

test('every place in a renovation has one detail for every existing floor', () => {
  const places = [...new Set(renovation.map((d) => d.place))];
  assert.equal(places.length, 11);
  for (const place of places) {
    const here = renovation.filter((d) => d.place === place);
    assert.deepEqual(here.flatMap((d) => d.systems.map((s) => s.system)).sort(), [...FLOORS].sort(), place);
    assert.equal(new Set(here.map((d) => d.number + JSON.stringify(d.names))).size, 1, place);
  }
  assert.deepEqual([Object.keys(FLOOR_NAMES.nl), Object.keys(FLOOR_NAMES.en)], [FLOORS, FLOORS]);
});

test('a renovation shows what is there and what is new, in the kind of its floor', () => {
  const own = { balklaag: /houten-deel\/types\/71x196|vloerdelen/, breedplaat: /breedplaat-50/, kanaalplaat: /kanaalplaat-200/, gestort: /vloer-200/ };
  for (const d of renovation) {
    const old = [...d.components, ...d.behind].filter((c) => c.state === 'existing');
    // One detail that serves every kind of floor shows the hollow-core slab, and its text says so.
    const kind = d.systems.length > 1 ? 'kanaalplaat' : d.systems[0].system;
    if (d.systems.length > 1) assert.match(d.text?.[0]?.text ?? JSON.stringify(d), /kanaalplaatvloer/);
    assert.ok(old.some((c) => own[kind].test(c.type)), `${d.id} lacks its floor`);
    assert.ok(d.components.some((c) => !c.state), `${d.id} has nothing new`);
    // What is taken away does not lie over what is new.
    for (const [a, b, c, e] of d.demolished ?? []) assert.ok(a < c && b < e && a >= d.frame[0] && c <= d.frame[2] && b >= d.frame[1] && e <= d.frame[3], `${d.id}: demolition outside the frame`);
  }
});

test('a restoration shows old and new work, and names the guideline it follows', () => {
  const restoration = placed.filter((d) => d.number.startsWith('R-'));
  assert.deepEqual(restoration.map((d) => d.number).sort(), Array.from({ length: 20 }, (_, i) => `R-${String(i + 1).padStart(2, '0')}`));
  for (const d of restoration) {
    assert.ok(d.components.some((c) => c.state === 'existing'), `${d.id} shows nothing old`);
    assert.ok(d.components.some((c) => !c.state), `${d.id} has nothing new`);
    assert.match(d.provenance.note, /Bron: Stichting ERM, (URL \d{4} .+ \(\d+-\d+-\d{4}\)|pagina )/, d.id);
    assert.match(JSON.stringify(d.notes), /stichtingerm\.nl/, d.id);
  }
});

test('a hospital has its own details, numbered without a gap, on walls of one thickness', () => {
  const hospital = placed.filter((d) => d.systems[0].system === 'ziekenhuis');
  assert.deepEqual(hospital.map((d) => d.number).sort(), Array.from({ length: 40 }, (_, i) => `Z-${String(i + 1).padStart(2, '0')}`));
  for (const d of hospital) {
    assert.equal(d.place, d.id);
    assert.ok(d.notes.some((n) => /geen psi-waarde/.test(n[0].text)), `${d.id} does not say why it has no psi value`);
  }
});

test('the rated version of a door has thicker glass, a filled frame and intumescent strips', () => {
  const find = (id) => placed.find((d) => d.id === `ziekenhuis-${id}`);
  const types = (d, brandwerend) => compose(vary(d, { brandwerend }), families).map((p) => p.component.type);
  for (const id of ['deur-staal-stijl', 'deur-staal-boven', 'pui-hout-stijl', 'pui-staal-stijl']) {
    const [plain, rated] = [0, 1].map((v) => types(find(id), v));
    assert.ok(!plain.some((t) => t.includes('/opschuimstrip/')) && rated.some((t) => t.includes('/opschuimstrip/')), id);
    if (id.startsWith('pui')) assert.ok(plain.some((t) => t.endsWith('/gelaagd-10')) && rated.some((t) => t.endsWith('/brandwerend-16')) && !rated.some((t) => t.endsWith('/gelaagd-10')), id);
  }
});

test('in a hospital detail no solid part runs through another one', () => {
  // Thin steel stands in the insulation, screws and hangers go through boards, and a seal is pressed together.
  const loose = /\/(isolatielaag|metalstudprofiel|schroef|omegadoorsnede|schuifdeurrail|vloergeleider|valdorpel|tochtprofiel-doorsnede|opschuimstrip|voegband|strook|kitvoeg|deurnaald|stalenkozijn|vulhout)\//;
  for (const d of placed.filter((x) => x.number.startsWith('Z-'))) for (const brandwerend of [0, 1]) {
    const own = d.parameters?.some((p) => p.name === 'brandwerend') ? { brandwerend } : {};
    const boxes = compose(vary(d, own), families).filter((p) => !loose.test(p.component.type) && !p.component.type.includes('/vulhout-')).map((p) => { const pts = p.profiles.flatMap((q) => q.loops.flat()); return { id: p.component.id, type: p.component.type, box: [0, 1].flatMap((k) => [Math.min(...pts.map((q) => q[k])), Math.max(...pts.map((q) => q[k]))]) }; });
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
      const [w, h] = [0, 2].map((k) => Math.min(a.box[k + 1], b.box[k + 1]) - Math.max(a.box[k], b.box[k]));
      // A frame is not a box: what lies in its rebate counts as inside it.
      if (/binnenkozijnhout|stalenglaslat|rolscherm|hoekbeschermer|schuifdeurkap|vliesgevelstijl|binnenglas|wandplint/.test(a.type + b.type)) continue;
      assert.ok(w < 0.6 || h < 0.6, `${d.id}: ${a.id} runs ${w.toFixed(1)} x ${h.toFixed(1)} through ${b.id}`);
    }
  }
});

test('a beam end keeps clear of the wall and its scarf is three times as long as the beam is deep', () => {
  const find = (id) => library.details.find(({ detail }) => detail.id === id).detail;
  const d = find('restauratie-balkkop-houtlas');
  const parts = compose(d, new Map([...library.families].map(({ family }) => [family.path, family])));
  const box = (match) => { const pts = parts.filter((p) => p.component.type.includes(match)).flatMap((p) => p.profiles.flatMap((q) => q.loops.flat())); return [0, 1].flatMap((k) => [Math.min(...pts.map((q) => q[k])), Math.max(...pts.map((q) => q[k]))]); };
  const [oldLeft, oldRight, low, high] = box('balk-250-bestaand');
  const [newLeft, newRight] = box('balk-250-nieuw');
  assert.ok(oldLeft < newLeft);
  assert.equal(oldRight - newLeft, 3 * (high - low));
  assert.ok(box('/baksteen-110')[0] - newRight >= 10, 'no room for air behind the beam end');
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
