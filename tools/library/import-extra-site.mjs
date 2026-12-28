// Makes what else stands on and round a building site: concrete pumps with a boom that unfolds,
// crawler cranes with a lattice boom and their load charts, a mortar silo, a mezzanine floor, site
// signs, loose trailers, storage areas, parking islands, ram posts, people and a few loose things.
// The main sizes come from the sheets that each component names; the shape between them is our own.
//   node tools/library/import-extra-site.mjs
import { beacon, blockOf, body, driverCab, lamp, luffingRam, operatorCab, winch } from './crane-parts.mjs';
import { IFC, SFB, T, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { across, axles, block, both, disc, eased, lattice, line, on, painted, plan, pose, ringed, rods, round, side, wheel } from './machines.mjs';
import { dressed } from './paints.mjs';
import { facing, loft, ring, upright } from './shapes.mjs';

const READ = '2026-12-28';
const R = Math.round;
const deg = Math.PI / 180;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const dutch = (v) => String(v).replace('.', ',');
const REASON = 'Materieel voor de uitvoering; NL-SfB deelt onderdelen van het gebouw in.';
const YARD = 'De NL-SfB geldt voor gebouwen; dit object staat op het terrein.';
const PROXY = [IFC('IfcBuildingElementProxy'), { system: 'NL-SfB 2005', reason: REASON }];
const yes = (name, symbol, nl, en, value = true) => ({ name, symbol, kind: 'boolean', unit: '1', role: 'instance', default: { boolean: value }, names: T(nl, en) });
const turned = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
const share = (name, symbol, nl, en, value) => ({ name, symbol, kind: 'number', unit: '%', role: 'instance', default: { number: value }, minimum: 0, maximum: 100, names: T(nl, en) });
const wide = (name, symbol, nl, en, value, minimum, maximum) => ({ ...free(name, symbol, nl, en, value, minimum), maximum });
const count = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
const worked = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'computed', names: T(nl, en) });
const number = (name, symbol, nl, en) => ({ name, symbol, kind: 'integer', unit: '1', role: 'fixed', names: T(nl, en) });
const mass = (name, symbol, nl, en) => ({ name, symbol, kind: 'number', unit: 'kg', role: 'fixed', names: T(nl, en) });
const bar = (id, path, d, paint, r = 0, { y = 0, di = 0, dx = 0, dy = 0, dz = 0, out = false } = {}) => node(id, 'bar', { path, d, di, r, y, count: 1, step: 0, dx, dy, dz }, { material: paint, ...(out ? { axis: 'y' } : {}) });
/** Parts that are only there while `when` holds, in a pose of their own. */
const shown = (id, when, within, ...parts) => [pose(id, { countX: `if(${when}, 1, 0)` }, within), on(id, ...parts)];
/** Everything that stands in no pose yet put in one, places included. */
const within = (place, ...parts) => parts.flat(9).filter(Boolean).map((n) => ((n.type !== 'pose@1' && ['outline@1', 'circle@1', 'rectangle@1', 'place@1'].includes(n.type)) || n.inputs.some((i) => i.name === 'pose') ? n : { ...n, inputs: [...n.inputs, { name: 'pose', from: `${place}.pose` }] }));
/** A smooth line through points, for a hose. */
const smooth = (points, n = 5) => line(...points.slice(0, -1).flatMap((p, i) => { const [a, b, c] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]]; return range(n).map((k) => k / n).map((t) => p.map((v, j) => R(0.5 * (2 * v + (b[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * b[j] - c[j]) * t * t + (3 * v - a[j] - 3 * b[j] + c[j]) * t * t * t)))); }), points.at(-1));
const OWN = { name: 'OpenAEC', consulted: READ, use: 'Eigen maten als voorbeeld' };
const source = (name, url, use) => ({ name, url, consulted: READ, use });

/** A component from parts with a paint. */
const make = ({ parts, id, name, text, folder = 'terrein', category = 'site', lod = 350, preview, material = 'staal', classification = PROXY, ...rest }) => {
  // Paints of machines first; what is left has a paint of furniture and people.
  const made = painted(...parts);
  const { nodes, colours } = dressed(made.nodes);
  return { id, name, text, folder, category, lod, preview, material, classification, nodes, colours: { ...made.colours, ...colours }, ...rest };
};

// A lorry for a body of any kind: a forward-control cab over its front wheels, a frame, wheels, tanks and
// lights. Its front is at `front`, its rear at `rear`; it all stands in the pose `wagen`.
const LOW = ['cabine-bumper', 'cabine-koplamp', 'cabine-lamp', 'cabine-lamprand', 'cabine-knipperlicht', 'cabine-mistlamp', 'cabine-kenteken', 'cabine-sleepoog', 'cabine-trede', 'cabine-tredebeugel', 'cabine-grille', 'cabine-grille-lamel', 'cabine-antenne'];
function lorry({ front, steer, drive, rear, depth = 1720, top = 3020, D = 1010, W = 315, paint = 'white' }) {
  const B = 2500; const half = B / 2 - 20; const track = B - W - 40;
  const [z0, first] = [1050, steer[0]];
  const cab = driverCab(front, 2 * half, z0, top, depth, paint, { cut: 0 }).flat(9).filter((n) => n && !LOW.some((l) => n.id.replace(/-vorm$/, '') === l || n.id.replace(/-\d+(-vorm)?$/, '') === l));
  const all = [...steer, ...drive];
  const guard = (id, x, a, b, [y0, y1], r = D / 2 + 70) => { const arc = (q) => range(15).map((i) => (a + (i * (b - a)) / 14) * deg).map((t) => [R(x + q * Math.cos(t)), R(D / 2 + q * Math.sin(t))]); return side(id, [...arc(r + 26), ...arc(r).reverse()], y0, y1, 'dark'); };
  const step = first + D / 2 + 90;
  return [
    cab,
    on('cabine-vorm',
      body('voorfront', [[330, front - 640, front - 30, B - 220, 14, 7], [380, step, front + 30, B - 50, 14, 7], [740, step, front + 46, B - 40, 14, 7], [780, step, front + 20, B - 50, 14, 7]], 'grey'),
      body('voorpaneel', [[770, step, front + 2, B - 60, 14, 7], [z0 + 20, step, front + 4, B - 56, 14, 7]], paint),
      both((s, i) => body(`koplamp-${i + 1}`, [[500, front - 60, front + 34, 440, 8, 6, s * (half - 260)], [520, front - 60, front + 58, 470, 8, 6, s * (half - 260)], [680, front - 60, front + 58, 470, 8, 6, s * (half - 260)], [700, front - 60, front + 34, 440, 8, 6, s * (half - 260)]], 'pane'))),
    both((s, i) => [0, 1].map((k) => disc(`koplampglas-${2 * i + k + 1}`, 'x', 118, front + 44, front + 64, 'lamp', [0, s * (half - 170 - k * 150), 600], 6))),
    both((s, i) => block(`richtinglicht-${i + 1}`, [front - 70, front + 40], [s * (half - 60) - 40, s * (half - 60) + 40], [540, 660], 'amber', 12)),
    block('grille', [front - 60, front + 14], [-0.34 * B, 0.34 * B], [800, 1560], 'dark'),
    rods('grille-lamel', range(6).map((i) => [[front + 16, -0.33 * B, 850 + i * 130], [front + 16, 0.33 * B, 850 + i * 130]]), 34, paint, 8),
    block('kenteken', [front + 40, front + 54], [-260, 260], [420, 530], 'plate'),
    both((s, i) => [0, 1].map((k) => block(`instap-${2 * i + k + 1}`, [step + 60, front - 330], s > 0 ? [half - 250, half + 12] : [-half - 12, 250 - half], [440 + k * 330, 470 + k * 330], 'tread'))),
    // Frame rails, cross members, axles and springs.
    both((s, i) => across(`langsligger-${i + 1}`, [[s * 350, 760], [s * 430, 760], [s * 430, 772], [s * 362, 772], [s * 362, 1028], [s * 430, 1028], [s * 430, 1040], [s * 350, 1040]], rear + 60, front - 200, 'dark')),
    rods('dwarsdrager', range(6).map((i) => rear + 200 + (i * (front - 900 - rear)) / 5).map((x) => [[x, -350, 900], [x, 350, 900]]), 120, 'dark', 4),
    rods('bladveer', all.flatMap((x) => both((s) => [[x - 480, s * 480, D / 2 + 180], [x + 480, s * 480, D / 2 + 180]])), 76, 'dark', 4),
    axles('voorwiel', steer, track, D, W, { nuts: 10 }, 'wagen'), axles('achterwiel', drive, track, D, W, { nuts: 10, rim: 0.56 }, 'wagen'),
    rods('achterwiel-binnen', drive.flatMap((x) => both((s) => [[x, s * (track / 2 - W / 2 - 30), D / 2], [x, s * (track / 2 - 1.5 * W - 20), D / 2]])), D - 14, 'rubber', 32),
    steer.flatMap((x, i) => both((s, k) => guard(`spatbord-voor-${2 * i + k + 1}`, x, i ? 15 : 4, 176, s > 0 ? [half - W - 60, half + 6] : [-half - 6, W + 60 - half]))),
    drive.flatMap((x, i) => both((s, k) => guard(`spatbord-achter-${2 * i + k + 1}`, x, i ? 40 : 12, i === drive.length - 1 ? 168 : 140, s > 0 ? [half - 2 * W - 60, half] : [-half, 2 * W + 60 - half]))),
    both((s, i) => block(`spatlap-${i + 1}`, [Math.min(...drive) - D / 2 - 88, Math.min(...drive) - D / 2 - 78], s > 0 ? [half - 2 * W - 30, half - 10] : [10 - half, 2 * W + 30 - half], [240, 760], 'rubber')),
    // The rear: a bar against running under, lamps and a number plate.
    block('achterbumper', [rear + 40, rear + 150], [60 - half, half - 60], [520, 640], 'grey', 14),
    rods('achterbumper-arm', both((s) => [[rear + 100, s * 390, 600], [rear + 260, s * 390, 860]]), 90, 'dark', 4),
    both((s, i) => [block(`achterlicht-huis-${i + 1}`, [rear + 10, rear + 42], s > 0 ? [half - 480, half - 70] : [70 - half, 480 - half], [535, 625], 'dark', 8), ...[['signal', 420], ['amber', 320], ['lamp', 225], ['signal', 130]].map(([glow, y], k) => disc(`achterlicht-${4 * i + k + 1}`, 'x', 78, rear - 2, rear + 12, glow, [0, s * (half - y), 580], 4))]),
    block('kenteken-achter', [rear + 26, rear + 42], [-260, 260], [525, 635], 'plate'),
  ];
}
/** A box beside the frame with a door, a handle and two hinges at its outer side. */
function chest(id, [x0, x1], s, [z0, z1], paint = 'light', y = 1236, deep = 560) {
  const out = s * y;
  return [block(id, [x0, x1], s > 0 ? [y - deep, y] : [-y, deep - y], [z0, z1], paint, 26), rods(`${id}-naad`, ringed([x0 + 45, out, z0 + 45], [x1 - 45, out, z0 + 45], [x1 - 45, out, z1 - 45], [x0 + 45, out, z1 - 45]), 9, 'dark', 6),
    rods(`${id}-greep`, [[[(x0 + x1) / 2 - 60, out + s * 8, z0 + 95], [(x0 + x1) / 2 + 60, out + s * 8, z0 + 95]]], 26, 'dark', 8)];
}

// ---------------------------------------------------------------------------------------------
// Concrete pumps. The boom is a chain of arms: each stands in the pose of the one before it, folded
// back under it on the road. Its angle is how far it has opened: 0 is folded, 180 is straight on.
// ---------------------------------------------------------------------------------------------
const WORK = (name) => `if(werk, ${name}, 0)`;

/** A leg that swings out of the side of the lorry, slides out and puts its jack down. */
function swingLeg(id, [x0, y0], [x1, y1], { low, length, foot }) {
  const s = Math.sign(y1);
  const [long, out] = [Math.hypot(x1 - x0, y1 - y0), Math.atan2(y1 - y0, x1 - x0) / deg];
  // It lies backwards on the road and swings over the outside.
  const home = 180 * s;
  const near = length;
  const [turn, way, jack] = [`${id}-plaats`, `${id}-schuif-1`, `${id}-poot`];
  const n = 'if(werk, st, 0)';
  return [
    round(`${id}-scharnier`, 'z', [[low - 60, 0], [low + 400, 0], [low + 400, 90], [low + 380, 115], [low - 40, 115], [low - 60, 90]], 'grey', [x0, y0, 0]),
    pose(turn, { dx: x0, dy: y0, swing: `${home} - ${R((home - out) * 100) / 100} * min(1, ${n} / 45)` }, 'wagen'),
    pose(way, { dx: `${R(long - near)} * min(1, max(0, (${n} - 45) / 35))` }, turn), pose(jack, { dz: `420 * (1 - min(1, max(0, (${n} - 80) / 20)))` }, way),
    on(turn, side(`${id}-koker`, [[60, low - 10], [near - 260, low + 20], [near - 260, low + 320], [60, low + 350]], -105, 105, 'grey', 20), block(`${id}-kraag`, [near - 330, near - 240], [-122, 122], [low + 2, low + 338], 'grey', 16),
      rods(`${id}-zwenkram-huis`, [[[180, -s * 160, low + 170], [780, -s * 150, low + 170]]], 90, 'grey', 16), rods(`${id}-zwenkram-stang`, [[[780, -s * 150, low + 170], [1080, -s * 145, low + 170]]], 54, 'chrome', 14)),
    on(way, block(`${id}-balk`, [Math.max(200, near - (long - near) - 700), near - 90], [-80, 80], [low + 45, low + 295], 'light', 14), block(`${id}-streep`, [near - 236, near - 110], [-84, 84], [low + 41, low + 299], 'hazard', 14),
      round(`${id}-cilinder`, 'z', [[low - 330, 0], [low + 420, 0], [low + 420, 70], [low + 400, 92], [low - 300, 92], [low - 330, 80]], 'light', [near, 0, 0]), disc(`${id}-kap`, 'z', 130, low + 420, low + 438, 'signal', [near, 0, 0], 6)),
    on(jack, disc(`${id}-stang`, 'z', 118, 130, low - 260, 'chrome', [near, 0, 0]), round(`${id}-kogel`, 'z', [[60, 0], [160, 0], [152, 60], [120, 78], [80, 62]], 'dark', [near, 0, 0]),
      round(`${id}-voet`, 'z', [[0, 0], [70, 0], [70, 78], [110, 84], [110, 108], [60, 116], [32, foot / 2 - 30], [28, foot / 2], [0, foot / 2]], 'grey', [near, 0, 0])),
  ];
}
/** A leg that only comes straight down, at the rear of a small pump. */
const straightLeg = (id, x, y, foot) => [pose(`${id}-poot`, { dz: '420 * (1 - min(1, max(0, (if(werk, st, 0) - 80) / 20)))' }, 'wagen'),
  round(`${id}-cilinder`, 'z', [[620, 0], [1450, 0], [1450, 74], [1430, 96], [650, 96], [620, 84]], 'light', [x, y, 0]), block(`${id}-beugel`, [x - 130, x + 130], y > 0 ? [y - 300, y - 60] : [y + 60, y + 300], [800, 1100], 'grey', 20),
  on(`${id}-poot`, disc(`${id}-stang`, 'z', 118, 130, 900, 'chrome', [x, y, 0]), round(`${id}-voet`, 'z', [[0, 0], [150, 0], [140, 78], [110, 84], [60, 116], [32, foot / 2 - 30], [28, foot / 2], [0, foot / 2]], 'grey', [x, y, 0]))];

