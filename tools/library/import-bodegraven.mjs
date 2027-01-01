// Makes the fixings of Gebr. Bodegraven (GB): joist hangers, brackets, straps, wall plate and floor
// anchors, cavity ties, insulation plugs, packers, slab edge forms and post supports. The sizes come from
// the product pages of the maker (sources/bodegraven); the drawings are ours.
//   node tools/library/import-bodegraven.mjs
// Folded articles stand with their width along x, y comes out of the wall and z goes up.
import { readFileSync } from 'node:fs';
import { SFB, T, size } from './climate.mjs';
import { circle, cuts, deal, facing, holesOf, lying, rect, rounded, shapeOf, sided, strip, upright } from './folded.mjs';
import { madeOf } from './import-cladding.mjs';
import { READ } from './import-cranes.mjs';
import { IFC, NLSFB, node, type, writeFamilies } from './import-library-parts.mjs';

const DATA = JSON.parse(readFileSync(new URL('sources/bodegraven/products.json', import.meta.url), 'utf8'));
const [ZINC, RVS, PLASTIC, RUBBER] = ['staal-thermisch-verzinkt', 'staal-rvs', 'generiek', 'epdm'];
const NAMES = {
  l: ['l', 'Lengte', 'Length'], l1: ['l_1', 'Lengte 1', 'Length 1'], l2: ['l_2', 'Lengte 2', 'Length 2'], l3: ['l_3', 'Lengte 3', 'Length 3'], l4: ['l_4', 'Lengte 4', 'Length 4'],
  b: ['b', 'Breedte', 'Width'], b1: ['b_1', 'Breedte 1', 'Width 1'], b2: ['b_2', 'Breedte 2', 'Width 2'], h: ['h', 'Hoogte', 'Height'], h1: ['h_1', 'Hoogte 1', 'Height 1'], h2: ['h_2', 'Hoogte 2', 'Height 2'],
  t: ['t', 'Dikte', 'Thickness'], t1: ['t_1', 'Dikte 1', 'Thickness 1'], t2: ['t_2', 'Dikte 2', 'Thickness 2'], f: ['f', 'Flens', 'Flange'], lip: ['l_p', 'Lip', 'Lip'], d: ['d', 'Diameter', 'Diameter'],
  wb: ['b_h', 'Breedte hout', 'Timber width'], wh: ['h_h', 'Hoogte hout', 'Timber height'], jog: ['v', 'Verzet', 'Offset'], gap: ['a', 'Tussenmaat', 'Gap'], hook: ['h_k', 'Haak', 'Hook'], tl: ['l_d', 'Draadlengte', 'Thread length'],
  pl: ['l_pl', 'Lengte plaat', 'Plate length'], pb: ['b_pl', 'Breedte plaat', 'Plate width'], pt: ['t_pl', 'Dikte plaat', 'Plate thickness'], off: ['e', 'Hart draad tot rand plaat', 'Rod axis to plate edge'],
  thread: ['M', 'Metrische draad', 'Metric thread'], td: ['d_d', 'Draaddiameter', 'Thread diameter'], plate: ['d_s', 'Diameter schotel', 'Plate diameter'], s1: ['s_1', 'Kleinste spouw', 'Smallest cavity'], s2: ['s_2', 'Grootste spouw', 'Largest cavity'], i1: ['i_1', 'Dunste isolatie', 'Thinnest insulation'], i2: ['i_2', 'Dikste isolatie', 'Thickest insulation'],
};
const PLAIN = 'Maten van de fabrikant. Buigstralen zijn aangenomen.';
const HOLES = 'Maten, aantal en grootte van de gaten komen van de fabrikant; hun plaats op de plaat en de buigstralen zijn aangenomen. Neem voor het boren de maattekening van de fabrikant.';
const WIRE = 'Maten van de fabrikant. De golven, de draad en de uiteinden zijn vereenvoudigd.';

// --- Sizes ---------------------------------------------------------------------------------------------
const COLOURS = { Oranje: [0.93, 0.45, 0.1], Zwart: [0.13, 0.13, 0.14], Blauw: [0.12, 0.33, 0.66], Rood: [0.75, 0.13, 0.12], Groen: [0.2, 0.52, 0.26], Geel: [0.95, 0.77, 0.12], Bruin: [0.42, 0.27, 0.17], Grijs: [0.55, 0.57, 0.6], Wit: [0.93, 0.93, 0.91], Paars: [0.45, 0.27, 0.55], Transparant: [0.86, 0.89, 0.9] };
const plain = (s) => String(s).replaceAll(/\s+/g, ' ').trim();
const FINISH = / ?\b(ZM|SV|EPZ|EPW|TV|EV|VD|VB|BL|ZV|AL|GA|NY)(-\d)?\b/g;
const materialOf = ({ material = 'Staal', finish }) => (/RVS/.test(material) || finish === 304 ? RVS : /^Kunststof$/.test(material) ? PLASTIC : /Rubber/.test(material) ? RUBBER : ZINC);
const number = (v) => typeof v === 'number';
/** The sizes that the maker writes as text: a cavity with its margin, a thread, a disc, an insulation range. */
function read(v) {
  const more = {};
  const cavity = /^(\d+) ?\+\/- ?(\d+)$/.exec(v.cavity ?? '');
  if (cavity) [more.s1, more.s2] = [Number(cavity[1]) - Number(cavity[2]), Number(cavity[1]) + Number(cavity[2])];
  const thread = /(\d+(?:,\d+)?)x(\d+)/.exec(v.wire ?? v.drive ?? '');
  if (thread) [more.td, more.tl] = [Number(thread[1].replace(',', '.')), Number(thread[2])];
  if (typeof v.plate === 'string') more.plate = Number(v.plate.split('/')[1]);
  const insulation = /^(\d+) t\/m (\d+)$/.exec(v.insulation ?? '');
  if (insulation) [more.i1, more.i2] = [Number(insulation[1]), Number(insulation[2])];
  return { ...v, ...more };
}
/** The articles of a product, those that differ in finish only taken together. */
function articles(title, keep = () => true, fill = {}) {
  const groups = new Map();
  for (const [article, name, raw] of DATA.products[title].rows) {
    const v = { ...fill, ...read(raw) };
    if (!keep(v)) continue;
    const key = JSON.stringify([Object.entries(v).filter(([k]) => !['finish', 'grade', 'material', 'colour', 'wood', 'floor', 'kind'].includes(k)).sort(([a], [b]) => (a < b ? -1 : 1)), materialOf(v)]);
    const group = groups.get(key) ?? { v, material: materialOf(v), articles: [], names: [] };
    group.articles.push(article);
    group.names.push(plain(name));
    groups.set(key, group);
  }
  return [...groups.values()];
}

const SPOTS = { folder: 'bevestigingsmiddelen', timber: ['connections', 'IfcDiscreteAccessory'], wall: ['masonry', 'IfcDiscreteAccessory'], fixing: ['fasteners', 'IfcMechanicalFastener'], edge: ['site', 'IfcDiscreteAccessory'], packer: ['parts', 'IfcDiscreteAccessory'] };
const PLACE = NLSFB('Hangt af van de plaats en de toepassing in het gebouw.');
const slug = (s) => s.toLowerCase().normalize('NFD').replaceAll(/[̀-ͯ]/g, '').replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-|-$/g, '');
const missing = [];

/**
 * One component: a product of the maker and all its sizes. `draw` gives either the parts of an article
 * (from folded.mjs), or `nodes` when a size can be drawn from its parameters alone.
 */
function made(title, [nl, en], text, spot, sfb, draw, { note = HOLES, keep, fill, id, preview, lod = 350, nodes, label } = {}) {
  const rows = articles(title, keep, fill);
  const keys = Object.keys(NAMES).filter((k) => rows.every(({ v }) => number(v[k])));
  const main = rows[0].material;
  const several = nodes && new Set(rows.map((r) => r.material)).size > 1;
  const names = rows.map(({ v, names: [first] }) => plain((label?.(v) ?? first).replaceAll(FINISH, '')) || keys.map((k) => v[k]).join(' x '));
  const types = rows.map(({ v, articles: art, names: full, material }, i) => {
    const twice = names.filter((n) => n === names[i]).length > 1;
    const own = `${names[i]}${twice ? `, ${art[0]}` : ''}`;
    const parts = draw?.(v);
    if (parts?.missed?.length) missing.push(`${title} ${art[0]}: ${parts.missed.map((o) => `${o.w}x${o.l}`).join(' ')}`);
    const colour = COLOURS[v.colour];
    return {
      ...type(`GB ${nl} ${own}`, `GB ${en} ${own}`, { ...Object.fromEntries(keys.map((k) => [k, v[k]])), ...(several ? { material } : {}) }, [...new Set([...art, names[i], ...full.filter(Boolean), nl, en, ...(v.wood ? [String(v.wood)] : [])])], `art-${slug(art[0])}`),
      product: { manufacturer: 'Gebr. Bodegraven', article: art.join(' / ') },
      ...(parts ? { shape: shapeOf(parts.map((p) => ({ ...p, ...(material === main ? {} : { material }) })), material) } : {}),
      ...(colour && [PLASTIC, RUBBER].includes(material) ? { colours: { deel: [...colour, 0.5] } } : {}),
    };
  });
  const [category, ifc] = SPOTS[spot];
  return {
    id: id ?? `gb-${slug(title.replace(/^GB-/, '').replace(/^UNI-/, 'uni-'))}`, name: [`GB ${nl}`, `GB ${en}`], text, folder: SPOTS.folder, category, material: main, lod,
    classification: [IFC(ifc), sfb ? SFB(sfb) : PLACE], parameters: [...keys.map((k) => ({ ...size(k, ...NAMES[k]), ...(k === 'i1' ? { minimum: 0 } : {}) })), ...(several ? [madeOf([...new Set(rows.map((r) => r.material))])] : [])],
    nodes: nodes ? nodes(several ? '=' : main).flat(9) : [node('doorsnede', 'typeShape', {}), node('deel', 'typeParts', {}, { material: main })],
    types, preview: preview ?? types[0].id,
    sources: [{ name: 'GB, productpagina', url: `${DATA.site}${DATA.products[title].page}`, consulted: READ, use: 'De maten, gaten en artikelnummers' }], note,
  };
}

