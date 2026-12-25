// Makes a modular scaffold: a facade scaffold and a stair tower that build themselves up from
// bays and lifts, and the loose parts they consist of. The module sizes were read from the
// assembly manual of a maker; the shape of the parts is our own.
// A scaffold runs along x, its outside at y = 0 and the wall beyond its width; the ground is z = 0.
//   node tools/library/import-scaffold.mjs
import { T, free, size, type, writeFamilies } from './import-library-parts.mjs';
import { PROXY, READ, yes } from './import-cranes.mjs';
import { across, block, both, line, on, painted, plan, pose, ringed, rods, round, side } from './machines.mjs';

const TUBE = 48.3;
const SOURCE = { name: 'Layher, handleiding voor montage en gebruik Allround', url: 'https://www.eurorent.be/wp-content/uploads/2022/11/Handleiding-montage-Layher-Allround-metsersteiger.pdf', consulted: READ, use: 'De vakmaten, de rozetafstand en de opbouw' };
const NOTE = 'De vakmaten en de rozetafstand van 0,50 m komen uit de handleiding; de vorm van de delen is een eigen vorm. De buis van 48,3 mm is aangenomen.';
const CHECK = 'Een steiger heeft een berekening of een standaardopbouw van de leverancier nodig; dit model is daar geen vervanging voor.';
const whole = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
const no = (...a) => ({ ...yes(...a), default: { boolean: false } });
const comma = (mm) => (mm / 1000).toFixed(2).replace('.', ',');

