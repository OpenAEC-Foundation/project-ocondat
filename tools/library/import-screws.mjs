// Makes the screws and bolts: wood, drywall, sheet metal, frame and decking screws, and
// bolts. A size also holds the packages it is sold in, each a node of its own,
// so that a price in another library can point at a package.
//   node tools/library/import-screws.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-23';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const nl = (v) => String(v).replace('.', ',');
const round = (v) => Math.round(v * 100) / 100;
const page = (name, url, use) => ({ name, url, consulted: DATE, use });

const DIN = page('fasten.it', 'https://fasten.it/norms/norm/din_7505', 'Spoed en kophoogte');
const HEADS = page('Kangaroo', 'https://kangaroo.uk.net/product/chipboard-screw', 'Kopdiameter en lengten van 3, 4, 5 en 6 mm');
const SPAX = page('Klium', 'https://www.klium.be/nl/spax-1197000450403-spaanplaatschroef-45-x-40-mm-voldraad-verzonken-kop-t-star-plus-t20-roestvast-staal-a2-181040', 'Kop, kern en draadlengte van 4,5 x 40');
const SPAX5 = page('Klium', 'https://www.klium.nl/nl/spax-1197000500453-spaanplaatschroef-5-x-45-mm-voldraad-verzonken-kop-t-star-plus-t20-roestvast-staal-a2-181092', 'Kop, kern en draadlengte van 5 x 45');
const WOOD80 = page('Elektramat', 'https://www.elektramat.nl/woodies-spaanplaatschroeven-tx20-met-verzonken-platkop-5-0x80-50mm-deeldraad-per-200-stuks-61550511', 'Draadlengte en verpakking van 5 x 80');
const WOOD40 = page('Elektramat', 'https://www.elektramat.nl/dynaplus-spaanplaatschroeven-tx25-met-verzonken-platkop-5-0x40mm-voldraad-per-200-stuks-0281-01-41601', 'Verpakking van 5 x 40');
const BOX4 = page('Praxis', 'https://www.praxis.nl/ijzerwaren/technische-bevestigingsmaterialen/schroeven/universele-schroeven/spax-universele-schroef-t-star-verzonken-kop-torx-t20-4x40mm-200-stuks/4364923', 'Verpakking van 4 x 40');
const BOX5 = page('Praxis', 'https://www.praxis.nl/ijzerwaren/technische-bevestigingsmaterialen/schroeven/universele-schroeven/spax-universele-schroef-t-star-verzonken-kop-torx-t20-5x70mm-100-stuks/4364991', 'Verpakking van 5 x 70');
const PGB = page('PGB-Europe', 'https://www.pgb-europe.com/en-gb/77275/drywall-scr-type-s-350x25-phos-b-1000', 'Kopdiameter en verpakking van 3,5 x 25');
const RECA = page('RECA', 'https://shop.recanorm.de/Drywall-screws-double-start-thread-TMN-collated/0189039025.sku/en/US/EUR', 'Kopdiameter, banden en verpakking van 3,9 x 25 op band');
const RENT = page('Euro Rent', 'https://www.eurorent.be/?p=5876', 'Banden en verpakking van 3,9 x 35 op band');
const LOOSE = page('Hornbach', 'https://www.hornbach.nl/p/dresselhaus-gipsplaatschroef-fijne-draad-kruiskop-3-9x35-mm-phillips-ph2-staal-gefosfateerd-1000-stuks/3831017/', 'Maten en verpakking van 3,9 mm, los');
const SCREWFIX = page('Screwfix', 'https://www.screwfix.com/p/easydrive-bzp-bugle-head-twin-thread-uncollated-drywall-screws-3-5-x-42mm-1000-pack/82101', 'Verpakking van 3,5 x 42');