// --- Folded and punched steel -----------------------------------------------------------------------------
const H = holesOf;
/** Parts put together, with the holes that found no place. */
const all = (...lists) => Object.assign(lists.flat(), { missed: lists.flatMap((l) => l.missed ?? []) });
/** Plates with their own outlines, over which the holes of an article are dealt out. */
function punched(holes, plates) {
  const fields = plates.filter((p) => p.field);
  const { puts, missed } = deal(holes, fields.map((p) => p.field));
  return Object.assign(plates.map(({ make, loops, field, at, t }, i) => make(`p${i}`, [...loops, ...(field ? cuts(puts[fields.indexOf(plates[i])]) : [])], at, t)), { missed });
}
const flat = (v, { l = v.l, b = v.b, t = v.t, corner = 0, ...more } = {}) => strip('s', [[-l / 2, 0], [l / 2, 0]], b, t, { holes: H(v), corner, ...more });
const angle = (out, up, options = {}) => (v) => strip('s', [[v[out], 0], [0, 0], [0, v[up]]], options.wide ? v[options.wide] : v.b, v.t, { holes: H(v), corner: options.corner ?? 0, ...(options.r ? { r: options.r } : {}) });
/** A bracket with its lying leg on top, as it hangs over the edge of a floor. */
const hanging = (out, down, options = {}) => (v) => strip('s', [[0, -v[down]], [0, 0], [v[out], 0]], v.b, v.t, { holes: H(v), corner: 4, ...options });
/** A plate with a slot that is open at one side; the holes stand at the closed side. */
const slotted = (v, corner) => {
  const [a, b] = String(v.slit).replaceAll(',', '.').split('x').map(Number);
  const [w, d] = [Math.min(a, b), Math.max(a, b)];
  return flat(v, { legs: { 0: (x0, x1, y0, y1) => [rounded([[x0, y0, corner], [x1, y0, corner], [x1, y1, corner], [w / 2, y1], [w / 2, y1 - d + w / 2], [-w / 2, y1 - d + w / 2], [-w / 2, y1], [x0, y1, corner]]).map((p) => (p[0] === w / 2 && Math.abs(p[1] - (y1 - d + w / 2)) < 1e-9 ? [p[0], p[1], -1] : p))] }, fields: { 0: (x0, x1, y0, y1) => [[x0 + 2, x1 - 2], [y0 + 0.5, y1 - d]] } });
};
/** A hanger round a joist: a bottom, two sides and what goes with them. */
const hanger = (v, { w, high, deep, t = v.t, side, back = false, lip = 0, flange = 0, from = 0, bottom = true, spot }) => punched(H(v), [
  ...(bottom ? [{ make: lying, loops: [rect([-w / 2 - t, w / 2 + t], [0, deep])], at: -t, t, field: [[-w / 2, w / 2], [t, deep]] }] : []),
  ...[-w / 2 - t, w / 2].map((x) => ({ make: sided, loops: [side], at: x, t, field: spot ?? [[t + 1, Math.min(...side.filter(([, z]) => z > high * 0.6).map(([y]) => y).filter((y) => y > 0)) - 1], [2, high * 0.94]] })),
  ...(back ? [{ make: facing, loops: [rect([-w / 2, w / 2], [0, high])], at: 0, t, field: [[-w / 2 + 1, w / 2 - 1], [2, high - 2]] }] : []),
  ...(lip ? [{ make: lying, loops: [rounded([[-w / 2, -lip, 4], [w / 2, -lip, 4], [w / 2, t], [-w / 2, t]])], at: high, t, field: [[-w / 2 + 1, w / 2 - 1], [-lip + 1, -1]] }] : []),
  ...(flange ? [-1, 1].map((s) => { const x = [w / 2 + t, w / 2 + t + flange]; const xs = s > 0 ? x : [-x[1], -x[0]]; return { make: facing, loops: [rounded([[xs[0], from, s < 0 ? 8 : 0], [xs[1], from, s > 0 ? 8 : 0], [xs[1], high, s > 0 ? 8 : 0], [xs[0], high, s < 0 ? 8 : 0]])], at: 0, t, field: [[xs[0] + 1, xs[1] - 1], [from + 2, high - 2]] }; }) : []),
]);
const gbs = (lip) => (v) => hanger(v, { w: v.wb, high: v.wh, deep: 55, back: true, lip: lip ? v.lip : 0, side: [[0, 0], [55, 0], [55, v.wh * 0.35], [32, v.wh * 0.96], [0, v.wh]] });
const heavy = (v) => { const [w, h] = [v.wb, v.h]; return hanger(v, { w, high: h, deep: 80, flange: 42, from: h * 0.36, side: [[0, 0], [80, 0], [80, h * 0.26], [42, h * 0.55], [42, h], [0, h]] }); };
const box = (deep, flange) => (v) => { const [w, h] = [v.wb ?? v.b, v.h]; return hanger(v, { w, high: h, deep, flange, side: rect([0, deep], [0, h]) }); };
const mirror = (parts, about) => parts.map((p) => (!p.axis ? { ...p, loops: p.loops.map((l) => l.map(([y, z, b = 0]) => [2 * about - y, z, b])).map(turned) } : p.axis === 'y' ? { ...p, from: 2 * about - p.from - p.length } : { ...p, loops: p.loops.map((l) => l.map(([x, y, b = 0]) => [x, 2 * about - y, b])).map(turned) }));
const turned = (loop) => loop.map((_, i) => { const p = loop.at(-1 - i); const before = loop.at(-2 - i) ?? loop.at(-1); return [p[0], p[1], before[2]]; });
/** A strip with a quarter turn in it: its lower part seen from the front, its upper part from the side. */
function twisted(v, low, high, { foot = 0, b = v.b, t = v.t } = {}) {
  const total = low + high + 40;
  const half = punched(H(v), [
    ...(foot ? [{ make: lying, loops: [rect([-b / 2, b / 2], [t / 2, foot])], at: 0, t, field: [[-b / 2 + 1, b / 2 - 1], [t + 2, foot - 1]] }] : []),
    { make: facing, loops: [rect([-b / 2, b / 2], [0, low])], at: -t / 2, t, field: [[-b / 2 + 1, b / 2 - 1], [t + 3, low]] },
    { make: sided, loops: [rounded([[-b / 2, low + 40], [b / 2, low + 40], [b / 2, total, 5], [-b / 2, total, 5]])], at: -t / 2, t, field: [[-b / 2 + 1, b / 2 - 1], [low + 40, total - 2]] },
  ]);
  const steps = 10;
  const twist = Array.from({ length: steps }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 2 / steps; return lying(`w${i}`, [rect([-b / 2, b / 2], [-t / 2, t / 2]).map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)])], low + (i * 40) / steps, 40 / steps); });
  return all(half, twist);
}
const gusset = (y, z, along, up, t) => sided('g', [[[y, z], [y + along, z], [y, z + up]]], -t / 2, t);
/** Anchor for a wall plate: a strip with its end up, and a second upright that holds the timber. */
const fShaped = (second, brace) => (v) => { const y = v.t + (v.wb ?? 71); return all(strip('s', [[v.l, 0], [0, 0], [0, v.h]], v.b, v.t, { holes: H(v) }), second(v, y), brace ? [gusset(y + v.t, v.t, Math.min(v.h * 0.8, v.l - y - v.t - 10), v.h * 0.8, v.t)] : []); };
const welded = (v, y) => [facing('u', [rect([-v.b / 2, v.b / 2], [v.t, v.h])], y, v.t)];
const ring = ([x0, x1], [y0, y1], t) => [rect([x0, x1], [y0, y1]), turned(rect([x0 + t, x1 - t], [y0 + t, y1 - t]))];
const L_WIDE = (v) => strip('s', [[v.f ?? v.b, 0], [0, 0], [0, v.h]], v.l, v.t, { holes: H(v) });
/** The outline of folded sheet with a raised middle, seen along its length. */
const ribbed = (b, h, t) => { const p = [[-b / 2, 0], [-b * 0.2, 0], [-b * 0.12, h - t], [b * 0.12, h - t], [b * 0.2, 0], [b / 2, 0]]; return [...p, ...p.toReversed().map(([x, z]) => [x, z + t])]; };

