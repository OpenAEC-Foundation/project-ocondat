// Makes the louvre range of Storax: blades, holders and carriers, louvre walls and doors, grilles for
// walls, frames and doors, hoods and solar shading. The sections are simplified from the profile
// drawings of the maker, the sizes come from its product pages.
//   node tools/library/import-storax.mjs
// In a facade the outside is at -y. The front of the carriers, or the face of the wall, is y = 0.
import { writeFamilies } from './import-library-parts.mjs';
import { ALU, DARK, GREY, LIGHT, SHEET, WHITE, WOOL, box, fit, flag, frame, free, many, no, node, on, pose, row, size, slope, square, start, tidy, uprights, weather, wide } from './climate.mjs';
import { rods } from './machines.mjs';
import { facing, sideways, upright } from './shapes.mjs';
import { DATA, DRAWN, along, from, item, make, moved, nl, only, own, round, shapeOf, slug, standing, tubular } from './storax-kit.mjs';

const GAUZE = [0.3, 0.31, 0.32, 0.4];
const SATIN = [0.72, 0.74, 0.75, 0.7];
const FOAM = [0.62, 0.56, 0.36, 0.05];
const N = many('n', 'n', 'Aantal lamellen', 'Number of blades');
const S = size('s', 's', 'Steek', 'Pitch');
const LH = size('lh', 'h_l', 'Hoogte lamel', 'Blade height');
const LD = size('ld', 'd_l', 'Diepte lamel', 'Blade depth');
const area = (b, h, least = 200) => [wide('b', 'b', 'Breedte', 'Width', b, least, 12000), wide('h', 'h', 'Hoogte', 'Height', h, least, 6000)];
const { blades: BLADES, holders: HOLDERS, carriers: CARRIERS, multi: MULTI, quiet: QUIET } = DATA;
const DRAWINGS = 'De doorsneden zijn vereenvoudigd overgenomen uit de profieltekeningen.';

// --- Loose profiles ------------------------------------------------------------------------------
const PLANO = { d: 53, h: 15, regions: [tubular(53, 15, 1.6)] };
const bladeOf = (key) => (key === 'ST-066-PLANO' ? PLANO : BLADES[key]);
const NAMES = { 'ST-050-PERFO': 'ST-050-IM1', 'ST-075-02': 'ST-075-HF' };
const LOOSE = [
  make('lamel', ['Storax lamelprofiel', 'Storax louvre blade'], ['Aluminium lamel voor een lamellenwand, als los profiel.', 'Aluminium blade for a louvre wall, as a loose section.'], 'part', {
    parameters: [free('L', 'L', 'Lengte', 'Length', 1000, 50), LD, LH], nodes: along('lamel', 'lamel', { count: 1, length: 'L' }),
    types: Object.entries({ ...BLADES, 'ST-066-PLANO': PLANO }).filter(([, b]) => b.regions.length === 1).map(([key, b]) => item(`Lamel ${NAMES[key] ?? key}`, { ld: b.d, lh: b.h }, [NAMES[key] ?? key, key, `${nl(b.d)}x${nl(b.h)}`, 'lamelprofiel'], slug(NAMES[key] ?? key), `Blade ${NAMES[key] ?? key}`, { shape: shapeOf({ lamel: b.regions[0] }) })),
    preview: 'st-050-00', sources: [from('lamellenwanden/'), DRAWN], colours: { lamel: SATIN }, note: `${DRAWINGS} De doorsnede van ST-130 is de vorm van ST-096 op de maat van de productpagina, ST-066-PLANO is een koker met een aangenomen wanddikte.`,
  }),
  make('lamelhouder', ['Storax lamelhouder', 'Storax blade holder'], ['Clip van aluminium waarmee lamellen op een drager vastzitten, voor een tot vijf lamellen.', 'Aluminium clip that fixes blades to a carrier, for one to five blades.'], 'part', {
    parameters: [size('hb', 'b', 'Breedte', 'Width'), size('d', 'd', 'Diepte', 'Depth'), size('h', 'h', 'Hoogte', 'Height')], nodes: along('houder', 'houder', { count: 1, length: 'hb' }),
    types: Object.entries(MULTI).sort(([a], [b]) => a.localeCompare(b)).flatMap(([key, m]) => { const [name, n] = key.split('|'); const serie = name.replace(/-(01|HF|11)$/, ''); const many = n === '1' ? ['1 lamel', '1 blade'] : [`${n} lamellen`, `${n} blades`]; return (serie === 'ST-033' ? [30, 34] : [28, 34]).map((hb) => item(`Lamelhouder ${serie}, ${many[0]}, ${hb} mm`, { hb, d: m.d, h: m.h }, [`${serie} houder`, `${serie}-${hb === 34 ? 12 : 11}`, 'lamelclip'], slug(`${serie}-${n}-${hb}`), `Blade holder ${serie}, ${many[1]}, ${hb} mm`, { shape: shapeOf({ houder: m.regions[0] }) })); }),
    preview: 'st-050-3-34', sources: [from('lamellenwanden/'), DRAWN], colours: { houder: LIGHT }, note: DRAWINGS,
  }),
  make('draagprofiel', ['Storax draagprofiel', 'Storax carrier'], ['Staand aluminium profiel dat de lamelhouders van een lamellenwand draagt.', 'Upright aluminium section that carries the blade holders of a louvre wall.'], 'part', {
    parameters: [free('L', 'L', 'Lengte', 'Length', 1000, 50), size('bd', 'b', 'Breedte', 'Width'), size('dd', 'd', 'Diepte', 'Depth')], nodes: standing('drager', 'drager', { length: 'L' }),
    types: Object.entries(CARRIERS).map(([key, c]) => item(`Draagprofiel ${key}`, { bd: c.d, dd: c.h }, [key, `${nl(c.d)}x${nl(c.h)}`, 'drager', 'stijl lamellenwand'], slug(key), `Carrier ${key}`, { shape: shapeOf({ drager: c.regions[0] }) })),
    preview: 'st-0440', sources: [from('lamellenwanden/'), DRAWN], colours: { drager: LIGHT }, note: `${DRAWINGS} Grootste verticale overspanning volgens de productpagina, ongeveer: ST-0195 600 mm, ST-0440 en ST-0460 1500 mm, ST-0995 2800 mm, ST-1250 3600 mm.`,
  }),
];

