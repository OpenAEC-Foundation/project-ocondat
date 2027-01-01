// The light and the heavy IPE series, IPE A and IPE O: the shape and texts of the IPE series, with
// sizes of their own. Run import-members.mjs after it for the beams and columns.
//   node tools/library/import-steel-ipe.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-28';
const SOURCE = { name: 'ArcelorMittal Orange Book, IPE-profielen, maten en eigenschappen', url: 'https://orangebook.arcelormittal.com/fr/node/6', consulted: DATE, use: 'Alle maten' };
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
/** Size, then h, b, tw, tf and r in mm, and the mass in kg/m to check them with. */
const rows = (text) => text.trim().split(/\s*\n\s*/).map((row) => row.split(' ').map(Number));
export const SERIES = [
  { id: 'ipe-a', letter: 'A', name: 'IPE A', text: ['I-profiel, evenwijdige flenzen, lichte reeks. EN 10365.', 'I-section, parallel flanges, light series. EN 10365.'], rows: rows(`
    80 78 46 3.3 4.2 5 5.0
    100 98 55 3.6 4.7 7 6.9
    120 117.6 64 3.8 5.1 7 8.7
    140 137.4 73 3.8 5.6 7 10.5
    160 157 82 4 5.9 9 12.7
    180 177 91 4.3 6.5 9 15.4
    200 197 100 4.5 7 12 18.4
    220 217 110 5 7.7 12 22.2
    240 237 120 5.2 8.3 15 26.2
    270 267 135 5.5 8.7 15 30.7
    300 297 150 6.1 9.2 15 36.5
    330 327 160 6.5 10 18 43
    360 357.6 170 6.6 11.5 18 50.2
    400 397 180 7 12 21 57.4
    450 447 190 7.6 13.1 21 67.2
    500 497 200 8.4 14.5 21 79.4
    550 547 210 9 15.7 24 92.1
    600 597 220 9.8 17.5 24 108`) },
  { id: 'ipe-o', letter: 'O', name: 'IPE O', text: ['I-profiel, evenwijdige flenzen, zware reeks. EN 10365.', 'I-section, parallel flanges, heavy series. EN 10365.'], rows: rows(`
    180 182 92 6 9 9 21.3
    200 202 102 6.2 9.5 12 25.1
    220 222 112 6.6 10.2 12 29.4
    240 242 122 7 10.8 15 34.3
    270 274 136 7.5 12.2 15 42.3
    300 304 152 8 12.7 15 49.3
    330 334 162 8.5 13.5 18 57
    360 364 172 9.2 14.7 18 66
    400 404 182 9.7 15.5 21 75.7
    450 456 192 11 17.6 21 92.4
    500 506 202 12 19 21 107
    550 556 212 12.7 20.2 24 123
    600 610 224 15 24 24 154`) },
];

export function documentOf(series) {
  const like = JSON.parse(readFileSync(new URL('library/shared/profiles/ipe/family.ifcx', root), 'utf8'));
  const [family] = like.data;
  const path = `/library/shared/profiles/${series.id}`;
  const types = series.rows.map(([size, h, b, tw, tf, r]) => ({
    id: `${series.id}-${size}`, name: `${series.name} ${size}`,
    aliases: [`IPE${series.letter}${size}`, `IPE${size}${series.letter}`, `IPE ${size} ${series.letter}`, `${size}${series.letter}`], values: { h, b, tw, tf, r },
  }));
  const attributes = { ...family.attributes };
  delete attributes['openaec::library::provenance'];
  return serialize({
    ...like,
    header: { ...like.header, id: `urn:openaec:library:shared:profiles:${series.id}:${VERSION}`, timestamp: `${DATE}T00:00:00Z` },
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        ...attributes,
        'openaec::label': series.name,
        'openaec::library::family': { ...attributes['openaec::library::family'], id: series.id },
        'openaec::library::names': T(series.name, series.name),
        'openaec::library::descriptions': T(...series.text),
        'openaec::library::provenance': { source: SOURCE.name, rights: 'own', sources: [SOURCE] },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: { 'openaec::label': t.name, 'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) } },
    }))],
  });
}

if (process.argv[1]?.endsWith('import-steel-ipe.mjs')) {
  for (const series of SERIES) {
    const folder = new URL(`library/shared/profiles/${series.id}/`, root);
    mkdirSync(folder, { recursive: true });
    writeFileSync(new URL('family.ifcx', folder), documentOf(series));
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => SERIES.some((s) => path === `/library/shared/profiles/${s.id}`),
    families: SERIES.map((s) => ({ family: `/library/shared/profiles/${s.id}`, version: VERSION })),
    materials: [], edition: '2026.52', date: DATE,
  });
  console.log(`${SERIES.length} series, ${SERIES.reduce((n, s) => n + s.rows.length, 0)} sizes`);
}
