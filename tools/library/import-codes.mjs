// Writes the objects of NLCS, the Dutch CAD standard for civil works, as one IFCX code list.
// The tables come from the publication of NLCS 5.02, licensed under CC BY 4.0, reduced to
// the columns used here (sources/nlcs/NOTICE.md).
//   node tools/library/import-codes.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { NLCS } from './src/coding.mjs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';

const VERSION = '1.0.0';
const DATE = '2026-12-23';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const read = (name) => readFileSync(new URL(`./sources/nlcs/${name}.tsv`, import.meta.url), 'utf8');
const rows = (text) => { const [head, ...rest] = text.trimEnd().split(/\r?\n/).map((l) => l.split('\t')); return rest.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))); };

export function build() {
  const text = read('objects');
  const colours = new Map(rows(read('colors')).map((c) => [c.number, c.hex]));
  const path = '/library/shared/codes/nlcs';
  return serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      attributes: {
        'openaec::label': NLCS.system,
        'openaec::library::names': T('Nederlandse CAD Standaard, objecten', 'Dutch CAD standard, objects'),
        'openaec::library::provenance': {
          source: 'NLCS 5.02, DigiGO', sourceSha256: sha256(text), rights: 'licensed',
          sources: [{ name: 'NLCS 5.02, objecttabellen', url: NLCS.uri, consulted: DATE, use: 'De objecten met hoofdgroep, elementen, kleur, lijndikte en lijntype' }],
          note: 'De kleur, de lijndikte en het lijntype zijn die van de status nieuw werk. De tabellen zijn ingekort tot de kolommen die hier nodig zijn.',
        },
        'openaec::library::codelist': {
          system: NLCS.system, version: '5.02', uri: NLCS.uri,
          groups: rows(read('groups')).map((g) => ({ code: g.code, name: g.description.replace(/[A-Z]{2}(?=[a-z])/, (m) => m[0] + m[1].toLowerCase()).replace(/(?<=[a-z])[A-Z]/g, (c) => c.toLowerCase()).replace(/(kerende|ische)constructies$/, '$1 constructies') })),
          codes: rows(text).map((o) => ({
            id: Number(o.id), code: `${o.group}-${o.name}`, group: o.group, ...(o.parent ? { parent: Number(o.parent) } : {}), ...(o.element ? { elements: o.element } : {}),
            ...(colours.has(o.kl_n) ? { colour: colours.get(o.kl_n) } : {}), ...(Number(o.lw_n) > 0 ? { lineweight: Number(o.lw_n) } : {}), ...(o.lt_n ? { linetype: o.lt_n } : {}),
          })),
        },
      },
    }],
  });
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-codes.mjs')) {
  const url = new URL('../../library/shared/codes/nlcs.ifcx', import.meta.url);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, build());
}
