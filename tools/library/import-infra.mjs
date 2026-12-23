// Makes the pavements with their build-up, the kerbs, the cross-sections of roads and the
// walls of sheet piles with capping, waling and grout anchors. Build-ups and road
// cross-sections come from Open Infra; the sizes of stones, kerbs and anchors from the
// suppliers in sources/infra/infra.json. Every component has its NLCS code.
//   node tools/library/import-infra.mjs
import { readFileSync } from 'node:fs';
import { nlcs } from './src/coding.mjs';
import { readFamily } from './src/engine.mjs';
import { B, DATE, H, IFC, NLSFB, T, free, node, size, type, writeFamilies } from './import-library-parts.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const shared = (id) => readFamily(read(`../../library/shared/profiles/${id}/family.ifcx`));
const infra = read('./sources/infra/infra.json');
const source = (key, use) => ({ name: infra.sources[key].name, url: infra.sources[key].url, consulted: infra.sources[key].read, use });
const NL_REASON = 'De NL-SfB geldt voor gebouwen; voor grond-, weg- en waterbouw staat hier de code van NLCS.';
const TERRAIN = NLSFB('Terreinverharding valt onder NL-SfB 90; een opbouw per laag heeft daar geen eigen code.');
const OPEN_INFRA = { name: 'Open Infra, opbouwen en wegprofielen', url: 'https://github.com/OpenAEC-Foundation/Open-Infra', consulted: DATE };
const EXAMPLE = 'De dikten zijn gangbare schattingen en geen dimensionering: bepaal de opbouw per project uit verkeer en ondergrond.';

const [SAND, RUBBLE, ASPHALT, SOIL, PAVER, CLAY] = ['grondstof-zand', 'grondstof-grind', 'grondstof-asfalt', 'grondstof-grond', 'beton-prefab', 'metselwerk-baksteen'];
const sheet = (material, thickness) => ({ kind: 'sheet', material, thickness, ifc: 'IfcCourse' });
const stones = (lay, unit, thickness, material = PAVER) => ({ kind: 'stones', lay, unit, thickness, material });
const total = (layers) => layers.reduce((sum, l) => sum + l.thickness, 0);
/** A build-up as one size: its layers from the top down, its NLCS code and its own colours. */
const laid = (id, nlName, enName, code, layers, aliases = [], colours) => ({
  ...type(nlName, enName, { d: total(layers) }, aliases, id), classification: [nlcs(code)], ...(colours ? { colours } : {}), shape: { build: { lay: 'floor', layers } },
});
const paving = (id, name, text, preview, types, sources, note, material, [length, width] = [1500, 1200]) => ({
  id: `verharding-${id}`, name, text, folder: 'verharding', category: 'paving', material, lod: 350, preview, classification: [IFC('IfcPavement'), TERRAIN],
  parameters: [size('d', 'd', 'Dikte van de opbouw', 'Thickness of the build-up', { ifc: 'Depth' }), { ...free('L', 'L', 'Lengte', 'Length', length, 300), maximum: 4000 }, { ...free('b', 'b', 'Breedte', 'Width', width, 300), maximum: 4000 }],
  nodes: [node('opbouw', 'buildUp', { length: 'L', height: 'b' })], types, sources, note: `${note} ${EXAMPLE}`,
});

// The names of asphalt mixtures are in the layers of NLCS too; the drawing shows one material.
const RED = { [ASPHALT]: [0.55, 0.2, 0.16] };
const BED = (rubble, sand = 300) => [sheet(SAND, 50), ...(rubble ? [sheet(RUBBLE, rubble)] : []), sheet(SAND, sand)];
const asphalt = (courses, rubble, sand) => [...courses.map((t) => sheet(ASPHALT, t)), sheet(RUBBLE, rubble), sheet(SAND, sand)];
const LAYS = [['herringbone', 'keper', 'keperverband', 'herringbone bond under 45°'], ['elbow', 'elleboog', 'elleboogverband', 'herringbone bond under 90°'], ['running', 'halfsteens', 'halfsteensverband', 'stretcher bond'], ['basket', 'blok', 'blokverband', 'basket weave']];
const mm = (sizes) => sizes.join(' x ');

