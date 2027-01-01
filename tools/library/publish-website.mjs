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

// The icons of the browser tab, as the homepage of the site has them.
const ICONS = (readFileSync(join(website, 'index.html'), 'utf8').match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g) ?? []).join('\n  ');
if (!ICONS) throw new Error('The homepage of the site has no icon');

const target = join(website, 'library');
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
const attr = (text) => text.replace(/&(?!amp;)/g, '&amp;').replace(/"/g, '&quot;');
/** What a search engine and a shared link need: the address of the page itself, its title and its description. */
const headOf = (html, address) => {
  const title = attr(html.match(/<title>(.*?)<\/title>/)[1]);
  const text = html.match(/<meta name="description" content="([^"]*)">/)[1];
  return [
    `<link rel="canonical" href="${address}">`,
    '<link rel="alternate" type="text/plain" href="/llms.txt" title="LLM-friendly site overview">',
    '<link rel="alternate" type="application/json" href="/api/tools.json" title="Machine-readable tools catalog">',
    '<meta property="og:type" content="website">', '<meta property="og:site_name" content="OpenAEC Foundation">',
    `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${text}">`, `<meta property="og:url" content="${address}">`,
    '<meta name="twitter:card" content="summary">', `<meta name="twitter:title" content="${title}">`, `<meta name="twitter:description" content="${text}">`,
  ].map((line) => `\n  ${line}`).join('');
};
const PAGES = ['', 'api', 'cad', 'codes', 'co2', 'connections', 'generator', 'lift-plan', 'materials', 'nlcs', 'norms', 'specifications', 'standards', 'submit', 'symbols', 'system-editor', 'techniques', 'values'];
for (const page of PAGES) {
  const file = join(target, page, 'index.html');
  const html = readFileSync(file, 'utf8');
  const patched = html
    .replace('<link rel="icon" href="data:,">', ICONS)
    .replace(/<header class="bar">[\s\S]*?<\/header>/, NAV)
    .replace(/(<link rel="stylesheet" href="(?:\.\.\/)?style\.css">)/, `${STYLE}$1`)
    .replace(/<body(?: class="([^"]*)")?>/, (_, own) => `<body class="${own ? `${own} ` : ''}website">`)
    .replace(/<meta name="description" content="[^"]*">/, (line) => `${line}${headOf(html, `https://open-aec.com/library/${page ? `${page}/` : ''}`)}`);
  for (const needed of ['id="shared-nav"', '/shared/style.css', 'website">', 'rel="canonical"', '/favicon.svg']) if (!patched.includes(needed)) throw new Error(`${page || 'index'}: ${needed} is missing`);
  writeFileSync(file, patched);
}
console.log(`Library copied to ${target}`);