const TIMBER = [
  made('Balkdrager GBS KL', ['balkdrager GBS-KL', 'joist hanger GBS-KL'], ['Balkdrager met een korte lip die over de hoofdbalk haakt.', 'Joist hanger with a short lip that hooks over the main beam.'], 'timber', null, gbs(true)),
  made('Balkdrager GBS LL', ['balkdrager GBS-LL', 'joist hanger GBS-LL'], ['Balkdrager met een lange lip die op de hoofdbalk rust.', 'Joist hanger with a long lip that rests on the main beam.'], 'timber', null, gbs(true)),
  made('Balkdrager GBS ZL', ['balkdrager GBS-ZL', 'joist hanger GBS-ZL'], ['Balkdrager zonder lip, voor bevestiging tegen de zijkant van een hoofdbalk.', 'Joist hanger without a lip, fixed to the side of a main beam.'], 'timber', null, gbs(false)),
  made('Balkdrager GBS DB', ['dubbele balkdrager GBS-DB', 'double joist hanger GBS-DB'], ['Twee balkdragers aan elkaar, die over een hoofdbalk hangen.', 'Two joist hangers in one, hung over a main beam.'], 'timber', null, (v) => {
    const D = 100; const half = { ...v, holes: String(v.holes).split('-').map((g) => { const [n, d] = g.split('/'); return `${Number(n) / 2}/${d}`; }).join('-') };
    const one = gbs(false)(half).map((p) => (p.axis === 'z' ? { ...p, loops: p.loops.map((l) => l.map(([x, y, b = 0]) => [x, y + D / 2, b])) } : p.axis === 'y' ? { ...p, from: p.from + D / 2 } : { ...p, loops: p.loops.map((l) => l.map(([y, z, b = 0]) => [y + D / 2, z, b])) }));
    return all(one, mirror(one, 0), [lying('brug', [rect([-v.wb / 2, v.wb / 2], [-D / 2 - v.t, D / 2 + v.t])], v.wh, v.t)]);
  }, { note: `${HOLES} De maat tussen de dragers is te bestellen van 60 tot 180 mm; hier is 100 mm getekend.` }),
  made('Raveeldrager midi', ['raveeldrager midi', 'trimmer hanger midi'], ['Balkdrager met flenzen opzij, van 1,5 mm staal.', 'Joist hanger with side flanges, in 1.5 mm steel.'], 'timber', null, heavy),
  made('Raveeldrager zwaar', ['raveeldrager zwaar', 'trimmer hanger heavy'], ['Balkdrager met flenzen opzij, voor ravelingen en zwaardere balken.', 'Joist hanger with side flanges, for trimmers and heavier joists.'], 'timber', null, heavy, { keep: (v) => number(v.wb) }),
  made('Raveeldrager zwaar 2-delig', ['raveeldrager zwaar 2-delig', 'trimmer hanger heavy, two parts'], ['Raveeldrager in twee losse helften, voor elke balkbreedte.', 'Trimmer hanger in two loose halves, for any joist width.'], 'timber', null, (v) => {
    const list = hanger(v, { w: 100, high: v.h, deep: 80, flange: 42, from: v.h * 0.36, bottom: false, side: [[0, 0], [80, 0], [80, v.h * 0.26], [42, v.h * 0.55], [42, v.h], [0, v.h]] });
    return all(list, [-1, 1].map((s) => lying('b', [rect(s < 0 ? [-50 - v.t, -50 - v.t + v.b] : [50 + v.t - v.b, 50 + v.t], [0, 80])], -v.t, v.t)));
  }, { note: `${HOLES} De twee helften staan hier om een balk van 100 mm.` }),
  made('Raveeldrager met strip', ['raveeldrager met strip', 'trimmer hanger with straps'], ['Lichte balkdrager met twee strippen die over de hoofdbalk worden gebogen.', 'Light joist hanger with two straps that bend over the main beam.'], 'timber', null, (v) => hanger(v, { w: v.wb, high: v.h2, deep: 50, side: [[0, 0], [50, 0], [50, v.h1 * 0.6], [25, v.h1], [25, v.h2], [0, v.h2]] })),
  made('I-liggers', ['drager voor I-ligger', 'I-joist hanger'], ['Drager voor een houten I-ligger, met flenzen over de volle hoogte.', 'Hanger for a timber I-joist, with flanges over its full height.'], 'timber', null, box(71, 36), { id: 'gb-i-liggerdrager' }),
  made('Regeldrager', ['regeldrager', 'batten hanger'], ['Kleine drager voor regels en lichte balkjes.', 'Small hanger for battens and light joists.'], 'timber', null, box(36, 30)),
  made('Regelwerkklem', ['regelwerkklem', 'batten clamp'], ['U-vormige klem die een regel op afstand van de achterbouw houdt.', 'U-shaped clamp that holds a batten clear of the structure.'], 'timber', null, (v) => punched(H(v), [
    { make: facing, loops: [rect([-v.wb / 2 - v.t, v.wb / 2 + v.t], [0, 30])], at: 0, t: v.t, field: [[-v.wb / 2, v.wb / 2], [1, 29]] },
    ...[[-v.wb / 2 - v.t, v.l1], [v.wb / 2, v.l2]].map(([x, l]) => ({ make: sided, loops: [rect([v.t, l], [0, 30])], at: x, t: v.t, field: [[v.t + 2, l - 1], [1, 29]] })),
  ])),
  made('Trussclip horizontaal', ['trussclip horizontaal', 'truss clip, horizontal'], ['Klem die een spant op een liggende muurplaat houdt en beweging toelaat.', 'Clip that holds a truss on a wall plate and lets it move.'], 'timber', null, (v) => punched(H(v), [
    { make: lying, loops: [rounded(rect([-v.b / 2, v.b / 2], [0, 33]), 6)], at: 0, t: v.t, field: [[-v.b / 2 + 1, v.b / 2 - 1], [1, 32]] },
    ...[-v.wb / 2 - v.t, v.wb / 2].map((x) => ({ make: sided, loops: [rounded([[0, v.t], [33, v.t], [33, v.h, 8], [0, v.h, 8]])], at: x, t: v.t, field: [[1, 32], [5, v.h - 2]] })),
  ])),
  made('Trussclip verticaal', ['trussclip verticaal', 'truss clip, vertical'], ['Klem die een spant tegen een staand vlak houdt en beweging toelaat.', 'Clip that holds a truss to an upright face and lets it move.'], 'timber', null, (v) => punched(H(v), [
    { make: facing, loops: [rounded(rect([-v.b2 / 2, v.b2 / 2], [0, v.b1]), 6)], at: 0, t: v.t, field: [[-v.b2 / 2 + 1, v.b2 / 2 - 1], [1, v.b1 - 1]] },
    ...[-v.wb / 2 - v.t, v.wb / 2].map((x) => ({ make: sided, loops: [rounded([[v.t, 0], [v.t + 33, 0], [v.t + 33, v.h, 8], [v.t, v.h, 8]])], at: x, t: v.t, field: [[v.t + 1, v.t + 32], [2, v.h - 2]] })),
  ])),
  made('Gordinglas', ['gordinglas', 'purlin hanger'], ['Schuine drager voor een gording die haaks op het dakvlak staat.', 'Slanted hanger for a purlin square to the roof slope.'], 'timber', null, (v) => {
    const [w, h, t] = [v.wb, v.wh, v.t]; const lean = h * 0.36;
    const list = hanger(v, { w, high: h, deep: 66, side: [[0, 0], [66, 0], [66 + lean, h], [lean, h]], spot: [[lean + 1, 65], [1, h - 3]] });
    return all(list, [-1, 1].map((s) => lying('lip', [rect(s < 0 ? [-w / 2 - t - 18, -w / 2 - t] : [w / 2 + t, w / 2 + t + 18], [lean, lean + 66])], h - t, t)));
  }, { note: `${HOLES} De helling van 20 graden en de diepte van 66 mm zijn aangenomen.` }),
  made('Gripanker', ['gripanker', 'grip anchor'], ['Hoekstrip met nagelgaten om houten delen die elkaar kruisen te koppelen.', 'Angled strap with nail holes that ties crossing timbers.'], 'timber', null, (v) => punched(H(v), [
    { make: facing, loops: [[[v.t, 0], [40, 0], [40, v.h1 * 0.7], [22, v.h1], [v.t, v.h1]]], at: 0, t: v.t, field: [[v.t + 1, 22], [3, v.h1 - 3]] },
    { make: sided, loops: [[[0, 0], [40, 0], [40, v.h2 * 0.7], [22, v.h2], [0, v.h2]]], at: 0, t: v.t, field: [[v.t + 1, 22], [3, v.h2 - 3]] },
  ])),
  made('Hoekanker', ['hoekanker', 'angle bracket'], ['Haaks hoekanker voor het koppelen van hout, beton en metselwerk.', 'Right-angled bracket that joins timber, concrete and masonry.'], 'timber', null, angle('l2', 'l1', { corner: 4 })),
  made('CLT-hoekanker', ['CLT-hoekanker', 'CLT angle bracket'], ['Breed hoekanker voor wanden en vloeren van kruislaaghout.', 'Wide bracket for walls and floors of cross-laminated timber.'], 'timber', null, angle('b1', 'b2', { wide: 'l' })),
  made('CLT-koppelanker', ['CLT-koppelanker', 'CLT tie plate'], ['Trekstrip die een wand van kruislaaghout aan de vloer of de volgende wand koppelt.', 'Tension strap that ties a cross-laminated wall to the floor or the next wall.'], 'timber', null, (v) => flat(v)),
  made('CLT-volgplaat', ['CLT-volgplaat', 'CLT washer plate'], ['Dikke plaat die onder een CLT-hoekanker de kracht op de ankers spreidt.', 'Thick plate that spreads the load of a CLT bracket over its anchors.'], 'timber', null, (v) => flat(v)),
  made('XL-Hoek', ['XL-hoek', 'XL bracket'], ['Zwaar hoekanker met zijrillen, voor zware kozijnen en elementen.', 'Heavy bracket with side ribs, for heavy frames and elements.'], 'timber', null, hanging('l1', 'l2'), { note: `${HOLES} De zijrillen zijn niet getekend.` }),
  made('XS-Hoek', ['XS-hoek', 'XS bracket'], ['Zwaar hoekanker zonder zijrillen.', 'Heavy bracket without side ribs.'], 'timber', null, hanging('l1', 'l2')),
  made('Heavy Load', ['hoekanker Heavy Load', 'Heavy Load bracket'], ['Verstevigd hoekanker met een slobgat om op hoogte te stellen.', 'Stiffened bracket with a slot to set its height.'], 'timber', null, hanging('l1', 'l2'), { note: `${HOLES} De verstijvingen in de hoek zijn niet getekend.` }),
  made('Versterkingshoek', ['versterkingshoek', 'corner brace, wide'], ['Brede hoek die een houtverbinding versterkt.', 'Wide angle that strengthens a timber joint.'], 'timber', null, angle('l1', 'l2')),
  made('Stoelhoek', ['stoelhoek', 'corner brace, narrow'], ['Smalle hoek voor meubels en lichte houtverbindingen.', 'Narrow angle for furniture and light timber joints.'], 'timber', null, angle('l2', 'l1')),
  made('Meubelhoek', ['meubelhoek', 'furniture angle'], ['Kleine hoek voor meubels.', 'Small angle for furniture.'], 'timber', null, angle('l1', 'l2')),
  made('Dorpelhoek', ['dorpelhoek', 'sill angle'], ['Lange, smalle hoek voor dorpels en kozijnen.', 'Long narrow angle for sills and frames.'], 'timber', null, angle('l2', 'l1')),
  made('Neusijzer', ['neusijzer', 'eaves angle'], ['Haakse hoek voor de neus van een dakvoet.', 'Right angle for the nose of an eaves.'], 'timber', null, angle('l2', 'l1')),
  made('Neusijzer schuin 135°', ['neusijzer 135°', 'eaves angle 135°'], ['Hoek van 135 graden voor de neus van een dakvoet.', 'Angle of 135 degrees for the nose of an eaves.'], 'timber', null, (v) => strip('s', [[v.l2, 0], [0, 0], [-v.l1 * Math.SQRT1_2, v.l1 * Math.SQRT1_2]], v.b, v.t, { holes: H(v) })),
  made('Raamhoek', ['raamhoek', 'flat corner plate'], ['Vlakke hoekplaat die de hoek van een raam of deur haaks houdt.', 'Flat plate that keeps the corner of a window or door square.'], 'timber', null, (v) => punched(H(v), [
    { make: lying, loops: [[[0, 0], [v.l1, 0], [v.l1, v.b], [v.b, v.b], [v.b, v.l2], [0, v.l2]].map(([x, y]) => [x - v.b / 2, y])], at: 0, t: v.t },
  ]).concat([]).map((p) => { const a = deal(H(v), [[[-v.b / 2 + 0.5, v.b / 2 - 0.5], [v.b, v.l2]], [[v.b / 2, v.l1 - v.b / 2], [0.5, v.b - 0.5]]]); return { ...p, loops: [...p.loops, ...cuts(a.puts.flat())], missed: a.missed }; }).reduce((list, { missed, ...p }) => all(list, Object.assign([p], { missed })), [])),
  made('Raamkruis', ['raamkruis', 'flat cross plate'], ['Vlakke kruisplaat voor de roeden van een raam.', 'Flat cross-shaped plate for the glazing bars of a window.'], 'timber', null, (v) => {
    const [x, y, c] = [(v.l ?? v.l2) / 2, (v.l ?? v.l1) / 2, v.b / 2];
    const { puts, missed } = deal(H(v), [[[-c + 0.5, c - 0.5], [c, y]], [[-c + 0.5, c - 0.5], [-y, -c]], [[c, x], [-c + 0.5, c - 0.5]], [[-x, -c], [-c + 0.5, c - 0.5]]]);
    return Object.assign([lying('k', [[[-c, -y], [c, -y], [c, -c], [x, -c], [x, c], [c, c], [c, y], [-c, y], [-c, c], [-x, c], [-x, -c], [-c, -c]], ...cuts(puts.flat())], 0, v.t)], { missed });
  }),
  made('Verstelbare universele drager', ['verstelbare drager', 'adjustable bracket'], ['Roestvaststalen drager waarvan de hoek met een getande boog is in te stellen.', 'Stainless steel bracket whose angle is set along a toothed arc.'], 'timber', null, (v) => {
    const [R, r, k] = [v.l1 * 0.72, v.l1 * 0.56, Math.tan(Math.PI / 8)];
    return all(strip('s', [[v.l2, 0], [0, 0], [0, v.l1]], v.b, v.t, { holes: H(v) }), [sided('boog', [[[v.t + R, v.t, k], [v.t, v.t + R], [v.t, v.t + r, -k], [v.t + r, v.t]]], -v.t / 2, v.t)]);
  }, { note: `${HOLES} De drager staat hier op 90 graden; de vorm van de boog is aangenomen.` }),
  made('Kruiskoppeling', ['kruiskoppeling', 'cross connector'], ['Hoekstrip waarmee twee kruisende balken worden gekoppeld.', 'Angled strap that joins two crossing beams.'], 'timber', null, (v) => punched(H(v), [
    { make: facing, loops: [rounded([[v.t, 0], [v.b, 0, 6], [v.b, v.h, 6], [v.t, v.h]])], at: 0, t: v.t, field: [[v.t + 1, v.b - 1], [3, v.h - 3]] }, { make: sided, loops: [rounded([[0, 0], [v.b, 0, 6], [v.b, v.h, 6], [0, v.h]])], at: 0, t: v.t, field: [[v.t + 1, v.b - 1], [3, v.h - 3]] },
  ])),
  made('Gordingklos', ['gordingklos', 'purlin cleat'], ['Hoek met een liggende strip die een gording op een spant vasthoudt.', 'Angle with a lying strap that holds a purlin on a truss.'], 'timber', null, (v) => punched(H(v), [
    { make: facing, loops: [rounded([[v.t, 0], [v.b1, 0], [v.b1, v.h1, 6], [v.t, v.h1]])], at: 0, t: v.t, field: [[v.t + 1, v.b1 - 1], [3, v.h1 - 3]] },
    { make: sided, loops: [rounded([[0, v.h2 + v.t], [v.b2, v.h2 + v.t], [v.b2, v.h1, 6], [0, v.h1]])], at: 0, t: v.t, field: [[v.t + 1, v.b2 - 1], [v.h2 + 5, v.h1 - 3]] },
    { make: lying, loops: [rounded([[-v.b1 / 2, v.t], [v.b1 / 2, v.t], [v.b1 / 2, v.l, 6], [-v.b1 / 2, v.l, 6]])], at: v.h2, t: v.t, field: [[-v.b1 / 2 + 1, v.b1 / 2 - 1], [v.b2 + 2, v.l - 2]] },
  ])),
  ...[['Nokgordingklos', ['nokgordingklos', 'ridge purlin cleat'], ['Houdt de nokgording vast en ligt met twee strippen op de dakhelling.', 'Holds the ridge purlin, with two straps along the roof slope.'], (v) => [v.wb, v.h1, v.l, v.b]], ['Ruitersteun', ['ruitersteun', 'ridge batten support'], ['Steun voor de ruiter op de nok, met twee strippen op de panlatten.', 'Support for the ridge batten, with two straps on the tile battens.'], (v) => [v.gap, v.h, v.l, 40]]].map(([title, name, text, sizes]) => made(title, name, text, 'timber', null, (v) => {
    const [w, h, l, b] = sizes(v); const [c, s] = [Math.cos(0.7), Math.sin(0.7)]; const e = w / 2 + v.t;
    const { puts, missed } = deal(H(v), [[[-b / 2 + 1, b / 2 - 1], [4, h - 2]], [[-b / 2 + 1, b / 2 - 1], [4, h - 2]], [[-b / 2 + 1, b / 2 - 1], [8, l]], [[-b / 2 + 1, b / 2 - 1], [8, l]]]);
    const strap = strip('s', [[-e - 6 - l * c, -l * s], [-e - 6, 0], [e + 6, 0], [e + 6 + l * c, -l * s]], b, v.t);
    // The holes of the straps go into the first and the last leg.
    const along = (o, y) => ({ ...o, x: y, y: -o.x, turn: (o.turn ?? 0) - Math.PI / 2 });
    const legs = strap.map((p, i) => (i === 0 ? { ...p, loops: [...p.loops, ...cuts(puts[2].map((o) => along(o, l - o.y)))] } : i === 2 ? { ...p, loops: [...p.loops, ...cuts(puts[3].map((o) => along(o, o.y)))] } : p));
    return Object.assign([...legs, ...[-e, w / 2].map((y, i) => facing('u', [rounded([[-b / 2, 0], [b / 2, 0], [b / 2, h, 5], [-b / 2, h, 5]]), ...cuts(puts[i])], y, v.t))], { missed });
  }, { note: `${HOLES} De dakhelling van 40 graden is aangenomen.` })),
  made('Vouwhoek', ['vouwhoek', 'folding plate'], ['Vlakke plaat met sleuven die op het werk in de gewenste hoek wordt gevouwen.', 'Flat plate with slots that is folded to the angle needed on site.'], 'timber', null, (v) => flat(v, { corner: 5 })),
  made('Schoor', ['schoor', 'brace'], ['Schuine steun met omgezette einden.', 'Slanted strut with folded ends.'], 'timber', null, (v) => { const c = (v.l - 2 * v.lip * 0) * Math.SQRT1_2; return strip('s', [[0, -v.lip], [0, 0], [c, c], [c, c + v.lip]], v.b, v.t, { holes: H(v), skip: [1] }); }),
  made('Lijmmuurplaat', ['lijmmuurplaat', 'glued wall plate bracket'], ['Beugel die een muurplaat op een gelijmde wand vastzet.', 'Bracket that fixes a wall plate on a glued wall.'], 'timber', null, (v) => strip('s', [[v.b, 0], [0, 0], [0, v.h]], v.l, v.t, { holes: H(v) }), { note: `${HOLES} De omzetting om het draadeind is niet getekend.` }),
  made('Knieschotanker', ['knieschotanker', 'knee wall anchor'], ['Strip die een knieschot aan het dak koppelt.', 'Strap that ties a knee wall to the roof.'], 'timber', null, (v) => flat(v)),
  made('Dakrandsteun', ['dakrandsteun', 'roof upstand support'], ['Staand U-profiel dat een dakopstand op zijn plaats houdt.', 'Upright channel that holds a roof upstand in place.'], 'timber', null, (v) => punched(H(v), [
    { make: facing, loops: [rect([-v.b / 2, v.b / 2], [0, v.h])], at: 0, t: v.t, field: [[-v.b / 2 + v.t + 1, v.b / 2 - v.t - 1], [5, v.h - 5]] },
    ...[-v.b / 2, v.b / 2 - v.t].map((x) => ({ make: sided, loops: [rect([v.t, v.f], [0, v.h])], at: x, t: v.t, field: [[v.t + 1, v.f - 1], [5, v.h - 5]] })),
  ]), { keep: (v) => number(v.f) }),
  made('Gootanker getordeerd', ['gootanker getordeerd', 'twisted gutter strap'], ['Strip met een kwartslag, om een goot of gording aan een balk te bevestigen.', 'Strap with a quarter turn that fixes a gutter or purlin to a joist.'], 'timber', null, (v) => twisted(v, v.h1, v.h - v.h1 - 40)),
  made('Panhaken', ['bandpanhaak', 'tile hook, strip'], ['Haak van bandstaal die een dakpan aan de panlat vasthoudt.', 'Strip steel hook that holds a roof tile to its batten.'], 'timber', null, (v) => strip('s', [[0, -v.l1], [0, 0], [v.b1, 0], [v.b1, -v.l2]], v.b2, v.t), { id: 'gb-bandpanhaak', keep: (v) => number(v.b1), note: PLAIN }),
  made('Dakplaatje', ['dakplaatje', 'roof disc'], ['Ronde drukplaat voor dakisolatie.', 'Round washer for roof insulation.'], 'timber', null, (v) => [lying('p', [circle(0, 0, v.d), ...cuts([{ x: 0, y: 0, w: 6, l: 6 }])], 0, v.t)], { note: 'Maten van de fabrikant. De ringen in de plaat zijn niet getekend.' }),
  made('Kramplaat', ['kramplaat rond', 'toothed plate connector'], ['Ronde plaat met tanden die twee balken om een bout koppelt.', 'Round toothed plate that joins two beams round a bolt.'], 'timber', null, (v) => {
    const n = Math.max(10, Math.round(v.d / 6)); const [bore] = H(v); const R = v.d / 2; const w = (Math.PI * R) / n;
    return [lying('p', [circle(0, 0, 2 * R - 2 * v.t), ...cuts([{ x: 0, y: 0, ...bore }])], 0, v.t), ...Array.from({ length: n }, (_, i) => ({ ...facing('t', [[[-w * 0.8, v.t], [w * 0.8, v.t], [0, v.h]]], R - 2 * v.t, v.t), aim: [0, (i * 360) / n], move: [0, 0, 0] }))];
  }, { keep: (v) => number(v.d) && number(v.h) && H(v).length > 0, note: 'Maten van de fabrikant. Het aantal tanden en hun vorm zijn aangenomen.' }),
  made('Multinailplaat', ['multinailplaat', 'nail plate'], ['Plaat met uitgestanste nagels, om hout zonder losse nagels te koppelen.', 'Plate with punched nails that joins timber without loose nails.'], 'timber', null, (v) => { const [nx, ny] = [Math.floor(v.b / 12), Math.floor(v.l / 14)]; return all(flat({ ...v, holes: undefined }), Array.from({ length: nx * ny }, (_, i) => { const [x, y] = [((i % nx) - (nx - 1) / 2) * 12, (Math.floor(i / nx) - (ny - 1) / 2) * 14]; return lying('n', [rect([x - 1, x + 1], [y - 0.5, y + 0.5])], 0, 10); })); }, { note: 'Maten van de fabrikant. Aantal en lengte van de nagels zijn aangenomen.' }),
  made('Spijkerplaat', ['spijkerplaat', 'nailing plate'], ['Geperforeerde koppelplaat die met spijkers wordt vastgezet.', 'Perforated plate that is fixed with nails.'], 'timber', null, (v) => (number(v.b) ? flat(v) : strip('s', [[v.b1, 0], [0, 0], [0, v.b2]], v.l, v.t, { holes: H(v) })), { note: `${HOLES} De versterkingsrillen zijn niet getekend.` }),
  made('Koppelplaat', ['koppelplaat', 'joining plate'], ['Montageplaat met gaten om houten delen te koppelen.', 'Plate with holes that joins timber parts.'], 'timber', null, (v) => (v.angle === 135 ? strip('s', [[v.l / 2, 0], [0, 0], [-v.l / 2 * Math.SQRT1_2, v.l / 2 * Math.SQRT1_2]], v.b, v.t, { holes: H(v) }) : flat(v))),
  made('Verbindingsplaat', ['verbindingsplaat', 'mending plate'], ['Smalle vlakke plaat voor lichte verbindingen.', 'Narrow flat plate for light joints.'], 'timber', null, (v) => flat(v)),
  made('Koppelanker', ['koppelanker', 'tie strap'], ['Vlakke strip die twee delen koppelt.', 'Flat strap that ties two parts.'], 'timber', null, (v) => flat(v)),
  made('Montageplaatje', ['montageplaatje', 'mounting plate'], ['Kleine plaat met gaten en sleuven.', 'Small plate with holes and slots.'], 'timber', null, (v) => flat(v, { corner: 5 })),
  made('Plankenband', ['plankenband', 'plank strap'], ['Dunne strip met afgeronde einden.', 'Thin strap with round ends.'], 'timber', null, (v) => flat(v, { corner: 8 })),
  made('Montageband/Windverband', ['montageband en windverband', 'perforated band and wind bracing'], ['Geperforeerde band op rol, voor ophangen en windverband.', 'Perforated band on a roll, for hanging and wind bracing.'], 'timber', null, (v) => { const one = H(v).length ? H(v) : []; const n = Math.max(1, Math.round(300 / 50)); return flat({ ...v, holes: undefined, slots: undefined }, { l: 300, holes: Array.from({ length: n }, () => one).flat().sort((p, q) => q.w * q.l - p.w * p.l).slice(0, 24) }); }, { id: 'gb-montageband', note: 'Maten van de fabrikant. De lengte is die van de rol; getekend is een stuk van 300 mm. De plaats van de gaten is aangenomen.' }),
  made('Plankendrager', ['plankendrager', 'shelf bracket'], ['Drager met schoor voor een plank.', 'Bracket with a brace for a shelf.'], 'timber', null, (v) => all(strip('s', [[0, -v.h], [0, 0], [v.l, 0]], v.b, v.t, { holes: H(v), corner: 4 }), strip('b', [[v.t, -v.h * 0.72], [v.l * 0.72, -v.t]], v.b * 0.5, v.t * 0.7))),
  made('Plankendrager demontabel', ['plankendrager demontabel', 'shelf bracket, detachable'], ['Drager met een schoor die losgenomen kan worden.', 'Bracket with a brace that can be taken off.'], 'timber', null, (v) => all(strip('s', [[0, -v.h], [0, 0], [v.l, 0]], v.b, v.t, { holes: H(v), corner: 4 }), strip('b', [[v.t, -v.h * 0.55], [v.l * 0.6, -v.t]], v.b * 0.7, v.t * 0.6))),
  made('Plankendrager met keilbout', ['plankendrager met keilbout', 'shelf support with expansion bolt'], ['Onzichtbare plankdrager die met een keilbout in de wand vastzit.', 'Hidden shelf support held in the wall by an expansion bolt.'], 'timber', null, (v) => all(strip('s', [[0, -16], [0, 0], [v.l1, 0], [v.l1, -16]], 25, 3, { holes: H(v), skip: [0, 2] }), [facing('b', [circle(0, -10, 16)], -v.l2, v.l2)]), { note: `${HOLES} Breedte 25 mm en plaatdikte 3 mm zijn aangenomen.` }),
];

