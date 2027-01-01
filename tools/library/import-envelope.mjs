// Makes roof edges, gutters, roof elements, timber joints, bracing, ladders, stairs, fences and
// door hardware. The parts and the sizes that say so were read from the parts library of the owner.
//   node tools/library/import-envelope.mjs
import { DATE, B, D, H, IFC, L, NLSFB, PLACE, SFB, along, box, count, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { PLAIN, STEEL, ZINC, bar, bars, facing, knob, post, rounded, sheet, sideways, upright } from './shapes.mjs';

const TIMBER = 'hout-vuren';
const ALU = 'metaal-aluminium';
const BOARD = 'hout-plaatmateriaal-multiplex';
const PVC = 'kunststof-pvc-hard';
const READ = 'De maten zijn overgenomen.';
const SHAPE = 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze.';
const DARK = [0.16, 0.17, 0.18, 0.4];
const CLAY = [0.55, 0.24, 0.17, 0.2];
/** Whole numbers down and up, in the formulas of the library. */
const down = (v) => `round(${v} - 0.5)`;
const up = (v) => `(0 - round(0 - ${v} - 0.5))`;
const LONG = (v) => free('L', 'L', 'Lengte', 'Length', v, 100);
const degrees = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'instance', default: { number: value }, minimum, maximum, names: [{ language: 'nl', text: nl }, { language: 'en', text: en }] });
const make = (category, folder, sfb, material) => (id, name, text, ifc, parameters, nodes, types, note, colours, lod = 300) => ({
  id, name, text, folder, category, lod, preview: types[0].id, material, classification: [IFC(ifc), sfb ? SFB(sfb) : NLSFB(PLACE)], parameters, nodes: nodes.flat(9), types, colours,
  note, sources: [{ name: '3BM-bibliotheek', consulted: DATE, use: note.startsWith(READ) ? 'Het onderdeel en de maten' : 'Het onderdeel' }],
});
const roof = make('roofs', '27-daken', '47', ALU);
const cover = make('roofs', '27-daken', '47', TIMBER);
const structure = make('roofs', '27-daken', '27', TIMBER);
const drain = make('plumbing', '52-afvoer', '52.1', ZINC);
const joint = make('timber', '28-hout', null, TIMBER);
const steel = make('fasteners', 'bevestigingsmiddelen', null, 'staal');
const climb = make('stairs', '24-trappen', '24', ZINC);
const guard = make('stairs', '34-balustrades', '34', STEEL);
const fence = make('furniture', 'terrein', '90', ZINC);
const temporary = make('site', 'terrein', '90', ZINC);
const fitting = make('windows', '31-kozijnen', '31', STEEL);
const profile = (corners) => { const n = node('doorsnede', 'outline', { loops: corners }); return { ...n, inputs: [...n.inputs, { name: 'keep', expression: 'true' }] }; };
const arc = (rx, rz, from, to, n = 24, [x, z] = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => ((from + ((to - from) * i) / n) * Math.PI) / 180).map((a) => [`${x} + ${Math.cos(a).toFixed(6)} * (${rx})`, `${z} + ${Math.sin(a).toFixed(6)} * (${rz})`]);
/** A tube along x as a bead on the front of a gutter. */
const bead = (d, y, z) => [node('kraal-vorm', 'circleHollow', { d, t: 1.5 }), node('kraal-plaats', 'place', { dx: y, dy: z }, { profile: 'kraal-vorm' }), node('kraal', 'extrude', { length: 'L' }, { profile: 'kraal-plaats', material: ZINC })];
const T = size('t', 't', 'Dikte', 'Thickness');
const HT = free('H', 'H', 'Hoogte', 'Height', 3000, 1000);
const A = (value, minimum = 30, maximum = 60) => degrees('a', 'α', 'Hoek', 'Angle', value, minimum, maximum);