// --- Louvre walls ----------------------------------------------------------------------------------
// Series: blade, pitches, greatest span at 800 Pa and the width of the holder.
const SERIES = [
  ['ST-033-01', [33.3], 800, 30], ['ST-033-CLOSE', [33.3], 1400, 30], ['ST-033-PERFO', [33.3], 1400, 30], ['ST-033-08', [33.3], 950, 30], ['ST-033-V', [33.3], 800, 30],
  ['ST-050-00', [50, 75, 100], 1200, 28], ['ST-050-CLOSE', [50], 2100, 28], ['ST-050-PERFO', [50], 2100, 28], ['ST-050-HF', [50, 75], 1050, 28], ['ST-050-W', [50], 1420, 34], ['ST-050-WS', [50], 950, 28],
  ['ST-060-HF', [60], 650, 28], ['ST-066-01', [66, 100, 132], 1600, 28], ['ST-066-CLOSE', [66], 2300, 28], ['ST-066-06', [66, 100], 1500, 28], ['ST-066-PERFO', [66], 2300, 28], ['ST-066-V', [66], 1650, 28], ['ST-066-PLANO', [66], 800, 28],
  ['ST-120', [120, 180, 240], 2300, 28], ['ST-096', [100], 1200, 28], ['ST-130', [100], 1800, 28], ['ST-150-DAC', [150], 2400, 28],
];
const CLOSED = { 'ST-033-CLOSE': 'dicht', 'ST-050-CLOSE': 'dicht', 'ST-066-CLOSE': 'dicht', 'ST-033-PERFO': 'geperforeerd', 'ST-050-PERFO': 'geperforeerd', 'ST-066-PERFO': 'geperforeerd' };
/** The holder beside a blade: the real one where it is known, else a plain bracket behind the blade. */
const heldBy = (b) => (b.holder ? { loops: moved(HOLDERS[b.holder].regions[0], ...b.at), back: b.at[0] + HOLDERS[b.holder].d } : { loops: [[[b.d, b.h * 0.12], [b.d + 3, b.h * 0.12], [b.d + 3, b.h * 0.88], [b.d, b.h * 0.88]]], back: b.d + 3 });
const WALL = [LH, LD, S, size('ov', 'L_max', 'Grootste overspanning bij 800 Pa', 'Largest span at 800 Pa'), size('hb', 'b_h', 'Breedte lamelhouder', 'Width of the blade holder'), size('bd', 'b_d', 'Breedte drager', 'Carrier width'), size('dd', 'd_d', 'Diepte drager', 'Carrier depth'), no('ga', 'ga', 'Insectengaas', 'Insect mesh'), N, many('ns', 'n_s', 'Aantal vakken', 'Number of bays')];
const COUNTS = [{ parameter: 'n', expression: fit('h', 'lh', 's') }, { parameter: 'ns', expression: 'max(1, round((b - bd) / ov + 0.499))' }];
const bearing = [
  along('houder', 'houder', { count: 'n', rise: 's', x0: '(bd - hb) / 2', length: 'hb', countX: 'ns + 1', stepX: '(b - bd) / ns' }),
  pose('drager-plaats', { countX: 'ns + 1', stepX: '(b - bd) / ns' }), on('drager-plaats', standing('drager', 'drager', { length: 'h' })),
  pose('gaas-plaats', { countX: only('ga') }), on('gaas-plaats', box('gaas', [0, 'b'], ['dd', 'dd + 1'], [0, 'h'], ALU)),
];
const MOUNTS = [['ST-0440', ''], ['ST-0995', ', diepe drager', ', deep carrier']];
const wallType = (key, b, s, ov, hb, words, loops, back, extra = {}) => MOUNTS.map(([mount, dutch, english = dutch]) => {
  const c = CARRIERS[mount]; const name = `Lamellenwand ${NAMES[key] ?? key}, steek ${nl(Math.floor(s))}${dutch}`;
  return item(name, { lh: b.h, ld: b.d, s, ov, hb, bd: c.d, dd: c.h }, [NAMES[key] ?? key, key, `drager ${mount}`, 'gevelrooster', ...words], slug(`${NAMES[key] ?? key}-${Math.floor(s)}-${mount.slice(3)}`), `Louvre wall ${NAMES[key] ?? key}, pitch ${nl(Math.floor(s))}${english}`, { article: NAMES[key] ?? key, shape: shapeOf({ lamel: moved(loops, -back), drager: c.regions[0], ...extra }) });
});
const WALLS = [
  make('lamellenwand', ['Storax lamellenwand', 'Storax louvre wall'], ['Doorgaande aluminium lamellen met clips op staande dragers, als gevel die lucht doorlaat of als dichte bekleding.', 'Continuous aluminium blades clipped to upright carriers, as a facade that lets air through or as closed cladding.'], 'wall', {
    parameters: [...area(3000, 2500), ...WALL], formulas: COUNTS, nodes: [along('lamel', 'lamel', { count: 'n', rise: 's', length: 'b' }), bearing],
    types: SERIES.flatMap(([key, pitches, ov, hb]) => { const b = bladeOf(key); const { loops, back } = heldBy(b); return pitches.flatMap((s) => wallType(key, b, s, ov, hb, [CLOSED[key]].filter(Boolean), b.regions[0], back, { houder: moved(loops, -back) })); }),
    preview: 'st-050-00-50-0440', colours: { lamel: SATIN, houder: GREY, drager: LIGHT, gaas: GAUZE }, sources: [from('lamellenwanden/', 'De maten, de steek en de overspanning'), DRAWN],
    note: `${DRAWINGS} De dragers staan zo dat de lamel nergens verder overspant dan de fabrikant bij 800 Pa toestaat; reken een echte wand door. Een drager ST-0440 overspant verticaal ongeveer 1500 mm, een ST-0995 ongeveer 2800 mm. Bij ST-050-W, ST-096, ST-130, ST-066-PLANO en ST-150-DAC is de houder een vereenvoudigde strip. Boven- en onderlamel zijn niet getekend; de perforatie ook niet.`,
  }),
];
const quietBlade = (key, k, d, h) => { const q = QUIET[key]; return { d, h, shell: moved(q.shell[0], 0, 0, k[0], k[1]), wool: moved(q.wool[0], 0, 0, k[0], k[1]) }; };
const [AC, ACS] = [QUIET['ST-060-AC'], QUIET['ST-150-ACS']];
const HUSHED = [['ST-060-AC', quietBlade('ST-060-AC', [1, 1], AC.d, AC.h), 60, 1700, 28, 'Rw 6 dB'], ['ST-150-ACS', quietBlade('ST-150-ACS', [1, 1], ACS.d, ACS.h), 150, 2800, 34, 'Rw 11 dB'], ['ST-150-ACL', quietBlade('ST-150-ACS', [222 / ACS.d, 328 / ACS.h], 222, 328), 150, 2700, 34, 'Rw 15 dB']];
WALLS.push(make('lamellenwand-akoestisch', ['Storax akoestische lamellenwand', 'Storax acoustic louvre wall'], ['Lamellenwand met holle lamellen vol minerale wol, die lucht doorlaat en geluid dempt.', 'Louvre wall of hollow blades filled with mineral wool that lets air through and absorbs sound.'], 'wall', {
  parameters: [...area(3000, 2500, 400), ...WALL], formulas: COUNTS, nodes: [along('lamel', 'lamel', { count: 'n', rise: 's', length: 'b' }), along('wol', 'wol', { count: 'n', rise: 's', length: 'b' }, WOOL), bearing],
  types: HUSHED.flatMap(([key, b, s, ov, hb, rw]) => { const { loops, back } = heldBy(b); return wallType(key, b, s, ov, hb, [rw, 'geluiddempend', 'suswand'], b.shell, back, { wol: moved(b.wool, -back), houder: moved(loops, -back) }); }),
  preview: 'st-150-acs-150-0440', colours: { lamel: SATIN, wol: FOAM, houder: GREY, drager: LIGHT, gaas: GAUZE }, sources: [from('lamellenwanden/', 'De maten, de steek, de overspanning en de geluidwering'), DRAWN],
  note: `${DRAWINGS} De lamel van ST-150-ACL is die van ST-150-ACS op de maat van de productpagina. De perforatie aan de binnenkant van de lamel is niet getekend, de houder is een vereenvoudigde strip. Reken een echte wand door.`,
}));

