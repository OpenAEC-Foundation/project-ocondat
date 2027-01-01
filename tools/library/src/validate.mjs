// Library rules that a general IFCX loader does not know. Returns a list of
// messages; an empty list means that everything is in order.
import { RAW_CHAPTERS } from './gww.mjs';
import { TEXTURES } from './texture.mjs';
import { references } from './formula.mjs';
import { NODE_TYPES, resolve } from './engine.mjs';
import { DOUBLES } from './materials.mjs';
import { nlsfbUri } from './classes.mjs';
import { CHAPTERS } from './stabu.mjs';
import { motionProblems } from './motion.mjs';

const UNITS = new Set(['mm', 'deg', '%', 'kg', 'm', 'mm2', 'm2', 'm3', 'kg/m', 'kg/m2', 'kg/m3', 'cm2/m', 'cm3/m', 'cm4/m', 'cm3', 'cm4', 'kN/m', '1',
  // Of installations: flow, content, power, current, pressure and time.
  'cm2', 'm3/h', 'l', 't', 'W', 'kW', 'Wp', 'kVA', 'kvar', 'kWh', 'MWh', 'A', 'mA', 'Ah', 'kV', 'bar', 'Pa', 'Nm', '°C', 'h', 'min',
  // Of insulation: thermal resistance.
  'm2K/W']);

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
  for (const text of motionProblems(family)) check(false, text);
  for (const { system, code, uri } of family.classification) {
    if (system === 'NL-SfB 2005' && code) check(/^\d\d(\.\d{1,2})?$/.test(code) && uri === nlsfbUri(code), `NL-SfB ${code} has another form or link`);
    if (system === 'STABU2') check(code in CHAPTERS, `STABU has no chapter ${code} here`);
    if (system === 'RAW 2020') check(code in RAW_CHAPTERS, `RAW has no chapter ${code} here`);
    if (system === 'IMBOR 2025' || system === 'RWS OTL') check(/^https:\/\/\S+$/.test(uri ?? ''), `${system} ${code} has no link`);
    if (system === 'ETIM 10.1') check(/^EC\d{6}$/.test(code), `ETIM ${code} has another form`);
  }
  for (const [, one, two] of JSON.stringify(document.data).matchAll(/"material","text":"([^"]+)"|"material":"([^"]+)"/g)) check(!DOUBLES.has(one ?? two), `material ${one ?? two} has a Dutch name in the library`);
  const names = new Set();
  for (const p of family.parameters) {
    check(!names.has(p.name), `parameter ${p.name} occurs twice`);
    names.add(p.name);
    check(UNITS.has(p.unit) || ['boolean', 'choice'].includes(p.kind), `parameter ${p.name} has unknown unit ${p.unit}`);
    check(['length', 'number', 'integer', 'boolean', 'choice', 'text', 'list'].includes(p.kind), `parameter ${p.name} has unknown kind ${p.kind}`);
    check(['nl', 'en'].every((language) => p.names?.some((n) => n.language === language && n.text)), `parameter ${p.name} needs a Dutch and an English name`);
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
    try {
      const { solids = [], profile = [] } = resolve(family, type.path);
      for (const name of new Set([...solids, ...profile].map((p) => p.material).filter(Boolean))) check(materials.has(name), `${type.id}: unknown material ${name}`);
    } catch (error) { check(false, `${type.id}: ${error.message}`); }
  }
  return problems;
}

/** A code of a system that the library has a list of must be on that list. */
export function checkCodes(families, codeLists) {
  const known = new Map(codeLists.map(({ list }) => [list.system, new Set(list.codes.map((c) => c.code))]));
  return families.flatMap((f) => [f, ...f.types]).flatMap(({ path, classification }) => classification
    .filter((c) => known.has(c.system) && !known.get(c.system).has(c.code)).map((c) => `${path}: ${c.system} has no code ${c.code}`));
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

/** An EAN has 8, 12, 13 or 14 digits, of which the last one checks the others, and belongs to one article. */
export function checkEans(families) {
  const seen = new Map();
  return families.flatMap((f) => f.types).filter((t) => t.product?.ean).flatMap(({ path, product: { ean, manufacturer, article } }) => {
    const digits = [...ean].map(Number); const last = digits.pop();
    const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 ? 1 : 3), 0);
    if (!/^(\d{8}|\d{12,14})$/.test(ean) || (10 - (sum % 10)) % 10 !== last) return [`${path}: ${ean} is not a valid EAN`];
    const whose = `${manufacturer} ${article}`; const other = seen.get(ean);
    seen.set(ean, whose);
    return other && other !== whose ? [`${path}: EAN ${ean} already belongs to ${other}`] : [];
  });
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

/** Two families with the same ID would overwrite each other in the API. */
export function checkIds(families) {
  const seen = new Map();
  return families.flatMap(({ path, identity: { id } }) => {
    const other = seen.get(id);
    seen.set(id, path);
    return other ? [`${path}: has the same ID as ${other}`] : [];
  });
}

