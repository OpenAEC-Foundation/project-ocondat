// Makes cladding for roofs and facades: zinc with a standing seam, zinc with battens and caps,
// and timber boards that lap over each other.
// The section lies in y and z and repeats; the strips and boards run along x.
//   node tools/library/import-cladding.mjs
import { IFC, SFB, T, free, node, size, type, writeFamilies } from './import-library-parts.mjs';
import { READ, yes } from './import-cranes.mjs';
import { pose, on, rods } from './machines.mjs';

const ZINC = 'metaal-zink';
const no = (...a) => ({ ...yes(...a), default: { boolean: false } });
const whole = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
const computed = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'computed', names: T(nl, en) });
const flag = (name, nl, en) => ({ name, symbol: name, kind: 'boolean', unit: '1', role: 'fixed', names: T(nl, en) });
export const madeOf = (choices, role = 'fixed') => ({ name: 'material', kind: 'choice', unit: '1', role, choices, ifc: 'Material', ...(role === 'instance' ? { default: { text: choices[0] } } : {}), names: T('Materiaal', 'Material') });
/** A section at its own place, and the row it makes. */
export const row = (id, loop, values, material, more = {}) => {
  const made = node(id, 'row', { x0: 0, length: 'L', ...values }, { profile: `${id}-vorm`, ...(material === '=' ? {} : { material }), ...more });
  if (material === '=') made.inputs.push({ name: 'material', expression: 'material' });
  return [{ id: `${id}-vorm`, type: 'outline@1', inputs: [{ name: 'loops', loops: [loop.map(([x, y]) => ({ x: String(x), y: String(y) }))] }, { name: 'keep', expression: 'true' }] }, made];
};

/** The outline of sheet metal: a path of square bends through its middle, with half the thickness on both sides. */
function folded(path, t) {
  const way = path.slice(1).map(([, , d], i) => d ?? path[i + 1][2]);
  const side = (s) => path.map(([y, z], i) => {
    const turns = [way[i - 1], way[i]].filter(Boolean).map(([a, b]) => [-b, a]);
    const [ny, nz] = [0, 1].map((k) => Math.sign(turns.reduce((sum, n) => sum + n[k], 0)) * s);
    const off = (v, n) => (n ? `${v} ${n > 0 ? '+' : '-'} (${t}) / 2` : v);
    return [off(y, ny), off(z, nz)];
  });
  return [...side(-1), ...side(1).reverse()];
}
const [UP, DOWN, RIGHT, LEFT] = [[0, 1], [0, -1], [1, 0], [-1, 0]];

// --- Zinc with a standing seam --------------------------------------------------------------
// The left edge of a strip stands inside the folded right edge of the strip before it.
const p = '1.3 * t';
const TOP = 'hf - t / 2';
const strip = (double) => (double
  ? folded([[`3 * ${p}`, `${TOP} - ${p} - 12`], [`3 * ${p}`, `${TOP} - ${p}`, UP], [p, `${TOP} - ${p}`, LEFT], [p, 't / 2', DOWN], [`bw - ${p}`, 't / 2', RIGHT], [`bw - ${p}`, TOP, UP], [`bw + 4 * ${p}`, TOP, RIGHT], [`bw + 4 * ${p}`, `${TOP} - 2 * ${p} - 12`, DOWN], [`bw + 2 * ${p}`, `${TOP} - 2 * ${p} - 12`, LEFT], [`bw + 2 * ${p}`, `${TOP} - 3 * ${p}`, UP]], 't')
  : folded([[`${p} + 8`, `${TOP} - ${p}`], [p, `${TOP} - ${p}`, LEFT], [p, 't / 2', DOWN], [`bw - ${p}`, 't / 2', RIGHT], [`bw - ${p}`, TOP, UP], [`bw + 2 * ${p} + 8`, TOP, RIGHT], [`bw + 2 * ${p} + 8`, `${TOP} - 2 * ${p}`, DOWN], [`bw + 3 * ${p}`, `${TOP} - 2 * ${p}`, LEFT]], 't'));
