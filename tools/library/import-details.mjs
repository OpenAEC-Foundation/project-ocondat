// Writes the details of the library. A detail holds no shapes: every row places a
// type of the library. Sizes in millimetres, x to the right (outside) and y up.
//   node tools/library/import-details.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFamily, resolve } from './src/engine.mjs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { DETAIL_SCHEMA_ID, build as buildLayers } from './import-layers.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.4.0';
const DATE = '2026-12-22';
const HOME = '/library/nl/details';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const families = new Map(buildLayers().map(({ path, document }) => [path.split('/').pop(), readFamily(JSON.parse(document))]));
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
const PEIL = (component) => level('top', component, 'peil', 'datum', { datum: true });
const RAW = (component) => OVER(component, 'ruwe vloer', 'bare floor');
const GRADE = (component) => level('top', component, 'maaiveld', 'ground level');
const STOREY = [level('top', 'dekvloer-1', 'vloerpeil', 'floor level', { datum: true }), OVER('ballastlaag-1', 'split', 'grit'), UNDER('clt-paneel-1', 'CLT-vloer', 'CLT floor')];
const ROOF_ON = (covering) => [level('top', 'clt-paneel-1', 'bk. CLT-dak', 'top of CLT roof', { datum: true }), OVER(covering, 'dakbedekking', 'roofing'), UNDER('clt-paneel-1', 'CLT-dak', 'CLT roof')];
const ROOF = ROOF_ON('strook-1');
const WINDOWS = [UNDER('kozijnhout-1', 'kozijn', 'window'), OVER('kozijnhout-3', 'kozijn', 'window')].map((l) => ({ ...l, side: 'right' }));

const flat = (group, ref, x, y, L, more = {}) => ({ group, ref, position: [x, y], values: L ? { L } : {}, ...more });
/** Standing: x is its left face, y its foot. */
const up = (group, ref, x, y, L) => flat(group, ref, x + across(ref), y, L, { rotation: 90 });
const inner = (x, y, L) => [up('finish', 'plaat/gips-15', x, y, L), up('finish', 'plaat/gips-15', x + 15, y, L), up('board', 'plaat/multiplex-9', x + 30, y, L)];
const rails = (x, ...ys) => ys.map((y) => flat('cladding', 'gevelregel/28x59', x, y));
/** Surface resistance: one for all directions, or by the direction of the heat flow. */
const zone = (side, x0, y0, x1, y1, r) => ({ side, x0, y0, x1, y1, resistance: typeof r === 'number' ? { side: r, up: r, down: r } : r });
const AIR = { side: 0.13, up: 0.1, down: 0.17 };
/** What a build-up is for: the side heat goes, and whether an Rc is asked of it. */
const USE = { dak: 'roof', galerijvloer: 'outside', vloerrand: 'band', 'begane-grondvloer': 'ground', verdiepingsvloer: 'inner-floor', 'woningscheidende-wand': 'inner-wall', trappenhuiswand: 'inner-wall', voorzetwand: 'inner-wall' };
const line = (id, names, from, to) => ({ id, names: T(...names), use: USE[id] ?? 'facade', from, to });
const WALL = ['Gevel', 'Facade'];
const VENTILATED = ['De gevelbekleding met geventileerde spouw telt niet mee in de warmteberekening.', 'The cladding with its ventilated cavity is left out of the heat calculation.'];
const GROUND = ['Vloer op zand, 8 m breed (B = 8 m), met 20 m grond eromheen. De U-waarde van de vloer volgt NEN-EN-ISO 13370.', 'Floor on sand, 8 m wide (B = 8 m), with 20 m of soil around it. The U value of the floor follows ISO 13370.'];
const GRIT = ['De laag op de CLT-vloer is los split, als massa tegen geluid.', 'The layer on the CLT floor is loose grit, as mass against sound.'];
const STUDS = ['De stijlen van de HSB-wand staan niet in deze doorsnede; de U-waarde is die van het geïsoleerde vlak.', 'The studs of the timber-frame wall are not in this section; the U value is that of the insulated part.'];

