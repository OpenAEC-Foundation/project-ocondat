// Makes the components that came out of the other 3BM libraries: piles,
// pads, a basement box, concrete columns and beams, stairs, railings, masonry
// units, fasteners, trims, a lift car and solar panels. Only sizes were read.
//   node tools/library/import-library-parts.mjs
import { writes } from './src/replaced.mjs';
import { movementOf } from './src/movements.mjs';
import { ranged } from './more-sizes.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';
import { nlcsOf } from './src/coding.mjs';
import { kindOf } from './src/classes.mjs';
import { CATNIC } from './layers-openings.mjs';

const root = new URL('../../', import.meta.url);
export const VERSION = '1.0.0';
export const DATE = '2026-12-23';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
const SFB = (code) => ({ system: 'NL-SfB 2005', code, uri: `https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/${code}` });
const NLSFB = (reason) => ({ system: 'NL-SfB 2005', reason });
const nl = (v) => String(v).replace('.', ',');
const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const size = (name, symbol, nlName, enName, more = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nlName, enName), ...more });
/** A size that the source does not give, or that differs per place: it can be changed. */
const free = (name, symbol, nlName, enName, value, minimum = 0.1) => size(name, symbol, nlName, enName, { role: 'instance', default: { number: value }, minimum });
const count = (name, symbol, nlName, enName) => ({ name, symbol, kind: 'integer', unit: '1', role: 'fixed', minimum: 1, names: T(nlName, enName) });
const angle = (name, symbol, nlName, enName, value) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'instance', default: { number: value }, minimum: 1, maximum: 45, names: T(nlName, enName) });
const B = size('b', 'b', 'Breedte', 'Width');
const H = size('h', 'h', 'Hoogte', 'Height');
const L = size('l', 'l', 'Lengte', 'Length');
const D = size('d', 'd', 'Diameter', 'Diameter');
const LONG = (value = 500) => free('L', 'L', 'Lengte', 'Length', value, 10);

// Nodes: a number or a formula, a text, a port of another node, or loops of corners.
const node = (id, type, values = {}, texts = {}) => ({ id, type: `${type}@1`, inputs: [
  ...Object.entries(values).map(([name, v]) => (Array.isArray(v) ? { name, loops: [v.map(([x, y]) => ({ x: String(x), y: String(y) }))] } : { name, expression: String(v) })),
  ...Object.entries(texts).map(([name, v]) => (name === 'profile' ? { name, from: `${v}.profile` } : { name, text: v })),
] });
const box = (id, [x0, x1], [y0, y1], [z0, z1], material) => node(id, 'box', { x0, x1, y0, y1, z0, z1 }, { material });
const section = (corners) => node('doorsnede', 'outline', { loops: corners });
const along = (id, material, length = 'L') => node(id, 'extrude', { length }, { profile: 'doorsnede', material });
const upright = (id, material, length = 'L') => node(id, 'extrudeUp', { length }, { profile: 'doorsnede', material });
const turn = (id, corners, material, ifc, more = {}) => node(id, 'turn', { section: corners, ...more }, { material, ifc });
const hex = (id, x0, k, sw, material) => node(id, 'hexHead', { x0, k, sw }, { material, ifc: 'IfcMechanicalFastener' });
const half = ['b/2', 'h/2'];
/** A rectangle with chamfered corners. */
const chamfered = (v) => { const [x, y] = half; return [[`${v} - ${x}`, `-${y}`], [`${x} - ${v}`, `-${y}`], [x, `${v} - ${y}`], [x, `${y} - ${v}`], [`${x} - ${v}`, y], [`${v} - ${x}`, y], [`-${x}`, `${y} - ${v}`], [`-${x}`, `${v} - ${y}`]]; };

/** One size: the values go with the names; the other names are for searching. */
const type = (nlName, enName, values, aliases = [], id = slug(aliases[0] ?? nlName)) => ({ id, name: nlName, names: T(nlName, enName), aliases, values });
const OURS = (use) => [{ name: '3BM-bibliotheek', consulted: DATE, use }];
const family = (id, name, text, folder, category, ifc, sfb, lod, preview, parameters, nodes, types, use, note, material) => ({
  id, name, text, folder, category, lod, preview, material, classification: [IFC(ifc), typeof sfb === 'string' && /^\d/.test(sfb) ? SFB(sfb) : NLSFB(sfb)], parameters, nodes, types, sources: OURS(use), note,
});
const PLACE = 'Hangt af van de plaats en de toepassing in het gebouw.';

const concrete = (id, nlName, enName, b, h, more = {}, alias = `${b}x${h}`) => type(`${nlName} ${b} x ${h}`, `${enName} ${b} x ${h}`, { b, h, ...more }, [alias, ...(alias === `${b}x${h}` ? [] : [`${b}x${h}`])], id);
const RECT = node('doorsnede', 'rectangle', { b: 'b', h: 'h' });
const ROUND = node('doorsnede', 'circle', { d: 'd' });
const NO_BARS = 'Zonder wapening en betondekking; de constructeur bepaalt beide.';
const XY = [{ ...B, ifc: 'XDim' }, { ...H, ifc: 'YDim' }];

// Piles. The zero of a pile is its cut-off level: what is above it, the pile head, goes
// in a later phase. The length runs from the toe to the top as the pile is made.
const PILE = [free('L', 'L', 'Paallengte', 'Pile length', 3000, 500), free('hs', 'h_s', 'Paalkop boven de afhakhoogte', 'Pile head above the cut-off level', 500, 0)];
const TOE = '(hs - L)';
const standing = (id, profile, z0, length, material, more = {}) => node(id, 'standing', { z0, length }, { profile, material, ...more });
const head = (profile, material, id = 'paalkop') => standing(id, profile, 0, 'hs', material, { demolished: 'cut-off' });
const turnUp = (id, corners, material, ifc) => node(id, 'turnUp', { section: corners }, { material, ...(ifc ? { ifc } : {}) });
const source = (name, url, use) => ({ name, url, consulted: DATE, use });
const HANDBOOK = 'https://kennisbank.crow.nl/public/gastgebruiker/FUNT/Handboek_Funderingen_%E2%80%93_Deel_B/B_4500%C2%A0In_de_grond_gevormde_paalsystemen,_met_avegaar/64421';
const EXAMPLE = 'De paallengte en de lengte van de paalkop zijn een voorbeeld; neem ze over van het palenplan.';
const STRANDS = [count('n', 'n', 'Aantal strengen', 'Number of strands'), size('ds', 'd_s', 'Diameter strengen', 'Strand diameter'),
  free('c', 'c', 'Dekking op de strengen', 'Cover on the strands', 35, 35), free('lk', 'l_k', 'Lengte kopspiraal', 'Length of the head spiral', 400, 400), free('lv', 'l_v', 'Lengte voetspiraal', 'Length of the toe spiral', 200, 200), free('p', 'p', 'Spoed spiralen', 'Pitch of the spirals', 50, 10)];
const prestressed = (shape, wide) => [
  node('streng', 'strands', { width: `${wide} - 2 * c - ds`, count: 'n', d: 'ds', z0: TOE, length: 'L' }, { shape, material: 'staal' }),
  node('kopspiraal', 'spiral', { width: `${wide} - 2 * c`, wire: 4, pitch: 'p', z0: 'hs - lk', length: 'lk' }, { shape, material: 'betonstaal' }),
  node('voetspiraal', 'spiral', { width: `${wide} - 2 * c`, wire: 4, pitch: 'p', z0: TOE, length: 'lv' }, { shape, material: 'betonstaal' }),
];
const BETONHUIS = [source('Betonhuis, Handboek Prefab Beton, hoofdstuk 6', 'https://handboek-prefab-beton.betonhuis.nl/Documenten/PBTO-hoofdstuk-06.pdf', 'De strengen, de dekking en de spiralen in kop en voet'),
  source('Betonhuis, Handboek Prefab Beton, voorgespannen versus traditioneel', 'https://handboek-prefab-beton.betonhuis.nl/algemeen-prefab/online-handboek-prefab-beton/heipalen/heipalen-in-soorten-en-maten/voorgespannen-versus-traditioneel--2-', 'De gangbare voorspanning van 3 tot 5 N/mm²')];
const STRANDED = 'De strengen zijn van FeP 1860, met minstens 35 mm dekking; de kopspiraal is minstens 400 mm lang en de voetspiraal minstens 200 mm.';
const DRIVEN = [
  family('heipaal-vierkant', ['Prefab heipaal, vierkant', 'Precast driven pile, square'], ['Vierkante betonnen heipaal met een paalkop die op de afhakhoogte wordt gesneld.', 'Square concrete driven pile with a head that is cut off at the cut-off level.'], '17-paalfundering', 'foundations', 'IfcPile', '17.21', 350, '300x300',
    [{ ...B, ifc: 'XDim' }, ...STRANDS.slice(0, 2), ...PILE, ...STRANDS.slice(2)], [node('doorsnede', 'rectangle', { b: 'b', h: 'b' }), standing('paal', 'doorsnede', TOE, 'L - hs', 'beton-prefab'), head('doorsnede', 'beton-prefab'), ...prestressed('square', 'b')],
    [[180, 4], [220, 4], [250, 6], [290, 6], [300, 6], [320, 8], [350, 8], [400, 12], [450, 12], [500, 16]].map(([b, n]) => type(`Heipaal ${b} x ${b}`, `Driven pile ${b} x ${b}`, { b, n, ds: 9.3 }, [`${b}x${b}`, `paal ${b}`])), 'De schachtmaten 300, 400 en 500', `${STRANDED} De bron noemt 6 strengen van 9,3 mm in paal 250 en een andere bron 8 in paal 350. De andere aantallen zijn een aanname die uitkomt op ongeveer 3 tot 5 N/mm² voorspanning, bij paal 180 meer. De fabrikant bepaalt het aantal strengen en de spoed. ${EXAMPLE}`, 'beton-prefab'),
  family('heipaal-rond', ['Prefab heipaal, rond', 'Precast driven pile, round'], ['Ronde betonnen heipaal met een paalkop die op de afhakhoogte wordt gesneld.', 'Round concrete driven pile with a head that is cut off at the cut-off level.'], '17-paalfundering', 'foundations', 'IfcPile', '17.21', 350, 'd300',
    [D, ...STRANDS.slice(0, 2), ...PILE, ...STRANDS.slice(2)], [ROUND, standing('paal', 'doorsnede', TOE, 'L - hs', 'beton-prefab'), head('doorsnede', 'beton-prefab'), ...prestressed('round', 'd')],
    [[300, 6], [400, 8], [500, 12]].map(([d, n]) => type(`Heipaal rond ${d}`, `Driven pile round ${d}`, { d, n, ds: 9.3 }, [`Ø${d}`, `paal rond ${d}`], `d${d}`)), 'De schachtmaten', `${STRANDED} De eisen gelden in de bron voor een vierkante paal; het aantal strengen in een ronde paal is een aanname. De fabrikant bepaalt het aantal strengen en de spoed. ${EXAMPLE}`, 'beton-prefab'),
];
DRIVEN[1].sources.push(...BETONHUIS);
DRIVEN[0].sources.push(...BETONHUIS, source('Cement, toetsing bestaande voorgespannen betonpalen', 'https://cementonline.nl/toetsing-bestaande-voorgespannen-betonpalen', 'De strengen van paal 350'),
  source('Open Geotechniek Studio, standard-sizes.ts', 'https://github.com/OpenAEC-Foundation/open-geotechniek-studio', 'De reeks vierkante schachtmaten van 180 tot 450'));

