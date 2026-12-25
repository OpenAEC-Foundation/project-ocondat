// Makes the load-bearing thermal breaks Isokorf of Schöck for concrete to concrete: the cantilever types
// T K and XT K, the supported type XT Q and the continuous type XT D. The bars, pressure elements,
// lengths and heights come from the technical information of the maker; the drawing is ours.
//   node tools/library/import-schoeck.mjs
// x runs along the joint, the balcony is at -y, the floor at +y and z = 0 is the underside.
import { T, cut, node, size, square } from './climate.mjs';
import { row } from './import-cladding.mjs';
import { READ, yes } from './import-cranes.mjs';
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';

const [EPS, BAR, HTE, BOARD] = ['isolatie-eps', 'betonstaal', 'beton', 'mortel-cement'];
const DOC = 'https://www.schoeck.com/downloadfile/';
const USE = 'De staven, drukelementen, lengten en hoogten';
const T80 = { name: 'Schöck, Technische Informatie Isokorf T type K-E, K-T, 2024.1', url: `${DOC}14487/`, consulted: READ, use: USE };
const XT120 = { name: 'Schöck, Technische Informatie Isokorf met 120 mm isolatie, maart 2020', url: `${DOC}14508/`, consulted: READ, use: USE };

const whole = (name, symbol, nl, en) => ({ name, symbol, kind: 'integer', unit: '1', role: 'fixed', minimum: 1, names: T(nl, en) });
const height = (value, minimum, maximum) => size('h', 'H', 'Hoogte', 'Height', { role: 'instance', default: { number: value }, minimum, maximum });
const LEAST = size('h1', 'H_min', 'Kleinste hoogte', 'Smallest height');
const COVER = size('cv', 'CV', 'Betondekking boven', 'Concrete cover at the top', { role: 'instance', default: { number: 35 }, minimum: 30, maximum: 50 });
const FIRE = yes('brand', 'REI', 'Brandwerende platen (REI 120)', 'Fire boards (REI 120)');
const BASE = [size('b', 'b', 'Dikte isolatie', 'Insulation thickness'), size('l', 'L', 'Lengte element', 'Element length')];
const TENSION = [whole('nt', 'n_t', 'Aantal bovenstaven', 'Number of top bars'), size('dt', 'd_t', 'Diameter bovenstaaf', 'Top bar diameter')];
const SHEAR = [whole('nd', 'n_d', 'Aantal dwarskrachtstaven', 'Number of shear bars'), size('dd', 'd_d', 'Diameter dwarskrachtstaaf', 'Shear bar diameter')];
const OUT = size('lt', 'l_t', 'Staaflengte per kant', 'Bar length on each side');
const PRESS = whole('np', 'n_p', 'Aantal drukelementen', 'Number of pressure elements');

/** Bars along y, spread evenly over the element and moved sideways by `shift` so that crossing bars stay apart. */
const spread = (id, n, path, d, { r = 0, shift = 0 } = {}) => node(id, 'bar', { path, d, di: 0, r, y: `l / (2 * ${n}) - l / 2 + ${shift}`, count: n, step: `l / ${n}` }, { material: BAR, axis: 'y' });
const BESIDE = '(dt + dd) / 2 + 2';
const CORE = ['if(brand, 10, 0)', 'h - if(brand, 10, 0)'];
const slab = (id, zs, material, countX = 1) => row(id, square(['-b / 2', 'b / 2'], zs), { count: 1, x0: '-l / 2', length: 'l', countX, stepX: 'l' }, material);
const BODY = [slab('isolatie', CORE, EPS), slab('brandplaat-onder', [0, 10], BOARD, 'if(brand, 1, 0)'), slab('brandplaat-boven', ['h - 10', 'h'], BOARD, 'if(brand, 1, 0)')];
const press = (z0, z1) => row('drukelement', square(['-b / 2 - 5', 'b / 2 + 5'], [z0, z1]), { count: 1, x0: 'l / (4 * np) - l / 2 - 15', length: 30, countX: 'np', stepX: 'l / np' }, HTE);

/** The bars as they show in the section across the joint: a straight one, and one that passes from z0 to z1 through the insulation. */
const straight = (id, z) => cut(id, square(['-lt - b / 2', 'lt + b / 2'], [`${z} - dt / 2`, `${z} + dt / 2`]), BAR);
const passing = (id, z0, z1, end = 'lt + b / 2') => {
  const rise = `((${z1}) - (${z0}))`;
  const k = `(dd / 2 * (sqrt(${rise} * ${rise} + b * b) - b) / ${rise})`;
  const [low, high] = [z0, z1].map((z) => (s) => `${z} ${s} dd / 2`);
  return cut(id, [[`-(${end})`, low('-')], [`${k} - b / 2`, low('-')], [`b / 2 + ${k}`, high('-')], [end, high('-')], [end, high('+')], [`b / 2 - ${k}`, high('+')], [`-b / 2 - ${k}`, low('+')], [`-(${end})`, low('+')]], BAR);
};