const size = (name, symbol, nlName, enName, more = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nlName, enName), ...more });
const D = size('d', 'd', 'Diameter', 'Diameter', { ifc: 'NominalDiameter' });
const L = size('l', 'l', 'Lengte', 'Length', { ifc: 'NominalLength' });
const PARAMETERS = [D, L, size('dk', 'd_k', 'Kopdiameter', 'Head diameter'), size('k', 'k', 'Kophoogte', 'Head height'), size('di', 'd_1', 'Kerndiameter', 'Core diameter'), size('p', 'p', 'Spoed', 'Pitch'), size('ld', 'l_d', 'Draadlengte', 'Thread length', { role: 'instance' })];
const DRIVE = (maat) => ({ name: 'bit', kind: 'choice', unit: '1', role: 'fixed', choices: maat, names: T('Bit', 'Bit') });
const WIDE = size('a', 'a', 'Grootste maat uitsparing', 'Largest size of the recess');
const input = (values, texts) => [...Object.entries(values).map(([name, v]) => ({ name, expression: String(v) })), ...Object.entries(texts).map(([name, text]) => ({ name, text }))];
const screw = (id, material, head, drive, more = {}) => ({ id, type: 'screw@1', inputs: input({ d: 'd', core: 'di', shank: '0.72 * d', dk: 'dk', k: 'k', length: 'l', thread: 'ld', pitch: 'p', size: 'a', ...more }, { material, head, drive }) });

/** A package: how many of what, and who sells it so. `within` is the package it holds, else it holds the screw itself. */
const pack = (id, unit, quantity, source, name, within) => ({ id, unit, quantity, source, name, within });
const box = (n, source) => pack(`doos-${n}`, 'doos', n, source, [`Doos van ${n} stuks`, `Box of ${n}`]);

// Per diameter: head, head height, core, pitch, bit and its size, lengths. The cores of 4.5 and 5 mm come from a source, the others follow their ratio.
const WOOD = [
  [3, 5.9, 1.9, 1.9, 1.35, 'TX10', 2.8, [12, 16, 20, 25, 30, 35, 40, 45, 50]],
  [3.5, 7, 2.1, 2.2, 1.6, 'TX15', 3.35, [16, 20, 25, 30, 35, 40, 50]],
  [4, 7.9, 2.5, 2.6, 1.8, 'TX20', 3.95, [16, 20, 25, 30, 35, 40, 45, 50, 60, 70]],
  [4.5, 8.8, 2.7, 2.9, 2, 'TX20', 3.95, [25, 30, 35, 40, 45, 50, 60, 70, 80]],
  [5, 9.7, 3, 3.2, 2.2, 'TX20', 3.95, [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110]],
  [6, 11.6, 3.6, 3.8, 2.6, 'TX30', 5.6, [40, 50, 60, 70, 80, 90, 100, 120]],
];
const BOXES = { '4x40': [box(200, BOX4)], '5x40': [box(200, WOOD40)], '5x70': [box(100, BOX5)], '5x80': [box(200, WOOD80)] };
// Up to 50 mm the thread runs to the head; longer screws have a bare shank. 80/50 and 100/60 are given, the others lie on that line.
const threadOf = (d, k, l) => round(Math.min(l - k, l <= 50 ? l - 1.2 * d : l / 2 + 10));
const id = (d, l) => `${String(d).replace('.', '-')}x${l}`;
const wood = WOOD.flatMap(([d, dk, k, di, p, bit, a, lengths]) => lengths.map((l) => ({
  id: id(d, l), name: [`Schroef ${nl(d)} x ${l}, ${bit}`, `Screw ${d} x ${l}, ${bit}`],
  aliases: [...new Set([`${d}x${l}`, `${nl(d)}x${l}`, `${d.toFixed(1)}x${l}`, `torx ${nl(d)}x${l}`, `spaanplaatschroef ${nl(d)}x${l}`])],
  values: { d, l, dk, k, di, p, ld: threadOf(d, k, l), a, bit }, packages: BOXES[`${d}x${l}`] ?? [],
})));

