// The signs for piles on a piling plan: square and round, each with the usual fillings.
// Every line is a thin black area, so that a sign keeps its line width in every program.
import { make } from './import-loose-building.mjs';
import { B, D, T, free, type, writeFamilies } from './import-library-parts.mjs';

const KIND = ['17-paalfundering', 'foundations', '17.2', 'IfcAnnotation', 'generiek', 100];
const NOTE = 'Welke vulling bij welke paalsoort hoort, verschilt per tekening; zet dat altijd in de renvooi.';
const LINE = free('t', 't', 'Lijndikte', 'Line width', 10, 1);
const OUT = free('u', 'u', 'Hartlijn voorbij de paal', 'Centre line beyond the pile', 100, 0);
const ARROW = free('la', 'l_a', 'Lengte van de pijl', 'Length of the arrow', 600, 100);
const TURN = { name: 'hoek', symbol: '\\alpha', kind: 'number', unit: 'deg', role: 'instance', default: { number: 0 }, minimum: 0, maximum: 360, names: T('Draaiing', 'Rotation') };

const text = (loops) => loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) })));
/** A black area on the drawing, and the same area as a thin plate that lies flat in the model. */
const ink = (id, loops) => [
  { id: `${id}-vorm`, type: 'outline@1', inputs: [{ name: 'loops', loops: text(loops) }, { name: 'keep', expression: '1 > 0' }] },
  { id, type: 'extrudeUp@1', inputs: [{ name: 'profile', from: `${id}-vorm.profile` }, { name: 'length', expression: '1' }, { name: 'material', text: 'generiek' }, { name: 'model', expression: '1 > 0' }] },
  { id: `${id}-lijn`, type: 'region@1', inputs: [{ name: 'loops', loops: text(loops) }, { name: 'material', text: 'generiek' }, { name: 'solid', expression: '1 > 0' }] },
];

const RADIANS = '(hoek * 0.017453292519943295)';
const turned = ([x, y]) => [`(${x}) * cos(${RADIANS}) - (${y}) * sin(${RADIANS})`, `(${x}) * sin(${RADIANS}) + (${y}) * cos(${RADIANS})`];
const line = ([x1, y1], [x2, y2], dx, dy) => {
  // dx and dy is the direction of the line, of length 1.
  const at = (x, y, s) => [`${x} ${s > 0 ? '-' : '+'} t / 2 * ${dy}`, `${y} ${s > 0 ? '+' : '-'} t / 2 * ${dx}`];
  return [at(x1, y1, -1), at(x2, y2, -1), at(x2, y2, 1), at(x1, y1, 1)];
};
const H = Math.SQRT1_2;

const square = {
  size: 'b', at: turned,
  ring: (inset = '0') => [`b / 2 - ${inset}`, `b / 2 - ${inset} - t`].map((r, i) => { const c = [[`-(${r})`, `-(${r})`], [r, `-(${r})`], [r, r], [`-(${r})`, r]]; return i ? c.reverse() : c; }),
  all: [['-b / 2', '-b / 2'], ['b / 2', '-b / 2'], ['b / 2', 'b / 2'], ['-b / 2', 'b / 2']],
  half: [['-b / 2', '-b / 2'], ['b / 2', '-b / 2'], ['b / 2', 'b / 2']],
  quarters: [[['0', '0'], ['b / 2', '0'], ['b / 2', 'b / 2'], ['0', 'b / 2']], [['0', '0'], ['-b / 2', '0'], ['-b / 2', '-b / 2'], ['0', '-b / 2']]],
  corner: 'b / 2 - t / 2',
  dashes: [0, 1, 2, 3].flatMap((k) => {
    const spin = ([x, y]) => [[x, y], [`-(${y})`, x], [`-(${x})`, `-(${y})`], [y, `-(${x})`]][k];
    // A corner and a dash halfway along each side.
    return [[['b / 2 - b / 5', 'b / 2 - t'], ['b / 2 - t', 'b / 2 - t'], ['b / 2 - t', 'b / 2 - b / 5'], ['b / 2', 'b / 2 - b / 5'], ['b / 2', 'b / 2'], ['b / 2 - b / 5', 'b / 2']], [['-b / 10', 'b / 2 - t'], ['b / 10', 'b / 2 - t'], ['b / 10', 'b / 2'], ['-b / 10', 'b / 2']]].map((l) => l.map(spin));
  }),
};
const arc = (r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [`${Math.cos(a).toFixed(6)} * (${r})`, `${Math.sin(a).toFixed(6)} * (${r})`]; });
const round = {
  size: 'd', at: turned,
  ring: (inset = '0') => [arc(`d / 2 - ${inset}`, 0, 355, 71), arc(`d / 2 - ${inset} - t`, 355, 0, 71)],
  all: arc('d / 2', 0, 355, 71),
  half: arc('d / 2', -135, 45, 36),
  quarters: [[['0', '0'], ...arc('d / 2', 0, 90, 18)], [['0', '0'], ...arc('d / 2', 180, 270, 18)]],
  corner: `${H.toFixed(6)} * (d / 2 - t / 2)`,
  dashes: Array.from({ length: 12 }, (_, i) => [...arc('d / 2', i * 30, i * 30 + 18, 4), ...arc('d / 2 - t', i * 30 + 18, i * 30, 4)]),
};

