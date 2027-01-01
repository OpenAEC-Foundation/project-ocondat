// Draws what stands outside a building again, with seams, hinges, handles, bolts, glass and
// feet: a letterbox, signs, street furniture, cabins, garden buildings, a swing and a parapet.
// Names, types and parameters come from the component as it was, so that what is already
// placed keeps working.
//   node tools/library/import-renew-outdoor.mjs        (after the importers that it takes from)
// The ground is z = 0 and the front looks to -y.
import { box, cut, node, square, tidy, upright } from './climate.mjs';
import { row } from './import-cladding.mjs';
import { FAMILIES as EXTERIOR } from './import-exterior.mjs';
import { writeFamilies } from './import-library-parts.mjs';
import { FAMILIES as LOOSE } from './import-loose-building.mjs';
import { FAMILIES as BUILDING } from './import-more-building.mjs';
import { FAMILIES as INTERIOR } from './import-more-interior.mjs';
import { FAMILIES as SITE } from './import-site.mjs';
import { FAMILIES as STREET } from './import-street.mjs';
import { rods } from './machines.mjs';
import { both, dressed, range, set, spread } from './paints.mjs';
import { bar, facing, knob, loft, post, ring, rounded, sideways, soft } from './shapes.mjs';

const BEFORE = new Map([...EXTERIOR, ...LOOSE, ...BUILDING, ...INTERIOR, ...SITE, ...STREET].map((f) => [f.id, f]));
/** The component as it was, with other parts; `made` names the parts of a material that their paint does not tell. */
const renewed = (id, parts, { colours = {}, made = {} } = {}) => {
  const old = BEFORE.get(id);
  const { nodes, colours: own } = dressed(parts);
  const material = new Map(Object.entries(made).flatMap(([name, ids]) => ids.split(' ').map((part) => [part, name])));
  const real = (n) => { const name = material.get(n.id.replace(/(-\d+)+$/, '')); return name ? { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: name } : i)) } : n; };
  return { ...old, lod: 350, nodes: nodes.map(real), colours: { ...own, ...colours } };
};

// --- Shapes ------------------------------------------------------------------------------------
const R = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const inner = ([x0, x1], [z0, z1], w) => R(`${x0} + ${w}`, `${x1} - (${w})`, `${z0} + ${w}`, `${z1} - (${w})`);
const less = (a, b) => `(${b}) - (${a})`;
/** A frame w wide between places in x and z, seen from the front; and the same seen from the side, in y and z. */
const rim = (id, x, z, w, [y0, y1], paint) => facing(id, [R(...x, ...z), inner(x, z, w)], y0, less(y0, y1), paint);
const sideRim = (id, y, z, w, [x0, x1], paint) => sideways(id, [R(...y, ...z), inner(y, z, w)], x0, less(x0, x1), paint);
const moved = (loop, dx, dy) => loop.map(([x, y]) => [`${dx} + ${x}`, `${dy} + ${y}`]);
/** A panel with rounded corners round (x, z). */
const panel = (id, [x, z], [w, h], r, [y0, y1], paint) => facing(id, [moved(rounded(w, h, r), x, z)], y0, less(y0, y1), paint);
/** An upright round bar or tube with a closed end. */
const pole = (id, z0, z1, d, paint, at) => post(id, [[z0, 0], [z0, `(${d}) / 2`], [z1, `(${d}) / 2`], [z1, 0]], paint, at);
/** A ring round a pole of d. */
const collar = (id, z0, z1, d, t, paint, at) => post(id, [[z0, `(${d}) / 2 - 1`], [z0, `(${d}) / 2 + ${t}`], [z1, `(${d}) / 2 + ${t}`], [z1, `(${d}) / 2 - 1`]], paint, at);
/** A round thing r wide that stands t out of a face at y. */
const button = (id, [x, y, z], r, t, paint, e = 1) => knob(id, [[`-(${t})`, 0], [`-(${t})`, r - e], [`${e} - (${t})`, r], [2, r], [2, 0]], paint, { dx: x, dy: y, dz: z });
/** Hexagon heads or nuts at places in x and y, on a surface at z. */
const nuts = (id, places, z, d, paint = 'zinc', t = 0.6 * d) => rods(id, places.map(([x, y]) => [[x, y, `${z} - 2`], [x, y, `${z} + ${t}`]]), d, paint, 6);
/** The same on an upright face at y, looking to -y or, with t below 0, to +y. */
const heads = (id, places, y, d, paint = 'zinc', t = 0.5 * d) => rods(id, places.map(([x, z]) => [[x, `${y} + ${t > 0 ? 2 : -2}`, z], [x, `${y} - (${t})`, z]]), d, paint, 6);
const corners = (x, y) => [[`-(${x})`, `-(${y})`], [x, `-(${y})`], [x, y], [`-(${x})`, y]];
const span = (a, b) => [`${a} - ${b}`, `${a} + ${b}`];
const chain = (points) => points.slice(1).map((p, i) => [points[i], p]);
/** The letter P of 150 high round (x, z). */
const letterP = (x, z, k = 1) => {
  const arc = (r, cx) => range(9).map((i) => -Math.PI / 2 + (i * Math.PI) / 8).map((a) => [cx + r * Math.cos(a), 27.5 + r * Math.sin(a)]);
  return [[[-45, -75], [-17, -75], [-17, -20], ...arc(47.5, 8), [-45, 75]], [[-17, 6], ...arc(21.5, 6), [-17, 49]]].map((l) => l.map(([u, v]) => [`${x} + ${(u * k).toFixed(1)}`, `${z} + ${(v * k).toFixed(1)}`]));
};
/** Rows of thin bars that look like print, from the top z down. */
const print = (id, [x0, x1], z, n, step, [y0, y1], paint, t = 5) => set(`${id}-rij`, { countZ: n, stepZ: -step, dz: z }, box(id, [x0, x1], [y0, y1], [-t, 0], paint));

// --- Letterbox -----------------------------------------------------------------------------------
const LETTERBOX = renewed('brievenbus', [
  box('voetplaat', [-85, 85], ['-d / 2 - 85', '85 - d / 2'], [0, 8], 'coated'), nuts('voetbout', corners(62, 62).map(([x, y]) => [x, `${y} - d / 2`]), 8, 18),
  upright('staander', [moved(rounded(80, 80, 10), 0, '-d / 2')], 7, 'h - 424 - 7', 'coated'), box('draagplaat', [-110, 110], ['-d / 2 - 110', '110 - d / 2'], ['h - 426', 'h - 418'], 'coated'),
  sideways('kast', [[[-6, 'h - 420'], ['18 - d', 'h - 420'], ['18 - d', 'h - 38'], [-6, 'h - 7']]], '8 - b / 2', 'b - 16', 'coated'),
  sideways('dak', [[[0, 'h'], ['3 - d', 'h - 34'], ['-d', 'h - 37'], ['-d', 'h - 56'], ['4 - d', 'h - 56'], ['4 - d', 'h - 46'], [-4, 'h - 12'], [-4, 'h - 30'], [0, 'h - 30']]], '-b / 2', 'b', 'coated'),
  panel('deur', [0, 'h - 279'], ['b - 48', 246], 8, ['12 - d', '20 - d'], 'pale'), box('scharnierlijn', ['25 - b / 2', '29 - b / 2'], ['10.5 - d', '13 - d'], ['h - 390', 'h - 168'], 'dark'),
  both((s, i) => rods(`scharnier-${i + 1}`, [[['19 - b / 2', '13 - d', `h - 279 + ${s} * 78 - 20`], ['19 - b / 2', '13 - d', `h - 279 + ${s} * 78 + 20`]]], 11, 'chrome', 12)),
  box('gleuf', ['46 - b / 2', 'b / 2 - 46'], ['16.5 - d', '20 - d'], ['h - 124', 'h - 74'], 'black'),
  sideways('klep', [[['18.5 - d', 'h - 66'], ['13 - d', 'h - 66'], ['3 - d', 'h - 132'], ['6 - d', 'h - 133'], ['15.5 - d', 'h - 71'], ['18.5 - d', 'h - 71']]], '40 - b / 2', 'b - 80', 'chrome'),
  panel('naamplaat', [0, 'h - 200'], [150, 42], 5, ['9.5 - d', '13 - d'], 'chrome'), box('naamkaart', [-66, 66], ['8.5 - d', '11 - d'], ['h - 214', 'h - 186'], 'white'),
  button('slot', ['b / 2 - 52', '12 - d', 'h - 279'], 12, 5, 'chrome'), box('sleutelgat', ['b / 2 - 53.2', 'b / 2 - 50.8'], ['6 - d', '9 - d'], ['h - 285', 'h - 273'], 'black'),
]);

// --- Information board -----------------------------------------------------------------------------
// The posts stand under the eaves of a small roof; its ridge is as high as the board.
const [HALF, LOW, HIGH] = ['(b / 2 - 146)', '(0.55 * h)', '(h - 230)'];
const plank = (s, y0, y1, off, t) => [[`${s * y0}`, `h - ${off + 0.5 * y0}`], [`${s * y1}`, `h - ${off + 0.5 * y1}`], [`${s * y1}`, `h - ${off + t + 0.5 * y1}`], [`${s * y0}`, `h - ${off + t + 0.5 * y0}`]];
const at = (u, v) => [`${u} * ${HALF}`, `${LOW} + 36 + ${v} * (${HIGH} - ${LOW} - 72)`];
const BOARD = renewed('informatiebord', [
  both((s, i) => [
    sideways(`paal-${i + 1}`, [[[-50, 3], [50, 3], [50, 'h - 54'], [0, 'h - 29'], [-50, 'h - 54']]], `${s} * (b / 2 - 90) - 50`, 100, 'oak'), sideRim(`paalschoen-${i + 1}`, [-54, 54], [0, 130], 4.5, span(`${s} * (b / 2 - 90)`, 30), 'zinc'),
    sideways(`spant-${i + 1}`, [[[-180, 'h - 135'], [-85, 'h - 87'], [0, 'h - 29'], [85, 'h - 87'], [180, 'h - 135'], [180, 'h - 150'], [50, 'h - 214'], [-50, 'h - 214'], [-180, 'h - 150']]], `${s} * (b / 2 - 162) - 22`, 44, 'oak'),
    [[0.55, -45], [1, -185]].map(([k, dz], j) => heads(`houtdraadbout-${2 * i + j + 1}`, [-22, 22].map((u) => [`${s} * (b / 2 - 90)`, `${k} * h + ${dz + u}`]), -50, 20)),
  ]),
  both((s, i) => [sideways(`dakplank-${2 * i + 1}`, [plank(s, 0, 108, 4, 20)], '-b / 2', 'b', 'pine'), sideways(`dakplank-${2 * i + 2}`, [plank(s, 88, 190, 24, 20)], '-b / 2', 'b', 'pine')]),
  sideways('nok', [[[0, 'h'], [48, 'h - 24'], [48, 'h - 29'], [0, 'h - 5'], [-48, 'h - 29'], [-48, 'h - 24']]], '-b / 2', 'b', 'zinc'),
  [`${LOW} - 90`, HIGH].map((z, i) => box(`regel-${i + 1}`, ['130 - b / 2', 'b / 2 - 130'], [-35, 35], [z, `${z} + 90`], 'oak')),
  box('paneel', ['138 - b / 2', 'b / 2 - 138'], [-10, 14], [`${LOW} - 2`, `${HIGH} + 2`], 'ply'), rim('lijst', ['140 - b / 2', 'b / 2 - 140'], [LOW, HIGH], 24, [-30, -8], 'alu'),
  box('poster', ['162 - b / 2', 'b / 2 - 162'], [-13, -9], [`${LOW} + 22`, `${HIGH} - 22`], 'white'),
  facing('titelbalk', [[at(-0.92, 0.84), at(0.92, 0.84), at(0.92, 0.99), at(-0.92, 0.99)]], -15, 3, 'green'), facing('titel', [[at(-0.86, 0.89), at(0.1, 0.89), at(0.1, 0.94), at(-0.86, 0.94)]], -16.5, 3, 'white'),
  facing('kaart', [[at(-0.92, 0.04), at(0.12, 0.04), at(0.12, 0.79), at(-0.92, 0.79)]], -15, 3, 'moss'), facing('kaartwater', [[at(-0.92, 0.04), at(-0.5, 0.04), at(-0.58, 0.2), at(-0.7, 0.3), at(-0.76, 0.46), at(-0.92, 0.52)]], -16, 3, 'water'),
  facing('kaartpad', [[at(-0.42, 0.04), at(-0.36, 0.04), at(-0.38, 0.28), at(-0.2, 0.44), at(-0.12, 0.6), at(0.12, 0.66), at(0.12, 0.7), at(-0.16, 0.64), at(-0.25, 0.46), at(-0.44, 0.3)]], -16, 3, 'cream'),
  facing('kaartgebouw', [[at(-0.05, 0.2), at(0.06, 0.2), at(0.06, 0.34), at(-0.05, 0.34)]], -16, 3, 'red'), button('kaartplek', [...at(-0.3, 0.38).slice(0, 1), -14, at(0, 0.38)[1]], 9, 4, 'orange'),
  facing('foto', [[at(0.2, 0.5), at(0.92, 0.5), at(0.92, 0.79), at(0.2, 0.79)]], -15, 3, 'teal'), set('tekstregels', { countZ: 8, stepZ: `0.055 * (${HIGH} - ${LOW} - 72)` }, facing('tekst', [[at(0.2, 0.05), at(0.92, 0.05), at(0.92, 0.07), at(0.2, 0.07)]], -14.5, 3, 'grey')),
  both((s, i) => button(`sluiting-${i + 1}`, [`${s} * (b / 2 - 152)`, -30, `(${LOW} + ${HIGH}) / 2`], 7, 4, 'dark')),
], { colours: { kaart: [0.52, 0.66, 0.38, 0.4] } });

