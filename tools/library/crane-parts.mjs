// The parts of a mobile crane in detail: cabs with glass and seats, a deck of tread plate, outriggers
// that slide out in two stages, a boom of stiff sections, a luffing cylinder that really fits and a
// hook block with as many sheaves as the load asks for. All shapes are our own and general; no part
// is copied from a maker. Sizes in mm; x runs to the front, the left side is +y.
import { node } from './import-library-parts.mjs';
import { across, axles, block, both, disc, line, on, plan, pose, ringed, rods, round, side, skirt } from './machines.mjs';
import { loft, ring } from './shapes.mjs';

const R = Math.round;
/** A smooth body along x, for in a pose that is swung a quarter: rings of height, back, front, width, how square its back and front are, and its middle. */
export const body = (id, rings, paint) => loft(id, rings.map(([z, x0, x1, w, nb = 8, nf = nb, middle = 0]) => ring(z, -x0, -x1, w, nb, nf, middle)), paint);
/** A soft block: eased at its edges. */
export const cushion = (id, [x0, x1], [y0, y1], [z0, z1], paint, { n = 9, e = 14, lean = 0 } = {}) => {
  const [w, m] = [y1 - y0, (y0 + y1) / 2];
  return body(id, [[z0, x0 + e, x1 - e, w - 2 * e, n, n, m], [z0 + e, x0, x1, w, n, n, m], [z1 - e, x0 - lean, x1 - lean, w, n, n, m], [z1, x0 - lean + e, x1 - lean - e, w - 2 * e, n, n, m]], paint);
};
const bolts = (n, r, from, to, start = 0) => Array.from({ length: n }, (_, i) => start + (2 * Math.PI * i) / n).map((t) => [[r * Math.cos(t), r * Math.sin(t), from], [r * Math.cos(t), r * Math.sin(t), to]]);
/** A round lamp that shines along x; `s` is 1 to the front and -1 to the back. */
export const lamp = (id, [x, y, z], d, s = 1, glow = 'lamp') => [disc(`${id}-huis`, 'x', d + 24, s > 0 ? x - 60 : x, s > 0 ? x : x + 60, 'dark', [0, y, z], 10), disc(`${id}-glas`, 'x', d, s > 0 ? x - 4 : x - 12, s > 0 ? x + 12 : x + 4, glow, [0, y, z], 5)];
/** A flashing light on a foot. */
export const beacon = (id, [x, y, z]) => [disc(`${id}-voet`, 'z', 130, z, z + 34, 'dark', [x, y, 0], 6), round(id, 'z', [[z + 34, 0], [z + 160, 0], [z + 160, 34], [z + 146, 52], [z + 34, 56]], 'amber', [x, y, 0])];
/** A chair, its middle at x and y, its seat at z. */
const chair = (id, x, y, z, { arms = false } = {}) => [
  cushion(`${id}-zitting`, [x - 230, x + 270], [y - 240, y + 240], [z - 110, z], 'seat', { e: 30 }),
  cushion(`${id}-rug`, [x - 300, x - 190], [y - 225, y + 225], [z - 20, z + 560], 'seat', { e: 34, lean: 110 }),
  cushion(`${id}-hoofdsteun`, [x - 405, x - 325], [y - 130, y + 130], [z + 580, z + 760], 'seat', { e: 26, lean: 25 }),
  cushion(`${id}-voet`, [x - 150, x + 190], [y - 150, y + 150], [z - 330, z - 112], 'dark', { e: 8 }),
  ...(arms ? both((s, i) => cushion(`${id}-armleuning-${i + 1}`, [x - 160, x + 250], [y + s * 290 - 45, y + s * 290 + 45], [z + 130, z + 190], 'dark', { e: 14 })) : []),
];

