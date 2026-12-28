// Makes the building products of Storax: hatches for floors and roofs, ladders and folding stairs,
// railings, entrance mats and facade cladding. Sizes and weights come from the product pages, the
// shapes are simplified and drawn by ourselves, some of them after the drawings of the maker.
//   node tools/library/import-storax-building.mjs
// A hatch: the opening is l along x and b along y, its middle at 0, and the finished floor is z = 0.
import { IFC, SFB, writeFamilies } from './import-library-parts.mjs';
import { ALU, DARK, GREY, LIGHT, SHEET, T, WHITE, box, flag, free, many, mass, no, on, pose, row, size, slope, tidy, wide } from './climate.mjs';
import { FAMILIES as ENVELOPE } from './import-envelope.mjs';
import { FAMILIES as CLIMBS } from './import-renew-stairs-roofs.mjs';
import { FAMILIES as STAIRS } from './import-stairs.mjs';
import { rods } from './machines.mjs';
import { facing, sideways, upright } from './shapes.mjs';
import { DATA, DRAWN, along, from, item, make, moved, nl, only, shapeOf, slug } from './storax-kit.mjs';

const STAINLESS = 'staal-rvs';
const SATIN = [0.72, 0.74, 0.75, 0.7];
const RUBBER = [0.08, 0.08, 0.085, 0.1];
const CONCRETE = [0.62, 0.61, 0.58, 0.1];
const PANE = [0.62, 0.76, 0.8, 0.95];
const FOAM = [0.86, 0.79, 0.55, 0.05];
const TEXT = { kg: ['Gewicht volgens de productpagina', 'Weight from the product page'] };
/** A frame of four bars round the opening; the corners overlap nowhere. */
const rim = (id, [li, bi], [lo, bo], [z0, z1], material) => [
  ...[-1, 1].map((s, i) => box(`${id}-langs-${i + 1}`, [`-(${lo}) / 2`, `(${lo}) / 2`], s < 0 ? [`-(${bo}) / 2`, `-(${bi}) / 2`] : [`(${bi}) / 2`, `(${bo}) / 2`], [z0, z1], material)),
  ...[-1, 1].map((s, i) => box(`${id}-dwars-${i + 1}`, s < 0 ? [`-(${lo}) / 2`, `-(${li}) / 2`] : [`(${li}) / 2`, `(${lo}) / 2`], [`-(${bi}) / 2`, `(${bi}) / 2`], [z0, z1], material)),
];

