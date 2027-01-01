// Shapes for machines on a building site: bodywork, wheels, cabs, hydraulics and lattice work.
// A machine drives along x, its left side is +y and the ground is z = 0; sizes are in mm.
// Parts take a paint instead of a material; `painted` turns that into a material and a colour.
import { node } from './import-library-parts.mjs';
import { facing, sideways, upright } from './shapes.mjs';

export const PAINTS = {
  yellow: ['staal', 0.95, 0.68, 0.04, 0.68, 'lak-machinegeel'], orange: ['staal', 0.93, 0.38, 0.05, 0.65, 'lak-oranje'], red: ['staal', 0.72, 0.09, 0.07, 0.65, 'lak-signaalrood'], blue: ['staal', 0.08, 0.25, 0.5, 0.65, 'lak-donkerblauw'], white: ['staal', 0.9, 0.91, 0.9, 0.65, 'lak-wit'], green: ['staal', 0.18, 0.42, 0.24, 0.6, 'lak-donkergroen'],
  grey: ['staal', 0.36, 0.38, 0.4, 0.55, 'lak-middengrijs'], light: ['staal', 0.66, 0.68, 0.7, 0.6, 'lak-lichtgrijs'], dark: ['staal', 0.13, 0.14, 0.15, 0.45, 'lak-zwart'], chrome: ['staal-rvs', 0.82, 0.84, 0.86, 0.85, 'chroom'], zinc: ['staal-thermisch-verzinkt', 0.7, 0.72, 0.73, 0.6, 'staal-thermisch-verzinkt'],
  rubber: ['epdm', 0.05, 0.05, 0.055, 0.15, 'rubber'], hose: ['epdm', 0.07, 0.07, 0.075, 0.4, 'rubber'], pane: ['glas', 0.1, 0.16, 0.2, 0.92], lamp: ['glas', 0.95, 0.95, 0.9, 0.88, 'lampglas-helder'], amber: ['generiek', 0.96, 0.45, 0.03, 0.8, 'lampglas-amber'], signal: ['generiek', 0.75, 0.04, 0.04, 0.75, 'lampglas-rood'],
  rope: ['staal', 0.3, 0.3, 0.31, 0.5, 'staalkabel'], ballast: ['beton-prefab', 0.55, 0.55, 0.53, 0.15, 'beton-prefab'], plate: ['metaal-aluminium', 0.93, 0.7, 0.05, 0.6, 'aluminium-geanodiseerd'], alu: ['metaal-aluminium', 0.75, 0.77, 0.79, 0.65, 'aluminium-geanodiseerd'], wood: ['hout-plaatmateriaal-multiplex', 0.42, 0.27, 0.16, 0.4, 'hout-plaatmateriaal-multiplex'], timber: ['hout-vuren', 0.78, 0.6, 0.38, 0.3, 'hout-vuren'],
  // Glass that shows what is behind it, a seat, tread plate, stripes that warn, counterweight and planks.
  glass: ['glas', 0.2, 0.27, 0.3, 1, 'glas-grijs'], seat: ['textiel', 0.16, 0.17, 0.19, 0.08, 'textiel'], tread: ['staal', 0.42, 0.44, 0.46, 0.4, 'tranenplaat-staal'], warn: ['staal', 0.95, 0.74, 0.04, 0.35, 'waarschuwing-geel-zwart'], hazard: ['staal', 0.78, 0.06, 0.05, 0.35, 'waarschuwing-rood-wit'],
  weight: ['staal', 0.2, 0.21, 0.22, 0.45, 'lak-antraciet'], plank: ['hout-loof', 0.45, 0.31, 0.2, 0.2, 'hout-loof'],
};
const SHAPELESS = ['outline@1', 'typeProfile@1', 'circle@1', 'rectangle@1', 'place@1', 'pose@1'];

const shorter = (n) => String(Math.abs(n) < 1 && Math.abs(n) >= 0.0001 ? Number(n.toPrecision(4)) : Math.round(n * 100) / 100);
/** A formula without the noise of worked-out numbers; a factor below one keeps four digits, for it is often times a large size. */
const tidy = (v) => String(v).replace(/(?<![\w.])\d+(\.\d+)?(e[-+]?\d+)?/g, (n) => (/\.\d{3,}|e/.test(n) ? shorter(Number(n)) : n));
const tidied = (i) => ({ ...i, ...(i.expression === undefined ? {} : { expression: tidy(i.expression) }), ...(i.loops ? { loops: i.loops.map((l) => l.map(({ x, y }) => ({ x: tidy(x), y: tidy(y) }))) } : {}) });