const WALL = (value) => free('t', 't', 'Wanddikte buis', 'Tube wall', value, 2);
const PLATE = free('tv', 't_v', 'Dikte voetplaat', 'Foot plate thickness', 20, 5);
const CAGE = (hoops, below) => [free('c', 'c', 'Dekking op de korf', 'Cover on the cage', 40, 10), free('lk', 'l_k', 'Korf onder de afhakhoogte', 'Cage below the cut-off level', below, 200), free('ls', 'l_s', 'Stekken boven de afhakhoogte', 'Starter bars above the cut-off level', 400, 0), free('hb', 's', 'Afstand beugels, hooguit', 'Hoop spacing, at most', hoops, 50)];
const BARS = [count('n', 'n', 'Aantal staven', 'Number of bars'), size('ds', 'd_s', 'Diameter staven', 'Bar diameter')];
const cage = (d) => node('korf', 'cage', { d: `${d} - 2 * c`, count: 'n', bar: 'ds', hoop: 6, step: 'hb', z0: '-lk', length: 'lk + ls', hooped: 'lk' }, { material: 'betonstaal-b500' });
const TUBE = node('buisprofiel', 'circleHollow', { d: 'd', t: 't' });
const TUBE_HEAD = node('kopprofiel', 'circleHollow', { d: 'd', t: 't' });
const disc = (id, d) => node(id, 'circle', { d });
const DRILLED = [
  family('stalen-buispaal-voetplaat', ['Stalen buispaal met voetplaat', 'Steel tube pile with foot plate'], ['Gesloten stalen buis met een gelaste voetplaat, inwendig geheid en daarna gevuld met beton.', 'Closed steel tube with a welded foot plate, driven from inside and then filled with concrete.'], '17-paalfundering', 'foundations', 'IfcPile', '17.21', 400, 'd219',
    [D, size('dv', 'd_v', 'Diameter voetplaat', 'Foot plate diameter'), ...PILE, WALL(6.3), PLATE, ...BARS, ...CAGE(250, 1000)],
    [disc('voet', 'dv'), standing('voetplaat', 'voet', TOE, 'tv', 'staal-s235', { ifc: 'IfcPlate' }), TUBE, standing('buis', 'buisprofiel', `${TOE} + tv`, 'L - hs - tv', 'staal-s235'),
      turnUp('las', [[`${TOE} + tv`, 'd/2'], [`${TOE} + tv`, 'd/2 + 0.4 * (dv - d)'], [`${TOE} + tv + 0.4 * (dv - d)`, 'd/2']], 'staal-s235', 'IfcFastener'),
      disc('vulling', 'd - 2 * t'), standing('beton', 'vulling', `${TOE} + tv`, 'L - hs - tv', 'beton-c20-25'), cage('d - 2 * t'), TUBE_HEAD, head('kopprofiel', 'staal-s235')],
    [[168, 180], [219, 231], [273, 285], [324, 336], [356, 368], [406, 418], [457, 469], [508, 520]].map(([d, dv]) => type(`Stalen buispaal ${d}, voetplaat ${dv}`, `Steel tube pile ${d}, foot plate ${dv}`, { d, dv, n: 4, ds: 12 }, [`Ø${d}`, `buispaal ${d}`, `Ø${d}/${dv}`], `d${d}`)), '', `De wand van 6,3 mm ligt binnen de 4,5 tot 10 mm van de bron. De dikte van de voetplaat, de las en de kopwapening zijn een voorbeeld; de constructeur bepaalt ze. Lassen tussen de buisdelen en de grindprop zijn niet getekend. ${EXAMPLE}`, 'staal-s235'),
  family('stalen-buispaal-schroefpunt', ['Stalen buispaal met schroefpunt', 'Steel tube pile with screw tip'], ['Gesloten stalen buis met een schroefblad aan de punt, trillingsvrij in de grond gedraaid en daarna gevuld met beton.', 'Closed steel tube with a screw blade at its tip, turned into the ground without vibration and then filled with concrete.'], '17-paalfundering', 'foundations', 'IfcPile', '17.12', 400, 'd219',
    [D, ...PILE, WALL(8), PLATE, free('hp', 'h_p', 'Hoogte punt', 'Tip height', 100, 10), free('bb', 'b_b', 'Breedte schroefblad', 'Blade width', 60, 10), free('tb', 't_b', 'Dikte schroefblad', 'Blade thickness', 12, 3), free('p', 'p', 'Spoed', 'Pitch', 150, 20), { ...free('w', 'w', 'Aantal windingen', 'Number of turns', 3, 0.25), kind: 'number', unit: '1' }, ...BARS, ...CAGE(250, 1000)],
    [turnUp('punt', [[TOE, 0], [`${TOE} + hp`, 0], [`${TOE} + hp`, 'd/2']], 'staal-s235'), disc('voet', 'd'), standing('voetplaat', 'voet', `${TOE} + hp`, 'tv', 'staal-s235', { ifc: 'IfcPlate' }),
      TUBE, standing('buis', 'buisprofiel', `${TOE} + hp + tv`, 'L - hs - hp - tv', 'staal-s235'),
      node('schroefblad', 'blade', { r0: 'd/2', r1: 'd/2 + bb', t: 'tb', pitch: 'p', turns: 'w', count: 1, z0: `${TOE} + hp` }, { material: 'staal-s235' }),
      disc('vulling', 'd - 2 * t'), standing('beton', 'vulling', `${TOE} + hp + tv`, 'L - hs - hp - tv', 'beton-c20-25'), cage('d - 2 * t'), TUBE_HEAD, head('kopprofiel', 'staal-s235')],
    [139, 168, 219, 273, 323].map((d) => type(`Stalen buispaal ${d} met schroefpunt`, `Steel tube pile ${d} with screw tip`, { d, n: 4, ds: d < 150 ? 10 : 12 }, [`Ø${d}`, `schroefbuispaal ${d}`, `casing draaipaal ${d}`], `d${d}`)), '', `De bron noemt wanden van 6,3, 8 en 10 mm, een dichte voetplaat en één lang schroefblad, maar geen maten van punt en blad. Die en de wapening zijn een voorbeeld; vraag ze na bij de leverancier. ${EXAMPLE}`, 'staal-s235'),
  family('mortelschroefpaal', ['Mortelschroefpaal', 'Auger pile'], ['Paal die met een avegaar in de grond wordt gevormd: mortel met een wapeningskorf in de kop.', 'Pile formed in the ground with an auger: mortar with a reinforcement cage in its head.'], '17-paalfundering', 'foundations', 'IfcPile', '17.12', 400, 'd400',
    [D, ...PILE, ...BARS, ...CAGE(500, 2000)],
    [ROUND, standing('paal', 'doorsnede', TOE, 'L - hs', 'beton-c20-25'), cage('d'), disc('kopdoorsnede', 'd'), head('kopdoorsnede', 'beton-c20-25')],
    [300, 350, 400, 450, 500, 550, 600, 650].map((d) => type(`Mortelschroefpaal ${d}`, `Auger pile ${d}`, { d, n: d < 500 ? 4 : 5, ds: d < 500 ? 12 : 16 }, [`Ø${d}`, `avegaarpaal ${d}`, `CFA ${d}`], `d${d}`)), '', `De bronnen noemen korven van 4 staven 12 mm tot 5 staven 16 mm, beugels van minstens 6 mm op hooguit 1 m en een korf van hooguit 5 m. Welke korf bij welke paal hoort, de dekking en de korflengte zijn een voorbeeld. De constructeur bepaalt de wapening. ${EXAMPLE}`, 'beton-c20-25'),
  family('schroefinjectiepaal', ['Schroefinjectiepaal', 'Screw injection pile'], ['Stalen buis met schroefbladen aan de punt en een schacht van grout eromheen.', 'Steel tube with screw blades at its tip and a grout shaft around it.'], '17-paalfundering', 'foundations', 'IfcPile', '17.12', 400, '168-250-500',
    [size('d', 'd', 'Diameter buis', 'Tube diameter'), size('dg', 'd_g', 'Diameter groutschacht', 'Grout shaft diameter'), size('dp', 'd_p', 'Diameter paalvoet', 'Pile foot diameter'), ...PILE, WALL(8), free('hp', 'h_p', 'Hoogte punt', 'Tip height', 150, 10), free('tb', 't_b', 'Dikte schroefbladen', 'Blade thickness', 12, 3), free('p', 'p', 'Spoed', 'Pitch', 160, 20)],
    [turnUp('punt', [[TOE, 0], [`${TOE} + hp`, 0], [`${TOE} + hp`, 'd/2']], 'staal-s355'), TUBE, standing('buis', 'buisprofiel', `${TOE} + hp`, 'L - hs - hp', 'staal-s355'),
      node('schroefblad', 'blade', { r0: 'd/2', r1: 'dp/2', t: 'tb', pitch: 'p', turns: 0.5, count: 2, z0: `${TOE} + hp` }, { material: 'staal-s355' }),
      node('schil', 'circleHollow', { d: 'dg', t: '(dg - d) / 2' }), standing('groutschacht', 'schil', `${TOE} + hp + p/2 + tb`, 'L - hs - hp - p/2 - tb', 'mortel'),
      disc('vulling', 'd - 2 * t'), standing('groutkern', 'vulling', `${TOE} + hp`, 'L - hs - hp', 'mortel'), TUBE_HEAD, head('kopprofiel', 'staal-s355')],
    [[89, 160, 250], [114, 180, 350], [140, 220, 400], [168, 250, 500], [219, 300, 600], [273, 350, 650]].map(([d, dg, dp]) => type(`Schroefinjectiepaal ${d}/${dg}/${dp}`, `Screw injection pile ${d}/${dg}/${dp}`, { d, dg, dp }, [`Ø${d}`, `SI-paal ${d}`, `${d}/${dg}/${dp}`], `${d}-${dg}-${dp}`)), '', `De combinaties van buis, schacht en voet zijn voorbeelden van de bron. Wanden zijn 6,3, 8 of 10 mm; bij buis 89 is 10 mm gebruikelijk. De maten van punt en bladen zijn aangenomen, en koppelingen en groutgaten zijn niet getekend. ${EXAMPLE}`, 'staal-s355'),
];
const KAAIJ = 'Kaaij Funderingstechniek';
Object.assign(DRILLED[0], { sources: [source('De Waal, stalen buispaal inwendig geheid', 'https://www.dewaalpaal.nl/media/2168/stalen-buispaal-inwendig-geheid-2019-hr.pdf', 'De diameters van buis en voetplaat en de wanddikte')] });
Object.assign(DRILLED[1], { sources: [source(KAAIJ, 'https://www.kaaijfunderingstechniek.nl/casing-draaipalen', 'De buisdiameters, de wanddikten en de opbouw van de punt')] });
Object.assign(DRILLED[2], { sources: [source('Kuipers Lemmer', 'https://www.kuiperslemmer.nl/producten/mortelschroefpalen', 'De paaldiameters, de betonklasse en de grootste korflengte'), source('CROW, Handboek Funderingen, deel B 4500', HANDBOOK, 'De staven en beugels van de korf')] });
Object.assign(DRILLED[3], { sources: [source('Walinco', 'https://walinco.nl/nl/schroefinjectiepaal.html', 'De diameters van buis, schacht en voet, en de twee halve schroefbladen'), source(KAAIJ, 'https://www.kaaijfunderingstechniek.nl/schroefinjectiepalen', 'De wanddikten')] });
const PILES = [...DRIVEN, ...DRILLED];

