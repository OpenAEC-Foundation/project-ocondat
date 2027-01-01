// node tools/library/build.mjs           write representations and dist/
// node tools/library/build.mjs --check   check only; fails on problems or stale files
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { classify } from './src/classes.mjs';
import { maker, prepare } from './src/derive.mjs';
import { readFamily, resolve } from './src/engine.mjs';
import { behindOf, castPieces, checkDetail, compose, familiesOf, familyPath, hiddenOf, jointsOf, readDetail } from './src/detail.mjs';
import { besidePiles, breakLines, cutLine, cutOff, frameOf, measuresOf, textsOf, textWords, wordsOf } from './src/sheet.mjs';
import { sectionStyle } from './src/hatch.mjs';
import { IFCCAD_ID, SCHEMA_ID, detailDrawing, header, onlySize, readMaterials, serialize, sha256 } from './src/ifcx.mjs';
import { quantitiesOf } from './src/quantities.mjs';
import { sectorsOf } from './src/sectors.mjs';
import { systemOf } from './src/systems.mjs';
import { GROUPS, SECTOR_GROUPS, groupOf } from './src/groups.mjs';
import { cadNodes, svgOf } from './src/symbols.mjs';
import { checkEans, checkFamily, checkIds, checkPaths, checkProducts, checkValues, checkCodes } from './src/validate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const repository = join(here, '..', '..');

const readText = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

/** Read the authored sources, leaving the derived representations aside. */
export function loadLibrary(root = join(repository, 'library')) {
  const files = readdirSync(root, { recursive: true })
    .filter((f) => f.endsWith('.ifcx') && !/[\\/][23]d\.ifcx$/.test(f))
    .map((f) => f.replaceAll('\\', '/')).sort();
  const sources = files.map((file) => {
    const text = readText(join(root, file));
    return { file, text, document: JSON.parse(text) };
  });
  const holding = (attribute) => sources.filter((s) => s.document.data.some((n) => n.attributes?.[attribute]));
  // Materials can come from several files; the shared one holds those used in 3D.
  const materialSources = holding('openaec::library::material');
  const materialSource = materialSources.find((s) => s.file.startsWith('shared/'));
  const properties = new Map(sources.flatMap((s) => s.document.data).map((n) => n.attributes?.['openaec::library::properties']).filter(Boolean).map((p) => [p.material, p]));
  const materialMaps = materialSources.map((s) => readMaterials(s.document));
  return {
    root,
    sources,
    materialSource,
    materialSources,
    // The density of a material stands with its properties.
    materials: new Map(materialMaps.flatMap((m) => [...m]).map(([id, m]) => [id, properties.has(id) && !m.density ? { ...m, density: properties.get(id).density, densityUnit: 'kg/m3' } : m])),
    materialCount: materialMaps.reduce((n, m) => n + m.size, 0),
    // The hatches of the drawing standards, by key.
    hatches: new Map(sources.flatMap((s) => s.document.data).filter((n) => n.attributes?.['openaec::library::hatch']).map((n) => [n.attributes['openaec::library::hatch'].key, n.attributes['openaec::library::hatch']])),
    properties,
    // Tables of values: strength, heat, products of makers and windows.
    valueSources: ['quantity', 'grade', 'physical', 'product', 'environment', 'render', 'facts'].flatMap((k) => holding(`openaec::material::${k}`)).concat(holding('openaec::window::value'), holding('openaec::junction::default')),
    details: holding('openaec::detail').map((s) => ({ ...s, detail: readDetail(s.document) })),
    viewSource: holding('openaec::detail::view')[0],
    symbolSets: holding('openaec::library::symbolset').map(readSymbols),
    families: holding('openaec::library::family').map((s) => ({ ...s, family: readFamily(s.document) })),
    codeLists: holding('openaec::library::codelist').map((s) => ({ ...s, list: s.document.data[0].attributes['openaec::library::codelist'] })),
    // The Dutch CAD standard as a whole: layers, line types, hatches and colours.
    cadStandards: holding('openaec::library::cadstandard').map((s) => ({ ...s, standard: s.document.data[0].attributes['openaec::library::cadstandard'] })),
    products: holding('openaec::library::products').map((s) => ({ ...s, list: s.document.data[0].attributes['openaec::library::products'] })),
    collections: holding('openaec::library::collection').map((s) => ({
      ...s, node: s.document.data.find((n) => n.attributes['openaec::library::collection']),
    })),
  };
}