/** The nodes with real materials, and the colour of each part. */
export function painted(...parts) {
  const nodes = parts.flat(9).filter(Boolean).map((n) => ({ ...n, inputs: n.inputs.map(tidied) }));
  const paints = new Map();
  const made = nodes.map((n) => {
    const paint = n.inputs.find((i) => i.name === 'material')?.text;
    if (!PAINTS[paint]) return n;
    paints.set(n.id, paint);
    return { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: PAINTS[paint][0] } : i)) };
  });
  const bases = new Map();
  for (const [id, paint] of paints) { const base = id.replace(/-\d+$/, ''); bases.set(base, (bases.get(base) ?? new Set()).add(paint)); }
  const lattices = new Set(nodes.filter((n) => n.type === 'lattice@1').map((n) => n.id));
  const colours = Object.fromEntries([...paints].map(([id, paint]) => { const base = id.replace(/-\d+$/, ''); return [bases.get(base).size > 1 || lattices.has(id) ? id : base, PAINTS[paint].slice(1)]; }));
  return { nodes: made, colours };
}

/** A place that parts can stand in, see the node `pose`; `within` is the pose it stands in itself. */
export const pose = (id, values = {}, within, at) => {
  const made = node(id, 'pose', values);
  if (at) made.inputs.push({ name: 'at', loops: [at.map(([x, y]) => ({ x: String(x), y: String(y) }))] });
  if (within) made.inputs.push({ name: 'pose', from: `${within}.pose` });
  return made;
};
/** The parts put in a pose; what already stands in one stays there. */
export const on = (place, ...parts) => parts.flat(9).filter(Boolean).map((n) => (SHAPELESS.includes(n.type) && n.type !== 'pose@1') || n.inputs.some((i) => i.name === 'pose') ? n : { ...n, inputs: [...n.inputs, { name: 'pose', from: `${place}.pose` }] });

/** Corners rounded with radius r, or with the third number of a corner. */
export function eased(corners, r = 0) {
  return corners.flatMap(([x, y, own = r], i) => {
    if (!own) return [[x, y]];
    const [p, q] = [corners.at(i - 1), corners[(i + 1) % corners.length]];
    const way = ([a, b]) => { const l = Math.hypot(a - x, b - y); return [(a - x) / l, (b - y) / l, l]; };
    const [u, v] = [way(p), way(q)];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    const back = Math.min(own / Math.tan(half), 0.48 * u[2], 0.48 * v[2]);
    const [a, b] = [u, v].map((w) => [x + w[0] * back, y + w[1] * back]);
    // Points on a curve that touches both sides, close enough to an arc for sheet metal.
    return [0, 0.25, 0.5, 0.75, 1].map((t) => [0, 1].map((k) => Math.round(10 * ((1 - t) ** 2 * a[k] + 2 * t * (1 - t) * [x, y][k] + t * t * b[k])) / 10));
  });
}
/** Seen from the side, corners in x and z, from y0 to y1. */
export const side = (id, corners, y0, y1, paint, r = 0) => facing(id, [r || corners.some((c) => c[2]) ? eased(corners, r) : corners], y0, `(${y1}) - (${y0})`, paint);
/** Seen from above, corners in x and y, from z0 to z1. */
export const plan = (id, corners, z0, z1, paint, r = 0) => upright(id, [r || corners.some((c) => c[2]) ? eased(corners, r) : corners], z0, `(${z1}) - (${z0})`, paint);
/** Seen from behind, corners in y and z, from x0 to x1. */
export const across = (id, corners, x0, x1, paint, r = 0) => sideways(id, [r || corners.some((c) => c[2]) ? eased(corners, r) : corners], x0, `(${x1}) - (${x0})`, paint);
export const block = (id, [x0, x1], [y0, y1], [z0, z1], paint, r = 0) => (r ? side(id, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, paint, r) : node(id, 'box', { x0, x1, y0, y1, z0, z1 }, { material: paint }));
/** Something round about an axis, its half section as places along the axis and radii. */
export const round = (id, axis, section, paint, [dx, dy, dz] = [0, 0, 0]) => (axis === 'z' ? node(id, 'turnUp', { section, dx, dy, dz }, { material: paint }) : node(id, 'turn', { section, dx, dy, dz }, { material: paint, ...(axis === 'y' ? { axis } : {}) }));
/** A plain round bar with eased edges. */
export const disc = (id, axis, d, from, to, paint, at, ease = 0) => round(id, axis, ease ? [[from, 0], [to, 0], [to, d / 2 - ease], [to - ease, d / 2], [from + ease, d / 2], [from, d / 2 - ease]] : [[from, 0], [to, 0], [to, `(${d}) / 2`], [from, `(${d}) / 2`]], paint, at);
/** Straight bars between points in space. */
export const rods = (id, lines, d, paint, sides) => ({ id, type: 'rods@1', inputs: [{ name: 'lines', loops: lines.map(([a, b]) => a.map((v, i) => ({ x: String(v), y: String(b[i]) }))) }, { name: 'd', expression: String(d) }, ...(sides ? [{ name: 'sides', expression: String(sides) }] : []), { name: 'material', text: paint }] });
export const line = (...points) => points.slice(1).map((p, i) => [points[i], p]);
export const ringed = (...points) => line(...points, points[0]);
export const lattice = (id, form, sizes, paint) => node(id, 'lattice', sizes, { material: paint, form });
export const both = (f) => [1, -1].map(f);

