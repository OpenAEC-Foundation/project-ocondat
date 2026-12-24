// Makes balconies, sun louvres, hatches, a raised floor and objects for the garden and the roof,
// after the parts library of the owner. Files of which only the picture could be read give the
// part itself; the sizes are then common ones, and the note says so.
//   node tools/library/import-exterior.mjs
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { ALU, DARK, GREY, PLAIN, SFB, SHEET, WHITE, WOOL, ZINC, box, field, flag, length, many, node, on, pose, ringOf, row, size, slope, square, tidy, upright, whole, wide, yes, no } from './climate.mjs';
import { READ } from './import-cranes.mjs';
import { bar } from './shapes.mjs';

const GLASS = 'glas-helder';
const WOOD = 'hout-douglas';
const OUTSIDE = 'De NL-SfB geldt voor gebouwen; dit object staat op het terrein.';
const ON_ROOF = 'Hangt af van de plaats en de toepassing in het gebouw.';
const part = (id, name, text, [folder, category], ifc, code, options) => ({
  id, name, text, folder, category, lod: 300, classification: [IFC(ifc), /^\d/.test(code) ? SFB(code) : NLSFB(code)], ...options, nodes: options.nodes.flat(9), preview: options.preview ?? options.types[0].id,
  sources: [{ name: '3BM-bibliotheek', consulted: READ, use: options.read ? 'Het onderdeel en de maten' : 'Het onderdeel' }],
});
const COMMON = 'Alleen de vorm komt uit de bibliotheek; de maten zijn gangbare maten en dus aangenomen.';
const LENGTH = (v, a, b) => wide('L', 'L', 'Breedte', 'Width', v, a, b);
/** A point in the section, u along a plate from its top edge down and v out of its face. */
const leaf = (y, z, a) => ([u, v]) => [`${y} - (${u}) * sin(${a}) - (${v}) * cos(${a})`, `${z} - (${u}) * cos(${a}) + (${v}) * sin(${a})`];

// --- Balcony --------------------------------------------------------------------------------
// The wall is y = 0 with the open side at -y; z = 0 is the underside.
const G = 'ga + gb';
const balcony = part('balkonplaat-prefab', ['Balkonplaat, prefab', 'Balcony slab, precast'], ['Prefab betonplaat voor een balkon, loggia of galerij, op afschot naar een goot bij de gevel.', 'Precast concrete slab for a balcony, loggia or access gallery, sloping to a gutter near the wall.'], ['28-prefab-beton', 'precast'], 'IfcSlab', '23', {
  read: true, material: 'beton-prefab',
  parameters: [LENGTH(4000, 500, 9000), wide('D', 'D', 'Diepte', 'Depth', 1950, 900, 3500), wide('t', 't', 'Dikte bij de goot', 'Thickness at the gutter', 365, 180, 450), wide('fall', 'i', 'Afschot per meter', 'Fall for each metre', 15, 0, 30), size('ga', 'g_a', 'Goot uit de gevel', 'Gutter from the wall'), size('gb', 'g_b', 'Breedte goot', 'Gutter width'), size('gd', 'g_d', 'Diepte goot', 'Gutter depth'), size('ob', 'o_b', 'Breedte opstand', 'Upstand width'), size('oh', 'o_h', 'Hoogte opstand', 'Upstand height'), size('ib', 'i_b', 'Breedte inkassing gevel', 'Width of the rebate at the wall'), size('id', 'i_d', 'Diepte inkassing gevel', 'Depth of the rebate at the wall'), yes('rooster', 'rooster', 'Rooster op de goot', 'Grating on the gutter'), no('zij', 'zij', 'Opstand aan de zijkanten', 'Upstand at the sides'), length('hv', 'h_v', 'Hoogte aan de voorzijde', 'Height at the front')],
  formulas: [{ parameter: 'hv', expression: 't + fall * (D - ob - ga - gb) / 1000 + oh' }],
  nodes: [
    row('plaat', [['-D', 0], ['40 - D', 0], ['45 - D', 15], ['55 - D', 15], ['60 - D', 0], [0, 0], [0, 't - id'], ['-ib', 't - id'], ['-ib', 't'], ['-ga', 't'], ['-ga', 't - gd'], [`-(${G})`, 't - gd'], [`-(${G})`, 't'], ['ob - D', 'hv - oh'], ['ob - D - 5', 'hv'], ['5 - D', 'hv'], ['-D', 'hv - 5']], { count: 1 }, 'beton-prefab'),
    row('rooster', square([`-(${G}) + 2`, '-ga - 2'], ['t - 5', 't - 1']), { count: 'if(rooster, 1, 0)', x0: 10, length: 'L - 20' }, ZINC), row('roosterspijl', square([`-(${G}) + 2`, '-ga - 2'], ['t - 1', 't']), { count: 1, x0: 20, length: 8, countX: 'if(rooster, max(1, round((L - 40) / 60)), 0)', stepX: 60 }, ZINC),
    pose('zijden', { countX: 'if(zij, 2, 0)', stepX: 'L - ob' }), ...on('zijden', box('opstand-zij', [0, 'ob'], ['ob - D - 5', '-ib'], ['t - gd', 'hv'], 'beton-prefab')),
  ],
  types: [['Loggiaplaat 1950 diep', 'Loggia slab 1950 deep', 1950, 365, 160, 105, 10, 65, 114, true], ['Galerijplaat 1949 diep', 'Gallery slab 1949 deep', 1949, 360, 170, 120, 20, 75, 70, false], ['Galerijplaat 1959 diep', 'Gallery slab 1959 deep', 1959, 360, 170, 120, 20, 55, 60, false], ['Loggiaplaat 2094 diep', 'Loggia slab 2094 deep', 2094, 360, 170, 120, 20, 43, 70, false], ['Loggiaplaat 2794 diep', 'Loggia slab 2794 deep', 2794, 360, 170, 120, 20, 43, 70, false]].map(([nl, en, D, t, ga, ob, oh, ib, id, zij]) => type(nl, en, { D, t, ga, gb: 150, gd: 25, ob, oh, ib, id, zij }, [`${D}x${t}`, 'balkon', 'loggia', 'galerijplaat'], `diep-${D}`)),
  colours: { rooster: GREY, roosterspijl: GREY },
  note: 'De maten komen van uitgevoerde platen van 7500 mm breed. De dikte is hier bij de goot aangehouden; de plaat wordt naar voren hoger door het afschot. De druipgroef, het rooster en de afrondingen zijn aangenomen. Wapening, koudebrugonderbreking, afvoer en hekwerk zijn niet getekend, net als de drempels en ribbels bij een deur.',
});