// --- Floor hatches ------------------------------------------------------------------------------
// The short code of the maker names the inner size in decimetres.
const INNER = { 22: [200, 200], 33: [300, 300], 44: [400, 400], 45: [450, 450], 55: [500, 500], 64: [600, 400], 66: [600, 600], 77: [700, 700], 86: [800, 600], 88: [800, 800], 106: [1000, 600], 108: [1000, 800], 110: [1000, 1000] };
const L = size('l', 'l', 'Lengte opening', 'Opening length');
const B = size('b', 'b', 'Breedte opening', 'Opening width');
const LO = size('lo', 'l_o', 'Buitenmaat lengte', 'Outer length');
const BO = size('bo', 'b_o', 'Buitenmaat breedte', 'Outer width');
const HI = size('hi', 'h', 'Inbouwhoogte', 'Depth in the floor');
/** Rows "code weight" and, where the outer size differs per hatch, "code LxB weight". */
const rows = (text) => text.split(',').map((r) => r.trim().split(' ')).map(([code, a, c]) => ({ code, inner: INNER[code], outer: c && a.split('x').map(Number), m: Number(c ?? a) }));
const HATCH = ['vloerluik', 'kelderluik', 'putdeksel'];
const hatches = (serie, text, { off, hi, more = {}, words = [] }) => rows(text).map(({ code, inner: [l, b], outer, m }) => {
  const [lo, bo] = outer ?? (Array.isArray(off) ? [l + off[0], b + off[1]] : [l + off, b + off]);
  return item(`Vloerluik ${serie} ${l} x ${b}`, { l, b, lo, bo, hi, m, ...more }, [`${serie}-${code}`, `${l}x${b}`, serie, ...words, ...HATCH], slug(`${serie}-${code}`), `Floor hatch ${serie} ${l} x ${b}`, { article: `${serie}-${code}` });
});
const JOINT = 4;
const LID = [`lo - 2 * (tr + ${JOINT})`, `bo - 2 * (tr + ${JOINT})`];
const half = (e, d = 0) => [`-(${e}) / 2${d ? ` + ${d}` : ''}`, `(${e}) / 2${d ? ` - ${d}` : ''}`];
/** The frame in the floor: an angle that carries the lid on a rubber strip, with lugs in the concrete. */
const kerb = (material) => [
  rim('raam', ['lo - 2 * tr', 'bo - 2 * tr'], ['lo', 'bo'], ['-hi', 0], material), rim('oplegging', ['l', 'b'], ['lo - 2 * tr', 'bo - 2 * tr'], ['-hi', '-hi + tr'], material),
  rim('rubber', ['l + 20', 'b + 20'], ['l + 40', 'b + 40'], ['-hi + tr', '-hi + tr + 4'], 'epdm'),
  [-1, 1].flatMap((s, i) => [box(`anker-${2 * i + 1}`, ['-20', '20'], s < 0 ? ['-bo / 2 - 60', '-bo / 2'] : ['bo / 2', 'bo / 2 + 60'], ['-hi + 12', '-hi + 16'], material), box(`anker-${2 * i + 2}`, s < 0 ? ['-lo / 2 - 60', '-lo / 2'] : ['lo / 2', 'lo / 2 + 60'], [-20, 20], ['-hi + 12', '-hi + 16'], material)]),
];
/** A tray to be filled with concrete, tiles or screed; the corner sockets take the lifting keys. */
const tray = (material, [x0, x1] = half(LID[0]), z = '0') => [
  box('bak-bodem', [x0, x1], half(LID[1]), ['-hi + tr + 4', '-hi + 2 * tr + 4'], material),
  [-1, 1].map((s, i) => box(`bak-langs-${i + 1}`, [x0, x1], s < 0 ? [`-(${LID[1]}) / 2`, `-(${LID[1]}) / 2 + tr`] : [`(${LID[1]}) / 2 - tr`, `(${LID[1]}) / 2`], ['-hi + 2 * tr + 4', z], material)),
  box('bak-dwars-1', [x0, `${x0} + tr`], half(LID[1], 'tr'), ['-hi + 2 * tr + 4', z], material), box('bak-dwars-2', [`${x1} - tr`, x1], half(LID[1], 'tr'), ['-hi + 2 * tr + 4', z], material),
  box('vulling', [`${x0} + tr`, `${x1} - tr`], half(LID[1], 'tr'), ['-hi + 2 * tr + 4', '-1'], 'beton'),
  [[-1, -1], [1, 1]].map(([sx, sy], i) => rods(`sleutelgat-${i + 1}`, [[[sx < 0 ? `${x0} + 45` : `${x1} - 45`, `${sy} * ((${LID[1]}) / 2 - 45)`, -8], [sx < 0 ? `${x0} + 45` : `${x1} - 45`, `${sy} * ((${LID[1]}) / 2 - 45)`, 0]]], 34, STAINLESS, 20)),
];
const TR = size('tr', 't_r', 'Dikte raam', 'Frame thickness');
const FLOOR = [L, B, LO, BO, HI, TR, mass];
const PAGE_FLOOR = [from('vloerluiken/', 'De maten en het gewicht')];
const COLOURS = { rubber: RUBBER, vulling: CONCRETE, sleutelgat: DARK, anker: LIGHT };
const REST = 'De maat in de naam is de vrije opening. De ankers, de sleutelgaten en de dikte van het raam zijn aangenomen. Het gewicht is dat van het lege luik.';
const FLOORS = [
  make('vloerluik-staal', ['Storax vloerluik van verzinkt staal', 'Storax galvanised steel floor hatch'], ['Luik met een stalen bak die met beton of de vloerafwerking wordt gevuld, zodat alleen een dunne rand zichtbaar blijft.', 'Hatch with a steel tray that is filled with concrete or the floor finish, so that only a thin edge shows.'], 'floor', {
    material: SHEET, parameters: FLOOR, nodes: [kerb('staal-thermisch-verzinkt'), tray('staal-thermisch-verzinkt')],
    types: [
      ...hatches('BV', '33 10, 45 16, 55 17, 64 17, 66 21, 86 27, 88 31, 106 31, 108 37, 110 42', { off: 135, hi: 75, more: { tr: 4 }, words: ['125 kN'] }), ...hatches('BV-THERMO', '55 19, 66 23, 86 29, 88 33, 106 33, 110 45', { off: 135, hi: 75, more: { tr: 4 }, words: ['Rc 4,0', 'geïsoleerd'] }),
      ...hatches('BV-FL', '44 15, 55 17, 64 17, 66 21, 86 27, 88 31, 106 31', { off: 130, hi: 50, more: { tr: 4 }, words: ['15 kN', 'laag'] }), ...hatches('BV-F90', '33 13, 45 21, 55 23, 64 23, 66 30, 86 38, 88 45, 106 45, 108 54, 110 63', { off: 135, hi: 75, more: { tr: 4 }, words: ['brandwerend', '120 minuten'] }),
      ...hatches('BVH-Maxi', '55 24, 66 28, 88 40, 110 52', { off: 152, hi: 125, more: { tr: 4 }, words: ['hoge bak'] }), ...hatches('BVS-250', '55 27, 66 31, 88 52, 106 52, 110 78', { off: 135, hi: 75, more: { tr: 6 }, words: ['250 kN'] }),
      ...hatches('BVS-400', '55 635x715 55, 66 815x735 62, 88 1015x935 103, 106 1135x815 145, 110 1215x1135 175', { hi: 180, more: { tr: 8 }, words: ['400 kN'] }),
    ], preview: 'bv-66', colours: COLOURS, sources: PAGE_FLOOR, note: `Vul de bak met beton van minstens C35/45. De buitenmaat van BV-F90 en BVS-250 is overgenomen van BV. ${REST}`,
  }),
  make('vloerluik-rvs', ['Storax vloerluik van roestvast staal', 'Storax stainless steel floor hatch'], ['Luik met een roestvast stalen bak voor beton of vloerafwerking, voor natte en schone ruimten.', 'Hatch with a stainless steel tray for concrete or floor finish, for wet and clean rooms.'], 'floor', {
    material: STAINLESS, parameters: FLOOR, nodes: [kerb(STAINLESS), tray(STAINLESS)], types: hatches('BVE', '33 9, 44 13, 55 17, 64 16, 66 20, 86 24, 88 30, 106 30, 108 36, 110 40', { off: 135, hi: 75, more: { tr: 3 }, words: ['125 kN', 'rvs'] }), preview: 'bve-66', colours: COLOURS, sources: PAGE_FLOOR, note: `De buitenmaat is overgenomen van BV. ${REST}`,
  }),
  make('vloerluik-aluminium', ['Storax vloerluik van aluminium', 'Storax aluminium floor hatch'], ['Licht luik met een aluminium bak die met tegels, dekvloer of beton wordt gevuld.', 'Light hatch with an aluminium tray that is filled with tiles, screed or concrete.'], 'floor', {
    parameters: FLOOR, nodes: [kerb(ALU), tray(ALU)],
    types: [
      ...hatches('BVA', '33 5, 45 8, 55 9, 64 9, 66 10, 86 12, 88 15, 106 15, 108 21, 110 23', { off: 120, hi: 76.5, more: { tr: 4 }, words: ['125 kN'] }), ...hatches('BVA-SL', '22 2, 33 3, 44 4, 45 5, 55 6, 64 6, 66 7, 77 9, 86 9, 88 10, 106 10, 108 12, 110 14', { off: 90, hi: 50, more: { tr: 3 }, words: ['15 kN', 'laag'] }),
      ...hatches('CLA', '22 3, 33 5, 44 7, 55 9, 64 9, 66 10, 86 12, 88 15, 106 15', { off: 120, hi: 76.5, more: { tr: 4 }, words: ['15 kN'] }),
    ], preview: 'bva-66', colours: { ...COLOURS, raam: SATIN, bak: SATIN }, sources: PAGE_FLOOR, note: `De breedten van BVA-RA met goot zijn niet opgenomen. ${REST}`,
  }),
  make('vloerluik-traanplaat', ['Storax vloerluik met traanplaat', 'Storax tread plate floor hatch'], ['Luik van traanplaat in een raam, voor een put of kelder in een werkruimte.', 'Hatch of tread plate in a frame, for a pit or cellar in a work space.'], 'floor', {
    material: SHEET, parameters: [...FLOOR, size('tp', 't_p', 'Dikte plaat', 'Plate thickness'), many('nr', 'n_r', 'Aantal verstijvers', 'Number of stiffeners')], formulas: [{ parameter: 'nr', expression: 'max(1, round(l / 300))' }],
    nodes: [kerb(SHEET), box('traanplaat', half(LID[0]), half(LID[1]), ['-tp', 0], SHEET),
      pose('noppen', { countX: `round((${LID[0]} - 40) / 40)`, stepX: 40, countY: `round((${LID[1]} - 40) / 40)`, stepY: 40, dx: `-(round((${LID[0]} - 40) / 40) - 1) * 20`, dy: `-(round((${LID[1]} - 40) / 40) - 1) * 20` }), on('noppen', upright('nop-a', [[[-14, -1], [-10, -3], [-6, -1], [-6, 1], [-10, 3], [-14, 1]]], 0, 1.5, SHEET), upright('nop-b', [[[9, -4], [11, -4], [13, 0], [11, 4], [9, 4], [7, 0]]], 0, 1.5, SHEET)),
      pose('verstijvers', { countX: 'nr', stepX: 'l / nr', dx: '-(nr - 1) * l / nr / 2' }), on('verstijvers', box('verstijver', [-3, 3], ['-b / 2 + 5', 'b / 2 - 5'], ['-hi + tr + 6', '-tp'], SHEET)), rim('stootrand', ['l + 14', 'b + 14'], ['l + 20', 'b + 20'], ['-hi + tr + 4', '-tp'], SHEET),
      [[-1, -1], [1, 1]].map(([sx, sy], i) => rods(`sleutelgat-${i + 1}`, [[[`${sx} * ((${LID[0]}) / 2 - 45)`, `${sy} * ((${LID[1]}) / 2 - 45)`, 0], [`${sx} * ((${LID[0]}) / 2 - 45)`, `${sy} * ((${LID[1]}) / 2 - 45)`, 2]]], 30, STAINLESS, 20))],
    types: [...hatches('RV', '64 22, 66 29, 86 37, 88 45', { off: 105, hi: 60, more: { tr: 5, tp: 5 }, words: ['15 kN', 'verzinkt'] }), ...hatches('RV-125S', '66 43, 88 70, 110 106', { off: 120, hi: 49, more: { tr: 6, tp: 8 }, words: ['125 kN'] }), ...hatches('RVE', '33 9, 55 15, 64 15, 66 24, 86 30, 88 36, 106 36, 110 54', { off: 105, hi: 60, more: { tr: 4, tp: 4 }, words: ['rvs'] }), ...hatches('RVA', '33 3, 55 5, 64 5, 66 8, 86 10, 88 12, 106 12, 108 16, 110 18', { off: 85, hi: 65, more: { tr: 4, tp: 4 }, words: ['aluminium', '15 kN'] })],
    preview: 'rv-66', colours: { ...COLOURS, traanplaat: SATIN, nop: SATIN, 'nop-a': SATIN, 'nop-b': SATIN, raam: LIGHT, oplegging: LIGHT, verstijver: LIGHT, stootrand: LIGHT }, sources: PAGE_FLOOR, note: `RV is van verzinkt staal, RVE van roestvast staal en RVA van aluminium; de dikte van de traanplaat en de verstijvers zijn aangenomen. ${REST}`,
  }),
  make('vloerluik-scharnierend', ['Storax scharnierend vloerluik', 'Storax hinged floor hatch'], ['Vloerluik dat om een scharnier opent, met gasveren of een uitzetstang.', 'Floor hatch that opens round a hinge, with gas springs or a stay.'], 'floor', {
    material: SHEET, parameters: [...FLOOR, flag('tp', 'Traanplaat', 'Tread plate'), flag('gv', 'Gasveren', 'Gas springs'), slope('v', 'β', 'Openingshoek', 'Opening angle', 0, 0, 85)],
    nodes: [kerb(SHEET), pose('luik', { lean: 'v', dx: 'lo / 2 - tr - 8', swing: 180 }), on('luik', pose('luik-bak', { countX: 'if(tp, 0, 1)' }, 'luik')), pose('luik-plaat', { countX: only('tp') }, 'luik'),
      on('luik-bak', tray(SHEET, ['4', `4 + ${LID[0]} - 8`])), on('luik-plaat', box('traanplaat', ['4', `4 + ${LID[0]} - 8`], half(LID[1]), [-5, 0], SHEET), box('plaatrand-1', [40, 46], ['-b / 2', 'b / 2'], [-40, -5], SHEET), box('plaatrand-2', ['l - 30', 'l - 24'], ['-b / 2', 'b / 2'], [-40, -5], SHEET), [0, 1].map((i) => box(`plaatrand-${i + 3}`, [46, 'l - 30'], i ? ['b / 2 - 6', 'b / 2'] : ['-b / 2', '6 - b / 2'], [-40, -5], SHEET))),
      [0, 1].map((i) => rods(`scharnier-${i + 1}`, [[['lo / 2 - tr - 8', `${i ? 1 : -1} * b / 3 - 40`, 0], ['lo / 2 - tr - 8', `${i ? 1 : -1} * b / 3 + 40`, 0]]], 12, STAINLESS, 12)),
      pose('veren', { countX: only('gv') }), on('veren', [0, 1].map((i) => { const y = `${i ? 1 : -1} * (b / 2 - 25)`; const x0 = 'lo / 2 - tr - 8'; const [px, pz] = [`${x0} - 0.45 * l * cos(v) - (hi - 20) * sin(v)`, `0.45 * l * sin(v) - (hi - 20) * cos(v)`]; const [qx, qz] = [`${x0} - 0.5 * l`, '-hi - 240 + 0.12 * l']; const mid = (a, c, k) => `(${a}) + ${k} * ((${c}) - (${a}))`; return [rods(`gasveer-${i + 1}`, [[[qx, y, qz], [mid(qx, px, 0.55), y, mid(qz, pz, 0.55)]]], 19, SHEET, 14), rods(`gasveerstang-${i + 1}`, [[[mid(qx, px, 0.55), y, mid(qz, pz, 0.55)], [px, y, pz]]], 8, STAINLESS, 10), box(`veerplaat-${i + 1}`, [`${qx} - 25`, `${qx} + 25`], i ? ['b / 2 - 15', 'b / 2'] : ['-b / 2', '15 - b / 2'], [`${qz} - 25`, '-hi'], SHEET)]; }))],
    types: [
      ...hatches('BV-GD', '66 735x752 29, 86 935x752 36, 88 935x952 42, 106 1135x752 42, 110 1135x1152 55', { hi: 75, more: { tr: 4, tp: false, gv: true }, words: ['gasveren'] }), ...hatches('RV-GD', '66 705x739 32, 86 905x739 41, 88 905x939 49, 106 1105x739 47, 108 1105x939 58, 110 1105x1139 58', { hi: 60, more: { tr: 5, tp: true, gv: true }, words: ['gasveren', 'traanplaat'] }),
      ...hatches('CRVA', '66 685x711 10, 86 885x711 12, 88 885x911 15, 106 1085x711 14, 108 1085x911 17, 110 1085x1111 21', { hi: 70, more: { tr: 4, tp: true, gv: false }, words: ['aluminium', 'traanplaat'] }), ...hatches('CCA', '55 10, 64 10, 66 12, 86 14, 88 17, 106 17', { off: [120, 140], hi: 76.5, more: { tr: 4, tp: false, gv: false }, words: ['aluminium'] }),
      ...hatches('CCA-GD', '66 13, 86 15, 88 18, 106 18, 108 21', { off: [120, 140], hi: 76.5, more: { tr: 4, tp: false, gv: true }, words: ['aluminium', 'gasveren'] }),
    ], preview: 'bv-gd-88', colours: { ...COLOURS, traanplaat: SATIN, plaatrand: LIGHT, gasveer: DARK, veerplaat: LIGHT, scharnier: LIGHT, raam: LIGHT, bak: LIGHT }, sources: PAGE_FLOOR, note: `Met gasveren gaat het luik tot 85 graden open. De plaats van de scharnieren en de veren is aangenomen; de veren volgen het luik. CRVA, CCA en CCA-GD zijn van aluminium. ${REST}`,
  }),
  make('vloerluik-meerdelig', ['Storax meerdelig vloerluik', 'Storax multi-part floor hatch'], ['Groot vloerluik van twee of drie deksels op uitneembare tussenbalken.', 'Large floor hatch of two or three lids on removable beams.'], 'floor', {
    parameters: [...FLOOR, size('nd', 'n', 'Aantal deksels', 'Number of lids', { kind: 'integer', unit: '1', minimum: 1 })],
    nodes: [kerb(ALU), pose('tussenbalken', { countX: 'nd - 1', stepX: 'l / nd', dx: '-l / 2 + l / nd' }), on('tussenbalken', box('tussenbalk', [-30, 30], ['-b / 2 - 20', 'b / 2 + 20'], ['-hi - 40', '-hi + tr'], ALU)), pose('deksels', { countX: 'nd', stepX: `(${LID[0]}) / nd`, dx: `-(${LID[0]}) / 2` }), on('deksels', tray(ALU, ['1', `(${LID[0]}) / nd - 1`]))],
    types: [['613', 1320, 600, 1440, 720, 2, 23], ['620', 2030, 600, 2150, 720, 3, 32], ['817', 1720, 800, 1840, 920, 2, 33], ['826', 2630, 800, 2750, 920, 3, 47]].map(([code, l, b, lo, bo, nd, m]) => item(`Vloerluik BVA-MULTI ${l} x ${b}`, { l, b, lo, bo, hi: 76.5, tr: 4, nd, m }, [`BVA-MULTI-${code}`, `${l}x${b}`, `${nd}-delig`, ...HATCH], `bva-multi-${code}`, `Floor hatch BVA-MULTI ${l} x ${b}`, { article: `BVA-MULTI-${code}` })),
    preview: 'bva-multi-817', colours: { ...COLOURS, raam: SATIN, bak: SATIN, tussenbalk: SATIN }, sources: PAGE_FLOOR, note: `Het aantal deksels van 817 en 826 is afgeleid uit de lengte; de tussenbalken zijn aangenomen. ${REST}`,
  }),
  make('kruipluik-geisoleerd', ['Storax geïsoleerd kruipluik VLB', 'Storax insulated crawl space hatch VLB'], ['Houten vloerluik met isolatie eronder en een kier-dichting, voor de toegang tot de kruipruimte.', 'Timber floor hatch with insulation below and a seal, for access to the crawl space.'], 'floor', {
    material: 'hout-plaatmateriaal-multiplex', parameters: [L, B, size('di', 'd_i', 'Dikte isolatie', 'Insulation thickness'), { name: 'rc', symbol: 'R_c', kind: 'number', unit: 'm2K/W', role: 'fixed', names: T('Warmteweerstand', 'Thermal resistance') }],
    nodes: [box('plaat', half('l'), half('b'), [-20, 0], 'hout-plaatmateriaal-multiplex'), box('isolatie', half('l - 40'), half('b - 40'), ['-20 - di', -20], 'isolatie-pir'), rim('kierdichting', ['l - 36', 'b - 36'], ['l - 16', 'b - 16'], [-28, -20], 'epdm'), rods('ring', [[['-l / 2 + 80', -22, 1], ['-l / 2 + 80', 22, 1]]], 5, STAINLESS, 10)],
    types: [[595, 395], [595, 495], [695, 495], [795, 495], [795, 595], [895, 595]].flatMap(([l, b]) => [[2.5, 60], [6, 140]].map(([rc, di]) => item(`Kruipluik VLB ${l} x ${b}, Rc ${nl(rc)}`, { l, b, di, rc }, ['VLB', `${l}x${b}`, 'kruipluik', 'vloerluik geïsoleerd'], `vlb-${l}x${b}-${slug(rc)}`, `Crawl space hatch VLB ${l} x ${b}, Rc ${rc}`, { article: 'VLB' }))),
    preview: 'vlb-795x595-2-5', colours: { isolatie: FOAM, kierdichting: RUBBER }, sources: PAGE_FLOOR, note: 'De dikte van de isolatie is berekend uit de warmteweerstand met 0,024 W/(m·K) en afgerond. De hefring en de dichting zijn aangenomen.',
  }),
];

