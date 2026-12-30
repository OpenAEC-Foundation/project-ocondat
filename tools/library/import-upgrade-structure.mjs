// Better models for the structural parts that were still plain blocks: caps on four to six piles,
// steel beams with openings, the plate girder, cold-formed sections and concrete columns and beams.
//   node tools/library/import-upgrade-structure.mjs
// Names, types, aliases, sources and parameters stay as they are; the shape gets its real folds,
// roots, welds and reinforcement, and the ranges get the sizes that were missing.
import { readFileSync } from 'node:fs';
import { box, field, size, tidy, wide } from './climate.mjs';
import { node, type, writeFamilies } from './import-library-parts.mjs';
import { BAR, CAGE, CAGED, PILE, PILED, SEE, basket, bent, better, capTypes, evenly, pileCap, shown } from './import-upgrade-building.mjs';
import { rods } from './machines.mjs';
import { both, set } from './paints.mjs';
import { facing, post, sideways, upright } from './shapes.mjs';

const BEAMS = '28-draagconstructie';
const STEEL = 'staal';
const ZINC = 'staal-thermisch-verzinkt';
const RANGE = 'De reeks maten is een gangbare keuze en geen volledige productreeks.';

// --- Pile caps ----------------------------------------------------------------------------------
const frustum = (b, d) => node('poer-kant', 'frustum', { b0: b, d0: d, b1: `${b} - 40`, d1: `${d} - 40`, z0: -20, z1: 0 }, { material: 'beton' });
const CAPS = {
  vier: [4, ['s / 2 + u', 's / 2 + u'], both((i) => both((j) => [`${i} * s / 2`, `${j} * s / 2`])).flat()],
  vijf: [5, ['0.707107 * s + u', '0.707107 * s + u'], [['0', '0'], ...both((i) => both((j) => [`${i} * 0.707107 * s`, `${j} * 0.707107 * s`])).flat()]],
  zes: [6, ['s + u', 's / 2 + u'], [-1, 0, 1].flatMap((i) => both((j) => [`${i} * s`, `${j} * s / 2`]))],
};
const caps = Object.entries(CAPS).map(([word, [n, [x, y], piles]]) => better(`16-fundering/poer-${word}-palen`, {
  parameters: PILE, types: capTypes(n), note: `${PILED} ${CAGED} ${SEE}`,
  parts: pileCap((e) => field(`${x} - (${e})`, `${y} - (${e})`), piles, frustum(`2 * (${x})`, `2 * (${y})`), basket('korf', [`50 - (${x})`, `${x} - 50`], [`50 - (${y})`, `${y} - 50`], ['ik - h + 30', '-45'], { d: 16 })),
}));

