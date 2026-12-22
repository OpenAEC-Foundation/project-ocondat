// Makes the parts that building details are put together from: layers with a
// free length, timber sections, membranes, and small parts with a fixed section.
// Also the properties of materials for heat and fire, each with its source.
//   node tools/library/import-layers.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const MATERIALS_ID = 'urn:openaec:library:nl:materials:1.0.0';
export const PROPERTIES_ID = `urn:openaec:library:nl:material-properties:${VERSION}`;
export const DETAIL_SCHEMA_ID = 'urn:openaec:library:schema:details:0.1.0';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
const NLSFB = { system: 'NL-SfB 2005', reason: 'Hangt af van de toepassing: het onderdeel komt in vloeren, wanden en daken voor.' };

const mm = (name, nl, en, extra = {}) => ({ name, symbol: name, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en), ...extra });
const LENGTH = mm('L', 'Lengte in de doorsnede', 'Length in the section', { role: 'instance', default: { number: 1000 }, minimum: 1 });
const choice = (types) => ({ name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: [...new Set(types.map((t) => t.values.material))], ifc: 'Material', names: T('Materiaal', 'Material') });
const corners = (list) => list.map(([x, y]) => ({ x: String(x), y: String(y) }));
const rect = (x0, y0, x1, y1) => corners([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const region = (id, loops, extra = []) => ({ id, type: 'region@1', inputs: [{ name: 'loops', loops }, { name: 'material', expression: 'material' }, ...extra] });

/** Layers of one material: [id, Dutch, English, thickness, material]. */
const layered = (folder, nl, en, text, ifc, rows) => {
  const types = rows.map(([id, nameNl, nameEn, d, material]) => ({ id, name: `${nameNl}, ${String(d).replace('.', ',')} mm`, english: `${nameEn}, ${d} mm`, values: { d, material } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [mm('d', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), choice(types), LENGTH], nodes: [region('laag', [rect(0, 0, 'L', 'd')])] };
};
/** Rectangular sections: [id, b, h, material]. */
const sections = (folder, nl, en, label, text, ifc, rows) => {
  const types = rows.map(([b, h, material]) => ({ id: `${b}x${h}`, name: `${label[0]} ${b} x ${h}`, english: `${label[1]} ${b} x ${h}`, values: { b, h, material } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [mm('b', 'Breedte', 'Width'), mm('h', 'Hoogte', 'Height'), choice(types)], nodes: [region('doorsnede', [rect(0, 0, 'b', 'h')])] };
};
/** Parts with their own outline: [id, Dutch, English, material, loop]. */
const shaped = (folder, nl, en, text, ifc, rows) => {
  const types = rows.map(([id, name, english, material, loop]) => ({ id, name, english, values: { material }, shape: { regions: [{ material, loops: [loop] }] } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [choice(types)], nodes: [{ id: 'vorm', type: 'typeShape@1', inputs: [] }] };
};

/** Fill has no thickness of its own: both sizes belong to the place. */
const fill = (folder, rows) => {
  const types = rows.map(([id, name, english, material]) => ({ id, name, english, values: { material } }));
  return {
    folder, names: ['Aanvulling', 'Backfill'], text: ['Zand of grond rond de fundering; lengte en hoogte zijn vrij.', 'Sand or soil round the foundation; length and height are free.'], ifc: 'IfcEarthworksFill', types,
    parameters: [mm('d', 'Hoogte', 'Height', { role: 'instance', default: { number: 500 }, minimum: 1 }), choice(types), LENGTH], nodes: [region('laag', [rect(0, 0, 'L', 'd')])],
  };
};
const LAMELLAE = [1, 2, 3, 4, 5, 6, 7];
const clt = (rows) => {
  const types = rows.map((t) => ({
    id: `clt-${t.reduce((a, b) => a + b)}-${t.length}s`, name: `CLT ${t.reduce((a, b) => a + b)} mm, ${t.length} lagen`, english: `CLT ${t.reduce((a, b) => a + b)} mm, ${t.length} layers`,
    values: { n: t.length, ...Object.fromEntries(LAMELLAE.map((k) => [`t${k}`, t[k - 1] ?? 0])), material: 'hout-vuren-clt' },
  }));
  const upTo = (k) => (k ? LAMELLAE.slice(0, k).map((i) => `t${i}`).join(' + ') : '0');
  return {
    folder: 'clt-paneel', names: ['CLT-paneel', 'CLT panel'], ifc: 'IfcPlate',
    text: ['Kruislaaghout, met de dikte van elke laag. De buitenste lagen lopen in de draagrichting.', 'Cross-laminated timber, with the thickness of every layer. The outer layers run in the bearing direction.'],
    types,
    parameters: [
      { name: 'n', kind: 'integer', unit: '1', role: 'fixed', minimum: 3, maximum: 7, names: T('Aantal lagen', 'Number of layers') },
      ...LAMELLAE.map((k) => mm(`t${k}`, `Dikte laag ${k}`, `Thickness of layer ${k}`, { symbol: `t_${k}`, minimum: 0 })),
      mm('d', 'Dikte', 'Thickness', { role: 'computed', ifc: 'LayerThickness' }), choice(types), LENGTH,
    ],
    formulas: [{ parameter: 'd', expression: upTo(7) }],
    constraints: LAMELLAE.slice(3).map((k) => ({ id: `laag-${k}-aanwezig`, kind: 'visible', node: `laag${k}`, when: `n >= ${k}` })),
    nodes: LAMELLAE.map((k) => region(`laag${k}`, [rect(0, upTo(k - 1), 'L', upTo(k))], [{ name: 'grain', text: k % 2 ? 'along' : 'across' }])),
  };
};

const FAMILIES = [
  layered('plaat', 'Plaat', 'Board', ['Plaat van één materiaal; de lengte is vrij.', 'Board of one material; its length is free.'], 'IfcPlate', [
    ['gips-12-5', 'Gipsplaat', 'Gypsum board', 12.5, 'gips'], ['gips-15', 'Gipsplaat', 'Gypsum board', 15, 'gips'],
    ['multiplex-9', 'Multiplex', 'Plywood', 9, 'hout-plaatmateriaal-multiplex'], ['multiplex-18', 'Multiplex', 'Plywood', 18, 'hout-plaatmateriaal-multiplex'],
    ['osb-12', 'OSB', 'OSB', 12, 'hout-plaatmateriaal-osb'], ['gevelhout-18', 'Houten gevelbekleding', 'Timber cladding', 18, 'hout-naald'],
    ['plint-15', 'Vezelcementplaat', 'Fibre cement board', 15, 'vezelcement'], ['gevelplaat-6', 'Vezelcement gevelplaat', 'Fibre cement cladding board', 6, 'vezelcement'], ['gevelplaat-8', 'Vezelcement gevelplaat', 'Fibre cement cladding board', 8, 'vezelcement'],
    ['betontegel-50', 'Betontegel', 'Concrete paver', 50, 'beton-tpg'],
  ]),
  layered('isolatielaag', 'Isolatielaag', 'Insulation layer', ['Isolatie van één dikte; de lengte is vrij.', 'Insulation of one thickness; its length is free.'], 'IfcCovering', [
    ...[89, 110, 135, 170, 235].map((d) => [`glaswol-${d}`, 'Glaswol', 'Glass wool', d, 'isolatie-glaswol']),
    ...[7, 20, 36, 240, 250].map((d) => [`steenwol-${d}`, 'Steenwol', 'Stone wool', d, 'isolatie-steenwol']),
    ...[70, 120, 150].map((d) => [`eps-${d}`, 'EPS', 'EPS', d, 'isolatie-eps']),
    ['xps-70', 'XPS', 'XPS', 70, 'isolatie-xps'], ['xps-150', 'XPS', 'XPS', 150, 'isolatie-xps'], ...[20, 35, 60].map((d) => [`pir-${d}`, 'PIR', 'PIR', d, 'isolatie-pir']), ['pir-100', 'PIR', 'PIR', 100, 'isolatie-pir'],
  ]),
  layered('dekvloer', 'Dekvloer', 'Screed', ['Dekvloer van één dikte; de lengte is vrij.', 'Screed of one thickness; its length is free.'], 'IfcCovering', [
    ...[50, 60, 70].map((d) => [`zandcement-${d}`, 'Zandcementdekvloer', 'Sand-cement screed', d, 'zandcement']), ['anhydriet-50', 'Anhydrietvloer', 'Anhydrite screed', 50, 'anhydriet'],
  ]),
  layered('betonlaag', 'Betonlaag', 'Concrete layer', ['Vloer, druklaag of wand van beton; de lengte is vrij.', 'Concrete slab, topping or wall; its length is free.'], 'IfcSlab', [
    ['druklaag-100', 'Druklaag', 'Concrete topping', 100, 'beton-tpg'], ['druklaag-180', 'Druklaag', 'Concrete topping', 180, 'beton-tpg'], ['vloer-200', 'Betonvloer', 'Concrete slab', 200, 'beton-tpg'], ['wand-200', 'Prefab betonwand', 'Precast concrete wall', 200, 'beton-prefab'],
  ]),
  layered('ballastlaag', 'Ballastlaag', 'Ballast layer', ['Losse laag die massa geeft aan een lichte vloer; de lengte is vrij.', 'Loose layer that gives mass to a light floor; its length is free.'], 'IfcCovering', [
    ['split-100', 'Split, los gestort', 'Loose grit', 100, 'grondstof-split'],
  ]),
  layered('strook', 'Folie, band en voeg', 'Membrane, strip and joint', ['Dunne laag die afdicht, scheidt of vult; de lengte is vrij.', 'Thin layer that seals, separates or fills; its length is free.'], 'IfcCovering', [
    ['epdm-2', 'EPDM-folie', 'EPDM membrane', 2, 'epdm'], ['bitumen-5', 'Bitumen dakbedekking', 'Bitumen roofing', 5, 'bitumen'],
    ['geluidsband-5', 'Geluidsband', 'Acoustic strip', 5, 'epdm'], ['mortel-20', 'Krimpvrije mortel', 'Non-shrink mortar', 20, 'mortel-cement'],
  ]),
  fill('aanvulling', [['zand', 'Zand', 'Sand', 'grondstof-zand'], ['grond', 'Grond', 'Soil', 'grondstof-klei']]),
  clt([[20, 20, 20], [30, 30, 30], [30, 40, 30], [20, 20, 20, 20, 20], [30, 20, 20, 20, 30], [30, 20, 40, 20, 30], [20, 40, 20, 40, 20, 40, 20]]),
  sections('houten-deel', 'Houten stijl of regel', 'Timber stud or rail', ['Vuren', 'Spruce'], ['Rechthoekig vurenhout in doorsnede.', 'Rectangular spruce section.'], 'IfcMember', [
    ...[[28, 35], [28, 49], [38, 89], [38, 110], [38, 135], [38, 140], [38, 170], [38, 235], [18, 46], [17, 21]].map(([b, h]) => [b, h, 'hout-vuren-c18']),
  ]),
  sections('funderingsbalk', 'Funderingsbalk', 'Foundation beam', ['Funderingsbalk', 'Foundation beam'], ['Rechthoekige betonbalk in doorsnede.', 'Rectangular concrete beam section.'], 'IfcFooting', [
    [400, 400, 'beton-tpg'], [500, 400, 'beton-tpg'], [500, 600, 'beton-tpg'],
  ]),
  shaped('gevelregel', 'Schuine gevelregel', 'Bevelled cladding rail', ['Regel achter de gevelbekleding, met een schuine bovenkant die water afvoert.', 'Rail behind the cladding, with a bevelled top that sheds water.'], 'IfcMember', [
    ['28x59', 'Gevelregel 28 x 59', 'Cladding rail 28 x 59', 'hout-vuren-gewolmaniseerd', [[0, 0], [28, 0], [28, 59], [0, 39]]],
  ]),
  shaped('kozijnhout', 'Kozijnhout', 'Window frame timber', ['Doorsnede van een houten kozijn of stelkozijn, met sponningen.', 'Section of a timber window frame or subframe, with rebates.'], 'IfcMember', [
    ['stijl-67x114', 'Kozijnstijl 67 x 114', 'Frame jamb 67 x 114', 'hout-meranti', [[0, 0], [67, 0], [67, 51], [54.5, 51], [54.5, 81], [67, 81], [67, 114], [17, 114], [17, 67], [0, 67]]],
    ['onderdorpel-67x114', 'Onderdorpel 67 x 114', 'Frame sill 67 x 114', 'hout-meranti', [[0, 0], [44, 0], [44, 14], [98.5, 14], [102, 0], [114, 0], [114, 45], [57, 54.5], [57, 67], [0, 67]]],
    ['bovendorpel-67x114', 'Bovendorpel 67 x 114', 'Frame head 67 x 114', 'hout-meranti', [[0, 17], [53, 17], [53, 7], [67, 7], [67, 0], [95, 0], [95, 5], [101, 5], [102, 0], [114, 0], [114, 43], [44, 55], [44, 67], [0, 67]]],
    ['kozijnverhoging-117x114', 'Kozijnverhoging 117 x 114', 'Frame extension 117 x 114', 'hout-meranti', [[0, 24], [44, 24], [44, 12], [114, 0], [114, 107], [104, 110], [104, 117], [66, 117], [66, 112], [36, 112], [36, 117], [0, 117]]],
    ['stelregel-40x45', 'Stelregel 40 x 45', 'Mounting rail 40 x 45', 'hout-vuren-c18', [[0, 0], [40, 0], [40, 45], [21, 45], [21, 31], [0, 31]]],
    ['stelregel-35x49', 'Stelregel 35 x 49', 'Mounting rail 35 x 49', 'hout-vuren-c18', [[0, 0], [35, 0], [35, 49], [16, 49], [16, 35], [0, 35]]],
    ['stelkozijn-61x60', 'Stelkozijn 61,5 x 60', 'Subframe 61.5 x 60', 'hout-vuren-c18', [[0, 0], [61.5, 0], [61.5, 60], [12.5, 60], [12.5, 30], [0, 30]]],
  ]),
  layered('isolatieglas', 'Isolatieglas', 'Insulating glass', ['Dubbel glas als één laag; de geleiding volgt uit de U-waarde van het midden van het glas.', 'Double glazing as one layer; its conductivity follows from the U value at the middle of the pane.'], 'IfcPlate', [
    ['hr-plus-plus-24', 'Isolatieglas HR++ 4-16-4', 'Insulating glass HR++ 4-16-4', 24, 'isolatieglas-hr-plus-plus'],
  ]),
  shaped('hoekanker', 'Hoekanker', 'Angle bracket', ['Stalen hoekanker in doorsnede, zonder schroeven.', 'Steel angle bracket in section, without its screws.'], 'IfcDiscreteAccessory', [
    ...[[70, 70], [100, 70], [100, 100]].map(([a, b]) => [`${a}x${b}x3`, `Hoekanker ${a} x ${b} x 3`, `Angle bracket ${a} x ${b} x 3`, 'staal-thermisch-verzinkt', [[0, 0], [a, 0], [a, b], [a - 3, b], [a - 3, 3], [0, 3]]]),
  ]),
  shaped('zetwerk', 'Zetwerk', 'Folded sheet metal', ['Gezet aluminium of staal in doorsnede.', 'Folded aluminium or steel in section.'], 'IfcCovering', [
    ['druiplijst-20x45', 'Druiplijst 20 x 45', 'Drip edge 20 x 45', 'metaal-aluminium', [[18, 0], [20, 0], [20, 21], [2, 26], [2, 45], [0, 45], [0, 24], [18, 19]]],
    ['gevelband-150x398', 'Gevelband 150 x 398', 'Facade band 150 x 398', 'metaal-aluminium', [[0, 0], [2, 0], [2, 23], [150, 20], [150, 22], [2, 25], [2, 351], [150, 354], [150, 356], [2, 353], [2, 398], [0, 398]]],
    ['waterslag-99x71', 'Waterslag 99 x 71', 'Sill flashing 99 x 71', 'metaal-aluminium', [[0, 47], [97, 32], [97, 0], [99, 0], [99, 34], [2, 49], [2, 71], [0, 71]]],
    ['afdekprofiel-28x45', 'Afdekprofiel 28 x 45', 'Cover flashing 28 x 45', 'metaal-aluminium', [[0, 43], [26, 43], [26, 0], [28, 0], [28, 45], [0, 45]]],
    ['randprofiel-78x24', 'Randprofiel 78 x 24', 'Edge profile 78 x 24', 'staal-thermisch-verzinkt', [[0, 0], [78, 0], [78, 24], [77, 24], [77, 1], [0, 1]]],
    ['afvoerrooster-100x50', 'Afvoerrooster 100 x 50', 'Drainage grating 100 x 50', 'staal-thermisch-verzinkt', [[0, 0], [3, 0], [3, 42], [97, 42], [97, 0], [100, 0], [100, 50], [0, 50]]],
    ['dakrandkap-190x60', 'Dakrandkap 190 x 60', 'Parapet capping 190 x 60', 'metaal-aluminium', [[0, 0], [2, 0], [2, 58], [188, 58], [188, 0], [190, 0], [190, 60], [0, 60]]],
  ]),
];

/* Properties. A product value is an assumption: the product on site decides. */
const ISO = 'NEN-EN-ISO 10456, tabel 3';
const PRODUCT = 'Aanname voor een gangbaar product; neem de gedeclareerde waarde van het gekozen product.';
const A1 = ['A1', 'Beschikking 96/603/EG'];
const WOOD = ['D-s2,d0', 'Beschikking 2003/593/EG, constructiehout'];
const CLT_PANEL = ['D-s2,d0', 'Verordening (EU) 2017/2293, CLT en LVL'];
const PANEL = ['D-s2,d0', 'Beschikking 2003/43/EG, houtachtige platen vanaf 9 mm'];
const EN5 = 'NEN-EN 1995-1-2, tabel 3.1';
const GLASS = { d: 0.024, u: 1.1, rs: 0.17 };
const PROPERTIES = {
  'beton-tpg': [2.0, ISO, A1], 'beton-prefab': [2.0, ISO, A1], 'grondstof-zand': [2.0, ISO, null], 'grondstof-klei': [1.5, ISO, null], 'grondstof-split': [0.7, 'Aanname voor droog, los gestort split', null], zandcement: [1.0, ISO, A1], anhydriet: [1.2, 'Aanname, dichtheid 2000 kg/m3', A1], 'mortel-cement': [1.0, ISO, A1],
  gips: [0.25, ISO, ['A2-s1,d0', 'Beschikking 2006/673/EG']], vezelcement: [0.35, 'Aanname, dichtheid 1500 kg/m3', null],
  'hout-vuren-clt': [0.13, ISO, CLT_PANEL, [0.65, EN5]], 'hout-vuren-c18': [0.13, ISO, WOOD, [0.65, EN5]], 'hout-vuren-gewolmaniseerd': [0.13, ISO, WOOD, [0.65, EN5]], 'hout-naald': [0.13, ISO, null, [0.9, EN5]], 'hout-meranti': [0.13, ISO, null, null],
  'hout-plaatmateriaal-multiplex': [0.17, ISO, PANEL, [1.0, EN5]], 'hout-plaatmateriaal-osb': [0.13, ISO, PANEL, [0.9, EN5]],
  'isolatie-glaswol': [0.035, PRODUCT, A1], 'isolatie-steenwol': [0.037, PRODUCT, A1], 'isolatie-eps': [0.036, PRODUCT, null], 'isolatie-xps': [0.034, PRODUCT, null], 'isolatie-pir': [0.023, PRODUCT, null],
  epdm: [0.25, ISO, null], bitumen: [0.23, ISO, null], 'staal-thermisch-verzinkt': [50, ISO, A1], 'metaal-aluminium': [160, ISO, A1],
  'isolatieglas-hr-plus-plus': [Number((GLASS.d / (1 / GLASS.u - GLASS.rs)).toFixed(4)), 'Afgeleid uit U = 1,1 W/m2K in het midden van het glas; de afstandhouder zit er niet in.', null],
};
/** Materials the other file does not have. */
const EXTRA = [
  { id: 'grondstof-split', names: ['grondstof split', 'grit'], category: 'earth', base: 'grondstof', type: 'split', pattern: 'NEN47_27_grind', colour: [0.8, 0.77, 0.71] },
  { id: 'isolatie-xps', names: ['isolatie XPS', 'XPS insulation'], category: 'insulation', base: 'isolatie', type: 'XPS', pattern: 'NEN47_17_isolatie', colour: [0.78, 0.86, 0.93] },
  { id: 'vezelcement', names: ['vezelcement', 'fibre cement'], category: 'board', base: 'vezelcement', pattern: 'NEN47_16_bekledingsplaat', colour: [0.72, 0.73, 0.74] },
  { id: 'isolatieglas-hr-plus-plus', names: ['isolatieglas HR++', 'insulating glass HR++'], category: 'glass', base: 'glas', type: 'HR++', pattern: 'NEN47_29_glas', colour: [0.75, 0.88, 0.95], opacity: 0.4 },
];

export function properties() {
  const base = '/library/nl/material-properties';
  return serialize({
    header: header(PROPERTIES_ID, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }, { uri: DETAIL_SCHEMA_ID }, { uri: MATERIALS_ID }],
    schemas: {},
    data: [
      ...EXTRA.map(({ names, ...m }) => ({ path: `/library/nl/materials/${m.id}`, attributes: { 'openaec::label': names[0], 'openaec::library::names': T(...names), 'openaec::library::material': { opacity: 1, ...m } } })),
      ...Object.entries(PROPERTIES).map(([id, [conductivity, basis, fire, char]]) => ({
        path: `${base}/${id}`,
        attributes: {
          'openaec::label': id,
          'openaec::links': [{ relation: 'material', target: `/library/nl/materials/${id}` }],
          'openaec::library::properties': {
            material: id, conductivity, conductivitySource: basis, assumed: /^Aanname/.test(basis),
            ...(fire ? { reactionToFire: fire[0], reactionToFireSource: fire[1] } : {}),
            ...(char ? { charringRate: char[0], charringRateSource: char[1] } : {}),
          },
        },
      })),
    ],
  });
}

function family({ folder, names, text, ifc, types, parameters, formulas = [], constraints = [], nodes }) {
  const path = `/library/nl/detailonderdelen/${folder}`;
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }, { uri: MATERIALS_ID }, { uri: PROPERTIES_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': names[0],
        'openaec::library::family': { id: `nl-${folder}`, version: VERSION, status: 'proof', category: 'parts', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final' },
        'openaec::library::names': T(...names),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [IFC(ifc), NLSFB],
        'openaec::library::provenance': { source: 'Principedetails van 3BM, opnieuw opgezet voor de OpenAEC Library', rights: 'own', note: 'De maten zijn die van de details in de bibliotheek.' },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': constraints,
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::names': T(t.name, t.english),
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: [t.english], values: Object.entries(t.values).map(([parameter, v]) => ({ parameter, [typeof v === 'number' ? 'number' : 'text']: v })) },
        ...(t.shape ? { 'openaec::library::shape': t.shape } : {}),
      },
    }))],
  });
  return { path, document };
}

export const build = () => FAMILIES.map(family);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-layers.mjs')) {
  const made = build();
  const write = (path, text) => {
    const url = new URL(`library/${path}`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  };
  for (const { path, document } of made) write(`${path.replace('/library/', '')}/family.ifcx`, document);
  write('nl/materials/properties.ifcx', properties());
  updateCollection(new URL('library/nl/library.ifcx', root), {
    // import-elements.mjs keeps a family of its own in the same folder.
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(`${made.length} families`);
}
