// Takes over the INB-Template library: materials, single-layer wall and floor
// types, rectangular and round profiles and reinforcing bar diameters.
//   python tools/library/export-inb.py <INB-Template>/02_scripts/Base_Library.ods inb.json
//   node tools/library/import-inb.mjs inb.json
// The content is published here under CC BY 4.0, like the rest of the library.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const [input] = process.argv.slice(2);
if (!input) throw new Error('Usage: import-inb.mjs <inb.json>');
const { sha256: sourceSha256, sheets } = JSON.parse(readFileSync(input, 'utf8'));
const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const SOURCE = 'INB-Template, Base_Library.ods';
const LICENCE = { license: 'CC-BY-4.0', licenseStatus: 'final' };
const IFC = (code) => `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}`;
const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const english = JSON.parse(readFileSync(new URL('./sources/material-names-en.json', import.meta.url), 'utf8'));
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const slug = (text) => String(text).toLowerCase().replace(/[.,]/g, 'p').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const write = (file, text) => {
  const url = new URL(`library/${file}`, root);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, text);
};
const provenance = (note) => ({ source: SOURCE, sourceSha256, rights: 'licensed', note });

// --- materials
/**
 * What the library sets differently from the source. In drawings sand-lime brick is the lighter grey and
 * precast concrete the darker one; the source has them the other way round.
 */
const [LIGHT, DARK] = [[0.502, 0.502, 0.502], [0.318, 0.318, 0.318]];
const OWN = {
  kalkzandsteen: { colour: LIGHT }, 'kalkzandsteen-cs12': { colour: LIGHT }, 'beton-prefab': { colour: DARK },
  'hout-plaatmateriaal-multiplex': { pattern: 'NEN47_14a_triplex' }, gips: { pattern: 'NEN47_16_bekledingsplaat' },
};
const seen = new Set();
const materials = sheets.materials.filter((m) => {
  const id = slug(m.IfcElementType);
  if (seen.has(id)) return false;
  seen.add(id);
  return true;
}).map((m) => {
  const [r, g, b] = String(m.RGB).split(',').map((v) => Number(v.trim()) / 255);
  const name = [m.MaterialNameBase, m.MaterialType, m.MaterialGrade].filter(Boolean).join(' ').replaceAll('_', ' ');
  return {
    id: slug(m.IfcElementType),
    source: m.IfcElementType,
    name,
    material: {
      id: slug(m.IfcElementType),
      category: m.Category,
      base: m.MaterialNameBase,
      ...(m.MaterialType ? { type: String(m.MaterialType) } : {}),
      ...(m.MaterialGrade ? { grade: String(m.MaterialGrade) } : {}),
      ...(m.BasePattern ? { pattern: m.BasePattern } : {}),
      ...(m.WikiDataLink ? { wikidata: m.WikiDataLink } : {}),
      colour: [r, g, b].map((v) => Math.round(v * 1000) / 1000),
      opacity: 1 - (Number(m.Transparancy) || 0) / 100,
      ...OWN[slug(m.IfcElementType)],
    },
  };
});
const materialId = new Map(materials.map((m) => [m.source, m.id]));
const MATERIALS_DOC = 'urn:openaec:library:nl:materials:1.0.0';
write('nl/materials/materials.ifcx', serialize({
  header: header(MATERIALS_DOC, VERSION, DATE),
  imports: [{ uri: SCHEMA_ID }],
  schemas: {},
  data: [
    {
      path: '/library/nl/materials',
      children: Object.fromEntries(materials.map((m) => [m.id, `/library/nl/materials/${m.id}`])),
      attributes: { 'openaec::label': 'Materialen', 'openaec::library::provenance': provenance('Materialen met categorie, kleur en arcering.') },
    },
    ...materials.map((m) => ({
      path: `/library/nl/materials/${m.id}`,
      attributes: { 'openaec::label': m.name, 'openaec::library::names': [{ language: 'nl', text: m.name }, ...(english[m.name] ? [{ language: 'en', text: english[m.name] }] : [])], 'openaec::library::material': m.material },
    })),
  ],
}));

// --- families
const size = (name, symbol, nl, en, ifc, minimum = 0.1) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum, ifc, names: T(nl, en) });
const materialParameter = { name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: materials.map((m) => m.id), ifc: 'Material', names: T('Materiaal', 'Material') };

function family({ preview, path, id, name, text, category, region, ifc, nlsfb, parameters, node, inputs, types, note, material }) {
  const docId = `urn:openaec${path.replaceAll('/', ':')}:${VERSION}`;
  const ids = new Set();
  const typeNodes = types.map((t) => {
    if (ids.has(t.id)) throw new Error(`${id}: two types are called ${t.id}`);
    ids.add(t.id);
    return {
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': {
          id: t.id, family: path, status: 'active', aliases: t.aliases ?? [],
          values: Object.entries(t.values).map(([parameter, value]) => (typeof value === 'number' ? { parameter, number: value } : { parameter, text: value })),
        },
      },
    };
  });
  write(`${path.replace('/library/', '')}/family.ifcx`, serialize({
    header: header(docId, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }, ...(parameters.some((p) => p.name === 'material') ? [{ uri: MATERIALS_DOC }] : [])],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(typeNodes.map((t) => [t.attributes['openaec::library::type'].id, t.path])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id, version: VERSION, status: 'proof', category, region, ...LICENCE, ...(material ? { material } : {}), ...(preview ? { preview } : {}) },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [ifc, nlsfb],
        'openaec::library::provenance': provenance(note),
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': [],
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes: [{ id: 'section', type: node, inputs: Object.entries(inputs).map(([n, expression]) => ({ name: n, expression })) }] },
      },
    }, ...typeNodes],
  }));
  return { family: path, version: VERSION };
}

