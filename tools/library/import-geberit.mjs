// Makes the in-wall frames, cisterns and flush plates of Geberit. Sizes, article numbers and
// colours were read from the maker's Revit library; the shapes are our own.
//   node tools/library/import-geberit.mjs
// The finished wall is y = 0 and the finished floor z = 0. The front of a frame lies at y = g.
import { DATE, B, H, IFC, SFB, box, documentOf, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { CHROME, PLAIN, PLAIN_NOTE, ZINC, bar, knob, loft, plate, post, ring, rounded } from './shapes.mjs';

const GEBERIT = { name: 'Geberit, Revit-bibliotheek Sanitairsystemen 2017', url: 'https://www.geberit.nl/', consulted: DATE };
const PAINT = { blue: [0.1, 0.27, 0.53, 0.35], tank: [0.8, 0.83, 0.86, 0.25], panel: [0.7, 0.75, 0.8, 0.25], box: [0.45, 0.68, 0.86, 0.3], black: [0.09, 0.09, 0.1, 0.35], grey: [0.47, 0.5, 0.54, 0.3], brass: [0.8, 0.66, 0.32, 0.8], zinc: [0.7, 0.73, 0.76, 0.6], label: [0.0, 0.42, 0.72, 0.4] };
const part = (id, name, text, ifc, lod, preview, parameters, nodes, types, use, note, colours, material = PLAIN) => ({
  id, name, text, folder: '74-sanitair', category: 'plumbing', lod, preview, material, classification: [IFC(ifc), SFB('74.1')], parameters, nodes: nodes.flat(9), types, note, colours, sources: [{ ...GEBERIT, use }],
});
export const ROOM = free('g', 'g', 'Afstand frame tot afgewerkte wand', 'Distance from the frame to the finished wall', 25, 0);
export const BUILD = free('v', 'v', 'Afstand ruwe vloer tot afgewerkte vloer', 'Distance from the bare floor to the finished floor', 80, 0);

/** A sheet with holes, its outlines in x and z, from y0 over t. */
const sheet = (id, loops, y0, t, material, dz, dx = 0) => [{ id: `${id}-vorm`, type: 'outline@1', inputs: [{ name: 'loops', loops: loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) }))) }] }, node(id, 'piece', { x0: y0, length: t, dx, dz }, { profile: `${id}-vorm`, material, axis: 'y' })];
const rect = (x, z) => [[`-(${x})`, `-(${z})`], [x, `-(${z})`], [x, z], [`-(${x})`, z]];
/** A bent sheet along x: its section as corners of y and z. */
const along = (id, corners, x0, length, material, [dy, dz]) => [node(`${id}-vorm`, 'outline', { loops: corners }), node(`${id}-plaats`, 'place', { dx: dy, dy: dz }, { profile: `${id}-vorm` }), node(id, 'piece', { x0, length }, { profile: `${id}-plaats`, material })];
/** A cold-formed channel along x, open to the back: 40 deep, 2 mm sheet. */
const channel = (id, x0, x1, z0, z1) => along(id, (() => { const h = z1 - z0; return [[0, 0], [40, 0], [40, 2], [2, 2], [2, h - 2], [40, h - 2], [40, h], [0, h]]; })(), x0, `(${x1}) - (${x0})`, ZINC, ['g + 20', (z0 + z1) / 2]);
/** An upright of the frame, open to the inside, with its foot, at x = side * half. */
const upright = (name, side, half, top, wide = 38) => {
  const x = (v) => side * v;
  const shape = [[0, 0], [wide, 0], [wide, 10], [wide - 2, 10], [wide - 2, 2], [2, 2], [2, 38], [wide - 2, 38], [wide - 2, 30], [wide, 30], [wide, 40], [0, 40]].map(([u, y]) => [x(-u), y]);
  const middle = `${side} * (${half} - ${wide / 2})`;
  return [
    node(`stijl-${name}-vorm`, 'outline', { loops: shape }), node(`stijl-${name}-plaats`, 'place', { dx: middle, dy: 'g + 20' }, { profile: `stijl-${name}-vorm` }), node(`stijl-${name}`, 'standing', { z0: 70, length: `${top} - 70` }, { profile: `stijl-${name}-plaats`, material: ZINC }),
    box(`poot-${name}`, [`${middle} - ${wide / 2 - 3}`, `${middle} + ${wide / 2 - 3}`], ['g + 3', 'g + 37'], ['8 - v', 72], ZINC),
    box(`voetplaat-${name}`, side < 0 ? [`-(${half})`, `74 - ${half}`] : [`${half} - 74`, half], ['g', 'g + 40'], ['-v', '8 - v'], ZINC),
    post(`voetbout-${name}`, [[0, 0], [0, 9], [7, 9], [7, 5], [16, 5], [16, 0]], ZINC, { dx: `${side} * (${half} - 58)`, dy: 'g + 20', dz: '8 - v' }),
    post(`klembout-${name}`, [[0, 0], [0, 7], [6, 7], [6, 0]], ZINC, { dx: middle, dy: 'g + 20', dz: 72 }),
  ];
};
const frame = (half, top, wide = 38) => [upright('links', -1, half, top, wide), upright('rechts', 1, half, top, wide)];
const rail = (half, top, wide = 38) => box('bovenregel', [`${wide} - ${half}`, `${half} - ${wide}`], ['g', 'g + 40'], [`${top} - 40`, top], ZINC);
/** The rail that carries the bowl: a channel with a hole for the flush pipe, and two threaded rods 230 apart. */
const carrier = (inner, z = 370) => [
  sheet('draagregel', [rect(inner, 55), rounded(62, 84, 30)], 'g', 3, ZINC, z), box('draagregel-boven', [`-(${inner})`, inner], ['g + 3', 'g + 40'], [z + 52, z + 55], ZINC), box('draagregel-onder', [`-(${inner})`, inner], ['g + 3', 'g + 40'], [z - 55, z - 52], ZINC), RODS(z - 40),
];
const RODS = (z, x = 115) => [-1, 1].flatMap((s, i) => [bar(`draadeind-${i + 1}`, [[-45, z], ['g + 34', z]], 12, ZINC, { out: true, dx: s * x }), knob(`moer-${i + 1}`, [['g - 8', 6], ['g - 8', 11], ['g', 11], ['g', 6]], ZINC, { dx: s * x, dz: z })]);
/** Waste: bend 90 mm, a clamp with rings and its holder on the lower rail. `y` is the axis of the upright pipe behind the front of the frame. */
const waste = (y = 105, z = 230, low = '-v') => [
  bar('afvoerbocht', [['g - 4', z], [`g + ${y}`, z], [`g + ${y}`, low]], 90, PLAIN, { out: true, r: 62, di: 83 }),
  knob('afvoermof', [['g - 14', 45], ['g - 14', 54], ['g + 2', 54], ['g + 2', 50], ['g + 12', 50], ['g + 12', 54], ['g + 20', 54], ['g + 20', 50], ['g + 34', 50], ['g + 34', 45]], PLAIN, { dz: z }),
  knob('aansluitbuis-afvoer', [[0, 41], [0, 45], ['g - 4', 45], ['g - 4', 41]], PLAIN, { dz: z }),
sheet('afvoerbeugel', [[[-64, -68], [64, -68], [64, -10], ...Array.from({ length: 13 }, (_, i) => ((-10 - i * (160 / 12)) * Math.PI) / 180).map((a) => [(55 * Math.cos(a)).toFixed(3), (55 * Math.sin(a)).toFixed(3)]), [-64, -10]]], 'g + 38', 5, ZINC, z - 38.8),
];
/** Flush pipe from the cistern bottom, with its bend and the sleeve to the bowl. */
const flushPipe = (y, from, z = 366) => [
  bar('spoelbuis', [['g - 2', z], [`g + ${y}`, z], [`g + ${y}`, from]], 56, PLAIN, { out: true, r: 42, di: 50 }), knob('aansluitbuis-spoeling', [[0, 18], [0, 22], ['g + 4', 22], ['g + 4', 18]], PLAIN, { dz: z }),
  post('spoelmoer', [[0, 28], [0, 37], [26, 37], [26, 28]], PLAIN, { dy: `g + ${y}`, dz: `${from} - 12` }),
];
const hose = (y, top, x = -194) => bar('mantelbuis', [[`g + ${y}`, top], [`g + ${y}`, top - 110], [`g + ${y + 62}`, top - 190], [`g + ${y + 58}`, 372], ['g + 42', 345]], 24, PLAIN, { out: true, r: 28, di: 20, dx: x });
/** The water connection on top of the cistern: a stop valve with its nut. */
const inlet = (y, z, x = -45) => [post('wateraansluiting', [[-6, 0], [-6, 14], [2, 14], [2, 10.5], [20, 10.5], [20, 0]], 'metaal-messing', { dx: x, dy: `g + ${y}`, dz: z }), post('wartel', [[2, 10.5], [2, 15], [10, 15], [10, 10.5]], 'metaal-messing', { dx: x, dy: `g + ${y}`, dz: z })];
/** The opening for service behind the flush plate. */
const opening = (b, z0, z1, depth) => [sheet('inbouwkader', [rect(b / 2, (z1 - z0) / 2), rect(b / 2 - 4, (z1 - z0) / 2 - 4)], 0, `g + ${depth}`, PLAIN, (z0 + z1) / 2), ...[-1, 1].map((s, i) => bar(`plaatbout-${i + 1}`, [[2, (z0 + z1) / 2], [`g + ${depth}`, (z0 + z1) / 2]], 7, PLAIN, { out: true, dx: s * (b / 2 - 12) }))];

