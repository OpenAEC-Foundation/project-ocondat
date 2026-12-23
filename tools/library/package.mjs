// Puts the library in one project folder for the IFCX Explorer check:
//   node tools/library/package.mjs <new-folder> <folder-with-ifcx-explorer> [2d|3d]
// A project holds at most 2048 documents. The library has more, so check it in two halves:
// one with the drawings (2d) and one with the models (3d); both hold all the sources.
// The IFC, USD and IFCCAD schemas come from that checkout; they are not copied
// into this repository.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { derivedFiles, loadLibrary } from './build.mjs';
import { header, serialize } from './src/ifcx.mjs';

const [target, explorer, half] = process.argv.slice(2);
if (!target || !explorer) throw new Error('Usage: package.mjs <new-folder> <folder-with-ifcx-explorer>');
if (half && !['2d', '3d'].includes(half)) throw new Error('The half is 2d or 3d');
if (existsSync(target)) throw new Error(`${target} already exists`);

const library = loadLibrary();
const schemas = join(explorer, 'crates/ifcx-reference/schemas');
const external = readdirSync(schemas).filter((f) => ({ '2d': /^(ifc-core|ifccad)/, '3d': /^(ifc-core|usd)/ }[half] ?? /^(ifc-core|usd|ifccad)/).test(f))
  .map((f) => ({ file: `schemas/external/${f}`, content: readFileSync(join(schemas, f), 'utf8') }));
const left = { '2d': '/3d.ifcx', '3d': '/2d.ifcx' }[half];
const files = [...library.sources.map(({ file, text }) => ({ file, content: text })), ...derivedFiles(library), ...external].filter(({ file }) => !left || !file.endsWith(left));
const entry = 'urn:openaec:library:package';
// The manifest covers the exact bytes, also of schemas with other line ends.
const sha256 = (content) => createHash('sha256').update(content).digest('hex');
const idOf = (content) => JSON.parse(content).header.id;
files.push({
  file: 'project.ifcx',
  content: serialize({
    header: header(entry, '0.1.0', '2026-12-19'),
    imports: files.filter((f) => !f.file.startsWith('schemas/')).map((f) => ({ uri: idOf(f.content) })),
    schemas: {},
    data: [{ path: '/library', children: { nl: '/library/nl' }, attributes: { 'openaec::label': 'Ocondat' } }],
  }),
});
for (const { file, content } of files) {
  mkdirSync(dirname(join(target, file)), { recursive: true });
  writeFileSync(join(target, file), content);
}
writeFileSync(join(target, 'manifest.json'), JSON.stringify({
  format: 'openaec-ifcx-project',
  version: '0.1',
  projectId: 'urn:openaec:library:proof',
  entrypoint: entry,
  requiredProfiles: ['ifcx-alpha'],
  files: files.map(({ file, content }) => ({ path: file, id: idOf(content), profile: 'ifcx-alpha', sha256: sha256(content) })),
}, null, 2));
console.log(`${files.length} documents written to ${target}`);