function pump(c) {
  const n = c.arms.length;
  const [front, rear] = [c.front, c.front - c.length];
  const L = c.arms.map((a) => a.long); const h = c.arms.map((a) => [a.high, a.end]); const b = c.arms.map((a) => a.wide);
  const g = (i) => (i % 2 ? 1 : -1); // the side of an arm where the next one lies: under the first, above the second
  const d = range(n - 1).map((i) => Math.max(h[i][1] / 2 + h[i + 1][0] / 2, h[i][0] / 2 + h[i + 1][1] / 2) + 34);
  const [pv, pz] = [350, c.pivot ?? 3990 - h[0][0] / 2 - 40];
  const W = range(n).map((i) => WORK(`w${i + 1}`));
  const pipeAt = range(n).map((i) => -(i ? b[i - 1] / 2 + 150 : b[0] / 2 + 175));
  const P = 'light';
  const arm = (i) => {
    const [long, [h0, h1], w, k] = [L[i], h[i], b[i], i + 1];
    const last = i === n - 1;
    const half = (x) => R((h0 + ((h1 - h0) * x) / long) / 2);
    const r = R(Math.min(0.8 * (d[i] ?? 0), 330));
    const base = R(Math.max(700, long - Math.min(2600, 0.42 * long)));
    const Y = w / 2 + 96; // where the ram for the next arm runs
    const at = pipeAt[i];
    const body_ = [
      side(`arm-${k}-koker`, [[-0.42 * h0, -0.3 * h0, 50], [-0.1 * h0, -h0 / 2, 60], [0.12 * long, -h0 / 2, 60], [long + (last ? 60 : -120), -h1 / 2, 20], [long + (last ? 60 : -120), h1 / 2, 20], [0.12 * long, h0 / 2, 60], [-0.1 * h0, h0 / 2, 60], [-0.42 * h0, 0.3 * h0, 50]], -w / 2, w / 2, P),
      // Weld seams along the edges and stiffeners round the section.
      rods(`arm-${k}-las`, both((s) => both((q) => [[0.12 * long, s * (w / 2 + 2), q * (h0 / 2 - 14)], [long - 160, s * (w / 2 + 2), q * (h1 / 2 - 14)]])).flat(), 15, P, 6),
      rods(`arm-${k}-rib`, range(Math.max(2, R(long / 1900))).map((q, _, all) => 0.16 * long + (q * 0.7 * long) / (all.length - 1)).flatMap((x) => { const z = half(x); return ringed([x, -w / 2, -z], [x, w / 2, -z], [x, w / 2, z], [x, -w / 2, z]); }), 26, P, 4),
      disc(`arm-${k}-pen`, 'y', i ? 118 : 150, -(w / 2 + (i ? 96 : 100)), w / 2 + (i ? 96 : 100), 'chrome', [0, 0, 0], 8),
      disc(`arm-${k}-naaf`, 'y', i ? 230 : 300, -w / 2 - 16, w / 2 + 16, P, [0, 0, 0], 8),
      // The concrete pipe along the right side, with couplings and brackets.
      bar(`arm-${k}-leiding`, last ? [[0, 0], [long + 170, 0]] : [[0, 0], [long - 420, 0], [long, g(i) * d[i]]].map((p) => p.map(R)), 133, 'grey', last ? 0 : 200, { y: at }),
      rods(`arm-${k}-koppeling`, range(Math.max(1, R(long / 3000)) + 1).map((q, _, all) => 330 + (q * (long - 950)) / (all.length - 1)).map((x) => [[x - 45, at, 0], [x + 45, at, 0]]), 178, 'dark', 14),
      rods(`arm-${k}-beugel`, range(Math.max(2, R(long / 2200))).map((q, _, all) => 700 + (q * (long - 1500)) / (all.length - 1)).map((x) => [[x, at, 0], [x, -w / 2, 0]]), 46, 'dark', 4),
      i ? rods(`arm-${k}-draaistuk`, [[[0, pipeAt[i] - 80, 0], [0, pipeAt[i - 1] - (c.arms[i].aside ?? 0) + 76, 0]]].filter(([[, p], [, q]]) => Math.abs(p - q) > 1), 172, 'dark', 16) : null,
    ];
    if (last) return on(`arm-${k}`, body_, block(`arm-${k}-kopplaat`, [long + 60, long + 100], [-w / 2 - 10, w / 2 + 10], [-h1 / 2 - 10, h1 / 2 + 10], 'hazard', 0), rods(`arm-${k}-slangbeugel`, [[[long + 40, -w / 2, 0], [long + 40, at, 0]]], 60, 'dark', 4),
      rods(`arm-${k}-bocht`, [[[long + 170, at - 76, 0], [long + 170, at + 76, 0]]], 176, 'dark', 16));
    const aside = c.arms[i + 1].aside ?? 0;
    const pin = [long, g(i) * d[i]];
    const cheek = [[long - 900, g(i) * (half(long - 900) - 30)], [long - 700, -g(i) * (half(long - 700) - 20)], [long - 60, -g(i) * (h1 / 2 - 10), 60], [long + 150, pin[1] - g(i) * 60, 90], [long + 130, pin[1] + g(i) * 130, 110], [long - 140, pin[1] + g(i) * 120, 100]];
    const ordered = g(i) > 0 ? [...cheek].reverse() : cheek;
    const barrel = R(long - base - r - 330);
    const [near, open] = [c.arms[i + 1].open, c.arms[i + 1].open / 2];
    return [on(`arm-${k}`, body_, both((s, j) => side(`arm-${k}-wang-${j + 1}`, ordered, s > 0 ? w / 2 : -w / 2 - 26, s > 0 ? w / 2 + 26 : -w / 2, P)),
      block(`arm-${k}-ramsteun`, [base - 90, base + 90], [w / 2 - 4, Y + 70], [-60, 60], P, 24)),
      pose(`ram-${k + 1}-plaats`, { dy: Y }, `arm-${k}`),
      on(`ram-${k + 1}-plaats`, luffingRam(`ram-${k + 1}`, [base, 0, 0], [`${long} + ${r} * cos(${W[i + 1]})`, 0, `${g(i)} * (${R(d[i])} - ${r} * sin(${W[i + 1]}))`], R(Math.max(74, 0.3 * h1)), barrel).map((p) => ({ ...p, inputs: p.inputs.map((q) => (q.name === 'material' && q.text === 'yellow' ? { ...q, text: 'grey' } : q)) })).filter((p) => !p.id.endsWith('-leiding'))),
      // The hinge: a foot half-way the angle, so that the arm itself turns the same way up and down.
      pose(`scharnier-${k + 1}`, { lean: g(i) * (180 - open), dx: pin[0], dy: aside, dz: pin[1] }, `arm-${k}`), pose(`arm-${k + 1}`, { lean: `${-g(i)} * (${W[i + 1]} - ${open})` }, `scharnier-${k + 1}`),
      on(`arm-${k + 1}`, side(`arm-${k + 1}-kruk`, [[70, -110, 80], [70, 110, 80], [-r - 60, 70, 60], [-r - 60, -70, 60]].reverse(), Y - 34 - aside, Y - 6 - aside, P), disc(`arm-${k + 1}-krukpen`, 'y', 78, Y - 46 - aside, Y + 52 - aside, 'chrome', [-r, 0, 0], 6),
        aside ? disc(`arm-${k + 1}-koppelbuis`, 'y', 210, Math.min(0, -aside) - w / 2 + 10, b[i + 1] / 2, P, [0, 0, 0], 8) : null)];
  };
  // The angle of the last arm with the ground.
  const last = `(${W[0]}${range(n - 1).map((i) => ` + ${g(i)} * (180 - ${W[i + 1]})`).join('')})`;
  const reach0 = 700;
  const under = R(h[0][0] / 2 + 60);
  const ramBase = [380, 0, 1960];
  const top0 = [`${-pv} + ${reach0} * cos(${W[0]}) + ${under} * sin(${W[0]})`, 0, `${pz} + ${reach0} * sin(${W[0]}) - ${under} * cos(${W[0]})`];
  const barrel0 = R(Math.hypot(-pv + reach0 - ramBase[0], pz - under - ramBase[2]) - 90);
  const w0 = b[0] / 2 + 16;
  const cheek0 = [[-560, 1850], [520, 1850], [430, 2450, 160], [-pv + 210, pz - 60, 90], [-pv + 150, pz + 170, 120], [-pv - 170, pz + 170, 120], [-pv - 330, pz - 400, 200]];
  const legs = [...both((s, i) => swingLeg(`stempel-${i + 1}`, [c.legs.front[0], s * 1090], [c.legs.front[1], (s * c.wideFront) / 2], { low: 1130, length: c.legs.front[2], foot: 420 })),
    ...both((s, i) => (c.legs.rear.length === 1 ? straightLeg(`stempel-${i + 3}`, c.legs.rear[0], (s * c.wideRear) / 2, 420) : swingLeg(`stempel-${i + 3}`, [c.legs.rear[0], s * 1090], [c.legs.rear[1], (s * c.wideRear) / 2], { low: 1130, length: c.legs.rear[2], foot: 420 })))];
  // The boxes over the wheels, in stretches of some 1.2 m.
  const [bx0, bx1] = [rear + 1650, -900];
  const boxes = R((bx1 - bx0) / 1250);
  const hopper = [rear + 60, rear + 1080];
  const rest = -(L[0] - 1500);
  const lowest = range(n).reduce((z, i) => { const up = pz - range(i).reduce((t, q) => t + d[q], 0); return Math.min(z, up - h[i][0] / 2); }, 9999);
  const asideAll = -range(n).reduce((t, i) => t + (c.arms[i].aside ?? 0), 0);
  const between = Math.max(...c.steer) - Math.min(...c.steer);
  const parts = [
    pose('wagen', { swing: 180 }), on('wagen', lorry({ front, steer: c.steer, drive: c.drive, rear }), legs,
      // Pedestal and slewing ring.
      block('onderframe', [rear + 1300, 760], [-560, 560], [1040, 1130], 'grey'),
      block('voetstuk', [-640, 640], [-760, 760], [1044, 1640], 'grey', 60), rods('voetstuk-rib', both((s) => [-420, 0, 420].map((x) => [[x, s * 770, 1100], [x, s * 620, 1640]])).flat(), 60, 'grey', 4),
      disc('draaikrans', 'z', 1240, 1640, 1720, 'dark', [0, 0, 0], 10), rods('draaikrans-bout', range(24).map((i) => i * 15 * deg).map((a) => [[570 * Math.cos(a), 570 * Math.sin(a), 1715], [570 * Math.cos(a), 570 * Math.sin(a), 1742]]), 34, 'light', 6),
      // Boxes, a walkway of tread plate between them, a rail and a ladder.
      pose('kast-links', {}, 'wagen', range(boxes).map((i) => [bx0 + (i * (bx1 - bx0)) / boxes, 0])), pose('kast-rechts', { swing: 180 }, 'wagen', range(boxes).map((i) => [-bx0 - ((i + 1) * (bx1 - bx0)) / boxes, 0])),
      ['links', 'rechts'].map((q) => on(`kast-${q}`, chest(`kast-${q}-1`, [8, (bx1 - bx0) / boxes - 8], 1, [1490, 1960], 'white', 1236, 440), rods(`kast-${q}-scharnier`, [0.25, 0.75].map((t) => (t * (bx1 - bx0)) / boxes).map((x) => [[x - 50, 1240, 1912], [x + 50, 1240, 1912]]), 26, 'dark', 8))),
      block('loopdek', [bx0, bx1], [-792, 792], [1480, 1510], 'tread'),
      both((s, i) => block(`kast-streep-${i + 1}`, [bx0 + 8, bx1 - 8], s > 0 ? [1232, 1240] : [-1240, -1232], [1476, 1488], 'dark')),
      c.legs.gaps.flatMap(([p, q], i) => both((s, k) => (i % 2 ? chest(`onderkist-${2 * i + k + 1}`, [p, q], s, [470, 1010], 'grey', 1200, 520) : [round(`tank-${2 * i + k + 1}`, 'x', [[p, 0], [q, 0], [q, 150], [q - 40, 250], [p + 40, 250], [p, 150]], s > 0 ? 'alu' : 'light', [0, s * 900, 760]), rods(`tank-band-${2 * i + k + 1}`, [0.25, 0.75].map((t) => p + t * (q - p)).map((x) => [[x - 25, s * 900, 760], [x + 25, s * 900, 760]]), 512, 'dark', 24)]))),
      rods('ladder', [...[0, 420].map((u) => [[bx0 - 330 + u, 1210, 620], [bx0 - 330 + u, 1210, 2650]]), ...range(5).map((i) => [[bx0 - 330, 1210, 660 + i * 270], [bx0 + 90, 1210, 660 + i * 270]])], 36, 'zinc', 10),
      // The rest for the folded boom.
      rods('steunbok', [...both((s) => [[rest, s * 330, 1500], [rest, s * 330, lowest - 110]]), [[rest, Math.min(0, asideAll) - 420, lowest - 70], [rest, 420, lowest - 70]], ...(asideAll ? [[[rest, asideAll - 330, 1500], [rest, asideAll - 330, lowest - 110]]] : [])], 110, 'grey', 4), block('steunbok-rubber', [rest - 70, rest + 70], [asideAll - 220, asideAll + 220], [lowest - 18, lowest - 1], 'rubber'),
      // The pump: two delivery cylinders, a water box, the hopper with its grate and the pipe to the turret.
      rods('pompcilinder', both((s) => [[rear + 980, s * 170, 760], [-700, s * 170, 980]]), 250, 'chrome', 24), rods('pompcilinder-ring', both((s) => [0.08, 0.5, 0.92].map((t) => [[rear + 980 + t * (-1680 - rear), s * 170, 760 + 220 * t], [rear + 1080 + t * (-1680 - rear), s * 170, 760 + 220 * (t + 0.01)]])).flat(), 300, 'grey', 24),
      bar('betonleiding', [[rear + 700, 650], [rear + 1100, 960], [rear + 1800, 1580], [-600, 1580]], 133, 'grey', 180, { y: 650 }), rods('betonleiding-koppeling', range(4).map((i) => rear + 1900 + (i * (-3200 - rear)) / 3).map((x) => [[x - 45, 650, 1580], [x + 45, 650, 1580]]), 178, 'dark', 14)),
    pose('trechter-vorm', { swing: 90 }, 'wagen'), on('trechter-vorm',
      body('trechter', [[500, hopper[0] + 330, hopper[1] - 230, 760, 9], [560, hopper[0] + 290, hopper[1] - 190, 860, 9], [1040, hopper[0], hopper[1], 1560, 14]], 'grey')),
    on('wagen', plan('trechter-rand', [[hopper[0] - 26, -806], [hopper[1] + 26, -806], [hopper[1] + 26, 806], [hopper[0] - 26, 806]], 1030, 1060, 'grey', 90),
      upright('trechter-opzet', [eased([[hopper[0], -780], [hopper[1], -780], [hopper[1], 780], [hopper[0], 780]], 90), eased([[hopper[0] + 30, -750], [hopper[1] - 30, -750], [hopper[1] - 30, 750], [hopper[0] + 30, 750]], 70)], 1060, 300, 'grey'),
      block('trechter-beton', [hopper[0] + 30, hopper[1] - 30], [-750, 750], [1060, 1130], 'ballast', 0),
      rods('trechter-rooster', [...range(13).map((i) => [[hopper[0] + 20, -660 + i * 110, 1330], [hopper[1] - 20, -660 + i * 110, 1330]]), ...range(3).map((i) => [[hopper[0] + 260 + i * 250, -760, 1330], [hopper[0] + 260 + i * 250, 760, 1330]])], 20, 'dark', 6),
      both((s, i) => [disc(`roerwerk-${i + 1}`, 'y', 260, s > 0 ? 560 : -820, s > 0 ? 820 : -560, 'dark', [(hopper[0] + hopper[1]) / 2, 0, 800], 14)]), rods('roerwerk-as', [[[(hopper[0] + hopper[1]) / 2, -640, 1150], [(hopper[0] + hopper[1]) / 2, 640, 1150]]], 80, 'dark', 12),
      block('spatrubber', [hopper[0] - 30, hopper[0] - 18], [-760, 760], [1360, 1680], 'rubber'), rods('spatrubber-beugel', both((s) => line([hopper[0] - 10, s * 740, 1200], [hopper[0] - 10, s * 740, 1690])).flat(), 34, 'dark', 8),
      both((s, i) => lamp(`werklamp-${i + 1}`, [rear + 1400, s * 1150, 2130], 120, -1)), rods('werklamp-paal', both((s) => [[rear + 1450, s * 1150, 1960], [rear + 1450, s * 1150, 2110]]), 34, 'dark'),
      both((s, i) => beacon(`zwaailicht-${i + 1}`, [bx0 + 200, s * 1080, 1962])), both((s, i) => block(`achterbord-${i + 1}`, [rear + 26, rear + 38], s > 0 ? [820, 1200] : [-1200, -820], [660, 1020], 'hazard')),
      rods('achterbord-beugel', both((s) => [[[rear + 50, s * 1000, 580], [rear + 50, s * 1000, 1000]]]).flat(), 50, 'dark', 4)),
    pose('boven', { swing: WORK('s') }, 'wagen'), pose('giekvoet', { swing: 180 }, 'boven'),
    on('giekvoet', round('draaikolom', 'z', [[1722, 0], [1880, 0], [1880, 520], [1840, 590], [1722, 590]], 'grey'),
      both((s, i) => side(`draaikolom-wang-${i + 1}`, cheek0, s > 0 ? w0 : -w0 - 44, s > 0 ? w0 + 44 : -w0, 'grey')),
      side('draaikolom-rug', [[-560, 1860], [-430, 1860], [-pv - 190, pz - 420, 200], [-pv - 330, pz - 400, 200]].map(([x, z, r]) => [x, z, r ?? 0]), -w0 + 2, w0 - 2, 'grey'),
      disc('draaikolom-naaf', 'y', 330, -w0 - 60, w0 + 60, 'grey', [-pv, 0, pz], 10), rods('draaikolom-voetpen', [[[ramBase[0], -w0 - 50, ramBase[2]], [ramBase[0], w0 + 50, ramBase[2]]]], 130, 'chrome', 16),
      bar('standpijp', [[-120, 1900], [-120, pz - 700], [-pv, pz]], 133, 'grey', 220, { y: pipeAt[0] }), rods('standpijp-draaistuk', [[[-120, pipeAt[0] - 70, 1900], [-120, -100, 1900]], [[-pv, pipeAt[0] - 80, pz], [-pv, pipeAt[0] + 60, pz]]], 172, 'dark', 16),
      luffingRam('ram-1', ramBase, top0, R(0.42 * h[0][0]), barrel0).filter((p) => !p.id.endsWith('-leiding')).map((p) => ({ ...p, inputs: p.inputs.map((q) => (q.name === 'material' && q.text === 'yellow' ? { ...q, text: 'grey' } : q)) }))),
    pose('arm-1', { lean: W[0], dx: -pv, dz: pz }, 'giekvoet'),
    on('arm-1', block('arm-1-ramoog', [reach0 - 130, reach0 + 130], [-70, 70], [-under - 60, -h[0][0] / 2 + 12], P, 30)),
    range(n).map(arm),
    // The end hose hangs straight down; on the road it lies back along the last arm.
    pose('slang', { dx: L[n - 1] + 170, dy: pipeAt[n - 1] - 150, lean: `if(werk, -90 - ${last}, 180)` }, `arm-${n}`),
    on('slang', round('eindslang', 'x', [[-90, 0], [3900, 0], [3900, 72], [3870, 84], [240, 78], [230, 92], [40, 92], [-60, 90], [-90, 60]], 'rubber'), rods('eindslang-touw', line([600, 90, 0], [1500, 100, 0], [2600, 90, 0]), 18, 'rope', 6)),
  ];
  const motion = {
    joints: [{ id: 'zwenken', kind: 'rotate', parameter: 's', pose: 'boven', axis: 'Z', needs: 'werk' },
      ...range(n).map((i) => ({ id: `arm-${i + 1}`, kind: 'rotate', parameter: `w${i + 1}`, pose: `arm-${i + 1}`, axis: 'Y', needs: 'werk' })),
      ...range(4).map((i) => `stempel-${i + 1}`).flatMap((id, i) => [...(i > 1 && c.legs.rear.length === 1 ? [] : [{ id: `${id}-draaien`, kind: 'rotate', parameter: 'st', pose: `${id}-plaats`, axis: 'Z', needs: 'werk' }, { id: `${id}-uit`, kind: 'slide', parameter: 'st', pose: `${id}-schuif-1`, axis: 'X', needs: 'werk' }]), { id: `${id}-neer`, kind: 'slide', parameter: 'st', pose: `${id}-poot`, axis: 'Z', needs: 'werk' }])],
    links: range(n).map((i) => { const r = i ? R(Math.min(0.8 * d[i - 1], 330)) : 0; const Y = i ? b[i - 1] / 2 + 96 : 0; return { id: `ram-${i + 1}`, kind: 'ram', parts: ['huis', 'kraag', 'kop', 'stang'].map((p) => `ram-${i + 1}-${p}`), from: i ? { pose: `ram-${i + 1}-plaats`, at: [R(Math.max(700, L[i - 1] - Math.min(2600, 0.42 * L[i - 1]))), 0, 0] } : { pose: 'giekvoet', at: ramBase }, to: i ? { pose: `arm-${i + 1}`, at: [-r, Y - (c.arms[i].aside ?? 0), 0] } : { pose: 'arm-1', at: [reach0, 0, -under] } }; }),
  };
  return make({
    id: `betonpomp-${c.id}m`, name: [`Betonpomp op vrachtwagen, ${c.id} m`, `Truck-mounted concrete pump, ${c.id} m`],
    text: [`Betonpomp op een vrachtwagen met ${3 + between > 3 && c.steer.length + c.drive.length === 4 ? 'vier' : 'drie'} assen, met een vouwgiek van ${n === 4 ? 'vier' : 'vijf'} armen, uitklapbare stempels en een vultrechter; de giek zwenkt en vouwt uit.`, `Concrete pump on a lorry with ${c.steer.length + c.drive.length === 4 ? 'four' : 'three'} axles, with a folding boom of ${n === 4 ? 'four' : 'five'} arms, outriggers that swing out and a hopper; the boom slews and unfolds.`],
    lod: 400, preview: 'standaard', parts, motion,
    parameters: [size('Rv', 'R_v', 'Reikhoogte', 'Vertical reach'), size('Rh', 'R_h', 'Reikwijdte vanaf de draaias', 'Horizontal reach from the slewing axis'), size('Hu', 'H_u', 'Hoogte bij uitvouwen', 'Unfolding height'), number('na', 'n_a', 'Aantal armen', 'Number of arms'), number('as', 'n', 'Aantal assen', 'Number of axles'), size('l', 'l', 'Lengte wagen', 'Lorry length'), size('b', 'b', 'Breedte wagen', 'Lorry width'), size('h', 'h', 'Hoogte in rijstand', 'Height on the road'),
      size('bvs', 'b_v', 'Stempelbreedte voor', 'Outrigger width, front'), size('bas', 'b_a', 'Stempelbreedte achter', 'Outrigger width, rear'),
      yes('werk', 'werk', 'Op stempels, giek uitgevouwen', 'On outriggers, boom unfolded'), share('st', 's_t', 'Stempels uit', 'Outriggers out', 100), turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180),
      ...range(n).map((i) => (i ? turned(`w${i + 1}`, `w_${i + 1}`, `Arm ${i + 1} open (180 is gestrekt)`, `Arm ${i + 1} opened (180 is straight)`, c.show[i], 0, c.arms[i].open) : turned('w1', 'w_1', 'Arm 1 omhoog', 'Arm 1 raised', c.show[0], 0, c.arms[0].open))),
      worked('Zh', 'z_h', 'Einde van de giek boven de grond', 'End of the boom above the ground'), worked('Xh', 'x_h', 'Einde van de giek vanaf de draaias', 'End of the boom from the slewing axis')],
    formulas: (() => {
      // The end of the boom from the lengths, the steps at the hinges and the angles.
      let [x, z, a] = [`${-pv}`, `${pz}`, W[0]];
      range(n).forEach((i) => {
        const [u, v] = [i === n - 1 ? L[i] + 170 : L[i], i === n - 1 ? 0 : R(g(i) * d[i])];
        x += ` + ${u} * cos(${a}) - ${v} * sin(${a})`; z += ` + ${u} * sin(${a}) + ${v} * cos(${a})`;
        if (i < n - 1) a = `(${a} + ${g(i)} * (180 - ${W[i + 1]}))`;
      });
      return [{ parameter: 'Zh', expression: `if(werk, ${z}, 0)` }, { parameter: 'Xh', expression: `if(werk, ${x}, 0)` }];
    })(),
    types: [type(`Betonpomp ${c.id} m, ${n} armen`, `Concrete pump ${c.id} m, ${n} arms`, { Rv: c.up, Rh: c.out, Hu: c.unfold, na: n, as: c.steer.length + c.drive.length, l: c.length, b: 2500, h: 4000, bvs: c.wideFront, bas: c.wideRear }, ['autobetonpomp', 'betonpomp met giek', 'giekpomp', 'betonpompwagen', 'mastpomp', 'concrete pump truck', 'boom pump'], 'standaard')],
    sources: [c.source],
    note: `Reikhoogte, reikwijdte, uitvouwhoogte en stempelbreedten zijn van het genoemde blad. ${c.own} De vorm van de onderdelen is een eigen, algemene vorm. Bij de armen is 0° dichtgevouwen en 180° gestrekt.`,
  });
}
const BROCHURE = ['Putzmeister, Autobetonpumpen (prospect)', 'https://www.putzmeister.com/documents/20127/114552/BSF+Autobetonpumpen+Prospekt+DE.pdf/b1d2934d-c800-ac1d-c23e-da6efc467dd4?version=1.4&t=1596797782946&download=true'];
const arms = (longs, highs, wides, opens, aside = []) => longs.map((long, i) => ({ long, high: highs[i], end: highs[i + 1], wide: wides[i], open: opens[i], aside: aside[i] }));
const OWN_ARMS = 'De verdeling over de armen, de openingshoeken en de asafstanden zijn een eigen voorbeeld dat op die maten uitkomt.';
const PUMPS = [
  { id: 24, up: 24100, out: 19700, unfold: 4700, front: 2600, length: 9900, steer: [1250], drive: [-2700, -4050], wideFront: 4500, wideRear: 2600,
    arms: arms([7300, 4300, 4200, 4300], [440, 350, 280, 220, 170], [330, 270, 210, 160], [100, 180, 258, 260]), show: [70, 100, 150, 215],
    legs: { front: [520, 1500, 1700], rear: [-5450], gaps: [[-1980, -1380], [-1240, -640]] }, own: 'Ook de lengte en de openingshoek van elke arm komen van dat blad; de indeling van de wagen is een eigen voorbeeld binnen 10 m.',
    source: source('Putzmeister, datablad BSF 24-4', 'https://www.putzmeister.com/documents/20127/7957949/M24-4+EU+Typenblatt+DE.pdf/44228888-c419-071f-2a76-70fcea0615a9?t=1700821556812', 'De reikwijdten, de armlengten, de openingshoeken en de stempelbreedten') },
  { id: 36, up: 35600, out: 31400, unfold: 8500, front: 2750, length: 11000, steer: [1350], drive: [-3450, -4800], wideFront: 5500, wideRear: 7200,
    arms: arms([8800, 7300, 7400, 7900], [520, 430, 350, 270, 190], [380, 310, 240, 180], [95, 180, 250, 245]), show: [76, 100, 155, 225],
    legs: { front: [560, 1900, 1900], rear: [-1500, -5200, 3300], gaps: [[-2680, -1950], [-1780, -760]] }, own: OWN_ARMS, source: source(...BROCHURE, 'De reikwijdten, de uitvouwhoogte, het aantal armen en de stempelbreedten') },
  { id: 42, up: 41600, out: 37300, unfold: 8600, front: 2800, length: 11350, steer: [1370, -330], drive: [-4130, -5480], wideFront: 7500, wideRear: 7900,
    arms: arms([7600, 6400, 7200, 8100, 8300], [540, 440, 360, 290, 230, 170], [400, 330, 260, 200, 150], [90, 180, 180, 246, 235], [0, 0, 0, 640, 0]), show: [76, 105, 158, 150, 230],
    legs: { front: [620, 2560, 2200], rear: [-1700, -5540, 3600], gaps: [[-2250, -1000], [-3480, -2400]] }, own: 'Ook de lengte en de openingshoek van elke arm en de hoofdmaten van de wagen komen van dat blad.',
    source: source('Holcim, datablad BSF 42-5', 'https://www.holcim.de/sites/germany/files/images/bsf_42-5_ct_4381-4_de.pdf', 'De reikwijdten, de armlengten, de openingshoeken, de stempelbreedten en de maten van de wagen') },
  { id: 54, up: 53600, out: 48400, unfold: 15400, front: 2900, length: 14300, steer: [1470, -430], drive: [-5300, -6650, -8000], wideFront: 9300, wideRear: 12100,
    arms: arms([10900, 9200, 9200, 9500, 9600], [640, 500, 400, 310, 240, 170], [460, 370, 290, 220, 160], [90, 180, 180, 240, 240]), show: [78, 100, 158, 150, 230],
    legs: { front: [620, 2900, 2500], rear: [-1800, -7200, 4700], gaps: [[-2500, -1080], [-4640, -2650]] }, own: OWN_ARMS, source: source(...BROCHURE, 'De reikwijdten, de uitvouwhoogte, het aantal armen en de stempelbreedten') },
].map(pump);

// ---------------------------------------------------------------------------------------------
// Crawler cranes with a lattice boom. The front is at +x, the axis of slewing at 0; the whole then
// turns round, so that a drawing shows the left side of the crane.
// ---------------------------------------------------------------------------------------------
// The loads in tonnes: each row is a radius in metres and then the load for each boom length, 0 where the chart has none.
const LOADS = {
  '100t': { lengths: [14, 20, 26, 32, 38, 44, 50, 56, 62], rows: [
    [3.3, 100, 0, 0, 0, 0, 0, 0, 0, 0],
    [4, 94.2, 87.5, 0, 0, 0, 0, 0, 0, 0],
    [5, 74.6, 71.2, 64.6, 0, 0, 0, 0, 0, 0],
    [6, 62, 57.6, 53.1, 49.1, 45.6, 0, 0, 0, 0],
    [7, 48.9, 48.3, 45, 41.9, 39.2, 36.7, 0, 0, 0],
    [8, 40.3, 40.3, 38.9, 36.5, 34.3, 32.3, 26.6, 20, 0],
    [9, 34.2, 34.2, 34.1, 32.3, 30.5, 28.8, 24.9, 19.1, 13.4],
    [10, 29.6, 29.6, 29.5, 28.9, 27.3, 25.8, 23.5, 18, 12.5],
    [11, 26, 26, 26, 25.8, 24.7, 23.4, 22, 16.9, 11.8],
    [12, 23.2, 23.2, 23.1, 23, 22.5, 21.4, 20.3, 15.8, 11.1],
    [13, 20.9, 20.9, 20.8, 20.6, 20.5, 19.6, 18.6, 15, 10.3],
    [14, 18.9, 19, 18.9, 18.7, 18.5, 18.1, 17.2, 14.3, 9.7],
    [15, 0, 17.4, 17.2, 17.1, 16.9, 16.7, 15.9, 13.5, 9.2],
    [16, 0, 16, 15.9, 15.7, 15.5, 15.3, 14.8, 12.7, 8.7],
    [17, 0, 14.7, 14.6, 14.5, 14.3, 14.1, 13.8, 12, 8.2],
    [18, 0, 13.7, 13.6, 13.4, 13.2, 13, 12.8, 11.4, 7.7],
    [19, 0, 12.7, 12.7, 12.5, 12.3, 12.1, 11.9, 10.9, 7.3],
    [20, 0, 11.9, 11.9, 11.7, 11.5, 11.3, 11, 10.4, 6.9],
    [21, 0, 0, 11.1, 11, 10.8, 10.5, 10.3, 9.9, 6.6],
    [22, 0, 0, 10.4, 10.3, 10.1, 9.9, 9.6, 9.4, 6.3],
    [24, 0, 0, 9.3, 9.1, 8.9, 8.7, 8.5, 8.2, 5.6],
    [25, 0, 0, 8.8, 8.6, 8.4, 8.2, 8, 7.7, 5.4],
    [26, 0, 0, 8.3, 8.2, 8, 7.8, 7.5, 7.3, 5.1],
    [27, 0, 0, 0, 7.7, 7.5, 7.3, 7.1, 6.8, 4.8],
    [28, 0, 0, 0, 7.3, 7.2, 6.9, 6.7, 6.4, 4.6],
    [30, 0, 0, 0, 6.6, 6.4, 6.2, 6, 5.7, 4.2],
    [31, 0, 0, 0, 6.3, 6.1, 5.9, 5.7, 5.4, 4.1],
    [32, 0, 0, 0, 6, 5.8, 5.6, 5.4, 5.1, 4],
    [33, 0, 0, 0, 0, 5.6, 5.4, 5.1, 4.9, 4],
    [34, 0, 0, 0, 0, 5.3, 5.1, 4.9, 4.6, 3.9],
    [35, 0, 0, 0, 0, 5, 4.8, 4.6, 4.4, 3.8],
    [36, 0, 0, 0, 0, 4.8, 4.6, 4.4, 4.2, 3.7],
    [38, 0, 0, 0, 0, 4.4, 4.2, 4, 3.7, 3.4],
    [39, 0, 0, 0, 0, 0, 4, 3.8, 3.5, 3.2],
    [40, 0, 0, 0, 0, 0, 3.8, 3.6, 3.3, 3],
    [42, 0, 0, 0, 0, 0, 3.4, 3.2, 2.9, 2.6],
    [43, 0, 0, 0, 0, 0, 3.3, 3, 2.8, 2.5],
    [44, 0, 0, 0, 0, 0, 3.1, 2.9, 2.6, 2.3],
    [45, 0, 0, 0, 0, 0, 0, 2.7, 2.4, 2.2],
    [46, 0, 0, 0, 0, 0, 0, 2.6, 2.3, 2],
    [47, 0, 0, 0, 0, 0, 0, 2.4, 2.2, 0],
    [48, 0, 0, 0, 0, 0, 0, 2.3, 2, 0],
    [49, 0, 0, 0, 0, 0, 0, 2.2, 0, 0]] },
  '300t': { lengths: [20, 23, 26, 32, 38, 44, 50, 56, 62, 68, 74, 80, 86, 92, 98], rows: [
    [6.8, 0, 0, 0, 0, 0, 0, 0, 169.5, 0, 0, 0, 0, 0, 0, 0],
    [8, 0, 0, 0, 0, 0, 0, 169.5, 162.2, 150.4, 127.8, 0, 0, 0, 0, 0],
    [9, 0, 0, 0, 0, 166.5, 161, 155, 147, 139.3, 125.7, 109.1, 97.2, 83.6, 0, 0],
    [10, 0, 0, 0, 156.8, 152.7, 146.4, 140.8, 135.7, 128.8, 118.3, 104.7, 96.5, 83.6, 73.1, 63.7],
    [12, 136.9, 136.9, 134.9, 133.1, 127.8, 124.7, 120.3, 114.9, 110, 105.1, 96.1, 90.9, 79.5, 70.8, 62.7],
    [14, 115.7, 115.7, 115.4, 113.1, 110.9, 107, 103.6, 100.4, 95.6, 90.8, 84.1, 82.3, 74.8, 67.7, 59.8],
    [16, 99.7, 99.8, 99.5, 98.5, 96.1, 94.4, 90.6, 87.3, 84.2, 80.7, 75.1, 72.7, 67.4, 62.2, 57],
    [18, 86, 86.2, 86.2, 86.2, 84.7, 83.1, 80.9, 77.2, 74.4, 71.5, 67.9, 65.8, 61.7, 57.1, 52.6],
    [20, 74.3, 74.7, 74.7, 74.7, 74.4, 74, 72.1, 69.6, 66.7, 63.9, 60.9, 59.2, 56.8, 53.2, 49],
    [22, 0, 65.6, 65.6, 65.7, 65.4, 65.1, 64.7, 63, 60.8, 57.9, 55.1, 53.4, 51.3, 48.8, 46.3],
    [24, 0, 58.2, 58.3, 58.4, 58.1, 57.9, 57.4, 57, 55.4, 53.1, 50.5, 48.6, 46.5, 44.4, 42.1],
    [26, 0, 0, 52.3, 52.4, 52.1, 51.9, 51.4, 51.1, 50.6, 48.7, 46.5, 44.8, 42.6, 40.6, 38.5],
    [32, 0, 0, 0, 39.4, 39.2, 39, 38.5, 38.1, 37.6, 37.1, 36.6, 35.5, 33.8, 32.2, 30.4],
    [38, 0, 0, 0, 0, 30.6, 30.5, 30, 29.7, 29.1, 28.7, 28.1, 27.6, 27, 25.9, 24.6],
    [44, 0, 0, 0, 0, 0, 24.4, 24, 23.7, 23.2, 22.7, 22.1, 21.6, 21.1, 20.5, 19.6],
    [50, 0, 0, 0, 0, 0, 0, 19.5, 19.2, 18.7, 18.2, 17.7, 17.2, 16.6, 16.1, 15.5],
    [55, 0, 0, 0, 0, 0, 0, 0, 16.2, 15.8, 15.3, 14.8, 14.3, 13.8, 13.2, 12.6],
    [60, 0, 0, 0, 0, 0, 0, 0, 0, 13.4, 13, 12.4, 11.9, 11.3, 10.8, 10.2],
    [65, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10.9, 10.4, 9.9, 9.3, 8.7, 7.9],
    [70, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8.6, 8.1, 7.4, 6.7, 5.9],
    [75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6.3, 5.6, 5, 4.2],
    [80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4.1, 3.4, 2.7],
    [85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.7, 2.1, 0]] },
};
const chartOf = (id, more) => {
  const { lengths, rows } = LOADS[id];
  return { ...more, consulted: READ, lengthParameter: 'lg', radiusParameter: 'R', angleParameter: 'w', columns: lengths.map((length, i) => { const own = rows.filter((r) => r[i + 1]); return { length, radii: own.map((r) => r[0]), loads: own.map((r) => r[i + 1]) }; }) };
};
const CHART_NOTE = 'De tabel geldt voor één kraan in één opstelling. Gebruik voor een hijsplan altijd de tabel van de kraan die komt.';

/** A crawler along x round y = 0: the chain with its shoes, the frame, rollers, sprocket and idler. */
function crawler(id, { length, height, shoe }) {
  const [rr, half] = [height / 2, length / 2 - height / 2];
  const loop = (r) => [...range(13).map((i) => (-90 + i * 15) * deg).map((a) => [R(half + r * Math.cos(a)), R(rr + r * Math.sin(a))]), ...range(13).map((i) => (90 + i * 15) * deg).map((a) => [R(-half + r * Math.cos(a)), R(rr + r * Math.sin(a))])];
  const pitch = 230;
  const straight = R((2 * half) / pitch); const round_ = R((Math.PI * rr) / pitch);
  const places = [...range(straight).map((i) => -half + ((i + 0.5) * 2 * half) / straight).flatMap((x) => [[x, 30], [x, height - 30]]), ...range(round_).map((i) => ((i + 0.5) * Math.PI) / round_ - Math.PI / 2).flatMap((a) => both((s) => [s * (half + (rr - 30) * Math.cos(a)), rr + (rr - 30) * Math.sin(a)]))].map((p) => p.map(R));
  const rollers = R((2 * half - 700) / (0.42 * height));
  const teeth = 14;
  return [
    facing(`${id}-ketting`, [loop(rr - 40), loop(rr - 100).reverse()], -shoe * 0.22, shoe * 0.44, 'dark'),
    facing(`${id}-schoen`, [loop(rr - 18), loop(rr - 52).reverse()], -shoe / 2, shoe, 'weight'),
    rods(`${id}-kam`, places.map(([x, z]) => [[x, -shoe / 2 - 4, z], [x, shoe / 2 + 4, z]]), 78, 'weight', 4),
    side(`${id}-frame`, [[-half + 0.36 * height, 0.2 * height, 60], [half - 0.36 * height, 0.2 * height, 60], [half - 0.36 * height, 0.74 * height, 90], [-half + 0.36 * height, 0.74 * height, 90]], -0.27 * shoe, 0.27 * shoe, 'yellow'),
    rods(`${id}-looprol`, range(rollers).map((i) => -half + 350 + ((i + 0.5) * (2 * half - 700)) / rollers).map((x) => [[x, -0.36 * shoe, 0.2 * height + 10], [x, 0.36 * shoe, 0.2 * height + 10]]), 0.24 * height, 'grey', 18),
    rods(`${id}-draagrol`, [-0.35, 0, 0.35].map((t) => [[t * 2 * half, -0.32 * shoe, height - 175], [t * 2 * half, 0.32 * shoe, height - 175]]), 150, 'grey', 16),
    disc(`${id}-spanwiel`, 'y', height - 230, -0.16 * shoe, 0.16 * shoe, 'grey', [half, 0, rr], 24), disc(`${id}-spanwiel-naaf`, 'y', 0.34 * height, -0.34 * shoe, 0.34 * shoe, 'yellow', [half, 0, rr], 16),
    disc(`${id}-aandrijfwiel`, 'y', height - 320, -0.12 * shoe, 0.12 * shoe, 'grey', [-half, 0, rr], 10), rods(`${id}-tand`, range(teeth).map((i) => (i * 2 * Math.PI) / teeth).map((a) => [[-half + (rr - 170) * Math.cos(a), 0, rr + (rr - 170) * Math.sin(a)], [-half + (rr - 112) * Math.cos(a), 0, rr + (rr - 112) * Math.sin(a)]]), 0.09 * height, 'grey', 4),
    disc(`${id}-rijmotor`, 'y', 0.5 * height, -0.42 * shoe, 0.42 * shoe, 'yellow', [-half, 0, rr], 24), rods(`${id}-rijmotor-bout`, range(12).map((i) => i * 30 * deg).flatMap((a) => both((s) => [[-half + 0.2 * height * Math.cos(a), s * 0.42 * shoe, rr + 0.2 * height * Math.sin(a)], [-half + 0.2 * height * Math.cos(a), s * (0.42 * shoe + 22), rr + 0.2 * height * Math.sin(a)]])), 40, 'dark', 6),
  ];
}