/** The cab of the lorry: its front at x, w wide, from z0 to z1; `cut` is how much higher its back part starts, for a wheel below it. */
export function driverCab(x, w, z0, z1, depth, paint, { cut = 0 } = {}) {
  const [back, half] = [x - depth, w / 2];
  const sill = R(z0 + 0.46 * (z1 - z0));
  const door = Math.max(back + 60, x - 1240);
  const [top, rake] = [z1 - 190, 330];
  const split = Math.max(back + 40, x - 1290);
  const A = both((s) => [[x - 78, s * (half - 78), sill - 20], [x - 78 - rake, s * (half - 96), top + 30]]);
  return [
    pose('cabine-vorm', { swing: 90 }, 'wagen'),
    on('cabine-vorm',
      body('cabine', [[z0, split + 40, x - 50, w - 90, 14, 7], [z0 + 70, split, x, w, 14, 7], [sill - 70, split, x, w, 14, 7], [sill, split + 6, x - 24, w - 26, 14, 7]], paint),
      depth > 1330 ? body('cabine-kast', [[z0 + cut, back + 30, split + 30, w - 60, 14], [z0 + cut + 60, back, split + 30, w, 14], [sill, back, split + 30, w, 14]], paint) : null,
      body('cabine-ruiten', [[sill - 6, door - 20, x - 44, w - 44, 14, 7], [top + 6, door - 20, x - 44 - rake, w - 84, 14, 7]], 'glass'),
      body('cabine-achterwand', [[sill - 4, back, door, w - 4, 14], [top + 20, back + 14, door + 10, w - 44, 14]], paint),
      body('cabine-dak', [[top, back + 10, x - 36 - rake, w - 66, 12, 7], [top + 60, back + 6, x - 10 - rake, w - 60, 12, 7], [z1 - 50, back + 30, x - 80 - rake, w - 130, 12, 6], [z1, back + 120, x - 330 - rake, w - 420, 10, 5]], paint),
      body('cabine-vloer', [[sill - 2, door, x - 70, w - 110, 12, 7], [sill + 10, door, x - 70, w - 110, 12, 7]], 'dark'),
      body('cabine-dashboard', [[sill + 8, x - 560, x - 110, w - 150, 9, 7], [sill + 90, x - 520, x - 130, w - 160, 9, 7], [sill + 130, x - 470, x - 190, w - 200, 9, 7]], 'dark'),
      body('cabine-zonneklep', [[[top - 40, top - 120], x - 70 - rake, x + 130 - rake, w - 170, 12, 6], [[top - 16, top - 100], x - 70 - rake, x + 134 - rake, w - 166, 12, 6]], 'pane'),
      body('cabine-bumper', [[z0 - 130, x - 640, x + 20, w - 120, 14, 7], [z0 - 80, x - 640, x + 74, w - 10, 14, 7], [z0 + 150, x - 640, x + 74, w, 14, 7], [z0 + 200, x - 640, x + 40, w - 30, 14, 7]], 'dark'),
      both((s, i) => chair(`cabine-stoel-${i + 1}`, x - 860, s * (half - 520), sill + 150)),
      both((s, i) => [
        body(`cabine-spiegel-${i + 1}`, [[sill + 60, x - 190, x - 60, 190, 9, 5, s * (half + 205)], [sill + 90, x - 200, x - 40, 230, 9, 5, s * (half + 205)], [top - 230, x - 200, x - 40, 230, 9, 5, s * (half + 205)], [top - 200, x - 190, x - 60, 190, 9, 5, s * (half + 205)]], 'dark'),
        body(`cabine-dodehoekspiegel-${i + 1}`, [[top - 190, x - 185, x - 70, 170, 9, 5, s * (half + 205)], [top - 170, x - 195, x - 50, 200, 9, 5, s * (half + 205)], [top - 50, x - 195, x - 50, 200, 9, 5, s * (half + 205)], [top - 30, x - 185, x - 70, 170, 9, 5, s * (half + 205)]], 'dark'),
        block(`cabine-spiegelglas-${i + 1}`, [s * (half + 205) - 95, s * (half + 205) + 95], [199 - x, 206 - x], [sill + 100, top - 240], 'chrome'),
        body(`cabine-koplamp-${i + 1}`, [[z0 - 40, x - 40, x + 84, 470, 9, 7, s * (half - 330)], [z0 - 30, x - 40, x + 90, 480, 9, 7, s * (half - 330)], [z0 + 130, x - 40, x + 90, 480, 9, 7, s * (half - 330)], [z0 + 140, x - 40, x + 84, 470, 9, 7, s * (half - 330)]], 'pane'),
      ])),
    rods('cabine-stijl', [...A, ...both((s) => [[door + 4, s * (half - 26), sill - 10], [door + 4, s * (half - 46), top + 20]])], 74, paint, 12),
    rods('cabine-raamrubber', both((s) => line([x - 90, s * (half - 20), sill + 8], [door + 50, s * (half - 20), sill + 8])).flat(), 26, 'rubber', 8),
    rods('cabine-deur', both((s) => line([x - 170, s * (half + 1), sill - 30], [x - 170, s * (half + 1), z0 + 330], [x - 330, s * (half + 1), z0 + 210], [door + 30, s * (half + 1), z0 + Math.max(210, cut * 0.9)], [door + 30, s * (half + 1), sill - 10])).flat(), 11, 'dark', 6),
    rods('cabine-greep', both((s) => [[[door + 90, s * (half + 26), sill - 130], [door + 260, s * (half + 26), sill - 130]], [[door + 90, s * half, sill - 130], [door + 90, s * (half + 26), sill - 130]], [[door + 260, s * half, sill - 130], [door + 260, s * (half + 26), sill - 130]]]).flat(), 22, 'dark'),
    rods('cabine-handrail', both((s) => line([door - 30, s * half, z0 + 420], [door - 30, s * (half + 70), z0 + 420], [door - 30, s * (half + 70), top - 40], [door - 30, s * (half - 40), top - 40])).flat(), 30, 'chrome', 10),
    rods('cabine-spiegelarm', both((s) => [...line([x - 330, s * (half - 60), top + 40], [x - 130, s * (half + 205), top - 10], [x - 130, s * (half + 205), sill + 20], [x - 200, s * (half - 20), sill - 40])]).flat(), 28, 'dark', 10),
    rods('cabine-wisser', [[-0.62, -0.06], [0.1, 0.66]].flatMap(([a, b]) => [[[x - 26, a * half, sill + 20], [x - 150, (a * 0.4 + b * 0.6) * half, sill + 370]], [[x - 90, a * half + 20, sill + 190], [x - 250, b * half, sill + 640]]]), 16, 'dark', 6),
    block('cabine-grille', [x - 60, x + 7], [-0.33 * w, 0.33 * w], [z0 + 240, sill - 150], 'dark'),
    rods('cabine-grille-lamel', Array.from({ length: 6 }, (_, i) => z0 + 270 + (i * (sill - 210 - z0 - 240)) / 5).map((z) => [[x + 8, -0.32 * w, z], [x + 8, 0.32 * w, z]]), 30, paint, 8),
    both((s, i) => [0, 1].flatMap((k) => { const y = s * (half - 250 - k * 170); return [disc(`cabine-lamp-${2 * i + k + 1}`, 'x', 128, x + 80, x + 97, 'lamp', [0, y, z0 + 50], 6), round(`cabine-lamprand-${2 * i + k + 1}`, 'x', [[x + 84, 65], [x + 99, 65], [x + 99, 78], [x + 84, 78]], 'chrome', [0, y, z0 + 50])]; })),
    both((s, i) => block(`cabine-knipperlicht-${i + 1}`, [x - 20, x + 88], [s * (half - 130) - 34, s * (half - 130) + 34], [z0 - 10, z0 + 112], 'amber', 8)),
    both((s, i) => lamp(`cabine-mistlamp-${i + 1}`, [x + 72, s * (half - 560), z0 - 60], 90)).flat(),
    block('cabine-kenteken', [x + 70, x + 80], [-260, 260], [z0 - 20, z0 + 90], 'plate'),
    rods('cabine-sleepoog', both((s) => [[[x + 60, s * 380, z0 - 50], [x + 150, s * 380, z0 - 50]]]).flat(), 60, 'signal', 10),
    both((s, i) => [0, 1].map((k) => block(`cabine-trede-${2 * i + k + 1}`, [door + 60, x - 420], s > 0 ? [half - 300 + k * 60, half - 30] : [30 - half, 300 - half - k * 60], [z0 - 190 + k * 260, z0 - 160 + k * 260], 'tread'))),
    rods('cabine-tredebeugel', both((s) => [door + 80, x - 440].map((u) => [[u, s * (half - 70), z0 - 175], [u, s * (half - 70), z0 + 110]])).flat(), 26, 'dark'),
    rods('cabine-breedtelamp', [-0.62, -0.2, 0.2, 0.62].map((k) => [[x - 120 - rake, k * half, z1 - 44], [x - 60 - rake, k * half, z1 - 52]]), 46, 'amber', 10),
    both((s, i) => beacon(`cabine-zwaailicht-${i + 1}`, [back + 260, s * (half - 330), z1 - 14])).flat(),
    rods('cabine-antenne', [[[back + 160, 0, z1 - 20], [back + 60, 0, z1 + 260]]], 10, 'dark', 6),
    pose('cabine-stuur', { lean: 128, dx: x - 470, dy: half - 520, dz: sill + 260 }, 'wagen'),
    on('cabine-stuur', round('cabine-stuurwiel', 'x', [[-14, 206], [0, 200], [14, 206], [14, 232], [0, 238], [-14, 232]], 'dark'), disc('cabine-stuurnaaf', 'x', 110, -30, 16, 'dark', [0, 0, 0], 10), disc('cabine-stuurkolom', 'x', 60, -230, -20, 'dark'), rods('cabine-stuurspaak', [0, 120, 240].map((a) => (a * Math.PI) / 180).map((a) => [[-6, 40 * Math.sin(a), 40 * Math.cos(a)], [-4, 212 * Math.sin(a), 212 * Math.cos(a)]]), 30, 'dark')),
  ];
}

/** The cab of the crane driver in a pose of its own, `id`, that tilts back round its lower rear edge at x, y and z. */
export function operatorCab(id, [x, y, z], w, within, { tilt = 0, paint = 'yellow' } = {}) {
  const half = w / 2;
  const [low, top, back] = [470, 1500, 330];
  return [
    pose(id, { lean: tilt, dx: x, dy: y, dz: z }, within), pose(`${id}-vorm`, { swing: 90 }, id),
    on(`${id}-vorm`,
      body(`${id}-onder`, [[0, 20, 1330, w - 40, 12, 7], [50, 0, 1390, w, 12, 7], [[low, 210], 0, 1520, w, 12, 7]], paint),
      body(`${id}-ruiten`, [[[low - 4, 206], back - 10, 1506, w - 24, 12, 7], [[low + 300, 640], back - 10, 1628, w - 24, 12, 6], [top + 4, back - 10, 1330, w - 40, 12, 6]], 'glass'),
      body(`${id}-achter`, [[low - 6, 0, back, w - 4, 12], [top + 10, 40, back + 10, w - 30, 12]], paint),
      body(`${id}-dak`, [[top, 30, 1340, w - 24, 12, 6], [top + 40, 24, 1350, w - 18, 12, 6], [top + 100, 60, 1270, w - 110, 10, 5]], paint),
      body(`${id}-vloer`, [[[low - 3, 207], 40, 1470, w - 80, 12, 7], [[low + 8, 220], 40, 1470, w - 80, 12, 7]], 'dark'),
      chair(`${id}-stoel`, 640, 0, low + 210, { arms: true }),
      both((s, i) => cushion(`${id}-console-${i + 1}`, [760, 960], [s * 290 - 55, s * 290 + 55], [low + 180, low + 345], 'dark', { e: 14 })),
      cushion(`${id}-scherm`, [1215, 1245], [-330, -60], [low + 330, low + 520], 'pane', { e: 6 }),
      body(`${id}-airco`, [[top + 90, 160, 620, w - 330, 9], [top + 110, 150, 630, w - 310, 9], [top + 190, 170, 600, w - 340, 9]], 'dark')),
    on(id,
      rods(`${id}-stijl`, both((s) => [[[1476, s * (half - 50), 250], [1598, s * (half - 54), 660]], [[1598, s * (half - 54), 660], [1300, s * (half - 60), top + 20]], [[860, s * (half - 12), 340], [840, s * (half - 20), top + 10]], [[back + 6, s * (half - 14), low - 20], [back + 14, s * (half - 22), top + 10]]]).flat(), 52, paint, 12),
      rods(`${id}-deur`, both((s) => line([850, s * (half + 1), 330], [850, s * (half + 1), 90], [90, s * (half + 1), 90], [90, s * (half + 1), low + 10])).flat(), 11, 'dark', 6),
      rods(`${id}-greep`, both((s) => line([800, s * half, 380], [800, s * (half + 34), 380], [640, s * (half + 34), 400], [640, s * half, 400])).flat(), 20, 'dark'),
      rods(`${id}-knuppel`, both((s) => [[[880, s * 290, low + 340], [905, s * 290, low + 455]]]).flat(), 34, 'dark', 10),
      rods(`${id}-schermarm`, [[[1130, -195, low + 60], [1212, -195, low + 420]]], 30, 'dark'),
      rods(`${id}-wisser`, [[[1612, -60, 640], [1470, 170, 1120]], [[1600, -60, 640], [1612, -60, 700]]], 16, 'dark', 6),
      rods(`${id}-dakrooster`, [...[-0.3, -0.1, 0.1, 0.3].map((k) => [[640, k * w, top + 130], [1290, k * w, top + 104]]), [[640, -0.32 * w, top + 130], [640, 0.32 * w, top + 130]]], 20, 'dark', 6),
      rods(`${id}-beugel`, both((s) => line([1560, s * (half + 40), 560], [330, s * (half + 40), 560], [330, s * half, 560])).flat(), 28, 'chrome', 10),
      rods(`${id}-spiegelarm`, line([1290, half - 60, top], [1420, half + 190, top - 60], [1420, half + 190, top - 420]), 22, 'dark'),
      block(`${id}-spiegel`, [1396, 1440], [half + 100, half + 290], [top - 440, top - 130], 'dark', 14),
      lamp(`${id}-werklamp`, [1310, -0.25 * w, top + 150], 110), lamp(`${id}-werklamp-r`, [1310, 0.25 * w, top + 150], 110),
      beacon(`${id}-zwaailicht`, [180, 0.2 * w, top + 96])),
  ];
}

