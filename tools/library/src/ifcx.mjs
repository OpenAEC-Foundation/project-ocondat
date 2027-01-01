// IFCX documents: header, hashes and the derived 2D and 3D representation.
import { createHash } from 'node:crypto';
import { DEMOLISHED, meshOf } from './geometry.mjs';
import { resolve } from './engine.mjs';
import { quantitiesOf } from './quantities.mjs';
import { hatchParts, sectionStyle } from './hatch.mjs';
import { HATCH_SCALE, IFCCAD_ID, SCHEMA_ID, drawingNodes } from './ifccad.mjs';
import { bodyOf } from './views.mjs';
import { harmonise, modelLook } from './materials.mjs';
import { classified } from './classes.mjs';
import { bodyNodes, motionOf } from './motion.mjs';
import { surfaceOf } from '../site/surface.js';

export { HATCH_SCALE, IFCCAD_ID, SCHEMA_ID };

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

/** The drawing of a detail: its parts at their places, each line pointing at the library type it shows. */
export function detailDrawing(detail, profiles, text, extra = []) {
  return serialize({
    header: header(`${detail.documentId}:2d`, detail.version, detail.date, { openaecDerivedFrom: { id: detail.documentId, sha256: sha256(text) } }),
    imports: imported(IFCCAD_ID, SCHEMA_ID, detail.documentId),
    schemas: {},
    data: drawingNodes(detail.path, detail.label, { solids: [], profiles, extra }, { scale: detail.scale }),
  });
}

function modelNodes(typePath, name, result, materials, ifc, weighed, motion) {
  const solids = result.body ?? result.solids;
  const root = `${typePath}/3d`;
  const about = (solid) => {
    const material = materials.get(solid.material);
    if (!material) throw new Error(`Unknown material "${solid.material}" in ${typePath}`);
    const look = modelLook(material);
    const render = solid.finish?.render;
    return {
        'openaec::label': `${name} ${solid.id}`,
        'openaec::links': [{ relation: 'depicts', target: typePath }, { relation: 'material', target: material.path }, ...(render ? [{ relation: 'render', target: `/library/nl/render-materials/${render}` }] : [])],
        ...(solid.part ? {
          'bsi::ifc::class': { code: solid.part.ifc, uri: `${IFC_CLASS}${solid.part.ifc}` },
          'openaec::library::part': {
            ...(solid.part.predefinedType ? { predefinedType: solid.part.predefinedType } : {}),
            ...(solid.part.weld ? { weld: { kind: solid.part.weld.kind, throat: tidy(solid.part.weld.throat, 3), legs: solid.part.weld.legs.map((v) => tidy(v, 3)), length: tidy(solid.part.weld.length, 3), unit: 'mm' } } : {}),
          },
        } : {}),
        ...(solid.phase ? { 'openaec::library::phase': solid.phase } : {}),
        'bsi::ifc::presentation::diffuseColor': solid.phase?.demolished ? DEMOLISHED : solid.finish?.colour ?? look.colour,
        'bsi::ifc::presentation::opacity': render ? surfaceOf(solid.material, material, solid.finish).opacity : look.opacity,
    };
  };
  const tree = motion && bodyNodes(root, solids, motion, about);
  const parts = tree ? tree.nodes : solids.map((solid) => {
    const { points, faces } = meshOf(solid);
    return { path: `${root}/${solid.id}`, attributes: { ...about(solid), 'usd::usdgeom::mesh': { faceVertexIndices: faces.flat(), points: points.map((p) => p.map((v) => tidy(v / 1000, 7))) } } };
  });
  return [
    // The type object: an element placed in a model inherits this node, and with it the class and the body.
    { path: typePath, children: { body: root }, attributes: ifc ? { 'bsi::ifc::class': { code: ifc.code, uri: ifc.uri } } : {} },
    { path: root, children: tree ? tree.children : Object.fromEntries(solids.map((s, i) => [s.id, parts[i].path])), attributes: { 'openaec::label': `${name} 3D`, ...(weighed ? { 'openaec::library::quantity': { mass: tidy(quantitiesOf(weighed, result, materials).mass, 3), unit: 'kg' } } : {}) } },
    ...parts,
  ];
}

// Building elements that the library holds as a cross-section; their model is a metre of it.
const BODIES = new Set(['walls', 'floors', 'sheetpiles', 'precast', 'roofs', 'masonry']);

// Above this many characters a document holds only the example size; the page and the API
// client make the other sizes from the parameters, as the download buttons do.
const LIMIT = 500_000;

/** The one size a derived document holds, or undefined when it holds them all. */
export const onlySize = (text) => /"openaecOnly":"([^"]+)"/.exec(text.slice(0, 2000))?.[1];

/**
 * The derived documents of one family; each names the hash of its source. A
 * profile has no 3D: its shape only gets a length in the element that uses it.
 */
export function representations(family, familyDocument, familyText, materials, materialsId, hatches) {
  const { id, dataVersion, timestamp } = familyDocument.header;
  const results = family.types.map((type) => ({ type, result: resolve(family, type.path) }));
  const example = results.find(({ type }) => type.id === family.identity.preview) ?? results[0];
  const derived = (kind, imports, nodesOf) => {
    const nodesFor = ({ type, result }) => nodesOf(type.path, type.name, hatchParts(result, family, materials, hatches), sectionStyle(family, result.values, materials, hatches));
    const one = nodesFor(example);
    const only = results.length > 1 && JSON.stringify(one).length * results.length > LIMIT;
    return serialize({
      header: header(`${id}:${kind}`, dataVersion, timestamp.slice(0, 10), { openaecDerivedFrom: { id, sha256: sha256(familyText) }, ...(only ? { openaecOnly: example.type.id } : {}) }),
      imports,
      schemas: {},
      data: only ? one : results.flatMap((r) => (r === example ? one : nodesFor(r))),
    });
  };
  // The whole is an element of the family's IFC class, where bSDD has that class.
  const ifc = family.classification.find((c) => c.system === 'IFC 4.3' && c.uri?.startsWith(IFC_CLASS));
  const made = { '2d.ifcx': derived('2d', imported(IFCCAD_ID, SCHEMA_ID, id), drawingNodes) };
  const bar = family.identity.category === 'windows' && ifc?.code === 'IfcMember';
  if (bar || BODIES.has(family.identity.category) || results.some(({ result }) => result.profiles.some((p) => p.across))) for (const { result } of results) result.body = bodyOf(result, family);
  if (results.some(({ result }) => result.solids.length || result.body?.length)) {
    const used = [...new Set(results.flatMap(({ result }) => (result.body ?? result.solids).map((s) => materials.get(s.material)?.document ?? materialsId)))].sort();
    made['3d.ifcx'] = derived('3d', imported('ifc', 'usd', SCHEMA_ID, id, ...used), (path, name, result) => modelNodes(path, name, result, materials, ifc, family.identity.category === 'connections' && family, motionOf(family, path, {})));
  }
  return made;
}

export function readMaterials(document) {
  return new Map(document.data.filter((n) => n.attributes['openaec::library::material']).map((n) => {
    const material = n.attributes['openaec::library::material'];
    return [material.id, { path: n.path, document: document.header.id, name: n.attributes['openaec::label'], ...material }];
  }));
}
