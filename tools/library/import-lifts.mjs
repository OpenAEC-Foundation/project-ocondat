// Makes what lifts people and goods on a building site: scissor and boom lifts, a transport
// platform and a passenger and goods hoist, and the lorries that supply the site.
// The main sizes were read from data sheets of makers; the shape between those sizes is our own.
//   node tools/library/import-lifts.mjs
import { T, free, size, type, writeFamilies } from './import-library-parts.mjs';
import { PROXY, READ, mass, turned } from './import-cranes.mjs';
import { across, axles, block, both, disc, lattice, line, lorryCab, on, painted, plan, pose, ram, ringed, rods, round, side, wheel } from './machines.mjs';

const NOTE = 'De hoofdmaten zijn overgenomen; de vorm ertussen is een eigen, algemene vorm.';
const source = (name, url, use = 'De hoofdmaten en het bereik') => ({ name, url, consulted: READ, use });
const worked = (name, symbol, nl, en, more = {}) => size(name, symbol, nl, en, { role: 'computed', ...more });
const make = ({ parts, id, name, text, parameters, formulas = [], types, note = NOTE, sources, preview = types[0].id }) => { const { nodes, colours } = painted(...parts); return { id, name, text, folder: 'terrein', category: 'site', lod: 350, preview, material: 'staal', classification: PROXY, parameters, formulas, nodes, colours, types, note, sources }; };
/** Two rails round a floor from x0 to x1 and y0 to y1, on posts; `open` leaves one end out. */
function rails(id, [x0, x1], [y0, y1], z, h, d, paint, { open = '', posts = 3 } = {}) {
  const sides = [[[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]], ...(open === 'x0' ? [] : [[[x0, y0], [x0, y1]]]), ...(open === 'x1' ? [] : [[[x1, y0], [x1, y1]]])];
  const middle = Array.from({ length: posts }, (_, i) => `(${x0}) + ${i / (posts - 1)} * ((${x1}) - (${x0}))`);
  return rods(id, [...sides.flatMap(([a, b]) => [h, 0.55 * h].map((v) => [[...a, `(${z}) + ${v}`], [...b, `(${z}) + ${v}`]])), ...middle.flatMap((x) => [y0, y1].map((y) => [[x, y, z], [x, y, `(${z}) + ${h}`]]))], d, paint);
}
/** Yellow and black stripes on a beam along y. */
const hazard = (id, x, w, z, h) => Array.from({ length: 6 }, (_, i) => across(`${id}-${i + 1}`, [[-w / 2 + (i * w) / 6 + 10, z], [-w / 2 + (i * w) / 6 + 10 + w / 13, z], [-w / 2 + (i * w) / 6 + 40 + w / 13, z + h], [-w / 2 + (i * w) / 6 + 40, z + h]], x, x + 4, 'yellow'));

