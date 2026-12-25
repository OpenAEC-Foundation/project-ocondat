// Converts steelprofile.json to one library family per profile series, and
// writes the Dutch collection. Every row must land in exactly one series.
//   node tools/library/import-steel.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const sourceText = readFileSync(new URL('steelprofile.json', root), 'utf8');
const rows = Object.assign({}, ...JSON.parse(sourceText));

// Known errors in the source, corrected here until steelprofile.json itself is
// fixed. Each one is named in the provenance of its family.
const CORRECTIONS = [
  { key: 'CFRHS120X120X0', to: 'CFRHS120X120X10', coords: [120, 120, 10, 15, 25], why: 'CFRHS120X120X0 heeft wanddikte 0; moet 10 zijn (zie pull request 5)' },
];
// Sizes whose values do not match published tables; shown as 'te controleren'
// until someone checks them against the standard.
const REVIEW = {
  why: 'lijf- en flensdikte wijken af van gepubliceerde tabellen; de massa komt 8 tot 12% te hoog uit',
  keys: ['UPE80', 'UPE100', 'UPE120', 'UPE140', 'UPE160', 'UPE180', 'UPE200', 'UPE220', 'UPE240', 'UPE270'],
};
const corrected = new Map();
for (const fix of CORRECTIONS) {
  const [row] = rows[fix.key] ?? [];
  if (!row) throw new Error(`Correction for ${fix.key}: the row no longer exists; remove the correction`);
  const coords = fix.coords ?? row.shape_coords.map((v, i) => (i === fix.index ? fix.value : v));
  const key = fix.to ?? fix.key;
  delete rows[fix.key];
  rows[key] = [{ ...row, shape_coords: coords, synonyms: fix.to ? row.synonyms.map((s) => s.replace(/0$/, '10').replace('/0', '/10')) : row.synonyms }];
  corrected.set(key, fix.why);
}

// Sizes from the older workbook that the table does not hold.
const additions = JSON.parse(readFileSync(new URL('./sources/steel-additions.json', import.meta.url), 'utf8')).rows;
for (const [key, { coords, values, synonyms }] of Object.entries(additions)) {
  if (rows[key]) throw new Error(`${key} is in the table by now; remove the addition`);
  // An angle holds its toe radius as t plus that radius, as the table does.
  rows[key] = [{ shape_coords: coords ?? [values.h, values.b, values.t, 0, values.t + values.r2], synonyms, radius: values?.r }];
}

const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const size = (name, symbol, nl, en, ifc, minimum = 0.1) => ({
  name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum, ifc, names: T(nl, en),
});
const P = {
  h: size('h', 'h', 'Hoogte', 'Depth', 'OverallDepth'),
  b: size('b', 'b', 'Breedte', 'Width', 'OverallWidth'),
  tw: size('tw', 't_w', 'Lijfdikte', 'Web thickness', 'WebThickness'),
  tf: size('tf', 't_f', 'Flensdikte', 'Flange thickness', 'FlangeThickness'),
  r: size('r', 'r', 'Afronding', 'Fillet radius', 'FilletRadius', 0),
  r2: size('r2', 'r_2', 'Randafronding', 'Edge radius', 'FlangeEdgeRadius', 0),
  r3: size('r3', 'r_3', 'Afronding lijf', 'Web edge radius', 'WebEdgeRadius', 0),
  t: size('t', 't', 'Dikte', 'Thickness', 'Thickness'),
  ro: size('ro', 'r_o', 'Afronding buiten', 'Outer radius', 'OuterFilletRadius', 0),
  ri: size('ri', 'r_i', 'Afronding binnen', 'Inner radius', 'InnerFilletRadius', 0),
  c: size('c', 'c', 'Omzetting', 'Lip', 'Girth'),
  d: size('d', 'd', 'Diameter', 'Diameter', 'Radius × 2'),
  slope: (value) => ({
    name: 'slope', symbol: 'α', kind: 'number', unit: '%', role: 'fixed', default: { number: value }, minimum: 0, ifc: 'FlangeSlope', names: T('Flenshelling', 'Flange slope'),
  }),
};