// The standard basements of one maker, sizes over the outside, as its brochure tabulates them.
const MOMBARG = JSON.parse(readFileSync(new URL('tools/library/sources/mombarg/basements.json', root), 'utf8'));
const KIND = { 120: ['licht', 'light'], 160: ['zwaar', 'heavy'] };
const basements = (id, name, text, preview, chosen, note) => ({
  ...family(id, name, text, '16-fundering', 'foundations', 'IfcElementAssembly', PLACE, 200, preview,
    [L, B, H, size('tw', 't_w', 'Wanddikte', 'Wall thickness'), size('tv', 't_v', 'Vloerdikte', 'Floor thickness'),
      { name: 'm', symbol: 'm', kind: 'number', unit: 'kg', role: 'fixed', names: T('Massa', 'Mass') }, { name: 'V', symbol: 'V', kind: 'number', unit: 'm3', role: 'fixed', names: T('Inhoud', 'Volume inside') }],
    [box('vloer', [0, 'l'], ['-b/2', 'b/2'], [0, 'tv'], 'beton-prefab'), box('voor', [0, 'l'], ['-b/2', 'tw - b/2'], ['tv', 'h'], 'beton-prefab'), box('achter', [0, 'l'], ['b/2 - tw', 'b/2'], ['tv', 'h'], 'beton-prefab'), box('links', [0, 'tw'], ['tw - b/2', 'b/2 - tw'], ['tv', 'h'], 'beton-prefab'), box('rechts', ['l - tw', 'l'], ['tw - b/2', 'b/2 - tw'], ['tv', 'h'], 'beton-prefab')],
    MOMBARG.sizes.filter(chosen).map(([l, b, h, tw, tv, m, V]) => {
      const cm = [l, b, h].map((x) => x / 10);
      const [nlKind, enKind] = b > 4000 ? ['', ''] : KIND[tw];
      return type(`Kelder ${cm.join(' x ')} cm${nlKind && `, ${nlKind}`}`, `Basement ${cm.join(' x ')} cm${enKind && `, ${enKind}`}`, { l, b, h, tw, tv, m, V }, [cm.join('x'), `${l}x${b}x${h}`, `Mombarg ${cm.join('x')}`]);
    }), 'x', `De maten zijn buitenwerks en gelden zonder dek. ${note} De massa en de inhoud komen uit de brochure. Sparingen, oplegnokken, stekken en wapening zijn niet getekend. Vraag de fabrikant naar de actuele reeks.`, 'beton-prefab'),
  sources: [{ name: 'Mombarg Beton, Brochure prefab kelder aannemer, mei 2025', url: MOMBARG.url, consulted: MOMBARG.consulted, use: 'De maten, de wand- en vloerdikte, de massa en de inhoud' }],
});
const BASEMENTS = [
  basements('kelder-mombarg-licht', ['Prefab kelder Mombarg, licht', 'Precast basement Mombarg, light'], ['Betonnen kelder uit één stuk met wanden van 12 cm en een vloer van 16 cm.', 'Concrete basement in one piece with walls of 12 cm and a floor of 16 cm.'], '600x300x246', ([, b, , tw]) => b < 4000 && tw === 120, 'De maat 680 x 260 x 246 ontbreekt in de brochure; daar staat de regel erboven dubbel.'),
  basements('kelder-mombarg-zwaar', ['Prefab kelder Mombarg, zwaar', 'Precast basement Mombarg, heavy'], ['Betonnen kelder uit één stuk met wanden van 16 cm en een vloer van 20 cm.', 'Concrete basement in one piece with walls of 16 cm and a floor of 20 cm.'], '600x300x250', ([, b, , tw]) => b < 4000 && tw === 160, 'Deze reeks is bedoeld voor een kelder die deel is van de fundering.'),
  basements('kelder-mombarg-breed', ['Prefab kelder Mombarg, breed', 'Precast basement Mombarg, wide'], ['Betonnen kelder van 444 of 500 cm breed.', 'Concrete basement 444 or 500 cm wide.'], '900x500x250', ([, b]) => b > 4000, 'Bij 1100 x 500 x 272 noemt de brochure de massa en inhoud van een andere maat; die zijn hier berekend. Van de grotere maten van 444 breed is de inhoud in de brochure tot 2 % groter dan uit de wanddikte volgt.'),
];

const FOUNDATIONS = [
  ...BASEMENTS,
  ...PILES,
  family('poer-opstorting', ['Poer op staal met opstorting', 'Pad foundation with pedestal'], ['Vierkante funderingsplaat met een opstorting onder de kolom.', 'Square foundation pad with a pedestal below the column.'], '16-fundering', 'foundations', 'IfcFooting', '16.13', 200, '1200x1200x200',
    [B, H, size('bo', 'b_o', 'Breedte opstorting', 'Width of the pedestal'), size('ho', 'h_o', 'Hoogte opstorting', 'Height of the pedestal')],
    [box('plaat', ['-b/2', 'b/2'], ['-b/2', 'b/2'], [0, 'h'], 'beton'), node('opstorting', 'frustum', { b0: 'bo', d0: 'bo', b1: 'bo', d1: 'bo', z0: 'h', z1: 'h + ho' }, { material: 'beton' })],
    Array.from({ length: 12 }, (_, i) => 900 + i * 100).map((b) => type(`Poer ${b} x ${b} x 200`, `Pad ${b} x ${b} x 200`, { b, h: 200, bo: 300, ho: 500 }, [`${b}x${b}x200`, `poer ${b}`])), 'De maten van plaat en opstorting', NO_BARS, 'beton'),
  family('poer-trapezium', ['Trapeziumpoer', 'Tapered pad foundation'], ['Poer die naar boven smaller wordt.', 'Pad foundation that gets narrower to the top.'], '16-fundering', 'foundations', 'IfcFooting', '16.13', 200, '500-250-650',
    [size('b', 'b', 'Breedte onderzijde', 'Width at the bottom'), size('bt', 'b_t', 'Breedte bovenzijde', 'Width at the top'), H],
    [node('poer', 'frustum', { b0: 'b', d0: 'b', b1: 'bt', d1: 'bt', z0: 0, z1: 'h' }, { material: 'beton' })],
    [[280, 200, 450], [425, 300, 500], [500, 200, 600], [500, 250, 650], [525, 350, 800], [700, 300, 825], [800, 600, 1250], [1000, 800, 1250]].map(([b, bt, h]) => type(`Trapeziumpoer ${b}/${bt} x ${h}`, `Tapered pad ${b}/${bt} x ${h}`, { b, bt, h }, [`${b}/${bt}x${h}`], `${b}-${bt}-${h}`)), 'De maten onder, boven en in de hoogte', NO_BARS, 'beton'),
];