const CLIP = 0.6;
const clips = 'max(1, round(L / sk))';
const clipped = { x0: `L / ${clips} / 2 - 25`, length: 50, countX: `if(klang, ${clips}, 0)`, stepX: `L / ${clips}` };
/** A structured mat between the zinc and the boarding, or nothing. */
const MAT = 'if(mat, 6, 0)';
const mat = (from, to, top, step) => row('mat', [[from, `${top} - 6`], [to, `${top} - 6`], [to, top], [from, top]], { count: 'if(mat, n, 0)', step }, 'plastic', { ifc: 'IfcBuildingElementPart' });
/** Boards under the zinc, square to the strips, so that the section runs along them. */
const boarding = (width, top, out = 0) => row('beschot', [[-out, `${top} - 23`], [`${width} + ${out}`, `${top} - 23`], [`${width} + ${out}`, top], [-out, top]], { count: 1, x0: 0, length: 'L / max(1, round(L / 105)) - 5', countX: 'if(beschot, max(1, round(L / 105)), 0)', stepX: 'L / max(1, round(L / 105))' }, 'hout-vuren', { grain: 'along', ifc: 'IfcPlate' });

const NEDZINK = (page, use) => ({ name: `NedZink, ${page[0]}`, url: `https://www.nedzink.com/nl/${page[1]}/`, consulted: READ, use });
const seam = {
  id: 'felsplaat-zink', name: ['Felsplaat, zink', 'Standing seam zinc'], folder: 'systemen', category: 'systems', lod: 350, material: ZINC, preview: 'dubbel-430',
  text: ['Zinken banen met een staande fels, voor dak en gevel; werkende breedte, felshoogte en aantal banen zijn vrij te kiezen.', 'Zinc strips with a standing seam, for roof and facade; the width, seam height and number of strips are free.'],
  classification: [IFC('IfcCovering'), SFB('47')],
  parameters: [
    { ...free('bw', 'b_w', 'Werkende breedte', 'Working width', 430, 150), maximum: 600 }, whole('n', 'n', 'Aantal banen', 'Number of strips', 3, 1, 20), { ...free('L', 'L', 'Lengte baan', 'Strip length', 1000, 200), maximum: 16000 }, { ...free('hf', 'h_f', 'Hoogte fels', 'Seam height', 25, 20), maximum: 50 },
    { ...free('t', 't', 'Dikte zink', 'Zinc thickness', 0.8, 0.6), maximum: 1.2 }, free('sk', 's_k', 'Afstand klangen', 'Clip spacing', 330, 100), yes('klang', 'klang', 'Klangen', 'Clips'), yes('mat', 'mat', 'Structuurmat', 'Structured mat'), yes('beschot', 'beschot', 'Dakbeschot', 'Boarding'),
    flag('dubbel', 'Dubbele fels', 'Double seam'), computed('bo', 'b_o', 'Ontwikkelde breedte', 'Developed width'),
  ],
  formulas: [{ parameter: 'bo', expression: 'bw + 2 * hf + 20' }],
  nodes: [
    row('baan', strip(true), { count: 'if(dubbel, n, 0)', step: 'bw' }, ZINC), row('baan-enkel', strip(false), { count: 'if(dubbel, 0, n)', step: 'bw' }, ZINC),
    row('klang', folded([[35, `0 - ${MAT} - ${CLIP / 2}`], [0, `0 - ${MAT} - ${CLIP / 2}`, LEFT], [0, `${TOP} - ${p}`, UP]], CLIP), { count: 'n', step: 'bw', ...clipped }, 'staal-rvs', { ifc: 'IfcMechanicalFastener' }),
    mat(1, 'bw - 1', 0, 'bw'), boarding('n * bw', `(0 - ${MAT} - ${CLIP})`),
  ].flat(),
  types: [330, 430, 530].flatMap((bw) => [
    type(`Dubbele fels ${bw}`, `Double seam ${bw}`, { bw, dubbel: true }, [`${bw}`, 'felsdak', 'felsplaat', 'staande fels', 'dubbele staande fels', `ontwikkelde breedte ${bw + 70}`], `dubbel-${bw}`),
    type(`Enkele fels ${bw}`, `Single seam ${bw}`, { bw, dubbel: false }, [`${bw}`, 'haakfels', 'hoekfels', 'felsgevel', 'enkele staande fels', `ontwikkelde breedte ${bw + 70}`], `enkel-${bw}`),
  ]),
  sources: [NEDZINK(['felssysteem voor daken', 'daken/felssysteem'], 'De baanbreedte, de felshoogte, de dikte en de klangen'), { name: 'RHEINZINK, felsdak', url: 'https://www.rheinzink.nl/producten/daksystemen/felsdak/', consulted: READ, use: 'De werkende breedte bij een ontwikkelde breedte van 500 mm en de kleinste dakhelling' }],
  note: 'Een enkele fels kan vanaf een helling van 25 graden, een dubbele vanaf 3 graden. Banen zijn meestal ten hoogste 10 m lang; bij een gevel 6 m. De klang is versimpeld: hij staat in de fels, maar is niet mee omgezet. De omslag van 12 mm en het dakbeschot van 23 x 100 mm zijn aangenomen.',
};