// --- Steel beams with openings ------------------------------------------------------------------
const read = (path) => JSON.parse(readFileSync(new URL(`../../library/${path}/family.ifcx`, import.meta.url), 'utf8')).data.slice(1).map((d) => Object.fromEntries(d.attributes['openaec::library::type'].values.map((v) => [v.parameter, v.number])));
const IPE = read('shared/profiles/ipe').filter((p) => p.h >= 200);
const ROOT = [size('r', 'r', 'Afronding tussen lijf en flens', 'Fillet between web and flange')];
/** The fillets of a rolled section: four strips with a hollow face, along the beam. */
const roots = (from, long) => both((s, i) => [0, 1].map((top) => {
  const z = (v) => (top ? `h - tf - (${v})` : `tf + (${v})`);
  const arc = Array.from({ length: 7 }, (_, k) => (k * Math.PI) / 12).map((a) => [`${s} * (tw / 2 + r * ${(1 - Math.sin(a)).toFixed(5)})`, z(`r * ${(1 - Math.cos(a)).toFixed(5)}`)]);
  return sideways(`afronding-${2 * i + top + 1}`, [[[`${s} * tw / 2`, z('0')], ...arc]], from, long, STEEL);
}));
const eight = Array.from({ length: 8 }, (_, i) => i - 3.5);
const perforated = (half, holes) => [
  box('onderflens', [`-(${half})`, half], ['-b / 2', 'b / 2'], [0, 'tf'], STEEL), box('bovenflens', [`-(${half})`, half], ['-b / 2', 'b / 2'], ['h - tf', 'h'], STEEL), roots(`-(${half})`, `2 * (${half})`),
  facing('lijf', [[[`-(${half})`, 'tf'], [half, 'tf'], [half, 'h - tf'], [`-(${half})`, 'h - tf']], ...holes], '-tw / 2', 'tw', STEEL),
];
const rolled = (nl, en, key, words) => IPE.map(({ h, b, tf, tw, r }) => type(`${nl} ${1.5 * h} uit IPE ${h}`, `${en} ${1.5 * h} from IPE ${h}`, { h: 1.5 * h, b, tf, tw, [key]: h, r }, [`IPE ${h}`, `h${1.5 * h}`, ...words], `ipe${h}`));
const rootOf = Object.fromEntries(IPE.map((p) => [`ipe${p.h}`, { r: p.r }]));
const FOLLOWS = 'De maten van flens, lijf en afronding zijn die van het IPE-profiel.';
const PIECE = 'Getekend als een moot met acht openingen.';
const castellated = better(`${BEAMS}/raatligger`, {
  parameters: ROOT, types: rolled('Raatligger', 'Castellated beam', 'ho', ['honingraatligger', 'castella']), values: rootOf,
  parts: perforated('6.92820 * ho', eight.map((k) => [[-0.57735, 0], [-0.288675, -0.5], [0.288675, -0.5], [0.57735, 0], [0.288675, 0.5], [-0.288675, 0.5]].map(([x, z]) => [`(${(k * 1.73205).toFixed(5)} + ${x}) * ho`, `h / 2 + ${z} * ho`]))),
  note: `${FOLLOWS} De ligger wordt anderhalf keer zo hoog als het profiel, met regelmatige zeshoeken. ${PIECE} De las halverwege het lijf is niet getekend.`,
});
const cellular = better(`${BEAMS}/cellenligger`, {
  parameters: ROOT, types: rolled('Cellenligger', 'Cellular beam', 'do', ['cellular beam', 'ligger met ronde gaten']), values: rootOf,
  parts: perforated('6 * do', eight.map((k) => Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16).map((a) => [`(${k * 1.5} + ${(Math.cos(a) / 2).toFixed(6)}) * do`, `h / 2 + ${(Math.sin(a) / 2).toFixed(6)} * do`]))),
  note: `${FOLLOWS} De hoogte van anderhalf keer het profiel en de afstand van anderhalf keer de diameter zijn een gangbare keuze. ${PIECE}`,
});

