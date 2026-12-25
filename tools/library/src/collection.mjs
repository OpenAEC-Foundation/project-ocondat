// Keeps the list of families in a country collection (library.ifcx) up to date.
// Each import script owns some families; it replaces only those and keeps the rest.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './ifcx.mjs';

const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const documentId = ({ family, version }) => `urn:openaec${family.replaceAll('/', ':')}:${version}`;

/**
 * @param file      URL of library.ifcx
 * @param owned     says whether a family path belongs to the caller
 * @param families  [{ family, version }] of the caller, in their order
 * @param materials IDs of material documents the caller uses
 */
export function updateCollection(file, { owned, families, materials = [], edition, date }) {
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const oldList = old?.data[0].attributes['openaec::library::collection'].families ?? [];
  const list = [...oldList.filter((f) => !owned(f.family)), ...families];
  const oldMaterials = (old?.imports ?? []).map((i) => i.uri).filter((uri) => uri.includes(':materials'));
  const imports = [...new Set([SCHEMA_ID, ...oldMaterials, ...materials, ...list.map(documentId)])];
  writeFileSync(file, serialize({
    // An importer that ran before does not turn the date back.
    header: header(`urn:openaec:library:nl:${edition}`, `${edition}.0`, [date, old?.header.timestamp.slice(0, 10) ?? ''].sort().at(-1)),
    imports: imports.map((uri) => ({ uri })),
    schemas: {},
    data: [{
      path: '/library/nl',
      attributes: {
        'openaec::label': 'Nederland',
        'openaec::library::names': T('Nederland', 'Netherlands'),
        'openaec::library::collection': { country: 'NL', edition, families: list },
      },
    }],
  }));
}
