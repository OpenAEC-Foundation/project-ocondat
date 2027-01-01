// Makes the public lighting: columns, road and park luminaires, floodlights, tunnel lights and
// whole installations. Outer sizes come from the pages and sheets that every component names;
// the shape in between is simplified and says so.
//   node tools/library/import-lighting.mjs
// The road runs along x; the ground is z = 0. A luminaire stands with its spigot at the origin.
import { type, writeFamilies } from './import-library-parts.mjs';
import { box, flag, free, mass, node, on, pose, ringOf, size, slope, whole, wide } from './climate.mjs';
import { bar, facing, loft, post, ring, sideways, soft, upright } from './shapes.mjs';
import { LAMPED, lamp, made, traffic, web } from './import-street.mjs';

const ALU = 'metaal-aluminium';
const ZINC = 'staal-thermisch-verzinkt';
const CONCRETE = 'beton-prefab';
const GLASS = 'glas';
const GREY = [0.62, 0.64, 0.63, 0.3];
const DARK = [0.2, 0.22, 0.24, 0.3];
const SILVER = [0.78, 0.79, 0.78, 0.3];
const LIT = [0.98, 0.96, 0.84, 0.1];
const PANEL = [0.06, 0.1, 0.22, 0.15];
const B = size('b', 'b', 'Breedte', 'Width');
const L = size('l', 'l', 'Lengte', 'Length');
const H = size('h', 'h', 'Hoogte', 'Height');
const D = size('d', 'd', 'Diameter', 'Diameter');
const BELOW = size('g', 'g', 'Onder maaiveld', 'Below ground');
const FOOT = size('db', 'd_b', 'Diameter onder', 'Diameter at the foot');
const TOP = size('dt', 'd_t', 'Diameter boven', 'Diameter at the top');
const TILTED = { ...flag('gekanteld', 'Gekanteld', 'Tilted down'), role: 'instance', default: { boolean: false } };
const WITH_LAMP = { ...flag('lamp', 'Met armatuur', 'With luminaire'), role: 'instance', default: { boolean: true } };
const both = (f) => [-1, 1].map(f);
const metres = (h) => `${String(h / 1000).replace('.', ',')} m`;
const words = ['openbare verlichting', 'straatverlichting'];
const SHAPED = 'De buitenmaten en het gewicht komen van de fabrikant; de vorm daartussen is vereenvoudigd.';
const ASSUMED = 'De maten zijn gangbare maten en aangenomen; de mast en de fundering zijn niet berekend.';

/* Columns of Hydro Pole Products */
const POLES = 'https://hydro.com/globalassets/01-products--services/poles/product-sheets/';
const hydro = (file, title, use) => web(`Hydro Pole Products, ${title}`, `${POLES}${file}`, use);
const SHEET_NL = hydro('pds-de/pdsde.00.02.001-aluminium-lichtmasten.pdf', 'productblad PDSDE.00.02.001', 'De diameters, het luik, de lengte in de grond en het gewicht van de lichte reeks');
const SHEET_UK = hydro('pdsenuk.00.02.001-aluminium-lighting-columns.pdf', 'productblad PDSENUK.00.02.001', 'De diameters, het luik en de lengte in de grond van de zware reeks');
const DOOR = [size('bl', 'b_l', 'Breedte luik', 'Door width'), size('hl', 'h_l', 'Hoogte luik', 'Door height'), size('zl', 'z_l', 'Onderkant luik', 'Underside of the door')];
const door = (r = 'db / 2') => box('luik', ['-bl / 2', 'bl / 2'], [`-(${r}) - 2`, `-0.75 * (${r})`], ['zl', 'zl + hl'], ALU);
const topped = [pose('lamp-plek', { dz: 'h + 40', countX: 'if(lamp, 1, 0)' }), ...on('lamp-plek', ...lamp('lamp', 621, 238, 232, '-40').flat(9))];
// height, foot, article, door height, door width, underside, below ground
const LIGHT = [[4000, 114, '12.040.114.05', 400, 85, 600, 800], [6000, 120, '12.060.120.06', 400, 85, 1000, 1000], [8000, 145, '12.080.145.07', 400, 85, 1000, 1300], [10000, 200, '12.100.200.59', 600, 115, 1000, 1700], [12000, 200, '12.120.200.35', 600, 115, 1000, 1700]];
const HEAVY = [[5000, 145, '12.050.145.05', 600, 100, 600, 800], [6000, 145, '12.060.145.39', 600, 100, 600, 1000], [8000, 165, '12.080.165.31', 600, 115, 1000, 1200], [10000, 200, '12.100.200.40', 600, 115, 1000, 1500], [12000, 200, '12.120.200.44', 600, 115, 1000, 1700]];
const STEPPED = [[5000, 145, '10.050.145.13', 600, 100, 600, 1000], [6000, 145, '10.060.145.15', 600, 100, 600, 1200], [8000, 165, '10.080.165.14', 600, 115, 1000, 1300], [10000, 200, '10.100.200.04', 600, 115, 1000, 1700], [12000, 200, '10.120.200.05', 600, 115, 1000, 1700]];
const column = (word, en) => ([h, db, a, hl, bl, zl, g]) => made('Hydro', a, type(`Lichtmast ${word} ${metres(h)}, Ø${db}, ${a}`, `${en} lighting column ${h / 1000} m, Ø${db}, ${a}`, { h, db, dt: 76, bl, hl, zl, g }, [a, `${h / 1000}m`, `${db}/76`, 'lantaarnpaal', 'paaltopmast', ...words], a.replaceAll('.', '-')));
// height, height of the hinge, length above the hinge, below ground: the lamp comes down to 1262 mm
const WINCH = [[6000, 3631, 2369, 1200, 50], [8000, 4631, 3369, 1500, 45], [10000, 5631, 4369, 1700, 40], [12000, 6631, 5369, 1700, 35]];
const shut = 'if(gekanteld, 0, 1)';
const open = 'if(gekanteld, 1, 0)';

