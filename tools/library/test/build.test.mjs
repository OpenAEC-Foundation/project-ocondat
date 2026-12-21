import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { derivedFiles, loadLibrary, problemsOf, staleFiles } from '../build.mjs';
import { calcPriceLibrary } from '../src/calc-studio.mjs';
import { sha256 } from '../src/ifcx.mjs';

const change = (edit) => {
  const library = loadLibrary();
  edit(library);
  return problemsOf(library).join('\n');
};
const costSource = (library, name) => library.sources.find((s) => s.file === `nl/costs/${name}.ifcx`).document.data[0].attributes;

test('the library follows its own rules and is up to date', () => {
  const library = loadLibrary();
  assert.deepEqual(problemsOf(library), []);
  assert.deepEqual(staleFiles(library), []);
});

test('derived files name the hash of their source and go stale with it', () => {
  const library = loadLibrary();
  for (const { file, content } of derivedFiles(library)) {
    const source = library.families.find((f) => file.startsWith(f.file.replace('family.ifcx', '')));
    assert.equal(JSON.parse(content).header.openaecDerivedFrom.sha256, sha256(source.text));
  }
  library.families[0].text += ' ';
  assert.equal(staleFiles(library).length, 2);
});

test('line ends do not change a hash', () => assert.equal(sha256('a\r\nb'), sha256('a\nb')));

test('missing rights, sources and unknown links are reported', () => {
  assert.match(change((l) => { l.families[0].family.provenance.rights = ''; }), /source or rights are missing/);
  assert.match(change((l) => { costSource(l, 'prices-2026.51')['openaec::cost::price'].source = ''; }), /source is missing/);
  assert.match(change((l) => { costSource(l, 'assemblies')['openaec::links'][0].target = '/library/nope'; }), /links to unknown/);
});

test('a verified price needs its date, licence and VAT basis', () => {
  const report = change((l) => Object.assign(costSource(l, 'prices-2026.51')['openaec::cost::price'], { status: 'verified', vat: 'unknown' }));
  assert.match(report, /needs amount, date and licence/);
  assert.match(report, /needs its VAT basis/);
});

test('example amounts stay out of the file for Open Calc Studio', () => {
  const costs = loadLibrary().costs('NL');
  const made = calcPriceLibrary(costs, { country: 'NL', edition: '2026.51' });
  assert.equal(made.resources.length, 2);
  assert.ok(made.resources.every((r) => r.defaultUnitPrice === null && r.referenceUnitPrice === null));
  costs.prices[0].status = 'unverified';
  costs.prices[1].status = 'verified';
  const real = calcPriceLibrary(costs, { country: 'NL', edition: '2026.51' }).resources;
  assert.deepEqual(real.map((r) => [r.defaultUnitPrice, r.referenceUnitPrice]), [[null, 1.5], [60, null]]);
});

test('library text can only enter the page as text', () => {
  for (const file of ['app', 'drawing', 'viewer']) {
    const code = readFileSync(new URL(`../site/${file}.js`, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  }
});

test('all content is CC BY 4.0; older data may only wait for consent under LGPL-3.0', () => {
  const families = loadLibrary().families.map((f) => f.family.identity);
  assert.deepEqual(families.map((f) => [f.id, f.license, f.licenseStatus]).sort(), [
    ['hea', 'CC-BY-4.0', 'final'],
    ['nl-vast-kozijn', 'CC-BY-4.0', 'final'],
  ]);
  assert.equal(change((l) => { Object.assign(l.families[1].family.identity, { license: 'LGPL-3.0', licenseStatus: 'awaiting-consent' }); }), '');
  assert.match(change((l) => { Object.assign(l.families[1].family.identity, { license: 'CC-BY-SA-4.0', licenseStatus: 'awaiting-consent' }); }), /licence must be CC-BY-4.0/);
  assert.match(change((l) => { Object.assign(l.families[1].family.identity, { license: 'LGPL-3.0', licenseStatus: 'final' }); }), /licence must be CC-BY-4.0/);
});
