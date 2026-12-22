// Makes the integrated floor beams that are a rolled section on a welded bottom
// plate: SFB (a whole section) and IFB (half a section). The plate sizes come
// from a supplier's tables in tools/library/sources/stm/; the rolled sections
// come from this library. A row whose section the library does not have is left out.
//   node tools/library/import-floor-beams.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { readFamily } from './src/engine.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const tables = JSON.parse(readFileSync(new URL('tools/library/sources/stm/hat-beams.json', root), 'utf8'));
const flats = JSON.parse(readFileSync(new URL('tools/library/sources/mcb/flats.json', root), 'utf8'));
const series = (id) => readFamily(JSON.parse(readFileSync(new URL(`library/shared/profiles/${id}/family.ifcx`, root), 'utf8')));
const SERIES = { A: series('hea'), B: series('heb'), M: series('hem'), IPE: series('ipe') };

/** The rolled section a table names, such as HE180A or IPE500; undefined when the library lacks it. */
export function rolled(name) {
  const he = /^HE(\d+)([ABM])$/.exec(name);
  const ipe = /^IPE(\d+)$/.exec(name);
  const [family, label] = he ? [SERIES[he[2]], `HE${he[2]} ${he[1]}`] : ipe ? [SERIES.IPE, `IPE ${ipe[1]}`] : [];
  const type = family?.types.find((t) => t.name === label);
  return type && { label, ...type.values };
}

const length = (name, symbol, nl, en, role = 'type') => ({ name, symbol, kind: 'length', unit: 'mm', role, ...(role === 'computed' ? {} : { minimum: role === 'type' && name === 'r' ? 0 : 0.1 }), names: T(nl, en) });
const inputs = (object) => Object.entries(object).map(([name, value]) => (name === 'profile' ? { name, from: value } : { name, expression: value }));
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What a beam can be put together from: the rolled series here, and the plates of a stock list and of the supplier's own tables. */
function compositionOf(kind) {
  const plates = new Map(flats.plates.map((p) => [p.width, new Set(p.thicknesses)]));
  for (const { bu, tu } of [...tables.files.sfb.rows, ...tables.files.ifb.rows]) plates.set(bu, (plates.get(bu) ?? new Set()).add(tu));
  return {
    name: kind.toUpperCase(), half: kind === 'ifb', sections: ['hea', 'heb', 'hem', 'ipe'],
    plates: [...plates].sort((a, b) => a[0] - b[0]).map(([width, thicknesses]) => ({ width, thicknesses: [...thicknesses].sort((a, b) => a - b) })),
  };
}

function family({ id, name, text, parameters, formulas, nodes, types, left, differ, kind }) {
  const path = `/library/shared/profiles/${id}`;
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id, version: VERSION, status: 'proof', category: 'profiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'steel' },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [
          { system: 'IFC 4.3', code: 'IfcCompositeProfileDef', uri: `${IFC_DOCS}IfcCompositeProfileDef.htm`, reason: 'bSDD bevat geen profieldefinities.' },
          { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
        ],
        'openaec::library::provenance': {
          source: tables.source,
          sourceSha256: tables.files[kind].sha256,
          rights: 'unknown',
          sources: [
            { name: `STM Steel, ${kind.toUpperCase()}-tabel`, url: tables.url, consulted: tables.consulted, use: 'Welke combinaties van profiel en onderplaat' },
            { name: 'OpenAEC Library, walsprofielen HEA, HEB, HEM en IPE', consulted: DATE, use: 'De maten van het walsprofiel' },
            { name: flats.name, url: flats.url, consulted: flats.consulted, use: 'De plaatmaten om zelf een ligger samen te stellen' },
          ],
          note: `De tabel noemt het walsprofiel en de onderplaat; de maten van het walsprofiel komen uit deze bibliotheek.${left.length ? ` Niet opgenomen, omdat het walsprofiel hier ontbreekt: ${[...new Set(left)].join(', ')}.` : ''}${differ.length ? ` De tabel wijkt af van het walsprofiel bij ${[...new Set(differ)].join('; ')}; de maat van het walsprofiel is aangehouden.` : ''}`,
        },
        'openaec::library::composition': compositionOf(kind),
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
      },
    }))],
  });
  return { path, document };
}