const plates = [0, 1, 2, 3, 4];
const at = (k) => `50 + ${k} * (L - 100 - ts) / 4`;
const girder = better(`${BEAMS}/plaatligger`, {
  parameters: [wide('a', 'a', 'Keelhoogte lassen', 'Throat thickness of the welds', 6, 3, 15), wide('ks', 'k_s', 'Hoekuitsparing verstijver', 'Corner cut of the stiffener', 30, 15, 60)],
  types: [[600, 250, 20, 10, 10], [1200, 400, 35, 15, 15], [1250, 450, 35, 15, 15], [1750, 550, 45, 18, 18], [2500, 700, 60, 20, 20], [3000, 800, 70, 22, 25]].map(([h, b, tf, tw, ts]) => type(`Plaatligger ${h} x ${b}`, `Plate girder ${h} x ${b}`, { h, b, tf, tw, ts }, [`${h}x${b}`, 'samengestelde ligger', 'gelaste I-ligger', 'brugligger staal'], `${h}x${b}`)),
  parts: [
    box('onderflens', [0, 'L'], ['-b / 2', 'b / 2'], [0, 'tf'], STEEL), box('bovenflens', [0, 'L'], ['-b / 2', 'b / 2'], ['h - tf', 'h'], STEEL), box('lijf', [0, 'L'], ['-tw / 2', 'tw / 2'], ['tf', 'h - tf'], STEEL),
    // Fillet welds along the four inner corners; their legs are the throat times the root of two.
    both((s, i) => [0, 1].map((top) => sideways(`las-${2 * i + top + 1}`, [[[`${s} * tw / 2`, top ? 'h - tf' : 'tf'], [`${s} * (tw / 2 + 1.414 * a)`, top ? 'h - tf' : 'tf'], [`${s} * tw / 2`, top ? 'h - tf - 1.414 * a' : 'tf + 1.414 * a']]], 0, 'L', STEEL))),
    // The stiffeners leave the welds free with a cut corner.
    plates.map((k) => both((s, i) => { const [near, far] = [`${s} * tw / 2`, `${s} * (b / 2 - 20)`]; const inner = `${s} * (tw / 2 + ks)`;
      return sideways(`verstijver-${2 * k + i + 1}`, [[[inner, 'tf'], [far, 'tf'], [far, 'h - tf'], [inner, 'h - tf'], [near, 'h - tf - ks'], [near, 'tf + ks']]], at(k), 'ts', STEEL); })),
  ],
  note: `${RANGE} De verstijvers staan op vijf gelijk verdeelde plaatsen; de constructeur bepaalt het aantal, de platen en de lassen.`,
});

// --- Cold-formed sections -----------------------------------------------------------------------
/**
 * An outline of formulas with rounded corners: a corner may have a third value, its radius. The
 * directions are worked out for one size, so the angles have to be the same in every size.
 */
export function eased(corners, sample) {
  const names = Object.keys(sample);
  const value = (v) => Function(...names, `return ${v}`)(...names.map((n) => sample[n]));
  const flat = corners.map(([x, y]) => [value(x), value(y)]);
  const fixed = (v) => Number(v.toFixed(5));
  return corners.flatMap(([x, y, r], i) => {
    if (!r) return [[x, y]];
    const way = ([ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay); return [(bx - ax) / l, (by - ay) / l]; };
    const [u, v] = [way(flat.at(i - 1), flat[i]), way(flat[i], flat[(i + 1) % flat.length])];
    const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    const side = Math.sign(turn);
    const cut = Math.tan(Math.abs(turn) / 2);
    const n = [-u[1] * side, u[0] * side];
    const steps = Math.max(2, Math.round(Math.abs(turn) / (Math.PI / 8)));
    return Array.from({ length: steps + 1 }, (_, k) => (k * Math.abs(turn)) / steps).map((g) => [x, y].map((p, k) => `${p} + (${fixed(-u[k] * cut + n[k] - n[k] * Math.cos(g) + u[k] * Math.sin(g))}) * (${r})`));
  });
}
const [IN, OUT] = ['ri', 'ri + t'];
const FOLD = [wide('ri', 'r_i', 'Binnenstraal van de zetting', 'Inner radius of the fold', 3, 1, 8)];
const FOLDED = 'De zettingen zijn afgerond; de binnenstraal van 3 mm is een aanname.';
const thin = (id, corners, sample, types, text) => better(`${BEAMS}/${id}`, { parameters: FOLD, types, parts: [sideways('profiel', [eased(corners, { ...sample, ri: 3 })], 0, 'L', ZINC)], note: `${RANGE} ${text ? `${text} ` : ''}${FOLDED}` });
const named = (nl, en, words, rows, keys) => rows.map((row) => { const [h, b, , t] = row; return type(`${nl} ${h} x ${b} x ${String(t).replace('.', ',')}`, `${en} ${h} x ${b} x ${t}`, Object.fromEntries(keys.map((k, i) => [k, row[i]])), [`${h}x${b}x${String(t).replace('.', ',')}`, ...words], `${h}x${b}x${String(t).replace('.', '-')}`); });
const HBCT = ['h', 'b', 'c', 't'];
const channel = thin('c-gording', [[0, 0, OUT], ['b', 0, OUT], ['b', 'c'], ['b - t', 'c'], ['b - t', 't', IN], ['t', 't', IN], ['t', 'h - t', IN], ['b - t', 'h - t', IN], ['b - t', 'h - c'], ['b', 'h - c'], ['b', 'h', OUT], [0, 'h', OUT]], { h: 200, b: 65, c: 20, t: 2 },
  named('C-gording', 'C-purlin', ['C-profiel', 'gording', 'purlin'], [[100, 50, 15, 1.5], [120, 50, 15, 1.5], [120, 50, 15, 2], [140, 60, 18, 2], [150, 60, 18, 1.5], [180, 65, 20, 2], [200, 65, 20, 2.5], [200, 65, 20, 3], [220, 65, 20, 2.5], [250, 70, 22, 2], [250, 70, 22, 3], [300, 80, 25, 2.5]], HBCT));