function crawlerCrane(c) {
  const { track, boom, upper: u } = c;
  const [px, pz] = boom.pivot;
  const { high: H, wide: B, foot, head: top, off } = boom;
  const y = (c.wide - track.shoe) / 2;
  const base = foot + top;
  const more = `(lg - ${base})`;
  const at = (l, e) => [`${px} + (${l}) * cos(w) + ${e} * sin(w)`, `${pz} + (${l}) * sin(w) - ${e} * cos(w)`];
  const sheave = at('lg', off);
  const D = c.block[0];
  const falls = `max(1200, min(hk, (Hk + hk) - ${R(2.25 * D)}))`;
  const [fx, fz] = c.frame; // the top of the A-frame
  const crown = at('lg - 300', -0.42 * H);
  const way = [`(${crown[0]} - ${fx})`, `(${crown[1]} - ${fz})`];
  const t = `(1 - 0.8 * lg / sqrt(${way[0]} * ${way[0]} + ${way[1]} * ${way[1]}))`;
  const bail = [`${fx} + ${t} * ${way[0]}`, `${fz} + ${t} * ${way[1]}`];
  const n = c.block[1];
  const [low, deck, roof] = [u.low, u.deck, u.roof];
  const hw = u.wide / 2;
  const cabY = u.cab[1];
  const chord = R(0.085 * H + 20); const brace = R(0.042 * H + 12);
  const piece = (id, sizes) => lattice(id, 'square', { chord, brace, sides: 6, ...sizes }, 'yellow');
  const span = R(H * 1.02);
  const guard = (id, x0, x1, yy, z, n_ = 4) => rods(id, [...[1050, 560].map((h) => [[x0, yy, z + h], [x1, yy, z + h]]), ...range(n_).map((i) => x0 + (i * (x1 - x0)) / (n_ - 1)).map((x) => [[x, yy, z], [x, yy, z + 1050]])], 38, 'zinc', 8);
  const parts = [
    pose('kraan', { swing: 180 }), pose('rups', {}, 'kraan', both((s) => [0, s * y])), on('rups', crawler('rups', track)),
    on('kraan',
      // The undercarriage: a middle body with two beams to the crawlers and ballast before and behind it.
      plan('onderwagen', [[-0.2 * track.length, -y + 0.3 * track.shoe], [0.2 * track.length, -y + 0.3 * track.shoe], [0.2 * track.length, y - 0.3 * track.shoe], [-0.2 * track.length, y - 0.3 * track.shoe]], 0.42 * track.height, 0.8 * track.height, 'yellow', 120),
      plan('onderwagen-midden', [[-0.2 * track.length - 160, -0.24 * c.wide], [0.2 * track.length + 160, -0.24 * c.wide], [0.2 * track.length + 160, 0.24 * c.wide], [-0.2 * track.length - 160, 0.24 * c.wide]], 0.34 * track.height, low - 190, 'yellow', 200),
      both((s, i) => block(`onderballast-${i + 1}`, s > 0 ? [0.2 * track.length + 190, 0.2 * track.length + 190 + c.belly] : [-0.2 * track.length - 190 - c.belly, -0.2 * track.length - 190], [-0.27 * c.wide, 0.27 * c.wide], [0.36 * track.height, low - 260], 'weight', 40)),
      rods('onderwagen-pen', both((s) => both((q) => [[q * 0.17 * track.length, s * (y - 0.42 * track.shoe), 0.86 * track.height], [q * 0.17 * track.length, s * (y - 0.42 * track.shoe), 0.98 * track.height]])).flat(), 150, 'chrome', 16),
      disc('draaikrans', 'z', c.ring, low - 200, low, 'dark', [0, 0, 0], 16), rods('draaikrans-bout', range(32).map((i) => (i * Math.PI) / 16).map((a) => [[(c.ring / 2 + 50) * Math.cos(a), (c.ring / 2 + 50) * Math.sin(a), low - 192], [(c.ring / 2 + 50) * Math.cos(a), (c.ring / 2 + 50) * Math.sin(a), low - 140]]), 44, 'light', 6)),
    pose('boven', { swing: 's' }, 'kraan'),
    on('boven',
      // Main frame: two girders, a floor and the cheeks that hold the foot of the boom.
      both((s, i) => side(`hoofdligger-${i + 1}`, [[u.tail + 250, low + 30], [px - 0.2 * H, low + 30], [px + 0.13 * H, pz - 0.2 * H, 90], [px + 0.13 * H, pz + 0.14 * H, 0.13 * H], [px - 0.14 * H, pz + 0.14 * H, 0.13 * H], [px - 0.6 * H, deck, 60], [u.tail + 250, deck, 20]], s > 0 ? 0.5 * B + 30 : -0.5 * B - 90, s > 0 ? 0.5 * B + 90 : -0.5 * B - 30, 'yellow')),
      block('bovenwagen', [u.tail + 270, px - 0.55 * H], [-0.5 * B - 28, 0.5 * B + 28], [low + 40, low + 0.7 * (deck - low)], 'yellow'),
      disc('giekpen', 'y', 0.11 * H, -0.5 * B - 130, 0.5 * B + 130, 'chrome', [px, 0, pz], 10),
      // The machinery house on both sides, with doors, louvres and an exhaust.
      both((s, i) => { const x = s > 0 ? [u.house[0], u.cab[0] - 120] : [u.house[0], u.house[1]]; const yy = s > 0 ? [0.5 * B + 110, hw] : [-hw, -0.5 * B - 110]; const doors = Math.max(2, R((x[1] - x[0]) / 1150)); const out = s * hw; const wd = (x[1] - x[0]) / doors;
        return [side(`machinehuis-${i + 1}`, [[x[0], deck - 20, 40], [x[1], deck - 20, 40], [x[1], roof, 120], [x[0], roof, 120]], ...yy, 'yellow'),
          rods(`machinehuis-deur-${i + 1}`, range(doors).flatMap((q) => ringed([x[0] + q * wd + 45, out, deck + 70], [x[0] + (q + 1) * wd - 45, out, deck + 70], [x[0] + (q + 1) * wd - 45, out, roof - 150], [x[0] + q * wd + 45, out, roof - 150])), 12, 'dark', 6),
          rods(`machinehuis-rooster-${i + 1}`, range(doors).filter((q) => q % 2 === 0).flatMap((q) => range(8).map((k) => [[x[0] + q * wd + 150, out, roof - 280 - k * 62], [x[0] + (q + 1) * wd - 150, out, roof - 280 - k * 62]])), 34, 'dark', 4),
          rods(`machinehuis-greep-${i + 1}`, range(doors).map((q) => [[x[0] + (q + 1) * wd - 110, out + s * 10, deck + 560], [x[0] + (q + 1) * wd - 110, out + s * 10, deck + 700]]), 30, 'dark', 8),
          // A walkway of grating along the house, on brackets, with a rail.
          block(`loopbordes-${i + 1}`, x, s > 0 ? [hw + 20, u.walk] : [-u.walk, -hw - 20], [deck - 60, deck - 24], 'zinc'), rods(`loopbordes-arm-${i + 1}`, range(4).map((q) => x[0] + 200 + (q * (x[1] - x[0] - 400)) / 3).map((v) => [[v, s * (hw - 150), deck - 110], [v, s * u.walk, deck - 90]]), 90, 'yellow', 4),
          guard(`loopbordes-leuning-${i + 1}`, x[0] + 30, x[1] - 30, s * (u.walk - 30), deck - 24)]; }),
      round('uitlaat-demper', 'x', [[-450, 0], [450, 0], [450, 120], [410, 170], [-410, 170], [-450, 120]], 'chrome', [u.house[0] + 900, -hw + 420, roof + 190]), rods('uitlaat', line([u.house[0] + 700, -hw + 420, roof + 340], [u.house[0] + 700, -hw + 420, roof + 720], [u.house[0] + 560, -hw + 420, roof + 830]), 130, 'chrome', 16),
      rods('dakreling', both((s) => [...line([u.house[0] + 100, s * (hw - 60), roof - 6], [u.house[0] + 100, s * (hw - 60), roof + 170], [u.house[1] - 300, s * (hw - 60), roof + 170], [u.house[1] - 300, s * (hw - 60), roof - 6])]).flat(), 34, 'zinc', 8),
      // Two hoist winches and the boom winch, one behind the other between the girders.
      c.winches.map(([x, z, r], i) => winch(`lier-${i + 1}`, 0.42 * B, [x, 0, z], r)),
      operatorCab('kraancabine', [u.cab[0], cabY, u.cab[2]], u.cab[3], 'boven', { tilt: 'kc', paint: 'yellow' }),
      block('cabinebordes', [u.cab[0] - 120, u.cab[0] + 1300], [cabY - u.cab[3] / 2, u.walk + 60], [u.cab[2] - 90, u.cab[2] - 30], 'zinc'), rods('cabinebordes-leuning', line([u.cab[0] - 100, u.walk + 40, u.cab[2] - 30], [u.cab[0] - 100, u.walk + 40, u.cab[2] + 1020], [u.cab[0] + 700, u.walk + 40, u.cab[2] + 1020], [u.cab[0] + 700, u.walk + 40, u.cab[2] - 30]).concat([[[u.cab[0] - 100, u.walk + 40, u.cab[2] + 500], [u.cab[0] + 700, u.walk + 40, u.cab[2] + 500]]]), 38, 'zinc', 8),
      rods('cabinebordes-drager', [0.1, 0.9].map((q) => u.cab[0] - 120 + q * 1420).map((x) => [[x, 0.5 * B + 60, u.cab[2] - 150], [x, cabY + u.cab[3] / 2, u.cab[2] - 130]]), 120, 'yellow', 4),
      // The A-frame that holds up the boom: struts, a head with sheaves and ropes down to the rear.
      rods('bok', both((s) => [[px - 0.75 * H, s * (0.5 * B - 40), deck + 60], [fx, s * 0.26 * B, fz]]), 0.12 * H, 'yellow', 4), rods('bok-trekstang', both((s) => [[u.tail + 500, s * (0.5 * B - 40), deck], [fx, s * 0.26 * B, fz]]), 0.07 * H, 'yellow', 4),
      rods('bok-regel', [0.35, 0.7].map((q) => { const v = px - 0.75 * H + q * (fx - px + 0.75 * H); const z = deck + 60 + q * (fz - deck - 60); const w = 0.5 * B - 40 + q * (0.26 * B - 0.5 * B + 40); return [[v, -w, z], [v, w, z]]; }), 0.08 * H, 'yellow', 4),
      rods('bok-as', [[[fx, -0.34 * B, fz], [fx, 0.34 * B, fz]]], 0.09 * H, 'dark', 16), range(5).map((i) => { const v = (i - 2) * 0.1 * B; return round(`bok-schijf-${i + 1}`, 'y', [[v - 28, 0], [v + 28, 0], [v + 28, 0.15 * H + 60], [v, 0.15 * H + 40], [v - 28, 0.15 * H + 60]], 'dark', [fx, 0, fz]); }),
      rods('giekkabel', [-0.16, -0.08, 0, 0.08, 0.16].map((v) => [[c.winches.at(-1)[0], v * B, c.winches.at(-1)[1] + c.winches.at(-1)[2]], [fx, v * B, `${fz} - 60`]]), 22, 'rope', 6),
      rods('topkabel', [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2].map((v) => [[fx, v * B, fz], [bail[0], v * B, bail[1]]]), 24, 'rope', 6),
      rods('tui-juk', [[[bail[0], -0.36 * B, bail[1]], [bail[0], 0.36 * B, bail[1]]]], 0.11 * H, 'yellow', 12),
      rods('tuidraad', both((s) => [[bail[0], s * 0.33 * B, bail[1]], [crown[0], s * 0.33 * B, crown[1]]]), 0.022 * H + 20, 'light', 8),
      c.ballast(c)),
    pose('giek', { lean: 'w', dx: px, dz: pz }, 'boven'),
    // The foot: from the pins at its end to the full section, then inserts, then the head.
    pose('giekvoet', { dz: -0.09 * H }, 'giek'), on('giekvoet', piece('giekdeel-voet', { length: foot, bays: Math.max(3, R(foot / span)), b: 0.9 * B, h: 0.18 * H, b1: B, h1: H, z1: -0.41 * H })),
    on('giek', both((s, i) => side(`giekvoet-plaat-${i + 1}`, [[-0.11 * H, -0.11 * H, 0.1 * H], [0.5 * H, -0.18 * H, 40], [0.5 * H, 0.18 * H, 40], [-0.11 * H, 0.11 * H, 0.1 * H]], s > 0 ? 0.45 * B - 40 : -0.45 * B - 20, s > 0 ? 0.45 * B + 20 : -0.45 * B + 40, 'yellow'))),
    pose('giekmidden', { dx: foot, dz: -H / 2, countX: `if(lg > ${base + 200}, 1, 0)` }, 'giek'), on('giekmidden', piece('giekdeel-tussen', { length: `max(300, ${more})`, bays: `max(1, round(${more} / ${span}))`, b: B, h: H })),
    // Where two sections meet: a frame and four pins.
    pose('giekkoppeling', { dx: foot, countX: `max(1, round(${more} / ${c.insert}) + 1)`, stepX: `${more} / max(1, round(${more} / ${c.insert}))` }, 'giek'),
    on('giekkoppeling', rods('koppelbus', both((s) => both((q) => [[-0.09 * H, (s * B) / 2, (q * H) / 2], [0.09 * H, (s * B) / 2, (q * H) / 2]])).flat(), chord * 1.5, 'dark', 12), rods('koppelpen', both((s) => both((q) => [[0, (s * B) / 2 - 0.1 * H, (q * H) / 2], [0, (s * B) / 2 + 0.1 * H, (q * H) / 2]])).flat(), chord * 0.62, 'chrome', 12)),
    pose('giekkop-deel', { dx: `lg - ${top}`, dz: -H / 2 }, 'giek'), on('giekkop-deel', piece('giekdeel-kop', { length: top - 0.5 * H, bays: Math.max(3, R(top / span)), b: B, h: H, b1: 0.62 * B, h1: 0.5 * H, z1: 0.24 * H })),
    pose('giekkop', { dx: 'lg' }, 'giek'),
    on('giekkop',
      both((s, i) => side(`giekkop-wang-${i + 1}`, [[-0.62 * H, -0.27 * H, 40], [-0.1 * H, -off - 0.14 * H, 0.1 * H], [0.16 * H, -off - 0.1 * H, 0.12 * H], [0.1 * H, 0.26 * H, 60], [-0.62 * H, 0.27 * H, 40]], s > 0 ? 0.31 * B - 20 : -0.31 * B - 24, s > 0 ? 0.31 * B + 24 : -0.31 * B + 20, 'yellow')),
      disc('giekkop-as', 'y', 0.09 * H, -0.31 * B - 60, 0.31 * B + 60, 'chrome', [0, 0, -off], 8), range(n).map((i) => { const v = ((i - (n - 1) / 2) * 0.52 * B) / Math.max(1, n - 1); return round(`giekkop-schijf-${i + 1}`, 'y', [[v - 0.014 * B - 10, 0], [v + 0.014 * B + 10, 0], [v + 0.014 * B + 10, 0.19 * H + 40], [v, 0.17 * H + 30], [v - 0.014 * B - 10, 0.19 * H + 40]], 'dark', [0, 0, -off]); }),
      both((s, i) => round(`giekkop-leischijf-${i + 1}`, 'y', [[s * 0.1 * B - 30, 0], [s * 0.1 * B + 30, 0], [s * 0.1 * B + 30, 0.17 * H + 40], [s * 0.1 * B, 0.15 * H + 30], [s * 0.1 * B - 30, 0.17 * H + 40]], 'dark', [-0.2 * H, 0, 0.3 * H])), rods('giekkop-leias', [[[-0.2 * H, -0.31 * B, 0.3 * H], [-0.2 * H, 0.31 * B, 0.3 * H]]], 0.06 * H, 'chrome', 12),
      rods('giekkop-tui', both((s) => [[-300, s * 0.26 * B, 0.42 * H], [-300, s * 0.4 * B, 0.42 * H]]), 0.07 * H, 'chrome', 12), rods('giekkop-tuioog', both((s) => [[-300, s * 0.3 * B, 0.2 * H], [-300, s * 0.3 * B, 0.44 * H]]), 0.09 * H, 'yellow', 4),
      beacon('giekkop-licht', [-0.35 * H, 0.2 * B, 0.27 * H]), rods('windmeter', [[[-0.3 * H, -0.24 * B, 0.27 * H], [-0.3 * H, -0.24 * B, 0.27 * H + 700]], ...[0, 1, 2].map((i) => (i * 2 * Math.PI) / 3).map((a) => [[-0.3 * H, -0.24 * B, 0.27 * H + 690], [-0.3 * H + 130 * Math.cos(a), -0.24 * B + 130 * Math.sin(a), 0.27 * H + 690]])], 20, 'dark', 6)),
    on('boven', rods('hijskabel', both((s) => [[c.winches[s > 0 ? 0 : 1][0], s * 0.1 * B, c.winches[s > 0 ? 0 : 1][1] + c.winches[s > 0 ? 0 : 1][2]], [`${at(`lg - ${R(0.2 * H)}`, R(-0.3 * H - 0.17 * H))[0]}`, s * 0.1 * B, `${at(`lg - ${R(0.2 * H)}`, R(-0.3 * H - 0.17 * H))[1]}`]]), 26, 'rope', 6),
      rods('hijsstreng', range(n).flatMap((i) => { const v = ((i - (n - 1) / 2) * 0.52 * B) / Math.max(1, n - 1); const q = (i - (n - 1) / 2) * 0.13 * D; return both((s) => [[`${sheave[0]} + ${s * (0.18 * H + 30)}`, v, sheave[1]], [`${sheave[0]} + ${s * 0.46 * D}`, q, `${sheave[1]} - ${falls}`]]); }), 26, 'rope', 6)),
    pose('haak', { dx: sheave[0], dz: `${sheave[1]} - ${falls}` }, 'boven'), on('haak', blockOf('haakblok', D, n, { double: true })),
  ];
  const [from, to] = boom.lengths;
  return make({
    id: `rupskraan-${c.id}`, name: [`Rupskraan ${c.tonnes} t`, `Crawler crane ${c.tonnes} t`], text: [`Hijskraan op rupsen met een vakwerkgiek van ${from} tot ${to} m, ballast, A-bok en lastentabel; de kraan zwenkt, topt en hijst.`, `Crane on crawlers with a lattice boom of ${from} to ${to} m, counterweight, A-frame and its load chart; the crane slews, luffs and hoists.`],
    lod: 400, preview: 'standaard', parts,
    motion: { joints: [{ id: 'zwenken', kind: 'rotate', parameter: 's', pose: 'boven', axis: 'Z' }, { id: 'toppen', kind: 'rotate', parameter: 'w', pose: 'giek', axis: 'Y' }, { id: 'hijsen', kind: 'slide', parameter: 'hk', pose: 'haak', axis: 'Z' }, { id: 'cabine-kantelen', kind: 'rotate', parameter: 'kc', pose: 'kraancabine', axis: 'Y' }],
      links: [{ id: 'hijsstreng', kind: 'rope', parts: ['hijsstreng'], from: { pose: 'giekkop', at: [0, 0, -off] }, to: { pose: 'haak', at: [0, 0, 0] } }, { id: 'hijskabel', kind: 'rope', parts: ['hijskabel'], from: { pose: 'boven', at: [c.winches[0][0], 0, c.winches[0][1] + c.winches[0][2]] }, to: { pose: 'giekkop', at: [R(-0.2 * H), 0, R(0.47 * H)] } }, { id: 'tuidraad', kind: 'rope', parts: ['tuidraad', 'topkabel', 'tui-juk'], from: { pose: 'boven', at: [fx, 0, fz] }, to: { pose: 'giekkop', at: [-300, 0, R(0.42 * H)] } }] },
    parameters: [mass('mq', 'Q', 'Grootste hijslast', 'Largest load'), mass('me', 'm', 'Eigen gewicht in werkstand', 'Operating weight'), size('ls', 'l_s', 'Lengte van de rupsen', 'Length of the crawlers'), size('bs', 'b_s', 'Breedte over de rupsen', 'Width over the crawlers'), size('bp', 'b_p', 'Breedte van een rupsplaat', 'Width of a track shoe'), size('Rb', 'R_b', 'Zwenkstraal ballast', 'Counterweight radius'),
      wide('lg', 'l_g', 'Gieklengte', 'Boom length', c.show[0], from * 1000, to * 1000), turned('w', 'w', 'Giekhoek', 'Boom angle', c.show[1], ...boom.angles), turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180), wide('hk', 'h_k', 'Haak onder de giekkop', 'Hook below the boom head', c.show[2], 1200, 90000), turned('kc', 'k_c', 'Kraancabine gekanteld', 'Crane cab tilted', 0, 0, 20),
      worked('R', 'R', 'Vlucht', 'Radius'), worked('Hk', 'H_k', 'Haakhoogte', 'Hook height')],
    formulas: [{ parameter: 'R', expression: sheave[0] }, { parameter: 'Hk', expression: `${sheave[1]} - hk` }],
    types: [type(`Rupskraan ${c.tonnes} t, giek ${to} m`, `Crawler crane ${c.tonnes} t, boom ${to} m`, { mq: c.tonnes * 1000, me: c.weight, ls: track.length, bs: c.wide, bp: track.shoe, Rb: c.swing }, [c.model, 'rupshijskraan', 'kraan op rupsen', 'vakwerkkraan', 'hijskraan', 'crawler crane', `${c.tonnes} tonner`], 'standaard')],
    sources: [c.source], note: `De hoofdmaten, de ballast en de lasten zijn overgenomen van ${c.model}; de plaats van de lieren, de A-bok en de vorm ertussen zijn een eigen, algemene vorm. ${CHART_NOTE}`,
    loadChart: chartOf(c.id, { crane: c.model, setup: T(...c.setup), source: c.source.name, url: c.source.url, angles: boom.angles }),
  });
}
/** Blocks of counterweight stacked in two columns on a slab across the tail. */
const stacked = ({ upper: u, tail: [x0, x1], stack }) => [
  plan('contragewicht-plaat', [[x0 + 420, -u.wide / 2], [x1, -u.wide / 2], [x1, u.wide / 2], [x0 + 420, u.wide / 2], [x0, u.wide / 2 - 900], [x0, -u.wide / 2 + 900]], stack.from, stack.from + stack.slab, 'weight', 60),
  both((s, k) => range(stack.count).map((i) => side(`contragewicht-${stack.count * k + i + 1}`, [[x0 + 150, stack.from + stack.slab + i * stack.step, 30], [x1 - 60, stack.from + stack.slab + i * stack.step, 30], [x1 - 60, stack.from + stack.slab + (i + 1) * stack.step - 14, 30], [x0 + 150, stack.from + stack.slab + (i + 1) * stack.step - 14, 30]], s > 0 ? stack.gap : -u.wide / 2 + 40, s > 0 ? u.wide / 2 - 40 : -stack.gap, 'weight'))),
  rods('contragewicht-oog', both((s) => { const [m, z] = [s * (stack.gap + u.wide / 2) / 2, stack.from + stack.slab + stack.count * stack.step - 20]; return both((q) => line([(x0 + x1) / 2 + q * 300 - 70, m, z], [(x0 + x1) / 2 + q * 300 - 70, m, z + 110], [(x0 + x1) / 2 + q * 300 + 70, m, z + 110], [(x0 + x1) / 2 + q * 300 + 70, m, z])).flat(); }).flat(), 36, 'chrome', 8),
];
/** Plates with a rounded outside, stacked beside the tail. */
const winged = ({ tail: [x0, x1], stack, swing }) => {
  const [y0, y1] = [stack.gap, stack.out];
  const arc = range(9).map((i) => y0 + ((y1 - y0) * i) / 8).map((v) => [Math.max(-R(Math.sqrt(swing * swing - v * v)), x0), v]);
  const shape = (s) => [[x1, s * y0], ...(s > 0 ? [] : []), ...arc.map(([x, v]) => [x, s * v]), [x1 - 500, s * y1], [x1, s * (y1 - 700)]];
  return [both((s, k) => range(stack.count).map((i) => plan(`contragewicht-${stack.count * k + i + 1}`, s > 0 ? shape(s).reverse() : shape(s), stack.from + i * stack.step, stack.from + (i + 1) * stack.step - 16, 'weight'))),
    block('contragewicht-drager', [x0 + 700, x1 - 300], [-y1 + 500, y1 - 500], [stack.from - 160, stack.from - 4], 'yellow'), rods('contragewicht-stang', both((s) => [0.3, 0.7].map((q) => [[x0 + 800 + q * (x1 - x0 - 1400), s * (y0 + y1) / 2, stack.from - 100], [x0 + 800 + q * (x1 - x0 - 1400), s * (y0 + y1) / 2, stack.from + stack.count * stack.step + 90]])).flat(), 90, 'chrome', 12)];
};
const CRAWLER_CRANES = [
  { id: '100t', tonnes: 100, model: 'LR 1100.1', weight: 94400, wide: 5000, track: { length: 6275, height: 1000, shoe: 900 }, belly: 620, ring: 2000, swing: 4700, insert: 6000,
    boom: { pivot: [1200, 1900], high: 1475, wide: 1605, foot: 5500, head: 8500, off: 480, lengths: [14, 62], angles: [15, 84] }, upper: { low: 1360, deck: 1760, roof: 3060, wide: 3490, walk: 2380, tail: -4500, house: [-3150, 900], cab: [1270, 1330, 1400, 980] },
    frame: [-3650, 5650], winches: [[350, 2150, 260], [-650, 2150, 260], [-1750, 2150, 230]], block: [640, 5], tail: [-4640, -3230], stack: { from: 1405, slab: 700, step: 475, count: 4, gap: 780 }, ballast: stacked, show: [26000, 64, 9000],
    setup: ['29,3 t ballast achter en 15,3 t onder, 360° rondom', '29.3 t rear and 15.3 t carbody counterweight, 360°'], source: source('Liebherr, technische gegevens LR 1100.1', 'https://assets-cdn.liebherr.com/assets/api/cefd5f66-e5c0-40c1-ad67-199e34abb5af/Original', 'De hoofdmaten, de ballast en de lastentabel') },
  { id: '300t', tonnes: 300, model: 'LR 1300', weight: 290000, wide: 8000, track: { length: 9650, height: 1400, shoe: 1200 }, belly: 900, ring: 3000, swing: 6980, insert: 12000,
    boom: { pivot: [1700, 2250], high: 2470, wide: 2970, foot: 10000, head: 7000, off: 700, lengths: [20, 98], angles: [15, 86] }, upper: { low: 1680, deck: 2250, roof: 3750, wide: 4100, walk: 2750, tail: -6300, house: [-4200, 1200], cab: [1950, 2150, 1750, 1100] },
    frame: [-5700, 8300], winches: [[500, 2850, 360], [-900, 2850, 360], [-2500, 2850, 320]], block: [820, 8], tail: [-6750, -4500], stack: { from: 1650, step: 335, count: 10, gap: 1640, out: 3465 }, ballast: winged, show: [44000, 66, 12000],
    setup: ['124 t ballast achter en 57 t onder, 360° rondom', '124 t rear and 57 t carbody counterweight, 360°'], source: source('Liebherr, technische gegevens LR 1300', 'https://www.liebherr.com/shared/media/construction-machinery/deep-foundation/pdf/data-sheet-archive/lr-series-tier-4i/liebherr-lr-1300-crawler-crane-data-sheet-english-tier4i-10351411.pdf', 'De hoofdmaten, de ballast en de lastentabel') },
].map(crawlerCrane);