// --- Roof hatches ----------------------------------------------------------------------------------
const lidParts = (l) => [
  box('deksel', ['-ow - 40', `${l} + ow + 40`], ['-b / 2 - ow - 40', 'b / 2 + ow + 40'], [14, '14 + di'], 'isolatie-pir'), box('dekselplaat', ['-ow - 43', `${l} + ow + 43`], ['-b / 2 - ow - 43', 'b / 2 + ow + 43'], ['14 + di', '17 + di'], ALU),
  [0, 1].map((i) => box(`dekselrand-${i + 1}`, ['-ow - 43', `${l} + ow + 43`], i ? ['b / 2 + ow + 40', 'b / 2 + ow + 43'] : ['-b / 2 - ow - 43', '-b / 2 - ow - 40'], [-40, '14 + di'], ALU)), [0, 1].map((i) => box(`dekselrand-${i + 3}`, i ? [`${l} + ow + 40`, `${l} + ow + 43`] : ['-ow - 43', '-ow - 40'], ['-b / 2 - ow - 40', 'b / 2 + ow + 40'], [-40, '14 + di'], ALU)),
  box('binnenplaat', [10, `${l} - 10`], ['-b / 2 + 10', 'b / 2 - 10'], [10, 14], 'kunststof'), box('handgreep', [`${l} - 90`, `${l} - 70`], [-80, 80], [-30, -10], STAINLESS),
];
const ROOF = [L, B, size('ow', 't_o', 'Dikte opstand', 'Upstand thickness'), size('di', 'd_i', 'Dikte isolatie', 'Insulation thickness'), wide('ho', 'h', 'Hoogte opstand', 'Upstand height', 300, 200, 600), flag('du', 'Dubbel deksel', 'Double lid'), no('hr', 'hr', 'Handrail', 'Handrail'), slope('v', 'β', 'Openingshoek', 'Opening angle', 70, 0, 70)];
const roofType = (serie, l, b, ow, di, rc, load, extra = {}, dutch = '') => item(`Dakluik ${serie} ${b} x ${l}${dutch}`, { l, b, ow, di, du: false, ...extra }, [serie, `${b}x${l}`, `Rc ${rc}`, load, 'dakluik', 'daktoegang'].filter(Boolean), slug(`${serie}-${b}x${l}`), `Roof hatch ${serie} ${b} x ${l}`, { article: `Dakluik ${serie}` });
const hingedLid = (i) => { const id = i ? 'vleugel-b' : 'vleugel-a'; const w = 'if(du, l / 2 - ow - 45, l)'; return [pose(id, { lean: 'v', dx: i ? 'l + ow + 30' : '-ow - 30', dz: 'ho', swing: i ? 180 : 0, ...(i ? { countX: only('du') } : {}) }), on(id, pose(`${id}-romp`, { dx: 'ow + 30' }, id)), on(`${id}-romp`, lidParts(w).flat(9).map((n) => ({ ...n, id: /\d$/.test(n.id) ? n.id.replace(/\d+$/, (d) => Number(d) + 4 * i) : `${n.id}-${i + 1}` })))]; };
const ROOFS = [make('dakluik', ['Storax dakluik', 'Storax roof hatch'], ['Geïsoleerd dakluik met een thermisch onderbroken opstand, gasveren en een deksel dat tot 70 graden opent.', 'Insulated roof hatch with a thermally broken upstand, gas springs and a lid that opens to 70 degrees.'], 'roof', {
  parameters: ROOF, nodes: [
    upright('opstand', [[['-ow', '-b / 2 - ow'], ['l + ow', '-b / 2 - ow'], ['l + ow', 'b / 2 + ow'], ['-ow', 'b / 2 + ow']], [[2, '2 - b / 2'], [2, 'b / 2 - 2'], ['l - 2', 'b / 2 - 2'], ['l - 2', '2 - b / 2']]], 3, 'ho - 3', 'isolatie-pir'),
    upright('binnenbekleding', [[[2, '2 - b / 2'], ['l - 2', '2 - b / 2'], ['l - 2', 'b / 2 - 2'], [2, 'b / 2 - 2']], [[4, '4 - b / 2'], [4, 'b / 2 - 4'], ['l - 4', 'b / 2 - 4'], ['l - 4', '4 - b / 2']]], 0, 'ho', ALU),
    upright('buitenbekleding', [[['-ow - 2', '-b / 2 - ow - 2'], ['l + ow + 2', '-b / 2 - ow - 2'], ['l + ow + 2', 'b / 2 + ow + 2'], ['-ow - 2', 'b / 2 + ow + 2']], [['-ow', '-b / 2 - ow'], ['-ow', 'b / 2 + ow'], ['l + ow', 'b / 2 + ow'], ['l + ow', '-b / 2 - ow']]], 3, 'ho - 3', ALU),
    upright('dakflens', [[['-ow - 90', '-b / 2 - ow - 90'], ['l + ow + 90', '-b / 2 - ow - 90'], ['l + ow + 90', 'b / 2 + ow + 90'], ['-ow - 90', 'b / 2 + ow + 90']], [[2, '2 - b / 2'], [2, 'b / 2 - 2'], ['l - 2', 'b / 2 - 2'], ['l - 2', '2 - b / 2']]], 0, 3, ALU),
    upright('dichting', [[['-ow + 20', '-b / 2 - ow + 20'], ['l + ow - 20', '-b / 2 - ow + 20'], ['l + ow - 20', 'b / 2 + ow - 20'], ['-ow + 20', 'b / 2 + ow - 20']], [['-ow + 34', '-b / 2 - ow + 34'], ['-ow + 34', 'b / 2 + ow - 34'], ['l + ow - 34', 'b / 2 + ow - 34'], ['l + ow - 34', '-b / 2 - ow + 34']]], 'ho', 10, 'epdm'),
    hingedLid(0), hingedLid(1),
    [0, 1].map((i) => { const y = `${i ? 1 : -1} * (b / 2 - 25)`; const [px, pz] = ['-ow - 30 + (ow + 0.5 * l) * cos(v)', 'ho + (ow + 0.5 * l) * sin(v)']; const [qx, qz] = ['0.42 * l', 'ho - 180']; const mid = (a, c, k) => `(${a}) + ${k} * ((${c}) - (${a}))`; return [rods(`gasveer-${i + 1}`, [[[qx, y, qz], [mid(qx, px, 0.5), y, mid(qz, pz, 0.5)]]], 22, SHEET, 14), rods(`gasveerstang-${i + 1}`, [[[mid(qx, px, 0.5), y, mid(qz, pz, 0.5)], [px, y, pz]]], 10, STAINLESS, 10)]; }),
    pose('handrail', { countX: only('hr') }), on('handrail', [0, 1].map((i) => { const y = `${i ? 1 : -1} * (b / 2 + ow + 70)`; return rods(`leuning-${i + 1}`, [[['l * 0.35', y, 3], ['l * 0.35', y, 'ho + 1000']], [['l * 0.35', y, 'ho + 1000'], ['l + ow', y, 'ho + 1000']], [['l + ow', y, 'ho + 1000'], ['l + ow', y, 3]], [['l * 0.35', y, 'ho + 450'], ['l + ow', y, 'ho + 450']]], 40, ALU, 16); })),
  ],
  types: [...[[900, 700], [900, 900], [1400, 700]].map(([l, b]) => roofType('DEMAXX', l, b, 190, 140, '8,33', '200 kg/m2')), ...[[900, 700], [900, 900], [1400, 700], [1000, 1000], [1500, 1000]].map(([l, b]) => roofType('STORAX', l, b, 130, 100, '5,0', '300 kg/m2')), roofType('Splitroof', 2400, 1200, 190, 140, '8,33', null, { du: true }, ', voorbeeld')],
  preview: 'storax-900x900', colours: { opstand: FOAM, deksel: FOAM, dekselplaat: GREY, dekselrand: GREY, buitenbekleding: GREY, binnenbekleding: WHITE, dakflens: LIGHT, binnenplaat: WHITE, dichting: RUBBER, gasveer: DARK, leuning: SATIN, handgreep: LIGHT }, sources: [from('dakluiken/', 'De maten, de isolatie en de openingshoek'), DRAWN],
  note: 'De maat in de naam is de vrije opening: breedte x lengte. De hoogte van de opstand, de scharnieren en de dakflens zijn aangenomen. Splitroof is maatwerk; de maat is een voorbeeld. Elektrische luiken en rookluiken zijn niet opgenomen.',
})];

