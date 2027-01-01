// Better models for building parts that this library already had as plain blocks: foundations,
// retaining walls, precast concrete, doors, hatches, railings, fences and bridge parts.
//   node tools/library/import-upgrade-building.mjs
// The component keeps what others may have linked to: its folder, names, types, aliases, sources and
// parameters are read from its present file. Only its shape, its note and extra settings come from here.
import { readFileSync } from 'node:fs';
import { box, field, length as length2, no, ringOf, size, slope, tidy, whole, wide, yes } from './climate.mjs';
import { drawn } from './import-loose-building.mjs';
import { node, type, writeFamilies } from './import-library-parts.mjs';
import { disc, eased, line, ringed, rods, round } from './machines.mjs';
import { SIZES, ranged } from './more-sizes.mjs';
import { both, can, dressed, four, range, set } from './paints.mjs';
import { facing, knob, loft, post, ring, sideways, soft, upright } from './shapes.mjs';

const root = new URL('../../library/nl/', import.meta.url);
const plain = ({ number, boolean, text }) => number ?? boolean ?? text;
/** What a component is now, as the importers write it down. */
function present(path) {
  const { data } = JSON.parse(readFileSync(new URL(`${path}/family.ifcx`, root), 'utf8'));
  const has = (name) => data[0].attributes[name];
  const [family, both2, words] = [has('openaec::library::family'), has('openaec::library::names'), has('openaec::library::descriptions')];
  const pair = (list) => ['nl', 'en'].map((l) => list.find((n) => n.language === l).text);
  return {
    id: family.id.replace(/^nl-/, ''), name: pair(both2), text: pair(words), folder: path.split('/')[0], category: family.category, material: family.material, preview: family.preview,
    // The other code systems are added again when the file is written.
    classification: has('openaec::library::classification').filter((c) => ['IFC 4.3', 'NL-SfB 2005'].includes(c.system)),
    sources: has('openaec::library::provenance').sources, parameters: has('openaec::parametric::parameters'), formulas: has('openaec::parametric::formulas') ?? [], constraints: has('openaec::parametric::constraints') ?? [],
    types: data.slice(1).map(({ attributes: a }) => {
      const own = a['openaec::library::type'];
      return { id: own.id, name: a['openaec::label'], names: a['openaec::library::names'], aliases: own.aliases, values: Object.fromEntries(own.values.map((v) => [v.parameter, plain(v)])), ...(a['openaec::library::product'] ? { product: a['openaec::library::product'] } : {}) };
    }),
  };
}
/** New settings may not take the name of one that means something else. */
const unused = (id, old, more) => more.forEach((m) => { const same = old.find((o) => o.name === m.name); if (same && same.names[0].text !== m.names[0].text) throw new Error(`${id}: ${m.name} is already ${same.names[0].text}`); });
/** What was there stays as it is; only what is new is added. */
const merged = (old, more, key) => [...old, ...more.filter((m) => !old.some((o) => o[key] === m[key]))];
/** Sizes that the shared list of sizes adds by itself when the file is written. */
const ranges = ({ id, types }) => (SIZES[id] ? ranged(id, types.slice(0, 1)).slice(1).map((t) => t.id) : []);
/** The component at a path with new parts; `parameters`, `types` and `formulas` are added to what it had. */
function better(path, { parameters = [], parts, types = [], note, lod = 350, formulas = [], colours: more = {}, preview, values = {} }) {
  const old = present(path);
  unused(path, old.parameters, parameters);
  const { nodes, colours } = dressed(parts);
  return { ...old, lod, nodes, note, colours: { ...colours, ...more }, ...(preview ? { preview } : {}),
    parameters: merged(old.parameters, parameters, 'name'), formulas: merged(old.formulas, formulas, 'parameter'),
    types: merged(old.types, types, 'id').filter((t) => !ranges(old).includes(t.id)).map((t) => (values[t.id] ? { ...t, values: { ...t.values, ...values[t.id] } } : t)) };
}
/** Parts that are only there when a setting is on. */
const shown = (id, when, ...parts) => set(id, { countX: `if(${when}, 1, 0)` }, ...parts);

// --- Reinforcement ------------------------------------------------------------------------------
const BAR = 'betonstaal-b500';
const move = (p, axis, sign, l) => p.map((v, i) => (i === axis ? `${v} ${sign > 0 ? '+' : '-'} (${l})` : v));
/** A bent bar as straight pieces with its corners cut off; a move is an axis (0, 1, 2), a direction and a length. */
function bent(start, moves, c, closed = false) {
  let p = start;
  return moves.flatMap(([axis, sign, l], i) => {
    const q = move(p, axis, sign, l);
    const last = i === moves.length - 1 && !closed;
    const [a, b] = [i || closed ? move(p, axis, sign, c) : p, last ? q : move(q, axis, -sign, c)];
    p = q;
    const [next, way] = moves[(i + 1) % moves.length];
    return [[a, b], ...(last ? [] : [[b, move(q, next, way, c)]])];
  });
}
const hoop = ([x0, x1], [y0, y1], z, c = 25) => bent([x0, y0, z], [[0, 1, `${x1} - (${x0})`], [1, 1, `${y1} - (${y0})`], [0, -1, `${x1} - (${x0})`], [1, -1, `${y1} - (${y0})`]], c, true);
const evenly = (from, to, step, axis) => { const n = `max(1, round((${to} - (${from})) / ${step}))`; return { [`count${axis}`]: `${n} + 1`, [`step${axis}`]: `(${to} - (${from})) / ${n}`, [`d${axis.toLowerCase()}`]: from }; };
/** A basket of bars in a block: U-shaped bars both ways at the bottom and the top, and hoops round them. */
const basket = (id, [x0, x1], [y0, y1], [z0, z1], { d = 12, step = 150, leg = '0.6', levels = 3, over = true } = {}) => {
  const up = `${leg} * (${z1} - (${z0}))`;
  const [lx, ly] = [`${x1} - (${x0})`, `${y1} - (${y0})`];
  return [
    set(`${id}-langs`, evenly(y0, y1, step, 'Y'), rods(`${id}-staaf-1`, bent([x0, 0, `${z0} + ${up}`], [[2, -1, up], [0, 1, lx], [2, 1, up]], 3 * d), d, BAR, 6), over && rods(`${id}-staaf-2`, bent([`${x0} + ${d}`, 0, `${z1} - ${up}`], [[2, 1, up], [0, 1, `${lx} - ${2 * d}`], [2, -1, up]], 3 * d), d, BAR, 6)),
    set(`${id}-dwars`, evenly(x0, x1, step, 'X'), rods(`${id}-staaf-3`, bent([0, y0, `${z0} + ${d} + ${up}`], [[2, -1, up], [1, 1, ly], [2, 1, up]], 3 * d), d, BAR, 6), over && rods(`${id}-staaf-4`, bent([0, `${y0} + ${d}`, `${z1} - ${d} - ${up}`], [[2, 1, up], [1, 1, `${ly} - ${2 * d}`], [2, -1, up]], 3 * d), d, BAR, 6)),
    set(`${id}-rond`, { countZ: levels, stepZ: `(${z1} - (${z0})) / ${levels + 1}`, dz: `${z0} + (${z1} - (${z0})) / ${levels + 1}` }, rods(`${id}-beugel`, hoop([`${x0} - ${d}`, `${x1} + ${d}`], [`${y0} - ${d}`, `${y1} + ${d}`], 0, 40), 10, BAR, 6)),
  ];
};
const COLUMN = [yes('st', 'st', 'Stekken voor de kolom', 'Starter bars for the column'), wide('kb', 'k_b', 'Kolommaat bij de stekken', 'Column size at the starter bars', 300, 250, 500), wide('ls', 'l_s', 'Lengte stekken', 'Length of the starter bars', 600, 200, 1500)];
/** Eight bars that stick out of concrete at `top` for a column kb x kb, with their feet turned out `down` below it. */
const starters = (top, down, when = 'st', kb = 'kb') => {
  const at = (s) => (s ? `${s} * (${kb} / 2 - 55)` : '0');
  const wide2 = [`41 - ${kb} / 2`, `${kb} / 2 - 41`];
  const places = [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  return set('stekken', { countX: when ? `if(${when}, 1, 0)` : 'if(ak, 0, if(st, 1, 0))' }, rods('stek', places.flatMap(([x, y]) => bent([at(x), at(y), `${top} + ls`], [[2, -1, `ls + ${down}`], x ? [0, x, 180] : [1, y, 180]], 45)), 16, BAR, 8),
    set('stekbeugels', { countZ: 3, stepZ: '0.3 * ls', dz: `${top} + 60` }, rods('stekbeugel', hoop(wide2, wide2, 0, 20), 8, BAR, 6)));
};
const CAGE = [no('wap', 'wap', 'Wapeningskorf', 'Reinforcement cage'), yes('beton', 'beton', 'Beton tonen', 'Show the concrete')];
const BLINDING = (on2 = true) => [(on2 ? yes : no)('wv', 'wv', 'Werkvloer', 'Blinding layer'), wide('hw', 'h_w', 'Dikte werkvloer', 'Thickness of the blinding layer', 50, 20, 150)];
const EDGE = 100;
const blinding = (loops, z) => shown('werkvloer-aan', 'wv', upright('werkvloer', loops, `${z} - hw`, 'hw', 'stone'));
const frustum = (id, [b0, d0], [b1, d1], [z0, z1], material) => node(id, 'frustum', { b0, d0, b1, d1, z0, z1 }, { material });
/** A slab with its upper edge taken off over v. */
const eased2 = (id, b, d, z0, z1, v, material) => [box(id, [`-(${b}) / 2`, `(${b}) / 2`], [`-(${d}) / 2`, `(${d}) / 2`], [z0, `${z1} - ${v}`], material), frustum(`${id}-kant`, [b, d], [`${b} - ${2 * v}`, `${d} - ${2 * v}`], [`${z1} - ${v}`, z1], material)];

const PART = 'Een deel van de maten is overgenomen; de andere maten zijn een eigen maatreeks.';
const CAGED = 'De wapening is een voorbeeld en komt niet uit een berekening. De constructeur bepaalt de maten en de wapening.';
const SEE = 'Zet het beton uit om de korf te zien.';
const PILED = 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze. De paalafstand is drie keer de diameter.';
const PILE = [...BLINDING(), wide('ik', 'i_k', 'Inkassing paalkop', 'Embedment of the pile head', 50, 10, 150), ...COLUMN, ...CAGE];
/** A pile cap: its outline, inset by e, and its piles. The holes for the piles go through; plugs close them under the thin top layer. */
const pileCap = (outline, piles, top, cage) => [
  shown('beton-aan', 'beton', upright('poer', [outline('0'), ...piles.map((p) => ringOf('dp / 2', 24, p))], '-h', 'h - 20', 'beton'), piles.map(([dx, dy], i) => post(`poerdeel-${i + 1}`, [['ik - h', 0], ['ik - h', 'dp / 2'], [-20, 'dp / 2'], [-20, 0]], 'beton', { dx, dy })), top),
  blinding([outline(`-${EDGE}`), ...piles.map((p) => ringOf('dp / 2', 24, p))], '-h'),
  piles.map(([dx, dy], i) => post(`paal-${i + 1}`, [['-h - lp', 0], ['-h - lp', 'dp / 2'], ['ik - h', 'dp / 2'], ['ik - h', 0]], 'beton-prefab', { dx, dy })),
  starters('0', '0.8 * h - ik'),
  shown('korf', 'wap', cage, piles.map(([dx, dy], i) => rods(`paalstek-${i + 1}`, range(6).map((k) => (k * Math.PI) / 3).map((a) => [`${dx} + ${Math.cos(a).toFixed(4)} * (dp / 2 - 50)`, `${dy} + ${Math.sin(a).toFixed(4)} * (dp / 2 - 50)`]).map(([x, y]) => [[x, y, 'ik - h'], [x, y, '-0.35 * h']]), 12, BAR, 6))),
];
const capTypes = (n) => [250, 450, 600, 700, 800].map((dp) => type(`Poer ${n} palen Ø${dp}`, `Pile cap ${n} piles Ø${dp}`, { dp, s: 3 * dp, u: 1.5 * dp, h: 2 * dp }, [`Ø${dp}`, `${n}-paalspoer`, 'paalpoer', 'funderingspoer'], `d${dp}`));
const pair = (e) => field(`s / 2 + u - (${e})`, `u - (${e})`);
/** Three sides at u from the piles and three short ones across the corners, also at u. */
const triple = (e) => [-90, 30, 150].flatMap((g) => [-1, 1].map((q) => { const [c, s] = [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)].map((v) => v.toFixed(6)); const [far, half] = [`(0.288675 * s + u - (${e}))`, `(${q} * (s / 2 + 0.57735 * (u - (${e}))))`]; return [`${c} * ${far} - (${s}) * ${half}`, `${s} * ${far} + (${c}) * ${half}`]; }));
const THREE = [90, 210, 330].map((g) => [`${(0.57735 * Math.cos((g * Math.PI) / 180)).toFixed(5)} * s`, `${(0.57735 * Math.sin((g * Math.PI) / 180)).toFixed(5)} * s`]);
/** Bands of bars over the piles of a cap on three, along each side of the triangle. */
const bands = range(3).flatMap((i) => {
  const [from, to] = [i, (i + 1) % 3].map((k) => ((90 + 120 * k) * Math.PI) / 180).map((a) => [Math.cos(a), Math.sin(a)]);
  const [ux, uy] = [0, 1].map((k) => (to[k] - from[k]) / Math.sqrt(3));
  return [-120, -40, 40, 120].flatMap((off) => {
    const end = ([x, y], way) => [`${x} + ${(way * 0.6 * ux).toFixed(4)} * u + ${(-uy * off).toFixed(2)}`, `${y} + ${(way * 0.6 * uy).toFixed(4)} * u + ${(ux * off).toFixed(2)}`];
    const [a, b, z] = [end(THREE[i], -1), end(THREE[(i + 1) % 3], 1), `ik - h + ${30 + 18 * i}`];
    return line([...a, '-0.4 * h'], [...a, z], [...b, z], [...b, '-0.4 * h']);
  });
});

/** Ribs in the pocket for a column: a sleeve with grooves, so that the grout holds. */
const POCKET = [no('ko', 'ko', 'Prefab kolom tonen', 'Show the precast column')];
const ribs = 'max(3, round(hk / 150))';
const keys = set('ribben', { countZ: ribs, stepZ: `-1 * hk / ${ribs}`, dz: `-0.55 * hk / ${ribs}` }, upright('kelkrib', [field('k / 2 + 25', 'k / 2 + 25'), field('k / 2', 'k / 2')], 0, `0.55 * hk / ${ribs}`, 'beton'));
const precastColumn = shown('kolom-aan', 'ko', box('kolom', ['75 - k / 2', 'k / 2 - 75'], ['75 - k / 2', 'k / 2 - 75'], ['50 - hk', 900], 'beton-prefab'), box('stelmortel', ['-k / 2', 'k / 2'], ['-k / 2', 'k / 2'], ['-hk', '50 - hk'], 'mortel'), upright('aanstorting', [field('k / 2', 'k / 2'), field('k / 2 - 75', 'k / 2 - 75')], '50 - hk', 'hk - 50', 'mortel'));
/** Hoops and upright bars round the pocket, from `top` down over `deep`. */
const collar = (top, deep) => [set('korf-kelk', { countZ: 5, stepZ: '-(hk - 80) / 4', dz: `${top} - 45` }, rods('korf-kelkbeugel', hoop(['-k / 2 - 65', 'k / 2 + 65'], ['-k / 2 - 65', 'k / 2 + 65'], 0, 40), 12, BAR, 6)),
  rods('korf-kelkstaaf', four((s, f) => [0, 0.5].map((q) => [`${s} * (k / 2 + 80) * ${1 - 2 * q}`, `${f ? -1 : 1} * (k / 2 + 80)`]).concat([[`${s} * (k / 2 + 80)`, `${f ? -1 : 1} * k / 5`]])).flat(2).map((p) => [[...p, `${top} - 40`], [...p, `${top} - (${deep})`]]), 16, BAR, 6)];

const FOUNDATIONS = [
  better('16-fundering/poer-twee-palen', { parameters: PILE, types: capTypes(2), parts: pileCap(pair, [['-s / 2', '0'], ['s / 2', '0']], frustum('poer-kant', ['s + 2 * u', '2 * u'], ['s + 2 * u - 40', '2 * u - 40'], [-20, 0], 'beton'), basket('korf', ['50 - s / 2 - u', 's / 2 + u - 50'], ['50 - u', 'u - 50'], ['ik - h + 30', '-45'], { d: 16 })),
    note: `${PILED} ${CAGED} ${SEE}` }),
  better('16-fundering/poer-drie-palen', { parameters: PILE, types: capTypes(3), parts: pileCap(triple, THREE, upright('poer-kant', [triple('8')], -20, 20, 'beton'), [rods('korf-band', bands, 16, BAR, 6), rods('korf-ring', [0.15, 0.38, 0.62, 0.9].flatMap((f) => ringed(...triple('50').map((p) => [...p, `-${f} * h`]))), 12, BAR, 6), rods('korf-staander', triple('62').flatMap((p, i, all) => { const q = all[(i + 1) % 6]; return [0, 1 / 3, 2 / 3].slice(0, i % 2 ? 2 : 3).map((f) => [`(${p[0]}) * ${(1 - f).toFixed(4)} + (${q[0]}) * ${f.toFixed(4)}`, `(${p[1]}) * ${(1 - f).toFixed(4)} + (${q[1]}) * ${f.toFixed(4)}`]); }).map((p) => [[...p, 'ik - h'], [...p, '-0.12 * h']]), 12, BAR, 6)]),
    note: `${PILED} ${CAGED} ${SEE}` }),
  better('16-fundering/poer-kelk', { types: [[1500, 1000, 450, 550], [1600, 1100, 500, 600], [2000, 1200, 550, 650], [2400, 1300, 650, 750], [2800, 1500, 750, 850], [3000, 1600, 800, 900], [3400, 1700, 900, 1000]].map(([b, h, k, hk]) => type(`Kelkpoer ${b} x ${h}`, `Pocket foundation ${b} x ${h}`, { b, h, k, hk }, [`${b}x${h}`, 'kelkfundering', 'bekerfundering', 'prefab kolom'])), parameters: [...BLINDING(), ...POCKET, ...CAGE], parts: [
    shown('beton-aan', 'beton', upright('kelk', [field('b / 2', 'b / 2'), field('k / 2 + 25', 'k / 2 + 25')], '-h', 'h', 'beton'), box('voet', ['-k / 2 - 25', 'k / 2 + 25'], ['-k / 2 - 25', 'k / 2 + 25'], ['-h', '-hk'], 'beton'), keys),
    blinding([field(`b / 2 + ${EDGE}`, `b / 2 + ${EDGE}`)], '-h'), precastColumn,
    shown('korf', 'wap', basket('korf', ['60 - b / 2', 'b / 2 - 60'], ['60 - b / 2', 'b / 2 - 60'], ['50 - h', '-50'], { d: 16, leg: '1', step: 200, over: false, levels: 5 }), collar('0', 'hk')),
  ], note: `${PART} De ribben in het kolomgat zijn een eigen voorbeeld; daarmee hecht de aanstorting. ${CAGED} ${SEE}` }),
  better('16-fundering/poer-kelk-opgezet', { types: [[1500, 500, 450, 700, 200], [2000, 600, 500, 800, 250], [2200, 650, 550, 800, 250], [2700, 750, 650, 900, 280], [3000, 800, 700, 950, 300], [3500, 900, 800, 1100, 325], [4000, 1000, 900, 1200, 350]].map(([b, t, k, hk, w]) => type(`Kelkpoer met kraag ${b} x ${t}`, `Pocket foundation with collar ${b} x ${t}`, { b, t, k, hk, w }, [`${b}x${t}`, 'hulsfundering', 'kokerpoer', 'prefab kolom'])), parameters: [...BLINDING(), ...POCKET, ...CAGE], parts: [
    shown('beton-aan', 'beton', eased2('voet', 'b', 'b', '-t - hk', '-hk', 20, 'beton'), upright('kraag', [field('k / 2 + w', 'k / 2 + w'), field('k / 2 + 25', 'k / 2 + 25')], '-hk', 'hk', 'beton'), keys),
    blinding([field(`b / 2 + ${EDGE}`, `b / 2 + ${EDGE}`)], '-t - hk'), precastColumn,
    shown('korf', 'wap', basket('korf', ['60 - b / 2', 'b / 2 - 60'], ['60 - b / 2', 'b / 2 - 60'], ['50 - t - hk', '-hk - 50'], { d: 16, step: 150, levels: 1 }), collar('0', 'hk + 0.6 * t'), set('korf-buiten', { countZ: 6, stepZ: '(hk - 80) / 5', dz: '40 - hk' }, rods('korf-buitenbeugel', hoop(['45 - k / 2 - w', 'k / 2 + w - 45'], ['45 - k / 2 - w', 'k / 2 + w - 45'], 0, 40), 12, BAR, 6))),
  ], note: `${PART} De ribben in het kolomgat zijn een eigen voorbeeld; daarmee hecht de aanstorting. ${CAGED} ${SEE}` }),
  better('16-fundering/poer-opstorting', { types: [[1200, 300, 400, 600], [1500, 300, 400, 600], [1800, 350, 450, 700], [2000, 400, 500, 700], [2500, 500, 600, 800], [3000, 600, 700, 800]].map(([b, h, bo, ho]) => type(`Poer ${b} x ${b} x ${h}`, `Pad ${b} x ${b} x ${h}`, { b, h, bo, ho }, [`${b}x${b}x${h}`, `poer ${b}`])), parameters: [...BLINDING(), yes('st', 'st', 'Stekken voor de kolom', 'Starter bars for the column'), no('ak', 'ak', 'Ankerbouten voor een stalen kolom', 'Anchor bolts for a steel column'), wide('ls', 'l_s', 'Lengte stekken', 'Length of the starter bars', 500, 200, 1500), ...CAGE], parts: [
    shown('beton-aan', 'beton', eased2('plaat', 'b', 'b', '0', 'h', 15, 'beton'), upright('opstorting', [[['15 - bo / 2', '-bo / 2'], ['bo / 2 - 15', '-bo / 2'], ['bo / 2', '15 - bo / 2'], ['bo / 2', 'bo / 2 - 15'], ['bo / 2 - 15', 'bo / 2'], ['15 - bo / 2', 'bo / 2'], ['-bo / 2', 'bo / 2 - 15'], ['-bo / 2', '15 - bo / 2']]], 'h', 'ho', 'beton')),
    blinding([field(`b / 2 + ${EDGE}`, `b / 2 + ${EDGE}`)], '0'),
    starters('h + ho', 'h + ho - 50', null, '(bo - 10)'),
    shown('ankers', 'ak', four((s, f, n) => [rods(`ankerbout-${n}`, [[[`${s} * (bo / 2 - 70)`, `${f ? -1 : 1} * (bo / 2 - 70)`, 'h + ho - 400'], [`${s} * (bo / 2 - 70)`, `${f ? -1 : 1} * (bo / 2 - 70)`, 'h + ho + 110']]], 20, 'staal-thermisch-verzinkt', 12), rods(`ankermoer-${n}`, [[25, 41], [62, 78]].map(([p, q]) => [p, q].map((z) => [`${s} * (bo / 2 - 70)`, `${f ? -1 : 1} * (bo / 2 - 70)`, `h + ho + ${z}`])), 34, 'staal-thermisch-verzinkt', 6), can(`ankerring-${n}`, 'h + ho + 41', 'h + ho + 45', 37, 'staal-thermisch-verzinkt', { dx: `${s} * (bo / 2 - 70)`, dy: `${f ? -1 : 1} * (bo / 2 - 70)` })])),
    shown('korf', 'wap', basket('korf', ['50 - b / 2', 'b / 2 - 50'], ['50 - b / 2', 'b / 2 - 50'], ['40', 'h - 40'], { d: 12, step: 150, levels: 1 }), set('korf-kolom', { countZ: 'max(2, round(ho / 150))', stepZ: '(ho - 60) / (max(2, round(ho / 150)) - 1)', dz: 'h + 30' }, rods('korf-kolombeugel', hoop(['41 - (bo - 10) / 2', '(bo - 10) / 2 - 41'], ['41 - (bo - 10) / 2', '(bo - 10) / 2 - 41'], 0, 20), 8, BAR, 6))),
  ], note: `${PART} Kies stekken voor een betonkolom of ankerbouten voor een stalen kolom. ${CAGED} ${SEE}` }),
  better('16-fundering/poer-trapezium', { types: [[300, 200, 400], [400, 250, 600], [600, 300, 800], [1200, 900, 1250]].map(([b, bt, h]) => type(`Trapeziumpoer ${b}/${bt} x ${h}`, `Tapered pad ${b}/${bt} x ${h}`, { b, bt, h }, [`${b}/${bt}x${h}`], `${b}-${bt}-${h}`)), parameters: [...BLINDING(false), yes('sv', 'sv', 'Stelvoet voor een staander', 'Adjustable foot for a post'), wide('sh', 'h_s', 'Hoogte stelvoet', 'Height of the adjustable foot', 90, 50, 200), ...CAGE], parts: [
    shown('beton-aan', 'beton', box('plint', ['-b / 2', 'b / 2'], ['-b / 2', 'b / 2'], [0, 40], 'beton'), frustum('poer', ['b', 'b'], ['bt', 'bt'], [40, 'h - 12'], 'beton'), frustum('poer-kant', ['bt', 'bt'], ['bt - 24', 'bt - 24'], ['h - 12', 'h'], 'beton')),
    blinding([field(`b / 2 + ${EDGE}`, `b / 2 + ${EDGE}`)], '0'),
    post('schroefhuls', [['h', 10.5], ['h', 24], ['h + 3', 24], ['h + 3', 10.5]], 'staal-thermisch-verzinkt'),
    shown('stelvoet', 'sv', rods('draadeind', [[[0, 0, 'h'], [0, 0, 'h + sh']]], 20, 'staal-thermisch-verzinkt', 14), rods('stelmoer', [[[0, 0, 'h + 4'], [0, 0, 'h + 20']], [[0, 0, 'h + sh - 16'], [0, 0, 'h + sh']]], 34, 'staal-thermisch-verzinkt', 6), upright('stelplaat', [field(50, 50), ...[[36, 36], [-36, 36], [-36, -36], [36, -36]].map((p) => ringOf(5.5, 14, p))], 'h + sh', 6, 'staal-thermisch-verzinkt')),
    shown('korf', 'wap', rods('korf-staaf', four((s, f) => [[`${s} * (b / 2 - 45)`, `${f ? -1 : 1} * (b / 2 - 45)`, 40], [`${s} * (bt / 2 - 45)`, `${f ? -1 : 1} * (bt / 2 - 45)`, 'h - 40']]).flat(1), 12, BAR, 8), rods('korf-beugel', range(6).map((i) => i / 5).flatMap((f) => { const r = `((1 - ${f}) * (b / 2 - 45) + ${f} * (bt / 2 - 45) + 9)`; return hoop([`-${r}`, r], [`-${r}`, r], `50 + ${f} * (h - 100)`, 20); }), 8, BAR, 6)),
  ], note: `${PART} De schroefhuls en de stelvoet zijn een eigen voorbeeld. ${CAGED} ${SEE}` }),
];