/** The hood over the engine, with grilles at both sides and louvres on top. */
function hood([x0, x1], w, [z0, z1], paint) {
  const n = 9;
  return [
    pose('motorkap-vorm', { swing: 90 }, 'wagen'),
    on('motorkap-vorm', body('motorkap', [[z0, x0, x1, w, 12], [z1 - 170, x0, x1, w, 12], [[z1 - 80, z1 - 60], x0 + 30, x1 - 10, w - 60, 10], [[z1 - 50, z1], x0 + 110, x1 - 50, w - 260, 9]], paint)),
    both((s, i) => block(`motorkap-rooster-${i + 1}`, [x0 + 170, x1 - 170], s > 0 ? [w / 2 - 30, w / 2 + 6] : [-w / 2 - 6, 30 - w / 2], [z0 + 170, z1 - 270], 'dark')),
    rods('motorkap-lamel', both((s) => Array.from({ length: n }, (_, i) => z0 + 200 + (i * (z1 - z0 - 500)) / (n - 1)).map((z) => [[x0 + 180, s * (w / 2 + 8), z], [x1 - 180, s * (w / 2 + 8), z]])).flat(), 24, 'grey', 4),
    rods('motorkap-naad', both((s) => ringed([x0 + 120, s * (w / 2 + 1), z0 + 110], [x1 - 120, s * (w / 2 + 1), z0 + 110], [x1 - 120, s * (w / 2 + 1), z1 - 215], [x0 + 120, s * (w / 2 + 1), z1 - 215])).flat(), 11, 'dark', 6),
    rods('motorkap-sluiting', both((s) => [x0 + 300, x1 - 300].map((x) => [[x, s * (w / 2 - 4), z0 + 140], [x, s * (w / 2 + 14), z0 + 140]])).flat(), 60, 'chrome', 12),
  ];
}
/** A tank along x with round ends and two straps. */
function tank(id, [x0, x1], y, z, d, paint) {
  return [round(id, 'x', [[x0, 0], [x1, 0], [x1, 0.3 * d], [x1 - 20, 0.44 * d], [x1 - 50, d / 2], [x0 + 50, d / 2], [x0 + 20, 0.44 * d], [x0, 0.3 * d]], paint, [0, y, z]),
    ...[0.25, 0.75].map((t, i) => { const x = x0 + t * (x1 - x0); return round(`${id}-band-${i + 1}`, 'x', [[x - 25, d / 2 - 4], [x + 25, d / 2 - 4], [x + 25, d / 2 + 8], [x - 25, d / 2 + 8]], 'chrome', [0, y, z]); })];
}
/** Steps between two stiles against the side of the deck. */
const ladder = (id, x, s, B, z0, deck) => {
  const y = s * (B / 2 + 40);
  const steps = Math.max(1, Math.round((deck - z0) / 300));
  return [rods(id, [x - 200, x + 200].flatMap((u) => line([u, y, z0], [u, y, deck + 780], [u, s * (B / 2 - 90), deck + 780], [u, s * (B / 2 - 90), deck])), 34, 'chrome', 10), Array.from({ length: steps }, (_, i) => block(`${id}-trede-${i + 1}`, [x - 190, x + 190], [y - 55, y + 55], [z0 + 40 + i * 300, z0 + 68 + i * 300], 'tread'))];
};
/** The free room between the wheels, as stretches along x. */
export const gaps = (axle, D) => { const sorted = [...axle].sort((a, b) => a - b); return sorted.slice(1).map((x, i) => [sorted[i] + D / 2 + 60, x - D / 2 - 60]).filter(([a, b]) => b - a > 320); };

