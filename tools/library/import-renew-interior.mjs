// Draws furniture, sanitary ware and shop and sports fittings again with their real parts: panels,
// hinges, handles, feet, taps and traps. Names, sizes and parameters come from the component as it
// was, so that what is already placed keeps working; it only gains parts, parameters and types.
//   node tools/library/import-renew-interior.mjs        (after the importers that it takes from)
// A thing stands with its back at y = 0 and looks to -y; the floor is z = 0. The library shelving
// and the wheeled bin stand with their middle on the origin.
import { box, no, node, slope, tidy, upright, whole, yes } from './climate.mjs';
import { EQUIPMENT } from './import-equipment.mjs';
import { FAMILIES as FITTINGS } from './import-fittings.mjs';
import { FAMILIES as INTERIOR } from './import-interior.mjs';
import { type, writeFamilies } from './import-library-parts.mjs';
import { FAMILIES as SITE } from './import-loose-site.mjs';
import { FAMILIES as FURNITURE } from './import-more-interior.mjs';
import { SANITARY } from './import-sanitary.mjs';
import { FAMILIES as YARD } from './import-yard.mjs';
import { rods } from './machines.mjs';
import { both, four, range, set } from './paints.mjs';
import { bar, facing, knob, loft, post, ring, rounded, sideways } from './shapes.mjs';

const BEFORE = new Map([...SANITARY, ...EQUIPMENT, ...FITTINGS, ...INTERIOR, ...SITE, ...FURNITURE, ...YARD].map((f) => [f.id, f]));

// --- Paints --------------------------------------------------------------------------------------
/** A material, and for a painted part its colour and how much it shines. Bare wood, metal and glass keep the look of their material. */
const PAINTS = {
  oak: ['hout'], beech: ['hout-beuken'], walnut: ['hout-noten'], pine: ['hout-vuren'], ply: ['hout-plaatmateriaal-multiplex'], teak: ['hout-teak'],
  steel: ['staal'], chrome: ['staal-rvs'], zinc: ['staal-thermisch-verzinkt'], alu: ['metaal-aluminium'], brass: ['metaal-messing'], iron: ['staal-gietijzer'], glass: ['glas'],
  coated: ['staal', 0.13, 0.14, 0.155, 0.4], enamel: ['staal', 0.84, 0.86, 0.87, 0.45], cobalt: ['staal', 0.12, 0.33, 0.6, 0.45], pane: ['glas', 0.05, 0.07, 0.09, 0.9], lit: ['glas', 1, 0.96, 0.84, 0.3], china: ['keramiek', 0.96, 0.96, 0.95, 0.85],
  white: ['generiek', 0.94, 0.94, 0.93, 0.5], cream: ['generiek', 0.88, 0.85, 0.78, 0.1], pale: ['generiek', 0.8, 0.81, 0.8, 0.35], grey: ['generiek', 0.5, 0.52, 0.54, 0.35], dark: ['generiek', 0.16, 0.17, 0.19, 0.35], black: ['generiek', 0.045, 0.045, 0.05, 0.4],
  linen: ['generiek', 0.95, 0.94, 0.91, 0.04], cloth: ['generiek', 0.42, 0.46, 0.5, 0.04], sand: ['generiek', 0.74, 0.67, 0.56, 0.05], navy: ['generiek', 0.13, 0.2, 0.33, 0.1], teal: ['generiek', 0.14, 0.4, 0.42, 0.08], moss: ['generiek', 0.33, 0.4, 0.28, 0.08],
  red: ['generiek', 0.72, 0.1, 0.08, 0.45], blue: ['generiek', 0.1, 0.28, 0.55, 0.45], yellow: ['generiek', 0.95, 0.74, 0.15, 0.4], orange: ['generiek', 0.95, 0.42, 0.08, 0.4], board: ['generiek', 0.1, 0.28, 0.18, 0.12], line: ['generiek', 0.55, 0.68, 0.58, 0.05], leaf: ['generiek', 0.1, 0.32, 0.2, 0.35],
  mirror: ['glas', 0.8, 0.88, 0.92, 0.9], rubber: ['epdm', 0.07, 0.07, 0.075, 0.1], stone: ['beton', 0.42, 0.42, 0.41, 0.3], bark: ['hout', 0.24, 0.16, 0.11, 0.05], seam: ['hout', 0.36, 0.25, 0.16, 0.05],
};
/** The nodes with real materials, and the colour of each painted part. */
const dressed = (parts) => {
  const paints = new Map();
  const nodes = parts.flat(9).filter(Boolean).map((n) => {
    const paint = n.inputs.find((i) => i.name === 'material')?.text;
    if (!PAINTS[paint]) return n;
    paints.set(n.id, paint);
    return { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: PAINTS[paint][0] } : i)) };
  });
  const base = (id) => id.replace(/-\d+$/, '');
  const shared = new Map();
  for (const [id, paint] of paints) shared.set(base(id), (shared.get(base(id)) ?? new Set()).add(paint));
  return { nodes, colours: Object.fromEntries([...paints].filter(([, paint]) => PAINTS[paint].length > 1).map(([id, paint]) => [shared.get(base(id)).size > 1 ? id : base(id), PAINTS[paint].slice(1)])) };
};
const FAMILY = [];
/** The component as it was, with other parts; what is added comes after what there was. */
const renewed = (id, parts, { parameters = [], formulas = [], types = [], note, lod = 350 } = {}) => {
  const old = BEFORE.get(id);
  const { nodes, colours } = dressed(parts);
  FAMILY.push({ ...old, lod, nodes, colours, parameters: [...old.parameters, ...parameters], formulas: [...(old.formulas ?? []), ...formulas], types: [...old.types, ...types], note: note ?? old.note });
};
const SHAPE = 'Een algemene vorm; de vorm van een echt product wijkt af.';
const MORE = 'De toegevoegde maten zijn een eigen voorbeeld.';
const TINTS = 'De kleuren zijn een voorbeeld.';

// --- Shapes ----------------------------------------------------------------------------------------
const mm = (v) => Number(v.toFixed(2));
const when = (id, test, ...parts) => set(id, { countX: `if(${test}, 1, 0)` }, ...parts);
const ease = (steps) => range(steps + 1).map((i) => (i * Math.PI) / 2 / steps).map((a) => [1 - Math.cos(a), 1 - Math.sin(a)]);
/** A block of which the corners are those of a superellipse and the edges are rounded with radius r, below with `low`. */
const pillow = (id, w, [back, front], [z0, z1], paint, { n = 14, nf = n, r = 8, x = 0, low = r, steps = 3 } = {}) => {
  const at = (z, o) => ring(z, `${back} - ${mm(o)}`, `${front} + ${mm(o)}`, `${w} - ${mm(2 * o)}`, n, nf, x);
  return loft(id, [...(low ? ease(steps).reverse().map(([o, u]) => at(`${z0} + ${mm(u * low)}`, o * low)) : [at(z0, 0)]), ...(r ? ease(steps).map(([o, u]) => at(`${z1} - ${mm(u * r)}`, o * r)) : [at(z1, 0)])], paint);
};
/** A cushion that swells: its edges are drawn in and its middle is full. */
const plump = (id, w, [back, front], [z0, z1], paint, { n = 7, x = 0, puff = 14 } = {}) => {
  const at = (k, o) => ring(`${z0} + ${k} * ((${z1}) - (${z0}))`, `${back} - ${mm(o)}`, `${front} + ${mm(o)}`, `${w} - ${mm(2 * o)}`, n, n, x);
  return loft(id, [at(0, 3 * puff), at(0.05, 1.4 * puff), at(0.18, 0.4 * puff), at(0.4, 0), at(0.6, 0), at(0.82, 0.4 * puff), at(0.95, 1.4 * puff), at(1, 3 * puff)], paint);
};
/** A panel that stands upright and looks to -y, w x h round (x, z), its back at y and t thick; its corners and front edges are rounded. */
const pad = (id, [x, y, z], [w, h], t, paint, { n = 24, r = 2, steps = 2 } = {}) => set(`${id}-stand`, { lean: 90, swing: 90, dx: x, dy: y, dz: z },
  loft(id, [ring(0, `(${w}) / 2`, `-(${w}) / 2`, h, n), ...ease(steps).map(([o, u]) => ring(`${t} - ${mm(u * r)}`, `(${w}) / 2 - ${mm(o * r)}`, `${mm(o * r)} - (${w}) / 2`, `${h} - ${mm(2 * o * r)}`, n))], paint));
/** Parts that turn round an upright hinge at (x, y); a positive angle goes against the clock seen from above. */
const hinged = (id, [x, y], angle, ...parts) => set(id, { dx: x, dy: y, swing: angle }, ...parts);
/** Parts that turn round a line along x at (y, z): what stands up falls to -y, and what lies to +y comes up. */
const falling = (id, [y, z], angle, ...parts) => set(id, { dy: y, dz: z, swing: -90 }, ...set(`${id}-kantel`, { lean: `-(${angle})` }, ...set(`${id}-terug`, { swing: 90 }, ...parts)));
/** A bow handle, upright or lying, l long round (x, z) and d thick, that stands `out` before the face at y. */
const grip = (id, [x, y, z], l, paint, { d = 11, out = 26, lying = false, r = 10 } = {}) => set(`${id}-stand`, { dx: x, dy: y, dz: z, ...(lying ? { lean: 90 } : {}) },
  bar(id, [[2, `-(${l}) / 2`], [`-${out}`, `-(${l}) / 2`], [`-${out}`, `(${l}) / 2`], [2, `(${l}) / 2`]], d, paint, { out: true, r }));
/** A round thing that stands out of a face at y towards the viewer; corners as the distance to that face and the radius. */
const stud = (id, [x, y, z], corners, paint) => set(`${id}-stand`, { dx: x, dy: y, dz: z }, knob(id, corners.map(([out, r]) => [`-(${out})`, r]).reverse(), paint));
const button = (id, at, r, t, paint, e = 1) => stud(id, at, [[-1, 0], [-1, r], [`${t} - ${e}`, r], [t, `${r} - ${e}`], [t, 0]], paint);
/** A round body along x; corners as the place along x and the radius. */
const roller = (id, section, paint, [dx, dy, dz] = [0, 0, 0], sides) => node(id, 'turn', { section, dx, dy, dz, ...(sides ? { sides } : {}) }, { material: paint });
/** A plate of a foot under a leg at (x, y), t high. */
const glide = (id, [x, y], r, t, paint = 'black') => post(id, [[0, 0], [0, `${r} - 2`], [2, r], [t, r], [t, 0]], paint, { dx: x, dy: y });
/** Points of an arc in a plane, in degrees and against the clock. */
const arc = ([x, y], r, from, to, n = 6) => range(n + 1).map((i) => ((from + ((to - from) * i) / n) * Math.PI) / 180).map((a) => [`${x} + ${mm(r * Math.cos(a))}`, `${y} + ${mm(r * Math.sin(a))}`]);
/** A bar along x with a rectangular section [y0, y1] x [z0, z1] of which the edges are taken off. */
const batten = (id, [x0, x1], [y0, y1], [z0, z1], paint, e = 3) => sideways(id, [[[`${y0} + ${e}`, z0], [`${y1} - ${e}`, z0], [y1, `${z0} + ${e}`], [y1, `${z1} - ${e}`], [`${y1} - ${e}`, z1], [`${y0} + ${e}`, z1], [y0, `${z1} - ${e}`], [y0, `${z0} + ${e}`]]], x0, `(${x1}) - (${x0})`, paint);
/** The two sides and the back of a cabinet w wide in one, open at the front. */
const walls = (id, w, [back, front], [z0, z1], t, paint) => upright(id, [[[`-(${w}) / 2`, front], [`${t} - (${w}) / 2`, front], [`${t} - (${w}) / 2`, `${back} - ${t}`], [`(${w}) / 2 - ${t}`, `${back} - ${t}`], [`(${w}) / 2 - ${t}`, front], [`(${w}) / 2`, front], [`(${w}) / 2`, back], [`-(${w}) / 2`, back]]], z0, `(${z1}) - (${z0})`, paint);
/** A cabinet that is open at the front, its walls t thick. */
const cabinet = (id, w, [back, front], [z0, z1], t, paint) => [walls(id, w, [back, front], [z0, z1], t, paint),
  box(`${id}-bodem`, [`${t} - (${w}) / 2`, `(${w}) / 2 - ${t}`], [front, `${back} - ${t}`], [z0, `${z0} + ${t}`], paint), box(`${id}-dak`, [`${t} - (${w}) / 2`, `(${w}) / 2 - ${t}`], [front, `${back} - ${t}`], [`${z1} - ${t}`, z1], paint)];
/** An upright ring of w x h round (x, z), r wide, that stands out of y over t. */
const border = (id, [x, y, z], [w, h], r, t, paint, corner = 4) => facing(id, [rounded(w, h, corner), rounded(`(${w}) - ${2 * r}`, `(${h}) - ${2 * r}`, Math.max(corner - r, 1)).reverse()].map((l) => l.map(([p, q]) => [`${x} + ${p}`, `${z} + ${q}`])), `${y} - ${t}`, t, paint);
/** A door on two hinges at the side `s` (1 is right), its middle at x and its back at `front`; `more` draws what is on it from the middle, the front and the free side. */
const leaf = (id, [x, w], front, [z0, z1], s, paint, more, t = 20) => {
  const middle = `(${s}) * (${t} - (${w}) / 2)`;
  const mid = `((${z0}) + (${z1})) / 2`;
  return hinged(`${id}-scharnier`, [`${x} + (${s}) * ((${w}) / 2 - ${t})`, front], `(${s}) * od`, pad(id, [middle, -1, mid], [`${w} - 4`, `(${z1}) - (${z0}) - 4`], t - 1, paint, { n: 90, r: 1.5 }),
    [`${z0} + 130`, `${z1} - 130`].map((z, i) => [pillow(`${id}-scharnierarm-${i + 1}`, 14, [46, -6], [`${z} - 7`, `${z} + 7`], 'zinc', { n: 6, r: 2, x: `(${s}) * -8` }), pad(`${id}-scharnierpot-${i + 1}`, [`(${s}) * -8`, 1, z], [34, 46], 3, 'zinc', { n: 4, r: 0.8 })]),
    more(middle, -t, `(${s}) * (${t} - (${w}) + 42)`, mid));
};
const OPEN = (max = 110, value = 0, [nl, en] = ['Deuren open', 'Doors open']) => slope('od', 'α', nl, en, value, 0, max);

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
const smooth = (id, keys, paint, steps = 3) => {
  const rows = keys.map((k) => k.flat().map(linear));
  const names = [...new Set(rows.flat().flatMap(Object.keys))];
  const at = (i, c, n) => rows[i][c][n] ?? 0;
  const slopeAt = (i, c, n, side) => {
    const before = i > 0 ? at(i, c, n) - at(i - 1, c, n) : null;
    const after = i < keys.length - 1 ? at(i + 1, c, n) - at(i, c, n) : null;
    if (keys[i].edge || before === null || after === null) return side > 0 ? after ?? 0 : before ?? 0;
    return before * after <= 0 ? 0 : Math.sign(before) * Math.min(Math.abs(before + after) / 2, 2.5 * Math.min(Math.abs(before), Math.abs(after)));
  };
  return loft(id, keys.flatMap((k, i) => (i === keys.length - 1 ? [k] : range(steps).map((s) => {
    if (!s) return k;
    const t = s / steps;
    const cells = range(8).map((c) => written(Object.fromEntries(names.map((n) => [n, (2 * t ** 3 - 3 * t ** 2 + 1) * at(i, c, n) + (t ** 3 - 2 * t ** 2 + t) * slopeAt(i, c, n, 1) + (3 * t ** 2 - 2 * t ** 3) * at(i + 1, c, n) + (t ** 3 - t ** 2) * slopeAt(i + 1, c, n, -1)]))));
    return [0, 2, 4, 6].map((c) => [cells[c], cells[c + 1]]);
  }))), paint);
};
const X = ['-b / 2', 'b / 2'];
const sizes = (nl, en, keys, rows, alias) => rows.map((row) => type(`${nl} ${row.join(' x ')}`, `${en} ${row.join(' x ')}`, Object.fromEntries(keys.map((k, i) => [k, row[i]])), [row.join('x'), ...alias], row.join('x')));
const BLH = ['b', 'l', 'h'];

// --- Desks -----------------------------------------------------------------------------------------
/** The top of the corner desk, drawn in by i. */
const corner = (i) => [[...arc(['24 - b / 2', '24 - d'], 24 - i, 180, 270), ...arc(['b / 2 - d - 120', '-d - 120'], 120 + i, 90, 0, 8), ...arc(['b / 2 - d + 24', '24 - l'], 24 - i, 180, 270), ...arc(['b / 2 - 24', '24 - l'], 24 - i, 270, 360), ...arc(['b / 2 - 24', -24], 24 - i, 0, 90), ...arc(['24 - b / 2', -24], 24 - i, 90, 180)]];
/** A drawer unit on castors, 420 wide, between y = back and front. */
const pedestal = (id, [back, front], high) => [cabinet(`${id}-kast`, 416, [back, `${front} + 19`], [52, high], 14, 'enamel'), range(3).map((i) => [pad(`${id}-front-${i + 1}`, [0, `${front} + 20`, `52 + (${high} - 52) * ${mm((i + 0.5) / 3)}`], [414, `(${high} - 52) / 3 - 4`], 19, 'white', { n: 60, r: 1.5 }), grip(`${id}-greep-${i + 1}`, [0, `${front} + 1`, `52 + (${high} - 52) * ${mm((i + 1) / 3)} - 38`], 128, 'chrome', { lying: true, d: 9, out: 24 })]),
  stud(`${id}-slot`, [170, `${front} + 1`, `${high} - 26`], [[0, 0], [0, 8], [2.5, 8], [3, 0]], 'chrome'), both((s, i) => [`${front} + 60`, `${back} - 50`].map((y, k) => roller(`${id}-wiel-${2 * i + k + 1}`, [[-12, 0], [-12, 22], [-10, 25], [10, 25], [12, 22], [12, 0]], 'black', [`${s} * 160`, y, 25]))), both((s, i) => [`${front} + 60`, `${back} - 50`].map((y, k) => box(`${id}-wielvork-${2 * i + k + 1}`, [`${s} * 160 - 16`, `${s} * 160 + 16`], [`${y} - 14`, `${y} + 14`], [40, 52], 'dark')))];
