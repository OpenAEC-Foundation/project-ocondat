// Makes the parts of building services: air ducts, pipes, sanitary ware, cable trays,
// outlets and luminaires; toilets and basins are in import-sanitary.mjs. Only sizes were read from the source; the shapes are our own.
//   node tools/library/import-services.mjs
import { DATE, B, D, H, L, LONG, T, IFC, SFB, along, box, count, free, node, size, turnUp, type, writeFamilies, documentOf } from './import-library-parts.mjs';

const ZINC = 'staal-thermisch-verzinkt';
const COPPER = 'metaal-koper';
const WHITE = 'keramiek';
const PLAIN = 'generiek';
const TUTORIAL = 'BIM Tutorials, Revit-bibliotheek 2024, onderdelen voor installaties';
const service = (category, folder, sfb) => (id, name, text, ifc, lod, preview, parameters, nodes, types, use, note, material) => ({
  id, name, text, folder, category, lod, preview, material, classification: [IFC(ifc), SFB(sfb)], parameters, nodes, types, note,
  sources: [{ name: TUTORIAL, consulted: DATE, use }],
});
const air = service('ventilation', '57-luchtbehandeling', '57.1');
const heat = service('ventilation', '56-warmtedistributie', '56.1');
const water = service('plumbing', '53-water', '53.1');
const drain = service('plumbing', '52-afvoer', '52.1');
const ware = service('plumbing', '74-sanitair', '74.1');
const supply = service('electrical', '61-elektra', '61.1');
const light = service('electrical', '63-verlichting', '63.1');
const data = service('electrical', '64-communicatie', '64.1');
const fire = (category) => service(category, '65-beveiliging', '65.1');

const WALL = (value, name = 'Wanddikte') => free('t', 't', name, name === 'Wanddikte' ? 'Wall thickness' : 'Sheet thickness', value, 0.3);
const ANGLE = { name: 'a', symbol: 'α', kind: 'number', unit: 'deg', role: 'instance', default: { number: 90 }, minimum: 15, maximum: 90, names: T('Bochthoek in graden', 'Angle of the bend in degrees') };
const RADIUS = size('R', 'R', 'Straal hartlijn', 'Radius of the centre line');
const END = (value) => free('s', 's', 'Recht eind', 'Straight end', value, 1);
const TUBE = node('doorsnede', 'circleHollow', { d: 'd', t: 't' });
/** A tube along a line in the x-z plane. */
const tube = (id, path, material, d = 'd', di = `${d} - 2 * t`, r = 0) => node(id, 'bar', { path, d, di, r, y: 0, count: 1, step: 0 }, { material });
const bend = (material) => tube('bocht', [['-s - R * tan(a / 2)', 0], [0, 0], ['(s + R * tan(a / 2)) * cos(a)', '(s + R * tan(a / 2)) * sin(a)']], material, 'd', 'd - 2 * t', 'R');
const turned = (id, corners, material) => node(id, 'turn', { section: corners }, { material });
const standing = (id, profile, z0, length, material) => node(id, 'standing', { z0, length }, { profile, material });
/** Corners of a quarter circle round (0, 0), as formulas of its radius. */
const quarter = (r) => Array.from({ length: 13 }, (_, i) => (i * Math.PI) / 24).map((v) => [`${Math.cos(v).toFixed(6)} * ${r}`, `${Math.sin(v).toFixed(6)} * ${r}`]);
// An outline is laid round its own middle, so it is put back in its place.
const sector = (id, inner, outer) => [node(`${id}-vorm`, 'outline', { loops: [...quarter(outer), ...quarter(inner).reverse()] }), node(id, 'place', { dx: `${outer} / 2`, dy: `${outer} / 2` }, { profile: `${id}-vorm` })];
const diameters = (nl, en, list, values = () => ({}), more = () => []) => list.map((d) => type(`${nl} Ø${d}`, `${en} Ø${d}`, { d, ...values(d) }, [`Ø${d}`, `${nl.toLowerCase()} ${d}`, ...more(d)], `d${d}`));
const rectangles = (nl, en, list, values = () => ({})) => list.map(([b, h]) => type(`${nl} ${b} x ${h}`, `${en} ${b} x ${h}`, { b, h, ...values(b, h) }, [`${b}x${h}`, `${nl.toLowerCase()} ${b}x${h}`]));

const ROUND_DUCT = [100, 125, 160, 200, 250, 315, 400, 500];
const RECT_DUCT = [[200, 200], [300, 200], [400, 200], [400, 300], [500, 300], [600, 400], [800, 400], [1000, 500]];
const SERIES = 'De reeks maten is een gangbare keuze en geen volledige productreeks.';
const LEAVE = 'Flenzen, rubberringen en naden zijn niet getekend.';

