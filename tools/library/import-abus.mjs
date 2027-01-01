// Makes the cranes and hoists of ABUS: overhead travelling cranes, the light crane rail system, jib
// cranes, a mobile gantry, chain hoists and wire rope hoists. The loads, spans, reaches and slewing
// angles are what the maker states; the shapes are our own, plain ones.
//   node tools/library/import-abus.mjs
import { IFC, SFB, T, free, size, type, writeFamilies } from './import-library-parts.mjs';
import { mass, turned, yes } from './import-cranes.mjs';
import { across, block, disc, both, on, painted, plan, pose, rods, side } from './machines.mjs';
import { bar, soft } from './shapes.mjs';

const READ = '2026-12-28';
const SITE = 'https://www.abus-kraansystemen.nl';
const BROCHURES = { hb: '/download/nl/90/hb-systeem.pdf', jib: '/download/nl/97/zwenkkranen_van_abus.pdf', gantry: '/download/nl/107/abus_portaalkraan_lpk.pdf', chain: '/download/nl/89/abucompact_electrokettingtakels.pdf', rope: '/download/nl/85/elektrische_staaldraadtakels_van_abus.pdf' };
const nl = (v) => String(v).replace('.', ',');
const slug = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const wide = (name, symbol, dutch, english, value, minimum, maximum) => ({ ...free(name, symbol, dutch, english, value, minimum), maximum });
const share = (name, symbol, dutch, english, value = 50) => ({ name, symbol, kind: 'number', unit: '%', role: 'instance', default: { number: value }, minimum: 0, maximum: 100, names: T(dutch, english) });
const LOAD = { name: 'q', symbol: 'Q', kind: 'number', unit: 't', role: 'fixed', names: T('Hijsvermogen', 'Lifting capacity') };
const flag = (name, dutch, english) => ({ name, symbol: name, kind: 'boolean', unit: '1', role: 'fixed', names: T(dutch, english) });
const worked = (name, symbol, dutch, english, more = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'computed', names: T(dutch, english), ...more });
/** A size that a reader sets, up to what the maker states for the type. */
const upTo = (limit, name, dutch, english) => ({ parameters: [size(limit, `${name}_max`, dutch, english), worked('rest', 'r', 'Ruimte tot die grens', 'Room up to that limit', { minimum: 0 })], formulas: [{ parameter: 'rest', expression: `${limit} - ${name}` }] });
const not = (name) => ({ not: name });
/** Parts that are there only when a choice of the type says so. */
const shown = (id, when, within, ...parts) => [pose(id, { countX: when.not ? `if(${when.not}, 0, 1)` : `if(${when}, 1, 0)` }, within), on(id, ...parts)];

const HOOK = wide('hk', 'h_k', 'Haak onder de ligger', 'Hook below the girder', 2500, 900, 20000);
const TRAVEL = share('p', 'p', 'Plaats van de kat', 'Place of the trolley', 60);
const RIDE = share('r', 'r', 'Plaats van de kraan', 'Place of the crane', 50);
const slide = (id, parameter, at, axis) => ({ id, kind: 'slide', parameter, pose: at, axis });
const DRIVE = [slide('kraan-rijden', 'r', 'kraan', 'Y'), slide('kat-rijden', 'p', 'kat', 'X'), slide('hijsen', 'hk', 'haak', 'Z')];
const hung = (parts, from) => [{ id: 'hijsstreng', kind: 'rope', parts, from: { pose: 'kat', at: from }, to: { pose: 'haak', at: [0, 0, 0] } }];

const make = (id, name, text, options) => {
  const { nodes, colours } = painted(...options.nodes);
  return {
    id: `abus-${id}`, name, text, folder: '66-transport', category: 'services', lod: 350, material: 'staal', classification: [IFC('IfcTransportElement'), SFB('66')], ...options, nodes, colours,
    sources: options.pages.map(([title, page, use]) => ({ name: `ABUS Kraansystemen, ${title}`, url: `${SITE}${page}`, consulted: READ, use })), preview: options.preview ?? options.types[0].id,
  };
};
/** One size, with the pages of the maker about it. */
const item = (article, name, english, values, aliases, page, brochure, id = slug(name)) => ({
  ...type(name, english, values, ['ABUS', ...aliases], id), product: { manufacturer: 'ABUS Kraansystemen', article, url: `${SITE}${page}`, ...(brochure ? { brochure: `${SITE}${BROCHURES[brochure]}` } : {}) },
});
const OWN = 'Hijsvermogen, bereik en zwenkhoek zijn van de fabrikant en gelden als grootste waarden; niet elke combinatie is leverbaar. De maten van ligger, profiel, takel en bevestiging staan niet op de site en zijn aangenomen. Vraag de fabrikant om een maattekening en de wiellasten.';

// --- Parts that the cranes share --------------------------------------------------------------------
/** A beam with flanges, along y or x: corners across it. */
const beam = (h, b, tw, tf, z = 0, y = 0) => { const at = (v) => `(${y}) + ${v}`; return [[at(`(0 - (${b}) / 2)`), z], [at(`(${b}) / 2`), z], [at(`(${b}) / 2`), `(${z}) + ${tf}`], [at(tw / 2), `(${z}) + ${tf}`], [at(tw / 2), `(${z}) + (${h}) - ${tf}`], [at(`(${b}) / 2`), `(${z}) + (${h}) - ${tf}`], [at(`(${b}) / 2`), `(${z}) + ${h}`], [at(`(0 - (${b}) / 2)`), `(${z}) + ${h}`], [at(`(0 - (${b}) / 2)`), `(${z}) + (${h}) - ${tf}`], [at(-tw / 2), `(${z}) + (${h}) - ${tf}`], [at(-tw / 2), `(${z}) + ${tf}`], [at(`(0 - (${b}) / 2)`), `(${z}) + ${tf}`]]; };
/** The same along y, with x across. */
const beamY = (id, corners, y0, y1, paint) => side(id, corners, y0, y1, paint);