// --- Ladders and folding stairs ----------------------------------------------------------------------
/** A component of our own library in the sizes of this maker. */
const variant = (base, id, name, text, types, preview, page, note) => ({ ...base, id: `storax-${id}`, name, text, types, preview, sources: [from(page, 'De maten'), ...(base.sources ?? [])], note });
const cage = ENVELOPE.find((f) => f.id === 'kooiladder');
const plain = CLIMBS.find((f) => f.id === 'ladder');
const scissor = STAIRS.find((f) => f.id === 'zoldertrap-schaar');
const HEIGHTS = [3000, 4000, 5000, 6000];
const ladderType = (code, b, h, words, extra = {}) => item(`${code}, ${b} breed, ${h} hoog`, { b, h, st: 250, ds: 30, ...extra }, [code, `${b}x${h}`, 'klimladder', ...words], slug(`${code}-${b}-${h}`), `${code}, ${b} wide, ${h} high`);
const LADDERS = [
  variant(plain, 'ladder', ['Storax vaste ladder', 'Storax fixed ladder'], ['Aluminium ladder aan de gevel of in een schacht, met sporten om de 250 mm.', 'Aluminium ladder on a facade or in a shaft, with rungs every 250 mm.'],
    [['DLL-VM', 430], ['DLL-VM', 550], ['DLL-VM', 600], ['DLL-MM', 430], ['DLL-IH-2', 435], ['DLL-IH-3', 490]].flatMap(([code, b]) => (code.includes('IH') ? [3000] : HEIGHTS).map((h) => ladderType(code, b, h, code.includes('IH') ? ['inhaakladder'] : ['gevelladder']))), 'dll-vm-550-4000', 'ladders-2/', 'De breedte en de sportafstand zijn van de fabrikant; de hoogten zijn voorbeelden. De diameter van de sport en de bevestiging zijn aangenomen. Een ladder DLL-IH wordt ingehaakt; de haken zijn niet getekend.'),
  variant(cage, 'kooiladder', ['Storax kooiladder', 'Storax caged ladder'], ['Aluminium gevelladder met een kooi van 750 mm tegen achterovervallen.', 'Aluminium facade ladder with a cage of 750 mm against falling backwards.'],
    ['DLL-VM-K', 'DLL-MM-K'].flatMap((code) => [4000, 5000, 6000, 8000].map((h) => ladderType(code, 600, h, ['kooiladder', 'vluchtladder'], { rk: 375 }))), 'dll-vm-k-600-6000', 'kooiladders/', 'De breedte, de sportafstand en de kooi zijn van de fabrikant; de hoogten zijn voorbeelden. De kooi begint op 2200 tot 3000 mm boven de grond.'),
  variant({ ...scissor, parameters: scissor.parameters.map((p) => (p.name === 'H' ? { ...p, default: { number: 3000 } } : p.name === 'om' ? { ...p, default: { number: 280 }, maximum: 300 } : p.name === 'hi' ? { ...p, default: { number: 240 } } : p)) }, 'schaartrap', ['Storax schaartrap', 'Storax scissor stair'], ['Uittrekbare trap van aluminium in een bak met een luik, voor een zolder of een plat dak.', 'Concertina stair of aluminium in a casing with a hatch, for a loft or a flat roof.'],
    [[700, 900], [700, 1200]].map(([bo, lo]) => item(`Schaartrap DLL-SCH ${lo} x ${bo}`, { bo, lo }, ['DLL-SCH', `${lo}x${bo}`, 'vlizotrap', 'zoldertrap', 'harmonicatrap'], `dll-sch-${lo}x${bo}`, `Scissor stair DLL-SCH ${lo} x ${bo}`, { article: 'DLL-SCH' })), 'dll-sch-1200x700', 'schaartrappen/dll-sch/', 'De raveelmaat, de bakhoogte van 240 mm en de optrede van hoogstens 300 mm zijn van de fabrikant; hij draagt 150 kg per trede. De schaar zelf is vereenvoudigd. Getekend in uitgetrokken stand.'),
].map((f) => ({ ...f, colours: { ...(f.colours ?? {}) } }));