/** A set of drawing symbols, with the symbols in their order. */
function readSymbols(source) {
  const [node, ...rest] = source.document.data;
  const names = (n) => Object.fromEntries(n.attributes['openaec::library::names'].map((x) => [x.language, x.text]));
  return {
    ...source, path: node.path, names: names(node), ...node.attributes['openaec::library::symbolset'], source: node.attributes['openaec::library::provenance'].sources[0],
    symbols: rest.map((n) => ({ path: n.path, names: names(n), ...n.attributes['openaec::library::symbol'], ...(n.attributes['openaec::library::template'] ? { template: n.attributes['openaec::library::template'].id } : {}) })),
  };
}

const rectangle = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** What the sheet adds to the drawing of a detail; a note names its component. */
function sheetLines(detail, parts, behind, breaks) {
  const sheet = frameOf(detail, parts, wordsOf(detail, 'Bouwkundig'));
  const [x0, y0, x1, y1] = sheet.frame;
  const measures = measuresOf(detail, parts);
  const { lists, notes, legend } = textsOf(detail, parts, { behind, words: textWords('nl') });
  const write = (text, at, height, attachment = 'bottomLeft', link = null) => ({ layer: 'note', text: [text], at, height, attachment, ...(link ? { link: `${detail.path}/${link}` } : {}) });
  return [
    ...parts.flatMap((part) => jointsOf(part, detail).flatMap(([a, b, c, d]) => (c - a > d - b ? [[[a, b], [c, b]], [[a, d], [c, d]]] : [[[a, b], [a, d]], [[c, b], [c, d]]]).map((points) => ({ layer: 'elevation', points, link: part.component.path })))),
    ...behind.flatMap((b) => b.lines.map((l) => cutLine(l, detail)).filter(Boolean).map((points) => ({ layer: 'elevation', points, link: b.component.path }))),
    ...parts.flatMap((part) => (hiddenOf(part) ?? []).map((l) => cutLine(l, detail)).filter(Boolean).map((points) => ({ layer: 'hidden', points, link: part.component.path }))),
    ...breaks.map(({ points }) => ({ layer: 'break', points })),
    ...breaks.filter((b) => b.pile).flatMap((b) => [{ layer: 'break', points: b.lens, closed: true }, { layer: 'hidden', points: b.head }]),
    ...measures.lines.map(({ kind, points, closed, link }) => ({ layer: kind === 'demolished' ? 'hidden' : kind, points, closed, ...(link ? { link: `${detail.path}/${link}` } : {}) })),
    ...measures.texts.map(({ kind, text, at, height, align, turned, link }) => ({ layer: kind, text: [text], at, height, attachment: align === 'middle' ? 'bottomCenter' : 'bottomLeft', turned, ...(link ? { link: `${detail.path}/${link}` } : {}) })),
    ...lists.flatMap((l) => [
      ...l.lines.map((points) => ({ layer: 'note', points })),
      write(l.title.text, l.title.at, l.height),
      ...l.rows.flatMap((r) => [write(r.name, r.at, l.height, 'bottomLeft', r.component), write(r.size, r.end, l.height, 'bottomRight')]),
      ...(l.total ? [{ layer: 'note', points: l.total.rule }, write(l.total.name, l.total.at, l.height), write(l.total.size, l.total.end, l.height, 'bottomRight')] : []),
    ]),
    ...notes.flatMap((n) => {
      const link = `${detail.path}/${n.component}`;
      return [{ layer: 'note', points: n.leader, link }, { layer: 'note', text: n.lines, at: n.at, height: n.height, attachment: n.side === 'left' ? 'middleRight' : 'middleLeft', link }];
    }),
    ...legend.flatMap((l) => [{ layer: l.sample === 'demolished' ? 'hidden' : 'note', points: [[l.at[0], l.at[1] + l.height / 2], [l.at[0] + 12 * detail.scale, l.at[1] + l.height / 2]] }, write(l.meaning, l.end, l.height)]),
    { layer: 'sheet', points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], closed: true },
    // A drawing for CAD has the outlines of the title block, without its colours; the logo is the name of the office.
    ...[...sheet.lines, ...sheet.rules].map((points) => ({ layer: 'sheet', points })),
    ...sheet.fills.filter((f) => !f.round).map((f) => ({ layer: 'sheet', points: rectangle(f.box), closed: true })),
    ...Array.from({ length: sheet.bar.parts }, (_, i) => { const [a, b, c, d] = sheet.bar.box; const step = (c - a) / sheet.bar.parts; return { layer: 'sheet', points: rectangle([a + i * step, b, a + (i + 1) * step, d]), closed: true }; }),
    { layer: 'sheet', text: [sheet.logo.name], at: [(sheet.logo.box[0] + sheet.logo.box[2]) / 2, (sheet.logo.box[1] + sheet.logo.box[3]) / 2], height: 3.5 * detail.scale, attachment: 'bottomCenter' },
    ...[...sheet.texts, sheet.bar.text].map((t) => ({ layer: 'sheet', text: [t.text], at: t.at, height: t.height, attachment: { end: 'bottomRight', middle: 'bottomCenter' }[t.align] ?? 'bottomLeft' })),
  ];
}