// How far the outriggers are out, from 0 to 1, and how far their jacks are down: the beams first, then the feet.
const OUT = 'if(werk, min(1, st / 75), 0)';
const DOWN = 'if(werk, min(1, max(0, (st - 75) / 25)), 0)';
/** One outrigger at x on the side s: a housing, two beams that slide out of each other and a jack. Its foot comes st from the middle. */
function outrigger(id, x, s, { B, deck, st, foot }) {
  const home = B / 2 - 175;
  const way = st - home;
  const long = Math.min(way / 2 + 330, B - 330);
  const low = deck - 540;
  const span = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  const slab = `${id}-poot`;
  const y = s * home;
  return [
    block(`${id}-koker`, [x - 225, x + 225], span(-B / 2 + 110, B / 2 - 62), [low - 50, low + 400], 'grey', 26),
    block(`${id}-kraag`, [x - 250, x + 250], span(B / 2 - 130, B / 2 - 50), [low - 75, low + 425], 'grey', 40),
    pose(`${id}-schuif-1`, { dy: `${s} * ${R(way / 2)} * ${OUT}` }, 'wagen'), pose(`${id}-schuif-2`, { dy: `${s} * ${R(way / 2)} * ${OUT}` }, `${id}-schuif-1`), pose(slab, { dz: `330 * (1 - ${DOWN})` }, `${id}-schuif-2`),
    on(`${id}-schuif-1`, block(`${id}-balk-1`, [x - 180, x + 180], span(B / 2 - 56 - long, B / 2 - 40), [low - 14, low + 356], 'grey', 22), rods(`${id}-glijlat-1`, [[[x - 120, s * (B / 2 - 420), low + 358], [x - 120, s * (B / 2 - 44), low + 358]], [[x + 120, s * (B / 2 - 420), low + 358], [x + 120, s * (B / 2 - 44), low + 358]]], 16, 'dark', 4)),
    on(`${id}-schuif-2`,
      block(`${id}-balk-2`, [x - 140, x + 140], span(B / 2 - 56 - long, home), [low + 24, low + 318], 'light', 20),
      block(`${id}-streep`, [x - 144, x + 144], span(home - 190, home - 120), [low + 20, low + 322], 'warn', 20),
      round(`${id}-cilinder`, 'z', [[low - 190, 0], [low + 430, 0], [low + 430, 118], [low + 412, 136], [low + 356, 136], [low + 340, 128], [low - 120, 128], [low - 120, 142], [low - 176, 142], [low - 190, 130]], 'light', [x, y, 0]),
      disc(`${id}-kap`, 'z', 190, low + 430, low + 456, 'signal', [x, y, 0], 8),
      rods(`${id}-slang`, line([x - 100, y, low + 380], [x - 190, y, low + 380], [x - 190, y - s * 260, low + 250], [x - 150, y - s * 300, low + 250]), 26, 'hose'),
      lamp(`${id}-lamp`, [x + 200, y - s * 60, low + 250], 70)),
    on(slab,
      disc(`${id}-stang`, 'z', 168, 170, low - 130, 'chrome', [x, y, 0]),
      round(`${id}-kogel`, 'z', [[88, 0], [214, 0], [208, 70], [186, 98], [150, 108], [112, 98], [92, 70]], 'dark', [x, y, 0]),
      round(`${id}-voet`, 'z', [[0, 0], [100, 0], [100, 104], [170, 112], [170, 150], [96, 158], [44, foot / 2 - 40], [40, foot / 2], [0, foot / 2]], 'grey', [x, y, 0]),
      rods(`${id}-voet-rib`, Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).map((a) => [[x + 140 * Math.cos(a), y + 140 * Math.sin(a), 66], [x + (foot / 2 - 50) * Math.cos(a), y + (foot / 2 - 50) * Math.sin(a), 46]]), 26, 'grey', 4)),
  ];
}
/** An outrigger that swings out from a hinge in the chassis, slides out, and lies along the lorry on the road. */
function starLeg(id, [x0, y0], [x1, y1], { deck, foot }) {
  const s = Math.sign(y1);
  const [long, out] = [Math.hypot(x1 - x0, y1 - y0), (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI];
  const home = x1 > x0 ? 0 : 180;
  const near = R(0.56 * long);
  const [low, first] = [deck - 560, near - 330];
  const [turn, way, slab] = [`${id}-plaats`, `${id}-schuif-1`, `${id}-poot`];
  return [
    round(`${id}-scharnier`, 'z', [[low - 90, 0], [deck + 24, 0], [deck + 24, 200], [deck, 236], [low - 66, 236], [low - 90, 200]], 'grey', [x0, y0, 0]),
    rods(`${id}-scharnierbout`, bolts(12, 180, deck + 20, deck + 40).map((l) => l.map(([a, b, c]) => [a + x0, b + y0, c])), 34, 'light', 6),
    pose(turn, { dx: x0, dy: y0, swing: `${home} + ${R((out - home) * 100) / 100} * if(werk, min(1, st / 45), 0)` }, 'wagen'),
    pose(way, { dx: `${R(long) - near} * if(werk, min(1, max(0, (st - 45) / 35)), 0)` }, turn), pose(slab, { dz: '330 * (1 - if(werk, min(1, max(0, (st - 80) / 20)), 0))' }, way),
    on(turn, block(`${id}-koker`, [0, first], [-230, 230], [low - 40, low + 460], 'yellow', 40), block(`${id}-kraag`, [first - 160, first + 20], [-258, 258], [low - 68, low + 488], 'yellow', 40),
      rods(`${id}-ram-huis`, [[[260, -s * 320, low + 200], [first - 700, -s * 300, low + 200]]], 130, 'yellow', 20), rods(`${id}-ram-stang`, [[[first - 700, -s * 300, low + 200], [first - 220, -s * 285, low + 200]]], 84, 'chrome', 20), block(`${id}-ram-oog`, [first - 260, first - 160], s > 0 ? [-340, -225] : [225, 340], [low + 130, low + 270], 'yellow', 20),
      rods(`${id}-lasnaad`, both((k) => [[[60, k * 231, low + 30], [first - 180, k * 231, low + 30]]]).flat(), 14, 'yellow', 6)),
    on(way, across(`${id}-balk`, [[-170, low + 20, 30], [170, low + 20, 30], [170, low + 400, 30], [-170, low + 400, 30]], 300, near - 130, 'grey'),
      across(`${id}-streep`, [[-174, low + 16, 30], [174, low + 16, 30], [174, low + 404, 30], [-174, low + 404, 30]], near - 320, near - 230, 'warn'),
      round(`${id}-cilinder`, 'z', [[low - 160, 0], [low + 520, 0], [low + 520, 140], [low + 500, 165], [low - 100, 165], [low - 100, 178], [low - 146, 178], [low - 160, 160]], 'light', [near, 0, 0]), disc(`${id}-kap`, 'z', 220, low + 520, low + 546, 'signal', [near, 0, 0], 8)),
    on(slab, disc(`${id}-stang`, 'z', 200, 170, low - 110, 'chrome', [near, 0, 0]), round(`${id}-kogel`, 'z', [[88, 0], [214, 0], [208, 76], [186, 106], [150, 118], [112, 106], [92, 76]], 'dark', [near, 0, 0]),
      round(`${id}-voet`, 'z', [[0, 0], [100, 0], [100, 112], [170, 120], [170, 160], [96, 168], [44, foot / 2 - 40], [40, foot / 2], [0, foot / 2]], 'grey', [near, 0, 0])),
  ];
}

/** The lorry under a crane: chassis, cab, wheels, deck and outriggers. */
export function carrierOf({ wide: B, tyre: [D, W], front, rear, axle, out }, { deck, cabTop, pedestal, paint = 'yellow' }) {
  const first = Math.max(...axle);
  const cab = Math.min(2050, front - 330 > first + D / 2 ? front - first - D / 2 - 110 : 1400);
  const cabBack = front - cab;
  const ahead = out.right[0] > first;
  const long = Math.min(1500, cabBack - 1500);
  const hoodEnd = cabBack - long;
  const track = B - W - 20;
  const feet = out.right.concat(out.left);
  const free = gaps(axle, D).flatMap(([a, b], i) => { const x = [R(a + 60), R(b - 60)]; return x[1] - x[0] < 480 || feet.some((f) => f > x[0] - 330 && f < x[1] + 330) ? [] : [[x, i]]; });
  const legs = out.star ? both((s, k) => [out.right, out.left][k ? 1 : 0].map((x, i) => starLeg(`stempel-${2 * k + i + 1}`, [out.star[i], s * (B / 2 - 290)], [x, (s * out.wide) / 2], { deck, foot: out.foot })))
    : [out.right.map((x, i) => outrigger(`stempel-${i + 1}`, x, -1, { B, deck, st: out.wide / 2, foot: out.foot })), out.left.map((x, i) => outrigger(`stempel-${i + 3}`, x, 1, { B, deck, st: out.wide / 2, foot: out.foot }))];
  // Hatches in the deck where nothing else stands.
  const [d0, d1] = [pedestal * 0.8 + 250, hoodEnd - 420];
  const hatches = Math.max(0, Math.floor((d1 - d0) / 900));
  const rails = [d0 + 40, d1 + 200];
  return [
    skirt('spatbord', [rear + 120, cabBack - 30], [deck - 620, deck], axle, D, B / 2, 40, 'grey'),
    block('dek', [rear + 60, cabBack - 30], [-B / 2 + 42, B / 2 - 42], [deck - 46, deck], 'tread'),
    rods('dekrand', both((s) => [[[rear + 60, s * (B / 2 - 20), deck + 4], [cabBack - 30, s * (B / 2 - 20), deck + 4]]]).flat(), 40, 'dark', 8),
    block('chassis', [rear + 80, cabBack + 500], [-(B / 2 - W - 130), B / 2 - W - 130], [D * 0.42, deck - 46], 'dark', 40),
    rods('spatlap', axle.flatMap((x) => both((s) => [[x - D / 2 - 70, s * (B / 2 - W / 2 - 20), deck - 520], [x - D / 2 - 70, s * (B / 2 - W / 2 - 20), deck - 640]])), 0.5 * W, 'rubber', 4),
    driverCab(front, B - 60, 560, cabTop, cab, paint, { cut: ahead || cab < 1700 ? 620 : 380 }),
    hood([hoodEnd, cabBack - 60], B - 160, [deck, cabTop - 120], paint),
    // The exhaust with its silencer and rain cap.
    round('uitlaat-demper', 'z', [[deck + 60, 0], [cabTop - 420, 0], [cabTop - 420, 120], [cabTop - 450, 150], [deck + 90, 150], [deck + 60, 120]], 'chrome', [hoodEnd - 190, B / 2 - 330, 0]),
    round('uitlaat', 'z', [[cabTop - 430, 0], [cabTop - 60, 0], [cabTop - 60, 60], [cabTop + 60, 60], [cabTop + 60, 78], [cabTop - 430, 78]], 'chrome', [hoodEnd - 190, B / 2 - 330, 0]),
    rods('uitlaat-beugel', [deck + 250, cabTop - 560].flatMap((z) => [[[hoodEnd - 60, B / 2 - 330, z], [hoodEnd + 40, B / 2 - 330, z]]]), 40, 'grey'),
    round('luchtfilter', 'z', [[deck + 40, 0], [cabTop - 560, 0], [cabTop - 560, 150], [cabTop - 620, 170], [deck + 60, 170], [deck + 40, 150]], 'dark', [hoodEnd - 200, 400 - B / 2, 0]), round('luchtfilter-kap', 'z', [[cabTop - 540, 0], [cabTop - 420, 0], [cabTop - 440, 150], [cabTop - 540, 195]], 'dark', [hoodEnd - 200, 400 - B / 2, 0]),
    axles('wiel', axle, track, D, W, { nuts: 10 }, 'wagen'),
    // Springing and steering: two cylinders and a track rod for each axle.
    rods('veercilinder-huis', axle.flatMap((x) => both((s) => [[x + 210, s * (track / 2 - W / 2 - 130), D / 2 + 40], [x + 150, s * (track / 2 - W / 2 - 150), deck - 330]])), 130, 'grey', 14), rods('veercilinder-stang', axle.flatMap((x) => both((s) => [[x + 150, s * (track / 2 - W / 2 - 150), deck - 330], [x + 110, s * (track / 2 - W / 2 - 160), deck - 60]])), 80, 'chrome', 12),
    rods('stuurstang', axle.map((x) => [[x - 260, -(track / 2 - W / 2 - 40), D / 2 - 40], [x - 260, track / 2 - W / 2 - 40, D / 2 - 40]]), 54, 'light', 10),
    legs,
    // The deck: hatches with handles, a rail, blocks to lay under the feet, and what lies between the wheels.
    Array.from({ length: hatches }, (_, i) => { const x = d0 + ((i + 0.5) * (d1 - d0)) / hatches; return both((s) => { const y = s * (B / 4 + 20); const k = 2 * i + (s > 0 ? 1 : 2); return [block(`luik-${k}`, [x - 330, x + 330], [y - 300, y + 300], [deck + 1, deck + 16], 'grey', 4), rods(`luik-greep-${k}`, line([x - 60, y - 230, deck + 14], [x - 60, y - 230, deck + 48], [x + 60, y - 230, deck + 48], [x + 60, y - 230, deck + 14]), 14, 'chrome'), rods(`luik-scharnier-${k}`, both((q) => [[x + q * 200 - 50, y + 304, deck + 14], [x + q * 200 + 50, y + 304, deck + 14]]), 26, 'dark')]; }); }),
    d1 - d0 > 900 ? rods('dekleuning', both((s) => { const y = s * (B / 2 - 70); const n = Math.max(1, Math.round((rails[1] - rails[0]) / 1200)); return [...Array.from({ length: n + 1 }, (_, i) => rails[0] + (i * (rails[1] - rails[0])) / n).map((x) => [[x, y, deck], [x, y, deck + 420]]), [[rails[0], y, deck + 420], [rails[1], y, deck + 420]]]; }).flat(), 30, 'chrome', 8) : null,
    free.map(([x, i], k) => (k % 2 ? both((s, j) => tank(`tank-${2 * i + j + 1}`, x, s * (B / 2 - 330), 860, 520, 'light')) : both((s, j) => { const y = s > 0 ? [B / 2 - 560, B / 2 - 36] : [36 - B / 2, 560 - B / 2]; return [block(`kist-${2 * i + j + 1}`, x, y, [560, deck - 660], 'grey', 40), rods(`kist-naad-${2 * i + j + 1}`, ringed([x[0] + 70, s * (B / 2 - 35), 620], [x[1] - 70, s * (B / 2 - 35), 620], [x[1] - 70, s * (B / 2 - 35), deck - 720], [x[0] + 70, s * (B / 2 - 35), deck - 720]), 10, 'dark', 6), rods(`kist-greep-${2 * i + j + 1}`, [x[0] + 0.3 * (x[1] - x[0]), x[0] + 0.7 * (x[1] - x[0])].map((u) => [[u, s * (B / 2 - 36), deck - 800], [u, s * (B / 2 - 18), deck - 800]]), 70, 'chrome', 12)]; }))),
    both((s, i) => { const x = cabBack - 480; const blocked = axle.some((v) => Math.abs(v - x) < D / 2 + 260); return ladder(`ladder-${i + 1}`, x, s, B, blocked ? deck - 60 : 560, deck); }),
    side('achterbumper', [[rear, 620, 30], [rear + 160, 620, 30], [rear + 160, 940, 30], [rear, 940, 30]], 30 - B / 2, B / 2 - 30, 'grey'),
    both((s, i) => [block(`achterlicht-huis-${i + 1}`, [rear - 30, rear + 2], s > 0 ? [B / 2 - 500, B / 2 - 60] : [60 - B / 2, 500 - B / 2], [700, 860], 'dark', 12), ...[['signal', 440], ['amber', 320], ['lamp', 210], ['signal', 110]].map(([glow, y], k) => disc(`achterlicht-${4 * i + k + 1}`, 'x', 96, rear - 42, rear - 26, glow, [0, s * (B / 2 - y), 780], 5))]),
    both((s, i) => block(`achterbord-${i + 1}`, [rear - 8, rear + 2], s > 0 ? [B / 2 - 640, B / 2 - 60] : [60 - B / 2, 640 - B / 2], [885, 1010], 'hazard')),
    block('kenteken-achter', [rear - 12, rear + 2], [-260, 260], [650, 760], 'plate'),
    disc('trekhaak', 'x', 120, rear - 60, rear, 'dark', [0, 0, 780], 10), rods('trekhaak-bek', line([rear - 60, 90, 780], [rear - 190, 90, 780], [rear - 190, -90, 780], [rear - 60, -90, 780]), 60, 'dark', 10),
    rods('markering', both((s) => axle.map((x) => [[x - 60, s * (B / 2 + 2), deck - 60], [x + 60, s * (B / 2 + 2), deck - 60]])).flat(), 44, 'amber', 4),
    both((s, i) => [0, 1].map((k) => { const x = [rear + 260, rear + 700][k]; return feet.some((f) => Math.abs(f - x) < 420) ? null : cushionPlate(`onderlegplaat-${2 * i + k + 1}`, x, s * (B / 2 - 420), deck); })),
    disc('draaikrans-onder', 'z', 1.52 * pedestal, deck - 200, deck + 60, 'grey', [0, 0, 0], 20),
    rods('draaikrans-voetbout', bolts(36, 0.725 * pedestal, deck + 55, deck + 78), 32, 'light', 6),
  ];
}
/** A plate to lay under a foot, on the deck. */
const cushionPlate = (id, x, y, deck) => [0, 1].map((k) => block(`${id}-${k + 1}`, [x - 200, x + 200], [y - 230, y + 230], [deck + 4 + 62 * k, deck + 62 + 62 * k], 'plank', 6));

/** The upper structure: turntable, cheeks, engine-driven pumps, winch, counterweight and cab. */
export function upperOf(c, { deck, half, pz, z0, back, foot }) {
  const { wide: B, boom, slabs } = c;
  const [a, top, P] = [boom.behind, pz + 230, boom.pedestal];
  const { wide: bw, deep } = c.ballast ?? { wide: B - 80, deep: 880 };
  const low = [Math.min(-a - 620, -back + 900), z0];
  const cheek = [[720, z0], [720, z0 + 260, 60], [-a + 460, top - 60, 160], [-a + 200, top, 160], [-a - 260, top, 160], [-a - 460, pz - 260, 120], [low[0], z0 + 260, 80], low];
  const slab = Math.min(330, (pz + 40 - z0) / slabs);
  const teeth = 72;
  return [
    round('draaikrans', 'z', [[deck + 60, 0], [z0, 0], [z0, 0.7 * P], [deck + 130, 0.72 * P], [deck + 130, 0.76 * P], [deck + 60, 0.76 * P]], 'dark'),
    rods('draaikrans-tand', bolts(teeth, 0.768 * P, deck + 68, deck + 122), (0.768 * P * Math.PI) / teeth, 'light', 4),
    rods('draaikrans-bout', bolts(24, 0.735 * P, deck + 125, deck + 155), 40, 'light', 6),
    // The slewing motor stands on the ring with its gear.
    round('zwenkmotor', 'z', [[z0 + 70, 0], [z0 + 640, 0], [z0 + 640, 90], [z0 + 610, 120], [z0 + 420, 120], [z0 + 420, 165], [z0 + 380, 180], [z0 + 70, 180]], 'grey', [0.62 * P, -0.5 * (B / 2 + half) - 40, 0]),
    plan('bovenwagen-vloer', [[1150, -B / 2 + 90, 120], [1150, B / 2 - 90, 120], [-back + 900, B / 2 - 90], [-back + 900, 90 - B / 2]], z0, z0 + 70, 'yellow'),
    both((s, i) => plan(`bovenwagen-bordes-${i + 1}`, s > 0 ? [[1080, half + 80], [1080, B / 2 - 110], [-back + 960, B / 2 - 110], [-back + 960, half + 80]] : [[1080, 110 - B / 2], [1080, -half - 80], [-back + 960, -half - 80], [-back + 960, 110 - B / 2]], z0 + 69, z0 + 76, 'tread')),
    both((s, i) => side(`bovenwagen-wang-${i + 1}`, cheek, s > 0 ? half : -half - 50, s > 0 ? half + 50 : -half, 'yellow')),
    // Flanges along the edges of the cheeks and a rib stiffen them.
    rods('bovenwagen-flens', both((s) => line([700, s * (half + 50), z0 + 250], [-a + 440, s * (half + 50), top - 90], [-a + 190, s * (half + 50), top - 30], [-a - 250, s * (half + 50), top - 30], [-a - 430, s * (half + 50), pz - 260])).flat(), 62, 'yellow', 8),
    rods('bovenwagen-rib', both((s) => [[[-a + 200, s * (half + 54), z0 + 80], [-a, s * (half + 54), pz - 200]], [[-a - 330, s * (half + 54), z0 + 80], [-a - 60, s * (half + 54), pz - 200]]]).flat(), 44, 'yellow', 4),
    disc('giek-scharnier', 'y', 230, -half - 120, half + 120, 'chrome', [-a, 0, pz], 16),
    both((s, i) => disc(`giek-scharnier-kap-${i + 1}`, 'y', 380, s > 0 ? half + 50 : -half - 90, s > 0 ? half + 90 : -half - 50, 'yellow', [-a, 0, pz], 12)),
    rods('giek-scharnier-bout', both((s) => Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).map((t) => [[-a + 150 * Math.cos(t), s * (half + 88), pz + 150 * Math.sin(t)], [-a + 150 * Math.cos(t), s * (half + 104), pz + 150 * Math.sin(t)]])).flat(), 34, 'light', 6),
    pose('ballast', { countX: c.ballast ? 'if(werk, 1, 0)' : 1 }),
    on('ballast', Array.from({ length: slabs }, (_, i) => plan(`ballast-${i + 1}`, [[-c.swing, -bw / 2, 420], [-c.swing, bw / 2, 420], [deep - c.swing, bw / 2, 60], [deep - c.swing, -bw / 2, 60]], R(z0 + 75 + i * slab), R(z0 + 55 + (i + 1) * slab), 'weight')),
      rods('ballast-oog', both((s) => { const [x, y, z] = [-c.swing + 440, s * (bw / 2 - 420), z0 + 50 + slabs * slab]; return line([x - 70, y, z], [x - 70, y, z + 110], [x + 70, y, z + 110], [x + 70, y, z]); }).flat(), 40, 'chrome', 10),
      rods('ballast-stang', both((s) => [[[-c.swing + 560, s * 0.24 * bw, z0 + 40], [-c.swing + 560, s * 0.24 * bw, z0 + 130 + slabs * slab]]]).flat(), 90, 'chrome', 14),
      both((s, i) => block(`ballast-bord-${i + 1}`, [-c.swing - 8, -c.swing + 4], s > 0 ? [bw / 2 - 980, bw / 2 - 440] : [440 - bw / 2, 980 - bw / 2], [z0 + 120, z0 + 260], 'hazard')),
      both((s, i) => disc(`ballast-licht-${i + 1}`, 'x', 90, -c.swing - 14, -c.swing + 2, 'signal', [0, s * (bw / 2 - 470), z0 + 340], 5))),
    winch('lier', half - 40, [-back + 1330, 0, z0 + 480], 245),
    operatorCab('kraancabine', [60, B / 2 - 480, z0 + 76], 880, 'boven', { tilt: 'kc' }),
    // Pumps, oil tank and valves in a housing on the other side.
    block('hydrauliek', [-back + 960, 640], [90 - B / 2, -half - 110], [z0 + 72, z0 + 940], 'yellow', 70),
    block('hydrauliek-rooster', [-back + 1130, 200], [84 - B / 2, 96 - B / 2], [z0 + 190, z0 + 800], 'dark'),
    rods('hydrauliek-lamel', Array.from({ length: 9 }, (_, i) => [[-back + 1140, 82 - B / 2, z0 + 220 + i * 68], [190, 82 - B / 2, z0 + 220 + i * 68]]), 22, 'grey', 4),
    rods('hydrauliek-greep', [300, 520].map((x) => [[x, 92 - B / 2, z0 + 520], [x, 72 - B / 2, z0 + 520]]), 60, 'chrome', 12),
    rods('hydrauliek-leiding', Array.from({ length: 4 }, (_, i) => line([500, -half - 130 - i * 46, z0 + 930], [500 + i * 30, -half - 130 - i * 46, z0 + 1010], [foot + 40 + i * 20, -half + 60, z0 + 330 + i * 40])).flat(), 28, 'hose'),
    rods('bovenwagen-leuning', [1080, 660, 120, -back + 980].map((x) => [[x, 110 - B / 2, z0 + 70], [x, 110 - B / 2, z0 + 1160]]).concat([[[1080, 110 - B / 2, z0 + 1160], [-back + 980, 110 - B / 2, z0 + 1160]], [[1080, 110 - B / 2, z0 + 620], [640, 110 - B / 2, z0 + 620]]]), 34, 'zinc', 10),
    disc('topcilinder-voet', 'y', 260, -half, half, 'dark', [foot, 0, z0 + 190], 12), both((s, i) => side(`topcilinder-lip-${i + 1}`, [[foot - 260, z0 + 70], [foot + 260, z0 + 70], [foot + 150, z0 + 310, 120], [foot - 150, z0 + 310, 120]], s > 0 ? 190 : -240, s > 0 ? 240 : -190, 'yellow')),
  ];
}
/** A winch across, `half` to each side, with grooves of rope on its drum. */
export function winch(id, half, at, r) {
  const n = 18;
  const turns = Array.from({ length: n }, (_, i) => half - 80 - ((i + 0.5) * (2 * half - 160)) / n);
  const w = (half - 80) / n;
  return [
    round(`${id}-touw`, 'y', [[70 - half, 0], [half - 70, 0], [half - 70, r], ...turns.flatMap((y) => [[y + w, r], [y + 0.5 * w, r + 11], [y, r + 14], [y - 0.5 * w, r + 11], [y - w, r]]), [70 - half, r]], 'rope', at),
    both((s, i) => disc(`${id}-flens-${i + 1}`, 'y', 2 * r + 170, s > 0 ? half - 70 : -half, s > 0 ? half : 70 - half, 'grey', at, 12)),
    disc(`${id}-motor`, 'y', 1.15 * r, -half - 40, -half, 'grey', at, 10),
  ];
}

