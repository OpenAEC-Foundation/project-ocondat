// Objects of civil works: weirs, lock gates, culverts, fauna passages, tunnels, banks and dikes,
// jetties, road and track objects. All drawn by ourselves; no maker is copied.
//   node tools/library/import-civil.mjs
// z = 0 is the ground, the deck or the floor of the object, as its note says. Water runs along y.
import { nlcs } from './src/coding.mjs';
import { no, ringOf, size, slope, tidy, whole, wide, yes, box } from './climate.mjs';
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { shown } from './import-upgrade-building.mjs';
import { rods, round } from './machines.mjs';
import { both, can, range, set, ware } from './paints.mjs';
import { bar, facing, loft, post, ring, sideways, upright } from './shapes.mjs';

const REASON = 'De NL-SfB geldt voor gebouwen; voor grond-, weg- en waterbouw staat hier de code van NLCS.';
const DESIGN = 'De constructeur bepaalt de maten.';
const [SOIL, SAND, CLAY, STONES, GRASS, WATER, BASALT, FABRIC, REBAR] = ['grondstof-grond', 'grondstof-zand', 'grondstof-klei', 'grondstof-grind', 'gras', 'grondstof-water', 'natuursteen-basalt', 'textiel', 'betonstaal'];
/** One object: where it belongs, its IFC class and its NLCS code, where NLCS has one. */
const object = ([folder, category, ifc, code, material = 'beton'], id, name, text, parameters, parts, types, note, more = {}) => ware([folder, category, null, ifc, material, 350], id, name, text, parameters, parts, types, {
  read: false, note, classification: [IFC(ifc), NLSFB(REASON), ...(code ? [nlcs(code)] : [])], ...more,
});
const WORK = (ifc, code, material) => ['kunstwerken', 'site', ifc, code, material];
const ROAD = (ifc, code, material) => ['verkeer', 'traffic', ifc, code, material];
const DRAIN = (ifc, code, material) => ['riolering', 'sewer', ifc, code, material];
const WALL = (ifc, code, material) => ['grondkering', 'sheetpiles', ifc, code, material];
const TRACK = (ifc, code, material) => ['spoor', 'track', ifc, code, material];
const BANK = (ifc, code, material) => ['landschap', 'landscape', ifc, code, material];
const D = size('d', 'd', 'Inwendige diameter', 'Inner diameter');
const B = size('b', 'b', 'Breedte', 'Width');
const H = size('h', 'h', 'Hoogte', 'Height');
const T = size('t', 't', 'Wanddikte', 'Wall thickness');
const len = (value, minimum, maximum) => wide('L', 'L', 'Lengte', 'Length', value, minimum, maximum);
const number = (name, value, maximum, nl, en, minimum = 1) => whole(name, name, nl, en, value, minimum, maximum);
const tube = (id, z0, z1, d, t, paint, at) => post(id, [[z0, `(${d}) / 2 - ${t}`], [z0, `(${d}) / 2`], [z1, `(${d}) / 2`], [z1, `(${d}) / 2 - ${t}`]], paint, at);
/** A tube along x or y between two places. */
const pipe = (id, axis, a, b, d, t, paint, at) => round(id, axis, [[a, `(${d}) / 2`], [b, `(${d}) / 2`], [b, `(${d}) / 2 + ${t}`], [a, `(${d}) / 2 + ${t}`]], paint, at);
const comma = (v) => String(v).replace('.', ',');
/** A span from a to b at the right side, and its mirror image at the left. */
const at = (s, a, b) => (s > 0 ? [a, b] : [`-(${b})`, `-(${a})`]);
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A railing along x between x0 and x1 at y, from z: posts, a top rail and a middle rail. */
const railing = (id, x0, x1, y, z, { high = 1000, gap = 1500, d = 48, paint = 'zinc' } = {}) => [
  rods(`${id}-regel`, [[[x0, y, `${z} + ${high}`], [x1, y, `${z} + ${high}`]], [[x0, y, `${z} + ${high / 2}`], [x1, y, `${z} + ${high / 2}`]]], d, paint, 10),
  set(`${id}-rij`, { countX: `max(2, round(((${x1}) - (${x0})) / ${gap}) + 1)`, stepX: `((${x1}) - (${x0}) - ${d}) / (max(2, round(((${x1}) - (${x0})) / ${gap}) + 1) - 1)`, dx: `${x0} + ${d / 2}` }, rods(`${id}-stijl`, [[[0, y, z], [0, y, `${z} + ${high - d / 2}`]]], d, paint, 10)),
];
const named = (dutch, english, rows) => rows.map(([id, label, values, words = [], more = {}]) => ({ ...type(`${dutch} ${label}`, `${english} ${label}`, values, [label, ...words], id), ...more }));

// --- Weirs, gates and screws --------------------------------------------------------------------
const logs = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_STUW'), 'stuw-schotbalken', ['Schotbalkstuw', 'Stop log weir'], ['Betonnen bak in een watergang met sponningen waarin losse balken het waterpeil regelen, met een looprooster en leuning.', 'Concrete box in a watercourse with grooves in which loose logs set the water level, with a walkway and railing.'],
  [B, wide('h', 'h', 'Hoogte wand', 'Wall height', 1800, 600, 4000), wide('L', 'L', 'Lengte bak', 'Box length', 1600, 800, 5000), wide('t', 't', 'Wanddikte', 'Wall thickness', 200, 120, 500), number('n', 5, 20, 'Aantal balken', 'Number of logs'), wide('hb', 'h_b', 'Hoogte balk', 'Log height', 200, 100, 300), wide('tb', 't_b', 'Dikte balk', 'Log thickness', 80, 50, 150), yes('lo', 'l_o', 'Looprooster tonen', 'Show the walkway')],
  [
    box('vloer', ['-b / 2 - t', 'b / 2 + t'], ['-L / 2', 'L / 2'], ['-1.25 * t', 0], 'stone'),
    both((s, i) => upright(`wand-${i + 1}`, [[[`${s} * (b / 2 + t)`, '-L / 2'], [`${s} * (b / 2 + t)`, 'L / 2'], [`${s} * b / 2`, 'L / 2'], [`${s} * b / 2`, 'tb / 2 + 10'], [`${s} * (b / 2 + 70)`, 'tb / 2 + 10'], [`${s} * (b / 2 + 70)`, '-tb / 2 - 10'], [`${s} * b / 2`, '-tb / 2 - 10'], [`${s} * b / 2`, '-L / 2']]], 0, 'h', 'stone')),
    set('balken', { countZ: 'n', stepZ: 'hb' }, box('schotbalk', ['-b / 2 - 60', 'b / 2 + 60'], ['-tb / 2', 'tb / 2'], [2, 'hb - 2'], 'oak')),
    shown('loopvlak', 'lo', box('looprooster', ['-b / 2 - t', 'b / 2 + t'], ['tb / 2 + 60', 'L / 2'], ['h', 'h + 40'], 'zinc'), railing('leuning', '-b / 2 - t', 'b / 2 + t', 'L / 2 - 30', 'h + 40')),
  ],
  named('Schotbalkstuw', 'Stop log weir', [800, 1000, 1500, 2000, 3000].map((b) => [`b${b}`, `${b} mm`, { b }, ['stuw', 'schotbalken', 'peilregeling', 'waterkering']])),
  `Hoogte nul is de bovenkant van de vloer. De balken mogen samen niet hoger zijn dan de wand. ${DESIGN}`);

const flap = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_STUW'), 'stuw-klep', ['Kantelstuw', 'Tilting weir'], ['Stuw met een stalen klep die om een as op de vloer kantelt; twee stangen aan een balk boven het water trekken hem op.', 'Weir with a steel flap that turns about a hinge on the floor; two rods from a beam above the water pull it up.'],
  [B, size('hk', 'h_k', 'Lengte klep', 'Flap length'), slope('a', 'α', 'Stand van de klep', 'Angle of the flap', 50, 5, 85), wide('h', 'h', 'Hoogte wand', 'Wall height', 2600, 1000, 6000), wide('L', 'L', 'Lengte bak', 'Box length', 4000, 1500, 9000), wide('t', 't', 'Wanddikte', 'Wall thickness', 300, 150, 700)],
  [
    box('vloer', ['-b / 2 - t', 'b / 2 + t'], ['-L / 2', 'L / 2'], ['-1.3 * t', 0], 'stone'),
    both((s, i) => box(`wand-${i + 1}`, at(s, 'b / 2', 'b / 2 + t'), ['-L / 2', 'L / 2'], [0, 'h'], 'stone')),
    // The flap as one plate with ribs, from its hinge up and to the low water.
    sideways('klepplaat', [[['-hk / 2', 60], ['-hk / 2 + hk * cos(a)', '60 + hk * sin(a)'], ['-hk / 2 + hk * cos(a) - 16 * sin(a)', '60 + hk * sin(a) + 16 * cos(a)'], ['-hk / 2 - 16 * sin(a)', '60 + 16 * cos(a)']]], '-b / 2 + 15', 'b - 30', 'steel'),
    set('ribben', { countX: 'max(2, round(b / 700) + 1)', stepX: '(b - 130) / (max(2, round(b / 700) + 1) - 1)', dx: '-b / 2 + 60' }, sideways('rib', [[['-hk / 2 + 0.03 * hk * cos(a)', '60 + 0.03 * hk * sin(a)'], ['-hk / 2 + 0.95 * hk * cos(a)', '60 + 0.95 * hk * sin(a)'], ['-hk / 2 + 0.95 * hk * cos(a) + 50 * sin(a)', '60 + 0.95 * hk * sin(a) - 50 * cos(a)'], ['-hk / 2 + 0.03 * hk * cos(a) + 50 * sin(a)', '60 + 0.03 * hk * sin(a) - 50 * cos(a)']]], 0, 10, 'steel')),
    rods('scharnieras', [[['-b / 2', '-hk / 2', 35], ['b / 2', '-hk / 2', 35]]], 60, 'zinc', 16),
    box('hefbalk', ['-b / 2 - t', 'b / 2 + t'], ['-hk / 2 + hk * cos(a) - 110', '-hk / 2 + hk * cos(a) + 90'], ['h', 'h + 220'], 'coated'),
    both((s, i) => rods(`trekstang-${i + 1}`, [[[`${s} * (b / 2 - 120)`, '-hk / 2 + hk * cos(a) - 10', '60 + hk * sin(a)'], [`${s} * (b / 2 - 120)`, '-hk / 2 + hk * cos(a) - 10', 'h + 420']]], 40, 'zinc', 12)),
    both((s, i) => can(`hefkast-${i + 1}`, 'h + 220', 'h + 380', 180, 'green', { dx: `${s} * (b / 2 - 120)`, dy: '-hk / 2 + hk * cos(a) - 10' })),
  ],
  named('Kantelstuw', 'Tilting weir', [[1000, 1000], [1500, 1200], [2000, 1400], [3000, 1600], [4000, 1800]].map(([b, hk]) => [`${b}x${hk}`, `${b} x ${hk}`, { b, hk }, ['klepstuw', 'stuw', 'peilregeling']])),
  `Hoogte nul is de bovenkant van de vloer. Afdichtingen zijn niet getekend. ${DESIGN}`);

const leafParts = (s, i) => {
  const n = i + 1;
  const X = (a, b) => at(s, a, b);
  const own = [
    box(`achterhar-${n}`, X(0, 300), [-150, 150], [0, 'h'], 'oak'), box(`voorhar-${n}`, X('w - 260', 'w'), [-150, 150], [0, 'h'], 'oak'),
    set(`regels-${n}`, { countZ: 'nr', stepZ: '(h - 300) / (nr - 1)' }, box(`regel-${n}`, X(300, 'w - 260'), [-130, 90], [0, 300], 'oak')),
    box(`beplanking-${n}`, X(300, 'w - 260'), [90, 150], [0, 'h'], 'pine'),
    box(`rinket-${n}`, X('w / 2 - 400', 'w / 2 + 400'), [150, 180], [350, 1050], 'coated'), rods(`rinketstang-${n}`, [[[`${s} * w / 2`, 165, 1050], [`${s} * w / 2`, 165, 'h + 900']]], 50, 'zinc', 12),
    box(`loopplank-${n}`, X(100, 'w - 100'), [-650, -150], ['h - 60', 'h'], 'pine'), rods(`halsbeugel-${n}`, [[[`${s} * 150`, 0, 'h'], [`${s} * 150`, 0, 'h + 120']]], 220, 'iron', 20),
    railing(`leuning-${n}`, ...X(150, 'w - 150'), -620, 'h', { high: 1000, gap: 1400, d: 42 }),
  ];
  return set(`deur-${n}`, { swing: `${s} * g`, dx: `${-s} * b / 2` }, own);
};
const mitre = object(WORK('IfcDoor', 'KW-KUNSTWERK_SLUIS_SCHUTSLUIS', 'hout'), 'sluisdeur-punt', ['Puntdeuren voor een schutsluis', 'Mitre gates of a lock'], ['Twee houten sluisdeuren die onder een punt tegen elkaar sluiten, zodat het hoge water ze dichtdrukt; met rinketten, loopplanken en leuningen.', 'Two timber lock gates that close against each other at an angle, so that the high water presses them shut; with paddles, walkways and railings.'],
  [B, H, slope('g', 'γ', 'Hoek van de gesloten deur', 'Angle of the closed gate', 18.4, 15, 25), number('nr', 5, 14, 'Aantal regels', 'Number of rails', 3), { ...size('w', 'w', 'Breedte van een deur', 'Width of one gate'), role: 'computed' }],
  [both(leafParts)],
  named('Puntdeuren', 'Mitre gates', [[5000, 3500], [6000, 4000], [7500, 4500], [9000, 5500], [12000, 6500]].map(([b, h]) => [`${b}x${h}`, `${b} x ${h}`, { b, h }, ['sluisdeur', 'sluis', 'schutsluis', 'rinket', 'houten deur']])),
  `De breedte is de wijdte van het sluishoofd; het hoge water staat aan de kant van de punt. De kolk en de slagdrempel horen er niet bij. ${DESIGN}`, { formulas: [{ parameter: 'w', expression: '(b / 2 - 150 * sin(g)) / cos(g)' }] });