const BUGLE = [
  [3.5, 25, [box(1000, PGB)]], [3.5, 35, []], [3.5, 42, [box(1000, SCREWFIX)]], [3.9, 25, []], [3.9, 35, [box(1000, LOOSE)]], [3.9, 45, []],
];
const bugle = (d, l) => ({ d, l, dk: d === 3.5 ? 8.25 : 8.5, k: 3, di: round(0.62 * d), p: round(0.4 * d), ld: round(l - 5), a: 4.4, bit: 'PH2' });
const names = (d, l) => [`${d}x${l}`, `${nl(d)}x${l}`, `gipsplaatschroef ${nl(d)}x${l}`];
const drywall = BUGLE.map(([d, l, packages]) => ({ id: id(d, l), name: [`Gipsplaatschroef ${nl(d)} x ${l}`, `Drywall screw ${d} x ${l}`], aliases: [...names(d, l), `snelbouwschroef ${nl(d)}x${l}`], values: bugle(d, l), packages }));
const strips = (source) => [
  pack('band-50', 'band', 50, source, ['Band van 50 stuks', 'Strip of 50']),
  pack('doos-1000', 'doos', 20, source, ['Doos van 20 banden, 1000 stuks', 'Box of 20 strips, 1000 pieces'], 'band-50'),
];
const collated = [[3.9, 25, RECA], [3.9, 35, RENT]].map(([d, l, source]) => ({
  id: id(d, l), name: [`Gipsplaatschroef op band ${nl(d)} x ${l}`, `Collated drywall screw ${d} x ${l}`], aliases: [...names(d, l), `bandschroef ${nl(d)}x${l}`, `schroefautomaat ${nl(d)}x${l}`],
  values: bugle(d, l), packages: strips(source), loose: id(d, l),
}));

const black = 'staal';
const EXAMPLE = 'De spoed, de kern en de uitsparing in de kop zijn een voorbeeld.';
export const FAMILIES = [
  {
    id: 'schroef-torx', name: ['Schroef, Torx met platkop', 'Screw, Torx with countersunk head'], text: ['Schroef voor hout en plaatmateriaal met verzonken kop.', 'Screw for timber and boards with a countersunk head.'], lod: 400, preview: '5x80', material: 'staal-thermisch-verzinkt',
    parameters: [...PARAMETERS, WIDE, DRIVE(['TX10', 'TX15', 'TX20', 'TX30'])], nodes: [screw('schroef', 'staal-thermisch-verzinkt', 'countersunk', 'torx')], types: wood, sources: [DIN, HEADS, SPAX, SPAX5, WOOD80, WOOD40, BOX4, BOX5],
    note: 'Van 4,5 en 5 mm is de kerndiameter opgegeven; de andere volgen dezelfde verhouding. De draadlengte boven 50 mm volgt de lijn van 80/50 en 100/60. Kopdiameter en bit verschillen per merk: 5 mm is er ook met TX25. Vraag de leverancier welke lengten er zijn.',
  },
  {
    id: 'gipsplaatschroef', name: ['Gipsplaatschroef', 'Drywall screw'], text: ['Losse schroef met trompetkop voor gipsplaat op staal of hout.', 'Loose screw with a bugle head for gypsum board on steel or timber.'], lod: 400, preview: '3-9x35', material: black,
    parameters: [...PARAMETERS, WIDE, DRIVE(['PH2'])], nodes: [screw('schroef', black, 'bugle', 'phillips')], types: drywall, sources: [PGB, LOOSE, SCREWFIX, page('GAMMA', 'https://www.gamma.be/assortiment/vis-pour-plaque-de-platre-gamma-3-5x35-phosphate-300-pieces/p/B538334', 'De maat 3,5 x 35')],
    note: `${EXAMPLE} De kophoogte van 3 mm en de draad tot 5 mm onder de bovenkant van de kop zijn aangenomen.`,
  },
  {
    id: 'gipsplaatschroef-band', name: ['Gipsplaatschroef op band', 'Collated drywall screw'], text: ['Schroeven op een kunststof band voor een schroefautomaat.', 'Screws on a plastic strip for an automatic screwdriver.'], lod: 500, preview: '3-9x35', material: black,
    parameters: [...PARAMETERS, WIDE, DRIVE(['PH2']), { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'instance', default: { number: 10 }, minimum: 1, maximum: 50, names: T('Getekend aantal schroeven', 'Number of screws drawn') }, size('s', 's', 'Afstand op de band', 'Spacing on the strip', { role: 'instance', default: { number: 10 }, minimum: 9 })],
    nodes: [
      screw('schroef', black, 'bugle', 'phillips', { count: 'n', step: 's' }),
      { id: 'band', type: 'box@1', inputs: input({ x0: '0.45 * l', x1: '0.45 * l + 8', y0: '-s/2', y1: '(n - 0.5) * s', z0: '-d/2 - 1.2', z1: '-d/2' }, { material: 'plastic' }) },
    ],
    types: collated, sources: [RECA, RENT],
    note: `${EXAMPLE} Een band telt 50 schroeven; getekend zijn er 10. De afstand op de band en de vorm van de band zijn aangenomen: controleer of de band bij de schroefautomaat past.`,
  },
];