const STRAPS = [
  made('Ankerstrip', ['ankerstrip', 'anchor strap'], ['Lange strip met om en om geplaatste gaten.', 'Long strap with staggered holes.'], 'timber', null, (v) => flat(v)),
  made('Muurplaathaak', ['muurplaathaak', 'wall plate hook'], ['Strip met twee omgezette einden die een muurplaat aan de vloer verankert.', 'Strap with two folded ends that anchors a wall plate to the floor.'], 'timber', null, (v) => strip('s', [[0, -v.h2], [0, 0], [v.l, 0], [v.l, v.h1]], v.b, v.t, { holes: H(v) })),
  made('Trekanker', ['trekanker', 'tension anchor'], ['Lange strip die trekkracht van dak of wand naar de vloer brengt.', 'Long strap that takes tension from roof or wall to the floor.'], 'timber', null, (v) => strip('s', [[0, -v.h2], [0, 0], [v.l, 0], [v.l, v.h1]], v.b, v.t, { holes: H(v) })),
  made('HSB trekanker', ['HSB-trekanker', 'timber frame hold-down'], ['Strip met voet die trekkracht uit een houtskeletwand naar de vloer brengt.', 'Strap with a foot that takes tension from a timber frame wall to the floor.'], 'timber', null, angle('l', 'h'), { keep: (v) => number(v.h), note: `${HOLES} Volgplaatjes en zijrillen zijn niet getekend.` }),
  made('Muurplaathoek', ['muurplaathoek', 'wall plate angle'], ['Lange hoek die een muurplaat op de verdiepingsvloer vasthoudt.', 'Long angle that holds a wall plate on the floor.'], 'timber', null, angle('l', 'h')),
  made('F-anker gestanst', ['F-anker gestanst', 'F-anchor, punched'], ['Muurplaatanker uit één plaat, met een uitgezette lip achter de muurplaat.', 'Wall plate anchor from one plate, with a lip bent up behind the wall plate.'], 'timber', null, fShaped((v, y) => [facing('u', [rounded([[-v.b / 2 + 4, v.t], [-v.b / 2 + 29, v.t], [-v.b / 2 + 29, v.h * 0.75, 10], [-v.b / 2 + 4, v.h * 0.75, 10]])], y, v.t)])),
  made('F-anker gelast', ['F-anker gelast', 'F-anchor, welded'], ['Muurplaatanker met een gelaste tweede opstand.', 'Wall plate anchor with a second upright welded on.'], 'timber', null, fShaped(welded), { note: `${HOLES} De lassen zijn niet getekend.` }),
  made('F-anker gelast verhoogd', ['F-anker gelast verhoogd', 'F-anchor, welded, raised'], ['Muurplaatanker met hoge opstanden, voor een verhoogde muurplaat.', 'Wall plate anchor with tall uprights, for a raised wall plate.'], 'timber', null, fShaped(welded, true), { note: `${HOLES} Waar de fabrikant geen houtmaat noemt is 71 mm aangehouden. De lassen zijn niet getekend.` }),
  made('F-anker met schoor gelast', ['F-anker met schoor', 'F-anchor with brace'], ['Muurplaatanker met een schoor achter de opstand.', 'Wall plate anchor with a brace behind its upright.'], 'timber', null, fShaped(welded, true), { note: `${HOLES} Waar de fabrikant geen houtmaat noemt is 71 mm aangehouden. De lassen zijn niet getekend.` }),
  made('Bintanker', ['bintanker', 'joist end anchor'], ['Ronde staaf met een platgeslagen einde, die een balk aan de muur koppelt.', 'Round bar with a flattened end that ties a joist to the wall.'], 'timber', null, (v) => punched(H(v), [
    { make: (id, loops, at, t) => upright(id, 0, 0, v.d, -v.l, v.l + v.d / 2), loops: [], at: 0, t: 1 }, { make: (id) => facing(id, [circle(0, 0, v.d)], 0, v.b * 0.55), loops: [], at: 0, t: 1 }, { make: lying, loops: [rounded(rect([-13, 13], [v.b * 0.55, v.b]), 4)], at: -3, t: 6, field: [[-12, 12], [v.b * 0.6, v.b - 4]] },
  ]), { note: `${HOLES} Het platte einde is aangenomen op 26 x 6 mm.` }),
  made('Schootanker', ['schootanker', 'eye anchor'], ['Traditioneel balkanker met een oog voor de schieter.', 'Traditional joist anchor with an eye for the wall pin.'], 'timber', null, (v) => punched(H(v), [
    { make: lying, loops: [rounded(rect([-13, 13], [0, 110]), 4)], at: -3, t: 6, field: [[-12, 12], [4, 104]] }, { make: (id) => facing(id, [circle(0, 0, 14)], 110, v.l - 110 - 32), loops: [], at: 0, t: 1 },
    { make: (id) => lying(id, [circle(0, v.l - 17, 34), ...cuts([{ x: 0, y: v.l - 17, w: 16, l: 16, square: true }])], -7, 14), loops: [], at: 0, t: 1 },
  ]), { note: 'De lengte, de gaten en het oog van 16 mm komen van de fabrikant; de overige maten zijn aangenomen.' }),
  made('Anker met draai', ['anker met draai', 'twisted anchor'], ['Lange strip met een kwartslag, tegen opwaaien van het dak.', 'Long strap with a quarter turn, against roof uplift.'], 'timber', null, (v) => twisted(v, v.l1 - v.l2 - 40, v.l2)),
  made('Haakanker', ['haakanker', 'hooked anchor'], ['Strip met haak en kwartslag, die in de muur wordt gemetseld.', 'Strap with a hook and a quarter turn, built into the wall.'], 'timber', null, (v) => twisted(v, v.l - 190, 150, { foot: v.lip }), { keep: (v) => number(v.lip) }),
  made('Stormanker', ['stormanker', 'storm anchor'], ['Strip met haak en kwartslag die het dak bij storm vasthoudt.', 'Strap with a hook and a quarter turn that holds the roof in a storm.'], 'timber', null, (v) => twisted(v, v.l - 190, 150, { foot: v.lip })),
  made('Opwaaianker', ['opwaaianker', 'uplift anchor'], ['Ronde staaf met haak en platgeslagen einde, tegen opwaaien.', 'Round bar with a hook and a flattened end, against uplift.'], 'timber', null, (v) => punched(H(v), [
    { make: (id) => upright(id, 0, 0, v.d, -v.d / 2, v.l - 90 + v.d / 2), loops: [], at: 0, t: 1 }, { make: (id) => facing(id, [circle(0, 0, v.d)], 0, v.b), loops: [], at: 0, t: 1 }, { make: facing, loops: [rounded(rect([-9, 9], [v.l - 90, v.l]), 4)], at: -2, t: 4, field: [[-8, 8], [v.l - 86, v.l - 4]] },
  ]), { note: `${HOLES} Het platte einde is aangenomen op 18 x 4 mm.` }),
];

