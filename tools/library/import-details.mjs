// Writes the details of the library. A detail holds no shapes: every row places a
// type of the library. Sizes in millimetres, x to the right (outside) and y up.
//   node tools/library/import-details.mjs
import { restoration } from './details-restoration.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFamily, resolve } from './src/engine.mjs';
import { evaluate, references } from './src/formula.mjs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { DETAIL_SCHEMA_ID, build as buildLayers } from './import-layers.mjs';
import { compose, readDetail } from './src/detail.mjs';
import { withHeat } from './details-heat.mjs';
import { rowHouses } from './details-row-houses.mjs';
import { placeOf } from './housing-places.mjs';
import { halls } from './details-halls.mjs';
import { hospital } from './details-hospital.mjs';
import { APART, renovation } from './details-renovation.mjs';
import { apartments } from './details-apartments.mjs';
import { CATNIC } from './layers-openings.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.5.0';
const DATE = '2026-12-23';
const HOME = '/library/nl/details';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const families = new Map(buildLayers().map(({ path, document }) => [path.split('/').pop(), readFamily(JSON.parse(document))]));
const byPath = new Map([...families.values()].map((f) => [f.path, f]));
const typeOf = (ref) => {
  const [folder, id] = ref.split('/');
  const type = families.get(folder)?.types.find((t) => t.id === id);
  if (!type) throw new Error(`${ref} is not in the library`);
  return { family: families.get(folder), path: type.path };
};
/** What a layer or section takes up across its length. */
const across = (ref) => { const { family, path } = typeOf(ref); const { values } = resolve(family, path); return values.d ?? values.h; };

/** Heights in the detail: the top or underside of a component, measured from the datum. */
const level = (edge, component, nl, en, more = {}) => ({ component, edge, names: T(nl, en), ...more });
const OVER = (component, nl, en) => level('top', component, `bk. ${nl}`, `top of ${en}`);
const UNDER = (component, nl, en) => level('bottom', component, `ok. ${nl}`, `u/s ${en}`);
/**
 * How high the datum of a detail lies above the ground floor, by its place in the building. A floor
 * or roof higher up is not at peil = 0. The heights are examples: storeys of 3000, and 2700 in an
 * existing house.
 */
const HEIGHTS = {
  'verdiepingsvloer-langsgevel': 3000, 'verdiepingsvloer-kopgevel': 3000, 'verdiepingsvloer-woningscheiding': 3000, 'verdiepingsvloer-trapgat': 3000, 'aanbouw-doorbraak': 3000,
  'kozijn-onderdorpel': 850, 'kozijn-bovendorpel': 2450, 'voordeur-bovendorpel': 2450, dakvoet: 6000, 'ligger-oplegging': 2910,
  'dakkapel-onderdorpel': 7000, 'dakkapel-dakrand': 8400, 'dakkapel-hellend-dak': 8800, dakrand: 2750, 'aanbouw-dakrand': 2640, lichtkoepel: 2860,
  'verdiepingsvloer-hsb-gevel': 3000, 'vloer-langs-betonwand': 3000, 'vloer-tussen-kozijnen': 3000, 'woningscheiding-hsb': 3000, 'galerij-clt': 6000, 'galerij-kozijn': 6000,
  ...Object.fromEntries([['vloer-langsgevel', 3000], ['vloer-woningscheiding', 3000], ['balkon', 3000], ['galerij', 3000], ['trapbordes', 3000], ['geveldrager', 9000], ['woningentree', 3000], ['dakrand', 11910], ['dak-woningscheiding', 11910]].map(([id, at]) => [`appartement-${id}`, at])),
  'dak-woningscheiding': 9000, 'dak-trappenhuis': 9000, 'dakrand-clt': 9000, 'dakrand-kozijn': 9000,
  ...Object.fromEntries(['doorbraak-ligger-onder', 'doorbraak-ligger-in-vloer', 'doorbraak-oplegging-wand', 'doorbraak-oplegging-kolom', 'doorbraak-woningscheiding', 'doorbraak-achtergevel', 'sparing-vloer', 'aanbouw-dak-bestaand'].map((id) => [`verbouw-${id}`, 2700])),
  ...Object.fromEntries(['balkkop-houtlas', 'balkkop-epoxy', 'binnenisolatie-balkkop'].map((id) => [`restauratie-${id}`, 3200])), 'restauratie-dakvoet-bakgoot': 6400, 'restauratie-leien-dakvoet': 6400,
};
const PEIL = (component) => level('top', component, 'peil', 'datum', { datum: true });
const RAW = (component) => OVER(component, 'ruwe vloer', 'bare floor');
const GRADE = (component) => level('top', component, 'maaiveld', 'ground level');
const STOREY = [level('top', 'dekvloer-1', 'vloerpeil', 'floor level', { datum: true }), OVER('ballastlaag-1', 'split', 'grit'), UNDER('clt-paneel-1', 'CLT-vloer', 'CLT floor')];
const ROOF_ON = (covering) => [level('top', 'clt-paneel-1', 'bk. CLT-dak', 'top of CLT roof', { datum: true }), OVER(covering, 'dakbedekking', 'roofing'), UNDER('clt-paneel-1', 'CLT-dak', 'CLT roof')];
const ROOF = ROOF_ON('strook-1');
const WINDOWS = [UNDER('kozijnhout-1', 'kozijn', 'window'), OVER('kozijnhout-3', 'kozijn', 'window')].map((l) => ({ ...l, side: 'right' }));

const flat = (group, ref, x, y, L, more = {}) => ({ group, ref, position: [x, y], values: L ? { L } : {}, ...more });
/** What shows of a hollow-core slab of 200 with its edge at x and its underside at y: its cores and profiled edge, or its cores lengthwise. */
const cores = (x, y, more = {}) => [['zij', 1], ['kop', 0]].map(([id, side]) => flat('core', `kanaal/${id}-200`, x, y, null, { when: `overspanning == ${side}`, ...more }));
/** Standing: x is its left face, y its foot. */
const up = (group, ref, x, y, L, more = {}) => flat(group, ref, x + across(ref), y, L, { rotation: 90, ...more });
const inner = (x, y, L) => [up('finish', 'plaat/gips-15', x, y, L), up('finish', 'plaat/gips-15', x + 15, y, L), up('board', 'plaat/multiplex-9', x + 30, y, L)];
const rails = (x, ...ys) => ys.map((y) => flat('cladding', 'gevelregel/28x59', x, y));
/** Surface resistance: one for all directions, or by the direction of the heat flow. */
const zone = (side, x0, y0, x1, y1, r) => ({ side, x0, y0, x1, y1, resistance: typeof r === 'number' ? { side: r, up: r, down: r } : r });
const AIR = { side: 0.13, up: 0.1, down: 0.17 };
/** What a build-up is for: the side heat goes, and whether an Rc is asked of it. */
const USE = { dak: 'roof', 'hellend-dak': 'roof', galerijvloer: 'outside', vloerrand: 'band', 'begane-grondvloer': 'ground', verdiepingsvloer: 'inner-floor', 'woningscheidende-wand': 'inner-wall', trappenhuiswand: 'inner-wall', voorzetwand: 'inner-wall', binnenwand: 'inner-wall', 'dubbele-wand': 'inner-wall' };
const line = (id, names, from, to) => ({ id, names: T(...names), use: USE[id] ?? 'facade', from, to });
const WALL = ['Gevel', 'Facade'];
const VENTILATED = ['De gevelbekleding met geventileerde spouw telt niet mee in de warmteberekening.', 'The cladding with its ventilated cavity is left out of the heat calculation.'];
const GROUND = ['Vloer van 8 m breed (B = 8 m) boven een kruipruimte, met 20 m grond eromheen. De lucht in de kruipruimte telt als stilstaande laag en de U-waarde volgt NEN-EN-ISO 13370 voor een vloer op de grond. Met ventilatie in de kruipruimte is het verlies groter.', 'Floor 8 m wide (B = 8 m) above a crawl space, with 20 m of soil around it. The air in the crawl space counts as a still layer and the U value follows ISO 13370 for a floor on the ground. With ventilation of the crawl space the loss is larger.'];
/** The slabs of 300 beside the first one, whose edge lies at x, on supports between `low` and the slabs at `high`. */
const pavers = (x, low, high, end) => [
  flat('finish', 'plaat/betontegel-50', x + 4, high, 300), ...(end > x + 308 ? [flat('finish', 'plaat/betontegel-50', x + 308, high, end - x - 308)] : []),
  up('connector', 'tegeldrager-doorsnede/d200', x - 300, low, 0, { values: { L: high - low, nok: 0 } }), up('connector', 'tegeldrager-doorsnede/d200', x + 2 - 100, low, high - low),
];
const PAVERS = ['De tegels van 300 x 300 liggen op verstelbare tegeldragers: één onder elk kruispunt van de voegen, met een nok die de voeg open houdt.', 'The slabs of 300 x 300 lie on adjustable supports: one below each crossing of the joints, with a spacer that keeps the joint open.'];
const GRIT = ['De laag op de CLT-vloer is los split, als massa tegen geluid.', 'The layer on the CLT floor is loose grit, as mass against sound.'];
const STUDS = ['De stijlen van de HSB-wand staan niet in deze doorsnede; de U-waarde is die van het geïsoleerde vlak.', 'The studs of the timber-frame wall are not in this section; the U value is that of the insulated part.'];

/** A window head: x is its inner face, top the upper side. The glass runs down to the edge. */
const head = (x, top) => [
  flat('frame', 'kozijnhout/kozijnverhoging-117x114', x, top - 117), flat('frame', 'kozijnhout/bovendorpel-67x114', x, top - 160),
  up('glass', 'isolatieglas/hr-plus-plus-24', x + 27, 0, top - 145, { values: { L: top - 145, rand: 1 } }), up('frame', 'houten-deel/17x21', x + 6, top - 160),
];
/** What shows behind the section. `seen` is the side of the type one looks at; its outlines run along x or y over `length`. */
const beyond = (group, ref, seen, along, x, y, length, more = {}) => ({ group, ref, seen, along, position: [x, y], length, ...more });
/** The reveal of an opening from x0 to x1, seen behind the section between y and y + length. */
const reveal = (kind, x0, x1, y, length, more = {}) => beyond(kind === 'metselwerk' || kind === 'gevelplaat' ? 'cladding' : 'finish', `dagkant/${kind}`, 'left', 'y', x0, y, length, { values: { d: x1 - x0 }, ...more });
/** The same seen from above in a horizontal section: from y0 to y1, over `length` from x. */
const revealFlat = (kind, x, length, y0, y1) => ({ ...reveal(kind, y0, y1, 0, length), along: 'x', position: [x, y0] });
/** Both reveals of a window in a timber-frame facade; x is the inner face of the frame. */
const reveals = (x, y, length) => [reveal('gips', x - 147, x, y, length), reveal('gevelplaat', x + 114, x + 230, y, length)];
/** The jamb of a window with its outer face at x + 114, and the bead beside the glass. */
const jamb = (x, y, length, bead = true) => [...reveals(x, y, length), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', x + 114, y, length, { mirror: true }), ...(bead ? [beyond('frame', 'houten-deel/17x21', 'left', 'y', x + 6, y, length)] : [])];
/**
 * The place of a window in a facade with brickwork. It is drawn with a reveal of 60 and moves inwards
 * with a deeper one. Up to 100 the frame stands beside the brickwork, deeper it stands behind it.
 */
const DEEPER = '(negge - 60)';
const shift = (row, ...moves) => ({ ...row, formulas: [...(row.formulas ?? []), ...moves.map(([at, sign]) => { const [key, k] = at.split('.'); return { at, expression: `${row[key]?.[k] ?? row[key]} ${sign} ${DEEPER}` }; })] });
const WINDOW = {
  /** Sizes that are common. In between, any depth goes at which the frame stands beside the brickwork or behind it. */
  choice: [60, 50, 60, 70, 75, 80, 110],
  range: (framed) => [{ min: 30, max: 80 }, { min: 110, max: framed ? 110 : 120 }],
  /** What stands between the inner room and the frame: `in` moves along x, `less` becomes shorter. */
  in: (rows) => [rows].flat().map((r) => shift(r, ['position.0', '-'])),
  less: (row) => shift(row, ['values.L', '-']),
  up: (rows) => [rows].flat().map((r) => shift(r, ['position.1', '+'])),
  sill: () => shift(flat('cladding', 'waterslag-doorsnede/aluminium-2', 1032, 541, null, { values: { b: 108 } }), ['position.0', '-'], ['values.b', '+']),
  /** The brickwork below a window ends under the sill flashing, which comes lower with a deeper reveal. */
  parapet: () => up('cladding', 'steenlaag/baksteen-100', 1010, 0, 560, { formulas: [{ at: 'values.L', expression: `560 - 0.268 * ${DEEPER}` }] }),
  /** What shows of the opening above or below: reveal inside from x, frame, and reveal of the brickwork over [y, length]. */
  behind: (x, [y, L], [y1, L1], [y2, L2]) => [shift(reveal('gips', x, 936, y, L), ['values.d', '-']), shift(reveal('metselwerk', 1050, 1110, y2, L2), ['position.0', '-'], ['values.d', '+']), shift(beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 1050, y1, L1, { mirror: true }), ['position.0', '-'])],
  size: (at) => ({ along: 'x', at, stops: [1050, 1110], group: 'frame', parameter: 'negge', free: { anchor: 1050, stops: ['1110 - negge', '1110'] } }),
  /**
   * The jamb, in a horizontal section: glass, bead, frame, brickwork and what `closes` the cavity.
   * `x` is the face of the reveal inside, `lining` the inner face of the wall.
   */
  jamb: (x, lining, closes) => [
    ...WINDOW.up([flat('glass', 'isolatieglas/hr-plus-plus-24', 0, 123, 218, { values: { L: 218, rand: 1 } }), flat('frame', 'houten-deel/17x21', 203, 147), flat('frame', 'kozijnhout/stijl-spouwlat-67x114', 203, 60)]),
    ...closes, flat('cladding', 'steenlaag/baksteen-100', 280, 0, 620, { formulas: [{ at: 'position.0', expression: '280 - if(negge > 100, 30, 0)' }, { at: 'values.L', expression: '620 + if(negge > 100, 30, 0)' }] }),
    { ...shift(up('membrane', 'strook/afdichtband-10', 270, 62, 38), ['position.1', '+'], ['values.L', '-']), when: 'negge < 100' }, flat('membrane', 'voegband/schuimband', 250, 100, null, { values: { L: 20, d: 10 }, when: 'negge > 100', formulas: [{ at: 'values.d', expression: 'max(1, negge - 100)' }] }),
    shift(up('finish', 'plaat/gips-12-5', x, 174, lining - 174), ['position.1', '+'], ['values.L', '-']),
  ],
  jambBehind: (x) => [shift(revealFlat('vensterbank', 0, x, 174, 440), ['position.1', '+'], ['values.d', '-']), shift(beyond('frame', 'kozijnhout/onderdorpel-67x114', 'top', 'x', 0, 174, 233, { mirror: true }), ['position.1', '+']),
    { ...shift(revealFlat('aluminium', 0, 270, -30, 60), ['values.d', '+']), formulas: [{ at: 'values.d', expression: `90 + ${DEEPER}` }, { at: 'length', expression: '270 - if(negge > 100, 20, 0)' }] }],
  jambSize: { along: 'y', at: 130, stops: [0, 60], group: 'frame', parameter: 'negge', free: { anchor: 0, stops: ['0', 'negge'] } },
  note: ['De negge is vrij in te vullen; 50 tot 75 mm is gangbaar. Tot 80 mm staat het kozijn naast het metselwerk met een voeg van 10 mm en voorgecomprimeerd band; vanaf 110 mm staat het erachter. Bevestiging en speling volgen uit het gekozen kozijn.', 'Any depth of the reveal can be filled in; 50 to 75 mm is common. Up to 80 mm the frame stands beside the brickwork with a joint of 10 mm and precompressed tape; from 110 mm on it stands behind it. Fixings and tolerances follow from the chosen window.'],
};
/**
 * What closes the cavity round a frame. In a wall with its insulation from x = 800 on the inner leaf a batten runs all
 * round: as deep as the insulation and 10 more, 5 clear of the leaf with an airtight strip between them. In a
 * timber-frame wall a small batten stands in the cavity, against the sheathing. The frame bears on the batten with a seal in
 * its groove, and a water-repelling strip hangs into the cavity beside and below it. After the principle details of
 * KVT 2010, part 11.
 */
const held = 'ankers * schroeven == 1';
const ANCHORED = { hol: (x, y, rotation) => flat('connector', 'schroef/betonschroef-8x70', x, y, null, { rotation, when: held }), steen: (x, y, rotation) => flat('connector', 'schroef/betonschroef-6x50', x, y, null, { rotation, when: held }), hout: (x, y, rotation) => fixed('5x60', x, y, rotation) };
/** The damp-proof course above a frame, that shortens with a deeper reveal. */
const course = (x, y, values) => shift(flat('membrane', 'waterkering/epdm-2', x, y, null, { values: { ...values, n: 20 } }), ['values.b', '-']);
const LINTEL_JOINT = ['open stootvoeg boven de latei, h.o.h. ca. 1000 mm', 'open head joint above the lintel, at about 1000 mm'];
/**
 * What carries the outer leaf above an opening, with its underside `latei_hoogte` above the frame. A pressed
 * lintel of 3 lies below the first course or a soldier course. With reinforcement in the bed joints the masonry
 * carries itself, and the course below hangs on hooks. A stone lintel takes three courses.
 */
