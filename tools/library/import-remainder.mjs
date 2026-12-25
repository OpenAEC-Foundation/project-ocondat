// Makes the last loose parts that stood in the parts library of the owner: concrete for a loading dock,
// an oval column, foundation formwork of EPS, sills below sandwich panels, a hexagonal cladding panel,
// a curtain, a mitred bend for an oval duct, loudspeakers, a network switch and fire detectors.
// The sizes were read from that library; the shapes are our own and stand for no product.
//   node tools/library/import-remainder.mjs
// x runs along the width, the front looks to -y and z = 0 is the floor or the foot.
import { DARK, LIGHT, SFB, T, WHITE, ZINC, box, cut, free, length, many, node, on, pose, row, size, square, tidy, wide } from './climate.mjs';
import { READ } from './import-cranes.mjs';
import { IFC, type, writeFamilies } from './import-library-parts.mjs';
import { facing, knob, post, sideways, upright } from './shapes.mjs';

const CONCRETE = 'beton-prefab';
const EPS = 'isolatie-eps';
const RED = [0.72, 0.12, 0.09, 0.4];
const FABRIC = [0.62, 0.68, 0.72, 0.9];

const make = (id, [folder, category, sfb, ifc, material, lod], name, text, parameters, nodes, types, note, use, more = {}) => ({
  id, name, text, folder, category, lod, material, preview: types[Math.floor(types.length / 3)].id, classification: [IFC(ifc), SFB(sfb)], parameters, nodes: nodes.flat(9), types, note,
  sources: [use ? { name: '3BM-bibliotheek', consulted: READ, use } : { name: 'OpenAEC', consulted: READ, use: 'Eigen maten als voorbeeld' }], ...more,
});

// --- Loading dock ----------------------------------------------------------------------------
const DOCK = ['28-prefab-beton', 'precast', '21.1', 'IfcWall', CONCRETE, 300];
const DOCK_SIZES = [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('dk', 'd', 'Dikte', 'Thickness'), size('v', 'h_v', 'Dikte van de vloer', 'Thickness of the floor'), size('bs', 'b_s', 'Breedte sparing', 'Width of the notch'), size('hs', 'h_s', 'Hoogte sparing', 'Height of the notch'), free('o', 'o', 'Breedte oplegging', 'Width of the bearing', 180, 80)];
/** The front is the full height; behind it the floor rests on a ledge. */
const dock = (notched) => {
  const foot = [['bs - b / 2', 0], [notched === 2 ? 'b / 2 - bs' : 'b / 2', 0]];
  const face = (top) => [...foot, ...(notched === 2 ? [['b / 2 - bs', 'hs'], ['b / 2', 'hs']] : []), ['b / 2', top], ['-b / 2', top], ['-b / 2', 'hs'], ['bs - b / 2', 'hs']];
  return [facing('voorplaat', [face('h')], 0, 'dk - o', CONCRETE), facing('oplegging', [face('h - v')], 'dk - o', 'o', CONCRETE), cut('element', [[0, 0], ['dk', 0], ['dk', 'h - v'], ['dk - o', 'h - v'], ['dk - o', 'h'], [0, 'h']], CONCRETE)];
};
const DOCK_NOTE = 'De breedte van de oplegging is aangenomen. Zonder wapening, hijsankers en stekken; de constructeur bepaalt die.';
const DOCK_USE = 'De maten en de sparing';

