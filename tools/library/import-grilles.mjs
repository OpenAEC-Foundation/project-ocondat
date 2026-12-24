// Makes grilles and diffusers for walls, ceilings, doors, floors and facades, after the range of
// one supplier. The sizes come from its data sheets; what a sheet leaves open is named in the note.
//   node tools/library/import-grilles.mjs
import { writeFamilies } from './import-library-parts.mjs';
import { ALU, DARK, GREY, LIGHT, PLAIN, SHEET, SPOTS, T, WEIGHT, WHITE, WOOL, ZINC, box, cut, field, fit, flag, frame, free, from, holed, holes, hood, item, length, many, mass, no, node, on, painted, pose, product, ringOf, row, shell, size, slanted, slope, spun, square, start, steep, tidy, turning, upright, uprights, weather, weighed, whole, wide, yes } from './climate.mjs';
import { bar } from './shapes.mjs';

const W = (...a) => from('waterloo', ...a);
const bh = (b, h) => [`${b}x${h}`, `${b} x ${h}`];
const area = (b, h) => [wide('b', 'b', 'Breedte', 'Width', b[0], b[1], b[2]), wide('h', 'h', 'Hoogte', 'Height', h[0], h[1], h[2])];
const PITCH = size('s', 's', 'Steek van de schoepen', 'Pitch of the blades');
const BLADES = many('n', 'n', 'Aantal schoepen', 'Number of blades');
const DEEP = size('dp', 'd', 'Inbouwdiepte', 'Built-in depth');
const FLANGE = 'De flensrand is 2 mm dik getekend en de hals 1,5 mm; die diktes zijn aangenomen.';

// A register behind a grille: opposed blades that set the air flow.
const REGISTER = no('register', 'register', 'Met klepregister', 'With damper');
const register = (at) => [
  row('register', square([at, `${at} + 43`], [14.5, 16]), { count: 'if(register, 2, 0)', rise: 'h - 30.5', x0: 14.5, length: 'b - 29' }, ZINC), pose('register-stand', { countX: 'if(register, 1, 0)' }),
  ...on('register-stand', box('register-zij-1', [14.5, 16], [at, `${at} + 43`], [16, 'h - 16'], ZINC), box('register-zij-2', ['b - 16', 'b - 14.5'], [at, `${at} + 43`], [16, 'h - 16'], ZINC)),
  uprights('register-blad', [`${at} + 4`, `${at} + 39`], [16.5, 'h - 16.5'], { count: 'if(register, max(1, round((b - 60) / 50)), 0)', first: 'b / 2 - (max(1, round((b - 60) / 50)) - 1) * 25', step: 50 }, ZINC),
];

// --- Wall and duct grilles ------------------------------------------------------------------
const HIGH = 'h - 28';
const vertical = 'max(1, round((b - 28) / 19 - 0.5))';
const drop = (y) => [[y, 14], [`${y} + 4`, 16], [`${y} + 17`, 14.4], [`${y} + 17`, 13.6], [`${y} + 4`, 12]].map(([v, z]) => [v, `${start(0, 'h', 0, 's')} + ${z - 14}`]);
const adjustable = product('rooster-verstelbare-schoepen', ['Rooster met verstelbare schoepen', 'Grille with adjustable blades'], ['Aluminium rooster voor in een wand of kanaal, met een of twee rijen druppelvormige schoepen.', 'Aluminium grille for in a wall or duct, with one or two rows of drop-shaped blades.'], 'IfcAirTerminal', {
  parameters: [...area([425, 100, 1200], [225, 100, 1200]), PITCH, flag('hor', 'Voorste schoepen liggend', 'Front blades horizontal'), flag('dubbel', 'Twee rijen schoepen', 'Two rows of blades'), DEEP, REGISTER, BLADES, ...weighed],
  formulas: [{ parameter: 'n', expression: fit('h - 28', 4, 's') }, WEIGHT],
  nodes: [
    frame('rand', { dp: 'dp' }), row('schoep-voor', drop(5), { count: 'if(hor, n, 0)', rise: 's', x0: 14, length: 'b - 28' }, ALU), row('schoep-achter', drop(24), { count: 'if(dubbel, if(hor, 0, n), 0)', rise: 's', x0: 14, length: 'b - 28' }, ALU),
    uprights('schoep-staand', [5, 22], [14, 'h - 14'], { count: `if(hor, 0, ${vertical})`, first: `b / 2 - (${vertical} - 1) * 9.5 - 1`, step: 19, t: 2 }), uprights('schoep-staand-achter', [24, 41], [14, 'h - 14'], { count: `if(dubbel, if(hor, ${vertical}, 0), 0)`, first: `b / 2 - (${vertical} - 1) * 9.5 - 1`, step: 19, t: 2 }), register('dp'),
  ],
  types: [['1H', 'liggende schoepen', 'horizontal blades', true, false], ['1V', 'staande schoepen', 'vertical blades', false, false], ['2H', 'liggend voor, staand achter', 'horizontal in front, vertical behind', true, true], ['2V', 'staand voor, liggend achter', 'vertical in front, horizontal behind', false, true]].flatMap(([mark, nl, en, hor, dubbel]) => [[325, 125], [425, 225], [625, 225], [825, 325]].map(([b, h]) => item(`${mark} ${b} x ${h}, ${nl}`, `${mark} ${b} x ${h}, ${en}`, { b, h, s: 19, hor, dubbel, dp: dubbel ? 43 : 27, g: dubbel ? 12 : 8.5 }, `Waterloo ${mark} ${b} x ${h}`, [...bh(b, h), mark, 'wandrooster', 'kanaalrooster', 'toevoerrooster'], `${mark.toLowerCase()}-${b}x${h}`))),
  preview: '2h-425x225', colours: painted({ register: GREY, 'register-blad': GREY }),
  sources: [W('wand-en-kanaalroosters/1h-1v-2h-2v', '1H, 1V, 2H en 2V', 'De grenzen van de maten, de steek, de diepte, de sparing en het gewicht')],
  note: `Maak de sparing bij schroefbevestiging 12 mm kleiner dan de maat. De vrije doorlaat is 74% met een rij schoepen en 66% met twee. Het klepregister telt niet mee in het gewicht. ${FLANGE}`,
});

const rise = 'bd * tan(a)';
const lines = [['ALN-12', 0, 6, 12.5, 10, 20], ['ALN-15', 0, 6, 15, 10, 20], ['ALM-12', 30, 6, 12.5, 10, 20], ['ALM-15', 30, 6, 15, 10, 20], ['ALG-10', 0, 3, 10, 14, 20], ['ALG-12', 0, 3, 12.5, 14, 20], ['ALG-15', 0, 3, 15, 14, 20], ['ALJ-10', 15, 3, 10, 14, 20], ['ALJ-12', 15, 3, 12.5, 14, 20], ['ALJ-15', 15, 3, 15, 14, 20], ['ALF-12', 45, 2, 12.5, 10, 14], ['ALF-15', 45, 2, 15, 10, 14]];
const linear = product('rooster-vaste-schoepen', ['Lijnrooster met vaste schoepen', 'Linear grille with fixed blades'], ['Aluminium rooster met smalle vaste schoepen, voor een wand, kanaal, vensterbank of plafond.', 'Aluminium grille with narrow fixed blades, for a wall, duct, window sill or ceiling.'], 'IfcAirTerminal', {
  parameters: [...area([1000, 100, 1800], [150, 70, 800]), PITCH, size('t', 't', 'Dikte van een schoep', 'Blade thickness'), steep('a', 'α', 'Helling van de schoepen', 'Slope of the blades'), size('bd', 'b_d', 'Diepte van een schoep', 'Blade depth'), size('r', 'r', 'Zichtbare rand', 'Visible flange'), flag('achter', 'Verstelbare schoepen achter', 'Adjustable blades behind'), size('dp', 'd', 'Inbouwdiepte', 'Built-in depth'), REGISTER, BLADES, ...weighed],
  formulas: [{ parameter: 'n', expression: fit('h - 28', `${rise} + t`, 's') }, WEIGHT],
  nodes: [
    frame('rand', { dp: 'dp', out: 'r - 12.5' }), row('schoep', slanted(2, start(0, 'h', `${rise} + t`, 's'), 'bd', rise, 't'), { count: 'n', rise: 's', x0: 14, length: 'b - 28' }, ALU),
    uprights('schoep-staand', [26, 44], [14, 'h - 14'], { count: `if(achter, ${vertical}, 0)`, first: `b / 2 - (${vertical} - 1) * 9.5 - 1`, step: 19, t: 2 }), uprights('stijl', [8, 'bd'], [14, 'h - 14'], { count: 'max(0, round(b / 400) - 1)', first: 'b / max(1, round(b / 400))', step: 'b / max(1, round(b / 400))' }), register('dp'),
  ],
  types: [...lines.map((l) => [...l, false]), ...[lines[0], lines[2], lines[10]].map((l) => [`2${l[0]}`, ...l.slice(1), true])].map(([mark, a, t, s, g, bd, achter]) => item(`${mark}, schoep ${a}°${achter ? ', twee rijen' : ''}`, `${mark}, blade ${a}°${achter ? ', two rows' : ''}`, { a, t, s, g, bd, achter, r: 25, dp: achter ? 48 : 32, b: 1000, h: 150 }, `Waterloo ${mark} 1000 x 150`, [mark, ...bh(1000, 150), 'lijnrooster', 'wandrooster', 'vensterbankrooster'], mark.toLowerCase()))
    .concat([['RTC-6', 6, 1.5, 5, false], ['RTC-12', 12, 2, 15, false], ['2RTC-12', 12, 2, 15, true]].map(([mark, s, t, a, achter]) => item(`${mark}, schoep ${a}°`, `${mark}, blade ${a}°`, { a, t, s, g: 10, bd: 14, achter, r: 16, dp: achter ? 48 : 32, b: 325, h: 125 }, `Waterloo ${mark} 325 x 125`, [mark, ...bh(325, 125), 'wandrooster', 'kanaalrooster'], mark.toLowerCase()))),
  colours: painted({ register: GREY, 'register-blad': GREY }),
  sources: [W('wand-en-kanaalroosters/aln-alm', 'ALN en ALM', 'De schoepen, de steek, de diepte, de grenzen van de maten en het gewicht'), W('wand-en-kanaalroosters/alg-alj', 'ALG en ALJ', 'De schoepen, de steek en het gewicht'), W('wand-en-kanaalroosters/alf', 'ALF', 'De schoepen, de steek en het gewicht'), W('wand-en-kanaalroosters/rtc-2rtc', 'RTC en 2RTC', 'De schoephoeken, de steek, de rand en de grenzen van de maten')],
  note: `ALN, ALM, ALG, ALJ en ALF zijn er tot 1500 x 800 mm, RTC tot 1800 x 450 mm. De diepte van een schoep, de dikte bij ALF en RTC, de inbouwdiepte van ALG, ALJ en RTC en het gewicht van RTC zijn aangenomen. ${FLANGE}`,
});

