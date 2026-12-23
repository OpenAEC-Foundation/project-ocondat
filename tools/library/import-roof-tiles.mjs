// Makes the roof tile system and the product lists of bricks and roof tiles of one maker.
// Only facts were read: names, sizes and article numbers. The shapes and colours are our own.
//   node tools/library/import-roof-tiles.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { DATE, IFC, SFB, VERSION, free, node, size, writeFamilies } from './import-library-parts.mjs';

const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const nl = (v) => String(v).replace('.', ',');
const PAGE = 'https://www.wienerberger.nl/producten/';
export const COLOURS = ['keramiek-rood', 'keramiek-bruin', 'keramiek-antraciet', 'keramiek-zwart'];

/** The rows of a table of the maker, numbers as numbers. */
function table(name) {
  const [head, ...rows] = readFileSync(new URL(`sources/wienerberger/${name}.tsv`, import.meta.url), 'utf8').trim().split(/\r?\n/).map((l) => l.split('\t'));
  return rows.map((r) => Object.fromEntries(head.map((k, i) => [k, ['article', 'tint', 'tints'].includes(k) || r[i] === '' || Number.isNaN(Number(r[i])) ? r[i] ?? '' : Number(r[i])])));
}
/** The shape of every model. A flat tile hangs with its nib below the batten: the height is that above it. */
export const roofTiles = () => table('models').map((m) => ({
  id: m.id, name: m.name, pitch: m.pitch, sheet: m.sheet,
  tile: {
    form: m.form, width: m.width, length: m.length, cover: (m.cover_min + m.cover_max) / 2, covers: [m.cover_min, m.cover_max], lath: [m.lath_min, m.lath_max],
    height: m.form === 'flat' ? Math.min(m.height, 32) : m.height, thickness: m.thickness, ridge: m.ridge, eaves: m.eaves, verge: [m.verge_left, m.verge_right],
    ridgeTile: { width: m.ridge_width, step: 322 }, ...(m.bond ? { bond: true } : {}),
  },
}));

const whole = (name, symbol, nlName, enName, value, minimum, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum, maximum, names: T(nlName, enName) });
const range = ([a, b]) => (a === b ? nl(a) : `${nl(a)}-${nl(b)}`);
export const FAMILIES = () => [{
  id: 'dakpannen', folder: 'systemen', category: 'systems', lod: 350, preview: 'ovh-vario',
  name: ['Dakpannen op latten', 'Roof tiles on battens'],
  text: ['Pannendak met tengels, panlatten, gevelpannen en nokvorsten. De latafstand en de dekkende breedte kunnen binnen de speling van de pan worden gekozen.', 'Tiled roof with counter battens, battens, verge tiles and ridge tiles. The batten spacing and the cover can be chosen within the play of the tile.'],
  classification: [IFC('IfcRoof'), SFB('47.10')],
  parameters: [
    ...[['l', 'l', 'Lengte pan', 'Tile length'], ['b', 'b', 'Breedte pan', 'Tile width'], ['lmin', 'a_min', 'Kleinste latafstand', 'Smallest batten spacing'], ['lmax', 'a_max', 'Grootste latafstand', 'Largest batten spacing'], ['dmin', 'b_min', 'Kleinste dekkende breedte', 'Smallest cover'], ['dmax', 'b_max', 'Grootste dekkende breedte', 'Largest cover']].map((p) => size(...p)),
    size('lat', 'a', 'Latafstand', 'Batten spacing', { role: 'type', minimum: 50, maximum: 500 }), size('dekkend', 'b_d', 'Dekkende breedte', 'Cover', { role: 'type', minimum: 100, maximum: 500 }),
    { name: 'kleur', kind: 'choice', unit: '1', role: 'type', choices: COLOURS, names: T('Kleur', 'Colour') },
    whole('rijen', 'n_r', 'Rijen per dakvlak', 'Rows per slope', 5, 2, 30), whole('kolommen', 'n_k', 'Pannen naast elkaar', 'Tiles side by side', 6, 3, 40), whole('vlakken', 'n_v', 'Dakvlakken', 'Slopes', 2, 1, 2),
    { name: 'helling', symbol: 'alpha', kind: 'number', unit: 'deg', role: 'instance', default: { number: 40 }, minimum: 15, maximum: 75, names: T('Dakhelling', 'Roof pitch') },
  ],
  nodes: [node('dak', 'tiledRoof', { lath: 'lat', cover: 'dekkend', rows: 'rijen', columns: 'kolommen', pitch: 'helling', slopes: 'vlakken', material: 'kleur' })],
  types: roofTiles().map(({ id, name, tile, pitch }) => ({
    id, name: `Dakpan ${name}`, names: T(`Dakpan ${name}`, `Roof tile ${name}`), aliases: [name, 'dakpan', 'Wienerberger', `${tile.width}x${tile.length}`, `latafstand ${range(tile.lath)}`, `minimaal ${pitch} graden`],
    values: { l: tile.length, b: tile.width, lmin: tile.lath[0], lmax: tile.lath[1], dmin: tile.covers[0], dmax: tile.covers[1], lat: Math.round((tile.lath[0] + tile.lath[1]) / 2), dekkend: tile.cover, kleur: COLOURS[0] },
    shape: { tile },
  })),
  sources: [{ name: 'Wienerberger, technische infobladen van de dakpannen', url: `${PAGE}dak/dakpannen.html`, consulted: DATE, use: 'De maten, de speling in latafstand en dekkende breedte en de kleinste dakhelling' }],
  note: 'De vorm van de pan, de sluitingen en de hulpstukken zijn vereenvoudigd en zelf getekend naar de hoofdmaten. Maten zijn nominaal: leg voor het uitzetten eerst pannen van de partij uit. Panhaken en ondervorst zijn niet getekend. Merknamen zijn een voorbeeld en geen aanbeveling.',
}];

