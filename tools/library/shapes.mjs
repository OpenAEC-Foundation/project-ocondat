// Shapes that the importers of sanitary ware and equipment share. The finished wall is
// y = 0; a thing on the wall comes towards the viewer, to -y.
import { node } from './import-library-parts.mjs';

export const WHITE = 'keramiek';
export const CHROME = 'metaal';
export const PLAIN = 'generiek';
export const ZINC = 'staal-thermisch-verzinkt';
export const STEEL = 'staal-rvs';
export const PLAIN_NOTE = 'Een algemene vorm; de vorm van een echt product wijkt af.';

/** One ring of a smooth body: height, back and front, width, and how square its back and front are. */
export const ring = (z, back, front, w, nb = 2, nf = nb, middle = 0) => { const [zb, zf] = Array.isArray(z) ? z : [z, z]; return [[zb, zf], [back, front], [w, middle], [nb, nf]]; };
export const loft = (id, rings, material, ends) => ({ id, type: 'loft@1', inputs: [{ name: 'rings', loops: rings.map((r) => r.map(([x, y]) => ({ x: String(x), y: String(y) }))) }, { name: 'material', text: material }, ...(ends ? [{ name: 'ends', text: ends }] : [])] });
/** A bar along x and z, or with `out` along y and z: its path then has y first. */
export const bar = (id, path, d, material, { r = 0, di = 0, out = false, dx = 0, dy = 0, dz = 0 } = {}) => node(id, 'bar', { path, d, di, r, y: 0, count: 1, step: 0, dx, dy, dz }, { material, ...(out ? { axis: 'y' } : {}) });
export const post = (id, corners, material, { dx = 0, dy = 0, dz = 0 } = {}) => node(id, 'turnUp', { section: corners, dx, dy, dz }, { material });
/** A round body that stands out of the wall: corners as y and radius. */
export const knob = (id, corners, material, { dx = 0, dy = 0, dz = 0 } = {}) => node(id, 'turn', { section: corners, dx, dy, dz }, { material, axis: 'y' });
/** A sheet or plate with an outline in x (mirrored) and z, from y0 over t. */
export const plate = (id, corners, y0, t, material, dz = 0) => [node(`${id}-vorm`, 'outline', { loops: corners }), node(`${id}-plaats`, 'place', { dx: 0, dy: 0 }, { profile: `${id}-vorm` }), node(id, 'piece', { x0: y0, length: t, dz }, { profile: `${id}-plaats`, material, axis: 'y' })];
const whole = (v) => (/[-+]/.test(String(v).slice(1)) ? `(${v})` : v);
export const rounded = (b, h, r) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sy, q]) => Array.from({ length: 7 }, (_, i) => ((q + i / 6) * Math.PI) / 2).map((a) => [`${sx} * (${whole(b)} / 2 - ${r}) + ${(Math.cos(a)).toFixed(6)} * ${r}`, `${sy} * (${whole(h)} / 2 - ${r}) + ${(Math.sin(a)).toFixed(6)} * ${r}`]));
/** A sheet with holes, its outlines in x and z, from y0 over t. */
export const sheet = (id, loops, y0, t, material, dz, dx = 0) => [{ id: `${id}-vorm`, type: 'outline@1', inputs: [{ name: 'loops', loops: loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) }))) }] }, node(id, 'piece', { x0: y0, length: t, dx, dz }, { profile: `${id}-vorm`, material, axis: 'y' })];
export const rect = (x, z) => [[`-(${x})`, `-(${z})`], [x, `-(${z})`], [x, z], [`-(${x})`, z]];
/** The same along x: an outline in y and z with holes, from x0 over a length. */
export const prism = (id, loops, x0, length, material, dy = 0, dz = 0) => [{ id: `${id}-vorm`, type: 'outline@1', inputs: [{ name: 'loops', loops: loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) }))) }] }, node(id, 'piece', { x0, length, dy, dz }, { profile: `${id}-vorm`, material })];
/** A block with rounded corners, `n` says how square; its edges at the top and bottom are eased by e. */
export const soft = (id, w, [back, front], [z0, z1], material, { n = 12, e = 6, x = 0 } = {}) => loft(id, [ring(z0, `${back} - ${e}`, `${front} + ${e}`, `${w} - ${2 * e}`, n, n, x), ring(`${z0} + ${e}`, back, front, w, n, n, x), ring(`${z1} - ${e}`, back, front, w, n, n, x), ring(z1, `${back} - ${e}`, `${front} + ${e}`, `${w} - ${2 * e}`, n, n, x)], material);