const sheeted = [[0, 175], [-75, 175], [-75, 163], [-73.5, 163], [-73.5, 173.5], [0, 173.5]];
const perforated = product('wandrooster-geperforeerd', ['Wandrooster, geperforeerd', 'Wall grille, perforated'], ['Wit rooster met een geperforeerde plaat, vlak in de wand of schuin op een plenum.', 'White grille with a perforated plate, flat in the wall or slanting on a plenum.'], 'IfcAirTerminal', {
  parameters: [wide('b', 'b', 'Breedte', 'Width', 425, 225, 925), size('h', 'h', 'Hoogte', 'Height'), flag('schuin', 'Schuin plenum', 'Slanting plenum'), ...weighed], formulas: [WEIGHT],
  nodes: [
    frame('rand', { dp: 28, when: 'if(schuin, false, true)' }, SHEET), holes('plaat', [14, 'b - 14'], [14, 'h - 14'], [1, 1.5], { nx: 40, nv: 12, when: 'if(schuin, false, true)' }, SHEET),
    // The slanting plate leans over 40 mm on a height of 118 mm.
    row('plenum-boven', sheeted, { count: 'if(schuin, 1, 0)', x0: -12.5, length: 'b + 25' }, SHEET), row('plenum-onder', [[0, 0], [0, 1.5], [-34, 46.5], [-35, 45.2]], { count: 'if(schuin, 1, 0)', x0: -12.5, length: 'b + 25' }, SHEET),
    row('front', [[-75, 163], [-73.5, 163], [-70.5, 154], [-72, 154]], { count: 'if(schuin, 2, 0)', rise: -109, step: 37, x0: -12.5, length: 'b + 25' }, SHEET),
    row('geperforeerd', [[-72, 154], [-70.5, 154], [-69, 149.5], [-70.5, 149.5]], { count: 'if(schuin, 12, 0)', step: 37 / 12.6, rise: -109 / 12.6, x0: 14, length: 'b - 28' }, SHEET),
    pose('zij', { countX: 'if(schuin, 2, 0)', stepX: 'b + 23.5' }), ...on('zij', cheek()),
  ],
  types: [325, 425, 525, 625, 825].flatMap((b) => [[true, 'WPT-T', 15, 'schuin, toevoer', 'slanting, supply'], [false, 'WPT-R', 14.5, 'vlak, retour', 'flat, return']].map(([schuin, mark, g, nl, en]) => item(`${mark} ${b} x 125, ${nl}`, `${mark} ${b} x 125, ${en}`, { b, h: 125, schuin, g }, `Waterloo ${mark} ${b} x 125`, [...bh(b, 125), mark, 'WPT', 'wandrooster'], `${mark.toLowerCase()}-${b}`))),
  material: SHEET, preview: 'wpt-t-425', colours: painted({ rand: WHITE, plaat: WHITE, 'plenum-boven': WHITE, 'plenum-onder': WHITE, front: WHITE, geperforeerd: WHITE, wang: WHITE }),
  sources: [W('wand-en-kanaalroosters/wpt', 'WPT', 'De maten, de diepte, de vrije doorlaat en het gewicht')],
  note: 'De breedte loopt van 225 tot 925 mm in stappen van 100 mm. De vrije doorlaat is 35%. De gaatjes zijn groter en in kleiner aantal getekend; de plaatdikte van 1,5 mm is aangenomen.',
});
function cheek() { return [{ ...node('wang-vorm', 'outline', { loops: [[0, 1.5], [0, 173], [-73, 173], [-73, 163], [-35, 47]] }), inputs: [...node('x', 'outline', { loops: [[0, 1.5], [0, 173], [-73, 173], [-73, 163], [-35, 47]] }).inputs, { name: 'keep', expression: 'true' }] }, node('wang', 'piece', { x0: -12.5, length: 1.5 }, { profile: 'wang-vorm', material: SHEET })]; }

// --- Ceiling diffusers ----------------------------------------------------------------------
// The ceiling is z = 0 and the grille lies in a module of 600 x 600.
const PLATE = 297.5;
/** A spigot on the side of a plenum at y = `at`, or on its lid, with its section. */
const spigots = (at, d, z, lid) => [
  pose('stomp-zij', { countX: 'if(zij, 1, 0)' }), ...on('stomp-zij', bar('aansluiting', [[at, z], [`${at} + 50`, z]], d, ZINC, { di: `${d} - 2`, out: true })),
  pose('stomp-boven', { countX: 'if(zij, 0, 1)' }), ...on('stomp-boven', node('aansluiting-boven', 'turnUp', { section: [[0, `${d} / 2 - 1`], [0, `${d} / 2`], [50, `${d} / 2`], [50, `${d} / 2 - 1`]], dz: lid }, { material: ZINC })),
  ...[1, -1].map((s, i) => row(`stomp-${i + 1}`, [[`if(zij, ${at}, ${s} * ${d} / 2 - ${s > 0 ? 1 : 0})`, `if(zij, ${z} + ${s} * ${d} / 2 - ${s > 0 ? 1 : 0}, ${lid})`], [`if(zij, ${at} + 50, ${s} * ${d} / 2 + ${s > 0 ? 0 : 1})`, `if(zij, ${z} + ${s} * ${d} / 2 - ${s > 0 ? 1 : 0}, ${lid})`], [`if(zij, ${at} + 50, ${s} * ${d} / 2 + ${s > 0 ? 0 : 1})`, `if(zij, ${z} + ${s} * ${d} / 2 + ${s > 0 ? 0 : 1}, ${lid} + 50)`], [`if(zij, ${at}, ${s} * ${d} / 2 - ${s > 0 ? 1 : 0})`, `if(zij, ${z} + ${s} * ${d} / 2 + ${s > 0 ? 0 : 1}, ${lid} + 50)`]], { count: 1, x0: -0.4, length: 0.8 }, ZINC)),
];
const SIDE = flag('zij', 'Aansluiting aan de zijkant', 'Connection at the side');
const CONNECTION = size('d', 'd', 'Diameter aansluiting', 'Connection diameter');
const plenumed = [[125, 240, 235, 72, 4.8], [160, 300, 270, 90, 5.6], [200, 380, 300, 110, 6.6], [250, 480, 380, 135, 7.7], [315, 560, 455, 167, 9.3]];
const ceiling = product('plafondrooster-geperforeerd', ['Plafondrooster, geperforeerd', 'Ceiling diffuser, perforated'], ['Geperforeerde plaat voor een systeemplafond van 600 x 600, met een plenum erop.', 'Perforated plate for a 600 x 600 grid ceiling, with a plenum on top.'], 'IfcAirTerminal', {
  parameters: [CONNECTION, size('p', 'p', 'Breedte plenum', 'Plenum width'), size('E', 'E', 'Hoogte plenum', 'Plenum height'), size('S', 'S', 'Hart aansluiting onder de bovenkant', 'Centre of the connection below the top', { minimum: 0 }), SIDE, mass],
  nodes: [
    row('plaat', square([-PLATE, '-p / 2'], [0, 1.5]), { count: 2, step: `${PLATE} + p / 2`, x0: -PLATE, length: 2 * PLATE }, SHEET), box('plaat-zij-1', [-PLATE, '-p / 2'], ['-p / 2', 'p / 2'], [0, 1.5], SHEET), box('plaat-zij-2', ['p / 2', PLATE], ['-p / 2', 'p / 2'], [0, 1.5], SHEET),
    holes('gaatjes', ['-p / 2', 'p / 2'], ['-p / 2', 'p / 2'], [0, 1.5], { nx: 30, nv: 30, lying: true }, SHEET), hood('plenum', 'p / 2', [1.5, 'E'], ZINC), spigots('p / 2', 'd', 'E - S', 'E'),
  ],
  types: [...plenumed.map(([d, p, E, S, m]) => ['MWVPD', d, p, E, S, m, true]), ...[[125, 240, 87, 3.6], [160, 300, 92, 3.6], [200, 380, 92, 3.7], [250, 480, 97, 3.8], [315, 560, 107, 4]].map(([d, p, E, m]) => ['MWVP', d, p, E, 0, m, false])].map(([mark, d, p, E, S, m, zij]) => item(`${mark} Ø${d}, aansluiting ${zij ? 'opzij' : 'boven'}`, `${mark} Ø${d}, connection at the ${zij ? 'side' : 'top'}`, { d, p, E, S, zij, m }, `Waterloo ${mark} ${d}`, [`Ø${d}`, `${d}`, mark, '595x595', 'geperforeerd rooster', 'inductierooster'], `${mark.toLowerCase()}-${d}`)),
  material: SHEET, preview: 'mwvpd-200', colours: painted({ plaat: WHITE, gaatjes: WHITE }),
  sources: [W('plafondroosters/mwvpd', 'MWVP en MWVPD', 'De maten van plaat, plenum en aansluiting en het gewicht')],
  note: 'De gaatjes zijn groter en in kleiner aantal getekend. De geleideschoepen in het plenum en de segmenten die een kant afdekken, zijn niet getekend. De plaatdikten zijn aangenomen. Ø250 en Ø315 zijn er ook met een ovale aansluiting en een plenum van 295 mm hoog.',
});