/** Cistern of 12 cm: a lower tank with a sloping bottom, two panels with cut corners, and a stepped upper tank. y counts from the front of the frame. */
const tank = (y, z = 558, zinc = {}) => {
  const d = z - 558;
  const panel = [[-208, 812], [-208, 830], [-193, 830], [-193, 889], [-150, 911], [150, 911], [193, 889], [193, 830], [208, 830], [208, 812]].map(([x, v]) => [x, v - 861.5]);
  return [
    sheet('onderbak', [[[-208, 596], [-35, 558], [35, 558], [208, 596], [208, 812], [-208, 812]].map(([x, v]) => [x, v - 685])], `g + ${y}`, 116, PLAIN, 685 + d),
    sheet('voorpaneel', [panel], `g + ${y}`, 6, PLAIN, 861.5 + d), sheet('achterpaneel', [panel], `g + ${y + 110}`, 6, PLAIN, 861.5 + d),
    along('bovenbak', [[6, 812], [110, 812], [110, 1015], [104, 1021], [63, 1021], [63, 1068], [57, 1074], [12, 1074], [6, 1068]].map(([v, w]) => [v, w]), -202, 404, PLAIN, [`g + ${y + 58}`, 943 + d]),
    ...[-120, 0, 120].map((x, i) => box(`rib-${i + 1}`, [x - 4, x + 4], [`g + ${y - 2}`, `g + ${y}`], [625 + d, 750 + d], PLAIN)), box('merkplaatje', [-52, 52], [`g + ${y - 1.5}`, `g + ${y}`], [775 + d, 803 + d], PLAIN),
    post('aftapstuk', [[-22, 0], [-22, 33], [2, 33], [2, 0]], PLAIN, { dy: `g + ${y + 65}`, dz: 558 + d }),
  ];
};
/** Cistern of Omega: low and wide, 24 cm of tank with a narrower top; z is its bottom. */
const lowTank = (y, z) => [
  sheet('onderbak', [[[-208, -100], [-60, -123], [60, -123], [208, -100], [208, 109], [194, 123], [-194, 123], [-208, 109]]], `g + ${y}`, 120, PLAIN, `${z} + 123`),
  along('bovenbak', [[9, 0], [114, 0], [114, 122], [106, 130], [17, 130], [9, 122]], -209, 418, PLAIN, [`g + ${y + 61.5}`, `${z} + 311`]),
  ...[-120, 0, 120].map((x, i) => box(`rib-${i + 1}`, [x - 4, x + 4], [`g + ${y - 2}`, `g + ${y}`], [`${z} + 40`, `${z} + 150`], PLAIN)), box('merkplaatje', [-52, 52], [`g + ${y - 1.5}`, `g + ${y}`], [`${z} + 170`, `${z} + 198`], PLAIN),
];
const LOWER = (inner) => channel('onderregel', `-(${inner})`, inner, 136, 166);