// --- Zinc with battens and caps -------------------------------------------------------------
// The narrow side of the batten lies on the boarding. A clip goes under it and hooks over both upstands;
// the edges of the cap hook under the ends of the clip.
const yc = '(bl / 2 + 0.7 * t)';
const yu = '(bl / 2 + 2.1 * t)';
const yd = '(bl / 2 + 3.5 * t)';
const pitch = 's';
const mirrored = (half) => [...half.map(([y, z, d]) => [`0 - (${y})`, z, d]).map(([y, z], i, all) => [y, z, i ? half[i][2] : undefined]), ...[...half].reverse().map(([y, z], i) => [y, z, i ? half.at(-i)[2].map((v, k) => (k ? -v : v)) : RIGHT])];
const batten = {
  id: 'roevenbekleding-zink', name: ['Roevenbekleding, zink', 'Batten roll zinc'], folder: 'systemen', category: 'systems', lod: 350, material: ZINC, preview: 'b500',
  text: ['Zinken banen tussen houten roeven, met klangen en roefkappen; breedte, aantal banen en roeflat zijn vrij te kiezen.', 'Zinc strips between timber battens, with clips and caps; the width, number of strips and batten are free.'],
  classification: [IFC('IfcCovering'), SFB('47')],
  parameters: [
    { ...free('bd', 'b_d', 'Breedte baan tussen de opstanden', 'Strip width between the upstands', 500, 200), maximum: 890 }, whole('n', 'n', 'Aantal banen', 'Number of strips', 2, 1, 20), { ...free('L', 'L', 'Lengte baan', 'Strip length', 1000, 200), maximum: 16000 },
    { ...free('t', 't', 'Dikte zink', 'Zinc thickness', 0.8, 0.6), maximum: 1.2 }, { ...free('bl', 'b_l', 'Breedte roeflat boven', 'Batten width at the top', 50, 40), maximum: 50 }, { ...free('bv', 'b_v', 'Breedte roeflat onder', 'Batten width at the bottom', 40, 30), maximum: 50 },
    { ...free('sk', 's_k', 'Afstand klangen', 'Clip spacing', 500, 100) }, yes('klang', 'klang', 'Klangen', 'Clips'), yes('mat', 'mat', 'Structuurmat', 'Structured mat'), yes('beschot', 'beschot', 'Dakbeschot', 'Boarding'), computed('s', 's', 'Hart-op-hartafstand roeven', 'Batten spacing'), computed('bo', 'b_o', 'Ontwikkelde breedte', 'Developed width'),
  ],
  formulas: [{ parameter: 's', expression: `bd + 2 * ${yu} + t` }, { parameter: 'bo', expression: `bd + 2 * (55 - ${MAT})` }],
  nodes: [
    row('baan', folded([[yu, 55], [yu, `${MAT} + t / 2`, DOWN], [`${pitch} - ${yu}`, `${MAT} + t / 2`, RIGHT], [`${pitch} - ${yu}`, 55, UP]], 't'), { count: 'n', step: pitch }, ZINC),
    row('roeflat', [['-bv / 2', 0], ['bv / 2', 0], ['bl / 2', 60], ['-bl / 2', 60]], { count: 'n + 1', step: pitch }, 'hout-vuren', { grain: 'across', ifc: 'IfcMember' }),
    row('roefkap', folded(mirrored([[`${yu} + 1.1 * t`, '60.5 + 1.5 * t - 25'], ['32.5 - t / 2', '60.5 + 1.5 * t - 25', LEFT], ['32.5 - t / 2', '60.5 + t / 2', UP]]), 't'), { count: 'n + 1', step: pitch }, ZINC),
    row('klang', folded([[`0 - ${yd}`, 38], [`0 - ${yd}`, '55 + 1.2 * t', UP], [`0 - ${yc}`, '55 + 1.2 * t', RIGHT], [`0 - ${yc}`, '0 - t / 2', DOWN], [yc, '0 - t / 2', RIGHT], [yc, '55 + 1.2 * t', UP], [yd, '55 + 1.2 * t', RIGHT], [yd, 38, DOWN]], 't'), { count: 'n + 1', step: pitch, ...clipped }, ZINC, { ifc: 'IfcMechanicalFastener' }),
    mat(`${yd} + 1`, `${pitch} - ${yd} - 1`, 6, pitch), boarding(`n * ${pitch}`, '(0 - t)', 50),
  ].flat(),
  types: [[500, 0.8], [600, 0.8], [700, 0.8], [800, 1], [890, 1]].map(([bd, t]) => type(`Roeven, baan ${bd}`, `Batten roll, strip ${bd}`, { bd, t }, [`${bd}`, 'roevendak', 'roef', 'roeven', 'roefdak'], `b${bd}`)),
  sources: [NEDZINK(['roevensysteem voor daken', 'daken/roevensysteem'], 'De baanbreedte, de opstand van 55 mm, de roeflat, de roefkap van 65 x 25 mm en de klangen')],
  note: 'De roeflat ligt met de smalle zijde op het dakbeschot. De bron geeft een breedte van 40 tot 50 mm en een hoogte van 60 mm; de verdeling over boven en onder is aangenomen. De opstand komt 55 mm boven het dakbeschot. Dikte 1,0 mm bij brede banen is een keuze: de windbelasting en de dakhoogte bepalen de dikte en het aantal klangen. Vanaf een helling van 3 graden, liever 7.',
};

