// Concrete roof tiles as models of their makers, and the other small elements of a pitched roof:
// slates, wood and bitumen shingles, metal tiles, light tiles and solar tiles, loose and laid.
// Only facts were read: names, sizes, batten spacings, weights and pitches. The shapes are our own.
//   node tools/library/import-tiles-concrete.mjs
import { withMakers } from './tile-makers.mjs';
import { IFC, SFB, T, box, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { flag, on, pose, slope, steep, tidy, whole, yes } from './climate.mjs';
import { bar, facing, upright } from './shapes.mjs';
import { sheetOutline } from './src/sheet-metal.mjs';

const READ = '2026-12-26';
const RAD = Math.PI / 180;
const cm = (v) => Math.round(v * 100) / 100;
const nl = (v) => String(v).replace('.', ',');
const range = (n) => Array.from({ length: n }, (_, i) => i);
const CONCRETE = 'beton-prefab';
const WOOD = 'hout-vuren-c18';
const from = (name, url, use) => ({ name, url, consulted: READ, use });
const SIZES_USE = 'De hoofdmaten, de latafstand, de dekkende breedte, het gewicht en de kleinste dakhelling';
const OWN = { name: 'OpenAEC', consulted: READ, use: 'Eigen maten als voorbeeld' };
const BRANDS = 'Merknamen zijn een voorbeeld en geen aanbeveling.';

// ---------------------------------------------------------------- parameters

const S = (name, symbol, dutch, english, more) => size(name, symbol, dutch, english, more);
const [LEN, WID, THICK] = [S('l', 'l', 'Lengte', 'Length'), S('b', 'b', 'Breedte', 'Width'), S('t', 't', 'Dikte', 'Thickness')];
const LATH = [S('lmin', 'a_min', 'Kleinste latafstand', 'Smallest batten spacing'), S('lmax', 'a_max', 'Grootste latafstand', 'Largest batten spacing'), S('lat', 'a', 'Latafstand', 'Batten spacing')];
const COVER = S('dekkend', 'b_d', 'Dekkende breedte', 'Cover');
const LEAST = steep('dakhelling', 'α', 'Kleinste dakhelling', 'Smallest roof pitch');
const HEAVY = { name: 'g', symbol: 'g', kind: 'number', unit: 'kg/m2', role: 'fixed', names: T('Gewicht per oppervlak', 'Weight per area') };
const PITCH = (value, low = 5) => slope('helling', 'alpha', 'Dakhelling', 'Roof pitch', value, low, 80);
const middle = ([a, b]) => Math.round((a + b) / 2);

const loose = (id, name, text, parameters, nodes, types, note, sources, more = {}) => ({
  id, name, text, folder: '27-daken', category: 'roofs', lod: 350, material: CONCRETE, preview: types[0].id,
  classification: [IFC('IfcCovering'), SFB('47.10')], parameters, nodes: nodes.flat(9).filter(Boolean), types, note, sources, ...more,
});
const laid = (id, name, text, parameters, nodes, types, note, sources, more = {}) => loose(id, name, text, parameters, nodes, types, note, sources, { folder: 'systemen', category: 'systems', classification: [IFC('IfcRoof'), SFB('47.10')], ...more });

// ---------------------------------------------------------------- parts that a type carries

/** Without points that lie on top of each other. */
const clean = (loop) => loop.map((p) => p.map(cm)).filter((p, i, all) => { const q = all.at(i - 1); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
/** An outline across the tile (x and z, against the clock) drawn out up the slope, along y. */
const up = (loop, y0, length, { lean = 0, z = 0, material } = {}) => ({ from: lean ? 0 : cm(y0), length: cm(length), loops: [clean(loop.map(([x, h]) => [-x, h])).reverse()], aim: [cm(-lean), 90], ...(lean ? { move: [0, cm(y0), cm(z)] } : {}), ...(material ? { material } : {}) });
/** An outline in y and z drawn out along x. */
const across = (loop, x0, length, material) => ({ from: cm(x0), length: cm(length), loops: [clean(loop)], ...(material ? { material } : {}) });
/** A lying plate: an outline in x and y, with holes. */
const lying = (loops, z0, t, material) => ({ axis: 'z', from: cm(z0), length: cm(t), loops: loops.map(clean), ...(material ? { material } : {}) });
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hole = (x, y, d) => range(8).map((i) => (-i * Math.PI) / 4).map((a) => [x + (d / 2) * Math.cos(a), y + (d / 2) * Math.sin(a)]);
/** All parts of one element share its name, so that one colour fits them all. */
const numbered = (parts) => parts.map((p, i) => ({ id: String(i + 1), ...p }));

// ---------------------------------------------------------------- concrete tiles

const ease = (t) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;
/** A line through [part of the cover, part of the height], smooth between them. */
const through = (points) => (u) => {
  const i = points.findIndex(([a]) => a > u);
  if (i <= 0) return points.at(i)[1];
  const [[a, p], [b, q]] = [points[i - 1], points[i]];
  return p + (q - p) * ease((u - a) / (b - a));
};
/** How high a tile stands over its cover, from its left edge: 0 is the trough and 1 the top of the roll. */
const KNOTS = {
  double: [[0, 0.1], [0.12, 0], [0.27, 0], [0.45, 1], [0.55, 1], [0.73, 0], [0.8, 0], [0.96, 1], [1.04, 1], [1.14, 0.55]],
  roman: [[0, 0], [0.34, 0], [0.46, 1], [0.54, 1], [0.66, 0], [0.84, 0], [0.96, 1], [1.03, 1], [1.14, 0.45]],
  // The roll of an S tile is steep on the left and runs out slowly to the right.
  s: [[0, 0.55], [0.1, 0.4], [0.4, 0], [0.6, 0], [0.96, 1], [1.02, 1], [1.12, 0.6]],
  hollow: [[0, 0.45], [0.12, 0.2], [0.4, 0], [0.55, 0], [0.9, 0.95], [1, 1], [1.12, 0.6]],
  troughs: [[0, 1], [0.13, 1], [0.2, 0], [0.4, 0], [0.47, 1], [0.6, 1], [0.67, 0], [0.86, 0], [0.93, 1], [1.4, 1]],
};
/** A concrete tile is cast as one long strip: its section and its lock run on over the whole length. src/pan.mjs draws it. */
const castTile = ({ shape, joint }) => ({
  headLock: false, nibs: 2,
  ...(shape === 'flat' ? { form: 'flat', raised: 13, ribsUnder: 3, ...(joint ? { joint: true } : {}) }
    : shape === 'wave' || shape === 'twin' ? { form: 'wave', shape: shape === 'twin' ? { n: 2, p: 1.15 } : { p: 1.25 } }
      : { form: 'knots', shape: { knots: KNOTS[shape] }, ...(shape === 'troughs' ? { raised: 13, ribsUnder: 3 } : {}) }),
});

const MAKERS = {
  monier: ['BMI Monier', 'https://www.bmigroup.com/nl/hellend-dak/betondakpannen/'],
  komo: ['BMI Monier, KOMO-productcertificaat Susteren', 'https://pim.compano.com/Data/Environments/000150/Attachment/Bijlage/ProductGroup/Monier/CERT/KOMO-productcertificaat-Monier-Susteren.pdf'],
  braas: ['BMI Braas, productblad Harzer Pfanne 7', 'https://heinze.de/m2/32/65732/etc/31/48074031.pdf'],
  tegalit: ['BMI Braas, productblad Tegalit', 'https://www.baulinks.de/bkd_file/braas/Braas_Produktdatenblatt_Tegalit.pdf'],
  lowpitch: ['BMI Monier, Low Pitch System', 'https://www.bimobject.com/en/bmigroup-monier/product/low-pitch-system_7780011_nl'],
  brugse: ['BMI Monier, Brugse pan', 'https://www.bimobject.com/en/bmigroup-monier/product/brugse-pan_7780009_nl'],
  creaton: ['Creaton, overzicht betondakpannen 2026', 'https://www.wienerberger.de/content/dam/wienerberger/germany/marketing/documents-magazines/brochures/roof/Creaton_Gesamtprospekt_Betondachsteine_2026-09.pdf'],
  nelskamp: ['Nelskamp', 'https://www.nelskamp.de/de/dachsteine/'],
  marley: ['Marley', 'https://www.marley.co.uk/roof-tiles/concrete-roof-tiles/'],
};
const read = (...keys) => keys.map((k) => { const [key, page = ''] = [k].flat(); return from(MAKERS[key][0], MAKERS[key][1] + page, SIZES_USE); });

/** The form of the node for a tiled roof that comes nearest, for the drawing on battens. */
const NEAR = { double: 'double', roman: 'double', s: 'wave', hollow: 'wave', wave: 'wave', twin: 'double', troughs: 'troughs', flat: 'flat' };
const tileOf = (m) => ({
  form: NEAR[m.shape], width: m.width, length: m.length, cover: m.cover, covers: [m.cover, m.cover], lath: m.lath, height: m.thickness + (m.shape === 'troughs' ? 14 : m.shape === 'flat' ? 14 : m.depth), thickness: m.thickness,
  ridge: 40, eaves: m.lath[1] - 10, verge: [m.cover + (m.width - m.cover) / 2 - 6, m.cover - (m.width - m.cover) / 2 + 22], ridgeTile: { width: 220, step: 375 }, ...(m.shape === 'flat' ? { bond: true } : {}),
});
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** [model, maker, length, width, cover, lath, pitch, weight of one tile or per m2 with a minus, depth of the profile] */
const model = (shape, [name, maker, length, width, cover, lath, pitch, weight, depth, more = {}]) => ({
  shape, name, maker, length, width, cover, lath, pitch, depth, thickness: 11, ...more, id: slug(name),
  g: Math.round((weight < 0 ? -weight : (weight * 1e6) / (cover * lath[1])) * 10) / 10,
});
const TILE = [S('l', 'l', 'Lengte pan', 'Tile length'), S('b', 'b', 'Breedte pan', 'Tile width'), S('t', 't', 'Dikte van het beton', 'Thickness of the concrete'), ...LATH, COVER, LEAST, HEAVY];
const SLATE_GREY = [0.23, 0.245, 0.26, 0.75];
const TINTS = { antraciet: SLATE_GREY, rood: [0.55, 0.25, 0.18, 0.8], bruin: [0.33, 0.23, 0.18, 0.8], grijs: [0.45, 0.46, 0.46, 0.85], zwart: [0.1, 0.1, 0.11, 0.6] };
const CAST = 'De doorsnede, de zijsluiting, de neuzen en de ribben zijn zelf getekend naar de hoofdmaten; de dikte van het beton en de diepte van het profiel zijn een eigen voorbeeld. Het gewicht geldt bij de grootste latafstand. De kleur is een voorbeeld.';

const pantile = (id, name, text, models, words, note, sources) => loose(id, name, text, [...TILE.slice(0, 3), S('h', 'h', 'Hoogte van het profiel', 'Height of the profile'), ...TILE.slice(3)], [node('pan', 'pressedTile', { b: 'b', l: 'l', cover: 'dekkend', lath: 'lat', t: 't', h: 'h' }, { material: CONCRETE })], models.map((m) => ({
  ...type(`${name[0].split(',')[0]} ${m.name}`, `${name[1].split(',')[0]} ${m.name}`, { l: m.length, b: m.width, t: m.thickness, h: m.thickness + m.depth, lmin: m.lath[0], lmax: m.lath[1], lat: middle(m.lath), dekkend: m.cover, dakhelling: m.pitch, g: m.g }, [m.name, m.maker, 'betonpan', 'betondakpan', ...words, `${m.length}x${m.width}`], m.id),
  shape: { tile: tileOf(m), pan: castTile(m) }, colours: { pan: TINTS[m.tint ?? 'antraciet'] },
})), `${CAST}${note ? ` ${note}` : ''} ${BRANDS}`, sources);

const N = [314, 345];
const SNELDEK = [
  ['Sneldek Classic', 'BMI Monier', 420, 332, 300, [295, 345], 15, 4.5, 34], ['Sneldek Aerlox', 'BMI Monier', 420, 332, 300, [295, 345], 15, 3, 34, { thickness: 9 }], ['Sneldek Star', 'BMI Monier', 420, 332, 300, [312, 345], 15, 4.35, 34],
  ['Frankfurter', 'BMI Monier', 420, 330, 300, [312, 345], 15, 4.35, 32, { tint: 'rood' }], ['Finkenberger Pfanne', 'Nelskamp', 420, 332, 300, N, 22, 4.5, 33], ['Heidelberg', 'Creaton', 420, 334, 300, [310, 345], 18, 4.5, 33, { tint: 'rood' }],
  ['Ludlow Major', 'Marley', 420, 330, 295, [320, 345], 22.5, -45, 24, { tint: 'bruin' }],
].map((m) => model('double', m));
const ROMAN = [model('roman', ['Double Roman', 'Marley', 420, 330, 300, [320, 345], 22.5, -44, 36, { tint: 'rood' }])];
const S_TILES = [
  model('s', ['S-Pfanne', 'Nelskamp', 420, 332, 300, N, 22, 4.5, 36, { tint: 'rood' }]), model('wave', ['Sigma-Pfanne', 'Nelskamp', 420, 332, 300, N, 22, 4.1, 34]), model('wave', ['Verona', 'Creaton', 420, 334, 300, [310, 345], 18, 4.7, 34, { tint: 'bruin' }]),
  model('twin', ['Mendip', 'Marley', 420, 330, 298, [320, 345], 15, -46, 32, { tint: 'rood' }]), model('s', ['Anglia', 'Marley', 387, 229, 204, [287, 312], 25, -47, 34, { tint: 'rood' }]),
];
const OVH = [model('hollow', ['Neroma', 'BMI Monier', 420, 332, 300, [312, 345], 25, 4.1, 37, { tint: 'rood' }]), model('hollow', ['Brugse pan', 'BMI Monier', 380, 230, 200, [280, 305], 20, 2.8, 34, { tint: 'antraciet' }])];
const TROUGHS = [model('troughs', ['Ludlow Plus', 'Marley', 387, 230, 204, [287, 312], 22.5, -47, 8, { tint: 'bruin' }])];
const FLATS = [
  ['Tegalit', 'BMI Monier', 420, 330, 300, [312, 345], 25, 5.5, 0], ['Horizon', 'BMI Monier', 380, 230, 200, [279, 307], 15, 2.9, 0, { tint: 'zwart' }], ['Kapstadt', 'Creaton', 420, 334, 300, [310, 340], 21, 4.9, 0, { tint: 'zwart' }], ['Planum', 'Nelskamp', 420, 332, 300, [312, 340], 25, 5.1, 0],
  ['Modern', 'Marley', 420, 330, 292, [320, 345], 17.5, -50, 0, { tint: 'grijs' }], ['Duo Modern', 'Marley', 420, 330, 292, [320, 345], 17.5, -50, 0, { tint: 'grijs', joint: true }], ['Edgemere', 'Marley', 420, 330, 298, [320, 345], 17.5, -44, 0, { thickness: 9 }], ['Duo Edgemere', 'Marley', 420, 330, 298, [320, 345], 17.5, -44, 0, { thickness: 9, joint: true }],
].map((m) => model('flat', m));
const LARGE = [['Low Pitch System', 'BMI Monier', 480, 365, 330, [365, 375], 7, 5.1, 36], ['Harzer Pfanne 7', 'BMI Braas', 480, 365, 330, [372, 405], 22, 5.2, 36, { tint: 'rood' }]].map((m) => model('double', m));

const LAP = 'De fabrikant noemt alleen de grootste latafstand; de kleinste is berekend uit de grootste overlap die hij noemt.';
const PANTILES = [
  pantile('betonpan-sneldek', ['Betonpan, sneldek', 'Concrete tile, double roll'], ['Betondakpan met twee gelijke wellen, een zijsluiting met twee ribben en neuzen achter de panlat. De meest gelegde vorm in Nederland.', 'Concrete roof tile with two equal rolls, a side lock with two ribs and nibs behind the batten. The shape most used in the Netherlands.'], SNELDEK, ['sneldekpan', 'dubbele welpan'], `Bij Ludlow Major is de kleinste latafstand berekend uit de grootste overlap.`, read(['monier', 'sneldek/'], ['monier', 'frankfurter/'], ['nelskamp', 'finkenberger-pfanne.html'], 'creaton', ['marley', 'ludlow-major'])),
  pantile('betonpan-romaans', ['Betonpan, dubbel Romaans', 'Concrete tile, double Roman'], ['Betondakpan met twee smalle, ronde wellen en vlakke banen ertussen.', 'Concrete roof tile with two narrow round rolls and flat pans between them.'], ROMAN, ['romaanse pan', 'double roman'], LAP, read(['marley', 'double-roman'])),
  pantile('betonpan-golvend', ['Betonpan, golvend', 'Concrete tile, waved'], ['Betondakpan met een doorlopende golf, gelijkmatig of als liggende S, met een of twee golven per pan.', 'Concrete roof tile with a running wave, even or as a lying S, with one or two waves in a tile.'], S_TILES, ['S-pan', 'golfpan', 'pantile'], 'Bij de modellen van Marley is de kleinste latafstand berekend uit de grootste overlap.', read(['nelskamp', 's-pfanne.html'], ['nelskamp', 'sigma-pfanne.html'], 'creaton', ['marley', 'mendip'], ['marley', 'anglia'])),
  pantile('betonpan-ovh', ['Betonpan, holle vorm', 'Concrete tile, hollow'], ['Betondakpan met een holle baan en een enkele wel, naar de oude holle pan en de opnieuw verbeterde Hollandse pan.', 'Concrete roof tile with a hollow pan and a single roll, after the old hollow tile and the improved Dutch tile.'], OVH, ['OVH', 'holle pan', 'Hollandse pan'], 'De latafstand en de dakhelling van Neroma zijn een eigen voorbeeld.', read('komo', ['monier', 'brugse-pan/'], 'brugse')),
  pantile('betonpan-mulden', ['Betonpan, mulden', 'Concrete tile, trough'], ['Vlakke betondakpan met twee ondiepe goten die het water afvoeren.', 'Flat concrete roof tile with two shallow troughs that carry the water.'], TROUGHS, ['muldenpan', 'laag profiel'], LAP, read(['marley', 'ludlow-plus'])),
  pantile('betonpan-vlak', ['Betonpan, vlak', 'Concrete tile, flat'], ['Vlakke betondakpan met verdiepte zijsluiting, ribben aan de onderzijde en een rechte neus. Wordt in halfsteensverband gelegd.', 'Flat concrete roof tile with a sunk side lock, ribs below and a straight nose. It is laid in half bond.'], FLATS, ['vlakke dakpan', 'leipan', 'Stonewold-type'], 'De latafstand van Horizon is berekend uit het aantal per vierkante meter. Bij de modellen van Marley is de kleinste latafstand berekend uit de grootste overlap.', read(['monier', 'tegalit/'], 'tegalit', ['monier', 'horizon/'], 'creaton', ['nelskamp', 'planum.html'], ['marley', 'modern'], ['marley', 'edgemere'])),
  pantile('betonpan-grootformaat', ['Betonpan, groot formaat', 'Concrete tile, large format'], ['Grote betondakpan met twee wellen: minder pannen per vierkante meter en geschikt voor flauwe hellingen.', 'Large concrete roof tile with two rolls: fewer tiles for each square metre, and fit for low pitches.'], LARGE, ['grote pan', 'flauwe helling'], '', read(['monier', 'low-pitch-system/'], 'lowpitch', 'braas')),
];

/** A flat plain tile without a lock: slightly hollow, with two nibs and two nail holes. */
function plainTile({ width, length, t, joint }) {
  const sag = 5;
  const z = (x) => sag * (1 - (2 * x / width) ** 2);
  const xs = range(joint ? 9 : 13).map((i, _, all) => -width / 2 + (width * i) / (all.length - 1));
  const slab = (a, b, inset = 0) => up([...xs.map((x) => [x, z(x)]), ...[...xs].reverse().map((x) => [x, z(x) + t - inset])], a, b - a);
  const parts = [slab(0, 2.5, 3), slab(2.5, length)];
  for (const x of joint ? [-0.3, -0.12, 0.12, 0.3] : [-0.26, 0.26]) parts.push(up(rect(x * width - 11, x * width + 11, z(x * width) - 12, z(x * width) + 2), length - 14, 12));
  return numbered(parts);
}
const PLAIN = loose('betonleipan', ['Leipan, beton', 'Plain tile, concrete'], ['Kleine vlakke betonpan zonder sluiting, in dubbele dekking gelegd. De brede uitvoering heeft een sluiting van een halve pan.', 'Small flat concrete tile without a lock, laid with a double lap. The wide version stands for two tiles.'], TILE, [node('pan', 'typeParts', {}, { material: CONCRETE })], [
  ['Leipan 267 x 168', 'Plain tile 267 x 168', 267, 168, 165, [88, 100], 35, 73.8, 'bruin', false, 'Plain tile'], ['Dubbele leipan Ashmore', 'Double plain tile Ashmore', 267, 333, 302, [165, 190], 22.5, 48, 'rood', true, 'Ashmore'],
].map(([dutch, english, l, b, dekkend, lath, dakhelling, g, tint, joint, name]) => ({ ...type(dutch, english, { l, b, t: 12, lmin: lath[0], lmax: lath[1], lat: middle(lath), dekkend, dakhelling, g }, [name, 'Marley', 'tegelpan', 'beverstaart recht', `${l}x${b}`], slug(name)), shape: { parts: plainTile({ width: b, length: l, t: 12, joint }) }, colours: { pan: TINTS[tint] } })),
`${CAST} De kleinste latafstand is een eigen voorbeeld. ${BRANDS}`, read(['marley', 'concrete-plain-tile'], ['marley', 'ashmore']));

const ON_BATTENS = [...SNELDEK, ...S_TILES.filter((m) => m.shape !== 'twin'), ...OVH, ...FLATS.filter((m) => !m.joint), ...LARGE];
const SYSTEM = laid('betondakpannen', ['Betondakpannen op latten', 'Concrete tiles on battens'], ['Pannendak van betondakpannen met tengels, panlatten, gevelpannen en nokvorsten. De latafstand kan binnen de speling van de pan worden gekozen.', 'Roof of concrete tiles with counter battens, battens, verge tiles and ridge tiles. The batten spacing can be chosen within the play of the tile.'], [
  S('l', 'l', 'Lengte pan', 'Tile length'), S('b', 'b', 'Breedte pan', 'Tile width'), LATH[0], LATH[1], S('dmin', 'b_min', 'Kleinste dekkende breedte', 'Smallest cover'), S('dmax', 'b_max', 'Grootste dekkende breedte', 'Largest cover'),
  S('lat', 'a', 'Latafstand', 'Batten spacing', { role: 'type', minimum: 50, maximum: 500 }), S('dekkend', 'b_d', 'Dekkende breedte', 'Cover', { role: 'type', minimum: 100, maximum: 500 }), LEAST, HEAVY,
  whole('rijen', 'n_r', 'Rijen per dakvlak', 'Rows per slope', 5, 2, 30), whole('kolommen', 'n_k', 'Pannen naast elkaar', 'Tiles side by side', 6, 3, 40), whole('vlakken', 'n_v', 'Dakvlakken', 'Slopes', 2, 1, 2), PITCH(40, 15),
], [node('dak', 'tiledRoof', { lath: 'lat', cover: 'dekkend', rows: 'rijen', columns: 'kolommen', pitch: 'helling', slopes: 'vlakken' }, { material: CONCRETE })], ON_BATTENS.map((m) => ({
  ...type(`Betonpan ${m.name}`, `Concrete tile ${m.name}`, { l: m.length, b: m.width, lmin: m.lath[0], lmax: m.lath[1], dmin: m.cover, dmax: m.cover, lat: middle(m.lath), dekkend: m.cover, dakhelling: m.pitch, g: m.g }, [m.name, m.maker, 'betonpan', 'pannendak', `latafstand ${m.lath.join('-')}`], m.id), shape: { tile: tileOf(m) },
})), `De vorm van de pan, de sluitingen en de hulpstukken zijn vereenvoudigd en zelf getekend naar de hoofdmaten. De plaats van de bovenste lat en van de gootlat en de maten van de nokvorst zijn een eigen voorbeeld. De latafstand en de dakhelling van Neroma zijn een eigen voorbeeld. De latafstand van Horizon is berekend uit het aantal per vierkante meter. Panhaken en ondervorst zijn niet getekend. ${BRANDS}`, read(['monier', ''], 'creaton', ['nelskamp', ''], ['marley', '']));

// ---------------------------------------------------------------- loose slates

/** The same outline a little smaller: the edge of a slate is broken. */
const inset = (loop, d) => { const [cx, cy] = [0, 1].map((k) => (Math.min(...loop.map((p) => p[k])) + Math.max(...loop.map((p) => p[k]))) / 2); const [hx, hy] = [0, 1].map((k) => (Math.max(...loop.map((p) => p[k])) - Math.min(...loop.map((p) => p[k]))) / 2); return loop.map(([x, y]) => [cx + (x - cx) * (1 - d / hx), cy + (y - cy) * (1 - d / hy)]); };
const arcs = (cx, cy, rx, ry, a, b, n) => range(n + 1).map((i) => (a + ((b - a) * i) / n) * RAD).map((p) => [cx + rx * Math.cos(p), cy + ry * Math.sin(p)]);
/** Outlines with the foot at y = 0 and the middle at x = 0. */
const CUTS = {
  recht: (b, l) => rect(-b / 2, b / 2, 0, l),
  hoeken: (b, l, c = b / 5) => [[c - b / 2, 0], [b / 2 - c, 0], [b / 2, c], [b / 2, l], [-b / 2, l], [-b / 2, c]],
  rond: (b, l) => [...arcs(0, b / 2, b / 2, b / 2, 180, 360, 24), [b / 2, l], [-b / 2, l]],
  spits: (b, l) => [[0, 0], [b / 2, b / 2], [b / 2, l], [-b / 2, l], [-b / 2, b / 2]],
  // A scale of the Rhine cover: a round back at the left, a heel at the foot and a straight breast.
  schub: (b, l) => [...arcs(b * 0.02, l * 0.62, b * 0.52, l * 0.62, 180, 270, 14), [b * 0.44, l * 0.06], [b * 0.5, l * 0.2], [b * 0.5, l], [-b * 0.4, l], [-b * 0.5, l * 0.86]],
  boog: (b, l) => [...arcs(b * 0.5 - b * 0.55, l * 0.55, b * 0.45, l * 0.55, 180, 270, 14), [b / 2, 0], [b / 2, l], [-b / 2, l]],
};
const slateParts = (loop, t, holes, broken = 0.8) => numbered([lying([loop, ...holes], 0, t - broken), lying([inset(loop, broken * 1.6), ...holes], t - broken, broken)]);
const holesAt = (b, l) => [hole(-b * 0.27, l * 0.62, 4), hole(b * 0.27, l * 0.62, 4)];
const HOLES = 'De plaats van de gaten is een eigen voorbeeld.';
const slateType = (names, b, l, t, cut, values, words, tint, id, holes = holesAt(b, l)) => ({ ...type(...names, { l, b, t, ...values }, [...words, `${l}x${b}`], id), shape: { parts: slateParts(CUTS[cut](b, l), t, holes) }, colours: { lei: tint } });
const STONE = { blauw: [0.22, 0.24, 0.28, 0.6], grijs: [0.36, 0.38, 0.39, 0.65], groen: [0.33, 0.39, 0.34, 0.65], paars: [0.34, 0.27, 0.31, 0.65] };
const CUT_NAMES = { recht: ['rechthoekig', 'rectangular'], hoeken: ['afgeknipte hoeken', 'clipped corners'], rond: ['ronde voet', 'round foot'], spits: ['spits', 'pointed'], schub: ['schub', 'scale'], boog: ['boogsnede', 'arched cut'] };
const NATURAL = loose('lei-natuursteen', ['Lei, natuursteen', 'Slate, natural'], ['Gekloofde lei van natuursteen met gebroken randen en twee nagelgaten, in de vormen voor dubbele dekking, Rijndekking en sierdekking.', 'Split slate of natural stone with broken edges and two nail holes, in the shapes for a double lap, for Rhine cover and for ornamental cover.'], [LEN, WID, THICK], [node('lei', 'typeParts', {}, { material: 'natuursteen-lei' })], [
  ...[[600, 300], [500, 300], [500, 250], [400, 250], [400, 200], [350, 250], [350, 200], [300, 200]].map(([l, b], i) => ['recht', b, l, i === 2 ? 'groen' : 'blauw']), ['hoeken', 250, 400, 'blauw'], ['hoeken', 200, 300, 'grijs'], ['rond', 250, 400, 'blauw'], ['rond', 200, 300, 'paars'], ['spits', 200, 300, 'blauw'], ['schub', 280, 320, 'blauw'], ['schub', 240, 280, 'blauw'], ['schub', 200, 240, 'grijs'], ['boog', 300, 300, 'blauw'], ['boog', 250, 250, 'grijs'],
].map(([cut, b, l, tint]) => slateType([`Lei ${CUT_NAMES[cut][0]} ${l} x ${b}`, `Slate, ${CUT_NAMES[cut][1]}, ${l} x ${b}`], b, l, 5, cut, {}, ['leisteen', 'daklei', CUT_NAMES[cut][0]], STONE[tint], `${cut}-${l}x${b}`)),
`De formaten zijn gangbaar in de handel; de vorm van de sierleien is een eigen voorbeeld. Natuurleien verschillen onderling in dikte en tint. ${HOLES}`, [from('Baunetz Wissen, Schiefer', 'https://www.baunetzwissen.de/schiefer/fachwissen/deckungsarten/rechteck-doppeldeckung-auf-dem-dach-2373785', 'Gangbare formaten van rechthoekige leien'), from('Rathscheck Schiefer', 'https://www.rathscheck.de/wp-content/uploads/2020/04/Rathscheck_Schiefer_Schieferdaecher.pdf', 'De soorten leidekking')], { material: 'natuursteen-lei' });

/** A square slate that stands on its point, with the corners cut off. */
const diamond = (a, side, foot = 12) => { const h = a * Math.SQRT1_2; const w = Math.min(h - foot, side / 2 - 1.5); return [[-foot, 0], [foot, 0], [w, w - foot], [w, 2 * h - w - foot], [foot, 2 * h - 2 * foot], [-foot, 2 * h - 2 * foot], [-w, 2 * h - w - foot], [-w, w - foot]]; };
const FC = { zwart: [0.13, 0.14, 0.16, 0.55], grijs: [0.45, 0.46, 0.46, 0.65], bruin: [0.32, 0.25, 0.21, 0.6], terracotta: [0.55, 0.3, 0.21, 0.6] };
const [CEDRAL, SVK] = [from('Cedral, brochure leien', 'https://www.cedral.world/siteassets/documents/benelux/eternit_inspirations_leien-nl-012020.pdf', 'De formaten en de dekkingswijzen'), from('SVK, technische bijlage dak- en gevelleien', 'https://a.storyblok.com/f/51041/x/1ad9b21a1d/svk_dak_en_gevelleien_technischebijlage_nl_2020_web.pdf', 'De formaten, de dikte, de overlap en de latafstand')];
const FIBRE = loose('lei-vezelcement', ['Lei, vezelcement', 'Slate, fibre cement'], ['Vlakke lei van vezelcement met voorgeboorde gaten, rechthoekig, met afgeschuinde hoeken of als ruit.', 'Flat slate of fibre cement with drilled holes, rectangular, with clipped corners or as a diamond.'], [LEN, WID, THICK], [node('lei', 'typeParts', {}, { material: 'vezelcement' })], [
  ...[['Ardonit', 'SVK', [[600, 400], [600, 320], [600, 300], [450, 300], [400, 270], [400, 240], [400, 200]]], ['Alterna', 'Cedral', [[600, 400], [600, 320], [600, 300], [450, 320], [400, 270], [800, 400]]]].flatMap(([name, maker, sizes]) => sizes.map(([l, b], i) => slateType([`${name} ${l} x ${b}`, `${name} ${l} x ${b}`], b, l, 4, 'recht', {}, [maker, name, 'kunstlei', 'vezelcementlei'], FC[['zwart', 'zwart', 'grijs', 'zwart', 'bruin'][i % 5]], `${slug(name)}-${l}x${b}`))),
  slateType(['Montana 600 x 300, gekartelde rand', 'Montana 600 x 300, riven edge'], 300, 600, 4, 'recht', {}, ['SVK', 'Montana', 'kunstlei', 'structuur'], FC.zwart, 'montana-600x300'), slateType(['Fasonit 600 x 300, afgeschuinde hoeken', 'Fasonit 600 x 300, clipped corners'], 300, 600, 4, 'hoeken', {}, ['SVK', 'Fasonit', 'kunstlei'], FC.zwart, 'fasonit-600x300'),
  ...[[540, '5'], [460, '10']].map(([across_, c]) => { const loop = diamond(400, across_); const h = Math.max(...loop.map((p) => p[1])); return { ...type(`Ruitlei 400 x 400 x ${c}0`, `Diamond slate 400 x 400 x ${c}0`, { l: cm(h), b: across_ - 3, t: 4 }, ['SVK', 'Cedral', 'ruit', 'losange', `40x40x${c}`], `ruit-400x400x${c}0`), shape: { parts: slateParts(loop, 4, [hole(-28, h * 0.7, 4), hole(28, h * 0.7, 4), hole(0, 14, 4)], 0.4) }, colours: { lei: FC[c === '5' ? 'zwart' : 'terracotta'] } }; }),
].map((t) => (t.id === 'montana-600x300' ? { ...t, shape: { parts: slateParts(jagged(300, 600), 4, holesAt(300, 600), 1.4) } } : t)), `De plaats van de gaten en de vorm van de gekartelde rand zijn een eigen voorbeeld. De lengte en de breedte van een ruitlei zijn gemeten over zijn punten. ${BRANDS}`, [SVK, CEDRAL], { material: 'vezelcement' });
/** A rectangle with a foot and sides that look split; the same every time. */
function jagged(b, l) {
  const off = (i) => 1.5 + 1.5 * Math.sin(i * 2.3) * Math.cos(i * 0.9);
  const [foot, side] = [range(21).map((i) => [-b / 2 + (b * i) / 20, i % 20 ? off(i) : 0]), range(24).map((i) => i + 1)];
  return [...foot, ...side.map((i) => [b / 2 - off(i + 5), (l * i) / 25]), [b / 2, l], [-b / 2, l], ...side.reverse().map((i) => [-b / 2 + off(i + 9), (l * i) / 25])];
}

// ---------------------------------------------------------------- fields of slates

const ROWS = (n = 7) => whole('rijen', 'n_r', 'Rijen', 'Courses', n, 2, 40);
const COLUMNS = (n, dutch = 'Leien naast elkaar', english = 'Slates side by side') => whole('kolommen', 'n_k', dutch, english, n, 2, 40);
/** How many rows of the k-th kind there are when m kinds follow each other. */
const every = (m, k) => `max(0, round((rijen - ${k}) / ${m} + ${m === 2 ? 0.25 : 0.37}))`;
// A slate lies at a small angle: at its foot the one below carries it. Every slate is tilted first and
// repeated along the slope after that, so that all of them lie parallel.
const STEP = '(t + 0.4)';
const TILT = `(${STEP} / lat)`;
const LEAN = `-57.29578 * ${TILT} * (1 - ${TILT} * ${TILT} / 3)`;
const DEEP = `(${TILT} * l)`;

/** The roof below: battens, or boards with a joint; x runs up the slope. */
const support = (wide, run) => [
  pose('latten', { countX: 'if(beschot, 0, rijen)', stepX: 'lat' }, 'dak'), on('latten', box('panlat', ['l - 42', 'l'], [0, wide], [`-${DEEP} - 27`, `-${DEEP}`], WOOD)),
  pose('delen', { countX: `if(beschot, max(1, round((${run}) / 150)), 0)`, stepX: `(${run}) / max(1, round((${run}) / 150))` }, 'dak'), on('delen', box('dakdeel', [1, `(${run}) / max(1, round((${run}) / 150)) - 1`], [0, wide], [`-${DEEP} - 22`, `-${DEEP}`], WOOD)),
  on('dak', box('voetlat', [0, 50], [0, wide], [`-${DEEP} - if(beschot, 0, 27)`, `-${STEP} - ${TILT} * 50 - 0.4`], WOOD)),
];
/** Courses in half bond. `full` and `half` are outlines in x (up the slope) and y; `foot` and `end` those of the first course. */
function courses({ full, half, foot, end }, material) {
  const W = 'kolommen * b';
  const mirrored = (loop) => loop.map(([x, y]) => [x, `b / 2 - (${y})`]).reverse();
  return [
    pose('dak', { lean: 'helling', swing: 90, dx: `${W} / 2` }),
    pose('even', { countX: every(2, 0), stepX: '2 * lat', countY: 'kolommen', stepY: 'b' }, 'dak'), pose('even-lei', { lean: LEAN }, 'even'), on('even-lei', upright('lei', [full], 0, 't', material)),
    pose('oneven', { countX: every(2, 1), stepX: '2 * lat', countY: 'kolommen - 1', stepY: 'b', dx: 'lat', dy: 'b / 2' }, 'dak'), pose('oneven-lei', { lean: LEAN }, 'oneven'), on('oneven-lei', upright('lei-tussen', [full], 0, 't', material)),
    ...[['links', half, 0], ['rechts', mirrored(half), `${W} - b / 2`]].flatMap(([side, loop, dy]) => [pose(`rand-${side}`, { countX: every(2, 1), stepX: '2 * lat', dx: 'lat', dy }, 'dak'), pose(`rand-${side}-lei`, { lean: LEAN }, `rand-${side}`), on(`rand-${side}-lei`, upright(`lei-${side}`, [loop], 0, 't', material))]),
    // The first course hides the joints above the gutter.
    pose('voetrij', { countY: 'kolommen - 1', stepY: 'b', dy: 'b / 2', dz: `-${STEP}` }, 'dak'), pose('voetrij-lei', { lean: LEAN }, 'voetrij'), on('voetrij-lei', upright('lei-voet', [foot], 0, 't', material)),
    ...[['links', end, 0], ['rechts', mirrored(end), `${W} - b / 2`]].flatMap(([side, loop, dy]) => [pose(`voet-${side}`, { dy, dz: `-${STEP}` }, 'dak'), pose(`voet-${side}-lei`, { lean: LEAN }, `voet-${side}`), on(`voet-${side}-lei`, upright(`lei-voet-${side}`, [loop], 0, 't', material))]),
  ].flat(9);
}
const slateNames = ['lei', 'lei-tussen', 'lei-links', 'lei-rechts', 'lei-voet', 'lei-voet-links', 'lei-voet-rechts'];
const painted = (c) => Object.fromEntries(slateNames.map((id) => [id, c]));
const G = 1.5;
const cornered = (l) => [[0, 'max(c, 0.3)'], ['max(c, 0.3)', G], [l, G], [l, `b - ${G}`], ['max(c, 0.3)', `b - ${G}`], [0, 'b - max(c, 0.3)']].map(([x, y]) => [x, y]);
const RECTANGLES = { full: cornered('l'), half: [[0, 0], ['l', 0], ['l', `b / 2 - ${G}`], ['max(c, 0.3)', `b / 2 - ${G}`], [0, 'b / 2 - max(c, 0.3) - 1']].map(([x, y]) => [x, y]).reverse(), foot: [[0, G], ['l - lat', G], ['l - lat', `b - ${G}`], [0, `b - ${G}`]], end: [[0, 0], ['l - lat', 0], ['l - lat', `b / 2 - ${G}`], [0, `b / 2 - ${G}`]] };
const RUN = '(rijen - 1) * lat + l';
const HOOK = [pose('haakrij', { countX: every(2, 0), stepX: '2 * lat', countY: 'kolommen', stepY: 'b', dy: 'b / 2' }, 'dak'), pose('haak-schuin', { lean: LEAN }, 'haakrij'), pose('haakrij-tussen', { countX: every(2, 1), stepX: '2 * lat', countY: 'kolommen - 1', stepY: 'b', dx: 'lat', dy: 'b' }, 'dak'), pose('haak-tussen-schuin', { lean: LEAN }, 'haakrij-tussen')];
const wire = (id) => bar(id, [[16, 't + 1.6'], [-2, 't + 1.6'], [-2, -1.7], ['l - 2 * lat', -1.7]], 2.4, 'staal-rvs', { r: 1.6 });
const DOUBLE = laid('leien-dubbele-dekking', ['Leien, dubbele dekking', 'Slates, double lap'], ['Rechthoekige leien in halfsteensverband, elke lei twee rijen dik over de volgende: de dubbele dekking, in Nederland ook Maasdekking genoemd. Op latten met leihaken of genageld op dakbeschot.', 'Rectangular slates in half bond, each lapping over two courses: the double lap, in the Netherlands also called Maas cover. On battens with slate hooks, or nailed on boarding.'], [
  LEN, WID, THICK, S('lat', 'a', 'Latafstand', 'Batten spacing', { role: 'type', minimum: 80, maximum: 380 }), S('o', 'o', 'Overlap over twee rijen', 'Lap over two courses', { role: 'computed' }), S('c', 'c', 'Afgeschuinde hoek', 'Clipped corner', { minimum: 0 }), LEAST, { name: 'materiaal', kind: 'choice', unit: '1', role: 'type', choices: ['natuursteen-lei', 'vezelcement'], names: T('Materiaal', 'Material') },
  ROWS(7), COLUMNS(5), PITCH(45, 25), yes('beschot', 'beschot', 'Op dakbeschot', 'On boarding'), yes('haken', 'haken', 'Met leihaken', 'With slate hooks'),
].map((p) => (p.name === 'beschot' ? { ...p, default: { boolean: false } } : p)), [
  courses(RECTANGLES, '=').map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { name: 'material', expression: 'materiaal' } : i)) })), support('kolommen * b', RUN),
  HOOK.map((p) => (p.id.startsWith('haakrij') ? { ...p, inputs: p.inputs.map((i) => (i.name === 'countY' ? { ...i, expression: `if(haken, ${i.expression}, 0)` } : i)) } : p)), on('haak-schuin', wire('leihaak')), on('haak-tussen-schuin', wire('leihaak-tussen')),
], [
  ...[[600, 300, 255, 'blauw'], [500, 300, 205, 'blauw'], [500, 250, 205, 'groen'], [400, 250, 160, 'blauw'], [400, 200, 160, 'grijs'], [350, 200, 135, 'blauw'], [300, 200, 110, 'paars']].map(([l, b, lat, tint]) => ({ ...type(`Natuurlei ${l} x ${b}`, `Natural slate ${l} x ${b}`, { l, b, t: 5, lat, c: 0, dakhelling: 40, materiaal: 'natuursteen-lei' }, ['Maasdekking', 'leisteen', 'leidak', `${l}x${b}`], `natuurlei-${l}x${b}`), colours: painted(STONE[tint]) })),
  ...[[600, 400, 255], [600, 320, 255], [600, 300, 255], [450, 300, 180], [400, 270, 155], [400, 240, 155], [400, 200, 155]].map(([l, b, lat], i) => ({ ...type(`Vezelcementlei ${l} x ${b}`, `Fibre cement slate ${l} x ${b}`, { l, b, t: 4, lat, c: 0, dakhelling: 25, materiaal: 'vezelcement' }, ['Maasdekking', 'kunstlei', 'SVK', 'Cedral', `${l}x${b}`], `vezelcementlei-${l}x${b}`), colours: painted(FC[i % 2 ? 'grijs' : 'zwart']) })),
  { ...type('Vezelcementlei 600 x 300, afgeschuinde hoeken', 'Fibre cement slate 600 x 300, clipped corners', { l: 600, b: 300, t: 4, lat: 255, c: 60, dakhelling: 25, materiaal: 'vezelcement' }, ['Fasonit', 'SVK', 'sierdekking'], 'vezelcementlei-hoeken-600x300'), colours: painted(FC.zwart) },
], `De latafstand hoort bij een overlap van ongeveer 80 tot 90 mm; de nodige overlap volgt uit de dakhelling, het formaat en de ligging van het gebouw. De haken, de latten en het beschot zijn een eigen voorbeeld. ${BRANDS}`, [SVK, CEDRAL, from('Baunetz Wissen, Schiefer', 'https://www.baunetzwissen.de/schiefer/fachwissen/deckungsarten/rechteck-doppeldeckung-auf-dem-dach-2373785', 'Gangbare formaten van rechthoekige leien')], { material: 'natuursteen-lei', formulas: [{ parameter: 'o', expression: 'l - 2 * lat' }] });