/** A hook with its block; d is the diameter of the sheaves, the axle at z = 0. */
const hook = (id, d) => [
  both((s, i) => side(`${id}-wang-${i + 1}`, [[-0.55, 0.1], [-0.4, 0.55], [0.4, 0.55], [0.55, 0.1], [0.38, -0.85], [-0.38, -0.85]].map(([x, z]) => [`${x} * ${d}`, `${z} * ${d}`]), s > 0 ? `0.2 * ${d}` : `-0.28 * ${d}`, s > 0 ? `0.28 * ${d}` : `-0.2 * ${d}`, 'yellow')),
  both((s, i) => side(`${id}-streep-${i + 1}`, [[-0.36, -0.75], [0.36, -0.75], [0.4, -0.5], [-0.4, -0.5]].map(([x, z]) => [`${x} * ${d}`, `${z} * ${d}`]), s > 0 ? `0.28 * ${d}` : `-0.28 * ${d} - 3`, s > 0 ? `0.28 * ${d} + 3` : `-0.28 * ${d}`, 'warn')),
  both((s, i) => disc(`${id}-schijf-${i + 1}`, 'y', d, `${s * 0.1 - 0.05} * ${d}`, `${s * 0.1 + 0.05} * ${d}`, 'grey')),
  disc(`${id}-as`, 'y', `0.18 * ${d}`, `-0.34 * ${d}`, `0.34 * ${d}`, 'chrome'),
  block(`${id}-traverse`, [`-0.3 * ${d}`, `0.3 * ${d}`], [`-0.2 * ${d}`, `0.2 * ${d}`], [`-0.85 * ${d}`, `-0.58 * ${d}`], 'grey'),
  bar(`${id}-haak`, [[0, -0.85], [0, -1.25], [-0.28, -1.5], [-0.28, -1.86], [0.28, -1.86], [0.28, -1.54]].map(([x, z]) => [`${x} * ${d}`, `${z} * ${d}`]), `0.16 * ${d}`, 'dark', { r: `0.18 * ${d}` }),
  rods(`${id}-klep`, [[[`0.05 * ${d}`, 0, `-1.32 * ${d}`], [`0.26 * ${d}`, 0, `-1.56 * ${d}`]]], `0.05 * ${d}`, 'chrome', 6),
];
/** A drum with rope along x, its motor on one end and its gearbox on the other; the middle at y, z. */
const drum = (id, y, z, d = 'dt', l = 'lt') => [
  disc(`${id}-touw`, 'x', d, `-(${l}) / 2`, `(${l}) / 2`, 'rope', [0, y, z]),
  both((s, i) => disc(`${id}-flens-${i + 1}`, 'x', `1.22 * ${d}`, s > 0 ? `(${l}) / 2` : `-(${l}) / 2 - 24`, s > 0 ? `(${l}) / 2 + 24` : `-(${l}) / 2`, 'grey', [0, y, z])),
  soft(`${id}-kast`, 230, [`(${y}) - 0.62 * ${d}`, `(${y}) + 0.62 * ${d}`], [`(${z}) - 0.62 * ${d}`, `(${z}) + 0.62 * ${d}`], 'yellow', { x: `(${l}) / 2 + 140`, e: 14 }),
  disc(`${id}-motor`, 'x', `0.72 * ${d}`, `-(${l}) / 2 - 0.55 * ${d} - 220`, `-(${l}) / 2 - 24`, 'grey', [0, y, z]),
  Array.from({ length: 7 }, (_, i) => disc(`${id}-koelrib-${i + 1}`, 'x', `0.8 * ${d}`, `-(${l}) / 2 - 90 - ${i * 26}`, `-(${l}) / 2 - 82 - ${i * 26}`, 'grey', [0, y, z])),
  disc(`${id}-rem`, 'x', `0.6 * ${d}`, `-(${l}) / 2 - 0.55 * ${d} - 330`, `-(${l}) / 2 - 0.55 * ${d} - 220`, 'dark', [0, y, z]),
  both((s, i) => rods(`${id}-trekstang-${i + 1}`, [[[`-(${l}) / 2`, `(${y}) + ${s * 0.45} * ${d}`, `(${z}) + 0.45 * ${d}`], [`(${l}) / 2`, `(${y}) + ${s * 0.45} * ${d}`, `(${z}) + 0.45 * ${d}`]]], 34, 'light', 10)),
];
const DRUM = [size('dt', 'd_t', 'Diameter trommel', 'Drum diameter'), size('lt', 'l_t', 'Lengte trommel', 'Drum length'), size('dh', 'd_h', 'Diameter schijven hijsblok', 'Diameter of the block sheaves')];
/** The wire rope hoists by load in tonnes: drum, its length and the sheaves of the block. Assumed sizes. */
const HOISTS = { 1: [180, 620, 170], 2.5: [196, 700, 200], 3.2: [200, 740, 210], 5: [230, 800, 250], 6.3: [250, 860, 280], 8: [280, 920, 310], 10: [300, 980, 340], 12.5: [320, 1050, 370], 16: [360, 1150, 420], 20: [390, 1300, 460], 25: [420, 1450, 500], 32: [460, 1600, 560], 40: [500, 1800, 620], 50: [540, 2000, 700], 63: [600, 2200, 780], 80: [660, 2500, 880], 100: [720, 2800, 980], 120: [780, 3000, 1080] };
const hoist = (q) => { const [dt, lt, dh] = HOISTS[q]; return { q, dt, lt, dh }; };
/** A low trolley on the bottom flange of a girder; z = 0 is the underside of the flange, bf its width. */
const lowTrolley = (bf, tf = 20) => [
  both((s, i) => [
    block(`katwang-${i + 1}`, ['-0.36 * lt', '0.36 * lt'], s > 0 ? [`(${bf}) / 2 + 14`, `(${bf}) / 2 + 30`] : [`-(${bf}) / 2 - 30`, `-(${bf}) / 2 - 14`], [-150, 110], 'yellow'),
    both((q, k) => disc(`katwiel-${2 * i + k + 1}`, 'y', 110, s > 0 ? `(${bf}) / 2 - 42` : `-(${bf}) / 2 - 14`, s > 0 ? `(${bf}) / 2 + 14` : `42 - (${bf}) / 2`, 'dark', [`${q} * 0.26 * lt`, 0, tf + 55])),
  ]),
  both((s, i) => block(`katbalk-${i + 1}`, [`${s} * 0.3 * lt - 40`, `${s} * 0.3 * lt + 40`], [`-(${bf}) / 2 - 0.62 * dt - 90`, `(${bf}) / 2 + 330`], [-150, -70], 'yellow')),
  drum('trommel', `-(${bf}) / 2 - 0.62 * dt - 90`, '-0.1 * dt'),
  soft('besturingskast', '0.62 * lt', [`(${bf}) / 2 + 60`, `(${bf}) / 2 + 330`], [-190, 150], 'light', { e: 12 }),
  block('kabelschijfkast', ['-0.55 * dh', '0.55 * dh'], ['-0.2 * dh', '0.2 * dh'], ['-150', '-20'], 'dark'),
];
const ropes = (from) => rods('hijskabel', [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, y]) => [[`${x * 0.45} * dh`, `${y * 0.1} * dh`, from], [`${x * 0.45} * dh`, `${y * 0.1} * dh`, '-hk']]), 14, 'rope', 6);
/** A chain hoist that hangs below z = 0: s scales it. */
const chainHoist = (s = 'k') => [
  soft('takelhuis', `420 * ${s}`, [`-115 * ${s}`, `115 * ${s}`], [`-330 * ${s}`, `-70 * ${s}`], 'yellow', { e: 16 }),
  disc('takelmotor', 'x', `210 * ${s}`, `210 * ${s}`, `350 * ${s}`, 'grey', [0, 0, `-200 * ${s}`]), disc('takelkap', 'x', `190 * ${s}`, `-290 * ${s}`, `-210 * ${s}`, 'dark', [0, 0, `-200 * ${s}`]),
  both((q, i) => block(`ophangoog-${i + 1}`, [`${q} * 60 * ${s} - 9`, `${q} * 60 * ${s} + 9`], [`-32 * ${s}`, `32 * ${s}`], [`-80 * ${s}`, 0], 'dark')),
  soft('kettingbak', `170 * ${s}`, [`50 * ${s}`, `190 * ${s}`], [`-620 * ${s}`, `-330 * ${s}`], 'dark', { x: `-120 * ${s}`, e: 18 }),
];
const chain = (s = 'k') => rods('hijsketting', [[[0, 0, `-330 * ${s}`], [0, 0, '-hk']]], `16 * ${s}`, 'chrome', 6);
const chainHook = (s = 'k') => [disc('haakhuis', 'z', `90 * ${s}`, `-120 * ${s}`, 0, 'yellow'), bar('lasthaak', [[0, -120], [0, -170], [-34, -205], [-34, -250], [34, -250], [34, -212]].map(([x, z]) => [`${x} * ${s}`, `${z} * ${s}`]), `24 * ${s}`, 'dark', { r: `22 * ${s}` }), rods('haakklep', [[[`6 * ${s}`, 0, `-176 * ${s}`], [`32 * ${s}`, 0, `-212 * ${s}`]]], `8 * ${s}`, 'chrome', 6)];
const SCALE = { name: 'k', symbol: 'k', kind: 'number', unit: '1', role: 'fixed', minimum: 0.1, names: T('Grootte takel', 'Size of the hoist') };
/** A push button control on its cable, at x, y from the trolley. */
const pendant = (x, y, from, length = 1600) => [rods('bedieningskabel', [[[x, y, from], [x, y, `(${from}) - ${length}`]]], 16, 'hose', 8), soft('bedieningskast', 70, [`(${y}) - 35`, `(${y}) + 35`], [`(${from}) - ${length + 240}`, `(${from}) - ${length}`], 'dark', { x, e: 8 }), Array.from({ length: 4 }, (_, i) => disc(`bedieningsknop-${i + 1}`, 'y', 26, `(${y}) - 45`, `(${y}) - 35`, i ? 'light' : 'signal', [x, 0, `(${from}) - ${length + 45 + i * 48}`]))];
/** The runway at x: a beam, the rail with its top at z = 0, stops at both ends and the conductor line. */
const runway = (x, i, s, h = 'hb') => [
  beamY(`kraanbaanligger-${i}`, beam(h, `0.5 * ${h}`, 12, 20, `-40 - (${h})`, x), '-Lb / 2', 'Lb / 2', 'grey'), beamY(`kraanrail-${i}`, [[-25, -40], [25, -40], [25, -4], [21, 0], [-21, 0], [-25, -4]].map(([dx, z]) => [`(${x}) + ${dx}`, z]), '-Lb / 2', 'Lb / 2', 'dark'),
  both((q, k) => [block(`eindstop-${2 * i + k - 1}`, [`(${x}) - 60`, `(${x}) + 60`], q > 0 ? ['Lb / 2 - 30', 'Lb / 2'] : ['-Lb / 2', '30 - Lb / 2'], [0, 230], 'yellow'), disc(`stopbuffer-${2 * i + k - 1}`, 'y', 100, q > 0 ? 'Lb / 2 - 110' : '30 - Lb / 2', q > 0 ? 'Lb / 2 - 30' : '110 - Lb / 2', 'rubber', [x, 0, 150])]),
  ...(s ? [block('sleepleiding', [`(${x}) + ${s * 110} - 28`, `(${x}) + ${s * 110} + 28`], ['60 - Lb / 2', 'Lb / 2 - 60'], [-190, -110], 'orange')] : []),
];
/** An end carriage at x with two wheels on the rail. */
const carriage = (x, i, length = 'lk') => [
  block(`kopbalk-${i}`, [`(${x}) - 110`, `(${x}) + 110`], [`-(${length}) / 2`, `(${length}) / 2`], [55, 335], 'yellow'),
  both((q, k) => [disc(`loopwiel-${2 * i + k - 1}`, 'x', 230, `(${x}) - 45`, `(${x}) + 45`, 'dark', [0, `${q} * ((${length}) / 2 - 200)`, 115]), disc(`rijbuffer-${2 * i + k - 1}`, 'y', 90, q > 0 ? `(${length}) / 2` : `-(${length}) / 2 - 70`, q > 0 ? `(${length}) / 2 + 70` : `-(${length}) / 2`, 'rubber', [x, 0, 150])]),
  soft(`rijmotor-${i}`, 170, [`(${length}) / 2 - 330`, `(${length}) / 2 - 100`], [120, 300], 'grey', { x: `(${x}) + ${i === 1 ? -1 : 1} * 200`, e: 14 }),
];
const RUNWAY = [wide('Lb', 'L_b', 'Lengte kraanbaan', 'Length of the runway', 12000, 6000, 100000), yes('baan', 'baan', 'Kraanbaan tonen', 'Show the runway'), worked('hb', 'h_b', 'Hoogte kraanbaanligger', 'Depth of the runway beam'), worked('lk', 'l_k', 'Lengte kopbalk', 'Length of the end carriage'), worked('hl', 'h_l', 'Hoogte kraanligger', 'Depth of the crane girder')];
const RUN = [{ parameter: 'hb', expression: 'min(900, 10 * round((280 + 22 * q) / 10))' }, { parameter: 'lk', expression: 'max(2000, b / 6)' }];
const bridgePose = [pose('baanplaats', { countX: 'if(baan, 1, 0)' }), on('baanplaats', runway('b / 2', 1), runway('-b / 2', 2, 1)), pose('kraan', { dy: '(r / 100 - 0.5) * (Lb - lk - 500)' })];
/** A box girder with a protruding bottom flange, along x at y. */
const boxGirder = (id, y, z, x0 = '110 - b / 2', x1 = 'b / 2 - 110', paint = 'yellow') => across(id, [[-0.5, 0], [0.5, 0], [0.5, 20], [0.34, 20], [0.34, -20], [0.42, -20], [0.42, 'top'], [-0.42, 'top'], [-0.42, -20], [-0.34, -20], [-0.34, 20], [-0.5, 20]].map(([k, v]) => [`(${y}) + ${k} * bl`, v === 'top' ? `(${z}) + hl` : v < 0 ? `(${z}) + hl - 14` : `(${z}) + ${v}`]), x0, x1, paint);
const WIDTH = worked('bl', 'b_l', 'Breedte kraanligger', 'Width of the crane girder');
const over = '/kranen/bovenloopkranen';
const REACH = (max, start) => [wide('b', 'b', 'Overspanning', 'Span', start, 3000, max)];
const spread = (limit) => upTo('bm', 'b', 'Grootste overspanning', 'Largest span', limit);

