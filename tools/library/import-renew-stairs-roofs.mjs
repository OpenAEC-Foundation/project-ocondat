// Draws the plainest stairs, ladders, handrails, dormers and roof parts again, with treads let into
// strings, balusters, hinges, brackets, screws, tiles and flashings. Names, types and parameters come
// from the component as it was, so that what is already placed keeps working; it only gains parts and types.
//   node tools/library/import-renew-stairs-roofs.mjs        (after the importers that it takes from)
// The straight stairs climb along +y with x across; a dormer and a flashing look to -y.
import { box, length, no, node, on, pose, tidy, wide, yes } from './climate.mjs';
import { FAMILIES as ACCESS } from './import-access.mjs';
import { FAMILIES as ENVELOPE } from './import-envelope.mjs';
import { FAMILIES as PARTS, type, writeFamilies } from './import-library-parts.mjs';
import { FAMILIES as LOOSE, drawn, strip } from './import-loose-building.mjs';
import { FAMILIES as SITE } from './import-loose-site.mjs';
import { FAMILIES as BUILDING } from './import-more-building.mjs';
import { rods } from './machines.mjs';
import { both, dressed, range, set } from './paints.mjs';
import { bar, facing, knob, post, sideways, upright } from './shapes.mjs';

const BEFORE = new Map([...PARTS, ...ENVELOPE, ...ACCESS, ...LOOSE, ...SITE, ...BUILDING].map((f) => [f.id, f]));
/** Sizes between the parameters and the parts: worked out once, and used by name. */
const lets = (sizes) => Object.entries(sizes).map(([plane, distance]) => ({ id: `maat-${plane}`, kind: 'offset', plane, distance: String(distance) }));
/** The component as it was, with other parts; what is added comes after what there was. */
const renewed = (id, parts, { parameters = [], formulas = [], types = [], colours = {}, v = {}, note, preview, lod = 350 } = {}) => {
  const old = BEFORE.get(id);
  const { nodes, colours: own } = dressed(parts);
  return { ...old, lod, nodes, colours: { ...own, ...colours }, parameters: [...old.parameters, ...parameters], formulas: [...(old.formulas ?? []), ...formulas], constraints: lets(v), types: [...old.types, ...types], preview: preview ?? old.preview, note: note ?? old.note };
};
const SHAPE = 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze.';
const MORE = 'De toegevoegde uitvoeringen zijn een eigen voorbeeld.';
const RULES = 'Toets de op- en aantrede aan het Besluit bouwwerken leefomgeving.';
const LEAD = 'metaal-lood';

// --- Shapes ------------------------------------------------------------------------------------
const leg = (id, values, ...parts) => [pose(id, values), ...on(id, ...parts)];
const shown = (id, test, ...parts) => set(id, { countX: `if(${test}, 1, 0)` }, ...parts);
/** The angle whose tangent is o / g, for a pitch up to some 55 degrees: a guess and one step that corrects it. */
const angle = (o, g) => { const t = `((${o}) / (${g}))`; const guess = `(45 * ${t} - ${t} * (${t} - 1) * (14.02 + 3.8 * ${t}))`; return `${guess} + 57.2957795 * ((${o}) * cos${guess} - (${g}) * sin${guess}) / sqrt((${o}) * (${o}) + (${g}) * (${g}))`; };
/** Parts that repeat up a pitch along +y, `step` apart along it; each stays upright at its own step. */
const rising = (id, n, { x = 0, y = 0, z = 0, step = 'p', tilt = 'helling' }, ...parts) => [
  pose(`${id}-lijn`, { countX: n, stepX: step, lean: tilt, swing: 90, dx: x, dy: y, dz: z }), pose(`${id}-recht`, { lean: `-(${tilt})` }, `${id}-lijn`), pose(`${id}-stand`, { swing: -90 }, `${id}-recht`), ...on(`${id}-stand`, ...parts)];
/** The section of a timber handrail to hold, 58 x 54, its middle at 0. */
const GRIP = [[-20, -27], [20, -27], [21, -13], [27, -6], [29, 4], [26, 16], [17, 24], [6, 27], [-6, 27], [-17, 24], [-26, 16], [-29, 4], [-27, -6], [-21, -13]];
/** A square timber post with a cap, its middle at x and y. */
const newel = (id, x, y, z0, z1, paint, s = 64) => leg(`${id}-plaats`, { dx: x, dy: y },
  box(id, [-s / 2, s / 2], [-s / 2, s / 2], [z0, z1], paint),
  node(`${id}-hals`, 'frustum', { b0: s, d0: s, b1: s + 16, d1: s + 16, z0: z1, z1: `${z1} + 9` }, { material: paint }),
  node(`${id}-kop`, 'frustum', { b0: s + 16, d0: s + 16, b1: s * 0.4, d1: s * 0.4, z0: `${z1} + 9`, z1: `${z1} + 30` }, { material: paint }));
/** A frame of four bars round an opening, seen from the front. */
const lined = (id, [x0, x1], [z0, z1], w, y0, t, paint) => facing(id, [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [[`${x0} + ${w}`, `${z0} + ${w}`], [`${x0} + ${w}`, `${z1} - ${w}`], [`${x1} - ${w}`, `${z1} - ${w}`], [`${x1} - ${w}`, `${z0} + ${w}`]]], y0, t, paint);
const mm = (v) => Number(v.toFixed(2));
/** Parts for the model only: the drawing of the component is then its own section and not its front and top. */
const modelled = (parts) => parts.flat(9).map((n) => (n.type === 'piece@1' ? { ...n, inputs: [...n.inputs, { name: 'model', expression: 'true' }] } : n));
const region = (id, loops, material) => ({ id, type: 'region@1', inputs: [{ name: 'loops', loops: loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) }))) }, { name: 'material', text: material }] });

// --- Stairs ------------------------------------------------------------------------------------
const railed = (id, s, test) => shown(`${id}-groep`, test,
  newel(`${id}-onderpaal`, `${s} * (b / 2 - 30)`, -72, 0, 'r + hl + 55 - 42 * q', 'oak'), newel(`${id}-bovenpaal`, `${s} * (b / 2 - 30)`, '13 * g + 8', 'H - 330', 'H + hl + 100', 'oak'),
  leg(`${id}-leuning-lijn`, { lean: 'helling', swing: 90, dx: `${s} * (b / 2 - 30)`, dy: -72, dz: 'r + hl - 27 - 42 * q' }, sideways(`${id}-leuning`, [GRIP], 0, '(13 * g + 80) * p / g', 'oak')),
  rising(`${id}-spijlen`, 25, { x: `${s} * (b / 2 - 20)`, y: '0.25 * g', z: '0.25 * r + r + 40', step: 'p / 2' }, box(`${id}-spijl`, [-14, 14], [-14, 14], [-18, '30 * q + hl - 77'], 'oak')));