const LINTELS = [['Catnic-latei', 'Catnic lintel'], ['Rollaag op Catnic-latei', 'Soldier course on a Catnic lintel'], ['Murfor in de lintvoegen', 'Murfor in the bed joints'], ['Rollaag met Murfor en lateihaken', 'Soldier course with Murfor and hooks'], ['Natuursteen, hardsteen 100 x 175', 'Natural stone, bluestone 100 x 175']];
const [STEEL_LINTEL, REINFORCED, SOLDIER] = ['latei_buitenblad < 2', 'if(latei_buitenblad == 2, 3, latei_buitenblad) == 3', 'if(latei_buitenblad == 1, 3, latei_buitenblad) == 3'];
const HUNG_AT = '600 + latei_hoogte';
/** Where the soldier course starts, and the brickwork in stretcher bond. */
const SOLDIER_AT = `${HUNG_AT} + if(latei_buitenblad == 1, 3, 0)`;
const BOND_AT = `${HUNG_AT} + if(latei_buitenblad == 0, 3, if(latei_buitenblad == 1, 225.5, if(latei_buitenblad == 3, 222.5, if(latei_buitenblad == 4, 187.5, 0))))`;
/** The middle of the first reinforced joint: above the course that hangs. */
const JOINT_AT = `${HUNG_AT} + if(latei_buitenblad == 3, 216.25, 56.25)`;
const at = (row, moves) => ({ ...row, formulas: Object.entries(moves).map(([key, expression]) => ({ at: key, expression })) });
const lintel = () => [
  at(flat('structure', 'lateiprofiel/catnic-pg-91', 1007, 610, null, { when: STEEL_LINTEL, typeBy: 'lateiprofiel/catnic-pg-{latei_rug}' }), { 'position.0': '1019 - latei_terug', 'position.1': HUNG_AT }),
  at(up('cladding', 'steenlaag/rollaag-100', 1010, 613, 222.5, { when: SOLDIER }), { 'position.1': SOLDIER_AT }),
  at(flat('cladding', 'natuursteenlatei/hardsteen-100x175', 1010, 610, null, { when: 'latei_buitenblad == 4' }), { 'position.1': HUNG_AT }),
  at(up('cladding', 'steenlaag/baksteen-100', 1010, 613, 627), { 'position.1': BOND_AT, 'values.L': `1240 - (${BOND_AT})` }), at(up('core', 'stootvoeg/open-100', 1010, 613, 50, { mark: LINTEL_JOINT, when: 'stootvoegen == 1' }), { 'position.1': BOND_AT }),
  // Drawn on top of the brickwork.
  ...[0, 62.5].map((more) => at(flat('connector', 'lintvoegwapening-doorsnede/murfor-rnd-s-50', 1035, 666.25 + more, null, { when: REINFORCED }), { 'position.1': `${JOINT_AT} + ${more}` })),
  at(flat('connector', 'lateihaak-doorsnede/v-40', 1033, 666.25, null, { when: REINFORCED, typeBy: 'lateihaak-doorsnede/v-40', variants: [{ when: 'latei_buitenblad == 3', typeBy: 'lateihaak-doorsnede/v-150' }] }), { 'position.1': JOINT_AT }),
  // Set higher, the lintel leaves the head of the frame in sight.
  at(up('cladding', 'plaat/gevelplaat-8', 1036, 602, 20, { when: 'latei_hoogte > 20', mark: ['afdekstrook tussen kozijn en latei', 'cover strip between frame and lintel'] }), { 'position.0': '1104 - negge', 'values.L': 'max(1, latei_hoogte - 2)' }),
];
/** The choices that go with it. Its underside can lie lower than the head of a frame that stands behind the brickwork. */
function lintelOf(rows) {
  if (!rows.some((r) => r.typeBy === 'lateiprofiel/catnic-pg-{latei_rug}')) return [];
  const framed = rows.some((r) => r.ref === 'spouwlat/vuren-46');
  return [
    { name: 'latei_buitenblad', names: T('Latei in het buitenblad', 'Lintel in the outer leaf'), default: 0, choices: LINTELS.map(([nl, en], value) => ({ value, names: T(nl, en) })) },
    { name: 'latei_rug', names: T('Hoogte van de Catnic-latei', 'Height of the Catnic lintel'), default: 91, unit: 'mm', choices: CATNIC.map(([value, span]) => ({ value, names: T(`${value} mm, opening tot ${span} mm`, `${value} mm, opening up to ${span} mm`), when: STEEL_LINTEL })) },
    { name: 'latei_hoogte', names: T('Onderkant latei boven het kozijn', 'Underside of the lintel above the frame'), default: 10, unit: 'mm', range: [{ min: 5, max: 60, when: 'negge < 100' }, { min: -40, max: 10, when: 'negge > 100' }], choices: [[-30, 'negge > 100'], [5], [10], ...[15, 20, 30, 40, 60].map((v) => [v, 'negge < 100'])].map(([value, when]) => ({ value, names: inMm(value), ...(when ? { when } : {}) })) },
    { name: 'latei_terug', names: T('Latei terug van het gevelvlak', 'Lintel set back from the face'), default: 12, unit: 'mm', range: [{ min: 12, max: framed ? 18 : 25, when: STEEL_LINTEL }], choices: (framed ? [12, 15, 18] : [12, 15, 20, 25]).map((value) => ({ value, names: inMm(value), when: STEEL_LINTEL })) },
  ];
}
/** Its two sizes in the drawing: the height above the frame, outside the facade, and the set-back below its front edge. */
const LINTEL_SIZES = [
  { along: 'y', at: 1140, stops: [600, 610], group: 'cladding', parameter: 'latei_hoogte', free: { anchor: 1110, at: '1140', stops: [[`min(600, ${HUNG_AT})`, 0], [`max(600, ${HUNG_AT})`, 0]] } },
  { along: 'x', at: 560, stops: [1098, 1110], group: 'structure', parameter: 'latei_terug', when: STEEL_LINTEL, free: { anchor: 1110, stops: ['1110 - latei_terug', '1110'] } },
];
/** The reveal of the brickwork above the glass ends below the lintel. */
const belowLintel = (rows) => rows.map((r) => (r.ref === 'dagkant/metselwerk' ? { ...r, formulas: [...(r.formulas ?? []), { at: 'length', expression: `${r.length} + latei_hoogte - 10` }] } : r));
/**
 * A front door that opens inwards, with two seals all round: one in the rebate and one below the lip of the
 * leaf, inside. At the sill the first one stands in the upstand and a drop seal is the second. The outer face of
 * the leaf lies at x = 990, that of the frame at 1050.
 */
const FIRST_SEAL = ['1e kierdichting: tochtprofiel in de sponning', 'first seal, in the rebate'];
const SECOND_SEAL = ['2e kierdichting: tochtprofiel onder de opdek', 'second seal, below the lip'];
const DOOR = {
  head: () => [flat('frame', 'kozijnhout/bovendorpel-deur-67x114', 936, 533), up('frame', 'opdekdeur/hout-72', 918, 200, 347), flat('seal', 'tochtprofiel-doorsnede/kader-4', 990, 540, null, { mark: FIRST_SEAL }), flat('seal', 'tochtprofiel-doorsnede/kader-4', 932, 555.5, null, { mark: SECOND_SEAL })],
  /** `y` is the underside of the sill. */
  sill: (y, L) => [
    flat('frame', 'drempel/deur-114x85', 936, y), up('frame', 'opdekdeur/hout-72', 918, y + 79, L), flat('frame', 'kozijnhout/weldorpel-40x48', 990, y + 91),
    flat('seal', 'tochtprofiel-doorsnede/kader-4', 994, y + 81, null, { rotation: 180, mark: ['1e kierdichting: tochtprofiel in de dorpel', 'first seal, in the sill'] }), flat('seal', 'valdorpel/alu-14x30', 941, y + 79, null, { mark: ['2e kierdichting: valdorpel in het deurblad', 'second seal: drop seal in the leaf'] }),
  ],
  note: ['De deur heeft een dubbele kierdichting. Het eerste tochtprofiel ligt in de sponning en keert wind en regen, het tweede ligt binnen onder de opdek en maakt de deur luchtdicht. Laat beide rondom doorlopen met dichte hoeken, ook achter scharnieren en sluitkommen. Onder de deur ligt het eerste profiel in de dorpel; het tweede is een valdorpel, die zakt als de deur sluit en in de hoeken op het profiel onder de opdek aansluit. De valdorpel is geen waterkering: daarvoor zorgen de weldorpel en de opstand van de dorpel.', 'The door has two seals. The first one lies in the rebate and stops wind and rain, the second one lies inside below the lip of the leaf and makes the door airtight. Let both run on all round with closed corners, also behind hinges and strikes. Below the door the first seal lies in the sill; the second is a drop seal, that comes down when the door closes and meets the seal below the lip in the corners. The drop seal does not keep out water: the weather bar and the upstand of the sill do.'],
  size: ['Het deurblad is 72 mm dik: 54 mm in de sponning, 4 mm voor de dichting en een opdek van 14 mm. De leverancier van de deur geeft de profielen, de speling en de sluitdruk.', 'The leaf is 72 mm thick: 54 mm in the rebate, 4 mm for the seal and a lip of 14 mm. The supplier of the door gives the seals, the clearances and the closing force.'],
};
const OPENING = {
  /** Above: the lintel with the brickwork on it, the damp-proof course and the batten, with the frame up to y = 600. */
  above: (framed) => [
    ...(framed ? [
      flat('timber', 'spouwlat/vuren-46', 970, 600, null, { values: { L: 27, s: 5 } }), fixed('5x60', 997, 623, LEFT), ...WINDOW.in(flat('seal', 'strook/afdichtband-10', 950, 595, 10)), course(970, 646, { L: 27, h: 160, s: 5, v: 41, b: 53 }),
    ] : [
      flat('timber', 'spouwlat/vuren-50', 805, 600, null, { values: { L: 175, s: 10 } }), up('seal', 'strook/luchtdicht-5', 800, 605, 40), ...WINDOW.in(flat('seal', 'strook/luchtdicht-5', 950, 595, 10)), course(800, 650, { L: 180, h: 180, s: 10, v: 40, b: 70 }),
    ]),
    ...lintel(),
  ],
  /** Below: the frame stands on y = 600. `kind` is what the bracket is fixed to. */
  below: (kind) => [
    ...(kind ? [
      // Clear of the back of the flashing, which lies further in with a reveal of more than 110.
      flat('timber', 'spouwlat/vuren-50', 805, 550, 175, { formulas: [{ at: 'values.L', expression: '175 - max(0, negge - 110)' }] }), up('seal', 'strook/luchtdicht-5', 800, 555, 40), ...WINDOW.in(flat('seal', 'strook/luchtdicht-5', 950, 600, 10)), up('membrane', 'strook/epdm-2', 980, 450, 150, { formulas: [{ at: 'position.0', expression: '980 - max(0, negge - 110)' }] }),
      flat('connector', 'hoekanker/70x70x3', 870, 550, null, { rotation: 180 }), ANCHORED[kind](803, 505, LEFT), fixed('5x40', 845, 547, UPWARD),
    ] : [flat('timber', 'spouwlat/vuren-46', 970, 554, 27), fixed('5x60', 997, 576, LEFT), ...WINDOW.in(flat('seal', 'strook/afdichtband-10', 950, 595, 10)), up('membrane', 'strook/epdm-2', 997, 450, 150)]), WINDOW.parapet(), WINDOW.sill(),
  ],
  /** Beside, in a horizontal section: the frame ends at x = 270. */
  beside: (kind) => (kind ? [
    up('timber', 'spouwlat/vuren-50', 270, 130, 175), flat('seal', 'strook/luchtdicht-5', 275, 305, 40), ...WINDOW.up(up('seal', 'strook/luchtdicht-5', 265, 148, 10)), flat('membrane', 'strook/epdm-2', 270, 128, 130),
    flat('connector', 'hoekanker/70x70x3', 390, 310, null, { rotation: 180 }), ANCHORED[kind](365, 307, UPWARD), fixed('5x40', 323, 275, LEFT),
  ] : [up('timber', 'spouwlat/vuren-46', 270, 113, 27), fixed('5x60', 293, 113, UPWARD), ...WINDOW.up(up('seal', 'strook/afdichtband-10', 265, 148, 10)), flat('membrane', 'strook/epdm-2', 270, 111, 130)]),
  /** Above a roof against the wall: the lintel with the brickwork from y = 710, and the damp-proof course that comes out above the flashing at y = 885. `foot` is the top of the roofing. */
  abutment: (framed, foot) => [
    flat('structure', 'lateiprofiel/catnic-pg-91', 1007, 707), up('cladding', 'steenlaag/baksteen-100', 1010, 710, 590), up('core', 'stootvoeg/open-100', 1010, 897.5, 50, { mark: ['open stootvoeg boven de waterkering, h.o.h. ca. 1000 mm', 'open head joint above the damp-proof course, at about 1000 mm'], when: 'stootvoegen == 1' }),
    flat('membrane', 'waterkering/spouw-2', ...(framed ? [970, 902, null, { values: { L: 40, h: 150, s: 15, v: 0, b: 98, n: 0 } }] : [800, 947, null, { values: { L: 210, h: 150, s: 60, v: 0, b: 98, n: 0 } }])),
    up('board', 'plaat/multiplex-18', 1092, foot, 703 - foot), up('membrane', 'strook/bitumen-5', 1110, foot, 868 - foot), up('membrane', 'strook/lood-2', 1115, 770, 117), flat('membrane', 'strook/lood-2', 1060, 885, 55),
  ],
  outlet: ['Boven het dak loopt een waterkering uit één stuk van het binnenblad schuin naar buiten, naar de lintvoeg boven de loodslabbe. Open stootvoegen in de laag erboven voeren het spouwwater af op het dak. De slabbe ligt ten minste 150 mm boven de dakbedekking.', 'Above the roof a damp-proof course in one piece slopes from the inner leaf outwards, to the bed joint above the lead flashing. Open head joints in the course above it drain the cavity onto the roof. The flashing lies at least 150 mm above the roofing.'],
  cavity: ['Rondom het kozijn staat een massieve spouwlat, 10 mm dieper dan de isolatie en 5 mm vrij van het binnenblad, met een luchtdichte band ertussen. Stalen hoekankers houden hem vast, ook naast en boven de opening. Het kozijn sluit met een afdichting op de lat aan.', 'A solid batten runs all round the frame, 10 mm deeper than the insulation and 5 mm clear of the inner leaf, with an airtight strip between them. Steel angle brackets hold it, beside and above the opening too. The frame meets the batten with a seal.'],
  framed: ['In de spouw staat rondom het kozijn een lat tegen de beplating. Het kozijn sluit met een afdichting op het HSB-element aan.', 'In the cavity a batten runs all round the frame, against the sheathing. The frame meets the timber-frame element with a seal.'],
  strips: ['Naast en onder het kozijn hangt een waterkerende strook van ten minste 80 en 100 mm in de spouw, vrij van isolatie en metselwerk.', 'Beside and below the frame a water-repelling strip of at least 80 and 100 mm hangs into the cavity, clear of insulation and brickwork.'],
  water: ['De waterkering is één stuk: ten minste 150 mm omhoog tegen het binnenblad, achter de isolatie langs, over de spouwlat, onder de latei door en met een druiprand voor het kozijn langs. Naast de opening steekt hij aan beide kanten 100 mm over.', 'The damp-proof course is one piece: at least 150 mm up the inner leaf, behind the insulation, over the batten, below the lintel and with a drip in front of the frame. It runs on 100 mm past the opening on both sides.'],
  steel: ['De latei is een Catnic-profiel van 3 mm gezet, thermisch verzinkt staal, eventueel gecoat. Type PG-91 gaat tot een opening van 1600 mm; een hogere rug gaat verder: 125 mm tot 2050, 150 mm tot 2500 en 215 mm tot 3300 mm (leveranciersblad van maart 2022). De rug staat strak tegen de spouwzijde van het metselwerk en de druiprand ligt 12 mm terug van het gevelvlak. Leg de latei aan weerszijden ten minste 150 mm op en ondersteun haar tot het metselwerk is verhard. Maat en oplegging volgen uit een berekening.', 'The lintel is a Catnic profile of 3 mm pressed, hot-dip galvanised steel, coated if wanted. Type PG-91 goes up to an opening of 1600 mm; a higher back goes further: 125 mm up to 2050, 150 mm up to 2500 and 215 mm up to 3300 mm (sheet of the supplier, March 2022). Its back stands tight against the cavity side of the brickwork and its drip lies 12 mm back from the face. Let it bear at least 150 mm on either side and prop it until the masonry has hardened. Its size and bearing follow from a calculation.'],
  other: ['Je kunt ook een andere latei kiezen. Met Murfor in de lintvoegen draagt het metselwerk zichzelf: roestvast, 50 mm breed, met ten minste 15 mm mortel tot het voegvlak en ten minste 250 mm voorbij de opening. De onderste laag hangt dan met een haak in elke stootvoeg, een rollaag met een haak in elke derde voeg. Houd het metselwerk gestempeld tot het sterk genoeg is. Een rollaag kan ook op de Catnic-latei staan. Een hardstenen latei draagt als balk; haar hoogte en een oplegging van 150 mm zijn een voorbeeld. Aantal lagen, maten en oplegging volgen altijd uit een berekening.', 'Another lintel can be chosen as well. With Murfor in the bed joints the masonry carries itself: stainless steel, 50 mm wide, with at least 15 mm of mortar to the face of the joint and at least 250 mm past the opening. The lowest course then hangs on a hook in every head joint, a soldier course on a hook in every third joint. Keep the masonry propped until it is strong enough. A soldier course can also stand on the Catnic lintel. A bluestone lintel works as a beam; its height and a bearing of 150 mm are an example. Number of layers, sizes and bearing always follow from a calculation.'],
  move: ['De latei is te verschuiven: vul de hoogte boven het kozijn en de afstand tot het gevelvlak in, of sleep haar in de tekening. Het metselwerk schuift mee. Hoger dan 20 mm boven het kozijn komt er een afdekstrook onder; staat het kozijn achter het metselwerk, dan kan de latei ook lager dan de bovenkant van het kozijn. Ligt een Catnic-latei verder dan 12 mm terug, dan staat haar rug los van het metselwerk: laat dat door de leverancier beoordelen.', 'The lintel can be moved: fill in its height above the frame and its distance to the face, or drag it in the drawing. The brickwork moves along. More than 20 mm above the frame a cover strip fills the gap; when the frame stands behind the brickwork the lintel can also lie lower than the top of the frame. When a Catnic lintel is set back more than 12 mm, its back stands clear of the brickwork: have that checked by the supplier.'],
  sizes: LINTEL_SIZES, seen: belowLintel, door: DOOR,
  source: ['Uitgangspunt voor de aansluiting: principedetails van KVT 2010, katern 11.', 'Starting point for the connection: principle details of KVT 2010, part 11.'],
};
/**
 * A cavity tie from its inner end at (x, y) on, towards `rotation`. It is driven 45 into the inner leaf and its waved end lies
 * 45 in the outer one; the disc presses on the insulation, `disc` from its start. In timber it has a thread and no disc.
 */
const tie = (x, y, rotation, { L = 300, disc = 215 } = {}) => { const [dx, dy] = { 0: [0, -2], 90: [2, 0], 180: [0, 2], 270: [-2, 0] }[rotation]; return flat('connector', `spouwanker/${disc ? 'inslag' : 'schroef'}-4`, x + dx, y + dy, null, { ...(rotation ? { rotation } : {}), values: { L, ...(disc ? { p: disc } : {}) } }); };
/** The roof edge along the next side of the roof. */
const edgeBeyond = (y) => [beyond('cladding', 'zetwerk/dakrandkap-190x60', 'left', 'x', 0, y, 895)];
const EDGE_BEYOND = ['De lijnen achter de doorsnede zijn de dakrand langs de volgende zijde van het dak.', 'The lines behind the section are the roof edge along the next side of the roof.'];
/** Outside air below such a head, on to the right edge. */
const below = (x, top, right) => [zone('outside', x + 51, 0, x + 114, top - 153, 0.04), zone('outside', x + 114, 0, right, top + 5, 0.04), zone('outside', x + 104, top - 10, x + 114, top + 5, 0.04)];
/** A window sill on the CLT upstand, with its glass up to the top edge. */
const sill = (top) => [flat('frame', 'kozijnhout/onderdorpel-67x114', 842, 920), up('glass', 'isolatieglas/hr-plus-plus-24', 869, 989, top - 989), up('frame', 'houten-deel/17x21', 848, 987)];
/** Storey floor of CLT with a low CLT upstand below the window. */
const cltFloor = (L) => [
  flat('structure', 'clt-paneel/clt-200-7s', 0, 485, L), flat('finish', 'ballastlaag/split-100', 0, 685, 845), flat('insulation', 'isolatielaag/steenwol-20', 0, 785, 845), flat('insulation', 'isolatielaag/steenwol-20', 0, 805, 845),
  flat('finish', 'dekvloer/zandcement-70', 0, 825, 838), up('insulation', 'isolatielaag/steenwol-7', 838, 825, 70), flat('membrane', 'strook/geluidsband-5', 845, 685, 60), up('structure', 'clt-paneel/clt-60-3s', 845, 690, 230),
];
const GLASS_ADDED = ['Het glas en de glaslat staan niet in de oorspronkelijke tekening en zijn toegevoegd voor de berekening. De afstandhouder in het glas telt niet mee.', 'The glass and its bead are not in the original drawing and were added for the calculation. The spacer of the glass is not included.'];
const INSTALLED = ['Dit is de psi-waarde van de inbouw: kozijn en glas zijn apart berekend en eraf gehaald.', 'This is the psi value of the installation: frame and glass were solved apart and taken off.'];
const BAND = ['De psi-waarde geldt voor de hele strook tussen de twee kozijnen. Kozijnen, glas en paneel zijn apart berekend en eraf gehaald.', 'The psi value covers the whole band between the two windows. Frames, glass and panel were solved apart and taken off.'];
const GRILLE = ['De oorspronkelijke tekening heeft hier ook een variant met een ventilatierooster in de bovendorpel; hier staat de dichte variant.', 'The original drawing also has a version with a ventilation grille in the head; this is the closed version.'];

