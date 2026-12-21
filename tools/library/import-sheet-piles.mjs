// Makes families of hot-rolled steel sheet piles. The values per metre of wall
// come from the library of Open Geotechniek Studio, which took them from the
// manufacturers' catalogues. The section is the outline that the manufacturer's
// catalogue draws, interlocks included (tools/library/export-sheet-piles.py).
// A profile without such an outline is left out: its shape is not known.
//   node tools/library/import-sheet-piles.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const text = readFileSync(new URL('tools/library/sources/open-geotechniek-studio/sheet-piles.json', root), 'utf8');
const source = JSON.parse(text);
const drawn = JSON.parse(readFileSync(new URL('tools/library/sources/arcelormittal/sheet-pile-outlines.json', root), 'utf8'));
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const SHAPES = { U: ['U-vormig', 'U-shaped'], Z: ['Z-vormig', 'Z-shaped'] };
const signed = (loop) => loop.reduce((sum, [x, y], i) => sum + (x * loop[(i + 1) % loop.length][1] - loop[(i + 1) % loop.length][0] * y) / 2, 0);

/**
 * The outline of a profile, counter-clockwise, or null when the catalogue has
 * none or another section's drawing was found in its place. A Z pile is as high
 * as its wall; a U pile is a little over half as high as its wall of two piles.
 */
export function outlineOf(p) {
  const found = drawn.outlines[p.id]?.outline;
  if (!found) return null;
  const ys = found.map((q) => q[1]);
  const height = Math.max(...ys) - Math.min(...ys);
  if (p.shape === 'Z' && Math.abs(height - p.wallHeightMm) > 0.01 * p.wallHeightMm) return null;
  if (p.shape === 'U' && !(height / p.wallHeightMm > 0.52 && height / p.wallHeightMm < 0.58)) return null;
  return signed(found) > 0 ? found : [...found].reverse();
}

const length = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en) });
const value = (name, symbol, unit, nl, en) => ({ name, symbol, kind: 'number', unit, role: 'fixed', names: T(nl, en) });
const PARAMETERS = [
  length('b', 'b', 'Breedte van één plank', 'Width of one pile'),
  length('h', 'h', 'Hoogte van de wand', 'Height of the wall'),
  length('tf', 't', 'Dikte flens', 'Flange thickness'),
  length('tw', 's', 'Dikte lijf', 'Web thickness'),
  value('A', 'A', 'cm2/m', 'Oppervlakte per meter wand', 'Area per metre of wall'),
  value('G', 'G', 'kg/m2', 'Massa per m² wand', 'Mass per m² of wall'),
  value('I', 'I', 'cm4/m', 'Traagheidsmoment per meter wand', 'Moment of inertia per metre of wall'),
  value('Wel', 'W_el', 'cm3/m', 'Elastisch weerstandsmoment per meter wand', 'Elastic section modulus per metre of wall'),
  value('Wpl', 'W_pl', 'cm3/m', 'Plastisch weerstandsmoment per meter wand', 'Plastic section modulus per metre of wall'),
];

