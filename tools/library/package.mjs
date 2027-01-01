// Puts the library in one project folder for the IFCX Explorer check:
//   node tools/library/package.mjs <new-folder> <folder-with-ifcx-explorer> [2d|3d|2d-1..2d-6|3d-1..3d-6]
// A project holds at most 2048 documents. The library has more, so check it in parts:
// the drawings (2d) and the models (3d), each in sixths (-1 to -6). A sixth holds a sixth of the
// components and details, the components that these name, and all that they share.
// The IFC, USD and IFCCAD schemas come from that checkout; they are not copied
// into this repository.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { derivedFiles, loadLibrary } from './build.mjs';
import { prepare } from './src/derive.mjs';
import { header, serialize } from './src/ifcx.mjs';

const [target, explorer, part] = process.argv.slice(2);
if (!target || !explorer) throw new Error('Usage: package.mjs <new-folder> <folder-with-ifcx-explorer>');
const [, kind, turn] = /^([23]d)(?:-([1-6]))?$/.exec(part ?? '') ?? [];
if (part && !kind) throw new Error('The part is 2d or 3d, with -1 to -6 for a sixth of it');
if (existsSync(target)) throw new Error(`${target} already exists`);

const library = loadLibrary();
const schemas = join(explorer, 'crates/ifcx-reference/schemas');
const external = readdirSync(schemas).filter((f) => ({ '2d': /^(ifc-core|ifccad)/, '3d': /^(ifc-core|usd)/ }[kind] ?? /^(ifc-core|usd|ifccad)/).test(f))
  .map((f) => ({ file: `schemas/external/${f}`, content: readFileSync(join(schemas, f), 'utf8') }));
const left = { '2d': '/3d.ifcx', '3d': '/2d.ifcx' }[kind];

// The components of a part: its own sixth, and what those and its details point at, and so on.
const share = (list) => (turn ? list.filter((_, i) => i % 6 === turn - 1) : list);
const byPath = new Map(library.families.map((f) => [f.family.path, f]));
const details = share(library.details);
const families = new Set();
const follow = ({ text }) => { for (const [path] of text.matchAll(/\/library\/(?:nl|shared)\/[a-z0-9-]+\/[a-z0-9-]+/g)) { const f = byPath.get(path); if (f && !families.has(f)) { families.add(f); follow(f); } } };
for (const f of share(library.families)) { families.add(f); follow(f); }
details.forEach(follow);
// The collection names and imports every component; a part names those that it holds.
const absent = new Set([...library.families.filter((f) => !families.has(f)), ...library.details.filter((d) => !details.includes(d))].map((f) => f.document.header.id));
const absentFiles = new Set([...library.families, ...library.details].filter((f) => absent.has(f.document.header.id)).map((f) => f.file));
const missing = new Set([...byPath].filter(([, f]) => !families.has(f)).map(([path]) => path));
const lessened = ({ document, text }) => {
  if (!turn || !document.data.some((n) => n.attributes?.['openaec::library::collection'])) return text;
  return serialize({ ...document, imports: document.imports.filter((i) => !absent.has(i.uri)), data: document.data.map((n) => {
    const collection = n.attributes?.['openaec::library::collection'];
    return collection ? { ...n, attributes: { ...n.attributes, 'openaec::library::collection': { ...collection, families: collection.families.filter((f) => !missing.has(f.family)) } } } : n;
  }) });
};
const sources = library.sources.filter((s) => !absentFiles.has(s.file)).map((s) => ({ file: s.file, content: lessened(s) }));
const mine = { ...library, families: [...families], details };
await prepare(mine);
const files = [...sources, ...derivedFiles(mine), ...external].filter(({ file }) => !left || !file.endsWith(left));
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