// --- Timber sheet piles and retaining walls -----------------------------------------------------
const HOLE = 'dark';
/** The outline of the plank in x and y, with a tongue at the right and a groove at the left. */
const PLANK = [['0 - b / 2', '-h / 2'], ['b / 2', '-h / 2'], ['b / 2', '-h / 6'], ['b / 2 + mt', '-h / 6 + 1.5'], ['b / 2 + mt', 'h / 6 - 1.5'], ['b / 2', 'h / 6'], ['b / 2', 'h / 2'], ['0 - b / 2', 'h / 2'], ['0 - b / 2', 'h / 6 + 0.5'], ['mt + 1 - b / 2', 'h / 6 - 1'], ['mt + 1 - b / 2', '1 - h / 6'], ['0 - b / 2', '-h / 6 - 0.5']];
/** The point: cut off at a slant, so that driving pushes the plank against the one before it. */
const slant = (x0, x1) => { const z = (x) => `max(0, 1 - (${x} + b / 2) / (0.85 * b)) * pt`; return [[x0, z(x0)], ['0.35 * b', 0], [x1, 0], [x1, 'pt'], [x0, 'pt']].map(([x, y]) => [x, y]); };
const sheetpile = better('16-fundering/damwand-hout', {
  parameters: [whole('n', 'n', 'Aantal planken', 'Number of planks', 1, 1, 60), wide('lp', 'l_p', 'Lengte punt', 'Length of the point', 180, 40, 400), length2('mt', 'm', 'Lengte messing', 'Length of the tongue'), length2('pt', 'p', 'Getekende punt', 'Drawn point'), no('ds', 'ds', 'Deksloof', 'Capping beam'), no('go', 'go', 'Gording', 'Waling')],
  formulas: [{ parameter: 'mt', expression: 'min(15, 0.35 * h)' }, { parameter: 'pt', expression: 'min(lp, 0.5 * L)' }],
  types: [[150, 25], [150, 30], [180, 35], [200, 70], [225, 60], [225, 100], [250, 80], [250, 120]].map(([b, h]) => type(`Damwandplank ${h} x ${b}`, `Timber sheet pile ${h} x ${b}`, { b, h }, [`${h}x${b}`, 'beschoeiing'], `${b}x${h}`)),
  parts: [set('planken', { countX: 'n', stepX: 'b' }, upright('plank', [PLANK], 'pt', 'L - pt', 'hout'),
    facing('punt-1', [slant('0 - b / 2', 'b / 2')], '-h / 2', 'h / 3', 'hout'), facing('punt-2', [slant('mt + 1 - b / 2', 'b / 2 + mt')], '-h / 6', 'h / 3', 'hout'), facing('punt-3', [slant('0 - b / 2', 'b / 2')], 'h / 6', 'h / 3', 'hout')),
    shown('deksloof-aan', 'ds', box('deksloof', ['0 - b / 2 - 20', '(n - 0.5) * b + 20'], ['-h / 2 - 30', 'h / 2 + 30'], ['L', 'L + 45'], 'hout'), set('deksloofschroeven', { countX: 'n', stepX: 'b' }, can('deksloofschroef', 'L + 45', 'L + 47', 12, 'staal-rvs'))),
    shown('gording-aan', 'go', box('gording', ['0 - b / 2 - 20', '(n - 0.5) * b + 20'], ['-h / 2 - 70', '-h / 2'], ['L - min(200, 0.3 * L)', 'L - min(200, 0.3 * L) + min(150, 0.25 * L)'], 'hout'), set('gordingbouten', { countX: 'n', stepX: 'b' }, rods('gordingbout', [[[0, '-h / 2 - 82', 'L - min(200, 0.3 * L) + min(75, 0.12 * L)'], [0, 'h / 2 + 12', 'L - min(200, 0.3 * L) + min(75, 0.12 * L)']]], 16, 'staal-thermisch-verzinkt', 6)))],
  note: 'De breedte is de werkende breedte; de messing steekt daarbuiten. De bron noemt de houtsoort niet. De messing, de groef, de punt en de andere maten zijn een eigen voorbeeld.' });
const JOINT = 10;
const LIFT = 'staal-rvs';
/** A cast-in lifting anchor in a round recess, in a face that looks up at z. */
const lifting = (id, z, at, r = 32) => [post(`${id}-kom`, [[z, 0], [z, r], [`${z} + 0.6`, r], [`${z} + 0.6`, 0]], HOLE, at), post(`${id}-kop`, [[`${z} + 0.6`, 0], [`${z} + 0.6`, 13], [`${z} + 3`, 13], [`${z} + 5`, 8], [`${z} + 5`, 0]], LIFT, at)];
const L_WALL = (e) => [[e, 12], [`12 + ${e}`, 0], ['b', 0], ['b', '0.75 * tv'], ['t + vj + 150', 'tv'], ['t + vj', 'tv + 150'], ['t', 'h - 12'], ['t - 12', 'h'], [`12 + ${e}`, 'h'], [e, 'h - 12']];
const T_WALL = [[0, 'tv'], ['to', 'tv'], ['t', 'h - 20'], ['t - 20', 'h'], [20, 'h'], [0, 'h - 20']];
const walls = [
  better('grondkering/keerwand-l', { parameters: [wide('vj', 'v', 'Verjonging achterzijde', 'Batter of the back', 20, 0, 80), whole('n', 'n', 'Aantal elementen', 'Number of elements', 1, 1, 50), no('ko', 'ko', 'Stalen strip op de bovenrand', 'Steel strip on the top edge')],
    types: [[500, 400, 80], [750, 500, 90], [1250, 750, 110], [1750, 1050, 130], [2250, 1350, 150], [3500, 2100, 200], [4000, 2400, 220]].map(([h, b, t]) => type(`Keerwand L ${h}`, `Retaining wall L ${h}`, { h, b, t, tv: t }, [`h${h}`, 'L-wand', 'L-element', 'keerelement'], `h${h}`)),
    parts: [set('elementen', { countX: 'n', stepX: `L + ${JOINT}` }, drawn('keerwand', [L_WALL('0')], 8, 'L - 16', 'beton-prefab'), both((s, i) => sideways(`keerwand-eind-${i + 1}`, [L_WALL('8')], s > 0 ? 'L - 8' : 0, 8, 'beton-prefab')),
      set('hijsankers', { countX: 2, stepX: '0.5 * L', dx: '0.25 * L' }, lifting('hijsanker', 'h', { dy: 't / 2' }, 'min(32, t / 2 - 14)'), post('stelhuls', [['0.74 * tv', 10], ['0.74 * tv', 21], ['tv + 2', 21], ['tv + 2', 10]], 'staal-thermisch-verzinkt', { dy: 'b - 0.3 * (b - t)' }))),
      shown('dekstrip-aan', 'ko', box('dekstrip', [0, `n * (L + ${JOINT}) - ${JOINT}`], [14, 't - 14'], ['h', 'h + 6'], 'staal-thermisch-verzinkt')),
      set('koppelstrips', { countX: 'n - 1', stepX: `L + ${JOINT}`, dx: `L + ${JOINT / 2}` }, box('koppelstrip', [-70, 70], ['t + 0.2 * vj', 't + 0.2 * vj + 8'], ['h - 160', 'h - 110'], 'staal-thermisch-verzinkt'), rods('koppelbout', both((q) => [[q * 45, 't + 0.2 * vj + 8', 'h - 135'], [q * 45, 't + 0.2 * vj + 18', 'h - 135']]), 27, 'staal-thermisch-verzinkt', 6))],
    note: 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze. De verjonging, de hijsankers en de koppelstrips zijn een eigen voorbeeld. Zonder wapening getekend; de constructeur bepaalt de maten en de wapening.' }),
  better('grondkering/keerwand-t', { parameters: [...BLINDING(), yes('ow', 'ow', 'Ontlastbuizen', 'Weep pipes'), no('nk', 'nk', 'Nok onder de voet', 'Key below the base'), ...CAGE],
    types: [[1500, 1100, 150, 200, 350, 220], [1750, 1250, 180, 220, 400, 260], [2500, 2000, 250, 300, 600, 400], [4000, 3300, 350, 450, 1000, 700], [5000, 3800, 400, 500, 1100, 800]].map(([h, b, t, tv, v, to]) => type(`Keerwand T ${h}`, `Retaining wall T ${h}`, { h, b, t, tv, v, to }, [`h${h}`, 'T-wand', 'stortbeton keerwand'], `h${h}`)),
    parts: [shown('beton-aan', 'beton', drawn('voet', [[['-v', 0], ['b - v', 0], ['b - v', 'tv - 15'], ['b - v - 15', 'tv'], ['15 - v', 'tv'], ['-v', 'tv - 15']]], 0, 'L', 'beton'), drawn('keerwand', [T_WALL], 0, 'L', 'beton'), shown('nok-aan', 'nk', sideways('nok', [[[0, '-tv'], ['0.8 * to', '-tv'], ['to', 0], [0, 0]]], 0, 'L', 'beton'))),
      node('nok-snede', 'region', { loops: [[0, 'if(nk, -tv, -0.01)'], ['0.8 * to', 'if(nk, -tv, -0.01)'], ['to', 0], [0, 0]] }, { material: 'beton' }),
      shown('werkvloer-aan', 'wv', sideways('werkvloer', [[['-v - 100', '-hw'], ['if(nk, 0, b - v)', '-hw'], ['if(nk, 0, b - v)', 0], ['-v - 100', 0]]], 0, 'L', 'stone'), sideways('werkvloer-2', [[['to', '-hw'], ['b - v + 100', '-hw'], ['b - v + 100', 0], ['to', 0]]], 0, 'L', 'stone')),
      node('werkvloer-snede', 'region', { loops: [['-v - 100', 'if(wv, -hw, -0.01)'], ['if(nk, 0, b - v + 100)', 'if(wv, -hw, -0.01)'], ['if(nk, 0, b - v + 100)', 0], ['-v - 100', 0]] }, { material: 'beton' }),
      shown('ontlastbuizen', 'ow', set('ontlastrij', { countX: 'max(1, round(L / 1500))', stepX: 'L / max(1, round(L / 1500))', dx: 'L / max(1, round(L / 1500)) / 2' }, knob('ontlastbuis', [[-25, 34], [-25, 40], ['to + 30', 40], ['to + 30', 34]], 'grey', { dz: 'tv + 180' }), knob('ontlastgat', [[-1, 0], [-1, 34], [0, 34], [0, 0]], HOLE, { dz: 'tv + 180' }))),
      shown('korf', 'wap', set('korf-rij', evenly('50', 'L - 50', 150, 'X'), rods('korf-staaf', [...line([0, 'v * 0 + 50', 'h - 50'], [0, 50, 60], [0, '50 - v', 60]), ...line([0, 't - 50', 'h - 50'], [0, 'to - 50', 75], [0, 'b - v - 50', 75]), [[0, '50 - v', 'tv - 50'], [0, 'b - v - 50', 'tv - 50']]], 16, BAR, 6)),
        set('korf-hoogte', evenly('tv + 60', 'h - 60', 200, 'Z'), rods('korf-verdeel', [[[40, 36, 0], ['L - 40', 36, 0]]], 10, BAR, 6)), set('korf-voet', evenly('60 - v', 'b - v - 60', 200, 'Y'), rods('korf-voetverdeel', [[[40, 0, 46], ['L - 40', 0, 46]], [[40, 0, 'tv - 36'], ['L - 40', 0, 'tv - 36']]], 10, BAR, 6)))],
    note: `Het onderdeel is overgenomen; de maten zijn een gangbare keuze. De maat 3500 is overgenomen. De ontlastbuizen, de nok en de werkvloer zijn een eigen voorbeeld. ${CAGED} ${SEE}` }),
];

// --- Precast concrete ---------------------------------------------------------------------------
const PREFAB = 'beton-prefab';
const area = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const [ZN, RVS] = ['staal-thermisch-verzinkt', 'staal-rvs'];
/** A slab in three layers, so that the legs of a steel angle fit along the edges named in `sides` (left, right, front, back). */
const slab = (id, [x0, x1], [y0, y1], h, leg, t, [l, r, f, k], holes, low = holes) => {
  const inset = (e) => area(l ? `${x0} + ${e}` : x0, r ? `${x1} - ${e}` : x1, f ? `${y0} + ${e}` : y0, k ? `${y1} - ${e}` : y1);
  return [upright(`${id}-1`, [inset(0), ...low], 0, `${h} - ${leg}`, PREFAB), upright(`${id}-2`, [inset(t), ...holes], `${h} - ${leg}`, `${leg} - ${t}`, PREFAB), upright(`${id}-3`, [inset(leg), ...holes], `${h} - ${t}`, t, PREFAB)];
};
const stelcon = better('28-prefab-beton/stelconplaat', {
  parameters: [yes('rand', 'rand', 'Stalen hoeklijn rondom', 'Steel angle all round'), wide('hl', 'h_l', 'Maat hoeklijn', 'Size of the angle', 50, 30, 80)],
  types: [[2000, 2000, 120], [2000, 2000, 180], [2000, 2000, 200], [2000, 1500, 120], [2000, 1000, 120], [1500, 1000, 140], [1000, 1000, 140], [1500, 1500, 120], [2500, 2000, 160], [3000, 2000, 200]].map(([b, l, h]) => type(`Stelconplaat ${b} x ${l} x ${h}`, `Concrete paving slab ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'bedrijfsvloerplaat'])),
  parts: (() => {
    const spots = [['0.25 * l', 0], ['0.75 * l', 0]];
    const holes = spots.map((p) => ringOf(32, 24, p));
    return [shown('met-rand', 'rand', slab('plaat', [0, 'l'], ['-b / 2', 'b / 2'], 'h', 'hl', 5, [1, 1, 1, 1], holes),
      upright('hoeklijn-boven', [area(0, 'l', '-b / 2', 'b / 2'), area('hl', 'l - hl', 'hl - b / 2', 'b / 2 - hl')], 'h - 5', 5, ZN), upright('hoeklijn-zij', [area(0, 'l', '-b / 2', 'b / 2'), area(5, 'l - 5', '5 - b / 2', 'b / 2 - 5')], 'h - hl', 'hl - 5', ZN)),
    set('zonder-rand', { countX: 'if(rand, 0, 1)' }, upright('plaat-4', [area(0, 'l', '-b / 2', 'b / 2'), ...holes], 0, 'h', PREFAB)),
    spots.map(([dx], i) => [post(`hijsbus-${i + 1}`, [[0, 28], [0, 32], ['h', 32], ['h', 28]], ZN, { dx }), rods(`hijspen-${i + 1}`, [[[dx, -30, '0.4 * h'], [dx, 30, '0.4 * h']]], 16, ZN, 10)])];
  })(),
  note: `${PART} De hoeklijn en de hijsgaten met een pen zijn een eigen voorbeeld.` });
const dock = better('28-prefab-beton/dockvloerplaat-beton', {
  parameters: [wide('hl', 'h_l', 'Maat hoeklijn aan de voorrand', 'Size of the angle at the front edge', 80, 50, 120), no('ra', 'ra', 'Hoeklijn ook aan de zijkanten', 'Angle at the sides too'), yes('lp', 'lp', 'Lasplaten aan de achterrand', 'Weld plates at the back edge')],
  types: [[2000, 2000, 200], [2000, 2500, 200], [2500, 2500, 200], [2500, 3000, 250], [3000, 3000, 250], [3500, 3000, 250], [4000, 2500, 250], [4000, 3000, 300]].map(([b, l, h]) => type(`Dockvloerplaat ${b} x ${l} x ${h}`, `Dock floor slab ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}`, 'vloerplaat dock', 'laadkuil'], `${b}x${l}`)),
  parts: (() => {
    const [X, Y] = [['-b / 2', 'b / 2'], ['-l / 2', 'l / 2']];
    const spots = four((s, front) => [`${s} * 0.3 * b`, `${front ? '-1' : '1'} * 0.3 * l`]).flat(1);
    const holes = spots.map((p) => ringOf(55, 24, p));
    const angle = (id, sides) => { const [x, y] = [['-b / 2', 'b / 2'], ['-l / 2', 'l / 2']]; return [slab(`plaat-${id}`, X, Y, 'h', 'hl', 8, sides, holes, []), box(`hoeklijn-voor-${id}`, x, [y[0], `${y[0]} + hl`], ['h - 8', 'h'], ZN), box(`hoeklijn-rand-${id}`, x, [y[0], `${y[0]} + 8`], ['h - hl', 'h - 8'], ZN)]; };
    return [set('alleen-voor', { countX: 'if(ra, 0, 1)' }, angle(1, [0, 0, 1, 0])),
      shown('ook-zij', 'ra', angle(2, [1, 1, 1, 0]), both((s, i) => [box(`hoeklijn-zij-${i + 1}`, s > 0 ? ['b / 2 - hl', 'b / 2'] : ['-b / 2', 'hl - b / 2'], ['hl - l / 2', 'l / 2'], ['h - 8', 'h'], ZN), box(`hoeklijn-zijrand-${i + 1}`, s > 0 ? ['b / 2 - 8', 'b / 2'] : ['-b / 2', '8 - b / 2'], ['8 - l / 2', 'l / 2'], ['h - hl', 'h - 8'], ZN)])),
      spots.map(([dx, dy], i) => [post(`hijskom-${i + 1}`, [['h - hl', 0], ['h - hl', 55], ['h', 55], ['h', 50], ['h - hl + 5', 44], ['h - hl + 5', 0]], 'dark', { dx, dy }), post(`hijskop-${i + 1}`, [['h - hl + 5', 0], ['h - hl + 5', 10], ['h - 26', 10], ['h - 20', 20], ['h - 12', 20], ['h - 8', 12], ['h - 8', 0]], RVS, { dx, dy })]),
      shown('lasplaten', 'lp', both((s, i) => box(`lasplaat-${i + 1}`, [`${s} * 0.3 * b - 75`, `${s} * 0.3 * b + 75`], ['l / 2 - 100', 'l / 2 + 1'], ['h', 'h + 1'], ZN)))];
  })(),
  note: `${PART} De stalen hoeklijn, de hijsankers in een kom en de lasplaten zijn een eigen voorbeeld. Zonder wapening getekend; de constructeur bepaalt de maten en de wapening.` });
/** A square with its corners cut off over v. */
const cutSquare = (r, v) => [[`${v} - (${r})`, `-(${r})`], [`${r} - ${v}`, `-(${r})`], [r, `${v} - (${r})`], [r, `${r} - ${v}`], [`${r} - ${v}`, r], [`${v} - (${r})`, r], [`-(${r})`, `${r} - ${v}`], [`-(${r})`, `${v} - (${r})`]];
const pit = better('28-prefab-beton/put-beton', {
  parameters: [yes('kl', 'kl', 'Klimijzers', 'Step irons'), no('dek', 'dek', 'Afdekplaat met putdeksel', 'Cover slab with a manhole cover'), no('ro', 'ro', 'Aansluitingen voor buizen', 'Pipe connections'), wide('dn', 'd_n', 'Diameter buis', 'Pipe diameter', 160, 110, 250), wide('za', 'z_a', 'Hoogte buis boven de bodem', 'Height of the pipe above the bottom', 250, 150, 600)],
  types: [[500, 800, 80], [600, 800, 100], [800, 800, 100], [800, 1500, 100], [1000, 1000, 120], [1000, 1200, 120], [1000, 1500, 120], [1200, 1200, 150], [1200, 2000, 150], [1500, 1500, 150], [1500, 2000, 150], [2000, 2000, 180]].map(([b, h, t]) => type(`Betonput ${b} x ${b} x ${h}`, `Concrete pit ${b} x ${b} x ${h}`, { b, h, t, bodem: t }, [`${b}x${b}x${h}`, `put ${b}`])),
  parts: [upright('put', [cutSquare('b / 2', 15), cutSquare('b / 2 - t', 40)], 0, 'h - 40', PREFAB), upright('bodem', [cutSquare('b / 2 - t', 40)], 0, 'bodem', PREFAB), upright('voegrand', [cutSquare('b / 2 - 0.55 * t', 12), cutSquare('b / 2 - t', 40)], 'h - 40', 40, PREFAB),
    both((s, i) => [rods(`hijspunt-${i + 1}`, [[[`${s} * b / 2`, 0, 'h - 260'], [`${s} * (b / 2 + 1)`, 0, 'h - 260']]], 60, HOLE, 20), rods(`hijspuntkop-${i + 1}`, [[[`${s} * (b / 2 + 1)`, 0, 'h - 260'], [`${s} * (b / 2 + 4)`, 0, 'h - 260']]], 24, RVS, 14)]),
    shown('klimijzers', 'kl', set('klimrij', { countZ: 'max(1, round((h - bodem - 450) / 280))', stepZ: 280, dz: 'h - 200 - 280 * (max(1, round((h - bodem - 450) / 280)) - 1)' }, rods('klimijzer', bent(['-0.26 * (b - 2 * t)', 'b / 2 - t', 0], [[1, -1, 110], [0, 1, '0.52 * (b - 2 * t)'], [1, 1, 110]], 14), 22, 'orange', 10))),
    shown('dekplaat', 'dek', upright('afdekrand', [cutSquare('b / 2', 15), cutSquare('b / 2 - 0.55 * t + 3', 12)], 'h - 35', 35, PREFAB), upright('afdekplaat', [cutSquare('b / 2', 15), ringOf('min(300, b / 2 - t - 10)', 36)], 'h', 120, PREFAB), post('putrand', [['h + 20', 'min(300, b / 2 - t - 10) - 28'], ['h + 20', 'min(300, b / 2 - t - 10)'], ['h + 124', 'min(300, b / 2 - t - 10)'], ['h + 124', 'min(300, b / 2 - t - 10) - 14'], ['h + 90', 'min(300, b / 2 - t - 10) - 14'], ['h + 90', 'min(300, b / 2 - t - 10) - 28']], 'iron'), can('putdeksel', 'h + 90', 'h + 122', '2 * min(300, b / 2 - t - 10) - 32', 'iron'),
      set('dekselribben', { countX: 5, stepX: '0.3 * min(300, b / 2 - t - 10)', dx: '-0.6 * min(300, b / 2 - t - 10)' }, box('dekselrib', [-8, 8], ['-0.6 * min(300, b / 2 - t - 10)', '0.6 * min(300, b / 2 - t - 10)'], ['h + 122', 'h + 126'], 'coated'))),
    shown('aansluitingen', 'ro', both((s, i) => [rods(`buis-${i + 1}`, [[[`${s} * (b / 2 - t - 20)`, 0, 'bodem + za'], [`${s} * (b / 2 + 250)`, 0, 'bodem + za']]], 'dn', 'orange', 28), rods(`buisgat-${i + 1}`, [[[`${s} * (b / 2 + 250)`, 0, 'bodem + za'], [`${s} * (b / 2 + 251)`, 0, 'bodem + za']], [[`${s} * (b / 2 - t - 21)`, 0, 'bodem + za'], [`${s} * (b / 2 - t - 20)`, 0, 'bodem + za']]], '0.94 * dn', 'black', 28), rods(`manchet-${i + 1}`, [[[`${s} * b / 2`, 0, 'bodem + za'], [`${s} * (b / 2 + 22)`, 0, 'bodem + za']]], 'dn + 50', 'rubber', 28)]))],
  note: `${PART} De voegrand, de klimijzers, de afdekplaat en de aansluitingen zijn een eigen voorbeeld. Vraag de fabrikant naar de leverbare maten.` });

// --- Doors --------------------------------------------------------------------------------------
/** Between a and b on the side `dir` of the hinge, whichever way that is. */
const beside = (dir, a, b) => [`min(${dir} * (${a}), ${dir} * (${b}))`, `max(${dir} * (${a}), ${dir} * (${b}))`];
/** Lever handles on both faces of a door at x, pointing to `way`, with a rose and a key rose. */
const levers = (id, x, [y0, y1], z, way, paint = RVS) => [[-1, y0, 1], [1, y1, 2]].flatMap(([out, y, k]) => {
  const at = (d) => `${y} ${out > 0 ? '+' : '-'} ${d}`;
  const rose = (name, h, dz) => rods(`${id}${name}-${k}`, [[[x, y, dz], [x, at(h), dz]]], 52, paint, 24);
  return [rose('rozet', 8, z), rose('sleutelrozet', 8, `${z} - 78`), rods(`${id}krukhals-${k}`, [[[x, at(8), z], [x, at(60), z]]], 20, paint, 14), rods(`${id}kruk-${k}`, [[[`${x} - ${way} * 10`, at(52), z], [`${x} + ${way} * 128`, at(52), z]]], 20, paint, 14), box(`${id}sleutelgat-${k}`, [`${x} - 2.5`, `${x} + 2.5`], out > 0 ? [at(8), at(8.5)] : [at(8.5), at(8)], [`${z} - 90`, `${z} - 68`], 'black')];
});
/**
 * A leaf that turns round its hinge: x runs from the hinge, y = 0 is the axis and its face lies at f.
 * With `glass` on it has a pane with beads.
 */
const leaf = (id, { x, y, dir, turn, w, f, t, z0, z1, material, lip, hinges = 3 }) => {
  const outer = area(...beside(dir, 2, w), 0, 0).map(([px], i) => [px, i < 2 ? z0 : z1]);
  const pane = (e) => { const [p, q] = beside(dir, `0.2 * (${w}) - ${e}`, `0.78 * (${w}) + ${e}`); return [[p, `${z0} + 0.45 * (${z1} - ${z0}) - ${e}`], [q, `${z0} + 0.45 * (${z1} - ${z0}) - ${e}`], [q, `${z1} - 180 + ${e}`], [p, `${z1} - 180 + ${e}`]]; };
  const [kx, away] = [`${dir} * (${w} - 60)`, `(-1 * ${dir})`];
  return [
    set(`${id}-draai`, { dx: x, dy: y, swing: turn },
      set(`${id}-dicht`, { countX: 'if(gl, 0, 1)' }, facing(`${id}-1`, [outer], f, t, material)),
      shown(`${id}-glas`, 'gl', facing(`${id}-2`, [outer, pane(0)], f, t, material), facing(`${id}-ruit`, [pane(0)], `${f} + ${t / 2 - 5}`, 10, 'glas-helder'), [[f, -6], [f + t, 0]].map(([v, o], i) => facing(`${id}-glaslat-${i + 1}`, [pane(18), pane(0)], `${v} + ${o}`, 6, lip))),
      box(`${id}-slotplaat`, beside(dir, w, `${w} + 1`), [`${f} + ${t / 2 - 10}`, `${f} + ${t / 2 + 10}`], ['930', '1165'], RVS),
      box(`${id}-dagschoot`, beside(dir, `${w} + 1`, `${w} + 2`), [`${f} + ${t / 2 - 7}`, `${f} + ${t / 2 + 7}`], ['1035', '1068'], RVS)),
    set(`${id}-scharnieren`, { countZ: hinges, stepZ: `(${z1} - ${z0} - 500) / ${hinges - 1}`, dx: x, dy: y, dz: `${z0} + 250` }, can(`${id}-scharnier`, -50, 50, 14, RVS), can(`${id}-scharnierpen`, -54, 54, 9, RVS), can(`${id}-scharniernaad`, -0.7, 0.7, 14.4, 'dark')),
    { hang: (...parts) => set(`${id}-beslag`, { dx: x, dy: y, swing: turn }, ...parts), kx, away },
  ];
};
/** The parts of a leaf, and what hangs on it. */
const hung = (id, sizes, more) => { const made = leaf(id, sizes); const tools = made.pop(); return [made, tools.hang(...more(tools))]; };

const JAMB = [[0, 0], [42.5, 0], [42.5, 40], [44, 40], [44, 43], [52, 43], [52, 40], [55, 40], [55, 111], [52, 114], [3, 114], [0, 111]];
const HEAD = [[40, 'H - 55'], [111, 'H - 55'], [114, 'H - 52'], [114, 'H - 3'], [111, 'H'], [40, 'H'], [40, 'H - 45'], [43, 'H - 45'], [43, 'H - 53'], [40, 'H - 53']];
const TRIM = (e) => [['-45', 0], ['25', 0], ['25', 'H - 25'], ['W - 25', 'H - 25'], ['W - 25', 0], ['W + 45', 0], ['W + 45', 'H + 45'], ['-45', 'H + 45']];
const HANG = 'if(rs, -1, 1)';
const inner = better('31-kozijnen/binnendeur-hout', {
  parameters: [slope('a', 'α', 'Openingshoek', 'Opening angle', 0, 0, 110), no('rs', 'rs', 'Scharnieren rechts', 'Hinges on the right'), no('gl', 'gl', 'Glas in de deur', 'Glass in the door'), no('kl', 'kl', 'Koplatten', 'Architraves'), no('sd', 'sd', 'Stenen dorpel', 'Stone sill')],
  types: [2015, 2115, 2315].flatMap((h) => [630, 680, 730, 780, 830, 880, 930, 980, 1030].map((b) => type(`Binnendeur ${b} x ${h}`, `Internal door ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'stompe deur', 'kamerdeur'], `${b}x${h}`))),
  parts: [upright('stijl-links', [JAMB], 0, 'H', 'hout-loof'), upright('stijl-rechts', [JAMB.map(([x, y]) => [`W - ${x}`, y]).reverse()], 0, 'H', 'hout-loof'), box('bovendorpel-1', [42.5, 'W - 42.5'], [0, 40], ['H - 43', 'H'], 'hout-loof'), sideways('bovendorpel-2', [HEAD], 55, 'W - 110', 'hout-loof'),
    both((s, i) => box(`tochtprofiel-${i + 1}`, s > 0 ? [44, 52] : ['W - 52', 'W - 44'], [40, 43], [0, 'H - 53'], 'rubber')), box('tochtprofiel-3', [55, 'W - 55'], [40, 43], ['H - 53', 'H - 45'], 'rubber'),
    hung('deur', { x: 'if(rs, W - 43.5, 43.5)', y: -6, dir: HANG, turn: 'if(rs, a, -a)', w: 'b - 3.5', f: 6, t: 39, z0: 'if(sd, 23, 8)', z1: '(h - 3)', material: 'hout-plaatmateriaal', lip: 'hout-loof' }, ({ kx, away }) => levers('', kx, ['6', '45'], '1050', away)),
    box('sluitplaat', ['if(rs, 42.5, W - 43.5)', 'if(rs, 43.5, W - 42.5)'], [8, 32], [950, 1150], RVS),
    shown('dorpel-aan', 'sd', box('dorpel', [55, 'W - 55'], [-3, 117], [0, 20], 'dark')),
    shown('koplatten', 'kl', facing('koplat-1', [TRIM()], -12, 12, 'hout-loof'), facing('koplat-2', [TRIM()], 114, 12, 'hout-loof'))],
  note: 'In de bron staat de deur van 880 x 2315 mm; de andere maten zijn voorbeelden. Het beslag, de scharnieren en het tochtprofiel zijn een algemene vorm.' });
