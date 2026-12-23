// Makes the timber components: sawn and planed spruce beams, glued laminated
// beams with their lamellas, and cross-laminated panels with crossed boards.
//   node tools/library/import-timber.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';
import { familiesOf } from './src/hatch.mjs';
import { hatches } from './import-standards.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

// NEN 47: softwood cut across the grain, and wood cut along the grain.
const hatchOf = (key) => ({ key, families: familiesOf(hatches().find((h) => h.key === key)) });
const [ACROSS_GRAIN, ALONG_GRAIN] = ['nen47-12', 'nen47-14'].map(hatchOf);

const GUIDE = { name: 'Centrum Hout, Houtwijzer Naaldhout in de bouw (2005)', url: 'https://www.houthandelonline.nl/media/upload/houtwijzer_naaldhout-in-de-bouw.pdf', consulted: DATE, use: 'De gangbare handelsmaten van Europees vuren en grenen' };
const GLULAM = { name: 'Pfeifer, productblad gelamineerd hout 2026', url: 'https://www.pfeifergroup.com/wp-content/uploads/Pfeifer_Produktflyer2026_Holzbau_Brettschichtholz_210x297mm_EN_V02.pdf', consulted: DATE, use: 'De stappen in breedte en hoogte en de dikte van de lamellen' };
const PANELS = { name: 'KLH, panel types, surfaces and technical details', url: 'https://www.klh.at/en/panel-types-surfaces-technical-details/', consulted: DATE, use: 'De plaattypen met de dikte van elke laag en de grootste maten' };
// The library KLH publishes for its designers has more build-ups, also with layers of 25 and 35 mm.
const { panels: OLDER } = JSON.parse(readFileSync(new URL('./sources/klh/panels.json', import.meta.url), 'utf8'));
const DESIGN = { name: 'KLH, productbibliotheek met plaattypen, uitgave 31-01-2019', url: 'https://www.klh.at/en/', consulted: DATE, use: 'De opbouwen waarvan de lagen in de naam staan' };
const APPROVAL = { name: 'ETA-06/0138, KLH CLT, 18 januari 2021', url: 'https://www.klh.at/en/', consulted: DATE, use: 'De grootste plaat, de dikte van de lagen en de breedte van de planken' };

// Trade sizes [thickness, widths] of sawn spruce for beams, and what planing leaves of them.
const LOW = [100, 125, 150, 175, 200, 225];
export const SAWN = [
  [38, LOW], [44, LOW], [50, LOW], [63, [100, 125, 150, 160, 175, 200, 225]], [75, [...LOW, 250, 275]],
  [95, [100, 125, 150]], [100, [100, 125, 150, 200, 225, 250]],
];
const PLANED = { thickness: { 38: 34, 44: 40, 50: 44, 63: 58, 75: 70, 95: 90, 100: 95 }, width: { 100: 95, 125: 120, 150: 145, 160: 156, 175: 170, 200: 195, 225: 220, 250: 245, 275: 270 } };

// Layers in mm from face to face; two values joined with + are two layers in the same direction.
export const WALLS = ['20/20/20', '20/30/20', '30/20/30', '30/30/30', '30/40/30', '40/30/40', '40/40/40', '20/20/20/20/20', '20/20/30/20/20', '30/20/20/20/30', '30/20/30/20/30', '30/20/40/20/30', '30/30/30/30/30', '40/20/40/20/40'];
export const FLOORS = [
  '20/20/20', '20/30/20', '30/20/30', '30/30/30', '40/20/40', '40/30/40', '40/40/40',
  '20/20/20/20/20', '20/20/30/20/20', '30/20/20/20/30', '30/20/30/20/30', '40/20/20/20/40', '40/20/30/20/40', '40/20/40/20/40', '40/30/30/30/40', '40/30/40/30/40', '40/40/30/40/40', '40/40/40/40/40', '30+30/40/30+30',
  '20/40/20/20/20/40/20', '20/40/20/40/20/40/20', '30/40/30/20/30/40/30', '30/40/30/40/30/40/30',
  '30+30/20/20/20/30+30', '30+30/20/40/20/30+30', '40+40/20/20/20/40+40', '40+40/20/40/20/40+40', '40+40/30/40/30/40+40', '40+40/40/40/40/40+40',
  '40+40/30/40+40/30/40+40', '40+40/40/40+40/40/40+40',
];