const FLOORS = [
  made('Elementverankering (J-anker)', ['J-anker', 'J-anchor'], ['Zware strip met een korte omzetting, voor het vastzetten van gevelelementen.', 'Heavy strap with a short upstand, for fixing facade elements.'], 'timber', null, angle('l', 'h', { r: 4 }), { id: 'gb-j-anker' }),
  made('Vloer HSB-strip met lip', ['HSB-strip met lip', 'timber frame floor strap with lips'], ['Geprofileerde strip met lippen waar een houtskeletelement tegenaan staat.', 'Profiled strap with lips that a timber frame element stands against.'], 'timber', null, (v) => { const [w, h] = String(v.lip).split('x').map(Number); return [facing('p', [ribbed(v.b, v.h, v.t)], 0, v.l2), ...[-v.b * 0.44, v.b * 0.44 - w].map((x) => facing('l', [rounded([[x, v.t], [x + w, v.t], [x + w, v.t + h, 4], [x, v.t + h, 4]])], v.l2 - v.l1, v.t))]; }, { note: 'Maten van de fabrikant. De vorm van de ril en de plaats van de lippen zijn aangenomen; de gaten zijn niet getekend.' }),
  made('Vloer HSB strip met lip gelast', ['HSB-strip met gelaste lip', 'timber frame floor strap, welded lip'], ['Zware vlakke strip met een gelaste lip.', 'Heavy flat strap with a welded lip.'], 'timber', null, (v) => { const [w, h] = String(v.lip).split('x').map(Number); return all(strip('s', [[0, 0], [v.l1, 0]], v.b, v.t, { holes: H(v) }), [facing('l', [rect([-w / 2, w / 2], [0, h])], v.l2, v.t)]); }),
  made('Vloerbetonanker', ['vloerbetonanker', 'floor to concrete strap'], ['Vlakke strip die een vloer aan het beton koppelt.', 'Flat strap that ties a floor to the concrete.'], 'timber', null, (v) => flat(v)),
  made('Vloerelementstrip', ['vloerelementstrip', 'floor element strap'], ['Zware strip die gevelelementen aan de vloer koppelt.', 'Heavy strap that ties facade elements to the floor.'], 'timber', null, (v) => flat(v)),
  made('Vloerelementstrip geprofileerd', ['vloerelementstrip geprofileerd', 'floor element strap, profiled'], ['Geprofileerde strip die gevelelementen aan de vloer koppelt.', 'Profiled strap that ties facade elements to the floor.'], 'timber', null, (v) => [facing('p', [ribbed(v.b, v.h ?? 17, v.t)], -v.l / 2, v.l)], { note: 'Maten van de fabrikant. De ril is aangenomen op 17 mm hoog; de gaten zijn niet getekend.' }),
  ...[['Hijsogen', ['hijsoog', 'lifting eye'], ['Vlakke strip met een groot gat om een element aan te hijsen.', 'Flat strap with a large hole to lift an element by.'], (v) => v.l], ['Hijsogen gezet', ['hijsoog gezet', 'lifting eye, folded'], ['Hijsoog met een omgezette voet.', 'Lifting eye with a folded foot.'], (v) => v.l1]].map(([title, name, text, long]) => made(title, name, text, 'timber', null, (v) => {
    const list = H(v); const [eye] = list; const foot = title.endsWith('gezet'); const l = long(v);
    const fields = { [foot ? 1 : 0]: (x0, x1, a, z) => [[x0 + 1, x1 - 1], [a, z - eye.w - 10], [{ ...eye, x: 0, y: z - eye.w / 2 - 8 }]] };
    return strip('s', foot ? [[v.l2, 0], [0, 0], [0, l]] : [[0, 0], [l, 0]], v.b, v.t, { holes: list.slice(1), corner: foot ? 0 : v.b * 0.3, fields });
  }, { preview: undefined })),
  made('Vloerkozijnstrip', ['vloerkozijnstrip', 'floor to frame strap'], ['Zware strip die de onderdorpel van een kozijn aan de vloer koppelt, vlak of verzet.', 'Heavy strap that ties the sill of a frame to the floor, flat or offset.'], 'timber', null, (v) => (number(v.jog) ? strip('s', v.jog > 2.6 * v.t + 6 ? [[0, 0], [v.l1, 0], [v.l1, v.jog], [v.l1 + v.l2, v.jog]] : [[0, 0], [v.l1 - v.jog, 0], [v.l1, v.jog], [v.l1 + v.l2, v.jog]], v.b, v.t, { holes: H(v), r: 3, skip: [1] }) : flat(v, { l: v.l1 })), { label: (v) => `${number(v.jog) ? `${v.l1}x${v.l2} verzet ${v.jog}` : `${v.l1} vlak`} ${v.b}x${v.t}` }),
  made('Vloerhoek', ['vloerhoek', 'floor edge bracket'], ['Hoek over de rand van de vloer, waar een kozijn of element op wordt gesteld.', 'Bracket over the edge of the floor on which a frame or element is set.'], 'timber', null, hanging('l1', 'l2')),
  made('Kozijnstelhoek', ['kozijnstelhoek', 'adjustable frame bracket'], ['Vloerhoek en hoekanker met twee slotbouten, om een kozijn op hoogte te stellen.', 'Floor bracket and angle with two carriage bolts, to set a frame at its height.'], 'timber', null, (v) => {
    const list = H(v).map((o) => (o.l > 100 ? { ...o, l: Math.min(o.l, v.l4 - 45) } : o)); const z = -8;
    const A = strip('a', [[0, -v.l4], [0, 0], [v.l3, 0]], v.b2, v.t2, { holes: list.filter((o, i) => o.l > 100 || i % 2) });
    const B = strip('b', [[-v.l1, z], [0, z], [0, z - v.l2]], v.b1, v.t1, { holes: list.filter((o, i) => o.l <= 100 && i % 2 === 0) });
    return all(A, B, [-55, -95].flatMap((h) => [facing('m', [Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3).map((a) => [9.8 * Math.cos(a), h + 9.8 * Math.sin(a)])], v.t2, 8), facing('k', [circle(0, h, 23)], -v.t1 - 5, 5), facing('s', [circle(0, h, 10)], v.t2 + 8, 6)]));
  }, { note: `${HOLES} De bouten zijn eenvoudig getekend en staan op een aangenomen hoogte. De open sleuf is gesloten getekend.` }),
  made('Instortanker', ['instortanker', 'cast-in anchor'], ['Plaat met een schuin omgezette rand die in het beton wordt gestort.', 'Plate with a slanted edge that is cast into the concrete.'], 'wall', null, (v) => { const a = (v.angle * Math.PI) / 180; return strip('s', [[v.l2, 0], [0, 0], [v.l1 * Math.cos(a), v.l1 * Math.sin(a)]], v.b, v.t, { holes: H(v) }); }),
  made('Instortbovendorpelanker met stift', ['instortbovendorpelanker met stift', 'cast-in head anchor with pin'], ['Plaatje met een gelaste stift, dat een bovendorpel aan de vloer erboven koppelt.', 'Plate with a welded pin that ties a frame head to the floor above.'], 'timber', null, (v) => punched(H(v), [{ make: lying, loops: [rect([-35, 35], [-45, 45])], at: 0, t: 4, field: [[-34, 34], [14, 44]] }, { make: (id) => upright(id, 0, 0, v.d, 4, v.l - 4), loops: [], at: 0, t: 1 }])),
  made('Kozijnwandanker', ['kozijnwandanker', 'frame to wall anchor'], ['Dunne hoekstrip voor kozijnen in wanden van cellenbeton.', 'Thin angled strap for frames in aerated concrete walls.'], 'wall', null, angle('l', 'h')),
  made('Lijmkozijnanker', ['lijmkozijnanker', 'glued frame anchor'], ['Anker dat met één been in de lijmvoeg ligt en met het andere aan het kozijn vastzit.', 'Anchor with one leg in the glued joint and the other on the frame.'], 'wall', null, angle('l', 'h'), { note: `${HOLES} De schuine zijkant is niet getekend.` }),
  made('Sluitplaat', ['sluitplaat', 'closing plate'], ['Plaat met een omgekrulde opstand en een sleuf om te stellen.', 'Plate with a curled upstand and a slot to adjust it.'], 'timber', null, (v) => strip('s', [[v.l, 0], [0, 0], [0, v.h], [-12, v.h]], v.b, v.t, { holes: H(v), skip: [2], r: 3 })),
  made('Raamvalijzer', ['raamvalijzer', 'window stay plate'], ['Smalle strip met een korte opstand.', 'Narrow strap with a short upstand.'], 'timber', null, angle('l', 'h')),
  ...[['Puisteun', ['puisteun', 'curtain wall support'], ['U-profiel met montageplaten, dat een pui op de fundering afsteunt.', 'Channel with mounting plates that supports a facade on the foundation.'], 1], ['Puisteun Z', ['puisteun Z', 'curtain wall support Z'], ['Puisteun waarvan de platen naar twee kanten wijzen.', 'Facade support with its plates pointing two ways.'], -1]].map(([title, name, text, way]) => made(title, name, text, 'timber', null, (v) => {
    const wing = (l, s) => { const p = [[-v.b / 2, 0], [v.b / 2, 0], [v.b / 2, l * 0.55], [v.b * 0.27, l], [-v.b * 0.27, l], [-v.b / 2, l * 0.55]]; return s > 0 ? p : p.map(([x, y]) => [x, v.t - y]).toReversed(); };
    const area = (l, s) => [[-v.b * 0.34, v.b * 0.34], s > 0 ? [v.t + 2, l * 0.8] : [-l * 0.8, -2]];
    return punched(H(v), [
      { make: lying, loops: [wing(v.l1, 1)], at: v.h - v.t, t: v.t, field: area(v.l1, 1) }, { make: lying, loops: [wing(v.l2, way)], at: 0, t: v.t, field: area(v.l2, way) },
      { make: facing, loops: [rect([-30, 30], [v.t, v.h - v.t])], at: 0, t: v.t, field: [[-26, 26], [8, v.h - 8]] }, ...[-30, 30 - v.t].map((x) => ({ make: sided, loops: [rect([v.t, 30], [v.t, v.h - v.t])], at: x, t: v.t })),
    ]);
  }, { note: `${HOLES} Het U-profiel is aangenomen op 60 x 30 mm.` })),
  made('Kikkerplaat', ['kikkerplaat', 'offset plate'], ['Plaat met een sprong van zijn eigen dikte, om over een andere plaat te vallen.', 'Plate with an offset of its own thickness, to lap over another plate.'], 'timber', null, (v) => strip('s', [[0, 0], [60, 0], [60 + v.t, v.t], [v.l, v.t]], v.b, v.t, { holes: H(v), r: 1, skip: [1] })),
  made('Balk-anker', ['balkanker', 'beam anchor'], ['Vlakke plaat met drie gaten om een balk vast te zetten.', 'Flat plate with three holes that fixes a beam.'], 'timber', null, (v) => flat(v), { note: `${HOLES} De inkeping aan het einde is niet getekend.` }),
  made('Wandplaatanker metrisch draad', ['wandplaatanker', 'wall panel anchor'], ['Anker met metrische draad en een platte strip met gaten, voor wandplaten.', 'Anchor with a metric thread and a flat strap with holes, for wall panels.'], 'timber', null, (v) => punched(H(v), [
    { make: (id) => facing(id, [circle(0, 0, v.d)], 0, v.l2), loops: [], at: 0, t: 1 }, { make: (id) => upright(id, 0, 0, v.d, -v.d / 2, 40), loops: [], at: 0, t: 1 }, { make: facing, loops: [rounded(rect([-11, 11], [30, v.l1]), 4)], at: -2.5, t: 5, field: [[-10, 10], [44, v.l1 - 4]] },
  ]), { note: `${HOLES} De platte strip is aangenomen op 22 x 5 mm; de draad is niet uitgetekend.` }),
];

const MASONRY = [
  ...[['Lijmkoppelstrip', ['lijmkoppelstrip', 'glued connection strap']], ['Lijmkoppelstrip NOVO', ['lijmkoppelstrip NOVO', 'glued connection strap NOVO']], ['Lijmkoppelstrip OPTIMA', ['lijmkoppelstrip OPTIMA', 'glued connection strap OPTIMA']], ['Lijmkoppelstrip ZIG-ZAG', ['lijmkoppelstrip ZIG-ZAG', 'glued connection strap ZIG-ZAG']], ['Glij-lijmanker', ['glij-lijmanker', 'sliding glued anchor']]].map(([title, name]) => made(title, name, title.startsWith('Glij') ? ['Strip in de lijmvoeg die langs een wand kan schuiven.', 'Strap in the glued joint that can slide along a wall.'] : ['Dunne strip in de lijmvoeg die twee wanden koppelt.', 'Thin strap in the glued joint that ties two walls.'], 'wall', '21.1', (v) => flat(v), { note: `${HOLES} De getande randen zijn niet getekend.` })),
  made('Dilatatie-anker', ['dilatatie-anker', 'movement joint anchor'], ['Strip met een plooi, die twee wanden koppelt en beweging toelaat.', 'Strap with a fold that ties two walls and lets them move.'], 'wall', '21.1', (v) => strip('s', [[0, 0], [v.l / 2 - 7, 0], [v.l / 2, -9], [v.l / 2 + 7, 0], [v.l, 0]], v.b, v.t, { holes: H(v), skip: [1, 2] })),
  ...[['Lijmbouwmuuranker star', ['lijmbouwmuuranker star', 'glued wall anchor, rigid'], ['Hoekanker in de lijmvoeg voor een starre aansluiting.', 'Angle in the glued joint for a rigid connection.']], ['Lijmbouwmuuranker dilaterend', ['lijmbouwmuuranker dilaterend', 'glued wall anchor, moving'], ['Hoekanker in de lijmvoeg voor een aansluiting die kan bewegen.', 'Angle in the glued joint for a connection that can move.']]].map(([title, name, text]) => made(title, name, text, 'wall', '21.1', angle('l', 'h'), { note: `${HOLES} De getande randen zijn niet getekend.` })),
  ...[['Wandanker star', ['wandanker star', 'wall anchor, rigid'], ['Breed anker met twee poten in de lijmvoeg, voor een starre aansluiting.', 'Wide anchor with two prongs in the glued joint, for a rigid connection.']], ['Wandanker dilaterend', ['wandanker dilaterend', 'wall anchor, moving'], ['Breed anker met twee poten in de lijmvoeg, voor een aansluiting die kan bewegen.', 'Wide anchor with two prongs in the glued joint, for a connection that can move.']]].map(([title, name, text]) => made(title, name, text, 'wall', '21.1', (v) => {
    const list = strip('s', [[v.l, 0], [0, 0], [0, v.h]], v.b, v.t, { holes: H(v), skip: [0], legs: { 0: (x0, x1, a, z) => [[[x0, a], [x0 + 18, a], [x0 + 18, z - 8], [x1 - 18, z - 8], [x1 - 18, a], [x1, a], [x1, z], [x0, z]]] } });
    return list;
  }, { note: `${HOLES} De poten zijn aangenomen op 18 mm breed.` })),
  made('Plafondveeranker', ['plafondveeranker', 'ceiling spring anchor'], ['Verend anker tussen wand en plafond.', 'Spring anchor between wall and ceiling.'], 'wall', '21.1', hanging('l', 'h', { r: 5, corner: 0 })),
  made('Veeranker', ['veeranker', 'spring anchor'], ['Verend anker dat een wand steunt en beweging toelaat.', 'Spring anchor that supports a wall and lets it move.'], 'wall', '21.1', hanging('l', 'h', { r: 5, corner: 0 })),
  made('Dookgatanker', ['dookgatanker', 'dowel hole anchor'], ['Plaatje met een huls die in het dookgat van een wandelement valt.', 'Plate with a sleeve that fits the dowel hole of a wall element.'], 'wall', '21.1', (v) => [lying('p', [rect([-v.b / 2, v.b / 2], [-v.l / 2, v.l / 2])], 0, v.t), lying('h', [circle(0, 0, 33), ...cuts([{ x: 0, y: 0, w: 30, l: 30 }])], v.t - v.h, v.h - v.t)], { note: 'Maten van de fabrikant. De huls is aangenomen op 33 mm; de sleuven zijn niet getekend.' }),
  made('Z-anker Lijmwerk', ['Z-anker voor lijmwerk', 'Z-anchor for glued walls'], ['Anker met een sprong, voor wanden waarvan de voegen niet op gelijke hoogte liggen.', 'Anchor with a step, for walls whose joints are not level.'], 'wall', '21.1', (v) => strip('s', [[0, 0], [v.l1, 0], [v.l1, v.h], [v.l1 + v.l2, v.h]], v.b, v.t, { holes: H(v), skip: [1] })),
  made('Lijmspouwankers', ['lijmspouwanker', 'glued cavity anchor'], ['Spouwanker met een plat been in de lijmvoeg van het binnenblad.', 'Cavity tie with a flat leg in the glued joint of the inner leaf.'], 'wall', '21.1', angle('l', 'h'), { fill: { b: 22, t: 1.25 }, note: `${HOLES} De breedte van 22 mm en de dikte van 1,25 mm zijn aangenomen.` }),
  made('Prefab-lijm spouwankers', ['prefab-lijmspouwanker', 'glued cavity anchor for precast'], ['Spouwanker met een gelijmd en een geschroefd einde, voor een prefab binnenblad.', 'Cavity tie with a glued and a screwed end, for a precast inner leaf.'], 'wall', '21.1', angle('l', 'h'), { note: `${HOLES} De getande randen zijn niet getekend.` }),
  made('Golfspijker', ['golfspijker', 'corrugated fastener'], ['Gegolfd plaatje dat over een voeg in cellenbeton wordt geslagen.', 'Corrugated plate driven over a joint in aerated concrete.'], 'wall', '21.1', (v) => { const n = Math.round(v.b / 5); const p = Array.from({ length: n * 2 + 1 }, (_, i) => [-v.b / 2 + (i * v.b) / (n * 2), i % 2 ? 2 : -2]); return [lying('g', [[...p, ...p.toReversed().map(([x, y]) => [x, y + v.t * 1.5])]], 0, v.l)]; }, { note: 'Maten van de fabrikant. De golf is aangenomen.' }),
];