const BSS = 'VH-OPENVERHARDING_BETONSTRAATSTEEN';
const SBS = 'VH-OPENVERHARDING_STRAATBAKSTEEN';
const TILE = 'VH-OPENVERHARDING_TEGEL';
/** A stone in the patterns that close with it. */
const patterns = (f, code, material) => f.sizes.flatMap(([l, w, t, lays]) => LAYS.filter(([lay]) => lays.includes(lay)).map(([lay, key, a, b]) => laid(`${f.id}-${t}-${key}`, `${f.nl} ${mm([l, w, t])}, ${a}`, `${f.en} ${mm([l, w, t])}, ${b}`, code,
  [stones(lay, [l, w, f.joint], t, material), ...BED(f.rubble)], [`${l}x${w}x${t}`, f.nl, a, 'klinkers'])));

export const PAVINGS = [
  paving('asfalt', ['Asfaltverharding', 'Asphalt pavement'], ['Asfalt in lagen op menggranulaat en zand, van fietspad tot autosnelweg.', 'Asphalt courses on mixed granulate and sand, from cycle path to motorway.'], 'gebiedsontsluitingsweg', [
    laid('fietspad-rood', 'Asfalt fietspad, rood', 'Asphalt cycle path, red', 'VH-GESLOTENVERHARDING_ASFALT_ROOD', asphalt([30, 50], 200, 200), ['AC 8 surf rood', 'rood asfalt', 'fietspad'], RED),
    laid('erftoegangsweg', 'Asfalt erftoegangsweg', 'Asphalt access road', 'VH-GESLOTENVERHARDING_ASFALT', asphalt([30, 60], 250, 300), ['AC 11 surf', 'polderweg']),
    laid('stadsstraat', 'Asfalt stadsstraat', 'Asphalt city street', 'VH-GESLOTENVERHARDING_ASFALT', asphalt([40, 60], 250, 300), ['AC 11 surf', 'AC 16 bin']),
    laid('gebiedsontsluitingsweg', 'Asfalt gebiedsontsluitingsweg', 'Asphalt distributor road', 'VH-GESLOTENVERHARDING_ASFALT', asphalt([40, 60, 80], 300, 500), ['AC 11 surf', 'AC 16 bin', 'AC 22 base', 'GOW']),
    laid('autosnelweg-zoab', 'Asfalt autosnelweg met ZOAB', 'Asphalt motorway with porous asphalt', 'VH-GESLOTENVERHARDING_ASFALT_ZOAB', asphalt([50, 80, 120], 250, 1000), ['ZOAB 16', 'AC 22 bin', 'AC 22 base', 'AGRAC']),
  ], [{ ...OPEN_INFRA, use: 'De lagen en hun dikte' }], 'Van boven naar beneden: deklaag, eventueel tussenlaag en onderlaag van asfalt, fundering en zandbed. Alle asfaltlagen zijn met één materiaal getekend; het mengsel staat bij de andere namen. Bij de autosnelweg is de fundering asfaltgranulaatcement.', ASPHALT, [2000, 1200]),
  paving('betonstraatsteen', ['Bestrating van betonstraatsteen', 'Concrete block paving'], ['Betonstraatstenen in keper-, elleboog-, halfsteens- of blokverband op straatlaag, menggranulaat en zand.', 'Concrete paving blocks in four bonds on a laying course, mixed granulate and sand.'], 'keiformaat-80-keper',
    infra.concreteBlocks.flatMap((f) => patterns(f, BSS, PAVER)), [...['kei', 'klinker', 'dik', 'waal', 'groot'].map((k) => source(`blocks-${k}`, 'De maten van de stenen')), { ...OPEN_INFRA, use: 'De lagen en hun dikte' }], 'De voeg en de verdeling van de stenen zijn een voorbeeld; voegvulling, kleur en vellingkant zijn niet getekend.', PAVER),
  paving('straatbaksteen', ['Bestrating van straatbaksteen', 'Clay paver paving'], ['Gebakken klinkers op straatlaag, menggranulaat en zand.', 'Clay pavers on a laying course, mixed granulate and sand.'], infra.clayPavers.preview,
    infra.clayPavers.formats.flatMap((f) => patterns(f, SBS, CLAY)), [source('clay', 'De maten van de stenen'), { ...OPEN_INFRA, use: 'De lagen en hun dikte' }], 'Gebakken stenen verschillen per partij een paar millimeter; de voeg is een voorbeeld en de voegvulling is niet getekend.', CLAY),
  paving('betontegel', ['Bestrating van betontegels', 'Concrete slab paving'], ['Betontegels in halfsteensverband op straatlaag en zand, voor een trottoir.', 'Concrete paving slabs in stretcher bond on a laying course and sand, for a footway.'], 'tegel-300x300x45',
    infra.tiles.map(([l, w, t]) => laid(`tegel-${l}x${w}x${t}`, `Betontegel ${mm([l, w, t])}, halfsteensverband`, `Concrete slab ${mm([l, w, t])}, stretcher bond`, TILE, [stones('running', [l, w, 2], t), ...BED(0, 200)], [`${l}x${w}x${t}`, 'stoeptegel', 'trottoirtegel'])),
    [...['tiles-1', 'tiles-2'].map((k) => source(k, 'De maten van de tegels')), { ...OPEN_INFRA, use: 'De lagen en hun dikte' }], 'De voeg van 2 mm is een aanname; de voegvulling is niet getekend.', PAVER, [1810, 1206]),
  paving('grasbeton', ['Bestrating van grasbetontegels', 'Grass-concrete paving'], ['Betontegels met openingen, gevuld met grond en gras.', 'Concrete slabs with openings, filled with soil and grass.'], infra.grass[0].id,
    infra.grass.map((g) => laid(g.id, `Grasbetontegel ${mm(g.size)}, ${g.open}% open`, `Grass-concrete slab ${mm(g.size)}, ${g.open}% open`, 'VH-HALFVERHARDING_GRASBETONSTEEN', [{ kind: 'grid', unit: [g.size[0], g.size[1], 3], openings: g.openings, opening: g.opening, thickness: g.size[2], material: PAVER, fill: SOIL }, ...BED(200, 200)], [mm(g.size).replaceAll(' ', ''), 'grastegel', 'graskei'])),
    [source('grass', 'De buitenmaten en het open deel van de tegel')], 'De openingen zijn getekend als een vierkant raster met hetzelfde open deel als de tegel.', PAVER, [1830, 1230]),
  paving('halfverharding', ['Halfverharding', 'Semi-paved surface'], ['Grind of gestabiliseerd materiaal op menggranulaat en zand.', 'Gravel or stabilised material on mixed granulate and sand.'], 'grind',
    [laid('grind', 'Halfverharding van grind', 'Gravel surface', 'VH-HALFVERHARDING_GRIND', [sheet(RUBBLE, 100), sheet(RUBBLE, 250), sheet(SAND, 300)], ['grindpad']), laid('zand', 'Onverhard zandpad', 'Unpaved sand track', 'VH-ONVERHARD_ZAND', [sheet(SAND, 300)], ['zandpad'])],
    [{ ...OPEN_INFRA, use: 'De lagen en hun dikte' }], 'Kantopsluiting is niet getekend.', RUBBLE),
];

