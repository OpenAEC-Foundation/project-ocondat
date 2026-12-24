// IFCX documents: header, hashes and the derived 2D and 3D representation.
import { createHash } from 'node:crypto';
import { DEMOLISHED, meshOf } from './geometry.mjs';
import { resolve } from './engine.mjs';
import { quantitiesOf } from './quantities.mjs';
import { familiesFor, hatchParts, sectionStyle } from './hatch.mjs';
import { bodyOf, drawingOf } from './views.mjs';
import { harmonise, modelLook } from './materials.mjs';
import { classified } from './classes.mjs';

export const SCHEMA_ID = 'urn:openaec:library:schema:0.1.0';
export const IFCCAD_ID = 'urn:example:ifccad:0.1.0';

/** JSON with one node per line: readable differences without huge files. */
export function serialize(document) {
  // A component always leaves with one name for each material and with all its codes.
  const { header, imports, schemas, data } = classified(harmonise(document));
  const rows = data.map((node) => `    ${JSON.stringify(node)}`).join(',\n');
  return `{\n  "header": ${JSON.stringify(header)},\n  "imports": ${JSON.stringify(imports)},\n  "schemas": ${JSON.stringify(schemas)},\n  "data": [\n${rows}\n  ]\n}\n`;
}

/** SHA-256 of the text with LF line ends, so a Windows checkout gives the same hash. */
export const sha256 = (text) => createHash('sha256').update(String(text).replace(/\r\n/g, '\n')).digest('hex');

export function header(id, version, date, extra = {}) {
  return {
    id, ifcxVersion: 'ifcx_alpha', dataVersion: version, author: 'OpenAEC Foundation', timestamp: `${date}T00:00:00Z`, ...extra,
  };
}

const IFC_CLASS = 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/';
const tidy = (value, digits) => Number(value.toFixed(digits)) + 0;
const imported = (...ids) => ids.map((uri) => ({ uri }));
const reference = (path) => [{ relation: 'depicts', target: path }];
// Sections are drawn for a scale of 1:10; a hatch is given in millimetres on paper.
export const HATCH_SCALE = 10;

const LAYERS = {
  section: { name: 'Doorsnede', rgb: [42, 42, 50], weight: 0.5 },
  elevation: { name: 'Aanzicht', rgb: [90, 90, 100], weight: 0.25 },
  glass: { name: 'Glas', rgb: [37, 99, 235], weight: 0.18 },
  insulation: { name: 'Isolatie', rgb: [176, 124, 20], weight: 0.25 },
  demolished: { name: 'Te slopen', rgb: [217, 119, 6], weight: 0.35, pattern: 2 },
  axis: { name: 'Hartlijn', rgb: [107, 107, 117], weight: 0.18, pattern: 1 },
  break: { name: 'Afbreeklijn', rgb: [42, 42, 50], weight: 0.25, pattern: 2 },
  hidden: { name: 'Verborgen lijn', rgb: [42, 42, 50], weight: 0.25, pattern: 4 },
  dimension: { name: 'Maatvoering', rgb: [42, 42, 50], weight: 0.18 },
  datum: { name: 'Peillijn', rgb: [42, 42, 50], weight: 0.18, pattern: 3 },
  level: { name: 'Peilmaat', rgb: [42, 42, 50], weight: 0.18 },
  note: { name: 'Tekst', rgb: [42, 42, 50], weight: 0.18 },
  sheet: { name: 'Kader', rgb: [42, 42, 50], weight: 0.5 },
};
// Line patterns in drawing units: a dash is positive, a gap negative.
const PATTERNS = [
  { name: 'Continuous', pattern: [] },
  { name: 'Hartlijn', pattern: [12, -3, 2, -3].map((length) => ({ length })) },
  // For the sheet of a detail, at 1:5.
  { name: 'Afbreeklijn', pattern: [35, -12.5].map((length) => ({ length })) },
  { name: 'Peillijn', pattern: [45, -8, 6, -8].map((length) => ({ length })) },
  { name: 'Verborgen lijn', pattern: [15, -7.5].map((length) => ({ length })) },
];

