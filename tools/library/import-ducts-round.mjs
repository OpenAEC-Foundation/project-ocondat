// Makes round and flat oval ventilation ducts with their fittings, seals, lead-throughs and hangers,
// in the usual series of diameters and in several finishes. All shapes are our own examples.
//   node tools/library/import-ducts-round.mjs
// The axis of a duct is z = 0 and runs along x. A fitting has spigots with a rubber seal that slide
// into the duct; the plain simple ducts and fittings are in import-services and import-equipment.
import { box, flag, length, many, node, on, pose, size, slope, steep, tidy, whole, wide, yes } from './climate.mjs';
import { madeOf } from './import-cladding.mjs';
import { READ } from './import-cranes.mjs';
import { type, writeFamilies } from './import-library-parts.mjs';
import { rods } from './machines.mjs';
import { both, can, range, ware } from './paints.mjs';
import { bar, facing, loft, post, prism, ring, sideways, soft, upright } from './shapes.mjs';

// --- Sizes ------------------------------------------------------------------------------------
const D80 = [80, 100, 125, 150, 160, 180, 200, 224, 250, 280, 300, 315, 355, 400, 450, 500, 560, 600, 630, 710, 800, 900, 1000, 1120, 1250];
const upTo = (most, least = 80) => D80.filter((d) => d >= least && d <= most);
/** The usual steps of a duct run; the sizes in between are less common. */
const MAIN = [80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250];
const main = (most, least = 80) => MAIN.filter((d) => d >= least && d <= most);
const sheetOf = (d) => (d <= 315 ? 0.5 : d <= 560 ? 0.6 : d <= 800 ? 0.8 : d <= 1000 ? 1 : 1.2);
const D = size('d', 'd', 'Diameter', 'Diameter');
const D2 = size('d2', 'd_2', 'Diameter aftakking', 'Branch diameter');
const T = size('t', 't', 'Plaatdikte', 'Sheet thickness');
const L = (value = 1500, max = 6000, min = 200) => wide('L', 'L', 'Lengte', 'Length', value, min, max);
/** How far a spigot goes into the duct. */
const depth = (d) => `if(${d} > 630, 100, if(${d} > 315, 60, 40))`;

// --- Finishes ---------------------------------------------------------------------------------
/** A part with this material takes the material and the colour of the type. */
const M = '$finish';
const FINISHES = {
  verzinkt: { material: 'staal-thermisch-verzinkt', colour: [0.68, 0.7, 0.71, 0.4], nl: 'verzinkt', en: 'galvanised' },
  rvs: { material: 'staal-rvs', colour: [0.8, 0.82, 0.84, 0.2], nl: 'RVS', en: 'stainless steel' },
  aluminium: { material: 'metaal-aluminium', colour: [0.82, 0.84, 0.86, 0.3], nl: 'aluminium', en: 'aluminium' },
  zwart: { material: 'staal-gelakt', colour: [0.07, 0.07, 0.075, 0.45], nl: 'zwart', en: 'black' },
  wit: { material: 'staal-gelakt', colour: [0.92, 0.92, 0.91, 0.4], nl: 'wit', en: 'white' },
  pp: { material: 'kunststof-polypropeen', colour: [0.62, 0.62, 0.58, 0.5], nl: 'PP grijs', en: 'grey PP' },
  ppel: { material: 'kunststof-polypropeen', colour: [0.09, 0.09, 0.095, 0.5], nl: 'PP-el zwart, geleidend', en: 'black conductive PP' },
  pvc: { material: 'kunststof-pvc-hard', colour: [0.33, 0.35, 0.37, 0.4], nl: 'PVC-U donkergrijs', en: 'dark grey PVC-U' },
  hdpezwart: { material: 'kunststof-pe', colour: [0.08, 0.08, 0.085, 0.5], nl: 'zwart', en: 'black' },
  hdpeblauw: { material: 'kunststof-pe', colour: [0.13, 0.33, 0.62, 0.5], nl: 'blauw', en: 'blue' },
  hdpewit: { material: 'kunststof-pe', colour: [0.9, 0.91, 0.9, 0.5], nl: 'wit', en: 'white' },
  doekwit: { material: 'textiel', colour: [0.92, 0.92, 0.9, 0.95], nl: 'wit doek', en: 'white fabric' },
  doekgrijs: { material: 'textiel', colour: [0.5, 0.52, 0.54, 0.95], nl: 'grijs doek', en: 'grey fabric' },
  doekblauw: { material: 'textiel', colour: [0.12, 0.27, 0.52, 0.95], nl: 'blauw doek', en: 'blue fabric' },
  doekzwart: { material: 'textiel', colour: [0.07, 0.07, 0.075, 0.95], nl: 'zwart doek', en: 'black fabric' },
};
/** Paints that are only used here: material and colour. */
const PAINT = { wool: ['isolatie-steenwol', 0.76, 0.68, 0.45, 0.95], foil: ['metaal-aluminium', 0.9, 0.91, 0.92, 0.2], foam: ['kunststof', 0.13, 0.13, 0.14, 0.9], foampale: ['kunststof', 0.28, 0.29, 0.31, 0.9], hole: ['kunststof', 0.02, 0.02, 0.02, 0.9] };
const OWN = { name: 'OpenAEC', consulted: READ, use: 'Eigen maten als voorbeeld' };

/** A type in a finish. `extra` holds words of its own that go into the name. */
const made = ([nl, en], label, values, aliases, id, finish = 'verzinkt', extra) => ({ ...type([`${nl} ${label}`, extra?.[0], finish && finish !== 'verzinkt' ? FINISHES[finish].nl : ''].filter(Boolean).join(', '), [`${en} ${label}`, extra?.[1], finish && finish !== 'verzinkt' ? FINISHES[finish].en : ''].filter(Boolean).join(', '), values, aliases, `${id}${finish && finish !== 'verzinkt' ? `-${finish}` : ''}`), finish });
const round = (names, list, values, aliases, finish, extra, tail = '') => list.map((d) => made(names, `Ø${d}`, { d, t: sheetOf(d), ...values(d) }, [`Ø${d}`, String(d), ...aliases], `d${d}${tail}`, finish, extra));

/** One component of this file. The material of a type comes in as a choice, its colour on the parts that take it. */
function air(id, ifc, name, text, parameters, parts, types, { note = '', lod = 350, sources, ...more } = {}) {
  const used = [...new Set(types.map((t) => t.finish).filter(Boolean))];
  const materials = [...new Set(used.map((f) => FINISHES[f].material))];
  const choose = materials.length > 1;
  const taking = [];
  const painted = {};
  const nodes = parts.flat(9).filter(Boolean).map((n) => {
    const own = PAINT[n.inputs.find((i) => i.name === 'material')?.text];
    if (own) { painted[n.id.replace(/-\d+$/, '')] = own.slice(1); return { ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { ...i, text: own[0] } : i)) }; }
    if (!n.inputs.some((i) => i.name === 'material' && i.text === M)) return n;
    taking.push(n.id.replace(/-\d+$/, ''));
    return { ...n, inputs: n.inputs.map((i) => (i.name !== 'material' ? i : choose ? { name: 'material', expression: 'materiaal' } : { name: 'material', text: materials[0] })) };
  });
  const own = types.map(({ finish, ...t }) => ({ ...t, values: { ...t.values, ...(choose ? { materiaal: FINISHES[finish].material } : {}) }, ...(finish ? { colours: Object.fromEntries(taking.map((p) => [p, FINISHES[finish].colour])) } : {}) }));
  const family = ware(['57-luchtbehandeling', 'ventilation', '57.1', ifc, materials[0] ?? 'staal-thermisch-verzinkt', lod], id, name, text, [...parameters, ...(choose ? [{ ...madeOf(materials), name: 'materiaal' }] : [])], nodes, own, { note, read: false, sources: sources ?? [OWN], ...more, colours: painted });
  // A middle size shows best; the small and the large ones look out of proportion.
  return { ...family, preview: more.preview ?? (own.find((t) => t.values.d === 200) ?? own.find((t) => t.values.d === 250) ?? own[Math.floor(own.length / 3)]).id };
}

// --- Shapes -----------------------------------------------------------------------------------
const turn = (id, section, material, place = {}) => node(id, 'turn', { section, ...place }, { material });
/** A ring or tube about the x axis: from x0 to x1, between two radii. */
const tube = (id, x0, x1, inner, outer, material) => turn(id, [[x0, inner], [x1, inner], [x1, outer], [x0, outer]], material);
/** The bead where the duct stops; it grows with the diameter, so that it stays outside the facets of the body. */
const bead = (d) => `${d} / 2 + 2 + 0.004 * ${d}`;
/**
 * A spigot that points outwards from a place at the end of a fitting: a stop, a tube a little
 * narrower than the duct and a rubber ring with two lips.
 */
const mouth = (n, place, d = 'd', within) => {
  const [u, r] = [depth(d), `${d} / 2 - 1`];
  const a = `0.38 * ${u}`;
  return [pose(`eind-${n}`, place, within), on(`eind-${n}`,
    turn(`kraag-${n}`, [[-6, `${r} - t`], [u, `${r} - t`], [u, r], [0, r], [0, bead(d)], [-6, bead(d)]], M),
    turn(`rubber-${n}`, [[a, `${r} - 0.1`], [`${a} + 14`, `${r} - 0.1`], [`${a} + 13`, `${r} + 0.8`], [`${a} + 10`, `${d} / 2 + 1.5`], [`${a} + 8`, `${r} + 0.8`], [`${a} + 5`, `${r} + 0.8`], [`${a} + 3`, `${d} / 2 + 1.5`], [`${a} + 1`, `${r} + 0.8`]], 'rubber'))];
};
const LEFT = { lean: 180 };
/** The folded seam of a duct wound from strip of 137 mm: a flat ridge along a helix, n turns of p. */
const TURNS = [many('n', 'n', 'Aantal windingen', 'Number of turns'), length('p', 'p', 'Spoed van de naad', 'Pitch of the seam')];
const turns = (l) => [{ parameter: 'n', expression: `max(1, round((${l} - 8) / 137))` }, { parameter: 'p', expression: `(${l} - 8) / n` }];
const seam = (id, d, material = M, { l = 'L', dx = 0, within } = {}) => {
  const winding = node(id, 'spiral', { width: d, wire: 7, pitch: 'p', z0: 0, length: `${l} - 1`, flat: `1.5 + 0.004 * (${d})` }, { material, shape: 'round', ifc: 'IfcBuildingElementPart' });
  return [pose(`${id}-as`, { lean: -90, dx }, within), on(`${id}-as`, winding)];
};
/** The layers that follow a duct: wool round it and a jacket of foil. */
const FOIL = 'alu';

// --- Straight ducts ----------------------------------------------------------------------------
const SPIRAL = ['spiraalbuis', 'spirobuis', 'spiraalgefelst kanaal', 'SR', 'ventilatiebuis'];
const STRAIGHT = [
  air('spiraalkanaal-rond', 'IfcDuctSegment', ['Spiraalbuis', 'Spiral-wound duct'], ['Rond luchtkanaal, gewonden uit een strook plaat met een gefelste spiraalnaad.', 'Round air duct, wound from a strip of sheet with a folded spiral seam.'],
    [D, T, L(1500), ...TURNS], [tube('buis', 0, 'L', 'd / 2 - t', 'd / 2', M), seam('spiraalnaad', 'd')],
    [['verzinkt', D80], ['rvs', upTo(1000)], ['aluminium', upTo(630)], ['zwart', upTo(1000, 100)], ['wit', main(630, 100)]].flatMap(([f, list]) => round(['Spiraalbuis', 'Spiral duct'], list, () => ({}), [...SPIRAL, ...(f === 'zwart' || f === 'wit' ? ['zichtwerk', 'gepoedercoat'] : []), ...(f === 'rvs' ? ['304', '316', 'roestvast staal'] : [])], f)),
    { formulas: turns('L'), note: 'De naad ligt om de 137 mm, de gebruikelijke breedte van de strook.' }),
  air('spiraalkanaal-geisoleerd', 'IfcDuctSegment', ['Spiraalbuis met isolatie', 'Insulated spiral duct'], ['Spiraalbuis met een deken van minerale wol en een mantel van aluminiumfolie.', 'Spiral duct with a blanket of mineral wool and a jacket of aluminium foil.'],
    [D, T, size('i', 'i', 'Dikte isolatie', 'Insulation thickness'), L(1500, 6000, 600), wide('v', 'v', 'Vrij eind buis', 'Bare end of the duct', 80, 30, 200), ...TURNS],
    [tube('buis', 0, 'L', 'd / 2 - t', 'd / 2', M), seam('spiraalnaad', 'd'), tube('isolatie', 'v', 'L - v', 'd / 2 + 4 + 0.006 * d', 'd / 2 + i', 'wool'), tube('folie', 'v + 4', 'L - v - 4', 'd / 2 + i', 'd / 2 + i + 1.5', FOIL),
      // Tape over the ends and the joints of the foil.
      [0, 1].map((k) => tube(`kleefband-${k + 1}`, k ? 'L - v - 54' : 'v + 4', k ? 'L - v - 4' : 'v + 54', 'd / 2 + i + 1.4', 'd / 2 + i + 2.2 + 0.001 * d', 'foil')),
      box('langsnaad', ['v + 54', 'L - v - 54'], [-30, 30], ['d / 2 + i + 0.5', 'd / 2 + i + 2.6'], 'foil')],
    [25, 50].flatMap((i) => round(['Spiraalbuis geïsoleerd', 'Insulated spiral duct'], i === 25 ? upTo(1000) : upTo(1250, 100), () => ({ i }), [...SPIRAL, `${i} mm`, 'lamellendeken', 'folie'], 'verzinkt', [`isolatie ${i} mm`, `insulation ${i} mm`], `-i${i}`)),
    { formulas: turns('L') }),
  air('spiraalkanaal-dubbelwandig', 'IfcDuctSegment', ['Dubbelwandige spiraalbuis', 'Double-wall spiral duct'], ['Voorgeïsoleerd kanaal: een binnenbuis en een buitenmantel met minerale wol ertussen.', 'Pre-insulated duct: an inner duct and an outer jacket with mineral wool between them.'],
    [D, T, size('i', 'i', 'Dikte isolatie', 'Insulation thickness'), L(1500, 6000, 600), wide('v', 'v', 'Vrij eind binnenbuis', 'Bare end of the inner duct', 60, 0, 200), ...TURNS],
    [tube('binnenbuis', 0, 'L', 'd / 2 - t', 'd / 2', 'zinc'), tube('isolatie', 'v + 2', 'L - v - 2', 'd / 2', 'd / 2 + i - t', 'wool'), tube('mantel', 'v', 'L - v', 'd / 2 + i - t', 'd / 2 + i', M), seam('mantelnaad', 'd + 2 * i', M, { l: 'L - 2 * v', dx: 'v' }), [0, 1].map((k) => tube(`eindrand-${k + 1}`, k ? 'L - v - 12' : 'v', k ? 'L - v' : 'v + 12', 'd / 2 + i - 0.2', 'd / 2 + i + 3 + 0.004 * d', M))],
    [[25, main(800), 'verzinkt'], [50, main(1000), 'verzinkt'], [100, main(800, 160), 'verzinkt'], [50, main(630, 100), 'rvs'], [50, main(630, 100), 'zwart']].flatMap(([i, list, f]) => round(['Dubbelwandige buis', 'Double-wall duct'], list, () => ({ i }), ['dubbelwandig', 'voorgeïsoleerd', 'sandwichbuis', `${i} mm`], f, [`isolatie ${i} mm`, `insulation ${i} mm`], `-i${i}`)),
    { formulas: turns('L - 2 * v') }),
];


/** A line through the corners of a bend made of flat pieces: m mitres on the way round a circle of radius R. */
const mitres = (m, R = 'R', a = 'a') => range(m).map((i) => [`${R} / cos(${a} / ${2 * m}) * sin(${2 * i + 1} * ${a} / ${2 * m})`, `${R} - ${R} / cos(${a} / ${2 * m}) * cos(${2 * i + 1} * ${a} / ${2 * m})`]);
/** Where a bend from the origin ends, `more` further on. */
const bendEnd = (more = '0', R = 'R', a = 'a') => ({ dx: `${R} * sin(${a}) + (${more}) * cos(${a})`, dz: `${R} - ${R} * cos(${a}) + (${more}) * sin(${a})`, lean: a });
/** The folded or pressed ridge round a duct. */
const ridge = (id, at, d = 'd', w = 4, material = M) => turn(id, [[`${at} - ${w}`, `${d} / 2 - 1`], [`${at} + ${w}`, `${d} / 2 - 1`], [`${at} + ${w}`, `${d} / 2 + 1.5 + 0.006 * ${d}`], [`${at} - ${w}`, `${d} / 2 + 1.5 + 0.006 * ${d}`]], material);
/** Radius and angle of a bend. */
const R = size('R', 'R', 'Straal hartlijn', 'Radius of the centre line');
const A = steep('a', 'α', 'Hoek', 'Angle');
const deg = (a) => [`${a} graden`, `${a} degrees`];