// --- Basketball hoop -------------------------------------------------------------------------------
const [NET, HOOP] = [[[225, 0], [196, -115], [160, -225], [140, -320], [148, -410]], '-u - 390'];
const mesh = (k, i) => { const [r, z] = NET[k]; const a = ((i + (k % 2) / 2) * Math.PI) / 6; return [(r * Math.cos(a)).toFixed(1), `${HOOP} + ${(r * Math.sin(a)).toFixed(1)}`, `h - 8 + ${z}`]; };
const BASKET = renewed('basketbalpaal', [
  box('voetplaat', [-200, 200], [-200, 200], [0, 20], 'zinc'), nuts('ankerbout', corners(155, 155), 20, 36, 'steel', 26), rods('ankereind', corners(155, 155).map(([x, y]) => [[x, y, 40], [x, y, 66]]), 20, 'steel', 10),
  both((s, i) => [facing(`schot-${i + 1}`, [[[`${s * 60}`, 19], [`${s * 165}`, 19], [`${s * 165}`, 40], [`${s * 85}`, 170], [`${s * 60}`, 170]]], -6, 12, 'zinc'), sideways(`schot-${i + 3}`, [[[`${s * 60}`, 19], [`${s * 165}`, 19], [`${s * 165}`, 40], [`${s * 85}`, 170], [`${s * 60}`, 170]]], -6, 12, 'zinc')]),
  post('paal', [[19, 0], [19, 75], ['h + 292', 75], ['h + 300', 67], ['h + 300', 0]], 'green'), post('stootkussen', [[230, 72], [230, 108], [242, 120], ['min(1900, h - 700) - 12', 120], ['min(1900, h - 700)', 108], ['min(1900, h - 700)', 72]], 'blue'),
  range(3).map((i) => collar(`kussenband-${i + 1}`, `330 + ${i} * (min(1900, h - 700) - 480) / 2`, `380 + ${i} * (min(1900, h - 700) - 480) / 2`, 238, 4, 'dark')),
  ['h + 142', 'h - 545'].map((z, i) => collar(`paalklem-${i + 1}`, z, `${z} + ${i ? 90 : 116}`, 150, 8, 'green')),
  bar('uithouder', [[-60, 'h + 200'], ['34 - u', 'h + 200']], 90, 'green', { out: true }), bar('schoor', [[-60, 'h - 500'], ['40 - u', 'h + 60']], 48, 'green', { out: true }),
  box('bordplaat', [-150, 150], ['30 - u', '42 - u'], ['h + 10', 'h + 330'], 'zinc'), heads('bordbout', [[-125, 'h + 40'], [125, 'h + 40'], [-125, 'h + 300'], [125, 'h + 300']], '42 - u', 26, 'steel', -14),
  both((s, i) => box(`bordlat-${i + 1}`, [`${s} * 330 - 25`, `${s} * 330 + 25`], ['18 - u', '50 - u'], ['h - 80', 'h + 680'], 'zinc')), [-20, 340, 590].map((z, i) => box(`bordregel-${i + 1}`, [-500, 500], ['18 - u', '32 - u'], [`h + ${z}`, `h + ${z + 50}`], 'zinc')),
  facing('bord', [moved(rounded(1200, 900, 40), 0, 'h + 300')], '-u - 20', 40, 'white'), facing('bordrand', [rounded(1200, 900, 40), rounded(1110, 810, 10)].map((l) => moved(l, 0, 'h + 300')), '-u - 21.5', 3, 'orange'),
  facing('vlak', [rounded(590, 450, 2), rounded(490, 350, 2)].map((l) => moved(l, 0, 'h + 225')), '-u - 21.5', 3, 'orange'),
  box('ringplaat', [-80, 80], ['-u - 32', '-u - 20'], ['h - 90', 'h + 25'], 'orange'), heads('ringbout', [[-60, 'h - 65'], [60, 'h - 65'], [-60, 'h + 5'], [60, 'h + 5']], '-u - 32', 18),
  upright('ringsteun', [[[-70, '-u - 30'], [70, '-u - 30'], [52, '-u - 176'], [-52, '-u - 176']]], 'h - 10', 8, 'orange'), both((s, i) => sideways(`ringschoor-${i + 1}`, [[['-u - 30', 'h - 85'], ['-u - 30', 'h - 8'], ['-u - 165', 'h - 8']]], `${s} * 45 - 4`, 8, 'orange')),
  post('ring', range(10).map((i) => (i * Math.PI) / 5).map((a) => [(9 * Math.sin(a)).toFixed(2), (225 + 9 * Math.cos(a)).toFixed(2)]), 'orange', { dy: HOOP, dz: 'h' }),
  rods('net', range(4).flatMap((k) => range(12).flatMap((i) => [k % 2 ? i : i - 1, k % 2 ? i + 1 : i].map((j) => [mesh(k, i), mesh(k + 1, j)]))), 6, 'white', 4),
], { made: { 'staal-thermisch-verzinkt': 'paal paalklem uithouder schoor', staal: 'ring ringplaat ringsteun ringschoor' } });

// --- Bus stop post -----------------------------------------------------------------------------------
const [SIGN, CASE] = ['(d / 2 + 245)', '(-d / 2 - 12)'];
const window4 = (x, z) => R(`${SIGN} + ${x}`, `${SIGN} + ${x + 52}`, `h - 330 + ${z}`, `h - 330 + ${z + 58}`);
const STOP = renewed('haltepaal', [
  post('paal', [['-g', 0], ['-g', 'd / 2'], ['h - 8', 'd / 2'], ['h', 'd / 2 - 8'], ['h', 0]], 'zinc'), rods('grondanker', [[[-160, 0, '100 - g'], [160, 0, '100 - g']], [[0, -160, '150 - g'], [0, 160, '150 - g']]], 20, 'zinc', 10), collar('grondkraag', -4, 12, 'd', 16, 'rubber'),
  ['h - 100', 'h - 440', 'h - 590'].map((z, i) => [collar(`klem-${i + 1}`, `${z} - 20`, `${z} + 20`, 'd', 5, 'zinc'), box(`klemlip-${i + 1}`, ['d / 2 + 2', 'd / 2 + 60'], [-22, -15], [`${z} - 20`, `${z} + 20`], 'zinc'), box(`klemlip-${i + 4}`, ['d / 2 + 2', 'd / 2 + 60'], [15, 22], [`${z} - 20`, `${z} + 20`], 'zinc'), heads(`klembout-${i + 1}`, [['d / 2 + 38', z]], -22, 15)]),
  facing('bord', [moved(rounded(450, 450, 30), SIGN, 'h - 255')], -13, 26, 'yellow'), facing('bordrand', [rounded(460, 460, 34), rounded(436, 436, 22)].map((l) => moved(l, SIGN, 'h - 255')), -15, 30, 'alu'),
  facing('strook', [moved(R(-212, 212, 0, 105), SIGN, 'h - 150')], -14, 28, 'blue'), facing('lijnnaam', [moved(R(-180, 90, 38, 66), SIGN, 'h - 150')], -14.8, 29.6, 'white'),
  facing('bus', [moved(rounded(300, 170, 24), SIGN, 'h - 300'), window4(-134, 40), window4(-60, 40), window4(14, 40), window4(84, 40)], -14, 28, 'black'), both((s, i) => knob(`buswiel-${i + 1}`, [[-14.6, 0], [-14.6, 27], [14.6, 27], [14.6, 0]], 'black', { dx: `${SIGN} + ${s * 85}`, dz: 'h - 387' })), both((s, i) => knob(`buswieldop-${i + 1}`, [[-15.4, 0], [-15.4, 11], [15.4, 11], [15.4, 0]], 'yellow', { dx: `${SIGN} + ${s * 85}`, dz: 'h - 387' })),
  facing('lijnbord', [moved(rounded(450, 110, 14), SIGN, 'h - 590')], -13, 26, 'white'), [-150, -40, 70].map((x, i) => facing(`lijnnummer-${i + 1}`, [moved(rounded(86, 64, 10), `${SIGN} + ${x}`, 'h - 590')], -14, 28, ['red', 'blue', 'green'][i])),
  // The timetable case on the front of the pole.
  [1100, 1500].map((z, i) => [collar(`kastklem-${i + 1}`, z - 22, z + 22, 'd', 5, 'zinc'), box(`kastbeugel-${i + 1}`, [-150, 150], [CASE, `${CASE} + 16`], [z - 22, z + 22], 'zinc')]),
  facing('kast', [moved(rounded(450, 700, 24), 0, 1300)], '-d / 2 - 44', 34, 'dark'), facing('kastdeur', [rounded(450, 700, 24), rounded(394, 644, 10)].map((l) => moved(l, 0, 1300)), '-d / 2 - 56', 10, 'alu'), box('deurnaad', [-222, 222], ['-d / 2 - 47', '-d / 2 - 43'], [980, 1620], 'black'),
  box('dienstregeling', [-190, 190], ['-d / 2 - 49', '-d / 2 - 46'], [985, 1615], 'white'), box('regelkop', [-176, 176], ['-d / 2 - 50.5', '-d / 2 - 48'], [1545, 1600], 'blue'), box('regelnaam', [-164, 40], ['-d / 2 - 51.5', '-d / 2 - 49'], [1565, 1581], 'white'),
  box('routelijn', [-146, -138], ['-d / 2 - 50.5', '-d / 2 - 48'], [1030, 1510], 'blue'), set('haltes', { countZ: 9, stepZ: 60, dz: 1030 }, button('halte', [-142, '-d / 2 - 49', 0], 9, 2.4, 'blue', 0.5), box('haltenaam', [-122, -20], ['-d / 2 - 50.2', '-d / 2 - 48'], [-4, 4], 'grey')),
  set('tijden', { countX: 5, stepX: 36, countZ: 15, stepZ: 32, dx: 4, dz: 1036 }, box('tijd', [0, 24], ['-d / 2 - 50.2', '-d / 2 - 48'], [0, 9], 'dark')),
  both((s, i) => button(`kastslot-${i + 1}`, [211, '-d / 2 - 56', 1300 + s * 220], 8, 3, 'dark')), both((s, i) => rods(`kastscharnier-${i + 1}`, [[[-227, '-d / 2 - 50', 1300 + s * 230 - 35], [-227, '-d / 2 - 50', 1300 + s * 230 + 35]]], 12, 'alu', 12)),
], { made: { 'metaal-aluminium': 'bord strook lijnbord kast' } });

