// Converts family definitions read from Revit families to parametric library
// families. The definitions are the JSON that the Revit reader writes
// (`rvt family <file> [family id]`), kept in tools/library/sources/revit/.
//   node tools/library/import-revit.mjs
//
// What is converted: parameters, formulas, the reference planes with the
// dimensions that place them (labelled dimensions and equal divisions), and
// the sketch of a profile as a free outline whose corners lie on those planes.
// What is not: labelled angles. A family that has them keeps the angle it was
// saved with; the note of the family says so.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const FOOT = 304.8;
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const round = (value, digits = 6) => Number(value.toFixed(digits));
const mm = (feet) => round(feet * FOOT);
const degrees = (radians) => round((radians * 180) / Math.PI);

const length = (name, symbol, nl, en, ifc) => ({ name, symbol, kind: 'length', unit: 'mm', minimum: 0.1, ifc, names: T(nl, en) });
const angle = (name, symbol, nl, en) => ({ name, symbol, kind: 'number', unit: 'deg', names: T(nl, en) });

/**
 * One entry per family. `parameters` names the source parameters to take over,
 * by their id in the source; `fixed` keeps a parameter at its saved value.
 * `host` lists parameters whose formula comes from the family that uses the profile.
 */
export const FAMILIES = [{
  source: '28_SF_THQ',
  file: 'BIMTutorials_Revit_Bibliotheek_2019, 28 Steel/28_SF_THQ.rfa',
  sourceSha256: '3c6b249ed87d461170357802f51b7d6dda8e4b66c62544e627c6a1691e42dada',
  path: '/library/shared/profiles/hoedligger',
  id: 'hoedligger',
  name: ['Hoedligger', 'Hat beam'],
  text: ['Gelast kokerprofiel op een brede onderflens (THQ).', 'Welded box section on a wide bottom flange (THQ).'],
  ifc: 'IfcArbitraryProfileDefWithVoids',
  parameters: {
    // Symbols as the trade writes them: o for the top flange, u for the bottom one.
    '-1005534': length('bu', 'b_u', 'Breedte onderflens', 'Bottom flange width'),
    '-1005533': length('tu', 't_u', 'Dikte onderflens', 'Bottom flange thickness'),
    '-1005532': length('bi', 'b_i', 'Breedte tussen de lijven', 'Width between the webs'),
    '-1005531': length('to', 't_o', 'Dikte bovenflens', 'Top flange thickness'),
    '-1005526': length('hw', 'h_w', 'Hoogte boven de onderflens', 'Height above the bottom flange'),
    '-1005525': length('tw', 't_w', 'Dikte lijf', 'Web thickness'),
    'Web Angle': { ...angle('hoek', 'α', 'Hoek van het lijf', 'Web angle'), fixed: true },
    A: angle('helling', 'β', 'Helling van het lijf', 'Web slope'),
    T: length('c', 'c', 'Halve breedte koker', 'Half box width'),
  },
  host: {
    '-1005503': length('h', 'h', 'Hoogte', 'Depth', 'OverallDepth'),
    '-1005502': length('b', 'b', 'Breedte', 'Width', 'OverallWidth'),
  },
  // The same section as a beam built from plates and fillet welds. The source
  // has no plates or welds: this build-up and the weld size are ours.
  assembly: {
    path: '/library/nl/28-draagconstructie/hoedligger-gelast',
    id: 'nl-hoedligger-gelast',
    name: ['Hoedligger, gelast', 'Hat beam, welded'],
    text: ['Hoedligger uit vier platen met vier hoeklassen; elke plaat en las is een eigen object.', 'Hat beam of four plates with four fillet welds; each plate and weld is an object of its own.'],
    throat: 4,
    length: 6000,
  },
  type: (v) => ({ id: `hl-${v.bu}x${v.hw + v.tu}`, name: `Hoedligger ${v.bu}x${v.hw + v.tu}`, aliases: [`THQ ${v.bu}x${v.hw + v.tu}`] }),
  // The sizes that a supplier lists: web height x thickness, top flange, bottom
  // flange. The table gives no place for the webs; here they are flush with the
  // top flange, as in the source family. That does not change the area.
  moreTypes: () => stm().files.thq.rows.map((r) => ({
    id: `thq-${r.h}x${r.tw}-${r.bo}x${r.to}-${r.bu}x${r.tu}`,
    name: `THQ ${r.h}x${r.tw}-${r.bo}x${r.to}-${r.bu}x${r.tu}`,
    aliases: [`THQ${r.h}x${r.tw}-${r.bo}x${r.to}-${r.bu}x${r.tu}`, `THQ ${r.h}*${r.tw}-${r.bo}*${r.to}-${r.bu}*${r.tu}`],
    values: { bu: r.bu, tu: r.tu, bi: r.bo - 2 * r.tw, to: r.to, hw: r.h + r.to, tw: r.tw },
  })),
  typesNote: 'De THQ-maten komen uit de tabel van STM Steel (hoogte lijf x dikte, bovenflens, onderflens); de lijven liggen gelijk met de rand van de bovenflens.',
}];

