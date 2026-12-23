// Makes the building systems: walls, floors and ceilings with everything they are made of,
// such as studs, plates, insulation, boards and brickwork in its bond. The recipes come
// from the starter set of our own BIM library.
//   node tools/library/import-systems.mjs
import { DATE, IFC, NLSFB, SFB, free, node, size, writeFamilies } from './import-library-parts.mjs';

const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const nl = (v) => String(v).replace('.', ',');
const SOURCE = (use) => [{ name: 'Open BIM Suite, voorbeeldopbouwen van de systeembibliotheek', url: 'https://github.com/OpenAEC-Foundation/open-bim-suite', consulted: DATE, use }];
const EXAMPLE = 'De maten zijn een voorbeeld en niet getoetst op sterkte, brand, geluid of warmte.';

// The layers.
const sheet = (material, thickness, more = {}) => ({ kind: 'sheet', material, thickness, ...more });
const gap = (thickness) => ({ kind: 'gap', thickness });
const battens = (material, thickness, width, spacing, more = {}) => ({ kind: 'battens', material, thickness, width, spacing, ...more });
const PLATE = { ifc: 'IfcPlate' };
const WOOD = 'hout-vuren';
const WOOL = 'isolatie-steenwol';
const ZINC = 'staal-thermisch-verzinkt';
const foil = (thickness) => sheet('plastic', thickness, { ifc: 'IfcBuildingElementPart' });
const gypsum = (width = 1200) => sheet('gips', 12.5, { size: [width, 0], gap: 1 });
const plywood = sheet('hout-plaatmateriaal-multiplex', 18, { size: [1200, 0], gap: 2, ...PLATE });
const timber = (depth, fill = WOOL, width = 38) => ({ kind: 'frame', material: WOOD, thickness: depth, width, spacing: 600, plate: 38, ...(fill ? { fill } : {}) });
const steel = (depth, t = 1.5, fill = WOOL) => ({ kind: 'frame', material: ZINC, thickness: depth, width: 50, spacing: 600, steel: t, ...(fill ? { fill } : {}) });
const bricks = (bond, unit = [220, 62.5, 10, 12.5], thickness = 100) => ({ kind: 'bond', bond, unit, material: 'metselwerk-baksteen', mortar: 'mortel', thickness, recess: 5 });
const blocks = { kind: 'bond', bond: 'stretcher', unit: [900, 646.5, 3], material: 'kalkzandsteen', mortar: 'mortel', thickness: 100 };

const THICK = size('d', 'd', 'Dikte', 'Thickness', { ifc: 'LayerThickness' });
/** A size that starts at that of the type and can be changed. */
const own = (name, symbol, nlName, enName, minimum, maximum, more = {}) => size(name, symbol, nlName, enName, { role: 'type', minimum, maximum, ...more });
const STUD = size('stijl', 'h_s', 'Breedte stijl', 'Stud depth');
const LENGTH = (v = 1800) => free('L', 'L', 'Lengte', 'Length', v, 100);
const HEIGHT = (v = 1200) => free('h', 'h', 'Hoogte', 'Height', v, 100);
const WIDTH = (v = 1200) => free('h', 'b', 'Breedte', 'Width', v, 100);
const SPACING = (v = 600, nlName = 'Afstand stijlen', enName = 'Stud spacing') => free('hoh', 'a', nlName, enName, v, 150);
const BUILD = [node('opbouw', 'buildUp', { length: 'L', height: 'h' })];
const FRAMED = [node('opbouw', 'buildUp', { length: 'L', height: 'h', spacing: 'hoh' })];