/** Foils, tape and fixings that a principle detail leaves out. A foil stands with its middle on the face at x. */
const foil = (ref, x, y, L) => up('foil', `folie/${ref}`, x - across(`folie/${ref}`) / 2, y, L);
const foilFlat = (ref, x, y, L) => flat('foil', `folie/${ref}`, x, y - across(`folie/${ref}`) / 2, L);
const INSIDE = 'dampremmend';
const OUTSIDE = 'dampopen';
const TAPE = 60;
/** Tape over a joint: its middle at y. */
const tape = (x, y) => up('seal', 'folie/tape', x - 0.15, y - TAPE / 2, TAPE);
const tapeFlat = (x, y) => flat('seal', 'folie/tape', x - TAPE / 2, y - 0.15, TAPE);
const DOWN = 270;
const LEFT = 180;
const RIGHT = 0;
const UPWARD = 90;
const screw = (size, x, y, rotation) => flat('connector', `schroef/houtschroef-${size}`, x, y, null, { rotation });
/** The screws of an angle bracket, down into the floor and sideways into the wall. */
const fixed = (size, x, y, rotation) => ({ ...screw(size, x, y, rotation), when: 'ankers * schroeven == 1' });
const bolted = (x, y) => flat('connector', 'schroef/betonschroef-6x50', x, y, null, { rotation: DOWN, when: 'ankers * schroeven == 1' });
/** The battens behind vertical boards, seen beyond the section. */
const batten = (x, y, length) => beyond('cladding', 'houten-deel/18x46', 'bottom', 'y', x, y, length);

/**
 * The foundation below an insulated floor: a beam of 500 high on a pile or a strip, in sand. The floor
 * bears on `nibs` that go through its insulation of 150, which runs on over the beam up to `to`, with 10
 * to set the floor in between: its slab lies 660 above y. The width of the beam is a choice. It keeps
 * its right side at x + 500, or with `both` its middle. `L` is the width of the drawing, `beside` the
 * ground on the other side. With `cast` the inner leaf can be a concrete wall on the beam, from `cast.x`:
 * the floor then ends there, on nibs of its own. Put it after the floor in a detail.
 *
 * A shallow foundation has no beam but a narrower rib on a strip. In a facade the rib lies below the
 * floor and the inner leaf, up to `to`; the insulation and the outer leaf, with its outside at `face`,
 * run on down to the strip (see `deep`). Below a beam that is already there the strip is all that changes.
 */