// --- Foam and flexible ducts, plastic ----------------------------------------------------------
/** A hose: straight, a bend and straight again. `count` ribs go round in the bend and the straight parts have the same pitch. */
const HOSE = [wide('l1', 'l_1', 'Recht deel voor de bocht', 'Straight part before the bend', 350, 60, 3000), wide('l2', 'l_2', 'Recht deel na de bocht', 'Straight part after the bend', 250, 60, 3000), slope('a', 'α', 'Bochthoek', 'Angle of the bend', 90, 30, 150)];
const RIBS = [length('q', 'q', 'Steek van de ribben', 'Pitch of the ribs'), many('n1', 'n_1', 'Ribben voor de bocht', 'Ribs before the bend'), many('n2', 'n_2', 'Ribben na de bocht', 'Ribs after the bend')];
const ribs = (count, c = '0') => [{ parameter: 'q', expression: `R * a * 0.0174533 / ${count}` }, { parameter: 'n1', expression: `max(1, round((l1 - ${c}) / q))` }, { parameter: 'n2', expression: `max(1, round((l2 - ${c}) / q))` }];
const hosePath = (cut = '0') => [[`${cut} - l1`, 0], ['R * tan(a / 2)', 0], [`R * tan(a / 2) + (R * tan(a / 2) + l2 - ${cut}) * cos(a)`, `(R * tan(a / 2) + l2 - ${cut}) * sin(a)`]];
const hoseRibs = (id, d, high, count, material, cut = '0') => {
  const rib = (n) => turn(`${id}-${n}`, [['-0.32 * q', `${d} / 2 - 0.6`], ['0.32 * q', `${d} / 2 - 0.6`], [0, `${d} / 2 + ${high}`]], material);
  return [pose(`${id}-recht-a`, { countX: 'n1', stepX: `(l1 - ${cut}) / n1`, dx: `${cut} - l1 + (l1 - ${cut}) / n1 / 2` }), on(`${id}-recht-a`, rib(1)),
    range(count).map((k) => [pose(`${id}-boog-${k}`, bendEnd('0', 'R', `(a * ${(k + 0.5) / count})`)), on(`${id}-boog-${k}`, rib(k + 3))]),
    pose(`${id}-recht-b`, { countX: 'n2', stepX: `(l2 - ${cut}) / n2`, ...bendEnd(`(l2 - ${cut}) / n2 / 2`) }), on(`${id}-recht-b`, rib(2))];
};
/** What a hose is pushed over, with a band and its screw. */
const clamped = (n, place, d, out) => [pose(`aansluiting-${n}`, place), on(`aansluiting-${n}`, tube(`tuit-${n}`, -70, 60, `${d} / 2 - 1.8`, `${d} / 2 - 1`, 'zinc'), ridge(`tuitril-${n}`, 30, d, 3, 'zinc'), tube(`slangklem-${n}`, -42, -32, `${d} / 2`, `${d} / 2 + ${out}`, 'chrome'), box(`klemhuis-${n}`, [-45, -29], [-14, 14], [`${d} / 2 + ${out} - 1`, `${d} / 2 + ${out} + 9`], 'chrome'), rods(`klemschroef-${n}`, [[[-37, 14, `${d} / 2 + ${out} + 4`], [-37, 26, `${d} / 2 + ${out} + 4`]]], 8, 'steel', 6))];
const hoseEnds = (d, out) => [clamped(1, { dx: '-l1', lean: 180 }, d, out), clamped(2, bendEnd('l2'), d, out)];
const rounds = (names, list, values, aliases, finish, extra, tail = '') => list.map((d) => made(names, `Ø${d}`, { d, ...values(d) }, [`Ø${d}`, String(d), ...aliases], `d${d}${tail}`, finish, extra));

const PLASTIC_WALL = { 110: 3, 125: 3, 140: 3, 160: 3, 180: 3, 200: 3, 225: 3.5, 250: 3.5, 280: 4, 315: 5, 355: 5, 400: 6, 450: 6, 500: 8, 560: 8, 630: 10 };
const PLASTIC = Object.keys(PLASTIC_WALL).map(Number);
const SOCKET = (n, place) => [pose(`mof-as-${n}`, place), on(`mof-as-${n}`, turn(`mof-${n}`, [[-8, 'd / 2 - 0.5'], [0, 'd / 2 - 0.5'], [0, 'd / 2'], ['40 + 0.12 * d', 'd / 2'], ['40 + 0.12 * d', 'd / 2 + t + 1'], [-2, 'd / 2 + t + 1'], [-8, 'd / 2 + 1']], M), ridge(`lasril-${n}`, -8, 'd', 3))];
const SOFT = [
  air('kanaal-epp', 'IfcDuctSegment', ['Kanaal van EPP-schuim', 'EPP foam duct'], ['Licht en geïsoleerd kanaal van geschuimd polypropeen, met een insteekverbinding.', 'Light, insulated duct of expanded polypropylene, with a push-in joint.'],
    [D, size('i', 'i', 'Wanddikte', 'Wall thickness'), L(1000, 2000, 150)],
    [turn('buis', [[0, 'd / 2 + 0.5 * i'], [22, 'd / 2 + 0.5 * i'], [22, 'd / 2'], ['L + 20', 'd / 2'], ['L + 20', 'd / 2 + 0.5 * i - 0.6'], ['L', 'd / 2 + 0.5 * i - 0.6'], ['L', 'd / 2 + i'], [0, 'd / 2 + i']], 'foam'), [0, 1].map((k) => tube(`eindring-${k + 1}`, k ? 'L - 34' : 0, k ? 'L' : 34, 'd / 2 + i - 1', 'd / 2 + i + 5', 'foampale')),
      both((s, i) => box(`deelnaad-${i + 1}`, [34, 'L - 34'], [`${s} * (d / 2 + i) - 1.5`, `${s} * (d / 2 + i) + 1.5`], [-2, 2], 'foampale'))],
    [[15, [100, 125, 150, 160, 180, 200]], [25, [125, 150, 160, 180, 200, 250, 315]]].flatMap(([i, list]) => rounds(['EPP-kanaal', 'EPP duct'], list, () => ({ i }), ['EPP', 'schuimkanaal', 'WTW', 'geïsoleerd kanaal'], null, [`wand ${i} mm`, `wall ${i} mm`], `-w${i}`)), { preview: 'd160-w15' }),
  air('bocht-epp', 'IfcDuctFitting', ['Bocht van EPP-schuim', 'EPP foam bend'], ['Geïsoleerde bocht van geschuimd polypropeen met een mof aan beide einden.', 'Insulated bend of expanded polypropylene with a socket at both ends.'],
    [D, size('i', 'i', 'Wanddikte', 'Wall thickness'), A, R],
    [bar('bocht', [[-50, 0], ['R * tan(a / 2)', 0], ['R * tan(a / 2) + (R * tan(a / 2) + 50) * cos(a)', '(R * tan(a / 2) + 50) * sin(a)']], 'd + 2 * i', 'foam', { r: 'R', di: 'd' }), [{ dx: -50, lean: 180 }, bendEnd('50')].map((p, k) => [pose(`eind-${k + 1}`, p), on(`eind-${k + 1}`, tube(`mof-${k + 1}`, -36, 22, 'd / 2 + i - 1', 'd / 2 + i + 9', 'foampale'))])],
    [90, 45, 30, 15].flatMap((a) => rounds(['EPP-bocht', 'EPP bend'], a > 30 ? [125, 150, 160, 180, 200, 250] : [125, 160, 180], (d) => ({ i: 15, a, R: Math.round(0.75 * d + 20) }), ['EPP', 'WTW', `${a}°`], null, deg(a), `-${a}`)), { preview: 'd160-90' }),
  air('ventilatieslang-aluminium', 'IfcDuctSegment', ['Flexibele slang, aluminium', 'Flexible duct, aluminium'], ['Buigzame, geribbelde slang met een slangklem aan beide einden.', 'Bendable corrugated hose with a hose clamp at both ends.'],
    [D, ...HOSE, R, ...RIBS], [bar('slang', hosePath(), 'd', M, { r: 'R', di: 'd - 1' }), hoseRibs('ribbel', 'd', '1.2 + 0.016 * d', 24, M), hoseEnds('d', '3 + 0.016 * d')],
    [...rounds(['Flexibele slang', 'Flexible duct'], upTo(500), (d) => ({ R: d }), ['flexibele slang', 'flexslang', 'aluminium slang'], 'aluminium'), ...rounds(['Flexibele slang', 'Flexible duct'], [80, 100, 125, 150, 160, 200, 250, 315], (d) => ({ R: d }), ['semi-flexibel', 'starre flexslang'], 'rvs')], { formulas: ribs(24), preview: 'd160-aluminium', note: 'De ribben zijn als losse ringen getekend, minder fijn dan in het echt.' }),
  air('ventilatieslang-geisoleerd', 'IfcDuctSegment', ['Akoestische slang', 'Acoustic flexible duct'], ['Buigzame slang met minerale wol en een mantel van folie; de akoestische uitvoering heeft een geperforeerde binnenslang.', 'Bendable hose with mineral wool and a foil jacket; the acoustic version has a perforated inner hose.'],
    [D, size('i', 'i', 'Dikte isolatie', 'Insulation thickness'), flag('p', 'Geperforeerde binnenslang', 'Perforated inner hose'), ...HOSE.map((p) => (p.name === 'a' ? p : { ...p, minimum: 100 })), R, ...RIBS],
    [bar('binnenslang', hosePath(), 'd', 'foil', { r: 'R', di: 'd - 1' }), bar('wol', hosePath('55'), 'd + 2 * i - 1', 'wool', { r: 'R', di: 'd + 1' }), bar('mantel', hosePath('70'), 'd + 2 * i', FOIL, { r: 'R', di: 'd + 2 * i - 1' }), hoseRibs('plooi', '(d + 2 * i)', '0.9 + 0.012 * d', 24, FOIL, '70'), hoseEnds('d', '2.5'),
      range(2).map((k) => [pose(`gatrij-${k + 1}`, { dx: -4, countX: 'if(p, 3, 0)', stepX: -9 }, `aansluiting-${k + 1}`), on(`gatrij-${k + 1}`, rods(`perforatie-${k + 1}`, range(16).map((j) => (j * Math.PI) / 8).map((g) => [0.3, 0.9].map((o) => [0, `${Math.cos(g).toFixed(4)} * (d / 2 + ${o})`, `${Math.sin(g).toFixed(4)} * (d / 2 + ${o})`])), 4, 'hole', 6))])],
    [[25, true], [50, true], [25, false]].flatMap(([i, p]) => rounds(['Slang', 'Hose'], i === 50 ? [100, 125, 150, 160, 200, 250, 315, 400] : [80, 100, 125, 150, 160, 180, 200, 250, 315, 355, 400], (d) => ({ i, p, R: d + i }), p ? ['akoestische slang', 'flexslang', 'geluiddempende slang'] : ['isolatieslang', 'flexslang'], null, p ? [`akoestisch ${i} mm`, `acoustic ${i} mm`] : [`thermisch ${i} mm`, `thermal ${i} mm`], `${p ? '-akoestisch' : '-thermisch'}-${i}`)), { formulas: ribs(24, '70'), preview: 'd160-akoestisch-25' }),
  air('ventilatieslang-kunststof', 'IfcDuctSegment', ['Ventilatieslang van kunststof', 'Plastic ventilation hose'], ['Geribbelde slang met een gladde binnenkant voor ventilatie van woningen, in de vloer of het plafond.', 'Corrugated hose with a smooth inside for home ventilation, in the floor or the ceiling.'],
    [D, ...HOSE.map((p) => (p.name === 'a' ? p : { ...p, default: { number: 200 }, maximum: 1500 })), R, ...RIBS], [bar('slang', hosePath(), '0.92 * d', M, { r: 'R', di: '0.82 * d' }), hoseRibs('ribbel', '(0.92 * d)', '0.04 * d', 36, M),
      [{ dx: '-l1', lean: 180 }, bendEnd('l2')].map((p, k) => [pose(`eind-${k + 1}`, p), on(`eind-${k + 1}`, turn(`afdichtring-${k + 1}`, [[-18, '0.45 * d'], [-10, '0.45 * d'], [-10, 'd / 2 + 1.5'], [-18, 'd / 2 + 1.5']], 'rubber'))])],
    ['hdpezwart', 'hdpeblauw', 'wit'].flatMap((f) => rounds(['Ventilatieslang', 'Ventilation hose'], f === 'wit' ? [75, 90] : [63, 75, 90, 110, 125], (d) => ({ R: Math.round(2 * d) }), ['HDPE slang', 'balansventilatie', 'WTW slang', 'verdeelkast'], f).map((t) => (f === 'wit' ? { ...t, finish: 'hdpewit' } : t))), { formulas: ribs(36), preview: 'd90-hdpeblauw', note: 'De ribben zijn als losse ringen getekend, minder fijn dan in het echt.' }),
  air('kanaal-kunststof-rond', 'IfcDuctSegment', ['Kunststof kanaal, rond', 'Plastic duct, round'], ['Buis voor agressieve lucht uit laboratoria, zwembaden en industrie, met een gelaste mof.', 'Pipe for corrosive air from laboratories, swimming pools and industry, with a welded socket.'],
    [D, size('t', 't', 'Wanddikte', 'Wall thickness'), L(1500, 6000, 200), yes('m', 'm', 'Mof aan het eind', 'Socket at the end')],
    [tube('buis', 0, 'L', 'd / 2 - t', 'd / 2', M), pose('mof-as', { dx: 'L', countX: 'if(m, 1, 0)' }), SOCKET(1, {}).slice(1).flat().map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'pose' ? { ...i, from: 'mof-as.pose' } : i)) }))],
    [['pp', PLASTIC], ['pvc', PLASTIC.filter((d) => d <= 500)], ['ppel', PLASTIC.filter((d) => d <= 400)]].flatMap(([f, list]) => rounds(['Kunststof kanaal', 'Plastic duct'], list, (d) => ({ t: PLASTIC_WALL[d] }), ['PP', 'PVC', 'zuurkast', 'chemische afzuiging', 'corrosievast'], f)), { preview: 'd200-pp' }),
  air('bocht-kunststof-rond', 'IfcDuctFitting', ['Bocht van kunststof, rond', 'Plastic duct bend, round'], ['Gladde bocht met een mof aan beide einden, voor agressieve lucht.', 'Smooth bend with a socket at both ends, for corrosive air.'],
    [D, size('t', 't', 'Wanddikte', 'Wall thickness'), A, R],
    [bar('bocht', [[-10, 0], ['R * tan(a / 2)', 0], ['R * tan(a / 2) + (R * tan(a / 2) + 10) * cos(a)', '(R * tan(a / 2) + 10) * sin(a)']], 'd', M, { r: 'R', di: 'd - 2 * t' }), SOCKET(1, { dx: -10, lean: 180 }), SOCKET(2, bendEnd('10'))],
    [['pp', 90, PLASTIC], ['pp', 45, PLASTIC.filter((d) => d <= 400)], ['pvc', 90, PLASTIC.filter((d) => d <= 400)], ['pvc', 45, PLASTIC.filter((d) => d <= 250)]].flatMap(([f, a, list]) => rounds(['Kunststof bocht', 'Plastic bend'], list, (d) => ({ t: PLASTIC_WALL[d], a, R: d }), ['PP', 'PVC', 'zuurkast', `${a}°`], f, deg(a), `-${a}`)), { preview: 'd200-90-pp' }),
];