const ledge = [size('h1', 'h_1', 'Hoogte oplegrand', 'Height of the ledge'), size('o', 'o', 'Breedte oplegrand', 'Width of the ledge')];
const STRUCTURE = [
  family('kolom-beton', ['Betonkolom', 'Concrete column'], ['Vierkante en rechthoekige kolom van gestort beton.', 'Square and rectangular column of cast concrete.'], '28-draagconstructie', 'columns', 'IfcColumn', '28.11', 200, '300x300', [...XY, LONG()], [RECT, upright('kolom', 'beton')],
    [[300, 300], [300, 450], [400, 700], [450, 450], [450, 600], [600, 600], [600, 750], [750, 700], [750, 750]].map(([b, h]) => concrete(`${b}x${h}`, 'Betonkolom', 'Concrete column', b, h)), 'De gebruikte maten', NO_BARS, 'beton'),
  family('kolom-beton-rond', ['Betonkolom, rond', 'Concrete column, round'], ['Ronde kolom van gestort beton.', 'Round column of cast concrete.'], '28-draagconstructie', 'columns', 'IfcColumn', '28.11', 200, 'd300', [D, LONG()], [ROUND, upright('kolom', 'beton')],
    [200, 250, 300, 350, 400, 450, 500, 550, 600, 750].map((d) => type(`Betonkolom rond ${d}`, `Concrete column round ${d}`, { d }, [`Ø${d}`, `kolom ${d}`], `d${d}`)), 'De gebruikte diameters', NO_BARS, 'beton'),
  family('kolom-beton-prefab', ['Betonkolom, prefab', 'Concrete column, precast'], ['Vierkante prefab kolom met vellingkanten.', 'Square precast column with chamfered edges.'], '28-draagconstructie', 'columns', 'IfcColumn', '28.11', 200, '300x300', [...XY, size('v', 'v', 'Vellingkant', 'Chamfer'), LONG()], [section(chamfered('v')), upright('kolom', 'beton-prefab')],
    [[300, 25], [450, 25], [600, 40]].map(([b, v]) => concrete(`${b}x${b}`, 'Prefab betonkolom', 'Precast concrete column', b, b, { v })), 'De maten en de vellingkanten', `${NO_BARS} Consoles en gaines horen er niet bij.`, 'beton-prefab'),
  family('balk-beton', ['Betonbalk', 'Concrete beam'], ['Rechthoekige balk van gestort beton.', 'Rectangular beam of cast concrete.'], '28-draagconstructie', 'beams', 'IfcBeam', '28.11', 200, '300x600', [...XY, LONG()], [RECT, along('balk', 'beton')],
    [[300, 600], [400, 400], [400, 800]].map(([b, h]) => concrete(`${b}x${h}`, 'Betonbalk', 'Concrete beam', b, h)), 'De gebruikte maten', NO_BARS, 'beton'),
  family('ligger-beton-l', ['Betonligger met oplegrand', 'Concrete beam with a ledge'], ['Prefab ligger met aan één zijde een rand voor de vloer.', 'Precast beam with a ledge for the floor on one side.'], '28-draagconstructie', 'beams', 'IfcBeam', '28.11', 200, '450x600', [...XY, ...ledge, LONG()],
    [section([['-b/2', '-h/2'], ['b/2', '-h/2'], ['b/2', 'h1 - h/2'], ['b/2 - o', 'h1 - h/2'], ['b/2 - o', 'h/2'], ['-b/2', 'h/2']]), along('ligger', 'beton-prefab')],
    [[450, 500, 300], [450, 600, 300], [450, 1200, 800]].map(([b, h, h1]) => concrete(`${b}x${h}`, 'L-ligger', 'L-beam', b, h, { h1, o: 150 }, `${b} LB ${h}`)), 'De maten van ligger en oplegrand', NO_BARS, 'beton-prefab'),
  family('ligger-beton-t', ['Betonligger, omgekeerde T', 'Concrete beam, inverted T'], ['Prefab ligger met aan twee zijden een rand voor de vloer.', 'Precast beam with a ledge for the floor on both sides.'], '28-draagconstructie', 'beams', 'IfcBeam', '28.11', 200, '600x700', [...XY, ...ledge, LONG()],
    [section([['-b/2', '-h/2'], ['b/2', '-h/2'], ['b/2', 'h1 - h/2'], ['b/2 - o', 'h1 - h/2'], ['b/2 - o', 'h/2'], ['o - b/2', 'h/2'], ['o - b/2', 'h1 - h/2'], ['-b/2', 'h1 - h/2']]), along('ligger', 'beton-prefab')],
    [[600, 500, 300], [600, 700, 400], [600, 1200, 800]].map(([b, h, h1]) => concrete(`${b}x${h}`, 'Omgekeerde T-ligger', 'Inverted T-beam', b, h, { h1, o: 150 }, `${b} IT ${h}`)), 'De maten van ligger en oplegrand', NO_BARS, 'beton-prefab'),
  family('stapelblok', ['Stapelblok, beton', 'Stacking block, concrete'], ['Zwaar betonblok voor keerwanden en opslagvakken.', 'Heavy concrete block for retaining walls and storage bays.'], '28-prefab-beton', 'precast', 'IfcBuildingElementPart', PLACE, 200, '1600x800x500', [L, B, H, size('v', 'v', 'Vellingkant', 'Chamfer')], [section(chamfered('v')), along('blok', 'beton-prefab', 'l')],
    [800, 1600].map((l) => type(`Stapelblok ${l} x 800 x 500`, `Stacking block ${l} x 800 x 500`, { l, b: 800, h: 500, v: 15 }, [`${l}x800x500`, 'legoblok', 'megablok'])), 'De maten en de vellingkant', 'De nokken aan de bovenzijde en de vellingkanten aan de kopse zijden zijn niet getekend.', 'beton-prefab'),
  family('betontegel', ['Betontegel', 'Concrete paving tile'], ['Tegel voor bestrating en dakterras.', 'Tile for paving and roof terraces.'], '28-prefab-beton', 'precast', 'IfcPavement', '90.40', 200, '300x300x50', [L, B, H], [box('tegel', [0, 'l'], ['-b/2', 'b/2'], [0, 'h'], 'beton-prefab')],
    [type('Betontegel 300 x 300 x 50', 'Concrete paving tile 300 x 300 x 50', { l: 300, b: 300, h: 50 }, ['300x300x50', '30x30x5'])], 'De maten', 'De vellingkant is niet getekend.', 'beton-prefab'),
  family('damwand-hout', ['Houten damwandplank', 'Timber sheet pile'], ['Plank voor een lichte grondkering of beschoeiing.', 'Board for a light retaining wall or bank protection.'], '16-fundering', 'sheetpiles', 'IfcPile', PLACE, 200, '182x40', [size('b', 'b', 'Breedte', 'Width', { ifc: 'XDim' }), size('h', 't', 'Dikte', 'Thickness', { ifc: 'YDim' }), LONG()], [RECT, upright('plank', 'hout')],
    [type('Damwandplank 40 x 182', 'Timber sheet pile 40 x 182', { b: 182, h: 40 }, ['40x182', 'beschoeiing'], '182x40')], 'De maten; de plank is er 4000 mm lang', 'De bron noemt de houtsoort niet. Messing, groef en punt zijn niet getekend.', 'hout'),
];