/** A lid in a table top for cables. */
const grommet = (id, [x, y, z]) => [post(id, [[`${z} - 6`, 30], [`${z} + 0.6`, 38], [`${z} + 2.4`, 36], [`${z} + 2.4`, 30]].reverse(), 'dark', { dx: x, dy: y }), post(`${id}-deksel`, [[`${z} - 6`, 0], [`${z} - 6`, 30], [`${z} + 1.4`, 30], [`${z} + 1.4`, 0]], 'grey', { dx: x, dy: y }), box(`${id}-sleuf`, [`${x} - 9`, `${x} + 9`], [`${y} + 14`, `${y} + 26`], [`${z} + 1`, `${z} + 2`], 'black')];
const LEGS = [['60 - b / 2', '-60'], ['60 - b / 2', '60 - d'], ['b / 2 - 60', '-60'], ['b / 2 - 60', '60 - l'], ['b / 2 - d + 60', '60 - l']];
renewed('bureau-hoek', [
  upright('blad', corner(0), 'h - 25', 23.8, 'ply'), upright('bladlaag', corner(1), 'h - 1.2', 1.2, 'oak'), upright('bladrug', corner(3), 'h - 26', 1, 'dark'),
  LEGS.map(([x, y], i) => [box(`poot-${i + 1}`, [`${x} - 25`, `${x} + 25`], [`${y} - 25`, `${y} + 25`], [14, 'h - 66'], 'coated'), post(`stelvoet-${i + 1}`, [[0, 0], [0, 19], [3, 21], [7, 20], [9, 7], [16, 7], [16, 0]], 'black', { dx: x, dy: y })]),
  box('ligger-1', ['35 - b / 2', 'b / 2 - 35'], [-85, -35], ['h - 66', 'h - 26'], 'coated'), box('ligger-2', ['35 - b / 2', '85 - b / 2'], ['35 - d', -85], ['h - 66', 'h - 26'], 'coated'), box('ligger-3', ['b / 2 - 85', 'b / 2 - 35'], ['35 - l', -85], ['h - 66', 'h - 26'], 'coated'),
  box('ligger-4', ['85 - b / 2', 'b / 2 - 85'], ['35 - d', '85 - d'], ['h - 66', 'h - 26'], 'coated'), box('ligger-5', ['b / 2 - d + 35', 'b / 2 - 85'], ['35 - l', '85 - l'], ['h - 66', 'h - 26'], 'coated'), box('ligger-6', ['b / 2 - d + 35', 'b / 2 - d + 85'], ['85 - l', '35 - d'], ['h - 66', 'h - 26'], 'coated'),
  sideways('kabelgoot', [[[-190, 'h - 26'], [-190, 'h - 112'], [-94, 'h - 112'], [-94, 'h - 26'], [-96, 'h - 26'], [-96, 'h - 110'], [-188, 'h - 110'], [-188, 'h - 26']]], '170 - b / 2', 'b - 340', 'zinc'), grommet('kabeldoorvoer', ['b / 2 - 150', -150, 'h']), grommet('kabeldoorvoer-links', ['170 - b / 2', -110, 'h']),
  when('schaamplaat', 'sp', pillow('frontplaat', 'b - 190', [-40, -56], ['h - 420', 'h - 66'], 'pale', { n: 60, r: 0, low: 2 })),
  when('ladeblok', 'lb', set('ladeblok-plaats', { dx: '310 - b / 2' }, pedestal('blok', [-110, '100 - d'], '(h - 150)'))),
], { parameters: [no('sp', 'sp', 'Plaat aan de achterkant', 'Modesty panel'), yes('lb', 'lb', 'Verrijdbaar ladeblok', 'Mobile drawer unit')], note: `${SHAPE} De maat 1500 x 1050 is overgenomen. ${MORE}`,
  types: [[1600, 1200, 600, 750], [1800, 1200, 800, 750], [2000, 1800, 800, 750]].map(([b, l, d, h]) => type(`Hoekbureau ${b} x ${l}`, `Corner desk ${b} x ${l}`, { b, l, d, h }, [`${b}x${l}`, 'werkplek', 'L-bureau'], `${b}x${l}`)) });

renewed('studiecel', [
  both((s, i) => sideways(`zijschot-${i + 1}`, [[[0, 8], [0, 'h'], ...arc(['150 - l', 'h - 150'], 150, 90, 180, 8), ['-l', 690], ['80 - l', 610], ['80 - l', 8]]], s > 0 ? 'b / 2 - 22' : '-b / 2', 22, 'oak')),
  box('achterschot', ['22 - b / 2', 'b / 2 - 22'], [-22, 0], [300, 'h - 12'], 'oak'), both((s, i) => [-50, '150 - l'].map((y, k) => glide(`glijder-${2 * i + k + 1}`, [`${s} * (b / 2 - 11)`, y], 10, 8))),
  pillow('blad', 'b - 44', [-22, '26 - l'], [720, 745], 'oak', { n: 90, r: 4 }), box('voorregel', ['22 - b / 2', 'b / 2 - 22'], ['130 - l', '148 - l'], [650, 720], 'oak'),
  pad('bekleding', [0, -22, '(h + 600) / 2'], ['b - 60', 'h - 940'], 9, 'teal', { n: 60, r: 3 }), both((s, i) => box(`zijbekleding-${i + 1}`, s > 0 ? ['b / 2 - 30', 'b / 2 - 22'] : ['22 - b / 2', '30 - b / 2'], ['60 - l', -34], [775, 'h - 175'], 'teal')),
  box('plank', ['22 - b / 2', 'b / 2 - 22'], [-240, -22], ['h - 160', 'h - 140'], 'oak'), both((s, i) => box(`plankschot-${i + 1}`, [`${s} * b / 6 - 6`, `${s} * b / 6 + 6`], [-225, -22], ['h - 140', 'h - 25'], 'oak')),
  pillow('lamphuis', '0.66 * b', [-150, -212], ['h - 178', 'h - 160'], 'alu', { n: 14, r: 0, low: 3 }), pillow('lamp', '0.63 * b', [-160, -202], ['h - 181', 'h - 177'], 'lit', { n: 14, r: 0, low: 1 }), button('schakelaar', ['0.3 * b', -212, 'h - 169'], 5, 3, 'dark'),
  pad('contactdoos', ['0.28 * b', -30, 815], [150, 78], 9, 'white', { n: 10, r: 2 }), both((s, i) => stud(`stopcontact-${i + 1}`, [`0.28 * b + ${s} * 36`, -39, 815], [[-1, 0], [-1, 21], [0.6, 21], [0.6, 0]], 'grey')), both((s, i) => both((q, k) => stud(`contactgat-${2 * i + k + 1}`, [`0.28 * b + ${s} * 36 + ${q} * 9`, -39.6, 815], [[-1, 0], [-1, 2.6], [0.5, 2.6], [0.5, 0]], 'black'))),
  grommet('kabeldoorvoer', ['-0.32 * b', -90, 745]),
], { note: `${SHAPE} De maat 910 x 610 x 1232 is overgenomen. ${MORE} ${TINTS}`, types: sizes('Studiecel', 'Study carrel', BLH, [[1000, 650, 1400], [1400, 800, 1450]], ['studieplek', 'concentratieplek']) });

// --- Shelving --------------------------------------------------------------------------------------
/** Books side by side round y = 0: thickness, height as a part of the room, depth and paint. */
const BOOKS = [
  [[31, 0.86, 1, 'red'], [24, 0.8, 0.94, 'sand'], [38, 0.95, 1, 'navy'], [19, 0.78, 0.9, 'white'], [28, 0.88, 0.96, 'moss'], [22, 0.88, 0.96, 'moss'], [35, 0.72, 0.86, 'orange'], [26, 0.93, 1, 'dark'], [30, 0.82, 0.92, 'teal']],
  [[27, 0.8, 0.92, 'teal'], [27, 0.8, 0.92, 'teal'], [27, 0.8, 0.92, 'teal'], [41, 0.96, 1, 'cream'], [20, 0.74, 0.88, 'yellow'], [33, 0.9, 0.98, 'blue'], [24, 0.85, 0.94, 'red'], [18, 0.7, 0.86, 'pale'], [36, 0.92, 1, 'bark']],
];
const ROW = 255;
/** Rows of books on every other shelf. */
const books = (id, k, count, place, [x0, wide, room, depth]) => {
  let x = 0;
  return set(`${id}-rij-${k + 1}`, { ...place, countX: `max(1, round((${wide}) / ${ROW} - 0.5))`, stepX: ROW, countZ: count, dx: x0 }, BOOKS[k].map(([t, high, deep, paint], i) => {
    const [a, b] = [x, x + t - 0.8];
    x += t;
    const y = `${mm(deep / 2)} * (${depth})`;
    return [box(`${id}-${k + 1}${i + 1}`, [a, b], [`-${y}`, y], [0, `${high} * (${room})`], paint), i % 2 ? null : box(`${id}-titel-${k + 1}${i + 1}`, [a + 2, b - 2], [`-${y} - 0.5`, `${y} + 0.5`], [`${mm(high * 0.62)} * (${room})`, `${mm(high * 0.78)} * (${room})`], paint === 'cream' || paint === 'white' || paint === 'sand' ? 'dark' : 'cream')];
  }));
};
const [ODD, EVEN] = ['round(n / 2 + 0.25)', 'round(n / 2 - 0.25)'];
const SHOWN = yes('bk', 'bk', 'Boeken op de planken', 'Books on the shelves');
const shelves = (nl, en, value, max) => whole('n', 'n', nl, en, value, 1, max);

const LIB = '(h - 100) / n';
renewed('bibliotheekstelling', [
  both((s, i) => [pillow(`zijwand-${i + 1}`, 17, ['l / 2', '-l / 2'], [6, 'h'], 'oak', { n: 40, r: 2, low: 0, x: `${s} * (b / 2 - 11.5)` }), both((q, k) => glide(`stelvoet-${2 * i + k + 1}`, [`${s} * (b / 2 - 11.5)`, `${q} * (l / 2 - 50)`], 8, 6)), box(`staander-${i + 1}`, [`${s} * (b / 2 - 40) - 20`, `${s} * (b / 2 - 40) + 20`], [-16, 16], [20, 'h - 24'], 'enamel'),
    set(`sleuven-${i + 1}`, { countZ: 'round((h - 260) / 50)', stepZ: 50, dx: `${s} * (b / 2 - 40)`, dz: 130 }, box(`sleuf-${i + 1}`, [-3, 3], [-16.4, 16.4], [0, 22], 'black'))]),
  box('tussenwand', ['60 - b / 2', 'b / 2 - 60'], [-4, 4], [80, 'h - 24'], 'enamel'), box('sokkel', ['20 - b / 2', 'b / 2 - 20'], ['24 - l / 2', 'l / 2 - 24'], [0, 78], 'coated'),
  both((q, k) => set(`kant-${k + 1}`, { countZ: 'n', stepZ: LIB, dz: 80 }, box(`plank-${k + 1}`, ['21 - b / 2', 'b / 2 - 21'], q > 0 ? [17, 'l / 2 - 7'] : ['7 - l / 2', -17], [14, 20], 'enamel'), box(`plankrand-${k + 1}`, ['21 - b / 2', 'b / 2 - 21'], q > 0 ? ['l / 2 - 9', 'l / 2 - 6'] : ['6 - l / 2', '9 - l / 2'], [-12, 20], 'enamel'), box(`etiketstrook-${k + 1}`, ['60 - b / 2', 'b / 2 - 60'], q > 0 ? ['l / 2 - 6', 'l / 2 - 5'] : ['5 - l / 2', '6 - l / 2'], [-8, 14], 'glass'),
    [-0.32, -0.02, 0.27].map((x, i) => box(`etiket-${3 * k + i + 1}`, [`${x} * b - 26`, `${x} * b + 26`], q > 0 ? ['l / 2 - 5.4', 'l / 2 - 4.6'] : ['4.6 - l / 2', '5.4 - l / 2'], [-6, 12], 'white')), both((s, i) => sideways(`drager-${2 * k + i + 1}`, [[[`${q} * 16`, 20], [`${q} * 0.36 * l`, 20], [`${q} * 0.3 * l`, 46], [`${q} * 40`, 130], [`${q} * 16`, 130]]], s > 0 ? 'b / 2 - 24' : '21.5 - b / 2', 2.5, 'enamel')))),
  pillow('kap', 'b - 40', ['l / 2 - 2', '2 - l / 2'], ['h - 24', 'h - 1'], 'enamel', { n: 90, r: 3, low: 0 }),
  both((s, i) => [box(`bordrand-${i + 1}`, s > 0 ? ['b / 2 - 3', 'b / 2'] : ['-b / 2', '3 - b / 2'], [-110, 110], ['0.68 * h - 80', '0.68 * h + 80'], 'alu'), box(`bordkaart-${i + 1}`, s > 0 ? ['b / 2 - 3', 'b / 2 + 0.4'] : ['-b / 2 - 0.4', '3 - b / 2'], [-100, 100], ['0.68 * h - 70', '0.68 * h + 70'], 'white'), box(`bordletter-${i + 1}`, s > 0 ? ['b / 2 - 3', 'b / 2 + 0.8'] : ['-b / 2 - 0.8', '3 - b / 2'], [-70, 70], ['0.68 * h + 8', '0.68 * h + 40'], 'navy'), box(`bordregel-${i + 1}`, s > 0 ? ['b / 2 - 3', 'b / 2 + 0.8'] : ['-b / 2 - 0.8', '3 - b / 2'], [-70, 40], ['0.68 * h - 34', '0.68 * h - 22'], 'grey')]),
  when('boeken', 'bk', [0, 1].map((k) => books('boek', k, k ? EVEN : ODD, { stepZ: `2 * ${LIB}`, dz: k ? `100 + ${LIB}` : 100, countY: 2, stepY: 'l / 2 + 10', dy: '-l / 4 - 5' }, ['30 - b / 2', 'b - 60', `min(290, ${LIB} - 45)`, 'l / 2 - 60']))),
], { parameters: [shelves('Aantal planken per kant', 'Number of shelves per side', 6, 9), SHOWN], note: `${SHAPE} De maat 915 x 610 x 2286 is overgenomen. ${MORE} ${TINTS}`, types: sizes('Bibliotheekstelling', 'Library shelving', BLH, [[1000, 600, 1500], [1000, 600, 2100], [900, 500, 1800]], ['boekenstelling', 'dubbele stelling']) });

const CASE = '(h - 80) / (n + 1)';
/** Holes and pins for loose shelves on the inner side of a cupboard: x of the face, its side, both places along y. */
const pins = (x, s, [front, back], [z0, count, step], pitch) => [set(`gaatjes-${s > 0 ? 1 : 2}`, { countY: 2, stepY: `${back} - (${front})`, countZ: count, stepZ: 64, dx: x, dy: front, dz: z0 }, roller(`gaatje-${s > 0 ? 1 : 2}`, [[-1, 0], [-1, 2.6], [0.3, 2.6], [0.3, 0]].map(([u, r]) => [s > 0 ? -u : u, r]), 'dark', [0, 0, 0], 8)),
  set(`pennen-${s > 0 ? 1 : 2}`, { countY: 2, stepY: `${back} - (${front})`, countZ: 'n', stepZ: pitch, dx: x, dy: front, dz: step }, roller(`pen-${s > 0 ? 1 : 2}`, [[-2, 0], [-2, 3], [0, 3], [0, 5], [2, 5], [2, 3], [11, 3], [11, 0]].map(([u, r]) => [s > 0 ? -u : u, r]), 'chrome', [0, 0, 0], 10))];
renewed('legkast', [
  box('achterwand', ['20 - b / 2', 'b / 2 - 20'], [-8, -2], [60, 'h - 20'], 'ply'), both((s, i) => [box(`zijwand-${i + 1}`, s > 0 ? ['b / 2 - 20', 'b / 2'] : ['-b / 2', '20 - b / 2'], ['2 - l', 0], [0, 'h'], 'ply'), box(`kantband-${i + 1}`, s > 0 ? ['b / 2 - 20', 'b / 2'] : ['-b / 2', '20 - b / 2'], ['-l', '2 - l'], [0, 'h'], 'beech'), pins(s > 0 ? 'b / 2 - 20' : '20 - b / 2', s, ['60 - l', '-60'], [200, 'round((h - 400) / 64)', `54 + ${CASE}`], CASE)]),
  [[60, 'bodem'], ['h - 20', 'dak']].map(([z, id]) => [box(id, ['20 - b / 2', 'b / 2 - 20'], ['2 - l', -2], [z, `${z} + 20`], 'ply'), box(`${id}-kantband`, ['20 - b / 2', 'b / 2 - 20'], ['-l', '2 - l'], [z, `${z} + 20`], 'beech')]),
  set('planken', { countZ: 'n', stepZ: CASE, dz: `60 + ${CASE}` }, box('plank', ['21 - b / 2', 'b / 2 - 21'], ['8 - l', -9], [0, 20], 'ply'), box('plankkantband', ['21 - b / 2', 'b / 2 - 21'], ['6 - l', '8 - l'], [0, 20], 'beech')),
  box('plint', ['20 - b / 2', 'b / 2 - 20'], ['20 - l', '38 - l'], [0, 60], 'coated'),
], { parameters: [shelves('Aantal losse planken', 'Number of loose shelves', 3, 8)], note: `${SHAPE} De reeks maten is een gangbare keuze. ${MORE}`, types: sizes('Legkast open', 'Shelving unit open', BLH, [[800, 400, 1200], [1000, 400, 2000], [1200, 450, 2200]], ['open kast', 'stellingkast']) });