const screw = object(WORK('IfcPump', 'KW-KUNSTWERK_GEMAAL', 'staal'), 'vijzel-gemaal', ['Vijzel van een gemaal', 'Screw pump of a pumping station'], ['Schroef van Archimedes in een betonnen goot die water over een korte afstand omhoog brengt.', 'Archimedes screw in a concrete trough that lifts water over a short height.'],
  [size('d', 'd', 'Diameter vijzel', 'Screw diameter'), size('di', 'd_i', 'Diameter buis', 'Tube diameter'), wide('L', 'L', 'Lengte vijzel', 'Screw length', 6000, 2000, 18000), slope('a', 'α', 'Hellingshoek', 'Angle', 30, 22, 40), number('nb', 3, 3, 'Aantal bladen', 'Number of blades')],
  [
    // Drawn upright and leaned over as a whole; the trough lies under it.
    set('helling', { lean: '90 - a', dz: 'd / 2 + 100' },
      tube('vijzelbuis', 0, 'L', 'di', 12, 'coated'), can('tap-onder', -250, 0, 'di / 2', 'zinc'), can('tap-boven', 'L', 'L + 500', 'di / 2', 'zinc'),
      { id: 'blad', type: 'blade@1', inputs: [['r0', 'di / 2 - 1'], ['r1', 'd / 2'], ['t', 10], ['pitch', 'd'], ['turns', '(L - 200) / d'], ['count', 'nb'], ['z0', 80]].map(([name, expression]) => ({ name, expression: String(expression) })).concat([{ name: 'material', text: 'steel' }]) },
      upright('vijzelgoot', [[...range(19).map((k) => (k * Math.PI) / 18).map((a) => [`-${Math.sin(a).toFixed(5)} * (d / 2 + 12)`, `${Math.cos(a).toFixed(5)} * (d / 2 + 12)`]), ['0.25 * d', '-d / 2 - 12'], ['0.25 * d', '-d / 2 - 250'], ['-d / 2 - 260', '-d / 2 - 250'], ['-d / 2 - 260', 'd / 2 + 250'], ['0.25 * d', 'd / 2 + 250'], ['0.25 * d', 'd / 2 + 12']]], 0, 'L', 'stone'),
      can('tandwielkast', 'L + 500', 'L + 950', '0.8 * d', 'green'), can('motor', 'L + 950', 'L + 1700', '0.45 * d', 'blue')),
  ],
  named('Vijzel', 'Screw pump', [[600, 300], [900, 457], [1200, 610], [1600, 813], [2000, 1016]].map(([d, di]) => [`d${d}`, `Ø${d}`, { d, di }, ['schroef van Archimedes', 'vijzelgemaal', 'poldergemaal', 'opvoerwerktuig']])),
  `De goot is onder de vijzel getekend, met de open kant boven. Lagers en roosters horen er niet bij. ${DESIGN}`);

// --- Culverts and passages ----------------------------------------------------------------------
const culvert = object(DRAIN('IfcElementAssembly', 'KW-KUNSTWERK_DUIKER'), 'duiker-rond-kopmuur', ['Ronde duiker met kopmuren', 'Round culvert with head walls'], ['Betonnen duiker van ronde buizen onder een weg of dam, met aan beide kanten een kopmuur met vleugels.', 'Concrete culvert of round pipes below a road or dam, with a head wall with wings at both ends.'],
  [D, T, number('n', 4, 30, 'Aantal buizen', 'Number of pipes'), wide('lb', 'l_b', 'Lengte buis', 'Pipe length', 2000, 1000, 3000), wide('tm', 't_m', 'Dikte kopmuur', 'Head wall thickness', 200, 120, 500), wide('ho', 'h_o', 'Muur boven de buis', 'Wall above the pipe', 500, 200, 2000), yes('wa', 'w_a', 'Water tonen', 'Show the water')],
  [
    set('buizen', { countX: 'n', stepX: 'lb' }, pipe('duikerbuis', 'x', 2, 'lb - 2', 'd', 't', 'stone', [0, 0, 'd / 2'])),
    both((s, i) => { const [x0] = s > 0 ? ['n * lb'] : ['-tm'];
      const wing = (q, k) => upright(`vleugel-${2 * i + k + 1}`, [s > 0 ? [[`n * lb + tm`, `${q} * (0.9 * d + 400)`], ['n * lb + tm + 0.7 * d + 500', `${q} * (1.3 * d + 700)`], ['n * lb + tm + 0.7 * d + 500', `${q} * (1.3 * d + 700 + tm)`], ['n * lb + tm', `${q} * (0.9 * d + 400 + tm)`]] : [['-tm', `${q} * (0.9 * d + 400)`], ['-tm - 0.7 * d - 500', `${q} * (1.3 * d + 700)`], ['-tm - 0.7 * d - 500', `${q} * (1.3 * d + 700 + tm)`], ['-tm', `${q} * (0.9 * d + 400 + tm)`]]], '-t - 200', '0.7 * d + t + 200 + ho / 2', 'stone');
      return [sideways(`kopmuur-${i + 1}`, [rect('-0.9 * d - 400 - tm', '0.9 * d + 400 + tm', '-t - 200', 'd + t + ho'), ringOf('d / 2', 40, ['0', 'd / 2'])], x0, 'tm', 'stone'), both(wing)]; }),
    shown('waterstand', 'wa', sideways('water', [range(21).map((k) => Math.PI + (k * Math.PI) / 20).map((a) => [`${Math.cos(a).toFixed(5)} * (d / 2 - 3)`, `d / 2 + ${Math.sin(a).toFixed(5)} * (d / 2 - 3)`])], 0, 'n * lb', WATER)),
  ],
  named('Duiker', 'Culvert', [[300, 60], [400, 70], [500, 80], [600, 90], [800, 105], [1000, 130], [1250, 150], [1500, 170]].map(([d, t]) => [`d${d}`, `Ø${d}`, { d, t }, ['duiker', 'kopmuur', 'frontmuur', 'betonbuis', 'watergang']])),
  `Hoogte nul is de binnenonderkant van de buis. De moffen zijn niet getekend. De vleugels staan onder een vaste hoek. ${DESIGN}`);

const eco = object(DRAIN('IfcElementAssembly', 'FV-FAUNAPASSAGE_ECODUIKER', 'beton-prefab'), 'ecoduiker', ['Ecoduiker met looprichels', 'Culvert with fauna ledges'], ['Rechthoekige duiker met boven het water een droge richel aan beide kanten, waarover kleine dieren onder de weg door lopen.', 'Box culvert with a dry ledge above the water at both sides, on which small animals walk below the road.'],
  [B, H, T, number('n', 3, 20, 'Aantal elementen', 'Number of units'), wide('le', 'l_e', 'Lengte element', 'Unit length', 2000, 1000, 2500), wide('br', 'b_r', 'Breedte richel', 'Ledge width', 400, 250, 800), wide('hw', 'h_w', 'Waterstand', 'Water level', 500, 100, 2000)],
  [
    set('elementen', { countX: 'n', stepX: 'le' }, sideways('duikerelement', [rect('-b / 2 - t', 'b / 2 + t', '-t', 'h + t'), [['-b / 2 + 150', 0], ['-b / 2', 150], ['-b / 2', 'h - 150'], ['-b / 2 + 150', 'h'], ['b / 2 - 150', 'h'], ['b / 2', 'h - 150'], ['b / 2', 150], ['b / 2 - 150', 0]]], 3, 'le - 6', 'cast')),
    both((s, i) => box(`richel-${i + 1}`, [0, 'n * le'], at(s, 'b / 2 - br', 'b / 2'), ['hw + 150', 'hw + 250'], 'cast')),
    both((s, i) => set(`consoles-${i + 1}`, { countX: 'round(n * le / 1000)', stepX: 'n * le / round(n * le / 1000)', dx: 400 }, box(`console-${i + 1}`, [0, 80], at(s, 'b / 2 - 0.8 * br', 'b / 2'), ['hw + 60', 'hw + 150'], 'zinc'))),
    box('water', [0, 'n * le'], ['-b / 2 + 152', 'b / 2 - 152'], [1, 'hw'], WATER),
  ],
  named('Ecoduiker', 'Culvert with fauna ledges', [[2000, 1500, 180], [2500, 1500, 200], [3000, 2000, 250], [4000, 2000, 300]].map(([b, h, t]) => [`${b}x${h}`, `${b} x ${h}`, { b, h, t }, ['faunapassage', 'looprichel', 'otterrichel', 'faunavoorziening']])),
  `Hoogte nul is de binnenonderkant. Een richel werkt alleen als hij aan beide kanten op de oever aansluit. ${DESIGN}`);

const toad = object(DRAIN('IfcElementAssembly', 'FV-FAUNAPASSAGE_AMFIBIEENTUNNEL', 'beton-prefab'), 'amfibieentunnel', ['Amfibieëntunnel', 'Amphibian tunnel'], ['Lage tunnel onder een weg met een rooster bovenin voor licht en vocht, en geleidewanden die padden en salamanders ernaartoe leiden.', 'Low tunnel below a road with a grating on top for light and moisture, and guide walls that lead toads and newts to it.'],
  [B, H, number('n', 6, 30, 'Aantal elementen', 'Number of units'), wide('le', 'l_e', 'Lengte element', 'Unit length', 1000, 500, 2000), wide('t', 't', 'Wanddikte', 'Wall thickness', 60, 40, 150), wide('lg', 'l_g', 'Lengte geleidewand', 'Guide wall length', 3000, 500, 20000), wide('hg', 'h_g', 'Hoogte geleidewand', 'Guide wall height', 450, 400, 600)],
  [
    set('elementen', { countX: 'n', stepX: 'le' }, sideways('tunnelelement', [[['-b / 2 - t', '-h - t'], ['b / 2 + t', '-h - t'], ['b / 2 + t', 0], ['b / 2 - 60', 0], ['b / 2 - 60', '-t'], ['b / 2', '-t'], ['b / 2', '-h'], ['-b / 2', '-h'], ['-b / 2', '-t'], ['60 - b / 2', '-t'], ['60 - b / 2', 0], ['-b / 2 - t', 0]]], 2, 'le - 4', 'cast')),
    set('roosters', { countX: 'n * round(le / 50)', stepX: 'le / round(le / 50)', dx: 12 }, box('roosterspijl', [0, 20], ['62 - b / 2', 'b / 2 - 62'], [-35, -2], 'iron')),
    both((s, i) => both((q, k) => { const [x0, x1] = s > 0 ? ['n * le + 10', 'n * le + 60'] : [-60, -10]; return box(`geleidewand-${2 * i + k + 1}`, [x0, x1], at(q, 'b / 2', 'b / 2 + lg'), ['-h', 'hg - h'], 'cast'); })),
  ],
  named('Amfibieëntunnel', 'Amphibian tunnel', [[300, 300], [500, 320], [500, 500], [1000, 750]].map(([b, h]) => [`${b}x${h}`, `${b} x ${h}`, { b, h }, ['paddentunnel', 'faunapassage', 'geleidewand', 'kikkers']])),
  'Hoogte nul is de bovenkant van de weg. De geleidewand staat recht op de tunnel; in het werk loopt hij schuin weg.');

const fish = object(WORK('IfcElementAssembly', 'FV-FAUNAPASSAGE_VISTRAP'), 'vistrap', ['Vistrap met bekkens', 'Pool fish pass'], ['Betonnen goot met bekkens die telkens iets hoger liggen; door de spleten zwemmen vissen langs een stuw omhoog.', 'Concrete channel with pools that each lie a little higher; through the slots fish swim up past a weir.'],
  [B, size('lb', 'l_b', 'Lengte bekken', 'Pool length'), number('n', 6, 12, 'Aantal bekkens', 'Number of pools', 2), wide('dh', 'Δh', 'Verval per bekken', 'Drop per pool', 80, 40, 150), wide('h', 'h', 'Waterdiepte', 'Water depth', 800, 400, 1800), wide('bs', 'b_s', 'Breedte spleet', 'Slot width', 250, 150, 600), wide('t', 't', 'Wanddikte', 'Wall thickness', 250, 150, 500)],
  [
    both((s, i) => facing(`wand-${i + 1}`, [[[0, '-t'], ['n * lb', '(n - 1) * dh - t'], ['n * lb', '(n - 1) * dh + h + 500'], [0, 'h + 500']]], s > 0 ? 'b / 2' : '-b / 2 - t', 't', 'stone')),
    // The floor and the partitions go up a step at each pool.
    range(12).map((k) => shown(`bekken-${k + 1}`, `n > ${k}`, facing(`bodem-${k + 1}`, [rect(`${k} * lb`, `${k + 1} * lb`, k ? `${k} * dh - t + 2` : '2 - t', `${k} * dh`)], '-b / 2 + 1', 'b - 2', 'stone'),
      box(`schot-${2 * k + 1}`, [`${k} * lb`, `${k} * lb + 120`], ['-b / 2 + 1', 'b / 2 - bs - 0.18 * b'], [`${k} * dh`, `${k} * dh + h + 150`], 'cast'), box(`schot-${2 * k + 2}`, [`${k} * lb`, `${k} * lb + 120`], ['b / 2 - 0.18 * b', 'b / 2 - 1'], [`${k} * dh`, `${k} * dh + h + 150`], 'cast'),
      box(`geleideblok-${k + 1}`, [`${k} * lb + 120`, `${k} * lb + 300`], ['b / 2 - bs - 0.18 * b - 120', 'b / 2 - bs - 0.18 * b'], [`${k} * dh`, `${k} * dh + h + 150`], 'cast'))),
  ],
  named('Vistrap', 'Fish pass', [[1000, 1500], [1500, 2000], [2000, 2700], [2500, 3000]].map(([b, lb]) => [`${b}x${lb}`, `bekken ${b} x ${lb}`, { b, lb }, ['vispassage', 'bekkentrap', 'vertical slot', 'vismigratie']])),
  `Hoogte nul is de bodem bij het lage water. ${DESIGN}`);