const SINK = 310;
/** Nibs of 200 long at centres of 1000 along the wall. */
const AT_NIBS = { spacing: 1000, length: 200 };
const SETTING = ['stelruimte 10 mm', 'setting space 10 mm'];
const SHALLOW = 'fundering == 0';
/** The width of the beam or the rib, its right side and what that moves along with. */
const beamAt = (x, { both, to, existing }) => {
  const right = x + 500;
  const W = existing ? 'balkbreedte' : `if(${SHALLOW}, ribbreedte, balkbreedte)`;
  const R = both || existing ? `${right}` : `if(${SHALLOW}, ${to}, ${right})`;
  return { W, R, anchor: both ? { mean: [x, right] } : existing ? right : { shallow: to, piles: right } };
};
/** What stands on the beam outside the rib runs on down to the strip. */
const deep = (row, size = 'L') => ({ ...row, formulas: [...(row.formulas ?? []), { at: 'position.1', expression: `${row.position[1]} - if(${SHALLOW}, 500, 0)` }, ...(row.free?.y === 'still' ? [] : [{ at: `values.${size}`, expression: `${row.values[size]} + if(${SHALLOW}, 500, 0)` }])] });
/** How far the strip reaches past the rib and the outer leaf, and past a rib in the middle. */
const TOE = 150;
const TOES = 200;
const footing = (x, y, L, to, nibs, beside, { both = false, cast, existing = false, face } = {}) => {
  const right = x + 500;
  const { W, R, anchor } = beamAt(x, { both, to, existing });
  // Where the beam starts, its middle and its right side; `anchor` is what they move along with.
  const [from, middle, end] = both ? [`${x + 250} - ${W} / 2`, `${x + 250}`, `${x + 250} + ${W} / 2`] : [`${R} - ${W}`, `${R} - ${W} / 2`, R];
  const on = (row, expression) => ({ ...row, free: { ...row.free, x: { anchor } }, formulas: [{ at: 'position.0', expression }, ...(row.formulas ?? [])] });
  const still = (row) => ({ ...row, free: { ...row.free, y: 'still' } });
  const bar = (d, at, expression, cy, mark) => on(flat('rebar', `wapeningsdoorsnede/b500-${d}`, at, cy, null, { mark }), expression);
  const legs = ['bgls \u00d88-200, 3-snedig', 'links \u00d88-200, 3 legs'];
  const row = (cy, mark) => [0, 1, 2, 3].map((n) => bar(16, x + 51 + (398 * n) / 3, `${from} + 51 + (${W} - 102) * ${n} / 3`, cy, mark));
  const over = (group, ref, high, until, more) => {
    const own = flat(group, ref, x, y + (high ? 510 : 500), until - x, more);
    const free = on(own, from);
    const base = both ? W : `${until} - ${R} + ${W}`;
    return { ...free, free: { x: { anchor, until }, y: 'still' }, formulas: [...free.formulas, { at: 'values.L', expression: base }, ...(high ? [{ at: 'values.d', expression: 'EXTRA' }] : [])] };
  };
  /** In cast concrete with two leaves: the layer on the beam, on either side of the walls. */
  const aside = (group, ref, high, more) => [[cast.x, false], [cast.right, true]].map(([edge, far]) => {
    const own = flat(group, ref, far ? edge : x, y + (high ? 510 : 500), far ? right - edge : edge - x, more);
    const base = far ? `${end} - ${edge}` : `${edge} - (${from})`;
    return { ...own, free: { x: far ? { anchor: edge, until: anchor } : { anchor, until: edge }, y: 'still' }, formulas: [...(far ? [] : [{ at: 'position.0', expression: from }]), { at: 'values.L', expression: base }, ...(high ? [{ at: 'values.d', expression: 'EXTRA' }] : [])] };
  });
  const bearing = (list, until, when) => {
    const only = (row) => (when ? { ...row, when } : row);
    return [
      ...(both && when === CAST ? aside('insulation', 'isolatielaag/steenwol-10', false, { mark: SETTING }) : [over('insulation', 'isolatielaag/steenwol-10', false, until, { mark: SETTING })]).map(only),
      ...(both && when === CAST ? aside('insulation', 'opvulling/eps', true, { values: { L: 150, d: 50 } }) : [over('insulation', 'opvulling/eps', true, until, { values: { L: until - x, d: 50 } })]).map((r) => ({ ...r, when: when === CAST ? 'if(binnenblad == 2, EXTRA, 0) > 0' : when ? 'if(binnenblad == 2, 0, EXTRA) > 0' : 'EXTRA > 0' })),
      ...list.flatMap(([n, edge]) => [only({ ...up('nib', 'oplegnok/beton-120', n, y + 510, 150, { mark: ['oplegnok, h.o.h. 1000 mm', 'bearing nib, at 1000 mm'] }), free: { x: { anchor: edge }, y: 'foot' } }), only(still(flat('nib', 'strook/mortel-10', n, y + 500, 120, { free: { x: { anchor: edge } }, mark: ['ondersabeling van de nok, 10 mm', 'grout below the nib, 10 mm'] })))]),
    ];
  };
  const around = beside.map((r) => {
    // Beside a rib the ground outside is one piece, from the strip up.
    if (face && r.position[0] === face) return deep(r, 'd');
    if (r.position[0] !== right) return r;
    const far = right + r.values.L;
    if (!both) return existing ? r : { ...r, when: 'fundering == 1' };
    return { ...on(r, end), free: { x: { anchor, until: far } }, formulas: [{ at: 'position.0', expression: end }, { at: 'values.L', expression: `${far - x - 250} - ${W} / 2` }] };
  });
  const cx = x + 250;
  // Permanent formwork of EPS round a beam on piles; the pile goes through its bottom.
  const K = 80;
  const half = `${W} / 2 + ${K} - paalmaat / 2`;
  const box = existing ? [] : [
    on(up('insulation', `bekisting/ps-${K}`, x - K, y, 500), from), on(up('insulation', `bekisting/ps-${K}`, right, y, 500), `${end} + ${K}`),
    { ...on(flat('insulation', `bekisting/ps-${K}`, x - K, y - K, 185), `${from} - ${K}`), formulas: [{ at: 'position.0', expression: `${from} - ${K}` }, { at: 'values.L', expression: half }] },
    { ...on(flat('insulation', `bekisting/ps-${K}`, cx + 145, y - K, 185), `${middle} + paalmaat / 2`), formulas: [{ at: 'position.0', expression: `${middle} + paalmaat / 2` }, { at: 'values.L', expression: half }] },
  ].map((r) => ({ ...r, when: 'bekisting == 1' }));
  return [
    flat('ground', 'aanvulling/zand', 0, y - 440, 0, { values: { L, d: 440 } }), { ...flat('ground', 'kruipruimte/leeg', 0, y, 0, { values: { L: x, d: 510 } }), free: { x: { anchor: 0, until: anchor } }, formulas: [{ at: 'values.L', expression: from }] }, ...around, ...box,
    { ...on(up('pile', 'heipaal/vierkant-290', cx - 145, y - 130 - SINK, 130 + SINK), `${middle} + paalmaat / 2`), typeBy: 'heipaal/vierkant-{paalmaat}', variants: [{ when: 'paaltype == 1', typeBy: 'heipaal/rond-{paalmaat}' }] },
    both || existing
      ? { ...on(flat('pile', 'betonlaag/strook-200', cx - 450, y - 200, 900), `${middle} - ${W} / 2 - ${TOES}`), formulas: [{ at: 'position.0', expression: `${middle} - ${W} / 2 - ${TOES}` }, { at: 'values.L', expression: `${W} + ${2 * TOES}` }], when: SHALLOW }
      : { ...flat('pile', 'betonlaag/strook-200', to - 300 - TOE, y - 200, face - to + 300 + 2 * TOE), free: { x: { anchor: to, until: face }, y: 'still' }, formulas: [{ at: 'position.0', expression: `${to - TOE} - ribbreedte` }, { at: 'values.L', expression: `${face - to + 2 * TOE} + ribbreedte` }], when: SHALLOW },
    { ...on(flat('structure', 'funderingsbalk/500x500', x, y), from), typeBy: 'funderingsbalk/{balkbreedte}x500', ...(existing ? {} : { variants: [{ when: SHALLOW, typeBy: 'funderingsrib/{ribbreedte}x500' }] }) },
    ...[-95, 95].map((dx) => ({ ...on(up('rebar', 'wapeningsstaaf/b500-12', cx + dx - 6, y, 400, { mark: ['stekken 4\u00d812', 'starters 4\u00d812'] }), `${middle} + ${dx + 6}`), when: 'wapening * fundering == 1' })),
    ...bearing(nibs, to, cast && MASONRY), ...(cast ? bearing(cast.nibs, cast.x, CAST) : []),
    { ...on(flat('rebar', 'beugel/8-430x430', x + 35, y + 35, null, { mark: legs }), `${from} + 35`), typeBy: `beugel/8-{${W} - 70}x430` },
    on(flat('rebar', 'haakbeugel/8-430', x + 51 + (2 * 398) / 3, y + 35, null, { mark: legs }), `${from} + 51 + (${W} - 102) * 2 / 3`),
    ...row(y + 51, ['4\u00d816', '4\u00d816']), ...row(y + 449, ['4\u00d816', '4\u00d816']),
    bar(10, x + 48, `${from} + 48`, y + 250, ['2\u00d810', '2\u00d810']), bar(10, x + 452, `${from} + ${W} - 48`, y + 250, ['2\u00d810', '2\u00d810']),
  ];
};
/** The dimensions of the beam; they follow its width. */
const cageSizes = (x, y, b, h, { both = false, existing = false, to, face } = {}) => {
  const { W, R, anchor } = beamAt(x, { both, to, existing });
  const [from, end] = both ? [`${x + b / 2} - ${W} / 2`, `${x + b / 2} + ${W} / 2`] : [`${R} - ${W}`, R];
  const beam = existing ? {} : { when: 'fundering == 1' };
  const cage = [{ along: 'x', at: y - 80, stops: [x, x + b], group: 'rebar', free: { anchor, stops: [from, end] }, ...beam }, { along: 'y', at: x - 60, stops: [y, y + h], group: 'rebar', free: { anchor, at: `${from} - 60` }, ...beam }];
  if (existing) return cage;
  // On a strip: its width with the rib in it, and the heights of both.
  const out = both ? [[`${from} - ${TOES}`, anchor], [`${end} + ${TOES}`, anchor]] : [[`${from} - ${TOE}`, anchor], [`${face + TOE}`, face]];
  return [...cage,
    { along: 'x', at: y - 280, stops: [x - 200, x, x + b, x + b + 200], group: 'pile', free: { anchor, stops: [out[0], from, end, out[1]] }, when: SHALLOW },
    { along: 'y', at: x - 260, stops: [y - 200, y, y + h], group: 'pile', free: { anchor, at: `${out[0][0]} - 60` }, when: SHALLOW }];
};
const OLD_BEAM = [OVER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')];
/** `STRIP` stands for the strip footing, whatever its number is. */
const BEAM = [...OLD_BEAM.map((l) => ({ ...l, when: 'fundering == 1' })), { ...OVER('funderingsbalk-1', 'rib', 'rib'), when: SHALLOW }, { ...OVER('STRIP', 'strook', 'strip'), when: SHALLOW }, { ...UNDER('STRIP', 'strook', 'strip'), when: SHALLOW }];
const SLAB = UNDER('betonlaag-1', 'kanaalplaat', 'hollow-core slab');
const NIBS = ['De kanaalplaat ligt op nokken; tussen de nokken loopt de isolatie door. Een nok is 120 x 200 mm en ze liggen hart op hart 1000 mm. Ze tellen in de psi-waarde mee: ter plaatse van de nok is met de gemiddelde lambda over de lengte gerekend. De temperatuurfactor is daarmee ook een gemiddelde; bij de nok zelf is hij iets lager. Afstand en maat van de nokken geeft de leverancier.', 'The slab bears on nibs; between them the insulation runs on. A nib is 120 x 200 mm and they lie at 1000 mm centres. They count in the psi value: at a nib the mean lambda along the length was used. The temperature factor is a mean as well; at the nib itself it is slightly lower. The supplier gives their spacing and size.'];
const LOWERED = ['De fundering wijkt af van de oorspronkelijke tekening: de balk ligt lager en de vloer is een geïsoleerde kanaalplaat op nokken.', 'The foundation differs from the original drawing: the beam lies lower and the floor is an insulated hollow-core slab on nibs.'];
const REBAR = ['De wapening is een voorbeeld. De staven, de dekking en de balkmaat volgen uit de constructieberekening.', 'The reinforcement is an example. Bars, cover and beam size follow from the structural calculation.'];
const FORMWORK = ['Een PS-kist is een blijvende bekisting voor een balk op palen. De dikte van 80 mm is een voorbeeld. Reken met 5 mm extra betondekking, omdat het betonoppervlak niet te controleren is.', 'EPS formwork stays in place round a beam on piles. The thickness of 80 mm is an example. Allow 5 mm more concrete cover, as the surface of the concrete cannot be checked.'];
const PILES = ['De paal is een keuze van dit detail, met een voorbeeldmaat. Hij telt niet mee in de psi-waarde.', 'The pile is a choice of this detail, with an example size. It is left out of the psi value.'];
const ADDED = ['Folies, tape en schroeven staan niet in de oorspronkelijke tekening. Ze zijn een voorstel; maat en afstand van de schroeven volgen uit een berekening.', 'Foils, tape and screws are not in the original drawing. They are a proposal; size and spacing of the screws follow from a calculation.'];

/** What the reader can choose: a part on or off, or one of several sizes. A flag is 1 or 0. */
const YES = [{ value: 1, names: T('aan', 'on') }, { value: 0, names: T('uit', 'off') }];
const PARAMETERS = [
  { name: 'fundering', names: T('Fundering', 'Foundation'), default: 1, choices: [{ value: 0, names: T('op staal', 'shallow') }, { value: 1, names: T('op palen', 'on piles') }] },
  { name: 'overspanning', names: T('Richting van de vloer', 'Direction of the floor'), default: 1, choices: [{ value: 1, names: T('langs de wand, zijoplegging', 'along the wall, side bearing') }, { value: 0, names: T('haaks op de wand, kopoplegging', 'onto the wall, end bearing') }] },
  { name: 'paaltype', names: T('Paaltype', 'Pile type'), default: 0, choices: [{ value: 0, names: T('vierkant, prefab', 'square, precast') }, { value: 1, names: T('rond, prefab', 'round, precast') }] },
  { name: 'paalmaat', names: T('Paalmaat', 'Pile size'), default: 290, unit: 'mm', choices: [[220, 0], [250, 0], [290, 0], [320, 0], [300, 1], [400, 1]].map(([value, round]) => ({ value, names: round ? T(`\u00d8${value} mm`, `\u00d8${value} mm`) : T(`${value} x ${value} mm`, `${value} x ${value} mm`), when: `paaltype == ${round}` })) },
  { name: 'bekisting', names: T('Bekisting van de balk', 'Formwork of the beam'), default: 0, choices: [{ value: 0, names: T('geen, traditioneel', 'none, traditional') }, { value: 1, names: T('PS-kist, 80 mm', 'EPS formwork, 80 mm'), when: 'fundering == 1' }] },
  ...[['stuclaag', 'Stuclaag', 'Plaster'], ['designplint', 'Designplint', 'Design skirting'], ['rollaag', 'Rollaag onderin de gevel', 'Soldier course at the foot'], ['stootvoegen', 'Open stootvoegen', 'Open head joints'], ['plafond', 'Vrijhangend plafond', 'Suspended ceiling'], ['folie_binnen', 'Folie binnen', 'Foil inside'], ['folie_buiten', 'Folie buiten', 'Foil outside'], ['tape', 'Luchtdichte tape', 'Airtight tape'], ['gevelbekleding', 'Gevelbekleding', 'Cladding'], ['ankers', 'Hoekankers', 'Angle brackets'], ['schroeven', 'Schroeven', 'Screws'], ['wapening', 'Wapening', 'Reinforcement'], ['tegelwerk', 'Tegelwerk', 'Tiles']].map(([name, nl, en]) => ({ name, names: T(nl, en), default: 1, choices: YES })),
  { name: 'brandwerend', names: T('Uitvoering', 'Version'), default: 0, choices: [{ value: 0, names: T('zonder brandeis', 'no fire requirement') }, { value: 1, names: T('brandwerend, 30 minuten', 'fire-resisting, 30 minutes') }] },
];
/** Layers that can be made thicker; a detail names the sizes it offers, the first one being its own. */
const THICKNESS = { gevelisolatie: ['Isolatie in de gevel', 'Insulation in the facade'], spouwisolatie: ['Isolatie in de spouw', 'Insulation in the cavity'], vloerisolatie: ['Isolatie onder de vloer', 'Insulation below the floor'], dakisolatie: ['Isolatie op het dak', 'Insulation on the roof'], dekvloer: ['Dekvloer', 'Screed'], split: ['Splitlaag', 'Grit layer'], vloer: ['Dikte van de vloer', 'Thickness of the slab'], wand: ['Dikte per blad', 'Thickness of each leaf'], spouw: ['Spouw tussen de bladen', 'Cavity between the leaves'] };
THICKNESS.zwevend = ['Isolatie onder de dekvloer', 'Insulation below the screed'];
THICKNESS.negge = ['Negge (diepte van de dagkant)', 'Depth of the outer reveal'];
THICKNESS.wanddikte = ['Dikte van het binnenblad', 'Thickness of the inner leaf'];
THICKNESS.woningwand = ['Dikte van de woningscheidende wand', 'Thickness of the party wall'];
const inMm = (value) => (value ? T(`${value} mm`, `${value} mm`) : T('geen', 'none'));
const sizeOf = ([name, [own, ...values]]) => ({ name, names: T(...THICKNESS[name]), default: own, unit: 'mm', choices: values.map((value) => ({ value, names: inMm(value) })) });
const SCREED = [70, 50, 60, 70, 80, 90];
const SPLIT = [100, 60, 80, 100, 120, 150];
const ROOFING = [240, 240, 280, 320];
/** What an insulation layer can be made of. The first one is the detail's own; without sizes of its own a material takes those of the detail. */
const SOFT = [['glaswol', 'Glaswol', 'Glass wool'], ['steenwol', 'Steenwol', 'Stone wool']];
const MATERIALS = {
  spouwisolatie: { glaswol: [...SOFT, ['pir', 'PIR', 'PIR', [100, 120, 140]], ['rockwool-rockfit-mono-next', 'ROCKWOOL Rockfit Mono Next', 'ROCKWOOL Rockfit Mono Next', [120, 130, 140, 150, 160, 170, 180, 190, 200]], ['isover-mupan-ultra-xs', 'ISOVER Mupan Ultra XS', 'ISOVER Mupan Ultra XS', [128, 131, 138, 148, 157, 165]], ['kingspan-kooltherm-k108', 'Kingspan Kooltherm K108', 'Kingspan Kooltherm K108', [94, 103, 113, 125, 144]]] },
  gevelisolatie: { glaswol: SOFT },
  vloerisolatie: { eps: [['eps', 'EPS', 'EPS'], ['pir', 'PIR', 'PIR']] },
  zwevend: { eps: [['eps', 'EPS', 'EPS'], ...SOFT.slice(1)], steenwol: [...SOFT.slice(1), ['eps', 'EPS', 'EPS']] },
  dakisolatie: {
    pir: [['pir', 'PIR', 'PIR'], ['steenwol', 'Steenwol', 'Stone wool'], ['kingspan-therma-tr26', 'Kingspan Therma TR26', 'Kingspan Therma TR26', [100, 110, 120, 142, 160]], ['rockwool-rhinoxx', 'ROCKWOOL Rhinoxx', 'ROCKWOOL Rhinoxx', [120, 130, 140, 150, 160]]],
    steenwol: [['steenwol', 'Steenwol', 'Stone wool'], ['pir', 'PIR', 'PIR'], ['eps', 'EPS', 'EPS']],
  },
};
const MADE_OF = { spouwisolatie: ['Materiaal in de spouw', 'Material in the cavity'], gevelisolatie: ['Materiaal in de gevel', 'Material in the facade'], vloerisolatie: ['Materiaal onder de vloer', 'Material below the floor'], dakisolatie: ['Materiaal op het dak', 'Material on the roof'], zwevend: ['Materiaal onder de dekvloer', 'Material below the screed'] };
const MAKERS = ['Lambda en maten van een merk komen uit het productblad van de fabrikant. Het merk is een voorbeeld en geen aanbeveling; controleer het actuele productblad.', 'Lambda and sizes of a brand come from the data sheet of its maker. The brand is an example and not a recommendation; check the current data sheet.'];
/** Adds the choice of material to the layers that follow a thickness, and gives back its parameters by the name of that thickness. */
function materialsOf(rows, choices, least = 0) {
  const made = {};
  for (const [size, byOwn] of Object.entries(MATERIALS)) {
    if (!choices[size]) continue;
    for (const [own, options] of Object.entries(byOwn)) {
      const layers = rows.filter((r) => r.ref.startsWith(`isolatielaag/${own}-`) && r.typeBy?.includes(size));
      if (!layers.length) continue;
      const name = `${size}_materiaal`;
      for (const r of layers) r.variants = options.slice(1).map(([id], i) => ({ when: `${name} == ${i + 1}`, typeBy: r.typeBy.replace(`${own}-`, `${id}-`) }));
      const unique = [...new Set(choices[size].slice(1))];
      made[size] = [
        { name, names: T(...MADE_OF[size]), default: 0, choices: options.map(([, nl, en], value) => ({ value, names: T(nl, en) })) },
        { ...sizeOf([size, choices[size]]), choices: options.flatMap(([, , , sizes = unique], i) => sizes.filter((value) => value >= least).map((value) => ({ value, names: inMm(value), when: `${name} == ${i}` }))) },
      ];
    }
  }
  return made;
}
/** What the inner leaf is made of. In cast concrete the wall stands on the foundation beam and the storey floors are cast along. */
const SHELL = [['kalkzandsteen', 'Kalkzandsteen', 'Sand-lime brick'], ['poriso', 'Poriso', 'Poriso (clay block)'], ['gestort', 'Gietbouw, beton', 'Cast concrete'], ['prefab', 'Prefab beton', 'Precast concrete']];
const POURED = { name: 'binnenblad', names: T('Verdiepingsvloer', 'Storey floor'), default: 0, choices: [{ value: 0, names: T('Kanaalplaat', 'Hollow-core slab') }, { value: 2, names: T('Gietbouw, beton', 'Cast concrete') }] };
const INNER = (cast) => ({ name: 'binnenblad', names: T(...(cast ? ['Binnenblad', 'Inner leaf'] : ['Wand', 'Wall'])), default: 0, choices: SHELL.map(([, nl, en], value) => ({ value, names: T(nl, en) })).filter((c) => cast || c.value !== 2) });
const MASONRY = 'binnenblad != 2';
const CAST = 'binnenblad == 2';
/** The choice of the inner leaf. `shell` holds its own thickness and, with `cast`, the thicknesses that go with each material. */
function shellOf(shell, rows, choices) {
  if (!shell) return {};
  if (shell.cast) for (const r of rows) if (r.group === 'core') r.when = r.when.replace(/^overspanning == (\d)$/, 'if(binnenblad == 2, 9, overspanning) == $1');
  // A floor poured along with the wall has no joint to tape.
  if (shell.cast && rows.some((r) => r.ref.startsWith('betonlaag/kanaalplaat-') && !r.when)) for (const r of rows) if (r.ref === 'folie/tape') r.when = 'if(binnenblad == 2, 0, tape) == 1';
  for (const r of rows) {
    if (r.ref.startsWith('wandvlak/')) { r.typeBy ??= r.ref; r.variants = [{ when: 'binnenblad == 1', typeBy: 'wandvlak/poriso' }, { when: 'binnenblad >= 2', typeBy: 'wandvlak/beton' }]; continue; }
    const slab = r.ref.startsWith('betonlaag/kanaalplaat-');
    if (!slab && !/^steenlaag\/(kalkzandsteen|kimblok)-/.test(r.ref)) continue;
    r.typeBy ??= r.ref;
    const poured = shell.cast && !r.when ? [{ when: CAST, typeBy: slab ? r.typeBy.replace('kanaalplaat-', 'vloer-') : r.typeBy.replace(/^steenlaag\/[a-z]+-/, 'betonlaag/wand-gestort-') }] : [];
    r.variants = [...(r.ref.startsWith('steenlaag/kalkzandsteen-') ? [{ when: 'binnenblad == 1', typeBy: r.typeBy.replace('kalkzandsteen-', 'poriso-') }, { when: 'binnenblad == 3', typeBy: r.typeBy.replace('steenlaag/kalkzandsteen-', 'betonlaag/wand-prefab-') }] : []), ...poured];
    if (!r.variants.length) { delete r.variants; if (r.typeBy === r.ref) delete r.typeBy; }
  }
  if (!choices.wanddikte) return { binnenblad: [shell.floor ? POURED : INNER(shell.cast)] };
  const own = choices.wanddikte[0];
  const sizes = own === 100 ? [[100, 120, 150], [100, 120, 140], [180, 200, 250], [100, 120, 150]] : [[120, 150], [120, 140, 150], [180, 200, 250], [100, 120, 150]];
  return { wanddikte: [INNER(shell.cast), { ...sizeOf(['wanddikte', [own, own]]), choices: sizes.flatMap((list, i) => list.map((value) => ({ value, names: T(`${value} mm`, `${value} mm`), when: `binnenblad == ${i}` }))) }] };
}
/**
 * The choice of double or triple glazing. The outer face of the glass stays where it is: triple glass
 * takes 12 more towards the inside, with a bead of 15 that ends flush with the frame. The rooflight has room for it above.
 */
function glassOf(rows, behind) {
  const framed = rows.some((r) => /^kozijnhout\/(stijl|onderdorpel|bovendorpel)(-spouwlat)?-67x114/.test(r.ref));
  const velux = rows.some((r) => r.ref.startsWith('dakraam/'));
  if (!velux && !framed && !rows.some((r) => r.ref.startsWith('kozijnhout/koepelrand-'))) return [];
  if (!rows.some((r) => r.group === 'glass')) return [];
  for (const r of rows) {
    const swap = (typeBy) => { r.typeBy = r.ref; r.variants = [{ when: 'beglazing == 1', typeBy }]; };
    if (velux && (r.group === 'glass' || r.ref.startsWith('dakraam/'))) swap(r.ref.replace(/70$/, '66sg'));
    else if (r.group === 'glass') swap('isolatieglas/drievoudig-36');
    else if (r.group === 'frame' && r.ref === 'houten-deel/17x21') {
      swap('houten-deel/17x15');
      const [at, own, by] = r.rotation === 90 ? ['position.0', r.position[0], '- 12 * beglazing'] : ['position.1', r.position[1], '+ 12 * beglazing'];
      const moved = r.formulas?.find((f) => f.at === at);
      r.formulas = [...(r.formulas ?? []).filter((f) => f !== moved), { at, expression: `${moved?.expression ?? own} ${by}` }];
    }
  }
  for (const b of behind.filter((x) => x.group === 'frame' && x.ref === 'houten-deel/17x21')) { b.when = 'beglazing == 0'; behind.push({ ...b, id: `${b.id}-smal`, ref: 'houten-deel/17x15', position: [b.position[0] - (b.along === 'y' ? 6 : 0), b.position[1]], when: 'beglazing == 1' }); }
  return [{ name: 'beglazing', names: T('Beglazing', 'Glazing'), default: 0, choices: (velux ? [['VELUX 70, dubbel', 'VELUX 70, double'], ['VELUX 66SG, driedubbel', 'VELUX 66SG, triple']] : [['HR++, dubbel', 'HR++, double'], ['HR+++, driedubbel', 'HR+++, triple']]).map(([nl, en], value) => ({ value, names: T(nl, en) })) }];
}
/**
 * The choices of a foundation beam: its width and the level of its top below the finished floor. The
 * floor stays where it is: a lower beam gives higher nibs and a filling between them.
 */
const extraDepth = (choices, floors) => (floors ? `if(grondvloer >= 3, -130, ${depthOf(choices)})` : depthOf(choices));
const depthOf = (choices) => ['(balkpeil - 450)', ...[['dekvloer', 70], ['vloerisolatie', 150], ['zwevend', 20]].filter(([n]) => choices[n]).map(([n, own]) => `(${n} - ${own})`)].join(' - ');
function beamOf({ choices, floors, right, limit, cast, widths = [500, 600, 700, 800, 900], own = 500, ribs = right === undefined ? [400, 500, 600] : [300, 350, 400, 450], grown, existing, wall }) {
  const down = depthOf(choices);
  // A beam goes with piles and a rib with a strip.
  const only = (when, text) => (existing ? text : `if(${when}, ${text}, 9999)`);
  // The rib carries the walls and the nibs beside a wall of cast concrete.
  const least = cast ? 'if(binnenblad == 2, 600, 400)' : wall ? 'if(binnenblad == 2, wanddikte + 130, 300)' : String(ribs[0]);
  return [
    ...(existing ? [] : [{ name: 'ribbreedte', names: T('Breedte van de rib', 'Width of the rib'), default: ribs[0], unit: 'mm', choices: ribs.map((value) => ({ value, names: T(`${value} mm`, `${value} mm`), when: `${only(SHALLOW, least)} <= ${value}` })) }]),
    { name: 'balkbreedte', names: T('Breedte funderingsbalk', 'Width of the foundation beam'), default: own, unit: 'mm', choices: widths.map((value) => ({ value, names: T(`${value} mm`, `${value} mm`), when: right === undefined ? `${only('fundering == 1', [String(own), ...(cast ? [`if(binnenblad == 2, ${cast}, 0)`] : []), ...grown].join(' + '))} <= ${value}` : `${only('fundering == 1', [right - value, ...grown].join(' + '))} <= ${limit}` })) },
    { name: 'balkpeil', names: T('Bovenkant van de fundering', 'Top of the foundation'), default: 450, unit: 'mm', choices: [400, 450, 500, 550, 600, 650, 700, 750, 850].map((value) => ({ value, names: T(`${value} mm onder peil`, `${value} mm below datum`), when: floors ? `if(grondvloer >= 3, ${value === 450 ? 0 : -1}, ${down.replace('balkpeil', String(value))}) >= 0` : `${down.replace('balkpeil', String(value))} >= 0` })) },
  ];
}
const EPS = [150, 100, 150, 200, 250];

/**
 * Makes a detail follow its thicknesses. A `stretch` cuts the detail through the
 * layer at one place along an axis: what lies beyond moves along, what lies across
 * becomes longer or gets a thicker type.
 */
const FIXED = new Set(['opdekdeur', 'schroef', 'hoekanker', 'kozijnhout', 'gevelregel', 'isolatieglas', 'heipaal', 'wapeningsdoorsnede', 'wapeningsstaaf', 'haakbeugel']);
/** Parts that hang on one edge, at their own position: they move along with it, and only follow a thickness in height. */
const HUNG = new Set(['kanaal', 'vulblok']);
/** Parts with a height of their own, that only move along with their place. */
const RIGID = new Set(['grondvloer', 'grondvloerdruklaag', 'grondvloerisolatie']);
function follow({ stretch = [], choices, lifted, floors }, made, rows, behind, detail) {
  const delta = (name) => (name === 'balkpeil' ? `(${extraDepth(choices, floors)})` : `(${name} - ${choices[name][0]})`);
  const beyondAt = (axis, value, but) => stretch.filter((s) => s.axis === axis && value > s.at && s.by !== but).map((s) => delta(s.by));
  /** What an anchor moves: a place, or the middle between two places. */
  const pulled = (anchor) => {
    if (anchor.shallow !== undefined) {
      const [a, b] = [anchor.shallow, anchor.piles].map((v) => beyondAt('x', v).join(' + ') || '0');
      return a === b ? beyondAt('x', anchor.piles) : [`if(${SHALLOW}, ${a}, ${b})`];
    }
    if (!anchor.mean) return beyondAt('x', anchor); const all = anchor.mean.flatMap((v) => beyondAt('x', v)); return all.length ? [`(${all.join(' + ')}) / 2`] : [];
  };
  /** The ground outside and what stands just above it go with the finished floor, though they lie lower than its layers. */
  const lift = (x, y) => (lifted && x >= lifted.x && lifted.ys.includes(y) ? y + lifted.by : y);
  const put = (target, at, value, terms) => {
    if (!terms.length) return;
    const own = target.formulas.find((x) => x.at === at);
    if (own) own.expression += ` + ${terms.join(' + ')}`; else target.formulas.push({ at, expression: [value, ...terms].join(' + ') });
  };
  const thicker = (r, from, terms) => {
    const [folder, id] = r.ref.split('/');
    const numbers = [...id.matchAll(/\d+/g)];
    const pick = from === 'first' ? numbers.at(-2) : numbers.at(-1);
    const next = (text) => `${text.slice(0, pick.index)}{${[pick[0], ...terms].join(' + ')}}${text.slice(pick.index + pick[0].length)}`;
    if (!pick || r.typeBy) throw new Error(`${detail}: ${r.ref} has no thickness to change`);
    r.typeBy = `${folder}/${next(id)}`;
  };
  rows.forEach((r, i) => {
    r.formulas = [...(r.formulas ?? [])];
    const points = made[i].profiles.flatMap((p) => p.loops.flat());
    const folder = r.ref.split('/')[0];
    const turned = r.rotation === 90 || r.rotation === 270;
    ['x', 'y'].forEach((axis, k) => {
      const outer = Math.min(...points.map((p) => p[0]));
      const place = (v) => (k ? lift(outer, Math.round(v * 100) / 100) : v);
      const [lo, hi] = [Math.min(...points.map((p) => p[k])), Math.max(...points.map((p) => p[k]))].map(place);
      if (RIGID.has(folder)) { put(r, `position.${k}`, r.position[k], beyondAt(axis, r.position[k])); return; }
      const own = r.free?.[axis];
      // The parts of a foundation beam follow its side or middle, and a layer on it runs on up to its own end.
      if (typeof own === 'object' && !own.stay) {
        const moved = pulled(own.anchor);
        put(r, 'position.0', r.position[0], moved);
        if (own.until !== undefined) put(r, 'values.L', r.values.L, [...pulled(own.until), ...moved.map((m) => `-1 * ${m}`)]);
        return;
      }
      // What stands on the bare floor stays there: a thicker layer beside it only makes it longer.
      if (own?.stay) {
        const less = stretch.filter((s) => s.axis === axis && s.by === own.stay && r.position[k] + 100 > s.at && hi > s.at).map((s) => delta(s.by));
        put(r, `position.${k}`, r.position[k], stretch.filter((s) => s.axis === axis && r.position[k] > s.at && s.by !== own.stay).map((s) => delta(s.by)));
        if (r.values.L && (axis === 'x') !== turned) put(r, 'values.L', r.values.L, [...less, ...stretch.filter((s) => s.axis === axis && lo < s.at && hi > s.at && s.by !== own.stay).map((s) => delta(s.by))]);
        return;
      }
      if (own === 'foot') put(r, 'values.L', r.values.L, stretch.filter((s) => s.by === 'balkpeil').map((s) => delta(s.by)));
      const but = own ? 'balkpeil' : undefined;
      const fixed = FIXED.has(folder) || (HUNG.has(folder) && axis === 'x');
      put(r, `position.${k}`, r.position[k], beyondAt(axis, fixed && !HUNG.has(folder) ? (lo + hi) / 2 : place(r.position[k]), but));
      const across = stretch.filter((s) => s.axis === axis && lo < s.at && hi > s.at && s.by !== but).map((s) => delta(s.by));
      if (!across.length || fixed) return;
      const lengthwise = (axis === 'x') !== turned;
      if (r.values.L && lengthwise) { put(r, 'values.L', r.values.L, across); if (r.values.p) put(r, 'values.p', r.values.p, across); }
      else if (r.values.d) put(r, 'values.d', r.values.d, across);
      else thicker(r, /x\d+$/.test(r.ref) && lengthwise ? 'first' : 'last', across);
    });
  });
  behind.forEach((b) => {
    b.formulas = [...(b.formulas ?? [])];
    const stay = b.free?.y?.stay;
    ['x', 'y'].forEach((axis, k) => {
      put(b, `position.${k}`, b.position[k], beyondAt(axis, b.position[k], axis === 'y' ? stay : undefined));
      const crossed = (size) => stretch.filter((s) => s.axis === axis && b.position[k] < s.at && b.position[k] + size > s.at).map((s) => delta(s.by));
      // A stud that stands on the bare floor only gets longer, and one in a thicker wall gets deeper.
      const onFloor = axis === 'y' && stay ? stretch.filter((s) => s.axis === 'y' && s.by === stay && b.position[1] + 100 > s.at && b.position[1] + b.length > s.at && b.position[1] >= s.at).map((s) => delta(s.by)) : [];
      if (b.along === axis) put(b, 'length', b.length, [...crossed(b.length), ...onFloor]);
      else if (b.stud) { const terms = crossed(b.stud); if (terms.length) b.typeBy = b.ref.replace(/\d+$/, `{${[b.stud, ...terms].join(' + ')}}`); } else if (b.values?.d) put(b, 'values.d', b.values.d, crossed(b.values.d));
    });
  });
  /** Every other coordinate of the detail moves along in the same way. */
  return ({ frame, buildUps, heat, sizes, plane }, formulas) => {
    const own = { formulas };
    const move = (at, axis, value) => put(own, at, value, beyondAt(axis, value));
    const axisOf = (edge) => (['left', 'right'].includes(edge) ? 'x' : 'y');
    frame.forEach((v, i) => move(`frame.${i}`, i % 2 ? 'y' : 'x', v));
    buildUps.forEach((b, i) => ['from', 'to'].forEach((end) => b[end].forEach((v, k) => {
      move(`buildUps.${i}.${end}.${k}`, 'xy'[k], v);
    })));
    (sizes ?? []).forEach((s, i) => {
      if (s.free) {
        const set = (at, expression, anchor = s.free.anchor) => { own.formulas.push({ at, expression }); put(own, at, 0, pulled(anchor)); };
        s.free.stops?.forEach((stop, k) => set(`sizes.${i}.stops.${k}`, ...[stop].flat()));
        if (s.free.at) set(`sizes.${i}.at`, s.free.at); else move(`sizes.${i}.at`, 'y', s.at);
        if (!s.free.stops) s.stops.forEach((v, k) => move(`sizes.${i}.stops.${k}`, s.along, v));
        return;
      }
      move(`sizes.${i}.at`, s.along === 'x' ? 'y' : 'x', s.at); s.stops.forEach((v, k) => move(`sizes.${i}.stops.${k}`, s.along, v)); });
    if (!heat) return;
    const point = (at, v) => v.forEach((q, k) => move(`${at}.${k}`, 'xy'[k], q));
    heat.cuts.forEach((c, i) => (c.from ? point(`heat.cuts.${i}.from`, c.from) : move(`heat.cuts.${i}.at`, axisOf(c.edge), c.at)));
    heat.zones.forEach((z, i) => ['x0', 'y0', 'x1', 'y1'].forEach((key) => put(own, `heat.zones.${i}.${key}`, z[key], [...beyondAt(key[0], key[0] === 'y' ? lift(z.x0, z[key]) : z[key]), ...(z.deep && key === 'y0' ? [`if(${SHALLOW}, -500, 0)`] : [])])));
    heat.flanks.forEach((f, i) => {
      for (const key of ['innerAt', 'outerAt']) if (f[key]) point(`heat.flanks.${i}.${key}`, f[key]);
      for (const key of ['inner', 'outer', 'nta', 'to']) if (f[key] !== undefined) move(`heat.flanks.${i}.${key}`, axisOf(f.edge), f[key]);
      if (f.ground) put(own, `heat.flanks.${i}.ground.wall`, f.ground.wall, stretch.filter((s) => s.axis === 'x').map((s) => delta(s.by)));
    });
    (heat.nta?.reveals ?? []).forEach((r, i) => move(`heat.nta.reveals.${i}.at`, plane === 'horizontal' ? 'x' : 'y', r.at));
    if (heat.nta?.strip) for (const key of ['from', 'to']) move(`heat.nta.strip.${key}`, 'y', heat.nta.strip[key]);
  };
}

/** The choice a component hangs on, by its kind. */
function whenOf({ group, ref }) {
  if (ref === `folie/${INSIDE}`) return 'folie_binnen == 1';
  if (ref === `folie/${OUTSIDE}`) return 'folie_buiten == 1';
  if (ref === 'folie/tape') return 'tape == 1';
  if (group === 'pile') return 'fundering == 1';
  if (group === 'rebar') return 'wapening == 1';
  if (ref.startsWith('pleisterlaag/')) return 'stuclaag == 1';
  if (ref === 'plaat/designplint-15') return 'designplint == 1';
  if (ref.startsWith('schroef/')) return 'schroeven == 1';
  if (ref.startsWith('hoekanker/')) return 'ankers == 1';
  if (group === 'cladding' && /^(gevelregel|plaat|houten-deel)\//.test(ref)) return 'gevelbekleding == 1';
  return null;
}

const DETAILS = [
  {
    id: 'fundering-hsb-gevel', number: 'D-101', junctions: [{ position: '1', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering met HSB-gevel', 'Foundation with timber-frame facade'],
    text: ['Aansluiting van de begane grondvloer en de HSB-gevel op een funderingsbalk, met een opstand van CLT.', 'Ground floor and timber-frame facade on a foundation beam, with an upstand of CLT.'],
    beam: { right: 980, limit: 720 }, choices: { gevelisolatie: [235, 235, 285, 300], vloerisolatie: EPS, dekvloer: SCREED }, stretch: [{ by: 'balkpeil', axis: 'y', at: 315 }, { by: 'gevelisolatie', axis: 'x', at: 900 }, { by: 'dekvloer', axis: 'y', at: 750 }, { by: 'vloerisolatie', axis: 'y', at: 395 }],
    frame: [100, -560, 1200, 1350],
    parts: [
      flat('insulation', 'isolatielaag/eps-150', 0, 320, 870), flat('structure', 'betonlaag/kanaalplaat-200', 0, 470, 870), ...cores(870, 470),
      ...footing(480, -190, 1241, 870, [[750, 870]], [flat('ground', 'aanvulling/zand', 980, -190, 0, { values: { L: 261, d: 500 } }), flat('ground', 'aanvulling/zand', 957, 310, 0, { values: { L: 284, d: 360 } })], { face: 957 }),
      deep(up('membrane', 'strook/epdm-2', 870, 310, 680)), { ...flat('membrane', 'strook/epdm-2', 872, 310, 85), when: 'fundering == 1' },
      deep(up('insulation', 'isolatielaag/xps-70', 872, 312, 668)), deep(up('board', 'plaat/plint-15', 942, 312, 668)),
      flat('structure', 'strook/mortel-20', 730, 670, 140), up('structure', 'clt-paneel/clt-140-5s', 730, 690, 300),
      up('timber', 'houten-deel/38x235', 730, 990), up('insulation', 'isolatielaag/glaswol-235', 730, 1028, 555),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 670, 691), flat('finish', 'dekvloer/zandcement-70', 0, 690, 684), up('insulation', 'isolatielaag/steenwol-7', 684, 690, 70),
      ...inner(691, 690, 893), flat('connector', 'hoekanker/100x70x3', 621, 670),
      ...rails(986, 1000, 1350), up('cladding', 'plaat/gevelhout-18', 1014, 990, 593),
      foil(INSIDE, 730, 890, 693), tape(730, 890), tape(730, 690), foil(OUTSIDE, 965, 965, 618),
      screw('8x160', 800, 1028, DOWN), fixed('5x60', 718, 722, RIGHT), bolted(660, 673),
    ],
    behind: [batten(968, 990, 593)], sizes: cageSizes(480, -190, 500, 500, { to: 870, face: 957 }),
    levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB, GRADE('aanvulling-3'), ...BEAM],
    buildUps: [line('gevel', WALL, [600, 1250], [1240, 1250]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 900], [200, 320])],
    heat: {
      nibs: AT_NIBS, inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1241, extend: 20000 }, { edge: 'bottom', at: -630, extend: 20000 }, { edge: 'top', at: 1583, extend: 1000 }],
      zones: [zone('inside', 0, 760, 691, 1583, AIR), zone('outside', 942, 670, 986, 1583, 0.13), zone('outside', 986, 670, 1241, 1583, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 760, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 691, rsi: 0.17, rse: 0.04, ground: { wall: 274, conductivity: 2 } },
      ],
    },
    notes: [LOWERED, NIBS, FORMWORK, GROUND, VENTILATED, STUDS, ADDED, REBAR, PILES],
  },
  {
    id: 'verdiepingsvloer-hsb-gevel', number: 'D-201', junctions: [{ position: '10', met: false }], breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['Verdiepingsvloer met HSB-gevel', 'Storey floor with timber-frame facade'],
    text: ['CLT-vloer met split en een zwevende dekvloer tussen twee HSB-gevelelementen.', 'CLT floor with grit and a floating screed between two timber-frame facade elements.'],
    choices: { gevelisolatie: [235, 235, 285, 300], dekvloer: SCREED, split: SPLIT }, stretch: [{ by: 'gevelisolatie', axis: 'x', at: 760 }, { by: 'dekvloer', axis: 'y', at: 1030 }, { by: 'split', axis: 'y', at: 933 }],
    frame: [60, 420, 997, 1400],
    parts: [
      flat('structure', 'clt-paneel/clt-200-7s', 0, 683, 700), flat('finish', 'ballastlaag/split-100', 0, 883, 566),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 983, 561), flat('insulation', 'isolatielaag/steenwol-20', 0, 1003, 561), flat('finish', 'dekvloer/zandcement-70', 0, 1023, 561),
      flat('membrane', 'strook/geluidsband-5', 600, 883, 100), up('structure', 'clt-paneel/clt-100-5s', 600, 888, 195),
      up('timber', 'houten-deel/38x235', 600, 1083), up('timber', 'houten-deel/38x135', 700, 1045), up('insulation', 'isolatielaag/glaswol-135', 700, 721, 324), up('timber', 'houten-deel/38x135', 700, 683),
      flat('membrane', 'strook/geluidsband-5', 600, 678, 235), up('timber', 'houten-deel/38x235', 600, 640),
      up('insulation', 'isolatielaag/glaswol-235', 600, 1121, 550), up('insulation', 'isolatielaag/glaswol-235', 600, 0, 640),
      ...inner(561, 888, 783), ...inner(561, 0, 678), flat('connector', 'hoekanker/100x70x3', 491, 883),
      ...rails(856, 1111, 1313, 3, 353, 596), up('cladding', 'plaat/gevelhout-18', 884, 1083, 588), up('cladding', 'plaat/gevelhout-18', 884, 0, 678),
      flat('cladding', 'zetwerk/gevelband-150x398', 846, 683), flat('cladding', 'zetwerk/druiplijst-20x45', 836, 1066), flat('cladding', 'zetwerk/druiplijst-20x45', 836, 638),
      foil(INSIDE, 600, 983, 688), tape(600, 983), foil(INSIDE, 600, 0, 678), foilFlat(INSIDE, 600, 678, 100), tape(600, 883), foil(OUTSIDE, 835, 0, 1671),
      screw('8x160', 650, 1121, DOWN), screw('8x240', 650, 883, DOWN), fixed('5x60', 530, 886, DOWN), fixed('5x60', 588, 932, RIGHT),
    ],
    behind: [batten(838, 0, 678), batten(838, 1083, 588)],
    levels: STOREY,
    buildUps: [line('gevel', WALL, [500, 1250], [990, 1250]), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [250, 1300], [250, 500])],
    heat: {
      inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1671, extend: 1000 }],
      zones: [zone('inside', 0, 1093, 561, 1671, AIR), zone('inside', 0, 0, 561, 683, AIR), zone('outside', 700, 0, 997, 1671, 0.13)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 1093, outer: 883, rsi: 0.13, rse: 0.13 },
        { buildUp: 'gevel', edge: 'bottom', inner: 683, outer: 883, rsi: 0.13, rse: 0.13 },
      ],
    },
    notes: [GRIT, VENTILATED, STUDS, ADDED],
  },
  {
    id: 'dakrand-clt', number: 'D-501', junctions: [{ position: '68', met: false }], breaks: ['left', 'bottom'], subject: 'roof', names: ['Dakrand op CLT-dak', 'Roof edge on CLT roof'],
    text: ['Plat dak van CLT met een opstand van CLT boven een HSB-gevel.', 'Flat CLT roof with a CLT parapet above a timber-frame facade.'],
    choices: { gevelisolatie: [235, 235, 285, 300], dakisolatie: ROOFING }, stretch: [{ by: 'gevelisolatie', axis: 'x', at: 787 }, { by: 'dakisolatie', axis: 'y', at: 910 }],
    frame: [150, 540, 1180, 1540],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 683, 1016), flat('insulation', 'isolatielaag/steenwol-240', 0, 823, 894), flat('membrane', 'strook/bitumen-5', 0, 1063, 894),
      up('structure', 'clt-paneel/clt-120-5s', 896, 823, 614), up('membrane', 'strook/epdm-2', 894, 823, 614), up('timber', 'houten-deel/38x140', 894, 1437), flat('membrane', 'strook/epdm-2', 894, 1475, 140),
      flat('cladding', 'zetwerk/dakrandkap-190x60', 894, 1477),
      flat('membrane', 'strook/geluidsband-5', 781, 678, 235), up('timber', 'houten-deel/38x235', 781, 640), up('insulation', 'isolatielaag/glaswol-235', 781, 0, 640),
      ...inner(742, 0, 678), flat('connector', 'hoekanker/100x100x3', 794, 823),
      ...rails(1037, 1111, 1373, 3, 233, 609), up('cladding', 'plaat/gevelhout-18', 1065, 1083, 400), up('cladding', 'plaat/gevelhout-18', 1065, 0, 678), flat('cladding', 'zetwerk/gevelband-150x398', 1027, 683),
      foil(INSIDE, 781, 0, 678), foilFlat(INSIDE, 781, 678, 100), foil(OUTSIDE, 1016, 0, 1437),
      screw('8x180', 960, 823, DOWN), screw('8x160', 956, 1475, DOWN), fixed('5x60', 834, 826, DOWN), fixed('5x60', 891, 895, RIGHT),
    ],
    behind: [...edgeBeyond(1477), batten(1019, 0, 678), batten(1019, 1083, 400)],
    levels: [...ROOF, OVER('zetwerk-1', 'dakrand', 'roof edge')],
    buildUps: [line('gevel', WALL, [600, 575], [1150, 575]), line('dak', ['Dak', 'Roof'], [300, 500], [300, 1200])],
    heat: {
      inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
      zones: [zone('inside', 0, 0, 742, 683, AIR), zone('outside', 1016, 0, 1180, 1540, 0.13), zone('outside', 0, 823, 1180, 1540, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'bottom', inner: 683, outer: 1068, rsi: 0.13, rse: 0.13 },
        { buildUp: 'dak', edge: 'left', inner: 742, outer: 1016, rsi: 0.1, rse: 0.04 },
      ],
    },
    notes: [EDGE_BEYOND, ['Het afschot is niet getekend; de dakisolatie heeft de gemiddelde dikte.', 'The fall is not drawn; the roof insulation has its mean thickness.'], ['Het materiaal van de dakisolatie is een aanname: steenwol.', 'The material of the roof insulation is an assumption: stone wool.'], VENTILATED, STUDS],
  },
  {
    id: 'woningscheiding-hsb', number: 'D-401', breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', names: ['Woningscheidende HSB-wand', 'Timber-frame wall between dwellings'],
    text: ['Dubbele HSB-wand tussen twee woningen, met onderbroken CLT-vloeren.', 'Double timber-frame wall between two dwellings, with interrupted CLT floors.'],
    choices: { spouw: [34, 34, 50, 80, 100], dekvloer: SCREED, split: SPLIT }, stretch: [{ by: 'spouw', axis: 'x', at: 985 }, { by: 'dekvloer', axis: 'y', at: 418 }, { by: 'split', axis: 'y', at: 320 }],
    frame: [330, -330, 1640, 640],
    parts: [false, true].flatMap((mirror) => {
      const W = 1970;
      const h = (group, ref, x, y, L) => flat(group, ref, mirror ? W - x - L : x, y, L);
      const v = (group, ref, x, y, L) => up(group, ref, mirror ? W - x - across(ref) : x, y, L);
      const boards = (y, L) => [v('finish', 'plaat/gips-15', 840, y, L), v('finish', 'plaat/gips-15', 855, y, L), v('board', 'plaat/multiplex-9', 870, y, L)];
      return [
        h('structure', 'clt-paneel/clt-200-7s', 0, 43, 968), h('finish', 'ballastlaag/split-100', 0, 243, 840), h('insulation', 'isolatielaag/steenwol-20', 0, 343, 840), h('insulation', 'isolatielaag/steenwol-20', 0, 363, 840), h('finish', 'dekvloer/zandcement-70', 0, 383, 833), v('insulation', 'isolatielaag/steenwol-7', 833, 383, 70),
        // Bearing strips of 12: the frame above and the one below stand clear of the floor.
        h('membrane', 'strook/elastomeer-12', 879, 31, 89), h('membrane', 'strook/elastomeer-12', 879, 243, 89), v('timber', 'houten-deel/38x89', 879, -7), v('timber', 'houten-deel/38x89', 879, 255),
        v('insulation', 'isolatielaag/glaswol-89', 879, 293, 833), v('insulation', 'isolatielaag/glaswol-89', 879, -683, 676),
        // A ceiling hung clear of the floor above.
        ...[h('insulation', 'isolatielaag/glaswol-50', 0, -7, 840), h('finish', 'plaat/gips-12-5', 0, -69.5, 840), h('finish', 'plaat/gips-12-5', 0, -82, 840)].map((c) => ({ ...c, when: 'plafond == 1' })),
        ...[tape(879, 243), tape(879, 43)].map((t) => (mirror ? { ...t, position: [W - 879 + 0.15, t.position[1]] } : t)),
        ...[['8x240', 905, 243, DOWN], ['8x160', 940, 293, DOWN]].map(([size, x, y, turn]) => screw(size, mirror ? W - x : x, y, turn)),
        h('membrane', 'strook/geluidsband-5', 770, 243, 70), fixed('5x60', mirror ? W - 800 : 800, 251, DOWN), fixed('5x90', mirror ? W - 837 : 837, 280, mirror ? LEFT : RIGHT),
        ...boards(255, 871), ...boards(-683, 714), { ...flat('connector', 'hoekanker/70x70x3', mirror ? W - 770 : 770, 248), mirror },
      ];
    }),
    levels: STOREY,
    buildUps: [line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [700, 500], [1270, 500]), line('verdiepingsvloer', ['Woningscheidende vloer', 'Floor between dwellings'], [400, 600], [400, -100])],
    notes: [GRIT, ['Aan beide kanten is het warm, dus hier hoort geen psi-waarde bij.', 'Both sides are heated, so there is no psi value here.'], ADDED, ['Voor de geluidwering zijn een plafond, een randstrook langs de dekvloer en dikkere oplegbanden toegevoegd, en ligt er een band onder het hoekanker. De dichtheid en stijfheid van de lagen kiest een geluidadviseur: het detail is niet doorgerekend.', 'For sound insulation a ceiling, an edge strip beside the screed and thicker bearing strips were added, with a strip below the bracket. An acoustic engineer chooses the density and stiffness of the layers: the detail has not been calculated.']],
  },
  {
    id: 'kozijn-hsb-gevel', number: 'D-301', junctions: [{ position: '6', met: true }], plane: 'horizontal', breaks: ['left', 'right'], subject: 'opening', names: ['Kozijnstijl in HSB-gevel', 'Window jamb in timber-frame facade'],
    text: ['Horizontale doorsnede over een kozijnstijl met stelkozijn, tegen een CLT-wand met HSB ervoor.', 'Horizontal section through a window jamb with subframe, against a CLT wall with timber frame in front.'],
    choices: { gevelisolatie: [170, 170, 235, 285] }, stretch: [{ by: 'gevelisolatie', axis: 'y', at: 100 }],
    frame: [0, 0, 766, 400],
    parts: [
      flat('glass', 'isolatieglas/hr-plus-plus-24', 0, 186, 215, { values: { L: 215, rand: 1 } }), flat('frame', 'houten-deel/17x21', 200, 210), flat('frame', 'kozijnhout/stijl-67x114', 200, 123), flat('frame', 'kozijnhout/stelkozijn-61x60', 254.5, 174),
      flat('structure', 'clt-paneel/clt-120-5s', 292, 234, 474),
      flat('timber', 'houten-deel/38x170', 316, 64), flat('insulation', 'isolatielaag/glaswol-170', 354, 64, 412),
      up('finish', 'plaat/gips-15', 277, 234, 135), up('finish', 'plaat/gips-15', 262, 237, 147), flat('finish', 'plaat/gips-15', 277, 369, 489), flat('finish', 'plaat/gips-15', 292, 354, 474),
      flat('cladding', 'houten-deel/18x46', 298, 46), flat('cladding', 'houten-deel/18x46', 298, 107), up('cladding', 'houten-deel/18x46', 316, 46), up('cladding', 'plaat/gevelhout-18', 280, 24, 128), flat('cladding', 'plaat/gevelhout-18', 280, 0, 486),
      foilFlat(OUTSIDE, 316, 64, 450), tapeFlat(277, 236), screw('8x240', 335, 64, UPWARD),
    ],
    behind: [revealFlat('vensterbank', 0, 262, 237, 384), beyond('frame', 'kozijnhout/onderdorpel-67x114', 'top', 'x', 0, 237, 230, { mirror: true })],
    buildUps: [line('gevel', WALL, [600, 399], [600, -1])],
    heat: {
      inside: 20, outside: 0, nta: { reveals: [{ pane: 'isolatieglas-1', at: 262 }] }, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'right', at: 766, extend: 1000 }],
      zones: [zone('inside', 0, 210, 277, 400, 0.13), zone('inside', 262, 384, 766, 400, 0.13), zone('outside', 0, 0, 217, 186, 0.04), zone('outside', 217, 0, 267, 174, 0.04), zone('outside', 267, 0, 766, 174, 0.13)],
      flanks: [{ buildUp: 'gevel', edge: 'right', inner: 267, outer: 267, rsi: 0.13, rse: 0.13 }],
      alone: true,
    },
    notes: [['Het glas en de glaslat staan niet in de oorspronkelijke tekening en zijn toegevoegd voor de berekening. De afstandhouder in het glas telt niet mee.', 'The glass and its bead are not in the original drawing and were added for the calculation. The spacer of the glass is not included.'], ['Dit is de psi-waarde van de inbouw: kozijn en glas zijn apart berekend en eraf gehaald.', 'This is the psi value of the installation: frame and glass were solved apart and taken off.'], VENTILATED, STUDS],
  },
  {
    id: 'fundering-clt-gevel', number: 'D-102', bearing: true, junctions: [{ position: '3', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering met CLT-gevel', 'Foundation with CLT facade'],
    text: ['Dragende CLT-wand op de fundering, met een geïsoleerd HSB-element ervoor en een geïsoleerde kantplank.', 'Bearing CLT wall on the foundation, with an insulated timber-frame element in front and an insulated plinth.'],
    beam: { right: 1030, limit: 680 }, choices: { gevelisolatie: [170, 170, 235, 285], vloerisolatie: EPS, dekvloer: SCREED }, stretch: [{ by: 'balkpeil', axis: 'y', at: 365 }, { by: 'gevelisolatie', axis: 'x', at: 950 }, { by: 'dekvloer', axis: 'y', at: 775 }, { by: 'vloerisolatie', axis: 'y', at: 445 }],
    frame: [130, -510, 1260, 1330],
    parts: [
      flat('insulation', 'isolatielaag/eps-150', 0, 370, 841), flat('structure', 'betonlaag/kanaalplaat-200', 0, 520, 841), ...cores(841, 520),
      ...footing(530, -140, 1297, 841, [[721, 841]], [flat('ground', 'aanvulling/zand', 1030, -140, 0, { values: { L: 267, d: 500 } }), flat('ground', 'aanvulling/zand', 1008, 360, 0, { values: { L: 289, d: 418 } })], { face: 1008 }),
      deep(up('membrane', 'strook/epdm-2', 841, 360, 680)), { ...flat('membrane', 'strook/epdm-2', 843, 360, 165), when: 'fundering == 1' },
      deep(up('insulation', 'isolatielaag/xps-150', 843, 362, 678)), deep(up('board', 'plaat/plint-15', 993, 362, 678)),
      flat('structure', 'strook/mortel-20', 721, 720, 120), up('structure', 'clt-paneel/clt-120-5s', 721, 740, 669),
      up('timber', 'houten-deel/38x170', 841, 1040), up('insulation', 'isolatielaag/glaswol-170', 841, 1078, 331),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 720, 691), flat('finish', 'dekvloer/zandcement-70', 0, 740, 684), up('insulation', 'isolatielaag/steenwol-7', 684, 740, 70),
      up('finish', 'plaat/gips-15', 691, 740, 669), up('finish', 'plaat/gips-15', 706, 740, 669), flat('connector', 'hoekanker/100x70x3', 621, 720),
      ...rails(1032, 1071), up('cladding', 'plaat/gevelplaat-8', 1060, 1031, 378),
      tape(721, 740), foil(OUTSIDE, 1011, 1020, 389), screw('8x240', 1011, 1059, LEFT), fixed('5x60', 718, 765, RIGHT), bolted(660, 723),
    ],
    behind: [batten(1014, 1031, 378)], sizes: cageSizes(530, -140, 500, 500, { to: 841, face: 1008 }),
    levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB, GRADE('aanvulling-3'), ...BEAM],
    buildUps: [line('gevel', WALL, [600, 1250], [1296, 1250]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 950], [200, 370])],
    heat: {
      nibs: AT_NIBS, inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1297, extend: 20000 }, { edge: 'bottom', at: -580, extend: 20000 }, { edge: 'top', at: 1409, extend: 1000 }],
      zones: [zone('inside', 0, 810, 691, 1409, AIR), zone('outside', 993, 778, 1032, 1409, 0.13), zone('outside', 1032, 778, 1297, 1409, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 810, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 691, rsi: 0.17, rse: 0.04, ground: { wall: 320, conductivity: 2 } },
      ],
    },
    notes: [LOWERED, NIBS, FORMWORK, GROUND, VENTILATED, STUDS, ADDED, REBAR, PILES],
  },
  {
    id: 'fundering-woningscheiding', number: 'D-103', bearing: true, junctions: [{ position: '4', met: true }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering onder woningscheidende wand', 'Foundation below wall between dwellings'],
    text: ['Een HSB-wand en een CLT-wand naast elkaar op één funderingsbalk, met een open spouw ertussen.', 'A timber-frame wall and a CLT wall side by side on one foundation beam, with an open cavity between them.'],
    beam: {}, choices: { vloerisolatie: EPS, dekvloer: SCREED }, stretch: [{ by: 'balkpeil', axis: 'y', at: 315 }, { by: 'dekvloer', axis: 'y', at: 725 }, { by: 'vloerisolatie', axis: 'y', at: 395 }],
    frame: [300, -560, 1370, 1250],
    parts: [
      // Each dwelling has its own floor; the two lie clear of each other below the cavity.
      flat('insulation', 'isolatielaag/eps-150', 0, 320, 888), flat('insulation', 'isolatielaag/eps-150', 908, 320, 709), flat('structure', 'betonlaag/kanaalplaat-200', 0, 470, 888), flat('structure', 'betonlaag/kanaalplaat-200', 908, 470, 709), ...cores(888, 470), ...cores(908, 470, { mirror: true }),
      ...footing(606, -190, 1617, 1106, [[768, 888], [908, 908]], [flat('ground', 'kruipruimte/leeg', 1106, -190, 0, { values: { L: 511, d: 510 } })], { both: true }),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 670, 671), flat('finish', 'dekvloer/zandcement-70', 0, 690, 664), up('insulation', 'isolatielaag/steenwol-7', 664, 690, 70),
      flat('membrane', 'strook/geluidsband-5', 710, 670, 170), up('timber', 'houten-deel/38x170', 710, 675), up('insulation', 'isolatielaag/glaswol-170', 710, 713, 738),
      up('finish', 'plaat/gips-15', 671, 675, 776), up('finish', 'plaat/gips-15', 686, 675, 776), up('board', 'plaat/multiplex-9', 701, 675, 776),
      flat('structure', 'strook/mortel-20', 916, 670, 100), up('structure', 'clt-paneel/clt-100-3s', 916, 690, 761),
      up('finish', 'plaat/gips-15', 1016, 675, 776), up('finish', 'plaat/gips-15', 1031, 675, 776),
      flat('insulation', 'isolatielaag/steenwol-20', 1046, 670, 571), up('insulation', 'isolatielaag/steenwol-7', 1046, 690, 70), flat('finish', 'dekvloer/zandcement-70', 1053, 690, 564),
      flat('connector', 'hoekanker/100x70x3', 571, 670), { ...flat('connector', 'hoekanker/100x70x3', 1116, 670), mirror: true },
      tape(710, 670), tape(1016, 690), flat('connector', 'schroef/betonschroef-10x100', 795, 713, null, { rotation: DOWN }),
      fixed('5x90', 668, 694, RIGHT), fixed('5x60', 1019, 720, LEFT), bolted(610, 673), bolted(1076, 673),
    ],
    sizes: cageSizes(606, -190, 500, 500, { both: true }),
    levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB, ...BEAM],
    buildUps: [line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, 1200], [1200, 1200]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 950], [200, 320])],
    notes: [LOWERED, NIBS, FORMWORK, ['Aan beide kanten is het warm. Het warmteverlies naar de grond is hier niet berekend.', 'Both sides are heated. The heat loss to the ground is not calculated here.'], ['Het zand onder en naast de fundering staat niet in de oorspronkelijke tekening.', 'The sand below and beside the foundation is not in the original drawing.'], ADDED, REBAR, PILES],
  },
  {
    id: 'galerij-clt', number: 'D-202', junctions: [{ position: '58', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'floor', names: ['Galerij op doorlopende CLT-vloer', 'Access gallery on continuous CLT floor'],
    text: ['De CLT-vloer loopt door de gevel heen naar buiten en draagt daar de galerij.', 'The CLT floor runs through the facade and carries the access gallery outside.'],
    choices: { gevelisolatie: [170, 170, 235, 285], dekvloer: SCREED, split: SPLIT }, stretch: [{ by: 'gevelisolatie', axis: 'x', at: 950 }, { by: 'dekvloer', axis: 'y', at: 920 }, { by: 'split', axis: 'y', at: 840 }],
    frame: [250, 390, 1600, 1330],
    parts: [
      flat('structure', 'clt-paneel/clt-200-7s', 0, 567, 1872), flat('finish', 'ballastlaag/split-100', 0, 767, 708),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 867, 708), flat('insulation', 'isolatielaag/steenwol-20', 0, 887, 708), flat('finish', 'dekvloer/zandcement-70', 0, 907, 701), up('insulation', 'isolatielaag/steenwol-7', 701, 907, 70),
      flat('membrane', 'strook/geluidsband-5', 738, 767, 120), up('structure', 'clt-paneel/clt-120-5s', 738, 772, 778), flat('membrane', 'strook/geluidsband-5', 738, 562, 290), up('structure', 'clt-paneel/clt-120-5s', 738, 0, 562),
      up('finish', 'plaat/gips-15', 708, 772, 778), up('finish', 'plaat/gips-15', 723, 772, 778), up('finish', 'plaat/gips-12-5', 713, 0, 562), up('finish', 'plaat/gips-12-5', 725.5, 0, 562),
      up('insulation', 'isolatielaag/xps-150', 858, 767, 250), up('board', 'plaat/multiplex-18', 1008, 767, 250),
      up('timber', 'houten-deel/38x170', 858, 1017), up('insulation', 'isolatielaag/glaswol-170', 858, 1055, 495), up('timber', 'houten-deel/38x170', 858, 524), up('insulation', 'isolatielaag/glaswol-170', 858, 0, 524),
      flat('insulation', 'isolatielaag/pir-60', 1026, 767, 846), flat('membrane', 'strook/bitumen-5', 1026, 827, 846), up('membrane', 'strook/bitumen-5', 1026, 832, 175),
      flat('finish', 'plaat/betontegel-50', 1090, 927, 300), flat('connector', 'hoekanker/100x70x3', 638, 767),
      ...rails(1049, 1077, 1427, 127, 477), up('cladding', 'plaat/gevelplaat-8', 1077, 1007, 543), up('cladding', 'plaat/gevelplaat-8', 1077, 0, 562),
      tape(738, 772), tape(738, 562), foil(OUTSIDE, 1028, 1012, 538), foil(OUTSIDE, 1028, 0, 562),
      screw('8x300', 798, 767, DOWN), screw('8x240', 1028, 1036, LEFT), screw('8x240', 1028, 543, LEFT), fixed('5x60', 678, 770, DOWN), fixed('5x60', 735, 818, RIGHT),
      ...pavers(1390, 832, 927, 1872),
    ],
    behind: [batten(1031, 1012, 538), batten(1031, 0, 562)],
    levels: [...STOREY, OVER('plaat-6', 'galerij', 'gallery')],
    buildUps: [line('gevel', ['Gevel boven', 'Facade above'], [600, 1250], [1300, 1250]), line('gevel-onder', ['Gevel onder', 'Facade below'], [600, 430], [1300, 430]), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1200], [300, 400])],
    heat: {
      inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
      cuts: ['left', 'right', 'bottom', 'top'].map((edge, i) => ({ edge, at: [0, 1872, 0, 1550][i], extend: 1000 })),
      zones: [
        zone('inside', 0, 977, 708, 1550, AIR), zone('inside', 0, 0, 713, 567, AIR),
        zone('outside', 1008, 820, 1077, 1550, 0.13), zone('outside', 1077, 820, 1872, 1550, 0.04), zone('outside', 1008, 0, 1077, 567, 0.13), zone('outside', 1077, 0, 1872, 567, 0.04),
      ],
      flanks: [{ buildUp: 'gevel', edge: 'top', inner: 977, outer: 767, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel-onder', edge: 'bottom', inner: 567, outer: 767, rsi: 0.13, rse: 0.13 }],
    },
    notes: [GRIT, ['Het afschot is niet getekend; de isolatie op de galerij heeft de gemiddelde dikte.', 'The fall is not drawn; the insulation on the gallery has its mean thickness.'], PAVERS, VENTILATED, STUDS, ADDED],
  },
  {
    id: 'dak-woningscheiding', number: 'D-402', junctions: [{ position: 'geen', met: false }], breaks: ['left', 'right', 'bottom'], subject: 'separation', names: ['Dak boven woningscheidende wand', 'Roof above wall between dwellings'],
    text: ['Dubbele HSB-wand onder een CLT-dak dat boven de spouw is onderbroken.', 'Double timber-frame wall below a CLT roof that is interrupted above the cavity.'],
    choices: { spouw: [34, 34, 50, 80, 100], dakisolatie: ROOFING }, stretch: [{ by: 'spouw', axis: 'x', at: 847 }, { by: 'dakisolatie', axis: 'y', at: 300 }],
    frame: [250, -420, 1450, 460],
    parts: [
      ...[false, true].flatMap((mirror) => {
        const W = 1694;
        const h = (group, ref, x, y, L) => flat(group, ref, mirror ? W - x - L : x, y, L);
        const v = (group, ref, x, y, L) => up(group, ref, mirror ? W - x - across(ref) : x, y, L);
        return [
          h('structure', 'clt-paneel/clt-140-5s', 0, 43, 830), h('membrane', 'strook/geluidsband-5', 741, 38, 89), v('timber', 'houten-deel/38x89', 741, 0), v('insulation', 'isolatielaag/glaswol-89', 741, -600, 600),
          { ...tape(741, 43), position: [(mirror ? W - 741 : 741) + 0.15, 13] }, screw('8x180', mirror ? W - 786 : 786, 183, DOWN),
          v('finish', 'plaat/gips-15', 702, -600, 643), v('finish', 'plaat/gips-15', 717, -600, 643), v('board', 'plaat/multiplex-9', 732, -600, 643),
        ];
      }),
      flat('insulation', 'isolatielaag/steenwol-240', 0, 183, 1694), flat('membrane', 'strook/bitumen-5', 0, 423, 1694),
    ],
    levels: ROOF_ON('strook-3'),
    buildUps: [line('dak', ['Dak', 'Roof'], [400, -100], [400, 459]), line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, -300], [1200, -300])],
    heat: {
      inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'right', at: 1694, extend: 1500 }, { edge: 'bottom', at: -600, extend: 1000 }],
      zones: [zone('inside', 0, -600, 702, 43, AIR), zone('inside', 992, -600, 1694, 43, AIR), zone('outside', 0, 423, 1694, 460, 0.04)],
      flanks: [{ buildUp: 'dak', edge: 'left', inner: 702, outer: 847, rsi: 0.1, rse: 0.04 }, { buildUp: 'dak', edge: 'right', inner: 992, outer: 847, rsi: 0.1, rse: 0.04 }],
    },
    notes: [['Het afschot is niet getekend; de dakisolatie heeft de gemiddelde dikte.', 'The fall is not drawn; the roof insulation has its mean thickness.'], ['Het materiaal van de dakisolatie is een aanname: steenwol.', 'The material of the roof insulation is an assumption: stone wool.'], ADDED],
  },
  {
    id: 'gevelhoek-clt-hsb', number: 'D-302', junctions: [{ position: '9', met: true }], plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', names: ['Gevelhoek van CLT en HSB', 'Facade corner of CLT and timber frame'],
    text: ['Horizontale doorsnede over de hoek waar een CLT-wand met HSB-element en een HSB-gevel samenkomen.', 'Horizontal section through the corner where a CLT wall with timber-frame element meets a timber-frame facade.'],
    choices: { gevelisolatie: [170, 170, 235, 285] }, stretch: ['x', 'y'].map((axis) => ({ by: 'gevelisolatie', axis, at: 150 })),
    frame: [0, 0, 862, 720],
    parts: [
      up('insulation', 'isolatielaag/glaswol-170', 64, 278, 442), flat('insulation', 'isolatielaag/glaswol-170', 102, 70, 760),
      up('timber', 'houten-deel/38x170', 64, 240), flat('timber', 'houten-deel/38x170', 64, 70), flat('timber', 'houten-deel/38x170', 272, 70),
      flat('board', 'plaat/multiplex-9', 234, 240, 628), up('structure', 'clt-paneel/clt-120-5s', 234, 249, 471),
      flat('finish', 'plaat/gips-15', 354, 249, 508), flat('finish', 'plaat/gips-15', 354, 264, 508), up('finish', 'plaat/gips-15', 354, 279, 441), up('finish', 'plaat/gips-15', 369, 279, 441),
      ...[70, 189, 259].map((y) => flat('cladding', 'houten-deel/18x46', 46, y)), ...[64, 268].map((x) => up('cladding', 'houten-deel/18x46', x, 52)),
      ...[0, 121, 242, 363, 484, 605].map((y) => up('cladding', 'plaat/gevelhout-18', 0, y, 115)), ...[24, 145, 265, 386, 506, 627, 747].map((x) => flat('cladding', 'plaat/gevelhout-18', x, 0, 115)),
      foilFlat(INSIDE, 234, 240, 628), tapeFlat(264, 240), foil(OUTSIDE, 64, 70, 650), foilFlat(OUTSIDE, 64, 70, 798), screw('8x240', 64, 259, RIGHT),
    ],
    buildUps: [line('gevel-clt', ['Gevel met CLT', 'Facade with CLT'], [600, 660], [-1, 660]), line('gevel-hsb', ['HSB-gevel', 'Timber-frame facade'], [560, 500], [560, -1])],
    heat: {
      inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'right', at: 862, extend: 1000 }, { edge: 'top', at: 720, extend: 1000 }],
      zones: [zone('inside', 384, 279, 862, 720, 0.13), zone('outside', 0, 0, 64, 720, 0.13), zone('outside', 64, 0, 862, 70, 0.13)],
      flanks: [{ buildUp: 'gevel-clt', edge: 'top', inner: 279, outer: 70, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel-hsb', edge: 'right', inner: 384, outer: 64, rsi: 0.13, rse: 0.13 }],
    },
    notes: [['Met de stijlen erbij blijft de HSB-gevel onder Rc 4,7. De vaste waarde uit bijlage I van NTA 8800 is dan alleen ter vergelijking.', 'With its studs the timber-frame facade stays below Rc 4.7. The default value of annex I of NTA 8800 is then only for comparison.'], ['De stijlen bij de hoek tellen mee in de psi-waarde; verderop is met het geïsoleerde vlak gerekend.', 'The studs near the corner count in the psi value; further on the insulated part was used.'], VENTILATED],
  },
  {
    id: 'dakrand-kozijn', number: 'D-502', junctions: [{ position: '7', met: false }, { position: '68', met: false }], breaks: ['left', 'bottom'], subject: 'roof', names: ['Dakrand boven kozijn', 'Roof edge above window'],
    text: ['Plat dak van CLT met een opstand van CLT, direct boven de bovendorpel van een kozijn.', 'Flat CLT roof with a CLT parapet, directly above the head of a window.'],
    choices: { dakisolatie: ROOFING }, stretch: [{ by: 'dakisolatie', axis: 'y', at: 730 }],
    frame: [150, 262, 1180, 1343],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 486, 1016), flat('insulation', 'isolatielaag/steenwol-240', 0, 626, 894), flat('membrane', 'strook/bitumen-5', 0, 866, 894),
      up('structure', 'clt-paneel/clt-120-5s', 896, 626, 614), up('membrane', 'strook/epdm-2', 894, 626, 614), up('timber', 'houten-deel/38x140', 894, 1240), flat('membrane', 'strook/epdm-2', 894, 1278, 140), flat('cladding', 'zetwerk/dakrandkap-190x60', 894, 1280),
      flat('connector', 'hoekanker/100x100x3', 794, 626), flat('membrane', 'strook/geluidsband-5', 845, 481, 94), flat('connector', 'zetwerk/randprofiel-78x24', 940, 485),
      ...head(842, 481), ...rails(1036, 507, 841, 1175), up('cladding', 'plaat/gevelplaat-8', 1064, 486, 820),
      foil(OUTSIDE, 1016, 510, 730), tape(842, 481), screw('8x160', 956, 1278, DOWN), fixed('5x60', 834, 629, DOWN), fixed('5x60', 891, 698, RIGHT),
    ],
    behind: [batten(1018, 510, 796), ...edgeBeyond(1280), ...jamb(842, 0, 360)],
    levels: [...ROOF, OVER('zetwerk-1', 'dakrand', 'roof edge'), OVER('kozijnhout-1', 'kozijn', 'window')],
    buildUps: [line('dak', ['Dak', 'Roof'], [300, 300], [300, 1000])],
    heat: {
      inside: 20, outside: 0, nta: { reveals: [{ pane: 'isolatieglas-1', at: 486 }] }, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
      zones: [zone('inside', 0, 0, 842, 486, AIR), zone('inside', 842, 0, 869, 338, 0.13), ...below(842, 481, 1180), zone('outside', 1016, 485, 1180, 1340, 0.13), zone('outside', 0, 626, 1180, 1340, 0.04)],
      flanks: [{ buildUp: 'dak', edge: 'left', inner: 842, outer: 1016, rsi: 0.1, rse: 0.04 }],
      alone: true,
    },
    notes: [EDGE_BEYOND, GLASS_ADDED, INSTALLED, ['Voor het dak is de buitenmaat aangehouden, tot de buitenkant van de CLT-opstand.', 'The outer size was used for the roof, up to the outer face of the CLT parapet.'], ['Het afschot is niet getekend; de dakisolatie heeft de gemiddelde dikte.', 'The fall is not drawn; the roof insulation has its mean thickness.'], ['Het materiaal van de dakisolatie is een aanname: steenwol.', 'The material of the roof insulation is an assumption: stone wool.'], VENTILATED],
  },
  {
    id: 'vloer-tussen-kozijnen', number: 'D-303', junctions: [{ position: '5', met: false }, { position: '7', met: false }, { position: '10', met: false }], breaks: ['left', 'bottom', 'top'], subject: 'opening', names: ['CLT-vloer tussen twee kozijnen', 'CLT floor between two windows'],
    text: ['Verticale doorsnede over de vloerrand, met de onderdorpel erboven, de bovendorpel eronder en zetwerk voor een geïsoleerde strook.', 'Vertical section through the floor edge, with the window sill above, the head below and folded metal in front of an insulated band.'],
    choices: { gevelisolatie: [110, 110, 140, 170], dekvloer: SCREED, split: SPLIT }, stretch: [{ by: 'gevelisolatie', axis: 'x', at: 960 }, { by: 'dekvloer', axis: 'y', at: 835 }, { by: 'split', axis: 'y', at: 760 }],
    frame: [200, 180, 1200, 1210],
    parts: [
      ...cltFloor(905), ...sill(1300), flat('timber', 'kozijnhout/stelregel-40x45', 865, 889), up('timber', 'houten-deel/28x49', 905, 885),
      up('timber', 'houten-deel/38x110', 905, 485), up('insulation', 'isolatielaag/glaswol-110', 905, 523, 324), up('timber', 'houten-deel/38x110', 905, 847),
      flat('membrane', 'strook/geluidsband-5', 845, 480, 96), ...head(842, 480),
      flat('cladding', 'zetwerk/gevelband-150x398', 1024, 482), flat('cladding', 'zetwerk/randprofiel-78x24', 946, 481), flat('cladding', 'zetwerk/waterslag-99x71', 938, 861),
      foil(OUTSIDE, 1015, 485, 400), tape(842, 920), tape(842, 481), screw('8x240', 1015, 504, LEFT), screw('8x160', 1015, 866, LEFT),
    ],
    behind: [...jamb(842, 0, 360), ...jamb(842, 950, 350)],
    levels: [...STOREY, ...WINDOWS],
    buildUps: [line('vloerrand', ['Strook voor de vloerrand', 'Band in front of the floor edge'], [905, 585], [1100, 585]), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1100], [300, 400])],
    heat: {
      inside: 20, outside: 0, nta: { reveals: [{ pane: 'isolatieglas-1', at: 920 }, { pane: 'isolatieglas-2', at: 485 }], strip: { buildUp: 'vloerrand', from: 485, to: 920 } }, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1300, extend: 1000 }],
      zones: [
        zone('inside', 0, 0, 842, 485, AIR), zone('inside', 842, 0, 869, 337, 0.13), zone('inside', 0, 895, 845, 1300, AIR), zone('inside', 842, 987, 869, 1300, 0.13),
        ...below(842, 480, 1200), zone('outside', 1015, 485, 1200, 885, 0.13), zone('outside', 933, 885, 1200, 934, 0.13), zone('outside', 956, 934, 1200, 1300, 0.04), zone('outside', 893, 974, 956, 1300, 0.04),
      ],
      flanks: [], alone: true,
    },
    notes: [GRIT, GLASS_ADDED, BAND, GRILLE, ['De strook tussen de kozijnen haalt geen Rc 4,7. De vaste waarden uit bijlage I van NTA 8800 zijn dan alleen ter vergelijking.', 'The band between the windows does not reach Rc 4.7. The default values of annex I of NTA 8800 are then only for comparison.'], ['De geleiding van de isolatie in de strook is een aanname; de tekening noemt een betere soort.', 'The conductivity of the insulation in the band is an assumption; the drawing names a better kind.']],
  },
  {
    id: 'galerij-kozijn', number: 'D-304', junctions: [{ position: '59', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'opening', names: ['Kozijn aan de galerij', 'Window on the access gallery'],
    text: ['Verticale doorsnede over de doorlopende CLT-vloer, met een kozijn met dicht paneel boven de galerij en een bovendorpel eronder.', 'Vertical section through the continuous CLT floor, with a window and closed panel above the gallery and a window head below.'],
    choices: { dekvloer: SCREED, split: SPLIT }, stretch: [{ by: 'dekvloer', axis: 'y', at: 835 }, { by: 'split', axis: 'y', at: 760 }],
    frame: [330, 190, 1570, 1215],
    parts: [
      ...cltFloor(1830), flat('frame', 'kozijnhout/onderdorpel-67x114', 842, 920), up('frame', 'houten-deel/28x35', 851, 987), up('frame', 'plaat/multiplex-9', 842, 987, 413), up('frame', 'isolatielaag/pir-35', 851, 1015, 385), up('frame', 'plaat/gevelplaat-6', 886, 987, 413),
      flat('timber', 'kozijnhout/stelregel-35x49', 870, 885), up('insulation', 'isolatielaag/pir-20', 905, 685, 246), flat('insulation', 'isolatielaag/pir-60', 925, 685, 905), flat('membrane', 'strook/bitumen-5', 925, 745, 905), up('membrane', 'strook/bitumen-5', 925, 750, 181), flat('cladding', 'zetwerk/afdekprofiel-28x45', 905, 888),
      flat('finish', 'zetwerk/afvoerrooster-100x50', 961, 850), flat('finish', 'plaat/betontegel-50', 1066, 850, 300),
      flat('membrane', 'strook/geluidsband-5', 845, 480, 96), ...head(842, 480),
      tape(842, 920), tape(842, 481), ...pavers(1366, 750, 850, 1830),
    ],
    behind: [...jamb(842, 0, 360), ...jamb(842, 950, 450, false)],
    levels: [...STOREY, ...WINDOWS, OVER('plaat-3', 'galerij', 'gallery')],
    buildUps: [line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1100], [300, 400]), line('galerijvloer', ['Galerijvloer', 'Gallery floor'], [1515, 1100], [1515, 400])],
    heat: {
      inside: 20, outside: 0, nta: { reveals: [{ pane: 'isolatieglas-1', at: 485 }] }, leaveOut: ['cladding', 'connector'],
      cuts: ['left', 'right', 'bottom', 'top'].map((edge, i) => ({ edge, at: [0, 1830, 0, 1400][i], extend: 1000 })),
      zones: [
        zone('inside', 0, 0, 842, 485, AIR), zone('inside', 842, 0, 869, 337, 0.13), zone('inside', 0, 895, 845, 1400, AIR),
        ...below(842, 480, 1830), zone('outside', 930, 750, 1830, 920, 0.04), zone('outside', 956, 920, 1830, 1400, 0.04), zone('outside', 892, 974, 956, 1400, 0.04),
      ],
      flanks: [], alone: true,
    },
    notes: [GRIT, GLASS_ADDED, BAND, GRILLE, ['De platen aan weerszijden van het paneel zijn een aanname: multiplex binnen en vezelcement buiten.', 'The boards on both sides of the panel are an assumption: plywood inside and fibre cement outside.'], ['Het afschot is niet getekend; de isolatie op de galerij heeft ongeveer de gemiddelde dikte.', 'The fall is not drawn; the insulation on the gallery has about its mean thickness.'], PAVERS],
  },
  {
    id: 'vloer-langs-betonwand', number: 'D-203', breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['CLT-vloer langs betonwand', 'CLT floor along concrete wall'],
    text: ['De CLT-vloer eindigt vrij van een prefab betonwand, met een HSB-voorzetwand ervoor.', 'The CLT floor stops clear of a precast concrete wall, with a timber-frame lining in front.'],
    choices: { dekvloer: SCREED, split: SPLIT }, stretch: [{ by: 'dekvloer', axis: 'y', at: 815 }, { by: 'split', axis: 'y', at: 690 }],
    frame: [100, 180, 1210, 1130],
    parts: [
      up('structure', 'betonlaag/wand-200', 1010, 0, 640), up('structure', 'betonlaag/wand-200', 1010, 660, 620), flat('structure', 'strook/mortel-20', 1010, 640, 200),
      flat('structure', 'clt-paneel/clt-200-7s', 0, 440, 969), flat('finish', 'ballastlaag/split-100', 0, 640, 840), flat('insulation', 'isolatielaag/steenwol-20', 0, 740, 840), flat('insulation', 'isolatielaag/steenwol-20', 0, 760, 840), flat('finish', 'dekvloer/zandcement-70', 0, 780, 833), up('insulation', 'isolatielaag/steenwol-7', 833, 780, 70),
      flat('connector', 'hoekanker/70x70x3', 770, 640),
      flat('membrane', 'strook/geluidsband-5', 880, 640, 89), up('timber', 'houten-deel/38x89', 880, 645), up('insulation', 'isolatielaag/glaswol-89', 880, 683, 597), ...inner(841, 640, 640),
      flat('membrane', 'strook/geluidsband-5', 880, 435, 89), up('timber', 'houten-deel/38x89', 880, 397), up('insulation', 'isolatielaag/glaswol-89', 880, 0, 397), ...inner(841, 0, 440),
      tape(880, 640), tape(880, 440), screw('8x240', 900, 640, DOWN), screw('8x160', 945, 683, DOWN), fixed('5x60', 800, 643, DOWN), fixed('5x90', 837, 664, RIGHT),
    ],
    levels: STOREY,
    buildUps: [line('voorzetwand', ['Voorzetwand en betonwand', 'Lining and concrete wall'], [700, 1000], [1211, 1000]), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1200], [300, 300])],
    notes: [GRIT, ['Aan beide kanten van de betonwand is het binnen. Er is geen psi-waarde berekend.', 'Both sides of the concrete wall are indoors. No psi value was calculated.'], ['Boven de voeg is de betonwand als prefab element getekend; de wapening en de verbinding staan er niet in.', 'The concrete wall is drawn as precast units on either side of the joint; reinforcement and connection are left out.'], ADDED],
  },
  {
    id: 'dak-trappenhuis', number: 'D-403', breaks: ['left', 'right', 'bottom'], subject: 'separation', names: ['Dak boven trappenhuiswand', 'Roof above stairwell wall'],
    text: ['Een HSB-wand aan de kant van de woning en een CLT-wand aan de kant van het trappenhuis, onder een CLT-dak dat boven de spouw is onderbroken.', 'A timber-frame wall on the dwelling side and a CLT wall on the stairwell side, below a CLT roof that is interrupted above the cavity.'],
    choices: { dakisolatie: [250, 250, 290, 330] }, stretch: [{ by: 'dakisolatie', axis: 'y', at: 870 }],
    frame: [0, 150, 1292, 1030],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 600, 556), flat('structure', 'clt-paneel/clt-140-5s', 592, 600, 700), up('insulation', 'isolatielaag/steenwol-36', 556, 600, 140),
      flat('insulation', 'isolatielaag/steenwol-250', 0, 740, 1292), flat('membrane', 'strook/bitumen-5', 0, 990, 1292),
      flat('membrane', 'strook/geluidsband-5', 386, 595, 170), up('timber', 'houten-deel/38x170', 386, 557), up('insulation', 'isolatielaag/glaswol-170', 386, 0, 557), ...inner(347, 0, 600),
      flat('membrane', 'strook/geluidsband-5', 592, 595, 100), up('structure', 'clt-paneel/clt-100-3s', 592, 0, 595), up('finish', 'plaat/gips-15', 692, 0, 600), up('finish', 'plaat/gips-15', 707, 0, 600),
      tape(386, 600), tape(692, 600), screw('8x180', 471, 740, DOWN), screw('8x240', 642, 740, DOWN),
    ],
    levels: ROOF,
    buildUps: [line('trappenhuiswand', ['Wand tussen woning en trappenhuis', 'Wall between dwelling and stairwell'], [200, 300], [1000, 300]), line('dak', ['Dak', 'Roof'], [200, 400], [200, 1029])],
    notes: [['De temperatuur in het trappenhuis is niet bekend. Daarom is er geen psi-waarde berekend.', 'The temperature in the stairwell is not known, so no psi value was calculated.'], ['Het afschot is niet getekend.', 'The fall is not drawn.'], ['Het materiaal van de dakisolatie en van de strook in de spouw is een aanname: steenwol.', 'The material of the roof insulation and of the strip in the cavity is an assumption: stone wool.'], ADDED],
  },
  ...rowHouses({ cores, flat, up, deep, OLD_BEAM, tape, tapeFlat, foil, foilFlat, across, line, zone, level, OVER, UNDER, PEIL, RAW, GRADE, AIR, BEAM, SLAB, footing, cageSizes, beyond, reveal, revealFlat, WINDOW, OPENING, tie, ANCHORED, MASONRY_ONLY: MASONRY, CAST, AT_NIBS, screw, fixed, bolted, DOWN, LEFT, RIGHT, INSIDE, OUTSIDE, NOTES: { GROUND, REBAR, NIBS, FORMWORK, STUDS, GRIT } }).map((d) => ({ ...d, ...(d.id === 'fundering-aanbouw-woning' ? APART : placeOf(d.id, d.shell)) })),
  ...renovation({ flat, up, cores, beyond, line, level, OVER, UNDER, PEIL }),
  ...restoration({ flat, up, beyond, line, level, OVER, screw, DOWN }),
  ...halls({ flat, up, beyond, line, level, OVER, UNDER, PEIL }),
  ...hospital({ flat, up, line, level, OVER, UNDER, PEIL }),
  ...apartments({ flat, up, cores, tape, tie, line, zone, level, OVER, UNDER, PEIL, RAW, AIR, BEAM, SLAB, footing, cageSizes, beyond, reveal, ANCHORED, DOOR, NOTES: { NIBS, FORMWORK, REBAR } }),
]
  // The older apartment details are the ones without a place of their own.
  .map((d) => (d.place ? d : { ...d, place: d.id, systems: [{ system: 'houtbouw' }] }));