// --- Sill below sandwich panels ----------------------------------------------------------------
const SILL = ['detailonderdelen', 'parts', '41.1', 'IfcCovering', ZINC, 300];
const SILL_SIZES = [size('d', 'd', 'Dikte paneel', 'Panel thickness'), size('s', 's', 'Ruimte voor het paneel', 'Room for the panel'), free('op', 'h_o', 'Hoogte opstand', 'Height of the upstand', 60, 20), free('u', 'u', 'Overstek voor het paneel', 'Projection in front of the panel', 30, 10), free('n', 'n', 'Hoogte neus', 'Height of the front', 20, 8), free('v', 'v', 'Verval', 'Fall', 10, 2), free('t', 't', 'Plaatdikte', 'Sheet thickness', 1, 0.6)];
/** Across the wall from the outside at 0: nose, sloping bottom and the upstand behind the panel. */
const SILL_LINE = [[0, '-v - n'], ['t', '-v - n'], ['t', '-v - t'], ['u + s + t', '-t'], ['u + s + t', 'op'], ['u + s', 'op'], ['u + s', 0], [0, '-v']];
const PANELS = [40, 60, 80, 100, 120, 150, 200];
const sills = (nl, en) => PANELS.map((d) => type(`${nl} ${d} mm`, `${en} ${d} mm`, { d, s: d + 2 }, [`waterslag ${d}`, 'waterslag sandwichbeplating', 'onderdorpel paneel'], `d${d}`));
const SILL_NOTE = 'De bibliotheek geeft 62 mm ruimte voor een paneel van 60 mm; voor de andere diktes is ook 2 mm speling genomen. De opstand, het overstek, de neus en de plaatdikte zijn aangenomen.';
const corner = (line) => { const [shape] = sideways('waterslag', [line], 0, 1, ZINC); return [shape, node('waterslag', 'corner', { length: 'L' }, { profile: 'waterslag-vorm', material: ZINC })]; };
const LEG = wide('L', 'L', 'Beenlengte buitenmaat', 'Leg length, outer size', 1000, 400, 3000);

// --- Oval duct bend ----------------------------------------------------------------------------
// The wall is one folded strip with a seam of half a millimetre at the bottom, so that the bend is hollow.
const arc = (from, to, o, n = 12) => Array.from({ length: n + 1 }, (_, i) => ((from + ((to - from) * i) / n) * Math.PI) / 180).map((a) => [`${Math.cos(a) < 0 ? 'e + h / 2' : 'e + b - h / 2'} + ${Math.cos(a).toFixed(5)} * (h / 2 - ${o})`, `${Math.sin(a).toFixed(5)} * (h / 2 - ${o})`]);
const around = (o) => [...arc(-89.99, 89.99, o), ...arc(90.01, 269.99, o)];
const seam = (x, o) => [`e + b / 2 + ${x}`, `${o} - h / 2`];
const OVAL_WALL = [seam('0.25', '0'), ...around('0'), seam('-0.25', '0'), seam('-0.25', 't'), ...around('t').toReversed(), seam('0.25', 't')];
const OVALS = [[250, 100], [315, 100], [320, 125], [400, 160], [500, 200], [630, 250], [800, 315]];

// --- Foundation formwork -------------------------------------------------------------------------
const BOXES = [300, 350, 400, 450, 500, 550, 600, 650, 700].flatMap((b) => [400, 450, 500, 550, 600, 650, 700].map((h) => [b, h]));

const HEX = [[1, 0], [0.5, 1], [-0.5, 1], [-1, 0], [-0.5, -1], [0.5, -1]];
const hexagon = (o) => HEX.map(([x, z]) => [`${x} * (a - (${o}) / 0.8660254)`, `${z} * 0.8660254 * (a - (${o}) / 0.8660254)`]);