// --- Tunnels ------------------------------------------------------------------------------------
const arc = (r, a0, a1, n) => range(n + 1).map((k) => ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180).map((a) => [`${Math.cos(a).toFixed(5)} * (${r})`, `${Math.sin(a).toFixed(5)} * (${r})`]);
const bored = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_TUNNEL', 'beton-prefab'), 'tunnelring-geboord', ['Geboorde tunnel met ringen', 'Bored tunnel with rings'], ['Ringen van betonnen segmenten die achter de tunnelboormachine worden gebouwd, met een vloer erin; de ringen staan om en om gedraaid.', 'Rings of concrete segments that are built behind the tunnel boring machine, with a floor; the rings are turned in alternation.'],
  [D, T, number('n', 4, 12, 'Aantal ringen', 'Number of rings'), wide('br', 'b_r', 'Breedte ring', 'Ring width', 1500, 1000, 2200), wide('hv', 'h_v', 'Hoogte vloer', 'Floor height', 1000, 300, 3000), yes('vl', 'v_l', 'Vloer tonen', 'Show the floor')],
  [
    // Seven segments and a key stone; each other ring is turned by half a segment.
    range(2).map((odd) => set(`ringen-${odd + 1}`, { countX: odd ? 'round(-0.499 + n / 2)' : 'round(0.499 + n / 2)', stepX: '2 * br', dx: odd ? 'br' : 0 }, range(8).map((k) => { const key = k === 7; const a0 = 97 + k * 49 + (odd ? 24.5 : 0); const a1 = a0 + (key ? 17 : 49); return sideways(`${key ? 'sluitsteen' : 'segment'}-${odd * 8 + k + 1}`, [[...arc('d / 2', a0 + 0.12, a1 - 0.12, key ? 4 : 10), ...arc('d / 2 + t', a0 + 0.12, a1 - 0.12, key ? 4 : 10).reverse()]], 4, 'br - 8', key ? 'stone' : 'cast'); }))),
    shown('vloervulling', 'vl', sideways('vloer', [[...range(21).map((k) => `(-1 + ${k / 10})`).map((u) => [`${u} * sqrt(d * hv - hv * hv)`, `-sqrt((d / 2 - 4) * (d / 2 - 4) - ${u} * ${u} * (d * hv - hv * hv) * 0.985)`]), ['0.985 * sqrt(d * hv - hv * hv)', 'hv - d / 2'], ['-0.985 * sqrt(d * hv - hv * hv)', 'hv - d / 2']]], 0, 'n * br', 'stone')),
  ],
  named('Tunnelring', 'Tunnel ring', [['metro', 'metro 5800', { d: 5800, t: 350 }], ['spoor', 'spoor 7700', { d: 7700, t: 400 }], ['weg', 'weg 10100', { d: 10100, t: 450 }], ['leiding', 'leidingen 3000', { d: 3000, t: 250 }]].map(([id, label, v]) => [id, label, v, ['tunnelsegment', 'lining', 'boortunnel', 'TBM', 'tubbing']])),
  `Hoogte nul is het hart van de tunnel. Bouten, pakkingen en de groutschil zijn niet getekend; de verdeling van de segmenten is een voorbeeld. ${DESIGN}`);

const trough = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_TUNNELBAK'), 'tunnelbak-open', ['Open tunnelbak op trekpalen', 'Open tunnel approach on tension piles'], ['Betonnen bak zonder dak voor de toerit van een tunnel; palen houden hem op zijn plaats tegen het opdrijven.', 'Concrete trough without a roof for the approach of a tunnel; piles hold it in place against uplift.'],
  [B, wide('h', 'h', 'Diepte', 'Depth', 5000, 1000, 12000), wide('L', 'L', 'Lengte moot', 'Section length', 20000, 5000, 30000), size('tv', 't_v', 'Dikte vloer', 'Floor thickness'), wide('tw', 't_w', 'Dikte wand onder', 'Wall thickness at the foot', 800, 300, 2000), wide('tk', 't_k', 'Dikte wand boven', 'Wall thickness at the top', 450, 250, 1200), wide('lp', 'L_p', 'Lengte paal', 'Pile length', 12000, 3000, 30000), wide('e', 'e', 'Afstand van de palen', 'Pile spacing', 3000, 1500, 6000), yes('pa', 'p_a', 'Palen tonen', 'Show the piles')],
  [
    sideways('bak', [[['-b / 2 - tw - 400', '-h - tv'], ['b / 2 + tw + 400', '-h - tv'], ['b / 2 + tw + 400', '-h'], ['b / 2 + tw', '-h'], ['b / 2 + tk', 900], ['b / 2', 900], ['b / 2', '-h'], ['-b / 2', '-h'], ['-b / 2', 900], ['-b / 2 - tk', 900], ['-b / 2 - tw', '-h'], ['-b / 2 - tw - 400', '-h']]], 0, 'L', 'stone'),
    sideways('wegdek', [rect('-b / 2 + 2', 'b / 2 - 2', '-h', '140 - h')], 0, 'L', 'grondstof-asfalt'),
    both((s, i) => sideways(`schampkant-${i + 1}`, [[[`${s} * b / 2`, '140 - h'], [`${s} * (b / 2 - 450)`, '140 - h'], [`${s} * (b / 2 - 430)`, '300 - h'], [`${s} * b / 2`, '300 - h']]], 0, 'L', 'cast')),
    shown('palen-aan', 'pa', set('palen', { countX: 'max(1, round(L / e))', stepX: 'L / max(1, round(L / e))', dx: 'L / max(1, round(L / e)) / 2', countY: 'round(b / e) + 1', stepY: '(b + tw) / round(b / e)', dy: '-(b + tw) / 2' }, box('trekpaal', [-200, 200], [-200, 200], ['-h - tv - lp', '-h - tv'], 'cast'))),
  ],
  named('Tunnelbak', 'Tunnel approach', [[6000, 700], [9000, 900], [12000, 1100], [16000, 1300]].map(([b, tv]) => [`b${b}`, `${b / 1000} m breed`, { b, tv }, ['toerit', 'U-bak', 'verdiepte ligging', 'folie', 'trekpaal']])),
  `Hoogte nul is het maaiveld; de wand steekt daar 0,9 m bovenuit. ${DESIGN}`);

const under = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_TUNNEL_FIETSTUNNEL', 'beton-prefab'), 'fietstunnel-koker', ['Fietstunnel van kokers', 'Cycle underpass of box units'], ['Onderdoorgang van betonnen elementen met schuine wanden, een verhoogd voetpad, leuningen en verlichting in de hoek.', 'Underpass of concrete units with sloping walls, a raised footway, handrails and lighting in the corner.'],
  [B, H, T, number('n', 6, 30, 'Aantal elementen', 'Number of units'), wide('le', 'l_e', 'Lengte element', 'Unit length', 2000, 1000, 3000), wide('bv', 'b_v', 'Breedte voetpad', 'Footway width', 1300, 0, 3000), wide('s', 's', 'Schuinte van de wand', 'Batter of the wall', 300, 0, 900)],
  [
    set('elementen', { countX: 'n', stepX: 'le' }, sideways('tunnelelement', [[['-b / 2 - t', '-t - 120'], ['b / 2 + t', '-t - 120'], ['b / 2 + s + t', 'h + t'], ['-b / 2 - s - t', 'h + t']], [['-b / 2', -120], ['-b / 2 - s', 'h'], ['b / 2 + s', 'h'], ['b / 2', -120]]], 4, 'le - 8', 'cast')),
    sideways('fietspad', [rect('-b / 2 + 2', 'b / 2 - bv - 2', -118, 0)], 0, 'n * le', 'red'), sideways('voetpad', [rect('b / 2 - bv', 'b / 2 - 2', -118, 60)], 0, 'n * le', 'pale'),
    both((s, i) => rods(`leuning-${i + 1}`, [[[0, `${s} * (b / 2 + s * 950 / h - 70)`, 950], ['n * le', `${s} * (b / 2 + s * 950 / h - 70)`, 950]]], 48, 'chrome', 12)),
    both((s, i) => set(`lampen-${i + 1}`, { countX: 'n', stepX: 'le', dx: 'le / 2 - 400' }, box(`lijnlamp-${i + 1}`, [0, 800], at(s, 'b / 2 + s - 260', 'b / 2 + s - 120'), ['h - 90', 'h - 10'], 'lit'))),
  ],
  named('Fietstunnel', 'Cycle underpass', [[4000, 2600, 300], [5000, 2700, 350], [6000, 2800, 400], [7500, 3000, 450]].map(([b, h, t]) => [`${b}x${h}`, `${b} x ${h}`, { b, h, t }, ['onderdoorgang', 'voetgangerstunnel', 'tunnelelement', 'koker']])),
  `De breedte is gemeten op de vloer; hoogte nul is het fietspad. ${DESIGN}`);

// --- Banks, dikes and quays ---------------------------------------------------------------------
const dike = object(BANK('IfcEarthworksFill', 'GW-DIJK', 'grondstof-klei'), 'dijk-dwarsprofiel', ['Dijk in dwarsprofiel', 'Dike cross-section'], ['Dijk met een kern van zand, een bekleding van klei met gras, zetsteen aan de waterkant, een binnenberm en een weg op de kruin.', 'Dike with a sand core, a clay cover with grass, set stone at the water side, an inner berm and a road on the crest.'],
  [size('h', 'h', 'Hoogte kruin', 'Crest height'), wide('bk', 'b_k', 'Breedte kruin', 'Crest width', 6000, 3000, 15000), wide('m1', 'm_1', 'Helling buiten, 1 op', 'Outer slope, 1 in', 3, 2, 8), wide('m2', 'm_2', 'Helling binnen, 1 op', 'Inner slope, 1 in', 3, 2, 8), wide('bb', 'b_b', 'Breedte binnenberm', 'Inner berm width', 8000, 1000, 40000), wide('hb', 'h_b', 'Hoogte binnenberm', 'Inner berm height', 1200, 400, 4000), wide('tk', 't_k', 'Dikte klei', 'Clay thickness', 800, 300, 2000), wide('L', 'L', 'Lengte', 'Length', 6000, 1000, 50000)].map((p) => (/^m\d$/.test(p.name) ? { ...p, kind: 'number', unit: '1' } : p)),
  [
    // Water at the left. The clay cover is one ring round the core.
    sideways('kern', [[['-bk / 2 - m1 * (h - tk) + tk', 0], ['-bk / 2 + 0.5 * tk', 'h - tk'], ['bk / 2 - 0.5 * tk', 'h - tk'], ['bk / 2 + m2 * (h - hb) - 0.5 * tk', 'hb - tk'], ['bk / 2 + m2 * (h - hb) + bb - tk', 'hb - tk'], ['bk / 2 + m2 * (h - hb) + bb - tk + m2 * (hb - tk)', 0]]], 0, 'L', SAND),
    sideways('kleibekleding', [[['-bk / 2 - m1 * h', 0], ['-bk / 2', 'h'], ['bk / 2', 'h'], ['bk / 2 + m2 * (h - hb)', 'hb'], ['bk / 2 + m2 * (h - hb) + bb', 'hb'], ['bk / 2 + m2 * (h - hb) + bb + m2 * hb', 0], ['bk / 2 + m2 * (h - hb) + bb - tk + m2 * (hb - tk)', 0], ['bk / 2 + m2 * (h - hb) + bb - tk', 'hb - tk'], ['bk / 2 + m2 * (h - hb) - 0.5 * tk', 'hb - tk'], ['bk / 2 - 0.5 * tk', 'h - tk'], ['-bk / 2 + 0.5 * tk', 'h - tk'], ['-bk / 2 - m1 * (h - tk) + tk', 0]]], 0, 'L', CLAY),
    sideways('grasmat', [[['-bk / 2 - 0.4 * m1 * h', '0.6 * h'], ['-bk / 2', 'h'], ['-bk / 2 + 800', 'h'], ['-bk / 2 + 800', 'h + 50'], ['-bk / 2 - 15', 'h + 50'], ['-bk / 2 - 0.4 * m1 * h - 15', '0.6 * h + 50']]], 0, 'L', GRASS),
    sideways('grasmat-binnen', [[['bk / 2 - 800', 'h'], ['bk / 2', 'h'], ['bk / 2 + m2 * (h - hb)', 'hb'], ['bk / 2 + m2 * (h - hb) + bb', 'hb'], ['bk / 2 + m2 * (h - hb) + bb + m2 * hb', 0], ['bk / 2 + m2 * (h - hb) + bb + m2 * hb + 150', 0], ['bk / 2 + m2 * (h - hb) + bb + 15', 'hb + 50'], ['bk / 2 + m2 * (h - hb) + 15', 'hb + 50'], ['bk / 2 + 15', 'h + 50'], ['bk / 2 - 800', 'h + 50']]], 0, 'L', GRASS),
    sideways('zetsteen', [[['-bk / 2 - m1 * h', 0], ['-bk / 2 - 0.4 * m1 * h', '0.6 * h'], ['-bk / 2 - 0.4 * m1 * h - 80', '0.6 * h + 250'], ['-bk / 2 - m1 * h - 80', 250]]], 0, 'L', BASALT),
    sideways('teenconstructie', [rect('-bk / 2 - m1 * h - 480', '-bk / 2 - m1 * h - 82', -600, 250)], 0, 'L', 'stone'),
    sideways('weg-op-kruin', [rect('-bk / 2 + 850', 'bk / 2 - 850', 'h', 'h + 60')], 0, 'L', 'grondstof-asfalt'),
  ],
  named('Dijk', 'Dike', [[3000, 'h3000'], [4500, 'h4500'], [6000, 'h6000'], [8000, 'h8000']].map(([h, id]) => [id, `${comma(h / 1000)} m hoog`, { h }, ['waterkering', 'kruin', 'teen', 'binnenberm', 'zetsteen', 'dijkbekleding']])),
  `Hoogte nul is het maaiveld, het water staat links. Het profiel is een voorbeeld: hoogte en hellingen volgen uit de toetsing van de waterkering.`);

