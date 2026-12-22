// Makes the connections of precast concrete: starter anchors, bolt anchors,
// lifting anchors, ducts, starter boxes, bars, a channel and a strip. Each kind has
// a generic family; the products of suppliers are families of their own, and
// every product points at its generic size and back. Costs belong to a product.
//   node tools/library/import-prefab.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const BASE = '/library/nl/28-prefab-verbindingen';
const IFC = 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const data = JSON.parse(readFileSync(new URL('tools/library/sources/prefab/connections.json', root), 'utf8'));
const rows = (name) => data[name].rows.map((row) => Object.fromEntries(data[name].columns.map((c, i) => [c, row[i]])));
const bolt = Object.fromEntries(rows('bolts').map((b) => [b.M, b]));
const slug = (text) => text.toLowerCase().replaceAll('ø', '').replace(/(\d),(\d)/g, '$1-$2').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dutch = (n) => String(n).replace('.', ',');

// --- parameters, inputs and nodes ---
const size = (name, symbol, nl, en, extra = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'type', minimum: 0.1, ...extra, names: T(nl, en) });
const free = { role: 'instance' };
const fixed = (parameters, open = []) => parameters.map((p) => (p.role === 'computed' || open.includes(p.name) ? p : { ...p, role: 'fixed' }));
const METAL = (name, nl, en) => ({ name, kind: 'choice', unit: '1', role: 'fixed', choices: ['steel', 'stainless'], names: T(nl, en) });
// Every connection can be left off the drawing; its model and weight stay.
const SHOWN = [
  { name: 'tekening', kind: 'boolean', unit: '1', role: 'instance', default: { boolean: true }, names: T('Op tekening tonen', 'Show on drawing') },
  { name: 'stortzijde', kind: 'boolean', unit: '1', role: 'instance', default: { boolean: true }, names: T('Op de stortzijde (uit: malzijde)', 'On the casting side (off: mould side)') },
];
const DRAWN = [{ id: 'op-tekening', kind: 'drawn', when: 'tekening' }];
const node = (id, type, inputs) => ({
  id, type,
  inputs: Object.entries(inputs).map(([name, value]) => {
    if (Array.isArray(value)) return { name, loops: value.map((loop) => loop.map(([x, y]) => ({ x: String(x), y: String(y) }))) };
    if (name === 'profile') return { name, from: value };
    if (name === 'ifc') return { name, text: value };
    if (name === 'material') return /^material/.test(value) ? { name, expression: value } : { name, text: value };
    return { name, expression: String(value) };
  }),
});
const bar = (id, path, d, r, more = {}) => node(id, 'bar@1', { path: [path], d, di: 0, r, y: 0, count: 1, step: 0, material: 'rebar', ifc: 'IfcReinforcingBar', ...more });

/** A threaded socket: thread M over depth `i`, then bore `core`, outside a list of [x, radius]. */
const socket = (outside, core) => node('huls', 'turn@1', {
  section: [[['0', 'M / 2'], ['i', 'M / 2'], ['i', core], ['L1', core], ...outside.reverse()]],
  material: 'materialHuls', ifc: 'IfcMechanicalFastener',
});
const straight = () => [['0', 'D / 2'], ['L1', 'D / 2']];
const taper = () => [['0', 'D / 2'], ['i - 1.5', 'D / 2'], ['i', 'D2 / 2'], ['L1', 'D2 / 2']];
const collar = () => [['0', 'D2 / 2'], ['5', 'D2 / 2'], ['5', 'D / 2'], ['L1', 'D / 2']];

const HEXAGON = [['sw / 2', 'sw / sqrt(12)'], ['0', 'sw / sqrt(3)'], ['-sw / 2', 'sw / sqrt(12)'], ['-sw / 2', '-sw / sqrt(12)'], ['0', '-sw / sqrt(3)'], ['sw / 2', '-sw / sqrt(12)']];
const boltNodes = () => [
  node('schacht', 'turn@1', { section: [[['i', 0], ['i', 'M / 2'], ['L - k', 'M / 2'], ['L - k', 0]]], material: 'materialHuls', ifc: 'IfcMechanicalFastener' }),
  node('kopvorm', 'outline@1', { loops: [HEXAGON] }),
  node('kop', 'prism@1', { profile: 'kopvorm.profile', x0: 'L - k', length: 'k', material: 'materialHuls', ifc: 'IfcMechanicalFastener' }),
];
const plateNodes = (x0, b, h) => [
  node('plaatvorm', 'rectangle@1', { b, h }),
  node('plaat', 'prism@1', { profile: 'plaatvorm.profile', x0, length: 't', material: 'materialHuls', ifc: 'IfcPlate' }),
];