const flat = (h, b) => { const [y, z] = [b / 2, h / 2]; const n = 24; return [...Array.from({ length: n + 1 }, (_, i) => Math.PI + (i * Math.PI) / n).map((t) => [R(y * Math.cos(t)), R(-0.12 * h + 0.38 * h * Math.sin(t))]), [y, R(z - 0.14 * h)], [R(y - 0.05 * b), R(z - 0.04 * h)], [R(y - 0.14 * b), z], [R(0.14 * b - y), z], [R(0.05 * b - y), R(z - 0.04 * h)], [-y, R(z - 0.14 * h)]]; };
/** The boom: stiff sections, each in a pose in the one before it. x runs along the boom from its hinge. */
export function boomOf(c, { La, Lh }) {
  const { boom } = c;
  const [h, b] = boom.size;
  const n = boom.sections;
  const [collar, nose] = [170, 560];
  const base = boom.from - (boom.tail ?? 0) - nose - (n - 1) * collar;
  const slide = `(${La} - ${boom.from}) / ${n - 1}`;
  const [dh, db] = [(h * 0.42) / (n - 1), (b * 0.4) / (n - 1)];
  const sizeOf = (k) => [h - k * dh, b - k * db];
  const [hn, bn] = sizeOf(n - 1);
  const sheave = Math.min(560, Math.max(380, 0.75 * hn + 60));
  const name = (k) => (k ? `giekdeel-${k + 1}` : 'giek');
  const poses = Array.from({ length: n - 1 }, (_, i) => pose(name(i + 1), { dx: slide }, name(i)));
  const sections = Array.from({ length: n }, (_, k) => {
    const [hh, bb] = sizeOf(k);
    const end = base + k * collar;
    return on(name(k),
      across(`giek-${k + 1}`, flat(hh, bb), k ? -420 + 40 * k : -520, end, 'yellow'),
      k < n - 1 ? [across(`giek-kraag-${k + 1}`, flat(hh + 50, bb + 50), end - 130, end + 6, 'yellow'), across(`giek-kraagrib-${k + 1}`, flat(hh + 34, bb + 34), end - 330, end - 290, 'yellow'),
        rods(`giek-glijblok-${k + 1}`, [...both((s) => [[end - 90, s * 0.3 * bb, hh / 2 + 20], [end + 14, s * 0.3 * bb, hh / 2 + 20]]), ...both((s) => [[end - 90, s * (bb / 2 + 14), 0], [end + 14, s * (bb / 2 + 14), 0]])], 40, 'dark', 4)] : null,
      // Holes for the bolts that lock a section, and the seam where its two shells are welded.
      k ? rods(`giek-borggat-${k + 1}`, both((s) => [[end - 420, s * (bb / 2 - 6), 0.06 * hh], [end - 420, s * (bb / 2 + 4), 0.06 * hh]]), 96, 'dark', 16) : null,
      rods(`giek-lasnaad-${k + 1}`, both((s) => [[k ? 0 : -300, s * (bb / 2 - 1), -0.11 * hh], [end - 140, s * (bb / 2 - 1), -0.11 * hh]]), 9, 'yellow', 6));
  });
  const parts = Math.max(2, Math.min(7, Math.round(c.tonnes / 45) + 2));
  const spread = Array.from({ length: Math.min(parts, 5) }, (_, i, all = Math.min(parts, 5)) => (all === 1 ? 0 : (i / (all - 1) - 0.5) * 0.62 * bn));
  const side_ = (s) => (s > 0 ? [0.42 * bn, 0.42 * bn + 40] : [-0.42 * bn - 40, -0.42 * bn]);
  const last = name(n - 1);
  const head = [
    pose('giekkop', { dx: base + (n - 1) * collar }, last),
    on('giekkop',
      both((s, i) => side(`giekkop-wang-${i + 1}`, [[-60, -0.42 * hn, 40], [nose - 30, -0.95 * hn, 90], [nose + 190, -0.8 * hn, 120], [nose + 210, 0.1 * hn, 120], [nose + 40, 0.56 * hn, 90], [-60, 0.5 * hn, 40]], ...side_(s), 'yellow')),
      block('giekkop-plaat', [-40, 30], [-0.42 * bn, 0.42 * bn], [-0.42 * hn, 0.48 * hn], 'yellow'), rods('giekkop-schot', [[[nose - 230, -0.42 * bn, -0.62 * hn], [nose - 230, 0.42 * bn, -0.62 * hn]], [[nose - 340, -0.42 * bn, 0.3 * hn], [nose - 340, 0.42 * bn, 0.3 * hn]]], 90, 'yellow', 14),
      spread.map((y, i) => [round(`giekkop-schijf-${i + 1}`, 'y', [[y - 24, 60], [y + 24, 60], [y + 24, 0.3 * sheave], [y + 10, 0.32 * sheave], [y + 10, sheave / 2 - 50], [y + 24, sheave / 2 - 36], [y + 24, sheave / 2], [y + 9, sheave / 2 - 26], [y - 9, sheave / 2 - 26], [y - 24, sheave / 2], [y - 24, sheave / 2 - 36], [y - 10, sheave / 2 - 50], [y - 10, 0.32 * sheave], [y - 24, 0.3 * sheave]], 'grey', [nose, 0, 0])]),
      both((s, i) => { const y = s * 0.16 * bn; return round(`giekkop-geleideschijf-${i + 1}`, 'y', [[y - 22, 0], [y + 22, 0], [y + 22, 0.32 * sheave], [y, 0.27 * sheave], [y - 22, 0.32 * sheave]], 'grey', [nose - 180, 0, 0.56 * hn + 40]); }),
      both((s, i) => side(`giekkop-geleidelip-${i + 1}`, [[nose - 330, 0.4 * hn], [nose - 40, 0.4 * hn], [nose - 120, 0.56 * hn + 110, 60], [nose - 240, 0.56 * hn + 110, 60]], s > 0 ? 0.3 * bn : -0.3 * bn - 24, s > 0 ? 0.3 * bn + 24 : -0.3 * bn, 'yellow')),
      disc('giekkop-geleideas', 'y', 60, -0.3 * bn - 40, 0.3 * bn + 40, 'chrome', [nose - 180, 0, 0.56 * hn + 40], 6),
      disc('giekkop-as', 'y', 118, -0.42 * bn - 74, 0.42 * bn + 74, 'chrome', [nose, 0, 0], 10), both((s, i) => disc(`giekkop-asplaat-${i + 1}`, 'y', 230, s > 0 ? 0.42 * bn + 40 : -0.42 * bn - 58, s > 0 ? 0.42 * bn + 58 : -0.42 * bn - 40, 'yellow', [nose, 0, 0], 8)),
      rods('giekkop-pen', both((s) => [[nose + 60, s * (0.42 * bn + 44), -0.62 * hn], [nose + 60, s * (0.42 * bn - 60), -0.62 * hn]]), 90, 'chrome', 14),
      rods('giekkop-windmeter', [[[nose - 330, 0.3 * bn, 0.45 * hn], [nose - 330, 0.3 * bn, 0.5 * hn + 420]], ...[0, 1, 2].map((i) => (i * 2 * Math.PI) / 3).map((t) => [[nose - 330, 0.3 * bn, 0.5 * hn + 410], [nose - 330 + 110 * Math.cos(t), 0.3 * bn + 110 * Math.sin(t), 0.5 * hn + 410]])], 18, 'dark'),
      beacon('giekkop-licht', [nose - 330, -0.3 * bn, 0.48 * hn]), lamp('giekkop-lamp', [nose - 280, -0.42 * bn - 110, -0.2 * hn], 120)),
  ];
  const carried = [
    rods('hijskabel', [[[-300, 0, h / 2 + 60], [`${Lh} - 180`, 0, h / 2 + 60]]], 24, 'rope', 8),
    // The rollers that carry the rope over the first section.
    rods('hijskabel-steun', [base - 200, 0.5 * base].flatMap((x) => [...both((s) => [[x, s * 110, h / 2 - 10], [x, s * 110, h / 2 + 130]]), [[x, -110, h / 2 + 130], [x, 110, h / 2 + 130]]]), 30, 'dark'), rods('hijskabel-rol', [base - 200, 0.5 * base].map((x) => [[x, -96, h / 2 + 18], [x, 96, h / 2 + 18]]), 56, 'light', 14),
    rods('giek-leiding', both((s) => [0, 1].map((k) => [[200, s * (b / 2 + 20), 0.12 * h + 44 * k], [base - 360, s * (b / 2 + 20), 0.12 * h + 44 * k]])).flat(), 30, 'hose'),
    rods('giek-leidingklem', both((s) => Array.from({ length: 5 }, (_, i) => 500 + (i * (base - 1200)) / 4).map((x) => [[x, s * (b / 2 - 4), 0.12 * h + 22], [x, s * (b / 2 + 40), 0.12 * h + 22]])).flat(), 80, 'dark', 4),
    round('kabelhaspel', 'y', [[-b / 2 - 160, 0], [-b / 2 - 40, 0], [-b / 2 - 40, 310], [-b / 2 - 58, 310], [-b / 2 - 58, 210], [-b / 2 - 142, 210], [-b / 2 - 142, 310], [-b / 2 - 160, 310]], 'grey', [1500, 0, 0.05 * h]),
    rods('kabelhaspel-spaak', Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3).map((t) => [[1500 + 60 * Math.cos(t), -b / 2 - 166, 0.05 * h + 60 * Math.sin(t)], [1500 + 300 * Math.cos(t), -b / 2 - 166, 0.05 * h + 300 * Math.sin(t)]]), 22, 'dark'),
    lamp('giek-lamp', [base - 420, b / 2 + 110, -0.42 * h], 130), rods('giek-lampsteun', [[[base - 450, b / 2 - 20, -0.36 * h], [base - 450, b / 2 + 110, -0.42 * h]]], 34, 'dark'),
    block('giek-ramlip', [boom.reach - 260, boom.reach + 260], [-150, 150], [-h / 2 - 160, -0.4 * h], 'yellow', 60),
  ];
  return { poses, sections, head, carried, base, slide, sheave, spread, bn, hn, name, last, nose };
}