const rubble = (k, n) => { const r = (i) => { const v = Math.sin((k + 1) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }; return r(n); };
const riprap = object(BANK('IfcCourse', 'OB-BEKLEDING_STORTSTEEN', 'natuursteen-basalt'), 'oever-stortsteen', ['Oever met stortsteen', 'Bank with riprap'], ['Talud met losse breuksteen op een filterdoek tegen golven en stroming, met een teen van zwaardere steen.', 'Slope with loose rock on a filter cloth against waves and current, with a toe of heavier rock.'],
  [size('ds', 'd_s', 'Steenmaat', 'Stone size'), wide('h', 'h', 'Hoogte talud', 'Slope height', 2000, 800, 4000), slope('a', 'α', 'Hoek van het talud', 'Angle of the slope', 22, 12, 34), wide('L', 'L', 'Lengte', 'Length', 2500, 1000, 6000), wide('wp', 'w', 'Waterpeil onder de kruin', 'Water level below the crest', 800, 100, 3500), yes('wa', 'w_a', 'Water tonen', 'Show the water'), { ...size('m', 'm', 'Helling, 1 op', 'Slope, 1 in'), kind: 'number', unit: '1', role: 'computed' }],
  [
    sideways('grondlichaam', [[['-m * h - 1000', '-h - 800'], [1500, '-h - 800'], [1500, 0], [0, 0], ['-m * h', '-h'], ['-m * h - 1000', '-h']]], 0, 'L', SOIL),
    sideways('filterdoek', [[['-m * h', '-h'], [0, 0], [300, 0], [300, 12], [0, 12], ['-m * h', '12 - h']]], 0, 'L', FABRIC),
    // Six stones that differ, as a pattern of two by three over the slope, and a loose layer on top.
    // In the frame of the slope x goes down along it and y along the bank.
    set('talud', { lean: '-a', swing: -90 }, range(9).map((k) => { const top = k > 5; const [w, d, tall, lag] = [0.84 + 0.22 * rubble(k, 1), 0.84 + 0.2 * rubble(k, 2), 0.62 + 0.25 * rubble(k, 3), rubble(k, 4)];
      const [u, v] = top ? [(k - 6) + 0.95, 0.9 + 0.3 * lag] : [(k % 3) + 0.5 + 0.12 * lag, Math.floor(k / 3) + 0.55 + 0.12 * lag];
      return set(`stenen-${k + 1}`, { countX: `round(-0.499 + (h / sin(a) - ${(u + 0.3).toFixed(2)} * ds) / (3 * ds)) + 1`, stepX: '3 * ds', dx: `${u.toFixed(3)} * ds`, countY: `round(-0.499 + (L - ${(v + 0.6).toFixed(2)} * ds) / (2 * ds)) + 1`, stepY: '2 * ds', dy: `${v.toFixed(3)} * ds`, dz: top ? '0.55 * ds' : '14' },
        loft(`breuksteen-${k + 1}`, [[0, 0.72], [0.35, 1], [0.7, 0.9], [1, 0.5]].map(([z, f]) => ring(`${(z * tall).toFixed(3)} * ds`, `-ds * ${((f * d) / 2).toFixed(3)}`, `ds * ${((f * d) / 2).toFixed(3)}`, `ds * ${(f * w).toFixed(3)}`, 2.6, 3.2)), 'grey')); })),
    set('teen', { countX: 'round(-0.499 + (L - 2 * ds) / (1.5 * ds))', stepX: '1.5 * ds', dx: 'ds', dy: '-m * h - 0.9 * ds', dz: '-h' }, loft('teensteen', [[0, 0.7], [0.4, 1], [0.8, 0.85], [1.1, 0.5]].map(([z, f]) => ring(`${z} * ds`, `-ds * ${0.75 * f}`, `ds * ${0.7 * f}`, `ds * ${1.42 * f}`, 2.8, 3)), 'grey')),
    shown('waterstand', 'wa', sideways('water', [[['-m * h - 1000', '-h'], ['-m * h', '14 - h'], ['-m * wp', '14 - wp'], ['-m * h - 1000', '14 - wp']]], 0, 'L', WATER)),
  ],
  named('Stortsteen', 'Riprap', [['45-125 mm', 110], ['90-250 mm', 200], ['5-40 kg', 260], ['10-60 kg', 300], ['40-200 kg', 420]].map(([n, ds]) => [n.replace(/[^0-9a-z]+/g, '-'), n, { ds }, ['breuksteen', 'taludbekleding', 'oeverbescherming', 'waterbouwsteen']])),
  'Hoogte nul is de kruin. De stenen zijn een patroon en geen telling; de sortering en de laagdikte volgen uit golven en stroming. De steenmaat is een gemiddelde bij de sortering.', { formulas: [{ parameter: 'm', expression: '1 / tan(a)' }] });

const blocks = object(WALL('IfcWall', 'GK-KADEMUUR_GEWICHTSCONSTRUCTIE_BLOKKENMUUR'), 'kademuur-blokken', ['Kademuur van betonblokken', 'Quay wall of concrete blocks'], ['Zware muur van gestapelde blokken die door zijn gewicht de grond keert, op een bed van steen, met een deksloof in het werk gestort.', 'Heavy wall of stacked blocks that retains the soil by its weight, on a bed of stone, with a capping cast on site.'],
  [size('h', 'h', 'Kerende hoogte', 'Retained height'), size('bv', 'b_v', 'Breedte onder', 'Width at the foot'), number('n', 5, 10, 'Aantal lagen', 'Number of courses', 3), wide('lb', 'l_b', 'Lengte blok', 'Block length', 2500, 1000, 5000), number('nl', 4, 20, 'Aantal blokken naast elkaar', 'Number of blocks side by side', 2)],
  [
    sideways('steenbed', [[['-1500', '-h - 1000'], ['bv + 1500', '-h - 1000'], ['bv + 700', '-h'], [-700, '-h']]], 0, 'nl * lb', STONES),
    range(10).map((k) => shown(`laag-${k + 1}`, `n > ${k}`, set(`blokken-${k + 1}`, { countX: k % 2 ? 'nl - 1' : 'nl', stepX: 'lb', dx: k % 2 ? 'lb / 2' : 0 }, box(`blok-${k + 1}`, [5, 'lb - 5'], [0, `bv * (1 - 0.5 * ${k} / n)`], [`-h + ${k} * (h - 1200) / n + 2`, `-h + ${k + 1} * (h - 1200) / n - 2`], 'stone')),
      ...(k % 2 ? [box(`halfblok-${k}`, [0, 'lb / 2 - 5'], [0, `bv * (1 - 0.5 * ${k} / n)`], [`-h + ${k} * (h - 1200) / n + 2`, `-h + ${k + 1} * (h - 1200) / n - 2`], 'stone'), box(`halfblok-${k + 1}`, ['(nl - 0.5) * lb + 5', 'nl * lb'], [0, `bv * (1 - 0.5 * ${k} / n)`], [`-h + ${k} * (h - 1200) / n + 2`, `-h + ${k + 1} * (h - 1200) / n - 2`], 'stone')] : []))),
    sideways('deksloof', [[[-150, -1200], ['0.5 * bv', -1200], ['0.5 * bv', 0], [-100, 0], [-150, -50]]], 0, 'nl * lb', 'cast'),
  ],
  named('Blokkenmuur', 'Block wall', [[4000, 2400], [6000, 3600], [8000, 4800], [10000, 6000]].map(([h, bv]) => [`h${h}`, `${h / 1000} m`, { h, bv }, ['gewichtsmuur', 'kade', 'blokkenmuur', 'betonblok']])),
  `Hoogte nul is de bovenkant van de kade, het water is aan de kant van -y. ${DESIGN}`);

const caisson = object(WALL('IfcElementAssembly', 'GK-KADEMUUR_GEWICHTSCONSTRUCTIE_CAISSONWAND'), 'zinkcaisson', ['Caisson voor een kade of dam', 'Caisson for a quay or dam'], ['Betonnen bak met cellen die drijvend wordt aangevoerd, op een steenbed wordt afgezonken en met zand wordt gevuld.', 'Concrete box with cells that is floated in, sunk on a bed of stone and filled with sand.'],
  [size('L', 'L', 'Lengte', 'Length'), B, H, number('nx', 4, 10, 'Cellen in de lengte', 'Cells along', 1), number('ny', 3, 6, 'Cellen in de breedte', 'Cells across', 1), wide('t', 't', 'Dikte buitenwand', 'Outer wall thickness', 400, 250, 1000), wide('ti', 't_i', 'Dikte binnenwand', 'Inner wall thickness', 250, 150, 600), wide('tv', 't_v', 'Dikte vloer', 'Floor thickness', 600, 300, 1500), wide('vu', 'v_u', 'Vulling van de cellen', 'Filling of the cells', 50, 0, 95)].map((p) => (p.name === 'vu' ? { ...p, kind: 'number', unit: '1' } : p)),
  [
    box('bodemplaat', [-600, 'L + 600'], ['-b / 2 - 600', 'b / 2 + 600'], [0, 'tv'], 'stone'),
    both((s, i) => [box(`langswand-${i + 1}`, [0, 'L'], at(s, 'b / 2 - t', 'b / 2'), ['tv', 'h'], 'stone'), box(`kopwand-${i + 1}`, s > 0 ? ['L - t', 'L'] : [0, 't'], ['-b / 2 + t', 'b / 2 - t'], ['tv', 'h'], 'stone')]),
    set('dwarswanden', { countX: 'nx - 1', stepX: '(L - 2 * t + ti) / nx', dx: 't - ti + (L - 2 * t + ti) / nx' }, box('dwarswand', [0, 'ti'], ['-b / 2 + t', 'b / 2 - t'], ['tv', 'h - 50'], 'cast')),
    set('langsschotten', { countY: 'ny - 1', stepY: '(b - 2 * t + ti) / ny', dy: '-b / 2 + t - ti + (b - 2 * t + ti) / ny', countX: 'nx', stepX: '(L - 2 * t + ti) / nx', dx: 't' }, box('langsschot', [0, '(L - 2 * t + ti) / nx - ti'], [0, 'ti'], ['tv', 'h - 50'], 'cast')),
    shown('vulling-aan', 'vu > 1', set('vullingen', { countX: 'nx', stepX: '(L - 2 * t + ti) / nx', dx: 't', countY: 'ny', stepY: '(b - 2 * t + ti) / ny', dy: '-b / 2 + t' }, box('zandvulling', [1, '(L - 2 * t + ti) / nx - ti - 1'], [1, '(b - 2 * t + ti) / ny - ti - 1'], ['tv', 'tv + (h - tv) * vu / 100'], SAND))),
  ],
  named('Caisson', 'Caisson', [[15000, 8000, 8000], [20000, 12000, 12000], [30000, 15000, 15000]].map(([L, b, h]) => [`${L / 1000}x${b / 1000}x${h / 1000}`, `${L / 1000} x ${b / 1000} x ${h / 1000} m`, { L, b, h }, ['zinkcaisson', 'cellen', 'havendam', 'kademuur']])),
  `De cellen staan open; de vulling is in procenten van de hoogte. ${DESIGN}`);

const diaphragm = object(WALL('IfcWall', 'GC-DIEPWAND'), 'diepwand', ['Diepwand in panelen', 'Diaphragm wall in panels'], ['Betonwand die in een met steunvloeistof gevulde sleuf wordt gemaakt, paneel na paneel, met een wapeningskorf en voegen ertussen.', 'Concrete wall that is made in a trench filled with slurry, panel after panel, with a reinforcement cage and joints in between.'],
  [size('t', 't', 'Dikte', 'Thickness'), wide('bp', 'b_p', 'Breedte paneel', 'Panel width', 2800, 2000, 7500), wide('L', 'L', 'Diepte', 'Depth', 18000, 5000, 50000), number('n', 3, 10, 'Aantal panelen', 'Number of panels'), wide('bl', 'b_l', 'Vrijgehouden kop van het eerste paneel', 'Uncovered head of the first panel', 2500, 0, 6000), wide('c', 'c', 'Dekking', 'Cover', 75, 50, 120)],
  [
    // The head of the first panel is left away, so that its cage can be seen.
    set('panelen', { countX: 'n - 1', stepX: 'bp', dx: 'bp' }, upright('paneel', [rect(4, 'bp - 4', '-t / 2', 't / 2')], '-L', 'L', 'stone')),
    upright('paneel-korf', [rect(4, 'bp - 4', '-t / 2', 't / 2')], '-L', 'L - bl', 'stone'),
    shown('kop-vrij', 'bl > 400', both((s, i) => set(`staven-${i + 1}`, { countX: 'round(-0.499 + (bp - 2 * c - 100) / 200) + 1', stepX: 200, dx: '(bp - 200 * round(-0.499 + (bp - 2 * c - 100) / 200)) / 2' }, rods(`langsstaaf-${i + 1}`, [[[0, `${s} * (t / 2 - c - 20)`, '-bl'], [0, `${s} * (t / 2 - c - 20)`, 300]]], 32, REBAR, 8))),
      set('beugels', { countZ: 'round(-0.499 + (bl - 150) / 300) + 1', stepZ: 300, dz: '-bl + 100' }, rods('beugel', [[['c + 20', '-t / 2 + c', 0], ['bp - c - 20', '-t / 2 + c', 0]], [['bp - c - 20', '-t / 2 + c', 0], ['bp - c - 20', 't / 2 - c', 0]], [['bp - c - 20', 't / 2 - c', 0], ['c + 20', 't / 2 - c', 0]], [['c + 20', 't / 2 - c', 0], ['c + 20', '-t / 2 + c', 0]]], 16, REBAR, 8))),
    both((s, i) => box(`geleidebalk-${i + 1}`, ['-200', 'n * bp + 200'], at(s, 't / 2 + 30', 't / 2 + 280'), [-1000, 0], 'cast')),
  ],
  named('Diepwand', 'Diaphragm wall', [600, 800, 1000, 1200, 1500].map((t) => [`t${t}`, `${t} mm`, { t }, ['bouwkuip', 'paneel', 'bentoniet', 'slurry wall', 'keerwand']])),
  `Hoogte nul is het maaiveld. De geleidebalken blijven na het graven vaak niet staan. ${DESIGN}`);

// --- Jetties and waterways ----------------------------------------------------------------------
const jetty = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_STEIGER', 'hout'), 'steiger-hout', ['Houten aanlegsteiger', 'Timber jetty'], ['Steiger op houten palen met kespen, liggers en een dek van planken, met een leuning en een trapje naar het water.', 'Jetty on timber piles with cross heads, beams and a deck of boards, with a railing and a ladder to the water.'],
  [B, size('dp', 'd_p', 'Diameter paal', 'Pile diameter'), number('n', 3, 20, 'Aantal vakken', 'Number of bays'), wide('a', 'a', 'Afstand van de jukken', 'Spacing of the trestles', 3000, 1500, 5000), wide('Lp', 'L_p', 'Lengte paal', 'Pile length', 7000, 2000, 18000), wide('bd', 'b_d', 'Breedte dekplank', 'Deck board width', 145, 90, 200), yes('le', 'l_e', 'Leuning tonen', 'Show the railing'), yes('la', 'l_a', 'Trapje tonen', 'Show the ladder')],
  [
    set('jukken', { countX: 'n + 1', stepX: 'a', dx: 200 }, both((s, i) => can(`paal-${i + 1}`, '-Lp', -420, 'dp', 'oak', { dy: `${s} * (b / 2 - dp / 2 - 50)` })), both((s, i) => box(`kesp-${i + 1}`, at(s, 'dp / 2 - 20', 'dp / 2 + 80'), ['-b / 2', 'b / 2'], [-440, -240], 'oak'))),
    set('liggers', { countY: 'max(2, round(b / 700) + 1)', stepY: '(b - 200) / (max(2, round(b / 700) + 1) - 1)', dy: '-b / 2 + 50' }, box('ligger', [0, 'n * a + 400'], [0, 100], [-240, -40], 'oak')),
    set('dekdelen', { countX: 'round(-0.499 + (n * a + 400) / (bd + 8))', stepX: 'bd + 8' }, box('dekplank', [0, 'bd'], ['-b / 2', 'b / 2'], [-40, 0], 'pine')),
    shown('leuning-aan', 'le', set('leuningpalen', { countX: 'n + 1', stepX: 'a', dx: 200 }, box('leuningstijl', [-45, 45], ['-b / 2 - 90', '-b / 2'], [-240, 1100], 'oak')), box('handregel', [100, 'n * a + 300'], ['-b / 2 - 115', '-b / 2 + 25'], [1100, 1145], 'pine'), box('knieregel', [100, 'n * a + 300'], ['-b / 2', '-b / 2 + 35'], [500, 640], 'pine')),
    shown('trapje', 'la', both((s, i) => rods(`trapboom-${i + 1}`, [[[`n * a / 2 + ${s} * 220`, 'b / 2 + 60', -1900], [`n * a / 2 + ${s} * 220`, 'b / 2 + 60', 700]]], 42, 'chrome', 12)), set('sporten', { countZ: 8, stepZ: 250, dz: -1800 }, rods('sport', [[['n * a / 2 - 220', 'b / 2 + 60', 0], ['n * a / 2 + 220', 'b / 2 + 60', 0]]], 32, 'chrome', 10))),
  ],
  named('Aanlegsteiger', 'Jetty', [[1200, 200], [1500, 220], [2000, 250], [3000, 300]].map(([b, dp]) => [`b${b}`, `${b} mm breed`, { b, dp }, ['steiger', 'vlonder', 'aanlegplaats', 'kesp']])),
  `Hoogte nul is het dek. ${DESIGN}`);

