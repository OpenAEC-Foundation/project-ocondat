// Copies the built library into a checkout of the OpenAEC website, with the
// site's shared navigation instead of the local header.
//   node tools/library/build.mjs
//   node tools/library/publish-website.mjs <website-checkout>
// It only writes files; committing and pushing stay a separate, deliberate step.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repository } from './build.mjs';

const [website] = process.argv.slice(2);
if (!website || !existsSync(join(website, 'shared', 'nav.js'))) throw new Error('Usage: publish-website.mjs <website-checkout>');
const source = join(repository, 'dist', 'library');
if (!existsSync(join(source, 'index.html'))) throw new Error('Run tools/library/build.mjs first');

// Same versions as the other pages of the site use.
const forum = readFileSync(join(website, 'forum', 'index.html'), 'utf8');
const version = (file) => forum.match(new RegExp(`${file}\\?v=([0-9a-z]+)`))?.[1] ?? '1';
const NAV = `<div id="shared-nav"></div>\n  <script src="/shared/nav.js?v=${version('nav.js')}"></script>`;
const STYLE = `<link rel="stylesheet" href="/shared/style.css?v=${version('style.css')}">\n  `;

const target = join(website, 'library');
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
for (const page of ['index.html', join('api', 'index.html'), join('cad', 'index.html'), join('standards', 'index.html'), join('symbols', 'index.html'), join('materials', 'index.html'), join('generator', 'index.html'), join('values', 'index.html'), join('co2', 'index.html'), join('techniques', 'index.html'), join('specifications', 'index.html'), join('norms', 'index.html'), join('connections', 'index.html')]) {
  const file = join(target, page);
  const html = readFileSync(file, 'utf8');
  const patched = html
    .replace(/<header class="bar">[\s\S]*?<\/header>/, NAV)
    .replace(/(<link rel="stylesheet" href="(?:\.\.\/)?style\.css">)/, `${STYLE}$1`)
    .replace('<body>', '<body class="website">');
  if (patched === html) throw new Error(`${page}: nothing to replace`);
  writeFileSync(file, patched);
}
console.log(`Library copied to ${target}`);