const FILLINGS = [
  ['leeg', ['omtrek', 'outline'], 'Alleen de omtrek van de paal.', 'The outline of the pile only.', [], (s) => ink('omtrek', s.ring())],
  ['hartlijnen', ['hartlijnen', 'centre lines'], 'De omtrek met twee hartlijnen die voorbij de paal lopen, om op uit te zetten.', 'The outline with two centre lines that run past the pile, to set out from.', [OUT], (s, m) => [ink('omtrek', s.ring()), ink('hartlijn-1', [line([`-${m} / 2 - u`, '0'], [`${m} / 2 + u`, '0'], 1, 0)]), ink('hartlijn-2', [line(['0', `-${m} / 2 - u`], ['0', `${m} / 2 + u`], 0, 1)])]],
  ['kruis', ['kruis', 'cross'], 'De omtrek met twee diagonalen.', 'The outline with two diagonals.', [], (s) => [ink('omtrek', s.ring()), ink('diagonaal-1', [line([`-(${s.corner})`, `-(${s.corner})`], [s.corner, s.corner], H.toFixed(6), H.toFixed(6))]), ink('diagonaal-2', [line([`-(${s.corner})`, s.corner], [s.corner, `-(${s.corner})`], H.toFixed(6), `(-${H.toFixed(6)})`)])]],
  ['gevuld', ['gevuld', 'filled'], 'De hele paal zwart.', 'The whole pile black.', [], (s) => ink('vulling', [s.all])],
  ['half', ['half gevuld', 'half filled'], 'De omtrek met één helft zwart.', 'The outline with one half black.', [], (s) => [ink('omtrek', s.ring()), ink('vulling', [s.half])]],
  ['kwarten', ['kwarten gevuld', 'quarters filled'], 'De omtrek met twee kwarten schuin tegenover elkaar zwart.', 'The outline with two opposite quarters black.', [], (s) => [ink('omtrek', s.ring()), s.quarters.map((q, i) => ink(`kwart-${i + 1}`, [q]))]],
  ['stip', ['stip', 'dot'], 'De omtrek met een stip op het hart.', 'The outline with a dot at the centre.', [], (s, m) => [ink('omtrek', s.ring()), ink('stip', [arc(`${m} / 8`, 0, 350, 35)])]],
  ['dubbel', ['dubbele omtrek', 'double outline'], 'Twee omtrekken in elkaar, zoals voor een paal met een mantelbuis.', 'Two outlines inside each other, as for a pile with a casing.', [], (s, m) => [ink('omtrek', s.ring()), ink('binnenomtrek', s.ring(`${m} / 7`))]],
  ['onderbroken', ['onderbroken omtrek', 'dashed outline'], 'Een onderbroken omtrek, zoals voor een bestaande paal of een paal die vervalt.', 'A dashed outline, as for an existing pile or one that is dropped.', [], (s) => s.dashes.map((d, i) => ink(`streep-${i + 1}`, [d]))],
  ['schoor', ['schoorpaal', 'raking pile'], 'De omtrek met een pijl in de richting waarin de paal schoor staat.', 'The outline with an arrow in the direction in which the pile rakes.', [ARROW], (s, m) => [ink('omtrek', s.ring()), ink('pijl', [line(['0', '0'], [`${m} / 2 + la - 0.3 * ${m}`, '0'], 1, 0)]), ink('pijlpunt', [[[`${m} / 2 + la - 0.35 * ${m}`, `-0.12 * ${m}`], [`${m} / 2 + la`, '0'], [`${m} / 2 + la - 0.35 * ${m}`, `0.12 * ${m}`]]])]],
];

const SHAPES = [
  ['vierkant', ['vierkant', 'square'], square, B, [180, 220, 250, 290, 320, 350, 380, 400, 420, 450, 500], (n) => `${n}x${n}`, (n) => `${n} x ${n}`],
  ['rond', ['rond', 'round'], round, D, [114, 168, 219, 273, 324, 356, 406, 457, 508, 610, 762, 1000, 1200, 1500], (n) => `d${n}`, (n) => `Ø${n}`],
];

export const FAMILIES = SHAPES.flatMap(([shape, [nl, en], outline, size, sizes, id, label]) => FILLINGS.map(([key, [vulling, filling], nlText, enText, more, parts]) => {
  const m = size.name;
  const nodes = parts(outline, m).flat(9).map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.loops ? { ...i, loops: i.loops.map((l) => l.map(({ x, y }) => { const [a, b] = outline.at([x, y]); return { x: a, y: b }; })) } : i)) }));
  return make(`paalsymbool-${shape}-${key}`, KIND, [`Paalsymbool ${nl}, ${vulling}`, `Pile symbol ${en}, ${filling}`], [`${nlText} Teken voor een ${nl}e paal op het palenplan.`, `${enText} Sign for a ${en} pile on the piling plan.`], [size, LINE, ...more, TURN], nodes,
    sizes.map((n) => type(`Paalsymbool ${label(n)}`, `Pile symbol ${label(n)}`, { [m]: n }, [label(n), 'paalsymbool', 'palenplan', 'pile symbol', vulling], id(n))), NOTE, undefined,
    { colours: Object.fromEntries(nodes.filter((x) => x.type === 'extrudeUp@1').map((x) => [x.id, [0.05, 0.05, 0.05, 0.9]])) });
}));

export const CODES = {};
export const ENGLISH = [];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-pile-symbols.mjs')) writeFamilies(FAMILIES);