/**
 * The luffing cylinder between its foot on the upper structure and the boom, as a barrel and rods of
 * one length; `a` and `b` are places as formulas in the same pose.
 */
export function luffingRam(id, a, b, d, barrel) {
  const way = a.map((v, i) => `((${b[i]}) - (${v}))`);
  const long = `sqrt(${way[0]} * ${way[0]} + ${way[2]} * ${way[2]})`;
  const at = (mm) => [`${a[0]} + ${mm} * ${way[0]} / ${long}`, 0, `${a[2]} + ${mm} * ${way[2]} / ${long}`];
  return [rods(`${id}-huis`, [[a, at(barrel)]], d, 'yellow', 28), rods(`${id}-kraag`, [[at(barrel - 150), at(barrel + 20)]], R(1.14 * d), 'yellow', 28), rods(`${id}-kop`, [[at(barrel + 18), at(barrel + 40)]], R(0.96 * d), 'dark', 28), rods(`${id}-stang`, [[at(barrel + 38), b]], R(0.7 * d), 'chrome', 28),
    rods(`${id}-leiding`, [[at(160), at(barrel - 160)]].map(([p, q]) => [[p[0], R(d / 2 + 24), p[2]], [q[0], R(d / 2 + 24), q[2]]]), 34, 'light', 8)];
}

