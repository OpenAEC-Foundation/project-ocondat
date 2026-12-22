// Writes the details of the proof. A detail holds no shapes: every row places a
// type of the library. Sizes in millimetres, x to the right (outside) and y up.
//   node tools/library/import-details.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFamily, resolve } from './src/engine.mjs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { DETAIL_SCHEMA_ID, build as buildLayers } from './import-layers.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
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

const flat = (group, ref, x, y, L, more = {}) => ({ group, ref, position: [x, y], values: L ? { L } : {}, ...more });
/** Standing: x is its left face, y its foot. */
const up = (group, ref, x, y, L) => flat(group, ref, x + across(ref), y, L, { rotation: 90 });
const inner = (x, y, L) => [up('finish', 'plaat/gips-15', x, y, L), up('finish', 'plaat/gips-15', x + 15, y, L), up('board', 'plaat/multiplex-9', x + 30, y, L)];
const rails = (x, ...ys) => ys.map((y) => flat('cladding', 'gevelregel/28x59', x, y));
/** Surface resistance: one for all directions, or by the direction of the heat flow. */
const zone = (side, x0, y0, x1, y1, r) => ({ side, x0, y0, x1, y1, resistance: typeof r === 'number' ? { side: r, up: r, down: r } : r });
const AIR = { side: 0.13, up: 0.1, down: 0.17 };
const line = (id, names, from, to) => ({ id, names: T(...names), from, to });
const WALL = ['Gevel', 'Facade'];
const VENTILATED = ['De gevelbekleding met geventileerde spouw telt niet mee in de warmteberekening.', 'The cladding with its ventilated cavity is left out of the heat calculation.'];
const STUDS = ['De stijlen van de HSB-wand staan niet in deze doorsnede; de U-waarde is die van het geïsoleerde vlak.', 'The studs of the timber-frame wall are not in this section; the U value is that of the insulated part.'];