const layerType = (row) => ({
  id: slug(row.Name),
  name: row.Description.replace(/ D (\d+) mm$/, ', $1 mm'),
  aliases: [row.Name],
  values: { d: row.Thickness, material: materialId.get(row.Material) },
});
const layerNote = 'Doorsnede over 1 m lengte. Het type bepaalt dikte en materiaal.';
const thickness = size('d', 'd', 'Dikte', 'Thickness', 'LayerThickness');
const ruleNlsfb = { system: 'NL-SfB 2005', reason: 'Hangt af van de toepassing: constructief of niet, buiten of binnen.' };

const listed = [
  family({
    path: '/library/nl/21-wanden/wand', id: 'nl-wand', preview: 'isolatie-pir-110', category: 'walls', region: 'NL',
    name: ['Wand', 'Wall'], text: ['Wand van één laag; dikte en materiaal per type.', 'Single-layer wall; thickness and material per type.'],
    ifc: { system: 'IFC 4.3', code: 'IfcWall', uri: IFC('IfcWall') }, nlsfb: ruleNlsfb,
    parameters: [thickness, materialParameter], node: 'rectangle@1', inputs: { b: '1000', h: 'd' },
    types: sheets.walls_single_layer.map(layerType), note: layerNote,
  }),
  family({
    path: '/library/nl/23-vloeren/vloer', id: 'nl-vloer', category: 'floors', region: 'NL',
    name: ['Vloer', 'Floor'], text: ['Vloer van één laag; dikte en materiaal per type.', 'Single-layer floor; thickness and material per type.'],
    ifc: { system: 'IFC 4.3', code: 'IfcSlab', uri: IFC('IfcSlab') }, nlsfb: ruleNlsfb,
    parameters: [thickness, materialParameter], node: 'rectangle@1', inputs: { b: '1000', h: 'd' },
    types: sheets.floors_single_layer.map(layerType), note: layerNote,
  }),
  family({
    path: '/library/shared/profiles/rechthoek', id: 'rechthoek', category: 'profiles', region: 'shared',
    name: ['Rechthoek', 'Rectangle'], text: ['Rechthoekige doorsnede, zoals houten balken en betonkolommen.', 'Rectangular section, such as timber joists and concrete columns.'],
    ifc: { system: 'IFC 4.3', code: 'IfcRectangleProfileDef', uri: `${IFC_DOCS}IfcRectangleProfileDef.htm`, reason: 'bSDD bevat geen profieldefinities.' },
    nlsfb: { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
    parameters: [size('b', 'b', 'Breedte', 'Width', 'XDim'), size('h', 'h', 'Hoogte', 'Depth', 'YDim')], node: 'rectangle@1', inputs: { b: 'b', h: 'h' },
    types: sheets.profiles_rect.map((r) => ({ id: slug(r.Name), name: r.Name, values: { b: r.Width, h: r.Height } })),
    note: 'Voorvoegsels uit de bron: HB houten balk, SLS Noord-Amerikaans constructiehout, BB betonbalk, GEN generiek. Het materiaal hoort bij het element.',
  }),
  family({
    path: '/library/shared/profiles/cirkel', id: 'cirkel', category: 'profiles', region: 'shared',
    name: ['Rond', 'Round'], text: ['Massieve ronde doorsnede (cirkel), zoals een betonkolom.', 'Solid circular section, such as a concrete column.'],
    ifc: { system: 'IFC 4.3', code: 'IfcCircleProfileDef', uri: `${IFC_DOCS}IfcCircleProfileDef.htm`, reason: 'bSDD bevat geen profieldefinities.' },
    nlsfb: { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
    parameters: [size('d', 'd', 'Diameter', 'Diameter', 'Radius × 2')], node: 'circle@1', inputs: { d: 'd' },
    types: sheets.profiles_round.map((r) => ({ id: slug(r.Name), name: r.Name, values: { d: 2 * r.Radius } })),
  }),
  family({
    path: '/library/nl/24-wapening/wapeningsstaaf', id: 'wapeningsstaaf', category: 'reinforcement', region: 'NL', material: 'steel',
    name: ['Wapeningsstaaf', 'Reinforcing bar'], text: ['Betonstaal, rond; diameter per type.', 'Reinforcing steel bar; diameter per type.'],
    ifc: { system: 'IFC 4.3', code: 'IfcReinforcingBar', uri: IFC('IfcReinforcingBar') },
    nlsfb: { system: 'NL-SfB 2005', reason: 'Wapening hoort bij het betonelement waarin zij ligt.' },
    parameters: [size('d', 'd', 'Diameter', 'Nominal diameter', 'NominalDiameter')], node: 'circle@1', inputs: { d: 'd' },
    types: sheets.IfcRebar.map((r) => ({ id: `d${slug(r.Diameter)}`, name: `Ø ${r.Diameter}`, aliases: [`Ø${r.Diameter}`, `rond ${r.Diameter}`], values: { d: Number(r.Diameter) } })),
  }),
];

updateCollection(new URL('library/nl/library.ifcx', root), {
  owned: (path) => listed.some((f) => f.family === path),
  families: listed,
  materials: [MATERIALS_DOC],
  edition: '2026.52',
  date: DATE,
});
console.log(`${materials.length} materials, ${listed.length} families`);