// Cross-sections of roads, from the middle outwards. Falls in percent; a strip that falls runs down.
const COURSES = {
  'asfalt-gow': asphalt([40, 60, 80], 300, 500), 'asfalt-stad': asphalt([40, 60], 250, 300), 'asfalt-etw': asphalt([30, 60], 250, 300), fietspad: asphalt([30, 50], 200, 200), zoab: asphalt([50, 80, 120], 250, 1000),
  klinkers: [sheet(PAVER, 80), ...BED(250)], parkeren: [sheet(PAVER, 80), ...BED(200)], goot: [sheet(PAVER, 80), ...BED(250)], tegels: [sheet(PAVER, 50), ...BED(0, 200)], berm: [sheet(SOIL, 300)],
};
const strip = (kind, width, fall, courses = kind) => ({ kind, width, fall, layers: COURSES[courses].map(({ material, thickness }) => ({ material, thickness })) });
const kerb = (rise) => ({ kind: 'band', width: 150, kerb: { rise, height: 250, batter: 20, material: PAVER, bed: 'beton', bedThickness: 100 } });
const both = (...strips) => ({ left: strips, right: strips });
const wide = ({ left, right }) => [...left, ...right].reduce((sum, s) => sum + s.width, 0);
const road = (id, nlName, enName, shape, aliases) => ({ ...type(nlName, enName, { b: wide(shape) }, aliases, id), shape: { road: shape } });
const ROADS = {
  id: 'wegprofiel', name: ['Wegprofiel', 'Road cross-section'], text: ['Dwarsprofiel van een weg met rijstroken, goten, banden, trottoirs en bermen.', 'Cross-section of a road with lanes, gutters, kerbs, footways and verges.'],
  folder: 'verharding', category: 'paving', material: ASPHALT, lod: 300, preview: 'woonstraat', classification: [IFC('IfcRoad'), NLSFB(NL_REASON), nlcs('VH-GESLOTENVERHARDING_ASFALT'), nlcs('VH-OPENVERHARDING_BETONSTRAATSTEEN'), nlcs('VH-OPENVERHARDING_TEGEL'), nlcs('VH-KANTOPSLUITING_TROTTOIRBAND_130X150')],
  parameters: [size('b', 'b', 'Breedte', 'Width'), { ...free('L', 'L', 'Lengte', 'Length', 3000, 100), maximum: 100000 }], nodes: [node('weg', 'road', { length: 'L' })],
  types: [
    road('woonstraat', 'Woonstraat 30 km/u', 'Residential street 30 km/h', both(strip('rijstrook', 2500, -2.5, 'klinkers'), strip('parkeerstrook', 2000, -2.5, 'parkeren'), kerb(100), strip('trottoir', 2000, 2, 'tegels')), ['klinkerweg']),
    road('stadsstraat', 'Stadsstraat 50 km/u met fietspad', 'City street 50 km/h with cycle path', { left: [strip('rijstrook', 3000, -2.5, 'asfalt-stad'), strip('goot', 300, -2.5), kerb(120), strip('trottoir', 1800, 2, 'tegels')], right: [strip('rijstrook', 3000, -2.5, 'asfalt-stad'), strip('goot', 300, -2.5), kerb(120), strip('berm', 1500, -2), strip('fietspad', 2000, -2), strip('berm', 1000, -4)] }, ['gebiedsontsluitingsweg binnen de kom']),
    road('polderweg', 'Polderweg 60 km/u', 'Polder road 60 km/h', both(strip('rijstrook', 2500, -2.5, 'asfalt-etw'), strip('berm', 1500, -4)), ['erftoegangsweg']),
    road('weg-2x1', 'Weg 2x1 buiten de bebouwde kom', 'Rural road 2x1', both(strip('rijstrook', 3250, -2.5, 'asfalt-gow'), strip('berm', 1500, -4)), ['gebiedsontsluitingsweg']),
    road('weg-2x2', 'Weg 2x2 met middenberm', 'Dual carriageway with central reserve', both(strip('berm', 2000, 4), strip('rijstrook', 3500, -2.5, 'asfalt-gow'), strip('rijstrook', 3500, -2.5, 'asfalt-gow'), strip('berm', 2500, -4)), ['stroomweg']),
    road('fietspad', 'Vrijliggend fietspad, twee richtingen', 'Separate cycle path, two-way', both(strip('fietspad', 1500, -2), strip('berm', 500, -4)), ['fietspad 3 m']),
  ],
  sources: [{ ...OPEN_INFRA, use: 'De breedten, hellingen en opbouwen' }],
  note: `De breedten zijn een voorbeeld; toets ze aan de ontwerprichtlijn van de wegbeheerder. Sloten en taluds zijn niet getekend. De stenen zijn als één laag getekend. ${EXAMPLE}`,
};