// --- Scissor lift --------------------------------------------------------------------------------
const scissor = (() => {
  const n = 5;
  const [La, base, thick] = [1990, 640, 150];
  const s = `((hp - ${base + thick}) / ${n})`;
  const x0 = -990;
  const far = `(${x0} + sqrt(${La * La} - ${s} * ${s}))`;
  const level = (i) => `${base} + ${i} * ${s}`;
  const mid = `(${x0} + ${far}) / 2`;
  const [yo, yi] = ['(b / 2 - 150)', '(b / 2 - 215)'];
  const stages = Array.from({ length: n }, (_, i) => i);
  const arms = (id, y, rise) => rods(id, stages.flatMap((i) => both((k) => [[x0, `${k} * ${y}`, level(rise(i) ? i : i + 1)], [far, `${k} * ${y}`, level(rise(i) ? i + 1 : i)]])), 62, 'grey', 4);
  const parts = [
    // Chassis with a box of batteries on one side and of hydraulics on the other.
    side('chassis', [['0.5 * l - 60', 190], ['0.5 * l - 60', 560], ['60 - 0.5 * l', 560], ['60 - 0.5 * l', 190]], '250 - b / 2', 'b / 2 - 250', 'dark'),
    both((k, i) => [side(`zijkast-${i + 1}`, [[-560, 150, 40], [560, 150, 40], [560, 560, 30], [-560, 560, 30]], k > 0 ? 'b / 2 - 250' : '30 - b / 2', k > 0 ? 'b / 2 - 30' : '250 - b / 2', 'blue'), rods(`zijkast-naad-${i + 1}`, ringed([-500, `${k} * (b / 2 - 29)`, 200], [500, `${k} * (b / 2 - 29)`, 200], [500, `${k} * (b / 2 - 29)`, 510], [-500, `${k} * (b / 2 - 29)`, 510]).concat([[[-60, `${k} * (b / 2 - 26)`, 440], [60, `${k} * (b / 2 - 26)`, 440]]]), 10, 'dark'),
      rods(`kuilbeveiliging-${i + 1}`, [[[-560, `${k} * (b / 2 - 90)`, 105], [560, `${k} * (b / 2 - 90)`, 105]]], 60, 'grey', 4)]),
    both((k, i) => block(`bumper-${i + 1}`, [`${k} * (0.5 * l - 30) - 30`, `${k} * (0.5 * l - 30) + 30`], ['30 - b / 2', 'b / 2 - 30'], [390, 545], 'blue')),
    rods('trap', both((k) => [['0.5 * l + 24', k * 190, 210], ['0.5 * l + 24', k * 190, 560]]).concat([260, 480].map((z) => [['0.5 * l + 24', -190, z], ['0.5 * l + 24', 190, z]])), 30, 'dark'),
    pose('wielen-links', { dy: 'b / 2 - 63', dz: 190 }, undefined, [[925, 0], [-925, 0]]), on('wielen-links', wheel('wiel-l', 380, 125, { tread: 0, nuts: 5, paint: 'light', rim: 0.6 })),
    pose('wielen-rechts', { dy: '63 - b / 2', dz: 190, swing: 180 }, undefined, [[925, 0], [-925, 0]].map(([x]) => [-x, 0])), on('wielen-rechts', wheel('wiel-r', 380, 125, { tread: 0, nuts: 5, paint: 'light', rim: 0.6 })),
    // The arms: five pairs of crossed tubes on each side, with pins and the lifting cylinders.
    arms('schaar-buiten', yo, (i) => i % 2 === 0), arms('schaar-binnen', yi, (i) => i % 2 === 1),
    rods('schaar-as', [...stages.concat(n).flatMap((i) => [[x0], [far]].map(([x]) => [[x, `-(b / 2 - 105)`, level(i)], [x, 'b / 2 - 105', level(i)]])), ...stages.map((i) => [[mid, '-(b / 2 - 110)', `${base} + ${i + 0.5} * ${s}`], [mid, 'b / 2 - 110', `${base} + ${i + 0.5} * ${s}`]])], 46, 'light'),
    ram('cilinder', [`${x0} + 0.72 * (${far} - (${x0}))`, 0, `${base} + 0.28 * ${s}`], [`${x0} + 0.3 * (${far} - (${x0}))`, 0, `${base} + 2.7 * ${s}`], 130, { paint: 'dark' }),
    rods('cilinder-steun', [[[`${x0} + 0.72 * (${far} - (${x0}))`, '-(b / 2 - 220)', `${base} + 0.28 * ${s}`], [`${x0} + 0.72 * (${far} - (${x0}))`, 'b / 2 - 220', `${base} + 0.28 * ${s}`]], [[`${x0} + 0.3 * (${far} - (${x0}))`, '-(b / 2 - 220)', `${base} + 2.7 * ${s}`], [`${x0} + 0.3 * (${far} - (${x0}))`, 'b / 2 - 220', `${base} + 2.7 * ${s}`]]], 60, 'dark', 4),
    // Platform with a deck that slides out.
    pose('platform', { dz: 'hp' }),
    on('platform', block('platformvloer', [-1130, 1130], ['40 - b / 2', 'b / 2 - 40'], [-45, 0], 'light'), rods('platformrand', both((k) => [[-1130, `${k} * (b / 2 - 30)`, -75], [1130, `${k} * (b / 2 - 30)`, -75]]), 90, 'blue', 4),
      rods('vloerprofiel', Array.from({ length: 14 }, (_, i) => [[-1040 + i * 160, '80 - b / 2', 0], [-1040 + i * 160, 'b / 2 - 80', 0]]), 10, 'grey', 4),
      rails('leuning', [-1115, 1115], ['35 - b / 2', 'b / 2 - 35'], 0, 1100, 38, 'grey', { open: 'x1', posts: 4 }),
      both((k, i) => block(`kantplank-${i + 1}`, [-1120, 1120], [`${k} * (b / 2 - 35) - 8`, `${k} * (b / 2 - 35) + 8`], [0, 150], 'blue')), block('kantplank-3', [-1128, -1112], ['40 - b / 2', 'b / 2 - 40'], [0, 150], 'blue')),
    pose('uitschuif', { dx: 'x', dz: 'hp' }),
    on('uitschuif', block('schuifvloer', [-980, 1130], ['110 - b / 2', 'b / 2 - 110'], [4, 30], 'light'), rails('schuifleuning', [150, 1115], ['85 - b / 2', 'b / 2 - 85'], 0, 1060, 34, 'blue', { open: 'x0', posts: 3 }), block('kantplank-4', [1112, 1128], ['85 - b / 2', 'b / 2 - 85'], [30, 170], 'blue'),
      side('bediening', [[700, 820, 20], [900, 820, 20], [900, 1010, 20], [760, 1060, 20], [700, 1000, 20]], 'b / 2 - 330', 'b / 2 - 100', 'dark'), disc('noodstop', 'z', 40, 1040, 1075, 'signal', [790, 'b / 2 - 270', -10]), rods('joystick', [[[820, 'b / 2 - 170', 1010], [820, 'b / 2 - 170', 1110]]], 26, 'dark'), rods('kabel', line([800, 'b / 2 - 100', 850], [800, 'b / 2 - 90', 60]), 22, 'hose')),
    disc('zwaailicht', 'z', 90, 560, 640, 'amber', ['-0.5 * l + 120', 'b / 2 - 330', 0], 12),
  ];
  const kinds = [['GS-2632', 2440, 810, 7960, 1230, 227], ['GS-2046', 2410, 1170, 6100, 1040, 544], ['GS-2646', 2410, 1170, 7800, 1160, 454], ['GS-3246', 2410, 1170, 9750, 1290, 318]];
  return make({
    id: 'schaarhoogwerker', name: ['Schaarhoogwerker', 'Scissor lift'], text: ['Elektrische schaarhoogwerker met een uitschuifbaar platform; stel de platformhoogte in.', 'Electric scissor lift with a platform that slides out; set the platform height.'], parts,
    parameters: [size('l', 'l', 'Lengte onderstel', 'Chassis length'), size('b', 'b', 'Breedte', 'Width'), size('hm', 'h_max', 'Grootste platformhoogte', 'Largest platform height'), size('hi', 'h_min', 'Platformhoogte ingeklapt', 'Platform height, lowered'), mass('mq', 'Q', 'Hefvermogen', 'Capacity'),
      { ...free('hp', 'h_p', 'Platformhoogte', 'Platform height', 4500, 1290), maximum: 9750 }, { ...free('x', 'x', 'Platform uitgeschoven', 'Platform extended', 600, 0), minimum: 0, maximum: 914 }, worked('Hw', 'H_w', 'Werkhoogte', 'Working height'), worked('rest', 'h_r', 'Nog te heffen', 'Lift left', { minimum: 0 })],
    formulas: [{ parameter: 'Hw', expression: 'hp + 2000' }, { parameter: 'rest', expression: 'hm - hp' }],
    types: kinds.map(([model, l, b, hm, hi, q]) => type(`Schaarhoogwerker ${(hm / 1000).toFixed(1).replace('.', ',')} m, ${b} breed`, `Scissor lift ${(hm / 1000).toFixed(1)} m, ${b} wide`, { l, b, hm, hi, mq: q }, [model, 'schaarlift', 'hoogwerker', 'werkplatform'], `h${hm}b${b}`)), preview: 'h7800b1170',
    sources: [source('Genie, datablad GS-2046, GS-2646 en GS-3246', 'https://www.colle.eu/media/12855/genie-gs3246_eng.pdf'), source('Genie, datablad GS-2632 en GS-2646', 'https://www.afi-rentals.co.uk/pdf/specifications/afi-resale/new/scissor-lifts/genie/GSSPEC_GS2632_GS2646_EN-GB_LR.pdf')],
    note: `${NOTE} De werkhoogte is de platformhoogte plus 2,0 m. Het aantal scharen is voor elke maat gelijk getekend.`,
  });
})();