const dish = product('plafondrooster-schotel', ['Plafondrooster met schotel', 'Ceiling diffuser with disc'], ['Rooster met een verstelbare schotel in een plaat voor een systeemplafond, met of zonder plenum.', 'Diffuser with an adjustable disc in a plate for a grid ceiling, with or without a plenum.'], 'IfcAirTerminal', {
  parameters: [size('B', 'B', 'Breedte rooster', 'Grille width'), size('d1', 'd_1', 'Diameter rooster', 'Grille diameter'), CONNECTION, size('E', 'E', 'Hoogte plenum', 'Plenum height'), size('K', 'K', 'Hoogte hals', 'Neck height'), wide('X', 'X', 'Stand van de schotel', 'Position of the disc', 27.5, 2, 35), yes('plenum', 'plenum', 'Met plenum', 'With plenum')],
  nodes: [
    holed('plaat', PLATE, 'B / 2 + 27.5', 0, 1.5, SHEET), spun('kegel', shell([[0, 'B / 2 + 27.5'], [22, 'B / 2 + 12'], [34, 'd1 / 2 + 6'], [40, 'd1 / 2'], ['40 + K', 'd1 / 2']], 1.2, 1.2), SHEET),
    spun('schotel', [[2, 0], [2, 9], [6, '0.3 * d1'], [16, '0.62 * d1'], [17.2, '0.62 * d1'], [9, '0.3 * d1'], [5, 9], [5, 0]].map(([z, r]) => [`${z} - X`, r]), SHEET), spun('spindel', [['3 - X', 0], ['3 - X', 4], ['50 + K', 4], ['50 + K', 0]], ZINC),
    pose('kap', { countX: 'if(plenum, 1, 0)' }), ...on('kap', ...hood('plenumkast', 'B / 2', ['42 + K', '40 + K + E'], ZINC).flat().filter((n) => n.type === 'box@1'), box('plenumkast-wand-1', ['-B / 2', 'B / 2'], ['-B / 2', '1 - B / 2'], ['42 + K', '39 + K + E'], ZINC), box('plenumkast-wand-2', ['-B / 2', 'B / 2'], ['B / 2 - 1', 'B / 2'], ['42 + K', '39 + K + E'], ZINC), box('plenumkast-top', ['-B / 2', 'B / 2'], ['-B / 2', 'B / 2'], ['39 + K + E', '40 + K + E'], ZINC),
      bar('aansluiting', [['B / 2', '40 + K + E - d / 2 - 12'], ['B / 2 + 50', '40 + K + E - d / 2 - 12']], 'd', ZINC, { di: 'd - 2', out: true })),
    cut('wand-1', square(['-B / 2', '1 - B / 2'], ['42 + K', '39 + K + E']), ZINC), cut('wand-2', square(['B / 2 - 1', 'B / 2'], ['42 + K', '39 + K + E']), ZINC), cut('top', square(['-B / 2', 'B / 2'], ['39 + K + E', '40 + K + E']), ZINC),
    cut('stomp-1', square(['B / 2', 'B / 2 + 50'], ['28 + K + E - d', '29 + K + E - d']), ZINC), cut('stomp-2', square(['B / 2', 'B / 2 + 50'], ['27 + K + E', '28 + K + E']), ZINC),
  ],
  constraints: ['wand-1', 'wand-2', 'top', 'stomp-1', 'stomp-2'].map((n) => ({ id: `toon-${n}`, kind: 'visible', node: `${n}-snede`, when: 'plenum' })),
  types: [['WID', 'toevoer', 'supply'], ['WPD', 'retour', 'return']].flatMap(([mark, nl, en]) => [[210, 125, 196, 33], [210, 160, 231, 33], [310, 200, 270, 40], [410, 250, 288, 55], [510, 315, 288, 70]].map(([B, d, E, K]) => item(`${mark} Ø${d}, ${nl}`, `${mark} Ø${d}, ${en}`, { B, d1: d, d, E, K, X: mark === 'WID' ? 27.5 : 7.5 }, `Waterloo ${mark} ${d}`, [`Ø${d}`, `${d}`, mark, `${B}x${B}`, '595x595', 'schotelrooster', 'wervelrooster'], `${mark.toLowerCase()}-${d}`))),
  material: SHEET, preview: 'wid-200', colours: painted({ plaat: WHITE, kegel: WHITE, schotel: WHITE }),
  sources: [W('plafondroosters/wid', 'WID', 'De maten van rooster, aansluiting en plenum en de standen van de schotel'), W('plafondroosters/wpd', 'WPD', 'De maten en de standen')],
  note: 'De schotel van de WID staat 20, 27,5 of 35 mm onder de plaat, die van de WPD 0, 7,5 of 15 mm. Het rooster is rond getekend; het echte is vierkant met ronde hoeken. Vanaf Ø250 is de aansluiting ovaal met dezelfde omtrek; ook die is rond getekend, zodat hij bij Ø315 boven en onder uit het plenum steekt.',
});

const hatch = product('inspectierooster', ['Inspectierooster', 'Access grille'], ['Klapluik in het plafond, geperforeerd als retourrooster of dicht als inspectieluik.', 'Hinged panel in the ceiling, perforated as a return grille or closed as an access panel.'], 'IfcAirTerminal', {
  parameters: [wide('b', 'b', 'Breedte', 'Width', 500, 300, 800), wide('h', 'l', 'Lengte', 'Length', 500, 300, 600), slope('a', 'α', 'Stand van het luik', 'Position of the panel', 0, 0, 90), flag('dicht', 'Dichte plaat', 'Closed panel')],
  nodes: [
    row('rand', square([-20, 4], [0, 2]), { count: 2, step: 'h + 16', x0: -20, length: 'b + 40' }, ALU), row('hals', square([4, 5.5], [2, 40]), { count: 2, step: 'h - 9.5', x0: 4, length: 'b - 8' }, ALU), box('rand-zij-1', [-20, 4], [4, 'h - 4'], [0, 2], ALU), box('rand-zij-2', ['b - 4', 'b + 20'], [4, 'h - 4'], [0, 2], ALU), box('hals-zij-1', [4, 5.5], [5.5, 'h - 5.5'], [2, 40], ALU), box('hals-zij-2', ['b - 5.5', 'b - 4'], [5.5, 'h - 5.5'], [2, 40], ALU),
    // The panel hangs on its left side and swings down.
    pose('luik', { lean: '-a', dx: 7, dz: 1 }), ...on('luik', box('blad-1', [0, 'b - 14'], [7, 27], [0, 1.5], SHEET), box('blad-2', [0, 'b - 14'], ['h - 27', 'h - 7'], [0, 1.5], SHEET), box('blad-3', [0, 20], [27, 'h - 27'], [0, 1.5], SHEET), box('blad-4', ['b - 34', 'b - 14'], [27, 'h - 27'], [0, 1.5], SHEET)),
    pose('veld-dicht', { countX: 'if(dicht, 1, 0)' }, 'luik'), ...on('veld-dicht', box('blad-dicht', [20, 'b - 34'], [27, 'h - 27'], [0, 1.5], SHEET)),
    pose('veld-dwars', { countX: 'if(dicht, 0, 24)', stepX: '(b - 54 - 0.02 * b) / 23' }, 'luik'), ...on('veld-dwars', box('blad-dwars', [20, '20 + 0.02 * b'], [27, 'h - 27'], [0.1, 1.4], SHEET)), pose('veld-langs', { countY: 'if(dicht, 0, 24)', stepY: '(h - 54 - 0.02 * h) / 23' }, 'luik'), ...on('veld-langs', box('blad-langs', [20, 'b - 34'], [27, '27 + 0.02 * h'], [0, 1.5], SHEET)),
    row('blad-snede', square([7, 'if(dicht, h - 7, 27)'], [1.2, 2.3]), { count: 'if(a > 0, 0, if(dicht, 1, 2))', step: 'h - 34', x0: 'b / 2', length: 0.5 }, SHEET), row('blad-gaatjes', square([27, '27 + 0.02 * h'], [1.2, 2.3]), { count: 'if(a > 0, 0, if(dicht, 0, 24))', step: '(h - 54 - 0.02 * h) / 23', x0: 'b / 2', length: 0.5 }, SHEET),
  ],
  types: [[300, 300], [400, 400], [500, 500], [600, 600], [800, 600]].flatMap(([b, h]) => [[false, 'geperforeerd', 'perforated', 'rooster'], [true, 'dicht', 'closed', 'luik']].map(([dicht, nl, en, id]) => item(`WISL ${b} x ${h}, ${nl}`, `WISL ${b} x ${h}, ${en}`, { b, h, dicht }, `Waterloo WISL ${b} x ${h}${dicht ? ' met dichte plaat' : ''}`, [...bh(b, h), 'WISL', 'inspectieluik', 'retourrooster', 'plafondluik'], `${id}-${b}x${h}`))),
  preview: 'rooster-500x500', colours: painted({ rand: WHITE, hals: WHITE, blad: WHITE, 'blad-dwars': WHITE, 'blad-langs': WHITE, 'blad-dicht': WHITE, 'blad-snede': WHITE, 'blad-gaatjes': WHITE }),
  sources: [W('plafondroosters/wisl', 'WISL', 'De grenzen van de maten, het klapluik en de dichte plaat')],
  note: 'De maten lopen van 300 x 300 tot 800 x 600 mm in stappen van 100 mm. De randen zijn afgeleid van het voorbeeld van 500 mm, dat buiten 540 en binnen 492 mm meet. De inbouwhoogte van 40 mm is aangenomen en de gaatjes zijn groter getekend.',
});

const plenum = product('oplegplenum', ['Oplegplenum', 'Lay-on plenum'], ['Plenum met een zwarte binnenkegel dat onzichtbaar op een geperforeerd plafond ligt.', 'Plenum with a black inner cone that lies out of sight on a perforated ceiling.'], 'IfcAirTerminal', {
  parameters: [size('B', 'B', 'Binnenmaat', 'Inside width'), size('Bu', 'B_u', 'Buitenmaat', 'Outside width'), CONNECTION, size('E', 'E', 'Inbouwhoogte', 'Built-in height'), SIDE],
  nodes: [
    hood('kast', 'Bu / 2', [0, 'E'], ZINC), spigots('Bu / 2', 'd', 'E - d / 2 - 12', 'E'),
    // The square cone narrows from the inside width to the mouth, 28 mm high for each 100 mm.
    row('kegel', [['-B / 2', 0], ['1.5 - B / 2', 0], ['1.5 - 0.225 * B', '0.17 * B'], ['-0.225 * B', '0.17 * B']], { count: 1, x0: -0.4, length: 0.8 }, SHEET), row('kegel-2', [['B / 2 - 1.5', 0], ['B / 2', 0], ['0.225 * B', '0.17 * B'], ['0.225 * B - 1.5', '0.17 * B']], { count: 1, x0: -0.4, length: 0.8 }, SHEET),
    { id: 'binnenkegel', type: 'loft@1', inputs: [{ name: 'rings', loops: [[0, 0], ['0.17 * B', 0.275], ['0.17 * B', 0.283], [0, 0.008]].map(([z, k]) => [[z, z], [`(0.5 - ${k}) * B`, `(${k} - 0.5) * B`], [`(1 - ${2 * k}) * B`, 0], [40, 40]].map(([x, y]) => ({ x: String(x), y: String(y) }))) }, { name: 'material', text: SHEET }, { name: 'ends', text: 'ring' }] },
  ],
  types: [[100, 260, 220], [125, 260, 240], [125, 320, 240], [160, 320, 275], [160, 425, 275], [200, 425, 300], [200, 540, 300], [250, 540, 350], [250, 625, 350]].flatMap(([d, B, E]) => [[true, 'H', 'opzij', 'side'], [false, 'V', 'boven', 'top']].map(([zij, mark, nl, en]) => item(`OLP-${mark} ${d} / ${B}, aansluiting ${nl}`, `OLP-${mark} ${d} / ${B}, connection at the ${en}`, { d, B, Bu: B + 20, E, zij }, `Waterloo OLP-T-${mark}-${d}/${B}x${B}`, [`${d}/${B}`, `Ø${d}`, 'OLP', `${B}x${B}`, 'onzichtbaar rooster', 'opleg plenum'], `${mark.toLowerCase()}-${d}-${B}`))),
  material: ZINC, preview: 'h-160-425', colours: painted({ binnenkegel: DARK, kegel: DARK, 'kegel-2': DARK }),
  sources: [W('plenums/olp', 'OLP', 'De aansluiting, de binnen- en buitenmaat en de inbouwhoogte')],
  note: 'Het plenum is er zonder en met isolatie, voor toevoer en voor retour. De hoogte en de helling van de binnenkegel en de plaatdikte zijn aangenomen; de conus in de mond is niet getekend.',
});