const ROOFS = [
  roof('daktrim', ['Daktrim', 'Roof edge trim'], ['Aluminium profiel dat de rand van een plat dak afsluit.', 'Aluminium profile that closes the edge of a flat roof.'], 'IfcCovering',
    [LONG(1000), size('ho', 'h_o', 'Hoogte boven het dak', 'Height above the roof'), size('hd', 'h_d', 'Hoogte onder het dak', 'Height below the roof'), size('bf', 'b_f', 'Breedte flens', 'Flange width'), T],
    [profile([[0, '-hd'], ['t', '-hd'], ['t', 0], ['bf', 0], ['bf', 't'], ['t', 't'], ['t', 'ho - t'], [16, 'ho - t'], [16, 'ho - 12'], ['16 + t', 'ho - 12'], ['16 + t', 'ho'], [0, 'ho']]), along('daktrim', ALU)],
    [[35, 25], [45, 35], [60, 60]].map(([ho, hd]) => type(`Daktrim ${ho + hd}`, `Roof edge trim ${ho + hd}`, { ho, hd, bf: 90, t: 1.5 }, [`${ho + hd}`, 'dakrandprofiel', 'randprofiel'], `h${ho + hd}`)), `${SHAPE} De koppelstukken en de bevestiging zijn niet getekend.`),
  cover('boeiboord', ['Boeiboord', 'Fascia board'], ['Plank langs de rand van een dak of goot.', 'Board along the edge of a roof or gutter.'], 'IfcCovering', [LONG(1000), T, H],
    [node('doorsnede', 'rectangle', { b: 't', h: 'h' }), along('boeiboord', TIMBER)], [[20, 200], [20, 300], [20, 400]].map(([t, h]) => type(`Boeiboord ${t} x ${h}`, `Fascia board ${t} x ${h}`, { t, h }, [`${t}x${h}`, 'boeideel', 'gootplank'], `${t}x${h}`)), `${SHAPE} De maat 20 x 300 is overgenomen.`),
  { ...cover('nokvorst', ['Nokvorst', 'Ridge tile'], ['Halfronde keramische pan die de nok van een dak afdekt.', 'Half-round clay tile that covers the ridge of a roof.'], 'IfcCovering', [free('L', 'L', 'Lengte', 'Length', 500, 100), B, H, T],
    [profile([...arc('b / 2', 'h', 0, 180), ...arc('b / 2 - t', 'h - t', 180, 0)]), along('nokvorst', PLAIN)], [type('Nokvorst 310', 'Ridge tile 310', { b: 310, h: 140, t: 15 }, ['310', 'vorstpan', 'nokpan', 'ruitervorst'], 'b310')], `${READ} De hoogte en de dikte zijn een voorbeeld. De mof en de bevestiging op de ruiter zijn niet getekend.`, { nokvorst: CLAY }), material: PLAIN },
  structure('sporenkapelement', ['Sporenkapelement', 'Rafter roof element'], ['Geprefabriceerd dakelement van sporen op een plaat, met isolatie en tengels, plat getekend.', 'Prefabricated roof element of rafters on a board, with insulation and counter battens, drawn flat.'], 'IfcRoof',
    [free('L', 'L', 'Lengte', 'Length', 4500, 600), B, size('bs', 'b_s', 'Breedte spoor', 'Rafter width'), size('hs', 'h_s', 'Hoogte spoor', 'Rafter height'), free('tp', 't_p', 'Dikte plaat', 'Board thickness', 12, 6), free('tt', 't_t', 'Dikte tengel', 'Counter batten thickness', 22, 10)],
    [box('plaat', ['-b / 2', 'b / 2'], [0, 'L'], [0, 'tp'], BOARD), ...[0, 1, 2, 3, 4].flatMap((i) => { const x = `-b / 2 + ${i} * (b - bs) / 4`; return [box(`spoor-${i + 1}`, [x, `${x} + bs`], [0, 'L'], ['tp', 'tp + hs'], TIMBER), box(`tengel-${i + 1}`, [`${x} + bs / 2 - 19`, `${x} + bs / 2 + 19`], [0, 'L'], ['tp + hs', 'tp + hs + tt'], TIMBER), ...(i < 4 ? [box(`isolatie-${i + 1}`, [`${x} + bs`, `${x} + (b - bs) / 4`], [0, 'L'], ['tp', 'tp + hs - 10'], 'isolatie-steenwol')] : [])]; })],
    [[57, 169], [57, 194], [57, 219]].map(([bs, hs]) => type(`Sporenkapelement ${bs} x ${hs}`, `Rafter roof element ${bs} x ${hs}`, { b: 2440, bs, hs }, [`${bs}x${hs}`, 'dakelement', 'prefab kap'], `${bs}x${hs}`)), `${READ} De sporen van 194 en 219 mm, de isolatie, de plaat en de tengels zijn een voorbeeld; de constructeur bepaalt de sporen.`),
  structure('kapspant', ['Kapspant', 'Timber roof truss'], ['Houten spant met twee spantbenen, een trekbalk en een makelaar.', 'Timber truss with two principal rafters, a tie beam and a king post.'], 'IfcElementAssembly',
    [free('L', 'L', 'Overspanning', 'Span', 6000, 3000), A(45, 30, 60), B, H],
    (() => { const top = '(L / 2 * tan(a))'; const low = `(${top} - h / cos(a))`; return [
      facing('spantbeen-1', [[[0, low], ['L / 2 - h / sin(a)', 0], ['L / 2', 0], [0, top]]], '-b / 2', 'b', TIMBER, 0), facing('spantbeen-2', [[[0, top], ['-L / 2', 0], ['h / sin(a) - L / 2', 0], [0, low]]], '-b / 2', 'b', TIMBER, 0),
      box('trekbalk', ['-L / 2 - 150', 'L / 2 + 150'], ['-b / 2', 'b / 2'], ['-h', 0], TIMBER), facing('makelaar', [[[-60, 0], [60, 0], [60, `${low} - 60 * tan(a)`], [0, low], [-60, `${low} - 60 * tan(a)`]]], '-b / 2', 'b', TIMBER, 0)]; })(),
    [[71, 196], [96, 221], [121, 246]].map(([b, h]) => type(`Kapspant ${b} x ${h}`, `Timber roof truss ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'houten spant', 'hangspant'], `${b}x${h}`)), `${SHAPE} De verbindingen zijn als koude naad getekend; de constructeur bepaalt de hout- en verbindingsmaten.`),
];

const GUTTERS = [
  drain('mastgoot', ['Mastgoot', 'Half-round gutter'], ['Halfronde zinken goot met een kraal aan de voorzijde.', 'Half-round zinc gutter with a bead at the front.'], 'IfcPipeSegment', [LONG(1000), D, T],
    [profile([['-d / 2', 6], ...arc('d / 2', 'd / 2', 180, 360), ['d / 2', 0.5], ['d / 2 - t', 0.5], ...arc('d / 2 - t', 'd / 2 - t', 360, 180), ['t - d / 2', 6]]), along('goot', ZINC), bead(18, 'd / 2 + 8', 0)],
    [[125, 2], [150, 2]].map(([d, t]) => type(`Mastgoot ${d}`, `Half-round gutter ${d}`, { d, t }, [`${d}`, 'zinken goot', 'M' + d], `d${d}`)), `${READ} De kraal is vereenvoudigd tot een buis.`),
  drain('gootbeugel', ['Gootbeugel', 'Gutter bracket'], ['Beugel van bandstaal die een mastgoot draagt.', 'Bracket of flat steel that carries a half-round gutter.'], 'IfcDiscreteAccessory', [D, size('bb', 'b_b', 'Breedte band', 'Strip width'), T, free('hl', 'h_l', 'Lengte lip', 'Tongue length', 150, 40)],
    [sideways('beugel', [[...arc('d / 2 + t', 'd / 2 + t', 180, 360), ['d / 2 + t', 'hl'], ['d / 2', 'hl'], ['d / 2', 0], ...arc('d / 2', 'd / 2', 360, 180).slice(1)]], '-bb / 2', 'bb', ZINC), [60, 100].map((z, i) => knob(`schroef-${i + 1}`, [['d / 2 - 2.5', 0], ['d / 2 - 2.5', 5], ['d / 2', 5], ['d / 2', 0]], ZINC, { dz: z > 60 ? 'hl - 15' : 'hl / 2' }))],
    [125, 150].map((d) => type(`Gootbeugel ${d}`, `Gutter bracket ${d}`, { d, bb: 30, t: 5 }, [`${d}`, 'mastgootbeugel', 'goothaak'], `d${d}`)), `${READ} De lengte van de lip is een voorbeeld.`),
  drain('bakgoot', ['Bakgoot', 'Box gutter'], ['Rechthoekige zinken goot met een kraal en een hoge achterkant.', 'Rectangular zinc gutter with a bead and a high back.'], 'IfcPipeSegment', [LONG(1000), B, H, size('ha', 'h_a', 'Hoogte achterkant', 'Back height'), T],
    [profile([[0, 'ha'], [0, 0], ['b', 0], ['b', 'h'], ['b - t', 'h'], ['b - t', 't'], ['t', 't'], ['t', 'ha']]), along('goot', ZINC), bead(18, 'b + 8', 'h - 9')],
    [[200, 110, 150], [250, 120, 170], [333, 130, 190]].map(([b, h, ha]) => type(`Bakgoot ${b}`, `Box gutter ${b}`, { b, h, ha, t: 1.1 }, [`${b}`, 'zinken bakgoot', 'gootprofiel'], `b${b}`)), `${SHAPE} De gootbodem, de beugels en het verloop zijn niet getekend.`),
  drain('hemelwaterafvoer', ['Hemelwaterafvoer', 'Rainwater downpipe'], ['Regenpijp langs de gevel, met een verloop onder de goot en beugels.', 'Downpipe along the facade, with an offset below the gutter and brackets.'], 'IfcPipeSegment', [D, HT, free('u', 'u', 'Afstand goot tot gevel', 'Distance from gutter to facade', 500, 250), free('v', 'v', 'Afstand hart pijp tot gevel', 'Distance from pipe centre to facade', 90, 65)],
    [bar('pijp', [['-u', 'H'], ['-u', 'H - 150'], ['-v', 'H - 150 - (u - v)'], ['-v', 0]], 'd', ZINC, { di: 'd - 1.6', r: 'd', out: true }), ['300', '(H - 250 - u) / 2 + 100', 'H - 250 - u'].flatMap((z, i) => [post(`beugel-${i + 1}`, [[0, 'd / 2'], [0, 'd / 2 + 2'], [25, 'd / 2 + 2'], [25, 'd / 2']], ZINC, { dy: '-v', dz: z }), bar(`stift-${i + 1}`, [['-v + d / 2 + 1', `${z} + 12`], [0, `${z} + 12`]], 8, ZINC, { out: true })])],
    [80, 100].map((d) => type(`Hemelwaterafvoer Ø${d}`, `Rainwater downpipe Ø${d}`, { d }, [`Ø${d}`, 'hwa', 'regenpijp', 'standpijp'], `d${d}`)), `${READ} De maat Ø100, de hoogte en de afstanden zijn een voorbeeld.`),
  { ...drain('dakafvoer', ['Dakafvoer', 'Flat roof outlet'], ['Afvoer in een plat dak met een uitloop naar beneden en een bladvanger.', 'Outlet in a flat roof with a spigot downwards and a leaf guard.'], 'IfcWasteTerminal', [D, size('dp', 'd_p', 'Diameter plakplaat', 'Flange diameter'), free('lu', 'l_u', 'Lengte uitloop', 'Spigot length', 217, 80)],
    [post('trechter', [['-lu', 'd / 2 - 3'], ['-lu', 'd / 2'], [-50, 'd / 2'], [-15, 'd / 2 + 28'], [-3, 'd / 2 + 30'], [-3, 'dp / 2'], [0, 'dp / 2'], [0, 'd / 2 + 27'], [-13, 'd / 2 + 25'], [-48, 'd / 2 - 3']], PVC),
      [[4, 24], [30, 20], [55, 8]].map(([z, r], i) => post(`ring-${i + 1}`, [[z, `d / 2 + ${r - 5}`], [z, `d / 2 + ${r}`], [z + 5, `d / 2 + ${r}`], [z + 5, `d / 2 + ${r - 5}`]], PVC)), post('kap', [[70, 0], [70, 'd / 2 - 8'], [76, 'd / 2 - 12'], [80, 0]], PVC),
      [false, true].map((out, i) => bar(`rib-${i + 1}`, [['-d / 2 - 22', 0], ['-d / 2 - 18', 32], ['-d / 2 + 6', 73], ['d / 2 - 6', 73], ['d / 2 + 18', 32], ['d / 2 + 22', 0]], 5, PVC, { out }))],
    [[75, 230], [110, 280]].map(([d, dp]) => type(`Dakafvoer Ø${d}`, `Flat roof outlet Ø${d}`, { d, dp }, [`Ø${d}`, 'vlakdakafvoer', 'stadsuitloop', 'onderuitloop'], `d${d}`)), `${SHAPE} De lengte van de uitloop is overgenomen. De bladvanger is vereenvoudigd.`, { ring: DARK, kap: DARK, rib: DARK, trechter: DARK }), material: PVC },
  { ...roof('tegeldrager', ['Tegeldrager', 'Paving support'], ['Verstelbare kunststof voet onder de hoek van vier dakterrastegels.', 'Adjustable plastic foot below the corner of four roof terrace tiles.'], 'IfcDiscreteAccessory', [free('h', 'h', 'Hoogte', 'Height', 80, 60), size('dv', 'd_v', 'Diameter voet', 'Base diameter'), size('dk', 'd_k', 'Diameter kop', 'Head diameter')],
    [post('voet', [[0, 0], [0, 'dv / 2'], [4, 'dv / 2'], [6, 42], ['h - 20', 38], ['h - 20', 0]], PLAIN), post('stelring', [['h - 22', 38.5], ['h - 22', 48], ['h - 12', 48], ['h - 12', 38.5]], PLAIN), post('kop', [['h - 20', 0], ['h - 20', 34], ['h - 4', 34], ['h - 4', 'dk / 2'], ['h', 'dk / 2'], ['h', 0]], PLAIN), [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, y], i) => box(`nok-${i + 1}`, x ? [`${x} * 40 - 25`, `${x} * 40 + 25`] : [-1.5, 1.5], y ? [`${y} * 40 - 25`, `${y} * 40 + 25`] : [-1.5, 1.5], ['h', 'h + 15'], PLAIN))],
    [type('Tegeldrager 200', 'Paving support 200', { dv: 200, dk: 150 }, ['verstelbare tegeldrager', 'terrasdrager', 'tegelpad'], 'd200')], SHAPE, { voet: DARK, kop: DARK, nok: DARK, stelring: [0.55, 0.58, 0.61, 0.4] }), material: PLAIN },
];

const W = '(h2 / sin(a))';
const FACE = 't * tan(a / 2)';
const strut = (corners) => facing('schoor', [[...corners, [`${W} + ls * cos(a)`, 'ls * sin(a)'], ['ls * cos(a)', 'ls * sin(a)']]], '-b / 2', 'b', TIMBER, 0);
const beam = (corners) => facing('balk', [[['-xe', '-h'], [`${W} + 250`, '-h'], [`${W} + 250`, 0], ...corners, ['-xe', 0]]], '-b / 2', 'b', TIMBER, 0);
const NOTCH = [B, H, size('h2', 'h_2', 'Hoogte schoor', 'Strut height'), size('t', 't', 'Diepte inkeping', 'Notch depth'), free('xe', 'x_e', 'Lengte voorhout', 'End distance', 350, 100), free('ls', 'l_s', 'Lengte schoor', 'Strut length', 500, 350)];
const DESIGN = 'De constructeur bepaalt de maten.';
const plug = (id, x, z) => knob(id, [['-b / 2 - 8', 0], ['-b / 2 - 8', 'dn / 2'], ['b / 2 + 8', 'dn / 2'], ['b / 2 + 8', 0]], 'hout-loof', { dx: x, dz: z });
const JOINTS = [
  joint('tandverbinding', ['Tandverbinding', 'Notched joint, front'], ['Schoor die met een tand in een balk drukt; het tandvlak ligt op de bissectrice.', 'Strut that bears with a notch in a beam; the front face lies on the bisector.'], 'IfcElementAssembly', [...NOTCH, A(45)],
    [beam([[W, 0], [FACE, '-t'], [0, 0]]), strut([[0, 0], [FACE, '-t'], [W, 0]])],
    [[100, 200, 200, 45], [80, 180, 180, 30]].map(([b, h, h2, t]) => type(`Tandverbinding ${b} x ${h}`, `Notched joint, front ${b} x ${h}`, { b, h, h2, t }, [`${b}x${h}`, 'voortand', 'houtverbinding', 'inkeping'], `${b}x${h}`)), `${READ} ${DESIGN}`),
  joint('hielverbinding', ['Hielverbinding', 'Notched joint, heel'], ['Schoor die met zijn hiel in een balk drukt; het drukvlak staat haaks op de schoor.', 'Strut that bears with its heel in a beam; the bearing face is square to the strut.'], 'IfcElementAssembly', [...NOTCH, A(60, 35, 60)],
    [beam([[W, 0], [`${W} - t / tan(a)`, '-t'], [`${W} - t / tan(a) - t * tan(a)`, 0]]), strut([[0, 0], [`${W} - t / tan(a) - t * tan(a)`, 0], [`${W} - t / tan(a)`, '-t'], [W, 0]])],
    [type('Hielverbinding 100 x 200', 'Notched joint, heel 100 x 200', { b: 100, h: 200, h2: 200, t: 37 }, ['100x200', 'hieltand', 'houtverbinding', 'inkeping'], '100x200')], `${READ} ${DESIGN}`),
  joint('pen-gatverbinding', ['Pen-gatverbinding', 'Mortise and tenon joint'], ['Stijl met een pen door een balk, geborgd met een houten toognagel.', 'Post with a tenon through a beam, held by a timber peg.'], 'IfcElementAssembly', [B, H, size('dn', 'd_n', 'Diameter toognagel', 'Peg diameter'), free('bp', 'b_p', 'Dikte pen', 'Tenon thickness', 30, 15), free('lp', 'l_p', 'Breedte pen', 'Tenon width', 100, 40), free('ls', 'l_s', 'Lengte stijl', 'Post length', 500, 100)],
    [upright('balk', [[['-b - 300', '-b / 2'], ['b + 300', '-b / 2'], ['b + 300', 'b / 2'], ['-b - 300', 'b / 2']], [['-lp / 2', '-bp / 2'], ['lp / 2', '-bp / 2'], ['lp / 2', 'bp / 2'], ['-lp / 2', 'bp / 2']]], 0, 'h', TIMBER), box('stijl', ['-b / 2', 'b / 2'], ['-b / 2', 'b / 2'], ['-ls', 0], TIMBER), box('pen', ['-lp / 2', 'lp / 2'], ['-bp / 2', 'bp / 2'], [0, 'h'], TIMBER), plug('toognagel', 0, 'h / 3')],
    [[120, 150], [150, 200]].map(([b, h]) => type(`Pen-gatverbinding ${b} x ${h}`, `Mortise and tenon joint ${b} x ${h}`, { b, h, dn: 25 }, [`${b}x${h}`, 'pen en gat', 'toognagel', 'houtverbinding'], `${b}x${h}`)), `${SHAPE} De diameter van de toognagel is overgenomen. ${DESIGN}`),
  joint('halfhoutverbinding', ['Halfhoutverbinding', 'Halved joint'], ['Twee kruisende balken, elk voor de helft ingekeept.', 'Two crossing beams, each cut to half its depth.'], 'IfcElementAssembly', [B, H, free('ls', 'l_s', 'Uitsteek per kant', 'Projection per side', 400, 100)],
    [facing('balk-onder', [[['-ls - b / 2', '-h'], ['ls + b / 2', '-h'], ['ls + b / 2', 0], ['b / 2', 0], ['b / 2', '-h / 2'], ['-b / 2', '-h / 2'], ['-b / 2', 0], ['-ls - b / 2', 0]]], '-b / 2', 'b', TIMBER, 0),
      sideways('balk-boven', [[['-ls - b / 2', '-h'], ['-b / 2', '-h'], ['-b / 2', '-h / 2'], ['b / 2', '-h / 2'], ['b / 2', '-h'], ['ls + b / 2', '-h'], ['ls + b / 2', 0], ['-ls - b / 2', 0]]], '-b / 2', 'b', TIMBER)],
    [[71, 171], [100, 200]].map(([b, h]) => type(`Halfhoutverbinding ${b} x ${h}`, `Halved joint ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'halfhouts', 'houtverbinding', 'kruisverbinding'], `${b}x${h}`)), `${SHAPE} ${DESIGN}`),
];