// --- Articulated boom lift ---------------------------------------------------------------------------
const boomLift = (() => {
  const [Lr, zA, xA] = [2850, 1330, 250];
  const top = `(${zA + 330} + ${2 * Lr} * sin(a))`;
  const tip = [`(${xA} + lt * cos(w))`, `(${top} + lt * sin(w))`];
  const cage = [`(${tip[0]} + 1520 * cos(j))`, `(${tip[1]} + 1520 * sin(j))`];
  const parts = [
    side('chassis', [[-1180, 480, 60], [1180, 480, 60], [1260, 640, 60], [1180, 860, 60], [-1180, 860, 60], [-1260, 640, 60]], -560, 560, 'dark'),
    both((s, i) => block(`aslijf-${i + 1}`, [s * 1015 - 130, s * 1015 + 130], [-760, 760], [330, 560], 'dark', 40)),
    axles('wiel', [1015, -1015], 1980, 810, 310, { tread: 26, nuts: 8, rim: 0.55, paint: 'light' }),
    round('draaikrans', 'z', [[860, 0], [960, 0], [960, 420], [860, 420]], 'grey'),
    pose('boven', { swing: 's' }),
    on('boven',
      side('draaitafel', [[-1180, 960, 60], [1050, 960, 60], [1050, 1080, 40], [-1180, 1080, 40]], -900, 900, 'dark'),
      both((s, i) => [side(`motorkast-${i + 1}`, [[-1230, 1080, 60], [860, 1080, 60], [820, 1560, 160], [-900, 1760, 160], [-1230, 1700, 120]], s > 0 ? 420 : -1080, s > 0 ? 1080 : -420, 'blue'), rods(`motorkast-rooster-${i + 1}`, Array.from({ length: 6 }, (_, k) => [[-1050, s * 1082, 1200 + k * 70], [-450, s * 1082, 1200 + k * 70]]), 28, 'dark', 4), rods(`motorkast-naad-${i + 1}`, ringed([-300, s * 1081, 1130], [740, s * 1081, 1130], [720, s * 1081, 1500], [-300, s * 1081, 1610]), 12, 'dark')]),
      side('contragewicht', [[-1290, 980, 120], [-1160, 980, 40], [-1160, 1640, 60], [-1290, 1580, 120]], -1000, 1000, 'dark'),
      // The Z: two pairs of arms that fold onto each other and keep the boom above the chassis.
      both((s, i) => side(`armsteun-${i + 1}`, [[xA - 170, 1080, 20], [xA + 170, 1080, 20], [xA + 120, zA + 90, 60], [xA - 120, zA + 90, 60]], s > 0 ? 170 : -200, s > 0 ? 200 : -170, 'blue')),
      rods('onderarm', [[[xA, 0, zA], [`${xA} - ${Lr} * cos(a)`, 0, `${zA} + ${Lr} * sin(a)`]]], 200, 'blue', 4), rods('onderarm-stang', both((s) => [[xA + 90, s * 135, zA - 110], [`${xA + 90} - ${Lr} * cos(a)`, s * 135, `${zA - 110} + ${Lr} * sin(a)`]]), 62, 'grey', 4),
      rods('bovenarm', [[[`${xA} - ${Lr} * cos(a)`, 0, `${zA + 190} + ${Lr} * sin(a)`], [xA, 0, `${zA + 190} + ${2 * Lr} * sin(a)`]]], 180, 'blue', 4), rods('bovenarm-stang', both((s) => [[`${xA + 90} - ${Lr} * cos(a)`, s * 125, `${zA + 290} + ${Lr} * sin(a)`], [xA + 90, s * 125, `${zA + 290} + ${2 * Lr} * sin(a)`]]), 56, 'grey', 4),
      ram('armcilinder', [xA - 420, 0, 1120], [`${xA} - ${0.42 * Lr} * cos(a) + 60`, 0, `${zA} + ${0.42 * Lr} * sin(a) - 80`], 110, { paint: 'dark' }),
      ram('giekcilinder', [`${xA - 160}`, 0, `${top} - 330`], [`${xA} + 1050 * cos(w) + 130 * sin(w)`, 0, `${top} + 1050 * sin(w) - 130 * cos(w)`], 110, { paint: 'dark' })),
    pose('armkop-staat', { dx: `${xA} - ${Lr} * cos(a)`, dz: `${zA} + ${Lr} * sin(a)` }, 'boven'), on('armkop-staat', both((s, i) => side(`armkop-${i + 1}`, [[-150, -170, 60], [170, -170, 60], [150, 350, 60], [-130, 350, 60]], s > 0 ? 150 : -190, s > 0 ? 190 : -150, 'blue')), disc('armkop-as', 'y', 90, -215, 215, 'chrome', [0, 0, 0], 8)),
    pose('giekvoet-staat', { dx: xA, dz: top }, 'boven'), on('giekvoet-staat', both((s, i) => side(`giekvoet-wang-${i + 1}`, [[-230, -420, 60], [190, -420, 60], [170, 130, 70], [-150, 130, 70]], s > 0 ? 130 : -165, s > 0 ? 165 : -130, 'blue')), disc('giekvoet-as', 'y', 100, -200, 200, 'chrome', [0, 0, 0], 8)),
    pose('giek', { lean: 'w', dx: xA, dz: top }, 'boven'),
    on('giek', across('giek-1', [[-115, -130, 20], [115, -130, 20], [115, 130, 20], [-115, 130, 20]], -620, 3350, 'blue'), across('giek-2', [[-88, -102, 15], [88, -102, 15], [88, 102, 15], [-88, 102, 15]], 2600, 'lt - 120', 'light'), across('giek-kraag', [[-135, -150, 20], [135, -150, 20], [135, 150, 20], [-135, 150, 20]], 3270, 3370, 'dark'),
      rods('giek-slangen', [[[-300, 135, 60], [3200, 135, 60]], [[-300, 135, 10], [3200, 135, 10]]], 34, 'hose')),
    pose('giekneus-plaats', { dx: 'lt' }, 'giek'), on('giekneus-plaats', both((s, i) => side(`giekneus-${i + 1}`, [[-260, -100, 30], [70, -90, 60], [70, 80, 60], [-260, 100, 30]], s > 0 ? 88 : -112, s > 0 ? 112 : -88, 'blue'))),
    pose('jib', { lean: 'j', dx: tip[0], dz: tip[1] }, 'boven'),
    on('jib', across('jibarm', [[-60, -75, 12], [60, -75, 12], [60, 75, 12], [-60, 75, 12]], 0, 1440, 'blue'), rods('jibstang', [[[40, 0, 135], [1440, 0, 135]]], 44, 'grey', 4), disc('jib-as', 'y', 80, -130, 130, 'chrome', [0, 0, 0], 6), ram('jibcilinder', [230, 0, -130], [1180, 0, -95], 80, { paint: 'dark' })),
    // The cage stays level and turns on its own axle.
    pose('korf', { swing: 'k', dx: cage[0], dz: cage[1] }, 'boven'),
    on('korf', disc('korfdraaier', 'z', 200, -190, 230, 'dark', [0, 0, 0], 12), rods('korfsteun', [[[60, 0, -120], [260, 0, -120]], [[60, 0, 180], [260, 0, 180]], [[190, 0, -200], [190, 0, 900]]], 90, 'dark', 4),
      block('korfvloer', [220, 980], [-915, 915], [-240, -205], 'light'), rods('korfvloer-profiel', Array.from({ length: 11 }, (_, i) => [[250, -800 + i * 160, -205], [950, -800 + i * 160, -205]]), 10, 'grey', 4),
      rails('korfleuning', [235, 965], [-900, 900], -205, 1100, 40, 'light', { posts: 2 }), rods('korfstijl', [-450, 0, 450].flatMap((y) => [235, 965].map((x) => [[x, y, -205], [x, y, 895]])), 32, 'light'),
      [[[226, 242], [-900, 900]], [[958, 974], [-900, 900]], [[235, 965], [-908, -892]], [[235, 965], [892, 908]]].map(([x, y], i) => block(`korf-kantplank-${i + 1}`, x, y, [-205, -55], 'blue')),
      side('korfbediening', [[260, 640, 20], [500, 640, 20], [500, 820, 20], [330, 900, 30], [260, 860, 20]], -380, 380, 'dark'), disc('noodstop', 'z', 40, 860, 890, 'signal', [380, 250, -10]), rods('joystick', [-120, 60].map((y) => [[400, y, 850], [400, y, 950]]), 26, 'dark')),
    disc('zwaailicht', 'z', 110, 1690, 1790, 'amber', [-950, 700, 0], 14),
  ];
  return make({
    id: 'knikarmhoogwerker', name: ['Knikarmhoogwerker', 'Articulated boom lift'], text: ['Hoogwerker met een vouwarm, telescoopgiek, jib en draaibare korf; stel elke hoek in en lees hoogte en bereik af.', 'Boom lift with folding arms, telescopic boom, jib and turning cage; set each angle and read height and reach.'], parts,
    parameters: [size('l', 'l', 'Lengte ingeklapt', 'Stowed length'), size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte ingeklapt', 'Stowed height'), size('hm', 'h_max', 'Grootste platformhoogte', 'Largest platform height'), size('rm', 'r_max', 'Grootste horizontale bereik', 'Largest horizontal reach'), mass('mq', 'Q', 'Hefvermogen', 'Capacity'),
      turned('a', 'a', 'Hoek vouwarm', 'Riser angle', 55, 0, 72), turned('w', 'w', 'Hoek giek', 'Boom angle', 30, -12, 75), { ...free('lt', 'l_t', 'Gieklengte', 'Boom length', 4700, 3700), maximum: 5400 }, turned('j', 'j', 'Hoek jib', 'Jib angle', 0, -70, 70), turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180), turned('k', 'k', 'Draaihoek korf', 'Cage rotation', 0, -80, 80),
      worked('hp', 'h_p', 'Platformhoogte', 'Platform height', { minimum: 0 }), worked('Hw', 'H_w', 'Werkhoogte', 'Working height'), worked('R', 'R', 'Bereik vanaf het draaipunt', 'Reach from the slewing axis')],
    formulas: [{ parameter: 'hp', expression: `${cage[1]} - 205` }, { parameter: 'Hw', expression: 'hp + 2000' }, { parameter: 'R', expression: `${cage[0]} + 980` }],
    types: [type('Knikarmhoogwerker 16 m', 'Articulated boom lift 16 m', { l: 6650, b: 2290, h: 2250, hm: 13860, rm: 7550, mq: 300 }, ['Z-45 XC', 'knikarm', 'hoogwerker', 'giekhoogwerker'], 'h16')],
    sources: [source('Genie, datablad Z-45 XC', 'https://access-lift.com/wp-content/uploads/2023/11/ZBOOMSPEC_Z45_XC_Z45_HF_EN-US_LR.pdf')],
    note: `${NOTE} De lengte van de armen is zo gekozen dat het grootste bereik uitkomt. Niet elke stand die je kunt instellen is met elke last toegestaan; het werkdiagram van de machine geldt.`,
  });
})();

