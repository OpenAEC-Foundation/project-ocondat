// Makes the doors, window frames and curtain walls that are built from profiles,
// and the profiles themselves, from the outlines in sources/3bm/frames.json.
//   node tools/library/import-frames.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
const SFB = (code) => ({ system: 'NL-SfB 2005', code, uri: `https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/${code}` });
const { profiles } = JSON.parse(readFileSync(new URL('./sources/3bm/frames.json', import.meta.url), 'utf8'));
const round = (v) => Number(v.toFixed(3));

const MODEL = { name: '3BM, Revit-model met sparingen en kozijnen (2026)', consulted: DATE, use: 'De omtrek van de profielen' };
const SCHUCO = { name: 'Baukobox, Schüco facade FW 50+', url: 'https://baukobox.de/en/produkte/690-schueco-international-kg-schueco-facade-fw-50', consulted: DATE, use: 'De breedte van 50 mm in het zicht' };
const REYNAERS = { name: 'Reynaers, SlimLine 38 Cubic', url: 'https://www.reynaers.com/products/windows/slimline-38/cubic', consulted: DATE, use: 'De kozijndiepte van 76 mm' };
const ALU = 'metaal-aluminium';
const [FW50, SL38] = [{ manufacturer: 'Schüco', article: 'FW 50+' }, { manufacturer: 'Reynaers', article: 'SlimLine 38 Cubic' }];

// The outside of each system lies at depth 0; a fin stands out in front of it.
const FRONT = { fw50: 80.5, alu65: -37, sl38: -44.65 };
const outlineOf = (id) => {
  const profile = profiles.find((p) => p.id === id);
  return profile.outline.map(([u, v]) => [round(u), round(v - FRONT[profile.system])]);
};
const loops = (id) => [outlineOf(id).map(([x, y]) => ({ x: String(x), y: String(y) }))];
const reach = (id) => Math.max(...outlineOf(id).map(([u]) => u));

const size = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'type', default: { number: value }, minimum, maximum, names: T(nl, en) });
const count = (name, symbol, nl, en, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'type', default: { number: 1 }, minimum: 1, maximum, names: T(nl, en) });
const computed = (name, symbol, nl, en, unit = 'mm') => ({ name, symbol, kind: unit === 'mm' ? 'length' : 'number', unit, role: 'computed', names: T(nl, en) });
const node = (id, type, { section, axis, material, ...numbers }) => ({
  id, type, inputs: [
    ...(section ? [{ name: 'section', loops: section }] : []), ...(axis ? [{ name: 'axis', text: axis }] : []),
    ...Object.entries(numbers).map(([name, expression]) => ({ name, expression: String(expression) })), { name: 'material', text: material },
  ],
});
const strut = (id, profile, inputs) => node(id, 'strut@1', { section: typeof profile === 'string' ? loops(profile) : profile, side: 1, material: ALU, ...inputs });
const box = (id, material, inputs) => node(id, 'box@1', { material, ...inputs });

const SIMPLE = 'De profielen hebben de echte omtrek en zijn als één geheel getekend, zonder kamers, isolatoren, rubbers en hang- en sluitwerk.';

/** A curtain wall: mullions over the full height with transoms and glass between them. */
function curtainWall({ mullion, transom, face, glass: [from, to], panes, grip, fin }) {
  const half = face / 2;
  const grid = { columns: 'n', rows: 'm', stepX: 'bx', stepZ: 'hz' };
  const upright = { axis: 'z', at: half, from: 0, to: 'H', count: 'n + 1', step: 'bx' };
  const pane = (id, y0, y1) => node(id, 'panes@1', { x0: half + grip, x1: `bx + ${half - grip}`, y0: round(y0), y1: round(y1), z0: half + grip, z1: `hz + ${half - grip}`, ...grid, sight: round(half - grip), material: 'glass' });
  return {
    parameters: [
      count('n', 'n', 'Aantal vakken in de breedte', 'Bays across', 12), count('m', 'm', 'Aantal vakken in de hoogte', 'Bays up', 8),
      size('bx', 'b_vak', 'Stramien breedte', 'Grid width', 1500, 400, 3000), size('hz', 'h_vak', 'Stramien hoogte', 'Grid height', 1500, 400, 4500),
      ...(fin ? [{ name: 'vin', kind: 'boolean', unit: '1', role: 'type', default: { boolean: false }, names: T('Vin aan de buitenkant', 'Fin on the outside') }] : []),
      computed('W', 'B', 'Breedte', 'Width'), computed('H', 'H', 'Hoogte', 'Height'),
    ],
    formulas: [{ parameter: 'W', expression: `n * bx + ${face}` }, { parameter: 'H', expression: `m * hz + ${face}` }],
    constraints: fin ? [{ id: 'show-stijl', kind: 'visible', node: 'stijl', when: 'if(vin, false, true)' }, { id: 'show-stijl-vin', kind: 'visible', node: 'stijl-vin', when: 'vin' }] : [],
    nodes: [
      strut('stijl', mullion, upright), ...(fin ? [strut('stijl-vin', fin, upright)] : []),
      strut('regel', transom, { axis: 'x', at: half, from: face, to: 'bx', count: 'm + 1', step: 'hz', runs: 'n', runStep: 'bx' }),
      ...(panes ? [pane('buitenruit', from, from + panes[0]), pane('binnenruit', to - panes[1], to)] : [pane('ruit', from, to)]),
    ],
  };
}