// --- Facade and roof ------------------------------------------------------------------------
const OUT = [size('u', 'u', 'Flens buiten de maat', 'Flange outside the size', { minimum: -10 }), size('i', 'i', 'Hals binnen de maat', 'Neck inside the size')];
const inside = 'h - 2 * i - 3';
const wrises = 'dz + 20';
const louvre = product('buitenluchtrooster', ['Buitenluchtrooster', 'Weather louvre'], ['Aluminium gevelrooster met waterkerende schoepen en gaas erachter, met of zonder flens; ook afsluitbaar.', 'Aluminium facade louvre with rain-shedding blades and mesh behind it, with or without a flange; also one that closes.'], 'IfcAirTerminal', {
  parameters: [...area([800, 125, 2000], [600, 115, 2015]), PITCH, DEEP, size('dz', 'd_z', 'Hoogte van een schoep', 'Blade height'), ...OUT, yes('gaas', 'gaas', 'Vogelgaas', 'Bird mesh'), flag('sluit', 'Afsluitbaar', 'Closing'), BLADES, ...weighed],
  formulas: [{ parameter: 'n', expression: fit(inside, wrises, 's') }, WEIGHT],
  nodes: [
    frame('rand', { dp: 'dp', out: 'u', inn: 'i', ft: 3 }), row('schoep', weather(2, `${start('i + 1.5', inside, wrises, 's')} + 10`, 'dp - 8', 'dz', 10, 1.8), { count: 'n', rise: 's', x0: 'i + 1.5', length: 'b - 2 * i - 3' }, ALU),
    row('gaas', square(['dp - 3', 'dp - 1.5'], ['i + 2', 'i + 2 + 0.25 * (h - 2 * i - 4) / 40']), { count: 'if(gaas, 40, 0)', rise: '(h - 2 * i - 4) / 40', x0: 'i + 2', length: 'b - 2 * i - 4' }, ZINC), pose('gaas-stand', { countX: 'if(gaas, 40, 0)', stepX: '(b - 2 * i - 4) / 40' }), ...on('gaas-stand', box('gaas-dwars', ['i + 2', 'i + 2 + 0.25 * (b - 2 * i - 4) / 40'], ['dp - 2.9', 'dp - 1.6'], ['i + 2', 'h - i - 2'], ZINC)),
    pose('bediening', { countX: 'if(sluit, 2, 0)', stepX: 'b - 2 * i - 60' }), ...on('bediening', box('schuif', ['i + 20', 'i + 40'], ['dp', 'dp + 8'], ['0.2 * h', '0.8 * h'], ALU)),
  ],
  types: [['WG-EF', 'met flens', 'with flange', 75, 71, 60, 30, 10, 13, false, [[600, 400], [800, 600], [1000, 1000], [1500, 1500]]], ['WG-RF', 'zonder flens', 'without flange', 75, 77, 60, -3, 16, 13, false, [[800, 600], [1000, 1000]]], ['YG-EF', 'ondiep, met flens', 'shallow, with flange', 40, 36, 28, 22.5, 7.5, 10, false, [[325, 325], [625, 525], [1025, 825]]], ['YG-RF', 'ondiep, zonder flens', 'shallow, without flange', 40, 41, 28, -3, 12.5, 10, false, [[625, 525], [1025, 825]]],
    ['WGK-EF', 'afsluitbaar, met flens', 'closing, with flange', 180, 72, 140, 30, 10, 15, true, [[600, 485], [800, 665], [1000, 1025], [1200, 1925]]], ['WGK-RF', 'afsluitbaar, zonder flens', 'closing, without flange', 180, 78, 140, -3, 16, 15, true, [[800, 675], [1000, 1035]]]]
    .flatMap(([mark, nl, en, s, dp, dz, u, i, g, sluit, sizes]) => sizes.map(([b, h]) => item(`${mark} ${b} x ${h}, ${nl}`, `${mark} ${b} x ${h}, ${en}`, { b, h, s, dp, dz, u, i, g, sluit }, `Waterloo ${mark} ${b} x ${h}`, [...bh(b, h), mark, mark.split('-')[0], 'gevelrooster', 'muurrooster', 'schoepenrooster'], `${mark.toLowerCase()}-${b}x${h}`))),
  preview: 'wg-ef-800x600', colours: painted({ gaas: GREY, schuif: GREY }),
  sources: [W('buitenluchtroosters-en-dakkappen/wg', 'WG', 'De diepte, de flens, de grenzen van de maten en het gewicht'), W('buitenluchtroosters-en-dakkappen/yg', 'YG', 'De diepte, de flens, de grenzen van de maten en het gewicht'), { ...W('buitenluchtroosters-en-dakkappen', 'documentatie WGK', 'De diepte, de flens, de hoogten en de steek van 180 mm'), url: 'https://www.waterloo.nl/wp-content/uploads/sites/11/2026/07/Documentatie-buitenluchtrooster-WGK.pdf' }],
  note: 'De WG is er van 125 x 200 tot 2000 x 2015 mm, de YG van 125 x 115 tot 1200 x 2000 mm. De WGK is 400 tot 1200 mm breed en 305 tot 1925 mm hoog in stappen van 180 mm. De steek van WG en YG, de vorm van de schoepen en de maas van het gaas zijn aangenomen.',
});

const acoustic = product('buitenluchtrooster-geluiddempend', ['Buitenluchtrooster, geluiddempend', 'Acoustic louvre'], ['Diep gevelrooster met dikke schuine schoepen vol steenwol; de hoogte volgt uit het aantal schoepen.', 'Deep facade louvre with thick slanting blades filled with stone wool; the height follows from the number of blades.'], 'IfcDuctSilencer', {
  parameters: [wide('b', 'b', 'Breedte', 'Width', 800, 500, 1200), whole('n', 'n', 'Aantal schoepen', 'Number of blades', 3, 1, 10), PITCH, length('h', 'h', 'Hoogte', 'Height'), size('dp', 'd', 'Diepte', 'Depth'), ...weighed],
  formulas: [{ parameter: 'h', expression: 'if(s > 160, 375 + 175 * n, 350 + 150 * n)' }, WEIGHT],
  nodes: [
    row('kast', square([0, 'dp'], [5, 6.5]), { count: 2, rise: 'h - 11.5', x0: 5, length: 'b - 10' }, ZINC), box('kast-zij-1', [5, 6.5], [0, 'dp'], [6.5, 'h - 6.5'], ZINC), box('kast-zij-2', ['b - 6.5', 'b - 5'], [0, 'dp'], [6.5, 'h - 6.5'], ZINC),
    ...[['plaat', '0.5 * s - 2', 2, SHEET], ['wol', 0, '0.5 * s - 2', WOOL]].map(([id, z, t, m]) => row(id, slanted(1, `(h - 0.8 * dp - 0.5 * s - (n - 1) * s) / 2 + ${z}`, 'dp - 2', '0.8 * dp', t), { count: 'n', rise: 's', x0: 6.5, length: 'b - 13' }, m)),
    // Wedges of wool close the gap at the bottom behind and at the top in front.
    row('wig-onder', [['0.35 * dp', 6.5], ['dp - 1', 6.5], ['dp - 1', '0.5 * dp']], { count: 1, x0: 6.5, length: 'b - 13' }, WOOL), row('wig-boven', [[1, 'h - 6.5'], [1, 'h - 0.5 * dp'], ['0.65 * dp', 'h - 6.5']], { count: 1, x0: 6.5, length: 'b - 13' }, WOOL),
  ],
  types: [[150, 1], [150, 2], [150, 4], [150, 6], [150, 10], [175, 2], [175, 4], [175, 6], [175, 10]].map(([s, n]) => { const h = s === 150 ? 350 + 150 * n : 375 + 175 * n; return item(`WGA-${s} 800 x ${h}`, `WGA-${s} 800 x ${h}`, { b: 800, n, s, dp: 300, g: s === 150 ? 20 : 18 }, `Waterloo WGA-${s} 800 x ${h}`, [...bh(800, h), `WGA-${s}`, 'WGA', 'akoestisch rooster', 'gevelrooster'], `wga-${s}-${h}`); }),
  material: ZINC, preview: 'wga-150-950', colours: painted({ plaat: LIGHT }),
  sources: [W('buitenluchtroosters-en-dakkappen/wga', 'WGA', 'De diepte, de steek, de hoogte per aantal schoepen, de breedte en het gewicht')],
  note: 'De vrije doorlaat is 25 tot 40% bij een steek van 150 mm en 30 tot 45% bij 175 mm. Er is ook een rechte achterzet van 300 mm diep. De dikte en de helling van de schoepen en de wiggen zijn van de tekening afgeleid.',
});

