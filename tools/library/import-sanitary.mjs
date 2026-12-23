// Makes sanitary ware. Sizes and article numbers
// were read from the source; the shapes are our own.
//   node tools/library/import-sanitary.mjs
// The finished wall is y = 0 and the finished floor z = 0; a thing on the wall comes towards the viewer, to -y.
import { DATE, B, H, IFC, SFB, box, documentOf, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { BUILD, FLUSH, FLUSH_COLOURS, FRAME, FRAME_COLOURS, ROOM } from './import-geberit.mjs';
import { CHROME, PLAIN, PLAIN_NOTE, STEEL, WHITE, bar, knob, loft, plate, post, ring } from './shapes.mjs';

const TUTORIAL = { name: 'BIM Tutorials, Revit-bibliotheek 2024, vaste voorzieningen', consulted: DATE };
/** The frame is one size here, behind the bowl. */
const fixed = (list) => [list].flat(9).map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.loops ? { ...i, loops: i.loops.map((l) => l.map(({ x, y }) => ({ x: sized(x), y: sized(y) }))) } : i.expression ? { ...i, expression: sized(i.expression) } : i)) }));
const sized = (text) => text.replace(/\bbf\b/g, '500').replace(/\bhf\b/g, '1120');
const GEBERIT = { name: 'Geberit, Revit-bibliotheek Sanitairsystemen 2017', url: 'https://www.geberit.nl/', consulted: DATE };
const ware = (id, name, text, ifc, lod, preview, parameters, nodes, types, sources, note, material = WHITE) => ({
  colours: hues(id, nodes.flat(9)),
  id, name, text, folder: '74-sanitair', category: 'plumbing', lod, preview, material, classification: [IFC(ifc), SFB('74.1')], parameters, nodes: nodes.flat(9), types, note, sources,
});
const BY = { [WHITE]: [0.96, 0.96, 0.95, 0.85], [CHROME]: [0.8, 0.82, 0.85, 1], [STEEL]: [0.7, 0.71, 0.73, 0.6], 'metaal-koper': [0.78, 0.45, 0.25, 0.8] };
const [NAVY, RED, BLUE, GREY, SEAT] = [[0.12, 0.25, 0.45, 0.4], [0.78, 0.16, 0.13, 0.5], [0.13, 0.36, 0.7, 0.5], [0.3, 0.32, 0.35, 0.3], [0.93, 0.93, 0.92, 0.6]];
/** Colours that differ from what the material says. */
const MORE = {
  '': { zitting: SEAT, deksel: SEAT, slang: [0.62, 0.64, 0.67, 0.8], 'stopkraan-warm': RED, 'stopkraan-koud': BLUE },
  'toilet-miva': { zitting: NAVY, deksel: NAVY, 'beugel-links': NAVY, 'beugel-rechts': NAVY }, toiletbeugel: { beugel: NAVY }, douchezitje: { zitting: NAVY },
  schaamschot: { schot: [0.36, 0.62, 0.6, 0.6] }, 'close-in-boiler': { boiler: [0.9, 0.91, 0.92, 0.5], knop: RED },
};
const hues = (id, nodes) => ({
  ...Object.fromEntries(nodes.map((n) => [n.id, BY[n.inputs.find((i) => i.name === 'material')?.text]]).filter(([, c]) => c)),
  ...Object.fromEntries(Object.entries({ ...FRAME_COLOURS, ...FLUSH_COLOURS, ...MORE[''], ...(MORE[id] ?? {}) }).filter(([k]) => nodes.some((n) => n.id === k || n.id.replace(/-\d+$/, '') === k))),
});
const tutorial = (use) => [{ ...TUTORIAL, use }];
const geberit = (use) => [{ ...GEBERIT, use }];

const DEPTH = size('l', 'd', 'Diepte', 'Depth');
const TOP = (value, least) => free('zh', 'z', 'Hoogte bovenkant boven de vloer', 'Height of the top above the floor', value, least);

/** A mixer on a basin, its foot at (x, y, z). */
const mixer = (id, y, z, { dx = 0, high = 110, reach = 110 } = {}) => [
  post(id, [[0, 0], [0, 25], [6, 25], [6, 20], [high, 20], [high + 6, 14], [high + 6, 0]], CHROME, { dx, dy: y, dz: z }),
  bar(`${id}-uitloop`, [[0, high - 30], [-reach, high - 45], [-reach, high - 62]], 20, CHROME, { out: true, r: 14, dx, dy: y, dz: z }),
  bar(`${id}-hendel`, [[0, high + 8], [-85, high + 30]], 10, CHROME, { out: true, dx, dy: y, dz: z }),
];
/** A bottle trap below a waste at (0, y, z), with its pipe to the wall. */
const trap = (y, z) => [
  post('afvoerplug', [[-60, 0], [-60, 16], [4, 16], [4, 30], [8, 30], [8, 0]], CHROME, { dy: y, dz: z }),
  post('sifon', [[-200, 0], [-200, 30], [-192, 36], [-90, 36], [-60, 19], [-60, 0]], CHROME, { dy: y, dz: z }),
  bar('sifonbuis', [[`${y} + 30`, `${z} - 110`], [0, `${z} - 110`]], 32, CHROME, { out: true }),
  knob('rozet', [[-8, 0], [-8, 30], [-1, 36], [0, 36], [0, 0]], CHROME, { dz: `${z} - 110` }),
];
/** An angle valve on the wall at (x, z). */
const valve = (id, dx, dz) => [
  knob(id, [[-55, 0], [-55, 10], [-34, 10], [-34, 8], [-8, 8], [-6, 24], [0, 24], [0, 0]], CHROME, { dx, dz }),
  post(`${id}-uit`, [[0, 0], [0, 7], [34, 7], [34, 0]], CHROME, { dx, dy: -44, dz: `${dz} + 6` }),
];

