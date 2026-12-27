// Redraws components of building services that were too crude: a radiator that was a box, a solar
// panel without cells, ducts without flanges. Everything that a link or a placed component relies on
// stays: the id, the names, the types with their values, the parameters and the place of the origin.
// Those are read from the published component itself, so that only the shape is described here.
//   node tools/library/import-upgrade-services.mjs
import { readFileSync } from 'node:fs';
import { box, flag, length, many, no, node, on, pose, size, slope, tidy, whole, wide, yes } from './climate.mjs';
import { type, writeFamilies } from './import-library-parts.mjs';
import { rods } from './machines.mjs';
import { SIZES } from './more-sizes.mjs';
import { both, can, dressed, four, range, set } from './paints.mjs';
import { bar, facing, knob, loft, post, prism, rect, ring, rounded, sheet, sideways, soft, upright } from './shapes.mjs';

const DOCUMENTS = new URL('../../library/nl/', import.meta.url);
const ENGLISH = {
  'De andere maten zijn een eigen maatreeks.': 'The other sizes are our own range.',
  'Het onderdeel': 'The component', 'De maten': 'The sizes', 'De diameters': 'The diameters', 'Het onderdeel en de maten': 'The component and the sizes', 'Het soort onderdeel': 'The kind of component',
};
/** The published component as it is, without the types and parameters that this file adds to it. */
function published(folder, id, mine) {
  const { data: [{ attributes: a }, ...sizes] } = JSON.parse(readFileSync(new URL(`${folder}/${id}/family.ifcx`, DOCUMENTS), 'utf8'));
  const [family, text] = [a['openaec::library::family'], (key) => a[key].map((t) => t.text)];
  // The range of more-sizes.mjs is added again when the document is made.
  const own = sizes.slice(0, sizes.length - (SIZES[id]?.length ?? 0)).map((n) => n.attributes).filter((t) => !mine.types.some((m) => m.id === t['openaec::library::type'].id));
  return {
    id, folder, category: family.category, material: family.material, lod: family.lod, preview: family.preview, name: text('openaec::library::names'), text: text('openaec::library::descriptions'),
    classification: a['openaec::library::classification'].filter((c) => !['STABU-Element', 'ETIM 10.1', 'NLCS'].includes(c.system)), sources: a['openaec::library::provenance'].sources,
    parameters: a['openaec::parametric::parameters'].filter((p) => !mine.parameters.some((m) => m.name === p.name)),
    formulas: a['openaec::parametric::formulas'].filter((f) => !mine.formulas.some((m) => m.parameter === f.parameter)),
    types: own.map((t) => ({ id: t['openaec::library::type'].id, name: t['openaec::label'], names: t['openaec::library::names'], aliases: t['openaec::library::type'].aliases, values: Object.fromEntries(t['openaec::library::type'].values.map((v) => [v.parameter, v.number ?? v.boolean ?? v.text])) })),
  };
}
/**
 * A published component with a better shape. `parameters`, `formulas` and `types` come on top of what it
 * has, `values` gives the present types a value for a new type parameter, and `note` holds pairs of a
 * Dutch and an English sentence.
 */
function better(folder, id, lod, parts, { parameters = [], formulas = [], types = [], values = () => ({}), note = [], colours = {}, ...more } = {}) {
  const old = published(folder, id, { parameters, formulas, types });
  const { nodes, colours: painted } = dressed([parts]);
  for (const [nl, en] of note) ENGLISH[nl] = en;
  return { ...old, lod, nodes, colours: { ...painted, ...colours }, parameters: [...old.parameters, ...parameters], formulas: [...old.formulas, ...formulas], note: note.map(([nl]) => nl).join(' '),
    types: [...old.types.map((t) => ({ ...t, values: { ...t.values, ...values(t.values) } })), ...types], ...more };
}
const OWN = ['De maten van de details zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.', 'The sizes of the details are our own example; the shape stands for no existing product.'];
const RANGE = ['De reeks maten is een gangbare keuze en geen volledige productreeks.', 'The range of sizes is a common choice and not a complete product range.'];

// --- Shapes that more than one component uses ----------------------------------------------------
/** Something round about the x axis; `place` moves it. */
const turned = (id, section, material, { dx = 0, dy = 0, dz = 0, sides } = {}) => node(id, 'turn', { section, dx, dy, dz, ...(sides ? { sides } : {}) }, { material });
const tube = (id, x0, x1, inner, outer, material, at) => turned(id, [[x0, inner], [x1, inner], [x1, outer], [x0, outer]], material, at);
const when = (id, condition, ...parts) => set(id, { countX: `if(${condition}, 1, 0)` }, ...parts);
const unless = (id, condition, ...parts) => set(id, { countX: `if(${condition}, 0, 1)` }, ...parts);
/** Seen from above: a block whose front corners are rounded with r. */
const eased = (id, [x0, x1], [y0, y1], r, [z0, z1], material) => upright(id, [[[x0, y1], ...range(6).map((i) => (i * 18 * Math.PI) / 180).map((a) => [`${x0} + ${r} - ${(Math.cos(a) * 1).toFixed(4)} * ${r}`, `${y0} + ${r} - ${(Math.sin(a) * 1).toFixed(4)} * ${r}`]), ...range(6).map((i) => ((90 - i * 18) * Math.PI) / 180).map((a) => [`${x1} - ${r} + ${Math.cos(a).toFixed(4)} * ${r}`, `${y0} + ${r} - ${Math.sin(a).toFixed(4)} * ${r}`]), [x1, y1]]], z0, `(${z1}) - (${z0})`, material);
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const F = 25;
/**
 * A flange of rolled profile round a duct b x h, with corner pieces and a bolt in each corner. Its face
 * is at x = 0 of its place and the duct lies at -x; `nut` turns the bolt heads into nuts.
 */
const flange = (id, at = {}, nut = false, { b = 'b', h = 'h', within } = {}) => {
  const [y, z] = [`(${b}) / 2`, `(${h}) / 2`];
  return [pose(`${id}-plaats`, at, within), ...on(`${id}-plaats`,
    prism(`${id}-profiel`, [rect(`${y} + ${F}`, `${z} + ${F}`), rect(y, z)], -9, 8.5, 'zinc'),
    prism(`${id}-rand`, [rect(`${y} + 6`, `${z} + 6`), rect(y, z)], -0.5, 0.5, 'steel'),
    CORNERS.map(([p, q], i) => sideways(`${id}-hoekstuk-${i + 1}`, [[[F, F], [-45, F], [-45, F - 12], [F - 12, F - 12], [F - 12, -45], [F, -45]].map(([u, v]) => [`${p} * (${y} + ${u})`, `${q} * (${z} + ${v})`])], -10.5, 1.5, 'steel')),
    rods(`${id}-${nut ? 'moer' : 'boutkop'}`, CORNERS.map(([p, q]) => [[-17, `${p} * (${y} + ${F / 2})`, `${q} * (${z} + ${F / 2})`], [-10.5, `${p} * (${y} + ${F / 2})`, `${q} * (${z} + ${F / 2})`]]), 15, 'chrome', 6))];
};
const LEFT = { swing: 180 };

// --- Heating and electricity ---------------------------------------------------------------------
/** One steel panel of a radiator: a sheet with headers and upright waterways that stand out to -y. */
const waterPanel = (n, at) => set(`paneel-${n}`, at, box(`plaat-${n}`, [6, 'l - 6'], [4, 11], [6, 'h - 6'], 'enamel'), box(`verzamelbuis-${n}`, [16, 'l - 16'], [0.5, 4], [14, 40], 'enamel'), box(`verdeelbuis-${n}`, [16, 'l - 16'], [0.5, 4], ['h - 40', 'h - 14'], 'enamel'));
const ribs = (n, at, count) => set(`kanalen-${n}`, { ...at, countX: count, stepX: '(l - 60) / (nk - 1)' }, upright(`waterkanaal-${n}`, [[[-13, 4], [-9, 0], [9, 0], [13, 4]]], 40, 'h - 80', 'enamel'));
const fins = (n, dy, condition) => set(`lamellenrij-${n}`, { countX: `if(${condition}, nk, 0)`, stepX: '(l - 60) / (nk - 1)', dx: 30, dy }, upright(`lamel-${n}`, [[[-13, 0], [13, 0], [13, 'rd - 1'], [12, 'rd - 1'], [12, 1], [-12, 1], [-12, 'rd - 1'], [-13, 'rd - 1']]], 32, 'h - 64', 'enamel'));
const radiator = better('60-installaties', 'radiator', 350, [
  waterPanel(1), ribs(1, { dx: 30 }, 'if(vl, 0, nk)'), when('gladde-voorkant', 'vl', box('voorplaat', [3, 'l - 3'], [0, 4], [3, 'h - 3'], 'enamel')),
  // The panels behind it have their waterways to the wall, where nobody sees them.
  waterPanel(2, { countX: 'if(p > 1, 1, 0)', swing: 180, dx: 'l', dy: 't' }), ribs(2, { swing: 180, dx: 'l - 30', dy: 't' }, 'if(p > 1, nk, 0)'), waterPanel(3, { countX: 'if(p > 2, 1, 0)', dy: 't / 2 - 5.5' }),
  fins(1, 11, 'cv > 0'), fins(2, '11 + rd', 'cv > 1'), fins(3, 't - 11 - rd', 'cv > 2'),
  both((s, i) => box(`zijpaneel-${i + 1}`, s > 0 ? ['l - 1.5', 'l'] : [0, 1.5], [7, 't - 6'], [8, 'h - 1'], 'enamel')),
  // The grille: a rim with cross bars, so that the fins show between them.
  both((s, i) => box(`roosterrand-${i + 1}`, [1.5, 'l - 1.5'], s > 0 ? [6, 14] : ['t - 13', 't - 5'], ['h - 2', 'h'], 'enamel')), box('roostermidden', [1.5, 'l - 1.5'], ['t / 2 - 2', 't / 2 + 2'], ['h - 2', 'h'], 'enamel'),
  set('rooster', { countX: 'round((l - 20) / 16)', stepX: '(l - 20) / round((l - 20) / 16)', dx: 14 }, box('roosterspijl', [-3, 3], [14, 't - 13'], ['h - 2', 'h - 0.2'], 'enamel')),
  when('kraanset', 'kr', turned('kraanhuis', [['l - 2', 0], ['l - 2', 13], ['l + 12', 13], ['l + 12', 0]], 'chrome', { dy: 't / 2', dz: 'h - 44' }), turned('thermostaatknop', [['l + 12', 0], ['l + 12', 17], ['l + 22', 20], ['l + 64', 20], ['l + 78', 17], ['l + 82', 10], ['l + 82', 0]], 'white', { dy: 't / 2', dz: 'h - 44' }), set('knopribbels', { countX: 4, stepX: 9, dx: 'l + 28' }, turned('knopribbel', [[0, 19], [0, 21], [4, 21], [4, 19]], 'pale', { dy: 't / 2', dz: 'h - 44' })),
    both((s, i) => [can(`koppeling-${i + 1}`, -30, 4, 24, 'chrome', { dx: `l - 60 + ${25 * s}`, dy: 't / 2' }), can(`aansluitleiding-${i + 1}`, -80, -30, 15, 'chrome', { dx: `l - 60 + ${25 * s}`, dy: 't / 2' }), can(`rozet-${i + 1}`, -82, -76, 34, 'white', { dx: `l - 60 + ${25 * s}`, dy: 't / 2' })]), box('onderblok', ['l - 99', 'l - 21'], ['t / 2 - 13', 't / 2 + 13'], [-32, -14], 'chrome')),
  turned('ontluchter', [[-9, 0], [-9, 5], [-4, 5], [-4, 11], [3, 11], [3, 0]], 'chrome', { dy: 't / 2', dz: 'h - 44' }), turned('blindstop', [[-4, 0], [-4, 11], [3, 11], [3, 0]], 'chrome', { dy: 't / 2', dz: 27 }),
  set('beugels', { countX: 'if(bg, if(l > 1650, 3, 2), 0)', stepX: '(l - 300 + 2 * min(0, l - 700) * 0.2) / if(l > 1650, 2, 1)', dx: '150 + min(0, l - 700) * 0.2' }, box('beugelplaat', [-15, 15], ['t + aw - 2', 't + aw'], ['0.12 * h', 'h - 50'], 'zinc'), both((s, i) => box(`beugelzijde-${i + 1}`, s > 0 ? [13, 15] : [-15, -13], ['t + 2', 't + aw - 2'], ['0.12 * h', 'h - 50'], 'zinc')), box('beugelhaak', [-13, 13], ['t - 4', 't + aw - 2'], ['0.12 * h', '0.12 * h + 6'], 'dark'), box('beugelklem', [-13, 13], ['t - 4', 't + aw - 2'], ['h - 62', 'h - 54'], 'dark')),
], {
  parameters: [{ ...many('p', 'p', 'Aantal platen', 'Number of panels'), role: 'fixed' }, { ...many('cv', 'c_v', 'Aantal rijen lamellen', 'Rows of convector fins'), role: 'fixed' }, no('vl', 'v_l', 'Vlakke voorplaat', 'Flat front'), yes('kr', 'k_r', 'Kraan en aansluiting tonen', 'Show the valve and connection'), yes('bg', 'b_g', 'Wandbeugels tonen', 'Show the wall brackets'), wide('aw', 'a_w', 'Afstand tot de wand', 'Distance to the wall', 35, 20, 120), many('nk', 'n_k', 'Aantal waterkanalen', 'Number of waterways'), length('rd', 'r_d', 'Diepte van een rij lamellen', 'Depth of a row of fins')],
  formulas: [{ parameter: 'nk', expression: 'max(2, round((l - 60) / 33.3) + 1)' }, { parameter: 'rd', expression: 'if(p > 2, (t / 2 - 16.5) / 2, if(p > 1, (t - 22) / max(cv, 1), t - 24))' }],
  values: () => ({ p: 2, cv: 1 }), preview: '22-1000x600x100',
  types: [[11, 1, 1, 65, [300, 500, 600, 900], [600, 1000, 1400]], [22, 2, 2, 100, [300, 400, 500, 600, 900], [600, 800, 1000, 1200, 1600, 2000]], [33, 3, 3, 155, [300, 500, 600, 900], [1000, 1600, 2000]]].flatMap(([kind, p, cv, t, high, long]) => high.flatMap((h) => long.map((l) => type(`Radiator type ${kind}, ${l} x ${h} x ${t}`, `Radiator type ${kind}, ${l} x ${h} x ${t}`, { l, h, t, p, cv }, [`T${kind}`, `type ${kind}`, `${l}x${h}`, `${l}x${h}x${t}`, 'paneelradiator'], `${kind}-${l}x${h}x${t}`)))),
  text: ['Paneelradiator met waterkanalen, lamellen, een rooster, zijpanelen, een thermostaatkraan en wandbeugels.', 'Panel radiator with waterways, convector fins, a grille, side panels, a thermostatic valve and wall brackets.'],
  note: [OWN, ['De voorkant ligt op y = 0; de wand ligt achter de radiator.', 'The front is at y = 0; the wall lies behind the radiator.'], ['Een maat zonder typenummer heeft twee platen en een rij lamellen.', 'A size without a type number has two panels and one row of fins.'], ['Het vermogen staat er niet bij.', 'The output is not given.']],
});
ENGLISH['Lengte, hoogte en dikte'] = 'Length, height and thickness';

const pipeX = (k) => `30 - b / 2 + ${k} * (b - 60) / 3`;
const boiler = better('56-warmtedistributie', 'cv-ketel', 350, [
  box('achterframe', ['6 - b / 2', 'b / 2 - 6'], ['-0.2 * l', 0], [6, 'h - 4'], 'grey'), eased('mantel', ['0.3 - b / 2', 'b / 2 - 0.3'], ['-l + 4', '-0.2 * l'], 22, [0, 'h'], 'white'),
  // The door in the cover, with a joint round it, and the control panel below it.
  eased('deur', ['1.5 - b / 2', 'b / 2 - 1.5'], ['-l', '-l + 60'], 22, ['0.27 * h', 'h - 8'], 'white'), eased('bedieningspaneel', ['1.5 - b / 2', 'b / 2 - 1.5'], ['-l', '-l + 60'], 22, [8, '0.27 * h - 4'], 'pale'),
  facing('schermrand', [rounded('0.4 * b', '0.1 * h', 6).map(([x, z]) => [x, `${z} + 0.15 * h`])], '-l - 2', 2, 'black'), box('scherm', ['-0.17 * b', '0.17 * b'], ['-l - 2.6', '-l - 2'], ['0.115 * h', '0.185 * h'], 'pane'),
  [[-0.1, 0.16], [-0.1, 0.135], [0.02, 0.16]].map(([x, z], i) => box(`schermtekst-${i + 1}`, [`${x} * b`, `${x + [0.08, 0.05, 0.1][i]} * b`], ['-l - 3', '-l - 2.6'], [`${z} * h`, `${z} * h + 0.008 * h`], 'lit')),
  both((s, i) => [knob(`draaiknop-${i + 1}`, [['-l - 16', 0], ['-l - 16', '0.045 * b'], ['-l - 13', '0.05 * b'], ['-l', '0.055 * b'], ['-l', 0]], 'grey', { dx: `${s} * 0.31 * b`, dz: '0.165 * h' }), box(`knopstreep-${i + 1}`, [`${s} * 0.31 * b - 1`, `${s} * 0.31 * b + 1`], ['-l - 17', '-l - 16'], ['0.165 * h', '0.165 * h + 0.04 * b'], 'white')]),
  knob('manometer', [['-l - 5', 0], ['-l - 5', 15], ['-l - 6', 17], ['-l', 18], ['-l', 0]], 'chrome', { dx: 0, dz: '0.055 * h' }), knob('wijzerplaat', [['-l - 5.6', 0], ['-l - 5.6', 14], ['-l - 5', 14], ['-l - 5', 0]], 'white', { dx: 0, dz: '0.055 * h' }), box('wijzer', [-1, 1], ['-l - 6.4', '-l - 5.6'], ['0.055 * h', '0.055 * h + 11'], 'red'),
  both((s, i) => set(`zijsleuven-${i + 1}`, { countZ: 6, stepZ: 14, dz: '0.8 * h', dx: `${s} * (b / 2 - 0.3)` }, box(`zijsleuf-${i + 1}`, [-0.3, 0.3], ['-0.75 * l', '-0.4 * l'], [0, 5], 'dark'))),
  // Flue inside the air supply, with a seal, two test points and a flange.
  set('rookgaskop', { dx: '90 - b / 2', dy: -90 }, post('flens', [['h', 'dr / 2 - 2'], ['h', 'dr / 2 + 14'], ['h + 5', 'dr / 2 + 14'], ['h + 8', 'dr / 2 + 6'], ['h + 8', 'dr / 2 - 2']], 'white'), post('rookgasafvoer', [['h + 6', 'dr / 2 - 2'], ['h + 6', 'dr / 2'], ['h + 100', 'dr / 2'], ['h + 100', 'dr / 2 - 2']], 'white'), post('afdichtring', [['h + 78', 'dr / 2 - 1'], ['h + 78', 'dr / 2 + 3'], ['h + 88', 'dr / 2 + 3'], ['h + 88', 'dr / 2 - 1']], 'rubber'), post('rookgaspijp', [['h + 6', '0.3 * dr - 1.5'], ['h + 6', '0.3 * dr'], ['h + 108', '0.3 * dr'], ['h + 108', '0.3 * dr - 1.5']], 'alu'), post('bodemplaat', [['h', 0], ['h', 'dr / 2 - 2'], ['h + 2', 'dr / 2 - 2'], ['h + 2', 0]], 'dark'),
    both((s, i) => knob(`meetpunt-${i + 1}`, [['-dr / 2 - 9', 0], ['-dr / 2 - 9', 7], ['-dr / 2 + 2', 7], ['-dr / 2 + 2', 0]], 'black', { dx: 13 * s, dz: 'h + 40' }))),
  range(4).map((k) => [can(`leiding-${k + 1}`, -60, 0, 'dl', 'metaal-koper', { dx: pipeX(k), dy: -60 }), rods(`wartelmoer-${k + 1}`, [[[pipeX(k), -60, -32], [pipeX(k), -60, -12]]], '1.6 * dl + 6', 'brass', 6), can(`nippel-${k + 1}`, -12, 0, '1.25 * dl', 'brass', { dx: pipeX(k), dy: -60 })]),
  // The gas pipe has its cock with a yellow lever; the condensate leaves through a trap.
  can('gasleiding', -60, 0, 'dl', 'metaal-koper', { dx: 0, dy: '-60 - 1.6 * dl - 22' }), rods('gaskraan', [[[0, '-60 - 1.6 * dl - 22', -46], [0, '-60 - 1.6 * dl - 22', -14]]], '1.5 * dl + 4', 'brass', 8), box('gashendel', [-7, 34], ['-60 - 2.4 * dl - 36', '-60 - 2.4 * dl - 31'], [-38, -26], 'yellow'), knob('gasspil', [['-60 - 2.4 * dl - 33', 0], ['-60 - 2.4 * dl - 33', 5], ['-60 - 1.6 * dl - 22', 5], ['-60 - 1.6 * dl - 22', 0]], 'brass', { dz: -32 }),
  post('sifon', [[-70, 0], [-70, 9], [-64, 12], [-30, 20], [0, 20], [0, 0]], 'pale', { dx: '0.28 * b', dy: '-0.62 * l' }),
  when('expansie', 'ev', knob('expansievat', [[-130, 0], [-128, 45], [-118, 100], [-95, 138], [-76, 150], [-60, 150], [-40, 138], [-18, 100], [-8, 45], [-6, 0]], 'red', { dz: -330 }), knob('felsrand', [[-72, 149], [-72, 155], [-64, 155], [-64, 149]], 'red', { dz: -330 }), box('vatbeugel', [-20, 20], [-8, 0], [-430, -230], 'zinc'), rods('vatslang', [[[0, -68, -182], [0, -68, -128]], [[0, -68, -128], [pipeX(3), -60, -128]], [[pipeX(3), -60, -128], [pipeX(3), -60, -60]]], 14, 'chrome', 12), rods('vatkoppeling', [[[0, -68, -186], [0, -68, -164]]], 26, 'brass', 6)),
], {
  parameters: [no('ev', 'e_v', 'Expansievat tonen', 'Show the expansion vessel')],
  types: [[400, 300, 700, 100, 15], [440, 350, 780, 125, 22]].map(([b, l, h, dr, dl]) => type(`Cv-ketel ${b} x ${l} x ${h}, met expansievat`, `Boiler ${b} x ${l} x ${h}, with expansion vessel`, { b, l, h, dr, dl, ev: true }, [`${b}x${l}x${h}`, 'expansievat', 'combiketel', 'hr-ketel'], `${b}x${l}x${h}-expansievat`)),
  text: ['Wandketel met een bedieningspaneel, een rookgasafvoer en aansluitingen voor verwarming, warm en koud water en gas.', 'Wall-hung boiler with a control panel, a flue and connections for heating, hot and cold water and gas.'],
  note: [OWN, ['De plaats van de leidingen en de lengte van de afvoer zijn een voorbeeld; de gasleiding heeft vaak een grotere diameter.', 'The place of the pipes and the length of the flue are an example; the gas pipe is often larger.']],
});
ENGLISH['De buitenmaat, de rookgasafvoer en de diameter van de leidingen'] = 'The outer size, the flue and the diameter of the pipes';

