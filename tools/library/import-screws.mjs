// Makes the screws: Torx wood screws, drywall screws and drywall screws on a
// strip. A size also holds the packages it is sold in, each a node of its own,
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