/** A diamond as wide as b and as high as l, cut off at x = lat for the first course. */
const w = `(b / 2 - ${G})`;
const DIAMONDS = {
  full: [[0, 'b / 2 - 12'], [`${w} - 12`, G], [`l - ${w} + 12`, G], ['l', 'b / 2 - 12'], ['l', 'b / 2 + 12'], [`l - ${w} + 12`, `b - ${G}`], [`${w} - 12`, `b - ${G}`], [0, 'b / 2 + 12']].reverse().map(([x, y]) => [x, y]),
  half: [[0, 0], ['l', 0], ['l', 12], [`l - ${w} + 12`, w], [`${w} - 12`, w], [0, 12]],
  foot: [[0, 'b / 2 - lat - 12'], [`${w} - 12 - lat`, G], [`l - ${w} + 12 - lat`, G], ['l - lat', 'b / 2 - 12'], ['l - lat', 'b / 2 + 12'], [`l - ${w} + 12 - lat`, `b - ${G}`], [`${w} - 12 - lat`, `b - ${G}`], [0, 'b / 2 + lat + 12']].reverse().map(([x, y]) => [x, y]),
  end: [[0, 0], ['l - lat', 0], ['l - lat', 12], [`l - ${w} + 12 - lat`, w], [`${w} - 12 - lat`, w], [0, 'lat + 12']],
};
const LOZENGE = laid('leien-ruitdekking', ['Leien, ruitdekking', 'Slates, diamond cover'], ['Vierkante vezelcementleien op hun punt in enkele dekking, met afgeknipte hoeken, op dakbeschot of latten. Elke rij ligt een halve ruit verschoven.', 'Square fibre cement slates on their point with a single lap and cut corners, on boarding or battens. Every course is shifted by half a diamond.'], [
  S('l', 'l', 'Hoogte over de punten', 'Height over the points'), S('b', 'b', 'Dekkende breedte', 'Cover'), THICK, S('lat', 'a', 'Latafstand', 'Batten spacing'), LEAST, HEAVY, ROWS(7), COLUMNS(4), PITCH(45, 35), yes('beschot', 'beschot', 'Op dakbeschot', 'On boarding'),
], [courses(DIAMONDS, 'vezelcement'), support('kolommen * b', RUN)], [[540, 226, 11, '5', 'zwart'], [460, 194, 14.7, '10', 'terracotta']].map(([b, lat, g, c, tint]) => ({ ...type(`Ruitdekking 400 x 400 x ${c}0`, `Diamond cover 400 x 400 x ${c}0`, { l: 541.7, b, t: 4, lat, dakhelling: 35, g }, ['losange', 'ruitleien', 'SVK', 'Cedral', 'kunstlei'], `ruit-400x400x${c}0`), colours: painted(FC[tint]) })),
`De dekkende breedte is berekend uit de latafstand en het aantal per vierkante meter. De stormhaak in de punt, de latten en het beschot zijn vereenvoudigd of weggelaten. ${BRANDS}`, [SVK, CEDRAL], { material: 'vezelcement' });