// The other screws and bolts: sizes from the pages of the standards and from data sheets.
const FASTEN = (path, use) => page('fasten.it', `https://fasten.it/norms/norm/${path}`, use);
const SHEET = (name, path, use) => page(name, `https://www.rothoblaas.com/attachments/${path}`, use);
const one = (d, l, [nlName, enName], values, aliases, extra = '') => ({ id: id(d, l), name: [`${nlName} ${nl(d)} x ${l}${extra}`, `${enName} ${d} x ${l}${extra}`], aliases: [...new Set([`${d}x${l}`, `${nl(d)}x${l}`, ...aliases.map((a) => `${a} ${nl(d)}x${l}`)])], values: { d, l, ...values }, packages: [] });
const metric = (d, l, [nlName, enName], values, alias) => ({ id: `m${id(d, l)}`, name: [`${nlName} M${d} x ${l}`, `${enName} M${d} x ${l}`], aliases: [`M${d}x${l}`, `${d}x${l}`, `${alias} M${d}x${l}`], values: { d, l, ...values }, packages: [] });
const ZINC = 'staal-thermisch-verzinkt';
const HEXAGON = size('a', 's', 'Sleutelwijdte', 'Width across flats');
const socket = { ...HEXAGON, names: T('Sleutelwijdte binnenzeskant', 'Width across the socket') };
const shank = (nodes, value) => nodes.map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'shank' ? { ...i, expression: value } : i)) }));
const bolt = (...of) => { const made = screw(...of); return { ...made, inputs: [...made.inputs, { name: 'blunt', expression: 'true' }] }; };
const SHAPED = 'Een maat die de bron niet geeft is een voorbeeld: ';
const TBS = [[6, 15.5, 3.95, 4.5, 'TX30', 5.6, [[80, 50], [100, 60], [120, 75], [140, 75], [160, 75], [180, 75], [200, 75], [220, 100], [240, 100], [260, 100], [280, 100], [300, 100]]],
  [8, 19, 5.4, 5.5, 'TX40', 6.75, [[60, 52], [80, 52], [100, 80], [120, 80], [140, 80], [160, 100], [180, 100], [200, 100], [220, 100], [240, 100], [260, 100], [280, 100], [300, 100]]],
  [10, 25, 6.4, 6.5, 'TX40', 6.75, [[160, 80], [180, 80], [200, 100], [220, 100], [240, 100], [260, 100], [280, 100], [300, 100]]]];
