// Shapes that the importers of fasteners and of cast-in items share. A fastener lies along x:
// the face it presses on is x = 0, its shank runs to +x and what stands out goes to -x.
import { readFileSync } from 'node:fs';
import { node } from './import-library-parts.mjs';

export const ZINC = 'staal-thermisch-verzinkt';
export const STEEL = 'staal';
export const STAINLESS = 'staal-rvs';
export const NYLON = 'kunststof-nylon';
export const FASTENER = 'IfcMechanicalFastener';

/** The sizes that were read, by name: each row as an object, with the pages they come from. */
export function sizesOf(file) {
  const all = JSON.parse(readFileSync(new URL(`sources/fasteners/${file}.json`, import.meta.url), 'utf8'));
  return (name) => { const { columns, rows, sources } = all[name]; return { rows: rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]]))), sources }; };
}

export const turn = (id, corners, material = ZINC, place = {}, more = {}) => node(id, 'turn', { section: corners, ...place }, { material, ifc: FASTENER, ...more });
/** A ring or tube from x0 to x1 with a bore, both as radii. */
export const tube = (id, x0, x1, bore, r, material, place, more) => turn(id, [[x0, bore], [x0, r], [x1, r], [x1, bore]], material, place, more);
export const rod = (id, x0, x1, r, material, place, more) => turn(id, [[x0, 0], [x1, 0], [x1, r], [x0, r]], material, place, more);
/** A shank with a thread of length b at its end; b may take up all of it. */
export const shank = (id, l, b, material = ZINC, { d = 'd', from = 0, place, tip = 0.1 } = {}) => turn(id, [[from, 0], [l, 0], [l, `${0.5 - tip} * ${d}`], [`${l} - ${tip} * ${d}`, `${d} / 2`], [`max(${from}, ${l} - (${b}))`, `${d} / 2`], [`max(${from}, ${l} - (${b}))`, `0.499 * ${d}`], [from, `0.499 * ${d}`]], material, { ...place, thread: d });

/** Six flat sides round a body, s across the flats, its corners taken off at the ends named by `ends`. */
const cone = [[0, 0.475], [0.06, 0.5774]];
export function hexagon(id, x0, x1, s, { bore = 0, material = ZINC, ends = [true, true], thread, place } = {}) {
  const first = ends[0] ? cone.map(([x, r]) => [`${x0} + ${x} * ${s}`, `${r} * ${s}`]) : [[x0, `0.5774 * ${s}`]];
  const last = ends[1] ? cone.toReversed().map(([x, r]) => [`${x1} - ${x} * ${s}`, `${r} * ${s}`]) : [[x1, `0.5774 * ${s}`]];
  return turn(id, [[x0, bore], ...first, ...last, [x1, bore]], material, { across: s, ...(thread ? { thread } : {}), ...place });
}
export const nut = (id, x0, m, s, options = {}) => hexagon(id, x0, `${x0} + ${m}`, s, { bore: 'd / 2', thread: 'd', ...options });

/** Points on an arc as formulas, r a formula, angles in degrees; x along the first axis. */
export const arc = (cx, cz, r, from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => ((from + ((to - from) * i) / n) * Math.PI) / 180).map((a) => [`${cx} + ${Math.cos(a).toFixed(5)} * (${r})`, `${cz} + ${Math.sin(a).toFixed(5)} * (${r})`]);
/** A ring of round wire in the x-z plane, its middle at x. */
export const loop = (id, x, r, t, material = ZINC) => node(id, 'turn', { section: arc(0, r, t, 0, 337.5, 15), dx: x }, { material, axis: 'y', ifc: FASTENER });
export const wire = (id, path, d, material = ZINC, { r = 0, di = 0, y = 0, dz = 0, dx = 0 } = {}) => node(id, 'bar', { path, d, di, r, y, count: 1, step: 0, dx, dz }, { material, ifc: FASTENER });