/** A rail of aluminium along x that carries a fabric duct, its middle at y, its underside at z. */
const rail = (n, y, z) => prism(`rail-${n}`, [[[-11, -9], [-3, -9], [-3, -6], [-8, -6], [-8, 6], [8, 6], [8, -6], [3, -6], [3, -9], [11, -9], [11, 9], [-11, 9]]], 0, 'L', 'alu', y, z);
const FABRICS = ['doekwit', 'doekgrijs', 'doekblauw', 'doekzwart'];
const outlets = (angles) => [pose('uitblaas', { countX: 'round((L - 300) / 150)', stepX: '(L - 300) / max(1, round((L - 300) / 150))', dx: 200 }), on('uitblaas', rods('opening', angles.map((g) => (g * Math.PI) / 180).map((g) => [0.3, 1.6].map((o) => [0, `${Math.sin(g).toFixed(4)} * (d / 2 + ${o})`, `0 - ${Math.cos(g).toFixed(4)} * (d / 2 + ${o})`])), 'min(40, 14 + 0.02 * d)', 'hole', 12))];
const FABRIC = [
  air('textielkanaal', 'IfcDuctSegment', ['Textielkanaal, rond', 'Fabric duct, round'], ['Luchtkanaal van doek aan een rail, dat de lucht door rijen openingen verdeelt.', 'Air duct of fabric on a rail that spreads the air through rows of openings.'],
    [D, L(3000, 25000, 800)],
    [turn('doek', [[0, 'd / 2 - 1.5'], ['L - 1.5', 'd / 2 - 1.5'], ['L - 1.5', 0], ['L', 0], ['L', 'd / 2'], [0, 'd / 2']], M), pose('ritsen', { countX: 'max(1, round(L / 3000 - 0.2))', stepX: 3000, dx: 'min(1500, L / 2)' }), on('ritsen', tube('rits', -9, 9, 'd / 2 - 0.5', 'd / 2 + 1.5 + 0.004 * d', 'coated')), tube('eindnaad', 'L - 14', 'L + 1', 'd / 2 - 0.5', 'd / 2 + 1.5 + 0.004 * d', 'coated'),
      tube('aansluitkraag', -80, 50, 'd / 2 - 3.5', 'd / 2 - 2', 'zinc'), tube('spanband', 14, 40, 'd / 2 - 0.5', 'd / 2 + 2 + 0.004 * d', 'coated'), box('gesp', [12, 42], [-22, 22], ['-d / 2 - 12 - 0.004 * d', '-d / 2'], 'chrome'),
      rail(1, 0, 'd / 2 + 50'), pose('haken', { countX: 'round((L - 200) / 400) + 1', stepX: '(L - 200) / round((L - 200) / 400)', dx: 100 }), on('haken', box('schuiver', [-14, 14], [-6, 6], ['d / 2 + 38', 'd / 2 + 47'], 'pale'), rods('haak', [[[0, 0, 'd / 2 - 1'], [0, 0, 'd / 2 + 40']]], 6, 'pale', 8), box('lus', [-22, 22], [-3, 3], ['d / 2 - 3', 'd / 2 + 14'], M)),
      pose('kabels', { countX: 'round((L - 200) / 1500) + 1', stepX: '(L - 200) / round((L - 200) / 1500 + 0.499)', dx: 100 }), on('kabels', can('staalkabel', 'd / 2 + 59', 'd / 2 + 350', 4, 'steel'), box('railklem', [-20, 20], [-14, 14], ['d / 2 + 57', 'd / 2 + 63'], 'chrome')), outlets([50, 35, -35, -50])],
    FABRICS.flatMap((f, k) => rounds(['Textielkanaal', 'Fabric duct'], k ? [250, 315, 400, 500, 630, 800] : [200, 250, 315, 355, 400, 450, 500, 560, 630, 710, 800, 900, 1000, 1250], () => ({}), ['luchtslang', 'textiele luchtslang', 'doekkanaal', 'luchtverdeelslang', 'airsock'], f)), { preview: 'd400-doekblauw', note: 'De openingen staan om de 150 mm; het aantal en de maat volgen uit de berekening van de luchtverdeling.' }),
  air('textielkanaal-halfrond', 'IfcDuctSegment', ['Textielkanaal, halfrond', 'Fabric duct, half round'], ['Half rond kanaal van doek, vlak tegen het plafond aan twee rails.', 'Half-round air duct of fabric, flat against the ceiling on two rails.'],
    [D, L(3000, 25000, 800)],
    [(() => { const half = (r) => range(17).map((i) => Math.PI + (i * Math.PI) / 16).map((g) => [`${Math.cos(g).toFixed(5)} * (${r})`, `${Math.sin(g).toFixed(5)} * (${r}) - 22`]); return [sideways('doek', [[...half('d / 2'), ['d / 2', -20], ['-d / 2', -20]], [...half('d / 2 - 1.5')].reverse()], 0, 'L - 2', M), sideways('einddoek', [half('d / 2')], 'L - 2', 2, M), sideways('aansluitkraag', [half('d / 2 - 2'), [...half('d / 2 - 4').map(([y, z]) => [y, `min(-24, ${z})`])].reverse()], -80, 130, 'zinc'), sideways('spanband', [[...half('d / 2 + 3'), ...half('d / 2 - 0.5').reverse()]], 14, 26, 'coated'), [0, 1].map((k) => sideways(`rits-${k + 1}`, [[...half('d / 2 + 2'), ...half('d / 2 - 0.5').reverse()]], k ? 'L - 14' : 'L / 2 - 9', 16, 'coated'))]; })(),
      both((s, i) => rail(i + 1, `${s} * (d / 2 - 12)`, -10)), pose('uitblaas', { countX: 'round((L - 300) / 150)', stepX: '(L - 300) / max(1, round((L - 300) / 150))', dx: 200 }), on('uitblaas', rods('opening', [55, 40, -40, -55].map((g) => (g * Math.PI) / 180).map((g) => [0.3, 1.6].map((o) => [0, `${Math.sin(g).toFixed(4)} * (d / 2 + ${o})`, `0 - 22 - ${Math.cos(g).toFixed(4)} * (d / 2 + ${o})`])), 'min(40, 14 + 0.02 * d)', 'hole', 12))],
    FABRICS.slice(0, 3).flatMap((f, k) => rounds(['Textielkanaal halfrond', 'Half-round fabric duct'], k ? [400, 500, 630, 800] : [315, 400, 500, 630, 800, 1000, 1250], () => ({}), ['luchtslang', 'halfronde luchtslang', 'textiele luchtslang'], f)), { preview: 'd500-doekgrijs', note: 'Het plafond ligt op z = 0. De openingen staan om de 150 mm; het aantal en de maat volgen uit de berekening van de luchtverdeling.' }),
];

// --- Bends -------------------------------------------------------------------------------------
/** The number of pieces of a segment bend, so that each mitre turns at most 30 degrees. */
const pieces = { 15: 2, 30: 3, 45: 3, 60: 4, 90: 5 };
const segmentBend = (m, within) => { const p = mitres(m); return [bar(`bocht-${m}`, [[0, 0], ...p, ['R * sin(a)', 'R - R * cos(a)']], 'd', M, { di: 'd - 2 * t' }), p.map(([dx, dz], i) => { const at = `naad-plek-${10 * m + i}`; return [pose(at, { dx, dz, lean: `a * ${(i + 0.5) / m}` }, within), on(at, ridge(`naad-${10 * m + i}`, 0))]; })]; };
const BENDS = [
  air('bocht-segment-rond', 'IfcDuctFitting', ['Segmentbocht, rond', 'Segment bend, round'], ['Bocht uit gefelste segmenten van plaat, met rubberringen aan beide einden.', 'Bend of folded segments of sheet, with rubber seals at both ends.'],
    [D, T, A, R, { ...whole('ns', 'n_s', 'Aantal segmenten', 'Number of segments', 5, 2, 5), role: 'fixed', default: undefined }],
    [[1, 2, 3, 4].map((m) => [pose(`uitvoering-${m}`, { countX: `if(ns == ${m + 1}, 1, 0)` }), on(`uitvoering-${m}`, segmentBend(m, `uitvoering-${m}`))]), mouth(1, LEFT), mouth(2, bendEnd())],
    [[90, 1, D80, 'verzinkt'], [90, 1.5, main(800, 100), 'verzinkt'], [60, 1, main(630, 100), 'verzinkt'], [45, 1, main(1250), 'verzinkt'], [30, 1, main(1000, 100), 'verzinkt'], [15, 1, main(630, 100), 'verzinkt'], [90, 1, main(400, 100), 'rvs'], [90, 1, main(400, 100), 'zwart'], [45, 1, main(400, 100), 'rvs'], [45, 1, main(400, 100), 'zwart']].flatMap(([a, k, list, f]) => round(['Segmentbocht', 'Segment bend'], list, (d) => ({ a, R: k * d, ns: a === 90 && d < 125 ? 4 : pieces[a] }), ['segmentbocht', 'spirobocht', `${a}°`, `R=${k}D`], f, [`${a} graden, R = ${String(k).replace('.', ',')}D`, `${a} degrees, R = ${k}D`], `-${a}${k > 1 ? '-r15' : ''}`)), { preview: 'd200-90' }),
  air('bocht-geperst-rond', 'IfcDuctFitting', ['Geperste bocht, rond', 'Pressed bend, round'], ['Gladde bocht uit twee geperste schalen met een lasnaad, met rubberringen aan beide einden.', 'Smooth bend of two pressed shells with a welded seam, with rubber seals at both ends.'],
    [D, T, A, R],
    [bar('bocht', [[0, 0], ['R * tan(a / 2)', 0], ['R * sin(a)', 'R - R * cos(a)']], 'd', M, { r: 'R', di: 'd - 2 * t' }), [['R + d / 2', '-d / 2'], ['R - d / 2', 'd / 2']].map(([r, z], k) => bar(`lasnaad-${k + 1}`, [[0, z], [`(${r}) * tan(a / 2)`, z], [`(${r}) * sin(a)`, `R - (${r}) * cos(a)`]], '2.5 + 0.008 * d', M, { r })), mouth(1, LEFT), mouth(2, bendEnd())],
    [90, 60, 45, 30, 15].flatMap((a) => round(['Geperste bocht', 'Pressed bend'], upTo(a === 60 ? 250 : 315), (d) => ({ a, R: d }), ['gladde bocht', 'dieptrekbocht', `${a}°`], 'verzinkt', deg(a), `-${a}`)), { preview: 'd160-90' }),
  air('bocht-condens-rond', 'IfcDuctFitting', ['Bocht met condensafvoer, rond', 'Bend with a condensate drain, round'], ['Segmentbocht onder een stijgkanaal, met een lekbak en een afvoer op het laagste punt.', 'Segment bend below a riser, with a drip cup and a drain at its lowest point.'],
    [D, T, A, R, size('da', 'd_a', 'Diameter afvoer', 'Drain diameter'), length('e', 'e', 'Lengte recht deel', 'Length of the straight part')],
    [bar('bocht', [['-e', 0], ...mitres(4), ['R * sin(a)', 'R - R * cos(a)']], 'd', M, { di: 'd - 2 * t' }), mitres(4).map(([dx, dz], i) => [pose(`naad-plek-${i}`, { dx, dz, lean: `a * ${(i + 0.5) / 4}` }), on(`naad-plek-${i}`, ridge(`naad-${i + 1}`, 0))]),
      post('lekbak', [['-d / 2 - 45', 'da / 2 - 1.5'], ['-d / 2 - 45', 'da / 2'], ['-d / 2 - 26', '0.2 * d + 8'], ['-0.44 * d', '0.2 * d + 8'], ['-0.44 * d', '0.2 * d + 6.5'], ['-d / 2 - 25', '0.2 * d + 6.5'], ['-d / 2 - 43', 'da / 2 - 1.5']], M, { dx: '-e / 2' }), post('afvoerstomp', [['-d / 2 - 110', 'da / 2 - 1.5'], ['-d / 2 - 110', 'da / 2'], ['-d / 2 - 43', 'da / 2'], ['-d / 2 - 43', 'da / 2 - 1.5']], M, { dx: '-e / 2' }), post('wartel', [['-d / 2 - 92', 'da / 2 - 0.5'], ['-d / 2 - 92', 'da / 2 + 5'], ['-d / 2 - 70', 'da / 2 + 5'], ['-d / 2 - 70', 'da / 2 - 0.5']], 'dark', { dx: '-e / 2' }), mouth(1, { dx: '-e', lean: 180 }), mouth(2, bendEnd())],
    ['verzinkt', 'rvs'].flatMap((f) => round(['Condensbocht', 'Condensate bend'], main(f === 'rvs' ? 630 : 1000, 125), (d) => ({ a: 90, R: d, da: d < 315 ? 32 : 40 }), ['lekbakbocht', 'condensafvoer', 'bocht met sifon', 'keukenafzuiging'], f)), { formulas: [{ parameter: 'e', expression: '0.4 * d + 80' }], note: 'De afvoer krijgt een sifon; die is niet getekend.' }),
  air('sprong-bochten-rond', 'IfcDuctFitting', ['Sprong van twee segmentbochten', 'Offset of two segment bends'], ['Twee gelijke segmentbochten met een recht stuk ertussen, om een balk of leiding heen.', 'Two equal segment bends with a straight piece in between, round a beam or a pipe.'],
    [D, T, A, R, wide('v', 'v', 'Gewenste verspringing', 'Wanted offset', 400, 50, 5000), length('m', 'm', 'Lengte tussenstuk', 'Length of the middle piece'), length('w', 'w', 'Werkelijke verspringing', 'Actual offset'), length('X', 'X', 'Lengte van de sprong', 'Length of the offset')],
    [bar('sprong', [[0, 0], ...mitres(2), ...mitres(2).map(([x, z]) => [`X - ${x}`, `w - (${z})`]).reverse(), ['X', 'w']], 'd', M, { di: 'd - 2 * t' }),
      mitres(2).map(([dx, dz], i) => [[1, { dx, dz }], [3, { dx: `X - ${dx}`, dz: `w - (${dz})` }]].map(([k, at]) => [pose(`naad-plek-${k + i}`, { ...at, lean: `a * ${(i + 0.5) / 2}` }), on(`naad-plek-${k + i}`, ridge(`naad-${k + i}`, 0))])),
      pose('tussenstuk', { ...bendEnd('m / 2') }), on('tussenstuk', both((s, i) => ridge(`koppelril-${i + 1}`, `${9 * s}`))), mouth(1, LEFT), mouth(2, { dx: 'X', dz: 'w' })],
    [30, 45, 60].flatMap((a) => round(['Sprong', 'Offset'], main(a === 45 ? 800 : 500, 100), (d) => ({ a, R: d }), ['etagestuk', 'S-bocht', 'verspringing', `2 x ${a}°`], 'verzinkt', [`2 x ${a} graden`, `2 x ${a} degrees`], `-${a}`)),
    { formulas: [{ parameter: 'm', expression: 'max(50, (v - 2 * R * (1 - cos(a))) / sin(a))' }, { parameter: 'w', expression: '2 * R * (1 - cos(a)) + m * sin(a)' }, { parameter: 'X', expression: '2 * R * sin(a) + m * cos(a)' }], note: 'Is de gewenste verspringing kleiner dan met deze bochten kan, dan geldt de kleinste maat die past.' }),
];