/** What lies within a rectangle of an outline without deep hollows. */
const within = (loop, [x0, x1, y0, y1]) => [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]].reduce((points, [k, edge, s]) => points.flatMap((p, i) => {
  const q = points[(i + 1) % points.length];
  const [a, b] = [(p[k] - edge) * s >= 0, (q[k] - edge) * s >= 0];
  const f = (edge - p[k]) / (q[k] - p[k]);
  return [...(a ? [p] : []), ...(a !== b ? [[p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]] : [])];
}), loop);
const areaOf = (loop) => loop.reduce((sum, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return sum + (x * v - u * y) / 2; }, 0);
/**
 * Rhine cover: scales in courses that climb to the right. Every slate lies in one plane that falls
 * away from the next slate and from the course above, so that all of them lap without cutting.
 * x runs up the slope and y to the left.
 */
function rhine(b, l, t, W, H, climb = 22) {
  const [ca, sa] = [Math.cos(climb * RAD), Math.sin(climb * RAD)];
  // Along the course and across it, as places on the roof.
  const place = (u, v) => [u * sa + v * ca, -(u * ca - v * sa)];
  const [a, c] = [b * 0.68, l * 0.62];
  const shape = CUTS.schub(b, l).map(([u, v]) => [u + b / 2, v]);
  // One slate thickness along the course, two between the courses.
  const step = t + 0.6;
  const [ga, gc] = [step / a, (2 * step) / c];
  const [gx, gy] = place(ga, gc);
  const [tilt, way] = [Math.atan(Math.hypot(gx, gy)) / RAD, Math.atan2(gy, gx)];
  const parts = [];
  let low = 0;
  for (let j = -Math.ceil((W * sa) / c / ca) - 3; j * c * ca < H + W; j += 1) for (let i = -30; i < 60; i += 1) {
    const [px, py] = place(i * a + (j % 2) * a * 0.35, j * c);
    if (px > H + l || px < -2 * l || py < -W - 2 * b || py > 2 * b) continue;
    const loop = within(shape.map(([u, v]) => { const [x, y] = place(u, v); return [x + px, y + py]; }), [0, H, -W, 0]);
    if (loop.length < 3 || Math.abs(areaOf(loop)) < 250) continue;
    // The outline is given along the way in which the slate falls.
    const own = clean(loop.map(([x, y]) => { const [p, q] = [x - px, y - py]; low = Math.min(low, -(p * gx + q * gy)); return [p * Math.cos(way) + q * Math.sin(way), q * Math.cos(way) - p * Math.sin(way)]; }));
    parts.push({ axis: 'z', from: 0, length: t, loops: [areaOf(own) > 0 ? own : [...own].reverse()], aim: [cm(-tilt), cm(way / RAD)], move: [cm(px), cm(py), 0] });
  }
  return { parts: numbered(parts), low: cm(-low + 0.5) };
}
const RHINE = laid('leien-rijndekking', ['Leien, Rijndekking', 'Slates, Rhine cover'], ['Schubvormige leien in rijen die schuin over het dakvlak oplopen, genageld op dakbeschot. Elke lei ligt met zijn ronde rug over de vorige en met zijn voet over de rij eronder.', 'Scale shaped slates in courses that climb across the slope, nailed on boarding. Each slate lies with its round back over the one before and with its foot over the course below.'], [
  LEN, WID, THICK, S('B', 'B', 'Breedte van het vak', 'Width of the field'), S('H', 'H', 'Lengte van het vak langs het dak', 'Length of the field along the slope'), S('k', 'k', 'Hoogte onder de leien', 'Height below the slates'), LEAST, PITCH(50, 25),
], [pose('dak', { lean: 'helling', swing: 90, dx: '-B / 2' }), on('dak', node('lei', 'typeParts', {}, { material: 'natuursteen-lei' })), pose('dakvlak', { dy: '-B' }, 'dak'), pose('delen', { countX: 'round(H / 150)', stepX: 'H / round(H / 150)' }, 'dakvlak'), on('delen', box('dakdeel', [1, 'H / round(H / 150) - 1'], [0, 'B'], ['-k - 22', '-k'], WOOD))],
[[320, 280, 'blauw'], [280, 240, 'blauw'], [240, 200, 'grijs'], [200, 160, 'groen']].map(([l, b, tint]) => { const { parts, low } = rhine(b, l, 5, 1500, 1500); return { ...type(`Schubleien ${l} x ${b}`, `Scale slates ${l} x ${b}`, { l, b, t: 5, B: 1500, H: 1500, k: low, dakhelling: 25 }, ['schubdekking', 'Oudduitse dekking', 'leidak', `${l}x${b}`], `schub-${l}x${b}`), shape: { parts }, colours: { lei: STONE[tint] } }; }),
'De vorm van de lei, de overlap en de hoek van de rijen zijn een eigen voorbeeld. In het werk worden de leien naar de nok toe kleiner; hier hebben alle leien van een vak een maat. De voetrij en de randleien zijn vlak afgesneden.', [from('Stichting ERM, infoblad historisch leidak', 'https://www.stichtingerm.nl/doc/infobladen/Infoblad%20URL%204010.pdf', 'Het onderscheid tussen Maasdekking en Rijndekking'), from('Rathscheck Schiefer', 'https://www.rathscheck.de/wp-content/uploads/2020/04/Rathscheck_Schiefer_Schieferdaecher.pdf', 'De soorten leidekking')], { material: 'natuursteen-lei' });