const DETAILS = [
  {
    id: 'fundering-hsb-gevel', number: 'D-101', breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names: ['Fundering met HSB-gevel', 'Foundation with timber-frame facade'],
    text: ['Aansluiting van de begane grondvloer en de HSB-gevel op een funderingsbalk, met een opstand van CLT.', 'Ground floor and timber-frame facade on a foundation beam, with an upstand of CLT.'],
    frame: [0, -130, 1241, 1583],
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
    buildUps: [line('gevel', WALL, [600, 1250], [1240, 1250]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 900], [200, 320])],
    heat: {
      inside: 20, outside: 0, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1241, extend: 20000 }, { edge: 'bottom', at: -130, extend: 20000 }, { edge: 'top', at: 1583, extend: 1000 }],
      zones: [zone('inside', 0, 760, 691, 1583, AIR), zone('outside', 942, 670, 986, 1583, 0.13), zone('outside', 986, 670, 1241, 1583, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 760, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 691, rsi: 0.17, rse: 0.04, ground: { wall: 274, conductivity: 2 } },
      ],
    },
    notes: [['Vloer op zand, 8 m breed (B = 8 m), met 20 m grond eromheen. De U-waarde van de vloer volgt NEN-EN-ISO 13370.', 'Floor on sand, 8 m wide (B = 8 m), with 20 m of soil around it. The U value of the floor follows ISO 13370.'], VENTILATED, STUDS],
  },
  {
    id: 'verdiepingsvloer-hsb-gevel', number: 'D-201', breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['Verdiepingsvloer met HSB-gevel', 'Storey floor with timber-frame facade'],
    text: ['CLT-vloer met druklaag en zwevende dekvloer tussen twee HSB-gevelelementen.', 'CLT floor with concrete topping and floating screed between two timber-frame facade elements.'],
    frame: [0, 0, 997, 1671],
    parts: [
      flat('structure', 'clt-paneel/clt-200-7s', 0, 683, 700), flat('structure', 'betonlaag/druklaag-100', 0, 883, 566),
      flat('insulation', 'isolatielaag/steenwol-20', 0, 983, 561), flat('insulation', 'isolatielaag/steenwol-20', 0, 1003, 561), flat('finish', 'dekvloer/zandcement-70', 0, 1023, 561),
      flat('membrane', 'strook/geluidsband-5', 600, 883, 100), up('structure', 'clt-paneel/clt-100-5s', 600, 888, 195),
      up('timber', 'houten-deel/38x235', 600, 1083), up('timber', 'houten-deel/38x135', 700, 1045), up('insulation', 'isolatielaag/glaswol-135', 700, 721, 324), up('timber', 'houten-deel/38x135', 700, 683),
      flat('membrane', 'strook/geluidsband-5', 600, 678, 235), up('timber', 'houten-deel/38x235', 600, 640),
      up('insulation', 'isolatielaag/glaswol-235', 600, 1121, 550), up('insulation', 'isolatielaag/glaswol-235', 600, 0, 640),
      ...inner(561, 888, 783), ...inner(561, 0, 678), flat('connector', 'hoekanker/100x70x3', 491, 883),
      ...rails(856, 1111, 1313, 3, 353, 596), up('cladding', 'plaat/gevelhout-18', 884, 1083, 588), up('cladding', 'plaat/gevelhout-18', 884, 0, 678),
      flat('cladding', 'zetwerk/gevelband-150x398', 846, 683), flat('cladding', 'zetwerk/druiplijst-20x45', 836, 1066), flat('cladding', 'zetwerk/druiplijst-20x45', 836, 638),
    ],
    buildUps: [line('gevel', WALL, [500, 1450], [990, 1450]), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [250, 1300], [250, 500])],
    heat: {
      inside: 20, outside: 0, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1671, extend: 1000 }],
      zones: [zone('inside', 0, 1093, 561, 1671, AIR), zone('inside', 0, 0, 561, 683, AIR), zone('outside', 700, 0, 997, 1671, 0.13)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 1093, outer: 883, rsi: 0.13, rse: 0.13 },
        { buildUp: 'gevel', edge: 'bottom', inner: 683, outer: 883, rsi: 0.13, rse: 0.13 },
      ],
    },
    notes: [VENTILATED, STUDS],
  },
  {
    id: 'dakrand-clt', number: 'D-501', breaks: ['left', 'bottom'], subject: 'roof', names: ['Dakrand op CLT-dak', 'Roof edge on CLT roof'],
    text: ['Plat dak van CLT met een opstand van CLT boven een HSB-gevel.', 'Flat CLT roof with a CLT parapet above a timber-frame facade.'],
    frame: [0, 0, 1180, 1720],
    parts: [
      flat('structure', 'clt-paneel/clt-140-5s', 0, 683, 1016), flat('structure', 'betonlaag/druklaag-180', 0, 823, 894), flat('insulation', 'isolatielaag/steenwol-240', 0, 1003, 894), flat('membrane', 'strook/bitumen-5', 0, 1243, 894),
      up('structure', 'clt-paneel/clt-120-5s', 896, 823, 794), up('membrane', 'strook/epdm-2', 894, 823, 794), up('timber', 'houten-deel/38x140', 894, 1617), flat('membrane', 'strook/epdm-2', 894, 1655, 140),
      flat('cladding', 'zetwerk/dakrandkap-190x60', 894, 1657),
      flat('membrane', 'strook/geluidsband-5', 781, 678, 235), up('timber', 'houten-deel/38x235', 781, 640), up('insulation', 'isolatielaag/glaswol-235', 781, 0, 640),
      ...inner(742, 0, 678), flat('connector', 'hoekanker/100x100x3', 794, 823),
      ...rails(1037, 1111, 1283, 1553, 3, 233, 609), up('cladding', 'plaat/gevelhout-18', 1065, 1083, 580), up('cladding', 'plaat/gevelhout-18', 1065, 0, 678), flat('cladding', 'zetwerk/gevelband-150x398', 1027, 683),
    ],
    buildUps: [line('gevel', WALL, [600, 330], [1150, 330]), line('dak', ['Dak', 'Roof'], [300, 500], [300, 1400])],
    heat: {
      inside: 20, outside: 0, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
      zones: [zone('inside', 0, 0, 742, 683, AIR), zone('outside', 1016, 0, 1180, 1720, 0.13), zone('outside', 0, 1003, 1180, 1720, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'bottom', inner: 683, outer: 1248, rsi: 0.13, rse: 0.13 },
        { buildUp: 'dak', edge: 'left', inner: 742, outer: 1016, rsi: 0.1, rse: 0.04 },
      ],
    },
    notes: [['Het afschot is niet getekend; de druklaag heeft de gemiddelde dikte.', 'The fall is not drawn; the topping has its mean thickness.'], ['Het materiaal van de dakisolatie is een aanname: steenwol.', 'The material of the roof insulation is an assumption: stone wool.'], VENTILATED, STUDS],
  },
  {
    id: 'woningscheiding-hsb', number: 'D-401', breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', names: ['Woningscheidende HSB-wand', 'Timber-frame wall between dwellings'],
    text: ['Dubbele HSB-wand tussen twee woningen, met onderbroken CLT-vloeren.', 'Double timber-frame wall between two dwellings, with interrupted CLT floors.'],
    frame: [0, -683, 1970, 1126],
    parts: [false, true].flatMap((mirror) => {
      const W = 1970;
      const h = (group, ref, x, y, L) => flat(group, ref, mirror ? W - x - L : x, y, L);
      const v = (group, ref, x, y, L) => up(group, ref, mirror ? W - x - across(ref) : x, y, L);
      const boards = (y, L) => [v('finish', 'plaat/gips-15', 840, y, L), v('finish', 'plaat/gips-15', 855, y, L), v('board', 'plaat/multiplex-9', 870, y, L)];
      return [
        h('structure', 'clt-paneel/clt-200-7s', 0, 43, 968), h('structure', 'betonlaag/druklaag-100', 0, 243, 840), h('insulation', 'isolatielaag/steenwol-20', 0, 343, 840), h('insulation', 'isolatielaag/steenwol-20', 0, 363, 840), h('finish', 'dekvloer/zandcement-70', 0, 383, 840),
        h('membrane', 'strook/geluidsband-5', 879, 38, 89), h('membrane', 'strook/geluidsband-5', 879, 243, 89), v('timber', 'houten-deel/38x89', 879, 0), v('timber', 'houten-deel/38x89', 879, 248),
        v('insulation', 'isolatielaag/glaswol-89', 879, 286, 840), v('insulation', 'isolatielaag/glaswol-89', 879, -683, 683),
        ...boards(248, 878), ...boards(-683, 721), { ...flat('connector', 'hoekanker/70x70x3', mirror ? W - 770 : 770, 243), mirror },
      ];
    }),
    buildUps: [line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [700, 700], [1270, 700]), line('verdiepingsvloer', ['Woningscheidende vloer', 'Floor between dwellings'], [300, 600], [300, -100])],
    notes: [['Aan beide kanten is het warm, dus hier hoort geen psi-waarde bij.', 'Both sides are heated, so there is no psi value here.']],
  },
  {
    id: 'kozijn-hsb-gevel', number: 'D-301', breaks: ['left', 'right'], scale: 5, subject: 'opening', names: ['Kozijnstijl in HSB-gevel', 'Window jamb in timber-frame facade'],
    text: ['Horizontale doorsnede over een kozijnstijl met stelkozijn, tegen een CLT-wand met HSB ervoor.', 'Horizontal section through a window jamb with subframe, against a CLT wall with timber frame in front.'],
    frame: [0, 0, 766, 400],
    parts: [
      flat('glass', 'isolatieglas/hr-plus-plus-24', 0, 192, 215), flat('frame', 'houten-deel/17x21', 200, 216), flat('frame', 'kozijnhout/stijl-67x114', 200, 123), flat('frame', 'kozijnhout/stelkozijn-61x60', 254.5, 174),
      flat('structure', 'clt-paneel/clt-120-5s', 292, 234, 474),
      flat('timber', 'houten-deel/38x170', 316, 64), flat('insulation', 'isolatielaag/glaswol-170', 354, 64, 412),
      up('finish', 'plaat/gips-15', 277, 234, 135), up('finish', 'plaat/gips-15', 262, 237, 147), flat('finish', 'plaat/gips-15', 277, 369, 489), flat('finish', 'plaat/gips-15', 292, 354, 474),
      flat('cladding', 'houten-deel/18x46', 298, 46), flat('cladding', 'houten-deel/18x46', 298, 107), up('cladding', 'houten-deel/18x46', 316, 46), up('cladding', 'plaat/gevelhout-18', 280, 24, 128), flat('cladding', 'plaat/gevelhout-18', 280, 0, 486),
    ],
    buildUps: [line('gevel', WALL, [600, 399], [600, -1])],
    heat: {
      inside: 20, outside: 0, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'right', at: 766, extend: 1000 }],
      zones: [zone('inside', 0, 216, 277, 400, 0.13), zone('inside', 262, 384, 766, 400, 0.13), zone('outside', 0, 0, 217, 192, 0.04), zone('outside', 217, 0, 267, 174, 0.04), zone('outside', 267, 0, 766, 174, 0.13)],
      flanks: [{ buildUp: 'gevel', edge: 'right', inner: 267, outer: 267, rsi: 0.13, rse: 0.13 }],
      alone: true,
    },
    notes: [['Het glas en de glaslat staan niet in de oorspronkelijke tekening en zijn toegevoegd voor de berekening. De afstandhouder in het glas telt niet mee.', 'The glass and its bead are not in the original drawing and were added for the calculation. The spacer of the glass is not included.'], ['Dit is de psi-waarde van de inbouw: kozijn en glas zijn apart berekend en eraf gehaald.', 'This is the psi value of the installation: frame and glass were solved apart and taken off.'], VENTILATED, STUDS],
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

