// The materials that components share beside the ones of the details: plastics, rubber,
// textile, plants and painted steel, with the density and the conductivity of the
// metals, glass and hardwood that the other files do not give.
import { readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { DOUBLES } from './src/materials.mjs';

const DATE = '2026-12-24';
const ID = 'urn:openaec:library:nl:common-materials:1.0.0';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const PLASTIC = 'NEN47_22_kunststof';

/** id, names, category, base, type, pattern, colour, density, conductivity */
export const MATERIALS = [
  ['kunststof', ['kunststof', 'plastic'], 'plastic', 'kunststof', null, PLASTIC, [0.62, 0.64, 0.66], 1200, 0.2],
  ['kunststof-pe', ['kunststof PE', 'polyethylene'], 'plastic', 'kunststof', 'pe', PLASTIC, [0.2, 0.21, 0.23], 950, 0.4],
  ['kunststof-nylon', ['kunststof nylon', 'nylon'], 'plastic', 'kunststof', 'nylon', PLASTIC, [0.72, 0.72, 0.7], 1150, 0.25],
  ['rubber', ['rubber', 'rubber'], 'plastic', 'rubber', null, PLASTIC, [0.13, 0.13, 0.14], 1200, 0.17],
  ['bentoniet', ['bentoniet', 'bentonite'], 'other', 'bentoniet', null, 'CUSTOM_0_bentoniet', [0.42, 0.38, 0.33], 1600, 0.8],
  ['textiel', ['textiel', 'textile'], 'other', 'textiel', null, 'CUSTOM_0_textiel', [0.55, 0.57, 0.6], 200, 0.06],
  ['beplanting', ['beplanting', 'plants'], 'other', 'beplanting', null, 'CUSTOM_0_beplanting', [0.36, 0.5, 0.24], null, null],
  ['staal-gelakt', ['staal gelakt', 'painted steel'], 'steel', 'staal', 'gelakt', 'NEN47_18_staal', [0.86, 0.87, 0.88], 7850, 50],
];
/** The density in kg/m3 and the conductivity in W/(m K) of materials that stand in another file. */
export const VALUES = [
  ['staal', 7850, 50], ['betonstaal', 7850, 50], ['staal-rvs', 7900, 17], ['staal-gietijzer', 7200, 50], ['metaal-koper', 8900, 380], ['metaal-messing', 8400, 120],
  ['glas', 2500, 1], ['hout-loof', 700, 0.18],
];

const root = new URL('../../library/', import.meta.url);
const values = (id, density, conductivity) => ({
  path: `/library/nl/material-properties/${id}`,
  attributes: {
    'openaec::label': id, 'openaec::links': [{ relation: 'material', target: `/library/nl/materials/${id}` }],
    'openaec::library::properties': { material: id, conductivity, conductivitySource: 'algemeen bekende richtwaarde', assumed: true, density },
  },
});
export const document = () => serialize({
  header: header(ID, '1.0.0', DATE),
  imports: [SCHEMA_ID, 'urn:openaec:library:schema:details:0.1.0', 'urn:openaec:library:nl:materials:1.0.0'].map((uri) => ({ uri })),
  schemas: {},
  data: [
    ...MATERIALS.map(([id, names, category, base, type, pattern, colour]) => ({
      path: `/library/nl/materials/${id}`,
      attributes: { 'openaec::label': names[0], 'openaec::library::names': T(...names), 'openaec::library::material': { id, category, base, ...(type ? { type } : {}), pattern, colour, opacity: 1 } },
    })),
    ...MATERIALS.filter((m) => m[7]).map((m) => values(m[0], m[7], m[8])), ...VALUES.map((v) => values(...v)),
  ],
});

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-common-materials.mjs')) {
  writeFileSync(new URL('nl/materials/common.ifcx', root), document());
  // The shared file keeps the colours of bricks, tiles and mortar only.
  const shared = new URL('shared/materials/materials.ifcx', root);
  const old = JSON.parse(readFileSync(shared, 'utf8'));
  writeFileSync(shared, serialize({ ...old, data: old.data.filter((n) => !DOUBLES.has(n.attributes['openaec::library::material']?.id)) }));
}