const state = (full, faint = []) => ({ full, faint });
const VIEWS = [
  { id: 'bouwkundig', names: ['Bouwkundig', 'Architectural engineering'], text: ['Alle lagen en onderdelen.', 'All layers and parts.'], paint: 'hatch', ...state(['structure', 'core', 'pile', 'nib', 'timber', 'board', 'insulation', 'finish', 'cladding', 'membrane', 'foil', 'seal', 'connector', 'frame', 'glass', 'ground']) },
  { id: 'hsb', names: ['HSB-technisch', 'Timber frame'], text: ['CLT, stijlen, regels, platen, isolatie en folies, met de schroeven en ankers die ze verbinden.', 'CLT, studs, rails, boards, insulation and foils, with the screws and brackets that connect them.'], paint: 'hatch', ...state(['structure', 'timber', 'board', 'insulation', 'connector', 'membrane', 'foil', 'seal'], ['pile', 'nib', 'finish', 'cladding', 'frame', 'glass', 'ground']) },
  { id: 'constructief', names: ['Constructief', 'Structural'], text: ['Alleen wat draagt of belast, met de wapening en peilmaten. Getekend volgens de les Constructietekeningen van de Academy.', 'Only what bears or loads, with the reinforcement and levels. Drawn by the rules of the Academy lesson on structural drawings.'], paint: 'hatch', scale: 20, style: 'structural', leaveOut: ['tegeldrager-doorsnede', 'spouwanker', 'stootvoeg', 'strook', 'zetwerk', 'waterslag-doorsnede', 'voegband', 'spouwlat', 'waterkering', 'dakgoot', 'houtengoot', 'dakpan', 'gevelregel', 'lat', 'panlat', 'plaat', 'sandwichpaneel', 'gevelplaat', 'gevelplaatgolf', 'muurafdekking', 'deurloopwerk', 'cladding/schroef', 'cladding/houten-deel', 'dagkant', 'lei', 'leinagel', 'leihaak', 'leidakhout'], ...state(['structure', 'core', 'pile', 'nib', 'timber', 'connector', 'rebar', 'cladding']) },
  { id: 'architectonisch', names: ['Architectonisch', 'Architectural'], text: ['Wat je ziet: afwerking, gevel en kozijn. De rest is één vlak.', 'What shows: finishes, cladding and frame. The rest is one area.'], paint: 'plain', ...state(['finish', 'cladding', 'frame', 'glass'], ['structure', 'core', 'pile', 'nib', 'timber', 'board', 'insulation', 'membrane', 'ground']) },
  { id: 'luchtdicht', names: ['Luchtdichtheid', 'Air tightness'], text: ['Alles wat lucht en wind tegenhoudt. De rest is licht getekend.', 'Everything that stops air and wind. The rest is drawn lightly.'], paint: 'air', ...state(['foil', 'seal', 'membrane'], ['structure', 'core', 'pile', 'nib', 'timber', 'board', 'insulation', 'finish', 'cladding', 'connector', 'frame', 'glass', 'ground']) },
  { id: 'warmte', names: ['Warmte', 'Heat'], text: ['Temperatuur in het detail, met lijnen per 2 graden.', 'Temperature in the detail, with lines every 2 degrees.'], paint: 'temperature', ...state(['structure', 'timber', 'board', 'insulation', 'finish', 'membrane', 'frame', 'glass', 'ground'], ['cladding', 'connector', 'pile', 'nib']) },
  { id: 'brand', names: ['Brand', 'Fire'], text: ['Kleur per brandklasse van het materiaal.', 'Coloured by the reaction to fire of the material.'], paint: 'fire', ...state(['structure', 'timber', 'board', 'insulation', 'finish', 'cladding', 'membrane', 'connector', 'frame', 'glass'], ['core', 'pile', 'nib', 'ground']) },
];