/** A door closer with its arm on the face of a leaf, and a plate against kicks at the bottom of both faces. */
const closer = (id, dir) => shown(`${id}-dranger`, 'dr', box(`dranger-${id}`, beside(dir, 90, 340), [-52, 6], ['h - 130', 'h - 72'], 'steel'), rods(`drangerarm-${id}`, line([`${dir} * 215`, -20, 'h - 66'], [`${dir} * 420`, -60, 'h - 62'], [`${dir} * 160`, -10, 'h - 58']), 14, 'steel', 6));
const kick = (id, dir, w) => shown(`${id}-schopplaten`, 'sp', [[4.8, 6], [46, 47.2]].map(([y0, y1], i) => box(`schopplaat-${id}-${i + 1}`, beside(dir, 40, `${w} - 40`), [y0, y1], [40, 240], RVS)));
const POST2 = [['-b / 2', -50], ['50 - b / 2', -50], ['50 - b / 2', -10], ['54 - b / 2', -10], ['54 - b / 2', -7], ['61 - b / 2', -7], ['61 - b / 2', -10], ['65 - b / 2', -10], ['65 - b / 2', 47], ['62 - b / 2', 50], ['-b / 2', 50]];
const mirrored = (loop) => loop.map(([x, y]) => [`-(${x})`, y]).reverse();
const double = better('31-kozijnen/deur-dubbel', {
  parameters: [slope('a', 'α', 'Openingshoek loopdeur', 'Opening angle of the active leaf', 0, 0, 110), slope('as', 'α_s', 'Openingshoek standdeur', 'Opening angle of the inactive leaf', 0, 0, 110), no('gl', 'gl', 'Glas in de deuren', 'Glass in the doors'), no('dr', 'dr', 'Deurdrangers', 'Door closers'), yes('sp', 'sp', 'Schopplaten', 'Kick plates')],
  types: [[1300, 2100, 850], [1300, 2300, 850], [1450, 2300, 900], [1600, 2100, 950], [1600, 2300, 950], [1800, 2100, 850], [1800, 2300, 850], [1900, 2100, 900], [1900, 2400, 900], [2000, 2100, 950], [2000, 2400, 950], [2100, 2100, 1000], [2300, 2400, 1100], [2500, 2500, 1200]].map(([b, h, bd]) => type(`Dubbele deur ${b} x ${h}`, `Double door ${b} x ${h}`, { b, h, bd }, [`${b}x${h}`, 'stel deuren', 'loopdeur en standdeur'])),
  parts: [upright('kozijnstijl-1', [POST2], 0, 'h', 'enamel'), upright('kozijnstijl-2', [mirrored(POST2)], 0, 'h', 'enamel'), box('kozijnregel-1', ['50 - b / 2', 'b / 2 - 50'], [-50, -10], ['h - 50', 'h'], 'enamel'), box('kozijnregel-2', ['65 - b / 2', 'b / 2 - 65'], [-10, 50], ['h - 65', 'h'], 'enamel'),
    both((s, i) => box(`rubber-${i + 1}`, s > 0 ? ['b / 2 - 61', 'b / 2 - 54'] : ['54 - b / 2', '61 - b / 2'], [-10, -7], [0, 'h - 50'], 'rubber')),
    hung('loopdeur', { x: 'b / 2 - 51', y: -56, dir: '-1', turn: 'a', w: '(bd + 2)', f: 6, t: 40, z0: '8', z1: '(h - 53)', material: 'hout', lip: 'steel' }, ({ kx, away }) => [levers('', kx, ['6', '46'], '1050', away),
      box('aanslaglat', beside('-1', 'bd - 13', 'bd + 27'), [1, 5.9], [10, 'h - 55'], 'steel'), closer('loop', '-1'), kick('loop', '-1', 'bd + 2')]),
    hung('standdeur', { x: '51 - b / 2', y: -56, dir: '1', turn: '-as', w: '(b - 107 - bd)', f: 6, t: 40, z0: '8', z1: '(h - 53)', material: 'hout', lip: 'steel' }, () => [closer('stand', '1'), kick('stand', '1', '(b - 107 - bd)'), both((s, i) => box(`kantschuif-${i + 1}`, ['b - 107 - bd', 'b - 106 - bd'], [17, 35], s > 0 ? ['h - 303', 'h - 53'] : [8, 258], RVS))])],
  colours: { 'loopdeur-1': [0.16, 0.24, 0.38, 0.5], 'loopdeur-2': [0.16, 0.24, 0.38, 0.5], 'standdeur-1': [0.16, 0.24, 0.38, 0.5], 'standdeur-2': [0.16, 0.24, 0.38, 0.5] },
  note: 'Een algemene vorm; de vorm van een echt product wijkt af. De reeks maten is een gangbare keuze. De maten 1450 x 2100 en 1900 x 2200 zijn overgenomen.' });

// --- Hatches ------------------------------------------------------------------------------------
const crawl = better('23-vloeren/kruipluik', {
  parameters: [yes('iso', 'iso', 'Isolatie onder het luik', 'Insulation below the hatch'), wide('di', 'd_i', 'Dikte isolatie', 'Insulation thickness', 100, 30, 200), yes('ri', 'ri', 'Luikringen', 'Lifting rings'), no('vk', 'vk', 'Verankering in de vloer', 'Anchors in the floor')],
  types: [[600, 500], [600, 600], [800, 500], [800, 800], [900, 700], [1000, 600], [1000, 700], [1200, 600], [1200, 800]].map(([l, b]) => type(`Kruipluik ${l} x ${b}`, `Crawl-space hatch ${l} x ${b}`, { l, b }, [`${l}x${b}`, 'vloerluik'])),
  parts: (() => {
    const cup = (x, y, dx) => field(x, y).map(([p, q]) => [`${dx} + ${p}`, q]);
    const spots = ['0.36 * l', '-0.36 * l'];
    return [upright('lijf', [field('l / 2', 'b / 2'), field('l / 2 - th', 'b / 2 - th')], '-t', 't', ZN), upright('flens', [field('l / 2', 'b / 2'), field('l / 2 - bh', 'b / 2 - bh')], '-t - th', 'th', ZN),
      set('zonder-ring', { countX: 'if(ri, 0, 1)' }, box('luik-1', ['th + s - l / 2', 'l / 2 - th - s'], ['th + s - b / 2', 'b / 2 - th - s'], ['-t', 0], 'hout-plaatmateriaal-multiplex')),
      shown('met-ring', 'ri', upright('luik-2', [field('l / 2 - th - s', 'b / 2 - th - s'), ...spots.map((x) => cup(26, 42, x))], '-t', 't', 'hout-plaatmateriaal-multiplex'),
        spots.map((x, i) => [box(`ringkom-${i + 1}`, [`${x} - 26`, `${x} + 26`], [-42, 42], ['-t', '-t + 2'], RVS), upright(`ringplaat-${i + 1}`, [cup(26, 42, x), cup(19, 35, x)], '-t + 2', 't - 1.5', RVS), rods(`luikring-${i + 1}`, ringed([`${x} - 14`, -30, -3], [`${x} + 6`, -30, -3], [`${x} + 14`, -20, -3], [`${x} + 14`, 20, -3], [`${x} + 6`, 30, -3], [`${x} - 14`, 30, -3]), 5, RVS, 8)])),
      shown('isolatie-aan', 'iso', upright('isolatie', [field('l / 2 - bh - 6', 'b / 2 - bh - 6')], '-t - di', 'di', 'isolatie-eps'), upright('kierdichting', [field('l / 2 - bh', 'b / 2 - bh'), field('l / 2 - bh - 6', 'b / 2 - bh - 6')], '-t - th - 12', 12, 'rubber')),
      shown('verankering', 'vk', four((sx, front, n) => rods(`ankerstrip-${n}`, line([`${sx} * 0.3 * l`, `${front ? -1 : 1} * b / 2`, '-0.6 * t'], [`${sx} * 0.3 * l`, `${front ? -1 : 1} * (b / 2 + 60)`, '-0.6 * t'], [`${sx} * 0.3 * l`, `${front ? -1 : 1} * (b / 2 + 80)`, '-0.6 * t - 40']), 8, ZN, 6)))];
  })(),
  note: 'De dikte van de hoeklijn is een voorbeeld. De andere maten zijn een eigen maatreeks. De isolatie, de kierdichting, de luikringen en de verankering zijn een eigen voorbeeld.' });