const COLUMNS = [
  traffic('hydro-lichtmast-conisch', ['Lichtmast conisch, Hydro', 'Conical lighting column, Hydro'], ['Naadloze, taps toelopende aluminium mast van 4 tot 12 meter, in een lichte en een zware reeks.', 'Seamless tapered aluminium column of 4 to 12 metres, in a light and a heavy range.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [H, FOOT, TOP, ...DOOR, BELOW, WITH_LAMP], nodes: [post('mast', [['-g', 0], ['-g', 'db / 2'], ['zl + hl + 100', 'db / 2'], ['h', 'dt / 2'], ['h', 0]], ALU), door(), topped],
    types: [...LIGHT, ...HEAVY].map(column('conisch', 'Conical')), colours: LAMPED, sources: [SHEET_NL, SHEET_UK], note: 'De mast is recht tot boven het luik en daarna taps; dat is aangenomen. De lamp is een voorbeeld en hoort niet bij de mast.',
  }),
  traffic('hydro-lichtmast-cilindrisch', ['Lichtmast cilindrisch verjongd, Hydro', 'Stepped lighting column, Hydro'], ['Aluminium mast die in stappen dunner wordt, van 5 tot 12 meter.', 'Aluminium column that narrows in steps, of 5 to 12 metres.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [H, FOOT, TOP, ...DOOR, BELOW, WITH_LAMP], nodes: [post('mast', [['-g', 0], ['-g', 'db / 2'], ['0.38 * h', 'db / 2'], ['0.38 * h + 80', 54], ['0.7 * h', 54], ['0.7 * h + 60', 'dt / 2'], ['h', 'dt / 2'], ['h', 0]], ALU), door(), topped],
    types: STEPPED.map(column('cilindrisch', 'Stepped')), colours: LAMPED, sources: [SHEET_UK], note: 'De plaats van de stappen en de tussenmaat van 108 mm zijn aangenomen. De lamp is een voorbeeld en hoort niet bij de mast.',
  }),
  traffic('hydro-hilo-lier', ['Kantelmast met lier, Hydro HiLo', 'Tilting column with winch, Hydro HiLo'], ['Lichtmast waarvan het bovendeel omlaag kantelt, zodat de lamp op werkhoogte komt.', 'Lighting column whose upper part tilts down, so the lamp comes to working height.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [H, size('zs', 'z_s', 'Hoogte scharnier', 'Height of the hinge'), size('lk', 'l_k', 'Lengte kantelend deel', 'Length of the tilting part'), FOOT, TOP, BELOW, { name: 'mt', symbol: 'm_t', kind: 'number', unit: 'kg', role: 'fixed', names: [{ language: 'nl', text: 'Grootste topgewicht' }, { language: 'en', text: 'Largest weight at the top' }] }, TILTED],
    nodes: [post('mast', [['-g', 0], ['-g', 'db / 2'], ['zs - 40', 'db / 2'], ['zs - 40', 0]], ALU), box('luik', [-50, 50], ['-db / 2 - 2', '-0.38 * db'], [600, 1100], ALU), box('scharnier', [-45, 45], ['-db / 2 - 55', 'db / 2 + 10'], ['zs - 40', 'zs + 40'], ZINC),
      pose('rechtop', { countX: shut }), ...on('rechtop', post('bovendeel', [['zs + 40', 0], ['zs + 40', 54], ['zs + lk / 2', 54], ['zs + lk / 2 + 60', 'dt / 2'], ['h', 'dt / 2'], ['h', 0]], ALU)),
      pose('omlaag', { countX: open, dy: '-db / 2 - 60' }), ...on('omlaag', post('neer', [['zs - lk', 0], ['zs - lk', 'dt / 2'], ['zs - lk / 2 - 60', 'dt / 2'], ['zs - lk / 2', 54], ['zs - 40', 54], ['zs - 40', 0]], ALU))],
    types: WINCH.map(([h, zs, lk, g, mt]) => made('Hydro', 'HiLo', type(`Kantelmast met lier ${metres(h)}`, `Tilting column with winch ${h / 1000} m`, { h, zs, lk, db: h < 10000 ? 145 : 200, dt: 76, g, mt }, [`${h / 1000}m`, 'HiLo', 'knikmast', 'kantelbare mast', 'cameramast', ...words], `h${h}`))), colours: { scharnier: GREY },
    sources: [hydro('pds-nl/pdsnl.28.02.003-aluminium-kantelbare-masten-met-lier.pdf', 'productblad PDSNL.28.02.003', 'De hoogte van het scharnier, de lengte van het kantelende deel, de lengte in de grond en het topgewicht')], note: 'De diameter onder het scharnier, het luik en de vorm van het scharnier zijn aangenomen. De lier zit in de mast en is niet getekend.',
  }),
  traffic('hydro-hilo-wig', ['Kantelmast met wig, Hydro HiLo', 'Tilting column with wedge, Hydro HiLo'], ['Lichtmast die boven het luik kantelt tot op de grond.', 'Lighting column that tilts above its door down to the ground.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [H, FOOT, TOP, ...DOOR, BELOW, TILTED],
    nodes: [post('mast', [['-g', 0], ['-g', 'db / 2'], ['zl + hl + 150', 'db / 2'], ['zl + hl + 150', 0]], ALU), door(), pose('rechtop', { countX: shut }), ...on('rechtop', post('bovendeel', [['zl + hl + 154', 0], ['zl + hl + 154', 'db / 2'], ['h', 'dt / 2'], ['h', 0]], ALU)),
      pose('neer', { countX: open }), ...on('neer', bar('liggend', [['db / 2', 'zl + hl + 150'], ['db / 2 + sqrt((h - zl - hl - 150) * (h - zl - hl - 150) - (zl + hl + 112) * (zl + hl + 112))', 38]], 'dt', ALU))],
    types: [3000, 4000, 5000, 6000, 7000, 8000].map((h) => { const low = h <= 6000; return made('Hydro', 'HiLo', type(`Kantelmast met wig ${metres(h)}`, `Tilting column with wedge ${h / 1000} m`, { h, db: low ? 145 : 165, dt: 76, bl: low ? 100 : 115, hl: low ? 500 : 600, zl: low ? 600 : 1000, g: low ? 800 : 1000 }, [`${h / 1000}m`, 'HiLo', 'knikmast', 'kantelbare mast', ...words], `h${h}`)); }),
    sources: [hydro('pds-nl/pdsnl.28.02.001-aluminium-kantelbare-masten-met-wig.pdf', 'productblad PDSNL.28.02.001', 'De diameters, het luik en de lengte in de grond')], note: 'De hoogte van het scharnier is aangenomen. Gekanteld is het bovendeel als rechte buis getekend. De topdiameter is ook in 60 mm leverbaar.',
  }),
];