const flights = [[9, 166.7, 240], [8, 187.5, 220], [10, 185, 250], [9, 188, 233], [17, 188, 233]];
const railing = (id, name, text, parameters, nodes, types, preview, use, note) => family(id, name, text, '34-balustrades', 'stairs', 'IfcRailing', '34.12', 200, preview, parameters, nodes, types, use, `${note} Toets hoogte, openingen en sterkte aan de bouwregels.`);
const STAIRS = [
  family('betontrap', ['Betontrap, rechte steek', 'Concrete stair, straight flight'], ['Prefab steektrap met een neus die op het bordes ligt.', 'Precast straight flight with a nib that rests on the landing.'], '24-trappen', 'stairs', 'IfcStairFlight', '24.11', 200, '9x166-7x240',
    [count('n', 'n', 'Aantal optreden', 'Number of risers'), size('op', 'o', 'Optrede', 'Riser'), size('aan', 'a', 'Aantrede', 'Going'), B, free('t', 't', 'Dikte trapplaat', 'Slab thickness', 150, 80), size('nd', 'b_n', 'Diepte neus', 'Nib depth'), size('nh', 'h_n', 'Hoogte neus', 'Nib height')],
    [node('doorsnede', 'flight', { count: 'n', riser: 'op', going: 'aan', t: 't', nibDepth: 'nd', nibHeight: 'nh' }), along('trap', 'beton-prefab', 'b')],
    flights.map(([n, op, aan]) => type(`Betontrap ${n} x ${nl(op)} / ${aan}`, `Concrete stair ${n} x ${op} / ${aan}`, { n, op, aan, b: 1200, nd: 100, nh: 100 }, [`${n}x${op}x${aan}`, `optrede ${nl(op)} aantrede ${aan}`])), 'Optrede, aantrede, breedte en neus', 'De dikte van de trapplaat is een voorbeeld. De bovenste trede ligt gelijk met het bordes. Wel, schrobrand en leuning zijn niet getekend. Toets de maten aan de bouwregels.', 'beton-prefab'),
  family('bordes-beton', ['Bordes, beton', 'Landing, concrete'], ['Prefab bordes met een sponning voor de neus van de trap.', 'Precast landing with a rebate for the nib of the stair.'], '24-trappen', 'stairs', 'IfcSlab', '24.15', 200, '2500x1200x200', [L, B, H, size('s', 's', 'Sponning', 'Rebate')],
    [section([['-b/2', 0], ['b/2', 0], ['b/2', 'h'], ['s - b/2', 'h'], ['s - b/2', 'h - s'], ['-b/2', 'h - s']]), along('bordes', 'beton-prefab', 'l')],
    [type('Bordes 2500 x 1200 x 200', 'Landing 2500 x 1200 x 200', { l: 2500, b: 1200, h: 200, s: 100 }, ['2500x1200x200'])], 'De maten van bordes en sponning', 'De sponning loopt hier over de volle lengte. Schrobrand en wapening zijn niet getekend.', 'beton-prefab'),
  railing('balustrade-spijlen', ['Balustrade met spijlen', 'Railing with bars'], ['Stalen raamwerk met ronde spijlen.', 'Steel frame with round bars.'],
    [H, free('L', 'L', 'Lengte', 'Length', 1500, 300), size('t', 't', 'Dikte stijl en regel', 'Thickness of post and rail'), size('b', 'b', 'Diepte stijl en regel', 'Depth of post and rail'), size('ds', 'd_s', 'Diameter spijl', 'Bar diameter'), size('hoh', 'a', 'Grootste afstand hart op hart', 'Largest distance centre to centre')],
    [box('regel-onder', ['t', 'L - t'], ['-b/2', 'b/2'], [0, 't'], 'staal-thermisch-verzinkt'), box('regel-boven', ['t', 'L - t'], ['-b/2', 'b/2'], ['h - t', 'h'], 'staal-thermisch-verzinkt'), box('stijl-links', [0, 't'], ['-b/2', 'b/2'], [0, 'h'], 'staal-thermisch-verzinkt'), box('stijl-rechts', ['L - t', 'L'], ['-b/2', 'b/2'], [0, 'h'], 'staal-thermisch-verzinkt'),
      node('rond', 'circle', { d: 'ds' }), node('spijl', 'posts', { x: 't + (L - 2 * t) / round((L - 2 * t) / hoh + 0.499)', count: 'round((L - 2 * t) / hoh + 0.499) - 1', step: '(L - 2 * t) / round((L - 2 * t) / hoh + 0.499)', z0: 't', length: 'h - 2 * t' }, { profile: 'rond', material: 'staal-thermisch-verzinkt' })],
    [1000, 904, 884, 710, 434].map((h) => type(`Balustrade met spijlen, h = ${h}`, `Railing with bars, h = ${h}`, { h, t: 10, b: 35, ds: 10, hoh: 100 }, [`spijlenhekwerk ${h}`, `hekwerk ${h}`], `h${h}`)), 'h1000', 'De hoogten, strips en spijlen', 'De bevestiging aan de vloer is niet getekend. De lage maten horen op een borstwering.'),
  railing('balustrade-glas', ['Balustrade van glas', 'Glass railing'], ['Glasplaat als balustrade.', 'Glass sheet as a railing.'], [H, free('L', 'L', 'Lengte', 'Length', 1200, 300), size('t', 't', 'Dikte glas', 'Glass thickness')], [box('glas', [0, 'L'], ['-t/2', 't/2'], [0, 'h'], 'glas-helder')],
    [type('Glasbalustrade 1200, 20 mm', 'Glass railing 1200, 20 mm', { h: 1200, t: 20 }, ['glazen balustrade', 'glas 20 mm'], 'h1200-20')], 'h1200-20', 'De hoogte en de dikte', 'Het klemprofiel is niet getekend; de leverancier bepaalt de glasopbouw.'),
  railing('balustrade-plaat', ['Balustrade met plaat', 'Railing with sheet'], ['Aluminium regel en balusters met een dichte plaat.', 'Aluminium rail and posts with a closed sheet.'],
    [H, free('L', 'L', 'Lengte', 'Length', 3000, 300), size('b', 'b', 'Breedte regel', 'Rail width'), size('t', 't', 'Dikte regel en baluster', 'Thickness of rail and post'), size('tp', 't_p', 'Dikte plaat', 'Sheet thickness'), size('o', 'o', 'Ruimte onder de plaat', 'Gap below the sheet')],
    [box('regel', [0, 'L'], ['-b/2', 'b/2'], ['h - t', 'h'], 'metaal-aluminium'), box('baluster-links', [0, 't'], ['-t/2', 't/2'], [0, 'h - t'], 'metaal-aluminium'), box('baluster-rechts', ['L - t', 'L'], ['-t/2', 't/2'], [0, 'h - t'], 'metaal-aluminium'), box('plaat', ['t', 'L - t'], ['-tp/2', 'tp/2'], ['o', 'h - t'], 'metaal-aluminium')],
    [[100, 'balkon', 'balcony'], [50, 'frans balkon', 'French balcony']].map(([o, a, e]) => type(`Plaatbalustrade 1200, ${a}`, `Sheet railing 1200, ${e}`, { h: 1200, b: 60, t: 20, tp: 3, o }, [`hekwerk plaat ${a}`], `h1200-${slug(a)}`)), 'h1200-balkon', 'De maten van regel, baluster en plaat', 'Tussenbalusters en bevestiging zijn niet getekend.'),
];

const brick = (l, b, h, nlName, enName, material, aliases) => ({ ...type(`${nlName} ${l} x ${b} x ${h}`, `${enName} ${l} x ${b} x ${h}`, { l, b, h, material }, [`${l}x${b}x${h}`, ...aliases]), id: `${slug(nlName)}-${l}x${b}x${h}` });
const MASONRY = [
  family('metselsteen', ['Metselsteen en lijmblok', 'Brick and glued block'], ['Baksteen en kalkzandsteen in handelsmaten.', 'Clay brick and calcium silicate unit in trade sizes.'], '21-wanden', 'masonry', 'IfcBuildingElementPart', PLACE, 200, 'baksteen-210x100x50',
    [L, B, H, { name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: ['metselwerk-baksteen', 'kalkzandsteen', 'kalkzandsteen-cs12'], ifc: 'Material', names: T('Materiaal', 'Material') }],
    [{ id: 'steen', type: 'box@1', inputs: [...Object.entries({ x0: '0', x1: 'l', y0: '-b/2', y1: 'b/2', z0: '0', z1: 'h' }).map(([name, expression]) => ({ name, expression })), { name: 'material', expression: 'material' }] }],
    [brick(210, 100, 50, 'Baksteen', 'Clay brick', 'metselwerk-baksteen', ['waalformaat', 'WF']), brick(210, 100, 45, 'Baksteen', 'Clay brick', 'metselwerk-baksteen', []), brick(215, 102, 65, 'Baksteen', 'Clay brick', 'metselwerk-baksteen', []),
      ...[[210, 100, 65, 'waaldikformaat', 'dikformaat'], [160, 78, 41, 'IJsselformaat'], [210, 100, 40, 'vechtformaat'], [180, 87, 41, 'rijnformaat'], [240, 90, 40, 'Hilversums formaat'], [240, 115, 42, 'Romeins formaat'], [240, 115, 71, 'normaalformaat', 'NF'], [190, 90, 50, 'moduul 50'], [190, 90, 65, 'moduul 65'], [190, 90, 90, 'moduul 90'], [280, 105, 80, 'kloostermop'], [500, 100, 40, 'langformaat']].map(([l, b, h, ...names]) => brick(l, b, h, 'Baksteen', 'Clay brick', 'metselwerk-baksteen', names)),
      brick(210, 100, 50, 'Kalkzandsteen', 'Calcium silicate brick', 'kalkzandsteen', ['waalformaat', 'WF']), brick(437, 100, 198, 'Kalkzandsteen lijmblok', 'Calcium silicate glued block', 'kalkzandsteen-cs12', ['CS12', 'lijmblok 100'])],
    'De maten van de stenen', 'Zonder voeg. Vertanding, frog en perforaties zijn niet getekend.'),
  family('stalen-latei', ['Stalen latei', 'Steel lintel'], ['Hoekvormige latei die het metselwerk boven een opening draagt.', 'Angle that carries the masonry above an opening.'], '21-wanden', 'masonry', 'IfcBeam', PLACE, 200, '90x120x3', [B, H, size('t', 't', 'Dikte', 'Thickness'), LONG(300)],
    [node('doorsnede', 'outline', { loops: [['-b/2', '-h/2'], ['b/2', '-h/2'], ['b/2', 't - h/2'], ['t - b/2', 't - h/2'], ['t - b/2', 'h/2'], ['-b/2', 'h/2']] }), along('latei', 'staal-thermisch-verzinkt')],
    [[90, 3], [120, 3], [150, 3], [175, 4], [200, 4]].map(([h, t]) => type(`Stalen latei 90 x ${h} x ${t}`, `Steel lintel 90 x ${h} x ${t}`, { b: 90, h, t }, [`90x${h}x${t}`, `STL 90x${h}x${t}`, `STL90x${h}x${t}`])), 'Breedte, hoogte en dikte', 'De hoekvorm met scherpe hoeken is een aanname. Neem de draagkracht en de oplegging van de leverancier.', 'staal-thermisch-verzinkt'),
  // An outline lies round its own middle: the back at the left, the drip at the lower right.
  { ...family('catnic-latei', ['Catnic-latei voor het buitenblad', 'Catnic lintel for the outer leaf'], ['Latei van gezet en thermisch verzinkt staal onder halfsteens metselwerk, met een hoge rug in de spouw en een druiprand aan de voorkant.', 'Lintel of pressed and hot-dip galvanised steel below half-brick masonry, with a high back in the cavity and a drip at the front.'], '21-wanden', 'masonry', 'IfcBeam', '21.12', 300, 'pg-91',
    [B, H, size('t', 't', 'Dikte', 'Thickness'), size('o', 'o', 'Grootste opening', 'Largest opening'), LONG(1300)],
    [node('doorsnede', 'outline', { loops: [['-b/2', '-h/2'], ['b/2 - 17', '-h/2'], ['b/2', '-h/2 - 2.5'], ['b/2', 't - h/2 - 2.5'], ['b/2 - 17', 't - h/2'], ['t - b/2', 't - h/2'], ['t - b/2', 'h/2'], ['-b/2', 'h/2']] }), along('latei', 'staal-thermisch-verzinkt')],
    CATNIC.map(([h, o]) => type(`Catnic PG-${h}/3, opening tot ${o}`, `Catnic PG-${h}/3, opening up to ${o}`, { b: 91, h, t: 3, o }, [`PG-${h}/3`, `PG ${h}`, 'Catnic'], `pg-${h}`)), '', 'De lengte is de opening met aan weerszijden ten minste 150 mm oplegging. De opening per type is die van de leverancier; controleer haar voor het metselwerk en de belasting van je project.', 'staal-thermisch-verzinkt'),
  sources: [source('Leveranciersblad PG-lateien, verzinkt assortiment, maart 2022', 'https://d1hg7qb8v7wj0r.cloudfront.net/m/56d27738add1aa99/original/Scaldex-PG-lateien-verzinkt-assortiment.pdf', 'De breedte, hoogte en dikte en de grootste opening per type')] },
  { ...family('natuurstenen-latei', ['Natuurstenen latei', 'Natural stone lintel'], ['Latei van natuursteen in het gevelvlak, zo hoog als een aantal lagen van het metselwerk, met een waterhol onderin.', 'Lintel of natural stone in the plane of the facade, as high as a number of courses of the brickwork, with a drip groove below.'], '21-wanden', 'masonry', 'IfcBeam', '21.12', 300, '100x175', [B, H, LONG(1300)],
    [node('doorsnede', 'outline', { loops: [['-b/2', '-h/2'], ['b/2 - 20', '-h/2'], ['b/2 - 20', '6 - h/2'], ['b/2 - 12', '6 - h/2'], ['b/2 - 12', '-h/2'], ['b/2', '-h/2'], ['b/2', 'h/2'], ['-b/2', 'h/2']] }), along('latei', 'natuursteen-hardsteen')],
    [[112.5, 2], [175, 3], [237.5, 4]].map(([h, n]) => type(`Hardstenen latei 100 x ${nl(h)}, ${n} lagen`, `Bluestone lintel 100 x ${h}, ${n} courses`, { b: 100, h }, [`100x${h}`], `100x${slug(h)}`)), 'De hoogte in lagen van 62,5 mm', 'De maten zijn een voorbeeld. Hoogte en oplegging volgen uit een berekening.', 'natuursteen-hardsteen'),
  sources: [{ name: 'Eigen voorbeeld', consulted: DATE, use: 'De hoogte in lagen van 62,5 mm en het waterhol' }] },
  // The wire is drawn as a flat strip as thick as it is.
  { ...family('lateihaak', ['Lateihaak', 'Lintel hook'], ['V-vormige haak van roestvast draad die in een stootvoeg aan de lintvoegwapening hangt en de laag of rollaag eronder vasthoudt.', 'V-shaped hook of stainless steel wire that hangs on the bed joint reinforcement in a head joint and holds the course or soldier course below.'], '21-wanden', 'masonry', 'IfcDiscreteAccessory', '21.12', 200, 'h40',
    [H, size('b', 'b', 'Breedte boven', 'Width at the top'), D],
    [node('doorsnede', 'outline', { loops: [[-2, '-h/2'], [2, '-h/2'], ['b/2 - 4', 'h/2 - d'], ['b/2', 'h/2 - d'], ['b/2', 'h/2'], ['b/2 - 7', 'h/2'], [0, '3 * d - h/2'], ['7 - b/2', 'h/2'], ['-b/2', 'h/2'], ['-b/2', 'h/2 - d'], ['4 - b/2', 'h/2 - d']] }), along('haak', 'staal-rvs', 'd')],
    [[40, 51], [85, 51], [150, 54], [170, 54], [270, 57]].map(([h, b]) => type(`Lateihaak ${h} mm`, `Lintel hook ${h} mm`, { h, b, d: 2 }, [`lateihaak ${h}`, 'Murfor-haak'], `h${h}`)), '', 'De breedte per hoogte is bij benadering: het blad noemt 51 tot 57 mm. De draad is als platte strip getekend.', 'staal-rvs'),
  sources: [source('KOMO-certificaat IKB1239/23, Murfor-lintvoegwapening', 'https://d1hg7qb8v7wj0r.cloudfront.net/m/141c5b928163ba2f/original/Murfor-KOMO-Certificaat.pdf', 'De hoogten, de draad van 2 mm en de breedte van 51 tot 57 mm')] },
];