const MECHANICAL = [
  air('kanaal-rond', ['Luchtkanaal, rond', 'Air duct, round'], ['Recht stuk rond luchtkanaal van verzinkt staal.', 'Straight round air duct of galvanised steel.'], 'IfcDuctSegment', 200, 'd200',
    [D, WALL(0.7), LONG(500)], [TUBE, along('kanaal', ZINC)], diameters('Luchtkanaal rond', 'Round duct', ROUND_DUCT), 'De vorm en de aansluitmaten', `${SERIES} De wanddikte is een voorbeeld. ${LEAVE}`, ZINC),
  air('kanaal-rechthoekig', ['Luchtkanaal, rechthoekig', 'Air duct, rectangular'], ['Recht stuk rechthoekig luchtkanaal van verzinkt staal.', 'Straight rectangular air duct of galvanised steel.'], 'IfcDuctSegment', 200, '400x300',
    [B, H, WALL(1), LONG(500)], [node('doorsnede', 'rectangleHollow', { b: 'b', h: 'h', t: 't', ro: 0, ri: 0 }), along('kanaal', ZINC)], rectangles('Luchtkanaal', 'Duct', RECT_DUCT), 'De vorm en de aansluitmaten', `${SERIES} De wanddikte is een voorbeeld. ${LEAVE}`, ZINC),
  air('bocht-rond', ['Bocht luchtkanaal, rond', 'Duct bend, round'], ['Ronde bocht; de hoek is te kiezen van 15 tot 90 graden.', 'Round bend; the angle can be set from 15 to 90 degrees.'], 'IfcDuctFitting', 300, 'd200',
    [D, RADIUS, ANGLE, WALL(0.7), END(50)], [bend(ZINC)], diameters('Bocht rond', 'Round bend', ROUND_DUCT, (d) => ({ R: d })), 'De straal van de hartlijn is gelijk aan de diameter', `${SERIES} De wanddikte en het rechte eind zijn een voorbeeld. ${LEAVE}`, ZINC),
  air('bocht-rechthoekig', ['Bocht luchtkanaal, rechthoekig', 'Duct bend, rectangular'], ['Rechthoekige bocht van 90 graden.', 'Rectangular bend of 90 degrees.'], 'IfcDuctFitting', 300, '400x300',
    [B, H, free('ri', 'r_i', 'Binnenstraal', 'Inner radius', 100, 20), WALL(1)],
    [...sector('vlak', 'ri', '(ri + b)'), standing('bodem', 'vlak', '-h/2', 't', ZINC), ...sector('vlak-boven', 'ri', '(ri + b)'), standing('boven', 'vlak-boven', 'h/2 - t', 't', ZINC), ...sector('rand-binnen', 'ri', '(ri + t)'), standing('binnenwand', 'rand-binnen', 't - h/2', 'h - 2 * t', ZINC), ...sector('rand-buiten', '(ri + b - t)', '(ri + b)'), standing('buitenwand', 'rand-buiten', 't - h/2', 'h - 2 * t', ZINC)],
    rectangles('Bocht', 'Bend', RECT_DUCT), 'De binnenstralen 50, 100 en 150', `${SERIES} De wanddikte is een voorbeeld. ${LEAVE}`, ZINC),
  air('t-stuk-rond', ['T-stuk luchtkanaal, rond', 'Duct tee, round'], ['Doorgaand rond kanaal met een haakse aftakking.', 'Round through duct with a square branch.'], 'IfcDuctFitting', 200, 'd200-160',
    [D, size('d2', 'd_2', 'Diameter aftakking', 'Branch diameter'), WALL(0.7), END(50)], [tube('doorgaand', [['-d2/2 - s', 0], ['d2/2 + s', 0]], ZINC), tube('aftakking', [[0, 'sqrt(d * d - d2 * d2) / 2'], [0, 'd/2 + s']], ZINC, 'd2')],
    [[125, 100], [160, 125], [200, 125], [200, 160], [250, 160], [250, 200], [315, 200], [315, 250], [400, 315]].map(([d, d2]) => type(`T-stuk rond ${d} / ${d2}`, `Round tee ${d} / ${d2}`, { d, d2 }, [`${d}-${d2}`, `Ø${d}/${d2}`], `d${d}-${d2}`)), 'De vorm en de aansluitmaten', `${SERIES} De opening achter de aftakking is niet uit het doorgaande kanaal gesneden. ${LEAVE}`, ZINC),
  air('t-stuk-rechthoekig', ['T-stuk luchtkanaal, rechthoekig', 'Duct tee, rectangular'], ['Doorgaand rechthoekig kanaal met een haakse aftakking van dezelfde hoogte.', 'Rectangular through duct with a square branch of the same height.'], 'IfcDuctFitting', 300, '400x300',
    [B, H, size('b2', 'b_2', 'Breedte aftakking', 'Branch width'), WALL(1), END(50)],
    [...[['bodem', ['-h/2', 't - h/2']], ['boven', ['h/2 - t', 'h/2']]].flatMap(([id, z]) => [box(id, ['-b2/2 - s', 'b2/2 + s'], ['-b/2', 'b/2'], z, ZINC), box(`${id}-aftakking`, ['-b2/2', 'b2/2'], ['b/2', 'b/2 + s'], z, ZINC)]),
      box('achterwand', ['-b2/2 - s', 'b2/2 + s'], ['-b/2', 't - b/2'], ['t - h/2', 'h/2 - t'], ZINC), box('voorwand-links', ['-b2/2 - s', '-b2/2'], ['b/2 - t', 'b/2'], ['t - h/2', 'h/2 - t'], ZINC), box('voorwand-rechts', ['b2/2', 'b2/2 + s'], ['b/2 - t', 'b/2'], ['t - h/2', 'h/2 - t'], ZINC),
      box('aftakking-links', ['-b2/2', 't - b2/2'], ['b/2 - t', 'b/2 + s'], ['t - h/2', 'h/2 - t'], ZINC), box('aftakking-rechts', ['b2/2 - t', 'b2/2'], ['b/2 - t', 'b/2 + s'], ['t - h/2', 'h/2 - t'], ZINC)],
    rectangles('T-stuk', 'Tee', RECT_DUCT, (b) => ({ b2: Math.min(b, 400) })), 'De vorm en de aansluitmaten', `${SERIES} De breedte van de aftakking en het rechte eind zijn een voorbeeld. ${LEAVE}`, ZINC),
  air('verloop-rond', ['Verloopstuk luchtkanaal, rond', 'Duct reducer, round'], ['Verloop van een grote naar een kleine diameter, op één hartlijn.', 'Reducer from a large to a small diameter on one centre line.'], 'IfcDuctFitting', 300, 'd200-160',
    [D, size('d2', 'd_2', 'Kleine diameter', 'Small diameter'), free('l', 'l', 'Lengte verloop', 'Length of the taper', 50, 10), WALL(0.7), END(40)],
    [turned('verloop', [['-s', 'd/2 - t'], [0, 'd/2 - t'], ['l', 'd2/2 - t'], ['l + s', 'd2/2 - t'], ['l + s', 'd2/2'], ['l', 'd2/2'], [0, 'd/2'], ['-s', 'd/2']], ZINC)],
    [[125, 100], [160, 125], [200, 160], [250, 200], [315, 250], [400, 315], [500, 400]].map(([d, d2]) => type(`Verloop ${d} / ${d2}`, `Reducer ${d} / ${d2}`, { d, d2 }, [`${d}-${d2}`, `Ø${d}/${d2}`], `d${d}-${d2}`)), 'Verloop 200/160 en de lengte van 50 mm', `${SERIES} ${LEAVE}`, ZINC),
  air('geluiddemper-rond', ['Geluiddemper, rond', 'Duct silencer, round'], ['Ronde demper met een laag steenwol om de doorgang.', 'Round silencer with a layer of stone wool round its passage.'], 'IfcDuctSilencer', 300, 'd250',
    [D, L, free('i', 'i', 'Dikte demping', 'Thickness of the lining', 50, 10), WALL(0.7), END(50)],
    [turned('demping', [[0, 'd/2'], ['l', 'd/2'], ['l', 'd/2 + i'], [0, 'd/2 + i']], 'isolatie-steenwol'), turned('mantel', [['-s', 'd/2 - t'], ['0 - t', 'd/2 - t'], ['0 - t', 'd/2 + i'], ['l + t', 'd/2 + i'], ['l + t', 'd/2 - t'], ['l + s', 'd/2 - t'], ['l + s', 'd/2'], ['l + 2 * t', 'd/2'], ['l + 2 * t', 'd/2 + i + t'], ['-2 * t', 'd/2 + i + t'], ['-2 * t', 'd/2'], ['-s', 'd/2']], ZINC)],
    diameters('Geluiddemper', 'Silencer', [125, 160, 200, 250, 315, 400], () => ({ l: 600 })), 'Diameter 250 en lengte 600', `${SERIES} De dikte van de demping is een voorbeeld; de geperforeerde binnenbuis is niet getekend. De demping in dB staat er niet bij.`, ZINC),
  air('brandklep-rechthoekig', ['Brandklep, rechthoekig', 'Fire damper, rectangular'], ['Kanaalstuk met een klep die bij brand dichtvalt.', 'Duct piece with a blade that closes in a fire.'], 'IfcDamper', 300, '400x300',
    [B, H, L, WALL(1.5), free('tk', 't_k', 'Dikte klepblad', 'Blade thickness', 40, 5)],
    [box('bodem', [0, 'l'], ['-b/2', 'b/2'], ['-h/2', 't - h/2'], ZINC), box('boven', [0, 'l'], ['-b/2', 'b/2'], ['h/2 - t', 'h/2'], ZINC), box('links', [0, 'l'], ['-b/2', 't - b/2'], ['t - h/2', 'h/2 - t'], ZINC), box('rechts', [0, 'l'], ['b/2 - t', 'b/2'], ['t - h/2', 'h/2 - t'], ZINC), box('klepblad', ['l/2 - tk/2', 'l/2 + tk/2'], ['t - b/2', 'b/2 - t'], ['t - h/2', 'h/2 - t'], 'gips'), box('bediening', ['l/2 - 60', 'l/2 + 60'], ['b/2', 'b/2 + 80'], [-60, 60], PLAIN)],
    rectangles('Brandklep', 'Fire damper', RECT_DUCT, () => ({ l: 300 })), 'Maat 400 x 300 en lengte 300', `${SERIES} De klep is dicht getekend. De bediening, de dikte en het materiaal van het blad zijn een voorbeeld; de brandwerendheid volgt uit de verklaring van de fabrikant.`, ZINC),
  air('inregelklep-rond', ['Inregelklep, rond', 'Balancing damper, round'], ['Kort kanaalstuk met een draaibare klep om de luchthoeveelheid in te stellen.', 'Short duct piece with a turning blade to set the air flow.'], 'IfcDamper', 300, 'd125',
    [D, L, WALL(1), free('tk', 't_k', 'Dikte klepblad', 'Blade thickness', 2, 0.5)], [turned('huis', [[0, 'd/2 - t'], ['l', 'd/2 - t'], ['l', 'd/2'], [0, 'd/2']], ZINC), turned('klepblad', [['l/2 - tk/2', 0], ['l/2 + tk/2', 0], ['l/2 + tk/2', 'd/2 - t'], ['l/2 - tk/2', 'd/2 - t']], ZINC), box('hendel', ['l/2 - 10', 'l/2 + 40'], [-8, 8], ['d/2', 'd/2 + 30'], PLAIN)],
    diameters('Inregelklep', 'Balancing damper', [100, 125, 160, 200, 250], () => ({ l: 150 })), 'Diameters 100 en 125 en lengte 150', `${SERIES} De klep is dicht getekend; de hendel is een voorbeeld.`, ZINC),
  air('vav-regelaar-rond', ['VAV-regelaar, rond', 'VAV box, round'], ['Kanaalstuk dat de luchthoeveelheid regelt met een klep en een motor.', 'Duct piece that controls the air flow with a blade and an actuator.'], 'IfcAirTerminalBox', 200, 'd250',
    [D, L, size('d2', 'd_2', 'Diameter mantel', 'Casing diameter'), WALL(1), END(50)],
    [turned('huis', [['-s', 'd/2 - t'], ['l + s', 'd/2 - t'], ['l + s', 'd/2'], ['l', 'd/2'], ['l', 'd2/2'], [0, 'd2/2'], [0, 'd/2'], ['-s', 'd/2']], ZINC), box('regelaar', ['l/2 - 90', 'l/2 + 90'], [-50, 50], ['d2/2', 'd2/2 + 70'], PLAIN)],
    diameters('VAV-regelaar', 'VAV box', [125, 160, 200, 250, 315], (d) => ({ l: 600, d2: d + 50 })), 'Diameter 250, mantel 300 en lengte 600', `${SERIES} De andere maten volgen de maat 250 en zijn een aanname. De motor is als blok getekend.`, ZINC),
  air('plafondrooster', ['Plafondrooster met aansluitbak', 'Ceiling diffuser with plenum box'], ['Vierkant rooster met daarboven een bak en een zijdelingse ronde aansluiting.', 'Square diffuser with a box above it and a round connection at its side.'], 'IfcAirTerminal', 300, '400-125',
    [size('b', 'b', 'Roostermaat', 'Diffuser size'), size('h', 'h', 'Hoogte bak', 'Height of the box'), D, WALL(0.8), free('r', 'r', 'Rand buiten de bak', 'Rim outside the box', 10, 1)],
    [...[0, 1, 2, 3].flatMap((i) => { const [o, n] = [`(b/2 + r - ${i} * b/10)`, `(b/2 + r - ${i} * b/10 - 14)`]; const z = [`${i * 3} - 6`, `${i * 3} - 4`]; return [box(`lamel-${i + 1}-voor`, [`-${o}`, o], [`-${o}`, `-${n}`], z, 'metaal-aluminium'), box(`lamel-${i + 1}-achter`, [`-${o}`, o], [n, o], z, 'metaal-aluminium'), box(`lamel-${i + 1}-links`, [`-${o}`, `-${n}`], [`-${n}`, n], z, 'metaal-aluminium'), box(`lamel-${i + 1}-rechts`, [n, o], [`-${n}`, n], z, 'metaal-aluminium')]; }),
      box('bak-voor', ['-b/2', 'b/2'], ['-b/2', 't - b/2'], [6, 'h'], ZINC), box('bak-achter', ['-b/2', 'b/2'], ['b/2 - t', 'b/2'], [6, 'h'], ZINC), box('bak-links', ['-b/2', 't - b/2'], ['t - b/2', 'b/2 - t'], [6, 'h'], ZINC), box('bak-rechts', ['b/2 - t', 'b/2'], ['t - b/2', 'b/2 - t'], [6, 'h'], ZINC), box('bak-boven', ['-b/2', 'b/2'], ['-b/2', 'b/2'], ['h', 'h + t'], ZINC), tube('aansluiting', [['b/2', 'h/2 + 3'], ['b/2 + 50', 'h/2 + 3']], ZINC)],
    [125, 160, 200].map((d) => type(`Plafondrooster 400, aansluiting ${d}`, `Ceiling diffuser 400, connection ${d}`, { b: 400, h: d === 200 ? 250 : 200, d }, [`400-${d}`, `rooster 400x400 Ø${d}`])), 'Rooster 400, bak 200 hoog en aansluitingen 125 en 200', 'De bak met aansluiting 200 is 250 mm hoog gemaakt, zodat de aansluiting past. De vorm van de lamellen is een voorbeeld en de opening in de bak is niet getekend.', ZINC),
  air('afzuigventiel', ['Afzuigventiel', 'Extract valve'], ['Rond ventiel met een verstelbare schotel, voor toilet, keuken en badkamer.', 'Round valve with an adjustable disc, for toilet, kitchen and bathroom.'], 'IfcAirTerminal', 300, 'd125',
    [D, size('d2', 'd_2', 'Buitendiameter', 'Outside diameter'), WALL(1), free('o', 'o', 'Opening', 'Gap', 10, 2)],
    [turnUp('bus', [[0, 'd/2 - t'], [50, 'd/2 - t'], [50, 'd/2'], [0, 'd/2'], [0, 'd2/2'], [-5, 'd2/2'], [-5, 'd/2 - t']], PLAIN), turnUp('schotel', [['-5 - o', 0], ['-5 - o', 'd/2 - 5'], ['1 - o', 'd/2 - 12'], ['15 - o', 6], [40, 6], [40, 0]], PLAIN)],
    [[100, 140], [125, 165], [160, 200]].map(([d, d2]) => type(`Afzuigventiel Ø${d}`, `Extract valve Ø${d}`, { d, d2 }, [`Ø${d}`, `ventiel ${d}`], `d${d}`)), 'Diameter 125 met een rand van 20 mm', 'De maten 100 en 160 houden dezelfde rand aan en zijn een aanname. De vorm van de schotel is een voorbeeld.', PLAIN),
  air('dakkap', ['Dakkap', 'Roof cowl'], ['Ronde kap op een dakdoorvoer, voor luchtafvoer en ontluchting.', 'Round cowl on a roof outlet, for exhaust air and venting.'], 'IfcAirTerminal', 300, 'd125',
    [D, free('hs', 'h_s', 'Hoogte boven het dak', 'Height above the roof', 300, 50), WALL(1)],
    [turnUp('pijp', [[-200, 'd/2 - t'], ['hs', 'd/2 - t'], ['hs', 'd/2'], [-200, 'd/2']], ZINC), turnUp('kraag', [['hs - 0.25 * d - 50', 'd/2'], ['hs - 50', 'd/2'], ['hs - 50', '0.65 * d'], ['hs - 0.25 * d - 50', '0.65 * d']], ZINC), turnUp('kap', [['hs + 0.2 * d', 0], ['hs + 0.2 * d', '0.9 * d'], ['hs + 0.2 * d + 2', '0.9 * d'], ['hs + 0.62 * d', 0]], ZINC)],
    diameters('Dakkap', 'Roof cowl', [100, 125, 160, 250]), 'De diameters, en kap en kraag naar verhouding van de diameter', 'De hoogte boven het dak en de afstand tussen pijp en kap zijn een voorbeeld; de stelen onder de kap en de plakplaat zijn niet getekend.', ZINC),
  air('luchtbehandelingskast', ['Luchtbehandelingskast', 'Air handling unit'], ['Kast op een frame met vier kanaalaansluitingen, om ruimte te reserveren.', 'Unit on a frame with four duct connections, to reserve space.'], 'IfcUnitaryEquipment', 200, '4000x1300x1500',
    [L, B, H, free('o', 'o', 'Hoogte frame', 'Height of the frame', 100, 10), size('ba', 'b_a', 'Breedte aansluiting', 'Connection width'), size('ha', 'h_a', 'Hoogte aansluiting', 'Connection height')],
    [box('frame-voor', [0, 'l'], ['-b/2', '80 - b/2'], [0, 'o'], ZINC), box('frame-achter', [0, 'l'], ['b/2 - 80', 'b/2'], [0, 'o'], ZINC), ...['retour', 'midden', 'toevoer'].map((id, i) => box(id, [`${i} * l/3 + ${i ? 2 : 0}`, `${i + 1} * l/3`], ['-b/2', 'b/2'], ['o', 'o + h'], ZINC)),
      ...[['toevoer', ['l', 'l + 50'], 0.27], ['retour-aansluiting', ['l', 'l + 50'], 0.77], ['aanzuig', [-50, 0], 0.27], ['afblaas', [-50, 0], 0.77]].map(([id, x, z]) => box(id === 'toevoer' ? 'toevoer-aansluiting' : id, x, ['-ba/2', 'ba/2'], [`o + ${z} * h - ha/2`, `o + ${z} * h + ha/2`], ZINC))],
    [type('Luchtbehandelingskast 4000 x 1300 x 1500', 'Air handling unit 4000 x 1300 x 1500', { l: 4000, b: 1300, h: 1500, ba: 600, ha: 400 }, ['4000x1300x1500', 'LBK'])], 'De buitenmaat, het frame en de aansluitingen', 'De aansluitingen zitten hier op de kopse kanten. De maat hangt af van de luchthoeveelheid: vraag de leverancier. Houd ruimte vrij voor onderhoud.', ZINC),
  heat('verdeler-vloerverwarming', ['Verdeler vloerverwarming', 'Underfloor heating manifold'], ['Verdeler en verzamelaar met een aansluiting per groep.', 'Supply and return manifold with one connection per circuit.'], 'IfcPipeFitting', 200, 'n6',
    [count('n', 'n', 'Aantal groepen', 'Number of circuits'), size('e', 'e', 'Afstand tussen de groepen', 'Distance between circuits'), D, free('dv', 'd_v', 'Diameter verdeler', 'Manifold diameter', 34, 20), free('a', 'a', 'Hoogte tussen verdeler en verzamelaar', 'Height between supply and return', 200, 60)],
    [...[['verzamelaar', 0, 0], ['verdeler', 'a', 1]].map(([id, z]) => tube(id, [[0, z], ['(n - 1) * e + 111.8', z]], 'metaal-messing', 'dv', 'dv - 6')),
      node('groep', 'circle', { d: 'd' }), node('retouren', 'posts', { x: '55.9', count: 'n', step: 'e', z0: '-dv/2 - 60', length: '60' }, { profile: 'groep', material: PLAIN }), node('groep-aanvoer', 'circle', { d: 'd' }), node('aanvoeren', 'posts', { x: '55.9 + d', count: 'n', step: 'e', z0: 'a - dv/2 - 60', length: '60' }, { profile: 'groep-aanvoer', material: PLAIN }),
      node('regelaar', 'circle', { d: 30 }), node('regelaars', 'posts', { x: '55.9', count: 'n', step: 'e', z0: 'dv/2', length: '45' }, { profile: 'regelaar', material: PLAIN })],
    Array.from({ length: 13 }, (_, i) => i + 2).map((n) => type(`Verdeler ${n} groepen`, `Manifold ${n} circuits`, { n, e: 60, d: 16 }, [`${n} groepen`, `verdeler ${n}`], `n${n}`)), 'Het aantal groepen, de afstand van 60 mm en de lengte van de verzamelaar', 'De diameter van de verdeler, de hoogte ertussen en de knoppen zijn een voorbeeld. Pomp, kranen en kast zijn niet getekend.', 'metaal-messing'),
  heat('cv-ketel', ['Cv-ketel', 'Boiler'], ['Wandketel met rookgasafvoer en vier leidingaansluitingen.', 'Wall-hung boiler with a flue and four pipe connections.'], 'IfcBoiler', 200, '300x400x800',
    [B, size('l', 'd', 'Diepte', 'Depth'), H, size('dr', 'd_r', 'Diameter rookgasafvoer', 'Flue diameter'), size('dl', 'd_l', 'Diameter leidingen', 'Pipe diameter')],
    [box('ketel', ['-b/2', 'b/2'], ['-l', 0], [0, 'h'], PLAIN), node('rga', 'circle', { d: 'dr' }), node('rga-plaats', 'place', { dx: '90 - b/2 + 0', dy: '-90' }, { profile: 'rga' }), standing('rookgasafvoer', 'rga-plaats', 'h', 100, 'metaal-aluminium'),
      node('leiding', 'circle', { d: 'dl' }), node('leiding-plaats', 'place', { dx: 0, dy: '-60' }, { profile: 'leiding' }), node('leidingen', 'posts', { x: '30 - b/2', count: 4, step: '(b - 60) / 3', z0: -60, length: 60 }, { profile: 'leiding-plaats', material: COPPER })],
    [type('Cv-ketel 300 x 400 x 800', 'Boiler 300 x 400 x 800', { b: 300, l: 400, h: 800, dr: 125, dl: 15 }, ['300x400x800', 'combiketel'])], 'De buitenmaat, de rookgasafvoer en de diameter van de leidingen', 'De plaats van de leidingen en de lengte van de afvoer zijn een voorbeeld; de gasleiding heeft vaak een grotere diameter.', PLAIN),
];

