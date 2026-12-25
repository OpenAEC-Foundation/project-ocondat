// Makes the piles beside those of the parts library, and the cold-formed sheet piles. Sizes come
// from the product pages of a piling contractor and the catalogues of a steel manufacturer.
//   node tools/library/import-piles.mjs
import {
  B, BARS, CAGE, D, EXAMPLE, H, PILE, PLATE, ROUND, STRANDS, T, TOE, cage, disc, family, free, head, node, prestressed, size, source, standing, turnUp, type, upright, writeFamilies,
} from './import-library-parts.mjs';

const VROOM = (page, use) => source('Vroom Funderingstechnieken', `https://vroom.nl/product/${page}/`, use);
const STEEL = source('ArcelorMittal, General Catalogue 2027', 'https://sheetpiling.arcelormittal.com/sites/default/files/2026-08/AMCRPS-General-Catalogue-EN-2027-web.pdf', 'De maten van de profielen');
const COLD = source('ArcelorMittal, Koudgewalste damwandprofielen', 'https://sheetpiling.arcelormittal.com/sites/default/files/2024-05/AMCRPS_Koudgewalste_Damwandprofielen_NL_2019_HD-web%5B1%5D.pdf', 'De maten van de profielen');
const BARSTEEL = source('ArcelorMittal, Threaded bars', 'https://barsandrods.arcelormittal.com/repo/Barsandrods/ENGLISH/catalogue%20BR%20threaded%20bars%201903%20(002).pdf', 'De maten van staaf, moer en plaat');
const DELFT = source('TU Delft, Quick Reference 2014, funderingen', 'https://tudelft-citg.github.io/pre-for-cem/_downloads/b13098fe3405a1f45a9ae1e7ddc79a74/Quick_Reference_2014_foundations.pdf', 'De puntdiameter en de helling');
const REPORT = source('Openbaar funderingsrapport', 'https://repository.officiele-overheidspublicaties.nl/Bijlagen/TerInzageLegging/2022/til-2022-1531/1/bijlage/08.19730-1_(funcderingsrapport).pdf', 'De maten van de voet');
/** A pile of the parts library with sources of its own. */
const pile = (id, name, text, sfb, lod, preview, parameters, nodes, types, sources, note, material) => ({ ...family(id, name, text, '17-paalfundering', 'foundations', 'IfcPile', sfb, lod, preview, parameters, nodes, types, '', `${note} ${EXAMPLE}`, material), sources });
const REINFORCED = 'De wapeningskorf is een voorbeeld; de constructeur bepaalt de wapening.';
const bars = (d) => ({ n: d < 450 ? 5 : 6, ds: 16 });
const CONCRETE = 'beton-c20-25';
const DP = size('dp', 'd_p', 'Diameter paalpunt', 'Tip diameter');
const HP = [['200 x 43', 200, 205, 9, 9, 54.1], ['220 x 57', 210, 225, 11, 11, 72.9], ['260 x 75', 249, 265, 12, 12, 95.5], ['305 x 110', 308, 311, 15.3, 15.4, 140], ['320 x 117', 311, 308, 16, 16, 150], ['360 x 152', 356, 376, 17.8, 17.9, 194], ['400 x 213', 368, 400, 24, 24, 271]];
/** The fillet that brings the section to the area of the catalogue. */
const fillet = (h, b, tw, tf, A) => Math.round(Math.sqrt((A * 100 - 2 * b * tf - (h - 2 * tf) * tw) / (4 - Math.PI)) * 10) / 10;