// --- Parking meter -------------------------------------------------------------------------------------
const FACE = '(-l / 2 + 10)';
const out = (a, z = 0) => [`${FACE} - ${a}`, `${FACE} - ${z} + 2`];
const KEYS = 'min(26, 0.075 * b)';
const METER = renewed('parkeerautomaat', [
  box('voetplaat', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], [0, 14], 'zinc'), nuts('voetbout', corners('b / 2 - 22', 'l / 2 - 18').slice(2), 14, 18), box('plint', ['14 - b / 2', 'b / 2 - 14'], ['22 - l / 2', 'l / 2 - 22'], [12, 82], 'black'),
  soft('kast', 'b', ['l / 2', FACE], [80, 'h'], 'blue', { n: 16, e: 14 }), soft('kastnaad', 'b + 1', ['l / 2 + 0.5', `${FACE} - 0.5`], ['0.52 * h', '0.52 * h + 4'], 'black', { n: 16, e: 0.5 }),
  panel('servicedeur', [0, '0.26 * h + 48'], ['b - 44', '0.52 * h - 96'], 12, out(6), 'blue'), facing('parkeerteken', letterP(0, '0.3 * h', 1.25), `${FACE} - 7.5`, 4, 'white'), both((s, i) => button(`deurslot-${i + 1}`, ['b / 2 - 48', `${FACE} - 6`, `0.26 * h + 48 + ${s} * 0.18 * h`], 10, 4, 'chrome')),
  both((s, i) => rods(`deurscharnier-${i + 1}`, [[['16 - b / 2', `${FACE} - 3`, `0.26 * h + 28 + ${s} * 0.18 * h`], ['16 - b / 2', `${FACE} - 3`, `0.26 * h + 68 + ${s} * 0.18 * h`]]], 11, 'blue', 12)),
  panel('front', [0, '0.765 * h - 12'], ['b - 44', '0.47 * h - 76'], 16, out(6), 'pale'),
  // Display under a hood, keypad, coins, card and tickets.
  panel('schermrand', [0, '0.915 * h - 30'], ['b - 92', '0.13 * h - 30'], 8, out(10), 'black'), box('scherm', ['62 - b / 2', 'b / 2 - 62'], out(11.5), ['0.85 * h', '0.98 * h - 60'], 'lit'), print('schermtekst', ['74 - b / 2', '0.12 * b'], '0.98 * h - 76', 4, 22, out(12.5), 'dark', 8),
  sideways('schermkap', [[[`${FACE} + 2`, '0.98 * h - 24'], [`${FACE} - 46`, '0.98 * h - 40'], [`${FACE} - 46`, '0.98 * h - 46'], [`${FACE} + 2`, '0.98 * h - 34']]], '40 - b / 2', 'b - 80', 'dark'),
  set('toetsenveld', { countX: 3, stepX: `1.3 * ${KEYS}`, countZ: 4, stepZ: `1.3 * ${KEYS}`, dx: '60 - b / 2', dz: '0.69 * h' }, box('toets', [0, KEYS], out(11), [0, KEYS], 'chrome'), box('toetscijfer', [`0.42 * ${KEYS}`, `0.58 * ${KEYS}`], out(11.6), [`0.3 * ${KEYS}`, `0.7 * ${KEYS}`], 'black')),
  ['red', 'yellow', 'green'].map((paint, i) => button(`drukknop-${i + 1}`, ['0.02 * b', `${FACE} - 6`, `0.7 * h + ${i * 36}`], 13, 8, paint)),
  panel('muntplaat', ['0.27 * b', '0.8 * h - 6'], ['0.24 * b', 62], 8, out(10), 'chrome'), box('muntgleuf', ['0.27 * b - 3', '0.27 * b + 3'], out(11), ['0.8 * h - 24', '0.8 * h + 12'], 'black'),
  panel('kaartlezer', ['0.27 * b', '0.7 * h + 18'], ['0.24 * b', 104], 8, out(16), 'dark'), box('kaartgleuf', ['0.18 * b', '0.36 * b'], out(17.5), ['0.7 * h - 14', '0.7 * h - 8'], 'black'), box('kaartrand', ['0.17 * b', '0.37 * b'], out(17), ['0.7 * h - 22', '0.7 * h - 14'], 'green'),
  range(3).map((i) => facing(`betaalgolf-${i + 1}`, [[...range(7).map((k) => ((k - 3) * Math.PI) / 9).map((a) => [`0.255 * b + ${((9 + 8 * i) * Math.cos(a) - 6).toFixed(1)}`, `0.7 * h + 38 + ${((9 + 8 * i) * Math.sin(a)).toFixed(1)}`]), ...range(7).map((k) => ((3 - k) * Math.PI) / 9).map((a) => [`0.255 * b + ${((6 + 8 * i) * Math.cos(a) - 6).toFixed(1)}`, `0.7 * h + 38 + ${((6 + 8 * i) * Math.sin(a)).toFixed(1)}`])]], `${FACE} - 17`, 3, 'white')),
  panel('uitgifte', [0, '0.6 * h + 8'], ['0.56 * b', 84], 10, out(10), 'chrome'), panel('uitgiftebak', [0, '0.6 * h + 8'], ['0.56 * b - 24', 62], 6, out(11), 'black'), sideways('uitgifteklep', [[[`${FACE} - 9`, '0.6 * h + 38'], [`${FACE} - 14`, '0.6 * h + 38'], [`${FACE} - 22`, '0.6 * h - 8'], [`${FACE} - 19`, '0.6 * h - 9']]], '16 - 0.28 * b', '0.56 * b - 32', 'glass'),
  pole('drager', 'h - 6', 'h + 96', 48, 'zinc'), collar('dragerflens', 'h - 3', 'h + 8', 48, 22, 'zinc'),
  sideways('paneelrand', [[[-150, 'h + 56'], [150, 'h + 126'], [150, 'h + 148'], [-150, 'h + 78']]], '-b / 2', 'b', 'alu'), sideways('paneel', [[[-138, 'h + 80'], [138, 'h + 144.4'], [138, 'h + 146.6'], [-138, 'h + 82.2']]], '12 - b / 2', 'b - 24', 'navy'),
  range(5).map((i) => sideways(`cellijn-${i + 1}`, [[[-138, 'h + 81'], [138, 'h + 145.4'], [138, 'h + 147.4'], [-138, 'h + 83']]], `${(i - 2) / 6} * (b - 24) - 1`, 2, 'alu')), range(2).map((i) => sideways(`celrij-${i + 1}`, [[[-47 + 92 * i, `h + ${(102.2 + 21.5 * i).toFixed(1)}`], [-44 + 92 * i, `h + ${(102.9 + 21.5 * i).toFixed(1)}`], [-44 + 92 * i, `h + ${(104.9 + 21.5 * i).toFixed(1)}`], [-47 + 92 * i, `h + ${(104.2 + 21.5 * i).toFixed(1)}`]]], '12 - b / 2', 'b - 24', 'alu')),
], { made: { staal: 'kast servicedeur deurscharnier plint', 'metaal-aluminium': 'front kaartlezer' }, colours: { paneel: [0.05, 0.08, 0.2, 0.85], scherm: [0.7, 0.82, 0.72, 0.8] } });

// --- Street cabinet --------------------------------------------------------------------------------------
const GREEN = [0.14, 0.27, 0.22, 0.55];
const CABINET = renewed('straatkast', [
  box('sokkel', ['15 - b / 2', 'b / 2 - 15'], ['15 - l / 2', 'l / 2 - 15'], ['-g', 78], 'beton-prefab'), box('sokkelrand', ['5 - b / 2', 'b / 2 - 5'], ['5 - l / 2', 'l / 2 - 5'], [76, 104], 'zinc'),
  box('kast', ['-b / 2', 'b / 2'], ['12 - l / 2', 'l / 2'], [102, 'h - 40'], 'green'), rim('kozijn', ['-b / 2', 'b / 2'], [102, 'h - 40'], 14, ['-l / 2', '14 - l / 2'], 'green'),
  sideways('dak', [[['-l / 2 - 20', 'h - 42'], ['-l / 2 - 17', 'h - 42'], ['-l / 2 - 17', 'h - 30'], ['l / 2 + 17', 'h - 36'], ['l / 2 + 17', 'h - 42'], ['l / 2 + 20', 'h - 42'], ['l / 2 + 20', 'h - 15'], ['-l / 2 - 20', 'h']]], '-b / 2 - 20', 'b + 40', 'green'), box('dakspleet', ['6 - b / 2', 'b / 2 - 6'], ['8 - l / 2', 'l / 2 - 6'], ['h - 42', 'h - 32'], 'black'),
  // Two doors with ribs that keep posters off.
  box('deurnaad', ['12 - b / 2', 'b / 2 - 12'], ['7 - l / 2', '14 - l / 2'], [114, 'h - 52'], 'black'),
  both((s, i) => set(`deur-${i + 1}-stand`, { dx: `${s} * b / 4` }, panel(`deur-${i + 1}`, [`${s * -5.5}`, '(h + 62) / 2'], ['b / 2 - 21', 'h - 176'], 6, ['1 - l / 2', '9 - l / 2'], 'green'), spread(`ribben-${i + 1}`, 'round(b / 90)', 'b / 2 - 150', upright(`rib-${i + 1}`, [[[-14, '3 - l / 2'], [-8, '-l / 2 - 4'], [8, '-l / 2 - 4'], [14, '3 - l / 2']]], 170, 'h - 420', 'green')),
    set(`rooster-${i + 1}-rij`, { countZ: 5, stepZ: 22, dz: 'h - 190' }, sideways(`rooster-${i + 1}`, [[['2 - l / 2', 0], ['-l / 2 - 7', 0], ['-l / 2 - 7', 3], ['2 - l / 2', 15]]], '-0.13 * b', '0.26 * b', 'green'), box(`roosterspleet-${i + 1}`, ['6 - 0.13 * b', '0.13 * b - 6'], ['-l / 2 - 5', '1 - l / 2'], [-1.5, 1], 'black')))),
  both((s, i) => ['0.24 * h', '0.52 * h', '0.8 * h'].map((z, k) => rods(`scharnier-${3 * i + k + 1}`, [[[`${s} * (b / 2 - 13)`, '-l / 2', `${z} - 35`], [`${s} * (b / 2 - 13)`, '-l / 2', `${z} + 35`]]], 14, 'zinc', 12))),
  panel('greepplaat', [38, '0.56 * h'], [40, 210], 12, ['-l / 2 - 5', '2 - l / 2'], 'black'), sideways('greep', [[['-l / 2 - 3', '0.56 * h + 78'], ['-l / 2 - 24', '0.56 * h + 74'], ['-l / 2 - 24', '0.56 * h - 50'], ['-l / 2 - 14', '0.56 * h - 56'], ['-l / 2 - 14', '0.56 * h + 50'], ['-l / 2 - 3', '0.56 * h + 50']]], 25, 26, 'black'), button('slot', [38, '-l / 2 - 5', '0.56 * h - 80'], 12, 7, 'chrome'),
  facing('waarschuwing', [[['-b / 4 - 45', '0.62 * h'], ['-b / 4 + 45', '0.62 * h'], ['-b / 4', '0.62 * h + 78']]], '-l / 2 - 10', 12, 'yellow'), facing('bliksem', [[[6, 62], [-14, 32], [-2, 34], [-10, 8], [14, 40], [2, 38]].map(([x, z]) => [`-b / 4 + ${x}`, `0.62 * h + ${z - 2}`])], '-l / 2 - 11', 4, 'black'),
  box('nummerplaat', ['b / 4 - 60', 'b / 4 + 60'], ['-l / 2 - 10', '2 - l / 2'], ['0.66 * h', '0.66 * h + 36'], 'white'), box('nummer', ['b / 4 - 44', 'b / 4 + 44'], ['-l / 2 - 11', '-l / 2 - 8'], ['0.66 * h + 12', '0.66 * h + 24'], 'dark'),
  both((s, i) => [sideRim(`zijpaneel-${i + 1}`, ['34 - l / 2', 'l / 2 - 34'], [150, 'h - 90'], 10, s > 0 ? ['b / 2 - 2', 'b / 2 + 4'] : ['-b / 2 - 4', '2 - b / 2'], 'green'), rods(`hijsoog-${i + 1}`, [[[`${s} * (b / 2 - 80)`, 0, 'h - 16'], [`${s} * (b / 2 - 80)`, 0, 'h + 6']]], 34, 'zinc', 16)]),
], { made: { 'metaal-aluminium': 'kast kozijn dak deur rib rooster zijpaneel' }, colours: Object.fromEntries(['kast', 'kozijn', 'dak', 'deur', 'rib', 'rooster', 'zijpaneel'].map((p) => [p, GREEN])) });