// ---------------------------------------------------------------------------------------------
// A silo for dry mortar with a mixing pump below it, and a mezzanine floor.
// ---------------------------------------------------------------------------------------------
const SILO = (() => {
  const r = '(d / 2)';
  const [low, high] = ['(zo + hk)', '(H - 260)'];
  const legs = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const [a, f] = [`(0.3536 * d - 20)`, '(bv / 2 - 140)'];
  const legAt = (t, [x, y]) => { const v = `(${a} + ${t} * (${f} - ${a}))`; return [`${x} * ${v}`, `${y} * ${v}`, `(1 - ${t}) * (${low} + 500) + 30`]; };
  const step = 60 * deg;
  const zp = '(zo - 330)'; const LIFT = 'if(og, 80, 0)';
  return make({
    id: 'mortelsilo', name: ['Mortelsilo', 'Mortar silo'], text: ['Silo voor droge mortel op de bouw, op vier poten, met vul- en ontluchtingsleiding, ladder en een mengpomp onder de uitloop.', 'Silo for dry mortar on a building site, on four legs, with a fill and a vent pipe, a ladder and a mixing pump below its outlet.'], preview: '18-m3',
    parts: [pose('opstelling', { dz: LIFT }), within('opstelling',
      round('silo', 'z', [['zo', 0], ['zo', 140], [low, r], [high, r], ['H - 60', 330], ['H - 60', 0]], 'white'),
      round('silo-kraag', 'z', [['H - 70', 0], ['H - 20', 0], ['H - 20', 300], ['H - 70', 300]], 'light'),
      pose('naden', { countZ: 'max(2, round((H - 260 - zo - hk) / 1000)) + 1', stepZ: `(${high} - ${low}) / max(2, round((H - 260 - zo - hk) / 1000))`, dz: low }), on('naden', round('silo-naad', 'z', [[-9, `${r} - 6`], [-9, `${r} + 7`], [9, `${r} + 7`], [9, `${r} - 6`]], 'light')),
      round('silo-ring', 'z', [[`${low} + 380`, `${r} - 6`], [`${low} + 380`, `${r} + 45`], [`${low} + 470`, `${r} + 45`], [`${low} + 470`, `${r} - 6`]], 'grey'),
      // The lid with its clamps, and eyes to lift the silo.
      round('mangat', 'z', [['H - 20', 0], ['H + 22', 0], ['H + 22', 210], ['H + 2', 262], ['H - 20', 262]], 'light', [0, 0, 0]), rods('mangat-klem', range(6).map((i) => i * step).map((t) => [[262 * Math.cos(t), 262 * Math.sin(t), 'H - 34'], [262 * Math.cos(t), 262 * Math.sin(t), 'H + 34']]), 30, 'dark', 8), rods('mangat-greep', line([-80, -120, 'H + 18'], [-80, -120, 'H + 62'], [80, -120, 'H + 62'], [80, -120, 'H + 18']), 16, 'dark', 8),
      rods('hijsoog', both((s) => line([`${s} * 0.36 * d`, -60, 'H - 230'], [`${s} * 0.36 * d`, -60, 'H + 40'], [`${s} * 0.36 * d`, 60, 'H + 40'], [`${s} * 0.36 * d`, 60, 'H - 230'])).flat(), 32, 'grey', 10),
      // Legs, frame at the ground, feet and bracing.
      rods('poot', legs.map((c) => [legAt(0, c), legAt(1, c)]), 140, 'grey', 4), rods('poot-kop', legs.map(([x, y]) => [[`${x} * (${a} - 30)`, `${y} * (${a} - 30)`, `${low} + 480`], [`${x} * (${a} + 10)`, `${y} * (${a} + 10)`, `${low} + 60`]]), 190, 'grey', 4),
      rods('voetframe', legs.map((c, i) => { const q = legs[(i + 1) % 4]; return [legAt(0.97, c), legAt(0.97, q)]; }), 100, 'grey', 4), rods('schoor', [[0, 1], [2, 3]].flatMap(([i, k]) => [[legAt(0.9, legs[i]), legAt(0.12, legs[k])], [legAt(0.9, legs[k]), legAt(0.12, legs[i])]]), 48, 'grey', 8),
      legs.map(([x, y], i) => [block(`voetplaat-${i + 1}`, [`${x} * ${f} - 170`, `${x} * ${f} + 170`], [`${y} * ${f} - 170`, `${y} * ${f} + 170`], [0, 26], 'grey')]),
      shown('schotten', 'og', undefined, both((s, i) => [0, 1, 2].map((k) => block(`onderlegbalk-${3 * i + k + 1}`, ['-bv / 2 - 250', 'bv / 2 + 250'], [`${s} * ${f} - 310 + ${k * 210}`, `${s} * ${f} - 110 + ${k * 210}`], [-80, -1], 'plank')))),
      // Two rails with pins, by which a silo lorry takes it up and sets it down.
      both((s, i) => block(`opnamerail-${i + 1}`, [s * 480 - 50, s * 480 + 50], [`-${r} - 150`, '0.4 * -d'], ['zo + 300', 'H - 420'], 'grey')), rods('opnamepen', [`${low} + 300`, 'H - 700'].map((z) => [[-560, `-${r} - 110`, z], [560, `-${r} - 110`, z]]), 80, 'dark', 14), rods('opnamedwars', [0.2, 0.5, 0.8].map((t) => `zo + 300 + ${t} * (H - 720 - zo)`).map((z) => [[-480, `-${r} - 90`, z], [480, `-${r} - 90`, z]]), 70, 'grey', 4),
      // The fill pipe with its coupling, the vent with a dust bag.
      bar('vulleiding', [[`${r} + 130`, 1150], [`${r} + 130`, 'H + 160'], [`${r} - 420`, 'H + 160'], [`${r} - 420`, 'H - 190']], 89, 'alu', 200, { y: 180 }), rods('vulkoppeling', [[[`${r} + 130`, 180, 1090], [`${r} + 130`, 180, 1200]]], 124, 'dark', 16), rods('vulkoppeling-hevel', both((s) => [[`${r} + 130`, `180 + ${s * 62}`, 1160], [`${r} + 130`, `180 + ${s * 92}`, 1090]]), 18, 'chrome', 6),
      bar('ontluchting', [[`${r} + 150`, 1900], [`${r} + 150`, 'H + 220'], [`${r} - 380`, 'H + 220'], [`${r} - 380`, 'H - 200']], 140, 'alu', 220, { y: -180 }), round('stofzak', 'z', [[1000, 0], [1000, 90], [1040, 130], [1600, 140], [1850, 110], [1910, 78], [1910, 0]], 'cloth', [`${r} + 150`, -180, 0]),
      rods('leidingbeugel', [`${low} + 700`, 'H - 700'].flatMap((z) => [[[`${r} - 20`, 180, z], [`${r} + 130`, 180, z]], [[`${r} - 20`, -180, z], [`${r} + 150`, -180, z]]]), 40, 'grey', 4),
      // The ladder with its cage hoops, and a rail on the roof.
      shown('ladder', 'la', undefined, rods('ladder-boom', both((s) => line([`-${r} - 190`, s * 200, 400], [`-${r} - 190`, s * 200, 'H + 700'], [`-${r} + 380`, s * 200, 'H + 700'], [`-${r} + 380`, s * 200, 'H - 200'])).flat(), 42, 'zinc', 10), rods('ladder-steun', both((s) => [`${low} + 500`, 'H - 500'].map((z) => [[`-${r} - 190`, s * 200, z], [`-${r} + 60`, s * 200, z]])).flat(), 36, 'zinc', 8)),
      pose('sporten', { countZ: 'if(la, round((H - 300) / 280), 0)', stepZ: '(H - 300) / round((H - 300) / 280)', dz: 520 }), on('sporten', rods('ladder-sport', [[[`-${r} - 190`, -200, 0], [`-${r} - 190`, 200, 0]]], 28, 'zinc', 8)),
      pose('kooi', { countZ: 'if(la, max(1, round((H - 2900) / 900)) + 1, 0)', stepZ: '(H - 2900) / max(1, round((H - 2900) / 900))', dz: 2400 }), on('kooi', rods('ladder-kooi', range(8).map((i) => (90 + i * 22.5) * deg).map((t, i) => [t, t + 22.5 * deg].map((q) => [`-${r} - 200 + ${R(620 * Math.cos(q))}`, R(340 * Math.sin(q)), 0])), 30, 'zinc', 6)),
      shown('kooistaven', 'la', undefined, rods('ladder-kooistaaf', [112.5, 157.5, 180, 202.5, 247.5].map((q) => q * deg).map((q) => [[`-${r} - 200 + ${R(620 * Math.cos(q))}`, R(340 * Math.sin(q)), 2400], [`-${r} - 200 + ${R(620 * Math.cos(q))}`, R(340 * Math.sin(q)), 'H - 500']]), 24, 'zinc', 6)),
      // The outlet: a flange, a butterfly valve with a lever, a vibrator and a hatch on the cone.
      round('uitloop', 'z', [['zo - 190', 0], ['zo + 6', 0], ['zo + 6', 190], ['zo - 14', 190], ['zo - 14', 145], ['zo - 60', 145], ['zo - 60', 180], ['zo - 130', 180], ['zo - 130', 145], ['zo - 176', 145], ['zo - 176', 190], ['zo - 190', 190]], 'grey'), rods('uitloop-bout', range(8).map((i) => (i * 45 + 22) * deg).flatMap((t) => [['zo - 30', 'zo + 22'], ['zo - 206', 'zo - 160']].map(([p, q]) => [[170 * Math.cos(t), 170 * Math.sin(t), p], [170 * Math.cos(t), 170 * Math.sin(t), q]])), 18, 'dark', 6), rods('klephendel', [[[0, 170, 'zo - 95'], [0, 230, 'zo - 95']], [[0, 225, 'zo - 95'], [260, 235, 'zo - 95']]], 24, 'signal', 8),
      disc('trilmotor', 'y', 170, -130, 130, 'dark', ['0.33 * d', 0, 'zo + 0.52 * hk'], 16), block('trilmotor-voet', ['0.24 * d', '0.33 * d'], [-90, 90], ['zo + 0.52 * hk - 60', 'zo + 0.52 * hk + 60'], 'grey'),
      // The mixing pump: a dosing screw with its motor, a mixing tube, a pump and a hose.
      shown('mengpomp', 'mp', undefined,
        block('doseerbak', [-330, 330], [-210, 210], [`${zp} - 150`, 'zo - 188'], 'orange', 0), rods('doseerbak-rand', ringed([-335, -215, `${zp} + 60`], [335, -215, `${zp} + 60`], [335, 215, `${zp} + 60`], [-335, 215, `${zp} + 60`]), 22, 'orange', 4),
        round('mengmotor', 'x', [[-840, 0], [-330, 0], [-330, 120], [-370, 150], [-520, 150], [-540, 125], [-790, 125], [-840, 90]], 'light', [0, 0, `${zp} - 20`]), rods('mengmotor-rib', range(12).map((i) => i * 30 * deg).map((t) => [[-780, R(128 * Math.cos(t)), `${zp} - 20 + ${R(128 * Math.sin(t))}`], [-550, R(128 * Math.cos(t)), `${zp} - 20 + ${R(128 * Math.sin(t))}`]]), 14, 'light', 4),
        round('mengbuis', 'x', [[330, 0], [900, 0], [900, 100], [880, 118], [860, 100], [370, 100], [350, 125], [330, 125]], 'dark', [0, 0, `${zp} - 60`]), round('pomp-stator', 'x', [[900, 0], [1290, 0], [1290, 45], [1250, 72], [930, 72], [900, 95]], 'orange', [0, 0, `${zp} - 60`]), rods('pomp-spanbout', range(4).map((i) => (45 + i * 90) * deg).map((t) => [[880, R(92 * Math.cos(t)), `${zp} - 60 + ${R(92 * Math.sin(t))}`], [1290, R(62 * Math.cos(t)), `${zp} - 60 + ${R(62 * Math.sin(t))}`]]), 16, 'chrome', 6),
        disc('pomp-manometer', 'y', 90, -150, -100, 'chrome', [1240, 0, `${zp} + 20`], 6), rods('pomp-manometersteel', [[[1240, -110, `${zp} + 20`], [1240, -20, `${zp} - 40`]]], 22, 'chrome', 8),
        block('besturingskast', [-260, 200], [210, 400], [`${zp} - 170`, `${zp} + 190`], 'grey'), rods('besturingskast-naad', ringed([-235, 401, `${zp} - 145`], [175, 401, `${zp} - 145`], [175, 401, `${zp} + 165`], [-235, 401, `${zp} + 165`]), 7, 'dark', 6), ['signal', 'green', 'amber'].map((p, i) => disc(`besturingsknop-${i + 1}`, 'y', 38, 400, 422, p, [-160 + i * 90, 0, `${zp} + 90`], 5)), disc('hoofdschakelaar', 'y', 70, 400, 428, 'signal', [80, 0, `${zp} - 40`], 6),
        rods('waterslang-aansluiting', line([-300, 330, `${zp} - 100`], [420, 250, `${zp} - 40`], [420, 110, `${zp} - 20`]), 27, 'blue', 10))),
      // The hoses lie on the ground, whatever the silo stands on.
      shown('slangen', 'mp', undefined, rods('waterslang', [...smooth([[-1700, 760, 14], [-1200, 560, 14], [-800, 640, 14], [-400, 520, 14]]), ...line([-400, 520, 14], [-320, 440, 80], [-300, 330, `${zp} - 100 + ${LIFT}`])], 27, 'blue', 10),
        rods('mortelslang', [...line([1285, 0, `${zp} - 60 + ${LIFT}`], [1420, 0, `${zp} - 80 + ${LIFT}`], [1540, 0, `0.9 * (${zp} + ${LIFT}) - 90`], [1630, 4, `0.55 * (${zp} + ${LIFT})`], [1690, 15, `0.25 * (${zp} + ${LIFT})`], [1760, 40, 60], [1860, 90, 27]), ...smooth([[1860, 90, 27], [2300, 380, 27], [2800, 420, 27], [3200, 120, 27], [3700, -80, 27]], 6)], 52, 'hose', 12))],
    parameters: [size('V', 'V', 'Inhoud (l)', 'Volume (l)'), size('d', 'd', 'Diameter', 'Diameter'), size('H', 'H', 'Hoogte', 'Height'), size('bv', 'b_v', 'Buitenmaat van de voeten', 'Outer size of the feet'), size('zo', 'z_o', 'Uitloop boven de grond', 'Outlet above the ground'), size('hk', 'h_k', 'Hoogte van de kegel', 'Height of the cone'), mass('m', 'm', 'Eigen gewicht, leeg', 'Empty weight'), yes('mp', 'mp', 'Mengpomp', 'Mixing pump'), yes('la', 'la', 'Ladder met kooi', 'Ladder with a cage'), yes('og', 'og', 'Onderlegbalken', 'Timbers below the feet')],
    types: [[12, 2400, 6300, 2200, 2050, 1960, 1700], [18, 2400, 6570, 2400, 1250, 1960, 2400], [20, 2500, 6610, 2500, 1080, 2040, 2600], [22, 2500, 7100, 2500, 1130, 2040, 2700]].map(([V, d, H, bv, zo, hk, m]) => type(`Mortelsilo ${V} m³`, `Mortar silo ${V} m³`, { V: V * 1000, d, H, bv, zo, hk, m }, ['bouwsilo', 'droge mortel', 'mengpomp', 'doorstroommenger', 'metselmortel', 'silo op poten', 'spuitmortel'], `${V}-m3`)),
    sources: [source('maxit, Silo technology', 'https://www.maxit.de/en/interesting-facts/silo-technology/', 'De inhoud, de diameter, de hoogte, de maat van de voeten en het eigen gewicht')],
    note: 'Inhoud, diameter, hoogte, voetmaat en gewicht zijn van het genoemde blad. De hoogte van de uitloop en de kegel zijn eigen maten die bij die inhoud passen; de mengpomp is een eigen voorbeeld.',
  });
})();

const MEZZANINE = (() => {
  const under = '(H - 38 - hs)';
  const ko = 110;
  const [sx, sy] = [`((L - ${2 * ko}) / nx)`, `((B - ${2 * ko}) / ny)`];
  const nj = `max(2, round((L - 100) / 600))`;
  const G = 300; // from the gate to the corner
  const xs = `min(xt, L - ${G} - bp - bt - 600)`;
  const nt = 'max(3, round(H / 185))';
  const rise = `(H / ${nt})`;
  const run = '(H / (sin(a) / cos(a)))';
  const slope = (x) => `(H - (${x}) * sin(a) / cos(a))`;
  /** A railing along one edge: two rails, posts on foot plates and a toe board. */
  const rail = (id, place, long, there = '1') => [pose(id, { ...place, dz: 'H', countX: there }),
    on(id, rods(`${id}-regel`, [1100, 560].map((z) => [[21, 40, z], [`${long} - 21`, 40, z]]), 42, 'yellow', 12), block(`${id}-schopplaat`, [0, `${long}`], [10, 14], [6, 150], 'yellow')),
    pose(`${id}-stijlen`, { countX: `max(1, round(${long} / 1400)) + 1`, stepX: `(${long} - 42) / max(1, round(${long} / 1400))`, dx: 21 }, id),
    on(`${id}-stijlen`, rods(`${id}-stijl`, [[[0, 40, 0], [0, 40, 1100]]], 42, 'yellow', 12), block(`${id}-voetje`, [-21, 21], [15, 95], [0, 8], 'yellow'))];
  const gate = `(L - ${G} - bp)`;
  const leaf = (id, s) => on(id, rods(`${id}-frame`, ringed([30, 0, 150], ['bp / 2 - 12', 0, 150], ['bp / 2 - 12', 0, 1090], [30, 0, 1090]), 34, 'yellow', 10), rods(`${id}-tussen`, [[[30, 0, 620], ['bp / 2 - 12', 0, 620]], ...[0.33, 0.66].map((t) => [[`30 + ${t} * (bp / 2 - 42)`, 0, 150], [`30 + ${t} * (bp / 2 - 42)`, 0, 1090]])], 21, 'yellow', 8), rods(`${id}-scharnier`, [260, 980].map((z) => [[0, 0, z - 40], [0, 0, z + 40]]), 34, 'zinc', 10), rods(`${id}-scharnierlip`, [260, 980].map((z) => [[0, 0, z], [34, 0, z]]), 16, 'zinc', 6), s > 0 ? block(`${id}-slot`, ['bp / 2 - 60', 'bp / 2 - 6'], [-24, 24], [820, 920], 'dark') : null);
  const I = (h, b, tf, tw) => [[`-${b} / 2`, 0], [`${b} / 2`, 0], [`${b} / 2`, tf], [tw / 2, tf], [tw / 2, `${h} - ${tf}`], [`${b} / 2`, `${h} - ${tf}`], [`${b} / 2`, h], [`-${b} / 2`, h], [`-${b} / 2`, `${h} - ${tf}`], [-tw / 2, `${h} - ${tf}`], [-tw / 2, tf], [`-${b} / 2`, tf]];
  const cross = (id, place, s) => [pose(id, { ...place, countX: 'if(ks, 1, 0)' }), on(id, rods(`${id}-kruis`, [[[`0.5 * kb`, 0, 160], [`${s} - 0.5 * kb`, 0, `${under} - hl - 60`]], [[`0.5 * kb`, 0, `${under} - hl - 60`], [`${s} - 0.5 * kb`, 0, 160]]], 20, 'zinc', 10), rods(`${id}-schetsplaat`, [[`0.5 * kb`, 160], [`0.5 * kb`, `${under} - hl - 60`], [`${s} - 0.5 * kb`, 160], [`${s} - 0.5 * kb`, `${under} - hl - 60`]].map(([x, z]) => [[x, -5, z], [x, 5, z]]), 130, 'light', 4))];
  return make({
    id: 'entresolvloer', name: ['Entresolvloer', 'Mezzanine floor'], text: ['Vrijstaande tussenvloer voor een magazijn of hal op stalen kolommen, met hoofdliggers, vloerliggers, spaanplaat, een trap, leuningen met schopplaat en een poort voor pallets.', 'Free-standing intermediate floor for a warehouse or hall on steel columns, with main beams, joists, chipboard, a stair, railings with a toe board and a gate for pallets.'],
    folder: '23-vloeren', category: 'structure', material: 'staal', preview: '12000x8000x3000', classification: [IFC('IfcElementAssembly'), SFB('23.2')],
    parts: [
      pose('kolommen', { dx: ko, dy: ko, countX: 'nx + 1', stepX: sx, countY: 'ny + 1', stepY: sy }), on('kolommen', block('kolom', ['-kb / 2', 'kb / 2'], ['-kb / 2', 'kb / 2'], [15, `${under} - hl - 12`], 'light'), block('kolom-voetplaat', ['-1.1 * kb', '1.1 * kb'], ['-1.1 * kb', '1.1 * kb'], [0, 15], 'light'), block('kolom-kopplaat', ['-0.8 * kb', '0.8 * kb'], ['-0.6 * kb', '0.6 * kb'], [`${under} - hl - 12`, `${under} - hl`], 'light'),
        rods('ankerbout', both((s) => both((q) => [[`${s * 0.86} * kb`, `${q * 0.86} * kb`, 10], [`${s * 0.86} * kb`, `${q * 0.86} * kb`, 52]])).flat(), 16, 'zinc', 8), rods('ankermoer', both((s) => both((q) => [[`${s * 0.86} * kb`, `${q * 0.86} * kb`, 16], [`${s * 0.86} * kb`, `${q * 0.86} * kb`, 30]])).flat(), 28, 'zinc', 6)),
      pose('beschermers', { dx: ko, dy: ko, countX: 'if(kp, nx + 1, 0)', stepX: sx, countY: 'ny + 1', stepY: sy }), on('beschermers', upright('kolombeschermer', [[['-kb / 2 - 22', '-kb / 2 - 22'], ['kb / 2 + 22', '-kb / 2 - 22'], ['kb / 2 + 22', 'kb / 2 + 22'], ['-kb / 2 - 22', 'kb / 2 + 22']], [['-kb / 2 - 2', '-kb / 2 - 2'], ['-kb / 2 - 2', 'kb / 2 + 2'], ['kb / 2 + 2', 'kb / 2 + 2'], ['kb / 2 + 2', '-kb / 2 - 2']]], 60, 700, 'warn')),
      pose('hoofdliggers', { dy: ko, dz: `${under} - hl`, countY: 'ny + 1', stepY: sy }), on('hoofdliggers', across('hoofdligger', I('hl', '(0.5 * hl)', 11, 8), 5, 'L - 5', 'light')),
      pose('schotjes', { dx: ko, dy: ko, dz: `${under} - hl`, countX: 'nx + 1', stepX: sx, countY: 'ny + 1', stepY: sy }), on('schotjes', both((s, i) => block(`hoofdligger-schot-${i + 1}`, [-4, 4], s > 0 ? [4, '0.24 * hl'] : ['-0.24 * hl', -4], [11, 'hl - 11'], 'light')), rods('hoofdligger-bout', both((s) => both((q) => [[`${s * 0.55} * kb`, `${q * 0.16} * hl`, -26], [`${s * 0.55} * kb`, `${q * 0.16} * hl`, 24]])).flat(), 24, 'zinc', 6)),
      pose('kinderbalken', { dx: 50, dz: under, countX: `${nj} + 1`, stepX: `(L - 165) / ${nj}` }), on('kinderbalken', side('kinderbalk', [[0, 0], [65, 0], [65, 20], [62.5, 20], [62.5, 2.5], [2.5, 2.5], [2.5, 'hs - 2.5'], [62.5, 'hs - 2.5'], [62.5, 'hs - 20'], [65, 'hs - 20'], [65, 'hs'], [0, 'hs']], 30, 'B - 30', 'zinc')),
      // Boards, the seams between them and an edge profile all round.
      block('vloerplaat', [0, 'L'], [0, 'B'], ['H - 38', 'H'], 'ply'), pose('naden-lang', { countY: 'max(1, round(B / 900)) - 1', stepY: 'B / max(1, round(B / 900))', dy: 'B / max(1, round(B / 900))' }), on('naden-lang', rods('vloernaad', [[[10, 0, 'H'], ['L - 10', 0, 'H']]], 4, 'dark', 4)), pose('naden-dwars', { countX: 'max(1, round(L / 2400)) - 1', stepX: 'L / max(1, round(L / 2400))', dx: 'L / max(1, round(L / 2400))' }), on('naden-dwars', rods('vloernaad-dwars', [[[0, 10, 'H'], [0, 'B - 10', 'H']]], 4, 'dark', 4)),
      block('randprofiel-1', [-4, 'L + 4'], [-4, 0], [under, 'H'], 'yellow'), block('randprofiel-2', [-4, 'L + 4'], ['B', 'B + 4'], [under, 'H'], 'yellow'), block('randprofiel-3', [-4, 0], [0, 'B'], [under, 'H'], 'yellow'), block('randprofiel-4', ['L', 'L + 4'], [0, 'B'], [under, 'H'], 'yellow'),
      cross('schoor-1', { dx: ko, dy: `B - ${ko}` }, sx), cross('schoor-2', { dx: ko, dy: `B - ${ko} - ${sy}`, swing: 90 }, sy),
      // Railings at the other three sides and beside the stair and the gate.
      rail('leuning-rechts', { dx: 'L', swing: 90 }, 'B'), rail('leuning-achter', { dx: 'L', dy: 'B', swing: 180 }, 'L'), rail('leuning-links', { dy: 'B', swing: 270 }, 'B'),
      rail('leuning-trap', {}, `max(60, ${xs})`, `if(tr, if(${xs} > 200, 1, 0), 0)`), rail('leuning-voor', { dx: `if(tr, ${xs} + bt, 0)` }, `(if(po, ${gate}, L) - if(tr, ${xs} + bt, 0))`), rail('leuning-hoek', { dx: `L - ${G}` }, `${G}`, 'if(po, 1, 0)'),
      // The gate: two leaves that swing over the floor.
      pose('poort-1-plaats', { dx: gate, dy: 40, dz: 'H', countX: 'if(po, 1, 0)' }), pose('poort-1', { swing: 'op' }, 'poort-1-plaats'), leaf('poort-1', 1), pose('poort-2-plaats', { dx: `L - ${G}`, dy: 40, dz: 'H', swing: 180, countX: 'if(po, 1, 0)' }), pose('poort-2', { swing: '-op' }, 'poort-2-plaats'), leaf('poort-2', -1),
      // The stair: two strings, treads of grating and a rail at both sides. It goes down along its own x.
      pose('trap', { dx: xs, dy: -4, swing: -90, countX: 'if(tr, 1, 0)' }),
      on('trap', both((s, i) => side(`trapboom-${i + 1}`, [[0, 'H - 240'], ['(H - 240) * cos(a) / sin(a)', 0], ['(H + 40) * cos(a) / sin(a)', 0], ['48 * cos(a) / sin(a)', 'H - 8'], [0, 'H - 8']], s > 0 ? 'bt - 8' : 0, s > 0 ? 'bt' : 8, 'yellow')),
        rods('trapleuning', [30, 'bt - 30'].flatMap((y) => [[[-20, y, 'H + 1080'], [`${run} - 60`, y, `${slope(`${run} - 60`)} + 1000`]], [[`${run} - 60`, y, `${slope(`${run} - 60`)} + 1000`], [`${run} - 20`, y, 760]], [[-20, y, 'H + 1080'], [-20, y, 'H - 5']], [[-20, y, 'H + 540'], [`${run} - 60`, y, `${slope(`${run} - 60`)} + 500`]]]), 42, 'yellow', 12), rods('trapleuning-stijl', [30, 'bt - 30'].flatMap((y) => [0.05, 0.36, 0.67, 0.97].map((t) => [[`${t} * ${run}`, y, `${slope(`${t} * ${run}`)} - 40`], [`${t} * ${run}`, y, `${slope(`${t} * ${run}`)} + ${R(1080 - 80 * t)}`]])), 38, 'yellow', 10),
        both((s, i) => block(`trapvoet-${i + 1}`, ['(H - 200) * cos(a) / sin(a)', '(H + 10) * cos(a) / sin(a)'], s > 0 ? ['bt - 90', 'bt - 8'] : [8, 90], [0, 10], 'yellow'))),
      pose('treden', { lean: '-a', countX: `${nt} - 1`, stepX: `${rise} / sin(a)`, dx: `${rise} * cos(a) / sin(a)`, dz: `H - ${rise}` }, 'trap'), pose('trede-recht', { lean: 'a' }, 'treden'),
      on('trede-recht', block('trede', [`-${rise} * cos(a) / sin(a) - 25`, -6], [8, 'bt - 8'], [-32, 0], 'zinc'), block('trede-neus', [-6, 0], [8, 'bt - 8'], [-38, 0], 'dark'), rods('trede-rooster', range(5).map((i) => [[`-${rise} * cos(a) / sin(a) * ${(i + 0.5) / 5}`, 14, 0], [`-${rise} * cos(a) / sin(a) * ${(i + 0.5) / 5}`, 'bt - 14', 0]]), 5, 'dark', 4))],
    motion: { joints: [{ id: 'poort-links', kind: 'rotate', parameter: 'op', pose: 'poort-1', axis: 'Z', needs: 'po' }, { id: 'poort-rechts', kind: 'rotate', parameter: 'op', pose: 'poort-2', axis: 'Z', needs: 'po' }] },
    parameters: [size('L', 'L', 'Lengte', 'Length'), size('B', 'B', 'Breedte', 'Width'), wide('H', 'H', 'Bovenkant vloer', 'Top of the floor', 3000, 2200, 6000), { ...number('nx', 'n_x', 'Velden in de lengte', 'Bays along the length') }, number('ny', 'n_y', 'Velden in de breedte', 'Bays across the width'), size('kb', 'k_b', 'Kolom, vierkante koker', 'Column, square hollow section'), size('hl', 'h_l', 'Hoogte hoofdligger', 'Main beam height'), size('hs', 'h_s', 'Hoogte vloerligger', 'Joist height'),
      yes('tr', 'tr', 'Trap', 'Stair'), wide('xt', 'x_t', 'Plaats van de trap vanaf links', 'Place of the stair from the left', 0, 0, 20000), wide('bt', 'b_t', 'Breedte van de trap', 'Stair width', 1000, 800, 1500), turned('a', 'a', 'Helling van de trap', 'Pitch of the stair', 38, 30, 45), yes('po', 'po', 'Poort voor pallets', 'Gate for pallets'), wide('bp', 'b_p', 'Breedte van de poort', 'Gate width', 1800, 1200, 2400), turned('op', 'op', 'Poort open', 'Gate open', 0, 0, 90), yes('ks', 'ks', 'Windverband', 'Bracing'), yes('kp', 'kp', 'Kolombeschermers', 'Column guards'),
      worked('Hv', 'H_v', 'Vrije hoogte onder de ligger', 'Clear height below the beam')],
    formulas: [{ parameter: 'Hv', expression: `${under} - hl` }],
    types: [[6000, 5000, 2800, 2, 1, 100, 240], [10000, 5000, 2800, 3, 1, 100, 270], [12000, 8000, 3000, 3, 2, 120, 300], [15000, 10000, 3500, 4, 2, 120, 330]].map(([L, B, H, nx, ny, kb, hl]) => type(`Entresolvloer ${L} x ${B}, vloer op ${H}`, `Mezzanine floor ${L} x ${B}, floor at ${H}`, { L, B, H, nx, ny, kb, hl, hs: 200 }, ['tussenvloer', 'magazijnvloer', 'verdiepingsvloer magazijn', 'entresol', 'insteekvloer', 'platform', 'mezzanine'], `${L}x${B}x${H}`)),
    sources: [source('BiGDUG, Spec sheets for Mezzanine Floor Kits', 'https://manuals.bigdug.co.uk/Spec+sheets+for+Mezzanine+Floor+Kits.pdf', 'De opbouw met kolommen, hoofdliggers, vloerliggers en spaanplaat van 38 mm')],
    note: 'De opbouw en de dikte van de vloerplaat zijn gangbaar; de afmetingen, de profielen en de stramienen zijn een eigen voorbeeld. De constructeur bepaalt de kolommen, de liggers en de lasten op de vloer daaronder.',
  });
})();