// --- Hoists -----------------------------------------------------------------------------------------
const SECTION = 1508;
/** A mast of lattice sections with a toothed rack on the side of the cage (towards -y). */
const mast = (count) => [
  pose('mastdelen', { countZ: count, stepZ: SECTION, dz: 250 }), pose('mastdeel-op', { lean: 90, dx: 325 }, 'mastdelen'), on('mastdeel-op', lattice('mastdeel', 'square', { length: SECTION, bays: 2, b: 650, h: 650, chord: 76, brace: 34 }, 'zinc')),
  on('mastdelen', rods('tandheugel', [[[0, -376, 0], [0, -376, SECTION]]], 56, 'light', 4), rods('tandheugel-tand', Array.from({ length: 30 }, (_, i) => [[-24, -410, 25 + i * 50.27], [24, -410, 25 + i * 50.27]]), 24, 'light', 4), rods('tandheugel-steun', [60, 754, 1448].flatMap((z) => both((s) => [[s * 325, -325, z], [0, -350, z]])), 40, 'zinc', 4), rods('mastbout', both((s) => both((t) => [[s * 325, t * 325, -45], [s * 325, t * 325, 45]])).flat(), 96, 'light', 6)),
];
/** Ties from the mast to the wall. */
const ties = (count, step, first, wall) => [pose('ankers', { countZ: count, stepZ: step, dz: first }), on('ankers', rods('anker', [...both((s) => [[s * 325, 325, 0], [s * 700, wall, 0]]), [[-325, 325, 0], [500, wall, 0]], [[-400, 400, 0], [400, 400, 0]]], 60, 'zinc', 10), both((s, i) => block(`ankerplaat-${i + 1}`, [s * 700 - 110, s * 700 + 110], [`${wall} - 14`, wall], [-110, 110], 'light')))];
const drive = (id, z) => [Array.from({ length: 2 }, (_, i) => [disc(`${id}-motor-${i + 1}`, 'y', 240, -1010, -640, 'blue', [i ? 210 : -210, 0, z], 20), disc(`${id}-kast-${i + 1}`, 'y', 320, -640, -470, 'grey', [i ? 210 : -210, 0, z], 16), disc(`${id}-rondsel-${i + 1}`, 'y', 150, -470, -390, 'chrome', [i ? 105 : -105, 0, z])])];
const HOIST = { ...free('hh', 'h_h', 'Hoogte platform boven maaiveld', 'Height of the platform above ground', 6000, 0), minimum: 0, maximum: 100000 };
const WALL = { ...free('a', 'a', 'Mast tot gevel', 'Mast to the wall', 1500, 700), maximum: 3000 };
const sections = { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'instance', default: { number: 9 }, minimum: 4, maximum: 66, names: T('Aantal mastdelen', 'Number of mast sections') };
const TIES = 'max(1, round((n * 1508 - 6000) / 9000 + 0.5))';

