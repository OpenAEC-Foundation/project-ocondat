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
const standards = JSON.parse(read('standards/standards.json')).standards;
// Only the files named in ready.json are taken in: a file still being written or not yet reviewed stays out.
const ownFormulaFiles = JSON.parse(read('normen-ready.json')).filter((f) => readdirSync(new URL('tools/library/sources/normen/', root)).includes(f));
const ownFormulas = ownFormulaFiles.flatMap((f) => JSON.parse(read(`normen/${f}`)).formulas);

// The English of the paragraphs and techniques, by their Dutch text.
const english = JSON.parse(read('texts-en.json'));
const NOT_TEXT = new Set(['id', 'ifc', 'for', 'section', 'kind', 'url', 'consulted', 'sourceSha256', 'source', 'rights', 'line', 'families', 'unit']);
/** Every node with the English of its own texts beside them. */
export const translated = (nodes) => nodes.map((node) => {
  const found = new Map();
  const walk = (value) => {
    if (typeof value === 'string') { if (english[value]) found.set(value, english[value]); }
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) if (!NOT_TEXT.has(key)) walk(inner);
  };
  walk(node.attributes);
  return found.size ? { ...node, attributes: { ...node.attributes, 'openaec::library::translation': { language: 'en', texts: [...found].map(([from, to]) => ({ from, to })) } } } : node;
});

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
    data: translated([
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
    ]),
  });
}