// --- Overhead travelling cranes ---------------------------------------------------------------------
const SINGLE = [
  ...[1, 2.5, 3.2, 5, 6.3].map((q) => ['ELV', q, false, false]), ...[3.2, 5, 6.3, 8, 10, 12.5, 16].map((q) => ['ELK', q, true, false]), ...[2.5, 5, 6.3, 10].map((q) => ['ELS', q, true, true]),
].map(([code, q, koker, zij]) => item(code, `Bovenloopkraan ${code}, ${nl(q)} t`, `Overhead crane ${code}, ${q} t`, { ...hoist(q), koker, zij, bm: 38500 }, [code, `${code} ${nl(q)}t`, 'enkelligger', 'loopkraan', 'kraanbaan', 'brugkraan', 'takel'], `${over}/enkelligger-bovenloopkranen`, 'rope', slug(`${code}-${String(q).replace('.', '-')}t`)));
const single = make('bovenloopkraan-enkelligger', ['ABUS bovenloopkraan, enkelligger', 'ABUS overhead crane, single girder'], ['Kraan met één ligger op een kraanbaan, met een staaldraadtakel. ELV met een gewalst profiel, ELK met een kokerligger en ELS met de kat naast de ligger.', 'Crane with one girder on a runway, with a wire rope hoist. ELV with a rolled section, ELK with a box girder and ELS with the trolley beside the girder.'], {
  parameters: [...REACH(38500, 12000), ...spread().parameters, LOAD, flag('koker', 'Kokerligger', 'Box girder'), flag('zij', 'Kat naast de ligger', 'Trolley beside the girder'), RIDE, TRAVEL, HOOK, ...RUNWAY, WIDTH, ...DRUM],
  formulas: [...spread().formulas, ...RUN, { parameter: 'hl', expression: '10 * round((b / 26 + 22 * q) / 10) + 60' }, { parameter: 'bl', expression: 'max(220, 0.42 * hl)' }],
  nodes: [...bridgePose, on('kraan', carriage('b / 2', 1), carriage('-b / 2', 2)),
    shown('kokerplaats', 'koker', 'kraan', boxGirder('kokerligger', 0, 70)), shown('profielplaats', not('koker'), 'kraan', across('profielligger', beam('hl', 'bl', 16, 20, 70), '110 - b / 2', 'b / 2 - 110', 'yellow')),
    on('kraan', both((s, i) => block(`kopplaat-${i + 1}`, s > 0 ? ['b / 2 - 134', 'b / 2 - 110'] : ['110 - b / 2', '134 - b / 2'], ['-bl / 2 - 60', 'bl / 2 + 60'], [70, 335], 'yellow')), rods('vlakkabelrail', [[['200 - b / 2', 'bl / 2 + 120', 'hl + 20'], ['b / 2 - 200', 'bl / 2 + 120', 'hl + 20']]], 40, 'zinc', 4), soft('schakelkast', 700, ['bl / 2 + 20', 'bl / 2 + 270'], ['hl - 480', 'hl + 20'], 'light', { x: '750 - b / 2', e: 10 })),
    pose('kat', { dx: '(p / 100 - 0.5) * (b - 2 * lt - 900)', dy: 'if(zij, -bl / 2 - 0.62 * dt - 150, 0)', dz: 'if(zij, 0.55 * hl, 70)' }, 'kraan'),
    shown('lage-kat', not('zij'), 'kat', lowTrolley('bl')),
    shown('zijkat', 'zij', 'kat', drum('zijtrommel', 0, 0), both((s, i) => [block(`draagarm-${i + 1}`, [`${s} * 0.3 * lt - 50`, `${s} * 0.3 * lt + 50`], ['-40', '0.62 * dt + 150 + 0.75 * bl'], ['0.45 * hl + 90', '0.45 * hl + 190'], 'yellow'), block(`draagstijl-${i + 1}`, [`${s} * 0.3 * lt - 50`, `${s} * 0.3 * lt + 50`], ['0.62 * dt + 20', '0.62 * dt + 90'], ['-0.4 * hl', '0.45 * hl + 90'], 'yellow'), disc(`zijkatwiel-${i + 1}`, 'y', 150, '0.62 * dt + 150 + 0.3 * bl', '0.62 * dt + 150 + 0.45 * bl', 'dark', [`${s} * 0.3 * lt`, 0, '0.45 * hl + 145 + 0 * dt'])])),
    on('kat', ropes(-40), pendant('0.7 * lt + 300', 'bl / 2 + 180', -60)), pose('haak', { dz: '-hk' }, 'kat'), on('haak', hook('hijsblok', 'dh')),
  ],
  motion: { joints: DRIVE, links: hung(['hijskabel'], [0, 0, -40]) }, types: SINGLE, preview: 'elk-10t',
  pages: [['enkelligger bovenloopkranen', `${over}/enkelligger-bovenloopkranen`, 'De uitvoeringen, het hijsvermogen tot 16 t en de overspanning tot 38,5 m']], note: OWN,
});

const double = make('bovenloopkraan-dubbelligger', ['ABUS bovenloopkraan, dubbelligger', 'ABUS overhead crane, double girder'], ['Kraan met twee kokerliggers op een kraanbaan; de kat rijdt over rails op de liggers en de haak komt ertussen omhoog.', 'Crane with two box girders on a runway; the trolley runs on rails on the girders and the hook comes up between them.'], {
  parameters: [...REACH(42000, 18000), ...spread().parameters, LOAD, RIDE, TRAVEL, { ...HOOK, default: { number: 3500 }, minimum: 2000 }, ...RUNWAY, WIDTH, worked('sp', 's_l', 'Afstand tussen de liggers', 'Distance between the girders'), ...DRUM],
  formulas: [...spread().formulas, { parameter: 'hb', expression: 'min(1400, 10 * round((420 + 14 * q) / 10))' }, { parameter: 'lk', expression: 'max(3200, max(b / 6, sp + 1800))' }, { parameter: 'hl', expression: '10 * round((b / 24 + 9 * q) / 10) + 100' }, { parameter: 'bl', expression: 'max(260, 0.4 * hl)' }, { parameter: 'sp', expression: 'max(1200, 2.4 * dh + 0.4 * hl)' }],
  nodes: [...bridgePose, on('kraan', carriage('b / 2', 1), carriage('-b / 2', 2), both((s, i) => [boxGirder(`kokerligger-${i + 1}`, `${s} * sp / 2`, 70), across(`katrail-${i + 1}`, [[`${s} * sp / 2 - 25`, 'hl + 70'], [`${s} * sp / 2 + 25`, 'hl + 70'], [`${s} * sp / 2 + 25`, 'hl + 110'], [`${s} * sp / 2 - 25`, 'hl + 110']], '200 - b / 2', 'b / 2 - 200', 'dark')]),
    both((s, i) => block(`koppelplaat-${i + 1}`, s > 0 ? ['b / 2 - 134', 'b / 2 - 110'] : ['110 - b / 2', '134 - b / 2'], ['-sp / 2 - bl / 2 - 60', 'sp / 2 + bl / 2 + 60'], [70, 335], 'yellow')), soft('schakelkast', 1100, ['sp / 2 + bl / 2 + 20', 'sp / 2 + bl / 2 + 320'], ['hl - 700', 'hl'], 'light', { x: '900 - b / 2', e: 10 })),
    pose('kat', { dx: '(p / 100 - 0.5) * (b - 1.6 * lt - 2 * dt - 1800)', dz: 'hl + 110' }, 'kraan'),
    on('kat', both((s, i) => [block(`katligger-${i + 1}`, ['-0.62 * lt', '0.62 * lt'], [`${s} * sp / 2 - 80`, `${s} * sp / 2 + 80`], [90, 270], 'yellow'), both((q, k) => disc(`katwiel-${2 * i + k + 1}`, 'y', 220, `${s} * sp / 2 - 40`, `${s} * sp / 2 + 40`, 'dark', [`${q} * 0.5 * lt`, 0, 110]))]),
      both((s, i) => block(`katdwarsbalk-${i + 1}`, [`${s} * 0.4 * lt - 70`, `${s} * 0.4 * lt + 70`], ['80 - sp / 2', 'sp / 2 - 80'], [120, 260], 'yellow')), drum('trommel', '-0.2 * sp', '270 + 0.62 * dt'), soft('besturingskast', '0.7 * lt', ['0.22 * sp', '0.22 * sp + 320'], [270, 760], 'light', { e: 12 }),
      block('schijvenbalk', ['-0.6 * dh', '0.6 * dh'], ['-0.25 * dh', '0.25 * dh'], [60, 240], 'grey'), ropes(60)),
    pose('haak', { dz: '-hk' }, 'kat'), on('haak', hook('hijsblok', 'dh'))],
  motion: { joints: DRIVE, links: hung(['hijskabel'], [0, 0, 60]) }, preview: 'zlk-20t',
  types: [5, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 120].map((q) => item('ZLK', `Bovenloopkraan ZLK, ${nl(q)} t`, `Overhead crane ZLK, ${q} t`, { ...hoist(q), bm: 42000 }, ['ZLK', `ZLK ${q}t`, 'dubbelligger', 'tweeliggerkraan', 'loopkraan', 'kraanbaan'], `${over}/dubbelligger-bovenloopkranen`, 'rope', `zlk-${q}t`)),
  pages: [['dubbelligger bovenloopkranen', `${over}/dubbelligger-bovenloopkranen`, 'Het hijsvermogen tot 120 t en de overspanning tot 42 m']], note: `${OWN} De haakmaat telt vanaf de bovenkant van de liggers.`,
});