// ---------------------------------------------------------------------------------------------
// Site signs, a storage area, a loose trailer, a parking island and a ram post.
// ---------------------------------------------------------------------------------------------
// Capitals as strokes in a box of 4 by 6, for words on a sign and on the ground.
const STROKES = {
  A: '0004 0426 2644 4440 0242', B: '0006 0636 3645 4544 4433 3303 3342 4241 4130 3000', D: '0006 0626 2644 4442 4220 2000', E: '4000 0006 0646 0333', F: '0006 0646 0333', G: '4635 3516 1605 0501 0110 1030 3041 4143 4323', H: '0006 4046 0343', I: '2026', J: '4641 4130 3010 1001', K: '0006 0246 1340', L: '0600 0040', M: '0006 0623 2346 4640', N: '0006 0640 4046',
  O: '0105 0516 1636 3645 4541 4130 3010 1001', P: '0006 0636 3645 4544 4433 3303', R: '0006 0636 3645 4544 4433 3303 2340', S: '4536 3616 1605 0504 0413 1333 3342 4241 4130 3010 1001', T: '2026 0646', U: '0601 0110 1030 3041 4146', V: '0620 2046', W: '0610 1024 2430 3046', Z: '0646 4600 0040',
};
/** A word as strokes, its middle at 0: pairs of places in letter heights, the foot of the letters at 0. */
function written(word) {
  const step = 5.6; const all = word.length * step - 1.6;
  return [...word].flatMap((c, i) => (STROKES[c]?.split(' ') ?? []).map((s) => [[(i * step + Number(s[0]) - all / 2) / 6, Number(s[1]) / 6], [(i * step + Number(s[2]) - all / 2) / 6, Number(s[3]) / 6]]));
}
/** A word on a board that is seen from the front; `front` is the place of its face along y. */
const word = (id, text, x, z, high, front, paint, thick = 0.14) => rods(id, written(text).map((l) => l.map(([u, v]) => [R(x + u * high), front + (thick * high) / 2 - 3, R(z + v * high)])), thick * high, paint, 4);

const SIGNS = (() => {
  const T0 = 25; // thickness of a board with a folded edge
  const F = -T0;
  const flat = (id, corners, paint, more = 2, r = 0) => side(id, corners, F - more, F + 1, paint, r);
  const dot = (id, x, z, d, paint, more = 2) => disc(id, 'y', d, F - more, F + 1, paint, [x, 0, z]);
  const panel = (id, w, h, paint, edge) => [side(id, [[-w / 2, 0, 40], [w / 2, 0, 40], [w / 2, h, 40], [-w / 2, h, 40]], F, 0, paint), side(`${id}-rand`, [[-w / 2 + 22, 22, 30], [w / 2 - 22, 22, 30], [w / 2 - 22, h - 22, 30], [-w / 2 + 22, h - 22, 30]], F - 1.2, F + 1, edge), side(`${id}-veld`, [[-w / 2 + 36, 36, 22], [w / 2 - 36, 36, 22], [w / 2 - 36, h - 36, 22], [-w / 2 + 36, h - 36, 22]], F - 2, F + 1, paint)];
  // An arrow that turns in the face of the board: 0 to the right, 90 ahead, 180 to the left.
  const arrow = (id, x, z, k, paint) => [pose(id, { lean: 'pr', dx: x, dy: F - 2, dz: z }), on(id, side(`${id}-vorm`, [[-1.05, -0.22], [0.2, -0.22], [0.2, -0.62], [1.05, 0], [0.2, 0.62], [0.2, 0.22], [-1.05, 0.22]].map(([u, v]) => [R(u * k), R(v * k)]), -3, 3, paint))];
  const lorryMark = (id, x, z, k, paint) => [flat(`${id}-1`, [[-1, 0.28], [0.32, 0.28], [0.32, 1.15], [-1, 1.15]].map(([u, v]) => [x + u * k, z + v * k]), paint, 4), flat(`${id}-2`, [[0.38, 0.28], [1, 0.28], [1, 0.62], [0.82, 0.98], [0.38, 0.98]].map(([u, v]) => [x + u * k, z + v * k]), paint, 4), ...[-0.62, -0.22, 0.7].map((u, i) => dot(`${id}-${i + 3}`, x + u * k, z + 0.2 * k, 0.32 * k, paint, 4.5))];
  const man = (id, x, z, k, paint) => [dot(`${id}-1`, x, z + 1.62 * k, 0.44 * k, paint, 4), flat(`${id}-2`, [[-0.36, 0], [-0.04, 0], [-0.04, 0.6], [0.04, 0.6], [0.04, 0], [0.36, 0], [0.36, 1.32], [-0.36, 1.32]].map(([u, v]) => [x + u * k, z + v * k]), paint, 4, 0)];
  const [K, W] = ['dark', 'white'];
  const kinds = [
    { id: 'bouwverkeer', nl: 'Bouwverkeer', en: 'Site traffic', b: 1200, h: 800, words: ['bouwroute', 'vrachtverkeer', 'inrit bouwplaats'], parts: [panel('bouwverkeer', 1200, 800, 'yellow', K), lorryMark('bouwverkeer-wagen', -270, 370, 230, K), arrow('pijl-bouwverkeer', 330, 520, 170, K), word('bouwverkeer-tekst', 'BOUWVERKEER', 0, 125, 98, F, K)] },
    { id: 'parkeren', nl: 'Parkeren personeel', en: 'Staff parking', b: 800, h: 1000, words: ['parkeerbord', 'parkeren bouwplaats', 'parkeerterrein'], parts: [panel('parkeren', 800, 1000, 'blue', W), flat('parkeren-letter-1', [[-150, 440], [-60, 440], [-60, 610], [40, 610], [105, 628], [150, 675], [165, 745], [150, 815], [105, 862], [40, 880], [-150, 880]], W, 4), flat('parkeren-letter-2', [[-60, 690], [35, 690], [65, 712], [75, 745], [65, 778], [35, 800], [-60, 800]], 'blue', 5), arrow('pijl-parkeren', 0, 300, 130, W), word('parkeren-tekst', 'PERSONEEL', 0, 95, 76, F, W)] },
    { id: 'melden', nl: 'Bezoekers melden', en: 'Visitors report here', b: 1000, h: 800, words: ['bezoekers', 'receptie bouwplaats', 'meldplicht', 'uitvoerder'], parts: [panel('melden', 1000, 800, 'white', K), man('melden-bezoeker', -330, 370, 170, 'blue'), flat('melden-balie', [[-150, 370], [-90, 370], [-90, 500], [130, 500], [130, 545], [-150, 545]], 'blue', 4), man('melden-portier', 30, 560, 100, 'blue'), arrow('pijl-melden', 325, 510, 110, K), word('melden-tekst-1', 'MELDEN', 0, 205, 95, F, K), word('melden-tekst-2', 'BIJ DE UITVOERDER', 0, 90, 50, F, K)] },
    { id: 'losplaats', nl: 'Losplaats', en: 'Unloading area', b: 1000, h: 800, words: ['laad- en losplaats', 'leveranciers', 'leveringen'], parts: [panel('losplaats', 1000, 800, 'white', K), lorryMark('losplaats-wagen', -230, 360, 210, K), flat('losplaats-pallet-1', [[60, 300], [230, 300], [230, 330], [60, 330]], K, 4), flat('losplaats-pallet-2', [[75, 340], [215, 340], [215, 470], [75, 470]], K, 4), arrow('pijl-losplaats', 345, 500, 95, K), word('losplaats-tekst', 'LOSPLAATS', 0, 115, 102, F, K)] },
    { id: 'huisregels', nl: 'Beschermingsmiddelen', en: 'Protective equipment', b: 1200, h: 1600, words: ['huisregels', 'veiligheidsbord', 'pbm', 'helm verplicht', 'poortbord'], parts: [panel('huisregels', 1200, 1600, 'white', 'blue'), flat('huisregels-kop', [[-560, 1330], [560, 1330], [560, 1560], [-560, 1560]], 'blue', 3), word('huisregels-tekst', 'VEILIG WERKEN', 0, 1400, 84, F, W),
      [[-280, 980], [280, 980], [-280, 480], [280, 480]].map(([x, z], i) => dot(`gebod-${i + 1}`, x, z, 400, 'blue', 3)),
      // A helmet, a boot, a vest and glasses, in white on blue.
      flat('teken-helm-1', [[-420, 940], [-400, 1020], [-350, 1075], [-280, 1095], [-210, 1075], [-160, 1020], [-140, 940]], W, 5), flat('teken-helm-2', [[-445, 905], [-115, 905], [-130, 932], [-430, 932]], W, 5),
      flat('teken-schoen-1', [[205, 1100], [310, 1100], [312, 990], [395, 945], [400, 885], [205, 885]], W, 5), flat('teken-schoen-2', [[195, 855], [405, 855], [405, 876], [195, 876]], W, 5),
      flat('teken-vest-1', [[-385, 360], [-292, 360], [-292, 480], [-340, 610], [-385, 580], [-365, 500]], W, 5), flat('teken-vest-2', [[-268, 360], [-175, 360], [-195, 500], [-175, 580], [-220, 610], [-268, 480]], W, 5),
      dot('teken-bril-1', 210, 480, 120, W, 5), dot('teken-bril-2', 350, 480, 120, W, 5), dot('teken-bril-3', 210, 480, 80, 'blue', 6), dot('teken-bril-4', 350, 480, 80, 'blue', 6), flat('teken-bril-5', [[120, 500], [440, 500], [440, 520], [120, 520]], W, 5.5),
      [150, 200].map((z, i) => flat(`huisregels-regel-${i + 1}`, [[-430 + 60 * i, z - 60], [430 - 60 * i, z - 60], [430 - 60 * i, z - 34], [-430 + 60 * i, z - 34]], 'grey', 3))] },
  ];
  return make({
    id: 'bouwplaatsbord', name: ['Bouwplaatsbord', 'Site sign'], text: ['Bord voor een bouwplaats met een woord en een teken: bouwverkeer, parkeren, melden, losplaats of beschermingsmiddelen; op twee palen met een voet of aan een bouwhek.', 'Sign for a building site with a word and a mark: site traffic, parking, reporting, unloading or protective equipment; on two posts with a foot or on a fence.'],
    lod: 350, preview: 'bouwverkeer', material: 'metaal-aluminium', classification: [IFC('IfcSign'), { system: 'NL-SfB 2005', reason: REASON }],
    parts: [pose('bord', { dz: 'if(pl, ho, 0)' }), kinds.map((k, i) => { const { parts } = k; const id = `soort-${i + 1}`; return [pose(id, { countX: `if(s == ${i + 1}, 1, 0)` }, 'bord'), within(id, parts)]; }),
      // Two rails on the back with clamps, the posts and feet of concrete.
      within('bord', rods('klemrail', [0.2, 0.8].map((t) => [['-0.42 * b', 13, `${t} * h`], ['0.42 * b', 13, `${t} * h`]]), 26, 'alu', 4)),
      shown('palen', 'pl', undefined, both((s, i) => [round(`paal-${i + 1}`, 'z', [[10, 0], ['ho + h + 40', 0], ['ho + h + 40', 21], ['ho + h + 34', 24.2], [10, 24.2]], 'zinc', [`${s} * 0.34 * b`, 52, 0]), rods(`paalbeugel-${i + 1}`, [0.2, 0.8].map((t) => [[`${s} * 0.34 * b - 34`, 52, `ho + ${t} * h`], [`${s} * 0.34 * b + 34`, 52, `ho + ${t} * h`]]), 60, 'alu', 4),
        plan(`voet-${i + 1}`, [[-140, -350, 40], [140, -350, 40], [140, 350, 40], [-140, 350, 40]], 0, 130, 'ballast')]).map((g, i) => [pose(`voetplaats-${i + 1}`, { dx: `${i ? -1 : 1} * 0.34 * b`, dy: 52 }), g.slice(0, 2), on(`voetplaats-${i + 1}`, g[2])]))],
    parameters: [{ ...number('s', 's', 'Soort bord', 'Kind of sign') }, size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte bord', 'Height of the board'), wide('ho', 'h_o', 'Onderkant bord boven de grond', 'Underside of the board above the ground', 1200, 200, 2500), turned('pr', 'pr', 'Pijl: 0 rechts, 90 rechtdoor, 180 links', 'Arrow: 0 right, 90 ahead, 180 left', 0, 0, 180), yes('pl', 'pl', 'Op palen met een voet', 'On posts with a foot')],
    types: kinds.map((k, i) => type(`Bouwplaatsbord ${k.nl.toLowerCase()} ${k.b} x ${k.h}`, `Site sign, ${k.en.toLowerCase()}, ${k.b} x ${k.h}`, { s: i + 1, b: k.b, h: k.h }, ['bouwbord', 'terreinbord', 'bewegwijzering bouwplaats', ...k.words], k.id)),
    sources: [OWN], note: 'De borden zijn een eigen, neutraal voorbeeld en volgen geen voorschrift voor verkeersborden op de openbare weg. De voet ligt los op de grond; reken hem na op wind.',
  });
})();

const AREA = (() => {
  const kinds = [['tasveld', 'TASVELD', 'Tasveld', 'Storage area', 6000, 10000, ['opslag', 'opslagterrein']], ['wapening', 'WAPENING', 'Tasveld wapening', 'Storage area, reinforcement', 6000, 14000, ['wapeningsstaal', 'vlechtplaats']], ['prefab', 'PREFAB', 'Tasveld prefab', 'Storage area, precast', 8000, 15000, ['kanaalplaten', 'prefab beton']], ['staal', 'STAAL', 'Tasveld staal', 'Storage area, steel', 5000, 15000, ['staalconstructie', 'liggers']], ['hout', 'HOUT', 'Tasveld hout', 'Storage area, timber', 5000, 12000, ['bekisting', 'balken']], ['afval', 'AFVAL', 'Afvalplaats', 'Waste area', 4000, 8000, ['milieustraat', 'containers', 'bouwafval']], ['losplaats', 'LOSPLAATS', 'Losplaats', 'Unloading bay', 4000, 18000, ['laad- en losplaats', 'opstelplaats vrachtwagen']]];
  const ground = [['p1', 'Rijplaten', 'Road plates'], ['p2', 'Puin', 'Rubble']];
  const face = 14; // top of the lines
  return make({
    id: 'tasveld', name: ['Tasveld', 'Storage area'], text: ['Vak voor de opslag van materiaal op een bouwplaatstekening, met een rand, een naam op de grond, hoekpaaltjes met lint en een vloer van rijplaten of puin.', 'Area for storing material on a site plan, with a border, a name on the ground, corner posts with tape and a floor of road plates or rubble.'],
    lod: 300, preview: 'tasveld', material: 'generiek', classification: [IFC('IfcSpatialZone'), { system: 'NL-SfB 2005', reason: REASON }],
    parts: [
      shown('puinbed', 'rp == false', undefined, block('puin', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], ['-hv', 0], 'grondstof-split')),
      pose('platen', { dx: '-b / 2', dy: '-l / 2', countX: 'if(rp, max(1, round(b / 1000)), 0)', stepX: 'b / max(1, round(b / 1000))', countY: 'max(1, round(l / 3000))', stepY: 'l / max(1, round(l / 3000))' }),
      on('platen', block('rijplaat', [6, 'b / max(1, round(b / 1000)) - 6'], [6, 'l / max(1, round(l / 3000)) - 6'], [-15, 0], 'tread'), rods('rijplaat-gat', [[40, 40], ['b / max(1, round(b / 1000)) - 40', 'l / max(1, round(l / 3000)) - 40']].map(([x, y]) => [[x, y, -10], [x, y, 1]]), 44, 'dark', 10)),
      // The border, two diagonals of a storage area and the name.
      rods('rand', ringed(['-b / 2 + 60', '-l / 2 + 60', face - 60], ['b / 2 - 60', '-l / 2 + 60', face - 60], ['b / 2 - 60', 'l / 2 - 60', face - 60], ['-b / 2 + 60', 'l / 2 - 60', face - 60]), 120, 'white', 4),
      shown('kruis', 'dk', undefined, rods('diagonaal', [[[-1, -1], [-0.24, -0.24]], [[0.24, 0.24], [1, 1]], [[-1, 1], [-0.24, 0.24]], [[0.24, -0.24], [1, -1]]].map((q) => q.map(([x, y]) => [`${x} * (b / 2 - 120)`, `${y} * (l / 2 - 120)`, face - 34])), 60, 'white', 4)),
      kinds.map(([, text], i) => shown(`naam-${i + 1}`, `if(na, s == ${i + 1}, false)`, undefined, rods(`tekst-${i + 1}`, written(text).map((l) => l.map(([u, v]) => [`${R(1e5 * (0.5 - v)) / 100} * th / 1000`, `${R(1e5 * u) / 100} * th / 1000`, `${face} - 0.07 * th`])), '0.14 * th', 'yellow', 4))),
      pose('palen', {}, undefined, [['-b / 2 + 60', '-l / 2 + 60'], ['b / 2 - 60', '-l / 2 + 60'], ['b / 2 - 60', 'l / 2 - 60'], ['-b / 2 + 60', 'l / 2 - 60']]), pose('paaltje-plaats', { countX: 'if(af, 1, 0)' }, 'palen'),
      on('paaltje-plaats', round('paaltje', 'z', [[0, 0], [1000, 0], [1000, 14], [985, 21], [40, 21], [40, 105], [10, 140], [0, 140]], 'dark'), round('paaltje-band', 'z', [[760, 19], [760, 23], [860, 23], [860, 19]], 'white')),
      shown('lint', 'af', undefined, rods('afzetlint', ringed(['-b / 2 + 60', '-l / 2 + 60', 900], ['b / 2 - 60', '-l / 2 + 60', 900], ['b / 2 - 60', 'l / 2 - 60', 900], ['-b / 2 + 60', 'l / 2 - 60', 900]).flatMap(([p, q]) => [[p, q]]), 28, 'hazard', 4))],
    parameters: [number('s', 's', 'Soort', 'Kind'), wide('b', 'b', 'Breedte', 'Width', 6000, 2000, 60000), wide('l', 'l', 'Lengte', 'Length', 10000, 3000, 100000), wide('hv', 'h_v', 'Dikte van het puin', 'Thickness of the rubble', 200, 50, 500), yes('rp', 'rp', 'Rijplaten in plaats van puin', 'Road plates instead of rubble'), yes('na', 'na', 'Naam op de grond', 'Name on the ground'), wide('th', 't_h', 'Letterhoogte', 'Letter height', 900, 300, 3000), yes('dk', 'dk', 'Diagonalen', 'Diagonals'), yes('af', 'af', 'Paaltjes met lint', 'Posts with tape'), { ...worked('A', 'A', 'Oppervlakte', 'Area'), kind: 'number', unit: 'm2' }],
    formulas: [{ parameter: 'A', expression: 'b * l / 1000000' }],
    types: kinds.map(([id, , nl, en, b, l, words], i) => type(`${nl} ${b} x ${l}`, `${en} ${b} x ${l}`, { s: i + 1, b, l }, ['opslagplaats', 'bouwplaatsinrichting', 'depot', `${b}x${l}`, ...words], id)),
    sources: [OWN], note: 'De maten zijn een eigen voorbeeld; pas de breedte en de lengte aan het materiaal en aan de kraan aan.',
  });
})();