const COLOURS = {
  ...Object.fromEntries(['stijl-links', 'stijl-rechts', 'bovenregel', 'draagregel', 'draagregel-boven', 'draagregel-onder', 'onderregel', 'zijframe-links', 'zijframe-rechts', 'zijframe-boven', 'zijframe-onder', 'dwarsregel', 'dwarsregel-boven', 'dwarsregel-midden', 'dwarsregel-onder', 'dwarsregel-afvoer', 'kraanregel', 'bovenlijst'].map((k) => [k, PAINT.blue])),
  ...Object.fromEntries(['poot-links', 'poot-rechts', 'voetplaat-links', 'voetplaat-rechts', 'draadeind', 'moer'].map((k) => [k, PAINT.zinc])),
  onderbak: PAINT.tank, bovenbak: PAINT.tank, voorpaneel: PAINT.panel, achterpaneel: PAINT.panel, rib: PAINT.panel, merkplaatje: PAINT.label, inbouwkader: PAINT.box, plaatbout: PAINT.box,
  afvoerbocht: PAINT.black, afvoermof: PAINT.black, 'aansluitbuis-afvoer': PAINT.grey, spoelbuis: PAINT.black, 'aansluitbuis-spoeling': PAINT.grey, spoelmoer: PAINT.grey, aftapstuk: PAINT.grey, mantelbuis: PAINT.grey, schuif: PAINT.box, schuifbuis: PAINT.box,
};
const SHAPE = 'De maten van frame, reservoir en leidingen zijn overgenomen; de vorm is zelf getekend, zonder het binnenwerk van het reservoir.';
const NOTE = `${SHAPE} De kleuren zijn een benadering. De wand zelf is niet getekend.`;
const USE = 'De artikelnummers en de maten van frame, reservoir en leidingen';
const HALF = [size('hf', 'h_f', 'Hoogte frame boven de vloer', 'Height of the frame above the floor'), size('bf', 'b_f', 'Breedte frame', 'Width of the frame')];
const article = (nl, en, values, number, more = [], colours) => ({ ...type(`${nl}, ${number}`, `${en}, ${number}`, values, [number, number.replaceAll('.', ''), ...more], number.replaceAll('.', '-').toLowerCase()), ...(colours ? { colours } : {}) });