/* Luminaires of Signify */
const SHOP = 'https://www.signify.com/nl-nl/prof/armaturen-voor-buitenverlichting/';
const signify = (name, path) => web(`Signify, ${name}`, `${SHOP}${path}/family`, 'De buitenmaten en het gewicht');
const lights = (id, title, text, code, path, { types, note = SHAPED, ...more }) => traffic(`signify-${id}`, [`${title[0]} ${title[2]}, Signify`, `${title[1]} ${title[2]}, Signify`], text, 'IfcLightFixture', code, {
  material: ALU, sources: [signify(title[2], path)], note, ...more, types: types.map(([article, label, values, aliases = []]) => made('Signify', article, type(`${title[2]} ${label}`, `${title[2]} ${label}`, values, [article, `Philips ${title[2]}`, 'led', ...aliases, ...words], label.toLowerCase().replaceAll(',', '-').replace(/[^a-z0-9]+/g, '-')))),
});
const ROAD = 'OV-ARMATUUR_FUNCTIONEEL';
const PARK = 'OV-ARMATUUR_ORIENTATIE';
/** A flat road luminaire of exactly l x b x h, its spigot at x = 0; a blunt or a pointed nose. */
const road = (nose) => {
  const pane = nose === 'spits' ? 0.24 : 0.3;
  const half = nose === 'spits' ? [[0.12, 0.24], [0.3, 0.42], [0.5, 0.5], [0.75, 0.46], [0.92, 0.3], [0.985, 0.13], [1, 0]] : [[0.12, 0.26], [0.34, 0.36], [0.42, 0.5], [0.97, 0.5], [1, 0.42]];
  const line = (k, x0 = 0) => [...half, ...half.slice().reverse().filter(([, v]) => v)].map(([u, v], i) => [`${(x0 + u * (1 - x0)).toFixed(4)} * l`, `${i < half.length ? -v * k : v * k} * b`]);
  return [node('tuit', 'turn', { section: [[0, 0], [0, 36], ['0.25 * l', 36], ['0.25 * l', 0]], dx: 0, dy: 0, dz: '0.5 * h' }, { material: ALU }), upright('huis', [line(1)], '0.08 * h', '0.62 * h', ALU), upright('kap', [[[0.16, -0.2], [0.55, -0.26], [0.62, -0.18], [0.62, 0.18], [0.55, 0.26], [0.16, 0.2]].map(([u, v]) => [`${u} * l`, `${v} * b`])], '0.7 * h', '0.3 * h', ALU), box('glas', ['0.5 * l', '0.88 * l'], [`-${pane} * b`, `${pane} * b`], [0, '0.08 * h'], GLASS)];
};
const roadLight = (id, name, nose, path, text, rows, colour = SILVER) => lights(id, ['Straatarmatuur', 'Street luminaire', name], text, ROAD, `weg-en-straatverlichting/${path}`, {
  parameters: [L, B, H, mass], nodes: road(nose), colours: { huis: colour, kap: colour, tuit: colour, glas: LIT }, types: rows.map(([article, label, l, b, h, m]) => [article, label, { l, b, h, m }, ['kofferarmatuur', 'wegverlichting']]),
});
const spigot = (r = 45, z = 90) => post('voet', [[0, 0], [0, 38], [`${z} - 30`, r], [z, r], [z, 0]], ALU);
/** A lantern on a column top: the glass and the roof as round bodies. */
const lantern = (id, name, code, path, text, d, h, m, foot, glass, roof, colour = DARK) => lights(id, ['Parkarmatuur', 'Park luminaire', name], text, PARK, `urban-binnenstedelijk/${path}`, {
  parameters: [D, H, mass], nodes: [foot, post('glas', glass, GLASS), post('dak', roof, ALU)], colours: { voet: colour, dak: colour, glas: LIT }, types: [[code, `Ø${d}`, { d, h, m }, ['paaltoparmatuur', 'sfeerverlichting']]],
});
const HAT = [['h - 85', 0], ['h - 85', 'd / 2'], ['h - 70', 'd / 2'], ['h - 45', 150], ['h - 20', 110], ['h', 100], ['h', 0]];
const legs = (from, to, z0, z1, t) => [0, 1, 2, 3].flatMap((k) => [pose(`hoek-${k + 1}`, { swing: 45 + 90 * k }), ...on(`hoek-${k + 1}`, bar(`stijl-${k + 1}`, [[from, z0], [to, z1]], t, ALU))]);
const disc = (z, r = 'd / 2', x = 0) => [{ ...post('huis', [[`${z} + 4`, 0], [`${z} + 4`, `${r} - 14`], [`${z} + 14`, r], [`${z} + 0.6 * h`, r], [`${z} + h`, `0.62 * (${r})`], [`${z} + h`, 0]], ALU, { dx: x }) }, post('glas', [[z, 0], [z, `0.8 * (${r})`], [`${z} + 4`, `0.8 * (${r})`], [`${z} + 4`, 0]], GLASS, { dx: x })];

const ROADS = [
  roadLight('clearway', 'ClearWay', 'spits', 'signify-clearway/LP_CF_BGP307_EU', ['Straatarmatuur met een afgeronde neus, voor woonstraten en wegen.', 'Street luminaire with a rounded nose, for residential streets and roads.'], [['BGP307', 'BGP307', 482, 330, 93, 4.75]]),
  roadLight('iridium', 'Iridium gen4', 'spits', 'signify-iridium-gen4/LP_CF_BGP501_EU', ['Straatarmatuur in twee maten, voor straten en doorgaande wegen.', 'Street luminaire in two sizes, for streets and through roads.'], [['BGP501', 'klein', 545, 310, 159, 8.13], ['BGP502', 'groot', 685, 356, 166, 11.016]].map(([, ...r]) => ['Iridium gen4', ...r])),
  roadLight('lumistreet', 'LumiStreet gen2', 'recht', 'signify-lumistreet-gen2/LP_CF_BGP291_EU', ['Slank en recht straatarmatuur voor woonstraten.', 'Slim and straight street luminaire for residential streets.'], [['BGP291', 'BGP291', 620, 234, 95, 5.1]]),
  roadLight('digistreet', 'DigiStreet', 'recht', 'signify-digistreet/LP_CF_BGP760_EU', ['Straatarmatuur in vier maten, van woonstraat tot hoofdweg.', 'Street luminaire in four sizes, from residential street to main road.'], [['DigiStreet', '695 x 236', 695, 236, 103, 5.825], ['DigiStreet', '860 x 236', 860, 236, 107, 7.708], ['DigiStreet', '860 x 361', 860, 361, 107, 8.96], ['DigiStreet', '1011 x 361', 1011, 361, 121, 12.06]], DARK),
  roadLight('aluroad', 'AluRoad gen2', 'recht', 'philips-aluroad-gen2/LP_CF_9260510_EU', ['Eenvoudig straatarmatuur in twee lengten.', 'Simple street luminaire in two lengths.'], [['AluRoad gen2', '428', 428, 230, 95, 3.4], ['AluRoad gen2', '573', 573, 230, 95, 4.4]]),
  lights('digistreet-catenary', ['Spandraadarmatuur', 'Catenary luminaire', 'DigiStreet Catenary'], ['Armatuur dat aan een draad boven de straat hangt.', 'Luminaire that hangs from a wire above the street.'], ROAD, 'weg-en-straatverlichting/signify-digistreet-catenary/LP_CF_BCP764_EU', {
    parameters: [L, B, H, mass, wide('ld', 'l_d', 'Lengte draad', 'Length of the wire', 1200, 700, 3000)], nodes: [upright('huis', [[[-0.5, -0.14], [-0.3, -0.5], [0.3, -0.5], [0.5, -0.14], [0.5, 0.14], [0.3, 0.5], [-0.3, 0.5], [-0.5, 0.14]].map(([u, v]) => [`${u} * l`, `${v} * b`])], 5, 'h - 25', ALU), both((s, i) => box(`glas-${i + 1}`, ['-0.28 * l', '0.28 * l'], s < 0 ? ['-0.42 * b', '-0.08 * b'] : ['0.08 * b', '0.42 * b'], [0, 5], GLASS)), box('klem', [-70, 70], [-30, 30], ['h - 20', 'h'], ZINC), node('draad', 'turn', { section: [['-ld / 2', 0], ['-ld / 2', 4], ['ld / 2', 4], ['ld / 2', 0]], dx: 0, dy: 0, dz: 'h + 4' }, { material: ZINC })],
    colours: { huis: DARK, glas: LIT, klem: GREY, draad: GREY }, types: [['BCP764', 'BCP764', { l: 580, b: 530, h: 87, m: 9.7 }, ['overspanning', 'spanverlichting', 'hangarmatuur']]],
  }),
];

