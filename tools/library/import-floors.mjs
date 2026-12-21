// Takes over the cross-sections of precast floors from Open PDF Studio: hollow
// core slabs and insulated floor slabs. Each size keeps its own fixed shape;
// these are not parametric.
//   node tools/library/import-floors.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';
import { familiesOf } from './src/hatch.mjs';
import { hatches } from './import-standards.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const source = JSON.parse(readFileSync(new URL('tools/library/sources/open-pdf-studio/floors.json', root), 'utf8'));
const round = (v) => Number(v.toFixed(3)) + 0;
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const FAMILIES = {
  kanaalplaatvloer: { prefix: 'Kanaalplaat', name: ['Kanaalplaatvloer', 'Hollow core slab'], text: ['Voorgespannen betonplaat met holle kanalen; standaardplaat en pasplaat per dikte.', 'Prestressed concrete slab with hollow cores; standard and make-up slab per depth.'] },
  isolatieplaatvloer: { prefix: 'Isolatieplaat', name: ['Isolatieplaatvloer', 'Insulated hollow core slab'], text: ['Kanaalplaat met isolatie aan de onderzijde, voor de begane grond.', 'Hollow core slab with insulation underneath, for ground floors.'] },
  'ps-isolatievloer': { prefix: 'PS-isolatie', name: ['PS-isolatievloer', 'EPS insulated rib floor'], text: ['Ribbenvloer met isolatie van geëxpandeerd polystyreen, voor de begane grond.', 'Rib floor with expanded polystyrene insulation, for ground floors.'] },
};
const MATERIAL = { c: 'concrete', i: 'insulation' };
// The hatch of a cut through each material: precast concrete and insulation of NEN 47.
const HATCH = Object.fromEntries(Object.entries({ concrete: 'nen47-6', insulation: 'nen47-17' })
  .map(([material, key]) => [material, { key, families: familiesOf(hatches().find((h) => h.key === key)) }]));

const signed = (loop) => loop.reduce((sum, [x, y], i) => {
  const [nx, ny] = loop[(i + 1) % loop.length];
  return sum + (x * ny - nx * y) / 2;
}, 0);
function inside([px, py], loop) {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i, i += 1) {
    const [[xi, yi], [xj, yj]] = [loop[i], loop[j]];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** One size: regions of concrete and insulation with their holes, and loose lines; centred, y up. */
export function shapeOf({ w, h, paths }) {
  const point = (p, i) => [round(p[i] - w / 2), round(h / 2 - p[i + 1])];
  const read = paths.map(({ c, m, p }) => ({ closed: Boolean(c), material: MATERIAL[m], points: Array.from({ length: p.length / 2 }, (_, i) => point(p, 2 * i)) }));
  // Some sizes are stored as loose pieces. Pieces that meet end to end are
  // joined; a chain that closes is an outline of the material of its pieces.
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6;
  const pieces = read.filter((l) => !l.closed);
  const chains = [];
  while (pieces.length) {
    const chain = pieces.shift();
    for (let grown = true; grown;) {
      grown = false;
      const at = pieces.findIndex((l) => near(l.points[0], chain.points.at(-1)) || near(l.points.at(-1), chain.points.at(-1)));
      if (at >= 0) {
        const [next] = pieces.splice(at, 1);
        const points = near(next.points[0], chain.points.at(-1)) ? next.points : [...next.points].reverse();
        chain.points.push(...points.slice(1));
        chain.material ??= next.material;
        grown = true;
      }
    }
    chains.push(chain);
  }
  const loops = [...read.filter((l) => l.closed), ...chains].map((l) => {
    const closing = l.points.length > 3 && near(l.points[0], l.points.at(-1));
    return { closed: l.closed || closing, material: l.material, points: closing ? l.points.slice(0, -1) : l.points };
  });
  const regions = [];
  for (const material of Object.values(MATERIAL)) {
    const mine = loops.filter((l) => l.closed && l.material === material && l.points.length > 2 && Math.abs(signed(l.points)) > 1e-6)
      .sort((a, b) => Math.abs(signed(b.points)) - Math.abs(signed(a.points)));
    const made = [];
    for (const { points } of mine) {
      // A loop inside the outline of a region, and outside its holes, is a hole of it.
      const host = made.find((r) => inside(points[0], r.loops[0]) && !r.loops.slice(1).some((hole) => inside(points[0], hole)));
      const outer = !host;
      const turned = (signed(points) > 0) === outer ? points : [...points].reverse();
      if (host) host.loops.push(turned); else made.push({ material, hatch: HATCH[material], loops: [turned] });
    }
    regions.push(...made);
  }
  const lines = loops.filter((l) => !l.material || !l.closed || l.points.length < 3)
    .map((l) => (l.closed ? [...l.points, l.points[0]] : l.points));
  return { regions, ...(lines.length ? { lines } : {}) };
}

const size = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en) });

// The generic hollow core slab. Its sizes are measured from the sections of the
// source and rounded to whole millimetres: width and number of the cores, their
// height, the concrete under them and their distance centre to centre.
const GENERIC = [
  { h: 150, n: 11, bk: 65, hk: 80, eo: 35, s: 100 },
  { h: 200, n: 7, bk: 117, hk: 129, eo: 36, s: 157 },
  { h: 260, n: 7, bk: 117, hk: 180, eo: 45, s: 157 },
  { h: 320, n: 5, bk: 166, hk: 237, eo: 43, s: 221 },
  { h: 400, n: 5, bk: 166, hk: 317, eo: 43, s: 221 },
  { h: 500, n: 5, bk: 164, hk: 417, eo: 43, s: 221 },
];