const STEELCASE = '(h - 100) / 5';
renewed('legkast-dicht', [
  cabinet('romp', 'b', [0, '20 - l'], [60, 'h'], 16, 'enamel'), box('plint', ['20 - b / 2', 'b / 2 - 20'], ['40 - l', -20], [8, 60], 'coated'), both((s, i) => ['60 - l', -40].map((y, k) => glide(`stelvoet-${2 * i + k + 1}`, [`${s} * (b / 2 - 40)`, y], 14, 8))),
  both((s, i) => ['70 - l', -70].map((y, k) => box(`draagrail-${2 * i + k + 1}`, s > 0 ? ['b / 2 - 20', 'b / 2 - 16'] : ['16 - b / 2', '20 - b / 2'], [`${y} - 14`, `${y} + 14`], [90, 'h - 40'], 'zinc'))),
  set('legborden', { countZ: 4, stepZ: STEELCASE, dz: `60 + ${STEELCASE}` }, box('legbord', ['21 - b / 2', 'b / 2 - 21'], ['55 - l', -20], [22, 25], 'enamel'), both((q, i) => box(`legbordrand-${i + 1}`, ['21 - b / 2', 'b / 2 - 21'], q > 0 ? [-23, -20] : ['52 - l', '55 - l'], [0, 25], 'enamel'))),
  both((s, i) => leaf(`deur-${i + 1}`, [`${s} * b / 4`, 'b / 2'], '20 - l', [60, 'h'], String(s), 'cobalt', (x, y, free, z) => [border(`deurrand-${i + 1}`, [x, `${y} + 0.5`, z], ['b / 2 - 90', 'h - 420'], 10, 1.5, 'cobalt', 12),
    [`h - 120`, 130].map((at, k) => set(`luchtsleuven-${2 * i + k + 1}`, { countZ: 4, stepZ: 14, dx: x, dy: y, dz: at }, box(`luchtsleuf-${2 * i + k + 1}`, ['-0.11 * b', '0.11 * b'], [-0.6, 1], [0, 5], 'black'))),
    s > 0 ? [pad('greepplaat', [free, y, 'h / 2'], [38, 190], 3, 'chrome', { n: 8, r: 1 }), stud('greepas', [free, `${y} - 2`, 'h / 2 + 48'], [[0, 0], [0, 11], [32, 11], [32, 0]], 'chrome'), pillow('greep', 126, [`${y} - 26`, `${y} - 42`], ['h / 2 + 39', 'h / 2 + 57'], 'chrome', { n: 4, r: 5, x: `${free} + 52` }), stud('cilinder', [free, `${y} - 2`, 'h / 2 - 40'], [[0, 0], [0, 9], [5, 9], [5, 0]], 'chrome'), box('sleutelgat', [`${free} - 1`, `${free} + 1`], [`${y} - 7.6`, `${y} - 6`], ['h / 2 - 45', 'h / 2 - 35'], 'black')]
      : [box('sluitlijst', [`${free} + 22`, `${free} + 60`], [`${y} + 3`, `${y} + 17`], [90, 'h - 30'], 'enamel'), pad('kaarthouder', [x, y, 'h - 205'], [96, 42], 1.6, 'white', { n: 20, r: 0.5 })]])),
], { parameters: [OPEN(110)], note: `${SHAPE} De reeks maten is een gangbare keuze. ${MORE} ${TINTS}`, types: [...sizes('Legkast dicht', 'Cupboard', BLH, [[800, 420, 1950], [1200, 420, 1950], [1000, 420, 1200]], ['archiefkast', 'draaideurkast']),
  ...[['lichtgrijs', 'light grey', [0.84, 0.86, 0.87, 0.45]], ['antraciet', 'anthracite', [0.17, 0.18, 0.2, 0.4]]].map(([nl, en, c]) => ({ ...type(`Legkast dicht 1000 x 420 x 1950, ${nl}`, `Cupboard 1000 x 420 x 1950, ${en}`, { b: 1000, l: 420, h: 1950 }, ['1000x420x1950', 'archiefkast', nl], `1000x420x1950-${nl}`), colours: { deur: c, deurrand: c } }))] });

const LADDER = '(h - 135) / (n + 1)';
renewed('boekenkast', [
  both((s, i) => box(`zijwand-${i + 1}`, s > 0 ? ['b / 2 - 37', 'b / 2 - 15'] : ['15 - b / 2', '37 - b / 2'], ['19 - l', 0], [4, 'h - 40'], 'oak')), box('achterwand', ['37 - b / 2', 'b / 2 - 37'], [-8, 0], [60, 'h - 40'], 'oak'), both((s, i) => box(`stijl-${i + 1}`, s > 0 ? ['b / 2 - 58', 'b / 2 - 14'] : ['14 - b / 2', '58 - b / 2'], ['14 - l', '34 - l'], [70, 'h - 70'], 'oak')), both((s, i) => set(`groeven-${i + 1}`, { countX: 3, stepX: 9, dx: `${s} * (b / 2 - 36) - 9` }, box(`groef-${i + 1}`, [-1.2, 1.2], ['13.6 - l', '15 - l'], [130, 'h - 130'], 'seam'))),
  loft('plint', [ring(0, 0, '-l', 'b', 90), ring(56, 0, '-l', 'b', 90), ring(62, 0, '3 - l', 'b - 6', 90), ring(68, 0, '9 - l', 'b - 18', 90), ring(72, 0, '13 - l', 'b - 26', 90)], 'oak'), box('bodem', ['37 - b / 2', 'b / 2 - 37'], ['34 - l', -8], [72, 82], 'oak'),
  loft('kroonlijst', [ring('h - 75', 0, '14 - l', 'b - 28', 90), ring('h - 60', 0, '14 - l', 'b - 28', 90), ring('h - 58', 0, '10 - l', 'b - 20', 90), ring('h - 50', 0, '10 - l', 'b - 20', 90), ring('h - 42', 0, '9 - l', 'b - 18', 90), ring('h - 30', 0, '5 - l', 'b - 10', 90), ring('h - 20', 0, '1.5 - l', 'b - 3', 90), ring('h - 16', 0, '-l', 'b', 90), ring('h - 2', 0, '-l', 'b', 90), ring('h', 0, '2 - l', 'b - 4', 90)], 'oak'),
  set('planken', { countZ: 'n', stepZ: LADDER, dz: `60 + ${LADDER}` }, batten('plank', ['37 - b / 2', 'b / 2 - 37'], ['24 - l', '-8'], [0, 22], 'oak', 4)),
  when('boeken', 'bk', [0, 1].map((k) => books('boek', k, k ? 'round((n + 1) / 2 - 0.25)' : 'round((n + 1) / 2 + 0.25)', { stepZ: `2 * ${LADDER}`, dz: k ? `82 + ${LADDER}` : 82, dy: '-l / 2 + 10' }, ['62 - b / 2', 'b - 124', `min(280, ${LADDER} - 45)`, 'l - 80']))),
], { parameters: [shelves('Aantal losse planken', 'Number of loose shelves', 4, 8), SHOWN], note: `${SHAPE} De reeks maten is een gangbare keuze. ${MORE} ${TINTS}`, types: sizes('Boekenkast', 'Bookcase', BLH, [[800, 305, 1200], [900, 305, 2000]], ['boekenrek', 'open kast']) });

/** A garment on a hanger that hangs from z = 0 and lies along y, `long` from top to hem. */
const garment = (id, x, long, paint) => [loft(id, [ring(`-60 - ${long}`, 205, -205, 46, 3, 3, x), ring(`-90 - 0.5 * ${long}`, 190, -190, 50, 3, 3, x), ring(-190, 200, -200, 52, 2.6, 2.6, x), ring(-128, 192, -192, 40, 2.6, 2.6, x), ring(-92, 90, -90, 32, 2.4, 2.4, x), ring(-74, 48, -48, 26, 2, 2, x)], paint), rods(`${id}-haak`, [[[x, 0, -78], [x, 0, -34]], [[x, 0, -34], [x, 16, -18]], [[x, 16, -18], [x, 13, 4]], [[x, 13, 4], [x, 0, 12]], [[x, 0, 12], [x, -13, 2]]], 4, 'chrome', 6)];
renewed('kledingkast', [
  cabinet('romp', 'b', [0, '21 - l'], [80, 'h'], 18, 'white'), box('plint', ['20 - b / 2', 'b / 2 - 20'], ['50 - l', '66 - l'], [2, 80], 'dark'), both((s, i) => box(`plintzij-${i + 1}`, s > 0 ? ['b / 2 - 36', 'b / 2 - 20'] : ['20 - b / 2', '36 - b / 2'], ['66 - l', -10], [2, 80], 'dark')), both((s, i) => ['90 - l', -50].map((y, k) => glide(`stelvoet-${2 * i + k + 1}`, [`${s} * (b / 2 - 60)`, y], 18, 80))),
  box('hoedenplank', ['18 - b / 2', 'b / 2 - 18'], ['40 - l', -18], ['h - 330', 'h - 312'], 'white'), box('tussenschot', ['0.1 * b - 9', '0.1 * b + 9'], ['40 - l', -18], [98, 'h - 330'], 'white'), set('planken', { countZ: 3, stepZ: '(h - 760) / 3', dz: 520 }, box('plank', ['0.1 * b + 9', 'b / 2 - 18'], ['45 - l', -18], [0, 18], 'white')),
  [0, 1].map((i) => [pad(`lade-${i + 1}`, ['0.3 * b - 4.5', '60 - l', 198 + 204 * i], ['0.4 * b - 31', 198], 18, 'white', { n: 60, r: 1.5 }), pillow(`ladegreep-${i + 1}`, 110, ['43 - l', '28 - l'], [262 + 204 * i, 272 + 204 * i], 'chrome', { n: 8, r: 3, x: '0.3 * b - 4.5' }), box(`ladebak-${i + 1}`, ['0.1 * b + 22', 'b / 2 - 31'], ['60 - l', -60], [112 + 204 * i, 260 + 204 * i], 'pale')]),
  set('roede-plaats', { dy: '-l / 2', dz: 'h - 385' }, roller('roede', [['18 - b / 2', 0], ['18 - b / 2', 24], ['24 - b / 2', 24], ['24 - b / 2', 14], ['0.1 * b - 15', 14], ['0.1 * b - 15', 24], ['0.1 * b - 9', 24], ['0.1 * b - 9', 0]], 'chrome'), set('kleding', { dz: 2 }, [[-0.42, 820, 'navy'], [-0.35, 760, 'linen'], [-0.28, 980, 'sand'], [-0.21, 700, 'teal'], [-0.13, 860, 'dark'], [-0.03, 740, 'red']].map(([k, long, paint], i) => garment(`kledingstuk-${i + 1}`, `${k} * b`, long, paint)))),
  both((s, i) => leaf(`deur-${i + 1}`, [`${s} * b / 4`, 'b / 2'], '21 - l', [80, 'h'], String(s), 'white', (x, y, free, z) => [[0.31, 0.79].map((k, j) => border(`paneellijst-${2 * i + j + 1}`, [x, `${y} + 0.5`, `80 + ${k} * (h - 80)`], ['b / 2 - 150', `${j ? 0.33 : 0.47} * (h - 80)`], 14, 1.5, 'pale', 2)), grip(`greep-${i + 1}`, [free, y, z], 190, 'chrome')])),
], { parameters: [OPEN(110)], note: `${SHAPE} De reeks maten is een gangbare keuze. ${MORE} ${TINTS}`, types: sizes('Kledingkast', 'Wardrobe', BLH, [[800, 600, 2000], [1000, 600, 2000], [1500, 650, 2360]], ['garderobekast', 'linnenkast']) });

// --- Table, counter, fireplace --------------------------------------------------------------------
renewed('salontafel', [
  pillow('blad', 'b', [0, '-l'], ['h - 30', 'h'], 'oak', { n: 60, r: 5 }), range(4).map((i) => box(`naad-${i + 1}`, ['3 - b / 2', 'b / 2 - 3'], [`-${mm(0.2 * (i + 1))} * l - 0.8`, `0.8 - ${mm(0.2 * (i + 1))} * l`], ['h - 1', 'h + 0.2'], 'seam')),
  four((s, k, n) => [loft(`poot-${n}`, [ring(6, k ? '62 - l' : -28, k ? '28 - l' : -62, 34, 9, 9, `${s} * (b / 2 - 45)`), ring('h - 110', k ? '71 - l' : -19, k ? '19 - l' : -71, 52, 9, 9, `${s} * (b / 2 - 45)`), ring('h - 30', k ? '71 - l' : -19, k ? '19 - l' : -71, 52, 9, 9, `${s} * (b / 2 - 45)`)], 'oak'), glide(`glijder-${n}`, [`${s} * (b / 2 - 45)`, k ? '45 - l' : -45], 14, 6)]),
  both((s, i) => box(`zijregel-${i + 1}`, [`${s} * (b / 2 - 45) - 11`, `${s} * (b / 2 - 45) + 11`], ['71 - l', -71], ['h - 100', 'h - 30'], 'oak')), [-45, '45 - l'].map((y, i) => box(`langsregel-${i + 1}`, ['71 - b / 2', 'b / 2 - 71'], [`${y} - 11`, `${y} + 11`], ['h - 100', 'h - 30'], 'oak')),
  both((s, i) => batten(`draaglat-${i + 1}`, [`${s} * (b / 2 - 45) - 14`, `${s} * (b / 2 - 45) + 14`], ['60 - l', '-60'], [104, 130], 'oak')), set('onderblad', { countY: 6, stepY: '(l - 170) / 5', dy: '85 - l' }, batten('onderlat', ['24 - b / 2', 'b / 2 - 24'], ['-(l - 170) / 12', '(l - 170) / 12'], [130, 146], 'oak')),
], { note: `${SHAPE} De reeks maten is een gangbare keuze. ${MORE}`, types: [...sizes('Salontafel', 'Coffee table', BLH, [[900, 600, 400], [1200, 800, 400]], ['bijzettafel', 'koffietafel']), { ...type('Salontafel 1100 x 600 x 420, zwart onderstel', 'Coffee table 1100 x 600 x 420, black base', { b: 1100, l: 600, h: 420 }, ['1100x600x420', 'koffietafel', 'zwart'], '1100x600x420-zwart'), colours: Object.fromEntries(['poot', 'zijregel', 'langsregel', 'draaglat'].map((p) => [p, [0.07, 0.07, 0.075, 0.35]])) }] });

const HIGHX = 'b / 2 - 900';
renewed('balie', [
  box('plint', ['30 - b / 2', `${HIGHX} - 4`], ['60 - l', '76 - l'], [0, 82], 'dark'), box('front', X.map((x, i) => (i ? HIGHX : x)), ['18 - l', '40 - l'], [80, 'h - 30'], 'navy'),
  set('frontlatten', { countX: 'round((b - 900) / 52)', stepX: '(b - 900) / round((b - 900) / 52)', dx: '-b / 2 + (b - 900) / round((b - 900) / 52) / 2' }, batten('frontlat', [-16, 16], ['-l', '18.5 - l'], [86, 'h - 62'], 'oak', 3)),
  box('lichtprofiel', ['10 - b / 2', `${HIGHX} - 10`], ['-l - 20', '4 - l'], ['h - 38', 'h - 30'], 'alu'), box('lichtlijn', ['14 - b / 2', `${HIGHX} - 14`], ['-l - 16', '-l'], ['h - 39.5', 'h - 37'], 'lit'), pillow('toog', 'b - 880', ['280 - l', '-l - 30'], ['h - 30', 'h'], 'oak', { n: 90, r: 5, x: -460 }),
  box('front-laag', [HIGHX, 'b / 2'], ['300 - l', '322 - l'], [80, 720], 'navy'), box('plint-laag', [`${HIGHX} + 4`, 'b / 2 - 30'], ['340 - l', '356 - l'], [0, 82], 'dark'), range(2).map((i) => box(`frontnaad-${i + 1}`, [`b / 2 - ${300 * (i + 1)} - 1.5`, `b / 2 - ${300 * (i + 1)} + 1.5`], ['299.6 - l', '301 - l'], [84, 716], 'black')), pillow('blad-laag', 898, [0, '-l'], [720, 750], 'oak', { n: 90, r: 5, x: 'b / 2 - 449' }),
  pillow('werkblad', 'b - 902', [0, '41 - l'], [720, 745], 'white', { n: 90, r: 3, x: -451 }), grommet('kabeldoorvoer', ['-450', '110 - l', 745]),
  [['-b / 2', 40, 0], [`${HIGHX} - 25`, 40, 0], ['b / 2 - 25', 322, 0]].map(([x, y], i) => box(`wang-${i + 1}`, [x, `${x} + 25`], [`${y} - l`, -20], [0, 720], 'enamel')), [['-b / 2', '-b / 2 + 22'], [`${HIGHX} - 22`, HIGHX]].map((x, i) => box(`toogwang-${i + 1}`, x, ['40 - l', '270 - l'], [i ? 750 : 745, 'h - 30'], 'navy')),
  box('vakplank', ['22 - b / 2', `${HIGHX} - 22`], ['40 - l', '262 - l'], ['(h + 715) / 2 - 8', '(h + 715) / 2 + 8'], 'white'), set('vakken', { countX: 'round((b - 900) / 380) - 1', stepX: '(b - 944) / round((b - 900) / 380)', dx: '22 - b / 2 + (b - 944) / round((b - 900) / 380)' }, box('vakschot', [-6, 6], ['40 - l', '258 - l'], [745, 'h - 30'], 'white')),
  set('ladeblok-plaats', { dx: '260 - b / 2', swing: 180 }, pedestal('blok', ['l - 160', 40], 600)),
], { note: `${SHAPE} De reeks maten is een gangbare keuze. ${MORE} ${TINTS}`, types: sizes('Balie', 'Reception desk', BLH, [[1800, 800, 1100], [2800, 900, 1100], [4000, 900, 1150]], ['receptiebalie', 'ontvangstbalie']) });