// --- Railings ---------------------------------------------------------------------------------------
const RUN = wide('L', 'L', 'Lengte', 'Length', 2000, 300, 12000);
const GT = size('gt', 't_g', 'Glasdikte', 'Glass thickness');
const pane = (y, z0, z1) => [pose('ruiten', { countX: 'nr', stepX: 'L / nr' }), on('ruiten', [0, 1].map((i) => box(`glasblad-${i + 1}`, [5, 'L / nr - 5'], i ? [`${y} + 0.76`, `${y} + gt / 2`] : [`${y} - gt / 2`, `${y} - 0.76`], [z0, z1], 'glas')), box('folie', [6, 'L / nr - 6'], [`${y} - 0.76`, `${y} + 0.76`], [z0, `${z1} - 1`], 'kunststof'))];
const PANES = [many('nr', 'n_r', 'Aantal ruiten', 'Number of panes')];
const RAILS = [
  make('glasbalustrade', ['Storax glazen balustrade in een profiel', 'Storax glass balustrade in a channel'], ['Glazen balustrade zonder stijlen, ingeklemd in een doorgaand aluminium profiel op of tegen de vloerrand.', 'Glass balustrade without posts, clamped in a continuous aluminium channel on or against the floor edge.'], 'rail', {
    parameters: [RUN, wide('h', 'h', 'Hoogte boven het profiel', 'Height above the channel', 1000, 500, 1200), size('bp', 'b_p', 'Breedte profiel', 'Channel width'), size('hp', 'h_p', 'Hoogte profiel', 'Channel height'), GT, flag('zij', 'Tegen de zijkant', 'Side fixed'), wide('hm', 'h_m', 'Grootste breedte ruit', 'Greatest width of a pane', 1500, 600, 3000), ...PANES], formulas: [{ parameter: 'nr', expression: 'max(1, round(L / hm + 0.4999))' }],
    nodes: [sideways('profiel', [[['-bp / 2', 0], ['bp / 2', 0], ['bp / 2', 'hp'], ['gt / 2 + 6', 'hp'], ['gt / 2 + 6', 22], ['-gt / 2 - 6', 22], ['-gt / 2 - 6', 'hp'], ['-bp / 2', 'hp']]], 0, 'L', ALU), sideways('klemrubber-a', [[['gt / 2', 30], ['gt / 2 + 6', 30], ['gt / 2 + 6', 'hp + 2'], ['gt / 2', 'hp + 2']]], 0, 'L', 'epdm'), sideways('klemrubber-b', [[['-gt / 2 - 6', 30], ['-gt / 2', 30], ['-gt / 2', 'hp + 2'], ['-gt / 2 - 6', 'hp + 2']]], 0, 'L', 'epdm'), pane('0', 28, 'hp + h'),
      pose('ankers', { countX: 'max(2, round(L / 250))', stepX: '(L - 160) / (max(2, round(L / 250)) - 1)', dx: 80, countY: 1 }), on('ankers', rods('anker', [[['0', 'if(zij, bp / 2 - 10, 0)', 'if(zij, hp / 2, 10)'], ['0', 'if(zij, bp / 2 + 90, 0)', 'if(zij, hp / 2, -90)']]], 12, STAINLESS, 12))],
    types: [['8310', 64, 118, false, [16.76, 21.52], '0,8 kN/m'], ['8610', 95, 136, false, [21.52, 25.52, 33.04], '3 kN/m'], ['8330', 70, 128, true, [16.76, 21.52], '0,8 kN/m'], ['8630', 100, 150, true, [21.52, 25.52, 33.04], '3 kN/m'], ['6620', 73, 126, true, [17.52, 21.52], '0,8 kN/m']].flatMap(([code, bp, hp, zij, glasses, load]) => glasses.map((gt) => item(`Balustradeprofiel ${code}, glas ${nl(gt)}`, { bp, hp, zij, gt }, [code, load, zij ? 'zijmontage' : 'topmontage', 'klemprofiel', 'glasbalustrade'], slug(`${code}-${gt}`), `Balustrade channel ${code}, glass ${gt}`, { article: code }))),
    preview: '8610-21-52', colours: { profiel: SATIN, 'klemrubber-a': RUBBER, 'klemrubber-b': RUBBER, glasblad: PANE, anker: LIGHT }, sources: [from('glasbalustrade-profielen-u-topmontage/', 'De glasdikte en de belasting'), from('glasbalustrade-profielen-u-zjmontage/', 'De glasdikte en de belasting'), DRAWN],
    note: 'Alleen de profielen waarvan de buitenmaat in de tekeningen staat, zijn opgenomen. De kamers in het profiel, de wiggen en de ankers zijn vereenvoudigd. Toets de hoogte en de sterkte aan het Besluit bouwwerken leefomgeving.',
  }),
  make('balkonhek', ['Storax balkonhek', 'Storax balcony railing'], ['Aluminium balkonhek met stijlen van strip en een vulling van spijlen, lamellen of glas.', 'Aluminium balcony railing with flat posts and an infill of bars, louvres or glass.'], 'rail', {
    parameters: [RUN, wide('h', 'h', 'Hoogte', 'Height', 1000, 700, 1300), wide('hm', 'h_m', 'Grootste stijlafstand', 'Greatest post spacing', 1200, 500, 1500), flag('sp', 'Spijlen', 'Bars'), flag('la', 'Lamellen', 'Louvres'), flag('gl', 'Glas', 'Glass'), many('ns', 'n_s', 'Aantal vakken', 'Number of bays'), many('ng', 'n_g', 'Spijlen per vak', 'Bars in a bay'), many('nl', 'n_l', 'Aantal lamellen', 'Number of louvres')],
    formulas: [{ parameter: 'ns', expression: 'max(1, round((L - 12) / hm + 0.4999))' }, { parameter: 'ng', expression: 'max(1, round(((L - 12) / ns - 12 + 15) / 110 + 0.4999) - 1)' }, { parameter: 'nl', expression: 'max(1, round((h - 145) / 55))' }],
    nodes: [pose('stijlen', { countX: 'ns + 1', stepX: '(L - 12) / ns' }), on('stijlen', box('stijl', [0, 12], [-40, 40], [0, 'h - 25'], ALU), box('voetplaat', [-54, 66], [-60, 60], [0, 12], ALU), [[-40, -40], [-40, 40], [52, -40], [52, 40]].map(([x, y], i) => rods(`bout-${i + 1}`, [[[x, y, 12], [x, y, 26]]], 18, STAINLESS, 6))),
      box('leuning', [0, 'L'], [-30, 30], ['h - 25', 'h'], ALU), pose('vakken', { countX: 'ns', stepX: '(L - 12) / ns', dx: 12 }), on('vakken', box('onderregel', [0, '(L - 12) / ns - 12'], [-20, 20], [80, 105], ALU)),
      pose('spijl-vakken', { countX: only('sp', 'ns'), stepX: '(L - 12) / ns', dx: 12 }), on('spijl-vakken', pose('spijl-rij', { countX: 'ng', stepX: '((L - 12) / ns - 12 + 15) / (ng + 1)', dx: '((L - 12) / ns - 12 + 15) / (ng + 1) - 7.5' }, 'spijl-vakken')), on('spijl-rij', rods('spijl', [[[0, 0, 105], [0, 0, 'h - 25']]], 15, ALU, 16)),
      pose('lamel-vakken', { countX: only('la', 'ns'), stepX: '(L - 12) / ns', dx: 12, countZ: 'nl', stepZ: '(h - 145) / nl', dz: 112 }), on('lamel-vakken', sideways('lamelstrip', [[[-14, 0], [-10, -2], [14, 26], [10, 28]]], 0, '(L - 12) / ns - 12', ALU)),
      pose('glas-vakken', { countX: only('gl', 'ns'), stepX: '(L - 12) / ns', dx: 12 }), on('glas-vakken', box('ruit', [8, '(L - 12) / ns - 20'], [-5.4, 5.4], [105, 'h - 25'], 'glas'))],
    types: [['spijlen', 'bars', { sp: true, la: false, gl: false }], ['lamellen', 'louvres', { sp: false, la: true, gl: false }], ['glas', 'glass', { sp: false, la: false, gl: true }]].map(([dutch, english, v]) => item(`Balkonhek Scandium, ${dutch}`, v, ['Scandium', dutch, 'balkonhekwerk', 'balustrade', 'spijlenhek'], dutch, `Balcony railing Scandium, ${english}`, { article: 'Scandium' })),
    preview: 'spijlen', colours: { stijl: GREY, voetplaat: GREY, leuning: GREY, onderregel: GREY, spijl: GREY, lamelstrip: GREY, ruit: PANE, bout: LIGHT }, sources: [from('balkonhekken/scandium/', 'De uitvoeringen'), DRAWN],
    note: 'De stijl van strip 80 x 12, de leuning van koker 60 x 25, de spijl van 15 mm en de lamel van strip 40 x 8 komen uit de standaardtekeningen. De voetplaat, de bouten en de onderregel zijn aangenomen. Toets de hoogte en de openingen aan het Besluit bouwwerken leefomgeving.',
  }),
  make('frans-balkon', ['Storax Frans balkon', 'Storax French balcony'], ['Doorvalbeveiliging voor een raam of deur, met spijlen of glas in een frame dat aan de gevel zit.', 'Guard in front of a window or door, with bars or glass in a frame fixed to the facade.'], 'rail', {
    parameters: [wide('L', 'L', 'Breedte', 'Width', 1400, 500, 3000), wide('h', 'h', 'Hoogte', 'Height', 1000, 600, 1200), flag('gl', 'Glas', 'Glass'), many('ng', 'n_g', 'Aantal spijlen', 'Number of bars')], formulas: [{ parameter: 'ng', expression: 'max(1, round((L - 50 + 15) / 110 + 0.4999) - 1)' }],
    nodes: [box('regel-1', [0, 'L'], [-85, -25], [0, 25], ALU), box('regel-2', [0, 'L'], [-85, -25], ['h - 25', 'h'], ALU), [0, 1].map((i) => box(`eindstijl-${i + 1}`, i ? ['L - 25', 'L'] : [0, 25], [-85, -25], [25, 'h - 25'], ALU)), pose('steunen', { countX: 2, stepX: 'L - 25', countZ: 2, stepZ: 'h - 260', dz: 130 }), on('steunen', rods('afstandsbus', [[[12.5, -25, 0], [12.5, 0, 0]]], 42, 'kunststof', 20), rods('gevelbout', [[[12.5, -92, 0], [12.5, 80, 0]]], 8, STAINLESS, 10)),
      pose('spijl-rij', { countX: 'if(gl, 0, ng)', stepX: '(L - 50 + 15) / (ng + 1)', dx: '25 + (L - 50 + 15) / (ng + 1) - 7.5' }), on('spijl-rij', rods('spijl', [[[0, -55, 25], [0, -55, 'h - 25']]], 15, ALU, 16)), pose('ruit-plaats', { countX: only('gl') }), on('ruit-plaats', box('ruit', [33, 'L - 33'], [-60.4, -49.6], [25, 'h - 25'], 'glas'))],
    types: [['spijlen', 'bars', false], ['glas', 'glass', true]].map(([dutch, english, gl]) => item(`Frans balkon, ${dutch}`, { gl }, [dutch, 'doorvalbeveiliging', 'Frans hek'], dutch, `French balcony, ${english}`)), colours: { regel: GREY, eindstijl: GREY, spijl: GREY, ruit: PANE, afstandsbus: DARK, gevelbout: LIGHT }, sources: [from('franse-balkons/', 'De uitvoeringen'), DRAWN],
    note: 'Het frame van koker 60 x 25, de spijl van 15 mm en de bevestiging met een bus van 42 mm komen uit de tekeningen. Het aantal en de plaats van de bevestigingen zijn aangenomen; laat die berekenen.',
  }),
  make('leuning', ['Storax trapleuning', 'Storax handrail'], ['Ronde leuning op dragers aan de wand.', 'Round handrail on brackets on the wall.'], 'rail', {
    material: STAINLESS, parameters: [wide('L', 'L', 'Lengte', 'Length', 4000, 500, 4000), size('d', 'd', 'Diameter', 'Diameter')],
    nodes: [rods('leuning', [[[0, -65, 0], ['L', -65, 0]]], 'd', STAINLESS, 24), pose('dragers', { countX: 'max(2, round(L / 1000) + 1)', stepX: '(L - 400) / (max(2, round(L / 1000) + 1) - 1)', dx: 200 }), on('dragers', rods('drager', [[[0, -65, '-d / 2'], [0, -65, -55]], [[0, -65, -55], [0, 0, -70]]], 12, STAINLESS, 12), rods('rozet', [[[0, -5, -70], [0, 0, -70]]], 60, STAINLESS, 24))],
    types: [['HRE 6', 40], ['HRA 6', 40], ['HRO 6', 38]].map(([code, d]) => item(`Leuning ${code}`, { d }, [code, `Ø${d}`, 'wandleuning'], slug(code), `Handrail ${code}`, { article: code })), sources: [from('leuningen-acrovyn/', 'De diameter en de lengte')], note: 'De dragers en de rozetten zijn aangenomen. De bekleding van de leuning is niet getekend; vraag de fabrikant naar het materiaal en de kleur.',
  }),
];