/** Rules for the tables of values: every row has a source, and what it points at exists. */
export function checkValues(documents, materials, details = []) {
  const problems = [];
  const rows = (attribute) => documents.flatMap((d) => d.data).map((n) => ({ path: n.path, row: n.attributes?.[attribute] })).filter((r) => r.row);
  const quantities = new Map(rows('openaec::material::quantity').map(({ row }) => [row.id, row.unit]));
  for (const { path, row } of [...rows('openaec::material::grade'), ...rows('openaec::material::physical'), ...rows('openaec::window::value')]) if (!row.source) problems.push(`${path}: has no source`);
  for (const { path, row } of rows('openaec::material::grade')) {
    if (row.material && !materials.has(row.material)) problems.push(`${path}: unknown material ${row.material}`);
    if (!row.standard || !['current', 'historic'].includes(row.period)) problems.push(`${path}: standard or period is missing`);
    if (!row.values.length) problems.push(`${path}: has no values`);
    for (const v of row.values) if (quantities.get(v.quantity) !== v.unit || !(v.value > 0)) problems.push(`${path}: ${v.quantity} is not a known value`);
  }
  for (const { path, row } of rows('openaec::material::product')) {
    if (!/^https:/.test(row.url ?? '') || !row.read) problems.push(`${path}: page or date is missing`);
    if (!materials.has(row.material)) problems.push(`${path}: unknown material ${row.material}`);
    // The declared value of a board is rounded down, so it may lie a little off.
    const range = row.range ?? [row.conductivity, row.conductivity];
    for (const { thickness, resistance } of row.boards) if (resistance > thickness / 1000 / range[0] + 0.05 || resistance < thickness / 1000 / range[1] - 0.06) problems.push(`${path}: ${resistance} does not go with ${thickness} mm`);
  }
  const junctions = new Set(rows('openaec::junction::default').map(({ path, row }) => { if (!/^https:/.test(row.url ?? '') || row.psiOtherwise < row.psi) problems.push(`${path}: page is missing or the values are the wrong way round`); return row.id; }));
  for (const d of details) for (const { position } of d.junctions ?? []) if (!junctions.has(position)) problems.push(`${d.path}: junction ${position} is not in the library`);
  for (const { path, row } of rows('openaec::material::environment')) {
    if (!/^https:/.test(row.url ?? '') || !row.read || !row.uuid || !row.source) problems.push(`${path}: source, UUID or date is missing`);
    if (!['to-verify', 'verified'].includes(row.status)) problems.push(`${path}: unknown status`);
    if (row.material && !materials.has(row.material)) problems.push(`${path}: unknown material ${row.material}`);
    if (!(row.amount > 0) || !row.values.some((v) => v.module === 'A1-A3') || !row.values.every((v) => Number.isFinite(v.value))) problems.push(`${path}: a value is missing`);
  }
  // What a material looks like, and which rows of the tables belong to it.
  const looks = rows('openaec::material::render'); const standard = new Set(looks.filter(({ row }) => row.standard).map(({ row }) => row.material)); const ids = new Set();
  for (const { path, row } of looks) {
    if (!materials.has(row.material)) problems.push(`${path}: unknown material ${row.material}`);
    if (ids.has(row.id)) problems.push(`${path}: is there twice`); ids.add(row.id);
    if (!TEXTURES[row.texture]) problems.push(`${path}: unknown texture ${row.texture}`);
    if (![...row.colour, row.roughness, row.metallic, row.opacity].every((v) => v >= 0 && v <= 1) || row.colour.length !== 3) problems.push(`${path}: a value lies outside 0 to 1`);
  }
  if (looks.length) for (const id of materials.keys()) if (!standard.has(id) && !/^(lucht|onbekend)|verborgen/.test(id)) problems.push(`material ${id}: has no render material`);
  const rowIds = (attribute) => new Set(rows(attribute).map(({ row }) => row.id)); const tables = { physical: rowIds('openaec::material::physical'), environment: rowIds('openaec::material::environment'), grades: rowIds('openaec::material::grade') };
  for (const { path, row } of rows('openaec::material::facts')) {
    if (!materials.has(row.material)) problems.push(`${path}: unknown material ${row.material}`);
    for (const [key, known] of Object.entries(tables)) for (const id of row[key]) if (!known.has(id)) problems.push(`${path}: no row ${id}`);
    if ((row.specificHeat || row.emissivity || row.density) && !row.source) problems.push(`${path}: has no source`);
  }
  const window = new Set(rows('openaec::window::value').map(({ row }) => `${row.kind}/${row.id}`));
  for (const { path, window: w } of details) if (w) for (const key of [`glazing/${w.glazing}`, `spacer/${w.spacer}`, ...w.joints.map((j) => `joint/${j}`)]) if (!window.has(key)) problems.push(`${path}: ${key} is not in the library`);
  return problems;
}