const DEEP = 'min(d - 60, 340)';
/** A flame of w wide and k times the height of the fire, that leans to one side. */
const flame = (id, [x, y], w, k, sway, paint) => loft(id, [[0, 0.5, 0], [0.12, 0.9, 0.1], [0.28, 1, 0.3], [0.45, 0.8, 0.2], [0.62, 0.52, -0.3], [0.78, 0.3, -0.2], [0.9, 0.14, 0.5], [1, 0.03, 1]].map(([t, u, m]) => ring(`hv + 60 + ${mm(t * k)} * hr`, `${y} + ${mm(u * w * 0.28)}`, `${y} - ${mm(u * w * 0.28)}`, mm(u * w), 2, 2, `${x} + ${mm(m * sway)}`)), paint);
renewed('inbouwhaard', [
  facing('schouw', [[['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['-b / 2', 'h']], [['-br / 2', 'hv'], ['-br / 2', 'hv + hr'], ['br / 2', 'hv + hr'], ['br / 2', 'hv']]], '-d', 'd', 'cream'), box('vulling', ['-br / 2', 'br / 2'], [`${DEEP} - d + 12`, 0], ['hv', 'hv + hr'], 'cream'),
  facing('stookkast', [[['-br / 2', 'hv'], ['br / 2', 'hv'], ['br / 2', 'hv + hr'], ['-br / 2', 'hv + hr']], [['12 - br / 2', 'hv + 12'], ['12 - br / 2', 'hv + hr - 12'], ['br / 2 - 12', 'hv + hr - 12'], ['br / 2 - 12', 'hv + 12']]], '12 - d', DEEP, 'coated'), box('achterwand', ['12 - br / 2', 'br / 2 - 12'], [`${DEEP} - d`, `${DEEP} - d + 12`], ['hv + 12', 'hv + hr - 12'], 'iron'),
  set('ribben', { countX: 'round(br / 60)', stepX: '(br - 60) / (round(br / 60) - 1)', dx: '30 - br / 2' }, box('rib', [-9, 9], [`${DEEP} - d - 6`, `${DEEP} - d + 1`], ['hv + 12', 'hv + hr - 12'], 'iron')),
  facing('lijst', [[['-br / 2 - 15', 'hv - 15'], ['br / 2 + 15', 'hv - 15'], ['br / 2 + 15', 'hv + hr + 15'], ['-br / 2 - 15', 'hv + hr + 15']], [['3 - br / 2', 'hv + 3'], ['3 - br / 2', 'hv + hr - 3'], ['br / 2 - 3', 'hv + hr - 3'], ['br / 2 - 3', 'hv + 3']]], '-d - 8', 14, 'coated'), box('ruit', ['3 - br / 2', 'br / 2 - 3'], ['6 - d', '10 - d'], ['hv + 3', 'hv + hr - 3'], 'glass'),
  pillow('branderbed', 'br - 60', [`${DEEP} - d - 24`, '40 - d'], ['hv + 12', 'hv + 44'], 'iron', { n: 30, r: 4, low: 0 }), [[0, 0, 'black'], [28, 12, 'orange'], [54, -8, 'dark']].map(([x, y, paint], i) => set(`kolen-${i + 1}`, { countX: 'round((br - 160) / 86)', stepX: 86, countY: 3, stepY: `(${DEEP} - 110) / 3`, dx: `${x} - 43 * round((br - 160) / 86)`, dy: `90 + ${y} - d`, dz: 'hv + 40' }, roller(`kool-${i + 1}`, [[-15, 0], [-11, 9], [7, 12], [14, 0]], paint, [0, 0, 8], 5 + i))),
  rods('houtblok', [[['-0.34 * br', `0.28 * ${DEEP} - d`, 'hv + 82'], ['0.2 * br', `0.42 * ${DEEP} - d`, 'hv + 76']], [['-0.16 * br', `0.72 * ${DEEP} - d`, 'hv + 78'], ['0.36 * br', `0.6 * ${DEEP} - d`, 'hv + 84']], [['-0.1 * br', `0.3 * ${DEEP} - d`, 'hv + 132'], ['0.12 * br', `0.74 * ${DEEP} - d`, 'hv + 126']]], 56, 'bark', 12),
  rods('kopshout', [[['-0.3425 * br', `0.279 * ${DEEP} - d`, 'hv + 82.05'], ['-0.33 * br', `0.283 * ${DEEP} - d`, 'hv + 81.9']], [['0.35 * br', `0.602 * ${DEEP} - d`, 'hv + 83.9'], ['0.3625 * br', `0.599 * ${DEEP} - d`, 'hv + 84.05']]], 46, 'beech', 12),
  when('vuur', 'vu', [[-0.27, 0.45, 120, 0.42, 14], [-0.12, 0.6, 150, 0.6, -18], [0.03, 0.42, 130, 0.5, 16], [0.17, 0.62, 140, 0.56, 14], [0.29, 0.5, 110, 0.38, -14]].map(([x, y, w, k, s], i) => [flame(`vlam-${i + 1}`, [`${x} * br`, `${y} * ${DEEP} - d`], w, k, s, 'orange'), flame(`vlamkern-${i + 1}`, [`${x} * br + 6`, `${y} * ${DEEP} - d - ${mm(w * 0.17)}`], w * 0.55, k * 0.62, s * 0.7, 'yellow')])),
  pillow('plateau', 'b', ['-d', '-d - 300'], [0, 60], 'stone', { n: 90, r: 5, low: 0 }), border('roosterrand', [0, '-d', 'h - 230'], ['0.5 * br', 90], 9, 4, 'cream', 3), box('roostervlak', ['9 - 0.25 * br', '0.25 * br - 9'], ['-d - 0.6', '1 - d'], ['h - 266', 'h - 194'], 'black'), set('roosterlamellen', { countZ: 5, stepZ: 14.5, dy: '-d', dz: 'h - 262' }, box('roosterlamel', ['8 - 0.25 * br', '0.25 * br - 8'], [-3, 0], [0, 6], 'cream')),
  when('schouwbalk', 'sb', batten('balk', ['-br / 2 - 180', 'br / 2 + 180'], ['-d - 170', '1 - d'], ['hv + hr + 170', 'hv + hr + 290'], 'oak', 6)),
], { parameters: [yes('vu', 'vu', 'Vuur aan', 'Fire lit'), no('sb', 'sb', 'Houten schouwbalk', 'Timber mantel beam')] });

// --- School, lectern, checkout ----------------------------------------------------------------------
const wing = (s, i) => {
  const [x0, x1] = s > 0 ? [0, 'b / 4 - 20'] : ['20 - b / 4', 0];
  const [in0, in1] = s > 0 ? [16, 'b / 4 - 36'] : ['36 - b / 4', -16];
  return set(`vleugel-${i + 1}`, { dx: `${s} * (b / 4 + 14)`, dy: -30, swing: s > 0 ? '-a' : 'a' }, box(`zijvlak-${i + 1}`, [in0, in1], [-8, 8], ['z0 + 16', 'z0 + h - 16'], 'board'), facing(`vleugellijst-${i + 1}`, [[[x0, 'z0'], [x1, 'z0'], [x1, 'z0 + h'], [x0, 'z0 + h']], [[in0, 'z0 + 16'], [in0, 'z0 + h - 16'], [in1, 'z0 + h - 16'], [in1, 'z0 + 16']]], -11, 22, 'alu'),
    both((q, k) => ['z0 - 1', 'z0 + h - 25'].map((z, j) => box(`hoekdop-${4 * i + 2 * k + j + 1}`, q > 0 ? [`${s > 0 ? x1 : x0} - ${s > 0 ? 26 : 1}`, `${s > 0 ? x1 : x0} + ${s > 0 ? 1 : 26}`] : [s > 0 ? -1 : -25, s > 0 ? 25 : 1], [-12, 12], [z, `${z} + 26`], 'dark'))),
    s > 0 ? set('lijnen', { countZ: 'round((h - 160) / 100) + 1', stepZ: 100, dz: 'z0 + (h - 100 * round((h - 160) / 100)) / 2' }, box('lijn', [40, 'b / 4 - 60'], [-8.5, 8.5], [-1.5, 1.5], 'line'))
      : [set('ruiten-op', { countX: 'round((b / 4 - 160) / 100) + 1', stepX: 100, dx: '8 - b / 8 - 50 * round((b / 4 - 160) / 100)' }, box('ruit-op', [-1.5, 1.5], [-8.4, 8.4], ['z0 + 40', 'z0 + h - 40'], 'line')), set('ruiten-dwars', { countZ: 'round((h - 160) / 100) + 1', stepZ: 100, dz: 'z0 + (h - 100 * round((h - 160) / 100)) / 2' }, box('ruit-dwars', ['60 - b / 4', -40], [-8.6, 8.6], [-1.5, 1.5], 'line'))]);
};
renewed('schoolbord', [
  both((s, i) => [box(`wandrail-${i + 1}`, [`${s} * b / 8 - 32`, `${s} * b / 8 + 32`], [-9, 0], ['z0 - 220', 'z0 + h + 160'], 'alu'), box(`railgroef-${i + 1}`, [`${s} * b / 8 - 7`, `${s} * b / 8 + 7`], [-9.4, -8], ['z0 - 200', 'z0 + h + 140'], 'dark'), ['z0 - 226', 'z0 + h + 154'].map((z, k) => box(`raildop-${2 * i + k + 1}`, [`${s} * b / 8 - 35`, `${s} * b / 8 + 35`], [-12, 0], [z, `${z} + 12`], 'dark')), [0.15, 0.85].map((k, j) => box(`glijstuk-${2 * i + j + 1}`, [`${s} * b / 8 - 24`, `${s} * b / 8 + 24`], [-16, -9.2], [`z0 + ${k} * h - 40`, `z0 + ${k} * h + 40`], 'dark'))]),
  box('middenvlak', ['4 - b / 4', 'b / 4 - 4'], [-36, -15], ['z0 + 4', 'z0 + h - 4'], 'board'), facing('lijst', [[['-b / 4 - 12', 'z0 - 12'], ['b / 4 + 12', 'z0 - 12'], ['b / 4 + 12', 'z0 + h + 12'], ['-b / 4 - 12', 'z0 + h + 12']], [['4 - b / 4', 'z0 + 4'], ['4 - b / 4', 'z0 + h - 4'], ['b / 4 - 4', 'z0 + h - 4'], ['b / 4 - 4', 'z0 + 4']]], -40, 26, 'alu'), both((s, i) => ['z0 - 13', 'z0 + h - 13'].map((z, k) => box(`lijsthoek-${2 * i + k + 1}`, s > 0 ? ['b / 4 - 13', 'b / 4 + 13'] : ['-b / 4 - 13', '13 - b / 4'], [-41, -13], [z, `${z} + 26`], 'dark'))),
  both(wing), both((s, i) => ['z0 + 90', 'z0 + h / 2', 'z0 + h - 90'].map((z, k) => post(`scharnier-${3 * i + k + 1}`, [[`${z} - 38`, 0], [`${z} - 38`, 7], [`${z} + 38`, 7], [`${z} + 38`, 0]], 'chrome', { dx: `${s} * (b / 4 + 13)`, dy: -30 }))),
  sideways('krijtgoot', [[[-40, 'z0 - 14'], [-40, 'z0 - 40'], [-104, 'z0 - 40'], [-110, 'z0 - 34'], [-110, 'z0 - 20'], [-106, 'z0 - 20'], [-104, 'z0 - 34'], [-44, 'z0 - 36'], [-44, 'z0 - 14']]], '10 - b / 4', 'b / 2 - 20', 'alu'), both((s, i) => box(`gootdop-${i + 1}`, s > 0 ? ['b / 4 - 10', 'b / 4 - 6'] : ['6 - b / 4', '10 - b / 4'], [-111, -39], ['z0 - 41', 'z0 - 13'], 'dark')),
  [['white', 0], ['white', 95], ['yellow', 200], ['red', 290], ['blue', 380]].map(([paint, x], i) => roller(`krijt-${i + 1}`, [[0, 0], [0, 4], [1, 5], [76, 5], [77, 4], [77, 0]], paint, [`${x} - 420`, i % 2 ? -84 : -70, 'z0 - 30'], 10)), pillow('wisser', 130, [-50, -100], ['z0 - 35', 'z0 - 16'], 'cloth', { n: 12, r: 0, low: 3, x: 330 }), pillow('wissergreep', 130, [-50, -100], ['z0 - 16', 'z0 + 8'], 'beech', { n: 12, r: 7, low: 0, x: 330 }),
], { note: `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. ${TINTS}`, types: [[2000, 1000], [3000, 1200]].map(([b, h]) => type(`Schoolbord ${b} x ${h}`, `Blackboard ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'krijtbord', 'vijfvlaksbord'], `${b}x${h}`)) });

/** The underside of the sloping top of the lectern at a part k of its depth, and what lies over it. */
const slant = (k, up = 0) => [`-${k} * d`, `h - 180 + ${mm(150 * k + up)}`];
renewed('spreekgestoelte', [
  pillow('voet', 'b', [0, '-d'], [6, 40], 'walnut', { n: 40, r: 5, low: 0 }), both((s, i) => ['50 - d', -50].map((y, k) => glide(`glijder-${2 * i + k + 1}`, [`${s} * (b / 2 - 50)`, y], 16, 6))),
  both((s, i) => sideways(`zijpaneel-${i + 1}`, [[['-0.72 * d', 40], ['-0.16 * d', 40], slant(0.16), slant(0.72)]], s > 0 ? '0.36 * b - 20' : '-0.36 * b', 20, 'oak')), sideways('voorpaneel', [[['-0.72 * d', 40], ['-0.72 * d + 18', 40], ['-0.72 * d + 18', 'h - 80'], ['-0.72 * d', 'h - 73']]], '20 - 0.36 * b', '0.72 * b - 40', 'navy'),
  set('latten', { countX: 9, stepX: '(0.72 * b - 26) / 8', dx: '13 - 0.36 * b' }, batten('lat', [-13, 13], ['-0.72 * d - 16', '1 - 0.72 * d'], [46, 'h - 90'], 'oak', 3)),
  [0.1, 0.42, 0.7].map((k, i) => box(`legplank-${i + 1}`, ['20 - 0.36 * b', '0.36 * b - 20'], ['18 - 0.72 * d', '-0.18 * d'], [`40 + ${k} * (h - 300)`, `58 + ${k} * (h - 300)`], 'oak')),
  sideways('blad', [[['-d', 'h - 30'], ['4 - d', 'h - 33'], [-4, 'h - 182'], [0, 'h - 178'], [0, 'h - 154'], [-4, 'h - 150'], ['4 - d', 'h - 1'], ['-d', 'h - 4']]], '-b / 2', 'b', 'walnut'), sideways('leesvlak', [[slant(0.08, 29), slant(0.08, 32), slant(0.84, 32), slant(0.84, 29)]], '40 - b / 2', 'b - 80', 'teal'), sideways('leeslijst', [[[-26, 'h - 146'], [-26, 'h - 116'], [-12, 'h - 120'], [-12, 'h - 150']]], '20 - b / 2', 'b - 40', 'walnut'),
  both((s, i) => sideways(`blad-papier-${i + 1}`, [[slant(0.14, 31.5), slant(0.14, 33.5 - i * 0.6), slant(0.72, 33.5 - i * 0.6), slant(0.72, 31.5)]], s > 0 ? 4 : -196, 192, 'white')),
  post('microfoonvoet', [['h - 40', 0], ['h - 40', 24], ['h - 4', 24], ['h + 2', 20], ['h + 6', 9], ['h + 6', 0]], 'black', { dx: '0.3 * b', dy: '-0.9 * d' }), bar('microfoonhals', [['-0.9 * d', 'h'], ['-0.9 * d', 'h + 170'], ['-0.62 * d', 'h + 262']], 9, 'coated', { out: true, r: 90, dx: '0.3 * b' }), rods('microfoon', [[['0.3 * b', '-0.65 * d', 'h + 252'], ['0.3 * b', '-0.54 * d', 'h + 288']]], 18, 'dark', 14), rods('windkap', [[['0.3 * b', '-0.58 * d', 'h + 275'], ['0.3 * b', '-0.5 * d', 'h + 301']]], 32, 'black', 14),
  post('lampvoet', [['h - 40', 0], ['h - 40', 16], ['h + 3', 16], ['h + 3', 0]], 'black', { dx: '-0.3 * b', dy: '-0.9 * d' }), bar('lamphals', [['-0.9 * d', 'h'], ['-0.9 * d', 'h + 90'], ['-0.7 * d', 'h + 112']], 8, 'coated', { out: true, r: 40, dx: '-0.3 * b' }), pillow('lampkap', '0.3 * b', ['-0.64 * d', '-0.74 * d'], ['h + 104', 'h + 122'], 'coated', { n: 8, r: 5, low: 0, x: '-0.3 * b' }), pillow('lamplicht', '0.27 * b', ['-0.65 * d', '-0.73 * d'], ['h + 102', 'h + 105'], 'lit', { n: 8, r: 0, low: 0, x: '-0.3 * b' }),
], { note: `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. ${TINTS}` });

renewed('kassameubel', [
  pillow('romp', 'b', [0, '-0.6 * d'], [100, 'h - 60'], 'pale', { n: 50, r: 0, low: 3 }), pillow('plint', 'b - 80', [-40, '40 - 0.6 * d'], [0, 100], 'dark', { n: 50, r: 0, low: 0 }), set('naden', { countX: 3, stepX: 'b / 4', dx: '-b / 4' }, box('naad', [-1.5, 1.5], ['-0.6 * d - 0.5', 0.5], [104, 'h - 64'], 'dark')), both((q, i) => bar(`stootrail-${i + 1}`, [['30 - b / 2', 260], ['b / 2 - 30', 260]], 34, 'rubber', { dy: q > 0 ? -1 : '1 - 0.6 * d' })),
  pillow('rand', 'b', [0, '-0.6 * d'], ['h - 60', 'h'], 'chrome', { n: 50, r: 4, low: 0 }), sideways('band', [[['30 - 0.6 * d', 'h - 1'], [-30, 'h - 1'], [-30, 'h + 5'], ['30 - 0.6 * d', 'h + 5']]], '40 - b / 2', '0.65 * b - 62', 'rubber'), ['34 - b / 2', '0.15 * b - 16'].map((x, i) => set(`bandrol-${i + 1}-plaats`, { swing: 90, dx: x, dy: 0, dz: 'h - 4' }, roller(`bandrol-${i + 1}`, [['30 - 0.6 * d', 0], ['30 - 0.6 * d', 9], [-30, 9], [-30, 0]], 'chrome'))),
  both((q, i) => batten(`geleider-${i + 1}`, ['20 - b / 2', '0.15 * b'], q > 0 ? [-26, -8] : ['8 - 0.6 * d', '26 - 0.6 * d'], ['h - 1', 'h + 34'], 'chrome', 4)), [['red', -0.36], ['blue', -0.1]].map(([paint, x], i) => sideways(`beurtbalk-${i + 1}`, [[['70 - 0.6 * d', 'h + 5'], [-60, 'h + 5'], [-60, 'h + 44'], ['70 - 0.6 * d', 'h + 44']]], `${x} * b - 16`, 32, paint)),
  box('scanplaat', ['0.158 * b', '0.262 * b'], ['50 - 0.6 * d', -50], ['h - 1', 'h + 4'], 'chrome'), pillow('scanner', '0.078 * b', ['-0.3 * d + 105', '-0.3 * d - 105'], ['h + 3', 'h + 5.4'], 'pane', { n: 12, r: 0.6, low: 0, x: '0.21 * b' }), [30, 90, 150].map((deg, i) => set(`straal-${i + 1}-plaats`, { dx: '0.21 * b', dy: '-0.3 * d', dz: 'h + 5', swing: deg }, box(`straal-${i + 1}`, [-62, 62], [-1.5, 1.5], [0, 0.9 + i * 0.1], 'red'))),
  box('inpakvlak', ['0.27 * b', 'b / 2 - 24'], ['26 - 0.6 * d', -26], ['h - 1', 'h + 4'], 'chrome'), both((q, i) => batten(`inpakrand-${i + 1}`, ['0.27 * b', 'b / 2 - 10'], q > 0 ? [-26, -10] : ['10 - 0.6 * d', '26 - 0.6 * d'], ['h - 1', 'h + 60'], 'chrome', 4)), box('inpakkop', ['b / 2 - 24', 'b / 2 - 10'], ['26 - 0.6 * d', -26], ['h - 1', 'h + 60'], 'chrome'), rods('scheidingsarm', [[['0.285 * b', '-0.42 * d', 'h + 30'], ['b / 2 - 60', '-0.27 * d', 'h + 30']]], 34, 'black', 14), post('armspil', [['h', 0], ['h', 26], ['h + 50', 24], ['h + 50', 0]], 'chrome', { dx: '0.285 * b', dy: '-0.42 * d' }),
  post('schermzuil', [['h - 2', 0], ['h - 2', 46], ['h + 8', 46], ['h + 14', 20], ['h + 380', 20], ['h + 380', 0]], 'coated', { dx: '0.21 * b', dy: -46 }), box('schermarm', ['0.21 * b - 30', '0.21 * b + 30'], [-90, -40], ['h + 400', 'h + 460'], 'coated'), box('schermarm-voet', ['0.21 * b - 16', '0.21 * b + 16'], [-62, -30], ['h + 370', 'h + 410'], 'coated'), pad('schermkast', ['0.21 * b', -82, 'h + 440'], [350, 236], 24, 'black', { n: 40, r: 3 }), pad('scherm', ['0.21 * b', -105.4, 'h + 442'], [326, 206], 1.4, 'pane', { n: 60, r: 0.4 }),
  range(3).map((i) => box(`schermregel-${i + 1}`, ['0.21 * b - 146', `0.21 * b - ${40 + 30 * i}`], [-107.4, -106], [`h + ${500 - 34 * i}`, `h + ${514 - 34 * i}`], 'pale')), box('schermtoets', ['0.21 * b + 30', '0.21 * b + 146'], [-107.4, -106], ['h + 352', 'h + 410'], 'orange'),
  set('klantscherm-plaats', { dx: '0.21 * b', dy: -34, dz: 'h + 300', swing: 180 }, pad('klantscherm', [0, 0, 0], [190, 90], 22, 'black', { n: 20, r: 3 }), pad('klantbeeld', [0, -21.4, 0], [170, 70], 1.2, 'pane', { n: 30, r: 0.4 }), box('klantbedrag', [-20, 70], [-23.2, -22], [-14, 14], 'lit')),
  post('pinvoet', [['h - 2', 0], ['h - 2', 38], ['h + 6', 38], ['h + 12', 12], ['h + 170', 12], ['h + 170', 0]], 'coated', { dx: '0.315 * b', dy: -70 }), set('pin-plaats', { dx: '0.315 * b', dy: -62, dz: 'h + 176', swing: 180 }, falling('pinkantel', [0, 0], '0 - 55', pad('pinautomaat', [0, 24, 30], [84, 176], 34, 'dark', { n: 9, r: 6 }), pad('pinscherm', [0, -9.6, 76], [64, 46], 1.4, 'lit', { n: 12, r: 0.4 }), set('pintoetsen', { countX: 3, stepX: 21, countZ: 4, stepZ: 16, dx: -21, dy: -9.6, dz: -30 }, pad('pintoets', [0, 0, 0], [16, 11], 2.4, 'pale', { n: 5, r: 0.8, steps: 1 })))),
  pillow('kassablad', '0.2 * b', ['-0.6 * d', '-d'], ['h - 50', 'h - 26'], 'dark', { n: 40, r: 3, x: '0.21 * b' }), both((s, i) => box(`kassawang-${i + 1}`, [`0.21 * b + ${s} * 0.09 * b - 9`, `0.21 * b + ${s} * 0.09 * b + 9`], ['30 - d', '-0.6 * d'], [0, 'h - 50'], 'pale')), box('kassalade', ['0.12 * b + 12', '0.3 * b - 12'], ['40 - d', '-0.6 * d'], ['h - 170', 'h - 52'], 'dark'), pad('ladefront', ['0.21 * b', '40 - d', 'h - 111'], ['0.18 * b - 26', 112], 14, 'coated', { n: 50, r: 2 }), stud('ladeslot', ['0.21 * b', '26 - d', 'h - 88'], [[0, 0], [0, 11], [3, 11], [4, 0]], 'chrome'),
  when('kassanummer', 'kn', post('nummerpaal', [['h + 370', 0], ['h + 370', 16], ['h + 1010', 16], ['h + 1010', 0]], 'coated', { dx: '0.21 * b', dy: -46 }), pillow('nummerbak', 300, [59, -151], ['h + 1010', 'h + 1210'], 'lit', { n: 30, r: 5, x: '0.21 * b' }), both((s, i) => box(`cijfer-${i + 1}`, ['0.21 * b - 16', '0.21 * b + 16'], s > 0 ? [58, 60] : [-152, -150], ['h + 1040', 'h + 1180'], 'red'))),
], { parameters: [no('kn', 'kn', 'Verlicht kassanummer', 'Lit checkout number')], note: `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. ${TINTS}` });

// --- Lounger, bin, beds ----------------------------------------------------------------------------
const SLAT = '(0.62 * d - 20) / 9';
const BACK = '(0.36 * d - 16) / 9';
renewed('ligstoel', [
  both((s, i) => [batten(`ligger-${i + 1}`, [`${s} * (b / 2 - 20) - 20`, `${s} * (b / 2 - 20) + 20`], ['-d', '0'], ['hz - 110', 'hz - 20'], 'teak', 5), box(`poot-${2 * i + 1}`, [`${s} * (b / 2 - 60) - 20`, `${s} * (b / 2 - 60) + 20`], [-215, -145], [50, 'hz - 20'], 'teak'), box(`poot-${2 * i + 2}`, [`${s} * (b / 2 - 60) - 20`, `${s} * (b / 2 - 60) + 20`], ['140 - d', '210 - d'], [6, 'hz - 20'], 'teak'), glide(`glijder-${i + 1}`, [`${s} * (b / 2 - 60)`, '175 - d'], 18, 6),
    roller(`wiel-${i + 1}`, [[-14, 0], [-14, 74], [-12, 76], [12, 76], [14, 74], [14, 0]], 'teak', [`${s} * (b / 2 - 20)`, -180, 90]), roller(`wielband-${i + 1}`, [[-14, 76], [-14, 86], [-9, 90], [9, 90], [14, 86], [14, 76]], 'rubber', [`${s} * (b / 2 - 20)`, -180, 90]), roller(`wielnaaf-${i + 1}`, [[-17, 0], [-17, 13], [-14, 16], [14, 16], [17, 13], [17, 0]], 'chrome', [`${s} * (b / 2 - 20)`, -180, 90]),
    [-0.2, -0.88].map((k, j) => roller(`bout-${2 * i + j + 1}`, (s > 0 ? [[-1, 0], [-1, 9], [2, 9], [4, 5], [4, 0]] : [[-4, 0], [-4, 5], [-2, 9], [1, 9], [1, 0]]), 'chrome', [`${s} * b / 2`, `${k} * d`, 'hz - 65'])),
    batten(`tandlat-${i + 1}`, [`${s} * (b / 2 - 52) - 12`, `${s} * (b / 2 - 52) + 12`], ['-0.3 * d', '-0.115 * d'], ['hz - 100', 'hz - 68'], 'teak', 3), set(`tanden-${i + 1}`, { countY: 6, stepY: '0.028 * d', dx: `${s} * (b / 2 - 52)`, dy: '-0.28 * d', dz: 'hz - 68' }, box(`tand-${i + 1}`, [-12.4, 12.4], [-5, 5], [-14, 0.4], 'seam'))]),
  rods('wielas', [[['40 - b / 2', -180, 90], ['b / 2 - 40', -180, 90]]], 14, 'chrome', 12), ['0.5 * 70 + 140 - d', '-180'].map((y, i) => batten(`dwarsregel-${i + 1}`, ['80 - b / 2', 'b / 2 - 80'], [`${y} - 14`, `${y} + 14`], ['hz - 160', 'hz - 100'], 'teak', 3)), batten('kopregel', ['40 - b / 2', 'b / 2 - 40'], ['-28', '0'], ['hz - 100', 'hz - 34'], 'teak', 3),
  set('latten', { countY: 9, stepY: SLAT, dy: '-d + 5', dz: 'hz' }, batten('lat', X, ['0', `${SLAT} - 9`], [-20, 0], 'teak', 4), both((s, i) => post(`schroef-${i + 1}`, [[-1, 0], [-1, 4.5], [0.4, 4.5], [0.4, 0]], 'chrome', { dx: `${s} * (b / 2 - 20)`, dy: `(${SLAT} - 9) / 2` }))),
  falling('rug', ['-0.38 * d', 'hz'], 'a', both((s, i) => batten(`rugregel-${i + 1}`, [`${s} * (b / 2 - 98) - 14`, `${s} * (b / 2 - 98) + 14`], ['-14', '0.36 * d'], [-56, -20], 'teak', 3)), set('ruglatten', { countY: 9, stepY: BACK, dy: 14 }, batten('ruglat', ['44 - b / 2', 'b / 2 - 44'], ['0', `${BACK} - 9`], [-20, 0], 'teak', 4), both((s, i) => post(`rugschroef-${i + 1}`, [[-1, 0], [-1, 4.5], [0.4, 4.5], [0.4, 0]], 'chrome', { dx: `${s} * (b / 2 - 98)`, dy: `(${BACK} - 9) / 2` }))),
    when('rugkussen-aan', 'ku', plump('rugkussen', 'b - 70', ['0.36 * d + 10', 0], [0, 62], 'cream', { n: 14, puff: 9 }), plump('hoofdkussen', '0.62 * b', ['0.35 * d', '0.27 * d'], [48, 108], 'teal', { n: 7, puff: 11 }), [0.09, 0.18, 0.27].map((k, i) => box(`rugstik-${i + 1}`, ['50 - b / 2', 'b / 2 - 50'], [`${k} * d - 1.5`, `${k} * d + 1.5`], [40, 62.6], 'sand')))),
  roller('scharnieras', [['50 - b / 2', 0], ['50 - b / 2', 6], ['b / 2 - 50', 6], ['b / 2 - 50', 0]], 'chrome', [0, '-0.38 * d', 'hz - 38']),
  rods('steun', both((s) => [[`${s} * (b / 2 - 76)`, '-0.38 * d + 0.2 * d * cos(a) + 40 * sin(a)', 'hz + 0.2 * d * sin(a) - 40 * cos(a)'], [`${s} * (b / 2 - 76)`, '-0.38 * d + 0.24 * d * cos(a / 2)', 'hz - 72']]), 22, 'teak', 4), rods('steunas', [[['44 - b / 2', '-0.38 * d + 0.24 * d * cos(a / 2)', 'hz - 72'], ['b / 2 - 44', '-0.38 * d + 0.24 * d * cos(a / 2)', 'hz - 72']], [['112 - b / 2', '-0.38 * d + 0.2 * d * cos(a) + 40 * sin(a)', 'hz + 0.2 * d * sin(a) - 40 * cos(a)'], ['76 - b / 2', '-0.38 * d + 0.2 * d * cos(a) + 40 * sin(a)', 'hz + 0.2 * d * sin(a) - 40 * cos(a)']], [['b / 2 - 112', '-0.38 * d + 0.2 * d * cos(a) + 40 * sin(a)', 'hz + 0.2 * d * sin(a) - 40 * cos(a)'], ['b / 2 - 76', '-0.38 * d + 0.2 * d * cos(a) + 40 * sin(a)', 'hz + 0.2 * d * sin(a) - 40 * cos(a)']]], 14, 'chrome', 10),
  when('zitkussen-aan', 'ku', plump('zitkussen', 'b - 40', ['-0.38 * d - 8', '20 - d'], ['hz', 'hz + 62'], 'cream', { n: 16, puff: 9 }), [0.52, 0.66, 0.8, 0.92].map((k, i) => box(`zitstik-${i + 1}`, ['36 - b / 2', 'b / 2 - 36'], [`-${k} * d - 1.5`, `1.5 - ${k} * d`], ['hz + 40', 'hz + 62.6'], 'sand'))),
], { parameters: [no('ku', 'ku', 'Kussen', 'Cushion')], note: 'De maten zijn een eigen voorbeeld. De kleuren zijn een voorbeeld.', types: [type('Ligstoel 750 x 2050', 'Sun lounger 750 x 2050', { b: 750, d: 2050, hz: 350 }, ['750x2050', 'ligbed', 'zonnebed'], 'b750')] });

/** The body of the bin: up along the outside, over the rim and down inside; the handle takes the last 40 mm of the depth. */
const BIN = [[60, 0.73, 0.75, 14], [66, 0.75, 0.77, 6], [70, 0.755, 0.775, 6]];
const wall = (k) => [0.755 + 0.185 * k, 0.775 + 0.165 * k];
const binRing = (z, [u, v], o = 0, n = 9) => ring(z, `${mm(v / 2)} * l - ${40 + o}`, `${o} - ${mm(v / 2)} * l`, `${mm(u)} * b - ${2 * o}`, n);
const RIBBED = [0.16, 0.2, 0.62, 0.66];
renewed('rolcontainer', [
  loft('bak', [...BIN.map(([z, u, v, o]) => ring(z - 15, `${v / 2} * l - ${40 + o}`, `${o} - ${v / 2} * l`, `${u} * b - ${2 * o}`, 9)), ...RIBBED.flatMap((k, i) => { const z = `${mm(k)} * h`; return i % 2 ? [binRing(`${z} - 6`, wall(k), -5), binRing(z, wall(k), 0)] : [binRing(z, wall(k), 0), binRing(`${z} + 6`, wall(k), -5)]; }), binRing('h - 60', wall(0.95)), binRing('h - 60', wall(0.95), 6), binRing('0.4 * h', wall(0.4), 6), binRing('90', wall(0.05), 8)], 'dark'),
  loft('rand', [ring('h - 72', '0.47 * l - 40', '-0.47 * l', '0.945 * b', 10), ring('h - 66', 'l / 2 - 44', '4 - l / 2', 'b - 8', 12), ring('h - 60', 'l / 2 - 40', '-l / 2', 'b', 12), ring('h - 6', 'l / 2 - 40', '-l / 2', 'b', 12), ring('h', 'l / 2 - 44', '4 - l / 2', 'b - 8', 12), ring('h', '0.445 * l - 40', '-0.445 * l', '0.89 * b', 10), ring('h - 72', '0.445 * l - 40', '-0.445 * l', '0.89 * b', 10)], 'dark', 'ring'),
  set('kam', { countX: 11, stepX: '0.078 * b', dx: '-0.39 * b', dy: '-l / 2' }, box('kamtand', ['-0.016 * b', '0.016 * b'], [-1.5, 6], ['h - 57', 'h - 12'], 'black')), both((s, i) => pillow(`voet-${i + 1}`, 60, ['-0.25 * l', '-0.36 * l'], [0, 52], 'dark', { n: 6, r: 0, low: 6, x: `${s} * 0.27 * b` })),
  both((s, i) => box(`asblok-${i + 1}`, [`${s} * 0.25 * b - 22`, `${s} * 0.25 * b + 22`], ['l / 2 - dw / 2 - 70', 'l / 2 - dw / 2 + 24'], ['dw / 2 - 22', 'dw / 2 + 60'], 'dark')), rods('as', [[['22 - b / 2', 'l / 2 - dw / 2', 'dw / 2'], ['b / 2 - 22', 'l / 2 - dw / 2', 'dw / 2']]], 22, 'zinc', 14),
  both((s, i) => [roller(`wiel-${i + 1}`, [[-22, '0.34 * dw'], [-22, 'dw / 2 - 6'], [-17, 'dw / 2'], [17, 'dw / 2'], [22, 'dw / 2 - 6'], [22, '0.34 * dw']], 'rubber', [`${s} * (b / 2 - 40)`, 'l / 2 - dw / 2', 'dw / 2']), roller(`velg-${i + 1}`, [[-12, 0], [-12, '0.35 * dw'], [12, '0.35 * dw'], [12, 0]], 'grey', [`${s} * (b / 2 - 40)`, 'l / 2 - dw / 2', 'dw / 2']), roller(`naaf-${i + 1}`, [[-20, 0], [-20, 20], [-16, 26], [16, 26], [20, 20], [20, 0]], 'dark', [`${s} * (b / 2 - 40)`, 'l / 2 - dw / 2', 'dw / 2'])]),
  both((s, i) => box(`greepsteun-${i + 1}`, [`${s} * 0.36 * b - 13`, `${s} * 0.36 * b + 13`], ['l / 2 - 54', 'l / 2 - 10'], ['h - 30', 'h + 14'], 'dark')), roller('greep', [['-0.45 * b', 0], ['-0.45 * b', 13], ['-0.44 * b', 15], ['0.44 * b', 15], ['0.45 * b', 13], ['0.45 * b', 0]], 'dark', [0, 'l / 2 - 16', 'h + 6']),
  falling('dekselscharnier', ['l / 2 - 16', 'h + 6'], '0 - do', loft('deksel', [ring(-5, -22, '22 - l', 'b - 6', 12), ring(3, -20, '12 - l', 'b + 4', 12), ring(12, -20, '12 - l', 'b + 4', 12), ring([24, 18], -24, '26 - l', 'b - 18', 10), ring([44, 32], -50, '56 - l', '0.88 * b', 7), ring([55, 42], -90, '40 - 0.87 * l', '0.74 * b', 5), ring([58, 46], -150, '40 - 0.76 * l', '0.5 * b', 4)], 'leaf'), both((s, i) => pillow(`dekselarm-${i + 1}`, 46, [16, -70], [-15, 24], 'leaf', { n: 6, r: 6, x: `${s} * 0.25 * b` })), both((s, i) => pillow(`dekselrib-${i + 1}`, 16, [-90, '40 - 0.8 * l'], [30, '60'], 'leaf', { n: 8, r: 5, low: 0, x: `${s} * 0.2 * b` }))),
  pad('etiket', [0, '4 - 0.436 * l', '0.44 * h'], ['0.42 * b', '0.13 * h'], 6, 'white', { n: 24, r: 1 }), both((s, i) => box(`etiketregel-${i + 1}`, ['-0.16 * b', s > 0 ? '0.16 * b' : '0.06 * b'], ['-0.436 * l - 2.8', '-0.436 * l'], [`0.44 * h + ${s} * 0.028 * h - 0.012 * h`, `0.44 * h + ${s} * 0.028 * h + 0.012 * h`], 'grey')),
], { parameters: [slope('do', 'α', 'Deksel open', 'Lid open', 0, 0, 110)], note: `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. ${TINTS}`,
  types: [[480, 550, 930, 200, '120 l'], [580, 740, 1070, 200, '240 l']].flatMap(([b, l, h, dw, v]) => [['groen', 'green', [0.1, 0.32, 0.2, 0.35]], ['blauw', 'blue', [0.1, 0.27, 0.52, 0.35]], ['oranje', 'orange', [0.88, 0.4, 0.07, 0.35]], ['grijs', 'grey', [0.3, 0.31, 0.33, 0.35]]].map(([nl, en, c]) => ({ ...type(`Rolcontainer ${v}, deksel ${nl}`, `Wheeled bin ${v}, ${en} lid`, { b, l, h, dw }, [v, `${b}x${l}`, 'minicontainer', nl], `${v.replace(' ', '')}-${nl}`), colours: { deksel: c, dekselarm: c, dekselrib: c } }))) });

/** A bed with a slatted base, a mattress and bedding; `two` for one with two pillows. */
const bed = (two) => [
  both((s, i) => box(`hoofdstijl-${i + 1}`, [`${s} * (b / 2 - 30) - 30`, `${s} * (b / 2 - 30) + 30`], [-42, 0], [6, 1036], 'oak')), box('hoofdbord', ['60 - b / 2', 'b / 2 - 60'], [-33, -9], [350, 1036], 'oak'), pillow('hoofdlijst', 'b', [0, -46], [1034, 1050], 'oak', { n: 40, r: 4, low: 0 }), box('hoofdregel', ['60 - b / 2', 'b / 2 - 60'], [-39, -3], [350, 440], 'oak'),
  set('hoofdnaden', { countX: two ? 11 : 7, stepX: `(b - 120) / ${two ? 12 : 8}`, dx: `-(b - 120) * ${two ? '5 / 12' : '3 / 8'}` }, box('hoofdnaad', [-1.5, 1.5], [-33.5, -32], [440, 1034], 'seam')),
  both((s, i) => batten(`zijkant-${i + 1}`, [`${s} * (b / 2 - 13) - 13`, `${s} * (b / 2 - 13) + 13`], ['28 - l', '-42'], ['hm - 330', 'hm - 170'], 'oak', 3)), pillow('voeteind', 'b', ['28 - l', '-l'], ['hm - 330', 'hm - 130'], 'oak', { n: 90, r: 4 }), both((s, i) => [box(`poot-${i + 1}`, [`${s} * (b / 2 - 60) - 30`, `${s} * (b / 2 - 60) + 30`], ['28 - l', '88 - l'], [6, 'hm - 250'], 'oak'), [-21, '58 - l'].map((y, k) => glide(`glijder-${2 * i + k + 1}`, [`${s} * (b / 2 - ${k ? 60 : 30})`, y], 15, 6)), both((q, k) => stud(`beddebout-${2 * i + k + 1}`, [`${s} * (b / 2 - 60)`, '-l', `hm - 230 + ${q} * 45`], [[-1, 0], [-1, 9], [1.5, 9], [3, 6], [3, 0]], 'chrome'))]),
  both((s, i) => box(`draaglijst-${i + 1}`, [`${s} * (b / 2 - 41) - 15`, `${s} * (b / 2 - 41) + 15`], ['30 - l', -44], ['hm - 262', 'hm - 232'], 'pine')), set('lattenbodem', { countY: 'round((l - 200) / 105) + 1', stepY: '(l - 170) / round((l - 200) / 105)', dy: '80 - l', dz: 'hm - 232' }, batten('bedlat', ['28 - b / 2', 'b / 2 - 28'], [-32, 32], [0, 18], 'beech', 4)),
  two ? [box('middenbalk', [-22, 22], ['30 - l', -44], ['hm - 302', 'hm - 232'], 'pine'), box('middenpoot', [-22, 22], ['-l / 2 - 22', '-l / 2 + 22'], [6, 'hm - 302'], 'pine')] : null,
  loft('matras', [ring('hm - 214', -56, '36 - l', 'b - 72', 26), ring('hm - 210', -47, '27 - l', 'b - 54', 26), ring('hm - 206', -45, '25 - l', 'b - 50', 26), ring('hm - 110', -45, '25 - l', 'b - 50', 26), ring('hm - 12', -45, '25 - l', 'b - 50', 26), ring('hm - 5', -48, '28 - l', 'b - 56', 26), ring('hm', -58, '38 - l', 'b - 76', 26)], 'linen'), [-196, -24].map((z, i) => loft(`matrasbies-${i + 1}`, [ring(`hm - ${-z}`, -43, '23 - l', 'b - 46', 26), ring(`hm - ${-z - 6}`, -43, '23 - l', 'b - 46', 26)], 'cloth')),
  (two ? [-1, 1] : [0]).map((s, i) => plump(`hoofdkussen-${i + 1}`, two ? 'b / 2 - 90' : 'b - 180', [-60, -480], ['hm - 8', 'hm + 125'], 'linen', { n: 4.6, puff: 24, x: `${s} * b / 4` })),
  when('dekbed-aan', 'db', loft('dekbed', [ring('hm - 165', '-0.33 * l', '36 - l', 'b - 40', 22), ring('hm - 158', '-0.33 * l + 8', '31 - l', 'b - 30', 22), ring('hm - 129', '-0.33 * l + 12', '29 - l', 'b - 24', 22), ring('hm - 124', '-0.33 * l + 12', '12 - l', 'b - 24', 20), ring('hm - 20', '-0.33 * l + 12', '10 - l', 'b - 24', 18), ring('hm + 24', '-0.33 * l + 6', '26 - l', 'b - 50', 14), ring('hm + 46', '-0.33 * l - 14', '72 - l', 'b - 130', 11), ring('hm + 54', '-0.33 * l - 60', '180 - l', 'b - 330', 8)], 'cloth'),
    loft('dekbedomslag', [ring('hm - 120', '-0.32 * l + 14', '-0.32 * l - 160', 'b - 26', 20), ring('hm - 60', '-0.32 * l + 20', '-0.32 * l - 166', 'b - 20', 20), ring('hm - 10', '-0.32 * l + 20', '-0.32 * l - 166', 'b - 20', 18), ring('hm + 32', '-0.32 * l + 16', '-0.32 * l - 162', 'b - 44', 14), ring('hm + 58', '-0.32 * l', '-0.32 * l - 144', 'b - 120', 11), ring('hm + 66', '-0.32 * l - 40', '-0.32 * l - 108', 'b - 250', 8)], 'linen')),
];
const BEDDING = yes('db', 'db', 'Dekbed', 'Duvet');
const BEDNOTE = `${SHAPE} De reeks maten is een gangbare keuze. ${MORE} ${TINTS}`;
const beds = (nl, en, rows, alias) => rows.map(([b, l]) => type(`${nl} ${b} x ${l}`, `${en} ${b} x ${l}`, { b, l }, [`${b}x${l}`, ...alias], `${b}x${l}`));
renewed('eenpersoonsbed', bed(false), { parameters: [BEDDING], note: BEDNOTE, types: beds('Eenpersoonsbed', 'Single bed', [[900, 2150], [1000, 2250]], ['ledikant', 'bed']) });
renewed('tweepersoonsbed', bed(true), { parameters: [BEDDING], note: BEDNOTE, types: beds('Tweepersoonsbed', 'Double bed', [[1600, 2150], [1800, 2250], [2000, 2150]], ['ledikant', 'bed']) });

// --- Sport -----------------------------------------------------------------------------------------
const POST = (s) => [[[`${s} * (b / 2 - 42)`, '-0.09 * d', 60], [`${s} * (b / 2 - 60)`, '-0.2 * d', 'h - 150']]];
renewed('loopband', [
  both((s, i) => [pillow(`frame-${i + 1}`, '0.115 * b', [-20, '-d'], [34, 158], 'dark', { n: 30, r: 6, x: `${s} * 0.4425 * b` }), pillow(`stapstrook-${i + 1}`, '0.095 * b', ['-0.2 * d', '40 - d'], [157, 166], 'rubber', { n: 40, r: 2, low: 0, x: `${s} * 0.4425 * b` }), set(`strookribbels-${i + 1}`, { countX: 4, stepX: '0.018 * b', dx: `${s} * 0.4425 * b - 0.027 * b` }, box(`strookribbel-${i + 1}`, [-2, 2], ['60 - d', '-0.21 * d'], [165, 167.4], 'grey')), pillow(`eindkap-${i + 1}`, '0.12 * b', ['70 - d', '-d'], [30, 164], 'black', { n: 14, r: 10, x: `${s} * 0.4395 * b` })]),
  box('onderplaat', ['-0.386 * b', '0.386 * b'], ['80 - d', '-0.1 * d'], [70, 90], 'coated'), sideways('band', [[...arc(['78 - d', 124], 38, 90, 270, 10), ...arc(['-0.13 * d', 124], 38, -90, 90, 10)]], '-0.37 * b', '0.74 * b', 'rubber'), box('bandlijn', ['-0.36 * b', '0.36 * b'], ['-0.3 * d - 6', '6 - 0.3 * d'], [161, 162.5], 'pale'), roller('achterrol', [['-0.384 * b', 0], ['-0.384 * b', 30], ['-0.371 * b', 30], ['-0.371 * b', 12], ['0.371 * b', 12], ['0.371 * b', 30], ['0.384 * b', 30], ['0.384 * b', 0]], 'chrome', [0, '78 - d', 124]),
  loft('motorkap', [ring(34, -10, '-0.18 * d', 'b - 110', 12), ring(150, 0, '-0.195 * d', 'b - 100', 12), ring(172, 0, '-0.195 * d', 'b - 100', 12), ring([222, 190], -12, '-0.185 * d', 'b - 120', 10), ring([250, 200], -34, '-0.17 * d', 'b - 170', 8), ring([262, 212], -70, '-0.14 * d', 'b - 280', 6)], 'dark'), pillow('kaplijn', 'b - 96', [2, '-0.195 * d - 2'], [158, 166], 'red', { n: 12, r: 0, low: 0 }),
  both((s, i) => [rods(`stijl-${i + 1}`, POST(s), 58, 'pale', 18), rods(`leuning-${i + 1}`, [[[`${s} * (b / 2 - 60)`, '-0.185 * d', '0.68 * h + 20'], [`${s} * (b / 2 - 60)`, '-0.43 * d', '0.66 * h']], [[`${s} * (b / 2 - 60)`, '-0.43 * d', '0.66 * h'], [`${s} * (b / 2 - 60)`, '-0.45 * d', '0.66 * h - 40']]], 36, 'pale', 14), rods(`handgreep-${i + 1}`, [[[`${s} * (b / 2 - 60)`, '-0.27 * d', '0.673 * h + 14'], [`${s} * (b / 2 - 60)`, '-0.42 * d', '0.661 * h + 1.5']]], 44, 'rubber', 16), pillow(`stijlvoet-${i + 1}`, 78, ['-0.05 * d', '-0.14 * d'], [30, 178], 'dark', { n: 8, r: 8, x: `${s} * (b / 2 - 42)` }), roller(`transportwiel-${i + 1}`, [[-14, 0], [-14, 27], [-11, 30], [11, 30], [14, 27], [14, 0]], 'black', [`${s} * (b / 2 - 60)`, -24, 30]), glide(`stelvoet-${i + 1}`, [`${s} * 0.44 * b`, '110 - d'], 24, 36)]),
  roller('dwarsstang', [['60 - b / 2', 0], ['60 - b / 2', 17], ['b / 2 - 60', 17], ['b / 2 - 60', 0]], 'pale', [0, '-0.183 * d', '0.68 * h + 20']),
  falling('paneel-kantel', ['-0.24 * d - 40', 'h - 205'], '0 - 40', pad('paneelrug', [0, 54, 125], ['b - 150', 200], 24, 'dark', { n: 12, r: 6 }), pad('paneel', [0, 34, 125], ['b - 100', 262], 34, 'black', { n: 14, r: 8, steps: 3 }), pad('beeldscherm', [0, 1, 150], ['0.4 * b', 166], 2.4, 'pane', { n: 30, r: 0.8 }), [[-0.12, 0.05, 'orange', 194], [-0.12, 0.1, 'pale', 168], [-0.12, 0.02, 'pale', 142], [-0.12, 0.13, 'lit', 112]].map(([x0, x1, paint, z], i) => box(`schermregel-${i + 1}`, [`${x0} * b`, `${x1} * b`], [-2.2, 0], [z, z + 12], paint)),
    both((s, i) => [set(`toetsen-${i + 1}`, { countZ: 4, stepZ: 34, dx: `${s} * 0.27 * b`, dy: 1, dz: 98 }, pad(`toets-${i + 1}`, [0, 0, 0], ['0.075 * b', 22], 3.4, 'grey', { n: 7, r: 1 })), pad(`bidonhouder-${i + 1}`, [`${s} * 0.37 * b`, 1, 120], ['0.05 * b', 110], 1.6, 'dark', { n: 6, r: 0.5 })]), button('startknop', ['-0.07 * b', 1, 38], 15, 6, 'leaf', 2), button('stopknop', ['0.07 * b', 1, 38], 15, 6, 'red', 2), pad('noodstop', [0, 1, 34], [30, 42], 16, 'red', { n: 5, r: 4 })),
  rods('veiligheidskoord', [[[0, '-0.24 * d - 32', 'h - 190'], [40, '-0.27 * d - 34', 'h - 300']], [[40, '-0.27 * d - 34', 'h - 300'], [70, '-0.26 * d - 34', 'h - 330']]], 4, 'red', 6), pillow('koordklem', 22, ['-0.26 * d - 26', '-0.26 * d - 42'], ['h - 372', 'h - 326'], 'red', { n: 5, r: 4, x: 70 }),
], { note: `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. ${TINTS}` });

/** A shape round two circles in y and z, seen from the side. */
const casing = (id, [y1, z1, r1], [y2, z2, r2], x0, t, paint) => sideways(id, [[...arc([y2, z2], r2, 95, 262, 12), ...arc([y1, z1], r1, -88, 82, 12)]], x0, t, paint);
renewed('hometrainer', [
  ['-50', '50 - d'].map((y, i) => [roller(['voet-achter', 'voet-voor'][i], [['26 - b / 2', 0], ['26 - b / 2', 24], ['b / 2 - 26', 24], ['b / 2 - 26', 0]], 'coated', [0, y, 34]), both((s, k) => [roller(`voetdop-${2 * i + k + 1}`, (s > 0 ? [['b / 2 - 60', 0], ['b / 2 - 60', 31], ['b / 2 - 6', 33], ['b / 2', 26], ['b / 2', 0]] : [['-b / 2', 0], ['-b / 2', 26], ['6 - b / 2', 33], ['60 - b / 2', 31], ['60 - b / 2', 0]]), 'black', [0, y, 34]), i ? roller(`transportwiel-${k + 1}`, [[-10, 0], [-10, 22], [-8, 25], [8, 25], [10, 22], [10, 0]], 'grey', [`${s} * (b / 2 - 84)`, `${y} - 26`, 27]) : glide(`stelvoet-${k + 1}`, [`${s} * (b / 2 - 34)`, y], 20, 10)])]),
  rods('frame', [[[0, -50, 40], [0, '-0.4 * d', 190]], [[0, '-0.42 * d', 200], [0, '-0.25 * d', '0.62 * h - 170']], [[0, '-0.46 * d', 330], [0, '-0.8 * d', 'h - 260']]], 62, 'coated', 18), rods('voorvork', both((s) => [[[`${s} * 44`, '50 - d', 44], [`${s} * 44`, '-0.74 * d', 330]], [[`${s} * 44`, '-0.74 * d', 330], [`${s} * 22`, '-0.7 * d', '0.56 * h']]]).flat(), 32, 'coated', 14),
  roller('vliegwiel', [[-8, 0], [-8, 176], [-20, 184], [-20, 234], [-16, 240], [16, 240], [20, 234], [20, 184], [8, 176], [8, 0]], 'chrome', [0, '-0.74 * d', 330]), roller('vliegwielring', [[-20.6, 194], [-20.6, 206], [20.6, 206], [20.6, 194]], 'red', [0, '-0.74 * d', 330]), roller('wielas', [[-58, 0], [-58, 9], [-50, 14], [50, 14], [58, 9], [58, 0]], 'chrome', [0, '-0.74 * d', 330]),
  both((s, i) => [casing(`kettingkast-${i + 1}`, ['-0.4 * d', 280, 104], ['-0.74 * d', 330, 118], s > 0 ? 22 : -64, 42, 'dark'), casing(`kaststrook-${i + 1}`, ['-0.4 * d', 280, 80], ['-0.74 * d', 330, 94], s > 0 ? 63 : -65.6, 2.6, 'red'), casing(`kastvlak-${i + 1}`, ['-0.4 * d', 280, 74], ['-0.74 * d', 330, 88], s > 0 ? 64 : -66.6, 2.6, 'dark'),
    rods(`crank-${i + 1}`, [[[`${s} * 82`, '-0.4 * d', 280], [`${s} * 88`, `${s} * 150 - 0.4 * d`, 278]]], 24, 'chrome', 10), roller(`pedaalas-${i + 1}`, [['-60', 0], ['-60', 7], ['60', 7], ['60', 0]], 'chrome', [`${s} * 134`, `${s} * 150 - 0.4 * d`, 278], 10), pillow(`trapper-${i + 1}`, 92, [`${s} * 150 - 0.4 * d + 46`, `${s} * 150 - 0.4 * d - 46`], [264, 292], 'black', { n: 6, r: 5, x: `${s} * 146` }), bar(`pedaalband-${i + 1}`, [[`${s} * 146 - 48`, 280], [`${s} * 146 - 44`, 338], [`${s} * 146 + 44`, 338], [`${s} * 146 + 48`, 280]], 9, 'rubber', { r: 22, dy: `${s} * 150 - 0.4 * d - 18` })]),
  roller('trapas', [[-92, 0], [-92, 18], [-70, 24], [70, 24], [92, 18], [92, 0]], 'chrome', [0, '-0.4 * d', 280]),
  rods('zadelpen', [[[0, '-0.3 * d', '0.62 * h - 270'], [0, '-0.235 * d', '0.62 * h + 12']]], 34, 'chrome', 16), rods('zadelklem', [[[0, '-0.262 * d', '0.62 * h - 208'], [0, '-0.249 * d', '0.62 * h - 166']]], 74, 'black', 18), rods('zadelknop', [[[0, '-0.25 * d', '0.62 * h - 188'], [0, '-0.25 * d + 74', '0.62 * h - 176']]], 34, 'red', 8), box('zadelslede', [-24, 24], ['-0.36 * d', '-0.16 * d'], ['0.62 * h + 2', '0.62 * h + 22'], 'coated'),
  loft('zadel', [ring('0.62 * h + 18', '-0.14 * d', '-0.25 * d', 160, 3, 2.4), ring('0.62 * h + 30', '-0.125 * d', '-0.27 * d', 196, 3, 2.4), ring('0.62 * h + 52', '-0.12 * d', '-0.28 * d', 200, 3, 2.4), ring('0.62 * h + 66', '-0.13 * d', '-0.27 * d', 176, 3, 2.4), ring('0.62 * h + 72', '-0.15 * d', '-0.24 * d', 120, 3, 2.4)], 'black'), loft('zadelneus', [ring('0.62 * h + 20', '-0.18 * d', '-0.36 * d', 56, 3, 2), ring('0.62 * h + 34', '-0.17 * d', '-0.378 * d', 74, 3, 2), ring('0.62 * h + 50', '-0.17 * d', '-0.38 * d', 70, 3, 2), ring('0.62 * h + 63', '-0.18 * d', '-0.366 * d', 44, 3, 2)], 'black'),
  rods('stuurpen', [[[0, '-0.742 * d', 'h - 330'], [0, '-0.808 * d', 'h - 130']]], 40, 'chrome', 16), rods('stuurklem', [[[0, '-0.752 * d', 'h - 304'], [0, '-0.768 * d', 'h - 254']]], 80, 'black', 18), rods('stuurknop', [[[0, '-0.755 * d', 'h - 280'], [0, '-0.755 * d + 76', 'h - 268']]], 34, 'red', 8),
  rods('stuur', [[['-0.42 * b', '-0.8 * d', 'h - 150'], ['0.42 * b', '-0.8 * d', 'h - 150']], ...both((s) => [[`${s} * 0.42 * b`, '-0.8 * d', 'h - 150'], [`${s} * 0.42 * b`, '-0.92 * d', 'h - 66']]), ...both((s) => [[`${s} * 0.42 * b`, '-0.8 * d', 'h - 150'], [`${s} * 0.44 * b`, '-0.66 * d', 'h - 156']])], 26, 'coated', 14), rods('handvat', [...both((s) => [[`${s} * 0.42 * b`, '-0.83 * d', 'h - 129'], [`${s} * 0.42 * b`, '-0.925 * d', 'h - 62.5']]), ...both((s) => [[`${s} * 0.424 * b`, '-0.77 * d', 'h - 151.3'], [`${s} * 0.4407 * b`, '-0.655 * d', 'h - 156.2']])], 35, 'rubber', 14),
  set('scherm-plaats', { dy: '-0.835 * d', dz: 'h - 72', swing: 180 }, falling('scherm-kantel', [0, 0], '0 - 30', pad('schermkast', [0, 18, 6], [230, 150], 34, 'dark', { n: 9, r: 8, steps: 3 }), pad('scherm', [0, -15.4, 20], [176, 84], 1.6, 'pane', { n: 20, r: 0.5 }), [[-70, 30, 'orange', 38], [-70, 60, 'pale', 18], [-70, 10, 'pale', -2]].map(([x0, x1, paint, z], i) => box(`schermregel-${i + 1}`, [x0, x1], [-17.8, -16], [z, z + 9], paint)), set('knoppen', { countX: 5, stepX: 32, dx: -64, dy: -15.4, dz: -44 }, button('knop', [0, 0, 0], 8, 3, 'grey')))),
  bar('bidonbeugel', [[-34, '0.5 * h - 20'], [-34, '0.5 * h - 60'], [34, '0.5 * h - 60'], [34, '0.5 * h - 20']], 6, 'chrome', { r: 14, dy: '-0.57 * d' }), post('bidon', [['0.5 * h - 56', 0], ['0.5 * h - 56', 28], ['0.5 * h - 50', 33], ['0.5 * h + 60', 33], ['0.5 * h + 74', 30], ['0.5 * h + 78', 20], ['0.5 * h + 78', 0]], 'blue', { dy: '-0.57 * d' }), post('bidondop', [['0.5 * h + 77', 0], ['0.5 * h + 77', 27], ['0.5 * h + 92', 26], ['0.5 * h + 96', 10], ['0.5 * h + 112', 9], ['0.5 * h + 112', 0]], 'black', { dy: '-0.57 * d' }),
], { note: `De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product. ${TINTS}` });

// --- Bathroom and taps -----------------------------------------------------------------------------
/** An oval ring of w x h, r wide, from y over t. */
const oval = (id, [w, h], r, y, t, paint) => facing(id, [range(56).map((i) => (i * Math.PI) / 28), range(56).map((i) => (-i * Math.PI) / 28)].map((l, k) => l.map((a) => [`${Math.cos(a).toFixed(5)} * ((${w}) / 2 - ${k * r})`, `zo + h / 2 + ${Math.sin(a).toFixed(5)} * ((${h}) / 2 - ${k * r})`])), y, t, paint);
renewed('spiegel-ovaal', [
  pad('drager', [0, 0, 'zo + h / 2'], ['0.62 * b', '0.62 * h'], 15, 'grey', { n: 5, r: 0.6 }), both((s, i) => box(`ophanging-${i + 1}`, [`${s} * 0.15 * b - 22`, `${s} * 0.15 * b + 22`], [-13, 0], ['zo + 0.8 * h - 20', 'zo + 0.8 * h + 16'], 'zinc')),
  set('spiegelplaats', { lean: 90, swing: 90, dy: -15, dz: 'zo + h / 2' }, loft('spiegel', [ring(0, 'b / 2', '-b / 2', 'h', 2), ring(2.6, 'b / 2', '-b / 2', 'h', 2), ring(5, 'b / 2 - 16', '16 - b / 2', 'h - 32', 2)], 'mirror')),
  when('lijst', 'li', oval('lijstprofiel', ['b', 'h'], 12, -27, 27, 'black')), when('verlichting', 'vl', oval('lichtband', ['b - 60', 'h - 60'], 16, -20.6, 3, 'lit'), stud('schakelaar', [0, -20, 'zo + 0.09 * h'], [[-1, 0], [-1, 7], [0.8, 7], [0.8, 0]], 'lit')),
], { parameters: [no('li', 'li', 'Zwarte lijst', 'Black frame'), no('vl', 'vl', 'Verlichting in de spiegel', 'Lighting in the mirror')], note: `${SHAPE} De maat 600 x 1200 is overgenomen. ${MORE}`, types: [[400, 600], [600, 800], [800, 800], [900, 600]].map(([b, h]) => type(`Ovale spiegel ${b} x ${h}`, `Oval mirror ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'badkamerspiegel'], `${b}x${h}`)) });

/** A single lever mixer on a top at height z: its body h high and its spout u long. */
const mixer = ([x, y, z], h, u) => set('kraan-plaats', { dx: x, dy: y, dz: z },
  post('kraan', [[0, 0], [0, 25], [2, 26], [5, 25], [6, 22], [9, 20.5], [h - 14, 20], [h - 13, 19], [h - 12, 19], [h - 11, 20], [h - 4, 19.5], [h + 1, 17], [h + 4, 11], [h + 5, 0]], 'chrome'), bar('kraan-uitloop', [[-6, h - 38], [-u, h - 48], [-u, h - 66]], 20, 'chrome', { out: true, r: 14 }), post('straalbreker', [[0, 0], [0, 9], [2, 11.5], [12, 11.5], [13, 10.5], [13, 0]], 'chrome', { dy: -u, dz: h - 74 }), post('zeefje', [[0, 0], [0, 8], [2, 8], [2, 0]], 'dark', { dy: -u, dz: h - 74.6 }),
  post('hendelvoet', [[0, 0], [0, 9], [8, 8], [8, 0]], 'chrome', { dz: h + 3 }), loft('kraan-hendel', [ring([h + 6, h + 21], 11, -86, 11, 4, 5), ring([h + 7.5, h + 22], 13, -89, 15, 4, 5), ring([h + 10.5, h + 24], 13, -89, 15, 4, 5), ring([h + 12, h + 25], 11, -86, 11, 4, 5)], 'chrome'), stud('warm-koud', [0, -19.4, h - 7], [[0, 0], [0, 3], [0.9, 3], [0.9, 0]], 'red'));
/** An angle valve on the wall at x and z, with its knob and a pipe up to a height. */
const valve = (id, [x, z], paint, top) => [knob(id, [[-46, 0], [-46, 8], [-44, 9.5], [-39, 9.5], [-37, 12], [-19, 12.5], [-16, 11.5], [-14, 9], [-9, 9], [-8, 15], [-6, 20], [-3, 23.5], [0, 24], [0, 0]], 'chrome', { dx: x, dz: z }), node(`${id}-greep`, 'turn', { section: [[-64, 0], [-64, 11], [-62, 14], [-52, 14], [-48, 11], [-45, 9], [-45, 0]], sides: 10, dx: x, dz: z }, { material: 'chrome', axis: 'y' }), stud(`${id}-dop`, [x, -63.5, z], [[0, 0], [0, 7], [1.2, 7], [1.8, 5], [1.8, 0]], paint), post(`${id}-uit`, [[8, 0], [8, 8], [22, 8], [22, 12], [33, 12], [35, 8], [35, 0]], 'chrome', { dx: x, dy: -27, dz: z }), post(`${id}-buis`, [[`${z} + 30`, 0], [`${z} + 30`, 5], [top, 5], [top, 0]], 'chrome', { dx: x, dy: -27 })];
renewed('wastafel', [
  smooth('wastafel', [edge('zh - hk', 0, '-0.60 * l', '0.50 * b', 9, 5), ring('zh - hk + 8', 0, '-0.66 * l', '0.57 * b', 9, 5), ring('zh - 0.55 * hk', 0, '-0.90 * l', '0.86 * b', 9, 6), ring('zh - 0.3 * hk', 0, '-0.985 * l', '0.975 * b', 10, 7), ring('zh - 30', 0, '-l', 'b', 12, 8), edge('zh - 5', 0, '-l', 'b', 12, 8), edge('zh - 1', -1, '2 - l', 'b - 4', 12, 8), edge('zh', -4, '6 - l', 'b - 12', 12, 8),
    edge('zh', '-0.24 * l', '26 - l', 'b - 60', 6, 7), ring('zh - 5', '-0.245 * l', '31 - l', 'b - 70', 6, 7), ring('zh - 0.35 * hk', '-0.275 * l', '0.10 * l - l', '0.83 * b', 5, 6), ring('zh - 0.62 * hk', '-0.33 * l', '0.19 * l - l', '0.66 * b', 3.6, 4.6), ring('zh - hk + 28', '-0.40 * l', '0.30 * l - l', '0.40 * b', 2.6, 3), edge('zh - hk + 24', '-0.46 * l', '0.38 * l - l', '0.2 * b', 2, 2)], 'china'),
  post('afvoerplug', [[-3, 0], [-3, 24], [1, 32], [3, 29], [1, 24], [1, 0]], 'chrome', { dy: '-0.54 * l', dz: 'zh - hk + 25' }), post('afvoerstop', [[1, 0], [1, 5], [6, 5], [6, 23], [9, 22], [11, 14], [11.5, 0]], 'chrome', { dy: '-0.54 * l', dz: 'zh - hk + 25' }), stud('overloop', [0, '-0.262 * l', 'zh - 0.3 * hk'], [[-8, 0], [-8, 13], [3, 13], [5, 11], [5, 0]], 'chrome'), stud('overloopgat', [0, '-0.262 * l - 4', 'zh - 0.3 * hk'], [[0, 0], [0, 7.5], [1.6, 7.5], [1.6, 0]], 'black'),
  when('kraanset', 'kr', mixer([0, '-0.12 * l', 'zh - 0.5'], 110, 112)),
  when('sifon-zicht', 'zu == false', set('sifon-plaats', { dy: '-0.54 * l', dz: 'zh - hk - 175' }, post('sifon', [[0, 0], [0, 19], [3, 26], [6, 30], [10, 31.5], [24, 32], [25, 34.5], [27, 35], [34, 35], [36, 34.5], [37, 32], [100, 32], [108, 31], [113, 28], [118, 22], [120, 24], [134, 24], [137, 19], [138, 16], [172, 16], [172, 23], [182, 23], [184, 20], [184, 0]], 'chrome'), knob('sifonmoer', [[-52, 0], [-52, 22], [-49, 25], [-34, 25], [-32, 22], [-26, 22], [-26, 0]].map(([y, r]) => [-y, r]).reverse(), 'chrome', { dz: 88 })),
  bar('sifonbuis', [['30 - 0.54 * l', 'zh - hk - 87'], [0, 'zh - hk - 87']], 32, 'chrome', { out: true, di: 28 }), knob('rozet', [[-14, 17], [-14, 20], [-11, 22], [-8, 27], [-4, 35], [0, 36], [0, 17]], 'chrome', { dz: 'zh - hk - 87' })),
  valve('stopkraan-warm', [-90, 'zh - hk - 200'], 'red', 'zh - 0.6 * hk'), valve('stopkraan-koud', [90, 'zh - hk - 200'], 'blue', 'zh - 0.6 * hk'), both((s, i) => post(`wandbout-${i + 1}`, [['zh - 0.75 * hk', 0], ['zh - 0.75 * hk', 8], ['zh - 0.6 * hk', 8], ['zh - 0.6 * hk', 0]], 'zinc', { dx: `${s} * 0.2 * b`, dy: -14 })),
  when('zuil', 'zu', smooth('zuilkolom', [edge(0, -60, '-0.62 * l', '0.36 * b', 5, 3), edge(12, -60, '-0.62 * l', '0.36 * b', 5, 3), ring(80, -70, '-0.58 * l', '0.31 * b', 5, 2.8), ring('0.6 * (zh - hk)', -75, '-0.585 * l', '0.29 * b', 5, 2.8), edge('zh - hk + 8', -60, '-0.64 * l', '0.42 * b', 5, 3)], 'china')),
], { parameters: [yes('kr', 'kr', 'Kraan', 'Mixer tap'), no('zu', 'zu', 'Zuil onder de wastafel', 'Pedestal below the basin')], note: `${SHAPE} De reeks maten is een gangbare keuze.` });

/** The seat and the lid of a toilet: the hinge at y, the seat to the front and `od` the angle of the lid. */
const seat = (y, [front, w], z) => [loft('zitting', [ring(`${z} + 3`, `${y} - 6`, `${front} + 3`, `${w} - 8`, 3.2, 2.2), ring(`${z} + 7`, `${y} - 4`, front, `${w} - 2`, 3.2, 2.2), ring(`${z} + 15`, `${y} - 4`, front, `${w} - 2`, 3.2, 2.2), ring(`${z} + 20`, `${y} - 12`, `${front} + 12`, `${w} - 26`, 3, 2.2), ring(`${z} + 20`, `${y} - 42`, `${front} + 44`, `${w} - 92`, 2.5, 2.1), ring(`${z} + 14`, `${y} - 54`, `${front} + 56`, `${w} - 114`, 2.4, 2.1), ring(`${z} + 3`, `${y} - 54`, `${front} + 56`, `${w} - 114`, 2.4, 2.1)], 'white', 'ring'), four((s, k, n) => box(`stootdop-${n}`, [`${s} * 0.31 * (${w}) - 9`, `${s} * 0.31 * (${w}) + 9`], k ? [`${front} + 78`, `${front} + 92`] : [`${y} - 44`, `${y} - 30`], [`${z} - 1`, `${z} + 5`], 'grey')),
  falling('dekselscharnier', [`${y} + 2`, `${z} + 16`], '0 - od', loft('deksel', [ring(6, -10, `(${front}) - (${y}) + 1`, `${w} - 4`, 3.2, 2.2), ring(9, -4, `(${front}) - (${y}) - 3`, `${w} + 4`, 3.2, 2.2), ring(17, -4, `(${front}) - (${y}) - 3`, `${w} + 4`, 3.2, 2.2), ring(22, -8, `(${front}) - (${y}) + 4`, `${w} - 10`, 3.2, 2.2), ring(25, -26, `(${front}) - (${y}) + 30`, `${w} - 60`, 3, 2.1)], 'white'), both((s, i) => box(`dekselarm-${i + 1}`, [`${s} * 0.2 * (${w}) - 14`, `${s} * 0.2 * (${w}) + 14`], [-24, 4], [-4, 12], 'white'))),
  both((s, i) => roller(`scharnier-${i + 1}`, [[-26, 0], [-26, 9], [-24, 11], [24, 11], [26, 9], [26, 0]], 'chrome', [`${s} * 0.2 * (${w})`, `${y} + 2`, `${z} + 13`])), both((s, i) => post(`scharniervoet-${i + 1}`, [[`${z} - 1`, 0], [`${z} - 1`, 15], [`${z} + 3`, 15], [`${z} + 5`, 9], [`${z} + 12`, 9], [`${z} + 12`, 0]], 'chrome', { dx: `${s} * 0.2 * (${w})`, dy: `${y} + 2` }))];
/** The inside of a bowl from the rim down to the water, which starts `y` behind and has its rim at z. */
const bowl = (y, z, [f1, f2, f3] = [0.87, 0.76, 0.67]) => [edge(z, `-${y} * l`, '45 - l', 'b - 90', 2.4, 2.1), ring(`${z} - 8`, `-${y} * l + 6`, '40 - l', 'b - 78', 2.4, 2.1), ring(`${z} - 34`, `-${y} * l + 4`, '44 - l', 'b - 86', 2.4, 2.1), ring(`${z} - 80`, `-${y + 0.04} * l`, `-${f1} * l`, '0.62 * b', 2.3, 2), ring(`${z} - 130`, `-${y + 0.1} * l`, `-${f2} * l`, '0.44 * b', 2.1, 2), edge(`${z} - 178`, `-${y + 0.15} * l`, `-${f3} * l`, '0.28 * b', 2, 2)];
const water = (y, z, front = 0.725) => loft('water', [ring(`${z} - 150`, `-${mm(y + 0.115)} * l`, `-${front} * l`, '0.37 * b', 2, 2), ring(`${z} - 149`, `-${mm(y + 0.115)} * l`, `-${front} * l`, '0.37 * b', 2, 2)], 'glass');
const LID = (value, max) => slope('od', 'α', 'Deksel open', 'Lid open', value, 0, max);
renewed('toilet-staand', [
  smooth('pot', [edge(0, -60, '-0.70 * l', '0.62 * b', 6, 2.6), edge(10, -60, '-0.705 * l', '0.63 * b', 6, 2.6), ring('0.2 * zh', -64, '-0.69 * l', '0.58 * b', 6, 2.5), ring('0.45 * zh', -60, '-0.71 * l', '0.57 * b', 6, 2.4), ring('0.7 * zh', -20, '-0.86 * l', '0.78 * b', 7, 2.2), ring('0.88 * zh', -4, '-0.98 * l', '0.96 * b', 8, 2.2), ring('zh - 16', -2, '-l', 'b', 8, 2.2), edge('zh - 5', -2, '2 - l', 'b - 4', 8, 2.2), edge('zh', -6, '8 - l', 'b - 16', 8, 2.2), ...bowl(0.4, 'zh')], 'china'), water(0.4, 'zh'),
  seat('-0.33 * l', ['3 - l', 'b - 6'], 'zh'),
  loft('reservoir', [ring('zh - 2', -14, -158, '0.88 * b', 12, 9), ring('zh + 6', -6, -168, '0.93 * b', 12, 9), ring('zh + 30', -3, -174, '0.96 * b', 12, 9), ring('zh + hr - 34', 0, -180, 'b', 12, 9)], 'china'), box('reservoirnaad', ['8 - b / 2', 'b / 2 - 8'], [-172, -6], ['zh + hr - 36', 'zh + hr - 30'], 'grey'), loft('reservoirdeksel', [ring('zh + hr - 32', 0, -184, 'b + 6', 12, 9), ring('zh + hr - 30', 0, -186, 'b + 10', 12, 9), ring('zh + hr - 8', 0, -186, 'b + 10', 12, 9), ring('zh + hr - 2', -2, -182, 'b + 2', 12, 9), ring('zh + hr', -8, -174, 'b - 14', 12, 9)], 'china'),
  post('spoelring', [[-2, 0], [-2, 33], [3, 33], [5, 30], [5, 0]], 'chrome', { dy: -92, dz: 'zh + hr' }), both((s, i) => upright(`spoelknop-${i + 1}`, [[...range(13).map((k) => (k * Math.PI) / 12 - Math.PI / 2).map((a) => [mm(s * (1.2 + 24 * Math.cos(a) * (i ? 0.95 : 1))), mm(-92 + 26 * Math.sin(a))])]], 'zh + hr + 4', i ? 3 : 4.4, 'chrome')),
  both((s, i) => roller(`vloerbout-${i + 1}`, (s > 0 ? [[-8, 0], [-8, 12], [5, 12], [8, 9], [9, 0]] : [[-9, 0], [-8, 9], [-5, 12], [8, 12], [8, 0]]), 'chrome', [`${s} * 0.295 * b`, '-0.2 * l', 26])),
  valve('stopkraan', ['-b / 2 - 30', 'zh - 190'], 'blue', 'zh + 0.2 * hr'), rods('aanvoer', [[['-b / 2 - 30', -27, 'zh + 0.2 * hr'], ['30 - b / 2', -60, 'zh + 0.2 * hr']]], 10, 'chrome', 12),
], { parameters: [LID(0, 90)], note: `${SHAPE} De maten zijn een gangbare keuze.` });
renewed('wandcloset', [
  smooth('pot', [edge('zh - 345', 0, '-0.38 * l', '0.50 * b', 9, 3), ring('zh - 335', 0, '-0.42 * l', '0.55 * b', 9, 3), ring('zh - 250', 0, '-0.48 * l', '0.60 * b', 9, 2.8), ring('zh - 170', 0, '-0.65 * l', '0.72 * b', 9, 2.5), ring('zh - 100', 0, '-0.87 * l', '0.90 * b', 9, 2.3), ring('zh - 50', 0, '-0.975 * l', '0.985 * b', 9, 2.2), ring('zh - 16', 0, '-l', 'b', 9, 2.2), edge('zh - 5', -1, '2 - l', 'b - 4', 9, 2.2), edge('zh', -5, '8 - l', 'b - 16', 9, 2.2), ...bowl(0.24, 'zh', [0.81, 0.67, 0.53])], 'china'), water(0.24, 'zh', 0.61),
  seat('-0.12 * l', ['3 - l', 'b - 6'], 'zh'), both((s, i) => roller(`afdekdop-${i + 1}`, (s > 0 ? [[-14, 0], [-14, 11], [5, 11], [8, 8], [9, 0]] : [[-9, 0], [-8, 8], [-5, 11], [14, 11], [14, 0]]), 'chrome', [`${s} * 0.3 * b`, '-0.2 * l', 'zh - 236'])),
  when('bedieningspaneel', 'bp', pad('spoelplaat', [0, 0, 'zh + 580'], [246, 164], 13, 'white', { n: 26, r: 3 }), button('spoelring', [-34, -12, 'zh + 580'], 47, 3, 'chrome', 1), button('spoelknop', [-34, -14.4, 'zh + 580'], 42, 3, 'white', 1.5), button('spoelring-klein', [66, -12, 'zh + 580'], 32, 3, 'chrome', 1), button('spoelknop-klein', [66, -14.4, 'zh + 580'], 27, 3, 'white', 1.5)),
], { parameters: [LID(90, 95), no('bp', 'bp', 'Bedieningsplaat op de wand', 'Flush plate on the wall')], types: [[350, 490], [360, 540], [355, 700]].map(([b, l]) => type(`Wandcloset ${b} x ${l}`, `Wall-hung toilet ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'hangtoilet', 'wc'], `${b}x${l}`)), note: `${SHAPE} De andere maten zijn een gangbare keuze.` });

const hexagon = (sw) => range(6).map((i) => ((2 * i + 1) * Math.PI) / 6).map((a) => [mm((Math.cos(a) / Math.sqrt(3)) * sw), mm((Math.sin(a) / Math.sqrt(3)) * sw)]);
renewed('gevelkraan', [
  knob('rozet', [[-12, 0], [-12, 14], [-9, 22], [-5, 29], [-1, 31], [0, 31], [0, 0]], 'brass', { dz: 'zo + 60' }), node('aansluitmoer', 'turn', { section: [[-26, 0], [-26, 17], [-24, 19], [-13, 19], [-11, 17], [-11, 0]], sides: 6, dz: 'zo + 60' }, { material: 'brass', axis: 'y' }),
  knob('huis', [[-64, 0], [-64, 8], [-60, 14], [-54, 17], [-48, 19], [-36, 19], [-31, 15], [-25, 13], [-25, 0]], 'brass', { dz: 'zo + 60' }), bar('uitloop', [[-50, 'zo + 60'], [-75, 'zo + 58'], [-84, 'zo + 14']], 25, 'brass', { out: true, r: 14 }),
  set('mond', { dy: -84, dz: 'zo' }, post('slangtule', [[-24, 5], [-24, 10], [-21, 11.5], [-18, 9.6], [-15, 11.5], [-12, 9.6], [-9, 11.5], [-6, 9.6], [-4, 10], [-3, 15], [-3, 5]].reverse(), 'brass'), post('tulewartel', [[-5, 0], [-5, 16], [-3, 18], [11, 18], [13, 16], [13, 0]], 'brass'), set('wartelribbels', {}, range(12).map((i) => (i * Math.PI) / 6).map((a, i) => post(`wartelribbel-${i + 1}`, [[-2, 0], [-2, 1.6], [10, 1.6], [10, 0]], 'brass', { dx: mm(18 * Math.cos(a)), dy: mm(18 * Math.sin(a)) }))), post('uitloopring', [[12, 0], [12, 14.5], [18, 14.5], [20, 12], [20, 0]], 'brass')),
  set('bovendeel', { dy: -42, dz: 'zo + 60' }, post('bonnet', [[10, 0], [10, 15], [24, 14], [26, 12], [26, 0]], 'brass'), upright('pakkingmoer', [hexagon(27)], 24, 14, 'brass'), post('spindel', [[36, 0], [36, 9], [42, 8.5], [43, 5], [66, 5], [66, 0]], 'brass'), post('hendelnaaf', [[48, 0], [48, 9], [51, 11], [62, 11], [65, 9], [65, 0]], 'red'), roller('hendel', [[-34, 0], [-34, 5], [-31, 7.5], [-22, 7.5], [-14, 5.5], [14, 5.5], [22, 7.5], [31, 7.5], [34, 5], [34, 0]], 'red', [0, 0, 56]), post('hendelschroef', [[64, 0], [64, 5], [67, 5], [68.5, 3], [68.5, 0]], 'chrome')),
  when('koppeling', 'sk', set('koppeling-plaats', { dy: -84, dz: 'zo' }, post('koppelstuk', [[-62, 7], [-62, 13], [-58, 15], [-34, 15], [-30, 18], [-12, 18], [-9, 14], [-9, 7]].reverse(), 'yellow'), post('koppelring', [[-30, 17], [-30, 19.5], [-16, 19.5], [-16, 17]].reverse(), 'dark'), bar('tuinslang', [[0, -40], [0, 'if(zo > 260, -190, -100)']], 19, 'leaf', { di: 13 }))),
], { parameters: [no('sk', 'sk', 'Tuinslang met koppeling', 'Garden hose with connector')] });

export const FAMILIES = tidy(FAMILY);
/** The sentences of the notes in English. */
export const ENGLISH = {
  'Een algemene vorm; de vorm van een echt product wijkt af.': 'A general shape; the shape of a real product differs.',
  'De maten zijn een gangbare keuze.': 'The sizes are a common choice.',
  'De reeks maten is een gangbare keuze.': 'The range of sizes is a common choice.',
  'De andere maten zijn een gangbare keuze.': 'The other sizes are a common choice.',
  'De maten zijn een eigen voorbeeld.': 'The sizes are an example of our own.',
  'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.': 'The sizes are an example of our own; the shape does not stand for an existing product.',
  'De toegevoegde maten zijn een eigen voorbeeld.': 'The added sizes are an example of our own.',
  'De kleuren zijn een voorbeeld.': 'The colours are an example.',
  'De maat 1500 x 1050 is overgenomen.': 'The size 1500 x 1050 is taken over from the source.',
  'De maat 910 x 610 x 1232 is overgenomen.': 'The size 910 x 610 x 1232 is taken over from the source.',
  'De maat 915 x 610 x 2286 is overgenomen.': 'The size 915 x 610 x 2286 is taken over from the source.',
  'De maat 600 x 1200 is overgenomen.': 'The size 600 x 1200 is taken over from the source.',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-renew-interior.mjs')) writeFamilies(FAMILIES);