// --- Swing ---------------------------------------------------------------------------------------------------
const LEG = (s, q, t) => [`${s} * (b / 2 - 40 - 120 * ${t})`, `-d / 2 + ${q} * d / 2 * ${(1 - t).toFixed(3)}`, `22 + ${t} * (h - 82)`];
const LINKS = 'round((h - 115 - 452) / 88)';
const SWING = renewed('schommel', [
  rods('ligger', [[['-b / 2', '-d / 2', 'h - 60'], ['b / 2', '-d / 2', 'h - 60']]], 110, 'oak', 20), both((s, i) => rods(`liggerkap-${i + 1}`, [[[`${s} * (b / 2 - 40)`, '-d / 2', 'h - 60'], [`${s} * (b / 2 + 5)`, '-d / 2', 'h - 60']]], 118, 'zinc', 20)),
  both((s, i) => [
    rods(`poot-${i + 1}`, [LEG(s, -1, 0), LEG(s, 1, 0)].map((p, k) => [p, LEG(s, k ? 1 : -1, 1)]), 95, 'oak', 16), rods(`pootschoen-${i + 1}`, [-1, 1].map((q) => [LEG(s, q, 0), LEG(s, q, 0.09)]), 105, 'zinc', 16), rods(`dwarsregel-${i + 1}`, [[LEG(s, -1, 0.36), LEG(s, 1, 0.36)]], 80, 'oak', 14),
    rods(`dwarsbout-${i + 1}`, [-1, 1].map((q) => LEG(s, q, 0.36)).map(([x, y, z]) => [[`${x} - 56`, y, z], [`${x} + 56`, y, z]]), 24, 'zinc', 6),
    sideways(`knoopplaat-${i + 1}`, [[['-d / 2 - 75', 'h - 25'], ['-d / 2 + 75', 'h - 25'], ['-d / 2 + 75 + 0.09 * d', 'h - 235'], ['-d / 2 - 75 - 0.09 * d', 'h - 235']]], `${s} * (b / 2 - 160 + 52) - 4`, 8, 'zinc'),
    rods(`knoopbout-${i + 1}`, [['-d / 2', 'h - 60'], ['-d / 2 - 0.075 * d', 'h - 190'], ['-d / 2 + 0.075 * d', 'h - 190']].map(([y, z]) => [[`${s} * (b / 2 - 108)`, y, z], [`${s} * (b / 2 - 108 + 16)`, y, z]]), 26, 'zinc', 6),
  ]),
  // Seats of rubber on chains that hang from bearings under the beam.
  spread('zittingen', 'n', 'b - 700', both((s, i) => [
    sideways(`lagerband-${i + 1}`, [range(20).map((k) => (k * Math.PI) / 10).map((a) => [`-d / 2 + ${(61 * Math.cos(a)).toFixed(1)}`, `h - 60 + ${(61 * Math.sin(a)).toFixed(1)}`]), range(20).map((k) => (k * Math.PI) / 10).map((a) => [`-d / 2 + ${(54 * Math.cos(a)).toFixed(1)}`, `h - 60 + ${(54 * Math.sin(a)).toFixed(1)}`])], `${s * 235} - 25`, 50, 'zinc'),
    box(`lagerwang-${i + 1}`, [`${s * 235} - 7`, `${s * 235} + 7`], ['-d / 2 - 22', '22 - d / 2'], ['h - 158', 'h - 119'], 'zinc'), rods(`lageras-${i + 1}`, [[[`${s * 235} - 20`, '-d / 2', 'h - 140'], [`${s * 235} + 20`, '-d / 2', 'h - 140']]], 18, 'steel', 12),
    set(`ketting-${i + 1}`, { countZ: LINKS, stepZ: `(h - 115 - 452) / ${LINKS}`, dx: s * 235, dy: '-d / 2', dz: 430 },
      rods(`schakel-${2 * i + 1}`, [[[-9, 0, 8], [-9, 0, 42]], [[9, 0, 8], [9, 0, 42]], [[-9, 0, 8], [0, 0, 0]], [[0, 0, 0], [9, 0, 8]], [[-9, 0, 42], [0, 0, 50]], [[0, 0, 50], [9, 0, 42]]], 7, 'zinc', 6), rods(`schakel-${2 * i + 2}`, [[[0, -9, 52], [0, -9, 86]], [[0, 9, 52], [0, 9, 86]], [[0, -9, 52], [0, 0, 44]], [[0, 0, 44], [0, 9, 52]], [[0, -9, 86], [0, 0, 94]], [[0, 0, 94], [0, 9, 86]]], 7, 'zinc', 6)),
    rods(`zitbeugel-${i + 1}`, [[[`${s * 235}`, '-d / 2', 442], [`${s * 235}`, '-d / 2 - 55', 416]], [[`${s * 235}`, '-d / 2', 442], [`${s * 235}`, '55 - d / 2', 416]], [[`${s * 235}`, '-d / 2 - 55', 416], [`${s * 235}`, '55 - d / 2', 416]]], 12, 'zinc', 8),
  ]), upright('zitting', [moved(rounded(500, 170, 60), 0, '-d / 2')], 396, 32, 'rubber'), set('groeven', { countY: 5, stepY: 26, dy: '-d / 2 - 52' }, box('zitrib', [-190, 190], [-5, 5], [426, 431], 'rubber'))),
]);

// --- Site cabin ------------------------------------------------------------------------------------------------
const [FRONT, DOOR] = ['-l / 2', '0.14 * b'];
const wall = (y, s) => [[[-60, `${y}`], [60, `${y}`], [42, `${y} + ${s} * 12`], [-42, `${y} + ${s} * 12`]]];
const CABIN = renewed('bouwkeet', [
  range(3).map((k) => both((s, j) => { const [x, y] = [`${[-0.42, 0, 0.42][k]} * b`, `${s} * (l / 2 - 300)`]; const n = 2 * k + j + 1; return [box(`voetplaat-${n}`, span(x, 130), span(y, 130), [0, 14], 'dark'), pole(`spindel-${n}`, 12, 170, 42, 'zinc', { dx: x, dy: y }), box(`poot-${n}`, span(x, 50), span(y, 50), [90, 252], 'dark'), box(`kopplaat-${n}`, span(x, 90), span(y, 90), [238, 252], 'dark')]; })),
  both((s, i) => box(`langsligger-${i + 1}`, ['200 - b / 2', 'b / 2 - 200'], span(`${s} * (l / 2 - 300)`, 45), [250, 352], 'dark')), range(3).map((k) => box(`dwarsligger-${k + 1}`, span(`${[-0.42, 0, 0.42][k]} * b`, 40), ['256 - l / 2', 'l / 2 - 256'], [262, 351], 'dark')),
  box('onderraam', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], [350, 450], 'dark'), box('romp', ['16 - b / 2', 'b / 2 - 16'], ['16 - l / 2', 'l / 2 - 16'], [448, 'h - 208'], 'cream'), box('bovenraam', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], ['h - 210', 'h - 100'], 'dark'),
  both((s, i) => both((q, k) => box(`hoekstijl-${2 * i + k + 1}`, s > 0 ? ['b / 2 - 110', 'b / 2'] : ['-b / 2', '110 - b / 2'], q > 0 ? ['l / 2 - 110', 'l / 2'] : ['-l / 2', '110 - l / 2'], [449, 'h - 209'], 'dark'))),
  spread('gevelprofiel', 'round((b - 240) / 190)', 'b - 240', upright('gevelrib-1', wall('17 - l / 2', -1), 450, 'h - 660', 'cream'), upright('gevelrib-2', wall('l / 2 - 17', 1), 450, 'h - 660', 'cream')),
  set('kopprofiel', { countY: 'round((l - 240) / 190)', stepY: '(l - 240) / round((l - 240) / 190)', dy: '(l - 240) / round((l - 240) / 190) / 2 - (l - 240) / 2' }, both((s, i) => upright(`koprib-${i + 1}`, [[[`${s} * (b / 2 - 17)`, -60], [`${s} * (b / 2 - 17)`, 60], [`${s} * (b / 2 - 5)`, 42], [`${s} * (b / 2 - 5)`, -42]]], 450, 'h - 660', 'cream'))),
  box('dakrand', ['-b / 2 - 40', 'b / 2 + 40'], ['-l / 2 - 40', 'l / 2 + 40'], ['h - 102', 'h - 24'], 'dark'), box('dak', ['-b / 2 - 10', 'b / 2 + 10'], ['-l / 2 - 10', 'l / 2 + 10'], ['h - 26', 'h - 8'], 'pale'), spread('dakbanen', 'round(b / 1000)', 'b - 200', box('dakfels', [-14, 14], ['-l / 2 - 8', 'l / 2 + 8'], ['h - 10', 'h'], 'pale')),
  both((s, i) => both((q, k) => rods(`hijsoog-${2 * i + k + 1}`, [[[`${s} * (b / 2 - 30)`, `${q} * (l / 2 - 40)`, 'h - 60'], [`${s} * (b / 2 - 30)`, `${q} * (l / 2 + 46)`, 'h - 60']]], 40, 'zinc', 12))),
  // Windows with a shutter box, two sashes and a sill.
  [-0.36, -0.12, 0.38].map((k, i) => { const x = `${k} * b`; const X = [`${x} - 560`, `${x} + 560`]; return [
    rim(`kozijn-${i + 1}`, X, [1300, 2300], 55, [`${FRONT} - 20`, `${FRONT} + 18`], 'white'), box(`ruit-${i + 1}`, [`${x} - 520`, `${x} + 520`], [`${FRONT} - 13`, `${FRONT} - 8`], [1340, 2260], 'pane'), box(`raamvulling-${i + 1}`, [`${x} - 522`, `${x} + 522`], [`${FRONT} - 8`, `${FRONT} + 17`], [1338, 2262], 'dark'), box(`middenstijl-${i + 1}`, span(x, 32), [`${FRONT} - 17`, `${FRONT} + 16`], [1350, 2250], 'white'), box(`raamgreep-${i + 1}`, [`${x} - 8`, `${x} + 8`], [`${FRONT} - 24`, `${FRONT} - 12`], [1730, 1850], 'dark'),
    sideways(`rolluikkast-${i + 1}`, [[[`${FRONT} + 18`, 2298], [`${FRONT} - 62`, 2298], [`${FRONT} - 74`, 2312], [`${FRONT} - 74`, 2400], [`${FRONT} - 40`, 2440], [`${FRONT} + 18`, 2440]]], `${x} - 575`, 1150, 'white'), both((s, j) => box(`rolluikgeleider-${2 * i + j + 1}`, span(`${x} + ${s} * 547`, 22), [`${FRONT} - 42`, `${FRONT} - 18`], [1300, 2300], 'white')), box(`rolluikeind-${i + 1}`, [`${x} - 526`, `${x} + 526`], [`${FRONT} - 38`, `${FRONT} - 24`], [2230, 2299], 'pale'),
    sideways(`dorpel-${i + 1}`, [[[`${FRONT} + 18`, 1302], [`${FRONT} - 62`, 1288], [`${FRONT} - 62`, 1276], [`${FRONT} + 18`, 1280]]], `${x} - 580`, 1160, 'alu'),
  ]; }),
  // The door with its steps.
  rim('deurkozijn', [`${DOOR} - 500`, `${DOOR} + 500`], [360, 2470], 52, [`${FRONT} - 24`, `${FRONT} + 18`], 'white'), box('deur', [`${DOOR} - 446`, `${DOOR} + 446`], [`${FRONT} - 12`, `${FRONT} + 17`], [414, 2416], 'navy'), rim('deurveld', [`${DOOR} - 340`, `${DOOR} + 340`], [520, 1240], 18, [`${FRONT} - 17`, `${FRONT} - 10`], 'navy'),
  rim('deurraam', [`${DOOR} - 260`, `${DOOR} + 260`], [1440, 2260], 34, [`${FRONT} - 20`, `${FRONT} - 10`], 'white'), box('deurruit', [`${DOOR} - 230`, `${DOOR} + 230`], [`${FRONT} - 15`, `${FRONT} - 11`], [1470, 2230], 'pane'),
  panel('slotplaat', [`${DOOR} + 395`, 1370], [44, 220], 14, [`${FRONT} - 18`, `${FRONT} - 10`], 'chrome'), bar('kruk', [[`${FRONT} - 14`, 0], [`${FRONT} - 62`, 0]], 20, 'chrome', { out: true, dx: `${DOOR} + 395`, dz: 1400 }), rods('krukgreep', [[[`${DOOR} + 402`, `${FRONT} - 60`, 1400], [`${DOOR} + 275`, `${FRONT} - 60`, 1400]]], 20, 'chrome', 12),
  range(3).map((i) => rods(`deurscharnier-${i + 1}`, [[[`${DOOR} - 448`, `${FRONT} - 20`, 600 + i * 800], [`${DOOR} - 448`, `${FRONT} - 20`, 700 + i * 800]]], 20, 'chrome', 12)),
  range(2).map((i) => { const [y0, z] = [`${FRONT} - ${540 - i * 260}`, 165 + i * 165]; return [box(`treerand-${2 * i + 1}`, [`${DOOR} - 450`, `${DOOR} + 450`], [y0, `${y0} + 24`], [z - 36, z], 'zinc'), box(`treerand-${2 * i + 2}`, [`${DOOR} - 450`, `${DOOR} + 450`], [`${y0} + 236`, `${y0} + 258`], [z - 36, z], 'zinc'), set(`rooster-${i + 1}-rij`, { countX: 30, stepX: 30, dx: `${DOOR} - 435` }, box(`rooster-${i + 1}`, [-2.5, 2.5], [`${y0} + 22`, `${y0} + 238`], [z - 28, z - 1], 'zinc')), rods(`roosterstaaf-${i + 1}`, [60, 110, 160, 210].map((v) => [[`${DOOR} - 448`, `${y0} + ${v}`, z - 6], [`${DOOR} + 448`, `${y0} + ${v}`, z - 6]]), 6, 'zinc', 4)]; }),
  both((s, i) => sideways(`trapboom-${i + 1}`, [[[`${FRONT} - 560`, 0], [`${FRONT} - 420`, 0], [`${FRONT} - 21`, 254], [`${FRONT} - 21`, 338], [`${FRONT} - 300`, 338], [`${FRONT} - 560`, 172]]], `${DOOR} + ${s * 453} - 4`, 8, 'zinc')),
  both((s, i) => rods(`leuning-${i + 1}`, chain([[`${DOOR} + ${s * 468}`, `${FRONT} - 530`, 60], [`${DOOR} + ${s * 468}`, `${FRONT} - 530`, 1070], [`${DOOR} + ${s * 468}`, `${FRONT} - 60`, 1370], [`${DOOR} + ${s * 468}`, `${FRONT} - 60`, 290]]).concat([[[`${DOOR} + ${s * 468}`, `${FRONT} - 530`, 580], [`${DOOR} + ${s * 468}`, `${FRONT} - 60`, 880]]]), 34, 'zinc', 12)),
  soft('buitenlamp', 240, [`${FRONT} + 4`, `${FRONT} - 70`], [2510, 2600], 'dark', { n: 5, e: 8, x: DOOR }), box('lampglas', [`${DOOR} - 95`, `${DOOR} + 95`], [`${FRONT} - 58`, `${FRONT} - 8`], [2503, 2514], 'lit'),
  // Mains inlet, cable and air grille in the end wall.
  box('voedingskast', ['b / 2 - 8', 'b / 2 + 70'], ['l / 2 - 520', 'l / 2 - 320'], [900, 1160], 'grey'), rods('voedingsstekker', [[['b / 2 + 35', 'l / 2 - 420', 902], ['b / 2 + 35', 'l / 2 - 420', 850]]], 62, 'blue', 16),
  sideRim('ventilatierand', ['-150', '150'], [2060, 2300], 20, ['b / 2 - 10', 'b / 2 + 12'], 'white'), set('ventilatie', { countZ: 6, stepZ: 32, dz: 2084 }, sideways('ventilatielamel', [[[-132, 0], [132, 0], [132, 22], [-132, 22]]], 'b / 2 - 8', 15, 'white')),
], { made: { staal: 'voetplaat poot kopplaat langsligger dwarsligger onderraam romp bovenraam hoekstijl gevelrib koprib dakrand dak dakfels' } });

