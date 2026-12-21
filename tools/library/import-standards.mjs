// Writes the drawing standards of the library as IFCX. For now: the hatches
// of NEN 47 and the same signs in colour, taken over from Open BIM Suite.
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
            note: 'Een arcering is een tegel met tekens, in millimeters op papier met y naar beneden; de tegel wordt naast elkaar gelegd, geschaald en daarna met de klok mee gedraaid. Arceringen die uit hele lijnen bestaan, hebben ook hun lijnfamilies: evenwijdige lijnen op vaste afstand, met y naar boven.',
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
            },
          },
        };
      }),
    ],
  });
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-standards.mjs')) {
  const url = new URL('library/shared/standards/hatches.ifcx', root);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, build());
  console.log(`${source.hatches.length} hatches in ${STANDARDS.length} standards`);
}