const zed = thin('z-gording', [[0, 0, OUT], ['b', 0, OUT], ['b', 'c'], ['b - t', 'c'], ['b - t', 't', IN], ['t', 't', IN], ['t', 'h', OUT], ['t - b', 'h', OUT], ['t - b', 'h - c'], ['2 * t - b', 'h - c'], ['2 * t - b', 'h - t', IN], [0, 'h - t', IN]], { h: 200, b: 65, c: 20, t: 2 },
  named('Z-gording', 'Z-purlin', ['Z-profiel', 'gording', 'purlin'], [[140, 60, 22, 1.5], [160, 60, 20, 1.5], [160, 60, 20, 2], [180, 65, 20, 2], [200, 65, 20, 1.5], [200, 65, 20, 2.5], [220, 65, 20, 2], [250, 70, 22, 2], [250, 70, 22, 3], [300, 80, 25, 2.5]], HBCT), 'De flenzen zijn even breed getekend.');
const sigma = thin('sigma-gording', [[0, 0, OUT], ['b', 0, OUT], ['b', 'c'], ['b - t', 'c'], ['b - t', 't', IN], ['t', 't', IN], ['t', 'h1', OUT], ['e + t', 'h1 + e', IN], ['e + t', 'h - h1 - e', IN], ['t', 'h - h1', OUT], ['t', 'h - t', IN], ['b - t', 'h - t', IN], ['b - t', 'h - c'], ['b', 'h - c'], ['b', 'h', OUT], [0, 'h', OUT], [0, 'h - h1', IN], ['e', 'h - h1 - e', OUT], ['e', 'h1 + e', OUT], [0, 'h1', IN]], { h: 200, b: 65, c: 20, t: 2, e: 18, h1: 45 },
  named('Sigma-gording', 'Sigma purlin', ['sigmaprofiel', 'gording', 'purlin'], [[140, 58, 15, 1.5, 15, 30], [170, 62, 18, 2, 16, 38], [200, 65, 20, 2.5, 18, 45], [230, 68, 20, 2, 18, 52], [230, 68, 20, 2.5, 18, 52], [260, 70, 22, 3, 20, 60], [300, 80, 25, 2.5, 22, 70], [300, 80, 25, 3, 22, 70]], [...HBCT, 'e', 'h1']));