const under = make('hangloopkraan', ['ABUS hangloopkraan EDL', 'ABUS underslung crane EDL'], ['Kraan die onder kraanbaanliggers aan het dak hangt, zodat er geen kolommen of consoles nodig zijn.', 'Crane that hangs below runway beams on the roof, so that no columns or brackets are needed.'], {
  parameters: [...REACH(25000, 10000), ...spread().parameters, LOAD, RIDE, TRAVEL, HOOK, ...RUNWAY, WIDTH, ...DRUM], formulas: [...spread().formulas, { parameter: 'hb', expression: 'min(600, 10 * round((260 + 26 * q) / 10))' }, { parameter: 'lk', expression: 'max(1800, b / 6)' }, { parameter: 'hl', expression: '10 * round((b / 26 + 22 * q) / 10) + 60' }, { parameter: 'bl', expression: 'max(200, 0.4 * hl)' }],
  nodes: [pose('baanplaats', { countX: 'if(baan, 1, 0)' }), on('baanplaats', both((s, i) => [beamY(`kraanbaanligger-${i + 1}`, beam('hb', '0.5 * hb', 12, 20, 0, `${s} * b / 2`), '-Lb / 2', 'Lb / 2', 'grey'), both((q, k) => block(`eindstop-${2 * i + k + 1}`, [`${s} * b / 2 - 60`, `${s} * b / 2 + 60`], q > 0 ? ['Lb / 2 - 20', 'Lb / 2'] : ['-Lb / 2', '20 - Lb / 2'], [-90, 0], 'yellow'))])),
    pose('kraan', { dy: '(r / 100 - 0.5) * (Lb - lk - 200)' }), on('kraan', both((s, i) => [block(`kopbalk-${i + 1}`, [`${s} * b / 2 - 80`, `${s} * b / 2 + 80`], ['-lk / 2', 'lk / 2'], [-230, -70], 'yellow'), both((q, k) => both((o, m) => [disc(`loopwiel-${4 * i + 2 * k + m + 1}`, 'x', 110, `${s} * b / 2 + ${o} * (0.25 * hb - 24) - 18`, `${s} * b / 2 + ${o} * (0.25 * hb - 24) + 18`, 'dark', [0, `${q} * (lk / 2 - 160)`, 75]), block(`wielplaat-${4 * i + 2 * k + m + 1}`, [`${s} * b / 2 + ${o} * (0.25 * hb + 14) - 7`, `${s} * b / 2 + ${o} * (0.25 * hb + 14) + 7`], [`${q} * (lk / 2 - 160) - 90`, `${q} * (lk / 2 - 160) + 90`], [-90, 110], 'yellow')]))]),
      across('profielligger', beam('hl', 'bl', 14, 20, '-230 - hl'), '-b / 2 - 300', 'b / 2 + 300', 'yellow')),
    pose('kat', { dx: '(p / 100 - 0.5) * (b - 1.4 * lt - 500)', dz: '-230 - hl' }, 'kraan'), on('kat', lowTrolley('bl'), ropes(-40), pendant('0.7 * lt + 300', 'bl / 2 + 180', -60)), pose('haak', { dz: '-hk' }, 'kat'), on('haak', hook('hijsblok', 'dh'))],
  motion: { joints: DRIVE, links: hung(['hijskabel'], [0, 0, -40]) }, preview: 'edl-5t',
  types: [1, 2.5, 5, 6.3, 8].map((q) => item('EDL', `Hangloopkraan EDL, ${nl(q)} t`, `Underslung crane EDL, ${q} t`, { ...hoist(q), bm: 25000 }, ['EDL', 'dakkraan', 'onderhangende kraan', 'kraanbaan'], `${over}/hangloopkranen`, 'rope', slug(`edl-${String(q).replace('.', '-')}t`))),
  pages: [['hangloopkranen', `${over}/hangloopkranen`, 'Het hijsvermogen tot 8 t en de overspanning tot 25 m']], note: OWN,
});

const wall = make('consoleloopkraan', ['ABUS consoleloopkraan EWL', 'ABUS wall travelling crane EWL'], ['Kraan met een uitkragende ligger die langs de wand rijdt, onder een grotere bovenloopkraan door.', 'Crane with a cantilever girder that travels along the wall, below a larger overhead crane.'], {
  parameters: [wide('u', 'u', 'Uitlading', 'Reach', 6000, 2000, 12000), size('um', 'u_max', 'Grootste uitlading', 'Largest reach'), worked('rest', 'r', 'Ruimte tot die grens', 'Room up to that limit', { minimum: 0 }), LOAD, RIDE, TRAVEL, HOOK, ...RUNWAY, WIDTH, ...DRUM],
  formulas: [{ parameter: 'rest', expression: 'um - u' }, { parameter: 'hb', expression: '10 * round((300 + 30 * q) / 10)' }, { parameter: 'lk', expression: 'max(2600, 0.45 * u)' }, { parameter: 'hl', expression: '10 * round((u / 18 + 34 * q) / 10) + 80' }, { parameter: 'bl', expression: 'max(200, 0.42 * hl)' }],
  nodes: [pose('baanplaats', { countX: 'if(baan, 1, 0)' }), on('baanplaats', beamY('kraanbaanligger-1', beam('hb', '0.5 * hb', 12, 20, '-40 - hb'), '-Lb / 2', 'Lb / 2', 'grey'), block('kraanrail', [-25, 25], ['-Lb / 2', 'Lb / 2'], [-40, 0], 'dark'), beamY('steunligger-boven', beam('0.5 * hb', '0.5 * hb', 10, 14, 1250, -60), '-Lb / 2', 'Lb / 2', 'grey'), beamY('steunligger-onder', beam('0.5 * hb', '0.5 * hb', 10, 14, '-60 - 1.6 * hb', -60), '-Lb / 2', 'Lb / 2', 'grey')),
    pose('kraan', { dy: '(r / 100 - 0.5) * (Lb - lk - 200)' }), on('kraan', block('kopbalk', [-100, 100], ['-lk / 2', 'lk / 2'], [50, 330], 'yellow'), both((q, k) => [disc(`loopwiel-${k + 1}`, 'x', 230, -45, 45, 'dark', [0, `${q} * (lk / 2 - 220)`, 115]), block(`stijl-${k + 1}`, [-60, 60], [`${q} * (lk / 2 - 460) - 80`, `${q} * (lk / 2 - 460) + 80`], [330, 1180], 'yellow'), disc(`steunrol-${k + 1}`, 'z', 160, 1190, 1260, 'dark', ['0.25 * hb + 20', `${q} * (lk / 2 - 460)`, 0]), rods(`schoor-${k + 1}`, [[[0, `${q} * (lk / 2 - 460)`, 1050], ['0.55 * u', `${q} * 0.3 * bl`, 'hl + 40']]], 90, 'yellow', 12)]),
      block('bovenregel', [-60, 60], ['460 - lk / 2', 'lk / 2 - 460'], [1050, 1180], 'yellow'), across('kraanarm', beam('hl', 'bl', 14, 20, 60), 100, 'u + 300', 'yellow')),
    pose('kat', { dx: '500 + 0.7 * lt + p / 100 * (u - 0.7 * lt - 500)', dz: 60 }, 'kraan'), on('kat', lowTrolley('bl'), ropes(-40), pendant('0.7 * lt + 250', 'bl / 2 + 180', -60)), pose('haak', { dz: '-hk' }, 'kat'), on('haak', hook('hijsblok', 'dh'))],
  motion: { joints: DRIVE, links: hung(['hijskabel'], [0, 0, -40]) },
  types: [1, 2.5, 3.2, 5].map((q) => item('EWL', `Consoleloopkraan EWL, ${nl(q)} t`, `Wall travelling crane EWL, ${q} t`, { ...hoist(q), um: 12000 }, ['EWL', 'wandkraan', 'wandloopkraan', 'kraanbaan'], `${over}/enkelligger-wandverrijdbare-consoleloopkraan`, 'rope', slug(`ewl-${String(q).replace('.', '-')}t`))),
  pages: [['wandverrijdbare consoleloopkraan', `${over}/enkelligger-wandverrijdbare-consoleloopkraan`, 'Het hijsvermogen tot 5 t en de uitlading tot 12 m']], note: OWN,
});

const semi = make('halfportaalkraan', ['ABUS halfportaalkraan EHPK', 'ABUS semi-gantry crane EHPK'], ['Kraan die aan één kant op een hoge kraanbaan rijdt en aan de andere kant met een poot over de vloer.', 'Crane that runs on a high runway at one side and with a leg over the floor at the other.'], {
  parameters: [...REACH(15000, 9000), ...spread().parameters, wide('h', 'h', 'Hoogte bovenkant rail', 'Height of the top of the rail', 5000, 3000, 12000), LOAD, RIDE, TRAVEL, HOOK, ...RUNWAY, WIDTH, ...DRUM], formulas: [...spread().formulas, { parameter: 'hb', expression: '10 * round((280 + 24 * q) / 10)' }, { parameter: 'lk', expression: 'max(2600, b / 4)' }, { parameter: 'hl', expression: '10 * round((b / 24 + 24 * q) / 10) + 60' }, { parameter: 'bl', expression: 'max(220, 0.42 * hl)' }],
  nodes: [pose('hoog', { dz: 'h' }), pose('baanplaats', { countX: 'if(baan, 1, 0)' }, 'hoog'), on('baanplaats', runway('b / 2', 1, -1)), pose('vloerbaan', { countX: 'if(baan, 1, 0)' }), on('vloerbaan', block('vloerrail', ['-b / 2 - 25', '25 - b / 2'], ['-Lb / 2', 'Lb / 2'], [0, 40], 'dark')),
    pose('kraan', { dy: '(r / 100 - 0.5) * (Lb - lk - 500)', dz: 'h' }), on('kraan', carriage('b / 2', 1), boxGirder('kokerligger', 0, 70, '-b / 2 - 160'), both((s, i) => rods(`poot-${i + 1}`, [[['-b / 2', `${s} * 0.3 * bl`, 90], ['-b / 2', `${s} * (lk / 2 - 350)`, '330 - h']]], 220, 'yellow', 4)), block('onderbalk', ['-b / 2 - 110', '110 - b / 2'], ['-lk / 2', 'lk / 2'], ['95 - h', '375 - h'], 'yellow'), both((q, k) => [disc(`vloerwiel-${k + 1}`, 'x', 230, '-b / 2 - 45', '45 - b / 2', 'dark', [0, `${q} * (lk / 2 - 200)`, '155 - h']), block(`baanruimer-${k + 1}`, ['-b / 2 - 80', '80 - b / 2'], q > 0 ? ['lk / 2', 'lk / 2 + 40'] : ['-lk / 2 - 40', '-lk / 2'], ['60 - h', '330 - h'], 'warn')])),
    pose('kat', { dx: '(p / 100 - 0.5) * (b - 2 * lt - 900)', dz: 70 }, 'kraan'), on('kat', lowTrolley('bl'), ropes(-40), pendant('0.7 * lt + 300', 'bl / 2 + 180', -60)), pose('haak', { dz: '-hk' }, 'kat'), on('haak', hook('hijsblok', 'dh'))],
  motion: { joints: DRIVE, links: hung(['hijskabel'], [0, 0, -40]) }, preview: 'ehpk-5t',
  types: [2.5, 5, 6.3, 10].map((q) => item('EHPK', `Halfportaalkraan EHPK, ${nl(q)} t`, `Semi-gantry crane EHPK, ${q} t`, { ...hoist(q), bm: 15000 }, ['EHPK', 'portaalkraan', 'kraanbaan'], `${over}/enkelligger-halfportaalkraan`, 'rope', slug(`ehpk-${String(q).replace('.', '-')}t`))),
  pages: [['enkelligger halfportaalkraan', `${over}/enkelligger-halfportaalkraan`, 'Het hijsvermogen tot 10 t en de overspanning tot 15 m']], note: OWN,
});

