// Makes the calcium silicate range of Calduran: glued, chamfered and masonry blocks, bricks, elements,
// base course blocks, the walls that are built of them and the steel parts that go with them. Sizes,
// weights and strengths come from the range overview and product pages of the maker; the drawings are ours.
//   node tools/library/import-calduran.mjs
// A block has its length along x and its thickness along y; z = 0 is its underside.
import { SFB, T, box, cut, node, size, square, upright } from './climate.mjs';
import { READ } from './import-cranes.mjs';
import { IFC, type, writeFamilies } from './import-library-parts.mjs';
import { bars, facing, sideways } from './shapes.mjs';

const STONE = 'kalkzandsteen';
const [ZINC, RVS] = ['staal-thermisch-verzinkt', 'staal-rvs'];
const SITE = 'https://www.calduran.nl/';
const RANGE = { name: 'Calduran, assortimentsoverzicht 2026/1', url: `${SITE}wp-content/uploads/2026/07/251125-Calduran-Assortimentsoverzicht-2026-print.pdf`, consulted: READ, use: 'De maten, gewichten, druksterkten en aantallen' };
const page = (path, use) => ({ name: 'Calduran, productpagina', url: `${SITE}producten/${path}`, consulted: READ, use });

const [L, B, H] = [size('l', 'l', 'Lengte', 'Length'), size('b', 'b', 'Dikte', 'Thickness'), size('h', 'h', 'Hoogte', 'Height')];
const number = (name, symbol, unit, nl, en, more = {}) => ({ name, symbol, kind: 'number', unit, role: 'fixed', minimum: 0, names: T(nl, en), ...more });
const MASS = number('m', 'm', 'kg', 'Gewicht per stuk', 'Weight each', { ifc: 'GrossWeight' });
const CS = number('cs', 'CS', '1', 'Druksterkteklasse CS in N/mm²', 'Compressive strength class CS in N/mm²');
const PER_M2 = number('n', 'n', '1', 'Stuks per m² wand', 'Pieces per m² of wall');
const PER_M = number('n', 'n', '1', 'Stuks per meter wand', 'Pieces per metre of wall');

// --- The range: length, thickness, height, weight, pieces per m², strengths ----------------------
const [WEAK, BOTH, STRONG] = [[12], [12, 20], [20]];
export const GLUED = [[437, 67, 298, 14, 7.6, WEAK], [437, 100, 198, 14, 11.4, BOTH], [297, 120, 198, 12, 16.7, BOTH], [297, 150, 148, 11, 22.2, BOTH], [297, 150, 198, 15, 16.7, BOTH], [297, 214, 98, 11, 33.3, BOTH], [297, 214, 148, 16, 22.2, BOTH], [265, 300, 98, 13, 37.3, BOTH]];
export const CHAMFERED = [[437, 67, 298, 14, 7.6, WEAK], [437, 100, 198, 14, 11.4, BOTH], [437, 100, 298, 23, 7.6, WEAK], [297, 120, 148, 9, 22.2, WEAK], [297, 120, 198, 12, 16.7, WEAK], [297, 150, 148, 11, 22.2, BOTH], [297, 150, 198, 15, 16.7, BOTH], [437, 150, 298, 34, 7.6, BOTH], [297, 214, 98, 11, 33.3, BOTH], [297, 214, 148, 16, 22.2, BOTH], [437, 214, 298, 49, 7.6, WEAK]];
export const MASONRY = [[327, 100, 157, 9, 18.3, BOTH], [327, 100, 240, 14, 12.2, BOTH], [327, 150, 157, 14, 18.3, BOTH], [327, 214, 133, 14, 21.4, BOTH]];
export const BRICKS = [['Waalformaat', 'Waal format', 55, 2.1, 68.7], ['Amstelformaat', 'Amstel format', 72, 2.8, 54.4], ['Maasformaat', 'Maas format', 82, 3.1, 48.5]].map(([nl, en, h, m, n]) => [214, 102, h, m, n, [16], nl, en]);
const pair = (d, low, high, strengths) => [[997, d, 538, low, 1.85, strengths], [997, d, 648, high, 1.54, strengths]];
export const ELEMENTS = [pair(100, 99, 119, BOTH), pair(120, 119, 143, BOTH), pair(150, 148, 179, BOTH), pair(175, 173, 209, STRONG), pair(214, 212, 255, BOTH), pair(240, 238, 286, BOTH), pair(300, 297, 358, BOTH)].flat();
export const HIGHRISE = [pair(175, 206, 248, [36]), pair(214, 252, 304, [36]), pair(250, 294, 355, [36]), pair(300, 353, 426, [36])].flat();
/** The joints that turn a size into its number of pieces per m²: head joint and bed joint. */
export const JOINTS = { glued: [3, 2], masonry: [3, 8], brick: [10, 10] };

