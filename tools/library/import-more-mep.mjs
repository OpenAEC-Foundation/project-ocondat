// Parts that the older Revit libraries and a list of building services showed to be missing:
// heat pumps on indoor air, a water hammer arrestor, a dehumidifier, heat recovery from a shower,
// a rainwater unit, a sound-damped vent, awnings and nest boxes in a wall. The
// manifold for underfloor heating gets its valves. All drawn by ourselves; no maker is copied.
//   node tools/library/import-more-mep.mjs
// A thing on a wall has the wall at y = 0 and comes to the viewer, to -y; a thing on the floor stands on z = 0.
import { box, length, many, ringOf, size, tidy, wide, yes } from './climate.mjs';
import { type, writeFamilies } from './import-library-parts.mjs';
import { better, shown } from './import-upgrade-building.mjs';
import { rods } from './machines.mjs';
import { both, can, range, set, sized, ware } from './paints.mjs';
import { facing, knob, post, sideways, soft } from './shapes.mjs';

const [W, D, H] = [size('b', 'b', 'Breedte', 'Width'), size('l', 'd', 'Diepte', 'Depth'), size('h', 'h', 'Hoogte', 'Height')];
const read = false;
const part = (kind, id, name, text, parameters, parts, types, note, more = {}) => ware(kind, id, name, text, parameters, parts, types, { read, note, ...more });
const EMPTY = 'Het vermogen en de prestaties staan er niet bij.';

// --- Heating and water --------------------------------------------------------------------------
const HEAT = ['56-warmtedistributie', 'ventilation', '51.51', 'IfcUnitaryEquipment', 'staal', 350];
const WATER = ['53-water', 'plumbing', '53.1', 'IfcFlowTreatmentDevice', 'metaal-messing', 350];
/** A cabinet on the floor with feet, a door with a joint round it and a display. */
const cabinet = (z = 30) => [
  range(4).map((k) => can(`stelvoet-${k + 1}`, 0, z, 40, 'black', { dx: `${k % 2 ? 1 : -1} * (b / 2 - 60)`, dy: k < 2 ? '-60' : '60 - l' })),
  box('romp', ['-b / 2', 'b / 2'], ['4 - l', 0], [z, 'h'], 'white'), box('voeg', ['4 - b / 2', 'b / 2 - 4'], ['2 - l', '4 - l'], [z + 6, 'h - 6'], 'dark'),
  box('front-onder', ['2 - b / 2', 'b / 2 - 2'], ['-l', '2 - l'], [z + 4, '0.62 * h'], 'white'), box('front-boven', ['2 - b / 2', 'b / 2 - 2'], ['-l', '2 - l'], ['0.62 * h + 4', 'h - 4'], 'pale'),
  box('scherm', [-70, 70], ['-l - 1.5', '-l'], ['0.8 * h - 45', '0.8 * h + 45'], 'pane'), knob('bedienknop', [['-l - 16', 0], ['-l - 16', 20], ['-l - 13', 23], ['-l', 23], ['-l', 0]], 'chrome', { dx: 115, dz: '0.8 * h' }),
];
const pipes = (xs, y, z0, z1, d, paint = 'metaal-koper') => xs.map((x, i) => [can(`leiding-${i + 1}`, z0, z1, d, paint, { dx: x, dy: y }), rods(`wartel-${i + 1}`, [[[x, y, z0], [x, y, `${z0} + 26`]]], `${d} * 1.5 + 4`, 'brass', 6)]);
const booster = part(HEAT, 'boosterwarmtepomp', ['Boosterwarmtepomp met boiler', 'Booster heat pump with cylinder'], ['Warmtepomp met ingebouwde boiler, die lauw water van een warmtenet of bronnet opwaardeert tot warm tapwater.', 'Heat pump with a built-in cylinder, that raises lukewarm water of a heat network to hot tap water.'],
  [W, D, H, wide('dl', 'd_l', 'Diameter leidingen', 'Pipe diameter', 22, 15, 35)], [cabinet(), pipes(['-0.36 * b', '-0.18 * b', '0', '0.18 * b', '0.36 * b'], '-0.3 * l', 'h', 'h + 90', 'dl')],
  sized(['Boosterwarmtepomp', 'Booster heat pump'], ['b', 'l', 'h'], [[600, 600, 1500], [600, 600, 1850], [600, 650, 2000]], ['tapwaterwarmtepomp', 'warmtenet', 'bronnet', 'boiler']),
  `De vijf leidingen zijn de aanvoer en retour van het net, koud water, warm water en circulatie; de volgorde is een voorbeeld. ${EMPTY}`);
