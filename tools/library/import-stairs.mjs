// Makes stairs, ramps, ladders and balustrades whose steps, strings and handrails follow from the
// height to climb: straight flights, winders that fan round a newel, landings, spirals, helical
// stairs, escape stairs, ramps, loose treads and railings.
//   node tools/library/import-stairs.mjs
// z = 0 is the floor a stair starts from and x = 0 its first riser. Below, a stair climbs along +x and
// turns to the left, to +y, unless it is mirrored; as a whole it is then turned half round, so that
// it climbs along -x and its treads face the viewer.
import { box, flag, length, many, no, size, slope, tidy, whole, wide, yes } from './climate.mjs';
import { writeFamilies } from './import-library-parts.mjs';
import { node, on, pose } from './climate.mjs';
import { rods } from './machines.mjs';
import { can, range, set, type, ware } from './paints.mjs';
import { bar, facing, post, sideways, upright } from './shapes.mjs';

// --- Words and sizes that many stairs share -------------------------------------------------------
const STAIR = (code, material, ifc = 'IfcStair', lod = 300) => ['24-trappen', 'stairs', code, ifc, material, lod];
const GUARD = (code, material, lod = 350, ifc = 'IfcRailing') => ['34-balustrades', 'stairs', code, ifc, material, lod];
const RULES = [{ name: 'Informatiepunt Leefomgeving, trappen bij nieuwbouw', url: 'https://iplo.nl/regelgeving/regels-voor-activiteiten/technische-bouwactiviteit/nieuwbouw/rijksregels/trappen/', consulted: '2026-12-26', use: 'De hoogte van de leuning en de hoogte per trap zonder tussenbordes' }, { name: 'OpenAEC', consulted: '2026-12-26', use: 'Eigen maten als voorbeeld' }];
const CHECK = 'Toets de op- en aantrede aan het Besluit bouwwerken leefomgeving.';
const MAKER = 'De constructeur bepaalt de maten van de draagconstructie.';
/** Sizes between the parameters and the parts: worked out once, and used by name. */
const lets = (sizes) => Object.entries(sizes).map(([plane, distance]) => ({ id: `maat-${plane}`, kind: 'offset', plane, distance: String(distance) }));
/** A component of our own; `v` holds the sizes in between. */
const own = (kind, id, name, text, parameters, parts, types, { v = {}, sources, turned = true, ...more } = {}) => ware(kind, id, name, text, parameters, turned ? leg('opstelling', { swing: 180 }, parts) : parts, types, { read: false, constraints: lets(v), ...(sources ? { sources } : {}), ...more });