const hat = thin('hoedprofiel', [['b / 2 - t', 0, OUT], ['b / 2 + c', 0], ['b / 2 + c', 't'], ['b / 2', 't', IN], ['b / 2', 'h', OUT], ['-b / 2', 'h', OUT], ['-b / 2', 't', IN], ['-b / 2 - c', 't'], ['-b / 2 - c', 0], ['t - b / 2', 0, OUT], ['t - b / 2', 'h - t', IN], ['b / 2 - t', 'h - t', IN]], { h: 40, b: 50, c: 28, t: 1.5 },
  [[20, 40, 25, 1], [25, 40, 25, 1], [30, 50, 28, 1.5], [40, 50, 28, 1], [40, 50, 28, 2], [50, 50, 28, 1.5], [60, 50, 28, 1.5], [80, 60, 30, 2], [100, 60, 30, 2]].map(([h, b, c, t]) => { const n = String(t).replace('.', ','); return type(`Hoedprofiel ${h} x ${b} x ${n}`, `Hat section ${h} x ${b} x ${t}`, { h, b, c, t }, [`${h}x${b}x${n}`, 'omegaprofiel', 'omega'], `${h}x${b}x${n.replace(',', '-')}`); }), 'De zijden zijn recht getekend.');

// --- Concrete columns and beams -----------------------------------------------------------------
const COVER = wide('dk', 'c', 'Dekking', 'Cover', 30, 15, 60);
const REINFORCED = [...CAGE, COVER, wide('ds', 'd_s', 'Diameter langsstaven', 'Diameter of the main bars', 16, 8, 40), wide('sb', 's_b', 'Afstand beugels, hooguit', 'Stirrup spacing, at most', 200, 50, 400)];
const EXAMPLE = `${CAGED} ${SEE}`;
const cast = (...parts) => shown('beton-aan', 'beton', ...parts);
const LINKS = 8;
/** A closed stirrup in the plane across the beam, and its place in a row along it. */
const stirrups = (id, [y0, y1], [z0, z1]) => set(`${id}-rij`, evenly('dk + 20', 'L - dk - 20', 'sb', 'X'), rods(id, bent([0, y0, z0], [[1, 1, `${y1} - (${y0})`], [2, 1, `${z1} - (${z0})`], [1, -1, `${y1} - (${y0})`], [2, -1, `${z1} - (${z0})`]], 24, true), LINKS, BAR, 6));
const lying = (id, places) => rods(id, places.map(([y, z]) => [['dk', y, z], ['L - dk', y, z]]), 'ds', BAR, 8);
const IN_LINK = `(dk + ${1.5 * LINKS} + ds / 2)`;
const concrete = (nl, en, rows) => rows.map(([b, h, more = {}, words]) => type(`${nl} ${b} x ${h}`, `${en} ${b} x ${h}`, { b, h, ...more }, words ?? [`${b}x${h}`], `${b}x${h}`));
const OPTION = 'De wapeningskorf staat standaard uit.';

const beam = better(`${BEAMS}/balk-beton`, {
  parameters: REINFORCED,
  types: concrete('Betonbalk', 'Concrete beam', [[200, 400], [250, 400], [250, 500], [300, 400], [300, 500], [300, 700], [350, 500], [350, 700], [400, 500], [400, 600], [400, 1000], [450, 600], [500, 500], [500, 700], [500, 1000], [600, 800], [600, 1200]]),
  parts: [cast(box('balk', [0, 'L'], ['-b / 2', 'b / 2'], ['-h / 2', 'h / 2'], 'beton')), shown('korf', 'wap', stirrups('beugel', ['dk + 4 - b / 2', 'b / 2 - dk - 4'], ['dk + 4 - h / 2', 'h / 2 - dk - 4']), lying('langsstaaf', [[-1, -1], [0, -1], [1, -1], [-1, 1], [1, 1]].map(([y, z]) => [y ? `${y} * (b / 2 - ${IN_LINK})` : '0', `${z} * (h / 2 - ${IN_LINK})`])))],
  note: `${RANGE} ${OPTION} ${EXAMPLE}`,
});
const ledges = (sides) => (sides === 1
  ? [['-b / 2', '-h / 2'], ['b / 2', '-h / 2'], ['b / 2', 'h1 - h / 2'], ['b / 2 - o', 'h1 - h / 2'], ['b / 2 - o', 'h / 2'], ['-b / 2', 'h / 2']]
  : [['-b / 2', '-h / 2'], ['b / 2', '-h / 2'], ['b / 2', 'h1 - h / 2'], ['b / 2 - o', 'h1 - h / 2'], ['b / 2 - o', 'h / 2'], ['o - b / 2', 'h / 2'], ['o - b / 2', 'h1 - h / 2'], ['-b / 2', 'h1 - h / 2']]);