export function buildTechniques() {
  const { techniques } = JSON.parse(techniqueText);
  const base = '/library/nl/uitvoering';
  return serialize({
    header: header(`urn:openaec${base.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: translated([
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
    ]),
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
  const own = new Set(ownFormulas.map((f) => f.id));
  const base = '/library/shared/normen';
  const groupPath = (id) => `${base}/${id}`;
  const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // Where a formula comes from: the standard and the clause, read from its reference.
  const sourceOf = (formula) => {
    const match = /^(NEN(?:-EN)? [\d-]+)\s+(.*)$/.exec(formula.bron ?? '');
    if (!match) return null;
    const clause = /^(?:bijlage\s+)?((?:NB\.)?[A-Z]{1,2}(?:[.\d]+)?(?=[\s,(]|$)|\d+(?:\.\d+)*)/i.exec(match[2])?.[1] ?? '';
    return { standard: match[1], clause: clause.replace(/\.$/, '') };
  };
  const sources = new Map(library.formulas.map((f) => [f.id, sourceOf(f)]));
  const formulaPath = new Map(library.formulas.map((f) => [f.id, `${groupPath(f.groep)}/${f.id}`]));

  // Which formula gives a quantity another one asks for: the same symbol, set by a
  // formula line there and asked as input here, within the same group.
  const symbolsOf = (f, kind) => (typeset[f.id] ?? []).filter((l) => l.kind === kind && l.symbol).map((l) => l.symbol);
  const givers = new Map();
  for (const f of library.formulas) {
    for (const symbol of symbolsOf(f, 'formula')) {
      const key = `${f.groep}|${symbol}`;
      givers.set(key, [...(givers.get(key) ?? []), f.id]);
    }
  }
  const usesOf = (f) => {
    const uses = [];
    for (const symbol of symbolsOf(f, 'input')) {
      // Load effects and bare factors are given by the user, not by another formula.
      if (!/[_,]/.test(symbol) || /_Ed(_|$)|^k_\d$|^[lL]_0$|^σ_c$/.test(symbol)) continue;
      const from = (givers.get(`${f.groep}|${symbol}`) ?? []).filter((id) => id !== f.id);
      // A symbol many formulas set says little about where a value comes from.
      if (from.length && from.length <= 3) uses.push(...from.map((id) => ({ symbol, formula: id })));
    }
    return uses;
  };

  const usedStandards = [...new Set([...sources.values()].filter(Boolean).map((s) => s.standard))].sort();
  const standardPath = (id) => `${base}/standards/${slug(id)}`;
  const clausePath = (id, clause) => `${standardPath(id)}/${slug(clause) || 'algemeen'}`;
  const inClause = (id, clause) => library.formulas.filter((f) => sources.get(f.id)?.standard === id && sources.get(f.id).clause === clause);
  const clausesOf = (id) => [...new Set(library.formulas.filter((f) => sources.get(f.id)?.standard === id).map((f) => sources.get(f.id).clause))]
    .sort((a, b) => a.localeCompare(b, 'nl', { numeric: true }));

  return serialize({
    header: header(`urn:openaec${base.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [
      {
        path: base,
        children: { ...Object.fromEntries(library.groups.map((g) => [g.id, groupPath(g.id)])), standards: `${base}/standards` },
        attributes: {
          'openaec::label': 'Normen en formules',
          'openaec::library::provenance': {
            source: library.source,
            sourceSha256: sha256(formulaText),
            rights: 'own',
            sources: [{ name: 'Open CalcSheet Studio, packages/desktop/src/components/ribbon/formules.ts', url: library.url, consulted: library.consulted, use: 'De eerste 137 formules' },
              ...(ownFormulas.length ? [{ name: `De normen zelf, in eigen bezit (${[...new Set(ownFormulas.map((f) => sources.get(f.id)?.standard).filter(Boolean))].sort().join(', ')})`, consulted: '2026-12-22', use: 'De overige formules, opnieuw opgeschreven als rekenfragment' }] : [])],
            note: 'Eigen rekenfragmenten in de rekentaal van Open CalcSheet Studio. Elk fragment verwijst naar de norm, het artikel en het formulenummer dat het volgt; de tekst en de tabellen van de norm zelf staan er niet in.',
          },
        },
      },
      ...library.groups.flatMap((g) => {
        const mine = library.formulas.filter((f) => f.groep === g.id);
        return [
          { path: groupPath(g.id), children: Object.fromEntries(mine.map((f) => [f.id, formulaPath.get(f.id)])), attributes: { 'openaec::label': g.naam.nl, 'openaec::library::formulaGroup': { id: g.id, names: g.naam } } },
          ...mine.map((f) => {
            const source = sources.get(f.id);
            const edition = source && own.has(f.id) ? standards.find((s) => s.id === source.standard)?.edition : null;
            const uses = usesOf(f);
            return {
              path: formulaPath.get(f.id),
              attributes: {
                'openaec::label': f.naam.nl,
                'openaec::library::formula': {
                  id: f.id, group: g.id, names: f.naam,
                  ...(f.bron ? { reference: f.bron } : {}),
                  ...(source ? { source: { standard: standardPath(source.standard), clause: clausePath(source.standard, source.clause), ...(edition ? { edition } : {}) } } : {}),
                  ...(uses.length ? { uses: uses.map((u) => ({ symbol: u.symbol, formula: formulaPath.get(u.formula) })) } : {}),
                  ...(f.uitleg ? { explanation: f.uitleg } : {}), code: f.code, ...(f.codeEn ? { codeEn: f.codeEn } : {}), ...(typeset[f.id]?.length ? { lines: typeset[f.id] } : {}),
                },
              },
            };
          }),
        ];
      }),
      { path: `${base}/standards`, children: Object.fromEntries(usedStandards.map((id) => [slug(id), standardPath(id)])), attributes: { 'openaec::label': 'Normen' } },
      ...usedStandards.flatMap((id) => {
        const known = standards.find((s) => s.id === id);
        return [
          { path: standardPath(id), children: Object.fromEntries(clausesOf(id).map((c) => [slug(c) || 'algemeen', clausePath(id, c)])), attributes: { 'openaec::label': id, 'openaec::library::standard': { id, ...(known ? { names: known.title, edition: known.edition } : {}) } } },
          ...clausesOf(id).map((clause) => ({
            path: clausePath(id, clause),
            children: Object.fromEntries(inClause(id, clause).map((f) => [f.id, formulaPath.get(f.id)])),
            attributes: { 'openaec::label': `${id} ${clause}`.trim(), 'openaec::library::standardClause': { standard: id, clause } },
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