const spigot = (id, x, y) => [post(id, [['h', 'dk / 2 - 2'], ['h', 'dk / 2'], ['h + 70', 'dk / 2'], ['h + 70', 'dk / 2 - 2']], 'zinc', { dx: x, dy: y }), post(`${id}-rubber`, [['h + 48', 'dk / 2'], ['h + 48', 'dk / 2 + 3'], ['h + 56', 'dk / 2 + 3'], ['h + 56', 'dk / 2']], 'rubber', { dx: x, dy: y })];
const exhaust = part(HEAT, 'ventilatiewarmtepomp', ['Ventilatiewarmtepomp', 'Exhaust air heat pump'], ['Warmtepomp die warmte haalt uit de afgezogen lucht van een woning, voor tapwater en verwarming.', 'Heat pump that takes heat from the exhaust air of a home, for tap water and heating.'],
  [W, D, H, size('dk', 'd_k', 'Diameter kanalen', 'Duct diameter'), wide('dl', 'd_l', 'Diameter leidingen', 'Pipe diameter', 22, 15, 35)], [cabinet(), spigot('kanaal-in', '-0.24 * b', '-0.36 * l'), spigot('kanaal-uit', '0.24 * b', '-0.36 * l'), pipes(['-0.3 * b', '-0.1 * b', '0.1 * b', '0.3 * b'], '-0.8 * l', 'h', 'h + 70', 'dl')],
  sized(['Ventilatiewarmtepomp', 'Exhaust air heat pump'], ['b', 'l', 'h', 'dk'], [[600, 610, 1500, 160], [600, 610, 2100, 160], [600, 650, 2100, 125]], ['warmtepomp op ventilatielucht', 'retourlucht', 'boiler']),
  `De plaats van de kanalen en leidingen is een voorbeeld. ${EMPTY}`);

const arrestor = part([...WATER.slice(0, 5), 350], 'waterslagdemper', ['Waterslagdemper', 'Water hammer arrestor'], ['Klein vat met een zuiger of membraan, dat de klap opvangt als een kraan of klep snel sluit.', 'Small vessel with a piston or diaphragm, that takes up the shock when a tap or valve closes fast.'],
  [size('d', 'd', 'Diameter vat', 'Vessel diameter'), H, size('dr', 'd_r', 'Buitendiameter draad', 'Outer thread diameter')],
  [post('draadeind', [[0, 0], [0, 'dr / 2 - 1.5'], [1.5, 'dr / 2'], [13, 'dr / 2'], [13, 0]], 'brass'), range(5).map((k) => post(`draadgang-${k + 1}`, [[2 + 2.2 * k, 'dr / 2'], [3 + 2.2 * k, 'dr / 2 + 0.8'], [4 + 2.2 * k, 'dr / 2']], 'brass')), rods('zeskant', [[[0, 0, 13], [0, 0, 24]]], 'dr * 1.35', 'brass', 6),
    post('vat', [[24, 0], [24, '0.3 * d'], [30, '0.42 * d'], ['24 + 0.25 * d', 'd / 2'], ['h - 0.2 * d', 'd / 2'], ['h - 0.06 * d', '0.4 * d'], ['h', '0.22 * d'], ['h', 0]], 'chrome'), post('felsrand', [['0.5 * h', 'd / 2'], ['0.5 * h', 'd / 2 + 2.5'], ['0.5 * h + 5', 'd / 2 + 2.5'], ['0.5 * h + 5', 'd / 2']], 'chrome')],
  [[40, 75, 20.9, '1/2'], [50, 90, 20.9, '1/2 groot'], [60, 110, 26.4, '3/4'], [80, 140, 33.2, '1']].map(([d, h, dr, inch]) => type(`Waterslagdemper ${inch.replace(' groot', '')} inch, Ø${d}`, `Water hammer arrestor ${inch.replace(' groot', '')} inch, Ø${d}`, { d, h, dr }, [`${inch.replace(' groot', '')}"`, `Ø${d}`, 'waterslag', 'drukgolfdemper'], `d${d}`)),
  'Plaats de demper zo dicht mogelijk bij de kraan of klep die de slag geeft. De fabrikant geeft de vereiste plaats en voordruk.');