const pontoon = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_PONTON', 'beton'), 'drijfsteiger', ['Drijvende steiger', 'Floating pontoon'], ['Betonnen drijfbak met een houten dek, bolders en rubber, die langs twee stalen palen met het water op en neer gaat.', 'Concrete float with a timber deck, bollards and rubber, that moves up and down with the water along two steel piles.'],
  [B, size('L', 'L', 'Lengte', 'Length'), wide('h', 'h', 'Hoogte drijfbak', 'Float height', 1000, 500, 2500), wide('v', 'v', 'Vrijboord', 'Freeboard', 500, 250, 1200), wide('dp', 'd_p', 'Diameter geleidepaal', 'Guide pile diameter', 406, 219, 914), wide('Lp', 'L_p', 'Lengte geleidepaal', 'Guide pile length', 12000, 5000, 25000)],
  [
    box('drijfbak', [0, 'L'], ['-b / 2', 'b / 2'], ['-h', -60], 'stone'),
    set('dekdelen', { countX: 'round(-0.499 + L / 150)', stepX: 'L / round(-0.499 + L / 150)' }, box('dekplank', [3, 'L / round(-0.499 + L / 150) - 3'], ['-b / 2', 'b / 2'], [-60, -20], 'pine')),
    both((s, i) => box(`wrijfrubber-${i + 1}`, [0, 'L'], at(s, 'b / 2', 'b / 2 + 90'), [-260, -100], 'rubber')),
    both((s, i) => both((q, k) => { const n = 2 * i + k + 1; return [rods(`haalkam-${n}`, [[[`L / 2 + ${s} * L / 3 - 150`, `${q} * (b / 2 - 150)`, 70], [`L / 2 + ${s} * L / 3 + 150`, `${q} * (b / 2 - 150)`, 70]]], 40, 'iron', 12), rods(`haalkamvoet-${n}`, [-60, 60].map((x) => [[`L / 2 + ${s} * L / 3 + ${x}`, `${q} * (b / 2 - 150)`, -20], [`L / 2 + ${s} * L / 3 + ${x}`, `${q} * (b / 2 - 150)`, 70]]), 36, 'iron', 12)]; })),
    [0.12, 0.88].map((u, i) => [tube(`geleidepaal-${i + 1}`, '2500 - Lp', 2500, 'dp', 10, 'coated', { dx: `${u} * L`, dy: 'b / 2 + dp / 2 + 190' }), post(`paalkop-${i + 1}`, [[2500, 0], [2500, 'dp / 2 + 15'], ['2500 + 0.5 * dp', 0]], 'white', { dx: `${u} * L`, dy: 'b / 2 + dp / 2 + 190' }),
      box(`geleidebeugel-${2 * i + 1}`, [`${u} * L - dp / 2 - 130`, `${u} * L - dp / 2 - 30`], ['b / 2 - 100', 'b / 2 + dp + 320'], [-20, 80], 'zinc'), box(`geleidebeugel-${2 * i + 2}`, [`${u} * L + dp / 2 + 30`, `${u} * L + dp / 2 + 130`], ['b / 2 - 100', 'b / 2 + dp + 320'], [-20, 80], 'zinc'), box(`geleidesluiting-${i + 1}`, [`${u} * L - dp / 2 - 30`, `${u} * L + dp / 2 + 30`], ['b / 2 + dp + 220', 'b / 2 + dp + 320'], [-20, 80], 'zinc')]),
    upright('water', [rect(-1500, 'L + 1500', '-b / 2 - 1500', '-b / 2 - 95')], '-v - 30', 30, WATER),
  ],
  named('Drijfsteiger', 'Floating pontoon', [[2400, 12000], [3000, 15000], [4000, 20000]].map(([b, L]) => [`${b}x${L}`, `${comma(b / 1000)} x ${L / 1000} m`, { b, L }, ['ponton', 'jachthaven', 'aanlegsteiger', 'geleidepaal']])),
  `Hoogte nul is het dek; een strook water laat het vrijboord zien. ${DESIGN}`);

const buoys = [['spits', ['Spitse boei', 'Conical buoy'], 'green', ['Groene spitse boei die de rechteroever van een vaarwater aangeeft, met een topteken, een radarreflector en een ketting.', 'Green conical buoy that marks the right bank of a fairway, with a top mark, a radar reflector and a chain.']],
  ['stomp', ['Stompe boei', 'Can buoy'], 'red', ['Rode stompe boei die de linkeroever van een vaarwater aangeeft, met een topteken, een radarreflector en een ketting.', 'Red can buoy that marks the left bank of a fairway, with a top mark, a radar reflector and a chain.']]].map(([id, name, paint, text]) => object(WORK('IfcSign', 'IE-MEUBILAIR_WATERWEGMEUBILAIR_BOEI', 'staal'), `boei-${id}`, name, text,
  [D, wide('hb', 'h_b', 'Hoogte boven water', 'Height above the water', 1800, 600, 5000), wide('lk', 'l_k', 'Lengte ketting', 'Chain length', 3000, 500, 20000), yes('to', 't_o', 'Topteken tonen', 'Show the top mark')].map((p) => (p.name === 'd' ? { ...p, names: size('d', 'd', 'Diameter', 'Diameter').names } : p)),
  [
    post('drijflichaam', id === 'spits' ? [[-500, 0], [-500, '0.3 * d'], [-200, '0.5 * d'], [150, '0.5 * d'], [250, '0.44 * d'], ['hb', '0.06 * d'], ['hb', 0]] : [[-500, 0], [-500, '0.3 * d'], [-200, '0.5 * d'], [150, '0.5 * d'], [250, '0.4 * d'], ['hb', '0.36 * d'], ['hb', 0]], paint),
    can('staart', -1100, -500, '0.16 * d', 'coated'), can('tegengewicht', -1300, -1100, '0.4 * d', 'iron'),
    shown('topteken-aan', 'to', can('topstang', 'hb', 'hb + 350', 40, 'coated'), id === 'spits' ? post('topteken', [['hb + 350', 0], ['hb + 350', '0.2 * d'], ['hb + 350 + 0.4 * d', 0]], paint) : can('topteken', 'hb + 350', 'hb + 350 + 0.36 * d', '0.34 * d', paint)),
    both((s, i) => facing(`hijsoog-${i + 1}`, [[[`${s} * 0.5 * d`, 0], [`${s} * (0.5 * d + 70)`, 30], [`${s} * (0.5 * d + 70)`, 90], [`${s} * 0.5 * d`, 120]]], -10, 20, 'zinc')),
    set('ketting', { countZ: 'max(1, round(-0.499 + lk / 220))', stepZ: -220, dz: -1300 }, rods('schalm', [[[-35, 0, -160], [-35, 0, 0]], [[35, 0, -160], [35, 0, 0]], [[-35, 0, 0], [35, 0, 0]], [[-35, 0, -160], [35, 0, -160]], [[0, -35, -200], [0, 35, -200]]], 22, 'iron', 8)),
  ],
  named(name[0], name[1], [600, 900, 1200, 1500].map((d) => [`d${d}`, `Ø${d}`, { d }, ['ton', 'vaarwegmarkering', 'betonning', paint === 'red' ? 'rood' : 'groen', 'SIGNI']])),
  'Hoogte nul is de waterlijn. De betekenis van kleur en vorm volgt uit het reglement voor de vaarweg; de maten zijn een voorbeeld.'));

// --- Bridges and roads --------------------------------------------------------------------------
const truss = object(WORK('IfcElementAssembly', 'KW-KUNSTWERK_BRUG_FIETSBRUG', 'staal'), 'vakwerkbrug-fiets', ['Vakwerkbrug voor fietsers', 'Truss bridge for cyclists'], ['Stalen brug waarvan de twee vakwerken aan weerszijden van het dek ook de leuning dragen.', 'Steel bridge of which the two trusses at both sides of the deck also carry the railing.'],
  [size('L', 'L', 'Overspanning', 'Span'), number('n', 8, 20, 'Aantal vakken', 'Number of bays', 4), wide('b', 'b', 'Breedte dek', 'Deck width', 3000, 1500, 5000), size('hv', 'h_v', 'Hoogte vakwerk', 'Truss height'), wide('dk', 'd_k', 'Koker randstaaf', 'Chord size', 180, 80, 350), wide('dd', 'd_d', 'Diagonaal', 'Diagonal', 100, 48, 220)],
  [
    both((s, i) => [box(`onderrand-${i + 1}`, [0, 'L'], at(s, 'b / 2 + 60', 'b / 2 + 60 + dk'), ['-dk - 60', -60], 'coated'), box(`bovenrand-${i + 1}`, [0, 'L'], at(s, 'b / 2 + 60', 'b / 2 + 60 + dk'), ['hv - 60 - 2 * dk', 'hv - 60 - dk'], 'coated'),
      set(`stijlen-${i + 1}`, { countX: 'n + 1', stepX: '(L - dk) / n', dx: 'dk / 2' }, box(`stijl-${i + 1}`, ['-dd / 2', 'dd / 2'], at(s, 'b / 2 + 60 + (dk - dd) / 2', 'b / 2 + 60 + (dk + dd) / 2'), [-60, 'hv - 60 - 2 * dk'], 'coated')),
      // The diagonals slope towards the middle of the span.
      set(`diagonalen-links-${i + 1}`, { countX: 'round(-0.499 + n / 2)', stepX: '(L - dk) / n', dx: 'dk / 2' }, rods(`diagonaal-${2 * i + 1}`, [[[0, `${s} * (b / 2 + 60 + dk / 2)`, 'hv - 60 - 2 * dk'], ['(L - dk) / n', `${s} * (b / 2 + 60 + dk / 2)`, -60]]], '0.8 * dd', 'coated', 12)),
      set(`diagonalen-rechts-${i + 1}`, { countX: 'n - round(-0.499 + n / 2)', stepX: '(L - dk) / n', dx: 'dk / 2 + round(-0.499 + n / 2) * (L - dk) / n' }, rods(`diagonaal-${2 * i + 2}`, [[[0, `${s} * (b / 2 + 60 + dk / 2)`, -60], ['(L - dk) / n', `${s} * (b / 2 + 60 + dk / 2)`, 'hv - 60 - 2 * dk']]], '0.8 * dd', 'coated', 12)),
      rods(`leuningregel-${i + 1}`, [0.28, 0.42, 0.56, 0.7].map((u) => [['dk', `${s} * (b / 2 + 40)`, `1400 * ${u}`], ['L - dk', `${s} * (b / 2 + 40)`, `1400 * ${u}`]]), 30, 'zinc', 10)]),
    set('dwarsdragers', { countX: 'n + 1', stepX: '(L - dk) / n', dx: 'dk / 2' }, box('dwarsdrager', ['-dd / 2', 'dd / 2'], ['-b / 2 - 60', 'b / 2 + 60'], ['-60 - dk', '-70'], 'coated')),
    set('dekdelen', { countX: 'round(-0.499 + L / 155)', stepX: 'L / round(-0.499 + L / 155)' }, box('dekplank', [3, 'L / round(-0.499 + L / 155) - 3'], ['-b / 2', 'b / 2'], [-60, 0], 'oak')),
  ],
  named('Vakwerkbrug', 'Truss bridge', [[12000, 1500], [18000, 1700], [24000, 2000], [30000, 2400]].map(([L, hv]) => [`l${L}`, `${L / 1000} m`, { L, hv }, ['fietsbrug', 'voetgangersbrug', 'vakwerk', 'stalen brug']])),
  `Hoogte nul is de bovenkant van het dek. Opleggingen, windverband en zeeg zijn niet getekend. ${DESIGN}`);