// --- The light crane rail system --------------------------------------------------------------------
/** The hollow rail: a track that is open below, with a narrower web and a top flange; z is its underside. */
const rail = (y = 0, z = 0) => [[-0.5, 0], [-0.14, 0], [-0.14, 0.03], [-0.44, 0.03], [-0.44, 0.4], [-0.2, 0.5], [-0.2, 0.96], [0.2, 0.96], [0.2, 0.5], [0.44, 0.4], [0.44, 0.03], [0.14, 0.03], [0.14, 0], [0.5, 0], [0.5, 0.43], [0.27, 0.53], [0.27, 1], [-0.27, 1], [-0.27, 0.53], [-0.5, 0.43]].map(([a, b]) => [`(${y}) + ${a} * 0.62 * hp`, `(${z}) + ${b} * hp`]);
const hanger = (id, x, y, z, when) => [rods(id, [[[x, y, z], [x, y, `(${z}) + ho`]]], 16, 'zinc', 8), block(`${id}-klem`, [`(${x}) - 45`, `(${x}) + 45`], [`(${y}) - 50`, `(${y}) + 50`], [`(${z}) - 12`, `(${z}) + 30`], 'zinc'), block(`${id}-plaat`, [`(${x}) - 80`, `(${x}) + 80`], [`(${y}) - 80`, `(${y}) + 80`], [`(${z}) + ho - 14`, `(${z}) + ho`], 'zinc')];
const PROFILE = size('hp', 'h_p', 'Hoogte profiel', 'Depth of the section');
const HANGING = [wide('ho', 'h_o', 'Lengte ophanging', 'Length of the suspension', 500, 150, 3000), wide('ao', 'a_o', 'Afstand ophangingen, ongeveer', 'Spacing of the suspensions, about', 3000, 1000, 9000)];
const hb = '/kranen/hb-systemen';
const DROP = { ...HOOK, default: { number: 1600 }, minimum: 1000, maximum: 20000 };
const mono = make('monorailbaan', ['ABUS monorailbaan en dubbelrailbaan', 'ABUS monorail and double rail track'], ['Hangende rail waarlangs een kettingtakel rechtuit rijdt, met één of twee profielen naast elkaar.', 'Suspended rail along which a chain hoist runs straight, with one or two sections side by side.'], {
  parameters: [wide('L', 'L', 'Lengte baan', 'Length of the track', 9000, 2000, 60000), LOAD, PROFILE, { ...flag('twee', 'Twee profielen', 'Two sections') }, TRAVEL, DROP, ...HANGING, SCALE],
  nodes: [shown('enkel', not('twee'), undefined, across('baanprofiel', rail(), '-L / 2', 'L / 2', 'yellow'), pose('ophangrij', { countX: 'round((L - 600) / ao) + 1', stepX: '(L - 600) / max(1, round((L - 600) / ao))', dx: '300 - L / 2' }, 'enkel'), on('ophangrij', hanger('ophanging', 0, 0, 'hp'))),
    shown('dubbel', 'twee', undefined, both((s, i) => across(`railprofiel-${i + 1}`, rail(`${s} * 0.75 * hp`), '-L / 2', 'L / 2', 'yellow')), pose('jukrij', { countX: 'round((L - 600) / ao) + 1', stepX: '(L - 600) / max(1, round((L - 600) / ao))', dx: '300 - L / 2' }, 'dubbel'), on('jukrij', block('juk', [-40, 40], ['-1.4 * hp', '1.4 * hp'], ['hp', 'hp + 60'], 'zinc'), both((s, i) => rods(`jukstang-${i + 1}`, [[[0, `${s} * 1.2 * hp`, 'hp + 60'], [0, `${s} * 1.2 * hp`, 'hp + ho']]], 16, 'zinc', 8)))),
    both((s, i) => block(`eindkap-${i + 1}`, s > 0 ? ['L / 2', 'L / 2 + 12'] : ['-L / 2 - 12', '-L / 2'], ['-if(twee, 1.08, 0.32) * hp', 'if(twee, 1.08, 0.32) * hp'], [-20, 'hp'], 'dark')),
    pose('kat', { dx: '(p / 100 - 0.5) * (L - 1200)' }), on('kat', block('katframe', ['-190 * k', '190 * k'], ['-if(twee, 0.85, 0.12) * hp', 'if(twee, 0.85, 0.12) * hp'], [-60, -12], 'dark'), block('katnaad', ['-150 * k', '150 * k'], [-9, 9], [-20, 'if(twee, -12, 0.3 * hp)'], 'dark')), pose('takelplaats', { dz: -60 }, 'kat'), on('takelplaats', chainHoist(), pendant('-120 * k', '-180 * k', '-300 * k')), on('kat', chain()), pose('haak', { dz: '-hk' }, 'kat'), on('haak', chainHook())],
  motion: { joints: DRIVE.slice(1), links: hung(['hijsketting'], [0, 0, -330]) },
  types: [['monorailbaan', 'ESB', 'Monorail track', false, 'monorailbaan'], ['dubbelrailbaan', 'ZSB', 'Double rail track', true, 'dubbelrailbaan']].flatMap(([name, code, english, twee, page]) => [[0.5, 160, 0.9], [1, 200, 1], [2, 250, 1.2]].map(([q, hp, k]) => item(name, `${name[0].toUpperCase()}${name.slice(1)}, ${nl(q)} t`, `${english}, ${q} t`, { q, hp, k, twee }, [code, 'HB-systeem', 'monorail', 'kraanbaan', 'takelbaan', 'hangbaan'], `${hb}/${page}`, 'hb', slug(`${name}-${String(q).replace('.', '-')}t`)))), preview: 'monorailbaan-1t',
  pages: [['monorailbaan', `${hb}/monorailbaan`, 'De uitvoering en de belasting tot 2 t'], ['dubbelrailbaan', `${hb}/dubbelrailbaan`, 'De uitvoering en de belasting tot 2 t']], note: `${OWN} Bochten, wissels en draaischijven zijn niet getekend.`,
});

