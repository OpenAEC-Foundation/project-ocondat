// Paints and short forms for components that are made in many sizes. A part takes the name of a
// paint instead of a material; `dressed` turns that into a material and a colour.
import { node, on, pose } from './climate.mjs';
import { both, make, range } from './import-loose-building.mjs';
import { type } from './import-library-parts.mjs';
import { post, soft } from './shapes.mjs';

/** Material, colour, how much it shines and the render material. */
export const PAINTS = {
  oak: ['hout', 0.66, 0.49, 0.3, 0.4, 'hout-eiken'], walnut: ['hout', 0.33, 0.21, 0.13, 0.45, 'hout-noten'], pine: ['hout-vuren', 0.8, 0.63, 0.41, 0.3, 'hout-vuren'], ply: ['hout-plaatmateriaal-multiplex', 0.74, 0.58, 0.38, 0.4, 'hout-plaatmateriaal-multiplex'],
  white: ['generiek', 0.93, 0.93, 0.92, 0.6, 'lak-wit'], cream: ['generiek', 0.86, 0.82, 0.74, 0.3, 'lak-gebroken-wit'], pale: ['generiek', 0.8, 0.81, 0.8, 0.5, 'lak-lichtgrijs'], grey: ['generiek', 0.5, 0.52, 0.54, 0.5, 'lak-middengrijs'], dark: ['generiek', 0.17, 0.18, 0.2, 0.5, 'lak-antraciet'], black: ['generiek', 0.05, 0.05, 0.055, 0.65, 'lak-zwart'],
  cloth: ['generiek', 0.42, 0.46, 0.5, 0.05, 'wolstof-grijs'], sand: ['generiek', 0.72, 0.65, 0.54, 0.05, 'linnen-naturel'], navy: ['generiek', 0.14, 0.21, 0.33, 0.05, 'wolstof-blauw'], moss: ['generiek', 0.32, 0.38, 0.27, 0.05, 'vilt-groen'], hide: ['generiek', 0.36, 0.2, 0.12, 0.5, 'leer-cognac'], teal: ['generiek', 0.12, 0.42, 0.43, 0.3, 'lak-saliegroen'],
  red: ['generiek', 0.72, 0.1, 0.08, 0.55, 'lak-signaalrood'], blue: ['generiek', 0.1, 0.27, 0.5, 0.55, 'lak-donkerblauw'], green: ['generiek', 0.16, 0.42, 0.25, 0.5, 'lak-donkergroen'], yellow: ['generiek', 0.94, 0.7, 0.08, 0.55, 'lak-machinegeel'], orange: ['generiek', 0.9, 0.4, 0.07, 0.55, 'lak-oranje'], skin: ['generiek', 0.72, 0.68, 0.64, 0.2],
  steel: ['staal', 0.6, 0.62, 0.65, 0.65, 'rvs-geborsteld'], coated: ['staal', 0.15, 0.16, 0.18, 0.55, 'poedercoating-antraciet'], enamel: ['staal', 0.9, 0.9, 0.89, 0.65, 'staal-gelakt'], iron: ['staal-gietijzer', 0.1, 0.1, 0.105, 0.4, 'staal-gietijzer'], chrome: ['staal-rvs', 0.83, 0.85, 0.87, 0.85, 'chroom'], zinc: ['staal-thermisch-verzinkt', 0.68, 0.7, 0.71, 0.55, 'staal-thermisch-verzinkt'], alu: ['metaal-aluminium', 0.77, 0.79, 0.81, 0.65, 'aluminium-geanodiseerd'], brass: ['metaal-messing', 0.78, 0.6, 0.27, 0.7, 'messing-gepolijst'],
  glass: ['glas', 0.62, 0.76, 0.8, 0.95, 'glas-helder'], pane: ['glas', 0.1, 0.15, 0.19, 0.92], lit: ['glas', 0.98, 0.95, 0.84, 0.8, 'lampglas-helder'], water: ['generiek', 0.2, 0.52, 0.66, 0.92], rubber: ['epdm', 0.06, 0.06, 0.065, 0.15, 'rubber'], china: ['keramiek', 0.95, 0.95, 0.94, 0.85, 'keramiek'], stone: ['beton', 0.62, 0.61, 0.58, 0.15, 'beton'], cast: ['beton-prefab', 0.7, 0.69, 0.66, 0.2, 'beton-prefab'], leaf: ['beplanting', 0.2, 0.4, 0.17, 0.15, 'beplanting'],
};