const fingers = object(WORK('IfcDiscreteAccessory', 'KW-VOEGOVERGANG', 'staal'), 'voegovergang-vinger', ['Vingervoegovergang', 'Finger expansion joint'], ['Stalen voeg in een brugdek waarvan de vingers in elkaar schuiven, zodat het dek kan uitzetten en het verkeer er zonder klap over rijdt.', 'Steel joint in a bridge deck of which the fingers slide into each other, so that the deck can expand and traffic passes without a bump.'],
  [size('w', 'w', 'Bewegingsruimte', 'Movement'), wide('L', 'L', 'Lengte', 'Length', 1500, 500, 12000), wide('bv', 'b_v', 'Breedte vinger', 'Finger width', 50, 30, 120), wide('o', 'o', 'Opening van de voeg', 'Joint opening', 40, 10, 300), wide('tp', 't_p', 'Dikte plaat', 'Plate thickness', 50, 25, 100), yes('go', 'g_o', 'Goot tonen', 'Show the gutter')],
  [
    both((s, i) => [box(`basisplaat-${i + 1}`, [0, 'L'], at(s, 'o / 2 + w / 2', 'o / 2 + w / 2 + 260'), ['-tp', 0], 'steel'),
      set(`vingers-${i + 1}`, { countX: 'round(-0.499 + L / (2 * bv + 12)) - 1', stepX: '2 * bv + 12', dx: s > 0 ? 'bv / 2' : '1.5 * bv + 6' }, box(`vinger-${i + 1}`, [0, 'bv'], at(s, 'o / 2 - w / 2', 'o / 2 + w / 2'), ['-tp', 0], 'steel')),
      set(`bouten-${i + 1}`, { countX: 'round(L / 250)', stepX: 'L / round(L / 250)', dx: 100 }, can(`boutkop-${i + 1}`, -12, 1, 46, 'zinc', { dy: `${s} * (o / 2 + w / 2 + 130)` }), can(`ankerbout-${i + 1}`, '-tp - 260', '-tp', 24, 'zinc', { dy: `${s} * (o / 2 + w / 2 + 130)` })),
      box(`dekbeton-${i + 1}`, [0, 'L'], at(s, 'o / 2 + w / 2 + 262', 'o / 2 + w / 2 + 600'), ['-tp - 280', 0], 'stone')]),
    shown('goot-aan', 'go', sideways('goot', [[['-w / 2 - o / 2', '-tp - 20'], ['-w / 2 - o / 2 + 6', '-tp - 20'], ['-40', '-tp - 180'], [40, '-tp - 180'], ['w / 2 + o / 2 - 6', '-tp - 20'], ['w / 2 + o / 2', '-tp - 20'], [45, '-tp - 188'], [-45, '-tp - 188']]], 0, 'L', 'rubber')),
  ],
  named('Vingervoeg', 'Finger joint', [100, 160, 240, 320].map((w) => [`w${w}`, `${w} mm`, { w }, ['dilatatie', 'voegovergang', 'brugdek', 'vingervoeg']])),
  `Hoogte nul is het wegdek; de voeg loopt langs x. ${DESIGN}`);

const cushion = object(ROAD('IfcImpactProtectionDevice', 'BV-OBSTAKELBEVEILIGER', 'staal'), 'obstakelbeveiliger', ['Obstakelbeveiliger', 'Crash cushion'], ['Kreukelzone voor een vast obstakel langs de weg: portalen op een rail met energieopnemende vakken ertussen en planken langs de zijkant.', 'Crumple zone in front of a fixed obstacle beside the road: frames on a rail with energy absorbing bays in between and rails along the sides.'],
  [number('n', 6, 12, 'Aantal vakken', 'Number of bays', 2), wide('a', 'a', 'Lengte vak', 'Bay length', 950, 600, 1500), wide('b1', 'b_1', 'Breedte voor', 'Width at the front', 700, 400, 2000), size('b2', 'b_2', 'Breedte achter', 'Width at the back'), wide('h', 'h', 'Hoogte', 'Height', 850, 600, 1100)],
  [
    both((s, i) => box(`geleidebalk-${i + 1}`, [-200, 'n * a + 300'], at(s, 90, 190), [0, 70], 'zinc')),
    range(13).map((k) => shown(`vak-${k + 1}`, `n > ${k - 1}`, box(`portaalregel-${k + 1}`, [`${k} * a - 40`, `${k} * a + 40`], [`-(b1 + (b2 - b1) * ${k} / n) / 2 + 10`, `(b1 + (b2 - b1) * ${k} / n) / 2 - 10`], ['h - 110', 'h - 30'], 'zinc'), both((s, i) => box(`portaalstijl-${2 * k + i + 1}`, [`${k} * a - 40`, `${k} * a + 40`], at(s, `(b1 + (b2 - b1) * ${k} / n) / 2 - 90`, `(b1 + (b2 - b1) * ${k} / n) / 2 - 10`), [80, 'h - 110'], 'zinc')), box(`glijschoen-${k + 1}`, [`${k} * a - 40`, `${k} * a + 40`], [`-(b1 + (b2 - b1) * ${k} / n) / 2 + 92`, `(b1 + (b2 - b1) * ${k} / n) / 2 - 92`], [72, 150], 'zinc'))),
    range(12).map((k) => shown(`kreukel-${k + 1}`, `n > ${k}`, box(`kreukelblok-${k + 1}`, [`${k} * a + 60`, `${k + 1} * a - 60`], ['-0.28 * b1', '0.28 * b1'], [190, 'h - 140'], 'yellow'),
      // The side rails overlap like scales, away from the traffic.
      both((s, i) => range(2).map((q) => upright(`flankplank-${4 * k + 2 * i + q + 1}`, [[[`${k} * a - 45`, `${s} * ((b1 + (b2 - b1) * ${k} / n) / 2 + 30)`], [`${k + 1} * a + 180`, `${s} * ((b1 + (b2 - b1) * ${k + 1} / n) / 2 - 2)`], [`${k + 1} * a + 180`, `${s} * ((b1 + (b2 - b1) * ${k + 1} / n) / 2 + 4)`], [`${k} * a - 45`, `${s} * ((b1 + (b2 - b1) * ${k} / n) / 2 + 36)`]]], q ? 'h - 300' : 'h - 640', 290, 'zinc'))))),
    post('neus', [['h - 650', 0], ['h - 650', 'b1 / 2 - 20'], ['h - 20', 'b1 / 2 - 20'], ['h - 20', 0]], 'yellow', { dx: '-b1 / 2 + 60' }),
    box('achterstut', ['n * a + 60', 'n * a + 300'], ['-b2 / 2 + 60', 'b2 / 2 - 60'], [72, 'h - 20'], 'stone'),
  ],
  named('Obstakelbeveiliger', 'Crash cushion', [[700, 'parallel'], [1100, 'taps-1100'], [1600, 'taps-1600'], [2200, 'taps-2200']].map(([b2, id]) => [id, `${b2} mm achter`, { b2 }, ['botsabsorber', 'puntstuk', 'kreukelzone', 'bermbeveiliging']])),
  'Het verkeer komt van links. Een algemene vorm: een echte obstakelbeveiliger is als geheel getest en wordt op snelheidsklasse gekozen.');

const grid = object(ROAD('IfcDiscreteAccessory', 'FV-GELEIDING_WILDROOSTER', 'staal'), 'wildrooster', ['Wildrooster in de weg', 'Cattle grid'], ['Put met ronde buizen waar voertuigen overheen rijden en hoefdieren niet, met een uitklimplaat voor kleine dieren.', 'Pit with round tubes that vehicles can cross and hoofed animals cannot, with a ramp out for small animals.'],
  [B, size('L', 'L', 'Lengte in de rijrichting', 'Length along the road'), wide('db', 'd_b', 'Diameter buis', 'Tube diameter', 114, 76, 168), wide('o', 'o', 'Opening tussen de buizen', 'Gap between the tubes', 110, 60, 150), wide('hp', 'h_p', 'Diepte put', 'Pit depth', 500, 300, 1200), wide('t', 't', 'Dikte putwand', 'Pit wall thickness', 200, 120, 400), yes('he', 'h_e', 'Zijhekken tonen', 'Show the side fences')],
  [
    box('putbodem', ['-t', 'L + t'], ['-b / 2 - t', 'b / 2 + t'], ['-hp - 150', '-hp'], 'stone'),
    both((s, i) => [box(`putwand-lang-${i + 1}`, ['-t', 'L + t'], at(s, 'b / 2', 'b / 2 + t'), ['-hp', 0], 'stone'), box(`putwand-kop-${i + 1}`, s > 0 ? ['L', 'L + t'] : ['-t', 0], ['-b / 2', 'b / 2'], ['-hp', 0], 'stone')]),
    set('dragers', { countY: 'max(2, round(b / 900) + 1)', stepY: '(b - 240) / (max(2, round(b / 900) + 1) - 1)', dy: '-b / 2 + 70' }, box('drager', [0, 'L'], [0, 100], ['-db - 205', '-db - 5'], 'zinc')),
    set('buizen', { countX: 'round(-0.499 + (L - 40) / (db + o))', stepX: 'db + o', dx: '(L - (round(-0.499 + (L - 40) / (db + o)) - 1) * (db + o)) / 2' }, pipe('roosterbuis', 'y', '-b / 2 + 2', 'b / 2 - 2', 'db - 12', 6, 'zinc', [0, 0, '-db / 2'])),
    facing('uitklimplaat', [[[20, '-hp'], ['0.35 * L', '-hp'], [20, '-db - 230']]], '-b / 2 + 180', 250, 'stone'),
    shown('hekken', 'he', both((s, i) => railing(`zijhek-${i + 1}`, 0, 'L', `${s} * (b / 2 + t / 2)`, 0, { high: 1200, gap: 1000, d: 60 }))),
  ],
  named('Wildrooster', 'Cattle grid', [[3000, 2400], [4000, 3000], [5000, 3000], [6000, 4000]].map(([b, L]) => [`${b}x${L}`, `${b} x ${L}`, { b, L }, ['veerooster', 'faunavoorziening', 'begrazing', 'natuurgebied']])),
  `Hoogte nul is het wegdek. Naast het rooster hoort een hek of poort voor ruiters en fietsers. ${DESIGN}`);

const marker = object(ROAD('IfcSign', 'VW-HECTOMETRERING', 'metaal-aluminium'), 'hectometerpaal', ['Hectometerpaal', 'Hectometre post'], ['Paal in de berm met een groen bord waarop het wegnummer, de afstand en de rijbaan staan.', 'Post in the verge with a green sign that shows the road number, the distance and the carriageway.'],
  [B, H, wide('hp', 'h_p', 'Hoogte onderkant bord', 'Height to the sign', 900, 500, 2200), wide('dp', 'd_p', 'Diameter paal', 'Post diameter', 60, 48, 90), wide('lg', 'l_g', 'Diepte in de grond', 'Depth in the ground', 700, 400, 1200)],
  [
    can('paal', '-lg', 'hp + h - 40', 'dp', 'zinc'), can('paalkap', 'hp + h - 40', 'hp + h - 30', 'dp + 6', 'dark'), box('grondpen', [-180, 180], [-12, 12], ['60 - lg', '85 - lg'], 'zinc'),
    facing('bord', [[[`-b / 2 + 20`, 'hp'], ['b / 2 - 20', 'hp'], ['b / 2', 'hp + 20'], ['b / 2', 'hp + h - 20'], ['b / 2 - 20', 'hp + h'], ['-b / 2 + 20', 'hp + h'], ['-b / 2', 'hp + h - 20'], ['-b / 2', 'hp + 20']]], '-dp / 2 - 6', 3, 'green'),
    [0.2, 0.5, 0.8].map((u, i) => box(`belettering-${i + 1}`, [i === 1 ? '-0.36 * b' : '-0.22 * b', i === 1 ? '0.36 * b' : '0.22 * b'], ['-dp / 2 - 6.6', '-dp / 2 - 6'], [`hp + h * ${u} - 0.07 * h`, `hp + h * ${u} + 0.07 * h`], 'white')),
    both((s, i) => box(`bordbeugel-${i + 1}`, ['-dp / 2 - 20', 'dp / 2 + 20'], ['-dp / 2 - 3', 'dp / 2 + 3'], [`hp + h / 2 + ${s} * 0.35 * h - 12`, `hp + h / 2 + ${s} * 0.35 * h + 12`], 'zinc')),
  ],
  named('Hectometerpaal', 'Hectometre post', [[300, 400], [400, 600], [600, 800]].map(([b, h]) => [`${b}x${h}`, `${b} x ${h}`, { b, h }, ['hectometerbord', 'kilometrering', 'bermpaal', 'wegnummer']])),
  'De witte vlakken geven de plaats van de tekst aan. Hoogte nul is het maaiveld.');