// Wall-hung toilet: the outside from its foot up to the rim, then down into the bowl.
const BOWL = loft('pot', [
  ring('zh - 345', 0, '-0.40 * l', '0.52 * b', 7, 3), ring('zh - 335', 0, '-0.42 * l', '0.55 * b', 7, 3), ring('zh - 250', 0, '-0.47 * l', '0.58 * b', 7, 2.8), ring('zh - 170', 0, '-0.62 * l', '0.68 * b', 7, 2.5),
  ring('zh - 100', 0, '-0.85 * l', '0.86 * b', 7, 2.3), ring('zh - 50', 0, '-0.96 * l', '0.97 * b', 7, 2.2), ring('zh - 12', 0, '-l', 'b', 7, 2.2), ring('zh', -4, '8 - l', 'b - 12', 7, 2.2),
  ring('zh', '-0.24 * l', '45 - l', 'b - 90', 2.4, 2.1), ring('zh - 25', '-0.25 * l', '52 - l', 'b - 104', 2.4, 2.1), ring('zh - 110', '-0.32 * l', '-0.78 * l', '0.52 * b', 2.2, 2), ring('zh - 175', '-0.38 * l', '-0.64 * l', '0.32 * b', 2, 2),
], WHITE);
const seatAt = (z) => [
  loft('zitting', [ring(z, '-0.13 * l', '2 - l', 'b - 6', 3.2, 2.2), ring(`${z} + 14`, '-0.13 * l', '4 - l', 'b - 10', 3.2, 2.2), ring(`${z} + 18`, '-0.14 * l', '16 - l', 'b - 34', 3.2, 2.2), ring(`${z} + 14`, '-0.26 * l', '62 - l', 'b - 124', 2.4, 2.1), ring(z, '-0.26 * l', '58 - l', 'b - 116', 2.4, 2.1)], PLAIN, 'ring'),
  plate('deksel', [...Array.from({ length: 25 }, (_, i) => (i * Math.PI) / 24).map((a) => [`${(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8).toFixed(6)} * (b / 2 - 3)`, `0.42 * l + ${(Math.sin(a) ** 0.9).toFixed(6)} * 0.44 * l`]), ['3 - b / 2', 0], ['b / 2 - 3', 0]], '-0.10 * l', 14, PLAIN, `${z} + 6`),
  bar('scharnier', [['-0.28 * b', 0], ['0.28 * b', 0]], 14, CHROME, { dy: '-0.10 * l - 4', dz: `${z} + 9` }),
];
const TOILETS = [[355, 530], [360, 480], [370, 560]];
const toilet = (nl, en) => TOILETS.map(([b, l]) => type(`${nl} ${b} x ${l}`, `${en} ${b} x ${l}`, { b, l }, [`${b}x${l}`, 'wc', 'toilet', 'hangend toilet']));
const wash = (nl, en, list, more = []) => list.map(([b, l]) => type(`${nl} ${b} x ${l}`, `${en} ${b} x ${l}`, { b, l }, [`${b}x${l}`, ...more]));
/** A basin with a hollow bowl: `nb` and `nf` are how square its back and front are. */
const basin = (nb, nf, deep = 'hk') => loft('wastafel', [
  ring(`zh - ${deep}`, 0, '-0.62 * l', '0.52 * b', nb, nf), ring(`zh - ${deep} + 8`, 0, '-0.66 * l', '0.56 * b', nb, nf), ring(`zh - 0.55 * ${deep}`, 0, '-0.92 * l', '0.90 * b', nb, nf), ring('zh - 40', 0, '-l', 'b', nb, nf), ring('zh - 6', 0, '-l', 'b', nb, nf), ring('zh', -3, '5 - l', 'b - 10', nb, nf),
  ring('zh', '-0.24 * l', '32 - l', 'b - 70', Math.min(nb, 4), nf), ring('zh - 15', '-0.25 * l', '38 - l', 'b - 84', Math.min(nb, 4), nf), ring(`zh - 0.5 * ${deep}`, '-0.31 * l', '-0.80 * l', '0.62 * b', Math.min(nb, 3), nf), ring(`zh - ${deep} + 22`, '-0.44 * l', '-0.62 * l', '0.22 * b', 2, 2),
], WHITE);
const BASIN = (z, h) => [B, DEPTH, TOP(z, 600), free('hk', 'h_k', 'Hoogte wastafel', 'Height of the basin', h, 90)];
const VALVES = [...valve('stopkraan-warm', -90, 'zh - 330'), ...valve('stopkraan-koud', 90, 'zh - 330')];
const washed = (deep = 'hk') => [mixer('kraan', '-0.12 * l', 'zh'), trap('-0.53 * l', `zh - ${deep} + 14`), VALVES];
const grip = (side) => { const x = side === 'links' ? '-a' : 'a'; return [
  bar(`beugel-${side}`, [[-8, 'zb'], ['-lb', 'zb'], ['-lb', 'zb - 170'], [-8, 'zb - 170']], 32, STEEL, { out: true, r: 70, di: 28, dx: x }),
  box(`wandplaat-${side}`, [`${x} - 45`, `${x} + 45`], [-8, 0], ['zb - 210', 'zb + 40'], STEEL)]; };