const size = (name, symbol, nl, en, role, more = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role, minimum: 1, ...more, names: T(nl, en) });
const WIDTH = size('b', 'b', 'Breedte', 'Width', 'fixed', { ifc: 'XDim' });
const DEPTH = size('h', 'h', 'Hoogte', 'Depth', 'fixed', { ifc: 'YDim' });
const LENGTH = size('L', 'L', 'Lengte', 'Length', 'instance', { default: { number: 500 }, minimum: 10 });
const expression = (name, value = name) => ({ name, expression: value });
const material = (id) => ({ name: 'material', text: id });
const BEAM = { classification: [IFC('IfcBeam'), { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de balk in het gebouw: vloer, dak of draagconstructie.' }], parameters: [WIDTH, DEPTH, LENGTH] };

const sawnNote = 'Alleen de maten met een kruisje in de bron, vanaf 38 mm dik; herzaagmaten staan er niet bij. De maten gelden bij een houtvochtgehalte van 20%. Volgens de bron zijn C18 en C24 in Nederland de gangbaarste sterkteklassen.';
const beams = (planed) => SAWN.flatMap(([t, widths]) => widths.map((w) => {
  const [b, h] = planed ? [PLANED.thickness[t], PLANED.width[w]] : [t, w];
  return { id: `${b}x${h}`, name: `Vuren balk ${b} x ${h}`, aliases: [`${b}x${h}`, ...(planed ? [`geschaafd uit ${t} x ${w}`] : [])], values: { b, h } };
}));
const timberBeam = { ...BEAM, material: 'hout-vuren', lod: 300, nodes: [
  { id: 'section', type: 'rectangle@1', inputs: [expression('b'), expression('h')] },
  { id: 'balk', type: 'extrude@1', inputs: [{ name: 'profile', from: 'section.profile' }, expression('length', 'L'), material('hout-vuren')] },
] };

/** The layers of a panel; the first and the last layer run along, or across when `turned`. */
export function layersOf(code, turned = false) {
  const layers = code.split('/').flatMap((part, i) => part.split('+').map((t) => ({ thickness: Number(t), along: (i % 2 === 0) !== turned })));
  let at = -layers.reduce((sum, l) => sum + l.thickness, 0) / 2;
  return layers.map((layer) => {
    const middle = at + layer.thickness / 2;
    at += layer.thickness;
    // A grain line runs through the middle of each layer cut along the grain; a drawing is at 1:10.
    const grain = { ...ALONG_GRAIN, families: ALONG_GRAIN.families.map((f) => ({ ...f, base: [0, middle / 10] })) };
    return { ...layer, hatch: layer.along ? ACROSS_GRAIN : grain };
  });
}
const panels = (codes, kind) => codes.map((code) => {
  const layers = layersOf(code);
  const h = layers.reduce((sum, l) => sum + l.thickness, 0);
  // The maker counts every layer, also two that lie together in the same direction.
  const count = layers.length;
  // The maker marks panels with doubled faces ss.
  const mark = `${count}${code.includes('+') ? 'ss' : 's'} ${h} ${kind}`;
  return { id: mark.toLowerCase().replaceAll(' ', '-'), name: `KLH ${mark}`, aliases: [`CLT ${h}`, `KLH ${h}`, code], values: { h }, shape: { layers }, product: { manufacturer: 'KLH', article: mark } };
});
/** The build-ups that only the design library has; their names give the layers, as a mark can stand for two of them. */
const others = (kind, mark, known, turned) => OLDER[`${kind} ${mark}`].filter((code) => !known.includes(code)).map((code) => {
  const [made] = panels([code], mark);
  return { ...made, id: `${made.id}-${code.replace(/\D/g, '-')}`, name: `${made.name} (${code})`, shape: { layers: layersOf(code, turned) } };
});
const panel = (thickness) => ({
  material: 'hout-vuren-clt', lod: 350, sources: [PANELS, DESIGN, APPROVAL],
  parameters: [{ ...DEPTH, names: thickness }, size('b', 'b', 'Breedte', 'Width', 'instance', { default: { number: 1000 }, minimum: 100, maximum: 3500 }), size('plank', 'b_plank', 'Breedte plank', 'Board width', 'instance', { default: { number: 200 }, minimum: 44, maximum: 298 })],
  nodes: [{ id: 'lagen', type: 'crossLayers@1', inputs: [expression('b'), expression('board', 'plank'), material('hout-vuren-clt')] }],
});
const panelNote = 'De dikte en de richting van elke laag komen van de fabrikant. Opbouwen met de lagen in de naam komen uit een uitgave van 2019; vraag na of ze nog leverbaar zijn. De planken zijn 44 tot 298 mm breed; 200 mm is een voorbeeld. De grootste plaat is 16,5 x 3,5 m. Hout van klasse C24, met ten hoogste 10% C16.';

const FAMILIES = [
  { id: 'balk-vuren-gezaagd', name: ['Vuren balk, gezaagd', 'Spruce beam, sawn'], text: ['Balk van gezaagd vuren in de gangbare handelsmaten.', 'Beam of sawn spruce in the usual trade sizes.'], ...timberBeam, preview: '75x225', types: beams(false), sources: [GUIDE], note: sawnNote },
  { id: 'balk-vuren-geschaafd', name: ['Vuren balk, geschaafd', 'Spruce beam, planed'], text: ['Balk van geschaafd vuren; de maten na het schaven.', 'Beam of planed spruce; the sizes after planing.'], ...timberBeam, preview: '70x220', types: beams(true), sources: [GUIDE], note: sawnNote },
  {
    id: 'ligger-gelamineerd-vuren', name: ['Gelamineerde ligger, vuren', 'Glued laminated beam, spruce'], text: ['Ligger van op elkaar gelijmde lamellen van 40 mm.', 'Beam of lamellas of 40 mm glued on top of each other.'],
    ...BEAM, material: 'hout-vuren', lod: 350, preview: '120x360', sources: [GLULAM],
    parameters: [WIDTH, DEPTH, { name: 'n', symbol: 'n', kind: 'number', unit: '1', role: 'computed', names: T('Aantal lamellen', 'Number of lamellas') }, LENGTH],
    formulas: [{ parameter: 'n', expression: 'round(h / 40)' }],
    nodes: [{ id: 'lamel', type: 'lamellas@1', inputs: [expression('b'), expression('h'), expression('count', 'n'), expression('length', 'L'), material('hout-vuren')] }],
    // A choice from the range: every step up to 400 mm, then every other one, and no higher than eight times the width.
    types: range(60, 280, 20).flatMap((b) => [...range(120, 400, 40), ...range(480, 1280, 80)].filter((h) => h <= 8 * b).map((h) => ({ id: `${b}x${h}`, name: `Gelamineerd vuren ${b} x ${h}`, aliases: [`${b}x${h}`, `GL ${b}x${h}`, `GL24h ${b}x${h}`], values: { b, h } }))),
    note: 'De fabrikant levert breedten van 60 tot 280 mm per 20 mm en hoogten tot 1280 mm per 40 mm; hier staat daar een keuze uit. Sterkteklasse GL24c of GL24h, hoger op aanvraag; 60 en 80 mm breed alleen in GL24c. De lamellen zijn 38 tot 40 mm dik.',
  },
  {
    id: 'clt-vloer-klh', name: ['CLT-vloer KLH', 'CLT floor KLH'], text: ['Kruislaaghout voor vloer en dak; de buitenste lagen lopen meestal in de lengte van de plaat.', 'Cross-laminated timber for floors and roofs; the outer layers usually run along the panel.'],
    ...panel(T('Dikte', 'Thickness')), preview: '5s-160-tl', types: [...panels(FLOORS, 'TL'), ...others('floor', 'TL', FLOORS), ...others('floor', 'TT', [], true)], note: `Bij TL lopen de buitenste lagen in de lengte van de plaat, bij TT dwars. ${panelNote}`,
    classification: [IFC('IfcSlab'), { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de vloer in het gebouw.' }],
  },
  {
    id: 'clt-wand-klh', name: ['CLT-wand KLH', 'CLT wall KLH'], text: ['Kruislaaghout voor wanden; de buitenste lagen staan meestal verticaal.', 'Cross-laminated timber for walls; the outer layers usually stand upright.'],
    ...panel(T('Dikte', 'Thickness')), preview: '5s-120-tt', types: [...panels(WALLS, 'TT'), ...others('wall', 'TT', WALLS), ...others('wall', 'TL', [], true)], note: `Bij TT staan de buitenste lagen verticaal, bij TL liggen ze; de fabrikant gebruikt TL bij wanden hoger dan 2,95 m. ${panelNote}`,
    classification: [IFC('IfcWall'), { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de wand in het gebouw.' }],
  },
];

function documentOf({ id, name, text, material: made, lod, preview, classification, parameters, formulas = [], nodes, types, sources, note }) {
  const path = `/library/nl/28-hout/${id}`;
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id: `nl-${id}`, version: VERSION, status: 'proof', category: 'timber', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod, material: made, preview },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': classification,
        'openaec::library::provenance': { source: sources[0].name, rights: 'own', sources, note },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
        ...(t.shape ? { 'openaec::library::shape': t.shape } : {}),
        ...(t.product ? { 'openaec::library::product': t.product } : {}),
      },
    }))],
  }) };
}

export const build = () => FAMILIES.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-timber.mjs')) {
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