// --- Doors ------------------------------------------------------------------------------------------
const FRONT = (key) => { const b = BLADES[key]; const { loops, back } = heldBy(b); return { lamel: moved(b.regions[0], -back), houder: moved(loops, -back) }; };
const leaf = (i) => {
  const id = (name) => `${name}-${i + 1}`; const w = 'bv'; const x = (a, b) => (i ? [`-(${b})`, a === 0 ? 0 : `-(${a})`] : [a, b]);
  const set = pose(id('vleugel'), i ? { swing: 'v', dx: 'b - fb - 4', countX: only('du') } : { swing: '-v', dx: 'fb + 4' });
  return [set, on(id('vleugel'),
    box(id('deurblad'), x(0, w), [2, '2 + fd'], [10, 'h - fb - 4'], SHEET), box(id('stootplaat'), x(20, `${w} - 20`), ['2 + fd', '3.5 + fd'], [20, 320], ALU),
    along(id('lamel'), 'lamel', { count: 'n', rise: 's', x0: x(2, `${w} - 2`)[0], length: `${w} - 4` }, ALU, { dy: 14 }), along(id('houder'), 'houder', { count: 'n', rise: 's', x0: x(40, 70)[0], length: 30, countX: 3, stepX: `${i ? '-' : ''}(${w} - 110) / 2` }, ALU, { dy: 14 }),
    [0, 1, 2].map((k) => rods(`scharnier-${3 * i + k + 1}`, [[[0, -2, `150 + ${k} * (h - fb - 460) / 2`], [0, -2, `270 + ${k} * (h - fb - 460) / 2`]]], 18, SHEET, 12)),
    i ? [] : [rods(id('kruk'), [[[`${w} - 60`, '2 + fd', 1050], [`${w} - 60`, 'fd + 52', 1050]], [[`${w} - 60`, 'fd + 47', 1050], [`${w} - 190`, 'fd + 47', 1050]]], 20, 'staal-rvs', 12), box(id('slotschild'), [`${w} - 80`, `${w} - 40`], ['2 + fd', '10 + fd'], [930, 1110], 'staal-rvs')])];
};
const DOOR = [['ST-033-01', 33.3], ['ST-050-00', 50], ['ST-066-01', 66]];
const DOORS = [make('trafodeur', ['Storax trafodeur met lamellen', 'Storax transformer room door with louvres'], ['Stalen deur met een bekleding van aluminium lamellen, die wegvalt in een lamellenwand.', 'Steel door clad with aluminium blades, so that it blends into a louvre wall.'], 'door', {
  parameters: [wide('b', 'b', 'Breedte kozijn', 'Frame width', 1200, 800, 4000), wide('h', 'h', 'Hoogte kozijn', 'Frame height', 2500, 1800, 4000), free('fb', 'b_k', 'Breedte kozijnprofiel', 'Frame profile width', 50, 30), free('fd', 'd_v', 'Dikte deurblad', 'Leaf thickness', 60, 40), slope('v', 'β', 'Openingshoek', 'Opening angle', 0, 0, 110), flag('du', 'Dubbele deur', 'Double door'), S, LH, N, { ...many('bv', 'b_v', 'Breedte vleugel', 'Leaf width'), kind: 'length', unit: 'mm' }],
  formulas: [{ parameter: 'n', expression: fit('h - fb - 20', 'lh', 's') }, { parameter: 'bv', expression: '(b - 2 * fb - 8 - if(du, 4, 0)) / if(du, 2, 1)' }],
  nodes: [box('kozijn-1', [0, 'fb'], [0, 'fd + 30'], [0, 'h'], SHEET), box('kozijn-2', ['b - fb', 'b'], [0, 'fd + 30'], [0, 'h'], SHEET), box('kozijn-3', ['fb', 'b - fb'], [0, 'fd + 30'], ['h - fb', 'h'], SHEET), box('dorpel', ['fb', 'b - fb'], [0, 'fd + 2'], [0, 8], ALU), leaf(0), leaf(1)],
  types: DOOR.flatMap(([key, s]) => [false, true].map((du) => item(`Trafodeur ${key}, ${du ? 'dubbel' : 'enkel'}`, { du, s, lh: BLADES[key].h }, [key, 'lamellendeur', 'traforuimte', 'loopdeur', du ? 'dubbele deur' : 'enkele deur'], slug(`${key}-${du ? 'dubbel' : 'enkel'}`), `Transformer room door ${key}, ${du ? 'double' : 'single'}`, { article: `Trafodeur ${key}`, shape: shapeOf(FRONT(key)) }))),
  preview: 'st-050-00-enkel', colours: { lamel: SATIN, houder: GREY, deurblad: GREY, kozijn: GREY, dorpel: LIGHT, stootplaat: LIGHT, scharnier: DARK, kruk: LIGHT, slotschild: LIGHT }, sources: [from('trafodeuren/trafodeuren/', 'De opbouw'), DRAWN],
  note: 'De pagina noemt geen vaste maten: breedte, hoogte, kozijn en dikte van het deurblad zijn voorbeelden. De deur is er ook brandwerend (30 tot 120 minuten) en inbraakwerend. De clips en scharnieren zijn vereenvoudigd.',
})];