/** The wheels and axles of a trailer round x = 0, with springs and mudguards. */
function bogie({ D, W, twin, B, spacing, floor }) {
  const places = [spacing, 0, -spacing]; const y = B / 2 - W / 2 - 15; const r = D / 2 + 60;
  const arc = (x) => range(11).map((i) => (20 + i * 14) * deg).map((t) => [x + r * Math.cos(t), D / 2 + r * Math.sin(t)]);
  return [axles('wiel', places, 2 * y, D, W, { nuts: 10, tread: 36 }, 'asstel'),
    twin ? rods('wiel-binnen', places.flatMap((x) => both((s) => [[x, s * (y - W / 2 - 30), D / 2], [x, s * (y - 1.5 * W - 20), D / 2]])), D - 14, 'rubber', 32) : null,
    rods('luchtveer', places.flatMap((x) => both((s) => [[x - 330, s * 560, D / 2 + 30], [x - 330, s * 560, floor - 430]])), 260, 'rubber', 20), rods('veerarm', places.flatMap((x) => both((s) => [[x + 470, s * 560, floor - 560], [x - 380, s * 560, D / 2 + 20]])), 90, 'dark', 4), rods('veerbok', places.flatMap((x) => both((s) => [[x + 470, s * 560, floor - 600], [x + 470, s * 560, floor - 380]])), 130, 'dark', 4), rods('schokdemper', places.flatMap((x) => both((s) => [[x - 60, s * 470, D / 2 + 60], [x + 300, s * 470, floor - 420]])), 70, 'light', 12),
    rods('spatbord-beugel', places.flatMap((x) => both((s) => [[x, s * 480, D + 40], [x, s * (B / 2 - 60), D + 40]])), 44, 'dark', 8), rods('spatlap-beugel', both((s) => [[-spacing - D / 2 - 85, s * 480, floor - 300], [-spacing - D / 2 - 85, s * (B / 2 - 45), floor - 300]]), 40, 'dark', 4),
    places.flatMap((x, i) => both((s, k) => { const outer = arc(x).map((p) => p.map(R)); const inner = arc(x).map(([u, v]) => [R(x + ((u - x) * (r - 26)) / r), R(D / 2 + ((v - D / 2) * (r - 26)) / r)]); return side(`spatbord-${2 * i + k + 1}`, [...outer, ...inner.reverse()], s > 0 ? B / 2 - (twin ? 2 : 1) * W - 40 : -B / 2 + 25, s > 0 ? B / 2 - 25 : -B / 2 + (twin ? 2 : 1) * W + 40, 'dark'); })),
    both((s, i) => block(`spatlap-${i + 1}`, [-spacing - D / 2 - 90, -spacing - D / 2 - 80], s > 0 ? [B / 2 - (twin ? 2 : 1) * W - 30, B / 2 - 35] : [35 - B / 2, (twin ? 2 : 1) * W + 30 - B / 2], [260, floor - 290], 'rubber'))];
}
function trailer(c) {
  const { width: B, D, floor: zf, front, curtain } = c;
  const half = B / 2; const back = `(${front} - L)`; const H = 4000; const deck = zf - 30; const under = deck - 110;
  const leg = -2550;
  const low = `(420 * (1 - pu / 100))`;
  const every = (id, n, inset, ...parts) => [pose(id, { dx: `${back} + ${inset}`, countX: n, stepX: `(L - ${2 * inset}) / (${n} - 1)` }, 'oplegger'), on(id, ...parts)];
  const doors = curtain ? both((s, i) => { const id = `achterdeur-${i + 1}`; const y = s * (half - 30); return [pose(`${id}-plaats`, { dx: `${back} - 12`, dy: y, swing: s > 0 ? -90 : 90 }, 'oplegger'), pose(id, { swing: `${-s} * do` }, `${id}-plaats`),
    // The leaf lies along its own x from the hinge; its outer face is at the rear.
    on(id, block(`${id}-blad`, [10, half - 34], s > 0 ? [-30, 10] : [-10, 30], [zf + 10, H - 130], 'light'), rods(`${id}-stang`, [0.35, 0.78].map((t) => [[t * half, s * -48, zf - 70], [t * half, s * -48, H - 90]]), 34, 'chrome', 10), rods(`${id}-stangbeugel`, [0.35, 0.78].flatMap((t) => [zf + 200, zf + 1250, H - 400].map((z) => [[t * half - 45, s * -40, z], [t * half + 45, s * -40, z]])), 44, 'zinc', 4),
      rods(`${id}-greep`, [0.35, 0.78].map((t, k) => [[t * half, s * -66, zf + 420 + k * 60], [t * half + (k ? -340 : 340), s * -66, zf + 420 + k * 60]]), 26, 'dark', 8), rods(`${id}-scharnier`, [0.1, 0.38, 0.66, 0.92].map((t) => zf + 10 + t * (H - zf - 140)).flatMap((z) => [[[0, 0, z - 60], [0, 0, z + 60]], [[0, s * -36, z], [190, s * -36, z]]]), 40, 'zinc', 8), rods(`${id}-rubber`, ringed([18, s * -32, zf + 20], [half - 42, s * -32, zf + 20], [half - 42, s * -32, H - 140], [18, s * -32, H - 140]), 16, 'rubber', 6))]; }) : null;
  const upper = curtain ? [
    block('kopschot', [front - 50, front], [-half + 5, half - 5], [zf, H - 100], 'white'), rods('kopschot-naad', [-0.6, -0.2, 0.2, 0.6].map((t) => [[front + 1, t * half, zf + 60], [front + 1, t * half, H - 160]]), 14, 'light', 4),
    block('dakraam', [`${back} + 10`, front - 10], [-half + 8, half - 8], [H - 100, H - 62], 'light'), side('dak', [[`${back} + 20`, H - 62], [front - 20, H - 62], [front - 60, H], [`${back} + 60`, H]], -half + 30, half - 30, 'white'),
    both((s, i) => block(`zeilrail-${i + 1}`, [`${back} + 10`, front - 10], s > 0 ? [half - 70, half - 2] : [2 - half, 70 - half], [H - 200, H - 96], 'alu')),
    rods('hoekstijl', both((s) => [[`${back} + 50`, s * (half - 56), zf], [`${back} + 50`, s * (half - 56), H - 100]]), 100, 'light', 4), rods('hoekstijl-voor', both((s) => [[front - 100, s * (half - 56), zf], [front - 100, s * (half - 56), H - 100]]), 100, 'light', 4),
    // Three movable posts with laths between them, seen when the curtain is away.
    pose('rongen', { dx: back, countX: 4, stepX: 'L / 5' }, 'oplegger'), pose('rongen-in', { dx: 'L / 5' }, 'rongen'), on('rongen-in', rods('schuifrong', both((s) => [[0, s * (half - 56), zf], [0, s * (half - 56), H - 200]]), 84, 'alu', 4)),
    rods('insteeklat', both((s) => [600, 1250, 1900].map((z) => [[`${back} + 90`, s * (half - 50), zf + z], [front - 150, s * (half - 50), zf + z]])).flat(), 26, 'alu', 4),
    // The curtains with their straps, buckles and a pocket below.
    pose('zeilen', { countX: 'if(ze, 1, 0)' }, 'oplegger'), on('zeilen', both((s, i) => block(`zeil-${i + 1}`, [`${back} + 20`, front - 40], s > 0 ? [half - 12, half - 6] : [6 - half, 12 - half], [zf - 60, H - 170], 'blue')), rods('zeil-spanbuis', both((s) => [`${back} + 34`, front - 56].map((x) => [[x, s * (half - 8), zf - 90], [x, s * (half - 8), H - 180]])).flat(), 30, 'alu', 10)),
    pose('spanbanden', { dx: `${back} + 420`, countX: 'if(ze, round((L - 840) / 560) + 1, 0)', stepX: '(L - 840) / round((L - 840) / 560)' }, 'oplegger'), on('spanbanden', rods('zeilband', both((s) => [[0, s * (half - 5), zf - 40], [0, s * (half - 5), H - 175]]), 20, 'dark', 4), both((s, i) => [block(`zeilgesp-${i + 1}`, [-26, 26], s > 0 ? [half - 8, half + 8] : [-half - 8, 8 - half], [zf - 130, zf - 20], 'zinc'), block(`zeilhaak-${i + 1}`, [-14, 14], s > 0 ? [half - 26, half - 2] : [2 - half, 26 - half], [zf - 175, zf - 120], 'zinc')])),
    doors,
  ] : [
    // A headboard of galvanised planks between two posts, stake pockets, stakes and winches.
    rods('kopschot-stijl', both((s) => [[front - 45, s * (half - 60), deck - 90], [front - 45, s * (half - 60), zf + 1200]]), 90, 'dark', 4), [0, 1, 2, 3].map((i) => block(`kopschot-${i + 1}`, [front - 70, front - 28], [-half + 105, half - 105], [zf + 8 + i * 298, zf + 296 + i * 298], 'zinc')),
    pose('rongen', { dx: `${back} + 900`, countX: 'if(ro, max(2, round((L - 1800) / 2300) + 1), 0)', stepX: '(L - 1800) / (max(2, round((L - 1800) / 2300) + 1) - 1)' }, 'oplegger'), on('rongen', rods('rong', both((s) => [[0, s * (half - 60), deck - 60], [0, s * (half - 60), zf + 900]]), 76, 'zinc', 4), rods('rongkop', both((s) => [[0, s * (half - 60), zf + 890], [0, s * (half - 60), zf + 912]]), 86, 'dark', 4)),
    pose('sjorlieren', { dx: `${back} + 650`, countX: 'max(2, round((L - 1300) / 1250) + 1)', stepX: '(L - 1300) / (max(2, round((L - 1300) / 1250) + 1) - 1)' }, 'oplegger'), on('sjorlieren', rods('sjorlier', both((s) => [[-55, s * (half - 60), under - 40], [55, s * (half - 60), under - 40]]), 74, 'dark', 12), rods('sjorlier-beugel', both((s) => [-68, 68].map((x) => [[x, s * (half - 60), under - 90], [x, s * (half - 60), under + 20]])).flat(), 26, 'dark', 4)),
  ];
  const parts = [
    pose('oplegger', {}), within('oplegger',
      // Two main beams that become shallow over the tractor, cross members, an edge rail and the floor.
      both((s, i) => side(`hoofdligger-${i + 1}`, [[`${back} + 120`, deck - 330], [-3900, deck - 470], [-2900, deck - 470], [-2100, zf - (curtain ? 190 : 300)], [front - 120, zf - (curtain ? 190 : 300)], [front - 120, deck - 4], [`${back} + 120`, deck - 4]], s * 480 - 6, s * 480 + 6, 'dark')), both((s, i) => block(`flens-${i + 1}`, [`${back} + 120`, front - 120], [s * 480 - 70, s * 480 + 70], [deck - 18, deck - 2], 'dark')), both((s, i) => side(`onderflens-${i + 1}`, [[`${back} + 120`, deck - 344], [-3900, deck - 484], [-2900, deck - 484], [-2900, deck - 468], [-3900, deck - 468], [`${back} + 120`, deck - 328]], s * 480 - 70, s * 480 + 70, 'dark')),
      block('vloer', [`${back} + 20`, front - 60], [-half + 62, half - 62], [deck, zf], curtain ? 'ply' : 'zinc'), both((s, i) => across(`randprofiel-${i + 1}`, [[s * (half - 62), deck - 100], [s * (half - 4), deck - 100], [s * (half - 4), zf + 6], [s * (half - 62), zf + 6]], `${back}`, `${front}`, curtain ? 'light' : 'dark')), block('achterbalk', [`${back} - 6`, `${back} + 40`], [-half + 4, half - 4], [deck - 210, zf + 4], curtain ? 'light' : 'dark'),
      disc('koppelplaat', 'z', 1000, zf - (curtain ? 206 : 316), zf - (curtain ? 190 : 300), 'dark', [0, 0, 0], 4), round('koppelpen', 'z', [[zf - (curtain ? 290 : 400), 0], [zf - (curtain ? 206 : 316), 0], [zf - (curtain ? 206 : 316), 45], [zf - (curtain ? 236 : 346), 45], [zf - (curtain ? 240 : 350), 25], [zf - (curtain ? 270 : 380), 25], [zf - (curtain ? 274 : 384), 36], [zf - (curtain ? 290 : 400), 36]], 'chrome'), block('koppelbalk', [-560, 700], [-500, 500], [zf - (curtain ? 190 : 300), deck - 20], 'dark'),
      // Landing legs: a fixed outer tube, a cross shaft and a crank.
      rods('steunpoot-huis', both((s) => [[leg, s * 850, 640], [leg, s * 850, deck - 20]]), 150, 'grey', 4), rods('steunpoot-schoor', both((s) => [[leg - 20, s * 850, 760], [leg - 700, s * 520, deck - 380]]), 60, 'grey', 4), rods('steunpoot-as', [[[leg, -850, 1000], [leg, half - 20, 1000]]], 34, 'zinc', 10), rods('steunpoot-slinger', line([leg, half - 20, 1000], [leg + 40, half - 10, 760], [leg + 40, half + 60, 760]), 26, 'dark', 8), rods('steunpoot-dwars', [[[leg, -850, 700], [leg, 850, 700]]], 60, 'grey', 4),
      // Side guards, a pallet rack, a spare wheel, air couplings and a tool box.
      rods('zijafscherming', both((s) => [560, 800].map((z) => [[`-wb + ${c.spacing + D / 2 + 260}`, s * (half - 40), z], [leg - 350, s * (half - 40), z]])).flat(), 86, 'alu', 4), pose('zijsteun', { dx: `-wb + ${c.spacing + D / 2 + 560}`, countX: 3, stepX: `(${leg - 650} + wb - ${c.spacing + D / 2 + 560}) / 2` }), on('zijsteun', rods('zijafscherming-steun', both((s) => [[0, s * (half - 90), 500], [0, s * (half - 90), deck - 90]]), 60, 'dark', 4)),
      block('gereedschapskist', [leg - 1500, leg - 800], [half - 640, half - 110], [500, 900], 'dark', 0), rods('gereedschapskist-naad', ringed([leg - 1460, half - 109, 535], [leg - 840, half - 109, 535], [leg - 840, half - 109, 865], [leg - 1460, half - 109, 865]), 9, 'light', 6), round('luchtketel', 'x', [[leg - 2300, 0], [leg - 1600, 0], [leg - 1600, 90], [leg - 1650, 140], [leg - 2250, 140], [leg - 2300, 90]], 'light', [0, -720, deck - 330]),
      rods('luchtkoppeling', [['signal', -140], ['amber', 140]].map(([, y]) => [[front - 20, y, zf + 230], [front + 45, y, zf + 230]]), 70, 'signal', 14), block('stekkerdoos', [front - 20, front + 40], [-45, 45], [zf + 190, zf + 280], 'dark'),
      // The rear: a bar against running under, buffers, lamps, a number plate and reflecting strips.
      rods('stootbalk', [[[`${back} + 90`, -half + 90, 520], [`${back} + 90`, half - 90, 520]], ...both((s) => [[`${back} + 90`, s * 480, 520], [`${back} + 170`, s * 480, deck - 330]])], 120, 'light', 4), both((s, i) => block(`aanrijbuffer-${i + 1}`, [`${back} - 70`, `${back} - 6`], [s * (half - 190) - 60, s * (half - 190) + 60], [deck - 190, zf - 10], 'rubber')),
      both((s, i) => [block(`achterlicht-huis-${i + 1}`, [`${back} - 26`, `${back} + 30`], s > 0 ? [half - 720, half - 300] : [300 - half, 720 - half], [deck - 200, deck - 80], 'dark'), ...[['signal', 360], ['amber', 460], ['lamp', 560], ['signal', 660]].map(([glow, y], k) => round(`achterlicht-${4 * i + k + 1}`, 'x', [[0, 0], [14, 0], [14, 42], [0, 42]], glow, [`${back} - 38`, s * (half - y), deck - 140]))]), block('kenteken-achter', [`${back} - 10`, `${back} + 20`], [-260, 260], [deck - 200, deck - 90], 'plate'),
      rods('markering-achter', [[[`${back} + 28`, -half + 120, 520], [`${back} + 28`, half - 120, 520]]], 50, 'hazard', 4)),
    pose('zijlichten', { dx: `${back} + 700`, countX: 5, stepX: '(L - 1400) / 4' }, 'oplegger'), on('zijlichten', rods('zijlicht', both((s) => [[-50, s * (half - 4), deck - 50], [50, s * (half - 4), deck - 50]]), 34, 'amber', 4)),
    every('dwarsliggers', 'round(L / 480)', 160, rods('dwarsligger', [[[0, -half + 40, deck - 50], [0, half - 40, deck - 50]]], 90, 'dark', 4)),
    pose('asstel', { dx: '-wb' }, 'oplegger'), on('asstel', bogie({ D, W: c.W, twin: c.twin, B, spacing: c.spacing, floor: deck })),
    pose('steunpoten', { dz: low }, 'oplegger'), on('steunpoten', rods('steunpoot', both((s) => [[leg, s * 850, 60], [leg, s * 850, 1040]]), 116, 'zinc', 4), both((s, i) => block(`steunpoot-voet-${i + 1}`, [leg - 150, leg + 150], [s * 850 - 130, s * 850 + 130], [0, 40], 'dark')), rods('steunpoot-voetpen', both((s) => [[leg, s * 850 - 90, 62], [leg, s * 850 + 90, 62]]), 60, 'dark', 12)),
    upper.flat(9).filter(Boolean).map((n) => (within('oplegger', n)[0])),
  ];
  return make({ id: c.id, name: c.name, text: c.text, preview: c.types[0][0], parts,
    motion: { joints: [{ id: 'steunpoten', kind: 'slide', parameter: 'pu', pose: 'steunpoten', axis: 'Z' }, ...(curtain ? [1, 2].map((i) => ({ id: `achterdeur-${i}`, kind: 'rotate', parameter: 'do', pose: `achterdeur-${i}`, axis: 'Z' })) : [])] },
    parameters: [size('L', 'L', 'Lengte', 'Length'), size('b', 'b', 'Breedte', 'Width'), size('hv', 'h_v', 'Hoogte vloer', 'Floor height'), size('wb', 'w_b', 'Koppelpen tot het middelste wiel', 'Kingpin to the middle wheel'), ...(curtain ? [size('h', 'h', 'Hoogte', 'Height')] : []), share('pu', 'p_u', 'Steunpoten uit', 'Landing legs out', 100), ...(curtain ? [turned('do', 'do', 'Achterdeuren open', 'Rear doors open', 0, 0, 260), yes('ze', 'ze', 'Zeilen dicht', 'Curtains closed')] : [yes('ro', 'ro', 'Rongen', 'Stakes')])],
    types: c.types.map(([id, nl, en, L, wb]) => type(`${c.name[0]}, ${nl} ${L}`, `${c.name[1]}, ${en} ${L}`, { L, b: B, hv: zf, wb, ...(curtain ? { h: H } : {}) }, c.words, id)),
    sources: [c.source], note: c.note });
}
const TRAILERS = [
  { id: 'oplegger-vlak', name: ['Vlakke oplegger', 'Flatbed trailer'], text: ['Losse oplegger met een vlakke laadvloer, een kopschot, rongen en drie assen; de steunpoten staan uit of ingedraaid.', 'Loose trailer with a flat load bed, a headboard, stakes and three axles; the landing legs stand out or wound up.'], width: 2500, D: 1120, W: 320, twin: true, floor: 1535, front: 1300, spacing: 1310, curtain: false,
    types: [['13m', 'drie assen,', 'three axles,', 13000, 7950], ['13-6m', 'drie assen,', 'three axles,', 13600, 8300]], words: ['losse oplegger', 'platte oplegger', 'open oplegger', 'trailer', 'platform', 'semi-trailer', 'flatbed'],
    source: source('Datablad drieassige vlakke oplegger 13 m', 'https://d1d8ii8cvb88ki.cloudfront.net/pktrucks/product-specsheets/div3604-schmitz-s.hd-3-axle-flatbed-trailer-specification-EN.pdf', 'De lengte, de breedte, de vloerhoogte, de plaats van de koppelpen en de wielbasis'), note: 'De maten van de oplegger van 13 m zijn van het genoemde blad; de lengte van 13,6 m, de rongen en de vorm zijn een eigen voorbeeld.' },
  { id: 'oplegger-schuifzeil', name: ['Schuifzeiloplegger', 'Curtain-sided trailer'], text: ['Losse oplegger met schuifzeilen, een dak, een kopschot en twee achterdeuren; de deuren gaan open en de steunpoten staan uit of ingedraaid.', 'Loose trailer with curtains, a roof, a headboard and two rear doors; the doors open and the landing legs stand out or wound up.'], width: 2550, D: 1040, W: 385, twin: false, floor: 1220, front: 1600, spacing: 1310, curtain: true,
    types: [['13-6m', 'drie assen,', 'three axles,', 13600, 8100], ['12m', 'kort,', 'short,', 12000, 7000]], words: ['losse oplegger', 'huifoplegger', 'tautliner', 'gordijnzeiloplegger', 'trailer', 'semi-trailer', 'curtainsider'],
    source: source('Don-Bur, specificatie van een enkeldeks oplegger met drie assen', 'https://www.slideshare.net/slideshow/tear-drop-specification-single-deck/60548611', 'De breedte, de plaats van de koppelpen en de afstand van de assen van een oplegger van 13,7 m'), note: 'Breedte, koppelpen, wielbasis en asafstand zijn gangbare maten van een oplegger van 13,6 m; de korte oplegger en de vorm zijn een eigen voorbeeld.' },
].map(trailer);

const ISLAND = (() => {
  const Q = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  const oval = (out) => Q.flatMap(([sx, sy, from]) => range(9).map((i) => (from + i * 11.25) * deg).map((t) => [`${sx} * (l / 2 - r) + ${R(1e5 * Math.cos(t)) / 100} * (r - ${out}) / 1000`, `${sy} * (b / 2 - r) + ${R(1e5 * Math.sin(t)) / 100} * (r - ${out}) / 1000`]));
  // Shrubs in rows, some 900 apart.
  const SHX = '(l - 2 * bb - 0.6 * r) / max(1, round((l - 2 * bb - 0.6 * r) / 900))'; const SHY = '(b - 2 * bb - 80) / max(1, round((b - 2 * bb - 80) / 850))'; const SHD = '900';
  // Section of the kerb: from its outer face inwards, with a sloping top edge.
  const kerb = [[0, -160], [0, 'hb - 60'], [35, 'hb'], ['bb', 'hb'], ['bb', -160]];
  return make({
    id: 'parkeereiland', name: ['Parkeereiland', 'Parking island'], text: ['Eiland tussen parkeervakken met een band rondom, afgeronde hoeken of ronde koppen en een vulling van gras, beplanting of klinkers.', 'Island between parking bays with a kerb all round, rounded corners or round ends, filled with grass, planting or pavers.'],
    folder: 'verharding', lod: 350, preview: 'kop-enkel', material: 'beton-prefab', classification: [IFC('IfcKerb'), { system: 'NL-SfB 2005', reason: YARD }],
    parts: [
      Q.map(([sx, sy, turn], i) => [pose(`hoek-${i + 1}`, { dx: `${sx} * (l / 2 - r)`, dy: `${sy} * (b / 2 - r)`, swing: turn }), on(`hoek-${i + 1}`, { ...node(`hoekband-${i + 1}`, 'bend', { section: [...kerb].map(([x, z]) => [`r - (${x})`, z]).reverse(), angle: 90 }, { material: 'cast' }) })]),
      both((s, i) => [pose(`lang-${i + 1}`, { swing: s > 0 ? 180 : 0, dy: `${s} * b / 2`, countX: 'if(l - 2 * r > 4, 1, 0)' }), on(`lang-${i + 1}`, across(`band-${i + 1}`, [...kerb].reverse(), '-max(1, l / 2 - r)', 'max(1, l / 2 - r)', 'cast'))]), both((s, i) => [pose(`kort-${i + 1}`, { swing: s > 0 ? 90 : 270, dx: `${s} * l / 2`, countX: 'if(b - 2 * r > 4, 1, 0)' }), on(`kort-${i + 1}`, across(`kopband-${i + 1}`, [...kerb].reverse(), '-max(1, b / 2 - r)', 'max(1, b / 2 - r)', 'cast'))]),
      // Joints between the kerbs on the long sides.
      pose('voegen', { countX: 'if(l - 2 * r > 900, round((l - 2 * r) / 1000) + 1, 0)', stepX: '(l - 2 * r) / max(1, round((l - 2 * r) / 1000))', dx: 'r - l / 2' }), on('voegen', both((s, i) => side(`bandvoeg-${i + 1}`, [[-4, -100], [4, -100], [4, 'hb + 0.6'], [-4, 'hb + 0.6']], s > 0 ? 'b / 2 - bb' : '-b / 2 + 36', s > 0 ? 'b / 2 - 36' : '-b / 2 + bb', 'grey'))),
      upright('grond', [oval('bb')], -150, 'hb + 120', 'grondstof-grond'),
      shown('gras', 'gr', undefined, upright('grasmat', [oval('bb + 2')], 'hb - 30', 22, 'leaf'), upright('gras-spriet', [oval('bb + 18')], 'hb - 8', 14, 'leaf')),
      pose('beplanting', { countX: 'if(gr, 0, if(kl, 0, 1))' }), on('beplanting', upright('bodembedekker', [oval('bb + 10')], 'hb - 30', 60, 'grondstof-grond')),
      pose('heesterplek', { dx: `(${SHX}) / 2 - (l - 2 * bb - 0.6 * r) / 2`, dy: `(${SHY}) / 2 - (b - 2 * bb - 80) / 2`, dz: 'hb + 28', countX: `round((l - 2 * bb - 0.6 * r) / (${SHX}))`, stepX: SHX, countY: `round((b - 2 * bb - 80) / (${SHY}))`, stepY: SHY }, 'beplanting'),
      on('heesterplek', round('heester', 'z', [[0, 0], ...range(8).map((i) => i / 7).map((t) => [`${R(100 * (0.02 + 0.86 * t)) / 100} * hp`, R(0.42 * Math.sqrt(1 - t ** 2.4) * 900)]).slice(0, -1), ['0.88 * hp', 0]], 'leaf'), node('heesterblad', 'foliage', { b: SHD, l: SHD, h: 'hp', leaf: 80, count: 170, seed: 4 }, { form: 'mound', material: 'leaf' })),
      pose('bestrating', { countX: 'if(gr, 0, if(kl, 1, 0))' }), on('bestrating', upright('klinkers', [oval('bb + 2')], 'hb - 30', 28, 'metselwerk-baksteen')),
    ],
    parameters: [size('l', 'l', 'Lengte', 'Length'), size('b', 'b', 'Breedte', 'Width'), size('r', 'r', 'Straal van de hoeken', 'Radius of the corners'), size('bb', 'b_b', 'Breedte van de band', 'Kerb width'), wide('hb', 'h_b', 'Band boven de weg', 'Kerb above the road', 120, 40, 200), yes('gr', 'gr', 'Gras', 'Grass', false), yes('kl', 'kl', 'Klinkers als er geen gras is', 'Pavers when there is no grass', false), wide('hp', 'h_p', 'Hoogte van de beplanting', 'Height of the planting', 450, 200, 1200)],
    types: [['kop-enkel', 'kop aan een rij', 'end of a row', 5000, 2000, 500], ['kop-dubbel', 'kop aan een dubbele rij', 'end of a double row', 10000, 2000, 1000], ['midden', 'tussen vakken', 'between bays', 5000, 2500, 500], ['strook', 'middenstrook', 'central strip', 15000, 1500, 750]].map(([id, nl, en, l, b, r]) => type(`Parkeereiland, ${nl}, ${l} x ${b}`, `Parking island, ${en}, ${l} x ${b}`, { l, b, r, bb: 130 }, ['verkeerseiland', 'plantvak', 'groenvak', 'parkeerterrein', 'middenberm', 'kopeiland'], id)),
    sources: [source('Gemeente Meierijstad, bijlage inrichting openbare ruimte', 'https://meierijstad.bestuurlijkeinformatie.nl/Document/View/1aced371-4f5e-43ec-b107-b320268f2534', 'De maat van een parkeervak van 5,00 x 2,50 m en de straal van 0,5 m in de hoeken')],
    note: 'De lengte volgt een parkeervak van 5 m; de breedten en de andere stralen zijn een eigen voorbeeld. Kijk voor een ontwerp naar de regels van de gemeente.',
  });
})();

const RAM = make({
  id: 'rampaal-staal', name: ['Rampaal van staal, gevuld met beton', 'Steel bollard filled with concrete'], text: ['Zware paal van stalen buis, gevuld met beton, die een gevel, deur of installatie beschermt; ingestort in een poer of op een voetplaat met ankers.', 'Heavy post of steel tube, filled with concrete, that protects a wall, a door or a machine; cast into a footing or on a base plate with anchors.'],
  category: 'furniture', preview: 'd159', material: 'staal', classification: [IFC('IfcFurniture'), { system: 'NL-SfB 2005', reason: YARD }],
  parts: [
    round('buis', 'z', [['if(vp, 15, -hi)', 'd / 2 - t'], ['if(vp, 15, -hi)', 'd / 2'], ['h - 6', 'd / 2'], ['h', 'd / 2 - 3'], ['h', 'd / 2 - t']], 'yellow'),
    round('betonvulling', 'z', [['if(vp, 15, -hi)', 0], ['if(vp, 15, -hi)', 'd / 2 - t - 0.2'], ['h', 'd / 2 - t - 0.2'], ['h + 0.05 * d', '0.36 * d'], ['h + 0.09 * d', '0.2 * d'], ['h + 0.1 * d', 0]], 'ballast'),
    pose('banden', { countZ: 'if(bn, 3, 0)', stepZ: '0.27 * h', dz: '0.24 * h' }), on('banden', round('band', 'z', [[0, 'd / 2 - 1'], [0, 'd / 2 + 0.8'], ['0.12 * h', 'd / 2 + 0.8'], ['0.12 * h', 'd / 2 - 1']], 'dark')),
    shown('plaatvoet', 'vp', undefined, plan('voetplaat', [['-bp / 2', '-bp / 2'], ['bp / 2', '-bp / 2'], ['bp / 2', 'bp / 2'], ['-bp / 2', 'bp / 2']], 0, 15, 'yellow'), round('lasrups', 'z', [[15, 'd / 2 - 1'], [15, 'd / 2 + 9'], [24, 'd / 2 - 1']], 'yellow'), range(4).map((i) => side(`schot-${i + 1}`, [['d / 2 - 1', 15], ['bp / 2 - 12', 15], ['bp / 2 - 12', 30], ['d / 2 - 1', 130]], -5, 5, 'yellow')).map((s, i) => [pose(`schot-plaats-${i + 1}`, { swing: 90 * i }, 'plaatvoet'), on(`schot-plaats-${i + 1}`, s)]),
      rods('anker', both((s) => both((q) => [[`${s} * (bp / 2 - 40)`, `${q} * (bp / 2 - 40)`, -140], [`${s} * (bp / 2 - 40)`, `${q} * (bp / 2 - 40)`, 48]])).flat(), 20, 'zinc', 10), rods('ankermoer', both((s) => both((q) => [[`${s} * (bp / 2 - 40)`, `${q} * (bp / 2 - 40)`, 19], [`${s} * (bp / 2 - 40)`, `${q} * (bp / 2 - 40)`, 35]])).flat(), 34, 'zinc', 6), rods('ankerring', both((s) => both((q) => [[`${s} * (bp / 2 - 40)`, `${q} * (bp / 2 - 40)`, 15], [`${s} * (bp / 2 - 40)`, `${q} * (bp / 2 - 40)`, 19]])).flat(), 44, 'zinc', 16)),
    pose('poer', { countX: 'if(vp, 0, 1)' }), on('poer', upright('poerblok', [[['-bf / 2', '-bf / 2'], ['bf / 2', '-bf / 2'], ['bf / 2', 'bf / 2'], ['-bf / 2', 'bf / 2']], range(24).map((i) => -i * 15 * deg).map((t) => [`${R(1e5 * Math.cos(t)) / 100} * (d / 2 + 0.5) / 1000`, `${R(1e5 * Math.sin(t)) / 100} * (d / 2 + 0.5) / 1000`])], '-hi - 100', 'hi + 100', 'cast'), upright('poerbodem', [[['-bf / 2', '-bf / 2'], ['bf / 2', '-bf / 2'], ['bf / 2', 'bf / 2'], ['-bf / 2', 'bf / 2']]], '-hi - 200', 100, 'cast'), rods('ankerstaaf', [[['-0.42 * bf', 0, '-hi + 90'], ['0.42 * bf', 0, '-hi + 90']], [[0, '-0.42 * bf', '-hi + 120'], [0, '0.42 * bf', '-hi + 120']]], 16, 'dark', 8))],
  parameters: [size('d', 'd', 'Diameter buis', 'Tube diameter'), size('t', 't', 'Wanddikte', 'Wall thickness'), wide('h', 'h', 'Hoogte boven de grond', 'Height above the ground', 1200, 500, 1500), yes('vp', 'vp', 'Op een voetplaat', 'On a base plate', false), wide('hi', 'h_i', 'Diepte in de poer', 'Depth in the footing', 600, 300, 1200), size('bf', 'b_f', 'Breedte van de poer', 'Footing width'), size('bp', 'b_p', 'Breedte van de voetplaat', 'Base plate width'), yes('bn', 'bn', 'Zwarte banden', 'Black bands')],
  types: [[114, 4.5, 400, 250], [159, 5, 500, 300], [194, 6, 600, 350], [219, 8, 600, 400], [273, 8, 800, 450]].map(([d, t, bf, bp]) => type(`Rampaal Ø${d} x ${dutch(t)}`, `Bollard Ø${d} x ${t}`, { d, t, bf, bp }, ['aanrijdbeveiliging', 'aanrijbeveiliging', 'stootpaal', 'beschermpaal', 'ramkraakpaal', 'bollard'], `d${d}`)),
  sources: [source('Logistiekdirect, aanrijdbeveiliging, palen', 'https://www.logistiekdirect.be/magazijn/magazijninrichting/aanrijdbeveiliging/palen?p=2', 'De diameters van 159 en 194 mm, de hoogte van 1200 mm en de twee manieren van plaatsen')],
  note: 'De andere diameters, de wanddikten, de voetplaat en de poer zijn een eigen voorbeeld. De constructeur bepaalt ze bij de botslast.',
});

// ---------------------------------------------------------------------------------------------
// People without a face, a bicycle, a wheelchair, a pick-up, a screen on a bridge and a bicycle clamp.
// ---------------------------------------------------------------------------------------------
const PERSON = [IFC('IfcBuildingElementProxy'), { system: 'NL-SfB 2005', reason: 'Geen onderdeel van het gebouw, maar een hulp bij het tekenen.' }];
const PEOPLE = { folder: '82-losse-inrichting', category: 'furniture', material: 'generiek', classification: PERSON };
const BODY_NOTE = 'De verhoudingen zijn een algemene vorm, geen bestaand mens.';
/** Parts of a size: a number, or a formula in thousandths, as formulas keep two decimals. */
const of = (unit) => (v) => (typeof unit === 'number' ? R(v * unit * 10) / 10 : `${R(v * 1e5) / 100} * ${unit} / 1000`);
/**
 * A figure of smooth limbs between joints. A place is [forward, to the left, up] in parts of the body
 * height; `at` turns it into x, y and z, `unit` is that height, a number or a parameter.
 */