const more = (key, name, text, material, preview, parameters, nodes, types, sources, note) => ({ id: key, name, text, lod: 400, preview, material, parameters, nodes, types, sources, note });
const [HEX_WOOD, FLANGE, DRILL, PAN, FRAME, DECK, SOCKET, HEX_BOLT] = [['Houtdraadbout', 'Hexagon head wood screw'], ['Tellerkopschroef', 'Flange head screw'], ['Zelfborende schroef', 'Self-drilling screw'], ['Plaatschroef', 'Tapping screw'], ['Kozijnschroef', 'Window frame screw'], ['Vlonderschroef', 'Decking screw'], ['Binnenzeskantbout', 'Socket head cap screw'], ['Zeskantbout', 'Hexagon head bolt']];
FAMILIES.push(
  more('houtdraadbout', HEX_WOOD, ['Zware houtschroef met zeskantkop, DIN 571.', 'Heavy wood screw with a hexagon head, DIN 571.'], ZINC, '10x100', [...PARAMETERS, HEXAGON],
    shank([screw('schroef', ZINC, 'hex', 'hexagon')], '0.98 * d'), [[8, 5.5, 13, 5.6], [10, 7, 17, 7], [12, 8, 19, 9]].flatMap(([d, k, s, di]) => [50, 60, 80, 100, 120, 140].filter((l) => l >= 5 * d).map((l) => one(d, l, HEX_WOOD, { dk: s, k, di, p: round(0.45 * d), ld: round(0.6 * l), a: s }, ['DIN 571', 'slotbout hout']))),
    [FASTEN('din_571', 'Kophoogte, sleutelwijdte en draadlengte'), SHEET('Rothoblaas, KOP', '261953/KOP-nl-technical-data-sheet.pdf', 'De kerndiameter')], `${SHAPED}hier de spoed. De draad is minstens 0,6 keer de lengte. Niet elke lengte is er in elke diameter.`),
  more('tellerkopschroef', FLANGE, ['Constructieschroef voor hout met een brede platte kop, die geen ring nodig heeft.', 'Structural timber screw with a wide flat head that needs no washer.'], ZINC, '8x160', [...PARAMETERS, WIDE, DRIVE(['TX30', 'TX40'])],
    [screw('schroef', ZINC, 'washer', 'torx')], TBS.flatMap(([d, dk, di, k, bit, a, lengths]) => lengths.map(([l, ld]) => one(d, l, FLANGE, { dk, k, di, p: round(0.55 * d), ld, a, bit }, ['constructieschroef', 'torx'], `, ${bit}`))),
    [SHEET('Rothoblaas, TBS', '678/TBS-en.pdf', 'Diameters van kop en kern, lengten en draadlengten')], `${SHAPED}hier de kophoogte en de spoed. De kopdiameter verschilt per merk.`),
  more('zelfborende-schroef', DRILL, ['Schroef met zeskantkop en flens die zijn eigen gat in staal boort, ISO 15480 (eerder DIN 7504-K).', 'Hexagon washer head screw that drills its own hole in steel, ISO 15480 (formerly DIN 7504-K).'], ZINC, '5-5x38', [...PARAMETERS, HEXAGON],
    shank([screw('schroef', ZINC, 'hex', 'hexagon')], '0.8 * d'), [[3.5, 8.3, 3.4, 1.3, 5.5, [13, 16, 19, 25]], [4.2, 8.8, 4.1, 1.4, 7, [13, 16, 19, 25, 32, 38]], [4.8, 10.5, 4.3, 1.6, 8, [16, 19, 25, 32, 38, 50]], [5.5, 11, 5.4, 1.8, 8, [19, 25, 32, 38, 50]], [6.3, 13.5, 5.9, 1.8, 10, [19, 25, 32, 38, 50]]].flatMap(([d, dk, k, p, s, lengths]) => lengths.map((l) => one(d, l, DRILL, { dk, k, di: round(0.76 * d), p, ld: round(l - k - 0.5), a: s }, ['boorschroef', 'DIN 7504-K', 'tek']))),
    [FASTEN('din_en_iso_15480', 'Spoed, kop, flens en sleutelwijdte'), page('Böllhoff', 'https://eshop-pl.boellhoff.com/out/media/pdf/DIN_7504_K_Stahl_gv___en.pdf', 'De lengten')], `${SHAPED}hier de kerndiameter. De boorpunt is als gewone punt getekend. Niet elke lengte is er in elke diameter.`),
  more('plaatschroef', PAN, ['Schroef met bolcilinderkop en Torx voor dun staal, ISO 14585.', 'Pan head screw with a Torx recess for thin steel, ISO 14585.'], ZINC, '4-2x25', [...PARAMETERS, WIDE, DRIVE(['TX10', 'TX15', 'TX20', 'TX25', 'TX30'])],
    shank([screw('schroef', ZINC, 'pan', 'torx')], '0.8 * d'), [[2.9, 5.6, 2.4, 1.1, 'TX10', 2.8, [9.5, 13, 16, 19]], [3.5, 7, 2.6, 1.3, 'TX15', 3.35, [9.5, 13, 16, 19, 25]], [4.2, 8, 3.1, 1.4, 'TX20', 3.95, [13, 16, 19, 25, 32, 38]], [4.8, 9.5, 3.7, 1.6, 'TX25', 4.5, [13, 16, 19, 25, 32, 38, 50]], [5.5, 11, 4, 1.8, 'TX25', 4.5, [16, 19, 25, 32, 38, 50]], [6.3, 12, 4.6, 1.8, 'TX30', 5.6, [19, 25, 32, 38, 50]]].flatMap(([d, dk, k, p, bit, a, lengths]) => lengths.map((l) => one(d, l, PAN, { dk, k, di: round(0.74 * d), p, ld: round(l - k - 0.3), a, bit }, ['parker', 'plaatschroef'], `, ${bit}`))),
    [FASTEN('din_en_iso_14585', 'Spoed, kop en bit'), FASTEN('din_7981', 'De lengten')], `${SHAPED}hier de kerndiameter. De lengten komen uit DIN 7981, dezelfde schroef met kruiskop.`),
  more('kozijnschroef', FRAME, ['Lange schroef met volle draad die een kozijn zonder plug in steen of beton vastzet.', 'Long fully threaded screw that fixes a frame in masonry or concrete without a plug.'], ZINC, '7-5x112', [...PARAMETERS, WIDE, DRIVE(['TX30'])],
    [screw('schroef', ZINC, 'countersunk', 'torx')], [52, 72, 92, 112, 132, 152, 182, 212, 242].map((l) => one(7.5, l, FRAME, { dk: 10.85, k: 3.5, di: 5.4, p: 2.8, ld: l - 5, a: 5.6, bit: 'TX30' }, ['raamschroef', 'kozijnplugschroef'], ', TX30')),
    [SHEET('Rothoblaas, MBS', '256371/MBS-%7C-MBZ-nl-technical-data-sheet.pdf', 'Kopdiameter, bit en lengten')], `${SHAPED}hier de kophoogte, de kerndiameter en de spoed. Boor voor met 6 mm.`),
  more('vlonderschroef', DECK, ['Roestvaste schroef met een kleine kop voor vlonderplanken.', 'Stainless steel screw with a small head for decking boards.'], 'staal-rvs', '5x60', [...PARAMETERS, WIDE, DRIVE(['TX20'])],
    shank([screw('schroef', 'staal-rvs', 'countersunk', 'torx')], '0.86 * d'), [[50, 22], [60, 27], [70, 32]].map(([l, ld]) => one(5, l, DECK, { dk: 6.8, k: 3, di: 3, p: 2.6, ld, a: 3.95, bit: 'TX20' }, ['terrasschroef', 'rvs schroef'], ', TX20')),
    [SHEET('Rothoblaas, KKZ A2', '243484/KKZ-A2-%7C-AISI304_USA.pdf', 'Kop, kern, schacht, lengten en draadlengte')], `${SHAPED}hier de kophoogte en de spoed. De korte tweede draad onder de kop is niet getekend.`),
  more('binnenzeskantbout', SOCKET, ['Bout met cilinderkop en binnenzeskant, ISO 4762.', 'Bolt with a cylindrical head and a hexagon socket, ISO 4762.'], ZINC, 'm10x50', [...PARAMETERS, socket],
    shank([bolt('schroef', ZINC, 'cylinder', 'socket')], '0.999 * d'), [[5, 0.8, 8.5, 4, 22], [6, 1, 10, 5, 24], [8, 1.25, 13, 6, 28], [10, 1.5, 16, 8, 32], [12, 1.75, 18, 10, 36], [16, 2, 24, 14, 44], [20, 2.5, 30, 17, 52]].flatMap(([d, p, dk, s, b]) => [20, 30, 40, 50, 60, 80, 100].filter((l) => l >= 2 * d && l <= 10 * d).map((l) => metric(d, l, SOCKET, { l: l + d, dk, k: d, di: round(d - 1.2269 * p), p, ld: Math.min(b, l - 1), a: s }, 'inbusbout'))),
    [FASTEN('din_en_iso_4762', 'Spoed, kop, sleutelwijdte en draadlengte')], 'De lengte in de naam is die onder de kop; de maat l telt de kop mee. De kerndiameter volgt uit de spoed. De lengten zijn een keuze uit de norm.'),
  more('zeskantbout', HEX_BOLT, ['Bout met zeskantkop en deeldraad, ISO 4014.', 'Bolt with a hexagon head and a partial thread, ISO 4014.'], ZINC, 'm16x80', [...PARAMETERS, HEXAGON],
    shank([bolt('schroef', ZINC, 'hex', 'hexagon')], '0.999 * d'), [[8, 1.25, 13, 5.3, 22], [10, 1.5, 16, 6.4, 26], [12, 1.75, 18, 7.5, 30], [16, 2, 24, 10, 38], [20, 2.5, 30, 12.5, 46], [24, 3, 36, 15, 54], [30, 3.5, 46, 18.7, 66]].flatMap(([d, p, s, k, b]) => [40, 50, 60, 80, 100, 120].filter((l) => l >= b + d && l <= 12 * d).map((l) => metric(d, l, HEX_BOLT, { l: round(l + k), dk: s, k, di: round(d - 1.2269 * p), p, ld: b, a: s }, 'bout'))),
    [FASTEN('din_en_iso_4014', 'Spoed, kop, sleutelwijdte en draadlengte')], 'De lengte in de naam is die onder de kop; de maat l telt de kop mee. De kerndiameter volgt uit de spoed. De lengten zijn een keuze uit de norm.'),
);