// --- The parts ------------------------------------------------------------------------------
/** The disc with its eight openings, drawn as notches between eight lobes. */
const rosette = (id) => plan(id, Array.from({ length: 32 }, (_, i) => { const a = (Math.PI * (i + 0.5)) / 16; const r = [61, 61, 47, 47][(i + 1) % 4]; return [Math.round(10 * r * Math.cos(a)) / 10, Math.round(10 * r * Math.sin(a)) / 10]; }), -4.5, 4.5, 'zinc');
/** A tube between two standards along x or y, with a wedge head at both ends; `at` holds the other two coordinates of each. */
function ledger(id, along, L, at, { d = TUBE, paint = 'zinc' } = {}) {
  const p = (t, [o, z]) => (along === 'x' ? [t, o, z] : [o, t, z]);
  const ends = at.flatMap((o) => [[0, 1], [L, -1]].map(([from, s]) => [`(${from}) + ${26 * s}`, `(${from}) + ${88 * s}`, `(${from}) + ${50 * s}`, o]));
  return [
    rods(id, at.map((o) => [p(80, o), p(`(${L}) - 80`, o)]), d, paint, 10),
    rods(`${id}-kop`, ends.map(([a, b, , o]) => [p(a, o), p(b, o)]), 58, paint, 4),
    rods(`${id}-spie`, ends.map(([, , c, [o, z]]) => [p(c, [o, `(${z}) - 62`]), p(c, [o, `(${z}) + 74`])]), 13, 'light', 4),
  ];
}
/** A diagonal in the plane of the bay, from one standard to the next, one lift up. */
const brace = (id, x0, x1, z0, z1, y) => [rods(id, [[[x0, y, z0], [x1, y, z1]]], 42, 'zinc', 10), rods(`${id}-kop`, [[[x0, y, `(${z0}) - 40`], [x0, y, `(${z0}) + 50`]], [[x1, y, `(${z1}) - 50`], [x1, y, `(${z1}) + 40`]]], 46, 'light', 4)];
/** The foot: plate, threaded spindle, nut with handles and the collar with the first disc. */
const foot = (u) => [
  plan('voetplaat', [[-75, -75], [75, -75], [75, 75], [-75, 75]], 0, 6, 'zinc', 12),
  round('voetspindel', 'z', [[6, 0], [6, 19], ...Array.from({ length: 20 }, (_, i) => [[`6 + ${(i + 0.25) / 20} * (${u})`, 19], [`6 + ${(i + 0.5) / 20} * (${u})`, 16.5], [`6 + ${(i + 0.99) / 20} * (${u})`, 19]]).flat(), [`${u} + 30`, 19], [`${u} + 30`, 0]], 'light'),
  round('spindelmoer', 'z', [[`${u} - 22`, 0], [`${u} - 22`, 30], [`${u} + 6`, 34], [`${u} + 6`, 0]], 'grey'),
  rods('spindelgreep', [0, 1, 2].map((i) => (2 * Math.PI * i) / 3 + 0.5).map((a) => [[28 * Math.cos(a), 28 * Math.sin(a), `${u} - 8`], [78 * Math.cos(a), 78 * Math.sin(a), `${u} - 14`]]), 16, 'grey', 6),
  round('voetstuk', 'z', [[`${u} + 6`, 0], [`${u} + 6`, TUBE / 2], [`${u} + 260`, TUBE / 2], [`${u} + 260`, 28.5], [`${u} + 6 + 90`, 28.5], [`${u} + 96`, 0]].slice(0, 3).concat([[`${u} + 260`, 0]]), 'zinc'),
];
/** One steel deck of 320 mm, seen along its length, its top at z = 0 and its middle at y = 0. */
const DECK = [[-160, -72], [-160, 0], [-112, 0], [-108, -6], [-92, -6], [-88, 0], [-12, 0], [-8, -6], [8, -6], [12, 0], [88, 0], [92, -6], [108, -6], [112, 0], [160, 0], [160, -72], [138, -72], [138, -68], [157, -68], [157, -9], [-157, -9], [-157, -68], [-138, -68], [-138, -72]];
const deck = (id, L) => [
  across(id, DECK, 34, `(${L}) - 34`, 'zinc'),
  // The holes against slipping, as dark spots in rows.
  rods(`${id}-gaten`, both((s) => [[60, s * 50, 0.6], [`(${L}) - 60`, s * 50, 0.6]]), 3, 'grey', 4),
  rods(`${id}-klauw`, [[30, -1], [`(${L}) - 30`, 1]].flatMap(([x, s]) => both((t) => [[x, t * 118, -26], [`(${x}) + ${30 * s}`, t * 118, -26]])), 46, 'light', 4),
  rods(`${id}-kopschot`, [[38], [`(${L}) - 38`]].map(([x]) => [[x, -156, -34], [x, 156, -34]]), 8, 'light', 4),
];
/** A deck of aluminium and plywood, 610 wide, with a hatch and its lid open. */
function hatch(id, L) {
  const [w, x0, x1] = [305, 150, 800];
  return [
    rods(`${id}-rand`, [...both((s) => [[34, s * (w - 14), -36], [`(${L}) - 34`, s * (w - 14), -36]]), [[40, -w, -36], [40, w, -36]], [[`(${L}) - 40`, -w, -36], [`(${L}) - 40`, w, -36]], [[x1 + 20, -w, -36], [x1 + 20, w, -36]]], 56, 'alu', 4),
    plan(`${id}-plaat`, [[60, 4 - w], [`(${L}) - 60`, 4 - w], [`(${L}) - 60`, w - 4], [60, w - 4], [60, 250], [x1, 250], [x1, -250], [x0, -250], [x0, 250], [60, 250]].filter(([x, y], i) => i < 4 || (x !== 60 || y === 250)).slice(0, 4).concat([[x1, w - 4], [x1, -250], [x0, -250], [x0, w - 4], [60, w - 4]]), -10, 0, 'wood'),
    // The lid is hinged at the side of the wall and leans open.
    side(`${id}-luik`, [[x0 + 4, 0], [x1 - 4, 0], [x1 - 4, 545], [x0 + 4, 545]], w - 16, w - 6, 'wood'),
    rods(`${id}-luikgreep`, line([420, w - 18, 490], [420, w - 48, 490], [530, w - 48, 490], [530, w - 18, 490]), 12, 'dark'),
    rods(`${id}-klauw`, [[30, -1], [`(${L}) - 30`, 1]].flatMap(([x, s]) => both((t) => [[x, t * 220, -26], [`(${x}) + ${30 * s}`, t * 220, -26]])), 46, 'light', 4),
  ];
}
/** An aluminium ladder of 2150 from the deck below, out at the hatch; `s` is the way it leans. */
const climb = (id, x, y, s) => {
  const [a, b] = [[x + s * 330, 0], [x - s * 60, 2110]];
  const at = (t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  return [
    rods(`${id}-boom`, both((k) => [[a[0], y + k * 170, a[1]], [b[0], y + k * 170, b[1]]]), 40, 'alu', 4),
    rods(`${id}-sport`, Array.from({ length: 7 }, (_, i) => at(0.1 + i * 0.133)).map(([u, z]) => [[u, y - 170, z], [u, y + 170, z]]), 28, 'alu'),
    rods(`${id}-haak`, both((k) => [[b[0], y + k * 170, b[1] - 60], [b[0] - s * 70, y + k * 170, b[1] - 60]]), 22, 'light'),
  ];
};
const board = (id, L, y) => [block(id, [40, `(${L}) - 40`], [y - 15, y + 15], [6, 156], 'timber'), rods(`${id}-beslag`, [[30], [`(${L}) - 30`]].map(([x]) => [[x, y, 20], [x, y, 146]]), 40, 'zinc', 4)];

// --- The facade scaffold ----------------------------------------------------------------------
const WIDTHS = [730, 1090, 1400];
const LENGTHS = [1570, 2070, 2570, 3070];
const ZR = '(u + 200)';                                  // the first disc
const CORE = [size('lv', 'l_v', 'Veldlengte', 'Bay length'), size('b', 'b', 'Breedte, hart op hart', 'Width, centre to centre')];
const LIFTS = whole('m', 'm', 'Aantal slagen van 2,0 m', 'Number of 2.0 m lifts', 3, 1, 12);
const SPINDLE = { ...free('u', 'u', 'Spindelhoogte', 'Spindle height', 200, 60), maximum: 400 };
/** What stands on every place of a standard: foot, tube and a disc every half metre. */
const standards = (places) => [
  places, on('staanders', foot('u'),
    rods('staander', [[[0, 0, 'u + 90'], [0, 0, `${ZR} + 2000 * m + 1060`]]], TUBE, 'zinc', 12)),
  pose('rozetten', { countZ: '4 * m + 3', stepZ: 500, dz: ZR }, 'staanders'), on('rozetten', rosette('rozet')),
  pose('stoten', { countZ: 'm', stepZ: 2000, dz: `${ZR} + 330` }, 'staanders'), on('stoten', rods('staanderstoot', [[[0, 0, -45], [0, 0, 45]]], 56, 'zinc', 12)),
];

const facade = () => {
  const nodes = [
    standards(pose('staanders', { countX: 'n + 1', stepX: 'lv', countY: 2, stepY: 'b' })),
    pose('voetveld', { countX: 'n', stepX: 'lv', countY: 2, stepY: 'b', dz: ZR }), on('voetveld', ledger('voetligger', 'x', 'lv', [[0, 0]])),
    pose('dwars', { countX: 'n + 1', stepX: 'lv', countZ: 'm + 1', stepZ: 2000, dz: ZR }), on('dwars', ledger('dwarsligger', 'y', 'b', [[0, 0]])),
    pose('vloerveld', { countX: 'n', stepX: 'lv', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2000` }),
    on('vloerveld', ledger('binnenligger', 'x', 'lv', [['b', 0]]), ledger('leuning', 'x', 'lv', [[0, 500], [0, 1000]])),
    pose('binnen', { countX: 'if(bl, n, 0)', stepX: 'lv', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2000`, dy: 'b' }), on('binnen', ledger('leuning-binnen', 'x', 'lv', [[0, 500], [0, 1000]])),
    pose('koppen', { countX: 2, stepX: 'n * lv', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2000` }), on('koppen', ledger('kopleuning', 'y', 'b', [[0, 500], [0, 1000]])),
    // Decks: their number follows from the width; the climbing bay has one with a hatch.
    pose('vloeren', { countX: 'if(kl, n - 1, n)', stepX: 'lv', countZ: 'm', stepZ: 2000, countY: 'nb', stepY: 330, dx: 'if(kl, lv, 0)', dy: '(b - 330 * nb) / 2 + 165', dz: `${ZR} + 2098` }), on('vloeren', deck('vloer', 'lv')),
    pose('klimveld', { countX: 'if(kl, 1, 0)', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2098` }), pose('klimluik', { dy: '(b - 330 * nb) / 2 + 320' }, 'klimveld'), on('klimluik', hatch('luikvloer', 'lv')),
    pose('klimrest', { countY: 'nb - 2', stepY: 330, dy: '(b - 330 * nb) / 2 + 825' }, 'klimveld'), on('klimrest', deck('restvloer', 'lv')),
    pose('ladders', { countX: 'if(kl, 1, 0)', countZ: 'm', stepZ: 2000, dy: '(b - 330 * nb) / 2 + 320', dz: `${ZR} + 98` }), on('ladders', climb('ladder', 440, 0, 1)),
    // Toe boards outside and at both ends.
    pose('kantveld', { countX: 'if(kp, n, 0)', stepX: 'lv', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2098` }), on('kantveld', board('kantplank', 'lv', 38)),
    pose('kantkop', { countX: 'if(kp, 2, 0)', stepX: 'n * lv - 76', countZ: 'm', stepZ: 2000, dx: 38, dz: `${ZR} + 2098` }), on('kantkop', block('kopplank', [-15, 15], [60, 'b - 40'], [6, 156], 'timber')),
    // Diagonals in every fifth bay, the lifts by turns one way and the other.
    pose('schoor-op', { countX: 'round((n - 1) / 5 - 0.5) + 1', stepX: '5 * lv', countZ: 'round(m / 2)', stepZ: 4000, dz: ZR }), on('schoor-op', brace('diagonaal-op', 40, 'lv - 40', 0, 2000, -46)),
    pose('schoor-neer', { countX: 'round((n - 1) / 5 - 0.5) + 1', stepX: '5 * lv', countZ: 'round(m / 2 - 0.5)', stepZ: 4000, dz: `${ZR} + 2000` }), on('schoor-neer', brace('diagonaal-neer', 40, 'lv - 40', 2000, 0, -46)),
    // Brackets towards the wall, one deck wide.
    pose('consoles', { countX: 'if(co, n + 1, 0)', stepX: 'lv', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2000`, dy: 'b' }),
    on('consoles', rods('console', [[[0, 60, 0], [0, 390, 0]], [[0, 40, -420], [0, 360, -20]]], 42, 'zinc', 10), rods('console-kop', [[[0, 26, 0], [0, 88, 0]], [[0, 24, -440], [0, 60, -400]]], 54, 'zinc', 4), rods('console-pen', [[[0, 380, 0], [0, 380, 110]]], 38, 'light')),
    pose('consolevloeren', { countX: 'if(co, n, 0)', stepX: 'lv', countZ: 'm', stepZ: 2000, dy: 'b + 205', dz: `${ZR} + 2098` }), on('consolevloeren', deck('consolevloer', 'lv')),
    // Anchors at every other standard, every 4 m, taken to both standards.
    pose('ankers', { countX: 'if(an, round(n / 2 - 0.5) + 1, 0)', stepX: '2 * lv', countZ: 'round(m / 2)', stepZ: 4000, dz: `${ZR} + 1900` }),
    on('ankers', rods('anker', [[[52, 'b - 180', 0], [52, 'b + max(a, if(co, 420, 0))', 0]]], TUBE, 'zinc', 10), rods('anker-koppeling', [[[0, 'b', 0], [60, 'b', 0]]], 84, 'light', 6), rods('anker-oog', [[[52, 'b + max(a, if(co, 420, 0)) - 10', 0], [52, 'b + max(a, if(co, 420, 0)) + 60', 0]]], 14, 'light'), block('anker-plaat', [2, 102], ['b + max(a, if(co, 420, 0)) - 6', 'b + max(a, if(co, 420, 0))'], [-50, 50], 'light')),
  ];
  const { nodes: made, colours } = painted(...nodes);
  return {
    id: 'gevelsteiger', name: ['Gevelsteiger, modulair', 'Facade scaffold, modular'], text: ['Rozettensteiger die zichzelf opbouwt uit velden en slagen, met vloeren, leuningen, diagonalen, een klimveld, consoles en ankers.', 'Disc-lock scaffold that builds itself from bays and lifts, with decks, guardrails, diagonals, a ladder bay, brackets and ties.'],
    folder: 'terrein', category: 'site', lod: 350, preview: '2570x730', material: 'staal', classification: PROXY,
    parameters: [...CORE, { name: 'nb', symbol: 'n_b', kind: 'integer', unit: '1', role: 'fixed', names: T('Vloerdelen naast elkaar', 'Decks side by side') }, whole('n', 'n', 'Aantal velden', 'Number of bays', 3, 1, 30), LIFTS, SPINDLE,
      yes('kl', 'kl', 'Klimveld met ladder', 'Ladder bay'), yes('kp', 'kp', 'Kantplanken', 'Toe boards'), no('co', 'co', 'Consoles aan de gevelzijde', 'Brackets at the wall side'), no('bl', 'bl', 'Leuning aan de gevelzijde', 'Guardrail at the wall side'), yes('an', 'an', 'Verankering', 'Ties to the wall'),
      { ...free('a', 'a', 'Binnenstaander tot gevel', 'Inner standard to the wall', 500, 120), maximum: 1200 },
      size('L', 'L', 'Lengte', 'Length', { role: 'computed' }), size('Hv', 'H_v', 'Bovenste vloer', 'Highest deck', { role: 'computed' }), size('H', 'H', 'Hoogte', 'Height', { role: 'computed' }), size('Hw', 'H_w', 'Werkhoogte', 'Working height', { role: 'computed' })],
    formulas: [{ parameter: 'L', expression: 'n * lv' }, { parameter: 'Hv', expression: `${ZR} + 98 + 2000 * m` }, { parameter: 'H', expression: `${ZR} + 1060 + 2000 * m` }, { parameter: 'Hw', expression: `${ZR} + 98 + 2000 * (m + 1)` }],
    nodes: made, colours,
    types: WIDTHS.flatMap((b, k) => LENGTHS.map((lv) => type(`Gevelsteiger ${comma(lv)} x ${comma(b)} m`, `Facade scaffold ${lv / 1000} x ${b / 1000} m`, { lv, b, nb: k + 2 }, [`${lv}x${b}`, 'rozettensteiger', 'systeemsteiger', 'modulesteiger', 'Allround', 'steiger'], `${lv}x${b}`))),
    note: `${NOTE} Een diagonaal staat in elk vijfde veld en een anker om de twee staanders en om de 4 m; dat is een aanname. ${CHECK}`, sources: [SOURCE],
  };
};

// --- The stair tower ---------------------------------------------------------------------------
const stairs = () => {
  const [w, y0] = [600, 370];
  const step = Array.from({ length: 9 }, (_, i) => i + 1);
  const run = (i) => [`430 + ${i} * (lv - 860) / 9`, 200 * i];
  const nodes = [
    standards(pose('staanders', { countX: 2, stepX: 'lv', countY: 2, stepY: 'b' })),
    pose('voetveld', { countY: 2, stepY: 'b', dz: ZR }), on('voetveld', ledger('voetligger', 'x', 'lv', [[0, 0]])),
    pose('dwars', { countX: 2, stepX: 'lv', countZ: 'm + 1', stepZ: 2000, dz: ZR }), on('dwars', ledger('dwarsligger', 'y', 'b', [[0, 0]])),
    pose('niveau', { countZ: 'm', stepZ: 2000, dz: `${ZR} + 2000` }),
    on('niveau', ledger('leuning-buiten', 'x', 'lv', [[0, 500], [0, 1000]]), ledger('leuning-binnen', 'x', 'lv', [['b', 0], ['b', 500], ['b', 1000]])),
    pose('koppen', { countX: 2, stepX: 'lv', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2000` }), on('koppen', ledger('kopleuning', 'y', 'b', [[0, 500], [0, 1000]])),
    pose('bordessen', { countZ: 'm', stepZ: 2000, countY: 2, stepY: 330, dy: 'b - 535', dz: `${ZR} + 2098` }), on('bordessen', deck('vloer', 'lv')),
    // Flights that all rise the same way; one walks back over the deck beside them.
    pose('trappen', { countZ: 'm', stepZ: 2000, dz: `${ZR} + 98` }),
    on('trappen',
      rods('trapboom', both((s) => line([60, y0 + (s * w) / 2, 0], [430, y0 + (s * w) / 2, 0], ['lv - 430', y0 + (s * w) / 2, 1980], ['lv - 60', y0 + (s * w) / 2, 1980])).flat(), 62, 'alu', 4),
      step.map((i) => { const [x, z] = run(i - 0.4); return block(`trede-${i}`, [`${x} - 105`, `${x} + 105`], [y0 - w / 2 + 20, y0 + w / 2 - 20], [z + 60, z + 92], 'alu'); }),
      block('onderbordes', [60, 440], [y0 - w / 2 + 20, y0 + w / 2 - 20], [-10, 22], 'alu'), block('bovenbordes', ['lv - 440', 'lv - 60'], [y0 - w / 2 + 20, y0 + w / 2 - 20], [1970, 2000], 'alu'),
      rods('trapleuning', [...line([430, y0 + w / 2 + 34, 1000], ['lv - 430', y0 + w / 2 + 34, 2980], ['lv - 70', y0 + w / 2 + 34, 2980]), [[430, y0 + w / 2 + 34, 500], ['lv - 430', y0 + w / 2 + 34, 2480]], [[430, y0 + w / 2 + 34, 0], [430, y0 + w / 2 + 34, 1000]], [['lv - 430', y0 + w / 2 + 34, 1980], ['lv - 430', y0 + w / 2 + 34, 2980]], [['lv - 70', y0 + w / 2 + 34, 1980], ['lv - 70', y0 + w / 2 + 34, 2980]]], 38, 'alu')),
    pose('schoor-op', { countX: 2, stepX: 'lv + 92', countZ: 'round(m / 2)', stepZ: 4000, dx: -46, dz: ZR }), on('schoor-op', rods('diagonaal-op', [[[0, 40, 0], [0, 'b - 40', 2000]]], 42, 'zinc', 10)),
    pose('schoor-neer', { countX: 2, stepX: 'lv + 92', countZ: 'round(m / 2 - 0.5)', stepZ: 4000, dx: -46, dz: `${ZR} + 2000` }), on('schoor-neer', rods('diagonaal-neer', [[[0, 'b - 40', 0], [0, 40, 2000]]], 42, 'zinc', 10)),
    pose('kantveld', { countY: 'if(kp, 2, 0)', stepY: 'b - 76', countZ: 'm', stepZ: 2000, dz: `${ZR} + 2098` }), on('kantveld', board('kantplank', 'lv', 38)),
  ];
  const { nodes: made, colours } = painted(...nodes);
  return {
    id: 'steiger-trappentoren', name: ['Trappentoren', 'Stair tower'], text: ['Toren van een rozettensteiger met aluminium trappen, als toegang tot een steiger of verdieping.', 'Tower of disc-lock scaffold with aluminium stairs, as access to a scaffold or a storey.'],
    folder: 'terrein', category: 'site', lod: 350, preview: '2570x1400', material: 'staal', classification: PROXY,
    parameters: [...CORE, { ...LIFTS, default: { number: 3 } }, SPINDLE, yes('kp', 'kp', 'Kantplanken', 'Toe boards'), size('Hv', 'H_v', 'Bovenste vloer', 'Highest deck', { role: 'computed' }), size('H', 'H', 'Hoogte', 'Height', { role: 'computed' })],
    formulas: [{ parameter: 'Hv', expression: `${ZR} + 98 + 2000 * m` }, { parameter: 'H', expression: `${ZR} + 1060 + 2000 * m` }], nodes: made, colours,
    types: [2570, 3070].map((lv) => type(`Trappentoren ${comma(lv)} x 1,40 m`, `Stair tower ${lv / 1000} x 1.4 m`, { lv, b: 1400 }, [`${lv}x1400`, 'trapsteiger', 'bordestrap', 'bouwtrap'], `${lv}x1400`)),
    note: `${NOTE} ${CHECK}`, sources: [SOURCE],
  };
};

// --- The loose parts ----------------------------------------------------------------------------
const loose = (id, name, text, parameters, parts, types, note = NOTE) => { const { nodes, colours } = painted(...parts); return { id, name, text, folder: 'terrein', category: 'site', lod: 350, preview: types[Math.min(3, types.length - 1)].id, material: 'staal', classification: PROXY, parameters, nodes, colours, types, note, sources: [SOURCE] }; };
const LONG = size('l', 'l', 'Lengte, hart op hart', 'Length, centre to centre');
const by = (nl, en, sizes, aliases, key = 'l') => sizes.map((v) => type(`${nl} ${comma(v)} m`, `${en} ${v / 1000} m`, { [key]: v }, [`${v}`, `${comma(v)}`, ...aliases], `l${v}`));
const PARTS = [
  loose('steigerstaander', ['Steigerstaander', 'Scaffold standard'], ['Verticale buis met om de 0,50 m een rozet en bovenaan een pen voor de volgende staander.', 'Vertical tube with a disc every 0.50 m and a spigot for the next standard.'], [size('l', 'l', 'Lengte', 'Length')],
    [round('buis', 'z', [[0, 19.5], [0, TUBE / 2], ['l', TUBE / 2], ['l', 19], ['l + 190', 19], ['l + 200', 14], ['l + 200', 0], ['l - 120', 0], ['l - 120', 19.5]], 'zinc'), pose('rozetten', { countZ: 'round(l / 500)', stepZ: 500, dz: 420 }), on('rozetten', rosette('rozet'))],
    by('Steigerstaander', 'Scaffold standard', [500, 1000, 1500, 2000, 2500, 3000, 4000], ['staander', 'rozetstaander'])),
  loose('steigerligger', ['Steigerligger', 'Scaffold ledger'], ['Horizontale buis met aan elke kant een spiekop; ook als leuning en als dwarsligger.', 'Horizontal tube with a wedge head at both ends; also used as guardrail and transom.'], [LONG], [ledger('ligger', 'x', 'l', [[0, 0]])],
    by('Steigerligger', 'Scaffold ledger', [250, 390, 730, 1090, 1400, 1570, 2070, 2570, 3070, 4140], ['ligger', 'leuning', 'dwarsligger', 'O-ligger'])),
  loose('steigerdiagonaal', ['Steigerdiagonaal', 'Scaffold diagonal'], ['Schuine buis die een veld van één slag stijf maakt.', 'Sloping tube that stiffens a bay of one lift.'], [LONG, { ...free('hs', 'h_s', 'Hoogte slag', 'Lift height', 2000, 500), maximum: 2000 }], [brace('diagonaal', 0, 'l', 0, 'hs', 0)],
    by('Steigerdiagonaal', 'Scaffold diagonal', [730, 1090, 1400, 1570, 2070, 2570, 3070], ['diagonaal', 'schoor'])),
  loose('steigervloer-staal', ['Steigervloer, staal', 'Steel scaffold deck'], ['Stalen vloerdeel van 0,32 m breed met klauwen over de liggers.', 'Steel deck of 0.32 m wide with claws over the ledgers.'], [LONG], [deck('vloer', 'l')], by('Steigervloer', 'Steel deck', [730, 1090, 1400, 1570, 2070, 2570, 3070], ['vlonder', 'stalen vloer', 'steigerplank'])),
  loose('steigervloer-luik', ['Luikvloer met ladder', 'Hatch deck with ladder'], ['Aluminium vloerdeel van 0,61 m breed met een luik en een ladder naar de slag eronder.', 'Aluminium deck of 0.61 m wide with a hatch and a ladder to the lift below.'], [LONG], [hatch('luikvloer', 'l'), pose('onder', { dz: -2000 }), on('onder', climb('ladder', 440, 0, 1))], by('Luikvloer', 'Hatch deck', [2570, 3070], ['doorstapvloer', 'luikvlonder'])),
  loose('steigerconsole', ['Steigerconsole', 'Scaffold bracket'], ['Uitkraging aan een staander, voor een extra vloer aan de gevelzijde.', 'Cantilever on a standard, for an extra deck at the wall side.'], [size('l', 'l', 'Uitkraging', 'Projection')],
    [rods('console', [[[60, 0, 0], ['l', 0, 0]], [[40, 0, '-(l + 30)'], ['l - 30', 0, -20]]], 42, 'zinc', 10), rods('console-kop', [[[26, 0, 0], [88, 0, 0]], [[24, 0, '-(l + 50)'], [62, 0, '-(l + 10)']]], 54, 'zinc', 4), rods('spie', [[[50, 0, -62], [50, 0, 74]]], 13, 'light', 4), rods('pen', [[['l - 10', 0, 0], ['l - 10', 0, 130]]], 38, 'light')],
    by('Steigerconsole', 'Scaffold bracket', [390, 730, 1090], ['console', 'uithouder'])),
  loose('steigervoetspindel', ['Voetspindel met voetstuk', 'Base jack with collar'], ['Verstelbare voet onder een staander, met de eerste rozet.', 'Adjustable foot under a standard, with the first disc.'], [size('l', 'l', 'Lengte spindel', 'Spindle length'), { ...free('u', 'u', 'Spindelhoogte', 'Spindle height', 200, 60), maximum: 400 }], [foot('u'), pose('rozetplaats', { dz: 'u + 200' }), on('rozetplaats', rosette('rozet'))],
    [600, 800].map((l) => type(`Voetspindel ${l / 10}`, `Base jack ${l / 10}`, { l }, [`${l / 10}`, 'schroefspindel', 'stelvoet'], `l${l}`)), `${NOTE} De spindel in de buis is niet getekend.`),
  loose('steigerkantplank', ['Steigerkantplank', 'Scaffold toe board'], ['Houten plank van 150 mm hoog langs de rand van een vloer.', 'Timber board of 150 mm high along the edge of a deck.'], [LONG], [board('kantplank', 'l', 0)], by('Kantplank', 'Toe board', [730, 1090, 1400, 1570, 2070, 2570, 3070], ['schopplank', 'plint'])),
];

export const FAMILIES = [facade(), stairs(), ...PARTS];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-scaffold.mjs')) writeFamilies(FAMILIES);