const nut = (id, d, sw, y0, x, z) => knob(id, [[y0, 0], [y0, `${sw} / 2`], [`(${y0}) + 0.8 * ${d}`, `${sw} / 2`], [`(${y0}) + 0.8 * ${d}`, 0]], ZINC, { dx: x, dz: z });
const DIAGONAL = 'sqrt(b * b + h * h)';
/** A plate along the diagonal of a bay: from p to q along it and w wide, both from the middle. */
const slanted = (id, side, p, q, w, y0, t) => { const at = (u, v) => [`${side} * ((${u}) * b / ${DIAGONAL} - (${v}) * h / ${DIAGONAL})`, `(${u}) * h / ${DIAGONAL} + (${v}) * b / ${DIAGONAL} + h / 2`]; const ring = [at(p, `-(${w}) / 2`), at(q, `-(${w}) / 2`), at(q, `(${w}) / 2`), at(p, `(${w}) / 2`)]; return facing(id, [side > 0 ? ring : ring.reverse()], y0, t, 'staal'); };
const onLine = (side, u) => [`${side} * (${u}) * b / ${DIAGONAL}`, `(${u}) * h / ${DIAGONAL} + h / 2`];
const STEELS = [
  { ...steel('windverband', ['Windverband', 'Wind bracing'], ['Kruis van twee stalen strippen met schetsplaten en bouten, in een vak tussen kolommen.', 'Cross of two steel strips with gusset plates and bolts, in a bay between columns.'], 'IfcElementAssembly',
    [free('b', 'b', 'Breedte vak', 'Bay width', 2560, 1500), free('h', 'h', 'Hoogte vak', 'Bay height', 2262, 1500), size('bs', 'b_s', 'Breedte strip', 'Strip width'), size('ts', 't_s', 'Dikte strip', 'Strip thickness'), size('tp', 't_p', 'Dikte schetsplaat', 'Gusset thickness'), size('db', 'd_b', 'Diameter bout', 'Bolt diameter')],
    [1, -1].flatMap((side, k) => { const y0 = k ? 'tp + ts' : 'tp'; const e = `${DIAGONAL} / 2`; return [slanted(`strip-${k + 1}`, side, `50 - ${e}`, `${e} - 50`, 'bs', y0, 'ts'), [-1, 1].flatMap((end, i) => { const n = 2 * k + i + 1; return [slanted(`schetsplaat-${n}`, side, end < 0 ? `-10 - ${e}` : `${e} - 300`, end < 0 ? `300 - ${e}` : `${e} + 10`, 175, k ? '2 * tp + ts - tp' : 0, 'tp').map((x) => (k ? JSON.parse(JSON.stringify(x).replaceAll('"2 * tp + ts - tp"', '"tp + 2 * ts"')) : x)), [120, 220].map((u, j) => { const [x, z] = onLine(side, end < 0 ? `${u} - ${e}` : `${e} - ${u}`); return nut(`bout-${2 * (n - 1) + j + 1}`, 'db', '1.5 * db', k ? '2 * tp + 2 * ts' : 'tp + ts', x, z); })]; })]; }),
    [type('Windverband 50 x 10', 'Wind bracing 50 x 10', { bs: 50, ts: 10, tp: 8, db: 16 }, ['50x10', 'kruisverband', 'stabiliteitsverband', 'trekstrip'], '50x10')], `${READ} De boutmaat is een voorbeeld. Kolommen, liggers en lassen zijn niet getekend; de constructeur bepaalt de maten.`), category: 'beams', folder: '28-draagconstructie' },
  steel('hijsblik', ['Hijsplaatje', 'Lifting bracket'], ['Gezette stalen plaat met een hijsoog, voor houtskeletbouwelementen.', 'Folded steel plate with a lifting eye, for timber frame elements.'], 'IfcDiscreteAccessory', [L, H, B, T, size('do', 'd_o', 'Diameter hijsoog', 'Eye diameter')],
    (() => { const end = (far) => [[0, '-b / 2'], ...arc('b / 2', 'b / 2', -90, 90, 12, [`${far} - b / 2`, 0]), [0, 'b / 2']]; const hole = (d, x, y = 0) => arc(`${d} / 2`, `${d} / 2`, 0, 330, 11, [x, y]);
      return [upright('voet', [end('l'), hole('do', 'l - b / 2'), ...[[20, -10], [20, 10], [36, 0], [48, -10], [48, 10]].map(([x, y]) => hole(5, x, y))], 0, 't', ZINC), sideways('oog', [end('(h - t)').map(([x, y]) => [y, x]).reverse(), hole('do', 0, 'h - t - b / 2')], 0, 't', ZINC, 't')]; })(),
    [type('Hijsplaatje 90 x 93', 'Lifting bracket 90 x 93', { l: 90, h: 93, b: 40, t: 3, do: 25 }, ['90x93', 'hijsoog', 'hijsblik', 'hijsvoorziening'], '90x93')], `${READ} Het hijsoog en de gaten zijn een voorbeeld. De draagkracht volgt uit de opgave van de fabrikant.`),
  steel('muuranker', ['Muuranker', 'Wall tie anchor'], ['Sierlijk stalen anker dat een balklaag aan een gemetselde muur koppelt.', 'Exposed steel anchor that ties a joist floor to a masonry wall.'], 'IfcDiscreteAccessory', [H, B, T, free('la', 'l_a', 'Lengte trekstaaf', 'Tie rod length', 600, 200), D],
    [box('schieter', ['-b / 2', 'b / 2'], ['-t', 0], ['-h / 2', 'h / 2'], 'staal'), knob('trekstaaf', [[0, 0], [0, 'd / 2'], ['la', 'd / 2'], ['la', 0]], 'staal'), box('veer', ['-d / 2', 'd / 2'], ['la - 200', 'la'], ['-d / 2 - 30', '-d / 2'], 'staal')],
    [[500, 50], [800, 50]].map(([h, b]) => type(`Muuranker ${h}`, `Wall tie anchor ${h}`, { h, b, t: 20, d: 20 }, [`${h}`, 'schieter', 'gevelanker', 'balkanker'], `h${h}`)), SHAPE, { schieter: DARK }),
  { ...steel('koudebrugonderbreking', ['Koudebrugonderbreking', 'Structural thermal break'], ['Isolatie met doorgaande wapening tussen een vloer en een betonnen balkon.', 'Insulation with continuous reinforcement between a floor and a concrete balcony.'], 'IfcElementAssembly', [H, B, count('n', 'n', 'Aantal trekstaven', 'Number of tension bars'), free('s', 's', 'Staafafstand', 'Bar spacing', 100, 60), size('dt', 'd_t', 'Diameter trekstaaf', 'Tension bar diameter'), size('dd', 'd_d', 'Diameter dwarskrachtstaaf', 'Shear bar diameter')],
    [box('isolatie', ['-n * s / 2', 'n * s / 2'], ['-b / 2', 'b / 2'], [0, 'h'], 'isolatie-eps'),
      node('trekstaaf', 'bar', { path: [[-700, 'h - 40'], [700, 'h - 40']], d: 'dt', di: 0, r: 0, y: '-(n - 1) * s / 2', count: 'n', step: 's' }, { material: 'betonstaal', axis: 'y' }),
      node('dwarskrachtstaaf', 'bar', { path: [['-b / 2 - 400', 'h - 55'], ['-b / 2 - 20', 'h - 55'], ['-b / 2 - 20', 35], ['b / 2 + 45', 'h - 55'], ['b / 2 + 400', 'h - 55']], d: 'dd', di: 0, r: 'dd', y: '-(n / 2 - 1) * s + 20', count: 'n / 2', step: '2 * s' }, { material: 'betonstaal', axis: 'y' }),
      node('drukelement', 'bar', { path: [['-b / 2 - 15', 35], ['b / 2 + 15', 35]], d: 40, di: 0, r: 0, y: '-(n / 2 - 1) * s - 20', count: 'n / 2', step: '2 * s' }, { material: 'beton', axis: 'y' })],
    [[160, 10], [200, 10], [200, 12], [240, 12]].map(([h, dt]) => type(`Koudebrugonderbreking ${h}, Ø${dt}`, `Structural thermal break ${h}, Ø${dt}`, { h, b: 80, n: 10, dt, dd: 8 }, [`${h}`, 'balkonanker', 'thermische onderbreking', 'balkonaansluiting'], `h${h}-d${dt}`)), `${SHAPE} De lengte van de trekstaven is overgenomen. De constructeur of de fabrikant bepaalt de staven.`), category: 'reinforcement', folder: '24-wapening', material: 'betonstaal' },
];