// --- Blocks --------------------------------------------------------------------------------------
const KEY = 8;
/** Seen from above: one end has two tongues, the other two grooves, so that the blocks lock dry. */
const keyed = (() => {
  const at = (x, out) => [['b / 10', 0], ['b / 10 + b / 40', out], ['3 * b / 10 - b / 40', out], ['3 * b / 10', 0]].map(([y, d]) => [x, y, d]);
  const right = [...at(1, 1).map(([, y, d]) => [d, `-(${y})`]).reverse(), ...at(1, 1).map(([, y, d]) => [d, y])];
  return [['-l / 2', '-b / 2'], ['l / 2', '-b / 2'], ...right.map(([d, y]) => [`l / 2 + ${d * KEY}`, y]), ['l / 2', 'b / 2'], ['-l / 2', 'b / 2'], ...right.toReversed().map(([d, y]) => [`${d * KEY} - l / 2`, y])];
})();
const V = 5;
const chamfer = [[`${V} - b / 2`, 0], [`b / 2 - ${V}`, 0], ['b / 2', V], ['b / 2', `h - ${V}`], [`b / 2 - ${V}`, 'h'], [`${V} - b / 2`, 'h'], ['-b / 2', `h - ${V}`], ['-b / 2', V]];
const plain = [upright('blok', [keyed], 0, 'h', STONE), cut('blok', square(['-b / 2', 'b / 2'], [0, 'h']), STONE)];
const solid = [box('blok', ['-l / 2', 'l / 2'], ['-b / 2', 'b / 2'], [0, 'h'], STONE)];
const bevelled = [sideways('blok', [chamfer], '-l / 2', 'l', STONE), cut('blok', chamfer, STONE)];