/** A suspended crane with one or two girders. High: the girder lies between the runways; rolled: the runways are rolled beams. */
const LIGHT = [wide('Lb', 'L_b', 'Lengte kraanbaan', 'Length of the runway', 9000, 3000, 60000), flag('hoog', 'Ligger tussen de banen', 'Girder between the runways'), flag('wals', 'Kraanbaan van walsprofiel', 'Runway of rolled sections')];
const light = (two) => [
  shown('hangbaan', not('wals'), undefined, both((s, i) => side(`baanprofiel-${i + 1}`, rail(`${s} * b / 2`), '-Lb / 2', 'Lb / 2', 'yellow'))), shown('walsbaan', 'wals', undefined, both((s, i) => beamY(`walsprofiel-${i + 1}`, beam('1.1 * hp', '0.7 * hp', 8, 12, 0, `${s} * b / 2`), '-Lb / 2', 'Lb / 2', 'grey'))),
  pose('ophangrij', { countY: 'round((Lb - 600) / ao) + 1', stepY: '(Lb - 600) / max(1, round((Lb - 600) / ao))', dy: '300 - Lb / 2' }), on('ophangrij', both((s, i) => hanger(`ophanging-${i + 1}`, `${s} * b / 2`, 0, 'if(wals, 1.1, 1) * hp'))),
  both((s, i) => both((q, m) => block(`baaneinde-${2 * i + m + 1}`, [`${s} * b / 2 - 0.34 * hp`, `${s} * b / 2 + 0.34 * hp`], q > 0 ? ['Lb / 2', 'Lb / 2 + 12'] : ['-Lb / 2 - 12', '-Lb / 2'], [-20, 'hp'], 'dark'))),
  // z = 0 of the crane is the underside of its girder.
  pose('kraan', { dy: '(r / 100 - 0.5) * (Lb - 1600)', dz: 'if(hoog, 0.05 * hp, -hp - 90)' }), on('kraan', (two ? [1, -1] : [0]).map((s, i) => across(`kraanligger-${i + 1}`, rail(`${s} * 1.1 * hp`), 'if(hoog, 0.4 * hp + 60, -250) - b / 2', 'b / 2 - if(hoog, 0.4 * hp + 60, -250)', 'yellow')),
    both((s, i) => [block(`loopwerk-${i + 1}`, [`${s} * b / 2 - if(wals, 0.35 * hp + 22, 45)`, `${s} * b / 2 + if(wals, 0.35 * hp + 22, 45)`], ['-420', '420'], ['if(hoog, -0.05 * hp - 62, hp + 20)', 'if(hoog, -0.05 * hp - 12, hp + 70)'], 'dark'), both((q, m) => block(`loopwerkarm-${2 * i + m + 1}`, [`${s} * (b / 2 + if(wals, 0.35 * hp + 14, 0)) - 8`, `${s} * (b / 2 + if(wals, 0.35 * hp + 14, 0)) + 8`], [`${q} * 330 - 40`, `${q} * 330 + 40`], ['if(hoog, -0.05 * hp - 12, hp + 70)', 'if(hoog, 0.2 * hp, 1.25 * hp + 90)'], 'dark')), block(`ligkoppeling-${i + 1}`, [`${s} * (b / 2 - if(hoog, 0.2 * hp + 40, 0)) - if(hoog, 0.2 * hp + 40, 40)`, `${s} * (b / 2 - if(hoog, 0.2 * hp + 40, 0)) + if(hoog, 0.2 * hp + 40, 40)`], [two ? '-1.45 * hp' : '-0.32 * hp', two ? '1.45 * hp' : '0.32 * hp'], ['if(hoog, -0.05 * hp - 90, hp)', 'if(hoog, -0.05 * hp - 62, hp + 20)'], 'zinc')])),
  pose('kat', { dx: '(p / 100 - 0.5) * (b - 1400)', ...(two ? { dz: '0.35 * hp' } : {}) }, 'kraan'), on('kat', two ? [block('katframe', ['-210 * k', '210 * k'], ['-0.7 * hp', '0.7 * hp'], [0, 40], 'dark'), both((s, i) => [block(`katarm-${i + 1}`, ['-190 * k', '190 * k'], s > 0 ? ['0.7 * hp', '0.7 * hp + 12'] : ['-0.7 * hp - 12', '-0.7 * hp'], ['-0.35 * hp - 50', 40], 'dark'), block(`katsteun-${i + 1}`, ['-190 * k', '190 * k'], s > 0 ? ['0.7 * hp', '1.2 * hp'] : ['-1.2 * hp', '-0.7 * hp'], ['-0.35 * hp - 50', '-0.35 * hp - 12'], 'dark')])] : [block('katframe', ['-190 * k', '190 * k'], ['-0.12 * hp', '0.12 * hp'], [-60, -12], 'dark'), block('katnaad', ['-150 * k', '150 * k'], [-9, 9], [-20, '0.3 * hp'], 'dark')]),
  pose('takelplaats', { dz: two ? 0 : -60 }, 'kat'), on('takelplaats', chainHoist(), pendant('-120 * k', '-180 * k', '-300 * k')), on('kat', chain()), pose('haak', { dz: '-hk' }, 'kat'), on('haak', chainHook()),
];
const lightCrane = (two, id, name, text, rows, pages) => make(id, name, text, {
  parameters: [wide('b', 'b', 'Overspanning', 'Span', 5000, 2000, 12000), ...spread().parameters, LOAD, PROFILE, RIDE, TRAVEL, DROP, ...LIGHT, ...HANGING, SCALE], formulas: spread().formulas, nodes: light(two), motion: { joints: DRIVE, links: hung(['hijsketting'], [0, 0, -330]) }, pages, note: OWN,
  types: rows.map(([code, q, bm, hp, k, hoog, wals, page]) => item(code, `Hangbaankraan ${code}, tot ${nl(q)} t`, `Suspended crane ${code}, up to ${q} t`, { q, bm, hp, k, hoog, wals }, [code, 'HB-systeem', 'hangkraan', 'lichte kraan', 'kraanbaan', 'werkplekkraan'], `${hb}${page}`, 'hb', slug(code))),
});
const lightOne = lightCrane(false, 'hangbaankraan-enkelligger', ['ABUS hangbaankraan, enkelligger', 'ABUS suspended crane, single girder'], ['Lichte kraan met één ligger onder twee hangende rails, voor een werkplek. EHB-X hangt tussen de banen en EHB-I onder walsprofielen.', 'Light crane with one girder below two suspended rails, for a workplace. EHB-X hangs between the runways and EHB-I below rolled sections.'],
  [['EHB', 1.25, 10000, 200, 1.05, false, false, '/enkelligger-hangbaan-ehb'], ['EHB-X', 1, 8000, 200, 1, true, false, ''], ['EHB-I', 1, 10000, 200, 1, false, true, '']], [['HB-systemen', hb, 'De belasting en het bereik per uitvoering'], ['enkelligger hangbaan EHB', `${hb}/enkelligger-hangbaan-ehb`, 'De uitvoering']]);
const lightTwo = lightCrane(true, 'hangbaankraan-dubbelligger', ['ABUS hangbaankraan, dubbelligger', 'ABUS suspended crane, double girder'], ['Lichte kraan met twee liggers onder twee hangende rails; de takel hangt ertussen en komt hoger.', 'Light crane with two girders below two suspended rails; the hoist hangs between them and comes up higher.'],
  [['ZHB', 2, 12000, 200, 1.2, false, false, '/dubbelligger-hangbaan-zhb'], ['ZHB-X', 2, 8000, 200, 1.2, true, false, ''], ['ZHB-I', 2, 12000, 200, 1.2, false, true, '']], [['HB-systemen', hb, 'De belasting en het bereik per uitvoering'], ['dubbelligger hangbaan ZHB', `${hb}/dubbelligger-hangbaan-zhb`, 'De uitvoering']]);

