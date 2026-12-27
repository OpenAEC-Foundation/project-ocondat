// The sign for a pile on a piling plan: square or round, each with the usual fillings.
// Every line is a thin black area, so that a sign keeps its line width in every program.
import { make } from './import-loose-building.mjs';
import { B, T, free, type, writeFamilies } from './import-library-parts.mjs';

const KIND = ['17-paalfundering', 'foundations', '17.2', 'IfcAnnotation', 'generiek', 100];
const NOTE = 'Welke vulling bij welke paalsoort hoort, verschilt per tekening; zet dat altijd in de renvooi.';
const LINE = free('t', 't', 'Lijndikte', 'Line width', 10, 1);
const OUT = free('u', 'u', 'Hartlijn voorbij de paal', 'Centre line beyond the pile', 100, 0);
const ARROW = free('la', 'l_a', 'Lengte van de pijl', 'Length of the arrow', 600, 100);
const TURN = { name: 'hoek', symbol: '\\alpha', kind: 'number', unit: 'deg', role: 'instance', default: { number: 0 }, minimum: 0, maximum: 360, names: T('Draaiing', 'Rotation') };

const text = (loops) => loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) })));
/** A black area on the drawing. The sign has no body. */
const ink = (id, loops) => ({ id, type: 'region@1', inputs: [{ name: 'loops', loops: text(loops) }, { name: 'material', text: 'generiek' }, { name: 'solid', expression: '1 > 0' }] });

const turned = ([x, y]) => [`(${x}) * cos(hoek) - (${y}) * sin(hoek)`, `(${x}) * sin(hoek) + (${y}) * cos(hoek)`];
const line = ([x1, y1], [x2, y2], dx, dy) => {
  // dx and dy is the direction of the line, of length 1.
  const at = (x, y, s) => [`${x} ${s > 0 ? '-' : '+'} t / 2 * ${dy}`, `${y} ${s > 0 ? '+' : '-'} t / 2 * ${dx}`];
  return [at(x1, y1, -1), at(x2, y2, -1), at(x2, y2, 1), at(x1, y1, 1)];
};
const H = Math.SQRT1_2;

const square = {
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
  ring: (inset = '0') => [arc(`b / 2 - ${inset}`, 0, 355, 71), arc(`b / 2 - ${inset} - t`, 355, 0, 71)],
  all: arc('b / 2', 0, 355, 71),
  half: arc('b / 2', -135, 45, 36),
  quarters: [[['0', '0'], ...arc('b / 2', 0, 90, 18)], [['0', '0'], ...arc('b / 2', 180, 270, 18)]],
  corner: `${H.toFixed(6)} * (b / 2 - t / 2)`,
  dashes: Array.from({ length: 12 }, (_, i) => [...arc('b / 2', i * 30, i * 30 + 18, 4), ...arc('b / 2 - t', i * 30 + 18, i * 30, 4)]),
};

const FILLINGS = [
  ['leeg', ['omtrek', 'outline'], (s) => ink('omtrek', s.ring())],
  ['hartlijnen', ['hartlijnen', 'centre lines'], (s) => [ink('omtrek', s.ring()), ink('hartlijn-1', [line([`-b / 2 - u`, '0'], [`b / 2 + u`, '0'], 1, 0)]), ink('hartlijn-2', [line(['0', `-b / 2 - u`], ['0', `b / 2 + u`], 0, 1)])]],
  ['kruis', ['kruis', 'cross'], (s) => [ink('omtrek', s.ring()), ink('diagonaal-1', [line([`-(${s.corner})`, `-(${s.corner})`], [s.corner, s.corner], H.toFixed(6), H.toFixed(6))]), ink('diagonaal-2', [line([`-(${s.corner})`, s.corner], [s.corner, `-(${s.corner})`], H.toFixed(6), `(-${H.toFixed(6)})`)])]],
  ['gevuld', ['gevuld', 'filled'], (s) => ink('vulling', [s.all])],
  ['half', ['half gevuld', 'half filled'], (s) => [ink('omtrek', s.ring()), ink('vulling', [s.half])]],
  ['kwarten', ['kwarten gevuld', 'quarters filled'], (s) => [ink('omtrek', s.ring()), s.quarters.map((q, i) => ink(`kwart-${i + 1}`, [q]))]],
  ['stip', ['stip', 'dot'], (s) => [ink('omtrek', s.ring()), ink('stip', [arc(`b / 8`, 0, 350, 35)])]],
  ['dubbel', ['dubbele omtrek', 'double outline'], (s) => [ink('omtrek', s.ring()), ink('binnenomtrek', s.ring(`b / 7`))]],
  ['onderbroken', ['onderbroken omtrek', 'dashed outline'], (s) => s.dashes.map((d, i) => ink(`streep-${i + 1}`, [d]))],
  ['schoor', ['schoorpaal', 'raking pile'], (s) => [ink('omtrek', s.ring()), ink('pijl', [line(['0', '0'], [`b / 2 + la - 0.3 * b`, '0'], 1, 0)]), ink('pijlpunt', [[[`b / 2 + la - 0.35 * b`, `-0.12 * b`], [`b / 2 + la`, '0'], [`b / 2 + la - 0.35 * b`, `0.12 * b`]]])]],
];