/** A gas spring between two points in the y-z plane at x: a cylinder of a fixed length and its rod. */
const spring = (id, x, [py, pz], [qy, qz], cylinder) => {
  const l = `sqrt((${qy} - (${py})) * (${qy} - (${py})) + (${qz} - (${pz})) * (${qz} - (${pz})))`;
  const m = [`${py} + (${qy} - (${py})) * (${cylinder}) / ${l}`, `${pz} + (${qz} - (${pz})) * (${cylinder}) / ${l}`];
  return [rods(`${id}`, [[[x, py, pz], [x, ...m]]], 22, 'black', 12), rods(`${id}-stang`, [[[x, ...m], [x, qy, qz]]], 10, 'chrome', 10), rods(`${id}-kogel`, [[[`${x} - 9`, py, pz], [`${x} + 9`, py, pz]], [[`${x} - 9`, qy, qz], [`${x} + 9`, qy, qz]]], 16, 'steel', 10)];
};
const floorHatch = better('23-vloeren/vloerluik', {
  parameters: [yes('gv', 'gv', 'Gasveren', 'Gas springs'), yes('tp', 'tp', 'Tranenplaat', 'Tread plate')],
  types: [[600, 900], [700, 700], [750, 750], [800, 1000], [800, 1200], [900, 900], [1000, 1200], [1200, 1200], [1200, 1500], [1500, 1500]].map(([b, l]) => type(`Vloerluik ${b} x ${l}`, `Floor hatch ${b} x ${l}`, { b, l, hr: 50 }, [`${b}x${l}`, 'kelderluik', 'inspectieluik', 'mangat'])),
  parts: (() => {
    const lid = (y, z) => [`5 + (${y}) * cos(a) - (${z}) * sin(a)`, `-8 + (${y}) * sin(a) + (${z}) * cos(a)`];
    const stud = (w) => [[-14, 0], [0, -4], [14, 0], [0, 4]].map(([x, y]) => [(x - w * y) * Math.SQRT1_2, (w * x + y) * Math.SQRT1_2].map((v) => v.toFixed(2)));
    return [upright('rand', [area(-6, 'b + 6', -6, 'l + 6'), area(0, 'b', 0, 'l')], '-hr', 'hr', ZN), upright('randflens', [area(0, 'b', 0, 'l'), area(40, 'b - 40', 40, 'l - 40')], '-hr', 6, ZN), upright('kierdichting', [area(2, 'b - 2', 6, 'l - 2'), area(14, 'b - 14', 18, 'l - 14')], '6 - hr', 'hr - 14', 'rubber'),
      set('randankers', { countX: 2, stepX: '0.6 * b', dx: '0.2 * b' }, rods('randanker', [[[0, -6, '-0.5 * hr'], [0, -70, '-0.5 * hr']], [[0, 'l + 6', '-0.5 * hr'], [0, 'l + 70', '-0.5 * hr']]], 10, ZN, 6)),
      // In the lid x runs from the hinge and y to the left, so that it can turn as a whole.
      set('luikdraai', { lean: 'a', swing: 90, dy: 5, dz: -8 }, box('luik', [0, 'l - 10'], ['5 - b', -5], [0, 8], ZN), set('verstijvingen', { countY: 3, stepY: 'b / 4', dy: '-0.75 * b' }, box('verstijving', [40, 'l - 60'], [-3, 3], [-30, 0], ZN)),
        shown('tranen', 'tp', set('tranenrij', { countX: 'round((l - 130) / 60)', stepX: 60, dx: 50, countY: 'round((b - 60) / 60)', stepY: '(b - 60) / round((b - 60) / 60)', dy: '30 - b + (b - 60) / round((b - 60) / 60) / 2' }, upright('traan-1', [stud(1)], 8, 1.5, ZN), upright('traan-2', [stud(-1).map(([x, y]) => [`${x} + 30`, y])], 8, 1.5, ZN))),
        box('greepplaat', ['l - 72', 'l - 22'], ['-b / 2 - 75', '-b / 2 + 75'], [8, 10], RVS), box('greepkom', ['l - 64', 'l - 30'], ['-b / 2 - 62', '-b / 2 + 62'], [10, 10.4], 'dark'), rods('greep', [[['l - 47', '-b / 2 - 62', 11], ['l - 47', '-b / 2 + 62', 11]]], 9, RVS, 10),
        can('slot', 8, 11, 34, RVS, { dx: 'l - 47', dy: '-b / 2 - 110' }), box('slotgat', ['l - 53', 'l - 41'], ['-b / 2 - 112', '-b / 2 - 108'], [11, 11.4], 'black'),
        both((q, i) => box(`scharnierblad-${i + 1}`, [6, 60], [`-b / 2 + ${q} * 0.32 * b - 40`, `-b / 2 + ${q} * 0.32 * b + 40`], [8, 11], RVS))),
      both((q, i) => rods(`scharnier-${i + 1}`, [[[`b / 2 + ${q} * 0.32 * b - 40`, 4, 2], [`b / 2 + ${q} * 0.32 * b + 40`, 4, 2]]], 12, RVS, 14)),
      shown('gasveren', 'gv', [22, 'b - 22'].map((x, i) => [box(`gasveerlip-${i + 1}`, [`${x} - 4`, `${x} + 4`], ['0.62 * l - 25', '0.62 * l + 25'], ['-hr - 105', '-hr'], ZN), spring(`gasveer-${i + 1}`, x, ['0.62 * l', '-hr - 90'], lid('0.25 * l', '-20'), '0.36 * l')]))];
  })(),
  note: 'Alleen de vorm komt uit de bibliotheek; de maten zijn gangbare maten en dus aangenomen. De bovenkant van het luik ligt gelijk met de vloer. De gasveren zijn een algemene vorm en niet berekend.' });
const roofHatch = better('27-daken/dakluik', {
  parameters: [slope('a', 'α', 'Openingshoek', 'Opening angle', 0, 0, 90), yes('fl', 'fl', 'Dakflens', 'Roof flange'), no('hg', 'hg', 'Handgreep naast het luik', 'Handrail beside the hatch')],
  types: [[700, 700], [900, 600], [1000, 700], [1000, 1000], [1200, 900], [1200, 1200], [1500, 800], [1500, 1500], [2000, 1000], [2500, 700], [2500, 1000]].flatMap(([l, b]) => [type(`Dakluik ${l} x ${b}`, `Roof hatch ${l} x ${b}`, { l, b, h: 300, t: 50, td: 60 }, [`${l}x${b}`, 'dakuitgang', 'daktoegang'])]),
  parts: (() => {
    const around = (e, f = e) => area(`-t - (${e})`, `l + t + ${e}`, `-b / 2 - t - (${f})`, `b / 2 + t + ${f}`);
    // The hinge lies behind the upstand; in the lid x runs from the hinge to the front and y along the length.
    const [axis, up] = ['(b / 2 + t + 16)', '(h + 6)'];
    const lid = (u, z) => [`${axis} - ((${u}) * cos(a) - (${z}) * sin(a))`, `${up} + (${u}) * sin(a) + (${z}) * cos(a)`];
    const far = '(b + 2 * t + 32)';
    return [upright('opstand-buiten', [around(0), around(-2)], 0, 'h', 'metaal-aluminium'), upright('opstand-isolatie', [around(-2), area(-2, 'l + 2', '-b / 2 - 2', 'b / 2 + 2')], 0, 'h - 2', 'isolatie-pir'), upright('opstand-binnen', [area(-2, 'l + 2', '-b / 2 - 2', 'b / 2 + 2'), area(0, 'l', '-b / 2', 'b / 2')], 0, 'h', 'metaal-aluminium'), upright('opstand-boven', [around(-2), area(-2, 'l + 2', '-b / 2 - 2', 'b / 2 + 2')], 'h - 2', 2, 'metaal-aluminium'),
      upright('luikdichting', [around(-12), around(-26)], 'h', 5, 'rubber'),
      upright('kraalrand', [around(9), around(0)], 'h - 95', 3, 'metaal-aluminium'),
      shown('dakflens-aan', 'fl', upright('dakflens', [around(90), around(0)], 0, 3, 'metaal-aluminium'), set('flensschroeven-1', { countX: 'round(l / 200)', stepX: '(l + 2 * t) / round(l / 200)', dx: '(l + 2 * t) / round(l / 200) / 2 - t', countY: 2, stepY: 'b + 2 * t + 90', dy: '-b / 2 - t - 45' }, rods('flensschroef-1', [[[0, 0, 3], [0, 0, 7]]], 13, ZN, 6)), set('flensschroeven-2', { countX: 2, stepX: 'l + 2 * t + 90', dx: '-t - 45', countY: 'round(b / 200)', stepY: '(b + 2 * t) / round(b / 200)', dy: '(b + 2 * t) / round(b / 200) / 2 - b / 2 - t' }, rods('flensschroef-2', [[[0, 0, 3], [0, 0, 7]]], 13, ZN, 6))),
      set('dekseldraai', { lean: 'a', swing: -90, dy: axis, dz: up },
        upright('deksel-rand', [[[16, '-t - 14'], [far, '-t - 14'], [far, 'l + t + 14'], [16, 'l + t + 14'], [16, 'l + t + 12'], [`${far} - 2`, 'l + t + 12'], [`${far} - 2`, '-t - 12'], [16, '-t - 12']]], -70, 'td + 46', 'metaal-aluminium'), box('deksel-achter', [0, 16], ['-t - 14', 'l + t + 14'], [-1, 'td - 24'], 'metaal-aluminium'),
        box('deksel-isolatie', [16, `${far} - 2`], ['-t - 12', 'l + t + 12'], [1, 'td - 24'], 'isolatie-pir'), box('deksel-binnen', [16, `${far} - 2`], ['-t - 12', 'l + t + 12'], [-0.5, 1], 'metaal-aluminium'),
        set('deksel-plaats', { dx: `${far} / 2`, dy: 'l / 2' }, frustum('deksel', [far, 'l + 2 * t + 28'], [`${far} - 160`, 'l + 2 * t - 132'], ['td - 24', 'td - 6'], 'metaal-aluminium')),
        box('dekselgreep-voet', [far, `${far} + 5`], ['l / 2 - 70', 'l / 2 + 70'], [-52, -12], RVS), rods('dekselgreep', bent([`${far} + 5`, 'l / 2 - 55', -32], [[0, 1, 38], [1, 1, 110], [0, 1, -38]].map(([x, w, v], i) => (i === 2 ? [0, -1, 38] : [x, w, v])), 10), 12, RVS, 10), rods('binnengreep', bent([`0.85 * ${far}`, 'l / 2 - 80', -0.5], [[2, -1, 50], [1, 1, 160], [2, 1, 50]], 12), 16, 'yellow', 10)),
      set('scharnieren', { countX: 'max(2, round(l / 700) + 1)', stepX: '(l - 160) / (max(2, round(l / 700) + 1) - 1)', dx: 80 }, rods('scharnier', [[[-50, axis, up], [50, axis, up]]], 16, RVS, 14), box('scharnierblad', [-50, 50], ['b / 2 + t', 'b / 2 + t + 4'], ['h - 60', 'h - 2'], RVS)),
      ['26', 'l - 26'].map((x, i) => [box(`gasveerplaat-${i + 1}`, i ? ['l - 15', 'l'] : [0, 15], [`${axis} - 0.62 * ${far} - 30`, `${axis} - 0.62 * ${far} + 30`], ['h - 170', 'h - 100'], ZN), spring(`gasveer-${i + 1}`, x, [`${axis} - 0.62 * ${far}`, 'h - 135'], lid(`0.25 * ${far}`, '-14'), `0.36 * ${far}`)]),
      shown('handgreep-aan', 'hg', rods('handgreep', both((q) => bent([q > 0 ? 'l + t + 60' : '-t - 60', '0 - 0.3 * b', 3], [[2, 1, 'h + 900'], [1, 1, '0.6 * b'], [2, -1, 'h + 900']], 60)).flat(1), 34, 'yellow', 14), both((q, i) => both((r, j) => box(`handgreepvoet-${2 * i + j + 1}`, q > 0 ? ['l + t + 20', 'l + t + 100'] : ['-t - 100', '-t - 20'], [`${r} * 0.3 * b - 40`, `${r} * 0.3 * b + 40`], [3, 11], ZN))))];
  })(),
  note: 'De typen met een RH-nummer komen uit de reeks van Gorter; de andere maten zijn een eigen voorbeeld. De maten zijn als dagmaat opgevat; vraag de fabrikant naar de actuele reeks. De isolatie, de scharnieren, de gasveren en de dakflens zijn een algemene vorm.' });

// --- Railings -----------------------------------------------------------------------------------
const ALU = 'metaal-aluminium';
/** Hexagon bolt heads with a washer, standing on z. */
const bolts = (id, spots, z, d = 18, h = 8) => [rods(`${id}-ring`, spots.map(([x, y]) => [[x, y, z], [x, y, `${z} + 2`]]), d * 1.5, ZN, 14), rods(id, spots.map(([x, y]) => [[x, y, `${z} + 2`], [x, y, `${z} + ${2 + h}`]]), d, ZN, 6)];
const glassRail = better('34-balustrades/balustrade-glas', {
  parameters: [no('ba', 'ba', 'Balusters met glasklemmen', 'Posts with glass clamps'), yes('kp', 'kp', 'Bovenprofiel', 'Cap rail'), no('ln', 'ln', 'Leuning', 'Handrail'), wide('hw', 'h_l', 'Hoogte leuning', 'Height of the handrail', 900, 700, 1000), no('an', 'an', 'Ankers in de vloer', 'Anchors in the floor'), wide('vm', 'v_m', 'Grootste vakmaat', 'Largest pane width', 1300, 600, 2000), { name: 'nv', symbol: 'n_v', kind: 'integer', unit: '1', role: 'computed', names: [{ language: 'nl', text: 'Aantal ruiten' }, { language: 'en', text: 'Number of panes' }] }],
  formulas: [{ parameter: 'nv', expression: 'max(1, round(L / vm + 0.49))' }],
  types: [[900, 16], [1000, 12], [1100, 16], [1100, 24], [1200, 16], [1300, 24]].map(([h, t]) => type(`Glasbalustrade ${h}, ${t} mm`, `Glass railing ${h}, ${t} mm`, { h, t }, ['glazen balustrade', `glas ${t} mm`], `h${h}-${t}`)),
  parts: (() => {
    // Laminated glass: two panes with a thin layer between them.
    const pane = (id, x, z) => [box(`${id}-1`, x, ['-t / 2', '-0.4'], z, 'glas-helder'), box(`${id}-2`, x, [0.4, 't / 2'], z, 'glas-helder')];
    const top = 'if(kp, h - 4, h)';
    const w = '(t / 2 + 20)';
    const field2 = '((L - 42) / nv)';
    return [
      set('klemprofiel-aan', { countX: 'if(ba, 0, 1)' }, sideways('klemprofiel', [[[`-${w}`, 0], [w, 0], [w, 118], [`${w} - 2`, 120], ['t / 2 + 8', 120], ['t / 2 + 8', 15], ['-t / 2 - 8', 15], ['-t / 2 - 8', 120], [`2 - ${w}`, 120], [`-${w}`, 118]]], 3, 'L - 6', ALU),
        both((s, i) => [box(`eindkap-${i + 1}`, s > 0 ? ['L - 3', 'L'] : [0, 3], [`-${w}`, w], [0, 120], ALU), sideways(`klemrubber-${i + 1}`, [(s > 0 ? [['t / 2', 60], ['t / 2 + 8', 60], ['t / 2 + 8', 120], ['t / 2 + 10', 120], ['t / 2 + 10', 123], ['t / 2', 126]] : [['-t / 2', 126], ['-t / 2 - 10', 123], ['-t / 2 - 10', 120], ['-t / 2 - 8', 120], ['-t / 2 - 8', 60], ['-t / 2', 60]])], 3, 'L - 6', 'rubber')]),
        shown('ankers', 'an', set('ankerrij', { countX: 'max(1, round(L / 300))', stepX: 'L / max(1, round(L / 300))', dx: 'L / max(1, round(L / 300)) / 2' }, rods('anker', [[[0, 0, -110], [0, 0, 0]]], 12, RVS, 10)))),
      set('ruiten', { countX: 'if(ba, 0, nv)', stepX: 'L / nv' }, pane('glas', ['if(nv > 1, 4, 3)', 'L / nv - if(nv > 1, 4, 3)'], [15, top])),
      shown('balusters-aan', 'ba', set('balusters', { countX: 'nv + 1', stepX: field2, dx: 21 }, post('baluster', [[8, 0], [8, 21.2], ['h - 60', 21.2], ['h - 57', 19], ['h - 57', 0]], RVS), post('voetplaat', [[0, 0], [0, 50], [7, 50], [8, 49], [8, 0]], RVS), post('voetrozet', [[8, 21.2], [8, 40], [14, 34], [20, 21.2]], RVS), can('balusterstift', 'h - 57', 'h - 34', 14, RVS)),
        set('ruiten-2', { countX: 'nv', stepX: field2, dx: 21 }, pane('glas-3', ['36', `${field2} - 36`], [90, 'h - 75']),
          both((s, i) => both((q, k) => { const x = (e) => (s > 0 ? `${field2} - ${e}` : `${e}`); const z = q > 0 ? 'h - 250' : '290'; return [facing(`glasklem-${2 * i + k + 1}`, [[[`min(${x(18)}, ${x(62)})`, `${z} - 24`], [`max(${x(18)}, ${x(62)})`, `${z} - 24`], [`max(${x(18)}, ${x(62)})`, `${z} + 24`], [`min(${x(18)}, ${x(62)})`, `${z} + 24`]]], '-t / 2 - 9', 7, RVS), facing(`glasklem-${2 * i + k + 5}`, [[[`min(${x(18)}, ${x(62)})`, `${z} - 24`], [`max(${x(18)}, ${x(62)})`, `${z} - 24`], [`max(${x(18)}, ${x(62)})`, `${z} + 24`], [`min(${x(18)}, ${x(62)})`, `${z} + 24`]]], 't / 2 + 2', 7, RVS), rods(`klemschroef-${2 * i + k + 1}`, [[[x(30), '-t / 2 - 11', z], [x(30), 't / 2 + 11', z]]], 10, 'steel', 10), box(`klemrubber-${2 * i + k + 3}`, [`min(${x(38)}, ${x(60)})`, `max(${x(38)}, ${x(60)})`], ['-t / 2 - 2', 't / 2 + 2'], [`${z} - 22`, `${z} + 22`], 'rubber')]; }))),
        rods('bovenregel', [[[0, 0, 'h - 21'], ['L', 0, 'h - 21']]], 42, RVS, 24)),
      set('bovenprofiel-aan', { countX: 'if(ba, 0, if(kp, 1, 0))' }, sideways('bovenprofiel', [[['-t / 2 - 5', 'h - 28'], ['-t / 2', 'h - 28'], ['-t / 2', 'h - 4'], ['t / 2', 'h - 4'], ['t / 2', 'h - 28'], ['t / 2 + 5', 'h - 28'], ['t / 2 + 5', 'h - 2'], ['t / 2 + 3', 'h'], ['-t / 2 - 3', 'h'], ['-t / 2 - 5', 'h - 2']]], 0, 'L', RVS)),
      shown('leuning-aan', 'ln', rods('leuning', [[[40, '-t / 2 - 65', 'hw - 21'], ['L - 40', '-t / 2 - 65', 'hw - 21']]], 42, RVS, 24), both((s, i) => rods(`leuningkap-${i + 1}`, [[[s > 0 ? 'L - 40' : 40, '-t / 2 - 65', 'hw - 21'], [s > 0 ? 'L - 36' : 36, '-t / 2 - 65', 'hw - 21']]], 38, RVS, 24)),
        set('leuningdragers', { countX: 'max(2, round(L / 900) + 1)', stepX: '(L - 300) / (max(2, round(L / 900) + 1) - 1)', dx: 150 }, rods('leuningdrager', line([0, '-t / 2', 'hw - 75'], [0, '-t / 2 - 55', 'hw - 75'], [0, '-t / 2 - 65', 'hw - 65'], [0, '-t / 2 - 65', 'hw - 42']), 12, RVS, 12), rods('leuningrozet', [[[0, '-t / 2 - 6', 'hw - 75'], [0, '-t / 2', 'hw - 75']], [[0, 't / 2', 'hw - 75'], [0, 't / 2 + 6', 'hw - 75']]], 45, RVS, 20)))];
  })(),
  note: 'Het klemprofiel, de balusters, de glasklemmen en de leuning zijn een eigen voorbeeld; de leverancier bepaalt de glasopbouw. Toets hoogte, openingen en sterkte aan de bouwregels. De andere maten zijn een eigen maatreeks.' });
const sheetRail = better('34-balustrades/balustrade-plaat', {
  parameters: [wide('am', 'a_m', 'Grootste afstand balusters', 'Largest spacing of the posts', 1200, 500, 2000), yes('vp', 'vp', 'Voetplaten', 'Base plates'), no('zb', 'zb', 'Bevestiging in de dagkant', 'Fixing in the reveal'), { name: 'nv', symbol: 'n_v', kind: 'integer', unit: '1', role: 'computed', names: [{ language: 'nl', text: 'Aantal velden' }, { language: 'en', text: 'Number of fields' }] }],
  formulas: [{ parameter: 'nv', expression: 'max(1, round(L / am + 0.49))' }],
  types: [[1000, 'balkon', 100], [1100, 'balkon', 100], [1300, 'balkon', 100], [1000, 'frans balkon', 50], [1100, 'frans balkon', 50]].map(([h, kind, o]) => ({ ...type(`Plaatbalustrade ${h}, ${kind}`, `Sheet railing ${h}, ${o > 50 ? 'balcony' : 'French balcony'}`, { h, b: 60, t: 20, tp: 3, o }, [`hekwerk plaat ${kind}`], `h${h}-${kind.replace(' ', '-')}`) })),
  parts: (() => {
    const step = '((L - t) / nv)';
    const bead = (id, y0) => facing(id, [[['t', 'o'], [step, 'o'], [step, 'h - t'], ['t', 'h - t']], [['t + 14', 'o + 14'], ['t + 14', 'h - t - 14'], [`${step} - 14`, 'h - t - 14'], [`${step} - 14`, 'o + 14']]], y0, '0.3 * t', ALU);
    const rail = [['-b / 2', 'h - t + 3'], ['3 - b / 2', 'h - t'], ['b / 2 - 3', 'h - t'], ['b / 2', 'h - t + 3'], ['b / 2', 'h - 3'], ['b / 2 - 3', 'h'], ['3 - b / 2', 'h'], ['-b / 2', 'h - 3']];
    const foot = (id, x0) => [box(`voetplaat-${id}`, [x0, `${x0} + 90`], [-45, 45], [0, 8], ALU), bolts(`voetbout-${id}`, both((s) => both((q) => [`${x0} + 45 + ${s * 31}`, q * 31])).flat(1), 8, 13, 7)];
    return [sideways('regel', [rail], 2, 'L - 4', ALU), both((s, i) => box(`regelkap-${i + 1}`, s > 0 ? ['L - 2', 'L'] : [0, 2], ['2 - b / 2', 'b / 2 - 2'], ['h - t + 2', 'h - 2'], ALU)),
      set('balusters', { countX: 'nv + 1', stepX: step }, upright('baluster', [[[1.5, '-t / 2'], ['t - 1.5', '-t / 2'], ['t', '1.5 - t / 2'], ['t', 't / 2 - 1.5'], ['t - 1.5', 't / 2'], [1.5, 't / 2'], [0, 't / 2 - 1.5'], [0, '1.5 - t / 2']]], 0, 'h - t', ALU)),
      set('velden', { countX: 'nv', stepX: step }, box('plaat', ['t', step], ['-tp / 2', 'tp / 2'], ['o', 'h - t'], ALU), bead('glaslijst-1', '-tp / 2 - 0.3 * t'), bead('glaslijst-2', 'tp / 2'),
        set('popnagels', { countX: 5, stepX: `(${step} - t - 60) / 4`, dx: 't + 30', countZ: 2, stepZ: 'h - t - o - 14', dz: 'o + 7' }, rods('popnagel', [[[0, '-tp / 2 - 0.3 * t - 1.5', 0], [0, 'tp / 2 + 0.3 * t + 1.5', 0]]], 7, 'steel', 8))),
      shown('voetplaten', 'vp', foot('links', '0'), foot('rechts', '(L - 90)'), set('tussenvoeten', { countX: 'nv - 1', stepX: step, dx: `${step} + t / 2 - 45` }, foot('midden', '0'))),
      shown('dagkant', 'zb', both((s, i) => both((q, k) => [box(`dagkantplaat-${2 * i + k + 1}`, s > 0 ? ['L', 'L + 6'] : [-6, 0], [-30, 30], q > 0 ? ['h - 200', 'h - 100'] : ['200', '300'], ALU), rods(`dagkantanker-${2 * i + k + 1}`, [[[s > 0 ? 'L + 6' : -6, 0, q > 0 ? 'h - 150' : 250], [s > 0 ? 'L + 80' : -80, 0, q > 0 ? 'h - 150' : 250]]], 10, ZN, 10)])))];
  })(),
  values: Object.fromEntries([1000, 1100, 1200].map((h) => [`h${h}-frans-balkon`, { vp: false, zb: true }])),
  note: 'De tussenbalusters, de lijsten langs de plaat en de bevestiging zijn een eigen voorbeeld. Toets hoogte, openingen en sterkte aan de bouwregels.' });