/** A window head: x is its inner face, top the upper side. The glass runs down to the edge. */
const head = (x, top) => [
  flat('frame', 'kozijnhout/kozijnverhoging-117x114', x, top - 117), flat('frame', 'kozijnhout/bovendorpel-67x114', x, top - 160),
  up('glass', 'isolatieglas/hr-plus-plus-24', x + 27, 0, top - 145), up('frame', 'houten-deel/17x21', x + 6, top - 160),
];
/** What shows behind the section. `seen` is the side of the type one looks at; its outlines run along x or y over `length`. */
const beyond = (group, ref, seen, along, x, y, length, more = {}) => ({ group, ref, seen, along, position: [x, y], length, ...more });
/** The jamb of a window with its outer face at x + 114, and the bead beside the glass. */
const jamb = (x, y, length, bead = true) => [beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', x + 114, y, length, { mirror: true }), ...(bead ? [beyond('frame', 'houten-deel/17x21', 'left', 'y', x + 6, y, length)] : [])];
/** The roof edge along the next side of the roof. */
const edgeBeyond = (y) => [beyond('cladding', 'zetwerk/dakrandkap-190x60', 'left', 'x', 0, y, 895)];
const EDGE_BEYOND = ['De lijnen achter de doorsnede zijn de dakrand langs de volgende zijde van het dak.', 'The lines behind the section are the roof edge along the next side of the roof.'];
/** Outside air below such a head, on to the right edge. */
const below = (x, top, right) => [zone('outside', x + 51, 0, x + 114, top - 153, 0.04), zone('outside', x + 114, 0, right, top + 4, 0.04), zone('outside', x + 104, top - 10, x + 114, top + 4, 0.04)];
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

const DETAILS = [
  {
    id: 'fundering-hsb-gevel', number: 'D-101', junctions: [{ position: '1', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering met HSB-gevel', 'Foundation with timber-frame facade'],
    text: ['Aansluiting van de begane grondvloer en de HSB-gevel op een funderingsbalk, met een opstand van CLT.', 'Ground floor and timber-frame facade on a foundation beam, with an upstand of CLT.'],
    frame: [100, -60, 1200, 1350],
    parts: [
      flat('ground', 'aanvulling/zand', 0, -130, 1241, { values: { L: 1241, d: 130 } }),
      flat('ground', 'aanvulling/zand', 0, 0, 0, { values: { L: 250, d: 320 } }),
      flat('ground', 'aanvulling/zand', 990, 0, 0, { values: { L: 251, d: 470 } }),
      flat('ground', 'aanvulling/zand', 957, 470, 0, { values: { L: 284, d: 200 } }),
      flat('insulation', 'isolatielaag/eps-150', 0, 320, 370), up('insulation', 'isolatielaag/eps-120', 250, 0, 320), flat('insulation', 'isolatielaag/eps-70', 370, 0, 620), up('insulation', 'isolatielaag/eps-120', 870, 70, 400),
      flat('structure', 'betonlaag/vloer-200', 0, 470, 870), flat('structure', 'funderingsbalk/500x400', 370, 70),
      up('membrane', 'strook/epdm-2', 870, 470, 520), flat('membrane', 'strook/epdm-2', 872, 470, 85),
      up('insulation', 'isolatielaag/xps-70', 872, 472, 508), up('board', 'plaat/plint-15', 942, 472, 508),
      flat('structure', 'strook/mortel-20', 730, 670, 140), up('structure', 'clt-paneel/clt-140-5s', 730, 690, 300),
      up('timber', 'houten-deel/38x235', 730, 990), up('insulation', 'isolatielaag/glaswol-235', 730, 1028, 555),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 670, 691), flat('finish', 'dekvloer/zandcement-70', 0, 690, 684), up('insulation', 'isolatielaag/steenwol-7', 684, 690, 70),
      ...inner(691, 690, 893), flat('connector', 'hoekanker/100x70x3', 621, 670),
      ...rails(986, 1000, 1350), up('cladding', 'plaat/gevelhout-18', 1014, 990, 593),
    ],
    levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), UNDER('betonlaag-1', 'betonvloer', 'concrete floor'), GRADE('aanvulling-4'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
    buildUps: [line('gevel', WALL, [600, 1250], [1240, 1250]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 900], [200, 320])],
    heat: {
      inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1241, extend: 20000 }, { edge: 'bottom', at: -130, extend: 20000 }, { edge: 'top', at: 1583, extend: 1000 }],
      zones: [zone('inside', 0, 760, 691, 1583, AIR), zone('outside', 942, 670, 986, 1583, 0.13), zone('outside', 986, 670, 1241, 1583, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 760, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 691, rsi: 0.17, rse: 0.04, ground: { wall: 274, conductivity: 2 } },
      ],
    },
    notes: [GROUND, VENTILATED, STUDS],
  },
  {
    id: 'verdiepingsvloer-hsb-gevel', number: 'D-201', junctions: [{ position: '10', met: false }], breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['Verdiepingsvloer met HSB-gevel', 'Storey floor with timber-frame facade'],
    text: ['CLT-vloer met split en een zwevende dekvloer tussen twee HSB-gevelelementen.', 'CLT floor with grit and a floating screed between two timber-frame facade elements.'],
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
    ],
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
    notes: [GRIT, VENTILATED, STUDS],
  },
  {
    id: 'dakrand-clt', number: 'D-501', junctions: [{ position: '68', met: false }], breaks: ['left', 'bottom'], subject: 'roof', names: ['Dakrand op CLT-dak', 'Roof edge on CLT roof'],
    text: ['Plat dak van CLT met een opstand van CLT boven een HSB-gevel.', 'Flat CLT roof with a CLT parapet above a timber-frame facade.'],
    frame: [150, 540, 1180, 1540],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 683, 1016), flat('insulation', 'isolatielaag/steenwol-240', 0, 823, 894), flat('membrane', 'strook/bitumen-5', 0, 1063, 894),
      up('structure', 'clt-paneel/clt-120-5s', 896, 823, 614), up('membrane', 'strook/epdm-2', 894, 823, 614), up('timber', 'houten-deel/38x140', 894, 1437), flat('membrane', 'strook/epdm-2', 894, 1475, 140),
      flat('cladding', 'zetwerk/dakrandkap-190x60', 894, 1477),
      flat('membrane', 'strook/geluidsband-5', 781, 678, 235), up('timber', 'houten-deel/38x235', 781, 640), up('insulation', 'isolatielaag/glaswol-235', 781, 0, 640),
      ...inner(742, 0, 678), flat('connector', 'hoekanker/100x100x3', 794, 823),
      ...rails(1037, 1111, 1373, 3, 233, 609), up('cladding', 'plaat/gevelhout-18', 1065, 1083, 400), up('cladding', 'plaat/gevelhout-18', 1065, 0, 678), flat('cladding', 'zetwerk/gevelband-150x398', 1027, 683),
    ],
    behind: edgeBeyond(1477),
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
    frame: [330, -330, 1640, 640],
    parts: [false, true].flatMap((mirror) => {
      const W = 1970;
      const h = (group, ref, x, y, L) => flat(group, ref, mirror ? W - x - L : x, y, L);
      const v = (group, ref, x, y, L) => up(group, ref, mirror ? W - x - across(ref) : x, y, L);
      const boards = (y, L) => [v('finish', 'plaat/gips-15', 840, y, L), v('finish', 'plaat/gips-15', 855, y, L), v('board', 'plaat/multiplex-9', 870, y, L)];
      return [
        h('structure', 'clt-paneel/clt-200-7s', 0, 43, 968), h('finish', 'ballastlaag/split-100', 0, 243, 840), h('insulation', 'isolatielaag/steenwol-20', 0, 343, 840), h('insulation', 'isolatielaag/steenwol-20', 0, 363, 840), h('finish', 'dekvloer/zandcement-70', 0, 383, 840),
        h('membrane', 'strook/geluidsband-5', 879, 38, 89), h('membrane', 'strook/geluidsband-5', 879, 243, 89), v('timber', 'houten-deel/38x89', 879, 0), v('timber', 'houten-deel/38x89', 879, 248),
        v('insulation', 'isolatielaag/glaswol-89', 879, 286, 840), v('insulation', 'isolatielaag/glaswol-89', 879, -683, 683),
        ...boards(248, 878), ...boards(-683, 721), { ...flat('connector', 'hoekanker/70x70x3', mirror ? W - 770 : 770, 243), mirror },
      ];
    }),
    levels: STOREY,
    buildUps: [line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [700, 500], [1270, 500]), line('verdiepingsvloer', ['Woningscheidende vloer', 'Floor between dwellings'], [400, 600], [400, -100])],
    notes: [GRIT, ['Aan beide kanten is het warm, dus hier hoort geen psi-waarde bij.', 'Both sides are heated, so there is no psi value here.']],
  },
  {
    id: 'kozijn-hsb-gevel', number: 'D-301', junctions: [{ position: '6', met: true }], plane: 'horizontal', breaks: ['left', 'right'], subject: 'opening', names: ['Kozijnstijl in HSB-gevel', 'Window jamb in timber-frame facade'],
    text: ['Horizontale doorsnede over een kozijnstijl met stelkozijn, tegen een CLT-wand met HSB ervoor.', 'Horizontal section through a window jamb with subframe, against a CLT wall with timber frame in front.'],
    frame: [0, 0, 766, 400],
    parts: [
      flat('glass', 'isolatieglas/hr-plus-plus-24', 0, 192, 215), flat('frame', 'houten-deel/17x21', 200, 216), flat('frame', 'kozijnhout/stijl-67x114', 200, 123), flat('frame', 'kozijnhout/stelkozijn-61x60', 254.5, 174),
      flat('structure', 'clt-paneel/clt-120-5s', 292, 234, 474),
      flat('timber', 'houten-deel/38x170', 316, 64), flat('insulation', 'isolatielaag/glaswol-170', 354, 64, 412),
      up('finish', 'plaat/gips-15', 277, 234, 135), up('finish', 'plaat/gips-15', 262, 237, 147), flat('finish', 'plaat/gips-15', 277, 369, 489), flat('finish', 'plaat/gips-15', 292, 354, 474),
      flat('cladding', 'houten-deel/18x46', 298, 46), flat('cladding', 'houten-deel/18x46', 298, 107), up('cladding', 'houten-deel/18x46', 316, 46), up('cladding', 'plaat/gevelhout-18', 280, 24, 128), flat('cladding', 'plaat/gevelhout-18', 280, 0, 486),
    ],
    behind: [beyond('frame', 'kozijnhout/onderdorpel-67x114', 'top', 'x', 0, 237, 230, { mirror: true })],
    buildUps: [line('gevel', WALL, [600, 399], [600, -1])],
    heat: {
      inside: 20, outside: 0, nta: { reveals: [{ pane: 'isolatieglas-1', at: 262 }] }, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'right', at: 766, extend: 1000 }],
      zones: [zone('inside', 0, 216, 277, 400, 0.13), zone('inside', 262, 384, 766, 400, 0.13), zone('outside', 0, 0, 217, 192, 0.04), zone('outside', 217, 0, 267, 174, 0.04), zone('outside', 267, 0, 766, 174, 0.13)],
      flanks: [{ buildUp: 'gevel', edge: 'right', inner: 267, outer: 267, rsi: 0.13, rse: 0.13 }],
      alone: true,
    },
    notes: [['Het glas en de glaslat staan niet in de oorspronkelijke tekening en zijn toegevoegd voor de berekening. De afstandhouder in het glas telt niet mee.', 'The glass and its bead are not in the original drawing and were added for the calculation. The spacer of the glass is not included.'], ['Dit is de psi-waarde van de inbouw: kozijn en glas zijn apart berekend en eraf gehaald.', 'This is the psi value of the installation: frame and glass were solved apart and taken off.'], VENTILATED, STUDS],
  },
  {
    id: 'fundering-clt-gevel', number: 'D-102', junctions: [{ position: '3', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering met CLT-gevel', 'Foundation with CLT facade'],
    text: ['Dragende CLT-wand op de fundering, met een geïsoleerd HSB-element ervoor en een geïsoleerde kantplank.', 'Bearing CLT wall on the foundation, with an insulated timber-frame element in front and an insulated plinth.'],
    frame: [100, 20, 1260, 1330],
    parts: [
      flat('ground', 'aanvulling/zand', 0, 0, 0, { values: { L: 1297, d: 50 } }),
      flat('ground', 'aanvulling/zand', 0, 50, 0, { values: { L: 221, d: 320 } }),
      flat('ground', 'aanvulling/zand', 961, 50, 0, { values: { L: 336, d: 480 } }),
      flat('ground', 'aanvulling/zand', 1008, 530, 0, { values: { L: 289, d: 248 } }),
      flat('insulation', 'isolatielaag/eps-150', 0, 370, 341), up('insulation', 'isolatielaag/eps-120', 221, 50, 320), flat('insulation', 'isolatielaag/eps-70', 341, 50, 620), up('insulation', 'isolatielaag/eps-120', 841, 120, 410),
      flat('structure', 'betonlaag/vloer-200', 0, 520, 841), flat('structure', 'funderingsbalk/500x400', 341, 120),
      up('membrane', 'strook/epdm-2', 841, 520, 520), flat('membrane', 'strook/epdm-2', 843, 530, 165),
      up('insulation', 'isolatielaag/xps-150', 843, 532, 508), up('board', 'plaat/plint-15', 993, 532, 508),
      flat('structure', 'strook/mortel-20', 721, 720, 120), up('structure', 'clt-paneel/clt-120-5s', 721, 740, 669),
      up('timber', 'houten-deel/38x170', 841, 1040), up('insulation', 'isolatielaag/glaswol-170', 841, 1078, 331),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 720, 691), flat('finish', 'dekvloer/zandcement-70', 0, 740, 684), up('insulation', 'isolatielaag/steenwol-7', 684, 740, 70),
      up('finish', 'plaat/gips-15', 691, 740, 669), up('finish', 'plaat/gips-15', 706, 740, 669), flat('connector', 'hoekanker/100x70x3', 621, 720),
      ...rails(1032, 1071), up('cladding', 'plaat/gevelplaat-8', 1060, 1031, 378),
    ],
    levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), UNDER('betonlaag-1', 'betonvloer', 'concrete floor'), GRADE('aanvulling-4'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
    buildUps: [line('gevel', WALL, [600, 1250], [1296, 1250]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 950], [200, 370])],
    heat: {
      inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1297, extend: 20000 }, { edge: 'bottom', at: 0, extend: 20000 }, { edge: 'top', at: 1409, extend: 1000 }],
      zones: [zone('inside', 0, 810, 691, 1409, AIR), zone('outside', 993, 778, 1032, 1409, 0.13), zone('outside', 1032, 778, 1297, 1409, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 810, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 691, rsi: 0.17, rse: 0.04, ground: { wall: 320, conductivity: 2 } },
      ],
    },
    notes: [GROUND, VENTILATED, STUDS],
  },
  {
    id: 'fundering-woningscheiding', number: 'D-103', junctions: [{ position: '4', met: true }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering onder woningscheidende wand', 'Foundation below wall between dwellings'],
    text: ['Een HSB-wand en een CLT-wand naast elkaar op één funderingsbalk, met een open spouw ertussen.', 'A timber-frame wall and a CLT wall side by side on one foundation beam, with an open cavity between them.'],
    frame: [250, -60, 1430, 1250],
    parts: [
      flat('ground', 'aanvulling/zand', 0, -100, 0, { values: { L: 1617, d: 100 } }), flat('ground', 'aanvulling/zand', 0, 0, 0, { values: { L: 536, d: 320 } }), flat('ground', 'aanvulling/zand', 1176, 0, 0, { values: { L: 441, d: 320 } }),
      flat('insulation', 'isolatielaag/eps-150', 0, 320, 656), flat('insulation', 'isolatielaag/eps-150', 1056, 320, 561), up('insulation', 'isolatielaag/eps-120', 536, 0, 320), up('insulation', 'isolatielaag/eps-120', 1056, 0, 320), flat('insulation', 'isolatielaag/eps-70', 656, 0, 400),
      flat('structure', 'betonlaag/vloer-200', 0, 470, 1617), flat('structure', 'funderingsbalk/400x400', 656, 70),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 670, 671), flat('finish', 'dekvloer/zandcement-70', 0, 690, 664), up('insulation', 'isolatielaag/steenwol-7', 664, 690, 70),
      flat('membrane', 'strook/geluidsband-5', 710, 670, 170), up('timber', 'houten-deel/38x170', 710, 675), up('insulation', 'isolatielaag/glaswol-170', 710, 713, 738),
      up('finish', 'plaat/gips-15', 671, 675, 776), up('finish', 'plaat/gips-15', 686, 675, 776), up('board', 'plaat/multiplex-9', 701, 675, 776),
      flat('structure', 'strook/mortel-20', 916, 670, 100), up('structure', 'clt-paneel/clt-100-3s', 916, 690, 761),
      up('finish', 'plaat/gips-15', 1016, 675, 776), up('finish', 'plaat/gips-15', 1031, 675, 776),
      flat('insulation', 'isolatielaag/steenwol-20', 1046, 670, 571), up('insulation', 'isolatielaag/steenwol-7', 1046, 690, 70), flat('finish', 'dekvloer/zandcement-70', 1053, 690, 564),
      flat('connector', 'hoekanker/100x70x3', 571, 670), { ...flat('connector', 'hoekanker/100x70x3', 1116, 670), mirror: true },
    ],
    levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), UNDER('betonlaag-1', 'betonvloer', 'concrete floor'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
    buildUps: [line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, 1200], [1200, 1200]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 950], [200, 320])],
    notes: [['Aan beide kanten is het warm. Het warmteverlies naar de grond is hier niet berekend.', 'Both sides are heated. The heat loss to the ground is not calculated here.'], ['Het zand onder en naast de fundering staat niet in de oorspronkelijke tekening.', 'The sand below and beside the foundation is not in the original drawing.']],
  },
  {
    id: 'galerij-clt', number: 'D-202', junctions: [{ position: '58', met: false }], breaks: ['left', 'right', 'bottom', 'top'], subject: 'floor', names: ['Galerij op doorlopende CLT-vloer', 'Access gallery on continuous CLT floor'],
    text: ['De CLT-vloer loopt door de gevel heen naar buiten en draagt daar de galerij.', 'The CLT floor runs through the facade and carries the access gallery outside.'],
    frame: [250, 390, 1600, 1330],
    parts: [
      flat('structure', 'clt-paneel/clt-200-7s', 0, 567, 1872), flat('finish', 'ballastlaag/split-100', 0, 767, 708),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 867, 708), flat('insulation', 'isolatielaag/steenwol-20', 0, 887, 708), flat('finish', 'dekvloer/zandcement-70', 0, 907, 701), up('insulation', 'isolatielaag/steenwol-7', 701, 907, 70),
      flat('membrane', 'strook/geluidsband-5', 738, 767, 120), up('structure', 'clt-paneel/clt-120-5s', 738, 772, 778), flat('membrane', 'strook/geluidsband-5', 738, 562, 290), up('structure', 'clt-paneel/clt-120-5s', 738, 0, 562),
      up('finish', 'plaat/gips-15', 708, 772, 778), up('finish', 'plaat/gips-15', 723, 772, 778), up('finish', 'plaat/gips-12-5', 713, 0, 562), up('finish', 'plaat/gips-12-5', 725.5, 0, 562),
      up('insulation', 'isolatielaag/xps-150', 858, 767, 250), up('board', 'plaat/multiplex-18', 1008, 767, 250),
      up('timber', 'houten-deel/38x170', 858, 1017), up('insulation', 'isolatielaag/glaswol-170', 858, 1055, 495), up('timber', 'houten-deel/38x170', 858, 524), up('insulation', 'isolatielaag/glaswol-170', 858, 0, 524),
      flat('insulation', 'isolatielaag/pir-60', 1026, 767, 846), flat('membrane', 'strook/bitumen-5', 1026, 827, 846), up('membrane', 'strook/bitumen-5', 1026, 832, 175),
      flat('finish', 'plaat/betontegel-50', 1090, 927, 782), flat('connector', 'hoekanker/100x70x3', 638, 767),
      ...rails(1049, 1077, 1427, 127, 477), up('cladding', 'plaat/gevelplaat-8', 1077, 1007, 543), up('cladding', 'plaat/gevelplaat-8', 1077, 0, 562),
    ],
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
    notes: [GRIT, ['Het afschot en de tegeldragers zijn niet getekend; de isolatie op de galerij heeft de gemiddelde dikte.', 'The fall and the paver supports are not drawn; the insulation on the gallery has its mean thickness.'], VENTILATED, STUDS],
  },
  {
    id: 'dak-woningscheiding', number: 'D-402', junctions: [{ position: 'geen', met: false }], breaks: ['left', 'right', 'bottom'], subject: 'separation', names: ['Dak boven woningscheidende wand', 'Roof above wall between dwellings'],
    text: ['Dubbele HSB-wand onder een CLT-dak dat boven de spouw is onderbroken.', 'Double timber-frame wall below a CLT roof that is interrupted above the cavity.'],
    frame: [250, -420, 1450, 460],
    parts: [
      ...[false, true].flatMap((mirror) => {
        const W = 1694;
        const h = (group, ref, x, y, L) => flat(group, ref, mirror ? W - x - L : x, y, L);
        const v = (group, ref, x, y, L) => up(group, ref, mirror ? W - x - across(ref) : x, y, L);
        return [
          h('structure', 'clt-paneel/clt-140-5s', 0, 43, 830), h('membrane', 'strook/geluidsband-5', 741, 38, 89), v('timber', 'houten-deel/38x89', 741, 0), v('insulation', 'isolatielaag/glaswol-89', 741, -600, 600),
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
    notes: [['Het afschot is niet getekend; de dakisolatie heeft de gemiddelde dikte.', 'The fall is not drawn; the roof insulation has its mean thickness.'], ['Het materiaal van de dakisolatie is een aanname: steenwol.', 'The material of the roof insulation is an assumption: stone wool.']],
  },
  {
    id: 'gevelhoek-clt-hsb', number: 'D-302', junctions: [{ position: '9', met: true }], plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', names: ['Gevelhoek van CLT en HSB', 'Facade corner of CLT and timber frame'],
    text: ['Horizontale doorsnede over de hoek waar een CLT-wand met HSB-element en een HSB-gevel samenkomen.', 'Horizontal section through the corner where a CLT wall with timber-frame element meets a timber-frame facade.'],
    frame: [0, 0, 862, 720],
    parts: [
      up('insulation', 'isolatielaag/glaswol-170', 64, 278, 442), flat('insulation', 'isolatielaag/glaswol-170', 102, 70, 760),
      up('timber', 'houten-deel/38x170', 64, 240), flat('timber', 'houten-deel/38x170', 64, 70), flat('timber', 'houten-deel/38x170', 272, 70),
      flat('board', 'plaat/multiplex-9', 234, 240, 628), up('structure', 'clt-paneel/clt-120-5s', 234, 249, 471),
      flat('finish', 'plaat/gips-15', 354, 249, 508), flat('finish', 'plaat/gips-15', 354, 264, 508), up('finish', 'plaat/gips-15', 354, 279, 441), up('finish', 'plaat/gips-15', 369, 279, 441),
      ...[70, 189, 259].map((y) => flat('cladding', 'houten-deel/18x46', 46, y)), ...[64, 268].map((x) => up('cladding', 'houten-deel/18x46', x, 52)),
      ...[0, 121, 242, 363, 484, 605].map((y) => up('cladding', 'plaat/gevelhout-18', 0, y, 115)), ...[24, 145, 265, 386, 506, 627, 747].map((x) => flat('cladding', 'plaat/gevelhout-18', x, 0, 115)),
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
    frame: [150, 262, 1180, 1343],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 486, 1016), flat('insulation', 'isolatielaag/steenwol-240', 0, 626, 894), flat('membrane', 'strook/bitumen-5', 0, 866, 894),
      up('structure', 'clt-paneel/clt-120-5s', 896, 626, 614), up('membrane', 'strook/epdm-2', 894, 626, 614), up('timber', 'houten-deel/38x140', 894, 1240), flat('membrane', 'strook/epdm-2', 894, 1278, 140), flat('cladding', 'zetwerk/dakrandkap-190x60', 894, 1280),
      flat('connector', 'hoekanker/100x100x3', 794, 626), flat('membrane', 'strook/geluidsband-5', 845, 481, 94), flat('connector', 'zetwerk/randprofiel-78x24', 940, 485),
      ...head(842, 481), ...rails(1036, 507, 841, 1175), up('cladding', 'plaat/gevelplaat-8', 1064, 486, 820),
    ],
    behind: [...edgeBeyond(1280), ...jamb(842, 0, 360)],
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
    frame: [200, 180, 1200, 1210],
    parts: [
      ...cltFloor(905), ...sill(1300), flat('timber', 'kozijnhout/stelregel-40x45', 865, 889), up('timber', 'houten-deel/28x49', 905, 885),
      up('timber', 'houten-deel/38x110', 905, 485), up('insulation', 'isolatielaag/glaswol-110', 905, 523, 324), up('timber', 'houten-deel/38x110', 905, 847),
      flat('membrane', 'strook/geluidsband-5', 845, 480, 96), ...head(842, 480),
      flat('cladding', 'zetwerk/gevelband-150x398', 1024, 482), flat('cladding', 'zetwerk/randprofiel-78x24', 946, 481), flat('cladding', 'zetwerk/waterslag-99x71', 938, 861),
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
    frame: [330, 190, 1500, 1215],
    parts: [
      ...cltFloor(1830), flat('frame', 'kozijnhout/onderdorpel-67x114', 842, 920), up('frame', 'houten-deel/28x35', 851, 987), up('frame', 'plaat/multiplex-9', 842, 987, 413), up('frame', 'isolatielaag/pir-35', 851, 1015, 385), up('frame', 'plaat/gevelplaat-6', 886, 987, 413),
      flat('timber', 'kozijnhout/stelregel-35x49', 870, 885), up('insulation', 'isolatielaag/pir-20', 905, 685, 246), flat('insulation', 'isolatielaag/pir-60', 925, 685, 905), flat('membrane', 'strook/bitumen-5', 925, 745, 905), up('membrane', 'strook/bitumen-5', 925, 750, 181), flat('cladding', 'zetwerk/afdekprofiel-28x45', 905, 888),
      flat('finish', 'zetwerk/afvoerrooster-100x50', 961, 850), flat('finish', 'plaat/betontegel-50', 1066, 850, 764),
      flat('membrane', 'strook/geluidsband-5', 845, 480, 96), ...head(842, 480),
    ],
    behind: [...jamb(842, 0, 360), ...jamb(842, 950, 450, false)],
    levels: [...STOREY, ...WINDOWS, OVER('plaat-3', 'galerij', 'gallery')],
    buildUps: [line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1100], [300, 400]), line('galerijvloer', ['Galerijvloer', 'Gallery floor'], [1400, 1100], [1400, 400])],
    heat: {
      inside: 20, outside: 0, nta: { reveals: [{ pane: 'isolatieglas-1', at: 485 }] }, leaveOut: ['cladding', 'connector'],
      cuts: ['left', 'right', 'bottom', 'top'].map((edge, i) => ({ edge, at: [0, 1830, 0, 1400][i], extend: 1000 })),
      zones: [
        zone('inside', 0, 0, 842, 485, AIR), zone('inside', 842, 0, 869, 337, 0.13), zone('inside', 0, 895, 845, 1400, AIR),
        ...below(842, 480, 1830), zone('outside', 930, 750, 1830, 920, 0.04), zone('outside', 956, 920, 1830, 1400, 0.04), zone('outside', 892, 974, 956, 1400, 0.04),
      ],
      flanks: [], alone: true,
    },
    notes: [GRIT, GLASS_ADDED, BAND, GRILLE, ['De platen aan weerszijden van het paneel zijn een aanname: multiplex binnen en vezelcement buiten.', 'The boards on both sides of the panel are an assumption: plywood inside and fibre cement outside.'], ['Het afschot en de tegeldragers zijn niet getekend; de isolatie op de galerij heeft ongeveer de gemiddelde dikte.', 'The fall and the paver supports are not drawn; the insulation on the gallery has about its mean thickness.']],
  },
  {
    id: 'vloer-langs-betonwand', number: 'D-203', breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['CLT-vloer langs betonwand', 'CLT floor along concrete wall'],
    text: ['De CLT-vloer eindigt vrij van een prefab betonwand, met een HSB-voorzetwand ervoor.', 'The CLT floor stops clear of a precast concrete wall, with a timber-frame lining in front.'],
    frame: [100, 180, 1210, 1130],
    parts: [
      up('structure', 'betonlaag/wand-200', 1010, 0, 640), up('structure', 'betonlaag/wand-200', 1010, 660, 620), flat('structure', 'strook/mortel-20', 1010, 640, 200),
      flat('structure', 'clt-paneel/clt-200-7s', 0, 440, 969), flat('finish', 'ballastlaag/split-100', 0, 640, 840), flat('insulation', 'isolatielaag/steenwol-20', 0, 740, 840), flat('insulation', 'isolatielaag/steenwol-20', 0, 760, 840), flat('finish', 'dekvloer/zandcement-70', 0, 780, 833), up('insulation', 'isolatielaag/steenwol-7', 833, 780, 70),
      flat('connector', 'hoekanker/70x70x3', 770, 640),
      flat('membrane', 'strook/geluidsband-5', 880, 640, 89), up('timber', 'houten-deel/38x89', 880, 645), up('insulation', 'isolatielaag/glaswol-89', 880, 683, 597), ...inner(841, 640, 640),
      flat('membrane', 'strook/geluidsband-5', 880, 435, 89), up('timber', 'houten-deel/38x89', 880, 397), up('insulation', 'isolatielaag/glaswol-89', 880, 0, 397), ...inner(841, 0, 440),
    ],
    levels: STOREY,
    buildUps: [line('voorzetwand', ['Voorzetwand en betonwand', 'Lining and concrete wall'], [700, 1000], [1211, 1000]), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1200], [300, 300])],
    notes: [GRIT, ['Aan beide kanten van de betonwand is het binnen. Er is geen psi-waarde berekend.', 'Both sides of the concrete wall are indoors. No psi value was calculated.'], ['Boven de voeg is de betonwand als prefab element getekend; de wapening en de verbinding staan er niet in.', 'The concrete wall is drawn as precast units on either side of the joint; reinforcement and connection are left out.']],
  },
  {
    id: 'dak-trappenhuis', number: 'D-403', breaks: ['left', 'right', 'bottom'], subject: 'separation', names: ['Dak boven trappenhuiswand', 'Roof above stairwell wall'],
    text: ['Een HSB-wand aan de kant van de woning en een CLT-wand aan de kant van het trappenhuis, onder een CLT-dak dat boven de spouw is onderbroken.', 'A timber-frame wall on the dwelling side and a CLT wall on the stairwell side, below a CLT roof that is interrupted above the cavity.'],
    frame: [0, 150, 1292, 1030],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 600, 556), flat('structure', 'clt-paneel/clt-140-5s', 592, 600, 700), up('insulation', 'isolatielaag/steenwol-36', 556, 600, 140),
      flat('insulation', 'isolatielaag/steenwol-250', 0, 740, 1292), flat('membrane', 'strook/bitumen-5', 0, 990, 1292),
      flat('membrane', 'strook/geluidsband-5', 386, 595, 170), up('timber', 'houten-deel/38x170', 386, 557), up('insulation', 'isolatielaag/glaswol-170', 386, 0, 557), ...inner(347, 0, 600),
      flat('membrane', 'strook/geluidsband-5', 592, 595, 100), up('structure', 'clt-paneel/clt-100-3s', 592, 0, 595), up('finish', 'plaat/gips-15', 692, 0, 600), up('finish', 'plaat/gips-15', 707, 0, 600),
    ],
    levels: ROOF,
    buildUps: [line('trappenhuiswand', ['Wand tussen woning en trappenhuis', 'Wall between dwelling and stairwell'], [200, 300], [1000, 300]), line('dak', ['Dak', 'Roof'], [200, 400], [200, 1029])],
    notes: [['De temperatuur in het trappenhuis is niet bekend. Daarom is er geen psi-waarde berekend.', 'The temperature in the stairwell is not known, so no psi value was calculated.'], ['Het afschot is niet getekend.', 'The fall is not drawn.'], ['Het materiaal van de dakisolatie en van de strook in de spouw is een aanname: steenwol.', 'The material of the roof insulation and of the strip in the cavity is an assumption: stone wool.']],
  },
];