const EDGES = [
  made('Hoeklijn t.b.v. zandcementvloer', ['hoeklijn voor zandcementvloer', 'edge angle for screed'], ['Geperforeerde hoeklijn als rand van een zandcementvloer.', 'Perforated angle that forms the edge of a screed.'], 'edge', '13.2', L_WIDE, { id: 'gb-hoeklijn-zandcementvloer' }),
  made('Metalen randkist', ['metalen randkist', 'steel slab edge form'], ['Verloren bekisting voor de rand van een betonvloer.', 'Lost formwork for the edge of a concrete floor.'], 'edge', '23.2', L_WIDE, { note: `${HOLES} De rillen zijn niet getekend.` }),
  made('Metalen randkist 90º', ['metalen randkist 90°', 'steel slab edge form 90°'], ['Randkist met een haakse flens.', 'Edge form with a square flange.'], 'edge', '23.2', L_WIDE),
  made('Metalen randkist 84º', ['metalen randkist 84°', 'steel slab edge form 84°'], ['Randkist met een flens van 84 graden, die door de betondruk haaks komt.', 'Edge form with a flange at 84 degrees, which the concrete pushes square.'], 'edge', '23.2', (v) => strip('s', [[v.f, 0], [0, 0], [v.h / Math.tan((84 * Math.PI) / 180), v.h]], v.l, v.t, { holes: H(v) })),
  made('Metalen randkist prefab', ['metalen randkist prefab', 'steel slab edge form for precast'], ['Randkist voor prefab vloeren.', 'Edge form for precast floors.'], 'edge', '23.2', L_WIDE, { note: `${PLAIN} De rillen zijn niet getekend.` }),
  made('Metalen vouwbekisting', ['metalen vouwbekisting', 'folding edge form'], ['Randkist met een ingeknipte flens, die rond te zetten is.', 'Edge form with a notched flange that can follow a curve.'], 'edge', '23.2', (v) => strip('s', [[55, 0], [0, 0], [0, v.h]], v.l, v.t), { note: 'Maten van de fabrikant. De flens is aangenomen op 55 mm; de inkepingen zijn niet getekend.' }),
  made('Hoekstuk t.b.v. metalen randkist', ['hoekstuk voor randkist', 'corner piece for edge form'], ['Hoekstuk dat twee metalen randkisten koppelt.', 'Corner piece that joins two steel edge forms.'], 'edge', '23.2', (v) => { const e = v.l / 2; return [facing('a', [rect([0, e], [v.t, v.h])], 0, v.t), sided('b', [rect([v.t, e], [v.t, v.h])], 0, v.t), lying('c', [rect([0, e], [-v.f, v.t])], 0, v.t), lying('d', [rect([-v.f, 0.02], [0, e])], 0, v.t)]; }, { id: 'gb-hoekstuk-randkist', note: 'Maten van de fabrikant. De sleuven zijn niet getekend.' }),
  made('Randbekistingsanker', ['randbekistingsanker', 'edge formwork anchor'], ['Geperforeerde hoek waaraan houten randbekisting wordt vastgezet.', 'Perforated angle to which timber edge formwork is fixed.'], 'edge', '23.2', angle('l', 'h'), { keep: (v) => number(v.l) }),
  made('Kimanker', ['kimanker', 'kicker anchor'], ['Strip in het beton waarmee de wandbekisting op afstand wordt gesteld.', 'Strap in the concrete that sets the wall formwork at its distance.'], 'edge', '23.2', (v) => strip('s', [[0, v.l], [0, 72], [9, 48], [0, 24], [0, 0]], v.b, v.t, { holes: H(v), skip: [1, 2, 3], r: 6 }), { keep: (v) => number(v.b) }),
  made('Kimbloksteller', ['kimbloksteller', 'base block setter'], ['Hoekprofiel om de kimlaag op hoogte en in lijn te stellen.', 'Angle profile that sets the base course level and in line.'], 'edge', null, (v) => all(strip('s', [[v.l, 0], [0, 0], [0, v.h]], v.b, v.t, { holes: H(v) }), [-v.b / 2 - v.t, v.b / 2].map((x) => sided('z', [[[0, 0], [v.l, 0], [v.l, 24], [34, 24], [24, 34], [24, v.h], [0, v.h]]], x, v.t)))),
  made('Kimverbreder', ['kimverbreder', 'base course widener'], ['Geperforeerde strip die de kimlaag verbreedt.', 'Perforated strap that widens the base course.'], 'edge', '21.1', (v) => flat(v)),
  made('Muurplaatanker montageplaat', ['montageplaat voor muurplaatanker', 'mounting plate for wall plate anchor'], ['Plaat waarmee een muurplaatanker aan de bekisting wordt gesteld.', 'Plate that holds a wall plate anchor to the formwork.'], 'edge', null, (v) => punched(H(v), [{ make: facing, loops: [rect([0, v.l], [0, v.h])], at: 0, t: v.t, field: [[6, v.l - 2], [2, v.h - 2]] }, { make: sided, loops: [rect([v.t, v.b], [0, v.h])], at: 0, t: v.t, field: [[v.t + 2, v.b - 2], [2, v.h - 2]] }]), { note: `${HOLES} De klemlippen voor het anker zijn niet getekend.` }),
  made('Betonkaderanker', ['betonkaderanker', 'concrete frame anchor'], ['Hoek met diagonale sleuven voor het koppelen van betonkaders.', 'Angle with diagonal slots that joins concrete frames.'], 'edge', null, angle('l2', 'l1')),
  made('Kantplankverankering', ['kantplankverankering', 'edge board anchor'], ['Brede hoek die een kantplank aan de vloer vastzet.', 'Wide angle that fixes an edge board to the floor.'], 'edge', null, angle('l', 'h')),
  made('Dorpelijzer', ['dorpelijzer', 'threshold angle'], ['Verzinkte hoeklijn als bescherming van een dorpel.', 'Galvanised angle that protects a threshold.'], 'edge', null, L_WIDE, { note: PLAIN }),
  made('Montage hoeklijn', ['montagehoeklijn', 'slotted angle'], ['Geperforeerde hoeklijn voor montagewerk.', 'Perforated angle for general mounting.'], 'edge', null, (v) => strip('s', [[v.b, 0], [0, 0], [0, v.b]], v.l, v.t, { holes: H(v) })),
  made('Matrand', ['matrand', 'mat frame'], ['Raamwerk van hoeklijnen waar een rooster of mat in ligt.', 'Frame of angles that holds a grating or mat.'], 'edge', null, (v) => { const [x, y] = [v.b / 2, v.l / 2]; return [lying('v', ring([-x, x], [-y, y], 25), 0, v.t), lying('r', ring([-x, x], [-y, y], v.t), v.t, 25 - v.t)]; }, { note: 'Maten van de fabrikant. De bevestigingslippen zijn niet getekend.' }),
  made('GB-Pijpdrager', ['pijpdrager', 'tube bracket'], ['Drager voor een steigerpijp van 48 mm langs de vloerrand.', 'Bracket for a 48 mm scaffold tube along the edge of the floor.'], 'edge', null, angle('l', 'h'), { keep: (v) => number(v.h) }),
  made('RB-Betonplaat', ['RB-betonplaat', 'RB concrete plate'], ['Plaat om randbeveiliging aan beton te bevestigen.', 'Plate that fixes edge protection to concrete.'], 'edge', null, angle('l', 'h')),
  made('RB-Beugel', ['RB-beugel', 'RB bracket'], ['Beugel met een oog voor de staander van randbeveiliging.', 'Bracket with an eye for the post of edge protection.'], 'edge', null, (v) => { const [eye, ...rest] = H(v); return strip('s', [[60, 0], [0, 0], [0, v.h], [75, v.h]], v.b, v.t, { holes: rest, skip: [0], fields: { 2: (x0, x1, a, z) => [[x0 + 1, x1 - 1], [a, a + 1], [{ ...eye, x: 0, y: 40 }]] } }); }, { note: `${HOLES} De lengte van de omgezette einden is aangenomen.` }),
  made('RB-Lijmplaat', ['RB-lijmplaat', 'RB glue plate'], ['Geperforeerde plaat om randbeveiliging in een lijmvoeg vast te zetten.', 'Perforated plate that fixes edge protection in a glued joint.'], 'edge', null, (v) => flat(v), { note: `${HOLES} De omgezette lip is niet getekend.` }),
  made('GB-Tussenanker', ['tussenanker', 'intermediate anchor'], ['Strip met een oog voor een leuningstaander van 48 mm.', 'Strap with an eye for a 48 mm guard rail post.'], 'edge', null, (v) => { const [eye, ...rest] = H(v); return flat(v, { holes: rest, corner: 12, fields: { 0: (x0, x1, a, z) => [[x0 + 2, x1 - 2], [a + 90, z], [{ ...eye, x: 0, y: a + 45 }]] } }); }),
  made('Schopplank-anker', ['schopplankanker', 'toe board anchor'], ['Anker met twee opstanden waar een schopplank tussen staat.', 'Anchor with two uprights that hold a toe board.'], 'edge', null, (v) => all(strip('s', [[v.l, 0], [0, 0], [0, v.h1]], v.b, v.t, { holes: H(v), corner: 6 }), [facing('u', [rounded([[-v.b / 2, v.t], [-v.b / 2 + 28, v.t], [-v.b / 2 + 28, v.h2, 6], [-v.b / 2, v.h2, 6]])], v.t + 32, v.t)]), { note: `${HOLES} De ruimte tussen de opstanden is aangenomen op 32 mm.` }),
  made('Z-anker tbv leuninganker', ['Z-anker voor leuninganker', 'Z-anchor for guard rail anchor'], ['Klemplaatje dat een leuninganker vasthoudt.', 'Clamp plate that holds a guard rail anchor.'], 'edge', null, (v) => strip('s', [[0, 0], [v.l2, 0], [v.l2, v.h], [v.l2 + v.l1, v.h]], v.b, v.t, { holes: H(v), skip: [1] })),
];