/** A hook block with n sheaves of d on an axle at z = 0; from `double` on a hook with two horns. */
export function blockOf(id, d, n, { double = false, paint = 'yellow' } = {}) {
  const w = n * 0.13 * d + 50;
  const k = 0.26 * d;
  const wang = [[-0.6 * d, 0.05 * d], [-0.44 * d, 0.56 * d], [0.44 * d, 0.56 * d], [0.6 * d, 0.05 * d], [0.42 * d, -0.95 * d], [-0.42 * d, -0.95 * d]];
  const horn = (s) => [[0, -1.02 * d], [0, -1.02 * d - 1.5 * k], [s * 0.35 * k, -1.02 * d - 3.1 * k], [s * 1.5 * k, -1.02 * d - 3.3 * k], [s * 1.95 * k, -1.02 * d - 1.9 * k]];
  const single = [[0, -1.02 * d], [0, -1.02 * d - 1.2 * k], [-1.1 * k, -1.02 * d - 2.2 * k], [-1.1 * k, -1.02 * d - 3.6 * k], [1.1 * k, -1.02 * d - 3.6 * k], [1.1 * k, -1.02 * d - 2.3 * k]];
  const hook = (name, path, r) => node(name, 'bar', { path: path.map((p) => p.map(R)), d: R(0.62 * k), di: 0, r: R(r), y: 0, count: 1, step: 0 }, { material: 'dark' });
  return [
    both((s, i) => [side(`${id}-wang-${i + 1}`, wang.map((p) => [...p, 0.15 * d]), s > 0 ? w / 2 : -w / 2 - 34, s > 0 ? w / 2 + 34 : -w / 2, paint),
      side(`${id}-streep-${i + 1}`, [[-0.38 * d, -0.86 * d], [0.38 * d, -0.86 * d], [0.4 * d, -0.62 * d], [-0.4 * d, -0.62 * d]], s > 0 ? w / 2 + 33 : -w / 2 - 37, s > 0 ? w / 2 + 37 : -w / 2 - 33, 'warn'),
      disc(`${id}-asplaat-${i + 1}`, 'y', 0.36 * d, s > 0 ? w / 2 + 34 : -w / 2 - 50, s > 0 ? w / 2 + 50 : -w / 2 - 34, 'dark', [0, 0, 0], 6)]),
    Array.from({ length: n }, (_, i) => { const y = (i - (n - 1) / 2) * 0.13 * d; const e = 0.052 * d; return round(`${id}-schijf-${i + 1}`, 'y', [[y - e, 0.1 * d], [y + e, 0.1 * d], [y + e, 0.2 * d], [y + 0.4 * e, 0.22 * d], [y + 0.4 * e, 0.4 * d], [y + e, 0.43 * d], [y + e, d / 2], [y + 0.4 * e, 0.45 * d], [y - 0.4 * e, 0.45 * d], [y - e, d / 2], [y - e, 0.43 * d], [y - 0.4 * e, 0.4 * d], [y - 0.4 * e, 0.22 * d], [y - e, 0.2 * d]], 'grey'); }),
    disc(`${id}-as`, 'y', 0.2 * d, -w / 2 - 62, w / 2 + 62, 'chrome', [0, 0, 0], 8),
    // Bows over the sheaves keep the rope in its groove.
    rods(`${id}-beugel`, both((s) => [[s * 0.42 * d, -w / 2, 0.42 * d], [s * 0.42 * d, w / 2, 0.42 * d]]), 34, 'grey', 10), rods(`${id}-bout`, both((s) => both((q) => [[q * 0.3 * d, s * (w / 2 + 30), -0.72 * d], [q * 0.3 * d, s * (w / 2 + 50), -0.72 * d]])).flat(), 54, 'light', 6),
    block(`${id}-traverse`, [-0.34 * d, 0.34 * d], [-w / 2, w / 2], [-0.95 * d, -0.62 * d], 'grey', 20),
    round(`${id}-moer`, 'z', [[-1.14 * d, 0], [-0.94 * d, 0], [-0.94 * d, 0.19 * d], [-1.1 * d, 0.19 * d], [-1.14 * d, 0.16 * d]], 'grey'),
    double ? both((s, i) => hook(`${id}-haak-${i + 1}`, horn(s), 0.5 * k)) : [hook(`${id}-haak`, single, 0.72 * k)],
    double ? rods(`${id}-klep`, both((s) => [[s * 0.3 * k, 0, -1.02 * d - 1.4 * k], [s * 1.7 * k, 0, -1.02 * d - 2.1 * k]]), 20, 'chrome') : rods(`${id}-klep`, [[[0.15 * k, 0, -1.02 * d - 1.4 * k], [1.0 * k, 0, -1.02 * d - 2.5 * k]]], 22, 'chrome'),
  ];
}
