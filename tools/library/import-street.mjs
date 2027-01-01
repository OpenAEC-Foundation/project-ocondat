// Makes the traffic lights, signs, barriers, lighting columns and street furniture, and the
// kerbs of a maker. Sizes come from the pages and sheets that every component names; the
// rest is assumed and says so.
//   node tools/library/import-street.mjs
// The road runs along x; what faces the traffic looks towards -y. The ground is z = 0.
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { T, box, flag, free, mass, node, on, pose, ringOf, size, whole, wide } from './climate.mjs';
import { nlcs } from './src/coding.mjs';
import { bar, facing, knob, plate, post, sideways, upright } from './shapes.mjs';
import { READ } from './import-landscape.mjs';

const REASON = 'De NL-SfB geldt voor gebouwen; dit onderdeel staat in de openbare ruimte.';
const CONCRETE = 'beton-prefab';
const ZINC = 'staal-thermisch-verzinkt';
const ALU = 'metaal-aluminium';
const PLASTIC = 'kunststof';
const WOOD = 'hout';
const GLASS = 'glas';
const own = { name: 'OpenAEC Foundation', consulted: READ, use: 'De vorm en de aangenomen maten' };
export const web = (name, url, use) => ({ name, url, consulted: READ, use });
const part = (folder, category) => (id, name, text, ifc, code, options) => ({
  id, name, text, folder, category, lod: 300, material: ZINC, classification: [IFC(ifc), NLSFB(REASON), nlcs(code)], preview: options.types[0].id, ...options, sources: [...(options.sources ?? []), own], nodes: options.nodes.flat(9),
});
export const traffic = part('verkeer', 'traffic');
const street = part('straatmeubilair', 'street');
const pave = part('verharding', 'paving');
export const made = (manufacturer, article, t) => ({ ...t, product: { manufacturer, article } });
const B = size('b', 'b', 'Breedte', 'Width');
const L = size('l', 'l', 'Lengte', 'Length');
const DP = size('l', 'l', 'Diepte', 'Depth');
const H = size('h', 'h', 'Hoogte', 'Height');
const D = size('d', 'd', 'Diameter', 'Diameter');
const both = (f) => [-1, 1].map(f);
const turned = (angle, r) => [`${Math.cos((angle * Math.PI) / 180).toFixed(5)} * (${r})`, `${Math.sin((angle * Math.PI) / 180).toFixed(5)} * (${r})`];
const at = ([x, z], dx, dz) => [`${dx} + ${x}`, `${dz} + ${z}`];
const ASSUMED = 'De maten zijn gangbare maten en aangenomen; kijk voor een bestelling bij de leverancier.';
const RED = [0.75, 0.08, 0.09, 0.2];
const AMBER = [0.96, 0.6, 0.05, 0.2];
const GREEN = [0.05, 0.62, 0.32, 0.2];
const BLACK = [0.07, 0.07, 0.08, 0.3];
const WHITE = [0.95, 0.95, 0.94, 0.2];
const GREY = [0.62, 0.64, 0.63, 0.3];
const BLUE = [0.05, 0.25, 0.58, 0.2];
const YELLOW = [0.95, 0.76, 0.05, 0.2];
const PINE = [0.12, 0.24, 0.2, 0.3];
const LIGHT_GREY = [0.86, 0.87, 0.86, 0.3];
const ANTHRACITE = [0.2, 0.22, 0.24, 0.3];

/** HE 160 A round zero, open towards the panels at both sides. */
const HE = [[-80, -76], [80, -76], [80, -67], [3, -67], [3, 67], [80, 67], [80, 76], [-80, 76], [-80, 67], [-3, 67], [-3, -67], [-80, -67]];
/** A long part with its section as the drawing. */
const lengthwise = (id, loop, material) => { const loops = { name: 'loops', loops: [loop.map(([x, y]) => ({ x: String(x), y: String(y) }))] }; return [{ id: 'vorm', type: 'outline@1', inputs: [loops] }, node(id, 'piece', { x0: 0, length: 'L', model: true }, { profile: 'vorm', material }), { id: 'doorsnede', type: 'region@1', inputs: [loops, { name: 'material', text: material }] }]; };

const SWARCO = web('Swarco, folder CILANE', 'https://www.swarco.com/sites/default/files/public/documents/Folder%20CILANE%20EN_V6.pdf', 'De lensmaten, de hoogte per aantal lampen en de bevestiging');
const HEADS = web('Swarco, folder verkeerslantaarns', 'https://www.swarco.com/sites/default/files/public/downloads/2019-02/SWARCO_folder_signalgeber_DE_screen_0.pdf', 'De breedte en de diepte van het lamphuis');
const MASTS = web('Informatiebord.nl, universeelmast V225', 'https://www.informatiebord.nl/p/1655/verkeerslichten/verkeersmasten/universeelmast-v225-staal-zwartwit-of-grijs-gelakt-serviceluik/', 'De lengte, de inklemming en de diameters van de mast');
const ASOV = web('Algemene specificaties openbare verlichting 2020', 'https://www.stalenmasten.nl/friksbeheer/wp-content/uploads/2020/02/ASOV2020_versie-2.0_download.pdf', 'De zwart-witte banden, de hoogte van de ligger en het luik');

/** The size of one lamp chamber: width, pitch and depth, by the lens. */
const CHAMBER = { 200: [280, 280, 158], 300: [360, 370, 212] };
/** A signal head: housing, a door, lens and visor per lamp. `x` is its middle, `z` its foot, `y` its back. */
const head = (id, lens, colours, x, y, z) => {
  const [w, p, dp] = CHAMBER[lens];
  const n = colours.length;
  return [
    facing(`huis-${id}`, [rim(w, n * p, 40).map((q) => at(q, x, `${z} + ${(n * p) / 2}`))], `${y} - ${dp}`, dp, PLASTIC),
    colours.map((c, k) => {
      const mid = `${z} + ${(n - k - 0.5) * p}`;
      const arc = Array.from({ length: 17 }, (_, i) => -20 + (220 * i) / 16);
      return [
        knob(`${c}-${id}`, [[`${y} - ${dp + 14}`, 0], [`${y} - ${dp + 9}`, lens / 4], [`${y} - ${dp}`, lens / 2], [`${y} - ${dp - 5}`, lens / 2], [`${y} - ${dp - 5}`, 0]], GLASS, { dx: x, dz: mid }),
        facing(`kap-${id}${k}`, [[...arc.map((a) => at(turned(a, lens / 2 + 14), x, mid)), ...arc.slice().reverse().map((a) => at(turned(a, lens / 2 + 9), x, mid))]], `${y} - ${dp + lens * 0.9}`, lens * 0.9, PLASTIC),
      ];
    }),
  ];
};
/** A rectangle with rounded corners, round zero. */
const rim = (w, h, r) => [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([sx, sy, a]) => [0, 30, 60, 90].map((k) => [sx * (w / 2 - r) + r * Math.cos(((a + k) * Math.PI) / 180), sy * (h / 2 - r) + r * Math.sin(((a + k) * Math.PI) / 180)].map((v) => Number(v.toFixed(2)))));
const RAG = ['rood', 'geel', 'groen'];
const LAMPS = { rood: RED, geel: AMBER, groen: GREEN, huis: BLACK, kap: BLACK };
/** The black foot and the white bands from 600 to 2100 mm above the ground. */
const banded = (id, d, low = 600, count = 5) => [pose(`banden-${id}`, { dz: low, countZ: `${count}`, stepZ: 300 }), ...on(`banden-${id}`, post(`band-${id}`, [[0, `${d} / 2`], [0, `${d} / 2 + 1`], [150, `${d} / 2 + 1`], [150, `${d} / 2`]], ZINC))];
/** A steel column that steps from a thick to a thin tube. */
const stepped = (id, ground, high, step, d1, d2) => post(id, [[`-(${ground})`, 0], [`-(${ground})`, `${d1} / 2`], [step, `${d1} / 2`], [`${step} + 40`, `${d2} / 2`], [high, `${d2} / 2`], [high, 0]], ZINC);
const button = (id, d, z) => [box(`knop-${id}`, [-45, 45], [`-${d} / 2 - 62`, `-${d} / 2`], [z, `${z} + 190`], PLASTIC), knob(`druk-${id}`, [[`-${d} / 2 - 72`, 0], [`-${d} / 2 - 72`, 26], [`-${d} / 2 - 62`, 28], [`-${d} / 2 - 62`, 0]], PLASTIC, { dz: `${z} + 80` })];
const MASTED = { mast: BLACK, band: WHITE, knop: YELLOW, druk: [0.2, 0.2, 0.22, 0.3] };
const ground = (value) => free('g', 'g', 'Onder maaiveld', 'Below ground', value, 200);
const reach = (value, low, high) => wide('u', 'u', 'Uithouder', 'Bracket projection', value, low, high);

