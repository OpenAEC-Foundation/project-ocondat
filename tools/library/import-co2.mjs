// Makes the CO2 values of materials from the table in sources/oekobaudat. The values
// are those of the database, unchanged, with every scenario that it gives.
//   node tools/library/import-co2.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const table = JSON.parse(readFileSync(new URL('sources/oekobaudat/gwp.json', import.meta.url), 'utf8'));
const names = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
export const FILE = new URL('../../library/nl/materials/co2.ifcx', import.meta.url);

export function build() {
  const header = { id: 'urn:openaec:library:nl:material-values:co2:1.0.0', ifcxVersion: 'ifcx_alpha', dataVersion: '1.0.0', author: 'OpenAEC Foundation', timestamp: `${table.read}T00:00:00Z` };
  const imports = ['schema:0.1.0', 'schema:materials:0.1.0', 'nl:materials:1.0.0'].map((s) => ({ uri: `urn:openaec:library:${s}` }));
  const data = table.rows.map(({ id, group, nl, original, uuid, version, owner, reference, valid, values, ...rest }) => ({
    path: `/library/nl/material-values/co2/${id}`,
    attributes: {
      'openaec::label': nl,
      'openaec::material::environment': {
        id, names: names(nl, original), group: names(table.groups[group].nl, table.groups[group].en), original, ...rest, indicator: table.indicator, values, status: 'to-verify',
        source: table.source, url: `https://www.oekobaudat.de/OEKOBAU.DAT/datasetdetail/process.xhtml?uuid=${uuid}&version=${version}`, uuid, version, owner, reference, valid, read: table.read,
      },
    },
  }));
  return `{\n  "header": ${JSON.stringify(header)},\n  "imports": ${JSON.stringify(imports)},\n  "schemas": {},\n  "data": [\n${data.map((n) => `    ${JSON.stringify(n)}`).join(',\n')}\n  ]\n}\n`;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-co2.mjs')) {
  writeFileSync(FILE, build());
  console.log(`${table.rows.length} materials`);
}