const GRIPS = [free('a', 'a', 'Afstand beugel tot hart toilet', 'Distance from a rail to the middle', 350, 300), free('zb', 'z_b', 'Hoogte beugel', 'Height of the rail', 750, 500), free('lb', 'l_b', 'Lengte beugel', 'Length of the rail', 850, 500)];
const SHAPE = PLAIN_NOTE;
const HIDDEN = 'De wand zelf is niet getekend.';

const TOILET = [
  ware('wandcloset', ['Wandcloset', 'Wall-hung toilet'], ['Toiletpot aan de wand met een zitting en een deksel.', 'Wall-hung toilet bowl with a seat and a lid.'], 'IfcSanitaryTerminal', 300, '355x530', [B, DEPTH, TOP(420, 350)],
    [BOWL, seatAt('zh')], toilet('Wandcloset', 'Wall-hung toilet'), tutorial('De breedte en de montagehoogte van 420 mm'), `${SHAPE} De andere maten zijn een gangbare keuze.`),
  ware('toilet-inbouwreservoir', ['Toilet met inbouwreservoir', 'Toilet with concealed cistern'], ['Wandcloset met het frame, het reservoir en de leidingen in de wand en een bedieningsplaat ervoor.', 'Wall-hung toilet with the frame, the cistern and the pipes in the wall and a flush plate in front.'], 'IfcSanitaryTerminal', 300, '355x530',
    [B, DEPTH, TOP(420, 380), ROOM, BUILD],
    [BOWL, seatAt('zh'), FRAME.map(fixed), FLUSH], toilet('Toilet met inbouwreservoir', 'Toilet with concealed cistern'), [...tutorial('De opbouw van toilet, frame en plaat, de afstand van 25 mm en de montagehoogte'), ...geberit('De maten van het frame en de bedieningsplaat')], `${SHAPE} ${HIDDEN} De plaats van de leidingen in het frame is een aanname.`),
  ware('toilet-miva', ['Toilet voor mindervaliden', 'Accessible toilet'], ['Verlengd en verhoogd wandcloset met inbouwreservoir en twee opklapbare beugels.', 'Longer and higher wall-hung toilet with a concealed cistern and two folding rails.'], 'IfcSanitaryTerminal', 300, '355x700',
    [B, DEPTH, TOP(480, 420), ...GRIPS, ROOM, BUILD],
    [BOWL, seatAt('zh'), FRAME.map(fixed), FLUSH, grip('links'), grip('rechts')], [type('Toilet voor mindervaliden 355 x 700', 'Accessible toilet 355 x 700', { b: 355, l: 700 }, ['355x700', 'MIVA', 'invalidentoilet', 'rolstoeltoilet'])], tutorial('De opbouw met twee beugels en een inbouwreservoir'), `${SHAPE} De diepte, de zithoogte en de plaats van de beugels zijn een gangbare keuze; toets ze aan de eisen voor het gebouw.`),
  ware('toilet-staand', ['Staand toilet met reservoir', 'Close-coupled toilet'], ['Toilet op de vloer met het reservoir achter op de pot.', 'Toilet on the floor with the cistern at the back of the bowl.'], 'IfcSanitaryTerminal', 300, '360x660', [B, DEPTH, TOP(400, 380), free('hr', 'h_r', 'Hoogte reservoir', 'Height of the cistern', 380, 200)],
    [loft('pot', [ring(0, -90, '-0.68 * l', '0.62 * b', 5, 2.6), ring(20, -90, '-0.68 * l', '0.60 * b', 5, 2.6), ring('0.45 * zh', -70, '-0.70 * l', '0.56 * b', 5, 2.4), ring('0.72 * zh', -10, '-0.90 * l', '0.84 * b', 6, 2.2), ring('zh - 12', 0, '-l', 'b', 7, 2.2), ring('zh', -4, '8 - l', 'b - 12', 7, 2.2),
      ring('zh', '-0.40 * l', '45 - l', 'b - 90', 2.4, 2.1), ring('zh - 25', '-0.41 * l', '52 - l', 'b - 104', 2.4, 2.1), ring('zh - 110', '-0.46 * l', '-0.80 * l', '0.50 * b', 2.2, 2), ring('zh - 175', '-0.50 * l', '-0.68 * l', '0.30 * b', 2, 2)], WHITE),
    loft('zitting', [ring('zh', '-0.32 * l', '2 - l', 'b - 6', 3.2, 2.2), ring('zh + 16', '-0.32 * l', '4 - l', 'b - 10', 3.2, 2.2), ring('zh + 18', '-0.33 * l', '16 - l', 'b - 34', 3.2, 2.2), ring('zh + 14', '-0.42 * l', '62 - l', 'b - 124', 2.4, 2.1), ring('zh', '-0.42 * l', '58 - l', 'b - 116', 2.4, 2.1)], PLAIN, 'ring'),
    loft('reservoir', [ring('zh', -5, -165, '0.94 * b', 9), ring('zh + 20', -3, -172, '0.98 * b', 9), ring('zh + hr - 32', 0, -180, 'b', 9)], WHITE), loft('reservoirdeksel', [ring('zh + hr - 32', 0, -186, 'b + 10', 9), ring('zh + hr - 6', 0, -186, 'b + 10', 9), ring('zh + hr', -6, -178, 'b - 4', 9)], WHITE),
    post('spoelknop', [[0, 0], [0, 22], [5, 20], [5, 0]], CHROME, { dy: -92, dz: 'zh + hr' })],
    [type('Staand toilet met reservoir 360 x 660', 'Close-coupled toilet 360 x 660', { b: 360, l: 660 }, ['360x660', 'duoblok', 'wc', 'staand toilet'])], [{ name: '3BM, Revit-bibliotheek', consulted: DATE, use: 'Het onderdeel' }], `${SHAPE} De maten zijn een gangbare keuze.`),
  ware('urinoir', ['Urinoir', 'Urinal'], ['Wandurinoir met een schuine opening.', 'Wall-hung urinal with a sloping opening.'], 'IfcSanitaryTerminal', 300, '350x340', [B, DEPTH, free('zr', 'z', 'Hoogte rand voorkant boven de vloer', 'Height of the front rim above the floor', 650, 450)],
    [loft('urinoir', [ring('zr - 170', 0, '-0.40 * l', '0.42 * b', 6, 2.6), ring('zr - 160', 0, '-0.44 * l', '0.46 * b', 6, 2.6), ring(['zr - 60', 'zr - 90'], 0, '-0.80 * l', '0.82 * b', 6, 2.3), ring(['zr + 120', 'zr - 22'], 0, '-0.98 * l', 'b', 6, 2.2), ring(['zr + 500', 'zr - 6'], 0, '-l', '0.96 * b', 5, 2.2), ring(['zr + 512', 'zr'], -14, '8 - l', '0.92 * b', 5, 2.2),
      ring(['zr + 440', 'zr - 2'], -62, '38 - l', 'b - 80', 3, 2.1), ring(['zr + 400', 'zr - 20'], -66, '46 - l', 'b - 96', 3, 2.1), ring(['zr + 60', 'zr - 60'], -56, '-0.74 * l', '0.56 * b', 3, 2), ring(['zr - 40', 'zr - 80'], '-0.26 * l', '-0.60 * l', '0.30 * b', 2, 2)], WHITE)],
    [type('Urinoir 350 x 340', 'Urinal 350 x 340', { b: 350, l: 340 }, ['350x340', 'plasbak'])], tutorial('Het onderdeel'), `${SHAPE} De maten zijn een gangbare keuze.`),
  ware('schaamschot', ['Schaamschot', 'Urinal screen'], ['Scheiding aan de wand tussen twee urinoirs.', 'Screen on the wall between two urinals.'], 'IfcSanitaryTerminal', 300, '400x900', [DEPTH, H, free('t', 't', 'Dikte', 'Thickness', 13, 6), free('zo', 'z_o', 'Hoogte onderkant', 'Height of the bottom', 500, 100)],
    [node('schot-vorm', 'outline', { loops: [[0, 0], ...[[0, 0], [0, 1]].flatMap(([, up]) => Array.from({ length: 7 }, (_, i) => (i * Math.PI) / 12).map((a) => (up ? [`60 - l - ${Math.cos(a).toFixed(6)} * 60`, `h - 60 + ${Math.sin(a).toFixed(6)} * 60`] : [`60 - l - ${Math.sin(a).toFixed(6)} * 60`, `60 - ${Math.cos(a).toFixed(6)} * 60`]))), [0, 'h']].reverse() }), node('schot-plaats', 'place', { dx: '-l / 2', dy: 'zo + h / 2' }, { profile: 'schot-vorm' }), node('schot', 'piece', { x0: '-t / 2', length: 't' }, { profile: 'schot-plaats', material: PLAIN }),
      ...[0.15, 0.85].map((k, i) => box(`beugel-${i + 1}`, ['t / 2', 't / 2 + 25'], [-30, 0], [`zo + ${k} * h - 25`, `zo + ${k} * h + 25`], STEEL))], [type('Schaamschot 400 x 900', 'Urinal screen 400 x 900', { l: 400, h: 900 }, ['400x900', 'urinoirschot'])], tutorial('Het onderdeel'), 'De maten en de bevestiging zijn een gangbare keuze.', PLAIN),
];