// ---------------------------------------------------------------- wood shingles

const TIMBERS = { ceder: ['hout-red-cedar', [0.6, 0.37, 0.24, 0.75]], vergrijsd: ['hout-red-cedar', [0.55, 0.54, 0.51, 0.85]], eiken: ['hout-eiken', [0.62, 0.5, 0.34, 0.75]], lariks: ['hout-lariks', [0.68, 0.47, 0.29, 0.75]] };
const TIMBER = { name: 'materiaal', kind: 'choice', unit: '1', role: 'type', choices: ['hout-red-cedar', 'hout-eiken', 'hout-lariks'], names: T('Materiaal', 'Material') };
const BUTT = [S('t', 't', 'Dikte aan de voet', 'Thickness at the butt'), S('t2', 't_2', 'Dikte aan de kop', 'Thickness at the head')];
const BOND = [S('lat', 'a', 'Latafstand', 'Batten spacing', { role: 'type', minimum: 80, maximum: 260 })];
/** A split face has grooves along the grain, drawn as staves that differ a little; a sawn one is smooth. */
function shake(b, l, t, t2, split) {
  const n = split ? Math.max(4, Math.round(b / 14)) : 1;
  const off = (i) => (split ? 1.5 * Math.sin(i * 1.9) + 1.1 * Math.cos(i * 3.1) : 0);
  return numbered(range(n).map((i) => across([[0, 0], [l, 0], [l, t2 + off(i) * 0.5], [0, t + off(i)]], -b / 2 + (b * i) / n, b / n)));
}
const WOODEN = [
  ['Gezaagde shingle', 'Sawn shingle', 400, 10, 2, 125, 'ceder', false, 'ceder'], ['Gezaagde shingle', 'Sawn shingle', 450, 11, 2, 140, 'vergrijsd', false, 'ceder'], ['Gezaagde shingle', 'Sawn shingle', 600, 13, 2, 190, 'ceder', false, 'ceder'], ['Gekloofde shake', 'Split shake', 450, 16, 5, 140, 'ceder', true, 'ceder'], ['Gekloofde shake', 'Split shake', 600, 19, 5, 190, 'vergrijsd', true, 'ceder'],
  ['Gezaagde shingle', 'Sawn shingle', 400, 10, 2, 125, 'eiken', false, 'eiken'], ['Gekloofde spaan', 'Split shake', 500, 16, 5, 155, 'eiken', true, 'eiken'], ['Gezaagde shingle', 'Sawn shingle', 400, 10, 2, 125, 'lariks', false, 'lariks'],
];
const EN_WOOD = { ceder: 'cedar', eiken: 'oak', lariks: 'larch' };
const CEDAR = [from('Marley, cedar shingles and shakes', 'https://www.marley.co.uk/shingles-and-shakes', 'De lengte, de breedtes en de dikte van shingles van red cedar'), from('Cedar Shake and Shingle Bureau', 'https://www.cedarbureau.org/wp-content/uploads/2020/04/Prod-specification-guide.pdf', 'De drie lagen en de grootste zichtbare lengte')];
const WOOD_NOTE = 'De lengte van 400, 450 en 600 mm in red cedar is gangbaar; de maten in eiken en lariks, de dikte van de shakes en de tekening van de kloofvlakken zijn een eigen voorbeeld. Hout vergrijst buiten.';
const SHINGLE = loose('shingle-hout', ['Houten shingle', 'Wood shingle'], ['Dun, taps plankje van duurzaam hout voor dak en gevel, gezaagd met een glad vlak of gekloofd met een ruw vlak.', 'Thin tapered piece of durable wood for roofs and walls, sawn with a smooth face or split with a rough one.'], [LEN, S('b', 'b', 'Breedte', 'Width'), ...BUTT, TIMBER], [node('shingle', 'typeParts', { material: 'materiaal' })], WOODEN.flatMap(([dutch, english, l, t, t2, , paint, split, kind]) => (kind === 'ceder' ? [100, 180, 300] : [120]).map((b) => ({ ...type(`${dutch} ${kind} ${l} x ${b}`, `${english}, ${EN_WOOD[kind]}, ${l} x ${b}`, { l, b, t, t2, materiaal: TIMBERS[paint][0] }, ['houten dakspaan', 'dakleitje hout', kind, split ? 'shake' : 'shingle', `${l}x${b}`], `${split ? 'shake' : 'shingle'}-${kind}-${l}x${b}`), shape: { parts: shake(b, l, t, t2, split) }, colours: { shingle: TIMBERS[paint][1] } }))), WOOD_NOTE, CEDAR, { material: 'hout-red-cedar' });