// --- Entrance mats ----------------------------------------------------------------------------------
const INLAY = { tapijt: ['carpet', [0.2, 0.21, 0.23, 0.02]], rubber: ['rubber', RUBBER], borstel: ['brush', [0.12, 0.12, 0.13, 0.02]] };
const matType = (serie, t, g, inlay, wa = 27) => item(`Entreemat ${serie} ${t}, ${inlay}`, { t, g, wa, nw: t >= 17 ? 2 : 1 }, [serie, `${t} mm`, inlay, 'schoonloopmat', 'droogloopmat', 'deurmat'], slug(`${serie}-${t}-${inlay}`), `Entrance mat ${serie} ${t}, ${INLAY[inlay][0]}`, { article: serie });
const matTypes = [['Combimat', [18, 21], 4, ['tapijt', 'rubber']], ['Combilux', [20, 23], 4, ['tapijt', 'rubber', 'borstel']], ['Maxxis', [18, 21], 4, ['tapijt', 'rubber']], ['Combi-jr', [12], 4, ['tapijt', 'rubber']], ['Combi-XL', [12], 4, ['tapijt', 'borstel']], ['Combi-Classic', [12, 17, 22], 5, ['tapijt', 'rubber', 'borstel']], ['Heavy', [22], 5, ['tapijt', 'rubber']], ['Nova Classic', [22], 4, ['tapijt']]].flatMap(([serie, heights, g, inlays]) => heights.flatMap((t) => inlays.map((inlay) => ({ ...matType(serie, t, g, inlay), colours: { inleg: INLAY[inlay][1] } }))));
const MATS = [
  make('entreemat', ['Storax entreemat', 'Storax entrance mat'], ['Oprolbare mat van aluminium profielen met stroken tapijt, rubber of borstel, verdiept in de vloer.', 'Roll-up mat of aluminium sections with strips of carpet, rubber or brush, recessed in the floor.'], 'mat', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 1800, 300, 3000), wide('l', 'l', 'Diepte', 'Depth', 900, 200, 5000), size('t', 't', 'Hoogte', 'Height'), size('g', 'g', 'Tussenruimte', 'Gap'), size('wa', 'w', 'Breedte profiel', 'Section width'), size('nw', 'n_w', 'Aantal poten', 'Number of legs', { kind: 'integer', unit: '1', minimum: 1 }), no('ka', 'ka', 'Matrand', 'Mat frame'), many('n', 'n', 'Aantal profielen', 'Number of sections')].map((p) => (p.name === 'nw' ? null : p)).filter(Boolean), formulas: [{ parameter: 'n', expression: 'max(1, round((l - wa) / (wa + g) - 0.5) + 1)' }],
    nodes: [row('profiel', [[1, 2], [4, 2], [4, 't - 7'], ['wa - 4', 't - 7'], ['wa - 4', 2], ['wa - 1', 2], ['wa - 1', 't - 7'], ['wa', 't - 7'], ['wa', 't - 1.5'], ['wa - 1.5', 't - 1.5'], ['wa - 1.5', 't - 5.5'], [1.5, 't - 5.5'], [1.5, 't - 1.5'], [0, 't - 1.5'], [0, 't - 7'], [1, 't - 7']], { count: 'n', step: 'wa + g', x0: 0, length: 'b' }, ALU), row('inleg', [[1.7, 't - 5.5'], ['wa - 1.7', 't - 5.5'], ['wa - 1.7', 't'], [1.7, 't']], { count: 'n', step: 'wa + g', x0: 0, length: 'b' }, 'generiek'),
      row('geluidstrip', [[0.5, 0], [4.5, 0], [4.5, 2], [0.5, 2]], { count: 'n', step: 'wa + g', x0: 0, length: 'b' }, 'epdm'), row('geluidstrook', [['wa - 4.5', 0], ['wa - 0.5', 0], ['wa - 0.5', 2], ['wa - 4.5', 2]], { count: 'n', step: 'wa + g', x0: 0, length: 'b' }, 'epdm'),
      pose('kabels', { countX: 'max(2, round(b / 500) + 1)', stepX: '(b - 160) / (max(2, round(b / 500) + 1) - 1)', dx: 80 }), on('kabels', rods('kabel', [[[0, 3, 't / 2 - 2'], [0, 'n * (wa + g) - g - 3', 't / 2 - 2']]], 2.5, STAINLESS, 8)),
      pose('rand', { countX: only('ka') }), on('rand', [[['-5', 'b + 5'], ['-5', '-2']], [['-5', 'b + 5'], ['n * (wa + g) - g + 2', 'n * (wa + g) - g + 5']], [['-5', '-2'], ['-2', 'n * (wa + g) - g + 2']], [['b + 2', 'b + 5'], ['-2', 'n * (wa + g) - g + 2']]].map(([x, y], i) => box(`matrand-${i + 1}`, x, y, [0, 't'], ALU)))],
    types: matTypes.map((t) => ({ ...t, values: Object.fromEntries(Object.entries(t.values).filter(([k]) => k !== 'nw')) })), preview: 'combilux-20-tapijt', colours: { profiel: SATIN, inleg: INLAY.tapijt[1], geluidstrip: RUBBER, geluidstrook: RUBBER, kabel: LIGHT, matrand: SATIN }, sources: [from('entreematten/', 'De hoogte en de tussenruimte'), DRAWN],
    note: 'De breedte van het profiel is naar de tekening van de inlegstrook van 26,7 mm. De vorm van het profiel is vereenvoudigd, de tussenruimte is bij Combilux, Combi-jr en Combi-XL aangenomen en de kabels liggen op een aangenomen afstand. Een borstelstrook kan 3 mm hoger zijn.',
  }),
  make('mattegel', ['Storax mattegel', 'Storax mat tile'], ['Losse of rollende mat van tegels, kokos of rubber voor bij de ingang.', 'Loose or rolled matting of tiles, coir or rubber for an entrance.'], 'mat', {
    material: 'generiek', parameters: [size('b', 'b', 'Breedte', 'Width'), size('l', 'l', 'Lengte', 'Length'), size('t', 't', 'Dikte', 'Thickness'), size('r', 'r', 'Afstand ribbels', 'Ridge spacing')],
    nodes: [box('rug', [0, 'b'], [0, 'l'], [0, 't * 0.4'], 'generiek'), row('pool', [[1, 't * 0.4'], ['0.75 * r', 't * 0.4'], ['0.7 * r', 't'], ['0.1 * r', 't']], { count: 'round(l / r)', step: 'l / round(l / r)', x0: 1, length: 'b - 2' }, 'generiek')],
    types: [['Eco Modulair', 300, 300, 17, 15, [0.24, 0.25, 0.27, 0.02], 'tegel'], ['Tire Tiles', 305, 305, 10, 19, RUBBER, 'rubber tegel'], ['Rimalux', 1500, 1000, 23, 25, RUBBER, 'ringmat'], ...[17, 20, 23].map((t) => [`Kokosmat ${t}`, 1000, 2000, t, 12, [0.55, 0.38, 0.2, 0.02], 'kokos'])].map(([n, b, l, t, r, c, word]) => ({ ...item(n, { b, l, t, r }, [`${b}x${l}x${t}`, word, 'schoonloopmat', 'deurmat'], slug(n)), colours: { pool: c, rug: RUBBER } })),
    sources: [from('entreematten/', 'De maten')], note: 'Kokos is er op rollen van 1000 en 2000 mm breed en 12,5 m lang; een stuk van 2 m is getekend. De dikte van Tire Tiles en de ribbels zijn aangenomen. De ringen van Rimalux zijn niet getekend.',
  }),
];