const WIDTH = (value, min, max) => size('b', 'b', 'Breedte', 'Width', value, min, max);
const HEIGHT = (value, min, max) => size('h', 'h', 'Hoogte', 'Height', value, min, max);
// The rebate for the glass runs from 20 mm before to 20 mm behind the middle of the profile.
const GLASS = { y0: round(-20 - FRONT.sl38), y1: round(20 - FRONT.sl38), material: 'glass' };

/** A window whose jambs, head and sill have one profile, with mitred corners. */
function windowFrame({ jamb, sill = jamb, mullion, grid, web }) {
  const all = { mitreFrom: 1, mitreTo: -1 };
  const step = `(b - ${2 * grid}) / n`;
  const edge = web + 4;
  return {
    parameters: [WIDTH(1200, 500, 6000), HEIGHT(1500, 500, 3000), count('n', 'n', 'Aantal vakken', 'Number of bays', 6), computed('bv', 'b_vak', 'Breedte per vak', 'Width per bay')],
    formulas: [{ parameter: 'bv', expression: step }], constraints: [],
    nodes: [
      strut('stijl-links', jamb, { axis: 'z', at: grid, from: grid, to: `h - ${grid}`, ...all }), strut('stijl-rechts', jamb, { axis: 'z', side: -1, at: `b - ${grid}`, from: grid, to: `h - ${grid}`, ...all }),
      strut('onderregel', sill, { axis: 'x', at: grid, from: grid, to: `b - ${grid}`, ...all }), strut('bovenregel', jamb, { axis: 'x', side: -1, at: `h - ${grid}`, from: grid, to: `b - ${grid}`, ...all }),
      // On a sill with a flat front the mullion stands on top of it.
      strut('tussenstijl', mullion, { axis: 'z', at: `${grid} + bv`, from: sill === jamb ? grid : round(grid + reach(sill)), to: `h - ${grid}`, mitreFrom: sill === jamb ? 1 : 0, mitreTo: -1, fold: true, count: 'n - 1', step: 'bv' }),
      node('ruit', 'panes@1', { ...GLASS, x0: grid + edge, x1: `${grid - edge} + bv`, z0: grid + edge, z1: `h - ${grid + edge}`, columns: 'n', stepX: 'bv', rows: 1, stepZ: 0, sight: round(reach(jamb) - edge) }),
    ],
  };
}

/** A single or double door on a sill of its own. */
function door({ jamb, sill, middle, grid, web, sillWeb }) {
  const edge = web + 4;
  const low = 9;
  const step = `(b - ${2 * grid}) / if(dubbel, 2, 1)`;
  return {
    parameters: [WIDTH(1000, 700, 3000), HEIGHT(2300, 1900, 3000), { name: 'dubbel', kind: 'boolean', unit: '1', role: 'type', default: { boolean: false }, names: T('Dubbele deur', 'Double door') }, computed('bv', 'b_deur', 'Breedte per deur', 'Width per door')],
    formulas: [{ parameter: 'bv', expression: step }],
    constraints: [{ id: 'show-middenstijl', kind: 'visible', node: 'middenstijl', when: 'dubbel' }],
    nodes: [
      strut('stijl-links', jamb, { axis: 'z', at: grid, from: 0, to: `h - ${grid}`, mitreTo: -1 }), strut('stijl-rechts', jamb, { axis: 'z', side: -1, at: `b - ${grid}`, from: 0, to: `h - ${grid}`, mitreTo: -1 }),
      strut('bovenregel', jamb, { axis: 'x', side: -1, at: `h - ${grid}`, from: grid, to: `b - ${grid}`, mitreFrom: 1, mitreTo: -1 }),
      strut('onderregel', sill, { axis: 'x', at: low, from: round(grid + web), to: `b - ${round(grid + web)}` }),
      strut('middenstijl', middle, { axis: 'z', at: `${grid} + bv`, from: 0, to: `h - ${grid}`, mitreTo: -1, fold: true }),
      node('ruit', 'panes@1', { ...GLASS, x0: round(grid + edge), x1: `${round(grid - edge)} + bv`, z0: round(low + sillWeb + 4), z1: `h - ${round(grid + edge)}`, columns: 'if(dubbel, 2, 1)', stepX: 'bv', rows: 1, stepZ: 0, sight: round(reach(jamb) - edge) }),
    ],
  };
}