/** A wheel of d x w at the end of an axle, its outer face to +y; `nuts` round its hub. */
export function wheel(id, d, w, { rim = 0.56, nuts = 10, tread = 40, paint = 'light' } = {}) {
  const [R, r] = [d / 2, (d * rim) / 2];
  const smooth = (n) => ({ ...n, inputs: [...n.inputs, { name: 'sides', expression: '40' }] });
  const groove = [-0.28, 0, 0.28].flatMap((g) => [[g * w - 9, R], [g * w - 7, R - 16], [g * w + 7, R - 16], [g * w + 9, R]]);
  const lugs = Array.from({ length: tread }, (_, i) => (2 * Math.PI * i) / tread).flatMap((a) => both((s) => [[(R - 6) * Math.cos(a), s * 0.33 * w, (R - 6) * Math.sin(a)], [(R - 9) * Math.cos(a + 0.05), s * 0.5 * w, (R - 9) * Math.sin(a + 0.05)]]));
  return [
    smooth(round(`${id}-band`, 'y', [[-0.4 * w, r], [-0.5 * w, r + 0.35 * (R - r)], [-0.5 * w, R - 45], [-0.42 * w, R - 8], [-0.4 * w, R], ...groove, [0.4 * w, R], [0.42 * w, R - 8], [0.5 * w, R - 45], [0.5 * w, r + 0.35 * (R - r)], [0.4 * w, r]], 'rubber')),
    tread ? rods(`${id}-profiel`, lugs, 26, 'rubber', 4) : null,
    smooth(round(`${id}-velg`, 'y', [[-0.4 * w, 0], [0.1 * w, 0], [0.1 * w, 0.52 * r], [0.2 * w, 0.62 * r], [0.2 * w, 0.8 * r], [0.38 * w, 0.92 * r], [0.43 * w, r + 12], [0.4 * w, r + 12], [0.36 * w, r], [-0.4 * w, r]], paint)),
    smooth(round(`${id}-naaf`, 'y', [[0.1 * w, 0], [0.36 * w, 0], [0.36 * w, 0.18 * r], [0.33 * w, 0.24 * r], [0.16 * w, 0.27 * r], [0.16 * w, 0.4 * r], [0.1 * w, 0.4 * r]], 'grey')),
    rods(`${id}-moer`, Array.from({ length: nuts }, (_, i) => (2 * Math.PI * i) / nuts).map((a) => [[0.48 * r * Math.cos(a), 0.09 * w, 0.48 * r * Math.sin(a)], [0.48 * r * Math.cos(a), 0.2 * w, 0.48 * r * Math.sin(a)]]), 30, 'dark', 6),
  ].filter(Boolean);
}
/** The same wheel on both sides of each axle; `track` is the distance between the middles. */
export function axles(id, places, track, d, w, more, within) {
  const [left, right] = [`${id}-links`, `${id}-rechts`];
  return [pose(left, { dz: d / 2 }, within, places.map((x) => [x, track / 2])), pose(right, { dz: d / 2, swing: 180 }, within, places.map((x) => [-x, track / 2])),
    on(left, wheel(`${id}-l`, d, w, more)), on(right, wheel(`${id}-r`, d, w, more)),
    (within ? (...p) => on(within, ...p) : (...p) => p)(rods(`${id}-as`, places.map((x) => [[x, -track / 2, d / 2], [x, track / 2, d / 2]]), 150, 'dark'), rods(`${id}-differentieel`, places.map((x) => [[x, -190, d / 2], [x, 190, d / 2]]), 380, 'dark', 12))];
}