const TOP = 'h - cv - dt / 2';
/** The bar comes from the balcony at the top, turns down in front of the insulation and rises through it into the floor. */
const HANGING = [['-lt - b / 2', TOP], ['-b / 2 - 20', TOP], ['-b / 2 - 20', 30], [`b / 2 + 45`, TOP], ['lt + b / 2', TOP]];
/** Its section below the top bar: down in front of the insulation and up through it. */
const vee = (() => {
  const [under, left, right, foot] = ['(h - cv - dt)', '(-b / 2 - 20)', '(b / 2 + 45)', '30'];
  const s = `((${under} - ${foot}) / (${right} - ${left}))`;
  const w = `(dd * sqrt(1 + 1 / (${s} * ${s})) / 2)`;
  return cut('dwarskrachtstaaf', [[`${left} - dd / 2`, under], [`${left} - dd / 2`, `${foot} - dd / 2`], [`${right} + ${w} - (${under} - ${foot} + dd / 2) / ${s}`, `${foot} - dd / 2`], [`${right} + ${w}`, under], [`${right} - ${w}`, under], [`${left} + dd / 2`, `${under} - ${s} * (${right} - ${w} - ${left} - dd / 2)`], [`${left} + dd / 2`, under]], BAR);
})();
const cantilever = [...BODY, spread('trekstaaf', 'nt', [['-lt - b / 2', TOP], ['lt + b / 2', TOP]], 'dt'), spread('dwarskrachtstaaf', 'nd', HANGING, 'dd', { r: 'dd', shift: BESIDE }), press(20, 60), vee, straight('trekstaaf', TOP)];
const HIGH = 'h - cv - dd / 2';
const LOW = 'h - cv - hq + dd / 2';
const supported = [...BODY, spread('dwarskrachtstaaf', 'nd', [['-lt - b / 2', LOW], ['-b / 2', LOW], ['b / 2', HIGH], ['lt + b / 2', HIGH]], 'dd', { r: 'dd' }), press('h - cv - hq / 2 - 20', 'h - cv - hq / 2 + 20'), passing('dwarskrachtstaaf', LOW, HIGH)];
const [UP, DOWN] = ['h - cv - dt - 2 - dd / 2', '30 + dt + 2 + dd / 2'];
const continuous = [...BODY,
  spread('bovenstaaf', 'nt', [['-lt - b / 2', TOP], ['lt + b / 2', TOP]], 'dt'), spread('onderstaaf', 'nt', [['-lt - b / 2', '30 + dt / 2'], ['lt + b / 2', '30 + dt / 2']], 'dt'),
  spread('dwarskrachtstaaf-op', 'nd', [['-lt - b / 2 + 50', DOWN], ['-b / 2', DOWN], ['b / 2', UP], ['lt + b / 2 - 50', UP]], 'dd', { r: 'dd', shift: BESIDE }),
  spread('dwarskrachtstaaf-neer', 'nd', [['-lt - b / 2 + 50', UP], ['-b / 2', UP], ['b / 2', DOWN], ['lt + b / 2 - 50', DOWN]], 'dd', { r: 'dd', shift: `0 - (${BESIDE})` }),
  passing('dwarskrachtstaaf-op', DOWN, UP, 'lt + b / 2 - 50'), passing('dwarskrachtstaaf-neer', UP, DOWN, 'lt + b / 2 - 50'), straight('bovenstaaf', TOP), straight('onderstaaf', '30 + dt / 2'),
];