export const PILES = [
  pile('vibropaal', ['Vibropaal', 'Driven cast-in-place pile'], ['In de grond gevormde betonpaal: een stalen buis met een losse voetplaat wordt geheid, gevuld met beton en weer getrokken.', 'Concrete pile formed in the ground: a steel tube on a loose foot plate is driven, filled with concrete and withdrawn.'], '17.21', 400, 'd380-465',
    [D, size('dv', 'd_v', 'Diameter voetplaat', 'Foot plate diameter'), ...PILE, PLATE, ...BARS, ...CAGE(250, 3000)],
    [disc('voet', 'dv'), standing('voetplaat', 'voet', TOE, 'tv', 'staal-s235', { ifc: 'IfcPlate' }), ROUND, standing('paal', 'doorsnede', `${TOE} + tv`, 'L - hs - tv', CONCRETE), cage('d'), disc('kopdoorsnede', 'd'), head('kopdoorsnede', CONCRETE)],
    [[273, 320, 330], [300, 335, 365], [323, 365, 395], [356, 405, 435], [380, 435, 465], [406, 465, 495], [457, 515, 560], [508, 560, 620], [559, 620, 680], [610, 680, 710, 740]].flatMap(([d, ...plates]) => plates.map((dv) => type(`Vibropaal ${d}/${dv}`, `Driven cast-in-place pile ${d}/${dv}`, { d, dv, ...bars(d) }, [`${d}/${dv}`, `vibro ${d}`, `Ø${d}`], `d${d}-${dv}`))),
    [VROOM('vibropalen-type-hbf', 'De diameters van buis en voetplaat')], `De schacht is getekend met de diameter van de buis; in slappe lagen kan hij dikker worden. De dikte van de voetplaat is een aanname. ${REINFORCED}`, CONCRETE),
  pile('grondverdringende-schroefpaal', ['Grondverdringende schroefpaal', 'Displacement screw pile'], ['In de grond gevormde betonpaal: een buis met een verloren schroefpunt wordt trillingsvrij ingedraaid, gevuld en teruggetrokken.', 'Concrete pile formed in the ground: a tube with a lost screw tip is turned in without vibration, filled and withdrawn.'], '17.12', 400, 'd460-560',
    [D, DP, ...PILE, free('hp', 'h_p', 'Hoogte punt', 'Tip height', 300, 50), free('tb', 't_b', 'Dikte schroefblad', 'Blade thickness', 15, 3), free('p', 'p', 'Spoed', 'Pitch', 200, 20), ...BARS, ...CAGE(250, 3000)],
    [turnUp('punt', [[TOE, 0], [`${TOE} + hp`, 0], [`${TOE} + hp`, 'd/2'], [`${TOE} + 0.5 * hp`, 'd/2']], 'staal-s235'), node('schroefblad', 'blade', { r0: 'd/2', r1: 'dp/2', t: 'tb', pitch: 'p', turns: 1, count: 1, z0: `${TOE} + 0.5 * hp` }, { material: 'staal-s235' }),
      ROUND, standing('paal', 'doorsnede', `${TOE} + hp`, 'L - hs - hp', CONCRETE), cage('d'), disc('kopdoorsnede', 'd'), head('kopdoorsnede', CONCRETE)],
    [[380, 450], [410, 500], [460, 560], [540, 680]].map(([d, dp]) => type(`Grondverdringende schroefpaal ${d}/${dp}`, `Displacement screw pile ${d}/${dp}`, { d, dp, ...bars(d) }, [`${d}/${dp}`, `schroefpaal ${d}`, `Ø${d}`], `d${d}-${dp}`)),
    [VROOM('hek-schroefpalen', 'De diameters van buis en punt')], `De bron geeft alleen de diameters: de vorm van de punt en het schroefblad zijn een voorbeeld. ${REINFORCED}`, CONCRETE),
  pile('buisschroefpaal', ['Buisschroefpaal', 'Cased auger pile'], ['Betonpaal die met een avegaar binnen een draaiende buis wordt geboord.', 'Concrete pile bored with an auger inside a turning casing.'], '17.12', 400, 'd600',
    [D, ...PILE, ...BARS, ...CAGE(500, 3000)], [ROUND, standing('paal', 'doorsnede', TOE, 'L - hs', CONCRETE), cage('d'), disc('kopdoorsnede', 'd'), head('kopdoorsnede', CONCRETE)],
    [400, 450, 500, 550, 600, 650, 700, 800, 900].map((d) => type(`Buisschroefpaal ${d}`, `Cased auger pile ${d}`, { d, n: d < 600 ? 6 : 8, ds: 16 }, [`Ø${d}`, `boorpaal ${d}`], `d${d}`)), [VROOM('buisschroefpalen', 'De diameters')], REINFORCED, CONCRETE),
  pile('heipaal-verzwaarde-voet', ['Prefab heipaal met verzwaarde voet', 'Precast driven pile with enlarged foot'], ['Vierkante betonnen heipaal met een bredere voet, die meer draagt op een zandlaag.', 'Square concrete driven pile with a wider foot, which carries more on a layer of sand.'], '17.21', 350, '380-540',
    [B, size('bv', 'b_v', 'Breedte voet', 'Foot width'), size('hv', 'h_v', 'Hoogte voet', 'Foot height'), ...STRANDS.slice(0, 2), ...PILE, ...STRANDS.slice(2)],
    [node('voetdoorsnede', 'rectangle', { b: 'bv', h: 'bv' }), standing('voet', 'voetdoorsnede', TOE, 'hv', 'beton-prefab'), node('doorsnede', 'rectangle', { b: 'b', h: 'b' }), standing('paal', 'doorsnede', `${TOE} + hv`, 'L - hs - hv', 'beton-prefab'), head('doorsnede', 'beton-prefab'), ...prestressed('square', 'b')],
    [[380, 540], [380, 650], [400, 690]].map(([b, bv]) => type(`Heipaal ${b} met voet ${bv}`, `Driven pile ${b} with foot ${bv}`, { b, bv, hv: 600, n: 12, ds: 9.3 }, [`${b}/${bv}`, `paal ${b}`, 'verzwaarde punt'], `${b}-${bv}`)), [REPORT], 'De maten komen uit één project en zijn geen leverreeks. Het aantal strengen en de wapening van de voet zijn een aanname of niet getekend; de fabrikant bepaalt ze.', 'beton-prefab'),
  { ...pile('houten-paal', ['Houten paal', 'Timber pile'], ['Ronde vuren paal die naar de punt toe dunner wordt en onder het laagste grondwater blijft.', 'Round softwood pile that tapers to its tip and stays below the lowest groundwater.'], '17.21', 300, 'd140',
    [DP, size('dk', 'd_k', 'Diameter paalkop', 'Head diameter', { role: 'computed' }), free('L', 'L', 'Paallengte', 'Pile length', 3000, 500)], [turnUp('paal', [['-L', 0], [0, 0], [0, 'dk/2'], ['-L', 'dp/2']], 'hout-vuren')],
    [100, 120, 140, 160].map((dp) => type(`Houten paal, punt ${dp}`, `Timber pile, tip ${dp}`, { dp }, [`Ø${dp}`, `heipaal hout ${dp}`], `d${dp}`)), [DELFT], 'De paal wordt 7,5 mm per meter dikker naar de kop. Punten van 90 tot 160 mm komen voor; de stappen zijn een keuze. De betonnen oplanger is niet getekend.', 'hout-vuren'), formulas: [{ parameter: 'dk', expression: 'dp + 0.0075 * L' }] },
  pile('stalen-h-paal', ['Stalen H-paal', 'Steel H pile'], ['Gewalst breedflensprofiel met even dikke flenzen en lijf, als heipaal.', 'Rolled wide-flange section with flanges and web of equal thickness, as a driven pile.'], '17.21', 300, 'hp-305x110',
    [H, B, size('tw', 't_w', 'Lijfdikte', 'Web thickness'), size('tf', 't_f', 'Flensdikte', 'Flange thickness'), size('r', 'r', 'Afronding', 'Fillet radius'), ...PILE],
    [node('doorsnede', 'iShape', { h: 'h', b: 'b', tw: 'tw', tf: 'tf', r: 'r', r2: 0, slope: 0 }), standing('paal', 'doorsnede', TOE, 'L - hs', 'staal'), head('doorsnede', 'staal')],
    HP.map(([name, h, b, tw, tf, A]) => type(`HP ${name}`, `HP ${name}`, { h, b, tw, tf, r: fillet(h, b, tw, tf, A) }, [`HP ${name}`, `HP${name.replaceAll(' ', '')}`], `hp-${name.replaceAll(' ', '')}`)), [STEEL], 'De afronding volgt uit de oppervlakte in de catalogus. Dit is een keuze uit de reeks.', 'staal'),
  pile('micropaal', ['Micropaal', 'Micropile'], ['Dunne paal van een doorgaande draadstaaf in een groutlichaam, met een plaat en moer in de fundering.', 'Slender pile of a continuously threaded bar in a grout body, with a plate and nut in the foundation.'], '17.12', 350, 'd50',
    [size('ds', 'd_s', 'Diameter staaf', 'Bar diameter'), size('sw', 's_w', 'Sleutelwijdte moer', 'Width across flats'), size('m', 'm', 'Hoogte moer', 'Nut height'), size('bp', 'b_p', 'Breedte plaat', 'Plate width'), size('tp', 't_p', 'Dikte plaat', 'Plate thickness'), free('dg', 'd_g', 'Diameter groutlichaam', 'Grout body diameter', 200, 80), free('L', 'L', 'Paallengte', 'Pile length', 3000, 500), free('hk', 'h_k', 'Staaf in de fundering', 'Bar in the foundation', 400, 100)],
    [turnUp('grout', [['-L', 0], ['-L + 100', 0], ['-L + 100', 'ds/2'], [0, 'ds/2'], [0, 'dg/2'], ['-L', 'dg/2']], 'mortel-cement'), disc('staafdoorsnede', 'ds'), standing('staaf', 'staafdoorsnede', '-L + 100', 'L - 100 + hk', 'betonstaal-b500', { ifc: 'IfcReinforcingBar' }),
      node('plaat', 'box', { x0: '-bp/2', x1: 'bp/2', y0: '-bp/2', y1: 'bp/2', z0: 'hk - m - tp - 30', z1: 'hk - m - 30' }, { material: 'staal' }), node('moer', 'turnUp', { section: [['hk - m - 30', 'ds/2'], ['hk - 30', 'ds/2'], ['hk - 30', 'sw/2'], ['hk - m - 30', 'sw/2']] }, { material: 'staal', ifc: 'IfcMechanicalFastener' })],
    [[28, 46, 55, 100, 25], [32, 55, 60, 110, 25], [40, 65, 70, 140, 35], [50, 80, 85, 175, 40], [63.5, 100, 90, 220, 50]].map(([ds, sw, m, bp, tp]) => type(`Micropaal, staaf ${String(ds).replace('.', ',')}`, `Micropile, bar ${ds}`, { ds, sw, m, bp, tp }, [`Ø${ds}`, 'draadstaafpaal', 'ankerpaal', 'trekpaal'], `d${String(ds).replace('.', '-')}`)), [BARSTEEL], 'De diameter van het groutlichaam is een aanname. De moer is rond getekend, de schroefdraad en de afstandhouders zijn niet getekend.', 'mortel-cement'),
];