// --- Raised floor ---------------------------------------------------------------------------
const raised = part('verhoogde-vloer', ['Verhoogde vloer', 'Raised floor'], ['Losse vloertegels op verstelbare poten, met ruimte eronder voor kabels en lucht.', 'Loose floor tiles on adjustable pedestals, with room below for cables and air.'], ['23-vloeren', 'floors'], 'IfcCovering', '43', {
  material: 'hout-plaatmateriaal',
  parameters: [wide('h', 'h', 'Hoogte bovenkant', 'Height of the top', 300, 80, 1500), size('t', 't', 'Dikte tegel', 'Tile thickness'), size('m', 'm', 'Maat tegel', 'Tile size'), whole('nx', 'n_x', 'Aantal tegels in de lengte', 'Number of tiles along', 3, 1, 12), whole('ny', 'n_y', 'Aantal tegels in de breedte', 'Number of tiles across', 3, 1, 12), flag('ligger', 'Met liggers', 'With stringers')],
  nodes: [
    row('tegel', square([0.5, 'm - 0.5'], ['h - t', 'h - 2']), { count: 'ny', step: 'm', x0: 0.5, length: 'm - 1', countX: 'nx', stepX: 'm' }, 'hout-plaatmateriaal'), row('toplaag', square([0.5, 'm - 0.5'], ['h - 2', 'h']), { count: 'ny', step: 'm', x0: 0.5, length: 'm - 1', countX: 'nx', stepX: 'm' }, PLAIN),
    ...[['voetplaat', 50, 0, 2], ['buis', 11, 2, 'h - t - 30'], ['stelmoer', 17, 'h - t - 42', 'h - t - 30'], ['draadeind', 8, 'h - t - 30', 'h - t - 4'], ['kop', 40, 'h - t - 4', 'h - t']].map(([id, r, a, b]) => row(id, square([-r, r], [a, b]), { count: 'ny + 1', step: 'm', x0: -r, length: 2 * r, countX: 'nx + 1', stepX: 'm' }, ZINC)),
    row('ligger-langs', square([-15, 15], ['h - t - 28', 'h - t - 5']), { count: 'if(ligger, ny + 1, 0)', step: 'm', x0: 12, length: 'm - 24', countX: 'nx', stepX: 'm' }, ZINC),
  ],
  types: [[600, 38, false], [600, 38, true], [600, 30, false]].map(([m, t, ligger]) => type(`Tegel ${m} x ${m} x ${t}${ligger ? ', met liggers' : ''}`, `Tile ${m} x ${m} x ${t}${ligger ? ', with stringers' : ''}`, { m, t, ligger }, [`${m}x${m}x${t}`, 'computervloer', 'installatievloer', 'systeemvloer'], `${m}x${t}${ligger ? '-liggers' : ''}`)),
  colours: { toplaag: [0.6, 0.63, 0.66, 0.4] },
  note: `${COMMON} Een rooster in de vloer komt in de plaats van een tegel.`,
});

