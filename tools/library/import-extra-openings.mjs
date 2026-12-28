// Doors, windows and facade parts that are asked for less often, or by one trade: automatic and fire
// sliding doors, light tubes, roof balconies, leaves in a curtain wall, swing doors, odd shapes of
// windows, wicket doors, folding doors, cold store doors, glazed partitions and folded cladding.
//   node tools/library/import-extra-openings.mjs
// The outside is on the side of -y, x runs along the width with 0 in the middle and z = 0 is the
// underside, unless a note says otherwise. What moves stands in a pose of its own, with a joint.
import { box, length, no, size, slope, tidy, whole, wide, yes } from './climate.mjs';
import { IFC, SFB, T, node, type, writeFamilies } from './import-library-parts.mjs';
import { rods } from './machines.mjs';
import { PAINTS, both, range, set } from './paints.mjs';
import { bar, facing, knob, post, rounded, sideways, soft, upright } from './shapes.mjs';

const READ = '2026-12-28';
const OURS = { name: 'OpenAEC', consulted: READ, use: 'Eigen maten als voorbeeld' };
const page = (name, url, use) => ({ name, url, consulted: READ, use });
const SHAPE = 'Een algemene vorm; de vorm van een echt product wijkt af.';

/** Paints next to the shared ones: material, colour, how much it shines and the render material. */
const MINE = {
  graphite: ['metaal-aluminium', 0.21, 0.22, 0.24, 0.5, 'poedercoating-antraciet'], whitealu: ['metaal-aluminium', 0.92, 0.92, 0.91, 0.55, 'poedercoating-wit'], silver: ['metaal-aluminium', 0.72, 0.74, 0.76, 0.65, 'aluminium-geanodiseerd'], blackalu: ['metaal-aluminium', 0.07, 0.07, 0.075, 0.5, 'poedercoating-zwart'],
  clear: ['glas-helder', 0.72, 0.84, 0.86, 0.95, 'glas-helder'], frosted: ['glas-mat', 0.9, 0.93, 0.93, 0.4, 'glas-gezandstraald'], amberglass: ['glas-helder', 0.93, 0.7, 0.22, 0.9, 'glas-brons'], greenglass: ['glas-helder', 0.62, 0.8, 0.62, 0.9, 'glas-groen'], redglass: ['glas-helder', 0.72, 0.12, 0.12, 0.9, 'lampglas-rood'], blueglass: ['glas-helder', 0.2, 0.36, 0.66, 0.9, 'glas-blauw'],
  whitewood: ['hout-meranti', 0.94, 0.94, 0.92, 0.55, 'lak-wit'], greenwood: ['hout-meranti', 0.13, 0.25, 0.2, 0.55, 'lak-donkergroen'], rawpine: ['hout-vuren', 0.86, 0.71, 0.48, 0.4, 'hout-vuren'], doorwood: ['hout-plaatmateriaal-mdf', 0.86, 0.87, 0.87, 0.5, 'lak-lichtgrijs'],
  sheetgrey: ['staal-gelakt', 0.62, 0.65, 0.67, 0.5, 'lak-middengrijs'], sheetwhite: ['staal-gelakt', 0.93, 0.94, 0.94, 0.6, 'lak-wit'], sheetblue: ['staal-gelakt', 0.13, 0.27, 0.44, 0.55, 'lak-donkerblauw'], sheetdark: ['staal-gelakt', 0.2, 0.21, 0.23, 0.5, 'poedercoating-antraciet'], blacksteel: ['staal-gelakt', 0.05, 0.05, 0.055, 0.45, 'poedercoating-zwart'], firered: ['staal-gelakt', 0.7, 0.12, 0.1, 0.55, 'lak-signaalrood'], warnyellow: ['staal-gelakt', 0.94, 0.72, 0.06, 0.55, 'lak-machinegeel'],
  foam: ['isolatie-pir', 0.93, 0.85, 0.6, 0.05], wool: ['isolatie-steenwol', 0.62, 0.56, 0.42, 0.05], lead: ['metaal-lood', 0.36, 0.38, 0.4, 0.35], solder: ['metaal-lood', 0.62, 0.64, 0.66, 0.6], mirror: ['metaal-aluminium', 0.9, 0.92, 0.94, 0.98, 'spiegel'], acrylic: ['kunststof-pmma', 0.86, 0.92, 0.94, 0.95, 'glas-helder'], opal: ['kunststof-pmma', 0.97, 0.97, 0.95, 0.5, 'glas-opaal'], strip: ['kunststof', 0.72, 0.84, 0.88, 0.9, 'glas-blauw'],
  plastic: ['kunststof-pvc-hard', 0.93, 0.94, 0.94, 0.5, 'kunststof-wit-glans'], core: ['kunststof-pe', 0.12, 0.12, 0.13, 0.2, 'kunststof-zwart-mat'], cladding: ['metaal-aluminium', 0.6, 0.62, 0.64, 0.6, 'lak-middengrijs'],
};
/** The nodes with their materials, and the colour of each part; parts of one name with two paints keep a colour each. */
function painted(parts) {
  const paints = new Map();
  const nodes = parts.flat(9).filter(Boolean).map((n) => {
    const name = n.inputs.find((i) => i.name === 'material')?.text;
    const paint = MINE[name] ?? PAINTS[name];
    if (!paint) return n;
    paints.set(n.id, [name, paint]);
    return { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: paint[0] } : i)) };
  });
  const base = (id) => id.replace(/-\d+$/, '');
  const names = new Map();
  for (const [id, [name]] of paints) names.set(base(id), (names.get(base(id)) ?? new Set()).add(name));
  return { nodes, colours: Object.fromEntries([...paints].map(([id, [, paint]]) => [names.get(base(id)).size > 1 ? id : base(id), paint.slice(1)])) };
}
const component = (id, [folder, code, ifc, material, category = 'windows'], name, text, parameters, parts, types, { note, sources = [], joints = [], formulas = [], preview = types[0].id, lod = 350, colours = {} }) => {
  const made = painted(parts);
  return {
    id, name, text, folder, category, lod, material, preview, classification: [IFC(ifc), SFB(code)], parameters, formulas, nodes: made.nodes, colours: { ...made.colours, ...colours }, types,
    note, sources: [...sources, OURS], ...(joints.length ? { motion: { joints } } : {}),
  };
};
const turns = (id, parameter, pose, axis = 'Z', needs) => ({ id, kind: 'rotate', parameter, pose, axis, ...(needs ? { needs } : {}) });
const slides = (id, parameter, pose, axis = 'X', needs) => ({ id, kind: 'slide', parameter, pose, axis, ...(needs ? { needs } : {}) });

// --- Settings that come back --------------------------------------------------------------------
const WIDE = (v, a, z) => wide('b', 'b', 'Breedte', 'Width', v, a, z);
const HIGH = (v, a, z) => wide('h', 'h', 'Hoogte', 'Height', v, a, z);
const OPEN = (max = 90, v = 0, min = 0) => slope('open', 'β', 'Openingshoek', 'Opening angle', v, min, max);
const PERCENT = { ...wide('open', 's', 'Opening', 'Opening', 0, 0, 100), kind: 'number', unit: '%' };
const RIGHT = no('rechts', 'rechts', 'Scharnieren rechts', 'Hinges at the right');
const HAND = '(if(rechts, 1, -1))';
/** A plain number that follows from the other settings. */
const ratio = (name, symbol, nl, en) => ({ ...length(name, symbol, nl, en), kind: 'number', unit: '1' });
const count = (name, symbol, nl, en) => ({ ...ratio(name, symbol, nl, en), kind: 'integer' });
const made = (parameter, expression) => ({ parameter, expression });