/** Derived 2D and 3D documents, by path below library/. */
export function derivedFiles(library) {
  const families = new Map(library.families.map((f) => [f.family.path, f.family]));
  const details = library.details.map(({ file, text, detail }) => {
    // The drawing is the architectural view; reinforcement belongs to the structural one.
    const parts = compose(detail, families).filter((p) => p.component.group !== 'rebar');
    const behind = behindOf(detail, families, parts);
    const breaks = breakLines(detail, parts, behind);
    const cast = castPieces(parts);
    const own = (part, loops) => { const piece = cast.find((c) => c.parts.includes(part)); return !piece ? loops : piece.parts[0] === part ? piece.loops : []; };
    const profiles = parts.filter((p) => !hiddenOf(p)).flatMap((part) => part.profiles.map((p) => {
      const { hatch } = sectionStyle(part.family, { material: p.material, grain: p.grain }, library.materials, library.hatches);
      return { ...p, loops: p.open ? p.loops : own(part, p.loops).flatMap((loop) => (part.component.group === 'ground' ? besidePiles(loop, breaks) : [loop])).map((loop) => cutOff(loop, breaks, part)).filter((loop) => loop.length > 2), layer: library.materials.get(p.material)?.category === 'insulation' ? 'insulation' : 'section', ...(hatch ? { hatch } : {}), depicts: part.component.type };
    }));
    return { file: `${dirname(file)}/2d.ifcx`, content: detailDrawing(detail, profiles.filter((p) => p.loops.length), text, sheetLines(detail, parts, behind, breaks)) };
  });
  const symbols = library.symbolSets.map(({ file, text, document, path, names, symbols: own }) => ({
    file: `${dirname(file)}/2d.ifcx`,
    content: serialize({
      header: header(`${document.header.id}:2d`, document.header.dataVersion, document.header.timestamp.slice(0, 10), { openaecDerivedFrom: { id: document.header.id, sha256: sha256(text) } }),
      imports: [IFCCAD_ID, SCHEMA_ID, document.header.id].map((uri) => ({ uri })),
      schemas: {},
      data: cadNodes(`${path}/2d`, names.nl, own.map((s) => ({ ...s, name: s.names.nl }))),
    }),
  }));
  const documentsOf = maker(library);
  return details.concat(symbols, library.families.flatMap((source) => {
    const { file } = source;
    return Object.entries(documentsOf(source)).map(([name, content]) => ({ file: `${dirname(file)}/${name}`, content }));
  }));
}

