import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const here = new URL('../', import.meta.url);
const text = (path) => readFileSync(new URL(path, here), 'utf8');
const imports = (code) => [...code.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)].map((m) => m[1]);

test('every module that the site or another module loads is published', () => {
  const list = /for \(const module of \[([^\]]+)\]\)/.exec(text('build.mjs'))[1].match(/[\w-]+/g); const published = new Set(list);
  assert.ok(list.length > 25);
  const missing = [];
  for (const name of list) for (const path of imports(text(`src/${name}.mjs`))) { const other = /^\.\/([\w-]+)\.mjs$/.exec(path)?.[1]; if (other && !published.has(other)) missing.push(`src/${name}: ${path}`); }
  const pages = readdirSync(new URL('site/', here), { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js')); const own = new Set(pages);
  for (const page of pages) for (const path of imports(text(`site/${page}`))) {
    const to = new URL(path, `x:/${page}`).pathname.replace(/^\//, ''); const core = /^core\/([\w-]+)\.js$/.exec(to)?.[1];
    if (core ? !published.has(core) : !own.has(to) && !to.startsWith('core/open-pdf-studio/')) missing.push(`site/${page}: ${path}`);
  }
  assert.deepEqual(missing, []);
});