/** The whole frame for a wall-hung toilet with a cistern of 12 cm, used behind a toilet as well. */
export const FRAME = [frame('bf / 2', 'hf'), rail('bf / 2', 'hf'), carrier('bf / 2 - 38'), channel('onderregel', '38 - bf / 2', 'bf / 2 - 38', 136, 166), waste(), flushPipe(69, 560), hose(44, 640), tank(4), inlet(39, 1074), opening(212, 935, 1065, 10)];
export const FRAME_COLOURS = COLOURS;
const wc = (id, nl, en, text, nodes, types, preview, parameters = HALF, more = '') => part(id, [`Geberit ${nl}`, `Geberit ${en}`], text, 'IfcSanitaryTerminal', 400, preview, [...parameters, ROOM, BUILD], nodes, types, USE, more ? `${NOTE} ${more}` : NOTE, COLOURS);
const sideFrame = [
  box('zijframe-links', [-440, -400], ['g', 'g + 40'], [-20, 1120], ZINC), box('zijframe-rechts', [400, 440], ['g', 'g + 40'], [-20, 1120], ZINC),
  ...[['boven', 1080, 1120], ['onder', -20, 20]].flatMap(([n, z0, z1]) => [[-400, -212], [212, 400]].map(([x0, x1], i) => box(`zijframe-${n}-${i + 1}`, [x0, x1], ['g', 'g + 40'], [z0, z1], ZINC))),
];
const SLIDE = [
  sheet('schuif', [[[-105, -90], [-60, -146], [60, -146], [105, -90], [105, 80], [40, 146], [-40, 146], [-105, 80]], rounded(92, 200, 44)], 'g - 20', 18, PLAIN, 326), box('schuifbuis', [-18, 18], ['g + 2', 'g + 38'], [466, 902], PLAIN), channel('dwarsregel', -174, 174, 902, 932),
];
const DUOFIX = ['Duofix', 'inbouwreservoir'];
const S = 'Sigma';
const WC = [
  wc('geberit-duofix-wc', 'Duofix voor wandcloset, Sigma 12 cm', 'Duofix for wall-hung toilet, Sigma 12 cm', ['Blauw inbouwframe van 112 cm met een Sigma-reservoir, bediening aan de voorkant.', 'Blue in-wall frame of 112 cm with a Sigma cistern, operated from the front.'], FRAME,
    [['111.308.00.5', '', ''], ['111.354.00.5', ', 4 liter', ', 4 litre'], ['111.364.00.5', ', geurafzuiging extern', ', external odour extraction'], ['111.358.00.5', ', geurafzuiging koolfilter', ', odour extraction with filter']].map(([n, nl, en]) => article(`Duofix H112 ${S}${nl}`, `Duofix H112 ${S}${en}`, { hf: 1120, bf: 500 }, n, DUOFIX)), '111-308-00-5', HALF, 'De leiding en het filter voor geurafzuiging zijn niet getekend.'),
  wc('geberit-duofix-verstelbaar', 'Duofix voor wandcloset, instelbare hoogte', 'Duofix for wall-hung toilet, adjustable height', ['Smal inbouwframe waarbij de hoogte van het toilet na de montage is te verstellen tot 49 cm.', 'Narrow in-wall frame in which the height of the toilet can be changed after installation, up to 49 cm.'],
    [frame('bf / 2', 'hf', 40), carrier('bf / 2 - 40'), channel('onderregel', '40 - bf / 2', 'bf / 2 - 40', 107, 167), waste(120, 230), flushPipe(113, 560), hose(86, 640, -170), tank(48), inlet(83, 1074), opening(212, 935, 1065, 54), SLIDE],
    [['111.350.00.5', ', bij montage', ', on installation'], ['111.396.00.5', ', na montage', ', after installation']].map(([n, nl, en]) => article(`Duofix H112 ${S} hoogte instelbaar${nl}`, `Duofix H112 ${S} adjustable height${en}`, { hf: 1122, bf: 424 }, n, DUOFIX)), '111-396-00-5', HALF, 'De schuif is getekend zoals bij instelling na de montage.'),
  wc('geberit-duofix-armsteunen', 'Duofix voor wandcloset met armsteunen', 'Duofix for wall-hung toilet with armrests', ['Breed inbouwframe met zijvelden waar armsteunen aan vastgemaakt kunnen worden.', 'Wide in-wall frame with side fields to which armrests can be fixed.'],
    [frame(212, 'hf', 40), rail(212, 'hf', 40), sideFrame, ...[['links', -400, -212], ['rechts', 212, 400]].map(([n, x0, x1]) => box(`zijpaneel-${n}`, [x0, x1], ['g + 5', 'g + 23'], [250, 1010], 'hout-plaatmateriaal-multiplex')), carrier(172), LOWER(172), waste(), flushPipe(114, 560), hose(87, 640, -170), tank(49), inlet(84, 1074), opening(212, 935, 1065, 55)],
    [['111.375.00.5', ', voorbereid', ', prepared'], ['111.904.00.5', ', hoogte instelbaar na montage', ', height adjustable after installation']].map(([n, nl, en]) => article(`Duofix H112 ${S} armsteunen${nl}`, `Duofix H112 ${S} armrests${en}`, { hf: 1120 }, n, [...DUOFIX, 'MIVA'])), '111-375-00-5', HALF.slice(0, 1), 'De schuif van de instelbare uitvoering is niet getekend.'),
  wc('geberit-duofix-omega', 'Duofix voor wandcloset, Omega 12 cm', 'Duofix for wall-hung toilet, Omega 12 cm', ['Inbouwframe van 112 cm met een Omega-reservoir en een kleine opening aan de voorkant.', 'In-wall frame of 112 cm with an Omega cistern and a small opening at the front.'],
    [frame('bf / 2', 'hf'), rail('bf / 2', 'hf'), carrier('bf / 2 - 38', 360), channel('onderregel', '38 - bf / 2', 'bf / 2 - 38', 126, 156), waste(96, 220), flushPipe(69, 700, 357), hose(25, 700), lowTank(0, 694), inlet(60, 1070, -156), opening(184, 943, 1057, 9)],
    [article('Duofix H112 Omega', 'Duofix H112 Omega', { hf: 1120, bf: 500 }, '111.067.00.1', DUOFIX)], '111-067-00-1'),
  wc('geberit-duofix-omega-laag', 'Duofix voor wandcloset, Omega laag', 'Duofix for wall-hung toilet, Omega low', ['Laag inbouwframe van 82 of 98 cm, bediening van boven of van voren.', 'Low in-wall frame of 82 or 98 cm, operated from the top or the front.'],
    [frame('bf / 2', 'hf'), rail('bf / 2', 'hf'), carrier('bf / 2 - 38', 360), channel('onderregel', '38 - bf / 2', 'bf / 2 - 38', 126, 156), waste(90, 220), flushPipe(89, 'hf - 382', 357), bar('mantelbuis', [['g + 45', 'hf - 380'], ['g + 45', 345]], 24, PLAIN, { out: true, di: 20, dx: -194 }),
      lowTank(20, 'hf - 390'), box('inbouwkader', [-106, 106], ['g + 41', 'g + 140'], ['hf - 14', 'hf + 76'], PLAIN), box('bedieningsplaat', [-92, 92], ['g + 34', 'g + 146'], ['hf + 76', 'hf + 91'], PLAIN)],
    [['111.010.00.1', 'H82', 822], ['111.037.00.1', 'H98', 982]].map(([n, h, hf]) => article(`Duofix ${h} Omega`, `Duofix ${h} Omega`, { hf, bf: 500 }, n, DUOFIX)), '111-037-00-1'),
  wc('geberit-duofix-sigma-8', 'Duofix voor wandcloset, Sigma 8 cm', 'Duofix for wall-hung toilet, Sigma 8 cm', ['Inbouwframe van 114 cm met een plat reservoir, voor een dunne voorzetwand.', 'In-wall frame of 114 cm with a flat cistern, for a thin wall lining.'],
    [frame('bf / 2', 'hf'), rail('bf / 2', 'hf'), carrier('bf / 2 - 38'), channel('onderregel', '38 - bf / 2', 'bf / 2 - 38', 136, 166), waste(58, 230), flushPipe(45, 460), hose(12, 586, -190),
      sheet('onderbak', [[[-205, -270], [-60, -313], [60, -313], [205, -270], [205, 290], [180, 314], [-180, 314], [-205, 290]]], 'g + 1', 76, PLAIN, 771), sheet('voorpaneel', [rounded(330, 210, 14)], 'g - 1', 2, PLAIN, 665), box('merkplaatje', [-52, 52], ['g - 2.5', 'g - 1'], [735, 765], PLAIN), opening(212, 935, 1065, 3)],
    [article('Duofix H114 Sigma 8 cm', 'Duofix H114 Sigma 8 cm', { hf: 1140, bf: 500 }, '111.794.00.1', DUOFIX)], '111-794-00-1'),
  wc('geberit-kombifix', 'Kombifix voor wandcloset', 'Kombifix for wall-hung toilet', ['Reservoir in een stalen bak om in te metselen, met bevestiging voor een wandcloset.', 'Cistern in a steel tray to be bricked in, with fixings for a wall-hung toilet.'],
    [...[-1, 1].map((s, i) => box(`stijl-${i ? 'rechts' : 'links'}`, s < 0 ? [-210, -207] : [207, 210], ['g', 'g + 120'], [320, 910], ZINC)), ...[-1, 1].map((s, i) => box(`zijframe-${i ? 'rechts' : 'links'}`, s < 0 ? [-207, -180] : [180, 207], ['g', 'g + 3'], [320, 910], ZINC)), box('draagregel-onder', [-180, 180], ['g', 'g + 3'], [320, 345], ZINC), box('onderregel', [-207, 207], ['g + 3', 'g + 120'], [320, 323], ZINC), RODS(330), waste(72, 230, -20), flushPipe(67, 565, 371), hose(40, 613, -170), tank(2, 563), inlet(66, 1079, 0), opening(212, 940, 1070, 8)],
    [article('Kombifix H108 Sigma', 'Kombifix H108 Sigma', {}, '110.373.00.5', ['Kombifix', 'inbouwreservoir'])], '110-373-00-5', [], 'De afvoerbocht is recht naar beneden getekend.'),
  wc('geberit-gis', 'GIS voor wandcloset', 'GIS for wall-hung toilet', ['Element voor een wand van GIS-profielen, met een frame van 90 cm breed.', 'Element for a wall of GIS profiles, with a frame 90 cm wide.'],
    [frame(250, 1180, 40), box('bovenregel', [-450, 450], ['g', 'g + 30'], [1140, 1180], ZINC), box('zijframe-links', [-450, -420], ['g', 'g + 30'], ['-v', 1140], ZINC), box('zijframe-rechts', [420, 450], ['g', 'g + 30'], ['-v', 1140], ZINC), box('bovenlijst', [-270, 270], ['g + 135', 'g + 165'], [1150, 1180], ZINC), carrier(210), LOWER(210), waste(), flushPipe(66, 560), hose(38, 640, -170), tank(0), inlet(34, 1074), opening(212, 935, 1065, 6)],
    [article('GISeasy H120 Sigma', 'GISeasy H120 Sigma', {}, '442.020.00.5', ['GISeasy', 'GIS', 'inbouwreservoir'])], '442-020-00-5', []),
  wc('geberit-sanbloc', 'Sanbloc voor wandcloset', 'Sanbloc for wall-hung toilet', ['Reservoir in een bekleed blok dat tegen de muur komt en daarna betegeld wordt.', 'Cistern in a clad block that stands against the wall and is then tiled.'],
    [sheet('blok', [rect(255, 425), rect(106, 65).map(([x, z]) => [x, `${z} + 265`])], 'g', 12, 'gips', 735), box('blok-links', [-255, -243], ['g + 12', 'g + 169'], [310, 1160], 'gips'), box('blok-rechts', [243, 255], ['g + 12', 'g + 169'], [310, 1160], 'gips'), box('blok-boven', [-243, 243], ['g + 12', 'g + 169'], [1148, 1160], 'gips'), ...[-1, 1].flatMap((s, i) => [box(`poot-${i ? 'rechts' : 'links'}`, [s * 101 - 21, s * 101 + 21], ['g + 2', 'g + 17'], ['5 - v', 342], ZINC), box(`voetplaat-${i ? 'rechts' : 'links'}`, [s * 115 - 41, s * 115 + 41], ['g', 'g + 42'], ['-v', '5 - v'], ZINC)]), RODS(330), waste(), flushPipe(80, 560), hose(53, 640, -170), tank(15), inlet(50, 1074), opening(212, 935, 1065, 21)],
    [article('Sanbloc H112 Sigma', 'Sanbloc H112 Sigma', {}, '440.312.00.5', ['Sanbloc', 'inbouwreservoir'])], '440-312-00-5', []),
];