const PARTS = [
  make('dockelement-beton', DOCK, ['Dockelement, beton', 'Dock wall unit, concrete'], ['Prefab wandelement onder de vloerrand van een laaddock, met een sparing aan beide kanten en een oplegging voor de vloer.', 'Precast wall unit below the floor edge of a loading dock, with a notch at both sides and a bearing for the floor.'],
    DOCK_SIZES, dock(2), [type('Dockelement T 2340 x 1200', 'Dock wall unit T 2340 x 1200', { b: 2340, h: 1200, dk: 360, v: 300, bs: 499, hs: 500 }, ['dockwand', 'laadkuil', 'T-element', 'laadperron'], '2340x1200')], DOCK_NOTE, DOCK_USE),
  make('dockelement-beton-half', DOCK, ['Dockelement half, beton', 'Dock wall unit half, concrete'], ['Prefab wandelement voor het eind van een laaddock, met een sparing aan één kant en een oplegging voor de vloer.', 'Precast wall unit for the end of a loading dock, with a notch at one side and a bearing for the floor.'],
    DOCK_SIZES, dock(1), [type('Dockelement half T 2340 x 1200', 'Dock wall unit half T 2340 x 1200', { b: 2340, h: 1200, dk: 360, v: 300, bs: 600, hs: 500 }, ['dockwand', 'eindelement', 'half T-element', 'laadperron'], '2340x1200')], DOCK_NOTE, DOCK_USE),
  make('dockvloerplaat-beton', ['28-prefab-beton', 'precast', '23.2', 'IfcSlab', CONCRETE, 200], ['Dockvloerplaat, beton', 'Dock floor slab, concrete'], ['Prefab vloerplaat voor in een laaddock.', 'Precast floor slab for a loading dock.'],
    [size('b', 'b', 'Breedte', 'Width'), size('l', 'l', 'Lengte', 'Length'), size('h', 'h', 'Dikte', 'Thickness')], [row('plaat', square(['-l / 2', 'l / 2'], [0, 'h']), { count: 1, x0: '-b / 2', length: 'b' }, CONCRETE)],
    [type('Dockvloerplaat 2500 x 2000 x 200', 'Dock floor slab 2500 x 2000 x 200', { b: 2500, l: 2000, h: 200 }, ['2500x2000', 'vloerplaat dock', 'laadkuil'])], 'Zonder wapening en hijsankers; de constructeur bepaalt die.', 'De maten'),
  make('kolom-beton-ovaal', ['28-draagconstructie', 'columns', '28.11', 'IfcColumn', 'beton', 200], ['Betonkolom, ovaal', 'Concrete column, oval'], ['Kolom van gestort beton met twee halfronde kanten.', 'Column of cast concrete with two half-round sides.'],
    [{ ...size('b', 'b', 'Breedte', 'Width'), ifc: 'XDim' }, { ...size('h', 'h', 'Diepte', 'Depth'), ifc: 'YDim' }, wide('L', 'L', 'Lengte', 'Length', 1000, 100, 20000)],
    [node('doorsnede', 'outline', { loops: [1, -1].flatMap((s) => Array.from({ length: 17 }, (_, i) => (((s > 0 ? -90 : 90) + (180 * i) / 16) * Math.PI) / 180).map((a) => [`${s} * (b - h) / 2 + ${Math.cos(a).toFixed(5)} * h / 2`, `${Math.sin(a).toFixed(5)} * h / 2`])) }), node('kolom', 'extrudeUp', { length: 'L' }, { profile: 'doorsnede', material: 'beton' })],
    [[500, 250], [600, 300], [800, 300], [800, 400], [1000, 400]].map(([b, h]) => type(`Betonkolom ovaal ${b}x${h}`, `Concrete column oval ${b}x${h}`, { b, h }, [`${b}x${h}`, 'ovale kolom'], `${b}x${h}`)), 'De maten zijn voorbeelden. Zonder wapening en betondekking; de constructeur bepaalt beide.'),
  make('funderingskist-eps', ['16-fundering', 'foundations', '16.2', 'IfcCovering', EPS, 300], ['Funderingskist, EPS', 'Foundation formwork, EPS'], ['Verloren bekisting van EPS voor een funderingsbalk; de kist isoleert de balk meteen.', 'Lost formwork of EPS for a foundation beam; the box insulates the beam as well.'],
    [size('b', 'b', 'Breedte binnen', 'Inner width'), size('h', 'h', 'Hoogte binnen', 'Inner height'), free('w', 'w', 'Dikte zijwand', 'Side wall thickness', 50, 30), free('vb', 'v', 'Dikte bodem', 'Bottom thickness', 60, 30), free('r', 'r', 'Breedte versterkingsrib', 'Width of the rib', 50, 30), wide('L', 'L', 'Lengte', 'Length', 1200, 600, 6000), many('n', 'n', 'Ribben per zijde', 'Ribs at a side')],
    [row('kist', [['-b / 2 - w', 0], ['b / 2 + w', 0], ['b / 2 + w', 'vb + h'], ['b / 2', 'vb + h'], ['b / 2', 'vb'], ['-b / 2', 'vb'], ['-b / 2', 'vb + h'], ['-b / 2 - w', 'vb + h']], { count: 1, x0: 0, length: 'L' }, EPS),
      pose('ribplaats', { countX: 'n', stepX: 'L / n', dx: 'L / n / 2' }), on('ribplaats', box('rib-1', ['-r / 2', 'r / 2'], ['-b / 2 - w - 30', '-b / 2 - w'], [0, 'vb + h'], EPS), box('rib-2', ['-r / 2', 'r / 2'], ['b / 2 + w', 'b / 2 + w + 30'], [0, 'vb + h'], EPS))],
    BOXES.map(([b, h]) => type(`Funderingskist ${b} x ${h}`, `Foundation formwork ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'EPS-kist', 'verloren bekisting', 'isolatiekist'], `${b}x${h}`)), 'De dikte van de wanden en de bodem en de diepte en afstand van de ribben zijn aangenomen. De wapening en het beton horen er niet bij.', 'De breedten, de hoogten, de lengte en de breedte van een rib', { formulas: [{ parameter: 'n', expression: 'max(1, round(L / 400))' }], preview: '400x500' }),
  make('waterslag-sandwichpaneel', SILL, ['Waterslag onder sandwichpaneel', 'Sill below a sandwich panel'], ['Gezet profiel onder een sandwichpaneel, met een opstand achter het paneel en een neus ervoor.', 'Folded profile below a sandwich panel, with an upstand behind the panel and a nose in front.'],
    [...SILL_SIZES, wide('L', 'L', 'Lengte', 'Length', 500, 100, 6000)], [row('waterslag', SILL_LINE, { count: 1, x0: 0, length: 'L' }, ZINC)], sills('Waterslag sandwichpaneel', 'Sill sandwich panel'), SILL_NOTE, 'De vorm en de ruimte voor het paneel'),
  make('waterslag-sandwichpaneel-buitenhoek', SILL, ['Waterslag onder sandwichpaneel, buitenhoek', 'Sill below a sandwich panel, outer corner'], ['Hoekstuk in verstek voor een uitwendige hoek van een gevel.', 'Mitred corner piece for an outer corner of a facade.'],
    [...SILL_SIZES, LEG], corner(SILL_LINE), sills('Waterslag buitenhoek', 'Sill outer corner'), SILL_NOTE, 'De vorm, de ruimte voor het paneel en de lengte van een been'),
  make('waterslag-sandwichpaneel-binnenhoek', SILL, ['Waterslag onder sandwichpaneel, binnenhoek', 'Sill below a sandwich panel, inner corner'], ['Hoekstuk in verstek voor een inwendige hoek van een gevel.', 'Mitred corner piece for an inner corner of a facade.'],
    [...SILL_SIZES, LEG], corner(SILL_LINE.map(([y, z]) => [`u + s + t - (${y})`, z]).toReversed()), sills('Waterslag binnenhoek', 'Sill inner corner'), SILL_NOTE, 'De vorm, de ruimte voor het paneel en de lengte van een been'),
  make('gevelcassette-zeshoek', ['systemen', 'systems', '41.1', 'IfcCovering', ZINC, 300], ['Gevelcassette, zeshoekig', 'Facade cassette, hexagonal'], ['Zeshoekige plaat met een omgezette rand, om een gevel mee te bekleden.', 'Hexagonal sheet with a folded edge, to clad a facade with.'],
    [size('a', 'a', 'Lengte van een zijde', 'Length of a side'), size('r', 'r', 'Diepte van de rand', 'Depth of the edge'), size('t', 't', 'Plaatdikte', 'Sheet thickness')],
    [facing('plaat', [hexagon('0')], 0, 't', ZINC), facing('rand', [hexagon('0'), hexagon('t')], 't', 'r - t', ZINC), cut('voor', square([0, 't'], ['-0.8660254 * a', '0.8660254 * a']), ZINC), cut('onder', square(['t', 'r'], ['-0.8660254 * a', 't - 0.8660254 * a']), ZINC), cut('boven', square(['t', 'r'], ['0.8660254 * a - t', '0.8660254 * a']), ZINC)],
    [type('Zeshoekige cassette 200', 'Hexagonal cassette 200', { a: 200, r: 50, t: 5 }, ['hexagon', 'zeshoek', 'honingraat'], 'a200')], 'De plaat is geteld in staal; hij komt ook in aluminium voor. De bevestiging hoort er niet bij.', 'De zijde, de rand en de dikte'),
  make('gordijn-roede', ['82-losse-inrichting', 'furniture', '82', 'IfcFurnishingElement', 'textiel', 300], ['Gordijn met roede', 'Curtain with a rod'], ['Geplooid gordijn aan een ronde roede met ringen.', 'Pleated curtain on a round rod with rings.'],
    [wide('b', 'b', 'Breedte', 'Width', 1500, 400, 6000), size('zr', 'z_r', 'Hoogte roede boven de vloer', 'Height of the rod above the floor'), size('zo', 'z_o', 'Onderkant boven de vloer', 'Bottom above the floor'), free('d', 'd', 'Diameter roede', 'Rod diameter', 28, 12), many('n', 'n', 'Aantal plooien', 'Number of pleats'), length('p', 'p', 'Breedte plooi', 'Width of a pleat')],
    [pose('plooiplaats', { countX: 'n', stepX: 'p', dx: '-b / 2' }), on('plooiplaats', upright('gordijn', [[...Array.from({ length: 13 }, (_, i) => [`${(i / 12).toFixed(5)} * p`, (30 * Math.cos((i * Math.PI) / 6) - 1).toFixed(3)]), ...Array.from({ length: 13 }, (_, i) => [`${(1 - i / 12).toFixed(5)} * p`, (30 * Math.cos((i * Math.PI) / 6) + 1).toFixed(3)])]], 'zo', 'zr - zo - 22', 'textiel')),
      node('roede', 'turn', { section: [['-b / 2 - 80', 0], ['-b / 2 - 80', 'd / 2'], ['b / 2 + 80', 'd / 2'], ['b / 2 + 80', 0]], dx: 0, dy: 0, dz: 'zr' }, { material: 'staal' }), ...[-1, 1].map((s, i) => node(`eindknop-${i + 1}`, 'turn', { section: [[0, 0], [0, 'd / 2'], [8, '0.9 * d'], [28, '0.9 * d'], [36, 'd / 2'], [36, 0]], dx: s < 0 ? '-b / 2 - 116' : 'b / 2 + 80', dy: 0, dz: 'zr' }, { material: 'staal' })),
      pose('ringplaats', { countX: 'n', stepX: 'p', dx: 'p / 2 - b / 2' }), on('ringplaats', node('ring', 'turn', { section: [[-2, 'd / 2 + 2'], [2, 'd / 2 + 2'], [2, 'd / 2 + 6'], [-2, 'd / 2 + 6']], dx: 0, dy: 0, dz: 'zr' }, { material: 'staal' })), ...[-1, 1].map((s, i) => knob(`steun-${i + 1}`, [[0, 0], [0, 7], [90, 7], [90, 25], [96, 25], [96, 0]], 'staal', { dx: `${s} * (b / 2 + 40)`, dz: 'zr' }))],
    [type('Gordijn tot 500 mm boven de vloer', 'Curtain to 500 mm above the floor', { zr: 2000, zo: 500 }, ['raamgordijn', 'vitrage', 'overgordijn'], 'kort'), type('Gordijn tot de vloer', 'Curtain to the floor', { zr: 2400, zo: 15 }, ['gordijn lang', 'overgordijn'], 'lang')], 'Het lange gordijn, de roede, de ringen en de plooien zijn voorbeelden.', 'De hoogte van de roede en van de onderkant', { formulas: [{ parameter: 'n', expression: 'max(2, round(b / 125))' }, { parameter: 'p', expression: 'b / n' }], colours: { gordijn: FABRIC, roede: DARK, eindknop: DARK, ring: LIGHT, steun: DARK } }),
  make('bocht-ovaal', ['57-luchtbehandeling', 'ventilation', '57.1', 'IfcDuctFitting', ZINC, 300], ['Bocht luchtkanaal, ovaal', 'Duct bend, oval'], ['Bocht van 90 graden in verstek voor een platovaal luchtkanaal.', 'Mitred bend of 90 degrees for a flat oval air duct.'],
    [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), wide('t', 't', 'Wanddikte', 'Wall thickness', 0.8, 0.5, 2), free('e', 'e', 'Recht eind', 'Straight end', 100, 30), length('L', 'L', 'Beenlengte buitenmaat', 'Leg length, outer size')],
    [node('kanaal-vorm', 'outline', { loops: OVAL_WALL.map(([x, z]) => [x.replaceAll('e + ', ''), z]) }), node('bocht', 'corner', { length: 'L' }, { profile: 'kanaal-vorm', material: ZINC })],
    OVALS.map(([b, h]) => type(`Bocht ovaal ${b} x ${h}`, `Oval bend ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'ovale bocht', 'platovaal', 'verstekbocht'], `${b}x${h}`)), 'De maten zijn voorbeelden. De naad onderin is een halve millimeter open getekend; flenzen en ringen horen er niet bij.', undefined, { formulas: [{ parameter: 'L', expression: 'b + e' }] }),
  // --- Sound, network and fire detection -----------------------------------------------------------
  make('luidspreker-plafond', ['64-communicatie', 'electrical', '64.2', 'IfcAudioVisualAppliance', 'staal', 300], ['Luidspreker, plafond', 'Loudspeaker, ceiling'], ['Ronde inbouwluidspreker voor in een plafond, met een geperforeerd rooster.', 'Round built-in loudspeaker for a ceiling, with a perforated grille.'],
    [size('d', 'd', 'Diameter rand', 'Rim diameter'), size('dp', 'd_p', 'Inbouwdiepte', 'Built-in depth')],
    [post('rand', [[-6, '0.44 * d'], [-6, '0.49 * d'], [0, 'd / 2'], [0, '0.44 * d']], 'staal'), post('rooster', [[-9, 0], [-9, '0.3 * d'], [-6, '0.44 * d'], [-4, '0.44 * d'], [-7, '0.3 * d'], [-7, 0]], 'staal'), post('korf', [[0, 0], [0, '0.44 * d'], ['0.3 * dp', '0.4 * d'], ['0.65 * dp', '0.2 * d'], ['0.65 * dp', 0]], 'staal'), post('magneet', [['0.65 * dp', 0], ['0.65 * dp', '0.18 * d'], ['dp', '0.18 * d'], ['dp', 0]], 'staal')],
    [type('Plafondluidspreker 273', 'Ceiling loudspeaker 273', { d: 273, dp: 114 }, ['speaker', 'omroep', 'Ø273'], 'd273')], 'De vorm van de korf en de magneet is aangenomen.', 'De diameter en de inbouwdiepte', { colours: { rand: WHITE, rooster: WHITE, korf: DARK, magneet: DARK } }),
  make('luidspreker-wand', ['64-communicatie', 'electrical', '64.2', 'IfcAudioVisualAppliance', 'generiek', 300], ['Luidspreker, wand', 'Loudspeaker, wall'], ['Luidsprekerkast voor aan een wand, voor omroep of ontruiming.', 'Loudspeaker box for a wall, for public address or evacuation.'],
    [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('dp', 'd_p', 'Diepte', 'Depth')],
    [box('kast', ['-b / 2', 'b / 2'], ['12 - dp', 0], [0, 'h'], 'generiek'), box('front', ['8 - b / 2', 'b / 2 - 8'], ['-dp', '12 - dp'], [8, 'h - 8'], 'staal')],
    [[191, 279, 68], [254, 356, 91]].map(([b, h, dp]) => type(`Wandluidspreker ${b} x ${h}`, `Wall loudspeaker ${b} x ${h}`, { b, h, dp }, [`${b}x${h}`, 'speaker', 'omroep'], `${b}x${h}`)), 'De voorkant is een vlak rooster.', 'De maten', { colours: { kast: WHITE, front: LIGHT } }),
  make('netwerkswitch', ['64-communicatie', 'electrical', '64.4', 'IfcCommunicationsAppliance', 'staal', 300], ['Netwerkswitch', 'Network switch'], ['Schakelkast van één hoogte-eenheid voor in een patchkast, met twee rijen poorten.', 'Switch of one rack unit for a patch cabinet, with two rows of ports.'],
    [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('dp', 'd_p', 'Diepte', 'Depth')],
    [box('kast', ['-b / 2', 'b / 2'], [0, 'dp'], [0, 'h'], 'staal'), box('beugel-1', ['-b / 2 - 25', '-b / 2'], [0, 2], [0, 'h'], 'staal'), box('beugel-2', ['b / 2', 'b / 2 + 25'], [0, 2], [0, 'h'], 'staal'), pose('poortplaats', { countX: 12, stepX: 24, countZ: 2, stepZ: 17, dx: '40 - b / 2', dz: 7 }), on('poortplaats', box('poort', [-7, 7], [-1, 0], [0, 13], 'generiek'))],
    [type('Netwerkswitch 1 HE', 'Network switch 1 U', { b: 432, h: 45, dp: 349 }, ['switch', 'patchkast', '19 inch'], 'he1')], 'De 24 poorten en de beugels zijn aangenomen.', 'De maten', { colours: { kast: DARK, beugel: DARK, poort: LIGHT } }),
  make('vlammelder', ['65-beveiliging', 'electrical', '65.1', 'IfcSensor', 'generiek', 300], ['Vlammelder', 'Flame detector'], ['Melder die het licht van een vlam ziet, op een beugel aan de wand.', 'Detector that sees the light of a flame, on a bracket at the wall.'],
    [size('d', 'd', 'Diameter kop', 'Head diameter'), size('dp', 'd_p', 'Diepte', 'Depth')],
    [knob('voet', [['-25', 0], ['-25', '0.43 * d'], [0, '0.43 * d'], [0, 0]], 'generiek'), knob('arm', [['64 - dp', 0], ['64 - dp', 14], [-25, 14], [-25, 0]], 'staal'), knob('kop', [['4 - dp', 0], ['4 - dp', '0.36 * d'], ['12 - dp', 'd / 2'], ['64 - dp', 'd / 2'], ['64 - dp', 0]], 'generiek'), knob('venster', [['-dp', 0], ['-dp', '0.3 * d'], ['4 - dp', '0.3 * d'], ['4 - dp', 0]], 'glas-helder')],
    [type('Vlammelder 102', 'Flame detector 102', { d: 102, dp: 155 }, ['brandmelder', 'UV-melder', 'IR-melder'], 'd102')], 'De arm en het venster zijn aangenomen.', 'De diameter en de diepte', { colours: { voet: WHITE, kop: RED, arm: DARK } }),
  make('lijnrookmelder', ['65-beveiliging', 'electrical', '65.1', 'IfcSensor', 'generiek', 300], ['Lijnrookmelder', 'Beam smoke detector'], ['Zender of ontvanger van een lichtstraal die rook in een hoge ruimte meldt; er horen er twee tegenover elkaar.', 'Transmitter or receiver of a light beam that detects smoke in a high space; two face each other.'],
    [size('d', 'd', 'Diameter voet', 'Base diameter'), size('dk', 'd_k', 'Diameter kop', 'Head diameter'), size('a', 'a', 'Diepte voet', 'Base depth'), size('c', 'c', 'Diepte kop', 'Head depth')],
    [knob('voet', [['-a', 0], ['-a', '0.4 * d'], ['0 - 0.6 * a', 'd / 2'], [0, 'd / 2'], [0, 0]], 'generiek'), knob('kop', [['-a - c', 0], ['-a - c', '0.75 * dk / 2'], ['-a - 0.7 * c', 'dk / 2'], ['-a', 'dk / 2'], ['-a', 0]], 'generiek'), knob('lens', [['-a - c - 3', 0], ['-a - c - 3', '0.3 * dk'], ['-a - c', '0.32 * dk'], ['-a - c', 0]], 'glas-helder')],
    [type('Lijnrookmelder 140', 'Beam smoke detector 140', { d: 140, dk: 102, a: 51, c: 38 }, ['beam detector', 'lineaire rookmelder', 'straalmelder'], 'd140')], 'De lens is aangenomen.', 'De maten', { colours: { voet: WHITE, kop: LIGHT } }),
];
export const FAMILIES = tidy(PARTS);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-remainder.mjs')) writeFamilies(FAMILIES);