const string = (() => { const c = (y) => `(${y}) * q`; return [[-40, 0], ['150 / q', 0], ['13 * g + 40', `${c('13 * g + 40')} - 150`], ['13 * g + 40', 'H + 30'], ['13 * g + 40 - (40 * q + 10) / q', 'H + 30'], [-40, `${c(-40)} + r + 40`]]; })();
const STAIRS = [
  renewed('trap-hout', [
    both((s, i) => sideways(`trapboom-${i + 1}`, [string], s < 0 ? '-b / 2' : 'b / 2 - 40', 40, 'pine')),
    rising('treden', 13, { z: 'r' }, sideways('trede', [[[-24, '-ta'], ['g', '-ta'], ['g', 0], [-24, 0], [-28.5, '-0.2 * ta'], [-30, '-0.5 * ta'], [-28.5, '-0.8 * ta']]], '28 - b / 2', 'b - 56', 'pine')),
    shown('stootborden', 'sb', rising('stootbord-rij', 13, { z: 'r' }, box('stootbord', ['32 - b / 2', 'b / 2 - 32'], [2, 16], ['-r', '-ta'], 'ply'))),
    // Steel rods below three of the treads hold the strings together.
    rods('trekstang', [2, 6, 10].map((i) => [['4 - b / 2', `${i + 0.6} * g`, `${i + 1} * r - ta - 14`], ['b / 2 - 4', `${i + 0.6} * g`, `${i + 1} * r - ta - 14`]]), 12, 'zinc', 12),
    rods('trekstangdop', [2, 6, 10].flatMap((i) => both((s) => [[`${s} * (b / 2 - 4)`, `${i + 0.6} * g`, `${i + 1} * r - ta - 14`], [`${s} * (b / 2 + 3)`, `${i + 0.6} * g`, `${i + 1} * r - ta - 14`]])), 26, 'zinc', 16),
    railed('rechts', 1, 'lr'), railed('links', -1, 'll'),
  ], { v: { r: 'H / 14', q: 'r / g', p: 'sqrt(r * r + g * g)', helling: angle('r', 'g') }, preview: 'b900-leuning',
    parameters: [no('lr', 'l_r', 'Leuning rechts', 'Handrail at the right'), no('ll', 'l_l', 'Leuning links', 'Handrail at the left'), wide('hl', 'h_l', 'Hoogte leuning', 'Height of the handrail', 900, 800, 1100), no('sb', 's_b', 'Stootborden', 'Risers')],
    types: [[900, 'met leuning', 'with handrail', { lr: true }, 'leuning'], [1000, 'met twee leuningen', 'with two handrails', { lr: true, ll: true }, 'twee-leuningen'], [900, 'dicht, met leuning', 'closed, with handrail', { lr: true, sb: true }, 'dicht-leuning']].map(([b, nl, en, more, id]) => type(`Houten steektrap ${b}, ${nl}`, `Timber straight flight ${b}, ${en}`, { b, ...more }, [`${b}`, 'rechte trap', more.sb ? 'dichte trap' : 'open trap', 'trapleuning'], `b${b}-${id}`)),
    note: `${SHAPE} De treden zijn 12 mm in de trapbomen ingelaten. ${MORE} ${RULES}` }),

  renewed('betontrap', [
    BEFORE.get('betontrap').nodes, BEFORE.get('betontrap').nodes.filter((n) => n.type === 'flight@1').map((n) => ({ ...n, id: 'trap-snede' })),
    shown('antislip-aan', 'as', rising('antislip', 'n', { z: 'op' }, range(2).map((i) => box(`antislipstrook-${i + 1}`, [60, 'b - 60'], [18 + 24 * i, 32 + 24 * i], [-4, 1.5], 'black')))),
    modelled(sideways('oplegstrook', [[['n * aan + 12', 'n * op - nh - 8'], ['n * aan + nd - 8', 'n * op - nh - 8'], ['n * aan + nd - 8', 'n * op - nh'], ['n * aan + 12', 'n * op - nh']]], 20, 'b - 40', 'rubber')),
    // Plugs in the sockets it was lifted by, and in the holes for the dowels.
    [[1, '1.5 * aan + 30', '2 * op'], [3, '(n - 1.5) * aan + 30', '(n - 1) * op']].flatMap(([k, y, z]) => ['0.2 * b', '0.8 * b'].map((x, i) => post(`hijsdop-${k + i}`, [[-6, 0], [-6, 30], [1, 30], [2, 27], [2, 0]], 'grey', { dx: x, dy: y, dz: z }))),
    shown('dookgaten', 'dg', ['0.25 * b', '0.75 * b'].map((x, i) => post(`dookgat-${i + 1}`, [[-6, 0], [-6, 20], [1, 20], [1, 0]], 'dark', { dx: x, dy: 'n * aan + nd / 2', dz: 'n * op' }))),
    shown('schrobrand-aan', 'sr', rising('schrobranden', 'n', { z: 'op' }, sideways('schrobrand', [[[-40, '40 - op'], [0, '40 - op'], [0, 0], ['aan - 40', 0], ['aan - 40', 40], [-40, 40]]], 'b - 60', 59.5, 'beton-prefab')), box('schrobrand-voet', ['b - 60', 'b - 0.5'], [-40, 0], [0, 40], 'beton-prefab')),
    // The posts are fixed to the free side, one for every other tread.
    shown('leuning-aan', 'le',
      rising('stijlen', 'ns', { x: 'b + 42', y: 'aan / 2', z: '1.5 * op', step: '2 * p' }, post('stijl', [['-0.5 * op - 140', 0], ['-0.5 * op - 140', 21.2], ['hl - 21', 21.2], ['hl - 21', 0]], 'zinc'), box('stijlplaat', [-42, -32], [-50, 50], ['-0.5 * op - 130', '-0.5 * op - 25'], 'zinc'), rods('stijlkoppeling', [-105, -50].map((z) => [[-33, 0, `-0.5 * op + ${z}`], [0, 0, `-0.5 * op + ${z}`]]), 30, 'zinc', 12), rods('stijlbout', [-1, 1].flatMap((k) => [-112, -42].map((z) => [[-33, 36 * k, `-0.5 * op + ${z}`], [-24, 36 * k, `-0.5 * op + ${z}`]])), 18, 'zinc', 6)),
      ...[['handregel', 42.4, ['hl']], ['tussenregel', 16, ['0.8 * hl', '0.64 * hl', '0.48 * hl', '0.32 * hl', '0.16 * hl']]].map(([id, d, at]) => rods(id, at.map((z) => [['b + 42', 'aan / 2', `1.5 * op + ${z} - 21`], ['b + 42', '(2 * ns - 1.5) * aan', `(2 * ns - 0.5) * op + ${z} - 21`]]), d, 'zinc', 14)),
      rods('handregel-eind', [[['b + 42', 'aan / 2 + 1', '1.5 * op + hl - 21'], ['b + 42', '-250', '1.5 * op + hl - 21']], [['b + 42', '(2 * ns - 1.5) * aan - 1', '(2 * ns - 0.5) * op + hl - 21'], ['b + 42', '(2 * ns - 1.5) * aan + 300', '(2 * ns - 0.5) * op + hl - 21']]], 42.4, 'zinc', 14)),
  ], { v: { p: 'sqrt(op * op + aan * aan)', helling: angle('op', 'aan'), ns: 'round(n / 2 + 0.01)' }, preview: 'leuning-17x176-5x220',
    parameters: [no('as', 'a_s', 'Antislipstroken', 'Anti-slip strips'), no('dg', 'd_g', 'Gevulde dookgaten', 'Filled dowel holes'), no('sr', 's_r', 'Schrobrand', 'Kerb along the free side'), no('le', 'l_e', 'Leuning aan de vrije kant', 'Handrail at the free side'), wide('hl', 'h_l', 'Hoogte leuning', 'Height of the handrail', 900, 800, 1100)],
    types: [[17, 176.5, 220], [16, 175, 230]].map(([n, op, aan]) => type(`Betontrap ${n} x ${String(op).replace('.', ',')} / ${aan}, met leuning en schrobrand`, `Concrete stair ${n} x ${op} / ${aan}, with handrail and kerb`, { n, op, aan, b: 1200, nd: 100, nh: 100, le: true, sr: true, as: true, dg: true }, [`${n}x${op}x${aan}`, 'trapleuning', 'schrobrand'], `leuning-${n}x${String(op).replace('.', '-')}x${aan}`)),
    note: `De dikte van de trapplaat is een voorbeeld. De bovenste trede ligt gelijk met het bordes. De neus ligt op een rubberen oplegstrook. ${MORE} Toets de maten aan de bouwregels.` }),
];

/** The spiral stair turns 27.7 degrees for each of its thirteen treads. */
const TURN = 27.7;
const polar = (r, k) => [`${Math.cos((k * Math.PI) / 180).toFixed(5)} * (${r})`, `${Math.sin((k * Math.PI) / 180).toFixed(5)} * (${r})`];
const ARC = [-1, 4.3, 9.7, 15, 20.3, 25.7, 31];
const NARROW = [-0.7, 4.3, 9.7, 15, 20.3, 25.7, 30.7];
const LAND = range(9).map((i) => i * 10);
STAIRS.push(
  renewed('spiltrap', [
    post('spil', [[0, 0], [0, 'ds / 2 + 70'], [10, 'ds / 2 + 70'], [10, 'ds / 2'], ...range(13).flatMap((i) => [[`${i + 1} * r - 62`, 'ds / 2'], [`${i + 1} * r - 62`, 'ds / 2 + 8'], [`${i + 1} * r + 2`, 'ds / 2 + 8'], [`${i + 1} * r + 2`, 'ds / 2']]), ['H + 985', 'ds / 2'], ['H + 996', 'ds / 2 - 6'], ['H + 1000', 'ds / 2 - 20'], ['H + 1000', 0]], 'zinc'),
    rods('spilanker', range(6).map((i) => polar('ds / 2 + 44', 60 * i)).map(([x, y]) => [[x, y, 8], [x, y, 24]]), 22, 'steel', 6),
    range(13).map((i) => leg(`trede-plaats-${i + 1}`, { swing: mm(i * TURN), dz: `${i + 1} * r` },
      upright(`trede-${i + 1}`, [[polar('ds / 2', -8), ...ARC.map((k) => polar('d / 2', k)), polar('ds / 2', 38)]], -5, 5, 'zinc'),
      upright(`tredrand-${i + 1}`, [[polar('ds / 2', -8), ...ARC.map((k) => polar('d / 2', k)), polar('ds / 2', 38), polar('ds / 2', 34), ...NARROW.map((k) => polar('d / 2 - 4', k)).reverse(), polar('ds / 2', -4)]], -45, 40.5, 'zinc'),
      rods(`tredribbel-${i + 1}`, [0.07, 0.16, 0.36, 0.56, 0.76].map((f) => [[...polar('ds / 2 + 45', -6 + 42 * f), 0], [...polar('d / 2 - 45', -1 + 32 * f), 0]]), 7, 'dark', 6))),
    rods('spijl', range(13).flatMap((i) => range(3).map((k) => { const [x, y] = polar('d / 2 - 24', i * TURN + 1.5 + (k * TURN) / 3); return [[x, y, `${i + 1} * r - 40`], [x, y, `${i + 1} * r + ${(k / 3).toFixed(4)} * r + 895`]]; })), 14, 'zinc', 8),
    leg('leuning-draai', { swing: -0.5 }, node('leuning', 'spiral', { width: 'd - 48 - 40', wire: 40, pitch: `r * ${(360 / TURN).toFixed(5)}`, z0: `r + 875 - ${(2 / TURN).toFixed(4)} * r`, length: `${(12 + 2 / 3 + 4 / TURN).toFixed(4)} * r + 40` }, { shape: 'round', material: 'zinc', ifc: 'IfcRailing' })),
    // A platform at the upper floor, next to the last tread; its straight side is the way off.
    shown('bordes-aan', 'bo', leg('bordes-draai', { swing: mm(12 * TURN + 33) },
      upright('bordes', [[polar('ds / 2 + 2', 4), ...LAND.map((k) => polar('d / 2', k)), polar('ds / 2 + 2', 76)]], 'H - 5', 5, 'zinc'),
      upright('bordesrand', [[polar('ds / 2 + 2', 4), ...LAND.map((k) => polar('d / 2', k)), polar('ds / 2 + 2', 76), polar('ds / 2 + 2', 70), ...LAND.map((k) => polar('d / 2 - 5', k === 0 ? 0.4 : k === 80 ? 79.6 : k)).reverse(), polar('ds / 2 + 2', 10)]], 'H - 80', 75.5, 'zinc'),
      rods('bordesspijl', range(9).map((i) => polar('d / 2 - 24', 1 + 9.6 * i)).map(([x, y]) => [[x, y, 'H - 60'], [x, y, 'H + 0.667 * r + 890']]), 14, 'zinc', 8),
      rods('bordesleuning', range(18).map((i) => [i, i + 1].map((m) => [...polar('d / 2 - 24', mm(-13.5 + (93.2 * m) / 18)), 'H + 0.667 * r + 895'])), 40, 'zinc', 12),
      rods('bordesstijl', [80].map((k) => polar('d / 2 - 24', k - 0.5)).map(([x, y]) => [[x, y, 'H - 75'], [x, y, 'H + 0.667 * r + 895']]), 40, 'zinc', 12))),
  ], { v: { r: 'H / 13' }, preview: 'd1600-bordes', parameters: [no('bo', 'b_o', 'Uitstapbordes', 'Landing at the upper floor')],
    types: [1400, 1600, 1800, 2000].map((d) => type(`Spiltrap Ø${d}, met uitstapbordes`, `Spiral stair Ø${d}, with landing`, { d, ds: d > 1800 ? 140 : 114, bo: true }, [`Ø${d}`, 'wenteltrap', 'draaitrap', 'bordes'], `d${d}-bordes`)),
    note: `${SHAPE} De leuning begint boven de voorkant van de eerste trede. ${MORE} Toets de treden aan het Besluit bouwwerken leefomgeving.` }),
);

