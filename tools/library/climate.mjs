// Shapes for grilles, diffusers, dampers and air handling units.
// In a wall x runs along its width, the face of the wall is y = 0 with the room at -y, and
// z goes up from the bottom of the opening. In a ceiling or a floor its face is z = 0.
import { IFC, SFB, T, box, free, node, size, type } from './import-library-parts.mjs';
import { READ, yes } from './import-cranes.mjs';
import { row } from './import-cladding.mjs';
import { on, pose } from './machines.mjs';
import { upright } from './shapes.mjs';

export const ALU = 'metaal-aluminium';
export const ZINC = 'staal-thermisch-verzinkt';
export const SHEET = 'staal';
export const WOOL = 'isolatie-steenwol';
export const PLAIN = 'generiek';
export const WHITE = [0.95, 0.95, 0.94, 0.5];
export const DARK = [0.17, 0.18, 0.2, 0.4];
export const LIGHT = [0.84, 0.85, 0.84, 0.4];
export const GREY = [0.52, 0.55, 0.58, 0.4];

const PAGES = { waterloo: ['Waterloo', 'https://www.waterloo.nl/producten/'], verhulst: ['Verhulst', 'https://www.verhulst.com/producten/'], inteco: ['Inteco', 'https://www.inteco.nl/'], impklima: ['OC IMP Klima', 'https://oc-impklima.com/en/izdelek/'] };
export const from = (house, page, title, use) => ({ name: `${PAGES[house][0]}, ${title}`, url: `${PAGES[house][1]}${page}/`, consulted: READ, use });
/** One product, its article name starting with the company within the group that makes it. */
export const item = (nl, en, values, article, aliases, id, more = {}) => ({ ...type(nl, en, values, aliases, id), product: { manufacturer: 'Orange Climate', article }, ...more });
export const wide = (name, symbol, nl, en, value, minimum, maximum) => ({ ...free(name, symbol, nl, en, value, minimum), maximum });
export const no = (...a) => ({ ...yes(...a), default: { boolean: false } });
export const flag = (name, nl, en) => ({ name, symbol: name, kind: 'boolean', unit: '1', role: 'fixed', names: T(nl, en) });
export const many = (name, symbol, nl, en) => ({ name, symbol, kind: 'integer', unit: '1', role: 'computed', names: T(nl, en) });
export const whole = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
export const slope = (name, symbol, nl, en, value, minimum = 0, maximum = 90) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
export const steep = (name, symbol, nl, en) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'fixed', names: T(nl, en) });
export const length = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'computed', names: T(nl, en) });
const kilos = { kind: 'number', unit: 'kg' };
export const mass = { name: 'm', symbol: 'm', ...kilos, role: 'fixed', names: T('Gewicht', 'Weight') };
/** The weight that follows from the area b x h and a weight for each square metre. */
export const weighed = [{ name: 'g', symbol: 'g', kind: 'number', unit: 'kg/m2', role: 'fixed', names: T('Gewicht per oppervlak', 'Weight per area') }, { name: 'm', symbol: 'm', ...kilos, role: 'computed', names: T('Gewicht', 'Weight') }];
export const WEIGHT = { parameter: 'm', expression: 'g * b * h / 1000000' };
export const SPOTS = [wide('b', 'b', 'Breedte', 'Width', 600, 100, 2000), wide('h', 'h', 'Hoogte', 'Height', 300, 100, 2000)];

export const product = (id, name, text, ifc, options) => ({
  id, name, text, folder: '57-luchtbehandeling', category: 'ventilation', lod: 350, material: ALU, classification: [IFC(ifc), SFB(options.sfb ?? '57.1')], ...options,
  nodes: options.nodes.flat(9), preview: options.preview ?? options.types[0].id,
});

const texts = (loop) => loop.map(([x, y]) => ({ x: String(x), y: String(y) }));
/** What the section shows of a part that the model draws in another way. */
export const cut = (id, loop, material) => node(`${id}-snede`, 'region', { loops: loop }, { material });
export const square = ([y0, y1], [z0, z1]) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]];

/**
 * The frame of a grille in an opening b x h: a flange `ft` thick from `out` outside the opening
 * to `inn` inside it, and a neck `dp` deep behind it. `when` is a condition for the whole.
 */