// --- Grilles ----------------------------------------------------------------------------------------
const OPENING = [wide('b', 'b', 'Breedte sparing', 'Opening width', 600, 120, 3000), wide('h', 'h', 'Hoogte sparing', 'Opening height', 400, 120, 3000)];
const DP = size('dp', 'd', 'Inbouwdiepte', 'Depth in the wall');
const FL = size('fl', 'f', 'Breedte flens', 'Flange width');
const DROP = '0.75 * s';
const count = (inn = 2, high = 'h', rise = `${DROP} + 8`) => ({ parameter: 'n', expression: fit(`${high} - ${2 * inn}`, rise, 's') });
/** Z-shaped blades in a frame, from y0 over the depth dy. */
const zeds = (id, y0, dy, inn = 2, { high = 'h', t = 1.5, material = ALU } = {}) => row(id, weather(y0, `${start(inn, `${high} - ${2 * inn}`, `${DROP} + 8`, 's')} + 4`, dy, DROP, 4, t), { count: 'n', rise: 's', x0: inn + 1.5, length: `b - ${2 * inn + 3}` }, material);
const gauze = (y, inn = 3) => [pose('gaas-plaats', { countX: only('ga') }), on('gaas-plaats', box('gaas', [inn, `b - ${inn}`], [y, `${y} + 1`], [inn, `h - ${inn}`], 'staal-rvs'))];
const GA = { ...no('ga', 'ga', 'Gaas', 'Mesh'), default: { boolean: true } };
const free_ = (v) => `${v}% vrije doorlaat`;
const GCOL = { kader: SATIN, 'kader-huls': SATIN, 'kader-zij': SATIN, 'kader-huls-zij': SATIN, lamel: SATIN, gaas: GAUZE, doos: SATIN };
const grille = (name, values, open, words, page = '') => item(name, values, [name.split(' ')[0], open && free_(open), 'muurrooster', 'ventilatierooster', ...words].filter(Boolean));
const Z_NOTE = 'De lamel is vereenvoudigd tot een z-vorm. De vrije doorlaat in de zoekwoorden is die van de productpagina.';
const boxed = (y0, y1, t = 1.5, id = 'doos') => [box(`${id}-1`, [0, t], [y0, y1], [0, 'h'], ALU), box(`${id}-2`, [`b - ${t}`, 'b'], [y0, y1], [0, 'h'], ALU), box(`${id}-3`, [t, `b - ${t}`], [y0, y1], [0, t], ALU), box(`${id}-4`, [t, `b - ${t}`], [y0, y1], [`h - ${t}`, 'h'], ALU)];
const PAGES_WALL = [from('muurroosters/', 'De steek, de vrije doorlaat en de bekende dieptes')];
const GRILLES = [
  make('muurrooster', ['Storax muurrooster', 'Storax wall grille'], ['Aluminium rooster met een flens, dat in een sparing in de gevel wordt gezet.', 'Aluminium grille with a flange that is set into an opening in the facade.'], 'wall', {
    parameters: [...OPENING, DP, FL, S, GA, N], formulas: [count()], nodes: [frame('kader', { out: 'fl', inn: 0, dp: 'dp', ft: 2, nt: 1.5 }), zeds('lamel', 1, 'dp - 6'), gauze('dp - 3')],
    types: [['ST-411', 29, 33.3, 50], ['ST-412', 29, 20, 39, ['insteekveilig']], ['ST-421', 40, 50, 49], ['ST-427', 40, 50, 47, ['beweegbare lamellen']], ['ST-441', 28.5, 33.3, null, ['afsluitbaar']], ['ST-450', 50, 50, 57], ['ST-452', 55, 66, 41], ['ST-457', 64.5, 75, 52], ['ST-458', 50, 60, 77], ['ST-468-AK-1', 48, 33.3, 29, ['geluiddempend']]].map(([n, dp, s, open, words = []]) => grille(`${n} muurrooster`, { dp, s, fl: 25 }, open, words)),
    colours: GCOL, sources: PAGES_WALL, note: `De inbouwdiepte van ST-411, ST-441, ST-457 en ST-468 is die van de fabrikant; bij de andere is hij aangenomen, net als de breedte van de flens. ${Z_NOTE}`,
  }),
  make('muurrooster-opbouw', ['Storax opbouwrooster', 'Storax surface grille'], ['Aluminium rooster dat op de gevel wordt geschroefd, over de sparing heen.', 'Aluminium grille that is screwed onto the facade, over the opening.'], 'wall', {
    parameters: [...OPENING, size('dp', 'd', 'Dikte', 'Thickness'), S, GA, N], formulas: [count()], nodes: [boxed('-dp', 0), zeds('lamel', '-dp', 'dp - 3'), gauze('-2')],
    types: [['ST-431', 29, 33.3, 50], ['ST-432', 40, 33.3, 50, ['met kader']], ['ST-433', 29, 50, null, ['overdrukrooster']], ['ST-4032', 40, 33.3, null, ['afsluitbaar']], ['ST-434', 29, 33.3, null]].filter(([n]) => n !== 'ST-434').map(([n, dp, s, open, words = []]) => grille(`${n} opbouwrooster`, { dp, s }, open, words)),
    colours: GCOL, sources: PAGES_WALL, note: `De dikte van ST-431 is die van de fabrikant, de andere zijn aangenomen. ${Z_NOTE}`,
  }),
  make('muurrooster-rond', ['Storax rond muurrooster', 'Storax round wall grille'], ['Rond aluminium rooster met horizontale lamellen, in of op de gevel.', 'Round aluminium grille with horizontal blades, in or on the facade.'], 'wall', {
    parameters: [wide('D', 'D', 'Diameter', 'Diameter', 400, 150, 1000), size('dp', 'd', 'Diepte', 'Depth'), size('fl', 'f', 'Breedte flens', 'Flange width', { minimum: 0 }), S, N], formulas: [{ parameter: 'n', expression: 'min(48, max(1, round((D - 12) / s - 0.5)))' }],
    nodes: [node('ring', 'turn', { section: [['-2', 'D / 2 - 2'], ['dp', 'D / 2 - 2'], ['dp', 'D / 2'], [0, 'D / 2'], [0, 'D / 2 + fl + 0.1'], ['-2', 'D / 2 + fl + 0.1']] }, { material: ALU, axis: 'y' }),
      ...Array.from({ length: 48 }, (_, i) => { const z = `(${i} - (n - 1) / 2) * s`; const half = `sqrt(max(400, (D / 2 - 3) * (D / 2 - 3) - (max(${z} + 0.4 * s, -(${z}) + 0.4 * s)) * (max(${z} + 0.4 * s, -(${z}) + 0.4 * s))))`; return [pose(`lamel-plaats-${i + 1}`, { countX: only(`${i} < n`), dz: z }), on(`lamel-plaats-${i + 1}`, sideways(`lamel-${i + 1}`, [[[1, '-0.4 * s'], ['dp - 4', '0.4 * s - 1.5'], ['dp - 4', '0.4 * s'], [1, '1.5 - 0.4 * s']]], `-(${half})`, `2 * ${half}`, ALU))]; })],
    types: [['ST-411-R', 29, 33.3, 25, 40.5], ['ST-412-R', 29, 20, 25, 39, ['insteekveilig']], ['ST-421-R', 40, 50, 25, 47], ['ST-431-R', 29, 33.3, 0, 40.5, ['opbouw']]].map(([n, dp, s, fl, open, words = []]) => grille(`${n} rond muurrooster`, { dp, s, fl }, nl(open), words)),
    colours: { ring: SATIN, lamel: SATIN }, sources: PAGES_WALL, note: `De diepte van ST-411-R en ST-431-R is overgenomen van het rechte rooster, de andere zijn aangenomen. ${Z_NOTE}`,
  }),
  make('muurrooster-verticaal', ['Storax rooster met verticale lamellen', 'Storax grille with vertical blades'], ['Aluminium rooster met staande lamellen die regen of zand tegenhouden.', 'Aluminium grille with upright blades that stop rain or sand.'], 'wall', {
    parameters: [...OPENING, DP, FL, S, GA, N], formulas: [{ parameter: 'n', expression: fit('b - 6', '0.8 * s', 's') }],
    nodes: [frame('kader', { out: 'fl', inn: 0, dp: 'dp', ft: 2, nt: 1.5 }), pose('lamel-plaats', { countX: 'n', stepX: 's', dx: start(3, 'b - 6', '0.8 * s', 's') }), on('lamel-plaats', upright('lamel', [[[0, 1], [1.5, 1], ['0.75 * s', 'dp / 2'], ['0.75 * s', 'dp / 2 + 1.5'], [1.5, 'dp - 5'], [0, 'dp - 5'], ['0.75 * s - 2', 'dp / 2 + 0.75']]], 2, 'h - 4', ALU)), gauze('dp - 3')],
    types: [['ST-480', 60, 60, 76], ['ST-481', 50, 50, 60], ['ST-491', 40, 33.3, 26], ['ST-468-SA', 85, 85, 29, ['zandvangrooster']]].map(([n, dp, s, open, words = []]) => grille(`${n} verticaal rooster`, { dp, s, fl: 25 }, open, words)),
    colours: GCOL, sources: PAGES_WALL, note: 'De inbouwdiepte, de flens en de v-vorm van de lamel zijn aangenomen. De vrije doorlaat in de zoekwoorden is die van de productpagina.',
  }),
  make('kozijnrooster', ['Storax kozijnrooster', 'Storax frame grille'], ['Aluminium rooster dat in plaats van glas in de sponning van een kozijn wordt gezet.', 'Aluminium grille that is set into the rebate of a frame instead of glass.'], 'wall', {
    parameters: [...OPENING, size('dp', 'd', 'Diepte', 'Depth'), wide('gg', 'g', 'Dikte in de sponning', 'Thickness in the rebate', 24, 6, 60), S, flag('is', 'Geïsoleerd paneel erachter', 'Insulated panel behind'), GA, N], formulas: [count(25)],
    nodes: [box('rand-1', [0, 25], [0, 'gg'], [0, 'h'], ALU), box('rand-2', ['b - 25', 'b'], [0, 'gg'], [0, 'h'], ALU), box('rand-3', [25, 'b - 25'], [0, 'gg'], [0, 25], ALU), box('rand-4', [25, 'b - 25'], [0, 'gg'], ['h - 25', 'h'], ALU), row('lamel', weather('gg / 2 - dp / 2', `${start(25, 'h - 50', `${DROP} + 8`, 's')} + 4`, 'dp', DROP, 4, 1.5), { count: 'n', rise: 's', x0: 25, length: 'b - 50' }, ALU),
      [pose('gaas-plaats', { countX: only('ga') }), on('gaas-plaats', box('gaas', [25, 'b - 25'], ['gg / 2 + dp / 2 + 1', 'gg / 2 + dp / 2 + 2'], [25, 'h - 25'], 'staal-rvs'))], pose('paneel-plaats', { countX: only('is') }), on('paneel-plaats', box('paneel', [25, 'b - 25'], ['gg / 2 + dp / 2 + 3', 'gg / 2 + dp / 2 + 33'], [25, 'h - 25'], 'isolatie-pir'))],
    types: [['ST-414', 29, 33.3, 50], ['ST-414-VA', 29, 33.3, null, ['afsluitbaar']], ['ST-414-THF', 29, 33.3, 50, ['geïsoleerd'], true], ['ST-415', 29, 20, 39, ['insteekveilig']], ['ST-415-VA', 29, 20, null, ['afsluitbaar', 'insteekveilig']], ['ST-424', 40, 50, 49], ['ST-427-GL', 60, 100, 53, ['beweegbare lamellen']]].map(([n, dp, s, open, words = [], is = false]) => grille(`${n} kozijnrooster`, { dp, s, is }, open, ['glasrooster', ...words])),
    colours: { rand: SATIN, lamel: SATIN, gaas: GAUZE, paneel: WHITE }, sources: [from('kozijnroosters/', 'De steek en de vrije doorlaat')], note: `De diepte, de rand en de dikte van het paneel zijn aangenomen; stel de dikte in de sponning in op het glas ernaast. ${Z_NOTE}`,
  }),
  make('rooster-akoestisch', ['Storax akoestisch rooster', 'Storax acoustic grille'], ['Diep rooster met holle lamellen vol minerale wol, dat lucht doorlaat en geluid dempt.', 'Deep grille with hollow blades filled with mineral wool that lets air through and absorbs sound.'], 'wall', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 1200, 300, 3000), wide('h', 'h', 'Hoogte', 'Height', 1200, 300, 3000), size('dp', 'd', 'Diepte', 'Depth'), size('lh', 'h_l', 'Hoogte lamel', 'Blade height'), S, GA, N], formulas: [{ parameter: 'n', expression: 'max(1, round((h - lh) / s - 0.5) + 1)' }],
    nodes: [boxed(0, 'dp + 6', 2), along('lamel', 'lamel', { count: 'n', rise: 's', x0: 2, length: 'b - 4' }, ALU, { dz: '(h - lh - (n - 1) * s) / 2' }), along('wol', 'wol', { count: 'n', rise: 's', x0: 2, length: 'b - 4' }, WOOL, { dz: '(h - lh - (n - 1) * s) / 2' }), gauze('dp + 4')],
    types: [['ST-445-86', 'ST-060-AC', 64, 69, 60, 34], ['ST-448-150', 'ST-150-ACS', 144, 220, 150, 34], ['ST-448-225', 'ST-150-ACS', 219, 309, 150, 34], ['ST-448-300', 'ST-150-ACS', 294, 398, 150, 34], ['ST-449-150', 'ST-150-ACS', 144, 220, 170, 37], ['ST-449-225', 'ST-150-ACS', 219, 309, 170, 37]].map(([n, key, d, h, s, open]) => { const q = quietBlade(key, [d / QUIET[key].d, h / QUIET[key].h], d, h); return item(`${n} akoestisch rooster`, { dp: d, lh: h, s }, [n, free_(open), 'suskast', 'geluiddempend rooster', 'muurrooster'], slug(n), `${n} acoustic grille`, { article: n, shape: shapeOf({ lamel: q.shell, wol: q.wool }) }); }),
    preview: 'st-448-150', colours: { ...GCOL, wol: FOAM }, sources: [from('akoestisch/', 'De steek en de vrije doorlaat'), DRAWN], note: 'De buitenmaat van de lamel van ST-448-150 en -225 komt uit de tekeningen; die van ST-448-300 is daaruit afgeleid. De vorm is die van de lamel ST-150-ACS op maat.',
  }),
  make('rooster-inbraakwerend', ['Storax inbraakwerend rooster', 'Storax burglar-resistant grille'], ['Stevig rooster met stalen staven achter de lamellen, in weerstandsklasse 2, 3 of 4.', 'Heavy grille with steel bars behind the blades, in resistance class 2, 3 or 4.'], 'wall', {
    parameters: [...OPENING, DP, size('fl', 'f', 'Breedte flens', 'Flange width', { minimum: 0 }), S, N], formulas: [count()],
    nodes: [frame('kader', { out: 'fl + 0.1', inn: 0, dp: 'dp', ft: 3, nt: 3 }), zeds('lamel', 1, 'dp - 14', 2, { t: 2 }), pose('staaf-plaats', { countX: 'max(1, round(b / 100)) - 1', stepX: 'b / max(1, round(b / 100))', dx: 'b / max(1, round(b / 100))' }), on('staaf-plaats', rods('staaf', [[[0, 'dp - 6', 3], [0, 'dp - 6', 'h - 3']]], 10, SHEET, 12))],
    types: [['ST-421-RC2', 45, 50, 25, 43], ['ST-424-RC2', 45, 50, 0, 43, ['kozijnrooster']], ['ST-431-RC2', 31, 33.3, 0, 40.5, ['opbouw']], ['ST-421-RC3', 60, 50, 25, 43], ['ST-423-RC4', 70, 50, 25, null]].map(([n, dp, s, fl, open, words = []]) => grille(`${n} inbraakwerend rooster`, { dp, s, fl }, open && nl(open), [n.slice(-3), ...words])),
    colours: { ...GCOL, staaf: DARK }, sources: [from('inbraakwerend/', 'De klasse, de steek en de diepte van ST-431-RC2')], note: `Alleen de diepte van ST-431-RC2 is bekend; de andere dieptes en de staven zijn aangenomen. ${Z_NOTE}`,
  }),
  make('rooster-brandwerend', ['Storax brandwerend rooster', 'Storax fire-resistant grille'], ['Rooster met stroken die bij brand opschuimen en de opening dichtzetten.', 'Grille with strips that swell in a fire and close the opening.'], 'wall', {
    parameters: [...OPENING, free('dp', 'd', 'Dikte', 'Thickness', 50, 20), free('s', 's', 'Steek', 'Pitch', 40, 20), size('t', 't', 'Dikte strook', 'Strip thickness'), { name: 'ei', symbol: 'EI', kind: 'number', unit: 'min', role: 'fixed', names: [{ language: 'nl', text: 'Brandwerendheid' }, { language: 'en', text: 'Fire resistance' }] }, N], formulas: [{ parameter: 'n', expression: fit('h - 20', 't', 's') }],
    nodes: [boxed(0, 'dp', 10), row('strook', square([0, 'dp'], [0, 't']).map(([y, z]) => [y, `${z} + ${start(10, 'h - 20', 't', 's')}`]), { count: 'n', rise: 's', x0: 10, length: 'b - 20' }, 'generiek'), row('regel', square(['dp / 2 - 3', 'dp / 2 + 3'], [10, 'h - 10']), { count: 1, x0: 'b / 2 - 3', length: 6 }, 'generiek')],
    types: [['ST-464', 60, 51], ['G8HP', 120, 80], ['G8HB', 60, 80], ['G8H', 60, 76], ['BW120', 120, null]].map(([n, ei, open]) => grille(`${n} brandwerend rooster`, { ei, t: open ? round(40 * (1 - open / 100)) : 10 }, open, [`${ei} minuten`, 'brandwerend'])),
    preview: 'g8hp-brandwerend-rooster', colours: { strook: [0.32, 0.3, 0.28, 0.2], regel: [0.32, 0.3, 0.28, 0.2], doos: GREY }, sources: [from('brandwerend/', 'De brandwerendheid en de vrije doorlaat')], note: 'De dikte en de steek zijn aangenomen; de dikte van de stroken is zo gekozen dat de vrije doorlaat klopt.',
  }),
  make('deurrooster', ['Storax deurrooster', 'Storax door grille'], ['Rooster in een deur met een flens aan beide kanten.', 'Grille in a door with a flange on both sides.'], 'wall', {
    parameters: [{ ...OPENING[0] }, { ...OPENING[1], default: { number: 300 } }, wide('dd', 'd', 'Dikte deur', 'Door thickness', 40, 30, 60), S, N], formulas: [count()],
    nodes: [frame('kader', { out: 20, inn: 0, dp: 'dd', ft: 2, nt: 1.5 }), frame('tegenkader', { out: 20, inn: 0, ft: 2, at: 'dd', back: true, neck: false }), zeds('lamel', 2, 'dd - 4')],
    types: [['ST-461', 33.3, 39], ['ST-411-TK', 33.3, null, ['met tegenkader']], ['ST-468-AK-2', 33.3, 29, ['geluiddempend']]].map(([n, s, open, words = []]) => item(`${n} deurrooster`, { s }, [n, open && free_(open), 'overstroomrooster', ...words].filter(Boolean))),
    colours: { ...GCOL, tegenkader: SATIN, 'tegenkader-zij': SATIN }, sources: [from('deurroosters/', 'De steek, de dikte van de deur en de vrije doorlaat')], note: `De flens is aangenomen. ST-461 past in een deur van 30 tot 54 mm. ${Z_NOTE}`,
  }),
  make('dakkap', ['Storax dakkap ST-440', 'Storax roof turret ST-440'], ['Kap op een plat dak met lamellen aan vier kanten, voor toevoer of afvoer van lucht.', 'Turret on a flat roof with blades on four sides, for supply or extract air.'], 'hood', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 700, 300, 900), wide('l', 'l', 'Lengte', 'Length', 900, 300, 1900), wide('h', 'h', 'Hoogte', 'Height', 600, 250, 1000), S, LH, N], formulas: [{ parameter: 'n', expression: fit('h - 145', 'lh', 's') }],
    nodes: [upright('voet', [[[-60, -60], ['b + 60', -60], ['b + 60', 'l + 60'], [-60, 'l + 60']], [[40, 40], [40, 'l - 40'], ['b - 40', 'l - 40'], ['b - 40', 40]]], 0, 3, ALU), upright('opstand', [[[38, 38], ['b - 38', 38], ['b - 38', 'l - 38'], [38, 'l - 38']], [[40, 40], [40, 'l - 40'], ['b - 40', 'l - 40'], ['b - 40', 40]]], 3, 80, ALU), [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => box(`stijl-${i + 1}`, x ? ['b - 40', 'b'] : [0, 40], y ? ['l - 40', 'l'] : [0, 40], [70, 'h - 50'], ALU)),
      node('kap-rand', 'box', { x0: -30, x1: 'b + 30', y0: -30, y1: 'l + 30', z0: 'h - 50', z1: 'h - 20' }, { material: ALU }), pose('kap-plaats', { dx: 'b / 2', dy: 'l / 2' }), on('kap-plaats', node('kap', 'frustum', { b0: 'b + 60', d0: 'l + 60', b1: 'b / 3', d1: 'l / 3', z0: 'h - 20', z1: 'h' }, { material: ALU })),
      [['voor', 0, 0, 0, 'b'], ['rechts', 90, 'b', 0, 'l'], ['achter', 180, 'b', 'l', 'b'], ['links', 270, 0, 'l', 'l']].map(([id, swing, dx, dy, len], i) => [pose(`zijde-${id}`, { swing, dx, dy, dz: start(75, 'h - 145', 'lh', 's') }), on(`zijde-${id}`, along(`lamel-${i + 1}`, 'lamel', { count: 'n', rise: 's', x0: 6, length: `${len} - 12` }))])],
    types: [['11', 'ST-033-01', 33.3], ['21', 'ST-050-00', 50]].map(([n, key, s]) => item(`Dakkap ST-440/${n}`, { s, lh: BLADES[key].h }, [`ST-440/${n}`, 'ventilatiekap', 'lamellenkap', key], `st-440-${n}`, `Roof turret ST-440/${n}`, { shape: shapeOf({ lamel: moved(BLADES[key].regions[0], -4) }) })),
    colours: { lamel: SATIN, kap: SATIN, 'kap-rand': SATIN, stijl: GREY, voet: LIGHT, opstand: LIGHT }, sources: [from('dakkappen/st-440', 'De grootste maten en de steek'), DRAWN], note: 'De grootste maat is 900 x 1900 en 1000 mm hoog. De vorm van de kap, de stijlen en de voet zijn aangenomen; de lamellen lopen op de hoeken door elkaar.',
  }),
];

