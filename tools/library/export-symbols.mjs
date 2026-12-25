// Gathers the collections of the Open PDF Studio library that have contents in
// one source file: symbols as SVG, stamps, hatches and steel tables.
//   node tools/library/export-symbols.mjs <checkout-of-open-pdf-studio-library> <commit>
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [checkout, commit] = process.argv.slice(2);
if (!commit) throw new Error('Usage: export-symbols.mjs <checkout-of-open-pdf-studio-library> <commit>');
const root = join(checkout, 'collections');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const collections = readdirSync(root).filter((id) => existsSync(join(root, id, 'collection.json'))).sort().map((id) => {
  const at = (...parts) => join(root, id, ...parts);
  const { name, standard, scope, sector, status } = json(at('collection.json'));
  if (status !== 'available') return null;
  return {
    id, name: { nl: name.nl, en: name.en }, ...(standard ? { standard } : {}), scope, sector,
    ...(existsSync(at('symbols')) ? { symbols: Object.fromEntries(readdirSync(at('symbols')).sort().map((f) => [f.replace('.svg', ''), readFileSync(at('symbols', f), 'utf8').replace(/<\?xml.*?\?>|<!--.*?-->|\s*\n\s*/gs, '').replace(' xmlns="http://www.w3.org/2000/svg"', '').trim()])) } : {}),
    ...(existsSync(at('stamps.json')) ? { stamps: json(at('stamps.json')).stamps } : {}),
    ...(existsSync(at('hatches.json')) ? { hatches: json(at('hatches.json')).hatches } : {}),
    ...(existsSync(at('parametric.json')) ? { steel: json(at('parametric.json')).families.map(({ id: key, name: names, shape, columns, sizes, defaultSize }) => ({ id: key, name: names, shape, columns, sizes, preview: defaultSize })) } : {}),
  };
}).filter(Boolean);
const head = { source: 'Open PDF Studio library', url: 'https://github.com/OpenAEC-Foundation/open-pdf-studio-library', commit, license: 'MIT', consulted: '2026-12-22' };
writeFileSync(new URL('./sources/open-pdf-studio/library.json', import.meta.url), `{\n${Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n "collections": [\n  ${collections.map((c) => JSON.stringify(c)).join(',\n  ')}\n ]\n}\n`);
console.log(`${collections.length} collections, ${collections.reduce((n, c) => n + Object.keys(c.symbols ?? {}).length, 0)} symbols, ${collections.reduce((n, c) => n + (c.stamps?.length ?? 0), 0)} stamps`);
