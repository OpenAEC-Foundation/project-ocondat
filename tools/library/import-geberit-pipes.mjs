// Makes the drain and water pipe parts of Geberit: PE, Silent-db20, Pluvia, Mapress and
// Mepla. Sizes and article numbers are in sources/geberit/pipes.json; every shape is our own.
//   node tools/library/import-geberit-pipes.mjs
import { readFileSync } from 'node:fs';
import { DATE, IFC, SFB, documentOf, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { PLAIN, STEEL, ZINC, loft, prism, ring, rounded, sheet } from './shapes.mjs';

const TABLES = JSON.parse(readFileSync(new URL('./sources/geberit/pipes.json', import.meta.url), 'utf8'));
const GEBERIT = { name: 'Geberit, productbibliotheek Leidingsystemen 2015', url: 'https://www.geberit.nl/', consulted: DATE };
const USE = 'De artikelnummers, de diameters en de inbouwmaten';
const BRASS = 'metaal-messing';

// Sizes that are not in the tables of the parts. Outside diameters of pipe thread, per nominal size.
const THREAD = { 10: 16.7, 15: 21, 20: 26.4, 22: 30.2, 25: 33.2, 28: 37.9, 30: 37.9, 32: 41.9, 35: 44.3, 40: 47.8, 45: 53.7, 50: 59.6, 57: 65.7, 60: 69.4, 63: 75.2, 65: 75.2, 70: 81.5, 75: 87.9, 80: 87.9, 90: 100.3, 100: 113 };
const PE_WALL = { 32: 3, 40: 3, 50: 3, 56: 3, 63: 3, 75: 3, 90: 3, 110: 3.4, 125: 3.9, 160: 4.9, 200: 6.2, 250: 8, 315: 9.7 };
const SILENT_WALL = { 56: 3.2, 63: 3.2, 75: 3.6, 90: 5.5, 110: 6, 125: 6, 135: 6, 160: 7 };
const STEEL_WALL = { 12: 1.2, 15: 1.2, 18: 1.2, 22: 1.5, 28: 1.5, 35: 1.5, 42: 1.5, 54: 1.5, 67: 2, 76: 2, 89: 2, 108: 2 };
const COPPER_WALL = { ...STEEL_WALL, 89: 2.5 };
const MEPLA_BORE = { 16: 11.5, 20: 15, 26: 20, 32: 26, 40: 33, 50: 42, 63: 54, 75: 65.8 };

const rowsOf = (key) => { const { columns, rows } = TABLES[key]; return rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]]))); };
/** How deep a pipe goes into a socket, from the table of the couplings. */
const depths = (key) => Object.fromEntries(rowsOf(key).map((r) => [r.d, (r.l - r.z) / 2]));