const FIX = 'bevestigingsmiddelen';
const M = 'IfcMechanicalFastener';
const steel = 'staal-thermisch-verzinkt';
const fastener = (id, name, text, lod, preview, parameters, nodes, types, use, note) => family(id, name, text, FIX, 'fasteners', M, PLACE, lod, preview, parameters, nodes, types, use, note, steel);
const SW = size('sw', 's', 'Sleutelwijdte', 'Width across flats');
const K = size('k', 'k', 'Hoogte moer', 'Nut height');
// Expansion anchors: diameter, thickness to fix, length and thread length.
const ANCHORS = [[6, 5, 50, 12], [6, 10, 55, 15], [6, 30, 75, 35], [8, 5, 66, 34], [8, 10, 71, 40], [8, 20, 81, 48], [8, 30, 91, 58], [8, 50, 111, 79], [8, 70, 131, 99], [8, 100, 161, 100], [10, 20, 96, 55], [10, 30, 106, 66], [10, 50, 126, 86], [10, 70, 146, 100], [10, 100, 176, 100], [10, 140, 216, 100], [10, 160, 236, 100], [12, 10, 106, 58], [12, 20, 116, 69], [12, 30, 126, 79], [12, 50, 146, 99], [12, 100, 196, 151], [12, 140, 236, 189], [12, 160, 256, 100], [16, 10, 130, 74], [16, 25, 145, 89], [16, 50, 170, 114], [16, 80, 200, 141], [20, 30, 184, 50], [20, 60, 214, 90], [20, 80, 234, 90]];
const NUTS = { 6: [10, 4], 8: [13, 5], 10: [16, 8], 12: [18, 10], 16: [24, 11], 20: [30, 16], 24: [36, 19] };
const ring = (x0, t, di, da) => [[x0, di], [`${x0} + ${t}`, di], [`${x0} + ${t}`, da], [x0, da]];
const FASTENERS = [
  fastener('bout-moer', ['Bout met moer', 'Bolt with nut'], ['Zeskantbout met moer en twee ringen.', 'Hexagon bolt with a nut and two washers.'], 300, 'm16',
    [D, SW, K, size('dr', 'd_r', 'Buitendiameter ring', 'Outer diameter of the washer'), size('gat', 'd_0', 'Gatdiameter ring', 'Hole diameter of the washer'), size('tr', 't_r', 'Dikte ring', 'Washer thickness'), free('s', 's_k', 'Klemlengte', 'Grip', 20, 1), free('u', 'u', 'Uitstekend draadeind', 'Thread beyond the nut', 17, 1)],
    [hex('kop', '-tr - k', 'k', 'sw', steel), turn('ring-kop', ring('-tr', 'tr', 'gat/2', 'dr/2'), steel, M), turn('steel', [['-tr', 0], ['s + tr + k + u', 0], ['s + tr + k + u', 'd/2'], ['-tr', 'd/2']], steel, M, { thread: 'd' }), turn('ring-moer', ring('s', 'tr', 'gat/2', 'dr/2'), steel, M), hex('moer', 's + tr', 'k', 'sw', steel)],
    [[12, 19, 10, 24, 14, 1.9], [16, 24, 12.6, 32, 18, 2.5], [20, 30, 15.8, 40, 22, 3.1], [24, 36, 18.9, 48, 26, 3.8], [30, 46, 24.2, 60, 32, 4.7]].map(([d, sw, k, dr, gat, tr]) => type(`Bout M${d}`, `Bolt M${d}`, { d, sw, k, dr, gat, tr }, [`M${d}`, `M ${d}`, `zeskantbout M${d}`], `m${d}`)), 'De maten van bout, moer en ring', 'De kop is even hoog getekend als de moer. Neem voor een berekening de maten uit de productnorm.'),
  fastener('doorsteekanker', ['Doorsteekanker', 'Through anchor'], ['Spreidanker dat door het werkstuk heen in beton wordt gezet.', 'Expansion anchor set into concrete through the fixture.'], 200, 'm12-30',
    [D, L, size('s', 't_fix', 'Klemdikte', 'Fixture thickness'), size('ld', 'l_d', 'Lengte draad', 'Thread length'), SW, K],
    [turn('anker', [[0, 0], ['l - ld', 0], ['l - ld', 'd/2'], ['2.5 * d', 'd/2'], ['2.5 * d', '0.42 * d'], ['0.9 * d', '0.42 * d'], ['0.3 * d', 'd/2'], [0, 'd/2']], steel, M), turn('draad', [['l - ld', 0], ['l', 0], ['l', 'd/2'], ['l - ld', 'd/2']], steel, M, { thread: 'd' }), turn('ring', ring('l - k - 0.65 * d', '0.15 * d', 'd/2', 'd'), steel, M), hex('moer', 'l - k - 0.5 * d', 'k', 'sw', steel)],
    ANCHORS.map(([d, s, l, ld]) => type(`Doorsteekanker M${d}, ${s}/${l}`, `Through anchor M${d}, ${s}/${l}`, { d, l, s, ld, sw: NUTS[d][0], k: NUTS[d][1] }, [`M${d}x${l}`, `${d}/${s}`, `FBN II ${d}/${s}`, 'keilbout'], `m${d}-${s}`)), 'Diameter, klemdikte, lengte, draad en moer', 'Ring, hals en spreidhuls zijn bij benadering getekend. Neem boordiepte, randafstand en draagkracht uit de beoordeling van het product.'),
  fastener('chemisch-anker', ['Chemisch anker', 'Bonded anchor'], ['Draadstang die met mortel in een boorgat vastzit.', 'Threaded rod held in a drill hole by mortar.'], 200, 'm16',
    [D, size('d0', 'd_0', 'Boorgat', 'Drill hole'), size('hd', 'h_0', 'Boordiepte', 'Drill depth'), free('s', 't_fix', 'Klemdikte', 'Fixture thickness', 20, 1), SW, K],
    [turn('mortel', [['-hd', 0], ['-hd + d', 0], ['-hd + d', 'd/2'], [0, 'd/2'], [0, 'd0/2'], ['-hd', 'd0/2']], 'mortel', 'IfcBuildingElementPart'), turn('stang', [['-hd + d', 0], ['s + 0.15 * d + k + 0.6 * d', 0], ['s + 0.15 * d + k + 0.6 * d', 'd/2'], ['-hd + d', 'd/2']], steel, M, { thread: 'd' }), turn('ring', ring('s', '0.15 * d', 'd/2', 'd'), steel, M), hex('moer', 's + 0.15 * d', 'k', 'sw', steel)],
    [[8, 12, 100], [10, 14, 100], [12, 16, 100], [16, 20, 115], [20, 24, 195], [24, 28, 230]].map(([d, d0, hd]) => type(`Chemisch anker M${d}`, `Bonded anchor M${d}`, { d, d0, hd, sw: NUTS[d][0], k: NUTS[d][1] }, [`M${d}`, `lijmanker M${d}`, `injectieanker M${d}`], `m${d}`)), 'Diameter, boorgat en boordiepte', 'Boorgat en diepte verschillen per mortel: neem ze uit de beoordeling van het product. De moer en de ring komen uit de reeks doorsteekankers en bouten.'),
  fastener('betonschroef', ['Betonschroef', 'Concrete screw'], ['Schroef met zeskantkop die draad snijdt in het boorgat.', 'Screw with a hexagon head that cuts its thread in the drill hole.'], 200, '10x90', [D, L, SW, K],
    [hex('kop', '-k', 'k', 'sw', steel), turn('schacht', [[0, 0], ['l', 0], ['l', '0.3 * d'], ['l - 0.5 * d', 'd/2'], [0, 'd/2']], steel, M, { thread: 'd' })],
    [[10, [65, 75, 90, 95, 115]], [12, [65, 75, 115]], [14, [65, 75, 115]], [16, [65, 75, 115]]].flatMap(([d, all]) => all.map((l) => type(`Betonschroef ${d} x ${l}`, `Concrete screw ${d} x ${l}`, { d, l, sw: d === 16 ? 25 : 20, k: 10 }, [`${d}x${l}`, `MMS-${d}-${l}`]))), 'Diameter, lengte en kop', 'De kophoogte van 10 mm geldt in de bron voor diameter 10 en is voor de andere maten aangehouden. De draad is vereenvoudigd.'),
  fastener('nagel', ['Nagel', 'Nail'], ['Draadnagel met platte kop.', 'Wire nail with a flat head.'], 200, '2-8x50', [D, L, size('dk', 'd_k', 'Diameter kop', 'Head diameter'), free('tk', 't_k', 'Dikte kop', 'Head thickness', 1)],
    [turn('nagel', [['-tk', 0], ['l', 0], ['l - 2 * d', 'd/2'], [0, 'd/2'], [0, 'dk/2'], ['-tk', 'dk/2']], steel, M)], [40, 50].map((l) => type(`Nagel 2,8 x ${l}`, `Nail 2.8 x ${l}`, { d: 2.8, l, dk: 6 }, [`2.8x${l}`, `2,8x${l}`])), 'Diameter, lengte en kop', 'De dikte van de kop en de punt zijn een voorbeeld.'),
  fastener('balkschoen', ['Balkschoen', 'Joist hanger'], ['Stalen schoen waar een houten balk in ligt.', 'Steel hanger that a timber joist rests in.'], 200, '96x196', [size('b', 'b', 'Breedte balk', 'Joist width'), size('h', 'h', 'Hoogte balk', 'Joist height'), size('c', 'c', 'Oplegdiepte', 'Bearing depth'), size('t', 't', 'Dikte', 'Thickness')],
    // An outline lies round its own middle, so the sides are put on the bottom plate.
    // The sides narrow above half their height; the flanges lie against the beam behind.
    [box('bodem', ['-b/2 - t', 'b/2 + t'], [0, 'c'], ['-t', 0], steel), node('zijde', 'outline', { loops: [[0, 0], ['c', 0], ['c', '0.33 * h'], ['c/2', 'h/2'], ['c/2', 'h'], [0, 'h']] }), node('zijde-staand', 'place', { dx: 'c/2', dy: 'h/2' }, { profile: 'zijde' }), node('zijde-links', 'piece', { x0: '-b/2 - t', length: 't' }, { profile: 'zijde-staand', material: steel }), node('zijde-rechts', 'piece', { x0: 'b/2', length: 't' }, { profile: 'zijde-staand', material: steel }), box('flens-links', ['-b', '-b/2 - t'], [0, 't'], ['h/2', 'h'], steel), box('flens-rechts', ['b/2 + t', 'b'], [0, 't'], ['h/2', 'h'], steel)],
    [[96, 196], [46, 196]].map(([b, h]) => type(`Balkschoen ${b} x ${h}`, `Joist hanger ${b} x ${h}`, { b, h, c: 98, t: 4 }, [`${b}x${h}`, `raveeldrager ${b}x${h}`])), 'De maten van balk, plaat en oplegging', 'De afschuining is vereenvoudigd; de nagelgaten zijn niet getekend.'),
  fastener('raveelijzer', ['Raveelijzer', 'Trimmer angle'], ['Stalen drager die een kanaalplaat naast een sparing opvangt.', 'Steel support that carries a hollow-core slab beside an opening.'], 200, 'h200', [H, free('L', 'L', 'Dagmaat', 'Clear span', 1500, 300), size('b', 'b', 'Breedte onderflens', 'Width of the bottom flange'), size('t', 't', 'Dikte lijf en flens', 'Thickness of web and flange'), size('th', 't_h', 'Dikte ophangstrip', 'Thickness of the hanger'), size('bh', 'b_h', 'Breedte ophangstrip', 'Width of the hanger'), size('hh', 'h_h', 'Hoogte ophangstrip', 'Height of the hanger'), size('o', 'o', 'Oplegging', 'Bearing')],
    [box('flens', [0, 'L'], [0, 'b'], ['-t', 0], steel), box('lijf', [0, 'L'], [0, 't'], [0, 'h'], steel), ...[['links', ['-th', 0], ['-th - o', '-th']], ['rechts', ['L', 'L + th'], ['L + th', 'L + th + o']]].flatMap(([side, x, over]) => [box(`strip-${side}`, x, [0, 'bh'], ['h - hh', 'h'], steel), box(`oplegging-${side}`, over, [0, 'bh'], ['h', 'h + th'], steel), box(`hoek-${side}`, x, [0, 'bh'], ['h', 'h + th'], steel)])],
    [[200, ['EBM S200T', 'N200']], [255, ['Dycore T260']], [265, ['EBM S265']]].map(([h, aliases]) => type(`Raveelijzer voor vloer ${h}`, `Trimmer angle for floor ${h}`, { h, b: 115, t: 15, th: 10, bh: 160, hh: 130, o: 90 }, aliases, `h${h}`)), 'De platen en de vloerdikten', 'De plaats van de ophangstrips is vereenvoudigd en de lassen zijn niet getekend. De leverancier van de vloer bepaalt de sterkte.'),
];