// --- Carport --------------------------------------------------------------------------------------------------------
const NP = '(max(2, round(d / 2500) + 1))';
const SP = `((d - 600) / (${NP} - 1))`;
const brace = (id, x, q) => sideways(id, [[[`${q * 40}`, 'h - 900'], [`${q * 560}`, 'h - 378'], [`${q * 440}`, 'h - 378'], [`${q * 40}`, 'h - 780']]], `${x} - 30`, 60, 'oak');
const CARPORT = renewed('carport', [
  set('palen', { countY: NP, stepY: SP, dy: '300 - d' }, both((s, i) => { const x = `${s} * (b / 2 - 135)`; return [
    box(`voetplaat-${i + 1}`, span(x, 90), [-90, 90], [0, 10], 'zinc'), nuts(`voetbout-${i + 1}`, corners(68, 68).map(([u, v]) => [`${x} + ${u}`, v]), 10, 20), pole(`voetstang-${i + 1}`, 8, 72, 30, 'zinc', { dx: x }), box(`paalplaat-${i + 1}`, span(x, 60), [-60, 60], [70, 78], 'zinc'), both((q, k) => box(`paalstrip-${2 * i + k + 1}`, span(x, 30), q > 0 ? [58, 65] : [-65, -58], [70, 210], 'zinc')), rods(`paalbout-${i + 1}`, [110, 170].map((z) => [[x, -74, z], [x, 74, z]]), 18, 'zinc', 6),
    upright(`paal-${i + 1}`, [[[-60, -52], [-52, -60], [52, -60], [60, -52], [60, 52], [52, 60], [-52, 60], [-60, 52]].map(([u, v]) => [`${x} + ${u}`, v])], 77, 'h - 380 - 77', 'oak'), rods(`liggerbout-${i + 1}`, [-34, 34].map((y) => [[`${x} - 48`, y, 'h - 300'], [`${x} + 48`, y, 'h - 300']]), 22, 'zinc', 6), box(`koppelplaat-${2 * i + 1}`, [`${x} - 40`, `${x} - 34`], [-55, 55], ['h - 340', 'h - 260'], 'zinc'), box(`koppelplaat-${2 * i + 2}`, [`${x} + 34`, `${x} + 40`], [-55, 55], ['h - 340', 'h - 260'], 'zinc'),
  ]; })),
  set('schoren-voor', { countY: `${NP} - 1`, stepY: SP, dy: '300 - d' }, both((s, i) => brace(`schoor-${i + 1}`, `${s} * (b / 2 - 135)`, 1))), set('schoren-achter', { countY: `${NP} - 1`, stepY: SP, dy: `300 - d + ${SP}` }, both((s, i) => brace(`schoor-${i + 3}`, `${s} * (b / 2 - 135)`, -1))),
  both((s, i) => box(`ligger-${i + 1}`, span(`${s} * (b / 2 - 135)`, 35), ['-d', 0], ['h - 380', 'h - 200'], 'oak')),
  set('balken', { countY: 'round(d / 600) + 1', stepY: '(d - 70) / round(d / 600)', dy: '35 - d' }, box('dakbalk', ['8 - b / 2', 'b / 2 - 8'], [-32, 32], ['h - 200', 'h - 62'], 'pine'), both((s, i) => box(`balkanker-${i + 1}`, span(`${s} * (b / 2 - 90)`, 11), [30, 34], ['h - 230', 'h - 120'], 'zinc'))),
  box('dakplaat', ['-b / 2 - 8', 'b / 2 + 8'], ['-d - 8', 8], ['h - 62', 'h - 34'], 'ply'), box('dakbedekking', ['-b / 2 - 10', 'b / 2 + 10'], ['-d - 10', 10], ['h - 35', 'h - 14'], 'black'), set('dakbanen', { countY: 'max(1, round(d / 1000) - 1)', stepY: 'd / round(d / 1000)', dy: 'd / round(d / 1000) - d' }, box('dakbaan', ['-b / 2 - 4', 'b / 2 + 4'], [-50, 50], ['h - 15', 'h - 10'], 'black')),
  both((s, i) => [box(`boeideel-${i + 1}`, s > 0 ? ['b / 2 + 6', 'b / 2 + 26'] : ['-b / 2 - 26', '-b / 2 - 6'], ['-d - 26', 26], ['h - 210', 'h - 20'], 'pine'), box(`boeideel-${i + 3}`, ['-b / 2 - 7', 'b / 2 + 7'], s > 0 ? [6, 26] : ['-d - 26', '-d - 6'], ['h - 210', 'h - 20'], 'pine')]),
  // A trim of aluminium round the edge, higher than the roofing.
  upright('daktrim', [[['-b / 2 - 30', '-d - 30'], ['b / 2 + 30', '-d - 30'], ['b / 2 + 30', 30], ['-b / 2 - 30', 30]], [['4 - b / 2', '4 - d'], ['b / 2 - 4', '4 - d'], ['b / 2 - 4', -4], ['4 - b / 2', -4]]], 'h - 22', 22, 'alu'), upright('daktrimlip', [[['-b / 2 - 30', '-d - 30'], ['b / 2 + 30', '-d - 30'], ['b / 2 + 30', 30], ['-b / 2 - 30', 30]], [['-b / 2 - 25', '-d - 25'], ['b / 2 + 25', '-d - 25'], ['b / 2 + 25', 25], ['-b / 2 - 25', 25]]], 'h - 52', 32, 'alu'),
  pole('regenpijp', 90, 'h - 60', 70, 'zinc', { dx: 'b / 2 - 240', dy: -125 }), rods('pijpuitloop', [[['b / 2 - 240', -125, 104], ['b / 2 - 240', -215, 40]]], 70, 'zinc', 16), collar('pijpmof', 'h - 330', 'h - 270', 70, 4, 'zinc', { dx: 'b / 2 - 240', dy: -125 }), [500, 1500].map((z, i) => [collar(`pijpbeugel-${i + 1}`, z, z + 24, 70, 4, 'dark', { dx: 'b / 2 - 240', dy: -125 }), rods(`pijpbeugelarm-${i + 1}`, [[['b / 2 - 222', -155, z + 12], ['b / 2 - 160', -245, z + 12]]], 10, 'dark', 8)]),
], { made: { bitumen: 'dakbedekking dakbaan' }, colours: { boeideel: [0.72, 0.54, 0.34, 0.35] } });

