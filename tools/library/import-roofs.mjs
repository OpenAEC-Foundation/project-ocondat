// Makes the steel roof decks. The middle of each sheet was read from the
// section drawing of the maker; the section is that line with the thickness of
// the sheet around it.
//   node tools/library/import-roofs.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const PATH = '/library/nl/27-daken/dakplaat-staal';
export const SOURCE = JSON.parse(readFileSync(new URL('./sources/sab/roof-decks.json', import.meta.url), 'utf8'));
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const nl = (v, digits) => v.toFixed(digits).replace('.', ',');
const round = (v) => Math.round(v * 1000) / 1000;

/** The outline of a sheet of thickness t around its middle line; corners keep the thickness. */
export function sheetOutline(line, t) {
  const normals = line.slice(1).map(([x, y], i) => { const [u, v] = line[i]; const l = Math.hypot(x - u, y - v); return [(v - y) / l, (x - u) / l]; });
  const side = (s) => line.map(([x, y], i) => {
    const [a, b] = [normals[Math.max(0, i - 1)], normals[Math.min(normals.length - 1, i)]];
    const k = (s * t) / 2 / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k];
  });
  return [...side(-1), ...side(1).reverse()];
}

const types = SOURCE.decks.flatMap(({ profile, height, cover, line, mass }) => {
  const mid = Math.max(...line.map((p) => p[0])) / 2;
  return Object.entries(mass).map(([key, G]) => {
    const t = Number(key);
    const [, number, width] = /^(\d+)R\/(\d+)$/.exec(profile);
    return {
      id: `${number}r-${width}-${key.replace('.', '-')}`, name: `SAB ${profile}, ${nl(t, 2)} mm`,
      aliases: [`SAB ${number}R/${width}`, `${number}R/${width}/${nl(t, 2)}`, `${number}R${width}`, `${number}R+/${width}`, `dakplaat ${height} mm`, `cannelureplaat ${height}`],
      values: { h: height, bw: cover, t, G },
      shape: { regions: [{ material: 'staal-thermisch-verzinkt', loops: [sheetOutline(line, t).map(([x, y]) => [round(x - mid), round(y - height / 2)])] }] },
      product: { manufacturer: 'SAB-profiel', article: `SAB ${profile}` },
    };
  });
});

export const build = () => serialize({
  header: header(`urn:openaec${PATH.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
  imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
  schemas: {},
  data: [{
    path: PATH,
    children: Object.fromEntries(types.map((t) => [t.id, `${PATH}/types/${t.id}`])),
    attributes: {
      'openaec::label': 'Stalen dakplaat',
      'openaec::library::family': { id: 'nl-dakplaat-staal', version: VERSION, status: 'proof', category: 'roofs', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'staal-thermisch-verzinkt', preview: '106r-750-0-75' },
      'openaec::library::names': T('Stalen dakplaat', 'Steel roof deck'),
      'openaec::library::descriptions': T('Geprofileerde stalen plaat die een plat dak draagt.', 'Profiled steel sheet that carries a flat roof.'),
      'openaec::library::classification': [
        { system: 'IFC 4.3', code: 'IfcPlate', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcPlate' },
        { system: 'NL-SfB 2005', code: '27.21', uri: 'https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/27.21' },
      ],
      'openaec::library::provenance': {
        source: SOURCE.source, rights: 'own',
        sources: SOURCE.decks.map((d) => ({ name: `SAB-profiel, SAB ${d.profile}`, url: d.url, consulted: DATE, use: 'De doorsnedetekening, de werkende breedte en de massa per m²' })),
        note: 'De vorm is uitgelezen uit de doorsnedetekening van de fabrikant. Massa volgens de fabrikant, voor staal zonder perforatie. Neem draagkracht en overspanning uit de tabellen van de fabrikant.',
      },
      'openaec::parametric::parameters': [
        { name: 'h', symbol: 'h', kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T('Profielhoogte', 'Profile height') },
        { name: 'bw', symbol: 'b_w', kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T('Werkende breedte', 'Cover width') },
        { name: 't', symbol: 't', kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T('Plaatdikte', 'Sheet thickness') },
        { name: 'G', symbol: 'G', kind: 'number', unit: 'kg/m2', role: 'fixed', names: T('Massa per m² volgens de fabrikant', 'Mass per m² by the maker') },
      ],
      'openaec::parametric::formulas': [],
      'openaec::parametric::constraints': [],
      'openaec::nodes': { version: '0.1', nodes: [{ id: 'doorsnede', type: 'typeShape@1', inputs: [] }] },
    },
  }, ...types.map((t) => ({
    path: `${PATH}/types/${t.id}`,
    attributes: {
      'openaec::label': t.name,
      'openaec::library::type': { id: t.id, family: PATH, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
      'openaec::library::shape': t.shape,
      'openaec::library::product': t.product,
    },
  }))],
});

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-roofs.mjs')) {
  const url = new URL(`library/${PATH.replace('/library/', '')}/family.ifcx`, root);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, build());
  updateCollection(new URL('library/nl/library.ifcx', root), { owned: (path) => path === PATH, families: [{ family: PATH, version: VERSION }], edition: '2026.52', date: DATE });
  console.log(`${types.length} sizes`);
}
