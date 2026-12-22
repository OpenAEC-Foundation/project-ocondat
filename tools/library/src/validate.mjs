// Library rules that a general IFCX loader does not know. Returns a list of
// messages; an empty list means that everything is in order.
import { references } from './formula.mjs';
import { NODE_TYPES, resolve } from './engine.mjs';

const UNITS = new Set(['mm', 'deg', '%', 'kg', 'm', 'mm2', 'm2', 'kg/m', 'kg/m2', 'kg/m3', 'cm2/m', 'cm3/m', 'cm4/m', 'kN/m', '1']);

export function checkFamily(family, document, materials) {
  const problems = [];
  const check = (condition, message) => { if (!condition) problems.push(`${family.path}: ${message}`); };
  const { identity } = family;
  check(/^\/library(\/[a-z0-9][a-z0-9-]*)+$/.test(family.path), 'path may only hold small letters, digits and hyphens');
  check(/^\d+\.\d+\.\d+$/.test(identity.version), 'version must look like 1.0.0');
  check(document.header.dataVersion === identity.version, 'header and family have different versions');
  check(document.header.id === `urn:openaec${family.path.replaceAll('/', ':')}:${identity.version}`, 'document ID does not follow from path and version');
  // All content of the library is CC BY 4.0.
  check(identity.license === 'CC-BY-4.0' && identity.licenseStatus === 'final', 'licence must be CC-BY-4.0');
  check(family.provenance?.source && family.provenance?.rights, 'source or rights are missing');
  check(family.names.some((n) => n.language === 'nl'), 'Dutch name is missing');
  check(family.names.some((n) => n.language === 'en'), 'English name is missing');
  for (const system of ['IFC 4.3', 'NL-SfB 2005']) {
    const found = family.classification.find((c) => c.system === system);
    // A bSDD link where bSDD has the class; otherwise a reason, and a link to the definition where there is one.
    const bsdd = found?.uri?.startsWith('https://identifier.buildingsmart.org/uri/');
    check(found && (bsdd || found.reason), `${system} needs a bSDD URI or a reason`);
    check(!found?.uri || found.uri.startsWith('https://'), `${system} link must use https`);
  }
  const names = new Set();
  for (const p of family.parameters) {
    check(!names.has(p.name), `parameter ${p.name} occurs twice`);
    names.add(p.name);
    check(UNITS.has(p.unit) || ['boolean', 'choice'].includes(p.kind), `parameter ${p.name} has unknown unit ${p.unit}`);
  }
  for (const { parameter, expression } of family.formulas) {
    try {
      for (const name of references(expression)) check(names.has(name), `formula for ${parameter} reads unknown ${name}`);
    } catch (error) { check(false, error.message); }
  }
  for (const node of family.graph.nodes) {
    check(NODE_TYPES[node.type], `unknown node type ${node.type}`);
    for (const input of node.inputs) if (input.name === 'material' && input.expression === undefined) check(materials.has(input.text), `unknown material ${input.text}`);
  }
  for (const p of family.parameters.filter((x) => /^material/.test(x.name) && x.kind === 'choice')) {
    for (const choice of p.choices ?? []) check(materials.has(choice), `material choice ${choice} is not in the library`);
  }
  check(family.types.length > 0, 'has no types');
  const ids = new Set();
  for (const type of family.types) {
    check(type.path === `${family.path}/types/${type.id}`, `type ${type.id} has another path`);
    check(!ids.has(type.id), `type ${type.id} occurs twice`);
    ids.add(type.id);
    try { resolve(family, type.path); } catch (error) { check(false, `${type.id}: ${error.message}`); }
  }
  return problems;
}

/** A generic part and the products of suppliers must point at each other. */
export function checkProducts(families) {
  const types = new Map(families.flatMap((f) => f.types.map((t) => [t.path, t])));
  const back = { product: 'generic', generic: 'product' };
  return [...types.values()].flatMap((type) => type.links.filter((l) => back[l.relation]).flatMap(({ relation, target }) => {
    const other = types.get(target);
    if (!other) return [`${type.path}: ${relation} ${target} does not exist`];
    return other.links.some((l) => l.relation === back[relation] && l.target === type.path) ? [] : [`${target}: does not point back at ${type.path}`];
  }));
}

/** Paths must be unique over all source documents. */
export function checkPaths(documents) {
  const seen = new Map();
  const problems = [];
  for (const { file, document } of documents) {
    for (const { path } of document.data) {
      if (seen.has(path)) problems.push(`${path}: occurs in ${seen.get(path)} and ${file}`);
      seen.set(path, file);
    }
  }
  return problems;
}