// --- Garage door ----------------------------------------------------------------------------
const K = leaf('(H - 60) * 0.62 * sin(a) + 45', 'H - 45 - (H - 60) * 0.02 * sin(a)', 'a');
const panel = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(K);
const garage = part('kanteldeur', ['Garagedeur, kanteldeur', 'Garage door, up-and-over'], ['Deur in één blad dat naar buiten zwaait en onder het plafond schuift.', 'One-piece door that swings out and slides below the ceiling.'], ['31-kozijnen', 'windows'], 'IfcDoor', '31.30', {
  material: SHEET,
  parameters: [size('b', 'b', 'Breedte', 'Width'), size('H', 'h', 'Hoogte', 'Height'), slope('a', 'α', 'Stand, 0 is dicht', 'Position, 0 is closed', 0, 0, 88), many('n', 'n', 'Aantal ribben', 'Number of ribs')],
  formulas: [{ parameter: 'n', expression: 'round((b - 140) / 100)' }],
  nodes: [
    box('stijl-links', [0, 60], [0, 80], [0, 'H'], ZINC), box('stijl-rechts', ['b - 60', 'b'], [0, 80], [0, 'H'], ZINC), row('bovendorpel', square([0, 80], ['H', 'H + 60']), { count: 1, x0: 0, length: 'b' }, ZINC),
    row('rail', square([80, '0.75 * H + 80'], ['H - 60', 'H - 30']), { count: 1, x0: 20, length: 30, countX: 2, stepX: 'b - 70' }, ZINC), row('railophanging', square(['0.75 * H + 40', '0.75 * H + 70'], ['H - 30', 'H + 120']), { count: 1, x0: 20, length: 30, countX: 2, stepX: 'b - 70' }, ZINC),
    row('blad', panel(0, 'H - 60', 0, 2), { count: 1, x0: 65, length: 'b - 130' }, SHEET), row('rib', panel(30, 'H - 90', 2, 10), { count: 1, x0: 70, length: 60, countX: 'n', stepX: '(b - 200) / (n - 1)' }, SHEET),
    row('regel-boven', panel(0, 40, -30, 0), { count: 1, x0: 65, length: 'b - 130' }, ZINC), row('regel-midden', panel('(H - 60) / 2 - 20', '(H - 60) / 2 + 20', -30, 0), { count: 1, x0: 65, length: 'b - 130' }, ZINC), row('regel-onder', panel('H - 100', 'H - 60', -30, 0), { count: 1, x0: 65, length: 'b - 130' }, ZINC), row('greep', panel('0.55 * H', '0.55 * H + 120', 10, 35), { count: 1, x0: 'b / 2 - 15', length: 30 }, PLAIN),
  ],
  types: [[2250, 2000], [2375, 2125], [2500, 2125], [3000, 2250]].map(([b, H]) => type(`Kanteldeur ${b} x ${H}`, `Up-and-over door ${b} x ${H}`, { b, H }, [`${b}x${H}`, 'garagedeur', 'kantelgaragedeur'], `${b}x${H}`)),
  preview: '2375x2125', colours: { blad: WHITE, rib: WHITE, greep: DARK },
  note: `${COMMON} Buiten is de kant zonder rail. Houd voor de deur ruimte vrij: het blad zwaait bij het openen naar buiten. Armen, veren en motor zijn niet getekend.`,
});