/** One condition on top of another. */
const and = (a, b) => (a ? `if(${a}, if(${b}, 1, 0), 0) == 1` : b);
const FLOORS = { name: 'grondvloer', names: T('Begane grondvloer', 'Ground floor'), default: 0, choices: [['Geïsoleerde kanaalplaatvloer', 'Insulated hollow-core slab'], ['Ribcassettevloer, Rc 4,0', 'Rib cassette floor, Rc 4.0'], ['Ribcassettevloer, Rc 6,6', 'Rib cassette floor, Rc 6.6'], ['PS-combinatievloer, Rc 4,0', 'Beam and block floor, Rc 4.0'], ['PS-combinatievloer, Rc 6,5', 'Beam and block floor, Rc 6.5']].map(([nl, en], value) => ({ value, names: T(nl, en) })) };
const FLOOR_NOTE = ['Voor de begane grond kun je ook een ribcassettevloer of een PS-combinatievloer kiezen. Hun doorsnede komt uit de vloerenbibliotheek en de Rc is die van het vloertype. Bij de combinatievloer ligt de fundering 130 mm hoger, zodat de liggers op een mortelbed van 10 mm dragen. De psi-waarde is alleen voor de kanaalplaatvloer uitgerekend.', 'For the ground floor a rib cassette floor or a beam and block floor can be chosen as well. Their section comes from the library of floors and the Rc is that of the floor type. With the beam and block floor the foundation lies 130 mm higher, so that the beams bear on a mortar bed of 10 mm. The psi value was only worked out for the hollow-core slab.'];
/** The other ground floors, in the place of an insulated hollow-core slab with its top at the same level. */
function withFloors(given) {
  const slabs = given.parts.filter((p) => p.ref === 'betonlaag/kanaalplaat-200');
  if (given.subject !== 'foundation' || !given.beam || given.beam.existing || !slabs.length || !given.parts.some((p) => p.ref === 'oplegnok/beton-120')) return given;
  const beds = given.parts.filter((p) => p.ref === 'strook/mortel-10' && p.free);
  const sides = [];
  const parts = given.parts.flatMap((p) => {
    if (slabs.includes(p) || p.ref === 'isolatielaag/eps-150') return [{ ...p, when: and(p.when, 'grondvloer == 0') }];
    if (p.ref === 'oplegnok/beton-120') return [{ ...p, when: and(p.when, 'grondvloer < 3'), formulas: [...(p.formulas ?? []), { at: 'values.L', expression: `${p.values.L} - if(grondvloer >= 1, 50, 0)` }] }];
    if (beds.includes(p) || p.mark === SETTING || p.ref === 'opvulling/eps') return [{ ...p, when: and(p.when, 'grondvloer < 3') }];
    if (p.group !== 'core' || !p.ref.startsWith('kanaal/')) return [p];
    const own = given.shell?.cast ? p.when.replace(/^overspanning == (\d)$/, 'if(binnenblad == 2, 9, overspanning) == $1') : p.when;
    const end = p.ref.split('/')[1].split('-')[0];
    const more = { position: [...p.position], values: {}, ...(p.mirror ? { mirror: true } : {}), when: and(own, 'grondvloer >= 1') };
    sides.push(p.mirror);
    return [{ ...p, when: and(own, 'grondvloer == 0') },
      { group: 'insulation', ref: `grondvloerisolatie/rib40-${end}`, typeBy: `grondvloerisolatie/rib40-${end}`, variants: ['rib66', 'combi40', 'combi65'].map((id, i) => ({ when: `grondvloer == ${i + 2}`, typeBy: `grondvloerisolatie/${id}-${end}` })), ...more },
      { group: 'structure', ref: `grondvloer/rib-${end}`, typeBy: `grondvloer/rib-${end}`, variants: [{ when: 'grondvloer >= 3', typeBy: `grondvloer/combi-${end}` }], ...more, position: [...p.position] },
      ...(end === 'zij' ? [{ group: 'structure', ref: 'grondvloerdruklaag/combi-zij', ...more, position: [...p.position], when: and(own, 'grondvloer >= 3') }] : [])];
  });
  const cores = given.parts.filter((p) => p.group === 'core' && p.ref.startsWith('kanaal/'));
  /** Clear of the ribs and beams, where every floor has its layers one above the other. */
  const buildUps = given.buildUps.map((b) => {
    const side = b.use === 'ground' && cores.find((c) => (c.mirror ? c.position[0] < b.from[0] : c.position[0] > b.from[0]));
    if (!side) return b;
    const x = side.position[0] + (side.mirror ? 490 : -490);
    return x > given.frame[0] + 40 && x < given.frame[2] - 40 ? { ...b, from: [x, b.from[1]], to: [x, b.to[1]] } : b;
  });
  const tops = parts.filter((p) => p.ref === 'grondvloerdruklaag/combi-zij').flatMap((p, i) => (p.mirror ? [] : [RAW(`grondvloerdruklaag-${i + 1}`)]));
  const count = parts.filter((p) => p.ref.startsWith('betonlaag/')).length;
  const levels = [...given.levels, ...sides.flatMap((mirror, i) => (mirror ? [] : [{ ...RAW(`grondvloer-${i + 1}`), when: 'grondvloer < 3' }])), ...slabs.flatMap((s, i) => (s.position[0] === 0 ? [RAW(`betonlaag-${count + i + 1}`)] : []))];
  return {
    ...given, floors: true, buildUps, levels: [...levels, ...tops], notes: [...given.notes, FLOOR_NOTE], ...(given.heat ? { heat: { ...given.heat, when: 'grondvloer == 0' } } : {}),
    parts: [...parts, ...slabs.map((s) => ({ ...s, ref: 'betonlaag/druklaag-50', position: [s.position[0], s.position[1] + 150], values: { ...s.values }, when: and(and(s.when, 'overspanning == 0'), 'grondvloer >= 3') })), ...beds.map((b) => ({ ...b, mark: ['mortelbed, 10 mm', 'mortar bed, 10 mm'], values: { ...b.values }, when: and(b.when, 'grondvloer >= 3') }))],
  };
}
/** The slab of a storey floor: another one with the same top and thickness, with cores of its own. */
const SORTS = (cast) => ({ name: 'vloersoort', names: T('Soort vloer', 'Kind of slab'), default: 0, choices: [['Kanaalplaatvloer', 'Hollow-core slab'], ['Appartementenvloer', 'Apartment slab'], ['Leidingplaatvloer', 'Slab with pipe grooves'], ['Breedplaatvloer', 'Lattice girder plank floor']].map(([nl, en], value) => ({ value, names: T(nl, en), ...(cast ? { when: MASONRY } : {}) })) });
const SORT_NOTE = ['Een appartementenvloer heeft kleine, hoog liggende kanalen en is daardoor zwaarder. Een leidingplaatvloer heeft in de bovenzijde een leidingsleuf, hier 240 mm breed en 100 mm diep bij een vloer van 200 en 120 mm diep bij 260. De sleuf wordt na het leggen van de leidingen met beton gevuld. Plaats en breedte van de sleuf zijn een voorbeeld. Een breedplaatvloer is een prefab schil van 60 mm met de rest in het werk gestort; tralieliggers en wapening zijn niet getekend.', 'An apartment slab has small cores placed high, which makes it heavier. A slab with pipe grooves has a groove in its top, here 240 mm wide and 100 mm deep in a slab of 200 and 120 mm deep in one of 260. It is filled with concrete once the pipes are in. Place and width of the groove are an example. A lattice girder plank floor is a precast plank of 60 mm with the rest cast on site; girders and reinforcement are not drawn.'];
function sortsOf(place, rows, shell, levels) {
  if (!place?.startsWith('verdiepingsvloer')) return [];
  const slabs = rows.filter((r) => /^(betonlaag\/kanaalplaat-|(kanaal|vulblok)\/(zij|kop)-)/.test(r.ref));
  if (!slabs.length) return [];
  for (const r of slabs) {
    r.typeBy ??= r.ref;
    r.variants = [...(r.variants ?? []), ...['app', 'leiding'].map((id, i) => ({ when: `vloersoort == ${i + 1}`, typeBy: r.typeBy.replace(/(kanaalplaat|zij|kop)-/, `$1-${id}-`) }))];
  }
  // A plank floor has two layers in the place of the slab, and no cores.
  for (const r of slabs) {
    if (r.group === 'core' || r.folder === 'vulblok') { r.when = and(r.when, 'vloersoort < 3'); continue; }
    const thick = /\{([^}]+)\}/.exec(r.typeBy)?.[1] ?? r.ref.split('-').at(-1);
    const moved = r.formulas?.find((f) => f.at === 'position.1');
    r.variants.push({ when: 'vloersoort == 3', typeBy: 'betonlaag/breedplaat-60' });
    const top = `betonlaag-${rows.filter((x) => x.folder === 'betonlaag').length + 1}`;
    rows.push({ ...r, id: top, ref: `betonlaag/druklaag-${Number(r.ref.split('-').at(-1)) - 60}`, typeBy: `betonlaag/druklaag-{${thick} - 60}`, variants: undefined, position: [r.position[0], r.position[1] + 60], values: { ...r.values }, when: and(r.when, 'vloersoort == 3'), formulas: [...(r.formulas ?? []).filter((f) => f !== moved), ...(moved ? [{ ...moved, expression: `${moved.expression} + 60` }] : [])] });
    for (const l of [...levels]) if (l.component === r.id && l.edge === 'top') { levels.push({ ...l, component: top, when: and(l.when, 'vloersoort == 3') }); l.when = and(l.when, 'vloersoort < 3'); }
  }
  return [SORTS(shell?.cast)];
}