const pivoting = product('buitenluchtrooster-verstelbaar', ['Buitenluchtrooster, verstelbaar', 'Weather louvre, adjustable'], ['Gevelrooster met draaibare schoepen, met de hand of een servomotor te bedienen.', 'Facade louvre with turning blades, worked by hand or by a servomotor.'], 'IfcDamper', {
  parameters: [...area([800, 200, 2400], [630, 210, 2000]), slope('a', 'α', 'Stand van de schoepen', 'Position of the blades', 60), PITCH, DEEP, yes('motor', 'motor', 'Servomotor', 'Servomotor'), yes('gaas', 'gaas', 'Gaas', 'Mesh'), BLADES],
  formulas: [{ parameter: 'n', expression: 'max(1, round((h - 20) / s - 0.5))' }],
  nodes: [
    row('rand', square([-4.4, 0], [-35, 5]), { count: 2, rise: 'h + 30', x0: -22.5, length: 'b + 45' }, ALU), box('rand-zij-1', [-22.5, 5], [-4.4, 0], [5, 'h - 5'], ALU), box('rand-zij-2', ['b - 5', 'b + 22.5'], [-4.4, 0], [5, 'h - 5'], ALU),
    row('kast', square([0, 'dp'], [2, 4]), { count: 2, rise: 'h - 6', x0: 2, length: 'b - 4' }, ALU), box('kast-zij-1', [2, 4], [0, 'dp'], [4, 'h - 4'], ALU), box('kast-zij-2', ['b - 4', 'b - 2'], [0, 'dp'], [4, 'h - 4'], ALU),
    row('schoep', turning('0.5 * dp', '(h - (n - 1) * s) / 2', 'min(s - 4, dp - 12)', 7, '0 - a'), { count: 'n', rise: 's', x0: 4.5, length: 'b - 9' }, ALU), row('as', Array.from({ length: 10 }, (_, k) => (k * Math.PI) / 5).map((v) => [`0.5 * dp + ${(6 * Math.cos(v)).toFixed(3)}`, `(h - (n - 1) * s) / 2 + ${(6 * Math.sin(v)).toFixed(3)}`]), { count: 'n', rise: 's', x0: -8, length: 13 }, 'staal-rvs'),
    box('stijl', ['b / 2 - 15', 'if(b > 1200, b / 2 + 15, b / 2 - 14)'], ['dp - 6', 'dp - 1'], [4, 'h - 4'], ALU), row('gaas', square(['dp - 3', 'dp - 1.5'], [5, '5 + h / 160']), { count: 'if(gaas, 40, 0)', rise: '(h - 10 - h / 160) / 39', x0: 4.5, length: 'b - 9' }, 'plastic'),
    pose('motor-stand', { countX: 'if(motor, 1, 0)' }), ...on('motor-stand', box('servomotor', [-60, 1], ['0.5 * dp - 40', '0.5 * dp + 40'], ['h / 2 - 85', 'h / 2 + 85'], PLAIN)),
  ],
  types: [[400, 420], [600, 630], [800, 630], [1000, 1050], [1600, 1050]].map(([b, h]) => item(`ABRS4 ${b} x ${h}`, `ABRS4 ${b} x ${h}`, { b, h, s: 105, dp: 106 }, `Waterloo ABRS4 ${b} x ${h}`, [...bh(b, h), 'ABRS4', 'klepperrooster', 'muurrooster'], `abrs4-${b}x${h}`)),
  colours: painted({ servomotor: [0.93, 0.42, 0.06, 0.35], gaas: DARK }), preview: 'abrs4-800x630',
  sources: [W('buitenluchtroosters-en-dakkappen/abrs4', 'ABRS4', 'De steek van 105 mm, de inbouwdiepte en de flens')],
  note: 'Boven een breedte van 1200 mm komt er een middenstijl. Bij 0 graden zijn de schoepen dicht. De bron geeft geen grenzen voor breedte en hoogte. De schoepen zijn vlak getekend; de echte hebben een dubbele waterkering. De reeks maten is een keuze.',
});

// Each ring of blades leans out over the next one; the model shows it as a tapered block.
const Z = '16 + 102 * (n - 1)';
const roof = product('dakkap-lamellen', ['Dakkap met lamellen', 'Louvred roof cowl'], ['Aluminium kap op het dak om lucht aan te zuigen of af te blazen, rondom met lamellen.', 'Aluminium cowl on the roof to take in or blow out air, with louvres all round.'], 'IfcAirTerminal', {
  parameters: [wide('L', 'L', 'Lengte', 'Length', 800, 200, 4000), wide('b', 'b', 'Breedte', 'Width', 800, 200, 2000), whole('n', 'n', 'Aantal lamellen', 'Number of louvres', 5, 3, 14), length('h', 'h', 'Hoogte', 'Height'), size('o', 'o', 'Oversteek lamellen', 'Overhang of the louvres'), flag('open', 'Uitblaas naar boven', 'Outlet upwards'), flag('combi', 'Toevoer en retour', 'Supply and return'), yes('opstand', 'opstand', 'Dakopstand', 'Roof kerb')],
  formulas: [{ parameter: 'h', expression: '66 + 102 * n' }],
  nodes: [
    box('voetplaat', ['-L / 2 - 129', 'L / 2 + 129'], ['-b / 2 - 129', 'b / 2 + 129'], [0, 16], ALU), pose('lagen', { countZ: 'if(o > 100, n, 0)', stepZ: 102 }), ...on('lagen', node('lamel', 'frustum', { b0: 'L + 2 * o', d0: 'b + 2 * o', b1: 'L + 10', d1: 'b + 10', z0: 20, z1: 108 }, { material: ALU }), node('hals', 'frustum', { b0: 'L + 9', d0: 'b + 9', b1: 'L + 10', d1: 'b + 10', z0: 16, z1: 20 }, { material: ALU }), node('kraag', 'frustum', { b0: 'L + 9', d0: 'b + 9', b1: 'L + 10', d1: 'b + 10', z0: 108, z1: 118 }, { material: ALU })),
    pose('koker-stand', { countX: 'if(o > 100, 0, 1)' }), ...on('koker-stand', box('koker', ['-L / 2 - 20', 'L / 2 + 20'], ['-b / 2 - 20', 'b / 2 + 20'], [16, 'h - 52'], ALU)),
    pose('deksel-stand', { countX: 'if(open, 0, 1)' }), ...on('deksel-stand', node('deksel', 'frustum', { b0: 'L + 2 * o', d0: 'b + 2 * o', b1: 'L + 2 * o - 30', d1: 'b + 2 * o - 30', z0: `${Z} + 102`, z1: 'h' }, { material: ALU })),
    pose('open-stand', { countX: 'if(open, 1, 0)' }), ...on('open-stand', box('donker', ['-L / 2', 'L / 2'], ['-b / 2', 'b / 2'], ['h - 52', 'h - 50'], SHEET), ...[-1, 1].flatMap((s, i) => [box(`kader-${i + 1}`, ['-L / 2 - 50', 'L / 2 + 50'], s < 0 ? ['-b / 2 - 50', '-b / 2'] : ['b / 2', 'b / 2 + 50'], ['h - 52', 'h'], ALU), box(`kader-${i + 3}`, s < 0 ? ['-L / 2 - 50', '-L / 2'] : ['L / 2', 'L / 2 + 50'], ['-b / 2', 'b / 2'], ['h - 52', 'h'], ALU)])),
    pose('raster-stand', { countX: 'if(open, 24, 0)', stepX: 'L / 24' }), ...on('raster-stand', box('raster', ['-L / 2', 'L / 24 * 0.3 - L / 2'], ['-b / 2', 'b / 2'], ['h - 20', 'h - 16'], ZINC)), pose('raster-dwars-stand', { countY: 'if(open, 24, 0)', stepY: 'b / 24' }), ...on('raster-dwars-stand', box('raster-dwars', ['-L / 2', 'L / 2'], ['-b / 2', 'b / 24 * 0.3 - b / 2'], ['h - 19.5', 'h - 16.5'], ZINC)),
    pose('schot-stand', { countX: 'if(combi, 1, 0)' }), ...on('schot-stand', box('schot', [-15, 15], ['-b / 2 - o + 1', 'b / 2 + o - 1'], [16, `${Z} + 101`], ALU)),
    pose('kerb', { countX: 'if(opstand, 1, 0)' }), ...on('kerb', box('dakopstand-1', ['-L / 2 - 42', 'L / 2 + 42'], ['-b / 2 - 42', '-b / 2 - 2'], [-200, 0], ZINC), box('dakopstand-2', ['-L / 2 - 42', 'L / 2 + 42'], ['b / 2 + 2', 'b / 2 + 42'], [-200, 0], ZINC), box('dakopstand-3', ['-L / 2 - 42', '-L / 2 - 2'], ['-b / 2 - 2', 'b / 2 + 2'], [-200, 0], ZINC), box('dakopstand-4', ['L / 2 + 2', 'L / 2 + 42'], ['-b / 2 - 2', 'b / 2 + 2'], [-200, 0], ZINC),
      box('dakflens-1', ['-L / 2 - 191', 'L / 2 + 191'], ['-b / 2 - 191', '-b / 2 - 42'], [-200, -198], ZINC), box('dakflens-2', ['-L / 2 - 191', 'L / 2 + 191'], ['b / 2 + 42', 'b / 2 + 191'], [-200, -198], ZINC), box('dakflens-3', ['-L / 2 - 191', '-L / 2 - 42'], ['-b / 2 - 42', 'b / 2 + 42'], [-200, -198], ZINC), box('dakflens-4', ['L / 2 + 42', 'L / 2 + 191'], ['-b / 2 - 42', 'b / 2 + 42'], [-200, -198], ZINC)),
  ],
  types: [['ADK', 'gesloten bovenkant', 'closed top', 129, false, false], ['ADK-Combi', 'toevoer en retour', 'supply and return', 129, false, true], ['AVDK', 'uitblaas omhoog', 'outlet upwards', 129, true, false], ['AVDK verzonken', 'uitblaas omhoog, dichte wanden', 'outlet upwards, closed walls', 50, true, false]].flatMap(([mark, nl, en, o, open, combi], k) => [[500, 500, 3], [800, 800, 5], [1200, 800, 6], [2000, 1200, 8]].slice(k ? 1 : 0, k ? 3 : 4).map(([L, b, n]) => item(`${mark} ${L} x ${b} x ${66 + 102 * n}, ${nl}`, `${mark === 'AVDK verzonken' ? 'AVDK recessed' : mark} ${L} x ${b} x ${66 + 102 * n}, ${en}`, { L, b, n, o, open, combi }, `Waterloo ${mark} ${L} x ${b} x ${66 + 102 * n}`, [...bh(L, b), mark, 'dakkap', 'ventilatiekap'], `${mark.toLowerCase().replace(' ', '-')}-${L}x${b}`))),
  preview: 'adk-800x800', colours: painted({ donker: DARK, raster: GREY, schot: GREY }),
  sources: [W('buitenluchtroosters-en-dakkappen/adk', 'ADK', 'De grenzen van de maten, de hoogten, de oversteek en de dakopstand')],
  note: 'De hoogte loopt van 372 tot 1494 mm in stappen van 102 mm, een lamel per stap. De lamellen zijn in het model schuine blokken; de lucht gaat er in het echt tussendoor. De dakopstand is 200 mm hoog; de wanden van 40 mm zijn aangenomen.',
});