const BASINS = [
  ware('wastafel', ['Wastafel', 'Washbasin'], ['Rechthoekige wastafel met kraan, sifon en stopkranen.', 'Rectangular washbasin with a mixer, a trap and angle valves.'], 'IfcSanitaryTerminal', 300, '600x450', BASIN(900, 150), [basin(9, 7), washed()],
    wash('Wastafel', 'Washbasin', [[450, 350], [500, 400], [600, 450], [650, 480], [800, 480], [1000, 480]], ['wasbak']), tutorial('De opbouw met bekersifon en stopkranen en de hoogte van 900 mm'), `${SHAPE} De reeks maten is een gangbare keuze.`),
  ware('wastafel-rond', ['Wastafel, ronde voorkant', 'Washbasin, round front'], ['Wastafel met een ronde voorkant, met kraan, sifon en stopkranen.', 'Washbasin with a round front, a mixer, a trap and angle valves.'], 'IfcSanitaryTerminal', 300, '600x480', BASIN(900, 180), [basin(8, 2.3), washed()],
    wash('Wastafel rond', 'Round washbasin', [[500, 420], [550, 440], [600, 480], [650, 500]], ['wasbak', 'halfronde wastafel']), tutorial('De opbouw met bekersifon en stopkranen en de hoogte van 900 mm'), `${SHAPE} De reeks maten is een gangbare keuze.`),
  ware('fontein', ['Fontein', 'Hand basin'], ['Kleine wastafel voor in het toilet.', 'Small basin for in the toilet.'], 'IfcSanitaryTerminal', 300, '360x250', BASIN(900, 130), [basin(8, 2.6), mixer('kraan', '-0.12 * l', 'zh', { high: 90, reach: 75 }), trap('-0.53 * l', 'zh - hk + 14'), valve('stopkraan-koud', 90, 'zh - 330')],
    wash('Fontein', 'Hand basin', [[360, 250], [400, 270], [450, 340]], ['fonteintje', 'toiletfontein']), tutorial('De kleine uitvoering van de wastafel'), `${SHAPE} De reeks maten is een gangbare keuze.`),
  ware('wastafel-miva', ['Wastafel voor mindervaliden', 'Accessible washbasin'], ['Ondiepe wastafel waar een rolstoel onder past, met een sifon tegen de wand.', 'Shallow washbasin with room for a wheelchair, with the trap near the wall.'], 'IfcSanitaryTerminal', 300, '650x550', BASIN(800, 110), [basin(8, 3.2), mixer('kraan', '-0.12 * l', 'zh', { reach: 150 }), post('afvoerplug', [[-40, 0], [-40, 16], [4, 16], [4, 30], [8, 30], [8, 0]], CHROME, { dy: '-0.53 * l', dz: 'zh - hk + 14' }), bar('sifonbuis', [['-0.53 * l', 'zh - hk - 26'], ['-0.53 * l', 'zh - hk - 60'], [-70, 'zh - hk - 75'], [-70, 'zh - hk - 200'], [0, 'zh - hk - 200']], 32, CHROME, { out: true, r: 30 })],
    wash('Wastafel MIVA', 'Accessible washbasin', [[650, 550]], ['MIVA', 'invalidenwastafel']), tutorial('De hoogte van 800 mm'), `${SHAPE} De breedte en de diepte zijn een gangbare keuze; toets de vrije ruimte aan de eisen voor het gebouw.`),
  ware('wastrog', ['Wastrog', 'Washing trough'], ['Lange wasbak met drie kranen.', 'Long trough with three mixers.'], 'IfcSanitaryTerminal', 300, '1500x400', [B, DEPTH, TOP(750, 500), H, free('s', 's', 'Afstand tussen de kranen', 'Distance between the mixers', 600, 300)],
    [loft('trog', [ring('zh - h', 0, '30 - l', 'b - 40', 14), ring('zh - 0.5 * h', 0, '4 - l', 'b - 4', 14), ring('zh', 0, '-l', 'b', 14), ring('zh', -90, '25 - l', 'b - 50', 12), ring('zh - 0.4 * h', -95, '32 - l', 'b - 64', 12), ring('zh - h + 25', -115, '60 - l', 'b - 120', 10)], WHITE),
      ...[-1, 0, 1].map((k) => mixer(`kraan-${k + 2}`, -45, 'zh', { dx: `${k} * s` })), post('afvoerplug', [[-60, 0], [-60, 20], [0, 20], [0, 0]], CHROME, { dy: '-0.55 * l', dz: 'zh - h' })],
    [type('Wastrog 1500 x 400', 'Washing trough 1500 x 400', { b: 1500, l: 400, h: 180 }, ['1500x400', 'wasgoot'])], tutorial('De maat 1500 x 400 x 180, de hoogte en de afstand tussen de kranen'), SHAPE),
  ware('uitstortgootsteen', ['Uitstortgootsteen', 'Bucket sink'], ['Diepe bak met een spatrand en een klaprooster voor een emmer.', 'Deep sink with a splash edge and a hinged grate for a bucket.'], 'IfcSanitaryTerminal', 300, '480x335', [B, DEPTH, TOP(450, 300)],
    [loft('bak', [ring('zh - 170', 0, '60 - l', 'b - 90', 9), ring('zh - 160', 0, '50 - l', 'b - 76', 9), ring('zh', 0, '-l', 'b', 9), ring('zh', -30, '18 - l', 'b - 36', 9), ring('zh - 150', -45, '64 - l', 'b - 110', 8)], WHITE), box('spatrand', ['-b / 2', 'b / 2'], [-12, 0], ['zh', 'zh + 185'], WHITE),
      bar('rooster-rand', [['15 - b / 2', 'zh + 6'], ['b / 2 - 15', 'zh + 6']], 10, STEEL, { dy: '14 - l' }), node('rooster', 'bar', { path: [[-20, 'zh + 6'], ['14 - l', 'zh + 6']], d: 7, di: 0, r: 0, y: '15 - b / 2', count: 9, step: '(b - 30) / 8' }, { material: STEEL, axis: 'y' }), post('afvoerplug', [[-50, 0], [-50, 24], [0, 24], [0, 0]], CHROME, { dy: '-0.45 * l', dz: 'zh - 170' })],
    [type('Uitstortgootsteen 480 x 335', 'Bucket sink 480 x 335', { b: 480, l: 335 }, ['480x335', 'uitstort', 'werkkastgootsteen'])], tutorial('De buitenmaten, de hoogte van 450 mm en de spatrand'), SHAPE),
  ware('bad', ['Bad', 'Bathtub'], ['Inbouwbad met een ronde kuip.', 'Built-in bathtub with a rounded tub.'], 'IfcSanitaryTerminal', 300, '1800x800', [B, DEPTH, TOP(560, 400)],
    [loft('bad', [ring(0, 0, '-l', 'b', 40), ring('zh', 0, '-l', 'b', 40), ring('zh', -65, '65 - l', 'b - 130', 3.4), ring('zh - 20', -72, '72 - l', 'b - 146', 3.4), ring('0.45 * zh', -115, '115 - l', 'b - 330', 3.4), ring(110, -165, '165 - l', 'b - 520', 3.2)], WHITE), post('afvoerplug', [[0, 0], [0, 35], [4, 33], [4, 0]], CHROME, { dy: '-l / 2', dz: 110 })],
    wash('Bad', 'Bathtub', [[1600, 700], [1700, 750], [1800, 800], [1900, 900]], ['ligbad', 'badkuip', 'inbouwbad']), [{ name: '3BM, Revit-bibliotheek', consulted: DATE, use: 'Het onderdeel' }], `${SHAPE} De reeks maten is een gangbare keuze. De ombouw is als een dicht blok getekend.`),
];