const PIPES = [15, 22, 28, 35, 42, 54];
const PLUMBING = [
  water('leiding-koper', ['Koperen leiding', 'Copper pipe'], ['Recht stuk koperen leiding voor water of verwarming.', 'Straight copper pipe for water or heating.'], 'IfcPipeSegment', 300, 'd22', [D, WALL(1), LONG(500)], [TUBE, along('leiding', COPPER)],
    diameters('Koperen leiding', 'Copper pipe', PIPES), 'De nominale diameters 15 tot en met 54', 'De wanddikte is een voorbeeld en hangt af van de diameter en de druk.', COPPER),
  water('bocht-koper', ['Bocht koperen leiding', 'Copper pipe bend'], ['Bocht; de hoek is te kiezen van 15 tot 90 graden.', 'Bend; the angle can be set from 15 to 90 degrees.'], 'IfcPipeFitting', 300, 'd22', [D, RADIUS, ANGLE, WALL(1), END(15)], [bend(COPPER)],
    diameters('Bocht koper', 'Copper bend', PIPES, (d) => ({ R: Math.round(1.2 * d) })), 'De vorm en de diameters', 'De straal van 1,2 keer de diameter, de wanddikte en het rechte eind zijn een aanname; de soldeermoffen zijn niet getekend.', COPPER),
  water('t-stuk-koper', ['T-stuk koperen leiding', 'Copper pipe tee'], ['T-stuk met drie gelijke aansluitingen.', 'Tee with three equal connections.'], 'IfcPipeFitting', 200, 'd22', [D, WALL(1)], [tube('doorgaand', [['-1.5 * d', 0], ['1.5 * d', 0]], COPPER), tube('aftakking', [[0, 0], [0, '1.5 * d']], COPPER)],
    diameters('T-stuk koper', 'Copper tee', PIPES), 'De lengte van drie keer en de aftakking van anderhalf keer de diameter', 'De wanddikte is een voorbeeld. De opening achter de aftakking is niet uit de doorgaande leiding gesneden.', COPPER),
  water('afsluiter', ['Afsluiter met handwiel', 'Valve with handwheel'], ['Afsluiter in een leiding, met een handwiel.', 'Valve in a pipe, with a handwheel.'], 'IfcValve', 200, 'd25', [D, L, size('dm', 'd_m', 'Diameter mof', 'Socket diameter'), size('dw', 'd_w', 'Diameter handwiel', 'Handwheel diameter')],
    [turned('huis', [['-l/2', 'd/2 - 1'], ['l/2', 'd/2 - 1'], ['l/2', 'dm/2'], ['0.35 * l', 'dm/2'], ['0.2 * l', 'd/2 + 1'], [0, '0.8 * d'], ['-0.2 * l', 'd/2 + 1'], ['-0.35 * l', 'dm/2'], ['-l/2', 'dm/2']], 'metaal-messing'), turnUp('spindel', [['0.6 * d', 0], ['0.6 * d', '0.25 * d'], ['1.7 * d', '0.25 * d'], ['1.7 * d', 0]], 'metaal-messing'), turnUp('handwiel', [['1.7 * d', 0], ['1.7 * d', 'dw/2'], ['2 * d', 'dw/2'], ['2 * d', 0]], PLAIN)],
    [[25, 125, 32, 62.5], [90, 450, 106.6, 225]].map(([d, l, dm, dw]) => type(`Afsluiter Ø${d}`, `Valve Ø${d}`, { d, l, dm, dw }, [`Ø${d}`, `kraan ${d}`], `d${d}`)), 'De lengte, de mof en het handwiel', 'De vorm van het huis en de hoogte van de spindel zijn een voorbeeld.', 'metaal-messing'),
  drain('afvoerbuis', ['Afvoerbuis', 'Drain pipe'], ['Recht stuk kunststof buis voor riool en hemelwater.', 'Straight plastic pipe for sewage and rainwater.'], 'IfcPipeSegment', 300, 'd110', [D, WALL(3.2), LONG(500)], [TUBE, along('buis', PLAIN)],
    diameters('Afvoerbuis', 'Drain pipe', [40, 50, 75, 90, 110, 125, 160, 200]), 'De diameters', `${SERIES} De wanddikte is een voorbeeld en hangt af van de diameter en de klasse.`, PLAIN),
  drain('bocht-afvoer', ['Bocht afvoerbuis', 'Drain pipe bend'], ['Bocht; de hoek is te kiezen van 15 tot 90 graden.', 'Bend; the angle can be set from 15 to 90 degrees.'], 'IfcPipeFitting', 300, 'd110', [D, RADIUS, { ...ANGLE, default: { number: 45 } }, WALL(3.2), END(50)], [bend(PLAIN)],
    diameters('Bocht afvoer', 'Drain bend', [40, 50, 75, 90, 110, 125, 160, 200], (d) => ({ R: Math.round(0.7 * d) })), 'De vorm en de diameters', 'De straal van 0,7 keer de diameter, de wanddikte en het rechte eind zijn een aanname; de mof is niet getekend.', PLAIN),
  drain('vloerput', ['Vloerput', 'Floor drain'], ['Vierkante vloerput met een rooster en een aansluiting aan de onderkant.', 'Square floor drain with a grate and a connection at its bottom.'], 'IfcWasteTerminal', 200, '150-50', [size('b', 'b', 'Roostermaat', 'Grate size'), H, size('dp', 'd_p', 'Diameter pot', 'Pot diameter'), D],
    [box('rooster', ['-b/2', 'b/2'], ['-b/2', 'b/2'], [-5, 0], 'staal-rvs'), turnUp('pot', [['-h', 0], ['-h', 'dp/2 - 1'], [-5, 'dp/2 - 1'], [-5, 0]], 'staal-rvs'), turnUp('aansluiting', [['-h - 35', 'd/2 - 2'], ['-h', 'd/2 - 2'], ['-h', 'd/2'], ['-h - 35', 'd/2']], PLAIN)],
    [[150, 70, 150, 50], [200, 100, 150, 75]].map(([b, h, dp, d]) => type(`Vloerput ${b} x ${b}, aansluiting ${d}`, `Floor drain ${b} x ${b}, connection ${d}`, { b, h, dp, d }, [`${b}-${d}`, `putje ${b}x${b}`])), 'De roostermaat, de pot en de aansluiting', 'De pot is als dicht lichaam getekend; het stankslot en de gaten in het rooster staan er niet bij.', 'staal-rvs'),
  ware('douchebak', ['Douchebak', 'Shower tray'], ['Vlakke douchebak met een opstaande rand en een afvoerplug.', 'Flat shower tray with a raised rim and a waste.'], 'IfcSanitaryTerminal', 200, '900x900', [B, size('l', 'd', 'Diepte', 'Depth'), free('h', 'h', 'Hoogte rand', 'Height of the rim', 40, 10), free('r', 'r', 'Breedte rand', 'Rim width', 50, 10)],
    [box('bodem', ['-b/2', 'b/2'], [0, 'l'], [0, 'h/2'], WHITE), box('voor', ['-b/2', 'b/2'], [0, 'r'], ['h/2', 'h'], WHITE), box('achter', ['-b/2', 'b/2'], ['l - r', 'l'], ['h/2', 'h'], WHITE), box('links', ['-b/2', 'r - b/2'], ['r', 'l - r'], ['h/2', 'h'], WHITE), box('rechts', ['b/2 - r', 'b/2'], ['r', 'l - r'], ['h/2', 'h'], WHITE), node('plugvorm', 'circle', { d: 90 }), node('plugplaats', 'place', { dx: 0, dy: 'l/2' }, { profile: 'plugvorm' }), standing('plug', 'plugplaats', 'h/2', 3, 'staal-rvs')],
    [[800, 800], [900, 900], [900, 1200], [1000, 1000]].map(([b, l]) => type(`Douchebak ${b} x ${l}`, `Shower tray ${b} x ${l}`, { b, l }, [`${b}x${l}`])), 'Het onderdeel', 'De maten zijn gangbare maten en geen productreeks. Het afschot is niet getekend.', WHITE),
  fire('plumbing')('brandblusser', ['Brandblusser', 'Fire extinguisher'], ['Draagbaar blustoestel.', 'Portable fire extinguisher.'], 'IfcFireSuppressionTerminal', 200, 'groot', [D, H],
    [turnUp('fles', [[0, 0], [0, 'd/2 - 5'], [5, 'd/2'], ['h - d/2', 'd/2'], ['h - 0.36 * d', '0.48 * d'], ['h - 0.2 * d', '0.38 * d'], ['h - 0.1 * d', '0.2 * d'], ['h', '0.15 * d'], ['h', 0]], 'staal'), box('greep', [-15, '0.5 * d'], [-10, 10], ['h', 'h + 30'], PLAIN)],
    [['klein', 'small', 120, 350], ['groot', 'large', 200, 500]].map(([nl, en, d, h]) => type(`Brandblusser ${nl}`, `Fire extinguisher ${en}`, { d, h }, [nl, `blusser Ø${d}`], nl)), 'De diameter en de hoogte', 'De inhoud en het blusmiddel staan er niet bij. De vorm is vereenvoudigd.', 'staal'),
];