/** A skirt along a chassis with an arch over every wheel. */
export function skirt(id, [x0, x1], [z0, z1], places, d, y, t, paint) {
  const [R, zc] = [d / 2 + 85, d / 2];
  const from = Math.asin((z0 - zc) / R);
  const arch = (x) => Array.from({ length: 13 }, (_, i) => from + ((Math.PI - 2 * from) * (12 - i)) / 12).map((a) => [Math.round(x + R * Math.cos(a)), Math.round(zc + R * Math.sin(a))]);
  const under = [...places].sort((a, b) => a - b).flatMap(arch).filter(([x]) => x > x0 + 20 && x < x1 - 20);
  return both((s) => facing(`${id}-${s > 0 ? 1 : 2}`, [[[x0, z0], ...under, [x1, z0], [x1, z1], [x0, z1]]], s > 0 ? y - t : -y, t, paint));
}

/** The cab of a lorry: its front at x, w wide, from z0 to z1. */
export function lorryCab(x, w, z0, z1, depth, paint, { cut = 0, sill = z0 + 0.5 * (z1 - z0) } = {}) {
  const [back, half] = [x - depth, w / 2];
  const at = (t, out = 0) => [x - 70 - t * 430 + out, sill + t * (z1 - 130 - sill)];
  const raised = z0 + cut;
  const glass = (a, b, p, q) => [at(a, 4), at(b, 4), at(b, -30), at(a, -30)].map(([u, v]) => [Math.round(u + p), Math.round(v + q)]);
  const window = [[x - 260, sill + 40, 50], [x - 560, z1 - 200, 60], [x - 1130, z1 - 200, 50], [x - 1130, sill + 40, 50]];
  const door = [[x - 190, z0 + 330], [x - 190, sill], [x - 530, z1 - 140], [x - 1190, z1 - 140], [x - 1190, z0 + 330]];
  return [
    side('cabine', [[back, raised, 40], ...(cut ? [[x - 1250, raised, 30], [x - 1250, z0, 30]] : []), [x - 60, z0, 60], [x, z0 + 180, 60], [x, sill - 90, 60], [x - 70, sill, 30], [x - 500, z1 - 130, 60], [x - 640, z1, 120], [back, z1 - 40, 120]], -half, half, paint),
    side('cabine-bumper', [[x - 700, z0 - 60, 30], [x + 40, z0 - 60, 70], [x + 60, z0 + 210, 40], [x - 90, z0 + 230, 20], [x - 700, z0 + 120, 20]], 12 - half - 12, half, 'dark'),
    side('cabine-voorruit', glass(0.04, 0.97, 0, 0), 110 - half, half - 110, 'pane'),
    both((s, i) => side(`cabine-zijruit-${i + 1}`, window, s > 0 ? half - 1 : -half - 5, s > 0 ? half + 5 : 1 - half, 'pane')),
    rods('cabine-deur', both((s) => ringed(...door.map(([u, v]) => [u, s * half, v]))).flat(), 14, 'dark'),
    rods('cabine-greep', both((s) => [[x - 1130, s * (half + 22), sill - 90], [x - 980, s * (half + 22), sill - 90]]), 26, 'dark'),
    rods('cabine-wisser', [[-0.55, -0.05], [0.12, 0.62]].map(([a, b]) => [[at(0.06, 22)[0], a * half, at(0.06, 22)[1]], [at(0.12, 26)[0], b * half, at(0.12, 26)[1]]]), 20, 'dark'),
    rods('cabine-spiegelarm', both((s) => [[[x - 330, s * half, z1 - 190], [x - 120, s * (half + 190), z1 - 230]], [[x - 330, s * half, sill + 60], [x - 120, s * (half + 190), sill + 120]]]).flat(), 26, 'dark'),
    both((s, i) => side(`cabine-spiegel-${i + 1}`, [[x - 170, sill + 90, 30], [x - 80, sill + 90, 30], [x - 80, z1 - 200, 30], [x - 170, z1 - 200, 30]], s > 0 ? half + 95 : -half - 315, s > 0 ? half + 315 : -half - 95, 'dark')),
    rods('cabine-grille', Array.from({ length: 5 }, (_, i) => [[x + 4, -0.42 * w, z0 + 330 + i * 62], [x + 4, 0.42 * w, z0 + 330 + i * 62]]), 24, 'dark', 4),
    both((s, i) => block(`cabine-koplamp-${i + 1}`, [x + 20, x + 66], [s * (half - 260) - 170, s * (half - 260) + 170], [z0 + 20, z0 + 160], 'lamp')),
    both((s, i) => block(`cabine-knipperlicht-${i + 1}`, [x - 30, x + 58], [s * (half - 45) - 40, s * (half - 45) + 44], [z0 + 40, z0 + 150], 'amber')),
    block('cabine-kenteken', [x + 58, x + 68], [-260, 260], [z0 - 10, z0 + 100], 'plate'),
    both((s, i) => block(`cabine-trede-${i + 1}`, [x - 1140, x - 760], [s > 0 ? half - 260 : 20 - half, s > 0 ? half - 20 : 260 - half], [z0 - 150, z0 - 110], 'grey')),
    rods('cabine-tredebeugel', both((s) => [[[x - 1120, s * (half - 60), z0 - 130], [x - 1120, s * (half - 60), z0 + 130]], [[x - 780, s * (half - 60), z0 - 130], [x - 780, s * (half - 60), z0 + 130]]]).flat(), 24, 'grey'),
    side('cabine-zonneklep', [[x - 440, z1 - 110], [x - 300, z1 - 190], [x - 290, z1 - 170], [x - 440, z1 - 70]], 60 - half, half - 60, 'dark'),
    both((s, i) => disc(`cabine-zwaailicht-${i + 1}`, 'z', 150, 0, 130, 'amber', [x - 860, s * (half - 220), z1 - 25], 20)),
  ];
}

