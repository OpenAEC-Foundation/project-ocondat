// Windows, roof lights, large doors and shutters with their real sections: rebates, glazing beads,
// double glass with a spacer, slats, guide rails, rollers, springs and motors.
//   node tools/library/import-renew-openings.mjs
// Names, sizes and parameters come from the importers that first made these components, so that
// what is already placed keeps working. z = 0 is the underside; see each note for the outer side.
import { box, length, no, slope, tidy, wide, yes } from './climate.mjs';
import { FAMILIES as ACCESS } from './import-access.mjs';
import { READ } from './import-cranes.mjs';
import { FAMILIES as FITTINGS } from './import-fittings.mjs';
import { IFC, SFB, T, node, type, writeFamilies } from './import-library-parts.mjs';
import { FAMILIES as LOOSE } from './import-loose-building.mjs';
import { FAMILIES as MORE } from './import-more-building.mjs';
import { FAMILIES as TECHNICAL } from './import-technical.mjs';
import { FAMILIES as YARD } from './import-yard.mjs';
import { rods } from './machines.mjs';
import { both, dressed, range, set } from './paints.mjs';
import { bar, facing, knob, loft, post, ring, rounded, sideways, soft, upright } from './shapes.mjs';

const BEFORE = new Map([...ACCESS, ...FITTINGS, ...LOOSE, ...MORE, ...TECHNICAL, ...YARD].map((f) => [f.id, f]));
const SHAPE = 'Een algemene vorm; de vorm van een echt product wijkt af.';
const ADDED = 'De toegevoegde maten zijn een eigen voorbeeld.';

/** Paints that the shared list does not have: material, colour and how much it shines. */
const MINE = {
  graphite: ['metaal-aluminium', 0.29, 0.31, 0.33, 0.55], whitealu: ['metaal-aluminium', 0.93, 0.93, 0.92, 0.6], greyalu: ['metaal-aluminium', 0.5, 0.52, 0.54, 0.6], blind: ['metaal-aluminium', 0.42, 0.44, 0.46, 0.55],
  bluesheet: ['metaal-aluminium', 0.22, 0.33, 0.46, 0.6], creamwood: ['hout-loof', 0.93, 0.91, 0.84, 0.55], creambead: ['hout-meranti', 0.93, 0.91, 0.84, 0.55], whitewood: ['hout', 0.95, 0.95, 0.93, 0.55],
  palewood: ['hout-vuren', 0.86, 0.72, 0.5, 0.4], birch: ['hout-plaatmateriaal-multiplex', 0.79, 0.65, 0.45, 0.35], ply: ['hout-plaatmateriaal-multiplex', 0.5, 0.35, 0.2, 0.3], screen: ['generiek', 0.72, 0.66, 0.56, 0.05],
};
/** The nodes with real materials and the colour of each part, with the paints above. */
function painted(parts) {
  const own = {};
  const nodes = parts.flat(9).filter(Boolean).map((n) => {
    const paint = n.inputs.find((i) => i.name === 'material')?.text;
    if (!MINE[paint]) return n;
    const base = n.id.replace(/-\d+$/, '');
    if (own[base] && own[base] !== paint) throw new Error(`${base}: two paints`);
    own[base] = paint;
    return { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: MINE[paint][0] } : i)) };
  });
  const made = dressed(nodes);
  return { nodes: made.nodes, colours: { ...made.colours, ...Object.fromEntries(Object.entries(own).map(([id, paint]) => [id, MINE[paint].slice(1)])) } };
}
/** The component as it was, with other parts; what is added comes after what there was. */
const renewed = (id, parts, { parameters = [], formulas = [], types = [], note, text, lod = 350 } = {}) => {
  const { constraints, ...old } = BEFORE.get(id);
  return { ...old, ...(text ? { text } : {}), lod, ...painted(parts), parameters: [...old.parameters, ...parameters], formulas: [...(old.formulas ?? []), ...formulas], types: [...old.types, ...types.filter((t) => !old.types.some((o) => o.id === t.id))], note };
};

