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
// Insulation is hatched with one zigzag under 60 degrees over its thickness. The
// source draws crossing lines under 45: here the tile is as much higher as that takes.
const INSULATION = 1.5 * Math.tan(Math.PI / 3);
for (const hatch of source.hatches.filter((h) => h.sign === 17)) {
  hatch.tile = [1.5, Number(INSULATION.toFixed(6))];
  // In a layer the lines run from face to face.
  hatch.fit = 'thickness';
  hatch.marks = hatch.marks.map((mark) => ({ ...mark, points: mark.points.map(([x, y]) => [x, y === 0 ? 0 : hatch.tile[1]]) }));
  hatch.families = familiesOf(hatch);
  const [w, h] = hatch.tile;
  hatch.tile = [2 * w, h];
  hatch.marks = [[[0, h], [w, 0]], [[w, 0], [2 * w, h]]].map((points) => ({ ...hatch.marks[0], points }));
}
// The source draws its line hatches so close together that they turn grey in print.
// Those with a small tile are drawn wider apart here, with lines as thin as they were.
const WIDER = 1.75;
// Brickwork is coarser still: its pairs of lines lie 6 mm apart, whatever the size of its tile.
const BRICK = 8.4;
for (const hatch of source.hatches.filter((h) => h.sign <= 22 && ![10, 11, 17, 20].includes(h.sign) && !(h.set === 'openaec' && [6].includes(h.sign)) && Math.max(...h.tile) < 6 || [1, 4].includes(h.sign))) {
  const wider = hatch.sign === 1 ? BRICK / (hatch.tile[0] * hatch.scale[0]) : WIDER;
  hatch.scale = hatch.scale.map((v) => Number((v * wider).toFixed(6)));
  hatch.marks = hatch.marks.map((m) => (m.width ? { ...m, width: Number((m.width / wider).toFixed(4)) } : m));
}
// A finish fills its own thickness, just like insulation.
for (const hatch of source.hatches.filter((h) => [10, 11].includes(h.sign))) hatch.fit = 'thickness';
// Wood cut lengthwise has lines along the grain; a board has lines square to its faces.
for (const hatch of source.hatches.filter((h) => [14, 16].includes(h.sign))) hatch.fit = hatch.sign === 14 ? 'along' : 'across';
// Gravel, water and glass are drawn anew: the source has one black disc for
// gravel, and lines that do not look like water or glass.
const line = (points, width = 0.18, colour = [0, 0, 0]) => ({ kind: 'line', points, width, colour });
const tidy = (v) => Number(v.toFixed(3));
/** A pebble: a closed line round a centre, a little uneven. */
const pebble = ([x, y, a, b, turn, uneven]) => line(Array.from({ length: 21 }, (_, i) => {
  const t = (i % 20) * (Math.PI / 10);
  const r = 1 + uneven * Math.cos(3 * t + x) + (uneven / 2) * Math.sin(2 * t + y);
  const [u, v] = [a * r * Math.cos(t), b * r * Math.sin(t)];
  return [tidy(x + u * Math.cos(turn) - v * Math.sin(turn)), tidy(y + u * Math.sin(turn) + v * Math.cos(turn))];
}));
const PEBBLES = [[2.3, 2, 1.7, 1.2, 0.3, 0.07], [6.3, 1.9, 1.5, 1.1, -0.5, 0.08], [9.9, 2.4, 1.3, 1.6, 0.2, 0.06], [4.2, 4.9, 1.6, 1.1, 0.1, 0.08], [7.9, 5.3, 1.6, 1.3, 0.7, 0.07], [1.5, 6.1, 0.95, 1.3, 0.1, 0.07], [10.7, 6.6, 0.95, 1.3, -0.3, 0.07], [4.3, 8.1, 1.7, 1.3, -0.4, 0.07], [8, 9, 1.5, 1.2, 0.3, 0.08], [1.7, 10, 1.2, 1.1, 0.5, 0.06], [5.2, 10.9, 1.2, 0.75, 0.2, 0.05], [10.7, 10.2, 0.95, 1.2, 0, 0.07], [4.3, 2.9, 0.45, 0.4, 0, 0.05], [6.1, 6.6, 0.45, 0.4, 0, 0.05], [2.6, 7.7, 0.4, 0.4, 0, 0.05], [9.5, 7.3, 0.4, 0.35, 0, 0.05]];
const BLUE = [45, 110, 150];
/** A run of waves on one height; full waves, so that it closes with the next tile. */
const wave = (y, from, to, width, shift = 0) => line(Array.from({ length: Math.round((to - from) * 4) + 1 }, (_, i) => { const x = from + i / 4; return [x, tidy(y - 0.42 * Math.sin((x + shift) * (Math.PI / 2)))]; }), width, BLUE);
const DRAWN = {
  27: { tile: [12, 12], marks: PEBBLES.map(pebble) },
  28: { tile: [16, 9], marks: [wave(1.5, 0, 16, 0.28), wave(3.8, 1, 9, 0.2, 1), wave(3.8, 11, 14, 0.2, 1), wave(6, 4, 7, 0.2), wave(6, 9, 16, 0.2), wave(7.9, 0, 5, 0.14, 2), wave(7.9, 8, 11, 0.14, 2)] },
  29: { tile: [12, 12], marks: [[[1, 5], [5, 1]], [[1.8, 6.2], [6.2, 1.8]], [[3.4, 6.6], [5.4, 4.6]], [[7, 11], [11, 7]], [[7.8, 12.2 - 0.4], [11.8, 7.8]], [[8.9, 7.1], [10.1, 5.9]]].map((points) => line(points, 0.18, [70, 95, 105])) },
};
for (const hatch of source.hatches.filter((h) => DRAWN[h.sign])) Object.assign(hatch, DRAWN[hatch.sign], { scale: [1, 1], angle: 0 });
// The source has no plywood. Its veneers lie crosswise: hatched and blank in turn.
source.hatches.splice(source.hatches.findIndex((h) => h.key === 'nen47-14') + 1, 0, {
  key: 'nen47-14a', set: 'nen47', sign: 14, names: { nl: 'triplex en ander gelamineerd plaatmateriaal', en: 'plywood and other laminated board', de: 'Sperrholz und andere Schichtplatten', fr: 'contreplaqué et autres panneaux stratifiés' },
  tile: [2, 3], angle: 0, scale: [1, 1], fit: 'thickness', marks: [[[0, 1], [2, 1]], [[0, 2], [2, 2]], [[0, 1], [1, 0]], [[0, 3], [1, 2]]].map((points) => line(points, 0.1)),
});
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
            note: 'Een arcering is een tegel met tekens, in millimeters op papier met y naar beneden; de tegel wordt naast elkaar gelegd, geschaald en daarna met de klok mee gedraaid. Arceringen die uit hele lijnen bestaan, hebben ook hun lijnfamilies: evenwijdige lijnen op vaste afstand, met y naar boven. Isolatie (teken 17) is hier één zigzag onder 60 graden over de hele dikte; de bron tekent kruisende lijnen onder 45. De lijnen staan hier verder uit elkaar dan in de bron. Grind, water en glas (tekens 27, 28 en 29) zijn opnieuw getekend.',
          },
        },
      },
      ...STANDARDS.map((s) => ({
        path: standardPath(s.key),
        children: Object.fromEntries(source.hatches.filter((h) => h.set === s.set).map((h) => [h.key, hatchPath(h)])),
        attributes: { 'openaec::label': s.names.nl, 'openaec::hatchstandard': s },
      })),
      ...source.hatches.map((h) => {
        const families = h.families ?? familiesOf(h);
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