/** The cab of a crane driver, its back at x and its middle at y, standing on z. */
export function craneCab(id, x, y, z, w = 900, paint = 'yellow') {
  const outline = [[x, z, 40], [x + 1450, z, 80], [x + 1800, z + 620, 120], [x + 1430, z + 1560, 90], [x + 120, z + 1620, 90], [x, z + 1480, 60]];
  const thin = ([a, b], [c, e], out, t) => { const l = Math.hypot(c - a, e - b); const [nx, nz] = [(e - b) / l, -(c - a) / l]; const q = (p, o, k) => [p[0] + nx * o + ((c - a) / l) * k, p[1] + nz * o + ((e - b) / l) * k]; return [q([a, b], out, 70), q([a, b], out + t, 70), q([c, e], out + t, -90), q([c, e], out, -90)].map((p) => p.map(Math.round)); };
  const [y0, y1] = [y - w / 2, y + w / 2];
  return [
    side(id, outline, y0, y1, paint),
    side(`${id}-voorruit`, thin([x + 1800, z + 620], [x + 1430, z + 1560], -10, 18), y0 + 70, y1 - 70, 'pane'),
    side(`${id}-onderruit`, thin([x + 1450, z], [x + 1800, z + 620], -10, 18), y0 + 90, y1 - 90, 'pane'),
    side(`${id}-dakruit`, thin([x + 1430, z + 1560], [x + 700, z + 1594], -10, 18), y0 + 110, y1 - 110, 'pane'),
    both((s, i) => side(`${id}-zijruit-${i + 1}`, [[x + 760, z + 560, 60], [x + 1640, z + 560, 60], [x + 1370, z + 1440, 60], [x + 760, z + 1470, 60]], s > 0 ? y1 - 1 : y0 - 6, s > 0 ? y1 + 6 : y0 + 1, 'pane')),
    both((s, i) => side(`${id}-achterruit-${i + 1}`, [[x + 110, z + 560, 60], [x + 680, z + 560, 60], [x + 680, z + 1470, 60], [x + 110, z + 1440, 60]], s > 0 ? y1 - 1 : y0 - 6, s > 0 ? y1 + 6 : y0 + 1, 'pane')),
    rods(`${id}-deur`, both((s) => ringed(...[[90, 90], [710, 90], [710, 1520], [90, 1500]].map(([u, v]) => [x + u, s > 0 ? y1 : y0, z + v]))).flat(), 12, 'dark'),
    rods(`${id}-wisser`, [[[x + 1810, y - 40, z + 690], [x + 1590, y + 120, z + 1240]]], 18, 'dark'),
    rods(`${id}-beugel`, [...line([x + 1500, y1 + 40, z + 560], [x + 120, y1 + 40, z + 560]), ...line([x + 1500, y1, z + 560], [x + 1500, y1 + 40, z + 560])], 24, 'dark'),
  ];
}