// --- Facade, roof edge and garden ---------------------------------------------------------------
const spandrel = better('28-prefab-beton/borstwering-sandwich', {
  parameters: [no('og', 'og', 'Opengewerkt getekend', 'Drawn cut open'), yes('ha', 'ha', 'Hijsankers', 'Lifting anchors'), yes('ip', 'ip', 'Ingestorte platen', 'Cast-in plates')],
  types: [[600, 100, 120, 70], [800, 120, 120, 80], [900, 120, 140, 80], [1100, 120, 140, 80], [1300, 150, 160, 80], [1800, 150, 180, 80]].map(([h, ti, is, tu]) => type(`Borstweringselement ${h}`, `Spandrel panel ${h}`, { h, ti, is, tu }, [`h${h}`, 'gevelelement', 'sandwichelement', 'borstwering'], `h${h}`)),
  parts: (() => {
    const [x1, x2] = ['if(og, 0.45 * L, 0)', 'if(og, 0.25 * L, 0)'];
    const out = '(0 - is - tu)';
    const ties = 'max(2, round(L / 900))';
    return [drawn('binnenblad', [[[10, 0], ['ti - 10', 0], ['ti', 10], ['ti', 'h - 10'], ['ti - 10', 'h'], [0, 'h'], [0, 0]]], 0, 'L', PREFAB),
      drawn('isolatie', [[['-is', 0], [0, 0], [0, 'h - 60'], ['-is', 'h - 60']]], x2, `L - ${x2}`, 'isolatie-pir'),
      // The front leaf has a drip groove below and falls to the front at the top.
      drawn('buitenblad', [[[`${out} + 8`, -60], [`${out} + 22`, -60], [`${out} + 26`, -48], [`${out} + 38`, -48], [`${out} + 42`, -60], ['-is', -60], ['-is', 'h - 60'], [0, 'h - 60'], [0, 'h'], [`${out} + 8`, 'h - 20'], [out, 'h - 28'], [out, -52]]], x1, `L - ${x1}`, PREFAB),
      set('koppelankers', { countX: ties, stepX: `L / ${ties}`, dx: `L / ${ties} / 2`, countZ: 2, stepZ: '0.5 * h', dz: '0.2 * h' }, rods('koppelanker', [[[-40, '-is - 50', 0], [0, 50, 0]], [[0, 50, 0], [40, '-is - 50', 0]]], 6, RVS, 6)),
      shown('wapeningsnet', 'og', set('net-staand', evenly(40, 'L - 40', 150, 'X'), rods('netstaaf-1', [[[0, '-is - 0.5 * tu', -30], [0, '-is - 0.5 * tu', 'h - 50']]], 6, BAR, 6)), set('net-liggend', evenly(-20, 'h - 60', 150, 'Z'), rods('netstaaf-2', [[[30, '-is - 0.5 * tu + 6', 0], ['L - 30', '-is - 0.5 * tu + 6', 0]]], 6, BAR, 6))),
      shown('hijsankers-aan', 'ha', set('hijsankers', { countX: 2, stepX: '0.56 * L', dx: '0.22 * L' }, lifting('hijsanker', 'h', { dy: 'ti / 2' }))),
      shown('platen-aan', 'ip', set('platen', { countX: 2, stepX: 'L - 500', dx: 250, countZ: 2, stepZ: '0.7 * h', dz: '0.15 * h' }, box('lasplaat', [-75, 75], ['ti', 'ti + 1'], [-60, 60], ZN), rods('plaatgat', both((s) => [[s * 40, 'ti + 1', 0], [s * 40, 'ti + 1.5', 0]]), 20, 'dark', 14)))];
  })(),
  note: 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze. De koppelankers, de hijsankers, de ingestorte platen en de waterhol zijn een eigen voorbeeld. De wapening is alleen als voorbeeld te zien in de opengewerkte tekening; de constructeur bepaalt de maten en de wapening.' });
const fascia = better('27-daken/boeiboord', {
  parameters: [no('rg', 'rg', 'Regels achter de plank', 'Battens behind the board'), no('tr', 'tr', 'Daktrim', 'Roof edge trim'), yes('sc', 'sc', 'Schroeven', 'Screws'), { ...no('gv', 'gv', 'Gegroefd', 'With grooves') }],
  types: [[18, 150], [18, 250], [20, 150], [20, 250], [20, 350], [22, 200], [22, 300], [28, 200], [28, 300], [28, 400]].map(([t, h]) => type(`Boeiboord ${t} x ${h}`, `Fascia board ${t} x ${h}`, { t, h }, [`${t}x${h}`, 'boeideel', 'gootplank'], `${t}x${h}`)),
  parts: (() => {
    const [f, k] = ['-t / 2', 't / 2'];
    // Slanted at the bottom, so that water drips off at the front; the grooves close when the setting is off.
    const grooves = [1, 2].flatMap((i) => { const z = `h / 2 - ${i} * h / 3`; const e = (v) => `${z} ${v < 0 ? '-' : '+'} ${Math.abs(v)}`; return [[f, e(4)], [`${f} + if(gv, 5, 0.02)`, e(2)], [`${f} + if(gv, 5, 0.02)`, e(-2)], [f, e(-4)]]; });
    return [drawn('boeiboord', [[[k, 'h / 2'], [`${f} + 3`, 'h / 2'], [f, 'h / 2 - 3'], ...grooves, [f, '-h / 2 + 2'], [`${f} + 2`, '-h / 2'], [k, '-h / 2 + 0.35 * t']]], 0, 'L', 'hout-vuren'),
      set('schroefrij', { countX: 'if(sc, max(1, round(L / 600)), 0)', stepX: 'L / max(1, round(L / 600))', dx: 'L / max(1, round(L / 600)) / 2', countZ: 2, stepZ: 'h - 60', dz: '30 - h / 2' }, rods('schroefkop', [[[0, `${f} - 0.8`, 0], [0, f, 0]]], 9, RVS, 14), rods('schroefbit', [[[0, `${f} - 1`, 0], [0, `${f} - 0.8`, 0]]], 4, 'dark', 6)),
      shown('regels-aan', 'rg', set('regels', { countX: 'max(1, round(L / 600))', stepX: 'L / max(1, round(L / 600))', dx: 'L / max(1, round(L / 600)) / 2' }, box('regel', [-22, 22], [k, `${k} + 28`], ['20 - h / 2', 'h / 2 - 5'], 'pine'))),
      shown('trim-aan', 'tr', sideways('daktrim', [[[`${f} - 6`, 'h / 2 - 35'], [`${f} - 4`, 'h / 2 - 35'], [`${f} - 4`, 'h / 2 + 33'], [`${f} + 4`, 'h / 2 + 33'], [`${f} + 4`, 'h / 2 + 2'], [`${k} + 60`, 'h / 2 + 2'], [`${k} + 60`, 'h / 2 + 4'], [`${f} + 6`, 'h / 2 + 4'], [`${f} + 6`, 'h / 2 + 35'], [`${f} - 6`, 'h / 2 + 35']]], 0, 'L', ALU))];
  })(),
  note: 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze. De maat 20 x 300 is overgenomen. De schuine onderkant, de regels en de daktrim zijn een eigen voorbeeld.' });
const fence = better('landschap/schutting', {
  parameters: [no('bv', 'bv', 'Betonvoeten', 'Concrete footings'), no('od', 'od', 'Betonnen onderplaat', 'Concrete base board'), no('dl', 'dl', 'Deklat', 'Capping rail'), no('ps', 'ps', 'Schoren aan de achterkant', 'Braces at the back')],
  types: [[900, 1800, 145, 18], [1200, 1800, 145, 18], [2000, 1800, 145, 18]].map(([h, a, bp, tp]) => type(`Schutting ${h} hoog`, `Fence ${h} high`, { h, a, bp, tp }, [`${h}`, 'tuinscherm', 'erfafscheiding', 'tuinhek'], `h${h}`)),
  parts: (() => {
    const m = 'round(n * a / (bp - 20))';
    const rail = [[35, 0], [77, 0], [80, 3], [80, 45], [38, 45], [35, 39]];
    const plank = [[3, 80], ['bp - 25', 80], ['bp - 25', '78 + tp'], ['bp - 27', '80 + tp'], [5, '80 + tp'], [3, '78 + tp']];
    return [set('palen', { countX: 'n + 1', stepX: 'a' }, upright('paal', [cutSquare('35', 4)], -600, 'h + 632', 'hout'), upright('paalkop-1', [field(41, 41)], 'h + 32', 6, ZN), frustum('paalkop-2', [82, 82], [10, 10], ['h + 38', 'h + 50'], ZN),
      set('regelbouten', { countZ: 3, stepZ: '(h - 350) / 2', dz: 172 }, rods('regelbout', [[[0, -41, 0], [0, -35, 0]]], 17, ZN, 6), rods('regelring', [[[0, -36.5, 0], [0, -35, 0]]], 28, ZN, 14)),
      shown('betonvoeten', 'bv', upright('betonvoet', [cutSquare('150', 20), field(35.1, 35.1)], -600, 570, 'beton')),
      shown('schoren-aan', 'ps', rods('schoor', [[[0, -35, '0.65 * h'], [0, '-35 - 0.45 * h', -100]]], 60, 'hout', 4), rods('schoorbout', [[[-44, -52, '0.65 * h - 25'], [44, -52, '0.65 * h - 25']]], 14, ZN, 6))),
      set('regels', { countZ: 3, stepZ: '(h - 350) / 2', dz: 150 }, sideways('regel', [rail], 0, 'n * a', 'hout')),
      set('planken', { countX: m, stepX: `n * a / ${m}` }, upright('plank', [plank], 50, 'h - 50', 'hout'), set('schroeven', { countZ: 3, stepZ: '(h - 350) / 2', dz: 172, countX: 2, stepX: '0.5 * (bp - 28)', dx: '3 + 0.25 * (bp - 28)' }, rods('schroef', [[[0, '80 + tp', 0], [0, '81 + tp', 0]]], 8, RVS, 6))),
      shown('onderplaten-aan', 'od', set('onderplaten', { countX: 'n', stepX: 'a' }, box('onderplaat', [36, 'a - 36'], [-18, 18], [-150, 48], PREFAB))),
      shown('deklat-aan', 'dl', sideways('deklat', [[[37, 'h'], ['100 + tp', 'h'], ['100 + tp', 'h + 18'], [68, 'h + 28'], [37, 'h + 22']]], 0, 'n * a', 'hout'))];
  })(),
  colours: { paal: [0.5, 0.36, 0.23, 0.1], regel: [0.52, 0.38, 0.24, 0.1], plank: [0.6, 0.43, 0.27, 0.1], deklat: [0.56, 0.4, 0.25, 0.1], schoor: [0.5, 0.36, 0.23, 0.1] },
  note: 'De maten zijn gangbare maten en aangenomen; kijk voor een bestelling bij de leverancier. De paalkappen, de betonvoeten, de onderplaat en de schoren zijn een eigen voorbeeld.' });
const deck = better('landschap/vlonder', {
  parameters: [no('gr', 'gr', 'Gegroefde planken', 'Grooved boards'), no('td', 'td', 'Tegels onder de regels', 'Tiles under the joists'), no('rb', 'rb', 'Randplanken', 'Edge boards')],
  types: [[90, 28, 5], [120, 28, 6], [145, 24, 6], [145, 40, 6], [190, 28, 7], [190, 40, 8]].map(([bp, tp, vg]) => type(`Vlonder, plank ${tp} x ${bp}`, `Decking, board ${tp} x ${bp}`, { bp, tp, vg }, [`${tp}x${bp}`, 'terras', 'terrasplanken'], `${tp}x${bp}`)),
  parts: (() => {
    const s = '(B / max(1, round(B / (bp + vg))))';
    const [w, top] = [`(${s} - vg)`, '60 + tp'];
    const y = (u) => `vg / 2 + ${u.toFixed(4)} * ${w}`;
    const board = (id, grooved) => sideways(id, [[[y(0), 60], [y(1), 60], [y(1), `${top} - 2`], [y(0.98), top], ...(grooved ? range(6).flatMap((i) => { const c = 0.9 - i * 0.16; return [[y(c + 0.025), top], [y(c), `${top} - 3`], [y(c - 0.025), top]]; }) : []), [y(0.02), top], [y(0), `${top} - 2`]]], 0, 'L', 'hout');
    const [n, gap] = ['(round(L / 500) + 1)', '((L - 60) / round(L / 500))'];
    return [set('regels', { countX: n, stepX: gap }, box('regel', [0, 60], [0, 'B'], [0, 60], 'hout'), shown('tegels-aan', 'td', set('tegels', { countY: 'max(2, round(B / 800) + 1)', stepY: '(B - 300) / (max(2, round(B / 800) + 1) - 1)' }, box('tegel', [-120, 180], [0, 300], [-48, -3], 'beton-prefab'), box('tegelrubber', [-10, 70], [100, 200], [-3, 0], 'rubber')))),
      set('planken', { countY: `max(1, round(B / (bp + vg)))`, stepY: s }, set('gegroefd', { countX: 'if(gr, 1, 0)' }, board('plank', true)), set('glad', { countX: 'if(gr, 0, 1)' }, board('plank-glad', false)),
        set('schroeven', { countX: n, stepX: gap, dx: 30, countY: 2, stepY: `0.72 * ${w}`, dy: `vg / 2 + 0.14 * ${w}` }, rods('schroef', [[[0, 0, `${top} - 1`], [0, 0, `${top} + 0.4`]]], 8, RVS, 5))),
      shown('randplanken', 'rb', box('randplank-voor', ['-tp', 'L + tp'], ['-tp', 0], [0, top], 'hout'), box('randplank-achter', ['-tp', 'L + tp'], ['B', 'B + tp'], [0, top], 'hout'), both((q, i) => box(`randplank-zij-${i + 1}`, q > 0 ? ['L', 'L + tp'] : ['-tp', 0], [0, 'B'], [0, top], 'hout')))];
  })(),
  colours: { plank: [0.6, 0.43, 0.27, 0.1], 'plank-glad': [0.6, 0.43, 0.27, 0.1], regel: [0.45, 0.33, 0.21, 0.1], 'randplank-voor': [0.55, 0.39, 0.24, 0.1], 'randplank-achter': [0.55, 0.39, 0.24, 0.1], 'randplank-zij': [0.55, 0.39, 0.24, 0.1] },
  note: 'De maten zijn gangbare maten en aangenomen; kijk voor een bestelling bij de leverancier. De plank past zich iets aan, zodat er hele planken op de breedte passen. De groeven, de tegels en de randplanken zijn een eigen voorbeeld.' });

// --- Street -------------------------------------------------------------------------------------
const deg = Math.PI / 180;
const shelter = better('straatmeubilair/abri', {
  parameters: [yes('zw', 'zw', 'Zijwanden', 'Side walls'), yes('bk', 'bk', 'Bank', 'Bench'), yes('ip', 'ip', 'Informatiepaneel', 'Information panel'), no('rv', 'rv', 'Vitrine in de rechter zijwand', 'Display case in the right side wall'), no('vt', 'vt', 'Funderingspoeren', 'Footings')],
  types: [[1, 1200], [2, 1200], [2, 1500], [3, 1500], [4, 1500], [5, 1800]].map(([n, l]) => type(`Abri ${n} ${n > 1 ? 'vakken' : 'vak'}, dak ${l}`, `Bus shelter ${n} ${n > 1 ? 'bays' : 'bay'}, roof ${l}`, { n, l, a: 1300, h: 2500 }, [`${n}x${l}`, 'bushokje', 'wachthuisje', 'bushalte'], `${n}-${n > 1 ? 'vakken' : 'vak'}-${l}`)),
  parts: (() => {
    const [W, back] = ['(n * a / 2)', '(l / 2 - 135)'];
    const tube = (r) => cutSquare(`${r}`, 8);
    const dots = (id, axis) => [900, 1500].map((z, i) => set(`${id}-rij-${i + 1}`, axis === 'x' ? { countX: 'round((a - 160) / 60)', stepX: '(a - 160) / round((a - 160) / 60)', dx: 'if(1 > 0, 80 + (a - 160) / round((a - 160) / 60) / 2, 0)' } : { countY: 11, stepY: 60, dy: 'l / 2 - 840' }, axis === 'x' ? box(`${id}-${i + 1}`, [-15, 15], [`${back} - 6`, `${back} - 5`], [z, z + 30], 'white') : box(`${id}-${i + 1}`, [-6, -5], [-15, 15], [z, z + 30], 'white')));
    const clips = (id, xs, zs, y) => xs.flatMap((x, i) => zs.map((z, k) => [box(`${id}-${2 * i + k + 1}`, [`${x} - 20`, `${x} + 20`], [`${y} - 14`, `${y} + 14`], [`${z} - 25`, `${z} + 25`], RVS)]));
    return [
      set('stijlen', { dx: `-${W}`, dy: back, countX: 'n + 1', stepX: 'a' }, upright('stijl', [tube(35)], 0, 'h - 150', 'coated'), box('stijlvoet', [-75, 75], [-60, 60], [0, 10], 'coated'), bolts('stijlbout', four((s, f) => [s * 57, f ? -42 : 42]).flat(1), 10, 14, 8),
        // The arm that carries the roof.
        sideways('dakarm', [[['35', 'h - 240'], ['35', 'h - 150'], ['60 - l + 135', 'h - 150'], ['60 - l + 135', 'h - 175']]], -20, 40, 'coated')),
      set('vakken', { dx: `-${W}`, countX: 'n', stepX: 'a' }, box('ruit', [45, 'a - 45'], [`${back} - 5`, `${back} + 5`], [150, 'h - 250'], 'glas'), box('regel-1', [35, 'a - 35'], [`${back} - 20`, `${back} + 20`], [100, 140], 'coated'), box('regel-2', [35, 'a - 35'], [`${back} - 20`, `${back} + 20`], ['h - 245', 'h - 205'], 'coated'), clips('ruitklem', ['50', 'a - 50'], ['600', 'h - 700'], back), dots('markering', 'x')),
      shown('zijwanden', 'zw', both((s, i) => set(`zijwand-${i + 1}`, { dx: `${s} * n * a / 2`, ...(s > 0 ? { countX: 'if(rv, 0, 1)' } : {}) }, box(`zijruit-${i + 1}`, [-5, 5], ['l / 2 - 895', 'l / 2 - 175'], [150, 'h - 250'], 'glas'), dots(`zijmarkering-${i + 1}`, 'y'))), both((s, i) => set(`zijstijlplaats-${i + 1}`, { dx: `${s} * n * a / 2`, dy: 'l / 2 - 925' }, upright(`zijstijl-${i + 1}`, [tube(25)], 0, 'h - 150', 'coated'), box(`zijstijlvoet-${i + 1}`, [-60, 60], [-60, 60], [0, 10], 'coated'), box(`zijregel-${2 * i + 1}`, [-15, 15], [25, 755], [100, 140], 'coated'), box(`zijregel-${2 * i + 2}`, [-15, 15], [25, 755], ['h - 245', 'h - 205'], 'coated')))),
      shown('vitrine-aan', 'rv', set('vitrineplaats', { dx: W, dy: 'l / 2 - 535' }, box('vitrine', [-60, 60], [-350, 350], [250, 'h - 300'], 'coated'), both((s, i) => box(`vitrineglas-${i + 1}`, s > 0 ? [60, 63] : [-63, -60], [-310, 310], [330, 'h - 380'], 'lit')), box('vitrinevoet', [-40, 40], [-300, 300], [0, 250], 'coated'))),
      // A thin roof: an edge profile with a ceiling, a cover and a strip of light.
      box('dakrand', [`-${W} - 120`, `${W} + 120`], ['-l / 2', 'l / 2'], ['h - 150', 'h - 30'], 'coated'), set('dakplaats', {}, frustum('dak', ['n * a + 200', 'l - 40'], ['n * a + 80', 'l - 160'], ['h - 30', 'h'], 'alu')), box('plafond', [`-${W} - 60`, `${W} + 60`], ['60 - l / 2', 'l / 2 - 60'], ['h - 153', 'h - 150'], 'enamel'), box('lichtlijn', [`-${W} + 100`, `${W} - 100`], ['-20', '20'], ['h - 162', 'h - 153'], 'lit'),
      box('haltebord', [`-${W} + 200`, `-${W} + 900`], ['-l / 2 - 3', '-l / 2'], ['h - 132', 'h - 48'], 'white'),
      rods('regenpijp', [[[`${W} - 60`, `${back}`, 40], [`${W} - 60`, back, 'h - 150']]], 40, 'alu', 14),
      shown('bank', 'bk', set('banklatten', { countY: 5, stepY: 72, dy: 'l / 2 - 524' }, box('banklat', ['-0.3 * n * a', '0.3 * n * a'], [-32, 32], [430, 460], 'oak')), both((s, i) => set(`banksteun-${i + 1}`, { dx: `${s} * 0.25 * n * a` }, box(`steun-${i + 1}`, [-20, 20], ['l / 2 - 560', 'l / 2 - 155'], [395, 430], 'coated'), sideways(`schoor-${i + 1}`, [[['l / 2 - 155', 200], ['l / 2 - 155', 395], ['l / 2 - 400', 395]]], -5, 10, 'coated'), rods(`armleuning-${i + 1}`, line([0, 'l / 2 - 200', 460], [0, 'l / 2 - 200', 640], [0, 'l / 2 - 230', 660], [0, 'l / 2 - 500', 660], [0, 'l / 2 - 530', 630], [0, 'l / 2 - 530', 460]), 28, RVS, 12))), both((s, i) => box(`bankbalk-${i + 1}`, [`${s} * 0.25 * n * a - 40`, `${s} * 0.25 * n * a + 40`], [`${back} - 20`, `${back} + 20`], [140, 430], 'coated'))),
      shown('informatie', 'ip', set('informatieplaats', { dx: `${W} - 0.5 * a`, dy: `${back} - 6` }, box('informatiekast', [-320, 320], [-35, 0], [950, 1850], 'coated'), box('informatieblad', [-285, 285], [-37, -35], [985, 1815], 'white'), box('informatiekop', [-285, 285], [-38, -37], [1720, 1815], 'blue'), set('dienstregeling', { countX: 3, stepX: 185, dx: -185, countZ: 9, stepZ: 72, dz: 1050 }, box('regeltekst', [-75, 75], [-38, -37], [0, 24], 'grey')))),
      shown('poeren', 'vt', set('poerrij', { dx: `-${W}`, dy: back, countX: 'n + 1', stepX: 'a' }, box('poer', [-200, 200], [-200, 120], [-800, -60], 'stone'), box('poerkolom', [-80, 80], [-70, 70], [-60, 0], 'stone')))];
  })(),
  note: 'De breedte van een vak, de hoogte en de profielen zijn aangenomen. De typen met het trefwoord R-net volgen de bron; de andere maten zijn een eigen voorbeeld. De bank, het informatiepaneel, de vitrine en de poeren zijn een eigen voorbeeld.' });
const cycleRoof = better('straatmeubilair/fietsoverkapping', {
  parameters: [yes('hw', 'hw', 'Goot en regenpijp', 'Gutter and downpipe'), no('aw', 'aw', 'Achterwand', 'Back wall'), no('fr', 'fr', 'Fietsbeugels', 'Cycle stands'), no('vl', 'vl', 'Verlichting', 'Lighting'), no('vt', 'vt', 'Funderingspoeren', 'Footings')],
  types: [[2500, 2500, 2300], [3000, 2200, 2300], [3000, 2500, 2300], [4000, 2200, 2400], [5000, 2500, 2400]].map(([a, l, h]) => type(`Fietsoverkapping, vak ${a}${l === (a === 2500 ? 2200 : 2500) ? '' : `, diep ${l}`}`, `Bicycle shelter, bay ${a}${l === (a === 2500 ? 2200 : 2500) ? '' : `, depth ${l}`}`, { a, l, h }, [`${a}`, 'fietsenstalling', 'fietsparkeren'], `a${a}${l === (a === 2500 ? 2200 : 2500) ? '' : `-${l}`}`)),
  parts: (() => {
    const at = (y) => `(h - 40 + 40 * (${y} + 300) / l)`;
    const tilt = '(40 / l * 57.29578)';
    const wide3 = '(n * a + 400)';
    const m = `round(${wide3} / 200)`;
    const flange = (y) => [[y, at(y)]];
    return [
      set('spanten', { countX: 'n + 1', stepX: 'a' }, upright('kolom', [cutSquare('50', 10), cutSquare('44', 8)], 12, 'h - 142', 'zinc'), box('voetplaat', [-110, 110], [-110, 110], [-3, 12], 'zinc'), box('voetmortel', [-105, 105], [-105, 105], [-15, -3], 'stone'), bolts('ankerbout', four((s, f) => [s * 82, f ? -82 : 82]).flat(1), 12, 24, 15), four((s, f, n) => sideways(`schetsplaat-${n}`, [f ? [[-105, 12], [-50, 12], [-50, 110], [-62, 110]] : [[50, 12], [105, 12], [62, 110], [50, 110]]], s > 0 ? 38 : -46, 8, 'zinc')),
        // The beam gets lower to the front: a web with two flanges.
        sideways('spantlijf', [[[-300, 'h - 130'], [50, 'h - 130'], ['l - 300', `${at('(l - 300)')} - 45`], ['l - 300', `${at('(l - 300)')} - 8`], [-300, `${at('-300')} - 8`]]], -4, 8, 'zinc'), sideways('spantflens-1', [[[-300, `${at('-300')} - 8`], ['l - 300', `${at('(l - 300)')} - 8`], ['l - 300', at('(l - 300)')], [-300, at('-300')]]], -40, 80, 'zinc'), sideways('spantflens-2', [[[-300, 'h - 138'], [50, 'h - 138'], ['l - 300', `${at('(l - 300)')} - 53`], ['l - 300', `${at('(l - 300)')} - 45`], [50, 'h - 130'], [-300, 'h - 130']]], -40, 80, 'zinc'), sideways('spantkop', [[['l - 300', `${at('(l - 300)')} - 53`], ['l - 292', `${at('(l - 300)')} - 53`], ['l - 292', at('(l - 300)')], ['l - 300', at('(l - 300)')]]], -40, 80, 'zinc')),
      range(5).map((i) => { const y = `(${i} * (l - 100) / 4 - 250)`; const z = at(y); return sideways(`gording-${i + 1}`, [[['-25', 0], [25, 0], [25, 12], [22, 12], [22, 3], [-22, 3], [-22, 47], [22, 47], [22, 38], [25, 38], [25, 50], [-25, 50]].map(([p, q]) => [`${y} + ${p}`, `${z} + ${q}`])], -150, 'n * a + 300', 'zinc'); }),
      // Sheet with ribs that run down to the gutter; every rib is one strip of it.
      set('dakhelling', { lean: tilt, swing: 90, dy: -300, dz: 'h + 14' }, set('dakstroken', { countY: m, stepY: `-${wide3} / ${m}`, dy: 200 }, sideways('dak', [[[0, 0], [-120, 0], [-140, 30], [`40 - ${wide3} / ${m}`, 30], [`20 - ${wide3} / ${m}`, 0], [`-${wide3} / ${m}`, 0], [`-${wide3} / ${m}`, 1.5], [`19 - ${wide3} / ${m}`, 1.5], [`39 - ${wide3} / ${m}`, 31.5], [-139, 31.5], [-119, 1.5], [0, 1.5]].reverse()], -40, 'l + 80', 'zinc'))),
      both((s, i) => sideways(`zijafwerking-${i + 1}`, [[[-340, 'h - 35'], ['l - 260', 'h + 5'], ['l - 260', 'h + 95'], [-340, 'h + 55']]], s > 0 ? 'n * a + 200' : -202, 2, 'coated')), box('voorafwerking', [-200, 'n * a + 200'], ['l - 260', 'l - 258'], ['h + 5', 'h + 95'], 'coated'),
      shown('goot-aan', 'hw', sideways('goot', [[[-460, 'h - 45'], [-335, 'h - 45'], [-335, 'h + 25'], [-338, 'h + 25'], [-338, 'h - 42'], [-457, 'h - 42'], [-457, 'h + 30'], [-445, 'h + 30'], [-445, 'h + 33'], [-460, 'h + 33']]], -200, wide3, 'zinc'), both((s, i) => box(`gootkop-${i + 1}`, s > 0 ? ['n * a + 200', 'n * a + 202'] : [-202, -200], [-460, -335], ['h - 45', 'h + 30'], 'zinc')), rods('regenpijp', line([0, -400, 'h - 45'], [0, -400, 'h - 130'], [0, -110, 'h - 330'], [0, -110, 120], [0, -180, 60]), 70, 'zinc', 16), set('pijpbeugels', { countZ: 2, stepZ: 1100, dz: 500 }, box('pijpbeugel', [-38, 38], [-148, -50], [-12, 12], 'zinc'))),
      shown('achterwand-aan', 'aw', set('achterwandvakken', { countX: 'n', stepX: 'a' }, box('wandregel-1', [50, 'a - 50'], [-20, 20], [200, 240], 'zinc'), box('wandregel-2', [50, 'a - 50'], [-20, 20], ['h - 400', 'h - 360'], 'zinc'), set('wandlatten', { countX: 'round((a - 160) / 110)', stepX: '(a - 160) / round((a - 160) / 110)', dx: '80 + (a - 160) / round((a - 160) / 110) / 2' }, box('wandlat', [-42, 42], [20, 42], [120, 'h - 280'], 'oak')))),
      shown('beugels', 'fr', set('beugelrij', { countX: 'n * round(a / 850)', stepX: 'a / round(a / 850)', dx: 'a / round(a / 850) / 2' }, rods('fietsbeugel', line([0, 500, -200], [0, 500, 730], [0, 520, 780], [0, 570, 800], [0, 1130, 800], [0, 1180, 780], [0, 1200, 730], [0, 1200, -200]), 48, RVS, 14), can('beugelrozet-1', 0, 5, 110, RVS, { dy: 500 }), can('beugelrozet-2', 0, 5, 110, RVS, { dy: 1200 }))),
      shown('verlichting', 'vl', set('lampen', { countX: 'n', stepX: 'a', dx: '0.5 * a' }, box('armatuur', [-600, 600], [560, 640], ['h - 45', 'h - 8'], 'pale'), box('lamp', [-580, 580], [570, 630], ['h - 50', 'h - 45'], 'lit'))),
      shown('poeren', 'vt', set('poerrij', { countX: 'n + 1', stepX: 'a' }, eased2('poer', '800', '1200', -815, -215, 30, 'stone'), box('poerkolom', [-150, 150], [-150, 150], [-215, -15], 'stone')))];
  })(),
  note: 'De maten zijn gangbare maten en aangenomen; kijk voor een bestelling bij de leverancier. De constructie en de fundering zijn niet berekend. De goot, de achterwand, de fietsbeugels en de verlichting zijn een eigen voorbeeld.' });
const charger = better('terrein/laadpaal', {
  parameters: [no('kb', 'kb', 'Vaste kabel met stekker', 'Fixed cable with plug'), no('ab', 'ab', 'Aanrijdbeugel', 'Guard rail'), no('fb', 'fb', 'Betonvoet', 'Concrete footing')],
  types: [[200, 150, 1200, false], [200, 150, 1200, true], [300, 200, 1400, true], [400, 250, 1700, true]].map(([b, l, h, dubbel]) => type(`Laadpaal ${b} x ${h}${dubbel ? ', dubbel' : ''}`, `Charging post ${b} x ${h}${dubbel ? ', double' : ''}`, { b, l, h, dubbel }, [`${b}x${h}`, 'laadpunt', 'EV', 'type 2', 'oplaadpunt'], `${b}x${h}${dubbel ? '-dubbel' : ''}`)),
  parts: (() => {
    const r = (e) => { const c = 24; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y], q) => range(5).map((i) => (q * 90 + 180 + i * 22.5) * deg).map((t) => [`${x} * (b / 2 - ${c}) + ${((c - e) * Math.cos(t)).toFixed(2)}`, `${y} * (l / 2 - ${c}) + ${((c - e) * Math.sin(t)).toFixed(2)}`])); };
    // A socket on the front; the same again turned round for the back.
    const outlet = (id) => [knob(`${id}-ring`, [['-l / 2 - 4', 0], ['-l / 2 - 4', 47], ['-l / 2 - 2', 49], ['-l / 2', 49], ['-l / 2', 0]], 'lit', { dz: '0.7 * h' }), knob(id, [['-l / 2 - 14', 31], ['-l / 2 - 14', 38], ['-l / 2 - 4', 42], ['-l / 2 - 4', 31]], 'black', { dz: '0.7 * h' }), knob(`${id}-bodem`, [['-l / 2 - 6', 0], ['-l / 2 - 6', 31], ['-l / 2 - 4', 31], ['-l / 2 - 4', 0]], 'dark', { dz: '0.7 * h' }),
      rods(`${id}-pen`, [[0, 0], [12, 0], [-12, 0], [6, -11], [-6, -11], [-7, 10], [7, 10]].map(([x, z]) => [[x, '-l / 2 - 11', `0.7 * h + ${z}`], [x, '-l / 2 - 6', `0.7 * h + ${z}`]]), 6, 'chrome', 10), upright(`${id}-klepscharnier`, [[[-20, '-l / 2 - 16'], [20, '-l / 2 - 16'], [20, '-l / 2'], [-20, '-l / 2']]], '0.7 * h + 44', 10, 'black'), facing(`${id}-klep`, [ringOf(36, 28).map(([x, z]) => [x, z])], 0, 5, 'dark').map((n) => n)];
    const face = (id) => {
      const lid = outlet(id);
      const flap = lid.pop();
      return [lid, set(`${id}-klepstand`, { dy: '-l / 2 - 20', dz: '0.7 * h + 88' }, flap),
        box(`${id}-deurnaad`, ['14 - b / 2', 'b / 2 - 14'], ['-l / 2 - 0.4', '-l / 2'], [96, 98], 'black'), rods(`${id}-slot`, [[['b / 2 - 34', '-l / 2 - 2', '0.35 * h'], ['b / 2 - 34', '-l / 2', '0.35 * h']]], 18, 'chrome', 16)];
    };
    return [upright('paal', [r(0)], 60, 'h - 95', 'pale'), upright('plint', [r(8)], 12, 48, 'dark'), upright('schaduwvoeg', [r(6)], 'h - 35', 6, 'black'), upright('kap', [r(0)], 'h - 29', 21, 'dark'), upright('kapbovenkant', [r(6)], 'h - 8', 8, 'dark'),
      box('voetplaat', ['-b / 2 - 20', 'b / 2 + 20'], ['-l / 2 - 20', 'l / 2 + 20'], [0, 12], 'zinc'), bolts('voetbout', four((s, f) => [`${s} * (b / 2 + 4)`, `${f ? -1 : 1} * (l / 2 + 4)`]).flat(1), 12, 12, 7),
      upright('grondvoet', [field('0.35 * b', '0.35 * l'), field('0.35 * b - 5', '0.35 * l - 5')], '-p', 'p', 'zinc'), rods('grondkabel', [[['-0.1 * b', 0, '30 - p'], ['-0.1 * b', 0, 0]], [['0.1 * b', 0, '30 - p'], ['0.1 * b', 0, 0]]], 28, 'black', 12),
      face('stopcontact'), set('achterkant', { countX: 'if(dubbel, 1, 0)', swing: 180 }, face('stopcontact-achter')),
      box('displayrand', ['-0.32 * b', '0.32 * b'], ['-l / 2 - 3', '-l / 2'], ['0.83 * h', '0.93 * h'], 'black'), box('display', ['-0.27 * b', '0.27 * b'], ['-l / 2 - 4', '-l / 2 - 3'], ['0.87 * h', '0.92 * h'], 'blue'), rods('paslezer', range(3).map((i) => [[`${(i - 1) * 0.13} * b`, '-l / 2 - 4', '0.85 * h'], [`${(i - 1) * 0.13} * b`, '-l / 2 - 3', '0.85 * h']]), 9, 'lit', 12),
      shown('kabel-aan', 'kb', box('kabelhouder', ['b / 2', 'b / 2 + 45'], [-30, 30], ['0.62 * h', '0.62 * h + 90'], 'black'), rods('laadkabel', (() => { const pts = range(41).map((i) => { const t = (i / 40) * 2 * Math.PI * 2 - Math.PI / 2; return ['b / 2 + 40', `${(150 * Math.cos(t)).toFixed(1)} + ${(i * 0.4).toFixed(1)}`, `0.62 * h - 100 + ${(190 * Math.sin(t)).toFixed(1)}`]; }); return line(...pts.map(([x, y, z], i) => [`${x} + ${(i * 0.7).toFixed(1)}`, y, z])); })(), 20, 'black', 8), rods('stekker', [[['b / 2 + 60', 0, '0.62 * h + 20'], ['b / 2 + 60', -120, '0.62 * h + 60']]], 56, 'dark', 16), rods('stekkergreep', [[['b / 2 + 60', 0, '0.62 * h + 20'], ['b / 2 + 60', 90, '0.62 * h - 40']]], 38, 'black', 14)),
      shown('aanrijdbeugel-aan', 'ab', rods('aanrijdbeugel', line(['-b / 2 - 150', '-l / 2 - 300', '-p'], ['-b / 2 - 150', '-l / 2 - 300', 620], ['-b / 2 - 90', '-l / 2 - 300', 680], ['b / 2 + 90', '-l / 2 - 300', 680], ['b / 2 + 150', '-l / 2 - 300', 620], ['b / 2 + 150', '-l / 2 - 300', '-p']), 60, 'zinc', 18), rods('beugelband', both((s) => [[`${s} * (b / 2 + 150)`, '-l / 2 - 300', 420], [`${s} * (b / 2 + 150)`, '-l / 2 - 300', 540]]), 62, 'red', 18)),
      shown('betonvoet-aan', 'fb', upright('betonvoet', [field('0.35 * b + 120', '0.35 * l + 120'), field('0.35 * b + 1', '0.35 * l + 1')], '20 - p', 'p - 70', 'stone'))];
  })(),
  note: 'De maten zijn een eigen voorbeeld. De paal is een algemene vorm; de vorm van een echt product wijkt af.' });

// --- Cycles -------------------------------------------------------------------------------------
/** A wheel along x at (x, r): a round tyre, a rim and, when asked, thin spokes from both flanges of the hub. */
const tyre = (id, x, r, w, wall, rim) => { const c = r - w / 2; const arc = range(11).map((i) => (-70 + i * 32) * deg).map((t) => [+((w / 2) * Math.cos(t)).toFixed(1), +(c + (w / 2) * Math.sin(t)).toFixed(1)]).filter(([, z]) => z > r - wall); return [knob(`${id}-band`, [[-0.36 * w, r - wall], ...arc.sort((p, q) => p[0] - q[0]), [0.36 * w, r - wall]].reverse(), 'rubber', { dx: x, dz: r }), knob(`${id}-velg`, [[-0.36 * w, r - wall], [0.36 * w, r - wall], [0.3 * w, r - wall - rim], [-0.3 * w, r - wall - rim]].reverse(), 'chrome', { dx: x, dz: r })]; };
const polar = (x, z, r, t) => [+(x + r * Math.cos(t)).toFixed(1), +(z + r * Math.sin(t)).toFixed(1)];
const wired = (id, x, r, end, n = 28, y = 30) => rods(`${id}-spaak`, range(n).map((i) => { const t = (2 * Math.PI * i) / n; const s2 = i % 2 ? 1 : -1; const [a, b] = [polar(x, r, 24, t + (i % 4 < 2 ? 1.2 : -1.2)), polar(x, r, end, t)]; return [[a[0], s2 * y, a[1]], [b[0], 0, b[1]]]; }), 2.5, 'chrome', 4);
const hub = (id, x, z, y = 38) => [rods(`${id}-naaf`, [[[x, -y, z], [x, y, z]]], 32, 'grey', 16), rods(`${id}-naafflens`, both((s) => [[x, s * (y - 8), z], [x, s * (y - 5), z]]), 60, 'grey', 18), rods(`${id}-as`, [[[x, -y - 24, z], [x, y + 24, z]]], 12, 'chrome', 8)];
/** A mudguard: a strip along the wheel between two angles. */
const guard = (id, x, z, r, from, to, w, paint) => { const n = 14; const at = (rr) => range(n + 1).map((i) => (from + ((to - from) * i) / n) * deg).map((t) => polar(x, z, rr, t)); return facing(id, [[...at(r), ...at(r - 3).reverse()]], -w / 2, w, paint); };
/** A smooth body along x: rings of its place, the height of its middle, its height and half its width. */
const hull = (id, rings, paint) => set(`${id}-ligging`, { lean: -90 }, loft(id, [...rings].sort((p, q) => p[0] - q[0]).map(([x, z, h, w, n = 2.6]) => ring(x, w, -w, h, n, n, -z)), paint));
const OWN = 'De maten zijn een eigen voorbeeld. Een algemene vorm; de vorm van een echt product wijkt af.';
const cargo = better('terrein/bakfiets', {
  parameters: [no('hk', 'hk', 'Regenhuif', 'Rain canopy'), yes('ac', 'ac', 'Accu', 'Battery')],
  parts: (() => {
    const side = (y, id) => range(4).map((i) => { const z = 340 + i * 128; const x = (v) => [-80 - (80 * (v - 330)) / 520, 600 + (160 * (v - 330)) / 520]; const [p, q] = [x(z), x(z + 124)]; return facing(`${id}-${i + 1}`, [[[p[0], z], [p[1], z], [q[1], z + 124], [q[0], z + 124]].map((c) => c.map((v) => +v.toFixed(1)))], y, 14, 'oak'); });
    const slope2 = (x0, x1, z0, z1, id, t) => facing(id, [[[x0, z0], [x0 + t, z0], [x1 + t, z1], [x1, z1]]], -292, 584, 'oak');
    const chain = (x, z, r, x2, z2, r2) => { const n = 9; return [...range(n + 1).map((i) => polar(x, z, r, (90 - (180 * i) / n) * deg)), ...range(n + 1).map((i) => polar(x2, z2, r2, (270 - (180 * i) / n) * deg))]; };
    return [tyre('voorwiel', 1030, 250, 50, 46, 16), hub('voorwiel', 1030, 250), wired('voorwiel', 1030, 250, 190, 24), tyre('achterwiel', -950, 330, 45, 42, 16), hub('achterwiel', -950, 330, 48), wired('achterwiel', -950, 330, 272, 32),
      // The frame: a long low tube under the box and a fork that a rod steers.
      rods('frame', [...line([-520, 0, 300], [-650, 0, 790]), ...line([-520, 0, 300], [-300, 0, 265], [620, 0, 265], [780, 0, 590]), [[-640, 0, 660], [-190, 0, 700]], [[-300, 0, 265], [-180, 0, 760]]], 45, 'blue', 16), rods('achtervork', both((s) => [[[-950, s * 62, 330], [-535, s * 30, 300]], [[-950, s * 62, 330], [-635, s * 24, 730]]]).flat(), 20, 'blue', 10), rods('balhoofd', [[[768, 0, 560], [800, 0, 655]], [[-172, 0, 720], [-190, 0, 840]]], 56, 'blue', 18), rods('voorvork', [[[800, 0, 655], [806, 0, 675]], ...both((s) => line([785, s * 10, 560], [845, s * 48, 540], [1030, s * 50, 250])).flat()], 28, 'dark', 12),
      rods('stuurstang', line([-215, -45, 330], [760, -45, 330], [800, -45, 470]), 12, 'chrome', 8), rods('stuurkolom', [[[-172, 0, 720], [-215, -10, 330]], [[-190, 0, 840], [-228, 0, 1070]]], 28, 'dark', 12), rods('stuur', line([-335, -300, 1100], [-240, -190, 1105], [-228, -60, 1075], [-228, 60, 1075], [-240, 190, 1105], [-335, 300, 1100]), 25, 'dark', 12), rods('handvat', both((s) => [[-335, s * 300, 1100], [-440, s * 323, 1092]]), 33, 'rubber', 14), rods('remhendel', both((s) => [[-330, s * 285, 1084], [-425, s * 296, 1062]]), 10, 'chrome', 8), box('stuurdisplay', [-262, -215], [-32, 32], [1088, 1108], 'black'),
      rods('zadelpen', [[[-650, 0, 780], [-682, 0, 925]]], 30, 'chrome', 14), hull('zadel', [[-815, 958, 24, 55], [-800, 962, 44, 85], [-720, 962, 46, 80], [-640, 955, 38, 40], [-560, 950, 32, 20], [-545, 948, 14, 9]], 'rubber'),
      side(292, 'bakzijde'), side(-306, 'bakwand'), slope2(586, 746, 330, 850, 'bakvoor', 14), slope2(-80, -160, 330, 850, 'bakachter', 14), box('bakbodem', [-80, 600], [-292, 292], [316, 330], 'ply'), rods('bakrand', ringed([-160, -299, 856], [760, -299, 856], [760, 299, 856], [-160, 299, 856]), 20, 'dark', 10), four((s, f, n) => rods(`bakhoek-${n}`, [s > 0 ? [[600, f ? -300 : 300, 330], [760, f ? -300 : 300, 856]] : [[-80, f ? -300 : 300, 330], [-160, f ? -300 : 300, 856]]], 18, 'dark', 8)), box('bankje', [-95, 170], [-290, 290], [560, 576], 'ply'), soft('bankkussen', 260, [280, -280], [576, 606], 'dark', { x: 35 }), rods('gordel', both((s) => [[[-130, s * 130 - 40, 800], [-20, s * 130 - 40, 608]], [[-130, s * 130 + 40, 800], [-20, s * 130 + 40, 608]]]).flat(), 14, 'orange', 6), rods('bakdrager', range(2).map((i) => [[40 + i * 420, -280, 306], [40 + i * 420, 280, 306]]), 30, 'dark', 10),
      rods('standaard', [...both((s) => [[120, s * 60, 262], [40, s * 250, 14]]), ...both((s) => [[40, s * 250, 14], [90, s * 262, 8]])], 24, 'dark', 10),
      guard('spatbord-achter', -950, 330, 352, 10, 157, 58, 'dark'), guard('spatbord-voor', 1030, 250, 272, 35, 170, 62, 'dark'), facing('kettingkast', [chain(-520, 300, 112, -950, 330, 52)], 46, 16, 'dark'), rods('kettingblad', [[[-520, 62, 300], [-520, 65, 300]]], 150, 'chrome', 28), rods('crank', [[[-520, 72, 300], [-405, 72, 175]], [[-520, -72, 300], [-635, -72, 425]]], 20, 'chrome', 10), rods('trapas', [[[-520, -78, 300], [-520, 78, 300]]], 40, 'dark', 16), box('pedaal-1', [-452, -358], [80, 175], [163, 187], 'rubber'), box('pedaal-2', [-682, -588], [-175, -80], [413, 437], 'rubber'),
      rods('bagagedrager', [...ringed([-1240, -70, 735], [-690, -70, 735], [-690, 70, 735], [-1240, 70, 735]), [[-1050, -70, 735], [-1050, 70, 735]], [[-870, -70, 735], [-870, 70, 735]], ...both((s) => [[-950, s * 68, 330], [-1080, s * 70, 735]])], 12, 'dark', 8), shown('accu-aan', 'ac', box('accu', [-1190, -760], [-62, 62], [745, 815], 'black'), box('acculabel', [-1100, -900], [-63, 63], [772, 790], 'pale')),
      rods('koplamp', [[[775, 0, 770], [820, 0, 770]]], 70, 'dark', 20), rods('koplampglas', [[[820, 0, 770], [824, 0, 770]]], 62, 'lit', 20), box('achterlicht', [-1262, -1244], [-38, 38], [700, 728], 'red'), box('reflector', [774, 778], [-240, -190], [790, 815], 'white'), rods('bel', [[[-262, 110, 1108], [-262, 110, 1126]]], 44, 'chrome', 18),
      shown('regenhuif', 'hk', facing('huif', [[[-160, 866], [760, 866], [700, 1220], [540, 1440], [240, 1500], [-60, 1430], [-160, 1240]], [[-120, 906], [-120, 1230], [-36, 1396], [240, 1460], [524, 1402], [662, 1206], [712, 906]].map(([x, z]) => [x, z])], -290, 580, 'blue'), both((s, i) => facing(`huifruit-${i + 1}`, [[[-120, 906], [712, 906], [662, 1206], [524, 1402], [240, 1460], [-36, 1396], [-120, 1230]]], s * 284 - 2, 4, 'glass')))];
  })(),
  note: `${OWN} De regenhuif en de accu zijn aan en uit te zetten.` });
const motorcycle = better('terrein/motorfiets', {
  parameters: [no('kf', 'kf', 'Zijkoffers', 'Side cases'), no('ws', 'ws', 'Windscherm', 'Windscreen'), yes('st', 'st', 'Op de zijstandaard', 'Side stand down')],
  parts: (() => {
    const wheel2 = (id, x, r, w, wall) => { const end = r - wall - 20; return [tyre(id, x, r, w, wall, 22), rods(`${id}-naaf`, [[[x, -48, r], [x, 48, r]]], 84, 'dark', 20), rods(`${id}-velgarm`, range(10).map((i) => { const t = (2 * Math.PI * i) / 10 + (i % 2 ? 0.12 : -0.12); const [p, q] = [polar(x, r, 34, t), polar(x, r, end, t)]; return [[p[0], 0, p[1]], [q[0], 0, q[1]]]; }), 24, 'dark', 8)]; };
    const brake = (id, x, z, r, ys) => ys.map((y, i) => [knob(`${id}-${i + 1}`, [[y - 2.5, r - 48], [y - 2.5, r], [y + 2.5, r], [y + 2.5, r - 48]].reverse(), 'chrome', { dx: x, dz: z }), rods(`${id}naaf-${i + 1}`, range(5).map((k) => (2 * Math.PI * k) / 5).map((t) => { const [p, q] = [polar(x, z, 36, t), polar(x, z, r - 44, t)]; return [[p[0], y, p[1]], [q[0], y, q[1]]]; }), 14, 'dark', 6)]);
    const fins = (x, id) => [facing(`${id}-blok`, [[[x - 70, 560], [x + 70, 560], [x + 95, 660], [x - 45, 660]]], -150, 300, 'grey'), ...range(6).map((i) => facing(`${id}-rib-${i + 1}`, [[[x - 88 + i * 4, 566 + i * 16], [x + 88 + i * 4, 566 + i * 16], [x + 89 + i * 4, 572 + i * 16], [x - 87 + i * 4, 572 + i * 16]]], -168, 336, 'dark'))];
    return [wheel2('voorwiel', 745, 315, 120, 90), wheel2('achterwiel', -750, 320, 170, 105), brake('remschijf', 745, 315, 155, [-72, 72]), brake('achterremschijf', -750, 320, 120, [-88]), both((s, i) => box(`remklauw-${i + 1}`, [620, 680], [s * 72 - 22, s * 72 + 22], [385, 465], 'dark')), box('achterremklauw', [-660, -600], [-110, -66], [330, 390], 'dark'),
      rods('vorkpoot', both((s) => [[745, s * 98, 315], [634, s * 98, 575]]), 58, 'dark', 18), rods('vorkbuis', both((s) => [[640, s * 98, 560], [455, s * 98, 992]]), 43, 'chrome', 18), rods('kroonplaat', [[[572, -125, 720], [572, 125, 720]], [[470, -125, 958], [470, 125, 958]]], 46, 'dark', 12), rods('voorasbout', [[[745, -122, 315], [745, 122, 315]]], 26, 'chrome', 6),
      rods('frame', [...both((s) => line([440, s * 30, 880], [300, s * 120, 700], [-180, s * 135, 640], [-260, s * 130, 400])).flat(), ...both((s) => line([430, s * 25, 800], [330, s * 90, 560], [300, s * 90, 300], [-180, s * 110, 260], [-260, s * 130, 400])).flat(), ...both((s) => line([-180, s * 120, 640], [-560, s * 80, 720], [-900, s * 60, 830])).flat()], 34, 'dark', 12), rods('achterbrug', [...both((s) => [[-750, s * 112, 320], [-250, s * 112, 405]]), [[-330, -112, 392], [-330, 112, 392]]], 52, 'dark', 14), rods('achterasbout', [[[-750, -140, 320], [-750, 140, 320]]], 30, 'chrome', 6),
      rods('schokbreker', [[[-360, 0, 420], [-300, 0, 640]]], 34, 'chrome', 14), rods('veer', range(48).map((i) => [i, i + 1].map((k) => { const t = (k * Math.PI) / 4; return [+(-355 + 52 * (k / 48) + 36 * Math.cos(t)).toFixed(1), +(36 * Math.sin(t)).toFixed(1), +(440 + 185 * (k / 48) - 10 * Math.cos(t)).toFixed(1)]; })), 9, 'red', 6),
      facing('motorblok', [eased([[-280, 260, 40], [240, 260, 40], [300, 420, 40], [240, 560, 30], [-60, 575, 20], [-230, 540, 40], [-300, 420, 40]])], -165, 330, 'grey'), fins(130, 'cilinder'), hull('klepdeksel', [[70, 690, 30, 120], [85, 690, 62, 150], [245, 700, 62, 150], [260, 700, 30, 120]], 'dark'),
      both((s, i) => [knob(`carterdeksel-${i + 1}`, (s > 0 ? [[165, 0], [165, 105], [182, 105], [200, 88], [200, 0]] : [[-200, 0], [-200, 88], [-182, 105], [-165, 105], [-165, 0]]).reverse(), 'chrome', { dx: -130, dz: 390 }), knob(`dynamodeksel-${i + 1}`, (s > 0 ? [[165, 0], [165, 75], [178, 75], [190, 62], [190, 0]] : [[-190, 0], [-190, 62], [-178, 75], [-165, 75], [-165, 0]]).reverse(), 'dark', { dx: 110, dz: 370 }), rods(`dekselbout-${i + 1}`, range(8).map((k) => polar(-130, 390, 96, (k * Math.PI) / 4)).map(([x, z]) => [[x, s * 178, z], [x, s * 188, z]]), 12, 'steel', 6)]),
      box('radiator', [318, 352], [-170, 170], [400, 700], 'black'), range(12).map((i) => box(`radiatorlamel-${i + 1}`, [352, 355], [-160, 160], [412 + i * 24, 416 + i * 24], 'grey')),
      hull('tank', [[-190, 760, 50, 40], [-170, 765, 120, 85], [-60, 785, 200, 125], [140, 815, 230, 160], [300, 815, 225, 165], [400, 800, 170, 130], [435, 790, 80, 70]], 'red'), rods('tankdop', [[[180, 0, 920], [180, 0, 940]]], 80, 'chrome', 24), hull('zadel', [[-150, 760, 40, 50], [-170, 765, 75, 95], [-330, 748, 80, 140], [-480, 752, 80, 145], [-560, 790, 100, 130], [-800, 850, 90, 105], [-870, 868, 40, 60]], 'rubber'), hull('achterkant', [[-300, 670, 40, 60], [-340, 680, 90, 110], [-600, 735, 110, 110], [-880, 815, 80, 80], [-985, 845, 24, 40]], 'red'), both((s, i) => facing(`zijpaneel-${i + 1}`, [eased([[-210, 560, 30], [-60, 600, 30], [-90, 690, 20], [-320, 690, 30]])], s > 0 ? 128 : -140, 12, 'red')),
      guard('spatbord-voor', 745, 315, 338, 30, 150, 132, 'red'), guard('spatbord-achter', -750, 320, 350, 85, 150, 150, 'dark'), rods('spatbordbeugel', both((s) => [[660, s * 80, 505], [640, s * 64, 632]]), 14, 'dark', 8),
      round('koplamphuis', 'x', [[440, 0], [440, 55], [475, 88], [560, 98], [580, 94], [580, 0]], 'dark', [0, 0, 870]), round('koplampglas', 'x', [[580, 0], [580, 88], [588, 80], [596, 45], [598, 0]], 'lit', [0, 0, 870]), rods('teller', [[[430, -48, 1000], [418, -48, 1030]], [[430, 48, 1000], [418, 48, 1030]]], 84, 'dark', 22), rods('tellerglas', [[[418, -48, 1030], [417.5, -48, 1031.2]], [[418, 48, 1030], [417.5, 48, 1031.2]]], 72, 'white', 22),
      rods('stuur', line([320, -360, 1050], [420, -200, 1042], [440, -110, 1000], [440, 110, 1000], [420, 200, 1042], [320, 360, 1050]), 24, 'chrome', 12), rods('handvat', both((s) => [[325, s * 352, 1050], [262, s * 410, 1048]]), 34, 'rubber', 14), rods('remhendel', both((s) => [[372, s * 300, 1040], [322, s * 402, 1026]]), 12, 'chrome', 8), both((s, i) => box(`schakelaar-${i + 1}`, [345, 395], [Math.min(s * 262, s * 306), Math.max(s * 262, s * 306)], [1030, 1066], 'black')), rods('spiegelarm', both((s) => [[385, s * 262, 1050], [400, s * 330, 1088]]), 12, 'dark', 8), both((s, i) => [round(`spiegel-${i + 1}`, 'x', [[385, 0], [385, 48], [392, 52], [402, 46], [412, 0]], 'dark', [0, s * 340, 1098]), disc(`spiegelglas-${i + 1}`, 'x', 90, 383, 385, 'pane', [0, s * 340, 1098])]),
      rods('richtingaanwijzer', [...both((s) => [[520, s * 128, 800], [545, s * 175, 800]]), ...both((s) => [[-920, s * 60, 800], [-930, s * 130, 800]])], 34, 'orange', 12),
      rods('uitlaatbocht', [...both((s) => line([215, s * 70, 630], [335, s * 70, 560], [350, s * 70, 330], [290, s * 60, 228], [60, s * 40, 215])).flat(), ...line([60, 0, 215], [-160, -90, 222], [-350, -190, 262])], 42, 'chrome', 14), rods('demper', [[[-350, -195, 262], [-800, -225, 400]]], 104, 'steel', 24), rods('demperkap', [[[-800, -225, 400], [-835, -227.3, 410.7]], [[-330, -193.7, 255.9], [-350, -195, 262]]], 88, 'dark', 24),
      rods('ketting', [[[-750, 100, 366], [-250, 100, 425]], [[-750, 100, 274], [-250, 100, 372]]], 16, 'steel', 6), rods('kettingwiel', [[[-750, 96, 320], [-750, 104, 320]]], 190, 'steel', 32), facing('kettingscherm', [[[-740, 420], [-300, 455], [-300, 475], [-740, 440]]], 82, 36, 'dark'), rods('voetsteun', both((s) => [[[-170, s * 130, 330], [-180, s * 270, 325]], [[-420, s * 110, 470], [-430, s * 235, 465]]]).flat(), 26, 'rubber', 10), rods('pedaal', [[[-170, -185, 330], [-10, -200, 300]], [[-170, 185, 330], [-10, 200, 330]]], 14, 'chrome', 8),
      shown('standaard-uit', 'st', rods('standaard', line([-150, 120, 262], [-215, 300, 12], [-190, 330, 8]), 26, 'dark', 10)),
      box('achterlicht', [-992, -978], [-55, 55], [820, 852], 'red'), rods('kentekenarm', both((s) => [[-900, s * 40, 790], [-1010, s * 40, 640]]), 18, 'dark', 8), box('kentekenplaat', [-1018, -1012], [-105, 105], [560, 712], 'yellow'),
      shown('windscherm-aan', 'ws', set('windschermstand', { lean: 25, dx: 560, dz: 940 }, soft('windscherm', 8, [175, -175], [0, 340], 'glass', { n: 6, e: 2 })), rods('windschermarm', both((s) => [[470, s * 90, 958], [540, s * 90, 985]]), 12, 'dark', 8)),
      shown('koffers', 'kf', both((s, i) => [facing(`koffer-${i + 1}`, [eased([[-1010, 480, 50], [-560, 480, 50], [-540, 780, 40], [-1010, 800, 40]])], s > 0 ? 170 : -400, 230, 'dark'), box(`koffernaad-${i + 1}`, [-1011, -548], s > 0 ? [169, 401] : [-401, -169], [690, 694], 'black'), box(`kofferslot-${i + 1}`, [-810, -750], s > 0 ? [400, 408] : [-408, -400], [670, 715], 'chrome')]), rods('kofferrek', both((s) => line([-560, s * 90, 730], [-600, s * 160, 740], [-960, s * 160, 750])).flat(), 18, 'dark', 8))];
  })(),
  note: `${OWN} De koffers, het windscherm en de zijstandaard zijn aan en uit te zetten.` });

// --- Bridges ------------------------------------------------------------------------------------
/** A section with its holes, repeated sideways and drawn out along x; it is also the drawing. */
const repeated = (id, loops, { count = 'n', step = 'hoh', x0 = 0, length = 'L', ...more } = {}, material = PREFAB) => [
  { id: `${id}-vorm`, type: 'outline@1', inputs: [{ name: 'loops', loops: loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) }))) }, { name: 'keep', expression: 'true' }] },
  node(id, 'row', { count, step, x0, length, ...more }, { profile: `${id}-vorm`, material })];