const wedge = (v) => [sided('w', [[[0, 0], [v.l, 0], [v.l, v.h], [v.l * 0.62, v.h], [0, v.h * 0.12]]], -v.b / 2, v.b)];
const inWhole = (v) => number(v.t) && number(v.l);
const PACKERS = [
  made('Drukplaat', ['drukplaat', 'packer plate'], ['Kunststof stelplaat onder prefab elementen en kozijnen.', 'Plastic packer below precast elements and frames.'], 'packer', null, (v) => flat(v, { corner: 8 }), { keep: inWhole }),
  made('Drukplaat met sleuf', ['drukplaat met sleuf', 'packer plate with slot'], ['Kunststof stelplaat die om een draadeind schuift.', 'Plastic packer that slides round a threaded rod.'], 'packer', null, (v) => slotted(v, 8), { keep: inWhole }),
  made('Hogedrukplaat', ['hogedrukplaat', 'high load packer'], ['Kunststof stelplaat voor hoge druk.', 'Plastic packer for high loads.'], 'packer', null, (v) => flat(v, { corner: 8 }), { keep: inWhole }),
  made('Hogedrukplaat Eco', ['hogedrukplaat Eco', 'high load packer Eco'], ['Stelplaat voor hoge druk, met uitsparingen.', 'High load packer with recesses.'], 'packer', null, (v) => (v.slit ? slotted(v, 8) : flat(v, { corner: 8 })), { keep: inWhole }),
  made('Hogedrukplaat met sleuf', ['hogedrukplaat met sleuf', 'high load packer with slot'], ['Stelplaat voor hoge druk die om een draadeind schuift.', 'High load packer that slides round a threaded rod.'], 'packer', null, (v) => slotted(v, 8), { keep: inWhole }),
  made('Uitvulplaat', ['uitvulplaat', 'shim'], ['Kunststof plaatje met sleuf om kozijnen en regelwerk uit te vullen.', 'Plastic shim with a slot for frames and battens.'], 'packer', null, (v) => slotted(v, 6), { keep: inWhole }),
  made('Uitvulplaat met stelpoot', ['uitvulplaat met stelpoot', 'shim with fixing holes'], ['Kunststof uitvulplaat met twee gaatjes om hem vast te zetten.', 'Plastic shim with two small holes to fix it.'], 'packer', null, (v) => slotted(v, 6), { keep: inWhole }),
  made('Stalen Uitvulplaat', ['stalen uitvulplaat', 'steel shim'], ['Verzinkt stalen plaatje met sleuf.', 'Galvanised steel shim with a slot.'], 'packer', null, (v) => slotted(v, 0)),
  made('Stelwig', ['stelwig', 'wedge'], ['Kunststof wig om te stellen en te klemmen.', 'Plastic wedge to set and clamp.'], 'packer', null, wedge, { keep: (v) => number(v.h) && number(v.l) && number(v.b), note: 'Maten van de fabrikant. Het verloop van de wig is aangenomen.' }),
  made('Elementrubber', ['elementrubber', 'element rubber'], ['Rubber dat over de opstand van een elementanker schuift.', 'Rubber that slides over the upstand of an element anchor.'], 'packer', null, (v) => { const w = v.t / 2 + 5; return [facing('r', [rounded([[-w, 0], [-v.t / 2, 0], [-v.t / 2, v.h - 5], [v.t / 2, v.h - 5], [v.t / 2, 0], [w, 0], [w, v.h, 4], [-w, v.h, 4]])], -v.l / 2, v.l)]; }, { note: 'Maten van de fabrikant. De wanddikte van 5 mm is aangenomen.' }),
  made('Volgplaat', ['volgplaat', 'plate washer'], ['Vierkante plaat onder een moer, die de kracht spreidt.', 'Square plate below a nut that spreads the load.'], 'packer', null, (v) => flat(v)),
  made('Sterplaat', ['sterplaat', 'star washer plate'], ['Zware volgplaat met een ster van ribben.', 'Heavy plate washer with star-shaped ribs.'], 'packer', null, (v) => { const [bore] = H(v); return all(flat(v), [lying('n', [circle(0, 0, 44), ...cuts([{ ...bore, x: 0, y: 0 }])], 0, 6), ...[0, 90, 180, 270].map((a) => ({ ...facing('r', [[[22, 0], [54, 0], [48, 6], [21, 6]]], -8, 16), aim: [0, a], move: [0, 0, 0] }))]); }, { note: 'Maten van de fabrikant. De hoogte en vorm van de ribben zijn aangenomen.' }),
];

const POSTS = [
  made('Paalhouder met plaat', ['paalhouder met plaat', 'post support with plate'], ['Koker op een voetplaat voor een houten paal.', 'Socket on a base plate for a timber post.'], 'timber', '40.1', (v) => { const e = v.l / 2; const f = e + 30; return [lying('v', [rect([-f, f], [-f, f]), ...cuts([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ w: 11, l: 11, x: x * (f - 13), y: y * (f - 13) })))], 0, v.t), lying('k', ring([-e - v.t, e + v.t], [-e - v.t, e + v.t], v.t), v.t, v.h - v.t)]; }, { note: 'Maten van de fabrikant. De voetplaat steekt hier 30 mm uit; dat is aangenomen.' }),
  made('Paalhouder met punt', ['paalhouder met punt', 'post support with spike'], ['Koker op een punt die in de grond wordt geslagen.', 'Socket on a spike that is driven into the ground.'], 'timber', '40.1', (v) => { const e = v.l / 2; const s = v.h - 150; return [lying('k', ring([-e - v.t, e + v.t], [-e - v.t, e + v.t], v.t), 0, 150), lying('v', [rect([-e, e], [-e, e])], 0, v.t), facing('p', [[[-e, 0], [-2, -s], [2, -s], [e, 0]]], -v.t / 2, v.t), ...[-1, 1].map((q) => sided('q', [q > 0 ? [[v.t / 2, 0], [v.t / 2, -s + 60], [e, 0]] : [[-e, 0], [-v.t / 2, -s + 60], [-v.t / 2, 0]]], -v.t / 2, v.t))]; }, { note: 'Maten van de fabrikant. De koker is aangenomen op 150 mm hoog.' }),
  made('Paalhouder', ['paalhouder', 'post support'], ['Hoek met twee voeten voor een houten paal.', 'Angle with two feet for a timber post.'], 'timber', '40.1', (v) => { const s = v.kind === 'B' ? 1 : -1; const [a, c] = s > 0 ? [[v.t, 50], [v.t, 50]] : [[-46, 0], [-46, 0]]; const { puts, missed } = deal(H(v), [[[v.t + 3, v.l - 3], [6, v.h - 4]], [[v.t + 3, v.b - 3], [6, v.h - 4]]]); return Object.assign([facing('a', [rect([v.t, v.l], [v.t, v.h]), ...cuts(puts[0])], 0, v.t), sided('b', [rect([0, v.b], [v.t, v.h]), ...cuts(puts[1])], 0, v.t), lying('c', [rect([v.t + (s > 0 ? 0 : 10), v.l], a)], 0, v.t), ...(s > 0 ? [] : [lying('d', [rect(c, [10, v.b])], 0, v.t)])], { missed }); }, { label: (v) => `type ${v.kind}, ${v.l}x${v.b}x${v.t}`, note: `${HOLES} De voeten zijn aangenomen op 46 mm.` }),
  made('Paalverankering universeel', ['paalverankering universeel', 'universal post anchor'], ['Voetplaat met twee schuine schotten waar een paal tussen klemt.', 'Base plate with two gussets that grip a post.'], 'timber', '40.1', (v) => punched(H(v), [{ make: lying, loops: [rect([-v.b / 2, v.b / 2], [-v.l / 2, v.l / 2])], at: 0, t: v.t, field: [[-v.b / 2 + 2, v.b / 2 - 6], [-v.l / 2 + 2, v.l / 2 - 2]] }, { make: sided, loops: [[[v.l / 2, v.t], [v.l / 2, v.h], [2, v.t]]], at: v.b / 2 - v.t, t: v.t }, { make: sided, loops: [[[-v.l / 2, v.t], [-2, v.t], [-v.l / 2, v.h]]], at: v.b / 2 - v.t, t: v.t }]), { note: `${HOLES} De plaats van de schotten is aangenomen.` }),
];

// --- Rods, wires and plugs: drawn from their parameters ---------------------------------------------------
const put = (part, material) => ({ ...part, inputs: [...part.inputs.filter((i) => i.name !== 'material'), material === '=' ? { name: 'material', expression: 'material' } : { name: 'material', text: material }] });
/** A round rod out of the wall along y, or upright with `up`. Its path is along the way it runs and z. */
const rod = (m, path, d = 'd', { up = false, r = 0, id = 'draad' } = {}) => put(node(id, 'bar', { path, d, di: 0, r, y: 0, count: 1, step: 0, dx: 0, dy: 0, dz: 0 }, { material: '-', ...(up ? {} : { axis: 'y' }) }), m);
const turnedAlong = (m, id, section) => put(node(id, 'turn', { section }, { material: '-', axis: 'y' }), m);
const turnedUp = (m, id, section) => put(node(id, 'turnUp', { section }, { material: '-' }), m);
/** Ridges of a thread from a over a length: a place along the rod and a radius. */
const thread = (a, l, d, n = 14, tip = 0) => [[a, 0], ...Array.from({ length: n }, (_, i) => [[`${a} + ${l} * ${i} / ${n}`, `0.4 * ${d}`], [`${a} + ${l} * ${i + 0.5} / ${n}`, `0.5 * ${d}`]]).flat(), [`${a} + ${l}${tip ? ` - ${tip}` : ''}`, `0.4 * ${d}`], [`${a} + ${l}`, 0]];
const WAVES = [[0, 0], [10, 1.6], [22, -1.6], [34, 1.6], [46, -1.6], [58, 0]];
const wire = (title, name, text, nodes, more = {}) => made(title, name, text, 'wall', '21.1', null, { note: WIRE, nodes, ...more });
const SCREWED = { fill: { td: 4.6, tl: 32 } };
const TIES = [
  wire('UNI-L spouwankers', ['UNI-L-spouwanker', 'UNI-L cavity tie'], ['Draadanker met een haak voor het binnenblad en golven voor het buitenblad.', 'Wire tie with a hook for the inner leaf and waves for the outer leaf.'], (m) => [rod(m, [...WAVES, ['l', 0], ['l', '-hook']])]),
  wire('Universeelspouwanker', ['universeel spouwanker', 'universal cavity tie'], ['Verzinkt draadanker met haak en golven.', 'Galvanised wire tie with a hook and waves.'], (m) => [rod(m, [...WAVES, ['l', 0], ['l', '-hook']])]),
  wire('L-form spouwankers', ['L-vormig spouwanker', 'L-shaped cavity tie'], ['Recht draadanker met een haak.', 'Straight wire tie with a hook.'], (m) => [rod(m, [[0, 0], ['l', 0], ['l', '-hook']])]),
  wire('UNI-prefab spouwankers', ['UNI-prefab-spouwanker', 'UNI-prefab cavity tie'], ['Draadanker dat in een prefab binnenblad wordt ingestort.', 'Wire tie that is cast into a precast inner leaf.'], (m) => [rod(m, [...WAVES, ['l1', 0], ['l1 + 0.8 * l2', '-0.6 * l2'], ['l1 + 0.8 * l2', '-0.6 * l2 - hook']])]),
  ...[['UNI-slagspouwankers', ['UNI-slagspouwanker', 'UNI driven cavity tie'], ['Spouwanker met golven, dat met een plug in het binnenblad wordt geslagen.', 'Cavity tie with waves, driven into a plug in the inner leaf.'], WAVES],
    ['Slagspouwankers', ['slagspouwanker', 'driven cavity tie'], ['Recht spouwanker dat met een plug in het binnenblad wordt geslagen.', 'Straight cavity tie driven into a plug in the inner leaf.'], [[0, 0]]],
    ['UNI-lijmslagspouwankers', ['UNI-lijmslagspouwanker', 'UNI driven cavity tie, glued'], ['Slaganker met een plat einde voor een gelijmd buitenblad.', 'Driven tie with a flat end for a glued outer leaf.'], WAVES],
    ['UNI-indraaispouwankers', ['UNI-indraaispouwanker', 'UNI screwed cavity tie'], ['Spouwanker met golven, dat met een plug in het binnenblad wordt gedraaid.', 'Cavity tie with waves, screwed into a plug in the inner leaf.'], WAVES],
    ['UNI-lijmindraaispouwankers', ['UNI-lijmindraaispouwanker', 'UNI screwed cavity tie, glued'], ['Indraaianker met een plat einde voor een gelijmd buitenblad.', 'Screwed tie with a flat end for a glued outer leaf.'], WAVES],
    ['UNI-HSB spouwankers', ['UNI-HSB-spouwanker', 'UNI cavity tie for timber frame'], ['Spouwanker met houtdraad voor een houtskelet binnenblad.', 'Cavity tie with a wood thread for a timber frame inner leaf.'], WAVES]].map(([title, name, text, start]) => wire(title, name, text, (m) => [rod(m, [...start, ['l - tl', 0]]), turnedAlong(m, 'schroefdraad', thread('l - tl', 'tl', 'td', 14, 2))], SCREWED)),
  wire('Kopgevelanker', ['kopgevelanker', 'gable wall tie'], ['Anker met haak en houtdraad dat een kopgevel aan het dak koppelt.', 'Tie with a hook and a wood thread that joins a gable wall to the roof.'], (m) => [rod(m, [[0, '-hook'], [0, 0], ['l - tl - 28', 0], ['l - tl - 21', 6], ['l - tl - 14', 6], ['l - tl - 7', 0], ['l - tl', 0]]), turnedAlong(m, 'schroefdraad', thread('l - tl', 'tl', 'td', 14, 2))], SCREWED),
  wire('Slagspouwankers incl. plug', ['slagspouwanker met plug', 'driven cavity tie with plug'], ['Slaganker dat met de plug erop wordt geleverd.', 'Driven tie supplied with its plug.'], (m) => [rod(m, [[0, 0], ['l', 0]]), node('plug', 'turn', { section: [['l - 45', 'd / 2'], ['l - 45', 6], ['l - 42', 6], ['l - 42', 4], ['l', 3], ['l', 'd / 2']] }, { material: PLASTIC, axis: 'y' })], { id: 'gb-slagspouwanker-met-plug' }),
  wire('Prik-spouwankers', ['prikspouwanker', 'push-in cavity tie'], ['Spouwanker met een plat einde voor de lijmvoeg, dat door de isolatie wordt geprikt.', 'Cavity tie with a flat end for the glued joint, pushed through the insulation.'], (m) => [rod(m, [[0, 0], ['l - 80', 0]]), put(node('plat', 'box', { x0: -6, x1: 6, y0: 'l - 80', y1: 'l', z0: '-t / 2', z1: 't / 2' }, { material: '-' }), m)]),
  wire('Glij-anker', ['glijanker', 'sliding tie'], ['Recht draadanker met een huls over één helft, zodat wanden langs elkaar kunnen bewegen.', 'Straight wire tie with a sleeve over one half, so that walls can move past each other.'], (m) => [rod(m, [[0, 0], ['l', 0]]), node('huls', 'turn', { section: [[-2, 'd / 2'], [-2, 'd / 2 + 1'], ['l / 2', 'd / 2 + 1'], ['l / 2', 'd / 2']] }, { material: PLASTIC, axis: 'y' })]),
  made('Kozijnanker', ['kozijnanker', 'frame anchor'], ['L-vormig draadanker met houtdraad, dat in het kozijn wordt gedraaid en in de muur gemetseld.', 'L-shaped wire anchor with a wood thread, screwed into the frame and built into the wall.'], 'wall', '21.1', null, { note: WIRE, keep: (v) => v.d === 6 && number(v.b), nodes: (m) => [rod(m, [[0, 'b'], [0, 0], ['l - 40', 0]]), turnedAlong(m, 'schroefdraad', thread('l - 40', 40, 'd', 14, 3))] }),
  made('Panhaken', ['draadpanhaak', 'tile hook, wire'], ['Haak van draad die een dakpan aan de panlat vasthoudt.', 'Wire hook that holds a roof tile to its batten.'], 'timber', null, null, { id: 'gb-draadpanhaak', keep: (v) => number(v.d), note: WIRE, nodes: (m) => [rod(m, [[0, '-l1'], [0, 0], ['b', 0], ['b', '-l2']])] }),
  made('Iso-Jane', ['Iso-Jane', 'Iso-Jane insulation strip'], ['Kunststof strip die isolatieplaten op spouwankers vasthoudt.', 'Plastic strip that holds insulation boards on cavity ties.'], 'wall', '21.1', (v) => flat(v)),
];