// Shapes: parameters, the node that draws them, and how a row of the table maps onto them.
const SHAPES = {
  iParallel: { ifc: 'IfcIShapeProfileDef', node: 'iShape@1', parameters: ['h', 'b', 'tw', 'tf', 'r'], fixed: { r2: '0', slope: '0' }, read: ([h, b, tw, tf, r]) => ({ h, b, tw, tf, r }) },
  iSloped: { ifc: 'IfcIShapeProfileDef', node: 'iShape@1', parameters: ['h', 'b', 'tw', 'tf', 'r', 'r2'], slope: 14, read: ([h, b, tw, tf, r]) => ({ h, b, tw, tf, r, r2: Math.round(0.6 * r * 100) / 100 }) },
  uParallel: { ifc: 'IfcUShapeProfileDef', node: 'uShape@1', parameters: ['h', 'b', 'tw', 'tf', 'r'], fixed: { r2: '0', slope: '0' }, read: ([h, b, tw, tf, r]) => ({ h, b, tw, tf, r }) },
  uSloped: { ifc: 'IfcUShapeProfileDef', node: 'uShape@1', parameters: ['h', 'b', 'tw', 'tf', 'r', 'r2'], slope: 8, read: ([h, b, tw, tf, r, r2]) => ({ h, b, tw, tf, r, r2 }) },
  t: { ifc: 'IfcTShapeProfileDef', node: 'tShape@1', parameters: ['h', 'b', 'tw', 'tf', 'r', 'r2', 'r3'], read: ([h, b, tw, tf, r, r2, r3]) => ({ h, b, tw, tf, r, r2, r3 }) },
  // In the source the angle radius holds t plus the toe radius; the toe radius
  // is that minus t, and the root radius twice the toe radius, as in EN 10056-1.
  l: {
    ifc: 'IfcLShapeProfileDef', node: 'lShape@1', parameters: ['h', 'b', 't', 'r', 'r2'],
    read: ([h, b, t, , stored]) => ({ h, b, t, r: Math.round(2 * (stored - t) * 100) / 100, r2: Math.round((stored - t) * 100) / 100 }),
  },
  c: { ifc: 'IfcCShapeProfileDef', node: 'cShape@1', parameters: ['h', 'b', 't', 'c', 'ro', 'ri'], read: ([h, b, t, c, ro, ri]) => ({ h, b, t, c, ro, ri }) },
  hollow: { ifc: 'IfcRectangleHollowProfileDef', node: 'rectangleHollow@1', parameters: ['h', 'b', 't', 'ro', 'ri'], read: ([h, b, t, x, y]) => ({ h, b, t, ro: Math.max(x, y), ri: Math.min(x, y) }) },
  tube: { ifc: 'IfcCircleHollowProfileDef', node: 'circleHollow@1', parameters: ['d', 't'], read: ([d, t]) => ({ d, t }) },
  strip: { ifc: 'IfcRectangleProfileDef', node: 'rectangle@1', parameters: ['b', 't'], inputs: { b: 'b', h: 't' }, read: ([b, t]) => ({ b, t }) },
  bar: { ifc: 'IfcCircleProfileDef', node: 'circle@1', parameters: ['d'], read: ([d]) => ({ d }) },
};