// Four courses with their own widths, each together one module wide; no joint lies above another.
const MODULE = 900;
const WIDTHS = [[150, 210, 95, 180, 125, 140], [105, 160, 190, 120, 210, 115], [185, 125, 165, 95, 150, 180], [120, 185, 100, 215, 130, 150]];
const WTILT = '((t - (t - t2) * lat / l + 0.4) / lat)';
const WLEAN = `-57.29578 * ${WTILT} * (1 - ${WTILT} * ${WTILT} / 3)`;
const WDEEP = `(${WTILT} * l)`;
const wedge = (id, [y0, y1], short) => facing(id, [short ? [[0, 0], ['l - lat', 0], ['l - lat', `t - (t - t2) * (l - lat) / l`], [0, 't']] : [[0, 0], ['l', 0], ['l', 't2'], [0, 't']]], y0, y1 - y0, '=').map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { name: 'material', expression: 'materiaal' } : i)) }));
const edges = (widths) => widths.map((v, i) => [widths.slice(0, i).reduce((a, b) => a + b, 0) + 2, widths.slice(0, i + 1).reduce((a, b) => a + b, 0) - 2]);
const WOODROOF = laid('shingles-hout', ['Houten shingles, drie lagen', 'Wood shingles, three layers'], ['Dak van taps gezaagde shingles of gekloofde shakes in wisselende breedten op latten. De latafstand is minder dan een derde van de lengte, zodat overal drie lagen liggen.', 'Roof of tapered sawn shingles or split shakes in random widths on battens. The spacing is less than a third of the length, so that three layers lie everywhere.'], [
  LEN, ...BUTT, ...BOND, TIMBER, LEAST, ROWS(8), whole('kolommen', 'n_k', 'Vakken van 900 mm', 'Bays of 900 mm', 2, 1, 12), PITCH(40, 14),
], [
  pose('dak', { lean: 'helling', swing: 90, dx: `kolommen * ${MODULE} / 2` }),
  WIDTHS.map((widths, k) => [pose(`rij-${k + 1}`, { countX: every(4, k), stepX: '4 * lat', countY: 'kolommen', stepY: MODULE, dx: `${k} * lat` }, 'dak'), pose(`rij-${k + 1}-schuin`, { lean: WLEAN }, `rij-${k + 1}`), on(`rij-${k + 1}-schuin`, edges(widths).map((e, i) => wedge(`shingle-${k * 6 + i + 1}`, e)))]),
  // A double first course at the eaves.
  pose('voetrij', { countY: 'kolommen', stepY: MODULE, dz: `-${WTILT} * lat` }, 'dak'), pose('voetrij-schuin', { lean: WLEAN }, 'voetrij'), on('voetrij-schuin', edges(WIDTHS[3]).map((e, i) => wedge(`shingle-${i + 30}`, e, true))),
  pose('latten', { countX: 'rijen', stepX: 'lat' }, 'dak'), on('latten', box('panlat', ['l - 50', 'l'], [0, `kolommen * ${MODULE}`], [`-${WDEEP} - 25`, `-${WDEEP}`], WOOD)),
  on('dak', box('voetlat', [0, 45], [0, `kolommen * ${MODULE}`], [`-${WDEEP} - 25`, `-${WTILT} * (lat + 45) - 0.4`], WOOD)),
], WOODEN.map(([dutch, english, l, t, t2, lat, paint, split, kind]) => ({ ...type(`${dutch} ${kind} ${l}`, `${english}, ${EN_WOOD[kind]}, ${l}`, { l, t, t2, lat, dakhelling: split ? 18 : 14, materiaal: TIMBERS[paint][0] }, ['houten dak', 'dakspanen', kind, split ? 'shake' : 'shingle', `${l}`], `${split ? 'shake' : 'shingle'}-${kind}-${l}`), colours: { shingle: TIMBERS[paint][1] } })), `${WOOD_NOTE} Bij een flauwe helling is de zichtbare lengte kleiner. De kleinste dakhelling, de latten en de tussenlagen onder shakes zijn een eigen voorbeeld of niet getekend.`, CEDAR, { material: 'hout-red-cedar' });

// ---------------------------------------------------------------- bitumen shingles