function figure(name, unit, at, place) {
  const m = of(unit);
  /** A limb from a to b: rings of its place between them, its depth and its width; the ends are rounded. */
  const limb = (id, a, b, rings, paint, into = place) => {
    const [p, q] = [at(a), at(b)]; const d = q.map((v, i) => v - p[i]); const long = Math.hypot(...d); const flat = Math.hypot(d[0], d[1]);
    const swing = flat > 1e-4 ? Math.atan2(-d[1], -d[0]) / deg : Math.atan2(at([1, 0, 0])[1], at([1, 0, 0])[0]) / deg;
    const [first, last] = [rings[0], rings.at(-1)]; const cap = (r, k) => k * Math.min(r[1], r[2]) / long; const scaled = ([, w, y], t, k) => [t, k * w, k * y];
    const all = [scaled(first, first[0] - cap(first, 0.46), 0.3), scaled(first, first[0] - cap(first, 0.28), 0.8), ...rings, scaled(last, last[0] + cap(last, 0.28), 0.8), scaled(last, last[0] + cap(last, 0.46), 0.3)];
    return [pose(`${name}${id}-stand`, { lean: R(Math.acos(d[2] / long) / deg * 100) / 100, swing: R(swing * 100) / 100, dx: m(p[0]), dy: m(p[1]), dz: m(p[2]) }, into), on(`${name}${id}-stand`, loft(`${name}${id}`, all.map(([t, w, y]) => ring(m(t * long), m(y / 2), m(-y / 2), m(w))), paint))];
  };
  const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  /** The joint between a and b for two lengths, bent towards `way`. */
  const bent = (a, b, l1, l2, way) => { const d = b.map((v, i) => v - a[i]); const l = Math.min(Math.hypot(...d), l1 + l2 - 1e-4); const u = d.map((v) => v / Math.hypot(...d)); const x = (l * l + l1 * l1 - l2 * l2) / (2 * l); const y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const dot = way.reduce((s, v, i) => s + v * u[i], 0); const n = way.map((v, i) => v - dot * u[i]); const k = Math.hypot(...n); return a.map((v, i) => v + u[i] * x + (n[i] / k) * y); };
  return { m, limb, mid, bent,
    trunk: (hips, neck, paint, trousers) => [limb('broek', hips, neck, [[-0.13, 0.112, 0.168], [-0.04, 0.127, 0.194], [0.06, 0.131, 0.196], [0.1, 0.128, 0.188]], trousers), limb('romp', hips, neck, [[-0.06, 0.115, 0.17], [0.05, 0.125, 0.19], [0.32, 0.108, 0.16], [0.62, 0.128, 0.19], [0.86, 0.108, 0.215], [0.95, 0.08, 0.15], [1, 0.062, 0.075]], paint)],
    leg: (i, hip, knee, ankle, toe, paint, shoe = 'dark') => { const heel = [ankle[0] - 0.12 * (toe[0] - ankle[0]), ankle[1] - 0.12 * (toe[1] - ankle[1]), toe[2]]; const way = [toe[0] - heel[0], toe[1] - heel[1]]; const back = [heel[0] - 0.12 * way[0], heel[1] - 0.12 * way[1], heel[2]];
      return [limb(`bovenbeen-${i}`, hip, knee, [[0, 0.108, 0.098], [0.35, 0.098, 0.092], [1, 0.07, 0.068]], paint), limb(`onderbeen-${i}`, knee, ankle, [[0, 0.07, 0.068], [0.28, 0.074, 0.068], [0.92, 0.056, 0.056]], paint), limb(`schoen-${i}`, back, toe, [[0.04, 0.05, 0.04], [0.3, 0.05, 0.044], [0.7, 0.042, 0.054], [0.96, 0.03, 0.044]], shoe)]; },
    arm: (i, shoulder, elbow, wrist, hand, paint, into = place) => [limb(`bovenarm-${i}`, shoulder, elbow, [[0.02, 0.054, 0.052], [0.14, 0.06, 0.056], [0.4, 0.054, 0.052], [1, 0.045, 0.045]], paint, into), limb(`onderarm-${i}`, elbow, wrist, [[0, 0.046, 0.046], [0.3, 0.046, 0.044], [1, 0.036, 0.036]], paint, into), limb(`hand-${i}`, wrist, hand, [[-0.1, 0.028, 0.032], [0.35, 0.026, 0.045], [0.85, 0.02, 0.036]], 'skin', into)] };
}
/** A head on its neck; `unit` is the height of the body that this head would fit. */
const headOf = (name, unit, place, m = of(unit)) => on(place, loft(`${name}nek`, [[-0.05, 0.062, 0.066], [0.02, 0.056, 0.06], [0.05, 0.055, 0.058]].map(([z, w, y]) => ring(m(z), m(y / 2), m(-y / 2), m(w), 2, 2, 0)), 'skin'), loft(`${name}hoofd`, [[0, 0.045, 0.035, 0.022], [0.018, 0.082, 0.062, 0.014], [0.05, 0.1, 0.078, 0.01], [0.075, 0.112, 0.085, 0.006], [0.1, 0.11, 0.083, 0.003], [0.122, 0.082, 0.063, 0], [0.133, 0.045, 0.035, 0], [0.138, 0.014, 0.012, 0]].map(([z, w, y, x]) => ring(m(z), m(y / 2), m(-y / 2), m(w), 2, 2, m(x))), 'skin'));
const HAIR = [[0.045, 0.07, 0.088, -0.026], [0.075, 0.107, 0.096, -0.012], [0.1, 0.117, 0.094, -0.002], [0.122, 0.096, 0.077, 0], [0.134, 0.068, 0.055, 0], [0.142, 0.036, 0.03, 0], [0.145, 0.01, 0.01, 0]];
const along = ([f, s, z]) => [f, s, z];        // looks along +x
const toFront = ([f, s, z]) => [s, -f, z];     // looks to -y, as the other figures do
/** The legs and the free arm of somebody who takes a step. */
const STEP = { ankles: [[0.13, 0.052, 0.045], [-0.15, -0.052, 0.075]], toes: [[0.24, 0.056, 0.024], [-0.045, -0.055, 0.026]] };
const HELMET = (name, unit, place, paint) => { const m = of(unit); const shell = (rings) => rings.map(([z, w, y, x = 0.004]) => ring(m(z), m(y / 2), m(-y / 2), m(w), 2, 2, m(x)));
  return on(place, loft(`${name}helm`, shell([[0.086, 0.137, 0.108], [0.092, 0.14, 0.11], [0.12, 0.128, 0.1], [0.142, 0.092, 0.072], [0.152, 0.045, 0.035], [0.154, 0.012, 0.01]]), paint), loft(`${name}helmrand`, shell([[0.083, 0.152, 0.118, 0.01], [0.087, 0.17, 0.122, 0.02], [0.091, 0.15, 0.114, 0.01]]), paint), loft(`${name}helmkam`, shell([[0.13, 0.11, 0.016], [0.15, 0.09, 0.016], [0.158, 0.05, 0.012]]), paint)); };

const CHILD = (() => {
  const u = '(h - hk) * 1000 / 862'; const f = figure('', `(${u})`, toFront); const [hip, knee] = [0.5, 0.27];
  const hips = [[0, 0.047, hip], [0, -0.047, hip]]; const neck = [0.012, 0, 0.835];
  const ankles = STEP.ankles; const shoulders = [[0.006, 0.103, 0.79], [0.006, -0.103, 0.79]];
  const wrists = [[-0.12, 0.15, 0.53], [0.15, -0.14, 0.545]];
  return make({
    ...PEOPLE, id: 'persoon-kind', name: ['Kind', 'Child'], text: ['Eenvoudige lopende figuur van een kind zonder gezicht, met het grotere hoofd en de kortere benen van een kind; met of zonder rugtas.', 'Plain walking figure of a child without a face, with the larger head and shorter legs of a child; with or without a backpack.'], lod: 300, preview: '8-jaar',
    parts: [
      f.trunk([0, 0, hip - 0.02], neck, 'yellow', 'navy'),
      hips.map((p, i) => f.leg(i + 1, p, f.bent(p, ankles[i], 0.232, 0.228, [1, 0, 0]), ankles[i], STEP.toes[i], 'navy', 'white')),
      shoulders.map((p, i) => { const elbow = f.bent(p, wrists[i], 0.145, 0.13, [-1, i ? -0.3 : 0.3, 0]); return f.arm(i + 1, p, elbow, wrists[i], [wrists[i][0] + (i ? 0.05 : -0.01), wrists[i][1], wrists[i][2] - (i ? 0.045 : 0.07)], 'yellow'); }),
      pose('kop', { dy: f.m(-0.018), dz: 'h - hk', swing: 270 }), headOf('', '(hk * 1000 / 138)', 'kop'), on('kop', loft('haar', HAIR.map(([z, w, y, x]) => { const q = of('(hk * 1000 / 138)'); return ring(q(z), q(y / 2), q(-y / 2), q(w), 2, 2, q(x)); }), 'sand')),
      shown('rugtas-om', 'rt', undefined, loft('rugtas', [[0.545, 0.17, 0.075], [0.565, 0.195, 0.115], [0.7, 0.19, 0.115], [0.775, 0.16, 0.085], [0.795, 0.11, 0.05]].map(([z, w, y]) => ring(f.m(z), f.m(0.058 + y), f.m(0.05), f.m(w), 4, 5)), 'red'), loft('rugtasvak', [[0.575, 0.13, 0.03], [0.59, 0.145, 0.042], [0.665, 0.14, 0.036], [0.675, 0.12, 0.024]].map(([z, w, y]) => ring(f.m(z), f.m(0.158 + y), f.m(0.15), f.m(w), 4, 5)), 'red'), rods('schouderband', both((s) => line([0.062, 0.062, 0.775], [0.06, 0.015, 0.818], [0.06, -0.05, 0.795], [0.064, -0.074, 0.72], [0.075, -0.05, 0.63], [0.088, 0.055, 0.585]).map((l) => l.map(([x, y, z]) => [f.m(s * x), f.m(y), f.m(z)]))).flat(), f.m(0.017), 'dark', 8)),
    ],
    parameters: [size('h', 'h', 'Lichaamslengte', 'Body height'), size('hk', 'h_k', 'Hoogte van het hoofd', 'Height of the head'), yes('rt', 'rt', 'Rugtas', 'Backpack')],
    types: [[4, 1050, 190], [6, 1180, 196], [8, 1300, 200], [12, 1550, 212]].map(([age, h, hk]) => type(`Kind, ongeveer ${age} jaar, ${h}`, `Child, about ${age} years, ${h}`, { h, hk }, ['jongen', 'meisje', 'poppetje', 'schaalfiguur', 'entourage', 'school', `${age} jaar`], `${age}-jaar`)),
    sources: [OWN], note: `${BODY_NOTE} De lengte bij een leeftijd is een gangbare maat.`,
  });
})();

const BUILDER = (() => {
  const f = figure('', 'h', toFront); const hip = 0.52;
  const hips = [[0, 0.05, hip], [0, -0.05, hip]]; const ankles = [[0.02, 0.075, 0.05], [-0.01, -0.075, 0.05]]; const toes = [[0.145, 0.095, 0.026], [0.115, -0.095, 0.026]];
  const [left, right] = [[0.004, 0.108, 0.795], [0.004, -0.108, 0.795]];
  // Rings a little outside the trunk: a vest that is open at the arms, with bands of tape.
  const vest = (id, rows, paint) => loft(id, rows.map(([z, w, y]) => ring(f.m(z), f.m(y / 2), f.m(-y / 2), f.m(w), 2, 2)), paint);
  const V = [[0.475, 0.2, 0.146], [0.5, 0.206, 0.15], [0.56, 0.202, 0.142], [0.615, 0.192, 0.13], [0.7, 0.214, 0.148], [0.76, 0.224, 0.138], [0.791, 0.228, 0.12], [0.818, 0.168, 0.096], [0.834, 0.1, 0.076]];
  const V2 = (z) => { const i = V.findIndex(([q]) => q > z) - 1; const [a, b] = [V[i], V[i + 1]]; const t = (z - a[0]) / (b[0] - a[0]); return [a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]; };
  const band = (id, z, more = 0.004) => vest(id, [z - 0.013, z + 0.013].map((q) => { const [w, y] = V2(q); return [q, w + more, y + more]; }), 'plate');
  return make({
    ...PEOPLE, id: 'persoon-bouwvakker', name: ['Bouwvakker', 'Construction worker'], text: ['Eenvoudige staande figuur zonder gezicht met helm, veiligheidsvest, werkbroek en werkschoenen; de rechterarm gaat omhoog om een teken te geven.', 'Plain standing figure without a face with a helmet, a safety vest, work trousers and boots; the right arm goes up to give a signal.'], lod: 300, preview: '1800',
    parts: [
      f.trunk([0, 0, hip - 0.02], [0.004, 0, 0.838], 'navy', 'navy'), hips.map((p, i) => f.leg(i + 1, p, f.bent(p, ankles[i], 0.236, 0.236, [1, i ? -0.2 : 0.2, 0]), ankles[i], toes[i], 'navy', 'dark')),
      both((s, i) => loft(`schacht-${i + 1}`, [[0.03, 0.075, 0.07], [0.09, 0.07, 0.07], [0.1, 0.066, 0.066]].map(([z, w, y]) => ring(f.m(z), f.m(-ankles[i][0] + y / 2), f.m(-ankles[i][0] - y / 2), f.m(w), 2, 2, f.m(ankles[i][1]))), 'dark')),
      f.arm(1, left, [0.0, 0.15, 0.635], [0.075, 0.145, 0.5], [0.105, 0.143, 0.43], 'navy'),
      // The right arm turns at the shoulder, sideways and up.
      pose('arm', { dx: f.m(-0.108), dz: f.m(0.795), lean: '-ra' }), f.arm(2, [0.004, 0, 0], [0.0, -0.035, -0.16], [0.03, -0.045, -0.305], [0.04, -0.047, -0.38], 'navy', 'arm'),
      shown('vest-aan', 've', undefined, vest('vest', V, 'orange'), band('vestband-1', 0.535), band('vestband-2', 0.6), rods('vestband-schouder', both((s) => { const face = (z) => { const [w, y] = V2(z); return (y / 2) * Math.sqrt(1 - (0.114 / w) ** 2); }; const up = [0.61, 0.66, 0.7, 0.76, 0.79, 0.815]; return line(...up.map((z) => [0.057, -face(z), z]), [0.055, 0, 0.833], ...[...up].reverse().map((z) => [0.057, face(z), z])).map((l) => l.map(([x, y, z]) => [f.m(s * x), f.m(y), f.m(z)])); }).flat(), f.m(0.015), 'plate', 6), rods('vestsluiting', [[[0, f.m(-0.074), f.m(0.485)], [0, f.m(-0.068), f.m(0.79)]]], f.m(0.006), 'dark', 6)),
      pose('kop', { dy: f.m(-0.01), dz: f.m(0.862), swing: 270 }), headOf('', 'h', 'kop'), pose('helmplaats', { countX: 'if(he, 1, 0)' }, 'kop'), HELMET('', 'h', 'helmplaats', 'yellow'),
    ],
    parameters: [size('h', 'h', 'Lichaamslengte', 'Body height'), yes('he', 'he', 'Helm', 'Helmet'), yes('ve', 've', 'Veiligheidsvest', 'Safety vest'), turned('ra', 'ra', 'Rechterarm omhoog', 'Right arm up', 0, 0, 165)],
    motion: { joints: [{ id: 'arm', kind: 'rotate', parameter: 'ra', pose: 'arm', axis: 'Y' }] },
    types: [1650, 1750, 1800, 1900].map((h) => type(`Bouwvakker ${h}`, `Construction worker ${h}`, { h }, ['werkman', 'monteur', 'uitvoerder', 'seingever', 'rigger', 'poppetje', 'schaalfiguur', 'entourage', 'pbm'], String(h))),
    sources: [OWN], note: BODY_NOTE,
  });
})();

/** A spoked wheel round y (or round x) at the middle of its pose. */
const spoked = (id, d, w, axis, paint, { n = 28, hub = 34, hubWidth = 70 } = {}) => {
  const r = d / 2; const at = (a, y, q) => (axis === 'y' ? [R(10 * q * Math.cos(a)) / 10, y, R(10 * q * Math.sin(a)) / 10] : [y, R(10 * q * Math.cos(a)) / 10, R(10 * q * Math.sin(a)) / 10]);
  const arc = range(9).map((i) => (-40 + i * 32.5) * deg); const c = r - w / 2;
  const more = (part) => ({ ...part, inputs: [...part.inputs, { name: 'sides', expression: '48' }] });
  return [more(round(`${id}-band`, axis, arc.map((t) => [R(-10 * (w / 2) * Math.cos(t)) / 10, R(10 * (c + (w / 2) * Math.sin(t))) / 10]), 'rubber')), more(round(`${id}-velg`, axis, [[-0.36 * w, c - 0.42 * w], [-0.36 * w, c + 0.1 * w], [0.36 * w, c + 0.1 * w], [0.36 * w, c - 0.42 * w], [0.2 * w, c - 0.72 * w], [-0.2 * w, c - 0.72 * w]].map((p) => p.map((v) => R(10 * v) / 10)), paint)),
    rods(`${id}-spaak`, range(n).map((i) => { const t = (2 * Math.PI * i) / n; const s = i % 2 ? 1 : -1; return [at(t + (i % 4 < 2 ? 0.9 : -0.9), s * 0.4 * hubWidth, 0.6 * hub), at(t, 0, c - 0.66 * w)]; }), 2.6, 'chrome', 4), round(`${id}-naaf`, axis, [[-hubWidth / 2, 0], [-hubWidth / 2, hub / 2], [-hubWidth / 2 + 5, hub / 2], [-hubWidth / 2 + 7, hub / 2 - 8], [hubWidth / 2 - 7, hub / 2 - 8], [hubWidth / 2 - 5, hub / 2], [hubWidth / 2, hub / 2], [hubWidth / 2, 0]], 'light')];
};
const CYCLIST = (() => {
  const H = 1750; const f = figure('', H, along); const s = (v) => v.map((x) => x / H);
  const [rear, front, wz, bb] = [[-560, 0], [560, 0], 350, [-95, 292]];
  const crank = [30, -166]; // the lower pedal seen from the bottom bracket
  const foot = [1, -1].map((q) => [bb[0] + q * crank[0], bb[1] + q * crank[1]]);
  const hips = [1, -1].map((q) => s([-290, q * 82, 1062])); const neck = s([-120, 0, 1585]);
  const ankles = foot.map(([x, z], i) => s([x - 62, (i ? -1 : 1) * 118, z + 108])); const toes = foot.map(([x, z], i) => s([x + 105, (i ? -1 : 1) * 126, z + 38]));
  const shoulders = [1, -1].map((q) => s([-140, q * 183, 1530])); const wrists = [1, -1].map((q) => s([92, q * 278, 1118])); const hands = [1, -1].map((q) => s([190, q * 270, 1100]));
  const arc = (x, z, r, from, to, n = 12) => range(n + 1).map((i) => (from + ((to - from) * i) / n) * deg).map((t) => [R(x + r * Math.cos(t)), R(z + r * Math.sin(t))]);
  const guard = (id, x, from, to) => side(id, [...arc(x, wz, 372, from, to), ...arc(x, wz, 368, to, from)], -28, 28, 'dark');
  return make({
    ...PEOPLE, folder: 'terrein', id: 'fietser', name: ['Fietser', 'Cyclist'], text: ['Persoon op een stadsfiets, een eenvoudige figuur zonder gezicht; met of zonder helm en fietstassen.', 'Person on a city bicycle, a plain figure without a face; with or without a helmet and bicycle bags.'], lod: 350, preview: 'stadsfiets',
    parts: [
      pose('achterwiel', { dx: rear[0], dz: wz }), on('achterwiel', spoked('achterwiel', 700, 40, 'y', 'chrome')), pose('voorwiel', { dx: front[0], dz: wz }), on('voorwiel', spoked('voorwiel', 700, 40, 'y', 'chrome')),
      // The frame, the fork, the bars and the saddle.
      rods('frame', [[[bb[0], 0, bb[1]], [-242, 0, 830]], [[bb[0], 0, bb[1]], [352, 0, 748]], [[-205, 0, 700], [335, 0, 806]]], 34, 'teal', 14), rods('achtervork', both((q) => [[[rear[0], q * 58, wz], [bb[0] - 20, q * 30, bb[1]]], [[rear[0], q * 58, wz], [-232, q * 16, 792]]]).flat(), 17, 'teal', 10), rods('balhoofd', [[[365, 0, 700], [322, 0, 850]]], 44, 'teal', 16),
      rods('voorvork', both((q) => line([366, q * 20, 696], [388, q * 48, 640], [470, q * 52, 430], [560, q * 52, wz])).flat(), 24, 'dark', 10), rods('stuurpen', line([322, 0, 850], [288, 0, 975], [330, 0, 1010]), 24, 'chrome', 12), rods('stuur', line([190, -285, 1078], [262, -272, 1080], [328, -150, 1040], [332, 0, 1012], [328, 150, 1040], [262, 272, 1080], [190, 285, 1078]), 23, 'chrome', 12), rods('handvat', both((q) => [[132, q * 292, 1074], [250, q * 274, 1080]]), 34, 'dark', 12), rods('remhendel', both((q) => [[272, q * 268, 1062], [178, q * 292, 1048]]), 10, 'chrome', 8),
      rods('zadelpen', [[[-242, 0, 830], [-285, 0, 965]]], 27, 'chrome', 12), pose('zadelplek', { dx: -290, dz: 955, swing: 90 }), on('zadelplek', body('zadel', [[0, -90, 40, 110, 3, 2], [14, -120, 130, 190, 3, 2], [38, -128, 140, 205, 3, 1.7], [52, -118, 120, 170, 3, 1.7]], 'dark')),
      // Pedals, chain case, mudguards, carrier, lamps and a stand.
      rods('trapas', [[[bb[0], -72, bb[1]], [bb[0], 72, bb[1]]]], 38, 'dark', 14), rods('crank', foot.map(([x, z], i) => [[bb[0], (i ? -1 : 1) * 74, bb[1]], [x, (i ? -1 : 1) * 78, z]]), 20, 'chrome', 10), foot.map(([x, z], i) => block(`pedaal-${i + 1}`, [x - 45, x + 45], i ? [-172, -82] : [82, 172], [z - 13, z + 13], 'dark')),
      side('kettingkast', [...arc(bb[0], bb[1], 105, 80, -82, 10), ...arc(rear[0], wz, 56, 272, 98, 8)], -58, -40, 'dark'), guard('spatbord-achter', rear[0], 8, 172), guard('spatbord-voor', front[0], 28, 172), rods('spatbordstang', both((q) => [[[rear[0], q * 60, wz], [-918, q * 26, 460]], [[front[0], q * 56, wz], [208, q * 26, 460]]]).flat(), 5, 'chrome', 6),
      rods('bagagedrager', [...both((q) => line([-262, q * 40, 742], [-420, q * 62, 742], [-820, q * 62, 742])).flat(), [[-820, -62, 742], [-820, 62, 742]], [[-620, -62, 742], [-620, 62, 742]], [[-430, -62, 742], [-430, 62, 742]], ...both((q) => [[rear[0], q * 62, wz], [-680, q * 62, 742]])], 11, 'dark', 8), lamp('koplamp', [470, 0, 850], 70, 1), rods('koplampsteun', [[[340, 0, 790], [420, 0, 845]]], 16, 'dark', 8), rods('achterlicht', [[[-838, 0, 720], [-822, 0, 720]]], 60, 'signal', 12), rods('standaard', [[[-150, 48, 285], [-300, 78, 262]]], 16, 'dark', 8), rods('bel', [[[236, 238, 1094], [236, 238, 1116]]], 44, 'chrome', 14),
      shown('tassen', 'ft', undefined, both((q, i) => plan(`fietstas-${i + 1}`, [[-830, q * 66, 0], [-480, q * 66, 0], [-480, q * 190, 45], [-830, q * 190, 45]], 410, 735, 'cloth')), both((q, i) => plan(`fietstasklep-${i + 1}`, [[-836, q * 64, 0], [-474, q * 64, 0], [-474, q * 197, 45], [-836, q * 197, 45]], 650, 748, 'dark'))),
      // The rider.
      f.trunk(s([-292, 0, 1050]), neck, 'cloth', 'navy'), hips.map((p, i) => f.leg(i + 1, p, f.bent(p, ankles[i], 0.247, 0.243, [1, i ? -0.1 : 0.1, 0.1]), ankles[i], toes[i], 'navy', 'dark')),
      shoulders.map((p, i) => f.arm(i + 1, p, f.bent(p, wrists[i], 0.168, 0.148, [-0.5, i ? -1 : 1, -0.6]), wrists[i], hands[i], 'cloth')),
      pose('kop', { dx: -88, dz: 1630 }), headOf('', H, 'kop'), pose('helmplaats', { countX: 'if(he, 1, 0)' }, 'kop'), on('helmplaats', loft('fietshelm', [[0.08, 0.125, 0.098], [0.1, 0.142, 0.112], [0.125, 0.128, 0.1], [0.145, 0.088, 0.07], [0.154, 0.03, 0.026]].map(([z, w, y]) => ring(R(z * H), R((y / 2) * H), R((-y / 2) * H), R(w * H), 2, 2, 4)), 'white'), rods('fietshelm-gleuf', [-26, 0, 26].flatMap((y) => line([-112, y, 214], [-70, y, 250], [0, y * 0.9, 266], [70, y, 250], [112, y, 214])), 11, 'dark', 6), rods('helmband', both((q) => [[0, q * 78, 150], [22, q * 40, 12]]), 9, 'dark', 6)),
      pose('haarplek', { countX: 'if(he, 0, 1)' }, 'kop'), on('haarplek', loft('haar', HAIR.map(([z, w, y, x]) => ring(R(z * H), R((y / 2) * H), R((-y / 2) * H), R(w * H), 2, 2, R(x * H))), 'dark')),
    ],
    parameters: [size('l', 'l', 'Lengte', 'Length'), size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), yes('he', 'he', 'Helm', 'Helmet', false), yes('ft', 'ft', 'Fietstassen', 'Bicycle bags', false)],
    types: [type('Fietser op een stadsfiets', 'Cyclist on a city bicycle', { l: 1860, b: 620, h: 1870 }, ['fiets', 'persoon op fiets', 'verkeer', 'fietspad', 'schaalfiguur', 'entourage'], 'stadsfiets')],
    sources: [OWN], note: BODY_NOTE,
  });
})();

const WHEELCHAIR = (() => {
  const H = 1750; const f = figure('', H, toFront); const s = (v) => v.map((x) => x / H);
  // Forward is -y: `p(forward, left, up)`; `e` is half the seat, a formula.
  const e = '(bz / 2)'; const p = (fw, q, more, z) => [`${q} * (${e} + ${more})`, -fw, z];
  const sides = (lines) => both((q) => lines.map((l) => l.map(([fw, more, z]) => p(fw, q, more, z)))).flat();
  const hips = [1, -1].map((q) => s([-110, q * 80, 590])); const knees = [1, -1].map((q) => s([318, q * 92, 612])); const ankles = [1, -1].map((q) => s([375, q * 90, 215])); const toes = [1, -1].map((q) => s([560, q * 100, 172]));
  const shoulders = [1, -1].map((q) => s([-145, q * 186, 1055])); const wrists = [1, -1].map((q) => s([95, q * 262, 742])); const hands = [1, -1].map((q) => s([200, q * 255, 722]));
  return make({
    ...PEOPLE, id: 'persoon-rolstoel', name: ['Rolstoelgebruiker', 'Wheelchair user'], text: ['Persoon in een rolstoel, een eenvoudige figuur zonder gezicht, om draaicirkels, doorgangen en hoogten te beoordelen.', 'Person in a wheelchair, a plain figure without a face, to judge turning circles, passages and heights.'], lod: 350, preview: 'zitting-450',
    parts: [
      both((q, i) => [pose(`achterwiel-${i + 1}`, { dx: `${q} * (${e} + 60)`, dy: 130, dz: 305 }), on(`achterwiel-${i + 1}`, spoked(`achterwiel-${i + 1}`, 610, 32, 'x', 'light', { n: 24, hub: 48, hubWidth: 50 })), pose(`hoepel-${i + 1}`, { dx: `${q} * (${e} + 92)`, dy: 130, dz: 305 }), on(`hoepel-${i + 1}`, rods(`hoepel-buis-${i + 1}`, range(32).map((k) => [k, k + 1].map((v) => (v * Math.PI) / 16).map((t) => [0, R(262 * Math.cos(t)), R(262 * Math.sin(t))])), 19, 'chrome', 8), rods(`hoepel-steun-${i + 1}`, range(6).map((k) => (k * Math.PI) / 3).map((t) => [[0, R(262 * Math.cos(t)), R(262 * Math.sin(t))], [-q * 30, R(268 * Math.cos(t)), R(268 * Math.sin(t))]]), 9, 'chrome', 6)),
        pose(`zwenkwiel-${i + 1}`, { dx: `${q} * (${e} + 10)`, dy: -292, dz: 75 }), on(`zwenkwiel-${i + 1}`, round(`zwenkwiel-band-${i + 1}`, 'x', [[-14, 40], [-17, 60], [-14, 72], [-8, 75], [8, 75], [14, 72], [17, 60], [14, 40]], 'rubber'), round(`zwenkwiel-velg-${i + 1}`, 'x', [[-12, 0], [-12, 42], [12, 42], [12, 0]], 'light'), rods(`zwenkvork-${i + 1}`, both((r) => line([r * 24, 0, 0], [r * 24, -30, 85], [0, -36, 112])).flat(), 11, 'dark', 8), rods(`zwenkas-${i + 1}`, [[[-28, 0, 0], [28, 0, 0]], [[0, -36, 105], [0, -36, 190]]], 16, 'chrome', 8))]),
      rods('wielas', [[[`-${e} - 95`, 130, 305], [`${e} + 95`, 130, 305]]], 20, 'chrome', 10),
      // The frame: side tubes, the back with push handles, the front down to the foot plates, and the cross below.
      rods('frame', sides([...line([-235, 10, 900], [-215, 10, 480], [330, 10, 490], [400, 0, 460], [455, -30, 180]), ...line([-215, 10, 480], [-190, 10, 215], [310, 10, 250], [345, 10, 480]), ...line([-245, 10, 900], [-262, 10, 925], [-300, 10, 932])]), 25, 'dark', 12), rods('duwhandvat', sides([[[-290, 10, 931], [-405, 10, 938]]]), 34, 'dark', 12), rods('kruis', both((q) => [[p(20, q, -10, 250), p(20, -q, -10, 470)], [p(-60, q, -10, 250), p(-60, -q, -10, 470)]]).flat(), 22, 'dark', 10), rods('voorste-as', [[p(-215, 1, 10, 480), p(-215, -1, 10, 480)]], 22, 'dark', 10),
      block('zitting', [`-${e}`, e], [-355, 210], [478, 492], 'dark'), block('zitkussen', [`15 - ${e}`, `${e} - 15`], [-340, 195], [492, 540], 'seat'), pose('rugplek', { swing: 90 }), on('rugplek', side('rugleuning', [[196, 545], [214, 545], [240, 890], [222, 890]], `-${e} - 6`, `${e} + 6`, 'seat')),
      rods('armsteun', sides([...line([-222, 12, 690], [90, 12, 700], [135, 12, 660], [135, 12, 490])]), 22, 'dark', 10), both((q, i) => block(`armkussen-${i + 1}`, [`${q} * (${e} + 12) - 26`, `${q} * (${e} + 12) + 26`], [-90, 185], [706, 730], 'dark')), both((q, i) => pose(`spatplek-${i + 1}`, { swing: 90, dx: `${q} * (${e} + 12)` })), both((q, i) => on(`spatplek-${i + 1}`, side(`zijschot-${i + 1}`, [[-120, 505], [205, 505], [212, 675], [-85, 675]], -3, 3, 'light'))),
      both((q, i) => plan(`voetplaat-${i + 1}`, [[`${q} * 12`, -600], [`${q} * (${e} - 25)`, -600], [`${q} * (${e} - 25)`, -430], [`${q} * 12`, -430]], 148, 160, 'dark')), rods('voetsteun', sides([[[455, -30, 180], [500, -35, 156]]]), 22, 'dark', 10), rods('kuitband', [[p(395, 1, -5, 330), p(395, -1, -5, 330)]], 30, 'seat', 6), rods('remhendel', sides([[[170, 34, 520], [215, 34, 610]], [[170, 34, 520], [150, 40, 500]], [[170, 10, 490], [170, 40, 520]]]), 13, 'light', 8), rods('remknop', sides([[[213, 34, 606], [226, 34, 632]]]), 24, 'signal', 10),
      // Whoever sits in it.
      f.trunk(s([-122, 0, 585]), s([-135, 0, 1125]), 'teal', 'navy'), hips.map((q, i) => f.leg(i + 1, q, knees[i], ankles[i], toes[i], 'navy', 'dark')), shoulders.map((q, i) => f.arm(i + 1, q, f.bent(q, wrists[i], 0.168, 0.148, [-1, i ? -0.5 : 0.5, -0.4]), wrists[i], hands[i], 'teal')),
      pose('kop', { dy: 122, dz: 1172, swing: 270 }), headOf('', H, 'kop'), on('kop', loft('haar', HAIR.map(([z, w, y, x]) => ring(R(z * H), R((y / 2) * H), R((-y / 2) * H), R(w * H), 2, 2, R(x * H))), 'dark')),
      shown('cirkel', 'dc', undefined, round('draaicirkel', 'z', [[0, 'dd / 2 - 20'], [0, 'dd / 2'], [3, 'dd / 2'], [3, 'dd / 2 - 20']], 'signal')),
    ],
    parameters: [size('bz', 'b_z', 'Breedte van de zitting', 'Seat width'), worked('b', 'b', 'Totale breedte', 'Overall width'), yes('dc', 'dc', 'Draaicirkel op de vloer', 'Turning circle on the floor', false), wide('dd', 'd_d', 'Diameter van de draaicirkel', 'Diameter of the turning circle', 1500, 1200, 2500)],
    formulas: [{ parameter: 'b', expression: 'bz + 203' }],
    types: [400, 450, 500].map((bz) => type(`Rolstoelgebruiker, zitting ${bz}`, `Wheelchair user, seat ${bz}`, { bz }, ['rolstoel', 'mindervalide', 'toegankelijkheid', 'persoon in rolstoel', 'draaicirkel', 'poppetje', 'schaalfiguur', 'entourage'], `zitting-${bz}`)),
    sources: [OWN], note: `${BODY_NOTE} De maten van de rolstoel zijn gangbare maten.`,
  });
})();