// --- Branches ----------------------------------------------------------------------------------
/** Every pair of a main duct with a branch, `steps` sizes or fewer below it. */
const pairs = (list, steps, from = 1) => list.flatMap((d, i) => range(steps).map((k) => [d, list[i - from - k]])).filter(([, d2]) => d2);
const branched = (names, list, values, aliases, finish, extra, tail = '') => list.map(([d, d2]) => made(names, `Ø${d} / Ø${d2}`, { d, d2, t: sheetOf(d), ...values(d, d2) }, [`${d}/${d2}`, `${d}-${d2}`, ...aliases], `d${d}-${d2}${tail}`, finish, extra));
/** Along the axis of a branch at an angle a: where its wall is clear of the main duct. */
const clear = (more, d2 = 'd2') => `(d / 2 + ${d2} / 2 * cos(a)) / sin(a) + ${more}`;
const HOST = yes('k', 'k', 'Stuk hoofdkanaal tonen', 'Show a piece of the main duct');
/** A sheet that lies on a round duct, between two places across it, from x0 over a length. */
const curved = (id, y0, y1, x0, l, material, { r = 'd / 2', t = 1, n = 8 } = {}) => {
  const at = (i, o) => { const y = `(${y0} + ${i / n} * (${y1} - (${y0})))`; const f = `((${r} + ${o}) / (${r}))`; return [`${y} * ${f}`, `sqrt((${r}) * (${r}) - ${y} * ${y}) * ${f}`]; };
  return sideways(id, [[...range(n + 1).map((i) => at(i, 0)), ...range(n + 1).map((i) => at(n - i, t))]], x0, l, material);
};
/** Where a saddle plate starts and ends along the main duct. */
const [PLATE0, PLATE1] = ['(d / 2 * cos(a) - d2 / 2) / sin(a) - w', '(d / 2 * cos(a) + d2 / 2) / sin(a) + w'];
const LAY = ['zadelstuk', 'aftakking', 'inzadelstuk', 'spirozadel'];
const BRANCHES = [
  air('zadelstuk-rond', 'IfcDuctFitting', ['Zadelstuk, rond', 'Saddle branch, round'], ['Aftakking met een gebogen voetplaat die op een bestaand rond kanaal wordt geschroefd.', 'Branch with a curved base plate that is screwed onto an existing round duct.'],
    [D, D2, T, A, HOST, length('w', 'w', 'Rand van de voetplaat', 'Rim of the base plate'), length('yr', 'y_r', 'Halve breedte voetplaat', 'Half the width of the base plate')],
    [pose('hoofd', { countX: 'if(k, 1, 0)' }), on('hoofd', tube('kanaal', `${PLATE0} - 90`, `${PLATE1} + 90`, 'd / 2 - t', 'd / 2', 'zinc')),
      curved('zadel', '0 - yr', 'yr', PLATE0, `${PLATE1} - (${PLATE0})`, M, { t: 1.2, n: 14 }), pose('tak', { lean: 'a' }), on('tak', tube('aftakking', '(min(sqrt(d * d - d2 * d2) / 2, d / 2 - d2 / 2 * cos(a)) - 4) / sin(a)', clear(28), 'd2 / 2 - t', 'd2 / 2', M)), mouth(1, { dx: `(${clear(28)}) * cos(a)`, dz: `(${clear(28)}) * sin(a)`, lean: 'a' }, 'd2'),
      // Screws through the corners of the plate and halfway its sides.
      rods('schroef', both((s) => [`${PLATE0} + 10`, `(${PLATE0} + ${PLATE1}) / 2`, `${PLATE1} - 10`].map((x) => [0, 5].map((o) => { const y = `${s} * (yr - 10) * (1 + ${o} / (d / 2))`; return [x, y, `sqrt(d * d / 4 - (yr - 10) * (yr - 10)) * (1 + ${o} / (d / 2))`]; }))).flat(), 8, 'steel', 6)],
    [[90, 4, main(1250, 80), 'verzinkt'], [45, 3, main(800, 80), 'verzinkt'], [90, 2, main(400, 80), 'rvs']].flatMap(([a, steps, list, f]) => branched(['Zadelstuk', 'Saddle'], pairs(list, steps), () => ({ a }), [...LAY, `${a}°`], f, deg(a), `-${a}`)),
    { formulas: [{ parameter: 'w', expression: 'min(40, 15 + 0.12 * d2)' }, { parameter: 'yr', expression: 'min(d2 / 2 + w, 0.485 * d)' }], preview: 'd315-160-90', note: 'Het getoonde stuk hoofdkanaal hoort er niet bij en kan uit. De opening onder de aftakking is niet getekend.' }),
  air('t-stuk-verloop-rond', 'IfcDuctFitting', ['T-stuk met verloop, rond', 'Reducing tee, round'], ['T-stuk waarvan het doorgaande kanaal na de aftakking kleiner wordt.', 'Tee whose main duct gets smaller after the branch.'],
    [D, D2, size('d3', 'd_3', 'Kleine diameter', 'Small diameter'), T, length('x', 'x', 'Halve lengte romp', 'Half the length of the body'), length('lv', 'l_v', 'Lengte verloop', 'Length of the reducer')],
    [node('romp', 'tee', { x0: '-x', x1: 'x', d: 'd', di: 'd - 2 * t', db: 'd2', dbi: 'd2 - 2 * t', angle: 90, length: 'd / 2 + 25' }, { material: M }), turn('verloop', [['x', 'd / 2 - t'], ['x + lv', 'd3 / 2 - t'], ['x + lv + 12', 'd3 / 2 - t'], ['x + lv + 12', 'd3 / 2'], ['x + lv', 'd3 / 2'], ['x', 'd / 2']], M), ridge('naad-1', 'x'), mouth(1, { dx: '-x', lean: 180 }), mouth(2, { dx: 'x + lv + 12' }, 'd3'), mouth(3, { dz: 'd / 2 + 25', lean: 90 }, 'd2')],
    pairs(main(1250), 3).flatMap(([d, d3]) => { const less = MAIN[MAIN.indexOf(d3) - 1]; return [d3, less].filter(Boolean).filter((d2) => d3 / d > 0.45).map((d2) => made(['T-stuk met verloop', 'Reducing tee'], `Ø${d} / Ø${d3} / Ø${d2}`, { d, d2, d3, t: sheetOf(d) }, [`${d}/${d3}/${d2}`, 'reducerend T-stuk', 'verloop-T-stuk'], `d${d}-${d3}-${d2}`)); }),
    { formulas: [{ parameter: 'x', expression: 'd2 / 2 + 30' }, { parameter: 'lv', expression: 'max(30, 0.9 * (d - d3))' }], preview: 'd250-200-160', note: 'De laatste maat in de naam is de aftakking.' }),
  air('t-stuk-dubbel-rond', 'IfcDuctFitting', ['Dubbel T-stuk, rond', 'Double tee, round'], ['Doorgaand kanaal met twee kleinere aftakkingen tegenover elkaar, haaks of onder 45 graden.', 'Through duct with two smaller branches opposite each other, square or at 45 degrees.'],
    [D, D2, T, A, length('x0', 'x_0', 'Begin van de romp', 'Start of the body'), length('x1', 'x_1', 'Eind van de romp', 'End of the body'), length('s', 's', 'Lengte van een tak', 'Length of a branch')],
    [node('romp', 'tee', { x0: 'x0', x1: 'x1', d: 'd', di: 'd - 2 * t', db: 'd2', dbi: 'd2 - 2 * t', angle: 'a', length: 's', both: '1 > 0' }, { material: M }), mouth(1, { dx: 'x0', lean: 180 }), mouth(2, { dx: 'x1' }), mouth(3, { dx: 's * cos(a)', dz: 's * sin(a)', lean: 'a' }, 'd2'), mouth(4, { dx: 's * cos(a)', dz: '-s * sin(a)', lean: '-a' }, 'd2')],
    [90, 45].flatMap((a) => branched(['Dubbel T-stuk', 'Double tee'], pairs(main(a === 90 ? 1250 : 800), 3), () => ({ a }), ['kruisstuk', 'dubbele aftakking', `${a}°`], 'verzinkt', deg(a), `-${a}`)),
    { formulas: [{ parameter: 'x0', expression: '(d / 2 * cos(a) - d2 / 2) / sin(a) - 30' }, { parameter: 'x1', expression: '(d / 2 * cos(a) + d2 / 2) / sin(a) + 30' }, { parameter: 's', expression: clear(25) }], preview: 'd250-160-90' }),
  air('broekstuk-rond', 'IfcDuctFitting', ['Broekstuk, rond', 'Y-piece, round'], ['Splitsing van een rond kanaal in twee gelijke schuine takken.', 'Split of a round duct into two equal slanted legs.'],
    [D, D2, T, steep('a', 'α', 'Hoek van elke tak', 'Angle of each leg'), length('s', 's', 'Recht deel van een tak', 'Straight part of a leg')],
    [both((k, i) => { const x = 'd * tan(a / 2)'; return node(`been-${i + 1}`, 'horn', { path: [[0, 0], [x, 0], [`${x} + (${x} + s) * cos(a)`, `${k} * (${x} + s) * sin(a)`]], d: 'd', di: 'd - 2 * t', dEnd: 'd2', diEnd: 'd2 - 2 * t', r: 'd' }, { material: M, ifc: 'IfcBuildingElementPart' }); }), tube('inloop', -30, 2, 'd / 2 - t', 'd / 2 + 0.3', M), ridge('naad-1', -2),
      mouth(1, { dx: -30, lean: 180 }), both((k, i) => mouth(i + 2, { dx: 'd * sin(a) + s * cos(a)', dz: `${k} * (d - d * cos(a) + s * sin(a))`, lean: `${k} * a` }, 'd2'))],
    [30, 45].flatMap((a) => branched(['Broekstuk', 'Y-piece'], pairs(main(a === 30 ? 1000 : 630), 3, 0).filter(([d, d2]) => d2 < d || d <= 400), () => ({ a }), ['Y-stuk', 'splitsing', 'bifurcatie', `${2 * a}°`], 'verzinkt', [`2 x ${a} graden`, `2 x ${a} degrees`], `-${a}`)),
    { formulas: [{ parameter: 's', expression: 'max(30, (0.52 * d2 + 25 - d * (1 - cos(a))) / sin(a))' }], preview: 'd250-160-30', note: 'De twee takken overlappen elkaar vlak na de splitsing; aan de binnenkant is dat te zien.' }),
];

// --- Reducers, couplings and ends --------------------------------------------------------------
const JOINTS = [
  air('verloop-lang-rond', 'IfcDuctFitting', ['Lang verloopstuk, rond', 'Long reducer, round'], ['Verloop met een flauwe helling op één hartlijn, voor weinig weerstand en geluid.', 'Reducer with a gentle slope on one centre line, for little resistance and noise.'],
    [D, D2, T, length('l', 'l', 'Lengte verloop', 'Length of the taper')],
    [turn('verloop', [[-20, 'd / 2 - t'], [0, 'd / 2 - t'], ['l', 'd2 / 2 - t'], ['l + 20', 'd2 / 2 - t'], ['l + 20', 'd2 / 2'], ['l', 'd2 / 2'], [0, 'd / 2'], [-20, 'd / 2']], M), ridge('naad-1', 0), ridge('naad-2', 'l', 'd2'), mouth(1, { dx: -20, lean: 180 }), mouth(2, { dx: 'l + 20' }, 'd2')],
    [...branched(['Lang verloop', 'Long reducer'], pairs(MAIN, 4), () => ({}), ['verloopstuk', 'reductie', 'concentrisch', '15°'], 'verzinkt'), ...branched(['Lang verloop', 'Long reducer'], pairs(main(400), 2), () => ({}), ['verloopstuk', 'reductie', 'concentrisch'], 'rvs')],
    { formulas: [{ parameter: 'l', expression: '1.866 * (d - d2)' }], preview: 'd250-160', note: 'De wand loopt onder 15 graden.' }),
  air('verloop-excentrisch-rond', 'IfcDuctFitting', ['Excentrisch verloopstuk, rond', 'Eccentric reducer, round'], ['Verloop met een vlakke kant, zodat kanalen aan de onder- of bovenkant gelijk liggen.', 'Reducer with one flat side, so that ducts lie flush at the bottom or the top.'],
    [D, D2, T, flag('b', 'Bovenkant gelijk', 'Flush at the top'), length('l', 'l', 'Lengte verloop', 'Length of the taper'), length('v', 'v', 'Verschuiving hartlijn', 'Shift of the centre line')],
    [pose('ligging', { lean: -90 }), on('ligging', loft('verloop', [[-20, 'd', 0], [0, 'd', 0], ['l', 'd2', 1], ['l + 20', 'd2', 1]].concat([['l + 20', 'd2', 1, 1], ['l', 'd2', 1, 1], [0, 'd', 0, 1], [-20, 'd', 0, 1]]).map(([z, d, k, inner]) => { const o = inner ? 't' : '0'; return ring(z, `${d} / 2 - ${o}`, `${o} - ${d} / 2`, `${d} - 2 * ${o}`, 2, 2, k ? '-v' : 0); }), M, 'ring')),
      ridge('naad-1', 0), pose('klein', { dx: 'l', dz: 'v' }), on('klein', ridge('naad-2', 0, 'd2')), mouth(1, { dx: -20, lean: 180 }), mouth(2, { dx: 'l + 20', dz: 'v' }, 'd2')],
    [[false, 'onderkant gelijk', 'flush bottom'], [true, 'bovenkant gelijk', 'flush top']].flatMap(([b, nl, en]) => branched(['Excentrisch verloop', 'Eccentric reducer'], pairs(MAIN, b ? 2 : 3), () => ({ b }), ['excentrisch', 'asymmetrisch verloop', 'reductie'], 'verzinkt', [nl, en], b ? '-boven' : '-onder')),
    { formulas: [{ parameter: 'l', expression: 'max(40, 0.9 * (d - d2))' }, { parameter: 'v', expression: 'if(b, 1, -1) * (d - d2) / 2' }], preview: 'd250-160-onder' }),
  air('mof-rond', 'IfcDuctFitting', ['Mof, rond', 'Socket coupling, round'], ['Buitenmof die twee hulpstukken met elkaar verbindt; de schuifmof kan over het kanaal schuiven.', 'Outer sleeve that joins two fittings; the slip coupling can slide over the duct.'],
    [D, T, flag('s', 'Schuifmof met klembanden', 'Slip coupling with clamps'), length('l', 'l', 'Lengte', 'Length')],
    [turn('huls', [['-l / 2', 'd / 2 + 0.4'], ['l / 2', 'd / 2 + 0.4'], ['l / 2', 'd / 2 + 0.4 + t'], ['-l / 2', 'd / 2 + 0.4 + t']], M), both((s, i) => tube(`felsrand-${i + 1}`, s > 0 ? 'l / 2 - 5' : '-l / 2', s > 0 ? 'l / 2' : '5 - l / 2', 'd / 2 + 0.3', 'd / 2 + 3 + 0.006 * d', M)),
      pose('vast', { countX: 'if(s, 0, 1)' }), on('vast', both((s, i) => ridge(`stootril-${i + 1}`, 7 * s, 'd', 3)), tube('stootrand', -2, 2, 'd / 2 - 5 - 0.004 * d', 'd / 2 + 0.5', M)),
      pose('schuif', { countX: 'if(s, 1, 0)' }), on('schuif', both((s, i) => [tube(`rubberband-${i + 1}`, `${s} * (l / 2 - 24) - 9`, `${s} * (l / 2 - 24) + 9`, 'd / 2 + 0.3 + t', 'd / 2 + 2.5 + t', 'rubber'), tube(`klemband-${i + 1}`, `${s} * (l / 2 - 24) - 6`, `${s} * (l / 2 - 24) + 6`, 'd / 2 + 2.4 + t', 'd / 2 + 4 + t + 0.004 * d', 'chrome'), box(`klemhuis-${i + 1}`, [`${s} * (l / 2 - 24) - 9`, `${s} * (l / 2 - 24) + 9`], [-16, 16], ['d / 2 + 3 + t', 'd / 2 + 14 + t + 0.004 * d'], 'chrome')]))],
    [...round(['Mof', 'Socket'], D80, () => ({ s: false }), ['verbindingsmof', 'buitenmof', 'koppeling'], 'verzinkt'), ...round(['Mof', 'Socket'], main(630), () => ({ s: false }), ['verbindingsmof', 'buitenmof'], 'rvs'), ...round(['Schuifmof', 'Slip coupling'], main(1000), () => ({ s: true }), ['overschuifmof', 'reparatiemof', 'koppeling'], 'verzinkt', undefined, '-schuif')],
    { formulas: [{ parameter: 'l', expression: `2 * (${depth('d')}) + if(s, 60, 6)` }], preview: 'd200' }),
  air('koppelband-rond', 'IfcDuctFitting', ['Klemverbinding voor kanaal, rond', 'Clamp joint for ducts, round'], ['Twee kraagringen met een rubber ertussen, bijeengehouden door een spanband.', 'Two collars with a rubber seal in between, held together by a draw band.'],
    [D, T, whole('n', 'n', 'Aantal spansloten', 'Number of draw latches', 1, 1, 2)],
    [both((s, i) => turn(`kraagring-${i + 1}`, [[`${s} * 70`, 'd / 2 - t'], [`${s} * 2`, 'd / 2 - t'], [`${s} * 2`, 'd / 2 + 10 + 0.006 * d'], [`${s} * 4`, 'd / 2 + 10 + 0.006 * d'], [`${s} * 11`, 'd / 2 + 2'], [`${s} * 11`, 'd / 2'], [`${s} * 70`, 'd / 2']], M)), tube('pakking', -2, 2, 'd / 2 - t', 'd / 2 + 10 + 0.006 * d', 'rubber'),
      turn('spanband', [[-14, 'd / 2 + 6'], [-6, 'd / 2 + 12 + 0.006 * d'], [6, 'd / 2 + 12 + 0.006 * d'], [14, 'd / 2 + 6'], [16, 'd / 2 + 7.5'], [7, 'd / 2 + 15 + 0.006 * d'], [-7, 'd / 2 + 15 + 0.006 * d'], [-16, 'd / 2 + 7.5']], M),
      [1, -1].map((s, i) => [pose(`slot-${i + 1}`, i ? { countX: 'if(n > 1, 1, 0)' } : {}), on(`slot-${i + 1}`, both((q, k) => box(`slotoor-${2 * i + k + 1}`, [-9, 9], [`${q} * 20 - 3`, `${q} * 20 + 3`], s > 0 ? ['d / 2 + 8', 'd / 2 + 38 + 0.006 * d'] : ['-d / 2 - 38 - 0.006 * d', '-d / 2 - 8'], M)), rods(`slotbout-${i + 1}`, [[[0, -36, `${s} * (d / 2 + 28 + 0.006 * d)`], [0, 34, `${s} * (d / 2 + 28 + 0.006 * d)`]]], 8, 'steel', 8), rods(`slotmoer-${i + 1}`, both((q) => [[0, q * 23, `${s} * (d / 2 + 28 + 0.006 * d)`], [0, q * 31, `${s} * (d / 2 + 28 + 0.006 * d)`]]), 14, 'steel', 6))])],
    [...round(['Klemverbinding', 'Clamp joint'], main(1250, 100), () => ({}), ['spanband', 'klemring', 'koppelband', 'snelkoppeling'], 'verzinkt'), ...round(['Klemverbinding', 'Clamp joint'], main(630, 100), () => ({}), ['spanband', 'klemring', 'koppelband', 'rookgas'], 'rvs')], { preview: 'd200' }),
  air('flensring-rond', 'IfcDuctFitting', ['Flensverbinding, rond', 'Flanged joint, round'], ['Twee ringen van hoekstaal om het kanaal, met bouten en een pakking ertussen.', 'Two rings of steel angle round the duct, with bolts and a gasket in between.'],
    [D, T, size('b', 'b', 'Breedte flens', 'Flange width'), size('s', 's', 'Dikte flens', 'Flange thickness'), { ...whole('nb', 'n_b', 'Aantal bouten', 'Number of bolts', 8, 4, 32), role: 'fixed', default: undefined }, size('db', 'd_b', 'Diameter bout', 'Bolt diameter')],
    [both((s, i) => [tube(`flens-${i + 1}`, s > 0 ? '1.5' : '-1.5 - s', s > 0 ? '1.5 + s' : '-1.5', 'd / 2', 'd / 2 + b', M), tube(`flenshuls-${i + 1}`, s > 0 ? '1.5 + s' : '-1.5 - b', s > 0 ? '1.5 + b' : '-1.5 - s', 'd / 2', 'd / 2 + s', M), tube(`kanaal-${i + 1}`, s > 0 ? 1.5 : -120, s > 0 ? 120 : -1.5, 'd / 2 - t', 'd / 2', 'zinc')]), tube('pakking', -1.5, 1.5, 'd / 2', 'd / 2 + (b + s) / 2 - db / 2 - 1', 'rubber'),
      // Lines of a bolt that is not there have no length and fall away.
      ...[['bout', '-s - 9', 's + 14', 'db', 8], ['boutkop', '-s - 1.5 - 0.7 * db', '-s - 1.5', '1.7 * db', 6], ['boutmoer', 's + 1.5', 's + 1.5 + 0.8 * db', '1.7 * db', 6]].map(([id, x0, x1, dia, sides]) => rods(id, range(32).map((i) => [x0, `if(${i} < nb, ${x1}, ${x0})`].map((x) => [x, `(d + b + s) / 2 * sin(360 * ${i + 0.5} / nb)`, `(d + b + s) / 2 * cos(360 * ${i + 0.5} / nb)`])), dia, 'steel', sides))],
    ['verzinkt', 'rvs'].flatMap((f) => round(['Flensverbinding', 'Flanged joint'], f === 'rvs' ? main(630, 100) : upTo(1250, 100), (d) => ({ b: d <= 200 ? 25 : d <= 400 ? 30 : d <= 800 ? 40 : 50, s: d <= 200 ? 3 : d <= 400 ? 4 : 5, nb: d <= 125 ? 4 : d <= 200 ? 6 : d <= 315 ? 8 : d <= 500 ? 12 : d <= 800 ? 16 : d <= 1000 ? 24 : 32, db: d <= 250 ? 8 : 10 }), ['flensring', 'hoekstaal flens', 'losse flens', 'flensverbinding'], f)), { preview: 'd250' }),
  air('eindkap-condens-rond', 'IfcDuctFitting', ['Eindkap met condensafvoer, rond', 'End cap with a condensate drain, round'], ['Trechtervormig deksel onder aan een stijgkanaal, met een afvoer voor condens en regen.', 'Funnel-shaped lid at the bottom of a riser, with a drain for condensate and rain.'],
    [D, T, size('da', 'd_a', 'Diameter afvoer', 'Drain diameter')],
    [mouth(1, { lean: 90 }), post('trechter', [['-0.1 * d - 30', 'da / 2 - t'], [-26, 'd / 2 - t'], [0, 'd / 2 - t'], [0, 'd / 2'], [-26, 'd / 2'], ['-0.1 * d - 30', 'da / 2']], M), post('naad', [[-30, 'd / 2 - 2'], [-22, 'd / 2 - 2'], [-22, 'd / 2 + 2 + 0.006 * d'], [-30, 'd / 2 + 2 + 0.006 * d']], M), post('afvoerstomp', [['-0.1 * d - 95', 'da / 2 - 1.5'], ['-0.1 * d - 95', 'da / 2'], ['-0.1 * d - 29', 'da / 2'], ['-0.1 * d - 29', 'da / 2 - 1.5']], M), post('wartel', [['-0.1 * d - 78', 'da / 2 - 0.5'], ['-0.1 * d - 78', 'da / 2 + 5'], ['-0.1 * d - 56', 'da / 2 + 5'], ['-0.1 * d - 56', 'da / 2 - 0.5']], 'dark')],
    ['verzinkt', 'rvs'].flatMap((f) => round(['Condenskap', 'Drain cap'], main(f === 'rvs' ? 800 : 1250), (d) => ({ da: d < 315 ? 32 : 40 }), ['eindkap', 'lekbak', 'condensafvoer', 'regenafvoer'], f)), { preview: 'd200', note: 'De bovenrand schuift in het kanaal; de afvoer krijgt een sifon, die niet is getekend.' }),
  air('telescoopstuk-rond', 'IfcDuctFitting', ['Telescoopstuk, rond', 'Telescopic piece, round'], ['Kanaalstuk dat in en uit schuift om een maat op te vangen, met een rubber en borgschroeven.', 'Duct piece that slides in and out to take up a dimension, with a seal and locking screws.'],
    [D, T, size('l', 'l', 'Lengte buitenbuis', 'Length of the outer tube'), wide('u', 'u', 'Uitgeschoven lengte', 'Extended length', 120, 20, 200)],
    [tube('buitenbuis', 0, 'l', 'd / 2 + 2', 'd / 2 + 2 + t', M), turn('schuifrand', [['l - 14', 'd / 2 + 1.9 + t'], ['l + 2', 'd / 2 + 0.6'], ['l + 2', 'd / 2 + 6 + 0.006 * d'], ['l - 14', 'd / 2 + 6 + 0.006 * d']], M), turn('schuifrubber', [['l + 2', 'd / 2'], ['l + 10', 'd / 2'], ['l + 2', 'd / 2 + 4 + 0.004 * d']], 'rubber'), tube('binnenbuis', 'u + 20', 'l + u', 'd / 2 - t', 'd / 2', M),
      turn('verloopkraag', [[-14, 'd / 2 - t'], [2, 'd / 2 + 2'], [2, 'd / 2 + 2 + t'], [-14, 'd / 2']], M), ridge('naad-1', -2, '(d + 4)'), mouth(1, { dx: -14, lean: 180 }), mouth(2, { dx: 'l + u' }), range(3).map((i) => 90 + 120 * i).map((g, i) => rods(`borgschroef-${i + 1}`, [['l - 30', 'l - 30'].map((x, k) => [x, ...[Math.cos, Math.sin].map((f) => `${f((g * Math.PI) / 180).toFixed(4)} * (d / 2 + ${k ? 14 : 1})`)])], 12, 'steel', 6)), box('maatstreep', [30, 'l - 40'], [-6, 6], ['d / 2 + 1', 'd / 2 + 2.6 + t'], 'dark')],
    [250, 400].flatMap((l) => round(['Telescoopstuk', 'Telescopic piece'], main(l > 300 ? 630 : 500, 100), () => ({ l }), ['schuifstuk', 'uitschuifstuk', 'passtuk'], 'verzinkt', [`lengte ${l}`, `length ${l}`], `-l${l}`)), { preview: 'd200-l250' }),
];