const DRAIN = ['52-afvoer', 'plumbing', '52.2', 'IfcHeatExchanger', 'metaal-koper', 350];
const coils = 'round(lw / (dw * 1.15))';
const recovery = part(DRAIN, 'douche-warmteterugwinning', ['Douche-wtw, verticale pijp', 'Shower heat recovery, vertical pipe'], ['Dubbelwandige standleiding: het warme douchewater loopt langs de wand naar beneden en warmt het koude water op dat er omheen stroomt.', 'Double-walled drain pipe: the warm shower water runs down along the wall and heats the cold water that flows around it.'],
  [size('da', 'd_a', 'Diameter afvoer', 'Drain diameter'), size('dm', 'd_m', 'Diameter mantel', 'Jacket diameter'), size('L', 'L', 'Lengte', 'Length'), wide('dl', 'd_l', 'Diameter waterleiding', 'Water pipe diameter', 15, 12, 28), wide('dw', 'd_w', 'Dikte van een winding', 'Thickness of a winding', 14, 8, 25), yes('bg', 'b_g', 'Beugels tonen', 'Show the brackets'), length('lw', 'l_w', 'Lengte van de wisselaar', 'Length of the exchanger')],
  [post('binnenbuis', [[0, 'da / 2 - 1.5'], [0, 'da / 2'], ['L', 'da / 2'], ['L', 'da / 2 - 1.5']], 'metaal-koper'),
    // The windings stand close together, each a flattened round tube about the drain.
    set('windingen', { countZ: coils, stepZ: `lw / (${coils})`, dz: 120 }, post('winding', [[0, 'da / 2'], ['0.15 * dw', 'dm / 2 - 2'], ['0.4 * dw', 'dm / 2'], ['0.7 * dw', 'dm / 2'], ['0.92 * dw', 'dm / 2 - 2'], ['dw', 'da / 2']], 'metaal-koper')),
    [['koud', 120, 'blue'], ['voorverwarmd', 'L - 120', 'red']].map(([name, z, paint]) => [knob(`aansluiting-${name}`, [['-dm / 2 - 70', 0], ['-dm / 2 - 70', 'dl / 2'], ['4 - dm / 2', 'dl / 2'], ['4 - dm / 2', 0]], 'metaal-koper', { dz: z }), knob(`merkring-${name}`, [['-dm / 2 - 52', 'dl / 2'], ['-dm / 2 - 52', 'dl / 2 + 1.5'], ['-dm / 2 - 40', 'dl / 2 + 1.5'], ['-dm / 2 - 40', 'dl / 2']], paint, { dz: z })]),
    [0, 'L - 60'].map((z, i) => post(`mof-${i + 1}`, [[`${z} - ${i ? 0 : 40}`, 'da / 2'], [`${z} - ${i ? 0 : 40}`, 'da / 2 + 5'], [`${z} + ${i ? 100 : 60}`, 'da / 2 + 5'], [`${z} + ${i ? 100 : 60}`, 'da / 2']], 'grey')),
    shown('beugels', 'bg', [0.045, 0.955].map((k, i) => [post(`beugelband-${i + 1}`, [[`${k} * L - 12`, 'da / 2'], [`${k} * L - 12`, 'da / 2 + 8'], [`${k} * L + 12`, 'da / 2 + 8'], [`${k} * L + 12`, 'da / 2']], 'zinc'), knob(`beugelstift-${i + 1}`, [['da / 2 + 6', 0], ['da / 2 + 6', 5], ['dm / 2 + 30', 5], ['dm / 2 + 30', 0]], 'zinc', { dz: `${k} * L` })]))],
  [[50, 80, 1350], [50, 80, 1650], [50, 80, 2050], [75, 105, 1650], [75, 105, 2100]].map(([da, dm, L]) => type(`Douche-wtw Ø${da}, lengte ${L}`, `Shower heat recovery Ø${da}, length ${L}`, { da, dm, L }, [`Ø${da}`, `${L}`, 'douchepijp-wtw', 'dwtw', 'douchewaterwarmtewisselaar', 'warmteterugwinning'], `d${da}-${L}`)),
  'Alleen voor een douche waar op de verdieping eronder ruimte is voor de pijp. De pijp moet te lood staan. Het rendement staat er niet bij.', { formulas: [{ parameter: 'lw', expression: 'L - 240' }] });

const rain = part([...WATER.slice(0, 2), '53.14', 'IfcPump', 'generiek', 350], 'regenwaterunit', ['Regenwaterunit', 'Rainwater unit'], ['Unit aan de wand die regenwater uit een tank naar toilet, wasmachine en buitenkraan pompt, en overschakelt op drinkwater als de tank leeg is.', 'Wall unit that pumps rainwater from a tank to toilet, washing machine and garden tap, and switches to drinking water when the tank is empty.'],
  [W, D, H, wide('dl', 'd_l', 'Diameter leidingen', 'Pipe diameter', 28, 20, 40)],
  [box('achterplaat', ['20 - b / 2', 'b / 2 - 20'], [-8, 0], [20, 'h - 20'], 'zinc'), soft('kap', 'b', ['-8', '-l'], ['0', 'h'], 'pale', { n: 10, e: 10 }), box('kapnaad', ['-0.4 * b', '0.4 * b'], ['-l - 0.6', '4 - l'], ['0.3 * h', '0.3 * h + 3'], 'dark'), box('scherm', [-60, 60], ['-l - 1.5', '4 - l'], ['0.78 * h', '0.78 * h + 60'], 'pane'),
    range(3).map((k) => knob(`toets-${k + 1}`, [['-l - 3', 0], ['-l - 3', 8], ['4 - l', 8], ['4 - l', 0]], 'grey', { dx: `${(k - 1) * 40}`, dz: '0.78 * h - 26' })), pipes(['-0.3 * b', '0', '0.3 * b'], '-0.5 * l', '-90', 4, 'dl', 'grey'),
    post('overloop', [[-120, '23'], [-120, '25'], [4, '25'], [4, '23']], 'grey', { dx: '0.42 * b - 15', dy: '-0.25 * l' })],
  sized(['Regenwaterunit', 'Rainwater unit'], ['b', 'l', 'h'], [[550, 260, 600], [600, 300, 700], [700, 350, 900]], ['hemelwater', 'regenwatersysteem', 'grijswater', 'wc-spoeling', 'regenwatergebruik']),
  `De leidingen zijn de aanzuiging uit de tank, de aansluiting op het drinkwater en de persleiding; het drinkwater komt via een vrije uitloop binnen. ${EMPTY}`);