// --- Shapes ------------------------------------------------------------------------------------
const when = (id, test, ...parts) => set(id, { countX: `if(${test}, 1, 0)` }, ...parts);
const mm = (v) => Number(v.toFixed(2));
const corners = ([x0, x1], [z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const inside = ([x0, x1], [z0, z1], d) => [[`${x0} + ${d}`, `${x1} - (${d})`], [`${z0} + ${d}`, `${z1} - (${d})`]];
/** Four profiles with mitred corners round a rectangle. A corner of the section is the distance inwards from the outer edge and the place y; it goes against the clock. */
const mitred = (id, [x0, x1], [z0, z1], section, paint) => [['x', 1, z0, x0, x1], ['x', -1, z1, x0, x1], ['z', 1, x0, z0, z1], ['z', -1, x1, z0, z1]]
  .map(([axis, side, at, from, to], i) => node(`${id}-${i + 1}`, 'strut', { section, side, at, from, to, mitreFrom: 1, mitreTo: -1 }, { axis, material: paint }));
/** Double glass: two leaves and the spacer between them, `e` in from the edge. */
const unit = (id, x, z, y, t, { leaf = 4, e = 3, w = 12 } = {}) => [
  box(`${id}ruit-1`, x, [y, `${y} + ${leaf}`], z, 'glas-helder'), box(`${id}ruit-2`, x, [`${y} + ${t} - ${leaf}`, `${y} + ${t}`], z, 'glas-helder'),
  facing(`${id}afstandhouder`, [corners(...inside(x, z, e)), corners(...inside(x, z, e + w))], `${y} + ${leaf}`, `${t} - ${2 * leaf}`, 'alu'),
];
/** Parts that turn round a line along x at (y, z); a positive angle takes y towards z. */
const rolled = (id, [y, z], angle, ...parts) => set(id, { dy: y, dz: z, swing: -90 }, ...set(`${id}-kantel`, { lean: `-(${angle})` }, ...set(`${id}-terug`, { swing: 90 }, ...parts)));
/** Parts drawn upright that lie flat: their y becomes the height, and their z runs to -y. */
const lying = (id, [y, z], ...parts) => rolled(id, [y, z], 90, ...parts);
/** Mitred profiles round an opening of b x l that lies flat; a corner is the distance outwards from its edge and the height. */
const round = (id, reach, section, paint, [b, l] = ['b', 'l']) => mitred(id, [`-(${b}) / 2 - ${reach}`, `(${b}) / 2 + ${reach}`], [`-(${l}) / 2 - ${reach}`, `(${l}) / 2 + ${reach}`], section.map(([u, v]) => [reach - u, v]).reverse(), paint);
/** A round thing that stands out of a face at y towards -y, or with `back` towards +y; corners as the distance to that face and the radius. */
const stud = (id, [x, y, z], section, paint, back = false) => knob(id, back ? section : section.map(([out, r]) => [`-(${out})`, r]).reverse(), paint, { dx: x, dy: y, dz: z });
const button = (id, at, r, t, paint, back) => stud(id, at, [[-1, 0], [-1, r], [t - 1, r], [t, r - 1], [t, 0]], paint, back);
/** A bow handle that stands upright, `out` before a face at y. */
const bow = (id, [x, y, z], l, paint, { d = 20, out = 45, r = 18 } = {}) => bar(id, [[`${y} + 2`, `${z} - ${l / 2}`], [`${y} - ${out}`, `${z} - ${l / 2}`], [`${y} - ${out}`, `${z} + ${l / 2}`], [`${y} + 2`, `${z} + ${l / 2}`]], d, paint, { out: true, r, dx: x });
/** The profile of an arc round (y, z) from angle a to b, in degrees. */
const arc = ([y, z], r, a, b, n = 8) => range(n + 1).map((i) => ((a + ((b - a) * i) / n) * Math.PI) / 180).map((t) => [`${y} + ${Math.cos(t).toFixed(5)} * (${r})`, `${z} + ${Math.sin(t).toFixed(5)} * (${r})`]);

/** A leaf of aluminium profiles round double glass, 40 thick from y, its profile q wide. */
const slider = (id, x, z, y) => {
  const at = (list) => list.map(([u, v]) => [u, y + v]);
  return [
    mitred(`${id}-lijst`, x, z, at([[0, 0], [68, 0], [70, 2], [70, 7], [54, 7], [54, 40], [0, 40]]), 'graphite'), mitred(`${id}-glaslat`, x, z, at([[54.2, 32], [70, 32], [70, 36], [66, 39.6], [54.2, 39.6]]), 'graphite'),
    mitred(`${id}-rubber`, x, z, at([[56, 7], [71.5, 7], [71.5, 8], [56, 8]]), 'rubber'), mitred(`${id}-binnenrubber`, x, z, at([[56, 31], [71.5, 31], [71.5, 32], [56, 32]]), 'rubber'), unit(`${id}-`, ...inside(x, z, 58), y + 8, 23),
  ];
};

// --- Windows and patio doors --------------------------------------------------------------------
const SASH = ['0', 'b - 2 * p + 16'];
const RISE = ['0', 'h - 2 * p + 16'];
/** What turns: y is measured from the inner face, the hinge. */
const turned = [
  mitred('raam', SASH, RISE, [[11, -62], ['q - 2', -62], ['q', -60], ['q', -54], ['q - 16', -54], ['q - 16', 0], [2, 0], [0, -2], [0, -9], [11, -9]], 'graphite'),
  mitred('glaslat', SASH, RISE, [['q - 15.8', -28], ['q', -28], ['q', -20], ['q - 7', -2], ['q - 9', -0.4], ['q - 15.8', -0.4]], 'graphite'),
  mitred('glasrubber', SASH, RISE, [['q - 14', -54], ['q + 1.5', -54], ['q + 1.5', -53], ['q - 14', -53]], 'rubber'), mitred('binnenrubber', SASH, RISE, [['q - 14', -29], ['q + 1.5', -29], ['q + 1.5', -28], ['q - 14', -28]], 'rubber'),
  unit('', ...inside(SASH, RISE, 'q - 12'), -53, 24),
  set('krukplaats', { dx: 'b - 2 * p + 16 - 0.45 * q', dz: '(h - 2 * p + 16) / 2' }, facing('krukrozet', [rounded(30, 70, 12)], -0.5, 10.5, 'chrome'), stud('krukhals', [0, 0, 0], [[9, 0], [9, 10], [36, 10], [36, 0]], 'chrome', true),
    // Down is shut, across is for turning and up is for tilting.
    set('krukstand', { dy: 40, lean: 'if(kiep, 90, if(open > 0, 180, -90))' }, facing('kruk', [[[-11, -9], [-8, -11], [105, -8], [112, -5], [112, 5], [105, 8], [-8, 11], [-11, 9]]], -8, 14, 'chrome'))),
];
const RAIL = 'h - 47';
const WINDOWS = [
  renewed('schuifpui', [
    mitred('kozijn', ['-b / 2', 'b / 2'], [0, 'h'], [[0, -70], [54, -70], [56, -68], [56, -54], [36, -54], [36, -6], [56, -6], [56, 6], [36, 6], [36, 54], [56, 54], [56, 68], [54, 70], [0, 70]], 'graphite'),
    slider('vast', ['42 - b / 2', 35], [42, 'h - 42'], 10), box('looprail', ['40 - b / 2', 'b / 2 - 40'], [-32, -28], [36, 41.8], 'chrome'), box('borstel', [-22, -16], [-9.5, 10.5], [44, 'h - 44'], 'rubber'),
    both((s, i) => box(`afwatering-${i + 1}`, [`${s} * b / 4 - 18`, `${s} * b / 4 + 18`], [-73, -69.5], [14, 24], 'dark')),
    set('schuifdeel', { dx: '-min(op, b / 2 - 150)' }, slider('schuif', [-35, 'b / 2 - 42'], [42, 'h - 42'], -50),
      facing('greepplaat', [rounded(32, 260, 6).map(([x, z]) => [`b / 2 - 77 + ${x}`, `1080 + ${z}`])], -55, 5.5, 'chrome'), bow('greep', ['b / 2 - 77', -54, 1110], 170, 'chrome'),
      stud('cilinder', ['b / 2 - 77', -55, 990], [[-1, 0], [-1, 9], [4, 9], [5, 8], [5, 0]], 'steel'), box('sleutelgat', ['b / 2 - 78', 'b / 2 - 76'], [-60.4, -59.8], [985, 995], 'black'),
      facing('komgreep', [rounded(32, 160, 14).map(([x, z]) => [`b / 2 - 77 + ${x}`, `1080 + ${z}`]), rounded(20, 144, 9).map(([x, z]) => [`b / 2 - 77 + ${x}`, `1080 + ${z}`])], -10.5, 3.5, 'chrome'), facing('kom', [rounded(20, 144, 9).map(([x, z]) => [`b / 2 - 77 + ${x}`, `1080 + ${z}`])], -10.5, 1.2, 'dark')),
  ], { parameters: [wide('op', 'o_p', 'Opengeschoven', 'Slid open', 0, 0, 5000)], types: [[2100, 2100], [2700, 2200], [3600, 2300], [4000, 2400]].map(([b, h]) => type(`Schuifpui ${b} x ${h}`, `Sliding patio door ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'schuifdeur', 'tuindeur'], `${b}x${h}`)),
    note: `${SHAPE} Het schuivende deel ligt aan de kant van -y en schuift naar links. ${ADDED}` }),

  renewed('draaikiepraam', [
    mitred('kozijn', ['-b / 2', 'b / 2'], [0, 'h'], [[0, 0], ['p - 2', 0], ['p', 2], ['p', 70], [0, 70]], 'graphite'), mitred('middenrubber', ['-b / 2', 'b / 2'], [0, 'h'], [['p - 1', 34], ['p + 2.8', 34], ['p + 2.8', 40], ['p - 1', 40]], 'rubber'),
    both((s, i) => box(`afwatering-${i + 1}`, [`${s} * b / 4 - 15`, `${s} * b / 4 + 15`], [-3, 0.5], [12, 20], 'dark')),
    [['p + 6', 60], ['h - p - 66', 60]].map(([z, l], i) => post(`scharnier-${i + 1}`, [[0, 0], [0, 6], [1, 7], [l / 2 - 1, 7], [l / 2, 6], [l / 2 + 1, 7], [l - 1, 7], [l, 6], [l, 0]], 'chrome', { dx: 'p - 8 - b / 2', dy: 85, dz: z })),
    [['p + 6', 60], ['h - p - 66', 60]].map(([z, l], i) => box(`scharnierblad-${i + 1}`, ['p - 34 - b / 2', 'p - 8 - b / 2'], [69.5, 80], [z, `${z} + ${l}`], 'chrome')),
    when('schaar', 'kiep', rods('schaararm', [[['p + 40 - b / 2', 66, 'h - p - 2'], ['0.24 * b', '72 + 0.17365 * (h - 2 * p)', 'p - 14 + 0.98481 * (h - 2 * p + 16)']]], 12, 'chrome', 4)),
    set('vleugel', { dx: 'p - 8 - b / 2', dy: 80, dz: 'p - 8', swing: 'if(kiep, 0, open)' }, rolled('kiepstand', [0, 0], 'if(kiep, -10, 0)', turned)),
  ], { types: [[700, 1000], [900, 1300], [1000, 1700]].flatMap(([b, h]) => [0, 1].map((k) => type(`Draaikiepraam ${b} x ${h}${k ? ', gekiept' : ''}`, `Tilt and turn window ${b} x ${h}${k ? ', tilted' : ''}`, { b, h, p: 50, q: 70, kiep: !!k }, [`${b}x${h}`, 'draaikiep', 'kiepraam', 'klapraam', 'valraam'], `${b}x${h}${k ? '-kiep' : ''}`))),
    note: 'Buiten is y = 0; de vleugel gaat naar binnen open. Bij kiepen staat hij tien graden schuin. De maten zijn een eigen voorbeeld.' }),
];

/** A window of timber with glazing bars; the depth y runs from the outside to the inside. */
const [NEAR, FAR] = [-10, 6];
const EDGE = 'min(6, be / 2 - 2)';
const [ACROSS, UP] = ['((b - 240 - (n - 1) * be) / n)', '((h - 262 - (m - 1) * be) / m)'];
/** Half a bar, from the glass outwards on both sides: a slope at the outside and a moulding at the inside. */
const MOULD = [[0.2, -31], [0.42, NEAR - 3], [0.5, NEAR], ['in', NEAR], ['in', FAR], [0.5, FAR], [0.5, 11], [0.42, 12], [0.4, 17], [0.3, 23], [0.18, 27]];
const half = (s) => MOULD.map(([f, y]) => [f === 'in' ? `${s} * (be / 2 - ${EDGE})` : `${mm(s * f)} * be`, y]);
const BAR = [...half(1), ...half(-1).reverse()];
const SILL = [[-57, 0], [57, 0], [57, 60], [-2, 60], [-2, 52], [-57, 38]];
const barred = renewed('raam-met-roeden', [
  // The posts of the frame run through; their rebate for the window is 17 deep.
  both((s, i) => upright(`kozijnstijl-${i + 1}`, [[[0, -57], [65, -57], [67, -55], [67, -36], [50, -36], [50, 57], [0, 57]].map(([u, y]) => [`${s} * (b / 2 - ${u})`, y])], 0, 'h', 'whitewood')),
  box('bovendorpel-1', ['67 - b / 2', 'b / 2 - 67'], [-57, -36], ['h - 67', 'h'], 'whitewood'), box('bovendorpel-2', ['50 - b / 2', 'b / 2 - 50'], [-36, 57], ['h - 50', 'h'], 'whitewood'),
  sideways('onderdorpel', [SILL.slice(2).concat(SILL.slice(0, 2)).map(([y, z]) => [Math.min(y, 57), z])], '67 - b / 2', 'b - 134', 'whitewood'), box('dorpelvulling', ['50 - b / 2', 'b / 2 - 50'], [-1.8, 57], [0, 59.8], 'whitewood'),
  // The window in it: 4 mm clear of the frame, with mouldings mitred round the glass.
  mitred('raam', ['54 - b / 2', 'b / 2 - 54'], [64, 'h - 54'], [[0, -33], [60, -33], [66, NEAR], [60, NEAR], [60, FAR], [66, FAR], [66, 11], [64, 12], [63, 17], [58, 23], [50, 29], [0, 29]], 'pale'), box('onderregel', ['120 - b / 2 - 1', 'b / 2 - 119'], [-32.6, 28.6], [126, 142.2], 'pale'),
  mitred('tochtprofiel', ['54 - b / 2', 'b / 2 - 54'], [64, 'h - 54'], [[-3.8, 10], [0.5, 10], [0.5, 15], [-3.8, 15]], 'rubber'),
  set('ruitplaats', { countX: 'n', stepX: `${ACROSS} + be`, countZ: 'm', stepZ: `${UP} + be`, dx: `120 - b / 2 + ${ACROSS} / 2`, dz: `142 + ${UP} / 2` },
    ...[NEAR + 0.2, FAR - 4.2].map((y, i) => box(`ruit-${i + 1}`, [`-${ACROSS} / 2 - ${EDGE} + 0.5`, `${ACROSS} / 2 + ${EDGE} - 0.5`], [y, y + 4], [`-${UP} / 2 - ${EDGE} + 0.5`, `${UP} / 2 + ${EDGE} - 0.5`], 'glas-helder')),
    facing('afstandhouder', [4, -2].map((o) => corners([`-${ACROSS} / 2 - ${EDGE} + ${o === 4 ? 1 : 8}`, `${ACROSS} / 2 + ${EDGE} - ${o === 4 ? 1 : 8}`], [`-${UP} / 2 - ${EDGE} + ${o === 4 ? 1 : 8}`, `${UP} / 2 + ${EDGE} - ${o === 4 ? 1 : 8}`])), NEAR + 4.2, FAR - NEAR - 8.4, 'pale')),
  set('staande', { countX: 'n - 1', stepX: `${ACROSS} + be`, dx: `120 - b / 2 + ${ACROSS} + be / 2` }, upright('roede-staand', [BAR], 141, 'h - 260', 'pale')),
  set('liggende', { countZ: 'm - 1', stepZ: `${UP} + be`, dz: `142 + ${UP} + be / 2` }, sideways('roede-liggend', [BAR.map(([u, y]) => [y < 0 ? y + 0.4 : y - (y === FAR ? 0 : 0.4), u])], '119 - b / 2', 'b - 238', 'pale')),
], { parameters: [length('be', 'b_e', 'Getekende breedte van een roede', 'Width of a bar as drawn')], formulas: [{ parameter: 'be', expression: 'max(6, min(br, (b - 240) / n - 12, (h - 262) / m - 12))' }],
  note: `${SHAPE} Buiten is -y. De roeden dragen dubbel glas van 16 mm; bij veel ruiten in een klein raam worden ze smaller getekend. De maten zijn een eigen voorbeeld.` });

// --- The fixed frame: every part of it is a block ----------------------------------------------------
const NAMES = (name, nl, en, value, minimum, maximum, more = {}) => ({ name, kind: 'length', unit: 'mm', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en), ...more });
const TYPE = (name, nl, en, minimum, maximum, more) => ({ name, kind: 'length', unit: 'mm', role: 'type', minimum, maximum, names: T(nl, en), ...more });
const plane = (name, distance, from) => ({ id: name, kind: 'offset', plane: name, ...(from ? { from } : {}), distance });
const spans = (id, from, count, y, z, material) => ({ ...node(id, 'boxes', { y0: y[0], y1: y[1], z0: z[0], z1: z[1] }, { material }), inputs: [{ name: 'spans', from }, ...node(id, 'boxes', { y0: y[0], y1: y[1], z0: z[0], z1: z[1] }, { material }).inputs] });
const divide = (id, from, to, divider) => node(id, 'divide', { from, to, count: 'columns', divider });
const ROOM = '(depth - glassThickness) / 2';
const FIXED = (() => {
  const wood = (id, x, z) => box(id, x, [0, 'depth'], z, 'creamwood');
  // The beads and the rubber lie round each bay: lying ones over its whole width, and upright ones between them.
  const strips = [['lat', 'bead', 17], ['band', 'bead + 3', 0], ['rand', '12', 0]];
  const places = strips.flatMap(([word, w]) => [divide(`${word}-links`, 'innerLeft', `innerRight - paneWidth + ${w}`, `paneWidth + member - (${w})`), divide(`${word}-rechts`, `innerLeft + paneWidth - (${w})`, 'innerRight', `paneWidth + member - (${w})`)]);
  const lining = (word, name, w, [y0, y1], [z0, z1], paint) => [
    spans(`${name}Low`, 'bays.bays', 0, [y0, y1], [z0, `${z0} + ${w}`], paint), spans(`${name}High`, 'bays.bays', 0, [y0, y1], [`${z1} - (${w})`, z1], paint),
    spans(`${name}Left`, `${word}-links.bays`, 0, [y0, y1], [`${z0} + ${w}`, `${z1} - (${w})`], paint), spans(`${name}Right`, `${word}-rechts.bays`, 0, [y0, y1], [`${z0} + ${w}`, `${z1} - (${w})`], paint),
  ];
  const glazing = (leaf, prefix, z) => [
    spans(leaf, 'bays.bays', 0, ['glassFront', 'glassFront + leaf'], z, 'glas'), spans(`${prefix}Inner`, 'bays.bays', 0, ['glassBack - leaf', 'glassBack'], z, 'glas-helder'),
    lining('rand', `${prefix}Spacer`, '12', ['glassFront + leaf', 'glassBack - leaf'], z, 'alu'),
    lining('band', `${prefix}TapeOut`, 'bead + 3', ['glassFront - 3', 'glassFront'], z, 'rubber'), lining('band', `${prefix}TapeIn`, 'bead + 3', ['glassBack', 'glassBack + 3'], z, 'rubber'),
    lining('lat', `${prefix}BeadOut`, 'bead', ['glassFront - 3 - beadDepth', 'glassFront - 3'], z, 'creambead'), lining('lat', `${prefix}BeadIn`, 'bead', ['glassBack + 3', 'glassBack + 3 + beadDepth'], z, 'creambead'),
  ];
  const [low, high] = [glazing('panes', 'pane', ['sillTop', 'transomBottom']), glazing('topPanes', 'upper', ['transomTop', 'headBottom'])].map((l) => l.flat(3));
  const nodes = [divide('bays', 'innerLeft', 'innerRight', 'member'), ...places,
    wood('sill', ['left', 'right'], ['bottom', 'sillTop']), wood('head', ['left', 'right'], ['headBottom', 'top']), wood('leftJamb', ['left', 'innerLeft'], ['sillTop', 'headBottom']), wood('rightJamb', ['innerRight', 'right'], ['sillTop', 'headBottom']),
    spans('mullions', 'bays.dividers', 0, [0, 'depth'], ['sillTop', 'mullionTop'], 'creamwood'), ...low,
    wood('transom', ['innerLeft', 'innerRight'], ['transomBottom', 'transomTop']), spans('topMullions', 'bays.dividers', 0, [0, 'depth'], ['transomTop', 'headBottom'], 'creamwood'), ...high];
  const top = [...high.map((n) => n.id), 'transom', 'topMullions'];
  // Thin glass is a single leaf, and a shallow frame has no room for beads.
  const test = (id) => ({ inner: /(Inner|Spacer\w+)$/.test(id) ? 'if(glassThickness < 14, false, true)' : /(Tape|Bead)\w+$/.test(id) ? `${ROOM} >= 8` : null });
  const visible = nodes.map((n) => n.id).flatMap((id) => {
    const both2 = [top.includes(id) ? 'hasTransom' : null, test(id).inner].filter(Boolean);
    return both2.length ? [{ id: `show-${id}`, kind: 'visible', node: id, when: both2.length > 1 ? `if(${both2[0]}, ${both2[1]}, false)` : both2[0] }] : [];
  });
  const old = [[900, 1200, 1], [1800, 1500, 2], [2400, 1500, 3], [1800, 2100, 2, true]];
  return {
    id: 'vast-kozijn', name: ['Vast kozijn', 'Fixed window frame'], text: ['Houten kozijn met vaste beglazing, gelijk verdeeld in vakken, met of zonder bovenlicht. Het dubbele glas zit tussen glaslatten.', 'Timber frame with fixed glazing in equal bays, with or without a top light. The double glass sits between glazing beads.'],
    folder: '31-kozijnen', category: 'windows', material: 'hout-loof', lod: 300, preview: '900x1200-1', classification: [IFC('IfcWindow'), SFB('31.21')], ...painted(nodes),
    sources: [{ name: 'OpenAEC', consulted: READ, use: 'Eigen maten als voorbeeld' }], note: 'Buiten is y = 0. De sponning is niet uit het hout gehaald: het glas zit tussen losse latten. De maten zijn een eigen voorbeeld.',
    parameters: [
      TYPE('width', 'Breedte', 'Width', 400, 6000, { symbol: 'b' }), TYPE('height', 'Hoogte', 'Height', 400, 3500, { symbol: 'h' }), { name: 'columns', symbol: 'n', kind: 'integer', unit: '1', role: 'type', default: { number: 1 }, minimum: 1, maximum: 8, names: T('Aantal vakken', 'Number of bays') },
      { name: 'hasTransom', kind: 'boolean', unit: '1', role: 'type', default: { boolean: false }, names: T('Bovenlicht', 'Top light') }, NAMES('transomHeight', 'Hoogte bovenlicht (dagmaat)', 'Top light clear height', 400, 200, 1500), NAMES('member', 'Houtbreedte', 'Member width', 67, 40, 150), NAMES('depth', 'Houtdiepte', 'Member depth', 114, 60, 250), NAMES('glassThickness', 'Glasdikte', 'Glass thickness', 28, 4, 60),
      NAMES('bead', 'Hoogte glaslat', 'Bead height', 17, 8, 40), ...[['paneWidth', 'Dagmaat vak, breedte', 'Bay clear width'], ['paneHeight', 'Dagmaat vak, hoogte', 'Bay clear height']].map(([name, nl, en]) => ({ name, kind: 'length', unit: 'mm', role: 'computed', minimum: 200, names: T(nl, en) })),
      { name: 'glassArea', kind: 'number', unit: 'm2', role: 'computed', names: T('Glasoppervlak', 'Glass area') }, { name: 'memberLength', kind: 'number', unit: 'm', role: 'computed', names: T('Houtlengte, netto', 'Net member length') },
      ...[['leaf', 'Dikte glasblad', 'Thickness of a glass leaf'], ['beadDepth', 'Dikte glaslat', 'Bead thickness']].map(([name, nl, en]) => ({ name, kind: 'length', unit: 'mm', role: 'computed', names: T(nl, en) })),
    ],
    formulas: [['paneWidth', '(width - (columns + 1) * member) / columns'], ['paneHeight', 'height - 2 * member - if(hasTransom, transomHeight + member, 0)'], ['glassArea', 'columns * paneWidth * (paneHeight + if(hasTransom, transomHeight, 0)) / 1000000'], ['memberLength', '(2 * width + (columns + 1) * (paneHeight + if(hasTransom, transomHeight, 0)) + if(hasTransom, width, 0)) / 1000'],
      ['leaf', 'if(glassThickness < 14, glassThickness, min(6, round(glassThickness / 6)))'], ['beadDepth', `min(17, ${ROOM} - 5)`]].map(([parameter, expression]) => ({ parameter, expression })),
    constraints: [plane('left', '0'), plane('right', 'width', 'left'), plane('innerLeft', 'member', 'left'), plane('innerRight', '-member', 'right'), plane('bottom', '0'), plane('top', 'height', 'bottom'), plane('sillTop', 'member', 'bottom'), plane('headBottom', '-member', 'top'), plane('transomBottom', 'paneHeight', 'sillTop'), plane('transomTop', 'if(hasTransom, member, 0)', 'transomBottom'),
      { id: 'mullionTop', kind: 'align', plane: 'mullionTop', from: 'transomBottom' }, plane('glassFront', ROOM), plane('glassBack', 'glassThickness', 'glassFront'), ...visible],
    types: old.map(([width, height, columns, hasTransom = false]) => ({
      ...type(`${width} × ${height}, ${columns} ${columns > 1 ? 'vakken' : 'vak'}${hasTransom ? ' en bovenlicht' : ''}`, `${width} × ${height}, ${columns} ${columns > 1 ? 'bays' : 'bay'}${hasTransom ? ' and top light' : ''}`, { width, height, columns, hasTransom }, [`${width}x${height}`, 'vast raam'], `${width}x${height}-${columns}${hasTransom ? '-bovenlicht' : ''}`) })),
  };
})();

// --- The frame that goes into the wall first ----------------------------------------------------------
const EDGES = [['-b / 2 - t', 'b / 2 + t'], ['-t', 'h + t']];
const subframe = renewed('stelkozijn', [
  both((s, i) => box(`stijl-${i + 1}`, s > 0 ? ['b / 2', 'b / 2 + t'] : ['-b / 2 - t', '-b / 2'], [0, 'dp'], [0, 'h'], 'birch')), box('bovenregel', EDGES[0], [0, 'dp'], ['h', 'h + t'], 'birch'), box('onderregel', EDGES[0], [0, 'dp'], ['-t', 0], 'birch'),
  // The layers of the plywood show on its edges.
  [0.22, 0.5, 0.78].map((f, i) => facing(`fineerlaag-${i + 1}`, [corners([`-b / 2 - t * ${mm(f + 0.05)}`, `b / 2 + t * ${mm(f + 0.05)}`], [`-t * ${mm(f + 0.05)}`, `h + t * ${mm(f + 0.05)}`]), corners([`-b / 2 - t * ${mm(f - 0.05)}`, `b / 2 + t * ${mm(f - 0.05)}`], [`-t * ${mm(f - 0.05)}`, `h + t * ${mm(f - 0.05)}`])], 'dp - 0.2', 0.5, 'ply')),
  both((s, i) => box(`spouwlat-${i + 1}`, s > 0 ? ['b / 2 + t', 'b / 2 + t + 69'] : ['-b / 2 - t - 69', '-b / 2 - t'], [0, 50], ['-t', 'h + t'], 'palewood')), box('spouwlat-boven', ['-b / 2 - t - 69', 'b / 2 + t + 69'], [0, 50], ['h + t', 'h + t + 69'], 'palewood'), box('spouwlat-onder', ['-b / 2 - t - 69', 'b / 2 + t + 69'], [0, 50], ['-t - 69', '-t'], 'palewood'),
  mitred('compriband', ['-b / 2 - t - 69', 'b / 2 + t + 69'], ['-t - 69', 'h + t + 69'], [[8, -8], [23, -8], [23, 0.2], [8, 0.2]], 'rubber'),
  // Screws through the board into the battens, and angles that hold the frame to the inner leaf.
  both((s, i) => set(`schroefrij-${i + 1}`, { countZ: 'max(2, round(h / 300))', stepZ: '(h - 120) / (max(2, round(h / 300)) - 1)', dx: `${s} * b / 2`, dy: 25, dz: 60, swing: s > 0 ? 90 : -90 }, stud(`schroef-${i + 1}`, [0, 0, 0], [[0.8, 0], [0.8, 2], [0.8, 5], [-4, 5], [-4, 0]].slice().reverse(), 'zinc', true))),
  both((s, i) => set(`ankerrij-${i + 1}`, { countZ: 'max(2, round(h / 600) + 1)', stepZ: '(h - 300) / max(1, round(h / 600))', dz: 150 }, upright(`muuranker-${i + 1}`, [[[0, 52], [3, 52], [3, 'dp - 5'], [70, 'dp - 5'], [70, 'dp - 2'], [0, 'dp - 2']].map(([x, y]) => [`${s} * (b / 2 + t + ${x})`, y])], -30, 60, 'zinc'),
    set(`ankerbout-${i + 1}`, { countZ: 2, stepZ: 30, dz: -15 }, stud(`ankerkop-${i + 1}`, [`${s} * (b / 2 + t + 45)`, 'dp - 2', 0], [[-9, 0], [-9, 3], [0, 3], [0, 7], [4, 6], [4, 0]], 'steel', true)))),
  when('schoren', 'sc', range(4).map((i) => { const [sx, up] = [i % 2 ? 1 : -1, i > 1]; const x = (v) => `${sx} * (b / 2 - ${v})`; const z = (v) => (up ? `h - ${v}` : `${v}`); return facing(`schoor-${i + 1}`, [[[x(0), z(160)], [x(0), z(220)], [x(220), z(0)], [x(160), z(0)]]], 'dp - 40', 18, 'palewood'); })),
], { parameters: [no('sc', 'sc', 'Schoren voor het vervoer', 'Braces for transport')], types: [[120, 18], [170, 18], [240, 18]].map(([dp, t]) => type(`Stelkozijn ${dp} x ${t}`, `Subframe ${dp} x ${t}`, { dp, t }, [`${dp}x${t}`, 'montagekozijn', 'stelkader'], `${dp}x${t}`)),
  note: `${SHAPE} De dagmaten, de diepten, de ankers en de schroeven zijn voorbeelden.` });

// --- Roof lights and roof windows -----------------------------------------------------------------------
const CURB = [[0, 0], [80, 0], [80, 4], [66, 10], [45, 'ho - 4'], [42, 'ho'], [0, 'ho']];
const curb = (...parts) => lying('ligging', [0, 0], round('opstand', 80, CURB, 'white'), ...parts);
const flatWindow = renewed('platdakraam', [
  curb(round('afdichting', 80, [[8, 'ho - 0.5'], [38, 'ho - 0.5'], [38, 'ho + 3.5'], [8, 'ho + 3.5']], 'rubber')),
  // The window turns on the edge at +y.
  rolled('raamstand', ['l / 2 + 45', 'ho + 3'], '-(a)', lying('raamligging', ['-l / 2 - 45', 0],
    round('raamlijst', 80, [[-15, 0], [46, 0], [46, 63], [12, 63], [12, 43], [-13, 43], [-15, 41]], 'white'), round('glasrand', 80, [[13, 63], [46, 63], [46, 66.5], [13, 66.5]], 'black'), round('oplegrubber', 80, [[-13, 43], [10, 43], [10, 45], [-13, 45]], 'rubber'),
    box('ruit-1', ['-b / 2 - 10', 'b / 2 + 10'], [45, 51], ['-l / 2 - 10', 'l / 2 + 10'], 'glas-helder'), box('ruit-2', ['-b / 2 - 46', 'b / 2 + 46'], [66.5, 73], ['-l / 2 - 46', 'l / 2 + 46'], 'glas-helder'), round('afstandhouder', 80, [[-6, 51], [8, 51], [8, 66.5], [-6, 66.5]], 'alu'),
    round('afdeklijst', 80, [[52, -22], [55, -22], [55, 73], [51, 77], [36, 77], [36, 73.2], [49, 73.2], [52, 71]], 'graphite'))),
  when('steunen', 'if(a > 0, if(mo, false, true), false)', rods('uitzetter', both((s) => [[`${s} * (b / 2 - 6)`, 0, 'ho - 60'], [`${s} * (b / 2 - 6)`, 'l / 2 + 45 - (l / 2 + 45) * cos(a)', 'ho + 8 + (l / 2 + 45) * sin(a)']]), 14, 'chrome', 10), both((s, i) => box(`uitzetvoet-${i + 1}`, [`${s} * (b / 2 - 7) - 8`, `${s} * (b / 2 - 7) + 8`], [-18, 18], ['ho - 80', 'ho - 48'], 'zinc'))),
  when('aandrijving', 'mo', soft('motorkast', 300, ['42 - l / 2', '-l / 2 - 1'], ['ho - 66', 'ho - 24'], 'pale', { n: 14, e: 3 }), rods('ketting', [[[0, '22 - l / 2', 'ho - 40'], [0, 'l / 2 + 45 - (l + 30) * cos(a)', 'ho + 6 + (l + 30) * sin(a)']]], 13, 'dark', 4), set('kabelwartel', { dx: 130, dy: '20 - l / 2', dz: 'ho - 78' }, post('wartel', [[0, 0], [0, 6], [13, 8], [13, 0]], 'dark'))),
], { parameters: [slope('a', 'α', 'Openingshoek', 'Opening angle', 0, 0, 60), no('mo', 'mo', 'Motor met ketting', 'Motor with a chain')], types: [[600, 900], [800, 800], [1000, 1500], [1500, 1500]].map(([b, l]) => type(`Platdakraam ${b} x ${l}`, `Flat roof window ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'daglichtraam', 'vlakke lichtkoepel'], `${b}x${l}`)),
  note: `${SHAPE} b en l zijn de maten van de opening. Het raam scharniert aan de kant van +y. ${ADDED}` });

const pyramidShell = (id, out, z, less, t) => loft(id, [ring(`ho + ${z}`, `l / 2 + ${out}`, `-l / 2 - ${out}`, `b + ${2 * out}`, 60), ring(`ho + ${z} + hp - ${less}`, 9, -9, 18, 60), ring(`ho + ${z} + hp - ${less} - ${2 * t}`, 7, -7, 14, 60), ring(`ho + ${z}`, `l / 2 + ${out} - ${2 * t}`, `-l / 2 - ${out} + ${2 * t}`, `b + ${2 * out} - ${4 * t}`, 60)], 'glas-helder', 'ring');
const pyramid = renewed('lichtkoepel-piramide', [
  curb(round('afdichting', 80, [[4, 'ho - 0.5'], [36, 'ho - 0.5'], [36, 'ho + 4'], [4, 'ho + 4']], 'rubber'),
    round('rand', 80, [[-15, 'ho + 3.5'], [50, 'ho + 3.5'], [50, 'ho - 24'], [55, 'ho - 24'], [55, 'ho + 30'], [45, 'ho + 39'], [-10, 'ho + 39'], [-15, 'ho + 34']], 'greyalu'), round('randrubber', 80, [[28, 'ho + 38'], [40, 'ho + 38'], [40, 'ho + 41'], [28, 'ho + 41']], 'rubber')),
  pyramidShell('piramide', 34, 40, 0, 4), pyramidShell('piramide-binnen', 10, 39, 30, 3),
  when('roeden', 'rb', rods('hoekroede', both((s) => both((q) => [[`${s} * (b / 2 + 32)`, `${q} * (l / 2 + 32)`, 'ho + 42'], [`${s} * 6`, `${q} * 6`, 'ho + 40 + hp']])).flat(), 24, 'greyalu', 10), post('topkap', [[-30, 0], [-30, 42], [-26, 44], [-8, 26], [6, 14], [8, 0]], 'greyalu', { dz: 'ho + 40 + hp' })),
  both((s, i) => set(`randschroeven-${i + 1}`, { countX: 'max(2, round(b / 350))', stepX: 'b / max(2, round(b / 350))', dx: '-b / 2 + b / max(2, round(b / 350)) / 2', dy: `${s} * (l / 2 + 55)`, dz: 'ho + 12' }, button(`randschroef-${i + 1}`, [0, 0, 0], 7, 4, 'chrome', s > 0))),
  both((s, i) => set(`zijschroeven-${i + 1}`, { countY: 'max(2, round(l / 350))', stepY: `l / max(2, round(l / 350))`, dy: `-l / 2 + l / max(2, round(l / 350)) / 2`, dx: `${s} * (b / 2 + 55)`, dz: 'ho + 12' }, set(`zijschroefstand-${i + 1}`, { swing: s > 0 ? 90 : -90 }, button(`zijschroef-${i + 1}`, [0, 0, 0], 7, 4, 'chrome')))),
], { parameters: [yes('rb', 'rb', 'Roeden op de hoeklijnen', 'Bars along the hips')], types: [[600, 600, 220], [1000, 1000, 340], [1800, 1800, 550]].map(([b, l, hp]) => type(`Piramide ${b} x ${l}`, `Pyramid ${b} x ${l}`, { b, l, hp }, [`${b}x${l}`, 'daglichtkoepel', 'glaspiramide'], `${b}x${l}`)),
  note: `${SHAPE} b en l zijn de maten van de opening. Met roeden is de piramide van glas; zonder roeden is hij van kunststof uit één stuk. ${ADDED}` });

const [K, TOP] = ['0.5 * bp', 'hp + dg'];
const roofWindow = renewed('dakraam-hout', (() => {
  const X = ['-b / 2', 'b / 2'];
  const Y = ['-l / 2', 'l / 2'];
  const low = (list, by) => list.map(([u, v]) => [u, `${v}${by ? ` - (${by})` : ''}`]);
  const axis = 'hp - 24';
  return [
    lying('ligging', [0, 0], mitred('kozijn', X, Y, [[2, 0], [K, 0], [K, 'hp - 62'], [`${K} - 6`, 'hp - 62'], [`${K} - 6`, 'hp - 8'], [2, 'hp - 8']], 'pine'), mitred('kozijnkap', X, Y, [[0, 'hp - 54'], [2, 'hp - 54'], [2, 'hp - 8'], [`${K} - 8`, 'hp - 8'], [`${K} - 8`, 'hp + 6'], [2, 'hp + 6'], [0, 'hp + 4']], 'graphite'),
      mitred('tochtprofiel', X, Y, [[`${K} - 6.5`, 'hp - 62.5'], [`${K} - 0.5`, 'hp - 62.5'], [`${K} - 0.5`, 'hp - 56.5'], [`${K} - 6.5`, 'hp - 56.5']], 'rubber')),
    // The top casing covers the frame at the upper side of the slope, +y.
    sideways('bovenkap', [[[`l / 2 - ${K} + 9`, 'hp + 5'], ['l / 2', 'hp + 5'], ['l / 2', `${TOP} - 6`], ['l / 2 - 5', TOP], [`l / 2 - ${K} + 9`, `${TOP} + 2`]]], '-b / 2', 'b', 'graphite'),
    both((s, i) => box(`draaipunt-${i + 1}`, s > 0 ? [`b / 2 - ${K} - 3`, `b / 2 - ${K} + 8`] : [`${K} - 8 - b / 2`, `${K} + 3 - b / 2`], [-45, 45], ['hp - 46', 'hp - 14'], 'zinc')),
    rolled('vleugelstand', [0, axis], '-(a)', lying('vleugelligging', [0, 0],
      mitred('vleugel', X, Y, low([[`${K} - 2`, 'hp - 56'], ['bp - 5', 'hp - 56'], ['bp', 'hp - 51'], ['bp', 'hp - 5'], [`${K} - 2`, 'hp - 5']], axis), 'pine'), mitred('glasrubber', X, Y, low([['bp - 17', 'hp - 5'], ['bp + 1.5', 'hp - 5'], ['bp + 1.5', 'hp - 4'], ['bp - 17', 'hp - 4']], axis), 'rubber'),
      mitred('vulling', X, Y, low([[`${K} - 2`, 'hp - 5'], ['bp - 17.5', 'hp - 5'], ['bp - 17.5', `${TOP} - 4`], [`${K} - 2`, `${TOP} - 4`]], axis), 'dark'),
      unit('', ...inside(X, Y, 'bp - 17'), `hp - 4 - (${axis})`, 'dg', { e: 5 }),
      mitred('vleugelkap', X, Y, low([[`${K} - 5`, 'hp - 14'], [`${K} - 2`, 'hp - 14'], [`${K} - 2`, `${TOP} - 4`], ['bp + 3', `${TOP} - 4`], ['bp + 3', `${TOP} - 2.5`], [`${K} - 2`, TOP], [`${K} - 5`, `${TOP} - 3`]], axis), 'graphite')),
      // The bar along the upper rail with which it is opened from below.
      bar('bedieningsbalk', [['bp + 40 - b / 2', '-52'], ['b / 2 - bp - 40', '-52']], 20, 'alu', { dy: 'l / 2 - 0.75 * bp' }), both((s, i) => box(`balksteun-${i + 1}`, [`${s} * (b / 2 - bp - 60) - 9`, `${s} * (b / 2 - bp - 60) + 9`], ['l / 2 - 0.75 * bp - 8', 'l / 2 - 0.75 * bp + 8'], [-54, -31.5], 'alu'))),
    when('gootstukken', 'gs', lying('gootligging', [0, 0], mitred('gootstuk', ['-b / 2 - 130', 'b / 2 + 130'], ['-l / 2 - 130', 'l / 2 + 130'], [[0, 24], [2, 20], [130, 20], [130, 'hp - 20'], [128, 'hp - 20'], [128, 22], [4, 22], [4, 32], [0, 32]], 'greyalu'))),
  ];
})(), { parameters: [slope('a', 'α', 'Openingshoek', 'Opening angle', 0, 0, 60), no('gs', 'gs', 'Gootstukken', 'Flashing')], types: [[550, 980], [660, 1180], [780, 1180], [780, 1400], [940, 1400], [1140, 1180]].map(([b, l]) => type(`Dakraam ${b} x ${l}`, `Roof window ${b} x ${l}`, { b, l, bp: 67, hp: 128, dg: 24 }, [`${b}x${l}`, 'tuimelvenster', 'dakvenster'], `${b}x${l}`)),
  note: `${SHAPE} Het raam ligt in het vlak van het dak: +y is de kant van de nok. De vleugel tuimelt om zijn midden. De gootstukken steken 130 mm buiten het kozijn. ${ADDED}` });

// --- Sunblind and shutter -------------------------------------------------------------------------------
const FELL = 'min(zd, H - k - 60)';
const blind = renewed('zonnescherm-screen', [
  sideways('cassette', [[[0, 'H - k'], [0, 'H'], ['-0.62 * k', 'H'], ['-0.78 * k', 'H - 0.04 * k'], ['-0.92 * k', 'H - 0.15 * k'], ['-0.98 * k', 'H - 0.28 * k'], ['-k', 'H - 0.42 * k'], ['-k', 'H - 0.88 * k'], ['-k + 4', 'H - k + 5'], ['-0.62 * k', 'H - k + 5'], ['-0.62 * k', 'H - k + 12'], ['-0.36 * k', 'H - k + 12'], ['-0.36 * k', 'H - k']]], '4 - b / 2', 'b - 8', 'graphite'),
  both((s, i) => sideways(`kopplaat-${i + 1}`, [[[0, 'H - k - 1'], [0, 'H'], ['-0.62 * k', 'H'], ['-0.78 * k', 'H - 0.04 * k'], ['-0.92 * k', 'H - 0.15 * k'], ['-0.98 * k', 'H - 0.28 * k'], ['-k', 'H - 0.42 * k'], ['-k', 'H - 0.88 * k'], ['-k + 5', 'H - k - 1']].map(([y, z]) => [y === 0 ? 0 : `${y} - 0.6`, z])], s > 0 ? 'b / 2 - 4' : '-b / 2', 4, 'graphite')),
  both((s, i) => stud(`kopschroef-${i + 1}`, [`${s} * (b / 2 - 14)`, '-k', 'H - 0.65 * k'], [[-2, 0], [-2, 4], [1.5, 3.5], [2, 0]], 'chrome')), box('kastnaad', ['5 - b / 2', 'b / 2 - 5'], ['-k - 0.3', '-k + 1'], ['H - 0.9 * k', 'H - 0.9 * k + 1.5'], 'black'),
  // Guides with a slot for the edge of the fabric, on feet against the wall.
  both((s, i) => upright(`geleider-${i + 1}`, [[[0, -24], [32, -24], [32, 24], [0, 24], [0, 5], [6, 5], [6, 10], [22, 10], [22, -10], [6, -10], [6, -5], [0, -5]].map(([x, y]) => [`${s} * (b / 2 - 32 + ${x})`, `-k / 2 + ${y}`])], 4, 'H - k - 4', 'graphite')), both((s, i) => box(`geleiderdop-${i + 1}`, [`${s} * (b / 2 - 16) - 16.6`, `${s} * (b / 2 - 16) + 16.6`], ['-k / 2 - 24.6', '-k / 2 + 24.6'], [0, 4], 'dark')),
  both((s, i) => set(`steunrij-${i + 1}`, { countZ: 'max(2, round(H / 900))', stepZ: '(H - k - 240) / (max(2, round(H / 900)) - 1)', dx: `${s} * (b / 2 - 16)`, dz: 120 }, box(`steun-${i + 1}`, [-9, 9], ['-k / 2 + 23.5', 0], [-20, 20], 'graphite'), box(`steunvoet-${i + 1}`, [-15.5, 15.5], [-4, 0], [-30, 30], 'graphite'))),
  box('doek', ['18 - b / 2', 'b / 2 - 18'], ['-k / 2 - 0.7', '-k / 2 + 0.7'], [`H - k - ${FELL}`, 'H - k + 14'], 'screen'), both((s, i) => box(`ritsband-${i + 1}`, [`${s} * (b / 2 - 15) - 3`, `${s} * (b / 2 - 15) + 3`], ['-k / 2 - 2.5', '-k / 2 + 2.5'], [`H - k - ${FELL}`, 'H - k - 1'], 'black')), box('doekzoom', ['34 - b / 2', 'b / 2 - 34'], ['-k / 2 - 1.2', '-k / 2 + 1.2'], [`H - k - ${FELL}`, `H - k - ${FELL} + 14`], 'screen'),
  sideways('onderlat', [[[-9, 2], [-11, -4], [-12, -14], [-10, -28], [-5, -34], [5, -34], [10, -28], [12, -14], [11, -4], [9, 2]].map(([y, z]) => [`-k / 2 + ${y}`, `H - k - ${FELL} + ${z}`])], '36 - b / 2', 'b - 72', 'graphite'), box('onderlatrubber', ['38 - b / 2', 'b / 2 - 38'], ['-k / 2 - 3', '-k / 2 + 3'], [`H - k - ${FELL} - 40`, `H - k - ${FELL} - 33`], 'rubber'),
  both((s, i) => box(`latgeleider-${i + 1}`, [`${s} * (b / 2 - 26) - 11`, `${s} * (b / 2 - 26) + 11`], ['-k / 2 - 4', '-k / 2 + 4'], [`H - k - ${FELL} - 28`, `H - k - ${FELL} - 3`], 'dark')),
], { note: `${SHAPE} De muur is y = 0. De stand van het doek is een voorbeeld; het zakt niet lager dan de geleiders.` });

const SLAT = '((h - hk) / n)';
const SHOWN = `max(1, n - round(max(0, op) / ${SLAT}))`;
const LOW = `(h - hk - ${SHOWN} * ${SLAT})`;
const shutter = renewed('rolluik', [
  sideways('kast', [[['0', 'h - hk'], ['0', 'h'], ['-dk + 3', 'h'], ['-dk', 'h - 3'], ['-dk', 'h - 0.52 * hk'], ['-dk + 0.42 * hk', 'h - hk + 6'], ['-dk + 0.42 * hk + 6', 'h - hk']]], '5 - b / 2', 'b - 10', 'whitealu'),
  both((s, i) => sideways(`kopkap-${i + 1}`, [[['0', 'h - hk'], ['0', 'h'], ['-dk + 3', 'h'], ['-dk - 0.8', 'h - 3'], ['-dk - 0.8', 'h - 0.52 * hk'], ['-dk + 0.42 * hk - 0.8', 'h - hk + 5'], ['-dk + 0.42 * hk + 6', 'h - hk']]], s > 0 ? 'b / 2 - 5' : '-b / 2', 5, 'whitealu')),
  [0.06, 0.48].map((f, i) => box(`kastnaad-${i + 1}`, ['6 - b / 2', 'b / 2 - 6'], ['-dk - 0.3', '-dk + 1'], [`h - ${f} * hk - 1.6`, `h - ${f} * hk`], 'dark')), both((s, i) => stud(`kastschroef-${i + 1}`, [`${s} * (b / 2 - 25)`, '-dk', 'h - 0.42 * hk'], [[-2, 0], [-2, 4], [1.5, 3.5], [2, 0]], 'chrome')),
  both((s, i) => upright(`geleider-${i + 1}`, [[['0', '-bg'], ['bg', '-bg'], ['bg', 0], ['0', 0], ['0', '-bg / 2 + 7'], ['bg - 6', '-bg / 2 + 7'], ['bg - 6', '-bg / 2 - 7'], ['0', '-bg / 2 - 7']].map(([x, y]) => [`${s} * (b / 2 - bg + ${x})`, y])], 0, 'h - hk', 'whitealu')),
  both((s, i) => [-1, 1].map((q, k) => box(`geleiderborstel-${2 * i + k + 1}`, [`${s} * (b / 2 - bg + 3) - 2`, `${s} * (b / 2 - bg + 3) + 2`], q < 0 ? ['-bg / 2 - 7.2', '-bg / 2 - 5.2'] : ['-bg / 2 + 5.2', '-bg / 2 + 7.2'], [1, 'h - hk - 1'], 'dark'))),
  both((s, i) => set(`geleiderschroeven-${i + 1}`, { countZ: 'max(2, round(h / 500))', stepZ: '(h - hk - 160) / (max(2, round(h / 500)) - 1)', dz: 80, dx: `${s} * (b / 2 - bg / 2)`, dy: '-bg' }, button(`afdekdop-${i + 1}`, [0, 0, 0], 5, 1.4, 'pale'))),
  // Hollow slats that hook into each other; the hook shows as a dark line.
  set('lamellen', { countZ: SHOWN, stepZ: SLAT, dy: '-bg / 2', dz: LOW }, sideways('lamel', [[[-2, 0.045], [2, 0.045], [4, 0.08], [4.4, 0.5], [4, 0.92], [2.6, 0.977], [-1.4, 0.977], [-3.6, 0.9], [-4.8, 0.72], [-5, 0.46], [-4.4, 0.22], [-3.4, 0.095]].map(([y, f]) => [y, `${SLAT} * ${f}`])], 'bg - 14 - b / 2', 'b - 2 * bg + 28', 'blind')),
  box('haaklijst', ['bg - 13 - b / 2', 'b / 2 - bg + 13'], ['-bg / 2 - 1', '-bg / 2 + 1'], [`${LOW} + 1`, 'h - hk + 12'], 'dark'),
  sideways('onderlat', [[[-6, 14], [-6.4, 40], [-3, 46], [3, 46], [6, 40], [6, 14]].map(([y, z]) => [`-bg / 2 + ${y}`, `${LOW} + ${z}`])], 'bg - 12 - b / 2', 'b - 2 * bg + 24', 'blind'), sideways('onderrubber', [[[-5, 15], [-5, 4], [-2, 0], [2, 0], [5, 4], [5, 15]].map(([y, z]) => [`-bg / 2 + ${y}`, `${LOW} + ${z}`])], 'bg - 10 - b / 2', 'b - 2 * bg + 20', 'rubber'),
  both((s, i) => stud(`aanslagdop-${i + 1}`, [`${s} * 0.3 * b`, '-bg / 2 - 5', `${LOW} + 29`], [[-1, 0], [-1, 11], [16, 9], [18, 7], [18, 0]], 'dark')),
], { parameters: [wide('op', 'o_p', 'Opgetrokken', 'Pulled up', 0, 0, 3000)], types: [[900, 1200, 128, 143, 23], [1000, 2300, 165, 165, 42], [2000, 1600, 150, 150, 29], [2400, 2300, 180, 180, 42]].map(([b, h, hk, dk, n]) => type(`Rolluik ${b} x ${h}`, `Roller shutter ${b} x ${h}`, { b, h, hk, dk, bg: h > 2000 ? 35 : 30, n }, [`${b}x${h}`, 'rolscherm', 'zonwering', 'inbraakwering'], `${b}x${h}`)),
  note: `${SHAPE} De muur is y = 0. De lamellen zijn een voorbeeld; de motor zit in de as en is niet te zien. ${ADDED}` });

// --- Large doors ------------------------------------------------------------------------------------------
/** How low the hand chain hangs. */
const LOOP = 'min(1000, 0.35 * h)';
const YR = '(t + 24)';
const ZT = '(h + 130)';
const BENT = 260;
/** A strip along the rail: up beside the door, round the bend and on below the ceiling, from a to b beside the middle of the rail. */
const rail = (a, b) => {
  const middle = [`${YR} + ${BENT}`, `${ZT} - ${BENT}`];
  return [[`${YR} - (${a})`, 15], ...arc(middle, BENT + a, 180, 90), ['lr', `${ZT} + ${a}`], ['lr', `${ZT} + ${b}`], ...arc(middle, BENT + b, 90, 180), [`${YR} - (${b})`, 15]];
};
const PANEL = (() => {
  const groove = (f) => [[0, `${f} * hp + 7`], [2.5, `${f} * hp + 4`], [2.5, `${f} * hp - 4`], [0, `${f} * hp - 7`]];
  return [[2, 1], ['0.24 * t', 1], ['0.24 * t', 9], ['0.76 * t', 9], ['0.76 * t', 1], ['t - 2', 1], ['t', 3], ['t', 'hp - 3'], ['t - 2', 'hp - 1'], ['0.72 * t', 'hp - 1'], ['0.72 * t', 'hp + 6'], ['0.28 * t', 'hp + 6'], ['0.28 * t', 'hp - 1'], [2, 'hp - 1'], [0, 'hp - 3'], ...[0.75, 0.5, 0.25].flatMap(groove), [0, 3]];
})();
const HINGES = 'max(2, round(b / 900) + 1)';
const PANES = 'max(2, round(b / 750))';
const LIGHTS = '(min(n, max(1, round(1600 / hp + 0.5))) - 0.5) * hp';
const pane = (id, y, t, paint, less = 0) => [facing(id, [rounded(`(b / ${PANES} - 190 - ${2 * less})`, `(hp - 200 - ${2 * less})`, 30 - less / 2), ...(less ? [] : [rounded(`(b / ${PANES} - 238)`, '(hp - 248)', 18)])], y, t, paint)];
const SPRING = (() => { const coils = range(33); return [[0, 12], ...coils.flatMap((i) => [[`${mm(i / 33)} * min(0.3 * b, 900)`, 27], [`${mm((i + 0.5) / 33)} * min(0.3 * b, 900)`, 33]]), ['min(0.3 * b, 900)', 27], ['min(0.3 * b, 900)', 12]]; })();
const sectional = renewed('sectionaaldeur', [
  set('panelen', { countZ: 'n', stepZ: 'hp' }, sideways('paneel', [PANEL], '-b / 2 - 7', 'b + 14', 'bluesheet'), both((s, i) => box(`eindkap-${i + 1}`, s > 0 ? ['b / 2 + 7', 'b / 2 + 10'] : ['-b / 2 - 10', '-b / 2 - 7'], [1, 't - 0.5'], [2, 'hp - 2'], 'zinc'))),
  box('onderrubber', ['-b / 2 - 9', 'b / 2 + 9'], [-1, 't + 1'], [0, 16], 'rubber'), box('onderprofiel', ['-b / 2 - 9.5', 'b / 2 + 9.5'], [-2, 't + 2'], [16, 34], 'alu'), box('bovenrubber', ['-b / 2 - 5', 'b / 2 + 5'], ['0.2 * t', '0.8 * t'], ['n * hp - 0.5', 'n * hp + 22'], 'rubber'),
  // Hinges behind every joint, and rollers in the rails at both ends.
  set('scharnieren', { countX: HINGES, stepX: `(b - 220) / (${HINGES} - 1)`, dx: '110 - b / 2', countZ: 'n - 1', stepZ: 'hp', dz: 'hp', dy: 't' }, box('scharnierblad', [-32, 32], [-0.5, 3], [-55, 55], 'zinc'), set('scharnieras', { countX: 1 }, bar('scharnierpen', [[-34, 0], [34, 0]], 13, 'zinc', { dy: 6 })), both((s, i) => [-38, 38].map((z, k) => button(`scharnierschroef-${2 * i + k + 1}`, [s * 18, 2.5, z], 6, 4, 'steel', true)))),
  both((s, i) => set(`rollen-${i + 1}`, { dx: `${s} * b / 2`, dy: YR, swing: s > 0 ? 0 : 180 }, set(`rolrij-${i + 1}`, { countZ: 'n + 1', stepZ: '(n * hp - 130) / n', dz: 70 }, bar(`rolas-${i + 1}`, [[-70, 0], [30, 0]], 11, 'zinc'), node(`looprol-${i + 1}`, 'turn', { section: [[19, 0], [19, 19], [21, 22], [33, 22], [35, 19], [35, 0]] }, { material: 'white' })))),
  both((s, i) => set(`rolhouders-${i + 1}`, { countZ: 'n + 1', stepZ: '(n * hp - 130) / n', dz: 70 }, box(`rolhouder-${i + 1}`, [`${s} * (b / 2 - 40) - 26`, `${s} * (b / 2 - 40) + 26`], ['t - 0.5', `${YR} + 9`], [-10, 10], 'zinc'), box(`rolplaat-${i + 1}`, [`${s} * (b / 2 - 40) - 30`, `${s} * (b / 2 - 40) + 30`], ['t - 0.5', 't + 2.5'], [-42, 42], 'zinc'))),
  both((s, i) => { const out = (a, l) => [s > 0 ? `b / 2 + ${a}` : `-b / 2 - ${a + l}`, l]; return [sideways(`rail-${i + 1}`, [rail(-26, 26)], ...out(46.5, 2.5), 'zinc'), sideways(`railflens-${2 * i + 1}`, [rail(-28, -25.5)], ...out(14, 35), 'zinc'), sideways(`railflens-${2 * i + 2}`, [rail(25.5, 28)], ...out(14, 35), 'zinc'),
    upright(`stelhoek-${i + 1}`, [[[49, 0], [94, 0], [94, 3], [52, 3], [52, `${YR} + 18`], [49, `${YR} + 18`]].map(([x, y]) => [`${s} * (b / 2 + ${x})`, y])], 0, 'h - 130', 'zinc'),
    set(`hoekbouten-${i + 1}`, { countZ: 'max(2, round(h / 700))', stepZ: '(h - 400) / (max(2, round(h / 700)) - 1)', dz: 120 }, node(`hoekbout-${i + 1}`, 'turn', { section: [[0, 0], [8, 0], [8, 9], [0, 9]], sides: 6, dx: `${s} * (b / 2 + 75)`, dy: 2.5, swing: 90 }, { material: 'steel' }))]; }),
  // The shaft above the opening, with its springs, and the drums that wind up the cables.
  bar('as', [['-b / 2 - 75', 'h + 235'], ['b / 2 + 75', 'h + 235']], 26, 'steel', { dy: 95 }),
  both((s, i) => { const x = `${s} * (b / 2 + 60)`; return [box(`lagerplaat-${i + 1}`, [`${x} - 4`, `${x} + 4`], [0, 150], ['h + 140', 'h + 300'], 'zinc'), box(`lagervoet-${i + 1}`, [`${x} - 40`, `${x} + 40`], [-0.5, 4], ['h + 130', 'h + 310'], 'zinc'), node(`trommel-${i + 1}`, 'turn', { section: [[-34, 13], [-34, 40], [-30, 68], [-26, 68], [-24, 58], [22, 58], [24, 68], [28, 68], [28, 13]], dx: `${s} * (b / 2 - 8)`, dy: 95, dz: 'h + 235', swing: s > 0 ? 0 : 180 }, { material: 'alu' }), box(`kabelvoet-${i + 1}`, [`${s} * (b / 2 + 13) - 4`, `${s} * (b / 2 + 13) + 4`], [18, 't + 4'], [36, 96], 'zinc')]; }),
  rods('kabel', both((s) => [[`${s} * (b / 2 + 12.5)`, 36, 90], [`${s} * (b / 2 + 12.5)`, 36, 'h + 235']]), 4, 'steel', 6),
  box('middenplaat', [-4, 4], [0, 150], ['h + 185', 'h + 285'], 'zinc'), box('middenvoet', [-45, 45], [-0.5, 4], ['h + 175', 'h + 295'], 'zinc'),
  both((s, i) => set(`veerplaats-${i + 1}`, { dy: 95, dz: 'h + 235', swing: s > 0 ? 0 : 180, dx: `${s} * 4` }, node(`torsieveer-${i + 1}`, 'turn', { section: SPRING }, { material: 'dark' }), node(`veerkop-${i + 1}`, 'turn', { section: [[-22, 13], [-22, 42], [0, 42], [0, 34], [24, 34], [24, 13]], dx: 'min(0.3 * b, 900)' }, { material: 'alu' }))),
  // The far end of the rails hangs on the ceiling.
  box('koppelbalk', ['-b / 2 - 49', 'b / 2 + 49'], ['lr - 60', 'lr - 20'], [`${ZT} + 28`, `${ZT} + 58`], 'zinc'), both((s, i) => box(`ophangstrip-${i + 1}`, [`${s} * (b / 2 + 25) - 16`, `${s} * (b / 2 + 25) + 16`], ['lr - 63', 'lr - 60'], [`${ZT} + 30`, 'h + 330'], 'zinc')), both((s, i) => box(`stootblok-${i + 1}`, [`${s} * (b / 2 + 31) - 14`, `${s} * (b / 2 + 31) + 14`], ['lr - 70', 'lr - 1'], [`${ZT} - 20`, `${ZT} + 20`], 'rubber')),
  when('vensters', 'gl', set('vensterrij', { countX: PANES, stepX: `b / ${PANES}`, dx: `b / ${PANES} / 2 - b / 2`, dz: LIGHTS }, pane('vensterlijst', -6, 7, 'dark'), pane('vensterruit', -4.5, 5, 'pane', 20), pane('vensterlijst-binnen', 't - 1', 7, 'dark'), pane('vensterruit-binnen', 't - 0.5', 2, 'pane', 20))),
  facing('greepkom', [rounded(170, 70, 14).map(([x, z]) => [x, `0.75 * hp + ${z}`])], -4, 5, 'dark'), facing('greep', [rounded(130, 14, 6).map(([x, z]) => [x, `0.75 * hp + 16 + ${z}`])], -9, 6, 'black'),
  when('aandrijving', 'mo', set('motorplaats', { dx: 'b / 2 + 80', dy: 95, dz: 'h + 235' }, soft('tandwielkast', 90, [70, -70], [-85, 65], 'orange', { n: 7, e: 6, x: 35 }), post('motor', [[-330, 0], [-330, 48], [-322, 58], [-300, 60], ...range(9).flatMap((i) => [[-290 + i * 20, 60], [-288 + i * 20, 66], [-282 + i * 20, 66], [-280 + i * 20, 60]]), [-104, 60], [-84, 50], [-84, 0]], 'grey', { dx: 35 }), box('klemmenkast', [-12, 82], [-105, -52], [-240, -130], 'dark'), knob('kettingwiel', [[60, 0], [60, 50], [66, 58], [72, 50], [78, 58], [84, 50], [84, 0]], 'dark', { dx: 35 })),
    rods('handketting', [...both((s) => [[`b / 2 + 115 + ${s * 52}`, 167, LOOP], [`b / 2 + 115 + ${s * 52}`, 167, 'h + 235']]), [['b / 2 + 63', 167, LOOP], ['b / 2 + 167', 167, LOOP]]], 8, 'steel', 6)),
], { parameters: [yes('gl', 'gl', 'Vensters in een paneel', 'Windows in a panel'), yes('mo', 'mo', 'Motor met handketting', 'Motor with a hand chain')], types: [[2500, 2500, 500, 5], [3000, 3000, 500, 6], [3500, 3500, 500, 7], [4000, 4000, 500, 8], [4000, 4500, 500, 9], [5000, 5000, 500, 10]].map(([b, h, hp, n]) => type(`Sectionaaldeur ${b} x ${h}`, `Sectional overhead door ${b} x ${h}`, { b, h, hp, n }, [`${b}x${h}`, 'overheaddeur', 'bedrijfsdeur', 'garagedeur'], `${b}x${h}`)),
  note: `${SHAPE} De deur is dicht getekend; buiten is -y. De bocht van de rail, de veren, de as en de motor zijn een voorbeeld. ${ADDED}` });

const PIECES = 'max(2, round(h / 100))';
const PITCH = `(h / ${PIECES})`;
const HANGING = `max(2, ${PIECES} - round(min(op, h - 250) / ${PITCH}))`;
const FOOT = `(h - ${HANGING} * ${PITCH})`;
const [YC, ZC] = ['(25 - d / 2)', '(h + 60 + d / 2)'];
const curve = range(9).map((i) => i / 8).map((t) => [-5 - 15 * Math.sin(Math.PI * t), t]);
const HOOD = (e) => [[25, `h + 60 - ${e}`], [25, `h + 60 + d + ${e}`], [`25 - 0.72 * d`, `h + 60 + d + ${e}`], [`25 - d - ${e}`, 'h + 60 + 0.72 * d'], [`25 - d - ${e}`, 'h + 60 + 0.28 * d'], [`25 - 0.72 * d`, `h + 60 - ${e}`]];
const rolling = renewed('roldeur', [
  // Curved slats that turn in each other's hook, one more than the opening so that they run into the casing.
  set('lamellen', { countZ: `${HANGING} + 1`, stepZ: PITCH, dz: FOOT }, sideways('lamel', [[...curve.map(([y, t]) => [mm(y), `${mm(t)} * ${PITCH}`]), ...curve.map(([y, t]) => [mm(y + 2.5), `${mm(t)} * ${PITCH}`]).reverse()]], '-b / 2 - 45', 'b + 90', 'zinc'), sideways('haak', [arc([-4, 6], 6, 0, 324, 9)], '-b / 2 - 44', 'b + 88', 'zinc')),
  sideways('onderbalk', [[[-24, 22], [4, 22], [4, 60], [-2, 78], [-16, 78], [-24, 60]].map(([y, z]) => [y, `${FOOT} + ${z}`])], '-b / 2 - 42', 'b + 84', 'alu'), sideways('onderrubber', [[[-22, 23], [-22, 8], [-16, 0], [-4, 0], [2, 8], [2, 23]].map(([y, z]) => [y, `${FOOT} + ${z}`])], '-b / 2 - 40', 'b + 80', 'rubber'),
  both((s, i) => upright(`geleider-${i + 1}`, [[[0, -45], [70, -45], [70, 19], [110, 19], [110, 25], [0, 25], [0, 21], [64, 21], [64, -40], [0, -40]].map(([x, y]) => [`${s} * (b / 2 + ${x})`, y])], 0, 'h + 60', 'zinc')),
  both((s, i) => [[-40.5, -27], [6, 21.5]].map((y, k) => box(`geleiderborstel-${2 * i + k + 1}`, [`${s} * (b / 2 + 7) - 4`, `${s} * (b / 2 + 7) + 4`], y, [1, 'h + 59'], 'black'))),
  both((s, i) => set(`geleiderbouten-${i + 1}`, { countZ: 'max(2, round(h / 600) + 1)', stepZ: '(h - 200) / max(1, round(h / 600))', dz: 100, dx: `${s} * (b / 2 + 92)`, dy: 19.5, swing: -90 }, node(`bout-${i + 1}`, 'turn', { section: [[0, 0], [9, 0], [10, 9], [0, 9]], sides: 6 }, { material: 'steel' }), node(`ring-${i + 1}`, 'turn', { section: [[0, 0], [2.5, 0], [2.5, 13], [0, 13]] }, { material: 'steel' }))),
  // The casing round the roll, or the open roll between its end plates.
  both((s, i) => sideways(`kopplaat-${i + 1}`, [HOOD(4)], s > 0 ? 'b / 2 + 104' : '-b / 2 - 110', 6, 'zinc')),
  when('kastdeel', 'kp', sideways('kast', [HOOD(0)], '-b / 2 - 104', 'b + 208', 'zinc'), set('kastnaden', { countX: 'max(1, round(b / 1200) - 1)', stepX: 'b / max(2, round(b / 1200))', dx: '-b / 2 + b / max(2, round(b / 1200))' }, sideways('kastnaad', [HOOD(1.5)], -20, 40, 'zinc'))),
  when('roldeel', 'if(kp, false, true)', node('rol', 'turn', { section: [['-b / 2 - 45', 60], ['-b / 2 - 45', '0.42 * d'], ['b / 2 + 45', '0.42 * d'], ['b / 2 + 45', 60]], sides: 18, dy: YC, dz: ZC }, { material: 'zinc' }), bar('rolas', [['-b / 2 - 105', 0], ['b / 2 + 105', 0]], 121, 'dark', { dy: YC, dz: ZC })),
  set('motorplaats', { dx: 'b / 2 + 110', dy: YC, dz: ZC }, soft('tandwielkast', 62, [92, -92], [-105, 105], 'orange', { n: 7, e: 6, x: 31 }), node('motor', 'turn', { section: [[58, 0], [58, 72], [66, 74], ...range(6).flatMap((i) => [[70 + 9 * i, 74], [71 + 9 * i, 80], [75 + 9 * i, 80], [76 + 9 * i, 74]]), [126, 74], [140, 66], [148, 50], [148, 0]] }, { material: 'grey' }), box('klemmenkast', [66, 136], [-55, 55], [70, 112], 'dark'),
    node('kettingwiel', 'turn', { section: [[10, 0], [10, 44], [15, 52], [20, 44], [20, 0]], dy: -100, swing: 90 }, { material: 'dark' })),
  rods('handketting', [...both((s) => [[`b / 2 + 110 + ${s * 47}`, `${YC} - 85`, LOOP], [`b / 2 + 110 + ${s * 47}`, `${YC} - 85`, ZC]]), [['b / 2 + 63', `${YC} - 85`, LOOP], ['b / 2 + 157', `${YC} - 85`, LOOP]]], 8, 'steel', 6),
], { parameters: [wide('op', 'o_p', 'Hoogte van de opening onder de deur', 'Height of the gap under the door', 0, 0, 10000), yes('kp', 'kp', 'Kast om de rol', 'Casing round the roll')], types: [[2500, 2500, 400], [3000, 3500, 420], [3500, 3500, 420], [4000, 4500, 470], [6000, 5000, 550]].map(([b, h, d]) => type(`Roldeur ${b} x ${h}`, `Roller shutter door ${b} x ${h}`, { b, h, d }, [`${b}x${h}`, 'rolpoort', 'bedrijfsdeur'], `${b}x${h}`)),
  note: `${SHAPE} De muur is y = 25. De lamellen, de motor en de handketting zijn een voorbeeld. ${ADDED}` });

export const FAMILIES = tidy([...WINDOWS, barred, FIXED, subframe, flatWindow, pyramid, roofWindow, blind, shutter, sectional, rolling]);
/** The English of the notes, sentence by sentence. */
export const ENGLISH = {
  'Een algemene vorm; de vorm van een echt product wijkt af.': 'A general shape; the shape of a real product differs.',
  'De toegevoegde maten zijn een eigen voorbeeld.': 'The added sizes are an example of our own.',
  'De maten zijn een eigen voorbeeld.': 'The sizes are an example of our own.',
  'Het schuivende deel ligt aan de kant van -y en schuift naar links.': 'The sliding part is on the side of -y and slides to the left.',
  'Buiten is y = 0; de vleugel gaat naar binnen open.': 'The outside is y = 0; the sash opens inwards.',
  'Bij kiepen staat hij tien graden schuin.': 'Tilted it leans over by ten degrees.',
  'Buiten is -y.': 'The outside is -y.',
  'De roeden dragen dubbel glas van 16 mm; bij veel ruiten in een klein raam worden ze smaller getekend.': 'The bars carry double glass of 16 mm; with many panes in a small window they are drawn narrower.',
  'Buiten is y = 0.': 'The outside is y = 0.',
  'De sponning is niet uit het hout gehaald: het glas zit tussen losse latten.': 'The rebate is not taken out of the timber: the glass sits between loose beads.',
  'De dagmaten, de diepten, de ankers en de schroeven zijn voorbeelden.': 'The clear sizes, the depths, the anchors and the screws are examples.',
  'b en l zijn de maten van de opening.': 'b and l are the sizes of the opening.',
  'Het raam scharniert aan de kant van +y.': 'The window is hinged on the side of +y.',
  'Met roeden is de piramide van glas; zonder roeden is hij van kunststof uit één stuk.': 'With bars the pyramid is made of glass; without bars it is plastic in one piece.',
  'Het raam ligt in het vlak van het dak: +y is de kant van de nok.': 'The window lies in the plane of the roof: +y is the side of the ridge.',
  'De vleugel tuimelt om zijn midden.': 'The sash turns about its middle.',
  'De gootstukken steken 130 mm buiten het kozijn.': 'The flashing reaches 130 mm outside the frame.',
  'De muur is y = 0.': 'The wall is y = 0.',
  'De stand van het doek is een voorbeeld; het zakt niet lager dan de geleiders.': 'The position of the fabric is an example; it does not go lower than the guides.',
  'De lamellen zijn een voorbeeld; de motor zit in de as en is niet te zien.': 'The slats are an example; the motor is inside the shaft and cannot be seen.',
  'De deur is dicht getekend; buiten is -y.': 'The door is drawn shut; the outside is -y.',
  'De bocht van de rail, de veren, de as en de motor zijn een voorbeeld.': 'The bend of the rail, the springs, the shaft and the motor are an example.',
  'De muur is y = 25.': 'The wall is y = 25.',
  'De lamellen, de motor en de handketting zijn een voorbeeld.': 'The slats, the motor and the hand chain are an example.',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-renew-openings.mjs')) writeFamilies(FAMILIES);
