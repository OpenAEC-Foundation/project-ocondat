import { SECTORS, sectorsOf } from '../src/sectors.mjs';
import { GROUPS, SECTOR_GROUPS, groupOf } from '../src/groups.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { derivedFiles, loadLibrary, problemsOf, staleFiles } from '../build.mjs';
import { sha256 } from '../src/ifcx.mjs';

const change = (edit) => {
  const library = loadLibrary();
  edit(library);
  return problemsOf(library).join('\n');
};

test('the library follows its own rules and is up to date', () => {
  const library = loadLibrary();
  assert.deepEqual(problemsOf(library), []);
  assert.deepEqual(staleFiles(library), []);
});

test('derived files name the hash of their source and go stale with it', () => {
  const library = loadLibrary();
  for (const { file, content } of derivedFiles(library)) {
    const source = [...library.families, ...library.details, ...library.symbolSets].find((f) => file.startsWith(f.file.replace(/(family|detail|symbols)\.ifcx$/, '')));
    assert.equal(JSON.parse(content).header.openaecDerivedFrom.sha256, sha256(source.text));
  }
  library.families.find((f) => f.family.identity.id === 'nl-vast-kozijn').text += ' ';
  assert.equal(staleFiles(library).length, 2);
});

test('line ends do not change a hash', () => assert.equal(sha256('a\r\nb'), sha256('a\nb')));

test('missing rights and unknown families are reported', () => {
  assert.match(change((l) => { l.families[0].family.identity.id = l.families[1].family.identity.id; }), /has the same ID as/);
  assert.match(change((l) => { l.families[0].family.provenance.rights = ''; }), /source or rights are missing/);
  const listed = (l) => l.collections[0].node.attributes['openaec::library::collection'].families;
  assert.match(change((l) => { listed(l)[0].version = '9.9.9'; }), /does not exist/);
});

test('library text can only enter the page as text', () => {
  for (const file of ['app', 'drawing', 'viewer']) {
    const code = readFileSync(new URL(`../site/${file}.js`, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  }
});

test('all content is CC BY 4.0', () => {
  const families = loadLibrary().families.map((f) => f.family);
  assert.equal(families.length, 3666);
  assert.equal(new Set(families.map((f) => f.identity.id)).size, families.length, 'an id is used twice');
  assert.ok(families.every((f) => f.identity.license === 'CC-BY-4.0' && f.identity.licenseStatus === 'final'));
  const hea = (l) => l.families.find((f) => f.family.identity.id === 'hea').family.identity;
  assert.match(change((l) => { Object.assign(hea(l), { license: 'LGPL-3.0', licenseStatus: 'awaiting-consent' }); }), /licence must be CC-BY-4.0/);
  assert.match(change((l) => { Object.assign(hea(l), { license: 'CC-BY-SA-4.0', licenseStatus: 'final' }); }), /licence must be CC-BY-4.0/);
});

test('every family has a field of work, and an exception names a real family', () => {
  const families = loadLibrary().families.map((f) => f.family);
  const of = new Map(families.map((f) => [f.identity.id, sectorsOf(f.identity.id, f.identity.category, f.classification.find((c) => c.system === 'IFC 4.3')?.code)]));
  assert.deepEqual([...of].filter(([, s]) => !s.length || s.some((one) => !SECTORS.includes(one))), []);
  for (const [id, wanted] of Object.entries({ hea: 'building infra', 'nl-kanaalplaatvloer': 'building', 'nl-put-beton': 'infra mep', 'nl-heipaal-vierkant': 'building infra', 'nl-kelderbak': 'building', 'nl-geberit-pe-bocht': 'mep', 'nl-wastafel': 'building mep', 'nl-bout-moer': 'building infra mep', 'nl-vaatwasser': 'building mep', 'nl-stoel': 'building', 'nl-liftkooi': 'building mep' })) assert.equal(of.get(id)?.join(' '), wanted, id);
});

test('every component has a part of the building, and the filters show it in each of its fields of work', () => {
  const codes = GROUPS.map((g) => g.code);
  const shown = (sector) => [...SECTOR_GROUPS[sector].main, ...SECTOR_GROUPS[sector].more];
  assert.deepEqual(Object.keys(SECTOR_GROUPS), SECTORS);
  for (const sector of SECTORS) { assert.equal(new Set(shown(sector)).size, shown(sector).length, sector); assert.ok(shown(sector).every((g) => codes.includes(g)), sector); }
  const used = new Set();
  const lost = new Set();
  const of = new Map();
  for (const { family: { identity: { id, category }, classification } } of loadLibrary().families) {
    const code = (system) => classification.find((c) => c.system.startsWith(system))?.code;
    const group = groupOf(id, category, code('IFC'), code('NL-SfB'));
    of.set(id, group);
    for (const sector of sectorsOf(id, category, code('IFC'))) { used.add(`${sector} ${group}`); if (!shown(sector).includes(group)) lost.add(`${id}: ${sector} ${group}`); }
  }
  assert.deepEqual([...lost], []);
  assert.deepEqual(SECTORS.flatMap((s) => shown(s).map((g) => `${s} ${g}`)).filter((pair) => !used.has(pair)), [], 'a filter without components');
  for (const [id, wanted] of Object.entries({ hea: 'structure', 'nl-kanaalplaatvloer': 'floor', 'nl-put-beton': 'sewer', 'nl-heipaal-vierkant': 'foundation', 'nl-wastafel': 'sanitary', 'nl-abus-bovenloopkraan-enkelligger': 'transport' })) assert.equal(of.get(id), wanted, id);
});

test('the API has a search index and one endpoint per size', async () => {
  const { build } = await import('../build.mjs');
  await build();
  const dist = new URL('../../../dist/library/api/v1/', import.meta.url);
  const search = JSON.parse(readFileSync(new URL('nl/search.json', dist)));
  const library = loadLibrary();
  assert.equal(search.length, library.families.reduce((n, f) => n + f.family.types.length, 0));
  const hit = search.find((s) => s.aliases.includes('HE200A'));
  const size = JSON.parse(readFileSync(new URL(hit.url, dist)));
  assert.equal(size.name, 'HEA 200');
  assert.equal(size.ifc, 'IfcIShapeProfileDef');
  assert.equal(size.section.massPerMetre, 42.26);
  assert.deepEqual(size.values.find((v) => v.name === 'tw'), { name: 'tw', symbol: 't_w', ifc: 'WebThickness', unit: 'mm', value: 6.5 });
});

test('the page only calls what it has: every function in app.js is made, imported or of the browser', () => {
  const code = readFileSync(new URL('../site/app.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|(?<![:'"`\\])\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
  const called = new Set([...code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]));
  const words = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'await', 'async', 'function', 'of', 'in', 'typeof', 'new', 'import']);
  const missing = [...called].filter((name) => !words.has(name) && !(name in globalThis) && !['IntersectionObserver', 'ResizeObserver', 'matchMedia', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'addEventListener', 'scrollTo', 'rgb'].includes(name)
    && !new RegExp(`(?:function |const |let |[{,(\\[]\\s*(?:\\w+: )?)${name.replace(/\$/g, '\\$')}\\b(?!\\()|function ${name.replace(/\$/g, '\\$')}\\b`).test(code));
  assert.deepEqual(missing, []);
});

test('every logo of a supplier is there', () => {
  const { suppliers } = JSON.parse(readFileSync(new URL('../sources/suppliers.json', import.meta.url), 'utf8'));
  for (const { id, logo } of suppliers.filter((s) => s.logo)) assert.ok(readFileSync(new URL(`../site/logos/${logo}`, import.meta.url)).length > 100, id);
});