const B = size('b', 'b', 'Breedte', 'Width');
const HIGH = (value = 2800, low = 2200, most = 4000) => wide('H', 'H', 'Te overbruggen hoogte', 'Height to climb', value, low, most);
const MOST = (value = 188, low = 150, most = 220) => wide('om', 'o_m', 'Grootste optrede', 'Greatest rise allowed', value, low, most);
const GOING = (value = 220, low = 180, most = 320) => wide('g', 'g', 'Aantrede', 'Going', value, low, most);
const WORKED = [many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise'), { name: 'a', symbol: 'α', kind: 'number', unit: 'deg', role: 'computed', names: [{ language: 'nl', text: 'Hellingshoek' }, { language: 'en', text: 'Pitch' }] }];
const LEFT = flag('li', 'Linksom', 'Anticlockwise');
/** The angle whose tangent is o / g: a first guess, and one step that leaves less than a millionth of a degree. */
const angle = (o = 'o', g = 'g') => { const t = `((${o}) / (${g}))`; const guess = `(45 * ${t} - ${t} * (${t} - 1) * (14.02 + 3.8 * ${t}))`; return `${guess} + 57.2957795 * ((${o}) * cos${guess} - (${g}) * sin${guess}) / sqrt((${o}) * (${o}) + (${g}) * (${g}))`; };
const climb = (least = 3, most = 200) => [{ parameter: 'n', expression: `min(${most}, max(${least}, round(H / om + 0.4999)))` }, { parameter: 'o', expression: 'H / n' }, { parameter: 'a', expression: angle() }];
/** The way along the pitch for one step, and the fall for each millimetre. */
const PITCH = { p: 'sqrt(o * o + g * g)', q: 'o / g' };
const TURN = { ...PITCH, zy: 'if(li, 1, -1)' };
const when = (test, n = 1) => `if(${test}, ${n}, 0)`;

// --- Parts at their place ---------------------------------------------------------------------------
/** Parts that repeat up the pitch, `times` steps apart; each stays upright at its own step. */
const rising = (id, n, { x = 0, y = 0, z = 0, times = 1 }, ...parts) => [pose(`${id}-lijn`, { countX: n, stepX: `(${times}) * p`, lean: 'a', dx: x, dy: y, dz: z }), pose(`${id}-stand`, { lean: '-a' }, `${id}-lijn`), ...on(`${id}-stand`, ...parts)];
/** A place for the parts of one leg of a stair. */
const leg = (id, values, ...parts) => [pose(id, values), ...on(id, ...parts)];
const shown = (id, test, ...parts) => set(id, { countX: when(test) }, ...parts);
/** The same, for a stair that may be mirrored: y is taken to the other side. */
const Y = (e) => `zy * (${e})`;
const flat = (id, corners, z, t, paint) => upright(id, [corners.map(([x, y]) => [x, Y(y)])], z, t, paint);
const alongX = (id, corners, y, t, paint) => facing(id, [corners], `zy * (${y} + (${t}) / 2) - (${t}) / 2`, t, paint);
const alongY = (id, corners, x, t, paint) => sideways(id, [corners.map(([y, z]) => [Y(y), z])], x, t, paint);
const lines = (id, list, d, paint, sides = 10) => rods(id, list.map((l) => l.map(([x, y, z]) => [x, Y(y), z])), d, paint, sides);

/** A square timber post with a cap, its middle at x and y. */
const newel = (id, x, y, z0, z1, paint, s = 90) => leg(`${id}-plaats`, { dx: x, dy: y },
  box(`${id}-stijl`, [-s / 2, s / 2], [-s / 2, s / 2], [z0, z1], paint),
  node(`${id}-hals`, 'frustum', { b0: s, d0: s, b1: s + 18, d1: s + 18, z0: z1, z1: `${z1} + 10` }, { material: paint }),
  node(`${id}-kop`, 'frustum', { b0: s + 18, d0: s + 18, b1: s * 0.4, d1: s * 0.4, z0: `${z1} + 10`, z1: `${z1} + 34` }, { material: paint }));
/** The section of a timber handrail to hold, 58 x 54, its middle at 0. */
const GRIP = [[-20, -27], [20, -27], [21, -13], [27, -6], [29, 4], [26, 16], [17, 24], [6, 27], [-6, 27], [-17, 24], [-26, 16], [-29, 4], [-27, -6], [-21, -13]];
/** A handrail up the pitch from x1 to x2; z is the height of its middle at x1. */
const pitched = (id, x1, x2, z, y, paint, section = GRIP) => leg(`${id}-helling`, { lean: 'a', dx: x1, dy: y, dz: z }, sideways(id, [section], 0, `((${x2}) - (${x1})) * p / g`, paint));

// --- Timber -----------------------------------------------------------------------------------------
// Strings 40 mm thick; the treads are let 12 mm into them. The nosing `w` sticks out before the riser.
const TS = 40;
const TIMBER = [size('tt', 't_t', 'Dikte trede', 'Tread thickness'), flag('dicht', 'Met stootborden', 'With risers')];
const WEL = wide('w', 'w', 'Wel', 'Nosing', 40, 20, 60);
const RAIL = wide('hl', 'h_l', 'Hoogte leuning', 'Height of the handrail', 900, 800, 1000);
const back = '18';
/** The side of a tread with a rounded nose, its riser at x = 0 and its top at z = 0. */
const nosed = (w, end, t) => [[`-${w} + 0.15 * ${t}`, `-${t}`], [end, `-${t}`], [end, 0], [`-${w} + 0.15 * ${t}`, 0], [`-${w} + 0.03 * ${t}`, `-0.2 * ${t}`], [`-${w}`, `-0.5 * ${t}`], [`-${w} + 0.03 * ${t}`, `-0.8 * ${t}`]];
/** Straight treads and risers in a lane of `wd`, from the first riser at x = 0 on; `last` adds the riser under the floor. */
const treads = (id, n, wd, { x = 0, y = 0, z = 0, last = '1' } = {}) => [
  rising(`${id}-treden`, n, { x, y, z: `${z} + o` }, facing(`${id}-trede`, [nosed('w', `g + ${back}`, 'tt')], `-(${wd}) / 2`, wd, 'oak')),
  rising(`${id}-stootborden`, when('dicht', `${n} + ${last}`), { x, y, z: `${z} + o` }, box(`${id}-stootbord`, [0, back], [`-(${wd}) / 2`, `(${wd}) / 2`], ['-o', '-tt'], 'ply'), facing(`${id}-wellat`, [[[-16, '-tt'], [0, '-tt - 16'], [0, '-tt']]], `-(${wd}) / 2 + 12`, `${wd} - 24`, 'oak')),
];
/** The piece under the last nosing, level with the floor. */
const landingNose = (id, wd, x, y, z) => leg(`${id}-plek`, { dx: x, dy: y, dz: z }, facing(id, [nosed('w', 60, 'tt')], `-(${wd}) / 2`, wd, 'oak'));
/**
 * The side of a string: its upper edge `mu` over the nosings and its lower edge under the treads.
 * `at` are the risers it passes, as a place and the height of the tread there; it is cut off
 * plumb at both ends, stays above `foot` and `stands` on it unless it starts at a corner.
 */
const MU = 45;
const LOW = 25;
const string = (at, { from, to, foot, stands = true }) => {
  const [first, final] = [at[0], at.at(-1)];
  const slope0 = first[2] ?? 'q';
  const slope1 = final[2] ?? 'q';
  const top = [[from, `${first[1]} + ${MU} + ((${from}) - (${first[0]}) + w) * ${slope0}`], ...at.map(([x, z]) => [`${x} - w`, `${z} + ${MU}`]), [to, `${final[1]} + ${MU} + ((${to}) - (${final[0]}) + w) * ${slope1}`]];
  const under = (z) => `max(${foot}, ${z})`;
  const low = [[from, stands ? foot : under(`${first[1]} - o - tt - ${LOW} + ((${from}) - (${first[0]}) - ${back}) * ${slope0}`)], [`${first[0]} + ${back}`, under(`${first[1]} - o - tt - ${LOW}`)], ...at.slice(1).map(([x, z]) => [`${x} + ${back}`, under(`${z} - o - tt - ${LOW}`)]), [to, under(`${final[1]} - o - tt - ${LOW} + ((${to}) - (${final[0]}) - ${back}) * ${slope1}`)]];
  return [...low, ...top.reverse()];
};
/** The same for a straight flight of n risers, whose lower edge meets the foot at an angle. */
const straightString = (n, { from, to, foot }) => { const [end, z] = [`((${n}) - 1) * g`, `(${n}) * o`]; const under = (x) => `((${x}) - ${back}) * q - tt - ${LOW}`; return [[from, foot], [`(tt + ${LOW} + (${foot})) / q + ${back}`, foot], [to, under(to)], [to, `${z} + ${MU} + ((${to}) - ${end} + w) * q`], [from, `o + ${MU} + ((${from}) + w) * q`]]; };

/** Handrail, balusters and posts over a straight timber string at y, for n risers. */
const timberRail = (id, n, y, { z = 0, first = true, final = true, start = '-11', end = `(${n} - 1) * g + 30`, drop = 120, form = 'plain' } = {}) => {
  const nose = (x) => `(${z}) + o + ((${x}) + w) * q`;
  const count = `2 * (${n} - 1) - 1`;
  return [
    first ? newel(`${id}-beginpaal`, start, y, z === 0 ? 0 : `(${z}) - 330`, `${nose(start)} + hl + 40`, 'oak') : [],
    final ? newel(`${id}-eindpaal`, end, y, `(${z}) + ${n} * o - 330`, `(${z}) + ${n} * o + hl + ${drop}`, 'oak') : [],
    pitched(`${id}-leuning`, start, end, `${nose(start)} + hl - 27`, y, 'oak'),
    rising(`${id}-spijlen`, count, { x: '0.75 * g', y, z: nose('0.75 * g'), times: 0.5 }, form === 'turned' ? turnedBar(`${id}-spijl`, MU - 6, 'hl - 50') : box(`${id}-spijl`, [-16, 16], [-16, 16], [MU - 14, 'hl - 48'], 'oak')),
  ];
};
/** A turned baluster between two heights. */
const turnedBar = (id, z0, z1, paint = 'oak') => {
  const l = `(${z1} - ${z0})`;
  const at = (f, r, shift = 0) => [`${z0} + ${f} * ${l}${shift ? ` + ${shift}` : ''}`, r];
  return [post(id, [at(0.16, 0), at(0.16, 15), at(0.18, 20), at(0.2, 12), at(0.22, 12), at(0.24, 18), at(0.32, 21), at(0.42, 17), at(0.6, 11), at(0.76, 10), at(0.78, 17), at(0.8, 10), at(0.82, 18), at(0.84, 18), at(0.84, 0)], paint), box(`${id}-voet`, [-20, 20], [-20, 20], [z0, `${z0} + 0.17 * ${l}`], paint), box(`${id}-kop`, [-20, 20], [-20, 20], [`${z0} + 0.83 * ${l}`, z1], paint)];
};
const HEK = [yes('hv', 'h_v', 'Leuning aan de voorzijde', 'Railing at the front'), no('ha', 'h_a', 'Leuning aan de achterzijde', 'Railing at the back')];
const kinds = [[true, 'dicht', 'closed'], [false, 'open', 'open']];
const straightTimber = own(STAIR('24.11', 'hout-vuren'), 'steektrap-hout', ['Steektrap van hout met leuning', 'Straight timber stair with railing'], ['Rechte houten trap met trapbomen waarin de treden zijn ingelaten, met een trappaal onder en boven, spijlen en een leuning.', 'Straight timber stair with strings into which the treads are let, with a newel at the foot and the head, balusters and a handrail.'],
  [B, ...TIMBER, HIGH(), MOST(), GOING(), WEL, RAIL, ...HEK, ...WORKED],
  [treads('trap', 'n - 1', 'b - 56'), landingNose('welstuk', 'b - 56', '(n - 1) * g', 0, 'H'),
    range(2).map((i) => facing(`trapboom-${i + 1}`, [straightString('n', { from: '-w - 15', to: '(n - 1) * g + 20', foot: 0 })], i ? `b / 2 - ${TS}` : '-b / 2', TS, 'pine')),
    shown('hek-voor', 'hv', timberRail('voor', 'n', 'b / 2 - 20')), shown('hek-achter', 'ha', timberRail('achter', 'n', '20 - b / 2'))],
  kinds.flatMap(([dicht, nl, en]) => [700, 800, 900, 1000, 1100, 1200].map((b) => type(`Steektrap ${nl}, ${b}`, `Straight stair, ${en}, ${b}`, { b, tt: dicht ? 32 : 40, dicht }, [`${b} breed`, `${nl}e trap`, 'steektrap', 'rechte trap', 'houten trap'], `${nl}-${b}`))),
  { v: PITCH, formulas: climb(), sources: RULES, note: CHECK });

// --- Winders ----------------------------------------------------------------------------------------
// The turn has its own place: the inner corner of the treads is its zero, the stair comes in along +x
// at y < 0 and leaves along +y at x > 0. The riser lines lie on both sides of the diagonal, a going
// apart on the walking line in the middle of the lane, and fan out to the inner string over ever
// wider steps. Line 4 is square to the lane again. Line -j is line j mirrored in the diagonal.
const LANE = '(b - 56)';
const FAN = { wl: `${LANE} / 2`, y4: '3.5 * g - 0.785398 * wl',
  ...Object.assign({}, ...[[1, 0.07], [2, 0.27], [3, 0.58]].map(([j, f]) => ({
    [`e${j}`]: `${f} * y4`, [`c${j}`]: `max(0, 45 - 57.2957795 * ${j - 0.5} * g / wl)`,
    [`f${j}`]: `(-wl * sin(c${j}) + max(0, ${j - 0.5} * g - 0.785398 * wl) - e${j}) / (wl * cos(c${j}))`,
    [`s${j}`]: `sqrt(1 + f${j} * f${j})`, [`u${j}`]: `e${j} + f${j} * 2 * wl`,
  }))), e4: 'y4', f4: '0', s4: '1', u4: 'y4' };
const swap = ([x, y]) => [`-(${y})`, `-(${x})`];
/** A riser line moved along the stair: its ends at the inner and at the outer side. */
const lineOf = (j, by) => (j > 0 ? [[0, `e${j} + (${by}) * s${j}`], ['2 * wl', `u${j} + (${by}) * s${j}`]] : lineOf(-j, `-(${by})`).map(swap));
/** The seven treads and eight risers of a turn, the first riser standing on z = 0. */
const fan = (id, { last = false } = {}) => {
  const js = [-4, -3, -2, -1, 1, 2, 3, 4];
  return [
    js.slice(0, -1).map((j, i) => { const [front, rear] = [lineOf(j, '-w'), lineOf(js[i + 1], back)]; const kite = j === -1; return flat(`${id}-verdreven-trede-${i + 1}`, [...front, ...(kite ? [['2 * wl', '-2 * wl']] : []), rear[1], rear[0], ...(kite ? [[0, 0]] : [])], `${i + 1} * o - tt`, 'tt', 'oak'); }),
    shown(`${id}-dicht`, 'dicht', (last ? js : js.slice(0, -1)).map((j, i) => { const [front, rear] = [lineOf(j, 0), lineOf(j, back)]; return flat(`${id}-verdreven-stootbord-${i + 1}`, [...front, rear[1], rear[0]], `${i} * o`, 'o - tt', 'ply'); })),
  ];
};
/** The places where the riser lines of one half of the turn meet a string, as places along that string. */
const half = (side, way) => (way < 0 ? [-4, -3, -2, -1] : [1, 2, 3, 4]).map((j, i) => [`${j < 0 ? '-' : ''}${side === 'in' ? 'e' : 'u'}${Math.abs(j)}`.replace(/^-(.*)$/, '-($1)'), `${way < 0 ? i + 1 : i + 5} * o`]);

/**
 * The strings of a turn and the posts and rails over its inner strings. `start` is the straight part
 * before line -4 and `end` the one after line 4: their number of steps, or null. `foot` is the floor.
 */
const run = (count) => `(y4 + (${count ?? 0}) * g)`;
const straightEnds = (start, end) => [start === null ? [] : [[`-${run(start)}`, `(1 - (${start})) * o`]], end === null ? [] : [[run(end), `(8 + ${end}) * o`]]];
const turnStrings = (id, { start = null, end = null, foot, inner = true, sides = [1, 1] }) => {
  const [before, after] = straightEnds(start, end);
  const [a, c] = [`-${run(start)} - w - 15`, `${run(end)} + 20`];
  // At the corner both outer strings are as high as halfway the corner tread.
  const middle = '4.5 * o';
  return [
    sides[0] && alongX(`${id}-buitenboom-1`, string([...before, ...half('out', -1), ['2 * wl', middle, '0']], { from: a, to: '2 * wl + 28', foot }), '-2 * wl - 28', TS, 'pine'),
    sides[1] && alongY(`${id}-buitenboom-2`, string([['-2 * wl', middle, '0'], ...half('out', 1), ...after], { from: '-2 * wl + 12', to: c, foot, stands: false }), '2 * wl - 12', TS, 'pine'),
    inner && sides[0] && alongX(`${id}-binnenboom-1`, string([...before, ...half('in', -1).slice(0, 3), ['-(max(e1, 32))', '4 * o']], { from: a, to: -30, foot }), -12, TS, 'pine'),
    inner && sides[1] && alongY(`${id}-binnenboom-2`, string([['max(e1, 32)', '5 * o'], ...half('in', 1).slice(1), ...after], { from: 30, to: c, foot, stands: false }), -28, TS, 'pine'),
  ];
};
const mix = (p, q, t) => p.map((v, i) => `(${v}) * ${(1 - t).toFixed(2)} + (${q[i]}) * ${t.toFixed(2)}`);
const AXIS = '+ hl - 25';
/** Posts, rails and balusters over the inner strings of a turn; the corner post stands on `stand`. */
const turnRail = (id, { start = null, end = null, foot, stand = foot, first = true, final = true, sides = [1, 1] }) => {
  const [before, after] = straightEnds(start, end);
  const over = ([x, z]) => [`${x} - w`, `${z} ${AXIS}`];
  const low = [...half('in', -1).slice(0, 3), ['-(max(e1, 32))', '4 * o']];
  const high = [['max(e1, 32)', '5 * o'], ...half('in', 1).slice(1)];
  const [x0, x1] = [`-${run(start)} - 11`, `${run(end)} + 30`];
  const bars = (name, list, along) => range(list.length).map((i) => { const [x, z] = list[i]; const at = `(${x} - w)`; return along ? flat(`${name}-${i + 1}`, [[`${at} - 16`, -8], [`${at} + 16`, -8], [`${at} + 16`, 24], [`${at} - 16`, 24]], `${z} + 12`, 'hl - 37', 'oak') : flat(`${name}-${i + 1}`, [[-24, `${at} - 16`], [8, `${at} - 16`], [8, `${at} + 16`], [-24, `${at} + 16`]], `${z} + 12`, 'hl - 37', 'oak'); });
  return [
    newel(`${id}-spil`, -8, Y(8), stand, '5 * o + hl + 90', 'oak'),
    sides[0] && [
      first && newel(`${id}-beginpaal`, x0, Y(8), foot, `(1 - (${start ?? 0})) * o + hl + 90`, 'oak'),
      bar(`${id}-leuning-1`, [[x0, `(1 - (${start ?? 0})) * o ${AXIS} + (w - 11) * q`], ...(start === null ? [] : [over(low[0])]), ...low.slice(1).map(over), [-20, `4 * o ${AXIS} + (max(e1, 32) + w - 20) * q`]], 50, 'oak', { r: 60, dy: Y(8) }),
      bars(`${id}-spijl`, [mix(low[0], low[1], 0.3), mix(low[0], low[1], 0.8), mix(low[1], low[2], 0.35), mix(low[1], low[2], 0.9)], true),
      start !== null && rising(`${id}-onder-spijlen`, `max(0, 2 * (${start}) - 1)`, { x: `${before[0][0]} + 0.75 * g`, y: Y(8), z: `${before[0][1]} + (0.75 * g + w) * q`, times: 0.5 }, box(`${id}-onderspijl`, [-16, 16], [-16, 16], [30, 'hl - 30'], 'oak')),
    ],
    sides[1] && [
      final && newel(`${id}-eindpaal`, -8, Y(x1), `(8 + (${end ?? 0})) * o - 330`, `(8 + (${end ?? 0})) * o + hl + 120`, 'oak'),
      bar(`${id}-leuning-2`, [...high.map(over), [x1, `(8 + (${end ?? 0})) * o ${AXIS} + (30 + w) * q`]].map(([y, z]) => [Y(y), z]), 50, 'oak', { r: 60, out: true, dx: -8 }),
      bars(`${id}-bovenspijl`, [mix(high[1], high[2], 0.35), mix(high[1], high[2], 0.95), mix(high[2], high[3], 0.45), mix(high[2], high[3], 0.95)], false),
      end !== null && leg(`${id}-boven`, { dx: -8, dy: Y('y4'), swing: '90 * zy' }, rising(`${id}-boven-spijlen`, `max(0, 2 * (${end}) - 1)`, { x: '0.4 * g', z: '8 * o + (0.4 * g + w) * q', times: 0.5 }, box(`${id}-rechtespijl`, [-16, 16], [-16, 16], [30, 'hl - 30'], 'oak'))),
    ],
  ];
};
/** Straight treads that lie before or after a turn. */
const beforeTurn = (id, m) => treads(id, m, LANE, { x: `-${run(m)}`, y: Y('-wl'), z: `-(${m}) * o`, last: '0' });
const afterTurn = (id, m, { last = '1' } = {}) => leg(`${id}-been`, { dx: 'wl', dy: Y('y4'), dz: '7 * o', swing: '90 * zy' }, treads(id, m, LANE, { last }));
const topNose = (id, m) => leg(`${id}-been`, { dx: 'wl', dy: Y(run(m)), dz: `(8 + (${m ?? 0})) * o`, swing: '90 * zy' }, facing(id, [nosed('w', 60, 'tt')], `-${LANE} / 2`, LANE, 'oak'));

const winders = (id, name, text, words, { least, parts, extra = [], widths = [800, 900, 1000, 1100], v = {}, square = FAN, note = '' }) => own(STAIR('24.12', 'hout-vuren'), id, name, text,
  [B, ...TIMBER, LEFT, HIGH(2800, 2400), MOST(), GOING(), WEL, RAIL, ...extra, yes('hek', 'h_k', 'Leuning langs de binnenboom', 'Railing over the inner string'), ...WORKED], parts,
  kinds.flatMap(([dicht, nl, en]) => widths.flatMap((b) => [true, false].map((li) => type(`${name[0]} ${b}, ${nl}, ${li ? 'linksom' : 'rechtsom'}`, `${name[1]} ${b}, ${en}, ${li ? 'anticlockwise' : 'clockwise'}`, { b, tt: dicht ? 32 : 40, dicht, li }, [`${b} breed`, `${nl}e trap`, ...words], `${nl}-${b}-${li ? 'links' : 'rechts'}`)))),
  { v: { ...TURN, ...square, ...v }, formulas: climb(least), sources: RULES, preview: 'dicht-900-rechts', note: `De treden zijn verdreven: op de klimlijn in het midden zijn ze even diep, bij de spil lopen ze geleidelijk smal toe. ${CHECK}${note && ` ${note}`}` });
const TIMBER_TURNS = [
  winders('onderkwarttrap-hout', ['Onderkwarttrap van hout', 'Timber stair with a lower quarter turn'], ['Houten trap met een kwartdraai onderin: de treden waaieren om de spil en gaan over in een rechte arm.', 'Timber stair with a quarter turn at the foot: the treads fan round the newel and go on in a straight flight.'], ['onderkwart', 'kwartslag onder', 'kwartdraai', 'verdreven trap'], { least: 10,
    parts: [fan('kwart'), afterTurn('arm', 'n - 8'), topNose('welstuk', 'n - 8'), turnStrings('trap', { end: 'n - 8', foot: 0 }), shown('hek-groep', 'hek', turnRail('hek', { end: 'n - 8', foot: 0 }))] }),
  winders('bovenkwarttrap-hout', ['Bovenkwarttrap van hout', 'Timber stair with an upper quarter turn'], ['Houten trap met een kwartdraai bovenin: na een rechte arm waaieren de treden om de spil naar de verdieping.', 'Timber stair with a quarter turn at the head: after a straight flight the treads fan round the newel to the floor above.'], ['bovenkwart', 'kwartslag boven', 'kwartdraai', 'verdreven trap'], { least: 10,
    parts: leg('trap-plaats', { dz: '(n - 8) * o' }, fan('kwart', { last: true }), beforeTurn('arm', '(n - 8)'), topNose('welstuk', null), turnStrings('trap', { start: '(n - 8)', foot: '-(n - 8) * o' }), shown('hek-groep', 'hek', turnRail('hek', { start: '(n - 8)', foot: '-(n - 8) * o', stand: '2 * o - 150' }))) }),
  winders('kwarttrap-hout', ['Kwarttrap van hout met twee armen', 'Timber quarter-turn stair with two flights'], ['Houten trap met een rechte arm, een kwartdraai met verdreven treden en weer een rechte arm.', 'Timber stair with a straight flight, a quarter turn of winders and another straight flight.'], ['middenkwart', 'steektrap met kwart', 'kwartslag midden', 'verdreven trap'], { least: 11,
    extra: [whole('mo', 'm_o', 'Rechte treden onder de draai', 'Straight treads below the turn', 3, 1, 8)], v: { m1: 'min(mo, n - 9)', m2: 'n - 8 - m1' },
    parts: leg('trap-plaats', { dz: 'm1 * o' }, fan('kwart'), beforeTurn('arm-onder', 'm1'), afterTurn('arm-boven', 'm2'), topNose('welstuk', 'm2'), turnStrings('trap', { start: 'm1', end: 'm2', foot: '-m1 * o' }), shown('hek-groep', 'hek', turnRail('hek', { start: 'm1', end: 'm2', foot: '-m1 * o' }))) }),
  winders('tweekwarttrap-hout', ['Tweekwarttrap van hout', 'Timber stair with two quarter turns'], ['Houten trap met een kwartdraai onderin en een kwartdraai bovenin, met een korte rechte arm ertussen.', 'Timber stair with a quarter turn at the foot and one at the head, with a short straight flight between them.'], ['dubbelkwart', 'tweekwart', 'twee kwartslagen', 'verdreven trap'], { least: 16, v: { m: 'n - 15', far: '2 * y4 + m * g' },
    parts: [fan('onderkwart'), afterTurn('arm', 'm', { last: '0' }),
      turnStrings('onder', { foot: 0, inner: true, sides: [1, 0] }),
      // The strings of the straight side run from the lower to the upper corner.
      [['buiten', '2 * wl - 12', [['-2 * wl', '4.5 * o', '0'], ...half('out', 1)], '-2 * wl + 12', 'far + 2 * wl + 28', half('out', -1), ['far + 2 * wl', '(n - 8 + 4.5) * o', '0']], ['binnen', -28, [['max(e1, 32)', '5 * o'], ...half('in', 1).slice(1)], 30, 'far - 30', half('in', -1).slice(0, 3), ['far - max(e1, 32)', '(n - 8 + 4) * o']]].map(([name, x, low, from, to, high, end]) => alongY(`${name}boom-midden`, string([...low, ...high.map(([y, z]) => [`far + ${y}`, `(n - 8) * o + ${z}`]), end], { from, to, foot: 0, stands: false }), x, TS, 'pine')),
      leg('bovenkwart-plaats', { dy: Y('far'), dz: '(n - 8) * o', swing: '90 * zy' }, fan('bovenkwart', { last: true }), topNose('welstuk', null), turnStrings('boven', { foot: '-(n - 8) * o', sides: [0, 1] })),
      shown('hek-groep', 'hek', turnRail('onderhek', { foot: 0, sides: [1, 0] })),
      shown('bovenhek-groep', 'hek', leg('bovenhek-plaats', { dy: Y('far'), dz: '(n - 8) * o', swing: '90 * zy' }, turnRail('bovenhek', { foot: '-(n - 8) * o', stand: '2 * o - 150', sides: [0, 1] }))),
      shown('middenhek-groep', 'hek', bar('middenleuning', [['max(e1, 32)', '5 * o'], ...half('in', 1).slice(1), ...half('in', -1).slice(0, 3).map(([y, z]) => [`far + ${y}`, `(n - 8) * o + ${z}`]), ['far - max(e1, 32)', '(n - 4) * o']].map(([y, z]) => [Y(`${y} - w`), `${z} ${AXIS}`]).concat([[Y('far - 20'), `(n - 4) * o ${AXIS} + (max(e1, 32) + w - 20) * q`]]), 50, 'oak', { r: 60, out: true, dx: -8 }),
        [[['e2', '6 * o'], ['e3', '7 * o'], 0.35], [['e2', '6 * o'], ['e3', '7 * o'], 0.95], [['e3', '7 * o'], ['y4', '8 * o'], 0.45], [['e3', '7 * o'], ['y4', '8 * o'], 0.95], [['far - y4', '(n - 7) * o'], ['far - e3', '(n - 6) * o'], 0.4], [['far - y4', '(n - 7) * o'], ['far - e3', '(n - 6) * o'], 0.9], [['far - e3', '(n - 6) * o'], ['far - e2', '(n - 5) * o'], 0.45], [['far - e3', '(n - 6) * o'], ['far - e2', '(n - 5) * o'], 0.97]].map(([p, r, t], i) => { const [y, z] = mix(p, r, t); const at = `(${y} - w)`; return flat(`middenspijl-${i + 1}`, [[-24, `${at} - 16`], [8, `${at} - 16`], [8, `${at} + 16`], [-24, `${at} + 16`]], `${z} + 12`, 'hl - 37', 'oak'); }),
        leg('middenrecht', { dx: -8, dy: Y('y4'), swing: '90 * zy' }, rising('middenspijlen', '2 * m', { x: '0.4 * g', z: '8 * o + (0.4 * g + w) * q', times: 0.5 }, box('rechtespijl', [-16, 16], [-16, 16], [30, 'hl - 30'], 'oak'))))] }),
];

// A half turn round one post. Its middle is the zero: the stair comes in along +x at y < 0 and goes
// back along -x at y > 0. Places on the inner and the outer side are ways along that side from the
// middle of the turn, `v` along the post and `u` along the walls; line 5 is square to the lane again.
const HW = 30;
const XS = 40;
const wayIn = (v, side) => [`${XS} - max(0, ${v} - ${HW})`, `${side} * min(${v}, ${HW})`];
const wayOut = (u, side) => [`ro - max(0, ${u} - ro)`, `${side} * min(${u}, ro)`];
/** The corner if it lies between two places, and otherwise the middle between them. */
const between = (a, c, corner) => `if((${corner} - (${a})) * (${c} - ${corner}) > 1, ${corner}, (${a} + ${c}) / 2)`;
const ROUND = { wl: `${LANE} / 2`, rr: `wl + ${HW}`, ro: `2 * wl + ${HW}`, gt: `max(g, (1.570796 * rr + 260) / 4.5)`, v5: `${HW + XS} + 4.5 * gt - 1.570796 * rr`, u5: `2 * ro + 4.5 * gt - 1.570796 * rr`, iv5: '1', iu5: '1',
  ...Object.assign({}, ...[[1, 0.08], [2, 0.24], [3, 0.42], [4, 0.67]].map(([j, f]) => ({
    [`v${j}`]: `${f} * v5`, [`d${j}`]: `min(90, 57.2957795 * ${j - 0.5} * gt / rr)`,
    [`x${j}`]: wayIn(`v${j}`, 1)[0], [`y${j}`]: `min(v${j}, ${HW})`,
    [`dx${j}`]: `rr * cos(d${j}) - max(0, ${j - 0.5} * gt - 1.570796 * rr) - x${j}`, [`dy${j}`]: `rr * sin(d${j}) - y${j}`,
    [`tt${j}`]: `min(if(dx${j} > 0.01, (ro - x${j}) / max(0.01, dx${j}), 1000000), (ro - y${j}) / dy${j})`,
    [`u${j}`]: `y${j} + ro - x${j} + tt${j} * (dy${j} - dx${j})`, [`dl${j}`]: `sqrt(dx${j} * dx${j} + dy${j} * dy${j})`,
    [`iv${j}`]: `dl${j} / d${j === 1 ? 'x' : 'y'}${j}`, [`iu${j}`]: `dl${j} / max(dx${j}, dy${j})`,
  }))),
  zc: '(6 + if(u2 > ro, (ro - u1) / (u2 - u1), 1 + (ro - u2) / (u3 - u2))) * o' };
const halfFan = (id) => {
  const js = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
  const at = (k, j, by) => `(${k}${Math.abs(j)} ${j > 0 ? '+' : '-'} (${by}) * i${k}${Math.abs(j)})`;
  /** Between two lines at the same side of the middle; both ways run from the lower to the higher number. */
  const piece = (side, [v0, u0], [v1, u1]) => [wayIn(v0, side), wayOut(u0, side), wayOut(between(u0, u1, 'ro'), side), wayOut(u1, side), wayIn(v1, side), wayIn(between(v0, v1, HW), side)];
  const line = (j, by) => [at('v', j, by), at('u', j, by)];
  const tread = (i) => {
    const [j, k] = [js[i], js[i + 1]];
    if (j === -1) { const [f, r] = [line(-1, '-w'), line(1, back)]; return [wayOut(f[1], -1), wayOut(r[1], 1), wayIn(r[0], 1), wayIn(between(0, r[0], HW), 1), wayIn(between(0, f[0], HW), -1), wayIn(f[0], -1)]; }
    return j < 0 ? piece(-1, line(k, back), line(j, '-w')) : piece(1, line(j, '-w'), line(k, back));
  };
  const board = (j) => { const side = Math.sign(j); const [f, r] = [line(j, 0), line(j, back)]; return [wayIn(f[0], side), wayOut(f[1], side), wayOut(r[1], side), wayIn(r[0], side)]; };
  return [range(9).map((i) => flat(`${id}-verdreven-trede-${i + 1}`, tread(i), `${i + 1} * o - tt`, 'tt', 'oak')), shown(`${id}-dicht`, 'dicht', js.slice(0, -1).map((j, i) => flat(`${id}-verdreven-stootbord-${i + 1}`, board(j), `${i} * o`, 'o - tt', 'ply')))];
};
const halfTurn = winders('halfslagtrap-hout', ['Halfslagtrap van hout', 'Timber half-turn stair with winders'], ['Houten trap die om één spil een halve slag draait, met verdreven treden tussen twee evenwijdige armen.', 'Timber stair that makes a half turn round one newel, with winders between two parallel flights.'], ['halve draai', 'halve slag', 'draaitrap', 'verdreven trap'], { least: 12, widths: [700, 800, 900, 1000],
  extra: [whole('mo', 'm_o', 'Rechte treden onder de draai', 'Straight treads below the turn', 3, 1, 8)],
  square: {}, v: { ...ROUND, m1: 'min(mo, n - 11)', m2: 'n - 10 - m1', x0: `-(v5 - ${HW + XS}) - m1 * g`, l2: `v5 - ${HW + XS} + m2 * g` },
  parts: (() => {
    const inner = (j) => `(v${j} - ${HW + XS})`;
    const beyond = (j) => `(u${j} - ro)`;
    const steep = 'o / (v3 - v2)';
    const nearIn = [['max(u2 - ro, 2)', 'if(u2 > ro + 2, 7 * o, zc)']];
    // The upper leg runs along -x: the way along it is turned round.
    const upper = (corners) => corners.map(([d, z]) => [`-(${d})`, z]);
    const lower = [['x0', '(1 - m1) * o'], [`-${inner(5)}`, 'o'], [`-${inner(4)}`, '2 * o'], [`-${inner(3)}`, '3 * o', steep]];
    const higher = [[inner(3), '8 * o', steep], [inner(4), '9 * o'], [inner(5), '10 * o'], ['l2', '(10 + m2) * o']];
    const foot = '-m1 * o';
    const walls = [
      alongX('buitenboom-1', string([['x0', '(1 - m1) * o'], ...[5, 4, 3].map((j) => [`ro - ${beyond(j)}`, `${6 - j} * o`]), ...nearIn.map(([d, z]) => [`ro - ${d}`, `11 * o - ${z}`]), ['ro + w', '11 * o - zc', '0']], { from: 'x0 - w - 15', to: 'ro + w + 28', foot }).map(([x, z]) => [`min(ro + 28, ${x})`, z]), '-ro - 28', TS, 'pine'),
      alongY('buitenboom-2', string([['-ro', '11 * o - zc', '0'], ['-min(u2, ro - 2)', '11 * o - if(u2 < ro - 2, 7 * o, zc)'], ['-u1', '5 * o'], ['u1', '6 * o'], ['min(u2, ro - 2)', 'if(u2 < ro - 2, 7 * o, zc)'], ['ro', 'zc', '0']], { from: '-ro + 12', to: 'ro + 28', foot, stands: false }), 'ro - 12', TS, 'pine'),
      alongX('buitenboom-3', string([[0, 'zc', '0'], ...nearIn, ...[3, 4, 5].map((j) => [beyond(j), `${5 + j} * o`]), ['ro + l2', '(10 + m2) * o']], { from: 12, to: 'ro + l2 + 20', foot, stands: false }).map(([d, z]) => [`ro - (${d})`, z]), 'ro - 12', TS, 'pine'),
      alongX('binnenboom-1', string(lower, { from: 'x0 - w - 15', to: -30, foot }), -HW - 12, TS, 'pine'),
      alongX('binnenboom-2', upper(string(higher, { from: 30, to: 'l2 + 20', foot, stands: false })), HW - 28, TS, 'pine'),
    ];
    const over = ([x, z]) => [`${x} - w`, `${z} ${AXIS}`];
    const railing = [
      newel('spil', 0, 0, foot, '7 * o + hl + 60', 'oak', 100),
      newel('beginpaal', 'x0 - 11', Y(-22), foot, '(1 - m1) * o + hl + 90', 'oak'), newel('eindpaal', '-l2 - 30', Y(22), '(10 + m2) * o - 330', '(10 + m2) * o + hl + 120', 'oak'),
      bar('leuning-1', [['x0 - 11', `(1 - m1) * o ${AXIS} + (w - 11) * q`], ...lower.slice(1).map(over), [25, `3 * o ${AXIS} + (${inner(3)} + 25 + w) * ${steep}`]], 50, 'oak', { r: 60, dy: Y(-22) }),
      bar('leuning-2', upper([[-25, `8 * o ${AXIS} - (${inner(3)} + 25 - w) * ${steep}`], ...higher.slice(0, 3).map(over), ['l2 + 30', `(10 + m2) * o ${AXIS} + (30 + w) * q`]]), 50, 'oak', { r: 60, dy: Y(22) }),
      ...[[lower[1], lower[2], 0.35], [lower[1], lower[2], 0.95], [lower[2], lower[3], 0.55], [higher[0], higher[1], 0.35], [higher[0], higher[1], 0.95], [higher[1], higher[2], 0.55]].map(([p, r, t], i) => { const [x, z] = mix(p.slice(0, 2), r.slice(0, 2), t); const at = i < 3 ? `(${x} - w)` : `(w - (${x}))`; const y = i < 3 ? -22 : 22; return flat(`spijl-${i + 1}`, [[`${at} - 16`, y - 16], [`${at} + 16`, y - 16], [`${at} + 16`, y + 16], [`${at} - 16`, y + 16]], `${z} + 12`, 'hl - 37', 'oak'); }),
      rising('onderspijlen', '2 * m1 - 1', { x: 'x0 + 0.75 * g', y: Y(-22), z: '(1 - m1) * o + (0.75 * g + w) * q', times: 0.5 }, box('onderspijl', [-16, 16], [-16, 16], [30, 'hl - 30'], 'oak')),
      leg('boven', { dx: `-${inner(5)}`, dy: Y(22), swing: 180 }, rising('bovenspijlen', '2 * m2 - 1', { x: '0.4 * g', z: '10 * o + (0.4 * g + w) * q', times: 0.5 }, box('bovenspijl', [-16, 16], [-16, 16], [30, 'hl - 30'], 'oak'))),
    ];
    return leg('trap-plaats', { dz: 'm1 * o' }, halfFan('draai'), walls, shown('hek-groep', 'hek', railing),
      treads('onderarm', 'm1', LANE, { x: 'x0', y: Y('-rr'), z: '-m1 * o', last: '0' }),
      leg('bovenarm-plaats', { dx: `-${inner(5)}`, dy: Y('rr'), dz: '9 * o', swing: 180 }, treads('bovenarm', 'm2', LANE)),
      leg('welstuk-been', { dx: '-l2', dy: Y('rr'), dz: '(10 + m2) * o', swing: 180 }, facing('welstuk', [nosed('w', 60, 'tt')], `-${LANE} / 2`, LANE, 'oak')));
  })() });

// --- Stairs with a landing ---------------------------------------------------------------------------
// The lower flight has `na` risers, the last one at x = xa, the edge of the landing, whose top is at
// z = hb. A quarter landing sends the upper flight of `nc` risers off along +y, a half landing back
// along -x beside the lower one, with a well of `s` between them.
const LAND = [whole('nb', 'n_b', 'Optreden tot het bordes', 'Risers up to the landing', 8, 3, 20)];
const WELL = wide('s', 's', 'Schalmgat', 'Stairwell', 100, 60, 1000);
const LANDED = { ...TURN, na: 'max(3, min(n - 3, nb))', nc: 'n - na', xa: '(na - 1) * g', hb: 'na * o' };
const quarterLeg = (id, edge, ...parts) => leg(id, { dx: `${edge} + b / 2`, dy: Y('b / 2'), dz: 'hb', swing: '90 * zy' }, ...parts);
const halfLeg = (id, edge, ...parts) => leg(id, { dx: edge, dy: Y('b + s'), dz: 'hb', swing: 180 }, ...parts);
const BUILT = (id, name, text, code, material, parameters, parts, types, more = {}) => own(STAIR(code, material), id, name, text, [B, ...parameters, ...WORKED], parts, types, { formulas: climb(7), sources: RULES, note: CHECK, ...more, v: { ...LANDED, ...more.v } });
const hands = (list) => list.flatMap((r) => [true, false].map((li) => [r, li, li ? 'linksom' : 'rechtsom', li ? 'anticlockwise' : 'clockwise']));

/** The side of a string that starts against a landing, cut off plumb at both ends. */
const hungString = (n, to) => { const under = (x) => `((${x}) - ${back}) * q - tt - ${LOW}`; const over = (x) => `o + ${MU} + ((${x}) + w) * q`; return [[0, under(0)], [to, under(to)], [to, over(to)], [0, over(0)]]; };
/** Both strings of a timber flight and what lies between them. */
const timberFlight = (id, n, { hung = false } = {}) => [
  treads(id, `${n} - 1`, 'b - 56', { last: '1' }), landingNose(`${id}-welstuk`, 'b - 56', `(${n} - 1) * g`, 0, `${n} * o`),
  range(2).map((i) => facing(`${id}-boom-${i + 1}`, [hung ? hungString(n, `(${n} - 1) * g + 20`) : straightString(n, { from: '-w - 15', to: `(${n} - 1) * g + ${n === 'na' ? 0 : 20}`, foot: 0 })], i ? `b / 2 - ${TS}` : '-b / 2', TS, 'pine')),
];
/** A landing of boards on beams, with a post under each outer corner; [x, y] are its edges. */
const timberDeck = (id, [x0, x1], [y0, y1], posts) => {
  const [lx, count] = [`(${x1} - (${x0}))`, `round((${x1} - (${x0})) / 140)`];
  return leg(`${id}-plaats`, { dz: 'hb' },
    set(`${id}-delen`, { countX: count, stepX: `${lx} / ${count}`, dx: x0 }, flat(`${id}-deel`, [[1, y0], [`${lx} / ${count} - 1`, y0], [`${lx} / ${count} - 1`, y1], [1, y1]], '-tt', 'tt', 'oak')),
    [[x0, `${x0} + 45`], [`${x1} - 45`, x1]].map(([p, r], i) => flat(`${id}-kopbalk-${i + 1}`, [[p, y0], [r, y0], [r, y1], [p, y1]], '-tt - 220', 220, 'pine')),
    [[y0, `${y0} + 45`], [`(${y0} + ${y1}) / 2 - 22`, `(${y0} + ${y1}) / 2 + 22`], [`${y1} - 45`, y1]].map(([p, r], i) => flat(`${id}-langsbalk-${i + 1}`, [[`${x0} + 45`, p], [`${x1} - 45`, p], [`${x1} - 45`, r], [`${x0} + 45`, r]], '-tt - 220', 220, 'pine')),
    shown(`${id}-palen`, 'kol', posts.map(([x, y], i) => leg(`${id}-paal-plek-${i + 1}`, { dx: x, dy: Y(y) }, box(`${id}-paal-${i + 1}`, [-45, 45], [-45, 45], ['-hb', '-tt - 220'], 'pine')))));
};
const COLUMNS = yes('kol', 'k_o', 'Palen onder het bordes', 'Posts under the landing');
const TIMBER_LANDED = [...TIMBER, LEFT, HIGH(2800, 2400), MOST(), GOING(), ...LAND, WEL, RAIL, COLUMNS];
const landingTypes = (nl, en, words, list) => hands(list).map(([[b, dicht, tt], li, nh, eh]) => type(`${nl} ${b}, ${dicht ? 'dicht' : 'open'}, ${nh}`, `${en} ${b}, ${dicht ? 'closed' : 'open'}, ${eh}`, { b, dicht, tt, li }, [`${b} breed`, ...words], `${dicht ? 'dicht' : 'open'}-${b}-${li ? 'links' : 'rechts'}`));
const LANDINGS = [
  BUILT('bordestrap-hout-kwart', ['Bordestrap van hout, kwartslag', 'Timber stair with quarter landing'], ['Houten trap met twee armen haaks op elkaar en een vierkant bordes ertussen.', 'Timber stair with two flights at right angles and a square landing between them.'], '24.12', 'hout-vuren', TIMBER_LANDED,
    [timberFlight('onderarm', 'na'), quarterLeg('bovenarm-plaats', 'xa', timberFlight('bovenarm', 'nc', { hung: true })),
      timberDeck('bordes', ['xa', 'xa + b'], ['-b / 2', 'b / 2'], [['xa + b - 45', '45 - b / 2'], ['xa + b - 45', 'b / 2 - 45'], ['xa + 45', '45 - b / 2']]),
      newel('hoekpaal', 'xa + 22', Y('b / 2 - 16'), 'hb - 330', 'hb + o + hl + 60', 'oak'),
      timberRail('onder', 'na', Y('b / 2 - 20'), { final: false, end: 'xa + 10' }), quarterLeg('bovenhek-plaats', 'xa', timberRail('boven', 'nc', Y('b / 2 - 20'), { first: false, start: '-16' }))],
    landingTypes('Bordestrap, kwartslag,', 'Quarter-landing stair', ['bordestrap', 'kwartbordes', 'hoekbordes', 'houten trap'], [[800, true, 32], [900, true, 32], [1000, true, 32], [1100, true, 32], [1200, true, 32], [800, false, 40], [900, false, 40], [1000, false, 40], [1200, false, 40]]), { preview: 'dicht-900-rechts' }),
  BUILT('bordestrap-hout-half', ['Bordestrap van hout, halve slag', 'Timber stair with half landing'], ['Houten trap met twee armen naast elkaar en een bordes over de volle breedte.', 'Timber stair with two flights side by side and a landing over the full width.'], '24.12', 'hout-vuren', [...TIMBER_LANDED, WELL, wide('db', 'd_b', 'Diepte bordes', 'Depth of the landing', 900, 700, 2000)],
    [timberFlight('onderarm', 'na'), halfLeg('bovenarm-plaats', 'xa', timberFlight('bovenarm', 'nc', { hung: true })),
      timberDeck('bordes', ['xa', 'xa + db'], ['-b / 2', '1.5 * b + s'], [['xa + db - 45', '45 - b / 2'], ['xa + db - 45', '1.5 * b + s - 45']]),
      timberRail('onder', 'na', Y('b / 2 - 20'), { drop: 200 }), halfLeg('bovenhek-plaats', 'xa', timberRail('boven', 'nc', Y('b / 2 - 20'), { z: '0 * o' })),
      flat('bordesregel', [['xa + 12', 'b / 2 + 20'], ['xa + 38', 'b / 2 + 20'], ['xa + 38', 'b / 2 + s - 20'], ['xa + 12', 'b / 2 + s - 20']], 'hb + hl', 60, 'oak')],
    landingTypes('Bordestrap, halve slag,', 'Half-landing stair', ['bordestrap', 'halfbordes', 'tussenbordes', 'houten trap'], [[800, true, 32], [900, true, 32], [1000, true, 32], [1100, true, 32], [1200, true, 32], [800, false, 40], [900, false, 40], [1000, false, 40], [1200, false, 40]]), { preview: 'dicht-900-rechts' }),
];

// --- Concrete ----------------------------------------------------------------------------------------
// The flight carries its top tread as well, so that its underside and that of the next flight meet
// the landing in one line. `ts` is the thickness of the slab, square to its slope.
const SLAB = size('ts', 't_s', 'Dikte trapplaat', 'Thickness of the waist');
const SINK = { zak: 'ts * p / g' };
const concreteFlight = (id, n, { nib = ['1', 'zak / 2'], paint = 'stone', w = 'b' } = {}) => [node(`${id}-doorsnede`, 'flight', { count: n, riser: 'o', going: 'g', t: 'ts', nibDepth: nib[0], nibHeight: nib[1] }), node(id, 'piece', { x0: `-(${w}) / 2`, length: w, swing: -90 }, { profile: `${id}-doorsnede`, material: paint })];
/** What the lower end of an upper flight has under the level of its landing, with a nib of its own. */
const concreteFoot = (id, nib, paint = 'stone') => facing(id, [nib ? [[0, '-zak'], ['zak / q', 0], [`-(${nib[0]})`, 0], [`-(${nib[0]})`, `-(${nib[1]})`], [0, `-(${nib[1]})`]] : [[0, '-zak'], ['zak / q', 0], [0, 0]]], '-b / 2', 'b', paint);
/** Handrail on posts up a flight; the posts stand in the middle of a tread. */
const steelRail = (id, n, y, { from = '-0.4 * g', to = `(${n} - 0.6) * g`, base = 0, paint = 'steel', post: d = 42, plate = true, fill = 'regels', w = 0, every = 1000, rails = 2 } = {}) => {
  const step = `max(1, round(${every} / g))`;
  const line = (x, up) => [x, y, `o + ((${x}) + ${w}) * q + ${up}`];
  const count = `(round((${n} - 2) / ${step} - 0.4999) + 1)`;
  return [
    rising(`${id}-stijlen`, count, { x: '0.5 * g', y, z: 'o', times: step }, rods(`${id}-stijl`, [[[0, 0, base], [0, 0, `0.5 * o + hl - 21 + ${w} * q`]]], d, paint, 12), plate ? rods(`${id}-voetplaat`, [[[0, 0, base], [0, 0, `${base} + 8`]]], 2 * d + 10, paint, 14) : []),
    rods(`${id}-leuning`, [[line(from, 'hl - 21'), line(to, 'hl - 21')]], 42.4, paint, 14),
    fill === 'regels' ? rods(`${id}-knieregel`, range(rails).map((i) => [line('0.5 * g', `(hl - 21) * ${((i + 1) / (rails + 1)).toFixed(3)}`), line(`0.5 * g + (${count} - 1) * ${step} * g`, `(hl - 21) * ${((i + 1) / (rails + 1)).toFixed(3)}`)]), 16, paint, 8)
      : fill === 'spijlen' ? [rods(`${id}-onderregel`, [[line('0.25 * g', '90'), line(`(${n} - 1.25) * g`, '90')]], 20, paint, 8), rising(`${id}-spijlen`, `2 * ${n} - 2`, { x: '0.25 * g', y, z: `1.25 * o + ${w} * q`, times: 0.5 }, rods(`${id}-spijl`, [[[0, 0, 90], [0, 0, 'hl - 21']]], 12, paint, 6))] : [],
  ];
};
/** A level railing between two points on a floor at z, with posts evenly along it. */
const levelRail = (id, [x0, y0], swing, l, z, { paint = 'steel', post: d = 42, fill = 'regels', base = 0, rails = 2, every = 1000, plate = true } = {}) => {
  const bays = `max(1, round((${l}) / ${every}))`;
  return leg(`${id}-plek`, { dx: x0, dy: y0, dz: z, swing },
    set(`${id}-stijlen`, { countX: `${bays} + 1`, stepX: `(${l}) / ${bays}` }, rods(`${id}-stijl`, [[[0, 0, base], [0, 0, 'hl - 21']]], d, paint, 12), plate ? rods(`${id}-voetplaat`, [[[0, 0, base], [0, 0, `${base} + 8`]]], 2 * d + 10, paint, 14) : []),
    rods(`${id}-leuning`, [[[0, 0, 'hl - 21'], [l, 0, 'hl - 21']]], 42.4, paint, 14),
    fill === 'regels' ? rods(`${id}-knieregel`, range(rails).map((i) => { const at = `(hl - 21) * ${((i + 1) / (rails + 1)).toFixed(3)}`; return [[0, 0, at], [l, 0, at]]; }), 16, paint, 8)
      : fill === 'spijlen' ? [rods(`${id}-onderregel`, [[[0, 0, 90], [l, 0, 90]]], 20, paint, 8), set(`${id}-spijlen`, { countX: `max(1, round((${l}) / 110)) - 1`, stepX: `(${l}) / max(1, round((${l}) / 110))`, dx: `(${l}) / max(1, round((${l}) / 110))` }, rods(`${id}-spijl`, [[[0, 0, 90], [0, 0, 'hl - 21']]], 12, paint, 6))] : []);
};
const PREFAB = flag('pre', 'Prefab met oplegnokken', 'Precast with bearing nibs');
const NIB = [150, 'hd / 2'];
const CONCRETE = [SLAB, size('hd', 'h_d', 'Dikte bordes', 'Thickness of the landing'), PREFAB, LEFT, HIGH(2990, 2400, 4000), MOST(), GOING(250, 220, 320), ...LAND, RAIL, yes('hek', 'h_k', 'Leuning aan het schalmgat', 'Railing at the well')];
const both2 = (id, make) => [shown(`${id}-gestort-groep`, 'if(pre, 0, 1) > 0', make(`${id}-gestort`, null)), shown(`${id}-prefab-groep`, 'pre', make(`${id}-prefab`, NIB))];
const concreteTypes = (nl, en, words) => hands([[1000, 160, 180, false], [1100, 160, 200, false], [1200, 180, 200, false], [1500, 200, 220, false], [1000, 160, 200, true], [1100, 160, 200, true], [1200, 160, 220, true], [1500, 180, 240, true]]).map(([[b, ts, hd, pre], li, nh, eh]) => type(`${nl} ${b}, ${pre ? 'prefab' : 'in het werk gestort'}, ${nh}`, `${en} ${b}, ${pre ? 'precast' : 'cast in place'}, ${eh}`, { b, ts, hd, pre, li }, [`${b} breed`, ...words, ...(pre ? ['prefab trap', 'oplegnok'] : ['stortbeton'])], `${pre ? 'prefab' : 'gestort'}-${b}-${li ? 'links' : 'rechts'}`));
LANDINGS.push(
  BUILT('bordestrap-beton-half', ['Bordestrap van beton, halve slag', 'Concrete stair with half landing'], ['Betonnen trap met twee armen naast elkaar en een tussenbordes; de onderkanten komen in één lijn bij het bordes.', 'Concrete stair with two flights side by side and a half landing; the undersides meet the landing in one line.'], '24.12', 'beton', [...CONCRETE, WELL, wide('db', 'd_b', 'Diepte bordes', 'Depth of the landing', 1200, 800, 3000)],
    [both2('onderarm', (id, nib) => concreteFlight(id, 'na', nib ? { nib, paint: 'cast' } : {})),
      halfLeg('bovenarm-plaats', 'na * g', both2('bovenarm', (id, nib) => [concreteFlight(id, 'nc', nib ? { nib, paint: 'cast' } : {}), concreteFoot(`${id}-voet`, nib, nib ? 'cast' : 'stone')])),
      leg('bordes-plaats', { dx: 'na * g', dz: 'hb' }, both2('bordes', (id, nib) => alongX(id, nib ? [[10, '-hd'], ['db', '-hd'], ['db', 0], [160, 0], [160, '-hd / 2 - 10'], [10, '-hd / 2 - 10']] : [[1, '-max(hd, zak)'], ['db', '-max(hd, zak)'], ['db', 0], [1, 0]], '-b / 2', '2 * b + s', nib ? 'cast' : 'stone'))),
      shown('hek-groep', 'hek', steelRail('onderhek', 'na', Y('b / 2 - 50'), { fill: 'spijlen', to: 'na * g + 40' }), halfLeg('bovenhek-plaats', 'na * g', steelRail('bovenhek', 'nc', Y('b / 2 - 50'), { fill: 'spijlen', from: '-40' })), levelRail('schalmhek', ['na * g + 40', Y('b / 2 - 50')], '90 * zy', 's + 100', 'hb', { fill: 'spijlen' }))],
    concreteTypes('Bordestrap, beton,', 'Concrete half-landing stair', ['betontrap', 'bordestrap', 'tussenbordes', 'trappenhuis']), { v: SINK, preview: 'gestort-1200-rechts', note: `${CHECK} ${MAKER} Zonder wapening getekend.` }),
  BUILT('bordestrap-beton-kwart', ['Bordestrap van beton, kwartslag', 'Concrete stair with quarter landing'], ['Betonnen trap met twee armen haaks op elkaar en een vierkant bordes ertussen.', 'Concrete stair with two flights at right angles and a square landing between them.'], '24.12', 'beton', CONCRETE,
    [both2('onderarm', (id, nib) => concreteFlight(id, 'na', nib ? { nib, paint: 'cast' } : {})),
      quarterLeg('bovenarm-plaats', 'na * g', both2('bovenarm', (id, nib) => [concreteFlight(id, 'nc', nib ? { nib, paint: 'cast' } : {}), concreteFoot(`${id}-voet`, nib, nib ? 'cast' : 'stone')])),
      leg('bordes-plaats', { dx: 'na * g', dz: 'hb' }, both2('bordes', (id, nib) => (nib ? [flat(`${id}-rand`, [[10, '-b / 2'], ['b', '-b / 2'], ['b', 'b / 2 - 10'], [10, 'b / 2 - 10']], '-hd', 'hd / 2 - 10', 'cast'), flat(`${id}-plaat`, [[160, '-b / 2'], ['b', '-b / 2'], ['b', 'b / 2 - 160'], [160, 'b / 2 - 160']], '-hd / 2 - 10', 'hd / 2 + 10', 'cast')] : flat(id, [[1, '-b / 2'], ['b', '-b / 2'], ['b', 'b / 2'], [1, 'b / 2']], '-max(hd, zak)', 'max(hd, zak)', 'stone')))),
      shown('hek-groep', 'hek', steelRail('onderhek', 'na', Y('b / 2 - 50'), { fill: 'spijlen', to: 'na * g + 50' }), quarterLeg('bovenhek-plaats', 'na * g', steelRail('bovenhek', 'nc', Y('b / 2 - 50'), { fill: 'spijlen', from: '-50' })), rods('hoekstijl', [[['na * g + 50', Y('b / 2 - 50'), 'hb'], ['na * g + 50', Y('b / 2 - 50'), 'hb + 1.3 * o + hl']]], 42, 'steel', 12))],
    concreteTypes('Kwartbordestrap, beton,', 'Concrete quarter-landing stair', ['betontrap', 'bordestrap', 'kwartbordes', 'hoekbordes']), { v: SINK, preview: 'gestort-1200-rechts', note: `${CHECK} ${MAKER} Zonder wapening getekend.` }),
);

// --- Steel ------------------------------------------------------------------------------------------
// `b` is the width of the treads; the strings are channels with their web against the treads and
// their flanges outward. A line up the pitch is z = q x + c, and a string lies between two of them.
const UPN = { 160: [65, 7.5, 10.5], 180: [70, 8, 11], 200: [75, 8.5, 11.5], 220: [80, 9, 12.5] };
const CHANNEL = [size('hs', 'h_s', 'Hoogte trapboom', 'Depth of the string'), size('bs', 'b_s', 'Flensbreedte trapboom', 'Flange width of the string'), size('ts', 't_s', 'Lijfdikte trapboom', 'Web thickness of the string'), size('tf', 't_f', 'Flensdikte trapboom', 'Flange thickness of the string')];
const channel = (h) => ({ hs: h, bs: UPN[h][0], ts: UPN[h][1], tf: UPN[h][2] });
const STRUNG = { c1: 'o + 35', c0: 'c1 - hs * p / g', tv: 'tf * p / g' };
/** The strip between the lines low and high, from x = from to x = to; on the floor it is cut off level. */
const strip = (low, high, from, to, foot) => {
  const at = (x, c) => [x, `(${x}) * q + ${c}`];
  return foot ? [[`max(${from}, -(${high}) / q)`, 0], [`max((${from}) + 2, -(${low}) / q)`, 0], at(to, low), at(to, high), [`max(${from}, -(${high}) / q)`, `max(0.5, max(${from}, -(${high}) / q) * q + ${high})`]] : [at(from, low), at(to, low), at(to, high), at(from, high)];
};
const strings = (id, { from = '-40', to, foot = true, flat: plates = false, cap, paint = 'coated' }) => range(2).map((i) => {
  const out = (t, y = 0) => (i ? [`b / 2 + ${y}`, t] : [`-b / 2 - ${y} - ${t}`, t]);
  return [
    facing(`${id}-lijf-${i + 1}`, [strip('c0', 'c1', from, to, foot).flatMap((c, k) => (cap && k === 3 ? [[to, cap], [`(${cap} - c1) / q`, cap]] : [c]))], ...out('ts'), paint),
    plates ? [] : [facing(`${id}-onderflens-${i + 1}`, [strip('c0', '(c0 + tv)', from, to, foot).filter((_, k) => !foot || k < 4)], ...out('(bs - ts)', 'ts'), paint), facing(`${id}-bovenflens-${i + 1}`, [strip('(c1 - tv)', 'c1', from, to, false)], ...out('(bs - ts)', 'ts'), paint)],
  ];
});
/** Bars in both ways between x0 and x1 and over a width w; the top is z = 0. */
const grating = (id, [x0, x1], w, { h = 30, pitch = 34, cross = 100, paint = 'zinc', y = 0 } = {}) => {
  const [lx, nx, ny] = [`((${x1}) - (${x0}) - 3)`, `max(1, round(((${x1}) - (${x0})) / ${pitch}))`, `max(2, round((${w}) / ${cross}))`];
  return [
    set(`${id}-draagstaven-rij`, { countX: `${nx} + 1`, stepX: `${lx} / ${nx}`, dx: x0, dy: y }, box(`${id}-draagstaaf`, [0, 3], [`-(${w}) / 2`, `(${w}) / 2`], [-h, 0], paint)),
    set(`${id}-vulstaven-rij`, { countY: ny, stepY: `(${w} - 4) / (${ny} - 1)`, dy: `(${y}) - (${w}) / 2` }, box(`${id}-vulstaaf`, [`${x0} + 3`, `${x1} - 3`], [0, 4], [-10, -1], paint)),
  ];
};
const DECK = [flag('ro', 'Rooster', 'Grating'), flag('tr', 'Tranenplaat', 'Chequer plate'), flag('ho', 'Hout', 'Timber')];
const DECKS = [['rooster', 'grating', { ro: true, tr: false, ho: false }], ['tranenplaat', 'chequer plate', { ro: false, tr: true, ho: false }], ['hout', 'timber', { ro: false, tr: false, ho: true }]];
/** One loose tread of steel or timber: its riser line is x = 0, its top z = 0. */
const steelTread = (id, wd, depth = 'g') => [
  shown(`${id}-rooster-groep`, 'ro', grating(`${id}-rooster`, [-25, `${depth} + 5`], `${wd} - 8`), box(`${id}-neus`, [-30, -25], [`-(${wd}) / 2 + 4`, `(${wd}) / 2 - 4`], [-42, 0], 'zinc'), range(2).map((i) => box(`${id}-kopplaat-${i + 1}`, [-25, `${depth}`], i ? [`(${wd}) / 2 - 4`, `(${wd}) / 2`] : [`-(${wd}) / 2`, `4 - (${wd}) / 2`], [-65, 0], 'zinc'))),
  shown(`${id}-plaat-groep`, 'tr', facing(`${id}-plaat`, [[[-30, -40], [-25, -40], [-25, -5], [depth, -5], [depth, -40], [`${depth} + 5`, -40], [`${depth} + 5`, 0], [-30, 0]]], `-(${wd}) / 2`, wd, 'coated'), set(`${id}-tranen-rij`, { countX: 2, stepX: 60, dx: 10 }, set(`${id}-tranen-kolom`, { countY: `max(1, round(${wd} / 100) - 1)`, stepY: 100, dy: `-(max(1, round(${wd} / 100) - 1) - 1) * 50` }, facing(`${id}-traan`, [[[-3, 0], [3, 0], [2, 1.5], [-2, 1.5]]], -20, 40, 'coated')))),
  shown(`${id}-hout-groep`, 'ho', facing(`${id}-hout`, [nosed('30', `${depth} + 10`, '40')], `-(${wd}) / 2 + 2`, `${wd} - 4`, 'oak'), range(2).map((i) => facing(`${id}-hoeklijn-${i + 1}`, [[[20, -45], [`${depth} - 20`, -45], [`${depth} - 20`, -40], [20, -40]]], i ? `(${wd}) / 2 - 40` : `-(${wd}) / 2`, 40, 'coated'))),
];
/** A landing in a frame of channels; x0 to x1 is the way of the flight that arrives. */
const steelDeck = (id, [x0, x1], [y0, y1], z = 'hb', posts = [], legFoot = 0) => {
  const [lx, ly, mx, my] = [`((${x1}) - (${x0}))`, `((${y1}) - (${y0}))`, `((${x0}) + (${x1})) / 2`, `((${y0}) + (${y1})) / 2`];
  const across2 = (name, x, s) => leg(`${name}-plek`, { dx: x, dy: Y(my) }, box(`${name}-lijf`, s > 0 ? ['-ts', 0] : [0, 'ts'], [`-${ly} / 2`, `${ly} / 2`], ['-hs', 0], 'coated'), range(2).map((i) => box(`${name}-flens-${i + 1}`, s > 0 ? ['-bs', '-ts'] : ['ts', 'bs'], [`-${ly} / 2`, `${ly} / 2`], i ? ['-tf', 0] : ['-hs', 'tf - hs'], 'coated')));
  const along2 = (name, y) => leg(`${name}-plek`, { dx: mx, dy: Y(y) }, box(`${name}-lijf`, [`ts - ${lx} / 2`, `${lx} / 2 - ts`], ['-ts / 2', 'ts / 2'], ['tf - hs', '-tf'], 'coated'));
  return leg(`${id}-plaats`, { dz: z },
    across2(`${id}-voorbalk`, x0, -1), across2(`${id}-achterbalk`, x1, 1), along2(`${id}-zijbalk-1`, `${y0} + ts / 2`), along2(`${id}-zijbalk-2`, `${y1} - ts / 2`),
    leg(`${id}-vloer`, { dx: x0, dy: Y(my) },
      shown(`${id}-rooster-groep`, 'ro', grating(`${id}-rooster`, ['ts + 2', `${lx} - ts - 2`], `${ly} - 2 * ts - 4`, { pitch: 45, cross: 130 })),
      shown(`${id}-plaat-groep`, 'tr', box(`${id}-plaat`, [0, lx], [`-${ly} / 2`, `${ly} / 2`], [0, 6], 'coated')),
      shown(`${id}-hout-groep`, 'ho', set(`${id}-planken`, { countX: `round(${lx} / 140)`, stepX: `${lx} / round(${lx} / 140)` }, box(`${id}-plank`, [1, `${lx} / round(${lx} / 140) - 1`], [`-${ly} / 2`, `${ly} / 2`], [0, 28], 'oak')))),
    shown(`${id}-kolommen`, 'kol', posts.map(([x, y], i) => leg(`${id}-kolom-plek-${i + 1}`, { dx: x, dy: Y(y) }, box(`${id}-kolom-${i + 1}`, [-40, 40], [-40, 40], [`${legFoot} - (${z}) + 10`, '-hs'], 'coated'), box(`${id}-kolomvoet-${i + 1}`, [-90, 90], [-90, 90], [`${legFoot} - (${z})`, `${legFoot} - (${z}) + 10`], 'coated')))));
};
const steelFlight = (id, n, options = {}) => [
  rising(`${id}-treden`, `${n} - 1`, { z: 'o' }, steelTread(`${id}-trede`, 'b')),
  strings(`${id}-boom`, { to: `(${n} - 1) * g`, ...options }),
];
/** Railing on the string at one side of a flight; `s` is -1 or 1. */
const onString = (id, n, s, more = {}) => steelRail(id, n, typeof s === 'number' ? `${s} * (b / 2 + bs / 2)` : s, { base: '0.5 * o + 30', plate: false, paint: 'coated', to: `(${n} - 1) * g`, from: '0.1 * g', ...more });
const FILL = flag('sp', 'Spijlen', 'Balusters');
const SIDES = [yes('hv', 'h_v', 'Leuning aan de voorzijde', 'Railing at the front'), yes('ha', 'h_a', 'Leuning aan de achterzijde', 'Railing at the back')];
const filled = (id, make) => [shown(`${id}-spijlen-groep`, 'sp', make(`${id}-sp`, 'spijlen')), shown(`${id}-regels-groep`, 'if(sp, 0, 1) > 0', make(`${id}-re`, 'regels'))];
const steelTypes = (nl, en, widths, words, { hand = true, h = 180 } = {}) => DECKS.flatMap(([d, de, v]) => widths.flatMap((b) => (hand ? [true, false] : [null]).map((li) => type(`${nl} ${b}, ${d}${li === null ? '' : li ? ', linksom' : ', rechtsom'}`, `${en} ${b}, ${de}${li === null ? '' : li ? ', anticlockwise' : ', clockwise'}`, { b, ...channel(b > 1100 ? h + 20 : h), ...v, sp: d === 'hout', ...(li === null ? {} : { li }) }, [`${b} breed`, d, ...words], `${d}-${b}${li === null ? '' : li ? '-links' : '-rechts'}`))));
const STEEL_OWN = [...DECK, FILL, ...CHANNEL];
const STEEL = [];
STEEL.push(own(STAIR('24.11', 'staal'), 'steektrap-staal', ['Steektrap van staal', 'Straight steel stair'], ['Rechte stalen trap met trapbomen van U-profiel en treden van rooster, tranenplaat of hout.', 'Straight steel stair with channel strings and treads of grating, chequer plate or timber.'],
  [B, ...STEEL_OWN, HIGH(2800, 1000, 4000), MOST(188, 150, 220), GOING(230, 180, 320), RAIL, ...SIDES, ...WORKED],
  [steelFlight('trap', 'n'), range(2).map((i) => box(`voetplaat-${i + 1}`, [-60, 130], i ? ['b / 2 - 10', 'b / 2 + bs + 10'] : ['-b / 2 - bs - 10', '10 - b / 2'], [-10, 0], 'coated')),
    shown('hek-voor', 'hv', filled('voor', (id, fill) => onString(id, 'n', 1, { fill }))), shown('hek-achter', 'ha', filled('achter', (id, fill) => onString(id, 'n', -1, { fill })))],
  steelTypes('Steektrap, staal,', 'Straight steel stair', [700, 800, 900, 1000, 1200], ['stalen trap', 'rechte trap', 'UNP'], { hand: false }), { v: { ...PITCH, ...STRUNG }, formulas: climb(4), sources: RULES, preview: 'hout-1000', note: `${CHECK} ${MAKER}` }));
const STEEL_LANDED = [...STEEL_OWN, LEFT, HIGH(2800, 2400), MOST(), GOING(230, 180, 320), ...LAND, RAIL, COLUMNS];
STEEL.push(
  BUILT('bordestrap-staal-half', ['Bordestrap van staal, halve slag', 'Steel stair with half landing'], ['Stalen trap met twee armen naast elkaar en een bordes in een raam van U-profiel.', 'Steel stair with two flights side by side and a landing in a frame of channels.'], '24.12', 'staal', [...STEEL_LANDED, wide('s', 's', 'Schalmgat', 'Stairwell', 200, 170, 1000), wide('db', 'd_b', 'Diepte bordes', 'Depth of the landing', 1100, 700, 3000)],
    [steelFlight('onderarm', 'na'), halfLeg('bovenarm-plaats', 'xa', steelFlight('bovenarm', 'nc', { from: '1', foot: false })),
      steelDeck('bordes', ['xa', 'xa + db'], ['-b / 2 - bs', '1.5 * b + s + bs'], 'hb', [['xa + db - 45', '-b / 2 - bs + 45'], ['xa + db - 45', '1.5 * b + s + bs - 45'], ['xa + 45', '-b / 2 - bs + 45'], ['xa + 45', '1.5 * b + s + bs - 45']]),
      filled('onderhek', (id, fill) => onString(id, 'na', Y('b / 2 + bs / 2'), { fill, to: 'xa + 40' })), halfLeg('bovenhek-plaats', 'xa', filled('bovenhek', (id, fill) => onString(id, 'nc', Y('b / 2 + bs / 2'), { fill, from: '-40' }))),
      filled('schalmhek', (id, fill) => levelRail(id, ['xa + 40', Y('b / 2 + bs / 2')], '90 * zy', 's - bs', 'hb', { fill, paint: 'coated' })),
      filled('achterhek', (id, fill) => levelRail(id, ['xa + db - 45', Y('-b / 2 - bs + 45')], '90 * zy', '2 * b + s + 2 * bs - 90', 'hb', { fill, paint: 'coated' })),
      range(2).map((i) => filled(`zijhek-${i + 1}`, (id, fill) => levelRail(id, ['xa + 45', Y(i ? '1.5 * b + s + bs - 45' : '-b / 2 - bs + 45')], 0, 'db - 90', 'hb', { fill, paint: 'coated' })))],
    steelTypes('Bordestrap, staal,', 'Steel half-landing stair', [800, 1000, 1200], ['stalen trap', 'bordestrap', 'tussenbordes', 'UNP']), { v: STRUNG, preview: 'rooster-1000-rechts', note: `${CHECK} ${MAKER}` }),
  BUILT('bordestrap-staal-kwart', ['Bordestrap van staal, kwartslag', 'Steel stair with quarter landing'], ['Stalen trap met twee armen haaks op elkaar en een vierkant bordes in een raam van U-profiel.', 'Steel stair with two flights at right angles and a square landing in a frame of channels.'], '24.12', 'staal', STEEL_LANDED,
    [steelFlight('onderarm', 'na'), leg('bovenarm-plaats', { dx: 'xa + bs + b / 2', dy: Y('b / 2 + bs'), dz: 'hb', swing: '90 * zy' }, steelFlight('bovenarm', 'nc', { from: '1', foot: false }), filled('bovenhek', (id, fill) => onString(id, 'nc', Y('b / 2 + bs / 2'), { fill, from: '-bs / 2' })), filled('buitenhek', (id, fill) => onString(id, 'nc', Y('-b / 2 - bs / 2'), { fill, from: '-45' }))),
      steelDeck('bordes', ['xa', 'xa + b + 2 * bs'], ['-b / 2 - bs', 'b / 2 + bs'], 'hb', [['xa + b + 2 * bs - 45', '-b / 2 - bs + 45'], ['xa + b + 2 * bs - 45', 'b / 2 + bs - 45'], ['xa + 45', '-b / 2 - bs + 45'], ['xa + 45', 'b / 2 + bs - 45']]),
      filled('onderhek', (id, fill) => onString(id, 'na', Y('b / 2 + bs / 2'), { fill, to: 'xa + bs / 2' })), lines('hoekstijl', [[['xa + bs / 2', 'b / 2 + bs / 2', 'hb'], ['xa + bs / 2', 'b / 2 + bs / 2', 'hb + o + hl + bs / 2 * q - 21']]], 42, 'coated', 12),
      filled('eindhek', (id, fill) => levelRail(id, ['xa + b + 1.5 * bs', Y('-b / 2 - bs + 45')], '90 * zy', 'b + 2 * bs - 90', 'hb', { fill, paint: 'coated' })), filled('voorhek', (id, fill) => levelRail(id, ['xa + 45', Y('-b / 2 - bs + 45')], 0, 'b + 1.5 * bs - 45', 'hb', { fill, paint: 'coated' }))],
    steelTypes('Kwartbordestrap, staal,', 'Steel quarter-landing stair', [800, 1000, 1200], ['stalen trap', 'bordestrap', 'kwartbordes', 'UNP']), { v: STRUNG, preview: 'tranenplaat-1000-rechts', note: `${CHECK} ${MAKER}` }),
);
// Escape stair: every storey has two flights with a landing between them, and a landing at the floor.
const STOREYS = whole('lag', 'n_l', 'Aantal verdiepingen', 'Number of storeys', 2, 1, 5);
const edge = '1.5 * b + s + bs';
/** The same parts in another paint. */
const repaint = (parts, from, to) => parts.flat(9).filter(Boolean).map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' && i.text === from ? { ...i, text: to } : i)) }));
// Its two flights are equally long, so that the landings at the floors lie above each other.
const EVEN = [{ parameter: 'n', expression: '2 * max(4, round(H / om / 2 + 0.4999))' }, ...climb().slice(1)];
STEEL.push(BUILT('vluchttrap-staal', ['Vluchttrap van staal', 'Steel escape stair'], ['Vrijstaande buitentrap van verzinkt staal met roostertreden, bordessen en hekken, over een of meer verdiepingen.', 'Free-standing outdoor stair of galvanised steel with grating treads, landings and railings, over one or more storeys.'], '24.12', 'staal-thermisch-verzinkt', [...STEEL_OWN, LEFT, STOREYS, HIGH(3000, 2400), MOST(188, 150, 210), GOING(230, 210, 320), RAIL, wide('s', 's', 'Schalmgat', 'Stairwell', 200, 170, 1000), wide('db', 'd_b', 'Diepte bordes', 'Depth of the landings', 1200, 800, 2500), COLUMNS],
  repaint([set('verdiepingen', { countZ: 'lag', stepZ: 'H' },
    steelFlight('onderarm', 'na'), halfLeg('bovenarm-plaats', 'xa', steelFlight('bovenarm', 'nc', { from: '1', foot: false })),
    steelDeck('tussenbordes', ['xa', 'xa + db'], ['-b / 2 - bs', edge]), steelDeck('verdiepingsbordes', ['x2 - db', 'x2'], ['-b / 2 - bs', edge], 'H'),
    ...[['onderhek', 'na', null], ['bovenhek', 'nc', 'half']].map(([name, n, place]) => { const rails = range(2).map((i) => filled(`${name}-${i + 1}`, (id, fill) => onString(id, n, i ? 1 : -1, { fill, from: '0', to: `(${n} - 1) * g` }))); return place ? halfLeg(`${name}-plaats`, 'xa', rails) : rails; }),
    [['tussenhek', 'xa + db - 45', 'xa', 'hb'], ['verdiepingshek', 'x2 - db + 45', 'x2 - db', 'H']].map(([name, x, x0, z]) => [filled(`${name}-kop`, (id, fill) => levelRail(id, [x, Y('-b / 2 - bs + 45')], '90 * zy', '2 * b + s + 2 * bs - 90', z, { fill, paint: 'coated' })), range(2).map((i) => filled(`${name}-zij-${i + 1}`, (id, fill) => levelRail(id, [`${x0} + 45`, Y(i ? `${edge} - 45` : '-b / 2 - bs + 45')], 0, 'db - 90', z, { fill, paint: 'coated' })))])),
  shown('kolommen', 'kol', range(4).map((i) => leg(`kolom-plek-${i + 1}`, { dx: i % 2 ? 'xa + db - 50' : 'x2 - db + 50', dy: Y(i > 1 ? `${edge} + 50` : '-b / 2 - bs - 50') }, box(`kolom-${i + 1}`, [-50, 50], [-50, 50], [15, 'lag * H + hl'], 'coated'), box(`kolomvoet-${i + 1}`, [-120, 120], [-120, 120], [0, 15], 'coated'), range(4).map((k) => can(`anker-${i + 1}-${k + 1}`, 15, 45, 16, 'zinc', { dx: k % 2 ? 85 : -85, dy: k > 1 ? 85 : -85 })))))], 'coated', 'zinc'),
  steelTypes('Vluchttrap', 'Escape stair', [800, 900, 1000, 1200], ['noodtrap', 'buitentrap', 'brandtrap', 'roostertrap', 'UNP'], { h: 200 }).filter((t) => !JSON.stringify(t).includes('hout')), { v: { ...LANDED, na: 'n / 2', x2: '0', ...STRUNG }, formulas: EVEN, preview: 'rooster-1000-rechts', note: `${CHECK} ${MAKER}` }));

// Steep stairs are set by their pitch; the going then follows from it.
const PITCHED = (value, low, most) => [slope('a', 'α', 'Hellingshoek', 'Pitch', value, low, most), many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise'), length('g', 'g', 'Aantrede', 'Going')];
const steepClimb = (least = 3) => [...climb(least).slice(0, 2), { parameter: 'g', expression: 'o / tan(a)' }];
/** The handrail and the knee rail of an industrial stair, closed at both ends, on posts at the strings. */
const loopRail = (id, n, y, { rails = 1, paint = 'coated', d = 42.4 } = {}) => {
  const at = (x, up) => [x, y, `o + (${x}) * q + ${up}`];
  const [x0, x1] = ['0.1 * g', `(${n} - 1) * g - 21`];
  const count = `(max(1, round((${n} - 2) * p / 1100)) + 1)`;
  return [
    rods(`${id}-leuning`, [[at(x0, 'hl - 21'), at(x1, 'hl - 21')], [at(x0, 'hl - 21'), at(x0, '0.5 * hl')], [at(x1, 'hl - 21'), at(x1, '0.5 * hl')]], d, paint, 12),
    rods(`${id}-knieregel`, range(rails).map((i) => { const up = `${((i + 1) / (rails + 1)).toFixed(3)} * hl`; return [at(x0, up), at(x1, up)]; }), 26.9, paint, 10),
    rising(`${id}-stijlen`, count, { x: '0.35 * g', y, z: 'o + 0.35 * o', times: `((${n} - 1.8) / (${count} - 1))` }, rods(`${id}-stijl`, [[[0, 0, '30 - hs / 2'], [0, 0, 'hl - 21']]], d, paint, 12)),
  ];
};
/** A level piece of the same railing with a toe board. */
const loopLevel = (id, place, swing, l, z, { rails = 1, paint = 'coated', toe = true } = {}) => leg(`${id}-plek`, { dx: place[0], dy: place[1], dz: z, swing },
  rods(`${id}-leuning`, [[[0, 0, 'hl - 21'], [l, 0, 'hl - 21']]], 42.4, paint, 12), rods(`${id}-knieregel`, range(rails).map((i) => { const up = `${((i + 1) / (rails + 1)).toFixed(3)} * hl`; return [[0, 0, up], [l, 0, up]]; }), 26.9, paint, 10),
  set(`${id}-stijlen`, { countX: `max(1, round((${l}) / 1200)) + 1`, stepX: `(${l}) / max(1, round((${l}) / 1200))` }, rods(`${id}-stijl`, [[[0, 0, 0], [0, 0, 'hl - 21']]], 42.4, paint, 12), box(`${id}-stijlvoet`, [-40, 40], [-30, 30], [0, 8], paint)),
  toe ? box(`${id}-schopplaat`, [0, l], [-3, 3], [8, 108], paint) : []);
STEEL.push(
  own(STAIR('24.11', 'staal-thermisch-verzinkt'), 'industrietrap-staal', ['Industrietrap van staal', 'Industrial steel stair'], ['Steile stalen trap voor bordessen en installaties, met trapbomen van U-profiel, roostertreden en een leuning met knieregel.', 'Steep steel stair for platforms and plant, with channel strings, grating treads and a handrail with a knee rail.'],
    [B, ...DECK.slice(0, 2), ...CHANNEL, HIGH(2500, 800, 4000), MOST(210, 170, 250), wide('dt', 'd_t', 'Diepte trede', 'Tread depth', 240, 200, 320), wide('hl', 'h_l', 'Hoogte leuning', 'Height of the handrail', 1000, 900, 1100), ...SIDES, ...PITCHED(45, 30, 50)],
    repaint([rising('treden', 'n - 1', { z: 'o' }, steelTread('trede', 'b', '(dt - 30)').slice(0, 2 * 9)), strings('boom', { to: '(n - 1) * g' }), range(2).map((i) => box(`voetplaat-${i + 1}`, [-60, 120], i ? ['b / 2 - 10', 'b / 2 + bs + 10'] : ['-b / 2 - bs - 10', '10 - b / 2'], [-10, 0], 'zinc')),
      shown('hek-voor', 'hv', loopRail('voor', 'n', 'b / 2 + bs / 2')), shown('hek-achter', 'ha', loopRail('achter', 'n', '-b / 2 - bs / 2'))], 'coated', 'zinc').filter((n) => !/^trede-hout|^trede-hoeklijn/.test(n.id)),
    DECKS.slice(0, 2).flatMap(([d, de, v]) => [35, 38, 45].flatMap((a) => [600, 800, 1000].map((b) => type(`Industrietrap ${b}, ${a} graden, ${d}`, `Industrial stair ${b}, ${a} degrees, ${de}`, { b, ...channel(180), ro: v.ro, tr: v.tr, a }, [`${b} breed`, `trap ${a} graden`, d, 'bordestrap machine', 'stalen trap', 'UNP180'], `${d}-${a}-${b}`)))),
    { v: { ...PITCH, ...STRUNG }, formulas: steepClimb(), preview: 'rooster-45-800', note: `De hoek is vrij in te stellen; de aantrede volgt eruit. ${MAKER}` }),
  own(STAIR('24.11', 'staal'), 'scheepstrap', ['Scheepstrap van staal', "Ship's stair of steel"], ['Zeer steile trap met trapbomen van strip, smalle treden en aan beide zijden een doorlopende leuning.', 'Very steep stair with flat strings, narrow treads and a continuous handrail at both sides.'],
    [B, size('hs', 'h_s', 'Hoogte trapboom', 'Depth of the string'), size('ts', 't_s', 'Dikte trapboom', 'Thickness of the string'), flag('ho', 'Houten treden', 'Timber treads'), flag('tr', 'Tranenplaat', 'Chequer plate'), HIGH(2600, 800, 4000), MOST(230, 180, 260), wide('dt', 'd_t', 'Diepte trede', 'Tread depth', 150, 100, 220), wide('uit', 'u', 'Leuning voorbij de vloer', 'Rail above the floor', 900, 300, 1100), ...PITCHED(65, 55, 75)],
    [rising('treden', 'n - 1', { z: 'o' }, shown('trede-plaat-groep', 'tr', facing('trede-plaat', [[[-20, -35], [-15, -35], [-15, -5], ['dt - 20', -5], ['dt - 20', -35], ['dt - 15', -35], ['dt - 15', 0], [-20, 0]]], '-b / 2', 'b', 'coated'), set('trede-tranen', { countY: 'max(2, round(b / 80) - 1)', stepY: 80, dy: '-(max(2, round(b / 80) - 1) - 1) * 40' }, facing('trede-traan', [[['dt / 2 - 20', 0], ['dt / 2 + 10', 0], ['dt / 2 + 9', 1.5], ['dt / 2 - 19', 1.5]]], -3, 6, 'coated'))), shown('trede-hout-groep', 'ho', facing('trede-hout', [nosed('20', 'dt - 20', '32')], '-b / 2', 'b', 'oak'), range(2).map((i) => box(`trede-steun-${i + 1}`, [0, 'dt - 40'], i ? ['b / 2 - 30', 'b / 2'] : ['-b / 2', '30 - b / 2'], [-37, -32], 'coated')))),
      strings('boom', { to: '(n - 1) * g + 40', from: '-0.4 * g', flat: true, cap: 'H + 60' }), range(2).map((i) => box(`voet-${i + 1}`, ['-40', '120'], i ? ['b / 2 + ts', 'b / 2 + ts + 60'] : ['-b / 2 - ts - 60', '-b / 2 - ts'], [0, 8], 'coated')),
      // The handrail stands out square to the string and ends upright above the floor.
      range(2).map((i) => { const y = `${i ? 1 : -1} * (b / 2 + ts + 30)`; const at = (x) => [x, `o + ${x} * q + 20 + 170 / cos(a)`]; return [
        bar(`leuning-${i + 1}`, [['0.3 * g', 'o + 0.3 * g * q + 10'], ['0.3 * g - 170 * sin(a)', 'o + 0.3 * g * q + 10 + 170 * cos(a)'], ['(n - 1) * g + (0.3 * g - 170 * sin(a))', 'H + 0.3 * g * q + 10 + 170 * cos(a)'], ['(n - 1) * g + (0.3 * g - 170 * sin(a))', 'H + max(uit, 0.3 * g * q + 160 + 170 * cos(a))']], 33.7, 'coated', { r: 60, dy: y }),
        rising(`beugel-${i + 1}-rij`, 'max(1, round((n - 1) * p / 900))', { x: '1.3 * g', y, z: '2 * o + 0.3 * o + 10', times: 'max(1, (n - 2.5) / max(1, round((n - 1) * p / 900)))' }, rods(`beugel-${i + 1}`, [[[0, 0, 0], ['-170 * sin(a)', 0, '170 * cos(a)']], [[0, `${i ? -1 : 1} * 30`, 0], [0, 0, 0]]], 16, 'coated', 8))]; })],
    [['tr', 'tranenplaat', 'chequer plate'], ['ho', 'hout', 'timber']].flatMap(([k, d, de]) => [60, 65, 70].flatMap((a) => [500, 600, 700].map((b) => type(`Scheepstrap ${b}, ${a} graden, ${d}`, `Ship's stair ${b}, ${a} degrees, ${de}`, { b, hs: 150, ts: 10, a, tr: k === 'tr', ho: k === 'ho' }, [`${b} breed`, `trap ${a} graden`, 'machinekamertrap', 'laddertrap', 'steile trap'], `${d}-${a}-${b}`)))),
    { v: { ...PITCH, c1: STRUNG.c1, c0: STRUNG.c0 }, formulas: steepClimb(), preview: 'tranenplaat-65-600', note: `Loop een trap met deze helling achterwaarts af. ${MAKER}` }),
);

// --- Round stairs -----------------------------------------------------------------------------------
// Every step has its own place, turned `da` further and one rise higher; steps beyond n are absent.
// All treads share one outline, so that they are exactly alike.
const MOSTSTEPS = 26;
const whirl = (id, make, { n = MOSTSTEPS, until = 'n - 1', per = 1, z = 0 } = {}) => range(n).map((k) => leg(`${id}-slag-${k + 1}`, { countX: when(`${k} < ${until}`), swing: `zy * ${k / per} * da`, dz: `${k / per} * o + ${z}` }, make(k)));
const outlineOf = (id, loops) => upright(id, loops, 0, 1, 'steel')[0];
const outlineAt = (id, loops) => sideways(id, loops, 0, 1, 'steel')[0];
const standing = (id, shape, z0, l, paint) => node(id, 'standing', { z0, length: l }, { profile: `${shape}-vorm`, material: paint });
const lying = (id, shape, x0, l, paint) => node(id, 'piece', { x0, length: l }, { profile: `${shape}-vorm`, material: paint });
/** A wedge between the radii r0 and r1 over one step, its front `w` before the riser line. */
const wedge = (r0, r1, w = 'w', by = 'da', over = 0) => { const m = 4; const at = (r, f) => [`(${r}) * cos(${f} * ${by})`, Y(`(${r}) * sin(${f} * ${by}) + ${f} * ${over}`)]; return [[r0, Y(`-(${w})`)], [`sqrt((${r1}) * (${r1}) - (${w}) * (${w}))`, Y(`-(${w})`)], ...range(m + 1).map((i) => at(r1, i / m)), ...range(m + 1).map((i) => at(r0, 1 - i / m))]; };
/** The cells of a grating between two radii: bars across the tread and three along it. */
const cells = (r0, r1, w = 'w', nr = 11, na = 3) => { const at = (r, f) => { const rr = `(${r0} + ${r.toFixed(4)} * (${r1} - ${r0}))`; return [`${rr} * ((1 - ${f.toFixed(3)}) + ${f.toFixed(3)} * cos(da))`, Y(`${f.toFixed(3)} * ${rr} * sin(da) - ${(1 - f).toFixed(3)} * ${w}`)]; }; return range(nr).flatMap((i) => range(na).map((j) => [at((i + 0.06) / nr, (j + 0.04) / na), at((i + 0.94) / nr, (j + 0.04) / na), at((i + 0.94) / nr, (j + 0.96) / na), at((i + 0.06) / nr, (j + 0.96) / na)])); };
/** A rail along a helix at radius r, in straight pieces of half a step. */
const helix = (id, r, up, d, paint, { n = 2 * MOSTSTEPS, until = '2 * n - 2', sides = 12 } = {}) => rods(id, range(n).map((m) => [m, m + 1].map((k) => { const t = `min(${k}, ${until}) / 2`; return [`(${r}) * cos(${t} * da)`, Y(`(${r}) * sin(${t} * da)`), `o + ${t} * o + ${up}`]; })), d, paint, sides);
const roundTypes = (nl, en, keys, rows, words) => DECKS.flatMap(([d, de, v]) => rows.flatMap((row) => [true, false].map((li) => type(`${nl} ${row[0]}, ${d}, ${li ? 'linksom' : 'rechtsom'}`, `${en} ${row[0]}, ${de}, ${li ? 'anticlockwise' : 'clockwise'}`, { ...Object.fromEntries(keys.map((k, i) => [k, row[i]])), ...v, li }, [`Ø${row[0]}`, `${row[0]} rond`, d, ...words], `${d}-${row[0]}-${li ? 'links' : 'rechts'}`))));
const roundTreads = (r0, r1) => [
  outlineOf('trede-plaatvorm', [wedge(r0, r1)]), outlineOf('trede-randvorm', [wedge(r0, r1), wedge(`${r0} + 4`, `${r1} - 5`, '(w - 4)', 'da', -5)]), outlineOf('trede-roostervorm', [wedge(r0, r1), ...cells(`((${r0}) / cos(da / 2) + 6)`, `(${r1} - 10)`)]), outlineOf('trede-houtvorm', [wedge(r0, r1)]),
  whirl('trede', (k) => [shown(`rooster-groep-${k + 1}`, 'ro', standing(`trede-rooster-${k + 1}`, 'trede-roostervorm', 'o - 28', 28, 'zinc')), shown(`plaat-groep-${k + 1}`, 'tr', standing(`trede-plaat-${k + 1}`, 'trede-plaatvorm', 'o - 6', 6, 'coated'), standing(`trede-rand-${k + 1}`, 'trede-randvorm', 'o - 45', 39, 'coated')), shown(`hout-groep-${k + 1}`, 'ho', standing(`trede-hout-${k + 1}`, 'trede-houtvorm', 'o - 40', 40, 'oak'), box(`trede-drager-${k + 1}`, [r0, `${r1} - 60`], [`zy * 0.36 * (${r0} + ${r1}) / 2 * sin(da) - 20`, `zy * 0.36 * (${r0} + ${r1}) / 2 * sin(da) + 20`], ['o - 48', 'o - 40'], 'coated'))]),
];
const ROUNDCLIMB = climb(4, MOSTSTEPS);
STEEL.push(own(STAIR('24.13', 'staal'), 'spiltrap-staal', ['Stalen spiltrap', 'Steel spiral stair'], ['Ronde trap met treden om een stalen spil, een doorlopende leuning, spijlen en een uitstapbordes op verdiepingshoogte.', 'Round stair with treads round a steel column, a continuous handrail, balusters and a landing at the upper floor.'],
  [size('D', 'D', 'Diameter trap', 'Diameter of the stair'), size('ds', 'd_s', 'Diameter spil', 'Diameter of the column'), ...DECK, LEFT, HIGH(2800, 2000, 4000), MOST(210, 175, 230), whole('nr', 'n_r', 'Treden in een hele slag', 'Treads in a full turn', 13, 12, 18), WEL, RAIL, whole('sp', 'n_s', 'Spijlen per trede', 'Balusters for each tread', 2, 1, 4), many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise')],
  [can('spil', 8, 'H + hl + 60', 'ds', 'coated'), can('spil-kop', 'H + hl + 60', 'H + hl + 72', 'ds + 10', 'coated'), can('spil-voet', 0, 8, 'ds + 140', 'coated'), range(6).map((i) => can(`spil-anker-${i + 1}`, 8, 26, 18, 'zinc', { dx: `(ds / 2 + 40) * cos(${i * 60})`, dy: `(ds / 2 + 40) * sin(${i * 60})` })),
    roundTreads('ds / 2', 'D / 2'),
    whirl('naaf', (k) => post(`trede-naaf-${k + 1}`, [['max(o - 180, 10)', 'ds / 2 - 1'], ['max(o - 180, 10)', 'ds / 2 + 6'], ['o', 'ds / 2 + 6'], ['o', 'ds / 2 - 1']], 'coated')),
    whirl('spijl', (k) => rods(`spijl-${k + 1}`, range(4).map((i) => { const f = `((${i} + 0.5) / sp)`; const [x, y] = [`(D / 2 - 22) * cos(${f} * da)`, Y(`(D / 2 - 22) * sin(${f} * da)`)]; return [[x, y, when(`${i} < sp`, 'o - 20')], [x, y, when(`${i} < sp`, `o + ${f} * o + hl - 21`)]]; }), 16, 'coated', 8)),
    helix('leuning', 'D / 2 - 22', 'hl - 21', 42.4, 'coated'),
    // The landing is a square corner beside the last tread, with a railing over the open side.
    leg('bordes-plaats', { dz: 'H', swing: 'zy * (n - 1) * da' }, outlineOf('bordes-vorm', [[[0, Y('-w')], ['D / 2', Y('-w')], ['D / 2', Y('D / 2')], [0, Y('D / 2')]]]),
      shown('bordes-rooster-groep', 'ro', leg('bordes-rooster-plek', { dy: Y('D / 4 - w / 2') }, grating('bordes-rooster', ['ds / 2 + 8', 'D / 2 - 6'], 'D / 2 + w - 12', { pitch: 45 }))), shown('bordes-plaat-groep', 'tr', standing('bordes-plaat', 'bordes-vorm', -6, 6, 'coated')), shown('bordes-hout-groep', 'ho', standing('bordes-hout', 'bordes-vorm', -40, 40, 'oak')),
      flat('bordes-rand-1', [['ds / 2 - 4', '-w'], ['D / 2', '-w'], ['D / 2', '6 - w'], ['ds / 2 - 4', '6 - w']], -110, 'if(ho, 70, 104)', 'coated'), flat('bordes-rand-2', [['D / 2 - 6', '6 - w'], ['D / 2', '6 - w'], ['D / 2', 'D / 2 - 6'], ['D / 2 - 6', 'D / 2 - 6']], -110, 'if(ho, 70, 104)', 'coated'), flat('bordes-rand-3', [[0, 'D / 2 - 6'], ['D / 2', 'D / 2 - 6'], ['D / 2', 'D / 2'], [0, 'D / 2']], -110, 'if(ho, 70, 104)', 'coated'), flat('bordes-rand-4', [[0, 'ds / 2'], [6, 'ds / 2'], [6, 'D / 2 - 6'], [0, 'D / 2 - 6']], -110, 'if(ho, 70, 104)', 'coated'),
      leg('bordeshek-draai', { dx: 22, dy: Y('ds / 2 + 60'), swing: '90 * zy' }, rods('bordeshek-stijl', [0, 1].map((i) => [[`${i} * (D / 2 - ds / 2 - 82)`, 0, 0], [`${i} * (D / 2 - ds / 2 - 82)`, 0, 'hl - 21']]), 42.4, 'coated', 12), rods('bordeshek-leuning', [[[-60, 0, 'hl - 21'], ['D / 2 - ds / 2 - 82', 0, 'hl - 21']]], 42.4, 'coated', 12), set('bordeshek-spijlen', { countX: 'max(1, round((D - ds) / 220) - 1)', stepX: '(D / 2 - ds / 2 - 82) / max(2, round((D - ds) / 220))', dx: '(D / 2 - ds / 2 - 82) / max(2, round((D - ds) / 220))' }, rods('bordeshek-spijl', [[[0, 0, 0], [0, 0, 'hl - 21']]], 16, 'coated', 8))))],
  roundTypes('Spiltrap, staal,', 'Steel spiral stair', ['D', 'ds'], [[1200, 114.3], [1400, 114.3], [1600, 139.7], [1800, 139.7], [2000, 168.3], [2200, 168.3], [2500, 193.7], [3000, 219.1]], ['spiraaltrap', 'ronde trap', 'draaitrap']),
  { v: { da: '360 / nr', zy: TURN.zy }, formulas: ROUNDCLIMB.slice(0, 2), sources: RULES, preview: 'rooster-1800-rechts', note: `${CHECK} ${MAKER}` }));
// Round an open well: strings of flat steel in facets of half a step, or steps of concrete.
const WELLED = [size('b', 'b', 'Breedte', 'Width'), size('ri', 'r_i', 'Straal schalmgat', 'Radius of the well')];
const HELICAL = [LEFT, HIGH(2900, 2000, 4000), MOST(188, 160, 220), slope('hk', 'φ', 'Draaiing van de hele trap', 'Turn of the whole stair', 270, 180, 350), WEL, RAIL, many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise')];
const HELIX = { zy: TURN.zy, da: 'hk / (n - 1)', rb: 'ri + b' };
const facets = (id, r, hs, t, paint) => {
  const c = `((${r}) * sin(da / 4) + 0.5 * ${t} * sin(da / 4))`;
  const at = (s, z) => [Y(`${s} * ${c}`), `o + ${s} * 0.25 * o + ${z}`];
  return [outlineAt(`${id}-stukvorm`, [[at(-1, `45 - ${hs}`), at(1, `45 - ${hs}`), at(1, 45), at(-1, 45)]]), range(2 * MOSTSTEPS).map((m) => leg(`${id}-slag-${m + 1}`, { countX: when(`${m} < 2 * n - 2`), swing: `zy * ${m / 2 + 0.25} * da`, dz: `${m / 2 + 0.25} * o` }, lying(`${id}-stuk-${m + 1}`, `${id}-stukvorm`, `(${r}) * cos(da / 4) - ${t} / 2`, t, paint)))];
};
const wellRails = (paint) => [['binnen', 'ri + 6'], ['buiten', 'rb - 6']].map(([name, r]) => [helix(`${name}leuning`, r, 'hl - 21', 42.4, paint), whirl(`${name}spijl`, (k) => rods(`${name}spijl-${k + 1}`, (name === 'binnen' ? [0.5] : [0.17, 0.5, 0.83]).map((f) => { const [x, y] = [`(${r}) * cos(${f} * da)`, Y(`(${r}) * sin(${f} * da)`)]; return [[x, y, `o + if(st > 0, ${f} * o, 0)`], [x, y, `o + ${f} * o + hl - 21`]]; }), 14, paint, 8))]);
STEEL.push(
  own(STAIR('24.12', 'staal'), 'wenteltrap-staal', ['Stalen wenteltrap met schalmgat', 'Steel helical stair with open well'], ['Trap die in een cirkel om een open schalmgat draait, met twee gebogen stalen trapbomen en aan beide zijden een leuning.', 'Stair that turns in a circle round an open well, with two curved steel strings and a handrail at both sides.'],
    [...WELLED, ...DECK, ...HELICAL],
    [roundTreads('ri + 5', 'rb - 5'), facets('binnenboom', 'ri', 'min(250, o + 45)', 10, 'coated'), facets('buitenboom', 'rb', 'min(250, o + 45)', 10, 'coated'), wellRails('coated')],
    roundTypes('Wenteltrap, staal,', 'Steel helical stair', ['b', 'ri'], [[900, 500], [1000, 600], [1200, 700], [1200, 1000], [1500, 1200]].map(([b, ri]) => [b, ri]), ['wenteltrap', 'ronde trap', 'open spil']).map((t) => ({ ...t, id: t.id.replace(/-(links|rechts)$/, `-r${t.values.ri}-$1`), name: `${t.name}, straal ${t.values.ri}`, names: t.names.map((x) => ({ ...x, text: `${x.text}, ${x.language === 'nl' ? 'straal' : 'radius'} ${t.values.ri}` })), aliases: [`${t.values.b} breed`, ...t.aliases.slice(2)] })),
    { v: { ...HELIX, st: '1' }, formulas: ROUNDCLIMB.slice(0, 2), sources: RULES, preview: 'hout-1000-r600-rechts', note: `De trapbomen zijn getekend in rechte stukken van een halve trede. ${CHECK} ${MAKER}` }),
  own(STAIR('24.12', 'beton'), 'wenteltrap-beton', ['Betonnen wenteltrap', 'Concrete helical stair'], ['Betonnen trap die om een open schalmgat draait, met een getrapte onderzijde en een leuning aan beide zijden.', 'Concrete stair that turns round an open well, with a stepped underside and a handrail at both sides.'],
    [...WELLED, SLAB, ...HELICAL.filter((x) => x.name !== 'w')],
    [outlineOf('trede-vorm', [wedge('ri', 'rb', '0.01')]), 
      leg('eerste-trede', {}, standing('trede-eerste', 'trede-vorm', 0, 'o', 'stone')), whirl('trede', (k) => (k ? standing(`trede-${k + 1}`, 'trede-vorm', '-ts', 'o + ts', 'stone') : [])), wellRails('steel')],
    [[1000, 400, 180], [1200, 400, 200], [1200, 600, 200], [1500, 600, 220], [1500, 1000, 250], [1800, 1000, 250]].flatMap(([b, ri, ts]) => [true, false].map((li) => type(`Wenteltrap, beton, ${b}, straal ${ri}, ${li ? 'linksom' : 'rechtsom'}`, `Concrete helical stair ${b}, radius ${ri}, ${li ? 'anticlockwise' : 'clockwise'}`, { b, ri, ts, li }, [`${b} breed`, 'betontrap', 'ronde trap', 'wenteltrap'], `${b}-r${ri}-${li ? 'links' : 'rechts'}`))),
    { v: { ...HELIX, st: '0' }, formulas: ROUNDCLIMB.slice(0, 2), sources: RULES, preview: '1200-r600-rechts', note: `De onderzijde volgt de treden. ${CHECK} ${MAKER} Zonder wapening getekend.` }),
);

// --- Stairs without strings -------------------------------------------------------------------------
/** Glass panes that follow the pitch between two heights over the nosings, with a slit of 10 between them. */
const pitchedGlass = (id, n, y, { from = '0.2 * g', to = `(${n} - 1) * g`, low, high, t = 17 }) => {
  const [l, m] = [`((${to}) - (${from}))`, `max(1, round(((${to}) - (${from})) / 1000))`];
  const at = (x, up) => [x, `o + ((${from}) + (${x})) * q + ${up}`];
  return rising(`${id}-ruiten`, m, { x: from, y, times: `(${l} / ${m} / g)` }, facing(`${id}-ruit`, [[at(0, low), at(`${l} / ${m} - 10`, low), at(`${l} / ${m} - 10`, high), at(0, high)]], -t / 2, t, 'glass'));
};
const cap = (id, n, y, { from = '0.2 * g', to = `(${n} - 1) * g`, z, paint = 'chrome' }) => pitched(id, from, to, `o + (${from}) * q + ${z}`, y, paint, [[-13, -22], [-10, -22], [-10, 3], [10, 3], [10, -22], [13, -22], [13, 0], [9, 7], [-9, 7], [-13, 0]]);
/** Two fixings through the glass in every second tread, against its end at y. */
const pins = (id, n, y, s, z, { reach = 40 } = {}) => rising(`${id}-plaatsen`, `max(1, round((${n} - 1.6) / 2))`, { x: '0.5 * g', y, z: 'o', times: 2 }, [-1, 1].map((k, i) => leg(`${id}-plek-${i + 1}`, { dx: `${k} * 0.27 * g`, dz: z }, node(`${id}-${i + 1}`, 'turn', { section: s > 0 ? [[-reach, 0], [reach, 0], [reach, 25], [`${reach} - 8`, 25], [`${reach} - 8`, 9], ['-13', 9], ['-13', 20], [-reach, 20]] : [[-reach, 0], [reach, 0], [reach, 20], [13, 20], [13, 9], [`8 - ${reach}`, 9], [`8 - ${reach}`, 25], [-reach, 25]], dx: 0, dy: 0, dz: 0 }, { material: 'chrome', axis: 'y' }))));
const GLASS = yes('hek', 'h_k', 'Glazen balustrade', 'Glass balustrade');
const LOOSE = [];
const loose = (id, name, text, code, material, parameters, parts, types, more = {}) => own(STAIR(code, material), id, name, text, [B, ...parameters, HIGH(2800, 1000, 4000), MOST(), GOING(240, 200, 320), RAIL, GLASS, ...WORKED], parts, types, { formulas: climb(4), sources: RULES, ...more, v: { ...PITCH, ...more.v }, note: `${CHECK} ${MAKER}${more.note ? ` ${more.note}` : ''}` });
const THICK = size('tt', 't_t', 'Dikte trede', 'Tread thickness');
LOOSE.push(
  loose('zwevende-trap', ['Zwevende trap', 'Floating stair'], ['Trap waarvan de treden uit de wand steken, zonder zichtbare trapboom, met een glazen balustrade aan de vrije kant.', 'Stair whose treads stick out of the wall without a visible string, with a glass balustrade at the free side.'], '24.11', 'hout', [THICK, flag('ho', 'Houten treden', 'Timber treads'), flag('st', 'Treden van steen', 'Stone treads'), flag('pl', 'Treden van gezet staal', 'Treads of folded steel'), wide('in', 'd_i', 'Diepte in de wand', 'Depth in the wall', 150, 80, 250)],
    [rising('treden', 'n - 1', { z: 'o' },
      shown('trede-hout-groep', 'ho', facing('trede-hout', [[[-30, '-tt'], ['g + 10', '-tt'], ['g + 10', 0], [-30, 0]]], '-b / 2', 'b', 'oak')), shown('trede-steen-groep', 'st', facing('trede-steen', [[[-30, '-tt'], ['g + 10', '-tt'], ['g + 10', -3], ['g + 7', 0], [-27, 0], [-30, -3]]], '-b / 2', 'b', 'stone')),
      shown('trede-staal-groep', 'pl', facing('trede-staal', [[[-30, '-tt'], ['g + 10', '-tt'], ['g + 10', 0], [-30, 0]], [[-24, '6 - tt'], [-24, -6], ['g + 4', -6], ['g + 4', '6 - tt']]], '-b / 2', 'b', 'coated')),
      // The bearing is a pair of steel tubes that run from the wall into the tread.
      range(2).map((i) => box(`draagkoker-${i + 1}`, [`(g - 20) * ${i ? 0.72 : 0.28} - 20`, `(g - 20) * ${i ? 0.72 : 0.28} + 20`], ['b / 2', 'b / 2 + in'], ['-tt / 2 - min(20, tt / 2 - 8)', '-tt / 2 + min(20, tt / 2 - 8)'], 'steel')), box('kopplaat', [0, 'g - 20'], ['b / 2 + in', 'b / 2 + in + 10'], ['-tt / 2 - 60', '-tt / 2 + 60'], 'steel')),
      shown('hek-groep', 'hek', pitchedGlass('glas', 'n', '-b / 2 - 25', { low: '-tt - 0.8 * o - 30', high: 'hl - 8' }), cap('handregel', 'n', '-b / 2 - 25', { z: 'hl - 7' }), pins('klem', 'n', '-b / 2 - 15', 1, '-tt / 2'))],
    [['ho', 'hout', 'timber', [60, 80]], ['st', 'steen', 'stone', [60, 80]], ['pl', 'gezet staal', 'folded steel', [50, 70]]].flatMap(([k, d, de, ts]) => ts.flatMap((tt) => [800, 900, 1000].map((b) => type(`Zwevende trap ${b}, ${d} ${tt}`, `Floating stair ${b}, ${de} ${tt}`, { b, tt, ho: k === 'ho', st: k === 'st', pl: k === 'pl' }, [`${b} breed`, 'boomloze trap', 'zwevende treden', 'ingeklemde treden'], `${d.replace(' ', '-')}-${tt}-${b}`)))), { preview: 'hout-60-900', note: 'De wand moet de inklemming van elke trede kunnen dragen.' }),
  loose('middenboomtrap', ['Middenboomtrap', 'Stair on a central spine'], ['Trap met treden op een of twee stalen kokers onder het midden, met een steun per trede.', 'Stair with treads on one or two steel tubes under the middle, with a bracket for each tread.'], '24.11', 'staal', [THICK, flag('ho', 'Houten treden', 'Timber treads'), flag('gl', 'Glazen treden', 'Glass treads'), size('bk', 'b_k', 'Breedte koker', 'Width of the tube'), size('hk', 'h_k', 'Hoogte koker', 'Depth of the tube'), flag('tw', 'Twee kokers', 'Two tubes')],
    [set('kokers', { countY: 'if(tw, 2, 1)', stepY: 'b * 0.5', dy: 'if(tw, -b * 0.25, 0)' },
      facing('koker', [strip('k0', 'k1', '-20', '(n - 1) * g + 10', true)], '-bk / 2', 'bk', 'coated'), box('voetplaat', ['-60', 'hk * p / o + 60'], ['-bk / 2 - 50', 'bk / 2 + 50'], [-12, 0], 'coated'),
      box('kopplaat', ['(n - 1) * g + 10', '(n - 1) * g + 22'], ['-bk / 2 - 50', 'bk / 2 + 50'], ['H - o - hk * p / g', 'H - 20'], 'coated'),
      rising('steunen', 'n - 1', { z: 'o' }, facing('steun', [[[10, '-tt - 10'], ['g - 30', '-tt - 10'], ['g - 30', '(g - 30) * q + k1 - o - 2'], [10, '10 * q + k1 - o - 2']]], '-bk / 2 + 8', 'bk - 16', 'coated'), box('steunplaat', [10, 'g - 30'], ['-min(b / 2 - 60, if(tw, bk / 2 + 40, b * 0.36))', 'min(b / 2 - 60, if(tw, bk / 2 + 40, b * 0.36))'], ['-tt - 10', '-tt'], 'coated'))),
      rising('treden', 'n - 1', { z: 'o' }, shown('trede-hout-groep', 'ho', facing('trede-hout', [nosed('30', 'g + 10', 'tt')], '-b / 2', 'b', 'oak')), shown('trede-glas-groep', 'gl', facing('trede-glas', [[[-30, '-tt'], ['g + 10', '-tt'], ['g + 10', 0], [-30, 0]]], '-b / 2', 'b', 'glass'))),
      shown('hek-groep', 'hek', [-1, 1].map((s, i) => [pitchedGlass(`glas-${i + 1}`, 'n', `${s} * (b / 2 + 25)`, { low: '-tt - 0.8 * o - 30', high: 'hl - 8' }), cap(`handregel-${i + 1}`, 'n', `${s} * (b / 2 + 25)`, { z: 'hl - 7' }), pins(`klem-${i + 1}`, 'n', `${s} * (b / 2 + 15)`, -s, '-tt / 2', { reach: 28 })]))],
    [['ho', 'hout', 'timber', 45], ['gl', 'glas', 'glass', 33]].flatMap(([k, d, de, tt]) => [[800, 100, 200, false], [900, 100, 200, false], [1000, 150, 250, false], [1200, 150, 250, false], [1200, 80, 160, true], [1500, 100, 200, true]].map(([b, bk, hk, tw]) => type(`Middenboomtrap ${b}, ${d}, ${tw ? 'twee kokers' : 'koker'} ${bk} x ${hk}`, `Spine stair ${b}, ${de}, ${tw ? 'two tubes' : 'tube'} ${bk} x ${hk}`, { b, tt, ho: k === 'ho', gl: k === 'gl', bk, hk, tw }, [`${b} breed`, 'middenboom', 'kokertrap', 'ruggengraattrap', `koker ${bk}x${hk}`], `${d}-${b}-${tw ? '2x' : ''}${bk}x${hk}`))), { v: { k1: 'o - tt - 30 - 30 * q', k0: 'k1 - hk * p / g' }, preview: 'hout-1000-150x250' }),
  loose('glazen-trap', ['Trap met glazen treden', 'Stair with glass treads'], ['Trap met treden van gelaagd glas in rubber op hoeklijnen tussen twee stalen of glazen trapbomen.', 'Stair with treads of laminated glass in rubber on angles between two strings of steel or glass.'], '24.11', 'glas', [THICK, size('hs', 'h_s', 'Hoogte trapboom', 'Depth of the string'), size('ts', 't_s', 'Dikte trapboom', 'Thickness of the string'), flag('gb', 'Glazen trapbomen', 'Glass strings')],
    [rising('treden', 'n - 1', { z: 'o' }, range(3).map((i) => box(`trede-ruit-${i + 1}`, [-30, 'g + 10'], ['-b / 2 + 5', 'b / 2 - 5'], [`-tt + ${i} * (tt + 1.5) / 3`, `-tt + ${i + 1} * (tt + 1.5) / 3 - 1.5`], 'glass')), range(2).map((i) => box(`trede-folie-${i + 1}`, [-29, 'g + 9'], ['-b / 2 + 6', 'b / 2 - 6'], [`-tt + ${i + 1} * (tt + 1.5) / 3 - 1.5`, `-tt + ${i + 1} * (tt + 1.5) / 3`], 'white')), [0.2, 0.5, 0.8].map((f, i) => box(`antislipstrook-${i + 1}`, [`-24 + ${i * 14}`, `-18 + ${i * 14}`], ['-b / 2 + 40', 'b / 2 - 40'], [0, 0.6], 'white')),
      range(2).map((i) => [box(`rubber-${i + 1}`, [-10, 'g - 10'], i ? ['b / 2 - 45', 'b / 2 - 5'] : ['5 - b / 2', '45 - b / 2'], ['-tt - 5', '-tt'], 'rubber'), leg(`hoeklijn-plek-${i + 1}`, { dy: `${i ? 1 : -1} * b / 2`, dz: '-tt - 5' }, sideways(`hoeklijn-${i + 1}`, [[[0, 0], [0, -50], [6, -50], [6, -6], [50, -6], [50, 0]].map(([y, z]) => [i ? -y : y, z])], -10, 'g', 'chrome'))])),
      shown('stalen-bomen', 'if(gb, 0, 1) > 0', strings('boom', { to: '(n - 1) * g + 20', flat: true, cap: 'H + 35', paint: 'coated' }).flat(9)), shown('glazen-bomen', 'gb', range(2).map((i) => facing(`glasboom-${i + 1}`, [strip('c0', 'c1', '-40', '(n - 1) * g + 20', true)], i ? 'b / 2' : '-b / 2 - ts', 'ts', 'glass'))),
      range(2).map((i) => box(`voetschoen-${i + 1}`, [-60, 'max(60, -c0 / q + 30)'], i ? ['b / 2 - 8', 'b / 2 + ts + 8'] : ['-b / 2 - ts - 8', '8 - b / 2'], [-10, 0], 'coated')),
      shown('hek-groep', 'hek', [-1, 1].map((s, i) => [pitchedGlass(`glas-${i + 1}`, 'n', `${s} * (b / 2 + ts + 28)`, { low: '-120', high: 'hl - 8' }), cap(`handregel-${i + 1}`, 'n', `${s} * (b / 2 + ts + 28)`, { z: 'hl - 7' }), rising(`klem-${i + 1}-plaatsen`, 'max(1, round((n - 1.6) / 2))', { x: '0.5 * g', y: `${s} * (b / 2 + ts + 14)`, z: '1.5 * o', times: 2 }, [-1, 1].map((k, j) => leg(`klem-${i + 1}-plek-${j + 1}`, { dx: `${k} * 0.27 * g`, dz: `${k} * 0.27 * o - 60` }, node(`klem-${i + 1}-${j + 1}`, 'turn', { section: [[-14, 0], [30, 0], [30, 25], [24, 25], [24, 9], [5, 9], [5, 20], [-14, 20]].map(([v, r]) => [-s * v, r]).sort(() => 0), dx: 0, dy: 0, dz: 0 }, { material: 'chrome', axis: 'y' }))))]))],
    [[false, 'stalen bomen', 'steel strings', 220, 12], [true, 'glazen bomen', 'glass strings', 320, 33]].flatMap(([gb, d, de, hs, ts]) => [[800, 33], [900, 33], [1000, 39], [1200, 45]].map(([b, tt]) => type(`Glazen trap ${b}, ${d}, glas ${tt}`, `Glass stair ${b}, ${de}, glass ${tt}`, { b, tt, hs, ts, gb }, [`${b} breed`, 'glastrap', 'glazen treden', 'gelaagd glas'], `${gb ? 'glas' : 'staal'}-${b}`))), { v: { c1: STRUNG.c1, c0: STRUNG.c0 }, preview: 'staal-900' }),
);

// --- Prefabricated flights and stairs for work ------------------------------------------------------
const OTHER = [];
OTHER.push(
  own(STAIR('24.11', 'beton-prefab', 'IfcStairFlight', 350), 'betontrap-prefab', ['Prefab betontrap met oplegnokken', 'Precast concrete flight with bearing nibs'], ['Rechte prefab trap van beton met een oplegnok aan de kop, rubber oplegging, hijsankers en een antislipprofiel in elke trede.', 'Straight precast concrete flight with a bearing nib at the head, a rubber bearing, lifting anchors and an anti-slip profile in every tread.'],
    [B, SLAB, flag('na', 'Aluminium neusprofiel', 'Aluminium nosing'), flag('ns', 'Ingestorte antislipstrip', 'Cast-in anti-slip strip'), HIGH(2990, 800, 4000), MOST(188, 150, 220), GOING(250, 220, 320), wide('no', 'l_n', 'Lengte oplegnok', 'Length of the nib', 150, 100, 250), wide('nh', 'h_n', 'Hoogte oplegnok', 'Height of the nib', 100, 80, 130), ...WORKED],
    [concreteFlight('trap', 'n', { nib: ['no', 'nh'], paint: 'cast' }), box('oplegrubber', ['n * g + 0.3 * no', 'n * g + 0.9 * no'], ['-b / 2 + 100', 'b / 2 - 100'], ['H - nh - 10', 'H - nh'], 'rubber'), box('voetvoeg', [20, 'min(160, zak * g / o - 5)'], ['-b / 2', 'b / 2'], [-15, 0], 'stone'),
      shown('neus-groep', 'na', rising('neuzen', 'n', { z: 'o' }, sideways('neusprofiel-vlak', [[['-b / 2 + 40', 0], ['b / 2 - 40', 0], ['b / 2 - 40', 3], ['-b / 2 + 40', 3]]], 0, 42, 'alu'), box('neusprofiel-lip', [-3, 0], ['-b / 2 + 40', 'b / 2 - 40'], [-25, 3], 'alu'), range(3).map((i) => box(`neusprofiel-inlage-${i + 1}`, [8 + 11 * i, 14 + 11 * i], ['-b / 2 + 42', 'b / 2 - 42'], [3, 4.5], 'black')))),
      shown('strip-groep', 'ns', rising('strips', 'n', { z: 'o' }, range(2).map((i) => box(`antislipstrip-${i + 1}`, [30 + 25 * i, 40 + 25 * i], ['-b / 2 + 60', 'b / 2 - 60'], [0, 2], 'black')))),
      rising('hijsplaatsen', 2, { x: '1.5 * g', z: '2 * o', times: 'n - 4' }, range(2).map((i) => post(`hijshuls-${i + 1}`, [[0, 9], [0, 16], [1.5, 16], [1.5, 9]], 'zinc', { dy: `${i ? 1 : -1} * (b / 2 - 180)` })))],
    [['neusprofiel', 'nosing', true, false], ['antislipstrip', 'anti-slip strip', false, true], ['glad', 'plain', false, false]].flatMap(([d, de, na, ns]) => [[900, 150], [1000, 160], [1100, 160], [1200, 180], [1500, 200]].map(([b, ts]) => type(`Prefab betontrap ${b} x ${ts}, ${d}`, `Precast flight ${b} x ${ts}, ${de}`, { b, ts, na, ns }, [`${b} breed`, 'prefab trap', 'trapelement', 'oplegnok'], `${d}-${b}`))),
    { v: { ...PITCH, ...SINK }, formulas: climb(5), sources: RULES, preview: 'neusprofiel-1200', note: `${CHECK} ${MAKER} Zonder wapening getekend.` }),
  own(STAIR('24.11', 'metaal-aluminium', 'IfcStair', 350), 'steigertrap', ['Steigertrap', 'Scaffold stair flight'], ['Losse trap van aluminium voor in een steigervak, met een horizontaal stuk onder en boven en haken die over de liggers vallen.', 'Loose aluminium flight for a scaffold bay, with a level piece at the foot and the head and hooks that drop over the ledgers.'],
    [B, size('L', 'L', 'Vaklengte', 'Bay length'), size('H', 'H', 'Slaghoogte', 'Lift height'), whole('nt', 'n_t', 'Aantal treden', 'Number of treads', 9, 6, 12), yes('hek', 'h_k', 'Leuning', 'Handrail')],
    [leg('trap-plaats', { dx: '-L / 2' },
      range(2).map((i) => facing(`trapboom-${i + 1}`, [[[60, -90], ['lb', -90], ['L - lb + 60 * sa', 'H - 90'], ['L - 60', 'H - 90'], ['L - 60', 'H + 30'], ['L - lb', 'H + 30'], ['lb - 60 * sa', 30], [60, 30]]], i ? 'b / 2 - 30' : '-b / 2', 30, 'alu')),
      pose('treden-lijn', { countX: 'nt', stepX: 'st', lean: 'ah', dx: 'lb + st * cos(ah)', dz: 'st * sin(ah)' }), pose('trede-stand', { lean: '-ah' }, 'treden-lijn'), on('trede-stand', facing('trede', [[[-90, -28], [-86, -28], [-86, -4], [86, -4], [86, -28], [90, -28], [90, 0], [-90, 0]]], '-b / 2 + 30', 'b - 60', 'alu'), range(5).map((i) => box(`trede-ribbel-${i + 1}`, [-72 + 34 * i, -64 + 34 * i], ['-b / 2 + 34', 'b / 2 - 34'], [0, 2.5], 'alu'))),
      [['onder', '60', 'lb - 40', 0], ['boven', 'L - lb + 40', 'L - 60', 'H']].map(([name, x0, x1, z]) => leg(`${name}-dek-plaats`, { dz: z }, facing(`${name}-dek`, [[[x0, -30], [`${x0} + 4`, -30], [`${x0} + 4`, -4], [`${x1} - 4`, -4], [`${x1} - 4`, -30], [x1, -30], [x1, 0], [x0, 0]]], '-b / 2 + 30', 'b - 60', 'alu'))),
      [[0, 0, 1], ['L', 'H', -1]].map(([x, z, s], i) => range(2).map((k) => leg(`haak-plek-${2 * i + k + 1}`, { dx: x, dy: `${k ? 1 : -1} * (b / 2 - 60)`, dz: z }, facing(`haak-${2 * i + k + 1}`, [[...range(9).map((j) => [(s * 26 * Math.cos((j * Math.PI) / 8 )).toFixed(2), (-24 + 26 * Math.sin((j * Math.PI) / 8)).toFixed(2)]), [-26 * s, -40], [-34 * s, -40], ...range(9).map((j) => [(-s * 34 * Math.cos((j * Math.PI) / 8)).toFixed(2), (-24 + 34 * Math.sin((j * Math.PI) / 8)).toFixed(2)]), [34 * s, -40], [62 * s, -40], [62 * s, -52], [26 * s, -52]]], -20, 40, 'zinc')))),
      shown('hek-groep', 'hek', range(2).map((i) => [rods(`leuning-${i + 1}`, [[[120, 0, 950], ['lb', 0, 950]], [['lb', 0, 950], ['L - lb', 0, 'H + 950']], [['L - lb', 0, 'H + 950'], ['L - 120', 0, 'H + 950']], [[120, 0, 500], ['lb', 0, 500]], [['lb', 0, 500], ['L - lb', 0, 'H + 500']], [['L - lb', 0, 'H + 500'], ['L - 120', 0, 'H + 500']], [[120, 0, -30], [120, 0, 950]], [['L - 120', 0, 'H - 30'], ['L - 120', 0, 'H + 950']], [['lb', 0, -40], ['lb', 0, 950]], [['L - lb', 0, 'H - 40'], ['L - lb', 0, 'H + 950']], [['L / 2', 0, 'H / 2 - 40'], ['L / 2', 0, 'H / 2 + 950']]], 33.7, 'alu', 10)].map((n) => leg(`leuning-plek-${i + 1}`, { dy: `${i ? 1 : -1} * (b / 2 + 17)` }, n)))))],
    [[2070, 640], [2570, 640], [3070, 640], [2570, 940], [3070, 940]].flatMap(([L, b]) => [1500, 2000].map((H) => type(`Steigertrap ${L} x ${H}, ${b} breed`, `Scaffold flight ${L} x ${H}, ${b} wide`, { L, H, b }, [`${L}x${H}`, 'bouwtrap', 'steiger', 'traptoren', 'vaktrap'], `${L}x${H}x${b}`))),
    { v: { lb: '320', ah: angle('H', 'L - 2 * lb'), sa: 'H / sqrt(H * H + (L - 2 * lb) * (L - 2 * lb))', st: 'sqrt(H * H + (L - 2 * lb) * (L - 2 * lb)) / (nt + 1)' }, note: 'Volg voor het opbouwen de aanwijzingen van de steigerbouwer.' }),
);

/** Stair, platform and stair down again; `there` is the way back. */
const crossing = (id, name, text, material, rows, more) => own(STAIR('24.12', material, 'IfcStair', 350), id, name, text,
  [B, ...DECK.slice(0, 2), wide('H', 'H', 'Hoogte platform', 'Height of the platform', 1000, 400, 2500), wide('lp', 'l_p', 'Lengte platform', 'Length of the platform', 800, 500, 4000), MOST(220, 170, 250), wide('dt', 'd_t', 'Diepte trede', 'Tread depth', 240, 180, 320), wide('hl', 'h_l', 'Hoogte leuning', 'Height of the handrail', 1000, 900, 1100), size('hs', 'h_s', 'Hoogte trapboom', 'Depth of the string'), size('ts', 't_s', 'Dikte trapboom', 'Thickness of the string'), ...PITCHED(45, 35, 60)],
  more.parts, rows, { v: { ...PITCH, c1: 'o + 25', c0: 'c1 - hs * p / g', xe: '(n - 1) * g' }, formulas: steepClimb(2), preview: more.preview, note: more.note });
const alloyFlight = (id) => [rising(`${id}-treden`, 'n - 1', { z: 'o' }, steelTread(`${id}-trede`, 'b', '(dt - 30)')), strings(`${id}-boom`, { to: 'xe', flat: true, cap: 'H', paint: 'coated' }), range(2).map((i) => [box(`${id}-voet-${i + 1}`, [-40, 'max(60, -c0 / q)'], i ? ['b / 2 + ts', 'b / 2 + ts + 50'] : ['-b / 2 - ts - 50', '-b / 2 - ts'], [0, 6], 'coated'), loopRail(`${id}-hek-${i + 1}`, 'n', `${i ? 1 : -1} * (b / 2 + ts + 21)`)])];
const alloyDeck = (l) => leg('platform-plaats', { dx: 'xe', dz: 'H' }, shown('platform-rooster-groep', 'ro', grating('platform-rooster', [6, `${l} - 6`], 'b')), shown('platform-plaat-groep', 'tr', box('platform-plaat', [0, l], ['-b / 2', 'b / 2'], [-6, 0], 'coated')), range(2).map((i) => [box(`platform-balk-${i + 1}`, [0, l], i ? ['b / 2', 'b / 2 + ts'] : ['-b / 2 - ts', '-b / 2'], ['-hs', 0], 'coated'), box(`platform-kop-${i + 1}`, i ? [`${l} - 6`, l] : [0, 6], ['-b / 2', 'b / 2'], [-80, -6], 'coated'), loopLevel(`platform-hek-${i + 1}`, [0, `${i ? 1 : -1} * (b / 2 + ts + 21)`], 0, l, 0)]));
const inAlu = (parts) => repaint(repaint(parts, 'coated', 'alu'), 'zinc', 'alu').filter((n) => !/trede-hout|hoeklijn/.test(n.id));
const crossTypes = (nl, en, words, sizes) => DECKS.slice(0, 2).flatMap(([d, de, v]) => [45, 60].flatMap((a) => sizes.map((b) => type(`${nl} ${b}, ${a} graden, ${d}`, `${en} ${b}, ${a} degrees, ${de}`, { b, hs: 150, ts: 6, ro: v.ro, tr: v.tr, a }, [`${b} breed`, d, ...words], `${d}-${a}-${b}`))));
OTHER.push(
  crossing('overstaptrap', ['Overstaptrap', 'Crossover stair'], ['Trap op, platform en trap af om over leidingen, een dakrand of een transportband te stappen.', 'Stairs up, a platform and stairs down to step over pipes, a roof edge or a conveyor.'], 'metaal-aluminium', crossTypes('Overstaptrap', 'Crossover stair', ['overstap', 'dakovergang', 'leidingbrug', 'overbrugging'], [600, 800, 1000]),
    { preview: 'rooster-45-800', note: MAKER, parts: inAlu([alloyFlight('op'), leg('terug', { dx: '2 * xe + lp', swing: 180 }, alloyFlight('af')), alloyDeck('lp')]) }),
  crossing('platformtrap', ['Verrijdbare platformtrap', 'Mobile platform stair'], ['Trap met een werkplatform op een onderstel met zwenkwielen en rem, en een hek rondom.', 'Stair with a work platform on an undercarriage with braked castors, and a railing round it.'], 'metaal-aluminium', crossTypes('Platformtrap', 'Platform stair', ['bordestrap verrijdbaar', 'magazijntrap', 'werkplatform', 'trap op wielen'], [600, 800]),
    { preview: 'rooster-60-600', note: 'Zet de wielen op de rem voordat iemand de trap op gaat.', parts: inAlu([alloyFlight('op'), alloyDeck('lp'), loopLevel('platform-hek-3', ['xe + lp - 21', '-b / 2 - ts'], 90, 'b + 2 * ts', 'H'),
      range(2).map((i) => [box(`poot-${i + 1}`, ['xe + lp - 46', 'xe + lp - 6'], i ? ['b / 2 + ts', 'b / 2 + ts + 40'] : ['-b / 2 - ts - 40', '-b / 2 - ts'], [160, 'H'], 'coated'), box(`onderligger-${i + 1}`, ['max(90, -c0 / q)', 'xe + lp - 46'], i ? ['b / 2 + ts', 'b / 2 + ts + 40'] : ['-b / 2 - ts - 40', '-b / 2 - ts'], [160, 200], 'coated'),
        rods(`schoor-${i + 1}`, [[['xe + lp - 40', `${i ? 1 : -1} * (b / 2 + ts + 20)`, 200], ['xe + 20', `${i ? 1 : -1} * (b / 2 + ts + 20)`, 'H - hs / 2']]], 30, 'coated', 10)]), box('achterligger', ['xe + lp - 46', 'xe + lp - 6'], ['-b / 2 - ts', 'b / 2 + ts'], [160, 200], 'coated'),
      [['xe + lp - 26', -1], ['xe + lp - 26', 1], ['max(140, 60 - c0 / q)', -1], ['max(140, 60 - c0 / q)', 1]].map(([x, k], i) => leg(`wiel-plaats-${i + 1}`, { dx: x, dy: `${k} * (b / 2 + ts + 20)` }, node(`wiel-${i + 1}`, 'turn', { section: [[-16, 0], [16, 0], [16, 56], [12, 62.5], [-12, 62.5], [-16, 56]], dx: 0, dy: 0, dz: 62.5 }, { material: 'rubber', axis: 'y' }), range(2).map((j) => facing(`vork-${2 * i + j + 1}`, [[[-14, 50], [14, 50], [28, 140], [-28, 140]]], j ? 18 : -22, 4, 'zinc')), box(`vorkplaat-${i + 1}`, [-45, 45], [-45, 45], [140, 146], 'zinc'), can(`draaikrans-${i + 1}`, 146, 160, 50, 'zinc'))),
    ]) }),
  own(STAIR('24.11', 'beton', 'IfcStair'), 'tribunetrap', ['Tribunetrap', 'Seating stair'], ['Brede trap met hoge zittreden van hout op een betonnen of stalen onderbouw en een loopstrook met tussentreden.', 'Wide stair with high timber seating steps on a base of concrete or steel and a walking lane with steps in between.'],
    [B, wide('bl', 'b_l', 'Breedte loopstrook', 'Width of the walking lane', 1200, 800, 3000), whole('nr', 'n_r', 'Aantal zitrijen', 'Number of seating rows', 5, 2, 12), wide('os', 'o_s', 'Hoogte zittrede', 'Height of a seating step', 380, 300, 480), wide('ds', 'd_s', 'Diepte zittrede', 'Depth of a seating step', 800, 600, 1200), flag('li', 'Loopstrook aan de linkerkant', 'Walking lane at the left'), flag('ho', 'Houten bekleding', 'Timber facing'), flag('ku', 'Zitkussens', 'Seat cushions')],
    [node('onderbouw-doorsnede', 'flight', { count: 'nr', riser: 'os', going: 'ds', t: 'min(250, 0.8 * os)', nibDepth: 1, nibHeight: 'min(250, 0.8 * os) * sqrt(os * os + ds * ds) / ds / 2 + 1' }), node('onderbouw', 'piece', { x0: '-b / 2', length: 'b', swing: -90 }, { profile: 'onderbouw-doorsnede', material: 'stone' }),
      pose('rij-lijn', { countX: 'nr', stepX: 'sqrt(os * os + ds * ds)', lean: 'as', dz: 'os' }), pose('rij', { lean: '-as' }, 'rij-lijn'), on('rij',
        shown('bekleding', 'ho', leg('zitdelen-plaats', { dy: 'zs * bl / 2' }, range(6).map((i) => box(`zitdeel-${i + 1}`, [`${i} * ds / 6 - 20`, `${i + 1} * ds / 6 - 26`], ['(bl - b) / 2 + 5', '(b - bl) / 2'], [18, 45], 'oak')), range(6).map((i) => box(`regel-${i + 1}`, [0, 'ds - 30'], [`-(b - bl) / 2 + 60 + ${i} * (b - bl - 160) / 5`, `-(b - bl) / 2 + 100 + ${i} * (b - bl - 160) / 5`], [0, 18], 'pine')), range(3).map((i) => box(`frontdeel-${i + 1}`, [-20, 0], ['(bl - b) / 2 + 5', '(b - bl) / 2'], [`-os + 8 + ${i} * (os + 5) / 3`, `-os + ${i + 1} * (os + 5) / 3`], 'oak')))),
        shown('kussens', 'ku', leg('kussen-plaats', { dy: 'zs * bl / 2' }, set('kussen-rij', { countY: 'max(1, round((b - bl) / 1500))', stepY: '(b - bl) / max(1, round((b - bl) / 1500))', dy: '-(b - bl) / 2 + (b - bl) / max(1, round((b - bl) / 1500)) / 2' }, box('kussen', [0, 380], [-250, 250], ['if(ho, 45, 0)', 'if(ho, 45, 0) + 40'], 'teal')))),
        leg('tussentrede-plaats', { dy: '-zs * (b - bl) / 2' }, box('tussentrede', ['-ds / 2', 0], ['-bl / 2', 'bl / 2'], ['-os', '-os / 2'], 'stone'), range(2).map((i) => box(`trapneus-${i + 1}`, i ? ['-ds / 2 + 20', '-ds / 2 + 60'] : [20, 60], ['-bl / 2 + 40', 'bl / 2 - 40'], i ? ['-os / 2', '3 - os / 2'] : [0, 3], 'black'))))],
    [[3000, false, false], [3000, true, false], [4000, true, false], [4000, true, true], [5000, true, false], [6000, true, true], [8000, true, true]].flatMap(([b, ho, ku]) => [false, true].map((li) => type(`Tribunetrap ${b}, ${ho ? 'hout' : 'beton'}${ku ? ' met kussens' : ''}, loopstrook ${li ? 'links' : 'rechts'}`, `Seating stair ${b}, ${ho ? 'timber' : 'concrete'}${ku ? ' with cushions' : ''}, lane at the ${li ? 'left' : 'right'}`, { b, ho, ku, li }, [`${b} breed`, 'zittrap', 'zittribune', 'aulatrap', 'schooltrap'], `${b}-${ho ? 'hout' : 'beton'}${ku ? '-kussens' : ''}-${li ? 'links' : 'rechts'}`))),
    { v: { zs: 'if(li, 1, -1)', as: angle('os', 'ds') }, preview: '4000-hout-kussens-rechts', note: MAKER }),
);

// --- Loft ladders -----------------------------------------------------------------------------------
const HATCH = [size('bo', 'b_o', 'Breedte luikopening', 'Width of the opening'), size('lo', 'l_o', 'Lengte luikopening', 'Length of the opening'), wide('H', 'H', 'Hoogte tot de zoldervloer', 'Height to the loft floor', 2700, 2300, 3300), wide('df', 'd_f', 'Dikte zoldervloer', 'Thickness of the loft floor', 250, 120, 400), wide('hi', 'h_i', 'Hoogte bak', 'Height of the casing', 140, 100, 300)];
/** The casing in the ceiling and its leaf, that hangs open at the far end; the opening is centred on x = 0. */
const hatch = () => leg('bak-plaats', { dz: 'H - df' },
  range(2).map((i) => box(`bak-langs-${i + 1}`, ['-lo / 2', 'lo / 2'], i ? ['bo / 2 - 18', 'bo / 2'] : ['-bo / 2', '18 - bo / 2'], [0, 'hi'], 'pine')), range(2).map((i) => box(`bak-kop-${i + 1}`, i ? ['lo / 2 - 18', 'lo / 2'] : ['-lo / 2', '18 - lo / 2'], ['-bo / 2 + 18', 'bo / 2 - 18'], [0, 'hi'], 'pine')),
  range(2).map((i) => box(`aftimmerlat-langs-${i + 1}`, ['-lo / 2 - 40', 'lo / 2 + 40'], i ? ['bo / 2 - 12', 'bo / 2 + 40'] : ['-bo / 2 - 40', '12 - bo / 2'], [-15, 0], 'white')), range(2).map((i) => box(`aftimmerlat-kop-${i + 1}`, i ? ['lo / 2 - 12', 'lo / 2 + 40'] : ['-lo / 2 - 40', '12 - lo / 2'], ['12 - bo / 2', 'bo / 2 - 12'], [-15, 0], 'white')),
  leg('luik-plaats', { dx: 'lo / 2 - 20', dz: -18, lean: -28 }, box('luik', [-36, 0], [0, 0].map((_, i) => `${i ? '' : '-'}(bo / 2 - 22)`), ['60 - lo', 0], 'white')));
OTHER.push(
  own(STAIR('24.31', 'metaal-aluminium', 'IfcStair', 350), 'zoldertrap-schaar', ['Schaartrap voor de zolder', 'Scissor loft ladder'], ['Uittrekbare zoldertrap met treden aan een schaar van aluminium, in een bak met een geïsoleerd luik.', 'Concertina loft ladder with treads on aluminium scissors, in a casing with an insulated hatch.'],
    [...HATCH, slope('a', 'α', 'Hellingshoek', 'Pitch', 65, 60, 72), wide('om', 'o_m', 'Grootste optrede', 'Greatest rise allowed', 260, 220, 280), many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise')],
    [hatch(), leg('schaar-plaats', { dx: '-(n - 1) * o / tan(a) - (80 - lo / 2)' },
      rising('treden', 'n - 1', { z: 'o' }, box('trede', [-50, 60], ['-bt / 2', 'bt / 2'], [-6, 0], 'alu'), range(2).map((i) => box(`trede-omzetting-${i + 1}`, i ? [57, 60] : [-50, -47], ['-bt / 2', 'bt / 2'], [-30, -6], 'alu')), range(3).map((i) => box(`trede-ribbel-${i + 1}`, [-36 + 30 * i, -28 + 30 * i], ['-bt / 2 + 20', 'bt / 2 - 20'], [0, 2], 'alu')), rods('draaipunt', [-42, 52].flatMap((x) => [-1, 1].map((k) => [[x, `${k} * (bt / 2 - 3)`, -14], [x, `${k} * (bt / 2 + 22)`, -14]])), 10, 'zinc', 8)),
      // Between two treads the arms cross: from the front of one to the back of the next, and the other way.
      rising('schaar', 'n - 1', { z: 'o' }, range(2).map((i) => rods(`schaararm-${i + 1}`, [[[-42, `${i ? 1 : -1} * (bt / 2 + 7)`, -14], ['g + 52', `${i ? 1 : -1} * (bt / 2 + 7)`, 'o - 14']], [[52, `${i ? 1 : -1} * (bt / 2 + 16)`, -14], ['g - 42', `${i ? 1 : -1} * (bt / 2 + 16)`, 'o - 14']]], 12, 'alu', 4))),
      range(2).map((i) => [rods(`steunpoot-${i + 1}`, [[['8 - g', `${i ? 1 : -1} * (bt / 2 + 11)`, 6], [-42, `${i ? 1 : -1} * (bt / 2 + 11)`, 'o - 14']], [['8 - g', `${i ? 1 : -1} * (bt / 2 + 11)`, 6], [52, `${i ? 1 : -1} * (bt / 2 + 11)`, 'o - 14']]], 12, 'alu', 4), can(`voetdop-${i + 1}`, 0, 16, 34, 'rubber', { dy: `${i ? 1 : -1} * (bt / 2 + 11)`, dx: '8 - g' })])), box('bovenplaat', ['lo / 2 - 126', 'lo / 2 - 18'], ['-bt / 2 - 20', 'bt / 2 + 20'], ['H - 6', 'H'], 'alu')],
    [[500, 700], [500, 800], [600, 900], [600, 1000], [600, 1200], [700, 700], [700, 800], [700, 900], [700, 1100], [700, 1200], [800, 1200]].map(([bo, lo]) => type(`Schaartrap, opening ${lo} x ${bo}`, `Scissor ladder, opening ${lo} x ${bo}`, { bo, lo }, [`${lo}x${bo}`, 'zoldertrap', 'harmonicatrap', 'vlizotrap'], `${lo}x${bo}`)),
    { v: { g: 'o / tan(a)', q: 'tan(a)', p: 'o / sin(a)', bt: 'bo - 180' }, formulas: climb(7).slice(0, 2), preview: '1200x700', note: 'Getekend in uitgetrokken stand.' }),
  own(STAIR('24.31', 'hout-vuren', 'IfcStair', 350), 'schuiftrap-zolder', ['Schuiftrap voor de zolder', 'Sliding loft ladder'], ['Houten zoldertrap in twee of drie delen die langs elkaar schuiven, in een bak met een geïsoleerd luik.', 'Timber loft ladder in two or three sections that slide along each other, in a casing with an insulated hatch.'],
    [...HATCH, flag('dr', 'Driedelig', 'Three sections'), slope('a', 'α', 'Hellingshoek', 'Pitch', 66, 60, 72), wide('om', 'o_m', 'Grootste optrede', 'Greatest rise allowed', 250, 220, 280), many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise')],
    [hatch(), leg('ladder-plaats', { dx: '-(n - 1) * o / tan(a) - (80 - lo / 2)' }, range(3).map((k) => {
      // Section k lies k strings further back, square to the ladder, and overlaps the one before.
      const parts = 'if(dr, 3, 2)';
      const [from, to] = [`(n - 1) * p * ${k} / ${parts} - ${k ? 260 : 0}`, `(n - 1) * p * ${k + 1} / ${parts} + ${k === 2 ? 0 : `if(${k + 1} < ${parts}, 60, 0)`}`];
      return shown(`deel-groep-${k + 1}`, `${k} < ${parts}`, leg(`deel-${k + 1}`, { lean: 'a', dz: 'o' }, range(2).map((i) => facing(`ladderboom-${2 * k + i + 1}`, [k ? [[from, -95], [to, -95], [to, 0], [from, 0]] : [['-o / sin(a) + 95 / tan(a)', -95], [to, -95], [to, 0], ['-o / sin(a)', 0]]], `${i ? 1 : -1} * (bt / 2 - ${k} * 27 - 12) - 12`, 24, 'pine')), range(2).map((i) => box(`schuifbeslag-${2 * k + i + 1}`, [`${to} - 90`, `${to} - 40`], [`${i ? 1 : -1} * (bt / 2 - ${k} * 27) - 6`, `${i ? 1 : -1} * (bt / 2 - ${k} * 27) + 6`], [-100, 5], 'zinc')))); }),
      rising('sporten', 'n - 1', { z: 'o' }, box('sport', ['-10', '75'], ['-bt / 2 + 78', 'bt / 2 - 78'], [-22, 0], 'pine')),
      leg('stang-plaats', { lean: 'a', dz: 'o' }, bar('trapstang', [['(n - 1) * p * 0.45', 10], ['(n - 1) * p * 0.45', 80], ['(n - 1) * p * 0.85', 80], ['(n - 1) * p * 0.85', 10]], 22, 'zinc', { r: 40, dy: '-bt / 2 + 12' }))),
      range(2).map((i) => rods(`trekveer-${i + 1}`, [[['lo / 2 - 40', `${i ? 1 : -1} * (bo / 2 - 26)`, 'H - df + 30'], ['-lo / 2 + 120', `${i ? 1 : -1} * (bo / 2 - 26)`, 'H - df + hi - 30']]], 14, 'steel', 8))],
    [false, true].flatMap((dr) => [[600, 1100], [600, 1200], [700, 1100], [700, 1200], [700, 1300], [700, 1400]].map(([bo, lo]) => type(`Schuiftrap ${dr ? 'driedelig' : 'tweedelig'}, opening ${lo} x ${bo}`, `Sliding ladder in ${dr ? 'three' : 'two'} sections, opening ${lo} x ${bo}`, { bo, lo, dr }, [`${lo}x${bo}`, 'zoldertrap', 'zolderladder', 'uitschuifbare trap'], `${dr ? 'driedelig' : 'tweedelig'}-${lo}x${bo}`))),
    { v: { g: 'o / tan(a)', q: 'tan(a)', p: 'o / sin(a)', bt: 'bo - 120' }, formulas: climb(7).slice(0, 2), preview: 'driedelig-1200x700', note: 'Getekend in uitgeschoven stand.' }),
);

// --- Ramps ------------------------------------------------------------------------------------------
// The slope is a rise of one on `x`. A rail follows the pieces of a ramp: each has its start, length and rise.
const RAMP = [B, wide('H', 'H', 'Hoogteverschil', 'Difference in level', 500, 100, 1000), whole('x', '1:x', 'Helling 1 op', 'Slope one in', 16, 6, 25)];
const rampRail = (id, y, pieces, { paint = 'steel', low = true, kerb = 0 } = {}) => [
  rods(`${id}-leuning`, pieces.map(([x, z, l, h]) => [[x, y, `${z} + hl - 21`], [`${x} + ${l}`, y, `${z} + ${h} + hl - 21`]]), 42.4, paint, 12),
  low ? rods(`${id}-lage-leuning`, pieces.map(([x, z, l, h]) => [[x, y, `${z} + hl - 221`], [`${x} + ${l}`, y, `${z} + ${h} + hl - 221`]]), 33.7, paint, 10) : [],
  pieces.map(([x, z, l, h], i) => { const m = `max(1, round((${l}) / 1400))`; const last = i === pieces.length - 1; return [pose(`${id}-stijlrij-${i + 1}`, { countX: `${m}${last ? ' + 1' : ''}`, stepX: `sqrt((${l}) * (${l}) + (${h}) * (${h})) / ${m}`, lean: h === 0 ? 0 : `ah`, dx: x, dy: y, dz: z }), pose(`${id}-stijlstand-${i + 1}`, { lean: h === 0 ? 0 : '-ah' }, `${id}-stijlrij-${i + 1}`), on(`${id}-stijlstand-${i + 1}`, rods(`${id}-stijl-${i + 1}`, [[[0, 0, kerb], [0, 0, 'hl - 21']]], 42.4, paint, 12), rods(`${id}-voetplaat-${i + 1}`, [[[0, 0, kerb], [0, 0, `${kerb} + 10`]]], 100, paint, 14))]; }),
];
const rampTypes = (nl, en, rows, words) => rows.map(([b, x, H, tb]) => type(`${nl} ${b}, 1:${x}, ${H} hoog${tb ? ', met tussenbordes' : ''}`, `${en} ${b}, 1:${x}, ${H} high${tb ? ', with a landing' : ''}`, { b, x, H, ...(tb === undefined ? {} : { tb }) }, [`1:${x}`, `${b} breed`, ...words], `${b}-1op${x}-${H}${tb ? '-tussenbordes' : ''}`));
const RAILED = [wide('hl', 'h_l', 'Hoogte leuning', 'Height of the handrail', 900, 800, 1100), yes('hv', 'h_v', 'Leuning aan de voorzijde', 'Railing at the front'), yes('ha', 'h_a', 'Leuning aan de achterzijde', 'Railing at the back')];
const LONG = { name: 'L', symbol: 'L', kind: 'length', unit: 'mm', role: 'computed', names: [{ language: 'nl', text: 'Lengte van de helling' }, { language: 'en', text: 'Length of the slope' }] };
const SLOPING = [{ parameter: 'L', expression: 'H * x' }];
const PIECES = [['0', '0', 'L / 2', 'H / 2'], ['L / 2', 'H / 2', 'lb', 0], ['L / 2 + lb', 'H / 2', 'L / 2', 'H / 2'], ['L + lb', 'H', 'le', 0]];
const profileOf = (up) => [[0, up], ['L / 2', `H / 2 + ${up}`], ['L / 2 + lb', `H / 2 + ${up}`], ['L + lb', `H + ${up}`], ['L + lb + le', `H + ${up}`]];
OTHER.push(
  own(STAIR('24.21', 'beton', 'IfcRamp'), 'hellingbaan-recht', ['Rechte hellingbaan met leuningen', 'Straight ramp with handrails'], ['Hellingbaan van beton met opstaande randen, een bordes boven, naar keuze een tussenbordes en aan beide zijden een leuning op twee hoogten.', 'Concrete ramp with raised edges, a landing at the head, an optional landing halfway and a handrail at two heights at both sides.'],
    [...RAMP, flag('tb', 'Tussenbordes', 'Landing halfway'), wide('lt', 'l_t', 'Lengte tussenbordes', 'Length of the landing halfway', 1500, 1200, 3000), wide('le', 'l_e', 'Lengte bovenbordes', 'Length of the top landing', 1500, 900, 3000), wide('hr', 'h_r', 'Hoogte rand', 'Height of the edge', 50, 20, 200), ...RAILED, LONG],
    [facing('hellingbaan', [[[0, 0], ['L + lb + le', 0], ...profileOf(0).slice(1).reverse()]], '-b / 2', 'b', 'stone'), range(2).map((i) => facing(`rand-${i + 1}`, [[...profileOf(0), ...profileOf('hr').reverse()]], i ? 'b / 2' : '-b / 2 - 100', 100, 'cast')), range(2).map((i) => facing(`randvoet-${i + 1}`, [[[0, 0], ['L + lb + le', 0], ...profileOf(0).slice(1).reverse()]], i ? 'b / 2' : '-b / 2 - 100', 100, 'cast')),
      shown('hek-voor', 'hv', rampRail('voor', 'b / 2 + 50', PIECES, { kerb: 'hr' })), shown('hek-achter', 'ha', rampRail('achter', '-b / 2 - 50', PIECES, { kerb: 'hr' }))],
    rampTypes('Hellingbaan', 'Ramp', [[1100, 10, 250, false], [1100, 12, 250, false], [1100, 16, 500, false], [1100, 20, 1000, true], [1200, 12, 250, false], [1200, 16, 500, false], [1200, 20, 500, false], [1200, 20, 1000, true], [1500, 16, 500, false], [1500, 20, 1000, true], [1800, 20, 500, false], [1800, 20, 1000, true]], ['rolstoelhelling', 'invalidenoprit', 'oprit', 'hellingbaan']),
    { v: { lb: 'if(tb, lt, 2)', ah: angle('H', 'L') }, formulas: SLOPING, preview: '1200-1op16-500', note: `Toets de helling en de breedte aan het Besluit bouwwerken leefomgeving. ${MAKER}` }),
  own(STAIR('24.21', 'beton', 'IfcRamp'), 'hellingbaan-u-vormig', ['U-vormige hellingbaan', 'U-shaped ramp'], ['Hellingbaan met twee banen naast elkaar en een keerbordes op halve hoogte, met randen en leuningen.', 'Ramp with two lanes side by side and a turning landing at half height, with edges and handrails.'],
    [...RAMP, LEFT, wide('s', 's', 'Ruimte tussen de banen', 'Space between the lanes', 200, 200, 1500), wide('lk', 'l_k', 'Lengte keerbordes', 'Length of the turning landing', 1700, 1200, 3000), wide('hr', 'h_r', 'Hoogte rand', 'Height of the edge', 50, 20, 200), RAILED[0], yes('hek', 'h_k', 'Leuningen', 'Handrails'), LONG],
    [facing('baan-onder', [[[0, 0], ['L / 2', 0], ['L / 2', 'H / 2']]], '-b / 2', 'b', 'stone'), leg('baan-boven-plaats', { dx: 'L / 2', dy: Y('b + s'), swing: 180 }, facing('baan-boven', [[[0, 0], ['L / 2', 0], ['L / 2', 'H'], [0, 'H / 2']]], '-b / 2', 'b', 'stone'), range(2).map((i) => facing(`bovenrand-${i + 1}`, [[[0, 0], ['L / 2', 0], ['L / 2', 'H + hr'], [0, 'H / 2 + hr']]], i ? 'b / 2' : '-b / 2 - 100', 100, 'cast'))),
      range(2).map((i) => facing(`onderrand-${i + 1}`, [[[0, 0], ['L / 2', 0], ['L / 2', 'H / 2 + hr'], [0, 'hr']]], i ? 'b / 2' : '-b / 2 - 100', 100, 'cast')),
      flat('keerbordes', [['L / 2', '-b / 2'], ['L / 2 + lk', '-b / 2'], ['L / 2 + lk', '1.5 * b + s'], ['L / 2', '1.5 * b + s']], 0, 'H / 2', 'stone'), flat('keerrand', [['L / 2', '-b / 2 - 100'], ['L / 2 + lk + 100', '-b / 2 - 100'], ['L / 2 + lk + 100', '1.5 * b + s + 100'], ['L / 2', '1.5 * b + s + 100'], ['L / 2', '1.5 * b + s'], ['L / 2 + lk', '1.5 * b + s'], ['L / 2 + lk', '-b / 2'], ['L / 2', '-b / 2']], 0, 'H / 2 + hr', 'cast'),
      shown('hek-groep', 'hek', range(2).map((i) => rampRail(`onderhek-${i + 1}`, `${i ? 1 : -1} * (b / 2 + 50)`, [['0', '0', 'L / 2', 'H / 2']], { kerb: 'hr' })), leg('bovenhek-plaats', { dx: 'L / 2', dy: Y('b + s'), dz: 'H / 2', swing: 180 }, range(2).map((i) => rampRail(`bovenhek-${i + 1}`, `${i ? 1 : -1} * (b / 2 + 50)`, [['0', '0', 'L / 2', 'H / 2']], { kerb: 'hr' }))),
        leg('keerhek-plaats', { dz: 'H / 2' }, range(2).map((i) => rampRail(`keerhek-${i + 1}`, Y(i ? '1.5 * b + s + 50' : '-b / 2 - 50'), [['L / 2', '0', 'lk + 50', 0]], { kerb: 'hr' })), leg('keerhek-kop', { dx: 'L / 2 + lk + 50', dy: Y('-b / 2 - 50'), swing: '90 * zy' }, rampRail('kophek', 0, [['0', '0', '2 * b + s + 100', 0]], { kerb: 'hr' })), leg('keerhek-midden', { dx: 'L / 2', dy: Y('b / 2 + 50'), swing: '90 * zy' }, rampRail('middenhek', 0, [['0', '0', 's - 100', 0]], { kerb: 0 }))))],
    [[1100, 12, 500], [1100, 16, 750], [1200, 12, 500], [1200, 16, 750], [1200, 20, 1000], [1500, 20, 1000]].flatMap(([b, x, H]) => [true, false].map((li) => type(`U-hellingbaan ${b}, 1:${x}, ${H} hoog, ${li ? 'linksom' : 'rechtsom'}`, `U-shaped ramp ${b}, 1:${x}, ${H} high, ${li ? 'anticlockwise' : 'clockwise'}`, { b, x, H, li }, [`1:${x}`, 'keerhelling', 'dubbele hellingbaan', 'rolstoelhelling'], `${b}-1op${x}-${H}-${li ? 'links' : 'rechts'}`))),
    { v: { zy: TURN.zy, ah: angle('H', 'L') }, formulas: SLOPING, preview: '1200-1op16-750-rechts', note: `Toets de helling en de breedte aan het Besluit bouwwerken leefomgeving. ${MAKER}` }),
  own(STAIR('24.21', 'metaal-aluminium', 'IfcRamp', 350), 'hellingbaan-modulair', ['Modulaire hellingbaan van aluminium', 'Modular aluminium ramp'], ['Tijdelijke of vaste hellingbaan van koppelbare delen met antislipdek, verstelbare poten en leuningen.', 'Temporary or permanent ramp of sections that couple, with an anti-slip deck, adjustable legs and handrails.'],
    [...RAMP, wide('le', 'l_e', 'Lengte bovenbordes', 'Length of the top landing', 1500, 900, 3000), ...RAILED, LONG, many('n', 'n', 'Aantal delen', 'Number of sections')],
    [pose('deel-lijn', { countX: 'n', stepX: 'L / n / cos(ah)', lean: 'ah' }), on('deel-lijn', box('dek', [4, 'L / n / cos(ah) - 4'], ['-b / 2 + 40', 'b / 2 - 40'], [-6, 0], 'alu'), set('dekribbels', { countX: 'round(L / n / 100) - 1', stepX: 100, dx: 100 }, box('dekribbel', [-4, 4], ['-b / 2 + 50', 'b / 2 - 50'], [0, 2], 'alu')), range(2).map((i) => box(`zijligger-${i + 1}`, [0, 'L / n / cos(ah)'], i ? ['b / 2 - 40', 'b / 2'] : ['-b / 2', '40 - b / 2'], [-6, 60], 'alu'))),
      range(10).map((k) => leg(`poot-plaats-${k + 1}`, { countX: when(`${k + 1} < n`), dx: `${k + 1} * L / n` }, box(`dwarsligger-${k + 1}`, [-20, 20], ['-b / 2', 'b / 2'], [`max(8, ${k + 1} * H / n - 46)`, `${k + 1} * H / n - 8`], 'alu'), range(2).map((i) => [box(`poot-${2 * k + i + 1}`, [-20, 20], i ? ['b / 2', 'b / 2 + 40'] : ['-b / 2 - 40', '-b / 2'], [8, `${k + 1} * H / n + 40`], 'alu'), box(`pootvoet-${2 * k + i + 1}`, [-60, 60], i ? ['b / 2 - 40', 'b / 2 + 80'] : ['-b / 2 - 80', '40 - b / 2'], [0, 8], 'zinc')]))),
      leg('bordes-plaats', { dx: 'L', dz: 'H' }, box('bordesdek', [0, 'le'], ['-b / 2 + 40', 'b / 2 - 40'], [-6, 0], 'alu'), range(2).map((i) => box(`bordesligger-${i + 1}`, [0, 'le'], i ? ['b / 2 - 40', 'b / 2'] : ['-b / 2', '40 - b / 2'], [-60, 60], 'alu')), range(4).map((i) => box(`bordespoot-${i + 1}`, i % 2 ? ['le - 40', 'le'] : [0, 40], i > 1 ? ['b / 2', 'b / 2 + 40'] : ['-b / 2 - 40', '-b / 2'], ['8 - H', 40], 'alu')), range(4).map((i) => box(`bordesvoet-${i + 1}`, i % 2 ? ['le - 80', 'le + 40'] : [-40, 80], i > 1 ? ['b / 2 - 40', 'b / 2 + 80'] : ['-b / 2 - 80', '40 - b / 2'], ['-H', '8 - H'], 'zinc'))),
      facing('oprijplaat', [[[-150, 0], ['30', 0], [30, '30 / x'], [0, 6], [-150, 1.5]]], '-b / 2 + 40', 'b - 80', 'alu'),
      shown('hek-voor', 'hv', rampRail('voor', 'b / 2 - 20', [['0', '0', 'L', 'H'], ['L', 'H', 'le', 0]], { paint: 'alu', kerb: 60 })), shown('hek-achter', 'ha', rampRail('achter', '20 - b / 2', [['0', '0', 'L', 'H'], ['L', 'H', 'le', 0]], { paint: 'alu', kerb: 60 }))],
    rampTypes('Modulaire hellingbaan', 'Modular ramp', [[900, 10, 300], [900, 12, 400], [1000, 10, 300], [1000, 12, 400], [1000, 16, 500], [1200, 12, 400], [1200, 12, 600], [1200, 16, 500], [1500, 12, 600], [1500, 16, 750]], ['rolstoelhelling', 'tijdelijke hellingbaan', 'oprijplaat', 'aluminium helling']),
    { v: { ah: angle('H', 'L') }, formulas: [...SLOPING, { parameter: 'n', expression: 'max(1, min(11, round(H * x / 1800 + 0.4999)))' }], preview: '1200-1op12-400', note: `Toets de helling en de breedte aan het Besluit bouwwerken leefomgeving. ${MAKER}` }),
);

// --- At the door and the kerb: seen from the front, x along the width and y = 0 at the wall ---------
const PARTS = [];
const still = { turned: false };
PARTS.push(
  own(STAIR('24.21', 'beton-prefab', 'IfcRamp', 350), 'trottoirhelling', ['Trottoirhelling met verlaagde band', 'Kerb ramp with dropped kerb'], ['Helling in een stoep bij een oversteekplaats, met een verlaagde trottoirband, opsluitbanden opzij en naar keuze noppentegels.', 'Ramp in a pavement at a crossing, with a dropped kerb, edging at the sides and optional blister paving.'],
    [B, wide('hk', 'h_k', 'Hoogte trottoirband boven de weg', 'Height of the kerb above the road', 120, 60, 200), wide('hv', 'h_v', 'Hoogte verlaagde band', 'Height of the dropped kerb', 20, 0.5, 40), whole('x', '1:x', 'Helling 1 op', 'Slope one in', 10, 6, 20), flag('no', 'Noppentegels', 'Blister paving'), length('d', 'd', 'Diepte helling', 'Depth of the ramp')],
    [box('verlaagde-band', ['-b / 2', 'b / 2'], [-150, 0], [-200, 'hv'], 'cast'), range(2).map((i) => facing(`trottoirband-${i + 1}`, [[[60, -200], [1000, -200], [1000, 'hk'], [60, 'hk']].map(([x, z]) => [`${i ? '' : '-'}(b / 2 + ${x === 60 ? 0 : x - 60})`, z])], -150, 150, 'cast')),
      sideways('hellingvlak', [[[0, 'hv - 80'], [0, 'hv'], ['d', 'hk'], ['d', 'hk - 80']]], '-b / 2', 'b', 'stone'), range(2).map((i) => sideways(`opsluitband-${i + 1}`, [[[0, -200], [0, 'hk'], ['d + 60', 'hk'], ['d + 60', -200]]], i ? 'b / 2' : '-b / 2 - 60', 60, 'cast')),
      shown('noppen-groep', 'no', leg('noppen-plaats', { dz: 'hv', lean: 0 }, range(2).map((r) => set(`noppen-rij-${r + 1}`, { countX: 'round(b / 300)', stepX: 'b / round(b / 300)', dx: '-b / 2' }, sideways(`noppentegel-${r + 1}`, [[[`${20 + 300 * r}`, `${20 + 300 * r} / d * (hk - hv)`], [`${318 + 300 * r}`, `${318 + 300 * r} / d * (hk - hv)`], [`${318 + 300 * r}`, `${318 + 300 * r} / d * (hk - hv) + 3`], [`${20 + 300 * r}`, `${20 + 300 * r} / d * (hk - hv) + 3`]]], 1, 'b / round(b / 300) - 2', 'white'), rods(`nop-${r + 1}`, range(5).flatMap((j) => range(5).map((k) => { const [x, y] = [`${j + 0.5} * b / round(b / 300) / 5`, 50 + 300 * r + 60 * k]; return [[x, y, `${y} / d * (hk - hv) + 2`], [x, y, `${y} / d * (hk - hv) + 7.5`]]; })), 23, 'white', 8)))))],
    [1200, 1500, 1800, 2400, 3000, 3600].flatMap((b) => [false, true].map((nop) => type(`Trottoirhelling ${b}${nop ? ' met noppentegels' : ''}`, `Kerb ramp ${b}${nop ? ' with blister paving' : ''}`, { b, no: nop }, [`${b} breed`, 'stoephelling', 'op- en afrit', 'inrit', 'verlaagde band'], `${b}${nop ? '-noppen' : ''}`))),
    { ...still, formulas: [{ parameter: 'd', expression: 'max(640, (hk - hv) * x)' }], preview: '1800-noppen', note: 'De aansluitende bestrating en de weg zijn niet getekend.' }),
  own(STAIR('24.21', 'rubber', 'IfcRamp', 350), 'drempelhelling', ['Drempelhelling', 'Threshold ramp'], ['Losse helling van rubber of aluminium om met een rolstoel of rollator over een drempel te komen.', 'Loose ramp of rubber or aluminium to get over a threshold with a wheelchair or a walking frame.'],
    [B, size('H', 'H', 'Hoogte', 'Height'), flag('ru', 'Rubber', 'Rubber'), flag('al', 'Aluminium', 'Aluminium'), whole('x', '1:x', 'Helling 1 op', 'Slope one in', 6, 4, 12), length('d', 'd', 'Diepte', 'Depth')],
    [shown('rubber-groep', 'ru', sideways('wig', [[[0, 0], ['-d', 0], ['-d', 1.5], ['-0.04 * d', 'H'], [0, 'H']]], '-b / 2', 'b', 'rubber')),
      shown('alu-groep', 'al', sideways('plaat', [[[0, 'H - 4'], [0, 'H'], [-60, 'H'], ['-d', 4], ['-d - 20', 0.5], ['-d - 20', 0], ['-d', 0], [-60, 'H - 4']]], '-b / 2 + 4', 'b - 8', 'alu'), range(2).map((i) => sideways(`opstaande-rand-${i + 1}`, [[[-60, 'H - 4'], [-60, 'H + 30'], [-70, 'H + 34'], ['-d + 20', '38'], ['-d', 20], ['-d', 0]]], i ? 'b / 2 - 4' : '-b / 2', 4, 'alu')), box('steunstrip', ['-b / 2 + 4', 'b / 2 - 4'], [-64, -60], [0, 'H - 4'], 'alu'))],
    [['ru', 'rubber', 'rubber', [[900, 20], [900, 30], [900, 40], [900, 50], [1100, 30], [1100, 50]]], ['al', 'aluminium', 'aluminium', [[750, 50], [750, 100], [750, 150], [900, 50], [900, 100], [900, 150]]]].flatMap(([k, d, de, rows]) => rows.map(([b, H]) => type(`Drempelhelling ${d} ${b} x ${H}`, `Threshold ramp, ${de}, ${b} x ${H}`, { b, H, ru: k === 'ru', al: k === 'al' }, [`${b}x${H}`, 'drempelhulp', 'oprijplaat', 'rolstoelhelling', 'drempelplaat'], `${d}-${b}x${H}`))),
    { ...still, formulas: [{ parameter: 'd', expression: 'max(100, H * x)' }], preview: 'aluminium-900x100' }),
  own(STAIR('24.11', 'beton'), 'entreebordes', ['Entreebordes met treden', 'Entrance steps with landing'], ['Bordes voor een voordeur met treden aan de voorkant of aan drie kanten, naar keuze met hardstenen dekplaten en een leuning.', 'Landing before a front door with steps at the front or at three sides, with optional bluestone slabs and a handrail.'],
    [B, wide('d', 'd', 'Diepte bordes', 'Depth of the landing', 1200, 600, 3000), wide('H', 'H', 'Hoogte bordes', 'Height of the landing', 480, 150, 1300), wide('om', 'o_m', 'Grootste optrede', 'Greatest rise allowed', 185, 140, 210), wide('g', 'g', 'Aantrede', 'Going', 300, 240, 420), flag('dz', 'Treden aan drie kanten', 'Steps at three sides'), flag('dk', 'Hardstenen dekplaten', 'Bluestone slabs'), flag('le', 'Leuningen', 'Handrails'), RAIL, many('n', 'n', 'Aantal optreden', 'Number of risers'), length('o', 'o', 'Optrede', 'Rise')],
    [range(10).map((i) => { const side = `(b / 2 + if(dz, max(0, n - 1 - ${i}) * g, 0))`; const front = `d + max(0, n - 1 - ${i}) * g`; return leg(`trede-plaats-${i + 1}`, { countX: when(`${i} < n`), dz: `${i} * o` }, box(`trede-${i + 1}`, [`-${side}`, side], [`-(${front})`, 0], [0, 'if(dk, o - 50, o)'], 'stone'), shown(`dekplaat-groep-${i + 1}`, 'dk', box(`dekplaat-${i + 1}`, [`-${side} - if(dz, 20, 0)`, `${side} + if(dz, 20, 0)`], [`-(${front}) - 20`, 0], ['o - 50', 'o'], 'grey'))); }),
      shown('leuning-groep', 'le', range(2).map((i) => { const x = `${i ? 1 : -1} * (b / 2 - 60)`; const [y, z] = ['-(d + (n - 1) * g) + 60', 'o']; return [rods(`leuning-${i + 1}`, [[[x, 0, 'H + hl - 21'], [x, '-d + 60', 'H + hl - 21']], [[x, '-d + 60', 'H + hl - 21'], [x, y, `${z} + hl - 21`]]], 42.4, 'coated', 14), rods(`leuningstijl-${i + 1}`, [[[x, '-d + 60', 'H'], [x, '-d + 60', 'H + hl - 21']], [[x, y, z], [x, y, `${z} + hl - 21`]]], 42.4, 'coated', 14), rods(`leuningvoet-${i + 1}`, [[[x, '-d + 60', 'H'], [x, '-d + 60', 'H + 8']], [[x, y, z], [x, y, `${z} + 8`]]], 100, 'coated', 16), rods(`wandrozet-${i + 1}`, [[[x, -8, 'H + hl - 21'], [x, 0, 'H + hl - 21']]], 80, 'coated', 16)]; }))],
    [2, 3, 4, 5, 6].flatMap((n) => [[false, false, false], [false, true, true], [true, true, false]].map(([dz, dk, le]) => type(`Entreebordes, ${n} optreden${dz ? ', driezijdig' : ''}${dk ? ', hardsteen' : ', beton'}`, `Entrance steps, ${n} risers${dz ? ', three sides' : ''}${dk ? ', bluestone' : ', concrete'}`, { b: 1500, H: n * 170, dz, dk, le }, [`${n} treden`, 'bordes', 'stoep', 'buitentrap', 'voordeurtrap'], `${n}-optreden-${dz ? 'driezijdig-' : ''}${dk ? 'hardsteen' : 'beton'}`))),
    { ...still, formulas: [{ parameter: 'n', expression: 'min(10, max(1, round(H / om + 0.4999)))' }, { parameter: 'o', expression: 'H / n' }], sources: RULES, preview: '4-optreden-hardsteen', note: CHECK }),
);

// --- Loose treads and nosings: x along the width, the front looks to -y, the top is z = 0 -----------
const TREAD = (code, material, lod = 350) => ['24-trappen', 'stairs', code, 'IfcPlate', material, lod];
const LENGTH = wide('l', 'l', 'Lengte', 'Length', 1000, 200, 3000);
const threeOf = (flags, make) => flags.map(([f, paint]) => shown(`${paint}-groep`, f, make(paint)));
PARTS.push(
  own(['24-trappen', 'stairs', '44.12', 'IfcBuildingElementPart', 'metaal-aluminium', 400], 'trapneusprofiel', ['Trapneusprofiel', 'Stair nosing profile'], ['Hoekprofiel over de voorrand van een trede, met geschroefde bovenflens, geribbelde voorkant en antislipinlage.', 'Angle over the front edge of a tread, with a screwed top flange, a ribbed front and anti-slip inserts.'],
    [LENGTH, size('bt', 'b_t', 'Breedte bovenflens', 'Width of the top flange'), size('hf', 'h_f', 'Hoogte voorflens', 'Height of the front flange'), size('t', 't', 'Dikte', 'Thickness'), size('bi', 'b_i', 'Breedte inlage', 'Width of the insert'), whole('ni', 'n_i', 'Aantal inlagen', 'Number of inserts', 1, 0, 2), flag('al', 'Aluminium', 'Aluminium'), flag('rv', 'Roestvast staal', 'Stainless steel'), flag('me', 'Messing', 'Brass'), flag('ge', 'Gele inlage', 'Yellow insert')],
    [threeOf([['al', 'alu'], ['rv', 'chrome'], ['me', 'brass']], (paint) => { const f = ['if(ni > 0, be, 4)', 'if(ni > 1, be, 4)']; const [a, c] = ['0.15 * bt', 'bt - 0.15 * bt']; return sideways(`profiel-${paint}`, [[[0, 0], ['bt', 0], ['bt', '0.4 * t'], ['bt - 1.5 * t', 't'], [c, 't'], [c, 't / 2'], [`${c} - ${f[1]}`, 't / 2'], [`${c} - ${f[1]}`, 't'], [`${a} + ${f[0]}`, 't'], [`${a} + ${f[0]}`, 't / 2'], [a, 't / 2'], [a, 't'], ['0.2 * t', 't'], ['-0.7 * t', '0.7 * t'], ['-t', 0], ...range(4).flatMap((i) => [['-t', `-hf * ${(0.15 + 0.2 * i).toFixed(2)}`], ['-0.6 * t', `-hf * ${(0.18 + 0.2 * i).toFixed(2)}`], ['-0.6 * t', `-hf * ${(0.22 + 0.2 * i).toFixed(2)}`], ['-t', `-hf * ${(0.25 + 0.2 * i).toFixed(2)}`]]), ['-t', '-hf'], [0, '-hf']]], '-l / 2', 'l', paint); }),
      range(2).map((i) => shown(`inlage-groep-${i + 1}`, `ni > ${i}`, ['black', 'yellow'].map((paint) => shown(`inlage-${paint}-groep-${i + 1}`, paint === 'yellow' ? 'ge' : 'if(ge, 0, 1) > 0', sideways(`inlage-${paint}-${i + 1}`, [[...[0, 1].map((k) => [i ? `bt - 0.15 * bt - ${k ? 0 : 1} * be` : `0.15 * bt + ${k} * be`, 't / 2']), ...range(9).map((k) => [i ? `bt - 0.15 * bt - ${k / 8} * be` : `0.15 * bt + ${(8 - k) / 8} * be`, k % 2 ? 't * 0.95' : 't * 1.25'])]], '-l / 2', 'l', paint))))),
      set('schroeven', { countX: 'round(l / 250) + 1', stepX: '(l - 60) / round(l / 250)', dx: '30 - l / 2', dy: 'bt / 2' }, post('schroefkop', [['0.5 * t', 0], ['0.5 * t', 'min(3.6, bt / 14)'], ['t + 0.4', 'min(3.8, bt / 13)'], ['t + 0.4', 0]], 'steel'))],
    [[30, 25, 3, 0, 0, false], [43, 27, 4, 20, 1, false], [43, 27, 4, 20, 1, true], [53, 31, 4, 28, 1, false], [53, 31, 4, 28, 1, true], [70, 30, 5, 20, 2, false], [70, 30, 5, 20, 2, true], [80, 42, 5, 24, 2, false]].map(([bt, hf, t, bi, ni, ge]) => type(`Trapneus aluminium ${bt} x ${hf}${ge ? ', gele inlage' : ni ? ', zwarte inlage' : ', zonder inlage'}`, `Nosing, aluminium, ${bt} x ${hf}${ge ? ', yellow insert' : ni ? ', black insert' : ', no insert'}`, { bt, hf, t, bi: bi || 10, ni, ge, al: true, rv: false, me: false }, [`${bt}x${hf}`, 'traplijst', 'trapneus', 'antislipprofiel', 'trapstrip'], `aluminium-${bt}x${hf}${ge ? '-geel' : ''}`))
      .concat([['rv', 'roestvast staal', 'stainless steel', 'rvs'], ['me', 'messing', 'brass', 'messing']].flatMap(([k, d, de, id]) => [[25, 20, 2, 0], [43, 27, 3, 20], [53, 31, 3, 28]].map(([bt, hf, t, bi]) => type(`Trapneus ${d} ${bt} x ${hf}`, `Nosing, ${de}, ${bt} x ${hf}`, { bt, hf, t, bi: bi || 8, ni: bi ? 1 : 0, ge: false, al: false, rv: k === 'rv', me: k === 'me' }, [`${bt}x${hf}`, 'traplijst', 'trapneus', id], `${id}-${bt}x${hf}`)))),
    { ...still, v: { be: 'if(ni > 1, min(bi, 0.28 * bt), bi)' }, preview: 'aluminium-53x31' }),
  own(TREAD('24.1', 'staal-thermisch-verzinkt', 400), 'traptrede-rooster', ['Roostertrede', 'Grating stair tread'], ['Loopvlak van persrooster met een geperforeerde neus en kopplaten met een rond en een slobgat voor de bouten aan de trapboom.', 'Pressed grating tread with a perforated nosing and end plates with a round and a slotted hole for the bolts to the string.'],
    [B, size('d', 'd', 'Diepte', 'Depth'), size('hd', 'h_d', 'Hoogte draagstaaf', 'Depth of the bearing bar'), size('m1', 'm_1', 'Maaswijdte tussen de draagstaven', 'Mesh between the bearing bars'), size('m2', 'm_2', 'Maaswijdte tussen de vulstaven', 'Mesh between the cross bars'), yes('bo', 'b_o', 'Met bouten', 'With bolts')],
    [set('draagstaven', { countY: 'round((d - 40) / m1) + 1', stepY: '(d - 40) / round((d - 40) / m1)', dy: '-d / 2 + 34' }, box('draagstaaf', ['-b / 2 + 4', 'b / 2 - 4'], [0, 3], ['-hd', 0], 'zinc')), set('vulstaven', { countX: 'round((b - 20) / m2)', stepX: '(b - 8) / (round((b - 20) / m2) + 1)', dx: '-b / 2 + 4 + (b - 8) / (round((b - 20) / m2) + 1)' }, box('vulstaaf', [-1, 1], ['-d / 2 + 34', 'd / 2 - 3'], [-10, -0.5], 'zinc')),
      facing('neus-boven', [[['-b / 2 + 4', -3], ['b / 2 - 4', -3], ['b / 2 - 4', 0], ['-b / 2 + 4', 0]]], '-d / 2', 34, 'zinc'), box('neus-voor', ['-b / 2 + 4', 'b / 2 - 4'], ['-d / 2', '-d / 2 + 3'], ['-hd - 5', -3], 'zinc'), set('neusnoppen', { countX: 'round(b / 30) - 1', stepX: 30, dx: '-(round(b / 30) - 2) * 15' }, range(2).map((i) => post(`neusnop-${i + 1}`, [[0, 6], [2.5, 4.5], [2.5, 3], [0, 3]], 'zinc', { dx: i ? 0 : 7, dy: `-d / 2 + ${i ? 24 : 11}` }))),
      range(2).map((i) => sideways(`kopplaat-${i + 1}`, [[['-d / 2', -70], ['d / 2', -70], ['d / 2', 0], ['-d / 2', 0]], range(12).map((k) => [`-d / 2 + 60 + ${(7 * Math.cos((k * Math.PI) / 6)).toFixed(3)}`, (-51 + 7 * Math.sin((k * Math.PI) / 6)).toFixed(3)]), range(14).map((k) => { const a = (k > 6 ? k - 1 : k) * (Math.PI / 6) - Math.PI / 2; return [`d / 2 - 60 + ${((k > 6 ? -8 : 8) + 7 * Math.cos(a)).toFixed(3)}`, (-51 + 7 * Math.sin(a)).toFixed(3)]; })], i ? 'b / 2 - 4' : '-b / 2', 4, 'zinc')),
      shown('bouten', 'bo', range(4).map((i) => leg(`bout-plaats-${i + 1}`, { dx: i % 2 ? 'b / 2' : '-b / 2', dy: i > 1 ? 'd / 2 - 60' : '-d / 2 + 60', dz: -51, swing: i % 2 ? 0 : 180 }, node(`bout-${i + 1}`, 'turn', { section: [[-22, 0], [16, 0], [16, 6], [-6, 6], [-6, 11], [-15, 11], [-15, 6], [-22, 6]], dx: 0, dy: 0, dz: 0 }, { material: 'steel' }))))],
    [[600, 240, 30], [700, 240, 30], [800, 240, 30], [900, 270, 30], [1000, 240, 30], [1000, 270, 40], [1000, 305, 40], [1200, 270, 40], [1200, 305, 40]].flatMap(([b, d, hd]) => [[34, 38, 'maas 34 x 38', 'mesh 34 x 38'], [34, 11, 'fijne maas 34 x 11', 'fine mesh 34 x 11']].map(([m1, m2, nl, en]) => type(`Roostertrede ${b} x ${d} x ${hd}, ${nl}`, `Grating tread ${b} x ${d} x ${hd}, ${en}`, { b, d, hd, m1, m2 }, [`${b}x${d}x${hd}`, `maas ${m1}x${m2}`, 'persrooster', 'looprooster trede', 'gaastrede'], `${b}x${d}x${hd}-m${m2}`))),
    { ...still, preview: '800x240x30-m38' }),
  own(TREAD('24.1', 'hout-eiken'), 'traptrede-hout', ['Houten traptrede', 'Timber stair tread'], ['Losse massieve trede met een afgeronde neus, naar keuze met een ingefreesde antislipgroef en een sponning voor het stootbord.', 'Loose solid tread with a rounded nose, with an optional milled anti-slip groove and a rebate for the riser board.'],
    [B, size('d', 'd', 'Diepte', 'Depth'), size('t', 't', 'Dikte', 'Thickness'), flag('ei', 'Eiken', 'Oak'), flag('be', 'Beuken', 'Beech'), flag('vu', 'Vuren', 'Spruce'), yes('gr', 'g_r', 'Antislipgroeven', 'Anti-slip grooves')],
    [threeOf([['ei', 'oak'], ['be', 'cream'], ['vu', 'pine']], (paint) => { const r = 't * 0.5'; const round = range(9).map((k) => { const a = Math.PI / 2 + (k * Math.PI) / 8; return [`-d / 2 + ${r} * ${(1 + Math.cos(a) * 0.55).toFixed(3)} - 0.225 * t`, `-t / 2 + ${r} * ${Math.sin(a).toFixed(3)}`]; }); const groove = (y) => [[`-d / 2 + ${y + 8}`, 0], [`-d / 2 + ${y + 8}`, 'if(gr, -3, -0.01)'], [`-d / 2 + ${y}`, 'if(gr, -3, -0.01)'], [`-d / 2 + ${y}`, 0]]; return sideways(`trede-${paint}`, [[['d / 2', '-t'], ['d / 2', 0], ...groove(62), ...groove(44), ...round, ['-d / 2 + 38', '-t'], ['-d / 2 + 38', '-t + 8'], ['-d / 2 + 54', '-t + 8'], ['-d / 2 + 54', '-t']]], '-b / 2', 'b', paint); }), shown('groefinlage', 'gr', range(2).map((i) => box(`antislipinlage-${i + 1}`, ['-b / 2', 'b / 2'], [`-d / 2 + ${44 + 18 * i}`, `-d / 2 + ${52 + 18 * i}`], [-3, 0.8], 'dark')))],
    [['ei', 'eiken', 'oak'], ['be', 'beuken', 'beech'], ['vu', 'vuren', 'spruce']].flatMap(([k, nl, en]) => [[800, 260, 32], [900, 260, 32], [900, 280, 40], [1000, 280, 40], [1200, 300, 40]].map(([b, d, t]) => type(`Traptrede ${nl} ${b} x ${d} x ${t}`, `Stair tread, ${en}, ${b} x ${d} x ${t}`, { b, d, t, ei: k === 'ei', be: k === 'be', vu: k === 'vu' }, [`${b}x${d}x${t}`, `${nl} trede`, 'trapplank', 'losse trede'], `${nl}-${b}x${d}x${t}`))), { ...still, preview: 'eiken-900x280x40' }),
  own(TREAD('24.1', 'staal'), 'traptrede-gezet', ['Gezette traptrede van staalplaat', 'Folded steel plate tread'], ['Trede uit één gezette plaat: een bak met omgezette randen of een doorlopende trede met stootplaat, vlak, met tranen of geperforeerd.', 'Tread folded from one plate: a tray with turned edges or a running tread with a riser, plain, chequered or perforated.'],
    [B, size('d', 'd', 'Diepte', 'Depth'), size('t', 't', 'Dikte', 'Thickness'), wide('hz', 'h_z', 'Hoogte omzetting', 'Height of the fold', 50, 30, 80), wide('o', 'o', 'Optrede', 'Rise', 185, 150, 220), flag('sp', 'Met stootplaat', 'With riser'), flag('tr', 'Tranen', 'Chequer pattern'), flag('pf', 'Geperforeerd', 'Perforated')],
    [sideways('omzetting-voor', [[['-d / 2', '-hz'], ['-d / 2 + 15', '-hz'], ['-d / 2 + 15', 't - hz'], ['-d / 2 + t', 't - hz'], ['-d / 2 + t', '-t'], ['-d / 2', '-t']]], '-b / 2', 'b', 'steel'), shown('bak-groep', 'if(sp, 0, 1) > 0', sideways('omzetting-achter', [[['d / 2', '-hz'], ['d / 2 - 15', '-hz'], ['d / 2 - 15', 't - hz'], ['d / 2 - t', 't - hz'], ['d / 2 - t', '-t'], ['d / 2', '-t']]], '-b / 2', 'b', 'steel')), shown('stootplaat-groep', 'sp', box('stootplaat', ['-b / 2', 'b / 2'], ['d / 2 - t', 'd / 2'], [0, 'o - hz + t'], 'steel')),
      shown('vlak-groep', 'if(pf, 0, 1) > 0', box('loopvlak', ['-b / 2', 'b / 2'], ['-d / 2', 'd / 2'], ['-t', 0], 'steel')), shown('perforatie-groep', 'pf', box('perforatie-rand-voor', ['-b / 2', 'b / 2'], ['-d / 2', '-d / 2 + 30'], ['-t', 0], 'steel'), box('perforatie-rand-achter', ['-b / 2', 'b / 2'], ['d / 2 - 30', 'd / 2'], ['-t', 0], 'steel'), leg('perforatie-plaats', { dx: '-b / 2' }, set('perforatie-vakken', { countX: 'round(b / 50)', stepX: 'b / round(b / 50)', countY: 'round((d - 60) / 40)', stepY: '(d - 60) / round((d - 60) / 40)', dy: '-d / 2 + 30' }, upright('perforatie', [[[0, 0], ['b / round(b / 50)', 0], ['b / round(b / 50)', '(d - 60) / round((d - 60) / 40)'], [0, '(d - 60) / round((d - 60) / 40)']], range(12).map((k) => [`b / round(b / 50) / 2 + ${(12 * Math.cos((k * Math.PI) / 6)).toFixed(3)}`, `(d - 60) / round((d - 60) / 40) / 2 + ${(12 * Math.sin((k * Math.PI) / 6)).toFixed(3)}`])], '-t', 't', 'steel')))),
      shown('tranen-groep', 'tr', set('tranen', { countX: 'round(b / 60) - 1', stepX: 60, dx: '-(round(b / 60) - 2) * 30', countY: 'round(d / 60) - 1', stepY: 60, dy: '-(round(d / 60) - 2) * 30' }, range(2).map((i) => leg(`traan-plek-${i + 1}`, { swing: i ? 45 : -45, dx: i ? 13 : -13 }, facing(`traan-${i + 1}`, [[[-13, 0], [13, 0], [9, 1.5], [-9, 1.5]]], -3, 6, 'steel'))))),
      range(2).map((i) => sideways(`schetsplaat-${i + 1}`, [[['-d / 2 + 20', '-t'], ['d / 2 - 20', '-t'], ['d / 2 - 20', '-hz'], ['-d / 2 + 20', '-hz']], range(10).map((k) => [`-d / 2 + 60 + ${(6 * Math.cos((k * Math.PI) / 5)).toFixed(3)}`, `-t - (hz - t) / 2 + ${(6 * Math.sin((k * Math.PI) / 5)).toFixed(3)}`]), range(10).map((k) => [`d / 2 - 60 + ${(6 * Math.cos((k * Math.PI) / 5)).toFixed(3)}`, `-t - (hz - t) / 2 + ${(6 * Math.sin((k * Math.PI) / 5)).toFixed(3)}`])], i ? 'b / 2 - 5' : '-b / 2', 5, 'steel'))],
    [['vlak', 'plain', false, false, false], ['tranenplaat', 'chequer plate', false, true, false], ['geperforeerd', 'perforated', false, false, true], ['met stootplaat', 'with riser', true, false, false]].flatMap(([nl, en, sp, tr, pf]) => [[600, 240, 3], [800, 240, 3], [1000, 270, 4], [1200, 300, 5]].map(([b, d, t]) => type(`Gezette trede ${b} x ${d} x ${t}, ${nl}`, `Folded tread ${b} x ${d} x ${t}, ${en}`, { b, d, t, sp, tr, pf }, [`${b}x${d}x${t}`, 'bakjestrede', 'plaattrede', 'kantwerk'], `${nl.replaceAll(' ', '-')}-${b}x${d}x${t}`))), { ...still, preview: 'tranenplaat-800x240x3' }),
  own(TREAD('24.1', 'beton-prefab'), 'traptrede-terrazzo', ['Terrazzo traptrede', 'Terrazzo stair tread'], ['Trede van geslepen terrazzo als plaat of als L-element met stootstuk, met ingelegde antislipstrips.', 'Tread of ground terrazzo as a slab or as an L-shaped element with a riser, with inlaid anti-slip strips.'],
    [B, size('d', 'd', 'Aantrede', 'Going'), size('t', 't', 'Dikte', 'Thickness'), wide('w', 'w', 'Wel', 'Nosing', 30, 0.5, 40), wide('o', 'o', 'Optrede', 'Rise', 180, 150, 210), flag('el', 'L-element met stootstuk', 'L-shaped element with riser'), whole('ns', 'n_s', 'Aantal antislipstrips', 'Number of anti-slip strips', 2, 0, 3)],
    [sideways('trede', [[['-d / 2 - w', '-t + 3'], ['-d / 2 - w', -3], ['-d / 2 - w + 3', 0], ['d / 2', 0], ['d / 2', '-t'], ['-d / 2 - w + 3', '-t']]], '-b / 2', 'b', 'pale'), shown('stootstuk-groep', 'el', box('stootstuk', ['-b / 2', 'b / 2'], ['-d / 2', '-d / 2 + 30'], ['-o', '-t'], 'pale')), range(3).map((i) => shown(`strip-groep-${i + 1}`, `ns > ${i}`, box(`antislipstrip-${i + 1}`, ['-b / 2 + 50', 'b / 2 - 50'], [`-d / 2 - w + ${25 + 18 * i}`, `-d / 2 - w + ${33 + 18 * i}`], [0, 1], 'dark'))),
      // A few of the marble chips that show in the ground face.
      set('korrels', { countX: 'round(b / 90)', stepX: 90, dx: '-(round(b / 90) - 1) * 45' }, range(5).map((i) => upright(`korrel-${i + 1}`, [range(6).map((k) => { const a = (k * Math.PI) / 3 + i; const r = 2 + ((i * 7 + k * 3) % 3); return [((i * 37) % 80) - 40 + r * Math.cos(a), `d * ${(0.02 + 0.1 * i).toFixed(2)} + ${(r * Math.sin(a)).toFixed(2)}`]; })], 0, 0.4, i % 2 ? 'dark' : 'white')))],
    [[false, 'plaat', 'slab'], [true, 'L-element', 'L-shaped']].flatMap(([el, nl, en]) => [[900, 250, 40], [1000, 260, 40], [1100, 270, 40], [1200, 280, 50], [1500, 300, 50]].map(([b, d, t]) => type(`Terrazzo trede ${b} x ${d} x ${t}, ${nl}`, `Terrazzo tread ${b} x ${d} x ${t}, ${en}`, { b, d, t, el }, [`${b}x${d}x${t}`, 'granito trede', 'terrazzotrede', 'trapbekleding'], `${nl.toLowerCase()}-${b}x${d}x${t}`))), { ...still, preview: 'l-element-1000x260x40' }),
  own(['24-trappen', 'stairs', '44.12', 'IfcCovering', 'hout-plaatmateriaal', 350], 'overzettrede', ['Overzettrede voor traprenovatie', 'Overlay tread for stair renovation'], ['Plaat met neus en stootbord die over een bestaande trede wordt gelijmd, met een kliplijst aan de voorrand.', 'Board with a nose and a riser that is glued over an existing tread, with a clip trim at the front edge.'],
    [B, size('d', 'd', 'Diepte', 'Depth'), size('t', 't', 'Dikte plaat', 'Board thickness'), wide('hn', 'h_n', 'Hoogte neus', 'Height of the nose', 55, 40, 90), wide('hs', 'h_s', 'Hoogte stootbord', 'Height of the riser board', 170, 100, 220), flag('ho', 'Eikendecor', 'Oak finish'), flag('gr', 'Grijs', 'Grey'), flag('wi', 'Wit', 'White'), yes('la', 'l_a', 'Met ledstrip in de neus', 'With LED strip in the nose')],
    [threeOf([['ho', 'oak'], ['gr', 'grey'], ['wi', 'white']], (paint) => [box(`treeplaat-${paint}`, ['-b / 2', 'b / 2'], ['-d / 2 + 30', 'd / 2'], [0, 't'], paint), box(`neusplaat-${paint}`, ['-b / 2', 'b / 2'], ['-d / 2 + 3', '-d / 2 + 11'], ['t - hn', 't - 20'], paint)]),
      sideways('neuslijst', [[['-d / 2', 't - 20'], ['-d / 2 + 11', 't - 20'], ['-d / 2 + 11', 0], ['-d / 2 + 30', 0], ['-d / 2 + 30', 't + 1'], ['-d / 2 + 4', 't + 1'], ['-d / 2', 't - 3']]], '-b / 2', 'b', 'alu'), range(3).map((i) => box(`neusgroef-${i + 1}`, ['-b / 2', 'b / 2'], [`-d / 2 + ${8 + 7 * i}`, `-d / 2 + ${11 + 7 * i}`], ['t + 1', 't + 1.8'], 'black')), box('neusonderlijst', ['-b / 2', 'b / 2'], ['-d / 2 + 11', '-d / 2 + 40'], ['t - hn', 't - hn + 8'], 'alu'),
      shown('led-groep', 'la', box('ledstrip', ['-b / 2 + 10', 'b / 2 - 10'], ['-d / 2 + 18', '-d / 2 + 28'], ['t - hn - 2', 't - hn'], 'lit')), box('stootbord', ['-b / 2', 'b / 2'], ['-d / 2 + 48', '-d / 2 + 56'], ['-hs', -4], 'white'), box('montagelijm', ['-b / 2 + 60', 'b / 2 - 60'], ['d / 2 - 60', 'd / 2 - 40'], [-3, 0], 'cream')],
    [['ho', 'eiken', 'oak'], ['gr', 'grijs', 'grey'], ['wi', 'wit', 'white']].flatMap(([k, nl, en]) => [[800, 300, 8], [900, 300, 8], [1000, 380, 8], [1300, 380, 10]].map(([b, d, t]) => type(`Overzettrede ${nl} ${b} x ${d}`, `Overlay tread, ${en}, ${b} x ${d}`, { b, d, t, ho: k === 'ho', gr: k === 'gr', wi: k === 'wi' }, [`${b}x${d}`, 'traprenovatie', 'renovatietrede', 'trapbekleding'], `${nl}-${b}x${d}`))), { ...still, preview: 'eiken-900x300' }),
);

// --- Balustrades ------------------------------------------------------------------------------------
// Along x with the middle at 0, posts on y = 0 and the floor at z = 0. A balustrade stands on the
// floor or hangs before its edge, which then lies behind the posts.
const RUN = (value = 2000, most = 6000) => wide('L', 'L', 'Lengte', 'Length', value, 500, most);
const TALL = (value = 1000) => wide('h', 'h', 'Hoogte boven de vloer', 'Height above the floor', value, 850, 1300);
const APART = wide('hm', 'h_m', 'Grootste stijlafstand', 'Greatest distance between the posts', 1200, 700, 1500);
const SIDEWAYS = flag('zi', 'Zijmontage aan de vloerrand', 'Fixed to the edge of the floor');
const COUNTED = many('ns', 'n_s', 'Aantal stijlen', 'Number of posts');
const POST = size('dp', 'd_p', 'Maat stijl', 'Size of the post');
const guard = (id, name, text, code, material, parameters, parts, types, { v, formulas = [], note, preview, lod, sources = RULES } = {}) => own(GUARD(code, material, lod), id, name, text, [RUN(), TALL(), APART, ...parameters, COUNTED], parts, types,
  { ...still, v: { vak: '(L - dp) / (ns - 1)', ...v }, formulas: [{ parameter: 'ns', expression: 'max(1, round((L - dp) / hm + 0.4999)) + 1' }, ...formulas], sources, preview, note: `Toets de hoogte en de openingen aan het Besluit bouwwerken leefomgeving.${note ? ` ${note}` : ''}` });
const atPosts = (id, ...parts) => set(`${id}-plaatsen`, { countX: 'ns', stepX: 'vak', dx: '(dp - L) / 2' }, ...parts);
const inBays = (id, ...parts) => set(`${id}-vakken`, { countX: 'ns - 1', stepX: 'vak', dx: '(dp - L) / 2' }, ...parts);
/** Posts to `top` with their fixing to the floor or to its edge. */
const stands = (id, top, paint, { round = false, deep = 'dp' } = {}) => atPosts(id,
  round ? rods(`${id}-stijl`, [[[0, 0, 'if(zi, -220, 8)'], [0, 0, top]]], 'dp', paint, 16) : box(`${id}-stijl`, ['-dp / 2', 'dp / 2'], [`-(${deep}) / 2`, `(${deep}) / 2`], ['if(zi, -220, 8)', top], paint),
  shown(`${id}-vloermontage`, 'if(zi, 0, 1) > 0', box(`${id}-voetplaat`, [-55, 55], [-55, 55], [0, 8], paint), rods(`${id}-anker`, range(4).map((i) => [[i % 2 ? 40 : -40, i > 1 ? 40 : -40, 8], [i % 2 ? 40 : -40, i > 1 ? 40 : -40, 15]]), 15, 'zinc', 6)),
  shown(`${id}-zijmontage`, 'zi', box(`${id}-zijplaat`, [-40, 40], [`(${deep}) / 2`, `(${deep}) / 2 + 10`], [-210, -40], paint), range(2).map((i) => rods(`${id}-zijanker-${i + 1}`, [[[i ? 26 : -26, `(${deep}) / 2 - 8`, i ? -70 : -180], [i ? 26 : -26, `(${deep}) / 2 + 80`, i ? -70 : -180]]], 12, 'zinc', 8))));
const MOUNTS = [[false, 'op de vloer', 'on the floor', 'vloer'], [true, 'zijmontage', 'side fixed', 'zij']];
const STEELRAIL = ['34.11', 'staal'];
const BARRED = 'max(1, round((vak - dp - 98) / (98 + sd) + 0.4999))';
/** Bars in each bay, no more than 98 apart, between two heights. */
const barsIn = (id, make, count = 'nb') => inBays(id, set(`${id}-rij`, { countX: count, stepX: `(vak - dp + sd) / (${count} + 1)`, dx: `dp / 2 - sd / 2 + (vak - dp + sd) / (${count} + 1)` }, make));
const GUARDS = [];
GUARDS.push(
  guard('balustrade-spijlen-stijlen', ['Spijlenbalustrade met stijlen', 'Bar balustrade with posts'], ['Stalen balustrade van stijlen met een onderregel, een bovenregel en verticale spijlen waar een bol van 100 mm niet doorheen kan.', 'Steel balustrade of posts with a bottom rail, a top rail and vertical bars through which a ball of 100 mm cannot pass.'], ...STEELRAIL, [POST, size('sd', 's_d', 'Dikte spijl', 'Thickness of the bar'), flag('vs', 'Vierkante spijlen', 'Square bars'), SIDEWAYS],
    [stands('stijl', 'h - 40', 'coated'), box('bovenregel', ['-L / 2', 'L / 2'], [-25, 25], ['h - 40', 'h - 30'], 'coated'), facing('handregel', [[['-L / 2 - 15', 'h - 30'], ['L / 2 + 15', 'h - 30'], ['L / 2 + 15', 'h - 5'], ['L / 2 + 10', 'h'], ['-L / 2 - 10', 'h'], ['-L / 2 - 15', 'h - 5']]], -25, 50, 'coated'), inBays('onderregel', box('onderregel', ['dp / 2', 'vak - dp / 2'], [-15, 15], [80, 90], 'coated')),
      barsIn('spijlen', [shown('ronde-spijl-groep', 'if(vs, 0, 1) > 0', rods('ronde-spijl', [[[0, 0, 90], [0, 0, 'h - 40']]], 'sd', 'coated', 10)), shown('vierkante-spijl-groep', 'vs', box('vierkante-spijl', ['-sd / 2', 'sd / 2'], ['-sd / 2', 'sd / 2'], [90, 'h - 40'], 'coated'))])],
    [[12, false], [16, false], [12, true], [16, true]].flatMap(([sd, vs]) => [1000, 1200].flatMap((h) => MOUNTS.map(([zi, nl, en, m]) => type(`Spijlenbalustrade ${h}, spijl ${vs ? 'vierkant' : 'rond'} ${sd}, ${nl}`, `Bar balustrade ${h}, ${vs ? 'square' : 'round'} bar ${sd}, ${en}`, { dp: 40, sd, vs, zi, h }, [`${h} hoog`, 'balkonhek', 'spijlenhek', 'stalen hek', vs ? `${sd}x${sd}` : `Ø${sd}`], `${h}-${vs ? 'vierkant' : 'rond'}${sd}-${m}`)))),
    { v: { nb: BARRED }, preview: '1000-rond12-vloer' }),
  guard('balustrade-regels', ['Regelbalustrade', 'Balustrade with horizontal rails'], ['Balustrade van ronde stijlen met een leuning en horizontale regels.', 'Balustrade of round posts with a handrail and horizontal rails.'], '34.11', 'staal-rvs', [POST, size('rd', 'r_d', 'Dikte regel', 'Thickness of the rail'), size('nr', 'n_r', 'Aantal regels', 'Number of rails'), SIDEWAYS],
    [stands('stijl', 'h - 60', 'chrome', { round: true }), atPosts('leuningsteun', rods('leuningsteun', [[[0, 0, 'h - 70'], [0, 0, 'h - 40']]], 14, 'chrome', 10)), rods('leuning', [[['-L / 2 - 60', 0, 'h - 21'], ['L / 2 + 60', 0, 'h - 21']]], 42.4, 'chrome', 18), range(2).map((i) => rods(`leuningdop-${i + 1}`, [[[`${i ? '' : '-'}(L / 2 + 60)`, 0, 'h - 21'], [`${i ? '' : '-'}(L / 2 + 63)`, 0, 'h - 21']]], 44, 'chrome', 18)),
      set('regels', { countZ: 'nr', stepZ: '(h - 160) / nr', dz: '(h - 160) / nr' }, rods('regel', [[['-L / 2', '-dp / 2 - rd / 2 - 4', 0], ['L / 2', '-dp / 2 - rd / 2 - 4', 0]]], 'rd', 'chrome', 10), atPosts('regelhouder', rods('regelhouder', [[[0, '-dp / 2 - rd - 6', 0], [0, '-dp / 2 + 2', 0]]], 'rd + 8', 'chrome', 10)))],
    [4, 5, 6, 7].flatMap((nr) => [1000, 1200].flatMap((h) => MOUNTS.map(([zi, nl, en, m]) => type(`Regelbalustrade ${h}, ${nr} regels, ${nl}`, `Rail balustrade ${h}, ${nr} rails, ${en}`, { dp: 42.4, rd: 12, nr, zi, h }, [`${h} hoog`, 'rvs balustrade', 'liggers', 'horizontale spijlen'], `${h}-${nr}-regels-${m}`)))), { preview: '1000-5-regels-vloer', note: 'Kinderen kunnen op horizontale regels klimmen.' }),
  guard('balustrade-kabels', ['Kabelbalustrade', 'Cable balustrade'], ['Balustrade met gespannen staalkabels door de stijlen, met spanners aan de eindstijlen.', 'Balustrade with tensioned steel cables through the posts and tensioners at the end posts.'], '34.11', 'staal-rvs', [POST, size('kd', 'k_d', 'Dikte kabel', 'Thickness of the cable'), size('nr', 'n_r', 'Aantal kabels', 'Number of cables'), flag('ho', 'Houten leuning', 'Timber handrail'), SIDEWAYS],
    [stands('stijl', 'h - 45', 'chrome'), box('bovenstrip', ['-L / 2', 'L / 2'], [-20, 20], ['h - 45', 'h - 39'], 'chrome'), shown('houten-leuning-groep', 'ho', leg('houten-leuning-plaats', { dz: 'h - 19.5' }, sideways('houten-leuning', [GRIP.map(([y, z]) => [y, z * 0.72])], '-L / 2 - 40', 'L + 80', 'oak'))), shown('stalen-leuning-groep', 'if(ho, 0, 1) > 0', box('stalen-leuning', ['-L / 2 - 20', 'L / 2 + 20'], [-30, 30], ['h - 39', 'h'], 'chrome')),
      set('kabels', { countZ: 'nr', stepZ: '(h - 90) / (nr + 0.4)', dz: '(h - 90) / (nr + 0.4)' }, rods('kabel', [[['-L / 2 - 14', 0, 0], ['L / 2 + 14', 0, 0]]], 'kd', 'steel', 8), range(2).map((i) => { const k = i ? 1 : -1; return [rods(`spanner-${i + 1}`, [[[`${k} * (L / 2 - dp - 90)`, 0, 0], [`${k} * (L / 2 - dp)`, 0, 0]]], 'kd + 6', 'chrome', 10), rods(`eindmoer-${i + 1}`, [[[`${k} * L / 2`, 0, 0], [`${k} * (L / 2 + 14)`, 0, 0]]], 'kd + 9', 'chrome', 6)]; }))],
    [[4, 9], [5, 9], [5, 11]].flatMap(([kd, nr]) => [1000, 1200].flatMap((h) => [false, true].flatMap((ho) => MOUNTS.map(([zi, nl, en, m]) => type(`Kabelbalustrade ${h}, ${nr} kabels Ø${kd}, ${ho ? 'houten' : 'stalen'} leuning, ${nl}`, `Cable balustrade ${h}, ${nr} cables Ø${kd}, ${ho ? 'timber' : 'steel'} handrail, ${en}`, { dp: 50, kd, nr, ho, zi, h }, [`${h} hoog`, 'staaldraadbalustrade', 'draadbalustrade', `Ø${kd}`], `${h}-${nr}x${kd}-${ho ? 'hout' : 'staal'}-${m}`))))), { preview: '1000-9x4-hout-vloer', note: 'Kinderen kunnen op horizontale kabels klimmen.' }),
  guard('balustrade-strippen', ['Strippenbalustrade', 'Flat-bar balustrade'], ['Balustrade van verticale platte staven op een doorgaande strip, met een platte leuning; de stijlen zijn van dezelfde strip.', 'Balustrade of vertical flat bars on a continuous strip, with a flat handrail; the posts are of the same flat.'], ...STEELRAIL, [POST, size('sb', 's_b', 'Breedte strip', 'Width of the flat'), size('sd', 's_d', 'Dikte strip', 'Thickness of the flat'), flag('sc', 'Schuin geplaatste strippen', 'Flats set at an angle'), SIDEWAYS],
    [stands('stijl', 'h - 10', 'coated', { deep: 'sb' }), box('leuningstrip', ['-L / 2', 'L / 2'], ['-sb / 2 - 5', 'sb / 2 + 5'], ['h - 10', 'h'], 'coated'), inBays('onderstrip', box('onderstrip', ['dp / 2', 'vak - dp / 2'], ['-sb / 2', 'sb / 2'], [70, 80], 'coated')), barsIn('strippen', leg('strip-draai', { swing: 'if(sc, 35, 0)' }, box('strip', ['-sd / 2', 'sd / 2'], ['-sb / 2 + if(sc, 5, 0)', 'sb / 2 - if(sc, 5, 0)'], [80, 'h - 10'], 'coated')))],
    [[40, 8], [50, 8], [50, 10], [60, 10]].flatMap(([sb, sd]) => [false, true].flatMap((sc) => MOUNTS.map(([zi, nl, en, m]) => type(`Strippenbalustrade ${sb} x ${sd}${sc ? ', schuin' : ''}, ${nl}`, `Flat-bar balustrade ${sb} x ${sd}${sc ? ', at an angle' : ''}, ${en}`, { dp: 15, sb, sd, sc, zi, h: 1000 }, [`${sb}x${sd}`, 'strippenhek', 'platstaal hek', 'lamellenhek'], `${sb}x${sd}${sc ? '-schuin' : ''}-${m}`)))), { v: { nb: 'max(1, round((vak - dp - 95) / (95 + sd) + 0.4999))' }, preview: '50x10-vloer' }),
  guard('balustrade-maaswerk', ['Balustrade met gaaspaneel', 'Balustrade with mesh panel'], ['Balustrade met panelen van gelast gaas in een lijst van hoekstaal tussen stijlen.', 'Balustrade with panels of welded mesh in a frame of angles between posts.'], '34.12', 'staal-thermisch-verzinkt', [POST, size('mx', 'm_x', 'Maaswijdte', 'Mesh width'), size('mz', 'm_z', 'Maashoogte', 'Mesh height'), size('md', 'm_d', 'Draaddikte', 'Wire thickness'), SIDEWAYS],
    [stands('stijl', 'h - 40', 'zinc'), rods('leuning', [[['-L / 2 - 20', 0, 'h - 21'], ['L / 2 + 20', 0, 'h - 21']]], 42.4, 'zinc', 16), inBays('paneel', leg('paneel-plaats', { dx: 'dp / 2 + 12', dz: 80 }, box('lijst-onder', [0, 'pb'], [-15, 15], [0, 4], 'zinc'), box('lijst-boven', [0, 'pb'], [-15, 15], ['ph - 4', 'ph'], 'zinc'), range(2).map((i) => box(`lijst-zij-${i + 1}`, i ? ['pb - 4', 'pb'] : [0, 4], [-15, 15], [4, 'ph - 4'], 'zinc')), range(4).map((i) => box(`paneellip-${i + 1}`, i % 2 ? ['pb', 'pb + 12'] : [-12, 0], [-3, 3], i > 1 ? ['ph - 130', 'ph - 90'] : [90, 130], 'zinc')),
      set('staande-draden', { countX: 'max(1, round(pb / mx) - 1)', stepX: 'pb / max(2, round(pb / mx))', dx: 'pb / max(2, round(pb / mx))' }, rods('staande-draad', [[[0, 'md / 2', 4], [0, 'md / 2', 'ph - 4']]], 'md', 'zinc', 5)), set('liggende-draden', { countZ: 'max(1, round(ph / mz) - 1)', stepZ: 'ph / max(2, round(ph / mz))', dz: 'ph / max(2, round(ph / mz))' }, rods('liggende-draad', [[[4, '-md / 2', 0], ['pb - 4', '-md / 2', 0]]], 'md', 'zinc', 5))))],
    [[50, 50, 4], [40, 40, 4], [50, 200, 6], [30, 30, 3]].flatMap(([mx, mz, md]) => [1000, 1200].flatMap((h) => MOUNTS.map(([zi, nl, en, m]) => type(`Gaasbalustrade ${h}, maas ${mx} x ${mz}, ${nl}`, `Mesh balustrade ${h}, mesh ${mx} x ${mz}, ${en}`, { dp: 40, mx, mz, md, zi, h }, [`${mx}x${mz}`, 'gaaspaneel', 'galerijhek', 'draadstaal'], `${h}-${mx}x${mz}-${m}`)))), { v: { pb: 'vak - dp - 24', ph: 'h - 140' }, preview: '1000-50x50-vloer' }),
  guard('balustrade-perforatie', ['Balustrade met geperforeerde plaat', 'Balustrade with perforated plate'], ['Balustrade met panelen van geperforeerde staalplaat tussen stijlen, onder een ronde leuning.', 'Balustrade with panels of perforated steel plate between posts, below a round handrail.'], ...STEELRAIL, [POST, size('gd', 'g_d', 'Diameter gat', 'Hole diameter'), size('gs', 'g_s', 'Steek', 'Pitch'), SIDEWAYS],
    [stands('stijl', 'h - 40', 'coated'), rods('leuning', [[['-L / 2 - 20', 0, 'h - 21'], ['L / 2 + 20', 0, 'h - 21']]], 42.4, 'coated', 16), inBays('paneel', leg('paneel-plaats', { dx: 'dp / 2 + 10', dz: 70 },
      box('paneelrand-onder', [0, 'pb'], [-1, 1], [0, 30], 'coated'), box('paneelrand-boven', [0, 'pb'], [-1, 1], ['ph - 30', 'ph'], 'coated'), range(2).map((i) => box(`paneelrand-zij-${i + 1}`, i ? ['pb - 30', 'pb'] : [0, 30], [-1, 1], [30, 'ph - 30'], 'coated')), range(2).map((i) => box(`paneelzetting-${i + 1}`, [0, 'pb'], [1, 20], i ? ['ph - 2', 'ph'] : [0, 2], 'coated')), range(4).map((i) => box(`paneellip-${i + 1}`, i % 2 ? ['pb', 'pb + 10'] : [-10, 0], [-4, 4], i > 1 ? ['ph - 130', 'ph - 90'] : [90, 130], 'coated')),
      set('perforaties', { countX: 'gx', stepX: '(pb - 60) / gx', countZ: 'gz', stepZ: '(ph - 60) / gz', dx: 30, dz: 30 }, facing('perforatie', [[[0, 0], ['(pb - 60) / gx', 0], ['(pb - 60) / gx', '(ph - 60) / gz'], [0, '(ph - 60) / gz']], range(8).map((k) => [`(pb - 60) / gx / 2 + gd / 2 * ${Math.cos((k * Math.PI) / 4).toFixed(4)}`, `(ph - 60) / gz / 2 + gd / 2 * ${Math.sin((k * Math.PI) / 4).toFixed(4)}`])], -1, 2, 'coated'))))],
    [[30, 60], [40, 70], [50, 80], [60, 90]].flatMap(([gd, gs]) => [1000, 1200].flatMap((h) => MOUNTS.map(([zi, nl, en, m]) => type(`Perforatiebalustrade ${h}, gat ${gd} steek ${gs}, ${nl}`, `Perforated balustrade ${h}, hole ${gd} pitch ${gs}, ${en}`, { dp: 40, gd, gs, zi, h }, [`R${gd}T${gs}`, 'geperforeerde plaat', 'plaatbalustrade', 'gaatjesplaat'], `${h}-r${gd}t${gs}-${m}`)))), { v: { pb: 'vak - dp - 20', ph: 'h - 130', gx: 'max(1, round((pb - 60) / gs))', gz: 'round((ph - 60) / gs)' }, preview: '1000-r50t80-vloer', note: 'Het gatenpatroon is vereenvoudigd.' }),
);

// Glass: panes of laminated glass with 10 mm between them; `gt` is the thickness of the whole pane.
const PANE = size('gt', 'g_t', 'Dikte glas', 'Thickness of the glass');
const glassGuard = (id, name, text, parameters, parts, types, { v, note, preview } = {}) => own(GUARD('34.11', 'glas-helder'), id, name, text, [RUN(), TALL(), wide('hm', 'h_m', 'Grootste breedte ruit', 'Greatest width of a pane', 1200, 600, 2000), PANE, ...parameters, many('nr', 'n_r', 'Aantal ruiten', 'Number of panes')], parts, types,
  { ...still, v: { vak: 'L / nr', ...v }, formulas: [{ parameter: 'nr', expression: 'max(1, round(L / hm + 0.4999))' }], sources: RULES, preview, note: `Toets de hoogte en de openingen aan het Besluit bouwwerken leefomgeving. ${MAKER}${note ? ` ${note}` : ''}` });
const panes = (id, z0, z1, y = 0) => set(`${id}-ruiten`, { countX: 'nr', stepX: 'vak', dx: '-L / 2' }, range(2).map((i) => box(`${id}-blad-${i + 1}`, [5, 'vak - 5'], i ? [`${y} + 0.75`, `${y} + gt / 2`] : [`${y} - gt / 2`, `${y} - 0.75`], [z0, z1], 'glass')), box(`${id}-folie`, [6, 'vak - 6'], [`${y} - 0.75`, `${y} + 0.75`], [z0, `${z1} - 1`], 'white'));
const TOPS = [flag('ka', 'Afdekprofiel op het glas', 'Cap on the glass'), flag('lr', 'Ronde leuning op het glas', 'Round handrail on the glass')];
const glassTop = (y = 0) => [shown('afdekprofiel-groep', 'ka', sideways('afdekprofiel', [[[-13, -22], [-11, -22], [-11, 0], [11, 0], [11, -22], [13, -22], [13, 3], [-13, 3]].map(([u, v]) => [`${y} + ${u}`, `h - 3 + ${v}`])], '-L / 2', 'L', 'chrome')), shown('ronde-leuning-groep', 'lr', rods('leuning', [[['-L / 2 - 30', y, 'h - 24'], ['L / 2 + 30', y, 'h - 24']]], 48.3, 'chrome', 20))];
const TOPKINDS = [[false, false, 'zonder leuning', 'without handrail', 'vrij'], [true, false, 'met afdekprofiel', 'with cap', 'afdek'], [false, true, 'met ronde leuning', 'with round handrail', 'leuning']];
GUARDS.push(
  glassGuard('balustrade-glas-profiel', ['Glazen balustrade in klemprofiel', 'Glass balustrade in a base channel'], ['Glazen balustrade zonder stijlen, onderaan geklemd in een aluminium profiel op de vloer of tegen de vloerrand.', 'Glass balustrade without posts, clamped at the bottom in an aluminium channel on the floor or against its edge.'], [...TOPS, SIDEWAYS],
    [leg('profiel-plaats', { dz: 'zp' }, sideways('klemprofiel', [[[-32, 0], [32, 0], [32, 'if(zi, 150, 118)'], [27, 'if(zi, 155, 122)'], ['gt / 2 + 6', 'if(zi, 155, 122)'], ['gt / 2 + 6', 25], ['-gt / 2 - 6', 25], ['-gt / 2 - 6', 'if(zi, 155, 122)'], [-27, 'if(zi, 155, 122)'], [-32, 'if(zi, 150, 118)']]], '-L / 2', 'L', 'alu'),
      range(2).map((i) => sideways(`klemrubber-${i + 1}`, [[['gt / 2', 'if(zi, 135, 100)'], ['gt / 2 + 6', 'if(zi, 135, 100)'], ['gt / 2 + 6', 'if(zi, 157, 124)'], ['gt / 2', 'if(zi, 159, 126)']].map(([y, z]) => [i ? y : `-(${y})`, z])], '-L / 2', 'L', 'rubber')), box('glassteun', ['-L / 2', 'L / 2'], ['-gt / 2 - 2', 'gt / 2 + 2'], [25, 30], 'black'), range(2).map((i) => box(`eindkap-${i + 1}`, i ? ['L / 2', 'L / 2 + 3'] : ['-L / 2 - 3', '-L / 2'], [-32, 32], [0, 'if(zi, 155, 122)'], 'alu')),
      set('ankers', { countX: 'round(L / 300)', stepX: 'L / round(L / 300)', dx: '-L / 2 + L / round(L / 300) / 2' }, shown('vloeranker-groep', 'if(zi, 0, 1) > 0', rods('vloeranker', [[[0, 0, -90], [0, 0, 5]]], 12, 'zinc', 8)), shown('zijanker-groep', 'zi', rods('zijanker', [[[0, 24, 60], [0, 130, 60]]], 12, 'zinc', 8)))), panes('glas', 'zp + 30', 'if(ka, h - 3, if(lr, h - 24, h))'), glassTop()],
    [[17.5, 1000], [21.5, 1000], [21.5, 1200], [25.5, 1200]].flatMap(([gt, h]) => TOPKINDS.flatMap(([ka, lr, nl, en, id]) => MOUNTS.map(([zi, ml, me, m]) => type(`Glasbalustrade ${h}, glas ${gt}, ${nl}, ${ml}`.replace('.', ','), `Glass balustrade ${h}, glass ${gt}, ${en}, ${me}`, { gt, h, ka, lr, zi }, [`${h} hoog`, 'glazen balustrade', 'inklemprofiel', 'vrijstaand glas'], `${h}-${String(gt).replace('.', '-')}-${id}-${m}`)))),
    { v: { zp: 'if(zi, -165, 0)' }, preview: '1000-17-5-afdek-vloer' }),
  glassGuard('balustrade-glas-puntbevestigd', ['Puntbevestigde glazen balustrade', 'Point-fixed glass balustrade'], ['Glazen balustrade voor de vloerrand, vastgezet met ronde puntklemmen door het glas.', 'Glass balustrade before the edge of the floor, held by round point fixings through the glass.'], [size('kd', 'k_d', 'Diameter klem', 'Diameter of the fixing'), wide('ka', 'k_a', 'Afstand tot de vloerrand', 'Distance to the floor edge', 40, 20, 80), flag('af', 'Afdekprofiel op het glas', 'Cap on the glass')],
    [panes('glas', -250, 'if(af, h - 3, h)'), shown('afdekprofiel-groep', 'af', sideways('afdekprofiel', [[[-15, -22], [-13, -22], [-13, 0], [13, 0], [13, -22], [15, -22], [15, 3], [-15, 3]].map(([u, v]) => [u, `h - 3 + ${v}`])], '-L / 2', 'L', 'chrome')),
      set('klemmen', { countX: 'nr', stepX: 'vak', dx: '-L / 2' }, range(4).map((i) => leg(`klem-plaats-${i + 1}`, { dx: `vak * ${i % 2 ? 0.8 : 0.2}`, dz: i > 1 ? -70 : -190 }, node(`puntklem-${i + 1}`, 'turn', { section: [['-gt / 2 - 12', 0], ['gt / 2 + ka', 0], ['gt / 2 + ka', 'kd / 2'], ['gt / 2 + 2', 'kd / 2'], ['gt / 2 + 2', 'kd / 2 - 3'], ['gt / 2', 'kd / 2 - 3'], ['gt / 2', 9], ['-gt / 2', 9], ['-gt / 2', 'kd / 2'], ['-gt / 2 - 9', 'kd / 2'], ['-gt / 2 - 12', 'kd / 2 - 3']], dx: 0, dy: 0, dz: 0 }, { material: 'chrome', axis: 'y' }), rods(`klemanker-${i + 1}`, [[[0, 'gt / 2 + ka', 0], [0, 'gt / 2 + ka + 110', 0]]], 12, 'zinc', 8))))],
    [[17.5, 50, 1000], [21.5, 50, 1000], [21.5, 60, 1200], [25.5, 60, 1200]].flatMap(([gt, kd, h]) => [false, true].map((af) => type(`Puntbevestigd glas ${h}, glas ${gt}, klem Ø${kd}${af ? ', afdekprofiel' : ''}`.replace('.', ','), `Point-fixed glass ${h}, glass ${gt}, fixing Ø${kd}${af ? ', cap' : ''}`, { gt, kd, h, af }, [`${h} hoog`, 'glazen balustrade', 'puntklem', 'glasklem rond'], `${h}-${String(gt).replace('.', '-')}-k${kd}${af ? '-afdek' : ''}`))), { preview: '1000-17-5-k50-afdek' }),
  guard('balustrade-glas-stijlen', ['Glazen balustrade met stijlen', 'Glass balustrade with posts'], ['Glazen panelen in klemmen tussen stijlen, met een doorgaande leuning.', 'Glass panels in clamps between posts, with a continuous handrail.'], '34.11', 'glas-helder', [POST, PANE, flag('rs', 'Ronde stijlen', 'Round posts'), SIDEWAYS],
    [shown('ronde-stijlen', 'rs', stands('stijl-rond', 'h - 60', 'chrome', { round: true })), shown('vierkante-stijlen', 'if(rs, 0, 1) > 0', stands('stijl-vierkant', 'h - 60', 'chrome')), atPosts('leuningsteun', rods('leuningsteun', [[[0, 0, 'h - 62'], [0, 0, 'h - 40']]], 14, 'chrome', 10)), rods('leuning', [[['-L / 2 - 40', 0, 'h - 21'], ['L / 2 + 40', 0, 'h - 21']]], 42.4, 'chrome', 18),
      inBays('ruit', range(2).map((i) => box(`glasblad-${i + 1}`, ['dp / 2 + 18', 'vak - dp / 2 - 18'], i ? [0.4, 'gt / 2'] : ['-gt / 2', -0.4], [80, 'h - 100'], 'glass')), box('glasfolie', ['dp / 2 + 19', 'vak - dp / 2 - 19'], [-0.4, 0.4], [81, 'h - 101'], 'white'), range(4).map((i) => { const [side, z] = [i % 2, i > 1 ? 'h - 260' : 200]; return [facing(`glasklem-${i + 1}`, [[[0, 0], [44, 0], [52, 8], [52, 42], [44, 50], [0, 50]].map(([x, v]) => [side ? `vak - dp / 2 - ${x} + 2` : `dp / 2 + ${x} - 2`, `${z} + ${v}`])], '-gt / 2 - 10', 'gt + 20', 'chrome')]; }))],
    [[42.4, 8.8, true], [42.4, 10.8, true], [40, 8.8, false], [40, 10.8, false]].flatMap(([dp, gt, rs]) => [1000, 1200].flatMap((h) => MOUNTS.map(([zi, nl, en, m]) => type(`Glasbalustrade ${h}, ${rs ? 'ronde' : 'vierkante'} stijl, glas ${gt}, ${nl}`.replace('.', ','), `Glass balustrade ${h}, ${rs ? 'round' : 'square'} post, glass ${gt}, ${en}`, { dp, gt, rs, zi, h }, [`${h} hoog`, 'glazen balustrade', 'glasklem', 'rvs balustrade'], `${h}-${rs ? 'rond' : 'vierkant'}-${String(gt).replace('.', '-')}-${m}`)))), { preview: '1000-rond-8-8-vloer' }),
);

// --- Railings of timber, wrought iron and stone, and in an opening ----------------------------------
/** A spiral from its eye outward, and an S of two of them that meet in the middle. */
const curl = (cx, cz, r, from, turns, s = 1, n = 15) => range(n).map((k) => { const f = k / (n - 1); const [a, rr] = [((from + s * turns * 360 * f) * Math.PI) / 180, r * (0.2 + 0.8 * f)]; return [cx + rr * Math.cos(a), cz + rr * Math.sin(a)]; });
const ribbon = (points, t) => { const at = (i) => points[Math.min(points.length - 1, Math.max(0, i))]; const off = (s) => points.map(([x, z], i) => { const [a, b] = [at(i - 1), at(i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (s * t * (b[1] - a[1])) / l / 2, z + (s * t * (b[0] - a[0])) / l / 2]; }); return [...off(1), ...off(-1).reverse()]; };
const scroll = (r) => { const upper = curl(0, r, r, 180, 1.25); return ribbon([...upper.slice(0, -1), [0, 0], ...upper.slice(0, -1).reverse().map(([x, z]) => [-x, -z])], 5); };
GUARDS.push(
  own(GUARD('34.12', 'staal'), 'frans-balkon', ['Frans balkon', 'French balcony railing'], ['Hek voor een openslaande deur of een raam tot de vloer, tussen of voor de dagkanten bevestigd.', 'Railing before a French door or a window down to the floor, fixed between or before the reveals.'],
    [size('b', 'b', 'Breedte opening', 'Width of the opening'), TALL(), flag('sp', 'Spijlen', 'Bars'), flag('gl', 'Glas', 'Glass'), flag('st', 'Strippen', 'Flat bars'), wide('bu', 'b_u', 'Overlap op de gevel', 'Overlap on the facade', 80, 40, 200), wide('af', 'a_f', 'Afstand tot de gevel', 'Distance to the facade', 40, 15, 120)],
    [range(2).map((i) => { const x = `${i ? 1 : -1} * (b / 2 + bu - 20)`; return [box(`stijl-${i + 1}`, [`${x} - 20`, `${x} + 20`], [-10, 10], [60, 'h'], 'coated'), range(2).map((k) => [rods(`gevelsteun-${2 * i + k + 1}`, [[[x, 10, k ? 'h - 120' : 180], [x, '10 + af', k ? 'h - 120' : 180]]], 20, 'coated', 10), rods(`gevelrozet-${2 * i + k + 1}`, [[[x, '4 + af', k ? 'h - 120' : 180], [x, '10 + af', k ? 'h - 120' : 180]]], 60, 'coated', 16), rods(`gevelanker-${2 * i + k + 1}`, [[[x, '10 + af', k ? 'h - 120' : 180], [x, '100 + af', k ? 'h - 120' : 180]]], 10, 'zinc', 8)])]; }),
      box('bovenregel', ['-b / 2 - bu', 'b / 2 + bu'], [-25, 25], ['h', 'h + 10'], 'coated'), box('onderregel', ['-b / 2 - bu + 40', 'b / 2 + bu - 40'], [-10, 10], [60, 80], 'coated'),
      ['sp', 'st'].map((k) => shown(`${k}-groep`, k, set(`${k}-rij`, { countX: 'nb', stepX: 'bw / (nb + 1)', dx: '-bw / 2 + bw / (nb + 1)' }, k === 'sp' ? rods('spijl', [[[0, 0, 80], [0, 0, 'h']]], 14, 'coated', 10) : box('strip', [-4, 4], [-20, 20], [80, 'h'], 'coated')))),
      shown('glas-groep', 'gl', box('ruit', ['-bw / 2 + 15', 'bw / 2 - 15'], [-5.4, 5.4], [90, 'h - 12'], 'glass'), range(2).map((i) => box(`glaslijst-${i + 1}`, i ? ['bw / 2 - 30', 'bw / 2'] : ['-bw / 2', '30 - bw / 2'], [5.4, 9.4], [90, 'h - 12'], 'coated')))],
    [['sp', 'spijlen', 'bars'], ['st', 'strippen', 'flat bars'], ['gl', 'glas', 'glass']].flatMap(([k, nl, en]) => [800, 900, 1000, 1200, 1500, 1800].map((b) => type(`Frans balkon ${b}, ${nl}`, `French balcony ${b}, ${en}`, { b, sp: k === 'sp', st: k === 'st', gl: k === 'gl' }, [`${b} breed`, 'raamhek', 'valbeveiliging raam', 'balkonhek', 'juliette balkon'], `${nl}-${b}`))),
    { ...still, v: { bw: 'b + 2 * bu - 80', nb: 'max(1, round((bw - 98) / 112 + 0.4999))' }, sources: RULES, preview: 'spijlen-1200', note: 'Toets de hoogte en de openingen aan het Besluit bouwwerken leefomgeving.' }),
  guard('balustrade-hout-gedraaid', ['Houten balustrade met gedraaide spijlen', 'Timber balustrade with turned balusters'], ['Houten balustrade langs een trapgat, met hoekpalen, een gevormde leuning, een onderregel en gedraaide of rechte spijlen.', 'Timber balustrade along a stairwell, with newels, a moulded handrail, a bottom rail and turned or square balusters.'], '34.11', 'hout-eiken', [POST, flag('rv', 'Rechte spijlen', 'Square balusters'), flag('wi', 'Wit geverfde spijlen', 'White painted balusters')],
    [atPosts('paal', newel('paal', 0, 0, 0, 'h + 60', 'oak')), inBays('regels', leg('leuning-plaats', { dx: 'dp / 2', dz: 'h - 27' }, sideways('leuning', [GRIP], 0, 'vak - dp', 'oak')), sideways('onderregel', [[[-32, 60], [32, 60], [32, 88], [24, 98], [-24, 98], [-32, 88]]], 'dp / 2', 'vak - dp', 'oak')),
      set('spijl-vakken', { countX: 'ns - 1', stepX: 'vak', dx: '(dp - L) / 2' }, set('spijl-rij', { countX: 'nb', stepX: '(vak - dp + 40) / (nb + 1)', dx: 'dp / 2 - 20 + (vak - dp + 40) / (nb + 1)' }, ['oak', 'white'].map((paint) => shown(`spijl-${paint}-groep`, paint === 'white' ? 'wi' : 'if(wi, 0, 1) > 0', shown(`gedraaid-${paint}-groep`, 'if(rv, 0, 1) > 0', turnedBar(`gedraaide-spijl-${paint}`, 98, 'h - 53', paint)), shown(`recht-${paint}-groep`, 'rv', box(`rechte-spijl-${paint}`, [-16, 16], [-16, 16], [98, 'h - 53'], paint))))))],
    [[false, 'gedraaide', 'turned'], [true, 'rechte', 'square']].flatMap(([rv, nl, en]) => [[false, 'eiken', 'oak'], [true, 'wit', 'white']].flatMap(([wi, c, ce]) => [900, 1000, 1100].map((h) => type(`Houten balustrade ${h}, ${nl} spijlen, ${c}`, `Timber balustrade ${h}, ${en} balusters, ${ce}`, { dp: 90, rv, wi, h }, [`${h} hoog`, 'traphek', 'trapgathek', 'spijlenhek hout'], `${nl}-${c}-${h}`)))), { v: { nb: 'max(1, round((vak - dp - 95) / 135 + 0.4999))' }, preview: 'gedraaide-wit-1000' }),
  guard('balustrade-smeedijzer', ['Smeedijzeren balustrade', 'Wrought iron balustrade'], ['Sierhek van smeedijzer met vierkante spijlen, krullen, banden en een geprofileerde leuning.', 'Ornamental wrought iron railing with square bars, scrolls, collars and a moulded handrail.'], '34.12', 'staal', [POST, flag('kr', 'Krullen tussen de spijlen', 'Scrolls between the bars'), flag('pu', 'Pijlpunten boven de regel', 'Spearheads above the rail'), SIDEWAYS],
    [stands('stijl', 'h - 30', 'iron'), atPosts('stijlknop', post('stijlknop', [['h', 0], ['h', 12], ['h + 8', 14], ['h + 14', 8], ['h + 30', 22], ['h + 48', 16], ['h + 56', 0]], 'iron')), sideways('leuning', [[[-22, 'h - 14'], [22, 'h - 14'], [22, 'h - 6'], [14, 'h'], [-14, 'h'], [-22, 'h - 6']]], '-L / 2', 'L', 'iron'),
      inBays('regel', range(3).map((i) => box(`regel-${i + 1}`, ['dp / 2', 'vak - dp / 2'], [-12, 12], [['h - 24', 'h - 14'], ['h - 150', 'h - 142'], [90, 100]][i], 'iron'))),
      barsIn('spijlen', [box('spijl', [-7, 7], [-7, 7], [100, 'h - 24'], 'iron'), box('band-onder', [-11, 11], [-11, 11], [190, 205], 'iron'), post('knoop', [['h / 2 - 28', 0], ['h / 2 - 28', 9], ['h / 2 - 10', 19], ['h / 2 + 10', 19], ['h / 2 + 28', 9], ['h / 2 + 28', 0]], 'iron'), shown('pijlpunt-groep', 'pu', node('pijlpunt', 'frustum', { b0: 26, d0: 10, b1: 2, d1: 2, z0: 'h', z1: 'h + 70' }, { material: 'iron' }))]),
      shown('krullen', 'kr', set('krul-vakken', { countX: 'ns - 1', stepX: 'vak', dx: '(dp - L) / 2' }, set('krul-rij', { countX: 'nb + 1', stepX: '(vak - dp + sd) / (nb + 1)', dx: 'dp / 2 - sd / 2 + (vak - dp + sd) / (nb + 1) / 2' }, leg('krul-plaats', { dz: 'h - 83' }, facing('krul', [scroll(28)], -6, 12, 'iron')), leg('krul-onder', { dz: 290 }, facing('onderkrul', [scroll(40)], -6, 12, 'iron')), leg('krul-boven', { dz: 'h - 250' }, facing('bovenkrul', [scroll(40)], -6, 12, 'iron')))))],
    [[false, false, 'spijlen', 'bars'], [true, false, 'krullen', 'scrolls'], [false, true, 'pijlpunten', 'spearheads'], [true, true, 'krullen en pijlpunten', 'scrolls and spearheads']].flatMap(([kr, pu, nl, en]) => [900, 1000].flatMap((h) => MOUNTS.map(([zi, ml, me, m]) => type(`Smeedijzeren hek ${h}, ${nl}, ${ml}`, `Wrought iron railing ${h}, ${en}, ${me}`, { dp: 25, kr, pu, zi, h }, [`${h} hoog`, 'sierhek', 'krullenhek', 'gietijzeren hek'], `${nl.replaceAll(' ', '-')}-${h}-${m}`)))), { v: { sd: '14', nb: 'max(1, round((vak - dp - 98) / 112 + 0.4999))' }, preview: 'krullen-1000-vloer' }),
  own(GUARD('34.12', 'natuursteen'), 'balustrade-steen', ['Stenen balustrade met balusters', 'Stone balustrade with balusters'], ['Klassieke balustrade van gietsteen of natuursteen met buikige balusters tussen een plint en een dekplaat, met pijlers aan de einden.', 'Classic balustrade of cast or natural stone with bulbous balusters between a plinth and a coping, with piers at the ends.'],
    [wide('L', 'L', 'Lengte', 'Length', 2500, 1300, 8000), size('h', 'h', 'Hoogte', 'Height'), size('bd', 'b_d', 'Diameter baluster', 'Diameter of the baluster'), size('pb', 'p_b', 'Breedte pijler', 'Width of the pier'), many('nb', 'n_b', 'Aantal balusters', 'Number of balusters')],
    [range(2).map((i) => leg(`pijler-plaats-${i + 1}`, { dx: `${i ? 1 : -1} * (L - pb) / 2` }, box(`pijler-${i + 1}`, ['-pb / 2', 'pb / 2'], ['-pb / 2', 'pb / 2'], [0, 'h'], 'stone'), box(`pijlervoet-${i + 1}`, ['-pb / 2 - 20', 'pb / 2 + 20'], ['-pb / 2 - 20', 'pb / 2 + 20'], [0, 120], 'stone'), box(`pijlerdek-${i + 1}`, ['-pb / 2 - 25', 'pb / 2 + 25'], ['-pb / 2 - 25', 'pb / 2 + 25'], ['h', 'h + 60'], 'stone'), post(`bol-${i + 1}`, [['h + 60', 0], ['h + 60', 45], ['h + 80', 40], ['h + 90', 'pb * 0.2'], ['h + 90 + pb * 0.15', 'pb * 0.33'], ['h + 90 + pb * 0.35', 'pb * 0.4'], ['h + 90 + pb * 0.55', 'pb * 0.33'], ['h + 90 + pb * 0.68', 'pb * 0.18'], ['h + 90 + pb * 0.72', 0]], 'stone'))),
      box('plint', ['-L / 2 + pb', 'L / 2 - pb'], ['-bd / 2 - 25', 'bd / 2 + 25'], [0, 100], 'stone'), sideways('dekplaat', [[['-bd / 2 - 20', 'h - 110'], ['bd / 2 + 20', 'h - 110'], ['bd / 2 + 45', 'h - 70'], ['bd / 2 + 45', 'h - 15'], ['bd / 2 + 30', 'h'], ['-bd / 2 - 30', 'h'], ['-bd / 2 - 45', 'h - 15'], ['-bd / 2 - 45', 'h - 70']]], '-L / 2 + pb', 'L - 2 * pb', 'stone'),
      set('balusters', { countX: 'nb', stepX: '(L - 2 * pb) / nb', dx: '-(L - 2 * pb) / 2 + (L - 2 * pb) / nb / 2' }, box('balustervoet', ['-0.42 * bd', '0.42 * bd'], ['-0.42 * bd', '0.42 * bd'], [100, 130], 'stone'), box('balusterkop', ['-0.42 * bd', '0.42 * bd'], ['-0.42 * bd', '0.42 * bd'], ['h - 135', 'h - 110'], 'stone'), post('baluster', [[0, 0], [0, 0.4], [0.05, 0.4], [0.08, 0.26], [0.14, 0.3], [0.24, 0.46], [0.33, 0.5], [0.42, 0.45], [0.58, 0.28], [0.76, 0.2], [0.86, 0.19], [0.88, 0.28], [0.92, 0.28], [0.94, 0.36], [1, 0.38], [1, 0]].map(([z, r]) => [`130 + ${z} * (h - 265)`, r ? `${r} * bd` : 0]), 'stone'))],
    [[700, 120, 300], [700, 140, 300], [800, 140, 300], [800, 160, 350], [900, 140, 350], [900, 160, 350], [1000, 160, 400], [1000, 180, 400], [1100, 180, 450]].map(([h, bd, pb]) => type(`Stenen balustrade ${h}, baluster Ø${bd}, pijler ${pb}`, `Stone balustrade ${h}, baluster Ø${bd}, pier ${pb}`, { h, bd, pb }, [`${h} hoog`, `Ø${bd}`, 'balusterhek', 'terrasbalustrade', 'gietsteen'], `${h}-${bd}-${pb}`)), { ...still, formulas: [{ parameter: 'nb', expression: 'max(1, round((L - 2 * pb) / (bd + 60)))' }], preview: '900-160-350' }),
);

// --- Handrails, railings for plant and stair balustrades --------------------------------------------
const SECTIONS = { ro: ['rond', 'round'], vi: ['vierkant', 'square'], pl: ['plat', 'flat'], ho: ['hout rond', 'round timber'], hv: ['hout gevormd', 'moulded timber'] };
/** A handrail up the pitch at its own height, in the section of its type; `l` is its length along the pitch. */
const anyRail = (id, l) => [
  shown(`${id}-rond-groep`, 'ro', rods(`${id}-rond`, [[[0, 0, 0], [l, 0, 0]]], 'dl', 'chrome', 20)), shown(`${id}-hout-groep`, 'ho', rods(`${id}-hout`, [[[0, 0, 0], [l, 0, 0]]], 'dl', 'oak', 20)),
  shown(`${id}-vierkant-groep`, 'vi', sideways(`${id}-vierkant`, [[[-1, -0.8], [-0.8, -1], [0.8, -1], [1, -0.8], [1, 0.8], [0.8, 1], [-0.8, 1], [-1, 0.8]].map(([y, z]) => [`${y} * dl / 2`, `${z} * dl / 2`])], 0, l, 'chrome')),
  shown(`${id}-plat-groep`, 'pl', sideways(`${id}-plat`, [[['-dl / 2', 'dl / 2 - 10'], ['dl / 2', 'dl / 2 - 10'], ['dl / 2', 'dl / 2 - 2'], ['dl / 2 - 2', 'dl / 2'], ['2 - dl / 2', 'dl / 2'], ['-dl / 2', 'dl / 2 - 2']]], 0, l, 'coated')),
  shown(`${id}-gevormd-groep`, 'hv', sideways(`${id}-gevormd`, [GRIP.map(([y, z]) => [`${(y / 58).toFixed(4)} * dl`, `${(z / 54).toFixed(4)} * dl`])], 0, l, 'oak')),
];
const KINDS = Object.entries(SECTIONS).map(([k, [nl, en]]) => flag(k, `Leuning ${nl}`, `Handrail ${en}`));
const only = (k) => Object.fromEntries(Object.keys(SECTIONS).map((x) => [x, x === k]));
/** The bracket under a rail: a rosette on the wall at y = 0, an arm and a saddle; the rail lies `dw` from the wall. */
const bracket = (id, z = 0, paint = 'steel') => [
  rods(`${id}-rozet`, [[[0, 0, `${z} - 70`], [0, -6, `${z} - 70`]]], 64, paint, 20), rods(`${id}-schroef`, [0, 120, 240].map((a) => [[23 * Math.cos((a * Math.PI) / 180), -6, `${z} - 70 + ${(23 * Math.sin((a * Math.PI) / 180)).toFixed(2)}`], [23 * Math.cos((a * Math.PI) / 180), -8, `${z} - 70 + ${(23 * Math.sin((a * Math.PI) / 180)).toFixed(2)}`]]), 9, 'zinc', 8),
  rods(`${id}-arm`, [[[0, -6, `${z} - 70`], [0, '-dw + 14', `${z} - 70`]], [[0, '-dw + 14', `${z} - 70`], [0, '-dw + 4', `${z} - 66`]], [[0, '-dw + 4', `${z} - 66`], [0, '-dw', `${z} - 56`]], [[0, '-dw', `${z} - 56`], [0, '-dw', `${z} - dl / 2 - 3`]]], 14, paint, 12),
];
const FROMWALL = wide('dw', 'd_w', 'Hart leuning tot de wand', 'Centre of the rail to the wall', 75, 60, 120);
const TILT = (value = 0, most = 45) => slope('a', 'α', 'Helling', 'Pitch', value, 0, most);
GUARDS.push(
  own(GUARD('34.21', 'staal-rvs'), 'wandleuning', ['Wandleuning met leuningdragers', 'Handrail on the wall with brackets'], ['Leuning langs een wand of trap op leuningdragers, met een ronde, vierkante, platte of houten doorsnede; de helling volgt de trap.', 'Handrail along a wall or stair on brackets, of round, square, flat or timber section; its pitch follows the stair.'],
    [wide('L', 'L', 'Horizontale lengte', 'Horizontal length', 2500, 400, 6000), RAIL, TILT(), size('dl', 'd_l', 'Maat leuning', 'Size of the handrail'), ...KINDS, FROMWALL, wide('hm', 'h_m', 'Grootste afstand dragers', 'Greatest distance between the brackets', 1000, 500, 1500), many('nd', 'n_d', 'Aantal dragers', 'Number of brackets')],
    [leg('leuning-plaats', { dx: '-L / 2', dy: '-dw', dz: 'hl - dl / 2', lean: 'a' }, anyRail('leuning', 'L / cos(a)'), range(2).map((i) => rods(`einddop-${i + 1}`, [[[i ? 'L / cos(a)' : 0, 0, 0], [i ? 'L / cos(a) + 4' : -4, 0, 0]]], '0.9 * dl', 'steel', 20))),
      pose('drager-lijn', { countX: 'nd', stepX: '(L - 300) / (nd - 1) / cos(a)', lean: 'a', dx: '150 - L / 2', dz: 'hl - dl / 2 + 150 * tan(a)' }), pose('drager-stand', { lean: '-a' }, 'drager-lijn'), on('drager-stand', bracket('drager'))],
    [['ro', 33.7], ['ro', 42.4], ['ro', 48.3], ['vi', 40], ['vi', 50], ['pl', 50], ['pl', 60], ['ho', 40], ['ho', 45], ['ho', 50], ['hv', 58]].flatMap(([k, dl]) => [[0, 'horizontaal', 'level'], [38, 'langs de trap', 'along the stair']].map(([a, nl, en]) => type(`Wandleuning ${SECTIONS[k][0]} ${dl}, ${nl}`.replace('.', ','), `Wall handrail, ${SECTIONS[k][1]} ${dl}, ${en}`, { dl, ...only(k), a }, [`Ø${dl}`, 'trapleuning', 'muurleuning', 'handrail'], `${SECTIONS[k][0].replace(' ', '-')}-${String(dl).replace('.', '-')}-${a ? 'trap' : 'horizontaal'}`))),
    { ...still, formulas: [{ parameter: 'nd', expression: 'max(1, round((L - 300) / cos(a) / hm + 0.4999)) + 1' }], sources: RULES, preview: 'rond-42-4-trap', note: 'De hoogte is die recht boven de trede.' }),
  own(GUARD('34.21', 'staal-rvs', 400, 'IfcDiscreteAccessory'), 'leuningdrager', ['Leuningdrager', 'Handrail bracket'], ['Drager voor een leuning aan de wand, met rozet, gebogen arm en een zadel onder de leuning.', 'Bracket for a handrail on the wall, with a rosette, a bent arm and a saddle under the handrail.'],
    [size('dw', 'd_w', 'Hart leuning tot de wand', 'Centre of the rail to the wall'), size('dr', 'd_r', 'Diameter rozet', 'Diameter of the rosette'), size('da', 'd_a', 'Dikte arm', 'Thickness of the arm'), size('hz', 'h_z', 'Hoogte zadel boven de rozet', 'Height of the saddle above the rosette'), flag('vz', 'Vlak zadel', 'Flat saddle'), flag('zw', 'Zwart', 'Black')],
    ['chrome', 'coated'].map((paint) => shown(`${paint}-groep`, paint === 'coated' ? 'zw' : 'if(zw, 0, 1) > 0', node(`rozet-${paint}`, 'turn', { section: [[-6, 0], [0, 0], [0, 'dr / 2'], [-3, 'dr / 2'], [-6, 'dr / 2 - 4']], dx: 0, dy: 0, dz: 0 }, { material: paint, axis: 'y' }), bar(`arm-${paint}`, [[-6, 0], ['-dw', 0], ['-dw', 'hz']], 'da', paint, { r: 'min(20, hz / 2)', out: true }),
      shown(`vlak-${paint}-groep`, 'vz', box(`zadel-vlak-${paint}`, [-32, 32], ['-dw - 12', '-dw + 12'], ['hz', 'hz + 4'], paint)), shown(`hol-${paint}-groep`, 'if(vz, 0, 1) > 0', sideways(`zadel-hol-${paint}`, [[...range(9).map((k) => { const a = ((210 + 15 * k) * Math.PI) / 180; return [`-dw + ${(21.2 * Math.cos(a)).toFixed(2)}`, `hz + 24.2 + ${(21.2 * Math.sin(a)).toFixed(2)}`]; }), ...range(9).map((k) => { const a = ((330 - 15 * k) * Math.PI) / 180; return [`-dw + ${(24.2 * Math.cos(a)).toFixed(2)}`, `hz + 24.2 + ${(24.2 * Math.sin(a)).toFixed(2)}`]; })]], -32, 64, paint)),
      rods(`rozetschroef-${paint}`, [90, 210, 330].map((a) => { const [x, z] = [`dr * 0.34 * ${Math.cos((a * Math.PI) / 180).toFixed(4)}`, `dr * 0.34 * ${Math.sin((a * Math.PI) / 180).toFixed(4)}`]; return [[x, -6, z], [x, -8.5, z]]; }), 9, 'zinc', 12), rods(`zadelschroef-${paint}`, [-22, 22].map((x) => [[x, '-dw', 'if(vz, hz - 3, hz - 3)'], [x, '-dw', 'hz']]), 8, 'zinc', 10))),
    [[60, 60, 12, 55], [70, 64, 12, 60], [75, 70, 14, 60], [85, 75, 14, 70], [100, 80, 16, 70]].flatMap(([dw, dr, da, hz]) => [[true, 'vlak', 'flat'], [false, 'hol', 'curved']].flatMap(([vz, nl, en]) => [[false, 'rvs', 'stainless'], [true, 'zwart', 'black']].map(([zw, c, ce]) => type(`Leuningdrager ${dw}, ${nl} zadel, ${c}`, `Handrail bracket ${dw}, ${en} saddle, ${ce}`, { dw, dr, da, hz, vz, zw }, [`${dw} uit de wand`, 'leuningsteun', 'trapleuninghouder', 'leuninghouder'], `${dw}-${nl}-${c}`)))), { ...still, preview: '75-hol-rvs' }),
  own(GUARD('34.12', 'staal-thermisch-verzinkt'), 'leuning-industrie', ['Industriële leuning met knieregel en schopplaat', 'Industrial railing with knee rail and toe board'], ['Hekwerk voor bordessen, galerijen en daken van buis, met een of twee knieregels, een schopplaat en gesloten einden.', 'Railing of tube for platforms, galleries and roofs, with one or two knee rails, a toe board and closed ends.'],
    [RUN(3000, 9000), TALL(1100), wide('hm', 'h_m', 'Grootste stijlafstand', 'Greatest distance between the posts', 1500, 800, 1500), size('dl', 'd_l', 'Diameter buis', 'Diameter of the tube'), size('dk', 'd_k', 'Diameter knieregel', 'Diameter of the knee rail'), size('nk', 'n_k', 'Aantal knieregels', 'Number of knee rails'), SIDEWAYS, yes('sc', 's_c', 'Schopplaat', 'Toe board'), wide('hs', 'h_s', 'Hoogte schopplaat', 'Height of the toe board', 150, 100, 200), flag('ge', 'Geel gecoat', 'Yellow coated'), COUNTED],
    ['zinc', 'yellow'].map((paint) => shown(`${paint}-groep`, paint === 'yellow' ? 'ge' : 'if(ge, 0, 1) > 0', stands(`stijl-${paint}`, 'h - dl / 2', paint, { round: true }), rods(`leuning-${paint}`, [[['-L / 2 - 100', 0, 'h - dl / 2'], ['L / 2 + 100', 0, 'h - dl / 2']]], 'dl', paint, 14),
      range(2).map((i) => bar(`eindboog-${paint}-${i + 1}`, [[`${i ? 1 : -1} * (L / 2 + 100)`, 'h - dl / 2'], [`${i ? 1 : -1} * (L / 2 + 200)`, 'h - dl / 2'], [`${i ? 1 : -1} * (L / 2 + 200)`, 'kz'], [`${i ? 1 : -1} * (L / 2 + 100)`, 'kz']], 'dl', paint, { r: 90 })), rods(`knieregel-${paint}`, [[['-L / 2 - 100', 0, 'kz'], ['L / 2 + 100', 0, 'kz']]], 'dl', paint, 14), shown(`tweede-${paint}-groep`, 'nk > 1', rods(`knieregel-twee-${paint}`, [[['-L / 2', 0, 'h * 0.36'], ['L / 2', 0, 'h * 0.36']]], 'dk', paint, 12)),
      shown(`schopplaat-${paint}-groep`, 'sc', box(`schopplaat-${paint}`, ['-L / 2 - 30', 'L / 2 + 30'], ['-dl / 2 - 5', '-dl / 2'], [10, 'hs'], paint), atPosts(`schopbeugel-${paint}`, box(`schopbeugel-${paint}`, [-25, 25], ['-dl / 2 - 9', '-dl / 2 - 5'], ['hs / 2 - 15', 'hs / 2 + 15'], paint))))),
    [[42.4, 33.7], [48.3, 33.7], [48.3, 42.4]].flatMap(([dl, dk]) => [1, 2].flatMap((nk) => [false, true].flatMap((ge) => MOUNTS.map(([zi, nl, en, m]) => type(`Industrieleuning Ø${dl}, ${nk} knieregel${nk > 1 ? 's' : ''}, ${ge ? 'geel' : 'verzinkt'}, ${nl}`.replace('.', ','), `Industrial railing Ø${dl}, ${nk} knee rail${nk > 1 ? 's' : ''}, ${ge ? 'yellow' : 'galvanised'}, ${en}`, { dl, dk, nk, ge, zi }, [`Ø${dl}`, 'hekwerk', 'bordesleuning', 'dakrandbeveiliging', 'plint'], `${String(dl).replace('.', '-')}-${dk === 42.4 ? 'zwaar-' : ''}${nk}-${ge ? 'geel' : 'verzinkt'}-${m}`))))),
    { ...still, v: { dp: 'dl', vak: '(L - dp) / (ns - 1)', kz: 'if(nk > 1, h * 0.68, h * 0.52)' }, formulas: [{ parameter: 'ns', expression: 'max(1, round((L - dl) / hm + 0.4999)) + 1' }], preview: '42-4-1-verzinkt-vloer', note: MAKER }),
  own(GUARD('34.12', 'staal-thermisch-verzinkt', 350, 'IfcDoor'), 'zelfsluitend-hekje', ['Zelfsluitend veiligheidshekje', 'Self-closing safety gate'], ['Hekje in een leuning bij een ladder of trap, dat door een veer dichtvalt en alleen naar het bordes toe opent.', 'Gate in a railing at a ladder or stair, that a spring closes and that only opens towards the platform.'],
    [size('b', 'b', 'Doorgang', 'Clear opening'), TALL(1100), flag('db', 'Met schopplaat', 'With toe board'), flag('li', 'Scharnier links', 'Hinge at the left'), flag('ge', 'Geel gecoat', 'Yellow coated'), slope('wo', 'φ', 'Openingshoek', 'Opening angle', 0, 0, 90)],
    ['zinc', 'yellow'].map((paint) => shown(`${paint}-groep`, paint === 'yellow' ? 'ge' : 'if(ge, 0, 1) > 0', rods(`stijl-${paint}`, [-1, 1].map((k) => [[`${k} * (b / 2 + 21)`, 0, 0], [`${k} * (b / 2 + 21)`, 0, 'h']]), 42.4, paint, 14),
      leg(`draai-${paint}`, { dx: 'zl * (b / 2 - 25)', dy: 0, swing: 'if(li, wo, 180 - wo)' },
        bar(`beugel-${paint}`, [[0, 'h - 17'], ['b - 45', 'h - 17'], ['b - 45', 'h * 0.52'], [0, 'h * 0.52']], 33.7, paint, { r: 90 }), rods(`scharnierbuis-${paint}`, [[[0, 0, 'h * 0.52 - 30'], [0, 0, 'h + 10']]], 38, paint, 14), rods(`tussenbuis-${paint}`, [[[0, 0, 'h * 0.76'], ['b - 45', 0, 'h * 0.76']]], 26.9, paint, 12), rods(`veer-${paint}`, range(9).map((i) => [[0, 0, `h * 0.76 + 30 + ${i * 10}`], [0, 0, `h * 0.76 + 36 + ${i * 10}`]]), 48, 'steel', 12),
        shown(`schopplaat-${paint}-groep`, 'db', box(`schopplaat-${paint}`, [20, 'b - 60'], [-3, 3], [20, 160], paint), box(`schopstrip-${paint}`, ['b / 2 - 20', 'b / 2 + 20'], [-3, 3], [160, 'h * 0.52'], paint))),
      range(2).map((i) => box(`scharnieroog-${paint}-${i + 1}`, ['zl * (b / 2 - 12) - 14', 'zl * (b / 2 - 12) + 14'], [-12, 12], i ? ['h - 60', 'h - 48'] : ['h * 0.52 + 30', 'h * 0.52 + 42'], paint)), box(`aanslag-${paint}`, ['-zl * (b / 2 - 5) - 8', '-zl * (b / 2 - 5) + 8'], [18, 24], ['h - 60', 'h - 5'], paint), box(`aanslagsteun-${paint}`, ['-zl * (b / 2 + 4) - 6', '-zl * (b / 2 + 4) + 6'], [0, 24], ['h - 40', 'h - 25'], paint))),
    [500, 600, 700, 800, 1000].flatMap((b) => [[false, false], [true, false], [true, true]].flatMap(([db, ge]) => [true, false].map((li) => type(`Veiligheidshekje ${b}${db ? ' met schopplaat' : ''}, ${ge ? 'geel' : 'verzinkt'}, scharnier ${li ? 'links' : 'rechts'}`, `Safety gate ${b}${db ? ' with toe board' : ''}, ${ge ? 'yellow' : 'galvanised'}, hinge at the ${li ? 'left' : 'right'}`, { b, db, ge, li }, [`${b} breed`, 'ladderhekje', 'klaphekje', 'zelfsluitende poort', 'bordeshekje'], `${b}-${db ? 'schopplaat-' : ''}${ge ? 'geel' : 'verzinkt'}-${li ? 'links' : 'rechts'}`)))),
    { ...still, v: { zl: 'if(li, -1, 1)' }, preview: '700-schopplaat-geel-links' }),
  // Stair balustrades: L is the level length; x = 0 and z = 0 lie on the line over the nosings.
  own(GUARD('34.11', 'staal'), 'trapbalustrade', ['Trapbalustrade van staal', 'Steel stair balustrade'], ['Balustrade die de helling van de trap volgt, met spijlen, regels of glas en een aansluitend recht stuk boven.', 'Balustrade that follows the pitch of the stair, with bars, rails or glass and a level piece that joins it at the head.'],
    [wide('L', 'L', 'Horizontale lengte van de trap', 'Level length of the stair', 3000, 800, 5000), slope('a', 'α', 'Hellingshoek', 'Pitch', 40, 25, 50), wide('lb', 'l_b', 'Recht stuk boven', 'Level piece at the head', 900, 300, 4000), RAIL, wide('h', 'h', 'Hoogte boven de vloer', 'Height above the floor', 1000, 900, 1200), wide('hm', 'h_m', 'Grootste stijlafstand', 'Greatest distance between the posts', 1200, 700, 1500), flag('sp', 'Spijlen', 'Bars'), flag('re', 'Regels', 'Rails'), flag('gl', 'Glas', 'Glass'), flag('rv', 'Roestvast staal', 'Stainless steel'), many('ns', 'n_s', 'Stijlen op de trap', 'Posts on the stair')],
    [leg('trap-plaats', { dz: 0 }, ['coated', 'chrome'].map((paint) => { const up = (x, z) => [x, 0, `(${x}) * q + ${z}`]; const j = 'xk'; return shown(`${paint}-groep`, paint === 'chrome' ? 'rv' : 'if(rv, 0, 1) > 0',
        pose(`stijl-lijn-${paint}`, { countX: 'ns', stepX: 'vak / cos(a)', lean: 'a', dx: 60, dz: '60 * q' }), pose(`stijl-stand-${paint}`, { lean: '-a' }, `stijl-lijn-${paint}`), on(`stijl-stand-${paint}`, rods(`stijl-${paint}`, [[[0, 0, '-0.5 * 200 * q - 20'], [0, 0, 'hl - 42']]], 42.4, paint, 14), box(`voetplaat-${paint}`, [-50, 50], [-50, 50], ['-0.5 * 200 * q - 28', '-0.5 * 200 * q - 20'], paint)),
        rods(`kopstijl-${paint}`, [[['L + lb - 21', 0, 'L * q'], ['L + lb - 21', 0, 'L * q + h - 21']]], 42.4, paint, 14), box(`kopvoet-${paint}`, ['L + lb - 71', 'L + lb + 29'], [-50, 50], ['L * q', 'L * q + 8'], paint),
        rods(`leuning-${paint}`, [[up('-60', 'hl - 21'), up(j, 'hl - 21')], [up(j, 'hl - 21'), ['L + lb + 40', 0, 'L * q + h - 21']]], 42.4, paint, 18), rods(`leuningknoop-${paint}`, [[['xk - 1', 0, 'L * q + h - 42'], ['xk + 1', 0, 'L * q + h']]], 40, paint, 12),
        shown(`regels-${paint}-groep`, 're', rods(`regel-${paint}`, range(5).flatMap((i) => { const f = ((i + 1) / 6).toFixed(3); return [[up('20', `${f} * (hl - 21)`), up(j, `${f} * (hl - 21)`)], [up(j, `${f} * (hl - 21)`), ['L + lb', 0, `xk * q + ${f} * (hl - 21)`]]]; }), 12, paint, 8)),
        shown(`spijlen-${paint}-groep`, 'sp', rods(`onderregel-${paint}`, [[up('20', '70'), up('L', '70')], [['L', 0, 'L * q + 70'], ['L + lb', 0, 'L * q + 70']]], 20, paint, 8), pose(`spijl-lijn-${paint}`, { countX: 'n1', stepX: '(L - 60) / n1 / cos(a)', lean: 'a', dx: '60 + (L - 60) / n1 / 2', dz: '(60 + (L - 60) / n1 / 2) * q' }), pose(`spijl-stand-${paint}`, { lean: '-a' }, `spijl-lijn-${paint}`), on(`spijl-stand-${paint}`, rods(`spijl-${paint}`, [[[0, 0, 70], [0, 0, 'hl - 30']]], 12, paint, 8)),
          set(`rechte-spijlen-${paint}`, { countX: 'n2', stepX: 'lb / (n2 + 1)', dx: 'L + lb / (n2 + 1)', dz: 'L * q' }, rods(`rechte-spijl-${paint}`, [[[0, 0, 70], [0, 0, 'h - 30']]], 12, paint, 8)))); }),
      shown('glas-groep', 'gl', pose('ruit-lijn', { countX: 'ns - 1', stepX: 'vak / cos(a)', lean: 'a', dx: 60, dz: '60 * q' }), pose('ruit-stand', { lean: '-a' }, 'ruit-lijn'), on('ruit-stand', facing('ruit', [[[35, '35 * q + 60'], ['vak - 35', '(vak - 35) * q + 60'], ['vak - 35', '(vak - 35) * q + hl - 90'], [35, '35 * q + hl - 90']]], -5, 10, 'glass'), range(4).map((i) => { const x = i % 2 ? 'vak - 21' : '21'; const z = i > 1 ? 'hl - 220' : '170'; return box(`glasklem-${i + 1}`, i % 2 ? ['vak - 65', 'vak - 19'] : [19, 65], [-13, 13], [`${x} * q + ${z}`, `${x} * q + ${z} + 45`], 'chrome'); })), box('bovenruit', ['60 + (ns - 1) * vak + 40', 'L + lb - 60'], [-5, 5], ['L * q + 60', 'L * q + h - 110'], 'glass')))],
    [['sp', 'spijlen', 'bars'], ['re', 'regels', 'rails'], ['gl', 'glas', 'glass']].flatMap(([k, nl, en]) => [[false, 'gecoat staal', 'coated steel', 'gecoat'], [true, 'roestvast staal', 'stainless steel', 'rvs']].flatMap(([rv, c, ce, id]) => [35, 40, 42].map((a) => type(`Trapbalustrade ${nl}, ${c}, ${a} graden`, `Stair balustrade, ${en}, ${ce}, ${a} degrees`, { sp: k === 'sp', re: k === 're', gl: k === 'gl', rv, a }, ['traphek', 'schuine balustrade', 'traphekwerk', nl], `${nl}-${id}-${a}`)))),
    { ...still, v: { q: 'tan(a)', vak: '(L - 60) / (ns - 1)', xk: 'L + (h - hl) / q', n1: 'max(1, round((L - 60) / 108 + 0.4999))', n2: 'max(1, round((lb - 98) / 110 + 0.4999))' }, formulas: [{ parameter: 'ns', expression: 'max(1, round((L - 60) / hm + 0.4999)) + 1' }], sources: RULES, preview: 'spijlen-gecoat-40', note: 'De hoogte op de trap is die recht boven de neuzen van de treden.' }),
);

GUARDS.push(own(GUARD('34.11', 'hout-eiken'), 'trapbalustrade-hout', ['Houten trapbalustrade', 'Timber stair balustrade'], ['Balustrade voor op een houten trapboom, met een begin- en eindpaal, een gevormde leuning en rechte of gedraaide spijlen die de helling volgen.', 'Balustrade for on a timber string, with a starting and an end newel, a moulded handrail and square or turned balusters that follow the pitch.'],
  [flag('ge', 'Gedraaide spijlen', 'Turned balusters'), HIGH(), MOST(), GOING(), WEL, RAIL, yes('bp', 'b_p', 'Beginpaal', 'Starting newel'), yes('ep', 'e_p', 'Eindpaal', 'End newel'), ...WORKED],
  [pitched('leuning', '-11', '(n - 1) * g + 30', 'o + (w - 11) * q + hl - 27', 0, 'oak'), shown('beginpaal-groep', 'bp', newel('beginpaal', '-11', 0, 0, 'o + (w - 11) * q + hl + 40', 'oak')), shown('eindpaal-groep', 'ep', newel('eindpaal', '(n - 1) * g + 30', 0, 'H - 330', 'H + hl + 120', 'oak')),
    rising('onderlijst-plaats', 1, { x: 34, z: 'o + (34 + w) * q + 45' }, leg('onderlijst-helling', { lean: 'a' }, sideways('onderlijst', [[[-24, -6], [24, -6], [24, 10], [18, 16], [-18, 16], [-24, 10]]], 0, '((n - 1) * g - 49) * p / g', 'oak'))),
    rising('spijlen', '2 * (n - 1) - 1', { x: '0.75 * g', z: 'o + (0.75 * g + w) * q', times: 0.5 }, shown('recht-groep', 'if(ge, 0, 1) > 0', box('rechte-spijl', [-16, 16], [-16, 16], [50, 'hl - 48'], 'oak')), shown('gedraaid-groep', 'ge', turnedBar('gedraaide-spijl', 50, 'hl - 50')))],
  [[false, 'rechte spijlen', 'square balusters', 'recht'], [true, 'gedraaide spijlen', 'turned balusters', 'gedraaid']].flatMap(([ge, nl, en, id]) => [2600, 2800, 3000].flatMap((H) => [210, 230].map((g) => type(`Houten trapbalustrade, ${nl}, hoogte ${H}, aantrede ${g}`, `Timber stair balustrade, ${en}, height ${H}, going ${g}`, { ge, H, g }, ['traphek hout', 'trapleuning met spijlen', 'traphekwerk'], `${id}-${H}-${g}`)))),
  { v: PITCH, formulas: climb(), sources: RULES, preview: 'gedraaid-2800-210', note: 'De hoogte op de trap is die recht boven de neuzen van de treden.' }));

export const FAMILIES = tidy([straightTimber, ...TIMBER_TURNS, halfTurn, ...LANDINGS, ...STEEL, ...LOOSE, ...OTHER, ...PARTS, ...GUARDS]);
// Each component is made with its own code; this gives it by component.
export const CODES = Object.fromEntries(FAMILIES.map((f) => [f.id, f.classification.find((c) => /^\d\d\.\d/.test(c.code))?.code ?? null]));
export const ENGLISH = {
  'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.': 'The sizes are an example of our own; the shape stands for no existing product.',
  'Eigen maten als voorbeeld': 'Own sizes as an example',
  'De hoogte van de leuning en de hoogte per trap zonder tussenbordes': 'The height of the handrail and the height for each flight without a landing',
  'Toets de op- en aantrede aan het Besluit bouwwerken leefomgeving.': 'Check the rise and the going against the Dutch building decree (Bbl).',
  'De treden zijn verdreven: op de klimlijn in het midden zijn ze even diep, bij de spil lopen ze geleidelijk smal toe.': 'The treads are balanced: on the walking line in the middle they are equally deep, at the newel they narrow gradually.',
  'De constructeur bepaalt de maten van de draagconstructie.': 'The structural engineer determines the sizes of the load-bearing structure.',
  'Zonder wapening getekend.': 'Drawn without reinforcement.',
  'De hoek is vrij in te stellen; de aantrede volgt eruit.': 'The angle can be set freely; the going follows from it.',
  'Loop een trap met deze helling achterwaarts af.': 'Go down a stair this steep backwards.',
  'De trapbomen zijn getekend in rechte stukken van een halve trede.': 'The strings are drawn in straight pieces of half a tread.',
  'De onderzijde volgt de treden.': 'The underside follows the treads.',
  'De wand moet de inklemming van elke trede kunnen dragen.': 'The wall must be able to bear the fixed end of every tread.',
  'Volg voor het opbouwen de aanwijzingen van de steigerbouwer.': 'Follow the instructions of the scaffolder when putting it up.',
  'Zet de wielen op de rem voordat iemand de trap op gaat.': 'Put the castors on the brake before anyone climbs the stair.',
  'Getekend in uitgetrokken stand.': 'Drawn pulled out.',
  'Getekend in uitgeschoven stand.': 'Drawn extended.',
  'Toets de helling en de breedte aan het Besluit bouwwerken leefomgeving.': 'Check the slope and the width against the Dutch building decree (Bbl).',
  'De aansluitende bestrating en de weg zijn niet getekend.': 'The adjoining paving and the road are not drawn.',
  'Toets de hoogte en de openingen aan het Besluit bouwwerken leefomgeving.': 'Check the height and the openings against the Dutch building decree (Bbl).',
  'Kinderen kunnen op horizontale regels klimmen.': 'Children can climb on horizontal rails.',
  'Kinderen kunnen op horizontale kabels klimmen.': 'Children can climb on horizontal cables.',
  'Het gatenpatroon is vereenvoudigd.': 'The pattern of holes is simplified.',
  'De hoogte is die recht boven de trede.': 'The height is that straight above the tread.',
  'De hoogte op de trap is die recht boven de neuzen van de treden.': 'The height on the stair is that straight above the nosings of the treads.',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-stairs.mjs')) writeFamilies(FAMILIES);