/** A door on a round duct, its middle on top: a curved plate on a rubber, with two star knobs. */
const door = (id, r, half, l, n = 10) => [curved(`${id}-rubber`, `0 - ${half} + 4`, `${half} - 4`, `4 - ${l} / 2`, `${l} - 8`, 'rubber', { r, t: 6, n }), curved(id, `0 - ${half}`, half, `0 - ${l} / 2`, l, M, { r: `${r} + 6`, t: 1.5, n }), both((s, i) => { const x = `${s} * 0.28 * ${l}`; return [rods(`knopbout-${i + 1}`, [[[x, 0, `${r} + 7`], [x, 0, `${r} + 26`]]], 10, 'steel', 8), node(`sterknop-${i + 1}`, 'turnUp', { section: [[`${r} + 16`, 0], [`${r} + 16`, 16], [`${r} + 20`, 19], [`${r} + 32`, 19], [`${r} + 36`, 15], [`${r} + 36`, 0]], dx: x }, { material: 'black' })]; })];
const ACCESS = [
  air('inspectieluik-rond', 'IfcDuctFitting', ['Inspectieluik voor rond kanaal', 'Access door for a round duct'], ['Gebogen luik op een rond kanaal voor reiniging en controle, met een rubber en twee sterknoppen.', 'Curved door on a round duct for cleaning and inspection, with a rubber seal and two star knobs.'],
    [D, T, size('l', 'l', 'Lengte luik', 'Door length'), size('b', 'b', 'Breedte luik', 'Door width'), HOST],
    [pose('hoofd', { countX: 'if(k, 1, 0)' }), on('hoofd', tube('kanaal', '-l / 2 - 110', 'l / 2 + 110', 'd / 2 - t', 'd / 2', 'zinc'), both((s, i) => ridge(`kanaalril-${i + 1}`, `${s} * (l / 2 + 80)`, 'd', 4, 'zinc'))), door('luik', 'd / 2', 'b / 2', 'l')],
    [[180, 80, [100, 125, 160, 200]], [200, 100, [125, 160, 200, 250, 315, 400]], [300, 100, [160, 200, 250, 315]], [300, 200, [250, 315, 400, 500, 630]], [400, 300, [400, 500, 630, 800, 1000]], [500, 400, [500, 630, 800, 1000, 1250]]].flatMap(([l, b, list]) => list.map((d) => made(['Inspectieluik', 'Access door'], `${l} x ${b} op Ø${d}`, { d, l, b, t: sheetOf(d) }, [`${l}x${b}`, `Ø${d}`, 'reinigingsluik', 'toegangsluik', 'kanaalluik'], `${l}x${b}-d${d}`))), { preview: '300x200-d315', note: 'Het getoonde stuk kanaal hoort er niet bij en kan uit. De opening in het kanaal is niet getekend.' }),
  air('inspectie-t-stuk-rond', 'IfcDuctFitting', ['Inspectie-T-stuk, rond', 'Access tee, round'], ['T-stuk met een afneembaar deksel om het kanaal te reinigen.', 'Tee with a removable lid for cleaning the duct.'],
    [D, D2, T, length('h', 'h', 'Hoogte rand', 'Height of the rim')],
    [node('romp', 'tee', { x0: '-d2 / 2 - 35', x1: 'd2 / 2 + 35', d: 'd', di: 'd - 2 * t', db: 'd2', dbi: 'd2 - 2 * t', angle: 90, length: 'h' }, { material: M }), mouth(1, { dx: '-d2 / 2 - 35', lean: 180 }), mouth(2, { dx: 'd2 / 2 + 35' }), post('dekselrubber', [['h - 14', 'd2 / 2 - 0.2'], ['h - 6', 'd2 / 2 - 0.2'], ['h - 6', 'd2 / 2 + 2'], ['h - 14', 'd2 / 2 + 2']], 'rubber'),
      post('deksel', [['h - 34', 'd2 / 2 + 2'], ['h + 1', 'd2 / 2 + 2'], ['h + 1', 0], ['h + 2.5', 0], ['h + 2.5', '0.36 * d2'], ['h + 6', '0.38 * d2'], ['h + 6', 'd2 / 2 - 2'], ['h + 2.5', 'd2 / 2 + 3.5'], ['h - 30', 'd2 / 2 + 3.5'], ['h - 34', 'd2 / 2 + 6']], M), bar('greep', [['-0.22 * d2', 'h + 2'], ['-0.22 * d2', 'h + 30'], ['0.22 * d2', 'h + 30'], ['0.22 * d2', 'h + 2']], 8, 'chrome', { r: 12 }),
      range(3).map((i) => 90 + 120 * i).map((g, i) => [pose(`clip-plek-${i + 1}`, { swing: g }), on(`clip-plek-${i + 1}`, box(`clip-${i + 1}`, ['d2 / 2 + 3', 'd2 / 2 + 8'], [-10, 10], ['h - 24', 'h + 5'], 'chrome'), box(`cliphaak-${i + 1}`, ['d2 / 2 - 8', 'd2 / 2 + 8'], [-10, 10], ['h + 4', 'h + 7'], 'chrome'))])],
    ['verzinkt', 'rvs'].flatMap((f) => main(f === 'rvs' ? 500 : 1250).flatMap((d) => [d, ...(d > 315 ? [315] : [])].map((d2) => made(['Inspectie-T-stuk', 'Access tee'], `Ø${d} / Ø${d2}`, { d, d2, t: sheetOf(d) }, [`Ø${d}`, 'reinigings-T-stuk', 'inspectiedeksel', 'schoonmaakopening'], `d${d}-${d2}`, f)))), { formulas: [{ parameter: 'h', expression: 'd / 2 + 45' }], preview: 'd200-200' }),
];