const frameRing = (id, w, z0, z1, inset = 0) => { const loop = (d) => [[d, `${d} - b / 2`], [`l - ${d}`, `${d} - b / 2`], [`l - ${d}`, `b / 2 - ${d}`], [d, `b / 2 - ${d}`]]; return upright(id, [loop(`(${inset})`), loop(`(${w})`)], z0, `(${z1}) - (${z0})`, 'alu'); };
const cell = (cut) => { const [x, y] = ['(l - 2 * r - 14) / nx / 2 - 1.2', '(b - 2 * r - 14) / ny / 2 - 1.2']; const p = [[1, -1, 0, 1], [1, 1, 0, -1], [1, 1, -1, 0], [-1, 1, 1, 0], [-1, 1, 0, -1], [-1, -1, 0, 1], [-1, -1, 1, 0], [1, -1, -1, 0]]; return [p.map(([sx, sy, ox, oy]) => [`${sx} * (${x}) + ${ox * cut}`, `${sy} * (${y}) + ${oy * cut}`])]; };
const BLACK = { frame: [0.06, 0.06, 0.065, 0.4], bovenlip: [0.06, 0.06, 0.065, 0.4], onderlip: [0.06, 0.06, 0.065, 0.4], achterfolie: [0.04, 0.04, 0.05, 0.4], cel: [0.03, 0.035, 0.05, 0.25], stroomrail: [0.12, 0.13, 0.15, 0.3] };
const solarSizes = [[1650, 992, 40, '60 cellen', '60 cells', false], [1690, 996, 35, '120 halve cellen', '120 half cells', true], [1722, 1134, 30, '108 halve cellen', '108 half cells', true], [1762, 1134, 30, '108 halve cellen', '108 half cells', true], [1960, 992, 40, '72 cellen', '72 cells', false], [2094, 1134, 35, '132 halve cellen', '132 half cells', true], [2278, 1134, 35, '144 halve cellen', '144 half cells', true], [2384, 1303, 35, '132 halve cellen', '132 half cells', true]];
const solar = better('60-installaties', 'zonnepaneel', 350, [
  frameRing('frame', 2, 0, 'h'), frameRing('bovenlip', 'r', 'h - 2', 'h - 0.2', 2), frameRing('onderlip', 'min(r, 28) + 2', 0, 2, 2),
  // The mitred joints at the corners of the frame.
  rods('verstek', CORNERS.map(([p, q]) => [[p > 0 ? 'l - 2' : 2, `${q} * (b / 2 - 2)`, 'h - 0.4'], [p > 0 ? 'l - r' : 'r', `${q} * (b / 2 - r)`, 'h - 0.4']]), 0.7, 'dark', 4),
  // The cells are drawn against the top of the glass, or its tint would hide them.
  box('achterfolie', [2, 'l - 2'], ['2 - b / 2', 'b / 2 - 2'], ['h - 7', 'h - 5'], 'white'),
  set('cellen', { countX: 'nx', stepX: '(l - 2 * r - 14) / nx', countY: 'ny', stepY: '(b - 2 * r - 14) / ny', dx: 'r + 7 + (l - 2 * r - 14) / nx / 2', dy: '-b / 2 + r + 7 + (b - 2 * r - 14) / ny / 2' }, upright('cel', cell(7), 'h - 3.6', 1.2, 'navy')),
  set('stroomrails', { countY: '3 * ny', stepY: '(b - 2 * r - 14) / ny / 3', dy: '-b / 2 + r + 7 + (b - 2 * r - 14) / ny / 6' }, box('stroomrail', ['r + 9', 'l - r - 9'], [-0.9, 0.9], ['h - 2.4', 'h - 2.1'], 'chrome')),
  box('glas', [2.2, 'l - 2.2'], ['2.2 - b / 2', 'b / 2 - 2.2'], ['h - 5', 'h - 2.6'], 'glass'),
  soft('aansluitdoos', 110, ['0.06 * b + 45', '0.06 * b - 45'], ['h - 27', 'h - 7'], 'black', { n: 14, e: 3, x: 'l - 0.12 * l' }),
  both((s, i) => [rods(`kabel-${i + 1}`, [[[`0.88 * l + ${30 * s}`, '0.06 * b - 44', 'h - 17'], [`0.88 * l + ${30 * s}`, '-0.12 * b', 'h - 17']], [[`0.88 * l + ${30 * s}`, '-0.12 * b', 'h - 17'], [`0.88 * l + ${s} * 0.09 * l`, '-0.3 * b', 'h - 17']]], 6, 'black', 8), rods(`stekker-${i + 1}`, [[[`0.88 * l + ${s} * 0.09 * l`, '-0.3 * b', 'h - 17'], [`0.88 * l + ${s} * 0.09 * l`, '-0.3 * b - 48', 'h - 17']]], 16, 'dark', 10)]),
], {
  parameters: [no('hc', 'h_c', 'Halve cellen', 'Half cells'), many('nx', 'n_x', 'Cellen in de lengte', 'Cells along the length'), many('ny', 'n_y', 'Cellen in de breedte', 'Cells across the width')],
  formulas: [{ parameter: 'ny', expression: 'max(2, round((b - 2 * r) / if(b > 1100, 183, 158)))' }, { parameter: 'nx', expression: 'max(2, round((l - 2 * r) / if(b > 1100, 183, 162))) * if(hc, 2, 1)' }],
  types: solarSizes.flatMap(([l, b, h, nl, en, hc]) => [type(`Zonnepaneel ${l} x ${b} x ${h}, ${nl}`, `Solar panel ${l} x ${b} x ${h}, ${en}`, { l, b, h, r: 11, hc }, [`${l}x${b}`, `${l}x${b}x${h}`, 'PV-paneel', nl], `${l}x${b}x${h}`), { ...type(`Zonnepaneel ${l} x ${b} x ${h}, zwart`, `Solar panel ${l} x ${b} x ${h}, black`, { l, b, h, r: 11, hc }, [`${l}x${b}`, 'full black', 'zwart paneel', 'PV-paneel'], `${l}x${b}x${h}-zwart`), colours: BLACK }]),
  text: ['Zonnepaneel met cellen onder glas, een aluminium frame en een aansluitdoos met kabels aan de achterkant.', 'Solar panel with cells below glass, an aluminium frame and a junction box with cables at the back.'],
  note: [OWN, ['De breedte van de rand en het aantal cellen volgen uit de maat en zijn een voorbeeld.', 'The width of the rim and the number of cells follow from the size and are an example.'], ['Draagframe en vermogen staan er niet bij.', 'The mounting frame and the power are not given.']],
});
ENGLISH['Lengte, breedte en dikte'] = 'Length, width and thickness';