/** One tab, from its foot at y = 0 to where the slot ends; x runs from 0 over its width. */
const TABS = {
  recht: (p, h) => [[4, 0], [p - 4, 0], [p - 4, h]], bever: (p, h) => [[3, h * 0.55], ...arcs(p / 2, h * 0.55, p / 2 - 3, h * 0.55, 180, 360, 14).slice(1), [p - 3, h]],
  zeshoek: (p, h) => [[p * 0.25, 0], [p * 0.75, 0], [p - 1, h]], ruit: (p, h) => [[p * 0.46, 0], [p * 0.54, 0], [p - 1, h]],
};
const strip_ = (tab, p, h, L, l) => {
  const n = Math.round(L / p);
  // Between two tabs the slot has a flat end; at both ends of the strip it is half as wide.
  const points = range(n).flatMap((i) => [[i * p + (tab === 'recht' ? 4 : tab === 'bever' ? 3 : 1), h], ...TABS[tab](p, h).map(([x, y]) => [i * p + x, y])]);
  return [...points, [L, h], [L, l], [0, l], [0, h]];
};
const FELT = { zwart: [0.13, 0.13, 0.14, 0.95], rood: [0.42, 0.2, 0.16, 0.95], groen: [0.2, 0.29, 0.22, 0.95], bruin: [0.32, 0.23, 0.18, 0.95], grijs: [0.38, 0.39, 0.4, 0.95] };
const TAB_NAMES = { recht: ['rechthoekig', 'rectangular'], bever: ['beverstaart', 'beaver tail'], zeshoek: ['zeshoek', 'hexagonal'], ruit: ['ruit', 'diamond'] };
/** [tab, maker, model, length, height, width of a tab, visible, thickness, pitch, weight, colour, sizes of the maker] */
const STRIPS = [
  ['recht', 'Onduline', 'Bardoline Classic', 1000, 340, 250, 145, 3, 12.5, 9.4, 'zwart'], ['bever', 'Onduline', 'Bardoline Classic', 1000, 340, 1000 / 5.5, 145, 3, 12.5, 9.4, 'rood'],
  ['recht', '', '', 1000, 336, 1000 / 3, 143, 3, 15, 9.5, 'grijs'], ['bever', '', '', 1000, 336, 200, 143, 3, 15, 9.5, 'bruin'], ['zeshoek', '', '', 1000, 318, 1000 / 3, 140, 3, 15, 8.5, 'groen'], ['ruit', '', '', 1000, 318, 1000 / 3, 140, 3, 15, 8.5, 'zwart'],
].map(([tab, maker, name, L, l, p, zicht, t, pitch, g, tint]) => ({ tab, maker, name, L, l, p: tab === 'bever' && maker ? 1000 / 5 : p, zicht, t, pitch, g, tint, id: [slug(name), TAB_NAMES[tab][0], `${L}x${l}`].filter(Boolean).join('-') }));
const STRIP_SIZES = [S('L', 'L', 'Lengte van de strook', 'Length of the strip'), S('l', 'l', 'Hoogte van de strook', 'Height of the strip'), S('p', 'p', 'Breedte van een lip', 'Width of a tab'), S('zicht', 'a', 'Zichtbare hoogte', 'Visible height'), THICK, LEAST, HEAVY];
const stripValues = (s) => ({ L: s.L, l: s.l, p: cm(s.p), zicht: s.zicht, t: s.t, dakhelling: s.pitch, g: s.g });
const stripType = (s) => type(`${s.name || 'Shingle'} ${TAB_NAMES[s.tab][0]} ${s.L} x ${s.l}`, `${s.name || 'Shingle'}, ${TAB_NAMES[s.tab][1]}, ${s.L} x ${s.l}`, stripValues(s), ['dakshingle', 'asfaltshingle', TAB_NAMES[s.tab][0], ...(s.maker ? [s.maker] : [])], s.id);
const FELT_NOTE = `De shingles met een merknaam hebben de maten van de fabrikant; de breedte van hun lippen is daarop afgerond. De andere shingles hebben gangbare maten als eigen voorbeeld. ${BRANDS}`;
const FELT_SOURCES = [from('Onduline, Bardoline Classic', 'https://uk.onduline.com/sites/onduline_uk/files/2022-03/bardoline-classic-rectangular-tds-2021.pdf', 'De maten, de zichtbare hoogte en het gewicht'), from('IKO, bitumen shingles', 'https://www.iko.eu/en/product/1', 'De gangbare maat van een strook')];
const FELT_ONE = loose('shingle-bitumen', ['Bitumen shingle', 'Bitumen shingle'], ['Strook van bitumen met steenslag en drie tot vijf lippen, met een kleefband boven de sleuven.', 'Strip of bitumen with mineral grit and three to five tabs, with a line of adhesive above the slots.'], STRIP_SIZES, [node('shingle', 'typeParts', {}, { material: 'bitumen' })], STRIPS.map((s) => ({ ...stripType(s), shape: { parts: numbered([lying([strip_(s.tab, s.p, s.zicht - 5, s.L, s.l).map(([x, y]) => [x - s.L / 2, y])], 0, s.t), ...range(Math.round(s.L / 90)).map((i) => lying([rect(-s.L / 2 + i * 90 + 10, -s.L / 2 + i * 90 + 70, s.zicht + 12, s.zicht + 24)], s.t, 0.8))]) }, colours: { shingle: FELT[s.tint] } })), FELT_NOTE, FELT_SOURCES, { material: 'bitumen' });

/** Two courses, the second shifted by half a tab and cut flush at both ends. */
function pair({ tab, L, l, p, zicht, t }, count) {
  const W = L * count;
  const lean = Math.atan((t + 0.3) / zicht) / RAD;
  const parts = [];
  for (const row of [0, 1]) for (let i = -1; i <= count; i += 1) {
    const x = i * L + (row ? p / 2 : 0);
    const loop = clean(clipped(strip_(tab, p, zicht - 5, L - 1, l), x, W));
    // Up the slope is x here, and y runs to the left.
    if (loop.length > 2 && Math.abs(areaOf(loop)) > 50) parts.push({ axis: 'z', from: 0, length: t, loops: [loop.map(([a, b]) => [b, -a])], aim: [cm(-lean), 0], move: [row * zicht, 0, 0] });
  }
  return numbered(parts);
}
const clipped = (loop, x, W) => within(loop.map(([a, b]) => [a + x, b]), [0, W, -1, 1e4]);
const FTILT = '((t + 0.3) / zicht)';
const FELT_ROOF = laid('shingles-bitumen', ['Bitumen shingles op beschot', 'Bitumen shingles on boarding'], ['Dakvlak van bitumen shingles in halfverband op plaatmateriaal met een onderlaag, met een omgekeerde beginstrook aan de voet.', 'Roof slope of bitumen shingles in half bond on sheathing with an underlay, with a starter strip at the eaves.'], [...STRIP_SIZES, S('B', 'B', 'Breedte van het vak', 'Width of the field'), whole('rijen', 'n_p', 'Paren rijen', 'Pairs of courses', 4, 1, 30), PITCH(30, 12)], [
  pose('dak', { lean: 'helling', swing: 90, dx: '-B / 2' }), pose('paren', { countX: 'rijen', stepX: '2 * zicht' }, 'dak'), on('paren', node('shingle', 'typeParts', {}, { material: 'bitumen' })),
  pose('vlak', { dy: '-B' }, 'dak'), pose('begin', { dz: '-t - 0.3' }, 'vlak'), pose('begin-schuin', { lean: `-57.29578 * ${FTILT}` }, 'begin'), on('begin-schuin', box('beginstrook', [0, 'l - zicht'], [0, 'B'], [0, 't'], 'bitumen')),
  on('vlak', box('onderlaag', [0, '(2 * rijen - 1) * zicht + l'], [0, 'B'], [`-${FTILT} * l - 2`, `-${FTILT} * l`], 'bitumen'), box('plaat', [0, '(2 * rijen - 1) * zicht + l'], [0, 'B'], [`-${FTILT} * l - 20`, `-${FTILT} * l - 2`], 'hout-plaatmateriaal-multiplex')),
], STRIPS.map((s) => ({ ...stripType(s), values: { ...stripValues(s), B: 2 * s.L }, shape: { parts: pair(s, 2) }, colours: { shingle: FELT[s.tint], beginstrook: FELT[s.tint] } })), `${FELT_NOTE} De onderlaag en de plaat zijn een eigen voorbeeld.`, FELT_SOURCES, { material: 'bitumen' });

// ---------------------------------------------------------------- metal tiles

/** A thin sheet over a line z(x), as an outline across the tile. */
const skin = (z, x0, x1, n, t, dz = 0) => { const xs = range(n + 1).map((i) => x0 + ((x1 - x0) * i) / n); const up_ = (x) => t * Math.hypot(1, z(x + 0.5) - z(x - 0.5)); return [...xs.map((x) => [x, z(x) + dz]), ...[...xs].reverse().map((x) => [x, z(x) + dz + up_(x)])]; };
/** An upright band that closes the height between two lines. */
const face = (z, x0, x1, n, low, high) => { const xs = range(n + 1).map((i) => x0 + ((x1 - x0) * i) / n); return [...xs.map((x) => [x, z(x) + low]), ...[...xs].reverse().map((x) => [x, z(x) + high])]; };
const GRIT = { antraciet: [0.2, 0.21, 0.22, 0.95], rood: [0.5, 0.23, 0.16, 0.95], bruin: [0.32, 0.22, 0.17, 0.95], zwart: [0.1, 0.1, 0.105, 0.9], bont: [0.4, 0.33, 0.28, 0.95] };
/** [model, width, length, cover, lath, pitch, weight, line, colour] */
const PANELS = [
  ['Bond', 1330, 415, 1270, 370, 10, 6.4, 'antraciet', (x) => 18 * through([[0, 1], [0.1, 1], [0.24, 0.12], [0.5, 0], [0.76, 0.12], [0.9, 1], [1, 1]])((((x / 158.75) % 1) + 1) % 1)], ['Roman', 1290, 415, 1215, 370, 10, 6.6, 'rood', (x) => 46 * Math.max(0, Math.cos(((((x / 202.5) % 1) + 1) % 1 - 0.5) * 2 * Math.PI * 0.72)) ** 0.7],
  ['Mistral', 1310, 420, 1235, 370, 10, 6.5, 'bruin', (x) => 15 * (1 + Math.cos((2 * Math.PI * x) / 176.43))], ['Viksen', 1325, 430, 1260, 370, 15, 6.4, 'bont', (x) => { const u = (((x / 420) % 1) + 1) % 1; const k = [0.17, 0.4, 0.55, 0.8].findIndex((e) => u < e); const d = Math.min(...[0, 0.17, 0.4, 0.55, 0.8, 1].map((e) => Math.abs(u - e))); return d < 0.012 ? 0 : [6, 4, 7, 5, 6][k < 0 ? 4 : k] + 0.9 * Math.sin(x / 7); }],
  ['Shingle', 1345, 295, 1245, 250, 16, 6.4, 'zwart', (x) => { const u = (((x / 311.25) % 1) + 1) % 1; return Math.min(u, 1 - u) < 0.008 ? 0 : 4; }],
];
const pressed = ([, width, length, , lath, , , , z], t = 0.41) => {
  const n = 260;
  const drop = 22;
  const ends = [-width / 2, width / 2, n];
  return numbered([
    up(skin(z, ...ends, t, drop), 0, lath), up([[-width / 2, 0], [width / 2, 0], ...skin(z, ...ends, t, drop).slice(n + 1)], 0, 0.6), up(rect(-width / 2, width / 2, 0, 0.6), 0, 12),
    // The head stands up behind the panel above and is nailed on the batten.
    up(face(z, ...ends, drop, drop + 24), lath, 0.6), up(skin(z, ...ends, t, drop + 24), lath, length - lath),
  ]);
};
const PANEL = loose('dakpan-staal-paneel', ['Stalen dakpanpaneel', 'Steel roof tile panel'], ['Geperst stalen paneel met de vorm van een rij dakpannen, een neergezette voorrand en een opstaande achterrand, afgewerkt met steengranulaat. Wordt op panlatten geschroefd.', 'Pressed steel panel in the shape of a row of tiles, with a turned down front and an upright back, finished with stone granules. It is screwed on battens.'], [S('b', 'b', 'Breedte paneel', 'Panel width'), S('l', 'l', 'Lengte paneel', 'Panel length'), THICK, ...LATH, COVER, LEAST, HEAVY], [node('paneel', 'typeParts', {}, { material: 'staal-gelakt' })], PANELS.map((p) => ({ ...type(`Dakpanpaneel ${p[0]}`, `Tile panel ${p[0]}`, { b: p[1], l: p[2], t: 0.41, lmin: p[4], lmax: p[4], lat: p[4], dekkend: p[3], dakhelling: p[5], g: p[6] }, [`Metrotile ${p[0]}`, 'stalen dakpan', 'granulaat', `${p[1]}x${p[2]}`], slug(p[0])), shape: { parts: pressed(p) }, colours: { paneel: GRIT[p[7]] } })), `De hoogte en de vorm van het profiel zijn een eigen voorbeeld bij de maten van het paneel. ${BRANDS}`, [from('Metrotile, brochure stalen dakpannen', 'https://utiliteit.bouwimpex.nl/wp-content/uploads/2023/03/Brochure-Metrotile-Utiliteit-web.pdf', 'De maten van het paneel, de staaldikte, het gewicht en de kleinste dakhelling')], { material: 'staal-gelakt' });

/** One tile length of a sheet: it falls towards its head, and a small face closes the step. */
const sheetStep = (z, width, step, rise, t) => { const lean = Math.atan(rise / step) / RAD; const ends = [-width / 2, width / 2, 150]; return numbered([up(skin(z, ...ends, t), 0, step / Math.cos(lean * RAD), { lean, z: rise }), up(face(z, ...ends, 0, rise + t), 0, 0.7)]); };
const wave6 = (h, p) => (x) => h * ((1 + Math.cos((2 * Math.PI * x) / p)) / 2) ** 1.25;
const LONG = loose('dakpanplaat-staal', ['Dakpanplaat, staal', 'Tile effect sheet, steel'], ['Stalen plaat over de hele lengte van het dakvlak, met golven en met een sprong per panlat, zodat het vlak op dakpannen lijkt.', 'Steel sheet over the whole length of the slope, with waves and a step at every batten, so that it looks like roof tiles.'], [S('b', 'b', 'Breedte plaat', 'Sheet width'), COVER, S('h', 'h', 'Hoogte van de golf', 'Height of the wave'), S('p', 'p', 'Breedte van een golf', 'Width of a wave'), S('r', 'r', 'Hoogte van de sprong', 'Height of the step'), THICK, ...LATH, LEAST, whole('n', 'n', 'Aantal panlengten', 'Number of tile lengths', 6, 3, 24), S('L', 'L', 'Lengte plaat', 'Sheet length', { role: 'computed' }), HEAVY], [pose('plaats', { countY: 'n', stepY: 'lat' }), on('plaats', node('plaat', 'typeParts', {}, { material: 'staal-gelakt' })), node('schroefrij', 'pose', { countX: 'round(dekkend / p)', stepX: 'p', dx: '-dekkend / 2 + p / 2', countY: 'n', stepY: 'lat', dy: 40, dz: 'r - 40 * r / lat' }), on('schroefrij', node('schroef', 'turnUp', { section: [[0.5, 0], [0.5, 7], [2, 7], [2.5, 4.5], [7, 4.2], [7, 0]] }, { material: 'staal-rvs' }))], [
  [1180, 1100, 24, 183.33, 'JI 24-183-1100', 'JI', 8, 5, 'antraciet'], [1180, 1100, 24, 183.33, 'JI 24-183-1100, terracotta', 'JI', 8, 5, 'rood'], [1140, 1060, 30, 212, 'Dakpanplaat 30-212-1060', '', 10, 5, 'zwart'], [1090, 1000, 40, 250, 'Dakpanplaat 40-250-1000', '', 10, 5.4, 'bruin'],
].map(([b, dekkend, h, p, name, maker, dakhelling, g, tint]) => ({ ...type(name.startsWith('JI') ? `Dakpanplaat ${name}` : name, name.startsWith('JI') ? `Tile effect sheet ${name}` : name.replace('Dakpanplaat', 'Tile effect sheet'), { b, dekkend, h, p, r: 15, t: 0.6, lmin: 350, lmax: 350, lat: 350, dakhelling, g }, ['dakpanprofielplaat', 'stalen dakpanplaat', ...(maker ? [maker] : [])], slug(name)), shape: { parts: sheetStep(wave6(h, p), b, 350, 15, 0.6) }, colours: { plaat: GRIT[tint].slice(0, 3).concat(0.4) } })), `De plaat met een merknaam heeft de maten van de fabrikant; de hoogte van de sprong en de dikte zijn een eigen voorbeeld. De andere platen hebben eigen maten. ${BRANDS}`, [from('JI, dakpanplaat 24-183-1100', 'https://cdn.nimbu.io/s/voqumfg/channelentries/lrnnnoa/files/TF_JI-Dakpanplaat.pdf', 'De breedte, de golf, de latafstand, het gewicht en de kleinste dakhelling')], { material: 'staal-gelakt', formulas: [{ parameter: 'L', expression: 'n * lat' }] });