// --- Sun louvres ----------------------------------------------------------------------------
const oval = (y, z, c, t, a) => Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).map((v) => [Math.cos(v) / 2, Math.sin(v) / 2]).map(([p, q]) => [`${y} + ${p.toFixed(4)} * ${c} * cos(${a}) - ${q.toFixed(4)} * ${t} * sin(${a})`, `${z} + ${p.toFixed(4)} * ${c} * sin(${a}) + ${q.toFixed(4)} * ${t} * cos(${a})`]);
const FINS = [size('c', 'c', 'Breedte lamel', 'Blade width'), size('t', 't', 'Dikte lamel', 'Blade thickness'), wide('s', 's', 'Hart op hart lamellen', 'Pitch of the blades', 100, 60, 400), many('n', 'n', 'Aantal lamellen', 'Number of blades')];
const fins = (list, more) => list.map(([c, t, s, x]) => type(`Lamel ${c} x ${t}, h.o.h. ${s}`, `Blade ${c} x ${t}, pitch ${s}`, { c, t, s, ...x }, [`${c}x${t}`, ...more], `${c}x${t}`));
const canopy = part('zonwering-luifel', ['Zonwering, lamellenluifel', 'Sunshade, louvred canopy'], ['Vaste luifel boven een raam met schuine aluminium lamellen tussen dragers.', 'Fixed canopy above a window with slanting aluminium blades between brackets.'], ['31-kozijnen', 'windows'], 'IfcShadingDevice', '41', {
  material: ALU,
  parameters: [LENGTH(3000, 600, 12000), wide('D', 'D', 'Uitkraging', 'Projection', 800, 300, 2000), ...FINS, slope('a', 'α', 'Helling van de lamellen', 'Slope of the blades', 35, 0, 60), wide('w', 'w', 'Afstand tussen dragers', 'Distance between brackets', 1500, 600, 2500), many('nd', 'n_d', 'Aantal dragers', 'Number of brackets')],
  formulas: [{ parameter: 'n', expression: 'max(1, round((D - 120 - c / 2) / s - 0.5) + 1)' }, { parameter: 'nd', expression: 'max(2, round(L / w + 0.49) + 1)' }],
  nodes: [
    row('voorregel', square(['-D', '30 - D'], [-45, 45]), { count: 1, x0: 0, length: 'L' }, ALU),
    row('drager', [['-D + 30', -20], [-8, -60], [-8, 60], ['-D + 30', 20]], { count: 1, x0: 0, length: 8, countX: 'nd', stepX: '(L - 8) / (nd - 1)' }, ALU), row('muurplaat', square([-8, 0], [-100, 100]), { count: 1, x0: -36, length: 80, countX: 'nd', stepX: '(L - 8) / (nd - 1)' }, ALU),
    row('lamel', oval('-(60 + c / 2)', 0, 'c', 't', 'a'), { count: 'n', step: '-s', x0: 0, length: 'L' }, ALU),
  ],
  types: fins([[100, 20, 100], [150, 25, 140], [200, 30, 190]], ['lamellenluifel', 'zonwering', 'zonneluifel']), preview: '150x25', colours: { drager: GREY, muurplaat: GREY },
  note: COMMON,
});
const front = part('zonwering-gevellamellen', ['Zonwering, lamellen voor de gevel', 'Sunshade, blades in front of the wall'], ['Liggende aluminium lamellen boven elkaar voor een raam of gevel, vast of draaibaar.', 'Horizontal aluminium blades above each other in front of a window or wall, fixed or turning.'], ['31-kozijnen', 'windows'], 'IfcShadingDevice', '41', {
  material: ALU,
  parameters: [LENGTH(2400, 600, 12000), wide('h', 'h', 'Hoogte', 'Height', 1500, 300, 6000), ...FINS, slope('a', 'α', 'Helling van de lamellen', 'Slope of the blades', 45, 0, 85), wide('u', 'u', 'Afstand tot de gevel', 'Distance from the wall', 150, 60, 800), wide('w', 'w', 'Afstand tussen stijlen', 'Distance between posts', 1200, 600, 2500), many('nd', 'n_d', 'Aantal stijlen', 'Number of posts')],
  formulas: [{ parameter: 'n', expression: 'max(1, round((h - c) / s - 0.5) + 1)' }, { parameter: 'nd', expression: 'max(2, round(L / w + 0.49) + 1)' }],
  nodes: [
    row('lamel', oval('-(u + 45 + c / 2)', '(h - (n - 1) * s) / 2', 'c', 't', 'a'), { count: 'n', rise: 's', x0: 0, length: 'L' }, ALU), row('stijl', square(['-u - 40', '-u'], [0, 'h']), { count: 1, x0: 100, length: 40, countX: 'nd', stepX: '(L - 240) / (nd - 1)' }, ALU),
    row('console', square(['-u', -6], [-25, 25]), { count: 2, rise: 'h - 200', x0: 110, length: 20, countX: 'nd', stepX: '(L - 240) / (nd - 1)' }, ALU), row('voetplaat', square([-6, 0], [-60, 60]), { count: 2, rise: 'h - 200', x0: 80, length: 80, countX: 'nd', stepX: '(L - 240) / (nd - 1)' }, ALU),
  ],
  types: fins([[80, 16, 80], [100, 20, 100], [150, 25, 150], [200, 30, 200]], ['zonwering', 'jaloezie', 'gevellamellen', 'brise soleil']), preview: '100x20', colours: { stijl: GREY, console: GREY, voetplaat: GREY },
  note: COMMON,
});

