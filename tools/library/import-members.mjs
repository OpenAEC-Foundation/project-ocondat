// Makes steel beams and columns from the steel sections of the library: one
// family per series and role, each size drawn out to a member with a length.
//   node tools/library/import-members.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { readFamily } from './src/engine.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
// The assembly codes of a steel column or beam in a frame.
const NLSFB = { system: 'NL-SfB 2005', code: '28.11', uri: 'https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/28.11' };
const STABU = { system: 'STABU2', code: '25.31', reason: 'Hoofdstuk 25 metaalconstructiewerk, paragraaf skelet, zoals openbare bestekken in de STABU-systematiek die nummeren; niet nagekeken in de catalogus van STABU.' };

const ROLES = {
  beam: { folder: 'ligger', nl: 'Stalen ligger', en: 'Steel beam', type: 'Ligger', ifc: 'IfcBeam', category: 'beams', node: 'extrude@1', length: 6000, text: ['als ligger, met een lengte', 'as a beam, with a length'] },
  column: { folder: 'kolom', nl: 'Stalen kolom', en: 'Steel column', type: 'Kolom', ifc: 'IfcColumn', category: 'columns', node: 'extrudeUp@1', length: 3000, text: ['als kolom, met een hoogte', 'as a column, with a height'] },
};
/** Which series become which members. */
export const MEMBERS = {
  beam: ['hea', 'heb', 'hem', 'ipe', 'inp', 'unp', 'upe', 'koker-warm', 'koker-koud'],
  column: ['hea', 'heb', 'hem', 'ipe', 'koker-warm', 'koker-koud', 'buis'],
};

function member(role, series) {
  const r = ROLES[role];
  const text = readFileSync(new URL(`library/shared/profiles/${series}/family.ifcx`, root), 'utf8');
  const profile = readFamily(JSON.parse(text));
  const name = (list, language) => list.find((n) => n.language === language).text;
  const path = `/library/nl/28-draagconstructie/${r.folder}-${series}`;
  const [section] = profile.graph.nodes;
  const length = { name: 'L', symbol: 'L', kind: 'length', unit: 'mm', role: 'instance', default: { number: r.length }, minimum: 10, names: role === 'beam' ? T('Lengte', 'Length') : T('Hoogte', 'Height') };
  const types = profile.types.map((t) => ({ id: t.id, name: `${r.type} ${t.name}`, status: t.status, aliases: [t.name, ...t.aliases.map((a) => `${r.type} ${a}`)], values: t.values }));
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': `${r.nl} ${name(profile.names, 'nl')}`,
        'openaec::library::family': { id: `nl-${r.folder}-${series}`, version: VERSION, status: 'proof', category: r.category, region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'steel', ...(profile.identity.preview ? { preview: profile.identity.preview } : {}) },
        'openaec::library::names': T(`${r.nl} ${name(profile.names, 'nl')}`, `${r.en} ${name(profile.names, 'en')}`),
        'openaec::library::descriptions': T(`${name(profile.descriptions, 'nl').replace(/\.$/, '')}, ${r.text[0]}.`, `${name(profile.descriptions, 'en').replace(/\.$/, '')}, ${r.text[1]}.`),
        'openaec::library::classification': [IFC(r.ifc), NLSFB, STABU],
        'openaec::library::provenance': {
          source: `OpenAEC Library, staalprofiel ${name(profile.names, 'nl')}`,
          sourceSha256: sha256(text),
          rights: 'own',
          sources: [
            { name: `OpenAEC Library, ${profile.path}`, consulted: DATE, use: 'De doorsnede en haar maten' },
            { name: 'bSDD, NL-SfB 2005', url: NLSFB.uri, consulted: DATE, use: 'De NL-SfB-code' },
          ],
          note: 'De doorsnede is die van het profiel; hier heeft zij een lengte en is zij een bouwdeel. Aansluitingen, kopplaten en gaten horen bij een hoger detailniveau.',
        },
        'openaec::parametric::parameters': [...profile.parameters, length],
        'openaec::parametric::formulas': profile.formulas,
        'openaec::parametric::constraints': profile.constraints,
        'openaec::nodes': {
          version: '0.1',
          nodes: [section, { id: r.folder, type: r.node, inputs: [{ name: 'profile', from: `${section.id}.profile` }, { name: 'length', expression: 'L' }, { name: 'material', text: 'steel' }] }],
        },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': { id: t.id, family: path, status: t.status ?? 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
      },
    }))],
  });
  return { path, document };
}

export const build = () => Object.entries(MEMBERS).flatMap(([role, list]) => list.map((series) => member(role, series)));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-members.mjs')) {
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
  console.log(`${made.length} families`);
}