// --- parameter sets per kind ---
const M = size('M', 'M', 'Draad', 'Thread', { ifc: 'NominalDiameter' });
const D = size('D', 'D', 'Diameter huls', 'Socket diameter');
const L1 = size('L1', 'L_1', 'Lengte huls', 'Socket length');
const I = size('i', 'i', 'Inschroefdiepte', 'Screw-in depth');
const LENGTH = (extra = {}) => size('L', 'L', 'Lengte', 'Length', { ...free, ifc: 'NominalLength', ...extra });
const BAR = size('d', 'd', 'Diameter staaf', 'Bar diameter');
const HULS = METAL('materialHuls', 'Materiaal huls', 'Socket material');
const REACH = size('a', 'a', 'Diepte tot achterkant staaf', 'Depth to the back of the bar', free);
const BOLT = [M, D, L1, I, size('sw', 's', 'Sleutelwijdte', 'Width across flats'), size('k', 'k', 'Hoogte boutkop', 'Head height'), LENGTH(), HULS];
const SQUARE = [size('B', 'B', 'Breedte plaat', 'Plate width'), size('t', 't', 'Dikte plaat', 'Plate thickness')];
const anchorPath = [['i', 0], ['L', 0]];
const bentPath = [['i', 0], ['a - d / 2', 0], ['a - d / 2', '-(L - a)']];

const shapes = {
  starter: { parameters: [BAR, M, D, L1, I, LENGTH(), HULS], nodes: () => [socket(straight(), 'd / 2'), bar('staaf', anchorPath, 'd', 0)] },
  starterBent: { parameters: [BAR, M, D, L1, I, LENGTH(), REACH, HULS], nodes: () => [socket(straight(), 'd / 2'), bar('staaf', bentPath, 'd', '3 * d')] },
  bolt: { parameters: BOLT, nodes: () => [socket(straight(), 'M / 2'), ...boltNodes()] },
  boltPlate: { parameters: [...BOLT, ...SQUARE], nodes: () => [socket(straight(), 'M / 2'), ...boltNodes(), ...plateNodes('L - k - t', 'B', 'B')] },
  lifting: {
    parameters: [
      size('L', 'L', 'Lengte', 'Length', { role: 'computed', ifc: 'NominalLength' }),
      ...[['D1', 'Diameter voet', 'Foot diameter'], ['D2', 'Diameter schacht', 'Shank diameter'], ['D3', 'Diameter hals', 'Neck diameter'], ['D4', 'Diameter huls', 'Socket diameter'],
        ['L1', 'Hoogte voet', 'Foot height'], ['L2', 'Hoogte kegel', 'Cone height'], ['L3', 'Lengte schacht', 'Shank length'], ['L4', 'Lengte hals', 'Neck length'], ['L5', 'Lengte huls', 'Socket length']]
        .map(([name, nl, en]) => size(name, `${name[0]}_${name[1]}`, nl, en)), HULS,
    ],
    formulas: [{ parameter: 'L', expression: 'L1 + L2 + L3 + L4 + L5' }],
    nodes: () => [node('anker', 'turn@1', {
      section: [[['0', 0], ['0', 'D4 / 2'], ['L5 - (D4 - D3)', 'D4 / 2'], ['L5', 'D3 / 2'], ['L5 + L4', 'D3 / 2'], ['L5 + L4', 'D2 / 2'], ['L - L1 - L2', 'D2 / 2'], ['L - L1', 'D1 / 2'], ['L', 'D1 / 2'], ['L', 0]]],
      material: 'materialHuls', ifc: 'IfcMechanicalFastener',
    })],
  },
  liftingPlate: {
    parameters: [D, LENGTH({ role: 'type' }), size('B', 'B', 'Breedte plaat', 'Plate width'), size('H', 'H', 'Hoogte plaat', 'Plate height'), SQUARE[1], HULS],
    nodes: () => [node('huls', 'turn@1', { section: [[['0', 0], ['0', 'D / 2'], ['L', 'D / 2'], ['L', 0]]], material: 'materialHuls', ifc: 'IfcMechanicalFastener' }), ...plateNodes('L', 'B', 'H')],
  },
  box: {
    parameters: [
      size('B', 'B', 'Bakbreedte', 'Box width'), size('l', 'l', 'Lengte bak', 'Box length', { ...free, ifc: 'NominalLength' }), size('diepte', 't', 'Inbouwdiepte bak', 'Box depth'),
      BAR, size('b', 'b', 'Breedte beugel', 'Stirrup width'), size('h', 'h', 'Beugel in het beton', 'Stirrup in the concrete'), size('ld', 'l_d', 'Steklengte', 'Starter length'),
      size('s', 's', 'Afstand van de beugels', 'Stirrup spacing'), { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'computed', minimum: 1, names: T('Aantal beugels', 'Number of stirrups') },
    ],
    formulas: [{ parameter: 'n', expression: 'max(1, round(l / s - 0.5))' }],
    nodes: () => [
      bar('beugel', [['-ld', '(b - d) / 2'], ['h - d / 2', '(b - d) / 2'], ['h - d / 2', '-(b - d) / 2'], ['-ld', '-(b - d) / 2']], 'd', '2.5 * d', { y: '-(n - 1) * s / 2', count: 'n', step: 's' }),
      ...[['bak-rug', 'diepte - 1', 'diepte', '-B / 2', 'B / 2'], ['bak-onder', '0', 'diepte - 1', '-B / 2', '1 - B / 2'], ['bak-boven', '0', 'diepte - 1', 'B / 2 - 1', 'B / 2']]
        .map(([id, x0, x1, z0, z1]) => node(id, 'box@1', { x0, x1, y0: '-l / 2', y1: 'l / 2', z0, z1, material: 'sheet' })),
    ],
  },
};