const flag = (v) => (typeof v === 'boolean' ? { boolean: v } : { number: v });
const walls = (label, product, fins) => [[1, 1, 1500, 3000], [2, 1, 1500, 3000], [2, 2, 1500, 1500], [3, 2, 1500, 1500], [4, 2, 1200, 1800], [4, 3, 1500, 1500]].flatMap(([n, m, bx, hz]) => (fins ? [false, true] : [false]).map((vin) => ({
  id: `${n}x${m}-${bx}x${hz}${vin ? '-vin' : ''}`, name: `${label} ${n} x ${m} vakken, ${bx} x ${hz}${vin ? ', met vin' : ''}`, values: { n, m, bx, hz, ...(fins ? { vin } : {}) }, product,
})));
const frames = (sizes) => sizes.map(([b, h, n]) => ({ id: `${b}x${h}-${n}`, name: `SL 38 Cubic ${b} x ${h}, ${n} ${n === 1 ? 'vak' : 'vakken'}`, values: { b, h, n }, product: SL38 }));
const doors = (sizes) => sizes.map(([b, h, dubbel]) => ({ id: `${b}x${h}${dubbel ? '-dubbel' : ''}`, name: `SL 38 Cubic ${b} x ${h}${dubbel ? ', dubbel' : ''}`, values: { b, h, dubbel }, product: SL38 }));
const DOORS = [[1000, 2300, false], [1100, 2400, false], [1800, 2300, true], [2000, 2400, true]];
const sizesNote = 'De standaardmaten zijn voorbeelden; breedte en hoogte zijn vrij in te stellen.';

const NAMES = {
  'fw50-stijl': 'Stijl 190', 'fw50-regel': 'Regel 184', 'fw50-stijl-vin': 'Stijl 190 met vin', 'vast-zijstijl': 'Vast raam, rand', 'vast-tussenstijl': 'Vast raam, tussenstijl',
  'raam-bi-zijstijl': 'Raam naar binnen, zijstijl', 'raam-bi-onderstijl': 'Raam naar binnen, onderregel', 'raam-bi-tussenstijl': 'Raam naar binnen, tussenstijl', 'raam-bi-tussenstijl-vast': 'Raam naar binnen, tussenstijl naast vast glas',
  'deur-bi-zijstijl': 'Deur naar binnen, zijstijl', 'deur-bi-onderstijl': 'Deur naar binnen, onderregel', 'deur-bi-middenstijl': 'Deur naar binnen, middenstijl', 'deur-bi-tussenstijl-vast': 'Deur naar binnen, tussenstijl naast vast glas',
  'deur-bu-zijstijl': 'Deur naar buiten, zijstijl', 'deur-bu-onderstijl': 'Deur naar buiten, onderregel', 'deur-bu-middenstijl': 'Deur naar buiten, middenstijl',
};
const profileFamily = (system, label, product) => ({
  classification: [IFC('IfcMember'), { system: 'NL-SfB 2005', reason: 'Hangt af van het kozijn of de gevel waarin het profiel zit.' }],
  parameters: [], nodes: [{ id: 'section', type: 'typeShape@1', inputs: [] }],
  types: profiles.filter((p) => p.system === system).map((p) => ({ id: p.id, name: `${label} ${NAMES[p.id].toLowerCase()}`, values: {}, product, shape: { regions: [{ material: ALU, loops: [outlineOf(p.id)] }] } })),
});