/** The free corners of a precast beam have a small chamfer; the inner corner under the floor is sharp. */
const bevelled = (corners, sharp, v) => corners.flatMap(([y, z], i) => {
  if (sharp.includes(i)) return [[y, z]];
  const [before, after] = [corners.at(i - 1), corners[(i + 1) % corners.length]];
  const step = (to) => { const sample = { b: 450, h: 600, h1: 300, o: 150 }; const of = (v2) => Function(...Object.keys(sample), `return ${v2}`)(...Object.values(sample)); const d = [of(to[0]) - of(y), of(to[1]) - of(z)]; return [`${y} + ${Math.sign(d[0])} * ${v}`, `${z} + ${Math.sign(d[1])} * ${v}`]; };
  return [step(before), step(after)];
});
const VELLING = wide('v', 'v', 'Vellingkant', 'Chamfer', 15, 5, 30);
/** The stem has its own stirrups; a second row holds up each ledge. */
const ledged = (id, sides, rows, sharp) => better(`${BEAMS}/${id}`, {
  parameters: [VELLING, ...REINFORCED], types: rows,
  parts: [cast(sideways('ligger', [bevelled(ledges(sides), sharp, 'v')], 0, 'L', 'beton-prefab')), shown('korf', 'wap',
    stirrups('beugel', [sides === 1 ? 'dk + 4 - b / 2' : 'o + dk + 4 - b / 2', 'b / 2 - o - dk - 4'], ['dk + 4 - h / 2', 'h / 2 - dk - 4']), stirrups('randbeugel', ['dk + 14 - b / 2', 'b / 2 - dk - 14'], ['dk + 14 - h / 2', 'h1 - h / 2 - dk - 14']),
    lying('langsstaaf', [[`${IN_LINK} + 10 - b / 2`, `${IN_LINK} + 10 - h / 2`], [`b / 2 - ${IN_LINK} - 10`, `${IN_LINK} + 10 - h / 2`], ['-0.1 * b', `${IN_LINK} + 10 - h / 2`], ['0.1 * b', `${IN_LINK} + 10 - h / 2`], [`b / 2 - o - ${IN_LINK}`, `h / 2 - ${IN_LINK}`], [`${sides === 1 ? '' : 'o + '}${IN_LINK} - b / 2`, `h / 2 - ${IN_LINK}`]]))],
  note: `${RANGE} ${OPTION} ${EXAMPLE} Hijsankers, gaines en de tand bij de oplegging zijn niet getekend.`,
});
const lBeam = ledged('ligger-beton-l', 1, concrete('L-ligger', 'L-beam', [[450, 700, 400], [450, 800, 500], [450, 900, 600], [450, 1000, 700], [550, 700, 400], [550, 900, 600]].map(([b, h, h1]) => [b, h, { h1, o: 150 }, [`${b} LB ${h}`, `${b}x${h}`]])), [3]);
const tBeam = ledged('ligger-beton-t', 2, concrete('Omgekeerde T-ligger', 'Inverted T-beam', [[600, 600, 300], [600, 800, 500], [600, 900, 600], [600, 1000, 700], [700, 700, 400], [700, 900, 600]].map(([b, h, h1]) => [b, h, { h1, o: 150 }, [`${b} IT ${h}`, `${b}x${h}`]])), [3, 6]);

