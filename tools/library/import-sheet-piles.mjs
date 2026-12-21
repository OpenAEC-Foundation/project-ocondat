// Makes families of hot-rolled steel sheet piles from the library of Open
// Geotechniek Studio, which took its values per metre of wall from the
// manufacturers' catalogues. The section is a sketch: the catalogues give width,
// height and thicknesses, not the width of the flange, which is assumed here.
// Interlocks are left out.
//   node tools/library/import-sheet-piles.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { sheetPile } from './src/profiles.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const text = readFileSync(new URL('tools/library/sources/open-geotechniek-studio/sheet-piles.json', root), 'utf8');
const source = JSON.parse(text);
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const round = (value, digits = 1) => Number(value.toFixed(digits));

const SHAPES = { U: ['U-vormig', 'U-shaped'], Z: ['Z-vormig', 'Z-shaped'], hat: ['hoedvormig', 'hat-shaped'], straight: ['vlak', 'straight web'] };
/** A wall of U piles is two piles high; the other kinds are as high as their wall. */
const pileHeight = (p) => (p.shape === 'U' ? p.wallHeightMm / 2 : p.wallHeightMm);

// The catalogues give no flange width. Fitting it to the catalogue's area does
// not work: the interlocks, which the sketch leaves out, are a sixth of the steel
// and would end up in the flange. So the flange is a fixed share of the width.
export const FLANGE_SHARE = { U: 0.45, hat: 0.45, Z: 0.35 };

/** The sizes of the sketch of one pile, or null when the catalogue lacks one it needs. */
export function sketchOf(p) {
  if (p.shape === 'straight') return p.widthMm && p.webMm ? { b: p.widthMm, hp: p.webMm, tf: p.webMm, tw: p.webMm, f: p.widthMm } : null;
  const tw = p.webMm ?? p.flangeMm;
  if (!p.widthMm || !p.wallHeightMm || !p.flangeMm || !tw) return null;
  const sizes = { kind: p.shape, b: p.widthMm, hp: pileHeight(p), tf: p.flangeMm, tw, f: round(p.widthMm * FLANGE_SHARE[p.shape], 1) };
  try { sheetPile(sizes); } catch { return null; }
  return sizes;
}

const length = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en) });
const value = (name, symbol, unit, nl, en) => ({ name, symbol, kind: 'number', unit, role: 'fixed', names: T(nl, en) });
const PARAMETERS = [
  length('b', 'b', 'Breedte van één plank', 'Width of one pile'),
  length('h', 'h', 'Hoogte van de wand', 'Height of the wall'),
  length('tf', 't', 'Dikte flens', 'Flange thickness'),
  length('tw', 's', 'Dikte lijf', 'Web thickness'),
  { ...length('hp', 'h_p', 'Hoogte van één plank', 'Height of one pile') },
  { ...length('f', 'f', 'Breedte flens, aangenomen', 'Flange width, assumed') },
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
      const sketch = sketchOf(p);
      if (!sketch) { left.push(p.id); return []; }
      const values = {
        b: p.widthMm, h: p.wallHeightMm ?? sketch.hp, tf: sketch.tf, tw: sketch.tw, hp: sketch.hp, f: sketch.f,
        ...(p.areaCm2PerM ? { A: p.areaCm2PerM } : {}), ...(p.massKgPerM2 ? { G: p.massKgPerM2 } : {}),
        ...(p.iCm4PerM ? { I: p.iCm4PerM } : {}), ...(p.welCm3PerM ? { Wel: p.welCm3PerM } : {}), ...(p.wplCm3PerM ? { Wpl: p.wplCm3PerM } : {}),
      };
      // PU 18+1 and PU 18-1 are two sizes.
      return [{ id: slug(p.id.replaceAll('+', ' plus ')), name: p.id, aliases: [p.id.replaceAll(' ', ''), `${manufacturer} ${p.id}`, `damwand ${p.id}`], values, onRequest: p.onRequest }];
    });
    if (!types.length) return null;
    // A parameter that no size has a value for is left out.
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
          'openaec::label': `Damwand ${series.split(' (')[0]}`,
          'openaec::library::family': { id, version: VERSION, status: 'proof', category: 'sheetpiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 200, material: 'steel' },
          'openaec::library::names': T(`Damwand ${series.split(' (')[0]}`, `Sheet pile ${series.split(' (')[0]}`),
          'openaec::library::descriptions': T(`Warmgewalste stalen damwandplank, ${SHAPES[shape][0]}, van ${manufacturer}. Waarden per meter wand.`, `Hot-rolled steel sheet pile, ${SHAPES[shape][1]}, by ${manufacturer}. Values per metre of wall.`),
          'openaec::library::classification': [
            { system: 'IFC 4.3', code: 'IfcArbitraryClosedProfileDef', uri: `${IFC_DOCS}IfcArbitraryClosedProfileDef.htm`, reason: 'bSDD bevat geen profieldefinities.' },
            { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
          ],
          'openaec::library::provenance': {
            source: 'Open Geotechniek Studio, bibliotheek van damwandprofielen',
            sourceSha256: sha256(text),
            rights: 'unknown',
            sources: [
              { name: `${manufacturer}, ${catalogue.title}, ${catalogue.edition}`, url: catalogue.url, consulted: DATE, use: 'De waarden per meter wand' },
              { name: 'Open Geotechniek Studio, apps/desktop/src/calc/library/sheet-piles.json', url: 'https://github.com/OpenAEC-Foundation/open-geotechniek-studio', consulted: DATE, use: 'De uit de catalogus overgenomen tabel' },
            ],
            note: `De doorsnede is een schets op detailniveau LOD 200. De catalogus geeft breedte, hoogte en diktes, niet de breedte van de flens; die is hier aangenomen als vast deel van de plankbreedte. De sloten zijn weggelaten, dus de schets heeft minder staal dan de catalogus opgeeft. Reken met de waarden van de catalogus, niet met de schets.${left.length ? ` Niet opgenomen, omdat de catalogus een maat niet geeft: ${left.join(', ')}.` : ''}`,
          },
          'openaec::parametric::parameters': parameters,
          'openaec::parametric::formulas': [],
          'openaec::parametric::constraints': [],
          'openaec::nodes': { version: '0.1', nodes: [{ id: 'doorsnede', type: 'sheetPile@1', inputs: [{ name: 'kind', text: shape }, ...['b', 'hp', 'tf', 'tw', 'f'].map((name) => ({ name, expression: name }))] }] },
        },
      }, ...types.map((t) => ({
        path: `${path}/types/${t.id}`,
        attributes: {
          'openaec::label': t.name,
          'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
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
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(made.map((f) => `${f.path.split('/').pop()}: ${f.sizes} sizes${f.left.length ? `, ${f.left.length} left out` : ''}`).join('\n'));
}