// --- Lead-throughs, roof base and plenum --------------------------------------------------------
const PASSAGES = [
  air('muurdoorvoer-rond', 'IfcDuctFitting', ['Muurdoorvoer voor kanaal, rond', 'Wall lead-through for a duct, round'], ['Kanaal door een wand met een mantelbuis, minerale wol en aan beide kanten een rozet.', 'Duct through a wall with a sleeve, mineral wool and a cover ring on both sides.'],
    [D, T, size('s', 's', 'Ruimte rond het kanaal', 'Space round the duct'), wide('w', 'w', 'Wanddikte', 'Wall thickness', 200, 70, 600), wide('u', 'u', 'Uitstekend kanaal', 'Projecting duct', 100, 30, 500)],
    [tube('kanaal', '-w / 2 - u', 'w / 2 + u', 'd / 2 - t', 'd / 2', M), tube('mantelbuis', '-w / 2', 'w / 2', 'd / 2 + s - 1.5', 'd / 2 + s', 'pale'), tube('wol', '14 - w / 2', 'w / 2 - 14', 'd / 2', 'd / 2 + s - 1.5', 'wool'), both((q, i) => [tube(`kitring-${i + 1}`, q > 0 ? 'w / 2 - 14' : '-w / 2', q > 0 ? 'w / 2' : '14 - w / 2', 'd / 2', 'd / 2 + s - 1.5', 'grey'),
      turn(`rozet-${i + 1}`, [[`${q} * w / 2`, 'd / 2 + 1'], [`${q} * (w / 2 + 10)`, 'd / 2 + 1'], [`${q} * (w / 2 + 10)`, 'd / 2 + 3'], [`${q} * (w / 2 + 3)`, 'd / 2 + 9'], [`${q} * (w / 2 + 3)`, 'd / 2 + s + 34'], [`${q} * w / 2`, 'd / 2 + s + 38']], M), turn(`rozetrubber-${i + 1}`, [[`${q} * (w / 2 + 10)`, 'd / 2 - 0.2'], [`${q} * (w / 2 + 16)`, 'd / 2 - 0.2'], [`${q} * (w / 2 + 10)`, 'd / 2 + 4']], 'rubber'),
      rods(`rozetschroef-${i + 1}`, [45, 135, 225, 315].map((g) => (g * Math.PI) / 180).map((g) => [2, 6].map((x) => [`${q} * (w / 2 + ${x})`, `${Math.cos(g).toFixed(4)} * (d / 2 + s + 22)`, `${Math.sin(g).toFixed(4)} * (d / 2 + s + 22)`])), 9, 'chrome', 10)])],
    [[20, D80.filter((d) => d <= 630), 'verzinkt'], [50, main(1000), 'verzinkt'], [20, main(400), 'wit'], [20, main(400), 'rvs']].flatMap(([s, list, f]) => round(['Muurdoorvoer', 'Wall lead-through'], list, () => ({ s }), ['wanddoorvoer', 'geveldoorvoer', 'rozet', 'mantelbuis'], f, [`speling ${s} mm`, `clearance ${s} mm`], `-s${s}`)), { preview: 'd200-s20', note: 'Dit is geen brandwerende doorvoer; daarvoor geldt de verklaring van een fabrikant.' }),
  air('dakdoorvoer-rond', 'IfcDuctFitting', ['Dakdoorvoer voor kanaal, rond', 'Roof lead-through for a duct, round'], ['Kanaal door een plat of hellend dak, met een slab, een kegelvormige opstand en een regenkraag.', 'Duct through a flat or pitched roof, with a flashing, a conical upstand and a storm collar.'],
    [D, T, flag('g', 'Geïsoleerd kanaal', 'Insulated duct'), slope('a', 'α', 'Dakhelling', 'Roof pitch', 0, 0, 45), wide('ho', 'h_o', 'Lengte boven het dak', 'Length above the roof', 700, 300, 3000), wide('hu', 'h_u', 'Lengte onder het dak', 'Length below the roof', 400, 100, 2000), length('D', 'D', 'Buitenmaat in de opstand', 'Outer size in the upstand'), length('rb', 'r_b', 'Straal voet van de opstand', 'Radius of the foot of the upstand'), length('hk', 'h_k', 'Hoogte opstand', 'Height of the upstand')],
    [post('kanaal', [['-hu', 'd / 2 - t'], ['ho', 'd / 2 - t'], ['ho', 'd / 2'], ['-hu', 'd / 2']], M), pose('mantelplek', { countX: 'if(g, 1, 0)' }), on('mantelplek', post('isolatie', [['60 - hu', 'd / 2'], ['ho - 60', 'd / 2'], ['ho - 60', 'D / 2 - 1'], ['60 - hu', 'D / 2 - 1']], 'wool'), post('mantel', [['58 - hu', 'D / 2 - 1'], ['ho - 58', 'D / 2 - 1'], ['ho - 58', 'D / 2'], ['58 - hu', 'D / 2']], M)),
      // The foot of the upstand follows the roof, its top is level.
      loft('opstand', [['-rb * tan(a)', 'rb * tan(a)', 'rb', 0], ['hk', 'hk', 'D / 2 + 8', 0], ['hk', 'hk', 'D / 2 + 6.5', 1], ['-rb * tan(a)', 'rb * tan(a)', 'rb - 1.5', 1]].map(([low, high, r]) => ring([high, low], r, `0 - (${r})`, `2 * (${r})`)), 'alu', 'ring'),
      pose('dakvlak', { lean: 'a', swing: 90 }), on('dakvlak', upright('slab', [[['-rb - 150', '-rb - 130'], ['(rb + 150)', '-rb - 130'], ['(rb + 150)', 'rb + 130'], ['-rb - 150', 'rb + 130']], range(32).map((i) => (-i * Math.PI) / 16).map((g) => [`${Math.cos(g).toFixed(5)} * (rb / cos(a) - 6)`, `${Math.sin(g).toFixed(5)} * (rb - 6)`])], -1, 2.5, 'coated')),
      post('regenkraag', [['hk - 28', 'D / 2 + 32'], ['hk + 14', 'D / 2 + 0.5'], ['hk + 26', 'D / 2 + 0.5'], ['hk + 26', 'D / 2 + 2'], ['hk + 15', 'D / 2 + 2'], ['hk - 27', 'D / 2 + 33.5']], 'alu'), post('kraagband', [['hk + 15', 'D / 2 + 1.9'], ['hk + 25', 'D / 2 + 1.9'], ['hk + 25', 'D / 2 + 3.5'], ['hk + 15', 'D / 2 + 3.5']], 'chrome'), mouth(1, { dz: 'ho', lean: 90 }), mouth(2, { dz: '-hu', lean: -90 })],
    [[false, 0, main(1000), ['plat dak', 'flat roof'], 'plat'], [false, 35, main(630), ['hellend dak', 'pitched roof'], 'hellend'], [true, 0, main(630), ['plat dak, geïsoleerd', 'flat roof, insulated'], 'plat-geisoleerd'], [true, 35, main(400), ['hellend dak, geïsoleerd', 'pitched roof, insulated'], 'hellend-geisoleerd']].flatMap(([g, a, list, words, id]) => round(['Dakdoorvoer', 'Roof lead-through'], list, () => ({ g, a }), ['dakdoorvoer', 'plakplaat', 'loodslab', 'indekstuk'], 'verzinkt', words, `-${id}`)),
    { formulas: [{ parameter: 'D', expression: 'if(g, d + 60, d)' }, { parameter: 'rb', expression: '0.62 * D + 35' }, { parameter: 'hk', expression: 'rb * tan(a) + 110 + 0.1 * d' }], preview: 'd200-plat', note: 'Het dakvlak gaat door z = 0 bij het hart van het kanaal en loopt omhoog naar de achterkant.' }),
  air('dakopstand-rond', 'IfcDuctFitting', ['Dakopstand voor kap of ventilator', 'Roof curb for a cowl or fan'], ['Geïsoleerde vierkante opstand op een plat dak met een ronde aansluiting voor een dakkap of dakventilator.', 'Insulated square curb on a flat roof with a round connection for a roof cowl or roof fan.'],
    [D, T, size('B', 'B', 'Breedte bovenkant', 'Width of the top'), wide('h', 'h', 'Hoogte', 'Height', 300, 150, 800), wide('hu', 'h_u', 'Lengte kanaal onder het dak', 'Length of the duct below the roof', 300, 100, 2000)],
    [(() => { const sq = (r) => [[`0 - (${r})`, `0 - (${r})`], [r, `0 - (${r})`], [r, r], [`0 - (${r})`, r]]; return [upright('plakplaat', [sq('B / 2 + 120'), sq('B / 2 - 1.5').reverse()], 0, 1.5, M), upright('opstandwand', [sq('B / 2'), sq('B / 2 - 1.5').reverse()], 1.5, 'h - 1.5', M), upright('isolatie', [sq('B / 2 - 1.5'), sq('B / 2 - 31.5').reverse()], 0, 'h - 32', 'wool'),
      upright('dekplaat', [sq('B / 2 + 12'), range(32).map((i) => (-i * Math.PI) / 16).map((g) => [`${Math.cos(g).toFixed(5)} * (d / 2 - 1)`, `${Math.sin(g).toFixed(5)} * (d / 2 - 1)`])], 'h', 2, M)]; })(),
      both((s, i) => [box(`lekrand-${i + 1}`, ['-B / 2 - 12', 'B / 2 + 12'], s > 0 ? ['B / 2 + 10.5', 'B / 2 + 12'] : ['-B / 2 - 12', '-B / 2 - 10.5'], ['h - 30', 'h'], M), box(`lekrand-${i + 3}`, s > 0 ? ['B / 2 + 10.5', 'B / 2 + 12'] : ['-B / 2 - 12', '-B / 2 - 10.5'], ['10.5 - B / 2 - 21', 'B / 2 + 10.5'], ['h - 30', 'h'], M)]),
      post('pakking', [['h + 2', 'd / 2 + 6'], ['h + 7', 'd / 2 + 6'], ['h + 7', 'd / 2 + 20'], ['h + 2', 'd / 2 + 20']], 'rubber'), post('kanaal', [['-hu', 'd / 2 - t'], ['h + 2', 'd / 2 - t'], ['h + 2', 'd / 2'], ['-hu', 'd / 2']], 'zinc'), mouth(1, { dz: '-hu', lean: -90 }),
      rods('tapeind', [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => ['h', 'h + 32'].map((z) => [`${x} * (B / 2 - 22)`, `${y} * (B / 2 - 22)`, z])), 8, 'steel', 8), rods('moer', [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => ['h + 2', 'h + 10'].map((z) => [`${x} * (B / 2 - 22)`, `${y} * (B / 2 - 22)`, z])), 14, 'steel', 6)],
    ['verzinkt', 'aluminium'].flatMap((f) => round(['Dakopstand', 'Roof curb'], f === 'verzinkt' ? upTo(1250, 125) : main(630, 125), (d) => ({ B: Math.ceil((d + 130) / 50) * 50 }), ['dakopstand', 'dakvoet', 'dakkap', 'dakventilator', 'opstand'], f)), { preview: 'd250' }),
  air('ventielplenum', 'IfcDuctFitting', ['Plafondplenum voor een ventiel', 'Ceiling plenum for a valve'], ['Kastje boven het plafond waarop een luchtventiel en een tot drie slangen aansluiten.', 'Small box above the ceiling to which an air valve and one to three hoses connect.'],
    [size('d', 'd', 'Diameter ventiel', 'Valve diameter'), size('d2', 'd_2', 'Diameter slang', 'Hose diameter'), { ...whole('n', 'n', 'Aantal slangen', 'Number of hoses', 2, 1, 3), role: 'fixed', default: undefined }, flag('o', 'Slangen aan de bovenkant', 'Hoses at the top'), wide('p', 'p', 'Dikte plafond', 'Ceiling thickness', 25, 10, 100), length('b', 'b', 'Breedte', 'Width'), length('l', 'l', 'Diepte', 'Depth'), length('h', 'h', 'Hoogte', 'Height')],
    [soft('kast', 'b', ['l / 2', '-l / 2'], ['p', 'p + h'], M, { n: 9, e: 6 }), post('ventielkraag', [[0, 'd / 2 - 2'], ['p + 4', 'd / 2 - 2'], ['p + 4', 'd / 2 + 2'], [0, 'd / 2 + 2']], M), post('binnenruimte', [[2, 0], ['p + 2', 0], ['p + 2', 'd / 2 - 2'], [2, 'd / 2 - 2']], 'hole'),
      pose('zij', { countX: 'if(o, 0, n)', stepX: 'd2 + 22', dx: '-(n - 1) * (d2 + 22) / 2', dy: '-l / 2 + 4', dz: 'p + h / 2', swing: 0 }), pose('zijas', { swing: -90 }, 'zij'), pose('boven', { countX: 'if(o, n, 0)', stepX: 'd2 + 22', dx: '-(n - 1) * (d2 + 22) / 2', dz: 'p + h - 4' }), pose('bovenas', { lean: 90 }, 'boven'),
      ['zijas', 'bovenas'].map((at, k) => on(at, tube(`tuit-${k + 1}`, 0, 62, 'd2 / 2 + 1', 'd2 / 2 + 3.5', M), turn(`tuitrand-${k + 1}`, [[50, 'd2 / 2 + 3'], [64, 'd2 / 2 + 1'], [64, 'd2 / 2 + 8'], [50, 'd2 / 2 + 8']], 'blue'), turn(`tuitbodem-${k + 1}`, [[3, 0], [6, 0], [6, 'd2 / 2 + 1'], [3, 'd2 / 2 + 1']], 'hole'))),
      both((s, i) => [box(`ophangoor-${i + 1}`, s > 0 ? ['b / 2 - 2', 'b / 2 + 26'] : ['-b / 2 - 26', '2 - b / 2'], [-14, 14], ['p + h / 2 - 1.5', 'p + h / 2 + 1.5'], M), can(`oorgat-${i + 1}`, 'p + h / 2 - 2', 'p + h / 2 + 2', 7, 'hole', { dx: `${s} * (b / 2 + 15)` })])],
    [[false, ['zij-aansluiting', 'side connection'], 'zij'], [true, ['bovenaansluiting', 'top connection'], 'boven']].flatMap(([o, [nl, en], id]) => [63, 75, 90].flatMap((d2) => [1, 2, 3].flatMap((n) => [100, 125].filter((d) => d === 125 || (d2 < 90 && n < 3)).map((d) => made(['Ventielplenum', 'Valve plenum'], `Ø${d}, ${n} x Ø${d2}`, { d, d2, n, o }, [`Ø${d}`, `${n}x${d2}`, 'ventieladapter', 'inbouwpot', 'balansventilatie', 'WTW', 'plenum'], `d${d}-${n}x${d2}-${id}`, 'hdpewit', [nl, en]))))),
    { formulas: [{ parameter: 'b', expression: 'max(d + 30, n * (d2 + 22) + 16)' }, { parameter: 'l', expression: 'd + 30' }, { parameter: 'h', expression: 'if(o, 60, d2 + 24)' }], preview: 'd125-2x75-zij-hdpewit', note: 'De onderkant van het plafond ligt op z = 0.' }),
];

// --- Hangers -----------------------------------------------------------------------------------
const ROD = wide('H', 'H', 'Hart kanaal tot plafond', 'Middle of the duct to the ceiling', 600, 100, 4000);
const M_ = size('m', 'M', 'Draadeind', 'Threaded rod');
const rodSize = (d) => (d <= 500 ? 8 : 10);
/** A nut round a threaded rod at a height, with a washer below or above it. */
const nut = (id, z, y = '0') => [rods(`${id}-moer`, [[[0, y, z], [0, y, `${z} + 0.8 * m`]]], '1.85 * m', 'steel', 6), can(`${id}-ring`, `${z} - 2`, z, '2.4 * m', 'steel', { dy: y })];
/** The rod up to the ceiling with an anchor plate. */
const hung = (id, from, y = '0', top = 'H') => [can(`${id}-draadeind`, from, `${top} - 3`, 'm', 'zinc', { dy: y }), can(`${id}-plafondplaat`, `${top} - 4`, top, '4.5 * m', 'zinc', { dy: y }), nut(`${id}-boven`, `${top} - 5 - 0.8 * m`, y).slice(0, 1)];
/** Two half rings with ears at both sides, a rubber inside and a screw through each pair of ears. */
const clampRing = (lined) => [pose('gevoerd', { countX: `if(${lined}, 1, 0)` }), on('gevoerd', turn('rubberprofiel', [[-13, 'd / 2 + 3'], [-13, 'd / 2 + 6.5'], [-11, 'd / 2 + 6.5'], [-11, 'd / 2 + 4'], [11, 'd / 2 + 4'], [11, 'd / 2 + 6.5'], [13, 'd / 2 + 6.5'], [13, 'd / 2 + 3'], [9, 'd / 2'], [5, 'd / 2 + 2'], [0, 'd / 2'], [-5, 'd / 2 + 2'], [-9, 'd / 2']].reverse(), 'rubber')), turn('beugelring', [[-10, 'd / 2 + 4'], [10, 'd / 2 + 4'], [10, 'd / 2 + 6 + 0.001 * d'], [-10, 'd / 2 + 6 + 0.001 * d']], M),
  both((s, i) => { const y = `${s} * (d / 2 + 16)`; return [both((q, k) => box(`beugeloor-${2 * i + k + 1}`, [-10, 10], s > 0 ? ['d / 2 + 4', 'd / 2 + 27'] : ['-d / 2 - 27', '-d / 2 - 4'], q > 0 ? [2, 5] : [-5, -2], M)), rods(`beugelschroef-${i + 1}`, [[[0, y, -12], [0, y, 9]]], 6, 'steel', 8), rods(`schroefkop-${i + 1}`, [[[0, y, 5], [0, y, 9]]], 12, 'steel', 6), rods(`schroefmoer-${i + 1}`, [[[0, y, -9], [0, y, -5]]], 11, 'steel', 6)]; })];
