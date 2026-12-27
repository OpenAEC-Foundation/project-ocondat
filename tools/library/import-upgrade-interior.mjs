// Draws the crudest sanitary ware, kitchen appliances and furniture again, with seams, handles, taps,
// feet and an inside that shows when a door is open. Names, types and parameters come from the
// component as it was, so that what is already placed keeps working; it only gains parts and types.
//   node tools/library/import-upgrade-interior.mjs        (after the importers that it takes from)
// Sanitary ware and cupboards stand with their back at y = 0 and look to -y; the floor is z = 0.
import { box, no, node, slope, tidy, upright, wide, yes } from './climate.mjs';
import { EQUIPMENT } from './import-equipment.mjs';
import { FAMILIES as FITTINGS } from './import-fittings.mjs';
import { FAMILIES as INTERIOR } from './import-interior.mjs';
import { type, writeFamilies } from './import-library-parts.mjs';
import { FAMILIES as SITE } from './import-loose-site.mjs';
import { FAMILIES as FURNITURE } from './import-more-interior.mjs';
import { FAMILIES as WASHROOM } from './import-more-services.mjs';
import { SANITARY } from './import-sanitary.mjs';
import { SERVICES } from './import-services.mjs';
import { rods } from './machines.mjs';
import { both, dressed, range, set } from './paints.mjs';
import { bar, facing, knob, loft, post, ring, rounded, sideways } from './shapes.mjs';

const BEFORE = new Map([...SANITARY, ...SERVICES, ...EQUIPMENT, ...FITTINGS, ...INTERIOR, ...SITE, ...FURNITURE, ...WASHROOM].map((f) => [f.id, f]));
/** The component as it was, with other parts; what is added comes after what there was. */
const renewed = (id, parts, { parameters = [], formulas = [], types = [], colours = {}, note, lod = 350 } = {}) => {
  const old = BEFORE.get(id);
  const { nodes, colours: own } = dressed(parts);
  return { ...old, lod, nodes, colours: { ...own, ...colours }, parameters: [...old.parameters, ...parameters], formulas: [...(old.formulas ?? []), ...formulas], types: [...old.types, ...types], note: note ?? old.note };
};
const SHAPE = 'Een algemene vorm; de vorm van een echt product wijkt af.';
const SERIES = `${SHAPE} De reeks maten is een gangbare keuze.`;
const MORE = 'De toegevoegde maten zijn een eigen voorbeeld.';

// --- Shapes ------------------------------------------------------------------------------------
const when = (id, test, ...parts) => set(id, { countX: `if(${test}, 1, 0)` }, ...parts);
const ease = (steps) => range(steps + 1).map((i) => (i * Math.PI) / 2 / steps).map((a) => [1 - Math.cos(a), 1 - Math.sin(a)]);
const unless = (id, test, ...parts) => set(id, { countX: `if(${test}, 0, 1)` }, ...parts);
const mm = (v) => Number(v.toFixed(2));
/** A block of which the corners are those of a superellipse and the edges are rounded with radius r. */
const pillow = (id, w, [back, front], [z0, z1], paint, { n = 14, nf = n, r = 8, x = 0, low = r, steps = 3 } = {}) => {
  const at = (z, o) => ring(z, `${back} - ${mm(o)}`, `${front} + ${mm(o)}`, `${w} - ${mm(2 * o)}`, n, nf, x);
  return loft(id, [...(low ? ease(steps).reverse().map(([o, u]) => at(`${z0} + ${mm(u * low)}`, o * low)) : [at(z0, 0)]), ...(r ? ease(steps).map(([o, u]) => at(`${z1} - ${mm(u * r)}`, o * r)) : [at(z1, 0)])], paint);
};
/** A panel that stands upright and looks to -y, w x h round (x, z), its back at y and t thick: its corners and front edges are rounded. */
const pad = (id, [x, y, z], [w, h], t, paint, { n = 24, r = 2, steps = 2 } = {}) => set(`${id}-stand`, { lean: 90, swing: 90, dx: x, dy: y, dz: z },
  loft(id, [ring(0, `(${w}) / 2`, `-(${w}) / 2`, h, n), ...ease(steps).map(([o, u]) => ring(`${t} - ${mm(u * r)}`, `(${w}) / 2 - ${mm(o * r)}`, `${mm(o * r)} - (${w}) / 2`, `${h} - ${mm(2 * o * r)}`, n))], paint));
/** Parts that turn round an upright hinge at (x, y); a positive angle goes against the clock seen from above. */
const hinged = (id, [x, y], angle, ...parts) => set(id, { dx: x, dy: y, swing: angle }, ...parts);
/** Parts that fall forward round a hinge along x at (y, z), as the door of an oven. */
const falling = (id, [y, z], angle, ...parts) => set(id, { dy: y, dz: z, swing: -90 }, ...set(`${id}-kantel`, { lean: `-(${angle})` }, ...set(`${id}-terug`, { swing: 90 }, ...parts)));
/** A bow handle, upright or lying, l long round (x, z) and d thick, that stands `out` before the face at y. */
const grip = (id, [x, y, z], l, paint, { d = 12, out = 34, lying = false, r = 12 } = {}) => {
  const bow = (h) => bar(id, [[2, `-(${h}) / 2`], [`-${out}`, `-(${h}) / 2`], [`-${out}`, `(${h}) / 2`], [2, `(${h}) / 2`]], d, paint, { out: true, r });
  return set(`${id}-stand`, { dx: x, dy: y, dz: z, ...(lying ? { lean: 90 } : {}) }, bow(l));
};
/** A round thing that stands out of a face at y towards the viewer; corners as the distance to that face and the radius. */
const stud = (id, [x, y, z], corners, paint) => set(`${id}-stand`, { dx: x, dy: y, dz: z }, knob(id, corners.map(([out, r]) => [`-(${out})`, r]).reverse(), paint));
const button = (id, at, r, t, paint, e = 1) => stud(id, at, [[-1, 0], [-1, r], [`${t} - ${e}`, r], [t, `${r} - ${e}`], [t, 0]], paint);
const hexagon = (sw, [x, y] = [0, 0]) => range(6).map((i) => ((2 * i + 1) * Math.PI) / 6).map((a) => [`${x} + ${(Math.cos(a) / Math.sqrt(3)).toFixed(5)} * (${sw})`, `${y} + ${(Math.sin(a) / Math.sqrt(3)).toFixed(5)} * (${sw})`]);
/** A round foot under a cupboard: a plate, a neck and a nut. */
const foot = (id, [x, y], z, paint, r = 22) => post(id, [[0, 0], [0, r - 2], [3, r], [8, r], [10, 9], [z, 9], [z, 0]], paint, { dx: x, dy: y });
const feet = (id, b, [back, front], z, paint, r) => both((s, i) => [back, front].map((y, k) => foot(`${id}-${2 * i + k + 1}`, [`${s} * (${b})`, y], z, paint, r)));

/** The constant and the factor of each parameter of an expression that is linear in them. */
const linear = (e) => {
  const names = [...new Set(String(e).match(/[a-zA-Z_]\w*/g) ?? [])];
  const at = new Function(...names, `return ${e}`);
  const zero = at(...names.map(() => 0));
  return { 1: zero, ...Object.fromEntries(names.map((n, i) => [n, at(...names.map((_, j) => Number(i === j))) - zero])) };
};
const written = (terms) => Object.entries(terms).map(([n, k]) => (n === '1' ? [mm(k), String(mm(k))] : [Math.round(k * 1e4), `${Math.round(k * 1e4) / 1e4} * ${n}`])).filter(([k]) => k).map(([, t]) => t).join(' + ').replaceAll('+ -', '- ') || '0';
/** A ring where the surface has an edge instead of a flowing line. */
const edge = (...a) => Object.assign(ring(...a), { edge: true });
/** Key rings with rings on a flowing line between them: ceramic is round where it can be. */
const flowing = (keys, steps = 3) => {
  const rows = keys.map((k) => k.flat().map(linear));
  const names = [...new Set(rows.flat().flatMap(Object.keys))];
  const at = (i, c, n) => rows[i][c][n] ?? 0;
  const slopeAt = (i, c, n, side) => {
    const before = i > 0 ? at(i, c, n) - at(i - 1, c, n) : null;
    const after = i < keys.length - 1 ? at(i + 1, c, n) - at(i, c, n) : null;
    if (keys[i].edge || before === null || after === null) return side > 0 ? after ?? 0 : before ?? 0;
    return before * after <= 0 ? 0 : Math.sign(before) * Math.min(Math.abs(before + after) / 2, 2.5 * Math.min(Math.abs(before), Math.abs(after)));
  };
  return keys.flatMap((k, i) => (i === keys.length - 1 ? [k] : range(steps).map((s) => {
    if (!s) return k;
    const t = s / steps;
    const cells = range(8).map((c) => written(Object.fromEntries(names.map((n) => [n, (2 * t ** 3 - 3 * t ** 2 + 1) * at(i, c, n) + (t ** 3 - 2 * t ** 2 + t) * slopeAt(i, c, n, 1) + (3 * t ** 2 - 2 * t ** 3) * at(i + 1, c, n) + (t ** 3 - t ** 2) * slopeAt(i + 1, c, n, -1)]))));
    return [0, 2, 4, 6].map((c) => [cells[c], cells[c + 1]]);
  })));
};
const smooth = (id, keys, paint, steps) => loft(id, flowing(keys, steps), paint);

/** A waste with a loose plug: a ring in the bottom at height z and a plug a little above it. */
const waste = (id, [x, y, z], r = 32) => [
  post(id, [[-3, 0], [-3, r - 8], [-3, r - 4], [1, r], [3, r - 3], [1, r - 8], [1, 0]], 'chrome', { dx: x, dy: y, dz: z }),
  post(`${id}-plug`, [[1, 0], [1, 5], [6, 5], [6, r - 9], [9, r - 10], [11, r - 18], [11.5, 0]], 'chrome', { dx: x, dy: y, dz: z }),
];
/** A single lever mixer on a top at height z: its body h high and its spout u long. */
const mixer = ([x, y, z], h, u) => set('kraan-plaats', { dx: x, dy: y, dz: z },
  post('huis', [[0, 0], [0, 25], [2, 26], [5, 25], [6, 22], [9, 20.5], [`${h} - 14`, 20], [`${h} - 13`, 19], [`${h} - 12`, 19], [`${h} - 11`, 20], [`${h} - 4`, 19.5], [`${h} + 1`, 17], [`${h} + 4`, 11], [`${h} + 5`, 0]], 'chrome'),
  bar('uitloop', [[-6, `${h} - 38`], [`-(${u})`, `${h} - 48`], [`-(${u})`, `${h} - 66`]], 20, 'chrome', { out: true, r: 14 }),
  post('straalbreker', [[0, 0], [0, 9], [2, 11.5], [12, 11.5], [13, 10.5], [13, 0]], 'chrome', { dy: `-(${u})`, dz: `${h} - 74` }), post('zeefje', [[0, 0], [0, 8], [2, 8], [2, 0]], 'dark', { dy: `-(${u})`, dz: `${h} - 74.6` }),
  post('hendelvoet', [[0, 0], [0, 9], [8, 8], [8, 0]], 'chrome', { dz: `${h} + 3` }),
  loft('hendel', [ring([`${h} + 6`, `${h} + 21`], 11, -86, 11, 4, 5), ring([`${h} + 7.5`, `${h} + 22`], 13, -89, 15, 4, 5), ring([`${h} + 10.5`, `${h} + 24`], 13, -89, 15, 4, 5), ring([`${h} + 12`, `${h} + 25`], 11, -86, 11, 4, 5)], 'chrome'),
  stud('warm-koud', [0, -19.4, `${h} - 7`], [[0, 0], [0, 3], [0.9, 3], [0.9, 0]], 'red'),
  bar('trekstang', [[29, 0], [29, 26]], 4, 'chrome', { out: true }), post('trekknop', [[25, 0], [25, 4], [28, 6], [33, 6], [35, 4], [35, 0]], 'chrome', { dy: 29 }));