const total = (layers) => Math.round(layers.reduce((sum, l) => sum + l.thickness, 0) * 10) / 10;
const type = (id, nlName, enName, layers, aliases = [], values = {}, more = {}) => ({ id, name: nlName, names: T(nlName, enName), aliases, values: { d: total(layers), ...values }, shape: { build: { ...more, layers } } });
const system = (id, name, text, ifc, sfb, lod, parameters, nodes, types, preview, use, note) => ({
  id, name, text, folder: 'systemen', category: 'systems', lod, preview, classification: [IFC(ifc), /^\d/.test(sfb) ? SFB(sfb) : NLSFB(sfb)], parameters: [THICK, ...parameters], nodes, types, sources: SOURCE(use), note: `${note} ${EXAMPLE}`,
});
const FLOOR = { lay: 'floor' };

// Timber frame walls, from the outside to the inside.
const inner = [plywood, foil(0.2), battens(WOOD, 45, 45, 600, { fill: WOOL, across: true }), gypsum()];
const CLADDING = [
  ['', '', '', '', []],
  ['-hout', ', houten gevel', ', timber cladding', 'gevelbekleding', [sheet('hout-lariks', 18, { size: [0, 130], gap: 5 }), battens(WOOD, 22, 45, 600)]],
  ['-metselwerk', ', metselwerk', ', brickwork', 'baksteen', [bricks('stretcher'), gap(40)]],
];
const timberWall = (depth) => CLADDING.map(([id, nlEnd, enEnd, alias, outside]) => type(`hsb-${depth}${id}`, `HSB-wand ${depth}${nlEnd}`, `Timber frame wall ${depth}${enEnd}`, [...outside, foil(0.5), timber(depth), ...inner], [`HSB ${depth}`, `38x${depth}`, 'houtskeletbouw', ...(alias ? [`HSB ${alias}`] : [])], { stijl: depth }));

const BONDS = [
  ['halfsteens', 'stretcher', 'Halfsteensverband', 'Stretcher bond', ['strekkenverband']], ['klezoren', 'raking', 'Klezorenverband', 'Raking stretcher bond', ['kwartsteensverband']],
  ['stapel', 'stack', 'Tegelverband', 'Stack bond', ['stapelverband', 'blokverband']], ['staand', 'english', 'Staand verband', 'English bond', []],
  ['kruis', 'cross', 'Kruisverband', 'English cross bond', []], ['vlaams', 'flemish', 'Vlaams verband', 'Flemish bond', []],
];
// Length, width and height of the brick, the bed joint and the head joint, as the trade lists them.
const FORMATS = [
  ['waal', 'waalformaat', 'Waal format', 210, 100, 50, 12.5], ['dik', 'dikformaat', 'thick format', 210, 100, 65, 10], ['ijssel', 'IJsselformaat', 'IJssel format', 160, 78, 41, 10],
  ['vecht', 'vechtformaat', 'Vecht format', 210, 100, 40, 10], ['rijn', 'rijnformaat', 'Rijn format', 180, 87, 41, 10], ['hilversum', 'Hilversums formaat', 'Hilversum format', 240, 90, 40, 10],
  ['romeins', 'Romeins formaat', 'Roman format', 240, 115, 42, 10], ['nf', 'normaalformaat', 'normal format', 240, 115, 71, 12], ['moduul-50', 'moduul 50', 'modular 50', 190, 90, 50, 12.5],
  ['moduul-65', 'moduul 65', 'modular 65', 190, 90, 65, 10], ['moduul-90', 'moduul 90', 'modular 90', 190, 90, 90, 10], ['klooster', 'kloostermop', 'monastery brick', 280, 105, 80, 12],
  ['lang', 'langformaat', 'long format', 500, 100, 40, 10],
].map(([id, ...format]) => ({ id, format }));
// Blocks that are glued with a thin joint; the bond of whole blocks only.
const GLUED = [[437, 100, 198], [437, 150, 198], [437, 214, 198]];
const COLOURS = ['metselwerk-baksteen', ...['oranje', 'geel', 'zand', 'bruin', 'paars', 'grijs', 'antraciet', 'wit'].map((c) => `metselwerk-${c}`), 'kalkzandsteen'];
const JOINTS = ['mortel', ...['wit', 'zand', 'donkergrijs', 'antraciet'].map((c) => `mortel-${c}`)];
const choice = (name, nlName, enName, choices) => ({ name, kind: 'choice', unit: '1', role: 'type', choices, names: T(nlName, enName) });