const mirror = (half) => [...half, ...half.map(([y, z]) => [`0 - (${y})`, z]).reverse()];
const BEAM = [whole('n', 'n', 'Aantal liggers', 'Number of beams', 1, 1, 12), wide('va', 'v_a', 'Voeg tussen de liggers', 'Joint between the beams', 20, 10, 1500), yes('hl', 'hl', 'Hijslussen', 'Lifting loops'), no('op', 'op', 'Opleggingen', 'Bearings'), no('dk', 'dk', 'Gestort dek', 'Cast deck'), wide('dd', 'd_d', 'Dikte dek', 'Thickness of the deck', 220, 100, 400), length2('hoh', 's', 'Hartafstand liggers', 'Spacing of the beams')];
const SPACING = [{ parameter: 'hoh', expression: 'b + va' }];
/** What every beam has at both ends and on top: strands, loops, bearings and a deck. */
const beamParts = ({ strands, loops, pads, stirrups, top = 'h' }) => [
  set('strengen', { countY: 'n', stepY: 'hoh', countX: 2, stepX: 'L + 1' }, strands.map(([y0, y1, z], i) => set(`strengrij-${i + 1}`, { countY: `max(1, round((${y1} - (${y0})) / 60)) + 1`, stepY: `(${y1} - (${y0})) / max(1, round((${y1} - (${y0})) / 60))`, dy: y0, dz: z }, rods(`streng-${i + 1}`, [[[-1, 0, 0], [0, 0, 0]]], 16, 'dark', 10)))),
  stirrups && shown('beugels-aan', 'be', set('beugels', { countX: 'max(1, round((L - 60) / 200)) + 1', stepX: '(L - 60) / max(1, round((L - 60) / 200))', dx: 30, countY: 'n', stepY: 'hoh' }, stirrups.map(([y, w], i) => rods(`beugel-${i + 1}`, bent([0, `${y} - ${w}`, `${top} - 40`], [[2, 1, 170], [1, 1, 2 * w], [2, -1, 170]], 25), 12, BAR, 6)))),
  shown('hijslussen-aan', 'hl', set('hijslussen', { countX: 2, stepX: '0.7 * L', dx: '0.15 * L', countY: 'n', stepY: 'hoh' }, loops.map((y, i) => rods(`hijslus-${i + 1}`, [[-75, 0], [-75, 150], [-55, 195], [0, 215], [55, 195], [75, 150], [75, 0]].map(([x, z]) => [x, y, `${top} - 40 + ${z}`]).slice(1).map((p, k) => [[[-75, 0], [-75, 150], [-55, 195], [0, 215], [55, 195], [75, 150]][k], p]).map(([[x, z], p]) => [[x, y, `${top} - 40 + ${z}`], p]), 20, 'steel', 8)))),
  shown('opleggingen-aan', 'op', set('opleggingen', { countX: 2, stepX: 'L - min(300, 0.4 * L)', countY: 'n', stepY: 'hoh' }, pads.map(([y, w], i) => [box(`oplegrubber-${i + 1}`, [0, 'min(300, 0.4 * L)'], [`${y} - ${w} / 2`, `${y} + ${w} / 2`], [-60, 0], 'elastomeer'), [-45, -31, -17].map((z, k) => box(`oplegplaat-${i * 3 + k + 1}`, [-1, 'min(300, 0.4 * L) + 1'], [`${y} - ${w} / 2 - 1`, `${y} + ${w} / 2 + 1`], [z, `${z} + 3`], 'steel')), box(`oplegmortel-${i + 1}`, [-50, 'min(300, 0.4 * L) + 50'], [`${y} - ${w} / 2 - 50`, `${y} + ${w} / 2 + 50`], [-100, -60], 'stone')]))),
  repeated('dek', [[['0 - b / 2', 'h'], ['(n - 1) * hoh + b / 2', 'h'], ['(n - 1) * hoh + b / 2', 'h + dd'], ['0 - b / 2', 'h + dd']]], { count: 'if(dk, 1, 0)', step: 0 }, 'beton'),
];
const BRIDGE = 'Het onderdeel is overgenomen; de maten zijn een gangbare keuze.';
const BRIDGE2 = 'Zonder de wapening van het lijf getekend; de constructeur bepaalt de maten en de wapening.';
const bridgeType = (nl, en, keys, words) => (...row) => type(`Brugligger ${nl} ${row[0]} x ${row[1]}`, `${en} ${row[0]} x ${row[1]}`, Object.fromEntries(keys.map((k, i) => [k, row[i]])), [`${row[0]}x${row[1]}`, ...words], `${row[0]}x${row[1]}`);
const iBeam = bridgeType('I', 'Bridge I-beam', ['h', 'b', 'bo', 'tw', 'hf', 'ho'], ['bulb-T', 'voorgespannen brugligger', 'railbalk']);
const uBeam = bridgeType('U', 'U-beam', ['b', 'h', 'bo', 'tw', 'to', 'bf'], ['trogligger', 'bakligger']);
const boxBeam = bridgeType('koker', 'Box beam', ['b', 'h', 'tw', 'td', 'to'], ['kokerbalk', 'boxligger', 'prefab brugligger']);
const bridges = [
  better('kunstwerken/brugligger-i', { parameters: [...BEAM, yes('ek', 'ek', 'Verdikt lijf aan de einden', 'Thicker web at the ends'), yes('be', 'be', 'Uitstekende beugels', 'Projecting stirrups'), no('dw', 'dw', 'Einddwarsdragers', 'End diaphragms')], formulas: SPACING,
    types: [iBeam(800, 1200, 650, 180, 100, 180), iBeam(1200, 1200, 700, 200, 120, 200), iBeam(1600, 1200, 750, 200, 120, 240), iBeam(2000, 1200, 800, 220, 140, 260)],
    parts: [repeated('ligger', [mirror([['bo / 2 - 20', 0], ['bo / 2', 20], ['bo / 2', 'ho'], ['tw / 2', 'ho + 0.5 * (bo - tw) / 2'], ['tw / 2', 'h - hf - 0.25 * (b - tw) / 2'], ['b / 2', 'h - hf'], ['b / 2', 'h - 50'], ['b / 2 - 40', 'h - 45'], ['b / 2 - 40', 'h']])]),
      shown('eindblokken', 'ek', set('eindblokrij', { countY: 'n', stepY: 'hoh' }, both((s, i) => { const x = (v) => (s > 0 ? v : `L - (${v})`); const e = 'min(0.8 * h, 0.25 * L)'; const loop = [[x('0'), '-0.4 * bo'], [x(e), '-0.4 * bo'], [x(`${e} + min(200, 0.1 * L)`), '-tw / 2'], [x(`${e} + min(200, 0.1 * L)`), 'tw / 2'], [x(e), '0.4 * bo'], [x('0'), '0.4 * bo']]; return upright(`eindblok-${i + 1}`, [s > 0 ? loop : loop.reverse()], 'ho', 'h - hf - ho - 1', PREFAB); }))),
      set('dwarsdragers', { countY: 'if(dw, n - 1, 0)', stepY: 'hoh', countX: 2, stepX: 'L - min(300, 0.2 * L)' }, box('dwarsdrager', [1, 'min(300, 0.2 * L) - 1'], ['0.4 * bo', 'hoh - 0.4 * bo'], ['ho + 0.3 * bo', 'h - hf - 1'], 'beton')),
      beamParts({ strands: [['60 - bo / 2', 'bo / 2 - 60', 60], ['60 - bo / 2', 'bo / 2 - 60', 110]], loops: ['0'], pads: [['0', '(0.7 * bo)']], stirrups: [['0', 60]] })],
    note: `${BRIDGE} De eindblokken, de beugels, de hijslussen en de opleggingen zijn een eigen voorbeeld. ${BRIDGE2}` }),
  better('kunstwerken/brugligger-u', { parameters: [...BEAM, yes('ds', 'ds', 'Dwarsschotten', 'Diaphragms'), yes('be', 'be', 'Uitstekende beugels', 'Projecting stirrups')], formulas: SPACING,
    types: [uBeam(2400, 1000, 1500, 160, 200, 400), uBeam(2400, 1400, 1500, 160, 220, 400), uBeam(2600, 1700, 1500, 180, 250, 420), uBeam(2800, 1900, 1600, 190, 260, 440)],
    parts: (() => {
      return [repeated('ligger', [mirror([['bo / 2 - 25', 0], ['bo / 2 + 4', 25], ['b / 2 - 60', 'h - 180'], ['b / 2', 'h - 150'], ['b / 2', 'h - 50'], ['b / 2 - 40', 'h - 45'], ['b / 2 - 40', 'h'], ['b / 2 - bf', 'h'], ['b / 2 - bf', 'h - 150'], ['b / 2 - 60 - tw', 'h - 220'], ['bo / 2 - tw', 'to + 40'], ['bo / 2 - tw - 60', 'to']])]),
        // The end walls close the trough; the ones between keep the webs apart.
        shown('eindschotten', 'ds', set('schotrij', { countY: 'n', stepY: 'hoh', countX: 2, stepX: 'L - min(400, 0.2 * L)' }, sideways('eindschot', [mirror([['bo / 2 - tw - 60', 'to'], ['bo / 2 - tw', 'to + 40'], ['b / 2 - 60 - tw', 'h - 220'], ['b / 2 - 60 - tw', 'h - 215']])], 0, 'min(400, 0.2 * L)', PREFAB))),
        set('waterafvoeren', { countX: 2, stepX: '0.4 * L', dx: '0.3 * L', countY: 'n', stepY: 'hoh' }, can('waterafvoer', 'to', 'to + 1', 70, 'dark')),
        beamParts({ strands: [['80 - bo / 2', 'bo / 2 - 80', 60], ['80 - bo / 2', 'bo / 2 - 80', 110]], loops: ['(b - bf) / 2 - 10', '(bf - b) / 2 + 10'], pads: [['bo / 2 - 300', 400], ['300 - bo / 2', 400]], stirrups: [['(b - bf) / 2 - 10', 70], ['(bf - b) / 2 + 10', 70]] })];
    })(),
    note: `${BRIDGE} De schotten, de beugels, de hijslussen en de opleggingen zijn een eigen voorbeeld. ${BRIDGE2}` }),
  better('kunstwerken/brugligger-koker', { parameters: [...BEAM, yes('ds', 'ds', 'Dwarsschotten', 'Diaphragms'), yes('vv', 'vv', 'Voegvulling', 'Joint filling')], formulas: SPACING,
    types: [boxBeam(1480, 600, 160, 130, 120), boxBeam(1480, 700, 160, 140, 130), boxBeam(1480, 900, 160, 150, 140), boxBeam(1480, 1100, 160, 150, 140), boxBeam(1480, 1500, 180, 170, 160)],
    parts: (() => {
      const hollow = mirror([['b / 2 - tw - 100', 'h - td'], ['b / 2 - tw', 'h - td - 100'], ['b / 2 - tw', 'to + 100'], ['b / 2 - tw - 100', 'to']]);
      const joint = [['b / 2', 'h - 450'], ['b / 2 - 40', 'h - 420'], ['b / 2 - 40', 'h - 280'], ['b / 2', 'h - 250'], ['b / 2 - 15', 'h - 130'], ['b / 2 - 15', 'h']];
      return [repeated('ligger', [mirror([['b / 2 - 20', 0], ['b / 2', 20], ...joint]), hollow]),
        // The walls lie a little back, so that the hollow core stays in sight.
        shown('schotten', 'ds', set('schotrij', { countY: 'n', stepY: 'hoh', countX: 'max(2, round(L / 6000) + 1)', stepX: '(L - min(500, 0.4 * L)) / (max(2, round(L / 6000) + 1) - 1)', dx: 'min(150, 0.1 * L)' }, sideways('schot', [hollow], 0, 'min(200, 0.2 * L)', PREFAB))),
        repeated('voegvulling', [[...joint.map(([y, z]) => [y, z]), ...joint.map(([y, z]) => [`hoh - (${y})`, z]).reverse()].reverse()], { count: 'if(vv, n - 1, 0)' }, 'stone'),
        set('spankanalen', { countX: 'max(1, round(L / 3000)) + 1', stepX: '0.8 * L / max(1, round(L / 3000))', dx: '0.1 * L', countY: 'n', stepY: 'hoh' }, both((s, i) => rods(`spankanaal-${i + 1}`, [[[0, `${s} * (b / 2 - 40)`, 'h - 350'], [0, `${s} * (b / 2 - 39)`, 'h - 350']]], 70, 'dark', 16))),
        beamParts({ strands: [['80 - b / 2', 'b / 2 - 80', 60], ['80 - b / 2', '-0.25 * b', 110], ['0.25 * b', 'b / 2 - 80', 110]], loops: ['0.3 * b', '-0.3 * b'], pads: [['0.3 * b', 350], ['-0.3 * b', 350]] })];
    })(),
    note: `${BRIDGE} De voeg wordt op het werk aangestort. De schotten, de spankanalen, de hijslussen en de opleggingen zijn een eigen voorbeeld. ${BRIDGE2}` }),
  better('kunstwerken/brugpijler-v', { parameters: [no('vt', 'vt', 'Funderingsplaat', 'Footing'), wide('hv', 'h_v', 'Dikte funderingsplaat', 'Thickness of the footing', 1200, 600, 2500), no('tb', 'tb', 'Trekbalk tussen de armen', 'Tie beam between the arms'), yes('ce', 'ce', 'Centergaten', 'Formwork tie holes')],
    types: [[4000, 2000, 1000, 1000], [5500, 2500, 1200, 1300], [6000, 3000, 1500, 1400], [7500, 3500, 1600, 1700], [8000, 3600, 1800, 1800]].map(([b, bk, l, a2]) => type(`V-pijler ${b}`, `V-pier ${b}`, { b, bk, l, a: a2 }, [`b${b}`, 'vorkpijler', 'gaffelpijler'], `b${b}`)),
    parts: (() => {
      const top = '(H - 100)';
      const front = (e, z0 = 0) => { const right = [[`bk / 2 - ${e}`, z0], [`bk / 2 - ${e}`, `0.35 * ${top}`], [`b / 2 - ${e}`, `${top} - 60`], [`b / 2 - ${e} - 40`, top], [`b / 2 - a + ${e}`, top], [90, `0.4 * ${top} + 90 * 0.6 * ${top} / (b / 2 - a) - ${e}`]]; return [...right, [0, `0.4 * ${top} + 60 * 0.6 * ${top} / (b / 2 - a) - ${e}`], ...right.map(([x, z]) => [`0 - (${x})`, z]).reverse()]; };
      const bearing = [box('oplegblok', [-350, 350], [-350, 350], ['H - 100', 'H - 70'], 'beton'), box('voetplaat', [-280, 280], [-280, 280], ['H - 70', 'H - 52'], 'steel'), post('potoplegging', [['H - 52', 0], ['H - 52', 225], ['H - 24', 225], ['H - 24', 205], ['H - 30', 205], ['H - 30', 0]], 'steel'), can('oplegrubber', 'H - 30', 'H - 18', 404, 'elastomeer'), box('topplaat', [-250, 250], [-250, 250], ['H - 18', 'H'], 'steel'), bolts('oplegbout', four((s, f) => [s * 245, f ? -245 : 245]).flat(1), 'H - 52', 30, 16)];
      return [facing('pijler', [front('0')], '80 - l / 2', 'l - 160', 'beton'), both((s, i) => facing(`pijlerrand-${i + 1}`, [front('50')], s > 0 ? 'l / 2 - 80' : '-l / 2', 80, 'beton')),
        set('opleggingen', { countX: 2, stepX: 'b - a', dx: '(a - b) / 2' }, bearing),
        shown('centergaten', 'ce', set('centerrij', { countX: 3, stepX: 'bk / 4', dx: '-bk / 4', countZ: 2, stepZ: `0.18 * ${top}`, dz: `0.08 * ${top}` }, rods('centergat', [[[0, '-l / 2 - 1', 0], [0, '-l / 2', 0]], [[0, 'l / 2', 0], [0, 'l / 2 + 1', 0]]], 44, 'dark', 16))),
        shown('trekbalk-aan', 'tb', box('trekbalk', ['a - b / 2 - 60', 'b / 2 - a + 60'], ['-0.25 * l', '0.25 * l'], [`${top} - 0.5 * a - 120`, `${top} - 120`], 'beton')),
        shown('fundering', 'vt', set('funderingsplaats', { dz: '-hv' }, eased2('funderingsplaat', 'bk + 2400', 'l + 2400', '0', 'hv', 40, 'beton'), box('werkvloer', ['-bk / 2 - 1300', 'bk / 2 + 1300'], ['-l / 2 - 1300', 'l / 2 + 1300'], [-80, 0], 'stone')))];
    })(),
    note: `${BRIDGE} De opleggingen, de verdiepte randen, de trekbalk en de funderingsplaat zijn een eigen voorbeeld. Zonder wapening getekend; de constructeur bepaalt de maten en de wapening.` }),
];