const manifold = better('56-warmtedistributie/verdeler-vloerverwarming', {
  parameters: [yes('mo', 'm_o', 'Motoren op de kranen', 'Actuators on the valves'), yes('df', 'd_f', 'Debietmeters tonen', 'Show the flow meters'), yes('bk', 'b_k', 'Kogelkranen tonen', 'Show the ball valves')],
  parts: [
    // Each beam: a body with a flat back, a coupling and, at its far end, a plug with a vent.
    [['verzamelaar', '0', 'blue'], ['verdeler', 'a', 'red']].map(([id, z, paint], i) => [
      sideways(id, [ringOf('dv / 2', 24).map(([y, v]) => [y, `${z} + ${v}`]), ringOf('dv / 2 - 3', 24).map(([y, v]) => [y, `${z} + ${v}`])], 0, '(n - 1) * e + 111.8', 'brass'),
      rods(`eindstop-${i + 1}`, [[['(n - 1) * e + 111.8', 0, z], ['(n - 1) * e + 128', 0, z]]], 'dv + 4', 'brass', 8), rods(`koppeling-${i + 1}`, [[[-22, 0, z], [0, 0, z]]], 'dv + 10', 'brass', 6),
      can(`ontluchter-${i + 1}`, `${z} + dv / 2 - 2`, `${z} + dv / 2 + 26`, 12, 'chrome', { dx: '(n - 1) * e + 100' }),
      shown(`kogelkraan-${i + 1}`, 'bk', rods(`kraanhuis-${i + 1}`, [[[-78, 0, z], [-22, 0, z]]], 'dv + 6', 'chrome', 8), can(`kraanspil-${i + 1}`, `${z} + dv / 2`, `${z} + dv / 2 + 14`, 12, 'chrome', { dx: -50 }), box(`kraanhendel-${i + 1}`, [-60, 6], [-9, 9], [`${z} + dv / 2 + 14`, `${z} + dv / 2 + 19`], paint)),
    ]),
    set('groepen', { countX: 'n', stepX: 'e', dx: 55.9 },
      [['retour', '0', 0], ['aanvoer', 'a', 'd']].map(([id, z, x], i) => [rods(`klemkoppeling-${id}`, [[[x, 0, `${z} - dv / 2 - 26`], [x, 0, `${z} - dv / 2 + 2`]]], 'd + 12', 'brass', 6), can(`buis-${id}`, i ? 'a - dv / 2 - 90' : '-dv / 2 - 90', `${z} - dv / 2 - 26`, 'd', 'cream', { dx: x })])),
    shown('motoren', 'mo', set('motorrij', { countX: 'n', stepX: 'e', dx: 55.9 }, can('ventiel', 'dv / 2 - 2', 'dv / 2 + 12', 26, 'brass'), post('motor', [['dv / 2 + 12', 0], ['dv / 2 + 12', 19], ['dv / 2 + 20', 21], ['dv / 2 + 52', 21], ['dv / 2 + 58', 17], ['dv / 2 + 58', 0]], 'white'))),
    set('knoppenrij', { countX: 'if(mo, 0, n)', stepX: 'e', dx: 55.9 }, post('handknop', [['dv / 2 - 2', 0], ['dv / 2 - 2', 15], ['dv / 2 + 34', 14], ['dv / 2 + 38', 11], ['dv / 2 + 38', 0]], 'white')),
    shown('meters', 'df', set('meterrij', { countX: 'n', stepX: 'e', dx: '55.9 + d' }, can('meterhuis', 'a + dv / 2 - 2', 'a + dv / 2 + 12', 22, 'black'), can('meterglas', 'a + dv / 2 + 12', 'a + dv / 2 + 48', 16, 'glass'), can('meterdop', 'a + dv / 2 + 48', 'a + dv / 2 + 54', 18, 'red'))),
    // Two wall brackets hold both beams.
    [['8'], ['(n - 1) * e + 80']].map(([x], i) => [box(`beugel-${i + 1}`, [x, `${x} + 22`], ['dv / 2 + 8', 'dv / 2 + 11'], ['-dv / 2 - 30', 'a + dv / 2 + 30'], 'zinc'), ['0', 'a'].map((z, k) => box(`beugelarm-${2 * i + k + 1}`, [x, `${x} + 22`], ['0.4 * dv', 'dv / 2 + 8'], [`${z} - 10`, `${z} + 10`], 'zinc'))]),
  ],
  note: 'Het aantal groepen, de afstand van 60 mm en de lengte van de verzamelaar zijn overgenomen. De diameter van de verdeler, de hoogte ertussen, de kranen, de meters en de motoren zijn een eigen voorbeeld. Pomp en kast zijn niet getekend.',
});