// --- Jib cranes -------------------------------------------------------------------------------------
const jib = '/kranen/zwenkkranen';
const ARM = [wide('u', 'u', 'Uitlading', 'Reach', 4000, 1500, 10000), size('um', 'u_max', 'Grootste uitlading', 'Largest reach'), worked('rest', 'r', 'Ruimte tot die grens', 'Room up to that limit', { minimum: 0 }), LOAD, { name: 'az', symbol: 'α_z', kind: 'number', unit: 'deg', role: 'fixed', names: T('Zwenkbereik', 'Slewing range') }, turned('a', 'α', 'Stand arm', 'Angle of the arm', 0, -180, 180), { name: 'speling', symbol: 'α_r', kind: 'number', unit: 'deg', role: 'computed', minimum: 0, names: T('Ruimte tot de aanslag', 'Room up to the stop') }, { ...TRAVEL, default: { number: 80 } }, DROP, flag('trek', 'Arm met trekstang', 'Arm with a tie rod'), flag('wals', 'Arm van walsprofiel', 'Arm of a rolled section'), size('hp', 'h_p', 'Hoogte arm', 'Depth of the arm'), SCALE];
const LIMITS = [{ parameter: 'rest', expression: 'um - u' }, { parameter: 'speling', expression: 'az / 2 - max(a, -a)' }];
/** The arm from its hinge at x = 0, its underside at z = 0. */
const arm = (within) => [
  shown('railarm', not('wals'), within, across('armprofiel', rail(), 130, 'u + 200', 'yellow')), shown('walsarm', 'wals', within, across('walsprofiel', beam('hp', '0.5 * hp', 9, 14), 130, 'u + 250', 'yellow'), side('armschot', [[130, 'hp'], [900, 'hp'], [130, '1.7 * hp']], -8, 8, 'yellow')),
  shown('trekplaats', 'trek', within, rods('trekstang', [[[60, 0, 'hp + 560'], ['0.62 * u', 0, 'hp + 20']]], 34, 'yellow', 12), block('trekoog', ['0.62 * u - 60', '0.62 * u + 60'], [-10, 10], ['hp', 'hp + 60'], 'yellow')),
  on(within, block('armeinde', ['u + if(wals, 250, 200)', 'u + if(wals, 262, 212)'], ['-0.32 * hp', '0.32 * hp'], [-25, 'hp'], 'dark')),
  pose('kat', { dx: '600 + p / 100 * (u - 600)' }, within), on('kat', block('katframe', ['-150 * k', '150 * k'], ['-if(wals, 0.3, 0.12) * hp', 'if(wals, 0.3, 0.12) * hp'], [-60, -12], 'dark'), pose('railkat', { countX: 'if(wals, 0, 1)' }, 'kat'), on('railkat', block('katnaad', ['-120 * k', '120 * k'], [-9, 9], [-20, '0.3 * hp'], 'dark')), pose('walskat', { countX: 'if(wals, 1, 0)' }, 'kat'), on('walskat', both((s, i) => [block(`katplaat-${i + 1}`, ['-150 * k', '150 * k'], s > 0 ? ['0.25 * hp + 8', '0.25 * hp + 20'] : ['-0.25 * hp - 20', '-0.25 * hp - 8'], [-60, 110], 'dark'), both((q, m) => disc(`katrol-${2 * i + m + 1}`, 'y', 80, s > 0 ? '0.25 * hp - 24' : '-0.25 * hp - 8', s > 0 ? '0.25 * hp + 8' : '24 - 0.25 * hp', 'grey', [`${q} * 90 * k`, 0, 54]))]))),
  pose('takelplaats', { dz: -60 }, 'kat'), on('takelplaats', chainHoist(), pendant('-120 * k', '-180 * k', '-300 * k')), on('kat', chain()), pose('haak', { dz: '-hk' }, 'kat'), on('haak', chainHook()),
];
const SWING = [{ id: 'zwenken', kind: 'rotate', parameter: 'a', pose: 'arm', axis: 'Z' }, ...DRIVE.slice(1)];
const jibType = (page, word) => ([code, q, um, az, trek, wals, hp, k, more]) => item(code, `${word[0]} ${code}, tot ${nl(q)} t`, `${word[1]} ${code}, up to ${q} t`, { q, um, az, trek, wals, hp, k, ...more }, [code, 'zwenkkraan', 'takel', 'werkplaats', ...word.slice(2)], `${jib}/${page}-${code.toLowerCase()}`, 'jib', slug(code));
const pillar = make('kolomzwenkkraan', ['ABUS kolomzwenkkraan', 'ABUS pillar jib crane'], ['Vrijstaande kolom met een draaiende arm en een kettingtakel. LS met een trekstang, LSX met een lage arm en VS voor zware lasten en 360 graden.', 'Free-standing column with a slewing arm and a chain hoist. LS with a tie rod, LSX with a low arm and VS for heavy loads and 360 degrees.'], {
  parameters: [...ARM, wide('h', 'h', 'Hoogte onderkant arm', 'Height below the arm', 3500, 2000, 8000), size('dk', 'd_k', 'Diameter kolom', 'Column diameter'), size('dv', 'd_v', 'Diameter voetplaat', 'Diameter of the base plate')], formulas: LIMITS,
  nodes: [disc('voetplaat', 'z', 'dv', 0, 30, 'yellow'), pose('ankers', { countX: 1 }), on('ankers', Array.from({ length: 8 }, (_, i) => { const [c, s] = [Math.cos((i * Math.PI) / 4 + 0.39), Math.sin((i * Math.PI) / 4 + 0.39)].map((v) => v.toFixed(4)); return [rods(`ankerbout-${i + 1}`, [[[`${c} * (dv / 2 - 55)`, `${s} * (dv / 2 - 55)`, 30], [`${c} * (dv / 2 - 55)`, `${s} * (dv / 2 - 55)`, 95]]], 24, 'zinc', 10), rods(`ankermoer-${i + 1}`, [[[`${c} * (dv / 2 - 55)`, `${s} * (dv / 2 - 55)`, 30], [`${c} * (dv / 2 - 55)`, `${s} * (dv / 2 - 55)`, 52]]], 42, 'zinc', 6), rods(`voetschot-${i + 1}`, [[[`${c} * dk / 2`, `${s} * dk / 2`, 40], [`${c} * dk / 2`, `${s} * dk / 2`, 340]], [[`${c} * dk / 2`, `${s} * dk / 2`, 40], [`${c} * (dv / 2 - 110)`, `${s} * (dv / 2 - 110)`, 40]]], 16, 'yellow', 4)]; })),
    disc('kolom', 'z', 'dk', 30, 'h - 20', 'yellow'), disc('kolomkop', 'z', '0.72 * dk', 'h - 20', 'h + hp + if(trek, 620, if(wals, 0.75 * hp, 40))', 'yellow'), disc('kopdeksel', 'z', '0.8 * dk', 'h + hp + if(trek, 620, if(wals, 0.75 * hp, 40))', 'h + hp + if(trek, 634, if(wals, 0.75 * hp + 14, 54))', 'dark'), soft('werkschakelaar', 130, ['-dk / 2 - 90', '-dk / 2 + 10'], [1400, 1620], 'light', { e: 10 }), disc('schakelknop', 'y', 60, '-dk / 2 - 115', '-dk / 2 - 90', 'signal', [0, 0, 1530]),
    pose('arm', { swing: 'a', dz: 'h' }), on('arm', disc('draailager-1', 'z', 'dk + 40', -15, '0.35 * hp', 'yellow'), disc('draailager-2', 'z', 'dk + 40', '0.7 * hp', 'hp + 10', 'yellow'), block('armkop', ['0.42 * dk', 'max(150, dk / 2 + 40)'], ['-0.3 * hp', '0.3 * hp'], [0, 'hp'], 'yellow')), shown('trekkop', 'trek', 'arm', disc('trekring', 'z', '0.72 * dk + 60', 'hp + 500', 'hp + 610', 'yellow')), arm('arm')],
  motion: { joints: SWING, links: hung(['hijsketting'], [0, 0, -330]) },
  types: [['LS', 1, 7000, 270, true, false, 180, 1, { dk: 273, dv: 800 }], ['LSX', 0.5, 7000, 270, false, false, 200, 0.9, { dk: 273, dv: 800 }], ['VS', 6.3, 10000, 360, false, true, 400, 1.6, { dk: 508, dv: 1300 }]].map(jibType('kolomzwenkkraan', ['Kolomzwenkkraan', 'Pillar jib crane', 'kolomkraan'])),
  pages: ['ls', 'lsx', 'vs'].map((c) => [`kolomzwenkkraan ${c.toUpperCase()}`, `${jib}/kolomzwenkkraan-${c}`, 'Het hijsvermogen, de uitlading en het zwenkbereik']), note: `${OWN} Bij VS geldt 6,3 t met een staaldraadtakel en 4 t met een kettingtakel; bij 10 m uitlading is het hijsvermogen 2,5 t. Getekend is een kettingtakel. De fundering is niet getekend.`,
});
const walled = make('wandzwenkkraan', ['ABUS wandzwenkkraan', 'ABUS wall jib crane'], ['Zwenkarm met een kettingtakel aan een wand of kolom. LW met een trekstang, LWX met een lage arm en VW voor zware lasten.', 'Slewing arm with a chain hoist on a wall or column. LW with a tie rod, LWX with a low arm and VW for heavy loads.'], {
  parameters: ARM, formulas: LIMITS,
  nodes: [block('wandplaat', [-260, -236], [-170, 170], ['-0.3 * hp - 60', 'hp + if(trek, 680, if(wals, 0.8 * hp, 110))'], 'yellow'), Array.from({ length: 4 }, (_, i) => rods(`wandanker-${i + 1}`, [[[-236, i % 2 ? 125 : -125, i < 2 ? '-0.3 * hp - 15' : 'hp + if(trek, 635, if(wals, 0.8 * hp - 45, 65))'], [-190, i % 2 ? 125 : -125, i < 2 ? '-0.3 * hp - 15' : 'hp + if(trek, 635, if(wals, 0.8 * hp - 45, 65))']]], 30, 'zinc', 6)),
    [['-30', '-6'], ['hp + 14', 'hp + 38']].map(([z0, z1], i) => plan(`draagoor-${i + 1}`, [[-236, -130], [0, -70], [60, -40], [60, 40], [0, 70], [-236, 130]], z0, z1, 'yellow')), disc('draaipen', 'z', 60, -60, 'hp + if(trek, 640, 70)', 'chrome'), shown('trekoor', 'trek', undefined, plan('draagoor-3', [[-236, -130], [0, -70], [60, -40], [60, 40], [0, 70], [-236, 130]], 'hp + 612', 'hp + 636', 'yellow')),
    pose('arm', { swing: 'a' }), on('arm', disc('draaibus', 'z', 130, -4, 'hp + 12', 'yellow'), block('armkop', [40, 160], ['-0.3 * hp', '0.3 * hp'], [0, 'hp'], 'yellow')), shown('trekkop', 'trek', 'arm', disc('trekring', 'z', 110, 'hp + 500', 'hp + 608', 'yellow')), arm('arm')],
  motion: { joints: SWING, links: hung(['hijsketting'], [0, 0, -330]) },
  types: [['LW', 1, 7000, 180, true, false, 180, 1], ['LWX', 0.5, 7000, 180, false, false, 200, 0.9], ['VW', 5, 10000, 180, false, true, 400, 1.5]].map(jibType('wandzwenkkraan', ['Wandzwenkkraan', 'Wall jib crane', 'wandkraan', 'muurkraan'])),
  pages: ['lw', 'lwx', 'vw'].map((c) => [`wandzwenkkraan ${c.toUpperCase()}`, `${jib}/wandzwenkkraan-${c}`, 'Het hijsvermogen, de uitlading en het zwenkbereik']), note: `${OWN} Bij VW geldt 5 t met een staaldraadtakel en 4 t met een kettingtakel; getekend is een kettingtakel. De wand of kolom moet de kraan kunnen dragen.`,
});

// --- Mobile gantry and hoists -----------------------------------------------------------------------
const LPK = [[250, 7900], [500, 7000], [800, 6500], [1000, 6300], [1250, 5650], [1600, 5000], [2000, 4000]];
const gantry = make('portaalkraan-licht', ['ABUS lichte portaalkraan LPK', 'ABUS lightweight mobile gantry LPK'], ['Verrijdbare portaalkraan op vier zwenkwielen, met een kettingtakel.', 'Mobile gantry crane on four swivel castors, with a chain hoist.'], {
  parameters: [wide('b', 'b', 'Totale breedte', 'Total width', 4000, 2000, 7900), size('bm', 'b_max', 'Grootste breedte', 'Largest width'), worked('rest', 'r', 'Ruimte tot die grens', 'Room up to that limit', { minimum: 0 }), wide('h', 'h', 'Totale hoogte', 'Total height', 3500, 2500, 5000), mass('q', 'Q', 'Hijsvermogen', 'Lifting capacity'), PROFILE, TRAVEL, { ...DROP, maximum: 4000 }, SCALE], formulas: [{ parameter: 'rest', expression: 'bm - b' }],
  nodes: [across('portaalligger', beam('hp', '0.5 * hp', 8, 12, 'h - hp'), '-b / 2', 'b / 2', 'yellow'),
    both((s, i) => [both((q, m) => [rods(`poot-${2 * i + m + 1}`, [[[`${s} * (b / 2 - 350)`, `${q} * 60`, 'h - hp - 30'], [`${s} * (b / 2 - 350)`, `${q} * 0.26 * h`, 260]]], 90, 'yellow', 4), disc(`wiel-${2 * i + m + 1}`, 'x', 200, `${s} * (b / 2 - 350) - 25`, `${s} * (b / 2 - 350) + 25`, 'dark', [0, `${q} * 0.26 * h`, 100]), both((o, n) => block(`wielvork-${4 * i + 2 * m + n + 1}`, [`${s} * (b / 2 - 350) + ${o * 34} - 4`, `${s} * (b / 2 - 350) + ${o * 34} + 4`], [`${q} * 0.26 * h - 30`, `${q} * 0.26 * h + 30`], [85, 225], 'zinc')), disc(`draaikrans-${2 * i + m + 1}`, 'z', 110, 225, 245, 'zinc', [`${s} * (b / 2 - 350)`, `${q} * 0.26 * h`, 0]), rods(`rempedaal-${2 * i + m + 1}`, [[[`${s} * (b / 2 - 350)`, `${q} * (0.26 * h + 20)`, 200], [`${s} * (b / 2 - 350)`, `${q} * (0.26 * h + 150)`, 165]]], 26, 'signal', 8)]),
      block(`onderregel-${i + 1}`, [`${s} * (b / 2 - 350) - 45`, `${s} * (b / 2 - 350) + 45`], ['-0.26 * h - 60', '0.26 * h + 60'], [245, 325], 'yellow'), block(`kopstuk-${i + 1}`, [`${s} * (b / 2 - 350) - 70`, `${s} * (b / 2 - 350) + 70`], [-130, 130], ['h - hp - 70', 'h - hp'], 'yellow'), rods(`schoor-${i + 1}`, [[[`${s} * (b / 2 - 350)`, 0, 'h - hp - 620'], [`${s} * (b / 2 - 900)`, 0, 'h - hp - 6']]], 60, 'yellow', 4), rods(`tussenregel-${i + 1}`, [[[`${s} * (b / 2 - 350)`, '-0.09 * h', 'h - hp - 620'], [`${s} * (b / 2 - 350)`, '0.09 * h', 'h - hp - 620']]], 60, 'yellow', 4), block(`liggerstop-${i + 1}`, s > 0 ? ['b / 2 - 12', 'b / 2'] : ['-b / 2', '12 - b / 2'], ['-0.3 * hp', '0.3 * hp'], ['h - hp - 30', 'h - hp'], 'dark')]),
    pose('kat', { dx: '(p / 100 - 0.5) * (b - 2400)', dz: 'h - hp' }), on('kat', block('katframe', ['-130 * k', '130 * k'], ['-0.3 * hp', '0.3 * hp'], [-60, -12], 'dark'), both((s, i) => [block(`katplaat-${i + 1}`, ['-130 * k', '130 * k'], s > 0 ? ['0.25 * hp + 6', '0.25 * hp + 14'] : ['-0.25 * hp - 14', '-0.25 * hp - 6'], [-60, 80], 'dark'), both((q, m) => disc(`katrol-${2 * i + m + 1}`, 'y', 60, s > 0 ? '0.25 * hp - 22' : '-0.25 * hp - 6', s > 0 ? '0.25 * hp + 6' : '22 - 0.25 * hp', 'grey', [`${q} * 80 * k`, 0, 42]))])),
    pose('takelplaats', { dz: -60 }, 'kat'), on('takelplaats', chainHoist(), pendant('-120 * k', '-180 * k', '-300 * k', 1100)), on('kat', chain()), pose('haak', { dz: '-hk' }, 'kat'), on('haak', chainHook())],
  motion: { joints: DRIVE.slice(1), links: hung(['hijsketting'], [0, 0, -330]) }, preview: 'lpk-1000',
  types: LPK.map(([q, bm]) => item('LPK', `Portaalkraan LPK, ${q} kg`, `Mobile gantry LPK, ${q} kg`, { q, bm, hp: q > 1000 ? 240 : 200, k: q > 1000 ? 1.1 : q > 250 ? 0.9 : 0.75 }, ['LPK', 'verrijdbare kraan', 'mobiele kraan', 'werkplaats'], '/kranen/lichte-portaalkranen-lpk', 'gantry', `lpk-${q}`)),
  pages: [['lichte portaalkranen LPK', '/kranen/lichte-portaalkranen-lpk', 'Het hijsvermogen, de totale hoogte tot 5 m en de grootste breedte per hijsvermogen']], note: 'Hijsvermogen, grootste breedte en hoogte zijn van de fabrikant. De maten van ligger, poten, wielen en takel zijn aangenomen.',
});