// Kerbs and edgings: a cross-section drawn out along x, its foot at zero.
const KERB = [B, H, { ...free('L', 'L', 'Lengte', 'Length', 1000, 100), maximum: 1000 }];
const along = node('band', 'piece', { x0: 0, length: 'L', model: true }, { profile: 'vorm', material: PAVER });
const kerbs = (id, name, text, k, shape, parameters, extra) => ({
  id, name, text, folder: 'verharding', category: 'paving', material: PAVER, lod: 300, preview: k.preview, classification: [IFC('IfcKerb'), NLSFB(NL_REASON)], parameters: [...parameters, ...KERB.filter((p) => !parameters.some((q) => q.name === p.name))],
  nodes: [node('vorm', 'outline', { loops: shape }), along, node('doorsnede', 'region', { loops: shape }, { material: PAVER })],
  types: k.rows.map((row) => { const { code, aliases = [], ...values } = row; const label = values.bt ? `${values.bt}/${values.b} x ${values.h}` : `${values.b} x ${values.h}`; return { ...type(`${name[0]} ${label}`, `${name[1]} ${label}`, { ...(extra ?? {}), ...values }, [label.replaceAll(' ', ''), ...aliases], label.replaceAll('/', '-').replaceAll(' ', '')), classification: [nlcs(code)] }; }),
  sources: k.sources.map((s) => source(s, 'De maten')), note: k.note,
});
const PLAIN = [['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['-b / 2', 'h']];
// The face towards the road leans back over the height that shows.
const BATTERED = [['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['b / 2 - bt', 'h'], ['-b / 2', 'h - hz']];
const BATTER = [size('bt', 'b_t', 'Breedte boven', 'Width at the top'), size('hz', 'h_z', 'Hoogte van het schuine vlak', 'Height of the battered face')];
export const KERBS = [
  kerbs('opsluitband', ['Opsluitband', 'Edging kerb'], ['Rechte betonband die een verharding opsluit.', 'Straight concrete kerb that holds a pavement in place.'], infra.edging, PLAIN, []),
  kerbs('gazonband', ['Gazonband', 'Lawn edging'], ['Smalle betonband langs gras of een perk.', 'Narrow concrete edging along grass or a border.'], infra.lawn, PLAIN, []),
  kerbs('trottoirband', ['Trottoirband', 'Footway kerb'], ['Betonband tussen rijbaan en trottoir, met een schuin vlak aan de kant van de weg.', 'Concrete kerb between carriageway and footway, with a battered face towards the road.'], infra.footway, BATTERED, BATTER),
  kerbs('rws-band', ['RWS-band', 'RWS kerb'], ['Betonband langs hoofdwegen met een vlak onder 45° aan de kant van de weg.', 'Concrete kerb along main roads with a face under 45° towards the road.'], infra.rws, BATTERED, BATTER),
  kerbs('rijwielpadband', ['Rijwielpadband', 'Cycle path kerb'], ['Smalle betonband met een schuin vlak langs een fietspad.', 'Narrow concrete kerb with a battered face along a cycle path.'], infra.cycle, BATTERED, BATTER),
  kerbs('geleideband', ['Geleideband', 'Guide kerb'], ['Betonband met een flauw schuin vlak, die een wiel terugleidt.', 'Concrete kerb with a gently battered face that guides a wheel back.'], infra.guide, BATTERED, BATTER),
];

// Walls of sheet piles. The outline of the pile is that of the profile in the library.
const PILES = [['damwand-az', 'az-18-700', 'Z'], ['damwand-az', 'az-26-700', 'Z'], ['damwand-az', 'az-36-700n', 'Z'], ['damwand-gu', 'gu-16n', 'U'], ['damwand-pu', 'pu-18', 'U'], ['damwand-pu', 'pu-28', 'U'], ['damwand-larssen', 'tkl-603', 'U'], ['damwand-larssen', 'tkl-605-n', 'U'], ['damwand-hoesch', 'hoesch-1807', 'Z']]
  .map(([family, id, shape]) => { const found = shared(family).types.find((t) => t.id === id); return { id, family, name: found.name, b: found.values.b, hw: found.values.h, shape: { pile: { shape, outline: found.shape.regions[0].loops[0].map(([x, y]) => [x, y]) } } }; });
const unp = (h) => shared('unp').types.find((t) => t.id === `unp-${h}`).values;
const whole = (name, symbol, nlName, enName, value, minimum, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum, maximum, names: T(nlName, enName) });
const slant = { name: 'a', symbol: 'α', kind: 'number', unit: 'deg', role: 'instance', default: { number: 30 }, minimum: 0, maximum: 45, names: T('Hoek van de ankers', 'Angle of the anchors') };
const WALL = [size('b', 'b', 'Breedte van één plank', 'Width of one pile'), size('hw', 'h', 'Hoogte van de wand', 'Height of the wall'), whole('n', 'n', 'Aantal planken', 'Number of piles', 6, 2, 24), free('L', 'L', 'Plankafmeting in de hoogte', 'Pile length', 6000, 1000)];
const CONCRETE = [free('kb', 'b_k', 'Breedte deksloof', 'Width of the capping beam', 800, 200), free('kh', 'h_k', 'Hoogte deksloof', 'Height of the capping beam', 600, 100), free('ki', 'h_i', 'Plank in de deksloof', 'Pile in the capping beam', 300, 50)];
const COVER = [free('kh', 'h_k', 'Hoogte afdekkap', 'Height of the cap', 150, 30), free('kt', 't_k', 'Dikte afdekkap', 'Thickness of the cap', 10, 3)];
const WALING = [size('h', 'h_g', 'Hoogte UNP', 'Channel height'), size('bf', 'b_g', 'Flensbreedte UNP', 'Channel flange width'), size('tw', 't_w', 'Dikte lijf', 'Web thickness'), size('tf', 't_f', 'Dikte flens', 'Flange thickness'), size('r', 'r', 'Afronding', 'Fillet radius'), size('r2', 'r_2', 'Afronding flens', 'Flange edge radius'),
  free('zg', 'z_g', 'Diepte gording onder de bovenkant', 'Depth of the waling below the top', 1500, 300)];
const ANCHOR = [size('da', 'd_a', 'Diameter ankerstaaf', 'Anchor bar diameter'), size('di', 'd_i', 'Gat in de ankerstaaf', 'Bore of the anchor bar', { minimum: 0 }), slant, whole('e', 'n_a', 'Planken per anker', 'Piles per anchor', 2, 1, 12),
  free('lf', 'L_v', 'Vrije ankerlengte', 'Free anchor length', 4000, 500), free('lb', 'L_g', 'Lengte groutlichaam', 'Length of the grout body', 4000, 500), free('dg', 'd_g', 'Diameter groutlichaam', 'Grout body diameter', 200, 60),
  { ...size('s', 's', 'Ruimte tussen de UNP’s', 'Gap between the channels'), role: 'computed' }];
const CAPPED = { count: 'n', width: 'b', height: 'hw', length: 'L' };
const WALED = { walingDepth: 'zg', gap: 's', h: 'h', b: 'bf', tw: 'tw', tf: 'tf', r: 'r', r2: 'r2', slope: 8 };
const ANCHORED = { anchor: 'da', anchorBore: 'di', angle: 'a', every: 'e', free: 'lf', bond: 'lb', grout: 'dg', plate: 's + 120', plateThickness: 30, nut: '1.2 * da' };
// The bar passes between the channels under its angle, with 10 mm to spare on either side.
const GAP = [{ parameter: 's', expression: 'round(da / cos(a) + h * tan(a) + 20)' }];
const profiles = [...new Set(PILES.map((p) => p.family))];
const PILE_SOURCES = profiles.map((id) => { const s = shared(id).provenance.sources[0]; return { ...s, use: `De doorsnede van ${id.replace('damwand-', '').toUpperCase()}` }; });
const wall = (id, name, text, lod, preview, parameters, nodes, types, codes, note, formulas) => ({
  id, name, text, folder: 'grondkering', category: 'sheetpiles', material: 'staal', lod, preview, classification: [IFC('IfcWall'), NLSFB(NL_REASON), ...codes.map(nlcs)], parameters, nodes, types, note, formulas,
  sources: [...PILE_SOURCES, ...(formulas ? [source('anchors', 'De diameters van de ankerstaaf')] : [])],
});
const named = (p, tail, tailEn) => [`Damwand ${p.name}${tail}`, `Sheet pile wall ${p.name}${tailEn}`];
const EXAMPLE_WALL = 'De planklengte, de deksloof, de gording en de ankers met hun groutlichaam zijn een voorbeeld; de constructeur bepaalt ze. De planken liggen in 3D koud in elkaars slot.';
const bars = infra.anchors;
const bar = (name) => { const { d, di } = bars.find((b) => b.name === name); return { da: d, di }; };
const channel = (h) => { const u = unp(h); return { h: u.h, bf: u.b, tw: u.tw, tf: u.tf, r: u.r, r2: u.r2 }; };
const sizesOf = (p) => ({ b: p.b, hw: p.hw });

export const WALLS = [
  wall('damwand-deksloof', ['Damwand met deksloof', 'Sheet pile wall with capping beam'], ['Onverankerde stalen damwand met een deksloof van beton.', 'Cantilever steel sheet pile wall with a concrete capping beam.'], 300, 'az-18-700', [...WALL, ...CONCRETE],
    [node('wand', 'sheetWall', { ...CAPPED, capWidth: 'kb', capHeight: 'kh', capEmbed: 'ki' }, { cap: 'concrete' })],
    PILES.map((p) => ({ ...type(...named(p, ' met deksloof', ' with capping beam'), sizesOf(p), [p.name, p.name.replaceAll(' ', '')], p.id), shape: p.shape })), ['GC-DEKSLOOF_BETON'], `De wapening van de deksloof is niet getekend. ${EXAMPLE_WALL}`),
  wall('damwand-verankerd', ['Damwand met gording en groutankers', 'Sheet pile wall with waling and grout anchors'], ['Verankerde stalen damwand met afdekkap, een gording van twee UNP-profielen en groutankers.', 'Anchored steel sheet pile wall with a cap, a waling of two channels and grout anchors.'], 350, 'az-18-700', [...WALL, ...COVER, ...WALING, ...ANCHOR],
    [node('wand', 'sheetWall', { ...CAPPED, capHeight: 'kh', capThickness: 'kt', ...WALED, ...ANCHORED }, { cap: 'steel' })],
    PILES.map((p) => { const [h, b] = p.hw > 440 ? [300, 'R51N'] : p.hw > 400 ? [240, 'R38N'] : [200, 'R32N']; return { ...type(...named(p, `, 2 UNP ${h}, ankers ${b}`, `, 2 UNP ${h}, anchors ${b}`), { ...sizesOf(p), ...channel(h), ...bar(b) }, [p.name, p.name.replaceAll(' ', ''), `gording 2xUNP${h}`, `groutanker ${b}`], p.id), shape: p.shape }; }),
    ['GC-DEKSLOOF_STAAL', 'GC-GORDING_STAAL', 'GC-VERANKERING_GROUTANKER'], `Verbindingen van de gording met de planken en gaten voor de ankers zijn niet getekend. De ruimte tussen de UNP’s volgt uit de hoek van het anker. ${EXAMPLE_WALL}`, GAP),
];

// The loose parts of an anchored wall.
const LONG = { ...free('L', 'L', 'Lengte', 'Length', 1000, 100), maximum: 20000 };
const loose = (id, name, text, ifc, lod, preview, parameters, nodes, types, sources, note, material, formulas) => ({ id, name, text, folder: 'grondkering', category: 'sheetpiles', material, lod, preview, classification: [IFC(ifc), NLSFB(NL_REASON)], parameters, nodes, types, sources, note, formulas });
const ring = (from, to, inner, outer) => [[from, inner], [to, inner], [to, outer], [from, outer]];
export const PARTS = [
  loose('groutanker-zelfborend', ['Groutanker, zelfborend', 'Self-drilling grout anchor'], ['Holle ankerstaaf met boorkroon, groutlichaam, ankerplaat en moer.', 'Hollow anchor bar with drill bit, grout body, anchor plate and nut.'], 'IfcTendonAnchor', 350, bars[1].name.toLowerCase(),
    [size('da', 'd_a', 'Diameter ankerstaaf', 'Anchor bar diameter'), size('di', 'd_i', 'Gat in de ankerstaaf', 'Bore of the anchor bar'), free('dg', 'd_g', 'Diameter groutlichaam', 'Grout body diameter', 200, 60), free('lf', 'L_v', 'Vrije ankerlengte', 'Free anchor length', 500, 100), free('lb', 'L_g', 'Lengte groutlichaam', 'Length of the grout body', 1000, 100), free('p', 'p', 'Ankerplaat', 'Anchor plate', 200, 60), free('tp', 't_p', 'Dikte ankerplaat', 'Anchor plate thickness', 25, 5)],
    [node('staaf', 'turn', { section: ring('-(tp + 1.2 * da + 60)', 'lf + lb', 'di / 2', 'da / 2') }, { material: 'staal', ifc: 'IfcTendonAnchor' }), node('grout', 'turn', { section: ring('lf', 'lf + lb', 'da / 2', 'dg / 2') }, { material: 'mortel-cement', ifc: 'IfcTendonAnchor' }),
      node('kroon', 'turn', { section: [['lf + lb', 'di / 2'], ['lf + lb + 0.6 * dg', 'di / 2'], ['lf + lb + 0.6 * dg', '0.4 * dg'], ['lf + lb + 0.3 * dg', 'dg / 2'], ['lf + lb', 'dg / 2']] }, { material: 'staal', ifc: 'IfcTendonAnchor' }),
      node('plaat', 'box', { x0: '-tp', x1: 0, y0: '-p / 2', y1: 'p / 2', z0: '-p / 2', z1: 'p / 2' }, { material: 'staal' }), { ...node('moer', 'turn', { section: ring('-(tp + 1.2 * da)', '-tp', 'da / 2', '0.875 * da'), sides: 6 }, { material: 'staal', ifc: 'IfcMechanicalFastener' }) }],
    bars.map((b) => type(`Groutanker ${b.name}, Ø${b.d}/${b.di}`, `Grout anchor ${b.name}, Ø${b.d}/${b.di}`, { da: b.d, di: b.di }, [b.name, `${b.d}/${b.di}`, 'injectieanker', 'zelfborend anker'], b.name.toLowerCase())),
    [source('anchors', 'De diameters van de ankerstaaf')], 'De vorm van moer en boorkroon, de ankerplaat, de lengten en de diameter van het groutlichaam zijn een voorbeeld. De schroefdraad op de staaf is niet getekend.', 'staal'),
];

export const FAMILIES = [...PAVINGS, ROADS, ...KERBS, ...WALLS, ...PARTS];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-infra.mjs')) writeFamilies(FAMILIES);