// --- Air ----------------------------------------------------------------------------------------
const AIR = ['57-luchtbehandeling', 'ventilation', '57.1', 'IfcUnitaryEquipment', 'staal', 350];
const slots = (id, x, y0, y1, [z, step, n], paint = 'dark') => set(`${id}-rij`, { countZ: n, stepZ: step, dz: z }, box(id, x, [y0, y1], [0, 6], paint));
const dryer = part(AIR, 'luchtontvochtiger-wand', ['Luchtontvochtiger, wandmodel', 'Dehumidifier, wall-mounted'], ['Toestel aan de wand dat vocht uit de lucht haalt, voor een zwembad, kelder, archief of droogruimte.', 'Unit on the wall that takes moisture from the air, for a swimming pool, basement, archive or drying room.'],
  [W, D, H, yes('wb', 'w_b', 'Wandbeugel tonen', 'Show the wall bracket')],
  [shown('beugel-aan', 'wb', box('wandrail', ['60 - b / 2', 'b / 2 - 60'], [-20, 0], ['0.7 * h', '0.7 * h + 40'], 'zinc')), soft('kast', 'b', ['-20', '-l'], ['0', 'h'], 'white', { n: 12, e: 12 }),
    slots('inlaatsleuf', ['60 - b / 2', '0.24 * b'], '-l - 0.8', '4 - l', ['0.14 * h', 14, 'round(0.42 * h / 14)']), set('uitlaatrij', { countY: 'max(2, round((l - 80) / 22))', stepY: -22, dy: -45 }, box('uitlaatsleuf', ['60 - b / 2', 'b / 2 - 60'], [-10, 0], ['h - 3', 'h + 0.8'], 'dark')),
    box('scherm', ['0.32 * b', '0.44 * b'], ['-l - 1.5', '4 - l'], ['0.72 * h', '0.72 * h + 34'], 'pane'), can('condensafvoer', -60, 4, 20, 'grey', { dx: '0.4 * b', dy: '-0.5 * l' })],
  sized(['Luchtontvochtiger', 'Dehumidifier'], ['b', 'l', 'h'], [[770, 255, 650], [1050, 260, 650], [1550, 300, 800]], ['ontvochtiger', 'condensdroger', 'zwembadontvochtiger', 'bouwdroger']),
  `De afvoer voor condens zit onderaan. ${EMPTY}`);

const VENT = ['57-luchtbehandeling', 'ventilation', '57.11', 'IfcAirTerminal', 'metaal-aluminium', 350];
const muffled = part(VENT, 'suskast', ['Suskast', 'Sound-damped vent'], ['Geluiddempende ventilatievoorziening op een kozijn: de buitenlucht gaat om een omweg langs geluidabsorberend materiaal naar binnen.', 'Sound-damped vent on top of a window frame: the outside air takes a detour along absorbing material to the inside.'],
  [{ ...size('L', 'L', 'Lengte', 'Length'), role: 'instance', default: { number: 1200 }, minimum: 300, maximum: 3000 }, size('l', 'd', 'Diepte', 'Depth'), size('h', 'h', 'Hoogte', 'Height'), wide('lk', 'l_k', 'Hoogte luchtspleet', 'Height of the air slot', 20, 8, 40), wide('t', 't', 'Dikte absorptie', 'Thickness of the absorber', 20, 10, 40)],
  [
    // The casing in section: open low at the outside (+y) and high at the room side (-y).
    sideways('onderplaat', [[['-l / 2', 0], ['l / 2', 0], ['l / 2', 2], ['-l / 2', 2]]], 0, 'L', 'alu'), sideways('bovenplaat', [[['-l / 2', 'h - 2'], ['l / 2', 'h - 2'], ['l / 2', 'h'], ['-l / 2', 'h']]], 0, 'L', 'alu'),
    sideways('buitenplaat', [[['l / 2 - 2', '2 + lk'], ['l / 2', '2 + lk'], ['l / 2', 'h - 2'], ['l / 2 - 2', 'h - 2']]], 0, 'L', 'alu'), sideways('binnenplaat', [[['-l / 2', 2], ['2 - l / 2', 2], ['2 - l / 2', 'h - 2 - lk'], ['-l / 2', 'h - 2 - lk']]], 0, 'L', 'alu'),
    sideways('absorptie-boven', [[['0.08 * l', 'h - 2 - t'], ['l / 2 - 2', 'h - 2 - t'], ['l / 2 - 2', 'h - 2'], ['0.08 * l', 'h - 2']]], 2, 'L - 4', 'isolatie-steenwol'), sideways('absorptie-onder', [[['2 - l / 2', 2], ['-0.08 * l', 2], ['-0.08 * l', '2 + t'], ['2 - l / 2', '2 + t']]], 2, 'L - 4', 'isolatie-steenwol'),
    sideways('tussenschot', [[['-0.08 * l', '4 + lk'], ['0.08 * l', '4 + lk'], ['0.08 * l', 'h - 4 - lk'], ['-0.08 * l', 'h - 4 - lk']]], 2, 'L - 4', 'isolatie-steenwol'),
    // A flap at the room side and a rain cap with insect mesh at the outside.
    sideways('regelklep', [[['-l / 2 - 2', 'h - 4 - lk'], ['-l / 2', 'h - 4 - lk'], ['-l / 2', 'h - 6'], ['-l / 2 - 2', 'h - 6']]], 10, 'L - 20', 'white'), sideways('regenkap', [[['l / 2', '4 + lk'], ['l / 2 + 22', '-4'], ['l / 2 + 24', '-4'], ['l / 2 + 2', '8 + lk'], ['l / 2', '8 + lk']]], 0, 'L', 'alu'), sideways('insectengaas', [[['l / 2 - 1.5', 2], ['l / 2 - 0.5', 2], ['l / 2 - 0.5', '2 + lk'], ['l / 2 - 1.5', '2 + lk']]], 2, 'L - 4', 'dark'),
    both((s, i) => box(`eindkap-${i + 1}`, s > 0 ? ['L', 'L + 3'] : [-3, 0], ['-l / 2', 'l / 2'], [0, 'h'], 'grey')),
  ],
  [[130, 90], [160, 110], [200, 125], [250, 150]].map(([l, h]) => type(`Suskast ${l} x ${h}`, `Sound-damped vent ${l} x ${h}`, { l, h }, [`${l}x${h}`, 'geluiddempend rooster', 'susrooster', 'geluidwerende ventilatie', 'sus'], `${l}x${h}`)),
  'Binnen is bij -y en buiten bij +y. De geluidwering en de doorlaat hangen af van het product; neem die van de leverancier over.');

