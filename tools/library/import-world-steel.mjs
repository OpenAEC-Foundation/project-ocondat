// Makes one family per foreign steel series, from the tables of the Open PDF
// Studio library. The European series are not taken: they come from
// import-steel.mjs, with more sizes.
//   node tools/library/import-world-steel.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const SOURCE = JSON.parse(readFileSync(new URL('./sources/open-pdf-studio/library.json', import.meta.url), 'utf8'));
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const size = (name, symbol, nl, en, ifc, minimum = 0.1) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum, ifc, names: T(nl, en) });
const P = {
  h: size('h', 'h', 'Hoogte', 'Depth', 'OverallDepth'), b: size('b', 'b', 'Breedte', 'Width', 'OverallWidth'),
  tw: size('tw', 't_w', 'Lijfdikte', 'Web thickness', 'WebThickness'), tf: size('tf', 't_f', 'Flensdikte', 'Flange thickness', 'FlangeThickness'),
  r: size('r', 'r', 'Afronding', 'Fillet radius', 'FilletRadius', 0), t: size('t', 't', 'Dikte', 'Thickness', 'Thickness'),
};
const I = (ifc, node) => ({ ifc, node, inputs: { h: 'h', b: 'b', tw: 'tw', tf: 'tf', r: 'r', r2: '0', slope: '0' } });
const SHAPES = {
  i: I('IfcIShapeProfileDef', 'iShape@1'), u: I('IfcUShapeProfileDef', 'uShape@1'),
  angle: { ifc: 'IfcLShapeProfileDef', node: 'lShape@1', inputs: { h: 'h', b: 'b', t: 't', r: '0', r2: '0' }, note: 'De afrondingen staan niet in de bron en zijn niet getekend.' },
  // Without radii in the source: the usual ones, twice and once the thickness.
  box: { ifc: 'IfcRectangleHollowProfileDef', node: 'rectangleHollow@1', inputs: { h: 'h', b: 'b', t: 't', ro: '2*t', ri: 't' }, note: 'De afrondingen staan niet in de bron; aangehouden is 2t buiten en t binnen.' },
};
// Collection: country, its adjectives, and the series whose real flanges slope.
const COUNTRIES = {
  'aisc-steel-shapes': ['us', 'US', 'Amerikaans', 'American', 'AISC', ['s-shapes', 'c-channels']],
  'uk-steel-sections': ['uk', 'GB', 'Brits', 'British', '', []],
  'au-steel-sections': ['au', 'AU', 'Australisch', 'Australian', 'AS/NZS 3679', []],
  'br-steel-shapes': ['br', 'BR', 'Braziliaans', 'Brazilian', '', []],
  'gb-steel-shapes': ['cn', 'CN', 'Chinees', 'Chinese', 'GB/T', ['i-beams']],
  'gost-steel-shapes': ['ru', 'RU', 'Russisch', 'Russian', 'GOST', ['i-beams', 'channels']],
  'is-steel-shapes': ['in', 'IN', 'Indiaas', 'Indian', 'IS 808', ['ismb', 'ishb', 'ismc']],
  'jis-steel-shapes': ['jp', 'JP', 'Japans', 'Japanese', 'JIS G 3192', ['channels']],
  'ks-steel-shapes': ['kr', 'KR', 'Koreaans', 'Korean', 'KS D 3502', []],
};
const KINDS = { i: ['I- of H-profiel', 'I- or H-section'], u: ['U-profiel', 'channel'], angle: ['hoekprofiel', 'angle'], box: ['koker', 'hollow section'] };
const slug = (name) => name.toLowerCase().replace(/\[/g, 'u').replace(/[.,]/g, 'p').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const FAMILIES = SOURCE.collections.filter((c) => COUNTRIES[c.id]).flatMap((c) => {
  const [code, region, nl, en, standard, sloped] = COUNTRIES[c.id];
  return c.steel.map(({ id: key, name, shape, columns, sizes, preview }) => {
    const { ifc, node, inputs, note } = SHAPES[shape];
    const id = `${code}-${key}`;
    const plain = (text) => text.replace(' — ', ', ').replace(/\s*\((AISC|GOST \d+|GB\/T \d+)\)$/, '').replace(/-profielen/, '-profiel').replace('-liggers', '-ligger').replace('-kolommen', '-kolom').replace('-balken', '-ligger').replace('-kokers', '-koker');
    return {
      id, region, node, inputs, ifc, path: `/library/shared/profiles-world/${id}`, preview: slug(preview),
      parameters: columns.slice(1).map((k) => P[k]),
      name: [`${plain(name.nl)}, ${region}`, `${plain(name.en)}, ${region}`],
      text: [`${nl}${shape === 'box' ? 'e' : ''} ${KINDS[shape][0]}${standard ? `, ${standard}` : ''}.`, `${en} ${KINDS[shape][1]}${standard ? `, ${standard}` : ''}.`],
      note: ['Een keuze uit de reeks, geen volledige tabel. Maten in millimeters, afgerond zoals in de bron.', note, sloped.includes(key) ? 'De flenzen lopen in werkelijkheid schuin; hier zijn zij evenwijdig getekend met de gemiddelde dikte.' : ''].filter(Boolean).join(' '),
      types: sizes.map(([label, ...values]) => ({
        id: slug(label), name: label.replace(/^\[ /, 'U '),
        aliases: [...new Set([label, label.replaceAll(' ', ''), label.replace(/(\d)x(?=\d)/g, '$1×'), `${region} ${label}`])].filter((a) => a !== label.replace(/^\[ /, 'U ')),
        values: Object.fromEntries(columns.slice(1).map((k, i) => [k, values[i]])),
      })),
    };
  });
});

const IFC_DOCS = 'https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/';
const documentOf = (f) => serialize({
  header: header(`urn:openaec${f.path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
  imports: [{ uri: SCHEMA_ID }],
  schemas: {},
  data: [{
    path: f.path,
    children: Object.fromEntries(f.types.map((t) => [t.id, `${f.path}/types/${t.id}`])),
    attributes: {
      'openaec::label': f.name[0],
      'openaec::library::family': { id: f.id, version: VERSION, status: 'proof', category: 'worldprofiles', region: f.region, license: 'CC-BY-4.0', licenseStatus: 'final', material: 'steel', preview: f.preview },
      'openaec::library::names': T(...f.name),
      'openaec::library::descriptions': T(...f.text),
      'openaec::library::classification': [
        { system: 'IFC 4.3', code: f.ifc, uri: `${IFC_DOCS}${f.ifc}.htm`, reason: 'bSDD bevat geen profieldefinities.' },
        { system: 'NL-SfB 2005', reason: 'Een profiel is geen bouwdeel; de code hoort bij het element dat het gebruikt.' },
      ],
      'openaec::library::provenance': { source: SOURCE.source, rights: 'own', sources: [{ name: SOURCE.source, url: SOURCE.url, consulted: SOURCE.consulted, use: 'De namen en maten' }], note: f.note },
      'openaec::parametric::parameters': f.parameters,
      'openaec::parametric::formulas': [],
      'openaec::parametric::constraints': [],
      'openaec::nodes': { version: '0.1', nodes: [{ id: 'section', type: f.node, inputs: Object.entries(f.inputs).map(([name, expression]) => ({ name, expression })) }] },
    },
  }, ...f.types.map((t) => ({
    path: `${f.path}/types/${t.id}`,
    attributes: { 'openaec::label': t.name, 'openaec::library::type': { id: t.id, family: f.path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) } },
  }))],
});

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-world-steel.mjs')) {
  for (const f of FAMILIES) {
    const url = new URL(`${f.path.slice(1)}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, documentOf(f));
  }
  updateCollection(new URL('library/nl/library.ifcx', root), { owned: (path) => path.startsWith('/library/shared/profiles-world/'), families: FAMILIES.map((f) => ({ family: f.path, version: VERSION })), edition: '2026.52', date: DATE });
  console.log(`${FAMILIES.length} families, ${FAMILIES.reduce((n, f) => n + f.types.length, 0)} sizes`);
}
