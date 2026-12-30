import { framesOf } from '../src/thermal.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadLibrary, problemsOf } from '../build.mjs';
import { buildUp, checkDetail, compose, fireOf, groundFloorU, heatOf, readDetail, solidsOf } from '../src/detail.mjs';
import { meshOf } from '../src/geometry.mjs';
import { build as buildDetails } from '../import-details.mjs';
import { build as buildLayers, properties } from '../import-layers.mjs';

const read = (file) => readFileSync(new URL(`../../../library/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const get = (id) => library.details.find((d) => d.detail.id === id);
const close = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);

test('details, parts and properties are the ones their scripts write', () => {
  for (const { file, document } of buildDetails()) assert.equal(document, read(file), file);
  for (const { path, document } of buildLayers()) assert.equal(document, read(`${path.replace('/library/', '')}/family.ifcx`), path);
  assert.equal(properties(), read('nl/materials/properties.ifcx'));
});

test('a detail holds references only, no shapes', () => {
  assert.equal(library.details.length, 233);
  for (const { document, detail } of library.details) {
    for (const node of document.data.slice(1)) assert.match(Object.keys(node.attributes).join(), /^openaec::detail::(component|behind)$/, node.path);
    assert.doesNotMatch(JSON.stringify(document.data), /ifccad::|"loops"|"vertices"|"outline"/);
    assert.deepEqual(checkDetail(detail, families, library.properties), []);
  }
});

test('every detail can be shown in space, whole and opened up', () => {
  for (const { detail } of library.details) for (const opened of [true, false]) for (const solid of solidsOf(detail, compose(detail, families), { opened })) assert.doesNotThrow(() => meshOf(solid), `${detail.id}: ${solid.id}`);
});

test('a loose part or a broken link is reported', () => {
  const broken = structuredClone(get('dakrand-clt').document);
  const node = broken.data[1];
  node.attributes['openaec::detail::component'].type = '/library/nl/detailonderdelen/plaat/types/gips-99';
  assert.match(checkDetail(readDetail(broken), families, library.properties).join(), /gips-99 is not a type in the library/);
  const changed = { ...library, details: [{ detail: readDetail(broken) }] };
  assert.match(problemsOf(changed).join(), /gips-99/);
  delete node.attributes['openaec::detail::component'];
  assert.throws(() => readDetail(broken), /is not a component of the library/);
});

test('a change in the library shows in the detail', () => {
  const { detail } = get('dakrand-clt');
  const path = '/library/nl/detailonderdelen/isolatielaag';
  const thicker = structuredClone(families.get(path));
  thicker.types.find((t) => t.id === 'steenwol-240').values.d = 300;
  const roof = (set) => buildUp(detail, compose(detail, set), 'dak').find((l) => l.material === 'isolatie-steenwol');
  assert.equal(Math.round(roof(families).thickness), 240);
  // The covering lies over it from 1243, so only what is not covered counts.
  assert.ok(roof(new Map(families).set(path, thicker)).thickness > 239);
});

test('views only name groups that exist, and cover every group', () => {
  const views = library.viewSource.document.data.map((n) => n.attributes['openaec::detail::view']);
  assert.deepEqual(views.map((v) => v.id), ['bouwkundig', 'hsb', 'constructief', 'architectonisch', 'luchtdicht', 'warmte', 'brand']);
  const groups = new Set(library.details.flatMap((d) => d.detail.components.map((c) => c.group)));
  for (const v of views) for (const g of [...v.full, ...v.faint]) assert.ok(groups.has(g), `${v.id}: ${g}`);
  // Reinforcement shows in the structural view only.
  for (const g of groups) assert.ok(views.find((v) => v.id === (g === 'rebar' ? 'constructief' : 'bouwkundig')).full.includes(g), g);
});

test('psi closes the heat balance and does not change with a finer grid', () => {
  for (const { detail } of library.details.filter((d) => d.detail.heat && !d.detail.heat.fill)) {
    const parts = compose(detail, families);
    const [rough, normal] = [4, 2].map((fine) => heatOf(detail, parts, library.properties, { fine }));
    assert.ok(normal.balance < 1e-6, `${detail.id}: balance ${normal.balance}`);
    close(rough.psi.inner, normal.psi.inner, 0.002);
    assert.ok(normal.f > 0.65 && normal.f < 1, `${detail.id}: f ${normal.f}`);
    for (const flank of normal.flanks) assert.ok(flank.U > 0.1 && flank.U < 0.2, `${detail.id}: U ${flank.U}`);
  }
});

test('psi by the sizes of NTA 8800 follows its measuring rules', () => {
  const run = (id) => { const { detail } = get(id); return { detail, ...heatOf(detail, compose(detail, families), library.properties, { fine: 4 }) }; };
  // A storey floor counts in the height of the facade; at a corner and a roof edge the inner sizes hold.
  const floor = run('verdiepingsvloer-hsb-gevel');
  close(floor.nta.psi, floor.psi.outer, 1e-12);
  for (const id of ['gevelhoek-clt-hsb', 'dakrand-clt', 'fundering-hsb-gevel']) { const r = run(id); close(r.nta.psi, r.psi.inner, 1e-12); }
  // The slab is 4 m wide inside, so U holds for a characteristic width of 8 m.
  close(run('fundering-hsb-gevel').nta.surfaces.find((x) => x.id === 'begane-grondvloer').length, 4, 1e-9);
  // Window jamb: the reveal at 262 hides 5 mm of the frame, whose outer side is at 267.
  const jamb = run('kozijn-hsb-gevel');
  const [frame] = framesOf(jamb.detail, families, library.properties);
  close(jamb.nta.psi - jamb.psi.inner, 0.005 * frame.Uf, 1e-3);
  // Two windows above each other: the facade between them is a surface of 435 mm.
  close(run('vloer-tussen-kozijnen').nta.surfaces[0].length, 0.435, 1e-12);
});

test('a detail without a bridge has psi zero', () => {
  // The facade alone: the same wall, with nothing else.
  const { detail } = get('verdiepingsvloer-hsb-gevel');
  const layer = (ref, x, group) => { const c = { id: `c${x}`, path: `/c${x}`, type: `/library/nl/detailonderdelen/${ref}`, group, position: [x, 0], rotation: 90, mirror: false, values: { L: 1000 } }; return c; };
  const wall = {
    ...detail, components: [layer('plaat/types/gips-15', 15, 'finish'), layer('isolatielaag/types/glaswol-235', 250, 'insulation')],
    buildUps: [{ id: 'w', from: [-10, 500], to: [260, 500] }],
    heat: { inside: 20, outside: 0, cuts: [{ edge: 'bottom', at: 0, extend: 500 }, { edge: 'top', at: 1000, extend: 500 }], zones: [{ side: 'inside', x0: -10, y0: 0, x1: 0, y1: 1000, resistance: 0.13 }, { side: 'outside', x0: 250, y0: 0, x1: 260, y1: 1000, resistance: 0.13 }], flanks: [{ buildUp: 'w', edge: 'top', inner: 400, outer: 400, rsi: 0.13, rse: 0.13 }, { buildUp: 'w', edge: 'bottom', inner: 400, outer: 400, rsi: 0.13, rse: 0.13 }] },
  };
  close(heatOf(wall, compose(wall, families), library.properties).psi.inner, 0, 1e-6);
});

test('U of a floor on the ground, worked out by hand', () => {
  // dt = 0.3 + 2 x (0.17 + 2.5 + 0.04) = 5.72 m, smaller than B = 8 m.
  close(groundFloorU({ B: 8, w: 0.3, conductivity: 2, resistance: 2.5 }), (4 / (Math.PI * 8 + 5.72)) * Math.log((Math.PI * 8) / 5.72 + 1), 1e-12);
  // dt = 10.72 m, larger than B.
  close(groundFloorU({ B: 8, w: 0.3, conductivity: 2, resistance: 5 }), 2 / (0.457 * 8 + 10.72), 1e-12);
});

test('charring starts behind two boards of 15 mm after 49 minutes', () => {
  const { detail } = get('fundering-hsb-gevel');
  const fire = fireOf(buildUp(detail, compose(detail, families), 'gevel'), library.properties);
  assert.deepEqual(fire.boards.map(Math.round), [15, 15]);
  close(fire.charringStart, 2.8 * 22.5 - 14, 1e-6);
});