const RAILS = (top) => [-1, 1].map((s, i) => box(`stijl-${i + 1}`, [`${s} * (b / 2 + 5) - 5`, `${s} * (b / 2 + 5) + 5`], ['-37.5', '37.5'], [0, top], ZINC));
const RUNGS = [B, H, size('st', 's', 'Sportafstand', 'Rung spacing'), size('ds', 'd_s', 'Diameter sport', 'Rung diameter')];
const rungs = bars('sport', 'x', 'ds', { at: 'st', from: '-b / 2', to: 'b / 2', count: down('(h - 50) / st'), step: 'st' }, ZINC);
const wallTies = [0.12, 0.88].flatMap((k, j) => [-1, 1].map((s, i) => box(`muursteun-${2 * j + i + 1}`, [`${s} * (b / 2 + 5) - 4`, `${s} * (b / 2 + 5) + 4`], [37.5, 200], [`${k} * h - 25`, `${k} * h + 25`], ZINC)));
const ladder = (nl, en, list, more) => list.map((h) => type(`${nl} ${h}`, `${en} ${h}`, { b: 400, h, st: 305, ds: 20 }, [`${h}`, ...more], `h${h}`));
const STEP = [B, free('H', 'H', 'Hoogte', 'Rise', 2800, 2000)];
const CLIMBS = [
  climb('ladder', ['Vaste ladder', 'Fixed ladder'], ['Stalen ladder aan een wand, met doorlopende stijlen om op te stappen.', 'Steel ladder on a wall, with stiles that run on to step off.'], 'IfcStair', RUNGS, [RAILS('h + 1070'), rungs, wallTies], ladder('Vaste ladder', 'Fixed ladder', [3050, 4635], ['klimladder', 'wandladder', 'gevelladder']), `${READ} De maat 3050 en de muursteunen zijn een voorbeeld. Toets de ladder aan de regels voor vaste ladders.`),
  climb('kooiladder', ['Kooiladder', 'Caged ladder'], ['Stalen ladder aan een wand, met een kooi tegen achterovervallen.', 'Steel ladder on a wall, with a cage against falling backwards.'], 'IfcStair', [...RUNGS, size('rk', 'r_k', 'Straal kooi', 'Cage radius')],
    [RAILS('h + 900'), rungs, wallTies, [0, 1, 2, 3, 4].map((i) => post(`kooiband-${i + 1}`, [[0, 'rk'], [0, 'rk + 8'], [75, 'rk + 8'], [75, 'rk']], ZINC, { dy: '-rk - 38', dz: `2200 + ${i} * (h + 825 - 2200) / 4` })), [-150, -120, -90, -60, -30].map((a, i) => bars(`kooistaaf-${i + 1}`, 'z', 14, { at: `${Math.cos((a * Math.PI) / 180).toFixed(5)} * (rk - 7)`, from: 2200, to: 'h + 900', y: `${Math.sin((a * Math.PI) / 180).toFixed(5)} * (rk - 7) - rk - 38` }, ZINC))],
    ladder('Kooiladder', 'Caged ladder', [4880, 6100], ['ladder met kooi', 'klimkooi', 'gevelladder']).map((t) => ({ ...t, values: { ...t.values, rk: 340 } })), `${READ} De maat 4880, de muursteunen en de verdeling van de banden zijn een voorbeeld. De kooi is als volle ring getekend. Toets de ladder aan de regels voor vaste ladders.`),
  { ...climb('trap-hout', ['Houten steektrap', 'Timber straight flight'], ['Rechte open houten trap met twee trapbomen en dertien treden.', 'Straight open timber stair with two strings and thirteen treads.'], 'IfcStairFlight', [...STEP, free('g', 'g', 'Aantrede', 'Going', 220, 180), free('ta', 't_a', 'Dikte trede', 'Tread thickness', 38, 25)],
    (() => { const c = (y) => `(${y}) * H / 14 / g`; const string = [[-40, 0], ['150 * g * 14 / H', 0], ['13 * g + 40', `${c('13 * g + 40')} - 150`], ['13 * g + 40', `${c('13 * g + 40')} + H / 14 + 40`], [-40, `${c(-40)} + H / 14 + 40`]]; return [[-1, 1].map((s, i) => sideways(`trapboom-${i + 1}`, [string], s < 0 ? '-b / 2' : 'b / 2 - 40', 40, TIMBER)), Array.from({ length: 13 }, (_, i) => box(`trede-${i + 1}`, ['40 - b / 2', 'b / 2 - 40'], [`${i} * g - 30`, `${i + 1} * g`], [`${i + 1} * H / 14 - ta`, `${i + 1} * H / 14`], TIMBER))]; })(),
    [800, 900, 1000].map((b) => type(`Houten steektrap ${b}`, `Timber straight flight ${b}`, { b }, [`${b}`, 'open trap', 'rechte trap', 'vlizotrap vast'].slice(0, 3), `b${b}`)), `${SHAPE} De leuning is niet getekend. Toets de op- en aantrede aan het Besluit bouwwerken leefomgeving.`), material: TIMBER },
  climb('spiltrap', ['Spiltrap', 'Spiral stair'], ['Stalen trap die om een spil draait, met spijlen en een leuning.', 'Steel stair that winds round a central column, with balusters and a handrail.'], 'IfcStair', [D, free('H', 'H', 'Hoogte', 'Rise', 2990, 2300), size('ds', 'd_s', 'Diameter spil', 'Column diameter')],
    [post('spil', [[0, 0], [0, 'ds / 2'], ['H + 1000', 'ds / 2'], ['H + 1000', 0]], ZINC), Array.from({ length: 13 }, (_, i) => { const a = (k) => ((i * 27.7 + k) * Math.PI) / 180; const at = (r, k) => [`${Math.cos(a(k)).toFixed(5)} * ${r}`, `${Math.sin(a(k)).toFixed(5)} * ${r}`]; const z = `${i + 1} * H / 13`; return [upright(`trede-${i + 1}`, [[at('ds / 2', -8), ...[-1, 6, 13, 20, 27, 31].map((k) => at('d / 2', k)), at('ds / 2', 38)]], `${z} - 40`, 40, ZINC), bars(`spijl-${i + 1}`, 'z', 16, { at: at('(d / 2 - 25)', 14)[0], y: at('(d / 2 - 25)', 14)[1], from: z, to: `${z} + 895` }, ZINC)]; }),
      node('leuning', 'blade', { r0: 'd / 2 - 45', r1: 'd / 2 - 5', t: 40, pitch: 'H / 13 * 360 / 27.7', turns: 12 * 27.7 / 360, count: 1, z0: 'H / 13 + 893' }, { material: ZINC, })],
    [1400, 1600, 1800].map((d) => type(`Spiltrap Ø${d}`, `Spiral stair Ø${d}`, { d, ds: 114 }, [`Ø${d}`, 'wenteltrap', 'draaitrap'], `d${d}`)), `${SHAPE} De leuning begint boven het midden van de eerste trede. Het bordes is niet getekend. Toets de treden aan het Besluit bouwwerken leefomgeving.`),
  guard('trapleuning', ['Muurleuning', 'Wall handrail'], ['Ronde leuning op steunen aan een wand.', 'Round handrail on brackets on a wall.'], 'IfcRailing', [D, free('L', 'L', 'Lengte', 'Length', 2000, 400), free('hl', 'h_l', 'Hoogte boven de vloer', 'Height above the floor', 900, 500), free('v', 'v', 'Afstand hart tot wand', 'Distance from centre to wall', 75, 60)],
    [bar('leuning', [['-L / 2', 'hl'], ['L / 2', 'hl']], 'd', STEEL, { di: 'd - 4', dy: '-v' }), [-1, 0, 1].map((k, i) => [knob(`rozet-${i + 1}`, [[-5, 0], [-5, 32], [0, 32], [0, 0]], STEEL, { dx: `${k} * (L / 2 - 150)`, dz: 'hl - 70' }), bar(`steun-${i + 1}`, [[-5, 'hl - 70'], ['-v', 'hl - 70'], ['-v', 'hl - d / 2 + 1']], 12, STEEL, { out: true, r: 20, dx: `${k} * (L / 2 - 150)` })])],
    [42.4, 48.3].map((d) => type(`Muurleuning Ø${String(d).replace('.', ',')}`, `Wall handrail Ø${d}`, { d }, [`Ø${d}`, 'trapleuning', 'handrail', 'leuning'], `d${String(d).replace('.', '-')}`)), SHAPE),
];