/** The product lists: bricks, and roof tiles with the model of the system they belong to. */
export function productLists() {
  const models = roofTiles().sort((a, b) => b.name.length - a.name.length);
  const some = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined));
  const bricks = table('bricks').map((b) => some({ article: b.article, name: b.name, l: b.l, b: b.b, h: b.h, method: b.method, place: b.place, mass: b.mass, tolerance: b.tolerance, range: b.range, tints: b.tints ? String(b.tints).split(' ') : '', page: b.page }));
  const tiles = table('tiles').map((t) => some({ article: t.article, name: t.name, model: models.find((m) => t.name.startsWith(`${m.name} `))?.id, mass: t.mass, tints: t.tint ? [t.tint] : '', page: t.page }));
  return [
    ['wienerberger-bakstenen', 'brick', ['Gevelbakstenen van Wienerberger', 'Facing bricks by Wienerberger'], bricks, 'gevel/gevelbakstenen.html'],
    ['wienerberger-dakpannen', 'roof-tile', ['Dakpannen van Wienerberger', 'Roof tiles by Wienerberger'], tiles, 'dak/dakpannen.html'],
  ].map(([id, kind, names, items, page]) => ({
    id, document: serialize({
      header: header(`urn:openaec:library:nl:producten:${id}:${VERSION}`, VERSION, DATE), imports: [{ uri: SCHEMA_ID }], schemas: {},
      data: [{
        path: `/library/nl/producten/${id}`,
        attributes: {
          'openaec::label': names[0], 'openaec::library::names': T(...names),
          'openaec::library::provenance': { source: `Wienerberger, ${kind === 'brick' ? 'gevelbakstenen' : 'dakpannen'}`, rights: 'own', sources: [{ name: names[0], url: PAGE + page, consulted: DATE, use: 'Namen, artikelnummers en maten' }], note: 'De tinten zijn een eigen benadering van de kleur. Het assortiment en de maten kunnen wijzigen; de productpagina is leidend.' },
          'openaec::library::products': { maker: 'Wienerberger', kind, base: PAGE, items },
        },
      }],
    }),
  }));
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-roof-tiles.mjs')) {
  writeFamilies(FAMILIES());
  for (const { id, document } of productLists()) {
    const url = new URL(`../../library/nl/producten/${id}.ifcx`, import.meta.url);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
}