/**
 * The parts that can be dragged to change a parameter with a range, with the way they go when it grows. Brickwork
 * and plaster only move along, so that a drag on them still moves the drawing.
 */
const HELD = new Set(['frame', 'glass', 'structure', 'connector']);
function gripsOf(parameter, rows, parameters) {
  const scope = Object.fromEntries(parameters.map((p) => [p.name, p.default]));
  return rows.filter((r) => HELD.has(r.group) || /^(natuursteenlatei|steenlaag\/rollaag)/.test(r.ref)).flatMap((r) => ['x', 'y'].flatMap((along, k) => {
    const row = r.formulas?.find((f) => f.at === `position.${k}` && references(f.expression).includes(parameter.name));
    if (!row) return [];
    const by = (more) => evaluate(row.expression, (name) => scope[name] + (name === parameter.name ? more : 0));
    const sign = Math.sign(by(1) - by(0));
    return sign ? [{ component: r.id, along, sign }] : [];
  }));
}

function detail(whole) {
  const given = whole.made ? whole : withFloors(withHeat(whole));
  // First as it stands, to see where its parts lie; then with what follows from its thicknesses.
  if (given.choices && !given.made) return detail({ ...given, made: compose(readDetail(JSON.parse(write({ ...given, stretch: [], made: null }).document)).source, byPath) });
  return write(given);
}