const LEAF = { t: 40, cover: 12.5 };
const FAMILIES = [
  {
    id: 'vliesgevel-schuco-fw50', name: ['Vliesgevel Schüco FW 50+', 'Curtain wall Schüco FW 50+'], text: ['Aluminium stijl- en regelwerk van 50 mm breed met dubbel glas en afdeklijsten.', 'Aluminium mullions and transoms 50 mm wide with double glazing and cover caps.'],
    classification: [IFC('IfcCurtainWall'), SFB('21.14')], preview: '3x2-1500x1500', sources: [MODEL, SCHUCO],
    ...curtainWall({ mullion: 'fw50-stijl', transom: 'fw50-regel', fin: 'fw50-stijl-vin', face: 50, glass: [23.35, 55.35], panes: [6, 6], grip: 10 }), types: walls('FW 50+', FW50, true),
    note: `${SIMPLE} Het glas is 6-20-6 mm, zoals in de bron. ${sizesNote}`,
  },
  {
    id: 'vliesgevel-aluminium', name: ['Vliesgevel aluminium, generiek', 'Aluminium curtain wall, generic'], text: ['Stijl- en regelwerk van 65 mm breed en 200 mm diep, zonder leverancier.', 'Mullions and transoms 65 mm wide and 200 mm deep, without a supplier.'],
    classification: [IFC('IfcCurtainWall'), SFB('21.14')], preview: '3x2-1500x1500', sources: [MODEL],
    ...curtainWall({ mullion: 'alu65-stijl', transom: 'alu65-stijl', face: 65, glass: [20, 55], grip: 14 }), types: walls('Vliesgevel', undefined, false),
    note: `${SIMPLE} Het glas vult de ruimte tussen de profielen en is als één plaat getekend. ${sizesNote}`,
  },
  {
    id: 'raam-vast-reynaers-sl38', name: ['Vast raam Reynaers SL 38 Cubic', 'Fixed window Reynaers SL 38 Cubic'], text: ['Slank aluminium kozijn met vast glas, in één of meer vakken.', 'Slim aluminium frame with fixed glazing, in one or more bays.'],
    classification: [IFC('IfcWindow'), SFB('31.20')], preview: '1800x1500-2', sources: [MODEL, REYNAERS],
    ...windowFrame({ jamb: 'vast-zijstijl', mullion: 'vast-tussenstijl', grid: 24, web: 14 }), types: frames([[900, 1500, 1], [1200, 2400, 1], [1800, 1500, 2], [2700, 2400, 3]]),
  },
  {
    id: 'raam-binnen-reynaers-sl38', name: ['Raam Reynaers SL 38 Cubic, naar binnen', 'Window Reynaers SL 38 Cubic, inward'], text: ['Slank aluminium kozijn met ramen die naar binnen opengaan.', 'Slim aluminium frame with windows that open inwards.'],
    classification: [IFC('IfcWindow'), SFB('31.20')], preview: '1800x1500-2', sources: [MODEL, REYNAERS],
    ...windowFrame({ jamb: 'raam-bi-zijstijl', sill: 'raam-bi-onderstijl', mullion: 'raam-bi-tussenstijl', grid: 24, web: 48 }), types: frames([[900, 1500, 1], [1000, 2100, 1], [1800, 1500, 2], [2700, 1500, 3]]),
  },
  {
    id: 'deur-binnen-reynaers-sl38', name: ['Deur Reynaers SL 38 Cubic, naar binnen', 'Door Reynaers SL 38 Cubic, inward'], text: ['Slanke aluminium glasdeur die naar binnen opengaat, enkel of dubbel.', 'Slim aluminium glazed door that opens inwards, single or double.'],
    classification: [IFC('IfcDoor'), SFB('31.30')], preview: '1000x2300', sources: [MODEL, REYNAERS],
    ...door({ jamb: 'deur-bi-zijstijl', sill: 'deur-bi-onderstijl', middle: 'deur-bi-middenstijl', grid: 24, web: 77.52, sillWeb: 69.42 }), types: doors(DOORS),
  },
  {
    id: 'deur-buiten-reynaers-sl38', name: ['Deur Reynaers SL 38 Cubic, naar buiten', 'Door Reynaers SL 38 Cubic, outward'], text: ['Slanke aluminium glasdeur die naar buiten opengaat, enkel of dubbel.', 'Slim aluminium glazed door that opens outwards, single or double.'],
    classification: [IFC('IfcDoor'), SFB('31.30')], preview: '1000x2300', sources: [MODEL, REYNAERS],
    ...door({ jamb: 'deur-bu-zijstijl', sill: 'deur-bu-onderstijl', middle: 'deur-bu-middenstijl', grid: 28.25, web: 81.29, sillWeb: 69.42 }), types: doors(DOORS),
  },
  {
    id: 'binnendeur-hout', name: ['Binnendeur in houten kozijn', 'Internal door in timber frame'], text: ['Vlakke stompe deur in een kozijn van 55 x 114 mm.', 'Flush square-edged door in a frame of 55 x 114 mm.'], material: 'timber', lod: 200,
    classification: [IFC('IfcDoor'), SFB('32.30')], preview: '880x2315', sources: [{ ...MODEL, use: 'De maten van deur en kozijn' }],
    parameters: [size('b', 'b', 'Breedte deur', 'Door width', 880, 500, 1200), size('h', 'h', 'Hoogte deur', 'Door height', 2315, 1900, 2800), computed('W', 'B', 'Breedte kozijn', 'Frame width'), computed('H', 'H', 'Hoogte kozijn', 'Frame height')],
    formulas: [{ parameter: 'W', expression: `b + ${2 * (55 - LEAF.cover)}` }, { parameter: 'H', expression: 'h + 43' }], constraints: [],
    nodes: [
      // Behind the leaf the frame is 12.5 mm wider than beside it: that is the rebate.
      box('stijl-links', 'timber', { x0: 0, x1: 55, y0: LEAF.t, y1: 114, z0: 0, z1: 'H' }), box('stijl-rechts', 'timber', { x0: 'W - 55', x1: 'W', y0: LEAF.t, y1: 114, z0: 0, z1: 'H' }), box('bovendorpel', 'timber', { x0: 55, x1: 'W - 55', y0: LEAF.t, y1: 114, z0: 'H - 55', z1: 'H' }),
      box('sponning-links', 'timber', { x0: 0, x1: 42.5, y0: 0, y1: LEAF.t, z0: 0, z1: 'H' }), box('sponning-rechts', 'timber', { x0: 'W - 42.5', x1: 'W', y0: 0, y1: LEAF.t, z0: 0, z1: 'H' }), box('sponning-boven', 'timber', { x0: 42.5, x1: 'W - 42.5', y0: 0, y1: LEAF.t, z0: 'H - 43', z1: 'H' }),
      box('deur', 'hout-plaatmateriaal', { x0: 42.5, x1: 'W - 42.5', y0: 0, y1: LEAF.t, z0: 0, z1: 'h' }),
    ],
    types: [2115, 2315].flatMap((h) => [780, 830, 880, 930].map((b) => ({ id: `${b}x${h}`, name: `Binnendeur ${b} x ${h}`, values: { b, h } }))),
    note: 'In de bron staat de deur van 880 x 2315 mm; de andere maten zijn voorbeelden. Zonder speling, scharnieren en slot. De deur ligt hier gelijk met de voorkant van het kozijn.',
  },
  {
    id: 'profiel-schuco-fw50', name: ['Vliesgevelprofiel Schüco FW 50+', 'Curtain wall profile Schüco FW 50+'], text: ['Stijl en regel van de vliesgevel in doorsnede, met de afdeklijst.', 'Mullion and transom of the curtain wall in section, with the cover cap.'],
    ...profileFamily('fw50', 'FW 50+', FW50), preview: 'fw50-stijl', sources: [MODEL, SCHUCO], note: SIMPLE,
  },
  {
    id: 'profiel-reynaers-sl38', name: ['Kozijnprofiel Reynaers SL 38 Cubic', 'Frame profile Reynaers SL 38 Cubic'], text: ['Profielen voor vast glas, ramen en deuren, met kozijn en vleugel samen.', 'Profiles for fixed glazing, windows and doors, with frame and vent together.'],
    ...profileFamily('sl38', 'SL 38 Cubic', SL38), preview: 'raam-bi-zijstijl', sources: [MODEL, REYNAERS], note: SIMPLE,
  },
].map((f) => ({ note: `${SIMPLE} Het glas vult de sponning van 40 mm en is als één plaat getekend. ${sizesNote}`, material: ALU, lod: 300, formulas: [], constraints: [], ...f }));

export function documentOf({ id, name, text, material, lod, preview, classification, parameters, formulas, constraints, nodes, types, sources, note }) {
  const path = `/library/nl/31-kozijnen/${id}`;
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id: `nl-${id}`, version: VERSION, status: 'proof', category: 'windows', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod, material, preview },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': classification,
        'openaec::library::provenance': { source: sources[0].name, rights: 'own', sources, note },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': constraints,
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': { id: t.id, family: path, status: t.status ?? 'active', aliases: [], values: Object.entries(t.values).map(([parameter, value]) => ({ parameter, ...flag(value) })) },
        ...(t.shape ? { 'openaec::library::shape': t.shape } : {}),
        ...(t.product ? { 'openaec::library::product': t.product } : {}),
      },
    }))],
  }) };
}

export const build = () => FAMILIES.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-frames.mjs')) {
  const made = build();
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(`${made.length} families`);
}