/** A hanger is made for a duct along x and turned here, so the front view shows the ring; a wall bracket holds a riser. */
const across = (...parts) => [pose('dwars', { swing: 90 }), on('dwars', parts)];
const upwards = (...parts) => [pose('staand', { lean: 90 }), on('staand', parts)];
const HANGERS = [
  air('ophangbeugel-rond', 'IfcDiscreteAccessory', ['Ophangbeugel voor rond kanaal', 'Suspension ring for a round duct'], ['Tweedelige ring om een rond kanaal aan een draadeind, met een geluiddempend rubber.', 'Two-part ring round a duct on a threaded rod, with a sound-damping rubber.'],
    [D, M_, ROD, flag('r', 'Rubber voering', 'Rubber lining')],
    across(clampRing('r'), rods('aanlasmoer', [[[0, 0, 'd / 2 + 5'], [0, 0, 'd / 2 + 12 + 1.2 * m']]], '1.85 * m', 'steel', 6), hung('stang', 'd / 2 + 8'), nut('borg', 'd / 2 + 14 + 1.2 * m')),
    [[true, D80, 'verzinkt'], [false, main(1250), 'verzinkt'], [true, main(630), 'rvs']].flatMap(([r, list, f]) => rounds(['Ophangbeugel', 'Suspension ring'], list, (d) => ({ m: rodSize(d), r, H: Math.round(d / 2 + 300) }), ['kanaalbeugel', 'spirobeugel', 'ophangring'], f, r ? ['met rubber', 'with rubber'] : ['zonder rubber', 'without rubber'], r ? '' : '-kaal')), { preview: 'd200', note: 'Het kanaal loopt van voor naar achter. Het plafond ligt op hoogte H boven het hart van het kanaal.' }),
  air('ophangband-rond', 'IfcDiscreteAccessory', ['Ophangband voor rond kanaal', 'Suspension strap for a round duct'], ['Geperforeerde stalen band in een lus om het kanaal, met een bout aan een draadeind.', 'Perforated steel strap in a loop round the duct, bolted to a threaded rod.'],
    [D, M_, ROD, size('b', 'b', 'Breedte band', 'Strap width'), length('t1', 't_1', 'Hoogte bout', 'Height of the bolt')],
    across((() => {
      // The strap leaves the circle where it runs straight up to a bolt at 1.3 times the radius.
      const from = Math.acos(1 / 1.3);
      const round_ = (o) => range(33).map((i) => Math.PI / 2 + from + (i * (2 * Math.PI - 2 * from)) / 32).map((g) => [`${Math.cos(g).toFixed(5)} * (d / 2 + ${o})`, `${Math.sin(g).toFixed(5)} * (d / 2 + ${o})`]);
      const holes = range(15).map((i) => Math.PI / 2 + from + ((i + 0.5) * (2 * Math.PI - 2 * from)) / 15);
      return [sideways('band', [[...round_(1.8), [1.6, 't1 - 1'], [1.6, 't1 + 26'], [0.2, 't1 + 26'], [0.2, 't1 - 3'], ...round_(0.4).reverse(), [-0.2, 't1 - 3'], [-0.2, 't1 + 26'], [-1.6, 't1 + 26'], [-1.6, 't1 - 1']]], '-b / 2', 'b', M), rods('perforatie', holes.map((g) => [1.2, 2.2].map((o) => [0, `${Math.cos(g).toFixed(4)} * (d / 2 + ${o})`, `${Math.sin(g).toFixed(4)} * (d / 2 + ${o})`])), '0.42 * b', 'hole', 10)];
    })(),
      rods('klembout', [[[0, -16, 't1 + 14'], [0, 16, 't1 + 14']]], 'm', 'steel', 8), rods('klemboutkop', [[[0, -9, 't1 + 14'], [0, -3, 't1 + 14']]], '1.85 * m', 'steel', 6), rods('klemboutmoer', [[[0, 9, 't1 + 14'], [0, 15, 't1 + 14']]], '1.85 * m', 'steel', 6),
      both((s, i) => box(`bandhanger-${i + 1}`, ['-b / 2', 'b / 2'], s > 0 ? [2, 5] : [-5, -2], ['t1 + 4', 't1 + 46'], 'zinc')), box('hangerplaat', ['-b / 2', 'b / 2'], [-5, 5], ['t1 + 46', 't1 + 49'], 'zinc'), nut('onder', 't1 + 51'), hung('stang', 't1 + 40')),
    [['verzinkt', D80], ['rvs', main(630)]].flatMap(([f, list]) => rounds(['Ophangband', 'Suspension strap'], list, (d) => ({ m: rodSize(d), b: d <= 315 ? 17 : 25, H: Math.round(0.65 * d + 350) }), ['montageband', 'geperforeerde band', 'gatenband', 'ophangstrip'], f)), { formulas: [{ parameter: 't1', expression: '0.65 * d + 2' }], preview: 'd200', note: 'Het kanaal loopt van voor naar achter.' }),
  air('trapeze-rond', 'IfcDiscreteAccessory', ['Trapezeophanging voor rond kanaal', 'Trapeze hanger for round ducts'], ['Montagerail aan twee draadeinden waar een of twee ronde kanalen op liggen, met een spanband per kanaal.', 'Mounting rail on two threaded rods that carries one or two round ducts, with a strap for each duct.'],
    [D, M_, ROD, { ...whole('n', 'n', 'Aantal kanalen naast elkaar', 'Number of ducts side by side', 1, 1, 2), role: 'fixed', default: undefined }, size('c', 'c', 'Hoogte rail', 'Height of the rail'), yes('z', 'z', 'Spanband tonen', 'Show the strap'), wide('v', 'v', 'Vrije ruimte tussen de kanalen', 'Clear space between the ducts', 100, 40, 600), length('W', 'W', 'Afstand tussen de draadeinden', 'Distance between the rods')],
    across(facing('rail', [[[-20.5, '-d / 2 - 8 - c'], [20.5, '-d / 2 - 8 - c'], [20.5, '-d / 2 - 8'], [11, '-d / 2 - 8'], [11, '-d / 2 - 15'], [13.2, '-d / 2 - 15'], [13.2, '-d / 2 - 10.2'], [18.3, '-d / 2 - 10.2'], [18.3, '-d / 2 - 5.8 - c'], [-18.3, '-d / 2 - 5.8 - c'], [-18.3, '-d / 2 - 10.2'], [-13.2, '-d / 2 - 10.2'], [-13.2, '-d / 2 - 15'], [-11, '-d / 2 - 15'], [-11, '-d / 2 - 8'], [-20.5, '-d / 2 - 8']]], '-W / 2 - 40', 'W + 80', M), both((s, i) => box(`railkap-${i + 1}`, [-21.5, 21.5], s > 0 ? ['W / 2 + 40', 'W / 2 + 44'] : ['-W / 2 - 44', '-W / 2 - 40'], ['-d / 2 - 9 - c', '-d / 2 - 7'], 'dark')),
      pose('kanalen', { countY: 'n', stepY: 'd + v', dy: '-(n - 1) * (d + v) / 2' }), on('kanalen', box('rubberstrook', [-20, 20], ['-0.2 * d - 15', '0.2 * d + 15'], ['-d / 2 - 8', '-d / 2'], 'rubber')),
      pose('banden', { countY: 'if(z, n, 0)', stepY: 'd + v', dy: '-(n - 1) * (d + v) / 2' }), on('banden', (() => { const arch = (o) => range(25).map((i) => (i * Math.PI) / 24).map((g) => [`${Math.cos(g).toFixed(5)} * (d / 2 + ${o})`, `${Math.sin(g).toFixed(5)} * (d / 2 + ${o})`]); return sideways('spanband', [[['d / 2 + 2', '-d / 2 - 8'], ...arch(2), ['-d / 2 - 2', '-d / 2 - 8'], ['-d / 2 - 0.5', '-d / 2 - 8'], ...arch(0.5).reverse(), ['d / 2 + 0.5', '-d / 2 - 8']]], -10, 20, M); })(), both((s, i) => [box(`bandvoet-${i + 1}`, [-10, 10], s > 0 ? ['d / 2 + 0.5', 'd / 2 + 30'] : ['-d / 2 - 30', '-d / 2 - 0.5'], ['-d / 2 - 8', '-d / 2 - 5.5'], M), rods(`bandbout-${i + 1}`, [[[0, `${s} * (d / 2 + 17)`, '-d / 2 - 14'], [0, `${s} * (d / 2 + 17)`, '-d / 2 + 0']]], 13, 'steel', 6)])),
      both((s, i) => { const y = `${s} * W / 2`; return [hung(`stang-${i ? 'rechts' : 'links'}`, '-d / 2 - 26 - c', y), box(`volgplaat-${i + 1}`, [-20, 20], [`${y} - 20`, `${y} + 20`], ['-d / 2 - 8', '-d / 2 - 3'], 'zinc'), nut(`stang-${i ? 'rechts' : 'links'}-op`, '-d / 2 - 1', y), rods(`ondermoer-${i + 1}`, [[[0, y, '-d / 2 - 10 - c - 0.8 * m'], [0, y, '-d / 2 - 8 - c']]], '1.85 * m', 'steel', 6)]; })),
    [1, 2].flatMap((n) => rounds(['Trapeze', 'Trapeze'], main(n > 1 ? 630 : 1250, 100), (d) => ({ n, m: d > 315 || n > 1 ? 10 : 8, c: d > 400 || n > 1 ? 41 : 21, H: Math.round(d / 2 + 350) }), ['trapezebeugel', 'montagerail', 'juk', 'ophangjuk', 'C-rail'], 'verzinkt', n > 1 ? ['twee kanalen', 'two ducts'] : ['een kanaal', 'one duct'], `-${n}x`)),
    { formulas: [{ parameter: 'W', expression: 'n * d + (n - 1) * v + 110' }], preview: 'd200-2x', note: 'Het kanaal loopt van voor naar achter.' }),
  air('wandbeugel-rond', 'IfcDiscreteAccessory', ['Wandbeugel voor rond kanaal', 'Wall bracket for a round duct'], ['Tweedelige ring met rubber aan een draadeind en een muurplaat, voor een kanaal langs een wand.', 'Two-part ring with rubber on a threaded rod and a wall plate, for a duct along a wall.'],
    [D, M_, wide('w', 'w', 'Vrije ruimte tot de wand', 'Clear distance to the wall', 80, 30, 500), yes('r', 'r', 'Rubber voering', 'Rubber lining')],
    upwards(clampRing('r'), rods('aanlasmoer', [[[0, 'd / 2 + 26', 0], [0, 'd / 2 + 29', 0]]], 20, 'steel', 8), rods('stang', [[[0, 'd / 2 + 26', 0], [0, 'd / 2 + w + 26', 0]]], 'm', 'zinc', 12), rods('stangmoer', [[[0, 'd / 2 + w + 15', 0], [0, 'd / 2 + w + 22', 0]]], '1.85 * m', 'steel', 6), box('muurplaat', [-20, 20], ['d / 2 + w + 22', 'd / 2 + w + 26'], [-45, 45], M), rods('muurschroef', both((s) => [[0, 'd / 2 + w + 17', `${s} * 32`], [0, 'd / 2 + w + 22', `${s} * 32`]]), 13, 'steel', 6)),
    [['verzinkt', upTo(630)], ['rvs', main(400)]].flatMap(([f, list]) => rounds(['Wandbeugel', 'Wall bracket'], list, (d) => ({ m: rodSize(d) }), ['muurbeugel', 'kanaalbeugel', 'stijgleiding'], f)), { preview: 'd200', note: 'Het kanaal loopt omhoog. De wand ligt op de vrije ruimte plus 26 mm achter het kanaal.' }),
];

