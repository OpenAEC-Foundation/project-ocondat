// Makes families of hot-rolled steel sheet piles. The values per metre of wall
// come from the library of Open Geotechniek Studio, which took them from the
// manufacturers' catalogues. The section is the outline that the manufacturer's
// catalogue draws, interlocks included (tools/library/export-sheet-piles.py).
// A profile without such an outline is left out: its shape is not known.
// The Larssen and Hoesch piles come from the manufacturer's handbook, tables and
// drawings both (tools/library/export-terra-sheet-piles.py). That handbook draws
// a section as a small picture, so the outline is the centre line of the picture
// given the tabulated thicknesses.
//   node tools/library/import-sheet-piles.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';
import { nlcsOf } from './src/coding.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const HANDBOOK_DATE = '2026-12-22';
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const text = readFileSync(new URL('tools/library/sources/open-geotechniek-studio/sheet-piles.json', root), 'utf8');
const source = JSON.parse(text);
const drawn = JSON.parse(readFileSync(new URL('tools/library/sources/arcelormittal/sheet-pile-outlines.json', root), 'utf8'));
const handbook = JSON.parse(readFileSync(new URL('tools/library/sources/terra-infrastructure/sheet-piles.json', root), 'utf8'));
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The size a series is shown with: a common one whose steel is thick enough to see.
const PREVIEW = { 'damwand-az': 'az-48-700', 'damwand-au': 'au-25', 'damwand-pu': 'pu-32-plus-1', 'damwand-gu': 'gu-30n', 'damwand-larssen': 'tkl-607-k', 'damwand-hoesch': 'hoesch-4007' };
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

// The radius inside the corner between flange and web of a U pile, by flange thickness.
// The handbook gives the flat width between these corners for some sections; the
// radius follows from it. In between it is interpolated.
const INSIDE = [[7.5, 30], [8.4, 28], [12.3, 29], [13, 28], [16.3, 46], [19, 64], [20, 67]];
const insideOf = (t) => {
  const i = INSIDE.findIndex(([at]) => t <= at);
  if (i <= 0) return (i === 0 ? INSIDE[0] : INSIDE.at(-1))[1];
  const [[t0, r0], [t1, r1]] = [INSIDE[i - 1], INSIDE[i]];
  return r0 + ((r1 - r0) * (t - t0)) / (t1 - t0);
};

/** The outline with its corners rounded, as a rolled pile has them. */
export function rounded(loop, p) {
  const n = loop.length;
  const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const round = loop.flatMap((q, i) => {
    const [a, b] = [loop[(i + n - 1) % n], loop[(i + 1) % n]];
    const [la, lb] = [long(a, q), long(q, b)];
    const [u, v] = [[(q[0] - a[0]) / la, (q[1] - a[1]) / la], [(b[0] - q[0]) / lb, (b[1] - q[1]) / lb]];
    const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    if (Math.abs(turn) < 0.1) return [q];
    // Between flange and web both sides are long; the other corners belong to an interlock.
    const main = Math.min(la, lb) > 60;
    const inside = p.shape === 'U' ? insideOf(p.flangeMm) : Math.max(25, 1.6 * p.flangeMm);
    const wanted = main ? (turn > 0 ? 1.5 * p.flangeMm : inside) : turn > 0 ? (p.shape === 'U' ? 10 : 6) : 5;
    const half = Math.tan(Math.abs(turn) / 2);
    const cut = Math.min(wanted * half, 0.45 * la, 0.45 * lb);
    const r = cut / half;
    const steps = Math.max(1, Math.min(Math.ceil(Math.abs(turn) / (Math.PI / 20)), Math.floor((r * Math.abs(turn)) / 0.8)));
    const side = Math.sign(turn);
    const start = [q[0] - u[0] * cut, q[1] - u[1] * cut];
    const centre = [start[0] - u[1] * r * side, start[1] + u[0] * r * side];
    return Array.from({ length: steps + 1 }, (_, k) => {
      const angle = (turn * k) / steps;
      const [x, y] = [start[0] - centre[0], start[1] - centre[1]];
      return [x * Math.cos(angle) - y * Math.sin(angle) + centre[0], x * Math.sin(angle) + y * Math.cos(angle) + centre[1]].map((w) => Math.round(w * 100) / 100);
    });
  });
  // Two arcs that almost touch share the point halfway.
  const near = round.map((q, i) => long(q, round[(i + 1) % round.length]) <= 0.6);
  return round.flatMap((q, i) => {
    if (near[(i + round.length - 1) % round.length]) return [];
    const next = round[(i + 1) % round.length];
    return [near[i] ? [0, 1].map((k) => Math.round(50 * (q[k] + next[k])) / 100) : q];
  });
}

/** The outline that the handbook's drawing gave, counter-clockwise, or null when it gave none. */
export function handbookOutlineOf(p) {
  const found = handbook.outlines[p.id]?.outline;
  if (!found) return null;
  return rounded(signed(found) > 0 ? found : [...found].reverse(), p);
}