const cross = (id, z0, z1, y0 = 0, y1 = 20) => box(id, ['38 - bf / 2', 'bf / 2 - 38'], [`g + ${y0}`, `g + ${y1}`], [z0, z1], ZINC);
const BASIN_WASTE = [bar('afvoerbocht', [['g - 5', 520], ['g + 45', 520], ['g + 45', 420]], 50, PLAIN, { out: true, r: 34, di: 44 }), knob('afvoermof', [['g + 14', 25], ['g + 14', 33], ['g + 27', 33], ['g + 27', 25]], PLAIN, { dz: 520 }), knob('aansluitbuis-afvoer', [[0, 21], [0, 25], ['g - 5', 25], ['g - 5', 21]], PLAIN, { dz: 520 }), box('afvoerbeugel', [-8, 8], ['g + 5', 'g + 45'], [553, 607], ZINC)];
const valves = (x, z) => [-1, 1].flatMap((s, i) => [knob(`kraanaansluiting-${i + 1}`, [['g - 10', 9], ['g - 10', 17], ['g + 38', 17], ['g + 38', 9]], 'metaal-messing', { dx: s * x, dz: z }), bar(`waterleiding-${i + 1}`, [['g + 28', z + 14], ['g + 28', z + 59]], 20, 'metaal-messing', { out: true, dx: s * x })]);
const BASIN = [frame('bf / 2', 'hf'), rail('bf / 2', 'hf'), cross('dwarsregel-boven', 785, 815), cross('dwarsregel-midden', 690, 720), cross('dwarsregel-afvoer', 549, 632, 4, 7), RODS(800, 95)];
const OTHERS = [
  part('geberit-duofix-wastafel', ['Geberit Duofix voor wastafel, staande kraan', 'Geberit Duofix for washbasin, basin mixer'], ['Inbouwframe van 112 cm met draadeinden voor de wastafel en aansluitingen voor een staande kraan.', 'In-wall frame of 112 cm with threaded rods for the basin and connections for a basin mixer.'], 'IfcSanitaryTerminal', 400, '111-434-00-1', [...HALF, ROOM, BUILD], [BASIN, BASIN_WASTE, valves(152, 604)],
    [article('Duofix wastafel H112, staande kraan', 'Duofix washbasin H112, basin mixer', { hf: 1120, bf: 500 }, '111.434.00.1', ['Duofix'])], USE, `${NOTE}`, COLOURS),
  part('geberit-duofix-wastafel-sifon', ['Geberit Duofix voor wastafel, inbouwsifon', 'Geberit Duofix for washbasin, concealed trap'], ['Inbouwframe van 112 cm met een sifon in de wand, zodat onder de wastafel ruimte blijft.', 'In-wall frame of 112 cm with a trap in the wall, so that there is room below the basin.'], 'IfcSanitaryTerminal', 400, '111-480-00-1', [...HALF, ROOM, BUILD],
    [BASIN, valves(152, 604), sheet('sifonbak', [rect(120, 120), rect(112, 112)], 0, 'g + 70', PLAIN, 592), box('sifonbak-achter', [-120, 120], ['g + 70', 'g + 74'], [472, 712], PLAIN), loft('sifon', [ring(515, 'g + 60', 'g + 6', 80, 4), ring(530, 'g + 64', 'g + 2', 92, 4), ring(628, 'g + 64', 'g + 2', 92, 4), ring(640, 'g + 58', 'g + 8', 80, 4)], PLAIN), post('afvoerbocht', [[377, 22], [377, 28], [515, 28], [515, 22]], PLAIN, { dy: 'g + 38' }), knob('aansluitbuis-afvoer', [[0, 16], [0, 20], ['g + 2', 20], ['g + 2', 16]], PLAIN, { dz: 605 })],
    [article('Duofix wastafel H112, inbouwsifon', 'Duofix washbasin H112, concealed trap', { hf: 1120, bf: 500 }, '111.480.00.1', ['Duofix'])], USE, `${NOTE} De vorm van de sifon is vereenvoudigd.`, { ...COLOURS, sifonbak: PAINT.box, 'sifonbak-achter': PAINT.box, sifon: PAINT.grey }),
  part('geberit-duofix-wastafel-wandkraan', ['Geberit Duofix voor wastafel, wandkraan', 'Geberit Duofix for washbasin, wall mixer'], ['Inbouwframe van 130 cm met een regel voor een kraan op de wand.', 'In-wall frame of 130 cm with a rail for a mixer on the wall.'], 'IfcSanitaryTerminal', 400, '111-437-00-1', [...HALF, ROOM, BUILD], [BASIN, cross('kraanregel', 1070, 1130, 42, 46), BASIN_WASTE, valves(76.5, 1100)],
    [article('Duofix wastafel H130, wandkraan opbouw', 'Duofix washbasin H130, exposed wall mixer', { hf: 1300, bf: 500 }, '111.437.00.1', ['Duofix'])], USE, `${NOTE} De twee aansluitingen zijn 153 mm hart op hart getekend.`, COLOURS),
  part('geberit-duofix-urinoir', ['Geberit Duofix voor urinoir', 'Geberit Duofix for urinal'], ['Inbouwframe van 115 cm met een bak voor de spoelkraan en vier verstelbare regels.', 'In-wall frame of 115 cm with a box for the flush valve and four adjustable rails.'], 'IfcSanitaryTerminal', 400, '111-616-00-1', [...HALF, ROOM, BUILD],
    [frame('bf / 2', 'hf'), rail('bf / 2', 'hf'), box('onderregel', ['38 - bf / 2', 'bf / 2 - 38'], ['g', 'g + 40'], [100, 140], ZINC), cross('dwarsregel-boven', 903, 1035, 2, 5), cross('dwarsregel', 753, 815, 2, 5), cross('dwarsregel-midden', 620, 670, 2, 5), cross('dwarsregel-onder', 430, 492, 2, 5), sheet('inbouwkader', [rect(50, 50), rect(46, 46)], 0, 'g + 2', PLAIN, 1000), box('spoelkast', [-78, 78], ['g + 5', 'g + 60'], [926, 1074], PLAIN), bar('spoelbuis', [[0, 780], ['g + 28', 780], ['g + 28', 926]], 32, PLAIN, { out: true, r: 22, di: 26 }), bar('waterleiding', [[-150, 1000], [-78, 1000]], 20, 'metaal-messing', { dy: 'g + 30' }),
      bar('afvoerbocht', [['g - 18', 440], ['g + 47', 440], ['g + 47', 350]], 60, PLAIN, { out: true, r: 38, di: 54 }), knob('afvoermof', [['g + 6', 30], ['g + 6', 37], ['g + 20', 37], ['g + 20', 30]], PLAIN, { dz: 440 }), ...[-1, 1].map((s, i) => bar(`draadeind-${i + 1}`, [[-30, 655], ['g + 8', 655]], 8, ZINC, { out: true, dx: s * 105 }))],
    [article('Duofix urinoir H115', 'Duofix urinal H115', { hf: 1150, bf: 500 }, '111.616.00.1', ['Duofix'])], USE, NOTE, { ...COLOURS, spoelkast: PAINT.box }),
  part('geberit-ap140', ['Geberit AP140 opbouwreservoir', 'Geberit AP140 exposed cistern'], ['Laaghangend reservoir aan de wand achter een staand toilet.', 'Low cistern on the wall behind a floor-standing toilet.'], 'IfcFlowStorageDevice', 300, '140-317-10-1', [B, size('l', 'd', 'Diepte', 'Depth'), H, free('zo', 'z_o', 'Hoogte onderkant', 'Height of the bottom', 395, 100)],
    [loft('reservoir', [ring('zo', -10, '18 - l', 'b - 40', 8), ring('zo + 25', 0, '4 - l', 'b - 6', 8), ring('zo + h - 34', 0, '-l', 'b', 8)], PLAIN), loft('deksel', [ring('zo + h - 34', 0, '-l', 'b', 8), ring('zo + h - 32', -1, '2 - l', 'b - 4', 8), ring('zo + h - 30', 0, '-l', 'b', 8), ring('zo + h - 8', 0, '-l', 'b', 8), ring('zo + h', -6, '10 - l', 'b - 14', 8)], PLAIN),
      bar('spoelbuis', [[-68, 'zo + 5'], [-68, 180], [-210, 180]], 50, PLAIN, { out: true, r: 60, di: 44 }), post('wartel', [[-34, 25], [-34, 34], [2, 34], [2, 25]], PLAIN, { dy: -68, dz: 'zo' }), node('knop', 'box', { x0: -62, x1: 62, y0: '-0.74 * l', y1: '-0.28 * l', z0: 'zo + h', z1: 'zo + h + 4' }, { material: CHROME }), bar('waterleiding', [['-b / 2 - 22', 'zo + h - 70'], ['8 - b / 2', 'zo + h - 70']], 18, 'metaal-messing', { dy: -60 })],
    [article('AP140', 'AP140', { b: 410, l: 138, h: 405 }, '140.317.10.1', ['opbouwreservoir'])], 'Het artikelnummer en de buitenmaten', `${PLAIN_NOTE} De ronding, de deksel en de knop zijn een aanname.`, { reservoir: [0.95, 0.95, 0.94, 0.7], deksel: [0.95, 0.95, 0.94, 0.7], spoelbuis: [0.93, 0.93, 0.92, 0.6], wartel: [0.85, 0.86, 0.87, 0.5] }),
];