const PICKUP = (() => {
  const [L, W, H, D, w] = [5340, 1860, 1820, 770, 265]; const hw = W / 2; const [fx, rx, zw] = [1680, -1410, D / 2]; const [nose, tail] = [2640, -2600];
  const XC = '(2640 - lc)'; const Ra = 445; const start = Math.asin((455 - zw) / Ra) / deg;
  // From left to right over a wheel, seen from the side.
  const arch = (x, r = Ra, z0 = start) => range(13).map((i) => (180 - z0 - (i * (180 - 2 * z0)) / 12) * deg).map((t) => [R(x + r * Math.cos(t)), R(zw + r * Math.sin(t))]);
  const flank = (id, corners, inner) => [both((s, i) => side(`${id}-${i + 1}`, corners, s > 0 ? hw - 75 : 18 - hw, s > 0 ? hw - 18 : 75 - hw, 'white')), both((s, i) => side(`${id}-huid-${i + 1}`, inner, s > 0 ? hw - 19 : -hw, s > 0 ? hw : 19 - hw, 'white'))];
  const cabin = (more) => [[XC, 455 + more], [fx - 480, 455 + more], ...arch(fx, Ra + more), [2470, 470 + more], [2560 - more, 640], [2570 - more, 940], [2440 - more, 1075 - more], [1160, 1130 - more], [XC, 1130 - more]];
  const bed = (more) => [[tail + more, 640], [rx - 560, 520 + more], ...arch(rx, Ra + more), [`${XC} - 22`, 455 + more], [`${XC} - 22`, 1175 - more], [tail + more, 1175 - more]];
  const smoothBody = (id, rings, paint) => on('langs', loft(id, rings.map(([z, x0, x1, wide_, n = 9, nf = n]) => ring(z, `-(${x0})`, `-(${x1})`, wide_, n, nf)), paint));
  const seam = hw + 0.5;
  const skin = (id, lines, d = 6, paint = 'dark') => rods(id, both((s) => lines.map((l) => l.map(([x, z]) => [x, s * seam, z]))).flat(), d, paint, 6);
  return make({
    id: 'pick-up', name: ['Pick-up', 'Pick-up truck'], text: ['Pick-up met een open laadbak, met enkele of dubbele cabine; de achterklep gaat open, met of zonder rolbeugel, afdekking en zwaailamp.', 'Pick-up truck with an open load bed, with a single or a double cab; the tailgate opens, with or without a roll bar, a cover and a flashing light.'], lod: 350, preview: 'dubbele-cabine', classification: [IFC('IfcBuildingElementProxy'), { system: 'NL-SfB 2005', reason: YARD }],
    parts: [
      axles('wiel', [fx, rx], W - w - 20, D, w, { rim: 0.6, nuts: 6, tread: 44 }), pose('langs', { swing: 90 }),
      flank('zijpaneel', cabin(0), cabin(26)), flank('bakzijde', bed(0), bed(26)),
      both((s, k) => [fx, rx].map((x, i) => side(`wielkastrand-${2 * k + i + 1}`, [...arch(x, Ra + 34), ...arch(x, Ra - 12).reverse()], s > 0 ? hw - 30 : -hw - 16, s > 0 ? hw + 16 : 30 - hw, 'dark'))), both((s, k) => [fx, rx].map((x, i) => side(`wielkast-${2 * k + i + 1}`, [...arch(x, Ra - 4), ...arch(x, Ra - 16).reverse()], s > 0 ? 520 : 40 - hw, s > 0 ? hw - 40 : -520, 'dark'))),
      // The middle of the cab, the bonnet, the bumpers and the front.
      block('cabinebodem', [XC, 1190], [80 - hw, hw - 80], [420, 1118], 'white'), block('motorruimte', [1190, 2420], [-500, 500], [430, 1000], 'dark'), smoothBody('motorkap', [[880, 1130, 2600, 1760, 12, 7], [1040, 1130, 2560, 1740, 12, 7], [1110, 1130, 2470, 1650, 12, 6], [1150, 1120, 2330, 1420, 10, 5], [1160, 1120, 2230, 1240, 10, 5]], 'white'),
      rods('motorkapnaad', both((s) => line([1150, s * 700, 1153], [2200, s * 640, 1150], [2470, s * 600, 1108])).flat(), 7, 'dark', 6), smoothBody('voorbumper', [[430, 2250, 2600, 1700, 9, 5], [470, 2200, 2630, 1800, 9, 5], [690, 2200, nose, 1850, 9, 6], [760, 2200, 2615, 1840, 9, 6]], 'white'), smoothBody('grille', [[755, 2300, 2618, 1180, 14, 12], [1010, 2300, 2592, 1160, 14, 12]], 'dark'), rods('grille-lamel', [800, 850, 900, 950].map((z) => [[2612 - 0.08 * (z - 780), -540, z], [2612 - 0.08 * (z - 780), 540, z]]), 20, 'chrome', 8), smoothBody('luchtinlaat', [[500, 2300, 2642, 900, 14, 14], [640, 2300, 2648, 940, 14, 14]], 'dark'),
      both((s, i) => [plan(`koplamp-${i + 1}`, [[2330, s * 905], [2470, s * 860], [2606, s * 620], [2560, s * 600], [2330, s * 700]], 850, 1000, 'lamp'), plan(`koplamprand-${i + 1}`, [[2320, s * 912], [2475, s * 868], [2612, s * 622], [2560, s * 594], [2320, s * 690]], 838, 850, 'dark'), rods(`knipperlicht-${i + 1}`, [[[2400, s * 886, 872], [2560, s * 710, 872]]], 26, 'amber', 6), disc(`mistlamp-${i + 1}`, 'x', 110, 2560, 2632, 'lamp', [0, s * 640, 570], 6)]), block('kenteken-voor', [2640, 2654], [-260, 260], [662, 742], 'plate'),
      // Glass all round, pillars, the roof and the doors.
      smoothBody('beglazing', [[1110, `${XC} + 6`, 1190, 1700, 14, 10], [1420, `${XC} + 40`, 880, 1610, 14, 10], [1748, `${XC} + 100`, 470, 1400, 14, 10]], 'pane'), smoothBody('dak', [[1738, `${XC} + 84`, 500, 1424, 12, 9], [1786, `${XC} + 100`, 450, 1370, 12, 8], [1812, `${XC} + 150`, 370, 1240, 10, 7], [H, `${XC} + 260`, 230, 1000, 9, 6]], 'white'),
      rods('voorstijl', both((s) => line([1170, s * 812, 1122], [872, s * 772, 1420], [478, s * 680, 1750])).flat(), 62, 'white', 10), rods('achterstijl', both((s) => line([`${XC} + 50`, s * 806, 1122], [`${XC} + 82`, s * 766, 1420], [`${XC} + 142`, s * 668, 1750])).flat(), 92, 'white', 10), pose('middenstijl-plek', { countX: `if(${XC} < -600, 1, 0)` }), on('middenstijl-plek', rods('middenstijl', both((s) => line([90, s * 834, 1122], [70, s * 792, 1420], [40, s * 690, 1750])).flat(), 66, 'dark', 10), skin('achterportier', [[[`${XC} + 90`, 1122], [`${XC} + 90`, 760]], [[`${XC} + 90`, 760], [`${XC} + 170`, 520]], [[`${XC} + 170`, 520], [80, 520]]]), skin('achterportier-greep', [[[`${XC} + 170`, 1020], [`${XC} + 330`, 1020]]], 26, 'chrome')), pose('portier-plek', {}), on('portier-plek', skin('portier', [[[90, 1122], [90, 520]], [[90, 520], [1040, 520]], [[1040, 520], [1130, 700]], [[1130, 700], [1130, 1122]]]), skin('portiergreep', [[[170, 1020], [330, 1020]]], 26, 'chrome')),
      rods('raamrubber', both((s) => [[[1150, s * 846, 1124], [`${XC} + 30`, s * 846, 1124]]]).flat(), 18, 'dark', 8), rods('ruitenwisser', [[[1140, 60, 1172], [1010, 640, 1300]], [[1140, -560, 1172], [1010, 40, 1300]], [[1180, 60, 1150], [1140, 60, 1172]], [[1180, -560, 1150], [1140, -560, 1172]]], 14, 'dark', 6), pose('spiegels', { swing: 90 }), both((s, i) => on('spiegels', loft(`spiegel-${i + 1}`, [[1130, 0.8], [1150, 1], [1280, 1], [1305, 0.8]].map(([z, k]) => ring(z, -R(1010 - 55 * k), -R(1010 + 55 * k), R(190 * k), 4, 3, s * (hw + 88))), 'dark'))), rods('spiegelarm', both((s) => [[1040, s * (hw - 40), 1125], [1015, s * (hw + 60), 1165]]), 44, 'dark', 8),
      // The load bed: its floor, linings, rail and tailgate.
      block('laadvloer', [tail + 30, `${XC} - 30`], [76 - hw, hw - 76], [660, 700], 'dark'), rods('laadvloer-ribbel', range(11).map((i) => [[tail + 60, -750 + i * 150, 701], [`${XC} - 90`, -750 + i * 150, 701]]), 16, 'dark', 4), block('laadbak-voorwand', [`${XC} - 72`, `${XC} - 24`], [76 - hw, hw - 76], [700, 1172], 'white'), both((s, i) => block(`wielkuip-${i + 1}`, [rx - 440, rx + 440], s > 0 ? [560, hw - 74] : [74 - hw, -560], [700, 870], 'dark')), both((s, i) => block(`bakrand-${i + 1}`, [tail + 6, `${XC} - 24`], s > 0 ? [hw - 84, hw - 6] : [6 - hw, 84 - hw], [1170, 1190], 'dark')), rods('sjoroog', both((s) => [-2300, -1300].map((x) => line([x - 40, s * (hw - 76), 1080], [x - 40, s * (hw - 110), 1060], [x + 40, s * (hw - 110), 1060], [x + 40, s * (hw - 76), 1080]))).flat(2), 12, 'chrome', 6),
      pose('klep', { dx: tail - 4, dz: 662, lean: 'kl' }), on('klep', block('achterklep', [-24, 26], [70 - hw, hw - 70], [4, 512], 'white'), block('achterklep-vlak', [-30, -23], [200 - hw, hw - 200], [70, 330], 'white'), block('achterklep-greep', [-34, -23], [-130, 130], [390, 450], 'dark'), rods('achterklep-scharnier', both((s) => [[0, s * (hw - 130), 0], [0, s * (hw - 230), 0]]), 30, 'dark', 8)),
      both((s, i) => [block(`achterlicht-${i + 1}`, [tail - 12, tail + 60], s > 0 ? [hw - 68, hw + 2] : [-hw - 2, 68 - hw], [790, 1130], 'signal'), block(`achteruitrijlicht-${i + 1}`, [tail - 14, tail + 61], s > 0 ? [hw - 69, hw + 3] : [-hw - 3, 69 - hw], [870, 930], 'lamp')]),
      smoothBody('achterbumper', [[470, tail - 70, tail + 90, 1560, 9, 9], [500, tail - 95, tail + 90, 1660, 6, 9], [610, tail - 100, tail + 90, 1680, 6, 9], [630, tail - 90, tail + 90, 1660, 6, 9]], 'dark'), block('kenteken-achter', [tail - 104, tail - 90], [-260, 260], [505, 590], 'plate'), rods('trekhaak', line([tail + 40, 0, 440], [tail - 150, 0, 440], [tail - 150, 0, 520]), 40, 'dark', 10), round('trekkogel', 'z', [[520, 0], [520, 16], [532, 25], [550, 25], [562, 14], [565, 0]], 'chrome', [tail - 150, 0, 0]),
      both((s, i) => block(`chassisbalk-${i + 1}`, [tail + 60, 2300], s > 0 ? [400, 480] : [-480, -400], [440, 580], 'dark')), rods('treeplank', both((s) => [[`${XC} + 60`, s * (hw - 30), 400], [1130, s * (hw - 30), 400]]), 90, 'dark', 4), rods('treeplank-steun', both((s) => [200, 1000].map((x) => [[x, s * 470, 480], [x, s * (hw - 60), 410]])).flat(), 40, 'dark', 6), rods('uitlaat', line([400, -300, 400], [-900, -300, 400], [-1900, -520, 420], [tail - 60, -560, 420]), 60, 'grey', 12),
      shown('rolbeugel-aan', 'rb', undefined, rods('rolbeugel', [...[`${XC} - 130`, `${XC} - 300`].flatMap((x) => line([x, -hw + 46, 1185], [x, -690, 1640], [x, -600, 1700], [x, 600, 1700], [x, 690, 1640], [x, hw - 46, 1185])), ...both((s) => [[`${XC} - 300`, s * 690, 1640], [`${XC} - 1050`, s * (hw - 46), 1200]])], 64, 'dark', 12)), shown('afdekking-aan', 'af', undefined, block('afdekking', [tail - 10, `${XC} - 26`], [40 - hw, hw - 40], [1186, 1212], 'dark'), rods('afdekking-naad', ['0.33', '0.67'].map((t) => [[`${tail} + ${t} * (${XC} - (${tail}))`, 60 - hw, 1212], [`${tail} + ${t} * (${XC} - (${tail}))`, hw - 60, 1212]]), 9, 'grey', 6)),
      shown('zwaailamp-aan', 'zl', undefined, block('zwaailamp-voet', [100, 220], [-620, 620], [1812, 1850], 'dark'), block('zwaailamp', [95, 225], [-600, 600], [1850, 1915], 'amber')),
    ],
    parameters: [size('l', 'l', 'Lengte', 'Length'), size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('lc', 'l_c', 'Voorkant tot achterkant van de cabine', 'Front to the rear of the cab'), worked('lb', 'l_b', 'Lengte van de laadbak', 'Length of the load bed'), turned('kl', 'kl', 'Achterklep open', 'Tailgate open', 0, 0, 90), yes('rb', 'rb', 'Rolbeugel', 'Roll bar', false), yes('af', 'af', 'Afdekking van de laadbak', 'Cover over the load bed', false), yes('zl', 'zl', 'Zwaailamp', 'Flashing light', false)],
    formulas: [{ parameter: 'lb', expression: `${XC} - 72 - (${tail + 22})` }],
    motion: { joints: [{ id: 'achterklep', kind: 'rotate', parameter: 'kl', pose: 'klep', axis: 'Y' }] },
    types: [['dubbele-cabine', 'dubbele cabine', 'double cab', 3540], ['enkele-cabine', 'enkele cabine', 'single cab', 2830]].map(([id, nl, en, lc]) => type(`Pick-up, ${nl}, ${L} x ${W}`, `Pick-up truck, ${en}, ${L} x ${W}`, { l: L, b: W, h: H, lc }, ['bestelauto', 'terreinwagen', 'werkauto', 'bedrijfsauto', 'laadbak', 'voertuig', '4x4'], id)),
    sources: [source('Dimensions.com, maten van een pick-up met dubbele cabine', 'https://www.dimensions.com/element/toyota-hilux-double-cab-an110-an120-an130', 'De lengte, de breedte, de hoogte en de wielbasis')], note: 'De hoofdmaten zijn van een gangbare pick-up; de vorm is algemeen en van geen merk. De breedte is zonder de spiegels.',
  });
})();

const SCREEN = (() => {
  const n = 'max(1, round(L / a))'; const s = `((L - 80) / ${n})`;
  const top = 'if(kn, 700, 0)';
  /** One storey of the screen: posts and panels of welded wire; along its own y, upwards along z. */
  const storey = (id, high, place) => {
    const [z0, z1] = [`${id === 'onder' ? 'if(dp, 1040, 90)' : 30}`, `(${high}) - 30`]; const nv = `max(1, round((${s} - 110) / 50))`; const nh = `max(1, round((${z1} - ${z0}) / 200))`;
    return [pose(`velden-${id}`, { countY: n, stepY: s }, place),
      on(`velden-${id}`, rods(`paneelrand-${id}`, ringed([0, 55, z0], [0, `${s} - 55`, z0], [0, `${s} - 55`, z1], [0, 55, z1]), 30, 'zinc', 4), rods(`paneelklem-${id}`, [0.12, 0.88].flatMap((t) => [['30', 62], [`${s} - 62`, `${s} - 30`]].map(([p, q]) => [[-22, p, `${z0} + ${t} * (${z1} - ${z0})`], [-22, q, `${z0} + ${t} * (${z1} - ${z0})`]])), 40, 'zinc', 4)),
      pose(`staand-${id}`, { countY: `${nv} - 1`, stepY: `(${s} - 110) / ${nv}`, dy: `55 + (${s} - 110) / ${nv}` }, `velden-${id}`), on(`staand-${id}`, rods(`draad-staand-${id}`, [[[0, 0, z0], [0, 0, z1]]], 6, 'zinc', 5)), pose(`liggend-${id}`, { countZ: `${nh} - 1`, stepZ: `(${z1} - ${z0}) / ${nh}`, dz: `${z0} + (${z1} - ${z0}) / ${nh}` }, `velden-${id}`), on(`liggend-${id}`, rods(`draad-liggend-${id}`, both((q) => [[q * 6, 55, 0], [q * 6, `${s} - 55`, 0]]), 8, 'zinc', 5)),
      pose(`stijlen-${id}`, { countY: `${n} + 1`, stepY: s }, place)];
  };
  return make({
    id: 'werpscherm-brug', name: ['Werpscherm op een brug', 'Anti-throw screen on a bridge'], text: ['Scherm van stalen stijlen en panelen van gelast gaas op de rand van een brug of viaduct, tegen het gooien van voorwerpen op de weg of het spoor; bovenaan recht of naar binnen geknikt.', 'Screen of steel posts and panels of welded mesh on the edge of a bridge or viaduct, against throwing objects onto the road or railway; its top straight or bent inwards.'],
    folder: 'kunstwerken', lod: 350, preview: '6000x2500', material: 'staal-thermisch-verzinkt', classification: [IFC('IfcRailing'), { ...SFB('34.12'), reason: 'NL-SfB is voor gebouwen gemaakt; dit is de code die het dichtst in de buurt komt.' }],
    // The screen runs along x; the deck of the bridge is at +y. Its parts are made along y and turned a quarter.
    parts: [
      pose('scherm', { swing: -90, dx: 40 }), storey('onder', `H - ${top}`, 'scherm'),
      on('stijlen-onder', side('stijl-flens-1', [[-50, 15], [-42, 15], [-42, `H - ${top}`], [-50, `H - ${top}`]], -30, 30, 'zinc'), side('stijl-flens-2', [[42, 15], [50, 15], [50, `H - ${top}`], [42, `H - ${top}`]], -30, 30, 'zinc'), side('stijl-lijf', [[-42, 15], [42, 15], [42, `H - ${top}`], [-42, `H - ${top}`]], -3, 3, 'zinc'), side('stijl-schot', [[-50, 15], [-105, 15], [-105, 30], [-50, 170]], -4, 4, 'zinc'), block('stijl-voetplaat', [-130, 130], [-90, 90], [0, 15], 'zinc'), block('stijl-ondersabeling', [-140, 140], [-100, 100], [-20, 0], 'ballast'), rods('stijl-anker', both((q) => both((r) => [[q * 95, r * 60, -120], [q * 95, r * 60, 48]])).flat(), 20, 'zinc', 10), rods('stijl-moer', both((q) => both((r) => [[q * 95, r * 60, 15], [q * 95, r * 60, 34]])).flat(), 32, 'zinc', 6)),
      pose('knikdeel', { dz: `H - ${top}`, lean: 'if(kn, ka, 0)', countZ: 'if(kn, 1, 0)' }, 'scherm'), storey('boven', 700, 'knikdeel'), on('stijlen-boven', block('stijltop-flens-1', [-50, -42], [-30, 30], [-20, 700], 'zinc'), block('stijltop-flens-2', [42, 50], [-30, 30], [-20, 700], 'zinc'), block('stijltop-lijf', [-42, 42], [-3, 3], [-20, 700], 'zinc')),
      // Closed plates below, a handrail on brackets, and the edge of the bridge.
      pose('dicht', { countY: `if(dp, ${n}, 0)`, stepY: s }, 'scherm'), on('dicht', block('dichte-plaat', [-6, -2], [40, `${s} - 40`], [60, 1010], 'light'), rods('dichte-plaat-rand', ringed([-4, 45, 65], [-4, `${s} - 45`, 65], [-4, `${s} - 45`, 1005], [-4, 45, 1005]), 24, 'zinc', 4)),
      shown('handregel-aan', 'lr', 'scherm', rods('handregel', [[[-120, -40, 1000], [-120, 'L - 40', 1000]]], 48, 'chrome', 14)), pose('handregel-steunen', { countY: `if(lr, ${n} + 1, 0)`, stepY: s }, 'scherm'), on('handregel-steunen', rods('handregel-steun', line([-48, 0, 930], [-120, 0, 940], [-120, 0, 985]), 14, 'chrome', 8)),
      shown('brugrand-aan', 'br', undefined, across('schampkant', [[-260, -620], [-140, -620], [-100, -300], [400, -300], [400, -170], [280, -20], [-230, -20], [-260, -50]], 0, 'L', 'cast'), across('brugdek', [[400, -300], [1200, -300], [1200, -170], [400, -170]], 0, 'L', 'ballast')),
    ],
    parameters: [size('L', 'L', 'Lengte', 'Length'), size('H', 'H', 'Hoogte', 'Height'), wide('a', 'a', 'Afstand van de stijlen, ten hoogste ongeveer', 'Spacing of the posts, at most about', 2000, 1000, 3000), yes('kn', 'kn', 'Bovenkant naar binnen geknikt', 'Top bent inwards'), turned('ka', 'ka', 'Hoek van de knik', 'Angle of the bend', 30, 5, 60), yes('dp', 'dp', 'Onderaan dichte platen, zoals boven een spoor', 'Closed plates below, as above a railway', false), yes('lr', 'lr', 'Handregel', 'Handrail'), yes('br', 'br', 'Rand van de brug', 'Edge of the bridge')],
    types: [[6000, 2000], [6000, 2500], [12000, 2500], [12000, 3000]].map(([l, h]) => type(`Werpscherm ${l} x ${h}`, `Anti-throw screen ${l} x ${h}`, { L: l, H: h }, ['gooischerm', 'anti-gooischerm', 'viaduct', 'overkluizing', 'hekwerk op brug', 'spoorviaduct', `${l}x${h}`], `${l}x${h}`)),
    sources: [OWN], note: 'De hoogte, de afstand van de stijlen en de profielen zijn een eigen voorbeeld. De beheerder van de weg of het spoor stelt de eisen; de constructeur bepaalt de stijlen en de ankers.',
  });
})();

const CLAMP = (() => {
  const hoop = line(...eased([[-14, 18, 0], [-285, 58, 45], [-285, 250, 60], [-14, 302, 0]]));
  return make({
    id: 'wielklem-fiets', name: ['Wielklem voor een fiets, aan de muur', 'Bicycle wheel clamp on a wall'], text: ['Draaibare klem van stalen buis aan de muur, waar het wiel van een fiets in staat; opzij te draaien om schuin te parkeren of vlak tegen de muur.', 'Clamp of steel tube on a wall that swings and holds the wheel of a bicycle; turned aside to park at an angle or flat against the wall.'],
    category: 'furniture', preview: 'band-49', material: 'staal-thermisch-verzinkt', classification: [IFC('IfcFurniture'), { system: 'NL-SfB 2005', reason: YARD }],
    parts: [
      pose('muurdeel', { dz: 'hm' }), on('muurdeel', side('muurplaat-vlak', [[-32, 0, 8], [32, 0, 8], [32, 320, 8], [-32, 320, 8]], -5, 0, 'zinc'), rods('muurbout', [75, 245].map((z) => [[0, -12, z], [0, 60, z]]), 9, 'zinc', 8), rods('muurbout-kop', [75, 245].map((z) => [[0, -12, z], [0, -5, z]]), 17, 'zinc', 6), both((s, i) => block(`scharnieroog-${i + 1}`, [-15, 15], [-42, -5], s > 0 ? [292, 298] : [14, 20], 'zinc')), rods('scharnierpen', [[[0, -28, 6], [0, -28, 314]]], 12, 'zinc', 12)),
      pose('klem', { dy: -28, dz: 'hm', swing: 'dr' }), on('klem', rods('scharnierbuis', [[[0, 0, 22], [0, 0, 290]]], 20, 'zinc', 14), rods('beugel', both((s) => hoop.map((l) => l.map(([y, z]) => [`${s} * (g / 2 + 7)`, y, z]))).flat(), 14, 'zinc', 12), rods('beugel-dwars', [[-14, 18], [-14, 302], [-150, 38]].map(([y, z]) => [['-g / 2 - 7', y, z], ['g / 2 + 7', y, z]]), 14, 'zinc', 12), rods('beugel-hart', [[[0, 0, 30], [0, -14, 18]], [[0, 0, 282], [0, -14, 302]]], 14, 'zinc', 10)),
      pose('wielplek', { dy: -386, dz: '350 - hm', countX: 'if(wi, 1, 0)' }, 'klem'), pose('wiel', { swing: 90 }, 'wielplek'), on('wiel', spoked('voorwiel', 700, 37, 'y', 'chrome')),
      shown('muur-aan', 'mu', undefined, block('muur', [-600, 600], [0, 100], [0, 1000], 'metselwerk-baksteen')),
    ],
    parameters: [size('g', 'g', 'Ruimte voor de band', 'Room for the tyre'), wide('hm', 'h_m', 'Onderkant boven de grond', 'Underside above the ground', 190, 50, 1500), turned('dr', 'dr', 'Gedraaid', 'Turned', 0, -80, 80), yes('wi', 'wi', 'Fietswiel ter illustratie', 'Bicycle wheel as an illustration', false), yes('mu', 'mu', 'Stuk muur', 'Piece of wall', false)],
    motion: { joints: [{ id: 'draaien', kind: 'rotate', parameter: 'dr', pose: 'klem', axis: 'Z' }] },
    types: [['band-49', 49], ['band-62', 62]].map(([id, g]) => type(`Wielklem voor een band tot ${g}`, `Wheel clamp for a tyre up to ${g}`, { g }, ['fietsklem', 'fietsenrek muur', 'fietshouder', 'fietsstandaard', 'voorwielklem', 'fietsenstalling'], id)),
    sources: [OWN], note: 'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.',
  });
})();

export const FAMILIES = [...PUMPS, ...CRAWLER_CRANES, SILO, MEZZANINE, SIGNS, ...TRAILERS, AREA, ISLAND, RAM, CYCLIST, CHILD, WHEELCHAIR, BUILDER, PICKUP, SCREEN, CLAMP];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-extra-site.mjs')) writeFamilies(FAMILIES);