const valueOf = ([parameter, v]) => ({ parameter, ...(typeof v === 'number' ? { number: v } : { text: v }) });
const folder = '/library/nl/bevestigingsmiddelen';
const IFC = [{ system: 'IFC 4.3', code: 'IfcMechanicalFastener', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcMechanicalFastener' }, { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats en de toepassing in het gebouw.' }];
function documentOf({ id: key, name, text, lod, preview, material, parameters, nodes, types, sources, note }) {
  const path = `${folder}/${key}`;
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id: `nl-${key}`, version: VERSION, status: 'proof', category: 'fasteners', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod, material, preview },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': IFC,
        'openaec::library::provenance': { source: 'Productgegevens van leveranciers', rights: 'own', sources, note },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': [],
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.flatMap((t) => {
      const type = `${path}/types/${t.id}`;
      const links = [
        ...(t.loose ? [{ relation: 'loose', target: `${folder}/gipsplaatschroef/types/${t.loose}` }] : []),
        ...(key === 'gipsplaatschroef' && collated.some((c) => c.id === t.id) ? [{ relation: 'collated', target: `${folder}/gipsplaatschroef-band/types/${t.id}` }] : []),
      ];
      return [{
        path: type,
        ...(t.packages.length ? { children: Object.fromEntries(t.packages.map((p) => [p.id, `${type}/packages/${p.id}`])) } : {}),
        attributes: {
          'openaec::label': t.name[0],
          'openaec::library::names': T(...t.name),
          'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(valueOf) },
          ...(links.length ? { 'openaec::links': links } : {}),
        },
      }, ...t.packages.map((p) => ({
        path: `${type}/packages/${p.id}`,
        attributes: {
          'openaec::label': p.name[0],
          'openaec::library::names': T(...p.name),
          'openaec::library::package': { unit: p.unit, quantity: p.quantity, contains: p.within ? `${type}/packages/${p.within}` : type, source: p.source.name, url: p.source.url, consulted: p.source.consulted },
        },
      }))];
    })],
  }) };
}
export const build = () => FAMILIES.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-screws.mjs')) {
  const made = build();
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), { owned: (path) => made.some((f) => f.path === path), families: made.map((f) => ({ family: f.path, version: VERSION })), edition: '2026.52', date: DATE });
  console.log(`${made.length} families, ${FAMILIES.reduce((n, f) => n + f.types.length, 0)} sizes`);
}