// --- Ladders -----------------------------------------------------------------------------------
const foldAt = [0.36, 0.67];
const LADDERS = [
  renewed('vlizotrap', [
    both((s, i) => box(`bak-zij-${i + 1}`, s < 0 ? ['-b / 2', '22 - b / 2'] : ['b / 2 - 22', 'b / 2'], [0, 'l'], ['h', 'h + v'], 'pine')), box('bak-kop-1', ['22 - b / 2', 'b / 2 - 22'], [0, 22], ['h', 'h + v'], 'pine'), box('bak-kop-2', ['22 - b / 2', 'b / 2 - 22'], ['l - 22', 'l'], ['h', 'h + v'], 'pine'),
    // Trim against the ceiling round the opening.
    upright('aftimmerlat', [[['-b / 2 - 40', -40], ['b / 2 + 40', -40], ['b / 2 + 40', 'l + 40'], ['-b / 2 - 40', 'l + 40']], [['12 - b / 2', 12], ['12 - b / 2', 'l - 12'], ['b / 2 - 12', 'l - 12'], ['b / 2 - 12', 12]]], 'h - 14', 14, 'white'),
    leg('ladder', { lean: 'helling', swing: 90, dy: 'l - 140 - u' },
      both((s, i) => { const at = `${s} * (b / 2 - 90) - 12`; const k = 3 * i; return [
        facing(`boom-${k + 1}`, [[[0, 0], [`${foldAt[0]} * lb - 1`, 0], [`${foldAt[0]} * lb - 1`, '-w'], ['w * u / z', '-w']]], at, 24, 'pine'),
        facing(`boom-${k + 2}`, [[[`${foldAt[0]} * lb + 1`, 0], [`${foldAt[1]} * lb - 1`, 0], [`${foldAt[1]} * lb - 1`, '-w'], [`${foldAt[0]} * lb + 1`, '-w']]], at, 24, 'pine'),
        facing(`boom-${k + 3}`, [[[`${foldAt[1]} * lb + 1`, 0], ['lb', 0], ['lb + w * u / z', '-w'], [`${foldAt[1]} * lb + 1`, '-w']]], at, 24, 'pine')]; }),
      // Hinges where it folds, their pin on one side of the strings.
      set('scharnieren', { countX: 2, stepX: `${mm(foldAt[1] - foldAt[0])} * lb`, dx: `${foldAt[0]} * lb` }, both((s, i) => [box(`scharnierplaat-${i + 1}`, [-70, 70], s > 0 ? ['b / 2 - 78', 'b / 2 - 74'] : ['74 - b / 2', '78 - b / 2'], ['12 - w', '44 - w'], 'zinc'), rods(`scharnierpen-${i + 1}`, [[[0, `${s} * (b / 2 - 106)`, '-w - 4'], [0, `${s} * (b / 2 - 72)`, '-w - 4']]], 14, 'zinc', 12), rods(`scharnierschroef-${i + 1}`, [-55, -25, 25, 55].map((x) => [[x, `${s} * (b / 2 - 76)`, '28 - w'], [x, `${s} * (b / 2 - 72)`, '28 - w']]), 9, 'steel', 8)])),
      both((s, i) => facing(`voetdop-${i + 1}`, [[[-2, 4], [55, 4], ['55 + w * u / z', '-w - 4'], ['w * u / z - 4', '-w - 4']]], `${s} * (b / 2 - 90) - 15`, 30, 'rubber')),
      box('luik', ['lk - l + 50', 'lk'], ['30 - b / 2', 'b / 2 - 30'], ['-w - 48', '-w - 10'], 'white'), box('luikrand', ['lk - l + 58', 'lk - 8'], ['38 - b / 2', 'b / 2 - 38'], ['-w - 10', '-w - 5'], 'grey'),
      both((s, i) => range(2).map((k) => box(`luikklos-${2 * i + k + 1}`, k ? ['lk - 190', 'lk - 130'] : ['lk - l + 170', 'lk - l + 230'], s > 0 ? ['b / 2 - 102', 'b / 2 - 78'] : ['78 - b / 2', '102 - b / 2'], ['-w - 6', '1 - w'], 'zinc'))),
      bar('leuning', [['0.27 * lb', -8], ['0.27 * lb', 90], ['0.72 * lb', 90], ['0.72 * lb', -8]], 25, 'dark', { r: 45, dy: '90 - b / 2' }),
      rods('leuningvoet', [0.27, 0.72].map((k) => [[`${k} * lb`, '90 - b / 2', -1], [`${k} * lb`, '90 - b / 2', 6]]), 44, 'dark', 14),
      rods('sluitoog', [[['lk - l + 90', 0, '-w - 52'], ['lk - l + 90', 0, '-w - 47']]], 34, 'zinc', 16)),
    rising('treden', 'n', { y: 'l - 128 - u + gs', z: 'rs', step: 'sqrt(rs * rs + gs * gs)' }, sideways('trede', [[[3, -22], [75, -22], [75, 0], [3, 0], [0, -4], [0, -18]]], '94 - b / 2', 'b - 188', 'pine'), range(3).map((i) => box(`trederibbel-${i + 1}`, ['120 - b / 2', 'b / 2 - 120'], [14 + 18 * i, 20 + 18 * i], [-2, 1.2], 'dark'))),
    // Arms with springs that carry the hatch, from the casing to the side of the hatch.
    both((s, i) => { const [x, y0, z0, y1, z1] = [`${s} * (b / 2 - 27)`, 'l - 430', 'h + 0.45 * v', 'l - 90 - 330 * u / z', 'h - 330']; return [
      rods(`veerarm-${i + 1}`, [[[x, y0, z0], [x, y1, z1]]], 14, 'zinc', 8), rods(`veer-${i + 1}`, [[[x, 'l - 400', 'h + 0.45 * v + 26'], [x, 'l - 60', 'h + 0.45 * v + 26']]], 22, 'steel', 12), rods(`veerbout-${i + 1}`, [[y0, z0], ['l - 400', 'h + 0.45 * v + 26'], ['l - 60', 'h + 0.45 * v + 26'], [y1, z1]].map(([y, z]) => [[`${s} * (b / 2 - 36)`, y, z], [`${s} * (b / 2 - 18)`, y, z]]), 20, 'zinc', 8)]; }),
  ], { v: { z: 'h + v - 60', lb: 'sqrt(u * u + z * z)', helling: `90 - (${angle('u', 'z')})`, w: '95 * z / lb', rs: 'h / (n + 1)', gs: 'u * rs / z', lk: '(h - 4 + (w + 10) * u / lb) * lb / z' },
    types: [[600, 1100], [600, 1200], [700, 1100], [700, 1300], [700, 1400]].map(([b, l]) => type(`Vlizotrap ${b} x ${l}`, `Loft ladder ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'zoldertrap', 'vlieringtrap'], `${b}x${l}`)),
    note: 'De breedte van 800 mm komt uit de bibliotheek; de andere maten zijn aangenomen. De trap staat hier uitgeklapt.' }),

  renewed('ladder', [
    both((s, i) => sideways(`stijl-${i + 1}`, [[[-31, 0], [31, 0], [37.5, 7], [37.5, 'h + 1050'], [31, 'h + 1064'], [18, 'h + 1070'], [-18, 'h + 1070'], [-31, 'h + 1064'], [-37.5, 'h + 1050'], [-37.5, 7]]], s > 0 ? 'b / 2' : '-b / 2 - 10', 10, 'zinc')),
    // Rungs with grooves for grip, pushed through the stiles and welded on the outside.
    set('sporten', { countZ: 'round((h - 50) / st - 0.5)', stepZ: 'st', dz: 'st' }, node('sport', 'turn', { section: [['-b / 2 - 14', 0], ['-b / 2 - 14', 'ds / 2'], ...range(12).flatMap((k) => [-1, 1].flatMap((e) => (e < 0 ? [[`${mm(-0.44 + 0.08 * k)} * b - 5`, 'ds / 2'], [`${mm(-0.44 + 0.08 * k)} * b - 4`, 'ds / 2 - 1.5']] : [[`${mm(-0.44 + 0.08 * k)} * b + 4`, 'ds / 2 - 1.5'], [`${mm(-0.44 + 0.08 * k)} * b + 5`, 'ds / 2']]))), ['b / 2 + 14', 'ds / 2'], ['b / 2 + 14', 0]], dx: 0, dy: 0, dz: 0 }, { material: 'zinc' }), both((s, i) => node(`las-${i + 1}`, 'turn', { section: (s > 0 ? [['b / 2 + 9', 0], ['b / 2 + 14.5', 0], ['b / 2 + 14.5', 'ds / 2 + 1'], ['b / 2 + 9', 'ds / 2 + 6']] : [['-b / 2 - 14.5', 0], ['-b / 2 - 9', 0], ['-b / 2 - 9', 'ds / 2 + 6'], ['-b / 2 - 14.5', 'ds / 2 + 1']]), dx: 0, dy: 0, dz: 0 }, { material: 'zinc' }))),
    set('muursteunen', { countZ: 'ms', stepZ: '0.76 * h / (ms - 1)', dz: '0.12 * h' }, both((s, i) => leg(`muursteun-kant-${i + 1}`, { dx: `${s} * (b / 2 + 10)`, dy: 100, swing: s > 0 ? 0 : 180 },
      upright(`muursteun-${i + 1}`, [s > 0 ? [[0, -125], [8, -125], [8, 92], [75, 92], [75, 100], [0, 100]] : [[0, 125], [0, -100], [75, -100], [75, -92], [8, -92], [8, 125]]], -30, 60, 'zinc'),
      rods(`muuranker-${i + 1}`, [-14, 14].map((z) => [[45, s * 92, z], [45, s * 78, z]]), 17, 'steel', 6), rods(`stijlbout-${i + 1}`, [-80, -118].map((y) => [[-18, s * y, 0], [16, s * y, 0]]), 17, 'steel', 6)))),
    both((s, i) => [box(`voetplaat-${i + 1}`, s > 0 ? ['b / 2 + 10', 'b / 2 + 80'] : ['-b / 2 - 80', '-b / 2 - 10'], [-45, 45], [0, 8], 'zinc'), box(`voethoek-${i + 1}`, s > 0 ? ['b / 2 + 10', 'b / 2 + 18'] : ['-b / 2 - 18', '-b / 2 - 10'], [-45, 45], [8, 80], 'zinc'), rods(`voetanker-${i + 1}`, [-26, 26].map((y) => [[`${s} * (b / 2 + 52)`, y, 7], [`${s} * (b / 2 + 52)`, y, 22]]), 17, 'steel', 6)]),
    // Tubes from the stiles down to the roof, to hold on to when stepping off.
    shown('uitstap', 'ub', both((s, i) => [bar(`uitstapbeugel-${i + 1}`, [[30, 'h + 1035'], [700, 'h + 1035'], [700, 'h + 6']], 33.7, 'zinc', { r: 180, out: true, dx: `${s} * (b / 2 + 5)` }), bar(`uitstapregel-${i + 1}`, [[30, 'h + 520'], [700, 'h + 520']], 26.9, 'zinc', { out: true, dx: `${s} * (b / 2 + 5)` }), box(`uitstapvoet-${i + 1}`, [`${s} * (b / 2 + 5) - 50`, `${s} * (b / 2 + 5) + 50`], [640, 760], ['h', 'h + 8'], 'zinc'), rods(`uitstapbout-${i + 1}`, [660, 740].flatMap((y) => [-34, 34].map((x) => [[`${s} * (b / 2 + 5) + ${x}`, y, 'h + 7'], [`${s} * (b / 2 + 5) + ${x}`, y, 'h + 20']])), 17, 'steel', 6)])),
  ], { v: { ms: 'max(2, round(0.76 * h / 1800 + 0.4999) + 1)' }, preview: 'h3050-uitstap', parameters: [no('ub', 'u_b', 'Uitstapbeugels op het dak', 'Step-off rails on the roof')],
    types: [3050, 4575, 5490].map((h) => type(`Vaste ladder ${h}, met uitstapbeugels`, `Fixed ladder ${h}, with step-off rails`, { b: 400, h, st: 305, ds: 20, ub: true }, [`${h}`, 'klimladder', 'dakladder', 'gevelladder'], `h${h}-uitstap`)),
    note: `De maten zijn overgenomen. De maat 3050 en de muursteunen zijn een voorbeeld. ${MORE} Toets de ladder aan de regels voor vaste ladders.` }),

  renewed('trapleuning', [
    bar('leuning', [['5 - L / 2', 'hl'], ['L / 2 - 5', 'hl']], 'd', 'chrome', { di: 'd - 4', dy: '-v' }),
    both((s, i) => node(`einddop-${i + 1}`, 'turn', { section: (s > 0 ? [[-12, 0], [0, 0], [0, 'd / 2 - 9'], [-2, 'd / 2 - 3'], [-5, 'd / 2'], [-12, 'd / 2 - 1']] : [[0, 0], [12, 0], [12, 'd / 2 - 1'], [5, 'd / 2'], [2, 'd / 2 - 3'], [0, 'd / 2 - 9']]), dx: `${s} * L / 2`, dy: '-v', dz: 'hl' }, { material: 'chrome' })),
    set('dragers', { countX: 'nd', stepX: '(L - 300) / (nd - 1)', dx: '150 - L / 2', dz: 'hl - 70' },
      knob('rozet', [[-8, 0], [-8, 24], [-5, 31], [-2, 32], [0, 32], [0, 0]], 'chrome'), rods('rozetschroef', [90, 210, 330].map((a) => [mm(23 * Math.cos((a * Math.PI) / 180)), mm(23 * Math.sin((a * Math.PI) / 180))]).map(([x, z]) => [[x, -6, z], [x, -9.5, z]]), 8, 'steel', 12),
      bar('steun', [[-5, 0], ['-v', 0], ['-v', '70 - d / 2 - 2']], 12, 'chrome', { out: true, r: 22 }),
      // A curved saddle against the underside of the tube, with two screws.
      sideways('zadel', [[...range(9).map((k) => ((215 + 13.75 * k) * Math.PI) / 180).map((a) => [`-v + ${Math.cos(a).toFixed(4)} * (d / 2 - 0.5)`, `70 + ${Math.sin(a).toFixed(4)} * (d / 2 - 0.5)`]), ...range(9).map((k) => ((325 - 13.75 * k) * Math.PI) / 180).map((a) => [`-v + ${Math.cos(a).toFixed(4)} * (d / 2 + 3.5)`, `70 + ${Math.sin(a).toFixed(4)} * (d / 2 + 3.5)`])]], -32, 64, 'chrome'),
      rods('zadelschroef', [-21, 21].map((x) => [[x, '-v', '70 - d / 2 - 1'], [x, '-v', '70 - d / 2 - 6']]), 8, 'steel', 12)),
  ], { v: { nd: 'max(2, round((L - 300) / 1000 + 0.4999) + 1)' }, types: [[33.7, 'd33-7'], [60.3, 'd60-3']].map(([d, id]) => type(`Muurleuning Ø${String(d).replace('.', ',')}`, `Wall handrail Ø${d}`, { d }, [`Ø${d}`, 'trapleuning', 'handrail', 'leuning'], id)), note: `${SHAPE} De dragers zitten hoogstens 1000 mm uit elkaar.` }),
];

// --- Roof --------------------------------------------------------------------------------------
const WASHER = (id, places, z, paint = 'steel') => [rods(`${id}-ring`, places.map(([x, y]) => [[x, y, `${z} - 6`], [x, y, `${z} + 1`]]), 58, paint, 20), rods(id, places.map(([x, y]) => [[x, y, `${z} - 24`], [x, y, `${z} - 5`]]), 34, paint, 6)];
const arc = (rx, rz, from, to, n = 24) => range(n + 1).map((i) => ((from + ((to - from) * i) / n) * Math.PI) / 180).map((a) => [`${Math.cos(a).toFixed(5)} * (${rx})`, `${Math.sin(a).toFixed(5)} * (${rz})`]);
const shell = (rx, rz, t) => [[...arc(rx, rz, 0, 180), ...arc(`${rx} - ${t}`, `${rz} - ${t}`, 180, 0)]];
/** The section of the roof edge trim: its face with a drip, the flange on the roof and the return at the top. */
const PROFILE = [[['-2.5', '-hd'], ['t - 2.5', '-hd'], ['t', '4 - hd'], ['t', 0], ['bf', 0], ['bf', 't'], ['t', 't'], ['t', 'ho - t'], [16, 'ho - t'], [16, 'ho - 12'], ['16 + t', 'ho - 12'], ['16 + t', 'ho'], [0, 'ho'], [0, '5 - hd']]];
const ROOFS = [
  renewed('kapspant', [
    facing('spantbeen-1', [[[0, 'onder'], ['L / 2 - h / sin(a)', 0], ['L / 2', 0], [0, 'nok']]], '-b / 2', 'b', 'pine'), facing('spantbeen-2', [[[0, 'nok'], ['-L / 2', 0], ['h / sin(a) - L / 2', 0], [0, 'onder']]], '-b / 2', 'b', 'pine'),
    // The ends of the tie beam are cut in an ogee, as is usual for a beam that stays in sight.
    facing('trekbalk', [[['-L / 2 - 150', 0], ['-L / 2 - 150', '-0.45 * h'], ['-L / 2 - 138', '-0.62 * h'], ['-L / 2 - 105', '-0.72 * h'], ['-L / 2 - 85', '-0.86 * h'], ['-L / 2 - 80', '-h'], ['L / 2 + 80', '-h'], ['L / 2 + 85', '-0.86 * h'], ['L / 2 + 105', '-0.72 * h'], ['L / 2 + 138', '-0.62 * h'], ['L / 2 + 150', '-0.45 * h'], ['L / 2 + 150', 0]]], '-b / 2', 'b', 'pine'),
    facing('makelaar', [[[-60, 0], [60, 0], [60, 'onder - 60 * tan(a)'], [0, 'onder'], [-60, 'onder - 60 * tan(a)']]], '3 - b / 2', 'b - 6', 'pine'),
    // Pegs through the joints, and a steel strap that hangs the tie beam from the king post.
    rods('toognagel', [[-26, 'onder - 60 * tan(a) - 45'], [26, 'onder - 60 * tan(a) - 45'], ['-0.12 * h', 'onder + 0.6 * h / cos(a)'], ['0.12 * h', 'onder + 0.6 * h / cos(a)']].map(([x, z]) => [[x, '-b / 2 - 7', z], [x, 'b / 2 + 7', z]]), 24, 'oak', 12),
    range(2).map((i) => box(`hangbeugel-${i + 1}`, [-25, 25], i ? ['b / 2', 'b / 2 + 6'] : ['-b / 2 - 6', '-b / 2'], ['-h - 6', '260'], 'dark')), box('hangbeugel-3', [-25, 25], ['-b / 2', 'b / 2'], ['-h - 6', '-h'], 'dark'),
    rods('beugelbout', [110, 210].map((z) => [[0, '-b / 2 - 20', z], [0, 'b / 2 + 20', z]]), 24, 'dark', 6), rods('beugelring', [110, 210].flatMap((z) => both((s) => [[0, `${s} * (b / 2 + 3)`, z], [0, `${s} * (b / 2 + 10)`, z]])), 40, 'dark', 16),
    WASHER('voetbout', both((s) => [`${s} * (L / 2 - h / sin(a) / 2)`, 0]), '-h', 'dark'),
    shown('schoren-aan', 'sc', both((s, i) => strip(`schoor-${i + 1}`, [`${s} * 45`, '0.13 * nok'], [`${s} * 0.25 * L`, '0.25 * L * tan(a) - h / cos(a) * 0.7'], '0.62 * h', '8 - b / 2', 'b - 16', 'pine')),
      rods('schoornagel', both((s) => [[`${s} * 0.243 * L`, '-b / 2 - 7', '0.25 * L * tan(a) - 0.62 * h / cos(a)'], [`${s} * 0.243 * L`, 'b / 2 + 7', '0.25 * L * tan(a) - 0.62 * h / cos(a)']]), 24, 'oak', 12)),
    shown('gordingen-aan', 'go', both((s, i) => leg(`dakvlak-${i + 1}`, { dx: `${s} * -L / 2`, lean: 'a', swing: s > 0 ? 0 : 180 }, set(`gordingen-${i + 1}`, { countX: 2, stepX: '0.3 * L / 2 / cos(a)', dx: '0.33 * L / 2 / cos(a)' }, box(`gording-${i + 1}`, [-35, 35], ['-b / 2 - 180', 'b / 2 + 180'], [0, 171], 'pine'), facing(`klos-${i + 1}`, [[[-35, 0], [-35, 120], [-60, 120], [-150, 20], [-150, 0]]], '2 - b / 2', 'b - 4', 'oak')))),
      box('nokgording', [-35, 35], ['-b / 2 - 180', 'b / 2 + 180'], ['nok - 60', 'nok + 130'], 'pine'), both((s, i) => box(`muurplaat-${i + 1}`, [`${s} * L / 2 - 60`, `${s} * L / 2 + 60`], ['-b / 2 - 180', 'b / 2 + 180'], ['-h - 71', '-h'], 'pine'))),
  ], { v: { nok: 'L / 2 * tan(a)', onder: 'nok - h / cos(a)' }, preview: '96x221-compleet', parameters: [no('sc', 's_c', 'Schoren', 'Struts'), no('go', 'g_o', 'Einden van gordingen en muurplaten', 'Ends of the purlins and wall plates')],
    types: [[71, 196], [96, 221], [121, 246]].map(([b, h]) => type(`Kapspant ${b} x ${h}, met schoren en gordingen`, `Timber roof truss ${b} x ${h}, with struts and purlins`, { b, h, sc: true, go: true }, [`${b}x${h}`, 'houten spant', 'hangspant', 'gordingenkap'], `${b}x${h}-compleet`)),
    note: `${SHAPE} De beugel, de bouten en de toognagels zijn een voorbeeld. ${MORE} De constructeur bepaalt de hout- en verbindingsmaten.` }),

  renewed('nokvorst', [
    // A long ridge is laid as tiles of about half a metre; each has a collar that laps the next one.
    set('vorsten', { countX: 'nv', stepX: 'lv' }, modelled(sideways('nokvorst', shell('b / 2', 'h', 't'), 0, 'lv - 2', 'keramiek')), sideways('mof', shell('b / 2 + 8', 'h + 8', 10), 0, 52, 'keramiek'), sideways('mofrand', shell('b / 2 + 5', 'h + 5', 7), 52, 9, 'keramiek'), sideways('groef', shell('b / 2 + 3', 'h + 3', 5), 'lv - 26', 10, 'keramiek'),
      post('schroefring', [['h - 3', 0], ['h - 3', 11], ['h + 11', 11], ['h + 11', 0]], 'rubber', { dx: 34 }), post('schroefkop', [['h + 11', 0], ['h + 11', 9], ['h + 14', 9], ['h + 17', 5], ['h + 17', 0]], 'chrome', { dx: 34 })),
    region('nokvorst-snede', shell('b / 2', 'h', 't'), 'keramiek'),
    shown('ruiter-aan', 'ru', box('ruiter', [0, 'L'], [-19, 19], ['h - t - 95', 'h - t - 1'], 'pine')),
  ], { v: { nv: 'max(1, round(L / 450))', lv: 'L / nv' }, colours: Object.fromEntries(['nokvorst', 'mof', 'mofrand', 'groef'].map((id) => [id, [0.55, 0.24, 0.17, 0.8]])), parameters: [no('ru', 'r_u', 'Ruiter onder de vorst', 'Ridge batten under the tile')],
    types: [type('Nokvorst 310, met ruiter', 'Ridge tile 310, with ridge batten', { b: 310, h: 140, t: 15, ru: true }, ['310', 'vorstpan', 'nokpan', 'ruiter'], 'b310-ruiter')], note: `De maten zijn overgenomen. De hoogte, de dikte, de mof en de schroef zijn een voorbeeld. ${MORE}` }),

  renewed('daktrim', [
    set('lengten', { countX: 'nt', stepX: 'L / nt' }, modelled(sideways('daktrim', PROFILE, 'if(nt > 1, 1.5, 0)', 'L / nt - if(nt > 1, 3, 0)', 'alu')), sideways('trimribbel', [[[-0.9, 'ho - 9'], [0, 'ho - 10'], [0, 'ho - 5'], [-0.9, 'ho - 6']], ], 'if(nt > 1, 1.5, 0)', 'L / nt - if(nt > 1, 3, 0)', 'alu')),
    region('daktrim-snede', PROFILE, 'metaal-aluminium'),
    // A coupling plate behind each joint and at the end, where the next length slides on.
    set('koppelingen', { countX: 'nt', stepX: 'L / nt', dx: 'L / nt' }, sideways('koppelstuk', [[['t + 0.1', 't + 0.1'], ['t + 1.4', 't + 0.1'], ['t + 1.4', 'ho - t - 1.4'], [15, 'ho - t - 1.4'], [15, 'ho - t - 0.1'], ['t + 0.1', 'ho - t - 0.1']]], -50, 100, 'steel')),
    set('schroeven', { countX: 'max(1, round((L - 80) / 300) + 1)', stepX: 'if(L > 230, (L - 80) / round((L - 80) / 300 + 0.5), 0)', dx: 40, dy: '0.55 * bf', dz: 't' }, post('schroefring', [[-0.5, 0], [-0.5, 8], [1, 8], [1, 0]], 'chrome'), post('schroefkop', [[1, 0], [1, 5.5], [2.6, 5], [3.8, 3], [3.8, 0]], 'steel'), rods('schroefsteel', [[[0, 0, 0], [0, 0, -30]]], 4, 'steel', 8)),
    shown('bedekking-aan', 'db', sideways('dakbedekking', [[['bf + 180', 0.5], ['bf + 180', 4.5], ['bf + 8', 4.5], ['bf - 2', 't + 4.5'], ['t + 6', 't + 4.5'], ['t + 5.6', 'ho - t - 2'], ['t + 1.6', 'ho - t - 2'], ['t + 1.6', 't + 0.5'], ['bf + 1', 't + 0.5'], ['bf + 8', 0.5]]], 2, 'L - 4', 'black')),
  ], { v: { nt: 'max(1, round(L / 2500 + 0.4999))' }, preview: 'h80-dakbedekking', parameters: [no('db', 'd_b', 'Strook dakbedekking', 'Strip of roofing')],
    types: [[45, 35], [60, 60], [80, 70]].map(([ho, hd]) => type(`Daktrim ${ho + hd}, met dakbedekking`, `Roof edge trim ${ho + hd}, with roofing`, { ho, hd, bf: 90, t: 1.5, db: true }, [`${ho + hd}`, 'dakrandprofiel', 'randprofiel', 'dakbedekking'], `h${ho + hd}-dakbedekking`)),
    note: `${SHAPE} De koppelstukken en de schroeven zijn een voorbeeld; een lengte is hoogstens 2500 mm. ${MORE}` }),
];

/** A place on the roof in front of the wall: u down the slope and n square to it. */
const down = (u, n) => [`-(${u}) * cos(hoek) - (${n}) * sin(hoek)`, `-(${u}) * sin(hoek) + (${n}) * cos(hoek)`];
ROOFS.push(renewed('loodslabbe', [
  drawn('slabbe', [[[25, 'hv - t'], [25, 'hv'], ['-t', 'hv'], ['-t', 't * 0.3 + 4'], [`-t - 4 * sin(hoek / 2)`, 't * 0.6 + 1'], down('u - 9', 't'), down('u - 5', 't + 2.2'), down('u - 1', 't + 1.6'), down('u', 0), [0, 0], [0, 'hv - t']]], 0, 'L', LEAD),
  // Wedges of lead in the joint every quarter of a metre, and the pointing over them.
  sideways('voegspecie', [[[1.5, 'hv + 0.2'], [24, 'hv + 0.2'], [24, 'hv + 9'], [3, 'hv + 9']]], 0.5, 'L - 1', 'mortel'),
  set('loodproppen', { countX: 'np', stepX: 'L / np', dx: 'L / np / 2' }, sideways('loodprop', [[['-t - 3', 'hv + 0.1'], [18, 'hv + 0.1'], [18, 'hv + 6'], ['-t - 1', 'hv + 7'], ['-t - 4', 'hv + 4']]], -14, 28, 'grey')),
  // Straps that come from under the lead and fold over its lower edge against the wind.
  set('klangen', { countX: 'max(1, round(L / 450))', stepX: 'L / max(1, round(L / 450))', dx: 'L / max(1, round(L / 450)) / 2' }, sideways('klang', [[down('u - 70', -1.2), down('u + 3', -1.2), down('u + 5', 0.6), down('u + 5', 't + 2.2'), down('u + 3', 't + 3.8'), down('u - 24', 't + 3.8'), down('u - 24', 't + 2.6'), down('u + 1.5', 't + 2.6'), down('u + 1.5', -0.1), down('u - 70', -0.1)]], -20, 40, 'steel')),
  // The next strip laps this one; its edge is folded back.
  shown('overlap-aan', 'ov', sideways('overlap', [[['-t', 'hv - 4'], ['-2 * t - 0.8', 'hv - 4'], ['-2 * t - 0.8', 't * 0.3 + 6'], down(6, '2 * t + 0.8'), down('u - 14', '2 * t + 0.8'), down('u - 14', 't'), down(6, 't'), ['-t', 't * 0.3 + 5']]], 'L - 100', 100, LEAD), sideways('overlapkraal', [[['-2 * t - 0.4', 'hv - 8'], ['-3 * t - 2.4', 'hv - 8'], ['-3 * t - 2.4', 't * 0.3 + 9'], down(9, '3 * t + 2.4'), down('u - 18', '3 * t + 2.4'), down('u - 18', '2 * t + 0.4'), down(9, '2 * t + 0.4'), ['-2 * t - 0.4', 't * 0.3 + 8']]], 'L - 100', 12, LEAD)),
], { v: { np: 'max(1, round(L / 250))' }, parameters: [yes('ov', 'o_v', 'Overlap met de volgende strook', 'Lap with the next strip')], colours: { voegspecie: [0.66, 0.64, 0.6, 0.1] },
  note: 'De gevel staat op y = 0; het dak loopt naar voren af. De omslag in de voeg is 25 mm. De dikte volgt uit het gewicht. De loodproppen, de klangen en de overlap van 100 mm zijn een voorbeeld.' }));

// --- Dormers -----------------------------------------------------------------------------------
const TAN = 'ta';
const X = ['-b / 2', 'b / 2'];
/** The front: a frame with a sash for each window, boards below it, a sill and a flashing over the tiles. */
const front = (top) => [
  lined('kozijn', X, [0, top], 70, 0, 110, 'white'), lined('kozijnlijst', ['30 - b / 2', 'b / 2 - 30'], [30, `${top} - 30`], 52, -4, 5, 'white'),
  box('borstwering', ['70 - b / 2', 'b / 2 - 70'], [34, 90], [70, '80 + hb'], 'white'), set('borstplanken', { countZ: 'max(1, round(hb / 130))', stepZ: '(hb + 10) / max(1, round(hb / 130))', dz: 70 }, box('borstplank', ['82 - b / 2', 'b / 2 - 82'], [20, 35], [3, '(hb + 10) / max(1, round(hb / 130)) - 3'], 'white')),
  set('ramen', { countX: 'n', stepX: 'br', dx: '(br - b + 140) / 2' },
    lined('raam', ['22 - br / 2', 'br / 2 - 22'], ['82 + hb', `${top} - 72`], 56, 12, 66, 'pale'), lined('glaslat', ['76 - br / 2', 'br / 2 - 76'], ['136 + hb', `${top} - 126`], 14, 26, 14, 'pale'), lined('rubber', ['88 - br / 2', 'br / 2 - 88'], ['148 + hb', `${top} - 138`], 5, 32, 7, 'black'), box('ruit', ['80 - br / 2', 'br / 2 - 80'], [40, 64], ['140 + hb', `${top} - 130`], 'glass'),
    sideways('weldorpel', [[[13, '88 + hb'], [-8, '88 + hb'], [-8, '96 + hb'], [13, '118 + hb']]], '26 - br / 2', 'br - 52', 'pale'),
    rods('scharnier', ['200 + hb', `${top} - 190`].map((z) => [['26 - br / 2', 8, `${z} - 40`], ['26 - br / 2', 8, `${z} + 40`]]), 15, 'steel', 12),
    set('greep', { dx: 'br / 2 - 48', dy: 78, dz: `(80 + hb + ${top}) / 2` }, box('greepplaat', [-14, 14], [-1, 6], [-55, 55], 'steel'), rods('greephendel', [[[0, 5, 25], [0, 42, 25]], [[0, 36, 30], [0, 36, -85]]], 14, 'steel', 12))),
  set('stijlen', { countX: 'n + 1', stepX: 'br', dx: '70 - b / 2' }, box('stijl', [-22, 22], [5, 105], [70, `${top} - 70`], 'white')),
  sideways('waterslag', [[[8, 14], [-66, 2], [-66, -20], [-63, -20], [-63, -0.5], [8, 11]]], '-b / 2 - 38', 'b + 76', 'alu'), both((s, i) => sideways(`waterslagkop-${i + 1}`, [[[8, 17], [-68, 5], [-68, -20], [-1, -20], [-1, 0], [8, 0]]], s > 0 ? 'b / 2 + 38' : '-b / 2 - 41', 3, 'dark')),
  sideways('loodslabbe', [[[-1, -2], [-1, 2], ['-230 * cos(a) - 4 * sin(a)', '-230 * sin(a) + 4 * cos(a)'], ['-230 * cos(a)', '-230 * sin(a)'], [-1, `-${TAN} - 1`]]], '-b / 2 - 120', 'b + 240', LEAD),
];
const BOARDS = 12;
/** The sides: boards on a base between the roof and a line that is `rise` steep, lead along the roof and a corner post. */
const cheeks = (paint, base, rise = 0, end = 'dd') => both((s, i) => {
  const over = (y) => (rise ? `h + (${y}) * ${rise}` : 'h');
  const y = (k) => (k === BOARDS ? end : `(110 + ${mm(k / BOARDS)} * (${end} - 110))`);
  const at = (from, t) => (s > 0 ? `b / 2 - ${from}` : `${from - t} - b / 2`);
  return [
    sideways(`zijwang-${i + 1}`, [[[110, `110 * ${TAN}`], [110, over(110)], [end, over(end)]]], at(100, 84), 84, base),
    range(BOARDS).map((k) => sideways(`zijplank-${BOARDS * i + k + 1}`, [[[`${y(k)} + 3`, `(${y(k)} + 3) * ${TAN}`], [`${y(k + 1)} - 3`, `(${y(k + 1)} - 3) * ${TAN}`], [`${y(k + 1)} - 3`, over(`${y(k + 1)} - 3`)], [`${y(k)} + 3`, over(`${y(k)} + 3`)]]], at(17, 17), 17, paint)),
    box(`hoekstijl-${i + 1}`, s > 0 ? ['b / 2 - 60', 'b / 2 + 6'] : ['-b / 2 - 6', '60 - b / 2'], [109, 128], [`128 * ${TAN}`, `max(128 * ${TAN} + 1, h - 1)`], 'white'),
    sideways(`zijlood-${i + 1}`, [[[100, `100 * ${TAN}`], [`${end} - 20`, `(${end} - 20) * ${TAN}`], [`${end} - 20 - 90 / ${TAN}`, `(${end} - 20) * ${TAN}`], [100, `100 * ${TAN} + 90`]]], s > 0 ? 'b / 2 + 0.5' : '-b / 2 - 3.5', 3, LEAD),
  ];
});
const FRAME = { br: '(b - 140) / n', ta: 'sin(a) / cos(a)' };
const TRIM = [[0, -70], [2, -70], [2, -2], [70, -2], [70, 2], [2, 2], [2, 26], [18, 26], [18, 18], [20, 18], [20, 28], [0, 28]];
const WINDOWED = `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. Het hoofddak zelf is niet getekend`;
const [EAVE, ROWS, TILES] = ['b / 2 + 100', 'max(1, round((dd + 250) / cos(a2) / 340))', 'max(2, round((b + 160) / 205))'];
const DORMERS = [
  renewed('dakkapel-plat', [
    front('h'), cheeks('dark', 'black'),
    box('dakdoos', ['-b / 2 - 60', 'b / 2 + 60'], ['20 - o', 'dd + 60'], ['h', 'h + 170'], 'white'),
    // Fascia of two boards with a groove between them, on three sides.
    range(2).map((k) => { const z = [`h + ${k ? 89 : -12}`, `h + ${k ? 180 : 83}`]; return [box(`boeideel-${3 * k + 1}`, ['-b / 2 - 80', 'b / 2 + 80'], ['-o', '20 - o'], z, 'white'), both((s, i) => box(`boeideel-${3 * k + i + 2}`, s > 0 ? ['b / 2 + 60', 'b / 2 + 80'] : ['-b / 2 - 80', '-b / 2 - 60'], ['20 - o', 'dd + 60'], z, 'white'))]; }),
    box('dakbedekking', ['-b / 2 - 60', 'b / 2 + 60'], ['20 - o', 'dd + 58'], ['h + 170', 'h + 184'], 'dark'), set('banen', { countX: 'max(1, round(b / 1000))', stepX: '(b + 120) / (max(1, round(b / 1000)) + 1)', dx: '(b + 120) / (max(1, round(b / 1000)) + 1) - b / 2 - 60' }, box('baannaad', [-50, 50], ['24 - o', 'dd + 56'], ['h + 183', 'h + 187'], 'black')),
    sideways('daktrim', [TRIM.map(([y, z]) => [`${y} - o - 4`, `h + 184 + ${z}`])], '-b / 2 - 84', 'b + 168', 'alu'), both((s, i) => facing(`zijtrim-${i + 1}`, [TRIM.map(([y, z]) => [`${s} * (b / 2 + 84 - ${y})`, `h + 184 + ${z - 0.3}`])], '3 - o', 'dd + 55 + o', 'alu')),
    post('ontluchting', [['h + 180', 0], ['h + 180', 90], ['h + 186', 88], ['h + 190', 48], ['h + 330', 44], ['h + 330', 62], ['h + 338', 62], ['h + 352', 40], ['h + 356', 0]], 'dark', { dx: '0.3 * b', dy: '0.6 * dd' }),
  ], { v: FRAME, note: `${WINDOWED}; de zijwangen volgen de dakhelling.` }),

  renewed('dakkapel-aangekapt', [
    front('h'), cheeks('oak', 'black', 'tb'),
    sideways('dakvlak', [[[-240, 'h - 240 * tb'], ['dd', 'h + dd * tb'], ['dd - 112 * sin(a2) / 2', 'h + dd * tb + 105'], [-240, 'h - 240 * tb + 105']]], '-b / 2 - 80', 'b + 160', 'pine'),
    // Tiles in rows up the slope, each a little tilted over the one below it.
    leg('dakpannen', { countX: ROWS, stepX: `(dd + 250) / cos(a2) / ${ROWS}`, countY: TILES, stepY: `(b + 160) / ${TILES}`, lean: 'a2', swing: 90, dx: 'b / 2 + 80', dy: '-262', dz: 'h - 262 * tb + 128' }, leg('pan-kantel', { lean: -2.2 }, sideways('dakpan', [[...range(11).map((k) => [`${k / 10} * (b + 160) / ${TILES}`, mm(20 + 15 * Math.cos((k * Math.PI) / 5))]), ...range(11).reverse().map((k) => [`${k / 10} * (b + 160) / ${TILES}`, mm(7 + 15 * Math.cos((k * Math.PI) / 5))])]], 0, `(dd + 250) / cos(a2) / ${ROWS} + 20`, 'keramiek'))),
    both((s, i) => sideways(`windveer-${i + 1}`, [[[-252, 'h - 252 * tb - 14'], ['dd', 'h + dd * tb - 14'], ['dd', 'h + dd * tb + 178'], [-252, 'h - 252 * tb + 178']]], s > 0 ? 'b / 2 + 80' : '-b / 2 - 100', 20, 'white')), box('voorboeideel', ['-b / 2 - 80', 'b / 2 + 80'], [-258, -240], ['h - 240 * tb - 12', 'h - 240 * tb + 104'], 'white'),
    // Gutter with brackets and a downpipe at the corner.
    leg('goot-plaats', { dy: -322, dz: 'h - 240 * tb + 82' }, sideways('goot', [[...range(13).map((k) => ((180 + 15 * k) * Math.PI) / 180).map((a) => [mm(62 * Math.cos(a)), mm(62 * Math.sin(a))]), ...range(13).map((k) => ((360 - 15 * k) * Math.PI) / 180).map((a) => [mm(60 * Math.cos(a)), mm(60 * Math.sin(a))])]], '-b / 2 - 100', 'b + 200', 'zinc'), rods('gootkraal', [[['-b / 2 - 100', -62, 2], ['b / 2 + 100', -62, 2]]], 14, 'zinc', 12),
      both((s, i) => sideways(`gootkop-${i + 1}`, [range(13).map((k) => ((180 + 15 * k) * Math.PI) / 180).map((a) => [mm(61 * Math.cos(a)), mm(61 * Math.sin(a))])], s > 0 ? 'b / 2 + 97' : '-b / 2 - 99', 2, 'zinc')),
      set('gootbeugels', { countX: 'max(2, round(b / 600) + 1)', stepX: 'b / (max(2, round(b / 600) + 1) - 1)', dx: '-b / 2' }, sideways('gootbeugel', [[...range(13).map((k) => ((180 + 15 * k) * Math.PI) / 180).map((a) => [mm(66 * Math.cos(a)), mm(66 * Math.sin(a))]), ...range(13).map((k) => ((360 - 15 * k) * Math.PI) / 180).map((a) => [mm(61.5 * Math.cos(a)), mm(61.5 * Math.sin(a))])]], -14, 28, 'zinc'))),
    bar('regenpijp', [[-322, 'h - 240 * tb + 24'], [-322, 'h - 240 * tb - 60'], [-50, 'h - 240 * tb - 170'], [-50, 60], [-130, 20]], 60, 'zinc', { out: true, r: 50, dx: 'b / 2 - 36' }), rods('pijpbeugel', [0.25, 0.7].map((k) => [['b / 2 - 36', -50, `${k} * h`], ['b / 2 - 36', -50, `${k} * h + 26`]]), 70, 'zinc', 18), rods('pijpbeugelpen', [0.25, 0.7].map((k) => [['b / 2 - 36', -40, `${k} * h + 13`], ['b / 2 - 36', 2, `${k} * h + 13`]]), 12, 'zinc', 8),
  ], { v: { ...FRAME, tb: 'sin(a2) / cos(a2)' }, colours: { dakpan: [0.62, 0.27, 0.17, 0.65] }, note: `${WINDOWED}. De pannen zijn een algemene golfpan; hun aantal volgt uit de maten.` }),
];
const RIDGE = '(h + b / 2 * tb)';
DORMERS.push(renewed('dakkapel-zadeldak', [
  front('h'), cheeks('zinc', 'black', 0, 'dw'),
  facing('topgevel', [[['-b / 2', 'h'], ['b / 2', 'h'], [0, RIDGE]]], 14, 60, 'white'),
  range(9).map((k) => (k - 4) / 5).map((f, k) => facing(`gevelplank-${k + 1}`, [[[`${mm(f - 0.09)} * b / 2`, 'h'], [`${mm(f + 0.09)} * b / 2`, 'h'], [`${mm(f + 0.09)} * b / 2`, `h + ${mm(1 - Math.abs(f + 0.09))} * b / 2 * tb`], ...(k === 4 ? [[0, RIDGE]] : []), [`${mm(f - 0.09)} * b / 2`, `h + ${mm(1 - Math.abs(f - 0.09))} * b / 2 * tb`]]], 0, 15, 'white')),
  box('gevellijst', ['-b / 2 - 10', 'b / 2 + 10'], [-24, 15], ['h - 30', 'h + 26'], 'white'),
  // Each slope ends where it meets the main roof, with standing seams from the ridge down.
  both((s, i) => leg(`dakje-${i + 1}-plaats`, { lean: '-a2', swing: s > 0 ? 0 : 180, dz: RIDGE }, upright(`dakje-${i + 1}`, [s > 0 ? [[0, -200], ['sb', -200], ['sb', 'dv'], [0, 'dd']] : [[0, '-dd'], ['sb', '-dv'], ['sb', 200], [0, 200]]], 0, 70, 'pine'),
    upright(`zink-${i + 1}`, [s > 0 ? [['-70 * tb', -212], ['sb + 12', -212], ['sb + 12', 'dv'], [0, 'dd'], ['-70 * tb', 'dd']] : [['-70 * tb', '-dd'], [0, '-dd'], ['sb + 12', '-dv'], ['sb + 12', 212], ['-70 * tb', 212]]], 70, 4, 'zinc'),
    range(5).map((k) => { const y = `${mm(k / 5)} * (dd - 60) - 200 + ${mm(40 * k)}`; const end = `min(sb + 8, sb * (dd - (${y})) / (dd - dv) - 6)`; return box(`felsnaad-${5 * i + k + 1}`, [10, end], s > 0 ? [`${y} - 4`, `${y} + 4`] : [`-(${y}) - 4`, `4 - (${y})`], [73, 98], 'zinc'); }),
    box(`zinkkraal-${i + 1}`, ['sb + 4', 'sb + 14'], s > 0 ? [-212, 'max(-211, dv - 10)'] : ['min(211, 10 - dv)', 212], [56, 73], 'zinc'),
    // Bargeboard with a small moulding below the zinc.
    box(`windveer-${i + 1}`, [-20, 'sb + 6'], s > 0 ? [-222, -200] : [200, 222], [-70, 69], 'white'), box(`windveerlijst-${i + 1}`, [-10, 'sb + 6'], s > 0 ? [-232, -222] : [222, 232], [34, 69], 'white'))),
  rods('nokroef', [[[0, -214, `${RIDGE} + 74 / cos(a2) + 8`], [0, 'dd', `${RIDGE} + 74 / cos(a2) + 8`]]], 46, 'zinc', 16),
  // The finial: a turned post with a ball, and a pendant below.
  set('makelaar-plaats', { dy: -211, dz: RIDGE }, box('makelaar', [-28, 28], [-28, 28], [-220, '80 / cos(a2) + 60'], 'white'), node('makelaarpunt', 'frustum', { b0: 12, d0: 12, b1: 56, d1: 56, z0: -262, z1: -220 }, { material: 'white' }), leg('makelaarkop-plaats', { dz: '80 / cos(a2) + 60' }, post('makelaarkop', [[0, 0], [0, 38], [8, 38], [12, 26], [24, 15], [34, 15], [42, 26], [56, 32], [70, 27], [82, 15], [96, 8], [130, 3], [130, 0]], 'white'))),
], { v: { ...FRAME, tb: 'sin(a2) / cos(a2)', sb: '(b / 2 + 150) / cos(a2)', dv: '(h - 150 * tb) / ta', dw: 'h / ta' }, note: `${WINDOWED}; het dakje eindigt waar het het hoofddak raakt.` }));

// --- Ramp --------------------------------------------------------------------------------------
const slab = (id, y0, w, up) => facing(id, [[[0, -200], ['lh + lb', -200], ['lh + lb', `h + ${up}`], ['lh', `h + ${up}`], [0, up]]], y0, w, 'stone');
const OUT = '(b / 2 + 50)';
const studs = (id, along, x) => set(id, { countX: 4, stepX: 99, countY: 'round((b - 60) / 99)', stepY: '(b - 60) / round((b - 60) / 99)', dx: x + 49.5, dy: '30 - b / 2 + (b - 60) / round((b - 60) / 99) / 2' }, node(`${id}-nop`, 'frustum', { b0: 44, d0: 44, b1: 28, d1: 28, z0: along, z1: `${along} + 5` }, { material: 'pale' }));
const RAMP = [renewed('hellingbaan', [
  slab('hellingvlak', '-b / 2', 'b', 0), both((s, i) => [slab(`rand-${i + 1}`, s > 0 ? 'b / 2' : '-b / 2 - 100', 100, 92), slab(`randkop-${i + 1}`, s > 0 ? 'b / 2 + 8' : '-b / 2 - 92', 84, 100)]),
  // Ribs across for grip, and a joint every few metres.
  leg('helling', { lean: 'helling' }, set('ribbels', { countX: 'round(sl / 300) - 1', stepX: 'sl / round(sl / 300)', dx: 'sl / round(sl / 300)' }, box('ribbel', [-10, 10], ['60 - b / 2', 'b / 2 - 60'], [-3, 2], 'stone')), set('voegen', { countX: 'max(0, round(sl / 3000) - 1)', stepX: 'sl / max(1, round(sl / 3000))', dx: 'sl / max(1, round(sl / 3000))' }, box('voeg', [66, 78], ['1 - b / 2', 'b / 2 - 1'], [-10, 1], 'dark'))),
  box('knikvoeg', ['lh - 6', 'lh + 6'], ['1 - b / 2', 'b / 2 - 1'], ['h - 10', 'h + 1.5'], 'dark'),
  shown('noppen-aan', 'no', box('noppentegel-1', ['lh + 30', 'lh + 426'], ['30 - b / 2', 'b / 2 - 30'], ['h - 5', 'h + 3'], 'pale'), leg('noppen-plaats', { dx: 'lh', dz: 'h' }, studs('boven', 3, 30))),
  shown('leuningen', 'leuning',
    both((s, i) => leg(`leuning-${i + 1}-plaats`, { dy: `${s} * ${OUT}` },
      rods(`handregel-${i + 1}`, [700, 900].flatMap((z) => [[[-220, 0, z], [1, 0, z]], [[0, 0, z], ['lh', 0, `h + ${z}`]], [['lh - 1', 0, `h + ${z}`], ['lh + lb', 0, `h + ${z}`]]]).concat([[[-220, 0, 690], [-220, 0, 910]], [['lh + lb', 0, 'h + 690'], ['lh + lb', 0, 'h + 910']]]), 42.4, 'chrome', 16),
      set(`balusters-${i + 1}`, { countX: 'nb', stepX: 'sl / (nb - 1)', lean: 'helling' }, leg(`baluster-${i + 1}-stand`, { lean: '-helling' }, foot(i + 1, 1))), set(`balusters-${i + 3}`, { countX: 2, stepX: '(lb - 40) / 2', dx: 'lh + (lb - 40) / 2', dz: 'h' }, foot(i + 1, 2))))),
], { v: { sl: 'sqrt(lh * lh + h * h)', helling: angle('h', 'lh'), nb: 'max(2, round(lh / 1300 + 0.4999) + 1)' }, preview: 'leuning-noppen', parameters: [no('no', 'n_o', 'Noppentegels bovenaan', 'Tactile tiles at the top')],
  types: [type('Hellingbaan, met leuningen en noppentegels', 'Ramp, with handrails and tactile tiles', { leuning: true, no: true }, ['helling', 'rolstoel', 'toegankelijkheid', 'MIVA', 'ramp', 'noppentegel'], 'leuning-noppen')],
  note: `Toets de helling, de breedte en het bordes aan de eisen die voor het gebouw gelden. De fundering en de wapening zijn niet getekend. ${MORE}` })];
/** A post of the railing on its plate, with four bolts and the short arms to the lower rail. */
function foot(i, k) {
  return [post(`baluster-${i}${k}`, [[95, 0], [95, 21.2], [890, 21.2], [890, 0]], 'chrome'), box(`voetplaat-${i}${k}`, [-55, 55], [-36, 36], [96, 108], 'chrome'), rods(`voetbout-${i}${k}`, [-40, 40].flatMap((x) => [-22, 22].map((y) => [[x, y, 107], [x, y, 118]])), 14, 'steel', 6)];
}

export const FAMILIES = tidy([...STAIRS, ...LADDERS, ...ROOFS, ...DORMERS, ...RAMP]);
/** The new sentences of the notes in English. */
export const ENGLISH = {
  'De treden zijn 12 mm in de trapbomen ingelaten.': 'The treads are let 12 mm into the strings.',
  'De toegevoegde uitvoeringen zijn een eigen voorbeeld.': 'The added versions are an example of our own.',
  'De neus ligt op een rubberen oplegstrook.': 'The nib rests on a rubber bearing strip.',
  'De leuning begint boven de voorkant van de eerste trede.': 'The handrail starts above the front of the first tread.',
  'De dragers zitten hoogstens 1000 mm uit elkaar.': 'The brackets are at most 1000 mm apart.',
  'De beugel, de bouten en de toognagels zijn een voorbeeld.': 'The strap, the bolts and the pegs are an example.',
  'De constructeur bepaalt de hout- en verbindingsmaten.': 'The structural engineer determines the sizes of the timber and the joints.',
  'De hoogte, de dikte, de mof en de schroef zijn een voorbeeld.': 'The height, the thickness, the collar and the screw are an example.',
  'De koppelstukken en de schroeven zijn een voorbeeld; een lengte is hoogstens 2500 mm.': 'The coupling pieces and the screws are an example; one length is at most 2500 mm.',
  'De loodproppen, de klangen en de overlap van 100 mm zijn een voorbeeld.': 'The lead wedges, the straps and the lap of 100 mm are an example.',
  'De pannen zijn een algemene golfpan; hun aantal volgt uit de maten.': 'The tiles are a general pantile; their number follows from the sizes.',
  'Het hoofddak zelf is niet getekend; het dakje eindigt waar het het hoofddak raakt.': 'The main roof itself is not drawn; the small roof ends where it meets the main roof.',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-renew-stairs-roofs.mjs')) writeFamilies(FAMILIES);