/** The nodes with real materials, and the colour of each part. */
export function dressed(parts) {
  const paints = new Map();
  const nodes = parts.flat(9).filter(Boolean).map((n) => {
    const paint = n.inputs.find((i) => i.name === 'material')?.text;
    if (!PAINTS[paint]) return n;
    paints.set(n.id, paint);
    return { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: PAINTS[paint][0] } : i)) };
  });
  const shared = new Map();
  for (const [id, paint] of paints) { const base = id.replace(/-\d+$/, ''); shared.set(base, (shared.get(base) ?? new Set()).add(paint)); }
  return { nodes, colours: Object.fromEntries([...paints].map(([id, paint]) => { const base = id.replace(/-\d+$/, ''); return [shared.get(base).size > 1 ? id : base, PAINTS[paint].slice(1)]; })) };
}

const OWN = 'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.';
/** A component of painted parts; `read` is false for one that comes from no older library. */
export const ware = (kind, id, name, text, parameters, parts, types, { note = '', read = true, colours: more = {}, ...rest } = {}) => {
  const { nodes, colours } = dressed(parts);
  return make(id, kind, name, text, parameters, nodes, types, `${OWN}${note && ` ${note}`}`, read ? 'Het soort onderdeel' : '', { colours: { ...colours, ...more }, ...rest });
};
const nl = (v) => String(v).replace('.', ',');
/** Types named after their sizes: a row has a value for each key, and may end with words of its own. */
export const sized = ([dutch, english], keys, rows, words = [], more = {}) => rows.map((row) => {
  const values = Object.fromEntries(keys.map((k, i) => [k, row[i]]));
  const [[nlWord, enWord] = [], extra = {}] = row.slice(keys.length);
  const label = row.slice(0, keys.length).filter((v) => typeof v === 'number').map(nl).join(' x ');
  const id = [label.replaceAll(' x ', 'x').replaceAll(',', '-'), nlWord?.toLowerCase().replace(/[^a-z0-9]+/g, '-')].filter(Boolean).join('-');
  return type(`${dutch}${nlWord ? `, ${nlWord},` : ''} ${label}`, `${english}${enWord ? `, ${enWord},` : ''} ${label}`, { ...more, ...values, ...extra }, [label.replaceAll(' x ', 'x'), ...words], id);
});

/** The same four times: at both sides x and at the front and back y. */
export const four = (f) => both((s, i) => both((q, k) => f(s, q > 0 ? 0 : 1, 2 * i + k + 1)));
/** Four square legs under a top w wide, between y0 (back) and y1 (front). */
export const legs = (id, w, [y0, y1], [z0, z1], t, paint, inset = 0) => four((s, front, n) => node(`${id}-${n}`, 'box', {
  x0: `${s} * ((${w}) / 2 - ${inset} - ${t} / 2) - ${t} / 2`, x1: `${s} * ((${w}) / 2 - ${inset} - ${t} / 2) + ${t} / 2`,
  ...(front ? { y0: `${y1} + ${inset}`, y1: `${y1} + ${inset} + ${t}` } : { y0: `${y0} - ${inset} - ${t}`, y1: `${y0} - ${inset}` }), z0, z1,
}, { material: paint }));
export const can = (id, z0, z1, d, paint, at) => post(id, [[z0, 0], [z0, `(${d}) / 2`], [z1, `(${d}) / 2`], [z1, 0]], paint, at);
/** Parts in a row; `values` are those of a pose. */
export const set = (id, values, ...parts) => [pose(id, values), ...on(id, ...parts)];
/** A row of n parts along x, evenly over the width w, each in the middle of its own space. */
export const spread = (id, n, w, ...parts) => set(id, { countX: n, stepX: `(${w}) / (${n})`, dx: `(${w}) / (${n}) / 2 - (${w}) / 2` }, ...parts);
/** A cushion n times along x. */
export const cushions = (id, n, w, y, z, paint, more) => spread(`${id}-rij`, n, w, soft(id, `(${w}) / (${n}) - 12`, y, z, paint, { n: 7, e: 25, ...more }));
export { both, make, range, type };