// Trapezoidal sheet: the outside is the line of the catalogue, the inside lies one thickness further.
const X = { top: 'm/2', topIn: 'm/2 - t * tan(a/2)', foot: 'm/2 + (h - t) / tan(a)', footIn: 'm/2 - t * tan(a/2) + (h - t) / tan(a)' };
const PAL = [['-b/2', 0], [`-(${X.footIn})`, 0], [`-(${X.topIn})`, 'h - t'], [X.topIn, 'h - t'], [X.footIn, 0], ['b/2', 0], ['b/2', 't'], [X.foot, 't'], [X.top, 'h'], [`-${X.top}`, 'h'], [`-(${X.foot})`, 't'], ['-b/2', 't']];
const COLDFORMED = [['PAL 3030', 3, 660, 89, 41, 260], ['PAL 3040', 4, 660, 90, 41, 260], ['PAL 3050', 5, 660, 91, 41, 260], ['PAL 3130', 3, 711, 125, 79, 350], ['PAL 3140', 4, 711, 126, 79, 350], ['PAL 3150', 5, 711, 127, 79, 350], ['PAL 3260', 6, 700, 149, 61, 299], ['PAL 3270', 7, 700, 150, 61, 299], ['PAL 3280', 8, 700, 151, 61, 299], ['PAL 3290', 9, 700, 152, 61, 299],
  ['PAU 2240', 4, 921, 252, 48, 252], ['PAU 2250', 5, 921, 253, 48, 252], ['PAU 2260', 6, 921, 254, 48, 252], ['PAU 2440', 4, 813, 293, 60, 252], ['PAU 2450', 5, 813, 294, 60, 252], ['PAU 2460', 6, 813, 295, 60, 252], ['PAU 2760', 6, 804, 295, 60, 252], ['PAU 2770', 7, 804, 296, 60, 252], ['PAU 2780', 8, 804, 297, 60, 252]];