// --- Conservatory ---------------------------------------------------------------------------------------------------------
const [W, FALL] = ['((b - 80) / n)', '((h - 90 - hv) / d)'];
const roofAt = (y, off) => `hv + (${y} + d) * ${FALL} + ${off}`;
const slopeBar = (id, y0, y1, o0, o1, x0, l, paint) => sideways(id, [[[y0, roofAt(y0, o0)], [y1, roofAt(y1, o0)], [y1, roofAt(y1, o1)], [y0, roofAt(y0, o1)]]], x0, l, paint);
const SILL = 620;
const PLACE = `((round(n / 2 + 0.1) - 0.5 - n / 2) * ${W})`;
const GLAZED = renewed('serre', [
  box('voetplaat', ['-b / 2', 'b / 2'], ['-d', 0], [0, 80], 'stone'), box('dorpel', ['4 - b / 2', 'b / 2 - 4'], ['-d - 12', '86 - d'], [78, 96], 'alu'),
  set('stijlen', { countX: 'n + 1', stepX: '(b - 80) / n', dx: '40 - b / 2' }, box('stijl', [-40, 40], ['-d', '80 - d'], [94, 'hv + 1'], 'white'), slopeBar('spant', '2 - d', '-2', 0, 88, -30, 60, 'white'), slopeBar('deklijst', '-d - 6', '-58', 86, 98, -36, 72, 'alu')),
  box('gootregel', ['1 - b / 2', 'b / 2 - 1'], ['-d - 8', '78 - d'], ['hv - 60', 'hv + 40'], 'white'), sideways('goot', [[[-6, 74], [-6, 6], [-28, -8], [-88, -8], [-108, 8], [-108, 66], [-116, 66], [-116, 74], [-103, 74], [-103, 11], [-86, -3], [-30, -3], [-11, 9], [-11, 74]].map(([y, z]) => [`-d + ${y}`, `hv - 14 + ${z}`])], '-b / 2 - 15', 'b + 30', 'alu'), both((s, i) => box(`gootkop-${i + 1}`, s > 0 ? ['b / 2 + 14', 'b / 2 + 18'] : ['-b / 2 - 18', '-b / 2 - 14'], ['-d - 106', '-d - 10'], ['hv - 23', 'hv + 58'], 'alu')),
  spread('vakken', 'n', 'b - 80', rim('raam', [`40 - ${W} / 2`, `${W} / 2 - 40`], [94, 'hv - 58'], 38, ['12 - d', '66 - d'], 'white'), box('tussenregel', [`76 - ${W} / 2`, `${W} / 2 - 76`], ['14 - d', '64 - d'], [SILL, SILL + 60], 'white'),
    box('voorruit', [`70 - ${W} / 2`, `${W} / 2 - 70`], ['28 - d', '52 - d'], [SILL + 50, 'hv - 90'], 'glass'), box('borstpaneel', [`70 - ${W} / 2`, `${W} / 2 - 70`], ['26 - d', '54 - d'], [126, SILL + 10], 'white'), rim('borstlijst', [`110 - ${W} / 2`, `${W} / 2 - 110`], [170, SILL - 40], 14, ['20 - d', '30 - d'], 'white'),
    slopeBar('dakruit', '-d - 40', '-30', 56, 80, `28 - ${W} / 2`, `${W} - 56`, 'glass')),
  // One bay is a door.
  set('deurvak', { dx: PLACE }, rim('deur', [`46 - ${W} / 2`, `${W} / 2 - 46`], [100, 'hv - 64'], 66, ['-d - 8', '14 - d'], 'white'), panel('deurschild', [`${W} / 2 - 79`, 1080], [34, 230], 12, ['-d - 14', '-d - 6'], 'chrome'), rods('deurkruk', chain([[`${W} / 2 - 79`, '-d - 12', 1110], [`${W} / 2 - 79`, '-d - 58', 1110], [`${W} / 2 - 200`, '-d - 58', 1110]]), 19, 'chrome', 12), button('cilinder', [`${W} / 2 - 79`, '-d - 14', 1015], 9, 5, 'dark'),
    [300, 1100, 1900].map((z, i) => rods(`deurscharnier-${i + 1}`, [[[`42 - ${W} / 2`, '-d - 10', z], [`42 - ${W} / 2`, '-d - 10', z + 90]]], 18, 'chrome', 12)), box('opstap', [`20 - ${W} / 2`, `${W} / 2 - 20`], ['-d - 320', '-d - 1'], [0, 40], 'stone')),
  // The side walls: a stile in the middle, a rail and glass.
  both((s, i) => { const x = `${s} * (b / 2 - 40)`; const half = `(-d / 2)`; return [
    box(`muurstijl-${i + 1}`, span(x, 40), [-60, 0], [80, roofAt(-60, 1)], 'white'), box(`middenstijl-${i + 1}`, span(x, 34), span(half, 32), [80, roofAt('-d / 2 - 32', 1)], 'white'), box(`onderregel-${i + 1}`, span(x, 32), ['78 - d', -58], [80, 150], 'white'), box(`zijregel-${i + 1}`, span(x, 31), ['78 - d', -58], [SILL, SILL + 60], 'white'), slopeBar(`bovenregel-${i + 1}`, '78 - d', '-58', -58, 4, `${x} - 32`, 64, 'white'),
    box(`zijpaneel-${i + 1}`, span(x, 14), ['76 - d', -56], [140, SILL + 10], 'white'), sideways(`zijruit-${i + 1}`, [[['76 - d', SILL + 50], [-56, SILL + 50], [-56, roofAt(-56, -50)], ['76 - d', roofAt('76 - d', -50)]]], `${x} - 12`, 24, 'glass'),
  ]; }),
  // Against the wall: a rail with a flashing over the roof.
  box('muurregel', ['1 - b / 2', 'b / 2 - 1'], [-60, 0], ['h - 88', 'h + 40'], 'white'), sideways('loodslabbe', [[[0, 'h + 60'], [-10, 'h + 60'], [-66, 'h + 46'], [-190, `${roofAt(-190, 108)}`], [-190, `${roofAt(-190, 100)}`], [-64, `${roofAt(-64, 100)}`], [-62, 'h + 38'], [0, 'h + 38']]], '-b / 2 - 6', 'b + 12', 'grey'),
  both((s, i) => { const at2 = { dx: `${s} * (b / 2 - 40)`, dy: '-d - 58' }; return [pole(`regenpijp-${i + 1}`, 130, 'hv - 18', 60, 'alu', at2), collar(`pijpvergaarbak-${i + 1}`, 'hv - 60', 'hv - 20', 60, 10, 'alu', at2), rods(`pijpuitloop-${i + 1}`, [[[at2.dx, at2.dy, 146], [at2.dx, `${at2.dy} - 80`, 70]]], 60, 'alu', 14), [500, 1700].map((z, k) => [collar(`pijpbeugel-${2 * i + k + 1}`, z, z + 20, 60, 4, 'dark', at2), rods(`beugelarm-${2 * i + k + 1}`, [[[at2.dx, '-d - 30', z + 10], [at2.dx, '-d + 2', z + 10]]], 10, 'dark', 8)])]; }),
], { colours: { loodslabbe: [0.42, 0.43, 0.45, 0.4] } });

// --- Pergola ------------------------------------------------------------------------------------------------------------------
const STEP = '(B / (np - 1))';
const cornered = (p, c) => [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]].flatMap(([sx, sy], i) => { const a = [`${sx} * ${p} / 2`, `${sy} * (${p} / 2 - ${c})`]; const b = [`${sx} * (${p} / 2 - ${c})`, `${sy} * ${p} / 2`]; return i % 2 ? [b, a] : [a, b]; });
const knee = (id, q) => facing(id, [[[`${q} * (p / 2 - 6)`, 'h - hl - 560'], [`${q} * (p / 2 + 520)`, 'h - hl + 2'], [`${q} * (p / 2 + 400)`, 'h - hl + 2'], [`${q} * (p / 2 - 6)`, 'h - hl - 430']]], '-bs / 2', 'bs', 'pine');
const PERGOLA = renewed('pergola', [
  row('poer', square([-150, 150], [-600, -30]), { count: 2, step: 'D', x0: -150, length: 300, countX: 'np', stepX: STEP }, 'beton'),
  range(2).map((i) => [cut(`paal-${i + 1}`, square([`${i} * D - p / 2`, `${i} * D + p / 2`], [49, 'h - hl']), 'hout-douglas'), cut(`ligger-${i + 1}`, square([`${i} * D - bs / 2`, `${i} * D + bs / 2`], ['h - hl', 'h']), 'hout-douglas')]),
  set('palen', { countX: 'np', stepX: STEP, countY: 2, stepY: 'D' }, box('voetplaat', [-75, 75], [-75, 75], [-32, -22], 'zinc'), nuts('voetbout', corners(54, 54), -22, 18), pole('voetstang', -24, 44, 30, 'zinc'), box('paalplaat', ['-p / 2', 'p / 2'], ['-p / 2', 'p / 2'], [42, 50], 'zinc'), both((s, i) => box(`paalstrip-${i + 1}`, [-30, 30], s > 0 ? ['p / 2 - 2', 'p / 2 + 5'] : ['-p / 2 - 5', '2 - p / 2'], [42, 190], 'zinc')), rods('paalbout', [90, 150].map((z) => [[0, '-p / 2 - 13', z], [0, 'p / 2 + 13', z]]), 18, 'zinc', 6),
    upright('paal', [cornered('p', 8)], 49, 'h - hl - 49', 'pine'), both((s, i) => box(`balkplaat-${i + 1}`, [-45, 45], s > 0 ? ['bs / 2 - 1', 'bs / 2 + 5'] : ['-bs / 2 - 5', '1 - bs / 2'], ['h - hl', 'h - 0.35 * hl'], 'zinc')), rods('balkbout', [-24, 24].map((x) => [[x, '-bs / 2 - 14', 'h - 0.7 * hl'], [x, 'bs / 2 + 14', 'h - 0.7 * hl']]), 20, 'zinc', 6)),
  set('schoren-rechts', { countX: 'np - 1', stepX: STEP, countY: 2, stepY: 'D' }, knee('schoor-1', 1)), set('schoren-links', { countX: 'np - 1', stepX: STEP, countY: 2, stepY: 'D', dx: STEP }, knee('schoor-2', -1)),
  range(2).map((i) => facing(`ligger-${i + 1}`, [[['-o', 'h'], ['-o', 'h - 0.35 * hl'], ['0.65 * hl - o', 'h - hl'], ['B + o - 0.65 * hl', 'h - hl'], ['B + o', 'h - 0.35 * hl'], ['B + o', 'h']]], `${i} * D - bs / 2`, 'bs', 'pine')),
  row('dwarsbalk', [['-o', 'h + 0.55 * hs'], ['0.55 * hs - o', 'h'], ['D + o - 0.55 * hs', 'h'], ['D + o', 'h + 0.55 * hs'], ['D + o', 'h + hs'], ['-o', 'h + hs']], { count: 1, x0: '-bs / 2', length: 'bs', countX: 'n', stepX: 'B / (n - 1)' }, 'pine'),
  set('balkankers', { countX: 'n', stepX: 'B / (n - 1)', countY: 2, stepY: 'D' }, box('ankerlip-1', ['bs / 2 - 1', 'bs / 2 + 3'], [-22, 22], ['h - 2', 'h + 70'], 'zinc'), box('ankerlip-2', ['bs / 2', 'bs / 2 + 60'], ['-min(22, bs / 2)', 'min(22, bs / 2)'], ['h - 1', 'h + 3'], 'zinc'), rods('ankerschroef', [[['bs / 2 + 2', 0, 'h + 30'], ['bs / 2 + 7', 0, 'h + 30']], [['bs / 2 + 2', 0, 'h + 54'], ['bs / 2 + 7', 0, 'h + 54']]], 11, 'steel', 8)),
], { made: { 'hout-douglas': 'paal ligger dwarsbalk schoor' }, colours: { paal: [0.74, 0.52, 0.34, 0.3], ligger: [0.74, 0.52, 0.34, 0.3], dwarsbalk: [0.78, 0.57, 0.38, 0.3], schoor: [0.7, 0.48, 0.31, 0.3] } });