export function frame(id, { b = 'b', h = 'h', out = 12.5, inn = 12.5, dp, ft = 2, nt = 1.5, at = 0, back = false, when, neck = true }, material = ALU) {
  const count = when ? `if(${when}, 2, 0)` : 2;
  const f = back ? [at, `${at} + ${ft}`] : [`${at} - ${ft}`, at];
  const place = `${id}-stand`;
  const sides = [
    box(`${id}-zij-1`, [`-(${out})`, inn], f, [inn, `${h} - (${inn})`], material), box(`${id}-zij-2`, [`${b} - (${inn})`, `${b} + ${out}`], f, [inn, `${h} - (${inn})`], material),
    ...(neck ? [box(`${id}-huls-zij-1`, [inn, `${inn} + ${nt}`], [at, `${at} + ${dp}`], [`${inn} + ${nt}`, `${h} - (${inn}) - ${nt}`], material), box(`${id}-huls-zij-2`, [`${b} - (${inn}) - ${nt}`, `${b} - (${inn})`], [at, `${at} + ${dp}`], [`${inn} + ${nt}`, `${h} - (${inn}) - ${nt}`], material)] : []),
  ];
  return [
    row(id, square(f, [`-(${out})`, inn]), { count, rise: `${h} - (${inn}) + ${out}`, x0: `-(${out})`, length: `${b} + 2 * (${out})` }, material),
    ...(neck ? [row(`${id}-huls`, square([at, `${at} + ${dp}`], [inn, `${inn} + ${nt}`]), { count, rise: `${h} - 2 * (${inn}) - ${nt}`, x0: inn, length: `${b} - 2 * (${inn})` }, material)] : []),
    ...(when ? [pose(place, { countX: `if(${when}, 1, 0)` }), ...on(place, ...sides)] : sides),
  ];
}

/** How many blades `s` apart, each taking up `rise`, fit in a height, and where the first one starts. */
export const fit = (high, rise, s) => `max(1, round((${high} - (${rise})) / (${s}) - 0.5) + 1)`;
export const start = (z, high, rise, s, n = 'n') => `(${z}) + (${high} - (${rise}) - (${n} - 1) * (${s})) / 2`;
/** A straight blade that rises by `up` over a depth d, t thick. */
export const slanted = (y, z, d, up, t) => [[y, z], [`${y} + ${d}`, `${z} + ${up}`], [`${y} + ${d}`, `${z} + ${up} + ${t}`], [y, `${z} + ${t}`]];
/** A blade with a drip at the front and a hook at the back, so that rain runs out. */
export const weather = (y, z, dy, dz, lip, t) => [[y, `${z} - ${lip}`], [`${y} + ${t}`, `${z} - ${lip}`], [`${y} + ${t}`, `${z} + ${t} * (${dz}) / (${dy})`], [`${y} + ${dy}`, `${z} + ${dz}`], [`${y} + ${dy}`, `${z} + ${dz} + ${lip}`], [`${y} + ${dy} - ${t}`, `${z} + ${dz} + ${lip}`], [`${y} + ${dy} - ${t}`, `${z} + (${dy} - ${t}) * (${dz}) / (${dy}) + ${t} * ((${dz}) / (${dy}) + 1.2)`], [y, `${z} + ${t} * ((${dz}) / (${dy}) + 1.2)`]];
/** A flat blade c wide that turns round its middle; at 0 degrees it stands upright and shuts. */
export const turning = (y, z, c, t, a) => [[-0.5, -0.5], [-0.36, -1], [0.36, -1], [0.5, -0.5], [0.5, 0.5], [0.36, 1], [-0.36, 1], [-0.5, 0.5]].map(([u, v]) => [`${y} + ${u} * (${c}) * sin(${a}) + ${v / 2} * (${t}) * cos(${a})`, `${z} + ${u} * (${c}) * cos(${a}) - ${v / 2} * (${t}) * sin(${a})`]);
/** Upright blades side by side, `depth` from y0, in the opening of a neck. */
export const uprights = (id, [y0, y1], [z0, z1], { count, first, step, t = 1.5 }, material = ALU) => row(id, square([y0, y1], [z0, z1]), { count: 1, x0: first, length: t, countX: count, stepX: step }, material);

/**
 * A field of holes: bars both ways, `pitch` apart. Upright, or lying with its face down.
 * The bars along x show as dashes in the section.
 */