const strip = (id, name, text, parameters, nodes, types, preview, use, note, material, ifc = 'IfcCovering', category = 'parts', folder = 'detailonderdelen', sfb = PLACE) => family(id, name, text, folder, category, ifc, sfb, 200, preview, parameters, nodes, types, use, note, material);
const alu = 'metaal-aluminium';
const FINISHES = [
  strip('waterslag', ['Waterslag, aluminium', 'Sill, aluminium'], ['Gezet profiel dat water onder een kozijn afvoert.', 'Folded profile that sheds water below a window.'], [B, angle('helling', 'α', 'Helling in graden', 'Slope in degrees', 10), free('n', 'n', 'Hoogte neus', 'Height of the front', 30, 5), free('o', 'o', 'Hoogte opstand', 'Height of the upstand', 15, 5), free('t', 't', 'Dikte', 'Thickness', 2, 0.5), LONG(300)],
    [section([[0, '-n'], ['t', '-n'], ['t', 't * tan(helling) - t'], ['b', 'b * tan(helling) - t'], ['b', 'b * tan(helling) + o'], ['b - t', 'b * tan(helling) + o'], ['b - t', '(b - t) * tan(helling)'], [0, 0]]), along('waterslag', alu)],
    [55, 75, 90, 110, 130, 150, 165, 180, 200, 220, 250, 275].map((b) => type(`Waterslag ${b} mm`, `Sill ${b} mm`, { b }, [`76${String(b).padStart(3, '0')}`, `waterslag ${b}`], `b${b}`)), 'b150', 'De diepten; helling, neus, opstand en dikte uit de voorbeelden', 'Helling, neus, opstand en dikte zijn een voorbeeld en kun je aanpassen. Kopschotten en ankers horen er niet bij.', alu),
  strip('vensterbank', ['Vensterbank', 'Window board'], ['Vlakke plaat aan de binnenzijde onder een raam.', 'Flat board on the inside below a window.'], [B, free('t', 't', 'Dikte', 'Thickness', 20, 5), LONG(500)], [node('doorsnede', 'rectangle', { b: 'b', h: 't' }), along('vensterbank', 'natuursteen')],
    [150, 200, 225, 250, 300, 350, 400].map((b) => type(`Vensterbank ${b} mm`, `Window board ${b} mm`, { b }, [`vensterbank ${b}`], `b${b}`)), 'b200', 'De breedten', 'De dikte van 20 mm en natuursteen als materiaal zijn een voorbeeld.', 'natuursteen'),
  strip('plint', ['Plint', 'Skirting board'], ['Houten plint langs de voet van een wand.', 'Timber skirting along the foot of a wall.'], [size('b', 't', 'Dikte', 'Thickness'), H, LONG(300)], [RECT, along('plint', 'hout-loof')],
    [[9, 45], [12, 55], [18, 100]].map(([b, h]) => type(`Plint ${b} x ${h}`, `Skirting ${b} x ${h}`, { b, h }, [`${b}x${h}`])), '12x55', 'Dikte en hoogte', 'De bron noemt hardhout voor 9 x 45 en 12 x 55. Afrondingen zijn niet getekend.', 'hout-loof'),
  strip('dakluik', ['Dakluik', 'Roof hatch'], ['Luik in een plat dak, op een opstand.', 'Hatch in a flat roof, on an upstand.'], [L, B, H, size('t', 't', 'Dikte opstand', 'Upstand thickness'), size('td', 't_d', 'Dikte deksel', 'Lid thickness')],
    [box('voor', ['-t', 'l + t'], ['-b/2 - t', '-b/2'], [0, 'h'], alu), box('achter', ['-t', 'l + t'], ['b/2', 'b/2 + t'], [0, 'h'], alu), box('links', ['-t', 0], ['-b/2', 'b/2'], [0, 'h'], alu), box('rechts', ['l', 'l + t'], ['-b/2', 'b/2'], [0, 'h'], alu), box('deksel', ['-t', 'l + t'], ['-b/2 - t', 'b/2 + t'], ['h', 'h + td'], alu)],
    [['RH3036S', 915, 760], ['RH3054S', 1370, 760], ['RH3636S', 915, 915]].map(([code, l, b]) => type(`Dakluik ${l} x ${b}`, `Roof hatch ${l} x ${b}`, { l, b, h: 280, t: 50, td: 50 }, [`${l}x${b}`, code, `Gorter ${code}`])), '915x760', 'De dagmaten, opstand en deksel', 'Maten uit de reeks van Gorter. Scharnieren, gasveren, trap en dakaansluiting zijn niet getekend. De maten zijn als dagmaat opgevat; vraag de fabrikant naar de actuele reeks.', alu, 'IfcDoor', 'roofs', '27-daken'),
];