// --- Shapes ----------------------------------------------------------------------------------------
const when = (id, test, ...parts) => set(id, { countX: `if(${test}, 1, 0)` }, ...parts);
const plus = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a + b : `${a} + ${b}`);
const corners = ([x0, x1], [z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const inside = ([x0, x1], [z0, z1], d) => [[`${x0} + ${d}`, `${x1} - (${d})`], [`${z0} + ${d}`, `${z1} - (${d})`]];
const moved = (loop, x, z) => loop.map(([a, b]) => [`${x} + ${a}`, `${z} + ${b}`]);
/** A window with cut corners round (x, z). */
const bevelled = (w, t, r, x, z) => [[-1, -1, 0], [1, -1, 1], [1, 1, 0], [-1, 1, 1]].flatMap(([sx, sy, k]) => { const p = [[`${x} + ${sx} * (${w} / 2 - ${r})`, `${z} + ${sy} * ${t} / 2`], [`${x} + ${sx} * ${w} / 2`, `${z} + ${sy} * (${t} / 2 - ${r})`]]; return k ? p : p.reverse(); });
const circle = (r, x = 0, z = 0, n = 28) => range(n).map((i) => (i * 2 * Math.PI) / n).map((a) => [`${x} + ${Math.cos(a).toFixed(5)} * (${r})`, `${z} + ${Math.sin(a).toFixed(5)} * (${r})`]);
/** Four profiles with mitred corners round a rectangle; a corner of the section is the distance inwards and the place y, against the clock. */
const mitred = (id, [x0, x1], [z0, z1], section, paint, y = 0) => [['x', 1, z0, x0, x1], ['x', -1, z1, x0, x1], ['z', 1, x0, z0, z1], ['z', -1, x1, z0, z1]]
  .map(([axis, side, at, from, to], i) => node(`${id}-${i + 1}`, 'strut', { section: section.map(([u, v]) => [u, plus(y, v)]), side, at, from, to, mitreFrom: 1, mitreTo: -1 }, { axis, material: paint }));
/** A round thing on a face at y, towards the outside or with `back` towards the inside; corners as the distance to that face and the radius. */
const stud = (id, [x, y, z], section, paint, back = false) => knob(id, back ? section : section.map(([out, r]) => [`-(${out})`, r]).reverse(), paint, { dx: x, dy: y, dz: z });
const button = (id, at, r, t, paint, back) => stud(id, at, [[-1, 0], [-1, r], [t - 1, r], [t, r - 1], [t, 0]], paint, back);
/** Parts drawn round the origin that turn round a line along x and then go to (y, z). */
const rolled = (id, [y, z], angle, ...parts) => set(id, { dy: y, dz: z, swing: -90 }, ...set(`${id}-kantel`, { lean: `-1 * (${angle})` }, ...set(`${id}-terug`, { swing: 90 }, ...parts)));
/** Parts that turn round a line along x at (y, z), drawn at their own place; a positive angle takes what is above it to the outside. The joint is the pose `id`-kantel. */
const tipped = (id, [y, z], angle, ...parts) => rolled(id, [y, z], angle, ...set(`${id}-nul`, { dy: `-1 * (${y})`, dz: `-1 * (${z})` }, ...parts));
/** A leaf w wide that turns round an upright line at (x, y): `hand` is 1 with its hinges at the right, `into` 1 when it goes inwards. Its parts have x = 0 in the middle of the leaf. */
const hinged = (id, [x, y, z], w, hand, angle, into, ...parts) => set(id, { dx: `${x} + ${hand} * (${w}) / 2`, dy: y, dz: z, swing: `-1 * ${into} * ${hand} * (${angle})` }, ...set(`${id}-midden`, { dx: `-1 * ${hand} * (${w}) / 2`, dy: `-1 * (${y})` }, ...parts));

/** Double glass: two leaves and the spacer between them. */
const unit = (id, x, z, y, t, { leaf = 4, e = 3, w = 12, paint = 'clear' } = {}) => [
  box(`${id}ruit-1`, x, [y, plus(y, leaf)], z, paint), box(`${id}ruit-2`, x, [plus(y, t - leaf), plus(y, t)], z, paint),
  facing(`${id}afstandhouder`, [corners(...inside(x, z, e)), corners(...inside(x, z, e + w))], plus(y, leaf), t - 2 * leaf, 'silver'),
];
/** A leaf of aluminium profiles q wide and t thick round double glass, its front at y. */
const leaf = (id, x, z, y, { q = 60, t = 45, g = 24, paint = 'graphite', single = false } = {}) => {
  const r = (t - g - 2) / 2;
  return [
    mitred(`${id}-lijst`, x, z, [[0, 0], [q - 2, 0], [q, 2], [q, r], [q - 16, r], [q - 16, t], [0, t]], paint, y),
    mitred(`${id}-glaslat`, x, z, [[q - 15.8, r + g + 2], [q, r + g + 2], [q, t - 4], [q - 4, t - 0.4], [q - 15.8, t - 0.4]], paint, y),
    mitred(`${id}-rubber`, x, z, [[q - 14, r], [q + 1.5, r], [q + 1.5, r + 1], [q - 14, r + 1]], 'rubber', y), mitred(`${id}-binnenrubber`, x, z, [[q - 14, r + g + 1], [q + 1.5, r + g + 1], [q + 1.5, r + g + 2], [q - 14, r + g + 2]], 'rubber', y),
    single ? box(`${id}-ruit`, ...[inside(x, z, q - 12)].flatMap(([a, b]) => [a, [plus(y, r + 1), plus(y, r + g + 1)], b]), 'clear') : unit(`${id}-`, ...inside(x, z, q - 12), plus(y, r + 1), g),
  ];
};
/** Lever handles at both faces, or at one, on a rose with a cylinder below; `way` is the side the lever points to. */
const levers = (id, [x, z], [y0, y1], way, { paint = 'chrome', cylinder = true, faces = [-1, 1], long = 125 } = {}) => faces.map((s, i) => {
  const [back, y] = [s > 0, s > 0 ? y1 : y0];
  const n = i + 1;
  return [
    stud(`${id}-rozet-${n}`, [x, y, z], [[-0.5, 0], [-0.5, 26], [7, 26], [9, 24], [9, 0]], paint, back), stud(`${id}-hals-${n}`, [x, y, z], [[8, 0], [8, 9.5], [50, 9.5], [50, 0]], paint, back),
    bar(`${id}-kruk-${n}`, [[`${x} - 9.5 * ${way}`, z], [`${x} + ${long} * ${way}`, z]], 19, paint, { dy: plus(y, s * 50) }),
    cylinder ? [stud(`${id}-cilinderrozet-${n}`, [x, y, `${z} - 75`], [[-0.5, 0], [-0.5, 26], [6, 26], [8, 24], [8, 0]], paint, back), facing(`${id}-cilinder-${n}`, [moved(rounded(10, 30, 4.9), x, `${z} - 78`)], s > 0 ? plus(y, 8) : plus(y, -11), 3, 'brass')] : null,
  ];
});
/** A window handle on the inside face y; `up` lets it stand across, as when a window is open. */
const windowHandle = (id, [x, y, z], turn = '-90', paint = 'chrome') => set(`${id}-plaats`, { dx: x, dy: y, dz: z }, facing(`${id}-rozet`, [rounded(30, 70, 12)], -0.5, 10.5, paint), stud(`${id}-hals`, [0, 0, 0], [[9, 0], [9, 9], [36, 9], [36, 0]], paint, true),
  set(`${id}-stand`, { dy: 40, lean: turn }, facing(`${id}-greep`, [[[-11, -9], [-8, -11], [105, -8], [112, -5], [112, 5], [105, 8], [-8, 11], [-11, 9]]], -8, 14, paint)));
/** An upright tube as a pull handle at x, `out` before the face y on the side s, from z0 to z1. */
const pull = (id, [x, y], [z0, z1], s, paint = 'chrome', { d = 30, out = 65 } = {}) => [post(id, [[z0, 0], [z0, d / 2 - 1], [plus(z0, 1), d / 2], [plus(z1, -1), d / 2], [z1, d / 2 - 1], [z1, 0]], paint, { dx: x, dy: plus(y, s * out) }),
  [plus(z0, 120), plus(z1, -120)].map((z, i) => stud(`${id}-hals-${i + 1}`, [x, y, z], [[-0.5, 0], [-0.5, 13], [4, 13], [4, 8], [out, 8], [out, 0]], paint, s > 0))];
/** Round hinges at an upright edge (x, y): heights of their feet and their length. */
const knuckles = (id, [x, y], heights, l, paint = 'chrome', r = 9) => heights.map((z, i) => post(`${id}-${i + 1}`, [[0, 0], [0, r - 1], [1, r], [l / 2 - 1, r], [l / 2, r - 1.5], [l / 2 + 1, r], [l - 1, r], [l, r - 1], [l, 0]], paint, { dx: x, dy: y, dz: z }));

// --- Frames of any outline: `shape(e)` gives the corners at a distance e within the outer edge -----------
const ringIn = (shape, id, [e0, e1], [y0, y1], paint) => facing(id, [shape(e0), shape(e1)], y0, y1 - y0, paint);
/** Double glass behind a lip whose edge lies at e: rubber, two leaves with a spacer and the beads, from y0 to y1. */
const glazed = (id, shape, e, [y0, y1], paint) => [
  ringIn(shape, `${id}-rubber`, [e - 12, e + 1.5], [y0, y0 + 4], 'rubber'), facing(`${id}-ruit-1`, [shape(e - 13)], y0 + 4, 4, 'clear'), facing(`${id}-ruit-2`, [shape(e - 13)], y0 + 22, 4, 'clear'),
  ringIn(shape, `${id}-afstandhouder`, [e - 11, e + 2], [y0 + 8, y0 + 22], 'silver'), ringIn(shape, `${id}-glaslat`, [e - 17.2, e], [y0 + 26, y1 - 3], paint), ringIn(shape, `${id}-glaslatkant`, [e - 17.2, e - 3], [y1 - 3, y1 - 0.2], paint),
];
/** A sash q wide whose outer edge lies at e, 54 thick from y. */
const sashIn = (id, shape, e, q, y, paint) => [ringIn(shape, `${id}-lip`, [e, e + q], [y + 3, y + 14], paint), ringIn(shape, `${id}-kant`, [e, e + q - 3], [y, y + 3], paint), ringIn(shape, `${id}-hout`, [e, e + q - 17], [y + 14, y + 54], paint), glazed(id, shape, e + q, [y + 14, y + 54], paint)];
/** The frame with a rebate at the inside: 67 wide and 114 deep. */
const frameIn = (shape, paint) => [ringIn(shape, 'kozijn-kant', [0, 64], [0, 3], paint), ringIn(shape, 'kozijn', [0, 67], [3, 57], paint), ringIn(shape, 'kozijnsponning', [0, 50], [57, 114], paint)];
const oblong = (e) => corners([`-b / 2 + ${e}`, `b / 2 - ${e}`], [e, `h - ${e}`]);

// --- Sliding doors at an entrance and between fire compartments --------------------------------------
const Y = 62; // the front of the sliding leaves
const autoLeaf = (id, x, inner) => [
  leaf(id, x, [10, 'hd + 14'], Y, { q: 42, t: 36, g: 20, paint: 'silver' }),
  box(`${id}-borstel`, [`${x[0]} + 4`, `${x[1]} - 4`], [Y + 12, Y + 24], [3, 10.2], 'rubber'), box(`${id}-sluitrubber`, inner, [Y + 8, Y + 28], [12, 'hd'], 'rubber'),
  // Dots on the glass keep people from walking into it.
  when(`${id}-stippen`, 'mk', [900, 1500].map((z, i) => set(`${id}-stiprij-${i + 1}`, { countX: 'max(2, round(bl / 110) - 1)', stepX: '(bl - 160) / (max(2, round(bl / 110) - 1) - 1)', dx: `${x[0]} + 80`, dz: z }, facing(`${id}-stip-${i + 1}`, [circle(22, 0, 0, 20)], Y + 7.6, 0.6, 'white')))),
  when(`${id}-ophanging`, 'if(kap, false, true)', set(`${id}-loopwagens`, { countX: 2, stepX: 'bl - 240', dx: `${x[0]} + 120`, dz: 'hd' }, box(`${id}-wagenplaat`, [-55, 55], [Y + 14, Y + 20], [13, 74], 'zinc'), both((s, i) => stud(`${id}-looprol-${i + 1}`, [s * 34, Y + 20, 62], [[-0.5, 0], [-0.5, 15], [2, 17], [6, 15], [10, 17], [12, 15], [12, 0]], 'dark', true)))),
];
const automatic = component('schuifdeur-automatisch', ['31-kozijnen', '31.32', 'IfcDoor', 'metaal-aluminium'], ['Automatische schuifdeur', 'Automatic sliding door'], ['Glazen schuifdeur met een elektrische aandrijving in een kast boven de doorgang, met een of twee deurdelen, zijschermen en sensoren.', 'Glazed sliding door with an electric drive in a header above the passage, with one or two leaves, side screens and sensors.'],
  [WIDE(3300, 1700, 6500), HIGH(2400, 2150, 3500), PERCENT, yes('tw', 'tw', 'Twee deurdelen', 'Two leaves'), yes('zl', 'zl', 'Zijschermen en stijlen', 'Side screens and posts'), yes('sen', 'sen', 'Sensoren', 'Sensors'), yes('kap', 'kap', 'Afdekkap van de aandrijving', 'Cover of the drive'), yes('mk', 'mk', 'Markering op het glas', 'Marks on the glass'), wide('hk', 'h_k', 'Hoogte aandrijfkast', 'Height of the header', 150, 100, 250), wide('dk', 'd_k', 'Diepte aandrijfkast', 'Depth of the header', 190, 160, 260),
    length('hd', 'h_d', 'Vrije hoogte', 'Clear height'), length('bd', 'b_d', 'Vrije breedte, geheel open', 'Clear width, fully open'), length('bl', 'b_l', 'Breedte van een deurdeel', 'Width of a leaf'), length('x0', 'x_0', 'Linkerkant van het linker deurdeel', 'Left side of the left leaf')], [
    when('schermen', 'zl',
      both((s, i) => box(`stijl-${i + 1}`, s > 0 ? ['b / 2 - 45', 'b / 2'] : ['-b / 2', '45 - b / 2'], [0, 60], [0, 'h'], 'silver')), box('bovenregel', ['45 - b / 2', 'b / 2 - 45'], [2, 45], ['hd', 'h'], 'silver'),
      leaf('zijscherm-links', ['45 - b / 2', 'x0 + 42'], [0, 'hd'], 4, { q: 42, t: 40, g: 24, paint: 'silver' })),
    when('scherm-rechts', 'if(zl, tw, false)', leaf('zijscherm-rechts', ['bd / 2', 'b / 2 - 45'], [0, 'hd'], 4, { q: 42, t: 40, g: 24, paint: 'silver' })),
    box('montageplaat', ['-b / 2', 'b / 2'], [46, 52], ['hd + 0.4', 'h'], 'alu'),
    when('kap-dicht', 'kap', sideways('kap', [[[52, 'hd'], ['20 + dk', 'hd'], ['40 + dk', 'hd + 8'], ['46 + dk', 'hd + 26'], ['46 + dk', 'h - 6'], ['40 + dk', 'h'], [52, 'h']]], '3 - b / 2', 'b - 6', 'silver'), box('kap-sleuf', ['12 - b / 2', 'b / 2 - 12'], [Y - 4, Y + 40], ['hd - 1', 'hd + 1'], 'black'),
      stud('programmaknop', ['b / 2 - 160', '46 + dk', 'hd + hk / 2'], [[-0.5, 0], [-0.5, 19], [4, 19], [4, 12], [13, 11], [13, 0]], 'dark', true)),
    both((s, i) => sideways(`eindkap-${i + 1}`, [[[46, 'hd - 0.5'], ['21 + dk', 'hd - 0.5'], ['41 + dk', 'hd + 7'], ['47 + dk', 'hd + 25'], ['47 + dk', 'h - 6'], ['41 + dk', 'h + 0.5'], [46, 'h + 0.5']]], s > 0 ? 'b / 2 - 3' : '-b / 2', 3, 'pale')),
    // The drive: a track, a motor with a toothed belt between two pulleys, a control unit and a battery.
    when('aandrijving', 'if(kap, false, true)', sideways('looprail', [[[52, 'hd + 34'], [Y + 34, 'hd + 34'], [Y + 34, 'hd + 44'], [Y + 30, 'hd + 44'], [Y + 30, 'hd + 38'], [52, 'hd + 38']]], '6 - b / 2', 'b - 12', 'alu'),
      facing('motor', [moved(rounded(230, 74, 16), 'b / 2 - 190', 'hd + 0.6 * hk')], 52, 78, 'dark'), stud('motorpoelie', ['b / 2 - 270', 130, 'hd + 0.6 * hk'], [[-1, 0], [-1, 26], [20, 26], [20, 0]], 'steel', true), stud('omkeerpoelie', ['120 - b / 2', 52, 'hd + 0.6 * hk'], [[-1, 0], [-1, 8], [78, 8], [78, 26], [98, 26], [98, 0]], 'steel', true),
      both((s, i) => box(`tandriem-${i + 1}`, ['120 - b / 2', 'b / 2 - 270'], [132, 148], [`hd + 0.6 * hk + ${s * 26} - 1.5`, `hd + 0.6 * hk + ${s * 26} + 1.5`], 'black')),
      box('besturing', ['-0.12 * b', '0.12 * b'], [52, 118], ['hd + 0.6 * hk - 21', 'hd + 0.6 * hk + 22'], 'pale'), box('besturing-display', ['0.06 * b', '0.1 * b'], [118, 119.5], ['hd + 0.6 * hk - 10', 'hd + 0.6 * hk + 12'], 'green'), box('accu', ['-0.26 * b', '-0.16 * b'], [52, 112], ['hd + 0.6 * hk - 20', 'hd + 0.6 * hk + 20'], 'blue')),
    when('sensoren', 'sen', [['buiten', 0, -1], ['binnen', '46 + dk', 1]].map(([n, y, s]) => [soft(`sensor-${n}`, 230, s < 0 ? [2, -44] : [`${y} + 44`, `${y} - 2`], ['hd + hk / 2 - 27', 'hd + hk / 2 + 25'], 'black', { n: 9, e: 8, x: 'if(tw, 0, x0 + bl / 2)' }), box(`sensor-${n}-venster`, ['if(tw, 0, x0 + bl / 2) - 85', 'if(tw, 0, x0 + bl / 2) + 85'], s < 0 ? [-44.8, -43.5] : [`${y} + 43.5`, `${y} + 44.8`], ['hd + hk / 2 - 14', 'hd + hk / 2 + 6'], 'pane')])),
    set('deel-links', { dx: '-1 * open / 100 * (x0 + b / 2)' }, autoLeaf('deurdeel-links', ['x0', 'x0 + bl'], ['x0 + bl - 1', 'x0 + bl + if(tw, 3, 8)'])),
    when('rechts-aan', 'tw', set('deel-rechts', { dx: 'open / 100 * (x0 + b / 2)' }, autoLeaf('deurdeel-rechts', ['-x0 - bl', '-x0'], ['-x0 - bl - 3', '-x0 - bl + 1']))),
    box('vloergeleider', ['x0', 'if(tw, -x0, x0 + bl)'], [Y + 15, Y + 21], [0, 6], 'steel'),
  ],
  [[2100, 1000], [2500, 1200], [2900, 1400], [3300, 1600], [3700, 1800], [4100, 2000], [5100, 2500]].map(([b, d]) => type(`Automatische schuifdeur, tweedelig, doorgang ${d}`, `Automatic sliding door, two leaves, passage ${d}`, { b, h: d > 1800 ? 2650 : 2400, tw: true }, [`${b}x${d > 1800 ? 2650 : 2400}`, 'schuifdeurautomaat', 'entreedeur', 'winkeldeur', 'elektrische schuifdeur'], `twee-${d}`))
    .concat([[1900, 900], [2100, 1000], [2500, 1200], [3100, 1500]].map(([b, d]) => type(`Automatische schuifdeur, enkel, doorgang ${d}`, `Automatic sliding door, one leaf, passage ${d}`, { b, h: 2400, tw: false }, [`${b}x2400`, 'schuifdeurautomaat', 'entreedeur', 'enkele schuifdeur'], `enkel-${d}`))),
  { preview: 'twee-1600', formulas: [made('hd', 'h - hk'), made('bd', '(b - 100) / 2'), made('bl', 'if(tw, bd / 2 + 38, bd + 45)'), made('x0', 'if(tw, -bd / 2 - 40, b / 2 - 50 - bd - 42)')], joints: [slides('links', 'open', 'deel-links'), slides('rechts', 'open', 'deel-rechts', 'X', 'tw')],
    sources: [page('Productblad automatische schuifdeuren', 'https://www.slideshare.net/slideshow/geze-automatic-sliding-doors/238760472', 'De breedte van de doorgang en de maten van de kast'), page('Productbrochure automatische schuifdeur', 'https://www.assaabloyentrance.com/master-blueprint/en/product-assets/automatic-doors/sl600/product-leaflets/product-brochure-assa-abloy-sl600.pdf', 'De doorgang van 800 tot 3000 mm')],
    note: `${SHAPE} Buiten is -y. De doorgang volgt uit de breedte: elk deel schuift achter zijn zijscherm. Zet de afdekkap uit om de aandrijving te zien. Een enkel deel schuift naar links. De opbouw van de aandrijving en de profielmaten zijn een eigen voorbeeld.` });

const RAIL = 'b / 2 + 100';
const HANG = '(bw / 2 - 260)';
const fire = component('schuifdeur-brandwerend', ['31-kozijnen', '31.32', 'IfcDoor', 'staal-gelakt'], ['Brandwerende schuifdeur', 'Fire-resistant sliding door'], ['Zware schuifdeur van stalen panelen aan een hellende rail, die bij brand vanzelf dichtloopt; een contragewicht houdt het blad in evenwicht.', 'Heavy sliding door of steel panels on a sloping rail that runs shut by itself in a fire; a counterweight keeps the leaf in balance.'],
  [WIDE(2500, 1000, 6000), HIGH(2500, 2000, 5000), PERCENT, { ...slope('hl', 'α', 'Helling van de rail', 'Slope of the rail', 1.5, 0.5, 4) }, wide('t', 't', 'Dikte deurblad', 'Thickness of the leaf', 80, 40, 120), yes('cg', 'cg', 'Contragewicht', 'Counterweight'), yes('lab', 'lab', 'Stalen omlijsting met labyrint', 'Steel surround with labyrinth'), length('bw', 'b_w', 'Breedte deurblad', 'Width of the leaf'), length('hw', 'h_w', 'Hoogte deurblad', 'Height of the leaf'), length('zr', 'z_r', 'Hoogte rail boven het midden van de deur', 'Height of the rail above the middle of the door')], [
    // The rail is a flat bar on spacers; the wheels run on its upper edge.
    set('helling', { dz: 'zr', lean: 'hl' },
      box('looprail', [`-${RAIL} - 40`, `b + ${RAIL} + 40`], [-52, -40], [-38, 38], 'steel'), set('railsteunen', { countX: 'max(3, round((2 * b + 200) / 700) + 1)', stepX: '(2 * b + 200) / max(2, round((2 * b + 200) / 700))', dx: '-b / 2 - 100' }, box('railsteun', [-30, 30], [-40, -0.5], [-24, 24], 'zinc'), node('railbout', 'turn', { section: [[-10, 0], [0, 0], [0, 13], [-10, 13]], sides: 6, dy: -52 }, { material: 'zinc', axis: 'y' })),
      both((s, i) => box(`eindstop-${i + 1}`, s > 0 ? [`b + ${RAIL} + 10`, `b + ${RAIL} + 40`] : [`-${RAIL} - 40`, `-${RAIL} - 10`], [-80, -40], [38, 110], 'warnyellow')),
      set('loop', { dx: 'open / 100 * b / cos(hl)' },
        both((s, i) => set(`wiel-${i + 1}`, { dx: `${s} * ${HANG} / cos(hl)`, dz: 93 }, stud(`loopwiel-${i + 1}`, [0, -46, 0], [[-19, 0], [-19, 63], [-8, 63], [-8, 55], [8, 55], [8, 63], [19, 63], [19, 0]], 'dark'), stud(`wielas-${i + 1}`, [0, -46, 0], [[-26, 0], [-26, 14], [40, 14], [40, 0]], 'zinc'))),
        set('recht', { lean: '-1 * hl' }, ...set('blad', { dz: '-1 * zr' },
          both((s, i) => [box(`hangstrip-${i + 1}`, [`${s} * ${HANG} - 40`, `${s} * ${HANG} + 40`], ['-t - 30', '-t - 18'], ['hw - 260', `zr + 93 + ${s} * ${HANG} * tan(hl) + 40`], 'sheetdark'), box(`hangbeugel-${i + 1}`, [`${s} * ${HANG} - 39`, `${s} * ${HANG} + 39`], ['-t - 30', -66], [`zr + 93 + ${s} * ${HANG} * tan(hl) + 40`, `zr + 93 + ${s} * ${HANG} * tan(hl) + 52`], 'sheetdark'), [60, 200].map((d, k) => node(`hangbout-${2 * i + k + 1}`, 'turn', { section: [[-12, 0], [0, 0], [0, 15], [-12, 15]], sides: 6, dx: `${s} * ${HANG}`, dy: '-t - 30', dz: `hw - 260 + ${d}` }, { material: 'zinc', axis: 'y' }))]),
          // Upright panels of sheet steel with a tongue and groove, in a frame of U profiles.
          set('panelen', { countX: 'round(bw / 600)', stepX: 'bw / round(bw / 600)', dx: '-bw / 2' }, box('paneel', [2, 'bw / round(bw / 600) - 2'], ['-t - 17', -19], [10, 'hw - 10'], 'sheetgrey'), box('paneelkern', [-1, 'bw / round(bw / 600) + 1'], ['-t - 12', -24], [12, 'hw - 12'], 'sheetdark')),
          mitred('bladrand', ['-bw / 2 - 3', 'bw / 2 + 3'], [8, 'hw'], [[0, '-t - 21'], [70, '-t - 21'], [70, '-t - 16.8'], [4, '-t - 16.8'], [4, -19.2], [70, -19.2], [70, -15], [0, -15]], 'sheetdark'),
          facing('trekgreep', [moved(rounded(150, 260, 14), '150 - bw / 2', 1100), moved(rounded(110, 220, 8), '150 - bw / 2', 1100)], '-t - 25', 5, 'dark'), facing('trekgreep-kom', [moved(rounded(112, 222, 8), '150 - bw / 2', 1100)], '-t - 18.5', 2, 'black'), box('trekgreep-staaf', ['140 - bw / 2', '160 - bw / 2'], ['-t - 32', '-t - 20'], [985, 1215], 'steel'),
          when('labyrint-blad', 'lab', both((s, i) => box(`labyrint-${i + 1}`, [`${s} * (b / 2 + 60) - 3`, `${s} * (b / 2 + 60) + 3`], [-15.5, -4], [12, 'h + 50'], 'zinc'))),
          box('kabeloog', ['bw / 2 + 2', 'bw / 2 + 50'], ['-t / 2 - 24', '-t / 2 - 12'], ['hw - 90', 'hw - 50'], 'zinc'))))),
    when('omlijsting', 'lab', facing('dagkantprofiel', [[['-b / 2 - 50', 0], ['-b / 2', 0], ['-b / 2', 'h'], ['b / 2', 'h'], ['b / 2', 0], ['b / 2 + 50', 0], ['b / 2 + 50', 'h + 50'], ['-b / 2 - 50', 'h + 50']]], -4, 9, 'sheetdark'), facing('opschuimband', [[['-b / 2 - 40', 0], ['-b / 2 - 15', 0], ['-b / 2 - 15', 'h + 15'], ['b / 2 + 15', 'h + 15'], ['b / 2 + 15', 0], ['b / 2 + 40', 0], ['b / 2 + 40', 'h + 40'], ['-b / 2 - 40', 'h + 40']]], -8, 4.5, 'red')),
    // The leaf closes against an upright steel box and is guided by a roller on the floor.
    box('aanslag', ['-b / 2 - 190', '-b / 2 - 115'], ['-t - 30', -0.5], [0, 'hw + 20'], 'sheetdark'), box('geleideplaat', ['b / 2 + 40', 'b / 2 + 160'], ['-t - 78', '-t - 22'], [0, 8], 'zinc'), post('geleiderol', [[7, 0], [7, 21], [58, 21], [58, 0]], 'dark', { dx: 'b / 2 + 100', dy: '-t - 43' }),
    // The cable runs from the back of the leaf over a pulley to the weight in its case.
    when('gewicht-aan', 'cg', box('gewichtkoker', ['1.5 * b + 260', '1.5 * b + 420'], [-26, -0.5], [250, 'zr + (b + 340) * tan(hl) + 60'], 'sheetdark'), both((s, i) => box(`gewichtgeleider-${i + 1}`, s > 0 ? ['1.5 * b + 414', '1.5 * b + 420'] : ['1.5 * b + 260', '1.5 * b + 266'], [-110, -26], [250, 'zr + (b + 340) * tan(hl) + 60'], 'sheetdark')),
      stud('kabelschijf', ['1.5 * b + 340 - 60', '-t / 2 - 18', 'hw - 70 - 60 + b * tan(hl)'], [[-10, 0], [-10, 62], [-4, 57], [4, 57], [10, 62], [10, 0]], 'steel'), stud('schijfas', ['1.5 * b + 280', '-t / 2 - 18', 'hw - 130 + b * tan(hl)'], [['-t / 2 - 18', 0], ['-t / 2 - 18', 9], [16, 9], [16, 0]], 'zinc'),
      rods('trekkabel', [[['b / 2 + 145 + open / 100 * b', '-t / 2 - 18', 'hw - 70 + open / 100 * b * tan(hl)'], ['1.5 * b + 280', '-t / 2 - 18', 'hw - 72 + b * tan(hl)']], [['1.5 * b + 338', '-t / 2 - 18', 'hw - 130 + b * tan(hl)'], ['1.5 * b + 338', '-t / 2 - 18', 'hw - 420 - open / 100 * (hw - 900)']]], 6, 'steel'),
      set('contragewicht', { dz: '-1 * open / 100 * (hw - 900)' }, set('gewichten', { countZ: 6, stepZ: 62, dz: 'hw - 790' }, box('gewicht', ['1.5 * b + 270', '1.5 * b + 410'], ['-t / 2 - 58', '-t / 2 + 14'], [0, 58], 'warnyellow')), box('gewichtstang', ['1.5 * b + 334', '1.5 * b + 342'], ['-t / 2 - 22', '-t / 2 - 14'], ['hw - 795', 'hw - 400'], 'zinc')),
      // A link of soft solder: it melts in the heat and lets the door go.
      box('smeltpatroon', ['1.5 * b + 190', '1.5 * b + 240'], ['-t / 2 - 24', '-t / 2 - 12'], ['hw - 86 + b * tan(hl)', 'hw - 60 + b * tan(hl)'], 'brass')),
  ],
  [[1200, 2100, 80], [1500, 2100, 80], [2000, 2200, 80], [2500, 2500, 80], [3000, 3000, 80], [3500, 3500, 100], [4000, 4000, 100], [5000, 4500, 100]].map(([b, h, t]) => type(`Brandwerende schuifdeur ${b} x ${h}`, `Fire-resistant sliding door ${b} x ${h}`, { b, h, t }, [`${b}x${h}`, 'branddeur', 'schuifbranddeur', 'compartimentering', 'brandscheiding', 'contragewicht'], `${b}x${h}`)),
  { preview: '2500x2500', formulas: [made('bw', 'b + 230'), made('hw', 'h + 110'), made('zr', 'hw + 60 + (b / 2 + 115) * tan(hl)')], joints: [slides('schuiven', 'open', 'loop'), slides('gewicht', 'open', 'contragewicht', 'Z', 'cg')],
    note: `${SHAPE} De wand is y = 0 en de deur hangt aan de kant van -y. Breedte en hoogte zijn die van de doorgang. De brandwerendheid volgt uit de beproeving van een echt product, niet uit deze tekening. De helling van de rail, de dikte en de overige maten zijn een eigen voorbeeld.` });

// --- Light from the roof -----------------------------------------------------------------------------
const TUBE = ['27-daken', '37.2', 'IfcWindow', 'metaal-aluminium'];
const DOME = range(9).map((i) => (i * Math.PI) / 16).map((a) => [Math.sin(a), Math.cos(a)]);
const dome = (t) => DOME.map(([up, out], i) => [`zc + 12 + ${up.toFixed(5)} * (0.42 * d - ${t})`, i === 8 ? 0 : `${out.toFixed(5)} * (d / 2 + 22 - ${t})`]);
const band = (id, z, x) => post(id, [[0, 'd / 2 - 0.3'], [55, 'd / 2 - 0.3'], [55, 'd / 2 + 1.5'], [0, 'd / 2 + 1.5']], 'silver', { dx: x, dz: z });
const lightTube = component('daglichtbuis', TUBE, ['Daglichtbuis', 'Tubular daylight device'], ['Buis met een spiegelende binnenkant die daglicht van een koepel op het dak naar een lichtplaat in het plafond brengt; star of flexibel.', 'Tube with a reflective lining that brings daylight from a dome on the roof to a diffuser in the ceiling; rigid or flexible.'],
  [size('d', 'd', 'Middellijn buis', 'Diameter of the tube'), wide('l', 'l', 'Dak tot plafond', 'Roof to ceiling', 1500, 700, 6000), slope('a', 'α', 'Dakhelling', 'Roof pitch', 0, 0, 45), slope('kn', 'κ', 'Schuinte van de buis', 'Offset angle of the tube', 0, 0, 30), wide('ho', 'h_o', 'Hoogte boven het dak', 'Height above the roof', 150, 100, 400), no('fx', 'fx', 'Flexibele buis', 'Flexible tube'), no('vk', 'vk', 'Vierkante lichtplaat', 'Square diffuser'), length('zc', 'z_c', 'Hoogte van de rand onder de koepel', 'Height of the edge below the dome'), length('z1', 'z_1', 'Begin van het schuine deel', 'Start of the sloping part'), length('ox', 'o_x', 'Verschuiving tussen koepel en plafond', 'Offset between dome and ceiling')], [
    set('dakvlak', { lean: 'a' }, upright('dakplaat', [[['-d / 2 - 170', '-d / 2 - 150'], ['d / 2 + 170', '-d / 2 - 150'], ['d / 2 + 170', 'd / 2 + 150'], ['-d / 2 - 170', 'd / 2 + 150']], circle('d / 2 + 4')], 0, 3, 'graphite'), both((s, i) => box(`dakplaatrand-${i + 1}`, ['-d / 2 - 170', 'd / 2 + 170'], s > 0 ? ['d / 2 + 135', 'd / 2 + 145'] : ['-d / 2 - 145', '-d / 2 - 135'], [2.5, 14], 'graphite'))),
    post('opstand', [['-10 - (d / 2 + 16) * tan(a)', 'd / 2 + 8'], ['-10 - (d / 2 + 16) * tan(a)', 'd / 2 + 24'], ['10 + (d / 2 + 60) * tan(a)', 'd / 2 + 24'], ['zc - 8', 'd / 2 + 15'], ['zc - 8', 'd / 2 + 8']], 'graphite'),
    post('koepelring', [['zc - 30', 'd / 2 + 15.5'], ['zc - 30', 'd / 2 + 30'], ['zc + 8', 'd / 2 + 30'], ['zc + 12', 'd / 2 + 26'], ['zc + 12', 'd / 2 + 2'], ['zc - 8', 'd / 2 + 2'], ['zc - 8', 'd / 2 + 15.5']], 'whitealu'),
    node('koepel', 'turnUp', { section: [...dome(0), ...dome(4).reverse()] }, { material: 'acrylic' }), range(6).map((i) => (i * Math.PI) / 3).map((g, i) => post(`koepelschroef-${i + 1}`, [[0, 0], [0, 5], [3, 5], [5, 3], [5, 0]], 'steel', { dx: `${Math.cos(g).toFixed(5)} * (d / 2 + 24)`, dy: `${Math.sin(g).toFixed(5)} * (d / 2 + 24)`, dz: 'zc + 11.5' })),
    when('star', 'if(fx, false, true)', bar('buis', [[0, 'zc - 9'], [0, 'z1'], ['ox', '-l + 0.2 * l'], ['ox', '2 - l']], 'd', 'silver', { di: 'd - 1.2', r: '0.55 * d' }), band('naadband-1', 'z1 + 0.12 * d + 20', 0), band('naadband-2', '-0.8 * l - 0.12 * d - 75', 'ox')),
    when('slang', 'fx', post('slangmof-boven', [['z1 - 30', 'd / 2 - 1'], ['z1 - 30', 'd / 2 + 1'], ['zc - 9', 'd / 2 + 1'], ['zc - 9', 'd / 2 - 1']], 'silver'), post('slangmof-onder', [['2 - l', 'd / 2 - 1'], ['2 - l', 'd / 2 + 1'], ['-0.8 * l + 30', 'd / 2 + 1'], ['-0.8 * l + 30', 'd / 2 - 1']], 'silver', { dx: 'ox' }),
      set('slangstand', { dz: 'z1', lean: 'kn' }, set('slangringen', { countZ: 'round((0.8 * l + z1) / cos(kn) / 34)', stepZ: '-1 * (0.8 * l + z1) / cos(kn) / round((0.8 * l + z1) / cos(kn) / 34)' }, post('slangring', [[-38, 'd / 2 - 7'], [-38, 'd / 2 - 6'], [-24, 'd / 2 + 3'], [-14, 'd / 2 + 3'], [0, 'd / 2 - 6'], [0, 'd / 2 - 7']], 'silver'))),
      both((s, i) => post(`slangklem-${i + 1}`, [[0, 'd / 2 + 0.8'], [0, 'd / 2 + 5'], [12, 'd / 2 + 5'], [12, 'd / 2 + 0.8']], 'steel', s > 0 ? { dz: 'z1 + 4' } : { dx: 'ox', dz: '-0.8 * l - 16' }))),
    when('plafond-rond', 'if(vk, false, true)', post('plafondring', [['-l - 12', 'd / 2 - 8'], ['-l - 14', 'd / 2 - 4'], ['-l - 11', 'd / 2 + 24'], ['-l - 3', 'd / 2 + 35'], ['-l', 'd / 2 + 35'], ['-l', 'd / 2 - 12'], ['-l - 8', 'd / 2 - 12']], 'plastic', { dx: 'ox' }), post('lichtplaat', [['-l - 3', 0], ['-l - 3', 'd / 2 - 9'], ['-l - 9', 'd / 2 - 9'], ['-l - 18', '0.36 * d'], ['-l - 25', '0.2 * d'], ['-l - 28', 0]], 'opal', { dx: 'ox' })),
    when('plafond-vierkant', 'vk', set('plaatplek', { dx: 'ox' }, upright('plafondlijst', [rounded('d + 90', 'd + 90', 12), rounded('d + 30', 'd + 30', 6)], '-l - 14', 14, 'plastic'), upright('lichtplaat-vierkant', [rounded('d + 31', 'd + 31', 6)], '-l - 11', 6, 'opal'))),
  ],
  [[250, 1500], [350, 1500], [450, 2000], [530, 2500]].flatMap(([d, l]) => [false, true].filter((fx) => !fx || d < 400).map((fx) => type(`Daglichtbuis Ø${d}, ${fx ? 'flexibel' : 'star'}`, `Tubular daylight device Ø${d}, ${fx ? 'flexible' : 'rigid'}`, { d, l, fx, ...(fx ? { kn: 15, l: 1200 } : {}) }, [`Ø${d}`, 'lichttunnel', 'daktunnel', 'lichtkoker', 'zonnebuis', 'daglichtsysteem'], `d${d}-${fx ? 'flexibel' : 'star'}`))),
  { preview: 'd350-star', formulas: [made('zc', 'ho + (d / 2 + 20) * tan(a)'), made('z1', '-0.2 * l'), made('ox', '0.6 * l * tan(kn)')], lod: 350,
    sources: [page('Productblad daglichtbuis', 'https://contenthub.velux.com/api/public/content/e96ca-f41d1-494f2_downloadOriginal', 'De middellijnen 250 en 350 mm'), page('Daglichtbuizen, artikel', 'https://www.bouwinfo.be/news/ruwbouw/dakwerken/dakvensters/partner/techcomlight-de-daglichtprofessional/daglichtbuizen-transformeer-donkere-ruimtes-huis-met-natuurlijk-licht-en-geniet-van-meer-wooncomfort', 'De middellijn 530 mm')],
    note: `${SHAPE} z = 0 is de bovenkant van het dak en de buis gaat omlaag; het dak loopt op naar +x. De lengte, de schuinte en de maat 450 mm zijn een eigen voorbeeld.` });

/** A sash of a roof window: timber inside, a metal cover outside and double glass between them. */
const roofSash = (id, x, z) => [
  mitred(`${id}-hout`, x, z, [[0, -8], [46, -8], [46, 20], [70, 20], [70, 50], [64, 56], [0, 56]], 'rawpine'), mitred(`${id}-afdeklijst`, x, z, [[-3, -16], [58, -16], [60, -8], [56, -8.2], [55, -12], [1, -12], [1, 10], [-3, 10]], 'graphite'),
  mitred(`${id}-rubber`, x, z, [[50, -8], [59, -8], [59, -6], [50, -6]], 'rubber'), unit(`${id}-`, ...inside(x, z, 48), -6, 25, { w: 16 }),
];
const roofFrame = (x, z, foot = true) => [mitred('kozijn', x, z, [[0, 0], [42, 0], [42, 60], [56, 60], [56, 115], [0, 115]], 'rawpine'), mitred('kozijnkap', x, z, [[-14, -22], [40, -22], [40, -18], [-10, -18], [-10, 45], [-14, 45]], 'graphite'), 
  foot ? mitred('gootstuk', x, z, [[-140, -4], [-14.2, -4], [-14.2, 1], [-134, 1], [-134, 8], [-140, 8]], 'graphite') : facing('gootstuk', [[[`${x[0]} - 140`, z[0]], [`${x[0]} - 14.2`, z[0]], [`${x[0]} - 14.2`, `${z[1]} + 14.2`], [`${x[1]} + 14.2`, `${z[1]} + 14.2`], [`${x[1]} + 14.2`, z[0]], [`${x[1]} + 140`, z[0]], [`${x[1]} + 140`, `${z[1]} + 140`], [`${x[0]} - 140`, `${z[1]} + 140`]]], -4, 5, 'graphite')];
const ROOF = slope('a', 'α', 'Dakhelling', 'Roof pitch', 45, 35, 60);
const balcony = component('dakbalkonraam', ['31-kozijnen', '37.22', 'IfcWindow', 'hout-vuren'], ['Dakbalkonraam', 'Roof balcony window'], ['Dakraam in twee delen dat een klein balkon wordt: het bovenste raam klapt omhoog en het onderste klapt naar voren als hek, met leuningen aan de zijkanten.', 'Roof window in two parts that turns into a small balcony: the upper sash swings up and the lower one folds out as a parapet, with railings at the sides.'],
  [WIDE(942, 700, 1400), HIGH(2520, 2300, 2900), ROOF, slope('boven', 'β', 'Openingshoek bovenraam', 'Opening angle of the upper sash', 0, 0, 45), slope('onder', 'γ', 'Openingshoek onderraam', 'Opening angle of the lower sash', 0, 0, 45), length('lo', 'l_o', 'Hoogte onderraam', 'Height of the lower sash'), length('ze', 'z_e', 'Einde van de leuning langs het kozijn', 'End of the handrail along the frame')], [
    tipped('dakvlak', [0, 0], 'a - 90', roofFrame(['-b / 2', 'b / 2'], [0, 'h']),
      tipped('onderraam', [0, 46], 'onder', roofSash('onderdeel', ['46 - b / 2', 'b / 2 - 46'], [46, '46 + lo']), bar('handregel', [['60 - b / 2', '46 + lo - 24'], ['b / 2 - 60', '46 + lo - 24']], 24, 'chrome', { dy: -46 }), both((s, i) => stud(`handregelsteun-${i + 1}`, [`${s} * (b / 2 - 120)`, -15, '46 + lo - 24'], [[0, 0], [0, 7], [32, 7], [32, 0]], 'chrome')), box('schuifgrendel', [-60, 60], [55.5, 66], ['lo - 4', 'lo + 22'], 'chrome')),
      tipped('bovenraam', [0, 'h - 46'], '-1 * boven', roofSash('bovendeel', ['46 - b / 2', 'b / 2 - 46'], ['52 + lo', 'h - 46']), bar('greepstang', [['-0.22 * b', '52 + lo + 34'], ['0.22 * b', '52 + lo + 34']], 18, 'chrome', { dy: 92 }), both((s, i) => stud(`greepsteun-${i + 1}`, [`${s} * 0.18 * b`, 56, '52 + lo + 34'], [[-1, 0], [-1, 7], [36, 7], [36, 0]], 'chrome', true)), when('naad', 'true', box('naadlijst', ['46 - b / 2', 'b / 2 - 46'], [-20, -16.2], ['lo + 30', 'lo + 74'], 'graphite'))),
      // Handrails that follow the lower sash, with bars that stand upright when the parapet does.
      when('hek', 'onder > 3', rods('leuning', both((s) => [[`${s} * (b / 2 - 52)`, '-lo * sin(onder)', '46 + lo * cos(onder)'], [`${s} * (b / 2 - 52)`, 20, 'ze']]), 22, 'chrome', 10),
        rods('hekspijl', both((s) => [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((t) => [[`${s} * (b / 2 - 52)`, `-${1 - t} * lo * sin(onder) + ${20 * t}`, `${1 - t} * (46 + lo * cos(onder)) + ${t} * ze`], [`${s} * (b / 2 - 52)`, 20, `46 + ${t} * (ze - 46)`]])).flat(), 11, 'chrome', 8)),
      when('uitzetters', 'boven > 3', rods('gasveer', both((s) => [[`${s} * (b / 2 - 49)`, 30, 'h - 820'], [`${s} * (b / 2 - 49)`, '-520 * sin(boven) - 10', 'h - 46 - 520 * cos(boven)']]), 14, 'dark', 10))),
  ],
  [[942, 2520], [1140, 2520], [780, 2520]].map(([b, h]) => type(`Dakbalkonraam ${b} x ${h}`, `Roof balcony window ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'balkondakraam', 'balkonvenster', 'dakbalkon', 'cabriobalkon', 'dakvenster'], `${b}x${h}`)),
  { formulas: [made('lo', '0.43 * h'), made('ze', 'min(h - 160, 46 + lo / sin(a))')], joints: [turns('onder', 'onder', 'onderraam-kantel', 'Y'), turns('boven', 'boven', 'bovenraam-kantel', 'Y')],
    sources: [page('Productblad balkonvenster', 'https://contenthub.velux.com/api/public/content/a0d61-ed7de-a44d3_downloadOriginal', 'De opbouw in twee delen, de hoogte van 2520 mm en de breedten van 780, 942 en 1140 mm')],
    note: `${SHAPE} De voet van het kozijn is z = 0 en het dak loopt op naar +y. Het onderraam staat als hek rechtop als zijn openingshoek 90 graden min de dakhelling is.` });

const cornerWindow = component('dakraam-gevelelement', ['31-kozijnen', '37.22', 'IfcWindow', 'hout-vuren'], ['Dakraam met gevelelement', 'Roof window with vertical element'], ['Tuimelend dakraam dat onderaan doorloopt in een rechtopstaand raam, op de knik van dakvlak en borstwering.', 'Centre-pivot roof window that continues at its foot in an upright window, on the bend between roof slope and parapet.'],
  [WIDE(780, 470, 1400), wide('l', 'l', 'Lengte dakraam', 'Length of the roof window', 1400, 700, 2000), wide('hv', 'h_v', 'Hoogte gevelelement', 'Height of the vertical element', 950, 500, 1500), ROOF, slope('open', 'β', 'Openingshoek dakraam', 'Opening angle of the roof window', 0, 0, 160), slope('val', 'γ', 'Openingshoek gevelelement', 'Opening angle of the vertical element', 0, 0, 12), no('kv', 'kv', 'Gevelelement dat naar binnen valt', 'Vertical element that tilts inwards')], [
    mitred('gevelkozijn', ['-b / 2', 'b / 2'], [0, 'hv'], [[0, 0], [42, 0], [42, 60], [56, 60], [56, 115], [0, 115]], 'rawpine'), mitred('gevelkap', ['-b / 2', 'b / 2'], [0, 'hv'], [[-14, -22], [40, -22], [40, -18], [-10, -18], [-10, 45], [-14, 45]], 'graphite'),
    sideways('waterslag', [[[-24, -14], [-90, -34], [-90, -46], [-87, -46], [-87, -36], [-24, -17]]], '-b / 2 - 30', 'b + 60', 'graphite'),
    when('vast-aan', 'if(kv, false, true)', roofSash('gevelruit-vast', ['46 - b / 2', 'b / 2 - 46'], [46, 'hv - 46'])),
    when('val-aan', 'kv', tipped('gevelraam', [40, 46], '-1 * val', roofSash('gevelraamdeel', ['46 - b / 2', 'b / 2 - 46'], [46, 'hv - 46']), windowHandle('gevelgreep', [0, 56, 'hv - 81'], 0))),
    // The bend: a cover outside and a board inside over the joint of both frames.
    sideways('kniklijst', [[[-23, 'hv - 34'], [-19, 'hv - 34'], [-19, 'hv + 2'], ['36 * cos(a) - 19 * sin(a)', 'hv + 36 * sin(a) + 19 * cos(a)'], ['36 * cos(a) - 24 * sin(a)', 'hv + 36 * sin(a) + 24 * cos(a)'], [-23, 'hv + 6']]], '-b / 2 - 14', 'b + 28', 'graphite'),
    sideways('knikhout', [[[1, 'hv - 1'], [115, 'hv - 1'], ['115 * sin(a)', 'hv - 115 * cos(a)'], ['60 * sin(a)', 'hv - 60 * cos(a) + 2']].slice(0, 2).concat([['115 * sin(a) + 20 * cos(a)', 'hv - 115 * cos(a) + 20 * sin(a)'], ['20 * cos(a)', 'hv + 20 * sin(a)']])], '-b / 2 + 0.5', 'b - 1', 'rawpine'),
    tipped('dakvlak', [0, 'hv'], 'a - 90', roofFrame(['-b / 2', 'b / 2'], ['hv + 4', 'hv + l'], false),
      // It turns about its middle: the foot goes out and the head comes in.
      tipped('tuimelraam', [10, 'hv + l / 2'], '-1 * open', roofSash('tuimeldeel', ['46 - b / 2', 'b / 2 - 46'], ['hv + 50', 'hv + l - 46']), box('bedieningsklep', ['60 - b / 2', 'b / 2 - 60'], [56, 74], ['hv + l - 88', 'hv + l - 74'], 'silver')),
      both((s, i) => stud(`tuimelscharnier-${i + 1}`, [`${s} * (b / 2 - 44)`, 56, 'hv + l / 2'], [[-1, 0], [-1, 24], [5, 24], [5, 0]], 'chrome', true))),
  ],
  [[550, 1180, 950], [780, 1180, 950], [780, 1400, 950], [940, 1400, 950], [1140, 1400, 950], [1340, 1600, 950]].map(([b, l, hv]) => type(`Dakraam met gevelelement ${b} x ${l} + ${hv}`, `Roof window with vertical element ${b} x ${l} + ${hv}`, { b, l, hv }, [`${b}x${l}`, 'knikraam', 'borstweringraam', 'dakraam met verticaal element', 'verlengd dakraam'], `${b}x${l}-${hv}`)),
  { preview: '780x1400-950', joints: [turns('tuimelen', 'open', 'tuimelraam-kantel', 'Y'), turns('vallen', 'val', 'gevelraam-kantel', 'Y', 'kv')], note: `${SHAPE} De voet van het gevelelement is z = 0 en het dak loopt op naar +y. De maten zijn een eigen voorbeeld in de gangbare breedten van dakramen.` });

// --- Leaves in a curtain wall ----------------------------------------------------------------------------
const FACADE = ['31-kozijnen', '31.3', 'IfcDoor', 'metaal-aluminium'];
const upper = ([x0, x1], z, d, zb = 0) => [[`${x0} + ${d}`, zb], [`${x0} + ${d}`, `${z} - ${d}`], [`${x1} - ${d}`, `${z} - ${d}`], [`${x1} - ${d}`, zb]];
/** A frame without a sill: a band from e0 to e1 within the outer edge, on both sides and at the top. */
const arch = (id, x, z, [e0, e1], [y0, y1], paint, zb = 0) => facing(id, [[...upper(x, z, e0, zb), ...upper(x, z, e1, zb).reverse()]], y0, `${y1} - ${y0}`, paint);
/** Mullions and transoms 50 wide with the caps that clamp the glass: axes at both sides and at the heights given. */
const gridOf = (top, rails) => when('stramien', 'om',
  both((s, i) => [box(`stijl-${i + 1}`, [`${s} * b / 2 - 25`, `${s} * b / 2 + 25`], [47, '47 + dk'], [0, `${top} + 25`], 'graphite'), box(`stijlrubber-${i + 1}`, [`${s} * b / 2 - 22`, `${s} * b / 2 + 22`], [14, 47.5], [0.5, `${top} + 24`], 'rubber')]),
  both((s, i) => upright(`klemlijst-${i + 1}`, [[[`${s} * b / 2 - 25`, 2], [`${s} * b / 2 - 23`, 0], [`${s} * b / 2 + 23`, 0], [`${s} * b / 2 + 25`, 2], [`${s} * b / 2 + 25`, 14], [`${s} * b / 2 - 25`, 14]]], 0, `${top} + 25`, 'graphite')),
  rails.map(([n, z, test]) => { const parts = [box(`regel-${n}`, ['25 - b / 2', 'b / 2 - 25'], [47.5, '46 + dk'], [`${z} - 25`, `${z} + 25`], 'graphite'), box(`regelrubber-${n}`, ['22 - b / 2', 'b / 2 - 22'], [14.5, 47], [`${z} - 22`, `${z} + 22`], 'rubber'), sideways(`regelkap-${n}`, [[[2.5, `${z} - 25`], [14, `${z} - 25`], [14, `${z} + 25`], [2.5, `${z} + 25`], [0.5, `${z} + 23`], [0.5, `${z} - 23`]]], '25 - b / 2', 'b - 50', 'graphite')]; return test ? when(`regelstel-${n}`, test, parts) : parts; }));
const PAIR = 'if(tw, -1, if(rechts, 1, -1))';
/** One or two leaves w wide next to each other with a gap in the middle: `leafOf` draws a leaf round x = 0 with its hinges at the side `hand`. */
const leaves = (w, gap, y, z, angle, into, leafOf) => [hinged('vleugel-een', [`if(tw, -1 * (${w} / 2 + ${gap / 2}), 0)`, y, z], w, PAIR, angle, into, leafOf('een', PAIR)),
  when('tweede', 'tw', hinged('vleugel-twee', [`${w} / 2 + ${gap / 2}`, y, z], w, 1, angle, into, leafOf('twee', '1')))];
const TWO = no('tw', 'tw', 'Twee vleugels', 'Two leaves');
const facadeDoor = component('vliesgevel-deur', FACADE, ['Deur in een vliesgevel', 'Door in a curtain wall'], ['Aluminium deur met dubbel glas die als invulling in het raster van een vliesgevel staat, enkel of dubbel, met een bovenlicht.', 'Aluminium door with double glazing that fills a field of a curtain wall, with one or two leaves and a fanlight.'],
  [wide('b', 'b', 'Stramienbreedte, hart op hart', 'Grid width, centre to centre', 1200, 900, 2600), wide('h', 'h', 'Hoogte tot hart regel', 'Height to the centre of the transom', 2400, 2050, 3200), wide('hb', 'h_b', 'Hoogte bovenlicht (0 = geen)', 'Height of the fanlight (0 = none)', 600, 0, 2000), wide('dk', 'd_k', 'Diepte stijlen en regels', 'Depth of mullions and transoms', 125, 50, 250), OPEN(110), RIGHT, TWO, yes('om', 'om', 'Stijlen en regels van de vliesgevel', 'Mullions and transoms of the curtain wall'), length('bv', 'b_v', 'Breedte van een vleugel', 'Width of a leaf')], [
    gridOf('h + hb', [['onder', 'h'], ['boven', 'h + hb', 'hb > 60']]),
    when('bovenlicht', 'hb > 60', unit('bovenlicht-', ['12 - b / 2', 'b / 2 - 12'], ['h + 12', 'h + max(hb, 90) - 12'], 16, 30)),
    arch('deurkozijn', ['25 - b / 2', 'b / 2 - 25'], 'h - 25', [0, 48], [4, 90], 'graphite'), arch('deuraanslag', ['25 - b / 2', 'b / 2 - 25'], 'h - 25', [48, 64], [68, 90], 'graphite'), arch('aanslagrubber', ['25 - b / 2', 'b / 2 - 25'], 'h - 25', [50, 62], [62.4, 68], 'rubber'),
    box('dorpel', ['73 - b / 2', 'b / 2 - 73'], [0, 92], [0, 8], 'silver'), both((s, i) => box(`dorpelgroef-${i + 1}`, ['74 - b / 2', 'b / 2 - 74'], s > 0 ? [60, 66] : [14, 20], [7.5, 9.5], 'rubber')),
    leaves('bv', 5, -6, 0, 'open', -1, (n, hand) => [leaf(`deur-${n}`, ['-bv / 2', 'bv / 2'], [13, 'h - 77'], 2, { q: 85, t: 60, g: 28 }),
      pull(`trekstang-${n}`, [`-1 * ${hand} * (bv / 2 - 42)`, 2], ['h / 2 - 500', 'h / 2 + 300'], -1, 'chrome'), box(`borstel-${n}`, ['6 - bv / 2', 'bv / 2 - 6'], [28, 36], [9.5, 13.5], 'rubber'),
      n === 'een' ? levers('kruk', [`-1 * ${hand} * (bv / 2 - 42)`, 1050], [2, 62], hand, { faces: [1] }) : box('schopbalk-greep', ['80 - bv / 2', 'bv / 2 - 80'], [62, 66], [1010, 1060], 'silver'),
      knuckles(`scharnier-${n}`, [`${hand} * bv / 2`, -6], [180, 'h / 2 - 60', 'h - 370'], 120, 'graphite', 10)]),
  ],
  [[1200, 2400, 600, false], [1000, 2400, 600, false], [1350, 2700, 0, false], [1800, 2400, 600, true], [2100, 2700, 800, true], [2400, 2700, 0, true]].map(([b, h, hb, tw]) => type(`Vliesgeveldeur ${tw ? 'dubbel' : 'enkel'} ${b} x ${h}${hb ? ` met bovenlicht ${hb}` : ''}`, `Curtain wall door ${tw ? 'double' : 'single'} ${b} x ${h}${hb ? ` with fanlight ${hb}` : ''}`, { b, h, hb, tw }, [`${b}x${h}`, 'aluminium deur', 'inzetdeur', 'entreedeur', 'gordijngevel', 'curtain wall'], `${tw ? 'dubbel' : 'enkel'}-${b}x${h}`)),
  { formulas: [made('bv', 'if(tw, (b - 151) / 2, b - 152)')], joints: [turns('openen', 'open', 'vleugel-een'), turns('openen-twee', 'open', 'vleugel-twee', 'Z', 'tw')], note: `${SHAPE} Breedte en hoogte zijn stramienmaten. De deur draait naar buiten. Zet de stijlen en regels uit als de deur in een getekende vliesgevel komt. De maten zijn een eigen voorbeeld.` });

const FIELD = (e) => [[`${e} - b / 2`, `b / 2 - ${e}`], [`${e}`, `h - ${e}`]];
const fieldRing = (id, [e0, e1], y, paint = 'graphite') => facing(id, [corners(...FIELD(e0)), corners(...FIELD(e1))], y[0], y[1] - y[0], paint);
const facadeWindow = component('vliesgevel-raam', ['31-kozijnen', '31.2', 'IfcWindow', 'metaal-aluminium'], ['Raam in een vliesgevel', 'Window in a curtain wall'], ['Te openen raam als invulling van een veld in een vliesgevel: naar binnen draaiend, als uitzetraam of schuivend.', 'Opening window that fills a field of a curtain wall: turning inwards, top-hung outwards or sliding.'],
  [wide('b', 'b', 'Stramienbreedte, hart op hart', 'Grid width, centre to centre', 1200, 600, 3000), wide('h', 'h', 'Stramienhoogte, hart op hart', 'Grid height, centre to centre', 1500, 600, 3000), wide('dk', 'd_k', 'Diepte stijlen en regels', 'Depth of mullions and transoms', 125, 50, 250), no('klep', 'klep', 'Uitzetraam', 'Top-hung window'), no('schuif', 'schuif', 'Schuifraam', 'Sliding window'), OPEN(90), slope('uit', 'γ', 'Openingshoek uitzetraam', 'Opening angle when top-hung', 0, 0, 40), { ...wide('ver', 's', 'Opening schuifraam', 'Opening when sliding', 0, 0, 100), kind: 'number', unit: '%' }, RIGHT, yes('om', 'om', 'Stijlen en regels van de vliesgevel', 'Mullions and transoms of the curtain wall')], [
    when('stramien', 'om', both((s, i) => [box(`stijl-${i + 1}`, [`${s} * b / 2 - 25`, `${s} * b / 2 + 25`], [47, '47 + dk'], [-25, 'h + 25'], 'graphite'), box(`stijlrubber-${i + 1}`, [`${s} * b / 2 - 22`, `${s} * b / 2 + 22`], [14, 47.5], [-24, 'h + 24'], 'rubber'), upright(`klemlijst-${i + 1}`, [[[`${s} * b / 2 - 25`, 2], [`${s} * b / 2 - 23`, 0], [`${s} * b / 2 + 23`, 0], [`${s} * b / 2 + 25`, 2], [`${s} * b / 2 + 25`, 14], [`${s} * b / 2 - 25`, 14]]], -25, 'h + 50', 'graphite')]),
      ['0', 'h'].map((z, i) => [box(`regel-${i + 1}`, ['25 - b / 2', 'b / 2 - 25'], [47.5, '46 + dk'], [`${z} - 25`, `${z} + 25`], 'graphite'), box(`regelrubber-${i + 1}`, ['22 - b / 2', 'b / 2 - 22'], [14.5, 47], [`${z} - 22`, `${z} + 22`], 'rubber'), sideways(`regelkap-${i + 1}`, [[[2.5, `${z} - 25`], [14, `${z} - 25`], [14, `${z} + 25`], [2.5, `${z} + 25`], [0.5, `${z} + 23`], [0.5, `${z} - 23`]]], '25 - b / 2', 'b - 50', 'graphite')])),
    when('draaibaar', 'if(klep, false, if(schuif, false, true))', fieldRing('draaikozijn-1', [23, 76], [16, 30]), fieldRing('draaikozijn-2', [23, 60], [30, 47]), fieldRing('draaikozijn-3', [26, 60], [47, 95]), fieldRing('draairubber', [62, 74], [29.5, 33], 'rubber'),
      hinged('draairaam', [0, 100, 0], 'b - 124', HAND, 'open', 1, leaf('draaideel', ['62 - b / 2', 'b / 2 - 62'], ['62', 'h - 62'], 33, { q: 58, t: 58, g: 28 }), windowHandle('draaigreep', [`-1 * ${HAND} * (b / 2 - 91)`, 91, 'h / 2 - 50']), knuckles('draaischarnier', [`${HAND} * (b / 2 - 62)`, 100], [120, 'h - 200'], 80, 'graphite'))),
    when('uitzetbaar', 'klep', fieldRing('klepkozijn-1', [23, 60], [2, 47]), fieldRing('klepkozijn-2', [26, 78], [49, 95]), fieldRing('kleprubber', [64, 76], [46, 49.5], 'rubber'),
      tipped('klepraam', [2, 'h - 62'], '-1 * uit', leaf('klepdeel', ['62 - b / 2', 'b / 2 - 62'], ['62', 'h - 62'], -6, { q: 62, t: 52, g: 28 }), windowHandle('klepgreep', [0, 46, 101], 180)),
      when('uitzetschaar', 'uit > 2', rods('schaar', both((s) => [[`${s} * (b / 2 - 61)`, 40, 'h - 62 - 0.55 * (h - 124)'], [`${s} * (b / 2 - 61)`, '2 - 0.35 * (h - 124) * sin(uit) + 20', 'h - 62 - 0.35 * (h - 124) * cos(uit)']]), 10, 'chrome', 8))),
    when('schuifbaar', 'if(klep, false, schuif)', fieldRing('schuifkozijn-1', [23, 56], [4, 47]), fieldRing('schuifkozijn-2', [26, 56], [47, 118]), box('schuifrail', ['56 - b / 2', 'b / 2 - 56'], [76, 82], [55, 62], 'silver'),
      leaf('vast-deel', ['56 - b / 2', 24], ['56', 'h - 56'], 8, { q: 50, t: 46, g: 24 }),
      set('schuifraam', { dx: '-1 * ver / 100 * (b / 2 - 90)' }, leaf('schuifdeel', [-24, 'b / 2 - 58'], ['62', 'h - 58'], 58, { q: 50, t: 46, g: 24 }), pull('schuifgreep', ['b / 2 - 83', 104], ['h / 2 - 200', 'h / 2 + 200'], 1, 'chrome', { d: 18, out: 34 }))),
  ],
  [[1200, 1500, {}], [900, 1500, {}], [1200, 1200, { klep: true }], [1500, 1500, { klep: true }], [1200, 2000, { klep: true }], [2400, 1500, { schuif: true }], [2700, 2400, { schuif: true }]].map(([b, h, v]) => { const [nl, en] = v.klep ? ['uitzetraam', 'top-hung'] : v.schuif ? ['schuifraam', 'sliding'] : ['draairaam', 'turning']; return type(`Vliesgevelraam, ${nl} ${b} x ${h}`, `Curtain wall window, ${en} ${b} x ${h}`, { b, h, klep: Boolean(v.klep), schuif: Boolean(v.schuif) }, [`${b}x${h}`, 'inzetraam', 'aluminium raam', 'gordijngevel', 'klepraam', 'spuiraam'], `${nl}-${b}x${h}`); }),
  { joints: [turns('draaien', 'open', 'draairaam'), turns('uitzetten', 'uit', 'klepraam-kantel', 'Y', 'klep'), slides('schuiven', 'ver', 'schuifraam', 'X', 'schuif')], note: `${SHAPE} Breedte en hoogte zijn stramienmaten. Zet de stijlen en regels uit als het raam in een getekende vliesgevel komt. De maten zijn een eigen voorbeeld.` });

// --- Swing, cold store and removable mullion ----------------------------------------------------------
const half = (r, x, way) => range(13).map((i) => (i * Math.PI) / 12 - Math.PI / 2).map((a) => [`${x} + ${way} * ${(Math.cos(a) * r).toFixed(4)}`, `${way} * ${(Math.sin(a) * r).toFixed(4)}`]);
const swingDoor = component('doordraaideur', ['31-kozijnen', '32.31', 'IfcDoor', 'hout-plaatmateriaal-mdf'], ['Doordraaideur', 'Double-action door'], ['Klapdeur die naar twee kanten open draait en vanzelf dichtvalt, op vloerveren, met een kijkvenster, schopplaten en duwplaten; enkel of dubbel.', 'Swing door that opens both ways and closes by itself, on floor springs, with a vision panel, kick plates and push plates; one or two leaves.'],
  [WIDE(1030, 800, 2600), HIGH(2150, 2000, 2800), OPEN(90, 0, -90), RIGHT, TWO, yes('kv', 'kv', 'Kijkvenster', 'Vision panel'), wide('gb', 'g_b', 'Breedte kijkvenster', 'Width of the vision panel', 300, 150, 600), wide('gh', 'g_h', 'Hoogte kijkvenster', 'Height of the vision panel', 600, 150, 1200), wide('gr', 'g_r', 'Hoekstraal kijkvenster', 'Corner radius of the vision panel', 40, 5, 300), wide('sp', 's_p', 'Hoogte schopplaat (0 = geen)', 'Height of the kick plate (0 = none)', 300, 0, 900), length('bv', 'b_v', 'Breedte van een vleugel', 'Width of a leaf'), length('br', 'b_r', 'Breedte van de ruit', 'Width of the pane'), length('hr', 'h_r', 'Hoogte van de ruit', 'Height of the pane'), length('rr', 'r_r', 'Straal van de ruit', 'Radius of the pane')], [
    arch('kozijn', ['-b / 2', 'b / 2'], 'h', [0, 45], [-55, 55], 'sheetgrey'), arch('kozijnlijst-voor', ['-b / 2 - 12', 'b / 2 + 12'], 'h + 12', [0, 45], [-63, -55], 'sheetgrey'), arch('kozijnlijst-achter', ['-b / 2 - 12', 'b / 2 + 12'], 'h + 12', [0, 45], [55, 63], 'sheetgrey'),
    leaves('bv', 6, 0, 0, 'open', 1, (n, hand) => [
      [['dicht', 'if(kv, false, true)', false], ['raam', 'kv', true]].map(([k, test, hole]) => when(`blad-${n}-${k}-aan`, test, facing(`blad-${n}-${k}`, [corners(['19.9 - bv / 2', 'bv / 2 - 19.9'], [8, 'h - 50']), ...(hole ? [moved(rounded('br', 'hr', 'rr'), 0, 1500)] : [])], -20, 40, 'doorwood'),
        hole ? [facing(`ruit-${n}`, [moved(rounded('br - 1', 'hr - 1', 'rr'), 0, 1500)], -3, 6, 'clear'), both((s, i) => facing(`ruitlijst-${n}-${i + 1}`, [moved(rounded('(br + 50)', '(hr + 50)', '(rr + 25)'), 0, 1500), moved(rounded('br - 6', 'hr - 6', 'max(1, rr - 3)'), 0, 1500)], s > 0 ? 19.5 : -24, 4.5, 'chrome')), facing(`ruitrubber-${n}`, [moved(rounded('br - 0.5', 'hr - 0.5', 'rr'), 0, 1500), moved(rounded('br - 14', 'hr - 14', 'max(1, rr - 7)'), 0, 1500)], -8, 16, 'rubber')] : null)),
      both((s, i) => upright(`bladkant-${n}-${i + 1}`, [half(20, `${s} * (bv / 2 - 20)`, s)], 8, 'h - 58', 'rubber')),
      when(`schop-${n}`, 'sp > 0', both((s, i) => facing(`schopplaat-${n}-${i + 1}`, [corners(['30 - bv / 2', 'bv / 2 - 30'], [14, 'max(20, 14 + sp)'])], s > 0 ? 19.5 : -21.5, 2, 'steel'))),
      both((s, i) => facing(`duwplaat-${n}-${i + 1}`, [moved(rounded(90, 320, 10), `-1 * ${hand} * (bv / 2 - 85)`, 1050)], s > 0 ? 19.5 : -21.5, 2, 'steel')),
      box(`taats-${n}`, [`${hand} * (bv / 2 - 90) - 80`, `${hand} * (bv / 2 - 90) + 65`], [-14, 14], [3, 8.5], 'zinc')]),
    [['een', 'if(tw, -1, if(rechts, 1, -1)) * (b / 2 - 70)', 'true'], ['twee', 'b / 2 - 70', 'tw']].map(([n, x, test]) => when(`veer-${n}`, test, upright(`vloerveer-${n}`, [moved(rounded(108, 300, 4), 0, 0).map(([p, q]) => [`if(${n === 'een' ? 'if(tw, false, rechts)' : 'true'}, -1, 1) * 60 + ${x} + ${q}`, p])], -45, 47.5, 'steel'), post(`vloertaats-${n}`, [[2, 0], [2, 12], [6, 12], [6, 0]], 'dark', { dx: `${x}` }))),
  ],
  [[930, 2115, false, {}], [1030, 2115, false, {}], [1130, 2315, false, {}], [1030, 2115, false, { gb: 350, gh: 350, gr: 175 }], [1600, 2115, true, {}], [1830, 2115, true, {}], [2030, 2315, true, {}], [1830, 2115, true, { gb: 350, gh: 350, gr: 175 }]].map(([b, h, tw, v]) => { const eye = v.gb ? [' met patrijspoort', ' with porthole', '-rond'] : ['', '', '']; return type(`Doordraaideur ${tw ? 'dubbel' : 'enkel'} ${b} x ${h}${eye[0]}`, `Double-action door ${tw ? 'double' : 'single'} ${b} x ${h}${eye[1]}`, { b, h, tw, gb: 300, gh: 600, gr: 40, ...v }, [`${b}x${h}`, 'klapdeur', 'pendeldeur', 'zwaaideur', 'keukendeur', 'vloerveer'], `${tw ? 'dubbel' : 'enkel'}-${b}x${h}${eye[2]}`); }),
  { preview: 'enkel-1030x2115', formulas: [made('bv', 'if(tw, (b - 104) / 2, b - 98)'), made('br', 'min(gb, bv - 160)'), made('hr', 'min(gh, 2 * (h - 1650))'), made('rr', 'min(gr, min(br, hr) / 2 - 0.5)')], joints: [turns('openen', 'open', 'vleugel-een'), turns('openen-twee', 'open', 'vleugel-twee', 'Z', 'tw')], note: `${SHAPE} Breedte en hoogte zijn de buitenmaten van het kozijn. Een negatieve hoek is open naar de andere kant. De maten zijn een eigen voorbeeld in gangbare deurmaten.` });

const coldLeaf = (id, hand, slide) => [
  box(`${id}-blad`, ['-b / 2 - 42', 'b / 2 + 42'], ['-14 - t', -16], [9, 'h + 42'], 'sheetwhite'), mitred(`${id}-rand`, ['-b / 2 - 50', 'b / 2 + 50'], [4, 'h + 50'], [[0, '-t - 12'], [4, '-t - 16'], [26, '-t - 16'], [26, '-t - 13'], [10, '-t - 13'], [10, -17], [26, -17], [26, -14], [0, -14]], 'pale'),
  mitred(`${id}-dichting`, ['-b / 2 - 44', 'b / 2 + 44'], [10, 'h + 44'], [[0, -14.2], [22, -14.2], [22, -9], [16, -4.2], [6, -4.2], [0, -9]], 'rubber'),
  when(`${id}-schopplaat-aan`, 'sp', box(`${id}-schopplaat`, ['-b / 2 - 20', 'b / 2 + 20'], ['-16 - t', '-13.5 - t'], [36, 436], 'steel')),
  when(`${id}-venster`, 'kv', facing(`${id}-vensterlijst`, [moved(rounded(400, 500, 40), 0, 1500), moved(rounded(330, 430, 20), 0, 1500)], '-20 - t', 6.5, 'steel'), facing(`${id}-vensterglas`, [moved(rounded(331, 431, 20), 0, 1500)], '-16.5 - t', 3, 'pane')),
  slide ? [pull(`${id}-greep`, ['100 - b / 2', '-14 - t'], [850, 1350], -1, 'dark', { d: 34, out: 75 })]
    // A long lever on a case; the pin through the leaf opens the door from within.
    : [set(`${id}-slot`, { dx: `-1 * ${hand} * (b / 2 - 40)`, dz: 1080 }, facing(`${id}-slotkast`, [rounded(90, 190, 18)], '-46 - t', 32.5, 'silver'), bar(`${id}-hefboom`, [[0, 0], [0, 260]], 28, 'dark', { dy: '-62 - t' }), stud(`${id}-hefboomnaaf`, [0, '-46 - t', 0], [[-1, 0], [-1, 24], [30, 24], [34, 20], [34, 0]], 'dark'), stud(`${id}-binnenknop`, [0, -16, 0], [[0, 0], [0, 9], [60, 9], [60, 34], [74, 34], [78, 30], [78, 0]], 'green', true)),
      [330, 'h - 330'].map((z, i) => [facing(`${id}-scharnierblad-${i + 1}`, [moved([[-250, -34], [-250, 34], [0, 48], [27, 48], [27, -48], [0, -48]].map(([p, q]) => [`${hand} * ${p}`, q]), `${hand} * (b / 2 + 50)`, z)], '-28 - t', 14.5, 'silver')])],
];
const coldDoor = component('koelceldeur', ['31-kozijnen', '31.3', 'IfcDoor', 'staal-gelakt'], ['Koelceldeur', 'Cold store door'], ['Dikke geïsoleerde deur voor een koel- of vriescel, draaiend of schuivend, met een grote hefboom, een dichting rondom en een strokengordijn.', 'Thick insulated door for a cold room or freezer, hinged or sliding, with a large lever, a gasket all round and a strip curtain.'],
  [WIDE(900, 700, 3000), HIGH(2000, 1800, 3500), wide('t', 't', 'Dikte deurblad', 'Thickness of the leaf', 80, 60, 200), wide('tw', 't_w', 'Dikte wand', 'Thickness of the wall', 100, 60, 250), OPEN(110), { ...wide('ver', 's', 'Opening schuifdeur', 'Opening when sliding', 0, 0, 100), kind: 'number', unit: '%' }, no('schuif', 'schuif', 'Schuifdeur', 'Sliding door'), RIGHT, yes('sp', 'sp', 'Schopplaat', 'Kick plate'), no('kv', 'kv', 'Venster', 'Window'), no('lam', 'lam', 'Strokengordijn', 'Strip curtain')], [
    arch('dagkant', ['-b / 2 - 26', 'b / 2 + 26'], 'h + 26', [0, 26], [0, 'tw'], 'plastic'), arch('omlijsting-buiten', ['-b / 2 - 80', 'b / 2 + 80'], 'h + 80', [0, 80], [-4, 0], 'silver'), arch('omlijsting-binnen', ['-b / 2 - 80', 'b / 2 + 80'], 'h + 80', [0, 80], ['tw', 'tw + 4'], 'silver'), box('drempelplaat', ['-b / 2', 'b / 2'], [-4, 'tw + 4'], [-3, 3], 'steel'),
    when('draaiend', 'if(schuif, false, true)', hinged('draaideur', [0, '-t - 34', 0], 'b + 150', HAND, 'open', -1, coldLeaf('draai', HAND, false)),
      [330, 'h - 330'].map((z, i) => [post(`scharnierkolom-${i + 1}`, [[-60, 0], [-60, 15], [-6, 15], [6, 12], [60, 12], [60, 0]], 'silver', { dx: `${HAND} * (b / 2 + 75)`, dy: '-t - 34', dz: z }), box(`scharniervoet-${i + 1}`, [`${HAND} * (b / 2 + 75) - 24`, `${HAND} * (b / 2 + 75) + 24`], ['-t - 28', -3.5], [`${z} - 58`, `${z} - 8`], 'silver')]),
      box('sluithaak', [`-1 * ${HAND} * (b / 2 + 66) - 14`, `-1 * ${HAND} * (b / 2 + 66) + 14`], ['-t - 34', -3.5], [1040, 1120], 'silver')),
    when('schuivend', 'schuif', sideways('schuifrail', [[['-t - 58', 'h + 112'], [-4, 'h + 112'], [-4, 'h + 204'], ['-t - 58', 'h + 204'], ['-t - 58', 'h + 150'], ['-t - 53', 'h + 150'], ['-t - 53', 'h + 199'], [-9, 'h + 199'], [-9, 'h + 117'], ['-t - 58', 'h + 117']]], '-b / 2 - 90', '2 * b + 260', 'silver'), both((s, i) => box(`railkap-${i + 1}`, s > 0 ? ['1.5 * b + 170', '1.5 * b + 178'] : ['-b / 2 - 98', '-b / 2 - 90'], ['-t - 60', -2], ['h + 110', 'h + 206'], 'dark')),
      set('schuifdeur', { dx: 'ver / 100 * (b + 50)' }, coldLeaf('schuif', '1', true), both((s, i) => [box(`ophangstrip-${i + 1}`, [`${s} * (b / 2 - 120) - 45`, `${s} * (b / 2 - 120) + 45`], ['-t / 2 - 20', '-t / 2 - 10'], ['h + 30', 'h + 165'], 'zinc'), stud(`looprol-${i + 1}`, [`${s} * (b / 2 - 120)`, '-t / 2 - 10', 'h + 145'], [[-2, 0], [-2, 27], [14, 27], [14, 0]], 'dark', true)])),
      box('vloerrol-voet', ['b / 2 + 90', 'b / 2 + 150'], ['-t - 62', '-t - 18'], [-3, 5], 'zinc'), post('vloerrol', [[4, 0], [4, 16], [48, 16], [48, 0]], 'dark', { dx: 'b / 2 + 120', dy: '-t - 34' })),
    when('stroken', 'lam', box('strokenrail', ['4 - b / 2', 'b / 2 - 4'], ['tw - 34', 'tw - 20'], ['h - 50', 'h'], 'steel'), set('strookrij', { countX: 'round(b / 150)', stepX: '(b - 204) / (round(b / 150) - 1)', dx: '2 - b / 2' }, node('strook', 'strut', { section: [[0, 'tw - 18'], [200, 'tw - 20'], [200, 'tw - 18'], [0, 'tw - 16']], side: 1, at: 0, from: 12, to: 'h - 8', mitreFrom: 0, mitreTo: 0 }, { axis: 'z', material: 'strip' }))),
  ],
  [[800, 1900, 80, {}], [900, 2000, 80, {}], [1000, 2100, 100, {}], [1200, 2200, 100, { lam: true }], [900, 2000, 150, { sp: true }], [1400, 2400, 100, { schuif: true }], [1800, 2500, 100, { schuif: true }], [2400, 3000, 120, { schuif: true, lam: true }]].map(([b, h, t, v]) => type(`Koelceldeur, ${v.schuif ? 'schuivend' : 'draaiend'} ${b} x ${h} x ${t}`, `Cold store door, ${v.schuif ? 'sliding' : 'hinged'} ${b} x ${h} x ${t}`, { b, h, t, tw: Math.max(100, t), schuif: false, lam: false, ...v }, [`${b}x${h}`, 'vriesceldeur', 'koeldeur', 'geïsoleerde deur', 'strokengordijn', 'horeca', 'magazijn'], `${v.schuif ? 'schuif' : 'draai'}-${b}x${h}-${t}`)),
  { preview: 'draai-900x2000-80', joints: [turns('openen', 'open', 'draaideur'), slides('schuiven', 'ver', 'schuifdeur', 'X', 'schuif')], note: `${SHAPE} De buitenkant van de wand is y = 0 en de deur zit aan de kant van -y. Breedte en hoogte zijn de vrije doorgang. De maten zijn een eigen voorbeeld.` });

/** A timber leaf w wide with glass above a panel, 54 thick from y. */
const timberLeaf = (id, w, [z0, z1], zp, y, paint) => {
  const x = [`-1 * ${w} / 2`, `${w} / 2`];
  const pane = [[`${x[0]} + 110`, `${x[1]} - 110`], [`${zp} + 55`, `${z1} - 110`]];
  const low = [[`${x[0]} + 110`, `${x[1]} - 110`], [`${z0} + 190`, `${zp} - 55`]];
  return [facing(`${id}-raamwerk`, [corners(x, [z0, z1]), corners(...pane), corners(...low)], y, 54, paint), glazed(`${id}-glas`, (e) => corners(...inside(pane[0], pane[1], `${e} - 12`)), 12, [y + 3, y + 54], paint),
    mitred(`${id}-profiel`, ...low, [[-1, 8], [14, 16], [14, 38], [-1, 46]], paint, y), facing(`${id}-paneel`, [corners(...inside(...low, 12))], y + 18, 18, paint), facing(`${id}-paneelvlak`, [corners(...inside(...low, 50))], y + 13, 28, paint)];
};
const LEAFY = 58;
const milkmaid = component('kozijn-melkmeisje', ['31-kozijnen', '31.3', 'IfcDoor', 'hout-meranti'], ['Kozijn met melkmeisje', 'Frame with removable mullion'], ['Houten kozijn met twee deuren en een uitneembare middenstijl, het melkmeisje; zonder de stijl is de hele breedte vrij voor grote stukken.', 'Timber frame with two doors and a middle mullion that can be taken out; without it the full width is free for large items.'],
  [WIDE(1900, 1500, 2600), HIGH(2300, 2000, 2800), wide('zp', 'z_p', 'Hoogte middenregel', 'Height of the middle rail', 850, 600, 1300), OPEN(100), slope('open2', 'γ', 'Openingshoek tweede deur', 'Opening angle of the second door', 0, 0, 100), yes('mm', 'mm', 'Middenstijl aanwezig', 'Mullion in place'), length('bv', 'b_v', 'Breedte van een deur', 'Width of a door')], [
    arch('kozijn-kant', ['-b / 2', 'b / 2'], 'h', [0, 64], [0, 3], 'greenwood', 20), arch('kozijn', ['-b / 2', 'b / 2'], 'h', [0, 67], [3, 57], 'greenwood', 20), arch('kozijnsponning', ['-b / 2', 'b / 2'], 'h', [0, 50], [57, 114], 'greenwood', 20), arch('tochtprofiel', ['-b / 2', 'b / 2'], 'h', [53, 63], [55, 58.5], 'rubber', 26),
    sideways('onderdorpel', [[[-24, 0], [114, 0], [114, 22], [58, 22], [52, 26], [-24, 16]]], '-b / 2', 'b', 'stone'), both((s, i) => box(`neut-${i + 1}`, s > 0 ? ['b / 2 - 70', 'b / 2'] : ['-b / 2', '70 - b / 2'], [-3, 57], [17, 90], 'stone')),
    when('middenstijl', 'mm', facing('melkmeisje-kant', [corners([-42, 42], [23, 'h - 67'])], 0, 3, 'greenwood'), facing('melkmeisje', [corners([-45, 45], [24, 'h - 67'])], 3, 54, 'greenwood'), box('melkmeisje-rug', [-27, 27], [57, 114], [22, 'h - 50'], 'greenwood'), both((s, i) => box(`melkmeisje-rubber-${i + 1}`, s > 0 ? [31, 41] : [-41, -31], [55, 58.5], [28, 'h - 67'], 'rubber')),
      // Bolts in the head and in the sill hold the mullion.
      ['60', 'h - 240'].map((z, i) => [facing(`grendelplaat-${i + 1}`, [moved(rounded(34, 170, 6), 0, `${z} + 85`)], 113.5, 4, 'chrome'), bar(`grendel-${i + 1}`, [[0, i ? `${z} + 40` : `${z} - 32`], [0, i ? `${z} + 200` : `${z} + 130`]], 13, 'chrome', { dy: 124 }), box(`grendelbeugel-${i + 1}`, [-13, 13], [117, 133], [`${z} + 70`, `${z} + 94`], 'chrome')])),
    [['een', -1, 'open'], ['twee', 1, 'open2']].map(([n, s, a]) => hinged(`deur-${n}`, [`${s} * (30 + bv / 2)`, LEAFY + 62, 0], 'bv', s, a, 1, timberLeaf(`blad-${n}`, 'bv', [28, 'h - 53'], 'zp', LEAFY, 'greenwood'), levers(`kruk-${n}`, [`${-s} * (bv / 2 - 55)`, 1050], [LEAFY, LEAFY + 54], s, { paint: 'brass' }), sideways(`weldorpel-${n}`, [[[LEAFY - 44, 34], [LEAFY + 1, 34], [LEAFY + 1, 78], [LEAFY - 6, 78], [LEAFY - 44, 46]]], '22 - bv / 2', 'bv - 44', 'greenwood'), knuckles(`paumelle-${n}`, [`${s} * bv / 2`, LEAFY + 62], [220, 'h / 2 - 50', 'h - 350'], 100, 'brass'))),
  ],
  [[1700, 2150], [1900, 2300], [2100, 2400], [2400, 2500]].map(([b, h]) => type(`Kozijn met melkmeisje ${b} x ${h}`, `Frame with removable mullion ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'melkmeisje', 'uitneembare tussenstijl', 'dubbele deuren', 'losse middenstijl'], `${b}x${h}`)),
  { preview: '1900x2300', formulas: [made('bv', 'b / 2 - 82')], joints: [turns('openen', 'open', 'deur-een'), turns('openen-twee', 'open2', 'deur-twee')], note: `${SHAPE} De deuren draaien naar binnen. De maten zijn een eigen voorbeeld in gangbare houtmaten.` });

// --- Windows of another outline ------------------------------------------------------------------------
const WINDOW = ['31-kozijnen', '31.2', 'IfcWindow', 'hout-meranti'];
const SASH = no('dr', 'dr', 'Te openen raam', 'Opening window');
/** A window of any outline: fixed glass in the frame, or a sash that turns inwards on hinges at one side. */
const outlined = (shape, hand, zh, zg, xg, paint) => [
  frameIn(shape, paint), when('vast', 'if(dr, false, true)', glazed('vast', shape, 67, [57, 114], paint)),
  when('draaibaar', 'dr', ringIn(shape, 'aanslagrubber', [54, 65], [55, 59.5], 'rubber'), hinged('draairaam', [0, 120, 0], 'b - 106', hand, 'open', 1, sashIn('raam', shape, 53, 70, 59, paint), windowHandle('greep', [xg, 113, zg]),
    knuckles('scharnier', [`${hand} * (b / 2 - 53)`, 120], zh, 80, 'chrome', 8)))];
const incline = (e) => [[`${e} - b / 2`, e], [`b / 2 - ${e}`, e], [`b / 2 - ${e}`, `h1 + rc * (b - ${e}) - ${e} * kc`], [`${e} - b / 2`, `h1 + rc * ${e} - ${e} * kc`]];
const TALL = '(if(h2 > h1, 1, -1))';
const slanted = component('kozijn-schuin', WINDOW, ['Kozijn met schuine bovenzijde', 'Frame with sloping head'], ['Houten kozijn waarvan de bovenkant met het dak meeloopt, met vast glas of een draaiend raam.', 'Timber frame whose head follows the roof, with fixed glass or a turning window.'],
  [WIDE(1200, 500, 3500), wide('h1', 'h_1', 'Hoogte links', 'Height at the left', 1000, 450, 3500), wide('h2', 'h_2', 'Hoogte rechts', 'Height at the right', 1800, 450, 4000), SASH, OPEN(90), ratio('rc', 'r_c', 'Helling bovendorpel', 'Slope of the head'), ratio('kc', 'k_c', 'Lengte per breedte van de bovendorpel', 'Length per width of the head'), length('ls', 'l_s', 'Lengte schuine bovendorpel', 'Length of the sloping head')], [
    outlined(incline, TALL, [130, 'max(h1, h2) - 330'], 'min(h1, h2) / 2 - 40', `-1 * ${TALL} * (b / 2 - 88)`, 'whitewood'), sideways('waterslag', [[[2, 0], [-46, -14], [-46, -24], [-43, -24], [-43, -17], [2, -3]]], '-b / 2', 'b', 'graphite')],
  [[900, 900, 1500], [1200, 1000, 1800], [1200, 600, 1300], [1500, 1000, 2100], [2000, 1000, 2300], [2400, 2100, 3000], [900, 900, 1500, true], [1200, 1000, 1800, true]].map(([b, h1, h2, dr = false]) => type(`Schuin kozijn ${b} x ${h1}/${h2}${dr ? ', te openen' : ''}`, `Sloping frame ${b} x ${h1}/${h2}${dr ? ', opening' : ''}`, { b, h1, h2, dr }, [`${b}x${h2}`, 'trapeziumraam', 'schuin raam', 'topgevelraam', 'gevelkozijn'], `${dr ? 'draai' : 'vast'}-${b}x${h1}-${h2}`)),
  { formulas: [made('rc', '(h2 - h1) / b'), made('kc', 'sqrt(1 + rc * rc)'), made('ls', 'b * kc')], preview: 'draai-1200x1000-1800', joints: [turns('openen', 'open', 'draairaam', 'Z', 'dr')], note: `${SHAPE} De scharnieren zitten aan de hoogste kant. De maten zijn een eigen voorbeeld.` });

const three = (e) => { const z = `(h - h * ${e} * (kl + kr) / b)`; return [[`ul * ${e} / h + ${e} * kl - b / 2`, e], [`b / 2 - ur * ${e} / h - ${e} * kr`, e], [`ul * ${z} / h + ${e} * kl - b / 2`, z]]; };
const triangular = component('kozijn-driehoek', WINDOW, ['Driehoekig kozijn', 'Triangular frame'], ['Houten kozijn in de vorm van een driehoek voor de top van een gevel, met vast dubbel glas.', 'Timber frame in the shape of a triangle for the top of a gable, with fixed double glazing.'],
  [WIDE(2000, 700, 5000), HIGH(1000, 500, 4000), { ...wide('tp', 't_p', 'Plaats van de top (0 = links)', 'Place of the apex (0 = left)', 50, 0, 100), kind: 'number', unit: '%' }, length('ul', 'u_l', 'Top vanaf links', 'Apex from the left'), length('ur', 'u_r', 'Top vanaf rechts', 'Apex from the right'), ratio('kl', 'k_l', 'Lengte per hoogte links', 'Length per height at the left'), ratio('kr', 'k_r', 'Lengte per hoogte rechts', 'Length per height at the right')], [
    frameIn(three, 'whitewood'), glazed('vast', three, 67, [57, 114], 'whitewood'), sideways('waterslag', [[[2, 0], [-46, -14], [-46, -24], [-43, -24], [-43, -17], [2, -3]]], '-b / 2', 'b', 'graphite')],
  [[2000, 1000, 50], [3000, 1500, 50], [4000, 2000, 50], [2400, 2000, 50], [1500, 1000, 0], [2000, 1500, 0], [1500, 1000, 100]].map(([b, h, tp]) => type(`Driehoekig kozijn ${b} x ${h}${tp === 50 ? '' : tp ? ', recht aan de rechterkant' : ', recht aan de linkerkant'}`, `Triangular frame ${b} x ${h}${tp === 50 ? '' : tp ? ', upright at the right' : ', upright at the left'}`, { b, h, tp }, [`${b}x${h}`, 'driehoekig raam', 'topgevel', 'puntraam', 'gevelspits'], `${b}x${h}-${tp}`)),
  { formulas: [made('ul', 'b * tp / 100'), made('ur', 'b - ul'), made('kl', 'sqrt(ul * ul + h * h) / h'), made('kr', 'sqrt(ur * ur + h * h) / h')], note: `${SHAPE} De maten zijn een eigen voorbeeld.` });

/** Pivoted windows: half of the stop lies outside and the other half inside, so that the sash can turn through. */
const pivoted = (shape) => {
  const n = shape(0).length;
  const part = (side, e) => (side ? [...shape(e).slice(n / 2), shape(e)[0]] : shape(e).slice(0, n / 2 + 1));
  const stop = (id, side, y, e, paint = 'whitewood') => facing(id, [[...part(side, e[0]), ...part(side, e[1]).reverse()]], y[0], y[1] - y[0], paint);
  return [ringIn(shape, 'kozijn-kant', [0, 47], [0, 3], 'whitewood'), ringIn(shape, 'kozijn', [0, 50], [3, 114], 'whitewood'),
    when('vast', 'if(dr, false, true)', ringIn(shape, 'aanslag', [49, 67], [3, 57], 'whitewood'), glazed('vast', shape, 67, [57, 114], 'whitewood')),
    when('taatsbaar', 'dr', stop('aanslag-buiten', 1, [3, 27], [49, 67]), stop('aanslag-binnen', 0, [87, 112], [49, 67]), stop('rubber-buiten', 1, [26.5, 30], [54, 65], 'rubber'), stop('rubber-binnen', 0, [84, 87.5], [54, 65], 'rubber'),
      set('taatsraam', { dy: 57, swing: '-1 * open' }, set('taatsraam-nul', { dy: -57 }, sashIn('raam', shape, 53, 70, 30, 'whitewood'), windowHandle('greep', ['-b / 2 + 88', 84, 'h / 2 - 50']))),
      [['onder', 48], ['boven', 'h - 54']].map(([k, z]) => post(`taats-${k}`, [[0, 0], [0, 11], [6, 11], [6, 0]], 'brass', { dy: 57, dz: z })))];
};
const oval = (e) => range(32).map((i) => (i * Math.PI) / 16).map((a) => [`${Math.sin(a).toFixed(5)} * (b / 2 - ${e})`, `h / 2 + ${Math.cos(a).toFixed(5)} * (h / 2 - ${e})`]);
const octagon = (e) => { const x = `b / 2 - ${e}`, k = `(c - ${(0.585786 * e).toFixed(3)})`, r = [[0, `h - ${e}`], [`${x} - ${k}`, `h - ${e}`], [x, `h - ${e} - ${k}`], [x, `${e} + ${k}`], [`${x} - ${k}`, e]]; return [...r, [0, e], ...r.slice(1).reverse().map(([p, q]) => [`-1 * (${p})`, q])]; };
const PIVOT = no('dr', 'dr', 'Taatsend raam', 'Pivoting window');
const ovalWindow = component('raam-ovaal', WINDOW, ['Ovaal raam', 'Oval window'], ['Ovaal houten raam met dubbel glas, vast of taatsend om een staande as.', 'Oval timber window with double glazing, fixed or pivoting round an upright axis.'],
  [WIDE(800, 500, 2000), HIGH(1200, 500, 2500), PIVOT, OPEN(90)], pivoted(oval),
  [[600, 900], [800, 1200], [1000, 1500], [1200, 800], [1500, 1000], [800, 1200, true]].map(([b, h, dr = false]) => type(`Ovaal raam ${b} x ${h}${dr ? ', taatsend' : ''}`, `Oval window ${b} x ${h}${dr ? ', pivoting' : ''}`, { b, h, dr }, [`${b}x${h}`, 'ellips', 'ossenoog', 'ovaal kozijn', 'taatsraam'], `${dr ? 'taats' : 'vast'}-${b}x${h}`)),
  { preview: 'vast-800x1200', joints: [turns('openen', 'open', 'taatsraam', 'Z', 'dr')], note: `${SHAPE} De maten zijn een eigen voorbeeld.` });
const octagonWindow = component('raam-achthoekig', WINDOW, ['Achthoekig raam', 'Octagonal window'], ['Achthoekig houten raam met dubbel glas, vast of taatsend om een staande as.', 'Octagonal timber window with double glazing, fixed or pivoting round an upright axis.'],
  [WIDE(800, 500, 2000), HIGH(800, 500, 2500), PIVOT, OPEN(90), length('c', 'c', 'Afsnijding van de hoeken', 'Cut of the corners')], pivoted(octagon),
  [[600, 600], [800, 800], [1000, 1000], [1200, 1200], [800, 1200], [800, 800, true]].map(([b, h, dr = false]) => type(`Achthoekig raam ${b} x ${h}${dr ? ', taatsend' : ''}`, `Octagonal window ${b} x ${h}${dr ? ', pivoting' : ''}`, { b, h, dr }, [`${b}x${h}`, 'achthoek', 'achtkantig raam', 'taatsraam', 'sierraam'], `${dr ? 'taats' : 'vast'}-${b}x${h}`)),
  { preview: 'taats-800x800', formulas: [made('c', '0.292893 * min(b, h)')], joints: [turns('openen', 'open', 'taatsraam', 'Z', 'dr')], note: `${SHAPE} De maten zijn een eigen voorbeeld.` });
const quarter = (e) => { const q = `${e} / (b - ${e})`, a = `${q} * (57.2958 + 9.5493 * ${q} * ${q})`; return [[`${e} - b / 2`, e], ...range(13).map((i) => (e === 0 ? `${i * 7.5}` : `(${a}) * ${((6 - i) / 6).toFixed(4)} + ${i * 7.5}`)).map((g) => [`(b - ${e}) * cos(${g}) - b / 2`, `(b - ${e}) * sin(${g})`])]; };
const quarterWindow = component('raam-kwartrond', WINDOW, ['Kwartrond raam', 'Quarter-round window'], ['Houten raam in de vorm van een kwart cirkel met dubbel glas, vast of draaiend; twee naast elkaar maken een half rond raam.', 'Timber window in the shape of a quarter circle with double glazing, fixed or turning; two side by side make a half-round window.'],
  [wide('b', 'r', 'Straal', 'Radius', 900, 600, 2500), SASH, OPEN(90)], outlined(quarter, -1, [110, '0.62 * b'], '0.2 * b - 40', '0.4 * b - 80', 'whitewood'),
  [[700], [900], [1200], [1500], [900, true], [1200, true]].map(([b, dr = false]) => type(`Kwartrond raam ${b}${dr ? ', te openen' : ''}`, `Quarter-round window ${b}${dr ? ', opening' : ''}`, { b, dr }, [`R${b}`, 'kwart cirkel', 'boograam', 'kwartcirkelraam'], `${dr ? 'draai' : 'vast'}-${b}`)),
  { preview: 'vast-900', joints: [turns('openen', 'open', 'draairaam', 'Z', 'dr')], note: `${SHAPE} De rechte zijden zitten links en onder; spiegel het raam voor de andere kant. De maten zijn een eigen voorbeeld.` });

// --- Leaded glass ----------------------------------------------------------------------------------------
const PANEL = (e) => [[`${e} - bg / 2`, `bg / 2 - ${e}`], [`126 + ${e}`, `h - 126 - ${e}`]];
const cameBand = (id, e, w = 7) => facing(id, [corners(...PANEL(e)), corners(...PANEL(`(${e} + ${w})`))], 77, 9, 'lead');
const leaded = component('raam-glas-in-lood', WINDOW, ['Glas-in-loodraam', 'Leaded glass window'], ['Houten draairaam met stukjes glas in loodstrippen, in een ruiten- of vierkantpatroon, met een gekleurde rand en bindroeden.', 'Timber casement with small panes in lead cames, in a diamond or square pattern, with a coloured border and saddle bars.'],
  [WIDE(700, 450, 1200), HIGH(1200, 500, 2000), yes('ruit', 'ruit', 'Ruitpatroon (anders vierkant)', 'Diamond pattern (otherwise square)'), wide('mw', 'm_w', 'Breedte van een ruitje', 'Width of a pane', 100, 60, 250), wide('mh', 'm_h', 'Hoogte van een ruitje', 'Height of a pane', 150, 60, 300), wide('rand', 'r', 'Breedte gekleurde rand', 'Width of the coloured border', 45, 25, 90), OPEN(90), RIGHT, length('bg', 'b_g', 'Breedte van het glas', 'Width of the glass'), length('cw', 'c_w', 'Werkelijke breedte ruitje', 'Actual width of a pane'), length('ch', 'c_h', 'Werkelijke hoogte ruitje', 'Actual height of a pane'), count('nx', 'n_x', 'Ruitjes naast elkaar', 'Panes side by side'), count('nz', 'n_z', 'Ruitjes boven elkaar', 'Panes on top of each other'), length('em', 'e_m', 'Schuine maat lood in de breedte', 'Slanted width of the came'), length('fm', 'f_m', 'Schuine maat lood in de hoogte', 'Slanted height of the came')], [
    frameIn(oblong, 'greenwood'), ringIn(oblong, 'aanslagrubber', [54, 65], [55, 59.5], 'rubber'), sideways('waterslag', [[[2, 0], [-46, -14], [-46, -24], [-43, -24], [-43, -17], [2, -3]]], '-b / 2', 'b', 'stone'),
    hinged('draairaam', [0, 120, 0], 'b - 106', HAND, 'open', 1,
      ringIn(oblong, 'raamhout', [53, 134], [62, 75], 'whitewood'), ringIn(oblong, 'raamkant', [53, 131], [59, 62], 'whitewood'), ringIn(oblong, 'raamachter', [53, 118], [75, 113], 'whitewood'), ringIn(oblong, 'glaslat', [117.5, 134], [88, 104], 'whitewood'), ringIn(oblong, 'stopverf', [120, 133], [75, 78], 'dark'),
      // Clear panes in the middle and coloured ones along the edge.
      facing('ruitjes', [corners(...PANEL('(rand + 3)'))], 79.5, 4, 'clear'), [['amberglass', 'x'], ['amberglass', 'z']].map(([paint, k], j) => both((s, i) => { const [x, z] = PANEL('3'), [u, v] = PANEL('(rand + 3)'); return box(`randglas-${2 * j + i + 1}`, k === 'x' ? [u[0], u[1]] : s > 0 ? [u[1], x[1]] : [x[0], u[0]], [79.5, 83.5], k === 'x' ? (s > 0 ? [v[1], z[1]] : [z[0], v[0]]) : [v[0], v[1]], paint); })),
      both((s, i) => both((t, j) => { const [x, z] = PANEL('3'), [u, v] = PANEL('(rand + 3)'); return box(`hoekglas-${2 * i + j + 1}`, s > 0 ? [u[1], x[1]] : [x[0], u[0]], [79.5, 83.5], t > 0 ? [v[1], z[1]] : [z[0], v[0]], 'redglass'); })),
      cameBand('randlood', 0, 8), cameBand('binnenlood', 'rand'),
      both((s, i) => [box(`hoeklood-${i + 1}`, s > 0 ? ['bg / 2 - rand - 7', 'bg / 2 - rand'] : ['rand - bg / 2', 'rand + 7 - bg / 2'], [77, 86], [128, '126 + rand + 2'], 'lead'), box(`hoeklood-${i + 3}`, s > 0 ? ['bg / 2 - rand - 7', 'bg / 2 - rand'] : ['rand - bg / 2', 'rand + 7 - bg / 2'], [77, 86], ['h - 128 - rand', 'h - 128'], 'lead'), both((t, j) => box(`dwarslood-${2 * i + j + 1}`, s > 0 ? ['bg / 2 - rand - 2', 'bg / 2 - 2'] : ['2 - bg / 2', '2 + rand - bg / 2'], [77, 86], t > 0 ? ['h - 126 - rand - 7', 'h - 126 - rand'] : ['126 + rand', '133 + rand'], 'lead'))]),
      set('patroon', { countX: 'nx', stepX: 'cw', countZ: 'nz', stepZ: 'ch', dx: 'rand + 3.5 - bg / 2', dz: '129.5 + rand' },
        when('ruiten', 'ruit', [[0, 1], [1, 0]].map(([p], i) => { const q = (x) => (p ? `cw - ${x}` : x); return facing(`ruitlood-${i + 1}`, [[[q('0'), 0], [q('em'), 0], [q('cw'), 'ch - fm'], [q('cw'), 'ch'], [q('(cw - em)'), 'ch'], [q('0'), 'fm']]], 77.5, 8, 'lead'); }), stud('soldeer', ['cw / 2', 77.5, 'ch / 2'], [[-0.2, 0], [-0.2, 6], [1.2, 4], [1.6, 0]], 'solder')),
        when('vierkanten', 'if(ruit, false, true)', box('staand-lood', ['cw - 3', 'cw + 3'], [77.5, 85.5], [0, 'ch'], 'lead'), box('liggend-lood', [0, 'cw'], [77.5, 85.5], ['ch - 3', 'ch + 3'], 'lead'), stud('soldeerpunt', ['cw', 77.5, 'ch'], [[-0.2, 0], [-0.2, 6], [1.2, 4], [1.6, 0]], 'solder'))),
      [1, 2].map((i) => [bar(`bindroede-${i}`, [['-bg / 2 - 4', `126 + ${i} * (h - 252) / 3`], ['bg / 2 + 4', `126 + ${i} * (h - 252) / 3`]], 8, 'iron', { dy: 91 })]),
      windowHandle('greep', [`-1 * ${HAND} * (b / 2 - 86)`, 113, 'h / 2 - 50'], '-90', 'brass'), knuckles('scharnier', [`${HAND} * (b / 2 - 53)`, 120], [130, 'h - 210'], 80, 'brass', 8)),
  ],
  [[600, 900, true, 100, 150], [700, 1200, true, 100, 150], [900, 1400, true, 120, 180], [600, 900, false, 100, 120], [700, 1200, false, 110, 140], [900, 600, false, 120, 120]].map(([b, h, ruit, mw, mh]) => type(`Glas-in-loodraam ${b} x ${h}, ${ruit ? 'ruiten' : 'vierkanten'}`, `Leaded window ${b} x ${h}, ${ruit ? 'diamonds' : 'squares'}`, { b, h, ruit, mw, mh }, [`${b}x${h}`, 'glas in lood', 'loodglas', 'jaren dertig', 'gebrandschilderd'], `${ruit ? 'ruit' : 'vierkant'}-${b}x${h}`)),
  { preview: 'ruit-700x1200', formulas: [made('bg', 'b - 252'), made('nx', 'max(1, round((bg - 2 * rand - 7) / mw))'), made('nz', 'max(1, round((h - 259 - 2 * rand) / mh))'), made('cw', '(bg - 2 * rand - 7) / nx'), made('ch', '(h - 259 - 2 * rand) / nz'), made('em', '3 * sqrt(1 + cw * cw / (ch * ch))'), made('fm', '3 * sqrt(1 + ch * ch / (cw * cw))')], joints: [turns('openen', 'open', 'draairaam')], note: `${SHAPE} De maten van de ruitjes worden bijgesteld tot er hele ruitjes in passen. Alle maten zijn een eigen voorbeeld.` });

// --- Overhead doors that follow their track --------------------------------------------------------------
const BEND = 400; // the radius that the middle of the panels follows
const SPOT = 45; // the middle of the panels behind the wall
const angleAt = (s) => `max(0, min(90, (${s} - zs) * ${(180 / Math.PI / BEND).toFixed(6)}))`;
const beyond = (s) => `max(0, ${s} - zs - ${((Math.PI / 2) * BEND).toFixed(1)})`;
const inwards = (s) => `${BEND} * (1 - cos(${angleAt(s)})) + ${beyond(s)}`;
const upwards = (s) => `min(${s}, zs) + ${BEND} * sin(${angleAt(s)})`;
const turned = (s) => `${((BEND * Math.PI) / 360).toFixed(4)} * ${angleAt(s)} * ${angleAt(s)} + 90 * ${beyond(s)}`; // the sum of the lean along the track
const along = (i) => `(${i} * ph + so)`;
/** A panel on its way: its middle halfway between the places of its edges and its lean the mean of the track. */
const riding = (i, ...parts) => when(`paneelstel-${i + 1}`, `n > ${i}`, rolled(`paneel-${i + 1}`, [`${SPOT} + (${inwards(along(i))} + ${inwards(along(i + 1))}) / 2`, `(${upwards(along(i))} + ${upwards(along(i + 1))}) / 2`], `-1 * (${turned(along(i + 1))} - (${turned(along(i))})) / ph`, ...parts));
const arc = (r, back = false) => { const a = range(9).map((i) => (i * Math.PI) / 16); return (back ? a.reverse() : a).map((g) => [`${SPOT + BEND} - ${(Math.cos(g) * r).toFixed(2)}`, `h + ${(20 + Math.sin(g) * r).toFixed(2)}`]); };
const trackBand = (id, [r0, r1], x0, l) => { const end = 'h + 420'; return sideways(id, [[[SPOT + BEND - r0, 0], ...arc(r0), [end, `h + ${20 + r0}`], [end, `h + ${20 + r1}`], ...arc(r1, true), [SPOT + BEND - r1, 0]]], x0, l, 'zinc'); };
const turnedDrum = (id, x) => sideways(id, [circle(62, 100, `h + ${BEND + 140}`, 24)], `${x} - 32`, 64, 'silver');
const OVER = 9; // the most panels one above the other
const overheadFrame = [
  both((s, i) => { const x = (a, l) => [s > 0 ? `b / 2 + ${a}` : `-b / 2 - ${a + l}`, l]; return [trackBand(`rail-${i + 1}`, [BEND - 84, BEND - 36], ...x(82, 3)), trackBand(`railflens-${2 * i + 1}`, [BEND - 87, BEND - 84], ...x(46, 39)), trackBand(`railflens-${2 * i + 2}`, [BEND - 36, BEND - 33], ...x(46, 39)),
    box(`hoeklijn-${i + 1}`, s > 0 ? ['b / 2 + 85', 'b / 2 + 89'] : ['-b / 2 - 89', '-b / 2 - 85'], [0.5, 128], [0, 'h + 10'], 'zinc'), box(`hoeklijnflens-${i + 1}`, s > 0 ? ['b / 2 + 40', 'b / 2 + 130'] : ['-b / 2 - 130', '-b / 2 - 40'], [0.5, 4], [0, 'h + 300'], 'zinc'), box(`zijrubber-${i + 1}`, s > 0 ? ['b / 2 + 6', 'b / 2 + 40'] : ['-b / 2 - 40', '-b / 2 - 6'], [4, 24], [0, 'h + 10'], 'rubber'),
    box(`ophanging-${i + 1}`, s > 0 ? ['b / 2 + 85', 'b / 2 + 125'] : ['-b / 2 - 125', '-b / 2 - 85'], ['h + 280', 'h + 284'], ['h + 330', 'h + 640'], 'zinc'), stud(`railbuffer-${i + 1}`, [`${s} * (b / 2 + 64)`, 'h + 420', `h + ${20 + BEND - 60}`], [[-45, 0], [-45, 14], [-4, 18], [-4, 26], [0, 26], [0, 0]], 'rubber', true),
    // The shaft with a cable drum at each end and springs that carry the weight.
    turnedDrum(`kabeltrommel-${i + 1}`, `${s} * (b / 2 + 60)`), box(`aslager-${i + 1}`, s > 0 ? ['b / 2 + 98', 'b / 2 + 104'] : ['-b / 2 - 104', '-b / 2 - 98'], [0.5, 170], [`h + ${BEND + 60}`, `h + ${BEND + 220}`], 'zinc'), box(`lagervoet-${i + 1}`, s > 0 ? ['b / 2 + 98', 'b / 2 + 138'] : ['-b / 2 - 138', '-b / 2 - 98'], [0.5, 5], [`h + ${BEND + 60}`, `h + ${BEND + 220}`], 'zinc'),
    rods(`hefkabel-${i + 1}`, [[[`${s} * (b / 2 + 41)`, 60, `h + ${BEND + 140}`], [`${s} * (b / 2 + 41)`, 60, 'so + 40']]], 5, 'steel')]; }),
  sideways('torsieas', [circle(12.5, 100, `h + ${BEND + 140}`, 16)], '-b / 2 - 125', 'b + 330', 'steel'),
  both((s, i) => set(`veer-${i + 1}`, { countX: 'round((b / 2 - 420) / 26)', stepX: `${s} * 26`, dx: `${s} * 130` }, sideways(`veerwinding-${i + 1}`, [circle(45, 100, `h + ${BEND + 140}`, 16), circle(33, 100, `h + ${BEND + 140}`, 16)], -10, 20, 'dark'))),
  box('middenlager', [-4, 4], [0.5, 150], [`h + ${BEND + 80}`, `h + ${BEND + 200}`], 'zinc'), sideways('middenlagerring', [circle(52, 100, `h + ${BEND + 140}`, 18), circle(12, 100, `h + ${BEND + 140}`, 18)], -30, 26, 'zinc'),
  // The drive at the end of the shaft with its control box on the wall.
  box('aandrijfkast', ['b / 2 + 145', 'b / 2 + 215'], [40, 160], [`h + ${BEND + 50}`, `h + ${BEND + 215}`], 'blue'), post('aandrijfmotor', [[`h + ${BEND - 190}`, 0], [`h + ${BEND - 190}`, 48], [`h + ${BEND - 180}`, 55], [`h + ${BEND + 40}`, 55], [`h + ${BEND + 52}`, 40], [`h + ${BEND + 52}`, 0]], 'blue', { dx: 'b / 2 + 180', dy: 100 }), rods('motorkabel', [[['b / 2 + 250', 6, 1500], ['b / 2 + 250', 6, `h + ${BEND - 150}`]], [['b / 2 + 250', 6, `h + ${BEND - 150}`], ['b / 2 + 220', 60, `h + ${BEND - 150}`]]], 9, 'black'),
  soft('bedieningskast', 190, [90, 0.5], [1230, 1520], 'pale', { x: 'b / 2 + 250' }), [['green', 1430], ['red', 1375], ['black', 1320]].map(([paint, z], i) => button(`knop-${i + 1}`, ['b / 2 + 250', 90, z], 17, 9, paint, true)),
];
/** Hinges between the panels and rollers in the track; a panel is drawn round its own middle. */
const running = (i) => [both((s, k) => [bar(`rolas-${2 * i + k + 1}`, [[`${s} * (b / 2 - 40)`, 0], [`${s} * (b / 2 + 66)`, 0]], 11, 'steel', { dy: 60, dz: 'ph / 2 - 30' }), sideways(`rol-${2 * i + k + 1}`, [circle(23, 60, 'ph / 2 - 30', 16)], s > 0 ? 'b / 2 + 52' : '-b / 2 - 74', 22, 'plastic'), box(`rolhouder-${2 * i + k + 1}`, [`${s} * (b / 2 - 5) - 35`, `${s} * (b / 2 - 5) + 35`], [19, 68], ['ph / 2 - 65', 'ph / 2 - 40'], 'zinc')])];
const OVERHEAD = [length('ph', 'h_p', 'Hoogte van een paneel', 'Height of a panel'), count('n', 'n', 'Aantal panelen', 'Number of panels'), length('zs', 'z_s', 'Begin van de bocht', 'Start of the bend'), length('so', 's_o', 'Afgelegde weg', 'Distance travelled')];
const FOLD = [[-18, '1.5 - ph / 2'], [-6, '1.5 - ph / 2'], [-3, '9 - ph / 2'], [3, '9 - ph / 2'], [6, '1.5 - ph / 2'], [20, '1.5 - ph / 2'], [20, 'ph / 2 - 1.5'], [6, 'ph / 2 - 1.5'], [3, 'ph / 2 + 5'], [-3, 'ph / 2 + 5'], [-6, 'ph / 2 - 1.5'], [-18, 'ph / 2 - 1.5'], [-20, 'ph / 2 - 4'], ...[0.25, -0.25].flatMap((f) => [[-20, `${f} * ph + 7`], [-16, `${f} * ph + 4`], [-16, `${f} * ph - 4`], [-20, `${f} * ph - 7`]]), [-20, '4 - ph / 2']];
const slab = (id, x0, l, paint = 'sheetwhite') => sideways(id, [FOLD], x0, l, paint);
const SHOE = (id, x0, l) => sideways(id, [[[-12, '4 - ph / 2'], [-14, '-ph / 2 - 6'], [-8, '-ph / 2 - 16'], [8, '-ph / 2 - 16'], [14, '-ph / 2 - 6'], [12, '4 - ph / 2']]], x0, l, 'rubber');
const WICKET = 'if(open > 0, 0, loop)';
const wicketDoor = component('sectionaaldeur-loopdeur', ['31-kozijnen', '31.30', 'IfcDoor', 'staal-gelakt'], ['Sectionaaldeur met loopdeur', 'Sectional overhead door with wicket door'], ['Sectionaaldeur van geïsoleerde panelen met een loopdeur erin, die onder het plafond schuift; met rails, veren en aandrijving.', 'Sectional overhead door of insulated panels with a wicket door in it, which slides up under the ceiling; with tracks, springs and drive.'],
  [WIDE(4000, 2500, 6000), HIGH(4000, 2500, 4500), PERCENT, slope('loop', 'β', 'Openingshoek loopdeur (alleen als de deur dicht is)', 'Opening angle of the wicket door (only when the door is shut)', 0, 0, 90), wide('bl', 'b_l', 'Breedte loopdeur', 'Width of the wicket door', 900, 700, 1200), yes('kv', 'kv', 'Vensters', 'Windows'), ...OVERHEAD], [
    overheadFrame, range(OVER).map((i) => riding(i,
      i < 4 ? [slab(`paneel-links-${i + 1}`, '-b / 2 - 38', 'b / 2 + 38 - bl / 2 - 40'), slab(`paneel-rechts-${i + 1}`, 'bl / 2 + 40', 'b / 2 - bl / 2 - 2'), both((s, k) => box(`loopdeurstijl-${2 * i + k + 1}`, s > 0 ? ['bl / 2 + 3', 'bl / 2 + 41'] : ['-bl / 2 - 41', '-bl / 2 - 3'], [-23, 23], ['1 - ph / 2', 'ph / 2 - 1'], 'silver')),
        // The wicket leaf is cut at the panels as well; each part turns round the same line.
        hinged(`loopdeurdeel-${i + 1}`, [0, -30, 0], 'bl', -1, WICKET, -1, i === 3 ? box('loopdeurkop', ['42 - bl / 2', 'bl / 2 - 42'], [-19.5, 19], ['2 - ph / 2', 'ph / 2 - 80'], 'sheetwhite') : slab(`loopdeurpaneel-${i + 1}`, '40 - bl / 2', 'bl - 80'), both((s, k) => box(`loopdeurrand-${2 * i + k + 1}`, s > 0 ? ['bl / 2 - 41', 'bl / 2'] : ['-bl / 2', '41 - bl / 2'], [-23, 23], [i ? '1 - ph / 2' : '10 - ph / 2', i === 3 ? 'ph / 2 - 45' : 'ph / 2 - 1'], 'silver')),
          i === 3 ? box('loopdeurbovenrand', ['40 - bl / 2', 'bl / 2 - 40'], [-23, 23], ['ph / 2 - 82', 'ph / 2 - 45'], 'silver') : null, i === 0 ? box('loopdeuronderrand', ['40 - bl / 2', 'bl / 2 - 40'], [-23, 23], ['10 - ph / 2', '40 - ph / 2'], 'silver') : null,
          i === 2 ? levers('loopdeurkruk', ['bl / 2 - 21', 30], [-23, 23], -1, { long: 115 }) : null, i === 3 ? [box('dranger', ['60 - bl / 2', '290 - bl / 2'], [23, 68], ['ph / 2 - 78', 'ph / 2 - 50'], 'silver')] : null, i % 2 ? null : knuckles(`loopdeurscharnier-${i + 1}`, ['-bl / 2', -30], [0], 90, 'graphite', 8)),
        i === 3 ? box('loopdeurbovendorpel', ['-bl / 2 - 3', 'bl / 2 + 3'], [-22.5, 22.5], ['ph / 2 - 41', 'ph / 2 - 1.5'], 'silver') : null] : slab(`paneel-heel-${i + 1}`, '-b / 2 - 38', 'b + 76'),
      i === 0 ? [box('drempel', ['-b / 2 - 36', 'b / 2 + 36'], [-22, 22], ['-ph / 2 - 6', '8 - ph / 2'], 'silver'), SHOE('vloerrubber', '-b / 2 - 36', 'b + 72')] : null, running(i),
      i === 3 ? when('vensters', 'kv', both((s, k) => { const x = `${s} * (b / 4 + bl / 4 + 20)`; return [facing(`vensterlijst-${k + 1}`, [bevelled(500, 260, 40, x, 0), bevelled(440, 200, 20, x, 0)], -25, 50, 'black'), facing(`vensterruit-${k + 1}`, [bevelled(441, 201, 20, x, 0)], -21.5, 43, 'clear')]; })) : null)),
  ],
  [[3000, 3000], [3500, 3500], [4000, 4000], [4500, 4500], [5000, 4500], [3000, 2500], [6000, 4500]].map(([b, h]) => type(`Sectionaaldeur met loopdeur ${b} x ${h}`, `Sectional door with wicket door ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'overheaddeur', 'bedrijfsdeur', 'loopdeur', 'roldeur', 'industriedeur'], `${b}x${h}`)),
  { preview: '4000x4000', formulas: [made('n', 'round(h / 500)'), made('zs', 'h + 20'), made('ph', 'zs / n'), made('so', 'open / 100 * zs')], joints: [{ id: 'heffen', kind: 'slide', parameter: 'open' }, { id: 'loopdeur', kind: 'rotate', parameter: 'loop' }],
    note: `${SHAPE} Breedte en hoogte zijn de vrije opening; de binnenkant van de wand is y = 0 en de deur hangt binnen. De loopdeur draait naar buiten, dus de dagkant moet daar ruimte voor geven. De straal van de rail en de onderdelen zijn een eigen voorbeeld.` });

const glassDoor = component('sectionaaldeur-volglas', ['31-kozijnen', '31.30', 'IfcDoor', 'metaal-aluminium'], ['Sectionaaldeur volglas', 'Full-vision sectional overhead door'], ['Sectionaaldeur van slanke aluminium ramen met heldere vulling, voor showrooms, garages en brandweerkazernes.', 'Sectional overhead door of slim aluminium frames with clear infill, for showrooms, garages and fire stations.'],
  [WIDE(4000, 2000, 6000), HIGH(3500, 2000, 4500), PERCENT, wide('bv', 'b_v', 'Breedte van een vak, ongeveer', 'Width of a bay, about', 900, 500, 1500), yes('dp', 'dp', 'Dicht onderpaneel', 'Solid bottom panel'), length('bw', 'b_w', 'Werkelijke breedte van een vak', 'Actual width of a bay'), count('nv', 'n_v', 'Aantal vakken', 'Number of bays'), ...OVERHEAD], [
    overheadFrame, range(OVER).map((i) => { const open = [both((s, k) => box(`regel-${2 * i + k + 1}`, ['-b / 2 - 38', 'b / 2 + 38'], [-20, 20], s > 0 ? ['ph / 2 - 52', 'ph / 2 - 1.5'] : ['1.5 - ph / 2', '52 - ph / 2'], 'silver')),
      set(`stijlen-${i + 1}`, { countX: 'nv + 1', stepX: 'bw', dx: '-b / 2 - 5' }, box(`stijl-${i + 1}`, [-33, 33], [-19, 19], ['50 - ph / 2', 'ph / 2 - 50'], 'silver')), box(`ruit-buiten-${i + 1}`, ['-b / 2 - 20', 'b / 2 + 20'], [-13, -10], ['48 - ph / 2', 'ph / 2 - 48'], 'acrylic'), box(`ruit-binnen-${i + 1}`, ['-b / 2 - 20', 'b / 2 + 20'], [9, 12], ['48 - ph / 2', 'ph / 2 - 48'], 'acrylic'),
      set(`rubbers-${i + 1}`, { countX: 'nv', stepX: 'bw', dx: 'bw / 2 - b / 2 - 5' }, facing(`ruitrubber-${i + 1}`, [corners(['31 - bw / 2', 'bw / 2 - 31'], ['50 - ph / 2', 'ph / 2 - 50']), corners(['37 - bw / 2', 'bw / 2 - 37'], ['56 - ph / 2', 'ph / 2 - 56'])], -15, 28, 'rubber'))];
    return riding(i, i ? open : [when('onder-open', 'if(dp, false, true)', open), when('onder-dicht', 'dp', slab('onderpaneel', '-b / 2 - 38', 'b + 76', 'silver')), SHOE('vloerrubber', '-b / 2 - 36', 'b + 72'), box('handgreep', [-90, 90], [-34, -19], ['-ph / 2 + 70', '-ph / 2 + 95'], 'dark')], running(i)); }),
  ],
  [[2500, 2500], [3000, 3000], [3500, 3500], [4000, 3500], [4000, 4500], [5000, 4500], [6000, 4500]].map(([b, h]) => type(`Sectionaaldeur volglas ${b} x ${h}`, `Full-vision sectional door ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'overheaddeur', 'glazen garagedeur', 'full vision', 'brandweerkazerne', 'showroomdeur'], `${b}x${h}`)),
  { preview: '4000x3500', formulas: [made('n', 'round(h / 500)'), made('zs', 'h + 20'), made('ph', 'zs / n'), made('so', 'open / 100 * zs'), made('nv', 'max(1, round((b + 10) / bv))'), made('bw', '(b + 10) / nv')], joints: [{ id: 'heffen', kind: 'slide', parameter: 'open' }],
    note: `${SHAPE} Breedte en hoogte zijn de vrije opening; de binnenkant van de wand is y = 0 en de deur hangt binnen. De straal van de rail en de profielmaten zijn een eigen voorbeeld.` });

// --- Folding and sliding ----------------------------------------------------------------------------------
const THICK = 60;
const foldLeaf = (id, way, last) => { const x = (a, l) => (way > 0 ? [a, `${a} + ${l}`] : [`-1 * (${a} + ${l})`, `-1 * (${a})`]); const mid = way > 0 ? 'bv / 2' : '-bv / 2'; return [
  facing(`${id}-dicht`, [corners(x('25', 'bv - 50'), [30, 'h - 20']), bevelled('bg', 'hr', 45, mid, 1700)], -THICK + 4, THICK - 8, 'sheetblue'), facing(`${id}-vensterlijst`, [bevelled('(bg + 50)', '(hr + 50)', 60, mid, 1700), bevelled('(bg - 2)', '(hr - 2)', 45, mid, 1700)], -THICK + 1, THICK - 2, 'black'), facing(`${id}-ruit`, [bevelled('(bg - 1)', '(hr - 1)', 45, mid, 1700)], -THICK + 8, THICK - 16, 'clear'),
  facing(`${id}-lijst`, [corners(x('4', 'bv - 8'), [25, 'h - 15']), corners(x('26', 'bv - 52'), [47, 'h - 37'])], -THICK, THICK, 'sheetdark'), [0, 1].map((k) => box(`${id}-kantrubber-${k + 1}`, x(k ? 'bv - 4' : '0', '4'), [-THICK + 14, -14], [26, 'h - 16'], 'rubber')), box(`${id}-vloerborstel`, x('6', 'bv - 12'), [-THICK / 2 - 9, -THICK / 2 + 9], [4, 26], 'rubber'),
  last ? [box(`${id}-grendel`, x('bv - 90', '30'), [0, 14], [900, 1300], 'zinc'), bar(`${id}-greep`, [[way > 0 ? 'bv - 150' : '150 - bv', 950], [way > 0 ? 'bv - 150' : '150 - bv', 1250]], 24, 'steel', { dy: 45 }), [990, 1210].map((z, k) => stud(`${id}-greepsteun-${k + 1}`, [way > 0 ? 'bv - 150' : '150 - bv', 0, z], [[-1, 0], [-1, 8], [45, 8], [45, 0]], 'steel', true))] : null]; };
/** Leaves that fold against each other: every second hinge lies at the other face and runs along the track. */
const folding = (side, way, k = 1) => { const id = `vleugel-${side}-${k}`, odd = k % 2 === 1, y = odd ? 0 : -THICK; const reach = way > 0 ? 'bv' : '-bv';
  return when(`${id}-aan`, `n${side[0]} >= ${k}`, set(id, { dx: k === 1 ? `${-way} * b / 2` : reach, dy: y, swing: `${k === 1 ? way : odd ? 2 * way : -2 * way} * open` }, set(`${id}-nul`, { dy: -y },
    foldLeaf(`deel-${side}-${k}`, way, false), knuckles(`scharnier-${side}-${k}`, [0, y], [300, 'h / 2 - 70', 'h - 440'], 140, 'zinc', 12),
    odd ? null : [post(`looprol-${side}-${k}`, [['h - 22', 0], ['h - 22', 9], ['h + 40', 9], ['h + 40', 24], ['h + 64', 24], ['h + 64', 0]], 'dark', { dx: way > 0 ? 'bv - 30' : '30 - bv', dy: -THICK / 2 })],
    k < 4 ? folding(side, way, k + 1) : null))); };
const foldingDoor = component('vouwdeur-industrie', ['31-kozijnen', '31.30', 'IfcDoor', 'staal-gelakt'], ['Schuifvouwdeur groot', 'Large folding door'], ['Grote deur van geïsoleerde stalen delen die naar beide kanten opvouwen, hangend aan een rail; voor hallen, remises en kazernes.', 'Large door of insulated steel leaves that fold to both sides, hanging from a track; for halls, depots and fire stations.'],
  [WIDE(4800, 2000, 7000), HIGH(4500, 2500, 6000), OPEN(86), whole('nl', 'n_l', 'Delen naar links', 'Leaves to the left', 2, 0, 4), whole('nr', 'n_r', 'Delen naar rechts', 'Leaves to the right', 2, 0, 4), length('bv', 'b_v', 'Breedte van een deel', 'Width of a leaf'), length('bg', 'b_g', 'Breedte van een venster', 'Width of a window'), length('hr', 'h_r', 'Hoogte van een venster', 'Height of a window')], [
    both((s, i) => box(`stijl-${i + 1}`, s > 0 ? ['b / 2 + 2', 'b / 2 + 102'] : ['-b / 2 - 102', '-b / 2 - 2'], [-THICK - 20, 40], [0, 'h + 140'], 'sheetdark')), sideways('looprail', [[[-THICK / 2 - 38, 'h + 10'], [-THICK / 2 - 12, 'h + 10'], [-THICK / 2 - 12, 'h + 15'], [-THICK / 2 - 33, 'h + 15'], [-THICK / 2 - 33, 'h + 75'], [-THICK / 2 + 33, 'h + 75'], [-THICK / 2 + 33, 'h + 15'], [-THICK / 2 + 12, 'h + 15'], [-THICK / 2 + 12, 'h + 10'], [-THICK / 2 + 38, 'h + 10'], [-THICK / 2 + 38, 'h + 80'], [-THICK / 2 - 38, 'h + 80']]], '-b / 2 - 2', 'b + 4', 'zinc'),
    box('bovenregel', ['-b / 2 - 2', 'b / 2 + 2'], [-THICK - 19, 39], ['h + 80', 'h + 139'], 'sheetdark'), box('regenkap', ['-b / 2 - 102', 'b / 2 + 102'], [-THICK - 90, -THICK - 19.5], ['h + 128', 'h + 134'], 'sheetdark'), box('regenkaprand', ['-b / 2 - 102', 'b / 2 + 102'], [-THICK - 90, -THICK - 85], ['h + 90', 'h + 130'], 'sheetdark'),
    folding('links', 1), folding('rechts', -1), when('sluitrubber', 'if(nl > 0, if(nr > 0, open < 1, false), false)', box('middenrubber', ['nl * bv - b / 2 - 5', 'nl * bv - b / 2 + 5'], [-THICK + 10, -10], [30, 'h - 20'], 'black')),
  ],
  [[6000, 6000, 4, 4], [2400, 3000, 2, 0], [3000, 3000, 2, 2], [4000, 4000, 2, 2], [4800, 4500, 2, 2], [4000, 4500, 4, 0], [6000, 5000, 4, 2], [6000, 4500, 4, 4]].map(([b, h, l, r]) => type(`Schuifvouwdeur ${b} x ${h}, ${l} + ${r} delen`, `Folding door ${b} x ${h}, ${l} + ${r} leaves`, { b, h, nl: l, nr: r }, [`${b}x${h}`, 'vouwdeur', 'harmonicadeur', 'industriedeur', 'brandweerkazerne', 'remise', 'hangardeur'], `${b}x${h}-${l}-${r}`)),
  { preview: '4800x4500-2-2', formulas: [made('bv', 'b / max(2, nl + nr)'), made('bg', 'max(130, bv - 260)'), made('hr', 'min(700, h / 5)')], joints: [turns('links', 'open', 'vleugel-links-1'), turns('rechts', 'open', 'vleugel-rechts-1')],
    note: `${SHAPE} Breedte en hoogte zijn de vrije opening. De delen vouwen naar binnen, dat is de kant van +y. Kies per kant een even aantal delen, dan loopt het laatste deel aan de rail. De maten van de delen zijn een eigen voorbeeld.` });

const steelLeaf = (id, x, way) => { const w = `(${x[1]} - (${x[0]}))`; return [
  mitred(`${id}-lijst`, x, [12, 'h + 40'], [[0, 0], [33, 0], [35, 2], [35, 14], [22, 14], [22, 35], [0, 35]], 'blacksteel', -58), mitred(`${id}-glaslat`, x, [12, 'h + 40'], [[21.8, 24], [35, 24], [35, 33], [33, 35], [21.8, 35]], 'blacksteel', -58), box(`${id}-ruit`, [`${x[0]} + 24`, `${x[1]} - 24`], [-43.8, -34.2], [36, 'h + 16'], 'clear'),
  both((s, i) => { const y = s > 0 ? [-34, -24] : [-57, -44]; return [set(`${id}-staanders-${i + 1}`, { countX: 'nx - 1', stepX: `(${w} - 70) / nx`, dx: `${x[0]} + 35 + (${w} - 70) / nx` }, box(`${id}-roede-${i + 1}`, [-10, 10], y, [46, 'h + 6'], 'blacksteel')), set(`${id}-liggers-${i + 1}`, { countZ: 'nz - 1', stepZ: '(h - 42 - hp) / nz', dz: '47 + hp + (h - 42 - hp) / nz' }, box(`${id}-dwarsroede-${i + 1}`, [`${x[0]} + 34`, `${x[1]} - 34`], y.map((v) => v + (s > 0 ? -0.5 : 0.5)), [-10, 10], 'blacksteel')),
    when(`${id}-paneel-${i + 1}-aan`, 'hp > 60', box(`${id}-paneel-${i + 1}`, [`${x[0]} + 34`, `${x[1]} - 34`], s > 0 ? [-34.5, -27] : [-54, -43.5], [46, '47 + hp'], 'blacksteel')), bar(`${id}-greep-${i + 1}`, [[way > 0 ? `${x[1]} - 17` : `${x[0]} + 17`, 850], [way > 0 ? `${x[1]} - 17` : `${x[0]} + 17`, 1250]], 14, 'brass', { dy: s > 0 ? -5 : -92 }), [870, 1230].map((z, k) => stud(`${id}-greephals-${2 * i + k + 1}`, [way > 0 ? `${x[1]} - 17` : `${x[0]} + 17`, s > 0 ? -23 : -58, z], s > 0 ? [[-1, 0], [-1, 5], [17, 5], [17, 0]] : [[-1, 0], [-1, 5], [33, 5], [33, 0]], 'brass', s > 0))]; }),
  [0.2, 0.8].map((f, i) => [box(`${id}-hanger-${i + 1}`, [`${x[0]} + ${f} * ${w} - 30`, `${x[0]} + ${f} * ${w} + 30`], [-45, -39], ['h + 38', 'h + 92'], 'zinc'), both((s, k) => stud(`${id}-looprol-${2 * i + k + 1}`, [`${x[0]} + ${f} * ${w} + ${s * 20}`, -39, 'h + 80'], [[-1, 0], [-1, 13], [9, 13], [9, 0]], 'dark', true))])]; };
const steelSlider = component('schuifdeur-staal-roeden', ['31-kozijnen', '32.32', 'IfcDoor', 'staal-gelakt'], ['Stalen schuifdeur met roeden', 'Steel sliding door with glazing bars'], ['Slanke zwarte stalen binnenschuifdeur met glas en roeden, enkel of dubbel, die aan een rail voor de wand langs schuift.', 'Slim black steel interior sliding door with glass and glazing bars, with one or two leaves, that slides in front of the wall on a track.'],
  [wide('b', 'b', 'Breedte van de opening', 'Width of the opening', 1800, 800, 3600), wide('h', 'h', 'Hoogte van de opening', 'Height of the opening', 2350, 2000, 3000), PERCENT, yes('tw', 'tw', 'Twee vleugels', 'Two leaves'), whole('nx', 'n_x', 'Vakken naast elkaar', 'Panes side by side', 2, 1, 5), whole('nz', 'n_z', 'Vakken boven elkaar', 'Panes on top of each other', 4, 1, 8), wide('hp', 'h_p', 'Hoogte dicht onderpaneel (0 = geen)', 'Height of the solid bottom panel (0 = none)', 0, 0, 900), length('bv', 'b_v', 'Breedte van een vleugel', 'Width of a leaf')], [
    sideways('railkast', [[[-72, 'h + 47'], [-50, 'h + 47'], [-50, 'h + 50'], [-69, 'h + 50'], [-69, 'h + 112'], [-3, 'h + 112'], [-3, 'h + 47'], [0, 'h + 47'], [0, 'h + 115'], [-72, 'h + 115']]], '-b / 2 - bv - 20', 'if(tw, b + 2 * bv, 2 * b + 60) + 40', 'blacksteel'), box('looplijst', ['-b / 2 - bv - 16', 'if(tw, b / 2 + bv, b / 2 + 40) + 16'], [-32, -3], ['h + 60', 'h + 67'], 'zinc'),
    set('vleugel-een', { dx: '-1 * open / 100 * (bv - 40)' }, steelLeaf('links', ['if(tw, 2 - bv, -bv / 2)', 'if(tw, -2, bv / 2)'], 1)), when('tweede', 'tw', set('vleugel-twee', { dx: 'open / 100 * (bv - 40)' }, steelLeaf('rechts', ['2', 'bv - 2'], -1))),
    both((s, i) => when(`geleider-${i + 1}-aan`, s > 0 ? 'tw' : 'true', box(`vloergeleider-${i + 1}`, [`${s} * (b / 2 + 14) - 20`, `${s} * (b / 2 + 14) + 20`], [-64, -18], [0, 5], 'blacksteel'), both((t, k) => box(`geleidewang-${2 * i + k + 1}`, [`${s} * (b / 2 + 14) - 20`, `${s} * (b / 2 + 14) + 20`], t > 0 ? [-22, -18] : [-64, -60], [4, 26], 'blacksteel')))),
    when('aanslaglat-aan', 'if(tw, false, true)', box('aanslaglat', ['b / 2 + 42', 'b / 2 + 57'], [-58, 0], [0, 'h + 40'], 'blacksteel')),
  ],
  [[1600, 2350, true, 2, 4, 0], [1800, 2350, true, 2, 4, 0], [2400, 2600, true, 3, 5, 0], [1800, 2350, true, 2, 4, 500], [900, 2150, false, 2, 4, 0], [1000, 2350, false, 2, 4, 0], [1200, 2600, false, 3, 5, 0]].map(([b, h, tw, nx, nz, hp]) => type(`Stalen schuifdeur ${tw ? 'dubbel' : 'enkel'} ${b} x ${h}${hp ? ' met onderpaneel' : ''}`, `Steel sliding door ${tw ? 'double' : 'single'} ${b} x ${h}${hp ? ' with bottom panel' : ''}`, { b, h, tw, nx, nz, hp }, [`${b}x${h}`, 'steellook', 'staallook', 'taatsdeur', 'industriële schuifdeur', 'kamer en suite'], `${tw ? 'dubbel' : 'enkel'}-${b}x${h}${hp ? '-paneel' : ''}`)),
  { preview: 'dubbel-1800x2350', formulas: [made('bv', 'if(tw, b / 2 + 40, b + 80)')], joints: [slides('links', 'open', 'vleugel-een'), slides('rechts', 'open', 'vleugel-twee', 'X', 'tw')], note: `${SHAPE} De wand is y = 0 en de deur hangt aan de kant van -y. De maten zijn een eigen voorbeeld.` });

// --- Hatches, louvres and a round roof light ---------------------------------------------------------------
const hatch = component('loketraam', ['31-kozijnen', '31.2', 'IfcWindow', 'metaal-aluminium'], ['Loketraam', 'Service hatch window'], ['Raam met een schuivend glasdeel boven een balie, voor een kassa, receptie, apotheek of portier.', 'Window with a sliding pane above a counter, for a ticket office, reception, pharmacy or gatehouse.'],
  [WIDE(1400, 700, 3000), HIGH(1100, 700, 1800), wide('d', 'd', 'Diepte van het blad', 'Depth of the counter', 550, 250, 900), wide('tw', 't_w', 'Dikte van de wand', 'Thickness of the wall', 150, 90, 400), PERCENT, yes('gl', 'gl', 'Doorgeefbak in het blad', 'Tray in the counter'), yes('sp', 'sp', 'Spreekrooster', 'Speech grille')], [
    // The counter lies on z = 0 to 40 and stands out at both sides of the wall.
    [false, true].map((tray) => when(tray ? 'blad-bak' : 'blad-vlak', tray ? 'gl' : 'if(gl, false, true)', upright(tray ? 'blad-met-bak' : 'blad', [moved(rounded('(b + 120)', 'd', 25), 0, 'tw / 2'), ...(tray ? [moved(rounded(320, 'min(330, d - 80)', 15), 'b / 4', 'tw / 2')] : [])], 2, 38, 'china'))), upright('bladrand', [moved(rounded('(b + 112)', '(d - 8)', 21), 0, 'tw / 2'), moved(rounded('(b - 200)', '(d - 200)', 10), 0, 'tw / 2')], -16, 18.5, 'dark'),
    when('bak', 'gl', upright('bakrand', [moved(rounded(338, '(min(330, d - 80) + 18)', 20), 'b / 4', 'tw / 2'), moved(rounded(312, '(min(330, d - 80) - 8)', 12), 'b / 4', 'tw / 2')], 39.5, 2.5, 'steel'), sideways('bakbodem', [range(9).map((i) => (i / 4 - 1)).map((t) => [`tw / 2 + ${t} * (min(330, d - 80) / 2 - 1)`, `40 - 60 * sqrt(max(0, ${(1 - t * t).toFixed(5)}))`]).concat(range(9).map((i) => 1 - i / 4).map((t) => [`tw / 2 + ${t} * (min(330, d - 80) / 2 + 1)`, `${Math.abs(t) === 1 ? 37 : 38} - 60 * sqrt(max(0, ${(1 - t * t).toFixed(5)}))`]))], 'b / 4 - 158', 316, 'steel'), both((s, i) => sideways(`bakwang-${i + 1}`, [range(9).map((j) => (j / 4 - 1)).map((t) => [`tw / 2 + ${t} * (min(330, d - 80) / 2 + 1)`, `38 - 61 * sqrt(max(0, ${(1 - t * t).toFixed(5)}))`])], s > 0 ? 'b / 4 + 157' : 'b / 4 - 159', 2, 'steel'))),
    mitred('kozijn', ['-b / 2', 'b / 2'], [40, '40 + h'], [[0, 0], [38, 0], [40, 2], [40, 'tw - 2'], [38, 'tw'], [0, 'tw']], 'graphite'), ['-1', 'tw'].map((y, i) => facing(`dekprofiel-${i + 1}`, [[['-b / 2 - 30', 41], ['-b / 2 + 12', 41], ['-b / 2 + 12', 'h + 28'], ['b / 2 - 12', 'h + 28'], ['b / 2 - 12', 41], ['b / 2 + 30', 41], ['b / 2 + 30', 'h + 70'], ['-b / 2 - 30', 'h + 70']]], i ? 'tw - 0.5' : -6, 6.5, 'graphite')),
    [['onder', 80, 10], ['boven', 'h - 18', 18]].map(([k, z, t]) => sideways(`schuifrail-${k}`, [k === 'onder' ? [['tw / 2 - 28', z], ['tw / 2 + 28', z], ['tw / 2 + 28', `${z} + 10`], ['tw / 2 + 25', `${z} + 10`], ['tw / 2 + 25', `${z} + 3`], ['tw / 2 + 2', `${z} + 3`], ['tw / 2 + 2', `${z} + 10`], ['tw / 2 - 2', `${z} + 10`], ['tw / 2 - 2', `${z} + 3`], ['tw / 2 - 25', `${z} + 3`], ['tw / 2 - 25', `${z} + 10`], ['tw / 2 - 28', `${z} + 10`]]
      : [['tw / 2 - 28', z], ['tw / 2 - 25', z], ['tw / 2 - 25', `${z} + ${t - 3}`], ['tw / 2 - 2', `${z} + ${t - 3}`], ['tw / 2 - 2', z], ['tw / 2 + 2', z], ['tw / 2 + 2', `${z} + ${t - 3}`], ['tw / 2 + 25', `${z} + ${t - 3}`], ['tw / 2 + 25', z], ['tw / 2 + 28', z], ['tw / 2 + 28', `${z} + ${t}`], ['tw / 2 - 28', `${z} + ${t}`]]], '40 - b / 2', 'b - 80', 'silver')),
    [false, true].map((holes) => when(holes ? 'vast-spreek' : 'vast-heel', holes ? 'sp' : 'if(sp, false, true)', facing(holes ? 'vast-glas-rooster' : 'vast-glas', [corners(['38 - b / 2', 20], [84, 'h - 4']), ...(holes ? [circle(70, '-b / 4', '0.42 * h + 60')] : [])], 'tw / 2 - 18', 8, 'clear'),
      holes ? [stud('roosterring', ['-b / 4', 'tw / 2 - 18', '0.42 * h + 60'], [[-9, 62], [-9, 86], [3, 86], [6, 82], [6, 62]], 'steel'), facing('roosterplaat', [circle(63, '-b / 4', '0.42 * h + 60'), ...range(3).flatMap((r) => (r ? range(6 * r).map((i) => [r * 18 * Math.cos((i * Math.PI) / (3 * r)), r * 18 * Math.sin((i * Math.PI) / (3 * r))]) : [[0, 0]])).map(([u, v]) => circle(4.5, `-b / 4 + ${u.toFixed(2)}`, `0.42 * h + ${(60 + v).toFixed(2)}`, 8))], 'tw / 2 - 16', 3, 'steel')] : null)),
    set('schuifdeel', { dx: '-1 * open / 100 * (b / 2 - 90)' }, box('schuifglas', [-20, 'b / 2 - 42'], ['tw / 2 + 9', 'tw / 2 + 17'], [86, 'h - 5'], 'clear'), box('schuifprofiel', [-24, -6], ['tw / 2 + 5', 'tw / 2 + 21'], [85, 'h - 5'], 'silver'), both((s, i) => stud(`schuifkom-${i + 1}`, ['b / 2 - 100', s > 0 ? 'tw / 2 + 17' : 'tw / 2 + 9', '0.35 * h + 60'], [[-1, 14], [-1, 30], [2, 30], [3, 27], [3, 14]], 'steel', s > 0)), box('schuifslot', [-23, -7], ['tw / 2 + 20', 'tw / 2 + 32'], ['0.3 * h + 40', '0.3 * h + 80'], 'chrome')),
  ],
  [[1000, 1000], [1200, 1100], [1400, 1100], [1800, 1100], [2400, 1200]].map(([b, h]) => type(`Loketraam ${b} x ${h}`, `Service hatch window ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'loket', 'balie', 'doorgeefluik', 'kassaraam', 'receptieraam', 'portiersloge'], `${b}x${h}`)),
  { preview: '1400x1100', joints: [slides('schuiven', 'open', 'schuifdeel')], note: `${SHAPE} z = 0 is de onderkant van het blad en de wand loopt van y = 0 naar binnen. De maten zijn een eigen voorbeeld.` });

const louvres = component('lamellenraam-glas', ['31-kozijnen', '31.2', 'IfcWindow', 'metaal-aluminium'], ['Raam met glazen lamellen', 'Glass louvre window'], ['Aluminium raam met kantelende glazen lamellen in klemmen, bediend met een hendel; open kan bijna de hele opening luchten.', 'Aluminium window with tilting glass blades in clips, worked by a lever; when open almost the whole opening lets air through.'],
  [WIDE(900, 350, 2700), HIGH(1200, 400, 3000), OPEN(90), wide('hl', 'h_l', 'Hoogte van een lamel', 'Height of a blade', 152, 100, 160), whole('nv', 'n_v', 'Vakken naast elkaar', 'Bays side by side', 1, 1, 4), length('bv', 'b_v', 'Breedte van een vak', 'Width of a bay'), count('n', 'n', 'Aantal lamellen', 'Number of blades'), length('st', 's', 'Afstand tussen de lamellen', 'Spacing of the blades')], [
    mitred('kozijn', ['-b / 2', 'b / 2'], [0, 'h'], [[0, 0], [28, 0], [30, 2], [30, 98], [28, 100], [0, 100]], 'silver'), sideways('druiprand', [[[-28, -8], [-26, -9], [2, 1], [2, 5]]], '-b / 2', 'b', 'silver'),
    set('tussenstijlen', { countX: 'nv - 1', stepX: 'bv', dx: 'bv + 30 - b / 2' }, box('tussenstijl', [-15, 15], [0.5, 99.5], [29, 'h - 29'], 'silver')),
    set('vakken', { countX: 'nv', stepX: 'bv', dx: '30 + bv / 2 - b / 2' }, both((s, i) => [box(`draagprofiel-${i + 1}`, s > 0 ? ['bv / 2 - 25', 'bv / 2 - 14'] : ['14 - bv / 2', '25 - bv / 2'], [36, 72], [29.5, 'h - 29.5'], 'silver'), box(`tochtborstel-${i + 1}`, s > 0 ? ['bv / 2 - 16', 'bv / 2 - 14.5'] : ['14.5 - bv / 2', '16 - bv / 2'], [30, 36.5], [31, 'h - 31'], 'rubber')]),
      set('lamellen', { countZ: 'n', stepZ: 'st', dz: '32 + st / 2' }, rolled('lamel', [54, 0], '-1 * open - 3', box('lamelglas', ['28 - bv / 2', 'bv / 2 - 28'], [-3, 3], ['-hl / 2', 'hl / 2'], 'clear'), both((s, i) => [box(`lamelklem-${i + 1}`, s > 0 ? ['bv / 2 - 42', 'bv / 2 - 25.5'] : ['25.5 - bv / 2', '42 - bv / 2'], [-7, 7], ['-hl / 2 + 6', 'hl / 2 - 6'], 'dark'), sideways(`lamelas-${i + 1}`, [circle(8, 0, 0, 12)], s > 0 ? 'bv / 2 - 28' : '14.5 - bv / 2', 13.5, 'steel')])))),
    // The lever by the side turns all blades of the window together.
    rolled('hendel', ['98', 'h / 2'], '-1 * open + 90', box('hendelgreep', ['b / 2 - 25', 'b / 2 - 5'], [4, 12], [-8, 110], 'dark'), sideways('hendelnaaf', [circle(13, 6, 0, 16)], 'b / 2 - 27', 24, 'dark')), box('hendelplaat', ['b / 2 - 28', 'b / 2 - 2'], [99.5, 103], ['h / 2 - 45', 'h / 2 + 45'], 'dark'),
  ],
  [[600, 900, 1, 102], [900, 1200, 1, 152], [900, 600, 1, 152], [1800, 1200, 2, 152], [900, 2100, 1, 152], [2700, 1500, 3, 152]].map(([b, h, nv, hl]) => type(`Lamellenraam ${b} x ${h}, lamel ${hl}`, `Louvre window ${b} x ${h}, blade ${hl}`, { b, h, nv, hl }, [`${b}x${h}`, 'jaloezieraam', 'glaslamellen', 'lamellenvenster', 'jalousie', 'ventilatieraam'], `${b}x${h}-${hl}`)),
  { preview: '900x1200-152', formulas: [made('bv', '(b - 60) / nv'), made('n', 'max(1, round((h - 64) / (hl - 14)))'), made('st', '(h - 64) / n')], joints: [{ id: 'kantelen', kind: 'rotate', parameter: 'open' }], sources: [page('Productpagina lamellenraam', 'https://www.awsaustralia.com.au/vantage/louvremaster-adjustable-louvre-window', 'Lamellen van 102 en 152 mm, met glas tot 6 mm')],
    note: `${SHAPE} Het aantal lamellen volgt uit de hoogte. Houd een vak tot ongeveer 900 mm breed. De overige maten zijn een eigen voorbeeld.` });

const RIM = 'd / 2 + 62';
const roundLight = component('platdakraam-rond', ['27-daken', '37.2', 'IfcWindow', 'kunststof-pvc-hard'], ['Rond platdakraam', 'Round flat roof window'], ['Rond daglichtraam met vlak glas op een geïsoleerde ronde opstand voor een plat dak, vast of elektrisch te openen.', 'Round roof light with flat glass on an insulated round upstand for a flat roof, fixed or opened electrically.'],
  [size('d', 'd', 'Middellijn dagmaat', 'Clear diameter'), wide('ho', 'h_o', 'Hoogte opstand', 'Height of the upstand', 300, 150, 600), wide('td', 't_d', 'Dikte dak onder de opstand', 'Thickness of the roof below the upstand', 250, 50, 600), OPEN(60), yes('mo', 'mo', 'Kettingmotor', 'Chain actuator')], [
    post('opstand', [[0, 'd / 2 + 1'], [0, 'd / 2 + 150'], [8, 'd / 2 + 150'], [8, 'd / 2 + 52'], ['ho', 'd / 2 + 40'], ['ho', 'd / 2 + 1']], 'plastic'), post('dakbedekking', [[8, 'd / 2 + 52.5'], [8, 'd / 2 + 190'], [12, 'd / 2 + 190'], [13, 'd / 2 + 62'], ['ho - 30', 'd / 2 + 46'], ['ho - 30', 'd / 2 + 41.2']], 'black'), post('dagkant', [['-td', 'd / 2 - 1'], ['-td', 'd / 2 + 40'], ['-td + 12', 'd / 2 + 40'], ['-td + 12', 'd / 2 + 12'], [-0.5, 'd / 2 + 12'], [-0.5, 'd / 2 + 1.5'], ['ho - 1', 'd / 2 + 1.5'], ['ho - 1', 'd / 2 - 1']], 'white'),
    post('kozijnring', [['ho', 'd / 2 + 1'], ['ho', 'd / 2 + 50'], ['ho + 45', 'd / 2 + 50'], ['ho + 45', 'd / 2 + 28'], ['ho + 60', 'd / 2 + 28'], ['ho + 60', 'd / 2 + 1']], 'plastic'), post('dichting', [['ho + 44', 'd / 2 + 34'], ['ho + 44', 'd / 2 + 46'], ['ho + 52.5', 'd / 2 + 43'], ['ho + 52.5', 'd / 2 + 37']], 'rubber'),
    tipped('raam', [`${RIM} - 8`, 'ho + 50'], 'if(open > 0, -1 * open, 0)', post('raamring', [['ho + 52', 'd / 2 + 32'], ['ho + 52', 'd / 2 + 54'], ['ho + 18', 'd / 2 + 54'], ['ho + 18', RIM], ['ho + 108', RIM], ['ho + 112', 'd / 2 + 58'], ['ho + 112', 'd / 2 + 8'], ['ho + 109', 'd / 2 + 8'], ['ho + 72', 'd / 2 + 14'], ['ho + 64', 'd / 2 + 14'], ['ho + 64', 'd / 2 + 32']], 'graphite'),
      post('ruit-boven', [['ho + 109', 0], ['ho + 109', 'd / 2 + 52'], ['ho + 117', 'd / 2 + 52'], ['ho + 117', 0]], 'clear'), post('ruit-onder', [['ho + 73', 0], ['ho + 73', 'd / 2 + 10'], ['ho + 81', 'd / 2 + 10'], ['ho + 81', 0]], 'clear'), post('afstandhouder', [['ho + 81', 'd / 2 - 8'], ['ho + 81', 'd / 2 + 6'], ['ho + 109', 'd / 2 + 6'], ['ho + 109', 'd / 2 - 8']], 'silver'), post('glasrand', [['ho + 116.8', 'd / 2 + 2'], ['ho + 116.8', 'd / 2 + 52'], ['ho + 117.6', 'd / 2 + 52'], ['ho + 117.6', 'd / 2 + 2']], 'black')),
    both((s, i) => sideways(`scharnier-${i + 1}`, [circle(9, `${RIM} + 6`, 'ho + 50', 14)], `${s} * 0.2 * d - 40`, 80, 'steel')), both((s, i) => box(`scharnierplaat-${i + 1}`, [`${s} * 0.2 * d - 38`, `${s} * 0.2 * d + 38`], ['d / 2 + 42', `${RIM} + 8`], ['ho + 8', 'ho + 14'], 'steel')),
    when('motor', 'mo', box('motorkast', [-180, 180], ['-d / 2 + 22', '-d / 2 + 60'], ['ho + 18', 'ho + 52'], 'pale'), box('motorsteun', [-60, 60], ['-d / 2 - 8', '-d / 2 + 24'], ['ho + 24', 'ho + 46'], 'pale'), when('ketting-aan', 'open > 1', rods('ketting', [[[0, '-d / 2 + 41', 'ho + 48'], [0, `${RIM} - 8 - (d + 13) * cos(open)`, 'ho + 72 + (d + 13) * sin(open)']]], 12, 'steel'))),
  ],
  [600, 800, 900, 1000, 1200, 1500].map((d) => type(`Rond platdakraam Ø${d}`, `Round flat roof window Ø${d}`, { d }, [`Ø${d}`, 'ronde lichtkoepel', 'daglichtkoepel', 'rond dakraam', 'lichtstraat'], `d${d}`)),
  { preview: 'd1000', joints: [turns('openen', 'open', 'raam-kantel', 'Y')], note: `${SHAPE} z = 0 is de bovenkant van het dak. De opbouw van opstand en ring is een eigen voorbeeld.` });

// --- Indoors ---------------------------------------------------------------------------------------------
const STONES = ['natuursteen-hardsteen', 'natuursteen-marmer', 'kunststeen-composiet'];
const threshold = (() => {
  const made = component('stofdorpel', ['31-kozijnen', '32.3', 'IfcMember', 'natuursteen-hardsteen'], ['Stofdorpel', 'Stone threshold strip'], ['Lage stenen dorpel onder een binnendeur, tussen twee vloeren, met afgeschuinde kanten en uitsparingen voor de kozijnstijlen.', 'Low stone sill under an interior door, between two floors, with bevelled edges and notches for the posts of the frame.'],
    [{ name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: STONES, ifc: 'Material', names: T('Materiaal', 'Material') }, wide('b', 'b', 'Lengte', 'Length', 930, 500, 2500), wide('d', 'd', 'Breedte', 'Width', 90, 40, 250), wide('t', 't', 'Dikte', 'Thickness', 20, 10, 40), wide('v', 'v', 'Afschuining', 'Bevel', 5, 1, 9), wide('up', 'u', 'Boven de vloer', 'Above the floor', 10, 0, 25), yes('ink', 'ink', 'Uitsparing voor de stijlen', 'Notches for the posts'), yes('vl', 'vl', 'Vloeren en lijm getekend', 'Floors and adhesive drawn')], [
      sideways('dorpel', [[['-d / 2', '-t'], ['d / 2', '-t'], ['d / 2', '-v'], ['d / 2 - v', 0], ['v - d / 2', 0], ['-d / 2', '-v']]], '-b / 2 + if(ink, 40, 0)', 'b - if(ink, 80, 0)', 'steen'),
      when('oren', 'ink', both((s, i) => sideways(`dorpeloor-${i + 1}`, [[['-d / 4', '-t'], ['d / 4', '-t'], ['d / 4', 0], ['-d / 4', 0]]], s > 0 ? 'b / 2 - 40' : '-b / 2', 40, 'steen'))),
      when('vloeren', 'vl', box('lijmbed', ['8 - b / 2', 'b / 2 - 8'], ['4 - d / 4', 'd / 4 - 4'], ['-t - 4', '-t'], 'pale'), both((s, i) => [box(`voeg-${i + 1}`, ['41 - b / 2', 'b / 2 - 41'], s > 0 ? ['d / 2', 'd / 2 + 5'] : ['-d / 2 - 5', '-d / 2'], ['-t', 'max(-t + 2, -up - 1)'], 'dark')]), box('vloer-voor', ['-b / 2', 'b / 2'], ['-d / 2 - 155', '-d / 2 - 5'], ['-t - 4', 'max(-t + 3, -up)'], 'oak'), box('vloer-achter', ['-b / 2', 'b / 2'], ['d / 2 + 5', 'd / 2 + 155'], ['-t - 4', 'max(-t + 3, -up)'], 'china')),
    ],
    [['hardsteen', 'bluestone', 0, 830, 90], ['hardsteen', 'bluestone', 0, 930, 90], ['hardsteen', 'bluestone', 0, 1030, 120], ['marmer', 'marble', 1, 830, 90], ['marmer', 'marble', 1, 930, 90], ['composiet', 'composite', 2, 830, 70], ['composiet', 'composite', 2, 930, 70]].map(([nl, en, m, b, d]) => ({ ...type(`Stofdorpel ${nl} ${b} x ${d}`, `Stone threshold ${en} ${b} x ${d}`, { material: STONES[m], b, d }, [`${b}x${d}`, 'dorpel', 'binnendeurdorpel', 'deurdorpel', 'vensterbanksteen', nl], `${nl}-${b}x${d}`), colours: ((c) => ({ dorpel: c, dorpeloor: c }))([[0.33, 0.35, 0.37, 0.4], [0.9, 0.89, 0.87, 0.7], [0.72, 0.71, 0.69, 0.6]][m]) })),
    { preview: 'hardsteen-930x90', lod: 300, note: 'De bovenkant van de dorpel is z = 0. De maten zijn gangbare maten; lengte en breedte zijn vrij in te stellen. Zet de vloeren uit om alleen de dorpel te plaatsen.' });
  return { ...made, nodes: made.nodes.map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' && i.text === 'steen' ? { name: 'material', expression: 'material' } : i)) })) };
})();

const glassWall = component('systeemwand-glas', ['21-wanden', '22.2', 'IfcWall', 'glas-helder', 'walls'], ['Glazen systeemwand', 'Glazed office partition'], ['Scheidingswand van hoge glasplaten in slanke aluminium profielen, enkel of dubbel beglaasd, met een deur.', 'Partition of tall glass panes in slim aluminium profiles, with single or double glazing and a door.'],
  [WIDE(4000, 1200, 12000), HIGH(2700, 2200, 3500), wide('mb', 'm_b', 'Breedte van een glasplaat, ongeveer', 'Width of a pane, about', 1000, 600, 1500), no('dg', 'dg', 'Dubbel glas', 'Double glazing'), yes('deur', 'deur', 'Deur', 'Door'), no('gd', 'gd', 'Glazen deur (anders hout)', 'Glazed door (otherwise timber)'), OPEN(90), RIGHT, yes('mk', 'mk', 'Matte band op ooghoogte', 'Frosted band at eye level'), length('x0', 'x_0', 'Begin van het glas', 'Start of the glass'), length('bg', 'b_g', 'Werkelijke breedte van een glasplaat', 'Actual width of a pane'), count('n', 'n', 'Aantal glasplaten', 'Number of panes'), length('t', 't', 'Dikte van de wand', 'Thickness of the wall')], [
    both((s, i) => sideways(`plafondprofiel-${i + 1}`, [s > 0 ? [['-t / 2', 'h - 35'], ['8 - t / 2', 'h - 35'], ['8 - t / 2', 'h - 3'], ['t / 2 - 8', 'h - 3'], ['t / 2 - 8', 'h - 35'], ['t / 2', 'h - 35'], ['t / 2', 'h'], ['-t / 2', 'h']] : [['-t / 2', 0], ['t / 2', 0], ['t / 2', 35], ['t / 2 - 8', 35], ['t / 2 - 8', 3], ['8 - t / 2', 3], ['8 - t / 2', 35], ['-t / 2', 35]]], s > 0 ? '-b / 2' : 'x0', s > 0 ? 'b' : 'b / 2 - x0', 'blackalu')), box('wandprofiel-rechts', ['b / 2 - 25', 'b / 2'], ['0.5 - t / 2', 't / 2 - 0.5'], [34, 'h - 34'], 'blackalu'), when('zonder-deur', 'if(deur, false, true)', box('wandprofiel-links', ['-b / 2', '25 - b / 2'], ['0.5 - t / 2', 't / 2 - 0.5'], [34, 'h - 34'], 'blackalu')),
    [['enkel', 'if(dg, false, true)', [[-5, 5]]], ['dubbel', 'dg', [['8 - t / 2', '16 - t / 2'], ['t / 2 - 16', 't / 2 - 8']]]].map(([k, test, ys]) => when(`glas-${k}`, test, ys.map((y, i) => [set(`platen-${k}-${i + 1}`, { countX: 'n', stepX: 'bg', dx: 'x0 + 1.5' }, box(`glasplaat-${k}-${i + 1}`, [0, 'bg - 3'], y, [12, 'h - 10'], 'clear'), i ? null : when(`band-${k}`, 'mk', box(`matte-band-${k}`, [4, 'bg - 7'], [plus(y[0], -0.6), plus(y[0], 0)], [900, 1400], 'frosted'))), set(`naden-${k}-${i + 1}`, { countX: 'n - 1', stepX: 'bg', dx: 'x0 + bg' }, box(`glasnaad-${k}-${i + 1}`, [-1.5, 1.5], [plus(y[0], 1), plus(y[1], -1)], [35, 'h - 35'], 'acrylic'))]),
      k === 'enkel' ? both((s, i) => [box(`klemrubber-onder-${i + 1}`, ['x0 + 2', 'b / 2 - 25'], s > 0 ? [5, 't / 2 - 8'] : ['8 - t / 2', -5], [22, 34], 'rubber'), box(`klemrubber-boven-${i + 1}`, ['x0 + 2', 'b / 2 - 25'], s > 0 ? [5, 't / 2 - 8'] : ['8 - t / 2', -5], ['h - 34', 'h - 22'], 'rubber')]) : null)),
    // The door stands in a slim frame at the left end, as high as the wall.
    when('deur-aan', 'deur', facing('deurkozijn', [[['-b / 2', 0], ['35 - b / 2', 0], ['35 - b / 2', 'h - 70'], ['x0 - 35', 'h - 70'], ['x0 - 35', 0], ['x0', 0], ['x0', 'h - 34'], ['-b / 2', 'h - 34']]], '-t / 2', 't', 'blackalu'), facing('deuraanslag', [[['30 - b / 2', 0], ['47 - b / 2', 0], ['47 - b / 2', 'h - 82'], ['x0 - 47', 'h - 82'], ['x0 - 47', 0], ['x0 - 30', 0], ['x0 - 30', 'h - 65'], ['30 - b / 2', 'h - 65']]], '1 - t / 2', 't - 47', 'blackalu'),
      hinged('deurblad', ['x0 / 2 - b / 4', 't / 2 + 5', 0], 924, HAND, 'open', 1,
        when('deur-hout', 'if(gd, false, true)', box('deurplaat', [-462, 462], ['t / 2 - 42', 't / 2 - 2'], [7, 'h - 73'], 'oak'), both((s, i) => box(`deurkantlijst-${i + 1}`, s > 0 ? [461.5, 462.4] : [-462.4, -461.5], ['t / 2 - 41.5', 't / 2 - 2.5'], [8, 'h - 74'], 'walnut'))),
        when('deur-glas', 'gd', mitred('deurlijst', [-462, 462], [7, 'h - 73'], [[0, 0], [40, 0], [40, 40], [0, 40]], 'blackalu', 't / 2 - 42'), box('deurglas', [-424, 424], ['t / 2 - 27', 't / 2 - 17'], [45, 'h - 111'], 'clear')),
        levers('deurkruk', [`-1 * ${HAND} * 441`, 1050], ['t / 2 - 42', 't / 2 - 2'], HAND, { long: 118 }), knuckles('deurscharnier', [`${HAND} * 462`, 't / 2 + 5'], [220, 'h / 2 - 40', 'h - 370'], 90, 'chrome', 7))),
  ],
  [[3000, 2700, {}], [4000, 2700, {}], [5000, 2700, { dg: true }], [6000, 3000, { dg: true }], [4000, 2700, { gd: true }], [3000, 2700, { deur: false }], [5000, 2700, { deur: false, dg: true }]].map(([b, h, v]) => type(`Glazen systeemwand ${b} x ${h}, ${v.dg ? 'dubbel' : 'enkel'} glas${v.deur === false ? '' : v.gd ? ', glazen deur' : ', houten deur'}`, `Glazed partition ${b} x ${h}, ${v.dg ? 'double' : 'single'} glazing${v.deur === false ? '' : v.gd ? ', glazed door' : ', timber door'}`, { b, h, dg: false, gd: false, deur: true, ...v }, [`${b}x${h}`, 'glaswand', 'kantoorwand', 'glazen scheidingswand', 'spreekkamer', 'puiwand'], `${v.dg ? 'dubbel' : 'enkel'}-${b}x${h}${v.deur === false ? '-dicht' : v.gd ? '-glasdeur' : ''}`)),
  { preview: 'enkel-4000x2700', formulas: [made('t', 'if(dg, 100, 50)'), made('x0', '-b / 2 + if(deur, 1000, 25)'), made('n', 'max(1, round((b / 2 - 25 - x0) / mb))'), made('bg', '(b / 2 - 25 - x0) / n')], joints: [turns('openen', 'open', 'deurblad', 'Z', 'deur')], note: `${SHAPE} Het hart van de wand is y = 0. De deur is 924 mm breed en staat links. De maten zijn een eigen voorbeeld.` });

// --- On the facade -----------------------------------------------------------------------------------------
const tray = component('gevelcassette-composiet', ['systemen', '41.1', 'IfcCovering', 'metaal-aluminium', 'systems'], ['Aluminium composiet gevelcassette', 'Aluminium composite facade cassette'], ['Gevelpanelen van aluminium composiet met omgezette randen, die met haken aan verticale rails op consoles hangen, met een open voeg.', 'Facade panels of aluminium composite with folded edges that hang with hooks on vertical rails on brackets, with an open joint.'],
  [wide('b', 'b', 'Breedte cassette', 'Width of a cassette', 1000, 400, 1500), wide('h', 'h', 'Hoogte cassette', 'Height of a cassette', 800, 300, 3800), whole('nx', 'n_x', 'Cassettes naast elkaar', 'Cassettes side by side', 2, 1, 12), whole('nz', 'n_z', 'Cassettes boven elkaar', 'Cassettes on top of each other', 3, 1, 12), wide('vg', 'v', 'Voeg', 'Joint', 15, 8, 30), wide('ds', 'd_s', 'Diepte omgezette rand', 'Depth of the folded edge', 45, 25, 60), wide('sp', 's_p', 'Afstand rail tot wand', 'Rail to wall', 120, 80, 300), yes('ra', 'ra', 'Rails en consoles', 'Rails and brackets'), yes('iso', 'iso', 'Isolatie', 'Insulation'), length('bt', 'b_t', 'Totale breedte', 'Total width'), length('ht', 'h_t', 'Totale hoogte', 'Total height')], [
    set('cassettes', { countX: 'nx', stepX: 'b + vg', countZ: 'nz', stepZ: 'h + vg', dx: '-bt / 2' }, mitred('voorplaatkant', [0, 'b'], [0, 'h'], [[0, 2], [2, 0], [6, 0], [6, 4], [4, 4], [4, 'ds'], [0, 'ds']], 'cladding'), box('voorplaat', [5.5, 'b - 5.5'], [0, 4], [5.5, 'h - 5.5'], 'cladding'), mitred('kern', [0, 'b'], [0, 'h'], [[0.6, 'ds - 0.5'], [3.4, 'ds - 0.5'], [3.4, 'ds + 0.4'], [0.6, 'ds + 0.4']], 'core'),
      set('verstijvers', { countX: 'max(0, round(b / 600) - 1)', stepX: 'b / max(1, round(b / 600))', dx: 'b / max(1, round(b / 600))' }, box('verstijver', [-15, 15], [3.9, 24], [40, 'h - 40'], 'silver')),
      // Reinforcing plates with a slot in the folded sides sit over the pins of the rail.
      set('haken', { countZ: 'max(2, round(h / 500) + 1)', stepZ: '(h - 160) / (max(2, round(h / 500) + 1) - 1)', dz: 80 }, both((s, i) => box(`haakplaat-${i + 1}`, s > 0 ? ['b - 7', 'b - 4'] : [4, 7], ['ds - 30', 'ds + 12'], [-40, 40], 'zinc')))),
    when('rails', 'ra', set('railrij', { countX: 'nx + 1', stepX: 'b + vg', dx: '-bt / 2 - vg / 2' }, upright('rail', [[[-30, 'ds + 14'], [-9.5, 'ds + 14'], [-9.5, 'ds - 20'], [-7.5, 'ds - 20'], [-7.5, 'ds + 16'], [7.5, 'ds + 16'], [7.5, 'ds - 20'], [9.5, 'ds - 20'], [9.5, 'ds + 14'], [30, 'ds + 14'], [30, 'ds + 18'], [2, 'ds + 18'], [2, 'ds + 60'], [-2, 'ds + 60'], [-2, 'ds + 18'], [-30, 'ds + 18']]], -20, 'ht + 40', 'blackalu'),
        set('penrij', { countZ: 'nz', stepZ: 'h + vg' }, set('pennen', { countZ: 'max(2, round(h / 500) + 1)', stepZ: '(h - 160) / (max(2, round(h / 500) + 1) - 1)', dz: 90 }, bar('ophangpen', [[-22, 0], [22, 0]], 8, 'steel', { dy: 'ds - 8' }))),
        set('consoles', { countZ: 'max(2, round(ht / 1000) + 1)', stepZ: '(ht - 200) / (max(2, round(ht / 1000) + 1) - 1)', dz: 100 }, upright('console', [[[2, 'ds + 24'], [6, 'ds + 24'], [6, 'ds + sp - 6'], [60, 'ds + sp - 6'], [60, 'ds + sp - 1'], [2, 'ds + sp - 1']]], -50, 100, 'silver'), box('thermostop', [2, 62], ['ds + sp - 1', 'ds + sp + 4'], [-52, 52], 'black'), both((s, i) => sideways(`consolebout-${i + 1}`, [circle(5, 'ds + 42', s * 28, 8)], -7, 17, 'steel')), node('ankerbout', 'turn', { section: [[-14, 0], [0, 0], [0, 9], [-14, 9]], sides: 6, dx: 36, dy: 'ds + sp - 6' }, { material: 'steel', axis: 'y' })))),
    when('isolatie-aan', 'iso', set('isolatieplaten', { countX: 'nx', stepX: 'b + vg', dx: '-bt / 2' }, box('isolatie', ['-vg / 2 + 6.5', 'b + vg / 2 - 2.5'], ['ds + max(62, sp - 100)', 'ds + sp + 4'], [-10, 'ht + 10'], 'wool'))),
  ],
  [[1000, 800, 2, 3], [1200, 600, 2, 4], [600, 600, 3, 3], [1350, 3000, 2, 1], [900, 2700, 3, 1], [1500, 500, 2, 4]].map(([b, h, nx, nz]) => type(`Composiet gevelcassette ${b} x ${h}`, `Composite facade cassette ${b} x ${h}`, { b, h, nx, nz }, [`${b}x${h}`, 'gevelpaneel', 'ACM', 'aluminium composiet', 'geventileerde gevel', 'gevelbekleding', 'cassettegevel'], `${b}x${h}`)),
  { formulas: [made('bt', 'nx * (b + vg) - vg'), made('ht', 'nz * (h + vg) - vg')],
    note: `${SHAPE} De voorkant van de panelen is y = 0. De rails en consoles zijn een eigen voorbeeld; de bevestiging volgt uit een berekening van de leverancier.` });

const shelf = component('lichtplank', ['31-kozijnen', '41', 'IfcShadingDevice', 'metaal-aluminium'], ['Lichtplank', 'Light shelf'], ['Aluminium plank voor een raam die de zon weert en daglicht via zijn spiegelende bovenkant naar het plafond kaatst, op consoles en verstelbaar.', 'Aluminium shelf in front of a window that keeps the sun out and reflects daylight from its bright top to the ceiling, on brackets and adjustable.'],
  [WIDE(2400, 600, 6000), wide('d', 'd', 'Diepte', 'Depth', 600, 250, 1200), slope('open', 'β', 'Kanteling', 'Tilt', 0, 0, 30), whole('n', 'n', 'Aantal consoles', 'Number of brackets', 3, 2, 8), wide('bi', 'b_i', 'Diepte binnen het raam (0 = geen)', 'Depth inside the window (0 = none)', 0, 0, 800)], [
    tipped('plank', [-70, 0], '-1 * open', sideways('plankprofiel', [[[-78, 18], ['-d + 20', 18], ['8 - d', 12], ['-d', 0], ['8 - d', -12], ['-d + 20', -18], [-78, -18]]], '-b / 2 + 4', 'b - 8', 'whitealu'), box('spiegelvlak', ['12 - b / 2', 'b / 2 - 12'], ['30 - d', -86], [17.5, 20], 'mirror'), both((s, i) => sideways(`eindkap-${i + 1}`, [[[-74, 21], ['-d + 18', 21], ['5 - d', 14], ['-d - 3', 0], ['5 - d', -14], ['-d + 18', -21], [-74, -21]]], s > 0 ? 'b / 2 - 4' : '-b / 2', 4, 'graphite')),
      sideways('draaibuis', [circle(22, -70, 0, 20)], '4 - b / 2', 'b - 8', 'whitealu')),
    set('consolerij', { countX: 'n', stepX: '(b - 300) / (n - 1)', dx: '150 - b / 2' }, box('voetplaat', [-40, 40], [-10, -0.5], [-110, 90], 'graphite'), both((s, i) => sideways(`consolewang-${i + 1}`, [[[-9.5, -100], [-9.5, 60], [-52, 32], [-84, 28], [-98, 0], [-84, -28], [-52, -34]]], s * 31 - 4, 8, 'graphite')), sideways('klembout', [circle(9, -70, 0, 12)], -42, 84, 'steel'), both((s, i) => both((t, k) => stud(`ankerbout-${2 * i + k + 1}`, [s * 20, -10, t > 0 ? 76 : -96], [[-1, 0], [-1, 9], [8, 9], [8, 0]], 'steel')))),
    when('binnenplank-aan', 'bi > 50', sideways('binnenplank', [[[0.5, -15], ['max(bi, 60) - 12', -15], ['max(bi, 60)', -8], ['max(bi, 60)', 8], ['max(bi, 60) - 12', 15], [0.5, 15]]], '-b / 2', 'b', 'whitealu'), box('binnenspiegel', ['10 - b / 2', 'b / 2 - 10'], [8, 'max(bi, 60) - 20'], [14.5, 17], 'mirror')),
  ],
  [[1200, 450, 2, 0], [1800, 600, 3, 0], [2400, 600, 3, 0], [2400, 600, 3, 400], [3000, 750, 4, 0], [3600, 900, 4, 500]].map(([b, d, n, bi]) => type(`Lichtplank ${b} x ${d}${bi ? `, binnen ${bi}` : ''}`, `Light shelf ${b} x ${d}${bi ? `, inside ${bi}` : ''}`, { b, d, n, bi }, [`${b}x${d}`, 'light shelf', 'daglichtplank', 'lichtreflector', 'zonwering', 'daglichttoetreding'], `${b}x${d}${bi ? `-${bi}` : ''}`)),
  { preview: '2400x600', joints: [turns('kantelen', 'open', 'plank-kantel', 'Y')], note: `${SHAPE} De gevel is y = 0 en de plank steekt naar -y uit; z = 0 is het hart van de plank. Bij kantelen komt de voorrand omhoog, zodat het licht dieper naar binnen valt. De maten zijn een eigen voorbeeld.` });

/** The English of the notes, sentence by sentence, and of the sources. */
export const ENGLISH = {
  'Een algemene vorm; de vorm van een echt product wijkt af.': 'A general shape; the shape of a real product differs.',
  'De maten zijn een eigen voorbeeld.': 'The sizes are an example of our own.',
  'Alle maten zijn een eigen voorbeeld.': 'All sizes are an example of our own.',
  'De overige maten zijn een eigen voorbeeld.': 'The other sizes are an example of our own.',
  'Buiten is -y.': 'The outside is -y.',
  'De doorgang volgt uit de breedte: elk deel schuift achter zijn zijscherm.': 'The passage follows from the width: each leaf slides behind its side screen.',
  'Zet de afdekkap uit om de aandrijving te zien.': 'Switch the cover off to see the drive.',
  'Een enkel deel schuift naar links.': 'A single leaf slides to the left.',
  'De opbouw van de aandrijving en de profielmaten zijn een eigen voorbeeld.': 'The make-up of the drive and the sizes of the profiles are an example of our own.',
  'De wand is y = 0 en de deur hangt aan de kant van -y.': 'The wall is y = 0 and the door hangs on the side of -y.',
  'Breedte en hoogte zijn die van de doorgang.': 'Width and height are those of the passage.',
  'De brandwerendheid volgt uit de beproeving van een echt product, niet uit deze tekening.': 'The fire resistance follows from the test of a real product, not from this drawing.',
  'De helling van de rail, de dikte en de overige maten zijn een eigen voorbeeld.': 'The slope of the rail, the thickness and the other sizes are an example of our own.',
  'z = 0 is de bovenkant van het dak en de buis gaat omlaag; het dak loopt op naar +x.': 'z = 0 is the top of the roof and the tube goes down; the roof rises towards +x.',
  'De lengte, de schuinte en de maat 450 mm zijn een eigen voorbeeld.': 'The length, the offset and the size of 450 mm are an example of our own.',
  'De voet van het kozijn is z = 0 en het dak loopt op naar +y.': 'The foot of the frame is z = 0 and the roof rises towards +y.',
  'Het onderraam staat als hek rechtop als zijn openingshoek 90 graden min de dakhelling is.': 'The lower sash stands upright as a parapet when its opening angle is 90 degrees minus the roof pitch.',
  'De voet van het gevelelement is z = 0 en het dak loopt op naar +y.': 'The foot of the vertical element is z = 0 and the roof rises towards +y.',
  'De maten zijn een eigen voorbeeld in de gangbare breedten van dakramen.': 'The sizes are an example of our own in the common widths of roof windows.',
  'Breedte en hoogte zijn stramienmaten.': 'Width and height are grid sizes.',
  'De deur draait naar buiten.': 'The door opens outwards.',
  'Zet de stijlen en regels uit als de deur in een getekende vliesgevel komt.': 'Switch the mullions and transoms off when the door goes into a curtain wall that is already drawn.',
  'Zet de stijlen en regels uit als het raam in een getekende vliesgevel komt.': 'Switch the mullions and transoms off when the window goes into a curtain wall that is already drawn.',
  'Breedte en hoogte zijn de buitenmaten van het kozijn.': 'Width and height are the outer sizes of the frame.',
  'Een negatieve hoek is open naar de andere kant.': 'A negative angle is open to the other side.',
  'De maten zijn een eigen voorbeeld in gangbare deurmaten.': 'The sizes are an example of our own in common door sizes.',
  'De buitenkant van de wand is y = 0 en de deur zit aan de kant van -y.': 'The outer face of the wall is y = 0 and the door is on the side of -y.',
  'Breedte en hoogte zijn de vrije doorgang.': 'Width and height are the clear passage.',
  'De deuren draaien naar binnen.': 'The doors open inwards.',
  'De maten zijn een eigen voorbeeld in gangbare houtmaten.': 'The sizes are an example of our own in common timber sizes.',
  'De scharnieren zitten aan de hoogste kant.': 'The hinges are on the highest side.',
  'De rechte zijden zitten links en onder; spiegel het raam voor de andere kant.': 'The straight sides are at the left and at the bottom; mirror the window for the other side.',
  'De maten van de ruitjes worden bijgesteld tot er hele ruitjes in passen.': 'The sizes of the panes are adjusted until whole panes fit.',
  'Breedte en hoogte zijn de vrije opening; de binnenkant van de wand is y = 0 en de deur hangt binnen.': 'Width and height are the clear opening; the inner face of the wall is y = 0 and the door hangs inside.',
  'De loopdeur draait naar buiten, dus de dagkant moet daar ruimte voor geven.': 'The wicket door opens outwards, so the reveal must leave room for it.',
  'De straal van de rail en de onderdelen zijn een eigen voorbeeld.': 'The radius of the track and the parts are an example of our own.',
  'De straal van de rail en de profielmaten zijn een eigen voorbeeld.': 'The radius of the track and the sizes of the profiles are an example of our own.',
  'Breedte en hoogte zijn de vrije opening.': 'Width and height are the clear opening.',
  'De delen vouwen naar binnen, dat is de kant van +y.': 'The leaves fold inwards, which is the side of +y.',
  'Kies per kant een even aantal delen, dan loopt het laatste deel aan de rail.': 'Choose an even number of leaves at each side; the last leaf then runs along the track.',
  'De maten van de delen zijn een eigen voorbeeld.': 'The sizes of the leaves are an example of our own.',
  'z = 0 is de onderkant van het blad en de wand loopt van y = 0 naar binnen.': 'z = 0 is the underside of the counter and the wall runs inwards from y = 0.',
  'Het aantal lamellen volgt uit de hoogte.': 'The number of blades follows from the height.',
  'Houd een vak tot ongeveer 900 mm breed.': 'Keep a bay up to about 900 mm wide.',
  'z = 0 is de bovenkant van het dak.': 'z = 0 is the top of the roof.',
  'De opbouw van opstand en ring is een eigen voorbeeld.': 'The make-up of the upstand and the ring is an example of our own.',
  'De bovenkant van de dorpel is z = 0.': 'The top of the sill is z = 0.',
  'De maten zijn gangbare maten; lengte en breedte zijn vrij in te stellen.': 'The sizes are common sizes; length and width can be set freely.',
  'Zet de vloeren uit om alleen de dorpel te plaatsen.': 'Switch the floors off to place the sill alone.',
  'Het hart van de wand is y = 0.': 'The middle of the wall is y = 0.',
  'De deur is 924 mm breed en staat links.': 'The door is 924 mm wide and stands at the left.',
  'De voorkant van de panelen is y = 0.': 'The front of the panels is y = 0.',
  'De rails en consoles zijn een eigen voorbeeld; de bevestiging volgt uit een berekening van de leverancier.': 'The rails and brackets are an example of our own; the fixing follows from a calculation by the supplier.',
  'De gevel is y = 0 en de plank steekt naar -y uit; z = 0 is het hart van de plank.': 'The facade is y = 0 and the shelf stands out towards -y; z = 0 is the middle of the shelf.',
  'Bij kantelen komt de voorrand omhoog, zodat het licht dieper naar binnen valt.': 'When tilted the front edge goes up, so that the light falls deeper into the room.',
  'Productblad automatische schuifdeuren': 'Product sheet automatic sliding doors',
  'De breedte van de doorgang en de maten van de kast': 'The width of the passage and the sizes of the header',
  'Productbrochure automatische schuifdeur': 'Product brochure automatic sliding door',
  'De doorgang van 800 tot 3000 mm': 'The passage of 800 to 3000 mm',
  'Productblad brandwerende schuifdeur': 'Product sheet fire-resistant sliding door',
  'Het sluiten met een contragewicht': 'Closing by means of a counterweight',
  'Productblad daglichtbuis': 'Product sheet tubular daylight device',
  'De middellijnen 250 en 350 mm': 'The diameters of 250 and 350 mm',
  'Daglichtbuizen, artikel': 'Tubular daylight devices, article',
  'De middellijn 530 mm': 'The diameter of 530 mm',
  'Productblad balkonvenster': 'Product sheet balcony window',
  'De opbouw in twee delen, de hoogte van 2520 mm en de breedten van 780, 942 en 1140 mm': 'The make-up in two parts, the height of 2520 mm and the widths of 780, 942 and 1140 mm',
  'Productblad balkondakraam': 'Product sheet roof balcony window',
  'De werking van de twee delen': 'How the two parts work',
  'Productblad industriële sectionaaldeur': 'Product sheet industrial sectional door',
  'De dikte van 40 mm, de paneelhoogte van 500 mm en de loopdeur': 'The thickness of 40 mm, the panel height of 500 mm and the wicket door',
  'Productblad sectionaaldeur met volle beglazing': 'Product sheet full-vision sectional door',
  'De opbouw met aluminium ramen': 'The make-up of aluminium frames',
  'Productblad vouwdeur': 'Product sheet folding door',
  'De grootste maat van ongeveer 6000 x 6000 mm': 'The largest size of about 6000 x 6000 mm',
  'Productpagina lamellenraam': 'Product page louvre window',
  'Lamellen van 102 en 152 mm, met glas tot 6 mm': 'Blades of 102 and 152 mm, with glass up to 6 mm',
  'Matenoverzicht dakramen': 'Overview of sizes of roof windows',
  'De middellijnen': 'The diameters',
  'Productbladen cassettes met verborgen bevestiging': 'Product sheets of cassettes with hidden fixing',
  'De plaat van 4 mm, de diepte van de rand, de voeg en de grootste maat': 'The sheet of 4 mm, the depth of the edge, the joint and the largest size',
};
export const FAMILIES = tidy([automatic, fire, lightTube, balcony, cornerWindow, facadeDoor, facadeWindow, swingDoor, coldDoor, milkmaid, slanted, triangular, ovalWindow, octagonWindow, quarterWindow, leaded, wicketDoor, glassDoor, foldingDoor, steelSlider, hatch, louvres, roundLight, threshold, glassWall, tray, shelf]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-extra-openings.mjs')) writeFamilies(FAMILIES);
