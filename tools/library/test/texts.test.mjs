import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildFormulas, buildSpecification, buildTechniques, linesOf } from '../import-texts.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const of = (document, attribute) => document.data.filter((n) => n.attributes[attribute]).map((n) => n.attributes[attribute]);

test('a paragraph is split into its four lines, and nothing else is accepted', () => {
  assert.deepEqual(linesOf('Omschrijving: a\nMaterialen: b\nUitvoering: c\nOplevering: d'), { description: 'a', materials: 'b', execution: 'c', delivery: 'd' });
  assert.throws(() => linesOf('Omschrijving: a\nPrijs: 12'), /none of/);
});

test('the specification file is the one in the library, with every paragraph and provision of the source', () => {
  const text = buildSpecification();
  assert.equal(text, library('nl/bestek/bestek.ifcx'));
  const document = JSON.parse(text);
  const clauses = of(document, 'openaec::library::clause');
  assert.deepEqual([of(document, 'openaec::library::clauseSection').length, clauses.length, of(document, 'openaec::library::provision').length], [15, 59, 21]);
  for (const clause of clauses) {
    for (const line of ['description', 'materials', 'execution', 'delivery']) assert.ok(clause[line].length > 20, `${clause.id} ${line}`);
    // Every field named in the text of a paragraph is one of its fields, a project fact or a model fact.
    const named = [clause.description, clause.materials, clause.execution, clause.delivery].join(' ').match(/\{[^}]+\}/g) ?? [];
    for (const name of named) assert.ok(/^\{(gegeven|feit):/.test(name) || clause.fields.some((f) => `{${f.id}}` === name), `${clause.id} names ${name}`);
  }
  const piles = clauses.find((c) => c.id === 'p-funderingspalen');
  assert.deepEqual([piles.section, piles.ifc, piles.fields.find((f) => f.id === 'paaltype').kind], ['fundering', ['IfcPile'], 'choice']);
  assert.equal(document.data[0].attributes['openaec::library::provenance'].rights, 'own');
});

test('the techniques file is the one in the library; every technique has steps and dated sources', () => {
  const text = buildTechniques();
  assert.equal(text, library('nl/uitvoering/technieken.ifcx'));
  const techniques = of(JSON.parse(text), 'openaec::library::technique');
  assert.deepEqual(techniques.map((t) => t.id), ['kanaalplaatvloer-leggen', 'damwand-inbrengen']);
  for (const technique of techniques) {
    assert.ok(technique.steps.length >= 5 && technique.attention.length >= 3, technique.id);
    assert.ok(technique.sources.length >= 1 && technique.sources.every((s) => s.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(s.consulted)), technique.id);
    for (const id of technique.families) assert.ok(/^[a-z0-9-]+$/.test(id), id);
  }
  // The numbers of the supplier's instruction that the technique repeats.
  const laying = techniques[0].steps.map((s) => s.text).join(' ');
  for (const fact of ['65 mm', '50 mm', '45 mm', 'twee derde', 'C12/15', '8 mm', 'S2']) assert.ok(laying.includes(fact), fact);
});

test('a technique only names families that the library has', () => {
  const index = JSON.parse(readFileSync(new URL('../../../library/nl/library.ifcx', import.meta.url), 'utf8')).data[0].attributes['openaec::library::collection'].families.map((f) => f.family.split('/').pop());
  const techniques = of(JSON.parse(buildTechniques()), 'openaec::library::technique');
  for (const technique of techniques) for (const id of technique.families) assert.ok(index.includes(id.replace(/^nl-/, '')) || index.includes(id), `${technique.id}: ${id}`);
});

test('the formulas file is the one in the library; a Eurocode formula names its clause', () => {
  const text = buildFormulas();
  assert.equal(text, library('shared/normen/formules.ifcx'));
  const document = JSON.parse(text);
  const formulas = of(document, 'openaec::library::formula');
  assert.equal(of(document, 'openaec::library::formulaGroup').length, 10);
  assert.ok(formulas.length >= 219, 'the formulas of Open CalcSheet Studio and those of the steel standard');
  assert.equal(new Set(formulas.map((f) => f.id)).size, formulas.length);
  for (const formula of formulas) assert.ok(formula.code.length > 10 && formula.names.nl && formula.names.en, formula.id);
  const eurocode = formulas.filter((f) => /^en19/.test(f.group));
  assert.ok(eurocode.length >= 176);
  assert.ok(formulas.every((f) => f.lines?.length), 'every formula is typeset');
  assert.ok(eurocode.every((f) => /^NEN-EN 199\d/.test(f.reference)), 'every Eurocode formula names its standard');
  // Standards and clauses are nodes; a formula points to the ones it comes from.
  const paths = new Set(document.data.map((n) => n.path));
  const standards = of(document, 'openaec::library::standard');
  assert.ok(standards.length >= 8 && standards.some((s) => s.id === 'NEN-EN 1993-1-1' && s.edition.year === 2006));
  for (const formula of eurocode) assert.ok(paths.has(formula.source.standard) && paths.has(formula.source.clause), formula.id);
  for (const formula of formulas) for (const use of formula.uses ?? []) assert.ok(paths.has(use.formula), formula.id);
  // Only a formula written from the standard itself says which edition it follows.
  assert.ok(formulas.find((f) => f.id === 'en1993-1-1-6-3-3-druk-en-buiging').source.edition);
  assert.equal(formulas.find((f) => f.id === 'en1993-knik').source.edition, undefined);
});

test('the check of the formulas against the standards names known formulas and says what is not confirmed', () => {
  const source = (path) => JSON.parse(readFileSync(new URL(`../sources/${path}`, import.meta.url), 'utf8'));
  const known = new Set(source('normen-ready.json').flatMap((f) => source(`normen/${f}`).formulas.map((x) => x.id)));
  const checks = Object.entries(source('normen-controle.json').formules);
  assert.ok(checks.length >= 180);
  for (const [id, check] of checks) {
    assert.ok(known.has(id), id);
    assert.ok(['gecontroleerd', 'deels', 'niet'].includes(check.status), id);
    assert.equal(check.status === 'gecontroleerd', !check.opmerking, `${id}: a remark if and only if something is open`);
  }
});