// --- Hatch ----------------------------------------------------------------------------------
const lid = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [`5 + (${u}) * cos(a) - (${v}) * sin(a)`, `-8 + (${u}) * sin(a) + (${v}) * cos(a)`]);
const hatch = part('vloerluik', ['Vloerluik', 'Floor hatch'], ['Stalen luik in een vloer, met een rand, scharnieren en een verzonken greep.', 'Steel hatch in a floor, with a frame, hinges and a recessed handle.'], ['23-vloeren', 'floors'], 'IfcDoor', '43', {
  material: ZINC,
  parameters: [wide('b', 'b', 'Breedte', 'Width', 800, 400, 1500), wide('l', 'l', 'Lengte', 'Length', 800, 400, 2000), slope('a', 'α', 'Stand van het luik', 'Position of the hatch', 0, 0, 95), size('hr', 'h_r', 'Hoogte rand', 'Frame height')],
  nodes: [
    row('rand', [[-6, 0], [0, 0], [0, '6 - hr'], [40, '6 - hr'], [40, '-hr'], [-6, '-hr']], { count: 1, x0: -6, length: 'b + 12' }, ZINC), row('rand-voor', [['l + 6', 0], ['l + 6', '-hr'], ['l - 40', '-hr'], ['l - 40', '6 - hr'], ['l', '6 - hr'], ['l', 0]], { count: 1, x0: -6, length: 'b + 12' }, ZINC), box('rand-zij-1', [-6, 0], [0, 'l'], ['-hr', 0], ZINC), box('rand-zij-2', ['b', 'b + 6'], [0, 'l'], ['-hr', 0], ZINC),
    row('luik', lid(0, 'l - 10', 0, 8), { count: 1, x0: 5, length: 'b - 10' }, ZINC), row('verstijving', lid(40, 'l - 60', -30, 0), { count: 1, x0: 'b / 4 - 3', length: 6, countX: 3, stepX: 'b / 4' }, ZINC), row('scharnier', lid(-4, 40, 8, 12), { count: 1, x0: '0.15 * b', length: 60, countX: 2, stepX: '0.7 * b - 60' }, 'staal-rvs'), row('greep', lid('l - 90', 'l - 50', 8, 9), { count: 1, x0: 'b / 2 - 70', length: 140 }, 'staal-rvs'),
  ],
  types: [[600, 600], [800, 800], [1000, 1000], [1000, 1500]].map(([b, l]) => type(`Vloerluik ${b} x ${l}`, `Floor hatch ${b} x ${l}`, { b, l, hr: 50 }, [`${b}x${l}`, 'kelderluik', 'inspectieluik', 'mangat'], `${b}x${l}`)), preview: '800x800',
  colours: { greep: DARK }, note: `${COMMON} De bovenkant van het luik ligt gelijk met de vloer. Gasveren en het slot zijn niet getekend.`,
});