// --- Flat oval ---------------------------------------------------------------------------------
const [B, H] = [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height')];
const OVAL_SOURCE = [{ name: 'HAS-Vent, flat oval duct and fittings', url: 'https://has-vent.co.uk/flat-oval-duct-fittings', consulted: READ, use: 'De reeks breedten en hoogten.' }, OWN];
const OVAL_NOTE = 'De breedten en hoogten zijn gangbaar; welke combinaties leverbaar zijn, verschilt per fabrikant.';
const OVALS = [[320, 100], [320, 125], [360, 125], [320, 150], [400, 150], [480, 150], [555, 150], [400, 200], [520, 200], [635, 200], [800, 200], [520, 250], [635, 250], [800, 250], [960, 250], [635, 300], [800, 300], [960, 300], [1200, 300], [960, 400], [1200, 400], [1465, 400], [1200, 500], [1625, 500]];
const ovalSheet = (b) => (b <= 880 ? 0.8 : 1);
/** The outline of a flat oval, y across and z up, `o` larger all round. */
const oval = (o = '0', b = 'b', h = 'h', n = 12) => [1, -1].flatMap((s) => range(n + 1).map((i) => (((s > 0 ? -90 : 90) + (180 * i) / n) * Math.PI) / 180).map((g) => [`${s} * (${b} - ${h}) / 2 + ${Math.cos(g).toFixed(5)} * (${h} / 2 + ${o})`, `${Math.sin(g).toFixed(5)} * (${h} / 2 + ${o})`]));
const ovalTube = (id, x0, l, inner, outer, material, b = 'b', h = 'h') => prism(id, [oval(outer, b, h), oval(inner, b, h).reverse()], x0, l, material);
const ovalBead = (id, x, b = 'b', h = 'h') => ovalTube(id, x, 7, '0 - 2', `3 + 0.02 * ${h}`, M, b, h);
/** An oval spigot with two rubber rings that points outwards along x. */
const ovalMouth = (n, place, b = 'b', h = 'h') => [pose(`eind-${n}`, place), on(`eind-${n}`, ovalBead(`stootrand-${n}`, -6, b, h), ovalTube(`kraag-${n}`, 0, 60, '0 - 1 - t', '0 - 1', M, b, h), [18, 34].map((x, k) => ovalTube(`rubber-${2 * n + k - 1}`, x, 5, '0 - 1.1', '1.4', 'rubber', b, h)))];
const ovals = (names, list, values, aliases, finish, extra, tail = '') => list.map(([b, h]) => made(names, `${b} x ${h}`, { b, h, t: ovalSheet(b), ...values(b, h) }, [`${b}x${h}`, 'ovaal kanaal', 'platovaal', ...aliases], `${b}x${h}${tail}`, finish, extra));
/** How square a ring has to be to come close to a flat oval of b by h; 2 is a circle. */
const squareness = (b, h) => `2 + 0.85 * (${b} / ${h} - 1) / (1 + 0.12 * (${b} / ${h} - 1))`;
/** A tube through flat ovals along x: each ring has a place, a width, a height, and how far its middle lies aside and up. */
const ovalLoft = (id, rings) => [pose(`${id}-as`, { lean: -90 }), on(`${id}-as`, loft(id, [...rings.map((r) => [...r, '0']), ...rings.map((r) => [...r, 't']).reverse()].map(([x, b, h, y, z, o]) => { const n = squareness(`(${b})`, `(${h})`); return ring(x, `${y} + (${b}) / 2 - ${o}`, `${y} - (${b}) / 2 + ${o}`, `(${h}) - 2 * ${o}`, n, n, `0 - (${z})`); }), M, 'ring'))];
/** The section of half a flat oval duct that turns round a corner: the upper (1) or lower (-1) half, lying flat or upright. */
const halfWall = (up, upright_) => {
  // The version that is not shown is worked out as well, and has to stay beside the axis.
  const mid = upright_ ? 'Rm' : 'max(Rm, b / 2 + 5)';
  const arc = (o) => range(13).map((i) => (i * Math.PI) / 12).flatMap((g, i) => {
    const [c, q] = [Math.cos(g).toFixed(5), Math.sin(g).toFixed(5)];
    if (upright_) return [[`${mid} + ${c} * (h / 2 - ${o})`, `${up} * ((b - h) / 2 + ${q} * (h / 2 - ${o}))`]];
    return (i === 6 ? [1, -1] : [i < 6 ? 1 : -1]).map((s) => [`${mid} + ${s} * (b - h) / 2 + ${c} * (h / 2 - ${o})`, `${up} * ${q} * (h / 2 - ${o})`]);
  });
  const line = (o) => (upright_ ? [[`${mid} + h / 2 - ${o}`, 0], ...arc(o), [`${mid} - h / 2 + ${o}`, 0]] : arc(o));
  return [...line('0'), ...line('t').reverse()];
};
const turnedOval = (id, up, ...rest) => ({ id, type: 'bend@1', inputs: [{ name: 'section', loops: [halfWall(up, ...rest).map(([x, y]) => ({ x: String(x), y: String(y) }))] }, { name: 'angle', expression: 'a' }, { name: 'material', text: M }] });
const OVAL = [
  air('kanaal-ovaal-spiraal', 'IfcDuctSegment', ['Spiraalkanaal, platovaal', 'Spiral duct, flat oval'], ['Platgedrukte spiraalbuis voor waar weinig hoogte is, naar keuze met isolatie en een mantel van folie.', 'Flattened spiral duct for where there is little height, optionally with insulation and a foil jacket.'],
    [B, H, T, L(1500, 6000, 400), size('i', 'i', 'Dikte isolatie', 'Insulation thickness', { minimum: 0 }), ...TURNS, length('o', 'O', 'Omtrek', 'Circumference')],
    [ovalTube('buis', 0, 'L', '0 - t', '0', M),
      (() => { const at = oval('1.2', 'b', 'h', 8); const flat = '(b - h)'; const arc = '1.5708 * h';
        // How far along the seam each corner lies, over the perimeter.
        const way = at.map((_, i) => (i < 9 ? `${i / 8} * ${arc}` : `${arc} + ${flat} + ${(i - 9) / 8} * ${arc}`));
        const corners = [...at.map((p, i) => [`p * (${way[i]}) / o + 6`, ...p]), ['p + 6', ...at[0]]];
        return [pose('windingen', { countX: 'n', stepX: 'p' }), on('windingen', rods('spiraalnaad', corners.slice(1).map((c, i) => [corners[i], c]), 4.5, M, 6))]; })(),
      pose('omhuld', { countX: 'if(i > 0, 1, 0)' }), on('omhuld', ovalTube('isolatie', 70, 'L - 140', '4', 'max(i, 5)', 'wool'), ovalTube('folie', 74, 'L - 148', 'max(i, 5)', 'max(i, 5) + 1.5', FOIL), [74, 'L - 124'].map((x, k) => ovalTube(`kleefband-${k + 1}`, x, 50, 'max(i, 5) + 1.4', 'max(i, 5) + 2.6', 'foil')))],
    [...ovals(['Ovaal spiraalkanaal', 'Oval spiral duct'], OVALS, () => ({ i: 0 }), ['ovale spirobuis'], 'verzinkt'), ...ovals(['Ovaal spiraalkanaal', 'Oval spiral duct'], OVALS.filter(([b]) => b <= 1200), () => ({ i: 25 }), ['ovale spirobuis', 'geïsoleerd'], 'verzinkt', ['isolatie 25 mm', 'insulation 25 mm'], '-i25'), ...['rvs', 'zwart'].flatMap((f) => ovals(['Ovaal spiraalkanaal', 'Oval spiral duct'], OVALS.filter(([b]) => b <= 800), () => ({ i: 0 }), ['ovale spirobuis', 'zichtwerk'], f))],
    { formulas: [...turns('(L - 8)'), { parameter: 'o', expression: '2 * (b - h) + 3.1416 * h' }], preview: '520x200', sources: OVAL_SOURCE, note: OVAL_NOTE }),
  air('bocht-ovaal-glad', 'IfcDuctFitting', ['Gebogen bocht, platovaal', 'Curved bend, flat oval'], ['Bocht met een vloeiende ronding voor een platovaal kanaal, liggend of staand.', 'Bend with a smooth curve for a flat oval duct, lying flat or upright.'],
    [B, H, T, A, flag('s', 'Staand (over de lage kant)', 'Upright (over the short side)'), wide('ri', 'r_i', 'Binnenstraal', 'Inner radius', 100, 50, 1000), length('Rm', 'R', 'Straal hartlijn', 'Radius of the centre line')],
    [pose('liggend', { countX: 'if(s, 0, 1)' }), on('liggend', [1, -1].map((u, i) => turnedOval(`bocht-${i + 1}`, u, false))), pose('staand', { countX: 'if(s, 1, 0)' }), on('staand', [1, -1].map((u, i) => turnedOval(`bocht-${i + 3}`, u, true))),
      [['liggend', 0], ['staand', 1]].flatMap(([within, k]) => [[1, { dx: 'Rm', swing: -90 }], [2, { dx: 'Rm * cos(a)', dy: 'Rm * sin(a)', swing: '90 + a' }]].map(([n, place]) => { const m = n + 2 * k; const out = k ? (loops) => loops.map((l) => l.map(([y, z]) => [`0 - (${z})`, y])) : (loops) => loops; const shell = (id, x, l, inner, outer, paint) => prism(id, out([oval(outer), oval(inner).reverse()]), x, l, paint); return [pose(`eind-${m}`, place, within), on(`eind-${m}`, shell(`stootrand-${m}`, -6, 7, '0 - 2', '3 + 0.02 * h', M), shell(`kraag-${m}`, 0, 60, '0 - 1 - t', '0 - 1', M), [18, 34].map((x, q) => shell(`rubber-${2 * m + q - 1}`, x, 5, '0 - 1.1', '1.4', 'rubber')))]; }))],
    [[90, false, 24], [45, false, 14], [90, true, 14], [45, true, 11]].flatMap(([a, s, count]) => ovals(['Ovale bocht', 'Oval bend'], OVALS.slice(0, count), () => ({ a, s }), ['ovale bocht', `${a}°`, s ? 'staande bocht' : 'liggende bocht'], 'verzinkt', s ? [`staand ${a} graden`, `upright ${a} degrees`] : [`liggend ${a} graden`, `flat ${a} degrees`], `-${a}-${s ? 'staand' : 'liggend'}`)),
    { formulas: [{ parameter: 'Rm', expression: 'ri + if(s, h, b) / 2' }], preview: '520x200-90-liggend', sources: OVAL_SOURCE, note: `${OVAL_NOTE} De staande bocht ligt op tekening ook plat: de draairichting ligt in het platte vlak.` }),
  air('verloop-ovaal', 'IfcDuctFitting', ['Verloopstuk, platovaal', 'Reducer, flat oval'], ['Verloop tussen twee platovale kanalen, op één hartlijn of met een gelijke onderkant.', 'Reducer between two flat oval ducts, on one centre line or flush at the bottom.'],
    [B, H, size('b2', 'b_2', 'Kleine breedte', 'Small width'), size('h2', 'h_2', 'Kleine hoogte', 'Small height'), T, flag('g', 'Onderkant gelijk', 'Flush at the bottom'), length('l', 'l', 'Lengte verloop', 'Length of the taper'), length('v', 'v', 'Verschuiving hartlijn', 'Shift of the centre line')],
    [ovalLoft('verloop', [[-20, 'b', 'h', 0, 0], [0, 'b', 'h', 0, 0], ['l', 'b2', 'h2', 0, 'v'], ['l + 20', 'b2', 'h2', 0, 'v']]), ovalMouth(1, { dx: -20, lean: 180 }), ovalMouth(2, { dx: 'l + 20', dz: 'v' }, 'b2', 'h2')],
    [false, true].flatMap((g) => OVALS.flatMap(([b, h], i) => OVALS.slice(0, i).filter(([p, q]) => p < b && q <= h && (g ? q < h : true) && p / b > 0.6 && q / h > 0.55).slice(-2).map(([p, q]) => made(['Ovaal verloop', 'Oval reducer'], `${b} x ${h} / ${p} x ${q}`, { b, h, b2: p, h2: q, t: ovalSheet(b), g }, [`${b}x${h}/${p}x${q}`, 'platovaal', 'ovaal verloopstuk'], `${b}x${h}-${p}x${q}${g ? '-onder' : ''}`, 'verzinkt', g ? ['onderkant gelijk', 'flush bottom'] : undefined)))),
    { formulas: [{ parameter: 'l', expression: 'max(100, 0.9 * (b - b2))' }, { parameter: 'v', expression: 'if(g, (h2 - h) / 2, 0)' }], preview: '635x200-520x200', sources: OVAL_SOURCE, note: OVAL_NOTE }),
  air('overgang-ovaal-rond', 'IfcDuctFitting', ['Overgang van ovaal naar rond', 'Transition from oval to round'], ['Liggende overgang van een platovaal naar een rond kanaal, open getekend en met rubberringen.', 'Lying transition from a flat oval to a round duct, drawn open and with rubber seals.'],
    [B, H, D, T, flag('g', 'Onderkant gelijk', 'Flush at the bottom'), length('l', 'l', 'Lengte verloop', 'Length of the taper'), length('v', 'v', 'Verschuiving hartlijn', 'Shift of the centre line')],
    [ovalLoft('verloop', [[-20, 'b', 'h', 0, 0], ...[0, 0.25, 0.5, 0.75, 1].map((u) => [`${u} * l`, `${1 - u} * b + ${u} * d`, `${1 - u} * h + ${u} * d`, 0, `${u} * v`]), ['l + 20', 'd', 'd', 0, 'v']]), ovalMouth(1, { dx: -20, lean: 180 }), mouth(3, { dx: 'l + 20', dz: 'v' })],
    [false, true].flatMap((g) => OVALS.slice(0, g ? 15 : 24).flatMap(([b, h]) => { const same = (2 * (b - h) + Math.PI * h) / Math.PI; const near = [...D80].sort((p, q) => Math.abs(p - same) - Math.abs(q - same)); return near.slice(0, g ? 1 : 2).map((d) => made(['Overgang', 'Transition'], `${b} x ${h} / Ø${d}`, { b, h, d, t: ovalSheet(b), g }, [`${b}x${h}/${d}`, 'ovaal naar rond', 'platovaal'], `${b}x${h}-d${d}${g ? '-onder' : ''}`, 'verzinkt', g ? ['onderkant gelijk', 'flush bottom'] : undefined)); })),
    { formulas: [{ parameter: 'l', expression: 'max(150, 0.7 * (b - d))' }, { parameter: 'v', expression: 'if(g, (d - h) / 2, 0)' }], preview: '520x200-d400', sources: OVAL_SOURCE, note: `${OVAL_NOTE} De ronde maat heeft ongeveer dezelfde omtrek als het ovaal.` }),
  air('sprong-ovaal', 'IfcDuctFitting', ['Sprongstuk, platovaal', 'Offset, flat oval'], ['Platovaal kanaalstuk dat vloeiend omhoog, omlaag of opzij verspringt.', 'Flat oval duct piece that shifts smoothly up, down or sideways.'],
    [B, H, T, wide('v', 'v', 'Verspringing omhoog', 'Offset upwards', 150, -600, 600), wide('u', 'u', 'Verspringing opzij', 'Offset sideways', 0, -600, 600), wide('l', 'l', 'Lengte', 'Length', 600, 300, 3000)],
    [ovalLoft('sprong', [[-20, 0], ...range(13).map((i) => i / 12).map((k) => [`${k.toFixed(5)} * l`, Number(((1 - Math.cos(Math.PI * k)) / 2).toFixed(5))]), ['l + 20', 1]].map(([x, k]) => [x, 'b', 'h', `${k} * u`, `${k} * v`])), ovalMouth(1, { dx: -20, lean: 180 }), ovalMouth(2, { dx: 'l + 20', dy: 'u', dz: 'v' })],
    [[150, 0, ['omhoog', 'upwards'], '-hoog', 18], [0, 200, ['opzij', 'sideways'], '-zij', 18]].flatMap(([v, u, words, id, count]) => ovals(['Ovaal sprongstuk', 'Oval offset'], OVALS.slice(0, count), (b, h) => ({ v, u, l: Math.max(500, 2 * h) }), ['etagestuk', 'verspringing', 'ovale sprong'], 'verzinkt', words, id)), { preview: '520x200-hoog', sources: OVAL_SOURCE, note: OVAL_NOTE }),
  air('zadelstuk-ovaal', 'IfcDuctFitting', ['Zadelstuk op platovaal kanaal', 'Saddle branch on a flat oval duct'], ['Ronde aftakking met een voetplaat voor de vlakke kant van een platovaal kanaal.', 'Round branch with a base plate for the flat side of a flat oval duct.'],
    [B, H, D2, T, HOST],
    [pose('hoofd', { countX: 'if(k, 1, 0)' }), on('hoofd', ovalTube('kanaal', '-d2 / 2 - 140', 'd2 + 280', '0 - t', '0', 'zinc')), (() => { const [x, y] = ['(d2 / 2 + 35)', '(min(d2 / 2 + 35, (b - h) / 2))']; return [upright('voetplaat', [[[`${x} - 12`, `0 - ${y}`], [x, `12 - ${y}`], [x, `${y} - 12`], [`${x} - 12`, y], [`12 - ${x}`, y], [`0 - ${x}`, `${y} - 12`], [`0 - ${x}`, `12 - ${y}`], [`12 - ${x}`, `0 - ${y}`]], range(32).map((i) => (-i * Math.PI) / 16).map((g) => [`${Math.cos(g).toFixed(5)} * (d2 / 2 - t)`, `${Math.sin(g).toFixed(5)} * (d2 / 2 - t)`])], 'h / 2', 1.5, M),
      rods('schroef', [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => ['h / 2 + 1', 'h / 2 + 6'].map((z) => [`${p} * (${x} - 11)`, `${q} * (${y} - 11)`, z])), 8, 'steel', 6)]; })(),
      post('aftakking', [['h / 2 + 1', 'd2 / 2 - t'], ['h / 2 + 40', 'd2 / 2 - t'], ['h / 2 + 40', 'd2 / 2'], ['h / 2 + 10', 'd2 / 2'], ['h / 2 + 1.4', 'd2 / 2 + 6'], ['h / 2 + 1', 'd2 / 2 + 6']], M), mouth(1, { dz: 'h / 2 + 40', lean: 90 }, 'd2')],
    OVALS.flatMap(([b, h]) => MAIN.filter((d2) => d2 + 24 <= b - h && d2 >= 100).slice(-3).map((d2) => made(['Zadelstuk', 'Saddle'], `${b} x ${h} / Ø${d2}`, { b, h, d2, t: ovalSheet(b) }, [`${b}x${h}/${d2}`, 'platovaal', 'aftakking ovaal'], `${b}x${h}-d${d2}`))), { preview: '520x200-d200', sources: OVAL_SOURCE, note: `${OVAL_NOTE} Het getoonde stuk hoofdkanaal hoort er niet bij en kan uit; de opening daarin is niet getekend.` }),
];

export const FAMILIES = tidy([...STRAIGHT, ...SOFT, ...FABRIC, ...BENDS, ...BRANCHES, ...JOINTS, ...ACCESS, ...PASSAGES, ...HANGERS, ...OVAL]);
export const CODES = {
  'spiraalkanaal-rond': '57',
  'spiraalkanaal-geisoleerd': '57',
  'spiraalkanaal-dubbelwandig': '57',
  'kanaal-epp': '57',
  'bocht-epp': '57',
  'ventilatieslang-aluminium': '57',
  'ventilatieslang-geisoleerd': '57',
  'ventilatieslang-kunststof': '57',
  'kanaal-kunststof-rond': '57',
  'bocht-kunststof-rond': '57',
  'textielkanaal': '57',
  'textielkanaal-halfrond': '57',
  'bocht-segment-rond': '57',
  'bocht-geperst-rond': '57',
  'bocht-condens-rond': '57',
  'sprong-bochten-rond': '57',
  'zadelstuk-rond': '57',
  't-stuk-verloop-rond': '57',
  't-stuk-dubbel-rond': '57',
  'broekstuk-rond': '57',
  'verloop-lang-rond': '57',
  'verloop-excentrisch-rond': '57',
  'mof-rond': '57',
  'koppelband-rond': '57',
  'flensring-rond': '57',
  'eindkap-condens-rond': '57',
  'telescoopstuk-rond': '57',
  'inspectieluik-rond': '57',
  'inspectie-t-stuk-rond': '57',
  'muurdoorvoer-rond': '57',
  'dakdoorvoer-rond': '57',
  'dakopstand-rond': '57',
  'ventielplenum': '57',
  'ophangbeugel-rond': '57',
  'ophangband-rond': '57',
  'trapeze-rond': '57',
  'wandbeugel-rond': '57',
  'kanaal-ovaal-spiraal': '57',
  'bocht-ovaal-glad': '57',
  'verloop-ovaal': '57',
  'overgang-ovaal-rond': '57',
  'sprong-ovaal': '57',
  'zadelstuk-ovaal': '57',
};
export const ENGLISH = {
  'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.': 'The sizes are our own example; the shape does not stand for an existing product.',
  'De naad ligt om de 137 mm, de gebruikelijke breedte van de strook.': 'The seam lies every 137 mm, the usual width of the strip.',
  'Eigen maten als voorbeeld': 'Own sizes as an example',
  'De ribben zijn als losse ringen getekend, minder fijn dan in het echt.': 'The ribs are drawn as separate rings, less fine than in reality.',
  'De openingen staan om de 150 mm; het aantal en de maat volgen uit de berekening van de luchtverdeling.': 'The openings are 150 mm apart; their number and size follow from the calculation of the air distribution.',
  'Het plafond ligt op z = 0.': 'The ceiling lies at z = 0.',
  'De afvoer krijgt een sifon; die is niet getekend.': 'The drain gets a trap; it is not drawn.',
  'Is de gewenste verspringing kleiner dan met deze bochten kan, dan geldt de kleinste maat die past.': 'If the offset asked for is smaller than these bends allow, the smallest size that fits applies.',
  'Het getoonde stuk hoofdkanaal hoort er niet bij en kan uit.': 'The piece of main duct shown is not part of it and can be switched off.',
  'De opening onder de aftakking is niet getekend.': 'The opening under the branch is not drawn.',
  'De laatste maat in de naam is de aftakking.': 'The last size in the name is the branch.',
  'De twee takken overlappen elkaar vlak na de splitsing; aan de binnenkant is dat te zien.': 'The two branches overlap just after the split; this can be seen on the inside.',
  'De wand loopt onder 15 graden.': 'The wall runs at 15 degrees.',
  'De bovenrand schuift in het kanaal; de afvoer krijgt een sifon, die niet is getekend.': 'The upper edge slides into the duct; the drain gets a trap, which is not drawn.',
  'Het getoonde stuk kanaal hoort er niet bij en kan uit.': 'The piece of duct shown is not part of it and can be switched off.',
  'De opening in het kanaal is niet getekend.': 'The opening in the duct is not drawn.',
  'Dit is geen brandwerende doorvoer; daarvoor geldt de verklaring van een fabrikant.': 'This is not a fire-resistant lead-through; for that the declaration of a manufacturer applies.',
  'Het dakvlak gaat door z = 0 bij het hart van het kanaal en loopt omhoog naar de achterkant.': 'The roof plane passes through z = 0 at the middle of the duct and rises towards the back.',
  'De onderkant van het plafond ligt op z = 0.': 'The underside of the ceiling lies at z = 0.',
  'Het kanaal loopt van voor naar achter.': 'The duct runs from front to back.',
  'Het plafond ligt op hoogte H boven het hart van het kanaal.': 'The ceiling lies at height H above the middle of the duct.',
  'Het kanaal loopt omhoog.': 'The duct runs upwards.',
  'De wand ligt op de vrije ruimte plus 26 mm achter het kanaal.': 'The wall lies at the clear distance plus 26 mm behind the duct.',
  'De breedten en hoogten zijn gangbaar; welke combinaties leverbaar zijn, verschilt per fabrikant.': 'The widths and heights are common ones; which combinations can be supplied differs per manufacturer.',
  'De reeks breedten en hoogten.': 'The series of widths and heights.',
  'De staande bocht ligt op tekening ook plat: de draairichting ligt in het platte vlak.': 'The upright bend also lies flat in the drawing: it turns in the horizontal plane.',
  'De ronde maat heeft ongeveer dezelfde omtrek als het ovaal.': 'The round size has about the same circumference as the oval.',
  'Het getoonde stuk hoofdkanaal hoort er niet bij en kan uit; de opening daarin is niet getekend.': 'The piece of main duct shown is not part of it and can be switched off; the opening in it is not drawn.',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-ducts-round.mjs')) writeFamilies(FAMILIES);