// Flush plates, with the colours of the plate, the ring and the buttons.
const F = { white: [0.96, 0.96, 0.95, 0.65], gloss: [0.82, 0.84, 0.87, 1], matt: [0.62, 0.64, 0.67, 0.35], black: [0.045, 0.045, 0.05, 0.75], brass: [0.8, 0.62, 0.27, 0.85], gold: [0.84, 0.66, 0.24, 1], steel: [0.7, 0.71, 0.72, 0.6], umber: [0.24, 0.17, 0.12, 0.95], green: [0.68, 0.84, 0.78, 0.9], smoke: [0.3, 0.32, 0.34, 1], open: [0.86, 0.79, 0.66, 0.2] };
const FINISH = {
  11: ['alpienwit', 'alpine white', 'white', 'white', 'white'], DT: ['edelmessing', 'brass', 'brass', 'brass', 'brass'], KA: ['glans en mat verchroomd', 'gloss and matt chrome', 'gloss', 'gloss', 'matt'], DW: ['gitzwart RAL 9005', 'jet black RAL 9005', 'black', 'black', 'black'], 21: ['glans verchroomd', 'gloss chrome', 'gloss', 'gloss', 'gloss'], 46: ['mat verchroomd', 'matt chrome', 'matt', 'matt', 'matt'],
  KH: ['glans, mat, glans verchroomd', 'gloss, matt, gloss chrome', 'gloss', 'matt', 'gloss'], KN: ['mat, glans, mat verchroomd', 'matt, gloss, matt chrome', 'matt', 'gloss', 'matt'], SN: ['rvs geborsteld en gepolijst', 'stainless steel brushed and polished', 'steel', 'gloss', 'steel'], KJ: ['wit, glans verchroomd, wit', 'white, gloss chrome, white', 'white', 'gloss', 'white'], KK: ['wit, goud, wit', 'white, gold, white', 'white', 'gold', 'white'], KL: ['wit, mat verchroomd, wit', 'white, matt chrome, white', 'white', 'matt', 'white'], KM: ['zwart, glans verchroomd, zwart', 'black, gloss chrome, black', 'black', 'gloss', 'black'],
  KQ: ['alpienwit', 'alpine white', 'white', 'steel', 'white'], KR: ['gitzwart RAL 9005', 'jet black RAL 9005', 'black', 'steel', 'black'], SI: ['wit glas', 'white glass', 'white', 'steel', 'steel'], SJ: ['zwart glas', 'black glass', 'black', 'steel', 'steel'], SQ: ['umbra glas', 'umber glass', 'umber', 'steel', 'steel'], SE: ['groen melkglas', 'green frosted glass', 'green', 'steel', 'steel'], SD: ['spiegelend rookglas', 'reflecting smoked glass', 'smoke', 'steel', 'steel'], GH: ['geborsteld chroom', 'brushed chrome', 'steel', 'gloss', 'steel'], '00': ['vrij in te vullen', 'to be filled in freely', 'open', 'steel', 'steel'],
};
const FULL = ['KH', 'KN', 'SN', 'KJ', 'KK', 'KL', 'KM'];
/** A button of b by h with corners r, its middle at (x, z) on the plate, with a rim of w round it. */
const button = (id, b, h, r, x, z, w = 2.5, [t, zp] = ['t', 'zp']) => [
  sheet(id, [rounded(b, h, r)], `-(${t}) - 3`, 3, PLAIN, `${zp} + (${z})`, x),
  ...(w ? [sheet(`rand-${id}`, [rounded(b + 2 * w, h + 2 * w, r + w), rounded(b + 0.6, h + 0.6, r + 0.3)], `-(${t}) - 1.500`, 1.5, PLAIN, `${zp} + (${z})`, x)] : []),
];
const round = (id, d, x, z, w) => button(id, d, d, d / 2, x, z, w);
const PLATES = [
  ['Sigma01', '115.770', '5', [246, 164, 15], ['11', '21', '46', 'KA', 'DT', 'DW'], [button('knop-groot', 101, 94, 12, 36, 0), button('knop-klein', 62, 94, 12, -53, 0)], 'Twee rechthoekige knoppen, voor een grote en een kleine spoeling.', 'Two rectangular buttons, for a large and a small flush.'],
  ['Sigma10', '115.758', '5', [246, 164, 15], FULL, [round('knop', 112, 0, -5, 5)], 'Eén ronde knop, voor spoelen en stoppen.', 'One round button, to flush and to stop.'],
  ['Sigma20', '115.778', '1', [246, 164, 15], FULL, [round('knop-groot', 74, 33, -17, 4.5), round('knop-klein', 50, -45, -17, 4)], 'Twee ronde knoppen, voor een grote en een kleine spoeling.', 'Two round buttons, for a large and a small flush.'],
  ['Sigma40', '115.600', '1', [266, 182, 22], ['KQ', 'KR', 'SI', 'SJ', 'SQ'], [button('knop', 164, 38, 3, 0, -31, 2)], 'Brede plaat met één knop en geurafzuiging.', 'Wide plate with one button and odour extraction.'],
  ['Sigma50', '115.788', '5', [246, 164, 15], ['SI', '11', 'DW', 'GH', 'SQ', 'SE', 'SD', '00'].slice(1), [button('knop-groot', 102, 42, 3, 34, -26, 1), button('knop-klein', 64, 42, 3, -53, -26, 1)], 'Gladde plaat met twee smalle knoppen.', 'Smooth plate with two narrow buttons.'],
  ['Omega20', '115.085', '1', [212, 142, 15], FULL.filter((k) => k !== 'SN'), [round('knop-groot', 74, 33, -13, 4.5), round('knop-klein', 50, -45, -13, 4)], 'Kleine plaat met twee ronde knoppen.', 'Small plate with two round buttons.'],
  ['Omega30', '115.080', '1', [212, 142, 15], FULL.filter((k) => k !== 'SN'), [button('knop-groot', 92, 86, 9, 32, 0), button('knop-klein', 56, 86, 9, -50, 0)], 'Kleine plaat met twee rechthoekige knoppen.', 'Small plate with two rectangular buttons.'],
  ['Omega60', '115.081', '1', [184, 114, 15], ['SI', 'SJ', 'SQ', 'GH'], [button('knop-groot', 106, 106, 2, 34, 0, 0), button('knop-klein', 66, 106, 2, -54, 0, 0)], 'Vlakke plaat die gelijk ligt met de wandtegels.', 'Flat plate that lies flush with the wall tiles.'],
].map(([series, number, end, [b, h, t], colours, buttons, nl, en]) => {
  const preview = { Sigma01: 'KA', Sigma10: 'KJ', Sigma20: 'KM', Sigma40: 'SQ', Sigma50: 'SE', Omega20: 'KK', Omega30: 'KH', Omega60: 'SQ' }[series];
  // Omega60 has glass or metal buttons that are the whole face.
  const drawn = new Set(['plaat', 'voorvlak', ...buttons.flat(9).map((n) => n.id)]);
  const only = (all) => Object.fromEntries(Object.entries(all).filter(([k]) => drawn.has(k)));
  const tint = (k) => { const [, , face, rim, press] = FINISH[k]; return only(series === 'Omega60' ? { plaat: F.steel, voorvlak: F.steel, knop: F[face], 'knop-groot': F[face], 'knop-klein': F[face] } : { plaat: F[face], voorvlak: F[face], ...Object.fromEntries(['knop', 'knop-groot', 'knop-klein'].flatMap((n) => [[n, F[press]], [`rand-${n}`, F[rim]]])) }); };
  return part(`geberit-${series.toLowerCase()}`, [`Geberit bedieningsplaat ${series}`, `Geberit flush plate ${series}`], [nl, en], 'IfcSanitaryTerminal', 400, `${number}.${preview}.${end}`.replaceAll('.', '-').toLowerCase(), [B, H, size('t', 't', 'Dikte', 'Thickness'), free('zp', 'z_p', 'Hoogte hart plaat boven de vloer', 'Height of the middle above the floor', series.startsWith('Omega') ? 900 : 1000, 200)],
    [plate('plaat', rounded('b', 'h', 6), '2 - t', 't - 2', PLAIN, 'zp'), plate('voorvlak', rounded('b - 3', 'h - 3', 5), '-t', 2, PLAIN, 'zp'), buttons],
    colours.map((k) => article(`${series} ${FINISH[k][0]}`, `${series} ${FINISH[k][1]}`, { b, h, t }, `${number}.${k}.${end}`, [series, 'drukplaat', 'spoelplaat'], tint(k))), 'De artikelnummers, de kleuren, de buitenmaten en de plaats van de knoppen', 'De kleuren zijn een benadering van de afwerking. De afronding van de hoeken en de randen om de knoppen zijn een aanname.');
});
/** The plate in front of a concealed cistern. */
export const FLUSH = [plate('bedieningsplaat', rounded(246, 164, 6), -13, 13, PLAIN, 1000), plate('voorvlak', rounded(243, 161, 5), -15, 2, PLAIN, 1000), button('knop-groot', 101, 94, 12, 36, 0, 2.5, [15, 1000]), button('knop-klein', 62, 94, 12, -53, 0, 2.5, [15, 1000])].flat(9);
export const FLUSH_COLOURS = { bedieningsplaat: F.gloss, voorvlak: F.gloss, 'knop-groot': F.matt, 'knop-klein': F.matt, 'rand-knop-groot': F.gloss, 'rand-knop-klein': F.gloss };

export const PRODUCTS = [...WC, ...OTHERS, ...PLATES];
export const build = () => PRODUCTS.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-geberit.mjs')) writeFamilies(PRODUCTS);
