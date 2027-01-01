// Parts from the catalogues and CAD drawings of makers, and floors that are only found in older
// buildings: corner, straight and king sections for sheet pile walls, the Deltabeam, a sandwich panel,
// a twin wall, copings, and floors of hollow bricks.
//   node tools/library/import-maker-parts.mjs
import { readFileSync } from 'node:fs';
import { box, no, size, steep, tidy, whole, wide, yes } from './climate.mjs';
import { IFC, SFB, node, type, writeFamilies } from './import-library-parts.mjs';
import { shown } from './import-upgrade-building.mjs';
import { rods } from './machines.mjs';
import { both, range, set, ware } from './paints.mjs';
import { sideways } from './shapes.mjs';
import { copingOutline } from './src/sills.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(`./sources/${path}.json`, import.meta.url), 'utf8'));
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const from = (s, use) => ({ name: s.source, url: s.url, consulted: s.consulted, use });
const number = (name, symbol, unit, nl, en) => ({ name, symbol, kind: 'number', unit, role: 'fixed', names: T(nl, en) });
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const [B, H] = [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height')];

// --- Sections for sheet pile walls --------------------------------------------------------------
const WALLS = read('arcelormittal/accessories');
const MAKER = 'ArcelorMittal';
const GROUND = 'De NL-SfB geldt voor gebouwen; voor grond-, weg- en waterbouw staat hier de code van NLCS.';
const SECTION = [B, H, number('A', 'A', 'cm2', 'Oppervlakte', 'Area'), number('G', 'G', 'kg/m', 'Massa', 'Mass')];
/** Rolled sections with the outline of the maker's drawing, standing with their top at z = 0. */
const rolled = (id, key, name, text, label, words, preview, long, note) => ({
  id, name, text, folder: 'grondkering', category: 'sheetpiles', lod: 300, preview, material: 'staal', classification: [IFC('IfcPile'), { system: 'NL-SfB 2005', reason: GROUND }],
  parameters: [...SECTION, wide('L', 'L', 'Lengte', 'Length', long, 500, 40000)],
  nodes: [node('vorm', 'typeProfile', {}, { name: 'doorsnede' }), node('profiel', 'standing', { z0: '-L', length: 'L' }, { profile: 'vorm', material: 'staal' })],
  types: Object.entries(WALLS[key]).map(([found, { b, h, A, outline }]) => {
    const said = label(found);
    return { id: slug(said), name: said, names: T(said, said), values: { b, h, A, G: Math.round(A * 7.85) / 10 }, aliases: [...new Set([found, said.replaceAll(' ', ''), ...words])], shape: { regions: [], profiles: [{ name: 'doorsnede', loops: [outline.map(([x, y]) => [x, y, 0])] }] }, product: { manufacturer: MAKER, article: said } };
  }),
  sources: [from(WALLS, 'De doorsnede per profiel')], note: `${note} De massa volgt uit de oppervlakte van de getekende doorsnede.`,
});
const spaced = (n) => n.replace(/^(C|Delta|Omega|AS|HZ|RH|RZD|RZU)(?=\d)/, '$1 ');
const sections = [
  rolled('damwand-hoekprofiel', 'corner', ['Hoekprofiel voor damwand', 'Corner section for sheet piles'], ['Gewalst profiel met sloten, waarmee twee damwandplanken onder een hoek aan elkaar komen.', 'Rolled section with interlocks, that joins two sheet piles at an angle.'], spaced, ['hoekslot', 'hoekprofiel', 'koppelprofiel', 'corner section'], 'omega-18', 6000, 'Het hoekprofiel wordt aan een van de planken gelast; welke hoek mogelijk is, staat in de catalogus van de fabrikant.'),
  rolled('damwand-as500', 'straight', ['Vlakke damwand AS 500', 'Straight web sheet pile AS 500'], ['Vlakke damwandplank voor ronde cellen die met grond gevuld worden; de sloten nemen de ringtrek op.', 'Straight sheet pile for circular cells that are filled with soil; the interlocks take the hoop tension.'], (n) => `AS 500-${n.split('-')[1].replace('.', ',')}`, ['vlakke damwand', 'cellendam', 'cofferdam'], 'as-500-12-0', 10000, 'Eén plank is 500 mm breed gemeten tussen de sloten; b is de maat over alles. Het getal is de dikte van het lijf.'),
  rolled('damwand-hz', 'king', ['HZ-profiel voor een combiwand', 'HZ king pile for a combined wall'], ['Zwaar H-profiel met aangewalste ribben voor de sloten, als hoofdprofiel in een diepe kademuur.', 'Heavy H section with rolled ribs for the interlocks, as the main pile in a deep quay wall.'], (n) => n.replace(/^HZ(\d+)([A-D])$/, 'HZ $1 $2'), ['HZ-wand', 'combiwand', 'king pile', 'kademuur'], 'hz-775-a', 15000, 'Dit is een oudere reeks; vraag de leverbare maten op bij de fabrikant.'),
  rolled('damwand-hz-slot', 'connector', ['Slotprofiel voor een HZ-wand', 'Connector for an HZ wall'], ['Gewalst slot dat over de rib van een HZ-profiel schuift en de tussenplank vasthoudt.', 'Rolled connector that slides over the rib of an HZ pile and holds the sheet pile in between.'], spaced, ['HZ-slot', 'koppelslot', 'connector'], 'rh-16', 15000, 'Dit is een oudere reeks; vraag de leverbare maten op bij de fabrikant.'),
];

// --- Deltabeam ----------------------------------------------------------------------------------
const DELTA = read('peikko/deltabeam');
const DELTA_PARAMETERS = [size('bo', 'B', 'Breedte onderplaat', 'Width of the bottom plate'), size('b1', 'b_1', 'Vrije rand voor de vloer', 'Ledge for the floor'), size('b2', 'b_2', 'Breedte bovenplaat', 'Width of the top plate'), size('h', 'h', 'Hoogte boven de onderplaat', 'Height above the bottom plate'), size('d', 'd', 'Diameter gaten', 'Diameter of the holes'), steep('hoek', 'α', 'Helling van het lijf', 'Slope of the web'),
  wide('L', 'L', 'Lengte', 'Length', 3000, 600, 13500), wide('t2', 'd_2', 'Dikte onderplaat', 'Bottom plate thickness', 10, 5, 30), wide('t1', 'd_1', 'Dikte bovenplaat', 'Top plate thickness', 10, 5, 40), wide('tw', 't_w', 'Dikte lijf', 'Web thickness', 6, 5, 10), no('bv', 'b_v', 'Vulbeton tonen', 'Show the concrete filling')];
const plates = (edge) => [box('onderplaat', [0, 'L'], edge ? ['-b1', 'bo - b1'] : ['-bo / 2', 'bo / 2'], ['-t2', 0], 'staal'), box('bovenplaat', [0, 'L'], edge ? ['bo - b1 - 20 - b2', 'bo - b1 - 20'] : ['-b2 / 2', 'b2 / 2'], ['h - t1', 'h'], 'staal')];
const disc = range(24).map((i) => (-i * Math.PI) / 12).map((a) => [(Math.cos(a) / 2).toFixed(5), (Math.sin(a) / 2).toFixed(5)]);
/**
 * A leaning web with round holes 300 mm apart, 57 mm from its top. It is made across the beam, leans over
 * and then turns a quarter; `side` is where its foot lies: 1 at +y, -1 at -y.
 */
const leaning = (id, foot, side) => {
  const long = 'h / cos(hoek)'; const x0 = side > 0 ? '-tw' : 0;
  const panel = (name, from, to, holes = []) => sideways(name, [[[from, 0], [to, 0], [to, long], [from, long]], ...holes], x0, 'tw', 'staal');
  return set(`${id}-stand`, { lean: `${side} * hoek`, swing: 90, dx: 'L / 2', dy: foot },
    set(`${id}-rij`, { countY: 'gn', stepY: 300, dy: '-(gn - 1) * 150' }, panel(id, -150, 150, [disc.map(([y, z]) => [`${y} * d`, `${long} - 57 - d / 2 + ${z} * d`])])),
    both((s, i) => panel(`${id}-eind-${i + 1}`, s > 0 ? 'gn * 150' : '-L / 2', s > 0 ? 'L / 2' : '-gn * 150')));
};
const FILLED = 'De onderplaat is volgens de fabrikant 5 tot 30 mm dik; de ingevulde dikten van de platen en het lijf zijn een voorbeeld. Peikko berekent elke ligger.';
const count = { name: 'gn', symbol: 'n', kind: 'integer', unit: '1', role: 'computed', names: T('Aantal gaten per lijf', 'Number of holes per web') };
const delta = (id, edge, name, text) => ({
  id, name, text, folder: '28-draagconstructie', category: 'beams', lod: 350, preview: slug((edge ? DELTA.edge : DELTA.both)[3][0]), material: 'staal', classification: [IFC('IfcBeam'), SFB('28.11')],
  parameters: [...DELTA_PARAMETERS, count], formulas: [{ parameter: 'gn', expression: 'max(1, round((L - 1) / 300 - 0.5))' }],
  nodes: [plates(edge),
    edge ? [leaning('lijf-vloer', 0, -1), box('lijf-rand', [0, 'L'], ['bo - b1 - 20 - tw', 'bo - b1 - 20'], [0, 'h - t1'], 'staal')] : both((s, i) => leaning(`lijf-${i + 1}`, `${s} * (bo / 2 - b1)`, s)),
    shown('vulling', 'bv', sideways('vulbeton', [edge ? [['tw + 1', 1], ['bo - b1 - 21 - tw', 1], ['bo - b1 - 21 - tw', 'h - t1 - 1'], ['bo - b1 - 19 - b2', 'h - t1 - 1']] : [['b1 - bo / 2 + tw + 1', 1], ['bo / 2 - b1 - tw - 1', 1], ['b2 / 2 - 1', 'h - t1 - 1'], ['1 - b2 / 2', 'h - t1 - 1']]], 0, 'L', 'beton')),
  ].flat(9).filter(Boolean),
  types: (edge ? DELTA.edge : DELTA.both).map(([n, bo, b1, b2, h, d]) => ({ ...type(`Deltabeam ${n}`, `Deltabeam ${n}`, { bo, b1, b2, h, d, hoek: Math.round((Math.atan((edge ? bo - b1 - 20 - b2 - 6 : bo / 2 - b1 - b2 / 2 - 6) / h) * 18000) / Math.PI) / 100 }, [n, n.replace('-', ' '), 'geïntegreerde ligger', 'hoedligger', 'slimfloor', 'Peikko'], slug(n)), product: { manufacturer: 'Peikko', article: n } })),
  sources: [from(DELTA, 'De standaardmaten per profiel')], note: FILLED,
});
const beams = [
  delta('deltabeam', false, ['Deltabeam, type D', 'Deltabeam, type D'], ['Stalen ligger in de dikte van de vloer, die met beton gevuld wordt; de vloer ligt aan twee kanten op de onderplaat.', 'Steel beam within the depth of the floor, filled with concrete; the floor rests on the bottom plate at both sides.']),
  delta('deltabeam-rand', true, ['Deltabeam, randligger type DR', 'Deltabeam, edge beam type DR'], ['Stalen randligger in de dikte van de vloer, met de vloer aan één kant en een recht lijf aan de gevelkant.', 'Steel edge beam within the depth of the floor, with the floor at one side and a straight web at the facade.']),
];

// --- Panels and walls ---------------------------------------------------------------------------
const TEK = { source: 'Kingspan, technisch datablad TEK Bouwsysteem, mei 2018', url: 'https://www.kingspan.com/nl/nl/', consulted: '2027-01-01' };
const sip = {
  id: 'sip-paneel-kingspan-tek', name: ['SIP-paneel Kingspan TEK', 'SIP panel Kingspan TEK'], text: ['Dragend sandwichpaneel voor gevel en dak: twee platen OSB/3 met een kern van hard schuim ertussen.', 'Load-bearing sandwich panel for walls and roofs: two sheets of OSB/3 with a core of rigid foam between.'],
  folder: '21-wanden', category: 'walls', lod: 300, preview: 'tek-172', material: 'hout-plaatmateriaal-osb', classification: [IFC('IfcWall'), SFB('21.2')],
  parameters: [size('d', 'd', 'Dikte', 'Thickness'), size('f', 'f', 'Diepte van de infrezing', 'Depth of the groove'), wide('b', 'b', 'Breedte', 'Width', 1220, 200, 1220), wide('L', 'L', 'Lengte', 'Length', 2700, 200, 7400), wide('to', 't_o', 'Dikte OSB', 'OSB thickness', 15, 15, 15), no('kv', 'k_v', 'Koppelveer tonen', 'Show the spline')],
  nodes: [
    both((s, i) => box(`osb-${i + 1}`, ['-b / 2', 'b / 2'], s > 0 ? ['d - to', 'd'] : [0, 'to'], [0, 'L'], 'hout-plaatmateriaal-osb')), box('kern', ['f - b / 2', 'b / 2 - f'], ['to', 'd - to'], [0, 'L'], 'isolatie-pur'),
    shown('koppelveer', 'kv', box('veer', ['b / 2 - f + 1', 'b / 2 + f - 1'], ['to + 1', 'd - to - 1'], [0, 'L'], 'isolatie-pur')),
  ].flat(9),
  types: [[142, 50, '5,0'], [172, 40, '7,0']].map(([d, f, rc]) => ({ ...type(`Kingspan TEK ${d} mm`, `Kingspan TEK ${d} mm`, { d, f }, [`TEK ${d}`, 'SIP', 'SIPS', 'sandwichpaneel', `Rc ${rc}`], `tek-${d}`), product: { manufacturer: 'Kingspan', article: `TEK ${d}` } })),
  sources: [from(TEK, 'Dikten, breedte, lengte, opbouw en infrezing')], note: 'Het datablad geeft een warmtegeleiding van de kern van 0,024 W/(m·K) en een gewicht van 24 kg/m². De genoemde Rc-waarde geldt voor een hele gevelopbouw. Stijlen en randhout zijn niet getekend.',
};
const WALL = ['28-prefab-beton', 'walls', '21.2', 'IfcWall', 'beton-prefab', 350];
const SEE = 'De maten zijn gangbare voorbeelden; de constructeur en de fabrikant bepalen de schillen, de tralies en de wapening.';
const girder = (x) => [['4 + ds1 / 2', -1], ['d - 4 - ds2 / 2', 1]].map(([y], i) => rods(`tralie-langs-${i + 1}`, [[[x, y, 50], [x, y, 'H - 50']]], 10, 'betonstaal-b500', 8));
const twin = ware(WALL, 'schilwand', ['Schilwand, holle wand', 'Twin wall'], ['Twee dunne betonschillen met tralieliggers ertussen, die op de bouwplaats met beton gevuld worden; veel gebruikt voor kelders.', 'Two thin concrete leaves with lattice girders in between, that are filled with concrete on site; often used for basements.'],
  [size('d', 'd', 'Dikte wand', 'Wall thickness'), size('ds1', 'd_s1', 'Dikte schil A', 'Thickness of leaf A'), size('ds2', 'd_s2', 'Dikte schil B', 'Thickness of leaf B'), wide('b', 'b', 'Breedte', 'Width', 2400, 600, 8000), wide('H', 'H', 'Hoogte', 'Height', 2800, 600, 4000), wide('a', 'a', 'Afstand tralieliggers', 'Spacing of the lattice girders', 600, 300, 900), yes('tr', 't_r', 'Tralieliggers tonen', 'Show the lattice girders'), no('vu', 'v_u', 'Vulbeton tonen', 'Show the concrete filling')],
  [
    box('schil-a', ['-b / 2', 'b / 2'], [0, 'ds1'], [0, 'H'], 'cast'), box('schil-b', ['-b / 2', 'b / 2'], ['d - ds2', 'd'], [0, 'H'], 'cast'),
    shown('tralies-aan', 'tr', set('tralies', { countX: 'round(b / a)', stepX: 'a', dx: '-(round(b / a) - 1) * a / 2' }, girder(0), both((s) => s).map((s, i) => set(`diagonalen-${i + 1}`, { countZ: 'round((H - 100) / 200 - 0.5)', stepZ: 200, dz: 50 }, rods(`diagonaal-${i + 1}`, [s > 0 ? [[0, '4 + ds1 / 2', 0], [0, 'd - 4 - ds2 / 2', 100]] : [[0, 'd - 4 - ds2 / 2', 100], [0, '4 + ds1 / 2', 200]]], 6, 'betonstaal-b500', 6))))),
    shown('vulling', 'vu', box('vulbeton', ['-b / 2', 'b / 2'], ['ds1 + 0.5', 'd - ds2 - 0.5'], [0, 'H'], 'stone')),
  ],
  [[200, 50, 50], [240, 50, 50], [250, 60, 60], [300, 60, 60], [350, 60, 60], [400, 70, 70]].map(([d, ds1, ds2]) => type(`Schilwand ${d}, schillen ${ds1} en ${ds2}`, `Twin wall ${d}, leaves ${ds1} and ${ds2}`, { d, ds1, ds2 }, [`${d} mm`, 'holle wand', 'dubbele wand', 'kelderwand', 'hollewandelement'], `d${d}`)),
  { read: false, note: `${SEE} De wapeningsnetten in de schillen zijn niet getekend.` });

// --- Floors in older buildings ------------------------------------------------------------------
const OLD = 'Alleen in bestaande gebouwen.';
const DRAWN = (what) => [{ name: `Werktekening van de leverancier, ${what}`, consulted: '2027-01-01', use: 'De opbouw en de hoofdmaten van de doorsnede' }];
const FLOOR = [IFC('IfcSlab'), { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de vloer in het gebouw.' }];
const CHECK = 'De wanddikte van de stenen en de vorm van de ribben zijn van de tekening geschat. Meet een bestaande vloer altijd in en laat de wapening vaststellen.';
const inMm = (pairs) => pairs.map(([y, z]) => [String(y), String(z)]);
const nehobo = {
  id: 'nehobovloer', name: ['Nehobovloer', 'Nehobo floor'], text: ['Vloer van holle bakstenen elementen die als bekisting dienden, met gewapende betonribben ertussen en een druklaag erop.', 'Floor of hollow clay elements that served as formwork, with reinforced concrete ribs in between and a topping.'],
  folder: '23-vloeren', category: 'floors', lod: 300, preview: 'h125-50', material: 'beton', historic: true, classification: FLOOR,
  parameters: [size('hs', 'h_s', 'Hoogte steen', 'Height of the element'), size('hd', 'h_d', 'Dikte druklaag', 'Thickness of the topping'), whole('n', 'n', 'Aantal stenen', 'Number of elements', 5, 1, 30), wide('L', 'L', 'Lengte', 'Length', 1000, 100, 6000), wide('dw', 'd_w', 'Diameter staaf per rib', 'Bar diameter per rib', 10, 6, 16)],
  nodes: [
    set('stenen', { countY: 'n', stepY: 200, dy: '-(n - 1) * 100' }, sideways('steen', [inMm([[-100, 0], [100, 0], [100, 12], [78, 12], [70, 20], [70, 'hs - 22'], [55, 'hs - 4'], [40, 'hs'], [-40, 'hs'], [-55, 'hs - 4'], [-70, 'hs - 22'], [-70, 20], [-78, 12], [-100, 12]]), inMm([[-57, 18], [-51, 12], [51, 12], [57, 18], [57, 'hs - 22'], [47, 'hs - 12'], [-47, 'hs - 12'], [-57, 'hs - 22']])], 0, 'L', 'metselwerk-baksteen'),
      // Half a rib at either side of each element, and the topping above it.
      sideways('beton', [inMm([[-100, 12.5], [-78.5, 12.5], [-70.5, 20.5], [-70.5, 'hs - 21.5'], [-55, 'hs - 3.5'], [-40, 'hs + 0.5'], [40, 'hs + 0.5'], [55, 'hs - 3.5'], [70.5, 'hs - 21.5'], [70.5, 20.5], [78.5, 12.5], [100, 12.5], [100, 'hs + hd'], [-100, 'hs + hd']])], 0, 'L', 'beton')),
    set('staven', { countY: 'n + 1', stepY: 200, dy: '-n * 100' }, rods('ribstaaf', [[[0, 0, 32], ['L', 0, 32]]], 'dw', 'betonstaal', 8)),
  ].flat(9),
  types: [[60, 40], [125, 40], [125, 50]].map(([hs, hd]) => type(`Nehobovloer, steen ${hs} hoog, druklaag ${hd}`, `Nehobo floor, element ${hs} high, topping ${hd}`, { hs, hd }, ['Nehobo', 'bekistingsteen', 'stenen vloer', 'holle baksteenvloer', `${hs}+${hd}`], `h${hs}-${hd}`)),
  sources: DRAWN('Nehobovloeren, jaren zestig'), note: `${OLD} De stenen liggen hart op hart 200 mm. ${CHECK}`,
};
const thermosite = {
  id: 'thermositevloer', name: ['Thermositevloer', 'Thermosite floor'], text: ['Vloer van holle elementen van 30 bij 30 cm, met gewapende betonribben ertussen en een druklaag erop.', 'Floor of hollow elements of 30 by 30 cm, with reinforced concrete ribs in between and a topping.'],
  folder: '23-vloeren', category: 'floors', lod: 300, preview: 'h100-40', material: 'beton', historic: true, classification: FLOOR,
  parameters: [size('hs', 'h_s', 'Hoogte element', 'Height of the element'), size('hd', 'h_d', 'Dikte druklaag', 'Thickness of the topping'), whole('n', 'n', 'Aantal elementen', 'Number of elements', 3, 1, 20), wide('L', 'L', 'Lengte', 'Length', 1200, 300, 6000), wide('dw', 'd_w', 'Diameter staaf per rib', 'Bar diameter per rib', 10, 6, 16)],
  nodes: [
    set('elementen', { countY: 'n', stepY: 300, dy: '-(n - 1) * 150' }, sideways('element', [inMm([[-150, 0], [150, 0], [150, 14], [115, 14], [112, 'hs'], [-112, 'hs'], [-115, 14], [-150, 14]]), ...both((s) => inMm([[6, 18], [100, 18], [98, 'hs - 14'], [8, 'hs - 14']].map(([y, z]) => [s * y, z])))], 0, 'L', 'beton-prefab'),
      sideways('beton', [inMm([[-150, 14.5], [-115.5, 14.5], [-112.5, 'hs + 0.5'], [112.5, 'hs + 0.5'], [115.5, 14.5], [150, 14.5], [150, 'hs + hd'], [-150, 'hs + hd']])], 0, 'L', 'beton')),
    set('staven', { countY: 'n + 1', stepY: 300, dy: '-n * 150' }, rods('ribstaaf', [[[0, 0, 32], ['L', 0, 32]]], 'dw', 'betonstaal', 8)),
  ].flat(9),
  types: [[100, 40], [130, 40]].map(([hs, hd]) => type(`Thermositevloer, element ${hs} hoog, druklaag ${hd}`, `Thermosite floor, element ${hs} high, topping ${hd}`, { hs, hd }, ['Thermosite', 'holle elementen', 'combinatievloer', `${hs}+${hd}`], `h${hs}-${hd}`)),
  sources: DRAWN('Thermositevloeren, 1959'), note: `${OLD} De elementen liggen hart op hart 300 mm en zijn hier als één doorgaand stuk getekend. ${CHECK}`,
};

// --- Copings ------------------------------------------------------------------------------------
const ROVAL = read('roval/sills');
const WIDTHS = [100, 150, 200, 250, 300, 350, 400];
const coping = {
  id: 'muurafdekking-roval', name: ['Muurafdekking, Roval', 'Wall coping, Roval'], text: ['Gezette aluminium kap op een vrijstaande muur of dakrand, in acht modellen.', 'Folded aluminium cap on a free-standing wall or parapet, in eight models.'],
  folder: '21-wanden', category: 'masonry', lod: 300, preview: 'type-d-200', material: 'metaal-aluminium', classification: [IFC('IfcCovering'), SFB('21.1')],
  parameters: [size('bm', 'b_m', 'Muurbreedte', 'Wall width'), size('bp', 'b_p', 'Profielbreedte', 'Profile width'), size('t', 't', 'Dikte', 'Thickness'), wide('L', 'L', 'Lengte', 'Length', 1000, 50, 4000)],
  nodes: [node('vorm', 'typeProfile', {}, { name: 'doorsnede' }), node('kap', 'piece', { x0: 0, length: 'L', dz: 0 }, { profile: 'vorm', material: 'metaal-aluminium' })],
  types: Object.entries(ROVAL.copings.types).flatMap(([model, form]) => WIDTHS.map((bm) => ({
    ...type(`Muurafdekking Roval type ${model}, muur ${bm}`, `Wall coping Roval type ${model}, wall ${bm}`, { bm, bp: bm + form.extra, t: ROVAL.copings.t }, [`type ${model}`, `muur ${bm}`, 'muurafdekker', 'muurkap', 'afdekkap', 'ezelsrug aluminium'], `type-${model.toLowerCase()}-${bm}`),
    shape: { regions: [], profiles: [{ name: 'doorsnede', loops: [copingOutline({ ...ROVAL.copings, ...form, bm })] }] }, product: { manufacturer: ROVAL.maker, article: `Type ${model}` },
  }))),
  sources: [{ name: ROVAL.copings.source, url: 'https://www.roval.nl/', consulted: '2027-01-01', use: 'De acht modellen met hun maten' }],
  note: 'z = 0 is de bovenkant van de muur, en de muur staat midden onder y = 0. De profielbreedte volgt uit de muurbreedte volgens de tekening van de fabrikant; de reeks muurbreedten is een eigen keuze. De klemmen onder de kap zijn niet getekend.',
};

export const FAMILIES = tidy([...sections, ...beams, sip, twin, nehobo, thermosite, coping]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-maker-parts.mjs')) writeFamilies(FAMILIES);