// --- Doors and walls ------------------------------------------------------------------------
const chevron = (z) => [[0, 0], ['dp / 2', 'dp * 0.42'], ['dp', 0], ['dp', 1.6], ['dp / 2', 'dp * 0.42 + 1.8'], [0, 1.6]].map(([y, v]) => [`(wd - dp) / 2 + ${y}`, `${z} + ${v}`]);
const DOOR = wide('wd', 'w', 'Dikte deur of wand', 'Thickness of the door or wall', 40, 30, 200);
const door = product('deurrooster', ['Deurrooster met V-schoepen', 'Door grille with V blades'], ['Doorstroomrooster waar je niet doorheen kijkt, voor in een deur of een dunne wand.', 'Transfer grille that cannot be seen through, for in a door or a thin wall.'], 'IfcAirTerminal', {
  parameters: [...area([425, 100, 1200], [225, 100, 550]), DOOR, PITCH, size('dp', 'd', 'Diepte van de schoepen', 'Blade depth'), flag('voor', 'Flens voor', 'Front flange'), flag('achter', 'Flens achter', 'Back flange'), BLADES, ...weighed],
  formulas: [{ parameter: 'n', expression: fit('h - 28', 'dp * 0.42 + 1.8', 's') }, WEIGHT],
  nodes: [frame('rand', { dp: 'wd / 2 - 0.2', when: 'voor' }), frame('tegenrand', { at: 'wd', dp: 'wd / 2 - 0.2', back: true, when: 'achter', neck: false }), frame('kader', { out: -12.5, ft: 0.5, at: '(wd - dp) / 2', dp: 'dp', nt: 1.4 }).flat().filter((n) => !/^kader(-zij|-vorm$|$)/.test(n.id)), row('schoep', chevron(start(0, 'h', 'dp * 0.42 + 1.8', 's')), { count: 'n', rise: 's', x0: 14, length: 'b - 28' }, ALU)],
  types: [['DVA', 'flens aan twee kanten', 'flange on both sides', 27.5, 16.3, true, true, 19], ['DVC', 'flens aan een kant', 'flange on one side', 27.5, 16.3, true, false, 19], ['DV', 'zonder flens', 'without flange', 27.5, 16.3, false, false, 19], ['NF-15', 'flens aan twee kanten, steek 15', 'flange on both sides, pitch 15', 30, 15, true, true, 21]].flatMap(([mark, nl, en, dp, s, voor, achter, g], k) => [[325, 125], [425, 225], [625, 325]].slice(k ? 1 : 0, k ? 2 : 3).map(([b, h]) => item(`${mark} ${b} x ${h}, ${nl}`, `${mark} ${b} x ${h}, ${en}`, { b, h, dp, s, voor, achter, g }, `Waterloo ${mark} ${b} x ${h}`, [...bh(b, h), mark, 'overstroomrooster', 'doorstroomrooster'], `${mark.toLowerCase()}-${b}x${h}`))),
  preview: 'dva-425x225',
  sources: [W('deur-en-wandroosters/dva', 'DV, DVA en DVC', 'De schoepen, de steek, de grenzen van de maten en het gewicht'), W('deur-en-wandroosters/nf-15', 'NF-15', 'De steek, de kleinste wanddikte en het gewicht')],
  note: `De DVA past in een deur van 30 tot 50 mm; de NF-15 vraagt minstens 35 mm. De vrije doorlaat is 41%. De NF-15 heeft in het echt twee losse rijen schoepen onder 45 graden; hij is getekend als V. ${FLANGE}`,
});

const regulated = product('overstroomrooster-regelbaar', ['Overstroomrooster, regelbaar', 'Transfer grille, adjustable'], ['Wit rooster met geperforeerde platen aan beide kanten en verstelbare schoepen ertussen.', 'White grille with perforated plates on both sides and adjustable blades between them.'], 'IfcAirTerminal', {
  parameters: [...area([425, 100, 625], [225, 100, 625]), wide('wd', 'w', 'Dikte deur of wand', 'Thickness of the door or wall', 60, 40, 300), slope('a', 'α', 'Stand van de schoepen', 'Position of the blades', 60)],
  nodes: [
    frame('rand', { dp: 'wd / 2 - 0.2' }, SHEET), frame('tegenrand', { at: 'wd', dp: 1, back: true, neck: false }, SHEET), holes('plaat', [14, 'b - 14'], [14, 'h - 14'], [1, 1.2], { nx: 30, nv: 16 }, SHEET), holes('plaat-achter', [14, 'b - 14'], [14, 'h - 14'], ['wd - 2.2', 1.2], { nx: 30, nv: 16 }, SHEET),
    ...(() => { const n = 'max(1, round((b - 34) / 33 - 0.5))'; return [pose('schoepen', { countX: n, stepX: 33, dx: `b / 2 - (${n} - 1) * 16.5`, dy: 'wd / 2' }), ...on('schoepen', upright('schoep', [turning('0', '0', 31, 2, 'a').map(([y, x]) => [x, y])], 16, 'h - 32', ALU)), cut('schoep', square(['wd / 2 - 1 - 15 * sin(a)', 'wd / 2 + 1 + 15 * sin(a)'], [16, 'h - 16']), ALU)]; })(),
  ],
  types: [[225, 125], [325, 225], [425, 225], [625, 425]].map(([b, h]) => item(`PER-OA ${b} x ${h}`, `PER-OA ${b} x ${h}`, { b, h }, `Waterloo PER-OA ${b} x ${h}`, [...bh(b, h), 'PER-OA', 'doorstroomrooster', 'deurrooster'], `per-oa-${b}x${h}`)),
  material: SHEET, preview: 'per-oa-425x225', colours: painted({ rand: WHITE, tegenrand: WHITE, plaat: WHITE, 'plaat-achter': WHITE, schoep: LIGHT }),
  sources: [W('deur-en-wandroosters/per-oa', 'PER-OA', 'De grenzen van de maten en de kleinste wanddikte')],
  note: 'De gaatjes zijn groter en in kleiner aantal getekend. Het aantal, de breedte en de vorm van de schoepen zijn aangenomen.',
});

const trough = (y0, y1, z, open) => { const [a, c] = open > 0 ? [y0, y1] : [y1, y0]; return [[a, z], [c, z], [c, `${z} + 1.5`], [`${a} + ${open * 1.5}`, `${z} + 1.5`], [`${a} + ${open * 1.5}`, `${z} + 58.5`], [c, `${z} + 58.5`], [c, `${z} + 60`], [a, `${z} + 60`]]; };
const quiet = product('deurrooster-geluiddempend', ['Deurrooster, geluiddempend', 'Door grille, sound-absorbing'], ['Doorstroomrooster met versprongen bakjes vol dempend materiaal, zodat geluid geen rechte weg heeft.', 'Transfer grille with staggered troughs of absorbing material, so that sound has no straight way through.'], 'IfcDuctSilencer', {
  parameters: [wide('b', 'b', 'Breedte', 'Width', 425, 125, 1225), whole('n', 'n', 'Aantal bakjes', 'Number of troughs', 2, 1, 11), length('h', 'h', 'Hoogte', 'Height'), size('dp', 'd', 'Diepte', 'Depth'), ...weighed],
  formulas: [{ parameter: 'h', expression: '125 + 80 * n' }, WEIGHT],
  nodes: [
    frame('rand', { out: 22.5, inn: 12.5, dp: 'dp', ft: 7.5 }), row('bak-voor', trough(0.5, '0.55 * dp', '42.5', 1), { count: 'n', rise: 80, x0: 14, length: 'b - 28' }, ALU), row('bak-achter', trough('0.45 * dp', 'dp - 0.5', '82.5', -1), { count: 'n - 1', rise: 80, x0: 14, length: 'b - 28' }, ALU),
    row('demping-voor', square([2.2, '0.4 * dp'], [44.2, 100.8]), { count: 'n', rise: 80, x0: 14, length: 'b - 28' }, WOOL), row('demping-achter', square(['0.6 * dp', 'dp - 2.2'], [84.2, 140.8]), { count: 'n - 1', rise: 80, x0: 14, length: 'b - 28' }, WOOL),
  ],
  types: [['DSR-40', 40, 15], ['DSR-55', 52.5, 14.5], ['DSR-55-40', 76.5, 22], ['DSR-110', 110, 25.5]].flatMap(([mark, dp, g]) => [[425, 285], [825, 445]].map(([b, h]) => item(`${mark} ${b} x ${h}`, `${mark} ${b} x ${h}`, { b, n: (h - 125) / 80, dp, g }, `Waterloo ${mark} ${b} x ${h}`, [...bh(b, h), mark, 'DSR', 'akoestisch rooster', 'overstroomrooster'], `${mark.toLowerCase()}-${b}x${h}`))),
  sources: [W('deur-en-wandroosters/dsr', 'DSR', 'De diepte, de flens, de grenzen van de maten en het gewicht')],
  note: 'De hoogte loopt van 125 tot 1005 mm in stappen van 80 mm. De vrije doorlaat is 23%. De bakjes van 60 mm met een steek van 80 mm staan op de tekening van de DSR-40; bij de andere diepten zijn ze op dezelfde manier getekend.',
});