const state = (full, faint = []) => ({ full, faint });
const VIEWS = [
  { id: 'bouwkundig', names: ['Bouwkundig', 'Architectural engineering'], text: ['Alle lagen en onderdelen.', 'All layers and parts.'], paint: 'hatch', ...state(['structure', 'timber', 'board', 'insulation', 'finish', 'cladding', 'membrane', 'connector', 'frame', 'glass', 'ground']) },
  { id: 'hsb', names: ['HSB-technisch', 'Timber frame'], text: ['Stijlen, regels, platen, isolatie en verankering van het HSB-element.', 'Studs, rails, boards, insulation and anchoring of the timber-frame element.'], paint: 'hatch', ...state(['timber', 'board', 'insulation', 'connector', 'membrane'], ['structure', 'finish', 'cladding', 'frame', 'glass', 'ground']) },
  { id: 'constructief', names: ['Constructief', 'Structural'], text: ['Wat draagt en verbindt.', 'What bears and connects.'], paint: 'hatch', ...state(['structure', 'timber', 'connector'], ['board', 'finish', 'ground', 'frame', 'insulation']) },
  { id: 'architectonisch', names: ['Architectonisch', 'Architectural'], text: ['Wat je ziet: afwerking, gevel en kozijn. De rest is één vlak.', 'What shows: finishes, cladding and frame. The rest is one area.'], paint: 'plain', ...state(['finish', 'cladding', 'frame', 'glass'], ['structure', 'timber', 'board', 'insulation', 'membrane', 'ground']) },
  { id: 'warmte', names: ['Warmte', 'Heat'], text: ['Temperatuur in het detail, met lijnen per 2 graden.', 'Temperature in the detail, with lines every 2 degrees.'], paint: 'temperature', ...state(['structure', 'timber', 'board', 'insulation', 'finish', 'membrane', 'frame', 'glass', 'ground'], ['cladding', 'connector']) },
  { id: 'brand', names: ['Brand', 'Fire'], text: ['Kleur per brandklasse van het materiaal.', 'Coloured by the reaction to fire of the material.'], paint: 'fire', ...state(['structure', 'timber', 'board', 'insulation', 'finish', 'cladding', 'membrane', 'connector', 'frame', 'glass'], ['ground']) },
];