const TRAY = [100, 150, 200, 300, 400, 500, 600];
const frame = [box('afdekraam', [0, 9], ['-(n * 71 + 10) / 2', '(n * 71 + 10) / 2'], [-40.5, 40.5], PLAIN)];
const places = [count('n', 'n', 'Aantal inbouwdozen', 'Number of boxes')];
const ELECTRICAL = [
  supply('kabelgoot', ['Kabelgoot', 'Cable tray'], ['Open goot van verzinkt staal voor kabels.', 'Open tray of galvanised steel for cables.'], 'IfcCableCarrierSegment', 300, '300x60', [B, H, WALL(1, 'Plaatdikte'), LONG(1000)],
    [node('doorsnede', 'outline', { loops: [['-b/2', 0], ['b/2', 0], ['b/2', 'h'], ['b/2 - t', 'h'], ['b/2 - t', 't'], ['t - b/2', 't'], ['t - b/2', 'h'], ['-b/2', 'h']] }), along('goot', ZINC)],
    rectangles('Kabelgoot', 'Cable tray', TRAY.map((b) => [b, 60])), 'De vorm en de hoogte van 60 mm', `${SERIES} De plaatdikte is een voorbeeld; de sleuven in de bodem zijn niet getekend.`, ZINC),
  supply('bocht-kabelgoot', ['Bocht kabelgoot', 'Cable tray bend'], ['Vlakke bocht van 90 graden in een kabelgoot.', 'Flat bend of 90 degrees in a cable tray.'], 'IfcCableCarrierFitting', 300, '300x60', [B, H, free('ri', 'r_i', 'Binnenstraal', 'Inner radius', 100, 20), WALL(1, 'Plaatdikte')],
    [...sector('vlak', 'ri', '(ri + b)'), standing('bodem', 'vlak', 0, 't', ZINC), ...sector('rand-binnen', 'ri', '(ri + t)'), standing('binnenrand', 'rand-binnen', 't', 'h - t', ZINC), ...sector('rand-buiten', '(ri + b - t)', '(ri + b)'), standing('buitenrand', 'rand-buiten', 't', 'h - t', ZINC)],
    rectangles('Bocht kabelgoot', 'Cable tray bend', TRAY.map((b) => [b, 60])), 'De vorm en de hoogte van 60 mm', `${SERIES} De binnenstraal en de plaatdikte zijn een voorbeeld.`, ZINC),
  supply('ladderbaan', ['Kabelladder', 'Cable ladder'], ['Twee zijliggers met sporten ertussen, voor zware kabels.', 'Two side rails with rungs between them, for heavy cables.'], 'IfcCableCarrierSegment', 300, '300x100', [B, H, WALL(2, 'Plaatdikte'), LONG(1500)],
    [box('ligger-links', [0, 'L'], ['-b/2', 't - b/2'], [0, 'h'], ZINC), box('ligger-rechts', [0, 'L'], ['b/2 - t', 'b/2'], [0, 'h'], ZINC), node('verdeling', 'divide', { from: 0, to: 'L', count: 'round(L / 300) + 1', divider: 25 }), { id: 'sport', type: 'boxes@1', inputs: [{ name: 'spans', from: 'verdeling.dividers' }, ...Object.entries({ y0: 't - b/2', y1: 'b/2 - t', z0: 15, z1: 30 }).map(([name, v]) => ({ name, expression: String(v) })), { name: 'material', text: ZINC }] }],
    rectangles('Kabelladder', 'Cable ladder', TRAY.slice(1).map((b) => [b, 100])), 'De hoogte van 100 mm en de sporten van 25 mm breed', `${SERIES} De plaatdikte en de sportafstand van ongeveer 300 mm zijn een voorbeeld.`, ZINC),
  service('electrical', '62-krachtstroom', '62.1')('wandcontactdoos', ['Wandcontactdoos met randaarde', 'Socket outlet with earth'], ['Stopcontact voor inbouw, enkel tot viervoudig in één raam.', 'Flush socket outlet, one to four in one frame.'], 'IfcOutlet', 300, 'n2', [...places],
    [...frame, node('contact', 'outlets', { count: 'n', step: 71, x: 9 }, { material: PLAIN, pin: 'metaal-messing' })],
    [1, 2, 3, 4].map((n) => type(`Wandcontactdoos ${n}-voudig`, `Socket outlet, ${n} gang`, { n }, [`${n}-voudig`, `wcd ${n}v`, `stopcontact ${n}-voudig`], `n${n}`)), 'De uitvoeringen enkel tot viervoudig', 'De maat per doos van 71 mm en het raam van 81 mm zijn gangbare maten. De inbouwdoos en de bedrading zijn niet getekend.', PLAIN),
  service('electrical', '62-krachtstroom', '62.1')('schakelaar', ['Schakelaar', 'Light switch'], ['Schakelaar voor inbouw met een wip, enkel tot drievoudig.', 'Flush switch with a rocker, one to three in one frame.'], 'IfcSwitchingDevice', 300, 'n1', [...places],
    [...frame, node('wip', 'rockers', { count: 'n', step: 71, x: 9 }, { material: PLAIN })],
    [1, 2, 3].map((n) => type(`Schakelaar ${n}-voudig`, `Light switch, ${n} gang`, { n }, [`${n}-voudig`, `schakelaar ${n}v`], `n${n}`)), 'Het onderdeel', 'De maat per doos van 71 mm en het raam van 81 mm zijn gangbare maten. Of het een enkelpolige, wissel- of kruisschakelaar is, zie je niet aan de vorm.', PLAIN),
  light('armatuur-paneel', ['Inbouwarmatuur, paneel', 'Recessed luminaire, panel'], ['Vlak lichtpaneel in een systeemplafond.', 'Flat light panel in a suspended ceiling.'], 'IfcLightFixture', 300, '600x600', [L, B, free('h', 'h', 'Hoogte', 'Height', 50, 8), free('r', 'r', 'Breedte rand', 'Rim width', 12, 3)],
    [box('voor', ['-l/2', 'l/2'], ['-b/2', 'r - b/2'], [0, 'h'], 'metaal-aluminium'), box('achter', ['-l/2', 'l/2'], ['b/2 - r', 'b/2'], [0, 'h'], 'metaal-aluminium'), box('links', ['-l/2', 'r - l/2'], ['r - b/2', 'b/2 - r'], [0, 'h'], 'metaal-aluminium'), box('rechts', ['l/2 - r', 'l/2'], ['r - b/2', 'b/2 - r'], [0, 'h'], 'metaal-aluminium'), box('lichtvlak', ['r - l/2', 'l/2 - r'], ['r - b/2', 'b/2 - r'], [2, 6], 'glas-mat'), box('achterplaat', ['r - l/2', 'l/2 - r'], ['r - b/2', 'b/2 - r'], ['h - 2', 'h'], 'metaal-aluminium')],
    [[600, 600], [1200, 300], [1200, 600]].map(([l, b]) => type(`Paneel ${l} x ${b}`, `Panel ${l} x ${b}`, { l, b }, [`${l}x${b}`, `lichtbak ${l}x${b}`])), 'De maat 600 x 600 en de lichtbron op 50 mm', 'De maten 1200 x 300 en 1200 x 600 volgen het plafondraster. De rand is een voorbeeld; vermogen en lichtstroom staan er niet bij.', 'metaal-aluminium'),
  fire('electrical')('rookmelder', ['Rookmelder', 'Smoke detector'], ['Ronde rookmelder tegen het plafond.', 'Round smoke detector below the ceiling.'], 'IfcSensor', 200, 'd100', [D, H],
    [turnUp('voet', [['-0.4 * h', 0], ['-0.4 * h', 'd/2'], [0, 'd/2'], [0, 0]], PLAIN), turnUp('melder', [['-h', 0], ['-h', '0.32 * d'], ['-0.8 * h', '0.42 * d'], ['-0.4 * h', '0.42 * d'], ['-0.4 * h', 0]], PLAIN)],
    [type('Rookmelder Ø100', 'Smoke detector Ø100', { d: 100, h: 45 }, ['Ø100', 'brandmelder'], 'd100')], 'Het onderdeel', 'De diameter en de hoogte zijn een aanname.', PLAIN),
  data('patchkast', ['Patchkast', 'Data cabinet'], ['Vrijstaande kast voor netwerkapparatuur, met een glazen deur.', 'Free-standing cabinet for network equipment, with a glass door.'], 'IfcElectricDistributionBoard', 200, '800x800x2300', [B, size('l', 'd', 'Diepte', 'Depth'), H, WALL(30, 'Dikte wand')],
    [box('bodem', ['-b/2', 'b/2'], [0, 'l'], [0, 't'], 'staal'), box('dak', ['-b/2', 'b/2'], [0, 'l'], ['h - t', 'h'], 'staal'), box('links', ['-b/2', 't - b/2'], [0, 'l'], ['t', 'h - t'], 'staal'), box('rechts', ['b/2 - t', 'b/2'], [0, 'l'], ['t', 'h - t'], 'staal'), box('achter', ['t - b/2', 'b/2 - t'], ['l - t', 'l'], ['t', 'h - t'], 'staal'), box('deur', ['t - b/2', 'b/2 - t'], [0, 6], ['t', 'h - t'], 'glas'),
      ...[0, 1, 2, 3].map((i) => box(`apparaat-${i + 1}`, [-241, 241], [60, '0.6 * l'], [`(0.2 + ${i} * 0.17) * h`, `(0.2 + ${i} * 0.17) * h + 88`], PLAIN))],
    [[800, 800, 2300], [800, 1000, 2100]].map(([b, l, h]) => type(`Patchkast ${b} x ${l} x ${h}`, `Data cabinet ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'SER', 'serverkast'])), 'De buitenmaten', 'De wanddikte en de apparatuur in de kast zijn een voorbeeld. Houd voor en achter de kast ruimte vrij voor onderhoud.', 'staal'),
];

/** Colours that a material does not tell: red for fire, green for fresh air, blue and yellow for supply and return. */
const [RED, BLUE, GREEN, YELLOW, BROWN, BLACK, DARK, OFF, SOIL] = [[0.76, 0.1, 0.09, 0.6], [0.12, 0.36, 0.68, 0.5], [0.2, 0.55, 0.3, 0.4], [0.93, 0.72, 0.13, 0.4], [0.48, 0.32, 0.2, 0.4], [0.08, 0.08, 0.09, 0.4], [0.24, 0.26, 0.29, 0.4], [0.95, 0.95, 0.94, 0.5], [0.52, 0.34, 0.24, 0.35]];
const COLOURS = {
  'brandklep-rechthoekig': { klepblad: [0.85, 0.8, 0.72, 0.1], bediening: RED }, 'inregelklep-rond': { hendel: BLUE }, 'vav-regelaar-rond': { regelaar: BLUE },
  plafondrooster: Object.fromEntries([1, 2, 3, 4].flatMap((n) => ['voor', 'achter', 'links', 'rechts'].map((k) => [`lamel-${n}-${k}`, OFF]))), afzuigventiel: { bus: OFF, schotel: OFF }, dakkap: { kap: DARK, kraag: DARK, pijp: DARK },
  luchtbehandelingskast: { 'frame-voor': DARK, 'frame-achter': DARK, retour: [0.86, 0.88, 0.9, 0.4], midden: [0.86, 0.88, 0.9, 0.4], toevoer: [0.86, 0.88, 0.9, 0.4], 'toevoer-aansluiting': BLUE, 'retour-aansluiting': YELLOW, aanzuig: GREEN, afblaas: BROWN },
  'verdeler-vloerverwarming': { retouren: BLUE, aanvoeren: RED, regelaars: OFF }, 'cv-ketel': { ketel: OFF, rookgasafvoer: [0.9, 0.9, 0.9, 0.5] }, afsluiter: { handwiel: RED },
  afvoerbuis: { buis: SOIL }, 'bocht-afvoer': { bocht: SOIL }, vloerput: { aansluiting: SOIL }, brandblusser: { fles: RED, greep: BLACK },
  wandcontactdoos: { afdekraam: OFF, contact: OFF }, schakelaar: { afdekraam: OFF, wip: OFF }, rookmelder: { voet: OFF, melder: OFF }, 'armatuur-paneel': { voor: OFF, achter: OFF, links: OFF, rechts: OFF, lichtvlak: [1, 0.96, 0.82, 0.3] },
  patchkast: { bodem: DARK, dak: DARK, links: DARK, rechts: DARK, achter: DARK, apparaat: BLUE },
};
export const SERVICES = [...MECHANICAL, ...PLUMBING, ...ELECTRICAL].map((s) => (COLOURS[s.id] ? { ...s, colours: COLOURS[s.id] } : s));
export const build = () => SERVICES.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-services.mjs')) writeFamilies(SERVICES);