const LAMELLA = `max(2, round((h - 12) / 18))`;
const fire = product('overstroomrooster-brandwerend', ['Overstroomrooster, brandwerend', 'Transfer grille, fire-resistant'], ['Rooster met strippen die bij brand opzwellen en de opening sluiten.', 'Grille with strips that swell in a fire and shut the opening.'], 'IfcDamper', {
  parameters: [...area([400, 100, 600], [200, 100, 600]), size('dp', 'd', 'Diepte', 'Depth'), flag('voor', 'Plaat voor', 'Front plate'), flag('achter', 'Plaat achter', 'Back plate'), ...weighed], formulas: [WEIGHT],
  nodes: [
    row('kader', square([0, 'dp'], [1, 7]), { count: 2, rise: 'h - 8', x0: 1, length: 'b - 2' }, PLAIN), box('kader-zij-1', [1, 7], [0, 'dp'], [7, 'h - 7'], PLAIN), box('kader-zij-2', ['b - 7', 'b - 1'], [0, 'dp'], [7, 'h - 7'], PLAIN), row('strip', square([0, 'dp'], ['(h - 14) / LAMS + 4', '(h - 14) / LAMS + 10'].map((v) => v.replace('LAMS', LAMELLA))), { count: `${LAMELLA} - 1`, rise: `(h - 14) / ${LAMELLA}`, x0: 7, length: 'b - 14' }, PLAIN),
    pose('middens', { countX: 'max(0, round(b / 200) - 1)', stepX: 'b / max(1, round(b / 200))', dx: 'b / max(1, round(b / 200))' }), ...on('middens', box('tussenstijl', [-3, 3], [1, 'dp - 1'], [7, 'h - 7'], PLAIN)),
    frame('rand', { out: 20, inn: 2, ft: 1.5, at: -5, dp: 5, when: 'voor' }, SHEET), holes('plaat', [4, 'b - 4'], [4, 'h - 4'], [-4.5, 1], { nx: 40, nv: 24, when: 'voor' }, SHEET), frame('tegenrand', { at: 'dp + 5', out: 20, inn: 2, ft: 1.5, dp: 1, back: true, neck: false, when: 'achter' }, SHEET), holes('plaat-achter', [4, 'b - 4'], [4, 'h - 4'], ['dp + 3.5', 1], { nx: 40, nv: 24, when: 'achter' }, SHEET),
  ],
  types: [['LVV-40', 'zonder plaat', 'without plate', false, false, 24], ['LVV-40CP', 'plaat aan een kant', 'plate on one side', true, false, 29], ['LVV-40AP', 'plaat aan twee kanten', 'plate on both sides', true, true, 34]].flatMap(([mark, nl, en, voor, achter, g]) => [[200, 200], [400, 200], [600, 600]].map(([b, h]) => item(`${mark} ${b} x ${h}, ${nl}`, `${mark} ${b} x ${h}, ${en}`, { b, h, dp: 40, voor, achter, g }, `Waterloo ${mark} ${b} x ${h}`, [...bh(b, h), mark, 'LVV', 'brandrooster', 'brandwerend rooster'], `${mark.toLowerCase()}-${b}x${h}`))),
  material: PLAIN, preview: 'lvv-40-400x200', colours: painted({ kader: GREY, strip: GREY, tussenstijl: GREY, rand: WHITE, tegenrand: WHITE, plaat: WHITE, 'plaat-achter': WHITE }),
  sources: [W('brandwerende-producten/lvv-lvc-lvh', 'LVV, LVC en LVH', 'De diepte, de flens, de grenzen van de maten, de platen en het gewicht')],
  note: 'Kijk voor de brandwerendheid per wand en montagehoogte in de documentatie van de fabrikant. Er is ook een ronde uitvoering en een zwaardere tot 1200 x 2400 mm voor vloeren. De steek en de dikte van de strippen zijn van de tekening afgeleid.',
});

// --- Floors ---------------------------------------------------------------------------------
// The floor is z = 0; the grille lies in it.
const across = 'max(1, round((L - 2 * i - 6) / s - 0.5))';
const floor = product('vloerrooster-loopvast', ['Vloerrooster, beloopbaar', 'Floor grille, walkable'], ['Aluminium rooster dat vlak in de vloer ligt en waar je overheen loopt; ook als tegel in een verhoogde vloer.', 'Aluminium grille flush in the floor that can be walked on; also as a tile in a raised floor.'], 'IfcAirTerminal', {
  parameters: [wide('L', 'L', 'Lengte', 'Length', 600, 125, 1500), wide('b', 'b', 'Breedte', 'Width', 300, 75, 610), PITCH, steep('a', 'α', 'Helling van de staven', 'Slope of the bars'), size('hh', 'h', 'Inbouwhoogte', 'Built-in height'), size('u', 'u', 'Flens buiten de maat', 'Flange outside the size', { minimum: -10 }), size('i', 'i', 'Rand', 'Edge'), flag('dwars', 'Staven dwars', 'Bars across'), many('n', 'n', 'Aantal staven', 'Number of bars'), size('g', 'g', 'Gewicht per oppervlak', 'Weight per area', { kind: 'number', unit: 'kg/m2' }), weighed[1]],
  formulas: [{ parameter: 'n', expression: `if(dwars, ${across}, max(1, round((b - 2 * i - 6) / s - 0.5)))` }, { parameter: 'm', expression: 'g * b * L / 1000000' }],
  nodes: [
    row('rand', square(['-u', 'i'], [-4, 0]), { count: 2, step: 'b - i + u', x0: '-u', length: 'L + 2 * u' }, ALU), row('rand-wand', square(['i', 'i + 3'], ['-hh', -4]), { count: 2, step: 'b - 2 * i - 3', x0: 'i', length: 'L - 2 * i' }, ALU), box('rand-zij-1', ['-u', 'i'], ['i', 'b - i'], [-4, 0], ALU), box('rand-zij-2', ['L - i', 'L + u'], ['i', 'b - i'], [-4, 0], ALU), box('rand-wand-zij-1', ['i', 'i + 3'], ['i + 3', 'b - i - 3'], ['-hh', -4], ALU), box('rand-wand-zij-2', ['L - i - 3', 'L - i'], ['i + 3', 'b - i - 3'], ['-hh', -4], ALU),
    row('staaf', [[-2.5, 0], [2.5, 0], [2.5, -4], ['0.8 + 16 * tan(a)', -20], ['-0.8 + 16 * tan(a)', -20], [-2.5, -4]].map(([y, z]) => [`b / 2 - (n - 1) * s / 2 + ${y}`, z]), { count: 'if(dwars, 0, n)', step: 's', x0: 'i + 3', length: 'L - 2 * i - 6' }, ALU),
    row('staaf-dwars', square(['i + 3', 'b - i - 3'], [-20, 0]), { count: 1, x0: 'L / 2 - (n - 1) * s / 2 - 1.5', length: 3, countX: 'if(dwars, n, 0)', stepX: 's' }, ALU),
    pose('spanners', { countX: 'if(dwars, 0, max(1, round(L / 200)))', stepX: 'L / max(1, round(L / 200))', dx: 'L / max(1, round(L / 200)) / 2' }), ...on('spanners', box('trekstaaf', [-3, 3], ['i + 3', 'b - i - 3'], [-16, -10], ALU)),
  ],
  types: [...[['ACG1-12', 0, 12.5, 19, false], ['ACG1-15', 0, 15, 17, false], ['ACG1-20', 0, 20, 14, false], ['ACG15-12', 15, 12.5, 17, false], ['ACG15-15', 15, 15, 15, false], ['ACG15-20', 15, 20, 12.5, false], ['ACGV1-12', 0, 12.5, 19, true], ['ACGV1-15', 0, 15, 17, true]].map(([mark, a, s, g, dwars]) => item(`${mark}, verzonken met flens`, `${mark}, recessed with flange`, { L: 600, b: 300, s, a, hh: 22, u: 25, i: 12.5, dwars, g }, `Waterloo ${mark} 600 x 300`, [mark, mark.split(/\d/)[0], ...bh(600, 300), 'convectorrooster', 'vloerrooster'], mark.toLowerCase())),
    ...[['ACG22E1-12', 0, 12.5, 20, 22], ['ACG40E1-12', 0, 12.5, 20, 40], ['ACG40E1-20', 0, 20, 15, 40], ['ACG40E15-15', 15, 15, 16, 40]].map(([mark, a, s, g, hh]) => item(`${mark}, tegel verhoogde vloer`, `${mark}, raised floor tile`, { L: 600, b: 600, s, a, hh, u: 0, i: 8, dwars: false, g }, `Waterloo ${mark} 600 x 600`, [mark, 'ACGE', ...bh(600, 600), 'computervloer', 'vloertegel'], mark.toLowerCase()))],
  sources: [W('vloerroosters/acg-acgv', 'ACG en ACGV', 'De steek, de staven, de flens, de inbouwhoogte, de grenzen van de maten en het gewicht'), W('vloerroosters/acge', 'ACGE', 'De uitvoering voor een verhoogde vloer')],
  note: 'De ACG is er van 125 x 75 tot 1500 x 425 mm, de ACGE van 200 x 200 tot 610 x 610 mm. De grootste voetbelasting hangt af van de breedte: van een ACG 960 kg bij 100 mm, 480 kg bij 200 mm en 320 kg bij 300 mm. De vorm van de staven, de trekstaven en de randdikte zijn aangenomen.',
});

const slots = (r0, r1, n, w) => Array.from({ length: n }, (_, i) => (i * 2 * Math.PI) / n).map((v) => { const [c, s] = [Math.cos(v), Math.sin(v)]; const put = (r, side, lean) => [r * c - (side + lean) * s, r * s + (side + lean) * c].map((x) => x.toFixed(2)); return [put(r0, -w / 2, 0), put(r1, -w / 2, 10), put(r1, w / 2, 10), put(r0, w / 2, 0)]; });
const swirl = product('vloerrooster-rond', ['Vloerrooster, rond', 'Floor diffuser, round'], ['Kunststof wervelrooster voor in een verhoogde vloer, met een vuilvanger eronder.', 'Plastic swirl diffuser for in a raised floor, with a dirt trap below it.'], 'IfcAirTerminal', {
  parameters: [size('d', 'd', 'Buitendiameter', 'Outside diameter'), size('s', 's', 'Sparing', 'Opening'), size('hh', 'h', 'Inbouwdiepte', 'Built-in depth'), size('k', 'k', 'Diameter klemring', 'Diameter of the clamping ring'), flag('koker', 'Met mantel', 'With sleeve')],
  nodes: [
    upright('deksel', [ringOf(98, 48), ...slots(28, 88, 24, 5)], 0, 4, PLAIN), cut('deksel', square([-98, -88], [0, 4]), PLAIN), cut('deksel-b', square([88, 98], [0, 4]), PLAIN), cut('deksel-c', square([-28, 28], [0, 4]), PLAIN),
    spun('rand', [[0, 98.5], [4, 98.5], [2.5, 'd / 2'], [0, 'd / 2']], PLAIN), spun('mand', [['-hh', 0], ['-hh', 78], ['-hh + 30', 88], [0, 98.5], [0, 95.5], ['-hh + 31', 85], ['3 - hh', 75.5], ['3 - hh', 0]], PLAIN),
    pose('klem', { countX: 'if(koker, 0, 1)' }), ...on('klem', node('klemring', 'turnUp', { section: [[-46, 99.5], [-30, 'k / 2'], [-27, 'k / 2'], [-42, 99.5]] }, { material: PLAIN })), ...[1, -1].map((s, i) => row(`klem-${i + 1}`, [[`${s} * 99.5`, -46], [`${s} * k / 2`, -30], [`${s} * k / 2`, -27], [`${s} * 99.5`, -42]].slice().sort(() => 0), { count: 'if(koker, 0, 1)', x0: -0.4, length: 0.8 }, PLAIN)),
    pose('huls', { countX: 'if(koker, 1, 0)' }), ...on('huls', node('mantel', 'turnUp', { section: [['0 - hh - 5', 's / 2 - 3'], ['0 - hh - 5', 's / 2'], [0, 's / 2'], [0, 's / 2 - 3']] }, { material: PLAIN })), row('huls-snede', square(['0 - s / 2', '3 - s / 2'], ['0 - hh - 5', 0]), { count: 'if(koker, 2, 0)', step: 's - 3', x0: -0.4, length: 0.8 }, PLAIN),
  ],
  types: [item('WFO Ø225, met klemring', 'WFO Ø225, with clamping ring', { d: 225, s: 211, hh: 129, k: 299, koker: false }, 'Waterloo WFO', ['WFO', 'Ø225', 'wervelrooster', 'computervloer'], 'wfo-225'), item('WFOS Ø230, met mantel', 'WFOS Ø230, with sleeve', { d: 230, s: 215, hh: 145, k: 215.5, koker: true }, 'Waterloo WFOS', ['WFOS', 'Ø230', 'wervelrooster', 'betonvloer'], 'wfos-230')],
  material: PLAIN, colours: { ...painted({ deksel: GREY, rand: GREY }), mand: DARK, klemring: DARK, mantel: DARK },
  sources: [W('vloerroosters/wfo', 'WFO', 'De diameters, de sparing, de inbouwdiepte en de vloerdikte')],
  note: 'De WFO klemt in een vloer van 23 tot 50 mm dik en draagt 500 kg. De sleuven, de korf en de klemring zijn een algemene vorm.',
});