function detail({ id, number, breaks, scale = 10, subject, names, text, frame, parts, buildUps, heat, notes }) {
  const path = `${HOME}/${id}`;
  const counts = {};
  const rows = parts.map((p) => {
    const folder = p.ref.split('/')[0];
    counts[folder] = (counts[folder] ?? 0) + 1;
    return { ...p, folder, id: `${folder}-${counts[folder]}` };
  });
  const used = [...new Set(rows.map((r) => typeOf(r.ref).family))];
  // The window is solved apart: its glass, bead and frame.
  const alone = heat?.alone ? { alone: { components: rows.filter((r) => ['glass', 'frame'].includes(r.group) && r.ref !== 'kozijnhout/stelkozijn-61x60').map((r) => r.id) } } : {};
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [SCHEMA_ID, DETAIL_SCHEMA_ID, ...used.map((f) => `urn:openaec${f.path.replaceAll('/', ':')}:${f.identity.version}`)].map((uri) => ({ uri })),
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(rows.map((r) => [r.id, `${path}/${r.id}`])),
      attributes: {
        'openaec::label': names[0],
        'openaec::library::names': T(...names),
        'openaec::library::descriptions': T(...text),
        'openaec::library::provenance': { source: 'Principedetails van 3BM voor appartementen in CLT en HSB', rights: 'own', note: 'Opnieuw opgezet uit onderdelen van de bibliotheek; maten afgerond op hele millimeters.' },
        'openaec::detail': { id, version: VERSION, status: 'proof', subject, license: 'CC-BY-4.0', number, scale, frame, breaks, buildUps, ...(heat ? { heat: { ...heat, ...alone } } : {}), notes: notes.map((n) => T(...n)) },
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