function detail({ id, number, breaks, plane = 'vertical', scale = 5, subject, names, text, frame, parts, behind = [], buildUps, levels, junctions, heat, notes }) {
  const path = `${HOME}/${id}`;
  const counts = {};
  const rows = parts.map((p) => {
    const folder = p.ref.split('/')[0];
    counts[folder] = (counts[folder] ?? 0) + 1;
    return { ...p, folder, id: `${folder}-${counts[folder]}` };
  });
  const beyondRows = behind.map((b, i) => ({ ...b, id: `achter-${i + 1}` }));
  const used = [...new Set([...rows, ...beyondRows].map((r) => typeOf(r.ref).family))];
  // The window is solved apart: its glass, bead and frame.
  const alone = heat?.alone ? { alone: { components: rows.filter((r) => ['glass', 'frame'].includes(r.group) && r.ref !== 'kozijnhout/stelkozijn-61x60').map((r) => r.id) } } : {};
  // The size is that of the reference window in EN 14351-1.
  const window = rows.some((r) => r.group === 'glass') ? { window: { width: 1230, height: 1480, glazing: 'hr-plusplus-glas', spacer: 'kunststof', joints: ['beglazing', 'aansluiting'] } } : {};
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
        'openaec::library::provenance': { source: 'Principedetails van 3BM voor appartementen in CLT en HSB', rights: 'own', note: 'Opnieuw opgezet uit onderdelen van de bibliotheek; maten afgerond op hele millimeters.' },
        'openaec::detail': { id, version: VERSION, status: 'proof', subject, plane, license: 'CC-BY-4.0', number, scale, frame, breaks, buildUps, ...(junctions ? { junctions } : {}), ...window, ...(levels ? { levels } : {}), ...(heat ? { heat: { ...heat, ...alone } } : {}), notes: notes.map((n) => T(...n)) },
      },
    }, ...rows.map((r) => ({
      path: `${path}/${r.id}`,
      attributes: {
        'openaec::detail::component': {
          type: typeOf(r.ref).path, group: r.group, position: r.position,
          ...(r.rotation ? { rotation: r.rotation } : {}), ...(r.mirror ? { mirror: true } : {}),
          ...(Object.keys(r.values).length ? { values: Object.entries(r.values).map(([parameter, number]) => ({ parameter, number })) } : {}),
        },
      },
    })), ...beyondRows.map(({ id: own, ref, group, seen, along, position, length, mirror }) => ({
      path: `${path}/${own}`,
      attributes: { 'openaec::detail::behind': { type: typeOf(ref).path, group, seen, along, position, length, ...(mirror ? { mirror: true } : {}) } },
    }))],
  }) };
}

const views = () => serialize({
  header: header(`urn:openaec:library:nl:details:views:${VERSION}`, VERSION, DATE),
  imports: [{ uri: DETAIL_SCHEMA_ID }],
  schemas: {},
  data: VIEWS.map(({ id, names, text, paint, full, faint }) => ({ path: `${HOME}/views/${id}`, attributes: { 'openaec::label': names[0], 'openaec::library::names': T(...names), 'openaec::library::descriptions': T(...text), 'openaec::detail::view': { id, paint, full, faint } } })),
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