const WORDS = ['Isokorf', 'koudebrugonderbreking', 'balkonanker', 'thermische onderbreking', 'balkonaansluiting'];
const one = (article, values, words = []) => ({ ...type(`Schöck Isokorf ${article}`, `Schöck Isokorf ${article}`, values, [article, `Isokorf ${article}`, ...words, ...WORDS], article.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')), product: { manufacturer: 'Schöck', article: `Isokorf ${article}` } });
const make = (id, name, text, parameters, nodes, types, source, note, more = {}) => ({
  id: `schoeck-isokorf-${id}`, name: [`Schöck Isokorf ${name}`, `Schöck Isokorf ${name}`], text, folder: '24-wapening', category: 'reinforcement', material: BAR, lod: 350,
  classification: [IFC('IfcElementAssembly'), NLSFB('Hangt af van de plaats van de aansluiting in het gebouw.')], parameters, nodes: nodes.flat(9), types, preview: types[0].id, sources: [source], note: `${note} ${DRAWN}`, ...more,
});
const DRAWN = 'De drukelementen (30 x 40 mm), de buigstralen, de brandwerende platen van 10 mm en de precieze plaats van de staven zijn aangenomen. De constructeur kiest het type met de tabellen van de fabrikant.';

const TK = [['K-T-M1', 4, 8, 4, 6, 4, 585], ['K-E-M2', 8, 8, 8, 6, 8, 585], ['K-T-M3', 12, 8, 6, 6, 8, 585], ['K-E-M4', 8, 10, 8, 8, 8, 595], ['K-T-M5', 16, 8, 8, 6, 10, 585], ['K-E-M6', 8, 12, 8, 8, 12, 725], ['K-T-M7', 10, 12, 8, 8, 16, 725], ['K-E-M8', 8, 14, 8, 8, 16, 750], ['K-T-M9', 12, 12, 8, 8, 18, 725], ['K-T-M10', 14, 12, 10, 8, 18, 725]];
const XTK = [['K-E-M2', 8, 8, 8, 8, 8, 502], ['K-E-M4', 8, 10, 8, 8, 8, 575], ['K-E-M6', 8, 12, 8, 8, 12, 725], ['K-E-M8', 8, 14, 8, 8, 16, 750]];
const hanging = (series, b) => ([name, nt, dt, nd, dd, np, lt]) => one(`${series} ${name}`, { b, l: 1000, nt, dt, nd, dd, np, lt }, [`${nt}Ø${dt}`, `${b} mm`]);
const XTQ = [['V2', 6, 4, 95, 160, 342], ['V3', 8, 4, 102, 160, 451], ['V4', 10, 8, 112, 170, 555], ['V5', 12, 8, 122, 180, 714], ['V6', 14, 8, 131, 190, 741]];
const XTD = [[2, 5], [3, 7], [4, 10], [5, 12]].flatMap(([m, nt]) => [[1, 6, 160], [2, 8, 170], [3, 10, 180]].map(([v, dd, h1]) => one(`XT D-MM${m}-VV${v}`, { b: 120, l: 1000, nt, dt: 12, nd: 6, dd, h1, lt: 635 }, [`${nt}Ø12`, 'doorgaande vloer'])));

const CANTILEVER = [...BASE, height(200, 160, 250), COVER, FIRE, ...TENSION, ...SHEAR, PRESS, OUT];
export const FAMILIES = [
  make('t-k', 'T type K', ['Isolatie van 80 mm met doorgaande wapening voor een uitkragend balkon van beton aan een betonnen vloer.', 'Insulation of 80 mm with continuous reinforcement for a cantilevered concrete balcony on a concrete floor.'], CANTILEVER, cantilever, TK.map(hanging('T', 80)), T80, 'Aantallen per element van 1000 mm; er zijn ook elementen van 500 mm en bij K-E van 250 mm. Betondekking CV30, CV35 of CV50, bij CV50 een hoogte vanaf 180 mm. De speciale beugels vanaf M6 zijn niet getekend.', { preview: 't-k-e-m4' }),
  make('xt-k', 'XT type K', ['Isolatie van 120 mm met doorgaande wapening voor een uitkragend balkon van beton aan een betonnen vloer.', 'Insulation of 120 mm with continuous reinforcement for a cantilevered concrete balcony on a concrete floor.'], CANTILEVER, cantilever, XTK.map(hanging('XT', 120)), XT120, 'Aantallen per element van 1000 mm; er zijn ook elementen van 250 en 500 mm. Betondekking CV35 of CV50. De speciale beugels vanaf M6 zijn niet getekend.', { preview: 'xt-k-e-m4' }),
  make('xt-q', 'XT type Q', ['Isolatie van 120 mm met staven die alleen dwarskracht overbrengen, voor een ondersteund balkon.', 'Insulation of 120 mm with bars that carry shear only, for a supported balcony.'], [...BASE, height(200, 160, 250), LEAST, COVER, FIRE, ...SHEAR, size('hq', 'h_q', 'Hoogte dwarskrachtstaaf', 'Shear bar height'), PRESS, OUT], supported,
    XTQ.map(([v, dd, np, hq, h1, lt]) => one(`XT Q-E-${v}`, { b: 120, l: 1000, nd: 8, dd, hq, np, h1, lt }, [`8Ø${dd}`, 'ondersteund balkon'])), XT120, 'Aantallen per element van 1000 mm; er zijn ook elementen van 250 en 500 mm. De hoogte loopt van de kleinste hoogte bij het type tot 250 mm.'),
  make('xt-d', 'XT type D', ['Isolatie van 120 mm met boven- en onderstaven, voor een vloer die van binnen naar buiten doorloopt.', 'Insulation of 120 mm with top and bottom bars, for a floor that runs on from inside to outside.'], [...BASE, height(200, 160, 280), LEAST, COVER, FIRE, ...TENSION, ...SHEAR, OUT], continuous, XTD, XT120,
    'Aantallen per element van 1000 mm; het onderste aantal staven is gelijk aan het bovenste en de dwarskrachtstaven zitten er twee keer in, kruislings. De hoogte loopt van de kleinste hoogte bij het type tot 280 mm. Er zijn ook elementen van 500 mm.'),
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-schoeck.mjs')) writeFamilies(FAMILIES);