// Parameters: symbol and names. An angle and the shift of a reducer are no lengths above 0.
const NAMES = {
  d: ['d', 'Diameter', 'Diameter'], d1: ['d_1', 'Tweede diameter', 'Second diameter'], d2: ['d_2', 'Diameter andere kant', 'Diameter at the other end'],
  s: ['s', 'Wanddikte', 'Wall thickness'], s1: ['s_1', 'Wanddikte tweede diameter', 'Wall at the second diameter'], s2: ['s_2', 'Wanddikte andere kant', 'Wall at the other end'],
  di: ['d_i', 'Binnendiameter', 'Inside diameter'], di1: ['d_i1', 'Tweede binnendiameter', 'Second inside diameter'], di2: ['d_i2', 'Binnendiameter andere kant', 'Inside diameter at the other end'],
  l: ['L', 'Lengte', 'Length'], l1: ['L_1', 'Lengte 1', 'Length 1'], l2: ['L_2', 'Lengte 2', 'Length 2'], l3: ['L_3', 'Lengte aftakking', 'Length of the branch'],
  k1: ['k_1', 'Recht stuk 1', 'Straight part 1'], k2: ['k_2', 'Recht stuk 2', 'Straight part 2'],
  z: ['Z', 'Hart tot aanslag', 'Centre to stop'], z1: ['Z_1', 'Hart tot aanslag 1', 'Centre to stop 1'], z2: ['Z_2', 'Hart tot aanslag 2', 'Centre to stop 2'],
  h: ['H', 'Lengte vrije kant', 'Length of the free end'], e: ['E', 'Insteekdiepte', 'Insertion depth'], e1: ['E_1', 'Insteekdiepte 1', 'Insertion depth 1'],
  g: ['G', 'Draaddiameter', 'Thread diameter'], dm: ['D', 'Buitendiameter', 'Outside diameter'], a: ['A', 'Hart tot hart', 'Centre distance'],
  lo: ['L_o', 'Lengte opening', 'Length of the opening'], ball: ['D_k', 'Diameter kogel', 'Ball diameter'], k: ['k', 'Steekcirkel', 'Bolt circle'], m: ['m', 'Diameter boutgat', 'Bolt hole diameter'],
  lb: ['l_b', 'Hart tot wand', 'Centre to wall'], lf: ['l_f', 'Hart tot voorkant', 'Centre to front'], b: ['b', 'Breedte', 'Width'],
};
const parameter = (name) => {
  if (name === 'angle') return { name, symbol: 'α', kind: 'number', unit: 'deg', role: 'fixed', minimum: 1, maximum: 180, names: [{ language: 'nl', text: 'Hoek' }, { language: 'en', text: 'Angle' }] };
  if (name === 'n') return { name, symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', minimum: 1, names: [{ language: 'nl', text: 'Aantal boutgaten' }, { language: 'en', text: 'Number of bolt holes' }] };
  if (name === 'shift') return { ...size('shift', 'v', 'Verschuiving', 'Offset'), minimum: 0 };
  return size(name, ...NAMES[name]);
};

// Every piece turns round its own axis: `lean` is the way it points, 0 along x and 90 up.
const piece = (id, lean, corners, material, { swing, sides, dx = 0, dy = 0, dz = 0 } = {}) => node(id, 'turn', { section: corners, lean, ...(swing === undefined ? {} : { swing }), ...(sides ? { sides } : {}), dx, dy, dz }, { material });
const pipe = (id, lean, from, to, d, di, material, place) => piece(id, lean, [[from, `(${di}) / 2`], [to, `(${di}) / 2`], [to, `(${d}) / 2`], [from, `(${d}) / 2`]], material, place);
const elbow = (id, a, b, angle, d, di, r, material) => node(id, 'bar', { path: [[`-(${a})`, 0], [0, 0], [`(${b}) * cos(${angle})`, `(${b}) * sin(${angle})`]], d, di, r, y: 0, count: 1, step: 0 }, { material });
/** The largest bend that fits between two straight ends. */
const widest = (a, b, angle) => `0.98 * min(${a}, ${b}) / tan((${angle}) / 2)`;
const tee = (id, x0, x1, d, di, db, dbi, angle, length, material, place = {}) => node(id, 'tee', { x0, x1, d, di, db, dbi, angle, length, ...place }, { material });
/** An outside thread from `from` to its end, on a bore: ridges, not a helix. */
const male = (id, lean, from, to, g, bore, material, place) => piece(id, lean, [[from, `(${bore}) / 2`], [to, `(${bore}) / 2`], [to, `0.45 * ${g}`], ...Array.from({ length: 6 }, (_, i) => 5 - i).flatMap((i) => [[0.8, 0.5], [0.45, 0.5], [0.2, 0.455]].map(([t, r]) => [`${from} + ${((i + t) / 6).toFixed(4)} * (${to} - (${from}))`, `${r} * ${g}`])), [from, `0.455 * ${g}`]], material, place);
/** A boss with an inside thread that is open at its end; `deep` is how far the thread goes in. */
const female = (id, lean, from, to, g, bore, thread, material, place, deep = `min(${thread}, 0.9 * (${to} - (${from})))`) => piece(id, lean, [
  [from, `(${bore}) / 2`], [`${to} - (${deep})`, `(${bore}) / 2`],
  ...Array.from({ length: 5 }, (_, i) => i).flatMap((i) => [[0.15, 0.455], [0.45, 0.5], [0.7, 0.5]].map(([t, r]) => [`${to} - (${deep}) * ${(1 - (i + t) / 5).toFixed(4)}`, `${r} * ${g}`])),
  [to, `0.51 * ${g}`], [to, `0.56 * ${g} + 1.5`], [`${to} - 1`, `0.56 * ${g} + 2.500`], [from, `0.56 * ${g} + 2.500`],
], material, place);
const nut = (id, lean, from, to, g, bore, material, place = {}) => piece(id, lean, [[from, `(${bore}) / 2`], [to, `(${bore}) / 2`], [to, `0.6 * (${g}) + 1.500`], [`${to} - 1`, `0.64 * (${g}) + 2.500`], [`${from} + 1`, `0.64 * (${g}) + 2.500`], [from, `0.6 * (${g}) + 1.500`]], material, { ...place, sides: 6 });

// The press systems: how a leg of a fitting ends in what takes the pipe.
const mapress = (material, mark) => ({
  material, mark, walls: ['s', 's1', 's2'],
  bore: (d, s) => `${d} - 2 * ${s}`,
  /** How far the body goes on a leg that has its stop at z. */
  body: (z, s) => `${z} - 2 * ${s}`,
  end: (n, lean, z, l, d, s, { ro = `${d} / 2`, place } = {}) => {
    const [rise, wide] = [`(1.8 + 0.02 * ${d})`, `(6 + 0.05 * ${d})`];
    const r = (more = '') => `${d} / 2${more}`;
    return [
      piece(`mof-${n}`, lean, [[`${z} - 2 * ${s}`, `${ro} - ${s}`], [z, r(` - ${s}`)], [z, r()], [l, r()], [l, r(` + ${s} + 0.3 * ${rise}`)], [`${l} - 0.2 * ${wide}`, r(` + ${s} + ${rise}`)], [`${l} - 0.7 * ${wide}`, r(` + ${s} + ${rise}`)], [`${l} - ${wide}`, r(` + ${s}`)], [z, r(` + ${s}`)], [`${z} - 2 * ${s}`, ro]], material, place),
      mark ? piece(`markering-${n}`, lean, [[`${l} - 0.62 * ${wide}`, r(` + ${s} + 0.8 * ${rise}`)], [`${l} - 0.28 * ${wide}`, r(` + ${s} + 0.8 * ${rise}`)], [`${l} - 0.28 * ${wide}`, r(` + ${s} + ${rise} + 0.250`)], [`${l} - 0.62 * ${wide}`, r(` + ${s} + ${rise} + 0.250`)]], PLAIN, place) : [],
    ].flat();
  },
});
const mepla = {
  material: BRASS, walls: ['di', 'di1', 'di2'],
  bore: (d, di) => `0.72 * ${di}`,
  body: (z) => `${z} - 4`,
  // The pipe goes over a nipple with two rubber rings, up to a collar.
  end: (n, lean, z, l, d, di, { ro = `${d} / 2`, place } = {}) => [
    piece(`nippel-${n}`, lean, [[`${z} - 4`, `0.36 * ${di}`], [l, `0.36 * ${di}`], [l, `${di} / 2 - 1`], [`${l} - 2`, `${di} / 2 - 0.100`], [z, `${di} / 2 - 0.100`], [z, `${d} / 2 + 1.500`], [`${z} - 3`, `${d} / 2 + 1.500`], [`${z} - 3`, ro], [`${z} - 4`, ro]], BRASS, place),
    ...[0.4, 0.68].map((t, i) => piece(`o-ring-${n}${i + 1}`, lean, [[-1.2, -0.6], [1.2, -0.6], [1.2, -0.1], [0.6, 0.35], [-0.6, 0.35], [-1.2, -0.1]].map(([x, r]) => [`${z} + ${t} * (${l} - (${z})) + ${x}`, `${di} / 2 + ${r}`]), PLAIN, place)),
  ],
};

const PAINT = { pe: [0.11, 0.11, 0.115, 0.5], silent: [0.17, 0.185, 0.21, 0.45], cap: [0.03, 0.03, 0.035, 0.6], seal: [0.02, 0.02, 0.02, 0.25], red: [0.78, 0.07, 0.07, 0.5], blue: [0.05, 0.25, 0.66, 0.5], yellow: [0.95, 0.76, 0.04, 0.5], zinc: [0.4, 0.42, 0.44, 0.75], steel: [0.52, 0.53, 0.55, 0.85], copper: [0.8, 0.44, 0.27, 0.8], brass: [0.62, 0.47, 0.21, 0.75], white: [0.94, 0.94, 0.93, 0.6], block: [0.86, 0.87, 0.85, 0.15] };
const DRAIN = ['52-afvoer', '52.1'];
const WATER = ['53-water', '53.1'];
const GAS = ['54-gas', '54.1'];

const NOTE = {
  drain: 'De maten komen uit de tabellen in de bibliotheek van Geberit. De vorm is zelf getekend.',
  pe: 'De wanddikte is die van de PE-buis in die bibliotheek; bij Ø200 is 6,2 mm aangenomen.',
  silent: 'De wanddikte is een aanname.',
  mapress: 'De ril van de mof is naar verhouding getekend.',
  steelwall: 'Voor roestvast staal is de wanddikte van de stalen buis gebruikt.',
  mepla: 'De nippel en de rubberringen zijn naar verhouding getekend.',
  thread: 'De schroefdraad is getekend als ringen.',
};

/** Adds what the tables leave out: walls or bores of every diameter, thread and depth. */
const filled = (r, { wall, names = [], depth = {}, used }) => {
  const all = { ...r };
  ['d', 'd1', 'd2'].forEach((d, i) => { if (r[d] !== undefined && names[i]) all[names[i]] = wall[r[d]]; });
  if (r.dn !== undefined) all.g = THREAD[r.dn];
  if (used.includes('e') && all.e === undefined) all.e = depth[r.d];
  if (used.includes('e1')) all.e1 = depth[r.d1];
  return Object.fromEntries(used.map((k) => { if (typeof all[k] !== 'number') throw new Error(`No ${k} for ${JSON.stringify(r)}`); return [k, all[k]]; }));
};
/** The parameters that the formulas of the nodes use. */
const usedIn = (nodes) => {
  const text = nodes.flatMap((n) => n.inputs.flatMap((i) => (i.loops ? i.loops.flat().flatMap(({ x, y }) => [x, y]) : [i.expression ?? '']))).join(' ; ');
  return [...new Set(['d', 'd1', 'd2', 'angle', 'n', 'shift', ...Object.keys(NAMES)])].filter((k) => new RegExp(`\\b${k}\\b`).test(text));
};

/** A name in the middle of a line; the T of a T-stuk stays a capital. */
const low = (t) => (/^[A-Z]-/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
const PICK = (rows) => rows[Math.floor(rows.length / 2)];
const DN = { 10: '3/8"', 15: '1/2"', 20: '3/4"', 22: '7/8"', 25: '1"', 28: '1 1/8"', 30: '1 1/8"', 32: '1 1/4"', 35: '1 3/8"', 40: '1 1/2"', 45: '1 3/4"', 50: '2"', 57: '2 1/4"', 60: '2 3/8"', 63: '2 1/2"', 65: '2 1/2"', 70: '2 3/4"', 75: '3"', 80: '3"', 90: '3 1/2"', 100: '4"' };
const label = (r) => {
  const sizes = [r.d ?? r.di, ...(r.d1 && r.d1 !== r.d || r.d2 && r.d1 ? [r.d1] : []), ...(r.d2 && !(r.d1 && r.d2 === r.d) ? [r.d2] : [])].join('/');
  return `Ø${sizes}${r.dn ? ` x ${DN[r.dn] ?? `DN${r.dn}`}` : ''}${r.angle ? ` ${r.angle}°` : ''}`;
};
/** One family of a system: its table, its nodes and what the names add to the sizes. */
const maker = (system) => (key, id, [nl, en], [textNl, textEn], nodes, { ifc = 'IfcPipeFitting', extra = [], more = () => ({}), tail = () => ['', ''], notes = [], colours = {}, rows = rowsOf(key), parameters = [], aliases = [], lod = 300 } = {}) => {
  const flat = [nodes].flat(9);
  const own = parameters.map((p) => p.name);
  const used = [...usedIn(flat).filter((k) => !own.includes(k)), ...extra];
  const seen = new Map();
  const types = rows.map((r) => {
    const values = filled({ ...r, ...more(r) }, { ...system, used });
    const [a, b] = tail(r);
    const base = [`${system.short[0]} ${low(nl)} ${label(r)}${a}`, `${system.short[1]} ${low(en)} ${label(r)}${b}`];
    const key = r.art || base[0].replaceAll('/', '-');
    const n = (seen.get(base[0]) ?? 0) + 1;
    seen.set(base[0], n);
    // Two sizes with one name differ in length; the article number keeps them apart.
    const names = base.map((t) => (r.art ? `${t}, ${r.art}` : n > 1 ? `${t} (${n})` : t));
    return type(names[0], names[1], values, [...(r.art ? [r.art] : []), label(r), ...aliases, ...system.aliases].filter((v, i, all) => all.indexOf(v) === i), `${key}${r.art || n === 1 ? '' : `-${n}`}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  });
  const drawn = new Set(flat.map((n) => n.id));
  const paint = Object.fromEntries([...drawn].filter((k) => !/-(vorm|plaats)$/.test(k)).map((k) => { const name = k.replace(/-\d+$/, ''); return [name, { ...system.colours, ...colours }[name] ?? system.colour]; }));
  return {
    id: `geberit-${id}`, name: [`${system.name[0]} ${low(nl)}`, `${system.name[1]} ${low(en)}`], text: [textNl, textEn], folder: system.place[0], category: 'plumbing', lod, material: system.material,
    preview: types[rows.indexOf(PICK(rows))].id, classification: [IFC(ifc), SFB(system.place[1])], parameters: [...used.map(parameter), ...parameters], nodes: flat, types,
    note: [NOTE.drain, ...system.notes, ...notes].join(' '), colours: paint, sources: [{ ...GEBERIT, use: USE }],
  };
};
const LONG = free('l', 'L', 'Lengte', 'Length', 500, 10);
const straight = (make, system, id, diameters, names, texts) => make(null, id, names, texts, pipe('buis', 0, 0, 'l', 'd', system.names[0] === 's' ? 'd - 2 * s' : 'di', system.pipe ?? system.material), { ifc: 'IfcPipeSegment', rows: diameters.map((d) => ({ d, art: '' })), parameters: [LONG], colours: { buis: system.tube ?? system.colour } });
const PIPE = ['Buis', 'Pipe'];

// PE and Silent-db20: smooth black pipe that is welded, so the ends of a fitting are plain.
const PE = { name: ['Geberit PE', 'Geberit PE'], short: ['PE', 'PE'], aliases: ['PE', 'HDPE', 'riolering'], place: DRAIN, material: PLAIN, wall: PE_WALL, names: ['s', 's1', 's2'], colour: PAINT.pe, colours: { deksel: PAINT.cap, afdichting: PAINT.seal, contact: PAINT.brass, moer: PAINT.zinc }, notes: [NOTE.pe] };
const SILENT = { ...PE, name: ['Geberit Silent-db20', 'Geberit Silent-db20'], short: ['Silent-db20', 'Silent-db20'], aliases: ['Silent', 'dB20', 'geluidsarm'], wall: SILENT_WALL, colour: PAINT.silent, notes: [NOTE.silent] };
const pe = maker(PE);
const silent = maker(SILENT);
const BORE = 'd - 2 * s';
const teeNodes = (branch) => tee('t-stuk', '-l1', 'l2', 'd', BORE, branch, branch === 'd' ? BORE : 'd2 - 2 * s2', 'angle', 'l3', PLAIN, { lean: 90 });
const reducer = loft('verloopstuk', [[0, 'd', 0], ['l1', 'd', 0], ['l - l2', 'd2', 'shift'], ['l', 'd2', 'shift'], ['l', 'd2 - 2 * s2', 'shift'], ['l - l2', 'd2 - 2 * s2', 'shift'], ['l1', BORE, 0], [0, BORE, 0]].map(([z, d, x]) => ring(z, `(${d}) / 2`, `-(${d}) / 2`, d, 2, 2, x)), PLAIN, 'ring');
const offset = (r) => ({ shift: r.eccentric ? (r.d - r.d2) / 2 : 0 });
const eccentric = (r) => (r.eccentric ? [' excentrisch', ' eccentric'] : [' concentrisch', ' concentric']);
/** The points of a tangent polygon round a bend: a bend welded from straight pieces. */
const gores = (n) => { const R = '((l1 - k1) / tan(angle / 2))'; return [['-l1', 0], ...Array.from({ length: n }, (_, i) => ((i + 0.5) / n).toFixed(6)).map((t) => [`k1 - l1 + ${R} / cos(angle / ${2 * n}) * sin(${t} * angle)`, `${R} - ${R} / cos(angle / ${2 * n}) * cos(${t} * angle)`]), ['l1 * cos(angle)', 'l1 * sin(angle)']]; };
const access = (branch, cap) => [
  tee('ontstoppingsstuk', '-l1', 'l3', 'd', BORE, branch, `${branch} - 2 * s`, 'angle', 'a - 20', PLAIN, { lean: 90 }),
  piece('deksel', '90 + angle', [['a - 24', `${branch} / 2`], ['a - 5', `${branch} / 2`], ['a - 5', 0], ['a', 0], ['a', `${cap} / 2 - 3`], ['a - 3', `${cap} / 2`], ['a - 24', `${cap} / 2`]], PLAIN),
];
const ballOf = (n) => {
  const [X, Xi] = ['sqrt((ball / 2)^2 - (d / 2)^2)', 'sqrt((ball / 2 - s)^2 - (d / 2 - s)^2)'].map((t) => t.replace(/\(([^()]*(?:\([^()]*\))?[^()]*)\)\^2/g, '($1) * ($1)'));
  const arc = (reach, r) => Array.from({ length: 17 }, (_, i) => Math.sin(((i / 8 - 1) * Math.PI) / 2).toFixed(6)).map((t) => [`${t} * ${reach}`, `sqrt((${r}) * (${r}) - (${t} * ${reach}) * (${t} * ${reach}))`]);
  return [piece('kogel', 90, [...arc(Xi, 'ball / 2 - s'), ...arc(X, 'ball / 2').reverse()], PLAIN), pipe('buis-1', 90, `${X} - s`, 'l1', 'd', BORE, PLAIN), pipe('buis-2', -90, `${X} - s`, 'l3', 'd', BORE, PLAIN),
    ...Array.from({ length: n }, (_, i) => pipe(`aftakking-${i + 1}`, 0, 'sqrt(ball * ball - d2 * d2) / 2 - s2', 'l2', 'd2', 'd2 - 2 * s2', PLAIN, { swing: `${i} * angle` }))];
};
const PE_SIZES = Object.keys(PE_WALL).map(Number);
const DRAINS = [
  straight(pe, PE, 'pe-buis', PE_SIZES, PIPE, ['Zwarte kunststof afvoerbuis die aan elkaar gelast wordt.', 'Black plastic drain pipe that is welded together.']),
  pe('pe-bend', 'pe-bocht', ['Bocht', 'Bend'], ['Bocht in een PE-afvoerleiding.', 'Bend in a PE drain pipe.'], elbow('bocht', 'l1', 'l1', 'angle', 'd', BORE, '0.999 * (l1 - k1) / tan(angle / 2)', PLAIN), { }),
  pe('pe-bend-long', 'pe-bocht-lang', ['Bocht met lang been', 'Bend with a long leg'], ['Bocht van 90 graden waarvan één kant lang is, zodat die op maat gezaagd kan worden.', 'Bend of 90 degrees with one long side, that can be cut to size.'], elbow('bocht', 'l1', 'l2', '90', 'd', BORE, '0.999 * min(l1 - k1, l2)', PLAIN)),
  pe('pe-bend-segments', 'pe-segmentbocht', ['Segmentbocht', 'Segmented bend'], ['Bocht voor grote diameters, gelast uit rechte stukken.', 'Bend for large diameters, welded from straight pieces.'], node('bocht', 'bar', { path: gores(3), d: 'd', di: BORE, r: 0, y: 0, count: 1, step: 0 }, { material: PLAIN }), { notes: ['Het aantal segmenten is een aanname.'] }),
  pe('pe-bend-reducer', 'pe-bocht-verloop', ['Bocht 90° met verloop', 'Reducing bend 90°'], ['Bocht waarvan de twee kanten een andere diameter hebben.', 'Bend with a different diameter at each end.'], node('bocht', 'horn', { path: [['-l1', 0], [0, 0], [0, 'l1']], d: 'd', di: BORE, dEnd: 'd2', diEnd: 'd2 - 2 * s2', r: '0.98 * l1' }, { material: PLAIN, ifc: 'IfcPipeFitting' })),
  pe('pe-tee', 'pe-t-stuk', ['T-stuk', 'Tee'], ['Aftakking met dezelfde diameter als de leiding.', 'Branch with the same diameter as the pipe.'], teeNodes('d')),
  pe('pe-tee-reduced', 'pe-t-stuk-verloop', ['T-stuk verloop', 'Reducing tee'], ['Aftakking met een kleinere diameter dan de leiding.', 'Branch with a smaller diameter than the pipe.'], teeNodes('d2')),
  pe('pe-reducer', 'pe-verloopstuk', ['Verloopstuk', 'Reducer'], ['Overgang naar een kleinere diameter, in het midden of langs één kant.', 'Change to a smaller diameter, in the middle or along one side.'], reducer, { more: offset, tail: eccentric }),
  pe(null, 'pe-broekstuk', ['Broekstuk', 'Breeches piece'], ['Eén leiding die zich in twee leidingen van dezelfde maat splitst.', 'One pipe that splits into two pipes of the same size.'], [pipe('buis', -90, 0, 'l1', 'd', BORE, PLAIN), ...[60, 120].map((v, i) => pipe(`aftakking-${i + 1}`, v, 0, 'l2', 'd2', 'd2 - 2 * s2', PLAIN))], { rows: rowsOf('pe-breeches'), notes: ['De hoek van 30 graden komt uit het bestand; waar de buizen samenkomen, is het verloop niet getekend.'] }),
  ...[2, 3, 4].map((n) => pe(`pe-ball-${n}`, `pe-kogel-t-stuk-${n}`, [`Kogel-T-stuk met ${n} aftakkingen`, `Ball tee with ${n} branches`], ['Bol waar meerdere aftakkingen op dezelfde hoogte in de standleiding komen.', 'Ball where several branches enter the stack at the same height.'], ballOf(n), { notes: ['De openingen in de kogel achter de aftakkingen zijn niet getekend.'], tail: (r) => [` D${r.ball}`, ` D${r.ball}`] })),
  pe('pe-access', 'pe-ontstoppingsstuk', ['Ontstoppingsstuk', 'Access pipe'], ['Leidingstuk met een schroefdeksel om de leiding schoon te maken.', 'Piece of pipe with a screw cap to clean the pipe.'], access('d2', '1.27 * d2'), { notes: ['De maat van het deksel is een aanname.'] }),
  pe('pe-access-oval', 'pe-ontstoppingsstuk-ovaal', ['Ontstoppingsstuk met ovale opening', 'Access pipe with an oval opening'], ['Leidingstuk met een groot ovaal deksel, voor de standleiding of grondleiding.', 'Piece of pipe with a large oval cover, for a stack or an underground drain.'], [pipe('buis', 90, '-l / 2', 'l / 2', 'd', BORE, PLAIN), prism('hals', [rounded('0.8 * d', 'lo - 20', '0.39 * d'), rounded('0.8 * d - 8', 'lo - 28', '0.39 * d - 4.000')], '0.3 * d', 'a - 14 - 0.3 * d', PLAIN), prism('deksel', [rounded('0.88 * d', 'lo', '0.43 * d')], 'a - 14', 14, PLAIN)], { notes: ['De vorm van het deksel is een aanname; de opening in de buis is niet getekend.'] }),
  pe('pe-electro', 'pe-electrolasmof', ['Electrolasmof', 'Electrofusion coupling'], ['Mof met een ingebouwde draad die de buizen met stroom aan elkaar last.', 'Coupling with a built-in wire that welds the pipes with electric current.'], [pipe('mof', 0, -30, 30, 'dm', 'd', PLAIN), ...[-18, 18].flatMap((x, i) => [piece(`hals-${i + 1}`, 90, [['0.5 * dm - 1', 0], ['0.5 * dm - 1', 5], ['0.5 * dm + 9', 5], ['0.5 * dm + 9', 0]], PLAIN, { dx: x }), piece(`contact-${i + 1}`, 90, [['0.5 * dm + 9', 0], ['0.5 * dm + 9', 2], ['0.5 * dm + 13', 2], ['0.5 * dm + 13', 0]], BRASS, { dx: x })])], { notes: ['De lengte van 60 mm komt uit het bestand; de aansluitpunten zijn een aanname.'] }),
  pe('pe-thermo', 'pe-thermolasmof', ['Thermolasmof', 'Thermal welding coupling'], ['Lange lasmof voor grote diameters.', 'Long welding coupling for large diameters.'], pipe('mof', 0, -75, 75, 'dm', 'd', PLAIN), { notes: ['De lengte van 150 mm komt uit het bestand.'] }),
  pe('pe-expansion', 'pe-expansiemof', ['Expansiemof', 'Expansion socket'], ['Lange mof waarin de leiding kan schuiven als die uitzet of krimpt.', 'Long socket in which the pipe can slide when it expands or shrinks.'], [piece('expansiemof', 90, [[0, 'd / 2 - s'], ['l1', 'd / 2 - s'], ['l1 + 0.1 * (l - l1)', 'd / 2'], ['l', 'd / 2 + 1'], ['l', 'dm / 2'], ['l - 0.27 * l', 'dm / 2'], ['l - 0.27 * l - 4', 'd / 2 + s + 1'], ['l1 + 0.1 * (l - l1)', 'd / 2 + s + 1'], ['l1', 'd / 2'], [0, 'd / 2']], PLAIN), pipe('afdichting', 90, 'l - 8', 'l + 1', 'd + 6', 'd', PLAIN)]),
  pe('pe-socket', 'pe-steekmof', ['Steekmof', 'Push-fit socket'], ['Mof met een rubberring, om een buis in te steken zonder lassen.', 'Socket with a rubber ring, to push in a pipe without welding.'], [piece('steekmof', 90, [[0, 'd / 2 - s'], ['l1', 'd / 2 - s'], ['l1', 'd / 2'], ['l', 'd / 2 + 1'], ['l', 'dm / 2 - 1'], ['l - 2', 'dm / 2'], ['l - 0.35 * (l - l1)', 'dm / 2'], ['l - 0.45 * (l - l1)', '0.4 * dm + 0.1 * d + 0.500'], ['l1 + 2', '0.4 * dm + 0.1 * d + 0.500'], ['l1 - 3', 'd / 2'], [0, 'd / 2']], PLAIN), pipe('afdichting', 90, 'l - 6', 'l + 1', 'd + 5', 'd', PLAIN)]),
  pe('pe-plug', 'pe-steekmof-deksel', ['Deksel voor steekmof', 'Cap for push-fit socket'], ['Deksel om een steekmof tijdelijk of blijvend af te sluiten.', 'Cap to close a push-fit socket for a while or for good.'], piece('deksel', 90, [[0, 'd / 2 - s'], ['l - 3', 'd / 2 - s'], ['l - 3', 0], ['l', 0], ['l', 'dm / 2 - 2'], ['l - 2', 'dm / 2'], ['l - l1 - 5', 'dm / 2'], ['l - l1 - 5', 'dm / 2 - 3'], ['l - l1', 'dm / 2 - 3'], ['l - l1', 'd / 2'], [0, 'd / 2']], PLAIN)),
  pe('pe-cap', 'pe-eindlaskap', ['Eindlaskap', 'End cap for welding'], ['Kap die op het einde van een leiding gelast wordt.', 'Cap that is welded onto the end of a pipe.'], piece('laskap', 90, [[0, 'd / 2 - s'], [25, 'd / 2 - s'], ['25 + 0.1 * d', '0.4 * d - s'], ['25 + 0.1 * d', 0], ['25 + 0.1 * d + s', 0], ['25 + 0.1 * d + s', '0.4 * d'], [25, 'd / 2'], [0, 'd / 2']], PLAIN), { notes: ['De lengte is een aanname.'] }),
  straight(silent, SILENT, 'silent-buis', Object.keys(SILENT_WALL).map(Number).filter((d) => d !== 125), PIPE, ['Zware kunststof afvoerbuis die geluid dempt.', 'Heavy plastic drain pipe that dampens sound.']),
  silent('silent-bend', 'silent-bocht', ['Bocht met lang been', 'Bend with a long leg'], ['Geluidsarme bocht van 15, 30 of 45 graden.', 'Sound-dampening bend of 15, 30 or 45 degrees.'], elbow('bocht', 'l1', 'l2', 'angle', 'd', BORE, '0.999 * min(l1 - k1, l2 - k2) / tan(angle / 2)', PLAIN)),
  silent('silent-bend-90', 'silent-bocht-90', ['Bocht 90°', 'Bend 90°'], ['Geluidsarme bocht van 90 graden met een ruime straal.', 'Sound-dampening bend of 90 degrees with a wide radius.'], elbow('bocht', 'l', 'l', '90', 'd', BORE, '0.999 * (l - k1)', PLAIN)),
  silent('silent-bend-90-short', 'silent-bocht-90-kort', ['Korte bocht 90°', 'Short bend 90°'], ['Geluidsarme bocht van 90 graden voor een krappe plek.', 'Sound-dampening bend of 90 degrees for a tight place.'], elbow('bocht', 'l', 'l', '90', 'd', BORE, '0.9 * l', PLAIN), { notes: ['De straal is een aanname.'] }),
  silent('silent-tee', 'silent-t-stuk', ['T-stuk', 'Tee'], ['Geluidsarme aftakking met dezelfde diameter als de leiding.', 'Sound-dampening branch with the same diameter as the pipe.'], teeNodes('d')),
  silent('silent-tee-reduced', 'silent-t-stuk-verloop', ['T-stuk verloop', 'Reducing tee'], ['Geluidsarme aftakking met een kleinere diameter dan de leiding.', 'Sound-dampening branch with a smaller diameter than the pipe.'], teeNodes('d2')),
  silent('silent-tee-parallel', 'silent-t-stuk-parallel', ['T-stuk parallel', 'Parallel tee'], ['Aftakking die evenwijdig aan de standleiding verder loopt.', 'Branch that runs on parallel to the stack.'], [
    tee('t-stuk', '-(l1 + l3 - 25 - a)', 'l2 - (l3 - 25 - a)', 'd', BORE, 'd2', 'd2 - 2 * s2', '45', '(d + 0.7072 * d2) / 1.4142 + 2', PLAIN, { lean: 90, dz: 'l3 - 25 - a' }),
    node('bocht', 'bar', { path: [['-0.70711 * ((d + 0.7072 * d2) / 1.4142 + 2)', 'l3 - 25 - a + 0.70711 * ((d + 0.7072 * d2) / 1.4142 + 2)'], ['-a', 'l3 - 25'], ['-a', 'l3']], d: 'd2', di: 'd2 - 2 * s2', r: 50, y: 0, count: 1, step: 0 }, { material: PLAIN }),
  ], { notes: ['De plaats van de schuine aftakking en de bocht zijn een aanname.'] }),
  silent('silent-reducer', 'silent-verloopstuk', ['Verloopstuk', 'Reducer'], ['Overgang naar een kleinere diameter, in het midden of langs één kant.', 'Change to a smaller diameter, in the middle or along one side.'], reducer, { more: offset, tail: eccentric }),
  silent('silent-access', 'silent-ontstoppingsstuk', ['Ontstoppingsstuk', 'Access pipe'], ['Leidingstuk met een schroefdeksel om de leiding schoon te maken.', 'Piece of pipe with a screw cap to clean the pipe.'], access('min(d, dm - 35)', 'dm'), { notes: ['De diameter van de opening is een aanname.'] }),
  silent('silent-expansion', 'silent-expansiemof', ['Korte expansiemof', 'Short expansion socket'], ['Mof waarin de leiding kan schuiven als die uitzet of krimpt.', 'Socket in which the pipe can slide when it expands or shrinks.'], [piece('expansiemof', 90, [[0, 'd / 2'], ['l', 'd / 2 + 1'], ['l', 'dm / 2'], ['l - e', 'dm / 2'], ['l - e', 'd1 / 2'], [0, 'd1 / 2']], PLAIN), pipe('afdichting', 90, 'l - 8', 'l + 1', 'd + 6', 'd', PLAIN)]),
];

const COLLAR = { ...PE, name: ['Geberit', 'Geberit'], short: ['Geberit', 'Geberit'], aliases: ['brandwerend', 'doorvoer'], material: ZINC, wall: {}, names: [], colour: PAINT.zinc, colours: { vulling: PAINT.red }, notes: [] };
const collar = maker(COLLAR)('collar', 'brandmanchet', ['Brandmanchet', 'Fire collar'], ['Kraag om een kunststof buis die bij brand dicht drukt, zodat het vuur niet door de wand of vloer gaat.', 'Collar round a plastic pipe that presses it shut in a fire, so that the fire does not pass the wall or floor.'], [
  piece('manchet', 90, [[0, 'dm / 2 - 2'], ['l1 - 2', 'dm / 2 - 2'], ['l1 - 2', 'di / 2 + 1'], ['l1', 'di / 2 + 1'], ['l1', 'dm / 2'], [0, 'dm / 2']], ZINC), pipe('vulling', 90, 0, 'l1 - 2', 'dm - 4', 'di', PLAIN), pipe('kraag', 90, 'l1', 'l', 'di + 4', 'di', ZINC),
], { notes: ['De verdeling tussen huis, vulling en kraag is een aanname. Kijk voor de brandwerendheid in de verklaring van de fabrikant.'] });
const outlet = (id, nl, en, types, nodes, note) => ({
  id, name: [nl, en], folder: DRAIN[0], category: 'plumbing', lod: 300, material: PLAIN, classification: [IFC('IfcWasteTerminal'), SFB(DRAIN[1])], nodes: nodes.flat(9), types, note, sources: [{ ...GEBERIT, use: USE }],
});
const grate = [piece('kap', 90, [[42, 0], [42, 95], [36, 105], [36, 60], [38, 0]], PLAIN), ...Array.from({ length: 12 }, (_, i) => piece(`rib-${i + 1}`, 90, [[6, 0], [6, 3], [37, 3], [37, 0]], PLAIN, { dx: `${(95 * Math.cos((i * Math.PI) / 6)).toFixed(3)}`, dy: `${(95 * Math.sin((i * Math.PI) / 6)).toFixed(3)}` })), piece('klemring', 90, [[0, 85], [6, 85], [6, 125], [3, 130], [0, 130]], PLAIN), ...Array.from({ length: 6 }, (_, i) => piece(`bout-${i + 1}`, 90, [[6, 0], [6, 7], [11, 7], [11, 0]], ZINC, { sides: 6, dx: `${(115 * Math.cos(((i + 0.5) * Math.PI) / 3)).toFixed(3)}`, dy: `${(115 * Math.sin(((i + 0.5) * Math.PI) / 3)).toFixed(3)}` }))];
const FALL = free('l', 'L', 'Lengte uitloop onder het dak', 'Length of the outlet below the roof', 200, 90);
const square = (id, half, y0, t, material) => node(id, 'box', { x0: `-(${half})`, x1: half, y0: `-(${half})`, y1: half, z0: y0, z1: `${y0} + ${t}` }, { material });
const ROOF_PAINT = { kap: PAINT.cap, rib: PAINT.cap, klemring: PAINT.zinc, bout: PAINT.zinc, plakplaat: PAINT.steel, isolatieblok: PAINT.block, uitloop: PAINT.pe, pot: PAINT.pe };
const ROOF_NOTE = 'De maten van de plaat, het isolatieblok en de uitloop komen uit de bibliotheek van Geberit. De vorm van de kap, de klemring en de pot is een aanname.';
const roof = (id, name, text, parameters, nodes, rows) => ({
  ...outlet(id, ...name, rows.map(([nl, en, values, art]) => type(`${nl}, ${art}`, `${en}, ${art}`, values, [art, 'Pluvia', 'hemelwater', 'hwa'], art.replaceAll('.', '-'))), nodes, ROOF_NOTE), text, parameters, preview: rows[0][3].replaceAll('.', '-'), colours: Object.fromEntries(Object.entries(ROOF_PAINT).filter(([part]) => nodes.some((n) => n.id.replace(/-\d+$/, '') === part))),
});
const ROOF = [
  roof('geberit-pluvia-trechter', ['Geberit Pluvia dakafvoer', 'Geberit Pluvia roof outlet'], ['Dakafvoer voor een volledig gevulde regenwaterleiding, met een plakplaat voor bitumen of folie.', 'Roof outlet for a rainwater pipe that runs full, with a flashing plate for bitumen or membrane.'],
    [parameter('d'), parameter('s'), size('b', 'b', 'Breedte plakplaat', 'Width of the flashing plate'), size('bi', 'b_i', 'Breedte isolatieblok', 'Width of the insulation block'), size('hi', 'h_i', 'Hoogte isolatieblok', 'Height of the insulation block'), FALL],
    [square('plakplaat', 'b / 2', -2, 2, STEEL), square('isolatieblok', 'bi / 2', '-2 - hi', 'hi', PLAIN), pipe('uitloop', -90, '2 + hi', 'l', 'd', BORE, PLAIN), grate].flat(),
    [['Pluvia serie 7 bitumen', 'Pluvia series 7 bitumen', 56, 520, 295, 70, '359.571.00.1'], ['Pluvia serie 7 folie met klemring', 'Pluvia series 7 membrane with clamping ring', 56, 300, 295, 70, '359.003.00.1'], ['Pluvia serie 8 bitumen', 'Pluvia series 8 bitumen', 56, 520, 295, 70, '359.354.00.1'], ['Pluvia serie 8 folie met klemring', 'Pluvia series 8 membrane with clamping ring', 56, 520, 300, 70, '359.016.00.1'], ['Pluvia serie 8+ bitumen', 'Pluvia series 8+ bitumen', 90, 600, 300, 70, '359.001.00.1'], ['Pluvia serie 8+ folie met klemring', 'Pluvia series 8+ membrane with clamping ring', 90, 500, 300, 70, '359.010.00.1']].map(([nl, en, d, b, bi, hi, art]) => [nl, en, { d, s: PE_WALL[d], b, bi, hi }, art])),
  roof('geberit-pluvia-trechter-horizontaal', ['Geberit Pluvia dakafvoer, zijuitloop', 'Geberit Pluvia roof outlet, side outlet'], ['Dakafvoer met een uitloop naar opzij, voor een dak met weinig ruimte eronder.', 'Roof outlet with an outlet to the side, for a roof with little room below it.'],
    [parameter('d'), parameter('s'), size('b', 'b', 'Breedte plakplaat', 'Width of the flashing plate'), size('zu', 'z_u', 'Diepte hart uitloop', 'Depth of the outlet centre'), free('l', 'L', 'Lengte uitloop', 'Length of the outlet', 210, 120)],
    [square('plakplaat', 'b / 2', -2, 2, STEEL), piece('pot', -90, [[2, 0], [2, 80], ['zu', 50], ['zu + d / 2 + 5', 40], ['zu + d / 2 + 5', 0]], PLAIN), node('uitloop', 'bar', { path: [[-30, '-zu'], ['-l', '-zu']], d: 'd', di: BORE, r: 0, y: 0, count: 1, step: 0 }, { material: PLAIN }), grate].flat(),
    [['Pluvia 6 l/s serie 7 folie, zijuitloop', 'Pluvia 6 l/s series 7 membrane, side outlet', 87, '359.565.00.1'], ['Pluvia 6 l/s serie 7 folie met klemring, zijuitloop', 'Pluvia 6 l/s series 7 membrane with clamping ring, side outlet', 112, '359.031.00.1']].map(([nl, en, zu, art]) => [nl, en, { d: 56, s: 3, b: 300, zu }, art])),
];

// Mapress: pipe ends go into a socket with a rubber ring and are pressed.
const steelNotes = [NOTE.mapress];
const PRESS = {
  c: { name: ['Geberit Mapress staal', 'Geberit Mapress carbon steel'], short: ['Mapress staal', 'Mapress carbon steel'], id: 'mapress-staal', aliases: ['Mapress', 'C-staal', 'persfitting', 'cv'], place: WATER, press: mapress(ZINC, true), material: ZINC, colour: PAINT.zinc, mark: PAINT.red, wall: STEEL_WALL, depth: depths('c-coupling'), notes: steelNotes, sizes: [12, 15, 18, 22, 28, 35, 42, 54, 76, 89, 108] },
  rvs: { name: ['Geberit Mapress rvs', 'Geberit Mapress stainless steel'], short: ['Mapress rvs', 'Mapress stainless steel'], id: 'mapress-rvs', aliases: ['Mapress', 'roestvast staal', 'persfitting', 'drinkwater'], place: WATER, press: mapress(STEEL, true), material: STEEL, colour: PAINT.steel, mark: PAINT.blue, wall: STEEL_WALL, depth: depths('rvs-coupling'), notes: [...steelNotes, NOTE.steelwall], sizes: [12, 15, 18, 22, 28, 35, 42, 54, 76, 89, 108] },
  cu: { name: ['Geberit Mapress koper', 'Geberit Mapress copper'], short: ['Mapress koper', 'Mapress copper'], id: 'mapress-koper', aliases: ['Mapress', 'koper', 'persfitting', 'drinkwater'], place: WATER, press: mapress('metaal-koper', false), material: 'metaal-koper', colour: PAINT.copper, wall: COPPER_WALL, depth: depths('cu-coupling'), notes: steelNotes, sizes: [12, 15, 18, 22, 28, 35, 42, 54, 67, 76, 89, 108] },
  gas: { name: ['Geberit Mapress koper gas', 'Geberit Mapress copper gas'], short: ['Mapress koper gas', 'Mapress copper gas'], id: 'mapress-koper-gas', aliases: ['Mapress', 'gasleiding', 'persfitting'], place: GAS, press: mapress('metaal-koper', true), material: 'metaal-koper', colour: PAINT.copper, mark: PAINT.yellow, wall: COPPER_WALL, depth: depths('cu-coupling'), notes: steelNotes, sizes: [] },
};
for (const s of Object.values(PRESS)) Object.assign(s, { names: s.press.walls, colours: { ...(s.mark ? { markering: s.mark } : {}), moer: s.id === 'mapress-staal' ? PAINT.zinc : PAINT.brass, hendel: PAINT.cap, afsluiter: PAINT.brass, spindel: PAINT.brass, afdichting: PAINT.seal } });
const MEPLA = { name: ['Geberit Mepla', 'Geberit Mepla'], short: ['Mepla', 'Mepla'], id: 'mepla', aliases: ['meerlagenbuis', 'persfitting', 'drinkwater'], place: WATER, press: mepla, material: BRASS, colour: PAINT.brass, wall: MEPLA_BORE, depth: depths('mepla-coupling'), names: mepla.walls, notes: [NOTE.mepla], sizes: Object.keys(MEPLA_BORE).map(Number), pipe: PLAIN, tube: PAINT.white, colours: { 'o-ring': PAINT.seal, moer: PAINT.brass, hendel: PAINT.cap } };

const TEXT = {
  pipe: ['Leidingbuis die met persfittingen aan elkaar gezet wordt.', 'Pipe that is joined with press fittings.'],
  bend: ['Bocht met aan beide kanten een aansluiting om te persen.', 'Bend with a press connection at both ends.'],
  spigot: ['Bocht met aan één kant een insteekeinde, dat zelf in een mof past.', 'Bend with a plain end on one side, that fits into a socket itself.'],
  tee: ['Aftakking met drie gelijke aansluitingen.', 'Branch with three equal connections.'],
  reduced: ['Aftakking waarvan een aansluiting een andere diameter heeft.', 'Branch with a connection of another diameter.'],
  teeFemale: ['Aftakking met binnendraad, bijvoorbeeld voor een kraan of meter.', 'Branch with an inside thread, for a tap or a gauge.'],
  teeMale: ['Aftakking met buitendraad.', 'Branch with an outside thread.'],
  coupling: ['Rechte koppeling tussen twee buizen.', 'Straight coupling between two pipes.'],
  slip: ['Koppeling zonder aanslag, die over de buis schuift bij een reparatie.', 'Coupling without a stop, that slides over the pipe in a repair.'],
  cap: ['Afsluiting van het einde van een leiding.', 'Closes the end of a pipe.'],
  reducer: ['Overgang naar een kleinere diameter.', 'Change to a smaller diameter.'],
  male: ['Overgang van een buis naar buitendraad.', 'Change from a pipe to an outside thread.'],
  female: ['Overgang van een buis naar binnendraad.', 'Change from a pipe to an inside thread.'],
  flat: ['Koppeling met een losse moer en een vlakke pakking.', 'Coupling with a loose nut and a flat seal.'],
  union: ['Koppeling in drie delen, die weer los kan.', 'Coupling in three parts, that can be undone.'],
  elbowMale: ['Haakse overgang van een buis naar buitendraad.', 'Square change from a pipe to an outside thread.'],
  elbowFemale: ['Haakse overgang van een buis naar binnendraad.', 'Square change from a pipe to an inside thread.'],
  wall: ['Haakse aansluiting op de wand met binnendraad, bijvoorbeeld voor een kraan.', 'Square connection on the wall with an inside thread, for a tap.'],
  flange: ['Vaste flens om een leiding aan een afsluiter of pomp te bouten.', 'Fixed flange to bolt a pipe to a valve or a pump.'],
  bellows: ['Balg die het uitzetten van de leiding opvangt.', 'Bellows that take up the expansion of the pipe.'],
  valve: ['Kogelafsluiter met een hendel.', 'Ball valve with a lever.'],
};
const THREADED = { notes: [NOTE.thread] };
const WALL_NOTE = 'De maat van de wandplaat en de gaten zijn een aanname.';
/** The fittings that the press systems have in common, for the tables that a system has. */
const fittings = (key, system) => {
  const make = maker(system);
  const { press } = system;
  const M = system.material;
  const [w, w1, w2] = system.names;
  const name = (t) => `${system.id}-${t}`;
  const body = (z, v = w) => press.body(z, v);
  const bore = press.bore('d', w);
  const bend = (z, b, angle) => elbow('bocht', body(z), b, angle, 'd', bore, widest(body(z), b, angle), M);
  const has = (t) => TABLES[`${key}-${t}`];
  const add = (table, id, names, text, nodes, options) => (has(table) ? [make(`${key}-${table}`, name(id), names, TEXT[text], nodes, options)] : []);
  const run = (z2 = 'z', l2 = 'l / 2', d2 = 'd', v2 = w) => [press.end(1, 180, 'z', 'l / 2', 'd', w), press.end(2, 0, z2, l2, d2, v2, d2 === 'd' ? {} : { ro: 'd / 2' })];
  // The ends of a run that narrows: the length that is left goes to the other side.
  const uneven = press === mepla ? ['z + e', 'z2 + l - z - z2 - e'] : ['l / 2', 'l / 2'];
  const boss = 'max(d / 2 + 1, l1 - 0.9 * g)';
  const small = 'min(d, d1)';
  const smallBore = press === mepla ? `min(0.72 * di, 0.72 * di1)` : `min(d, d1) - 2 * max(${w}, ${w1})`;
  const wall = [
    female('huis', 0, '3 - lb', 'lf', 'g', '0.5 * g', 'min(lf + 2, 0.7 * g)', M, { swing: -90, dy: '-lb' }),
    pipe('buis', -90, '0.3 * g', body('z'), 'd', bore, M, { dy: '-lb' }), press.end(1, -90, 'z', 'l', 'd', w, { place: { dy: '-lb' } }),
    sheet('wandplaat', [rounded('2.7 * g', '1.8 * g', '0.5 * g'), ...[-1, 1].map((s) => Array.from({ length: 12 }, (_, i) => (-i * Math.PI) / 6).map((t) => [`${s} * 1.08 * g + ${(0.12 * Math.cos(t)).toFixed(5)} * g`, `${(0.12 * Math.sin(t)).toFixed(5)} * g`]))], -3, 3, M, 0),
  ];
  const end = 'l - e';
  return [
    ...(system.sizes.length ? [straight(make, system, name('buis'), system.sizes, PIPE, TEXT.pipe)] : []),
    ...add('bend', 'bocht', ['Bocht', 'Bend'], 'bend', [bend('z', body('z'), 'angle'), press.end(1, 180, 'z', 'l', 'd', w), press.end(2, 'angle', 'z', 'l', 'd', w)]),
    ...add('bend-spigot', 'bocht-insteek', ['Bocht met insteekeinde', 'Bend with a plain end'], 'spigot', [bend('z', 'h', 'angle'), press.end(1, 180, 'z', 'l', 'd', w)]),
    ...add('tee', 't-stuk', ['T-stuk', 'Tee'], press === mepla ? 'reduced' : 'tee', press === mepla ? [
      tee('t-stuk', `-(${body('z')})`, body('z2'), 'd', bore, small, smallBore, '90', body('z1'), M), press.end(1, 180, 'z', uneven[0], 'd', w), press.end(2, 0, 'z2', uneven[1], 'd2', w2), press.end(3, 90, 'z1', 'l1', 'd1', w1),
    ] : [tee('t-stuk', `-(${body('z')})`, body('z'), 'd', bore, 'd', bore, '90', body('z1'), M), run(), press.end(3, 90, 'z1', 'l1', 'd', w)]),
    ...add('tee-reduced', 't-stuk-verloop', ['T-stuk verloop', 'Reducing tee'], 'reduced', [tee('t-stuk', `-(${body('z')})`, body('z2', w2), 'd', bore, small, smallBore, '90', body('z1', w1), M), run('z2', 'l / 2', 'd2', w2), press.end(3, 90, 'z1', 'l1', 'd1', w1, { ro: `${small} / 2` })], key === 'c' ? { notes: ['Voor staal zijn de maten van het rvs T-stuk gebruikt.'] } : {}),
    ...add('tee-female', 't-stuk-binnendraad', ['T-stuk met binnendraad', 'Tee with an inside thread'], 'teeFemale', [tee('t-stuk', `-(${body('z')})`, body('z'), 'd', bore, 'min(d, g + 3)', press === mepla ? 'min(0.72 * di, g)' : `min(d, g + 3) - 2 * ${w}`, '90', boss, M), run(), female('draadeind', 90, boss, 'l1', 'g', `min(${bore}, 0.8 * g)`, `0.75 * (l1 - ${boss})`, M)], THREADED),
    ...add('tee-male', 't-stuk-buitendraad', ['T-stuk met buitendraad', 'Tee with an outside thread'], 'teeMale', [tee('t-stuk', `-(${body('z')})`, body('z'), 'd', bore, 'd', bore, '90', '0.55 * h', M), run(), male('draadeind', 90, '0.55 * h', 'h', 'g', `min(${bore}, 0.8 * g)`, M)], THREADED),
    ...(press === mepla ? add('coupling', 'koppeling', ['Koppeling', 'Coupling'], 'coupling', [pipe('lichaam', 0, '4 - z / 2', 'z / 2 - 4', 'd', bore, M), press.end(1, 0, 'z / 2', 'l / 2', 'd', w), press.end(2, 180, 'z / 2', 'l / 2', 'd', w)])
      : [...add('coupling', 'sok', ['Sok', 'Coupling'], 'coupling', socketPair(press, w, 'z', M, system.mark)), ...add('slip', 'overschuifsok', ['Overschuifsok', 'Slip coupling'], 'slip', socketPair(press, w, null, M, system.mark))]),
    ...add('cap', 'eindkap', ['Eindkap', 'End cap'], 'cap', press === mepla ? [piece('kap', 180, [[0, 0], [0, 'd / 2 + 1.500'], ['l - z - 1', 'd / 2 + 1.500'], ['l - z', 'd / 2 + 0.500'], ['l - z', 0]], M), piece('nippel', 0, [[0, 0], [0, 'di / 2 - 0.100'], ['z - 2', 'di / 2 - 0.100'], ['z', 'di / 2 - 1'], ['z', 0]], M), ...[0.4, 0.68].map((t, i) => piece(`o-ring-${i + 1}`, 0, [[-1.2, -0.6], [1.2, -0.6], [1.2, -0.1], [0.6, 0.35], [-0.6, 0.35], [-1.2, -0.1]].map(([x, r]) => [`${t} * z + ${x}`, `di / 2 + ${r}`]), PLAIN))]
      : [piece('kap', 0, [[0, 0], ['z', 0], ['z', `d / 2 - ${w}`], ['z + 1', `d / 2 - ${w}`], ['z + 1', `d / 2 + ${w}`], [1, `d / 2 + ${w}`], [0, 'd / 2']], M), press.end(1, 0, `z + 1 + 2 * ${w}`, 'l', 'd', w, { ro: `d / 2 + ${w}` })]),
    ...add('reducer', 'verloopstuk', ['Verloopstuk', 'Reducer'], 'reducer', press === mepla ? [pipe('lichaam', 0, 4, 'z - 4', 'd', bore, M), press.end(1, 0, 'z', 'z + e', 'd', w), press.end(2, 180, 0, 'l - z - e', 'd1', w1, { ro: 'd1 / 2' })]
      : [pipe('insteekeinde', 0, 0, `h - 2 * ${w1}`, 'd', bore, M), press.end(1, 0, 'h', 'l', 'd1', w1, { ro: 'd / 2' })]),
    ...add('male', 'puntstuk', ['Overgang met buitendraad', 'Adapter with an outside thread'], 'male', [male('draadeind', 0, '0.6 * h', 0, 'g', `min(${bore}, 0.8 * g)`, M), nut('moer', 0, '0.6 * h', body('h'), 'max(0.9 * g, 0.9 * d)', `min(${bore}, 0.8 * g)`, M), press.end(1, 0, 'h', 'l', 'd', w)], { ...THREADED, colours: { moer: system.colour } }),
    ...add('male-spigot', 'puntstuk-insteek', ['Overgang met buitendraad en insteekeinde', 'Adapter with an outside thread and a plain end'], 'male', [male('draadeind', 0, '0.22 * h', 0, 'g', `min(${bore}, 0.8 * g)`, M), nut('moer', 0, '0.22 * h', '0.36 * h', 'max(0.9 * g, 0.9 * d)', `min(${bore}, 0.8 * g)`, M), pipe('insteekeinde', 0, '0.36 * h', 'h', 'd', bore, M)], { ...THREADED, colours: { moer: system.colour }, notes: [NOTE.thread, 'De verdeling tussen draad, zeskant en buis is een aanname.'] }),
    ...add('female', 'schroefbus', ['Overgang met binnendraad', 'Adapter with an inside thread'], 'female', [female('draadeind', 180, `-(${body(end)})`, 0, 'g', `min(${bore}, 0.8 * g)`, 'l - z - e', M), press.end(1, 0, end, 'l', 'd', w)], THREADED),
    ...add('female-spigot', 'schroefbus-insteek', ['Overgang met binnendraad en insteekeinde', 'Adapter with an inside thread and a plain end'], 'female', [female('draadeind', 180, '-0.8 * g', 0, 'g', `min(${bore}, 0.8 * g)`, '0.6 * g', M), pipe('insteekeinde', 0, '0.8 * g', 'l', 'd', bore, M)], THREADED),
    ...add('flat', 'vlakke-koppeling', ['Vlakke koppeling', 'Flat seal coupling'], 'flat', [pipe('buis', 0, 1, body(end), 'd', bore, M), nut('moer', 0, 0, `0.75 * (${end})`, 'g', 'd', BRASS), press.end(1, 0, end, 'l', 'd', w)], { notes: ['De moer is naar verhouding getekend.'] }),
    ...add('union-male', 'koppeling-3-delig-buitendraad', ['3-delige koppeling met buitendraad', 'Union with an outside thread'], 'union', [male('draadeind', 0, '0.38 * h', 0, 'g', `min(${bore}, 0.8 * g)`, M), pipe('lichaam', 0, '0.38 * h', '0.52 * h', 'max(g, d) + 3', `min(${bore}, 0.8 * g)`, M), nut('moer', 0, '0.52 * h', body('0.94 * h'), 'max(g, d) + 1', bore, BRASS), pipe('buis', 0, body('0.94 * h'), body('h'), 'd', bore, M), press.end(1, 0, 'h', 'l', 'd', w)], { notes: [NOTE.thread, 'De moer is naar verhouding getekend.'] }),
    ...add('union-female', 'koppeling-3-delig-binnendraad', ['3-delige koppeling met binnendraad', 'Union with an inside thread'], 'union', [female('draadeind', 180, `-(${end}) + 0.52 * z`, 0, 'g', `min(${bore}, 0.8 * g)`, 'l - z - e', M), nut('moer', 0, `${end} - 0.52 * z`, body(`${end} - 0.06 * z`), 'max(g, d) + 1', bore, BRASS), pipe('buis', 0, body(`${end} - 0.06 * z`), body(end), 'd', bore, M), press.end(1, 0, end, 'l', 'd', w)], { notes: [NOTE.thread, 'De moer is naar verhouding getekend.'] }),
    ...add('union', 'koppeling-3-delig', ['3-delige koppeling', 'Union'], 'union', [pipe('buis', 0, `2 * ${w} - z / 2`, body('z / 2'), 'd', bore, M), nut('moer', 0, '-0.32 * z', '0.32 * z', 'd + 6', 'd', BRASS), press.end(1, 180, 'z / 2', 'l / 2', 'd', w), press.end(2, 0, 'z / 2', 'l / 2', 'd', w)], { notes: ['De moer is naar verhouding getekend.'] }),
    ...['elbow', 'bend'].flatMap((shape) => [
      ...add(`${shape}-male`, shape === 'elbow' ? 'knie-buitendraad' : 'bocht-buitendraad', shape === 'elbow' ? ['Knie met buitendraad', 'Elbow with an outside thread'] : ['Bocht met buitendraad', 'Bend with an outside thread'], 'elbowMale', [bend('z', '0.6 * h', '90'), press.end(1, 180, 'z', 'l', 'd', w), male('draadeind', 90, '0.6 * h', 'h', 'g', `min(${bore}, 0.8 * g)`, M)], THREADED),
      ...add(`${shape}-female`, shape === 'elbow' ? 'knie-binnendraad' : 'bocht-binnendraad', shape === 'elbow' ? ['Knie met binnendraad', 'Elbow with an inside thread'] : ['Bocht met binnendraad', 'Bend with an inside thread'], 'elbowFemale', [bend('z', 'max(0.6 * d, l1 - g)', '90'), press.end(1, 180, 'z', 'l', 'd', w), female('draadeind', 90, 'max(0.6 * d, l1 - g)', 'l1', 'g', `min(${bore}, 0.8 * g)`, 'l1 - z1', M)], THREADED),
    ]),
    ...add('wall', 'muurplaat', press === mepla ? ['Muurplaat opbouw', 'Wall plate, surface mounted'] : ['Muurplaat', 'Wall plate'], 'wall', wall, { notes: [NOTE.thread, WALL_NOTE] }),
    ...add('wall-in', 'muurplaat-inbouw', ['Muurplaat inbouw', 'Wall plate, concealed'], 'wall', wall, { notes: [NOTE.thread, WALL_NOTE] }),
    ...add('flange', 'flens', ['Vaste flens', 'Fixed flange'], 'flange', [node('flens-vorm', 'flange', { d: 'dm', di: 'd', k: 'k', m: 'm', n: 'n' }), node('flens', 'piece', { x0: 0, length: 'h' }, { profile: 'flens-vorm', material: M }), pipe('buis', 0, 0, body('z'), 'd', bore, M), press.end(1, 0, 'z', 'l', 'd', w)]),
    ...add('bellows', 'compensator', ['Compensator', 'Expansion bellows'], 'bellows', [
      piece('balg', 0, [...[-1, 1].map((s) => [`${s} * (${body('l / 2 - e')})`, `d / 2 - ${w}`]), [body('l / 2 - e'), 'd / 2'], ...Array.from({ length: 8 }, (_, i) => 7 - i).flatMap((i) => [[0.95, 0], [0.75, 1], [0.35, 1], [0.15, 0]].map(([t, up]) => [`${(((i + t) / 8) * 1.6 - 0.8).toFixed(4)} * (${body('l / 2 - e')})`, up ? 'dm / 2' : 'd / 2 + 0.500'])), [`-(${body('l / 2 - e')})`, 'd / 2']], M),
      press.end(1, 180, 'l / 2 - e', 'l / 2', 'd', w), press.end(2, 0, 'l / 2 - e', 'l / 2', 'd', w)], { notes: ['Het aantal golven is een aanname.'] }),
    ...add('valve', 'kogelafsluiter', ['Kogelafsluiter', 'Ball valve'], 'valve', [
      piece('afsluiter', 0, [[`-(${body('z')})`, `(${bore}) / 2`], [body('z'), `(${bore}) / 2`], [body('z'), 'd / 2'], ['0.55 * z', '0.55 * d + 2'], ['0.4 * z', '0.68 * d + 3'], ['-0.4 * z', '0.68 * d + 3'], ['-0.55 * z', '0.55 * d + 2'], [`-(${body('z')})`, 'd / 2']], BRASS),
      press.end(1, 180, 'z', 'l / 2', 'd', w), press.end(2, 0, 'z', 'l / 2', 'd', w), piece('spindel', 90, [['0.6 * d', 0], ['0.6 * d', '0.3 * d'], ['l1 - 10', '0.3 * d'], ['l1 - 10', 5], ['l1 - 5', 5], ['l1 - 5', 0]], BRASS),
      node('hendel', 'box', { x0: '-0.4 * d', x1: 'l2', y0: '-3 - 0.1 * d', y1: '3 + 0.1 * d', z0: 'l1 - 5', z1: 'l1' }, { material: PLAIN })], { ifc: 'IfcValve', notes: ['Het huis en de hendel zijn naar verhouding getekend.'] }),
    ...add('mapress', 'overgang-mapress', ['Overgang naar Mapress', 'Adapter to Mapress'], 'reducer', [pipe('lichaam', 0, 0, 'z - 4', 'max(d, d1) + 2', '0.72 * di', M), press.end(1, 0, 'z', 'z + e', 'd', w), pipe('insteekeinde', 180, 0, 'l - z - e', 'd1', '0.72 * di', M)]),
    ...add('nut', 'wartel', ['Aansluitwartel', 'Connector with a loose nut'], 'flat', [pipe('lichaam', 0, `${end} - z`, body(end), 'd', bore, M), nut('moer', 0, `${end} - z`, `${end} - 0.3 * z`, 'g', 'min(d, 0.9 * g)', BRASS), press.end(1, 0, end, 'l', 'd', w)], { notes: ['De moer is naar verhouding getekend.'] }),
  ];
};
/** A coupling as one body with a socket at both ends; without a stop the pipe goes all through. */
function socketPair(press, w, stop, material, mark) {
  const [rise, wide] = ['(1.8 + 0.02 * d)', '(6 + 0.05 * d)'];
  const out = [['l / 2', 0.3], [`l / 2 - 0.2 * ${wide}`, 1], [`l / 2 - 0.7 * ${wide}`, 1], [`l / 2 - ${wide}`, 0]].map(([x, up]) => [x, `d / 2 + ${w} + ${up} * ${rise}`]);
  const inner = stop ? [['-l / 2', 'd / 2'], [`-${stop} / 2`, 'd / 2'], [`-${stop} / 2`, `d / 2 - ${w}`], [`${stop} / 2`, `d / 2 - ${w}`], [`${stop} / 2`, 'd / 2'], ['l / 2', 'd / 2']] : [['-l / 2', 'd / 2'], ['l / 2', 'd / 2']];
  return [piece('sok', 0, [...inner, ...out, ...[...out].reverse().map(([x, r]) => [`-(${x})`, r])], material),
    ...(mark ? [0, 180].map((lean, i) => piece(`markering-${i + 1}`, lean, [[`l / 2 - 0.62 * ${wide}`, `d / 2 + ${w} + 0.8 * ${rise}`], [`l / 2 - 0.28 * ${wide}`, `d / 2 + ${w} + 0.8 * ${rise}`], [`l / 2 - 0.28 * ${wide}`, `d / 2 + ${w} + ${rise} + 0.250`], [`l / 2 - 0.62 * ${wide}`, `d / 2 + ${w} + ${rise} + 0.250`]], PLAIN)) : [])];
}

export const PIPES = [...DRAINS, collar, ...ROOF, ...Object.entries(PRESS).flatMap(([key, system]) => fittings(key, system)), ...fittings('mepla', MEPLA)];
export const build = () => PIPES.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-geberit-pipes.mjs')) writeFamilies(PIPES);