/** Folds along the edges: `down` hooks under the tile below, `out` lies open for the next one. */
const DOWN = [[0, 0], [-1.5, -1.5], [-1.5, -8], [0, -9.5], [13, -9.5]];
const OPEN = [[0, 0], [1.5, 1.5], [1.5, 5], [0, 6.5], [-14, 6.5]];
const bent = (path, t) => clean(sheetOutline(path, t));
const against = (loop) => (areaOf(loop) > 0 ? loop : [...loop].reverse());
function metalTile(width, length, line, t) {
  const n = line ? 120 : 1;
  const z = (x) => 10 + (line ? line(x + width / 2) : 0);
  return [
    up(skin(z, -width / 2, width / 2, n, t), 0, length), ...(line ? [up([[-width / 2, 9.5], [width / 2, 9.5], ...skin(z, -width / 2, width / 2, n, t).slice(n + 1)], 0, 0.6)] : []),
    across(against(bent(DOWN, t).map(([y, h]) => [y, h + 10 + t / 2])), -width / 2 + 3, width - 18), across(against(bent(OPEN, t).map(([y, h]) => [length + y, h + 10 + t / 2])), -width / 2 + 16, width - 18),
    up(against(bent(DOWN, t).map(([x, h]) => [width / 2 - x, h + 10 + t / 2])), 3, length - 18), up(against(bent(OPEN, t).map(([x, h]) => [-width / 2 - x, h + 10 + t / 2])), 16, length - 18),
  ];
}
/** The same square tile standing on its point. */
const onPoint = (parts, a) => parts.map((p) => { const [x, y] = p.move ?? [0, 0]; const c = Math.SQRT1_2; const [u, v] = [x, y].map((k) => k); return { ...p, aim: [p.aim?.[0] ?? 0, (p.aim?.[1] ?? 0) + 45], move: [cm((u - v) * c - 0), cm((u + v) * c + a * c), p.move?.[2] ?? 0] }; });
const bead = (...at) => (x) => Math.max(0, ...at.map(([c, half, h]) => h * ease((half - Math.abs(x - c)) / (half * 0.6))));
const creased = (points) => (x) => { const i = Math.max(1, points.findIndex(([a]) => a >= x)); const [[a, p], [b, q]] = [points[i - 1], points[i]]; return p + ((q - p) * (Math.min(Math.max(x, a), b) - a)) / (b - a); };
const COATED = { antraciet: [0.2, 0.22, 0.24, 0.45], rood: [0.5, 0.18, 0.13, 0.45], bruin: [0.3, 0.2, 0.15, 0.45], zilver: [0.7, 0.71, 0.72, 0.4], groen: [0.36, 0.5, 0.42, 0.5] };
const ALU = [
  ['Dakpan 600 x 420', 'Roof tile 600 x 420', 600, 420, 12, 2.3, 4, bead([75, 20, 7], [225, 20, 7], [375, 20, 7], [525, 20, 7]), 'antraciet', 'dakpan-600x420'], ['Dakpan R.16 700 x 420', 'Roof tile R.16 700 x 420', 700, 420, 17, 2.5, 3.4, creased([[0, 0], [90, 5], [230, 0], [330, 6], [520, 0], [610, 5], [700, 0]]), 'bruin', 'r16-700x420'],
  ['Dakshingle 420 x 240', 'Roof shingle 420 x 240', 420, 240, 25, 2.5, 10, null, 'rood', 'shingle-420x240'], ['Dakshingle DS.19 480 x 262', 'Roof shingle DS.19 480 x 262', 480, 262, 17, 2.75, 8, null, 'zilver', 'ds19-480x262'],
];
const METAL = loose('dakpan-aluminium', ['Aluminium dakpan', 'Aluminium roof tile'], ['Licht dakelement van gelakt aluminium met felsranden aan alle zijden, die in elkaar haken. Als dakpan, shingle of ruit, met klangen op dakbeschot vastgezet.', 'Light roofing element of coated aluminium with folded edges all round that hook into each other. As a tile, a shingle or a diamond, fixed with clips on boarding.'], [S('b', 'b', 'Dekkende breedte', 'Cover'), S('l', 'l', 'Dekkende lengte', 'Covering length'), THICK, LEAST, HEAVY, { name: 'n', symbol: 'n', kind: 'number', unit: '1', role: 'fixed', names: T('Aantal per vierkante meter', 'Number per square metre') }], [node('pan', 'typeParts', {}, { material: 'metaal-aluminium' })], [
  ...ALU.map(([dutch, english, b, l, dakhelling, g, n, line, tint, id]) => ({ ...type(dutch, english, { b, l, t: 0.7, dakhelling, g, n }, ['PREFA', 'aluminium dak', `${b}x${l}`], id), shape: { parts: numbered(metalTile(b, l, line, 0.7)) }, colours: { pan: COATED[tint] } })),
  ...[[290, 22, 12, 'antraciet'], [437, 12, 5, 'groen']].map(([a, dakhelling, n, tint]) => ({ ...type(`Dakruit ${a} x ${a}`, `Roof diamond ${a} x ${a}`, { b: a, l: a, t: 0.7, dakhelling, g: 2.6, n }, ['PREFA', 'losange', 'ruit', `${a}x${a}`], `ruit-${a}x${a}`), shape: { parts: numbered(onPoint(metalTile(a, a, null, 0.7), a)) }, colours: { pan: COATED[tint] } })),
], `De felsranden en het reliëf zijn een eigen voorbeeld; de maten gelden voor het gelegde vlak, de felsen steken daar buiten. ${BRANDS}`, [from('PREFA, planningsleidraad dak', 'https://uk.prefa.com/fileadmin/user_upload/Standarddokumente/Deutsch/Montagehinweise/Planungsleitfaden_Dach_PREFA.pdf', 'De maten in het gelegde vlak, de dikte, het gewicht en het aantal per vierkante meter'), from('PREFA, dakhelling', 'https://uk.prefa.com/questions-and-answers/about-roof-pitch', 'De kleinste dakhelling')], { material: 'metaal-aluminium' });

// ---------------------------------------------------------------- light tiles and solar tiles

const CLEAR = { name: 'materiaal', kind: 'choice', unit: '1', role: 'type', choices: ['glas-helder', 'kunststof-polycarbonaat'], names: T('Materiaal', 'Material') };
const LIGHTS = [
  ['Lichtpan sneldek, glas', 'Light tile, double roll, glass', 'double', 420, 332, 300, 34, 8, 'glas-helder', 'Sneldek', [312, 345]], ['Lichtpan sneldek, kunststof', 'Light tile, double roll, plastic', 'double', 420, 332, 300, 34, 5, 'kunststof-polycarbonaat', 'Finkenberger', [314, 345]],
  ['Lichtpan vlak, kunststof', 'Light tile, flat, plastic', 'flat', 420, 330, 300, 0, 5, 'kunststof-polycarbonaat', 'Tegalit', [312, 345]], ['Lichtpan vlak, glas', 'Light tile, flat, glass', 'flat', 420, 330, 300, 0, 8, 'glas-helder', 'Tegalit', [312, 345]], ['Lichtpan holle vorm, glas', 'Light tile, hollow, glass', 'hollow', 420, 332, 300, 37, 8, 'glas-helder', 'Neroma', [312, 345]], ['Lichtpan golvend, kunststof', 'Light tile, waved, plastic', 's', 420, 332, 300, 36, 5, 'kunststof-polycarbonaat', 'S-Pfanne', [314, 345]],
];
const LIGHT = loose('lichtpan', ['Lichtpan', 'Light tile'], ['Doorzichtige dakpan van glas of kunststof die tussen de gewone pannen ligt en daglicht op zolder geeft. Heeft de vorm en de sluiting van de pannen eromheen.', 'See-through roof tile of glass or plastic that lies between the other tiles and lets daylight into the loft. It has the shape and the lock of the tiles around it.'], [...TILE.filter((p) => !['g', 'dakhelling'].includes(p.name)).map((p) => (p.name === 't' ? THICK : p)), S('h', 'h', 'Hoogte van het profiel', 'Height of the profile'), CLEAR], [node('pan', 'pressedTile', { b: 'b', l: 'l', cover: 'dekkend', lath: 'lat', t: 't', h: 'h', material: 'materiaal' })], LIGHTS.map(([dutch, english, shape, l, b, dekkend, depth, t, materiaal, fits, lath]) => ({
  ...type(dutch, english, { l, b, t, h: t + depth, lmin: lath[0], lmax: lath[1], lat: middle(lath), dekkend, materiaal }, ['glazen dakpan', 'lichtdoorlatende dakpan', `past bij ${fits}`], slug(dutch)), shape: { tile: { ...tileOf({ shape, length: l, width: b, cover: dekkend, lath, depth, thickness: t }) }, pan: castTile({ shape }) },
})), `De hoofdmaten volgen de betonpan waar de lichtpan bij past; de dikte en de vorm van de sluiting zijn een eigen voorbeeld. Vraag de leverancier van de dakpan welke lichtpan erbij hoort. ${BRANDS}`, [OWN, ...read(['monier', 'sneldek/'], ['nelskamp', 's-pfanne.html'])], { material: 'glas-helder' });