const TRAY = [100, 150, 200, 300, 400, 500, 600];
const tray = better('61-elektra', 'kabelgoot', 350, [
  // One sheet: the rolled edge, the sides and a bottom with two shallow stiffening beads.
  sideways('goot', [[['-b / 2', 0], ['-b / 4 - 7', 0], ['-b / 4 - 4', 3], ['-b / 4 + 4', 3], ['-b / 4 + 7', 0], ['b / 4 - 7', 0], ['b / 4 - 4', 3], ['b / 4 + 4', 3], ['b / 4 + 7', 0], ['b / 2', 0], ['b / 2', 'h'], ['b / 2 - 11', 'h'], ['b / 2 - 13', 'h - 2'], ['b / 2 - 13', 'h - 8'], ['b / 2 - 13 + t', 'h - 8'], ['b / 2 - 13 + t', 'h - 2 - 0.4 * t'], ['b / 2 - 11 + 0.4 * t', 'h - t'], ['b / 2 - t', 'h - t'], ['b / 2 - t', 't'], ['b / 4 + 7 + 0.4 * t', 't'], ['b / 4 + 4 + 0.4 * t', '3 + t'], ['b / 4 - 4 - 0.4 * t', '3 + t'], ['b / 4 - 7 - 0.4 * t', 't'], ['-b / 4 + 7 + 0.4 * t', 't'], ['-b / 4 + 4 + 0.4 * t', '3 + t'], ['-b / 4 - 4 - 0.4 * t', '3 + t'], ['-b / 4 - 7 - 0.4 * t', 't'], ['t - b / 2', 't'], ['t - b / 2', 'h - t'], ['11 - b / 2 - 0.4 * t', 'h - t'], ['13 - b / 2 - t', 'h - 2 - 0.4 * t'], ['13 - b / 2 - t', 'h - 8'], ['13 - b / 2', 'h - 8'], ['13 - b / 2', 'h - 2'], ['11 - b / 2', 'h'], ['-b / 2', 'h']]], 0, 'L', 'zinc'),
  // The slots in the bottom: rows along the tray in the three flat strips.
  [['links', '-3 * b / 8 - 1', 'b / 4 - 24', 'nr'], ['midden', 0, 'b / 2 - 22', '2 * nr + 1'], ['rechts', '3 * b / 8 + 1', 'b / 4 - 24', 'nr']].map(([n, y, w, count]) => set(`sleufveld-${n}`, { countX: 'nx', stepX: 50, countY: count, stepY: `max(1, ${w} - 8) / max(1, ${count} - 1)`, dx: '(L - (nx - 1) * 50) / 2', dy: `${y} - if(${count} > 1, max(1, ${w} - 8) / 2, 0)` }, box(`sleuf-${n}`, [-14, 14], [-3.5, 3.5], [-0.02, 't + 0.15'], 'dark'))),
  both((s, i) => set(`zijgaten-${i + 1}`, { countX: 'if(h > 50, nx, 0)', stepX: 50, dx: '(L - (nx - 1) * 50) / 2', dy: `${s} * (b / 2 - t / 2)` }, box(`zijgat-${i + 1}`, [-10, 10], ['-t / 2 - 0.15', 't / 2 + 0.15'], ['0.5 * h - 3.5', '0.5 * h + 3.5'], 'dark'))),
  when('tussenschot', 'ts', box('schot', [0, 'L'], ['-t / 2', 't / 2'], ['t', 'h - 12'], 'zinc'), box('schotvoet', [0, 'L'], ['t / 2', 16], ['t', '2 * t'], 'zinc')),
  when('dekselkeuze', 'dk', box('deksel', [0, 'L'], ['-b / 2 - 1.5', 'b / 2 + 1.5'], ['h', 'h + 1'], 'zinc'), both((s, i) => box(`dekselrand-${i + 1}`, [0, 'L'], s > 0 ? ['b / 2 + 0.5', 'b / 2 + 1.5'] : ['-b / 2 - 1.5', '-b / 2 - 0.5'], ['h - 12', 'h'], 'zinc')), both((s, i) => box(`dekselril-${i + 1}`, [0, 'L'], [`${s} * b / 4 - 5`, `${s} * b / 4 + 5`], ['h + 1', 'h + 3'], 'zinc'))),
  when('koppeling', 'kp', both((s, i) => [box(`koppelplaat-${i + 1}`, ['L - 80', 'L + 80'], s > 0 ? ['b / 2', 'b / 2 + 1.5'] : ['-b / 2 - 1.5', '-b / 2'], [6, 'h - 14'], 'zinc'), rods(`koppelbout-${i + 1}`, [-60, -25, 25, 60].map((x) => [[`L + ${x}`, `${s} * (b / 2 + 1.5)`, '0.5 * h - 4'], [`L + ${x}`, `${s} * (b / 2 + 6)`, '0.5 * h - 4']]), 11, 'chrome', 6)])),
], {
  parameters: [no('dk', 'd_k', 'Met deksel', 'With a lid'), no('ts', 't_s', 'Met tussenschot', 'With a divider'), no('kp', 'k_p', 'Koppelplaten aan het eind', 'Coupling plates at the end'), many('nx', 'n_x', 'Sleuven in de lengte', 'Slots along the length'), many('nr', 'n_r', 'Rijen sleuven per zijstrook', 'Rows of slots in a side strip')],
  formulas: [{ parameter: 'nx', expression: 'if(L > 59, round(L / 50 - 0.49), 0)' }, { parameter: 'nr', expression: 'max(1, round((b / 4 - 24) / 25))' }],
  types: [...[35, 85, 110].flatMap((h) => TRAY.filter((b) => h > 35 || b < 400).map((b) => type(`Kabelgoot ${b} x ${h}`, `Cable tray ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'kabelgoot', 'geperforeerd'], `${b}x${h}`))), ...TRAY.map((b) => type(`Kabelgoot ${b} x 60, met deksel`, `Cable tray ${b} x 60, with lid`, { b, h: 60, dk: true }, [`${b}x60`, 'gootdeksel'], `${b}x60-deksel`))],
  text: ['Open goot van verzinkt staal voor kabels, met een geperforeerde bodem en omgezette randen; een deksel en een tussenschot zijn te kiezen.', 'Open tray of galvanised steel for cables, with a perforated bottom and rolled edges; a lid and a divider can be chosen.'],
  note: [RANGE, OWN, ['De sleuven zijn als donkere vlakken getekend.', 'The slots are drawn as dark patches.']],
});
ENGLISH['De vorm en de hoogte van 60 mm'] = 'The shape and the height of 60 mm';

// --- Rectangular ducts ---------------------------------------------------------------------------
const hollow = (id, x0, l, material = 'zinc') => prism(id, [rect('b / 2', 'h / 2'), rect('b / 2 - t', 'h / 2 - t')], x0, l, material);
/** A rectangle c x w round the origin in the x-z plane, turned over an angle; at 0 it stands upright. */
const leaf = (id, [y0, y1], c, w, a, material, x = 'l / 2') => facing(id, [[[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([u, v]) => [`${x} + ${u} * (${w}) / 2 * cos(${a}) + ${v} * (${c}) / 2 * sin(${a})`, `${v} * (${c}) / 2 * cos(${a}) - ${u} * (${w}) / 2 * sin(${a})`])], y0, `(${y1}) - (${y0})`, material);
const damper = better('57-luchtbehandeling', 'brandklep-rechthoekig', 350, [
  hollow('huis', 0, 'l'), flange('flens-1', LEFT), flange('flens-2', { dx: 'l' }, true),
  // The collar of fireproof board in the middle, where the wall is.
  prism('brandkraag', [rect('b / 2 + 22', 'h / 2 + 22'), rect('b / 2', 'h / 2')], 'l / 2 - 28', 56, 'gips'), both((s, i) => prism(`kraagrand-${i + 1}`, [rect('b / 2 + 24', 'h / 2 + 24'), rect('b / 2', 'h / 2')], `l / 2 - 1 + ${29 * s}`, 2, 'zinc')),
  leaf('klepblad', ['t + 3 - b / 2', 'b / 2 - t - 3'], 'h - 2 * t - 10', 'tk', 'ks', 'gips'), leaf('klepplaat', ['t + 12 - b / 2', 'b / 2 - t - 12'], 'h - 2 * t - 40', 'tk + 3', 'ks', 'zinc'),
  // A seal round the blade that swells in a fire, seen as a dark line on both faces of the casing.
  prism('afdichting', [rect('b / 2 - t', 'h / 2 - t'), rect('b / 2 - t - 3', 'h / 2 - t - 3')], 'l / 2 - 9', 18, 'rubber'),
  // The actuator on one side or the other.
  set('bedienkant', { swing: 'if(bl, 180, 0)', dx: 'if(bl, l, 0)' }, node('klepas', 'turn', { section: [['t - b / 2', 0], ['t - b / 2', 7], ['b / 2 + 34', 7], ['b / 2 + 34', 0]], dx: 'l / 2', dy: 0, dz: 0 }, { material: 'chrome', axis: 'y' }),
  box('motorsteun', ['l / 2 - 70', 'l / 2 + 70'], ['b / 2 + 22', 'b / 2 + 26'], [-70, 70], 'zinc'), box('bediening', ['l / 2 - 38', 'l / 2 + 38'], ['b / 2 + 28', 'b / 2 + 74'], [-60, 60], 'orange'), box('motordeksel', ['l / 2 - 32', 'l / 2 + 32'], ['b / 2 + 74', 'b / 2 + 80'], [-54, 54], 'dark'),
  // Turned round, so that the pointer looks away from the duct.
  pose('standwijzer', { swing: 180, dx: 'l / 2', dy: 'b / 2 + 80' }, 'bedienkant'), ...on('standwijzer', knob('wijzerschijf', [[-5, 0], [-5, 15], [0, 16], [0, 0]], 'white'), leaf('wijzerpunt', [-6.5, -5], 24, 5, '0 - ks', 'red', 0), box('typeplaatje', [-24, 24], [-0.6, 0], [-46, -24], 'white')),
  rods('motorkabel', [[['l / 2 + 20', 'b / 2 + 50', -60], ['l / 2 + 20', 'b / 2 + 50', -110]]], 9, 'black', 8), rods('kabelwartel', [[['l / 2 + 20', 'b / 2 + 50', -72], ['l / 2 + 20', 'b / 2 + 50', -58]]], 18, 'dark', 6),
  rods('smeltveiligheid', [[['l / 2 + 58', 'b / 2 + 20', 30], ['l / 2 + 58', 'b / 2 + 52', 30]]], 16, 'chrome', 10), box('testknop', ['l / 2 + 54', 'l / 2 + 62'], ['b / 2 + 52', 'b / 2 + 58'], [26, 34], 'red')),
], {
  parameters: [slope('ks', 'φ', 'Stand van de klep, 0 is dicht', 'Position of the blade, 0 is shut', 0, 0, 90), no('bl', 'b_l', 'Bediening aan de linkerkant', 'Actuator on the left')],
  types: [[200, 200], [300, 200], [400, 200], [400, 300], [500, 300], [600, 400], [800, 400], [800, 600], [1000, 500], [1200, 600]].flatMap(([b, h]) => [[false, '', '', ''], [true, ', bediening links', ', actuator on the left', '-links']].map(([bl, nl, en, tail]) => type(`Brandklep ${b} x ${h}, klep open${nl}`, `Fire damper ${b} x ${h}, blade open${en}`, { b, h, l: 300, ks: 90, bl }, [`${b}x${h}`, 'open', 'brandklep'], `${b}x${h}-open${tail}`))), preview: '400x300-open-links',
  text: ['Kanaalstuk met een klep die bij brand dichtvalt, met flenzen, een brandwerende kraag en een servomotor.', 'Duct section with a blade that shuts in a fire, with flanges, a fireproof collar and an actuator.'],
  note: [RANGE, OWN, ['Zonder keuze is de klep dicht getekend.', 'Unless chosen otherwise the blade is drawn shut.'], ['De brandwerendheid volgt uit de verklaring van de fabrikant.', 'The fire resistance follows from the declaration of the maker.']],
});
ENGLISH['Maat 400 x 300 en lengte 300'] = 'Size 400 x 300 and length 300';

const elbowPlan = [['-b / 2 - s', '-b / 2'], ['b / 2', '-b / 2'], ['b / 2', 'b / 2 + s'], ['-b / 2', 'b / 2 + s'], ['-b / 2', 'b / 2'], ['-b / 2 - s', 'b / 2']];
const vane = (r0, r1, n = 10) => [...range(n + 1).map((i) => [i / n, r1]), ...range(n + 1).map((i) => [1 - i / n, r0])];
/** A blade as a quarter ring that leads air from +x to +y, its hollow side to the inner corner (-x, +y). */
const vaneLoop = [vane(47, 50).map(([u, r]) => { const a = ((-90 + 90 * u) * Math.PI) / 180; return [`-25 + ${(r * Math.cos(a)).toFixed(3)}`, `25 + ${(r * Math.sin(a)).toFixed(3)}`]; })];
const elbow = better('57-luchtbehandeling', 'bocht-rechthoekig-schoepen', 350, [
  upright('bodem', [elbowPlan], '-h / 2', 't', 'zinc'),
  unless('dicht', 'op', upright('boven', [elbowPlan], 'h / 2 - t', 't', 'zinc')), when('open', 'op', upright('opengewerkt', [elbowPlan, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [`${0.42 * u} * b`, `${0.42 * v} * b`])], 'h / 2 - t', 't', 'zinc')),
  upright('wand-1', [[['-b / 2 - s', '-b / 2'], ['b / 2', '-b / 2'], ['b / 2', 'b / 2 + s'], ['b / 2 - t', 'b / 2 + s'], ['b / 2 - t', 't - b / 2'], ['-b / 2 - s', 't - b / 2']]], 't - h / 2', 'h - 2 * t', 'zinc'),
  upright('wand-2', [[['-b / 2 - s', 'b / 2 - t'], ['t - b / 2', 'b / 2 - t'], ['t - b / 2', 'b / 2 + s'], ['-b / 2', 'b / 2 + s'], ['-b / 2', 'b / 2'], ['-b / 2 - s', 'b / 2']]], 't - h / 2', 'h - 2 * t', 'zinc'),
  flange('flens-1', { swing: 180, dx: '-b / 2 - s' }), flange('flens-2', { swing: 90, dy: 'b / 2 + s' }, true),
  // The vanes stand on the diagonal between two rails; bolts through the casing hold the rails.
  pose('schoepstand', { countX: 'n', stepX: 'b * 1.414214 / (n + 1)', swing: -45, dx: '-b / 2 + b / (n + 1)', dy: 'b / 2 - b / (n + 1)' }), pose('schoepdraai', { swing: 45 }, 'schoepstand'), ...on('schoepdraai', upright('schoep', vaneLoop, 't - h / 2 + 2', 'h - 2 * t - 4', 'steel')),
  set('railstand', { swing: -45 }, box('schoeprail-onder', ['20 - 0.7071 * b', '0.7071 * b - 20'], [-14, 14], ['t - h / 2', 't - h / 2 + 2'], 'steel'),
    rods('railbout-onder', [-0.55, -0.2, 0.2, 0.55].map((k) => [[`${k} * b`, 0, '-h / 2 - 5'], [`${k} * b`, 0, '1 - h / 2']]), 12, 'chrome', 6)),
  // A lid that is cut open leaves out the rail above the vanes.
  pose('bovenrail', { swing: -45, countX: 'if(op, 0, 1)' }), ...on('bovenrail', box('schoeprail-boven', ['20 - 0.7071 * b', '0.7071 * b - 20'], [-14, 14], ['h / 2 - t - 2', 'h / 2 - t'], 'steel'), rods('railbout-boven', [-0.55, -0.2, 0.2, 0.55].map((k) => [[`${k} * b`, 0, 'h / 2 - 1'], [`${k} * b`, 0, 'h / 2 + 5']]), 12, 'chrome', 6)),
  both((s, i) => box(`felsnaad-${i + 1}`, ['-b / 2 - s + 10', 'b / 2'], ['-b / 2 - 1.5', '-b / 2'], s > 0 ? ['h / 2 - 11', 'h / 2'] : ['-h / 2', '11 - h / 2'], 'steel')), both((s, i) => box(`felsnaad-${i + 3}`, ['b / 2', 'b / 2 + 1.5'], ['-b / 2 - 1.5', 'b / 2 + s - 10'], s > 0 ? ['h / 2 - 11', 'h / 2'] : ['-h / 2', '11 - h / 2'], 'steel')),
], {
  parameters: [no('op', 'o_p', 'Bovenkant opengewerkt', 'Top cut open')],
  types: [[300, 200], [600, 400], [800, 400]].map(([b, h]) => type(`Haakse bocht met schoepen ${b} x ${h}, opengewerkt`, `Mitred bend with vanes ${b} x ${h}, cut open`, { b, h, op: true }, [`${b}x${h}`, 'leidschoepen'], `${b}x${h}-opengewerkt`)), preview: '600x400-opengewerkt',
  note: [RANGE, OWN, ['De straal van 50 mm en het rechte eind van 25 mm zijn overgenomen; de schoepen staan ongeveer 60 mm uit elkaar.', 'The radius of 50 mm and the straight end of 25 mm are taken over; the vanes are about 60 mm apart.'], ['Een opengewerkte uitvoering laat de schoepen zien en is geen product.', 'A version that is cut open shows the vanes and is no product.']],
});
ENGLISH['De vorm, de straal van de schoepen en het rechte eind'] = 'The shape, the radius of the vanes and the straight end';

/** An S from one end of the offset to the other: flat at both ends, so that the turns are round. */
const S = range(17).map((k) => [`${(k / 16 - 0.5).toFixed(5)} * l`, `${(-Math.cos((k * Math.PI) / 16) / 2).toFixed(5)} * v`]);
const swept = (off) => [['-l / 2 - s', `-v / 2 + ${off}`], ...S.map(([x, y]) => [x, `${y} + ${off}`]), ['l / 2 + s', `v / 2 + ${off}`]];
const band = (lo, hi) => [[...swept(lo), ...swept(hi).reverse()]];
const offset = better('57-luchtbehandeling', 'sprong-rechthoekig', 350, [
  upright('bodem', band('(0 - b / 2)', 'b / 2'), '-h / 2', 't', 'zinc'), upright('boven', band('(0 - b / 2)', 'b / 2'), 'h / 2 - t', 't', 'zinc'),
  upright('wand-1', band('(0 - b / 2)', '(t - b / 2)'), 't - h / 2', 'h - 2 * t', 'zinc'), upright('wand-2', band('(b / 2 - t)', 'b / 2'), 't - h / 2', 'h - 2 * t', 'zinc'),
  // The folded seams along the four edges.
  both((s, i) => both((q, k) => upright(`felsnaad-${2 * i + k + 1}`, q > 0 ? band('(b / 2 - 10)', '(b / 2 + 1.5)') : band('(0 - b / 2 - 1.5)', '(10 - b / 2)'), s > 0 ? 'h / 2' : '-h / 2 - 1.5', 1.5, 'steel'))),
  flange('flens-1', { swing: 180, dx: '-l / 2 - s', dy: '-v / 2' }), flange('flens-2', { dx: 'l / 2 + s', dy: 'v / 2' }, true),
], {
  types: [[200, 200], [500, 400], [600, 300], [800, 500], [1000, 400], [1200, 500], [1600, 600]].map(([b, h]) => type(`Sprongstuk ${b} x ${h}`, `Duct offset ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'S-bocht', 'etage'], `${b}x${h}`)),
  text: ['Kanaalstuk dat met ronde bochten zijwaarts verspringt, om een balk of een leiding heen, met een flens aan beide einden.', 'Duct section that shifts sideways with round turns, past a beam or a pipe, with a flange at both ends.'],
  note: [RANGE, OWN, ['De verspringing van 300 mm en de lengte van 500 mm zijn overgenomen.', 'The offset of 300 mm and the length of 500 mm are taken over.']],
});
ENGLISH['De vorm, de verspringing en de lengte'] = 'The shape, the offset and the length';

// --- Pipes -----------------------------------------------------------------------------------------
const valve = better('53-water', 'afsluiter', 350, [
  // A globe body with its bore, a union nut on both ends and a rounded middle.
  turned('huis', [['-l / 2', 'd / 2 - 1'], ['l / 2', 'd / 2 - 1'], ['l / 2', 'dm / 2 - 1'], ['l / 2 - 1', 'dm / 2'], ['0.44 * l', 'dm / 2'], ['0.44 * l', '0.54 * d + 1'], ['0.22 * l', '0.54 * d + 1'], ['0.17 * l', '0.68 * d'], ['0.1 * l', '0.8 * d'], [0, '0.85 * d'], ['-0.1 * l', '0.8 * d'], ['-0.17 * l', '0.68 * d'], ['-0.22 * l', '0.54 * d + 1'], ['-0.44 * l', '0.54 * d + 1'], ['-0.44 * l', 'dm / 2'], ['1 - l / 2', 'dm / 2'], ['-l / 2', 'dm / 2 - 1']], 'brass'),
  both((s, i) => [turned(`wartelmoer-${i + 1}`, [['0.27 * l', 'd / 2 + 1'], ['0.4 * l', 'd / 2 + 1'], ['0.4 * l', '1.2 * dm / 1.732 - 0.03 * d'], ['0.4 * l - 0.03 * d', '1.2 * dm / 1.732'], ['0.27 * l + 0.03 * d', '1.2 * dm / 1.732'], ['0.27 * l', '1.2 * dm / 1.732 - 0.03 * d']].map(([x, r]) => [`${s} * (${x})`, r]), 'chrome', { sides: 6 }), turned(`moerkraag-${i + 1}`, [['0.4 * l', 'd / 2 + 1'], ['0.44 * l', 'd / 2 + 1'], ['0.44 * l', '0.52 * dm + 0.5'], ['0.4 * l', '0.56 * dm']].map(([x, r]) => [`${s} * (${x})`, r]), 'chrome')]),
  rods('bovenstukmoer', [[[0, 0, '0.98 * d'], [0, 0, '1.2 * d']]], '1.25 * d', 'brass', 6), post('hals', [['0.6 * d', 0], ['0.6 * d', '0.52 * d'], ['0.98 * d', '0.48 * d'], ['0.98 * d', 0]], 'brass'), post('bovenstuk', [['1.2 * d', 0], ['1.2 * d', '0.42 * d'], ['1.28 * d', '0.34 * d'], ['1.42 * d', '0.32 * d'], ['1.42 * d', 0]], 'brass'), rods('pakkingmoer', [[[0, 0, '1.42 * d'], [0, 0, '1.56 * d']]], '0.52 * d', 'chrome', 6), can('spindel', '1.5 * d', '2.02 * d', '0.22 * d', 'chrome'),
  // The hand wheel: a rounded rim with bumps, five spokes and a hub with a nut.
  post('handwielrand', range(12).map((i) => (i * Math.PI) / 6).map((a) => [`1.85 * d + ${Math.sin(a).toFixed(4)} * 0.14 * d`, `dw / 2 - 0.13 * d + ${Math.cos(a).toFixed(4)} * 0.13 * d`]), 'red'), rods('spaak', range(5).map((i) => (i * 2 * Math.PI) / 5).map((a) => [[0, 0, '1.8 * d'], [`${Math.cos(a).toFixed(4)} * (dw / 2 - 0.13 * d)`, `${Math.sin(a).toFixed(4)} * (dw / 2 - 0.13 * d)`, '1.85 * d']]), '0.2 * d', 'red', 8),
  post('naaf', [['1.66 * d', 0], ['1.66 * d', '0.22 * d'], ['1.9 * d', '0.26 * d'], ['1.94 * d', '0.22 * d'], ['1.94 * d', 0]], 'red'), rods('wielmoer', [[[0, 0, '1.94 * d'], [0, 0, '2.06 * d']]], '0.32 * d', 'chrome', 6),
  // An arrow in the casting shows the direction of the water.
  facing('stroompijl', [[['-0.36 * d', '-0.05 * d'], ['0.1 * d', '-0.05 * d'], ['0.1 * d', '-0.16 * d'], ['0.38 * d', 0], ['0.1 * d', '0.16 * d'], ['0.1 * d', '0.05 * d'], ['-0.36 * d', '0.05 * d']]], '-0.88 * d', '0.3 * d', 'brass'),
], {
  types: [[15, 20], [18, 24], [22, 28], [28, 36], [35, 44], [42, 52], [54, 66], [67, 80], [76, 91], [108, 128]].map(([d, dm]) => type(`Afsluiter Ø${d}`, `Valve Ø${d}`, { d, l: 5 * d, dm, dw: 2.5 * d }, [`Ø${d}`, `kraan ${d}`, 'stopkraan', 'klepafsluiter'], `d${d}`)),
  text: ['Klepafsluiter in een leiding, met wartelmoeren, een spindel en een handwiel.', 'Globe valve in a pipe, with union nuts, a spindle and a hand wheel.'],
  note: [OWN, ['De lengte, de mof en het handwiel volgen de diameter in een vaste verhouding.', 'The length, the socket and the hand wheel follow the diameter in a fixed proportion.']],
});
Object.assign(ENGLISH, { 'De lengte, de mof en het handwiel': 'The length, the socket and the hand wheel', 'De lengte van drie keer en de aftakking van anderhalf keer de diameter': 'The length of three times and the branch of one and a half times the diameter' });

const ends = (id, reach, up, f, more = {}) => [f(1, pose(`${id}-1-plaats`, { dx: reach, ...more })), f(2, pose(`${id}-2-plaats`, { swing: 180, dx: `-(${reach})`, ...more })), f(3, pose(`${id}-3-plaats`, { lean: 90, dz: up, ...more }))].map(([place, ...parts], i) => [place, on(`${id}-${i + 1}-plaats`, ...parts)]);
const copperTee = better('53-water', 't-stuk-koper', 350, [
  node('lichaam', 'tee', { x0: '-0.66 * d', x1: '0.66 * d', d: 'd', di: 'd - 2 * t', db: 'd', dbi: 'd - 2 * t', angle: 90, length: '0.66 * d' }, { material: 'metaal-koper' }),
  // Each end widens to a socket in which the pipe is soldered; a silver ring of solder at its mouth.
  ends('soldeermof', '1.5 * d', '1.5 * d', (n, place) => [place, turned(`mof-${n}`, [['-0.84 * d', 'd / 2 - t'], ['-0.76 * d', 'd / 2'], [0, 'd / 2'], [0, 'd / 2 + t'], ['-0.78 * d', 'd / 2 + t'], ['-0.86 * d', 'd / 2']], 'metaal-koper'), turned(`mofrand-${n}`, [['-0.05 * d', 'd / 2 + t'], [0, 'd / 2 + t'], [0, 'd / 2 + 1.6 * t'], ['-0.05 * d', 'd / 2 + 1.6 * t']], 'metaal-koper')]),
  ends('leidingstuk', '1.5 * d', '1.5 * d', (n, place) => [place, tube(`leiding-${n}`, '-0.74 * d', '1.6 * d', 'd / 2 - t', 'd / 2 - 0.02', 'metaal-koper'), turned(`soldeer-${n}`, [[0, 'd / 2 - 0.02'], ['0.06 * d', 'd / 2 - 0.02'], [0, 'd / 2 + 1.3 * t']], 'chrome')], { countX: 'if(ls, 1, 0)' }),
], {
  parameters: [no('ls', 'l_s', 'Leidingstukken tonen', 'Show pieces of pipe')],
  types: [[12, 1], [76, 1.5], [89, 2], [108, 2.5]].map(([d, t]) => type(`T-stuk koper Ø${d}`, `Copper tee Ø${d}`, { d, t }, [`Ø${d}`, `t-stuk koper ${d}`, 'soldeerfitting'], `d${d}`)),
  text: ['T-stuk met drie gelijke soldeermoffen.', 'Tee with three equal solder sockets.'], note: [OWN, ['De wanddikte is een voorbeeld.', 'The wall thickness is an example.']],
});

/** The socket of a plastic pipe from x = 0 of its place: it widens, has a groove for the ring and ends in a rim. */
const DEEP = '(0.42 * d + 22)';
const pipeSocket = (n) => { const [r, g] = ['d / 2 + 0.4', '0.018 * d + 2.6']; const at = (k) => `${k} * ${DEEP}`; const inner = [[-6, 'd / 2 - t'], [0, 'd / 2 - t'], [at(0.12), r], [at(0.56), r], [at(0.61), `${r} + ${g}`], [at(0.82), `${r} + ${g}`], [at(0.87), r], [at(1), `${r} + 0.8`]]; const outer = [[-6, 'd / 2'], [0, 'd / 2'], [at(0.12), `${r} + t`], [at(0.54), `${r} + t`], [at(0.59), `${r} + ${g} + t`], [at(0.84), `${r} + ${g} + t`], [at(0.89), `${r} + t`], [at(0.95), `${r} + 1.25 * t`], [at(1), `${r} + 1.25 * t`]];
  return [turned(`mof-${n}`, [...inner, ...outer.reverse()], 'kunststof-pvc-hard'), turned(`manchet-${n}`, [[at(0.63), `${r} + ${g}`], [at(0.63), `${r} - 1`], [at(0.68), `${r} - 1.6`], [at(0.74), `${r} + 0.5`], [at(0.8), `${r} + 0.5`], [at(0.8), `${r} + ${g}`]], 'rubber'), turned(`mofring-${n}`, [[at(0.97), `${r} + 0.6`], [at(1.005), `${r} + 0.6`], [at(1.005), `${r} + 0.7 * t`], [at(0.97), `${r} + 0.7 * t`]], 'rubber')]; };
const WALLS = { 32: 3, 63: 3, 80: 3, 250: 6.2, 315: 7.7, 400: 9.8, 500: 12.3 };
const PIPES = [32, 40, 50, 63, 75, 80, 90, 110, 125, 160, 200, 250, 315, 400, 500];
const wallOf = (d) => (WALLS[d] ? { t: WALLS[d] } : {});
const PIPE_WORDS = ['pvc', 'riolering', 'hwa', 'grijze buis'];
/** The brown of a sewer pipe. */
const SOIL = [0.52, 0.34, 0.24, 0.35];
const drain = better('52-afvoer', 'afvoerbuis', 350, [
  // The free end is chamfered, so that it slides past the ring of the next socket.
  turned('buis', [[0, 'd / 2 - t'], ['L', 'd / 2 - t'], ['L', 'd / 2'], [6, 'd / 2'], [0, 'd / 2 - 0.55 * t']], 'kunststof-pvc-hard'), when('mofkeuze', 'mo', set('mofplaats', { dx: 'L' }, pipeSocket(1))),
  // Print along the pipe and a mark for how far it goes into a socket.
  set('opdruk', { countX: 'if(L > 260, round((L - 60) / 200 - 0.49), 0)', stepX: 200, dx: 110 }, box('merkstreep', [0, 60], ['-0.012 * d - 0.6', '0.012 * d + 0.6'], ['d / 2 - 1', 'd / 2 + 0.04'], 'dark'), box('merktekst', [70, 110], ['-0.012 * d - 0.6', '0.012 * d + 0.6'], ['d / 2 - 1', 'd / 2 + 0.04'], 'dark')),
], {
  parameters: [no('mo', 'm_o', 'Met mof en manchet', 'With socket and sealing ring')],
  types: [...PIPES.filter((d) => WALLS[d]).map((d) => type(`Afvoerbuis Ø${d}`, `Drain pipe Ø${d}`, { d, ...wallOf(d) }, [`Ø${d}`, `afvoerbuis ${d}`, ...PIPE_WORDS], `d${d}`)), ...PIPES.map((d) => type(`Afvoerbuis Ø${d}, met mof`, `Drain pipe Ø${d}, with socket`, { d, ...wallOf(d), mo: true }, [`Ø${d}`, `afvoerbuis ${d}`, 'mof', 'manchet', ...PIPE_WORDS], `d${d}-mof`))], preview: 'd110-mof', colours: { buis: SOIL, mof: SOIL },
  text: ['Recht stuk kunststof buis voor riool en hemelwater, met of zonder mof met manchet.', 'Straight piece of plastic pipe for sewage and rainwater, with or without a socket with a sealing ring.'],
  note: [RANGE, OWN, ['De lengte is die van de buis zonder de mof.', 'The length is that of the pipe without the socket.'], ['De wanddikte is een voorbeeld en hangt af van de diameter en de klasse.', 'The wall thickness is an example and depends on the diameter and the class.']],
});
const reach = '(s + R * tan(a / 2))';
const drainBend = better('52-afvoer', 'bocht-afvoer', 350, [
  bar('bocht', [[`-${reach}`, 0], [0, 0], [`${reach} * cos(a)`, `${reach} * sin(a)`]], 'd', 'kunststof-pvc-hard', { di: 'd - 2 * t', r: 'R' }),
  pose('mofplaats-1', { lean: 'a', dx: `${reach} * cos(a)`, dz: `${reach} * sin(a)`, countX: 'if(mf > 0, 1, 0)' }), on('mofplaats-1', pipeSocket(1)), pose('mofplaats-2', { swing: 180, dx: `-${reach}`, countX: 'if(mf > 1, 1, 0)' }), on('mofplaats-2', pipeSocket(2)),
], {
  parameters: [whole('mf', 'm_f', 'Aantal moffen met manchet', 'Number of sockets with a sealing ring', 0, 0, 2)],
  types: [...PIPES.filter((d) => WALLS[d]).map((d) => type(`Bocht afvoer Ø${d}`, `Drain bend Ø${d}`, { d, R: Math.round(0.7 * d), ...wallOf(d) }, [`Ø${d}`, `bocht afvoer ${d}`, ...PIPE_WORDS], `d${d}`)), ...[[1, 'mof en spie', 'socket and spigot', 'mof-spie'], [2, 'twee moffen', 'two sockets', 'mof-mof']].flatMap(([mf, nl, en, tail]) => PIPES.filter((d) => d <= 315).map((d) => type(`Bocht afvoer Ø${d}, ${nl}`, `Drain bend Ø${d}, ${en}`, { d, R: Math.round(0.7 * d), ...wallOf(d), mf }, [`Ø${d}`, `bocht afvoer ${d}`, 'knie', 'manchet', ...PIPE_WORDS], `d${d}-${tail}`)))], preview: 'd110-mof-mof', colours: { bocht: SOIL, mof: SOIL },
  text: ['Bocht met geen, een of twee moffen; de hoek is te kiezen van 15 tot 90 graden.', 'Bend with no, one or two sockets; its angle can be chosen from 15 to 90 degrees.'],
  note: [OWN, ['De straal van 0,7 keer de diameter, de wanddikte en het rechte eind zijn een aanname.', 'The radius of 0.7 times the diameter, the wall thickness and the straight end are an assumption.'], ['Een mof steekt buiten het rechte eind uit.', 'A socket lies beyond the straight end.']],
});
ENGLISH['De vorm en de diameters'] = 'The shape and the diameters';

/** A slot with its corners cut off, as a loop that runs round. */
const slotLoop = (x, y, w, h) => [[-1, -0.4], [-0.94, -1], [0.94, -1], [1, -0.4], [1, 0.4], [0.94, 1], [-0.94, 1], [-1, 0.4]].map(([u, v]) => [`${(x + u * w).toFixed(4)} * b`, `${(y + v * h).toFixed(4)} * b`]);
const squareLoop = (inset) => [[`${inset} - b / 2`, `${inset} - b / 2`], [`b / 2 - ${inset}`, `${inset} - b / 2`], [`b / 2 - ${inset}`, `b / 2 - ${inset}`], [`${inset} - b / 2`, `b / 2 - ${inset}`]];
const cup = 'min(dp / 2, b / 2 - 4)';
const gully = better('52-afvoer', 'vloerput', 350, [
  upright('raam', [squareLoop(0), squareLoop(5)], -12, 12, 'chrome'), upright('raamvoet', [squareLoop(0), squareLoop('(b / 2 - 0.42 * b)')], -14, 2, 'chrome'),
  upright('rooster', [squareLoop(6), ...range(7).flatMap((k) => [-0.215, 0.215].map((x) => slotLoop(x, (k - 3) * 0.112, 0.17, 0.027)))], -4, 3.5, 'chrome'), both((s, i) => can(`roosterschroef-${i + 1}`, -4, 0, 8, 'steel', { dx: `${s} * (b / 2 - 14)`, dy: 0 })),
  post('kraag', [[-22, `${cup} - 1.5`], [-22, `${cup} + 14`], [-19, `${cup} + 14`], [-14, `${cup}`], [-14, `${cup} - 1.5`]], 'chrome'),
  // The pot is open at the top, so that the trap shows between the slots.
  unless('pot-onder', 'zi', post('pot', [['-h', 'd / 2 - 2'], ['-h', `${cup} - 7`], ['6 - h', `${cup} - 1`], [-14, `${cup} - 1`], [-14, `${cup} - 2.5`], ['7 - h', `${cup} - 2.5`], ['2 - h', `${cup} - 8`], ['2 - h', 'd / 2 - 2']], 'chrome'), post('aansluiting', [['-h - 35', 'd / 2 - 2'], ['1 - h', 'd / 2 - 2'], ['1 - h', 'd / 2'], ['-h - 35', 'd / 2']], 'pale'), post('standpijp', [['2 - h', '0.4 * d'], ['-0.42 * h - 4', '0.4 * d'], ['-0.42 * h - 4', '0.4 * d - 2'], ['2 - h', '0.4 * d - 2']], 'pale')),
  when('pot-opzij', 'zi', post('potdicht', [['-h', 0], ['-h', `${cup} - 7`], ['6 - h', `${cup} - 1`], [-14, `${cup} - 1`], [-14, `${cup} - 2.5`], ['7 - h', `${cup} - 2.5`], ['2 - h', `${cup} - 8`], ['2 - h', 0]], 'chrome'), tube('zijuitlaat', `${cup} - 3`, `${cup} + 60`, 'd / 2 - 2', 'd / 2', 'pale', { dz: 'd / 2 + 2 - h' }), tube('zijkraag', `${cup} - 3`, `${cup} + 6`, 'd / 2', 'd / 2 + 4', 'chrome', { dz: 'd / 2 + 2 - h' })),
  // The bell of the trap hangs over the standpipe, with a grip to take it out.
  post('stankslot', [['0.12 * h - h + 4', `0.32 * dp - 2`], ['0.12 * h - h + 4', '0.32 * dp'], ['-0.4 * h', '0.3 * dp'], ['-0.34 * h', '0.24 * dp'], ['-0.34 * h', 0], ['-0.34 * h - 2', 0], ['-0.34 * h - 2', '0.24 * dp - 1'], ['-0.4 * h - 2', '0.3 * dp - 2']], 'dark'), can('greep', '-0.34 * h', '-0.34 * h + 8', 16, 'dark'),
], {
  parameters: [no('zi', 'z_i', 'Uitlaat opzij', 'Outlet at the side')],
  types: [[100, 70, 96, 40], [100, 70, 96, 50], [120, 80, 110, 50], [150, 90, 140, 75], [150, 120, 140, 110], [200, 140, 160, 110], [250, 140, 180, 110], [300, 160, 200, 110], [300, 200, 240, 160]].map((r) => [false, ...r]).concat([[150, 80, 140, 50], [200, 110, 160, 75], [200, 140, 160, 110], [250, 140, 180, 110], [300, 160, 200, 110]].map((r) => [true, ...r])).map(([zi, b, h, dp, d]) => type(`Vloerput ${b} x ${b}, ${zi ? 'zijaansluiting' : 'aansluiting'} ${d}`, `Floor drain ${b} x ${b}, ${zi ? 'side connection' : 'connection'} ${d}`, { b, h, dp, d, zi }, [`${b}-${d}`, `putje ${b}x${b}`, 'doucheput', 'schrobput', 'stankslot'], `${b}-${d}${zi ? '-zij' : ''}`)), colours: { aansluiting: SOIL, standpijp: SOIL, zijuitlaat: SOIL },
  text: ['Vierkante vloerput met een sleuvenrooster, een raam, een uitneembaar stankslot en een aansluiting aan de onderkant of opzij.', 'Square floor drain with a slotted grate, a frame, a removable trap and an outlet at the bottom or at the side.'],
  note: [OWN, ['De bovenkant van het rooster ligt op z = 0.', 'The top of the grate is at z = 0.']],
});
ENGLISH['De roostermaat, de pot en de aansluiting'] = 'The size of the grate, the pot and the connection';

// --- Straight ducts and round fittings ------------------------------------------------------------------
const AROUND = [[0, 0, 0, 1], [180, 0, 0, -1], [-90, 90, 1, 0], [-90, -90, -1, 0]];
/** Creases across the four sides that keep the sheet from drumming: a low pyramid with its folds drawn. */
const creases = AROUND.map(([lean, swing, sy, sz], i) => { const [b0, d0, top] = i < 2 ? ['max(1, L - 64)', 'b - 26', 'min(5, 0.01 * b + 1)'] : ['h - 6', 'max(1, L - 64)', 'min(5, 0.01 * h + 1)']; return set(`zetzijde-${i + 1}`, { countX: 'if(L > 150, if(kz, 1, 0), 0)', lean, swing, dx: 'L / 2', dy: `${sy} * b / 2`, dz: `${sz} * h / 2` }, node(`kruiszetting-${i + 1}`, 'frustum', { b0, d0, b1: 1, d1: 1, z0: 0, z1: top }, { material: 'zinc' }), rods(`vouwlijn-${i + 1}`, CORNERS.map(([x, y]) => [[`${x} * (${b0}) / 2`, `${y} * (${d0}) / 2`, 0.2], [0, 0, `${top} + 0.2`]]), 1.8, 'steel', 3)); });
const DUCTS = [[100, 100], [150, 150], [200, 100], [200, 150], [250, 200], [250, 250], [300, 100], [300, 150], [300, 300], [400, 400], [500, 200], [500, 250], [500, 400], [500, 500], [600, 200], [600, 300], [600, 600], [800, 200], [800, 300], [800, 600], [800, 800], [1000, 400], [1000, 600], [1000, 1000], [1200, 400], [1200, 600], [1200, 800], [1500, 800], [1600, 1000], [2000, 1000]];
const duct = better('57-luchtbehandeling', 'kanaal-rechthoekig', 350, [
  hollow('kanaal', 0, 'L'), creases, both((s, i) => box(`felsnaad-${i + 1}`, [0, 'L'], s > 0 ? ['b / 2 - 11', 'b / 2'] : ['-b / 2', '11 - b / 2'], s > 0 ? ['h / 2', 'h / 2 + 1.6'] : ['-h / 2 - 1.6', '-h / 2'], 'steel')),
  set('rillen', { countX: 'if(ri, nr, 0)', stepX: 'L / (nr + 1)', dx: 'L / (nr + 1)' }, prism('ril', [rect('b / 2 + 4', 'h / 2 + 4'), rect('b / 2', 'h / 2')], -9, 18, 'zinc'), prism('rilrug', [rect('b / 2 + 7', 'h / 2 + 7'), rect('b / 2 + 4', 'h / 2 + 4')], -5, 10, 'zinc')),
  pose('flenskeuze', { countX: 'if(fl, 1, 0)' }), flange('flens-1', LEFT, false, { within: 'flenskeuze' }), flange('flens-2', { dx: 'L' }, true, { within: 'flenskeuze' }),
], {
  parameters: [yes('fl', 'f_l', 'Flenzen tonen', 'Show the flanges'), yes('kz', 'k_z', 'Kruiszetting tonen', 'Show the cross-breaking'), no('ri', 'r_i', 'Rillen als versteviging', 'Beads as stiffening'), many('nr', 'n_r', 'Aantal rillen', 'Number of beads')],
  formulas: [{ parameter: 'nr', expression: 'if(L > 200, max(1, round(L / 300)), 0)' }],
  types: DUCTS.map(([b, h]) => type(`Luchtkanaal ${b} x ${h}`, `Duct ${b} x ${h}`, { b, h }, [`${b}x${h}`, `luchtkanaal ${b}x${h}`], `${b}x${h}`)),
  text: ['Recht stuk rechthoekig luchtkanaal van verzinkt staal, met flenzen, felsnaden en een kruiszetting of rillen.', 'Straight piece of rectangular air duct of galvanised steel, with flanges, folded seams and cross-breaking or beads.'],
  note: [RANGE, OWN, ['De wanddikte is een voorbeeld.', 'The wall thickness is an example.']],
});
ENGLISH['De vorm en de aansluitmaten'] = 'The shape and the connecting sizes';

const ROUND = [63, 80, 100, 125, 150, 160, 180, 200, 224, 250, 280, 315, 355, 400, 450, 500, 560, 630, 710, 800, 900, 1000, 1250];
const HAD = [100, 125, 160, 200, 250, 315, 400, 500];
/** A flange of angle steel round a round duct, with bolts; its face is at x = 0 and the duct lies at -x. */
const angleRing = (n, at) => set(`hoekring-${n}`, at, turned(`hoekflens-${n}`, [[-28, 'd / 2'], [0, 'd / 2'], [0, 'd / 2 + 30'], [-4, 'd / 2 + 30'], [-4, 'd / 2 + 4'], [-28, 'd / 2 + 4']], 'zinc'), rods(`flensbout-${n}`, range(8).map((i) => ((i + 0.5) * Math.PI) / 4).map((a) => [[-11, `${Math.cos(a).toFixed(4)} * (d / 2 + 17)`, `${Math.sin(a).toFixed(4)} * (d / 2 + 17)`], [-4, `${Math.cos(a).toFixed(4)} * (d / 2 + 17)`, `${Math.sin(a).toFixed(4)} * (d / 2 + 17)`]]), 14, 'chrome', 6));
const roundDuct = better('57-luchtbehandeling', 'kanaal-rond', 350, [
  tube('kanaal', 0, 'L', 'd / 2 - t', 'd / 2', 'zinc'),
  // The folded seam of the strip that the duct is wound from.
  pose('naadas', { lean: -90, dx: 0.5 }), on('naadas', node('spiraalnaad', 'spiral', { width: 'd', wire: 7, pitch: 'p', z0: 0, length: 'L - 1', flat: '1.5 + 0.004 * d' }, { material: 'steel', shape: 'round', ifc: 'IfcBuildingElementPart' })),
  angleRing(1, { swing: 180, countX: 'if(fl, 1, 0)' }), angleRing(2, { dx: 'L', countX: 'if(fl, 1, 0)' }),
], {
  parameters: [no('fl', 'f_l', 'Met flenzen van hoekstaal', 'With flanges of angle steel'), many('n', 'n', 'Aantal windingen', 'Number of turns'), length('p', 'p', 'Spoed van de naad', 'Pitch of the seam')],
  formulas: [{ parameter: 'n', expression: 'max(1, round(L / 137))' }, { parameter: 'p', expression: 'L / n' }],
  types: [...ROUND.filter((d) => !HAD.includes(d)).map((d) => type(`Luchtkanaal rond Ø${d}`, `Round duct Ø${d}`, { d }, [`Ø${d}`, `luchtkanaal rond ${d}`, 'spirobuis'], `d${d}`)), ...ROUND.filter((d) => d >= 160 && d % 5 === 0).map((d) => type(`Luchtkanaal rond Ø${d}, met flenzen`, `Round duct Ø${d}, with flanges`, { d, fl: true }, [`Ø${d}`, `luchtkanaal rond ${d}`, 'flens'], `d${d}-flens`))],
  text: ['Recht stuk rond luchtkanaal van verzinkt staal met een gefelste spiraalnaad, zonder of met flenzen.', 'Straight piece of round air duct of galvanised steel with a folded spiral seam, without or with flanges.'],
  note: [RANGE, OWN, ['De wanddikte is een voorbeeld.', 'The wall thickness is an example.']],
});

/** The details on a spigot whose mouth is at x = 0 of its place: a bead to stop the duct and a rubber ring with two lips. */
const spigot = (n, d, e = 's') => [turned(`kraal-${n}`, [[`-0.92 * ${e}`, `${d} / 2 - 0.2`], [`-0.8 * ${e}`, `${d} / 2 - 0.2`], [`-0.82 * ${e}`, `${d} / 2 + 2 + 0.004 * ${d}`], [`-0.9 * ${e}`, `${d} / 2 + 2 + 0.004 * ${d}`]], 'zinc'), turned(`rubber-${n}`, [[-0.5, -0.2], [-0.2, -0.2], [-0.2, 0.8], [-0.24, 2], [-0.28, 0.8], [-0.4, 0.8], [-0.44, 2], [-0.5, 0.8]].map(([x, r]) => [`${x} * ${e}`, `${d} / 2 + ${r}`]), 'rubber')];
const PAIRS = [[100, 80], [100, 100], [125, 125], [160, 100], [160, 160], [200, 100], [200, 200], [250, 125], [250, 250], [315, 160], [315, 315], [400, 200], [400, 250], [400, 400], [500, 250], [500, 315], [500, 400], [500, 500], [630, 315], [630, 400], [630, 500], [800, 400], [800, 500], [800, 630], [1000, 500], [1000, 630], [1000, 800]];
const roundTee = better('57-luchtbehandeling', 't-stuk-rond', 350, [
  node('lichaam', 'tee', { x0: '-d2 / 2 - s', x1: 'd2 / 2 + s', d: 'd', di: 'd - 2 * t', db: 'd2', dbi: 'd2 - 2 * t', angle: 90, length: 'd / 2 + s' }, { material: 'zinc' }),
  ends('steekeind', 'd2 / 2 + s', 'd / 2 + s', (n, place) => [place, spigot(n, n > 2 ? 'd2' : 'd', 'min(s, 60)')]),
], {
  types: PAIRS.map(([d, d2]) => type(`T-stuk rond ${d} / ${d2}`, `Round tee ${d} / ${d2}`, { d, d2 }, [`${d}-${d2}`, `Ø${d}/${d2}`, 'aftakking'], `d${d}-${d2}`)),
  text: ['Doorgaand rond kanaal met een haakse aftakking; elk einde heeft een kraal en een rubberen ring.', 'Round duct with a square branch; each end has a bead and a rubber ring.'],
  note: [RANGE, OWN],
});
const roundCross = better('57-luchtbehandeling', 'kruisstuk-rond', 350, [
  node('lichaam', 'tee', { x0: '-d / 2 - s', x1: 'd / 2 + s', d: 'd', di: 'd - 2 * t', db: 'd', dbi: 'd - 2 * t', angle: 90, length: 'd / 2 + s', both: 'true' }, { material: 'zinc' }),
  ends('steekeind', 'd / 2 + s', 'd / 2 + s', (n, place) => [place, spigot(n, 'd', 'min(s, 60)')]), pose('steekeind-4-plaats', { lean: -90, dz: '-d / 2 - s' }), on('steekeind-4-plaats', spigot(4, 'd', 'min(s, 60)')),
], {
  parameters: [wide('t', 't', 'Wanddikte', 'Wall thickness', 0.7, 0.4, 2)],
  types: [80, 150, 180, 224, 280, 355, 400, 450, 500, 560, 630, 800].map((d) => type(`Kruisstuk Ø${d}`, `Cross Ø${d}`, { d }, [`Ø${d}`, 'kruisstuk'], `d${d}`)),
  preview: 'd200', text: ['Vier ronde kanalen die haaks bij elkaar komen; elk einde heeft een kraal en een rubberen ring.', 'Four round ducts that meet at right angles; each end has a bead and a rubber ring.'],
  note: [RANGE, OWN],
});

const vav = better('57-luchtbehandeling', 'vav-regelaar-rond', 350, [
  tube('huis', '-s', 'l + s', 'd / 2 - t', 'd / 2', 'zinc'), turned('mantel', [[0, 'd / 2'], [1, 'd / 2'], [1, 'd2 / 2 - 1'], ['l - 1', 'd2 / 2 - 1'], ['l - 1', 'd / 2'], ['l', 'd / 2'], ['l', 'd2 / 2'], [0, 'd2 / 2']], 'zinc'), both((q, i) => turned(`mantelrand-${i + 1}`, [[-6, 'd2 / 2 - 0.5'], [6, 'd2 / 2 - 0.5'], [6, 'd2 / 2 + 1.8'], [-6, 'd2 / 2 + 1.8']], 'steel', { dx: q > 0 ? 'l - 8' : 8 })), box('mantelnaad', [14, 'l - 14'], [-9, 9], ['-d2 / 2 - 1.6', '-d2 / 2 + 2'], 'steel'),
  pose('einde-1', { dx: 'l + s' }), on('einde-1', spigot(1, 'd', 'min(s, 60)')), pose('einde-2', { swing: 180, dx: '-s' }), on('einde-2', spigot(2, 'd', 'min(s, 60)')),
  // The blade turns round the upright shaft of the actuator.
  set('klepstand', { swing: 'ks', dx: 'l / 2' }, turned('klepblad', [[-1.5, 0], [-1.5, 'd / 2 - t - 3'], [1.5, 'd / 2 - t - 3'], [1.5, 0]], 'steel'), turned('kleprubber', [[-2.5, 'd / 2 - t - 8'], [-2.5, 'd / 2 - t - 2'], [2.5, 'd / 2 - t - 2'], [2.5, 'd / 2 - t - 8']], 'rubber')), can('klepas', '-d / 2 - 6', 'd2 / 2 + 6', 12, 'chrome', { dx: 'l / 2' }),
  // Two tubes with holes across the air flow measure its pressure.
  rods('meetkruis', [[['l + s * 0.2', 0, '1 - d / 2'], ['l + s * 0.2', 0, 'd / 2 - 1']], [['l + s * 0.2', '1 - d / 2', 0], ['l + s * 0.2', 'd / 2 - 1', 0]]], 9, 'alu', 10), turned('meetkern', [[-9, 0], [-9, 11], [9, 11], [9, 0]], 'alu', { dx: 'l + s * 0.2' }),
  box('regelaarplaat', ['l / 2 - 105', 'l / 2 + 105'], [-56, 56], ['d2 / 2 - 2', 'd2 / 2 + 4'], 'zinc'), soft('regelaar', 180, [50, -50], ['d2 / 2 + 4', 'd2 / 2 + 58'], 'blue', { n: 16, e: 5, x: 'l / 2' }), box('regelaarkap', ['l / 2 - 30', 'l / 2 + 80'], [-38, 38], ['d2 / 2 + 58', 'd2 / 2 + 66'], 'pale'), box('regelaarscherm', ['l / 2 + 8', 'l / 2 + 60'], [-22, 14], ['d2 / 2 + 66', 'd2 / 2 + 67'], 'pane'), can('standknop', 'd2 / 2 + 58', 'd2 / 2 + 70', 34, 'dark', { dx: 'l / 2 - 58' }), box('standstreep', ['l / 2 - 60', 'l / 2 - 56'], [-15, 0], ['d2 / 2 + 70', 'd2 / 2 + 71'], 'yellow'),
  both((q, i) => [can(`meetnippel-${i + 1}`, 'd2 / 2 - 2', 'd2 / 2 + 18', 9, q > 0 ? 'red' : 'blue', { dx: 'l - 40', dy: 16 * q }), rods(`meetslang-${i + 1}`, [[['l - 40', 16 * q, 'd2 / 2 + 14'], ['l - 62', 16 * q, 'd2 / 2 + 30']], [['l - 62', 16 * q, 'd2 / 2 + 30'], ['l / 2 + 88', 16 * q, 'd2 / 2 + 30']]], 6, q > 0 ? 'red' : 'blue', 8)]),
  rods('voedingskabel', [[['l / 2 - 88', 0, 'd2 / 2 + 26'], ['l / 2 - 150', 0, 'd2 / 2 + 12']]], 8, 'black', 8), rods('kabelwartel', [[['l / 2 - 102', 0, 'd2 / 2 + 24'], ['l / 2 - 84', 0, 'd2 / 2 + 26']]], 17, 'dark', 8),
  // The direction of the air.
  facing('luchtpijl', [[['l / 2 + 60', '0 - 6'], ['l / 2 - 40', '0 - 6'], ['l / 2 - 40', '0 - 18'], ['l / 2 - 80', 0], ['l / 2 - 40', 18], ['l / 2 - 40', 6], ['l / 2 + 60', 6]].reverse()], '-d2 / 2 - 0.4', 8, 'dark'),
], {
  parameters: [slope('ks', 'φ', 'Stand van de klep, 0 is dicht', 'Position of the blade, 0 is shut', 45, 0, 90)],
  types: [[80, 130], [100, 150], [150, 200], [180, 230], [355, 405], [400, 450], [500, 550]].map(([d, d2]) => type(`VAV-regelaar Ø${d}`, `VAV box Ø${d}`, { d, l: 600, d2 }, [`Ø${d}`, `vav-regelaar ${d}`, 'volumeregelaar'], `d${d}`)).concat([125, 160, 200, 250, 315, 400].map((d) => type(`VAV-regelaar Ø${d}, geïsoleerde mantel`, `VAV box Ø${d}, insulated casing`, { d, l: 600, d2: d + 100 }, [`Ø${d}`, `vav-regelaar ${d}`, 'geïsoleerd', 'volumeregelaar'], `d${d}-geisoleerd`))),
  text: ['Kanaalstuk dat de luchthoeveelheid regelt, met een klepblad, een meetkruis, een servomotor en rubberen ringen.', 'Duct section that controls the air flow, with a damper blade, a measuring cross, an actuator and rubber rings.'],
  note: [RANGE, OWN, ['De andere maten volgen de maat 250 en zijn een aanname.', 'The other sizes follow size 250 and are an assumption.']],
});
ENGLISH['Diameter 250, mantel 300 en lengte 600'] = 'Diameter 250, casing 300 and length 600';

const silencer = better('57-luchtbehandeling', 'geluiddemper-rond', 350, [
  turned('demping', [[0, 'd / 2'], ['l', 'd / 2'], ['l', 'd / 2 + i'], [0, 'd / 2 + i']], 'isolatie-steenwol'), turned('mantel', [['-2 * t', 'd / 2'], [0, 'd / 2'], [0, 'd / 2 + i'], ['l', 'd / 2 + i'], ['l', 'd / 2'], ['l + 2 * t', 'd / 2'], ['l + 2 * t', 'd / 2 + i + t'], ['-2 * t', 'd / 2 + i + t']], 'zinc'), tube('binnenbuis', '-s', 'l + s', 'd / 2 - t', 'd / 2', 'zinc'),
  // The holes in the inner tube, in rings.
  set('gaatjesringen', { countX: 'round(l / 45)', stepX: '(l - 40) / max(1, round(l / 45) - 1)', dx: 20 }, rods('gaatjes', range(16).map((k) => ((k + 0.5) * Math.PI) / 8).map((a) => [`d / 2 - t - 0.6`, 'd / 2 - t + 0.2'].map((r) => [0, `${Math.cos(a).toFixed(4)} * (${r})`, `${Math.sin(a).toFixed(4)} * (${r})`])), 12, 'dark', 6)),
  both((q, k) => [turned(`felsrand-${k + 1}`, [[-9, 'd / 2 + i'], [9, 'd / 2 + i'], [7, 'd / 2 + i + t + 3'], [-7, 'd / 2 + i + t + 3']], 'steel', { dx: q > 0 ? 'l - 8' : 8 }), turned(`kopring-${k + 1}`, [[0, 'd / 2'], [3, 'd / 2'], [3, 'd / 2 + 8'], [0, 'd / 2 + 12']].map(([x, r]) => [q > 0 ? `l + 2 * t + ${x}` : `-2 * t - ${x}`, r]), 'steel')]), box('mantelnaad', [18, 'l - 18'], [-8, 8], ['-d / 2 - i - t - 1.5', '-d / 2 - i + 2'], 'steel'),
  pose('einde-1', { dx: 'l + s' }), on('einde-1', spigot(1, 'd', 'min(s, 60)')), pose('einde-2', { swing: 180, dx: '-s' }), on('einde-2', spigot(2, 'd', 'min(s, 60)')),
], {
  types: [80, 100, 125, 150, 160, 180, 200, 250, 315, 355, 400, 500, 630].flatMap((d) => [[300, 50], [600, 50], [900, 50], [1200, 50], [900, 100]].filter(([l, i]) => (d <= 200 || l > 300) && (d >= 125 || i < 100) && !(l === 600 && [125, 160, 200, 250, 315, 400].includes(d))).map(([l, i]) => type(`Geluiddemper Ø${d} x ${l}, demping ${i} mm`, `Silencer Ø${d} x ${l}, lining ${i} mm`, { d, l, i }, [`Ø${d}`, `geluiddemper ${d}`, `${d}x${l}`, 'demper'], `d${d}-${l}-i${i}`))),
  text: ['Ronde demper met een geperforeerde binnenbuis, een laag steenwol en een stalen mantel; elk einde heeft een rubberen ring.', 'Round silencer with a perforated inner tube, a layer of mineral wool and a steel casing; each end has a rubber ring.'],
  note: [RANGE, OWN, ['De gaatjes zijn als donkere stippen getekend.', 'The holes are drawn as dark dots.'], ['De demping in dB staat er niet bij.', 'The damping in dB is not given.']],
});
ENGLISH['Diameter 250 en lengte 600'] = 'Diameter 250 and length 600';

const E = 'min(32, 0.1 * L)';
const splitter = better('57-luchtbehandeling', 'geluiddemper-rechthoekig', 350, [
  prism('hals', [rect('b / 2 + 1', 'h / 2 + 1'), rect('b / 2', 'h / 2')], 0, 'L', 'zinc'), prism('mantel', [rect('b / 2 + 25', 'h / 2 + 25'), rect('b / 2 + 24', 'h / 2 + 24')], E, `L - 2 * ${E}`, 'zinc'), prism('demping', [rect('b / 2 + 24', 'h / 2 + 24'), rect('b / 2 + 1', 'h / 2 + 1')], `${E} + 1`, `L - 2 * ${E} - 2`, 'isolatie-steenwol'),
  both((s, i) => prism(`kopplaat-${i + 1}`, [rect('b / 2 + 25', 'h / 2 + 25'), rect('b / 2 + 1', 'h / 2 + 1')], s > 0 ? `L - ${E} - 1` : E, 1, 'zinc')), flange('flens-1', LEFT), flange('flens-2', { dx: 'L' }, true),
  // The baffles: wool behind dark fleece, in a frame with a rounded nose at both ends.
  set('coulissen', { countY: 'nc', stepY: 'b / nc', dy: '-b / 2 + b / nc / 2' }, box('coulisse', [`${E} + wc / 2`, `L - ${E} - wc / 2`], ['0.5 - wc / 2', 'wc / 2 - 0.5'], ['3 - h / 2', 'h / 2 - 3'], 'dark'), both((s, i) => upright(`neus-${i + 1}`, [range(9).map((k) => ((k / 8 - 0.5) * Math.PI)).map((a) => [`${s > 0 ? `L - ${E} - wc / 2 + ` : `${E} + wc / 2 - `}${Math.cos(a).toFixed(4)} * wc / 2`, `${s} * ${Math.sin(a).toFixed(4)} * wc / 2`])], '-h / 2', 'h', 'zinc')), both((s, i) => box(`coulisserand-${i + 1}`, [`${E} + wc / 2`, `L - ${E} - wc / 2`], ['-wc / 2 - 0.5', 'wc / 2 + 0.5'], s > 0 ? ['h / 2 - 22', 'h / 2'] : ['-h / 2', '22 - h / 2'], 'zinc'))),
], {
  parameters: [many('nc', 'n_c', 'Aantal coulissen', 'Number of baffles'), length('wc', 'w_c', 'Dikte coulisse', 'Thickness of a baffle')],
  formulas: [{ parameter: 'nc', expression: 'max(2, round(b / 200))' }, { parameter: 'wc', expression: 'min(0.42 * b / nc, 0.6 * L)' }],
  types: [[300, 200, 900], [400, 300, 900], [500, 300, 900], [600, 300, 900], [600, 400, 900], [600, 600, 900], [800, 400, 900], [800, 600, 1200], [1000, 400, 1200], [1000, 500, 1200], [1000, 600, 1200], [1200, 600, 1200], [1200, 800, 1500], [1600, 800, 1500], [1600, 1000, 1500], [2000, 1000, 1500]].map(([b, h, L]) => type(`Geluiddemper ${b} x ${h}, lengte ${L}`, `Silencer ${b} x ${h}, length ${L}`, { b, h, L }, [`${b}x${h}`, 'coulissendemper', 'geluidsdemper'], `${b}x${h}-${L}`)), preview: '600x400',
  text: ['Rechthoekig kanaalstuk met coulissen van steenwol, een geïsoleerde mantel en flenzen.', 'Rectangular duct section with baffles of mineral wool, an insulated casing and flanges.'],
  note: [RANGE, OWN, ['Het aantal coulissen volgt uit de breedte.', 'The number of baffles follows from the width.']],
});

const BLACKED = { rand: [0.05, 0.05, 0.055, 0.4], schotel: [0.05, 0.05, 0.055, 0.4], schotelkegel: [0.05, 0.05, 0.055, 0.4] };
const extract = better('57-luchtbehandeling', 'afzuigventiel', 350, [
  // The ring with its rounded front, a foam seal behind it and the sleeve with two clamps in the duct.
  post('rand', [[0, 'd2 / 2'], [0, 'd / 2 - t'], [14, 'd / 2 - t'], [14, 'd / 2 - 7'], [12, 'd / 2 - 7'], [-1, 'd / 2 - 4'], [-5, 'd / 2 + 1'], [-5, 'd2 / 2 - 6'], [-4, 'd2 / 2 - 2'], [-2, 'd2 / 2']], 'white'), post('schuimring', [[0, 'd / 2 + 1'], [0, 'd2 / 2 - 3'], [3, 'd2 / 2 - 3'], [3, 'd / 2 + 1']], 'dark'), post('bus', [[0, 'd / 2 - t'], [0, 'd / 2'], [50, 'd / 2'], [50, 'd / 2 - t']], 'white'), post('busrubber', [[36, 'd / 2 - 0.2'], [36, 'd / 2 + 2'], [42, 'd / 2 + 0.5'], [42, 'd / 2 - 0.2']], 'rubber'),
  // The dish sits on a spindle that is screwed through a bridge; turning it sets the opening.
  post('schotel', [['-5 - o', 0], ['-5 - o', 'd / 2 - 9'], ['-4 - o', 'd / 2 - 5.5'], ['-2 - o', 'd / 2 - 5'], ['1 - o', 'd / 2 - 12'], ['15 - o', '0.16 * d'], ['17 - o', 0]], 'white'), post('schotelkegel', [['-6.5 - o', 0], ['-5 - o', '0.2 * d'], ['-4 - o', '0.2 * d'], ['-4 - o', 0]], 'white'), can('spindel', '10 - o', 40, 7, 'chrome'), set('schroefdraad', { countZ: 8, stepZ: 2, dz: 24 }, post('draadgang', [[0, 3], [0.8, 4.4], [1.6, 3]], 'chrome')),
  rods('brug', range(3).map((k) => ((k * 120 + 90) * Math.PI) / 180).map((a) => [[0, 0, 20], [`${Math.cos(a).toFixed(4)} * (d / 2 - 1)`, `${Math.sin(a).toFixed(4)} * (d / 2 - 1)`, 20]]), 5, 'white', 6), can('brugnaaf', 14, 25, 18, 'white'), rods('borgmoer', [[[0, 0, 25], [0, 0, 30]]], 14, 'chrome', 6),
], {
  types: [[80, 118], [150, 190], [200, 245]].map(([d, d2]) => type(`Afzuigventiel Ø${d}`, `Extract valve Ø${d}`, { d, d2 }, [`Ø${d}`, `ventiel ${d}`], `d${d}`)).concat([[100, 140], [125, 165], [160, 200]].map(([d, d2]) => ({ ...type(`Afzuigventiel Ø${d}, zwart`, `Extract valve Ø${d}, black`, { d, d2 }, [`Ø${d}`, `ventiel ${d}`, 'zwart'], `d${d}-zwart`), colours: BLACKED }))),
  text: ['Rond ventiel met een verstelbare schotel op een spindel, voor toilet, keuken en badkamer.', 'Round valve with an adjustable dish on a spindle, for toilet, kitchen and bathroom.'],
  note: [OWN, ['De maten 100 en 160 houden dezelfde rand aan en zijn een aanname.', 'Sizes 100 and 160 keep the same rim and are an assumption.'], ['De voorkant van het plafond of de wand ligt op z = 0.', 'The face of the ceiling or the wall is at z = 0.']],
});
ENGLISH['Diameter 125 met een rand van 20 mm'] = 'Diameter 125 with a rim of 20 mm';

const INLINE = [[100, 240, 225], [125, 240, 225], [150, 300, 260], [160, 300, 260], [315, 489, 445], [355, 560, 500], [400, 620, 560]];
const inline = better('57-luchtbehandeling', 'buisventilator', 350, [
  turned('huis', (() => { const out = [[-0.5, 'd / 2'], [-0.3, 'd / 2'], [-0.22, '0.36 * c'], [-0.15, '0.455 * c'], [-0.08, '0.49 * c'], [-0.03, 'c / 2'], [0.03, 'c / 2'], [0.08, '0.49 * c'], [0.15, '0.455 * c'], [0.22, '0.36 * c'], [0.3, 'd / 2'], [0.5, 'd / 2']]; return [...out.map(([x, r]) => [`${x} * l`, r]), ...out.toReversed().map(([x, r]) => [`${x} * l`, `${r} - 1.5`])]; })(), 'white'),
  // The band that holds both halves together, with its two catches.
  turned('klemband', [['-0.03 * l - 3', 'c / 2 - 0.5'], ['-0.03 * l - 3', 'c / 2 + 3'], [0, 'c / 2 + 6'], ['0.03 * l + 3', 'c / 2 + 3'], ['0.03 * l + 3', 'c / 2 - 0.5']], 'chrome'), both((s, i) => [box(`klemslot-${i + 1}`, [-13, 13], s > 0 ? ['c / 2 + 3', 'c / 2 + 15'] : ['-c / 2 - 15', '-c / 2 - 3'], [-28, 28], 'chrome'), rods(`klembout-${i + 1}`, [[[0, `${s} * (c / 2 + 10)`, -42], [0, `${s} * (c / 2 + 10)`, 42]]], 7, 'steel', 8)]),
  both((s, i) => set(`mond-${i + 1}`, { swing: s > 0 ? 0 : 180, dx: `${s} * l / 2` }, spigot(i + 1, 'd', 'min(40, 0.18 * l)'))),
  // Guide vanes, and the hub of the wheel with its blades behind them.
  turned('motorkern', [['-0.24 * l', 0], ['-0.24 * l', '0.2 * d'], ['0.2 * l', '0.24 * d'], ['0.3 * l', '0.2 * d'], ['0.36 * l', '0.1 * d'], ['0.37 * l', 0]], 'dark'), rods('leidschoep', range(8).map((k) => (k * Math.PI) / 4).map((a) => [['0.27 * l', `${Math.cos(a).toFixed(4)} * 0.18 * d`, `${Math.sin(a).toFixed(4)} * 0.18 * d`], ['0.27 * l', `${Math.cos(a).toFixed(4)} * (d / 2 - 1)`, `${Math.sin(a).toFixed(4)} * (d / 2 - 1)`]]), '0.028 * d', 'pale', 6),
  turned('waaierschijf', [['-0.02 * l', '0.2 * d'], ['-0.02 * l', '0.42 * c'], [0, '0.42 * c'], [0, '0.2 * d']], 'grey'),
  soft('aansluitdoos', 104, [42, -42], ['c / 2 + 2', 'c / 2 + 44'], 'black', { n: 16, e: 4 }), box('doosvoet', [-40, 40], [-32, 32], ['c / 2 - 12', 'c / 2 + 3'], 'black'), rods('doosschroef', CORNERS.map(([p, q]) => [[42 * p, 32 * q, 'c / 2 + 43'], [42 * p, 32 * q, 'c / 2 + 45']]), 8, 'chrome', 8), rods('wartel', [[[-68, 0, 'c / 2 + 22'], [-50, 0, 'c / 2 + 22']]], 20, 'dark', 8), rods('snoer', [[[-130, 0, 'c / 2 + 22'], [-66, 0, 'c / 2 + 22']]], 9, 'black', 8),
  facing('luchtpijl', [[[52, 24], [84, 24], [84, 17], [102, 28], [84, 39], [84, 32], [52, 32]].map(([x, z]) => [`${x - 77}`, `${z} - 0.02 * c`])], '-c / 2 - 16.5', 2, 'dark'),
  when('voetkeuze', 'vt', box('voetplaat', ['-0.24 * l', '0.24 * l'], ['-0.3 * c', '0.3 * c'], ['-c / 2 - 32', '-c / 2 - 28'], 'zinc'), both((s, i) => sideways(`voetsteun-${i + 1}`, [[['-0.24 * c', '-c / 2 - 28'], ['0.24 * c', '-c / 2 - 28'], ['0.16 * c', '-0.44 * c'], [0, '-0.485 * c'], ['-0.16 * c', '-0.44 * c']]], s > 0 ? '0.1 * l' : '-0.1 * l - 3', 3, 'zinc'))),
], {
  parameters: [yes('vt', 'v_t', 'Montagevoet tonen', 'Show the mounting foot')],
  types: INLINE.map(([d, c, l]) => type(`Buisventilator Ø${d}`, `In-line fan Ø${d}`, { d, c, l }, [`Ø${d}`, 'inline ventilator', 'kanaalventilator rond'], `d${d}`)),
  note: [OWN, ['Van de maten 200, 250 en 300 zijn de buitenmaten overgenomen; de andere zijn een eigen voorbeeld.', 'The outer sizes of 200, 250 and 300 are taken over; the others are our own example.']],
});

// --- Fire safety -------------------------------------------------------------------------------------
/** A curved strip on a cylinder of radius r, seen from the front between two angles in degrees. */
const label = (id, r, [a0, a1], z0, l, material, t = 0.6) => { const at = (rr) => range(9).map((k) => ((a0 + ((a1 - a0) * k) / 8 - 90) * Math.PI) / 180).map((a) => [`${Math.cos(a).toFixed(4)} * (${rr})`, `${Math.sin(a).toFixed(4)} * (${rr})`]); return upright(id, [[...at(`${r} + ${t}`), ...at(`${r} - 1`).reverse()]], z0, l, material); };
const EXTINGUISHERS = [['Poederblusser 1 kg', 'Powder extinguisher 1 kg', 85, 250, 0], ['Poederblusser 2 kg', 'Powder extinguisher 2 kg', 110, 310, 0], ['Poederblusser 6 kg', 'Powder extinguisher 6 kg', 160, 480, 0], ['Poederblusser 9 kg', 'Powder extinguisher 9 kg', 180, 570, 0], ['Poederblusser 12 kg', 'Powder extinguisher 12 kg', 190, 620, 0], ['Schuimblusser 6 l', 'Foam extinguisher 6 l', 160, 520, 0], ['Schuimblusser 9 l', 'Foam extinguisher 9 l', 180, 600, 0], ['Vetblusser 6 l', 'Wet chemical extinguisher 6 l', 160, 540, 0], ['CO2-blusser 2 kg', 'CO2 extinguisher 2 kg', 115, 480, 1], ['CO2-blusser 5 kg', 'CO2 extinguisher 5 kg', 150, 640, 1]];
const extinguisher = better('65-beveiliging', 'brandblusser', 350, [
  post('fles', [[4, 0], [4, 'd / 2 - 14'], [8, 'd / 2 - 5'], [16, 'd / 2'], ['h - 0.5 * d', 'd / 2'], ['h - 0.36 * d', '0.475 * d'], ['h - 0.25 * d', '0.41 * d'], ['h - 0.16 * d', '0.31 * d'], ['h - 0.1 * d', '0.2 * d'], ['h - 0.06 * d', '0.16 * d'], ['h - 0.06 * d', 0]], 'red'), post('voetring', [[0, 'd / 2 - 5'], [0, 'd / 2 - 1'], [22, 'd / 2 + 1'], [22, 'd / 2 - 1.5'], [4, 'd / 2 - 5']], 'black'),
  // The label: a white field with a band and lines for the instructions.
  label('etiket', 'd / 2', [-62, 62], '0.24 * h', '0.42 * h', 'white', 1), label('etiketband', 'd / 2', [-62, 62], '0.57 * h', '0.05 * h', 'yellow', 1.5), range(4).map((k) => label(`etiketregel-${k + 1}`, 'd / 2', [-46, [40, 30, 36, 12][k]], `${0.3 + k * 0.035} * h`, '0.01 * h', 'dark', 1.5)), range(3).map((k) => label(`brandklasse-${k + 1}`, 'd / 2', [-48 + 34 * k, -24 + 34 * k], '0.46 * h', '0.075 * h', ['green', 'red', 'blue'][k], 1.5)),
  // The valve with its carrying handle, squeeze lever and pin.
  post('kraag', [['h - 0.08 * d', 0], ['h - 0.08 * d', 19], ['h - 0.02 * d', 19], ['h - 0.02 * d', 0]], 'chrome'), can('afsluiter', 'h - 0.02 * d', 'h + 14', 28, 'chrome'), box('klephuis', [-20, 17], [-13, 13], ['h + 2', 'h + 22'], 'chrome'),
  facing('draaggreep', [[[-6, 'h + 9'], ['0.3 * d', 'h + 6'], ['0.5 * d', 'h - 4'], ['0.52 * d', 'h + 1'], ['0.32 * d', 'h + 13'], [-6, 'h + 17']]], -9, 18, 'black'), facing('knijpgreep', [[[-16, 'h + 22'], [12, 'h + 22'], ['0.34 * d', 'h + 34'], ['0.55 * d', 'h + 38'], ['0.55 * d', 'h + 43'], ['0.3 * d', 'h + 40'], [6, 'h + 30'], [-16, 'h + 30']]], -9, 18, 'black'),
  rods('borgpen', [[[6, -24, 'h + 25'], [6, 15, 'h + 25']]], 4, 'chrome', 8), knob('borgring', range(10).map((i) => (i * Math.PI) / 5).map((a) => [`${(-28 + 1.6 * Math.sin(a)).toFixed(3)}`, `${(11 + 1.6 * Math.cos(a)).toFixed(3)}`]), 'yellow', { dx: 6, dz: 'h + 25' }),
  unless('meter', 'co', knob('manometer', [[-25, 0], [-25, 12], [-24, 14], [-13, 14], [-13, 0]], 'chrome', { dx: -4, dz: 'h + 10' }), knob('wijzerplaat', [[-25.6, 0], [-25.6, 11], [-25, 11], [-25, 0]], 'white', { dx: -4, dz: 'h + 10' }), facing('groenveld', [[[-10, 'h + 13'], [-7, 'h + 11'], [-1, 'h + 11'], [2, 'h + 13'], [0, 'h + 18'], [-4, 'h + 19.5'], [-8, 'h + 18']]], -26, 0.5, 'green'), rods('wijzer', [[[-4, -26.4, 'h + 7'], [-4, -26.4, 'h + 17']]], 1.4, 'black', 4)),
  // The hose hangs beside the cylinder, with a nozzle or, for CO2, a horn.
  bar('slang', [[-12, 'h + 10'], ['-d / 2 - 14', 'h + 10'], ['-d / 2 - 14', '0.34 * h + 60']], 15, 'black', { r: 'min(38, 0.24 * d)' }), rods('slangkoppeling', [[[-32, 0, 'h + 10'], [-18, 0, 'h + 10']]], 21, 'chrome', 6), box('slangklem', ['-d / 2 - 25', '-d / 2 + 2'], [-11, 11], ['0.72 * h + 4', '0.72 * h + 16'], 'black'),
  unless('spuitstuk', 'co', post('spuitmond', [['0.34 * h - 12', 4], ['0.34 * h - 12', 7], ['0.34 * h + 10', 9], ['0.34 * h + 30', 11], ['0.34 * h + 66', 11], ['0.34 * h + 66', 4]], 'black', { dx: '-d / 2 - 14' })), when('sneeuwkoker', 'co', post('koker', [['0.1 * h', 27], ['0.1 * h', 30], ['0.34 * h + 30', 15], ['0.34 * h + 66', 13], ['0.34 * h + 66', 5], ['0.34 * h + 30', 9]], 'black', { dx: '-d / 2 - 31' })),
  when('ophangbeugel', 'bg', box('wandplaat', [-22, 22], ['d / 2 + 6', 'd / 2 + 9'], ['0.42 * h', 'h - 0.1 * d'], 'zinc'), box('beugelhaak', [-14, 14], ['0.1 * d', 'd / 2 + 8'], ['h - 0.055 * d', 'h - 0.055 * d + 4'], 'zinc'), post('band', [['0.72 * h + 2', 'd / 2 - 0.5'], ['0.72 * h + 2', 'd / 2 + 1.6'], ['0.72 * h + 18', 'd / 2 + 1.6'], ['0.72 * h + 18', 'd / 2 - 0.5']], 'black'), box('bandsteun', [-16, 16], ['d / 2', 'd / 2 + 7'], ['0.72 * h', '0.72 * h + 20'], 'zinc')),
], {
  parameters: [flag('co', 'CO2, met sneeuwkoker', 'CO2, with a horn'), yes('bg', 'b_g', 'Wandbeugel tonen', 'Show the wall bracket')], values: () => ({ co: false }),
  types: EXTINGUISHERS.map(([nl, en, d, h, co]) => type(nl, en, { d, h, co: !!co }, [nl.split(' ').slice(1).join(' '), 'blusser', 'blustoestel'], nl.toLowerCase().replace(/[^a-z0-9]+/g, '-'))),
  text: ['Draagbaar blustoestel met een slang, een drukmeter, een borgpen en een wandbeugel.', 'Portable extinguisher with a hose, a pressure gauge, a safety pin and a wall bracket.'],
  note: [OWN, ['De hoogte is die van de fles; de greep steekt daarboven uit.', 'The height is that of the cylinder; the handle stands above it.'], ['De maten bij een inhoud zijn een gangbaar voorbeeld.', 'The sizes for a content are a common example.']],
});
ENGLISH['De diameter en de hoogte'] = 'The diameter and the height';

const DARKED = (...parts) => Object.fromEntries(parts.map((p) => [p, [0.07, 0.07, 0.075, 0.4]]));
const about = (n, f) => range(n).map((k) => (k * 2 * Math.PI) / n).map((a) => f(Math.cos(a).toFixed(4), Math.sin(a).toFixed(4), a));
const smoke = better('65-beveiliging', 'rookmelder', 350, [
  post('voet', [['-0.3 * h', 0], ['-0.3 * h', '0.46 * d'], ['-0.24 * h', '0.49 * d'], ['-0.16 * h', 'd / 2'], [0, 'd / 2'], [0, 0]], 'white'), post('groef', [['-0.34 * h', 0], ['-0.34 * h', '0.43 * d'], ['-0.3 * h', '0.43 * d'], ['-0.3 * h', 0]], 'dark'), post('melder', [['-0.62 * h', 0], ['-0.62 * h', '0.36 * d'], ['-0.56 * h', '0.415 * d'], ['-0.42 * h', '0.445 * d'], ['-0.34 * h', '0.45 * d'], ['-0.34 * h', 0]], 'white'),
  // The openings for the smoke: a ring of posts with fine mesh behind it, below a rounded cap.
  post('gaas', [['-0.82 * h', 0], ['-0.82 * h', '0.28 * d'], ['-0.62 * h', '0.31 * d'], ['-0.62 * h', 0]], 'black'), rods('spijl', about(16, (x, y) => [[`${x} * 0.345 * d`, `${y} * 0.345 * d`, '-0.63 * h'], [`${x} * 0.295 * d`, `${y} * 0.295 * d`, '-0.83 * h']]), '0.035 * d', 'white', 6), post('kap', [['-h', 0], ['-0.99 * h', '0.12 * d'], ['-0.95 * h', '0.22 * d'], ['-0.88 * h', '0.29 * d'], ['-0.82 * h', '0.315 * d'], ['-0.8 * h', '0.3 * d'], ['-0.8 * h', 0]], 'white'),
  both((s, i) => can(`lampje-${i + 1}`, '-0.6 * h', '-0.45 * h', 5, 'red', { dx: `${s} * 0.41 * d` })), post('testknop', [['-h - 0.05', 0], ['-h - 0.05', '0.05 * d'], ['-0.98 * h', '0.06 * d'], ['-0.98 * h', 0]], 'pale'),
  // What lies against the ceiling: the screw holes and the terminals of the base.
  rods('schroefgat', both((s) => [[`${s} * 0.3 * d`, 0, -1], [`${s} * 0.3 * d`, 0, 0.02]]), 7, 'dark', 8),
], {
  types: [[80, 40, 'compact', 'compact'], [100, 50, '', ''], [106, 48, '', ''], [110, 55, '', ''], [120, 38, 'woning', 'home'], [120, 52, 'gekoppeld', 'linked']].map(([d, h, nl, en]) => type(`Rookmelder Ø${d} x ${h}${nl && `, ${nl}`}`, `Smoke detector Ø${d} x ${h}${en && `, ${en}`}`, { d, h }, [`Ø${d}`, 'brandmelder', 'optische melder'], `d${d}-${h}`)).concat([{ ...type('Rookmelder Ø100 x 45, zwart', 'Smoke detector Ø100 x 45, black', { d: 100, h: 45 }, ['Ø100', 'zwart', 'brandmelder'], 'd100-zwart'), colours: DARKED('voet', 'melder', 'kap', 'spijl') }]),
  text: ['Ronde rookmelder tegen het plafond, met openingen rondom en een lampje.', 'Round smoke detector on the ceiling, with openings all round and a light.'],
  note: [OWN, ['Het plafond ligt op z = 0.', 'The ceiling is at z = 0.']],
});
const heat = better('65-beveiliging', 'thermische-melder', 350, [
  post('voet', [['-0.26 * h', 0], ['-0.26 * h', '0.46 * d'], ['-0.2 * h', '0.49 * d'], ['-0.13 * h', 'd / 2'], [0, 'd / 2'], [0, 0]], 'white'), post('groef', [['-0.29 * h', 0], ['-0.29 * h', '0.43 * d'], ['-0.26 * h', '0.43 * d'], ['-0.26 * h', 0]], 'dark'), post('huis', [['-0.55 * h', 0], ['-0.55 * h', '0.27 * d'], ['-0.5 * h', '0.34 * d'], ['-0.4 * h', '0.415 * d'], ['-0.29 * h', '0.45 * d'], ['-0.29 * h', 0]], 'white'),
  // The sensor hangs free in the air behind a cage.
  rods('spijl', about(8, (x, y) => [[`${x} * 0.235 * d`, `${y} * 0.235 * d`, '-0.54 * h'], [`${x} * 0.19 * d`, `${y} * 0.19 * d`, '-0.9 * h']]), '0.03 * d', 'white', 6), post('kooiring', [['-0.76 * h', '0.19 * d'], ['-0.76 * h', '0.225 * d'], ['-0.71 * h', '0.23 * d'], ['-0.71 * h', '0.195 * d']], 'white'), post('kop', [['-h', 0], ['-0.98 * h', '0.1 * d'], ['-0.94 * h', '0.17 * d'], ['-0.89 * h', '0.205 * d'], ['-0.87 * h', '0.19 * d'], ['-0.87 * h', 0]], 'white'), can('voelerdraad', '-0.68 * h', '-0.55 * h', 3, 'chrome'), post('voeler', [['-0.79 * h', 0], ['-0.77 * h', '0.028 * d'], ['-0.73 * h', '0.04 * d'], ['-0.69 * h', '0.028 * d'], ['-0.67 * h', 0]], 'orange'),
  both((s, i) => can(`lampje-${i + 1}`, '-0.53 * h', '-0.42 * h', 5, 'red', { dx: `${s} * 0.37 * d` })), rods('schroefgat', both((s) => [[`${s} * 0.3 * d`, 0, -1], [`${s} * 0.3 * d`, 0, 0.02]]), 7, 'dark', 8),
], {
  types: [[80, 45], [100, 48], [106, 50], [110, 60]].map(([d, h]) => type(`Thermische melder ${d} x ${h}`, `Heat detector ${d} x ${h}`, { d, h }, [`${d}x${h}`, 'hittemelder', 'temperatuurmelder', 'brandmelder'], `d${d}`)).concat([{ ...type('Thermische melder 116 x 51, zwart', 'Heat detector 116 x 51, black', { d: 116, h: 51 }, ['116x51', 'zwart', 'hittemelder'], 'd116-zwart'), colours: DARKED('voet', 'huis', 'kop', 'spijl', 'kooiring') }]),
  text: ['Melder aan het plafond die op een te hoge temperatuur reageert, met een voeler in een open kooi.', 'Ceiling detector that reacts to too high a temperature, with a sensor in an open cage.'],
  note: [OWN, ['Van de maat 116 x 51 zijn de buitenmaten overgenomen.', 'The outer sizes of 116 x 51 are taken over.']],
});

/** The outline of a rounded square of w x h, its middle at (x, z), as a loop in x and z. */
const pane = (w, h, r, x = 0, z = 0) => rounded(w, h, r).map(([u, v]) => [`${u} + ${x}`, `${v} + ${z}`]);
/** A plate with rounded corners on the wall, its middle at (x, z). */
const tile = (id, w, h, r, y0, t, material, x = 0, z = 0) => facing(id, [rounded(w, h, r).map(([u, v]) => [`${u} + ${x}`, `${v} + ${z}`])], y0, t, material);
const CALL = { groen: [[0.05, 0.42, 0.2, 0.45], 'deurontgrendeling', 'green, door release'], blauw: [[0.06, 0.2, 0.6, 0.45], 'algemeen alarm', 'blue, general alarm'], geel: [[0.95, 0.72, 0.05, 0.45], 'blusinstallatie', 'yellow, extinguishing system'] };
const zc = 'zo + h / 2';
const callPoint = better('65-beveiliging', 'handbrandmelder', 350, [
  tile('huis', 'b', 'h', 8, '-0.62 * l', '0.62 * l', 'red', 0, zc), tile('naad', 'b - 4', 'h - 4', 7, '-0.66 * l', '0.05 * l', 'black', 0, zc), tile('front', 'b', 'h', 8, '-0.94 * l', '0.28 * l', 'red', 0, zc), tile('frontrand', 'b - 5', 'h - 5', 7, '-l + 0.4', '0.07 * l', 'red', 0, zc),
  tile('venster', '0.62 * b', '0.52 * h', 4, '-l - 0.6', 3, 'white', 0, `${zc} - 0.04 * h`),
  // The sign on the element: press here, between two arrows.
  knob('drukpunt', [['-l - 1.6', 0], ['-l - 1.6', '0.06 * b'], ['-l - 0.6', '0.065 * b'], ['-l - 0.6', 0]], 'black', { dz: `${zc} - 0.04 * h` }), both((s, i) => facing(`pijl-${i + 1}`, [[[0.1, 0], [0.18, -0.06], [0.18, -0.022], [0.27, -0.022], [0.27, 0.022], [0.18, 0.022], [0.18, 0.06]].map(([x, z]) => [`${s * x} * b`, `${zc} - 0.04 * h + ${z} * h`])], '-l - 1.4', 1, 'black')),
  // A house with a flame, above the window.
  facing('vlam', [[[-0.03, -0.045], [0.03, -0.045], [0.05, -0.01], [0.03, 0.03], [0.015, 0.005], [0, 0.06], [-0.03, 0.02], [-0.05, -0.01]].map(([x, z]) => [`${x} * b`, `${zc} + 0.33 * h + ${z} * h`])], '-l - 0.4', 1, 'white'),
  knob('sleutelgat', [['-l - 0.4', 0], ['-l - 0.4', 4], ['-l + 1', 4], ['-l + 1', 0]], 'black', { dz: 'zo + 0.09 * h' }), knob('lampje', [['-l - 1.2', 0], ['-l - 0.6', 1.6], ['-l + 1', 2.2], ['-l + 1', 0]], 'lit', { dx: '0.38 * b', dz: 'zo + 0.9 * h' }), can('wartel', 'zo + h', 'zo + h + 9', 20, 'black', { dy: '-0.32 * l' }), can('buis', 'zo + h + 9', 'zo + h + 40', 16, 'pale', { dy: '-0.32 * l' }),
  when('beschermkap', 'kl', facing('kap', [pane('b + 8', 'h + 2', 6, 0, zc), pane('0.78 * b', '0.72 * h', 4, 0, `${zc} - 0.02 * h`)], '-l - 12', 2.5, 'pale'), box('kapgreep', ['-0.16 * b', '0.16 * b'], ['-l - 17', '-l - 11'], ['zo + 1', 'zo + 5'], 'pale'), both((s, i) => box(`kapzijde-${i + 1}`, s > 0 ? ['b / 2 + 2', 'b / 2 + 4'] : ['-b / 2 - 4', '-b / 2 - 2'], ['-l - 9.6', '-0.6 * l'], ['zo + 2', 'zo + h - 2'], 'pale')), rods('scharnier', [[['-0.3 * b', '-l - 8', 'zo + h + 2'], ['0.3 * b', '-l - 8', 'zo + h + 2']]], 5, 'dark', 8)),
], {
  parameters: [no('kl', 'k_l', 'Met beschermkap', 'With a protective cover')],
  types: [type('Handbrandmelder 88 x 88 x 30, inbouw', 'Manual call point 88 x 88 x 30, flush', { b: 88, h: 88, l: 30 }, ['88x88x30', 'HBM', 'brandmelder', 'inbouw'], '88x88x30'), type('Handbrandmelder 93 x 98 x 57', 'Manual call point 93 x 98 x 57', { b: 93, h: 98, l: 57 }, ['93x98x57', 'HBM', 'brandmelder'], '93x98x57'), type('Handbrandmelder 125 x 125 x 55, buiten', 'Manual call point 125 x 125 x 55, outdoors', { b: 125, h: 125, l: 55 }, ['125x125x55', 'HBM', 'waterdicht'], '125x125x55'), type('Handbrandmelder 98 x 98 x 48, met beschermkap', 'Manual call point 98 x 98 x 48, with cover', { b: 98, h: 98, l: 48, kl: true }, ['98x98x48', 'HBM', 'klapkap'], '98x98x48-kap'),
    ...Object.entries(CALL).map(([colour, [rgb, nl, en]]) => ({ ...type(`Handmelder 98 x 98 x 48, ${colour}, ${nl}`, `Manual call point 98 x 98 x 48, ${en}`, { b: 98, h: 98, l: 48 }, ['98x98x48', colour, nl], `98x98x48-${colour}`), colours: { huis: rgb, front: rgb, frontrand: rgb } }))],
  text: ['Melder aan de wand; indrukken van het venster geeft brandalarm.', 'Wall-mounted point; pressing its window gives the fire alarm.'],
  note: [OWN, ['Het heldere venster van de beschermkap is open getekend.', 'The clear window of the protective cover is drawn open.']],
});

const bell = better('65-beveiliging', 'brandbel', 350, [
  soft('huis', '0.62 * d', [0, '-0.46 * l'], ['zo - 0.34 * d', 'zo + 0.32 * d'], 'red', { n: 12, e: 4 }), box('huisnaad', ['-0.312 * d', '0.312 * d'], ['-0.2 * l', '-0.17 * l'], ['zo - 0.33 * d', 'zo + 0.31 * d'], 'dark'),
  // The gong is a dish of steel with a rolled edge; the striker hits it from the inside.
  knob('bel', [['-l', 0], ['-l', '0.12 * d'], ['-0.985 * l', '0.24 * d'], ['-0.93 * l', '0.36 * d'], ['-0.82 * l', '0.45 * d'], ['-0.68 * l', '0.485 * d'], ['-0.56 * l', '0.49 * d'], ['-0.54 * l', 'd / 2'], ['-0.5 * l', 'd / 2'], ['-0.49 * l', '0.485 * d'], ['-0.52 * l', '0.472 * d'], ['-0.66 * l', '0.468 * d'], ['-0.79 * l', '0.435 * d'], ['-0.9 * l', '0.345 * d'], ['-0.95 * l', '0.23 * d'], ['-0.96 * l', 0]], 'red', { dz: 'zo' }),
  knob('ring', [['-l - 1.5', '0.075 * d'], ['-l - 1.5', '0.115 * d'], ['-l + 1', '0.12 * d'], ['-l + 1', '0.07 * d']], 'chrome', { dz: 'zo' }), set('boutplaats', { swing: 180, dy: '-l', dz: 'zo' }, node('bout', 'turn', { section: [[0, 0], [0, 8], [5, 8], [6, 7], [6, 0]], dx: 0, dy: 0, dz: 0, sides: 6 }, { material: 'chrome', axis: 'y' })), knob('boutas', [['-l - 10', 0], ['-l - 9', 4], ['-0.4 * l', 4], ['-0.4 * l', 0]], 'chrome', { dz: 'zo' }),
  knob('klepel', [['-0.74 * l', 0], ['-0.74 * l', 7], ['-0.6 * l', 7], ['-0.6 * l', 0]], 'chrome', { dx: '0.36 * d', dz: 'zo - 0.18 * d' }), rods('klepelstang', [[['0.1 * d', '-0.62 * l', 'zo'], ['0.36 * d', '-0.66 * l', 'zo - 0.18 * d']]], 4, 'steel', 6),
  can('wartel', 'zo - 0.34 * d - 14', 'zo - 0.34 * d + 2', 22, 'black', { dy: '-0.22 * l' }), can('kabel', 'zo - 0.34 * d - 60', 'zo - 0.34 * d - 12', 8, 'red', { dy: '-0.22 * l' }), both((s, i) => box(`bevestigingsoor-${i + 1}`, s > 0 ? ['0.3 * d', '0.38 * d'] : ['-0.38 * d', '-0.3 * d'], [-4, 0], ['zo - 14', 'zo + 14'], 'red')), both((s, i) => knob(`schroef-${i + 1}`, [[-7, 0], [-7, 3], [-4, 5], [-4, 0]], 'chrome', { dx: `${s} * 0.35 * d`, dz: 'zo' })),
], {
  types: [[100, 60], [125, 70], [300, 110]].map(([d, l]) => type(`Brandbel Ø${d}`, `Fire bell Ø${d}`, { d, l }, [`Ø${d}`, 'alarmbel', 'schel', 'ontruimingsalarm'], `d${d}`)).concat([[150, 79], [200, 85]].map(([d, l]) => ({ ...type(`Brandbel Ø${d}, verchroomd`, `Fire bell Ø${d}, chrome`, { d, l }, [`Ø${d}`, 'schoolbel', 'schel'], `d${d}-verchroomd`), colours: { bel: [0.83, 0.85, 0.87, 0.15], huis: [0.5, 0.52, 0.54, 0.5], bevestigingsoor: [0.5, 0.52, 0.54, 0.5] } }))),
  note: [OWN, ['De maat Ø150 is overgenomen.', 'Size Ø150 is taken over.']],
});

const BEACONS = { oranje: [[0.95, 0.45, 0.05, 0.25], 'amber'], blauw: [[0.08, 0.25, 0.75, 0.25], 'blue'], wit: [[0.92, 0.94, 0.95, 0.2], 'white'], groen: [[0.1, 0.6, 0.25, 0.25], 'green'] };
const zd = 'zo + d / 2';
const beacon = better('65-beveiliging', 'flitslicht', 350, [
  knob('voet', [[-30, 0], [-30, '0.46 * d'], [-28, '0.49 * d'], [-25, 'd / 2'], [0, 'd / 2'], [0, 0]], 'white', { dz: zd }), knob('voetnaad', [[-16, '0.4 * d'], [-16, 'd / 2 + 0.04'], [-14, 'd / 2 + 0.04'], [-14, '0.4 * d']], 'dark', { dz: zd }), knob('kraag', [[-36, 0], [-36, '0.42 * d'], [-30, '0.44 * d'], [-30, 0]], 'white', { dz: zd }),
  // The lens has rings that spread the light, with the flash tube showing in the middle.
  knob('lens', [[-73, 0], [-72, '0.12 * d'], ...range(5).flatMap((k) => [[-70 + 6.5 * k, `${(0.2 + 0.045 * k).toFixed(3)} * d`], [-67 + 6.5 * k, `${(0.245 + 0.038 * k).toFixed(3)} * d`]]), [-36, '0.405 * d'], [-36, 0]], 'red', { dz: zd }), knob('lenskop', [[-76, 0], [-75, '0.07 * d'], [-72, '0.09 * d'], [-72, 0]], 'red', { dz: zd }),
  rods('schroef', about(3, (x, y) => [[`${x} * 0.45 * d`, -31, `${zd} + ${y} * 0.45 * d`], [`${x} * 0.45 * d`, -28, `${zd} + ${y} * 0.45 * d`]]), 6, 'chrome', 8), can('wartel', 'zo + d - 2', 'zo + d + 10', 18, 'black', { dy: -14 }),
  when('sirene', 'si', knob('sirenehuis', [[-29, '0.44 * d'], [-29, '0.6 * d'], [-24, '0.64 * d'], [0, '0.64 * d'], [0, '0.44 * d']], 'white', { dz: zd }), rods('geluidsleuf', about(20, (x, y) => [[`${x} * 0.53 * d`, -29.4, `${zd} + ${y} * 0.53 * d`], [`${x} * 0.585 * d`, -29.4, `${zd} + ${y} * 0.585 * d`]]), 3, 'black', 4)),
], {
  parameters: [no('si', 's_i', 'Met sirene', 'With a sounder')],
  types: [type('Flitslicht Ø85', 'Beacon Ø85', { d: 85 }, ['Ø85', 'flitslamp'], 'd85'), type('Flitslicht Ø120', 'Beacon Ø120', { d: 120 }, ['Ø120', 'flitslamp'], 'd120'), type('Flitslicht Ø100, met sirene', 'Beacon Ø100, with sounder', { d: 100, si: true }, ['Ø100', 'sirene', 'akoestisch', 'slow whoop'], 'd100-sirene'), ...Object.entries(BEACONS).map(([nl, [rgb, en]]) => ({ ...type(`Flitslicht Ø100, ${nl}`, `Beacon Ø100, ${en}`, { d: 100 }, ['Ø100', nl, 'zwaailamp'], `d100-${nl}`), colours: { lens: rgb, lenskop: rgb } }))],
  text: ['Lamp die bij brandalarm flitst, met een geribde lens; er is een uitvoering met sirene.', 'Light that flashes in a fire alarm, with a ribbed lens; there is a version with a sounder.'],
  note: [OWN],
});

const motion = better('65-beveiliging', 'bewegingsmelder-wand', 350, [
  // A flat back on the wall and a front that bulges; the lens follows it.
  box('achterplaat', ['1.5 - b / 2', 'b / 2 - 1.5'], [-9, 0], ['zo + 2', 'zo + h - 2'], 'pale'),
  loft('huis', [[0, 0.78], [0.04, 0.9], [0.15, 0.97], [0.5, 1], [0.85, 0.96], [0.96, 0.86], [1, 0.72]].map(([z, k]) => ring(`zo + ${z} * h`, -8, `-8 - ${k} * (l - 8)`, `b * ${(0.9 + 0.1 * k).toFixed(3)}`, 14, 3.4)), 'white'),
  loft('lens', [[0.12, 0.9], [0.16, 1], [0.5, 1.03], [0.53, 0.95]].map(([z, k]) => ring(`zo + ${z} * h`, '-0.3 * l', `-8 - ${k} * (l - 8) - 0.8`, '0.8 * b', 8, 3)), 'pale'),
  // The fields of the lens as fine lines.
  range(3).map((k) => loft(`lenslijn-${k + 1}`, [0, 0.007].map((q) => ring(`zo + ${(0.23 + 0.09 * k + q).toFixed(4)} * h`, '-0.3 * l', '-l - 2', '0.82 * b', 8, 3)), 'grey')), range(5).map((k) => rods(`lensveld-${k + 1}`, [[[`${(k - 2) * 0.13} * b`, `-l - 0.6 + ${[0.084, 0.008, 0, 0.008, 0.084][k]} * (l - 8)`, 'zo + 0.17 * h'], [`${(k - 2) * 0.13} * b`, `-l - 1.6 + ${[0.084, 0.008, 0, 0.008, 0.084][k]} * (l - 8)`, 'zo + 0.49 * h']]], 0.9, 'grey', 4)),
  knob('lampje', [['-0.98 * l - 1.5', 0], ['-0.98 * l - 0.8', 2], ['-0.6 * l', 2.4], ['-0.6 * l', 0]], 'red', { dz: 'zo + 0.72 * h' }), box('klemlip', [-6, 6], ['-0.5 * l', '-0.3 * l'], ['zo', 'zo + 0.06 * h'], 'pale'),
  when('kogelbeugel', 'kb', box('beugelplaat', [-17, 17], [12, 15], ['zo + 0.3 * h', 'zo + 0.75 * h'], 'white'), knob('beugelarm', [[-1, 0], [-1, 9], [5, 9], [7, 6], [12, 6], [12, 0]], 'white', { dz: 'zo + 0.52 * h' })),
], {
  parameters: [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('l', 'l', 'Diepte', 'Depth'), no('kb', 'k_b', 'Met draaibare beugel', 'With a swivel bracket')], values: () => ({ b: 62, h: 110, l: 48 }),
  types: [[50, 86, 38, 'compact', 'compact'], [58, 100, 45, 'huisdierbestendig', 'pet immune'], [70, 135, 55, 'groot bereik', 'long range'], [80, 180, 75, 'buiten', 'outdoors']].map(([b, h, l, nl, en]) => type(`Bewegingsmelder ${b} x ${h} x ${l}, ${nl}`, `Motion sensor ${b} x ${h} x ${l}, ${en}`, { b, h, l }, [`${b}x${h}x${l}`, 'PIR', 'inbraakmelder', nl], `${b}x${h}x${l}`)).concat([type('Bewegingsmelder wand, met draaibare beugel', 'Motion sensor wall, with swivel bracket', { b: 62, h: 110, l: 48, kb: true }, ['PIR', 'inbraakmelder', 'beugel'], 'std-beugel')]),
  text: ['Melder aan de wand die beweging ziet door een gewelfde lens.', 'Wall sensor that sees movement through a curved lens.'],
  note: [OWN],
});

// --- Light ----------------------------------------------------------------------------------------------
const emergency = better('63-verlichting', 'noodverlichting', 350, [
  tile('achterhuis', 'b', 'h', 10, '-0.3 * l', '0.3 * l', 'white', 0, zc), tile('huis', 'b - 3', 'h - 3', 9, '-0.36 * l', '0.07 * l', 'dark', 0, zc), tile('huisrand', 'b', 'h', 10, '-0.46 * l', '0.1 * l', 'white', 0, zc),
  // The opal cover narrows to the front in steps.
  [['lichtkap-1', 12, 0.46, 0.24], ['lichtkap-2', 18, 0.7, 0.16], ['lichtkap-3', 26, 0.86, 0.14]].map(([id, w, y, t]) => tile(id, `b - ${w}`, `h - ${w}`, 9, `-${(y + t).toFixed(2)} * l`, `${t} * l`, 'lit', 0, zc)),
  range(3).map((k) => box(`lichtribbe-${k + 1}`, ['26 - b / 2', 'b / 2 - 26'], ['-l - 0.6', '-l'], [`${zc} + ${(k - 1) * 0.2} * h - 0.7`, `${zc} + ${(k - 1) * 0.2} * h + 0.7`], 'pale')),
  knob('lampje', [['-0.46 * l - 2', 0], ['-0.46 * l - 1', 2.2], ['-0.46 * l', 2.5], ['-0.46 * l', 0]], 'green', { dx: '0.4 * b', dz: 'zo + 6' }), knob('testknop', [['-0.46 * l - 2', 0], ['-0.46 * l - 2', 3], ['-0.46 * l', 3], ['-0.46 * l', 0]], 'grey', { dx: '0.4 * b - 12', dz: 'zo + 6' }), both((s, i) => box(`sluiting-${i + 1}`, [`${s} * b / 2 - 2`, `${s} * b / 2 + 2`], ['-0.5 * l', '-0.3 * l'], [`${zc} - 10`, `${zc} + 10`], 'pale')),
], {
  types: [[240, 110, 45, 'compact', 'compact'], [360, 140, 65, '', ''], [370, 180, 95, 'waterdicht', 'weatherproof'], [680, 150, 70, '', '']].map(([b, h, l, nl, en]) => type(`Noodverlichting ${b} x ${h} x ${l}${nl && `, ${nl}`}`, `Emergency luminaire ${b} x ${h} x ${l}${en && `, ${en}`}`, { b, h, l }, [`${b}x${h}x${l}`, 'noodlamp', 'vluchtwegverlichting'], `${b}x${h}x${l}`)),
  text: ['Lamp die blijft branden als de stroom uitvalt, met een opalen kap, een controlelampje en een testknop.', 'Light that keeps burning when the power fails, with an opal cover, a pilot light and a test button.'],
  note: [OWN],
});

/** The running figure without its head, in parts of the height of the sign, running to the left. */
const RUNNER = [[0.09, 0.205], [0.04, 0.17], [0, 0.1], [-0.075, 0.15], [-0.1, 0.105], [-0.005, 0.03], [0.07, 0.085], [0.1, -0.02], [0, -0.07], [-0.03, -0.11], [-0.05, -0.28], [-0.12, -0.295], [-0.12, -0.34], [0.005, -0.34], [0.03, -0.15], [0.15, -0.13], [0.2, -0.235], [0.23, -0.28], [0.4, -0.295], [0.42, -0.36], [0.46, -0.34], [0.45, -0.235], [0.275, -0.21], [0.25, -0.05], [0.21, 0.07], [0.285, 0.035], [0.305, -0.06], [0.355, -0.05], [0.335, 0.07], [0.21, 0.18], [0.155, 0.21]];
const signPart = (id, loop, s, x, more = 1) => { const at = loop.map(([u, v]) => [`${x} + ${(s * u).toFixed(4)} * h`, `${zc} + ${v} * h`]); return facing(id, [s > 0 ? at : at.reverse()], '-l / 2 - 4.8', more, 'white'); };
const ARROW = [[-0.36, 0], [-0.08, -0.26], [-0.08, -0.1], [0.34, -0.1], [0.34, 0.1], [-0.08, 0.1], [-0.08, 0.26]];
const figure = (n, s, x) => [signPart(`deur-${n}`, [[-0.42, -0.4], [-0.16, -0.4], [-0.16, 0.38], [-0.42, 0.38]], s, x), signPart(`figuur-${n}`, RUNNER, s, x), signPart(`hoofd-${n}`, about(14, (c, q) => [0.1 + 0.062 * c, +(0.275 + 0.062 * q).toFixed(4)]), s, x)];
const is = (k) => `if(rg > ${k - 0.5}, if(rg < ${k + 0.5}, 1, 0), 0)`;
const exitSign = better('63-verlichting', 'vluchtrouteaanduiding', 350, [
  tile('huis', 'b', 45, 8, '-l', 'l', 'white', 0, 'zo + h + 22'), tile('huiskap', 'b - 4', 41, 7, '-l - 2', 2, 'white', 0, 'zo + h + 22'), box('lichtlijst', ['8 - b / 2', 'b / 2 - 8'], ['-l / 2 - 8', '8 - l / 2'], ['zo + h - 3', 'zo + h'], 'alu'),
  // The sign glows; its rim lies a little before the picture.
  box('bord', ['5 - b / 2', 'b / 2 - 5'], ['-l / 2 - 4', '4 - l / 2'], ['zo', 'zo + h'], 'green'),
  set('links', { countX: is(0) }, figure(1, 1, 'b / 4'), signPart('pijl-links', ARROW, 1, '-b / 4')), set('rechts', { countX: is(1) }, figure(2, -1, '-b / 4'), signPart('pijl-rechts', ARROW, -1, 'b / 4')), set('omlaag', { countX: is(2) }, figure(3, 1, 'b / 4'), signPart('pijl-omlaag', ARROW.map(([u, v]) => [-v, u]), 1, '-b / 4')),
  knob('lampje', [['-l - 4', 0], ['-l - 3.4', 2], ['-l - 2', 2.4], ['-l - 2', 0]], 'lit', { dx: 'b / 2 - 16', dz: 'zo + h + 22' }), knob('testknop', [['-l - 4', 0], ['-l - 4', 2.6], ['-l - 2', 2.6], ['-l - 2', 0]], 'grey', { dx: 'b / 2 - 28', dz: 'zo + h + 22' }),
], {
  parameters: [whole('rg', 'r_g', 'Richting pijl: 0 links, 1 rechts, 2 omlaag', 'Arrow: 0 left, 1 right, 2 down', 0, 0, 2)],
  types: [[1, 'pijl rechts', 'arrow right', 'rechts'], [2, 'pijl omlaag', 'arrow down', 'omlaag']].flatMap(([rg, nl, en, tail]) => [[200, 100, 40], [260, 130, 45], [330, 165, 45], [400, 200, 50], [600, 300, 60]].map(([b, h, l]) => type(`Vluchtrouteaanduiding ${b} x ${h} x ${l}, ${nl}`, `Exit sign ${b} x ${h} x ${l}, ${en}`, { b, h, l, rg }, [`${b}x${h}x${l}`, 'transparant', 'nooduitgang', nl], `${b}x${h}x${l}-${tail}`))),
  text: ['Verlicht groen bord met een rennende figuur, een deur en een pijl naar links, rechts of omlaag.', 'Lit green sign with a running figure, a door and an arrow to the left, to the right or down.'],
  note: [OWN, ['De afbeelding is vereenvoudigd getekend.', 'The picture is drawn in a simple form.']],
});

const downlight = better('63-verlichting', 'downlight', 350, [
  post('rand', [[-1, 'd / 2 - 12'], [-3.5, 'd / 2 - 9'], [-4, 'd / 2'], [-3, 'd / 2 + 7'], [-1, 'd / 2 + 10'], [0, 'd / 2 + 10'], [0, 'd / 2 - 12']], 'white'), post('dichting', [[0, 'd / 2'], [0, 'd / 2 + 8'], [1.5, 'd / 2 + 8'], [1.5, 'd / 2']], 'dark'),
  // The reflector faces down, the heat sink with its fins stands on top.
  post('huis', [[0, 'd / 2 - 12'], [0, 'd / 2 - 5'], ['0.2 * hi', 'd / 2 - 7'], ['0.42 * hi', '0.36 * d'], ['0.46 * hi', '0.36 * d'], ['0.46 * hi', 0], ['0.4 * hi', 0], ['0.4 * hi', '0.26 * d']], 'chrome'), post('lichtvlak', [['0.36 * hi', 0], ['0.36 * hi', '0.26 * d'], ['0.4 * hi', '0.26 * d'], ['0.4 * hi', 0]], 'lit'),
  can('koelkern', '0.46 * hi', 'hi - 3', '0.3 * d', 'alu'), about(18, (x, y, a) => set(`koelvin-${Math.round((a * 9) / Math.PI) + 1}`, { swing: Math.round((a * 180) / Math.PI) }, box(`koelrib-${Math.round((a * 9) / Math.PI) + 1}`, ['0.14 * d', '0.35 * d'], [-0.8, 0.8], ['0.47 * hi', 'hi - 4'], 'alu'))), post('koelplaat', [['hi - 4', 0], ['hi - 4', '0.2 * d'], ['hi - 1', '0.2 * d'], ['hi - 1', 0]], 'alu'),
  // Spring clips press the rim against the ceiling.
  both((s, i) => [box(`veervoet-${i + 1}`, s > 0 ? ['d / 2 - 8', 'd / 2 - 1'] : ['1 - d / 2', '8 - d / 2'], [-9, 9], [2, 24], 'zinc'), rods(`klemveer-${i + 1}`, [-6, 6].flatMap((y) => [[[`${s} * (d / 2 - 3)`, y, 22], [`${s} * (d / 2 + 26)`, y, 15]], [[`${s} * (d / 2 + 26)`, y, 15], [`${s} * (d / 2 + 32)`, y, 22]]]).concat([[[`${s} * (d / 2 + 32)`, -6, 22], [`${s} * (d / 2 + 32)`, 6, 22]]]), 2.4, 'steel', 6)]),
  rods('snoer', [[[0, '0.18 * d', 'hi - 2'], [0, '0.42 * d', 'hi - 2']], [[0, '0.42 * d', 'hi - 2'], [0, '0.7 * d', '0.62 * hi']]], 6, 'black', 8), rods('stekker', [[[0, '0.68 * d', '0.63 * hi'], [0, '0.84 * d', '0.55 * hi']]], 13, 'white', 8),
], {
  types: [[68, 65], [75, 70], [110, 95], [125, 100], [170, 105], [180, 110], [250, 130]].map(([d, hi]) => type(`Downlight Ø${d}`, `Downlight Ø${d}`, { d, hi }, [`Ø${d}`, 'spot', 'inbouwspot', 'plafondspot'], `d${d}`)).concat([[68, 65], [90, 90], [150, 110], [200, 200]].map(([d, hi]) => ({ ...type(`Downlight Ø${d}, zwarte rand`, `Downlight Ø${d}, black rim`, { d, hi }, [`Ø${d}`, 'spot', 'zwart'], `d${d}-zwart`), colours: DARKED('rand') }))),
  text: ['Ronde lamp die in een verlaagd plafond ligt, met een reflector, koelribben en klemveren.', 'Round light that lies in a suspended ceiling, with a reflector, cooling fins and spring clips.'],
  note: [OWN, ['De maat Ø200 is overgenomen.', 'Size Ø200 is taken over.']],
});

const pack = better('63-verlichting', 'wandarmatuur-buiten', 350, [
  box('wandplaat', ['8 - b / 2', 'b / 2 - 8'], [-6, 0], ['zo - h / 2 + 6', 'zo + h / 2 - 6'], 'coated'), box('achterhuis', ['-b / 2', 'b / 2'], ['-0.42 * l', -4], ['zo - h / 2', 'zo + h / 2 - 5'], 'coated'),
  // The hood slopes to the front and has cooling ribs on its back.
  sideways('kap', [[[-4, 'zo + h / 2 - 8'], [-4, 'zo + h / 2'], ['-0.68 * l', 'zo + h / 2'], ['-0.72 * l', 'zo + 0.485 * h'], ['-l', 'zo + 0.1 * h'], ['-l', 'zo - 0.02 * h'], ['-0.985 * l', 'zo - 0.02 * h'], ['-0.985 * l', 'zo + 0.09 * h'], ['-0.7 * l', 'zo + 0.47 * h'], ['-0.66 * l', 'zo + h / 2 - 8']]], '-b / 2', 'b', 'coated'), both((s, i) => sideways(`kapzijde-${i + 1}`, [[['-0.42 * l', 'zo'], ['-0.42 * l', 'zo + h / 2 - 1'], ['-0.68 * l', 'zo + h / 2 - 1'], ['-0.985 * l', 'zo + 0.09 * h'], ['-0.985 * l', 'zo']]], s > 0 ? 'b / 2 - 5' : '-b / 2', 5, 'coated')),
  set('koelribben', { countX: 'round(b / 26)', stepX: '(b - 24) / (round(b / 26) - 1)', dx: '12 - b / 2' }, box('koelrib', [-1.5, 1.5], ['-0.62 * l', -6], ['zo + h / 2', 'zo + h / 2 + 7'], 'coated')),
  sideways('lamp', [[['-0.43 * l', '0.07 * h + zo - h / 2'], ['-0.43 * l', 'zo + 0.02 * h'], ['-0.96 * l', 'zo + 0.02 * h'], ['-0.955 * l', 'zo - 0.05 * h'], ['-0.78 * l', '0.09 * h + zo - h / 2'], ['-0.76 * l', '0.07 * h + zo - h / 2']]], '10 - b / 2', 'b - 20', 'glass'), box('ledplaat', ['0.06 * b - b / 2', '0.44 * b'], ['-0.8 * l', '-0.45 * l'], ['zo + 0.021 * h', 'zo + 0.06 * h'], 'white'), set('leds', { countX: 6, stepX: '0.14 * b', dx: '-0.35 * b', countY: 2, stepY: '-0.16 * l', dy: '-0.55 * l' }, box('led', ['-0.03 * b', '0.03 * b'], ['-0.04 * l', '0.04 * l'], ['zo + 0.005 * h', 'zo + 0.021 * h'], 'yellow')),
  [['lijst-onder', 0.055, 0.075], ['lijst-boven', 0.49, 0.51]].map(([id, a, c]) => box(id, ['8 - b / 2', 'b / 2 - 8'], id === 'lijst-onder' ? ['-0.8 * l', '-0.42 * l'] : ['-0.975 * l', '-0.94 * l'], [`zo - h / 2 + ${a} * h`, `zo - h / 2 + ${c} * h`], 'coated')), set('schroeven', { countX: 2, stepX: 'b - 28', dx: '14 - b / 2' }, knob('schroef', [['-0.42 * l - 3', 0], ['-0.42 * l - 3', 3], ['-0.42 * l', 4.5], ['-0.42 * l', 0]], 'chrome', { dz: 'zo - h / 2 + 0.03 * h + 3' })),
  can('wartel', 'zo - h / 2 - 12', 'zo - h / 2 + 2', 22, 'black', { dy: '-0.2 * l' }),
], {
  types: [[180, 140, 90], [260, 210, 150], [300, 240, 180], [360, 300, 220]].map(([b, h, l]) => type(`Wandarmatuur buiten ${b} x ${h} x ${l}`, `Exterior wall light ${b} x ${h} x ${l}`, { b, h, l }, [`${b}x${h}x${l}`, 'gevellamp', 'buitenlamp'], `${b}x${h}x${l}`)).concat([[220, 180, 120], [432, 368, 270]].map(([b, h, l]) => ({ ...type(`Wandarmatuur buiten ${b} x ${h} x ${l}, wit`, `Exterior wall light ${b} x ${h} x ${l}, white`, { b, h, l }, [`${b}x${h}x${l}`, 'gevellamp', 'wit'], `${b}x${h}x${l}-wit`), colours: Object.fromEntries(['wandplaat', 'achterhuis', 'kap', 'kapzijde', 'koelrib', 'lijst-onder', 'lijst-boven'].map((p) => [p, [0.9, 0.9, 0.89, 0.4]])) }))),
  text: ['Gesloten lamp aan de gevel met een schuine kap, koelribben en een glazen venster, die naar beneden en naar voren schijnt.', 'Enclosed light on the facade with a sloping hood, cooling ribs and a glass window, that shines down and forward.'],
  note: [OWN, ['De maat 432 x 368 is overgenomen.', 'Size 432 x 368 is taken over.']],
});

// --- Switches and outlets ------------------------------------------------------------------------------
const circle = (r, n = 28) => about(n, (x, y) => [`${x} * ${r}`, `${y} * ${r}`]);
/** One frame round n boxes with a bevelled front, and in each box the parts given; the front is at -y and the wall at y = 0. */
const framed = (turn, parts) => {
  const row = { countX: 'n', stepX: 71, dx: '-(n - 1) * 71 / 2' };
  const edge = (id, y0, t, z, w) => both((s, i) => facing(`${id}-${i + 1}`, [[[0, -z], [w - 3.5, -z], [w - 1.2, 1.2 - z], [w, 4 - z], [w, z - 4], [w - 1.2, z - 1.2], [w - 3.5, z], [0, z]].map(([x, v]) => [`${s} * (n * 71 / 2 + ${x})`, v])].map((l) => (s > 0 ? l : l.reverse())), y0, t, 'white'));
  return set('front', turn, set('dozen', row, facing('afdekraam', [rect(35.5, 40.5), pane(56, 56, 2)], -7, 7, 'white'), facing('afdekraam-voor', [rect(35.5, 39.2), pane(56, 56, 2)], -9, 2, 'white'), facing('schaduwvoeg', [rect(28.6, 28.6)], -1, 1, 'dark'), ...parts), edge('raameinde', -7, 7, 40.5, 5), edge('raameinde-voor', -9, 2, 39.2, 3.7));
};
const TURN = { swing: 90 };
const INK = DARKED('afdekraam', 'afdekraam-voor', 'raameinde', 'raameinde-voor', 'centraalplaat', 'contactkom', 'wip', 'wip-links', 'wip-rechts', 'draaiknop', 'klapdeksel', 'dekselgreep');
const words = (n) => [['enkel', 'single'], ['dubbel', 'double'], ['drievoudig', 'triple'], ['viervoudig', 'fourfold'], ['vijfvoudig', 'fivefold']][n - 1];
const outlet = better('62-krachtstroom', 'wandcontactdoos', 350, framed(TURN, [
  // The plate has a round recess for the plug, with two holes and earth clips at the top and the bottom.
  facing('centraalplaat', [pane(55, 55, 2), circle(21)], -11.5, 10.5, 'white'), knob('contactkom', [[-12, 19.6], [-12, 21.6], [-11, 21.9], [-1, 21.9], [-1, 0], [-2.6, 0], [-2.6, 19.6]], 'white'), both((s, i) => [knob(`steekgat-${i + 1}`, [[-2.9, 0], [-2.9, 2.6], [-2, 2.6], [-2, 0]], 'black', { dx: 9.5 * s }), knob(`gatrand-${i + 1}`, [[-3.2, 2.6], [-3.2, 3.4], [-2, 3.4], [-2, 2.6]], 'pale', { dx: 9.5 * s }), box(`geleiding-${i + 1}`, s > 0 ? [17.4, 19.8] : [-19.8, -17.4], [-11, -2], [-2.6, 2.6], 'white')]),
  unless('randaarde', 'pa', both((s, i) => [box(`aardlip-${i + 1}`, [-2.6, 2.6], [-10.5, -2.2], s > 0 ? [17.2, 18.2] : [-18.2, -17.2], 'brass'), box(`aardvoet-${i + 1}`, [-2.6, 2.6], [-3.6, -2.2], s > 0 ? [13, 17.6] : [-17.6, -13], 'brass')])), when('penaarde', 'pa', knob('aardpen', [[-15.5, 0], [-15, 1.6], [-13.5, 2.4], [-2.2, 2.4], [-2.2, 0]], 'brass', { dz: 10 })),
  knob('schroef', [[-3.6, 0], [-3.6, 2.4], [-3, 3], [-2.2, 3], [-2.2, 0]], 'chrome'), box('schroefgleuf', [-2.3, 2.3], [-3.75, -3.4], [-0.4, 0.4], 'black'),
  when('dekselkeuze', 'kd', facing('klapdeksel', [pane(53, 53, 3)], -14.5, 2.4, 'white'), rods('scharnier', [[[-20, -13, 27.5], [20, -13, 27.5]]], 4, 'white', 10), facing('dekselgreep', [pane(22, 4, 1.5, 0, -22)], -17, 3, 'white')),
]), {
  parameters: [flag('pa', 'Penaarde in plaats van randaarde', 'Earth pin instead of earth clips'), flag('kd', 'Met klapdeksel', 'With a hinged lid')], values: () => ({ pa: false, kd: false }),
  types: [type('Wandcontactdoos, vijfvoudig', 'Socket outlet, fivefold', { n: 5, pa: false, kd: false }, ['stopcontact', 'WCD', 'vijfvoudig'], 'n5'), ...[1, 2, 3, 4].map((n) => type(`Wandcontactdoos met penaarde, ${words(n)[0]}`, `Socket outlet with earth pin, ${words(n)[1]}`, { n, pa: true, kd: false }, ['stopcontact', 'WCD', 'penaarde'], `n${n}-penaarde`)), ...[1, 2].map((n) => type(`Wandcontactdoos met klapdeksel, ${words(n)[0]}`, `Socket outlet with hinged lid, ${words(n)[1]}`, { n, pa: false, kd: true }, ['stopcontact', 'WCD', 'klapdeksel'], `n${n}-klapdeksel`)), ...[1, 2, 3].map((n) => ({ ...type(`Wandcontactdoos zwart, ${words(n)[0]}`, `Socket outlet black, ${words(n)[1]}`, { n, pa: false, kd: false }, ['stopcontact', 'WCD', 'zwart'], `n${n}-zwart`), colours: INK }))],
  text: ['Stopcontact voor inbouw in één raam, met randaarde of penaarde en zo nodig een klapdeksel.', 'Flush socket outlet in one frame, with earth clips or an earth pin and a hinged lid if needed.'],
  note: [['De maat per doos van 71 mm en het raam van 81 mm zijn gangbare maten.', 'The size per box of 71 mm and the frame of 81 mm are common sizes.'], ['De kom is minder diep getekend dan een echte, zodat hij niet in de wand steekt.', 'The recess is drawn less deep than a real one, so that it does not go into the wall.'], ['De inbouwdoos en de bedrading zijn niet getekend.', 'The flush box and the wiring are not drawn.']],
});
ENGLISH['De uitvoeringen enkel tot viervoudig'] = 'The versions single to fourfold';

/** A rocker that is pressed in at its top; w0 and w1 are its sides. */
const rocker = (id, w0, w1) => sideways(id, [[[-2, -27], [-13.6, -27], [-14.2, -26.3], [-10.4, 0], [-11.4, 26.3], [-10.8, 27], [-2, 27]].reverse()], w0, w1 - w0, 'white');
const lightSwitch = better('62-krachtstroom', 'schakelaar', 350, framed(TURN, [
  set('enkele-wip', { countX: is(0).replaceAll('rg', 'uv') }, rocker('wip', -27.2, 27.2)), set('twee-wippen', { countX: is(1).replaceAll('rg', 'uv') }, rocker('wip-links', -27.2, -0.4), rocker('wip-rechts', 0.4, 27.2)),
  set('dimmer', { countX: is(2).replaceAll('rg', 'uv') }, facing('centraalplaat', [pane(55, 55, 2), circle(17)], -11, 10, 'white'), knob('draaiknop', [[-28, 0], [-28, 14], [-26.5, 15.6], [-12, 16.6], [-1, 16.6], [-1, 0]], 'white'), box('knopstreep', [-0.6, 0.6], [-28.2, -27], [6, 14], 'dark'), rods('knopribbel', about(24, (x, y) => [[`${x} * 16.1`, -25, `${y} * 16.1`], [`${x} * 16.5`, -13, `${y} * 16.5`]]), 1.1, 'white', 5)),
  when('controlelamp', 'cl', box('lampvenster', [-5, 5], [-13.4, -10], [-19, -16], 'red')),
]), {
  parameters: [whole('uv', 'u_v', 'Bediening: 0 één wip, 1 twee wippen, 2 draaiknop', 'Control: 0 one rocker, 1 two rockers, 2 rotary knob', 0, 0, 2), no('cl', 'c_l', 'Met controlelampje', 'With a pilot light')],
  types: [type('Schakelaar, viervoudig', 'Light switch, fourfold', { n: 4 }, ['lichtschakelaar', 'viervoudig'], 'n4'), ...[1, 2].map((n) => type(`Schakelaar met twee wippen, ${words(n)[0]}`, `Light switch with two rockers, ${words(n)[1]}`, { n, uv: 1 }, ['wisselschakelaar', 'serieschakelaar', 'lichtschakelaar'], `n${n}-twee-wippen`)), ...[1, 2].map((n) => type(`Dimmer, ${words(n)[0]}`, `Dimmer, ${words(n)[1]}`, { n, uv: 2 }, ['dimmer', 'draaiknop', 'lichtschakelaar'], `n${n}-dimmer`)), type('Schakelaar met controlelampje', 'Light switch with pilot light', { n: 1, cl: true }, ['controleschakelaar', 'lichtschakelaar'], 'n1-controlelampje'), ...[1, 2].map((n) => ({ ...type(`Schakelaar zwart, ${words(n)[0]}`, `Light switch black, ${words(n)[1]}`, { n }, ['lichtschakelaar', 'zwart'], `n${n}-zwart`), colours: INK }))],
  text: ['Schakelaar voor inbouw met één wip, twee wippen of een draaiknop, enkel tot viervoudig in één raam.', 'Flush switch with one rocker, two rockers or a rotary knob, single to fourfold in one frame.'],
  note: [['De maat per doos van 71 mm en het raam van 81 mm zijn gangbare maten.', 'The size per box of 71 mm and the frame of 81 mm are common sizes.'], ['Of het een enkelpolige, wissel- of kruisschakelaar is, zie je niet aan de vorm.', 'Whether it is a single-pole, two-way or intermediate switch does not show in the shape.']],
});
const twoGang = better('62-krachtstroom', 'serieschakelaar', 350, [framed({}, [
  rocker('wip-links', -27.2, -0.4), rocker('wip-rechts', 0.4, 27.2), when('symbolen', 'sy', both((s, i) => knob(`symbool-${i + 1}`, [[-12.7, 1.4], [-12.7, 2.2], [-9, 2.2], [-9, 1.4]], 'dark', { dx: 13.8 * s, dz: -15 }))),
  // The insert behind the frame: a ring to fasten it, the block with its terminals and two claws.
  facing('draagring', [pane(70, 70, 8), circle(26)], 0.1, 1.2, 'zinc'), box('sokkel', [-21, 21], [0, 24], [-21, 21], 'white'), box('klemmenblok', [-18, 18], [24, 32], [-16, 16], 'dark'), rods('klemschroef', both((s) => [-9, 9].map((z) => [[10 * s, 31, z], [10 * s, 32.5, z]])).flat(), 5, 'chrome', 8), both((s, i) => box(`klauw-${i + 1}`, s > 0 ? [21, 27] : [-27, -21], [6, 20], [-5, 5], 'zinc')),
])], {
  parameters: [no('sy', 's_y', 'Met symbolen op de wippen', 'With symbols on the rockers')],
  types: [type('Serieschakelaar, vijfvoudig', 'Two-gang switch, fivefold', { n: 5 }, ['serieschakelaar', 'vijfvoudig'], '5-vijfvoudig'), type('Serieschakelaar, enkel, met symbolen', 'Two-gang switch, single, with symbols', { n: 1, sy: true }, ['serieschakelaar', 'symbool'], '1-enkel-symbool'), ...[1, 2, 3].map((n) => ({ ...type(`Serieschakelaar zwart, ${words(n)[0]}`, `Two-gang switch black, ${words(n)[1]}`, { n }, ['serieschakelaar', 'zwart'], `${n}-${words(n)[0]}-zwart`), colours: INK }))],
  note: [OWN],
});

const zm = 'h / 2';
const stop = better('62-krachtstroom', 'noodstopschakelaar', 350, [
  tile('onderkast', 'b', 'h', 8, '-0.42 * l', '0.42 * l', 'dark', 0, zm), tile('kastnaad', 'b - 3', 'h - 3', 7, '-0.46 * l', '0.05 * l', 'black', 0, zm), tile('kastje', 'b', 'h', 8, '4 - l', '0.55 * l - 4', 'yellow', 0, zm), tile('kastvoor', 'b - 5', 'h - 5', 6, '-l', 4.5, 'yellow', 0, zm),
  rods('kastschroef', CORNERS.map(([p, q]) => [[`${p} * (b / 2 - 8)`, '-l - 0.6', `h / 2 + ${q} * (h / 2 - 8)`], [`${p} * (b / 2 - 8)`, '1 - l', `h / 2 + ${q} * (h / 2 - 8)`]]), 6, 'chrome', 10),
  knob('kraag', [['-l - 8', 0], ['-l - 8', '0.42 * d'], ['-l - 5', '0.46 * d'], ['-l', '0.5 * d'], ['-l', 0]], 'chrome', { dz: zm }), knob('hals', [['-l - 19', 0], ['-l - 19', '0.33 * d'], ['-l - 7', '0.31 * d'], ['-l - 7', 0]], 'black', { dz: zm }),
  // The mushroom head, with arrows that show how to turn it loose.
  knob('knop', [['-l - 32', 0], ['-l - 31.6', '0.2 * d'], ['-l - 30.2', '0.36 * d'], ['-l - 27', '0.47 * d'], ['-l - 23', 'd / 2'], ['-l - 20', '0.49 * d'], ['-l - 18', '0.42 * d'], ['-l - 18', 0]], 'red', { dz: zm }),
  range(3).map((k) => { const at = (deg, r) => { const a = ((deg + 120 * k) * Math.PI) / 180; return [`${(Math.cos(a) * r).toFixed(4)} * d`, `h / 2 + ${(Math.sin(a) * r).toFixed(4)} * d`]; }; return facing(`pijl-${k + 1}`, [[...[0, 15, 30, 45, 60].map((g) => at(g, 0.25)), at(60, 0.29), at(82, 0.225), at(60, 0.16), ...[60, 45, 30, 15, 0].map((g) => at(g, 0.2))]], '-l - 32', 1.6, 'white'); }),
  when('beschermkraag', 'bk', range(4).map((k) => { const at = (g, r) => { const a = ((g + 90 * k) * Math.PI) / 180; return [`${Math.cos(a).toFixed(4)} * (${r})`, `h / 2 + ${Math.sin(a).toFixed(4)} * (${r})`]; }; const arc = range(7).map((i) => 12 + i * 11); return facing(`kraagdeel-${k + 1}`, [[...arc.map((g) => at(g, '0.5 * d + 6')), ...arc.toReversed().map((g) => at(g, '0.5 * d + 3'))]], '-l - 30', 30, 'yellow'); })),
  post('wartel', [[-20, 0], [-20, 6], [-17, 9], [-9, 9], [-9, 11], [0, 11], [0, 0]], 'black', { dy: '-0.21 * l' }), can('kabel', -46, -19, 8, 'grey', { dy: '-0.21 * l' }),
], {
  parameters: [no('bk', 'b_k', 'Met beschermkraag', 'With a protective collar')],
  types: [[80, 80, 60, 40, false], [80, 130, 65, 40, false], [72, 72, 55, 40, true], [100, 100, 70, 60, true]].map(([b, h, l, d, bk]) => type(`Noodstop ${b} x ${h}, knop Ø${d}${bk ? ', met beschermkraag' : ''}`, `Emergency stop ${b} x ${h}, button Ø${d}${bk ? ', with protective collar' : ''}`, { b, h, l, d, bk }, [`${b}x${h}`, 'noodstopknop', 'paddenstoelknop'], `${b}x${h}-${d}${bk ? '-kraag' : ''}`)),
  note: [OWN, ['De wand is y = 0.', 'The wall is y = 0.']],
});

const dryer = better('62-krachtstroom', 'handendroger', 350, [
  tile('achterplaat', 'b - 14', 'h - 14', 10, -5, 5, 'dark', 0, zc),
  // The cover bulges to the front; it is pulled in at the top and at the bottom.
  loft('kast', [[0, 0.8, 0.95], [0.02, 0.86, 0.985], [0.08, 0.93, 1], [0.3, 1, 1], [0.7, 0.99, 1], [0.9, 0.93, 1], [0.97, 0.87, 0.985], [1, 0.78, 0.94]].map(([z, y, w]) => ring(`zo + ${z} * h`, -4, `-${y} * l`, `${w} * b`, 24, 5)), 'staal-gelakt'),
  // The nozzle can be turned; its mouth is open.
  post('uitblaas', [['zo - 38', 26], ['zo - 36', 27.5], ['zo - 10', 29], ['zo + 4', 29], ['zo + 4', 0], ['zo - 6', 0], ['zo - 6', 26], ['zo - 38', 23]], 'chrome', { dy: '-l / 2' }), post('uitblaasring', [['zo - 6', 28], ['zo - 6', 35], ['zo - 1', 37], ['zo + 4', 37], ['zo + 4', 28]], 'dark', { dy: '-l / 2' }), box('uitblaasrooster', [-22, 22], ['-l / 2 - 1', '-l / 2 + 1'], ['zo - 14', 'zo - 5'], 'dark'), box('uitblaasrooster-dwars', [-1, 1], ['-l / 2 - 22', '-l / 2 + 22'], ['zo - 14', 'zo - 5'], 'dark'),
  knob('sensor', [['-l - 2', 0], ['-l - 2', 11.5], ['-l - 0.5', 13], ['6 - l', 13], ['6 - l', 0]], 'black', { dz: 'zo + 0.25 * h' }), knob('sensorlens', [['-l - 3', 0], ['-l - 2.6', 5], ['-l - 1.5', 6], ['-l - 1.5', 0]], 'red', { dz: 'zo + 0.25 * h' }), knob('lampje', [['-l - 1', 0], ['-l - 0.6', 2], ['6 - l', 2.4], ['6 - l', 0]], 'lit', { dx: 24, dz: 'zo + 0.25 * h' }),
  // Slots in the sides through which the air comes in, and screws that hold the cover.
  both((s, i) => set(`aanzuig-${i + 1}`, { countZ: 6, stepZ: 11, dz: `${zc} - 28`, dx: `${s} * b / 2` }, box(`aanzuigsleuf-${i + 1}`, [-0.4, 0.4], ['-0.45 * l', '-0.15 * l'], [-2.2, 2.2], 'black'))), both((s, i) => rods(`kastschroef-${i + 1}`, [0.2, 0.85].map((z) => [[`${s} * (b / 2 - 3)`, -16, `zo + ${z} * h`], [`${s} * (b / 2 + 0.6)`, -16, `zo + ${z} * h`]]), 7, 'chrome', 8)),
  range(3).map((k) => box(`luchtstreep-${k + 1}`, [-11 + 9 * k, -7 + 9 * k], ['-l - 0.5', '6 - l'], ['zo + 0.4 * h', `zo + 0.4 * h + ${[20, 26, 20][k]}`], 'dark')),
], {
  types: [type('Handendroger 260 x 320 x 160', 'Hand dryer 260 x 320 x 160', { b: 260, h: 320, l: 160 }, ['260x320x160', 'handdroger', 'handenblazer'], '260x320x160'), ...[[289, 225, 173], [240, 240, 200], [260, 320, 160]].map(([b, h, l]) => ({ ...type(`Handendroger ${b} x ${h} x ${l}, rvs`, `Hand dryer ${b} x ${h} x ${l}, stainless steel`, { b, h, l }, [`${b}x${h}x${l}`, 'handdroger', 'rvs'], `${b}x${h}x${l}-rvs`), colours: { kast: [0.74, 0.76, 0.78, 0.25] } })), ...[[289, 225, 173], [260, 320, 160]].map(([b, h, l]) => ({ ...type(`Handendroger ${b} x ${h} x ${l}, zwart`, `Hand dryer ${b} x ${h} x ${l}, black`, { b, h, l }, [`${b}x${h}x${l}`, 'handdroger', 'zwart'], `${b}x${h}x${l}-zwart`), colours: DARKED('kast') }))],
  text: ['Blaast warme lucht om handen te drogen, aan de wand, met een sensor en een uitblaas die kan draaien.', 'Blows warm air to dry hands, on the wall, with a sensor and a nozzle that can turn.'],
  note: [OWN, ['De buitenmaten van de eerste drie typen zijn overgenomen.', 'The outer sizes of the first three types are taken over.']],
});

const hm = '((h - 180) / n)';
const battery = better('61-elektra', 'thuisbatterij', 350, [
  box('sokkel', ['20 - b / 2', 'b / 2 - 20'], ['15 - d', 0], [12, 40], 'dark'), rods('stelvoet', CORNERS.map(([p, q]) => [[`${p} * (b / 2 - 50)`, `-d / 2 + ${q} * (d / 2 - 40)`, 0], [`${p} * (b / 2 - 50)`, `-d / 2 + ${q} * (d / 2 - 40)`, 13]]), 34, 'black', 12),
  set('modules', { countZ: 'n', stepZ: hm, dz: 40 }, eased('module', ['-b / 2', 'b / 2'], ['-d', 0], 16, [3, `${hm} - 3`], 'white'), eased('modulenaad', ['6 - b / 2', 'b / 2 - 6'], ['6 - d', -4], 12, [-3, 3], 'black'), box('modulelijn', ['-b / 2 + 16', 'b / 2 - 16'], ['-d - 0.5', '1 - d'], [`${hm} * 0.16`, `${hm} * 0.16 + 3`], 'grey'),
    // Grips in the sides to lift a module, and a lock that ties it to the next.
    both((s, i) => [box(`handgreep-${i + 1}`, [`${s} * (b / 2 - 1) - 1.4`, `${s} * (b / 2 - 1) + 1.4`], ['-d / 2 - 55', '-d / 2 + 55'], [`${hm} * 0.62`, `${hm} * 0.62 + min(30, 0.14 * ${hm})`], 'black'), box(`sluitplaat-${i + 1}`, [`${s} * b / 2 - 2`, `${s} * b / 2 + 2`], [-44, -24], ['-0.08 * min(200, ' + hm + ')', '0.08 * min(200, ' + hm + ')'], 'zinc')]), box('typeplaat', ['b / 2 - 1', 'b / 2 + 0.4'], [-70, -30], [`${hm} * 0.25`, `${hm} * 0.45`], 'grey')),
  eased('kopnaad', ['6 - b / 2', 'b / 2 - 6'], ['6 - d', -4], 12, ['h - 143', 'h - 137'], 'black'), eased('regelkast', ['-b / 2', 'b / 2'], ['-d', 0], 16, ['h - 137', 'h - 6'], 'white'), eased('regelkast-dak', ['5 - b / 2', 'b / 2 - 5'], ['5 - d', 0], 12, ['h - 6', 'h'], 'white'), box('frontpaneel', ['-0.3 * b', '0.3 * b'], ['-d - 1', '1 - d'], ['h - 100', 'h - 40'], 'pane'),
  box('statuslicht', ['-0.12 * b', '0.12 * b'], ['-d - 2', '-d - 0.5'], ['h - 74', 'h - 66'], 'lit'), range(4).map((k) => box(`laadstreep-${k + 1}`, [`(${-0.12 + 0.065 * k}) * b`, `(${-0.12 + 0.065 * k + 0.045}) * b`], ['-d - 2', '-d - 0.5'], ['h - 58', 'h - 50'], k < 3 ? 'green' : 'grey')),
  // The isolator, the ventilation and the cables are on the right-hand side.
  when('aansluitzijde', 'az', eased('schakelaarhuis', ['b / 2 - 1', 'b / 2 + 14'], ['-d / 2 - 34', '-d / 2 + 34'], 6, ['h - 118', 'h - 50'], 'dark'), rods('schakelaarknop', [[['b / 2 + 14', '-d / 2', 'h - 84'], ['b / 2 + 26', '-d / 2', 'h - 84']]], 40, 'red', 20), box('schakelaargreep', ['b / 2 + 26', 'b / 2 + 36'], ['-d / 2 - 5', '-d / 2 + 5'], ['h - 104', 'h - 64'], 'red'), [0, 1, 2].map((k) => [rods(`wartel-${k + 1}`, [[['b / 2 - 1', `-24 - ${26 * k}`, 'h - 28'], ['b / 2 + 16', `-24 - ${26 * k}`, 'h - 28']]], 18, 'black', 8), bar(`kabel-${k + 1}`, [['b / 2 + 14', 0], ['b / 2 + 48', 0], ['b / 2 + 48', 70]], 9, ['orange', 'black', 'red'][k], { r: 22, dy: -24 - 26 * k, dz: 'h - 28' })])),
  set('koelsleuven', { countX: 14, stepX: '0.6 * b / 13', dx: '-0.3 * b' }, box('koelsleuf', [-3, 3], ['-0.7 * d', '-0.3 * d'], ['h - 1', 'h + 0.3'], 'black')), both((s, i) => box(`wandbeugel-${i + 1}`, [`${s} * 0.3 * b - 20`, `${s} * 0.3 * b + 20`], [-3, 0], ['h - 30', 'h + 34'], 'zinc')),
], {
  parameters: [yes('az', 'a_z', 'Schakelaar en kabels tonen', 'Show the isolator and the cables')],
  types: [[600, 220, 780, 7.5, 1], [600, 220, 2040, 25, 5], [450, 200, 1000, 8, 3], [700, 250, 900, 10, 1], [700, 250, 1620, 20, 2]].map(([b, d, h, e, n]) => type(`Thuisbatterij ${b} x ${d} x ${h}, ${String(e).replace('.', ',')} kWh`, `Home battery ${b} x ${d} x ${h}, ${e} kWh`, { b, d, h, e, n }, [`${e} kWh`, 'accu', 'energieopslag'], `${b}x${d}x${h}-${String(e).replace('.', '-')}-kwh`)).concat([[600, 220, 960, 10, 2], [600, 220, 1320, 15, 3]].map(([b, d, h, e, n]) => ({ ...type(`Thuisbatterij ${b} x ${d} x ${h}, ${e} kWh, zwart`, `Home battery ${b} x ${d} x ${h}, ${e} kWh, black`, { b, d, h, e, n }, [`${e} kWh`, 'accu', 'zwart'], `${b}x${d}x${h}-${e}-kwh-zwart`), colours: DARKED('module', 'regelkast', 'regelkast-dak') }))), preview: '600x220x1320-15-kwh',
  text: ['Accukast voor opslag van zonnestroom in een woning: gestapelde modules met een regelkast erop.', 'Battery cabinet that stores solar power in a home: stacked modules with a control unit on top.'],
  note: [OWN, ['De opslag is een gegeven en verandert de vorm niet.', 'The capacity is a value and does not change the shape.']],
});

// --- Sound and cameras ---------------------------------------------------------------------------------
const wallSpeaker = better('64-communicatie', 'luidspreker-wand', 350, [
  soft('kast', 'b', [0, '14 - dp'], [0, 'h'], 'white', { n: 22, e: 5 }), tile('klankbord', 'b - 14', 'h - 14', 8, '9 - dp', 7, 'dark', 0, zm),
  // The cone and the tweeter lie behind the grille; without the grille they show.
  knob('conusrand', [['7 - dp', '0.31 * b'], ['6 - dp', '0.33 * b'], ['7 - dp', '0.36 * b'], ['11 - dp', '0.36 * b'], ['11 - dp', '0.31 * b']], 'rubber', { dz: '0.38 * h' }), unless('conus-vrij', 'gr', knob('conus', [['7.5 - dp', '0.31 * b'], ['8.8 - dp', '0.12 * b'], ['7 - dp', '0.08 * b'], ['6 - dp', 0], ['10 - dp', 0], ['10 - dp', '0.31 * b']], 'grey', { dz: '0.38 * h' }), knob('hoogtoner', [['5.5 - dp', 0], ['6 - dp', '0.05 * b'], ['8 - dp', '0.07 * b'], ['7 - dp', '0.13 * b'], ['10 - dp', '0.13 * b'], ['10 - dp', 0]], 'pale', { dz: '0.79 * h' }), rods('conusbout', about(6, (x, y) => [[`${x} * 0.345 * b`, '5.5 - dp', `0.38 * h + ${y} * 0.345 * b`], [`${x} * 0.345 * b`, '8 - dp', `0.38 * h + ${y} * 0.345 * b`]]), 6, 'chrome', 8)),
  when('rooster', 'gr', facing('front', [pane('b - 16', 'h - 16', 7, 0, zm), pane('b - 34', 'h - 34', 4, 0, zm)], '-dp', 6, 'white'), tile('roosterplaat', 'b - 32', 'h - 32', 4, '1.5 - dp', 1.5, 'white', 0, zm), set('gaatjes', { countX: 'nx', stepX: '(b - 50) / (nx - 1)', dx: '25 - b / 2', countZ: 'nz', stepZ: '(h - 50) / (nz - 1)', dz: 25 }, rods('gaatje', [[[0, '1.3 - dp', 0], [0, '2 - dp', 0]]], 6, 'black', 6))),
  when('beugelkeuze', 'bg', box('beugelplaat', ['-0.3 * b', '0.3 * b'], [20, 23], ['0.3 * h', '0.7 * h'], 'zinc'), box('beugelarm', [-14, 14], [-2, 21], ['0.46 * h', '0.54 * h'], 'zinc'), rods('beugelbout', [[['-18', 10, zm], ['18', 10, zm]]], 9, 'chrome', 6)),
], {
  parameters: [yes('gr', 'g_r', 'Rooster tonen', 'Show the grille'), no('bg', 'b_g', 'Met wandbeugel', 'With a wall bracket'), many('nx', 'n_x', 'Gaatjes in de breedte', 'Holes across'), many('nz', 'n_z', 'Gaatjes in de hoogte', 'Holes upwards')],
  formulas: [{ parameter: 'nx', expression: 'max(3, round((b - 50) / 12))' }, { parameter: 'nz', expression: 'max(3, round((h - 50) / 12))' }],
  types: [[130, 200, 60], [160, 240, 75], [220, 320, 85], [260, 400, 120], [300, 200, 80]].map(([b, h, dp]) => type(`Luidspreker wand ${b} x ${h}`, `Wall loudspeaker ${b} x ${h}`, { b, h, dp }, [`${b}x${h}`, 'speaker', 'omroep'], `${b}x${h}`)).concat([[191, 279, 68], [254, 356, 91]].map(([b, h, dp]) => ({ ...type(`Luidspreker wand ${b} x ${h}, zwart`, `Wall loudspeaker ${b} x ${h}, black`, { b, h, dp }, [`${b}x${h}`, 'speaker', 'zwart'], `${b}x${h}-zwart`), colours: { ...DARKED('kast', 'front', 'roosterplaat'), gaatje: [0.3, 0.3, 0.31, 0.6] } }))),
  text: ['Luidsprekerkast voor aan een wand, voor omroep, muziek of ontruiming, met een geperforeerd rooster.', 'Loudspeaker cabinet for a wall, for announcements, music or evacuation, with a perforated grille.'],
  note: [OWN, ['De gaatjes in het rooster zijn als donkere stippen getekend.', 'The holes in the grille are drawn as dark dots.']],
});

const ceilingSpeaker = better('64-communicatie', 'luidspreker-plafond', 350, [
  post('rand', [[-6, '0.44 * d'], [-6, '0.48 * d'], [-4, '0.495 * d'], [-1, 'd / 2'], [0, 'd / 2'], [0, '0.44 * d']], 'white'), post('rooster', [[-9, 0], [-9, '0.3 * d'], [-6, '0.44 * d'], [-4, '0.44 * d'], [-7, '0.3 * d'], [-7, 0]], 'white'),
  // The holes in the grille as rings of dots.
  range(6).map((k) => rods(`gaatjes-${k + 1}`, about([1, 6, 12, 18, 24, 30][k], (x, y) => [-9.1, -8.4].map((z) => [`${x} * ${(0.052 * k).toFixed(3)} * d`, `${y} * ${(0.052 * k).toFixed(3)} * d`, z])), '0.019 * d', 'black', 6)),
  // Above the ceiling: the basket on its legs round the cone, the magnet, the clamps and the terminals.
  post('montagering', [[0, '0.4 * d'], [0, '0.44 * d'], ['0.16 * dp', '0.44 * d'], ['0.16 * dp', '0.4 * d']], 'white'), post('conus', [['0.05 * dp', '0.39 * d'], ['0.12 * dp', '0.4 * d'], ['0.52 * dp', '0.15 * d'], ['0.52 * dp', '0.13 * d'], ['0.45 * dp', '0.13 * d']], 'black'), rods('korfspijl', about(6, (x, y) => [[`${x} * 0.415 * d`, `${y} * 0.415 * d`, '0.14 * dp'], [`${x} * 0.2 * d`, `${y} * 0.2 * d`, '0.6 * dp']]), '0.05 * d', 'zinc', 6), post('korf', [['0.55 * dp', 0], ['0.55 * dp', '0.2 * d'], ['0.58 * dp', '0.225 * d'], ['0.65 * dp', '0.225 * d'], ['0.65 * dp', 0]], 'zinc'), post('magneet', [['0.65 * dp', 0], ['0.65 * dp', '0.18 * d'], ['0.93 * dp', '0.18 * d'], ['0.93 * dp', 0]], 'black'), post('achterplaat', [['0.93 * dp', 0], ['0.93 * dp', '0.15 * d'], ['0.98 * dp', '0.15 * d'], ['0.98 * dp', '0.05 * d'], ['dp', '0.05 * d'], ['dp', 0]], 'zinc'),
  range(3).map((k) => set(`klem-${k + 1}`, { swing: 30 + 120 * k }, box(`klemvoet-${k + 1}`, ['0.435 * d', '0.47 * d'], [-7, 7], [0, '0.3 * dp'], 'white'), box(`klemlip-${k + 1}`, ['0.45 * d', '0.45 * d + 24'], [-6, 6], ['0.2 * dp', '0.2 * dp + 4'], 'dark'), rods(`klemschroef-${k + 1}`, [[['0.452 * d', 0, 2], ['0.452 * d', 0, '0.36 * dp']]], 4, 'chrome', 6))),
  set('klemmenplaats', { swing: 90 }, box('aansluitklem', ['0.18 * d', '0.18 * d + 16'], [-15, 15], ['0.68 * dp', '0.86 * dp'], 'green')), rods('kabel', [[[0, '0.18 * d + 14', '0.78 * dp'], [0, '0.18 * d + 60', '0.9 * dp']]], 6, 'black', 8),
], {
  types: [[100, 60], [130, 70], [300, 120]].map(([d, dp]) => type(`Luidspreker plafond Ø${d}`, `Ceiling loudspeaker Ø${d}`, { d, dp }, [`Ø${d}`, 'speaker', 'inbouwluidspreker'], `d${d}`)).concat([[165, 80], [200, 95], [273, 114]].map(([d, dp]) => ({ ...type(`Luidspreker plafond Ø${d}, zwart`, `Ceiling loudspeaker Ø${d}, black`, { d, dp }, [`Ø${d}`, 'speaker', 'zwart'], `d${d}-zwart`), colours: { ...DARKED('rand', 'rooster'), gaatjes: [0.3, 0.3, 0.31, 0.6] } }))),
  text: ['Ronde inbouwluidspreker voor in een plafond, met een geperforeerd rooster, een korf met magneet en drie klemmen.', 'Round recessed loudspeaker for a ceiling, with a perforated grille, a basket with a magnet and three clamps.'],
  note: [OWN, ['De vorm van de korf en de magneet is aangenomen.', 'The shape of the basket and the magnet is assumed.'], ['De gaatjes in het rooster zijn als donkere stippen getekend.', 'The holes in the grille are drawn as dark dots.']],
});
ENGLISH['De diameter en de inbouwdiepte'] = 'The diameter and the recessed depth';

const arc = (k, from, to) => range(9).map((i) => ((from + ((to - from) * i) / 8) * Math.PI) / 180).map((a) => [`-45 - ${Math.sin(a).toFixed(4)} * ${k} * 0.38 * d`, `${Math.cos(a).toFixed(4)} * ${k} * 0.4 * d`]);
const dome = better('64-communicatie', 'domecamera', 350, [
  post('voet', [[-34, 0], [-34, '0.485 * d'], [-31, 'd / 2'], [0, 'd / 2'], [0, 0]], 'white'), post('voetnaad', [[-35, 0], [-35, '0.47 * d'], [-34, '0.47 * d'], [-34, 0]], 'dark'), post('dekring', [[-45, '0.4 * d'], [-45, '0.44 * d'], [-43, '0.465 * d'], [-38, '0.485 * d'], [-35, '0.485 * d'], [-35, '0.4 * d']], 'white'), post('binnenplaat', [[-42, 0], [-42, '0.4 * d'], [-35, '0.4 * d'], [-35, 0]], 'black'),
  // The bowl is a thin shell of clear plastic; the camera inside can be aimed.
  when('bolkeuze', 'bo', post('bol', [...arc(1, 0, 89.9), ...arc(0.97, 0, 89.9).reverse()], 'pane')),
  set('draaiplaats', { swing: 'dr', dz: -48 }, post('draaischijf', [[-6, 0], [-6, '0.24 * d'], [6, '0.27 * d'], [6, 0]], 'dark'), both((s, i) => box(`draagarm-${i + 1}`, s > 0 ? ['0.15 * d', '0.175 * d'] : ['-0.175 * d', '-0.15 * d'], ['-0.05 * d', '0.05 * d'], ['-0.17 * d', 0], 'dark')),
    set('kijkplaats', { swing: 90, dz: '-0.13 * d' }, set('kijkhoek', { lean: 'hk - 90' }, post('camera', [['0.14 * d', 0], ['0.14 * d', '0.07 * d'], ['0.12 * d', '0.095 * d'], ['-0.09 * d', '0.095 * d'], ['-0.11 * d', '0.08 * d'], ['-0.11 * d', 0]], 'white'), post('lensrand', [['-0.11 * d', 0], ['-0.11 * d', '0.055 * d'], ['-0.15 * d', '0.05 * d'], ['-0.15 * d', '0.035 * d'], ['-0.125 * d', '0.03 * d'], ['-0.125 * d', 0]], 'black'), post('lens', [['-0.12 * d', 0], ['-0.12 * d', '0.031 * d'], ['-0.13 * d', '0.026 * d'], ['-0.137 * d', 0]], 'navy')))),
  // Lights for the night in the ring, screws and the cable upwards.
  rods('infraroodlamp', about(12, (x, y) => [[`${x} * 0.425 * d`, `${y} * 0.425 * d`, -45.6], [`${x} * 0.425 * d`, `${y} * 0.425 * d`, -44]]), '0.032 * d', 'black', 10), rods('ringschroef', about(3, (x, y) => [[`${x} * 0.492 * d`, `${y} * 0.492 * d`, -20], [`${x} * 0.5 * d`, `${y} * 0.5 * d`, -20]]), 6, 'chrome', 6), can('kabel', 0, 50, 7, 'black', { dx: '0.2 * d' }), can('kabeldoorvoer', 0, 8, 18, 'rubber', { dx: '0.2 * d' }),
], {
  parameters: [yes('bo', 'b_o', 'Bol tonen', 'Show the bowl'), slope('dr', 'α', 'Draaiing van de camera', 'Rotation of the camera', 0, -180, 180), slope('hk', 'β', 'Kijkhoek omlaag', 'Viewing angle downwards', 50, 0, 90)],
  types: [100, 140, 180, 200].map((d) => type(`Domecamera Ø${d}`, `Dome camera Ø${d}`, { d }, [`Ø${d}`, 'beveiligingscamera', 'bewakingscamera', 'cctv'], `d${d}`)).concat([120, 160].flatMap((d) => [type(`Domecamera Ø${d}, bol niet getekend`, `Dome camera Ø${d}, bowl not drawn`, { d, bo: false }, [`Ø${d}`, 'beveiligingscamera', 'bewakingscamera'], `d${d}-open`), { ...type(`Domecamera Ø${d}, zwart`, `Dome camera Ø${d}, black`, { d }, [`Ø${d}`, 'beveiligingscamera', 'zwart'], `d${d}-zwart`), colours: DARKED('voet', 'dekring') }, { ...type(`Domecamera Ø${d}, heldere bol`, `Dome camera Ø${d}, clear bowl`, { d }, [`Ø${d}`, 'beveiligingscamera', 'helder'], `d${d}-helder`), colours: { bol: [0.62, 0.76, 0.8, 0.05] } }])),
  text: ['Camera in een doorzichtige bol aan het plafond; de camera is te draaien en te kantelen.', 'Camera in a clear bowl on the ceiling; the camera can be turned and tilted.'],
  note: [OWN, ['Het plafond ligt op z = 0.', 'The ceiling is at z = 0.']],
});

export const FAMILIES = tidy([radiator, boiler, solar, tray, damper, elbow, offset, valve, copperTee, drain, drainBend, gully, duct, roundDuct, roundTee, roundCross, vav, silencer, splitter, extract, inline, extinguisher, smoke, heat, callPoint, bell, beacon, motion, emergency, exitSign, downlight, pack, outlet, lightSwitch, twoGang, stop, dryer, battery, wallSpeaker, ceilingSpeaker, dome]);
// The codes that the components have now; null where that is only the main group.
export const CODES = {
  radiator: '56.11.11', 'cv-ketel': '51.21', zonnepaneel: '61.11.5', kabelgoot: '61.32', 'brandklep-rechthoekig': null, 'bocht-rechthoekig-schoepen': null, 'sprong-rechthoekig': null, afsluiter: '53.1',
  't-stuk-koper': '53.1', afvoerbuis: '52.2', 'bocht-afvoer': '52.2', vloerput: '52.3', 'kanaal-rechthoekig': null, 'kanaal-rond': null, 't-stuk-rond': null, 'kruisstuk-rond': null,
  'vav-regelaar-rond': null, 'geluiddemper-rond': null, 'geluiddemper-rechthoekig': null, afzuigventiel: '57.31', buisventilator: '57.31', brandblusser: '65.13', rookmelder: '65.11', 'thermische-melder': '65.11',
  handbrandmelder: '65.11', brandbel: '65.11', flitslicht: '65.11', 'bewegingsmelder-wand': '65.21', noodverlichting: '63.2', vluchtrouteaanduiding: '63.2', downlight: '63.11', 'wandarmatuur-buiten': '63.1',
  wandcontactdoos: '62.2', schakelaar: '63.11', serieschakelaar: '62.1', noodstopschakelaar: null, handendroger: '62.2', thuisbatterij: '61.1', 'luidspreker-wand': '64.2', 'luidspreker-plafond': '64.2',
  domecamera: '64.31',
};
export { ENGLISH };
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-upgrade-services.mjs')) writeFamilies(FAMILIES);