const PANEL = [free('b', 'b', 'Breedte', 'Width', 2500, 1000), H];
const posts = (w, l, top) => [-1, 1].map((s, i) => box(`paal-${i + 1}`, [`${s} * b / 2 - ${w / 2}`, `${s} * b / 2 + ${w / 2}`], [-l / 2, l / 2], [0, top], ZINC));
const GROUND = 'De fundering van de palen is niet getekend.';
const GREEN = [0.06, 0.25, 0.17, 0.35];
const FENCES = [
  fence('spijlenhekwerk', ['Spijlenhekwerk', 'Bar fence'], ['Stalen terreinhek van ronde spijlen tussen twee regels.', 'Steel site fence of round bars between two rails.'], 'IfcRailing', PANEL,
    [posts(60, 60, 'h + 50'), [150, 'h - 190'].map((z, i) => box(`regel-${i + 1}`, ['30 - b / 2', 'b / 2 - 30'], [-20, 20], [z, `${z} + 40`], ZINC)), bars('spijl', 'z', 25, { at: `(2 - ${up('(b - 60) / 125')}) * (b - 60) / ${up('(b - 60) / 125')} / 2`, from: 80, to: 'h', count: `${up('(b - 60) / 125')} - 1`, step: `(b - 60) / ${up('(b - 60) / 125')}` }, ZINC)],
    [1500, 1800, 2000].map((h) => type(`Spijlenhekwerk ${h}`, `Bar fence ${h}`, { h }, [`${h}`, 'terreinhek', 'spijlenhek', 'erfafscheiding'], `h${h}`)), `${SHAPE} ${GROUND}`, { paal: GREEN, regel: GREEN, spijl: GREEN }),
  fence('staafmathekwerk', ['Dubbelstaafmathekwerk', 'Double-wire mesh fence'], ['Hekwerk van gelaste staafmatten met dubbele horizontale draden.', 'Fence of welded mesh panels with double horizontal wires.'], 'IfcRailing', PANEL,
    [posts(60, 40, 'h + 50'), bars('draad', 'z', 6, { at: `-${down('(b - 80) / 100')} * 50`, from: 50, to: 'h', count: `${down('(b - 80) / 100')} + 1`, step: 100 }, ZINC), [-7, 7].map((y, i) => bars(`dwarsdraad-${i + 1}`, 'x', 8, { at: 80, from: '30 - b / 2', to: 'b / 2 - 30', count: `${down('(h - 100) / 200')} + 1`, step: 200, y }, ZINC))],
    [1230, 1830, 2030].map((h) => type(`Dubbelstaafmathekwerk ${h}`, `Double-wire mesh fence ${h}`, { h }, [`${h}`, 'staafmathek', 'terreinhek', 'gaashekwerk'], `h${h}`)), `${SHAPE} De verticale draden staan voor de leesbaarheid 100 mm uit elkaar; in een echte mat is dat 50 mm. ${GROUND}`, { paal: GREEN, draad: GREEN, 'dwarsdraad-1': GREEN, 'dwarsdraad-2': GREEN }),
  temporary('bouwhek', ['Bouwhek', 'Site fence panel'], ['Verplaatsbaar hek van buis en draad in twee betonvoeten.', 'Movable panel of tube and wire in two concrete feet.'], 'IfcRailing', [B, H],
    [[-1, 1].map((s, i) => bars(`staander-${i + 1}`, 'z', 42, { at: `${s} * (b / 2 - 21)`, from: 20, to: 'h' }, ZINC)), [150, 'h - 21'].map((z, i) => bars(`ligger-${i + 1}`, 'x', 30, { at: z, from: '42 - b / 2', to: 'b / 2 - 42' }, ZINC)), bars('draad', 'z', 4, { at: `-${down('(b - 100) / 120')} * 60`, from: 150, to: 'h - 21', count: `${down('(b - 100) / 120')} + 1`, step: 120 }, ZINC), bars('dwarsdraad', 'x', 4, { at: '150 + (h - 171) / 7', from: '42 - b / 2', to: 'b / 2 - 42', count: 6, step: '(h - 171) / 7' }, ZINC), [-1, 1].map((s, i) => box(`voet-${i + 1}`, [`${s} * (b / 2 - 21) - 115`, `${s} * (b / 2 - 21) + 115`], [-350, 350], [0, 140], 'beton'))],
    [type('Bouwhek 3500 x 2000', 'Site fence panel 3500 x 2000', { b: 3500, h: 2000 }, ['3500x2000', 'bouwplaatshek', 'tijdelijk hekwerk'], '3500x2000')], SHAPE),
];