// --- Timber cladding ------------------------------------------------------------------------
// The outside is y = 0 and the battens stand behind the boards; the boards lie along x and go up.
const BLACK = [0.035, 0.035, 0.038, 0.55];
const VERDOUW = (page, use) => ({ name: `Verdouw, ${page[0]}`, url: `https://www.verdouw.nu/${page[1]}`, consulted: READ, use });
const by = (article) => ({ manufacturer: 'Verdouw', article });
const N = whole('n', 'n', 'Aantal delen', 'Number of boards', 6, 1, 60);
const LB = { ...free('L', 'L', 'Lengte', 'Length', 1500, 200), maximum: 6100 };
const width = size('b', 'b', 'Breedte deel', 'Board width');
const step = size('bw', 'b_w', 'Werkende breedte', 'Working width');
const spaces = 'max(1, round((L - 45) / 600))';
/** Battens of 28 x 45 behind the boards, and a screw in every board on every batten. */
const behind = (d, z) => [
  row('regel', [[d, 0], [`${d} + 28`, 0], [`${d} + 28`, 'n * bw'], [d, 'n * bw']], { count: 1, length: 45, countX: `if(regels, ${spaces} + 1, 0)`, stepX: `(L - 45) / ${spaces}` }, 'hout-vuren-gewolmaniseerd', { grain: 'along', ifc: 'IfcMember' }),
  pose('schroefplaats', { dx: 22.5, dz: z, countX: `if(regels, ${spaces} + 1, 0)`, stepX: `(L - 45) / ${spaces}`, countZ: 'n', stepZ: 'bw' }),
  on('schroefplaats', rods('schroef', [[[0, 0.5, 0], [0, `${d} + 24`, 0]]], 4.5, 'staal-rvs', 8), rods('schroefkop', [[[0, 0, 0], [0, 3, 0]]], 9, 'staal-rvs', 12)),
].flat();
const board = (id, name, text, sources, note, parameters, nodes, types, preview, material) => ({
  id, name, text, folder: 'systemen', category: 'systems', lod: 350, preview, material, classification: [IFC('IfcCovering'), SFB('41.10')], parameters: [...parameters, N, LB, yes('regels', 'regels', 'Regelwerk en schroeven', 'Battens and screws')], nodes: nodes.flat(), types, sources, note,
});
const wood = (nl, en, values, material, aliases, id, article, colour) => ({ ...type(nl, en, { ...values, material }, aliases, id), ...(article ? { product: by(article) } : {}), ...(colour ? { colours: { deel: colour } } : {}) });
const [D1, D2, D] = [size('d1', 'd_1', 'Dikte dunne kant', 'Thickness thin edge'), size('d2', 'd_2', 'Dikte dikke kant', 'Thickness thick edge'), size('d', 'd', 'Dikte', 'Thickness')];
/** A tapering board: its thick lower edge has a rebate in which the thin edge of the board below fits. */
const taper = (grooves) => {
  const cut = (at) => [['d2', `b * ${at} - 5`], ['d2 - 3', `b * ${at} - 3`], ['d2 - 3', `b * ${at} + 3`], ['d2', `b * ${at} + 5`]];
  return [[0, 0], ['d2 - d1 - 0.5', 3], ['d2 - d1 - 0.5', 'b - bw + 2'], ['d2', 'b - bw + 2'], ...(grooves ? [0.35, 0.55, 0.75].flatMap(cut) : []), ['d2', 'b'], ['d2 - d1', 'b'], ['d2 - d1', 'bw']];
};
const RHOMBUS = 'd * tan(15)';