// --- Water storage and sewers -------------------------------------------------------------------
const swale = object(DRAIN('IfcElementAssembly', 'RI-ITR_RESERVOIR_INFILTRATIERESERVOIR_WADI', 'grondstof-grond'), 'wadi', ['Wadi met slokop', 'Swale with overflow'], ['Ondiepe greppel met gras die regenwater opvangt en laat wegzakken in een koffer met grind en een drain; bij veel regen loopt het over in de slokop.', 'Shallow grass ditch that holds rainwater and lets it soak into a gravel trench with a drain; in heavy rain it runs over into the overflow.'],
  [size('bb', 'b_b', 'Breedte bodem', 'Bottom width'), wide('h', 'h', 'Diepte', 'Depth', 400, 200, 800), wide('m', 'm', 'Helling, 1 op', 'Slope, 1 in', 3, 2, 8), wide('L', 'L', 'Lengte', 'Length', 6000, 2000, 50000), wide('tg', 't_g', 'Dikte bodemlaag', 'Soil layer', 300, 200, 600), wide('hk', 'h_k', 'Hoogte grindkoffer', 'Gravel trench height', 700, 300, 1500), wide('dd', 'd_d', 'Diameter drain', 'Drain diameter', 160, 80, 315), wide('hs', 'h_s', 'Hoogte slokop', 'Overflow height', 250, 100, 600)].map((p) => (p.name === 'm' ? { ...p, kind: 'number', unit: '1' } : p)),
  [
    both((s, i) => sideways(`berm-${i + 1}`, [[[`${s} * (bb / 2 + 2)`, '-h - tg'], [`${s} * (bb / 2 + m * h + 800)`, '-h - tg'], [`${s} * (bb / 2 + m * h + 800)`, -40], [`${s} * (bb / 2 + m * h)`, -40], [`${s} * (bb / 2 + 2)`, '-h - 40']]], 0, 'L', SOIL)),
    sideways('bodemlaag', [rect('-bb / 2', 'bb / 2', '-h - tg', '-h - 40')], 0, 'L', SAND),
    sideways('grasmat', [[['-bb / 2 - m * h - 800', -38], ['-bb / 2 - m * h', -38], ['-bb / 2', '-h - 38'], ['bb / 2', '-h - 38'], ['bb / 2 + m * h', -38], ['bb / 2 + m * h + 800', -38], ['bb / 2 + m * h + 800', 0], ['bb / 2 + m * h', 0], ['bb / 2', '-h'], ['-bb / 2', '-h'], ['-bb / 2 - m * h', 0], ['-bb / 2 - m * h - 800', 0]]], 0, 'L', GRASS),
    sideways('grindkoffer', [rect('-0.4 * bb', '0.4 * bb', '-h - tg - hk', '-h - tg - 4'), ringOf('dd / 2 + 1', 32, ['0', '-h - tg - 0.65 * hk'])], 0, 'L', STONES),
    sideways('filterdoek', [[['-0.4 * bb - 10', '-h - tg - hk - 10'], ['0.4 * bb + 10', '-h - tg - hk - 10'], ['0.4 * bb + 10', '-h - tg - 4'], ['0.4 * bb + 1', '-h - tg - 4'], ['0.4 * bb + 1', '-h - tg - hk - 1'], ['-0.4 * bb - 1', '-h - tg - hk - 1'], ['-0.4 * bb - 1', '-h - tg - 4'], ['-0.4 * bb - 10', '-h - tg - 4']]], 0, 'L', FABRIC),
    pipe('drain', 'x', -400, 'L + 400', 'dd - 12', 6, 'blue', [0, 0, '-h - tg - 0.65 * hk']),
    tube('slokop', '-h - 600', '-h + hs', 400, 30, 'cast', { dx: 'L / 2', dy: '0.25 * bb' }), set('slokoprooster', { dx: 'L / 2', dy: '0.25 * bb' }, rods('roosterstaaf', range(7).map((k) => (k - 3) * 52).map((y) => [[`-${Math.round(Math.sqrt(185 * 185 - y * y))}`, y, '-h + hs + 10'], [`${Math.round(Math.sqrt(185 * 185 - y * y))}`, y, '-h + hs + 10']]), 16, 'iron', 8)),
  ],
  named('Wadi', 'Swale', [1000, 1500, 2000, 3000].map((bb) => [`b${bb}`, `bodem ${comma(bb / 1000)} m`, { bb }, ['infiltratie', 'regenwater', 'klimaatadaptatie', 'slokop', 'greppel']])),
  'Hoogte nul is het maaiveld. Inhoud en leegloop volgen uit een berekening met de doorlatendheid van de grond.');

const siphon = object(DRAIN('IfcPipeSegment', 'RI-OVERIG_ZINKER', 'kunststof-pe'), 'zinker', ['Zinker onder een watergang', 'Siphon below a watercourse'], ['Leiding die in een bocht onder een watergang door gaat, met een dekking van grond en een zinkerbord op de oever.', 'Pipe that bends down below a watercourse, with a cover of soil and a warning sign on the bank.'],
  [D, T, wide('bw', 'b_w', 'Breedte watergang', 'Width of the watercourse', 8000, 2000, 40000), wide('hw', 'h_w', 'Diepte watergang', 'Depth of the watercourse', 1800, 600, 8000), wide('dk', 'd_k', 'Dekking onder de bodem', 'Cover below the bed', 1000, 500, 4000), wide('zi', 'z_i', 'Diepte leiding op de oever', 'Pipe depth at the bank', 1000, 500, 3000), yes('gr', 'g_r', 'Bodem en water tonen', 'Show the ground and the water')],
  [
    bar('zinkerleiding', [['-bw / 2 - 2 * hw - 4500', '-zi'], ['-bw / 2 - 2 * hw - 2000', '-zi'], ['-bw / 2 + 0.5 * hw - 500', '-hw - dk - d / 2'], ['bw / 2 - 0.5 * hw + 500', '-hw - dk - d / 2'], ['bw / 2 + 2 * hw + 2000', '-zi'], ['bw / 2 + 2 * hw + 4500', '-zi']], 'd + 2 * t', 'dark', { di: 'd', r: '2.5 * (d + 2 * t)' }),
    shown('omgeving', 'gr', facing('grond', [[['-bw / 2 - 2 * hw - 4500', '-hw - dk - d - 1200'], ['bw / 2 + 2 * hw + 4500', '-hw - dk - d - 1200'], ['bw / 2 + 2 * hw + 4500', 0], ['bw / 2 + hw', 0], ['bw / 2', '-hw'], ['-bw / 2', '-hw'], ['-bw / 2 - hw', 0], ['-bw / 2 - 2 * hw - 4500', 0]]], 'd / 2 + t + 20', 900, SOIL), facing('water', [[['-bw / 2', '4 - hw'], ['bw / 2', '4 - hw'], ['bw / 2 + 0.75 * hw', '-0.25 * hw'], ['-bw / 2 - 0.75 * hw', '-0.25 * hw']]], 'd / 2 + t + 20', 896, WATER)),
    both((s, i) => set(`bordplaats-${i + 1}`, { dx: `${s} * (bw / 2 + 1.5 * hw + 800)`, dy: 'd / 2 + t + 300' }, can(`bordpaal-${i + 1}`, -600, 1900, 60, 'zinc'), box(`zinkerbord-${i + 1}`, [-300, 300], [-40, -34], [1300, 1900], 'yellow'))),
  ],
  named('Zinker', 'Siphon', [[110, 10], [200, 18.2], [315, 28.6], [500, 45.4], [630, 57.2]].map(([D0, t]) => { const d = Math.round((D0 - 2 * t) * 10) / 10; return [`d${D0}`, `PE Ø${D0}`, { d, t }, ['kruising watergang', 'persleiding', 'zinkerbord', 'duiker']]; })),
  'Hoogte nul is het maaiveld. De grond is achter de leiding getekend. De dekking volgt uit de eisen van de waterbeheerder.');

const basin = object(DRAIN('IfcTank', 'RI-ITR_RESERVOIR_BERGBEZINKBASIN'), 'bergbezinkbassin', ['Bergbezinkbassin', 'Storm settling tank'], ['Ondergrondse betonnen bak die bij hevige regen rioolwater opvangt en het vuil laat bezinken, met een overstortmuur, een duikschot en luiken.', 'Underground concrete tank that holds sewage in heavy rain and lets the dirt settle, with an overflow wall, a baffle and hatches.'],
  [size('L', 'L', 'Inwendige lengte', 'Inner length'), B, wide('h', 'h', 'Inwendige hoogte', 'Inner height', 2500, 1500, 5000), wide('t', 't', 'Wanddikte', 'Wall thickness', 350, 200, 700), wide('dk', 'd_k', 'Gronddekking', 'Soil cover', 800, 0, 3000), wide('di', 'd_i', 'Diameter instroom', 'Inflow diameter', 800, 300, 1500), no('op', 'o_p', 'Dek helemaal tonen', 'Show the whole roof')],
  [
    box('bodem', ['-t', 'L + t'], ['-b / 2 - t', 'b / 2 + t'], ['-1.3 * t', 0], 'stone'),
    both((s, i) => box(`langswand-${i + 1}`, ['-t', 'L + t'], at(s, 'b / 2', 'b / 2 + t'), [0, 'h'], 'stone')),
    sideways('kopwand-in', [rect('-b / 2', 'b / 2', 0, 'h'), ringOf('di / 2', 36, ['0', 'di / 2 + 300'])], '-t', 't', 'stone'), sideways('kopwand-uit', [rect('-b / 2', 'b / 2', 0, 'h'), ringOf('di / 2', 36, ['0', 'h - di / 2 - 300'])], 'L', 't', 'stone'),
    pipe('instroomleiding', 'x', '-t - 900', 0, 'di - 160', 80, 'cast', [0, 0, 'di / 2 + 300']), pipe('uitstroomleiding', 'x', 'L', 'L + t + 900', 'di - 160', 80, 'cast', [0, 0, 'h - di / 2 - 300']),
    box('overstortmuur', ['L - 1500', 'L - 1250'], ['-b / 2', 'b / 2'], [0, '0.62 * h'], 'cast'), box('duikschot', ['L - 2100', 'L - 2000'], ['-b / 2 + 2', 'b / 2 - 2'], ['0.42 * h', '0.85 * h'], 'chrome'),
    sideways('stroomprofiel', [[['-b / 2', 1], ['b / 2', 1], ['b / 2', 300], [200, 40], [-200, 40], ['-b / 2', 300]]], 2, 'L - 1504', 'pale'),
    // The roof over the rear half, or over the whole tank.
    upright('dek', [[['-t', 'if(op, -b / 2 - t, 0)'], ['L + t', 'if(op, -b / 2 - t, 0)'], ['L + t', 'b / 2 + t'], ['-t', 'b / 2 + t']]], 'h', 't', 'stone'),
    both((s, i) => tube(`mangat-${i + 1}`, 'h + t', 'h + t + max(150, dk - 120)', 1000, 100, 'cast', { dx: `L / 2 + ${s} * (L / 2 - 900)`, dy: 'b / 4' })), both((s, i) => can(`putdeksel-${i + 1}`, 'h + t + max(150, dk - 120)', 'h + t + max(150, dk - 120) + 120', 820, 'iron', { dx: `L / 2 + ${s} * (L / 2 - 900)`, dy: 'b / 4' })),
  ],
  named('Bergbezinkbassin', 'Storm settling tank', [[8000, 3000], [12000, 4000], [18000, 5000], [25000, 6000]].map(([L, b]) => [`${L / 1000}x${b / 1000}`, `${L / 1000} x ${b / 1000} m`, { L, b }, ['BBB', 'overstort', 'bergingskelder', 'riolering']])),
  `Hoogte nul is de bodem. Standaard is alleen het achterste deel van het dek getekend, zodat de binnenkant zichtbaar is. Pompen en spoelers horen er niet bij. ${DESIGN}`);