const RAIL = [bar('glijstang', [[0, 'zo'], [0, 'zo + 800']], 22, CHROME, { dy: -65 }), ...[60, 740].map((z, i) => knob(`houder-${i + 1}`, [[-65, 0], [-65, 10], [-6, 10], [-6, 24], [0, 24], [0, 0]], CHROME, { dz: `zo + ${z}` })),
  post('schuif', [[-24, 0], [-24, 20], [24, 20], [24, 0]], CHROME, { dy: -65, dz: 'zo + 640' }), bar('handgreep', [[-80, 'zo + 560'], [-130, 'zo + 760']], 26, CHROME, { out: true }), loft('douchekop', [ring(['zo + 740', 'zo + 700'], -90, -190, 100), ring(['zo + 765', 'zo + 725'], -90, -190, 104), ring(['zo + 780', 'zo + 755'], -110, -165, 50)], CHROME),
  bar('slang', [[-80, 'zo + 560'], [-150, 'zk - 160'], [-60, 'zk - 260'], [-60, 'zk - 25']], 14, PLAIN, { out: true, r: 30 })];
const PARTS = [
  ware('wastafelkraan', ['Wastafelkraan', 'Basin mixer'], ['Mengkraan met één hendel voor op een wastafel.', 'Mixer with one lever for on a basin.'], 'IfcValve', 300, 'h120', [H, free('u', 'u', 'Uitloop', 'Reach', 110, 60)],
    [post('huis', [[0, 0], [0, 25], [6, 25], [6, 20], ['h - 6', 20], ['h', 14], ['h', 0]], CHROME), bar('uitloop', [[0, 'h - 36'], ['-u', 'h - 50'], ['-u', 'h - 68']], 20, CHROME, { out: true, r: 14 }), bar('hendel', [[0, 'h + 2'], [-85, 'h + 24']], 10, CHROME, { out: true })],
    [120, 180, 300].map((h) => type(`Wastafelkraan ${h}`, `Basin mixer ${h}`, { h }, [`H${h}`, 'mengkraan', 'wastafelmengkraan'], `h${h}`)), tutorial('Het onderdeel'), `${SHAPE} De hoogten zijn een gangbare keuze.`, CHROME),
  ware('bekersifon', ['Bekersifon', 'Bottle trap'], ['Sifon onder een wastafel met een buis naar de wand.', 'Trap below a washbasin with a pipe to the wall.'], 'IfcWasteTerminal', 300, 'd32', [size('d', 'd', 'Diameter afvoer', 'Waste diameter'), free('u', 'u', 'Afstand tot de wand', 'Distance to the wall', 220, 60)],
    [post('beker', [[0, 0], [0, 26], [8, 32], [110, 32], [140, 'd / 2 + 3'], [200, 'd / 2 + 3'], [200, 0]], CHROME, { dy: '-u' }), bar('afvoer', [['26 - u', 90], [0, 90]], 'd', CHROME, { out: true, di: 'd - 3' }), knob('rozet', [[-8, 'd / 2 + 1'], [-8, 'd / 2 + 12'], [-1, 'd / 2 + 19'], [0, 'd / 2 + 19'], [0, 'd / 2 + 1']], CHROME, { dz: 90 })],
    [32, 40].map((d) => type(`Bekersifon Ø${d}`, `Bottle trap Ø${d}`, { d }, [`Ø${d}`, 'sifon'], `d${d}`)), tutorial('De opbouw en de diameter van de afvoer'), SHAPE, CHROME),
  ware('hoekstopkraan', ['Hoekstopkraan', 'Angle valve'], ['Kleine afsluiter op de wand, onder een wastafel of bij een toilet.', 'Small valve on the wall, below a basin or beside a toilet.'], 'IfcValve', 300, '1-2', [size('d', 'd', 'Diameter uitgang', 'Outlet diameter')],
    [knob('kraan', [[-63, 0], [-63, 12], [-45, 12], [-45, 8], [-8, 8], [-6, 24], [0, 24], [0, 0]], CHROME), post('uitgang', [[0, 0], [0, 'd / 2'], [38, 'd / 2'], [38, 0]], CHROME, { dy: -26, dz: 5 })], [type('Hoekstopkraan 1/2" x 10', 'Angle valve 1/2" x 10', { d: 10 }, ['1/2 x 10', 'stopkraan'], '1-2')], tutorial('De lengte en de diameters'), SHAPE, CHROME),
  ware('douche', ['Doucheset met glijstang', 'Shower set with rail'], ['Thermostaatkraan met een handdouche aan een glijstang.', 'Thermostatic mixer with a hand shower on a rail.'], 'IfcSanitaryTerminal', 300, 'std', [size('zo', 'z_o', 'Onderkant glijstang', 'Bottom of the rail'), size('zk', 'z_k', 'Hoogte kraan', 'Height of the mixer')],
    [RAIL, bar('thermostaat', [[-130, 'zk'], [130, 'zk']], 44, CHROME, { dy: -60 }), ...[-75, 75].map((dx, i) => knob(`aansluiting-${i + 1}`, [[-55, 0], [-55, 12], [-10, 12], [-10, 32], [0, 32], [0, 0]], CHROME, { dx, dz: 'zk' }))],
    [type('Doucheset, standaard', 'Shower set, standard', { zo: 1500, zk: 1100 }, ['douche', 'glijstang', 'thermostaatkraan'], 'std'), type('Doucheset, mindervaliden', 'Shower set, accessible', { zo: 1150, zk: 900 }, ['MIVA', 'douche'], 'miva')], tutorial('De hoogten 1500 en 1100 mm en de lengte van de glijstang'), `${SHAPE} De hoogten voor mindervaliden zijn een aanname.`, CHROME),
  ware('toiletbeugel', ['Toiletbeugel, opklapbaar', 'Folding grab rail'], ['Beugel naast een toilet, op te klappen tegen de wand.', 'Rail beside a toilet that folds up to the wall.'], 'IfcRailing', 300, '850', [size('lb', 'l_b', 'Lengte beugel', 'Length of the rail'), free('zb', 'z_b', 'Hoogte beugel', 'Height of the rail', 750, 500)],
    [bar('beugel', [[-8, 'zb'], ['-lb', 'zb'], ['-lb', 'zb - 170'], [-8, 'zb - 170']], 32, STEEL, { out: true, r: 70, di: 28 }), box('wandplaat', [-45, 45], [-8, 0], ['zb - 210', 'zb + 40'], STEEL)], [600, 700, 850, 900].map((lb) => type(`Toiletbeugel ${lb}`, `Grab rail ${lb}`, { lb }, [`${lb}`, 'MIVA', 'steunbeugel'], `${lb}`)), tutorial('Het onderdeel'), 'De lengten en de buis van 32 mm zijn een gangbare keuze.', STEEL),
  ware('douchezitje', ['Douchezitje', 'Shower seat'], ['Opklapbaar zitje aan de wand van de douche.', 'Folding seat on the shower wall.'], 'IfcFurniture', 300, '430x440', [B, DEPTH, TOP(450, 400)],
    [loft('zitting', [ring('zh - 25', -70, '-l', 'b', 6, 4), ring('zh - 4', -68, '-l', 'b', 6, 4), ring('zh', -74, '6 - l', 'b - 12', 6, 4)], PLAIN), ...[-1, 1].flatMap((k) => [bar(`steun-${k + 2}`, [[-6, 'zh - 40'], ['-0.8 * l', 'zh - 40']], 25, STEEL, { out: true, dx: `${k} * 0.36 * b` }), box(`wandplaat-${k + 2}`, [`${k} * 0.36 * b - 30`, `${k} * 0.36 * b + 30`], [-6, 0], ['zh - 110', 'zh + 30'], STEEL)])],
    [type('Douchezitje 430 x 440', 'Shower seat 430 x 440', { b: 430, l: 440 }, ['430x440', 'MIVA'])], tutorial('De maten en de zithoogte van 450 mm'), SHAPE, PLAIN),
  ware('douchegoot', ['Douchegoot', 'Shower channel'], ['Rechte goot met een rooster in de doucheruimte.', 'Straight channel with a grate in the shower.'], 'IfcWasteTerminal', 300, '900', [size('l', 'l', 'Lengte', 'Length'), free('b', 'b', 'Breedte', 'Width', 126, 60), free('h', 'h', 'Inbouwhoogte', 'Installation height', 90, 50)],
    [box('goot', ['-l / 2', 'l / 2'], ['-b / 2', 'b / 2'], ['-0.45 * h', -20], STEEL), box('flens-voor', ['-l / 2', 'l / 2'], ['-b / 2', '20 - b / 2'], [-20, 0], STEEL), box('flens-achter', ['-l / 2', 'l / 2'], ['b / 2 - 20', 'b / 2'], [-20, 0], STEEL), node('spijlen', 'bar', { path: [['-l / 2', -5], ['l / 2', -5]], d: 7, di: 0, r: 0, y: '28 - b / 2', count: 7, step: '(b - 56) / 6' }, { material: STEEL }), post('sifon', [['-h', 0], ['-h', 45], ['-0.45 * h', 45], ['-0.45 * h', 0]], PLAIN)],
    [700, 800, 900, 1000, 1200, 1500].map((l) => type(`Douchegoot ${l}`, `Shower channel ${l}`, { l }, [`${l}`, 'draingoot', 'lijngoot'], `${l}`)), tutorial('De breedte van 126 mm, het rooster van 20 mm dik en de lengte van 1500 mm'), 'De andere lengten en de inbouwhoogte zijn een gangbare keuze. De bodem is zonder afschot getekend.', STEEL),
  ware('close-in-boiler', ['Keukenboiler', 'Undersink water heater'], ['Kleine elektrische boiler voor in een kastje.', 'Small electric water heater for in a cupboard.'], 'IfcUnitaryEquipment', 200, '10l', [B, DEPTH, H],
    [loft('boiler', [ring(0, 0, '-l', 'b', 9, 7), ring('h', 0, '-l', 'b', 9, 7)], PLAIN), ...[-75, 75].map((dx, i) => post(`aansluiting-${i + 1}`, [[0, 0], [0, 8], [40, 8], [40, 0]], 'metaal-koper', { dx, dy: -75, dz: 'h' })), knob('knop', [[-14, 0], [-14, 16], [0, 18], [0, 0]], CHROME, { dy: '-l', dz: '0.2 * h' })], [type('Keukenboiler 10 liter', 'Water heater 10 litre', { b: 310, l: 150, h: 450 }, ['10 liter', 'boiler', 'close-in boiler'], '10l')], tutorial('De buitenmaten'), 'De aansluitingen zijn een aanname.', PLAIN),
];

export const SANITARY = [...TOILET, ...BASINS, ...PARTS];
export const build = () => SANITARY.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-sanitary.mjs')) writeFamilies(SANITARY);