// --- Facade cladding ---------------------------------------------------------------------------------
const CLADDING = [make('gevelprofiel', ['Storax Linarte, gevelbekleding', 'Storax Linarte facade cladding'], ['Verticale aluminium gevelprofielen met blokken, geklikt op horizontale clips.', 'Vertical aluminium facade sections with blocks, clicked onto horizontal clips.'], 'cladding', {
  parameters: [wide('b', 'b', 'Breedte', 'Width', 1800, 300, 12000), wide('h', 'h', 'Hoogte', 'Height', 2600, 300, 6000), size('w', 'w', 'Werkende breedte', 'Cover width'), size('bb', 'b_b', 'Breedte blok', 'Block width'), size('db', 'd_b', 'Diepte blok', 'Block depth'), flag('ho', 'Houten inleg', 'Timber inlay'), many('n', 'n', 'Aantal profielen', 'Number of sections')], formulas: [{ parameter: 'n', expression: 'max(1, round(b / w))' }],
  nodes: [pose('profielen', { countX: 'n', stepX: 'w' }), on('profielen', upright('gevelprofiel', [[[0, -4], ['(w - bb) / 2', -4], ['(w - bb) / 2', '-4 - db'], ['(w + bb) / 2', '-4 - db'], ['(w + bb) / 2', -4], ['w - 0.5', -4], ['w - 0.5', -2], ['(w + bb) / 2 - 1.8', -2], ['(w + bb) / 2 - 1.8', '-2.2 - db'], ['(w - bb) / 2 + 1.8', '-2.2 - db'], ['(w - bb) / 2 + 1.8', -2], [0, -2]]], 0, 'h', ALU)), pose('inleg-plaats', { countX: only('ho', 'n'), stepX: 'w' }), on('inleg-plaats', upright('houten-inleg', [[['(w - bb) / 2 + 1', '-22 - db'], ['(w + bb) / 2 - 1', '-22 - db'], ['(w + bb) / 2 - 1', '-4 - db'], ['(w - bb) / 2 + 1', '-4 - db']]], 0, 'h', 'hout')),
    pose('clips', { countZ: 'max(2, round(h / 600) + 1)', stepZ: '(h - 100) / (max(2, round(h / 600) + 1) - 1)', dz: 50 }), on('clips', box('clip', [0, 'n * w'], [-2, 10], [-20, 20], ALU))],
  types: [['Block 16', 30, 16, false], ['Block 16L', 40, 16, false], ['Block 25', 30, 25, false], ['Block 16, houten inleg', 30, 16, true]].map(([n, bb, db, ho]) => item(`Linarte ${n}`, { w: 60, bb, db, ho }, ['Linarte', 'gevelbekleding', 'gevelpaneel', ...(ho ? ['houtinleg'] : [])], slug(`linarte-${n}`), `Linarte ${n.replace('houten inleg', 'timber inlay')}`, { article: `Linarte ${n.split(',')[0]}` })),
  colours: { gevelprofiel: GREY, clip: LIGHT, 'houten-inleg': [0.62, 0.42, 0.26, 0.2] }, sources: [from('gevelbekleding/renson-linarte-aluminium-gevelbekleding/', 'De diepte van de blokken'), DRAWN], note: 'Een profiel dekt 60 mm. De breedte van het blok, de haak tussen twee profielen en de clips zijn vereenvoudigd.',
})];

export const FAMILIES = tidy([...FLOORS, ...ROOFS, ...LADDERS, ...RAILS, ...MATS, ...CLADDING]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-storax-building.mjs')) writeFamilies(FAMILIES);