const LIGHTS = [
  traffic('swarco-verkeerslantaarn', ['Verkeerslantaarn Swarco', 'Traffic signal head Swarco'], ['Lamphuis met een tot drie led-lampen, lenzen van 200 of 300 mm en zonnekappen.', 'Housing with one to three LED lamps, lenses of 200 or 300 mm and visors.'], 'IfcSignal', 'IE-MEUBILAIR_WEGMEUBILAIR_VERKEERSLICHT', {
    material: PLASTIC, parameters: [size('dl', 'd_l', 'Lens', 'Lens'), { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', names: T('Aantal lampen', 'Number of lamps') }, H],
    nodes: [200, 300].flatMap((lens) => [1, 2, 3].flatMap((n) => [pose(`stand-${lens}-${n}`, { countX: `if(dl == ${lens}, if(n == ${n}, 1, 0), 0)` }), ...on(`stand-${lens}-${n}`, ...head(lens / 10 + n, lens, n === 1 ? ['geel'] : n === 2 ? ['rood', 'groen'] : RAG, 0, 0, 0).flat(9))])),
    types: [[300, 3, 1294], [300, 2, 924], [300, 1, 554], [200, 3, 1029], [200, 2, 749], [200, 1, 469]].map(([dl, n, h]) => made('Swarco', 'CILANE', type(`Verkeerslantaarn CILANE ${n} x ${dl}`, `Signal head CILANE ${n} x ${dl}`, { dl, n, h }, [`${n}x${dl}`, 'verkeerslicht', 'stoplicht', 'VRI', 'seinlantaarn'], `cilane-${n}x${dl}`))),
    colours: LAMPS, sources: [SWARCO, HEADS], note: 'De hoogte in de eigenschappen is die met de beugels van 105 mm, zoals de fabrikant die geeft; getekend is het lamphuis zonder beugels. De breedte en de diepte komen van een zusterreeks van dezelfde fabrikant. De zonnekap is aangenomen.',
  }),
  traffic('verkeerslichtmast', ['Verkeerslicht op mast', 'Traffic light on post'], ['Zwart-witte mast met een driekleurige lantaarn, een onderlicht op ooghoogte en een drukknop.', 'Black and white post with a three-colour signal head, a small repeater at eye level and a push button.'], 'IfcSignal', 'IE-MEUBILAIR_WEGMEUBILAIR_VERKEERSLICHT', {
    parameters: [H, size('d', 'd', 'Diameter voet', 'Diameter at the foot'), size('dt', 'd_t', 'Diameter boven', 'Diameter at the top'), size('dl', 'd_l', 'Lens', 'Lens'), ground(800), { ...flag('knop', 'Met drukknop', 'With push button'), role: 'instance', default: { boolean: true } }, { ...flag('onder', 'Met onderlicht', 'With repeater'), role: 'instance', default: { boolean: true } }],
    nodes: [stepped('mast', 'g', 'h', 2150, 'd', 'dt'), banded(1, 'd'),
      [200, 300].flatMap((lens) => [pose(`stand-${lens}`, { dz: `h - ${3 * CHAMBER[lens][1] + 100} + 1000`, countX: `if(dl == ${lens}, 1, 0)` }), ...on(`stand-${lens}`, ...head(lens / 100, lens, RAG, 0, '-dt / 2 - 105', 0).flat(9), ...[60, 3 * CHAMBER[lens][1] - 100].map((z, i) => box(`beugel-${lens / 10 + i}`, [-20, 20], ['-dt / 2 - 105', 0], [z, z + 40], ALU)), post(`verlengstuk-${lens / 100}`, [[-300, 0], [-300, 38], [`${3 * CHAMBER[lens][1]}`, 38], [`${3 * CHAMBER[lens][1]}`, 0]], ZINC))]),
      pose('klein', { dz: 1500, countX: 'if(onder, 1, 0)' }), ...on('klein', box('huis-9', [-60, 60], ['-d / 2 - 75', '-d / 2'], [0, 345], PLASTIC), ...RAG.map((c, k) => knob(`${c}-9`, [['-d / 2 - 85', 0], ['-d / 2 - 75', 42], ['-d / 2 - 70', 42], ['-d / 2 - 70', 0]], GLASS, { dz: 287 - 115 * k }))),
      pose('bediening', { countX: 'if(knop, 1, 0)' }), ...on('bediening', ...button(1, 'd', 950))],
    types: [[2250, 200], [2250, 300], [3700, 200], [3700, 300]].map(([h, dl]) => type(`Verkeerslicht op mast ${h}, 3 x ${dl}`, `Traffic light on post ${h}, 3 x ${dl}`, { h, dl, d: 133, dt: 102 }, [`3x${dl}`, 'stoplicht', 'verkeersregelinstallatie', 'VRI', 'V225', 'V370'], `h${h}-${dl}`)),
    colours: { ...MASTED, ...LAMPS, verlengstuk: BLACK, beugel: BLACK }, sources: [MASTS, ASOV, SWARCO, HEADS], note: 'De mastlengte, de diameters en de banden komen van de bronnen. De plaats van de lantaarn, het onderlicht en de drukknop is aangenomen.',
  }),
  traffic('verkeerslicht-zweepmast', ['Verkeerslicht aan uithouder', 'Traffic light on cantilever'], ['Hoge mast met een arm boven de rijbaan, een lantaarn met achtergrondschild aan de arm en een lantaarn op de mast.', 'High post with an arm over the carriageway, a signal head with backing board on the arm and one on the post.'], 'IfcSignal', 'IW-VRI_DRAAGCONSTRUCTIE_PAAL', {
    parameters: [wide('h', 'h', 'Hoogte ligger', 'Height of the arm', 6000, 5000, 7000), reach(5000, 2500, 9000), size('d', 'd', 'Diameter mast', 'Post diameter'), size('da', 'd_a', 'Diameter arm', 'Arm diameter'), ground(1500)],
    nodes: [post('mast', [['-g', 0], ['-g', 'd / 2'], ['h - 400', 'd / 2'], ['h + 250', '0.42 * d'], ['h + 260', 0]], ZINC), banded(1, 'd'),
      node('arm', 'turn', { section: [[0, 0], [0, 'da / 2'], ['u', '0.3 * da'], ['u + 10', 0]], dx: 0, dy: 0, dz: 'h' }, { material: ZINC }),
      pose('schild-plek', { dx: 'u - 500', dz: 'h - 1300' }), ...on('schild-plek', facing('schild', [[[-450, -100], [450, -100], [450, 1350], [-450, 1350]]], '-da / 2 - 60', 5, ALU), ...head(1, 300, RAG, 0, '-da / 2 - 61', 70).flat(9), box('beugel-3', [-30, 30], ['-da / 2 - 55', 0], [1250, 1330], ALU)),
      ...head(2, 200, RAG, 0, '-d / 2 - 60', 2300), ...[2400, 3000].map((z, i) => box(`beugel-${i + 1}`, [-20, 20], ['-d / 2 - 60', 0], [z, z + 40], ALU)), ...button(1, 'd', 950)],
    types: [[194, 133], [219, 152]].map(([d, da]) => type(`Verkeerslicht aan uithouder, mast Ø${d}`, `Traffic light on cantilever, post Ø${d}`, { d, da }, [`Ø${d}`, 'zweepmast', 'stoplicht', 'verkeersregelinstallatie', 'VRI', 'peitschenmast'], `d${d}`)),
    colours: { ...MASTED, ...LAMPS, arm: GREY, schild: BLACK, beugel: BLACK }, sources: [ASOV, SWARCO, HEADS], note: 'De ligger op 6000 mm en de banden komen van de specificatie. De diameters, de sterkte en de fundering zijn niet berekend; de doorsneden zijn aangenomen.',
  }),
  traffic('verkeerslicht-portaal', ['Verkeerslichtportaal', 'Traffic light gantry'], ['Portaal over de rijbaan met een lantaarn per rijstrook.', 'Gantry over the carriageway with a signal head for each lane.'], 'IfcSignal', 'IW-VRI_DRAAGCONSTRUCTIE_PORTAAL', {
    parameters: [wide('L', 'L', 'Overspanning', 'Span', 12000, 6000, 25000), wide('h', 'h', 'Hoogte ligger', 'Height of the beam', 6000, 5000, 7000), whole('n', 'n', 'Aantal rijstroken', 'Number of lanes', 3, 1, 6), D, ground(1500)],
    nodes: [both((s, i) => [pose(`voet-${i + 1}`, { dx: `${s} * L / 2` }), ...on(`voet-${i + 1}`, post(`mast-${i + 1}`, [['-g', 0], ['-g', 'd / 2'], ['h + d / 2', 'd / 2'], ['h + d / 2', 0]], ZINC), ...banded(i + 1, 'd'))]), node('ligger', 'turn', { section: [['-L / 2', 0], ['-L / 2', '0.45 * d'], ['L / 2', '0.45 * d'], ['L / 2', 0]], dx: 0, dy: 0, dz: 'h' }, { material: ZINC }),
      pose('stroken', { dx: '-(n - 1) * L / (n + 1) / 2', dz: 'h - 1300', countX: 'n', stepX: 'L / (n + 1)' }), ...on('stroken', facing('schild', [[[-450, -100], [450, -100], [450, 1350], [-450, 1350]]], '-d / 2 - 60', 5, ALU), ...head(1, 300, RAG, 0, '-d / 2 - 61', 70).flat(9), box('beugel', [-30, 30], ['-d / 2 - 55', 0], [1250, 1330], ALU))],
    types: [[219], [273]].map(([d]) => type(`Verkeerslichtportaal Ø${d}`, `Traffic light gantry Ø${d}`, { d }, [`Ø${d}`, 'portaal', 'stoplicht', 'VRI'], `d${d}`)), colours: { ...MASTED, ...LAMPS, ligger: GREY, schild: BLACK, beugel: BLACK }, sources: [ASOV, SWARCO, HEADS], note: 'De ligger op 6000 mm en de banden komen van de specificatie. De sterkte en de fundering zijn niet berekend; de diameters zijn aangenomen.',
  }),
  traffic('drukknopmast', ['Drukknopmast', 'Push button post'], ['Lage mast met een drukknop voor fietsers of voetgangers.', 'Low post with a push button for cyclists or pedestrians.'], 'IfcSwitchingDevice', 'IW-VRI', {
    parameters: [H, D, ground(500)], nodes: [post('mast', [['-g', 0], ['-g', 'd / 2'], ['h - 10', 'd / 2'], ['h', 'd / 2 - 15'], ['h', 0]], ZINC), banded(1, 'd', 500, 2), button(1, 'd', 950)],
    types: [type('Drukknopmast Ø102 x 1300', 'Push button post Ø102 x 1300', { h: 1300, d: 102 }, ['V130', 'drukknoppaal', 'oversteek', 'VRI'], 'v130')], colours: MASTED,
    sources: [web('Informatiebord.nl, drukknopmast V130', 'https://www.informatiebord.nl/p/1656/verkeerslichten/verkeersmasten/drukknopmast-v130-zwartwit-gecoat-met-serviceluik-voor-verkeerslicht/', 'De hoogte en de diameter')], note: 'De inklemming en de knop zijn aangenomen.',
  }),
];

const SIGNS = web('VNVF, bordenboek, maattabellen', 'https://onlinebordenboek.nl/maattabellen', 'De lengten en de diameters van de flespaal');
const POLE = [free('hb', 'h_b', 'Onderkant bord', 'Underside of the sign', 2200, 600), ground(800), { ...flag('paal', 'Met paal', 'With post'), role: 'instance', default: { boolean: true } }];
/** A bottle post up to the top of a sign, and two clamps. */
const poled = (top) => [pose('paal-plek', { countX: 'if(paal, 1, 0)' }), ...on('paal-plek', post('paal', [['-g', 0], ['-g', 38], ['0.5 * hb', 38], ['0.5 * hb + 60', 24], [`hb + ${top}`, 24], [`hb + ${top}`, 0]], ZINC), ...[0.25, 0.75].map((k, i) => box(`klem-${i + 1}`, [-60, 60], [-32, 26], [`hb + ${k} * (${top}) - 15`, `hb + ${k} * (${top}) + 15`], ALU)))];
const face = (id, loop, y, t = 2) => facing(id, [loop], y, t, ALU, 'hb');
const disc = (r, n = 48) => ringOf(r, n, [0, 'd / 2']);
const SIGNED = 'De maten van de borden zijn gangbare maten en aangenomen. De afbeelding op het bord is niet getekend, alleen de vorm en de kleuren.';
const sign = (id, name, text, nodes, parameters, types, colours, height) => traffic(id, name, text, 'IfcSign', 'IE-MEUBILAIR_WEGMEUBILAIR_VERKEERSBORD', { material: ALU, parameters: [...parameters, ...POLE], nodes: [...nodes, poled(height)], types, colours: { paal: GREY, klem: GREY, ...colours }, sources: [SIGNS], note: SIGNED });
const tri = (k) => [['-b / 2', 0], ['b / 2', 0], [0, '0.866 * b']].map(([x, z]) => [`${k} * (${x})`, `0.2887 * b + ${k} * (${z} - 0.2887 * b)`]);
const down = (k) => tri(k).map(([x, z]) => [`-(${x})`, `0.866 * b - (${z})`]);
const BOARDS = [
  sign('verkeersbord-rond', ['Verkeersbord, rond', 'Traffic sign, round'], ['Rond bord met rode rand op een flespaal, zoals een verbod of een maximumsnelheid.', 'Round sign with a red border on a bottle post, as for a prohibition or a speed limit.'], [face('bord', disc('d / 2'), -36, 4), face('vlak', disc('0.4 * d'), -37, 1)], [D],
    [[600], [400], [800], [1000]].map(([d]) => type(`Verkeersbord rond Ø${d}`, `Round traffic sign Ø${d}`, { d }, [`Ø${d}`, 'verbodsbord', 'snelheidsbord', 'RVV'], `d${d}`)), { bord: RED, vlak: WHITE }, 'd'),
  sign('verkeersbord-gebod', ['Gebodsbord, rond', 'Mandatory sign, round'], ['Blauw rond bord op een flespaal, zoals een verplichte rijrichting of een fietspad.', 'Blue round sign on a bottle post, as for a mandatory direction or a cycle path.'], [face('bord', disc('d / 2'), -36, 4), face('vlak', disc('0.48 * d'), -37, 1)], [D],
    [[600], [400], [800], [1000]].map(([d]) => type(`Gebodsbord Ø${d}`, `Mandatory sign Ø${d}`, { d }, [`Ø${d}`, 'verkeersbord', 'fietspad', 'RVV'], `d${d}`)), { bord: WHITE, vlak: BLUE }, 'd'),
  sign('verkeersbord-driehoek', ['Waarschuwingsbord', 'Warning sign'], ['Driehoekig bord met rode rand op een flespaal, dat voor gevaar waarschuwt.', 'Triangular sign with a red border on a bottle post, that warns of danger.'], [face('bord', tri(1), -36, 4), face('vlak', tri(0.72), -37, 1)], [B],
    [[700], [600], [900], [1100]].map(([b]) => type(`Waarschuwingsbord ${b}`, `Warning sign ${b}`, { b }, [`${b}`, 'verkeersbord', 'gevaar', 'RVV'], `b${b}`)), { bord: RED, vlak: WHITE }, '0.8 * b'),
  sign('verkeersbord-voorrang', ['Voorrangsbord B6', 'Give way sign'], ['Omgekeerde driehoek met rode rand op een flespaal: verleen voorrang.', 'Inverted triangle with a red border on a bottle post: give way.'], [face('bord', down(1), -36, 4), face('vlak', down(0.72), -37, 1)], [B],
    [[700], [600], [900], [1100]].map(([b]) => type(`Voorrangsbord B6 ${b}`, `Give way sign ${b}`, { b }, [`${b}`, 'B6', 'haaientanden', 'verkeersbord', 'RVV'], `b${b}`)), { bord: RED, vlak: WHITE }, '0.8 * b'),
  sign('verkeersbord-stop', ['Stopbord B7', 'Stop sign'], ['Achthoekig rood bord op een flespaal: stop en verleen voorrang.', 'Octagonal red sign on a bottle post: stop and give way.'], [face('bord', eight('0.5'), -36, 4), face('vlak', eight('0.475'), -37, 1)], [B],
    [[600], [800]].map(([b]) => type(`Stopbord B7 ${b}`, `Stop sign ${b}`, { b }, [`${b}`, 'B7', 'verkeersbord', 'RVV'], `b${b}`)), { bord: WHITE, vlak: RED }, 'b'),
  sign('verkeersbord-rechthoek', ['Informatiebord, rechthoekig', 'Information sign, rectangular'], ['Blauw rechthoekig bord op een flespaal, zoals een parkeerplaats of een oversteekplaats.', 'Blue rectangular sign on a bottle post, as for a parking space or a crossing.'], [face('bord', [['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['-b / 2', 'h']], -36, 4), face('vlak', [['12 - b / 2', 12], ['b / 2 - 12', 12], ['b / 2 - 12', 'h - 12'], ['12 - b / 2', 'h - 12']], -37, 1)], [B, H],
    [[600, 600], [400, 600], [600, 900], [900, 600], [800, 1200], [1000, 1500]].map(([b, h]) => type(`Informatiebord ${b} x ${h}`, `Information sign ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'parkeerbord', 'verkeersbord', 'zonebord'], `${b}x${h}`)), { bord: WHITE, vlak: BLUE }, 'h'),
  sign('straatnaambord', ['Straatnaambord', 'Street name sign'], ['Blauw bord met een witte rand voor een straatnaam, op een flespaal.', 'Blue sign with a white border for a street name, on a bottle post.'], [face('bord', [['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['-b / 2', 'h']], -36, 4), face('vlak', [['8 - b / 2', 8], ['b / 2 - 8', 8], ['b / 2 - 8', 'h - 8'], ['8 - b / 2', 'h - 8']], -37, 1)], [B, H],
    [[600, 150], [800, 150], [1000, 200]].map(([b, h]) => type(`Straatnaambord ${b} x ${h}`, `Street name sign ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'naambord'], `${b}x${h}`)), { bord: WHITE, vlak: BLUE }, 'h'),
];
function eight(k) { return Array.from({ length: 8 }, (_, i) => turned(22.5 + 45 * i, `${k} * b * 1.08239`)).map(([x, z]) => [x, `b / 2 + ${z}`]); }

const ROADSIDE = [
  traffic('flespaal', ['Flespaal', 'Bottle post'], ['Stalen paal voor een verkeersbord, onder Ø76 en boven Ø48 mm.', 'Steel post for a traffic sign, Ø76 mm below and Ø48 mm above.'], 'IfcMember', 'IE-MEUBILAIR_WEGMEUBILAIR_PAAL', {
    parameters: [L, size('lo', 'l_1', 'Dikke deel', 'Thick part'), ground(800)], nodes: [post('paal', [['-g', 0], ['-g', 38], ['lo - g - 40', 38], ['lo - g', 24.15], ['l - g', 24.15], ['l - g', 0]], ZINC), bar('anker', [[-150, '-g + 100'], [150, '-g + 100']], 14, ZINC)],
    types: [[3600, 1800], [2000, 1200], [2500, 1200], [3000, 1800], [3900, 2300], [4300, 2300], [4700, 2300]].map(([l, lo]) => type(`Flespaal ${l}`, `Bottle post ${l}`, { l, lo }, [`${l}`, 'bordpaal', 'verkeerspaal', '76/48'], `l${l}`)), sources: [SIGNS], note: 'De inklemming en het grondanker zijn aangenomen.',
  }),
  traffic('verkeerszuil', ['Verkeerszuil, flexibel', 'Traffic bollard, flexible'], ['Kunststof zuil die terugveert na een aanrijding, met reflecterende banden, op een vluchtheuvel.', 'Plastic bollard that springs back after a collision, with reflective bands, on a traffic island.'], 'IfcSign', 'IE-MEUBILAIR_WEGMEUBILAIR_VERKEERSTEKEN', {
    material: PLASTIC, parameters: [H, D, { ...flag('geel', 'Geel', 'Yellow') }], nodes: [post('voet', [[0, 0], [0, 'd / 2 + 45'], [25, 'd / 2 + 40'], [40, 'd / 2'], [40, 0]], PLASTIC), post('zuil', [[40, 0], [40, 'd / 2'], ['h - 25', 'd / 2'], ['h - 7', 'd / 2 - 15'], ['h', 'd / 2 - 50'], ['h', 0]], PLASTIC),
      pose('wit-plek', { dz: 200, countX: 'if(geel, 0, 1)', countZ: 'round((h - 250) / 300 - 0.49)', stepZ: 300 }), ...on('wit-plek', post('wit', [[0, 'd / 2'], [0, 'd / 2 + 1'], [150, 'd / 2 + 1'], [150, 'd / 2']], PLASTIC)), pose('geel-plek', { dz: 200, countX: 'if(geel, 1, 0)' }), ...on('geel-plek', post('gele-band', [[0, 'd / 2'], [0, 'd / 2 + 1'], ['h - 300', 'd / 2 + 1'], ['h - 300', 'd / 2']], PLASTIC))],
    types: [['BB21, zwart/wit', false], ['BB22, geel', true]].map(([n, geel], i) => made('HR Groep', `Flexpost ${n.slice(0, 4)}`, type(`Verkeerszuil ${n}`, `Traffic bollard ${['BB21, black/white', 'BB22, yellow'][i]}`, { h: 1000, d: 160, geel }, ['Flexpost', 'Ø160', 'vluchtheuvel', n.slice(0, 4)], n.slice(0, 4).toLowerCase()))),
    colours: { voet: BLACK, zuil: BLACK, wit: WHITE, 'gele-band': YELLOW }, sources: [web('HR Groep, flexibele verkeerszuil', 'https://hrgroep.nl/producten/borden-en-constructie/verkeerszuilen/flexibele-verkeerszuil.html', 'De diameter, de lengte en de kleuren')], note: 'De voet en de plaats van de banden zijn aangenomen.',
  }),
  traffic('afzetkegel', ['Afzetkegel', 'Traffic cone'], ['Oranje kegel met witte banden voor een tijdelijke afzetting.', 'Orange cone with white bands for a temporary closure.'], 'IfcSign', 'BV-GELEIDECONSTRUCTIE_BEBAKENING', {
    material: PLASTIC, parameters: [H, B], nodes: [box('voet', ['-b / 2', 'b / 2'], ['-b / 2', 'b / 2'], [0, 30], PLASTIC), post('kegel', [[30, 0], [30, '0.36 * b'], ['h', 28], ['h', 0]], PLASTIC), [0.35, 0.65].map((k, i) => { const edge = (f, out) => [`30 + ${f} * (h - 30)`, `0.36 * b + ${f} * (28 - 0.36 * b) + ${out}`]; return post(`band-${i + 1}`, [edge(k, 0), edge(k, 2), edge(k + 0.16, 2), edge(k + 0.16, 0)], PLASTIC); })],
    types: [[500, 280], [750, 400], [1000, 500]].map(([h, b]) => type(`Afzetkegel ${h}`, `Traffic cone ${h}`, { h, b }, [`${h}`, 'pion', 'pylon', 'verkeerskegel'], `h${h}`)), colours: { voet: BLACK, kegel: [0.95, 0.33, 0.06, 0.2], band: WHITE }, note: ASSUMED,
  }),
  traffic('schrikhek', ['Schrikhek', 'Road closure barrier'], ['Rood-witte plank op twee staanders die een weg afsluit.', 'Red and white board on two uprights that closes a road.'], 'IfcSign', 'IE-MEUBILAIR_WEGMEUBILAIR_SCHRIKHEK', {
    material: ALU, parameters: [L, H, size('hp', 'h_p', 'Hoogte plank', 'Height of the board')], nodes: [facing('plank', [[['-l / 2', 'h - hp'], ['l / 2', 'h - hp'], ['l / 2', 'h'], ['-l / 2', 'h']]], -30, 25, ALU), pose('strepen', { dx: '-l / 2', countX: 'round(l / 400 - 0.49)', stepX: 400 }), ...on('strepen', facing('streep', [[[0, 'h - hp'], [200, 'h - hp'], ['200 + 0 * hp', 'h'], [0, 'h']]], -31, 1, ALU)), both((s, i) => [box(`staander-${i + 1}`, [`${s} * 0.35 * l - 20`, `${s} * 0.35 * l + 20`], [-5, 35], [60, 'h'], ZINC), box(`voet-${i + 1}`, [`${s} * 0.35 * l - 110`, `${s} * 0.35 * l + 110`], [-385, 415], [0, 100], PLASTIC)])],
    types: [[1200, 1000, 200], [2000, 1000, 250], [2400, 1000, 250]].map(([l, h, hp]) => type(`Schrikhek ${l}`, `Road closure barrier ${l}`, { l, h, hp }, [`${l}`, 'BB16', 'wegafzetting', 'afzethek'], `l${l}`)), colours: { plank: WHITE, streep: RED, voet: BLACK, staander: GREY }, note: ASSUMED,
  }),
  traffic('bebakeningsschild', ['Bebakeningsschild', 'Hazard marker'], ['Smal rood-wit schild dat een obstakel of de rand van een wegvak aangeeft.', 'Narrow red and white marker that shows an obstacle or the edge of a lane.'], 'IfcSign', 'BV-GELEIDECONSTRUCTIE_BEBAKENING', {
    material: PLASTIC, parameters: [B, H], nodes: [box('voet', ['-b / 2 - 90', 'b / 2 + 90'], [-380, 380], [0, 100], PLASTIC), facing('schild', [[['-b / 2', 150], ['b / 2', 150], ['b / 2', 'h'], ['-b / 2', 'h']]], -20, 30, PLASTIC), pose('strepen', { countZ: 'round((h - 150) / 300 - 0.49)', stepZ: 300 }), ...on('strepen', facing('streep', [[['-b / 2', 150], ['b / 2', '150 + 0.35 * b'], ['b / 2', '300 + 0.35 * b'], ['-b / 2', 300]]], -21, 1, PLASTIC)), box('steel', [-20, 20], [-15, 5], [90, 150], ZINC)],
    types: [[250, 1150], [250, 850]].map(([b, h]) => type(`Bebakeningsschild ${b} x ${h}`, `Hazard marker ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'geleidebaken', 'baken', 'wegwerkzaamheden'], `${b}x${h}`)), colours: { voet: BLACK, schild: WHITE, streep: RED }, note: ASSUMED,
  }),
  traffic('step-barrier', ['Step-barrier', 'Step barrier'], ['Betonnen barrier met een getrapte voet, die voertuigen op de weg houdt.', 'Concrete barrier with a stepped foot, that keeps vehicles on the road.'], 'IfcRailing', 'BV-GELEIDECONSTRUCTIE_GELEIDEBARRIER_STEPBARRIER_BETON', {
    material: CONCRETE, parameters: [H, size('b', 'b', 'Breedte voet', 'Width of the foot'), size('bt', 'b_t', 'Breedte boven', 'Width of the top'), size('hs', 'h_s', 'Hoogte stap', 'Height of the step'), size('s', 's', 'Breedte stap', 'Width of the step'), wide('L', 'L', 'Lengte', 'Length', 6000, 1000, 12000)],
    nodes: lengthwise('barrier', [['-b / 2', 0], ['b / 2', 0], ['b / 2 - 10', 'hs'], ['b / 2 - s - 10', 'hs'], ['bt / 2', 'h'], ['-bt / 2', 'h'], ['s + 10 - b / 2', 'hs'], ['10 - b / 2', 'hs']], CONCRETE),
    types: [type('Step-barrier 900', 'Step barrier 900', { h: 900, b: 542, bt: 200, hs: 250, s: 50 }, ['900x542', 'geleidebarrier', 'middenberm', 'jersey', 'voertuigkering'], 'h900')],
    sources: [web('Handboek Tunnelbouw, stepbarrier', 'https://www.handboektunnelbouw.nl/objectdetaillering-permanente-constructies/afbouw/specifieke-aspecten-wegtunnels/voertuigkering/stepbarrier/', 'De hoogte, de breedten en de stap')], note: 'De lichte helling van de voet, de voegen en de wapening zijn niet in de bron gegeven; de helling is aangenomen en de wapening is niet getekend.',
  }),
  traffic('geluidsscherm-aluminium', ['Geluidsscherm, aluminium cassettes', 'Noise barrier, aluminium cassettes'], ['Gestapelde aluminium cassettes tussen stalen kolommen op een betonnen plint.', 'Stacked aluminium cassettes between steel columns on a concrete plinth.'], 'IfcWall', 'KW-KUNSTWERK_GELUIDSWERING_SCHERM_METAAL', {
    material: ALU, parameters: [size('a', 'a', 'Hart op hart kolommen', 'Column spacing'), size('hc', 'h_c', 'Hoogte cassette', 'Cassette height'), size('t', 't', 'Dikte cassette', 'Cassette thickness'), whole('n', 'n', 'Cassettes op elkaar', 'Cassettes in height', 6, 1, 16), whole('m', 'm', 'Aantal velden', 'Number of bays', 2, 1, 12), free('hp', 'h_p', 'Hoogte plint', 'Plinth height', 500, 0), ground(1500)],
    nodes: [pose('kolommen', { countX: 'm + 1', stepX: 'a' }), ...on('kolommen', ...upright('kolom', [HE], '-g', 'g + hp + n * hc + 50', ZINC)),
      pose('velden', { countX: 'm', stepX: 'a' }), ...on('velden', box('plint', [20, 'a - 20'], ['-t / 2', 't / 2'], [-200, 'hp'], CONCRETE)), pose('rijen', { countX: 'm', stepX: 'a', dz: 'hp', countZ: 'n', stepZ: 'hc' }), ...on('rijen', box('cassette', [20, 'a - 20'], ['-t / 2', 't / 2'], [2, 'hc - 2'], ALU), ...[0.25, 0.5, 0.75].map((k, i) => box(`rib-${i + 1}`, [90, 'a - 90'], ['-t / 2 - 6', '-t / 2'], [`${k} * hc - 25`, `${k} * hc + 25`], ALU)))],
    types: [[4000, 3960], [3000, 2960]].map(([a, l]) => made('Eurorail', 'Alumna', type(`Geluidsscherm Alumna ${l} x 500`, `Noise barrier Alumna ${l} x 500`, { a, hc: 500, t: 122 }, [`${l}x500`, 'geluidswal', 'geluidswering', 'cassettescherm', 'HE 160 A'], `alumna-${l}`))),
    colours: { cassette: [0.55, 0.62, 0.58, 0.3], rib: [0.47, 0.54, 0.5, 0.3], kolom: GREY }, sources: [web('Eurorail, aluminium geluidsschermen', 'https://eurorail.nl/aluminium-geluidsschermen/', 'De maat van de cassette en de kolom'), web('Eurorail, brochure geluidsschermen', 'https://eurorail.nl/wp-content/uploads/2016/05/Brochure-Eurorail-Geluidsschermen.pdf', 'De dikte')], note: 'De perforatie, de rubbers en de fundering zijn niet getekend. De ribbels, de plint en de diepte van de kolommen zijn aangenomen; de kolom is niet op wind berekend.',
  }),
  traffic('geluidsscherm-beton', ['Geluidsscherm, beton', 'Noise barrier, concrete'], ['Betonnen panelen tussen stalen kolommen.', 'Concrete panels between steel columns.'], 'IfcWall', 'KW-KUNSTWERK_GELUIDSWERING_SCHERM_BETON', {
    material: CONCRETE, parameters: [size('a', 'a', 'Hart op hart kolommen', 'Column spacing'), size('hc', 'h_c', 'Hoogte paneel', 'Panel height'), size('t', 't', 'Dikte paneel', 'Panel thickness'), whole('n', 'n', 'Panelen op elkaar', 'Panels in height', 3, 1, 8), whole('m', 'm', 'Aantal velden', 'Number of bays', 2, 1, 12), ground(1500)],
    nodes: [pose('kolommen', { countX: 'm + 1', stepX: 'a' }), ...on('kolommen', ...upright('kolom', [HE], '-g', 'g + n * hc + 30', ZINC)), pose('rijen', { countX: 'm', stepX: 'a', countZ: 'n', stepZ: 'hc' }), ...on('rijen', box('paneel', [20, 'a - 20'], ['-t / 2', 't / 2'], [3, 'hc - 3'], CONCRETE))],
    types: [type('Geluidsscherm beton 4000 x 1000', 'Noise barrier concrete 4000 x 1000', { a: 4000, hc: 1000, t: 120 }, ['4000x1000', 'geluidswal', 'geluidswering', 'betonpaneel'], '4000x1000')], colours: { kolom: GREY },
    sources: [web('Holland Scherm, geluidsschermen', 'https://www.hollandscherm.nl/nl/expertises/geluidsschermen', 'De afstand van de kolommen en de hoogte van een paneel')], note: 'De dikte van het paneel en de kolom HE 160 A zijn aangenomen; het scherm is niet op wind berekend. De structuur en de geluidabsorberende laag zijn niet getekend.',
  }),
  traffic('bewegwijzering-portaal', ['Bewegwijzeringsportaal', 'Sign gantry'], ['Stalen portaal over een hoofdrijbaan met een bord per rijstrook.', 'Steel gantry over a main carriageway with a sign for each lane.'], 'IfcSign', 'IE-MEUBILAIR_WEGMEUBILAIR_WEGWIJZER', {
    parameters: [wide('L', 'L', 'Overspanning', 'Span', 16000, 8000, 40000), wide('h', 'h', 'Onderkant ligger', 'Underside of the beam', 6500, 5000, 8000), whole('n', 'n', 'Aantal borden', 'Number of signs', 3, 1, 6), size('b', 'b', 'Breedte bord', 'Sign width'), size('hb', 'h_b', 'Hoogte bord', 'Sign height')],
    nodes: [both((s, i) => [box(`staander-${i + 1}`, [`${s} * L / 2 - 200`, `${s} * L / 2 + 200`], [-250, 250], [0, 'h + 1200'], ZINC), box(`voetplaat-${i + 1}`, [`${s} * L / 2 - 400`, `${s} * L / 2 + 400`], [-450, 450], [-40, 0], ZINC)]), [0, 1].flatMap((k) => both((s, i) => box(`regel-${2 * k + i + 1}`, ['200 - L / 2', 'L / 2 - 200'], [`${s} * 250 - 60`, `${s} * 250 + 60`], [`h + ${k * 1080}`, `h + ${k * 1080 + 120}`], ZINC))),
      pose('vakken', { dx: '200 - L / 2', countX: 'round((L - 400) / 1200)', stepX: '(L - 400) / round((L - 400) / 1200)' }), ...on('vakken', both((s, i) => bar(`diagonaal-${i + 1}`, [[20, 'h + 90'], ['(L - 400) / round((L - 400) / 1200) - 20', 'h + 1110']], 60, ZINC, { dy: `${s} * 250` }))), pose('borden', { dx: '-(n - 1) * L / (n + 0.4) / 2', countX: 'n', stepX: 'L / (n + 0.4)' }), ...on('borden', box('bord', ['-b / 2', 'b / 2'], [-420, -390], ['h + 600 - hb / 2', 'h + 600 + hb / 2'], ALU), box('vlak', ['50 - b / 2', 'b / 2 - 50'], [-422, -420], ['h + 650 - hb / 2', 'h + 550 + hb / 2'], ALU), ...both((s, i) => box(`drager-${i + 1}`, [`${s} * b / 4 - 40`, `${s} * b / 4 + 40`], [-390, -310], ['h', 'h + 1200'], ZINC)).flat(3))].flat(9),
    types: [[3000, 2400], [4000, 3000]].map(([b, hb]) => type(`Bewegwijzeringsportaal, bord ${b} x ${hb}`, `Sign gantry, sign ${b} x ${hb}`, { b, hb }, [`${b}x${hb}`, 'wegportaal', 'snelweg', 'wegwijzer'], `${b}x${hb}`)), colours: { bord: WHITE, vlak: BLUE, staander: GREY, regel: GREY, diagonaal: GREY }, note: `${ASSUMED} De constructie en de fundering zijn niet berekend.`,
  }),
];
const LUMA = (kind) => web(`Signify, Luma ${kind}`, 'https://www.signify.com/nl-nl/prof/armaturen-voor-buitenverlichting/weg-en-straatverlichting/signify-luma-gen2/910925868406_EU/product', 'De lengte, de breedte, de hoogte en de mastdiameter');
const COLUMNS = [web('Megamast, konische aluminium lichtmasten', 'https://www.megamast.de/aluminiummaste/konisch-erdmontage/', 'De diameters en de lengte in de grond'), web('Alfa, konische lichtmast 4,0 m', 'https://alfa-lichtmasten.de/pdf/LV-TEXTE/LV-TEXT_LMK%20(konische%20Bauform),%20HDPE-Erdst%C3%BCck/Konischer_Lichtmast_aus_Aluminium_LPH%204,0m_D=114-76_HDPE-Erdst%C3%BCck.pdf', 'De wanddikte en het luik van 4 m')];
/** A flat LED luminaire that points along +x, its spigot at x = 0. */
export const lamp = (id, l, b, h, x = '0', z = '0') => [
  upright(`${id}-huis`, [[[0, -0.28], [0.16, -0.32], [0.32, -0.5], [0.94, -0.5], [1, -0.4], [1, 0.4], [0.94, 0.5], [0.32, 0.5], [0.16, 0.32], [0, 0.28]].map(([u, v]) => [`${x} + ${u} * (${l})`, `${v} * (${b})`])], `${z} - 0.2 * (${h})`, `0.45 * (${h})`, ALU),
  box(`${id}-ribben`, [`${x} + 0.4 * (${l})`, `${x} + 0.85 * (${l})`], [`-0.36 * (${b})`, `0.36 * (${b})`], [`${z} + 0.25 * (${h})`, `${z} + 0.45 * (${h})`], ALU),
  box(`${id}-glas`, [`${x} + 0.36 * (${l})`, `${x} + 0.93 * (${l})`], [`-0.4 * (${b})`, `0.4 * (${b})`], [`${z} - 0.24 * (${h})`, `${z} - 0.2 * (${h})`], GLASS),
];
export const LAMPED = { 'lamp-huis': ANTHRACITE, 'lamp-ribben': ANTHRACITE, 'lamp-glas': [0.98, 0.96, 0.84, 0.1], luik: GREY };
const COLUMN = [H, size('db', 'd_b', 'Diameter onder', 'Diameter at the foot'), size('dt', 'd_t', 'Diameter boven', 'Diameter at the top'), size('g', 'g', 'Onder maaiveld', 'Below ground')];
const conical = [post('mast', [['-g', 0], ['-g', 'db / 2'], [0, 'db / 2'], ['h', 'dt / 2'], ['h', 0]], ALU), box('luik', [-42, 42], ['-db / 2 - 2', '-0.4 * db'], [600, 1000], ALU)];
const ROWS = [[6000, 120, 1000], [4000, 114, 800], [5000, 114, 800], [7000, 135, 1000], [8000, 145, 1200], [10000, 175, 1500]];

const LIGHTING = [
  traffic('lichtmast-conisch', ['Lichtmast, conisch', 'Lighting column, conical'], ['Taps toelopende aluminium mast met luik en een platte led-lamp op de top.', 'Tapered aluminium column with a door and a flat LED luminaire on top.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [...COLUMN, { ...flag('lamp', 'Met armatuur', 'With luminaire'), role: 'instance', default: { boolean: true } }], nodes: [conical, pose('lamp-plek', { dz: 'h + 40', countX: 'if(lamp, 1, 0)' }), ...on('lamp-plek', ...lamp('lamp', 621, 238, 232, '-40').flat(9))],
    types: ROWS.map(([h, db, g]) => type(`Lichtmast conisch ${h / 1000} m`, `Conical lighting column ${h / 1000} m`, { h, db, dt: 76, g }, [`${h}`, `${h / 1000}m`, 'lantaarnpaal', 'paaltopmast', 'straatverlichting'], `h${h}`)), colours: LAMPED, sources: [...COLUMNS, LUMA('BGP713')],
    note: 'De diameters komen van de bronnen. De lengte in de grond is gegeven voor 4, 8 en 10 m en voor de andere hoogten aangenomen. Het luik van 400 x 85 mm op 600 mm is gegeven voor 4 m. De lamp is getekend op de maat van een bestaand armatuur.',
  }),
  traffic('lichtmast-arm', ['Lichtmast met uithouder, conisch', 'Lighting column with bracket, conical'], ['Taps toelopende mast met een of twee armen en led-lampen boven de weg.', 'Tapered column with one or two brackets and LED luminaires above the road.'], 'IfcLightFixture', 'OV-LICHTMAST', {
    material: ALU, parameters: [...COLUMN, reach(1500, 500, 3000), { ...flag('dubbel', 'Dubbele uithouder', 'Double bracket') }],
    nodes: [conical, pose('arm-plek', { dz: 'h' }), ...on('arm-plek', bar('arm-1', [[0, -60], [0, 60], ['u', 160]], 60, ALU, { r: 80 }), ...lamp('lamp', 621, 238, 232, 'u - 30', '165').flat(9)), pose('arm-plek-2', { dz: 'h', countX: 'if(dubbel, 1, 0)' }), ...on('arm-plek-2', bar('arm-2', [[0, -60], [0, 60], ['-u', 160]], 60, ALU, { r: 80 }), box('lamp-huis-2', ['-u - 591', '30 - u'], [-119, 119], [119, 223], ALU), box('lamp-glas-2', ['-u - 540', '-u - 190'], [-95, 95], [110, 119], GLASS))],
    types: ROWS.filter(([h]) => h >= 6000).flatMap(([h, db, g]) => [false, true].map((dubbel) => type(`Lichtmast ${h / 1000} m met ${dubbel ? 'dubbele ' : ''}uithouder`, `Lighting column ${h / 1000} m with ${dubbel ? 'double ' : ''}bracket`, { h, db, dt: 76, g, dubbel }, [`${h}`, `${h / 1000}m`, 'lantaarnpaal', 'straatverlichting'], `h${h}${dubbel ? '-dubbel' : ''}`))), colours: LAMPED, sources: [...COLUMNS, LUMA('BGP713')], note: 'De diameters van de mast komen van de bronnen. De uithouder en de lengte in de grond van 6 en 7 m zijn aangenomen; de mast is niet op wind berekend.',
  }),
  traffic('signify-luma', ['Straatarmatuur Luma', 'Street luminaire Luma'], ['Plat led-armatuur van aluminium voor op een mast of uithouder.', 'Flat aluminium LED luminaire for a column top or bracket.'], 'IfcLightFixture', 'OV-ARMATUUR_FUNCTIONEEL', {
    material: ALU, parameters: [L, B, H], nodes: [lamp('lamp', 'l', 'b', 'h'), node('tuit', 'turn', { section: [[-90, 0], [-90, 40], [0, 40], [0, 0]], dx: 0, dy: 0, dz: 0 }, { material: ALU })],
    types: [['BGP713', 621, 238, 232], ['BGP703', 652, 295, 245], ['BGP705', 855, 485, 245]].map(([a, l, b, h]) => made('Signify', a, type(`Luma ${a}`, `Luma ${a}`, { l, b, h }, [a, 'Philips Luma', 'led', 'straatverlichting', 'mastarmatuur', '60-76'], a.toLowerCase()))), colours: { 'lamp-huis': ANTHRACITE, 'lamp-ribben': ANTHRACITE, 'lamp-glas': LAMPED['lamp-glas'], tuit: ANTHRACITE }, sources: [LUMA('gen2')], note: 'De buitenmaten komen van de fabrikant; de vorm is vereenvoudigd en de tuit is aangenomen.',
  }),
];

const CHARGERS = web('Laadstationinstalleren.nl, Alfen Twin 4XL', 'https://laadstationinstalleren.nl/product/alfen-twin-4xl-laadpaal-64-ampere-type-2/', 'De maten van de Alfen Twin');
const ENERGY = [
  traffic('laadpaal-openbaar', ['Laadpaal, openbaar', 'Charging post, public'], ['Laadpaal in de straat met twee stopcontacten, een scherm en een lichtring.', 'Charging post in the street with two sockets, a display and a light ring.'], 'IfcOutlet', 'IE-MEUBILAIR_WEGMEUBILAIR_PAAL', {
    parameters: [B, DP, H, ground(600)], nodes: [box('fundatie', ['-b / 2 - 40', 'b / 2 + 40'], ['-l / 2 - 40', 'l / 2 + 40'], ['-g', -20], CONCRETE), box('voet', ['-b / 2 + 10', 'b / 2 - 10'], ['-l / 2 + 10', 'l / 2 - 10'], [-20, 60], ZINC), box('kast', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], [60, 'h - 25'], ZINC), box('licht', ['-b / 2 + 6', 'b / 2 - 6'], ['-l / 2 + 6', 'l / 2 - 6'], ['h - 25', 'h - 15'], PLASTIC), box('kap', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], ['h - 15', 'h'], ZINC),
      box('scherm', [-55, 55], ['-l / 2 - 2', '-l / 2'], ['h - 190', 'h - 110'], GLASS), both((s, i) => node(`contact-${i + 1}`, 'turn', { section: [[`${s < 0 ? '-b / 2 - 14' : 'b / 2'}`, 0], [`${s < 0 ? '-b / 2 - 14' : 'b / 2'}`, 38], [`${s < 0 ? '-b / 2' : 'b / 2 + 14'}`, 38], [`${s < 0 ? '-b / 2' : 'b / 2 + 14'}`, 0]], dx: 0, dy: 0, dz: 'h - 330' }, { material: PLASTIC }))],
    types: [made('Alfen', 'Twin 4XL', type('Alfen Twin', 'Alfen Twin', { b: 335, l: 220, h: 1385 }, ['Twin 4XL', 'EV', 'laadpunt', 'type 2'], 'alfen-twin')), made('Ecotap', 'Duo', type('Ecotap Duo', 'Ecotap Duo', { b: 220, l: 240, h: 1400 }, ['EV', 'laadpunt', 'laadzuil', 'type 2'], 'ecotap-duo')), made('Ecotap', 'Duo Wide', type('Ecotap Duo Wide', 'Ecotap Duo Wide', { b: 360, l: 200, h: 1400 }, ['EV', 'laadpunt', 'laadzuil', 'type 2'], 'ecotap-duo-wide'))],
    colours: { kast: LIGHT_GREY, kap: ANTHRACITE, licht: GREEN, voet: ANTHRACITE, contact: BLACK, scherm: BLACK }, sources: [CHARGERS, web('Chargenow, Ecotap Duo', 'https://chargenow.nl/product/ecotap-laadpaal-duo-grijs-wit/', 'De maten van de Ecotap Duo'), web('CN Ecotap, Duo Wide', 'https://cn-ecotap.nl/product/ecotap-laadpaal-duo-wide/', 'De maten van de Ecotap Duo Wide')], note: 'De buitenmaten komen van verkopers. De plaats van de contacten, het scherm en de fundatie is aangenomen; de vorm is vereenvoudigd.',
  }),
  traffic('compactstation', ['Compactstation', 'Compact substation'], ['Betonnen transformatorstation met stalen deuren en roosters, deels in de grond.', 'Concrete transformer substation with steel doors and grilles, partly in the ground.'], 'IfcTransformer', 'KL-ET_MS_TRANSFORMATORSTATION', {
    material: CONCRETE, parameters: [L, B, H, free('g', 'g', 'Onder maaiveld', 'Below ground', 700, 0)], nodes: [box('romp', ['-l / 2 + 60', 'l / 2 - 60'], ['-b / 2 + 60', 'b / 2 - 60'], ['-g', 'h - g - 150'], CONCRETE), box('dak', ['-l / 2', 'l / 2'], ['-b / 2', 'b / 2'], ['h - g - 150', 'h - g'], CONCRETE), [0, 1, 2].map((k) => box(`deur-${k + 1}`, [`-l / 2 + 140 + ${k} * (l - 280) / 3 + 10`, `-l / 2 + 140 + ${k + 1} * (l - 280) / 3 - 10`], ['-b / 2 + 30', '-b / 2 + 60'], [60, 'h - g - 230'], ZINC)),
      [0, 1, 2].map((k) => [pose(`rooster-${k + 1}`, { dx: `-l / 2 + 140 + ${k + 0.5} * (l - 280) / 3`, dz: 200, countZ: 8, stepZ: 50 }), ...on(`rooster-${k + 1}`, box(`lamel-${k + 1}`, [-300, 300], ['-b / 2 + 18', '-b / 2 + 30'], [0, 30], ZINC))])],
    types: [['CST 630H', 1900, 630], ['CST 1250H', 2400, 1250], ['CST 2000H', 2400, 2000], ['CST 2500H', 2400, 2500]].map(([a, b, kva]) => made('DBT Energie', a, type(`Compactstation ${a}, ${kva} kVA`, `Compact substation ${a}, ${kva} kVA`, { l: 3160, b, h: 2770 }, [`${kva}kVA`, 'transformatorhuisje', 'trafo', 'middenspanning', 'MS-station'], a.toLowerCase().replace(' ', '-')))),
    colours: { deur: PINE, lamel: PINE }, sources: [web('DBT Energie, compactstations', 'https://dbt-energie.nl/compactstations/', 'De buitenmaten en het vermogen')], note: 'De hoogte is die van het hele casco. De diepte onder maaiveld, de deuren en de roosters zijn aangenomen; de installatie binnenin is niet getekend.',
  }),
  traffic('straatkast', ['Straatkast', 'Street cabinet'], ['Kast langs de stoep voor een verdeling, een verkeersregeling of glasvezel.', 'Cabinet on the footway for distribution, traffic control or fibre.'], 'IfcElectricDistributionBoard', 'OV-KAST_OVKAST', {
    material: ALU, parameters: [B, DP, H, ground(600)], nodes: [box('sokkel', ['-b / 2 + 15', 'b / 2 - 15'], ['-l / 2 + 15', 'l / 2 - 15'], ['-g', 100], CONCRETE), box('kast', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], [100, 'h - 40'], ALU), sideways('dak', [[['-l / 2 - 20', 'h - 40'], ['l / 2 + 20', 'h - 40'], ['l / 2 + 20', 'h - 15'], ['-l / 2 - 20', 'h']]], '-b / 2 - 20', 'b + 40', ALU), both((s, i) => box(`deur-${i + 1}`, i ? [3, 'b / 2 - 15'] : ['-b / 2 + 15', -3], ['-l / 2 - 6', '-l / 2'], [115, 'h - 55'], ALU)), box('greep', [15, 35], ['-l / 2 - 20', '-l / 2 - 6'], ['0.55 * h', '0.55 * h + 120'], PLASTIC)],
    types: [[800, 350, 1200], [1100, 350, 1350], [1300, 500, 1600]].map(([b, l, h]) => type(`Straatkast ${b} x ${l} x ${h}`, `Street cabinet ${b} x ${l} x ${h}`, { b, l, h }, [`${b}x${l}x${h}`, 'verdeelkast', 'regelkast', 'VRI-kast', 'glasvezelkast'], `${b}x${l}x${h}`)), colours: { kast: PINE, deur: PINE, dak: PINE, greep: BLACK }, note: ASSUMED,
  }),
];

const GRIJSEN = (kind) => web(`Grijsen, nietje ${kind}`, `https://www.grijsen.nl/straatmeubilair-buitenruimte/fietsparkeren/nietje-${kind}/`, 'De breedte, de hoogte en de buisdiameter');
const FALCO = (name, path, use) => web(`Falco, ${name}`, `https://www.falco.nl/producten/${path}`, use);
const slats = (id, n, [x0, x1], y0, w, gap, z, t) => [pose(id, { dy: y0, countY: n, stepY: w + gap }), ...on(id, box(`lat-${id}`, [x0, x1], [0, w], [z, `${z} + ${t}`], WOOD))];
const FURNITURE = [
  street('grijsen-nietje', ['Fietsnietje Grijsen', 'Bicycle hoop Grijsen'], ['Gebogen stalen buis waar aan elke kant een fiets tegenaan staat.', 'Bent steel tube with a bicycle leaning on either side.'], 'IfcFurniture', 'IE-MEUBILAIR_WEGMEUBILAIR_FIETSENREK', {
    parameters: [B, H, size('hg', 'h_g', 'Hoogte boven de grond', 'Height above ground'), D, whole('n', 'n', 'Aantal nietjes', 'Number of hoops', 1, 1, 40), wide('a', 'a', 'Hart op hart', 'Spacing', 1000, 600, 2000)],
    nodes: [pose('rij', { countY: 'n', stepY: 'a' }), ...on('rij', bar('beugel', [['d / 2 - b / 2', 'hg - h'], ['d / 2 - b / 2', 'hg - d / 2'], ['b / 2 - d / 2', 'hg - d / 2'], ['b / 2 - d / 2', 'hg - h']], 'd', ZINC, { r: 150 }), ...both((s, i) => box(`voet-${i + 1}`, [`${s} * (b - d) / 2 - 100`, `${s} * (b - d) / 2 + 100`], [-100, 100], ['hg - h - 20', -100], CONCRETE)))],
    types: [['enkel', 530], ['dubbel', 900]].map(([k, b]) => made('Grijsen', `Nietje ${k}`, type(`Nietje ${k}`, `Hoop ${k === 'enkel' ? 'single' : 'double'}`, { b, h: 1300, hg: 900, d: 48.3 }, [`${b}`, 'fietsbeugel', 'fietsenrek', 'fietsaanleunbeugel'], k))), sources: [GRIJSEN('enkel'), GRIJSEN('dubbel')], note: 'De maten komen van de fabrikant. De buigstraal en de betonvoeten zijn aangenomen.',
  }),
  street('falco-sinus-bank', ['Zitbank FalcoSinus', 'Bench FalcoSinus'], ['Rechte houten bank op verzinkte stalen poten.', 'Straight timber bench on galvanised steel legs.'], 'IfcFurniture', 'IE-MEUBILAIR_WEGMEUBILAIR_ZITBANK', {
    material: WOOD, parameters: [L, H, size('b', 'b', 'Diepte zitting', 'Depth of the seat')], nodes: [slats('zitting', 6, ['-l / 2', 'l / 2'], '-b / 2', 65, 12, 'h - 45', 45), both((s, i) => [bar(`poot-${i + 1}`, [['30 - b / 2', 'h - 60'], ['30 - b / 2', 15], ['b / 2 - 30', 15], ['b / 2 - 30', 'h - 60']], 30, ZINC, { r: 40, out: true, dx: `${s} * (l / 2 - 250)` }), box(`ligger-${i + 1}`, [`${s} * (l / 2 - 250) - 30`, `${s} * (l / 2 - 250) + 30`], ['-b / 2 + 5', 'b / 2 - 5'], ['h - 55', 'h - 45'], ZINC)])],
    types: [made('Falco', 'FalcoSinus', type('FalcoSinus recht 1800', 'FalcoSinus straight 1800', { l: 1800, h: 450, b: 450 }, ['1800', 'parkbank', 'buitenbank', 'straatmeubilair'], 'recht-1800'))], sources: [FALCO('FalcoSinus rechte buitenbank', 'straatmeubilair/banken/falcosinus-zonder-rug.html', 'De lengte, de zithoogte en de materialen')], note: 'De diepte, de latten en de poten zijn aangenomen; de vorm is vereenvoudigd.',
  }),
  street('falco-linea-afvalbak', ['Afvalbak FalcoLinea', 'Litter bin FalcoLinea'], ['Naar onderen smaller toelopende afvalbak van hout en staal met een inwerpopening.', 'Litter bin of timber and steel that narrows downwards, with an opening.'], 'IfcFurniture', 'IE-MEUBILAIR_WEGMEUBILAIR_AFVALBAK', {
    material: WOOD, parameters: [B, size('bo', 'b_o', 'Breedte onder', 'Width at the foot'), DP, H], nodes: [facing('romp', [[['-bo / 2 + 12', 40], ['bo / 2 - 12', 40], ['b / 2 - 12', 'h - 20'], ['-b / 2 + 12', 'h - 20']]], '-l / 2 + 25', 'l - 50', WOOD), both((s, i) => facing(`wang-${i + 1}`, [[['-bo / 2', 0], ['bo / 2', 0], ['b / 2', 'h'], ['-b / 2', 'h']], [['-120', 'h - 280'], ['120', 'h - 280'], ['120', 'h - 90'], ['-120', 'h - 90']]], i ? 'l / 2 - 25' : '-l / 2 + 10', 15, 'staal')), both((s, i) => box(`opening-${i + 1}`, [-119, 119], i ? ['l / 2 - 26', 'l / 2 - 23'] : ['-l / 2 + 23', '-l / 2 + 26'], ['h - 279', 'h - 91'], PLASTIC)), box('deksel', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], ['h', 'h + 6'], 'staal'), both((s, i) => box(`voet-${i + 1}`, ['-bo / 2 + 20', 'bo / 2 - 20'], [`${s} * 0.3 * l - 60`, `${s} * 0.3 * l + 60`], [-300, -2], CONCRETE))],
    types: [made('Falco', 'FalcoLinea', type('FalcoLinea afvalbak', 'FalcoLinea litter bin', { b: 486, bo: 331, l: 546, h: 753 }, ['486x546x753', 'prullenbak', 'vuilnisbak', 'straatmeubilair'], 'falcolinea'))], colours: { wang: ANTHRACITE, deksel: ANTHRACITE, opening: BLACK }, sources: [FALCO('FalcoLinea afvalbak', 'straatmeubilair/afvalbakken/afvalbak-falcolinea.html', 'De maten, de inwerpopening en de materialen')], note: 'De verdeling van hout en staal is vereenvoudigd en de betonvoeten zijn aangenomen.',
  }),
  street('falco-ranger-boombeschermer', ['Boombeschermer FalcoRanger', 'Tree guard FalcoRanger'], ['Halfronde beugel van stalen buis die een boom tegen auto’s beschermt.', 'Half-round hoop of steel tube that protects a tree from cars.'], 'IfcFurniture', 'IE-MEUBILAIR_WEGMEUBILAIR_BESCHERMBEUGEL', {
    parameters: [size('d', 'd', 'Buisdiameter', 'Tube diameter'), wide('r', 'r', 'Straal', 'Radius', 600, 300, 1500), wide('h', 'h', 'Hoogte', 'Height', 500, 250, 1200), ground(500)],
    nodes: [node('boog', 'bend', { section: ringOf('d / 2', 24, ['r', 'h - d / 2']), angle: 180 }, { material: ZINC }), both((s, i) => post(`poot-${i + 1}`, [['-g', 0], ['-g', 'd / 2'], ['h - d / 2', 'd / 2'], ['h - d / 2', 0]], ZINC, { dx: `${s} * r` })), post('poot-3', [['-g', 0], ['-g', 'd / 2'], ['h - d / 2', 'd / 2'], ['h - d / 2', 0]], ZINC, { dy: 'r' })],
    types: [made('Falco', 'FalcoRanger', type('FalcoRanger Ø88,9', 'FalcoRanger Ø88.9', { d: 88.9 }, ['boombeugel', 'boombescherming', '88.9'], 'd88-9'))], sources: [FALCO('FalcoRanger', 'straatmeubilair/boombescherming/falcoranger.html', 'De buisdiameter en de vorm')], note: 'De straal, de hoogte en de poten zijn aangenomen.',
  }),
  street('abri', ['Abri', 'Bus shelter'], ['Wachthuisje bij een bushalte met een glazen achterwand, zijwanden, een plat dak en een bank.', 'Shelter at a bus stop with a glass back, side walls, a flat roof and a bench.'], 'IfcBuildingElementProxy', 'IE-MEUBILAIR_WEGMEUBILAIR_ABRI', {
    material: ALU, parameters: [{ name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', names: T('Aantal vakken', 'Number of bays') }, size('a', 'a', 'Breedte vak', 'Width of a bay'), size('l', 'l', 'Diepte dak', 'Depth of the roof'), H],
    nodes: [pose('stijlen', { dx: '-n * a / 2', countX: 'n + 1', stepX: 'a' }), ...on('stijlen', box('stijl', [-35, 35], ['l / 2 - 170', 'l / 2 - 100'], [0, 'h - 150'], ALU)), pose('vakken', { dx: '-n * a / 2', countX: 'n', stepX: 'a' }), ...on('vakken', box('ruit', [45, 'a - 45'], ['l / 2 - 140', 'l / 2 - 130'], [150, 'h - 250'], GLASS), ...[100, 0].map((z, i) => box(`regel-${i + 1}`, [35, 'a - 35'], ['l / 2 - 155', 'l / 2 - 115'], i ? ['h - 250', 'h - 200'] : [z, 150], ALU))),
      both((s, i) => [box(`zijruit-${i + 1}`, [`${s} * n * a / 2 - 5`, `${s} * n * a / 2 + 5`], ['l / 2 - 900', 'l / 2 - 180'], [150, 'h - 250'], GLASS), box(`zijstijl-${i + 1}`, [`${s} * n * a / 2 - 25`, `${s} * n * a / 2 + 25`], ['l / 2 - 950', 'l / 2 - 900'], [0, 'h - 150'], ALU)]), box('dak', ['-n * a / 2 - 120', 'n * a / 2 + 120'], ['-l / 2', 'l / 2'], ['h - 150', 'h'], ALU), box('zitting', ['-0.3 * n * a', '0.3 * n * a'], ['l / 2 - 560', 'l / 2 - 200'], [420, 460], WOOD), both((s, i) => box(`steun-${i + 1}`, [`${s} * 0.25 * n * a - 20`, `${s} * 0.25 * n * a + 20`], ['l / 2 - 540', 'l / 2 - 170'], [370, 420], ALU))],
    types: [[3, 1200], [3, 1800], [4, 1800], [6, 1800], [4, 1200], [6, 1200]].map(([n, l]) => type(`Abri ${n} vakken, dak ${l}`, `Bus shelter ${n} bays, roof ${l}`, { n, l, a: 1300, h: 2500 }, [`${n}x${l}`, 'bushokje', 'wachthuisje', 'bushalte', 'R-net'], `${n}-vakken-${l}`)), colours: { stijl: ANTHRACITE, dak: ANTHRACITE, regel: ANTHRACITE, zijstijl: ANTHRACITE, steun: ANTHRACITE }, sources: [web('Provincie Zuid-Holland, haltehandboek R-net', 'https://www.zuid-holland.nl/publish/pages/15739/a1_bijlage_4_141210_haltehandboek2014_def_lr.pdf', 'Het aantal vakken en de diepte van het dak')], note: 'De breedte van een vak, de hoogte en de profielen zijn aangenomen.',
  }),
  street('haltepaal', ['Haltepaal', 'Bus stop post'], ['Paal met een haltebord en een kast voor de dienstregeling.', 'Post with a stop sign and a timetable case.'], 'IfcSign', 'IE-MEUBILAIR_WEGMEUBILAIR_HALTEPAAL', {
    parameters: [H, D, ground(700)], nodes: [post('paal', [['-g', 0], ['-g', 'd / 2'], ['h', 'd / 2'], ['h', 0]], ZINC), box('bord', ['d / 2 + 10', 'd / 2 + 460'], [-15, 15], ['h - 480', 'h - 30'], ALU), box('strook', ['d / 2 + 10', 'd / 2 + 460'], [-16, 16], ['h - 180', 'h - 30'], ALU), box('kast', [-225, 225], ['-d / 2 - 50', '-d / 2'], [950, 1650], ALU), box('ruit', [-205, 205], ['-d / 2 - 53', '-d / 2 - 50'], [970, 1630], GLASS)],
    types: [type('Haltepaal 3000', 'Bus stop post 3000', { h: 3000, d: 89 }, ['bushalte', 'halte', 'dienstregeling'], 'h3000')], colours: { bord: YELLOW, strook: BLUE, kast: ANTHRACITE, paal: GREY }, note: ASSUMED,
  }),
  street('fietsoverkapping', ['Fietsoverkapping', 'Bicycle shelter'], ['Vrijdragend dak op stalen kolommen boven een rij fietsen.', 'Cantilevered roof on steel columns above a row of bicycles.'], 'IfcBuildingElementProxy', 'IE-MEUBILAIR_WEGMEUBILAIR_FIETSENREK', {
    parameters: [whole('n', 'n', 'Aantal vakken', 'Number of bays', 2, 1, 12), size('a', 'a', 'Breedte vak', 'Width of a bay'), size('l', 'l', 'Diepte dak', 'Depth of the roof'), H], nodes: [pose('spanten', { countX: 'n + 1', stepX: 'a' }), ...on('spanten', box('kolom', [-50, 50], [-50, 50], [0, 'h - 130'], ZINC), box('voetplaat', [-110, 110], [-110, 110], [-15, 0], ZINC), ...sideways('spant', [[[-300, 'h - 130'], [50, 'h - 130'], ['300 - l', 'h - 45'], ['300 - l', 'h'], [-300, 'h - 40']].map(([y, z]) => [`-(${y})`, z]).reverse()], -40, 80, ZINC)), pose('gordingen', { dy: '-250', countY: 5, stepY: '(l - 100) / 4' }), ...on('gordingen', box('gording', [-150, 'n * a + 150'], [-25, 25], ['h', 'h + 50'], ZINC)), box('dak', [-200, 'n * a + 200'], [-300, 'l - 300'], ['h + 50', 'h + 80'], 'staal')],
    types: [[2500, 2200], [3900, 2500]].map(([a, l]) => type(`Fietsoverkapping, vak ${a}`, `Bicycle shelter, bay ${a}`, { a, l, h: 2300 }, [`${a}`, 'fietsenstalling', 'fietsparkeren'], `a${a}`)), colours: { dak: ANTHRACITE }, note: `${ASSUMED} De constructie en de fundering zijn niet berekend.`,
  }),
  street('fietskluis', ['Fietskluis', 'Bicycle locker'], ['Afsluitbare stalen kast voor één fiets, ook in een rij.', 'Lockable steel box for one bicycle, also in a row.'], 'IfcFurniture', 'IE-FIETSENKLUIS', {
    material: 'staal', parameters: [B, L, H, whole('n', 'n', 'Aantal kluizen', 'Number of lockers', 3, 1, 20)], nodes: [pose('rij', { countX: 'n', stepX: 'b' }), ...on('rij', box('kluis', [5, 'b - 5'], [0, 'l'], [50, 'h'], 'staal'), box('deur', [35, 'b - 35'], [-12, 0], [80, 'h - 40'], 'staal'), box('voet', [30, 'b - 30'], [40, 'l - 40'], [0, 50], ZINC), box('slot', ['b - 130', 'b - 70'], [-24, -12], ['0.55 * h', '0.55 * h + 130'], PLASTIC))],
    types: [type('Fietskluis 850 x 2000 x 1300', 'Bicycle locker 850 x 2000 x 1300', { b: 850, l: 2000, h: 1300 }, ['fietsenkluis', 'fietsparkeren', 'station'], '850x2000x1300')], colours: { kluis: PINE, deur: GREY, slot: BLACK }, note: ASSUMED,
  }),
  street('parkeerautomaat', ['Parkeerautomaat', 'Parking meter'], ['Betaalautomaat voor parkeren met scherm, toetsen en een zonnepaneel.', 'Payment machine for parking with display, keys and a solar panel.'], 'IfcElectricAppliance', 'IE-MEUBILAIR_WEGMEUBILAIR_PARKEERAUTOMAAT', {
    material: 'staal', parameters: [B, DP, H], nodes: [box('kast', ['-b / 2', 'b / 2'], ['-l / 2', 'l / 2'], [0, 'h'], 'staal'), box('front', ['-b / 2 + 20', 'b / 2 - 20'], ['-l / 2 - 6', '-l / 2'], ['0.55 * h', 'h - 60'], ALU), box('scherm', [-80, 80], ['-l / 2 - 8', '-l / 2 - 6'], ['0.8 * h', '0.8 * h + 100'], GLASS), box('toetsen', [-70, 20], ['-l / 2 - 12', '-l / 2 - 6'], ['0.68 * h', '0.68 * h + 90'], PLASTIC), box('uitgifte', [-80, 80], ['-l / 2 - 10', '-l / 2 - 6'], ['0.58 * h', '0.58 * h + 60'], PLASTIC), box('drager', [-20, 20], [-20, 20], ['h', 'h + 60'], ZINC), sideways('paneel', [[[-150, 'h + 60'], [150, 'h + 130'], [150, 'h + 150'], [-150, 'h + 80']]], '-b / 2', 'b', GLASS)],
    types: [type('Parkeerautomaat 360 x 300 x 1600', 'Parking meter 360 x 300 x 1600', { b: 360, l: 300, h: 1600 }, ['parkeermeter', 'betaalautomaat', 'parkeren'], '360x300x1600')], colours: { kast: BLUE, front: GREY, scherm: BLACK, toetsen: BLACK, uitgifte: BLACK, paneel: [0.07, 0.1, 0.22, 0.5] }, note: ASSUMED,
  }),
];

const SHEET = (n, name, file) => web(`Struyk Verwo Infra, ${name}`, `https://struykverwoinfra.nl/productselector-data/productlijnblad/${n}/productlijnblad_${file}.pdf`, 'De doorsnede, de lengte en het gewicht');
const KERBS = [
  // width at the top, width, height, height of the battered face, weight of one metre, code of the sheet
  ['28/30x24', 280, 300, 240, 120, 163.56, 50, 'hoekblokken-28-30x24'], ['34/45x25', 340, 450, 250, 120, 248, 43, 'trottoirbanden-34-45x25'], ['38/40x25', 380, 400, 250, 120, 229.12, 54, 'perronbanden-38-40x25'], ['40x20', 400, 400, 200, 10, 188, 55, 'perronbanden-40x20'],
  ['7/20x20', 70, 200, 200, 75, 83.31, 70, 'geleidebanden-7-20x20'], ['11/22x25', 110, 220, 250, 120, 115.15, 40, 'eindbanden-11-22x25'],
];
const BENDS = [[0.5, 78.5, 4, 89.4], [0.6, 94, 4, 116.9], [0.75, 59, 8, 78.1], [1, 78.5, 8, 108.7], [1.5, 78.5, 12, 115.7], [2.5, 78.5, 20, 122.6], [3, 78.5, 24, 128.39], [4, 78.5, 32, 125.6], [5, 98, 32, 158.3], [6, 94, 40, 154.07], [7, 100, 44, 163.56], [8, 96, 52, 158], [10, 98, 64, 160.45], [12, 94, 80, 154.07], [15, 98, 96, 160.45], [20, 98, 128, 160.45]];
const PAVED = [
  pave('struyk-band', ['Trottoirband Struyk Verwo Infra', 'Kerb Struyk Verwo Infra'], ['Betonnen trottoir-, perron- en geleidebanden van 1 meter, met het gewicht.', 'Concrete footway, platform and guide kerbs of 1 metre, with their weight.'], 'IfcKerb', 'VH-KANTOPSLUITING_TROTTOIRBAND', {
    material: CONCRETE, parameters: [size('bt', 'b_t', 'Breedte boven', 'Width at the top'), B, H, size('hz', 'h_z', 'Hoogte van het schuine vlak', 'Height of the battered face'), mass, wide('L', 'L', 'Lengte', 'Length', 1000, 100, 1000)], nodes: lengthwise('band', [['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['b / 2 - bt', 'h'], ['-b / 2', 'h - hz - 0.01']], CONCRETE),
    types: KERBS.map(([c, bt, b, h, hz, m]) => made('Struyk Verwo Infra', c, type(`Band ${c}`, `Kerb ${c}`, { bt, b, h, hz, m }, [c, 'trottoirband', 'betonband', ...(bt >= 380 ? ['perronband', 'bushalte'] : []), ...(bt === 70 ? ['geleideband'] : [])], c.replace('/', '-')))),
    sources: KERBS.map(([c, , , , , , n, file]) => SHEET(n, `productlijn ${c}`, file)), note: 'Het gewicht is dat van een band van 1000 mm. De hoogte van het schuine vlak is aangenomen, zo dat het gewicht klopt; de visbekverbinding en de afronding zijn niet getekend.',
  }),
  pave('struyk-bochtband', ['Bochtband 28/30x24 Struyk Verwo Infra', 'Radius kerb 28/30x24 Struyk Verwo Infra'], ['Gebogen betonnen band in zestien stralen van 0,5 tot 20 meter.', 'Curved concrete kerb in sixteen radii from 0.5 to 20 metres.'], 'IfcKerb', 'VH-KANTOPSLUITING_TROTTOIRBAND', { preview: 'r5',
    material: CONCRETE, parameters: [size('r', 'R', 'Straal', 'Radius'), { ...size('k', 'n', 'Aantal per 360°', 'Number per 360°'), kind: 'integer', unit: '1' }, size('l', 'l', 'Lengte volgens opgave', 'Stated length'), mass],
    nodes: [node('band', 'bend', { section: [['r - 300', 0], ['r', 0], ['r', 120], ['r - 20', 240], ['r - 300', 240]], angle: '360 / k' }, { material: CONCRETE })],
    types: BENDS.map(([r, l, k, m]) => made('Struyk Verwo Infra', `28/30x24 R${r}`, type(`Bochtband 28/30x24 R = ${String(r).replace('.', ',')} m`, `Radius kerb 28/30x24 R = ${r} m`, { r: r * 1000, l: l * 10, k, m }, [`R${r}`, 'bochtband', 'trottoirband'], `r${String(r).replace('.', '-')}`))), sources: [SHEET(50, 'productlijn 28/30x24', 'hoekblokken-28-30x24')], note: 'De straal is aan de buitenkant aangehouden; dat en de hoogte van het schuine vlak zijn aangenomen.',
  }),
  { ...pave('tbs-straatkolk', ['Straatkolk TBS', 'Road gully TBS'], ['Eendelige kolk van beton met een gietijzeren rand en rooster.', 'One-piece concrete gully with a cast iron frame and grating.'], 'IfcWasteTerminal', 'RI-HWA_KOLK_STRAATKOLK', {
    material: CONCRETE, parameters: [L, B, H], nodes: [box('bodem', ['-l / 2 + 30', 'l / 2 - 30'], ['-b / 2 + 30', 'b / 2 - 30'], ['-h', '80 - h'], CONCRETE), both((s, i) => [box(`wand-${i + 1}`, ['-l / 2 + 30', 'l / 2 - 30'], i ? ['b / 2 - 80', 'b / 2 - 30'] : ['30 - b / 2', '80 - b / 2'], ['80 - h', -120], CONCRETE), box(`wand-${i + 3}`, i ? ['l / 2 - 80', 'l / 2 - 30'] : ['30 - l / 2', '80 - l / 2'], ['80 - b / 2', 'b / 2 - 80'], ['80 - h', -120], CONCRETE)]),
      upright('rand', [[['-l / 2', '-b / 2'], ['l / 2', '-b / 2'], ['l / 2', 'b / 2'], ['-l / 2', 'b / 2']], [['-l / 2 + 40', '-b / 2 + 40'], ['l / 2 - 40', '-b / 2 + 40'], ['l / 2 - 40', 'b / 2 - 40'], ['-l / 2 + 40', 'b / 2 - 40']]], -120, 120, 'staal-gietijzer'), pose('spijlen', { dx: '-l / 2 + 40', countX: 'round((l - 80) / 45)', stepX: '(l - 80) / round((l - 80) / 45)' }), ...on('spijlen', box('spijl', [8, 30], ['-b / 2 + 40', 'b / 2 - 40'], [-40, 0], 'staal-gietijzer')), box('dwarsspijl', ['-l / 2 + 40', 'l / 2 - 40'], [-12, 12], [-39, -1], 'staal-gietijzer'), node('uitlaat', 'turn', { section: [['l / 2 - 30', 0], ['l / 2 - 30', 80], ['l / 2 + 60', 80], ['l / 2 + 60', 0]], dx: 0, dy: 0, dz: '-0.45 * h' }, { material: PLASTIC })],
    types: [['STR-4545', 450, 450, 900, 'C250'], ['STR-3545', 450, 350, 800, 'B125']].map(([a, l, b, h, k]) => made('TBS', a, type(`Straatkolk ${a}`, `Road gully ${a}`, { l, b, h }, [a, k, `${l}x${b}x${h}`, 'kolk', 'putje'], a.toLowerCase()))), colours: { uitlaat: [0.55, 0.32, 0.2, 0.3] }, sources: ['STR-4545', 'STR-3545'].map((a) => web(`TBS, productblad ${a}`, `https://data.tbs.nl/straatkolk/${a}.pdf`, 'De maten en de belastingklasse')), note: 'De wanden, het rooster, de uitlaat en de plaats daarvan zijn aangenomen; het stankscherm is niet getekend.',
  }), folder: 'riolering', category: 'sewer' },
];

export const FAMILIES = [...LIGHTS, ...BOARDS, ...ROADSIDE, ...LIGHTING, ...ENERGY, ...FURNITURE, ...PAVED];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-street.mjs')) writeFamilies(FAMILIES);