const standing = (id, places) => rods(id, places.map(([x, y]) => [[x, y, 'dk'], [x, y, 'L - dk']]), 'ds', BAR, 8);
const ties = (loop) => set('beugel-rij', evenly('dk + 20', 'L - dk - 20', 'sb', 'Z'), loop);
const square = () => [ties(rods('beugel', bent(['dk + 4 - b / 2', 'dk + 4 - h / 2', 0], [[0, 1, 'b - 2 * dk - 8'], [1, 1, 'h - 2 * dk - 8'], [0, -1, 'b - 2 * dk - 8'], [1, -1, 'h - 2 * dk - 8']], 24, true), LINKS, BAR, 6)),
  standing('langsstaaf', [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [x ? `${x} * (b / 2 - ${IN_LINK})` : '0', y ? `${y} * (h / 2 - ${IN_LINK})` : '0']))];
const column = better(`${BEAMS}/kolom-beton`, {
  parameters: REINFORCED, types: concrete('Betonkolom', 'Concrete column', [[200, 200], [250, 250], [300, 400], [300, 500], [300, 600], [350, 350], [400, 400], [400, 600], [500, 500], [500, 700], [800, 800]]),
  parts: [cast(box('kolom', ['-b / 2', 'b / 2'], ['-h / 2', 'h / 2'], [0, 'L'], 'beton')), shown('korf', 'wap', square())], note: `${RANGE} ${OPTION} ${EXAMPLE}`,
});
const precast = better(`${BEAMS}/kolom-beton-prefab`, {
  parameters: REINFORCED, types: concrete('Prefab betonkolom', 'Precast concrete column', [[250, 250, { v: 15 }], [350, 350, { v: 20 }], [400, 400, { v: 25 }], [500, 500, { v: 25 }], [300, 400, { v: 25 }], [400, 600, { v: 25 }]]),
  parts: [cast(upright('kolom', [[['v - b / 2', '-h / 2'], ['b / 2 - v', '-h / 2'], ['b / 2', 'v - h / 2'], ['b / 2', 'h / 2 - v'], ['b / 2 - v', 'h / 2'], ['v - b / 2', 'h / 2'], ['-b / 2', 'h / 2 - v'], ['-b / 2', 'v - h / 2']]], 0, 'L', 'beton-prefab')), shown('korf', 'wap', square())],
  note: `${RANGE} ${OPTION} ${EXAMPLE} Consoles en gaines horen er niet bij.`,
});
const roundLoop = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).map((a) => [Math.cos(a).toFixed(5), Math.sin(a).toFixed(5)]);
const roundColumn = better(`${BEAMS}/kolom-beton-rond`, {
  parameters: REINFORCED, types: [650, 700, 800, 900, 1000].map((d) => type(`Betonkolom rond ${d}`, `Concrete column round ${d}`, { d }, [`Ø${d}`, `kolom ${d}`], `d${d}`)),
  parts: [cast(post('kolom', [[0, 0], [0, 'd / 2'], ['L', 'd / 2'], ['L', 0]], 'beton')), shown('korf', 'wap', ties(rods('beugel', roundLoop.map(([x, y], i) => { const [p, q] = roundLoop[(i + 1) % 16]; const r = '(d / 2 - dk - 4)'; return [[`${x} * ${r}`, `${y} * ${r}`, 0], [`${p} * ${r}`, `${q} * ${r}`, 0]]; }), LINKS, BAR, 6)), standing('langsstaaf', roundLoop.filter((_, i) => i % 2 === 0).map(([x, y]) => [`${x} * (d / 2 - ${IN_LINK} - 3)`, `${y} * (d / 2 - ${IN_LINK} - 3)`])))],
  note: `${RANGE} ${OPTION} ${EXAMPLE}`,
});

export const FAMILIES = tidy([...caps, castellated, cellular, girder, channel, zed, sigma, hat, beam, lBeam, tBeam, column, precast, roundColumn]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-upgrade-structure.mjs')) writeFamilies(FAMILIES);