const PARKS = [
  lantern('citycharm-cordoba', 'CityCharm Cordoba', 'BDS490', 'signify-citycharm-cordoba/LP_CF_BDS490_EU', ['Paaltoparmatuur met een platte hoed en een heldere cilinder.', 'Column top luminaire with a flat hat and a clear cylinder.'], 555, 530, 12, spigot(75, 150), [[150, 0], [150, 85], ['h - 85', 115], ['h - 85', 0]], HAT),
  lantern('citycharm-cone', 'CityCharm Cone', 'BDS491', 'signify-citycharm-cone/LP_CF_BDS491_EU', ['Paaltoparmatuur met een platte hoed en een heldere kegel.', 'Column top luminaire with a flat hat and a clear cone.'], 555, 530, 12, spigot(75, 150), [[150, 0], [150, 75], ['h - 85', 230], ['h - 85', 0]], HAT),
  lantern('cityclassic', 'CityClassic gen2', 'BDP510', 'signify-cityclassic-gen2/LP_CF_BDP510_EU', ['Paaltoparmatuur als een rechte heldere cilinder.', 'Column top luminaire shaped as a straight clear cylinder.'], 230, 535, 6.5, spigot(100, 110), [[110, 0], [110, 'd / 2 - 6'], ['h - 90', 'd / 2 - 6'], ['h - 90', 0]], [['h - 90', 0], ['h - 90', 'd / 2'], ['h - 20', 'd / 2'], ['h', 'd / 2 - 25'], ['h', 0]]),
  lantern('metronomis', 'Metronomis LED', 'BDS650', 'signify-metronomis-led-bds650/LP_CF_BDS650_EU', ['Hoog paaltoparmatuur met een heldere kelk op een ronde voet.', 'Tall column top luminaire with a clear chalice on a round base.'], 330, 1060, 11.468, post('voet', [[0, 0], [0, 76], [330, 76], [330, 0]], ALU), [[330, 0], [330, 62], [560, 78], [800, 128], ['h - 40', 142], ['h - 40', 0]], [['h - 40', 0], ['h - 40', 'd / 2'], ['h - 14', 'd / 2'], ['h', 130], ['h', 0]]),
  lantern('metropole', 'Metropole LED gen2', 'BPS430', 'signify-metropole-led-gen2/LP_CF_BPS430_EU', ['Paaltoparmatuur met een open kegel onder een licht gebogen kap.', 'Column top luminaire with an open cone below a slightly curved cap.'], 484, 581, 6.2, post('voet', [[0, 0], [0, 42], [90, 42], [230, 92], [230, 0]], ALU), [[230, 0], [230, 92], ['h - 45', 'd / 2 - 14'], ['h - 45', 0]], [['h - 45', 0], ['h - 45', 'd / 2'], ['h - 28', 'd / 2'], ['h', 60], ['h', 0]], SILVER),
  lights('townguide', ['Parkarmatuur', 'Park luminaire', 'TownGuide Performer'], ['Breed en rond paaltoparmatuur, met een platte of een hoge kom.', 'Wide round column top luminaire, with a flat or a deep bowl.'], PARK, 'urban-binnenstedelijk/signify-townguide-performer/LP_CF_BDP100_EU', {
    parameters: [D, H, mass], nodes: [post('voet', [[0, 0], [0, 45], [80, 45], [80, 0]], ALU), post('glas', [[80, 0], [80, 60], ['h - 55', 'd / 2 - 8'], ['h - 55', 0]], GLASS), post('dak', [['h - 55', 0], ['h - 55', 'd / 2'], ['h - 42', 'd / 2'], ['h - 12', 120], ['h', 40], ['h', 0]], ALU)], colours: { voet: SILVER, dak: SILVER, glas: LIT },
    types: [['TownGuide', 'platte kom', { d: 570, h: 209, m: 6.2 }, ['paaltoparmatuur']], ['TownGuide', 'hoge kom', { d: 570, h: 317, m: 6.68 }, ['paaltoparmatuur']]],
  }),
  lights('classicstreet', ['Parkarmatuur', 'Park luminaire', 'ClassicStreet'], ['Open lantaarn met vier stijlen onder een dak, een moderne vorm van de oude stadslantaarn.', 'Open lantern with four stays below a roof, a modern form of the old city lantern.'], PARK, 'urban-binnenstedelijk/signify-classicstreet/LP_CF_BDP794_EU', {
    parameters: [L, B, H, mass], nodes: [post('voet', [[0, 0], [0, 45], [95, 45], [120, 62], [120, 0]], ALU), legs(45, '0.6 * l', 112, 'h - 95', 20), soft('dak', 'l', ['b / 2', '-b / 2'], ['h - 95', 'h - 30'], ALU, { n: 6, e: 8 }), soft('deksel', '0.8 * l', ['0.4 * b', '-0.4 * b'], ['h - 30', 'h'], ALU, { n: 6, e: 10 }), box('glas', ['-0.3 * l', '0.3 * l'], ['-0.3 * b', '0.3 * b'], ['h - 101', 'h - 95'], GLASS)], colours: { voet: DARK, stijl: DARK, dak: DARK, deksel: DARK, glas: LIT },
    types: [['BDP794', 'BDP794', { l: 428, b: 428, h: 586, m: 10 }, ['stadslantaarn', 'paaltoparmatuur']]],
  }),
  lights('jargeau', ['Stadslantaarn', 'City lantern', 'Jargeau LED gen3'], ['Klassieke vierkante lantaarn met glas, een puntdak en een knop.', 'Traditional square lantern with glass, a pointed roof and a knob.'], PARK, 'urban-binnenstedelijk/signify-jargeau-led-gen3/LP_CF_BDP651_EU', {
    parameters: [L, B, H, mass], nodes: [post('voet', [[0, 0], [0, 32], [40, 32], [60, 60], [75, 60], [75, 0]], ALU), soft('bodem', 210, [105, -105], [75, 95], ALU, { n: 40, e: 3 }), loft('glas', [ring(95, 88, -88, 176, 40), ring('h - 262', 158, -158, 316, 40)], GLASS), legs(132, 236, 90, 'h - 255', 16), soft('rand', 'l', ['b / 2', '-b / 2'], ['h - 262', 'h - 240'], ALU, { n: 40, e: 4 }), loft('dak', [ring('h - 240', 185, -185, 370, 40), ring('h - 120', 70, -70, 140, 40)], ALU), post('knop', [['h - 120', 0], ['h - 120', 62], ['h - 95', 62], ['h - 90', 35], ['h - 50', 35], ['h - 45', 14], ['h - 28', 24], ['h - 10', 16], ['h', 0]], ALU)], colours: { voet: DARK, bodem: DARK, stijl: DARK, rand: DARK, dak: DARK, knop: [0.72, 0.55, 0.24, 0.2], glas: LIT },
    types: [['BDP651', 'hoogte 650', { l: 400, b: 400, h: 650, m: 9.4 }, ['klassiek', 'lantaarn']], ['BDP651', 'hoogte 692', { l: 400, b: 400, h: 692, m: 9.4 }, ['klassiek', 'lantaarn']]],
  }),
  lights('towntune', ['Parkarmatuur', 'Park luminaire', 'TownTune Asymmetric'], ['Platte ronde schijf naast de mast.', 'Flat round disc beside the column.'], PARK, 'urban-binnenstedelijk/signify-towntune-asymmetric/LP_CF_BDP265_EU', {
    parameters: [D, H, mass], nodes: [disc(120, 'd / 2', 'd / 2 + 40'), post('voet', [[0, 0], [0, 42], [190, 42], [190, 0]], ALU), box('arm', [30, 90], [-30, 30], [135, 165], ALU)], colours: { huis: DARK, voet: DARK, arm: DARK, glas: LIT },
    types: [['BDP265', 'BDP265', { d: 477, h: 70, m: 6.8 }, ['schijfarmatuur']]], note: `${SHAPED} De hoogte is die van de schijf, zonder de bevestiging.`,
  }),
  lights('towntune-lyre', ['Parkarmatuur', 'Park luminaire', 'TownTune Asymmetric Lyre'], ['Platte ronde schijf op een gebogen arm boven de mast.', 'Flat round disc on a curved arm above the column.'], PARK, 'urban-binnenstedelijk/signify-towntune-asymmetric-lyre/LP_CF_BDP270_EU', {
    parameters: [D, size('ht', 'h_t', 'Hoogte', 'Height'), { ...size('h', 'h', 'Dikte schijf', 'Thickness of the disc') }, mass], nodes: [disc('ht - h'), bar('arm', [[0, 0], [0, 110], ['-d / 2 - 10', 'ht - 210'], ['-d / 2 - 10', 'ht - 38'], ['60 - d / 2', 'ht - 38']], 56, ALU, { r: 60 })], colours: { huis: DARK, arm: DARK, glas: LIT },
    types: [['BDP270', 'BDP270', { d: 477, ht: 580, h: 70, m: 10.5 }, ['schijfarmatuur', 'lier']]],
  }),
  lights('citysoul', ['Straatarmatuur', 'Street luminaire', 'CitySoul gen2'], ['Rond en vlak armatuur aan een uithouder, in een kleine en een grote uitvoering.', 'Round flat luminaire on a bracket, in a mini and a large version.'], ROAD, 'urban-binnenstedelijk/signify-citysoul-gen2-led-large/LP_CF_BGP531_EU', {
    parameters: [D, H, mass], nodes: [disc(0, 'd / 2', 'd / 2 + 60'), node('tuit', 'turn', { section: [[0, 0], [0, 32], [120, 32], [120, 0]], dx: 0, dy: 0, dz: '0.45 * h' }, { material: ALU })], colours: { huis: DARK, tuit: DARK, glas: LIT },
    types: [['BGP530', 'mini, Ø540', { d: 540, h: 95, m: 13.3 }], ['BGP530', 'mini, Ø570', { d: 570, h: 95, m: 13.3 }], ['BGP531', 'large, Ø628', { d: 628, h: 99, m: 18 }], ['BGP531', 'large, Ø735', { d: 735, h: 100, m: 18 }]],
  }),
  lights('optispace', ['Lichtpaal', 'Bollard light', 'OptiSpace'], ['Ronde lage paal met een heldere ring onder de kap, op een voetplaat.', 'Round low post with a clear ring below its cap, on a base plate.'], 'OV-ARMATUUR_BOLDER', 'bollards/signify-optispace/LP_CF_BCB500_EU', {
    parameters: [D, H, B, mass], nodes: [box('voetplaat', ['-b / 2', 'b / 2'], ['-b / 2', 'b / 2'], [0, 8], ALU), post('paal', [[8, 0], [8, 'd / 2'], ['h - 130', 'd / 2'], ['h - 130', 0]], ALU), post('glas', [['h - 130', 0], ['h - 130', 'd / 2 - 8'], ['h - 40', 'd / 2 - 8'], ['h - 40', 0]], GLASS), post('kap', [['h - 40', 0], ['h - 40', 'd / 2'], ['h - 8', 'd / 2'], ['h', 'd / 2 - 12'], ['h', 0]], ALU)], colours: { voetplaat: DARK, paal: DARK, kap: DARK, glas: LIT },
    types: [['BCB500', 'hoogte 506', { d: 168.3, h: 506, b: 270, m: 9.785 }, ['bolder', 'padverlichting']], ['BCB500', 'hoogte 848', { d: 168.3, h: 848, b: 270, m: 16 }, ['bolder', 'padverlichting']]],
  }),
];

