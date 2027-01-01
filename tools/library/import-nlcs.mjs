// Writes NLCS, the Dutch CAD standard for civil works, as one IFCX document: how a layer is named,
// the pen of every object in each status, line types with their shapes, hatches, colours and the
// names of the symbols. The tables come from the publication of NLCS 5.02, licensed under CC BY 4.0
// (sources/nlcs/NOTICE.md). The list of codes for the components is written by import-codes.mjs.
//   node tools/library/import-nlcs.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { NLCS } from './src/coding.mjs';
import { SCHEMA_ID, header, serialize, sha256 } from './src/ifcx.mjs';

const VERSION = '1.0.0';
const DATE = '2026-12-31';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const read = (name) => readFileSync(new URL(`./sources/nlcs/${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const rows = (name) => { const [head, ...rest] = read(`${name}.tsv`).trimEnd().split('\n').map((l) => l.split('\t')); return rest.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))); };
const round = (v) => Math.round(v * 1000) / 1000 + 0;

// --- Shapes ---------------------------------------------------------------------------------------
/** The steps of an arc through two points with a bulge of b / 127, as a CAD shape writes it. */
function bulged([x0, y0], [x1, y1], b) {
  const angle = 4 * Math.atan(b / 127);
  if (Math.abs(angle) < 1e-6) return [[x1, y1]];
  const chord = Math.hypot(x1 - x0, y1 - y0);
  const r = chord / 2 / Math.sin(angle / 2);
  const h = r * Math.cos(angle / 2);
  const [cx, cy] = [(x0 + x1) / 2 - (h * (y1 - y0)) / chord, (y0 + y1) / 2 + (h * (x1 - x0)) / chord];
  const start = Math.atan2(y0 - cy, x0 - cx);
  const n = Math.max(2, Math.ceil(Math.abs(angle) / (Math.PI / 12)));
  return Array.from({ length: n }, (_, i) => start + (angle * (i + 1)) / n).map((a) => [cx + Math.abs(r) * Math.cos(a), cy + Math.abs(r) * Math.sin(a)]);
}
const STEP = [[1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [-0.5, 1], [-1, 1], [-1, 0.5], [-1, 0], [-1, -0.5], [-1, -1], [-0.5, -1], [0, -1], [0.5, -1], [1, -1], [1, -0.5]];
/** The shapes of a .shp file: the lines that the pen draws for each, by name. */
export function shapesOf(text) {
  const shapes = new Map();
  const byNumber = new Map();
  for (const part of text.split(/^\*/m).slice(1)) {
    const [head, ...body] = part.split('\n');
    const [number, , name] = head.trim().split(',');
    // A number that starts with a nought is hexadecimal.
    const value = (s) => { const [, sign, digits] = /^(-?)(.*)$/.exec(s); const v = /^0./.test(digits) ? parseInt(digits, 16) : Number(digits); return sign ? -v : v; };
    // The comma at the end of a line is sometimes left out.
    const codes = body.join(',').replace(/[()\s]/g, '').split(',').filter(Boolean).map(value);
    byNumber.set(value(number), codes);
    shapes.set(name, codes);
  }
  const drawn = (codes, pen) => {
    let i = 0;
    const next = () => codes[i++];
    const to = (p) => { pen.at = p; if (pen.down) pen.line.push(p); };
    const move = (dx, dy) => to([pen.at[0] + dx * pen.scale, pen.at[1] + dy * pen.scale]);
    const lift = () => { if (pen.line.length > 1) pen.lines.push(pen.line); pen.line = [pen.at]; };
    const arc = (dx, dy, b) => { const from = pen.at; const end = [from[0] + dx * pen.scale, from[1] + dy * pen.scale]; for (const p of bulged(from, end, b)) to(p); pen.at = end; };
    while (i < codes.length) {
      const code = next();
      if (code === 0) break;
      if (code === 1) { lift(); pen.down = true; } else if (code === 2) { lift(); pen.down = false; } else if (code === 3) pen.scale /= next(); else if (code === 4) pen.scale *= next(); else if (code === 5) pen.stack.push(pen.at); else if (code === 6) { lift(); pen.at = pen.stack.pop(); pen.line = [pen.at]; } else if (code === 7) drawn(byNumber.get(next()), pen);
      else if (code === 8) move(next(), next());
      else if (code === 9) for (;;) { const [dx, dy] = [next(), next()]; if (!dx && !dy) break; move(dx, dy); }
      else if (code === 10) {
        // An arc in eighths of a circle: the radius, then the first eighth and how many of them.
        const r = next() * pen.scale; const way = next(); const [first, count] = [(Math.abs(way) >> 4) & 7, (Math.abs(way) & 7) || 8];
        const start = (first * Math.PI) / 4; const [cx, cy] = [pen.at[0] - r * Math.cos(start), pen.at[1] - r * Math.sin(start)];
        for (let k = 1; k <= count * 3; k += 1) { const a = start + (Math.sign(way) * k * Math.PI) / 12; to([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      } else if (code === 12) arc(next(), next(), next());
      else if (code === 13) for (;;) { const [dx, dy] = [next(), next()]; if (!dx && !dy) break; arc(dx, dy, next()); }
      else if (code > 15) { const [dx, dy] = STEP[code & 15]; move(dx * (code >> 4), dy * (code >> 4)); } else throw new Error(`unknown shape code ${code}`);
    }
    return pen;
  };
  return new Map([...shapes].map(([name, codes]) => { const pen = drawn(codes, { at: [0, 0], scale: 1, down: true, line: [[0, 0]], lines: [], stack: [] }); if (pen.line.length > 1) pen.lines.push(pen.line); return [name, pen.lines.map((l) => l.map(([x, y]) => [round(x), round(y)]))]; }));
}

// --- Line types and hatches ---------------------------------------------------------------------
/** The pieces of a line type: a dash, a gap (negative), a dot (0), or a text or shape on the line. */
export function piecesOf(pattern) {
  if (!pattern) return [];
  const pieces = pattern.replace(/^A,/, '').match(/\[[^\]]*\]|[^,[\]]+/g) ?? [];
  return pieces.map((piece) => {
    if (!piece.startsWith('[')) { const v = Number(piece); if (!Number.isFinite(v)) throw new Error(`${piece} is not a length`); return { length: v }; }
    const [, what, , rest = ''] = /^\[("[^"]*"|[^,]+),([^,\]]+),?(.*)\]$/.exec(piece);
    const more = Object.fromEntries(rest.split(',').filter(Boolean).map((p) => p.split('=')).map(([k, v]) => [k.trim().toLowerCase(), Number(v)]));
    return { ...(what.startsWith('"') ? { text: what.slice(1, -1) } : { shape: what }), scale: more.s ?? 1, ...(more.x ? { x: more.x } : {}), ...(more.y ? { y: more.y } : {}), ...(more.r ? { rotation: more.r } : {}) };
  });
}
/** The families of lines of a hatch: direction, a point, the step to the next line, and dashes. */
// The table has a stray apostrophe before some minus signs, and spaces after some commas.
export const linesOf = (text) => text.replaceAll("'", '').replace(/\s*,\s*/g, ',').split(' ').filter(Boolean).map((line) => {
  const [angle, x, y, dx, dy, ...dashes] = line.split(',').map(Number);
  if (![angle, x, y, dx, dy, ...dashes].every(Number.isFinite)) throw new Error(`${line} is not a line of a hatch`);
  return { angle, base: [x, y], step: [dx, dy], ...(dashes.length ? { dashes } : {}) };
});

const STATUS_KEYS = { N: 'n', B: 'b', T: 't', V: 'v' };
/** The pens of an object, each with the statuses that share it. */
function pensOf(o) {
  const pens = new Map();
  for (const [status, k] of Object.entries(STATUS_KEYS)) {
    if (!o[`lt_${k}`] && !(Number(o[`lw_${k}`]) > 0)) continue;
    const pen = { lineweight: Number(o[`lw_${k}`]), colour: Number(o[`kl_${k}`]), linetype: o[`lt_${k}`] };
    const key = JSON.stringify(pen);
    pens.set(key, { statuses: [...(pens.get(key)?.statuses ?? []), status], ...pen });
  }
  return [...pens.values()];
}
export function build() {
  const names = ['objects', 'linetypes', 'hatches', 'symbols', 'colors', 'lineweights', 'statuses', 'disciplines', 'groups', 'libraries'];
  const clean = (name) => name.replace(/[A-Z]{2}(?=[a-z])/, (m) => m[0] + m[1].toLowerCase()).replace(/(?<=[a-z])[A-Z]/g, (c) => c.toLowerCase()).replace(/(kerende|ische|beveiligings)(constructies|voorzieningen)$/, (_, a, b) => (a === 'beveiligings' ? a + b : `${a} ${b}`));
  const libraries = rows('libraries').map((l) => ({ kind: l.kind, code: l.code, name: clean(l.name) }));
  const shapes = shapesOf(read('shapes.shp'));
  const linetypes = rows('linetypes').map((l) => ({ name: l.name, ...(l.group ? { group: l.group } : {}), ...(l.pattern ? { definition: l.pattern } : {}), pieces: piecesOf(l.pattern) }));
  // The line types do not always write the name of a shape in the same case as the shape itself.
  const known = new Map([...shapes.keys()].map((n) => [n.toUpperCase(), n]));
  for (const piece of linetypes.flatMap((l) => l.pieces)) if (piece.shape) piece.shape = known.get(piece.shape.toUpperCase()) ?? piece.shape;
  const used = new Set(linetypes.flatMap((l) => l.pieces.flatMap((p) => p.shape ?? [])));
  const path = '/library/shared/nlcs';
  return serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      attributes: {
        'openaec::label': NLCS.system,
        'openaec::library::names': T('Nederlandse CAD Standaard', 'Dutch CAD standard'),
        'openaec::library::provenance': {
          source: 'NLCS 5.02, DigiGO', sourceSha256: sha256(names.map((n) => read(`${n}.tsv`)).join('')), rights: 'licensed',
          sources: [{ name: 'NLCS 5.02, tabellen, lijntypen en arceringen', url: NLCS.uri, consulted: DATE, use: 'Objecten, statussen, disciplines, kleuren, lijndikten, lijntypen, arceringen en de namen van de symbolen' }],
          note: 'De tabellen zijn ingekort en omgezet naar IFCX. Vormen in een lijntype staan als lijnen. De symbolen zelf staan bij de bron.',
        },
        'openaec::library::cadstandard': {
          system: NLCS.system, version: '5.02', uri: NLCS.uri, licence: 'CC BY 4.0',
          statuses: rows('statuses').map((s) => ({ code: s.code, name: s.description, shownAs: s.shown_as })),
          disciplines: rows('disciplines').map((d) => ({ code: d.code, name: (({ 'ondergrondse infrast': 'ondergrondse infrastructuur', contructies: 'constructies' })[d.name] ?? d.name) || 'geen', description: d.description })),
          groups: rows('groups').map((g) => ({ code: g.code, name: clean(g.description) })),
          lineweights: rows('lineweights').map((w) => ({ width: Number(w.width), ...(w.thinner ? { thinner: Number(w.thinner) } : {}), ...(w.thicker ? { thicker: Number(w.thicker) } : {}) })),
          colours: rows('colors').map((c) => ({ number: Number(c.number), hex: c.hex })),
          libraries,
          shapes: [...shapes].filter(([name]) => used.has(name)).map(([name, lines]) => ({ name, lines })),
          linetypes,
          hatches: rows('hatches').map((h) => ({ name: h.name, library: h.library, description: h.description, scale: Number(h.scale) || 1, lines: linesOf(h.lines) })),
          // The pen of an object in each status; a status that the table leaves out is not used.
          objects: rows('objects').map((o) => ({
            code: `${o.group}-${o.name}`, ...(o.element ? { elements: o.element.split('/') } : {}), ...(o.discipline && o.discipline !== '**' ? { discipline: o.discipline } : {}),
            pens: pensOf(o),
          })),
          symbols: rows('symbols').map((s) => ({ name: s.name, library: s.library, ...(s.file ? { file: s.file } : {}) })),
        },
      },
    }],
  });
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-nlcs.mjs')) writeFileSync(new URL('../../library/shared/codes/nlcs-standard.ifcx', import.meta.url), build());