export function build() {
  const groups = new Map();
  for (const p of source.profiles) groups.set(`${p.manufacturer}|${p.series}`, [...(groups.get(`${p.manufacturer}|${p.series}`) ?? []), p]);
  return [...groups.values()].map((profiles) => {
    const [{ manufacturer, series, shape }] = profiles;
    const id = `damwand-${slug(series.split(' (')[0])}`;
    const path = `/library/shared/profiles/${id}`;
    const left = [];
    const types = profiles.flatMap((p) => {
      const outline = outlineOf(p);
      if (!outline) { left.push(p.id); return []; }
      const values = {
        b: p.widthMm, h: p.wallHeightMm, tf: p.flangeMm, tw: p.webMm, A: p.areaCm2PerM, G: p.massKgPerM2, I: p.iCm4PerM, Wel: p.welCm3PerM,
        ...(p.wplCm3PerM ? { Wpl: p.wplCm3PerM } : {}),
      };
      // PU 18+1 and PU 18-1 are two sizes.
      return [{ id: slug(p.id.replaceAll('+', ' plus ')), name: p.id, aliases: [p.id.replaceAll(' ', ''), `${manufacturer} ${p.id}`, `damwand ${p.id}`], values, shape: { regions: [{ material: 'steel', loops: [outline] }] } }];
    });
    if (!types.length) return null;
    const parameters = PARAMETERS.filter((q) => types.some((t) => t.values[q.name] !== undefined))
      .map((q) => (types.every((t) => t.values[q.name] !== undefined) ? q : { ...q, default: { number: 0 } }));
    const catalogue = source.sources.find((s) => (s.manufacturer ?? 'ArcelorMittal') === manufacturer);
    const document = serialize({
      header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
      imports: [{ uri: SCHEMA_ID }],
      schemas: {},
      data: [{
        path,
        children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
        attributes: {
          'openaec::label': `Damwand ${series}`,
          'openaec::library::family': { id, version: VERSION, status: 'proof', category: 'sheetpiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'steel' },
          'openaec::library::names': T(`Damwand ${series}`, `Sheet pile ${series}`),
          'openaec::library::descriptions': T(`Warmgewalste stalen damwandplank, ${SHAPES[shape][0]}, van ${manufacturer}. Waarden per meter wand.`, `Hot-rolled steel sheet pile, ${SHAPES[shape][1]}, by ${manufacturer}. Values per metre of wall.`),
          'openaec::library::classification': [
            { system: 'IFC 4.3', code: 'IfcArbitraryClosedProfileDef', uri: `${IFC_DOCS}IfcArbitraryClosedProfileDef.htm`, reason: 'bSDD bevat geen profieldefinities.' },
            { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
          ],
          'openaec::library::provenance': {
            source: `${manufacturer}, ${catalogue.title}`,
            sourceSha256: drawn.sha256,
            rights: 'unknown',
            sources: [
              { name: `${manufacturer}, ${catalogue.title}, ${catalogue.edition}`, url: drawn.url, consulted: drawn.consulted, use: 'De doorsnede, zoals de catalogus haar tekent, en de waarden per meter wand' },
              { name: 'Open Geotechniek Studio, apps/desktop/src/calc/library/sheet-piles.json', url: 'https://github.com/OpenAEC-Foundation/open-geotechniek-studio', consulted: DATE, use: 'De uit de catalogus overgenomen tabel' },
            ],
            note: `De doorsnede is de omtrek van één plank uit de tekening in de catalogus, met de sloten. De catalogus tekent per walsgroep één vorm; planken van dezelfde groep verschillen een halve tot een hele millimeter in dikte en delen hier die tekening. Reken daarom met de waarden van de catalogus, niet met de oppervlakte van de tekening.${left.length ? ` Niet opgenomen, omdat de catalogus er geen eigen tekening van heeft: ${left.join(', ')}.` : ''}`,
          },
          'openaec::parametric::parameters': parameters,
          'openaec::parametric::formulas': [],
          'openaec::parametric::constraints': [],
          'openaec::nodes': { version: '0.1', nodes: [{ id: 'doorsnede', type: 'typeShape@1', inputs: [] }] },
        },
      }, ...types.map((t) => ({
        path: `${path}/types/${t.id}`,
        attributes: {
          'openaec::label': t.name,
          'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
          'openaec::library::shape': t.shape,
        },
      }))],
    });
    return { path, document, left, sizes: types.length };
  }).filter(Boolean);
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-sheet-piles.mjs')) {
  const made = build();
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => path.startsWith('/library/shared/profiles/damwand-'),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(made.map((f) => `${f.path.split('/').pop()}: ${f.sizes} sizes${f.left.length ? `, left out: ${f.left.join(', ')}` : ''}`).join('\n'));
}