const SERVICES = [
  family('zonnepaneel', ['Zonnepaneel', 'Solar panel'], ['Paneel met een aluminium rand en glas.', 'Panel with an aluminium frame and glass.'], '60-installaties', 'services', 'IfcSolarDevice', PLACE, 200, '1685x1000x50', [L, B, H, free('r', 'r', 'Breedte rand', 'Frame width', 30, 5)],
    [box('voor', [0, 'l'], ['-b/2', 'r - b/2'], [0, 'h'], alu), box('achter', [0, 'l'], ['b/2 - r', 'b/2'], [0, 'h'], alu), box('links', [0, 'r'], ['r - b/2', 'b/2 - r'], [0, 'h'], alu), box('rechts', ['l - r', 'l'], ['r - b/2', 'b/2 - r'], [0, 'h'], alu), box('glas', ['r', 'l - r'], ['r - b/2', 'b/2 - r'], ['h - 10', 'h - 2'], 'glas')],
    [[1685, 1000, 50], [1620, 800, 51]].map(([l, b, h]) => type(`Zonnepaneel ${l} x ${b}`, `Solar panel ${l} x ${b}`, { l, b, h }, [`${l}x${b}x${h}`, 'pv-paneel'])), 'Lengte, breedte en dikte', 'De breedte van de rand is een voorbeeld. Cellen, draagframe en vermogen staan er niet bij.'),
  family('radiator', ['Radiator', 'Radiator'], ['Paneelradiator als blok, om ruimte te reserveren.', 'Panel radiator as a block, to reserve space.'], '60-installaties', 'services', 'IfcSpaceHeater', PLACE, 100, '1500x400x80', [L, H, size('t', 't', 'Dikte', 'Thickness')], [box('radiator', [0, 'l'], [0, 't'], [0, 'h'], 'staal')],
    [type('Radiator 1500 x 400 x 80', 'Radiator 1500 x 400 x 80', { l: 1500, h: 400, t: 80 }, ['1500x400x80'])], 'Lengte, hoogte en dikte', 'Alleen de buitenmaat; aansluitingen en vermogen staan er niet bij.'),
  family('liftkooi', ['Liftkooi', 'Lift car'], ['Kooi van een personenlift, met de open zijde aan de voorkant.', 'Car of a passenger lift, with its open side at the front.'], '66-transport', 'services', 'IfcTransportElement', '66.12', 100, '1100x1400', [size('b', 'b', 'Kooibreedte', 'Car width'), size('l', 'd', 'Kooidiepte', 'Car depth'), H, free('t', 't', 'Dikte wand en vloer', 'Thickness of wall and floor', 30, 5)],
    [box('vloer', ['-b/2 - t', 'b/2 + t'], [0, 'l + t'], ['-t', 0], 'staal-rvs'), box('links', ['-b/2 - t', '-b/2'], [0, 'l + t'], [0, 'h'], 'staal-rvs'), box('rechts', ['b/2', 'b/2 + t'], [0, 'l + t'], [0, 'h'], 'staal-rvs'), box('achter', ['-b/2', 'b/2'], ['l', 'l + t'], [0, 'h'], 'staal-rvs')],
    [[950, 1300, 2400], [1100, 1400, 2400], [1100, 2050, 2500], [1100, 2100, 2400], [1400, 1700, 2400], [1500, 2300, 2400], [1700, 1700, 2400], [2000, 1700, 2400]].map(([b, l, h]) => type(`Liftkooi ${b} x ${l}`, `Lift car ${b} x ${l}`, { b, l, h }, [`${b}x${l}`, `lift ${b}x${l}`])), 'Breedte, diepte en hoogte van de kooi', 'Voor de kooien 950 x 1300, 1100 x 1400 en 1100 x 2100 noemt de bron geen hoogte; 2400 mm is aangenomen. De wanddikte is een voorbeeld. Dak, deuren en schacht zijn niet getekend: vraag de leverancier naar de schachtmaten.'),
];

export const FAMILIES = [...FOUNDATIONS, ...STRUCTURE, ...STAIRS, ...MASONRY, ...FASTENERS, ...FINISHES, ...SERVICES];

const valueOf = ([parameter, v]) => ({ parameter, ...(typeof v === 'number' ? { number: v } : typeof v === 'boolean' ? { boolean: v } : { text: v }) });
/** A number without a unit is a count; a component without a class of its own says why. */
const united = (p) => (['number', 'integer'].includes(p.kind) && p.unit === undefined ? { ...p, unit: '1' } : p);
const reasoned = (c) => (c.system === 'NL-SfB 2005' && !c.code && !c.reason ? { ...c, reason: 'Hangt af van de plaats van het onderdeel in het gebouw.' } : c);
/** Colours of parts as red, green, blue and, if wanted, how much they shine; all from 0 to 1. */
const finishes = (colours) => Object.entries(colours).map(([part, [r, g, b, shine, render]]) => ({ part, colour: [r, g, b], ...(shine === undefined ? {} : { shine }), ...(render ? { render } : {}) }));
export function documentOf({ id, name, text, folder, category, material, lod, preview, classification, parameters, nodes, types: own, sources, note: said, colours, historic = false, formulas = [], constraints = [], loadChart, motion = movementOf(id) }) {
  const types = ranged(id, own);
  const note = types.length > own.length ? [said, 'De andere maten zijn een eigen maatreeks.'].filter(Boolean).join(' ') : said;
  const path = `/library/nl/${folder}/${id}`;
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id: `nl-${id}`, version: VERSION, status: 'proof', category: kindOf(id, category), region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod, ...(material ? { material } : {}), preview, ...(historic ? { historic: true } : {}) },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        // The code of the Dutch CAD standard for civil works, where the whole family has one.
        'openaec::library::classification': [...classification.map(reasoned), ...(nlcsOf(`nl-${id}`) ? [nlcsOf(`nl-${id}`)] : [])],
        'openaec::library::provenance': { source: sources[0].name, rights: 'own', sources, note },
        ...(colours ? { 'openaec::library::appearance': finishes(colours) } : {}),
        'openaec::parametric::parameters': parameters.map(united),
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': constraints,
        ...(loadChart ? { 'openaec::library::loadChart': loadChart } : {}),
        ...(motion ? { 'openaec::library::motion': motion } : {}),
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.flatMap((t) => [{
      path: `${path}/types/${t.id}`,
      ...(t.packages?.length ? { children: Object.fromEntries(t.packages.map((p) => [p.id, `${path}/types/${t.id}/packages/${p.id}`])) } : {}),
      attributes: {
        'openaec::label': t.name,
        'openaec::library::names': t.names,
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(valueOf) },
        ...(t.classification ? { 'openaec::library::classification': t.classification } : {}),
        ...(t.shape ? { 'openaec::library::shape': t.shape } : {}),
        ...(t.product ? { 'openaec::library::product': t.product } : {}),
        ...(t.colours ? { 'openaec::library::appearance': finishes(t.colours) } : {}),
      },
    }, ...(t.packages ?? []).map((p) => ({
      path: `${path}/types/${t.id}/packages/${p.id}`,
      attributes: {
        'openaec::label': p.name[0],
        'openaec::library::names': T(...p.name),
        'openaec::library::package': { unit: p.unit, quantity: p.quantity, contains: `${path}/types/${t.id}`, source: p.source.name, url: p.source.url, consulted: p.source.consulted },
      },
    }))])],
  }) };
}
export const build = () => FAMILIES.map(documentOf);
export { BARS, CAGE, EXAMPLE, PILE, PLATE, STRANDS, TOE, cage, disc, family, head, prestressed, source, standing, upright };
export { B, D, H, IFC, L, LONG, NLSFB, PLACE, RECT, ROUND, SFB, T, along, box, count, free, node, size, turnUp, type };

/** Write families to their folders and list them in the collection. */
export function writeFamilies(all) {
  const families = all.filter((f) => writes(f.id));
  const made = families.map(documentOf);
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), { owned: (path) => made.some((f) => f.path === path), families: made.map((f) => ({ family: f.path, version: VERSION })), edition: '2026.52', date: DATE });
  console.log(`${made.length} families, ${families.reduce((n, f) => n + f.types.length, 0)} sizes`);
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-library-parts.mjs')) writeFamilies(FAMILIES);