export const FAMILIES = [
  system('hsb-buitenwand', ['HSB-buitenwand', 'Timber frame external wall'], ['Houtskeletbouwwand met stijlen, regels, isolatie, folies, leidingspouw en gipsplaat.', 'Timber frame wall with studs, plates, insulation, membranes, service cavity and gypsum board.'], 'IfcWall', '21.10', 350,
    [STUD, SPACING(), LENGTH(), HEIGHT()], FRAMED, [140, 184, 235].flatMap(timberWall), 'hsb-184-hout', 'De lagen, stijlen, regels en platen', 'Van buiten naar binnen. Stijlen en regels zijn 38 mm dik; aan beide einden staat een stijl.'),
  system('hsb-binnenwand', ['HSB-binnenwand', 'Timber frame internal wall'], ['Binnenwand van houten stijlen met isolatie en gipsplaten.', 'Internal wall of timber studs with insulation and gypsum boards.'], 'IfcWall', '22.10', 350,
    [STUD, SPACING(), LENGTH(), HEIGHT()], FRAMED,
    [[1, 'enkele beplating', 'single boards'], [2, 'dubbele beplating', 'double boards']].map(([n, a, b]) => type(`hsb-89-${n}`, `HSB-binnenwand 89, ${a}`, `Timber frame internal wall 89, ${b}`, [...Array(n).fill(gypsum()), timber(89), ...Array(n).fill(gypsum())], ['HSB 89', '38x89'], { stijl: 89 })), 'hsb-89-2', 'De lagen en stijlen', 'Stijlen en regels zijn 38 mm dik; aan beide einden staat een stijl.'),
  { ...system('metselverband', ['Metselverband', 'Brick bond'], ['Metselwerk en lijmblokken in zes verbanden, met steenformaat, kleur en voeg naar keuze.', 'Brickwork and glued blocks in six bonds, with the format, colour and joint of your choice.'], 'IfcWall', '21.11', 350,
    [], [node('opbouw', 'buildUp', { length: 'L', height: 'h', brickLength: 'ls', brickHeight: 'hs', brickWidth: 'd', headJoint: 'sv', bedJoint: 'lv', recess: 'vd', brick: 'steen', mortar: 'voeg' })],
    [
      ...FORMATS.flatMap(({ id: f, format: [fNl, fEn, ls, d, hs, lv] }) => BONDS.map(([id, bond, a, b, aliases]) => type(`${id}-${f}`, `${a}, ${fNl}`, `${b}, ${fEn}`, [bricks(bond, [ls + 10, hs + lv, 10, lv], d)], [a, ...aliases, `metselwerk ${fNl}`, `${ls}x${d}x${hs}`], { ls, hs, sv: 10, lv, vd: 5, steen: COLOURS[0], voeg: JOINTS[0] }, { face: true }))),
      ...GLUED.flatMap(([ls, d, hs]) => BONDS.slice(0, 3).map(([id, bond, a, b]) => type(`${id}-lijmblok-${d}`, `${a}, lijmblok ${d}`, `${b}, glued block ${d}`, [bricks(bond, [ls + 3, hs + 2, 3, 2], d)], ['lijmblok', 'kalkzandsteen lijmblok', `${ls}x${d}x${hs}`, 'CS12'], { ls, hs, sv: 3, lv: 2, vd: 0, steen: 'kalkzandsteen', voeg: JOINTS[0] }, { face: true }))),
    ], 'halfsteens-waal', 'De verbanden, steenmaten en voegen', 'Een kop is hier een halve steen, zoals in een buitenblad van een halve steen dik. Klezoren aan de einden volgen uit de lengte en zijn niet uitgezet. De stootvoeg is 10 mm, bij lijmblokken 3 mm. Steenmaten verschillen per fabrikant enkele millimeters en de kleuren zijn een benadering; steen en voeg zijn aan te passen.'),
  sources: [...SOURCE('De verbanden'), { name: 'Baksteencentrum Limburg, steenformaten', url: 'https://www.baksteencentrumlimburg.nl/steenformaten.html', consulted: DATE, use: 'De maten van de steenformaten' }, { name: 'Bouwencyclopedie, baksteenformaten', url: 'https://bouwencyclopedie.nl/term/definition/baksteenformaten', consulted: DATE, use: 'De maten van het langformaat' }],
  parameters: [
    choice('steen', 'Steen en kleur', 'Brick and colour', COLOURS), choice('voeg', 'Kleur voeg', 'Joint colour', JOINTS),
    own('ls', 'l_s', 'Steenlengte', 'Brick length', 80, 1000), own('d', 'b_s', 'Steenbreedte', 'Brick width', 20, 500, { ifc: 'LayerThickness' }), own('hs', 'h_s', 'Steenhoogte', 'Brick height', 20, 500),
    own('sv', 't_s', 'Stootvoeg', 'Head joint', 1, 30), own('lv', 't_l', 'Lintvoeg', 'Bed joint', 1, 30), own('vd', 't_v', 'Diepte voeg', 'Joint recess', 0, 50),
    { ...LENGTH(1320), maximum: 6000 }, { ...HEIGHT(1000), maximum: 4000 },
    { ...size('lagenmaat', 'h_l', 'Lagenmaat', 'Course height'), role: 'computed' }],
  formulas: [{ parameter: 'lagenmaat', expression: 'hs + lv' }] },
  system('spouwmuur', ['Spouwmuur', 'Cavity wall'], ['Baksteen buitenblad, luchtspouw, isolatie en binnenblad van kalkzandsteenelementen.', 'Brick outer leaf, air cavity, insulation and an inner leaf of sand-lime elements.'], 'IfcWall', '21.11', 350,
    [size('iso', 'd_i', 'Dikte isolatie', 'Insulation thickness'), LENGTH(), HEIGHT(1300)], BUILD,
    [120, 150].map((t) => type(`100-40-${t}-100`, `Spouwmuur 100/40/${t}/100`, `Cavity wall 100/40/${t}/100`, [bricks('stretcher'), gap(40), sheet(WOOL, t, { size: [1000, 600], ifc: 'IfcBuildingElementPart' }), blocks], [`spouw ${t}`, 'baksteen kalkzandsteen'], { iso: t })), '100-40-150-100', 'De lagen en steenmaten', 'Van buiten naar binnen. Spouwankers en open stootvoegen zijn niet getekend.'),
  system('staalframewand', ['Staalframewand', 'Light steel frame wall'], ['Buitenwand van koudgevormde C-stijlen met isolatie ertussen en erbuiten.', 'External wall of cold-formed C studs with insulation between and outside them.'], 'IfcWall', '21.10', 350,
    [STUD, SPACING(), LENGTH(), HEIGHT()], FRAMED,
    [100, 150, 200].map((d) => type(`sfb-${d}`, `Staalframewand ${d}`, `Light steel frame wall ${d}`, [foil(0.5), sheet('isolatie-pir', 50, { size: [1200, 0], ifc: 'IfcBuildingElementPart' }), steel(d), foil(0.2), gypsum(), gypsum()], [`C ${d}x50x1,5`, 'staalframebouw', `SFB ${d}`], { stijl: d })), 'sfb-150', 'De lagen en stijlen', 'Van buiten naar binnen. De C-stijlen zijn 50 mm breed en 1,5 mm dik, zonder omgezette lippen getekend.'),
  system('gevelbekleding', ['Gevelbekleding', 'Cladding'], ['Bekleding op houten regelwerk: zink, houten delen of gevelplaten.', 'Cladding on timber battens: zinc, timber boards or façade panels.'], 'IfcCovering', '41.10', 350,
    [LENGTH(2400), HEIGHT(1800)], BUILD, [
      type('zink-430', 'Zinken felsgevel 430', 'Zinc standing seam 430', [battens('metaal-zink', 25, 3, 430), sheet('metaal-zink', 0.8), sheet('hout-plaatmateriaal', 18, { size: [0, 600], gap: 3, ...PLATE }), battens(WOOD, 22, 45, 600), foil(0.5)], ['felsgevel', 'zink', 'staande fels']),
      type('delen-140', 'Houten delen 140', 'Timber boards 140', [sheet('hout-lariks', 18, { size: [0, 140], gap: 6 }), battens(WOOD, 22, 45, 600), foil(0.5)], ['houten gevel', 'gevelhout', 'larikshout']),
      type('hpl-1200', 'Gevelplaat 1200 x 3000', 'Façade panel 1200 x 3000', [sheet('generiek-lichte-scheidingswand', 8, { size: [1200, 3000], gap: 8, ...PLATE }), battens(WOOD, 28, 70, 600), foil(0.5)], ['HPL', 'gevelplaat', 'volkern']),
    ], 'zink-430', 'De bekledingen en hun maten', 'Van buiten naar binnen. De bevestiging is niet getekend; de fels is een rechte strip.'),
  system('houten-balklaag', ['Houten balklaag', 'Timber joist floor'], ['Vloer van houten balken met multiplex erop en gipsplaat eronder.', 'Floor of timber joists with plywood on top and gypsum board below.'], 'IfcSlab', '23.21', 350,
    [size('balk', 'h_b', 'Hoogte balk', 'Joist depth'), SPACING(400, 'Afstand balken', 'Joist spacing'), LENGTH(2045), WIDTH()], FRAMED,
    [220, 270].map((h) => type(`45x${h}`, `Houten balklaag 45 x ${h}`, `Timber joist floor 45 x ${h}`, [plywood, { kind: 'frame', material: WOOD, thickness: h, width: 45, spacing: 400 }, gypsum()], [`45x${h}`, 'balklaag', 'houten vloer'], { balk: h }, FLOOR)), '45x220', 'De balken en platen', 'Van boven naar beneden. De overspanning en de balkmaat bepaalt de constructeur.'),
  system('systeemplafond', ['Systeemplafond', 'Suspended ceiling'], ['Plafond van tegels, gipsplaat of houten lamellen onder een draagprofiel.', 'Ceiling of tiles, gypsum board or timber slats below carrying profiles.'], 'IfcCovering', '45.10', 300,
    [LENGTH(2400), WIDTH(1800)], BUILD, [
      ...[[600, 600], [1200, 600]].map(([a, b]) => type(`tegel-${b}x${a}`, `Plafondtegels ${b} x ${a}`, `Ceiling tiles ${b} x ${a}`, [battens(ZINC, 38, 24, 1200, { across: true }), sheet('gips', 15, { size: [a, b], gap: 3 })], [`${b}x${a}`, 'tegelplafond', 'T15'], {}, FLOOR)),
      ...[1, 2].map((n) => type(`gips-${n}`, `Gipsplafond, ${n} ${n > 1 ? 'platen' : 'plaat'}`, `Gypsum ceiling, ${n} board${n > 1 ? 's' : ''}`, [battens(ZINC, 27, 60, 500, { across: true }), battens(ZINC, 27, 60, 500), ...Array(n).fill(gypsum())], ['gipsplafond', 'CD 60x27'], {}, FLOOR)),
      type('lamellen-30x45', 'Houten lamellen 30 x 45', 'Timber slats 30 x 45', [battens(ZINC, 27, 60, 900, { across: true }), battens('hout-lariks', 45, 30, 90)], ['lamellenplafond', 'lattenplafond'], {}, FLOOR),
    ], 'tegel-600x600', 'De tegels, platen en profielen', 'Van boven naar beneden. De profielen zijn als volle strip getekend en de ophanging ontbreekt.'),
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-systems.mjs')) writeFamilies(FAMILIES);