export function problemsOf(library) {
  const families = library.families.map((f) => f.family);
  return [
    ...checkPaths(library.sources),
    ...checkIds(families),
    ...checkProducts(families),
    ...checkEans(families),
    ...(library.materialCount === library.materials.size ? [] : ['Two material files use the same material ID']),
    ...library.families.flatMap(({ family, document }) => checkFamily(family, document, library.materials)),
    ...[...library.properties.keys()].filter((id) => !library.materials.has(id)).map((id) => `Properties of an unknown material ${id}`),
    ...checkValues(library.valueSources.map((s) => s.document), library.materials, library.details.map((d) => d.detail)),
    ...library.details.flatMap(({ detail }) => checkDetail(detail, new Map(families.map((f) => [f.path, f])), library.properties)),
    ...checkCodes(families, library.codeLists),
    ...library.collections.flatMap(({ node }) => node.attributes['openaec::library::collection'].families
      .filter((l) => !families.some((f) => f.path === l.family && f.identity.version === l.version))
      .map((l) => `${node.path}: ${l.family} ${l.version} does not exist`)),
  ];
}

export function staleFiles(library, derived = derivedFiles(library)) {
  return derived.filter(({ file, content }) => {
    const path = join(library.root, file);
    return !existsSync(path) || readText(path) !== content;
  }).map(({ file }) => file);
}

const DENSITY = 7850;
const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;