const CHAIN = [['GMC', 125, 20000, 0.7], ['GMC', 250, 10000, 0.7], ['GM2', 320, 32000, 0.8], ['GM2', 630, 16000, 0.8], ['GM4', 630, 50000, 1], ['GM4', 1250, 25000, 1], ['GM6', 1250, 35000, 1.2], ['GM6', 2500, 17500, 1.2], ['GM8', 2000, 32000, 1.4], ['GM8', 4000, 16000, 1.4]];
const chained = make('kettingtakel', ['ABUS kettingtakel ABUCompact', 'ABUS chain hoist ABUCompact'], ['Elektrische kettingtakel met kettingbak en bediening, aan een oog of een loopkat.', 'Electric chain hoist with a chain box and a pendant control, on an eye or a trolley.'], {
  parameters: [mass('q', 'Q', 'Hijsvermogen', 'Lifting capacity'), size('hm', 'h_max', 'Grootste hijshoogte', 'Largest lifting height'), worked('rest', 'r', 'Ruimte tot die grens', 'Room up to that limit', { minimum: 0 }), wide('hk', 'h_k', 'Haak onder de ophanging', 'Hook below the suspension', 1500, 900, 50000), flag('twee', 'Twee strengen', 'Two falls'), yes('loopkat', 'kat', 'Loopkat en ligger tonen', 'Show the trolley and a beam'), SCALE], formulas: [{ parameter: 'rest', expression: 'hm - hk' }],
  nodes: [shown('ligger', 'loopkat', undefined, across('liggerstuk', beam(200, 100, 6, 9, 60), -600, 600, 'grey'), both((s, i) => [block(`katplaat-${i + 1}`, ['-130 * k', '130 * k'], s > 0 ? [56, 66] : [-66, -56], [0, 150], 'dark'), both((q, m) => disc(`katrol-${2 * i + m + 1}`, 'y', 64, s > 0 ? 24 : -56, s > 0 ? 56 : -24, 'grey', [`${q} * 80 * k`, 0, 101]))]), block('katas', ['-20 * k', '20 * k'], [-56, 56], [4, 34], 'zinc')),
    pose('takelplaats', {}), on('takelplaats', chainHoist(), pendant('-120 * k', '-180 * k', '-300 * k', 1000)), shown('eenstreng', not('twee'), undefined, chain()), shown('tweestreng', 'twee', undefined, rods('hijsstreng', both((s) => [[`${s * 26} * k`, 0, '-330 * k'], [`${s * 26} * k`, 0, '-hk']]), '14 * k', 'chrome', 6)),
    pose('haak', { dz: '-hk' }), on('haak', chainHook()), pose('onderblok', { countX: 'if(twee, 1, 0)' }, 'haak'), on('onderblok', soft('onderblokhuis', '130 * k', ['-45 * k', '45 * k'], ['-90 * k', '20 * k'], 'yellow', { e: 10 }))],
  motion: { joints: [slide('hijsen', 'hk', 'haak', 'Z')] }, preview: 'gm4-1250',
  types: CHAIN.map(([code, q, hm, k], i) => item(`ABUCompact ${code}`, `Kettingtakel ${code}, ${q} kg`, `Chain hoist ${code}, ${q} kg`, { q, hm, k, twee: i % 2 === 1 }, [code, 'ABUCompact', 'elektrotakel', 'takel'], `/takels/elektro-kettingtakels/abucompact-${code.toLowerCase()}`, 'chain', `${code.toLowerCase()}-${q}`)),
  pages: [['elektrokettingtakels', '/takels/elektro-kettingtakels', 'Het hijsvermogen en de grootste hijshoogte per type']], note: 'Hijsvermogen en hijshoogte zijn van de fabrikant. Dat de grootste last van elk type aan twee strengen hangt, volgt uit de halve hijshoogte. De maten van huis, kettingbak en haak zijn aangenomen.',
});

const ROPE = [['GM 800', '4/1', 3.2, 9, 400, 176], ['GM 1000', '2/1', 2.5, 24, 567, 196], ['GM 1000', '4/1', 5, 9, 500, 196], ['GM 2000', '2/1', 3.2, 24, 580, 213], ['GM 2000', '4/1', 6.3, 9, 500, 213], ['GM 3000', '2/1', 6.3, 30, 665, 251], ['GM 3000', '4/1', 10, 15, 580, 251], ['GM 3000', '4/1', 12.5, 10, 580, 251], ['GM 5000', '2/1', 10, 30, 830, 273], ['GM 5000', '4/1', 16, 10, 825, 273], ['GM 6000', '2/1', 10, 20, 830, 293], ['GM 6000', '2/1', 12.5, 12, 830, 293]];
const roped = make('staaldraadtakel', ['ABUS staaldraadtakel type E', 'ABUS wire rope hoist type E'], ['Elektrische staaldraadtakel met een kort gebouwde loopkat voor onder één ligger.', 'Electric wire rope hoist with a low headroom trolley for below a single girder.'], {
  parameters: [LOAD, size('C', 'C', 'Maat C van de fabrikant', 'Size C of the maker'), size('H', 'H', 'Maat H van de fabrikant', 'Size H of the maker'), size('hw', 'h_w', 'Grootste haakweg', 'Largest hook travel'), count4(), wide('bf', 'b_f', 'Breedte onderflens ligger', 'Width of the bottom flange', 300, 200, 600), wide('hk', 'h_k', 'Haak onder de ligger', 'Hook below the girder', 1500, 900, 30000), worked('rest', 'r', 'Ruimte tot de laagste haakstand', 'Room up to the lowest hook position', { minimum: 0 }), yes('ligger', 'ligger', 'Stuk ligger tonen', 'Show a piece of the girder'), ...DRUM],
  formulas: [{ parameter: 'rest', expression: 'C + hw - hk' }],
  nodes: [shown('liggerplaats', 'ligger', undefined, across('liggerstuk', beam(500, 'bf', 12, 20), '-1.2 * lt', '1.2 * lt', 'grey')), pose('kat', {}), on('kat', lowTrolley('bf'), pendant('0.7 * lt + 300', 'bf / 2 + 180', -60)), shown('vier', 'ns > 2', 'kat', ropes(-40)), shown('twee', 'ns < 3', 'kat', rods('hijsstreng', both((s) => [[`${s} * 0.45 * dh`, 0, -40], [`${s} * 0.45 * dh`, 0, '-hk']]), 16, 'rope', 6)), pose('haak', { dz: '-hk' }, 'kat'), on('haak', hook('hijsblok', 'dh'))],
  motion: { joints: [slide('hijsen', 'hk', 'haak', 'Z')] }, preview: 'gm-3000-4-1-10t',
  types: ROPE.map(([code, falls, q, hw, C, H]) => item(`${code} E ${falls}`, `Staaldraadtakel ${code}, ${falls}, ${nl(q)} t`, `Wire rope hoist ${code}, ${falls}, ${q} t`, { ...hoist(q), hw: hw * 1000, C, H, ns: Number(falls[0]) }, [code, 'type E', 'elektrotakel', 'loopkat', 'kabeltakel'], '/takels/elektro-staaldraadtakels/type-e-kortgebouwde-loopkat', 'rope', slug(`${code}-${falls}-${String(q).replace('.', '-')}t`))),
  pages: [['type E, kortgebouwde loopkat', '/takels/elektro-staaldraadtakels/type-e-kortgebouwde-loopkat', 'De typen, de inschering, het hijsvermogen, de haakweg en de maten C en H']], note: 'De maten C en H zijn overgenomen uit de tabel van de fabrikant; hun betekenis staat op de maatschets daar. Aangenomen is dat C de afstand is van de onderkant van de ligger tot de hoogste haakstand. De haakweg is de grootste van het type. De vorm van trommel, motor en kat is aangenomen.',
});
function count4() { return { name: 'ns', symbol: 'n_s', kind: 'integer', unit: '1', role: 'fixed', minimum: 1, names: T('Aantal strengen', 'Number of falls') }; }

export const FAMILIES = [single, double, under, wall, semi, mono, lightOne, lightTwo, pillar, walled, gantry, chained, roped];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-abus.mjs')) writeFamilies(FAMILIES);
