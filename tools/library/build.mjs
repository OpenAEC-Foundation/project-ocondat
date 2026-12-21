// node tools/library/build.mjs           write representations and dist/
// node tools/library/build.mjs --check   check only; fails on problems or stale files
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFamily } from './src/engine.mjs';
import { readCosts } from './src/cost.mjs';
import { readMaterials, representations, sha256 } from './src/ifcx.mjs';
import { checkCosts, checkFamily, checkPaths } from './src/validate.mjs';
import { calcPriceLibrary } from './src/calc-studio.mjs';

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
  const [materialSource] = holding('openaec::library::material');
  return {
    root,
    sources,
    materialSource,
    materials: readMaterials(materialSource.document),
    families: holding('openaec::library::family').map((s) => ({ ...s, family: readFamily(s.document) })),
    collections: holding('openaec::library::collection').map((s) => ({
      ...s, node: s.document.data.find((n) => n.attributes['openaec::library::collection']),
    })),
    costs: (country) => readCosts(sources.filter((s) => s.file.startsWith(`${country.toLowerCase()}/costs/`)).map((s) => s.document)),
  };
}

/** Derived 2D and 3D documents, by path below library/. */
export function derivedFiles(library) {
  return library.families.flatMap(({ file, text, document, family }) => {
    const made = representations(family, document, text, library.materials, library.materialSource.document.header.id);
    return Object.entries(made).map(([name, content]) => ({ file: `${dirname(file)}/${name}`, content }));
  });
}

export function problemsOf(library) {
  const families = library.families.map((f) => f.family);
  return [
    ...checkPaths(library.sources),
    ...library.families.flatMap(({ family, document }) => checkFamily(family, document, library.materials)),
    ...library.collections.flatMap(({ node }) => {
      const { country, families: listed } = node.attributes['openaec::library::collection'];
      return [
        ...listed.filter((l) => !families.some((f) => f.path === l.family && f.identity.version === l.version))
          .map((l) => `${node.path}: ${l.family} ${l.version} does not exist`),
        ...checkCosts(library.costs(country), families, country),
      ];
    }),
  ];
}

export function staleFiles(library, derived = derivedFiles(library)) {
  return derived.filter(({ file, content }) => {
    const path = join(library.root, file);
    return !existsSync(path) || readText(path) !== content;
  }).map(({ file }) => file);
}

function writeDist(library, derived, target) {
  const put = (path, content) => {
    const full = join(target, 'library', path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
  };
  const publish = (url, content) => {
    put(`api/v1/${url}`, content);
    return { url, sha256: sha256(content) };
  };
  const schemas = library.sources.filter((s) => s.file.startsWith('schemas/')).map((s) => publish(
    `schemas/${s.document.header.dataVersion}/${s.file.split('/').pop()}`, s.text,
  ));
  const materials = publish(`materials/${library.materialSource.document.header.dataVersion}/materials.ifcx`, library.materialSource.text);

  const items = new Map(library.families.map(({ file, text, family }) => {
    const { id, version, category, status, license, licenseStatus } = family.identity;
    const base = `families/${id}/${version}`;
    const derivedText = (name) => derived.find((d) => d.file === `${dirname(file)}/${name}`).content;
    const item = {
      id,
      path: family.path,
      version,
      category,
      status,
      license,
      licenseStatus,
      names: Object.fromEntries(family.names.map((n) => [n.language, n.text])),
      descriptions: Object.fromEntries(family.descriptions.map((n) => [n.language, n.text])),
      classification: family.classification,
      types: family.types.map(({ id: typeId, name, aliases, status: typeStatus }) => ({ id: typeId, name, aliases, status: typeStatus })),
      files: {
        family: publish(`${base}/family.ifcx`, text),
        '2d': publish(`${base}/2d.ifcx`, derivedText('2d.ifcx')),
        '3d': publish(`${base}/3d.ifcx`, derivedText('3d.ifcx')),
      },
    };
    put(`api/v1/families/${id}/index.json`, { id, latest: version, versions: [{ version, files: item.files }] });
    return [family.path, item];
  }));

  const editions = library.collections.map(({ node, document }) => {
    const { country, edition, families, priceEdition } = node.attributes['openaec::library::collection'];
    const code = country.toLowerCase();
    const costs = Object.fromEntries(library.sources.filter((s) => s.file.startsWith(`${code}/costs/`)).map((s) => {
      const name = s.file.split('/').pop();
      return [name.replace(/(-[\d.]+)?\.ifcx$/, ''), publish(`${code}/costs/${priceEdition}/${name}`, s.text)];
    }));
    const calc = `${JSON.stringify(calcPriceLibrary(library.costs(country), { country, edition: priceEdition }), null, 2)}\n`;
    const list = {
      country,
      name: Object.fromEntries(node.attributes['openaec::library::names'].map((n) => [n.language, n.text])),
      edition,
      date: document.header.timestamp.slice(0, 10),
      families: families.map((f) => items.get(f.family)),
      materials,
      costs: { edition: priceEdition, files: costs, openCalcStudio: publish(`${code}/costs/${priceEdition}/open-calc-studio.json`, calc) },
    };
    put(`api/v1/${code}/${edition}/index.json`, list);
    put(`api/v1/${code}/index.json`, list);
    return { country, name: list.name, latest: edition, url: `${code}/index.json` };
  });
  put('api/v1/index.json', { api: 'v1', countries: editions, schemas });

  cpSync(join(here, 'site'), join(target, 'library'), { recursive: true });
  for (const module of ['formula', 'geometry', 'engine', 'cost']) {
    // As .js: not every web server knows the .mjs file type.
    put(`core/${module}.js`, readText(join(here, 'src', `${module}.mjs`)).replaceAll(".mjs'", ".js'"));
  }
}

export function build({ check = false } = {}) {
  const library = loadLibrary();
  const problems = problemsOf(library);
  if (problems.length) return { problems, stale: [] };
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
  const result = build({ check: process.argv.includes('--check') });
  for (const problem of result.problems) console.error(problem);
  for (const file of result.stale) console.error(`${file}: does not match its source; run the build`);
  if (result.problems.length || result.stale.length) process.exitCode = 1;
  else console.log(result.target ? `${result.families} families written to ${result.target}` : 'Library is in order');
}