const platform = (() => {
  // The platform hangs at the side of the mast away from the wall; its long side runs along x.
  const [y0, y1] = ['(-560 - bi)', -560];
  const parts = [
    plan('voetplaat', [[-900, -700], [900, -700], [900, 700], [-900, 700]], 0, 60, 'grey'), rods('voetframe', [...ringed([-860, -660, 130], [860, -660, 130], [860, 660, 130], [-860, 660, 130]), [[-860, 0, 130], [860, 0, 130]]], 140, 'grey', 4), both((s, i) => round(`buffer-${i + 1}`, 'z', [[200, 0], [200, 70], [430, 60], [450, 0]], 'rubber', [s * 520, -520, 0])),
    mast('n'), ties(TIES, 9000, 6000, 'a'),
    pose('platform', { dz: 'hh + 560' }),
    on('platform',
      // A carriage with rollers round the mast.
      rods('slede', [...both((s) => [[s * 440, -470, -60], [s * 440, -470, 1750]]), ...[-60, 850, 1750].map((z) => [[-440, -470, z], [440, -470, z]])], 110, 'blue', 4), both((s) => [0, 1600]).flat().map((z, i) => disc(`looprol-${i + 1}`, 'z', 90, z - 40, z + 40, 'light', [i < 2 ? 410 : -410, -400, 0], 8)), drive('aandrijving', 1250),
      block('vloer', ['-li / 2', 'li / 2'], [y0, y1], [-40, 0], 'light'), rods('vloerligger', [...both((s) => [['-li / 2', s > 0 ? y1 : y0, -110], ['li / 2', s > 0 ? y1 : y0, -110]]), ...Array.from({ length: 6 }, (_, i) => [[`-li / 2 + ${i / 5} * li`, y0, -110], [`-li / 2 + ${i / 5} * li`, y1, -110]])], 130, 'blue', 4), rods('vloerprofiel', Array.from({ length: 18 }, (_, i) => [[`-li / 2 + ${(i + 0.5) / 18} * li`, y0, 0], [`-li / 2 + ${(i + 0.5) / 18} * li`, y1, 0]]), 10, 'grey', 4),
      rails('leuning', ['-li / 2 + 25', 'li / 2 - 25'], [`${y0} + 25`, `${y1} - 25`], 0, 1100, 50, 'yellow', { posts: 5 }),
      both((s, i) => Array.from({ length: 2 }, (_, k) => rods(`gaas-${2 * i + k + 1}`, Array.from({ length: k ? 9 : 24 }, (_g, q) => (k ? [['-li / 2 + 25', s > 0 ? `${y1} - 25` : `${y0} + 25`, 100 + q * 110], ['li / 2 - 25', s > 0 ? `${y1} - 25` : `${y0} + 25`, 100 + q * 110]] : [[`-li / 2 + 25 + ${(q + 0.5) / 24} * (li - 50)`, s > 0 ? `${y1} - 25` : `${y0} + 25`, 20], [`-li / 2 + 25 + ${(q + 0.5) / 24} * (li - 50)`, s > 0 ? `${y1} - 25` : `${y0} + 25`, 1090]])), 6, 'zinc', 4))),
      // Loading ramps at both short ends, folded up while it moves.
      both((s, i) => [block(`klep-${i + 1}`, [`${s} * li / 2 + ${s > 0 ? 10 : -50}`, `${s} * li / 2 + ${s > 0 ? 50 : -10}`], [`${y0} + 60`, `${y1} - 60`], [10, 1250], 'light'), rods(`klep-ribben-${i + 1}`, [0.25, 0.5, 0.75].map((t) => [[`${s} * (li / 2 + 60)`, `${y0} + ${t} * bi`, 20], [`${s} * (li / 2 + 60)`, `${y0} + ${t} * bi`, 1240]]), 40, 'grey', 4)]),
      side('besturingskast', [[-300, 300, 20], [300, 300, 20], [300, 1050, 20], [-300, 1050, 20]], `${y1} - 230`, `${y1} - 40`, 'grey'), disc('noodstop', 'y', 45, `${y1} - 265`, `${y1} - 230`, 'signal', [180, 0, 900]),
      rods('kabel', line([600, -300, 100], [600, -300, '-(hh + 500)']), 30, 'hose')),
    round('kabelton', 'z', [[0, 0], [0, 300], [650, 300], [650, 285], [15, 285], [15, 0]], 'grey', [600, -300, 0]),
    // The fence round the base.
    rods('hek', [...line(['-li / 2 - 500', -700, 1100], ['-li / 2 - 500', `${y0} - 400`, 1100], ['li / 2 + 500', `${y0} - 400`, 1100], ['li / 2 + 500', -700, 1100]), ...line(['-li / 2 - 500', -700, 600], ['-li / 2 - 500', `${y0} - 400`, 600], ['li / 2 + 500', `${y0} - 400`, 600], ['li / 2 + 500', -700, 600]), ...Array.from({ length: 5 }, (_, i) => [[`(${i / 4} - 0.5) * (li + 1000)`, `${y0} - 400`, 0], [`(${i / 4} - 0.5) * (li + 1000)`, `${y0} - 400`, 1100]]), ...both((s) => [[`${s} * (li / 2 + 500)`, -700, 0], [`${s} * (li / 2 + 500)`, -700, 1100]])], 42, 'yellow'),
  ].flat(9);
  return make({
    id: 'transportplatform', name: ['Bouwlift, transportplatform', 'Hoist, transport platform'], text: ['Open platform langs een tandheugelmast voor materiaal en personeel, met kleppen, leuningen en ankers aan de gevel.', 'Open platform on a rack mast for goods and staff, with ramps, guardrails and ties to the wall.'], parts,
    parameters: [size('li', 'l_i', 'Lengte platform', 'Platform length'), size('bi', 'b_i', 'Breedte platform', 'Platform width'), size('bm', 'b_m', 'Mast', 'Mast'), mass('mq', 'Q', 'Hefvermogen', 'Capacity'), sections, HOIST, WALL, worked('Hm', 'H_m', 'Hoogte mast', 'Mast height'), worked('rest', 'h_r', 'Vrij boven het platform', 'Free above the platform', { minimum: 0 })],
    formulas: [{ parameter: 'Hm', expression: '250 + 1508 * n' }, { parameter: 'rest', expression: '250 + 1508 * n - hh - 2700' }],
    types: [1500, 3000].flatMap((bi) => [3100, 3800, 4500, 4900].map((li) => type(`Transportplatform ${(li / 1000).toFixed(1).replace('.', ',')} x ${(bi / 1000).toFixed(1).replace('.', ',')} m`, `Transport platform ${li / 1000} x ${bi / 1000} m`, { li, bi, bm: 650, mq: 2600 }, [`${li}x${bi}`, 'Vectio 650', 'goederenlift', 'bouwlift', 'materiaallift'], `${li}x${bi}`))), preview: '3800x1500',
    sources: [source('Alimak, technische gegevens Vectio 650', 'https://alimak.com/wp-content/uploads/2025/10/Alimak-Vectio-650-Tech-specs-1800-Feb-2026.pdf', 'De maten van platform en mast en het hefvermogen')],
    note: `${NOTE} Het hefvermogen is dat van de uitvoering met één mast; het hangt ook af van de maat. De ankers staan om de 9 m; dat is een aanname. Een bouwlift heeft een berekening van de leverancier nodig.`,
  });
})();