// --- Track --------------------------------------------------------------------------------------
const platform = object(TRACK('IfcElementAssembly', 'KW-KUNSTWERK_PERRON', 'beton-prefab'), 'perron', ['Perron met keerwanden', 'Platform with retaining units'], ['Perron van L-vormige keerelementen met een perronband, tegels, een witte veiligheidslijn en een geleidelijn voor blinden.', 'Platform of L-shaped retaining units with an edge slab, tiles, a white safety line and a guidance line for the blind.'],
  [size('h', 'h', 'Hoogte boven spoorstaaf', 'Height above the rail'), wide('b', 'b', 'Breedte', 'Width', 4000, 2000, 12000), number('n', 4, 40, 'Aantal elementen', 'Number of units'), wide('le', 'l_e', 'Lengte element', 'Unit length', 2000, 1000, 3000), wide('vo', 'v_o', 'Onderkant onder spoorstaaf', 'Foot below the rail', 700, 300, 1500), wide('t', 't', 'Dikte keerelement', 'Unit thickness', 150, 100, 300)],
  [
    set('elementen', { countX: 'n', stepX: 'le' }, sideways('keerelement', [[[0, '-vo'], ['0.65 * (h + vo)', '-vo'], ['0.65 * (h + vo)', 't - vo'], ['1.5 * t', 't - vo'], ['t', '1.6 * t - vo'], ['t', 'h - 170'], [0, 'h - 170']]], 5, 'le - 10', 'cast')),
    sideways('ophoogzand', [[['t + 4', '1.7 * t - vo'], ['1.6 * t', 't - vo + 6'], ['0.65 * (h + vo) + 6', 't - vo + 6'], ['0.65 * (h + vo) + 6', '-vo'], ['b', '-vo'], ['b', 'h - 72'], [1000, 'h - 72'], [1000, 'h - 172'], ['t + 4', 'h - 172']]], 0, 'n * le', SAND),
    set('perronbanden', { countX: 'n', stepX: 'le' }, sideways('perronband', [[[-80, 'h - 168'], [998, 'h - 168'], [998, 'h'], [-70, 'h'], [-80, 'h - 10']]], 3, 'le - 6', 'cast')),
    sideways('veiligheidslijn', [rect(700, 800, 'h', 'h + 1.5')], 0, 'n * le', 'white'),
    set('geleidetegels', { countX: 'round(-0.499 + n * le / 300)', stepX: 300 }, box('geleidetegel', [2, 298], [1002, 1298], ['h - 70', 'h + 2'], 'white'), set('ribbels', { countY: 5, stepY: 60, dy: 1030 }, box('ribbel', [4, 296], [0, 25], ['h + 2', 'h + 7'], 'white'))),
    set('tegels', { countX: 'round(-0.499 + n * le / 300)', stepX: 300, countY: 'round(-0.499 + (b - 1300) / 300)', stepY: 300, dy: 1300 }, box('perrontegel', [2, 298], [2, 298], ['h - 70', 'h'], 'grey')),
  ],
  named('Perron', 'Platform', [[760, 'trein'], [300, 'tram'], [1100, 'metro']].map(([h, id]) => [id, `${id}, ${h} mm`, { h }, ['station', 'perronband', 'geleidelijn', 'halte']])),
  'Hoogte nul is de bovenkant van de spoorstaaf; het spoor ligt aan de kant van -y. De afstand tot het spoor volgt uit het profiel van vrije ruimte.');

const mast = object(TRACK('IfcElementAssembly', null, 'staal'), 'bovenleidingportaal', ['Bovenleidingportaal', 'Overhead line portal'], ['Portaal van twee stalen masten met een vakwerkligger over de sporen, met armen, isolatoren, draagkabel en rijdraad.', 'Portal of two steel masts with a lattice beam over the tracks, with arms, insulators, catenary and contact wire.'],
  [whole('n', 'n', 'Aantal sporen', 'Number of tracks', 2, 1, 6), wide('as', 'a_s', 'Spoorafstand', 'Track spacing', 4250, 3500, 6000), wide('ps', 'p_s', 'Spoorhart tot mast', 'Track centre to mast', 3300, 2500, 6000), wide('hr', 'h_r', 'Hoogte rijdraad', 'Contact wire height', 5500, 4700, 6500), wide('hl', 'h_l', 'Onderkant ligger', 'Underside of the beam', 7800, 6500, 10000), wide('hb', 'h_b', 'Hoogte ligger', 'Beam height', 600, 300, 1200), size('bm', 'b_m', 'Breedte mast', 'Mast width')].map((p) => (p.name === 'n' ? { ...p } : p)),
  [
    both((s, i) => set(`mast-${i + 1}`, { dx: `${s} * ((n - 1) * as / 2 + ps)` }, box(`mastfundering-${i + 1}`, [-500, 500], [-500, 500], [-2200, -100], 'stone'), box(`voetplaat-${i + 1}`, ['-bm / 2 - 120', 'bm / 2 + 120'], ['-bm / 2 - 120', 'bm / 2 + 120'], [-100, -65], 'zinc'),
      upright(`mastprofiel-${i + 1}`, [[['-bm / 2', '-bm / 2'], ['bm / 2', '-bm / 2'], ['bm / 2', '-bm / 2 + 16'], [5, '-bm / 2 + 16'], [5, 'bm / 2 - 16'], ['bm / 2', 'bm / 2 - 16'], ['bm / 2', 'bm / 2'], ['-bm / 2', 'bm / 2'], ['-bm / 2', 'bm / 2 - 16'], [-5, 'bm / 2 - 16'], [-5, '-bm / 2 + 16'], ['-bm / 2', '-bm / 2 + 16']]], -65, 'hl + hb + 65', 'zinc'))),
    both((s, i) => [0, 1].map((k) => box(`randstaaf-${2 * i + k + 1}`, ['-(n - 1) * as / 2 - ps', '(n - 1) * as / 2 + ps'], at(s, 'bm / 2', 'bm / 2 + 80'), k ? ['hl + hb - 80', 'hl + hb'] : ['hl', 'hl + 80'], 'zinc'))),
    both((s, i) => set(`vakwerk-${i + 1}`, { countX: 'round(((n - 1) * as + 2 * ps) / 1000)', stepX: '((n - 1) * as + 2 * ps) / round(((n - 1) * as + 2 * ps) / 1000)', dx: '-(n - 1) * as / 2 - ps' }, rods(`vakwerkstaaf-${i + 1}`, [[[40, `${s} * (bm / 2 + 40)`, 'hl + 80'], [500, `${s} * (bm / 2 + 40)`, 'hl + hb - 80']], [[500, `${s} * (bm / 2 + 40)`, 'hl + hb - 80'], [960, `${s} * (bm / 2 + 40)`, 'hl + 80']]], 40, 'zinc', 8))),
    set('sporen', { countX: 'n', stepX: 'as', dx: '-(n - 1) * as / 2' }, box('hangpaal', [1100, 1200], [-50, 50], ['hr + 200', 'hl'], 'zinc'), rods('consolebuis', [[[1100, 0, 'hr + 1250'], [0, 0, 'hr + 1350']], [[1100, 0, 'hr + 500'], [-300, 0, 'hr + 420']], [[1100, 0, 'hr + 450'], [0, 0, 'hr + 1300']]], 50, 'zinc', 12), rods('isolator', [[[1095, 0, 'hr + 1250'], [800, 0, 'hr + 1277']], [[1095, 0, 'hr + 500'], [800, 0, 'hr + 483']]], 130, 'china', 16), rods('zijhouder', [[[-280, 0, 'hr + 420'], [0, 0, 'hr + 20']]], 26, 'alu', 10),
      rods('draagkabel', [[[0, -2500, 'hr + 1390'], [0, 2500, 'hr + 1390']]], 16, 'brass', 8), rods('rijdraad', [[[-20, -2500, 'hr'], [-20, 2500, 'hr']], [[20, -2500, 'hr'], [20, 2500, 'hr']]], 13, 'brass', 8), rods('hangdraad', [-1800, 1800].map((y) => [[0, y, 'hr + 5'], [0, y, 'hr + 1385']]), 5, 'brass', 6)),
  ],
  named('Bovenleidingportaal', 'Overhead line portal', [240, 260, 300].map((bm) => [`m${bm}`, `mast ${bm}`, { bm }, ['bovenleiding', 'draagportaal', 'rijdraad', 'tractie', 'spoorweg']])),
  `Hoogte nul is de bovenkant van de spoorstaaf. Het spoor loopt langs y. Het aantal sporen en hun afstand zijn in te stellen. ${DESIGN}`);

const stop = object(TRACK('IfcTrackElement', null, 'staal'), 'stootjuk', ['Stootjuk', 'Buffer stop'], ['Stalen juk aan het eind van een spoor met twee buffers, schoren en een rood-wit bord.', 'Steel frame at the end of a track with two buffers, struts and a red and white board.'],
  [size('hb', 'h_b', 'Hoogte buffers', 'Buffer height'), wide('sp', 's_p', 'Spoorwijdte', 'Track gauge', 1435, 1000, 1676), wide('ab', 'a_b', 'Afstand van de buffers', 'Buffer spacing', 1750, 1000, 2000), wide('ls', 'l_s', 'Lengte schoor', 'Strut length', 2200, 1000, 4000)],
  [
    both((s, i) => [box(`spoorstaaf-${i + 1}`, at(s, 'sp / 2', 'sp / 2 + 72'), [-3000, 'ls + 400'], [-40, 0], 'iron'), box(`spoorstaaflijf-${i + 1}`, at(s, 'sp / 2 + 28', 'sp / 2 + 44'), [-3000, 'ls + 400'], [-145, -40], 'iron'), box(`spoorstaafvoet-${i + 1}`, at(s, 'sp / 2 - 39', 'sp / 2 + 111'), [-3000, 'ls + 400'], [-172, -145], 'iron'),
      box(`stijl-${i + 1}`, at(s, 'sp / 2 - 60', 'sp / 2 + 130'), [-90, 90], [0, 'hb + 180'], 'coated'),
      sideways(`schoor-${i + 1}`, [[[90, 'hb + 60'], ['ls', 40], ['ls', 0], ['ls - 260', 0], [90, 'hb - 140']]], s > 0 ? 'sp / 2 - 20' : '-sp / 2 - 90', 110, 'coated'),
      round(`buffer-${i + 1}`, 'y', [[-520, 0], [-520, 225], [-480, 235], [-480, 90], [-280, 90], [-280, 130], [-150, 130], [-150, 0]], 'iron', [`${s} * ab / 2`, 0, 'hb'])]),
    box('stootbalk', ['-ab / 2 - 250', 'ab / 2 + 250'], [-150, -90], ['hb - 170', 'hb + 170'], 'coated'),
    set('dwarsliggers', { countY: 'round(-0.499 + (ls + 3200) / 600)', stepY: 600, dy: -2800 }, box('dwarsligger', [-1300, 1300], [0, 250], [-380, -172], 'oak')),
    range(6).map((k) => box(`bordvlak-${k + 1}`, [`-600 + ${k * 200}`, `-600 + ${(k + 1) * 200}`], [-110, -95], ['hb + 220', 'hb + 520'], k % 2 ? 'white' : 'red')), both((s, i) => box(`bordstijl-${i + 1}`, at(s, 400, 460), [-94, -60], ['hb + 100', 'hb + 520'], 'coated')),
  ],
  named('Stootjuk', 'Buffer stop', [[1050, 'trein'], [500, 'tram'], [900, 'metro']].map(([hb, id]) => [id, id, { hb }, ['bufferstop', 'eindspoor', 'kopspoor', 'stootblok']])),
  `Hoogte nul is de bovenkant van de spoorstaaf; het spoor loopt langs y. De rem- en vervormingsarbeid volgt uit een berekening. ${DESIGN}`);

const crossing = object(TRACK('IfcSignal', null, 'staal'), 'overweg-boom', ['Overwegboom met seinen', 'Level crossing barrier with signals'], ['Halve overwegboom met een mast, een andreaskruis, twee rode knipperlichten, een bel en een kast met de aandrijving.', 'Half barrier of a level crossing with a mast, a St Andrew’s cross, two red flashing lights, a bell and a drive housing.'],
  [size('L', 'L', 'Lengte boom', 'Barrier length'), slope('a', 'α', 'Stand van de boom', 'Angle of the barrier', 0, 0, 85), wide('hm', 'h_m', 'Hoogte mast', 'Mast height', 3200, 2500, 5000), wide('hb', 'h_b', 'Hoogte boom', 'Barrier height', 950, 700, 1200)],
  [
    box('fundering', [-350, 350], [-350, 750], [-900, 0], 'stone'), can('mast', 0, 'hm', 114, 'zinc'), can('mastkap', 'hm', 'hm + 20', 122, 'dark'),
    box('aandrijfkast', [-220, 220], [250, 700], [0, 'hb + 220'], 'pale'), rods('boomas', [[[0, 180, 'hb'], [0, 260, 'hb']]], 110, 'coated', 20),
    // The bar in red and white, turned about its shaft.
    set('boom', { lean: 'a', dz: 'hb' }, range(2).map((odd) => set(`banen-${odd + 1}`, { countX: 'round(-0.499 + L / 1000)', stepX: 'L / round(-0.499 + L / 1000)', dx: odd ? 'L / round(-0.499 + L / 1000) / 2' : 0 }, box(`boombaan-${odd + 1}`, [0, 'L / round(-0.499 + L / 1000) / 2'], [110, 180], [-60, 60], odd ? 'white' : 'red'))), box('tegengewicht', [-900, -500], [90, 200], [-130, 130], 'iron'), box('boomarm', [-500, 0], [110, 180], [-50, 50], 'coated'), [0.5, 0.97].map((u, i) => can(`boomlamp-${i + 1}`, 60, 150, 90, 'red', { dx: `${u} * L`, dy: 145 }))),
    both((s, i) => facing(`kruisarm-${i + 1}`, [range(1).flatMap(() => [[-580, -60], [580, -60], [580, 60], [-580, 60]]).map(([x, z]) => [`${(x * 0.866 - s * z * 0.5).toFixed(1)}`, `hm - 350 + ${(s * x * 0.5 + z * 0.866).toFixed(1)}`])], s > 0 ? -72 : -78, 5, 'white')),
    box('seinschild', [-330, 330], [-76, -62], ['hm - 1250', 'hm - 950'], 'black'), both((s, i) => round(`knipperlicht-${i + 1}`, 'y', [[-120, 0], [-120, 90], [-76, 100], [-76, 0]], 'red', [`${s} * 190`, 0, 'hm - 1100'])),
    can('bel', 'hm + 20', 'hm + 140', 170, 'coated'),
  ],
  named('Overwegboom', 'Crossing barrier', [3000, 4000, 5000, 6000].map((L) => [`l${L}`, `${L / 1000} m`, { L }, ['AHOB', 'spoorwegovergang', 'andreaskruis', 'knipperlicht', 'slagboom']])),
  'De boom is dicht als de stand 0° is. De kant van de weg is -y.');

export const FAMILIES = tidy([logs, flap, mitre, screw, culvert, eco, toad, fish, bored, trough, under, dike, riprap, blocks, caisson, diaphragm, jetty, pontoon, ...buoys, truss, fingers, cushion, grid, marker, swale, siphon, basin, platform, mast, stop, crossing]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-civil.mjs')) writeFamilies(FAMILIES);