const SHAPES = [
  ['vierkant', ['vierkant', 'square'], square, [180, 220, 250, 290, 320, 350, 380, 400, 420, 450, 500], (n) => `${n}x${n}`, (n) => `${n} x ${n}`],
  ['rond', ['rond', 'round'], round, [114, 168, 219, 273, 324, 356, 406, 457, 508, 610, 762, 1000, 1200, 1500], (n) => `d${n}`, (n) => `Ø${n}`],
];

// One component: the shape and the filling are choices, and every size of both shapes is a type.
const named = ([nl, en]) => T(nl, en);
const choice = (name, symbol, names, rows) => ({ name, symbol, kind: 'choice', unit: '1', role: 'type', choices: rows.map(([value]) => value), choiceNames: rows.map(([value, words]) => ({ value, names: named(words) })), names: T(...names) });
const SHAPE = choice('vorm', 'vorm', ['Vorm', 'Shape'], SHAPES);
const FILLING = choice('vulling', 'vulling', ['Vulling', 'Filling'], FILLINGS);
const SIZE = { ...B, name: 'b', names: T('Breedte of diameter', 'Width or diameter') };

const drawn = SHAPES.flatMap(([shape, , outline]) => FILLINGS.flatMap(([filling, , parts]) => [parts(outline)].flat(9).map((n) => ({
  ...n, id: `${shape}-${filling}-${n.id}`, when: `if(vorm == '${shape}', vulling == '${filling}', false)`,
  inputs: n.inputs.map((i) => (i.loops ? { ...i, loops: i.loops.map((l) => l.map(({ x, y }) => { const [a, b] = turned([x, y]); return { x: a, y: b }; })) } : i)),
}))));

export const FAMILIES = [make('paalsymbool', KIND, ['Paalsymbool', 'Pile symbol'], ['Teken voor een paal op het palenplan: vierkant of rond, met tien vullingen.', 'Sign for a pile on the piling plan: square or round, with ten fillings.'],
  [SHAPE, FILLING, { ...SIZE, role: 'type' }, LINE, OUT, ARROW, TURN], drawn.map(({ when, ...n }) => n),
  SHAPES.flatMap(([shape, words, , sizes, id, label]) => FILLINGS.flatMap(([filling, fill]) => sizes.map((n) => type(`Paalsymbool ${words[0]}, ${fill[0]}, ${label(n)}`, `Pile symbol ${words[1]}, ${fill[1]}, ${label(n)}`, { vorm: shape, vulling: filling, b: n }, [label(n), 'palenplan', 'pile symbol', fill[0], words[0]], `${shape}-${filling}-${id(n)}`)))),
  NOTE, undefined, { preview: 'vierkant-kwarten-290x290', constraints: drawn.map(({ id, when }) => ({ id: `toon-${id}`, kind: 'visible', node: id, when })) })];

export const CODES = {};
export const ENGLISH = [];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-pile-symbols.mjs')) writeFamilies(FAMILIES);