export function buildGeneric() {
  const path = '/library/nl/23-vloeren/kanaalplaatvloer';
  const size = (name, symbol, nl, en, extra = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'type', minimum: 1, ...extra, names: T(nl, en) });
  const parameters = [
    size('b', 'b', 'Breedte', 'Width', { minimum: 100 }),
    size('h', 'h', 'Dikte', 'Depth', { minimum: 50 }),
    { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'type', minimum: 1, maximum: 30, names: T('Aantal kanalen', 'Number of cores') },
    size('bk', 'b_k', 'Breedte kanaal', 'Core width'),
    size('hk', 'h_k', 'Hoogte kanaal', 'Core height'),
    size('eo', 'e_o', 'Beton onder het kanaal', 'Concrete below the core'),
    size('s', 's', 'Afstand kanalen, hart op hart', 'Core spacing, centre to centre'),
    { name: 'eb', symbol: 'e_b', kind: 'length', unit: 'mm', role: 'computed', names: T('Beton boven het kanaal', 'Concrete above the core') },
  ];
  const types = GENERIC.map((g) => ({ id: `kp-${g.h}`, name: `Kanaalplaat ${g.h}`, aliases: [`KPV ${g.h}`, `kanaalplaatvloer ${g.h}`], values: { b: 1196, ...g } }));
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': 'Kanaalplaatvloer',
        'openaec::library::family': { id: 'nl-kanaalplaatvloer', version: VERSION, status: 'proof', category: 'floors', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 300 },
        'openaec::library::names': T('Kanaalplaatvloer', 'Hollow core slab'),
        'openaec::library::descriptions': T('Voorgespannen betonplaat met holle kanalen, generiek: breedte, dikte en kanalen zijn in te stellen.', 'Prestressed concrete slab with hollow cores, generic: width, depth and cores can be set.'),
        'openaec::library::classification': [
          { system: 'IFC 4.3', code: 'IfcSlab', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcSlab' },
          { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de vloer in het gebouw.' },
        ],
        'openaec::library::provenance': {
          source: 'OpenAEC Library, generieke kanaalplaat',
          sourceSha256: source.sha256,
          rights: 'own',
          sources: [{ name: `Open PDF Studio (uitgave ${source.commit}), js/symbols/data/vbi-vloeren.js`, url: source.url, consulted: source.consulted, use: 'Gemeten: aantal, breedte, hoogte en plaats van de kanalen per dikte' }],
          note: 'Generieke doorsnede: een rechthoek met kanalen met ronde uiteinden. De maten per dikte zijn gemeten aan doorsneden van een leverancier en afgerond op hele millimeters; de randprofilering en de voegen zijn weggelaten. Voor een pasplaat pas je de breedte en het aantal kanalen aan.',
        },
        'openaec::library::sectionHatch': HATCH.concrete,
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': [{ parameter: 'eb', expression: 'h - eo - hk' }],
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes: [{ id: 'doorsnede', type: 'hollowCore@1', inputs: ['b', 'h', 'n', 'bk', 'hk', 'eo', 's'].map((name) => ({ name, expression: name })) }] },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
      },
    }))],
  });
  return { path, document };
}

export function build() {
  // The hollow core slab is generic; the insulated floors keep the fixed sections of the source.
  return [buildGeneric(), ...source.families.filter((f) => f.id !== 'kanaalplaatvloer').map((f) => {
    const { prefix, name, text } = FAMILIES[f.id];
    const path = `/library/nl/23-vloeren/${f.id}`;
    const types = f.variants.map((v) => ({ id: slug(v.label), name: `${prefix} ${v.label}`, aliases: [v.label], values: { b: v.w, h: v.h }, shape: shapeOf(v) }));
    const document = serialize({
      header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
      imports: [{ uri: SCHEMA_ID }],
      schemas: {},
      data: [{
        path,
        children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
        attributes: {
          'openaec::label': name[0],
          'openaec::library::family': { id: `nl-${f.id}`, version: VERSION, status: 'proof', category: 'floors', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod: 350 },
          'openaec::library::names': T(...name),
          'openaec::library::descriptions': T(...text),
          'openaec::library::classification': [
            { system: 'IFC 4.3', code: 'IfcSlab', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcSlab' },
            { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de vloer in het gebouw.' },
          ],
          'openaec::library::provenance': {
            source: 'Open PDF Studio, doorsneden van vloeren',
            sourceSha256: source.sha256,
            rights: 'unknown',
            sources: [{ name: `Open PDF Studio (uitgave ${source.commit}), js/symbols/data/vbi-vloeren.js`, url: source.url, consulted: source.consulted, use: 'De doorsneden' }],
            note: 'Open PDF Studio heeft deze doorsneden omgezet uit de DXF-bibliotheek van een vloerenleverancier. Elke maat heeft een vaste vorm; de familie is niet parametrisch. Waar de bron geen materiaal bij een omtrek geeft, staat die als losse lijn in de tekening.',
          },
          'openaec::parametric::parameters': [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Depth')],
          'openaec::parametric::formulas': [],
          'openaec::parametric::constraints': [],
          'openaec::nodes': { version: '0.1', nodes: [{ id: 'doorsnede', type: 'typeShape@1', inputs: [] }] },
        },
      }, ...types.map((t) => ({
        path: `${path}/types/${t.id}`,
        attributes: {
          'openaec::label': t.name,
          'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
          'openaec::library::shape': t.shape,
        },
      }))],
    });
    return { path, document };
  })];
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-floors.mjs')) {
  const made = build();
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(made.map((f) => f.path).join('\n'));
}