const product = (article) => ({ manufacturer: 'Calduran', article });
const make = (id, name, text, [category, sfb, ifc, material, lod], parameters, nodes, types, sources, note, preview) => ({
  id: `calduran-${id}`, name: [`Calduran ${name[0]}`, `Calduran ${name[1]}`], text, folder: '21-wanden', category, material, lod, classification: [IFC(ifc), SFB(sfb)], parameters, nodes: nodes.flat(9), types, preview: preview ?? types[0].id, sources, note,
});
const BLOCK = ['masonry', '21.1', 'IfcBuildingElementPart', STONE, 300];
const WORDS = ['kalkzandsteen', 'kalkzandsteenblok', 'KZS'];
/** One size in each of its strengths; `code` is the name the maker gives the size. */
const sizes = (rows, code, [nl, en], words) => rows.flatMap(([l, b, h, m, n, strengths]) => strengths.map((cs) => {
  const article = `${code(b, h)} CS${cs}`;
  return { ...type(`Calduran ${article}, ${l} x ${b} x ${h}`, `Calduran ${article}, ${l} x ${b} x ${h}`, { l, b, h, m, cs, n }, [article, `${l}x${b}x${h}`, `${b}x${h}x${l}`, nl, en, ...words, ...WORDS], article.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')), product: product(article) };
}));
const three = (h) => String(h).padStart(3, '0');
const HEAD = 'De druksterkte is die van de klasse. De koppen grijpen in elkaar; de maat van dat profiel (8 mm) en zijn plaats zijn aangenomen. Duimgaten zijn niet getekend.';

const BLOCKS = [
  make('lijmblok', ['lijmblok', 'glued block'], ['Kalkzandsteenblok dat met een dunne lijmvoeg wordt verwerkt, voor dragende en niet-dragende wanden die worden afgewerkt.', 'Calcium silicate block laid in a thin glued joint, for bearing and non-bearing walls that get a finish.'], BLOCK, [L, B, H, MASS, CS, PER_M2], plain,
    sizes(GLUED, (b, h) => `L${b}/${three(h)}`, ['lijmblok', 'glued block'], ['lijmblokken']), [RANGE, page('stenen-en-blokken/lijmblokken', 'De toepassing en de duimgaten')], HEAD, 'l100-198-cs12'),
  make('vellingblok', ['vellingblok', 'chamfered block'], ['Lijmblok met schuine randen, voor wanden die in het zicht blijven.', 'Glued block with bevelled edges, for walls that stay in view.'], BLOCK, [L, B, H, MASS, CS, PER_M2], bevelled,
    sizes(CHAMFERED, (b, h) => `V${b}/${three(h)}`, ['vellingblok', 'chamfered block'], ['schoonwerk', 'vellingkant']), [RANGE, page('stenen-en-blokken/vellingblokken', 'De vellingkant')], `De vellingkant loopt bij het product rondom; hier zit hij alleen aan de boven- en onderkant. De bron noemt zijn maat niet: 5 mm is aangenomen. De productpagina noemt V120/198 ook in CS20, het assortimentsoverzicht niet.`, 'v100-198-cs12'),
  make('metselblok', ['metselblok', 'masonry block'], ['Kalkzandsteenblok voor verwerking met metselmortel.', 'Calcium silicate block that is laid in masonry mortar.'], BLOCK, [L, B, H, MASS, CS, PER_M2], plain,
    sizes(MASONRY, (b, h) => `M${b}/${three(h)}`, ['metselblok', 'masonry block'], ['metselblokken']), [RANGE, page('stenen-en-blokken/metselblokken', 'De toepassing')], HEAD),
  make('metselsteen', ['metselsteen', 'brick'], ['Kalkzandsteen in steenformaat, voor metselwerk met gewone voegen; ook klamp te verwerken.', 'Calcium silicate brick for masonry with ordinary joints; it can also be laid on its side.'], ['masonry', '21.1', 'IfcBuildingElementPart', STONE, 300], [L, B, H, MASS, CS, PER_M2], solid,
    BRICKS.map(([l, b, h, m, n, [cs], nl, en]) => ({ ...type(`Calduran ${nl} ${l} x ${b} x ${h}`, `Calduran ${en} ${l} x ${b} x ${h}`, { l, b, h, m, cs, n }, [nl, `${l}x${b}x${h}`, 'CS16', 'metselsteen', ...WORDS], nl.toLowerCase()), product: product(nl) })), [RANGE, page('stenen-en-blokken/metselstenen', 'De verwerking als klamp')], 'Druksterkteklasse CS16. Het aantal per m² geldt voor een halfsteens wand van 102 mm.'),
  make('element', ['element', 'element'], ['Groot kalkzandsteenelement dat met een kleine kraan wordt gesteld en gelijmd.', 'Large calcium silicate element, placed with a small crane and glued.'], BLOCK, [L, B, H, MASS, CS, PER_M2], plain,
    sizes(ELEMENTS, (b, h) => `E${b}/${h}`, ['lijmelement', 'element'], ['kalkzandsteenelement', 'elementen']), [RANGE, page('elementensysteem/kalkzandsteen-elementen', 'De verwerking')], `${HEAD} De elementen van 150, 175, 214 en 300 mm zijn op aanvraag ook in CS28 te krijgen. De groef onderin en de twee gaten boven zijn niet getekend; hun maten staan niet in de bron.`, 'e120-538-cs12'),
  make('hoogbouwelement', ['Hoogbouwelement', 'high-rise element'], ['Kalkzandsteenelement met een hoge druksterkte en dichtheid, voor dragende wanden in hogere gebouwen.', 'Calcium silicate element of high strength and density, for bearing walls in taller buildings.'], BLOCK, [L, B, H, MASS, CS, PER_M2], plain,
    sizes(HIGHRISE, (b, h) => `EH${b}/${h}`, ['hoogbouwelement', 'high-rise element'], ['kalkzandsteenelement', 'elementen']), [RANGE, page('elementensysteem/hoogbouwelementen', 'De dichtheid')], `${HEAD} Dichtheid 2200 kg/m³. De dikten 175 en 214 zijn op aanvraag ook in CS44 te krijgen, EH300/648 alleen op aanvraag. De groef onderin en de gaten boven zijn niet getekend.`),
];

// --- Base course -----------------------------------------------------------------------------------
const KIM = [[100, [1, 2, 3, 4, 5, 6]], [120, [2, 2, 4, 5, 6, 7]], [150, [2, 3, 5, 6, 8, 9]], [175, [2, 4, 5, 7, 9, 11]], [214, [3, 4, 7, 9, 11, 13]], [240, [3, 5, 7, 10, 12, 15]], [300, [3, 6, 8, 11, 14, 17]]];
const HEIGHTS = [25, 40, 60, 80, 100, 120];
const low = (article, nl, en, values, words) => ({ ...type(`Calduran ${article}`, `Calduran ${article}`, values, [article, `${values.l}x${values.b}x${values.h}`, nl, en, 'kimlaag', 'kim', ...WORDS], article.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')), product: product(article), ...words });
const KIMS = [
  make('kimblok', ['kimblok', 'base course block'], ['Laag blok voor de onderste laag van een gelijmde wand, waarmee de wand op hoogte en waterpas begint.', 'Low block for the bottom course of a glued wall, so that the wall starts level and at the right height.'], BLOCK, [L, B, H, MASS, CS, PER_M], solid,
    KIM.flatMap(([b, weights]) => weights.map((m, i) => { const l = b === 300 ? 265 : 297; return low(`K${b}/${HEIGHTS[i]}/${l}`, 'kimblok', 'base course block', { l, b, h: HEIGHTS[i], m, cs: 20, n: b === 300 ? 3.73 : 3.33 }); })), [page('stenen-en-blokken/kimblokken', 'De maten, gewichten en aantallen'), RANGE], 'De tabel van de fabrikant geeft CS20; volgens de tekst op de productpagina zijn er ook CS36 en CS44. De gewichten zijn door de fabrikant op hele kilo’s afgerond. De groef onderin en de duimgaten zijn niet getekend.', 'k100-100-297'),
  make('vellingkimblok', ['vellingkimblok', 'chamfered base course block'], ['Kimblok met schuine randen, voor onder vellingblokken in het zicht.', 'Base course block with bevelled edges, for below chamfered blocks in view.'], BLOCK, [L, B, H, CS], bevelled,
    [[100, 437], [120, 297], [150, 297], [150, 437], [214, 297], [214, 437]].flatMap(([b, l]) => [48, 98].map((h) => low(`vellingkimblok ${b}/${h}/${l}`, 'vellingkim', 'chamfered base course block', { l, b, h, cs: 20 }))), [RANGE, page('stenen-en-blokken/vellingblokken', 'De hoogten')], 'De fabrikant noemt de hoogten 48 en 98 en dezelfde lengte als het vellingblok; de lijst van maten is daaruit afgeleid. De vellingkant van 5 mm is aangenomen en zit alleen aan de boven- en onderkant.'),
  make('iso-kim', ['ISO-kim', 'ISO-kim insulating base block'], ['Kimblok dat warmte slecht geleidt, voor de onderste laag op een ongeïsoleerde vloer.', 'Base course block that conducts little heat, for the bottom course on an uninsulated floor.'], BLOCK, [L, B, H, CS], solid,
    [100, 115, 150, 175, 214, 240].flatMap((b) => [113, 150].filter((h) => b !== 214 || h !== 150).map((h) => low(`ISO-kim ${b}/${h}`, 'isokim', 'insulating base block', { l: 297, b, h, cs: 20 }))), [RANGE, page('stenen-en-blokken/iso-kim', 'De warmtegeleiding en de dichtheid')], 'Warmtegeleiding 0,33 W/(m·K), dichtheid circa 1100 kg/m³. De lengte van 297 mm is aangenomen: die staat niet als tekst in de bron.'),
];

// --- Walls: every block and element in half bond ---------------------------------------------------
const run = (name, symbol, nl, en, value, maximum) => size(name, symbol, nl, en, { role: 'instance', default: { number: value }, minimum: 100, maximum });
const wall = (rows, code, [head, bed], [nl, en]) => rows.map(([l, d, h, , n]) => {
  const article = code(d, h, l);
  return { ...type(`Wand ${d}, ${nl} ${article}`, `Wall ${d}, ${en} ${article}`, { d, n }, [article, `wand ${d}`, `${d} mm`, nl, 'binnenblad', 'dragende wand', 'kalkzandsteenwand', ...WORDS], `wand-${article.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`), product: product(article),
    shape: { build: { layers: [{ kind: 'bond', bond: 'stretcher', unit: [l + head, h + bed, head, bed], material: STONE, mortar: 'mortel', thickness: d }] } } };
});
const WALLS = make('wand', ['wand', 'wall'], ['Wand van blokken, stenen of elementen uit het assortiment, in halfsteensverband met de voegen op maat.', 'Wall of blocks, bricks or elements from the range, in half bond with the joints to size.'], ['walls', '21.11', 'IfcWall', STONE, 350],
  [size('d', 'd', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), run('L', 'L', 'Lengte', 'Length', 3000, 12000), run('h', 'h', 'Hoogte', 'Height', 2600, 6000), PER_M2],
  [node('opbouw', 'buildUp', { length: 'L', height: 'h' })],
  [
    wall(GLUED, (b, h) => `L${b}/${three(h)}`, JOINTS.glued, ['lijmblokken', 'glued blocks']), wall(CHAMFERED, (b, h) => `V${b}/${three(h)}`, JOINTS.glued, ['vellingblokken', 'chamfered blocks']),
    wall(MASONRY, (b, h) => `M${b}/${three(h)}`, JOINTS.masonry, ['metselblokken', 'masonry blocks']), wall(BRICKS, (b, h) => BRICKS.find((r) => r[2] === h)[6], JOINTS.brick, ['metselstenen', 'bricks']),
    wall(ELEMENTS, (b, h) => `E${b}/${h}`, JOINTS.glued, ['elementen', 'elements']), wall(HIGHRISE, (b, h) => `EH${b}/${h}`, JOINTS.glued, ['Hoogbouwelementen', 'high-rise elements']),
  ].flat(), [RANGE], 'De voegen volgen uit het aantal stuks per m² dat de fabrikant opgeeft: 3 mm staand en 2 mm liggend bij lijmwerk, 3 en 8 mm bij metselblokken, 10 mm bij metselstenen. De kimlaag, passtukken, vellingkanten en ankers zijn niet getekend. De constructeur bepaalt dikte en druksterkte.', 'wand-e120-538');

// --- Steel parts -------------------------------------------------------------------------------------
const TIE = (material, lod = 300) => ['masonry', '21.1', 'IfcDiscreteAccessory', material, lod];
const SMALL = [size('l', 'l', 'Lengte', 'Length'), size('b', 'b', 'Breedte', 'Width'), size('t', 't', 'Dikte', 'Thickness')];
const one = (nl, en, values, words, id) => ({ ...type(`Calduran ${nl}`, `Calduran ${en}`, values, words, id), product: product(nl) });
const PARTS = [
  make('lijmkoppelstrip', ['lijmkoppelstrip', 'glued connection strip'], ['Dunne roestvaststalen strip in de lijmvoeg, die een aansluitende stabiliteitswand koppelt.', 'Thin stainless steel strip in the glued joint that ties in a stability wall.'], TIE(RVS), SMALL, [box('strip', ['-l / 2', 'l / 2'], ['-b / 2', 'b / 2'], [0, 't'], RVS)],
    [one('lijmkoppelstrip 300 x 22 x 0,75', 'glued connection strip 300 x 22 x 0.75', { l: 300, b: 22, t: 0.75 }, ['koppelstrip', 'wandkoppeling', 'RVS A2'], 'strip-300')], [RANGE], 'RVS A2. Een strip per 650 mm hoogte bij wanden tot en met 150 mm dik, twee bij dikkere wanden. Gaten of ribbels zijn niet getekend.'),
  make('lijmspouwanker', ['lijmspouwanker', 'glued cavity tie'], ['Roestvaststalen spouwanker dat in de lijmvoeg van het binnenblad ligt.', 'Stainless steel cavity tie that lies in the glued joint of the inner leaf.'], TIE(RVS), [SMALL[0], size('d', 'd', 'Diameter', 'Diameter'), size('s1', 's_1', 'Kleinste spouw', 'Smallest cavity'), size('s2', 's_2', 'Grootste spouw', 'Largest cavity')],
    [bars('anker', 'x', 'd', { at: 0, from: '-l / 2', to: 'l / 2' }, RVS)],
    [[280, 4.5, 110], [300, 4.5, 130], [320, 4.5, 150], [340, 6, 170], [360, 6, 190]].map(([l, d, s]) => one(`lijmspouwanker ${l}, spouw ${s}-${s + 20}`, `glued cavity tie ${l}, cavity ${s}-${s + 20}`, { l, d, s1: s, s2: s + 20 }, ['spouwanker', `spouw ${s}`, 'RVS A4', `rond ${d}`], `anker-${l}`)), [RANGE], 'RVS A4. Tot 10 m boven maaiveld vier ankers per m². De platgeslagen einden en de clip voor de isolatie zijn niet getekend.'),
  make('z-anker', ['Z-anker', 'Z tie'], ['Gezet stalen anker om wanden flexibel te koppelen als hun lintvoegen 10 mm verspringen.', 'Folded steel tie for a flexible wall joint where the bed joints are 10 mm apart in height.'], TIE(ZINC), [...SMALL, size('z', 'z', 'Verspringing', 'Offset')],
    [facing('anker', [[['-l / 2', 0], ['t', 0], ['t', 'z'], ['l / 2', 'z'], ['l / 2', 'z + t'], [0, 'z + t'], [0, 't'], ['-l / 2', 't']]], '-b / 2', 'b', ZINC)],
    [one('Z-anker 78 x 11 x 78', 'Z tie 78 x 11 x 78', { l: 156, b: 28, t: 0.7, z: 10.3 }, ['Z-anker', 'wandkoppeling', '28x0,7'], 'z-78')], [RANGE], 'Sendzimir verzinkt, hart op hart hooguit 650 mm.'),
  make('wand-vloeranker', ['wand-vloer koppelanker', 'wall to floor tie'], ['Stalen strip met slobgat die de bovenkant van een niet-dragende wand aan de vloer koppelt en beweging toelaat.', 'Steel strip with a slotted hole that ties the top of a non-bearing wall to the floor and lets it move.'], TIE(ZINC), [SMALL[0], SMALL[1], SMALL[2], size('g', 'g', 'Breedte slobgat', 'Slot width', { minimum: 0 }), size('gl', 'l_g', 'Lengte slobgat', 'Slot length')],
    [facing('strip', [[['-b / 2', 0], ['b / 2', 0], ['b / 2', 'l'], ['-b / 2', 'l']], [['-g / 2', 40], ['-g / 2', '40 + gl'], ['g / 2', '40 + gl'], ['g / 2', 40]]], 0, 't', ZINC)],
    [one('wand-vloer koppelanker 260 x 60 x 6', 'wall to floor tie 260 x 60 x 6', { l: 260, b: 60, t: 6, g: 14, gl: 60 }, ['koppelanker', 'slobgat', 'S235'], 'strip-260')], [RANGE], 'Staal S235, thermisch verzinkt; een koppeling per meter gevel met windbelasting. De maat en plaats van het slobgat zijn aangenomen.'),
  make('dookgatanker', ['dookgat-anker', 'dowel hole tie'], ['Busje dat in het gat van een element valt en aan de vloer erboven wordt gelijmd.', 'Sleeve that fits in the hole of an element and is glued to the floor above.'], TIE(ZINC), [SMALL[0], size('d', 'd', 'Diameter', 'Diameter'), SMALL[2]],
    [node('huls', 'turnUp', { section: [[0, 0], [0, 'd / 2'], ['l', 'd / 2'], ['l', 'd / 2 - t'], ['t', 'd / 2 - t'], ['t', 0]], dx: 0, dy: 0, dz: 0 }, { material: ZINC })],
    [one('dookgat-anker 55 x 33', 'dowel hole tie 55 x 33', { l: 55, d: 33, t: 1.5 }, ['dookgatanker', 'rond 33'], 'huls-55')], [RANGE], 'Elektrolytisch verzinkt, een per element, te verlijmen met MS-polymeer. Dat de huls aan één kant dicht is, is aangenomen.'),
];

export const FAMILIES = [...BLOCKS, ...KIMS, WALLS, ...PARTS];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-calduran.mjs')) writeFamilies(FAMILIES);
