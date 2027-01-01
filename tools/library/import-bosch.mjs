// Makes the retaining walls of Bosch Beton: L walls with and without a heel, the Green Series, the
// heavy LR walls, the farm walls LA, the T and U walls and the corner elements. All sizes, weights
// and limits of use come from the product sheets and load sheets of the maker; the sections are drawn by ourselves.
//   node tools/library/import-bosch.mjs
// The outer face of the wall stands at y = 0 and the loaded side is at +y; a heel lies at -y.
import { IFC, NLSFB, T, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { READ } from './import-cranes.mjs';
import { sideways } from './shapes.mjs';

const PREFAB = 'beton-prefab';
const GROOVE = [14, 28];
const SITE = 'https://www.boschbeton.nl/';
const page = (path, use) => ({ name: 'Bosch Beton, productpagina en productbladen', url: `${SITE}producten/${path}`, consulted: READ, use });
const loads = (file) => ({ name: 'Bosch Beton, blad met toepassingen', url: `${SITE}cron/viktor/viktor.file.class.php?file=${file}`, consulted: READ, use: 'De grenzen voor talud, randafstand en aslast' });
const SHEET = 'De maten en het gewicht';
const DRAWN = 'De maten en het gewicht zijn overgenomen van de productbladen. De sparing voor de koppellat in de kopse kanten is als rechthoek getekend, de vellingkanten van 10 mm niet.';
const LIMITS = 'De grenzen voor het gebruik zijn die van de fabrikant bij zijn grondgegevens (1800 kg/m³, hoek van inwendige wrijving 32,5° of 35°); de constructeur toetst de toepassing.';

// --- Parameters -----------------------------------------------------------------------------
const zero = (p) => ({ ...p, minimum: 0 });
const WALL = [size('h', 'h', 'Hoogte', 'Height'), size('b', 'b', 'Breedte voet', 'Width of the base'), size('to', 't_o', 'Dikte wand boven', 'Wall thickness at the top'), size('tw', 't_w', 'Dikte wand onder', 'Wall thickness at the bottom'), size('k', 'h_k', 'Hoogte verzwaring', 'Height of the haunch'), zero(size('kx', 'b_k', 'Insprong verzwaring', 'Width of the haunch')), size('z1', 't_v', 'Dikte voet bij de wand', 'Base thickness at the wall'), size('z2', 't_e', 'Dikte voet aan het eind', 'Base thickness at its end')];
const HEEL = [size('a', 'a', 'Lengte hak', 'Heel length'), size('za', 't_h', 'Dikte hak bij de wand', 'Heel thickness at the wall'), size('ze', 't_he', 'Dikte hak aan het eind', 'Heel thickness at its end')];
const LONG = size('L', 'L', 'Lengte', 'Length');
const LEG = size('L', 'L', 'Beenlengte', 'Leg length');
const MASS = { name: 'massa', symbol: 'm', kind: 'number', unit: 'kg', role: 'fixed', minimum: 1, ifc: 'GrossWeight', names: T('Gewicht', 'Weight') };
const COVER = size('dekking', 'c', 'Betondekking', 'Concrete cover');
const SLOPE = { name: 'talud', symbol: 'β', kind: 'number', unit: 'deg', role: 'fixed', minimum: 0, names: T('Grootste talud', 'Steepest slope behind') };
const AXLE = { name: 'aslast', symbol: 'F', kind: 'number', unit: 'kg', role: 'fixed', minimum: 1, names: T('Grootste aslast', 'Largest axle load') };
const edge = (name, symbol, nl, en) => zero(size(name, symbol, `Randafstand ${nl}`, `Distance to the edge, ${en}`));
const TRAFFIC = [edge('ra30', 'RA_30', 'licht transport (16,7 kN/m²)', 'light transport (16.7 kN/m²)'), edge('ra12', 'RA_12', 'aslast 12 ton (20 kN/m²)', 'axle load 12 tonnes (20 kN/m²)'), edge('ra60', 'RA_60', 'zwaar transport (33,3 kN/m²)', 'heavy transport (33.3 kN/m²)')];
const GREEN_TRAFFIC = [edge('ral', 'RA_l', 'licht verkeer (5 kN/m²)', 'light traffic (5 kN/m²)'), edge('raz', 'RA_z', 'zwaar verkeer (20 kN/m²)', 'heavy traffic (20 kN/m²)')];
const RETAINED = { ...size('hn', 'h_n', 'Kerende hoogte boven de voet', 'Retained height above the base'), role: 'computed' };

// --- Shapes ---------------------------------------------------------------------------------
const ANGLES = [0, 30, 60, 90].map((d) => [1 - Math.cos((d * Math.PI) / 180), 1 - Math.sin((d * Math.PI) / 180)].map((v) => Number(v.toFixed(5))));
/** The rounded top from `y0` to `y1`, from its right to its left, with a groove open to the top if there is one. */
const crown = (y0, y1, r, groove = [], h = 'h') => {
  const right = ANGLES.map(([c, s]) => [`${y1} - ${r * c}`, `${h} - ${r * s}`]);
  const left = ANGLES.map(([c, s]) => [`${y0} + ${r * c}`, `${h} - ${r * s}`]).toReversed();
  return [...right, ...groove, ...left];
};
const slot = (c, z0, z1, down) => { const w = GROOVE[1] / 2; const p = [[`${c} - ${w}`, z0], [`${c} - ${w}`, z1], [`${c} + ${w}`, z1], [`${c} + ${w}`, z0]]; return down ? p.toReversed() : p; };
/** A wall whose outer face is straight; the haunch is on the loaded side. */
const straight = (r, { heel, top, foot } = {}) => {
  const [y0, y1] = heel ? ['-a', 'b - a'] : ['0', 'b'];
  return [[y0, 0], ...(foot ? slot('to / 2', 0, foot) : []), [y1, 0], [y1, 'z2'], ['tw', 'z1'], ['tw - kx', 'z1 + k'], ...crown('0', 'to', r, top ? slot('to / 2', 'h', top, true) : []), ...(heel ? [[0, 'za'], ['-a', 'ze']] : [])];
};
/** A wall with a haunch on both sides, its top in the middle. */
const tapered = (r, { foot, base = 'ze', wall = 'za' } = {}) => [['-a', 0], ...(foot ? slot('tw / 2', 0, foot) : []), ['b - a', 0], ['b - a', 'z2'], ['tw', 'z1'], ['tw - kx', 'z1 + k'], ...crown('(tw - to) / 2', '(tw + to) / 2', r), ['kx', `${wall} + k`], [0, wall], ['-a', base]];
/** Two walls on one base, seen from the outer face of the first; `w` is their distance outside. */
const double = (foot) => {
  const w = '(b - 2 * a)';
  const mirrored = (y) => `${w} - (${y})`;
  // The outer face is upright above its haunch; the inner face slopes to the floor.
  const inner = crown('kx', 'kx + to', 49);
  const second = inner.toReversed().map(([y, z]) => [mirrored(y), z]);
  return [['-a', 0], ...(foot ? [...slot('kx + to / 2', 0, foot), ...slot(mirrored('kx + to / 2'), 0, foot)] : []), [`${w} + a`, 0], [`${w} + a`, 'ze'], [w, 'za'], [mirrored('kx'), 'za + k'], ...second, [mirrored('tw'), 'z1'], ['tw', 'z1'], ...inner, ['kx', 'za + k'], [0, 'za'], ['-a', 'ze']];
};
/** The element with a groove in both ends; its drawing is the section, the model has the parts. */
const part = (id, loop, x0, length) => [sideways(id, [loop], 0, 1, PREFAB)[0], node(id, 'piece', { x0, length, model: true }, { profile: `${id}-vorm`, material: PREFAB })];
const run = (plain, grooved) => [part('kop-1', grooved, 0, GROOVE[0]), part('keerwand', plain, GROOVE[0], `L - ${2 * GROOVE[0]}`), part('kop-2', grooved, `L - ${GROOVE[0]}`, GROOVE[0]), node('doorsnede', 'region', { loops: plain }, { material: PREFAB })];
const around = (loop) => { const [outline] = sideways('keerwand', [loop], 0, 1, PREFAB); return [outline, node('keerwand', 'corner', { length: 'L' }, { profile: 'keerwand-vorm', material: PREFAB })]; };

const make = (id, name, text, { parameters, nodes, types, preview, sources, note, formulas }) => ({
  id: `bosch-${id}`, name: [`Bosch Beton ${name[0]}`, `Bosch Beton ${name[1]}`], text, folder: 'grondkering', category: 'foundations', lod: 350, material: PREFAB,
  classification: [IFC('IfcWall'), NLSFB('De NL-SfB geldt voor gebouwen; dit onderdeel hoort bij een terrein, weg of silo.')],
  parameters, nodes: nodes.flat(9), types, preview: preview ?? types[0].id, sources, note, ...(formulas ? { formulas } : {}),
});
const WORDS = ['keerwand', 'keerelement', 'prefab keerwand'];
/** One element of the range; the article number is its name. */
const item = (article, values, aliases, nl = '', en = '') => ({ ...type(`Bosch Beton ${article}${nl}`, `Bosch Beton ${article}${en}`, values, [article, ...aliases, ...WORDS], article.toLowerCase()), product: { manufacturer: 'Bosch Beton', article } });
/** The part of the haunch that follows the slope of the wall adds to the 20 mm of the sheet. */
const inset = (rise, k, high) => Math.round(20 + ((rise - 20) * k) / high);
const cm = (v) => v * 10;

// --- L walls --------------------------------------------------------------------------------
// article, height, base without heel, top, bottom, haunch, base at the wall and at its end, weight at 3995 and at 1990 mm
const L = [
  ['L050', 500, 400, 85, 115, 200, 90, 83, 700, 350], ['L075', 750, 600, 85, 112, 200, 91, 83, 1075, 535], ['L100', 1000, 600, 85, 111, 200, 91, 83, 1280, 640], ['L125', 1250, 700, 85, 123, 200, 102, 92, 1695, 845], ['L150', 1500, 850, 85, 134, 200, 113, 94, 2175, 1085],
  ['L175', 1750, 1000, 90, 150, 200, 130, 98, 2815, 1400], ['L200', 2000, 1150, 100, 165, 200, 146, 101, 3555, 1770], ['L225', 2250, 1300, 100, 187, 225, 165, 120, 4460], ['L250', 2500, 1400, 100, 200, 250, 178, 136, 5230, 2605], ['L300', 3000, 1700, 100, 233, 300, 225, 145, 7215, 3595],
];
// height, base with heel, bottom, haunch, base at the wall and at its end, heel, its thickness at the wall and at its end, weights, length of the long one
const L_HEEL = [
  ['L050', 875, 435, 200, 90, 90], ['L075', 1245, 620, 200, 90, 90], ['L100', 1450, 725, 200, 90, 90], ['L125', 1885, 940, 200, 100, 100], ['L150', 2385, 1190, 200, 110, 110], ['L175', 3050, 1520, 200, 125, 125],
  ['L200', 3820, 1905, 200, 140, 140], ['L225', 4775, 0, 200, 165, 165], ['L250', 5550, 2765, 200, 170, 170], ['L300', 7595, 3780, 200, 200, 200],
].map(([name, long, short, a, za, ze]) => { const [, h, b, to, tw, k, z1, z2] = L.find((r) => r[0] === name); return [name, h, b + a, to, tw, k, z1, z2, long, short, 3995, a, za, ze]; })
  .concat([['L350', 3500, 2150, 100, 260, 350, 255, 142, 5930, 0, 2495, 200, 220, 220], ['L400', 4000, 2450, 100, 290, 400, 269, 150, 7210, 0, 2495, 350, 229, 144], ['L500', 5000, 3000, 100, 350, 465, 348, 153, 10750, 0, 2495, 400, 275, 142]]);
const sections = (r) => { const [name, h, b, to, tw, k, z1, z2] = r; return { h, b, to, tw, k, kx: name === 'L500' ? 25 : inset(tw - to, k, h - z1), z1, z2, dekking: 30 }; };
const heels = ([, , , , , , , , , , , a, za, ze]) => ({ a, za, ze });
const lengths = (name, tail, values, long, short, [l, s], aliases) => [item(`${name}${tail}`, { ...values, L: l, massa: long }, aliases), ...(short ? [item(`${name}200${tail}`, { ...values, L: s, massa: short }, [...aliases, '2 meter lang'])] : [])];
const GROOVED_TOP = run(straight(7), straight(7, { top: 'z1 + k' }));
const HEEL_TOP = run(straight(7, { heel: true }), straight(7, { heel: true, top: 'z1 + k' }));
const L_SLOPE = [29, 30, 20, 16, 17, 13, 9, 7, 12, 6];
const H_LOADS = [[31, 0, 0, 0], [31, 0, 0, 0], [20, 25, 35, 60], [20, 50, 65, 90], [20, 50, 70, 110], [20, 45, 75, 125], [20, 35, 70, 135], [20, 35, 60, 145], [20, 30, 80, 170], [20, 25, 60, 180], [20, 50, 85, 205], [15, 45, 120, 285], [15, 95, 150, 335]];
const traffic = ([talud, ra30, ra12, ra60]) => ({ talud, ra30: cm(ra30), ra12: cm(ra12), ra60: cm(ra60) });
const MIX = 'Beton C55/67, wapening B500, dekking 30 mm, milieuklassen XA3, XC4, XD3, XS3 en XF4, maattolerantie ±5 mm. Plaatsen met een klem; er zitten geen hijsankers in.';
const LWALLS = [
  make('keerwand-l', ['L-keerwand zonder hak', 'L wall without heel'], ['Prefab betonnen keerwand met de voet aan de belaste kant en een vlakke rug, voor grond, terreinen en lichte opslag.', 'Precast concrete retaining wall with its base on the loaded side and a flat back, for soil, sites and light storage.'], {
    parameters: [...WALL, LONG, COVER, MASS, SLOPE], nodes: GROOVED_TOP, preview: 'l150',
    types: L.flatMap((r, i) => lengths(r[0], '', { ...sections(r), talud: L_SLOPE[i] }, r[8], r[9], [3995, 1990], [`h${r[1]}`, 'L-wand', 'L-element'])),
    sources: [page('l/l050/', SHEET), loads('l_belastingschema_nl.pdf')], note: `${DRAWN} ${MIX} Verkeer van 5 kN/m² mag tot aan de rand. ${LIMITS}`,
  }),
  make('keerwand-l-hak', ['L-keerwand met hak', 'L wall with heel'], ['Prefab betonnen keerwand met een hak aan de buitenkant voor meer stabiliteit, voor grond, wegen en opslag.', 'Precast concrete retaining wall with a heel on the outside for more stability, for soil, roads and storage.'], {
    parameters: [...WALL, ...HEEL, LONG, COVER, MASS, SLOPE, ...TRAFFIC], nodes: HEEL_TOP, preview: 'l200hak',
    types: L_HEEL.flatMap((r, i) => lengths(r[0], 'hak', { ...sections(r), ...heels(r), ...traffic(H_LOADS[i]) }, r[8], r[9], [r[10], 1990], [`h${r[1]}`, 'L-wand met hak', 'L-element'])),
    sources: [page('lhak/l050hak/', SHEET), loads('lhak_gww_belastingschema_2_nl.pdf')], note: `${DRAWN} ${MIX} Verkeer van 5 kN/m² mag tot aan de rand. De wand van 5 m heeft geen verzwaring onderaan. ${LIMITS}`,
  }),
];

// --- Green Series: the sections of the L walls of 500 to 1000 ---------------------------------
const GREEN = [[32.5, 5, 5], [32.5, 5, 20], [6, 5, 85]].map(([talud, ral, raz]) => ({ talud, ral: cm(ral), raz: cm(raz) }));
const green = (name) => name.replace('L', 'LG');
const GREEN_MIX = 'Beton C55/67 met een duurzamer mengsel en een andere wijze van wapenen, dekking 30 mm, levensduur 100 jaar. Plaatsen met een klem; er zitten geen hijsankers in.';
const GREENS = [
  make('keerwand-lg', ['Green Series keerwand', 'Green Series retaining wall'], ['Lichte prefab keerwand zonder hak, met een duurzamer betonmengsel en minder wapening.', 'Light precast retaining wall without heel, with a more sustainable concrete mix and less reinforcement.'], {
    parameters: [...WALL, LONG, COVER, MASS, SLOPE, ...GREEN_TRAFFIC], nodes: GROOVED_TOP,
    types: L.slice(0, 3).flatMap((r, i) => lengths(green(r[0]), '', { ...sections(r), ...GREEN[i] }, r[8], r[9], [3995, 1990], [`h${r[1]}`, 'Green Series', 'duurzaam beton'])),
    sources: [page('lg/lg050/', SHEET), loads('green-series_belastingschema_1_nl.pdf')], note: `${DRAWN} ${GREEN_MIX} ${LIMITS}`,
  }),
  make('keerwand-lg-hak', ['Green Series keerwand met hak', 'Green Series retaining wall with heel'], ['Lichte prefab keerwand met een hak aan de buitenkant, met een duurzamer betonmengsel en minder wapening.', 'Light precast retaining wall with a heel on the outside, with a more sustainable concrete mix and less reinforcement.'], {
    parameters: [...WALL, ...HEEL, LONG, COVER, MASS, SLOPE, ...GREEN_TRAFFIC], nodes: HEEL_TOP,
    types: L_HEEL.slice(0, 3).flatMap((r, i) => lengths(green(r[0]), 'hak', { ...sections(r), ...heels(r), ...GREEN[i] }, r[8], r[9], [3995, 1990], [`h${r[1]}`, 'Green Series', 'duurzaam beton'])),
    sources: [page('lg/lg050hak/', SHEET), loads('green-series_belastingschema_1_nl.pdf')], note: `${DRAWN} ${GREEN_MIX} ${LIMITS}`,
  }),
];

// --- LR walls: 150 thick at the top over at least 1.5 m -----------------------------------------
const NO_HAUNCH = [150, 100, 0];
// article, height, base, [bottom, haunch, its width], base at the wall and at its end, weights and lengths, slope and distances
const LRS = [
  ['LR050', 500, 450, NO_HAUNCH, 140, 140, 1110, 555, 1995, [31, 0, 0, 0]], ['LR075', 750, 600, NO_HAUNCH, 140, 140, 1665, 835, 1995, [31, 0, 0, 10]], ['LR100', 1000, 650, NO_HAUNCH, 140, 140, 2090, 1045, 1995, [22, 15, 25, 55]], ['LR125', 1250, 750, NO_HAUNCH, 140, 140, 2575, 1285, 1995, [22, 35, 55, 85]], ['LR150', 1500, 850, NO_HAUNCH, 140, 140, 3065, 1530, 1995, [19, 60, 80, 115]],
  ['LR175', 1750, 1000, NO_HAUNCH, 140, 140, 3505, 1750, 1995, [19, 60, 85, 130]], ['LR200', 2000, 1100, [185, 315, 35], 185, 156, 4300, 2145, 1990, [15, 80, 105, 160]], ['LR225', 2250, 1250, [210, 550, 60], 200, 160, 5080, 2535, 1995, [15, 70, 105, 170]], ['LR250', 2500, 1400, [230, 780, 80], 220, 166, 5965, 2980, 1995, [15, 110, 130, 180]], ['LR300', 3000, 1700, [275, 1235, 125], 265, 176, 0, 4140, 1995, [19, 50, 80, 195]],
];
const LRH = [
  ['LR050', 500, 650, NO_HAUNCH, 140, 140, 1335, 665, 1995, [32, 0, 0, 0], 200, 140], ['LR075', 750, 800, NO_HAUNCH, 140, 140, 1870, 935, 1995, [32, 0, 0, 0], 200, 140], ['LR100', 1000, 1000, NO_HAUNCH, 140, 140, 2470, 1235, 1995, [32, 0, 0, 0], 200, 140], ['LR125', 1250, 1100, NO_HAUNCH, 140, 140, 2945, 1470, 1990, [30, 0, 0, 30], 200, 140],
  ['LR150', 1500, 1500, NO_HAUNCH, 140, 140, 3805, 1900, 1990, [32, 0, 0, 45], 200, 140], ['LR175', 1750, 1600, NO_HAUNCH, 150, 140, 4495, 2245, 1995, [30, 0, 10, 55], 200, 150], ['LR200', 2000, 1800, [185, 315, 35], 185, 140, 5330, 2660, 1995, [32, 0, 0, 50], 200, 190], ['LR225', 2250, 2000, [210, 550, 60], 200, 140, 6240, 3115, 1995, [32, 0, 0, 15], 225, 210],
  ['LR250', 2500, 2200, [230, 780, 80], 220, 140, 7265, 3630, 1995, [30, 0, 0, 40], 250, 230], ['LR300', 3000, 2550, [275, 1235, 125], 265, 140, 0, 4950, 1995, [30, 0, 0, 75], 300, 285], ['LR350', 3500, 2850, [315, 1695, 165], 305, 140, 0, 6040, 1995, [30, 0, 0, 95], 350, 330], ['LR400', 4000, 3100, [365, 2135, 215], 365, 140, 0, 7595, 1995, [28, 0, 15, 130], 400, 395],
];
const GAP = size('gs', 'g_s', 'Sparing onder de bovenkant', 'Groove below the top');
const heavy = (rows, tail, extra) => rows.flatMap(([name, h, b, [tw, k, kx], z1, z2, long, short, s, limits, a, za]) => {
  const values = { h, b, to: 150, tw, k, kx, z1, z2, dekking: 45, gs: h === 500 ? 50 : 300, ...traffic(limits), ...(a ? { a, za, ze: za } : {}) };
  const words = [`h${h}`, ...extra];
  return [...(long ? [item(`${name}${tail}`, { ...values, L: 3995, massa: long }, words)] : []), item(`${name}200${tail}`, { ...values, L: s, massa: short }, [...words, '2 meter lang'])];
});
const LR_MIX = 'Beton C50/60, wapening B500, dekking 45 mm, milieuklassen XA3, XC4, XD3, XS3 en XF4, levensduur 100 jaar. De kopse kant is altijd 150 mm dik. Plaatsen met een klem; er zitten geen hijsankers in.';
const HEAVY = [
  make('keerwand-lr', ['LR-keerwand zonder hak', 'LR wall without heel'], ['Zware prefab keerwand zonder hak voor wegen, water en industrie, met 45 mm betondekking.', 'Heavy precast retaining wall without heel for roads, water and industry, with 45 mm concrete cover.'], {
    parameters: [...WALL, LONG, GAP, COVER, MASS, SLOPE, ...TRAFFIC], nodes: run(straight(6), straight(6, { foot: 'h - gs' })), preview: 'lr200s',
    types: heavy(LRS, 'S', ['LR-wand', 'zware keerwand']), sources: [page('lrs/lr050s/', SHEET), loads('lrs_belastingschema_2_nl.pdf')], note: `${DRAWN} ${LR_MIX} Verkeer van 5 kN/m² mag tot aan de rand. ${LIMITS}`,
  }),
  make('keerwand-lr-hak', ['LR-keerwand met hak', 'LR wall with heel'], ['De zwaarste prefab keerwand voor wegen, water en industrie, met een hak aan de buitenkant.', 'The heaviest precast retaining wall for roads, water and industry, with a heel on the outside.'], {
    parameters: [...WALL, ...HEEL, LONG, GAP, COVER, MASS, SLOPE, ...TRAFFIC], nodes: run(straight(6, { heel: true }), straight(6, { heel: true, foot: 'h - gs' })), preview: 'lr200h',
    types: heavy(LRH, 'H', ['LR-wand met hak', 'zware keerwand']), sources: [page('lrh/lr050h/', SHEET), loads('lrh_belastingschema_2_nl.pdf')], note: `${DRAWN} ${LR_MIX} Verkeer van 5 kN/m² mag tot aan de rand. ${LIMITS}`,
  }),
];

// --- LA and T walls: a taper on both sides -----------------------------------------------------
// article, total height, base, heel, bottom, base at the wall and its end, heel at the wall and its end, weight, length, axle load in tonnes
const LA = [
  ['LA100V', 1150, 1430, 200, 180, 150, 140, 150, 148, 3315, 3995, 20], ['LA125V', 1400, 1580, 200, 180, 150, 140, 150, 148, 3835, 3995, 20], ['LA150V', 1650, 1680, 200, 180, 150, 140, 150, 149, 4285, 3995, 20], ['LA175V', 1910, 1950, 200, 200, 160, 140, 160, 158, 5250, 3995, 20], ['LA200V', 2160, 2070, 200, 220, 160, 140, 160, 158, 5950, 3995, 20], ['LA250V', 2710, 2310, 200, 260, 210, 170, 210, 206, 8415, 3995, 20], ['LA300V', 3245, 2700, 300, 300, 245, 180, 245, 236, 6970, 2495, 20], ['LA400V', 4350, 3300, 340, 360, 350, 190, 350, 330, 10910, 2495, 20],
  ['LA150G', 1650, 1180, 200, 180, 150, 144, 150, 149, 3615, 3995, 15], ['LA175G', 1910, 1400, 200, 200, 160, 147, 160, 158, 4500, 3995, 15], ['LA200G', 2160, 1470, 200, 220, 160, 147, 160, 158, 5130, 3995, 15], ['LA250G', 2710, 1710, 200, 260, 210, 183, 210, 206, 7410, 3995, 15], ['LA300G', 3245, 2100, 300, 300, 245, 199, 245, 236, 6300, 2495, 15], ['LA350G', 3780, 2470, 320, 300, 280, 240, 280, 273, 7910, 2495, 15], ['LA400G', 4350, 2800, 340, 360, 350, 223, 350, 330, 10310, 2495, 15],
  ['LA300H', 3245, 2600, 800, 300, 245, 199, 245, 230, 7025, 2495, 15], ['LA350H', 3780, 2600, 800, 300, 280, 248, 280, 263, 8170, 2495, 15],
  ['LA200S', 2160, 1320, 200, 220, 160, 149, 160, 158, 4920, 3995, 10], ['LA250S', 2710, 1560, 200, 260, 210, 186, 210, 206, 7145, 3995, 10], ['LA300S', 3245, 1950, 300, 300, 245, 203, 245, 236, 6120, 2495, 10],
];
const TWA = [
  ['TWA100', 1150, 1280, 550, 180, 150, 145, 3125, 3995, 20], ['TWA125', 1400, 1480, 650, 180, 150, 145, 3720, 3995, 20], ['TWA150', 1650, 1680, 750, 180, 150, 144, 4305, 3995, 20], ['TWA175', 1910, 1900, 850, 200, 160, 149, 5235, 3995, 20], ['TWA200', 2160, 2020, 900, 220, 160, 142, 5880, 3995, 20], ['TWA250', 2710, 2260, 1000, 260, 210, 189, 8470, 3995, 20], ['TWA300', 3245, 2600, 1150, 300, 245, 181, 6795, 2495, 20], ['TWA400', 4350, 3100, 1370, 360, 350, 191, 10450, 2495, 20],
  ['TWA20015T', 2160, 1820, 800, 220, 160, 143, 5600, 3995, 15], ['TWA25015T', 2710, 2160, 950, 260, 210, 190, 8290, 3995, 15], ['TWA30015T', 3245, 2500, 1100, 300, 245, 184, 6690, 2495, 15], ['TWA35015T', 3780, 2800, 1250, 300, 280, 252, 8475, 2495, 15],
];
const slim = (h, b, a, tw, z1, z2, massa, long, tonnes, { to = 125, k = 400, gs = 200 } = {}) => ({ h, b, a, to, tw, k, kx: inset((tw - to) / 2, k, h - z1), z1, z2, L: long, massa, dekking: 30, gs, aslast: tonnes * 1000 });
const FARM_MIX = 'Beton C60/75, wapening B500, dekking 30 mm, milieuklassen XA3, XC4, XD3, XS3 en XF4. Plaatsen met een klem; er zitten geen hijsankers in.';
const SILO = 'De aslast geldt zonder randafstand bij een kuil tot 0,5 m boven de wand en een helling tot 28°; de aanvulling aan de buitenkant staat op het blad van de fabrikant.';
const NET = [{ parameter: 'hn', expression: 'h - z1' }];
const FARM = [
  make('keerwand-la', ['LA-keerwand voor sleufsilo’s', 'LA wall for silage clamps'], ['Prefab keerwand met hak voor sleufsilo’s en mestopslag, met een ronde bovenrand en berekend op zware trekkers langs de rand.', 'Precast retaining wall with heel for silage clamps and manure storage, with a rounded top and made for heavy tractors along the edge.'], {
    parameters: [...WALL, ...HEEL, LONG, RETAINED, GAP, COVER, MASS, AXLE], formulas: NET, nodes: run(tapered(25), tapered(25, { foot: 'h - gs' })), preview: 'la200v',
    types: LA.map(([name, h, b, a, tw, z1, z2, za, ze, massa, long, tonnes]) => item(name, { ...slim(h, b, a, tw, z1, z2, massa, long, tonnes), za, ze }, ['LA-wand', 'sleufsilowand', 'kuilwand', `aslast ${tonnes} ton`], `, aslast ${tonnes} ton`, `, axle load ${tonnes} tonnes`)),
    sources: [page('la/', SHEET), loads('la_belastingschema_nl.pdf')], note: `${DRAWN} ${FARM_MIX} ${SILO} Bij LA100V en LA400G is de dikte aan het eind van de voet uit de tekening gemeten.`,
  }),
  make('keerwand-t', ['T-keerwand', 'T wall'], ['Prefab tussenwand op een voet die aan beide zijden uitsteekt, voor silo’s en opslagvakken die van twee kanten belast worden.', 'Precast dividing wall on a base that extends to both sides, for clamps and storage bays that are loaded from two sides.'], {
    parameters: [...WALL, size('a', 'a', 'Voet per zijde', 'Base on each side'), LONG, RETAINED, GAP, COVER, MASS, AXLE], formulas: NET, nodes: run(tapered(25, { base: 'z2', wall: 'z1' }), tapered(25, { base: 'z2', wall: 'z1', foot: 'h - gs' })), preview: 'twa200',
    types: [...TWA.map(([name, h, b, a, tw, z1, z2, massa, long, tonnes]) => item(name, slim(h, b, a, tw, z1, z2, massa, long, tonnes), ['T-wand', 'tussenwand', `aslast ${tonnes} ton`], `, aslast ${tonnes} ton`, `, axle load ${tonnes} tonnes`)),
      item('TW400', { ...slim(4000, 2500, 1067, 366, 247, 140, 7550, 2495, 10, { to: 100, k: 650, gs: 30 }), kx: 51 }, ['T-wand', 'tussenwand', 'aslast 10 ton'], ', aslast 10 ton', ', axle load 10 tonnes')],
    sources: [page('t/', SHEET), loads('t_belastingschema_nl.pdf')], note: `${DRAWN} ${FARM_MIX} ${SILO} De bovenrand van TW400 is op het blad minder rond dan hier getekend.`,
  }),
  make('keerwand-u', ['U-keerwand', 'U wall'], ['Prefab element met twee wanden op één voet, als looppad en tussenwand tussen twee sleufsilo’s.', 'Precast element with two walls on one base, as a walkway and dividing wall between two silage clamps.'], {
    parameters: [size('h', 'h', 'Hoogte', 'Height'), size('b', 'b', 'Breedte voet', 'Width of the base'), size('to', 't_o', 'Dikte wand boven', 'Wall thickness at the top'), size('tw', 't_w', 'Dikte wand onder', 'Wall thickness at the bottom'), size('k', 'h_k', 'Hoogte verzwaring', 'Height of the haunch'), size('kx', 'b_k', 'Insprong verzwaring', 'Width of the haunch'), size('z1', 't_v', 'Dikte vloer tussen de wanden', 'Floor thickness between the walls'), ...HEEL, LONG, RETAINED, { ...size('bi', 'b_i', 'Ruimte tussen de wanden onderaan', 'Space between the walls at the bottom'), role: 'computed' }, COVER, MASS, AXLE], formulas: [...NET, { parameter: 'bi', expression: 'b - 2 * a - 2 * tw' }],
    nodes: run(double(), double('h - 60')),
    types: [['U150HAK', 1680, 1450, 80, 154, 148, 148, 140, 200, 5435], ['U175HAK', 1930, 1450, 80, 159, 148, 148, 140, 200, 6085], ['U200HAK', 2190, 1550, 130, 160, 140, 140, 140, 200, 6795], ['U250HAK', 2690, 1900, 180, 176, 150, 150, 140, 250, 8890], ['U300HAK', 3190, 2150, 180, 186, 170, 170, 160, 300, 11420]].map(([name, h, b, a, tw, z1, za, ze, k, massa]) => item(name, { h, b, a, to: 100, tw, k, kx: 20, z1, za, ze, L: 3995, massa, dekking: 30, aslast: 15000 }, ['U-wand', 'dubbele wand', 'aslast 15 ton'], ', aslast 15 ton', ', axle load 15 tonnes')),
    sources: [page('u/u150hak/', SHEET), loads('u_belastingschema_nl.pdf')], note: `${DRAWN} Beton C60/75, wapening B500, dekking 30 mm, levensduur 50 jaar. Hijsen aan vier kogelkopankers van 5 ton, die niet getekend zijn. De vloerdikte van U150HAK en U175HAK volgt uit het gewicht. ${SILO}`,
  }),
];

// --- Corner elements ------------------------------------------------------------------------
const legs = (rows, weights, tail, green = false) => weights.flatMap(([name, long, short]) => {
  const r = rows.find((row) => row[0] === name.replace('G', ''));
  const values = { ...sections(r), ...(tail ? heels(r) : {}) };
  const words = [`h${r[1]}`, 'hoekelement', 'buitenhoek', 'hoek 90 graden', ...(green ? ['Green Series'] : [])];
  return [item(`HOEK${name}${tail}`, { ...values, L: 1995, massa: long }, [...words, '2 x 2 m']), ...(short ? [item(`HOEK${name}100${tail}`, { ...values, L: 995, massa: short }, [...words, '1 x 1 m'])] : [])];
});
const CORNER_NOTE = 'De maten en het gewicht zijn overgenomen van de productbladen; de beenlengte is langs de buitenkant van de wand gemeten. De sparing voor de koppellat en de vellingkanten zijn niet getekend.';
const CORNERS = [
  make('hoek-l', ['hoekelement L zonder hak', 'corner element L without heel'], ['Haaks hoekelement uit één stuk dat twee L-keerwanden zonder hak verbindt.', 'Corner element of 90 degrees in one piece that joins two L walls without heel.'], {
    parameters: [...WALL, LEG, COVER, MASS], nodes: around(straight(7)), preview: 'hoekl100',
    types: [...legs(L, [['L050', 660, 310], ['L075', 985, 450], ['L100', 1185, 545], ['L125', 1555, 705], ['L150', 1965, 875], ['L175', 2500], ['L200', 3110], ['L250', 4400]], ''), ...legs(L, [['LG050', 660, 310]], '', true)],
    sources: [page('l/hoekl050/', SHEET)], note: `${CORNER_NOTE} ${MIX}`,
  }),
  make('hoek-l-hak', ['hoekelement L met hak', 'corner element L with heel'], ['Haaks hoekelement uit één stuk dat twee L-keerwanden met hak verbindt; de hak loopt de hoek om.', 'Corner element of 90 degrees in one piece that joins two L walls with heel; the heel runs round the corner.'], {
    parameters: [...WALL, ...HEEL, LEG, COVER, MASS], nodes: around(straight(7, { heel: true })), preview: 'hoekl100hak',
    types: [...legs(L_HEEL, [['L050', 840, 405], ['L075', 1165, 540], ['L100', 1365, 640], ['L125', 1755, 810], ['L150', 2185, 990], ['L175', 2750], ['L200', 3390], ['L250', 4740]], 'hak'), ...legs(L_HEEL, [['LG050', 840, 405], ['LG075', 1165, 540], ['LG100', 1365, 640]], 'hak', true)],
    sources: [page('lhak/hoekl050hak/', SHEET)], note: `${CORNER_NOTE} ${MIX}`,
  }),
];

export const FAMILIES = [...LWALLS, ...GREENS, ...HEAVY, ...FARM, ...CORNERS];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-bosch.mjs')) writeFamilies(FAMILIES);