function write({ made, floors, defaults = {}, choices = {}, stretch, shell, beam, own: mine, bearing = false, least, id, number, place, systems, roof, facade, breaks, plane = 'vertical', scale = 5, subject, names, text, frame, parts, behind = [], demolished, buildUps, levels, junctions, heat, notes, sizes, lifted, datumAt, source: from }) {
  const path = `${HOME}/${id}`;
  const counts = {};
  const rows = parts.map((p) => {
    const folder = p.ref.split('/')[0];
    counts[folder] = (counts[folder] ?? 0) + 1;
    return { ...p, values: { ...p.values }, folder, id: `${folder}-${counts[folder]}` };
  });
  const strip = rows.find((r) => r.ref === 'betonlaag/strook-200')?.id;
  levels = levels?.map((l) => (l.component === 'STRIP' ? { ...l, component: strip } : l));
  const beyondRows = behind.map((b, i) => ({ ...b, id: `achter-${i + 1}` }));
  for (const r of [...rows, ...beyondRows]) r.when ??= whenOf(r);
  // Boards that stand upright are cut along their grain.
  for (const r of rows) if (plane === 'vertical' && r.ref === 'plaat/gevelhout-18') r.grain = 'along';
  const glass = glassOf(rows, beyondRows);
  const formulas = [];
  if (made) follow({ stretch, choices, lifted, floors }, made, rows, beyondRows, id)({ frame, buildUps, heat, sizes, plane }, formulas);
  // `EXTRA` stands for how much lower the beam lies than in the detail itself.
  for (const r of rows) { const fill = (text) => text?.replaceAll('EXTRA', extraDepth(choices, floors)); r.when = fill(r.when) ?? r.when; r.formulas?.forEach((f) => { f.expression = fill(f.expression); }); }
  const shells = shellOf(shell, rows, choices);
  if (levels) datumAt ??= HEIGHTS[place ?? id];
  // Only the ground floor is called peil.
  levels = levels?.map((l) => (datumAt && l.datum && l.names[0].text === 'peil' ? { ...l, names: T('vloerpeil', 'floor level') } : { ...l }));
  const sorts = sortsOf(id, rows, shell, levels);
  if (sorts.length) notes = [...notes, SORT_NOTE];
  const materials = { ...materialsOf(rows, choices, least), ...shells };
  // The other ground floors come with their own insulation.
  if (floors) for (const p of materials.vloerisolatie ?? []) for (const c of p.choices) if (c.value !== p.default) c.when = and(c.when, 'grondvloer == 0');
  if (sorts.length && choices.vloer) materials.vloer = [{ ...sizeOf(['vloer', choices.vloer]) }].map((p) => ({ ...p, choices: p.choices.map((c) => (c.value === 320 ? { ...c, when: 'vloersoort != 2' } : c)) }));
  const extras = [...(shells.binnenblad ?? []), ...glass, ...lintelOf(rows), ...(beam ? beamOf({ choices, floors, ...beam, wall: Boolean(choices.wanddikte && shell?.cast), grown: (stretch ?? []).filter((s) => s.axis === 'x' && s.by !== 'balkpeil' && s.at < (beam.right ?? Infinity) && s.at > 0).map((s) => `(${s.by} - ${choices[s.by][0]})`) }) : [])];
  const parameters = [...PARAMETERS.slice(0, 4).map((p) => (p.name === 'overspanning' ? { ...p, default: bearing ? 0 : 1 } : p)), ...(floors ? [FLOORS] : []), ...(shells.binnenblad ?? []), ...sorts, ...Object.entries(choices).sort(([a], [b]) => (b === 'wanddikte') - (a === 'wanddikte')).flatMap((c) => materials[c[0]] ?? [sizeOf(c)]), ...extras.filter((p) => !(shells.binnenblad ?? []).includes(p)), ...PARAMETERS.slice(4)].map((p) => (p.name in defaults ? { ...p, default: defaults[p.name] } : p));
  const framed = rows.some((r) => r.ref === 'spouwlat/vuren-46');
  for (const p of parameters) if (p.name === 'negge') p.range = WINDOW.range(framed);
  const named = new Set([...rows, ...beyondRows].flatMap((r) => [...(r.when ? references(r.when) : []), ...(r.formulas ?? []).flatMap((f) => references(f.expression))]));
  const own = parameters.filter((p) => named.has(p.name) || (p.name === 'paaltype' && named.has('paalmaat')) || choices[p.name] || extras.includes(p) || sorts.includes(p) || Object.values(materials).flat().includes(p));
  for (const p of own) if (p.range) p.grips = gripsOf(p, rows, own);
  const used = [...new Set([...rows, ...beyondRows].flatMap((r) => [r.ref, ...(r.variants ?? []).map((v) => v.typeBy)]).map((ref) => families.get(ref.split('/')[0])))];
  /** The path of a type that is worked out from the choices. */
  const pathBy = (typeBy) => { const [folder, ...rest] = typeBy.split('/'); return `${families.get(folder).path}/types/${rest.join('/')}`; };
  // The window is solved apart: its glass, bead and frame.
  const alone = heat?.alone ? { alone: { components: rows.filter((r) => (Array.isArray(heat.alone) ? heat.alone.some((k) => `${r.group}/${r.ref}`.startsWith(k)) : ['glass', 'frame'].includes(r.group)) && r.ref !== 'kozijnhout/stelkozijn-61x60').map((r) => r.id) } } : {};
  // The size is that of the reference window in EN 14351-1.
  // Its frame is one of the window sections: a sliding door, roof window or rooflight has values of its maker.
  const window = rows.some((r) => r.group === 'glass') && rows.some((r) => /^kozijnhout\/(stijl|onderdorpel|bovendorpel)-/.test(r.ref)) ? { window: { width: 1230, height: 1480, glazing: 'hr-plusplus-glas', ...(glass.length ? { glazings: ['hr-plusplus-glas', 'hr-plusplusplus-glas'] } : {}), spacer: 'kunststof', joints: ['beglazing', 'aansluiting'] } } : {};
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [SCHEMA_ID, DETAIL_SCHEMA_ID, ...used.map((f) => `urn:openaec${f.path.replaceAll('/', ':')}:${f.identity.version}`)].map((uri) => ({ uri })),
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries([...rows, ...beyondRows].map((r) => [r.id, `${path}/${r.id}`])),
      attributes: {
        'openaec::label': names[0],
        'openaec::library::names': T(...names),
        'openaec::library::descriptions': T(...text),
        'openaec::library::provenance': mine
          ? { source: `Eigen principedetails voor ${id.startsWith('appartement-') ? 'appartementen in kalkzandsteen en beton' : { V: 'verbouw', H: 'hallenbouw', R: 'restauratie', Z: 'ziekenhuizen' }[number[0]] ?? 'seriematige woningbouw'}`, rights: 'own', note: `Opgezet uit onderdelen van de bibliotheek, met gangbare maten.${from ? ` ${from}` : ''}` }
          : { source: 'Principedetails van 3BM voor appartementen in CLT en HSB', rights: 'own', note: 'Opnieuw opgezet uit onderdelen van de bibliotheek; maten afgerond op hele millimeters.' },
        'openaec::detail': { id, version: VERSION, status: 'proof', subject, plane, license: 'CC-BY-4.0', number, ...(place ? { place, systems } : {}), ...(roof ? { roof } : {}), ...(facade ? { facade } : {}), scale, frame, breaks, buildUps, ...(own.length ? { parameters: own } : {}), ...(formulas.length ? { formulas } : {}), ...(sizes ? { sizes: sizes.map(({ free, ...s }) => s) } : {}), ...(junctions ? { junctions } : {}), ...window, ...(levels ? { levels } : {}), ...(datumAt ? { datumAt } : {}), ...(demolished ? { demolished } : {}), ...(heat ? { heat: { ...heat, zones: heat.zones.map(({ deep: _, ...z }) => z), ...alone } } : {}), notes: [...notes, ...(materials.spouwisolatie || materials.dakisolatie?.[0].choices.length > 3 ? [MAKERS] : [])].map((n) => T(...n)) },
      },
    }, ...rows.map((r) => ({
      path: `${path}/${r.id}`,
      attributes: {
        'openaec::detail::component': {
          type: typeOf(r.ref).path, group: r.group, ...(r.state ? { state: r.state } : {}), position: r.position,
          ...(r.rotation ? { rotation: r.rotation } : {}), ...(r.mirror ? { mirror: true } : {}),
          ...(r.grain ? { grain: r.grain } : {}), ...(r.bearing === false ? { bearing: false } : {}), ...(r.mark ? { mark: T(...r.mark) } : {}), ...(r.when ? { when: r.when } : {}), ...(r.formulas?.length ? { formulas: r.formulas } : {}), ...(r.typeBy ? { typeBy: pathBy(r.typeBy) } : {}),
          ...(r.variants ? { variants: r.variants.map(({ when, typeBy }) => ({ when, typeBy: pathBy(typeBy) })) } : {}),
          ...(Object.keys(r.values).length ? { values: Object.entries(r.values).map(([parameter, number]) => ({ parameter, number })) } : {}),
        },
      },
    })), ...beyondRows.map(({ id: name, state, when, typeBy, formulas: moves, ref, group, seen, along, position, length, mirror, rotation, values }) => ({
      path: `${path}/${name}`,
      attributes: { 'openaec::detail::behind': { type: typeOf(ref).path, group, ...(state ? { state } : {}), seen, along, position, length, ...(rotation ? { rotation } : {}), ...(mirror ? { mirror: true } : {}), ...(values ? { values: Object.entries(values).map(([parameter, number]) => ({ parameter, number })) } : {}), ...(when ? { when } : {}), ...(moves?.length ? { formulas: moves } : {}), ...(typeBy ? { typeBy: pathBy(typeBy) } : {}) } },
    }))],
  }) };
}

const views = () => serialize({
  header: header(`urn:openaec:library:nl:details:views:${VERSION}`, VERSION, DATE),
  imports: [{ uri: DETAIL_SCHEMA_ID }],
  schemas: {},
  data: VIEWS.map(({ id, names, text, paint, full, faint, scale, style, leaveOut }) => ({ path: `${HOME}/views/${id}`, attributes: { 'openaec::label': names[0], 'openaec::library::names': T(...names), 'openaec::library::descriptions': T(...text), 'openaec::detail::view': { id, paint, full, faint, ...(scale ? { scale } : {}), ...(style ? { style } : {}), ...(leaveOut ? { leaveOut } : {}) } } })),
});

export const build = () => [...DETAILS.map(detail).map((d) => ({ file: `${d.path.replace('/library/', '')}/detail.ifcx`, document: d.document })), { file: 'nl/details/views.ifcx', document: views() }];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-details.mjs')) {
  for (const { file, document } of build()) {
    const url = new URL(`library/${file}`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  console.log(`${DETAILS.length} details`);
}
