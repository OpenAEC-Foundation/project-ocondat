// Writes the drawing standards of the library as IFCX, taken over from Open
// BIM Suite: the hatches of NEN 47 and the same signs in colour, and the Dutch
// drawing standard with its line patterns, pens, line styles, text styles,
// scales and kinds of drawing.
//   node tools/library/import-standards.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';
import { familiesOf } from './src/hatch.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const BASE = '/library/shared/standards';
const text = readFileSync(new URL('tools/library/sources/open-bim-suite/hatches-nl.json', root), 'utf8');
const source = JSON.parse(text);

/** The hatch standards: a name, and the set of the catalogue it draws from. */
export const STANDARDS = [
  { key: 'nen47', names: { nl: 'NEN 47', en: 'NEN 47', de: 'NEN 47', fr: 'NEN 47' }, set: 'nen47' },
  { key: 'openaec', names: { nl: 'NEN 47 in kleur', en: 'NEN 47 in colour', de: 'NEN 47 in Farbe', fr: 'NEN 47 en couleur' }, set: 'openaec' },
];
// Insulation is hatched with crossing lines under 60 degrees. The source draws
// them under 45: here the tile is made as much higher as that takes.
const INSULATION = 1.5 * Math.tan(Math.PI / 3);
for (const hatch of source.hatches.filter((h) => h.sign === 17)) {
  hatch.tile = [1.5, Number(INSULATION.toFixed(6))];
  // In a layer the crossing lines run from face to face.
  hatch.fit = 'thickness';
  hatch.marks = hatch.marks.map((mark) => ({ ...mark, points: mark.points.map(([x, y]) => [x, y === 0 ? 0 : hatch.tile[1]]) }));
}
export const hatches = () => source.hatches;

export function build() {
  const standardPath = (key) => `${BASE}/hatch/${key}`;
  const hatchPath = (h) => `${standardPath(h.set)}/${h.key}`;
  return serialize({
    header: header(`urn:openaec${BASE.replaceAll('/', ':')}:hatches:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [
      {
        path: BASE,
        children: Object.fromEntries(STANDARDS.map((s) => [`hatch-${s.key}`, standardPath(s.key)])),
        attributes: {
          'openaec::label': 'Tekenstandaarden',
          'openaec::library::provenance': {
            source: 'Open BIM Suite, arceringen voor Nederland',
            sourceSha256: sha256(text),
            rights: 'licensed',
            sources: [
              { name: 'Open BIM Suite, crates/bim-library/data/hatches-nl.json', url: 'https://github.com/OpenAEC-Foundation/open-bim-suite', consulted: DATE, use: 'De arceringen' },
              { name: 'INB-Template, arceerpatronen voor tekeningen op schaal 1:50', consulted: DATE, use: 'De oorspronkelijke patronen' },
            ],
            note: 'Een arcering is een tegel met tekens, in millimeters op papier met y naar beneden; de tegel wordt naast elkaar gelegd, geschaald en daarna met de klok mee gedraaid. Arceringen die uit hele lijnen bestaan, hebben ook hun lijnfamilies: evenwijdige lijnen op vaste afstand, met y naar boven. Isolatie (teken 17) is hier onder 60 graden gearceerd; de bron tekent haar onder 45.',
          },
        },
      },
      ...STANDARDS.map((s) => ({
        path: standardPath(s.key),
        children: Object.fromEntries(source.hatches.filter((h) => h.set === s.set).map((h) => [h.key, hatchPath(h)])),
        attributes: { 'openaec::label': s.names.nl, 'openaec::hatchstandard': s },
      })),
      ...source.hatches.map((h) => {
        const families = familiesOf(h);
        return {
          path: hatchPath(h),
          attributes: {
            'openaec::label': h.names.nl,
            'openaec::library::hatch': {
              key: h.key, set: h.set, sign: h.sign, names: h.names, tile: h.tile, angle: h.angle, scale: h.scale,
              ...(h.fill ? { fill: h.fill } : {}),
              marks: h.marks.map((m) => ({ kind: m.kind, points: m.points, ...(m.width !== undefined ? { width: m.width } : {}), colour: m.colour })),
              ...(families ? { families } : {}),
              ...(h.fit ? { fit: h.fit } : {}),
            },
          },
        };
      }),
    ],
  });
}

const drawingText = readFileSync(new URL('tools/library/sources/open-bim-suite/drawing-standard-nl.json', root), 'utf8');
// What each attribute of the source holds, and the folder its nodes go in.
const PARTS = {
  'openaec::drawing::linestyle': ['line-pattern', 'Lijnpatronen'],
  'openaec::drawing::pen': ['pen', 'Pendiktes'],
  'openaec::drawing::line': ['line-style', 'Lijnstijlen'],
  'openaec::drawing::textstyle': ['text-style', 'Tekststijlen'],
  'openaec::drawing::kind': ['kind', 'Soorten tekeningen'],
};

/** The drawing standard, with readable paths; the settings keep the form Open BIM Suite gives them. */
export function buildDrawing() {
  const nodes = JSON.parse(drawingText).data;
  const of = (attribute) => nodes.filter((n) => n.attributes[attribute]).map((n) => n.attributes[attribute]);
  const [standard] = of('openaec::drawing::standard');
  const home = `${BASE}/drawing/${standard.key}`;
  const groups = Object.entries(PARTS).map(([attribute, [folder, label]]) => ({
    attribute, label, path: `${home}/${folder}`, items: of(attribute).map((value) => ({ value, path: `${home}/${folder}/${value.key.replaceAll('.', '-')}` })),
  }));
  return serialize({
    header: header(`urn:openaec${BASE.replaceAll('/', ':')}:drawing:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [
      {
        path: home,
        children: Object.fromEntries(groups.map((g) => [g.path.split('/').pop(), g.path])),
        attributes: {
          'openaec::label': `Tekenstandaard ${standard.names.nl}`,
          'openaec::drawing::standard': standard,
          'openaec::library::provenance': {
            source: 'Open BIM Suite, tekenstandaard Nederland',
            sourceSha256: sha256(drawingText),
            rights: 'licensed',
            sources: [{ name: 'Open BIM Suite, crates/bim-library/src/drawing.rs (Standard::netherlands)', url: 'https://github.com/OpenAEC-Foundation/open-bim-suite', consulted: DATE, use: 'De hele standaard' }],
            note: 'Lijnpatronen: de vijftien basislijnen van ISO 128-2, streep en tussenruimte als veelvoud van de lijndikte. Lijndiktes en teksthoogten: de ISO-reeks, in millimeters op papier. Lijnstijlen en de schalen van soorten tekeningen zonder voorbeeld in het INB-Template zijn een voorstel. Maatvoeringsstijlen en lagen staan er niet in.',
          },
        },
      },
      ...groups.flatMap((g) => [
        { path: g.path, children: Object.fromEntries(g.items.map((i) => [i.path.split('/').pop(), i.path])), attributes: { 'openaec::label': g.label } },
        ...g.items.map((i) => ({ path: i.path, attributes: { 'openaec::label': i.value.names.nl, [g.attribute]: i.value } })),
      ]),
    ],
  });
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-standards.mjs')) {
  const url = new URL('library/shared/standards/hatches.ifcx', root);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, build());
  writeFileSync(new URL('library/shared/standards/drawing.ifcx', root), buildDrawing());
  console.log(`${source.hatches.length} hatches in ${STANDARDS.length} standards, and the drawing standard`);
}