// --- Large rooms ----------------------------------------------------------------------------
const jet = product('straalrooster', ['Straalrooster met ringen', 'Jet diffuser with rings'], ['Rooster met kegelvormige ringen voor hoge hallen; de ringen staan recht of gespreid.', 'Diffuser with conical rings for high halls; the rings blow straight or spread.'], 'IfcAirTerminal', {
  parameters: [size('A', 'A', 'Breedte plaat', 'Plate width'), size('k', 'K', 'Diameter ring', 'Ring diameter'), size('F', 'F', 'Halsdiameter', 'Neck diameter'), size('E', 'E', 'Diepte achter de plaat', 'Depth behind the plate'), size('c', 'C', 'Diepte voor de plaat', 'Depth in front of the plate'), mass],
  nodes: [
    holed('plaat', 'A / 2', 'k / 2', 0, 1.5, ALU), spun('hals', shell([[0, 'k / 2 + 6'], [3, 'k / 2 - 6'], [14, 'F / 2'], ['0.55 * E', 'F / 2']], 1.5, -1.5).map(([z, r]) => [z, r]), ALU),
    ...[0.86, 0.64, 0.42].map((f, i) => spun(`ring-${i + 1}`, shell([[`-c * ${(1 - i * 0.12).toFixed(2)}`, `${f} * F / 2`], [`${(0.35 + 0.1 * i).toFixed(2)} * E`, `${f} * F / 2 * 0.86`], [`${(0.7 + 0.13 * i).toFixed(2)} * E`, `${f} * F / 2 * 0.66`]], 1.5, 1.5), ALU)), spun('kern', [['-c * 0.6', 0], ['-c * 0.6', '0.1 * F'], ['E - 2', '0.06 * F'], ['E - 2', 0]], ALU), bar('spaak', [['-F / 2 + 1', '0.45 * E'], ['F / 2 - 1', '0.45 * E']], 5, ALU), bar('spaak-dwars', [['-F / 2 + 1', '0.45 * E'], ['F / 2 - 1', '0.45 * E']], 4.8, ALU, { out: true }),
  ],
  types: [[200, 299, 100, 238, 198, 20, 1.6], [250, 349, 112, 288, 248, 26, 2.5], [315, 399, 144, 353, 313, 28, 4.2], [380, 449, 158, 418, 378, 30, 5.3]].map(([d, A, E, k, F, c, m]) => item(`RWH ${d}, vierkante plaat ${A} x ${A}`, `RWH ${d}, square plate ${A} x ${A}`, { A, E, k, F, c, m }, `Waterloo RWH ${d}`, [`${d}`, `Ø${d}`, 'RWH', ...bh(A, A), 'jetrooster', 'industrieel rooster'], `rwh-${d}`)),
  colours: painted({ plaat: LIGHT }),
  sources: [W('industriele-roosters/rwh', 'RWH', 'De maten van plaat, hals en ringen en het gewicht')],
  note: 'Er is ook een uitvoering zonder plaat en een met twee tot vier roosters naast elkaar. Het aantal ringen, hun vorm en de plaatdikte zijn van de tekening afgeleid.',
});

const nozzle = product('straalmondstuk', ['Straalmondstuk, verstelbaar', 'Jet nozzle, adjustable'], ['Mondstuk dat lucht ver in een grote ruimte blaast; de straal is 30 graden te richten.', 'Nozzle that throws air far into a large room; the jet can be aimed over 30 degrees.'], 'IfcAirTerminal', {
  parameters: [size('d1', 'D_1', 'Diameter hals', 'Neck diameter'), size('d2', 'D_2', 'Diameter mond', 'Mouth diameter'), size('d3', 'D_3', 'Diameter flens', 'Flange diameter'), size('l', 'L_1', 'Diepte', 'Depth'), slope('a', 'α', 'Richting van de straal', 'Direction of the jet', 0, 0, 30)],
  nodes: [
    spun('flens', shell([[-6, 'd3 / 2'], [-10, '0.44 * d3'], [0, 'd1 / 2 + 1'], ['0.25 * l', 'd1 / 2 - 1'], ['l - 10', 'd1 / 2 - 1']], 1.5, 1), ALU),
    node('mondstuk', 'turnUp', { section: shell([[-14, 'd2 / 2 + 3'], ['-0.05 * l', 'd2 / 2'], ['0.2 * l', '0.5 * d2 / 2 + 0.5 * 0.42 * d1'], ['0.42 * l', '0.45 * d1']], 1.5, -1.5), lean: 'a', swing: 0 }, { material: ALU }),
    ...[1, -1].map((s, i) => cut(`mondstuk-${i + 1}`, shell([[-14, 'd2 / 2 + 3'], ['-0.05 * l', 'd2 / 2'], ['0.2 * l', '0.5 * d2 / 2 + 0.5 * 0.42 * d1'], ['0.42 * l', '0.45 * d1']], 1.5, -1.5).map(([z, r]) => [`${s} * (${r}) * cos(a) + (${z}) * sin(a)`, `(${z}) * cos(a) - ${s} * (${r}) * sin(a)`]), ALU)),
  ],
  types: [[100, 98, 50, 135, 79], [125, 123, 64, 169, 89], [160, 148, 72, 196, 118], [200, 199, 108, 255, 138], [250, 248, 136, 300, 178], [315, 313, 174, 384, 195], [400, 398, 230, 462, 214]].map(([d, d1, d2, d3, l]) => item(`SAP-Z ${d}`, `SAP-Z ${d}`, { d1, d2, d3, l }, `Waterloo SAP-Z ${d}`, [`${d}`, `Ø${d}`, 'SAP-Z', 'nozzle', 'weitwerper', 'weitstraler'], `sap-z-${d}`)),
  preview: 'sap-z-200', colours: painted({ flens: WHITE, mondstuk: WHITE }),
  sources: [W('industriele-roosters/sap-nozzles', 'SAP-Z', 'De diameters, de diepte en de hoek')],
  note: 'De plaatdikte en de ronding van het mondstuk zijn van de tekening afgeleid. De straal is ook met een motor te richten.',
});
const bell = [[0, 1], [0.04, 0.72], [0.15, 0.48], [0.35, 0.25], [0.6, 0.1], [1, 0]];
const fixed = product('straalmondstuk-vast', ['Straalmondstuk, vast', 'Jet nozzle, fixed'], ['Vast aluminium mondstuk met een vloeiende hals, voor een lange worp.', 'Fixed aluminium nozzle with a smooth throat, for a long throw.'], 'IfcAirTerminal', {
  parameters: [size('d', 'd', 'Diameter mond', 'Mouth diameter'), size('D', 'D', 'Diameter flens', 'Flange diameter'), size('k', 'D_1', 'Steekcirkel', 'Bolt circle'), size('A', 'A', 'Sparing', 'Opening'), size('l', 'L', 'Lengte', 'Length')],
  nodes: [spun('mondstuk', shell([[0, 'A / 2'], ...bell.slice(1).map(([z, r]) => [`${z} * l`, `d / 2 + ${r} * (A - d) / 2`])], 1.5, 1.5), ALU), upright('flens', [ringOf('D / 2', 48), ringOf('A / 2', 48), ...Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3).map((v) => ringOf(1.8, 8, [`${Math.cos(v).toFixed(5)} * k / 2`, `${Math.sin(v).toFixed(5)} * k / 2`]))], -2, 2, ALU), cut('flens-a', square(['A / 2', 'D / 2'], [-2, 0]), ALU), cut('flens-b', square(['-D / 2', '-A / 2'], [-2, 0]), ALU)],
  types: [[50, 130, 105, 100, 105], [75, 180, 156, 150, 157], [100, 240, 210, 200, 210], [125, 330, 295, 285, 240], [150, 350, 310, 300, 290], [175, 350, 310, 300, 190], [200, 440, 460, 450, 380]].filter(([, D, k]) => k < D).map(([d, D, k, A, l]) => item(`SAP-F ${d}`, `SAP-F ${d}`, { d, D, k, A, l }, `Waterloo SAP-F ${d}`, [`${d}`, `Ø${d}`, 'SAP-F', 'nozzle', 'weitwerper'], `sap-f-${d}`)),
  preview: 'sap-f-100', colours: painted({ flens: WHITE, mondstuk: WHITE }),
  sources: [W('industriele-roosters/sap-nozzles', 'SAP-F', 'De diameters en de lengte')],
  note: 'De maat 200 ontbreekt: in de tabel is de steekcirkel daar groter dan de flens. Het aantal gaten, de plaatdikte en de ronding zijn aangenomen.',
});

export const FAMILIES = tidy([adjustable, linear, perforated, ceiling, dish, hatch, plenum, louvre, acoustic, pivoting, roof, door, regulated, quiet, fire, floor, swirl, jet, nozzle, fixed]);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-grilles.mjs')) writeFamilies(FAMILIES);