// Ducts: the weight follows from the sheet thickness, not from the wall between the diameters, which is the height of the ribs.
const DUCT = [
  size('d', 'd_i', 'Binnendiameter', 'Inside diameter'), size('D', 'd_u', 'Buitendiameter', 'Outside diameter'), LENGTH(),
  size('t', 't', 'Diepte hart gaine', 'Depth of the axis', free), size('s', 's', 'Blikdikte (aanname)', 'Sheet thickness (assumed)', { ...free, default: { number: 0.3 } }),
  { name: 'massa', symbol: 'm', kind: 'number', unit: 'kg', role: 'computed', ifc: 'GrossWeight', names: T('Gewicht', 'Weight') },
];
const mass = (way) => [{ parameter: 'massa', expression: `round(pi * s * 7850 / 1000000000 * (${way}), 3)` }];
const duct = (id, path, r = 0) => bar(id, path, 'D', r, { di: 'd', material: 'sheet', ifc: 'IfcDiscreteAccessory' });

// --- families ---
const SOURCE = {
  '3bm': { name: data.sources['3bm'].name, consulted: data.consulted, use: 'Maten en merknummers' },
  hakron: { name: data.sources.hakron.name, url: data.sources.hakron.url, consulted: data.consulted, use: 'Maten per type' },
};
const made = new Map();
function family({ id, name, text, ifc, shape, parameters = shape?.parameters, formulas = shape?.formulas ?? [], nodes = shape?.nodes(), types, sources, note }) {
  const path = `${BASE}/${id}`;
  made.set(id, { path, id, name, text, ifc, parameters: [...parameters, ...SHOWN], formulas, nodes, types, sources, note });
}
const type = (name, values, more = {}) => ({ id: slug(more.id ?? name), name, aliases: more.aliases ?? [], values, status: more.status ?? 'active', product: more.product, generic: more.generic, products: [] });
/** Links a product to a generic size, both ways. */
const generics = new Map();
const refer = (key) => { const g = generics.get(key); if (!g) throw new Error(`No generic size for ${key}`); return g; };
const generic = (familyId, key, t) => { generics.set(`${familyId}/${key}`, { path: `${BASE}/${familyId}/types/${t.id}`, type: t }); return t; };
const most = (list, key) => Math.max(...list.map((r) => r[key]));

const FASTENER = 'IfcMechanicalFastener';
const PLAIN = 'Kies later een product van een leverancier; het gewicht en de maten op de tekening volgen dan dat product.';