const rose = (id, z = 0, d = 52) => knob(id, [[-8, 0], [-8, `${d / 2 - 2}`], [-6, d / 2], [0, d / 2], [0, 0]], STEEL, { dz: z });
const DOOR = 'Getekend is de kant van de deur waar je voor staat; het vlak van de deur is y = 0.';
const FITTINGS = [
  fitting('deurkruk', ['Deurkruk', 'Lever handle'], ['Rechte deurkruk op een ronde rozet, met een cilinderrozet eronder.', 'Straight lever handle on a round rose, with a cylinder rose below.'], 'IfcDiscreteAccessory', [free('l', 'l', 'Lengte', 'Length', 135, 80), size('d', 'd', 'Diameter kruk', 'Lever diameter'), free('u', 'u', 'Uitsteek', 'Projection', 60, 45), free('c', 'c', 'Afstand kruk tot cilinder', 'Distance from lever to cylinder', 72, 55)],
    [rose('rozet'), knob('hals', [['d / 2 - u', 0], ['d / 2 - u', 'd / 2'], [-8, 'd / 2'], [-8, 0]], STEEL), bar('kruk', [['-d / 2', 0], ['l - d / 2', 0]], 'd', STEEL, { dy: 'd / 2 - u' }), rose('cilinderrozet', '-c'), knob('cilinder', [[-12, 0], [-12, 8.5], [-8, 8.5], [-8, 0]], 'metaal-messing', { dz: '-c' })],
    [19, 22].map((d) => type(`Deurkruk Ø${d}`, `Lever handle Ø${d}`, { d }, [`Ø${d}`, 'kruk', 'deurklink', 'deurbeslag'], `d${d}`)), `${SHAPE} ${DOOR}`),
  fitting('deurgreep', ['Deurgreep', 'Pull handle'], ['Beugelgreep van buis op twee rozetten.', 'D-shaped pull handle of tube on two roses.'], 'IfcDiscreteAccessory', [size('h', 'h', 'Hartafstand', 'Centre distance'), D, free('u', 'u', 'Uitsteek', 'Projection', 75, 60)],
    [rose('rozet-1', 'h / 2'), rose('rozet-2', '-h / 2'), bar('greep', [[-8, 'h / 2'], ['d / 2 - u', 'h / 2'], ['d / 2 - u', '-h / 2'], [-8, '-h / 2']], 'd', STEEL, { out: true, r: 'd' })],
    [[300, 25], [600, 25], [1200, 30]].map(([h, d]) => type(`Deurgreep ${h}`, `Pull handle ${h}`, { h, d }, [`${h}`, 'beugelgreep', 'trekker', 'deurbeslag'], `h${h}`)), `${SHAPE} ${DOOR}`),
  fitting('raamkruk', ['Raamkruk', 'Window handle'], ['Kruk op een ovale rozet, voor een draaikiepraam.', 'Handle on an oval rose, for a tilt-and-turn window.'], 'IfcDiscreteAccessory', [free('l', 'l', 'Lengte', 'Length', 125, 80), size('d', 'd', 'Diameter kruk', 'Handle diameter'), free('u', 'u', 'Uitsteek', 'Projection', 58, 45)],
    [sheet('rozet', [rounded(32, 70, 15.9)], -10, 10, STEEL, 0), knob('hals', [['d / 2 - u', 0], ['d / 2 - u', 'd / 2'], [-10, 'd / 2'], [-10, 0]], STEEL), bar('kruk', [[0, 'd / 2'], [0, 'd / 2 - l']], 'd', STEEL, { dy: 'd / 2 - u' })],
    [type('Raamkruk Ø19', 'Window handle Ø19', { d: 19 }, ['Ø19', 'raambeslag', 'draaikiepkruk'], 'd19')], `${SHAPE} ${DOOR}`),
  fitting('scharnier', ['Scharnier', 'Hinge'], ['Kogellagerscharnier met twee bladen en een knoop.', 'Ball bearing hinge with two leaves and a knuckle.'], 'IfcDiscreteAccessory', [H, B, T, D],
    [[-1, 1].map((s, i) => facing(`blad-${i + 1}`, [rounded('b / 2 - 2', 'h', 8).map(([x, z]) => [`${s} * (b / 4 + 1) + ${x}`, z]), ...[-0.32, 0, 0.32].map((k) => arc(2.5, 2.5, 0, 330, 11, [`${s} * (b / 4 + 1) + ${k === 0 ? 1 : -1} * 0.08 * b`, `${k} * h`]))], 0, 't', STEEL)), [0, 1, 2, 3].map((i) => post(`knoop-${i + 1}`, [[0.4, 0], [0.4, 'd / 2'], ['h / 4 - 0.4', 'd / 2'], ['h / 4 - 0.4', 0]], STEEL, { dy: '-d / 2 + t', dz: `${i} * h / 4 - h / 2` })), [-1, 1].map((s, i) => post(`dop-${i + 1}`, s < 0 ? [[-3, 0], [-3, 'd / 2 - 2'], [0, 'd / 2'], [0, 0]] : [[0, 0], [0, 'd / 2'], [3, 'd / 2 - 2'], [3, 0]], STEEL, { dy: '-d / 2 + t', dz: `${s} * h / 2` }))],
    [[89, 89], [89, 125]].map(([h, b]) => type(`Scharnier ${h} x ${b}`, `Hinge ${h} x ${b}`, { h, b, t: 3, d: 14 }, [`${h}x${b}`, 'kogellagerscharnier', 'deurbeslag'], `${h}x${b}`)), `${SHAPE} Het scharnier is open getekend.`),
];

export const FAMILIES = [...ROOFS, ...GUTTERS, ...JOINTS, ...STEELS, ...CLIMBS, ...FENCES, ...FITTINGS];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-envelope.mjs')) writeFamilies(FAMILIES);
