// Writes the texts of the library as IFCX: specification paragraphs, taken
// over from Open Requirements Studio, and execution techniques.
//   node tools/library/import-texts.mjs
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const read = (path) => readFileSync(new URL(`tools/library/sources/${path}`, root), 'utf8');
const specText = read('open-requirements-studio/bestek.json');
const spec = JSON.parse(specText);
const techniqueText = read('techniques/technieken.json');
const formulaText = read('open-calcsheet-studio/formulas.json');
// Formulas written for this library from the standards themselves, one file per standard.
const typeset = JSON.parse(read('formulas-typeset.json'));
const ownFormulaFiles = readdirSync(new URL('tools/library/sources/normen/', root)).filter((f) => f.endsWith('.json')).sort();
const ownFormulas = ownFormulaFiles.flatMap((f) => JSON.parse(read(`normen/${f}`)).formulas);

const KINDS = { keuze: 'choice', getal: 'number', tekst: 'text', langetekst: 'longtext', datum: 'date' };
const LINES = { Omschrijving: 'description', Materialen: 'materials', Uitvoering: 'execution', Oplevering: 'delivery' };
const field = (f) => ({
  id: f.id, label: f.label, kind: KINDS[f.soort], ...(f.eenheid ? { unit: f.eenheid } : {}), ...(f.opties ? { options: f.opties } : {}),
  ...(f.verplicht ? { required: true } : {}), ...(f.vraag ? { question: f.vraag } : {}),
});

/** The four lines of a paragraph: what, of what, how, and what is handed over. */
export function linesOf(text) {
  const lines = {};
  for (const line of text.split('\n')) {
    const [, label, rest] = /^(\w+): (.*)$/.exec(line.trim()) ?? [];
    if (!LINES[label]) throw new Error(`A paragraph has a line that is none of ${Object.keys(LINES).join(', ')}: ${line}`);
    lines[LINES[label]] = rest;
  }
  return lines;
}