export const FAMILIES = [
  seam, batten,
  board('zweeds-rabat', ['Zweeds rabat', 'Swedish cladding'], ['Houten gevelbekleding van taps toelopende delen; de dikke onderkant valt met een sponning over het deel eronder.', 'Timber cladding of tapering boards; the thick lower edge laps with a rebate over the board below.'],
    [VERDOUW(['Zweeds rabat zwart', 'p/zweeds-rabat-zwart-ral9005-geim-fsc-14-28x-ca-195mm-l-540cm'], 'De maat, de werkende breedte en de afwerking van vuren'), { name: 'GAMMA, Zweeds rabatdeel douglas', url: 'https://www.gamma.nl/assortiment/zweeds-rabatdeel-douglas-hout-1-2-2-7-x-19-x-240-cm/p/B508322', consulted: READ, use: 'De maat van douglas' }, { name: 'Staatsbosbeheer, Hollands Hout lariks gevelbekleding, schaafmodellen', url: 'https://staatsbosbeheer.nl/-/media/12-zakendoen/hollands-hout/hollands-hout-lariks-gevelbekleding-schaafmodellen.pdf', consulted: READ, use: 'De maat van lariks' }],
    'Bij vuren is de werkende breedte ca. 175 mm. Bij douglas en lariks is een overlap van 20 mm aangenomen. De sponning is zo diep als de dunne kant; de groeven in de rug zijn een eigen vorm.',
    [D1, D2, width, step, madeOf(['hout-vuren', 'hout-douglas', 'hout-lariks'])],
    [row('deel', taper(true), { count: 'n', rise: 'bw' }, '=', { grain: 'across', ifc: 'IfcMember' }), behind('d2', 'b - bw + 18')], [
      wood('Vuren zwart 14/28 x 195', 'Spruce black 14/28 x 195', { d1: 14, d2: 28, b: 195, bw: 175 }, 'hout-vuren', ['14/28x195', 'zweeds zwart', 'potdekselwerk', 'rabatdeel'], 'vuren-14-28x195', 'Zweeds rabat zwart RAL9005 geïmpregneerd 14/28 x ca. 195 mm, lengte 540 cm', BLACK),
      wood('Douglas 12/27 x 190', 'Douglas fir 12/27 x 190', { d1: 12, d2: 27, b: 190, bw: 170 }, 'hout-douglas', ['12/27x190', 'potdekselwerk', 'rabatdeel'], 'douglas-12-27x190'),
      wood('Lariks 15/28 x 170', 'Larch 15/28 x 170', { d1: 15, d2: 28, b: 170, bw: 150 }, 'hout-lariks', ['15/28x170', 'potdekselwerk', 'rabatdeel'], 'lariks-15-28x170'),
    ], 'douglas-12-27x190', 'hout-douglas'),
  board('bevelsiding', ['Bevelsiding', 'Bevel siding'], ['Dunne, taps toelopende delen van red cedar met een sponning.', 'Thin tapering boards of red cedar with a rebate.'], [VERDOUW(['bevelsiding', 'gevelbekleding/houten/bevelsiding'], 'De maat en de houtsoort')],
    'De bron noemt een sponning zonder maat; een overlap van 20 mm is aangenomen.', [D1, D2, width, step, madeOf(['hout-red-cedar'])],
    [row('deel', taper(false), { count: 'n', rise: 'bw' }, '=', { grain: 'across', ifc: 'IfcMember' }), behind('d2', 'b - bw + 18')],
    [wood('Red cedar 6/18 x 176', 'Red cedar 6/18 x 176', { d1: 6, d2: 18, b: 176, bw: 156 }, 'hout-red-cedar', ['6/18x176', 'WRC', 'potdekselwerk'], 'red-cedar-6-18x176', 'Western Red Cedar bevelsiding 6/18 x 176 mm, lengte 365 cm')], 'red-cedar-6-18x176', 'hout-red-cedar'),
  board('rabatdeel', ['Rabatdeel en channelsiding', 'Shiplap and channel siding'], ['Houten delen die half over elkaar vallen, dicht op elkaar of met een open groef.', 'Timber boards that lap half over each other, closed or with an open channel.'],
    [VERDOUW(['rabatdelen', 'gevelbekleding/houten/rabatdelen'], 'De maat van het halfhouts rabat'), VERDOUW(['channelsiding', 'gevelbekleding/houten/channelsiding'], 'De maten en houtsoorten van channelsiding')],
    'Het halfhouts rabat staat in de bron als 19 x 130 mm en als 18 x 145 mm; hier is dat gelezen als 145 mm breed en 130 mm werkend. Bij het hardhout is 126 mm als werkende breedte gelezen, met een groef van 4 mm. De halfhoutse lip is half zo dik als het deel.',
    [D, width, step, { ...size('vg', 'v_g', 'Groef', 'Channel'), minimum: 0 }, madeOf(['hout-vuren', 'hout-vuren-gewolmaniseerd', 'hout-loof'])],
    [row('deel', [[0, 2], [2, 0], ['d / 2 - 0.5', 0], ['d / 2 - 0.5', 'b - bw + 2'], ['d', 'b - bw + 2'], ['d', 'b'], ['d / 2', 'b'], ['d / 2', 'bw - vg'], [2, 'bw - vg'], [0, 'bw - vg - 2']], { count: 'n', rise: 'bw' }, '=', { grain: 'across', ifc: 'IfcMember' }), behind('d', 'b - bw + 18')], [
      wood('Halfhouts rabat, vuren 18 x 145', 'Shiplap, spruce 18 x 145', { d: 18, b: 145, bw: 130, vg: 0 }, 'hout-vuren-gewolmaniseerd', ['19x130', '22x150', '18x145', 'halfhouts', 'hh'], 'halfhout-18x145', 'Vuren rabat halfhouts 22 x 150 mm (19 x 130 mm) gewolmaniseerd, lengte 420 cm'),
      wood('Channelsiding, thermisch vuren 18 x 140', 'Channel siding, heat-treated spruce 18 x 140', { d: 18, b: 140, bw: 129, vg: 4 }, 'hout-vuren', ['18x140', '18x139', 'platowood', 'thermisch gemodificeerd'], 'channel-vuren-18x140', 'Platowood Vuren P01 channelsiding 18 x 140 mm, lengte 360, 400, 420, 450 en 480 cm', [0.42, 0.27, 0.16, 0.7]),
      wood('Channelsiding, hardhout 20 x 139', 'Channel siding, hardwood 20 x 139', { d: 20, b: 139, bw: 126, vg: 4 }, 'hout-loof', ['20x139', '20x126'], 'channel-hardhout-20x139', 'Hardhout channelsiding 20 x 139 mm (20 x 126), lengte 215, 245, 305, 365, 425 en 515 cm'),
    ], 'channel-vuren-18x140', 'hout-vuren'),
  board('rhombusdeel', ['Rhombusdeel', 'Rhombus board'], ['Houten delen met schuine kanten en een open voeg.', 'Timber boards with slanting edges and an open joint.'], [VERDOUW(['rhombus', 'gevelbekleding/houten/rhombus'], 'De maten en de houtsoorten')],
    'De hoek van 15 graden en de open voeg van 6 mm zijn aangenomen. De houtsoort is te kiezen.', [D, width, { ...step, role: 'computed', minimum: undefined }, free('v', 'v', 'Open voeg', 'Open joint', 6, 3), madeOf(['hout-lariks', 'hout-red-cedar', 'hout-bangkirai'], 'instance')],
    [row('deel', [[0, 0], ['d', RHOMBUS], ['d', `b`], [0, `b - ${RHOMBUS}`]], { count: 'n', rise: 'bw' }, '=', { grain: 'across', ifc: 'IfcMember' }), behind('d', 'b / 2')],
    [[18, 68], [18, 90], [28, 68], [28, 90], [28, 128]].map(([d, b]) => ({ ...type(`Rhombus ${d} x ${b}`, `Rhombus ${d} x ${b}`, { d, b }, [`${d}x${b}`, 'rombus', 'open gevel'], `${d}x${b}`), product: by(`Rhombusprofiel ${d} x ${b} mm, lengte 245 tot 550 cm`) })), '28x68', 'hout-lariks'),
].map((f) => (f.id === 'rhombusdeel' ? { ...f, formulas: [{ parameter: 'bw', expression: `b - ${RHOMBUS} + v` }] } : f));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-cladding.mjs')) writeFamilies(FAMILIES);