const passenger = (() => {
  const [y0, y1, H] = ['(-600 - bi)', -600, 2300];
  const [X0, X1] = ['(-li / 2)', '(li / 2)'];
  const wall = (id, y, t) => [block(id, [X0, X1], [y, `${y} + ${t}`], [0, H], 'light'), rods(`${id}-rib`, Array.from({ length: 9 }, (_, i) => [[`${X0} + ${(i + 0.5) / 9} * li`, `${y} + ${t / 2}`, 20], [`${X0} + ${(i + 0.5) / 9} * li`, `${y} + ${t / 2}`, H - 20]]), t + 34, 'light', 4)];
  const gate = (id, x, z, h) => [rods(`${id}-lijst`, [...ringed([x, y0, z], [x, y1, z], [x, y1, `${z} + ${h}`], [x, y0, `${z} + ${h}`]), [[x, y0, `${z} + ${h / 2}`], [x, y1, `${z} + ${h / 2}`]]], 60, 'yellow', 4), rods(`${id}-gaas`, [...Array.from({ length: 15 }, (_, i) => [[x, `${y0} + ${(i + 0.5) / 15} * bi`, z], [x, `${y0} + ${(i + 0.5) / 15} * bi`, `${z} + ${h}`]]), ...Array.from({ length: 12 }, (_, i) => [[x, y0, `${z} + ${((i + 0.5) / 12) * h}`], [x, y1, `${z} + ${((i + 0.5) / 12) * h}`]])], 8, 'zinc', 4)];
  const parts = [
    plan('voetplaat', [['-li / 2 - 500', `${y0} - 350`], ['li / 2 + 500', `${y0} - 350`], ['li / 2 + 500', 700], ['-li / 2 - 500', 700]], 0, 50, 'grey'), both((s, i) => round(`buffer-${i + 1}`, 'z', [[50, 0], [50, 90], [330, 75], [350, 0]], 'rubber', [s * 700, `${y0} + bi / 2`, 0])),
    mast('n'), ties(TIES, 9000, 6000, 'a'),
    // The enclosure at the ground.
    rods('basishek', [...[50, 1050, 2050].flatMap((z) => line(['-li / 2 - 450', -500, z], ['-li / 2 - 450', `${y0} - 300`, z], ['li / 2 + 450', `${y0} - 300`, z], ['li / 2 + 450', -500, z])), ...Array.from({ length: 6 }, (_, i) => [[`(${i / 5} - 0.5) * (li + 900)`, `${y0} - 300`, 50], [`(${i / 5} - 0.5) * (li + 900)`, `${y0} - 300`, 2050]]), ...both((s) => [[`${s} * (li / 2 + 450)`, -500, 50], [`${s} * (li / 2 + 450)`, -500, 2050]])], 46, 'zinc', 4), rods('basishek-gaas', [...Array.from({ length: 40 }, (_, i) => [[`(${(i + 0.5) / 40} - 0.5) * (li + 900)`, `${y0} - 300`, 50], [`(${(i + 0.5) / 40} - 0.5) * (li + 900)`, `${y0} - 300`, 2050]]), ...Array.from({ length: 14 }, (_, i) => [['-li / 2 - 450', `${y0} - 300`, 120 + i * 140], ['li / 2 + 450', `${y0} - 300`, 120 + i * 140]])], 7, 'zinc', 4),
    pose('kooi', { dz: 'hh + 480' }),
    on('kooi', block('kooivloer', [X0, X1], [y0, y1], [-60, 0], 'wood'), rods('kooiframe', [...[-90, H + 40].flatMap((z) => ringed([X0, y0, z], [X1, y0, z], [X1, y1, z], [X0, y1, z])), ...both((s) => both((t) => [[s > 0 ? X1 : X0, t > 0 ? y1 : y0, -90], [s > 0 ? X1 : X0, t > 0 ? y1 : y0, H + 40]])).flat()], 100, 'yellow', 4),
      wall('achterwand', y1, 30), wall('voorwand', `${y0} - 30`, 30), block('kooiraam', ['-600', '600'], [`${y0} - 52`, `${y0} - 46`], [1050, 1850], 'pane'), rods('kooiraam-lijst', ringed([-600, `${y0} - 50`, 1050], [600, `${y0} - 50`, 1050], [600, `${y0} - 50`, 1850], [-600, `${y0} - 50`, 1850]), 34, 'dark', 4),
      gate('deur-links', X0, 20, 2000), gate('deur-rechts', X1, 20, 2000), block('dak', [X0, X1], [y0, y1], [H, H + 40], 'light'), rails('dakleuning', [`${X0} + 30`, `${X1} - 30`], [`${y0} + 30`, `${y1} - 30`], H + 40, 1100, 42, 'yellow', { posts: 4 }), block('dakluik', [-900, -300], [`${y0} + bi / 2 - 300`, `${y0} + bi / 2 + 300`], [H + 40, H + 62], 'yellow'),
      rods('slede', [...both((s) => [[s * 440, -500, 100], [s * 440, -500, 3500]]), ...[100, 1500, 2600, 3500].map((z) => [[-440, -500, z], [440, -500, z]])], 120, 'dark', 4), [250, 3300].flatMap((z, i) => both((s, k) => disc(`looprol-${2 * i + k + 1}`, 'z', 90, z - 40, z + 40, 'light', [s * 410, -400, 0], 8))), drive('aandrijving', 3000),
      block('besturing', ['li / 2 - 700', 'li / 2 - 300'], [`${y1} - 130`, y1], [900, 1500], 'dark'), rods('kooilamp', both((s) => [[s * 700, `${y0} + bi / 2 - 300`, H - 30], [s * 700, `${y0} + bi / 2 + 300`, H - 30]]), 60, 'lamp'),
      rods('kabel', line([600, -300, 100], [600, -300, '-(hh + 420)']), 34, 'hose')),
    round('kabelton', 'z', [[50, 0], [50, 330], [800, 330], [800, 315], [65, 315], [65, 0]], 'grey', [600, -300, 0]),
    // Landings with their own gates, on the side of the wall beside the mast.
    pose('stopplaatsen', { countZ: 'v', stepZ: 'hv', dz: 'hv + 420' }),
    on('stopplaatsen', block('bordes', ['li / 2 + 60', 'li / 2 + 1560'], [y0, 'a'], [-60, 0], 'wood'), rods('bordesligger', [...both((s) => [[`li / 2 + ${s > 0 ? 100 : 1520}`, y0, -110], [`li / 2 + ${s > 0 ? 100 : 1520}`, 'a', -110]]), [['li / 2 + 100', y0, -110], ['li / 2 + 1520', y0, -110]]], 90, 'zinc', 4), rods('bordesleuning', [500, 1000].flatMap((z) => line(['li / 2 + 160', y0, z], ['li / 2 + 1540', y0, z], ['li / 2 + 1540', 'a', z])).concat([['li / 2 + 160', y0], ['li / 2 + 1540', y0], ['li / 2 + 1540', '(a - 600) / 2'], ['li / 2 + 1540', 'a - 40']].map(([x, y]) => [[x, y, 0], [x, y, 1000]])), 48.3, 'zinc'), gate('stopdeur', 'li / 2 + 110', 0, 1800)),
  ].flat(9);
  return make({
    id: 'personenlift-bouw', name: ['Bouwlift, personen en goederen', 'Hoist, passengers and goods'], text: ['Gesloten liftkooi langs een tandheugelmast, met een hek op maaiveld en bordessen op elke stopplaats.', 'Closed cage on a rack mast, with an enclosure at ground level and landings at every stop.'], parts,
    parameters: [size('li', 'l_i', 'Lengte kooi, inwendig', 'Cage length, inside'), size('bi', 'b_i', 'Breedte kooi, inwendig', 'Cage width, inside'), size('hi', 'h_i', 'Hoogte kooi, inwendig', 'Cage height, inside'), size('bm', 'b_m', 'Mast', 'Mast'), mass('mq', 'Q', 'Hefvermogen', 'Capacity'), { ...sections, default: { number: 11 } }, { ...HOIST, default: { number: 3000 } }, WALL,
      { name: 'v', symbol: 'n_s', kind: 'integer', unit: '1', role: 'instance', default: { number: 3 }, minimum: 1, maximum: 33, names: T('Aantal stopplaatsen', 'Number of landings') }, { ...free('hv', 'h_v', 'Hoogte per verdieping', 'Storey height', 3000, 2400), maximum: 6000 }, worked('Hm', 'H_m', 'Hoogte mast', 'Mast height'), worked('rest', 'h_r', 'Vrij boven de kooi', 'Free above the cage', { minimum: 0 }), worked('boven', 'h_s', 'Mast boven de hoogste stopplaats', 'Mast above the highest landing', { minimum: 0 })],
    formulas: [{ parameter: 'Hm', expression: '250 + 1508 * n' }, { parameter: 'rest', expression: '250 + 1508 * n - hh - 4100' }, { parameter: 'boven', expression: '250 + 1508 * n - v * hv - 4100' }],
    types: [[2800, 1500], [3200, 2000], [4000, 2400], [5000, 3200]].map(([li, q]) => type(`Personenlift ${(li / 1000).toFixed(1).replace('.', ',')} x 1,5 m`, `Passenger hoist ${li / 1000} x 1.5 m`, { li, bi: 1500, hi: H, bm: 650, mq: q }, [`${li}x1500`, 'Scando 650', 'bouwlift', 'personenlift', 'goederenlift'], `l${li}`)), preview: 'l3200',
    sources: [source('Alimak, brochure Scando 650', 'https://www.maximcrane.com/wp-content/uploads/2023/06/Alimak-Scando-650-Brochure-w-max-lift-logo.pdf', 'De maten van kooi en mast')],
    note: `${NOTE} Het hefvermogen ligt volgens de brochure tussen 1500 en 3200 kg; de verdeling over de lengten is een aanname. De ankers staan om de 9 m; dat is een aanname. Een bouwlift heeft een berekening van de leverancier nodig.`,
  });
})();