function collect() {
  const demu = rows('demu4010');
  const psa = rows('hakronPsa');
  // A generic socket takes the largest size of the products it stands for, so each of them fits in its place.
  const starters = [...new Set([...psa, ...demu].map((r) => r.d))].sort((a, b) => a - b).map((d) => {
    const same = [...psa, ...demu].filter((r) => r.d === d);
    const own = psa.find((r) => r.d === d);
    return { d, M: same[0].M, D: most(same, 'D'), L1: most(same, 'L1'), i: most(same, 'i'), L: own ? own.lengths[0] : demu.find((r) => r.d === d).L };
  });
  family({
    id: 'stekanker', name: ['Stekanker', 'Starter anchor'], ifc: FASTENER, shape: shapes.starter, sources: ['3bm', 'hakron'],
    text: ['Wapeningsstaaf met schroefhuls, voor een stek die later wordt ingeschroefd.', 'Reinforcing bar with a threaded socket, for a starter bar screwed in later.'],
    note: `Generiek. De huls heeft de grootste maat van de gekoppelde producten. ${PLAIN}`,
    types: starters.map((s) => generic('stekanker', s.d, type(`Stekanker Ø${s.d}/M${s.M}`, { ...s, materialHuls: 'steel' }, { aliases: [`R${s.d}-M${s.M}`] }))),
  });
  const bent = demu.filter((r) => r.a);
  family({
    id: 'stekanker-gebogen', name: ['Stekanker gebogen', 'Bent starter anchor'], ifc: FASTENER, shape: shapes.starterBent, sources: ['3bm', 'hakron'],
    text: ['Stekanker met omgebogen staaf, voor een dun element.', 'Starter anchor with a bent bar, for a thin element.'],
    note: `Generiek. De staaf is gebogen om een rol van vijf keer de diameter. ${PLAIN}`,
    types: bent.map((r) => generic('stekanker-gebogen', r.d, type(`Stekanker gebogen Ø${r.d}/M${r.M}`, { d: r.d, M: r.M, D: r.D, L1: r.L1, i: r.i, L: r.L, a: r.a, materialHuls: 'steel' }))),
  });
  const demuBolts = rows('demu1988');
  const boltSizes = rows('hakronBolt').flatMap((r) => [...(r.short ? [[r, r.short, true]] : []), ...r.long.map((L) => [r, L, false])]);
  const boltValues = (r, L) => ({ M: r.M, D: r.D, L1: r.L1, i: r.i, sw: bolt[r.M].sw, k: bolt[r.M].k, L });
  family({
    id: 'boutanker', name: ['Boutanker', 'Bolt anchor'], ifc: FASTENER, shape: shapes.bolt, sources: ['3bm', 'hakron'],
    text: ['Schroefhuls met ingeschroefde zeskantbout als verankering.', 'Threaded socket with a hexagon bolt as its anchorage.'],
    note: `Generiek. ${data.bolts.note} ${PLAIN}`,
    types: boltSizes.map(([r, L]) => generic('boutanker', `${r.M}x${L}`, type(`Boutanker M${r.M}x${L}`, { ...boltValues(r, L), materialHuls: 'steel' }))),
  });
  const plates = rows('hakronBoltPlate');
  family({
    id: 'boutanker-met-plaat', name: ['Boutanker met plaat', 'Bolt anchor with plate'], ifc: FASTENER, shape: shapes.boltPlate, sources: ['hakron'],
    text: ['Kort boutanker met een vierkante ankerplaat, voor een dun element.', 'Short bolt anchor with a square plate, for a thin element.'],
    note: `Generiek. ${data.bolts.note} ${PLAIN}`,
    types: plates.map((r) => generic('boutanker-met-plaat', r.M, type(`Boutanker met plaat M${r.M}x${r.L}`, { ...boltValues(r, r.L), B: r.B, t: r.t, materialHuls: 'steel' }))),
  });
  const SOLID = 'De bron noemt de draad niet, dus het draadgat is niet getekend en niet van het gewicht afgetrokken.';
  const lifting = rows('hd6360');
  const liftingValues = ({ mark, article, load, L, ...r }) => ({ ...r, materialHuls: 'steel' });
  family({
    id: 'hijsanker', name: ['Hijsanker', 'Lifting anchor'], ifc: FASTENER, shape: shapes.lifting, sources: ['3bm'],
    text: ['Anker met schroefhuls en voet om een prefab element te hijsen, per belastingklasse.', 'Anchor with a socket and a foot to lift a precast element, per load class.'],
    note: `Generiek. ${SOLID} ${PLAIN}`,
    types: lifting.map((r) => generic('hijsanker', r.article, type(`Hijsanker ${dutch(r.load)} t, L ${r.L}`, liftingValues(r)))),
  });
  const liftingPlates = rows('hd6370');
  const plateValues = ({ B, H, t, D: d, L }) => ({ B, H, t, D: d, L, materialHuls: 'steel' });
  family({
    id: 'plaatanker', name: ['Plaatanker', 'Plate anchor'], ifc: FASTENER, shape: shapes.liftingPlate, sources: ['3bm'],
    text: ['Schroefhuls op een plaat om een dunne plaat haaks op het vlak te hijsen.', 'Socket on a plate to lift a thin slab square to its face.'],
    note: `Generiek. ${SOLID} ${PLAIN}`,
    types: liftingPlates.map((r) => generic('plaatanker', r.article, type(`Plaatanker ${dutch(r.load)} t`, plateValues(r)))),
  });
  const comax = data.comaxN.rows.flatMap(([B, b, ...ld]) => ld.map((value, i) => {
    const [d, s] = data.comaxN.columns[i + 2].slice(2).split('-').map(Number);
    return { key: `${B}-${d}-${s}`, name: `${B} Ø${d}-${s}`, values: { B, b, d, s, ld: value, h: data.comaxN.h, l: data.comaxN.length, diepte: data.comaxN.depth } };
  }));
  const BOX_NOTE = 'Het gewicht is dat van de beugels; het blik en de afdekkap tellen niet mee, omdat de bron hun dikte niet noemt.';
  family({
    id: 'stekkenbak', name: ['Stekkenbak', 'Starter box'], ifc: 'IfcElementAssembly', shape: shapes.box, sources: ['hakron', '3bm'],
    text: ['Bak met omgevouwen beugels die na het ontkisten worden uitgebogen.', 'Box with folded stirrups that are bent out after striking the mould.'],
    note: `Generiek. ${BOX_NOTE} De stekken zijn uitgebogen getekend. ${PLAIN}`,
    types: comax.map((r) => generic('stekkenbak', r.key, type(`Stekkenbak ${r.name}`, r.values))),
  });

  const SHEET = 'De blikdikte is een aanname: de bron noemt alleen de binnen- en buitendiameter. Pas haar aan het product aan; het gewicht rekent mee, zonder de extra lengte van de ribbels.';
  const marked = (mark) => (mark ? { aliases: [mark] } : {});
  family({
    id: 'gaine', name: ['Gaine recht', 'Straight duct'], ifc: 'IfcDiscreteAccessory', sources: ['3bm'], parameters: DUCT,
    formulas: mass('(d + D) / 2 * L'), nodes: [duct('gaine', [['t', 0], ['t', 'L']])],
    text: ['Geribde stalen buis in het element, waarin een stek met gietmortel wordt vastgezet.', 'Corrugated steel duct in which a starter bar is grouted.'], note: SHEET,
    types: data.ducts.straight.map(([mark, d, big, L]) => type(`Gaine ${d}/${big} L ${L}`, { d, D: big, L, t: 100 }, marked(mark))),
  });
  const { run, D: mouth, d: mouthBore, r: mouthRadius } = data.ducts.bentMouth;
  const RUN = [size('u', 'u', 'Lengte uitloop', 'Length of the mouth'), size('Dm', 'd_m', 'Buitendiameter mond', 'Outside diameter of the mouth'), size('dm', 'd_n', 'Binnendiameter mond', 'Inside diameter of the mouth'), size('r', 'r', 'Bochtstraal hart', 'Bend radius of the axis')];
  family({
    id: 'gaine-gebogen', name: ['Gaine met gebogen mond', 'Duct with bent mouth'], ifc: 'IfcDiscreteAccessory', sources: ['3bm'], parameters: [...DUCT, ...RUN],
    formulas: mass('(d + D) / 2 * L + (d + D + dm + Dm) / 4 * (u + t - 2 * r + pi / 2 * r)'),
    nodes: [
      node('mond', 'horn@1', { path: [[['0', 0], ['t', 0], ['t', '-u']]], d: 'Dm', di: 'dm', dEnd: 'D', diEnd: 'd', r: 'r', material: 'sheet', ifc: 'IfcDiscreteAccessory' }),
      duct('gaine', [['t', '-u'], ['t', '-(u + L)']]),
    ],
    text: ['Gaine die met een nauwe, gebogen mond in het vlak uitkomt om te vullen.', 'Duct that ends in the face with a narrow, bent mouth for grouting.'], note: SHEET,
    types: data.ducts.bent.map(([mark, d, big, L, t]) => type(`Gaine gebogen ${d}/${big} L ${L}/${L + run}`, { d, D: big, L, t, u: run, Dm: mouth, dm: mouthBore, r: mouthRadius }, marked(mark))),
  });
  family({
    id: 'gaine-met-hoek', name: ['Gaine met hoek', 'Duct with corner'], ifc: 'IfcDiscreteAccessory', sources: ['3bm'], parameters: [...DUCT, RUN[3]],
    formulas: mass('(d + D) / 2 * (L + t - 2 * r + pi / 2 * r)'), nodes: [duct('gaine', [['0', 0], ['t', 0], ['t', '-L']], 'r')],
    text: ['Gaine die met een haakse bocht in het vlak uitkomt.', 'Duct that turns square out to the face.'], note: SHEET,
    types: data.ducts.corner.map(([d, big, L, r, t]) => type(`Gaine met hoek ${d}/${big} L ${L}`, { d, D: big, L, t, r })),
  });

  const REBAR = { ifc: 'IfcReinforcingBar', sources: ['3bm'] };
  const out = size('uit', 'l_1', 'Lengte buiten het element', 'Length outside the element', free);
  const inside = size('in', 'l_2', 'Lengte in het element', 'Length in the element', free);
  const D_BAR = { ...BAR, ifc: 'NominalDiameter' };
  const H = size('h', 'h', 'Hoogte, hart op hart', 'Height, centre to centre', free);
  const W = size('b', 'b', 'Breedte, hart op hart', 'Width, centre to centre', free);
  family({
    ...REBAR, id: 'stek-recht', name: ['Stek recht', 'Straight starter bar'], parameters: [D_BAR, out, inside], nodes: [bar('staaf', [['-uit', 0], ['in', 0]], 'd', 0)],
    text: ['Rechte wapeningsstaaf uit een element, voor in een gaine.', 'Straight bar standing out of an element, to go in a duct.'],
    types: data.bars.straight.map(([d, L, deep]) => type(`Stek R${d} L ${L}`, { d, uit: L - deep, in: deep })),
  });
  family({
    ...REBAR, id: 'stek-met-haak', name: ['Stek met haak', 'Starter bar with hook'], parameters: [D_BAR, out, inside, size('haak', 'l_h', 'Lengte haak', 'Hook length', free)], nodes: [bar('staaf', [['-uit', 0], ['in', 0], ['in', 'haak']], 'd', '2.5 * d')],
    text: ['Stek met een haakse bocht, zoals uit een fundering.', 'Starter bar with a square hook, such as from a foundation.'],
    types: data.bars.hooked.map(([d, a, b, haak]) => type(`Stek met haak R${d}`, { d, uit: a, in: b, haak })),
  });
  family({
    ...REBAR, id: 'haarspeld', name: ['Haarspeld', 'Hairpin'], parameters: [D_BAR, H, W], nodes: [bar('staaf', [['0', 'h / 2'], ['b', 'h / 2'], ['b', '-h / 2'], ['0', '-h / 2']], 'd', '2.5 * d')],
    text: ['U-vormige wapeningsstaaf.', 'U-shaped reinforcing bar.'],
    types: data.bars.hairpin.map(([d, h, b]) => type(`Haarspeld R${d} ${h}x${b}`, { d, h, b })),
  });
  family({
    ...REBAR, id: 'beugel', name: ['Beugel', 'Stirrup'], parameters: [D_BAR, H, W], note: 'De beugel is gesloten getekend; de haken aan de einden tellen niet mee in het gewicht.',
    nodes: [bar('staaf', [['0', 'h / 2'], ['b / 2', 'h / 2'], ['b / 2', '-h / 2'], ['-b / 2', '-h / 2'], ['-b / 2', 'h / 2'], ['0', 'h / 2']], 'd', '2.5 * d')],
    text: ['Gesloten beugel.', 'Closed stirrup.'],
    types: data.bars.stirrup.map(([d, h, b]) => type(`Beugel R${d} ${h}x${b}`, { d, h, b })),
  });
  // Holes as corners round a circle of the same area.
  const { strip, rail } = data;
  const corners = 12;
  const radius = (strip.hole / 2) * Math.sqrt((2 * Math.PI) / corners / Math.sin((2 * Math.PI) / corners));
  const hole = (y, z) => Array.from({ length: corners }, (_, k) => [Number((y + radius * Math.cos((2 * Math.PI * (k + 0.3)) / corners)).toFixed(3)), Number((z + radius * Math.sin((2 * Math.PI * (k + 0.3)) / corners)).toFixed(3))]);
  const holes = Array.from({ length: 18 }, (_, k) => 40 * (k + 1)).flatMap((z, k) => (k % 2 ? [[0, z]] : [[-30, z], [30, z]])).map(([y, z]) => hole(y, z - 250));
  family({
    id: 'koppelstrip', name: ['Koppelstrip met gaten', 'Perforated strip'], ifc: 'IfcPlate', sources: ['3bm'], parameters: [size('t', 't', 'Dikte', 'Thickness')],
    nodes: [
      node('vorm', 'outline@1', { loops: [[[-strip.b / 2, -strip.L / 2], [strip.b / 2, -strip.L / 2], [strip.b / 2, strip.L / 2], [-strip.b / 2, strip.L / 2]], ...holes] }),
      node('strip', 'prism@1', { profile: 'vorm.profile', x0: 0, length: 't', material: 'steel', ifc: 'IfcPlate' }),
    ],
    text: ['Stalen strip met gaten over een deel van de lengte.', 'Steel strip with holes over part of its length.'],
    types: [type(`Strip ${strip.t}x${strip.b}x${strip.L}`, { t: strip.t })],
  });
  family({
    id: 'ankerrail', name: ['Ankerrail', 'Anchor channel'], ifc: 'IfcDiscreteAccessory', sources: ['3bm'], parameters: [LENGTH()],
    nodes: [node('vorm', 'outline@1', { loops: [rail.outline.map(([y, z]) => [y, -z])] }), node('rail', 'extrude@1', { profile: 'vorm.profile', length: 'L', material: 'steel' })],
    note: 'Alleen de rail; de ankers aan de achterkant staan niet in de bron en tellen niet mee in het gewicht.',
    text: ['Ingestorte stalen rail voor hamerkopbouten.', 'Cast-in steel channel for T-head bolts.'],
    types: [type(`Ankerrail 39,5x23 L ${rail.L}`, { L: rail.L }, { aliases: [rail.mark] })],
  });

  // --- products of suppliers ---
  const HALFEN = 'HALFEN DEMU';
  const product = (manufacturer, article, mark, finish) => ({ manufacturer, article, ...(mark ? { mark } : {}), ...(finish ? { finish } : {}) });
  const FROM = 'De maten komen uit de prefabfamilies van 3BM; controleer ze bij de leverancier.';
  const D2 = size('D2', 'D_2', 'Diameter huls achter', 'Socket diameter behind');
  const kind = (d) => (d === 40 ? '2010' : '4010');
  const values4010 = (r) => ({ d: r.d, M: r.M, D: r.D, D2: r.D2, L1: r.L1, i: r.i, L: r.L, materialHuls: 'steel' });
  family({
    id: 'demu-stekanker-4010', name: ['DEMU stekanker 4010', 'DEMU starter anchor 4010'], ifc: FASTENER, sources: ['3bm'], note: FROM,
    parameters: fixed([BAR, M, D, D2, L1, I, LENGTH(), HULS]), nodes: [socket(taper(), 'd / 2'), bar('staaf', anchorPath, 'd', 0)],
    text: ['Stekanker met geperste huls.', 'Starter anchor with a pressed socket.'],
    types: demu.map((r) => type(`DEMU ${kind(r.d)} M${r.M}x${r.L}`, values4010(r), { aliases: [r.mark], generic: `stekanker/${r.d}`, product: product(HALFEN, `${kind(r.d)} M${r.M}x${r.L}`, r.mark) })),
  });
  family({
    id: 'demu-stekanker-4010-gebogen', name: ['DEMU stekanker 4010 gebogen', 'DEMU bent starter anchor 4010'], ifc: FASTENER, sources: ['3bm'], note: `${FROM} De gebogen M48 ontbreekt: de bron kent haar buigmaat niet.`,
    parameters: fixed([BAR, M, D, D2, L1, I, LENGTH(), REACH, HULS]), nodes: [socket(taper(), 'd / 2'), bar('staaf', bentPath, 'd', '3 * d')],
    text: ['Stekanker met geperste huls en omgebogen staaf.', 'Starter anchor with a pressed socket and a bent bar.'],
    types: bent.map((r) => type(`DEMU 4010 gebogen M${r.M}x${r.L}`, { ...values4010(r), a: r.a }, { aliases: [`${r.mark}g`], generic: `stekanker-gebogen/${r.d}`, product: product(HALFEN, `4010 M${r.M}x${r.L} gebogen`, `${r.mark}g`) })),
  });
  family({
    id: 'demu-boutanker-1988', name: ['DEMU boutanker 1988', 'DEMU bolt anchor 1988'], ifc: FASTENER, sources: ['3bm'],
    note: `${FROM} Bij merk 22R past de hulsdiameter in de bron niet om M16; hier staat die van merk 22. Bij merk 23R is de huls in de bron 45 mm lang, bij merk 23 is dat 55 mm.`,
    parameters: fixed([M, D, D2, ...BOLT.slice(2)]), nodes: [socket(collar(), 'M / 2'), ...boltNodes()],
    text: ['Schroefhuls met kraag en ingeschroefde bout.', 'Threaded socket with a collar and a bolt.'],
    types: demuBolts.map((r) => {
      const rvs = r.mark.endsWith('R');
      return type(`DEMU 1988 M${r.M}x${r.L} ${rvs ? 'RVS' : 'EV'}`, { M: r.M, D: r.D, D2: r.D2, L1: r.L1, i: r.L - r.bolt, sw: r.sw, k: r.k, L: r.L, materialHuls: rvs ? 'stainless' : 'steel' },
        { aliases: [r.mark], status: r.status, generic: `boutanker/${r.M}x${r.L}`, product: product(HALFEN, `1988 M${r.M}x${r.L}`, r.mark, rvs ? 'RVS' : 'EV') });
    }),
  });
  family({
    id: 'demu-hijsanker-6360', name: ['HD-anker 6360', 'HD anchor 6360'], ifc: FASTENER, sources: ['3bm'], note: `${FROM} ${SOLID}`,
    parameters: fixed(shapes.lifting.parameters), formulas: shapes.lifting.formulas, nodes: shapes.lifting.nodes(), text: ['Hijsanker met schroefhuls en voet.', 'Lifting anchor with a socket and a foot.'],
    types: lifting.map((r) => type(`HD-anker ${r.article}`, liftingValues(r), { id: r.article, aliases: [r.mark, r.article], generic: `hijsanker/${r.article}`, product: product(HALFEN, r.article, r.mark) })),
  });
  family({
    id: 'demu-plaatanker-6370', name: ['HD-plaatanker 6370', 'HD plate anchor 6370'], ifc: FASTENER, sources: ['3bm'], note: `${FROM} ${SOLID}`,
    parameters: fixed(shapes.liftingPlate.parameters), nodes: shapes.liftingPlate.nodes(), text: ['Hijsanker met schroefhuls op een plaat.', 'Lifting anchor with a socket on a plate.'],
    types: liftingPlates.map((r) => type(`HD-plaatanker ${r.article}`, plateValues(r), { id: r.article, aliases: [r.mark, r.article], generic: `plaatanker/${r.article}`, product: product(HALFEN, r.article, r.mark) })),
  });
  const LONG = { EV: 'EV', TV: 'TV', RVS: 'RVS 316Ti' };
  const metal = (finish) => (finish === 'RVS' ? 'stainless' : 'steel');
  family({
    id: 'hakron-konnektie-anker-psa', name: ['Hakron Konnektie-anker PSA', 'Hakron connection anchor PSA'], ifc: FASTENER, sources: ['hakron'],
    parameters: fixed(shapes.starter.parameters, ['L']), nodes: shapes.starter.nodes(), note: 'EV is elektrolytisch verzinkt, TV thermisch verzinkt. Andere lengten zijn volgens de catalogus op aanvraag. De huls is recht getekend; de persing achter de draad staat niet met maten in de catalogus.',
    text: ['Stekanker met geperste of opgedraaide huls.', 'Starter anchor with a pressed or screwed socket.'],
    types: psa.flatMap((r) => r.lengths.map((L) => type(`PSA ${r.finish} Ø${r.d}/M${r.M}x${L}`, { d: r.d, M: r.M, D: r.D, L1: r.L1, i: r.i, L, materialHuls: metal(r.finish) }, { generic: `stekanker/${r.d}`, product: product('Hakron', `PSA-${r.finish} Ø${r.d}/M${r.M}x${L}`, null, LONG[r.finish]) }))),
  });
  family({
    id: 'hakron-boutanker', name: ['Hakron boutanker', 'Hakron bolt anchor'], ifc: FASTENER, sources: ['hakron'], note: `EV is elektrolytisch verzinkt, TV thermisch verzinkt. ${data.bolts.note}`,
    parameters: fixed(shapes.bolt.parameters), nodes: shapes.bolt.nodes(), text: ['Schroefhuls met ingeschroefde bout, in lange en korte uitvoering.', 'Threaded socket with a bolt, long and short.'],
    types: boltSizes.flatMap(([r, L, short]) => (short ? ['EV', 'TV'] : ['EV', 'TV', 'RVS']).map((finish) => type(`Boutanker M${r.M}x${L} ${finish}`, { ...boltValues(r, L), materialHuls: metal(finish) }, { generic: `boutanker/${r.M}x${L}`, product: product('Hakron', `Boutanker${short ? ' kort' : ''} M${r.M}x${L}`, null, LONG[finish]) }))),
  });
  family({
    id: 'hakron-boutanker-p', name: ['Hakron boutanker-P', 'Hakron bolt anchor P'], ifc: FASTENER, sources: ['hakron'], note: `EV is elektrolytisch verzinkt, TV thermisch verzinkt. ${data.bolts.note}`,
    parameters: fixed(shapes.boltPlate.parameters), nodes: shapes.boltPlate.nodes(), text: ['Kort boutanker met vierkante plaat.', 'Short bolt anchor with a square plate.'],
    types: plates.flatMap((r) => ['EV', 'TV', 'RVS'].map((finish) => type(`Boutanker-P M${r.M}x${r.L} ${finish}`, { ...boltValues(r, r.L), B: r.B, t: r.t, materialHuls: metal(finish) }, { generic: `boutanker-met-plaat/${r.M}`, product: product('Hakron', `Boutanker-P M${r.M}x${r.L}`, null, LONG[finish]) }))),
  });
  family({
    id: 'hakron-comax-n', name: ['Comax-stekkenbak N', 'Comax starter box N'], ifc: 'IfcElementAssembly', sources: ['hakron'],
    note: `${BOX_NOTE} ${data.comaxN.note} De inbouwdiepte is volgens de catalogus 30 tot 35 mm. Bij Comax 110 met Ø12 meldt de catalogus dat de verankeringslengte niet aan de norm voldoet.`,
    parameters: fixed(shapes.box.parameters), formulas: shapes.box.formulas, nodes: shapes.box.nodes(), text: ['Stekkenbak met standaard blik.', 'Starter box with the standard sheet.'],
    types: comax.map((r) => type(`Comax N ${r.name}`, r.values, { generic: `stekkenbak/${r.key}`, product: product('Hakron', `Comax N ${r.name}`) })),
  });
}