const M16 = { fill: { tl: 120 } };
const upThread = (m, a, l, d, n = 24) => turnedUp(m, 'schroefdraad', thread(a, l, d, n, 2));
const RODS = [
  made('Muurplaatanker met haak', ['muurplaatanker met haak', 'wall plate anchor with hook'], ['Draadeind met haak, ingestort in de vloer, waar de muurplaat op wordt vastgezet.', 'Threaded rod with a hook, cast into the floor, that holds the wall plate.'], 'timber', null, null, { ...M16, note: WIRE, nodes: (m) => [rod(m, [['hook', 0], [0, 0], [0, 'l - tl']], 'thread', { up: true }), upThread(m, 'l - tl', 'tl', 'thread')] }),
  ...[['centrisch', ['centrische plaat', 'centred plate'], 'pl / 2'], ['excentrisch', ['excentrische plaat', 'off-centre plate'], 'off']].map(([kind, [nl, en], place]) => made(`Muurplaatanker met plaat ${kind}`, [`muurplaatanker met ${nl}`, `wall plate anchor, ${en}`], ['Draadeind op een plaatje dat in de lijmvoeg of het metselwerk ligt.', 'Threaded rod on a plate that lies in the glued joint or masonry.'], 'timber', null, null, { note: WIRE, nodes: (m) => [put(node('plaat', 'box', { x0: '-pb / 2', x1: 'pb / 2', y0: `-(${place})`, y1: `pl - ${place}`, z0: 0, z1: 'pt' }, { material: '-' }), m), rod(m, [[0, 'pt'], [0, 'l - tl']], 'd', { up: true }), upThread(m, 'l - tl', 'tl', 'thread')] })),
  made('Draadeinden', ['draadeind', 'threaded rod'], ['Stuk draadstang met metrische draad.', 'Length of threaded rod with a metric thread.'], 'fixing', null, null, { id: 'gb-draadeind', note: WIRE, nodes: (m) => [turnedUp(m, 'schroefdraad', thread(0, 'l', 'thread', 40, 2))] }),
  made('Instortbovendorpelanker', ['instortbovendorpelanker', 'cast-in head anchor'], ['Gebogen staaf die een bovendorpel aan de vloer erboven koppelt.', 'Bent bar that ties a frame head to the floor above.'], 'timber', null, null, { note: `${WIRE} Het laatste stuk is bij het product zijwaarts gebogen.`, nodes: (m) => [rod(m, [[0, '-l1'], [0, 0], ['l2', 0]], 'd')] }),
];

const disc = (d, t, more = []) => [[0, 0], [0, `${d} / 2`], [t, `${d} / 2`], ...more];
const RIBS = (a, n = 5) => Array.from({ length: n }, (_, i) => [[`${a} + ${i * 7}`, '0.5 * d'], [`${a} + ${i * 7 + 5}`, '0.4 * d']]).flat();
const plug = (title, name, text, headed) => made(title, name, text, 'fixing', '21.1', null, { note: 'Maten van de fabrikant. De openingen in de schotel, de ribben en de punt zijn vereenvoudigd.', nodes: (m) => [turnedAlong(m, 'deel', headed ? [...disc('plate', 2.5), [5, '0.7 * d'], [8, '0.5 * d'], ...RIBS('l - 42'), ['l - 6', '0.4 * d'], ['l', 0]] : [[0, 0], [0, '0.5 * d'], ...RIBS('l - 42'), ['l - 6', '0.4 * d'], ['l', 0]])] });
const clip = (title, name, text) => made(title, name, text, 'fixing', '21.1', null, { keep: (v) => number(v.d) && (number(v.plate) || number(v.t)), note: 'De diameters komen van de fabrikant; de dikte en de vorm van de schotel zijn vereenvoudigd.', nodes: (m) => [turnedAlong(m, 'deel', [[0, 'd / 2'], [0, 'plate / 2'], [1.5, 'plate / 2'], [2, 'd / 2 + 6'], [9, 'd / 2 + 2'], [9, 'd / 2']])] });
const HEAD = 'Maten van de fabrikant. De kop, de punt en de draad zijn vereenvoudigd.';
const screw = (title, name, text, section, more = {}) => made(title, name, text, 'fixing', null, null, { note: HEAD, nodes: (m) => [turnedAlong(m, 'deel', section)], ...more });
const COUNTERSUNK = (d) => [[0, 0], [0, `0.95 * ${d}`], [`0.55 * ${d}`, `0.4 * ${d}`], ...thread(`0.3 * l`, '0.7 * l', d, 14, 3).slice(1)];
const wood = { fill: {} };
const FIXINGS = [
  plug('UNI-Flexplug', ['UNI-Flexplug', 'UNI-Flexplug'], ['Isolatieplug met schotel, waar een spouwanker doorheen gaat.', 'Insulation plug with a plate that takes a cavity tie.'], true),
  plug('UNI-Flexplug Klaver', ['UNI-Flexplug Klaver', 'UNI-Flexplug Clover'], ['Isolatieplug met een klaverblad als schotel.', 'Insulation plug with a clover-shaped plate.'], true),
  plug('UNI-Perfoplug', ['UNI-Perfoplug', 'UNI-Perfoplug'], ['Isolatieplug met lange spreidzone voor holle stenen.', 'Insulation plug with a long expansion zone for hollow blocks.'], true),
  plug('Flex-5 plug', ['Flex-5-plug', 'Flex-5 plug'], ['Isolatieplug voor spouwankers van 5 mm.', 'Insulation plug for 5 mm cavity ties.'], true),
  plug('Instortplug', ['instortplug', 'cast-in plug'], ['Isolatieplug die met de isolatie in het beton wordt gestort.', 'Insulation plug that is cast into the concrete with the insulation.'], true),
  plug('Instortplug Klaver', ['instortplug Klaver', 'cast-in plug Clover'], ['Instortplug met een klaverblad als schotel.', 'Cast-in plug with a clover-shaped plate.'], true),
  made('Kraagplug', ['kraagplug', 'collar plug'], ['Korte plug met kraag voor slag- en indraaiankers.', 'Short plug with a collar for driven and screwed ties.'], 'fixing', '21.1', null, { note: HEAD, nodes: (m) => [turnedAlong(m, 'deel', [[0, 0], [0, '0.7 * d'], [2, '0.7 * d'], [2, '0.5 * d'], ...Array.from({ length: 4 }, (_, i) => [[`8 + ${i * 7}`, '0.5 * d'], [`8 + ${i * 7 + 5}`, '0.42 * d']]).flat(), ['l', '0.36 * d'], ['l', 0]])] }),
  made('Renovatie plug', ['renovatieplug', 'renovation plug'], ['Lange plug die door het buitenblad in een bestaand binnenblad wordt gezet.', 'Long plug set through the outer leaf into an existing inner leaf.'], 'fixing', '21.1', null, { keep: (v) => v.material === 'Kunststof', note: HEAD, nodes: (m) => [turnedAlong(m, 'deel', [[0, 0], [0, '0.5 * d'], ...RIBS('l - 42'), ['l - 6', '0.4 * d'], ['l', 0]])] }),
  made('EPS plug', ['EPS-plug', 'EPS plug'], ['Grove schroefplug voor bevestiging in isolatieplaten.', 'Coarse screw plug for fixing into insulation boards.'], 'fixing', null, null, { note: HEAD, nodes: (m) => [turnedAlong(m, 'deel', [[0, 0], [0, '0.35 * d'], ...Array.from({ length: 10 }, (_, i) => [[`20 + ${i * 15}`, '0.28 * d'], [`20 + ${i * 15 + 7}`, '0.5 * d'], [`20 + ${i * 15 + 9}`, '0.28 * d']]).flat(), ['l - 8', '0.2 * d'], ['l', 0]])] }),
  ...[['Eco-clip', ['Eco-clip', 'Eco clip']], ['Kombiclip', ['Kombiclip', 'Kombi clip']], ['UNI-clip rood', ['UNI-clip rood', 'UNI clip, red']], ['UNI-clip groen', ['UNI-clip groen', 'UNI clip, green']], ['Klemring', ['klemring', 'clamping disc']]].map(([title, name]) => clip(title, name, ['Kunststof schotel die isolatie op een spouwanker vastklemt.', 'Plastic disc that clamps insulation on a cavity tie.'])),
  made('LIPCLIP', ['LIPCLIP', 'LIPCLIP'], ['Kunststof schotel met een lip, die isolatie op een spouwanker vastklemt.', 'Plastic disc with a lip that clamps insulation on a cavity tie.'], 'fixing', '21.1', null, { fill: { d: 4 }, note: 'De diameters komen van de fabrikant; de dikte en de vorm van de schotel zijn vereenvoudigd.', nodes: (m) => [turnedAlong(m, 'deel', [[0, 'd / 2'], [0, 'plate / 2'], [1.5, 'plate / 2'], [2, 'd / 2 + 6'], [9, 'd / 2 + 2'], [9, 'd / 2']])] }),
  made('Druppelvanger', ['druppelvanger', 'drip disc'], ['Kunststof ring op een spouwanker, waar water van af druipt.', 'Plastic ring on a cavity tie that makes water drip off.'], 'fixing', '21.1', null, { note: 'Maten van de fabrikant. Het gat is aangenomen op 4 mm.', nodes: (m) => [turnedAlong(m, 'deel', [[0, 2], [0, 'd / 2'], ['t', 'd / 2'], ['t', 2]])] }),
  screw('Gripankernagel', ['gripankernagel', 'connector nail'], ['Geringde nagel voor gripankers en balkdragers.', 'Ring shank nail for grip anchors and joist hangers.'], [[0, 0], [0, '0.95 * d'], [1.5, '0.95 * d'], [1.5, '0.5 * d'], ...thread('0.2 * l', '0.8 * l', 'd', 16, 4).slice(1)]),
  screw('Ringnagel', ['ringnagel', 'ring shank nail'], ['Nagel met ringen, die niet terug komt.', 'Nail with rings that does not work loose.'], [[0, 0], [0, 'd'], [1.6, 'd'], [1.6, '0.5 * d'], ...thread('0.2 * l', '0.8 * l', 'd', 14, 4).slice(1)]),
  screw('Z1-Klisjesnagel', ['klisjesnagel', 'hammer-in nail'], ['Korte slagnagel met kop, voor beton.', 'Short drive nail with a head, for concrete.'], [[0, 0], [0, '0.95 * d'], [2.5, '0.95 * d'], [2.5, '0.5 * d'], ['l - 5', '0.5 * d'], ['l', 0]]),
  screw('Slagschroefnagel', ['slagschroefnagel', 'hammer screw'], ['Schroefnagel in een plug, die in één keer wordt ingeslagen.', 'Screw nail in a plug, driven in one go.'], [[0, 0], [0, 'd'], [2, 'd'], [2, '0.5 * d'], ...thread('0.4 * l', '0.6 * l', 'd', 12, 4).slice(1)]),
  screw('Sherpa schroef', ['Sherpa-schroef', 'Sherpa screw'], ['Houtschroef voor zware houtverbinders.', 'Wood screw for heavy timber connectors.'], COUNTERSUNK('d'), wood),
  screw('Sherpa borgschroef', ['Sherpa-borgschroef', 'Sherpa locking screw'], ['Schroef die een houtverbinder tegen losschuiven borgt.', 'Screw that locks a timber connector against sliding.'], [[0, 0], [0, 'd'], ['0.8 * d', 'd'], ['0.8 * d', '0.5 * d'], ...thread('0.9 * d', 'l - 0.9 * d', 'd', 12, 1).slice(1)]),
  screw('Spreidplug', ['spreidplug', 'sleeve anchor'], ['Stalen huls met bout, die zich in beton vastzet.', 'Steel sleeve with a bolt that wedges itself in concrete.'], [['-0.7 * thread', 0], ['-0.7 * thread', '0.85 * thread'], [0, '0.85 * thread'], [0, '1.3 * thread'], [2, '1.3 * thread'], [2, '0.72 * thread'], ['l - 10', '0.72 * thread'], ['l', '0.78 * thread'], ['l', 0]]),
];

export const FAMILIES = [...TIMBER, ...STRAPS, ...FLOORS, ...MASONRY, ...EDGES, ...PACKERS, ...POSTS, ...TIES, ...RODS, ...FIXINGS];
export const MISSING = missing;

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-bodegraven.mjs')) writeFamilies(FAMILIES);