// --- Sun and nature -----------------------------------------------------------------------------
const SUN = ['31-kozijnen', 'windows', '31', 'IfcShadingDevice', 'metaal-aluminium', 350];
const rad = 'sin(hoek)';
const ANGLE = { ...wide('hoek', 'α', 'Helling van het doek', 'Slope of the cloth', 15, 5, 45), kind: 'number', unit: 'deg' };
const LONG = { ...size('L', 'L', 'Breedte', 'Width'), role: 'fixed' };
const REACH = size('u', 'u', 'Uitval', 'Projection');
/** The front of the cloth: u out of the wall and lower by the slope. */
const FALL = 'u * tan(hoek)';
const cloth = (id, from, to, t, x0, long, paint) => sideways(id, [[[from[0], from[1]], [to[0], to[1]], [to[0], `${to[1]} + ${t}`], [from[0], `${from[1]} + ${t}`]]], x0, long, paint);
const folding = part(SUN, 'knikarmscherm', ['Knikarmscherm', 'Folding-arm awning'], ['Uitrolbaar zonnescherm boven een terras of raam, met twee armen die in het midden knikken.', 'Roll-out awning above a terrace or window, with two arms that fold in the middle.'],
  [LONG, REACH, ANGLE, wide('vl', 'v', 'Hoogte volant', 'Valance height', 200, 0, 400)],
  [soft('cassette', 'L', ['-10', '-150'], ['-70', '70'], 'white', { n: 10, e: 8, x: 0 }), both((s, i) => box(`wandplaat-${i + 1}`, [`${s} * 0.4 * L - 60`, `${s} * 0.4 * L + 60`], [-10, 0], [-90, 90], 'zinc')),
    cloth('doek', ['-140', '-20'], ['-u + 40', `-20 - ${FALL}`], 1.5, '-L / 2 + 40', 'L - 80', 'sand'), soft('voorlijst', 'L', ['-u + 45', '-u'], [`-60 - ${FALL}`, `10 - ${FALL}`], 'white', { n: 10, e: 6 }),
    set('volantplaats', { countX: 'if(vl > 0, 1, 0)' }, box('volant', ['40 - L / 2', 'L / 2 - 40'], ['-u + 8', '-u + 9.5'], [`-60 - ${FALL} - max(vl, 1)`, `-60 - ${FALL}`], 'sand')),
    // Each arm goes from the box to an elbow and on to the front bar.
    both((s, i) => { const [a, k, e] = [[`${s} * (L / 2 - 120)`, -130, -50], [`${s} * (L / 2 - 120 - 0.42 * min(u, 0.8 * L))`, '-0.5 * u - 60', `-80 - 0.5 * ${FALL}`], [`${s} * (L / 2 - 120)`, '-u + 50', `-48 - ${FALL}`]]; return [rods(`arm-${i + 1}`, [[a, k], [k, e]], 42, 'white', 12), can(`elleboog-${i + 1}`, `${k[2]} - 28`, `${k[2]} + 28`, 60, 'grey', { dx: k[0], dy: k[1] })]; })],
  [[2500, 1500], [3000, 2000], [3500, 2500], [4000, 2500], [4500, 3000], [5000, 3000], [6000, 3500]].map(([L, u]) => type(`Knikarmscherm ${L} x ${u}`, `Folding-arm awning ${L} x ${u}`, { L, u }, [`${L}x${u}`, 'terrasscherm', 'zonwering', 'markies', 'zonneluifel'], `${L}x${u}`)),
  'De wand ligt op y = 0 en het hart van de kast op z = 0. De arm knikt in het vlak van het doek; de kniehoek is bij benadering getekend. Haal het scherm in bij wind.');