function writeDist(library, derived, target) {
  const contentOf = new Map(derived.map((d) => [d.file, d.content]));
  const put = (path, content) => {
    const full = join(target, 'library', path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
  };
  // A list of everything is written without spaces, with a packed copy beside it for the pages.
  const putList = (path, content) => {
    const text = `${JSON.stringify(content)}\n`;
    put(path, text);
    writeFileSync(join(target, 'library', `${path}.gz`), gzipSync(text, { level: 9 }));
  };
  const publish = (url, content) => {
    put(`api/v1/${url}`, content);
    return { url, sha256: sha256(content) };
  };
  const schemas = library.sources.filter((s) => s.file.startsWith('schemas/')).map((s) => publish(
    `schemas/${s.document.header.dataVersion}/${s.file.split('/').pop()}`, s.text,
  ));
  // Drawing standards, such as the hatches.
  const standards = library.sources.filter((s) => s.file.startsWith('shared/standards/'))
    .map((s) => publish(`standards/${s.document.header.dataVersion}/${s.file.split('/').pop()}`, s.text));
  // Lists of codes, such as the objects of NLCS.
  const codeLists = library.codeLists.map(({ file, text, document, list }) => ({ system: list.system, count: list.codes.length, ...publish(`codes/${document.header.dataVersion}/${file.split('/').pop()}`, text) }));
  const cadStandards = library.cadStandards.map(({ file, text, document, standard }) => {
    const url = `codes/${document.header.dataVersion}/${file.split('/').pop()}`;
    const published = publish(url, text);
    writeFileSync(join(target, 'library', `api/v1/${url}.gz`), gzipSync(text, { level: 9 }));
    return { system: standard.system, version: standard.version, names: document.data[0].attributes['openaec::library::names'], licence: standard.licence, uri: standard.uri, counts: { layers: standard.objects.length, linetypes: standard.linetypes.length, hatches: standard.hatches.length, colours: standard.colours.length, symbols: standard.symbols.length }, ...published };
  });
  // Products of makers that a system can be made of, such as facing bricks.
  const products = library.products.map(({ file, text, document, list }) => ({ id: file.split('/').pop().replace('.ifcx', ''), maker: list.maker, kind: list.kind, names: document.data[0].attributes['openaec::library::names'], count: list.items.length, ...publish(`products/${document.header.dataVersion}/${file.split('/').pop()}`, text) }));
  // Drawing symbols: one list with the names to search, and per set its documents.
  const symbolSets = library.symbolSets.map(({ file, text, document, key, group, rank, standard, country, groups, license, names, source, symbols }) => {
    const base = `symbols/${key}/${document.header.dataVersion}`;
    return {
      id: key, names, group, rank, ...(standard ? { standard } : {}), ...(country ? { country } : {}), ...(groups ? { groups: groups.map((g) => ({ ...g, samples: symbols.filter((s) => s.group === g.key).slice(0, 4).map((s) => svgOf(s)) })) } : {}), license, source,
      files: { symbols: publish(`${base}/symbols.ifcx`, text), '2d': publish(`${base}/2d.ifcx`, contentOf.get(`${dirname(file)}/2d.ifcx`)) },
      samples: symbols.slice(0, 4).map((s) => svgOf(s)),
      symbols: symbols.map((s) => ({ id: s.key, names: s.names, ...(s.group ? { group: s.group } : {}), ...(s.template ? { template: s.template } : {}) })),
    };
  }).sort((a, b) => a.rank - b.rank || a.names.nl.localeCompare(b.names.nl, 'nl'));
  put('api/v1/symbols/index.json', { sets: symbolSets });
  const symbols = { url: 'symbols/index.json', sets: symbolSets.length, count: symbolSets.reduce((n, s) => n + (s.group === 'components' ? 0 : s.symbols.length), 0), components: symbolSets.reduce((n, s) => n + (s.group === 'components' ? s.symbols.length : 0), 0),
    // One drawing from each of four sets, and four components, for the start page.
    samples: ['nen1414-fire', 'iso7010-safety', 'nl-electrical', 'common-hvac-symbols'].flatMap((id) => symbolSets.find((s) => s.id === id)?.samples[0] ?? []),
    componentSamples: symbolSets.find((s) => s.group === 'components')?.groups?.slice(0, 5).flatMap((g) => g.samples[0] ?? []).slice(0, 4) ?? [] };
  // Texts: specification paragraphs and execution techniques.
  const texts = library.sources.filter((s) => /^(nl\/(bestek|uitvoering)|shared\/normen)\//.test(s.file))
    .map((s) => ({ kind: s.file.split('/')[1], count: s.document.data.filter((n) => n.attributes?.['openaec::library::formula'] || n.attributes?.['openaec::library::clause'] || n.attributes?.['openaec::library::technique']).length, ...publish(`texts/${s.document.header.dataVersion}/${s.file.split('/').pop()}`, s.text) }));
  const materials = library.materialSources.map((s) => publish(`materials/${dirname(s.file).replaceAll('/', '-')}/${s.document.header.dataVersion}/${s.file.split('/').pop()}`, s.text));

  const materialValues = library.valueSources.map((s) => {
    const kind = s.file.split('/').pop().replace('.ifcx', '');
    return { kind, count: s.document.data.length, ...publish(`material-values/${s.document.header.dataVersion}/${kind}.ifcx`, s.text) };
  });

  const schedule = [];
  const known = JSON.parse(readText(join(here, 'sources', 'suppliers.json'))).suppliers;
  const items = new Map(library.families.map(({ file, text, family }) => {
    const { id, version, category, status, license, licenseStatus, historic = false, lod } = family.identity;
    const base = `families/${id}/${version}`;
    const derivedText = (name) => contentOf.get(`${dirname(file)}/${name}`);
    const model = derivedText('3d.ifcx');
    // A document that would grow too large holds the example size only, and says which one that is.
    const made = (name, content) => ({ ...publish(`${base}/${name}`, content), ...(onlySize(content) ? { only: onlySize(content) } : {}) });
    // IFC classes to search on: the class of the whole, then those of its parts.
    const ifcTypes = [...new Set([
      family.classification.find((c) => c.system === 'IFC 4.3')?.code,
      ...resolve(family, family.types[0].path).solids.map((s) => s.part?.ifc),
    ].filter(Boolean))];
    const suppliers = [...new Set([...family.types.map((t) => t.product?.manufacturer).filter(Boolean), ...known.filter((s) => s.families.includes(id)).map((s) => s.name)])];
    const classification = classify(id, family.classification, { category, isPart: family.path.includes('/detailonderdelen/') });
    const item = {
      id,
      path: family.path,
      version,
      category,
      sectors: sectorsOf(id, category, ifcTypes[0]),
      group: groupOf(id, category, ifcTypes[0], classification.find((c) => c.system.startsWith('NL-SfB'))?.code),
      ...(systemOf(id, category) ? { system: systemOf(id, category) } : {}),
      status,
      license,
      licenseStatus,
      historic,
      ...(lod ? { lod } : {}),
      ...(family.period ? { period: family.period } : {}),
      names: Object.fromEntries(family.names.map((n) => [n.language, n.text])),
      descriptions: Object.fromEntries(family.descriptions.map((n) => [n.language, n.text])),
      classification,
      ifcTypes,
      ...(suppliers.length ? { suppliers } : {}),
      // With more than one maker in a component, each size names its own.
      types: family.types.map(({ id: typeId, name, aliases, status: typeStatus, classification, product }) => ({ id: typeId, name, aliases, status: typeStatus, ...(suppliers.length > 1 && product?.manufacturer ? { supplier: product.manufacturer } : {}), ...(classification.length ? { classification } : {}) })),
      files: {
        family: publish(`${base}/family.ifcx`, text),
        '2d': made('2d.ifcx', derivedText('2d.ifcx')),
        ...(model ? { '3d': made('3d.ifcx', model) } : {}),
      },
    };
    put(`api/v1/families/${id}/index.json`, { id, latest: version, versions: [{ version, files: item.files }] });
    // One small endpoint per size, so a tool can fetch exactly what it needs.
    const ifc = family.classification.find((c) => c.system === 'IFC 4.3')?.code;
    for (const type of family.types) {
      const result = resolve(family, type.path);
      const { values, profiles } = result;
      const pointsAt = (relation) => type.links.filter((l) => l.relation === relation).map((l) => l.target);
      const quantities = category === 'connections' ? quantitiesOf(family, result, library.materials) : null;
      const rounded = quantities && { mass: round(quantities.mass, 3), massUnit: 'kg', parts: quantities.parts.map((p) => ({ ...p, mass: round(p.mass, 3) })), ...(quantities.stated ? { stated: true } : {}) };
      if (rounded) schedule.push({ family: id, type: type.id, path: type.path, name: type.name, ...(type.product ? { product: type.product } : {}), generic: pointsAt('generic')[0] ?? null, products: pointsAt('product'), mass: rounded.mass, massUnit: 'kg', url: `${base}/types/${type.id}.json` });
      const area = profiles.reduce((sum, p) => sum + p.area, 0);
      put(`api/v1/${base}/types/${type.id}.json`, {
        family: id,
        familyVersion: version,
        id: type.id,
        name: type.name,
        aliases: type.aliases,
        status: type.status,
        ifc,
        values: family.parameters.map((p) => ({
          name: p.name, symbol: p.symbol, ifc: p.ifc, unit: p.unit, value: values[p.name],
        })),
        ...(category.endsWith('profiles') ? { section: { area: round(area, 1), areaUnit: 'mm2', massPerMetre: round((area * DENSITY) / 1e6, 2), massUnit: 'kg/m', density: DENSITY } } : {}),
        ...(type.packages.length ? { packages: type.packages } : {}),
        ...(rounded ? { path: type.path, quantities: rounded, ...(type.product ? { product: type.product, generic: pointsAt('generic')[0] } : { products: pointsAt('product') }) } : {}),
        license,
        files: item.files,
      });
    }
    return [family.path, item];
  }));

  // Details, with the types they use, so that a component can name its details.
  const details = library.details.map(({ file, text, detail }) => {
    const base = `details/${detail.id}/${detail.version}`;
    return {
      id: detail.id, path: detail.path, version: detail.version, number: detail.number, ...(detail.place ? { place: detail.place, systems: detail.systems } : {}), ...(detail.roof ? { roof: detail.roof } : {}), ...(detail.facade ? { facade: detail.facade } : {}), subject: detail.subject, status: detail.status, license: detail.license,
      names: Object.fromEntries(detail.names.map((n) => [n.language, n.text])),
      descriptions: Object.fromEntries(detail.descriptions.map((n) => [n.language, n.text])),
      families: familiesOf(detail.source),
      uses: [...new Set([...detail.source.components, ...detail.source.behind].map((c) => c.type))],
      files: { detail: publish(`${base}/detail.ifcx`, text), '2d': publish(`${base}/2d.ifcx`, contentOf.get(`${dirname(file)}/2d.ifcx`)) },
    };
  });
  const views = library.viewSource && publish(`details/views/${library.viewSource.document.header.dataVersion}/views.ifcx`, library.viewSource.text);

  const editions = library.collections.map(({ node, document }) => {
    const { country, edition, families } = node.attributes['openaec::library::collection'];
    const code = country.toLowerCase();
    const list = {
      country,
      name: Object.fromEntries(node.attributes['openaec::library::names'].map((n) => [n.language, n.text])),
      edition,
      date: document.header.timestamp.slice(0, 10),
      families: families.map((f) => items.get(f.family)),
      materials,
      materialValues,
      ...(details.length ? { details, detailViews: views } : {}),
      standards,
      // The parts of a building and the installations, to filter by; each component has one.
      groups: GROUPS,
      sectors: Object.entries(SECTOR_GROUPS).map(([sector, { main, more }]) => ({ code: sector, groups: main, moreGroups: more })),
      codeLists,
      cadStandards,
      products,
      symbols,
      texts,
      suppliers: known.map(({ id, name, url, logo, descriptions }) => ({ id, name, url, ...(logo ? { logo: `logos/${logo}` } : {}), descriptions })),
    };
    putList(`api/v1/${code}/${edition}/index.json`, list);
    putList(`api/v1/${code}/index.json`, list);
    // One row per connection, with its weight and the objects of suppliers.
    put(`api/v1/${code}/connections.json`, schedule);
    // Search index: every name and other name of every size.
    putList(`api/v1/${code}/search.json`, list.families.flatMap((f) => f.types.map((t) => ({
      name: t.name,
      aliases: t.aliases,
      family: f.id,
      category: f.category,
      sectors: f.sectors,
      group: f.group,
      ...(f.system ? { system: f.system } : {}),
      ifc: f.ifcTypes,
      url: `families/${f.id}/${f.version}/types/${t.id}.json`,
    }))));
    return { country, name: list.name, latest: edition, url: `${code}/index.json` };
  });
  put('api/v1/index.json', { api: 'v1', countries: editions, schemas });

  cpSync(join(here, 'site'), join(target, 'library'), { recursive: true });
  for (const module of ['formula', 'geometry', 'layers', 'tiles', 'pan', 'facade', 'paving', 'plants', 'retaining', 'sheet-metal', 'profiles', 'hatch', 'engine', 'quantities', 'views', 'heat', 'sheet', 'detail', 'symbols', 'components', 'thermal', 'load-chart', 'motion', 'lift-plan', 'ifccad', 'export', 'dxf', 'ifc-step', 'model-ifcx', 'level', 'contour', 'cutting', 'openings', 'assembly', 'suite-type', 'system-file', 'battens', 'texture', 'material-files', 'zip']) {
    // As .js: not every web server knows the .mjs file type.
    put(`core/${module}.js`, readText(join(here, 'src', `${module}.mjs`)).replaceAll(".mjs'", ".js'"));
  }
  // The code that draws the components, with its own licence next to it.
  const vendor = join(here, 'vendor', 'open-pdf-studio');
  put('core/open-pdf-studio/templates.js', readText(join(vendor, 'templates.mjs')));
  put('core/open-pdf-studio/LICENSE.txt', readText(join(vendor, 'LICENSE.md')));
}

export async function build({ check = false } = {}) {
  const library = loadLibrary();
  const problems = problemsOf(library);
  if (problems.length) return { problems, stale: [] };
  await prepare(library);
  const derived = derivedFiles(library);
  if (check) return { problems, stale: staleFiles(library, derived) };
  for (const { file, content } of derived) writeFileSync(join(library.root, file), content);
  const target = join(repository, 'dist');
  rmSync(join(target, 'library'), { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, '.gitignore'), '*\n');
  writeDist(library, derived, target);
  return { problems, stale: [], target: relative(process.cwd(), target) || '.', families: library.families.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = await build({ check: process.argv.includes('--check') });
  for (const problem of result.problems) console.error(problem);
  for (const file of result.stale) console.error(`${file}: does not match its source; run the build`);
  if (result.problems.length || result.stale.length) process.exitCode = 1;
  else console.log(result.target ? `${result.families} families written to ${result.target}` : 'Library is in order');
}