const ANGLE_NOTE = 'De bron geeft als afronding de dikte plus de randafronding; randafronding en afronding zijn daaruit afgeleid (afronding = 2 × randafronding).';
const spaced = (key) => key.replace(/^([A-Z]+)(\d)/, '$1 $2');
// Series in the order of the overview. `match` picks rows from the table; `name` gives the size its name.
const SERIES = [
  { id: 'hea', shape: 'iParallel', name: ['HEA', 'HEA'], text: ['Breedflensprofiel, licht. EN 10365.', 'Wide-flange section, light. EN 10365.'], match: /^HEA\d+$/ },
  { id: 'heb', shape: 'iParallel', name: ['HEB', 'HEB'], text: ['Breedflensprofiel. EN 10365.', 'Wide-flange section. EN 10365.'], match: /^HEB\d+$/ },
  { id: 'hem', shape: 'iParallel', name: ['HEM', 'HEM'], text: ['Breedflensprofiel, zwaar. EN 10365.', 'Wide-flange section, heavy. EN 10365.'], match: /^HEM\d+$/ },
  { id: 'heaa', shape: 'iParallel', name: ['HEAA', 'HEAA'], text: ['Breedflensprofiel, extra licht.', 'Wide-flange section, extra light.'], match: /^\d+AA$/, label: (k) => `HEAA ${k.replace('AA', '')}` },
  { id: 'hd', shape: 'iParallel', name: ['HD', 'HD'], text: ['Breedflensprofiel, brede reeks.', 'Wide-flange section, wide series.'], match: /^HD\d/, label: spaced },
  { id: 'ipe', shape: 'iParallel', name: ['IPE', 'IPE'], text: ['I-profiel, evenwijdige flenzen. EN 10365.', 'I-section, parallel flanges. EN 10365.'], match: /^IPE\d+$/ },
  { id: 'inp', shape: 'iSloped', name: ['INP', 'INP'], text: ['I-profiel, hellende flenzen. EN 10365.', 'I-section, sloped flanges. EN 10365.'], match: /^INP\d+$/, note: 'Helling 14% en randafronding 0,6 r volgens EN 10365; die staan niet in de bron.' },
  { id: 'unp', shape: 'uSloped', name: ['UNP', 'UNP'], text: ['U-profiel, hellende flenzen. EN 10365.', 'Channel, sloped flanges. EN 10365.'], match: /^UNP\d+$/ },
  { id: 'upe', shape: 'uParallel', name: ['UPE', 'UPE'], text: ['U-profiel, evenwijdige flenzen. EN 10365.', 'Channel, parallel flanges. EN 10365.'], match: /^UPE\d+$/ },
  { id: 'uap', shape: 'uParallel', name: ['UAP', 'UAP'], text: ['U-profiel, evenwijdige flenzen, Franse reeks.', 'Channel, parallel flanges, French series.'], match: /^UAP\d+$/ },
  { id: 'l', shape: 'l', preview: 'l-50-50-5', name: ['L gelijkzijdig', 'Equal angle'], text: ['Hoekprofiel, gelijke benen. EN 10056.', 'Angle, equal legs. EN 10056.'], match: /^L\d/, when: ([h, b]) => h === b, note: ANGLE_NOTE },
  { id: 'l-ongelijk', shape: 'l', name: ['L ongelijkzijdig', 'Unequal angle'], text: ['Hoekprofiel, ongelijke benen. EN 10056.', 'Angle, unequal legs. EN 10056.'], match: /^L\d/, when: ([h, b]) => h !== b, note: ANGLE_NOTE },
  { id: 't', shape: 't', name: ['T', 'T'], text: ['T-profiel. EN 10055.', 'T-section. EN 10055.'], match: /^T\d/, note: 'Vereenvoudigd: lijf en flens zonder helling.' },
  { id: 'c-koud', shape: 'c', preview: 'c-150-50-10-2', name: ['C koudgevormd', 'C-section, cold-formed'], text: ['Koudgevormd C-profiel met omgezette randen.', 'Cold-formed channel with lips.'], match: /^C\d/, note: 'De buitenstraal is de dikte plus 1 mm.' },
  { id: 'koker-warm', shape: 'hollow', name: ['Koker warmgevormd', 'Hollow section, hot-finished'], text: ['Rechthoekige of vierkante koker, warmgevormd. EN 10210.', 'Rectangular or square hollow section, hot-finished. EN 10210.'], match: /^K\d/, more: hollowNames },
  { id: 'koker-koud', shape: 'hollow', name: ['Koker koudgevormd', 'Hollow section, cold-formed'], text: ['Rechthoekige of vierkante koker, koudgevormd. EN 10219.', 'Rectangular or square hollow section, cold-formed. EN 10219.'], match: /^CFRHS\d/, more: hollowNames },
  { id: 'buis', shape: 'tube', name: ['Buis', 'Tube'], text: ['Ronde buis.', 'Circular hollow section.'], match: /^B\d/ },
  { id: 'strip', shape: 'strip', name: ['Strip', 'Flat bar'], text: ['Platstaal. EN 10058.', 'Flat bar. EN 10058.'], match: /^S\d/ },
  { id: 'rond', shape: 'bar', name: ['Rondstaal', 'Round bar'], text: ['Rond staafstaal. EN 10060.', 'Round bar. EN 10060.'], match: /^R\d/ },
  { id: 'din', shape: 'iParallel', historic: true, name: ['DIN', 'DIN'], text: ['Oude Differdinger reeks, normaal.', 'Historic Differdange series, normal.'], match: /^DIN[\d.]+$/ },
  { id: 'die', shape: 'iParallel', historic: true, name: ['DIE', 'DIE'], text: ['Oude Differdinger reeks, extra licht.', 'Historic Differdange series, extra light.'], match: /^DIE[\d.]+$/ },
  { id: 'dil', shape: 'iParallel', historic: true, name: ['DIL', 'DIL'], text: ['Oude Differdinger reeks, licht.', 'Historic Differdange series, light.'], match: /^DIL[\d.]+$/ },
  { id: 'dir', shape: 'iParallel', historic: true, name: ['DIR', 'DIR'], text: ['Oude Differdinger reeks, verzwaard.', 'Historic Differdange series, reinforced.'], match: /^DIR[\d.]+$/ },
  { id: 'differdinger-b', shape: 'iSloped', historic: true, name: ['Differdinger B', 'Differdange B'], text: ['Oude Differdinger breedflensreeks.', 'Historic Differdange wide-flange series.'], match: /^[\d.]+ B$/, label: (k) => `B ${k.replace(' B', '')}`, note: 'Helling en randafronding staan niet in de bron; aangenomen als bij INP: 14% en 0,6 r.' },
];
// Old N.P. names: the same sizes as INP. They become other names of those types.
const NP = /^[\d.]+ N\.P\.$/;