/** A hydraulic cylinder between two points: the barrel over a part of the way, then the rod. */
export function ram(id, a, b, d, { share = 0.55, paint = 'yellow' } = {}) {
  const at = (t) => a.map((v, i) => `(${v}) + ${t} * ((${b[i]}) - (${v}))`);
  return [rods(`${id}-huis`, [[a, at(share)]], d, paint, 20), rods(`${id}-kop`, [[at(share - 0.03), at(share + 0.01)]], 1.16 * d, 'dark', 20), rods(`${id}-stang`, [[at(share), b]], 0.68 * d, 'chrome', 20)];
}

/** A hook block with n sheaves of d, the axle of its sheaves at z = 0, for `load` in kg. */
export function hookBlock(id, d, n, paint = 'yellow') {
  const w = n * 0.12 * d + 60;
  const plate = [[-0.62 * d, 0.1 * d], [-0.42 * d, 0.6 * d], [0.42 * d, 0.6 * d], [0.62 * d, 0.1 * d], [0.4 * d, -0.95 * d], [-0.4 * d, -0.95 * d]];
  const k = 0.26 * d;
  return [
    both((s, i) => side(`${id}-wang-${i + 1}`, plate.map((p) => [...p, 0.15 * d]), s > 0 ? w / 2 : -w / 2 - 30, s > 0 ? w / 2 + 30 : -w / 2, paint)),
    both((s, i) => side(`${id}-streep-${i + 1}`, [[-0.5 * d, -0.35 * d], [0.3 * d, 0.45 * d], [0.5 * d, 0.35 * d], [-0.44 * d, -0.6 * d]], s > 0 ? w / 2 + 29 : -w / 2 - 33, s > 0 ? w / 2 + 33 : -w / 2 - 29, 'dark')),
    Array.from({ length: n }, (_, i) => { const y = (i - (n - 1) / 2) * 0.12 * d; return round(`${id}-schijf-${i + 1}`, 'y', [[y - 0.05 * d, 0], [y + 0.05 * d, 0], [y + 0.05 * d, d / 2], [y, 0.44 * d], [y - 0.05 * d, d / 2]], 'dark'); }),
    disc(`${id}-as`, 'y', 0.2 * d, -w / 2 - 50, w / 2 + 50, 'grey', [0, 0, 0], 6),
    block(`${id}-traverse`, [-0.34 * d, 0.34 * d], [-w / 2, w / 2], [-0.95 * d, -0.62 * d], 'grey'),
    disc(`${id}-moer`, 'z', 0.34 * d, 0, 0.16 * d, 'grey', [0, 0, -1.1 * d], 6),
    node(`${id}-haak`, 'bar', { path: [[0, -1.02 * d], [0, -1.02 * d - 1.2 * k], [-1.1 * k, -1.02 * d - 2.2 * k], [-1.1 * k, -1.02 * d - 3.6 * k], [1.1 * k, -1.02 * d - 3.6 * k], [1.1 * k, -1.02 * d - 2.3 * k]].map((p) => p.map((v) => Math.round(v))), d: Math.round(0.62 * k), di: 0, r: Math.round(0.72 * k), y: 0, count: 1, step: 0 }, { material: 'dark' }),
    rods(`${id}-klep`, [[[0.15 * k, 0, -1.02 * d - 1.4 * k], [1.0 * k, 0, -1.02 * d - 2.5 * k]]], 22, 'chrome'),
  ];
}