// --- Lorries -----------------------------------------------------------------------------------------
const LORRY = [size('b', 'l', 'Lengte', 'Length'), size('l', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height')];
const lights = (x, B, z) => [both((s, i) => block(`achterlicht-${i + 1}`, [x - 30, x], [s * (B / 2 - 260) - 170, s * (B / 2 - 260) + 170], [z, z + 130], 'signal')), block('kenteken', [x - 14, x], [-260, 260], [z + 10, z + 120], 'plate')];
/** Curved guards over the wheels at x on both sides. */
const guards = (id, xs, B, d, w) => xs.flatMap((x, k) => both((s, i) => { const R = d / 2 + 70; const arc = (r) => Array.from({ length: 11 }, (_, q) => (Math.PI * (q + 0.6)) / 11.2).map((a) => [Math.round(x + r * Math.cos(a)), Math.round(d / 2 + r * Math.sin(a))]); return side(`${id}-${2 * k + i + 1}`, [...arc(R), ...arc(R - 14).toReversed()], s > 0 ? B / 2 - w - 20 : -B / 2, s > 0 ? B / 2 : -B / 2 + w + 20, 'dark'); }));

const mixer = (() => {
  // x = 0 in the middle of the length; the cab at the right end.
  const [L, B, D, W] = [7900, 2440, 1010, 310];
  const front = L / 2;
  const places = [front - 1420, front - 4700, front - 6050];
  const drum = [[0, 0], [0, 560], [330, 640], [1500, 1085], [2650, 1120], [3500, 950], [4550, 560], [4550, 500], [4500, 500], [4500, 0]];
  const at = (x) => { const i = drum.findIndex(([u], k) => k > 1 && u >= x); const [a, b] = [drum[i - 1], drum[i]]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
  const vane = (t0) => Array.from({ length: 34 }, (_, i) => { const x = 420 + i * 118; const a = t0 + i * 0.2; const r = at(x) + 4; return [x, r * Math.cos(a), r * Math.sin(a)]; });
  const parts = [
    lorryCab(front - 60, B - 90, 560, 2920, 2000, 'white', { sill: 1750 }), axles('wiel', places, B - W, D, W, { tread: 32 }),
    both((s, i) => block(`langsligger-${i + 1}`, [-front + 700, front - 1500], [s * 380 - 45, s * 380 + 45], [790, 1070], 'dark')), rods('dwarsligger', [-2900, -1700, -400, 900].map((x) => [[x, -380, 930], [x, 380, 930]]), 130, 'dark', 4), rods('hulpframe', both((s) => [[-front + 650, s * 380, 1120], [front - 2150, s * 380, 1120]]), 100, 'grey', 4), guards('spatbord', places.slice(1), B, D, W),
    // The drum lies 11 degrees up to the back, in its own place along its axle.
    pose('trommel', { lean: 11, swing: 180, dx: 1750, dz: 2050 }),
    on('trommel', { ...round('trommel-wand', 'x', drum, 'light'), inputs: [...round('trommel-wand', 'x', drum, 'light').inputs, { name: 'sides', expression: '40' }] }, [0, 1].map((k) => rods(`trommel-spiraal-${k + 1}`, line(...vane(k * Math.PI)), 26, 'blue', 4)), round('looprand', 'x', [[3560, 900], [3560, 985], [3690, 985], [3690, 860]], 'grey'), disc('trommel-flens', 'x', 700, -90, 0, 'grey', [0, 0, 0], 20), disc('trommel-motor', 'x', 420, -420, -90, 'dark', [0, 0, 0], 30)),
    // Bearers in front of the drum and behind it, with the rollers.
    both((s, i) => side(`voorbok-${i + 1}`, [[1650, 1150], [2300, 1150], [2130, 2160, 60], [1890, 2160, 60]], s * 330 - 25, s * 330 + 25, 'grey')), block('voorbok-dwars', [1880, 2140], [-330, 330], [1750, 1880], 'grey'),
    both((s, i) => side(`achterbok-${i + 1}`, [[-2650, 1150], [-1750, 1150], [-1800, 1720, 60], [-2060, 1960, 60], [-2560, 2900, 80], [-2700, 2900, 80]], s * 700 - 25, s * 700 + 25, 'grey')), block('achterbok-dwars', [-2100, -1850], [-700, 700], [1420, 1540], 'grey'), both((s, i) => disc(`looprol-${i + 1}`, 'x', 260, -1960, -1840, 'light', [0, s * 480, 1800], 14)),
    // Filling hopper, discharge funnel and a chute that turns.
    round('vultrechter', 'z', [[2980, 330], [3560, 620], [3580, 640], [3580, 610], [2990, 300]], 'blue', [-2830, 0, 0]), rods('trechtersteun', both((s) => [[-2650, s * 690, 2850], [-2830, s * 560, 3300]]).concat(both((s) => [[-3150, s * 420, 3050], [-2650, s * 690, 2400]])), 60, 'grey', 4),
    side('uitloop', [[-3380, 2050, 40], [-2780, 2050, 40], [-2700, 2800, 40], [-3020, 2960, 40]], -420, 420, 'blue'), disc('gootdraaier', 'z', 150, 1050, 2050, 'grey', [-3080, 0, 0], 12), rods('gootdraaier-arm', [[[-2650, 0, 1150], [-3080, 0, 1150]]], 120, 'grey', 4),
    pose('goot', { lean: -24, swing: '180 + g', dx: -3080, dz: 2010 }),
    on('goot', across('stortgoot', [[-250, 190], [-235, 190], [-215, 60], [-130, -30], [130, -30], [215, 60], [235, 190], [250, 190], [230, 45], [140, -50], [-140, -50], [-230, 45]], -120, 900, 'light'), across('gootverlenging', [[-235, 175], [-222, 175], [-204, 50], [-124, -20], [124, -20], [204, 50], [222, 175], [235, 175], [216, 40], [132, -36], [-132, -36], [-216, 40]], 820, '900 + lg', 'light'), rods('gootrand', both((s) => [[-120, s * 243, 192], [900, s * 243, 192]]), 30, 'grey')),
    ram('gootcilinder', [-3080, 0, 1250], ['-3080 - 620 * cos(g)', '-620 * sin(g)', 1680], 80, { paint: 'dark' }),
    // Water tank, ladder with a stand, hoses and the control.
    disc('watertank', 'y', 620, -980, 980, 'white', [1350, 0, 1480], 60), rods('watertank-band', [-600, 600].map((y) => [[1350, y - 25, 1480], [1350, y + 25, 1480]]), 634, 'grey', 24), rods('waterslang', line([1350, -990, 1300], [900, -1040, 1230], [-1900, -1040, 1230], [-2600, -760, 1500]), 40, 'hose'),
    rods('ladder', [...both((s) => [[-3180 + s * 170, 760, 900], [-3000 + s * 170, 760, 2950]]), ...Array.from({ length: 7 }, (_, i) => [[-3350 + 26 * i + 5, 760, 1000 + i * 290], [-3010 + 26 * i + 5, 760, 1000 + i * 290]]), ...line([-3200, 760, 2950], [-3200, 760, 3560], [-2500, 760, 3560], [-2500, 760, 2900])], 38, 'zinc'), block('ladderbordes', [-3050, -2450], [500, 1000], [2300, 2330], 'zinc'),
    both((s, i) => [block(`gereedschapskist-${i + 1}`, [450, 1500], [s > 0 ? 640 : -1180, s > 0 ? 1180 : -640], [560, 1010], s > 0 ? 'dark' : 'light', 50)]), disc('dieseltank', 'x', 560, -620, 350, 'chrome', [0, 880, 760], 40), rods('zijafscherming', both((s) => [500, 800].map((z) => [[-900, s * (B / 2 - 60), z], [1500, s * (B / 2 - 60), z]])).flat(), 60, 'light', 4),
    rods('stootbalk', [[[-front + 560, -1100, 560], [-front + 560, 1100, 560]], ...both((s) => [[-front + 560, s * 380, 560], [-front + 700, s * 380, 900]])], 110, 'dark', 4), pose('achterkant', { dx: 0 }), on('achterkant', lights(-front + 500, B, 620)), disc('uitlaat', 'z', 150, 1100, 2850, 'chrome', [front - 2180, -900, 0], 12),
  ];
  return make({
    id: 'betonmixer', name: ['Betonmixer', 'Concrete mixer truck'], text: ['Vrachtwagen met drie assen, een draaiende trommel met spiraal, vultrechter en een zwenkbare stortgoot.', 'Three-axle lorry with a turning drum with its spiral, a hopper and a chute that swings.'], parts,
    parameters: [...LORRY, turned('g', 'g', 'Zwenkhoek stortgoot', 'Chute angle', 0, -90, 90), { ...free('lg', 'l_g', 'Verlenging stortgoot', 'Chute extension', 100, 50), maximum: 2000 }],
    types: [type('Betonmixer 7900 x 2440 x 3700', 'Concrete mixer truck 7900 x 2440 x 3700', { b: 7900, l: 2440, h: 3700 }, ['7900x2440x3700', 'truckmixer', 'betonwagen'], '7900x2440x3700')],
    note: 'De lengte en de breedte zijn overgenomen; de vorm en de overige maten zijn een eigen, algemene vorm.', sources: [{ name: '3BM-bibliotheek', consulted: '2026-12-23', use: 'De lengte en de breedte' }],
  });
})();

const lorry = (() => {
  const [L, B, D, W, H] = [16500, 2550, 1010, 320, 4000];
  const [front, back] = [L / 2, -L / 2];
  const trailer = back + 13620;                       // the front of the trailer
  const tractor = [front - 1420, front - 5000];
  const rear = [back + 6000, back + 4690, back + 3380];
  const parts = [
    lorryCab(front - 60, B - 60, 560, 3650, 2150, 'blue', { sill: 1980 }), side('spoiler', [[front - 700, 3610], [front - 2200, 3610], [front - 2200, 3940, 60], [front - 1900, 3960, 60]], -1000, 1000, 'blue'), both((s, i) => side(`zijspoiler-${i + 1}`, [[front - 2210, 900, 30], [front - 2210, 3560, 30], [front - 2560, 3560, 30], [front - 2560, 900, 30]], s * (B / 2 - 50) - 15, s * (B / 2 - 50) + 15, 'blue')),
    axles('trekkerwiel', tractor, B - W, D, W, { tread: 32 }), axles('opleggerwiel', rear, B - W - 40, D, W, { tread: 32 }), guards('spatbord', tractor.slice(1).concat(rear), B, D, W),
    both((s, i) => block(`trekkerligger-${i + 1}`, [front - 6000, front - 1500], [s * 390 - 45, s * 390 + 45], [720, 980], 'dark')), disc('koppelschotel', 'z', 950, 1010, 1100, 'dark', [front - 4750, 0, 0], 20), disc('dieseltank', 'x', 600, front - 4250, front - 2850, 'chrome', [0, 880, 720], 40), block('accukast', [front - 4000, front - 2900], [-1200, -640], [480, 1000], 'dark', 50), rods('luchtslang', both((s) => line([front - 2600, s * 150, 1700], [front - 2750, s * 150, 1250], [trailer - 20, s * 150, 1650])).flat(), 26, 'hose'),
    // The trailer with curtains, straps, posts and doors at the back.
    both((s, i) => block(`opleggerligger-${i + 1}`, [back + 100, trailer - 200], [s * 480 - 60, s * 480 + 60], [960, 1130], 'dark')), block('opleggervloer', [back, trailer], [-B / 2, B / 2], [1130, 1250], 'grey'), block('dak', [back, trailer], [-B / 2, B / 2], [H - 110, H], 'light', 20), block('kopschot', [trailer - 60, trailer], [-B / 2, B / 2], [1250, H - 110], 'white'),
    both((s, i) => block(`zeil-${i + 1}`, [back + 90, trailer - 90], [s > 0 ? B / 2 - 40 : -B / 2 + 22, s > 0 ? B / 2 - 22 : -B / 2 + 40], [1250, H - 110], 'white')), rods('zeilband', both((s) => Array.from({ length: 24 }, (_, i) => [[back + 350 + i * 562, s * (B / 2 - 20), 1130], [back + 350 + i * 562, s * (B / 2 - 20), H - 120]])).flat(), 26, 'dark', 4), rods('zeilrail', both((s) => [[back + 60, s * (B / 2 - 24), H - 130], [trailer - 60, s * (B / 2 - 24), H - 130]]), 60, 'light', 4), rods('hoekstijl', [back + 45, trailer - 45].flatMap((x) => both((s) => [[x, s * (B / 2 - 45), 1250], [x, s * (B / 2 - 45), H - 110]])), 90, 'light', 4),
    both((s, i) => block(`achterdeur-${i + 1}`, [back - 20, back + 20], [s > 0 ? 8 : -B / 2 + 40, s > 0 ? B / 2 - 40 : -8], [1260, H - 120], 'light')), rods('deurstang', both((s) => [250, 900].map((y) => [[back - 44, s * y, 1200], [back - 44, s * y, H - 140]])).flat(), 32, 'chrome'), rods('deurgreep', both((s) => [250, 900].map((y) => [[back - 60, s * y, 1650], [back - 60, s * (y + (y < 500 ? 330 : -330)), 1650]])).flat(), 26, 'dark'), rods('deurscharnier', both((s) => [1500, 2300, 3100, 3700].map((z) => [[back - 10, s * (B / 2 - 30), z - 50], [back - 10, s * (B / 2 - 30), z + 50]])).flat(), 44, 'light'),
    rods('steunpoot', both((s) => [[trailer - 3050, s * 850, 560], [trailer - 3050, s * 850, 1130]]), 130, 'grey', 4), rods('steunpoot-voet', both((s) => [[trailer - 3050, s * 850, 480], [trailer - 3050, s * 850, 560]]), 260, 'dark', 12), rods('zijafscherming', both((s) => [560, 860].map((z) => [[back + 6800, s * (B / 2 - 50), z], [trailer - 3500, s * (B / 2 - 50), z]])).flat(), 90, 'light', 4), block('palletkist', [back + 7200, back + 9600], [-900, 900], [480, 940], 'dark', 30),
    rods('stootbalk', [[[back + 80, -1150, 520], [back + 80, 1150, 520]], ...both((s) => [[back + 80, s * 480, 520], [back + 160, s * 480, 980]])], 120, 'dark', 4), pose('achterkant', { dx: 0 }), on('achterkant', lights(back + 30, B, 950)), rods('zijlicht', both((s) => Array.from({ length: 5 }, (_, i) => [[back + 1500 + i * 2500, s * (B / 2 - 8), 1190], [back + 1600 + i * 2500, s * (B / 2 - 8), 1190]])).flat(), 40, 'amber', 4),
  ];
  return make({
    id: 'trekker-oplegger', name: ['Trekker met oplegger', 'Articulated lorry'], text: ['Trekker met schuifzeiloplegger, voor bevoorrading van de bouwplaats en rijcurves.', 'Tractor with a curtain-sided trailer, for supplying the site and swept paths.'], parts, parameters: LORRY,
    types: [type('Trekker met oplegger 16500 x 2550 x 4000', 'Articulated lorry 16500 x 2550 x 4000', { b: L, l: B, h: H }, ['16500x2550x4000', 'vrachtwagen', 'truck', 'expeditie', 'voertuig'], '16500x2550x4000')],
    note: 'De hoofdmaten zijn overgenomen; de vorm ertussen is een eigen, algemene vorm.', sources: [{ name: '3BM-bibliotheek', consulted: '2026-12-23', use: 'Het onderdeel en de hoofdmaten' }],
  });
})();

export const FAMILIES = [scissor, boomLift, platform, passenger, mixer, lorry];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-lifts.mjs')) writeFamilies(FAMILIES);