const [CELL, BACK, FRAME] = [[0.02, 0.03, 0.08, 0.3], [0.85, 0.86, 0.87, 0.5], [0.12, 0.12, 0.13, 0.4]];
/** A solar tile as wide as some tiles: glass on both sides of the cells, on a frame that hooks behind the batten. */
function solarParts(count, cover, length, lath, waved) {
  const W = count * cover;
  const x0 = -W / 2;
  const [n, rows] = [count * 2, 2];
  const [cw, ch] = [(W - 40) / n, (lath - 34) / rows];
  return {
    glas: [lying([rect(x0 + 2, x0 + W - 2, 0, length - 34)], 27.2, 3.2, 'glas-helder')],
    achter: [lying([rect(x0 + 2, x0 + W - 2, 0, length - 34)], 22, 3.2, 'glas')],
    cel: range(rows).flatMap((r) => range(n).map((i) => lying([[[4, 0], [cw - 8, 0], [cw - 4, 4], [cw - 4, ch - 8], [cw - 8, ch - 4], [4, ch - 4], [0, ch - 8], [0, 4]].map(([x, y]) => [x0 + 21 + i * cw + x, 14 + r * ch + y])], 25.4, 1.6))),
    frame: [
      ...range(count + 1).map((i) => up(rect(-8, 8, waved ? 4 : 0, 21.8).map(([x, z]) => [x + Math.min(x0 + W - 12, Math.max(x0 + 12, x0 + i * cover)), z]), 20, length - 40)),
      across([[length - 34, -16], [length - 20, -16], [length - 20, 0], [length, 0], [length, 24], [length - 33, 24]], x0 + 20, W - 40), across(rect(2, 14, 8, 21.8), x0 + 4, W - 8),
      // The lock at the left and the cover at the right.
      up([[x0 - 30, 4], [x0 + 6, 4], [x0 + 6, 9], [x0 - 4, 9], [x0 - 4, 16], [x0 - 9, 16], [x0 - 9, 9], [x0 - 24, 9], [x0 - 24, 16], [x0 - 30, 16]], 10, length - 20), up([[x0 + W - 6, 19], [x0 + W + 28, 19], [x0 + W + 28, 29], [x0 + W + 0.5, 29], [x0 + W + 0.5, 21.8], [x0 + W - 6, 21.8]], 0, length - 34),
      lying([rect(-60, 60, length * 0.55, length * 0.55 + 60)], 4, 17.8),
    ],
  };
}
const solarNode = (id, material) => node(id, 'typeParts', {}, { material });
const SUN = loose('zonnedakpan', ['Zonnedakpan', 'Solar roof tile'], ['Zonnemodule in de maat van vijf dakpannen die in het pannendak ligt. Glas aan beide zijden van de cellen, met een lijst die achter de panlat haakt en in de naastgelegen pan sluit.', 'Solar module in the size of five roof tiles that lies in the tiled roof. Glass on both sides of the cells, with a frame that hooks behind the batten and locks into the tile beside it.'], [S('b', 'b', 'Dekkende breedte', 'Cover'), S('l', 'l', 'Lengte', 'Length'), ...LATH, LEAST, { name: 'P', symbol: 'P', kind: 'number', unit: '1', role: 'fixed', names: T('Piekvermogen in watt', 'Peak power in watts') }, { name: 'm', symbol: 'm', kind: 'number', unit: 'kg', role: 'fixed', names: T('Gewicht', 'Weight') }], [solarNode('module', 'metaal-aluminium')], [
  ['Planum PV', 'Nelskamp', 5, 300, 420, [315, 340], 25, 93, 8.5, false, 'past bij Planum'], ['Finkenberger PV', 'Nelskamp', 5, 300, 420, [315, 340], 25, 97, 10.3, true, 'past bij Finkenberger Pfanne'], ['Zonnedakpan, twee pannen breed', '', 2, 300, 420, [312, 345], 25, 38, 4, false, 'eigen voorbeeld'],
].map(([name, maker, count, cover, l, lath, dakhelling, P, m, waved, fits]) => { const { glas, achter, cel, frame } = solarParts(count, cover, l, lath[1], waved); return { ...type(maker ? `Zonnedakpan ${name}` : name, maker ? `Solar tile ${name}` : 'Solar tile, two tiles wide', { b: count * cover, l, lmin: lath[0], lmax: lath[1], lat: middle(lath), dakhelling, P, m }, ['PV-pan', 'solar dakpan', 'indak zonnepaneel', fits, ...(maker ? [maker] : [])], slug(name)), shape: { parts: [...frame.map((p, i) => ({ id: `lijst-${i + 1}`, ...p })), ...cel.map((p, i) => ({ id: `cel-${i + 1}`, ...p, material: 'generiek' })), ...achter.map((p, i) => ({ id: `achter-${i + 1}`, ...p })), ...glas.map((p, i) => ({ id: `glas-${i + 1}`, ...p }))] } }; }), `De indeling van de cellen, de lijst en de sluiting zijn een eigen voorbeeld. De lengte is die van de dakpan waar de module bij past. De zonnedakpan van twee pannen breed is geheel een eigen voorbeeld. ${BRANDS}`, [from('Nelskamp, datablad Planum PV', 'https://nelskamp.de/downloads_en/Energiedaecher/PlanumPV/Datasheet_Nelskamp_Planum_PV.pdf', 'De breedte, de latafstand, het vermogen en het gewicht'), from('Nelskamp, Finkenberger Pfanne', 'https://www.nelskamp.de/de/dachsteine/finkenberger-pfanne.html', 'De breedte, de latafstand, het vermogen en het gewicht')], { material: 'metaal-aluminium', colours: { 'module-cel': CELL, 'module-lijst': FRAME, 'module-achter': BACK } });

export const FAMILIES = withMakers(tidy([...PANTILES, PLAIN, SYSTEM, NATURAL, FIBRE, DOUBLE, LOZENGE, RHINE, SHINGLE, WOODROOF, FELT_ONE, FELT_ROOF, PANEL, LONG, METAL, LIGHT, SUN])
  // The cells and the glass are parts of one node, so their colours come after the check on names.
  .map((f) => (f.id === SUN.id ? { ...f, colours: SUN.colours } : f)));

// A solar tile is a roof covering and an installation at once, so it has no single code.
export const CODES = Object.fromEntries(FAMILIES.map((f) => [f.id, f.id === SUN.id ? null : '47.12']));
export const ENGLISH = {
  'De doorsnede, de zijsluiting, de neuzen en de ribben zijn zelf getekend naar de hoofdmaten; de dikte van het beton en de diepte van het profiel zijn een eigen voorbeeld.': 'The section, the side lock, the nibs and the ribs are our own drawing after the main sizes; the thickness of the concrete and the depth of the profile are our own example.',
  'Het gewicht geldt bij de grootste latafstand.': 'The weight is for the largest batten spacing.',
  'De kleur is een voorbeeld.': 'The colour is an example.',
  'Bij Ludlow Major is de kleinste latafstand berekend uit de grootste overlap.': 'For Ludlow Major the least batten spacing follows from the largest lap.',
  'Merknamen zijn een voorbeeld en geen aanbeveling.': 'Brand names are an example and not a recommendation.',
  'De hoofdmaten, de latafstand, de dekkende breedte, het gewicht en de kleinste dakhelling': 'The main sizes, the batten spacing, the cover, the weight and the least roof pitch',
  'De fabrikant noemt alleen de grootste latafstand; de kleinste is berekend uit de grootste overlap die hij noemt.': 'The maker gives only the largest batten spacing; the least follows from the largest lap it gives.',
  'Bij de modellen van Marley is de kleinste latafstand berekend uit de grootste overlap.': 'For the Marley models the least batten spacing follows from the largest lap.',
  'De latafstand en de dakhelling van Neroma zijn een eigen voorbeeld.': 'The batten spacing and the roof pitch of Neroma are our own example.',
  'De latafstand van Horizon is berekend uit het aantal per vierkante meter.': 'The batten spacing of Horizon follows from the number per square metre.',
  'De kleinste latafstand is een eigen voorbeeld.': 'The least batten spacing is our own example.',
  'De vorm van de pan, de sluitingen en de hulpstukken zijn vereenvoudigd en zelf getekend naar de hoofdmaten.': 'The shape of the tile, the locks and the special pieces are simplified and our own drawing after the main sizes.',
  'De plaats van de bovenste lat en van de gootlat en de maten van de nokvorst zijn een eigen voorbeeld.': 'The place of the top batten and of the eaves batten and the sizes of the ridge tile are our own example.',
  'Panhaken en ondervorst zijn niet getekend.': 'Tile clips and the ridge underlay are not drawn.',
  'De formaten zijn gangbaar in de handel; de vorm van de sierleien is een eigen voorbeeld.': 'The formats are usual in the trade; the shape of the ornamental slates is our own example.',
  'Natuurleien verschillen onderling in dikte en tint.': 'Natural slates differ from one another in thickness and shade.',
  'De plaats van de gaten is een eigen voorbeeld.': 'The place of the holes is our own example.',
  'Gangbare formaten van rechthoekige leien': 'Usual formats of rectangular slates',
  'De soorten leidekking': 'The kinds of slate covering',
  'De plaats van de gaten en de vorm van de gekartelde rand zijn een eigen voorbeeld.': 'The place of the holes and the shape of the jagged edge are our own example.',
  'De lengte en de breedte van een ruitlei zijn gemeten over zijn punten.': 'The length and the width of a diamond slate are measured over its points.',
  'De formaten, de dikte, de overlap en de latafstand': 'The formats, the thickness, the lap and the batten spacing',
  'De formaten en de dekkingswijzen': 'The formats and the ways of laying',
  'De latafstand hoort bij een overlap van ongeveer 80 tot 90 mm; de nodige overlap volgt uit de dakhelling, het formaat en de ligging van het gebouw.': 'The batten spacing goes with a lap of about 80 to 90 mm; the lap that is needed follows from the roof pitch, the format and the exposure of the building.',
  'De haken, de latten en het beschot zijn een eigen voorbeeld.': 'The hooks, the battens and the boarding are our own example.',
  'De dekkende breedte is berekend uit de latafstand en het aantal per vierkante meter.': 'The cover follows from the batten spacing and the number per square metre.',
  'De stormhaak in de punt, de latten en het beschot zijn vereenvoudigd of weggelaten.': 'The storm hook at the point, the battens and the boarding are simplified or left out.',
  'De vorm van de lei, de overlap en de hoek van de rijen zijn een eigen voorbeeld.': 'The shape of the slate, the lap and the angle of the courses are our own example.',
  'In het werk worden de leien naar de nok toe kleiner; hier hebben alle leien van een vak een maat.': 'In practice the slates get smaller towards the ridge; here all slates of a field have one size.',
  'De voetrij en de randleien zijn vlak afgesneden.': 'The eaves course and the edge slates are cut off straight.',
  'Het onderscheid tussen Maasdekking en Rijndekking': 'The difference between Maas cover and Rhine cover',
  'De lengte van 400, 450 en 600 mm in red cedar is gangbaar; de maten in eiken en lariks, de dikte van de shakes en de tekening van de kloofvlakken zijn een eigen voorbeeld.': 'The lengths of 400, 450 and 600 mm in red cedar are usual; the sizes in oak and larch, the thickness of the shakes and the drawing of the split faces are our own example.',
  'Hout vergrijst buiten.': 'Wood turns grey outside.',
  'De lengte, de breedtes en de dikte van shingles van red cedar': 'The length, the widths and the thickness of red cedar shingles',
  'De drie lagen en de grootste zichtbare lengte': 'The three layers and the largest exposed length',
  'Bij een flauwe helling is de zichtbare lengte kleiner.': 'On a low pitch the exposed length is smaller.',
  'De kleinste dakhelling, de latten en de tussenlagen onder shakes zijn een eigen voorbeeld of niet getekend.': 'The least roof pitch, the battens and the interlayers under shakes are our own example or not drawn.',
  'De shingles met een merknaam hebben de maten van de fabrikant; de breedte van hun lippen is daarop afgerond.': 'The shingles with a brand name have the sizes of the maker; the width of their tabs is rounded to fit.',
  'De andere shingles hebben gangbare maten als eigen voorbeeld.': 'The other shingles have usual sizes as our own example.',
  'De maten, de zichtbare hoogte en het gewicht': 'The sizes, the exposed height and the weight',
  'De gangbare maat van een strook': 'The usual size of a strip',
  'De onderlaag en de plaat zijn een eigen voorbeeld.': 'The underlay and the board are our own example.',
  'De hoogte en de vorm van het profiel zijn een eigen voorbeeld bij de maten van het paneel.': 'The height and the shape of the profile are our own example with the sizes of the panel.',
  'De maten van het paneel, de staaldikte, het gewicht en de kleinste dakhelling': 'The sizes of the panel, the steel thickness, the weight and the least roof pitch',
  'De plaat met een merknaam heeft de maten van de fabrikant; de hoogte van de sprong en de dikte zijn een eigen voorbeeld.': 'The sheet with a brand name has the sizes of the maker; the height of the step and the thickness are our own example.',
  'De andere platen hebben eigen maten.': 'The other sheets have sizes of our own.',
  'De breedte, de golf, de latafstand, het gewicht en de kleinste dakhelling': 'The width, the wave, the batten spacing, the weight and the least roof pitch',
  'De felsranden en het reliëf zijn een eigen voorbeeld; de maten gelden voor het gelegde vlak, de felsen steken daar buiten.': 'The folded edges and the relief are our own example; the sizes are those of the laid face, the folds stick out beyond it.',
  'De maten in het gelegde vlak, de dikte, het gewicht en het aantal per vierkante meter': 'The sizes of the laid face, the thickness, the weight and the number per square metre',
  'De kleinste dakhelling': 'The least roof pitch',
  'De hoofdmaten volgen de betonpan waar de lichtpan bij past; de dikte en de vorm van de sluiting zijn een eigen voorbeeld.': 'The main sizes follow the concrete tile that the light tile goes with; the thickness and the shape of the lock are our own example.',
  'Vraag de leverancier van de dakpan welke lichtpan erbij hoort.': 'Ask the supplier of the roof tile which light tile belongs to it.',
  'Eigen maten als voorbeeld': 'Own sizes as an example',
  'De indeling van de cellen, de lijst en de sluiting zijn een eigen voorbeeld.': 'The layout of the cells, the frame and the lock are our own example.',
  'De lengte is die van de dakpan waar de module bij past.': 'The length is that of the roof tile that the module goes with.',
  'De zonnedakpan van twee pannen breed is geheel een eigen voorbeeld.': 'The solar tile of two tiles wide is entirely our own example.',
  'De breedte, de latafstand, het vermogen en het gewicht': 'The width, the batten spacing, the power and the weight',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-tiles-concrete.mjs')) writeFamilies(FAMILIES);