export function buildSpecification() {
  const { content } = spec.files.bestek;
  const base = '/library/nl/bestek';
  const sectionPath = (id) => `${base}/${id}`;
  return serialize({
    header: header(`urn:openaec${base.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [
      {
        path: base,
        children: { ...Object.fromEntries(content.secties.map((s) => [s.id, sectionPath(s.id)])), bepalingen: `${base}/bepalingen` },
        attributes: {
          'openaec::label': 'Bestekparagrafen',
          'openaec::library::provenance': {
            source: spec.source,
            sourceSha256: sha256(specText),
            rights: 'own',
            sources: [
              { name: 'Open Requirements Studio, crates/ors-core/bibliotheek/bestek.toml en bestekschrijver.toml', consulted: spec.consulted, use: 'De paragrafen en de aanvullende bepalingen' },
              ...content.bronnen.map((b) => ({ name: b.titel, url: b.url, consulted: spec.consulted, use: 'Regelgeving waarnaar de teksten verwijzen' })),
            ],
            note: 'Eigen, generieke teksten per bouwdeel, geen teksten uit een bestekssystematiek van een ander. Elke paragraaf heeft vier regels: omschrijving, materialen, uitvoering en oplevering. Een naam tussen accolades is een invulveld of een projectgegeven.',
          },
        },
      },
      ...content.secties.flatMap((s) => {
        const mine = content.componenten.filter((c) => c.sectie === s.id);
        return [
          { path: sectionPath(s.id), children: Object.fromEntries(mine.map((c) => [c.id, `${sectionPath(s.id)}/${c.id}`])), attributes: { 'openaec::label': s.titel, 'openaec::library::clauseSection': { id: s.id, title: s.titel, introduction: s.inleiding } } },
          ...mine.map((c) => ({
            path: `${sectionPath(s.id)}/${c.id}`,
            attributes: {
              'openaec::label': c.titel,
              'openaec::library::clause': { id: c.id, section: s.id, title: c.titel, ...linesOf(c.tekst), tags: c.tags, ifc: c.ifc, fields: c.velden.map(field) },
            },
          })),
        ];
      }),
      { path: `${base}/bepalingen`, children: Object.fromEntries(spec.files.bestekschrijver.content.bepaling.map((b) => [b.id, `${base}/bepalingen/${b.id}`])), attributes: { 'openaec::label': 'Aanvullende bepalingen' } },
      ...spec.files.bestekschrijver.content.bepaling.map((b) => ({
        path: `${base}/bepalingen/${b.id}`,
        attributes: {
          'openaec::label': b.titel,
          'openaec::library::provision': { id: b.id, title: b.titel, line: { omschrijving: 'description', materialen: 'materials', uitvoering: 'execution', oplevering: 'delivery' }[b.regel], text: b.tekst, for: b.voor, fields: (b.velden ?? []).map(field) },
        },
      })),
    ],
  });
}

export function buildTechniques() {
  const { techniques } = JSON.parse(techniqueText);
  const base = '/library/nl/uitvoering';
  return serialize({
    header: header(`urn:openaec${base.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [
      {
        path: base,
        children: Object.fromEntries(techniques.map((t) => [t.id, `${base}/${t.id}`])),
        attributes: {
          'openaec::label': 'Uitvoeringstechnieken',
          'openaec::library::provenance': {
            source: 'OpenAEC Library, uitvoeringstechnieken',
            sourceSha256: sha256(techniqueText),
            rights: 'own',
            note: 'In eigen woorden beschreven aan de hand van de bronnen die elke techniek noemt. Het voorschrift van de leverancier, het werkplan van de aannemer en de eisen van de constructeur gaan voor.',
          },
        },
      },
      ...techniques.map((t) => ({ path: `${base}/${t.id}`, attributes: { 'openaec::label': t.title, 'openaec::library::technique': t } })),
    ],
  });
}

/** The formulas of standards and mechanics, each a calculation fragment that names its clause. */
export function buildFormulas() {
  const library = JSON.parse(formulaText);
  const known = new Set(library.formulas.map((f) => f.id));
  for (const formula of ownFormulas) {
    if (known.has(formula.id)) throw new Error(`formula ${formula.id} is there twice`);
    if (!library.groups.some((g) => g.id === formula.groep)) throw new Error(`formula ${formula.id} has an unknown group`);
    known.add(formula.id);
  }
  library.formulas.push(...ownFormulas);
  const base = '/library/shared/normen';
  const groupPath = (id) => `${base}/${id}`;
  return serialize({
    header: header(`urn:openaec${base.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [
      {
        path: base,
        children: Object.fromEntries(library.groups.map((g) => [g.id, groupPath(g.id)])),
        attributes: {
          'openaec::label': 'Normen en formules',
          'openaec::library::provenance': {
            source: library.source,
            sourceSha256: sha256(formulaText),
            rights: 'own',
            sources: [{ name: 'Open CalcSheet Studio, packages/desktop/src/components/ribbon/formules.ts', url: library.url, consulted: library.consulted, use: 'De eerste 137 formules' },
              ...(ownFormulas.length ? [{ name: 'De normen zelf, in eigen bezit (NEN-EN 1992-1-1 en NEN-EN 1993-1-1)', consulted: '2026-12-21', use: 'De overige formules, opnieuw opgeschreven als rekenfragment' }] : [])],
            note: 'Eigen rekenfragmenten in de rekentaal van Open CalcSheet Studio. Elk fragment noemt het artikel en het formulenummer van de norm die het volgt; de tekst en de tabellen van de norm zelf staan er niet in.',
          },
        },
      },
      ...library.groups.flatMap((g) => {
        const mine = library.formulas.filter((f) => f.groep === g.id);
        return [
          { path: groupPath(g.id), children: Object.fromEntries(mine.map((f) => [f.id, `${groupPath(g.id)}/${f.id}`])), attributes: { 'openaec::label': g.naam.nl, 'openaec::library::formulaGroup': { id: g.id, names: g.naam } } },
          ...mine.map((f) => ({
            path: `${groupPath(g.id)}/${f.id}`,
            attributes: {
              'openaec::label': f.naam.nl,
              'openaec::library::formula': { id: f.id, group: g.id, names: f.naam, ...(f.bron ? { reference: f.bron } : {}), ...(f.uitleg ? { explanation: f.uitleg } : {}), code: f.code, ...(f.codeEn ? { codeEn: f.codeEn } : {}), ...(typeset[f.id]?.length ? { lines: typeset[f.id] } : {}) },
            },
          })),
        ];
      }),
    ],
  });
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-texts.mjs')) {
  for (const [file, text] of [['nl/bestek/bestek.ifcx', buildSpecification()], ['nl/uitvoering/technieken.ifcx', buildTechniques()], ['shared/normen/formules.ifcx', buildFormulas()]]) {
    const url = new URL(`library/${file}`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  }
  console.log('specification paragraphs, execution techniques and formulas written');
}
