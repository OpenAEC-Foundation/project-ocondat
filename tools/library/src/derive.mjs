// The drawings and models of the components, made by several processes at once. A result is kept in the temporary
// folder under the hash of all that it is made from (the code, the materials, the hatches and the component itself),
// so what has not changed is not made again. Set LIBRARY_FRESH=1 to make everything anew.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, freemem, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFamily } from './engine.mjs';
import { representations } from './ifcx.mjs';

const here = fileURLToPath(import.meta.url);
const hash = (...parts) => { const h = createHash('sha256'); for (const p of parts) h.update(p).update('\0'); return h.digest('hex'); };
const CACHE = join(tmpdir(), 'openaec-library');
const NAMES = ['3d.ifcx', '2d.ifcx'];
const DAY = 86_400_000;

const make = ({ text, document, family }, { materials, materialsId, hatches }) => representations(family, document, text, materials, materialsId, hatches);

/** The drawing is written last: when it is there, the result is whole. */
function keep(folder, key, made) {
  for (const name of NAMES) {
    if (made[name] === undefined) continue;
    const path = join(folder, `${key}.${name}`);
    writeFileSync(`${path}.${process.pid}`, made[name]);
    // Two processes can make the same result at once, and Windows refuses to replace a file that is being read.
    try { renameSync(`${path}.${process.pid}`, path); } catch (e) { rmSync(`${path}.${process.pid}`, { force: true }); if (!existsSync(path)) throw e; }
  }
}

function kept(folder, key) {
  if (!existsSync(join(folder, `${key}.2d.ifcx`))) return null;
  return Object.fromEntries([...NAMES].reverse().filter((n) => existsSync(join(folder, `${key}.${n}`))).map((n) => [n, readFileSync(join(folder, `${key}.${n}`), 'utf8')]));
}

/** What every component is made with, and the folder for results of this code with these materials. */
function setting(library) {
  const shared = { materials: library.materials, materialsId: library.materialSource.document.header.id, hatches: library.hatches };
  const told = JSON.stringify({ ...shared, materials: [...shared.materials], hatches: [...shared.hatches] });
  const code = readdirSync(dirname(here)).filter((f) => f.endsWith('.mjs')).sort().map((f) => `${f}\n${readFileSync(join(dirname(here), f), 'utf8')}`);
  return { shared, told, folder: join(CACHE, hash(process.version, told, ...code).slice(0, 24)) };
}

/** Makes what is not there yet, with several processes, before the library is written or checked. */
export async function prepare(library) {
  const { told, folder } = setting(library);
  mkdirSync(folder, { recursive: true });
  // Results of older code are of no use after a day.
  for (const other of readdirSync(CACHE)) if (join(CACHE, other) !== folder && Date.now() - statSync(join(CACHE, other)).mtimeMs > DAY) rmSync(join(CACHE, other), { recursive: true, force: true });
  const waiting = library.families.filter((f) => process.env.LIBRARY_FRESH || !existsSync(join(folder, `${hash(f.text)}.2d.ifcx`))).sort((a, b) => b.text.length - a.text.length).map((f) => join(library.root, f.file));
  // A process needs about a gigabyte; a few cores stay free for the rest of the computer.
  const count = Math.max(1, Math.min(waiting.length >> 3, 12, availableParallelism() - 4, Math.floor(freemem() / 1.2e9)));
  if (waiting.length < 8) return;
  const work = mkdtempSync(join(CACHE, 'work-'));
  try {
    await Promise.all(Array.from({ length: count }, (_, i) => new Promise((done, failed) => {
      const task = join(work, `${i}.json`);
      writeFileSync(task, JSON.stringify({ folder, told, files: waiting.filter((_, k) => k % count === i) }));
      const child = spawn(process.execPath, [here, task], { stdio: ['ignore', 'inherit', 'inherit'] });
      child.on('error', failed);
      child.on('exit', (exit) => (exit === 0 ? done() : failed(new Error(`Making the drawings stopped with ${exit}`))));
    })));
  } finally { rmSync(work, { recursive: true, force: true }); }
}

/** A function that gives the documents of a component, kept or made on the spot. */
export function maker(library) {
  const { shared, folder } = setting(library);
  mkdirSync(folder, { recursive: true });
  return (source) => {
    const key = hash(source.text);
    const earlier = kept(folder, key);
    if (earlier) return earlier;
    const made = make(source, shared);
    keep(folder, key, made);
    return made;
  };
}

// As a process of its own: the components of one task.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2]) {
  const { folder, told, files } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const { materials, materialsId, hatches } = JSON.parse(told);
  const shared = { materials: new Map(materials), materialsId, hatches: new Map(hatches) };
  for (const file of files) {
    const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const document = JSON.parse(text);
    keep(folder, hash(text), make({ text, document, family: readFamily(document) }, shared));
  }
}
