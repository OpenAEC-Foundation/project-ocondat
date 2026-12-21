// Library rules that a general IFCX loader does not know. Returns a list of
// messages; an empty list means that everything is in order.
import { references } from './formula.mjs';
import { NODE_TYPES, resolve } from './engine.mjs';
import { priceAssembly } from './cost.mjs';

const UNITS = new Set(['mm', 'deg', 'kg', 'm', 'mm2', 'm2', 'kg/m', 'kg/m3', '1']);
const COST_UNITS = new Set(['uur', 'dag', 'week', 'mnd', 'm', 'm²', 'm³', 'kg', 'ton', 'km', 'st', 'post']);
const RESOURCE_KINDS = new Set(['arbeid', 'materiaal', 'materieel', 'onderaannemer', 'overig']);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function checkFamily(family, document, materials) {
  const problems = [];
  const check = (condition, message) => { if (!condition) problems.push(`${family.path}: ${message}`); };
  const { identity } = family;
  check(/^\/library(\/[a-z0-9][a-z0-9-]*)+$/.test(family.path), 'path may only hold small letters, digits and hyphens');
  check(/^\d+\.\d+\.\d+$/.test(identity.version), 'version must look like 1.0.0');
  check(document.header.dataVersion === identity.version, 'header and family have different versions');
  check(document.header.id === `urn:openaec${family.path.replaceAll('/', ':')}:${identity.version}`, 'document ID does not follow from path and version');
  // New content is CC BY 4.0. Older data keeps its licence until everyone who
  // contributed to it has agreed.
  const licensed = identity.license === 'CC-BY-4.0'
    ? identity.licenseStatus === 'final'
    : identity.license === 'LGPL-3.0' && identity.licenseStatus === 'awaiting-consent';
  check(licensed, 'licence must be CC-BY-4.0, or LGPL-3.0 while awaiting consent');
  check(family.provenance?.source && family.provenance?.rights, 'source or rights are missing');
  check(family.names.some((n) => n.language === 'nl'), 'Dutch name is missing');
  check(family.names.some((n) => n.language === 'en'), 'English name is missing');
  for (const system of ['IFC 4.3', 'NL-SfB 2005']) {
    const found = family.classification.find((c) => c.system === system);
    check(found && (found.uri?.startsWith('https://identifier.buildingsmart.org/uri/') || found.reason), `${system} needs a bSDD URI or a reason`);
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
    for (const input of node.inputs) if (input.name === 'material') check(materials.has(input.text), `unknown material ${input.text}`);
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

export function checkCosts(costs, families, country) {
  const problems = [];
  const check = (condition, message) => { if (!condition) problems.push(message); };
  for (const r of costs.resources.values()) {
    check(COST_UNITS.has(r.unit), `${r.path}: unknown unit ${r.unit}`);
    check(RESOURCE_KINDS.has(r.kind), `${r.path}: unknown kind ${r.kind}`);
  }
  for (const p of costs.prices) {
    check(costs.resources.has(p.resource), `${p.path}: unknown resource`);
    check(p.amount === undefined || (Number.isFinite(p.amount) && p.amount >= 0), `${p.path}: amount must be a number from 0`);
    check(/^[A-Z]{3}$/.test(p.currency), `${p.path}: unknown currency`);
    check(p.country === country, `${p.path}: price of another country`);
    check(p.source, `${p.path}: source is missing`);
    check(['verified', 'unverified', 'example'].includes(p.status), `${p.path}: unknown status`);
    check(p.date === undefined || DATE.test(p.date), `${p.path}: date must look like 2026-12-31`);
    if (p.status === 'verified') {
      check(p.date && p.license && p.amount !== undefined, `${p.path}: a verified price needs amount, date and licence`);
      check(['excl', 'incl'].includes(p.vat), `${p.path}: a verified price needs its VAT basis`);
    }
  }
  for (const a of costs.assemblies) {
    check(COST_UNITS.has(a.unit), `${a.path}: unknown unit ${a.unit}`);
    for (const line of a.lines) {
      check(line.loss >= 0 && line.loss < 1, `${a.path}/${line.id}: loss must be a fraction from 0 to 1`);
      check(line.source && line.status, `${a.path}/${line.id}: norm needs a source and status`);
      check(line.status !== 'verified' || (line.date && line.license), `${a.path}/${line.id}: a verified norm needs date and licence`);
    }
    check(a.links.length > 0, `${a.path}: is not linked to a family`);
    for (const target of a.links) {
      const family = families.find((f) => target === f.path || f.types.some((t) => t.path === target));
      check(family, `${a.path}: links to unknown ${target}`);
      for (const type of family?.types.filter((t) => target === family.path || target === t.path) ?? []) {
        try {
          priceAssembly({ ...costs, assembly: a, country, values: resolve(family, type.path).values });
        } catch (error) { check(false, `${a.path} with ${type.id}: ${error.message}`); }
      }
    }
  }
  return problems;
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