// --- Pump pit -------------------------------------------------------------------------------
const pit = part('pompput', ['Pompput', 'Pump pit'], ['Betonnen put met een of twee dompelpompen, een persleiding en een deksel.', 'Concrete pit with one or two submersible pumps, a rising main and a cover.'], ['52-afvoer', 'plumbing'], 'IfcDistributionChamberElement', '52.1', {
  material: 'beton-prefab',
  parameters: [size('d', 'd_i', 'Binnendiameter', 'Inside diameter'), wide('h', 'h', 'Diepte', 'Depth', 2000, 1000, 5000), size('tw', 't_w', 'Wanddikte', 'Wall thickness'), wide('hi', 'h_i', 'Diepte van de inlaat', 'Depth of the inlet', 900, 300, 3500), size('dl', 'd_l', 'Diameter persleiding', 'Diameter of the rising main'), flag('dubbel', 'Twee pompen', 'Two pumps')],
  nodes: [
    node('put', 'turnUp', { section: [['-h', 0], ['-h', 'd / 2 + tw + 100'], ['150 - h', 'd / 2 + tw + 100'], ['150 - h', 'd / 2 + tw'], [-150, 'd / 2 + tw'], [-150, 'd / 2'], ['150 - h', 'd / 2'], ['150 - h', 0]] }, { material: 'beton-prefab' }), upright('dekplaat', [ringOf('d / 2 + tw', 48), field('0.32 * d', '0.32 * d')], -150, 150, 'beton-prefab'), box('luik', ['-0.32 * d + 2', '0.32 * d - 2'], ['-0.32 * d + 2', '0.32 * d - 2'], [-30, 0], ZINC),
    pose('pompen', { countX: 'if(dubbel, 2, 1)', stepX: '0.42 * d', dx: 'if(dubbel, -0.21 * d, 0)' }), ...on('pompen', node('pomphuis', 'turnUp', { section: [['170 - h', 0], ['170 - h', 85], ['260 - h', 100], ['320 - h', 70], ['560 - h', 70], ['590 - h', 45], ['590 - h', 0]] }, { material: 'staal-gietijzer' }), bar('persleiding', [[0, '230 - h'], [0, -400]], 'dl', 'staal-rvs', { dy: '0.25 * d' }), bar('voetbocht', [[0, '230 - h'], [0, '320 - h']], 'dl + 40', 'staal-gietijzer', { dy: '0.25 * d' }), box('pompflens', [-35, 35], [60, '0.25 * d'], ['215 - h', '265 - h'], 'staal-gietijzer'), box('geleiding', [-12, 12], [90, 100], ['300 - h', -180], 'staal-rvs')),
    bar('verzamelleiding', [['if(dubbel, -0.21 * d - dl / 2, 0)', -400], ['d / 2 + tw + 150', -400]], 'dl', 'staal-rvs', { dy: '0.25 * d' }), bar('inlaat', [['-d / 2 - tw - 150', '-hi'], ['-d / 2 + 60', '-hi']], 160, 'plastic', { di: 148 }), node('vlotter', 'turnUp', { section: [['700 - h', 0], ['710 - h', 32], ['790 - h', 32], ['800 - h', 0]], dx: '-0.36 * d' }, { material: 'plastic' }),
  ],
  types: [[800, 1500, 700, 50, false], [1000, 2000, 900, 63, false], [1500, 2500, 1100, 75, true]].map(([d, h, hi, dl, dubbel]) => type(`Pompput Ø${d} x ${h}${dubbel ? ', twee pompen' : ''}`, `Pump pit Ø${d} x ${h}${dubbel ? ', two pumps' : ''}`, { d, h, hi, tw: 100, dl, dubbel }, [`Ø${d}`, `${d}x${h}`, 'pompput', 'rioolgemaal', 'opvoerinstallatie'], `${d}x${h}`)), preview: '1500x2500',
  colours: { inlaat: [0.62, 0.32, 0.16, 0.4], vlotter: [0.93, 0.42, 0.06, 0.35], pomphuis: [0.1, 0.25, 0.42, 0.35] },
  note: COMMON,
});

// --- Solar collector ------------------------------------------------------------------------
const roofed = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [`(${u}) * cos(a) - (${v}) * sin(a)`, `(${u}) * sin(a) + (${v}) * cos(a)`]);
const collector = part('zonnecollector', ['Zonnecollector', 'Solar thermal collector'], ['Vlakke collector die met zonlicht water verwarmt: glas, een zwarte plaat met buizen en isolatie in een bak.', 'Flat collector that heats water with sunlight: glass, a black plate with pipes and insulation in a tray.'], ['60-installaties', 'services'], 'IfcSolarDevice', ON_ROOF, {
  material: ALU,
  parameters: [size('b', 'b', 'Breedte', 'Width'), size('l', 'l', 'Lengte', 'Length'), size('t', 't', 'Dikte', 'Thickness'), slope('a', 'α', 'Helling', 'Slope', 40, 0, 90), whole('nx', 'n', 'Aantal naast elkaar', 'Number side by side', 2, 1, 10), many('nb', 'n_b', 'Aantal buizen', 'Number of pipes')],
  formulas: [{ parameter: 'nb', expression: 'round((b - 60) / 110)' }],
  nodes: [
    ...[['bak', 0, 'l', 0, 2, 0, 'b', ALU], ['rand-onder', 0, 25, 2, 't', 0, 'b', ALU], ['rand-boven', 'l - 25', 'l', 2, 't', 0, 'b', ALU], ['isolatie', 25, 'l - 25', 2, 't - 32', 25, 'b - 50', WOOL], ['absorber', 25, 'l - 25', 't - 20', 't - 18', 25, 'b - 50', 'metaal-koper'], ['glas', 25, 'l - 25', 't - 5', 't - 1', 25, 'b - 50', GLASS]].map(([id, u0, u1, v0, v1, x0, len, m]) => row(id, roofed(u0, u1, v0, v1), { count: 1, x0, length: len, countX: 'nx', stepX: 'b + 20' }, m)),
    ...[0, 1].map((k) => row(`rand-zij-${k + 1}`, roofed(25, 'l - 25', 2, 't'), { count: 1, x0: k ? 'b - 25' : 0, length: 25, countX: 'nx', stepX: 'b + 20' }, ALU)),
    ...[60, 'l - 60'].map((u, k) => row(`verzamelbuis-${k + 1}`, roofed(`${u} - 11`, `${u} + 11`, 't - 42 + 10', 't - 20'), { count: 1, x0: -40, length: 'nx * (b + 20) + 60' }, 'metaal-koper')),
    row('stijgbuis', roofed(72, 'l - 72', 't - 30', 't - 20'), { count: 1, x0: 45, length: 10, countX: 'nb', stepX: '(b - 100) / (nb - 1)' }, 'metaal-koper'), row('daksteun', roofed('0.2 * l', '0.2 * l + 40', -40, 0), { count: 1, x0: 0, length: 'nx * (b + 20) - 20' }, ALU), row('daksteun-boven', roofed('0.8 * l - 40', '0.8 * l', -40, 0), { count: 1, x0: 0, length: 'nx * (b + 20) - 20' }, ALU),
  ],
  types: [[1000, 2000, 80], [1150, 2100, 90], [1250, 2000, 100]].map(([b, l, t]) => type(`Zonnecollector ${b} x ${l}`, `Solar thermal collector ${b} x ${l}`, { b, l, t }, [`${b}x${l}`, 'zonneboiler', 'vlakkeplaatcollector'], `${b}x${l}`)),
  colours: { absorber: [0.05, 0.07, 0.13, 0.25], bak: DARK, rand: DARK, 'rand-onder': DARK, 'rand-boven': DARK, 'rand-zij-1': DARK, 'rand-zij-2': DARK },
  note: `${COMMON} De buizen achter de absorber zijn alleen in de eerste collector getekend.`,
});