export function build() {
  made.clear();
  generics.clear();
  collect();
  const families = [...made.values()];
  for (const f of families) for (const t of f.types) if (t.generic) refer(t.generic).type.products.push(`${f.path}/types/${t.id}`);
  return families.map((f) => ({ path: f.path, document: document(f) }));
}

function document({ path, id, name, text, ifc, parameters, formulas, nodes, types, sources, note }) {
  const value = ([parameter, v]) => ({ parameter, ...(typeof v === 'number' ? { number: v } : { text: v }) });
  return serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id, version: VERSION, status: 'proof', category: 'connections', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'steel' },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [
          { system: 'IFC 4.3', code: ifc, uri: `${IFC}${ifc}` },
          { system: 'NL-SfB 2005', reason: 'Een verbinding hoort bij het betonelement waarin zij zit.' },
        ],
        'openaec::library::provenance': {
          source: sources.map((s) => SOURCE[s].name).join('; '),
          ...(sources[0] === 'hakron' ? { sourceSha256: data.sources.hakron.sha256 } : {}),
          rights: 'unknown',
          sources: sources.map((s) => SOURCE[s]),
          ...(note ? { note } : {}),
        },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': DRAWN,
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => {
      const links = [...(t.generic ? [{ relation: 'generic', target: refer(t.generic).path }] : []), ...t.products.map((target) => ({ relation: 'product', target }))];
      return {
        path: `${path}/types/${t.id}`,
        attributes: {
          'openaec::label': t.name,
          ...(links.length ? { 'openaec::links': links } : {}),
          'openaec::library::type': { id: t.id, family: path, status: t.status, aliases: t.aliases, values: Object.entries(t.values).map(value) },
          ...(t.product ? { 'openaec::library::product': t.product } : {}),
        },
      };
    })],
  });
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-prefab.mjs')) {
  const families = build();
  for (const { path, document: text } of families) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => path.startsWith(`${BASE}/`),
    families: families.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(`${families.length} families`);
}
