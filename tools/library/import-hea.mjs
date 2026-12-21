// Converts the HEA rows of steelprofile.json to one library family.
// Run once per correction of the table: node tools/library/import-hea.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';

const root = new URL('../../', import.meta.url);
const version = '1.0.0';
const path = '/library/shared/profiles/hea';
const sourceText = readFileSync(new URL('steelprofile.json', root), 'utf8');
const rows = Object.assign({}, ...JSON.parse(sourceText));
const COLUMNS = ['h', 'b', 'tw', 'tf', 'r'];

const names = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const size = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: name === 'r' ? 0 : 0.1, names: names(nl, en) });
const computed = (name, symbol, unit, nl, en) => ({ name, symbol, kind: 'number', unit, role: 'computed', names: names(nl, en) });
/** Other names of a size, without empty ones or ones that differ only in case. */
const aliasesOf = (synonyms) => synonyms.filter((s, i) => s && synonyms.findIndex((t) => t.toLowerCase() === s.toLowerCase()) === i);

const types = Object.entries(rows).filter(([name]) => /^HEA\d+$/.test(name)).map(([name, [{ shape_coords: values, synonyms = [] }]]) => {
  const id = name.replace('HEA', 'hea-');
  return {
    path: `${path}/types/${id}`,
    attributes: {
      'openaec::label': name.replace('HEA', 'HEA '),
      'openaec::library::type': {
        id, family: path, status: 'active', aliases: aliasesOf(synonyms), values: COLUMNS.map((parameter, i) => ({ parameter, number: values[i] })),
      },
    },
  };
});

const family = {
  path,
  children: Object.fromEntries(types.map((t) => [t.attributes['openaec::library::type'].id, t.path])),
  attributes: {
    'openaec::label': 'HEA-profiel',
    'openaec::library::family': { id: 'hea', version, status: 'proof', category: 'profiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final' },
    'openaec::library::names': names('HEA-profiel', 'HEA beam section'),
    'openaec::library::descriptions': names(
      'Breedflensprofiel van staal, licht. Maten volgens EN 10365; oppervlakte en massa volgen uit de maten.',
      'Light wide-flange steel section. Sizes to EN 10365; area and mass follow from the sizes.',
    ),
    'openaec::library::classification': [
      { system: 'IFC 4.3', code: 'IfcBeam', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcBeam' },
      { system: 'NL-SfB 2005', code: '28.11', uri: 'https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/28.11' },
    ],
    'openaec::library::provenance': {
      source: 'steelprofile.json', sourceSha256: sha256(sourceText), rights: 'own', note: 'Rijen gelijk aan de maattabel in open-pdf-studio-library, collectie en-steel-profiles 1.5.0.',
    },
    'bsi::ifc::class': { code: 'IfcBeam', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcBeam' },
    'openaec::parametric::parameters': [
      size('h', 'h', 'Hoogte', 'Height'),
      size('b', 'b', 'Breedte', 'Width'),
      size('tw', 't_w', 'Lijfdikte', 'Web thickness'),
      size('tf', 't_f', 'Flensdikte', 'Flange thickness'),
      size('r', 'r', 'Afrondingsstraal', 'Root radius'),
      { name: 'length', symbol: 'L', kind: 'length', unit: 'mm', role: 'instance', default: { number: 1000 }, minimum: 1, maximum: 30000, names: names('Lengte', 'Length') },
      { name: 'density', symbol: 'ρ', kind: 'number', unit: 'kg/m3', role: 'computed', names: names('Volumieke massa', 'Density') },
      computed('area', 'A', 'mm2', 'Oppervlakte doorsnede', 'Cross-section area'),
      computed('massPerMetre', 'G', 'kg/m', 'Massa per meter', 'Mass per metre'),
      computed('mass', 'm', 'kg', 'Massa', 'Mass'),
    ],
    'openaec::parametric::formulas': [
      { parameter: 'density', expression: '7850' },
      { parameter: 'area', expression: '2 * b * tf + (h - 2 * tf) * tw + (4 - pi) * r * r' },
      { parameter: 'massPerMetre', expression: 'area * density / 1000000' },
      { parameter: 'mass', expression: 'massPerMetre * length / 1000' },
    ],
    'openaec::parametric::constraints': [],
    'openaec::nodes': {
      version: '0.1',
      nodes: [
        { id: 'section', type: 'iSection@1', inputs: COLUMNS.map((name) => ({ name, expression: name })) },
        { id: 'beam', type: 'extrude@1', inputs: [{ name: 'profile', from: 'section.profile' }, { name: 'length', expression: 'length' }, { name: 'material', text: 'steel' }] },
      ],
    },
  },
};

const target = new URL('library/shared/profiles/hea/', root);
mkdirSync(target, { recursive: true });
writeFileSync(new URL('family.ifcx', target), serialize({
  header: header(`urn:openaec:library:shared:profiles:hea:${version}`, version, '2026-12-19'),
  imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
  schemas: {},
  data: [family, ...types],
}));
console.log(`${types.length} types written to ${fileURLToPath(target)}`);