// --- Garden shed ------------------------------------------------------------------------------------------------------------------
const [NB, SB, EAVE] = ['round((0.8 * h - 60) / 140)', '((0.8 * h - 60) / round((0.8 * h - 60) / 140))', '(b / 2 + 180)'];
const RISE = '((0.2 * h - 40) / (b / 2))';
/** A place on the roof: t from the ridge to the eaves, on the side s, `off` above the underside. */
const slate = (s, t, off) => [`${s} * ${t} * ${EAVE}`, `h - 40 - ${t} * ${EAVE} * ${RISE} + ${off}`];
const onRoof = (id, s, [t0, t1], [a0, a1], [b0, b1], y0, l, paint) => facing(id, [[slate(s, t0, a0), slate(s, t1, b0), slate(s, t1, b1), slate(s, t0, a1)]], y0, l, paint);
const board = (face, back, e) => [[back, 1], [`${face} + ${e} * 7`, 1], [face, 8], [face, `${SB} - 7`], [`${face} + ${e} * 7`, `${SB}`], [back, `${SB}`]];
const [LEFT, LEAF] = ['(-0.12 * b)', 430];
const SHED = renewed('tuinhuis', [
  box('vloer', ['10 - b / 2', 'b / 2 - 10'], ['10 - d', -10], [44, 62], 'pine'), set('vloerbalken', { countY: 'round(d / 500) + 1', stepY: '(d - 90) / round(d / 500)', dy: '45 - d' }, box('vloerbalk', ['4 - b / 2', 'b / 2 - 4'], [-35, 35], [0, 46], 'dark')),
  box('wanden', ['26 - b / 2', 'b / 2 - 26'], ['26 - d', -26], [60, '0.8 * h'], 'walnut'),
  set('delen', { countZ: NB, stepZ: SB, dz: 60 }, sideways('wanddeel-1', [board('8 - d', '30 - d', 1)], '40 - b / 2', 'b - 80', 'oak'), sideways('wanddeel-2', [board('-8', '-30', -1)], '40 - b / 2', 'b - 80', 'oak'), both((s, i) => facing(`wanddeel-${i + 3}`, [board(`${s} * (b / 2 - 8)`, `${s} * (b / 2 - 30)`, -s)], '40 - d', 'd - 80', 'oak'))),
  both((s, i) => both((q, k) => box(`hoekstijl-${2 * i + k + 1}`, s > 0 ? ['b / 2 - 70', 'b / 2'] : ['-b / 2', '70 - b / 2'], q > 0 ? [-70, 0] : ['-d', '70 - d'], [58, '0.8 * h + 2'], 'pine'))),
  facing('topgevel', [[['26 - b / 2', '0.8 * h - 2'], ['b / 2 - 26', '0.8 * h - 2'], [0, 'h - 46']]], '26 - d', 'd - 52', 'walnut'),
  range(4).map((i) => both((q, k) => { const at3 = (f) => [`${1 - f} * (b / 2 - 10)`, `0.8 * h + ${f} * (0.2 * h - 44)`]; const [[x0, z0], [x1, z1]] = [at3(i / 4), at3(i === 3 ? 0.985 : (i + 1) / 4)]; return facing(`geveldeel-${2 * i + k + 1}`, [[[`-${x0}`, `${z0} + 3`], [x0, `${z0} + 3`], [x1, `${z1} - 3`], [`-${x1}`, `${z1} - 3`]]], q > 0 ? -28 : '8 - d', 20, 'oak'); })),
  // The roof: purlins, boarding, lapped shingles, barge boards and a ridge.
  box('nokgording', [-32, 32], ['-d - 190', 190], ['h - 190', 'h - 62'], 'pine'), both((s, i) => [onRoof(`dakbeschot-${i + 1}`, s, [0, 1], [0, 18], [0, 18], '-d - 196', 'd + 392', 'pine'), range(8).map((k) => onRoof(`dakleer-${8 * i + k + 1}`, s, [k / 8, (k + 1) / 8 + 0.012], [17, 23], [23, 33], '-d - 200', 'd + 400', 'dark')),
    both((q, k) => onRoof(`windveer-${2 * i + k + 1}`, s, [0, 1], [-92, 16], [-92, 16], q > 0 ? 180 : '-d - 198', 18, 'pine')), box(`druiplijst-${i + 1}`, s > 0 ? [`${EAVE} - 22`, `${EAVE} - 2`] : [`2 - ${EAVE}`, `22 - ${EAVE}`], ['-d - 180', 180], [slate(1, 1, -70)[1], slate(1, 1, 2)[1]], 'pine')]),
  facing('nokvorst', [[[0, 'h'], ['110', `h - 110 * ${RISE}`], ['110', `h - 9 - 110 * ${RISE}`], [0, 'h - 9'], ['-110', `h - 9 - 110 * ${RISE}`], ['-110', `h - 110 * ${RISE}`]]], '-d - 203', 'd + 406', 'dark'),
  // Double door of upright boards with strap hinges.
  rim('deurkozijn', [`${LEFT} - ${LEAF + 62}`, `${LEFT} + ${LEAF + 62}`], [62, '0.76 * h + 58'], 58, ['-d - 24', '28 - d'], 'pine'), box('deurnaad', [`${LEFT} - ${LEAF + 5}`, `${LEFT} + ${LEAF + 5}`], ['-d - 1', '28 - d'], [119, '0.76 * h + 1'], 'black'),
  both((s, i) => { const x = `${LEFT} + ${s * (LEAF / 2 + 2)}`; const w = LEAF - 4; return [
    set(`deurplanken-${i + 1}`, { countX: 4, stepX: w / 4, dx: `${x} - ${w * 0.375}` }, upright(`deurplank-${i + 1}`, [[[-w / 8, 0], [-w / 8, -14], [5 - w / 8, -19], [w / 8 - 5, -19], [w / 8, -14], [w / 8, 0]].map(([u, v]) => [u, `-d + ${v + 4}`])], 124, '0.76 * h - 128', 'pine')),
    ['0.76 * h - 200', 190].map((z, k) => [box(`gehengband-${2 * i + k + 1}`, s > 0 ? [`${LEFT} + 110`, `${LEFT} + ${LEAF + 30}`] : [`${LEFT} - ${LEAF + 30}`, `${LEFT} - 110`], ['-d - 27', '-d - 12'], [z, `${z} + 42`], 'black'), rods(`gehengpen-${2 * i + k + 1}`, [[[`${LEFT} + ${s * (LEAF + 14)}`, '-d - 30', `${z} - 12`], [`${LEFT} + ${s * (LEAF + 14)}`, '-d - 30', `${z} + 54`]]], 20, 'black', 12), heads(`gehengbout-${2 * i + k + 1}`, [150, 260, 370].map((u) => [`${LEFT} + ${s * u}`, `${z} + 21`]), '-d - 27', 15, 'black')]),
    rim(`deurraam-${i + 1}`, [`${x} - 130`, `${x} + 130`], ['0.46 * h', '0.66 * h'], 26, ['-d - 26', '-d - 8'], 'white'), box(`deurruit-${i + 1}`, span(x, 110), ['-d - 18', '-d - 10'], ['0.46 * h + 20', '0.66 * h - 20'], 'pane'), box(`deurroede-${2 * i + 1}`, span(x, 8), ['-d - 23', '-d - 10'], ['0.46 * h + 20', '0.66 * h - 20'], 'white'), box(`deurroede-${2 * i + 2}`, span(x, 110), ['-d - 22.5', '-d - 10'], ['0.56 * h - 8', '0.56 * h + 8'], 'white'),
  ]; }),
  box('aanslaglat', [`${LEFT} - 22`, `${LEFT} + 22`], ['-d - 25', '-d - 10'], [126, '0.76 * h - 4'], 'pine'), panel('slotplaat', [`${LEFT} + 62`, '0.39 * h'], [38, 170], 10, ['-d - 20', '-d - 10'], 'black'), rods('deurkruk', chain([[`${LEFT} + 62`, '-d - 18', '0.39 * h + 30'], [`${LEFT} + 62`, '-d - 62', '0.39 * h + 30'], [`${LEFT} + 172`, '-d - 62', '0.39 * h + 30']]), 17, 'black', 12), box('drempel', [`${LEFT} - ${LEAF + 70}`, `${LEFT} + ${LEAF + 70}`], ['-d - 45', '10 - d'], [46, 66], 'dark'),
  // The window in the side wall.
  box('raam', ['b / 2 - 12', 'b / 2 + 6'], ['25 - 0.65 * d', '-0.35 * d - 25'], ['0.42 * h + 25', '0.66 * h - 25'], 'pane'), sideRim('raamkozijn', ['-0.65 * d', '-0.35 * d'], ['0.42 * h', '0.66 * h'], 52, ['b / 2 - 12', 'b / 2 + 25'], 'white'), box('raamroede-1', ['b / 2 - 10', 'b / 2 + 16'], ['-0.5 * d - 12', '12 - 0.5 * d'], ['0.42 * h + 48', '0.66 * h - 48'], 'white'), box('raamroede-2', ['b / 2 - 10', 'b / 2 + 15'], ['48 - 0.65 * d', '-0.35 * d - 48'], ['0.54 * h - 12', '0.54 * h + 12'], 'white'),
  facing('raamdorpel', [[['b / 2 - 10', '0.42 * h + 4'], ['b / 2 + 58', '0.42 * h - 10'], ['b / 2 + 58', '0.42 * h - 30'], ['b / 2 - 10', '0.42 * h - 30']]], '-0.65 * d - 30', '0.3 * d + 60', 'pine'),
], { made: { staal: 'gehengband gehengpen gehengbout slotplaat deurkruk', bitumen: 'dakleer nokvorst' }, colours: { wanddeel: [0.7, 0.51, 0.31, 0.3], geveldeel: [0.7, 0.51, 0.31, 0.3], dakleer: [0.2, 0.21, 0.23, 0.1], nokvorst: [0.24, 0.25, 0.27, 0.1], dakbeschot: [0.8, 0.63, 0.41, 0.3] } });

// --- Concrete parapet of a bridge ------------------------------------------------------------------------------------------------------
const [EL, NE, CL, NC] = ['(L / round(L / 2000 + 0.01))', 'round(L / 2000 + 0.01)', '(L / round(L / 1000))', 'round(L / 1000)'];
const COPING = [['-b / 2 - 40', 'h - 120'], ['-b / 2 - 25', 'h - 120'], ['-b / 2 - 25', 'h - 110'], ['-b / 2 - 15', 'h - 110'], ['-b / 2 - 15', 'h - 120'], ['b / 2 + 15', 'h - 120'], ['b / 2 + 15', 'h - 110'], ['b / 2 + 25', 'h - 110'], ['b / 2 + 25', 'h - 120'], ['b / 2 + 40', 'h - 120'], ['b / 2 + 40', 'h - 46'], ['b / 2 + 34', 'h - 38'], [0, 'h'], ['-b / 2 - 34', 'h - 38'], ['-b / 2 - 40', 'h - 46']];
/** Parts of the model only; the section has regions of its own. */
const modelled = (parts) => parts.flat(9).map((n) => (n.type === 'piece@1' ? { ...n, inputs: [...n.inputs, { name: 'model', expression: '1 > 0' }] } : n));
const PARAPET = renewed('brugleuning-beton', [
  node('borstwering-snede', 'region', { loops: [['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h - 120'], ['-b / 2', 'h - 120']] }, { material: 'beton-prefab' }), node('deksteen-snede', 'region', { loops: COPING }, { material: 'beton-prefab' }),
  modelled(sideways('voeg', [square(['30 - b / 2', 'b / 2 - 30'], [2, 'h - 60'])], 40, 'L - 80', 'rubber')), modelled(sideways('mortelbed', [square(['8 - b / 2', 'b / 2 - 8'], [0, 16])], 0, 'L', 'stone')),
  set('elementen', { countX: NE, stepX: EL }, modelled(sideways('borstwering', [square(['24 - b / 2', 'b / 2 - 24'], [14, 'h - 114'])], 5, `${EL} - 10`, 'beton-prefab')),
    both((s, i) => { const y = s > 0 ? ['b / 2 - 25', 'b / 2'] : ['-b / 2', '25 - b / 2']; const [x0, x1] = [5, `${EL} - 5`]; return [
      modelled(facing(`omranding-${i + 1}`, [[[`${x0} + 8`, 14], [`${x1} - 8`, 14], [x1, 22], [x1, 'h - 114'], [x0, 'h - 114'], [x0, 22]], moved(rounded(`${EL} - 230`, 'h - 380', 30), `${EL} / 2`, '(h - 100) / 2 + 20')], y[0], 25, 'beton-prefab')),
    ]; })),
  set('dekstenen', { countX: NC, stepX: CL }, modelled(sideways('deksteen', [COPING], 3, `${CL} - 6`, 'beton-prefab'))), modelled(sideways('dekvoeg', [[['-b / 2 - 28', 'h - 108'], ['b / 2 + 28', 'h - 108'], ['b / 2 + 28', 'h - 44'], [0, 'h - 9'], ['-b / 2 - 28', 'h - 44']]], 40, 'L - 80', 'stone')),
]);