const drop = part(SUN, 'uitvalscherm', ['Uitvalscherm', 'Drop-arm awning'], ['Zonnescherm met twee rechte armen die van de gevel af scharnieren, voor een raam dat naar buiten zicht houdt.', 'Awning with two straight arms that hinge away from the wall, for a window that keeps its view.'],
  [LONG, size('a', 'a', 'Armlengte', 'Arm length'), { ...wide('hoek', 'α', 'Stand van de armen', 'Position of the arms', 90, 20, 140), kind: 'number', unit: 'deg' }, wide('ha', 'h_a', 'Hoogte van kast tot scharnier', 'Height from box to hinge', 900, 300, 2500), wide('vl', 'v', 'Hoogte volant', 'Valance height', 150, 0, 300)],
  (() => {
    // At 0 degrees the arm hangs straight up along the wall from its hinge; at 90 it stands level.
    const [y, z] = [`(-30 - a * ${rad})`, '(a * cos(hoek) - ha)'];
    return [soft('kast', 'L', ['0', '-105'], ['-52', '52'], 'white', { n: 10, e: 6 }), cloth('doek', ['-70', '-45'], [y, z], 1.5, '-L / 2 + 25', 'L - 50', 'sand'),
      sideways('voorbuis', [ringOf('16', 16).map(([p, q]) => [`${y} + ${p}`, `${z} + ${q}`])], '-L / 2 + 10', 'L - 20', 'white'), set('volantplaats', { countX: 'if(vl > 0, 1, 0)' }, box('volant', ['25 - L / 2', 'L / 2 - 25'], [`${y} - 0.8`, `${y} + 0.8`], [`${z} - 16 - max(vl, 1)`, `${z} - 16`], 'sand')),
      both((s, i) => [rods(`arm-${i + 1}`, [[[`${s} * (L / 2 - 14)`, -30, '-ha'], [`${s} * (L / 2 - 14)`, y, z]]], 24, 'white', 10), box(`scharnierplaat-${i + 1}`, [`${s} * (L / 2 - 14) - 18`, `${s} * (L / 2 - 14) + 18`], [-12, 0], ['-ha - 50', '50 - ha'], 'white'), box(`scharnier-${i + 1}`, [`${s} * (L / 2 - 14) - 14`, `${s} * (L / 2 - 14) + 14`], [-44, -12], ['-ha - 18', '18 - ha'], 'grey')])];
  })(),
  [[1000, 600], [1500, 600], [1500, 800], [2000, 800], [2500, 1000], [3000, 1000], [4000, 1200]].map(([L, a]) => type(`Uitvalscherm ${L}, arm ${a}`, `Drop-arm awning ${L}, arm ${a}`, { L, a }, [`${L}x${a}`, 'zonwering', 'zonnescherm', 'valarmscherm'], `${L}-${a}`)),
  'De wand ligt op y = 0 en het hart van de kast op z = 0. De stand gaat van 20 graden, bijna dicht, tot 140 graden, ver naar beneden.');

const NEST = ['21-wanden', 'walls', '21.1', 'IfcBuildingElementProxy', 'beton', 350];
/** A box in a brick wall: its front is flush with the wall at y = 0, the hollow lies behind it. */
const shell = (id, front) => [box(`${id}-bodem`, ['-b / 2', 'b / 2'], [0, 'l'], [0, 't'], 'stone'), box(`${id}-dak`, ['-b / 2', 'b / 2'], [0, 'l'], ['h - t', 'h'], 'stone'), box(`${id}-achter`, ['-b / 2', 'b / 2'], ['l - t', 'l'], ['t', 'h - t'], 'stone'),
  both((s, i) => box(`${id}-zij-${i + 1}`, s > 0 ? ['b / 2 - t', 'b / 2'] : ['-b / 2', 't - b / 2'], [0, 'l - t'], ['t', 'h - t'], 'stone')), front];