const slug = (name) => name.toLowerCase().replace(/[.,]/g, 'p').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const aliasesOf = (synonyms, name) => synonyms.filter((s, i) => s && s !== name
  && synonyms.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i);

/** Other names of a hollow section: as a koker, and as RHS (rectangular) or SHS (square). */
function hollowNames({ h, b, t }) {
  return [
  `Koker ${h}x${b}x${t}`, `Koker ${h}/${b}/${t}`, `Kokerprofiel ${h}x${b}x${t}`, `${h}x${b}x${t}`,
  ...(h === b ? [`SHS ${h}x${h}x${t}`, `SHS ${h}x${t}`, `Vierkante koker ${h}x${t}`] : [`RHS ${h}x${b}x${t}`, `Rechthoekige koker ${h}x${b}x${t}`]),
  ];
}
const placed = new Map();
const families = SERIES.map((series) => {
  const shape = SHAPES[series.shape];
  const path = `/library/shared/profiles/${series.id}`;
  const types = Object.entries(rows).filter(([key, [row]]) => series.match.test(key) && (!series.when || series.when(row.shape_coords)))
    .map(([key, [row]]) => {
      if (placed.has(key)) throw new Error(`${key} fits ${placed.get(key)} and ${series.id}`);
      placed.set(key, series.id);
      const name = (series.label ?? spaced)(key);
      const values = { ...shape.read(row.shape_coords), ...(row.radius ? { r: row.radius } : {}) };
      const aliases = aliasesOf([key, ...row.synonyms], name);
      // Names that the source does not list but that are in use.
      for (const extra of series.more?.(values) ?? []) if (extra !== name && !aliases.includes(extra)) aliases.push(extra);
      return { key, name, values, aliases, correction: corrected.get(key), review: REVIEW.keys.includes(key) };
    });
  return { series, shape, path, types };
});

const inp = families.find((f) => f.series.id === 'inp');
for (const [key, [row]] of Object.entries(rows).filter(([k]) => NP.test(k))) {
  const values = SHAPES.iSloped.read(row.shape_coords);
  const same = inp.types.find((t) => JSON.stringify(t.values) === JSON.stringify(values));
  if (same) same.aliases.push(...aliasesOf([key, ...row.synonyms], same.name).filter((a) => !same.aliases.includes(a)));
  else {
    const name = `N.P. ${key.replace(' N.P.', '')}`;
    inp.types.push({ key, name, values, aliases: aliasesOf([key, ...row.synonyms], name) });
  }
  placed.set(key, 'inp');
}
const missing = Object.keys(rows).filter((key) => !placed.has(key));
if (missing.length) throw new Error(`Rows without a series: ${missing.join(', ')}`);

const noteOf = (series, types) => [
  series.note,
  ...types.filter((t) => t.correction).map((t) => `Gecorrigeerd: ${t.correction}.`),
  types.some((t) => additions[t.key]) ? `Uit Data/Steelprofiles.xlsx: ${types.filter((t) => additions[t.key]).map((t) => t.name).join(', ')}.` : '',
  types.some((t) => t.review) ? `Te controleren: ${types.filter((t) => t.review).map((t) => t.name).join(', ')}; ${REVIEW.why}.` : '',
].filter(Boolean).join(' ');