/** The box around the outlines of a region; arcs are close enough by their end points. */
function boundsOf(group) {
  const points = group.flatMap(({ outline }) => outline);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** `extra` holds what a sheet adds: lines and texts on a layer of their own, with the node each belongs to. */
export function drawingNodes(typePath, name, { solids, profiles, drawn = true, extra = [] }, style = {}) {
  const root = `${typePath}/2d`;
  const lines = drawn ? drawingOf(solids, profiles) : [];
  const used = Object.keys(LAYERS).filter((key) => [...lines, ...extra].some((l) => l.layer === key));
  const layerPath = (key) => `${root}/layer/${used.indexOf(key)}`;
  const patterns = PATTERNS.slice(0, 1 + Math.max(0, ...used.map((key) => LAYERS[key].pattern ?? 0)));
  const entities = lines.map(({ layer, outline, open, depicts }, index) => ({
    path: `${root}/e${index + 1}`,
    attributes: {
      'ifccad::entity': { layer: layerPath(layer) },
      'ifccad::geom::planarPolyline': {
        vertices: outline.map(([x, y]) => [tidy(x, 4), tidy(y, 4)]),
        closed: !open,
        ...(outline.some((p) => p[2]) ? { bulges: outline.map((p) => tidy(p[2] ?? 0, 9)) } : {}),
      },
      'openaec::links': reference(depicts ?? typePath),
    },
  }));
  // A hatched region gets one hatch of its loops, in the line families of its standard.
  const regions = new Map();
  // A cut region: closed, in the section layer. Loops of one profile form one region.
  const cut = lines.filter((l) => !l.open && (l.layer === 'section' || l.layer === 'insulation')).map((l, i) => ({ ...l, group: l.group ?? `line-${i}`, hatch: l.hatch === undefined ? style.hatch : l.hatch }));
  const black = (l) => (style.solid && l.hatch !== null) || l.solid;
  const filled = cut.filter((l) => black(l) || (l.fill ?? style.fill));
  if (filled.length) {
    // Steel is filled in black, any other material in its own colour, under its hatch.
    const solids = new Map();
    for (const line of filled) solids.set(line.group, [...(solids.get(line.group) ?? []), line]);
    for (const group of solids.values()) {
      entities.push({
        path: `${root}/e${entities.length + 1}`,
        attributes: {
          'ifccad::entity': { layer: layerPath(group[0].layer), appearance: { color: { mode: 'Explicit', value: { rgb: black(group[0]) ? style.solid ?? [0, 0, 0] : (group[0].fill ?? style.fill).map((v) => Math.round(v * 255)) } } } },
          'ifccad::hatch': {
            areaRule: 'normal',
            fill: { kind: 'solid' },
            loops: group.map(({ outline }) => ({ boundary: { kind: 'polyline', vertices: outline.map(([x, y]) => [tidy(x, 4), tidy(y, 4)]), ...(outline.some((p) => p[2]) ? { bulges: outline.map((p) => tidy(p[2] ?? 0, 9)) } : {}) } })),
          },
          'openaec::links': reference(group[0].depicts ?? typePath),
        },
      });
    }
  }
  for (const line of cut.filter((l) => l.hatch && !style.solid && !l.solid)) regions.set(line.group, [...(regions.get(line.group) ?? []), line]);
  for (const group of regions.values()) {
    const { hatch, layer } = group[0];
    entities.push({
      path: `${root}/e${entities.length + 1}`,
      attributes: {
        'ifccad::entity': { layer: layerPath(layer) },
        'ifccad::hatch': {
          areaRule: 'normal',
          fill: {
            kind: 'linePattern',
            name: hatch.key,
            families: familiesFor(hatch, boundsOf(group), style.scale ?? HATCH_SCALE).map((f) => ({
              angle: tidy((f.angle * Math.PI) / 180, 9), basePoint: f.base.map((v) => tidy(v, 4)), offset: [0, tidy(f.spacing, 4)], dashes: [],
            })),
          },
          loops: group.map(({ outline }) => ({ boundary: { kind: 'polyline', vertices: outline.map(([x, y]) => [tidy(x, 4), tidy(y, 4)]), ...(outline.some((p) => p[2]) ? { bulges: outline.map((p) => tidy(p[2] ?? 0, 9)) } : {}) } })),
        },
        'openaec::links': reference(group[0].depicts ?? typePath),
      },
    });
  }
  for (const { layer, points, closed, text, at, height, attachment = 'bottomLeft', turned, link } of extra) {
    entities.push({
      path: `${root}/e${entities.length + 1}`,
      attributes: {
        'ifccad::entity': { layer: layerPath(layer) },
        ...(points ? { 'ifccad::geom::planarPolyline': { vertices: points.map(([x, y]) => [tidy(x, 4), tidy(y, 4)]), closed: !!closed } } : {
          'ifccad::geom::placement': { origin: [tidy(at[0], 4), tidy(at[1], 4), 0], ...(turned ? { xAxis: [0, 1, 0], yAxis: [-1, 0, 0] } : { xAxis: [1, 0, 0], yAxis: [0, 1, 0] }) },
          'ifccad::mText': { height: tidy(height, 4), attachment, content: text.map((line) => ({ inlines: [{ kind: 'run', text: line }] })) },
        }),
        ...(link ? { 'openaec::links': reference(link) } : {}),
      },
    });
  }
  return [
    {
      path: root,
      children: {
        model: `${root}/layout/1`, ...Object.fromEntries(patterns.map((_, i) => [`linePattern${i}`, `${root}/linePattern/${i}`])), ...Object.fromEntries(used.map((key, i) => [`layer${i}`, layerPath(key)])),
      },
      attributes: {
        'openaec::label': `${name} 2D`,
        'ifccad::drawing': {
          lengthUnit: 'mm', profileVersion: '0.1.0', nextBlockId: 1, nextEntityId: entities.length + 1, nextLayerId: used.length, nextLayoutId: 2, nextLinePatternId: patterns.length, nextModelWindowId: 1, nextSymbolSourceId: 1, nextUcsId: 1,
        },
      },
    },
    { path: `${root}/layout/1`, children: Object.fromEntries(entities.map((e, i) => [String(i), e.path])), attributes: { 'ifccad::layout': { kind: 'Model', tabIndex: 0 } } },
    ...patterns.map((pattern, i) => ({ path: `${root}/linePattern/${i}`, attributes: { 'ifccad::linePattern': pattern } })),
    ...used.map((key) => ({
      path: layerPath(key),
      attributes: {
        'ifccad::layer': {
          name: LAYERS[key].name,
          appearance: { color: { rgb: LAYERS[key].rgb }, linePattern: `${root}/linePattern/${LAYERS[key].pattern ?? 0}`, lineWeight: LAYERS[key].weight, opacity: 1 },
        },
      },
    })),
    ...entities,
  ];
}

/** The drawing of a detail: its parts at their places, each line pointing at the library type it shows. */
export function detailDrawing(detail, profiles, text, extra = []) {
  return serialize({
    header: header(`${detail.documentId}:2d`, detail.version, detail.date, { openaecDerivedFrom: { id: detail.documentId, sha256: sha256(text) } }),
    imports: imported(IFCCAD_ID, SCHEMA_ID, detail.documentId),
    schemas: {},
    data: drawingNodes(detail.path, detail.label, { solids: [], profiles, extra }, { scale: detail.scale }),
  });
}

function modelNodes(typePath, name, result, materials, ifc, weighed) {
  const solids = result.body ?? result.solids;
  const root = `${typePath}/3d`;
  const parts = solids.map((solid) => {
    const material = materials.get(solid.material);
    if (!material) throw new Error(`Unknown material "${solid.material}" in ${typePath}`);
    const { points, faces } = meshOf(solid);
    const look = modelLook(material);
    return {
      path: `${root}/${solid.id}`,
      attributes: {
        'openaec::label': `${name} ${solid.id}`,
        'openaec::links': [{ relation: 'depicts', target: typePath }, { relation: 'material', target: material.path }],
        ...(solid.part ? {
          'bsi::ifc::class': { code: solid.part.ifc, uri: `${IFC_CLASS}${solid.part.ifc}` },
          'openaec::library::part': {
            ...(solid.part.predefinedType ? { predefinedType: solid.part.predefinedType } : {}),
            ...(solid.part.weld ? { weld: { kind: solid.part.weld.kind, throat: tidy(solid.part.weld.throat, 3), legs: solid.part.weld.legs.map((v) => tidy(v, 3)), length: tidy(solid.part.weld.length, 3), unit: 'mm' } } : {}),
          },
        } : {}),
        ...(solid.phase ? { 'openaec::library::phase': solid.phase } : {}),
        'bsi::ifc::presentation::diffuseColor': solid.phase?.demolished ? DEMOLISHED : solid.finish?.colour ?? look.colour,
        'bsi::ifc::presentation::opacity': look.opacity,
        'usd::usdgeom::mesh': { faceVertexIndices: faces.flat(), points: points.map((p) => p.map((v) => tidy(v / 1000, 7))) },
      },
    };
  });
  return [
    // The type object: an element placed in a model inherits this node, and with it the class and the body.
    { path: typePath, children: { body: root }, attributes: ifc ? { 'bsi::ifc::class': { code: ifc.code, uri: ifc.uri } } : {} },
    { path: root, children: Object.fromEntries(solids.map((s, i) => [s.id, parts[i].path])), attributes: { 'openaec::label': `${name} 3D`, ...(weighed ? { 'openaec::library::quantity': { mass: tidy(quantitiesOf(weighed, result, materials).mass, 3), unit: 'kg' } } : {}) } },
    ...parts,
  ];
}

// Building elements that the library holds as a cross-section; their model is a metre of it.
const BODIES = new Set(['walls', 'floors', 'sheetpiles', 'precast', 'roofs', 'masonry']);

/**
 * The derived documents of one family; each names the hash of its source. A
 * profile has no 3D: its shape only gets a length in the element that uses it.
 */
export function representations(family, familyDocument, familyText, materials, materialsId, hatches) {
  const { id, dataVersion, timestamp } = familyDocument.header;
  const results = family.types.map((type) => ({ type, result: resolve(family, type.path) }));
  const derived = (kind, imports, nodesOf) => serialize({
    header: header(`${id}:${kind}`, dataVersion, timestamp.slice(0, 10), { openaecDerivedFrom: { id, sha256: sha256(familyText) } }),
    imports,
    schemas: {},
    data: results.flatMap(({ type, result }) => nodesOf(type.path, type.name, hatchParts(result, family, materials, hatches), sectionStyle(family, result.values, materials, hatches))),
  });
  // The whole is an element of the family's IFC class, where bSDD has that class.
  const ifc = family.classification.find((c) => c.system === 'IFC 4.3' && c.uri?.startsWith(IFC_CLASS));
  const made = { '2d.ifcx': derived('2d', imported(IFCCAD_ID, SCHEMA_ID, id), drawingNodes) };
  const bar = family.identity.category === 'windows' && ifc?.code === 'IfcMember';
  if (bar || BODIES.has(family.identity.category) || results.some(({ result }) => result.profiles.some((p) => p.across))) for (const { result } of results) result.body = bodyOf(result, family);
  if (results.some(({ result }) => result.solids.length || result.body)) {
    const used = [...new Set(results.flatMap(({ result }) => (result.body ?? result.solids).map((s) => materials.get(s.material)?.document ?? materialsId)))].sort();
    made['3d.ifcx'] = derived('3d', imported('ifc', 'usd', SCHEMA_ID, id, ...used), (path, name, result) => modelNodes(path, name, result, materials, ifc, family.identity.category === 'connections' && family));
  }
  return made;
}

export function readMaterials(document) {
  return new Map(document.data.filter((n) => n.attributes['openaec::library::material']).map((n) => {
    const material = n.attributes['openaec::library::material'];
    return [material.id, { path: n.path, document: document.header.id, name: n.attributes['openaec::label'], ...material }];
  }));
}