// --- Solar shading ------------------------------------------------------------------------------------
const AERO = DATA.others.aero;
const aero = (c, t) => { const [d, h] = [AERO.d, AERO.h]; const skin = moved(AERO.regions[0], -c / 2, -t / 2, c / d, t / h); return skin; };
const plano = (c, t) => { const r = Math.min(3, t / 4); const wall = 1.8; const ring = (x, z, q) => [[-x + q, -z], [x - q, -z], [x, -z + q], [x, z - q], [x - q, z], [-x + q, z], [-x, z - q], [-x, -z + q]].map((p) => p.map(round)); return [ring(c / 2, t / 2, r), ring(c / 2 - wall, t / 2 - wall, r)]; };
/** A curved clip-on blade: an arc c wide and t deep, 1.2 thick, with a bead at both ends. */
const curved = (c, t) => { const r = (c * c) / (8 * t) + t / 2; const a = Math.asin(c / 2 / r); const at = (q, k) => { const u = -a + (2 * a * q) / 24; return [round(k * Math.sin(u)), round(k * Math.cos(u) - r + t / 2)]; }; return [[...Array.from({ length: 25 }, (_, i) => at(i, r)), ...Array.from({ length: 25 }, (_, i) => at(24 - i, r - 1.2))].reverse()]; };
const shade = (name, loops, c, t, s, ov, words) => item(name, { c, t, s, ov }, [`${c}x${t}`, 'zonwering', 'zonlamel', ...words], slug(name), name, { shape: shapeOf({ lamel: loops }) });
const SUN = [
  make('zonwering-lamel', ['Storax zonwering met lamellen', 'Storax louvre sun shading'], ['Vaste of draaibare aluminium lamellen voor of boven een raam, op consoles of staande dragers.', 'Fixed or turning aluminium blades in front of or above a window, on brackets or upright carriers.'], 'sun', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 3000, 500, 9000), { ...free('n', 'n', 'Aantal lamellen', 'Number of blades', 5, 1), kind: 'integer', unit: '1', maximum: 60 }, size('c', 'c', 'Breedte lamel', 'Blade width'), size('t', 't', 'Dikte lamel', 'Blade thickness'), free('s', 's', 'Steek', 'Pitch', 133, 40), slope('a', 'α', 'Stand van de lamel', 'Angle of the blade', 35, 0, 90), no('st', 'st', 'Staand voor de gevel', 'Upright in front of the facade'), size('ov', 'L', 'Grootste vakmaat', 'Largest bay'), many('ns', 'n_s', 'Aantal vakken', 'Number of bays')].map((p) => (p.name === 's' ? S : p)),
    formulas: [{ parameter: 'ns', expression: 'max(1, round((b - 10) / ov + 0.499))' }],
    nodes: [own('lamel-vorm', 'lamel', { angle: '-a', dy: 'if(st, -40 - c / 2, -(n - 0.5) * s)', dz: 'if(st, 0.5 * s, 0)' }), node('lamel', 'row', { count: 'n', x0: 0, length: 'b', step: 'if(st, 0, s)', rise: 'if(st, s, 0)' }, { profile: 'lamel-vorm', material: ALU }),
      pose('luifel-plaats', { countX: 'if(st, 0, ns + 1)', stepX: '(b - 10) / ns' }), on('luifel-plaats', box('console', [0, 10], ['-(n * s)', 0], ['-c / 2 - 8', '-c / 2 + 32'], ALU), box('gevelplaat', [-35, 45], [-10, 0], ['-c / 2 - 60', '-c / 2 + 90'], ALU)),
      pose('luifelclip-plaats', { countX: 'if(st, 0, ns + 1)', stepX: '(b - 10) / ns', countY: 'n', stepY: 's', dy: '-(n - 0.5) * s' }), on('luifelclip-plaats', facing('clip', [[[1, '-c / 2 + 32'], [9, '-c / 2 + 32'], [9, 0], [1, 0]]], -12, 24, ALU)),
      pose('stijl-plaats', { countX: only('st', 'ns + 1'), stepX: '(b - 40) / ns' }), on('stijl-plaats', box('stijl', [0, 40], [-40, 0], [0, 'n * s'], ALU)), pose('stijlclip-plaats', { countX: only('st', 'ns + 1'), stepX: '(b - 40) / ns', countZ: 'n', stepZ: 's', dz: '0.5 * s' }), on('stijlclip-plaats', box('stijlclip', [12, 28], ['-44 - c / 2', -40], [-6, 6], ALU))],
    types: [...[[96, 16, 100], [130, 22, 133], [176, 30, 180]].map(([c, t, s]) => shade(`Sunclips STE-${c}`, curved(c, t), c, t, s, 1200, ['Sunclips', 'cassette'])), ...[[100, 25], [125, 32], [150, 32], [200, 35], [250, 42], [300, 50], [400, 60], [480, 80]].map(([c, t]) => shade(`Icarus Aero ST-ICA-${c}`, aero(c, t), c, t, c, 1500 + 5 * c, ['ellipsvormig', 'vleugellamel'])), ...[[60, 10], [150, 30], [200, 30], [200, 40], [300, 40]].map(([c, t]) => shade(`Icarus Plano ST-ICP-${c}/${t}`, plano(c, t), c, t, c === 60 ? 70 : c, 1000 + 5 * c, ['rechthoekige lamel']))],
    preview: 'icarus-aero-st-ica-200', colours: { lamel: SATIN, console: GREY, gevelplaat: GREY, clip: GREY, stijl: GREY, stijlclip: GREY }, sources: [from('icarus-lamellen/icarus-aero/', 'De breedte en de dikte van Icarus Aero'), from('icarus-lamellen/icarus-plano/', 'De breedte en de dikte van Icarus Plano'), from('sunclips-lamellen/', 'De breedte van Sunclips'), DRAWN],
    note: 'De doorsnede van Icarus Aero is die van de lamel van 150 mm, op maat. Die van Sunclips is een boog; de dikte van STE-96 en STE-176 is aangenomen. De steek is alleen bij STE-130 die van de fabrikant. De grootste vakmaat, de consoles, de stijlen en de clips zijn aangenomen: reken ze door.',
  }),
  make('loggiapaneel', ['Storax Loggialu, schuifpaneel', 'Storax Loggialu sliding panel'], ['Schuivend of vast zonweringspaneel met vaste lamellen in een aluminium kader.', 'Sliding or fixed shading panel with fixed blades in an aluminium frame.'], 'sun', {
    parameters: [wide('b', 'b', 'Breedte paneel', 'Panel width', 1000, 500, 1500), wide('h', 'h', 'Hoogte paneel', 'Panel height', 2500, 800, 3500), size('dk', 'd', 'Diepte kader', 'Frame depth'), S, flag('sc', 'Schuivend', 'Sliding'), wide('u', 'u', 'Verschuiving', 'Travel', 0, 0, 1500), N], formulas: [{ parameter: 'n', expression: fit('h - 140', 36, 's') }],
    nodes: [pose('paneel', { dx: 'if(sc, u, 0)' }), on('paneel', box('kader-1', [0, 50], ['-dk', 0], [0, 'h'], ALU), box('kader-2', ['b - 50', 'b'], ['-dk', 0], [0, 'h'], ALU), box('kader-3', [50, 'b - 50'], ['-dk', 0], [0, 70], ALU), box('kader-4', [50, 'b - 50'], ['-dk', 0], ['h - 70', 'h'], ALU),
      along('lamel', 'lamel', { count: 'n', rise: 's', x0: 50, length: 'b - 100' }, ALU, { angle: 46, dy: '-dk / 2', dz: `${start(70, 'h - 140', 36, 's')} + 18` })),
      pose('rol-plaats', { dx: 'if(sc, u, 0)', countX: only('sc') }), on('rol-plaats', [0, 1].map((i) => [box(`rolwagen-${i + 1}`, i ? ['b - 190', 'b - 120'] : [120, 190], ['-dk / 2 - 15', '-dk / 2 + 15'], ['h + 24', 'h + 46'], ALU), rods(`hangbout-${i + 1}`, [[[i ? 'b - 155' : 155, '-dk / 2', 'h'], [i ? 'b - 155' : 155, '-dk / 2', 'h + 26']]], 10, 'staal-rvs', 10)])),
      pose('rail-plaats', { countX: only('sc') }), on('rail-plaats', sideways('bovenrail', [[['-dk / 2 - 24', 'h + 15'], ['-dk / 2 - 8', 'h + 15'], ['-dk / 2 - 8', 'h + 18'], ['-dk / 2 - 21', 'h + 18'], ['-dk / 2 - 21', 'h + 52'], ['-dk / 2 + 21', 'h + 52'], ['-dk / 2 + 21', 'h + 18'], ['-dk / 2 + 8', 'h + 18'], ['-dk / 2 + 8', 'h + 15'], ['-dk / 2 + 24', 'h + 15'], ['-dk / 2 + 24', 'h + 55'], ['-dk / 2 - 24', 'h + 55']]], -20, '2 * b + 40', ALU), sideways('onderrail', [[['-dk / 2 - 15', -30], ['-dk / 2 + 15', -30], ['-dk / 2 + 15', -27], ['-dk / 2 + 5', -27], ['-dk / 2 + 5', -4], ['-dk / 2 - 5', -4], ['-dk / 2 - 5', -27], ['-dk / 2 - 15', -27]]], -20, '2 * b + 40', ALU))],
    types: [40, 60].flatMap((dk) => [true, false].map((sc) => item(`Loggialu Plano ${dk}, ${sc ? 'schuivend' : 'vast'}`, { dk, s: 50, sc }, ['Loggialu', 'schuifluik', 'zonweringspaneel', `kader ${dk} mm`], `plano-${dk}-${sc ? 'schuivend' : 'vast'}`, `Loggialu Plano ${dk}, ${sc ? 'sliding' : 'fixed'}`, { article: 'Loggialu Plano', shape: shapeOf({ lamel: plano(33, 16) }) }))),
    colours: { kader: SATIN, lamel: SATIN, bovenrail: GREY, onderrail: GREY, rolwagen: DARK, hangbout: LIGHT }, sources: [from('loggia/loggialu-plano/', 'Het kader, de steek, de lamel en de hoek')], note: 'Een kader van 40 mm diep is er tot 3000 mm hoog, een van 60 mm tot 3500 mm. De lamel is 33 x 16 mm, staat onder 46 graden en overspant tot 1200 mm. De breedte van de stijlen en de rails zijn aangenomen.',
  }),
];

export const FAMILIES = tidy([...LOOSE, ...WALLS, ...DOORS, ...GRILLES, ...SUN]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-storax.mjs')) writeFamilies(FAMILIES);