// --- Garden ---------------------------------------------------------------------------------
const pergola = part('pergola', ['Pergola', 'Pergola'], ['Open houten constructie van palen, liggers en dwarsbalken met schuine koppen.', 'Open timber structure of posts, beams and rafters with slanting ends.'], ['terrein', 'site'], 'IfcBuildingElementProxy', OUTSIDE, {
  material: WOOD,
  parameters: [wide('B', 'B', 'Breedte', 'Width', 4000, 1500, 9000), wide('D', 'D', 'Diepte', 'Depth', 3000, 1200, 6000), wide('h', 'h', 'Hoogte onder de dwarsbalken', 'Height below the rafters', 2400, 2000, 3500), size('p', 'p', 'Maat paal', 'Post size'), size('hl', 'h_l', 'Hoogte ligger', 'Beam height'), size('hs', 'h_s', 'Hoogte dwarsbalk', 'Rafter height'), size('bs', 'b_s', 'Dikte ligger en dwarsbalk', 'Beam and rafter thickness'), wide('s', 's', 'Afstand dwarsbalken', 'Rafter spacing', 500, 200, 1000), wide('o', 'o', 'Overstek', 'Overhang', 300, 100, 600), many('n', 'n', 'Aantal dwarsbalken', 'Number of rafters'), many('np', 'n_p', 'Palen per zijde', 'Posts on each side')],
  formulas: [{ parameter: 'n', expression: 'max(2, round(B / s) + 1)' }, { parameter: 'np', expression: 'max(2, round(B / 4000 + 0.45) + 1)' }],
  nodes: [
    row('paal', square(['-p / 2', 'p / 2'], [0, 'h - hl']), { count: 2, step: 'D', x0: '-p / 2', length: 'p', countX: 'np', stepX: 'B / (np - 1)' }, WOOD), row('ligger', square(['-bs / 2', 'bs / 2'], ['h - hl', 'h']), { count: 2, step: 'D', x0: '-o', length: 'B + 2 * o' }, WOOD),
    row('dwarsbalk', [['-o', 'h + 0.55 * hs'], ['0.55 * hs - o', 'h'], ['D + o - 0.55 * hs', 'h'], ['D + o', 'h + 0.55 * hs'], ['D + o', 'h + hs'], ['-o', 'h + hs']], { count: 1, x0: '-bs / 2', length: 'bs', countX: 'n', stepX: 'B / (n - 1)' }, WOOD), row('paalvoet', square(['-p / 2 - 4', 'p / 2 + 4'], [-30, 60]), { count: 2, step: 'D', x0: '-p / 2 - 4', length: 4, countX: 'np', stepX: 'B / (np - 1)' }, ZINC), row('poer', square([-150, 150], [-600, -30]), { count: 2, step: 'D', x0: -150, length: 300, countX: 'np', stepX: 'B / (np - 1)' }, 'beton'),
  ],
  types: [[120, 145, 145, 45], [145, 195, 145, 45], [195, 220, 195, 70]].map(([p, hl, hs, bs]) => type(`Pergola, palen ${p} x ${p}`, `Pergola, posts ${p} x ${p}`, { p, hl, hs, bs }, [`${p}x${p}`, 'tuinoverkapping', 'veranda'], `paal-${p}`)), preview: 'paal-145',
  note: `${COMMON} De palen staan hoogstens ongeveer 4 m uit elkaar; reken de liggers na voor uw overspanning.`,
});
const slideline = [[0, 0], [250, -20], [600, -320], [1100, -720], [1500, -930], [1900, -960]];
const down = (off) => slideline.map(([y, z]) => [`600 + ${y} * k`, `h + ${off} + ${z} * k`]);
const play = part('speeltoestel-glijbaan', ['Speeltoestel met glijbaan', 'Play tower with slide'], ['Speeltoren met een trap, een overdekt platform en een glijbaan.', 'Play tower with steps, a covered platform and a slide.'], ['terrein', 'furniture'], 'IfcFurniture', OUTSIDE, {
  material: WOOD,
  parameters: [size('h', 'h', 'Hoogte platform', 'Platform height'), { ...length('k', 'k', 'Schaal van de glijbaan', 'Scale of the slide'), kind: 'number', unit: '1' }],
  formulas: [{ parameter: 'k', expression: '(h - 240) / 960' }],
  nodes: [
    pose('palen', { countX: 2, stepX: 1000, countY: 2, stepY: 1000, dx: -500, dy: -500 }), ...on('palen', box('paal', [-45, 45], [-45, 45], [-400, 'h + 1500'], WOOD)), row('platform', square([-455, 455], ['h - 40', 'h']), { count: 1, x0: -455, length: 910 }, WOOD),
    node('dak', 'frustum', { b0: 1400, d0: 1400, b1: 120, d1: 120, z0: 'h + 1500', z1: 'h + 2050' }, { material: 'hout-plaatmateriaal-multiplex' }), box('paneel-1', [-540, -520], [-440, 440], ['h + 40', 'h + 720'], 'hout-plaatmateriaal-multiplex'), box('paneel-2', [520, 540], [-440, 440], ['h + 40', 'h + 720'], 'hout-plaatmateriaal-multiplex'),
    pose('treden', { countZ: 'max(2, round(h / 220))', stepZ: 'h / max(2, round(h / 220))', dz: 0 }), ...on('treden', box('trede', [-350, 350], [-760, -560], ['h / max(2, round(h / 220)) - 45', 'h / max(2, round(h / 220))'], WOOD)), ...[-1, 1].map((s, i) => box(`trapboom-${i + 1}`, s < 0 ? [-395, -350] : [350, 395], [-760, -560], [-100, 'h + 700'], WOOD)),
    row('glijbaan', [['455', 'h'], ...down(0), ...down(-12).reverse(), ['455', 'h - 12']], { count: 1, x0: -250, length: 500 }, 'staal-rvs'), row('glijwang', [['545', 'h + 180'], ['600', 'h + 180'], ...down(160).slice(1), ...down(-12).slice(1).reverse(), ['545', 'h - 12']], { count: 1, x0: -270, length: 20, countX: 2, stepX: 520 }, 'hout-plaatmateriaal-multiplex'), box('glijpoot', [-200, 200], ['600 + 1750 * k', '640 + 1750 * k'], [-300, 'h - 12 - 951 * k'], 'staal-rvs'),
  ],
  types: [[900], [1200], [1500]].map(([h]) => type(`Platform op ${h}`, `Platform at ${h}`, { h }, [`${h}`, 'glijbaan', 'speeltoren', 'speeltuin'], `h${h}`)), preview: 'h1200',
  colours: { dak: [0.1, 0.24, 0.56, 0.35], paneel: [0.93, 0.6, 0.1, 0.35], glijwang: [0.82, 0.2, 0.1, 0.35] },
  note: `${COMMON} Hekjes, handgrepen en de valondergrond zijn niet getekend. Dit is geen gekeurd toestel; houd rondom een vrije valruimte aan.`,
});

export const FAMILIES = tidy([balcony, raised, garage, canopy, front, hatch, pit, collector, pergola, play].map(({ read, ...f }) => f));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-exterior.mjs')) writeFamilies(FAMILIES);