const oval = (w, h, z, x = '0') => Array.from({ length: 28 }, (_, i) => (i * Math.PI) / 14).map((g) => [`${x} + ${(Math.cos(g) / 2).toFixed(5)} * (${w})`, `${z} + ${(Math.sin(g) / 2).toFixed(5)} * (${h})`]);
const inner = [['t - b / 2', 't'], ['b / 2 - t', 't'], ['b / 2 - t', 'h - t'], ['t - b / 2', 'h - t']];
const WALLED = [W, D, H, wide('t', 't', 'Wanddikte', 'Wall thickness', 20, 12, 40)];
const swift = part(NEST, 'nestkast-inbouw', ['Nestkast voor in de gevel', 'Nest box, built into the wall'], ['Holle steen in het metselwerk met een invlieggat, voor gierzwaluwen of huismussen.', 'Hollow block in the brickwork with an entrance hole, for swifts or house sparrows.'],
  [...WALLED, size('bg', 'b_g', 'Breedte invlieggat', 'Width of the entrance'), size('hg', 'h_g', 'Hoogte invlieggat', 'Height of the entrance'), size('zg', 'z_g', 'Hart gat boven de bodem', 'Hole centre above the bottom')],
  [shell('kast', facing('front', [inner, oval('bg', 'hg', 'zg')], 0, 't', 'stone')), post('nestkom', [['t', 0], ['t', 'min(b, l) / 2 - 1.5 * t'], ['t + 18', 'min(b, l) / 2 - 1.5 * t'], ['t + 18', 'min(b, l) / 2 - 1.5 * t - 8'], ['t + 6', '0.2 * min(b, l)'], ['t + 6', 0]], 'ply', { dy: 'l / 2' })],
  [['gierzwaluw', 'swift', 390, 150, 190, 65, 33, 60], ['gierzwaluw', 'swift', 440, 200, 190, 65, 33, 60], ['huismus', 'house sparrow', 210, 150, 190, 34, 34, 130], ['huismus', 'house sparrow', 210, 180, 250, 34, 34, 185]].map(([nl, en, b, l, h, bg, hg, zg]) => type(`Nestkast ${nl} ${b} x ${l} x ${h}`, `Nest box ${en} ${b} x ${l} x ${h}`, { b, l, h, bg, hg, zg }, [`${b}x${l}x${h}`, nl, 'neststeen', 'inbouwnestkast', 'natuurinclusief bouwen', 'vogelkast'], `${nl}-${b}x${l}x${h}`)),
  'De voorkant ligt op y = 0, gelijk met het metselwerk. De maten sluiten ongeveer aan op waalformaat. Laat hoogte, windrichting en aantal door een ecoloog bepalen.');
const bat = part(NEST, 'vleermuiskast-inbouw', ['Vleermuiskast voor in de gevel', 'Bat box, built into the wall'], ['Holle steen in het metselwerk met een smalle kruipspleet onderaan, als verblijf voor vleermuizen.', 'Hollow block in the brickwork with a narrow slot at the bottom, as a roost for bats.'],
  [...WALLED, wide('sp', 's', 'Hoogte kruipspleet', 'Height of the slot', 20, 15, 30), many('n', 'n', 'Aantal tussenplaten', 'Number of inner plates')],
  [shell('kast', facing('front', [[['t - b / 2', 't + sp'], ['b / 2 - t', 't + sp'], ['b / 2 - t', 'h - t'], ['t - b / 2', 'h - t']]], 0, 't', 'stone')),
    // Rough plates give the bats narrow spaces of different width.
    set('platen', { countY: 'n', stepY: '(l - 2 * t) / (n + 1)', dy: 't + (l - 2 * t) / (n + 1) - 4' }, box('tussenplaat', ['t + 4 - b / 2', 'b / 2 - t - 4'], [0, 8], ['0.28 * h', 'h - t'], 'ply')), set('groeven', { countZ: 'max(2, round(0.3 * h / 20))', stepZ: -8, dz: 'h - 2 * t' }, box('achtergroef', ['t + 10 - b / 2', 'b / 2 - t - 10'], ['l - t - 1.5', 'l - t'], [0, 3], 'stone')),
    // The sill slopes down to the front, so that droppings fall out.
    sideways('schuine-bodem', [[[0, 't'], ['l - t', 't'], ['l - t', 't + 0.14 * l']]], 't - b / 2', 'b - 2 * t', 'stone')],
  sized(['Vleermuiskast', 'Bat box'], ['b', 'l', 'h'], [[210, 150, 310], [300, 150, 500], [430, 150, 640], [500, 200, 750]], ['inbouwkast', 'vleermuissteen', 'natuurinclusief bouwen', 'verblijfplaats']),
  'De voorkant ligt op y = 0, gelijk met het metselwerk. Laat hoogte, windrichting en aantal door een ecoloog bepalen.', { formulas: [{ parameter: 'n', expression: 'max(1, round((l - 2 * t) / 45) - 1)' }] });

export const FAMILIES = tidy([booster, exhaust, arrestor, recovery, rain, manifold, dryer, muffled, folding, drop, swift, bat]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-more-mep.mjs')) writeFamilies(FAMILIES);