/* Floodlights: a point on the panel, u upwards along it and v out of its face, tilted by a. */
const spot = (u, v) => [`-(${u}) * sin(a) - (${v}) * cos(a)`, `(${u}) * cos(a) - (${v}) * sin(a)`];
const slab = (id, [u0, u1], [v0, v1], x0, long, material) => sideways(id, [[[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(([u, v]) => spot(u, v))], x0, long, material, 'z0');
const TILT = slope('a', 'α', 'Kanteling', 'Tilt', 30, 0, 80);
const flood = (rows) => [slab('huis', ['-h / 2', 'h / 2'], ['-t / 2', 't / 2'], '-b / 2', 'b', ALU), Array.from({ length: rows }, (_, i) => slab(`glas-${i + 1}`, [`(${i} / ${rows} - 0.5) * h + 0.035 * h`, `(${i + 1} / ${rows} - 0.5) * h - 0.035 * h`], ['t / 2', 't / 2 + 4'], '-0.45 * b', '0.9 * b', GLASS)), Array.from({ length: 5 }, (_, i) => slab(`koelrib-${i + 1}`, ['-0.42 * h', '0.42 * h'], ['-t / 2 - 14', '-t / 2'], `${((i - 2) * 0.19).toFixed(2)} * b - 3`, 6, ALU)),
  both((s, i) => box(`beugel-${i + 1}`, s < 0 ? ['-b / 2 - 18', '-b / 2 - 8'] : ['b / 2 + 8', 'b / 2 + 18'], [-25, 25], [0, 'z0 + 30'], ZINC)), both((s, i) => node(`draaipunt-${i + 1}`, 'turn', { section: [[s < 0 ? '-b / 2 - 22' : 'b / 2', 0], [s < 0 ? '-b / 2 - 22' : 'b / 2', 16], [s < 0 ? '-b / 2' : 'b / 2 + 22', 16], [s < 0 ? '-b / 2' : 'b / 2 + 22', 0]], dx: 0, dy: 0, dz: 'z0' }, { material: ZINC })), box('beugelvoet', ['-b / 2 - 18', 'b / 2 + 18'], [-25, 25], [-10, 0], ZINC)];
const T_ = size('t', 't', 'Dikte', 'Thickness');
const Z0 = { ...size('z0', 'z_0', 'Hoogte draaipunt', 'Height of the pivot'), role: 'computed' };
const RISE = { formulas: [{ parameter: 'z0', expression: 'h / 2 + t' }] };
const floods = (id, name, path, text, rows, modules, note) => lights(id, ['Schijnwerper', 'Floodlight', name], text, 'OV-ARMATUUR_SCHIJNWERPER', `sport-en-terreinverlichting/${path}`, {
  ...RISE, parameters: [B, H, T_, mass, TILT, Z0], nodes: flood(modules), colours: { huis: SILVER, koelrib: SILVER, beugel: GREY, beugelvoet: GREY, draaipunt: GREY, glas: LIT }, note, types: rows.map(([article, label, b, h, t, m]) => [article, label, { b, h, t, m }, ['terreinverlichting', 'sportveldverlichting', 'breedstraler']]),
});
const DEEP = 'De breedte, de hoogte en het gewicht komen van de fabrikant. De dikte van de lamp en de beugel zijn aangenomen, want de opgegeven diepte is die met beugel.';
const WIDE_PATH = 'schijnwerperverlichting-voor-recreatieve-en-andere-terreinen/';
const FLOODS = [
  floods('arenavision', 'ArenaVision LED gen3.5', 'hoogwaardige-schijnwerperverlichting-voor-sportvelden/signify-arenavision-led-gen35/LP_CF_BVP418_EU', ['Zware schijnwerper voor stadions en wedstrijdvelden.', 'Heavy floodlight for stadiums and match pitches.'], [['BVP418', '695 x 538', 695, 538, 120, 27], ['BVP428', '695 x 695', 695, 695, 120, 33]].map(([, ...r]) => ['ArenaVision LED gen3.5', ...r]), 3, DEEP),
  floods('optivision', 'OptiVision LED gen3.5', `${WIDE_PATH}signify-optivision-led-gen35/LP_CF_BVP518_EU`, ['Schijnwerper met een of meer lichtvlakken voor sportvelden en grote terreinen.', 'Floodlight with several light panels for sports pitches and large grounds.'], [['OptiVision LED gen3.5', '695 x 445', 695, 445, 120, 27], ['OptiVision LED gen3.5', '695 x 655', 695, 655, 120, 33]], 3, DEEP),
  floods('clearflood', 'ClearFlood gen2', `${WIDE_PATH}signify-clearflood-gen2/LP_CF_BVP655_EU`, ['Schijnwerper in drie maten voor terreinen, havens en parkeerplaatsen.', 'Floodlight in three sizes for grounds, ports and car parks.'], [['ClearFlood gen2', '465 x 545', 465, 545, 140, 9], ['ClearFlood gen2', '465 x 696', 465, 696, 140, 16], ['ClearFlood gen2', '720 x 711', 720, 711, 140, 26]], 2, SHAPED),
  floods('coreline-tempo', 'CoreLine Tempo medium', `${WIDE_PATH}philips-coreline-tempo-medium/LP_CF_BVP125_EU`, ['Kleine schijnwerper voor gevel, erf en parkeerplaats.', 'Small floodlight for a facade, a yard and a car park.'], [['BVP125', 'BVP125', 265, 340.5, 67.4, 5]], 1, SHAPED),
];

const TUNNEL = [
  lights('tubepoint', ['Tunnelarmatuur', 'Tunnel luminaire', 'TubePoint gen3'], ['Tunnelarmatuur in vier lengten, op twee ophangrails.', 'Tunnel luminaire in four lengths, on two mounting rails.'], ROAD, 'verlichting-voor-tunnels-en-onderdoorgangen/signify-tubepoint-gen3/LP_CF_BGP245_EU', {
    parameters: [L, B, H, mass], nodes: [box('huis', ['-l / 2', 'l / 2'], ['-0.31 * b', '0.31 * b'], [4, 'h - 24'], ALU), both((s, i) => box(`glas-${i + 1}`, ['24 - l / 2', 'l / 2 - 24'], s < 0 ? ['-0.28 * b', '-0.02 * b'] : ['0.02 * b', '0.28 * b'], [0, 4], GLASS)), both((s, i) => box(`rail-${i + 1}`, [`${s} * 0.36 * l - 20`, `${s} * 0.36 * l + 20`], ['-b / 2', 'b / 2'], ['h - 24', 'h'], ZINC))], colours: { huis: GREY, glas: LIT, rail: SILVER },
    types: [[435, 9.9], [676, 14.3], [1112, 22], [1352, 26.4]].map(([l, m]) => ['TubePoint gen3', `lengte ${l}`, { l, b: 618, h: 90, m }, ['tunnelverlichting', 'onderdoorgang', 'viaduct']]),
  }),
  lights('tubeline', ['Tunnelarmatuur, lijn', 'Tunnel luminaire, line', 'TubeLine'], ['Lang en smal armatuur dat in een tunnel een doorgaande lijn vormt.', 'Long narrow luminaire that forms a continuous line in a tunnel.'], 'OV-LIJNVERLICHTING', 'verlichting-voor-tunnels-en-onderdoorgangen/signify-tubeline/LP_CF_BGP360_EU', {
    parameters: [L, B, H, mass], nodes: [sideways('huis', [[['-b / 2', 3], ['b / 2', 3], ['b / 2', '0.7 * h'], ['0.3 * b', 'h'], ['-0.3 * b', 'h'], ['-b / 2', '0.7 * h']]], '-l / 2', 'l', ALU), box('glas', ['30 - l / 2', 'l / 2 - 30'], ['-0.36 * b', '0.36 * b'], [0, 3], GLASS)], colours: { huis: SILVER, glas: LIT }, types: [['BGP360', 'lengte 1998', { l: 1998, b: 109, h: 34, m: 6 }, ['tunnelverlichting', 'lijnverlichting']]],
  }),
];

/** A luminaire with its own solar panel on top, l x b x h, its socket near the back. */
const sunny = (l, b, h) => [facing('zon-huis', [[[0, `0.3 * ${h}`], [`0.12 * ${l}`, `0.18 * ${h}`], [`0.45 * ${l}`, `0.35 * ${h}`], [l, `0.86 * ${h}`], [l, `0.96 * ${h}`], [0, `0.4 * ${h}`]]], `-(${b}) / 2`, b, ALU), facing('zon-paneel', [[[`0.02 * ${l}`, `0.4112 * ${h}`], [`0.98 * ${l}`, `0.9488 * ${h}`], [`0.98 * ${l}`, h], [`0.02 * ${l}`, `0.45 * ${h}`]]], `12 - (${b}) / 2`, `${b} - 24`, GLASS), facing('zon-glas', [[[`0.62 * ${l}`, `0.5 * ${h}`], [`0.93 * ${l}`, `0.785 * ${h}`], [`0.93 * ${l}`, `0.81 * ${h}`], [`0.62 * ${l}`, `0.53 * ${h}`]]], `-0.3 * (${b})`, `0.6 * (${b})`, GLASS), post('zon-voet', [[0, 0], [0, 45], [`0.24 * ${h}`, 45], [`0.24 * ${h}`, 0]], ALU, { dx: `0.2 * ${l}` })];
const SUNNY = { 'zon-huis': DARK, 'zon-voet': DARK, 'zon-paneel': PANEL, 'zon-glas': LIT };
const SOLAR = 'solar/signify-sunstay-pro-gen2/LP_CF_VGP726_EU';
const SUNS = [
  lights('sunstay', ['Zonnearmatuur', 'Solar luminaire', 'SunStay Pro gen2'], ['Straatarmatuur met een zonnepaneel en een accu in de kap, zonder kabel.', 'Street luminaire with a solar panel and a battery in its housing, without a cable.'], ROAD, SOLAR, {
    parameters: [L, B, H, mass], nodes: sunny('l', 'b', 'h'), colours: SUNNY, types: [['VGP724', 'mini', { l: 762, b: 380, h: 245, m: 29.8 }, ['solar', 'zonnepaneel', 'off-grid']], ['VGP726', 'groot', { l: 965, b: 480, h: 245, m: 29.8 }, ['solar', 'zonnepaneel', 'off-grid']]],
    sources: [signify('SunStay Pro gen2', SOLAR), signify('SunStay Pro gen2 Mini', 'solar/signify-sunstay-pro-gen2-mini/LP_CF_VGP724_EU')], note: `${SHAPED} De fabrikant geeft voor beide maten hetzelfde gewicht op.`,
  }),
  traffic('lichtmast-zon', ['Lichtmast op zonne-energie', 'Solar lighting column'], ['Mast met een armatuur dat overdag laadt en zonder kabel brandt.', 'Column with a luminaire that charges by day and burns without a cable.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [H, FOOT, TOP, BELOW], nodes: [post('mast', [['-g', 0], ['-g', 'db / 2'], ['h', 'dt / 2'], ['h', 0]], ALU), pose('kop', { dx: -193, dz: 'h' }), ...on('kop', ...sunny(965, 480, 245).flat(9))], colours: { ...SUNNY, mast: GREY }, sources: [SHEET_NL, signify('SunStay Pro gen2', SOLAR)],
    types: [[4000, 114, 800], [6000, 120, 1000]].map(([h, db, g]) => type(`Zonnelichtmast ${metres(h)}`, `Solar lighting column ${h / 1000} m`, { h, db, dt: 76, g }, [`${h / 1000}m`, 'solar', 'off-grid', 'lantaarnpaal', ...words], `h${h}`)), note: 'De combinatie van mast en armatuur is een voorbeeld; of de mast het zonnepaneel bij wind kan dragen is niet berekend.',
  }),
];

/* Whole installations with common sizes */
const small = (id, u, z) => lamp(id, 621, 238, 232, u, z).flat(9);
const SITES = [
  traffic('spandraadverlichting', ['Spandraadverlichting', 'Catenary lighting'], ['Lampen aan een staaldraad tussen twee gevels of masten, voor een smalle straat.', 'Lamps on a steel wire between two facades or columns, for a narrow street.'], 'IfcLightFixture', 'OV-DRAAGCONSTRUCTIE', {
    parameters: [wide('L', 'L', 'Overspanning', 'Span', 12000, 4000, 30000), wide('h', 'h', 'Hoogte bevestiging', 'Height of the fixings', 6500, 4000, 10000), wide('zak', 'f', 'Doorhang', 'Sag', 400, 50, 1500), whole('n', 'n', 'Aantal lampen', 'Number of lamps', 1, 1, 5)],
    nodes: [bar('draad', Array.from({ length: 17 }, (_, i) => i / 8 - 1).map((k) => [`${k} * L / 2`, `h - ${(1 - k * k).toFixed(5)} * zak`]), 8, ZINC), both((s, i) => [box(`muurplaat-${i + 1}`, s < 0 ? ['-L / 2 - 12', '-L / 2'] : ['L / 2', 'L / 2 + 12'], [-75, 75], ['h - 75', 'h + 75'], ZINC)]),
      [0, 1, 2, 3, 4].flatMap((i) => { const x = `(${i + 1} / (n + 1) - 0.5) * L`; return [pose(`plek-${i + 1}`, { countX: `if(n > ${i}, 1, 0)`, dx: x, dz: `h - (1 - (2 * ${i + 1} / (n + 1) - 1) * (2 * ${i + 1} / (n + 1) - 1)) * zak` }), ...on(`plek-${i + 1}`, box(`klem-${i + 1}`, [-60, 60], [-25, 25], [-70, 10], ZINC), upright(`huis-${i + 1}`, [[[-290, -75], [-175, -265], [175, -265], [290, -75], [290, 75], [175, 265], [-175, 265], [-290, 75]].map((p) => p.map(String))], -150, 80, ALU).flat(9), box(`glas-${i + 1}`, [-165, 165], [-220, 220], [-155, -150], GLASS))]; })],
    colours: { huis: DARK, glas: LIT, klem: GREY, draad: GREY, muurplaat: GREY }, sources: [signify('DigiStreet Catenary', 'weg-en-straatverlichting/signify-digistreet-catenary/LP_CF_BCP764_EU')], types: [type('Spandraadverlichting', 'Catenary lighting', {}, ['overspanning', 'hangende straatverlichting', 'draadverlichting', ...words], 'spandraad')], note: 'De lamp heeft de buitenmaten van een bestaand armatuur. De bevestiging, de draad en de doorhang zijn aangenomen; de kracht in de draad en in de gevel is niet berekend.',
  }),
  traffic('sportveldmast', ['Lichtmast voor een sportveld', 'Sports pitch lighting column'], ['Hoge mast met schijnwerpers op een dwarsbalk.', 'High column with floodlights on a crossbar.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    parameters: [H, FOOT, TOP, whole('n', 'n', 'Aantal schijnwerpers', 'Number of floodlights', 3, 1, 6), slope('a', 'α', 'Kanteling', 'Tilt', 30, 0, 70)], nodes: [post('mast', [[0, 0], [0, 'db / 2'], ['h', 'dt / 2'], ['h', 0]], ZINC), box('voetplaat', ['-0.9 * db', '0.9 * db'], ['-0.9 * db', '0.9 * db'], [-30, 0], ZINC), box('fundering', ['-1.6 * db - 300', '1.6 * db + 300'], ['-1.6 * db - 300', '1.6 * db + 300'], [-1600, -30], CONCRETE), box('luik', [-60, 60], ['-db / 2 - 2', '-0.35 * db'], [700, 1200], ZINC), box('dwarsbalk', ['-n * 430', 'n * 430'], [-50, 50], ['h', 'h + 100'], ZINC),
      pose('lampen', { dx: '-(n - 1) * 430', dy: -190, dz: 'h + 50', countX: 'n', stepX: 860 }), ...on('lampen', sideways('schijnwerper', [[[-330, -60], [-330, 60], [330, 60], [330, -60]].map(([u, v]) => spot(u, v))], -347, 695, ALU), sideways('glas', [[[-300, 60], [-300, 64], [300, 64], [300, 60]].map(([u, v]) => spot(u, v))], -320, 640, GLASS), box('arm', [-40, 40], [40, 190], [-30, 30], ZINC)).flat(9)],
    colours: { schijnwerper: SILVER, glas: LIT, mast: GREY, dwarsbalk: GREY, arm: GREY }, sources: [signify('OptiVision LED gen3.5', `sport-en-terreinverlichting/${WIDE_PATH}signify-optivision-led-gen35/LP_CF_BVP518_EU`)], types: [[12000, 260, 114], [15000, 310, 114], [18000, 360, 140]].map(([h, db, dt]) => type(`Sportveldmast ${metres(h)}`, `Sports pitch column ${h / 1000} m`, { h, db, dt }, [`${h / 1000}m`, 'voetbalveld', 'hockeyveld', 'tennisbaan', 'veldverlichting'], `h${h}`)), note: `${ASSUMED} De schijnwerper heeft de breedte en de hoogte van een bestaand armatuur.`,
  }),
  traffic('hoge-lichtmast', ['Hoge lichtmast met lichtkroon', 'High mast with ring'], ['Hoge taps toelopende mast met een ring schijnwerpers, voor knooppunten, havens en rangeerterreinen.', 'High tapered mast with a ring of floodlights, for junctions, ports and yards.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    parameters: [H, FOOT, TOP], nodes: [post('mast', [[0, 0], [0, 'db / 2'], ['h', 'dt / 2'], ['h', 0]], ZINC), box('voetplaat', ['-0.85 * db', '0.85 * db'], ['-0.85 * db', '0.85 * db'], [-40, 0], ZINC), box('fundering', ['-2 * db - 300', '2 * db + 300'], ['-2 * db - 300', '2 * db + 300'], [-2000, -40], CONCRETE), box('luik', [-150, 150], ['-db / 2 - 3', '-0.35 * db'], [600, 1500], ZINC), upright('ring', [ringOf(1100, 32), ringOf(1040, 32)], 'h - 900', 80, ZINC), post('kap', [['h', 0], ['h', 'dt / 2 + 120'], ['h + 60', 'dt / 2 + 100'], ['h + 200', 60], ['h + 200', 0]], ALU),
      Array.from({ length: 8 }, (_, k) => [pose(`plek-${k + 1}`, { swing: 45 * k, dz: 'h - 900' }), ...on(`plek-${k + 1}`, bar(`spaak-${k + 1}`, [['dt / 2 - 10', 40], [1050, 40]], 50, ZINC), facing(`schijnwerper-${k + 1}`, [[[1080, -260], [1190, -300], [1420, 170], [1310, 210]]], -230, 460, ALU), facing(`glas-${k + 1}`, [[[1200, -290], [1206, -292], [1424, 154], [1418, 156]]], -200, 400, GLASS))]).flat(9)],
    colours: { mast: GREY, ring: GREY, spaak: GREY, kap: GREY, schijnwerper: SILVER, glas: LIT }, types: [[18000, 420, 180], [25000, 560, 200], [30000, 660, 220]].map(([h, db, dt]) => type(`Hoge lichtmast ${metres(h)}`, `High mast ${h / 1000} m`, { h, db, dt }, [`${h / 1000}m`, 'lichtkroon', 'snelweg', 'knooppunt', 'haven', 'terreinverlichting'], `h${h}`)), note: `${ASSUMED} De lier waarmee de ring zakt is niet getekend.`,
  }),
  traffic('laadlichtmast', ['Laadlichtmast', 'Lighting column with charging point'], ['Lichtmast met een laadpunt voor een elektrische auto in de voet.', 'Lighting column with a charging point for an electric car in its foot.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [H, FOOT, TOP, BELOW, size('hv', 'h_v', 'Hoogte voet', 'Height of the foot')], nodes: [post('mast', [['-g', 0], ['-g', 'db / 2'], ['hv', 'db / 2'], ['hv + 90', 57], ['h', 'dt / 2'], ['h', 0]], ALU), box('luik', [-60, 60], ['-db / 2 - 2', '-0.35 * db'], [450, 1050], ALU), node('contact', 'turn', { section: [['-db / 2 - 22', 0], ['-db / 2 - 22', 38], ['10 - db / 2', 44], ['10 - db / 2', 0]], dx: 0, dy: 0, dz: 1180 }, { material: 'kunststof', axis: 'y' }), post('lichtring', [['hv - 60', 0], ['hv - 60', 'db / 2 + 1'], ['hv - 45', 'db / 2 + 1'], ['hv - 45', 0]], 'kunststof'), pose('lamp-plek', { dz: 'h + 40' }), ...on('lamp-plek', ...small('lamp', '-40', '0'))],
    colours: { ...LAMPED, contact: DARK, lichtring: [0.05, 0.62, 0.32, 0.2] }, types: [[4000, 800], [6000, 1000]].map(([h, g]) => type(`Laadlichtmast ${metres(h)}`, `Lighting column with charging point ${h / 1000} m`, { h, db: 200, dt: 76, g, hv: 1500 }, [`${h / 1000}m`, 'EV', 'laadpaal', 'slimme lantaarnpaal', ...words], `h${h}`)), note: ASSUMED,
  }),
  traffic('gevelarmatuur-uithouder', ['Straatlamp aan de gevel', 'Street light on a facade'], ['Uithouder met een straatarmatuur aan een gevel, waar geen plaats is voor een mast.', 'Bracket with a street luminaire on a facade, where there is no room for a column.'], 'IfcLightFixture', ROAD, {
    parameters: [size('u', 'u', 'Uithouder', 'Bracket projection'), wide('h', 'h', 'Hoogte', 'Height', 5000, 3000, 8000)], nodes: [box('muurplaat', [0, 10], [-60, 60], ['h - 250', 'h + 50'], ZINC), bar('uithouder', [[10, 'h - 180'], [60, 'h - 180'], ['u', 'h']], 60, ZINC, { r: 60 }), small('lamp', 'u - 40', 'h')], colours: { ...Object.fromEntries(Object.entries(LAMPED).filter(([k]) => k !== 'luik')), uithouder: GREY, muurplaat: GREY },
    types: [[500], [1000], [1500]].map(([u]) => type(`Gevelarmatuur, uithouder ${u}`, `Facade street light, bracket ${u}`, { u }, [`${u}`, 'gevelverlichting', 'muuruithouder', ...words], `u${u}`)), note: `${ASSUMED} De lamp is een voorbeeld.`,
  }),
  traffic('grondspot', ['Grondspot, rond', 'Ground spotlight, round'], ['Lamp in het maaiveld die een boom, gevel of looproute verlicht.', 'Lamp level with the ground that lights a tree, a facade or a route.'], 'IfcLightFixture', 'OV-GRONDSPOT', {
    parameters: [D, size('di', 'd_i', 'Diepte', 'Depth')], nodes: [post('huis', [['-di', 0], ['-di', '0.36 * d'], [-40, '0.42 * d'], [-6, '0.42 * d'], [-6, 0]], ALU), upright('rand', [ringOf('d / 2'), ringOf('0.38 * d')], -6, 9, 'staal-rvs'), post('glas', [[-6, 0], [-6, '0.38 * d'], [2, '0.38 * d'], [2, 0]], GLASS)], colours: { huis: DARK, glas: LIT },
    types: [[120, 130], [200, 220], [270, 300]].map(([d, di]) => type(`Grondspot Ø${d}`, `Ground spotlight Ø${d}`, { d, di }, [`${d}`, 'inbouwspot', 'grondinbouw', 'boomspot', 'uplight'], `d${d}`)), note: ASSUMED.replace('; de mast en de fundering zijn niet berekend', ''),
  }),
];

export const FAMILIES = [...COLUMNS, ...ROADS, ...PARKS, ...FLOODS, ...TUNNEL, ...SUNS, ...SITES];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-lighting.mjs')) writeFamilies(FAMILIES);