const plate = [length('bu', 'b_u', 'Breedte onderplaat', 'Bottom plate width'), length('tu', 't_u', 'Dikte onderplaat', 'Bottom plate thickness')];
const section = (h) => [
  length('h', 'h', h[0], h[1]), length('b', 'b', 'Breedte flens', 'Flange width'), length('tw', 't_w', 'Dikte lijf', 'Web thickness'),
  length('tf', 't_f', 'Dikte flens', 'Flange thickness'), length('r', 'r', 'Afronding', 'Root radius'),
];
const total = { ...length('ht', 'h_t', 'Totale hoogte', 'Overall depth', 'computed'), ifc: 'OverallDepth' };
// The whole is centred: the plate lies under the middle, the section above it.
const placed = (shape, shapeInputs) => [
  { id: 'walsprofiel-vorm', type: shape, inputs: inputs(shapeInputs) },
  { id: 'walsprofiel', type: 'place@1', inputs: inputs({ profile: 'walsprofiel-vorm.profile', dx: '0', dy: 'tu / 2' }) },
  { id: 'onderplaat-vorm', type: 'rectangle@1', inputs: inputs({ b: 'bu', h: 'tu' }) },
  { id: 'onderplaat', type: 'place@1', inputs: inputs({ profile: 'onderplaat-vorm.profile', dx: '0', dy: '-h / 2' }) },
];

export function build() {
  const sfb = { types: [], left: [], differ: [] };
  for (const row of tables.files.sfb.rows) {
    const s = rolled(row.profiel);
    if (!s) { sfb.left.push(row.profiel); continue; }
    if (s.h !== row.h) sfb.differ.push(`${row.profiel} (tabel h = ${row.h}, walsprofiel ${s.h})`);
    sfb.types.push({
      id: slug(`sfb-${row.profiel}-${row.bu}x${row.tu}`), name: `SFB ${row.profiel} + ${row.bu}x${row.tu}`, aliases: [`SFB ${s.label} + ${row.bu}x${row.tu}`],
      values: { h: s.h, b: s.b, tw: s.tw, tf: s.tf, r: s.r, bu: row.bu, tu: row.tu },
    });
  }
  const ifb = { types: [], left: [], differ: [] };
  for (const row of tables.files.ifb.rows) {
    const s = rolled(row.halfprofiel);
    if (!s) { ifb.left.push(row.halfprofiel); continue; }
    if (s.h / 2 !== row.h || s.b !== row.bo) ifb.differ.push(`${row.halfprofiel} (tabel ${row.h} x ${row.bo}, half walsprofiel ${s.h / 2} x ${s.b})`);
    ifb.types.push({
      id: slug(`ifb-${row.halfprofiel}-${row.bu}x${row.tu}`), name: `IFB ½ ${row.halfprofiel} + ${row.bu}x${row.tu}`, aliases: [`IFB ${row.halfprofiel} + ${row.bu}x${row.tu}`, `IFB ${s.label} + ${row.bu}x${row.tu}`],
      values: { h: s.h / 2, b: s.b, tw: s.tw, tf: s.tf, r: s.r, bu: row.bu, tu: row.tu },
    });
  }
  return [
    family({
      id: 'sfb-ligger', kind: 'sfb', name: ['SFB-ligger', 'SFB beam'], ...sfb,
      text: ['Walsprofiel op een gelaste, bredere onderplaat (slim floor beam).', 'Rolled section on a welded, wider bottom plate (slim floor beam).'],
      parameters: [...section(['Hoogte walsprofiel', 'Depth of the rolled section']), ...plate, total],
      formulas: [{ parameter: 'ht', expression: 'h + tu' }],
      nodes: placed('iShape@1', { h: 'h', b: 'b', tw: 'tw', tf: 'tf', r: 'r', r2: '0', slope: '0' }),
    }),
    family({
      id: 'ifb-ligger', kind: 'ifb', name: ['IFB-ligger', 'IFB beam'], ...ifb,
      text: ['Half walsprofiel op een gelaste, bredere onderplaat (integrated floor beam).', 'Half a rolled section on a welded, wider bottom plate (integrated floor beam).'],
      parameters: [...section(['Hoogte half walsprofiel', 'Depth of the half section']), ...plate, total],
      formulas: [{ parameter: 'ht', expression: 'h + tu' }],
      nodes: placed('tShape@1', { h: 'h', b: 'b', tw: 'tw', tf: 'tf', r: 'r', r2: '0', r3: '0' }),
    }),
  ];
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-floor-beams.mjs')) {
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
  console.log(made.map((f) => f.path).join('\n'));
}