/** Where the catalogue families come from; left holds the profiles without an outline. */
function catalogueProvenance(manufacturer, left) {
  const catalogue = source.sources.find((s) => (s.manufacturer ?? 'ArcelorMittal') === manufacturer);
  return {
    source: `${manufacturer}, ${catalogue.title}`,
    sourceSha256: drawn.sha256,
    rights: 'unknown',
    sources: [
      { name: `${manufacturer}, ${catalogue.title}, ${catalogue.edition}`, url: drawn.url, consulted: drawn.consulted, use: 'De doorsnede, zoals de catalogus haar tekent, en de waarden per meter wand' },
      { name: 'Open Geotechniek Studio, apps/desktop/src/calc/library/sheet-piles.json', url: 'https://github.com/OpenAEC-Foundation/open-geotechniek-studio', consulted: DATE, use: 'De uit de catalogus overgenomen tabel' },
    ],
    note: `De doorsnede is de omtrek van één plank uit de tekening in de catalogus, met de sloten. De catalogus tekent per walsgroep één vorm; planken van dezelfde groep verschillen een halve tot een hele millimeter in dikte en delen hier die tekening. Reken daarom met de waarden van de catalogus, niet met de oppervlakte van de tekening.${left.length ? ` Niet opgenomen, omdat de catalogus er geen eigen tekening van heeft: ${left.join(', ')}.` : ''}`,
  };
}

/** Where the handbook families come from. */
function handbookProvenance(manufacturer, left) {
  const name = `${manufacturer}, Steel section and steel beams, Technical handbook`;
  return {
    source: name,
    sourceSha256: handbook.sha256,
    rights: 'unknown',
    sources: [{ name, url: handbook.url, consulted: handbook.consulted, use: 'De tekening van de doorsnede en de waarden per meter wand' }],
    note: `De doorsnede is de hartlijn van de tekening van de fabrikant, met de diktes van flens en lijf uit de tabel; de sloten zijn vereenvoudigd. De afronding binnen in de hoek van een U-plank volgt uit de vlakke flensbreedte in het handboek; de andere afrondingen zijn een aanname. Het handboek tekent een plank als een klein plaatje, waaruit de dikte niet te meten is. De oppervlakte van de omtrek wijkt ten hoogste 8 % af van die in de tabel. Reken daarom met de waarden van het handboek, niet met de oppervlakte van de tekening.${left.length ? ` Niet opgenomen, omdat de tekening niet op schaal is of de omtrek meer dan 8 % van de tabel afwijkt: ${left.join(', ')}.` : ''}`,
  };
}

export function build() {
  // A section of the handbook is made from the handbook; the table of the
  // geotechnical source lists the same sections as "TKL ...".
  const own = new Set(handbook.profiles.map((p) => p.id.toUpperCase().replaceAll(' ', '')));
  const groups = new Map();
  const add = (p, from) => groups.set(`${p.manufacturer}|${p.series}`, { ...from, profiles: [...(groups.get(`${p.manufacturer}|${p.series}`)?.profiles ?? []), p] });
  for (const p of source.profiles) if (!own.has(p.id.toUpperCase().replaceAll(' ', ''))) add(p, { outlineOf, provenance: catalogueProvenance, date: DATE });
  for (const p of handbook.profiles) add(p, { outlineOf: handbookOutlineOf, provenance: handbookProvenance, date: HANDBOOK_DATE });
  return [...groups.values()].map(({ profiles, outlineOf: outlineFor, provenance, date }) => {
    const [{ manufacturer, series, shape }] = profiles;
    const id = `damwand-${slug(series.split(' (')[0])}`;
    const path = `/library/shared/profiles/${id}`;
    const left = [];
    const types = profiles.flatMap((p) => {
      const outline = outlineFor(p);
      if (!outline) { left.push(p.id); return []; }
      const values = {
        b: p.widthMm, h: p.wallHeightMm, tf: p.flangeMm, tw: p.webMm, A: p.areaCm2PerM, G: p.massKgPerM2, I: p.iCm4PerM, Wel: p.welCm3PerM,
        ...(p.wplCm3PerM ? { Wpl: p.wplCm3PerM } : {}),
      };
      // PU 18+1 and PU 18-1 are two sizes.
      return [{ id: slug(p.id.replaceAll('+', ' plus ')), name: p.id, aliases: [p.id.replaceAll(' ', ''), `${manufacturer} ${p.id}`, `damwand ${p.id}`], values, shape: { regions: [{ material: 'steel', loops: [outline] }] } }];
    });
    if (!types.length) return null;
    if (!types.some((t) => t.id === PREVIEW[id])) throw new Error(`${id} has no size ${PREVIEW[id]} to show`);
    const parameters = PARAMETERS.filter((q) => types.some((t) => t.values[q.name] !== undefined))
      .map((q) => (types.every((t) => t.values[q.name] !== undefined) ? q : { ...q, default: { number: 0 } }));
    const document = serialize({
      header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, date),
      imports: [{ uri: SCHEMA_ID }],
      schemas: {},
      data: [{
        path,
        children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
        attributes: {
          'openaec::label': `Damwand ${series}`,
          'openaec::library::family': { id, version: VERSION, status: 'proof', category: 'sheetpiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'steel', preview: PREVIEW[id] },
          'openaec::library::names': T(`Damwand ${series}`, `Sheet pile ${series}`),
          'openaec::library::descriptions': T(`Warmgewalste stalen damwandplank, ${SHAPES[shape][0]}, van ${manufacturer}. Waarden per meter wand.`, `Hot-rolled steel sheet pile, ${SHAPES[shape][1]}, by ${manufacturer}. Values per metre of wall.`),
          'openaec::library::classification': [
            { system: 'IFC 4.3', code: 'IfcArbitraryClosedProfileDef', uri: `${IFC_DOCS}IfcArbitraryClosedProfileDef.htm`, reason: 'bSDD bevat geen profieldefinities.' },
            { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
            nlcsOf(id),
          ],
          'openaec::library::provenance': provenance(manufacturer, left),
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