export const SHEETS = [{
  ...family('damwand-koudgevormd', ['Koudgevormde damwandplank', 'Cold-formed sheet pile'], ['Lichte damwandplank van gezet staal, voor sleuven en lage keringen.', 'Light sheet pile of folded steel, for trenches and low retaining walls.'], '16-fundering', 'sheetpiles', 'IfcPile', 'Een damwand heeft in de NL-SfB geen eigen code.', 300, 'pal-3260',
    [B, H, size('t', 't', 'Dikte', 'Thickness'), size('m', 'b_m', 'Breedte middenvlak', 'Width of the middle face'), { name: 'a', symbol: 'α', kind: 'number', unit: 'deg', role: 'fixed', minimum: 1, maximum: 89, names: T('Hoek van de schuine vlakken', 'Angle of the sloping faces') }, free('L', 'L', 'Lengte', 'Length', 500, 10)],
    [node('doorsnede', 'outline', { loops: PAL }), upright('plank', 'staal')], COLDFORMED.map(([name, t, b, h, a, m]) => type(name, name, { b, h, t, m, a }, [name, name.replaceAll(' ', ''), 'sleufbekisting'])), '', 'De haken aan de zijkanten en de afrondingen van de zetlijnen zijn niet getekend; daardoor weegt het model minder dan de plank.', 'staal'), sources: [COLD],
}];

export const FAMILIES = [...PILES, ...SHEETS];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-piles.mjs')) writeFamilies(FAMILIES);