export function holes(id, [x0, x1], [v0, v1], [at, t], { nx, nv, bar = 0.45, lying = false, when }, material) {
  const [w, v] = [`(${x1} - (${x0}))`, `(${v1} - (${v0}))`];
  const bv = `${bar} * ${v} / ${nv}`;
  const bx = `${bar} * ${w} / ${nx}`;
  const range = [at, `${at} + ${t}`];
  const dash = lying ? square([v0, `${v0} + ${bv}`], range) : square(range, [v0, `${v0} + ${bv}`]);
  const step = `(${v} - ${bv}) / (${nv} - 1)`;
  const place = `${id}-stand`;
  return [
    row(id, dash, { count: when ? `if(${when}, ${nv}, 0)` : nv, [lying ? 'step' : 'rise']: step, x0, length: w }, material),
    pose(place, { countX: when ? `if(${when}, ${nx}, 0)` : nx, stepX: `(${w} - ${bx}) / (${nx} - 1)` }),
    on(place, box(`${id}-dwars`, [x0, `${x0} + ${bx}`], lying ? [v0, v1] : [`${at} + 0.1`, `${at} + ${t} - 0.1`], lying ? [`${at} + 0.1`, `${at} + ${t} - 0.1`] : [v0, v1], material)),
  ];
}

/** A round body about the z axis with its section; corners are height and radius. */
export function spun(id, corners, material, { dy = 0, dz = 0 } = {}) {
  const solid = corners[0][1] === 0 && corners.at(-1)[1] === 0;
  const put = (s) => corners.map(([z, r]) => [`${dy} + ${s} * (${r})`, `${dz} + ${z}`]);
  return [node(id, 'turnUp', { section: corners, dy, dz }, { material }), ...(solid ? [cut(id, [...put(1), ...put(-1).slice(1, -1).reverse()], material)] : [cut(`${id}-a`, put(1), material), cut(`${id}-b`, put(-1), material)])];
}
/** Sheet metal that turns round the z axis: a path of heights and radii, moved by dz and dr for its thickness. */
export const shell = (path, dz, dr) => [...path, ...path.slice().reverse().map(([z, r]) => [`${z} + ${dz}`, `${r} + ${dr}`])];
export const ringOf = (r, n = 40, [x, y] = [0, 0]) => Array.from({ length: n }, (_, i) => (i * 2 * Math.PI) / n).map((a) => [`${x} + ${Math.cos(a).toFixed(5)} * (${r})`, `${y} + ${Math.sin(a).toFixed(5)} * (${r})`]);
export const field = (x, y) => [[`-(${x})`, `-(${y})`], [x, `-(${y})`], [x, y], [`-(${x})`, y]];
/** A lying plate with a hole, and both halves of its section. */
export const holed = (id, half, r, z, t, material) => [upright(id, [field(half, half), ringOf(r)], z, t, material), cut(`${id}-a`, square([`-(${half})`, `-(${r})`], [z, `${z} + ${t}`]), material), cut(`${id}-b`, square([r, half], [z, `${z} + ${t}`]), material)];
/** An open box of sheet metal over a ceiling: four walls and a lid. */
export function hood(id, half, [z0, z1], material, t = 1) {
  const [n, p] = [`-(${half})`, `(${half})`];
  return [
    row(id, square([n, `${n} + ${t}`], [z0, `${z1} - ${t}`]), { count: 2, step: `2 * ${p} - ${t}`, x0: n, length: `2 * ${p}` }, material), row(`${id}-deksel`, square([n, half], [`${z1} - ${t}`, z1]), { count: 1, x0: n, length: `2 * ${p}` }, material),
    box(`${id}-zij-1`, [n, `${n} + ${t}`], [`${n} + ${t}`, `${p} - ${t}`], [z0, `${z1} - ${t}`], material), box(`${id}-zij-2`, [`${p} - ${t}`, half], [`${n} + ${t}`, `${p} - ${t}`], [z0, `${z1} - ${t}`], material),
  ];
}
/** The colours of parts, also where a section draws them on their own. */
export const painted = (colours) => Object.fromEntries(Object.entries(colours).flatMap(([id, c]) => [[id, c], ...['zij', 'huls', 'huls-zij', 'dwars', 'deksel'].map((p) => [`${id}-${p}`, c])]));
export const tidy = (families) => families.map((f) => {
  // A colour for a part that a component does not have is left out.
  const parts = new Set(f.nodes.flatMap((n) => [n.id, n.id.replace(/-\d+$/, '')]));
  const known = (colours) => Object.fromEntries(Object.entries(colours).filter(([id]) => parts.has(id)));
  return { ...f, ...(f.colours ? { colours: known(f.colours) } : {}), types: f.types.map((t) => (t.colours ? { ...t, colours: known(t.colours) } : t)) };
});
export { SFB, T, box, free, node, on, pose, row, size, upright, yes };