// --- Portable toilet -------------------------------------------------------------------------------------------------------------------------
const [TOP, FT] = ['(0.9 * h)', '(20 - l / 2)'];
const TOILET = renewed('toiletcabine-mobiel', [
  range(3).map((i) => sideways(`slede-${i + 1}`, [[['-l / 2', 45], ['40 - l / 2', 0], ['l / 2 - 40', 0], ['l / 2', 45], ['l / 2', 102], ['-l / 2', 102]]], `${i - 1} * (b / 2 - 60) - 60`, 120, 'dark')), box('bodem', ['4 - b / 2', 'b / 2 - 4'], ['4 - l / 2', 'l / 2 - 4'], [100, 142], 'dark'), box('drempel', ['-0.34 * b', '0.34 * b'], ['-l / 2 - 10', '30 - l / 2'], [128, 156], 'pale'),
  box('romp', ['45 - b / 2', 'b / 2 - 45'], [`${FT} + 25`, 'l / 2 - 45'], [140, `${TOP} + 5`], 'blue'), both((s, i) => both((q, k) => upright(`hoekprofiel-${2 * i + k + 1}`, [moved(rounded(100, 100, 32), `${s} * (b / 2 - 65)`, q > 0 ? 'l / 2 - 65' : `${FT} + 50`)], 140, `${TOP} - 138`, 'blue'))),
  // Moulded ribs on the back and the sides.
  spread('achterribben', 7, 'b - 250', upright('ribbe-1', [[[-34, 'l / 2 - 47'], [34, 'l / 2 - 47'], [22, 'l / 2 - 28'], [-22, 'l / 2 - 28']]], 230, '0.72 * h - 230', 'blue')), set('zijribben', { countY: 7, stepY: '(l - 250) / 7', dy: '(l - 250) / 14 - (l - 250) / 2' }, both((s, i) => upright(`ribbe-${i + 2}`, [[[`${s} * (b / 2 - 47)`, -34], [`${s} * (b / 2 - 47)`, 34], [`${s} * (b / 2 - 28)`, 22], [`${s} * (b / 2 - 28)`, -22]]], 230, '0.72 * h - 230', 'blue'))),
  both((s, i) => [sideRim(`luchtrooster-${i + 1}`, ['-0.3 * l', '0.3 * l'], ['0.77 * h', '0.85 * h'], 14, s > 0 ? ['b / 2 - 47', 'b / 2 - 30'] : ['30 - b / 2', '47 - b / 2'], 'dark'), set(`luchtlamellen-${i + 1}`, { countZ: 5, stepZ: '(0.08 * h - 40) / 4', dz: '0.77 * h + 14' }, box(`luchtlamel-${i + 1}`, s > 0 ? ['b / 2 - 47', 'b / 2 - 34'] : ['34 - b / 2', '47 - b / 2'], ['-0.29 * l', '0.29 * l'], [0, 12], 'dark'))]),
  loft('dakrand', [ring(`${TOP} - 12`, 'l / 2 - 4', '4 - l / 2', 'b - 8', 16), ring(`${TOP} - 4`, 'l / 2', '-l / 2', 'b', 16), ring(`${TOP} + 28`, 'l / 2', '-l / 2', 'b', 16), ring(`${TOP} + 36`, 'l / 2 - 8', '8 - l / 2', 'b - 16', 16)], 'white'),
  loft('dak', [ring(`${TOP} + 30`, 'l / 2 - 30', '30 - l / 2', 'b - 60', 12), ring('0.955 * h', 'l / 2 - 60', '60 - l / 2', 'b - 120', 10), ring('0.985 * h', 'l / 2 - 150', '150 - l / 2', 'b - 300', 7), ring('h', 'l / 2 - 290', '290 - l / 2', 'b - 580', 5)], 'cream'),
  // The door in its frame.
  rim('deurkozijn', ['-0.38 * b', '0.38 * b'], [140, '0.86 * h'], 34, [`${FT} - 14`, `${FT} + 30`], 'white'), box('deurnaad', ['30 - 0.38 * b', '0.38 * b - 30'], [`${FT} + 6`, `${FT} + 30`], [170, '0.86 * h - 30'], 'black'), panel('deur', [0, '0.43 * h + 70'], ['0.76 * b - 78', '0.86 * h - 218'], 24, [`${FT} - 6`, `${FT} + 10`], 'navy'),
  [[0.24, 0.3], [0.58, 0.19]].map(([z, k], i) => facing(`deurveld-${i + 1}`, [rounded('0.76 * b - 220', `${k} * h`, 40), rounded('0.76 * b - 250', `${k} * h - 30`, 28)].map((l) => moved(l, 0, `${z} * h + 20`)), `${FT} - 12`, 9, 'navy')),
  set('deurrooster', { countZ: 5, stepZ: 22, dz: '0.75 * h' }, sideways('rooster', [[[`${FT} - 4`, 0], [`${FT} - 15`, 0], [`${FT} - 15`, 3], [`${FT} - 4`, 14]]], '-0.24 * b', '0.48 * b', 'dark')), range(4).map((i) => rods(`scharnier-${i + 1}`, [[['30 - 0.38 * b', `${FT} - 12`, `${0.14 + 0.2 * i} * h`], ['30 - 0.38 * b', `${FT} - 12`, `${0.14 + 0.2 * i} * h + 90`]]], 18, 'dark', 12)),
  panel('slot', ['0.38 * b - 82', 1080], [52, 190], 16, [`${FT} - 16`, `${FT} - 4`], 'black'), bar('greep', [[-14, -60], [-52, -60], [-52, 60], [-14, 60]], 18, 'chrome', { out: true, r: 14, dx: '0.38 * b - 82', dy: FT, dz: 1050 }), facing('slotstand-1', [[[0, -14], [14, -8], [14, 8], [0, 14]].map(([x, z]) => [`0.38 * b - 82 + ${x}`, 1152 + z])], `${FT} - 18`, 4, 'red'), facing('slotstand-2', [[[0, -14], [-14, -8], [-14, 8], [0, 14]].map(([x, z]) => [`0.38 * b - 82 + ${x}`, 1152 + z])], `${FT} - 18`, 4, 'green'),
  // Pictograms of a man and a woman.
  panel('bordje', [0, '0.58 * h + 20'], [210, 170], 14, [`${FT} - 9`, `${FT} - 4`], 'white'), both((s, i) => button(`figuurhoofd-${i + 1}`, [s * 48, `${FT} - 9`, '0.58 * h + 78'], 13, 2, 'navy', 0.4)), facing('figuur-1', [[[-20, 40], [20, 40], [20, -10], [12, -10], [12, -64], [2, -64], [2, -16], [-2, -16], [-2, -64], [-12, -64], [-12, -10], [-20, -10]].map(([x, z]) => [x - 48, `0.58 * h + ${20 + z}`])], `${FT} - 11`, 4, 'navy'), facing('figuur-2', [[[-12, 40], [12, 40], [30, -26], [13, -26], [13, -64], [3, -64], [3, -26], [-3, -26], [-3, -64], [-13, -64], [-13, -26], [-30, -26]].map(([x, z]) => [x + 48, `0.58 * h + ${20 + z}`])], `${FT} - 11`, 4, 'navy'),
  pole('ontluchting', '0.88 * h', 'h + 40', 90, 'grey', { dx: '0.36 * b', dy: '0.36 * l' }), collar('ontluchtingmof', `${TOP} + 20`, `${TOP} + 60`, 90, 8, 'dark', { dx: '0.36 * b', dy: '0.36 * l' }), post('ontluchtingkap', [['h + 30', 0], ['h + 30', 62], ['h + 42', 62], ['h + 60', 20], ['h + 60', 0]], 'grey', { dx: '0.36 * b', dy: '0.36 * l' }),
], { colours: { dak: [0.92, 0.94, 0.95, 0.6], ribbe: [0.12, 0.31, 0.56, 0.55] } });

// --- Stair gate -----------------------------------------------------------------------------------------------------------------------------------
const [NG, Y] = ['round((b - 180) / 68)', -17];
const GATE = renewed('traphekje', [
  bar('raamwerk', [['42 - b / 2', 'h - 6'], ['42 - b / 2', 41], ['b / 2 - 42', 41], ['b / 2 - 42', 'h - 6']], 22, 'white', { r: 26, dy: Y }), both((s, i) => post(`raamdop-${i + 1}`, [['h - 7', 0], ['h - 7', 12], ['h - 2', 12], ['h', 8], ['h', 0]], 'grey', { dx: `${s} * (b / 2 - 42)`, dy: Y })),
  both((s, i) => [58, 'h - 45'].map((z, k) => { const n = 2 * i + k + 1; const X = (v) => `${s} * (b / 2 - ${v})`; return [rods(`draadstang-${n}`, [[[X(50), Y, z], [X(5), Y, z]]], 9, 'zinc', 10), rods(`stelwiel-${n}`, [[[X(27), Y, z], [X(18), Y, z]]], 34, 'grey', 14), rods(`drukvoet-${n}`, [[[X(8), Y, z], [X(0), Y, z]]], 38, 'rubber', 20)]; })),
  facing('hek', [rounded('b - 124', 'h - 78', 22), rounded('b - 164', 'h - 118', 6)].map((l) => moved(l, 0, '(h + 66) / 2')), Y - 9, 18, 'white'), spread('spijlen', NG, 'b - 164', pole('spijl', 84, 'h - 24', 10, 'white', { dy: Y })),
  [130, 'h - 130'].map((z, i) => [rods(`scharnier-${i + 1}`, [[['58 - b / 2', Y, `${z} - 22`], ['58 - b / 2', Y, `${z} + 22`]]], 16, 'grey', 14), box(`scharnierlip-${i + 1}`, ['36 - b / 2', '70 - b / 2'], [Y - 4, Y + 4], [`${z} - 12`, `${z} + 12`], 'grey')]),
  // The latch: a housing on the gate, a slide to press and a lip that reaches the frame.
  loft('slot', [ring('h - 40', 0, -34, 78, 6, 6, 'b / 2 - 86'), ring('h - 34', 1, -35, 82, 6, 6, 'b / 2 - 86'), ring('h + 14', 1, -35, 82, 6, 6, 'b / 2 - 86'), ring('h + 22', -4, -30, 72, 5, 5, 'b / 2 - 86')], 'dark'), soft('schuif', 40, [-9, -25], ['h + 20', 'h + 30'], 'red', { n: 5, e: 2, x: 'b / 2 - 92' }), box('slotlip', ['b / 2 - 52', 'b / 2 - 30'], [Y - 7, Y + 7], ['h - 24', 'h - 8'], 'grey'),
  box('dremplip', ['b / 2 - 74', 'b / 2 - 56'], [Y - 13, Y + 13], [30, 78], 'grey'), rods('drempelstrook', [['-b / 2 + 80', 'b / 2 - 80']].map(([a, b2]) => [[a, Y, 31], [b2, Y, 31]]), 6, 'yellow', 6),
], { made: { staal: 'raamwerk hek spijl scharnier scharnierlip slotlip dremplip' } });

export const FAMILIES = tidy([LETTERBOX, BOARD, BASKET, STOP, METER, CABINET, SWING, CABIN, CARPORT, GLAZED, PERGOLA, SHED, PARAPET, TOILET, GATE]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-renew-outdoor.mjs')) writeFamilies(FAMILIES);