// --- Sanitary ware -----------------------------------------------------------------------------
const TILES = [
  renewed('urinoir', [
    smooth('urinoir', [edge('zr - 172', 0, '-0.36 * l', '0.38 * b', 6, 2.6), ring('zr - 164', 0, '-0.42 * l', '0.45 * b', 6, 2.6), ring(['zr - 70', 'zr - 96'], 0, '-0.76 * l', '0.78 * b', 6, 2.3), ring(['zr + 110', 'zr - 26'], 0, '-0.985 * l', 'b', 6, 2.2), ring(['zr + 488', 'zr - 12'], 0, '-l', '0.965 * b', 5, 2.2), ring(['zr + 506', 'zr - 3'], -4, '4 - l', '0.95 * b', 5, 2.2), edge(['zr + 512', 'zr'], -16, '13 - l', '0.89 * b', 5, 2.2),
      edge(['zr + 452', 'zr + 1'], -54, '30 - l', 'b - 72', 3, 2.1), ring(['zr + 436', 'zr - 5'], -64, '37 - l', 'b - 86', 3, 2.1), ring(['zr + 380', 'zr - 26'], -70, '48 - l', 'b - 100', 3, 2.1), ring(['zr + 60', 'zr - 58'], -58, '-0.74 * l', '0.56 * b', 3, 2), ring(['zr - 30', 'zr - 68'], '-0.22 * l', '-0.64 * l', '0.36 * b', 2.2, 2), edge('zr - 74', '-0.30 * l', '-0.57 * l', '0.25 * b', 2, 2)], 'china'),
    post('zeef', [[-2, 0], [-2, 31], [2, 31], [5, 27], [6, 0]], 'chrome', { dy: '-0.43 * l', dz: 'zr - 74' }), set('zeefgaten', { dy: '-0.43 * l', dz: 'zr - 68.6' }, ...range(8).map((i) => (i * Math.PI) / 4).map((a, i) => post(`zeefgat-${i + 1}`, [[0, 0], [0, 3.4], [0.9, 3.4], [0.9, 0]], 'black', { dx: mm(17 * Math.cos(a)), dy: mm(17 * Math.sin(a)) }))),
    stud('sproeier', [0, -66, 'zr + 372'], [[-8, 0], [-8, 21], [2, 21], [7, 15], [9, 0]], 'chrome'), pad('sproeikap', [0, -72, 'zr + 366'], [22, 12], 6, 'dark', { n: 4 }),
    both((s, i) => node(`afdekdop-${i + 1}`, 'turn', { section: [['-4', 0], ['-4', 10], ['4', 9], ['5', 0]], dx: `${s} * 0.385 * b`, dy: '-0.16 * l', dz: 'zr - 78' }, { material: 'chrome' })),
    when('spoeler', 'ds', bar('spoelbuis', [[-55, 'zr + 660'], [-55, 'zr + 512']], 18, 'chrome', { out: true }), stud('spoelrozet', [0, 0, 'zr + 690'], [[0, 0], [0, 32], [4, 31], [9, 14], [40, 14], [40, 0]], 'chrome'), post('drukspoeler', [['zr + 650', 0], ['zr + 650', 14], ['zr + 658', 21], ['zr + 722', 21], ['zr + 730', 17], ['zr + 730', 0]], 'chrome', { dy: -55 }), stud('spoelknop', [0, -74, 'zr + 690'], [[0, 0], [0, 17], [14, 17], [18, 14], [19, 0]], 'chrome'), post('spoelwartel', [['zr + 504', 0], ['zr + 504', 20], ['zr + 512', 22], ['zr + 528', 22], ['zr + 532', 15], ['zr + 532', 0]], 'chrome', { dy: -55 })),
  ], { parameters: [no('ds', 'ds', 'Drukspoeler in het zicht', 'Exposed flush valve')], types: [[330, 330], [360, 380], [390, 390]].map(([b, l]) => type(`Urinoir ${b} x ${l}`, `Urinal ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'plasbak'])), note: `${SHAPE} De maten zijn een gangbare keuze.` }),

  renewed('wastafelkraan', mixer([0, 0, 0], 'h', 'u'), { types: [100, 150, 240].map((h) => type(`Wastafelkraan ${h}`, `Basin mixer ${h}`, { h }, [`H${h}`, 'mengkraan', 'wastafelmengkraan'], `h${h}`)) }),

  renewed('douchebak', [
    loft('bak', [ring(0, 'l - 3', 3, 'b - 6', 60), ring('0.1 * h', 'l', 0, 'b', 60), ring('0.8 * h', 'l', 0, 'b', 60), ring('0.94 * h', 'l - 1.5', 1.5, 'b - 3', 60), ring('h', 'l - 5', 5, 'b - 10', 60), ring('h', 'l - r + 5', 'r - 5', 'b - 2 * r + 10', 30), ring('0.94 * h', 'l - r + 1', 'r - 1', 'b - 2 * r + 2', 28), ring('0.7 * h', 'l - r - 5', 'r + 5', 'b - 2 * r - 10', 24), ring('0.63 * h', 'l - r - 14', 'r + 14', 'b - 2 * r - 28', 20), ring('0.5 * h', 'l / 2 + 60', 'l / 2 - 60', 120, 2), ring('0.36 * h', 'l / 2 + 56', 'l / 2 - 56', 112, 2)], 'china'),
    post('plug', [['0.3 * h', 0], ['0.3 * h', 55], ['0.44 * h', 55], ['0.5 * h', 53], ['0.55 * h', 44], ['0.56 * h', 0]], 'chrome', { dy: 'l / 2' }), post('plugrand', [['0.44 * h', 53], ['0.44 * h', 58], ['0.53 * h', 57], ['0.53 * h', 53]], 'steel', { dy: 'l / 2' }),
    set('antislip', { countX: 'if(as, 7, 0)', stepX: '(b - 2 * r - 120) / 6', countY: 2, stepY: '(l - 2 * r - 100) * 0.62', dx: '-(b - 2 * r - 120) / 2', dy: 'r + 50' }, pillow('antislipstrip', 9, ['(l - 2 * r - 100) * 0.38', 0], ['0.5 * h', '0.655 * h'], 'pale', { n: 3, r: 0, low: 0 })),
  ], { parameters: [no('as', 'as', 'Antislipstroken', 'Anti-slip strips')], note: 'De maten zijn gangbare maten en geen productreeks.',
    types: [[700, 900], [750, 900], [800, 1000], [800, 1200], [900, 1000], [900, 1400], [900, 1600], [900, 1800], [1000, 1200], [1200, 1200]].map(([b, l]) => type(`Douchebak ${b} x ${l}`, `Shower tray ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'douchevloer'])) }),

  renewed('bad', [
    smooth('bad', [edge(86, -150, '150 - l', 'b - 490', 3.2), ring('0.45 * zh', -96, '96 - l', 'b - 292', 3.4), edge('zh - 34', -48, '48 - l', 'b - 100', 3.6), edge('zh - 34', -3, '3 - l', 'b - 6', 50), edge('zh - 30', 0, '-l', 'b', 50), edge('zh - 6', 0, '-l', 'b', 50), edge('zh - 1.7', -1.7, '1.7 - l', 'b - 3.4', 50), edge('zh', -6, '6 - l', 'b - 12', 50),
      edge('zh', -56, '56 - l', 'b - 116', 3.6), ring('zh - 3', -62, '62 - l', 'b - 128', 3.6), ring('zh - 26', -70, '70 - l', 'b - 146', 3.5), ring('0.45 * zh', -112, '112 - l', 'b - 320', 3.4), ring(136, -146, '146 - l', 'b - 450', 3.3), edge(112, -190, '190 - l', 'b - 560', 3)], 'china'),
    waste('afvoerplug', [0, '-l / 2', 112]), stud('overloop', [0, -84, 'zh - 88'], [[-20, 0], [-20, 34], [4, 34], [9, 30], [10, 0]], 'chrome'), stud('overloopgreep', [0, -94, 'zh - 88'], [[-1, 0], [-1, 13], [7, 12], [8, 0]], 'chrome'),
    both((s, i) => set(`pootstel-${i + 1}`, { dx: `${s} * 0.23 * b` }, box(`pootbalk-${i + 1}`, [-18, 18], ['70 - l', -70], [68, 86], 'zinc'), [-90, '90 - l'].map((y, k) => post(`stelpoot-${2 * i + k + 1}`, [[0, 0], [0, 24], [6, 24], [10, 8], [100, 8], [100, 0]], 'zinc', { dy: y })))),
    when('ombouw', 'om', pad('paneel', [0, '30 - l', '(zh - 34 + 72) / 2'], ['b - 24', 'zh - 34 - 74'], 16, 'white', { n: 70, r: 2 }), both((s, i) => box(`zijpaneel-${i + 1}`, [`${s} * (b / 2 - 20) - 8`, `${s} * (b / 2 - 20) + 8`], ['32 - l', -4], [72, 'zh - 35'], 'white')), box('plint', ['40 - b / 2', 'b / 2 - 40'], ['62 - l', '74 - l'], [0, 72], 'pale'), both((s, i) => box(`zijplint-${i + 1}`, [`${s} * (b / 2 - 56) - 6`, `${s} * (b / 2 - 56) + 6`], ['74 - l', -4], [0, 72], 'pale'))),
    when('handgrepen', 'hg', both((s, i) => bar(`handgreep-${i + 1}`, [[-110, 'zh - 2'], [-110, 'zh + 34'], [110, 'zh + 34'], [110, 'zh - 2']], 20, 'chrome', { r: 22, dy: `${s} * (l / 2 - 29) - l / 2` }))),
  ], { parameters: [yes('om', 'om', 'Ombouw met panelen', 'Panels round the bath'), no('hg', 'hg', 'Handgrepen', 'Grab handles')], note: SERIES,
    types: [[1500, 700], [1600, 750], [1700, 700], [1700, 800], [1800, 900], [2000, 900]].map(([b, l]) => type(`Bad ${b} x ${l}`, `Bathtub ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'ligbad', 'badkuip', 'inbouwbad'])) }),

  renewed('bad-vrijstaand', [
    smooth('bad', [edge(0, '-0.17 * l', '-0.83 * l', '0.73 * b', 2.4), edge(16, '-0.17 * l', '-0.83 * l', '0.73 * b', 2.4), edge(16, '-0.135 * l', '-0.865 * l', '0.765 * b', 2.4), ring(24, '-0.13 * l', '-0.87 * l', '0.775 * b', 2.4), ring('0.35 * h', '-0.085 * l', '-0.915 * l', '0.85 * b', 2.4), ring('0.78 * h', '-0.02 * l', '-0.98 * l', '0.962 * b', 2.4), ring('h - 24', 0, '-l', 'b', 2.4), edge('h - 9', -1, '1 - l', 'b - 2', 2.4), edge('h - 3', -4, '4 - l', 'b - 8', 2.4), edge('h', -10, '10 - l', 'b - 20', 2.4),
      edge('h', -24, '24 - l', 'b - 48', 2.4), edge('h - 3', -30, '30 - l', 'b - 60', 2.4), ring('h - 14', -34, '34 - l', 'b - 68', 2.4), ring('0.62 * h', '-0.075 * l - 12', '12 - 0.925 * l', '0.88 * b - 30', 2.4), ring('0.36 * h + 20', '-0.125 * l - 22', '22 - 0.875 * l', '0.78 * b - 60', 2.4), ring('h - 392', '-0.2 * l - 30', '30 - 0.8 * l', '0.66 * b - 100', 2.3), edge('h - 400', '-0.27 * l - 30', '30 - 0.73 * l', '0.5 * b - 100', 2.2)], 'china'),
    waste('afvoerplug', [0, '-l / 2', 'h - 400']), pad('overloop', [0, -26, 'h - 72'], [92, 24], 13, 'chrome', { n: 5, r: 3 }), pad('overloopsleuf', [0, -38, 'h - 72'], [70, 7], 1.6, 'black', { n: 4, r: 0.5 }),
    when('kraanzuil', 'kr', set('zuil', { dx: 'b / 2 + 90', dy: '-l / 2' }, post('zuilvoet', [[0, 0], [0, 56], [5, 60], [9, 60], [13, 40], [16, 21], [16, 0]], 'chrome'), bar('uitloop', [[0, 10], [0, 'h + 440'], [-230, 'h + 440'], [-230, 'h + 392']], 34, 'chrome', { r: 46 }), post('straalbreker', [['h + 384', 0], ['h + 384', 14], ['h + 387', 19], ['h + 400', 19], ['h + 400', 0]], 'chrome', { dx: -230 }), node('mengblok', 'turn', { section: [[-62, 0], [-62, 21], [-58, 24], [66, 24], [70, 21], [70, 0]], dz: 'h + 130' }, { material: 'chrome' }), node('mengknop', 'turn', { section: [[74, 0], [74, 22], [104, 20], [108, 16], [108, 0]], dz: 'h + 130' }, { material: 'chrome' }), rods('menghendel', [[[92, 0, 'h + 130'], [100, 0, 'h + 202']]], 9, 'chrome', 12), post('douchehouder', [['h + 176', 0], ['h + 176', 13], ['h + 200', 15], ['h + 200', 0]], 'chrome', { dy: -40 }), rods('houderarm', [[[0, 0, 'h + 188'], [0, -40, 'h + 188']]], 12, 'chrome', 12), post('handdouche', [['h + 196', 0], ['h + 196', 10], ['h + 340', 13], ['h + 380', 14], ['h + 382', 0]], 'chrome', { dy: -40 }), bar('slang', [[-40, 'h + 180'], [-40, 'h - 330'], [-30, 'h - 380'], [-20, 'h - 330'], [-20, 'h + 112']], 12, 'steel', { out: true, r: 9 }))),
  ], { parameters: [no('kr', 'kr', 'Vrijstaande badkraan', 'Free-standing bath mixer')], note: `${SERIES} De maat 1525 x 760 is overgenomen.`,
    types: [[1500, 700, 560], [1600, 750, 580], [1700, 800, 600], [1800, 900, 600]].map(([b, l, h]) => type(`Vrijstaand bad ${b} x ${l} x ${h}`, `Freestanding bathtub ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'ligbad', 'badkuip'], `${b}x${l}x${h}`)) }),

  renewed('bidet', [
    smooth('bidet', [edge(0, 0, '-0.76 * l', '0.62 * b', 10, 2.5), edge(9, 0, '-0.775 * l', '0.64 * b', 10, 2.5), ring('0.3 * h', 0, '-0.80 * l', '0.62 * b', 10, 2.4), ring('0.62 * h', 0, '-0.92 * l', '0.78 * b', 10, 2.3), ring('0.86 * h', 0, '-0.99 * l', '0.975 * b', 10, 2.2), ring('h - 14', 0, '-l', 'b', 10, 2.2), edge('h - 5', -2, '2 - l', 'b - 4', 10, 2.2), edge('h', -8, '8 - l', 'b - 16', 10, 2.2),
      edge('h', '-0.27 * l', '32 - l', 'b - 66', 3, 2.2), ring('h - 6', '-0.275 * l', '38 - l', 'b - 78', 3, 2.2), ring('h - 34', '-0.29 * l', '48 - l', 'b - 98', 3, 2.2), ring('0.72 * h', '-0.35 * l', '0.17 * l - l', '0.56 * b', 2.6, 2.2), ring('0.63 * h', '-0.42 * l', '0.27 * l - l', '0.40 * b', 2.3, 2.2), edge('0.615 * h', '-0.5 * l', '0.34 * l - l', '0.24 * b', 2, 2)], 'china'),
    waste('afvoerplug', [0, '-0.58 * l', '0.615 * h'], 29), set('kraan', { dy: '-0.13 * l', dz: 'h - 0.5' }, mixer([0, 0, 0], 88, 105)), stud('overloop', [0, '-0.285 * l', 'h - 44'], [[-6, 0], [-6, 13], [4, 13], [6, 11], [6, 0]], 'chrome'), stud('overloopgat', [0, '-0.285 * l - 5', 'h - 44'], [[0, 0], [0, 7], [1.6, 7], [1.6, 0]], 'black'),
    both((s, i) => node(`afdekdop-${i + 1}`, 'turn', { section: s > 0 ? [[-6, 0], [-6, 11], [4, 11], [7, 8], [8, 0]] : [[-8, 0], [-7, 8], [-4, 11], [6, 11], [6, 0]], dx: `${s} * 0.31 * b`, dy: '-0.3 * l', dz: 34 }, { material: 'chrome' })),
  ], { types: [[355, 560, 400], [370, 530, 400], [380, 570, 410]].map(([b, l, h]) => type(`Bidet ${b} x ${l} x ${h}`, `Bidet ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'sanitair'], `${b}x${l}x${h}`)) }),

  renewed('bekersifon', [
    post('beker', [[0, 0], [0, 19], [3, 26], [6, 30], [10, 31.5], [24, 32], [25, 34.5], [27, 35], [34, 35], [36, 34.5], [37, 32], [107, 32], [114, 31], [119, 28], [124, 'd / 2 + 6'], [128, 'd / 2 + 6'], [128, 0]], 'chrome', { dy: '-u' }), post('wartel', [[126, 'd / 2 - 1'], [126, 'd / 2 + 7'], [128, 'd / 2 + 9'], [131, 'd / 2 + 9'], [132, 'd / 2 + 8'], [141, 'd / 2 + 8'], [142, 'd / 2 + 9'], [145, 'd / 2 + 9'], [147, 'd / 2 + 6'], [147, 'd / 2 - 1']], 'chrome', { dy: '-u' }),
    post('standbuis', [[120, 0], [120, 'd / 2'], [188, 'd / 2'], [188, 0]], 'chrome', { dy: '-u' }), post('wastafelwartel', [[182, 'd / 2 - 1'], [182, 'd / 2 + 4'], [184, 'd / 2 + 7'], [197, 'd / 2 + 7'], [200, 'd / 2 + 5'], [200, 'd / 2 - 1']], 'chrome', { dy: '-u' }),
    knob('uitloopwartel', [['24 - u', 0], ['24 - u', 'd / 2 + 7'], ['36 - u', 'd / 2 + 7'], ['37 - u', 'd / 2 + 9'], ['40 - u', 'd / 2 + 9'], ['41 - u', 'd / 2 + 8'], ['50 - u', 'd / 2 + 8'], ['51 - u', 'd / 2 + 9'], ['54 - u', 'd / 2 + 9'], ['56 - u', 'd / 2 + 5'], ['56 - u', 0]], 'chrome', { dz: 90 }), bar('afvoer', [['30 - u', 90], [0, 90]], 'd', 'chrome', { out: true, di: 'd - 3' }),
    knob('rozet', [[-14, 'd / 2 + 1'], [-14, 'd / 2 + 4'], [-11, 'd / 2 + 6'], [-8, 'd / 2 + 11'], [-5, 'd / 2 + 17'], [-2, 'd / 2 + 20'], [0, 'd / 2 + 20'], [0, 'd / 2 + 1']], 'chrome', { dz: 90 }),
  ], { note: `${SHAPE} De kleuren zijn een voorbeeld.`, types: [32, 40].flatMap((d) => [['mat zwart', 'matt black', 'zwart', [0.05, 0.05, 0.055, 0.35]], ['wit', 'white', 'wit', [0.94, 0.94, 0.93, 0.45]], ['messing', 'brass', 'messing', [0.78, 0.6, 0.27, 0.3]]].map(([nl, en, id, c]) => ({ ...type(`Bekersifon Ø${d}, ${nl}`, `Bottle trap Ø${d}, ${en}`, { d }, [`Ø${d}`, 'sifon'], `d${d}-${id}`), colours: Object.fromEntries(['beker', 'wartel', 'standbuis', 'wastafelwartel', 'uitloopwartel', 'afvoer', 'rozet'].map((p) => [p, c])) }))) }),

  renewed('hoekstopkraan', [
    knob('rozet', [[-9, 0], [-9, 10], [-8, 15], [-6, 20], [-3, 23.5], [0, 24], [0, 0]], 'chrome'), knob('kraan', [[-46, 0], [-46, 8], [-44, 9.5], [-39, 9.5], [-37, 12], [-34, 12.5], [-19, 12.5], [-16, 11.5], [-14, 9], [-6, 9], [-6, 0]], 'chrome'),
    node('greep', 'turn', { section: [[-66, 0], [-66, 11], [-64.5, 13], [-62, 14], [-52, 14], [-49, 12.5], [-47.5, 10], [-47.5, 0]], sides: 10 }, { material: 'chrome', axis: 'y' }), stud('greepdop', [0, -65.5, 0], [[0, 0], [0, 6.5], [1, 6.5], [1.6, 5], [1.6, 0]], 'blue'),
    post('uitgang', [[8, 0], [8, 'd / 2 + 3'], [24, 'd / 2 + 3'], [24, 0]], 'chrome', { dy: -26.5 }), upright('knelmoer', [hexagon('d + 9', [0, -26.5])], 23, 11, 'chrome'), post('knelring', [[33, 0], [33, 'd / 2 + 3.5'], [35, 'd / 2 + 2'], [35, 0]], 'chrome', { dy: -26.5 }), post('buisje', [[20, 'd / 2 - 1'], [20, 'd / 2'], ['43 + lb', 'd / 2'], ['43 + lb', 'd / 2 - 1']], 'chrome', { dy: -26.5 }),
  ], { parameters: [wide('lb', 'l_b', 'Lengte buisje boven de kraan', 'Length of the pipe above the valve', 5, 0, 600)], note: SHAPE,
    types: [...[['3/8', '3-8', 10], ['1/2', '1-2', 12], ['1/2', '1-2', 15]].map(([n, id, d]) => type(`Hoekstopkraan ${n}" x ${d}`, `Angle valve ${n}" x ${d}`, { d }, [`${n} x ${d}`, 'stopkraan'], `${id}-${d}`)), { ...type('Hoekstopkraan 1/2" x 10, mat zwart', 'Angle valve 1/2" x 10, matt black', { d: 10 }, ['1/2 x 10', 'stopkraan', 'zwart'], '1-2-10-zwart'), colours: Object.fromEntries(['rozet', 'kraan', 'greep', 'uitgang', 'knelmoer', 'knelring', 'buisje'].map((p) => [p, [0.05, 0.05, 0.055, 0.35]])) }] }),

  renewed('close-in-boiler', [
    pillow('kap', 'b - 6', ['0', '3 - l'], [6, '0.3 * h'], 'pale', { n: 9, nf: 7, r: 0, low: 10 }), pillow('naad', 'b - 14', [-4, '9 - l'], ['0.3 * h - 4', '0.3 * h + 4'], 'dark', { n: 9, nf: 7, r: 0, low: 0 }), pillow('boiler', 'b', [0, '-l'], ['0.3 * h + 3', 'h'], 'white', { n: 9, nf: 7, r: 14, low: 0 }), box('ophangstrip', ['-0.36 * b', '0.36 * b'], [-7, 0], ['0.8 * h', '0.8 * h + 30'], 'zinc'),
    stud('schaal', [0, '3 - l', '0.17 * h'], [[-8, 0], [-8, 30], [1.6, 30], [2.4, 28], [2.4, 0]], 'grey'), stud('knop', [0, '1 - l', '0.17 * h'], [[0, 0], [0, 22], [6, 21], [15, 19], [17, 17], [17, 0]], 'white'), pad('wijzer', [0, '-15.5 - l', '0.17 * h + 9'], [4, 15], 2, 'red', { n: 6, r: 0.6 }), stud('lampje', ['0.3 * b', '3 - l', '0.17 * h'], [[-8, 0], [-8, 5], [2, 5], [4, 3], [4, 0]], 'orange'),
    [['red', 1], ['blue', -1]].map(([paint, s], i) => [post(`aansluiting-${i + 1}`, [['h - 4', 0], ['h - 4', 7.5], ['h + 40', 7.5], ['h + 40', 0]], 'brass', { dx: 75 * s, dy: '-0.5 * l' }), post(`ring-${i + 1}`, [['h - 1', 0], ['h - 1', 15], ['h + 2', 15], ['h + 3', 13], ['h + 3', 0]], paint, { dx: 75 * s, dy: '-0.5 * l' }), upright(`moer-${i + 1}`, [hexagon(24, [75 * s, '-0.5 * l'])], 'h + 3', 10, 'brass')]),
    when('veiligheid', 'ic', set('inlaat', { dx: -75, dy: '-0.5 * l', dz: 'h + 40' }, post('inlaatblok', [[-6, 0], [-6, 13], [0, 15], [44, 15], [50, 11], [82, 11], [82, 0]], 'brass'), stud('inlaatknop', [0, -12, 22], [[0, 0], [0, 7], [12, 7], [13, 17], [26, 16], [27, 0]], 'red'), node('overstort', 'turn', { section: [[-46, 0], [-46, 9], [-12, 9], [-12, 0]], dz: 22 }, { material: 'brass' }), post('trechter', [[-30, 5], [-30, 8], [-10, 8], [2, 17], [6, 17], [6, 15], [2, 14], [-10, 5]], 'dark', { dx: -40, dz: 14 }))),
  ], { parameters: [no('ic', 'ic', 'Inlaatcombinatie getekend', 'Safety inlet group drawn')], note: `De aansluitingen zijn een aanname. ${MORE}`, types: [[5, 256, 210, 390], [7, 270, 240, 400], [15, 330, 300, 460]].map(([v, b, l, h]) => type(`Keukenboiler ${v} liter`, `Water heater ${v} litre`, { b, l, h }, [`${v} liter`, 'boiler', 'close-in boiler'], `${v}l`)) }),

  renewed('drinkfontein', [
    smooth('bak', [edge('zh - h', 0, '-0.6 * l', '0.52 * b', 10, 3), edge('zh - h + 6', 0, '-0.64 * l', '0.58 * b', 10, 3), ring('zh - 0.55 * h', 0, '-0.86 * l', '0.82 * b', 10, 3), ring('zh - 56', 0, '-0.985 * l', '0.975 * b', 10, 3), edge('zh - 40', 0, '-l', 'b', 10, 3), edge('zh - 5', 0, '-l', 'b', 10, 3), edge('zh - 1.5', -1.5, '1.5 - l', 'b - 3', 10, 3), edge('zh', -5, '5 - l', 'b - 10', 10, 3),
      edge('zh', -64, '20 - l', 'b - 40', 8, 3), edge('zh - 5', -68, '24 - l', 'b - 48', 8, 3), ring('zh - 30', -74, '34 - l', 'b - 70', 7, 3), ring('zh - 62', '-0.34 * l', '0.24 * l - l', '0.5 * b', 3, 2.6), edge('zh - 68', '-0.42 * l', '0.32 * l - l', '0.3 * b', 2.2, 2)], 'staal-rvs'),
    post('afvoerplug', [['zh - 72', 0], ['zh - 72', 24], ['zh - 66', 24], ['zh - 64', 20], ['zh - 64', 0]], 'chrome', { dy: '-0.55 * l' }), set('zeefgaten', { dy: '-0.55 * l' }, ...range(6).map((i) => (i * Math.PI) / 3).map((a, i) => post(`zeefgat-${i + 1}`, [['zh - 64.5', 0], ['zh - 64.5', 3], ['zh - 63.4', 3], ['zh - 63.4', 0]], 'black', { dx: mm(12 * Math.cos(a)), dy: mm(12 * Math.sin(a)) }))),
    set('tapplaats', { dx: '-0.28 * b', dy: -32 }, post('tapvoet', [['zh - 2', 0], ['zh - 2', 19], ['zh + 2', 19], ['zh + 6', 15], ['zh + 8', 11], ['zh + 8', 0]], 'chrome'), bar('tuit', [[0, 'zh + 2'], [0, 'zh + 44'], [-34, 'zh + 56']], 15, 'chrome', { out: true, r: 14 }), loft('mondkap', [ring(['zh + 50', 'zh + 40'], -24, -54, 30, 2.4), ring(['zh + 62', 'zh + 58'], -18, -62, 38, 2.4), ring(['zh + 72', 'zh + 76'], -16, -58, 34, 2.4), ring(['zh + 74', 'zh + 78'], -20, -52, 24, 2.4)], 'chrome')),
    stud('drukrozet', [0, '1 - l', 'zh - 24'], [[-3, 0], [-3, 16], [2, 16], [4, 14], [4, 0]], 'chrome'), stud('drukknop', [0, '1 - l', 'zh - 24'], [[3, 0], [3, 11], [8, 11], [9.5, 9], [9.5, 0]], 'steel'),
  ], { types: [[350, 330, 200], [450, 380, 260]].map(([b, l, h]) => type(`Drinkfontein ${b} x ${l} x ${h}`, `Drinking fountain ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'drinkwaterpunt', 'watertappunt'], `${b}x${l}x${h}`)) }),

  renewed('schaamschot', [
    sideways('schot', [[['-6', 'zo'], ['-6', 'zo + h'], ...range(9).map((i) => (i * Math.PI) / 16).map((a) => [`60 - l - ${mm(60 * Math.sin(a))}`, `zo + h - 60 + ${mm(60 * Math.cos(a))}`]), ...range(9).map((i) => (i * Math.PI) / 16).map((a) => [`60 - l - ${mm(60 * Math.cos(a))}`, `zo + 60 - ${mm(60 * Math.sin(a))}`])]], '-t / 2', 't', 'teal'),
    [0.15, 0.85].map((k, i) => set(`beugelplaats-${i + 1}`, { dz: `zo + ${k} * h` }, pad(`beugel-${i + 1}`, [0, 0, 0], ['t + 64', 56], 5, 'chrome', { n: 10, r: 1 }), both((s, j) => [box(`wang-${2 * i + j + 1}`, s > 0 ? ['t / 2', 't / 2 + 5'] : ['-t / 2 - 5', '-t / 2'], [-46, -3], [-21, 21], 'chrome'), stud(`wandschroef-${2 * i + j + 1}`, [`${s} * (t / 2 + 19)`, -5, 0], [[-1, 0], [-1, 6.5], [1.5, 6.5], [4, 4], [4, 0]], 'steel'),
      node(`klemschroef-${2 * i + j + 1}`, 'turn', { section: s > 0 ? [[-1, 0], [-1, 8], [3, 8], [6, 5], [6, 0]] : [[-6, 0], [-6, 5], [-3, 8], [1, 8], [1, 0]], dx: `${s} * (t / 2 + 5)`, dy: -30 }, { material: 'steel' })]))),
  ], { note: 'De maten en de bevestiging zijn een gangbare keuze. De kleuren zijn een voorbeeld.', colours: { schot: [0.36, 0.62, 0.6, 0.6] },
    types: [['wit', 'white', [0.94, 0.94, 0.93, 0.4]], ['antraciet', 'anthracite', [0.17, 0.18, 0.2, 0.5]], ['matglas', 'frosted glass', [0.8, 0.9, 0.9, 0.1]]].flatMap(([nl, en, schot]) => [[400, 700], [400, 900]].map(([l, h]) => ({ ...type(`Schaamschot ${l} x ${h}, ${nl}`, `Urinal screen ${l} x ${h}, ${en}`, { l, h }, [`${l}x${h}`, 'urinoirschot', nl], `${l}x${h}-${nl}`), colours: { schot } }))) }),

  renewed('toiletrolhouder', [
    knob('rozet', [[-11, 0], [-11, 12], [-10, 16], [-7, 21], [-3, 23.6], [0, 24], [0, 0]], 'chrome', { dx: 'b / 2 - 20' }), bar('beugel', [[-6, 0], ['-d', 0], ['-d', -54]], 11, 'chrome', { out: true, r: 15, dx: 'b / 2 - 20' }), node('stang', 'turn', { section: [['-b / 2', 0], ['-b / 2', 7], ['3 - b / 2', 8.5], ['7 - b / 2', 8.5], ['9 - b / 2', 5.5], ['b / 2 - 26', 5.5], ['b / 2 - 25', 8], ['b / 2 - 14', 8], ['b / 2 - 13', 6], ['b / 2 - 13', 0]], dy: '-d', dz: -60 }, { material: 'chrome' }),
    node('kern', 'turn', { section: [['-0.4 * b', 20], ['-0.4 * b', 22], ['0.355 * b', 22], ['0.355 * b', 20]], dy: '-d', dz: -75 }, { material: 'sand' }), node('rol', 'turn', { section: [['-0.4 * b', 22], ['-0.4 * b', 51], ['1.5 - 0.4 * b', 52.5], ['0.355 * b - 1.5', 52.5], ['0.355 * b', 51], ['0.355 * b', 22]], dy: '-d', dz: -75 }, { material: 'white' }),
    box('vel', ['-0.4 * b', '0.355 * b'], ['-d - 52.7', '-d - 52'], [-165, -75], 'white'),
    when('klep', 'kl', sideways('klepplaat', [((arc) => [['-d + 14', 2], ...arc(59, 1), ...arc(56, 0).reverse(), ['-d + 14', -1]].reverse())((r) => range(11).map((i) => (i * Math.PI) / 20).map((a) => [`-d - ${mm(r * Math.sin(a))}`, mm(-57 + r * Math.cos(a))]))], '-0.43 * b', '0.8 * b', 'chrome')),
  ], { parameters: [yes('kl', 'kl', 'Klep over de rol', 'Flap over the roll')], note: 'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.' }),

  renewed('zeepdispenser', [
    pillow('wandplaat', 'b - 8', [0, -6], ['hz + 27', 'hz + h - 4'], 'grey', { n: 9, r: 0, low: 0 }), loft('houder', [ring('hz + 0.36 * h', -3, '3 - d', 'b - 4', 14, 4), ring('hz + 0.37 * h', -3, '-d', 'b', 14, 4), ring('hz + 0.8 * h', -3, '-d', 'b', 14, 4), ring('hz + h - 9', -3, '3 - d', 'b', 14, 4), ring('hz + h - 3', -3, '8 - d', 'b - 4', 14, 4), ring('hz + h', -6, '16 - d', 'b - 14', 14, 4)], 'white'),
    pillow('onderbak', 'b - 6', [-3, '0.26 * d - d'], ['hz + 25', 'hz + 0.37 * h'], 'white', { n: 12, nf: 6, r: 0, low: 5 }), loft('drukplaat', [ring('hz + 10', '-0.6 * d', '-d - 10', 'b - 12', 14, 4), ring('hz + 13', '-0.6 * d', '-d - 12', 'b - 8', 14, 4), ring('hz + 0.2 * h', '-0.66 * d', '-d - 8', 'b - 6', 14, 4), ring('hz + 0.355 * h', '-0.7 * d', '1 - d', 'b - 6', 14, 4)], 'grey'),
    post('tuitje', [['hz', 0], ['hz', 6], ['hz + 3', 8], ['hz + 12', 9], ['hz + 28', 14], ['hz + 28', 0]], 'dark', { dy: '-0.5 * d' }), pad('vensterrand', [0, '1 - d', 'hz + 0.64 * h'], [20, '0.42 * h'], 2.4, 'pale', { n: 4, r: 1 }), pad('venster', [0, '-d - 0.8', 'hz + 0.64 * h'], [12, '0.37 * h'], 1.6, 'glass', { n: 4, r: 0.6 }), pad('peil', [0, '-d - 1', 'hz + 0.55 * h'], [10, '0.18 * h'], 1.8, 'blue', { n: 6, r: 0.6 }),
    post('slot', [['hz + h - 2', 0], ['hz + h - 2', 7], ['hz + h + 0.8', 7], ['hz + h + 0.8', 0]], 'steel', { dy: '-0.4 * d' }), box('sleuf', [-1, 1], ['-0.4 * d - 4', '-0.4 * d + 4'], ['hz + h', 'hz + h + 1.2'], 'black'),
  ], { note: 'De maten zijn een eigen voorbeeld. De kleuren zijn een voorbeeld.', types: [['rvs', 'stainless steel', [0.72, 0.73, 0.75, 0.35]], ['mat zwart', 'matt black', [0.05, 0.05, 0.055, 0.45]]].flatMap(([nl, en, c]) => [[100, 100, 200, '0,5 l', '0.5 l'], [120, 115, 290, '1 l', '1 l']].map(([b, d, h, v, w]) => ({ ...type(`Zeepdispenser ${v}, ${nl}`, `Soap dispenser ${w}, ${en}`, { b, d, h }, [`${b}x${h}`, 'zeephouder', 'desinfectie', 'handzeep', nl], `h${h}-${nl.replace(' ', '-')}`), colours: { houder: c, onderbak: c, drukplaat: [0.4, 0.41, 0.43, 0.4] } }))) }),

  renewed('spiegel-wand', [
    pad('drager', [0, 0, 'zo + h / 2'], ['b - 60', 'h - 60'], 15, 'grey', { n: 60, r: 0.6 }), both((s, i) => box(`ophanging-${i + 1}`, [`${s} * 0.3 * b - 25`, `${s} * 0.3 * b + 25`], [-14, 0], ['zo + h - 60', 'zo + h - 26'], 'zinc')),
    set('spiegelplaats', { lean: 90, swing: 90, dy: -15, dz: 'zo + h / 2' }, loft('spiegel', [ring(0, 'b / 2', '-b / 2', 'h', 90), ring(2.6, 'b / 2', '-b / 2', 'h', 90), ring(5, 'b / 2 - 18', '18 - b / 2', 'h - 36', 90)], 'pane')),
    when('lijst', 'li', facing('lijstprofiel', [rounded('b', 'h', 3), rounded('b - 24', 'h - 24', 3).reverse()].map((l) => l.map(([x, z]) => [x, `zo + h / 2 + ${z}`])), -26, 24, 'black')),
    when('verlichting', 'vl', facing('lichtband', [rounded('b - 60', 'h - 60', 12), rounded('b - 90', 'h - 90', 8).reverse()].map((l) => l.map(([x, z]) => [x, `zo + h / 2 + ${z}`])), -20.6, 3, 'lit'), stud('schakelaar', [0, -20, 'zo + 70'], [[-1, 0], [-1, 7], [0.8, 7], [0.8, 0]], 'lit')),
  ], { colours: { spiegel: [0.8, 0.88, 0.92, 0.9] }, parameters: [no('li', 'li', 'Zwarte lijst', 'Black frame'), no('vl', 'vl', 'Verlichting in de spiegel', 'Lighting in the mirror')], types: [[400, 600], [500, 700], [600, 600], [600, 1200], [900, 700], [1400, 800], [1600, 800]].map(([b, h]) => type(`Spiegel ${b} x ${h}`, `Mirror ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'wandspiegel', 'badkamerspiegel'], `${b}x${h}`)) }),

  renewed('planchet', [
    pillow('plank', 'b', [-8, '-d'], [0, 8], 'glass', { n: 26, r: 2 }), both((s, i) => set(`houderplaats-${i + 1}`, { dx: `${s} * (b / 2 - 60)` }, knob(`houder-${i + 1}`, [[-10, 0], [-10, 13], [-8, 17], [-4, 19.5], [0, 20], [0, 0]], 'chrome', { dz: 3 }), pillow(`klem-${i + 1}`, 22, [-6, -46], [-9, 17], 'chrome', { n: 5, r: 3 }), post(`klemschroef-${i + 1}`, [[-14, 0], [-14, 4], [-13, 5], [-8, 5], [-8, 0]], 'steel', { dy: -30 }))),
    when('randstang', 'rs', bar('stang', [['24 - b / 2', 6], ['24 - b / 2', 40], ['b / 2 - 24', 40], ['b / 2 - 24', 6]], 7, 'chrome', { r: 12, dy: '16 - d' })),
  ], { parameters: [no('rs', 'rs', 'Stang langs de rand', 'Rail along the edge')] }),
];

// --- Kitchen appliances and cupboards -----------------------------------------------------------
const RVS = 'staal-rvs';
const BOARD = 'hout-plaatmateriaal-multiplex';
const INOX = [0.72, 0.73, 0.75, 0.3];
const OPEN = (max = 110, nl = 'Deur open', en = 'Door open') => slope('od', 'α', nl, en, 0, 0, max);
/** The two sides and the back of a cabinet w wide in one, open at the front. */
const walls = (id, w, [back, front], [z0, z1], t, paint) => upright(id, [[[`-(${w}) / 2`, front], [`${t} - (${w}) / 2`, front], [`${t} - (${w}) / 2`, `${back} - ${t}`], [`(${w}) / 2 - ${t}`, `${back} - ${t}`], [`(${w}) / 2 - ${t}`, front], [`(${w}) / 2`, front], [`(${w}) / 2`, back], [`-(${w}) / 2`, back]]], z0, `(${z1}) - (${z0})`, paint);
/** A cabinet that is open at the front, its walls t thick. */
const cabinet = (id, w, [back, front], [z0, z1], t, paint) => [walls(id, w, [back, front], [z0, z1], t, paint),
  box(`${id}-bodem`, [`${t} - (${w}) / 2`, `(${w}) / 2 - ${t}`], [front, `${back} - ${t}`], [z0, `${z0} + ${t}`], paint), box(`${id}-dak`, [`${t} - (${w}) / 2`, `(${w}) / 2 - ${t}`], [front, `${back} - ${t}`], [`${z1} - ${t}`, z1], paint)];
/** An open box: four walls and a bottom. */
const tray = (id, [x0, x1], [y0, y1], [z0, z1], paint, t = 3) => [upright(id, [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[`${x0} + ${t}`, `${y0} + ${t}`], [`${x0} + ${t}`, `${y1} - ${t}`], [`${x1} - ${t}`, `${y1} - ${t}`], [`${x1} - ${t}`, `${y0} + ${t}`]]], `${z0} + ${t}`, `${z1} - (${z0}) - ${t}`, paint), box(`${id}-bodem`, [x0, x1], [y0, y1], [z0, `${z0} + ${t}`], paint)];
/** An upright ring of w x h round (x, z), r wide, that stands out of y over t. */
const border = (id, [x, y, z], [w, h], r, t, paint, corner = 6) => facing(id, [rounded(w, h, corner), rounded(`(${w}) - ${2 * r}`, `(${h}) - ${2 * r}`, Math.max(corner - r, 1)).reverse()].map((l) => l.map(([p, q]) => [`${x} + ${p}`, `${z} + ${q}`])), `${y} - ${t}`, t, paint);
/** A wire basket: bars across every step of its length and width, and a rim. */
const basket = (id, [w, d, h], [nx, ny], paint, wire = 4) => {
  const [X, Y] = [`(${w}) / 2`, `(${d}) / 2`];
  const at = (k, n, half) => `${mm((2 * k) / n - 1)} * ${half}`;
  return rods(id, [...range(nx + 1).flatMap((k) => [[[at(k, nx, X), `-${Y}`, 0], [at(k, nx, X), Y, 0]], [[at(k, nx, X), `-${Y}`, 0], [at(k, nx, X), `-${Y}`, h]], [[at(k, nx, X), Y, 0], [at(k, nx, X), Y, h]]]),
    ...range(ny + 1).flatMap((k) => [[[`-${X}`, at(k, ny, Y), 0], [X, at(k, ny, Y), 0]], [[`-${X}`, at(k, ny, Y), 0], [`-${X}`, at(k, ny, Y), h]], [[X, at(k, ny, Y), 0], [X, at(k, ny, Y), h]]]),
    ...[-1, 1].flatMap((s) => [[[`-${X}`, `${s} * ${Y}`, h], [X, `${s} * ${Y}`, h]], [[`${s} * ${X}`, `-${Y}`, h], [`${s} * ${X}`, Y, h]]])], wire, paint, 6);
};
/** A display with a line of digits. */
const display = (id, [x, y, z], [w, h]) => [pad(id, [x, y, z], [w, h], 1.6, 'pane', { n: 10, r: 0.6 }), [-0.27, -0.12, 0.12, 0.27].map((k, i) => box(`${id}-cijfer-${i + 1}`, [`${x} + ${k} * (${w}) - 0.05 * (${w})`, `${x} + ${k} * (${w}) + 0.05 * (${w})`], [`${y} - 2`, `${y} - 1`], [`${z} - 0.2 * (${h})`, `${z} + 0.2 * (${h})`], 'lit'))];
/** A knob with a pointer. */
const dial = (id, [x, y, z], r, t, paint) => [button(`${id}-kraag`, [x, y, z], r + 3, 2.4, 'steel', 1), stud(id, [x, y, z], [[2, 0], [2, r], [`${t} - 3`, r - 1.5], [t, r - 4], [t, 0]], paint), pad(`${id}-wijzer`, [x, `${y} - ${t} + 1`, `${z} + ${r / 2}`], [2.6, r * 0.8], 1.8, paint === 'black' || paint === 'dark' ? 'white' : 'dark', { n: 8, r: 0.5 })];

const OVEN = { hp: 'max(0.15 * h, 68)' };
const COOK = [
  renewed('oven', [
    set('inbouw', { dz: 'zo' },
      cabinet('romp', 'b - 40', [0, '-l'], [6, 'h - 8'], 46, 'zinc'), box('binnenbodem', ['68 - b / 2', 'b / 2 - 68'], ['4 - l', -48], [52, 54], 'coated'), walls('binnenwand', 'b - 134', [-47, '4 - l'], [54, 'h - 54'], 2, 'coated'), stud('ventilator', [0, -49, '0.44 * h'], [[0, 0], [0, 78], [10, 74], [14, 60], [14, 0]], 'coated'),
      set('roosters', { countZ: 2, stepZ: '0.19 * h', dy: '-l / 2 - 20', dz: '0.26 * h' }, basket('rooster', ['b - 142', 'l - 90', 6], [14, 1], 'steel', 4)), pillow('bakplaat', 'b - 150', [-70, '30 - l'], ['0.2 * h', '0.2 * h + 22'], 'coated', { n: 30, r: 3 }),
      border('flens', [0, '-l', '(h - 8) / 2 + 2'], ['b - 6', 'h - 12'], 30, 3, 'steel'),
      pad('paneel', [0, '1 - l', `h - (${OVEN.hp}) / 2`], ['b', `${OVEN.hp} - 1`], 23, 'steel', { n: 60, r: 2 }), both((s, i) => dial(`knop-${i + 1}`, [`${s} * 0.36 * b`, '-l - 22', `h - (${OVEN.hp}) / 2`], 19, 22, 'steel')), display('klok', [0, '-l - 22', `h - (${OVEN.hp}) / 2`], [130, 36]), both((s, i) => button(`toets-${i + 1}`, [`${s} * 88`, '-l - 22', `h - (${OVEN.hp}) / 2`], 6, 2, 'dark')),
      falling('deurscharnier', ['-l', 14], 'od', pad('deur', [0, -2, `(h - ${OVEN.hp} - 20) / 2`], ['b', `h - ${OVEN.hp} - 20`], 20, 'coated', { n: 70, r: 2 }), pad('ruit', [0, -21, `(h - ${OVEN.hp} - 20) * 0.44`], ['b - 90', `(h - ${OVEN.hp} - 20) * 0.62`], 2, 'pane', { n: 40, r: 0.6 }), pad('binnenruit', [0, 6, `(h - ${OVEN.hp} - 20) * 0.5`], ['b - 150', `(h - ${OVEN.hp} - 20) * 0.76`], 8, 'pane', { n: 40, r: 1 }),
        bar('greep', [['60 - b / 2', `h - ${OVEN.hp} - 62`], ['b / 2 - 60', `h - ${OVEN.hp} - 62`]], 14, 'chrome', { dy: -34 }), both((s, i) => stud(`greepsteun-${i + 1}`, [`${s} * (b / 2 - 90)`, -20, `h - ${OVEN.hp} - 62`], [[-2, 0], [-2, 8], [2, 6], [14, 6], [14, 0]], 'chrome')))),
  ], { colours: { paneel: INOX }, parameters: [OPEN(90)], note: `${SHAPE} De maten zijn overgenomen.` }),

  renewed('magnetron', [
    set('inbouw', { dz: 'zo' },
      cabinet('romp', 'b - 8', [0, '-l'], [8, 'h'], 24, 'zinc'), box('tussenwand', ['0.22 * b - 8', '0.22 * b + 8'], ['1 - l', -26], [32, 'h - 24'], 'white'), box('binnenbodem', ['25 - b / 2', '0.22 * b - 8'], ['2 - l', -26], [32, 35], 'white'), post('draaiplateau', [[37, 0], [37, '0.19 * l + 60'], [44, '0.19 * l + 66'], [45, '0.19 * l + 63'], [40, '0.19 * l + 56'], [40, 0]], 'glass', { dx: '-0.13 * b', dy: '-0.5 * l' }), post('meenemer', [[34, 0], [34, 24], [38, 24], [38, 0]], 'pale', { dx: '-0.13 * b', dy: '-0.5 * l' }),
      both((s, i) => [-50, '50 - l'].map((y, k) => post(`voet-${2 * i + k + 1}`, [[0, 0], [0, 12], [6, 14], [9, 14], [9, 0]], 'rubber', { dx: `${s} * (b / 2 - 45)`, dy: y }))), set('zijrooster', { countY: 9, stepY: 14, dx: 'b / 2 - 4.4', dy: '-0.42 * l' }, box('zijsleuf', [0, 1], [0, 6], ['0.55 * h', '0.8 * h'], 'black')),
      pad('front', ['0.36 * b', '1 - l', '(h + 8) / 2'], ['0.28 * b', 'h - 8'], 23, 'steel', { n: 50, r: 2 }), display('scherm', ['0.36 * b', '-l - 22', '0.84 * h'], ['0.2 * b', '0.09 * h']), set('toetsen', { countX: 3, stepX: '0.066 * b', countZ: 4, stepZ: '0.075 * h', dx: '0.36 * b - 0.066 * b', dy: '-l - 21', dz: '0.46 * h' }, pad('toets', [0, 0, 0], ['0.05 * b', '0.052 * h'], 2.4, 'dark', { n: 6, r: 0.8 })), dial('knop', ['0.36 * b', '-l - 21', '0.32 * h'], 17, 18, 'dark'), pad('opener', ['0.36 * b', '-l - 21', '0.11 * h'], ['0.2 * b', '0.09 * h'], 3, 'dark', { n: 8, r: 1 }),
      hinged('deurscharnier', ['2 - b / 2', '-l'], '-od', pad('deur', ['0.36 * b - 2', 1, '(h + 8) / 2'], ['0.72 * b - 2', 'h - 8'], 23, 'steel', { n: 60, r: 2 }), pad('ruit', ['0.33 * b', -21, '(h + 8) / 2'], ['0.56 * b', '0.72 * h'], 2.4, 'pane', { n: 30, r: 0.8 }), border('ruitrand', ['0.33 * b', -21, '(h + 8) / 2'], ['0.56 * b + 12', '0.72 * h + 12'], 8, 2, 'dark'), pad('binnenplaat', ['0.36 * b - 2', 6, '(h + 8) / 2'], ['0.66 * b', '0.86 * h'], 6, 'dark', { n: 30, r: 1 }), grip('greep', ['0.67 * b', -22, '(h + 8) / 2'], '0.72 * h', 'chrome', { d: 11, out: 32, r: 9 }))),
  ], { colours: { front: INOX, deur: INOX }, parameters: [OPEN(105)] }),

  renewed('vaatwasser', [
    box('plint', ['20 - b / 2', 'b / 2 - 20'], ['48 - l', '60 - l'], [10, 95], 'dark'), walls('plintzijde', 'b - 40', [-20, '60 - l'], [10, 95], 12, 'dark'), feet('voet', 'b / 2 - 45', [-60, '110 - l'], 100, 'steel', 18), cabinet('romp', 'b - 4', [0, '24 - l'], [98, 'h - 32'], 22, 'white'), walls('kuip', 'b - 48', [-22, '27 - l'], [120, 'h - 54'], 2, RVS), box('kuip-bodem', ['26 - b / 2', 'b / 2 - 26'], ['27 - l', -24], [120, 122], RVS), pillow('bovenblad', 'b', [0, '-l'], ['h - 32', 'h'], 'white', { n: 50, r: 3 }), post('zeefkom', [[121, 0], [121, 70], [125, 66], [125, 0]], 'steel', { dy: '-l / 2' }),
    post('sproeinaaf', [[122, 0], [122, 18], [152, 14], [152, 0]], 'pale', { dy: '-l / 2' }), pillow('sproeiarm', '0.74 * b', ['20 - l / 2', '-l / 2 - 20'], [150, 160], 'pale', { n: 3, r: 2 }), set('onderkorf', { dy: '-l / 2 + 4', dz: 178 }, basket('korf-onder', ['b - 76', 'l - 90', '0.12 * h'], [10, 8], 'pale', 4)), set('bovenkorf', { dy: '-l / 2 + 4', dz: '0.56 * h' }, basket('korf-boven', ['b - 76', 'l - 90', '0.1 * h'], [10, 8], 'pale', 4)),
    set('borden', { countX: 7, stepX: '0.052 * b', dx: '-0.36 * b', dy: '-0.36 * l', dz: 292 }, node('bord', 'turn', { section: [[0, 0], [0, 60], [8, 108], [10, 108], [4, 60], [4, 0]] }, { material: 'china' })),
    falling('deurscharnier', ['24 - l', 100], 'od', pad('deur', [0, 0, '(h - 134) * 0.4 + 2'], ['b - 4', '(h - 134) * 0.8 - 2'], 24, 'white', { n: 60, r: 2 }), pad('paneel', [0, 0, '(h - 134) * 0.9 + 1'], ['b - 4', '(h - 134) * 0.2 - 3'], 24, 'white', { n: 60, r: 2 }), pad('binnendeur', [0, 16, '(h - 134) * 0.5'], ['b - 56', '(h - 134) - 40'], 16, RVS, { n: 40, r: 4 }),
      pad('greepkom', [0, -23, '(h - 134) * 0.8 - 26'], ['0.36 * b', 32], 1.4, 'dark', { n: 6, r: 0.6 }), pad('greep', [0, -23, '(h - 134) * 0.8 - 16'], ['0.36 * b', 12], 12, 'steel', { n: 6, r: 3 }), dial('knop', ['-0.4 * b', -23, '(h - 134) * 0.9'], 15, 16, 'steel'), display('scherm', ['0.28 * b', -23, '(h - 134) * 0.9'], [84, 28]), set('toetsen', { countX: 4, stepX: 24, dx: '-0.12 * b', dy: -23, dz: '(h - 134) * 0.9' }, button('toets', [0, 0, 0], 6, 2.4, 'pale'))),
  ], { parameters: [OPEN(90)], note: `${SHAPE} De maten zijn overgenomen.` }),
];

/** A washing machine or a dryer: the same housing, another front. */
const R = 'min(0.27 * b, 0.2 * h)';
const Z = '0.47 * h';
const washer = (dry) => [
  feet('voet', 'b / 2 - 50', [-60, '70 - l'], 24, 'dark', 20), walls('kast', 'b', [0, '14 - l'], [22, 'h - 34'], 12, 'white'), box('bodemplaat', ['12 - b / 2', 'b / 2 - 12'], ['14 - l', -12], [22, 30], 'zinc'), pillow('bovenblad', 'b', [0, '-l'], ['h - 32', 'h'], 'white', { n: 50, r: 4 }), box('voeg', ['3 - b / 2', 'b / 2 - 3'], ['4 - l', -4], ['h - 35', 'h - 31'], 'dark'),
  facing('front', [[['-b / 2', 22], ['b / 2', 22], ['b / 2', '0.845 * h'], ['-b / 2', '0.845 * h']], range(40).map((i) => (-i * Math.PI) / 20).map((a) => [`${Math.cos(a).toFixed(5)} * ${R}`, `${Z} + ${Math.sin(a).toFixed(5)} * ${R}`])], '-l', 14, 'white'),
  pad('paneel', [0, '14 - l', '0.848 * h + (0.152 * h - 35) / 2'], ['b', '0.152 * h - 36'], 15, 'pale', { n: 60, r: 2 }), dial('draaiknop', [0, '-l', '0.848 * h + (0.152 * h - 35) / 2'], 24, 22, 'steel'),
  range(11).map((i) => ((i * 24 - 120 + 90) * Math.PI) / 180).map((a, i) => button(`stand-${i + 1}`, [mm(34 * Math.cos(a)), '1 - l', `0.848 * h + (0.152 * h - 35) / 2 + ${mm(34 * Math.sin(a))}`], 1.5, 1.8, 'dark', 0.5)),
  display('scherm', ['0.24 * b', '1 - l', '0.848 * h + (0.152 * h - 35) / 2 + 8'], ['0.17 * b', 30]), set('toetsen', { countX: 4, stepX: '0.045 * b', dx: '0.24 * b - 0.0675 * b', dy: '1 - l', dz: '0.848 * h + (0.152 * h - 35) / 2 - 20' }, button('toets', [0, 0, 0], 4.5, 2.4, 'steel')), button('startknop', ['0.41 * b', '1 - l', '0.848 * h + (0.152 * h - 35) / 2'], 11, 4, 'steel'),
  pad('zeeplade', ['-0.32 * b', '-l', '0.848 * h + (0.152 * h - 35) / 2'], ['0.3 * b', '0.152 * h - 52'], 5, 'white', { n: 26, r: 1.4 }), pad('zeepgreep', ['-0.32 * b', '-l - 4', '0.848 * h + (0.152 * h - 35) / 2 - 0.045 * h + 14'], ['0.2 * b', 14], 1.8, 'dark', { n: 6, r: 0.5 }),
  // The drum: a cup that opens to the front, with three ribs that lift the washing.
  knob('trommel', [['60 - l', `${R} - 6`], ['0.24 * l - l', `${R} + 14`], [-70, `${R} + 14`], [-60, `${R} + 4`], [-60, 0], [-56, 0], [-56, `${R} + 6`], [-68, `${R} + 18`], ['0.24 * l - l', `${R} + 18`], ['60 - l', `${R} - 2`]].reverse(), RVS, { dz: Z }),
  [90, 210, 330].map((deg, i) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]).map(([c, s], i) => rods(`meenemer-${i + 1}`, [[[`${mm(c)} * ${R}`, '0.26 * l - l', `${Z} + ${mm(s)} * ${R}`], [`${mm(c)} * ${R}`, -90, `${Z} + ${mm(s)} * ${R}`]]], 34, 'steel', 8)),
  knob('manchet', [['-l + 2', `${R} - 14`], ['-l + 2', `${R} - 1`], ['62 - l', `${R} - 1`], ['62 - l', `${R} - 14`]].reverse(), 'rubber', { dz: Z }),
  hinged('deurscharnier', [`-(${R}) - 22`, '1 - l'], '-od', set('deurplaats', { dx: `${R} + 22`, dz: Z },
    knob('deurring', [[-1, `${R} - 38`], [-1, `${R} + 18`], [-12, `${R} + 18`], [-20, `${R} + 13`], [-25, `${R} + 2`], [-25, `${R} - 12`], [-18, `${R} - 38`]].reverse(), dry ? 'white' : 'steel'), knob('deurrand', [[-19, `${R} - 40`], [-19, `${R} - 24`], [-25, `${R} - 24`], [-25, `${R} - 40`]].reverse(), 'dark'),
    knob('ruit', [[-14, 0], [-14, `${R} - 38`], [-6, `${R} - 38`], [30, `${R} - 42`], [44, `${R} - 62`], [50, 0]], 'pane'), pad('deurgreep', [`${R} - 4`, -23, 0], [16, 76], 5, 'dark', { n: 4, r: 1.5 }), box('scharnierlip', [`-(${R}) - 26`, `-(${R}) - 8`], [-9, -1], [-34, 34], dry ? 'white' : 'steel'))),
  dry ? [pad('filterklep', ['0.31 * b', '-l', '0.1 * h'], ['0.24 * b', '0.1 * h'], 3, 'pale', { n: 26, r: 1 }), set('luchtrooster', { countZ: 6, stepZ: 9, dx: '-0.18 * b', dy: '-l', dz: '0.08 * h' }, pad('luchtsleuf', [0, 0, 0], ['0.5 * b', 4], 1.6, 'dark', { n: 5, r: 0.4 }))]
    : [pad('filterklep', ['0.35 * b', '-l', '0.1 * h'], ['0.17 * b', '0.115 * h'], 3, 'pale', { n: 26, r: 1 }), pad('klepgreep', ['0.35 * b', '-l - 2.4', '0.1 * h + 0.04 * h'], ['0.07 * b', 8], 1.4, 'dark', { n: 5, r: 0.4 }), box('plintnaad', ['4 - b / 2', 'b / 2 - 4'], ['-l - 0.6', '1 - l'], ['0.185 * h', '0.185 * h + 1.4'], 'dark')],
];
const LAUNDRY = [renewed('wasmachine', washer(false), { parameters: [OPEN(150)] }), renewed('wasdroger', washer(true), { parameters: [OPEN(150)] })];

/** The compartment of a fridge between two heights: a white lining, glass shelves and crispers or freezer drawers. */
const chilled = (id, w, front, [z0, z1], { shelves = 3, drawers = 1, freeze = false } = {}) => {
  const high = `((${z1}) - (${z0}))`;
  const part = freeze ? 1 / drawers : Math.min(0.2, 0.5 / drawers);
  return [walls(`${id}-voering`, `${w} - 88`, [-44, front], [z0, z1], 3, 'white'), box(`${id}-vloer`, [`47 - (${w}) / 2`, `(${w}) / 2 - 47`], [front, -47], [`${z0} - 1`, `${z0} + 3`], 'white'),
    range(shelves).map((i) => [box(`${id}-plank-${i + 1}`, [`50 - (${w}) / 2`, `(${w}) / 2 - 50`], [`${front} + 60`, -50], [`${z0} + ${mm(part * drawers * (freeze ? 0 : 1) + ((1 - part * drawers) * i) / shelves)} * ${high} + 6`, `${z0} + ${mm(part * drawers + ((1 - part * drawers) * i) / shelves)} * ${high} + 11`], 'glass'), box(`${id}-plankrand-${i + 1}`, [`50 - (${w}) / 2`, `(${w}) / 2 - 50`], [`${front} + 52`, `${front} + 60`], [`${z0} + ${mm(part * drawers + ((1 - part * drawers) * i) / shelves)} * ${high} + 2`, `${z0} + ${mm(part * drawers + ((1 - part * drawers) * i) / shelves)} * ${high} + 16`], 'white')]),
    range(drawers).map((i) => [tray(`${id}-lade-${i + 1}`, [`56 - (${w}) / 2`, `(${w}) / 2 - 56`], [`${front} + 40`, -70], [`${z0} + ${mm(part * i)} * ${high} + 8`, `${z0} + ${mm(part * (i + 1))} * ${high} - ${freeze ? 14 : 4}`], freeze ? 'glass' : 'glass', 4), pad(`${id}-ladegreep-${i + 1}`, [0, `${front} + 40`, `${z0} + ${mm(part * (i + 1))} * ${high} - ${freeze ? 34 : 24}`], [`(${w}) * 0.36`, 18], 7, 'white', { n: 6, r: 2 })])];
};
/** The door of a fridge between two heights on a hinge at the side `s` (1 is right), with its seal and `bins` racks inside. */
const frosty = (id, [x, w], front, [z0, z1], s, paint, { bins = 3, t = 48, handle } = {}) => {
  const mid = `((${z0}) + (${z1})) / 2`;
  const high = `((${z1}) - (${z0}))`;
  const at = (v) => `(${s}) * (${v})`;
  return hinged(`${id}-scharnier`, [`${x} + (${s}) * ((${w}) / 2 - 2)`, front], `(${s}) * od`,
    pad(id, [at(`2 - (${w}) / 2`), -6, mid], [`${w} - 3`, `${high} - 4`], t, paint, { n: 70, r: 5, steps: 3 }), pad(`${id}-binnenkant`, [at(`2 - (${w}) / 2`), 10, mid], [`${w} - 104`, `${high} - 100`], 16, 'white', { n: 40, r: 2 }), border(`${id}-rubber`, [at(`2 - (${w}) / 2`), 1, mid], [`${w} - 40`, `${high} - 40`], 16, 7, 'dark'),
    range(bins).map((i) => tray(`${id}-rek-${i + 1}`, [`(${s}) * (2 - (${w}) / 2) - (${w}) / 2 + 60`, `(${s}) * (2 - (${w}) / 2) + (${w}) / 2 - 60`], [8, 96], [`${z0} + ${mm(0.1 + (0.8 * i) / bins)} * ${high} + 10`, `${z0} + ${mm(0.1 + (0.8 * i) / bins)} * ${high} + 78`], 'glass', 4)),
    handle ? handle(at(`40 - (${w})`), `-${t} - 6`) : []);
};
const SIDE = 'if(sl, 0 - 1, 1)';
const HINGES = no('sl', 'sl', 'Scharnieren links', 'Hinges on the left');
const caps = (id, y, z) => both((s, i) => pillow(`${id}-${i + 1}`, 60, [`${y} + 60`, `${y} - 34`], [z, `${z} + 12`], 'dark', { n: 5, r: 3, low: 0, x: `${s} * (b / 2 - 40)` }));
const cooler = (paint) => [cabinet('kast', 'b', [0, '58 - l'], [32, 'h - 14'], 44, paint), feet('voet', 'b / 2 - 45', [-60, '110 - l'], 36, 'dark', 20)];
const COLD = [
  renewed('koelkast-tafelmodel', [
    feet('voet', 'b / 2 - 45', [-60, '110 - l'], 36, 'dark', 20), box('plint', ['12 - b / 2', 'b / 2 - 12'], ['70 - l', '82 - l'], [8, 44], 'dark'), cabinet('kast', 'b', [0, '58 - l'], [34, 'h - 30'], 44, 'white'), pillow('bovenblad', 'b', [0, '-l'], ['h - 29', 'h'], 'pale', { n: 50, r: 4 }),
    chilled('koelvak', 'b', '58 - l', ['82', 'h - 76'], { shelves: 3, drawers: 1 }), pad('lamp', [0, '-l / 2', 'h - 82'], [120, 22], 6, 'lit', { n: 6, r: 2 }),
    frosty('deur', [0, 'b'], '58 - l', [46, 'h - 34'], SIDE, 'white', { bins: 3, handle: (x, y) => grip('greep', [x, y, 'h - 200'], 220, 'chrome', { d: 11, out: 26, r: 9 }) }),
  ], { parameters: [OPEN(120), HINGES], note: SERIES }),
  renewed('koel-vriescombinatie', [
    cooler('grey'), box('plint', ['12 - b / 2', 'b / 2 - 12'], ['70 - l', '82 - l'], [8, 34], 'dark'), box('kast-tussenschot', ['44 - b / 2', 'b / 2 - 44'], ['58 - l', -44], ['0.35 * h - 24', '0.35 * h + 24'], 'white'), caps('scharnierkap', '58 - l', 'h - 14'),
    chilled('vriesvak', 'b', '58 - l', [78, '0.35 * h - 24'], { shelves: 0, drawers: 3, freeze: true }), chilled('koelvak', 'b', '58 - l', ['0.35 * h + 24', 'h - 60'], { shelves: 4, drawers: 1 }), pad('lamp', [0, '-l / 2', 'h - 90'], [180, 24], 6, 'lit', { n: 6, r: 2 }),
    frosty('deur-1', [0, 'b'], '58 - l', [36, '0.35 * h'], SIDE, 'steel', { bins: 0, handle: (x, y) => grip('greep-1', [x, y, '0.35 * h - 210'], 300, 'chrome', { d: 12, out: 28 }) }), frosty('deur-2', [0, 'b'], '58 - l', ['0.35 * h', 'h - 14'], SIDE, 'steel', { bins: 4, handle: (x, y) => grip('greep-2', [x, y, '0.35 * h + 210'], 300, 'chrome', { d: 12, out: 28 }) }),
  ], { colours: { deur: INOX }, parameters: [OPEN(120), HINGES], note: SERIES }),
  renewed('vriezer', [
    cooler('grey'), box('plint', ['12 - b / 2', 'b / 2 - 12'], ['70 - l', '82 - l'], [8, 34], 'dark'), caps('scharnierkap', '58 - l', 'h - 14'), chilled('vriesvak', 'b', '58 - l', [78, 'h - 60'], { shelves: 0, drawers: 7, freeze: true }),
    frosty('deur', [0, 'b'], '58 - l', [36, 'h - 14'], SIDE, 'steel', { bins: 0, handle: (x, y) => [grip('greep', [x, y, '0.5 * h'], 480, 'chrome', { d: 12, out: 28 }), display('scherm', [`(${SIDE}) * (2 - b / 2)`, y, '0.78 * h'], [110, 34])] }),
  ], { colours: { deur: INOX }, parameters: [OPEN(120), HINGES], note: `${SERIES} De maat 450 x 600 x 2150 is overgenomen.` }),
  renewed('koelkast-amerikaans', [
    cooler('coated'), box('plint', ['12 - b / 2', 'b / 2 - 12'], ['58 - l', '70 - l'], [6, 34], 'dark'), set('luchtsleuven', { countX: 16, stepX: '(b - 120) / 15', dx: '60 - b / 2', dy: '57 - l' }, box('luchtsleuf', [-12, 12], [0, 2], [14, 26], 'black')), box('kast-tussenschot', ['-0.06 * b - 24', '24 - 0.06 * b'], ['58 - l', -44], [76, 'h - 58'], 'white'), caps('scharnierkap', '58 - l', 'h - 14'),
    set('vriesplaats', { dx: '-0.28 * b' }, chilled('vriesvak', '0.44 * b + 40', '58 - l', [78, 'h - 60'], { shelves: 4, drawers: 2 })), set('koelplaats', { dx: '0.22 * b' }, chilled('koelvak', '0.56 * b + 40', '58 - l', [78, 'h - 60'], { shelves: 4, drawers: 2 })),
    frosty('deur-1', ['-0.28 * b', '0.44 * b'], '58 - l', [36, 'h - 14'], '0 - 1', 'steel', { bins: 4, handle: (x, y) => [grip('greep-1', [x, y, '0.55 * h'], '0.5 * h', 'chrome', { d: 14, out: 30 }), pad('dispenserrand', ['0.21 * b', y, '0.62 * h'], ['0.27 * b', '0.24 * h'], 4, 'dark', { n: 16, r: 1.5 }), pad('dispenser', ['0.21 * b', `${y} - 3.4`, '0.585 * h'], ['0.21 * b', '0.145 * h'], 1.4, 'black', { n: 14, r: 0.4 }), display('scherm', ['0.21 * b', `${y} - 3.4`, '0.705 * h'], ['0.2 * b', '0.035 * h']), both((s, i) => pad(`tuit-${i + 1}`, [`0.21 * b + ${s} * 0.045 * b`, `${y} - 4`, '0.63 * h'], ['0.05 * b', '0.035 * h'], 9, 'steel', { n: 6, r: 2 })), pad('lekbak', ['0.21 * b', `${y} - 4`, '0.521 * h'], ['0.21 * b', 9], 14, 'steel', { n: 8, r: 2 })] }),
    frosty('deur-2', ['0.22 * b', '0.56 * b'], '58 - l', [36, 'h - 14'], '1', 'steel', { bins: 4, handle: (x, y) => grip('greep-2', [x, y, '0.55 * h'], '0.5 * h', 'chrome', { d: 14, out: 30 }) }),
  ], { colours: { deur: INOX }, parameters: [OPEN(120)], note: SERIES, types: [[900, 720, 1780], [910, 750, 1780]].map(([b, l, h]) => type(`Amerikaanse koelkast ${b} x ${l} x ${h}`, `American fridge ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`], `${b}x${l}x${h}`)) }),
];

/** A panel door of a cupboard on two hinges at the side `s` (1 is right), its middle at x: `handle` stands on the free side. */
const leaf = (id, [x, w], front, [z0, z1], s, paint, handle, t = 20) => {
  const mid = `((${z0}) + (${z1})) / 2`;
  const local = `(${s}) * (${t} - (${w}) / 2)`;
  return hinged(`${id}-scharnier`, [`${x} + (${s}) * ((${w}) / 2 - ${t})`, front], `(${s}) * od`, pad(id, [local, -1, mid], [`${w} - 4`, `(${z1}) - (${z0}) - 4`], t - 1, paint, { n: 90, r: 1.5 }),
    [`${z0} + 90`, `${z1} - 90`].map((z, i) => [pillow(`${id}-scharnierarm-${i + 1}`, 14, [46, -6], [`${z} - 7`, `${z} + 7`], 'zinc', { n: 6, r: 2, x: `(${s}) * -8` }), pad(`${id}-scharnierpot-${i + 1}`, [`(${s}) * -8`, 1, z], [34, 46], 3, 'zinc', { n: 4, r: 0.8 })]), handle(`(${s}) * (${t} - (${w}) + 40)`, -t));
};
const NICKEL = { d: 11, out: 21, r: 9 };
/** The carcase of a cupboard with a shelf on pins; its front edges are banded. */
const carcase = (w, [z0, z1], front, shelves = [0.5], paint = 'white') => [cabinet('romp', w, [0, front], [z0, z1], 18, paint), box('achterwand', [`18 - (${w}) / 2`, `(${w}) / 2 - 18`], [-24, -18], [`${z0} + 18`, `${z1} - 18`], 'pale'), shelves.map((k, i) => box(`plank-${i + 1}`, [`19 - (${w}) / 2`, `(${w}) / 2 - 19`], [`${front} + 30`, -26], [`${z0} + ${k} * ((${z1}) - (${z0})) - 9`, `${z0} + ${k} * ((${z1}) - (${z0})) + 9`], 'white'))];
const base = (high) => [box('plint', ['-b / 2', 'b / 2'], ['60 - l', '76 - l'], [2, `${high} - 2`], 'dark'), box('plintzijde-1', ['-b / 2', '16 - b / 2'], ['76 - l', -20], [2, `${high} - 2`], 'dark'), box('plintzijde-2', ['b / 2 - 16', 'b / 2'], ['76 - l', -20], [2, `${high} - 2`], 'dark'), feet('stelpoot', 'b / 2 - 70', [-70, '130 - l'], high, 'black', 24)];
const three = (nl, en, rows, alias) => rows.map(([b, l, h]) => type(`${nl} ${b} x ${l} x ${h}`, `${en} ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, ...alias], `${b}x${l}x${h}`));
const drawer = (i, [z0, z1]) => set(`lade-${i}-uit`, { dy: `if(ln == ${i}, 0 - lu, 0)` }, pad(`lade-${i}`, [0, '21 - l', `((${z0}) + (${z1})) / 2`], ['b - 4', `(${z1}) - (${z0}) - 4`], 20, 'white', { n: 90, r: 1.5 }), grip(`greep-${i}`, [0, '2 - l', `${z1} - 48`], '0.46 * b', 'chrome', { ...NICKEL, lying: true }),
  tray(`ladebak-${i}`, ['36 - b / 2', 'b / 2 - 36'], ['20 - l', -60], [`${z0} + 22`, `${z1} - 40`], 'steel', 12), both((s, k) => box(`geleider-${2 * i + k - 1}`, [`${s} * (b / 2 - 27) - 7`, `${s} * (b / 2 - 27) + 7`], ['28 - l', -60], [`${z0} + 24`, `${z0} + 50`], 'zinc')));
const DRAWERS = [{ name: 'ln', symbol: 'ln', kind: 'integer', unit: '1', role: 'instance', default: { number: 0 }, minimum: 0, maximum: 3, names: [{ language: 'nl', text: 'Welke lade open staat (0 is geen)' }, { language: 'en', text: 'Which drawer is open (0 is none)' }] }, wide('lu', 'l_u', 'Lade uitgetrokken', 'Drawer pulled out', 400, 0, 450)];
const CUPBOARDS = [
  renewed('keukenonderkast', [
    base('hp'), carcase('b', ['hp', 'h - 20'], '42 - l', [0.5], BOARD), both((s, i) => leaf(`deur-${i + 1}`, [`${s} * b / 4`, 'b / 2'], '42 - l', ['hp', 'h - 22'], String(s), 'teal', (x, y) => grip(`greep-${i + 1}`, [x, y, 'h - 170'], 160, 'chrome', { ...NICKEL, out: 14 }))),
    pillow('blad', 'b', [0, '-l'], ['h - 20', 'h'], 'dark', { n: 90, r: 3 }),
  ], { parameters: [OPEN(110)], colours: { deur: [0.2, 0.5, 0.5, 0.3] } }),
  renewed('keukenbovenkast', [
    carcase('b', ['zo', 'zo + h'], '21 - l', [0.35, 0.68]), both((s, i) => leaf(`deur-${i + 1}`, [`${s} * b / 4`, 'b / 2'], '21 - l', ['zo', 'zo + h'], String(s), 'white', (x, y) => grip(`greep-${i + 1}`, [x, y, 'zo + 110'], 140, 'chrome', NICKEL))),
    both((s, i) => box(`ophanghaak-${i + 1}`, [`${s} * (b / 2 - 40) - 18`, `${s} * (b / 2 - 40) + 18`], [-60, -26], ['zo + h - 70', 'zo + h - 20'], 'pale')),
    when('verlichting', 'vl', pillow('lichtlijst', 'b - 40', ['130 - l', '100 - l'], ['zo - 9', 'zo'], 'alu', { n: 20, r: 0, low: 2 }), box('lichtstrook', ['30 - b / 2', 'b / 2 - 30'], ['106 - l', '124 - l'], ['zo - 10', 'zo - 8.8'], 'lit')),
  ], { parameters: [OPEN(110), no('vl', 'vl', 'Verlichting onder de kast', 'Lighting below the unit')], types: three('Keukenbovenkast', 'Kitchen wall unit', [[500, 340, 720], [1000, 340, 720], [600, 340, 900], [800, 340, 900]], ['bovenkast', 'hangkast keuken']) }),
  renewed('keukenladekast', [
    base('100'), carcase('b', [100, 'h'], '21 - l', []), [[0, 0.4], [0.4, 0.8], [0.8, 1]].map(([p, q], i) => drawer(i + 1, [`100 + ${p} * (h - 100)`, `100 + ${q} * (h - 100)`])),
  ], { parameters: DRAWERS, types: three('Keukenladekast', 'Kitchen drawer unit', [[400, 600, 840], [450, 600, 840], [800, 600, 840], [1000, 600, 840], [1200, 600, 840]], ['onderkast', 'ladeblok keuken']) }),
  renewed('keukenkast-hoog', [
    base('100'), carcase('b', [100, 'h'], '21 - l', [0.14, 0.27, 0.40, 0.56, 0.70, 0.85]), [[100, '0.42 * h'], ['0.42 * h', 'h']].map(([p, q], i) => leaf(`deur-${i + 1}`, [0, 'b'], '21 - l', [p, q], '0 - 1', 'white', (x, y) => grip(`greep-${i + 1}`, [x, y, i ? `${p} + 150` : `${q} - 150`], 180, 'chrome', NICKEL))),
  ], { parameters: [OPEN(110)], types: three('Hoge keukenkast', 'Tall kitchen unit', [[300, 600, 2000], [450, 600, 2000], [450, 600, 2200], [600, 600, 2100]], ['apothekerskast', 'voorraadkast', 'inbouwkast koelkast']) }),
  renewed('keukenhoekkast', [
    upright('plint', [[['-b / 2', 0], ['-b / 2', '60 - b'], ['d - 40 - b / 2', '60 - b'], ['b / 2 - 60', '40 - d'], ['b / 2 - 60', 0]]], 2, 96, 'dark'),
    upright('romp', [[['d - b / 2', '-b'], ['d - b / 2 - 1', '18 - b'], ['18 - b / 2', '18 - b'], ['18 - b / 2', -18], ['b / 2 - 18', -18], ['b / 2 - 18', '1 - d'], ['b / 2', '-d'], ['b / 2', 0], ['-b / 2', 0], ['-b / 2', '-b']]], 118, 'h - 136', 'white'),
    [[100, 'romp-bodem'], ['h - 18', 'romp-dak']].map(([z, id]) => upright(id, [[['-b / 2', '-b'], ['d - b / 2', '-b'], ['b / 2', '-d'], ['b / 2', 0], ['-b / 2', 0]]], z, 18, 'white')), post('draaiplateau-as', [[118, 0], [118, 14], ['h - 18', 14], ['h - 18', 0]], 'chrome', { dx: '0.5 * d - 0.5 * b + 40', dy: '-0.5 * d - 40' }),
    [0.12, 0.55].map((k, i) => post(`draaiplateau-${i + 1}`, [[0, 0], [0, '0.42 * d'], [70, '0.42 * d'], [70, '0.42 * d - 5'], [10, '0.42 * d - 5'], [10, 0]], 'pale', { dx: '0.5 * d - 0.5 * b + 40', dy: '-0.5 * d - 40', dz: `100 + ${k} * (h - 100)` })),
    set('deurvlak', { dx: 'd / 2', dy: '-(b + d) / 2', swing: 45 }, leaf('deur', [0, '(b - d) * 1.41421 - 8'], -1, [100, 'h'], '0 - 1', 'white', (x, y) => grip('greep', [x, y, 'h - 160'], 160, 'chrome', NICKEL))),
  ], { parameters: [OPEN(100)] }),
];

/** A metal grease filter that lies with its face at z: a frame and a pattern of slots. */
const filter = (id, [x, y, z], [w, d]) => set(`${id}-plaats`, { dx: x, dy: y, dz: z }, upright(id, [[[`-(${w}) / 2`, `-(${d}) / 2`], [`(${w}) / 2`, `-(${d}) / 2`], [`(${w}) / 2`, `(${d}) / 2`], [`-(${w}) / 2`, `(${d}) / 2`]]], 0, 4, 'zinc'), set(`${id}-sleuven`, { countX: 9, stepX: `(${w}) / 10`, dx: `-0.4 * (${w})` }, box(`${id}-sleuf`, [`-0.03 * (${w})`, `0.03 * (${w})`], [`-0.42 * (${d})`, `0.42 * (${d})`], [-1.2, 0.5], 'grey')), pillow(`${id}-greep`, 60, [`-0.3 * (${d}) + 8`, `-0.3 * (${d}) - 8`], [-5, 1], 'chrome', { n: 6, r: 0, low: 2 }));
const spot = (id, [x, y, z]) => [post(`${id}-rand`, [[-2, 0], [-2, 28], [-0.5, 31], [3, 31], [3, 0]], 'chrome', { dx: x, dy: y, dz: z }), post(id, [[-2.8, 0], [-2.8, 22], [-1.5, 23], [-1.5, 0]], 'lit', { dx: x, dy: y, dz: z })];
/** The cover of a duct in two pieces that slide into each other. */
const shaft = (w, [back, front], [z0, hs]) => [box('schacht', [`-${w} / 2`, `${w} / 2`], [front, back], [z0, `${z0} + 0.62 * ${hs}`], RVS), box('schacht-boven', [`3 - ${w} / 2`, `${w} / 2 - 3`], [`${front} + 3`, back === '0' ? 0 : `${back} - 3`], [`${z0} + 0.62 * ${hs}`, `${z0} + ${hs}`], RVS), box('schachtnaad', [`2.6 - ${w} / 2`, `${w} / 2 - 2.6`], [`${front} + 2.6`, back === '0' ? 0 : `${back} - 2.6`], [`${z0} + 0.62 * ${hs} - 3`, `${z0} + 0.62 * ${hs} + 3`], 'dark')];
const HOODS = [
  renewed('afzuigkap-wand', [
    pillow('rand', 'b', [0, '-l'], ['zo', 'zo + 48'], RVS, { n: 90, r: 2, low: 1 }), smooth('kap', [edge('zo + 48', 0, '3 - l', 'b - 6', 40), edge('zo + 54', 0, '4 - l', 'b - 8', 40), ring('zo + 0.45 * hk + 30', 0, '-0.4 * l - 170', '0.45 * b + 180', 40), edge('zo + hk', 0, -262, 300, 40)], RVS, 4), shaft(300, ['0', -262], ['zo + hk', 'hs']),
    both((s, i) => filter(`vetfilter-${i + 1}`, [`${s} * 0.215 * b`, '-0.52 * l', 'zo - 3'], ['0.41 * b', '0.6 * l'])), both((s, i) => spot(`lamp-${i + 1}`, [`${s} * 0.33 * b`, '36 - l', 'zo'])), pad('bedieningsplaat', [0, '1 - l', 'zo + 25'], [190, 26], 2.6, 'dark', { n: 14, r: 0.8 }), [-72, -40, -8, 24].map((x, i) => button(`knop-${i + 1}`, [x, '-l - 1.4', 'zo + 25'], 7, 2.6, 'chrome')), pad('scherm', [66, '-l - 1.4', 'zo + 25'], [34, 14], 1, 'lit', { n: 10, r: 0.3 }),
  ], { types: [[700, 500, 250], [1000, 500, 250], [1200, 500, 280]].map(([b, l, hk]) => type(`Afzuigkap wand ${b}`, `Wall hood ${b}`, { b, l, hk }, [`${b}x${l}`, 'wasemkap', 'schouwkap'], `b${b}`)) }),
  renewed('afzuigkap-eiland', [
    pillow('kap', 'b', ['l / 2', '-l / 2'], ['zo', 'zo + 58'], RVS, { n: 90, r: 2, low: 1 }), pillow('kapdek', 'b - 60', ['l / 2 - 30', '30 - l / 2'], ['zo + 58', 'zo + 90'], RVS, { n: 60, r: 10, low: 0 }), shaft(350, ['131', '-131'], ['zo + 90', 'hs']),
    [-0.27, 0, 0.27].map((k, i) => filter(`vetfilter-${i + 1}`, [`${k} * b`, 0, 'zo - 3'], ['0.255 * b', '0.62 * l'])), both((s, i) => both((q, k) => spot(`lamp-${2 * i + k + 1}`, [`${s} * 0.44 * b`, `${q} * 0.3 * l`, 'zo']))), pad('bedieningsplaat', [0, '1 - l / 2', 'zo + 29'], [230, 26], 2.6, 'dark', { n: 14, r: 0.8 }), [-90, -58, -26, 6].map((x, i) => button(`knop-${i + 1}`, [x, '-l / 2 - 1.4', 'zo + 29'], 7, 2.6, 'chrome')), pad('scherm', [74, '-l / 2 - 1.4', 'zo + 29'], [44, 14], 1, 'lit', { n: 10, r: 0.3 }),
    box('plafondplaat', [-200, 200], [-156, 156], ['zo + 86 + hs', 'zo + 90 + hs'], RVS),
  ], { types: [[1000, 600], [1000, 1000], [1400, 700]].map(([b, l]) => type(`Afzuigkap eiland ${b} x ${l}`, `Island hood ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'wasemkap', 'eilandkap'], `${b}x${l}`)) }),
];

// --- Screens, lockers and furniture ------------------------------------------------------------
const WOOD = 'hout';
const X = ['-b / 2', 'b / 2'];
/** Two seats side by side in a short sofa, three in a long one. */
const NK = 'if(b < 1900, 2, 3)';
/** Like `pad`, but it looks to +y: the back of a screen. */
const rear = (id, [x, y, z], [w, h], t, paint, { n = 24, r = 2, steps = 2 } = {}) => set(`${id}-stand`, { lean: 90, swing: -90, dx: x, dy: y, dz: z },
  loft(id, [ring(0, `(${w}) / 2`, `-(${w}) / 2`, h, n), ...ease(steps).map(([o, u]) => ring(`${t} - ${mm(u * r)}`, `(${w}) / 2 - ${mm(o * r)}`, `${mm(o * r)} - (${w}) / 2`, `${h} - ${mm(2 * o * r)}`, n))], paint));
/**
 * A shell of thickness t that is drawn out along a line in y and z, as the seat and back of a chair in one.
 * Each corner has y as a part of l, z as a part of the height over the seat, a shift dz and a width; [l, h] are the sizes for its slope.
 */
const curved = (id, corners, [l, high], [L0, H0], t, z0, paint, { n = 7, steps = 2 } = {}) => {
  const flat = corners.map(([y, k, dz]) => [y * L0, k * H0 + dz]);
  const rows = corners.map(([y, k, dz, w], i) => {
    const [p, q] = [flat[Math.max(0, i - 1)], flat[Math.min(corners.length - 1, i + 1)]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ny, nz] = [(-(q[1] - p[1]) / len) * t / 2, ((q[0] - p[0]) / len) * t / 2];
    const at = (s) => [`${y} * ${l} + ${mm(-s * ny)}`, `${z0} + ${k} * (${high}) + ${mm(dz - s * nz)}`];
    const [back, front] = [at(1), at(-1)];
    return ring([back[1], front[1]], back[0], front[0], w, n);
  });
  return loft(id, flowing([Object.assign(rows[0], { edge: true }), ...rows.slice(1, -1), Object.assign(rows.at(-1), { edge: true })], steps), paint);
};
/** A cushion that swells: its edges are drawn in and its middle is full. */
const plump = (id, w, [back, front], [z0, z1], paint, { n = 7, x = 0, lean = 0, puff = 14 } = {}) => {
  const at = (k, o) => ring([`${z0} + ${k} * ((${z1}) - (${z0}))`, `${z0} + ${k} * ((${z1}) - (${z0}))`], `${back} + ${mm(lean * k)} - ${o}`, `${front} + ${mm(lean * k)} + ${o}`, `${w} - ${2 * o}`, n, n, x);
  return loft(id, [at(0, 3 * puff), at(0.05, 1.4 * puff), at(0.18, 0.4 * puff), at(0.4, 0), at(0.6, 0), at(0.82, 0.4 * puff), at(0.95, 1.4 * puff), at(1, 3 * puff)], paint);
};
const keys = (id, [w, d], [x, y, z], [nx, ny], h = 2) => set(id, { countX: nx, stepX: `(${w}) / ${nx}`, countY: ny, stepY: `(${d}) / ${ny}`, dx: `${x} - (${w}) / 2 + (${w}) / ${2 * nx}`, dy: `${y} - (${d}) / 2 + (${d}) / ${2 * ny}`, dz: z }, box(`${id}-toets`, [`-0.42 * (${w}) / ${nx}`, `0.42 * (${w}) / ${nx}`], [`-0.42 * (${d}) / ${ny}`, `0.42 * (${d}) / ${ny}`], [0, h], 'dark'));
const SCREENS = [
  renewed('beeldscherm', [
    pillow('voet', '0.4 * b', [-20, -210], [2, 11], 'coated', { n: 9, r: 3 }), both((s, i) => both((q, k) => post(`voetdop-${2 * i + k + 1}`, [[0, 0], [0, 9], [3, 9], [3, 0]], 'rubber', { dx: `${s} * 0.15 * b`, dy: `${q} * 70 - 115` }))), sideways('steun', [[[-78, 9], [-30, 9], [-36, 'h - 0.29 * b + 60'], [-58, 'h - 0.29 * b + 60']]], -34, 68, 'coated'),
    node('scharnier', 'turn', { section: [[-42, 0], [-42, 15], [-40, 17], [40, 17], [42, 15], [42, 0]], dy: -62, dz: 'h - 0.29 * b' }, { material: 'dark' }), rear('koppelplaat', [0, -76, 'h - 0.29 * b'], [110, 110], 10, 'dark', { n: 8, r: 2 }),
    pad('kast', [0, -92, 'h - 0.29 * b'], ['b', '0.58 * b'], 16, 'black', { n: 70, r: 1.5 }), rear('kastrug', [0, -92.5, 'h - 0.29 * b'], ['0.72 * b', '0.36 * b'], 18, 'black', { n: 9, r: 9, steps: 3 }), pad('beeld', [0, -107.4, 'h - 0.29 * b + 5'], ['b - 14', '0.58 * b - 26'], 1.2, 'pane', { n: 110, r: 0.3 }), pad('merkstrip', [0, -107.4, 'h - 0.58 * b + 8'], [40, 4], 1, 'steel', { n: 6, r: 0.3 }), button('aanlampje', ['b / 2 - 22', -107.6, 'h - 0.58 * b + 8'], 2, 1, 'lit', 0.3), [0, 1, 2, 3].map((i) => box(`knop-${i + 1}`, [`b / 2 - ${62 + 16 * i}`, `b / 2 - ${52 + 16 * i}`], [-103, -97], ['h - 0.58 * b - 1.5', 'h - 0.58 * b + 1'], 'dark')),
    when('bediening', 'tm', loft('toetsenbord', [ring([3, 1], -310, -440, 436, 24), ring([20, 11], -308, -442, 440, 24), ring([22, 13], -311, -439, 434, 24)], 'black'), set('toetsvlak', { dy: -375, dz: 17 }, keys('letters', [330, 110], [-46, 0, -2], [15, 6], 5), keys('cijfers', [76, 110], [172, 0, -2], [4, 6], 5)), loft('muis', [ring(1, -330, -440, 60, 2.6, 2.4, 300), ring(10, -326, -444, 64, 2.6, 2.4, 300), ring([28, 20], -328, -442, 60, 2.6, 2.4, 300), ring([36, 27], -345, -425, 42, 2.4, 2.4, 300)], 'black'), node('muiswiel', 'turn', { section: [[-4, 0], [-4, 10], [4, 10], [4, 0]], dx: 300, dy: -418, dz: 24 }, { material: 'grey' })),
  ], { parameters: [no('tm', 'tm', 'Toetsenbord en muis', 'Keyboard and mouse')], types: [[490, 440], [930, 680]].map(([b, h]) => type(`Beeldscherm ${b} x ${h}`, `Monitor ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'monitor', 'werkplek'], `${b}x${h}`)) }),
  renewed('laptop', [
    pillow('romp', 'b', [0, '-d'], [1.5, 'h'], 'alu', { n: 44, r: 1.5, low: 4 }), both((s, i) => both((q, k) => post(`voetdop-${2 * i + k + 1}`, [[0, 0], [0, 7], [3, 7], [3, 0]], 'rubber', { dx: `${s} * (b / 2 - 28)`, dy: `${q} * (d / 2 - 24) - d / 2` }))),
    pillow('toetsenveld', 'b - 44', [-24, '-0.56 * d'], ['h - 1', 'h + 0.3'], 'dark', { n: 40, r: 0, low: 0 }), keys('toetsen', ['b - 52', '0.448 * d - 25.6'], [0, '-0.224 * d - 15.2', 'h'], [14, 4], 1.6), both((s, i) => keys(`onderrij-${i + 1}`, ['(b - 52) * 2 / 7', '0.112 * d - 6.4'], [`${s} * (b - 52) * 5 / 14`, '-0.504 * d - 2.4 + 0.4', 'h'], [4, 1], 1.6)), box('spatiebalk', ['-0.206 * (b - 52)', '0.206 * (b - 52)'], ['-0.551 * d + 1', '-0.457 * d - 5'], ['h', 'h + 1.6'], 'dark'), pillow('muisvlak', '0.36 * b', ['-0.61 * d', '10 - d'], ['h - 1', 'h + 0.5'], 'steel', { n: 26, r: 0, low: 0 }),
    both((s, i) => set(`poorten-${i + 1}`, { countY: 3, stepY: 22, dx: `${s} * (b / 2 - 0.75)`, dy: -86 }, box(`poort-${i + 1}`, [-0.8, 0.8], [0, 13], ['0.45 * h', '0.45 * h + 4.5'], 'black'))), node('scharnier', 'turn', { section: [['24 - 0.5 * b', 0], ['24 - 0.5 * b', 4.5], ['0.5 * b - 24', 4.5], ['0.5 * b - 24', 0]], dy: 3, dz: 'h - 1' }, { material: 'dark' }),
    falling('scherm', [0, 'h + 1'], '90 - a', pad('schermdeksel', [0, 7, 'd / 2 + 0.5'], ['b', 'd - 1'], 6, 'alu', { n: 60, r: 0.8 }), pad('schermrand', [0, 1.4, 'd / 2 + 0.5'], ['b - 3', 'd - 4'], 1.2, 'black', { n: 60, r: 0.4 }), pad('beeld', [0, 0.4, 'd / 2 + 5'], ['b - 16', 'd - 26'], 0.6, 'pane', { n: 90, r: 0.2 }), stud('camera', [0, 0.4, 'd - 5'], [[0, 0], [0, 1.6], [0.6, 1.6], [0.6, 0]], 'grey')),
  ], { types: [[325, 225, 17], [400, 270, 22]].map(([b, d, h]) => type(`Laptop ${b} x ${d} x ${h}`, `Laptop ${b} x ${d} x ${h}`, { b, d, h }, [`${b}x${d}x${h}`, 'notebook', 'werkplek'], `${b}x${d}x${h}`)) }),
  renewed('televisie', [
    set('ophanging-plaats', { dz: 'zo + h / 2' }, box('ophanging', [-215, 215], [-4, 0], [-60, 60], 'coated'), both((s, i) => [box(`rail-${i + 1}`, [-215, 215], [-14, -4], [`${s} * 48 - 8`, `${s} * 48 + 8`], 'coated'), box(`arm-${i + 1}`, [`${s} * 150 - 14`, `${s} * 150 + 14`], ['46 - l', -14], [-150, 100], 'coated')])),
    pad('behuizing', [0, '34 - l', 'zo + h / 2'], ['b', 'h'], 33, 'black', { n: 110, r: 1.5 }), rear('rugkap', [0, '33 - l', 'zo + 0.34 * h'], ['0.8 * b', '0.54 * h'], 26, 'dark', { n: 16, r: 10, steps: 3 }), pad('beeld', [0, '1.2 - l', 'zo + h / 2 + 5'], ['b - 16', 'h - 26'], 1.4, 'pane', { n: 160, r: 0.3 }), pad('merkstrip', [0, '1.2 - l', 'zo + 9'], [54, 5], 1.2, 'steel', { n: 6, r: 0.3 }), pillow('ontvanger', 46, ['20 - l', '4 - l'], ['zo - 5', 'zo + 2'], 'dark', { n: 6, r: 0, low: 2 }),
    set('luchtgaten', { countX: 24, stepX: '0.5 * b / 23', dx: '-0.25 * b', dy: '59 - l', dz: 'zo + 0.52 * h' }, box('luchtgat', [-3, 3], [-1, 0.6], [0, 26], 'black')),
    when('poten', 'vo', both((s, i) => rods(`poot-${i + 1}`, [[[`${s} * 0.36 * b`, '18 - l', 'zo + 4'], [`${s} * 0.36 * b`, '-l - 95', 'zo - 62']], [[`${s} * 0.36 * b`, '18 - l', 'zo + 4'], [`${s} * 0.36 * b`, '125 - l', 'zo - 62']]], 16, 'coated', 12)), both((s, i) => [-95, 125].map((y, k) => post(`potdop-${2 * i + k + 1}`, [['zo - 70', 0], ['zo - 70', 11], ['zo - 58', 11], ['zo - 58', 0]], 'rubber', { dx: `${s} * 0.36 * b`, dy: `${y} - l` })))),
  ], { parameters: [no('vo', 'vo', 'Op poten in plaats van aan de wand', 'On feet instead of on the wall')], types: [[32, 725, 430], [40, 900, 520], [75, 1675, 960], [85, 1900, 1090]].map(([i, b, h]) => type(`Televisie ${i} inch`, `Television ${i} inch`, { b, h, l: 80 }, [`${i}"`, 'tv', 'beeldscherm'], `${i}`)) }),
  renewed('projector', [
    post('plafondplaat', [[-12, 0], [-12, 60], [-9, 70], [-4, 75], [0, 75], [0, 0]], 'white'), [45, 135, 225, 315].map((deg, i) => post(`plaatschroef-${i + 1}`, [[-14, 0], [-14, 4], [-11.6, 5], [-9, 5], [-9, 0]], 'steel', { dx: mm(56 * Math.cos((deg * Math.PI) / 180)), dy: mm(56 * Math.sin((deg * Math.PI) / 180)) })), post('stang', [['-0.55 * ls - 12', 0], ['-0.55 * ls - 12', 20], [-10, 20], [-10, 0]], 'white'), post('stang-onder', [['-ls', 0], ['-ls', 15], ['-0.5 * ls', 15], ['-0.5 * ls', 0]], 'white'), post('klemring', [['-0.55 * ls - 18', 0], ['-0.55 * ls - 18', 24], ['-0.55 * ls - 2', 24], ['-0.55 * ls - 2', 0]], 'pale'), stud('klemknop', [0, -22, '-0.55 * ls - 10'], [[0, 0], [0, 6], [6, 6], [6, 11], [16, 11], [17, 0]], 'dark'),
    pillow('beugelplaat', '0.44 * b', ['0.24 * d', '-0.24 * d'], ['-ls - 6', '-ls'], 'white', { n: 8, r: 1.5 }), set('kast-plaats', { dz: '-ls - h' }, pillow('projector', 'b', ['d / 2', '-d / 2'], [0, 'h - 8'], 'white', { n: 9, r: 12, low: 9 }), pillow('beugelvoet', '0.3 * b', ['0.14 * d', '-0.14 * d'], ['h - 9', 'h - 5'], 'pale', { n: 8, r: 0, low: 0 }),
      stud('lensrand', ['0.2 * b', '5 - d / 2', '0.47 * h'], [[-6, 0], [-6, '0.40 * h'], [2, '0.40 * h'], [6, '0.36 * h'], [6, 0]], 'dark'), knob('lens', [['-d / 2 - 25', 0], ['-d / 2 - 25', '0.24 * h'], ['-d / 2 - 26', '0.26 * h'], ['-d / 2 - 26', '0.30 * h'], ['-d / 2 - 8', '0.31 * h'], ['-d / 2 - 6', '0.33 * h'], ['20 - d / 2', '0.33 * h'], ['20 - d / 2', 0]], 'black', { dx: '0.2 * b', dz: '0.47 * h' }), stud('lensglas', ['0.2 * b', '-d / 2 - 24.6', '0.47 * h'], [[0, 0], [0, '0.22 * h'], [1.4, '0.18 * h'], [3, '0.08 * h'], [3.2, 0]], 'pane'),
      set('voorrooster', { countX: 9, stepX: '0.032 * b', dx: '-0.36 * b', dy: '-d / 2 - 0.6' }, box('voorsleuf', ['-0.009 * b', '0.009 * b'], [0, 6], ['0.24 * h', '0.68 * h'], 'dark')), both((s, i) => set(`zijrooster-${i + 1}`, { countY: 12, stepY: '0.045 * d', dx: `${s} * (b / 2 - 0.9)`, dy: '-0.25 * d' }, box(`zijsleuf-${i + 1}`, [-1, 1], ['-0.012 * d', '0.012 * d'], ['0.24 * h', '0.68 * h'], 'dark'))),
      set('knoppen', { countX: 5, stepX: 16, dx: '-0.38 * b', dy: '0.36 * d', dz: 'h - 8.4' }, post('knop', [[0, 0], [0, 5], [2, 5], [2, 0]], 'grey'))),
  ]),
  renewed('projectiescherm', [
    set('koker-plaats', { lean: -90 }, loft('koker', [['-(b / 2 + 60)', 4], ['-(b / 2 + 58)', 0], ['b / 2 + 58', 0], ['b / 2 + 60', 4]].map(([z, o]) => ring(z, `-3 - ${o}`, `-107 + ${o}`, `104 - ${2 * o}`, 6, 6, 55)), 'white')), both((s, i) => set(`eindkap-${i + 1}-plaats`, { lean: -90 }, loft(`eindkap-${i + 1}`, (s > 0 ? [['b / 2 + 56', 0], ['b / 2 + 66', 0], ['b / 2 + 70', 5]] : [['-(b / 2 + 70)', 5], ['-(b / 2 + 66)', 0], ['-(b / 2 + 56)', 0]]).map(([z, o]) => ring(z, `-${o}`, `-110 + ${o}`, `110 - ${2 * o}`, 6, 6, 55)), 'pale'))),
    both((s, i) => box(`beugel-${i + 1}`, [`${s} * 0.4 * b - 20`, `${s} * 0.4 * b + 20`], [-40, 0], [-4, 0], 'zinc')), box('sleuf', X, [-66, -47], [-110.6, -107], 'black'),
    box('doek', X, [-58, -56.5], ['-110 - h * u / 100', -108], 'black'), box('beeldvlak', ['40 - b / 2', 'b / 2 - 40'], [-58.4, -57.9], ['-70 - h * u / 100', -108], 'white'), set('rand-plaats', { dy: -57, dz: '-125 - h * u / 100', lean: -90 }, loft('rand', [ring('-b / 2 - 12', 9, -9, 26, 5), ring('4 - b / 2 - 12', 12, -12, 32, 5), ring('b / 2 + 8', 12, -12, 32, 5), ring('b / 2 + 12', 9, -9, 26, 5)], 'black')), bar('trekbeugel', [[-32, '-140 - h * u / 100'], [-32, '-168 - h * u / 100'], [32, '-168 - h * u / 100'], [32, '-140 - h * u / 100']], 6, 'steel', { r: 12, dy: -57 }),
  ], { note: 'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.' }),
];
const HIGH = '(h - 110) / m';
const tint = (list, parts, [dutch, english], values, aliases, id) => list.map(([nl, en, c]) => ({ ...type(`${dutch}, ${nl}`, `${english}, ${en}`, values, [...aliases, nl], `${id}-${nl.replaceAll(' ', '-')}`), colours: Object.fromEntries(parts.map((p) => [p, c])) }));
const SEATING = [
  renewed('lockerkast', [
    walls('romp', 'b', [0, '20 - d'], [100, 'h'], 12, 'pale'), box('romp-bodem', ['12 - b / 2', 'b / 2 - 12'], ['22 - d', -12], [100, 112], 'pale'), box('romp-dak', ['12 - b / 2', 'b / 2 - 12'], ['20 - d', -12], ['h - 12', 'h'], 'pale'), box('binnenkant', ['12 - b / 2', 'b / 2 - 12'], ['30 - d', -12], [112, 'h - 12'], 'grey'), set('stijlen', { countX: 'n + 1', stepX: '(b - 20) / n', dx: '10 - b / 2' }, box('stijl', [-10, 10], ['19.5 - d', '32 - d'], [100, 'h'], 'pale')),
    unless('plintvoet', 'pt', box('plint', ['20 - b / 2', 'b / 2 - 20'], ['50 - d', -20], [0, 100], 'dark')), when('potenvoet', 'pt', both((s, i) => ['45 - d', -25].map((y, k) => box(`poot-${2 * i + k + 1}`, [`${s} * (b / 2 - 25) - 15`, `${s} * (b / 2 - 25) + 15`], [`${y} - 15`, `${y} + 15`], [6, 100], 'dark'))), both((s, i) => ['45 - d', -25].map((y, k) => post(`stelvoet-${2 * i + k + 1}`, [[0, 0], [0, 16], [6, 16], [6, 0]], 'black', { dx: `${s} * (b / 2 - 25)`, dy: y })))),
    set('deuren', { countX: 'n', stepX: 'b / n', dx: 'b / n / 2 - b / 2', countZ: 'm', stepZ: HIGH, dz: 105 }, facing('deur', [rounded('b / n - 8', `${HIGH} - 8`, 3).map(([x, z]) => [x, `${HIGH} / 2 + ${z}`])], '1.5 - d', 18, 'blue'), facing('deurpaneel', [rounded('b / n - 44', `${HIGH} - 44`, 6).map(([x, z]) => [x, `${HIGH} / 2 + ${z}`])], '-d', 3, 'blue'),
      set('luchtsleuven', { countZ: 4, stepZ: 13, dz: `${HIGH} - 82` }, box('luchtsleuf', ['-0.24 * b / n', '0.24 * b / n'], ['-d - 0.8', '1 - d'], [0, 4], 'black')), box('naamplaat', [-28, 28], ['-d - 1', '1 - d'], [`${HIGH} - 122`, `${HIGH} - 102`], 'white'), box('naamplaatrand', [-31, 31], ['-d - 0.6', '1 - d'], [`${HIGH} - 125`, `${HIGH} - 99`], 'steel'),
      node('slot', 'turn', { section: [['-d - 18', 0], ['-d - 18', 9], ['-d - 16', 11], ['-d - 7', 12], ['-d - 6', 17], ['-d - 1', 17], ['-d', 0]], sides: 14, dx: 'b / n / 2 - 38', dz: `${HIGH} / 2` }, { material: 'chrome', axis: 'y' }), box('sleutelgat', ['b / n / 2 - 39', 'b / n / 2 - 37'], ['-d - 18.6', '-d - 17'], [`${HIGH} / 2 - 5`, `${HIGH} / 2 + 5`], 'black'),
      [0.14, 0.86].map((k, i) => box(`scharnier-${i + 1}`, ['2 - b / n / 2', '7 - b / n / 2'], ['4 - d', '18 - d'], [`${k} * ${HIGH} - 16`, `${k} * ${HIGH} + 16`], 'zinc'))),
    when('schuindak', 'sd', sideways('dakkap', [[['20 - d', 'h'], [0, 'h'], [0, 'h + 0.36 * d'], [-24, 'h + 0.36 * d'], ['20 - d', 'h + 14']]], '-b / 2', 'b', 'pale')),
  ], { parameters: [no('pt', 'pt', 'Op poten in plaats van een plint', 'On legs instead of a plinth'), no('sd', 'sd', 'Schuin dak', 'Sloping top')] }),

  renewed('prullenbak', [
    post('voet', [[0, 0], [0, '0.42 * d'], [6, '0.44 * d'], [22, '0.44 * d'], [26, '0.42 * d'], [40, '0.42 * d'], [40, 0]], 'black'), post('bak', [[36, 0], [36, 'd / 2 - 12'], [40, 'd / 2 - 8'], [50, 'd / 2 - 7'], [54, 'd / 2 - 9'], ['0.12 * h', 'd / 2 - 9'], ['0.12 * h + 6', 'd / 2 - 6'], ['0.12 * h + 14', 'd / 2 - 6'], ['0.12 * h + 20', 'd / 2 - 9'], ['0.70 * h', 'd / 2 - 7'], ['0.70 * h + 6', 'd / 2 - 4'], ['0.70 * h + 14', 'd / 2 - 4'], ['0.70 * h + 20', 'd / 2 - 7'], ['0.775 * h', 'd / 2 - 7'], ['0.775 * h', 0]], 'moss'),
    post('zakrand', [['0.765 * h', 'd / 2 - 9'], ['0.755 * h', 'd / 2 - 4'], ['0.78 * h', 'd / 2 - 3'], ['0.785 * h', 'd / 2 - 9']].reverse(), 'black'), post('deksel', [['0.78 * h', 0], ['0.78 * h', 'd / 2 - 1'], ['0.783 * h', 'd / 2'], ['0.80 * h', 'd / 2'], ['0.804 * h', 'd / 2 - 3'], ['0.84 * h', 'd / 2 - 3'], ['0.875 * h', '0.47 * d'], ['0.915 * h', '0.41 * d'], ['0.95 * h', '0.325 * d'], ['0.978 * h', '0.22 * d'], ['0.994 * h', '0.11 * d'], ['h', 0]], 'dark'),
    pad('inworpkap', [0, '-0.2 * d', '0.878 * h'], ['0.62 * d', '0.125 * h'], '0.292 * d', 'dark', { n: 9, r: 4, steps: 3 }), pad('opening', [0, '-0.48 * d', '0.878 * h'], ['0.54 * d', '0.098 * h'], '0.013 * d', 'black', { n: 8, r: 0.6 }), set('klepplaats', { dy: '-0.488 * d', dz: '0.922 * h' }, falling('klepscharnier', [0, 0], '0 - ko', pad('klep', [0, 0, '-0.044 * h'], ['0.52 * d', '0.088 * h'], 4, 'coated', { n: 8, r: 1.2 }), pad('klepgreep', [0, -3.4, '-0.072 * h'], ['0.2 * d', '0.012 * h'], 5, 'steel', { n: 5, r: 1.5 }))),
    both((s, i) => node(`scharnierpen-${i + 1}`, 'turn', { section: [[-5, 0], [-5, 6], [5, 6], [5, 0]], dx: `${s} * 0.27 * d`, dy: '-0.486 * d', dz: '0.922 * h' }, { material: 'steel' })),
  ], { parameters: [slope('ko', 'α', 'Klep open', 'Flap open', 0, 0, 60)], note: `${SHAPE} De maten zijn overgenomen. De kleuren zijn een voorbeeld.`, types: tint([['rvs', 'stainless steel', [0.72, 0.73, 0.75, 0.3]], ['zwart', 'black', [0.08, 0.08, 0.09, 0.45]], ['blauw, papier', 'blue, paper', [0.1, 0.27, 0.5, 0.45]], ['oranje, plastic', 'orange, plastic', [0.9, 0.4, 0.07, 0.45]]].map(([nl, en, c]) => [nl.replace(', ', ' '), en.replace(', ', ' '), c]), ['bak'], ['Prullenbak Ø440 x 955', 'Litter bin Ø440 x 955'], { d: 440, h: 955 }, ['Ø440', 'afvalbak'], 'd440') }),

  renewed('tafel-rond', [
    post('blad', [['h - 24', 0], ['h - 24', 'd / 2 - 22'], ['h - 14', 'd / 2 - 5'], ['h - 11', 'd / 2 - 1.5'], ['h - 7', 'd / 2'], ['h - 4', 'd / 2 - 0.6'], ['h - 1.2', 'd / 2 - 2.6'], ['h', 'd / 2 - 6'], ['h', 0]], WOOD),
    post('poot', [[4, 0], [4, '0.305 * d'], [6, '0.31 * d'], [9, '0.31 * d'], [12, '0.30 * d'], [16, '0.22 * d'], [22, '0.12 * d'], [32, 46], [44, 38], [60, 36], ['h - 90', 34], ['h - 86', 40], ['h - 74', 40], ['h - 70', 36], ['h - 34', 36], ['h - 34', 0]], 'dark'), post('onderrand', [[0, 0], [0, '0.29 * d'], [4, '0.29 * d'], [4, 0]], 'black'),
    set('kruis', {}, ...[45, -45].map((deg, i) => set(`kruisarm-${i + 1}-stand`, { swing: deg }, pillow(`kruisarm-${i + 1}`, '0.58 * d', [22, -22], ['h - 40', 'h - 24'], 'dark', { n: 14, r: 0, low: 5 })))), [45, 135, 225, 315].map((deg, i) => post(`schroef-${i + 1}`, [['h - 43', 0], ['h - 43', 5], ['h - 40', 7], ['h - 38', 7], ['h - 38', 0]], 'steel', { dx: `${mm(0.26 * Math.cos((deg * Math.PI) / 180))} * d`, dy: `${mm(0.26 * Math.sin((deg * Math.PI) / 180))} * d` })),
  ], { note: `${SERIES} De kleuren zijn een voorbeeld.`, types: [[600, 740], [700, 740], [900, 740], [1100, 740]].map(([d, h]) => type(`Ronde tafel Ø${d} x ${h}`, `Round table Ø${d} x ${h}`, { d, h }, [`Ø${d}`, 'bistrotafel'], `d${d}`)).concat([[800, 1100]].map(([d, h]) => type(`Statafel Ø${d} x ${h}`, `Bar table Ø${d} x ${h}`, { d, h }, [`Ø${d}`, 'statafel', 'hoge tafel'], `d${d}-h${h}`))) }),

  renewed('stoel', [
    curved('kuip', [[-0.985, 0, -40, '0.70 * b'], [-0.972, 0, -20, '0.80 * b'], [-0.93, 0, -8, '0.86 * b'], [-0.85, 0, -5, '0.89 * b'], [-0.62, 0, -5, 'b - 32'], [-0.4, 0, -4.5, 'b - 38'], [-0.25, 0, -2, '0.86 * b'], [-0.165, 0.02, 4, '0.80 * b'], [-0.122, 0.07, 6, '0.78 * b'], [-0.1, 0.16, 6, '0.80 * b'], [-0.072, 0.4, 0, '0.97 * b'], [-0.046, 0.66, 0, 'b'], [-0.028, 0.86, 0, '0.945 * b'], [-0.021, 0.95, 0, '0.84 * b'], [-0.018, 0.985, 0, '0.68 * b'], [-0.0165, 1, 4, '0.44 * b']], ['l', 'h - zz'], [500, 487], 11, 'zz - 4', 'orange'),
    rods('frame', [[['-0.33 * b', '-0.80 * l', 'zz - 24'], ['0.33 * b', '-0.80 * l', 'zz - 24']], [['-0.33 * b', '-0.26 * l', 'zz - 24'], ['0.33 * b', '-0.26 * l', 'zz - 24']], ...[-1, 1].map((s) => [[`${s} * 0.30 * b`, '-0.83 * l', 'zz - 24'], [`${s} * 0.30 * b`, '-0.23 * l', 'zz - 24']])], 14, 'dark', 12), both((s, i) => both((q, k) => pillow(`steunblok-${2 * i + k + 1}`, 34, [`${q} * 0.27 * l - 0.53 * l + 20`, `${q} * 0.27 * l - 0.53 * l - 20`], ['zz - 32', 'zz - 11'], 'dark', { n: 5, r: 0, low: 4, x: `${s} * 0.30 * b` }))),
    rods('poot', [-1, 1].flatMap((s) => [['-0.79 * l', '-0.93 * l'], ['-0.27 * l', '-0.06 * l']].map(([y0, y1]) => [[`${s} * 0.32 * b`, y0, 'zz - 16'], [`${s} * 0.44 * b`, y1, 6]])), 20, 'dark', 16), both((s, i) => ['-0.93 * l', '-0.06 * l'].map((y, k) => post(`pootdop-${2 * i + k + 1}`, [[0, 0], [0, 12], [4, 13.5], [26, 12.5], [26, 0]], 'black', { dx: `${s} * 0.44 * b`, dy: y }))),
    when('zitkussen', 'kz', pillow('kussen', '0.78 * b', ['-0.24 * l', '-0.92 * l'], ['zz - 8', 'zz + 26'], 'cloth', { n: 5, r: 14, low: 4 })), when('armleuningen', 'al', both((s, i) => set(`armplaats-${i + 1}`, { dx: `${s} * 0.485 * b` }, bar(`armbeugel-${i + 1}`, [['-0.26 * l', 'zz - 34'], ['-0.26 * l', 'zz + 200'], ['-0.80 * l', 'zz + 200'], ['-0.80 * l', 'zz - 34']], 20, 'dark', { out: true, r: 45 }), pillow(`armlegger-${i + 1}`, 42, ['-0.30 * l', '-0.76 * l'], ['zz + 206', 'zz + 226'], 'black', { n: 4, r: 7, low: 3 }))), rods('armdrager', ['-0.26 * l', '-0.80 * l'].map((y) => [['-0.495 * b', y, 'zz - 26'], ['0.495 * b', y, 'zz - 26']]), 16, 'dark', 12)),
  ], { parameters: [no('kz', 'kz', 'Zitkussen', 'Seat cushion'), no('al', 'al', 'Armleuningen', 'Armrests')], note: `${SHAPE} De maten zijn overgenomen. De kleuren zijn een voorbeeld.`, types: tint([['wit', 'white', [0.9, 0.9, 0.89, 0.45]], ['zwart', 'black', [0.06, 0.06, 0.065, 0.5]], ['groen', 'green', [0.32, 0.42, 0.3, 0.5]], ['hout', 'wood', [0.66, 0.49, 0.3, 0.6]]], ['kuip'], ['Stoel 550 x 500 x 942', 'Chair 550 x 500 x 942'], { b: 550, l: 500, h: 942 }, ['550x500x942', 'eetkamerstoel'], '550x500x942') }),

  renewed('bureau', [
    pillow('blad', 'b', [0, '-l'], ['h - 25', 'h'], BOARD, { n: 90, r: 2 }), both((s, i) => set(`onderstel-${i + 1}`, { dx: `${s} * (b / 2 - 90)` }, pillow(`poot-${i + 1}`, 62, ['40 - l / 2', '-l / 2 - 40'], [24, 'h - 52'], 'coated', { n: 14, r: 0, low: 0 }), loft(`voet-${i + 1}`, [ring(8, -44, '44 - l', 66, 30, 30), ring(11, -40, '40 - l', 72, 30, 30), ring(22, -40, '40 - l', 72, 30, 30), ring(34, '-l / 2 + 60', '-l / 2 - 60', 70, 12), ring(35, '-l / 2 + 50', '-l / 2 - 50', 64, 12)], 'coated'), [-62, '62 - l'].map((y, k) => post(`stelvoet-${2 * i + k + 1}`, [[0, 0], [0, 19], [4, 20], [8, 18], [9, 6], [14, 6], [14, 0]], 'black', { dy: y })), box(`drager-${i + 1}`, [-30, 30], ['60 - l', -60], ['h - 55', 'h - 25'], 'coated'))),
    both((q, i) => box(`dwarsbalk-${i + 1}`, ['120 - b / 2', 'b / 2 - 120'], [`${q} * 70 - l / 2 - 20`, `${q} * 70 - l / 2 + 20`], ['h - 65', 'h - 25'], 'coated')), upright('kabelgoot-vorm-plaat', [[['210 - b / 2', '-l / 2 - 48'], ['b / 2 - 210', '-l / 2 - 48'], ['b / 2 - 210', '-l / 2 + 48'], ['210 - b / 2', '-l / 2 + 48']]], 'h - 122', 1.5, 'zinc'), both((q, i) => box(`kabelgootwand-${i + 1}`, ['210 - b / 2', 'b / 2 - 210'], [`${q} * 48 - l / 2 - 1`, `${q} * 48 - l / 2 + 1`], ['h - 122', 'h - 25'], 'zinc')),
    post('kabeldoorvoer', [['h - 26', 32], ['h - 26', 36], ['h - 1', 36], ['h - 1', 40], ['h + 0.6', 40], ['h + 2', 38], ['h + 2', 32]], 'black', { dy: -80 }), post('doorvoerdeksel', [['h - 6', 0], ['h - 6', 31.5], ['h + 1.2', 31.5], ['h + 1.2', 0]], 'dark', { dy: -80 }), box('doorvoersleuf', [-9, 9], [-54, -44], ['h + 0.6', 'h + 1.8'], 'black'),
    when('schaamplaat', 'sp', pillow('frontplaat', 'b - 260', [-72, -90], ['h - 420', 'h - 30'], 'pale', { n: 60, r: 0, low: 2 })),
    when('ladeblok', 'lb', set('blok', { dx: 'b / 2 - 350' }, cabinet('blokkast', 420, [-40, '80 - l'], [50, 'h - 140'], 14, 'pale'), range(3).map((i) => [pad(`blokfront-${i + 1}`, [0, '80 - l', `50 + (h - 190) * ${mm((i + 0.5) / 3)}`], [416, '(h - 190) / 3 - 4'], 18, 'white', { n: 60, r: 1.5 }), pad(`blokgreep-${i + 1}`, [0, '63 - l', `50 + (h - 190) * ${mm((i + 1) / 3)} - 24`], [130, 12], 10, 'steel', { n: 8, r: 3 })]), both((s, i) => ['110 - l', -80].map((y, k) => node(`blokwiel-${2 * i + k + 1}`, 'turn', { section: [[-12, 0], [-12, 22], [-10, 24], [10, 24], [12, 22], [12, 0]], dx: `${s} * 165`, dy: y, dz: 24 }, { material: 'black' }))))),
  ], { parameters: [no('sp', 'sp', 'Plaat aan de achterkant', 'Modesty panel'), no('lb', 'lb', 'Verrijdbaar ladeblok', 'Mobile drawer unit')], types: [[1400, 700, 750], [1400, 800, 750], [1600, 700, 750], [2000, 800, 750], [2000, 1000, 750]].map(([b, l, h]) => type(`Bureau ${b} x ${l} x ${h}`, `Desk ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'werkplek'], `${b}x${l}x${h}`)) }),

  renewed('bureaustoel', [
    loft('zitting', [ring(['zz - 74', 'zz - 78'], '-0.24 * l', '46 - l', '0.62 * b', 4, 3.4), ring(['zz - 66', 'zz - 72'], '-0.21 * l', '28 - l', '0.71 * b', 4, 3.4), ring(['zz - 50', 'zz - 58'], '-0.185 * l', '18 - l', '0.755 * b', 4, 3.4), ring(['zz - 22', 'zz - 36'], '-0.18 * l', '20 - l', '0.76 * b', 4, 3.4), ring(['zz - 6', 'zz - 18'], '-0.195 * l', '34 - l', '0.735 * b', 4, 3.4), ring(['zz', 'zz - 9'], '-0.23 * l', '62 - l', '0.66 * b', 3.6, 3.2)], 'navy'), pillow('zitschaal', '0.6 * b', ['-0.27 * l', '80 - l'], ['zz - 88', 'zz - 70'], 'black', { n: 5, r: 0, low: 8 }),
    pillow('mechaniek', 150, ['-0.36 * l', '-0.66 * l'], ['zz - 118', 'zz - 84'], 'dark', { n: 8, r: 3, low: 8 }), rods('hendel', [[[70, '-0.5 * l', 'zz - 98'], ['0.33 * b', '-0.5 * l', 'zz - 92']]], 9, 'dark', 10), node('hendelknop', 'turn', { section: [['0.33 * b - 6', 0], ['0.33 * b - 6', 8], ['0.33 * b + 30', 9], ['0.33 * b + 34', 0]], dy: '-0.5 * l', dz: 'zz - 92' }, { material: 'black' }),
    curved('rugleuning', [[-0.150, 0, 58, '0.44 * b'], [-0.146, 0.04, 58, '0.54 * b'], [-0.148, 0.12, 50, '0.62 * b'], [-0.158, 0.28, 40, '0.68 * b'], [-0.146, 0.48, 25, '0.69 * b'], [-0.118, 0.72, 10, '0.66 * b'], [-0.090, 0.90, 0, '0.60 * b'], [-0.082, 0.97, 0, '0.52 * b'], [-0.079, 1, 0, '0.38 * b']], ['l', 'h - zz'], [660, 570], 42, 'zz', 'navy', { n: 4 }), curved('rugschaal', [[-0.106, 0.10, 50, '0.30 * b'], [-0.108, 0.26, 40, '0.50 * b'], [-0.100, 0.48, 25, '0.53 * b'], [-0.074, 0.72, 10, '0.50 * b'], [-0.052, 0.86, 0, '0.30 * b']], ['l', 'h - zz'], [660, 570], 16, 'zz', 'dark', { n: 4 }),
    bar('rugsteun', [['-0.45 * l', 'zz - 101'], ['-0.055 * l', 'zz - 101'], ['-0.078 * l', 'zz + 0.42 * (h - zz)']], 34, 'dark', { out: true, r: 55 }), when('hoofdsteun', 'hs', rods('hoofdstang', [-1, 1].map((s) => [[`${s} * 40`, '-0.06 * l', 'h - 80'], [`${s} * 40`, '-0.055 * l', 'h + 90']]), 10, 'chrome', 12), pillow('hoofdkussen', '0.42 * b', ['-0.05 * l', '-0.05 * l - 55'], ['h + 50', 'h + 185'], 'navy', { n: 4, r: 22 })),
    set('voet-plaats', { dy: '-l / 2' }, post('gasveer', [[78, 0], [78, 26], ['0.5 * zz - 40', 26], ['0.5 * zz - 40', 21], ['zz - 150', 21], ['zz - 150', 14], ['zz - 100', 14], ['zz - 100', 0]], 'black'), post('gasveerring', [['0.5 * zz - 46', 26], ['0.5 * zz - 46', 30], ['0.5 * zz - 34', 30], ['0.5 * zz - 34', 22]], 'dark'), post('voetnaaf', [[62, 0], [62, 34], [68, 40], [104, 38], [112, 32], [112, 0]], 'dark'),
      range(5).map((i) => i * 72 + 90).map((deg, i) => set(`voetstand-${i + 1}`, { swing: deg }, set(`voetligging-${i + 1}`, { lean: -90 }, loft(`voetkruis-${i + 1}`, [ring(18, 24, -24, 40, 4, 4, -86), ring(120, 20, -20, 32, 4, 4, -84), ring(270, 15, -15, 22, 4, 4, -74), ring(304, 15, -15, 20, 4, 4, -72), ring(314, 9, -9, 12, 4, 4, -72)], 'dark')),
        set(`wielstand-${i + 1}`, { dx: 300, swing: 40 }, post(`wielpen-${i + 1}`, [[40, 0], [40, 9], [68, 9], [68, 0]], 'steel'), pillow(`wielkap-${i + 1}`, 46, [18, -34], [34, 60], 'black', { n: 3, r: 10, low: 0 }), both((s, k) => node(`wiel-${2 * i + k + 1}`, 'turn', { section: s > 0 ? [[7, 0], [7, 27], [10, 28], [22, 28], [27, 24], [27, 0]] : [[-27, 0], [-27, 24], [-22, 28], [-10, 28], [-7, 27], [-7, 0]], dy: -8, dz: 28 }, { material: 'black' })))))),
    both((s, i) => [bar(`armsteun-${i + 1}`, [[`${s} * 0.18 * b`, 'zz - 80'], [`${s} * (b / 2 - 38)`, 'zz - 80'], [`${s} * (b / 2 - 38)`, 'zz + 120']], 30, 'dark', { r: 40, dy: '-0.47 * l' }), pillow(`armhuls-${i + 1}`, 34, ['-0.47 * l + 26', '-0.47 * l - 26'], ['zz + 60', 'zz + 186'], 'black', { n: 6, r: 2, low: 3, x: `${s} * (b / 2 - 38)` }), pillow(`armlegger-${i + 1}`, 76, ['-0.29 * l', '-0.69 * l'], ['zz + 184', 'zz + 214'], 'black', { n: 4, r: 10, low: 6, x: `${s} * (b / 2 - 38)` })]),
  ], { parameters: [no('hs', 'hs', 'Hoofdsteun', 'Headrest')], note: `${SHAPE} De maten zijn een gangbare keuze. De kleuren zijn een voorbeeld.`, types: tint([['zwart', 'black', [0.06, 0.06, 0.065, 0.9]], ['grijs', 'grey', [0.42, 0.44, 0.47, 0.9]], ['groen', 'green', [0.3, 0.38, 0.28, 0.9]]], ['zitting', 'rugleuning', 'hoofdkussen'], ['Bureaustoel 660 x 660 x 1050', 'Office chair 660 x 660 x 1050'], { b: 660, l: 660, h: 1050 }, ['660x660x1050', 'kantoorstoel', 'draaistoel'], '660x660x1050') }),

  renewed('bank', [
    pillow('onderstel', 'b - 80', [-30, '34 - l'], [70, 205], 'teal', { n: 40, r: 0, low: 8 }), plump('rug', 'b - 40', [0, -210], [150, 'h - 10'], 'teal', { n: 16, puff: 13 }), both((s, i) => [plump(`armleuning-${i + 1}`, 200, [0, '-l'], [95, '0.86 * h'], 'teal', { n: 9, puff: 13, x: `${s} * (b / 2 - 100)` })]),
    set('zitkussens', { countX: NK, stepX: `(b - 400) / ${NK}`, dx: `(b - 400) / ${NK} / 2 - (b - 400) / 2` }, plump('zitkussen', `(b - 404) / ${NK}`, [-200, '6 - l'], [198, 420], 'teal', { n: 11, puff: 16 }),
      loft('rugkussen', [[0, 40], [0.07, 14], [0.22, 3], [0.45, 0], [0.7, 4], [0.88, 16], [1, 44]].map(([k, o]) => ring([`412 + ${k} * (h - 372)`, `404 + ${k} * (h - 372)`], `${mm(-205 + 70 * k)} - ${o * 0.8}`, `${mm(-405 + 90 * k)} + ${o * 0.8}`, `(b - 410) / ${NK} - ${2 * o}`, 7, 7)), 'sand')),
    both((s, i) => [-90, '90 - l'].map((y, k) => post(`poot-${2 * i + k + 1}`, [[0, 0], [0, 13], [3, 15], [60, 24], [72, 25], [72, 0]], 'oak', { dx: `${s} * (b / 2 - 120)`, dy: y }))),
    when('sierkussens', 'sk', both((s, i) => set(`sierkussen-${i + 1}-plaats`, { dx: `${s} * (b / 2 - 440)`, dy: -440, dz: 638, swing: `${s} * -14` }, falling(`sierkussen-${i + 1}-helling`, [0, 0], -16, set(`sierkussen-${i + 1}-stand`, { lean: 90, swing: 90 }, loft(`sierkussen-${i + 1}`, [[0, 70], [8, 36], [28, 10], [60, 0], [80, 0], [112, 10], [132, 36], [140, 70]].map(([z, o]) => ring(z, 218 - o, o - 218, 436 - 2 * o, 5.5)), i ? 'moss' : 'navy')))))),
  ], { parameters: [no('sk', 'sk', 'Sierkussens', 'Scatter cushions')], note: `${SHAPE} De maten zijn overgenomen. De kleuren zijn een voorbeeld.`, types: tint([['grijs', 'grey', [0.42, 0.44, 0.47, 0.95]], ['zand', 'sand', [0.72, 0.65, 0.54, 0.95]], ['donkerblauw', 'dark blue', [0.14, 0.21, 0.33, 0.95]]], ['onderstel', 'rug', 'armleuning', 'zitkussen', 'rugkussen'], ['Bank 2910 x 1040 x 640', 'Sofa 2910 x 1040 x 640'], { b: 2910, l: 1040, h: 640 }, ['2910x1040x640', 'driezitsbank', 'zitbank'], '2910x1040x640') }),
];

export const FAMILIES = tidy([...TILES, ...COOK, ...LAUNDRY, ...COLD, ...CUPBOARDS, ...HOODS, ...SCREENS, ...SEATING]);
/** The codes these components have now; null where the class of the family itself is the closest one. */
export const CODES = Object.fromEntries([
  ['74.11', 'urinoir wastafelkraan douchebak bad bad-vrijstaand bidet drinkfontein'], ['74.13', 'bekersifon hoekstopkraan spiegel-wand'], ['53.21', 'close-in-boiler'],
  ['73.12', 'oven magnetron vaatwasser koelkast-tafelmodel koel-vriescombinatie vriezer koelkast-amerikaans afzuigkap-wand afzuigkap-eiland'], ['73.11', 'keukenonderkast keukenbovenkast keukenladekast keukenkast-hoog keukenhoekkast'],
  ['82.22', 'televisie'], ['82.11', 'prullenbak tafel-rond stoel bureau bureaustoel bank'], [null, 'schaamschot toiletrolhouder zeepdispenser planchet wasmachine wasdroger beeldscherm laptop projector projectiescherm lockerkast'],
].flatMap(([code, ids]) => ids.split(' ').map((id) => [id, code])));
export const ENGLISH = {
  'Een algemene vorm; de vorm van een echt product wijkt af.': 'A general shape; the shape of a real product differs.',
  'De maten zijn een gangbare keuze.': 'The sizes are a common choice.',
  'De hoogten zijn een gangbare keuze.': 'The heights are a common choice.',
  'De maten zijn gangbare maten en geen productreeks.': 'The sizes are common sizes and not a product range.',
  'De reeks maten is een gangbare keuze.': 'The range of sizes is a common choice.',
  'De maten en de bevestiging zijn een gangbare keuze.': 'The sizes and the fixing are a common choice.',
  'De maten zijn overgenomen.': 'The sizes are taken over from the source.',
  'De maten zijn een eigen voorbeeld.': 'The sizes are an example of our own.',
  'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.': 'The sizes are an example of our own; the shape does not stand for an existing product.',
  'De toegevoegde maten zijn een eigen voorbeeld.': 'The added sizes are an example of our own.',
  'De kleuren zijn een voorbeeld.': 'The colours are an example.',
  'De aansluitingen zijn een aanname.': 'The connections are an assumption.',
  'De maat 1525 x 760 is overgenomen.': 'The size 1525 x 760 is taken over from the source.',
  'De maat 360 x 475 x 366 is overgenomen.': 'The size 360 x 475 x 366 is taken over from the source.',
  'De maat 300 x 303 x 300 is overgenomen.': 'The size 300 x 303 x 300 is taken over from the source.',
  'De maat 450 x 600 x 2150 is overgenomen.': 'The size 450 x 600 x 2150 is taken over from the source.',
  'De maat 600 x 340 x 600 is overgenomen.': 'The size 600 x 340 x 600 is taken over from the source.',
  'De maat 500 x 600 is overgenomen.': 'The size 500 x 600 is taken over from the source.',
  'De maat 600 x 600 x 2000 is overgenomen.': 'The size 600 x 600 x 2000 is taken over from the source.',
  'De maat 900 x 900 is overgenomen.': 'The size 900 x 900 is taken over from the source.',
  'De maat 750 x 550 is overgenomen.': 'The size 750 x 550 is taken over from the source.',
  'De maat 1100 x 650 is overgenomen.': 'The size 1100 x 650 is taken over from the source.',
  'Het onderdeel': 'The component',
  'Het soort onderdeel': 'The kind of component',
  'Het onderdeel en de maten': 'The component and the sizes',
  'De buitenmaten': 'The outer sizes',
  'De lengte en de diameters': 'The length and the diameters',
  'De opbouw en de diameter van de afvoer': 'The build-up and the diameter of the drain',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-upgrade-interior.mjs')) writeFamilies(FAMILIES);