function familyDocument({ series, shape, path, types }) {
  const ids = new Set();
  const parameters = [...shape.parameters.map((name) => P[name]), ...(shape.slope ? [P.slope(shape.slope)] : [])];
  const inputs = Object.keys(NODES_INPUTS[shape.node]).map((name) => ({
    name, expression: shape.fixed?.[name] ?? (shape.inputs?.[name] ?? name),
  }));
  const typeNodes = types.map((type) => {
    const id = slug(type.name);
    if (ids.has(id)) throw new Error(`${series.id}: two sizes are called ${id}`);
    ids.add(id);
    return {
      path: `${path}/types/${id}`,
      attributes: {
        'openaec::label': type.name,
        'openaec::library::type': {
          id, family: path, status: type.review ? 'review' : 'active', aliases: type.aliases,
          values: Object.entries(type.values).map(([parameter, number]) => ({ parameter, number })),
        },
      },
    };
  });
  const family = {
    path,
    children: Object.fromEntries(typeNodes.map((t) => [t.attributes['openaec::library::type'].id, t.path])),
    attributes: {
      'openaec::label': series.name[0],
      'openaec::library::family': {
        id: series.id, version: VERSION, status: 'proof', category: 'profiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final', material: 'steel', ...(series.preview ? { preview: series.preview } : {}), ...(series.historic ? { historic: true } : {}),
      },
      'openaec::library::names': T(...series.name),
      'openaec::library::descriptions': T(...series.text),
      'openaec::library::classification': [
        { system: 'IFC 4.3', code: shape.ifc, uri: `${IFC_DOCS}${shape.ifc}.htm`, reason: 'bSDD bevat geen profieldefinities.' },
        { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
      ],
      'openaec::library::provenance': { source: 'steelprofile.json', sourceSha256: sha256(sourceText), rights: 'own', ...(noteOf(series, types) ? { note: noteOf(series, types) } : {}) },
      'openaec::parametric::parameters': parameters,
      'openaec::parametric::formulas': [],
      'openaec::parametric::constraints': [],
      'openaec::nodes': { version: '0.1', nodes: [{ id: 'section', type: shape.node, inputs }] },
    },
  };
  return serialize({
    header: header(`urn:openaec:library:shared:profiles:${series.id}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [family, ...typeNodes],
  });
}

// The inputs of each profile node, in the order the core expects them.
const NODES_INPUTS = {
  'iShape@1': { h: 0, b: 0, tw: 0, tf: 0, r: 0, r2: 0, slope: 0 },
  'uShape@1': { h: 0, b: 0, tw: 0, tf: 0, r: 0, r2: 0, slope: 0 },
  'tShape@1': { h: 0, b: 0, tw: 0, tf: 0, r: 0, r2: 0, r3: 0 },
  'lShape@1': { h: 0, b: 0, t: 0, r: 0, r2: 0 },
  'cShape@1': { h: 0, b: 0, t: 0, c: 0, ro: 0, ri: 0 },
  'rectangleHollow@1': { h: 0, b: 0, t: 0, ro: 0, ri: 0 },
  'circleHollow@1': { d: 0, t: 0 },
  'rectangle@1': { b: 0, h: 0 },
  'circle@1': { d: 0 },
};

for (const family of families) {
  const folder = new URL(`library/shared/profiles/${family.series.id}/`, root);
  mkdirSync(folder, { recursive: true });
  writeFileSync(new URL('family.ifcx', folder), familyDocument(family));
}

updateCollection(new URL('library/nl/library.ifcx', root), {
  owned: (path) => families.some((f) => f.path === path) || path === '/library/nl/31-kozijnen/vast-kozijn',
  families: [
    ...families.map((f) => ({ family: f.path, version: VERSION })),
    { family: '/library/nl/31-kozijnen/vast-kozijn', version: '1.0.0' },
  ],
  materials: ['urn:openaec:library:shared:materials:1.0.0'],
  edition: '2026.52',
  date: DATE,
});
console.log(`${families.length} series, ${placed.size} rows, ${families.reduce((n, f) => n + f.types.length, 0)} sizes`);