const read = (name) => JSON.parse(readFileSync(new URL(`tools/library/sources/revit/${name}.json`, root), 'utf8'));
const stm = () => JSON.parse(readFileSync(new URL('tools/library/sources/stm/hat-beams.json', root), 'utf8'));
/** Where the data comes from and the day it was consulted. */
const sourcesOf = (config) => [
  { name: `BIM Tutorials Revit-bibliotheek 2019, ${config.file.split(', ').pop()}`, consulted: DATE, use: 'Vorm, parameters, formules en de eerste maat' },
  ...(config.moreTypes ? [{ name: 'STM Steel, THQ-tabel', url: stm().url, consulted: stm().consulted, use: 'De THQ-maten' }] : []),
];
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A source formula in library form: our names, millimetres and degrees without unit. */
export function translate(formula, names) {
  let text = formula;
  // Longest names first, so that a short name does not eat part of a long one.
  for (const [source, name] of [...names].sort((a, b) => b[0].length - a[0].length)) {
    text = text.replace(new RegExp(`(?<![A-Za-z0-9_])${escape(source)}(?![A-Za-z0-9_])`, 'g'), `\u0001${name}\u0001`);
  }
  text = text.replaceAll('\u0001', '').replace(/(\d) mm\b/g, '$1').replace(/(\d)°/g, '$1').replace(/(?<![<>=!])=(?!=)/g, '==');
  if (/parameter -?\d+|function\d+|op\d+|"/.test(text)) throw new Error(`Formula "${formula}" uses something that is not converted`);
  return text;
}

/**
 * The reference planes of a sketch as named planes, each placed by the
 * labelled dimensions and equal divisions that hold it. Returns one constraint
 * per plane that these fix, and the planes with their place in the source.
 */
export function placePlanes(definition, names) {
  const axisOf = (plane) => (Math.abs(plane.normal[0]) > 0.99 ? 0 : Math.abs(plane.normal[1]) > 0.99 ? 1 : null);
  const planes = new Map(definition.reference_planes.filter((p) => axisOf(p) !== null)
    .map((p) => [p.id, { id: p.id, axis: axisOf(p), at: mm(p.origin[axisOf(p)]), centre: [1, 4].includes(p.reference_kind) }]));
  // Names by position: x1, x2, ... from left to right, y1, y2, ... from bottom to top.
  for (const axis of [0, 1]) {
    [...planes.values()].filter((p) => p.axis === axis && !p.centre).sort((a, b) => a.at - b.at).forEach((p, i) => { p.name = `${'xy'[axis]}${i + 1}`; });
    for (const p of planes.values()) if (p.axis === axis && p.centre) p.name = `${'xy'[axis]}0`;
  }
  const linear = definition.dimensions.filter((d) => d.kind === 'linear' && d.references.every((r) => planes.has(r)));
  const labelled = linear.filter((d) => d.segments.length === 1 && d.segments[0].label !== null)
    .map((d) => ({ a: planes.get(d.references[0]), b: planes.get(d.references[1]), label: names.get(d.segments[0].label_name) ?? null, source: d.segments[0].label_name }));
  const equal = linear.filter((d) => d.segments.length === 2 && d.segments.every((s) => s.equal))
    .map((d) => d.references.map((r) => planes.get(r)));
  for (const d of labelled) if (!d.label) throw new Error(`A dimension is labelled with "${d.source}", which is not taken over`);

  // Every dimension is a linear equation between plane positions; the centre
  // planes lie at 0. Solving them gives each plane as a sum of parameters.
  const labels = [...new Set(labelled.map((d) => d.label))];
  const unknown = [...planes.values()].filter((p) => !p.centre);
  const column = new Map(unknown.map((p, i) => [p.id, i]));
  const row = (terms, right) => {
    const cells = new Array(unknown.length + labels.length).fill(0);
    for (const [plane, factor] of terms) if (!plane.centre) cells[column.get(plane.id)] += factor;
    for (const [label, factor] of right) cells[unknown.length + labels.indexOf(label)] += factor;
    return cells;
  };
  const rows = [
    ...labelled.map(({ a, b, label }) => row([[b, 1], [a, -1]], [[label, b.at < a.at ? -1 : 1]])),
    ...equal.map(([a, middle, b]) => row([[a, 1], [b, 1], [middle, -2]], [])),
  ];
  const solved = new Map();
  for (let c = 0, r = 0; c < unknown.length && r < rows.length; c += 1) {
    const pivot = rows.findIndex((cells, i) => i >= r && Math.abs(cells[c]) > 1e-9);
    if (pivot < 0) continue;
    [rows[r], rows[pivot]] = [rows[pivot], rows[r]];
    rows[r] = rows[r].map((v) => v / rows[r][c]);
    rows.forEach((cells, i) => { if (i !== r && Math.abs(cells[c]) > 1e-9) rows[i] = cells.map((v, k) => v - cells[c] * rows[r][k]); });
    solved.set(c, r);
    r += 1;
  }
  const constraints = [];
  const placed = new Set();
  for (const p of planes.values()) if (p.centre) { constraints.push({ id: p.name, kind: 'align', plane: p.name }); placed.add(p.id); }
  for (const p of unknown) {
    const cells = rows[solved.get(column.get(p.id))];
    // Placed only when no other unplaced plane is left in its equation.
    if (!cells || cells.slice(0, unknown.length).some((v, k) => k !== column.get(p.id) && Math.abs(v) > 1e-9)) continue;
    const terms = labels.map((label, k) => [label, round(cells[unknown.length + k])]).filter(([, factor]) => factor !== 0);
    const distance = terms.map(([label, factor], k) => {
      const size = Math.abs(factor) === 1 ? label : `${Math.abs(factor)} * ${label}`;
      return k === 0 ? `${factor < 0 ? '-' : ''}${size}` : `${factor < 0 ? '-' : '+'} ${size}`;
    }).join(' ') || '0';
    constraints.push({ id: p.name, kind: 'offset', plane: p.name, distance });
    placed.add(p.id);
  }
  return { constraints, planes: [...planes.values()], placed };
}

/** The sketch of a profile as loops of corners, each corner on two planes. */
export function sketchLoops(definition, { planes, placed }) {
  if (definition.sketches.length !== 1) throw new Error('A profile needs exactly one sketch');
  const aligned = new Map();
  for (const a of definition.alignments) for (const r of a.references) aligned.set(r, [...(aligned.get(r) ?? []), ...a.references]);
  const lines = definition.sketches[0].curves.map((c) => {
    if (c.type !== 'line') throw new Error(`Curve ${c.id}: only straight lines are converted`);
    return { id: c.id, ends: [c.p0, c.p1].map((p) => [mm(p[0]), mm(p[1])]) };
  });
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01;
  // The plane a coordinate lies on: one tied to a line of the corner, else any at that place.
  const planeAt = (axis, value, lineIds) => {
    const there = planes.filter((p) => p.axis === axis && placed.has(p.id) && Math.abs(p.at - value) < 0.01);
    const tied = there.find((p) => lineIds.some((id) => aligned.get(id)?.includes(p.id)));
    const plane = tied ?? there[0];
    if (!plane) throw new Error(`A corner at ${'xy'[axis]} = ${value} lies on no placed reference plane`);
    return plane.name;
  };
  const loops = [];
  const left = new Set(lines);
  while (left.size) {
    const [first] = left;
    left.delete(first);
    const chain = [first];
    let end = first.ends[1];
    while (!same(end, first.ends[0])) {
      const next = [...left].find((l) => l.ends.some((e) => same(e, end)));
      if (!next) throw new Error(`The sketch is not closed at line ${chain.at(-1).id}`);
      left.delete(next);
      if (!same(next.ends[0], end)) next.ends.reverse();
      chain.push(next);
      [, end] = next.ends;
    }
    loops.push(chain.map((line, i) => {
      const before = chain[(i + chain.length - 1) % chain.length];
      const [x, y] = line.ends[0];
      return { x: planeAt(0, x, [before.id, line.id]), y: planeAt(1, y, [before.id, line.id]) };
    }));
  }
  return loops;
}

export function convert(config) {
  const profile = read(`${config.source}.profile`);
  const host = read(config.source);
  const byKey = (definition, key) => definition.parameters.find((p) => String(p.id) === key || p.name === key);
  const taken = [
    ...Object.entries(config.parameters).map(([key, target]) => ({ source: byKey(profile, key), target, key })),
    ...Object.entries(config.host ?? {}).map(([key, target]) => ({ source: byKey(host, key), target, key, fromHost: true })),
  ];
  for (const { source, key } of taken) if (!source) throw new Error(`${config.source}: parameter ${key} is not in the source`);
  const names = new Map(taken.map(({ source, target }) => [source.name, target.name]));

  const isAngle = (target) => target.unit === 'deg';
  const formulas = taken.filter(({ source, target }) => source.formula && !target.fixed)
    .map(({ source, target }) => ({ parameter: target.name, expression: translate(source.formula, names) }));
  const computed = new Set(formulas.map((f) => f.parameter));
  const parameters = taken.map(({ target: { fixed, ...target } }) => ({
    ...target, role: computed.has(target.name) ? 'computed' : fixed ? 'fixed' : 'type',
  })).map(({ name, symbol, kind, unit, role, minimum, ifc, names: texts }) => ({
    name, symbol, kind, unit, role, ...(minimum !== undefined && role !== 'computed' ? { minimum } : {}), ...(ifc ? { ifc } : {}), names: texts,
  }));
  const values = Object.fromEntries(taken.filter(({ target }) => !computed.has(target.name))
    .map(({ source, target }) => [target.name, isAngle(target) ? degrees(source.value.number ?? 0) : mm(source.value.number ?? 0)]));

  const placement = placePlanes(profile, names);
  const loops = sketchLoops(profile, placement);
  const angles = profile.dimensions.filter((d) => d.kind === 'angular' && d.segments.some((s) => s.label !== null));
  const note = [
    `Omgezet uit de Revit-familie ${config.file} met het profiel "${profile.name}".`,
    'Formules, referentievlakken, gelabelde maten en gelijke verdelingen zijn overgenomen.',
    ...(angles.length ? [`Niet omgezet: ${angles.length} gelabelde hoekmaten. De lijven staan daarom vast op de hoek uit de bron.`] : []),
    ...(config.typesNote ? [config.typesNote] : []),
  ].join(' ');

  const type = config.type(values);
  const types = [{ ...type, values }, ...(config.moreTypes?.() ?? []).map((t) => ({ ...t, values: { ...values, ...t.values } }))];
  const typeNode = (path, t, list) => ({
    path: `${path}/types/${t.id}`,
    attributes: {
      'openaec::label': t.name,
      'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: list.map(([parameter, number]) => ({ parameter, number })) },
    },
  });
  const document = serialize({
    header: header(`urn:openaec${config.path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path: config.path,
      children: Object.fromEntries(types.map((t) => [t.id, `${config.path}/types/${t.id}`])),
      attributes: {
        'openaec::label': config.name[0],
        'openaec::library::family': { id: config.id, version: VERSION, status: 'proof', category: 'profiles', region: 'shared', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300, material: 'steel' },
        'openaec::library::names': T(...config.name),
        'openaec::library::descriptions': T(...config.text),
        'openaec::library::classification': [
          { system: 'IFC 4.3', code: config.ifc, uri: `${IFC_DOCS}${config.ifc}.htm`, reason: 'bSDD bevat geen profieldefinities.' },
          { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
        ],
        'openaec::library::provenance': { source: 'BIM Tutorials Revit-bibliotheek 2019', sourceSha256: config.sourceSha256, rights: 'licensed', note, sources: sourcesOf(config) },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': placement.constraints,
        'openaec::nodes': { version: '0.1', nodes: [{ id: 'section', type: 'outline@1', inputs: [{ name: 'loops', loops }] }] },
      },
    }, ...types.map((t) => typeNode(config.path, t, Object.entries(t.values)))],
  });
  return { path: config.path, document, sources: [profile, host], types, typeNode };
}

/**
 * The welded beam of a converted hat section, at LOD 400: four plates and four
 * fillet welds, each an object of its own. y runs across, z up from the
 * underside, x along the beam. The top plate lies on the webs, set back by the
 * weld leg, so that the weld fills the ledge.
 */
export function assemble(config, { types, typeNode }) {
  const [{ values }] = types;
  const { path, id, name, text, throat, length: span } = config.assembly;
  const size = (pname, symbol, nl, en, role = 'type') => ({ name: pname, symbol, kind: 'length', unit: 'mm', role, ...(role === 'computed' ? {} : { minimum: 0.1 }), names: T(nl, en) });
  const section = Object.entries(config.parameters).filter(([, p]) => p.unit === 'mm' && values[p.name] !== undefined).map(([, p]) => size(p.name, p.symbol, ...p.names.map((n) => n.text)));
  const parameters = [
    ...section,
    size('a', 'a', 'Keeldoorsnede las', 'Weld throat'),
    { ...size('L', 'L', 'Lengte', 'Length', 'instance'), default: { number: span }, minimum: 100 },
    size('c', 'c', 'Halve breedte koker', 'Half box width', 'computed'),
    size('h', 'h', 'Hoogte', 'Depth', 'computed'),
    size('s', 's', 'Beenlengte las', 'Weld leg', 'computed'),
  ];
  const formulas = [
    { parameter: 'c', expression: 'bi / 2 + tw' },
    { parameter: 'h', expression: 'hw + tu' },
    { parameter: 's', expression: 'a * sqrt(2)' },
  ];
  const inputs = (object) => Object.entries(object).map(([n, v]) => (n === 'material' ? { name: n, text: v } : { name: n, expression: v }));
  const plate = (pid, y0, y1, z0, z1) => ({ id: pid, type: 'plate@1', inputs: inputs({ x0: '0', x1: 'L', y0, y1, z0, z1, material: 'steel' }) });
  const weld = (wid, y, z, dy, dz) => ({ id: wid, type: 'weld@1', inputs: inputs({ x0: '0', x1: 'L', y, z, dy, dz, material: 'steel' }) });
  const nodes = [
    plate('onderflens', '-bu / 2', 'bu / 2', '0', 'tu'),
    plate('lijf-links', '-c', '-c + tw', 'tu', 'h - to'),
    plate('lijf-rechts', 'c - tw', 'c', 'tu', 'h - to'),
    plate('bovenflens', '-c + s', 'c - s', 'h - to', 'h'),
    weld('las-onder-links', '-c', 'tu', '-s', 's'),
    weld('las-onder-rechts', 'c', 'tu', 's', 's'),
    weld('las-boven-links', '-c + s', 'h - to', '-s', 's'),
    weld('las-boven-rechts', 'c - s', 'h - to', 's', 's'),
  ];
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id, version: VERSION, status: 'proof', category: 'beams', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 400, material: 'steel' },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [
          { system: 'IFC 4.3', code: 'IfcBeam', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcBeam' },
          { system: 'NL-SfB 2005', reason: 'Hangt af van de constructie waarin de ligger zit.' },
        ],
        'openaec::library::provenance': {
          source: 'BIM Tutorials Revit-bibliotheek 2019',
          sourceSha256: config.sourceSha256,
          rights: 'licensed',
          sources: sourcesOf(config),
          note: `Eerste maat uit ${config.file}. ${config.typesNote ?? ''} De opbouw uit platen en hoeklassen en de lasmaat staan niet in de bron; die zijn hier toegevoegd als voorbeeld en zijn geen berekende las.`,
        },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => typeNode(path, t, [...section.map((p) => [p.name, t.values[p.name]]), ['a', throat]]))],
  });
  return { path, document };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const made = FAMILIES.flatMap((config) => {
    const profile = convert(config);
    return config.assembly ? [profile, assemble(config, profile)] : [profile];
  });
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
    console.log(`${path}: ${sha256(document).slice(0, 12)}`);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
}