export const FAMILIES = tidy([...FOUNDATIONS, sheetpile, ...walls, stelcon, dock, pit, inner, double, crawl, floorHatch, roofHatch, glassRail, sheetRail, spandrel, fascia, fence, deck, cargo, motorcycle, shelter, cycleRoof, charger, ...bridges]);
export const CODES = {
  'poer-twee-palen': '16.13', 'poer-drie-palen': '16.13', 'poer-kelk': '16.13', 'poer-kelk-opgezet': '16.13', 'poer-opstorting': '16.13', 'poer-trapezium': '16.13', 'damwand-hout': '11.15.21', 'keerwand-l': '90.44', 'keerwand-t': '90.44', 'stelconplaat': '90.41', 'dockvloerplaat-beton': '23.2', 'put-beton': '90.52', 'binnendeur-hout': '32.31', 'deur-dubbel': '31.30', 'kruipluik': '43', 'vloerluik': '43', 'balustrade-glas': '34.12', 'balustrade-plaat': '34.12', 'borstwering-sandwich': '21.25.42', 'dakluik': '37.22.28', 'boeiboord': '47', 'schutting': '90.32', 'vlonder': '90.41', 'bakfiets': null, 'motorfiets': null, 'abri': '90.22.10', 'fietsoverkapping': '90.22.10', 'laadpaal': '61', 'brugligger-i': '28.11', 'brugligger-u': '28.11', 'brugligger-koker': '28.11', 'brugpijler-v': '28.11',
};
export const ENGLISH = {
  'Het onderdeel': 'The component',
  'Het onderdeel en de maten': 'The component and the sizes',
  'De maten van plaat en opstorting': 'The sizes of the slab and the plinth',
  'De maten onder, boven en in de hoogte': 'The sizes at the bottom, at the top and in height',
  'De maten; de plank is er 4000 mm lang': 'The sizes; the plank there is 4000 mm long',
  'De maten van de plaat': 'The sizes of the slab',
  'De maten': 'The sizes',
  'De maten van de putten': 'The sizes of the pits',
  'De maten van deur en kozijn': 'The sizes of the door and the frame',
  'De maten van de opening, het luik en de hoeklijn': 'The sizes of the opening, the hatch and the steel angle',
  'De hoogte en de dikte': 'The height and the thickness',
  'De maten van regel, baluster en plaat': 'The sizes of the rail, the post and the sheet',
  'De dagmaten, opstand en deksel': 'The clear sizes, the upstand and the lid',
  'De vorm en de aangenomen maten': 'The shape and the assumed sizes',
  'Het aantal vakken en de diepte van het dak': 'The number of bays and the depth of the roof',
  'Het onderdeel is overgenomen; de maten zijn een gangbare keuze.': 'The component was taken over; the sizes are a common choice.',
  'De paalafstand is drie keer de diameter.': 'The spacing of the piles is three times the diameter.',
  'De wapening is een voorbeeld en komt niet uit een berekening.': 'The reinforcement is an example and does not come from a calculation.',
  'De constructeur bepaalt de maten en de wapening.': 'The structural engineer decides on the sizes and the reinforcement.',
  'Zet het beton uit om de korf te zien.': 'Switch the concrete off to see the cage.',
  'Een deel van de maten is overgenomen; de andere maten zijn een eigen maatreeks.': 'Some of the sizes were taken over; the other sizes are a range of our own.',
  'De ribben in het kolomgat zijn een eigen voorbeeld; daarmee hecht de aanstorting.': 'The ribs in the pocket are an example of our own; they key the grout.',
  'Kies stekken voor een betonkolom of ankerbouten voor een stalen kolom.': 'Choose starter bars for a concrete column or anchor bolts for a steel column.',
  'De schroefhuls en de stelvoet zijn een eigen voorbeeld.': 'The threaded socket and the levelling foot are an example of our own.',
  'De breedte is de werkende breedte; de messing steekt daarbuiten.': 'The width is the working width; the tongue stands outside it.',
  'De bron noemt de houtsoort niet.': 'The source does not name the kind of wood.',
  'De messing, de groef, de punt en de andere maten zijn een eigen voorbeeld.': 'The tongue, the groove, the point and the other sizes are an example of our own.',
  'De verjonging, de hijsankers en de koppelstrips zijn een eigen voorbeeld.': 'The batter, the lifting anchors and the coupling strips are an example of our own.',
  'Zonder wapening getekend; de constructeur bepaalt de maten en de wapening.': 'Drawn without reinforcement; the structural engineer decides on the sizes and the reinforcement.',
  'De maat 3500 is overgenomen.': 'The size 3500 was taken over.',
  'De ontlastbuizen, de nok en de werkvloer zijn een eigen voorbeeld.': 'The weep pipes, the key and the blinding layer are an example of our own.',
  'De hoeklijn en de hijsgaten met een pen zijn een eigen voorbeeld.': 'The steel angle and the lifting holes with a pin are an example of our own.',
  'De stalen hoeklijn, de hijsankers in een kom en de lasplaten zijn een eigen voorbeeld.': 'The steel angle, the lifting anchors in a recess and the weld plates are an example of our own.',
  'De voegrand, de klimijzers, de afdekplaat en de aansluitingen zijn een eigen voorbeeld.': 'The joint, the step irons, the cover slab and the pipe connections are an example of our own.',
  'Vraag de fabrikant naar de leverbare maten.': 'Ask the manufacturer which sizes can be supplied.',
  'In de bron staat de deur van 880 x 2315 mm; de andere maten zijn voorbeelden.': 'The source has the door of 880 x 2315 mm; the other sizes are examples.',
  'Het beslag, de scharnieren en het tochtprofiel zijn een algemene vorm.': 'The handles, the hinges and the seal are a general shape.',
  'Een algemene vorm; de vorm van een echt product wijkt af.': 'A general shape; the shape of a real product differs.',
  'De reeks maten is een gangbare keuze.': 'The range of sizes is a common choice.',
  'De maten 1450 x 2100 en 1900 x 2200 zijn overgenomen.': 'The sizes 1450 x 2100 and 1900 x 2200 were taken over.',
  'De dikte van de hoeklijn is een voorbeeld.': 'The thickness of the steel angle is an example.',
  'De isolatie, de kierdichting, de luikringen en de verankering zijn een eigen voorbeeld.': 'The insulation, the seal, the lifting rings and the anchors are an example of our own.',
  'Alleen de vorm komt uit de bibliotheek; de maten zijn gangbare maten en dus aangenomen.': 'Only the shape comes from the library; the sizes are common sizes and so assumed.',
  'De bovenkant van het luik ligt gelijk met de vloer.': 'The top of the hatch is level with the floor.',
  'De gasveren zijn een algemene vorm en niet berekend.': 'The gas springs are a general shape and were not calculated.',
  'De typen met een RH-nummer komen uit de reeks van Gorter; de andere maten zijn een eigen voorbeeld.': 'The types with an RH number come from the range of Gorter; the other sizes are an example of our own.',
  'De maten zijn als dagmaat opgevat; vraag de fabrikant naar de actuele reeks.': 'The sizes were taken as clear sizes; ask the manufacturer for the current range.',
  'De isolatie, de scharnieren, de gasveren en de dakflens zijn een algemene vorm.': 'The insulation, the hinges, the gas springs and the roof flange are a general shape.',
  'Het klemprofiel, de balusters, de glasklemmen en de leuning zijn een eigen voorbeeld; de leverancier bepaalt de glasopbouw.': 'The base channel, the posts, the glass clamps and the handrail are an example of our own; the supplier decides on the make-up of the glass.',
  'Toets hoogte, openingen en sterkte aan de bouwregels.': 'Check the height, the openings and the strength against the building regulations.',
  'De andere maten zijn een eigen maatreeks.': 'The other sizes are a range of our own.',
  'De tussenbalusters, de lijsten langs de plaat en de bevestiging zijn een eigen voorbeeld.': 'The posts in between, the beads along the sheet and the fixing are an example of our own.',
  'De koppelankers, de hijsankers, de ingestorte platen en de waterhol zijn een eigen voorbeeld.': 'The ties, the lifting anchors, the cast-in plates and the drip groove are an example of our own.',
  'De wapening is alleen als voorbeeld te zien in de opengewerkte tekening; de constructeur bepaalt de maten en de wapening.': 'The reinforcement shows only as an example in the cut-open drawing; the structural engineer decides on the sizes and the reinforcement.',
  'De maat 20 x 300 is overgenomen.': 'The size 20 x 300 was taken over.',
  'De schuine onderkant, de regels en de daktrim zijn een eigen voorbeeld.': 'The sloping bottom edge, the battens and the roof edge trim are an example of our own.',
  'De maten zijn gangbare maten en aangenomen; kijk voor een bestelling bij de leverancier.': 'The sizes are common sizes and assumed; check with the supplier before you order.',
  'De paalkappen, de betonvoeten, de onderplaat en de schoren zijn een eigen voorbeeld.': 'The post caps, the concrete footings, the base board and the braces are an example of our own.',
  'De plank past zich iets aan, zodat er hele planken op de breedte passen.': 'The board adapts a little, so that whole boards fit the width.',
  'De groeven, de tegels en de randplanken zijn een eigen voorbeeld.': 'The grooves, the tiles and the edge boards are an example of our own.',
  'De maten zijn een eigen voorbeeld.': 'The sizes are an example of our own.',
  'De regenhuif en de accu zijn aan en uit te zetten.': 'The rain canopy and the battery can be switched on and off.',
  'De koffers, het windscherm en de zijstandaard zijn aan en uit te zetten.': 'The cases, the windscreen and the side stand can be switched on and off.',
  'De breedte van een vak, de hoogte en de profielen zijn aangenomen.': 'The width of a bay, the height and the profiles are assumed.',
  'De typen met het trefwoord R-net volgen de bron; de andere maten zijn een eigen voorbeeld.': 'The types with the keyword R-net follow the source; the other sizes are an example of our own.',
  'De bank, het informatiepaneel, de vitrine en de poeren zijn een eigen voorbeeld.': 'The bench, the information panel, the display case and the footings are an example of our own.',
  'De constructie en de fundering zijn niet berekend.': 'The structure and the foundation were not calculated.',
  'De goot, de achterwand, de fietsbeugels en de verlichting zijn een eigen voorbeeld.': 'The gutter, the back wall, the cycle stands and the lighting are an example of our own.',
  'De paal is een algemene vorm; de vorm van een echt product wijkt af.': 'The post is a general shape; the shape of a real product differs.',
  'De eindblokken, de beugels, de hijslussen en de opleggingen zijn een eigen voorbeeld.': 'The end blocks, the stirrups, the lifting loops and the bearings are an example of our own.',
  'Zonder de wapening van het lijf getekend; de constructeur bepaalt de maten en de wapening.': 'Drawn without the reinforcement of the web; the structural engineer decides on the sizes and the reinforcement.',
  'De schotten, de beugels, de hijslussen en de opleggingen zijn een eigen voorbeeld.': 'The diaphragms, the stirrups, the lifting loops and the bearings are an example of our own.',
  'De voeg wordt op het werk aangestort.': 'The joint is grouted on site.',
  'De schotten, de spankanalen, de hijslussen en de opleggingen zijn een eigen voorbeeld.': 'The diaphragms, the tendon ducts, the lifting loops and the bearings are an example of our own.',
  'De opleggingen, de verdiepte randen, de trekbalk en de funderingsplaat zijn een eigen voorbeeld.': 'The bearings, the recessed edges, the tie beam and the footing are an example of our own.',
};
export { BAR, CAGE, CAGED, PILE, PILED, SEE, basket, better, bent, capTypes, evenly, hoop, pileCap, shown };
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-upgrade-building.mjs')) writeFamilies(FAMILIES);
