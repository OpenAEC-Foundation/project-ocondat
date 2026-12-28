// Makes timber frame sections, glazing, draught seals, complete windows and doors in timber, plastic
// and aluminium, and their ironmongery, in ranges of sizes.
//   node tools/library/import-frames-more.mjs
// The outside is the face y = 0 and looks to -y; x runs along the width and z = 0 is the underside.
import { box, flag, length, many, size, slope, tidy, whole, wide, yes } from './climate.mjs';
import { writeFamilies } from './import-library-parts.mjs';
import { eased } from './machines.mjs';
import { both, can, make, set, sized, type, ware } from './paints.mjs';
import { bar, facing, knob, post, sideways, upright } from './shapes.mjs';

const range = (n) => Array.from({ length: n }, (_, i) => i);
const nl = (v) => String(v).replace('.', ',');
const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9.,-]+/g, '-').replace(/[.,]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
const T = (a, b) => [{ language: 'nl', text: a }, { language: 'en', text: b }];
const [MERANTI, PINE, PVC, ALU, STEEL, RVS, RUBBER, GLASS] = ['hout-meranti', 'hout-vuren', 'kunststof-pvc-hard', 'metaal-aluminium', 'staal-gelakt', 'staal-rvs', 'epdm', 'glas'];
const FOLDER = '31-kozijnen';
const FRAMES = { name: 'Open Frame Studio, profielbibliotheek', url: 'https://github.com/OpenAEC-Foundation/open-frame-studio/tree/main/profiles', consulted: '2026-12-26', use: 'De houtmaten en de sponning' };
const SIZES = { name: 'NBD, binnendeurkozijnen', url: 'https://nbd-online.nl/product/180616-binnendeurkozijnen', consulted: '2026-12-26', use: 'De gangbare houtmaten' };

// --- Sections -------------------------------------------------------------------------------------------
const area = (l) => l.reduce((s, [x, y], i) => { const [a, b] = l[(i + 1) % l.length]; return s + x * b - a * y; }, 0);
/** A closed outline that runs counter-clockwise, its corners eased by their third number. */
const loop = (corners) => { const l = eased(corners); return area(l) > 0 ? l : l.reverse(); };
const part = (material, outline, ...holes) => ({ material, loops: [loop(outline), ...holes.map((h) => loop(h).reverse())] });
/** Turned from a section of a jamb (width, depth) to that of a rail (depth, height); `up` for a rail that lies below the glass. */
const lying = (corners, up = true, h = 0) => corners.map(([u, v, r]) => [v, up ? u : h - u, r]);
const section = (id, name, text, material, types, { note, sources = [FRAMES], ifc = 'IfcMember', sfb = '31.2', lod = 300, category = 'windows', parameters } = {}) => ({
  ...make(id, [FOLDER, category, sfb, ifc, material, lod], name, text, parameters ?? [size('b', 'b', 'Breedte', 'Width'), size('d', 'd', 'Diepte', 'Depth')], [{ id: 'section', type: 'typeShape@1', inputs: [] }], types, note, 'x'), sources,
});
const drawn = (dutch, english, id, values, regions, words = []) => ({ ...type(dutch, english, values, words, id), shape: { regions: regions.map((r) => ({ material: r.material, loops: r.loops })) } });

const EDGE = 3;
const REBATE = 17;
/** A jamb p wide and d deep. `inner` and `outer` are the depths of a rebate at the inside or the outside of the building. */
const jamb = (p, d, { inner = 0, outer = 0, r = REBATE, seal = false, slot = true, back = 0 } = {}) => [
  [0, 0], ...(outer ? [[p - r, 0, 2], [p - r, outer], [p, outer, 2]] : [[p, 0, EDGE]]),
  ...(inner ? [[p, d - inner, 2], ...(seal ? [[p - r + 9, d - inner], [p - r + 9, d - inner - 6], [p - r + 5, d - inner - 6], [p - r + 5, d - inner]] : []), [p - r, d - inner], [p - r, d, 2]] : [[p, d, EDGE]]),
  ...(back ? [[back, d], [back, d - 10], [0, d - 10]] : [[0, d]]),
  ...(slot ? [[0, 42], [8, 42], [8, 34], [0, 34]] : []),
];
const KINDS = [['vast', 'binnensponning vast glas', 'inner rebate for fixed glass', { inner: 51 }], ['draai-binnen', 'binnensponning draaiend deel', 'inner rebate for an opening light', { inner: 57, seal: true }], ['draai-buiten', 'buitensponning draaiend deel', 'outer rebate for an opening light', { outer: 57 }]];
const wood = (p, d) => `${p}x${d}`;
const SECTIONS = [[56, 90], [56, 114], [67, 90], [67, 102], [67, 114], [67, 130], [67, 139], [78, 114], [90, 114], [90, 139]];
const jambs = SECTIONS.flatMap(([p, d]) => KINDS.filter(([k]) => d > 100 || k !== 'draai-buiten' || p === 67).map(([k, a, b, o]) => drawn(`Kozijnstijl ${p} x ${d}, ${a}`, `Jamb ${p} x ${d}, ${b}`, `${wood(p, d)}-${k}`, { b: p, d }, [part(MERANTI, jamb(p, d, o))], [wood(p, d), 'kozijnhout', 'stijl', 'zijstijl'])));

/** What is under the front of a rail that rain runs along: a groove that lets it drip. */
const head = (p, d, o) => { const l = jamb(p, d, { ...o, slot: false }); const at = l.findIndex(([x, y]) => x === p && y === (o.outer ?? 0)); return o.outer ? l : [...l.slice(0, at + 1), [p, 14], [p - 7, 14], [p - 7, 21], [p, 21], ...l.slice(at + 1)]; };
const heads = [[67, 90], [67, 102], [67, 114], [67, 139], [90, 114], [90, 139]].flatMap(([p, d]) => KINDS.map(([k, a, b, o]) => drawn(`Bovendorpel ${p} x ${d}, ${a}`, `Head ${p} x ${d}, ${b}`, `${wood(p, d)}-${k}`, { b: p, d }, [part(MERANTI, lying(head(p, d, o), false, p))], [wood(p, d), 'kozijnhout', 'bovenregel', 'waterhol'])));

/** A sill: its top slopes outwards from the glass, and rises behind it. */
const sill = (p, d, { inner = 0, outer = 0 } = {}) => {
  const top = inner ? [[p - 0.158 * (d - inner), 0, 3], [p, d - inner, 2], [p - REBATE - 4, d - inner], [p - REBATE, d - inner + 25], [p - REBATE, d, 2]] : [[p - REBATE - 0.158 * outer, 0, 3], [p - REBATE, outer], [p, outer, 2], [p, d, EDGE]];
  return [[0, 0], [0, 12], [7, 12], [7, 20], [0, 20], [0, d], ...top.reverse()].reverse();
};
const sills = [[67, 90], [67, 102], [67, 114], [67, 130], [67, 139], [90, 114], [90, 139]].flatMap(([p, d]) => KINDS.map(([k, a, b, o]) => drawn(`Onderdorpel ${p} x ${d}, ${a}`, `Sill ${p} x ${d}, ${b}`, `${wood(p, d)}-${k}`, { b: p, d }, [part(MERANTI, lying(sill(p, d, o)))], [wood(p, d), 'kozijnhout', 'lekdorpel', 'afwaterend'])));

const stone = [[67, 114, 'binnen', 20], [67, 114, 'buiten', 20], [67, 139, 'binnen', 20], [67, 139, 'buiten', 20], [90, 114, 'binnen', 20], [90, 114, 'buiten', 20], [67, 114, 'vast', 0], [67, 139, 'vast', 0], [90, 139, 'binnen', 20], [90, 139, 'buiten', 20]].map(([p, d, k]) => {
  const outline = { binnen: [[0, 0], [d, 0], [d, p - 22, 3], [d - 57, p - 18, 2], [d - 57, p - 2, 3], [d - 69, p - 2, 3], [0, p - 16, 5]], buiten: [[0, 0], [d, 0], [d, p, 3], [57, p, 3], [57, p - 17], [0, p - 26, 5]], vast: [[0, 0], [d, 0], [d, p - 17, 2], [d - 51, p - 20], [d - 51, p, 2], [0, p - 10, 5]] }[k];
  const [a, b] = { binnen: ['binnendraaiende deur', 'inward door'], buiten: ['buitendraaiende deur', 'outward door'], vast: ['vast glas', 'fixed glass'] }[k];
  const hole = (x0, x1) => [[x0, 10, 5], [x1, 10, 5], [x1, p - 36, 5], [x0, p - 36, 5]];
  return drawn(`Onderdorpel kunststeen ${p} x ${d}, ${a}`, `Cast stone sill ${p} x ${d}, ${b}`, `${wood(p, d)}-${k}`, { b: p, d }, [part('natuursteen-hardsteen', outline, hole(14, d / 2 - 5), hole(d / 2 + 5, d - 14))], [wood(p, d), 'composietdorpel', 'deurdorpel']);
});
const metal = [[70, 20], [90, 20], [114, 20], [139, 20], [70, 15], [90, 15], [114, 15], [165, 20]].map(([d, h]) => {
  const m = d * 0.52;
  const shell = (x0, x1, top) => part(ALU, [[x0, 0], [x1, 0], [x1, top, 1], [x0, top, 1]], [[x0 + 2, 2], [x1 - 2, 2], [x1 - 2, top - 2.2], [x0 + 2, top - 2.2]]);
  return drawn(`Onderdorpel aluminium ${d} x ${h}`, `Aluminium threshold ${d} x ${h}`, `${d}x${h}`, { b: d, d: h }, [
    part(ALU, [[0, 0], [m - 10, 0], [m - 10, h - 2, 1], [m - 24, h - 2, 1], [0, h - 9, 1]], [[2, 2], [m - 12, 2], [m - 12, h - 4.2], [m - 24, h - 4.2], [2, h - 10.6]]),
    part(PVC, [[m - 10, 2], [m + 10, 2], [m + 10, 5], [m - 10, 5]]), part(PVC, [[m - 10, h - 7], [m + 10, h - 7], [m + 10, h - 4], [m - 10, h - 4]]), shell(m + 10, d, h - 2), part(RUBBER, [[m + 3, h - 4], [m + 7, h - 4], [m + 7, h + 1, 1.5], [m + 3, h + 1, 1.5]]),
  ], ['deurdorpel', 'drempel', 'onderbroken', 'rolstoel']);
});

const pair = (p, d, left, right) => { const half = (o) => jamb(p / 2, d, { ...o, slot: false }).slice(1, -1); return [...half(right), ...half(left).map(([u, v, r]) => [-u, v, r]).reverse()]; };
const SIDES = [['vast-vast', 'vast glas aan beide kanten', 'fixed glass at both sides', 0, 0], ['draai-vast', 'draaiend deel naast vast glas', 'opening light beside fixed glass', 1, 0], ['draai-draai', 'draaiende delen aan beide kanten', 'opening lights at both sides', 1, 1]];
const mullions = [[67, 114], [67, 139], [90, 90], [90, 114], [90, 139], [114, 114], [114, 139]].flatMap(([p, d]) => SIDES.map(([k, a, b, l, r]) => drawn(`Tussenstijl ${p} x ${d}, ${a}`, `Mullion ${p} x ${d}, ${b}`, `${wood(p, d)}-${k}`, { b: p, d }, [part(MERANTI, pair(p, d, KINDS[l][3], KINDS[r][3]))], [wood(p, d), 'middenstijl', 'kozijnhout'])));
const transoms = [[67, 114], [67, 139], [90, 90], [90, 114], [90, 139], [114, 114], [114, 139]].flatMap(([p, d]) => SIDES.map(([k, a, b, l, r]) => {
  const [low, high] = [KINDS[r][3], KINDS[l][3]].map((o) => o.inner);
  const outline = [[0, p - 0.158 * (d - high), 3], [d - high, p, 2], [d - high, p - REBATE - 4], [d - high + 25, p - REBATE], [d, p - REBATE, 2], [d, REBATE, 2], [d - low, REBATE], [d - low, 0, 2], [21, 0], [21, 7], [14, 7], [14, 0], [0, 0, 3]];
  return drawn(`Tussendorpel ${p} x ${d}, ${a.replace('aan beide kanten', 'boven en onder').replace('naast', 'boven')}`, `Transom ${p} x ${d}, ${b.replace('at both sides', 'above and below').replace('beside', 'above')}`, `${wood(p, d)}-${k}`, { b: p, d }, [part(MERANTI, outline)], [wood(p, d), 'kalf', 'tussenregel', 'kozijnhout']);
}));

/** Timber of a leaf: t thick and q wide, its outer edge at 0; `lip` is how far it goes over the frame. */
const leaf = (t, q, { lip = 0, groove = true, r = REBATE, front = 14 } = {}) => [[0, 0, EDGE], [q, 0, EDGE + 2], [q, front], [q - r, front], [q - r, t, 2], ...(lip ? [[-lip, t, 3], [-lip, t - 16], [0, t - 16]] : [[0, t, 2]]), ...(groove ? [[0, t - (lip ? 24 : 12)], [6, t - (lip ? 24 : 12)], [6, t - (lip ? 36 : 24)], [0, t - (lip ? 36 : 24)]] : [])];
const LEAVES = [[54, 67], [54, 78], [54, 90], [56, 78], [56, 90], [67, 67], [67, 78], [67, 90], [69, 90], [78, 78], [78, 90], [78, 102]];
const stiles = LEAVES.flatMap(([t, q]) => [['', 'stomp', 'square', {}], ['-opdek', 'opdek', 'rebated', { lip: 14 }]].filter(([k]) => !k || t >= 56).map(([k, a, b, o]) => drawn(`Raamhout ${t} x ${q}, ${a}`, `Sash stile ${t} x ${q}, ${b}`, `${t}x${q}${k}`, { b: q, d: t }, [part(MERANTI, leaf(t, q, o))], [`${t}x${q}`, 'raamstijl', 'bovenregel', 'vleugelhout'])));
const bottoms = [[54, 90], [54, 102], [56, 90], [56, 102], [67, 90], [67, 102], [67, 114], [69, 90], [78, 90], [78, 102], [78, 114]].map(([t, q]) => drawn(`Raamonderregel ${t} x ${q}`, `Bottom rail ${t} x ${q}`, `${t}x${q}`, { b: q, d: t }, [part(MERANTI, [[0, 6], [10, 6], [10, 13], [17, 13], [17, 3], [t, 0, 2], [t, q - REBATE, 2], [14, q - REBATE - 3], [14, q, 2], [0, q - 3, 5]])], [`${t}x${q}`, 'onderregel', 'onderdorpel raam', 'raamhout']));
const DOORS = [[40, 118], [54, 90], [54, 118], [54, 139], [56, 118], [56, 139], [67, 118], [67, 139], [67, 160], [54, 210], [67, 210]];
const doorwood = DOORS.map(([t, q]) => { const rail = q > 200; const f = (t - 26) / 2; return drawn(`${rail ? 'Deuronderregel' : 'Deurhout'} ${t} x ${q}`, `${rail ? 'Bottom rail of a door' : 'Door stile'} ${t} x ${q}`, `${t}x${q}`, { b: q, d: t }, [part(MERANTI, [[0, 0, EDGE], [q, 0, EDGE + 3], [q, f], [q - REBATE, f], [q - REBATE, f + 26], [q, f + 26], [q, t, EDGE + 3], [0, t, EDGE], ...(rail ? [[0, t / 2 + 8], [14, t / 2 + 8], [14, t / 2 - 8], [0, t / 2 - 8]] : [])])], [`${t}x${q}`, 'deurstijl', 'groef', 'paneeldeur']); });

// Strips: corners in depth and height, as they stand in an upright section with the outside at the left.
const strip = (dutch, english, id, b, d, corners, material, words) => drawn(dutch, english, id, { b, d }, [part(material, corners)], words);
const nose = [[17, 34], [17, 45], [21, 40], [22, 50], [25, 45], [28, 55], [32, 60]].flatMap(([h, d]) => [[MERANTI, '', ''], [ALU, ' aluminium', ' aluminium']].map(([m, a, b]) => (m === ALU
  ? strip(`Neuslat${a} ${h} x ${d}`, `Sill bead${b} ${h} x ${d}`, `${h}x${d}-aluminium`, d, h, [[0, -8], [2, -8], [2, 2], [d, h - 5], [d, h, 1], [d - 5, h, 1], [d - 5, h - 4], [0, 4, 1]], m, ['beglazingslat', 'onderlat', 'buitenbeglazing'])
  : strip(`Neuslat${a} ${h} x ${d}`, `Sill bead${b} ${h} x ${d}`, `${h}x${d}`, d, h, [[0, -7], [9, -7], [9, 0], [d, 0], [d, h, 2], [d - 8, h, 2], [0, 7, 3]], m, ['beglazingslat', 'onderlat', 'buitenbeglazing']))));
const weather = [[45, 45], [56, 56], [56, 67], [45, 67], [67, 67], [40, 80]].map(([d, h]) => strip(`Weldorpel ${d} x ${h}`, `Weather board ${d} x ${h}`, `${d}x${h}`, d, h, [[0, 0, 2], [6, 0, 2], [6, 7], [14, 7], [14, 0], [d, 0], [d, h], [d - 9, h, 3], [0, 14, 6]], MERANTI, ['waterdorpel', 'deur', 'regenkering']));
const stops = [[12, 38], [12, 45], [12, 56], [15, 40], [18, 45], [18, 56], [20, 56], [22, 67]].map(([b, d]) => strip(`Aanslaglat ${b} x ${d}`, `Stop ${b} x ${d}`, `${b}x${d}`, b, d, [[0, 0], [b, 0, 3], [b, d, 3], [0, d], ...(b > 14 ? [[0, d / 2 + 3], [4, d / 2 + 3], [4, d / 2 - 3], [0, d / 2 - 3]] : [])], PINE, ['aanslag', 'deurstop', 'kozijn']));
const panelwood = [[15, 27], [18, 32], [18, 44], [22, 44], [22, 56], [28, 56], [32, 67]].flatMap(([t, b]) => [
  strip(`Kaderlat ${t} x ${b}, kraal`, `Panel moulding ${t} x ${b}, bead`, `${t}x${b}-kraal`, b, t, [[0, 0], [b, 0], [b, 0.45 * t, 2], [b - 6, 0.45 * t], [b - 6, 0.6 * t], ...[0.7, 0.85, 0.96, 1].map((k, i) => [b - 6 - (b - 16) * (0.18 * (i + 1)), k * t]), [6, t, 3], [6, 0.8 * t], [0, 0.8 * t, 2]], MERANTI, ['kaderhout', 'paneellijst', 'bolectionlijst']),
  strip(`Kaderlat ${t} x ${b}, schuin`, `Panel moulding ${t} x ${b}, bevel`, `${t}x${b}-schuin`, b, t, [[0, 0], [b, 0], [b, 0.35 * t, 2], [0.35 * b, t, 2], [0, t, 2]], MERANTI, ['kaderhout', 'paneellijst', 'glaslijst']),
]);
const covers = [[9, 45], [9, 70], [12, 45], [12, 58], [12, 70], [12, 90], [15, 70], [18, 70], [18, 90], [18, 120]].flatMap(([t, b]) => [['recht', 'square', [[0, 0], [b, 0], [b, t, 2], [0, t, 2]]], ['rond', 'rounded', [[0, 0], [b, 0], [b, 0.55 * t, 3], [b - 14, t, 8], [0, t, 2]]]].map(([a, e, c]) => strip(`Koplat ${t} x ${b}, ${a}`, `Architrave ${t} x ${b}, ${e}`, `${t}x${b}-${a}`, b, t, c, PINE, ['architraaf', 'afdeklat', 'deurlijst', 'omlijsting'])));
const lining = [[18, 100], [18, 150], [18, 200], [18, 250], [18, 300], [22, 150], [22, 200], [22, 250], [12, 100], [12, 150]].map(([t, b]) => drawn(`Binnenbetimmering ${t} x ${b}`, `Reveal lining ${t} x ${b}`, `${t}x${b}`, { b, d: t }, [part('hout-plaatmateriaal-multiplex', [[-8, 0.3 * t], [0, 0.3 * t], [0, 0], [b, 0, 2], [b, t], [0, t], [0, 0.7 * t], [-8, 0.7 * t]]), part(PINE, [[b - 12, t], [b, t], [b + 45, t], [b + 45, t + 12, 2], [b - 12, t + 12, 2]].filter((_, i) => i !== 1))], ['dagkantafwerking', 'dagkantbetimmering', 'aftimmering', 'koplat-kozijn']));

/** Slim steel sections, rolled: the drawing has the outside below. */
const bent = (t, corners) => part(STEEL, corners.map(([x, y, r]) => [x * 1, y * 1, r ?? (t > 3 ? 1 : 0)]));
const steel = [
  ...[[25, 25], [30, 30], [35, 35], [40, 40], [50, 50]].flatMap(([b, h]) => { const t = b > 38 ? 5 : 4; return [
    drawn(`Stalen T-profiel ${b} x ${h} x ${t}, roede`, `Steel T section ${b} x ${h} x ${t}, glazing bar`, `t${b}x${h}`, { b, d: h }, [bent(t, [[-b / 2, 0], [b / 2, 0], [b / 2, t], [t / 2, t], [t / 2, h], [-t / 2, h], [-t / 2, t], [-b / 2, t]])], ['T-staal', 'roede', 'stalen raam']),
    drawn(`Stalen L-profiel ${b} x ${h} x ${t}, raamrand`, `Steel L section ${b} x ${h} x ${t}, edge`, `l${b}x${h}`, { b, d: h }, [bent(t, [[0, 0], [b, 0], [b, t], [t, t], [t, h], [0, h]])], ['hoekstaal', 'kozijnrand', 'stalen raam'])]; }),
  ...[[25, 33], [33, 40], [40, 50]].flatMap(([b, h]) => [drawn(`Stalen Z-profiel ${b} x ${h}, vleugel`, `Steel Z section ${b} x ${h}, sash`, `z${b}x${h}`, { b, d: h }, [bent(3.5, [[0, 0], [b * 0.6, 0], [b * 0.6, 3.5], [3.5, 3.5], [3.5, h - 3.5], [3.5, h], [-b * 0.4, h], [-b * 0.4, h - 3.5], [0, h - 3.5]])], ['stalen raam', 'draairaam', 'dubbele aanslag'])]),
  ...[[20, 50], [25, 60], [30, 60], [50, 60]].map(([b, h]) => { const t = 2; return drawn(`Stalen kokerprofiel ${b} x ${h} met glaslat`, `Steel box section ${b} x ${h} with bead`, `koker-${b}x${h}`, { b: b + 32, d: h }, [part(STEEL, [[0, 0], [b + 16, 0], [b + 16, t], [b, t], [b, h], [0, h]], [[t, t], [b - t, t], [b - t, h - t], [t, h - t]]), part(STEEL, [[b, h - 20], [b + 16, h - 20], [b + 16, h - 18], [b + 2, h - 18], [b + 2, h - 2], [b, h - 2]]), part(RUBBER, [[b + 8, t], [b + 14, t], [b + 14, t + 4], [b + 8, t + 4]])], ['steellook', 'brandwerend', 'staalprofiel']); }),
];
/** A timber frame and its opening leaf together, clad with aluminium at the outside. */
const clad = [[67, 114, 67, 24], [67, 114, 78, 36], [67, 139, 78, 36], [67, 139, 90, 44], [90, 139, 78, 36], [78, 114, 67, 24], [67, 114, 67, 28], [90, 139, 90, 48], [67, 130, 78, 36]].map(([p, d, t, g]) => {
  const y = d - 57 + 3; const x = p - REBATE + 4; const q = 78; const cap = (x0, x1, y0) => part(ALU, [[x0, y0 - 16], [x1, y0 - 16, 2], [x1, y0], [x1 - 2, y0], [x1 - 2, y0 - 14], [x0 + 2, y0 - 14], [x0 + 2, y0], [x0, y0]]);
  const move = (l) => l.map(([u, v, r]) => [u + x, v + y, r]);
  const pane = (y0, e = 4) => part(GLASS, [[x + q - 13, y0], [x + q + 45, y0], [x + q + 45, y0 + e], [x + q - 13, y0 + e]]);
  const y1 = y + 18;
  return drawn(`Hout-aluminium ${p} x ${d}, raam ${t}, glas ${g}`, `Timber-aluminium ${p} x ${d}, sash ${t}, glass ${g}`, `${p}x${d}-${t}-${g}`, { b: x + q + 45, d: d + 16 }, [part(MERANTI, jamb(p, d, { inner: 57, seal: true })), cap(0, p + 2, -4), part(MERANTI, move(leaf(t, q, { lip: t > 60 ? 14 : 0 }))), cap(p + 8, x + q + 2, y - 4),
    pane(y1), ...(g >= 36 ? [pane(y1 + g / 2 - 2)] : []), pane(y1 + g - 4), part(ALU, [[x + q - 11, y1 + 4], [x + q - 1, y1 + 4], [x + q - 1, y1 + (g >= 36 ? g / 2 - 2 : g - 4)], [x + q - 11, y1 + (g >= 36 ? g / 2 - 2 : g - 4)]]), ...(g >= 36 ? [part(ALU, [[x + q - 11, y1 + g / 2 + 2], [x + q - 1, y1 + g / 2 + 2], [x + q - 1, y1 + g - 4], [x + q - 11, y1 + g - 4]])] : []),
    ...(t - 18 - g > 6 ? [part(MERANTI, [[x + q - REBATE, y1 + g + 1], [x + q - 1, y1 + g + 1], [x + q - 1, y + t - 6, 3], [x + q - 8, y + t, 3], [x + q - REBATE, y + t]])] : []), part(RUBBER, [[p - 8, d - 57], [p - 2, d - 57], [p - 2, d - 54.2], [p - 8, d - 54.2]])],
  ['houtaluminium', 'triple glas', 'HR++', 'passief']);
});
const rail = (id, dutch, english, b, h, regions, words) => drawn(dutch, english, id, { b, d: h }, regions, ['schuifpui', 'schuifdeur', ...words]);
const rails = [
  ...[1, 2, 3, 4].map((n) => { const w = 36; const b = n * w + 4; const c = [[0, 0], [b, 0], [b, 5], ...range(n).reverse().flatMap((i) => { const m = 2 + w * (i + 0.5); return [[m + 4, 5], [m + 4, 12, 3], [m - 4, 12, 3], [m - 4, 5]]; }), [0, 5]]; return rail(`onder-${n}`, `Onderrail ${n}-sporig`, `Bottom rail, ${n} track${n > 1 ? 's' : ''}`, b, 12, [part(ALU, c)], ['looprail', 'vloerrail']); }),
  ...[1, 2, 3, 4].map((n) => { const w = 36; const b = n * w + 4; return rail(`boven-${n}`, `Bovenrail ${n}-sporig`, `Top guide, ${n} track${n > 1 ? 's' : ''}`, b, 30, [part(ALU, [[0, 0], [2.5, 0], ...range(n).flatMap((i) => [[2.5 + i * w, 27.5], [w * (i + 1) + 0.5, 27.5], [w * (i + 1) + 0.5, 0], [w * (i + 1) + (i + 1 < n ? 2.5 : 3.5), 0]]), [b, 0], [b, 30], [0, 30]].filter((p, i, l) => !i || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]))], ['geleiderail', 'U-profiel']); }),
  ...[[33, 28], [40, 36], [60, 60]].map(([b, h]) => { const t = b > 50 ? 3 : 2; const s = b * 0.16; return rail(`c-${b}x${h}`, `Hangrail ${b} x ${h}`, `Hanging rail ${b} x ${h}`, b, h, [part(b > 50 ? 'staal-thermisch-verzinkt' : ALU, [[0, 0], [b / 2 - s, 0], [b / 2 - s, 5], [b / 2 - s - t, 5], [b / 2 - s - t, t], [t, t], [t, h - t], [b - t, h - t], [b - t, t], [b / 2 + s + t, t], [b / 2 + s + t, 5], [b / 2 + s, 5], [b / 2 + s, 0], [b, 0], [b, h], [0, h]])], ['C-rail', 'loopwerk', 'bovenrail']); }),
  rail('inbouw', 'Verdiepte onderrail', 'Recessed bottom rail', 60, 40, [part(ALU, [[0, 0], [60, 0], [60, 40], [40, 40], [40, 37], [57, 37], [57, 3], [33, 3], [33, 30, 3], [27, 30, 3], [27, 3], [3, 3], [3, 37], [20, 37], [20, 40], [0, 40]])], ['drempelloos', 'vloerrail']),
];
const seal = (id, dutch, english, b, d, regions, words = []) => drawn(dutch, english, id, { b, d }, regions, ['tochtstrip', 'kierdichting', 'afdichting', ...words]);
const circle = (x, y, r, n = 14) => range(n).map((i) => (i * 2 * Math.PI) / n).map((a) => [x + r * Math.cos(a), y + r * Math.sin(a)]);
const seals = [
  ...[3, 4, 5, 6, 8].map((s) => seal(`lip-${s}`, `Lipprofiel, kier ${s} mm`, `Lip seal, gap ${s} mm`, 10, 8 + s, [part(RUBBER, [[-1.5, -6], [1.5, -6], [1.5, -4.5], [2.6, -3], [1.5, -1.5], [1.5, 0], [5, 0], [5, 2], [1, 2], [6, 2 + s, 0.6], [4.6, 2.8 + s, 0.6], [-3, 2], [-5, 2], [-5, 0], [-1.5, 0], [-1.5, -1.5], [-2.6, -3], [-1.5, -4.5]])], ['welprofiel', 'raamrubber'])),
  ...[6, 8, 10, 12].map((s) => seal(`buis-${s}`, `Buisprofiel ${s} mm`, `Tube seal ${s} mm`, s + 6, s, [part(RUBBER, [[0, 0], [s + 6, 0], [s + 6, 1.5], ...circle(s / 2, s / 2, s / 2, 20).slice(18), ...circle(s / 2, s / 2, s / 2, 20).slice(1, 14)].filter(([, y], i) => i < 3 || y > 1.6).concat([[0, 1.5]]), circle(s / 2, s / 2, s / 2 - 1.2, 16))], ['D-profiel', 'hol rubber'])),
  ...[5, 7, 9, 12].map((s) => seal(`borstel-${s}`, `Borstelprofiel ${s} mm`, `Brush seal ${s} mm`, 7, s, [part(ALU, [[-3.5, 0], [3.5, 0], [3.5, 1.5], [-3.5, 1.5]]), ...range(5).map((i) => part('kunststof-nylon', [[-2.4 + i, 1.5], [-1.6 + i, 1.5], [-1.5 + i, s], [-2.5 + i, s]]))], ['borstel', 'schuifraam'])),
  ...[[14, 28], [15, 30], [16, 38]].map(([b, h]) => seal(`valdorpel-${b}x${h}`, `Valdorpel ${b} x ${h}`, `Drop seal ${b} x ${h}`, b, h, [part(ALU, [[0, 0], [1.5, 0], [1.5, h - 1.5], [b - 1.5, h - 1.5], [b - 1.5, 0], [b, 0], [b, h], [0, h]]), part(ALU, [[3, 2], [b - 3, 2], [b - 3, 0.6 * h], [3, 0.6 * h]], [[4.5, 3.5], [b - 4.5, 3.5], [b - 4.5, 0.6 * h - 1.5], [4.5, 0.6 * h - 1.5]]), part('rubber', [[3, 2], [3, -4], [b / 2 - 2, -7, 2], [b / 2 + 2, -7, 2], [b - 3, -4], [b - 3, 2]])], ['zelfdalende valdorpel', 'geluidwerend', 'drempelloos'])),
  ...[[4, 9], [5, 12]].map(([t, b]) => seal(`strip-${b}x${t}`, `Schuimstrip ${b} x ${t}`, `Foam strip ${b} x ${t}`, b, t, [part(RUBBER, [[0, 0], [b, 0], [b, t, 1], [0, t, 1]])], ['zelfklevend', 'tochtband'])),
];
const bars = [[22, 40], [25, 54], [28, 54], [32, 54], [35, 56], [40, 67]].flatMap(([b, d]) => [
  drawn(`Glasroede ${b} x ${d}`, `Glazing bar ${b} x ${d}`, `${b}x${d}`, { b, d }, [part(MERANTI, [[-b / 2 + 7, 0, 1], [b / 2 - 7, 0, 1], [b / 2, 14], [b / 2 - 10, 14], [b / 2 - 10, d, 1], [-b / 2 + 10, d, 1], [-b / 2 + 10, 14], [-b / 2, 14]])], ['roede', 'kruisroede', 'raamroede']),
  drawn(`Plakroede ${b} op glas`, `Stuck-on bar ${b} on glass`, `${b}-plak`, { b, d: 60 }, [part(MERANTI, [[-b / 2, 18], [b / 2, 18], [b / 2 - 6, 0, 1], [-b / 2 + 6, 0, 1]]), part(MERANTI, [[-b / 2, 46], [b / 2, 46], [b / 2 - 6, 62, 1], [-b / 2 + 6, 62, 1]].reverse()), part(GLASS, [[-60, 20], [60, 20], [60, 24], [-60, 24]]), part(GLASS, [[-60, 40], [60, 40], [60, 44], [-60, 44]]), part(ALU, [[-b / 2 + 3, 24], [b / 2 - 3, 24], [b / 2 - 3, 40], [-b / 2 + 3, 40]])], ['roede', 'wiener sprosse', 'plakroede']),
]);

const ROUND = 'De maten zijn de gangbare houtmaten; de afrondingen, groeven en sponningen zijn een eigen uitwerking.';
const OWNSHAPE = 'De maten en de vorm zijn een eigen voorbeeld; het profiel van een echt product wijkt af.';
const MOULDED = { note: ROUND, sources: [FRAMES, SIZES] };
const PROFILES = [
  section('profiel-kozijnstijl', ['Kozijnstijl hout', 'Timber jamb'], ['Houten zijstijl van een kozijn, met een sponning voor glas of voor een draaiend deel.', 'Timber jamb of a frame, with a rebate for glass or for an opening light.'], MERANTI, jambs, MOULDED),
  section('profiel-bovendorpel', ['Bovendorpel hout', 'Timber head'], ['Houten bovendorpel van een kozijn, met een waterhol aan de voorkant.', 'Timber head of a frame, with a drip groove at the front.'], MERANTI, heads, MOULDED),
  section('profiel-onderdorpel', ['Onderdorpel hout', 'Timber sill'], ['Houten onderdorpel die naar buiten afwatert, met een waterhol aan de onderkant.', 'Timber sill that slopes outwards, with a drip groove at its underside.'], MERANTI, sills, MOULDED),
  section('profiel-onderdorpel-kunststeen', ['Onderdorpel kunststeen', 'Cast stone sill'], ['Onderdorpel van kunststeen met holle kamers, onder een houten deur of kozijn.', 'Sill of cast stone with hollow chambers, below a timber door or frame.'], 'natuursteen-hardsteen', stone, { note: 'De maten van de dorpel zijn een eigen voorbeeld; de kamers erin zijn aangenomen.' }),
  section('profiel-onderdorpel-aluminium', ['Onderdorpel aluminium', 'Aluminium threshold'], ['Lage aluminium deurdorpel met een thermische onderbreking.', 'Low aluminium door threshold with a thermal break.'], ALU, metal, { note: OWNSHAPE, sources: [{ name: 'OpenAEC', consulted: '2026-12-26', use: 'Eigen maten als voorbeeld' }] }),
  section('profiel-tussenstijl', ['Tussenstijl hout', 'Timber mullion'], ['Houten stijl tussen twee vakken, met aan beide kanten een sponning.', 'Timber mullion between two bays, with a rebate at both sides.'], MERANTI, mullions, MOULDED),
  section('profiel-tussendorpel', ['Tussendorpel hout', 'Timber transom'], ['Houten dorpel tussen een onder- en bovenraam, afwaterend en met een waterhol.', 'Timber transom between a lower and an upper light, sloping and with a drip groove.'], MERANTI, transoms, MOULDED),
  section('profiel-raamstijl', ['Raamhout, stijl en bovenregel', 'Sash timber, stile and top rail'], ['Hout voor een draaiend raam, stomp of met een opdek over het kozijn.', 'Timber for an opening light, square or lapping over the frame.'], MERANTI, stiles, MOULDED),
  section('profiel-raamonderregel', ['Raamhout, onderregel', 'Sash timber, bottom rail'], ['Onderregel van een houten raam met een afgeschuinde voorkant en een waterhol.', 'Bottom rail of a timber sash with a sloping front and a drip groove.'], MERANTI, bottoms, MOULDED),
  section('profiel-deurhout', ['Deurhout, stijl en regel', 'Door timber, stile and rail'], ['Hout voor een paneeldeur, met een groef voor paneel of glas.', 'Timber for a panelled door, with a groove for a panel or glass.'], MERANTI, doorwood, { ...MOULDED, sfb: '31.3' }),
  section('neuslat-beglazing', ['Neuslat onder glas', 'Sill bead below glass'], ['Lat onder het glas aan de buitenkant, die over de dorpel heen afwatert.', 'Bead below the glass at the outside, that sheds water over the sill.'], MERANTI, nose, { note: OWNSHAPE }),
  section('weldorpel', ['Weldorpel', 'Weather board'], ['Schuine dorpel onderaan een buitendeur, die regen van de drempel weghoudt.', 'Sloping board at the foot of an external door, that keeps rain off the threshold.'], MERANTI, weather, { note: OWNSHAPE, sfb: '31.3' }),
  section('aanslaglat', ['Aanslaglat', 'Door stop strip'], ['Lat op een kozijn waar de deur of het raam tegenaan sluit.', 'Strip on a frame that the door or window closes against.'], PINE, stops, { note: OWNSHAPE }),
  section('kaderlat', ['Kaderlat', 'Panel moulding'], ['Geprofileerde lat rond een paneel of ruit in een deur.', 'Moulded strip round a panel or pane in a door.'], MERANTI, panelwood, { note: OWNSHAPE, sfb: '32.3' }),
  section('koplat-kozijn', ['Koplat langs kozijn', 'Flat architrave along a frame'], ['Vlakke lat over de naad tussen kozijn en wand.', 'Flat strip over the joint between frame and wall.'], PINE, covers, { note: OWNSHAPE, sfb: '32.3' }),
  section('binnenbetimmering', ['Binnenbetimmering kozijn', 'Reveal lining'], ['Plaat langs de dagkant met een veer in het kozijn en een koplat op de wand.', 'Board along the reveal with a tongue in the frame and an architrave on the wall.'], 'hout-plaatmateriaal-multiplex', lining, { note: OWNSHAPE }),
  section('profiel-staal-slank', ['Slank stalen raamprofiel', 'Slim steel window section'], ['Stalen profielen voor ramen en binnenpuien met smalle aanzichten.', 'Steel sections for windows and screens with narrow sight lines.'], STEEL, steel, { note: OWNSHAPE }),
  section('profiel-hout-aluminium-raam', ['Hout-aluminium kozijn met raam', 'Timber-aluminium frame with sash'], ['Doorsnede van een houten kozijn en draairaam met aluminium buitenschalen en glas.', 'Section of a timber frame and opening light with aluminium cladding and glass.'], MERANTI, clad, MOULDED),
  section('schuifrail', ['Schuifrail', 'Sliding rail'], ['Onder- en bovenrails voor schuivende ramen, puien en deuren.', 'Bottom and top rails for sliding windows, screens and doors.'], ALU, rails, { note: OWNSHAPE, category: 'parts' }),
  section('tochtprofiel', ['Tochtprofiel', 'Draught seal'], ['Rubber, borstel of valdorpel die de kier rond een raam of deur dicht.', 'Rubber, brush or drop seal that closes the gap round a window or door.'], RUBBER, seals, { note: OWNSHAPE, category: 'parts', ifc: 'IfcDiscreteAccessory' }),
  section('glasroede-profiel', ['Glasroede', 'Glazing bar'], ['Roede tussen twee ruiten, of als plakroede op het glas.', 'Bar between two panes, or stuck onto the glass.'], MERANTI, bars, { note: OWNSHAPE }),
];

// --- A kit for frames ------------------------------------------------------------------------------------
// Members are struts, so that the drawing shows the front with a horizontal section under it. What
// turns open stands in a pose of its own, on the line of its hinges.
const PAINT = { glass: GLASS, steel: RVS, dark: STEEL, rubber: RUBBER, spacer: ALU, stone: 'natuursteen-hardsteen', wood: 'hout-eiken', white: 'hout-plaatmateriaal-mdf', panel: 'hout-plaatmateriaal-multiplex', zinc: 'staal-thermisch-verzinkt', brass: 'metaal-messing', plaster: 'generiek', net: ALU };
const COLOUR = { steel: [0.78, 0.8, 0.82, 0.8], dark: [0.1, 0.1, 0.11, 0.55], rubber: [0.06, 0.06, 0.065, 0.15], spacer: [0.55, 0.57, 0.6, 0.6], stone: [0.3, 0.31, 0.33, 0.3], white: [0.93, 0.93, 0.92, 0.55], wood: [0.66, 0.49, 0.3, 0.4], zinc: [0.68, 0.7, 0.71, 0.55], brass: [0.78, 0.6, 0.27, 0.7], plaster: [0.88, 0.87, 0.84, 0.1], net: [0.4, 0.42, 0.44, 0.5] };
const wrap = (v) => { const s = String(v); return /[-+<>=]/.test(s.slice(1)) || s[0] === '-' ? `(${s})` : s; };
const sum = (...v) => v.filter((x) => String(x) !== '0').map(wrap).join(' + ') || '0';
const less = (a, ...v) => [wrap(a), ...v.filter((x) => String(x) !== '0').map(wrap)].join(' - ');
const neg = (a) => `0 - ${wrap(a)}`;
const half = (a) => `${wrap(a)} / 2`;
const loops = (l) => [l.map(([x, y]) => ({ x: String(x), y: String(y) }))];

class Kit {
  constructor() { this.nodes = []; this.constraints = []; this.colours = {}; this.used = {}; this.guards = []; this.places = []; this.leaf = new Set(); this.frame = new Set(); }
  add(base, type, { loop: l, ...values }, texts, paint, counted) {
    this.used[base] = (this.used[base] ?? 0) + 1;
    const id = `${base}-${this.used[base]}`;
    const material = PAINT[paint] ? { name: 'material', text: PAINT[paint] } : { name: 'material', expression: paint };
    this.nodes.push({ id, type: `${type}@1`, inputs: [...(l ? [{ name: 'section', loops: loops(l) }] : []), ...Object.entries(values).map(([name, v]) => ({ name, expression: String(v) })), ...Object.entries(texts).map(([name, text]) => ({ name, text })), material, ...(this.places.length ? [{ name: 'pose', from: `${this.places.at(-1)}.pose` }] : [])] });
    if (paint === 'blad') this.leaf.add(counted ? id : base);
    if (paint === 'material') this.frame.add(counted ? id : base);
    if (COLOUR[paint]) this.colours[counted ? id : base] = COLOUR[paint];
    this.hide(id);
  }
  hide(id) { if (this.guards.length) this.constraints.push({ id: `toon-${id}`, kind: 'visible', node: id, when: this.guards.slice(0, -1).reduceRight((all, g) => `if(${g}, ${all}, false)`, this.guards.at(-1)) }); }
  when(condition, build) { this.guards.push(condition); build(); this.guards.pop(); }
  /** Parts in a pose of their own. */
  pose(values, build) {
    this.used.stand = (this.used.stand ?? 0) + 1;
    const id = `stand-${this.used.stand}`;
    this.nodes.push({ id, type: 'pose@1', inputs: [...Object.entries(values).map(([name, v]) => ({ name, expression: String(v) })), ...(this.places.length ? [{ name: 'pose', from: `${this.places.at(-1)}.pose` }] : [])] });
    this.places.push(id); build(); this.places.pop();
  }
  strut(base, axis, l, v, paint) { const counted = v.count !== undefined || v.runs !== undefined; this.add(base, 'strut', { loop: l, side: 1, ...v }, { axis }, paint, counted); }
  box(base, [x0, x1], [y0, y1], [z0, z1], paint) { this.add(base, 'box', { x0, x1, y0, y1, z0, z1 }, {}, paint); }
  pane(base, o, [x0, x1], [y0, y1], [z0, z1], sight = 0, paint = 'glass') {
    // Only glass may be drawn as glass, so a single panel is a plain box.
    if (paint !== 'glass' && !o.n) { this.box(base, [x0, x1], [y0, y1], [z0, z1], paint); return; }
    this.add(base, 'panes', { x0, x1, y0, y1, z0, z1, columns: o.n ?? 1, stepX: o.s ?? 0, rows: 1, stepZ: 0, sight }, {}, paint, true); }
  /** Round about the y axis: corners as y and radius. */
  knob(base, l, [x, z], paint) { this.add(base, 'turn', { loop: l, dx: x, dy: 0, dz: z }, { axis: 'y' }, paint); }
  nodesOf(list) { for (const n of list.flat(9)) { this.nodes.push(this.places.length && !/^(outline|pose)/.test(n.type) ? { ...n, inputs: [...n.inputs, { name: 'pose', from: `${this.places.at(-1)}.pose` }] } : n); this.hide(n.id); } }
  /**
   * Four members round a rectangle w x h whose middle and foot are o.x and o.z, `inset` within it.
   * `mitre` is yes, no or the name of a flag; without a mitre the stiles run through and the rails, that
   * start q further, stand between them.
   */
  ring(base, o, w, h, inset, l, paint, { mitre = 'v', q = 'q', below = true, low = l, rest = 0 } = {}) {
    const out = l.map(([u, v]) => [u, sum(o.y ?? 0, v)]);
    const [x0, x1] = [sum(less(o.x, half(w)), inset), less(sum(o.x, half(w)), inset)];
    const [z0, z1] = [sum(o.z, inset, rest), less(sum(o.z, h), inset)];
    const [m, r] = mitre === true ? [1, 0] : mitre === false ? [0, q] : [`if(${mitre}, 1, 0)`, `if(${mitre}, 0, ${q})`];
    const minus = mitre === true ? -1 : mitre === false ? 0 : `if(${mitre}, -1, 0)`;
    const [up, along] = o.n ? [{ count: o.n, step: o.s }, { runs: o.n, runStep: o.s }] : [{}, {}];
    this.strut(base, 'z', out, { at: x0, from: z0, to: z1, mitreFrom: below ? m : 0, mitreTo: minus, ...up }, paint);
    this.strut(base, 'z', out, { side: -1, at: x1, from: z0, to: z1, mitreFrom: below ? m : 0, mitreTo: minus, ...up }, paint);
    this.strut(base, 'x', out, { side: -1, at: z1, from: sum(x0, r), to: less(x1, r), mitreFrom: m, mitreTo: minus, ...along }, paint);
    if (below) this.strut(base, 'x', low.map(([u, v]) => [u, sum(o.y ?? 0, v)]), { at: z0, from: sum(x0, r), to: less(x1, r), mitreFrom: m, mitreTo: minus, ...along }, paint);
  }
}
/** A round section for a strut, middle at (u, v). */
const roundAt = (u, v, r, n = 10) => range(n).map((i) => (i * 2 * Math.PI) / n).map((a) => [sum(u, (r * Math.cos(a)).toFixed(2)), sum(v, (r * Math.sin(a)).toFixed(2))]);

const LIP = '(if(v, 16, 0))';
const DEEP = 57;
/** Inner or outer rebate of the frame, p wide and d deep; `slope` for the sill. */
const rim = (out, slope = '0') => (out
  ? [[0, 0], [`p - r${slope === '0' ? '' : ` - ${slope}`}`, 0], ['p - r', DEEP], ['p', DEEP], ['p', 'd'], [0, 'd']]
  : [[0, 0], [`p${slope === '0' ? '' : ` - ${slope}`}`, 0], ['p', `d - ${DEEP}`], ['p - r', `d - ${DEEP}`], ['p - r', 'd'], [0, 'd']]);
const SLOPE = '(if(v, 0, 9))';
/** The outer frame b x h: head and sill run through, or all corners mitred. */
function frame(K, { out = false, foot = 'raam', b = 'b', h = 'h', name = 'kozijn', x = '0', paint = 'material' } = {}) {
  const [x0, x1] = [less(x, half(b)), sum(x, half(b))];
  const l = rim(out);
  const start = foot === 'raam' ? `if(v, 0, p${out ? ' - r' : ''} - ${SLOPE})` : foot === 'deur' ? `if(v, 20, 70)` : '0';
  const m = foot === 'raam' ? 'if(v, 1, 0)' : 0;
  const top = `if(v, ${h}, ${h} - p${out ? ' + r' : ''})`;
  for (const [side, at] of [[1, x0], [-1, x1]]) K.strut(name, 'z', l, { side, at, from: start, to: top, mitreFrom: m, mitreTo: 'if(v, -1, 0)' }, paint);
  K.strut(name, 'x', l, { side: -1, at: h, from: x0, to: x1, mitreFrom: 'if(v, 1, 0)', mitreTo: 'if(v, -1, 0)' }, paint);
  if (foot === 'raam') K.strut(name, 'x', rim(out, SLOPE), { at: 0, from: x0, to: x1, mitreFrom: 'if(v, 1, 0)', mitreTo: 'if(v, -1, 0)' }, paint);
  // Where a jamb meets a dorpel its head follows the rebate: that small piece is a part of its own.
  if (!out) K.when('if(v, false, true)', () => K.strut(name, 'z', [[0, `d - ${DEEP}`], ['p - r', `d - ${DEEP}`], ['p - r', 'd'], [0, 'd']], { at: x0, from: `${h} - p`, to: `${h} - p + r`, count: 2, step: less(b, 'p - r') }, paint));
  if (!out && foot === 'raam') K.when('if(v, false, true)', () => K.strut(name, 'z', [[0, `d - ${DEEP}`], ['p - r', `d - ${DEEP}`], ['p - r', 'd'], [0, 'd']], { at: x0, from: 'p - r', to: 'p - 9', count: 2, step: less(b, 'p - r') }, paint));
  if (foot === 'deur') {
    K.strut('onderdorpel', 'x', out ? [[0, 0], [12, 0], [18, DEEP], [20, DEEP], [20, 'd'], [0, 'd']] : [[0, 0], [12, 0], [18, `d - ${DEEP + 12}`], [20, `d - ${DEEP}`], [20, 'd'], [0, 'd']], { at: 0, from: x0, to: x1 }, 'stone');
    K.when('if(v, false, true)', () => { for (const [side, at] of [[1, x0], [-1, x1]]) K.strut('neut', 'z', l, { side, at, from: 20, to: 70 }, 'stone'); });
  }
}
/** A mullion on the grid line `at`, or a number of them, between the dorpels. */
function mullion(K, at, { out = false, from = 'p', to = 'h - p', n, s, name = 'tussenstijl', w = 'pm', ends = true } = {}) {
  const [y0, y1] = out ? [`d - ${DEEP} + ${DEEP - 1}`, 0] : [0, 0];
  const [a, c] = [half(w), `${wrap(w)} / 2 - r`];
  const l = out ? [[neg(c), 0], [c, 0], [c, DEEP], [a, DEEP], [a, 'd'], [neg(a), 'd'], [neg(a), DEEP], [neg(c), DEEP]] : [[neg(a), 0], [a, 0], [a, `d - ${DEEP}`], [c, `d - ${DEEP}`], [c, 'd'], [neg(c), 'd'], [neg(c), `d - ${DEEP}`], [neg(a), `d - ${DEEP}`]];
  const more = n ? { count: n, step: s } : {};
  K.strut(name, 'z', l, { at, from: out ? less(from, `r + ${SLOPE}`) : less(from, SLOPE), to: out ? sum(to, 'r') : to, ...more }, 'material');
  if (!out && ends) K.strut(name, 'z', [[neg(c), `d - ${DEEP}`], [c, `d - ${DEEP}`], [c, 'd'], [neg(c), 'd']], { at, from: to, to: sum(to, 'r'), ...more }, 'material');
  if (!out && ends) K.when('v', () => K.strut(name, 'z', [[neg(c), `d - ${DEEP}`], [c, `d - ${DEEP}`], [c, 'd'], [neg(c), 'd']], { at, from: less(from, 'r'), to: from, ...more }, 'material'));
}
/** A transom whose grid line lies at height `at`, from x0 to x1. */
function transom(K, at, x0, x1, { out = false, name = 'tussendorpel', w = 'pm', n, s } = {}) {
  const [a, c] = [half(w), `${wrap(w)} / 2 - r`];
  const l = out ? [[neg(c), 0], [`${c} - ${SLOPE}`, 0], [c, DEEP], [a, DEEP], [a, 'd'], [neg(a), 'd'], [neg(a), DEEP], [neg(c), DEEP]] : [[neg(a), 0], [`${a} - ${SLOPE}`, 0], [a, `d - ${DEEP}`], [c, `d - ${DEEP}`], [c, 'd'], [neg(c), 'd'], [neg(c), `d - ${DEEP}`], [neg(a), `d - ${DEEP}`]];
  const more = n ? { runs: n, runStep: s } : {};
  K.strut(name, 'x', l, { at, from: x0, to: x1, ...more }, 'material');
  const pen = out ? [[neg(a), DEEP], [a, DEEP], [a, 'd'], [neg(a), 'd']] : [[neg(c), `d - ${DEEP}`], [c, `d - ${DEEP}`], [c, 'd'], [neg(c), 'd']];
  if (!out) for (const [f, t] of [[less(x0, 'r'), x0], [x1, sum(x1, 'r')]]) K.strut(name, 'x', pen, { at, from: f, to: t, ...more }, 'material');
}
/** Glass in a rebate: lip edge w x h at o, its face at depth y, held by beads up to depth `back`. */
function glazing(K, o, w, h, y, back, { spacer = true, bead = 'material', plain = false, name = 'glaslat' } = {}) {
  const at = sum(o.y ?? 0, y);
  const side = (e) => [less(o.x, half(w), e), sum(o.x, half(w), e)];
  const up = (e) => [less(o.z, e), sum(o.z, h, e)];
  const pane = (y0, e = 4) => K.pane('ruit', o, side('r - 4'), [y0, sum(y0, e)], up('r - 4'), 'r - 4');
  pane(sum(at, 4));
  if (!plain) {
    pane(sum(at, 'g'));
    K.when('g >= 36', () => pane(sum(at, 'g / 2 + 2')));
    if (spacer) K.ring('afstandhouder', { ...o, y: at }, w, h, '4 - r', [[2, 8], ['r - 6', 8], ['r - 6', 'g'], [2, 'g']], 'spacer', { mitre: true });
  }
  if (spacer) K.ring('beglazingsrubber', { ...o, y: at }, w, h, neg('r'), [['r - 6', 0], ['r - 1', 0], ['r - 1', 4], ['r - 6', 4]], 'rubber', { mitre: true });
  const b0 = plain ? less(sum(y, 9), 0) : sum(y, 'g + 4');
  K.ring(name, o, w, h, neg('r'), [[0, b0], ['r', b0], ['r', less(back, 5)], ['r - 5', back], [0, back]], bead, { mitre: true });
}
/** Where a sash lies: its front and back, for one at the inside or at the outside. */
const depths = (out) => (out ? [`${DEEP - 3} - t`, `${DEEP - 3}`] : [`d - ${DEEP - 3}`, `d - ${DEEP - 3} + t`]);
/** A sash w x h with its glass. `qb` is another height for its bottom rail, which then stands between the stiles. */
function sash(K, o, w, h, { out = false, qb, name = 'vleugel', y = depths(out), spacer = true, glass = true, lip = LIP, q = 'q', plain = false, cross } = {}) {
  const [y0, y1] = y;
  const lap = lip === '0' ? null : lip;
  const g0 = `${y0} + 14`;
  const l = (f, foot) => {
    if (out) return lap && !foot ? [[neg(lap), y0], [f, y0], [f, g0], [`${f} - r`, g0], [`${f} - r`, y1], [0, y1], [0, `if(v, 0 - 2, ${y0})`], [neg(lap), `if(v, 0 - 2, ${y0})`]] : [[0, y0], [f, y0], [f, g0], [`${f} - r`, g0], [`${f} - r`, y1], [0, y1]];
    return lap && !foot ? [[0, y0], [f, y0], [f, g0], [`${f} - r`, g0], [`${f} - r`, y1], [neg(lap), y1], [neg(lap), `if(v, d + 2, ${y1})`], [0, `if(v, d + 2, ${y1})`]] : [[0, y0], [f, y0], [f, g0], [`${f} - r`, g0], [`${f} - r`, y1], [0, y1]];
  };
  const below = !qb;
  K.ring(name, o, w, h, 0, l(q), 'material', { below, q });
  const pen = (f) => [[0, g0], [`${f} - r`, g0], [`${f} - r`, y1], [0, y1]].map(([u, v]) => [u, sum(o.y ?? 0, v)]);
  const more = o.n ? { runs: o.n, runStep: o.s } : {};
  const [xl, xr] = [less(o.x, half(w)), sum(o.x, half(w))];
  const fill = (z, f, side) => { for (const [a, b] of [[sum(xl, q, '-r'), sum(xl, q)], [less(xr, q), sum(less(xr, q), 'r')]]) K.strut(name, 'x', pen(f), { side, at: z, from: a, to: b, ...more }, 'material'); };
  K.when('if(v, false, true)', () => { fill(sum(o.z, h), q, -1); if (below) fill(o.z, q, 1); });
  if (qb) { K.strut(name, 'x', l(qb, true).map(([u, v]) => [u, sum(o.y ?? 0, v)]), { at: o.z, from: sum(xl, q), to: less(xr, q), ...more }, 'material'); fill(o.z, qb, 1); }
  const foot = qb ?? q;
  const day = { ...o, z: sum(o.z, foot) };
  const [gw, gh] = [`${wrap(w)} - 2 * ${q}`, less(h, foot, q)];
  if (cross) cross(day, gw, gh, g0, y1);
  if (glass) glazing(K, day, gw, gh, g0, y1, { spacer, plain });
}
/** A handle at the inside of a window: `at` its place on the sash, straight down when shut. */
function windowHandle(K, [x, z], back, { up = false } = {}) {
  K.box('raamkruk', [`${x} - 14`, `${x} + 14`], [back, sum(back, 9)], [`${z} - 35`, `${z} + 35`], 'steel');
  K.knob('krukhals', [[back, 0], [back, 9], [sum(back, 52), 9], [sum(back, 52), 0]], [x, z], 'steel');
  K.strut('greep', 'z', roundAt(0, sum(back, 44), 9), { at: x, from: up ? `${z} - 9` : `${z} - 125`, to: up ? `${z} + 125` : `${z} + 9` }, 'steel');
}
/** Hinges as round knuckles at the edge x, on the depth y; two, or the number `n`. */
const hinges = (K, x, y, z0, z1, { l = 90, r = 8, n = 2 } = {}) => K.strut('scharnier', 'z', roundAt(0, y, r), { at: x, from: z0, to: `${z0} + ${l}`, runs: n, runStep: `(${wrap(z1)} - ${wrap(z0)} - ${l}) / (${n} - 1)` }, 'steel');
/** Lever handles at both faces of a door, with a rose or a long plate and a cylinder; `way` is 1 when the lever points to +x. */
function doorHandle(K, [x, z], y0, y1, way, { plate = false, cylinder = true, knobOut = false } = {}) {
  for (const [face, s] of [[y0, -1], [y1, 1]]) {
    const y = (v) => (s < 0 ? less(face, v) : sum(face, v));
    const span = (a, b) => (s < 0 ? [y(b), y(a)] : [y(a), y(b)]);
    if (plate) K.box('deurschild', [`${x} - 21`, `${x} + 21`], span(0, 8), [`${z} - 165`, `${z} + 85`], 'steel');
    else K.knob('rozet', [[span(0, 9)[0], 0], [span(0, 9)[0], 26], [span(0, 9)[1], 26], [span(0, 9)[1], 0]], [x, z], 'steel');
    K.knob('krukhals', [[span(0, 58)[0], 0], [span(0, 58)[0], 9], [span(0, 58)[1], 9], [span(0, 58)[1], 0]], [x, z], 'steel');
    if (knobOut && s < 0) K.knob('deurknop', [[y(62), 0], [y(62), 22], [y(55), 32], [y(40), 32], [y(32), 14], [y(32), 0]], [x, z], 'steel');
    else K.strut('deurkruk', 'x', roundAt(z, y(50), 9.5), { at: 0, from: `${x} - if(${way} > 0, 9, 130)`, to: `${x} + if(${way} > 0, 130, 9)` }, 'steel');
    if (cylinder) { if (!plate) K.knob('cilinderrozet', [[span(0, 8)[0], 0], [span(0, 8)[0], 26], [span(0, 8)[1], 26], [span(0, 8)[1], 0]], [x, `${z} - 72`], 'steel'); K.box('cilinder', [`${x} - 5`, `${x} + 5`], span(8, 13), [`${z} - 88`, `${z} - 62`], 'brass'); }
  }
}
/**
 * A leaf w wide that turns round an upright line at one of its edges. `build` gets the place of its
 * middle, `hand` tells whether the hinges are at the right, `turn` is +1 for a leaf that goes to +y.
 */
function turning(K, { x, z, w, pivot, hand = 'rechts', into = 1, angle = 'open' }, build) {
  const s = `if(${hand}, -1, 1)`;
  K.pose({ dx: `${wrap(x)} - ${s} * ${half(w)}`, dy: pivot, swing: `${into} * ${s} * ${angle}` }, () => build({ x: `${s} * ${half(w)}`, y: neg(pivot), z }));
}
/** A leaf that tips round a level line: `z` its foot, `axis` the height of the line, `sign` -1 when the top goes to +y. */
function tipping(K, { x, z, axis, pivot, sign, angle = 'open' }, build) {
  // On the hinge line x lies across the leaf, so that the leaf turns round y; then back again.
  K.pose({ swing: 90, dx: x, dy: pivot, dz: axis }, () => K.pose({ lean: `${sign} * ${angle}` }, () => K.pose({ swing: -90 }, () => build({ x: '0', y: neg(pivot), z: less(z, axis) }))));
}

// --- Materials of a frame ----------------------------------------------------------------------------------
const FIX = (name, symbol, a, b) => size(name, symbol, a, b);
const madeOf = { name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: [MERANTI, PVC, ALU], ifc: 'Material', names: T('Materiaal', 'Material') };
const RECIPE = [madeOf, flag('v', 'Hoeken in verstek', 'Mitred corners'), FIX('p', 'p', 'Breedte kozijnhout', 'Frame face width'), FIX('d', 'd', 'Diepte kozijn', 'Frame depth'), FIX('g', 'g', 'Dikte glas', 'Glass thickness'), length('r', 'r', 'Hoogte sponning', 'Rebate height')];
const LEAF = [FIX('q', 'q', 'Breedte vleugelhout', 'Sash face width'), FIX('t', 't', 'Dikte vleugel', 'Sash thickness')];
const PM = length('pm', 'p_m', 'Breedte tussenstijl', 'Mullion face width');
const R = { parameter: 'r', expression: 'if(v, 20, 17)' };
const MID = { parameter: 'pm', expression: 'p + 23' };
const SYSTEMS = {
  hout: ['hout', 'timber', { material: MERANTI, v: false, p: 67, d: 114, q: 67, t: 54, g: 24 }, ['houten kozijn', 'meranti']],
  'hout-triple': ['hout, drievoudig glas', 'timber, triple glazing', { material: MERANTI, v: false, p: 67, d: 139, q: 78, t: 78, g: 44 }, ['houten kozijn', 'triple glas']],
  kunststof: ['kunststof', 'plastic', { material: PVC, v: true, p: 70, d: 120, q: 78, t: 76, g: 24 }, ['kunststof kozijn', 'pvc']],
  aluminium: ['aluminium', 'aluminium', { material: ALU, v: true, p: 51, d: 77, q: 52, t: 70, g: 28 }, ['aluminium kozijn', 'alu']],
};
/** Types in timber, plastic and aluminium for each size [b, h, more, [Dutch, English] words]. */
const systems = ([dutch, english], rows, words = [], { of = ['hout', 'kunststof', 'aluminium'], keys, over = {} } = {}) => of.flatMap((s) => rows.map(([b, h, more = {}, [a, e] = []]) => {
  const [n, m, values, also] = SYSTEMS[s];
  const all = { ...values, ...(over[s] ?? {}), ...more };
  if (!keys?.includes('q')) { delete all.q; delete all.t; }
  return type(`${dutch}${a ? ` ${a}` : ''} ${b} x ${h}, ${n}`, `${english}${e ? ` ${e}` : ''} ${b} x ${h}, ${m}`, { b, h, ...all }, [`${b}x${h}`, ...also, ...words], slug(`${b}x${h}${a ? `-${a}` : ''}-${s}`));
}));
const WIDE = (v, a, z) => wide('b', 'b', 'Breedte', 'Width', v, a, z);
const HIGH = (v, a, z) => wide('h', 'h', 'Hoogte', 'Height', v, a, z);
const ANGLE = (max = 90, v = 0) => slope('open', 'β', 'Openingshoek', 'Opening angle', v, 0, max);
const RIGHT = { ...yes('rechts', 'rechts', 'Scharnieren rechts', 'Hinges at the right'), default: { boolean: false } };
const no = (...a) => ({ ...yes(...a), default: { boolean: false } });
const HOW = 'De maten zijn gangbare voorbeelden; breedte en hoogte zijn vrij in te stellen.';
const SHAPED = 'De profielen zijn vereenvoudigd en horen bij geen leverancier.';
const complete = (id, name, text, ifc, parameters, build, types, { note = '', formulas = [], code = '31.2', material, lod = 350, category = 'windows', preview, constraints = [], dark = false } = {}) => {
  const K = new Kit();
  build(K);
  return { ...make(id, [FOLDER, category, code, ifc, material ?? MERANTI, lod], name, text, parameters, [], types.map((t) => (t.values.blad === 'hout-plaatmateriaal-mdf' ? { ...t, colours: Object.fromEntries([...K.leaf].map((part) => [part, COLOUR.white])) } : dark ? { ...t, colours: Object.fromEntries([...K.frame].map((part) => [part, COLOUR.dark])) } : t)), [HOW, SHAPED, note].filter(Boolean).join(' ')), nodes: K.nodes, colours: K.colours, constraints: [...constraints, ...K.constraints], formulas, preview: preview ?? (types.find((t) => /^(1000|1200)x/.test(t.id)) ?? types[Math.floor(types.length / 4)]).id };
};
const BW = [length('bw', 'b_w', 'Breedte vleugel', 'Sash width'), length('hw', 'h_w', 'Hoogte vleugel', 'Sash height')];
/** Sizes of the one sash that fills a frame. */
const ONE = [R, { parameter: 'bw', expression: 'b - 2 * p + 2 * (r - 4)' }, { parameter: 'hw', expression: 'h - 2 * p + 2 * (r - 4)' }];
const FOOT = 'p - r + 4';

const win = (id, name, text, parameters, build, types, more) => complete(id, name, text, 'IfcWindow', parameters, build, types, more);
/** One opening light in a frame. */
const light = (id, name, text, out, build, types, { more = [], ...rest } = {}) => win(id, name, text, [WIDE(900, 420, 3000), HIGH(1200, 420, 3000), ...more, ...RECIPE, ...LEAF, ...BW], build, types, { formulas: ONE, ...rest });
const lockSide = (o) => `${o.x} + if(rechts, -1, 1) * (bw / 2 - q / 2)`;
const hingeSide = (o, out = 0) => `${o.x} - if(rechts, -1, 1) * (bw / 2 + ${out})`;
const Q = { keys: ['q'] };
const SMALL = [[500, 700], [600, 900], [600, 1200], [700, 1000], [800, 1200], [900, 1200], [900, 1500], [1000, 1400], [1000, 1600]];
const STANDARD = [[600, 600], [600, 1200], [800, 1200], [900, 1500], [1000, 1500], [1200, 1200], [1200, 1500], [1500, 1500], [1800, 1500], [2100, 1500], [2400, 1500], [3000, 1500], [1000, 2400], [1200, 2400], [1800, 2400], [2400, 2400]];
const WINDOWS = [
  win('kozijn-vast-glas', ['Kozijn met vast glas', 'Frame with fixed glazing'], ['Kozijn met vast isolerend glas, verdeeld in een of meer vakken naast elkaar.', 'Frame with fixed insulating glass, divided into one or more bays side by side.'],
    [WIDE(1200, 400, 6000), HIGH(1500, 400, 3000), whole('n', 'n', 'Aantal vakken', 'Number of bays', 1, 1, 6), ...RECIPE, PM, length('bv', 'b_v', 'Breedte vak', 'Bay width')],
    (K) => { frame(K); mullion(K, '-b / 2 + p + bv + pm / 2', { n: 'n - 1', s: 'bv + pm' }); glazing(K, { x: '-b / 2 + p + bv / 2', z: 'p', n: 'n', s: 'bv + pm' }, 'bv', 'h - 2 * p', `d - ${DEEP}`, 'd'); },
    systems(['Vast kozijn', 'Fixed frame'], STANDARD.map(([b, h]) => [b, h, { n: b > 1500 ? (b > 2400 ? 3 : 2) : 1 }]), ['vast raam', 'puikozijn', 'raamkozijn'], { of: ['hout', 'kunststof', 'aluminium', 'hout-triple'] }),
    { formulas: [R, MID, { parameter: 'bv', expression: '(b - 2 * p - (n - 1) * pm) / n' }], code: '31.21' }),
  light('kozijn-draaikiep', ['Kozijn met draaikiepraam', 'Frame with tilt and turn window'], ['Raam dat naar binnen draait of kiept, met een kruk aan de binnenkant.', 'Window that turns or tilts inwards, with a handle at the inside.'], false,
    (K) => { frame(K); const leafOf = (o) => { sash(K, o, 'bw', 'hw'); const [, back] = depths(false); windowHandle(K, [lockSide(o), `${o.z} + hw / 2`], sum(o.y, back)); hinges(K, hingeSide(o, 6), sum(o.y, back, 2), `${o.z} + 60`, `${o.z} + hw - 40`, { l: 70 }); };
      K.when('if(kiep, false, true)', () => turning(K, { x: '0', z: FOOT, w: 'bw', pivot: depths(false)[1] }, leafOf)); K.when('kiep', () => tipping(K, { x: '0', z: FOOT, axis: FOOT, pivot: depths(false)[1], sign: -1, angle: 'min(open, 8)' }, leafOf)); },
    systems(['Draaikiepraam', 'Tilt and turn window'], SMALL, ['draai-kiepraam', 'draaivalraam', 'DK-raam'], { ...Q, of: ['hout', 'kunststof', 'aluminium', 'hout-triple'] }), { more: [ANGLE(), RIGHT, no('kiep', 'kiep', 'Gekiept in plaats van gedraaid', 'Tilted instead of turned')], note: 'Gekiept gaat het raam niet verder open dan 8 graden.' }),
  light('kozijn-draairaam-binnen', ['Kozijn met draairaam naar binnen', 'Frame with inward opening window'], ['Raam met scharnieren aan de zijkant, dat naar binnen opengaat.', 'Side-hung window that opens inwards.'], false,
    (K) => { frame(K); turning(K, { x: '0', z: FOOT, w: 'bw', pivot: depths(false)[1] }, (o) => { sash(K, o, 'bw', 'hw'); const back = sum(o.y, depths(false)[1]); windowHandle(K, [lockSide(o), `${o.z} + hw / 2`], back); hinges(K, hingeSide(o, 6), sum(back, 2), `${o.z} + 100`, `${o.z} + hw - 100`, { l: 89, n: 'if(hw > 1300, 3, 2)' }); }); },
    systems(['Draairaam naar binnen', 'Inward window'], SMALL, ['naar binnen draaiend', 'draaivenster'], Q), { more: [ANGLE(), RIGHT] }),
  light('kozijn-draairaam-buiten', ['Kozijn met draairaam naar buiten', 'Frame with outward opening window'], ['Raam met scharnieren aan de zijkant, dat naar buiten opengaat, met een raamboompje.', 'Side-hung window that opens outwards, with a casement fastener.'], true,
    (K) => { frame(K, { out: true }); turning(K, { x: '0', z: FOOT, w: 'bw', pivot: depths(true)[0], into: -1 }, (o) => { sash(K, o, 'bw', 'hw', { out: true }); const back = sum(o.y, depths(true)[1]); hinges(K, hingeSide(o, 6), sum(o.y, depths(true)[0], '-2'), `${o.z} + 100`, `${o.z} + hw - 100`, { l: 89, n: 'if(hw > 1300, 3, 2)' }); windowHandle(K, [`${o.x} + if(rechts, -1, 1) * (bw / 2 - q + 14)`, `${o.z} + hw / 2`], back); }); },
    systems(['Draairaam naar buiten', 'Outward window'], SMALL, ['naar buiten draaiend', 'openslaand raam'], Q), { more: [ANGLE(), RIGHT] }),
  light('kozijn-klepraam', ['Kozijn met uitzetraam', 'Frame with top-hung window'], ['Raam met scharnieren aan de bovenkant, dat aan de onderkant naar buiten gaat.', 'Window hinged at its top, that opens outwards at the foot.'], true,
    (K) => { frame(K, { out: true }); tipping(K, { x: '0', z: FOOT, axis: 'h - p + r - 4', pivot: depths(true)[0], sign: -1 }, (o) => { sash(K, o, 'bw', 'hw', { out: true }); for (const s of [-1, 1]) K.strut('scharnier', 'x', roundAt(`${o.z} + hw + 6`, sum(o.y, depths(true)[0], '-2'), 7), { at: 0, from: `${o.x} + ${s} * (bw / 2 - 120) - 40`, to: `${o.x} + ${s} * (bw / 2 - 120) + 40` }, 'steel'); K.strut('uitzetter', 'x', [[`${o.z} + q - r - 24`, depths(true)[1]], [`${o.z} + q - r - 8`, depths(true)[1]], [`${o.z} + q - r - 8`, sum(depths(true)[1], 10)], [`${o.z} + q - r - 24`, sum(depths(true)[1], 10)]].map(([u, v]) => [u, sum(o.y, v)]), { at: 0, from: `${o.x} - 130`, to: `${o.x} + 130` }, 'steel'); }); },
    systems(['Uitzetraam', 'Top-hung window'], [[500, 420], [600, 600], [800, 500], [800, 800], [1000, 600], [1000, 1000], [1200, 600], [1200, 900], [1500, 700]], ['klepraam', 'uitzetraam', 'klapraam', 'bovenlicht'], Q), { more: [ANGLE(60)] }),
  light('kozijn-valraam', ['Kozijn met valraam', 'Frame with bottom-hung window'], ['Raam met scharnieren aan de onderkant, dat aan de bovenkant naar binnen valt.', 'Window hinged at its foot, that falls inwards at the top.'], false,
    (K) => { frame(K); tipping(K, { x: '0', z: FOOT, axis: FOOT, pivot: depths(false)[1], sign: -1 }, (o) => { sash(K, o, 'bw', 'hw'); const back = sum(o.y, depths(false)[1]); K.box('snapslot', [`${o.x} - 28`, `${o.x} + 28`], [back, sum(back, 16)], [`${o.z} + hw - q + 12`, `${o.z} + hw - 8`], 'steel'); K.knob('trekoog', [[sum(back, 16), 0], [sum(back, 16), 9], [sum(back, 24), 9], [sum(back, 24), 0]], [o.x, `${o.z} + hw - 34`], 'steel'); for (const s of [-1, 1]) K.strut('scharnier', 'x', roundAt(`${o.z} - 6`, sum(back, 2), 7), { at: 0, from: `${o.x} + ${s} * (bw / 2 - 110) - 40`, to: `${o.x} + ${s} * (bw / 2 - 110) + 40` }, 'steel'); }); },
    systems(['Valraam', 'Bottom-hung window'], [[500, 420], [600, 420], [600, 600], [800, 420], [800, 500], [1000, 420], [1000, 600], [1200, 500], [1500, 600]], ['kiepraam', 'bovenlicht', 'klapraam'], Q), { more: [ANGLE(45)] }),
];

/** A frame without a rebate, for sashes that slide or pivot in it; the sill slopes unless it is that of a door. */
function plainFrame(K, { door = false, d = 'd', name = 'kozijn', b = 'b', h = 'h' } = {}) {
  const side = [[0, 0], ['p', 0], ['p', d], [0, d]];
  const [x0, x1] = [neg(half(b)), half(b)];
  for (const [s, at] of [[1, x0], [-1, x1]]) K.strut(name, 'z', side, { side: s, at, from: door ? 20 : `if(v, 0, p - ${SLOPE})`, to: `if(v, ${h}, ${h} - p)`, mitreFrom: door ? 0 : 'if(v, 1, 0)', mitreTo: 'if(v, -1, 0)' }, 'material');
  K.strut(name, 'x', side, { side: -1, at: h, from: x0, to: x1, mitreFrom: 'if(v, 1, 0)', mitreTo: 'if(v, -1, 0)' }, 'material');
  if (door) K.strut('onderdorpel', 'x', [[0, 0], [14, 0], [20, 30], [20, d], [0, d]], { at: 0, from: x0, to: x1 }, 'stone');
  else K.strut(name, 'x', [[0, 0], [`p - ${SLOPE}`, 0], ['p', DEEP], ['p', d], [0, d]], { at: 0, from: x0, to: x1, mitreFrom: 'if(v, 1, 0)', mitreTo: 'if(v, -1, 0)' }, 'material');
}
const flat = (q, y0, y1) => [[0, y0], [q, y0], [q, y1], [0, y1]];
/** A sash for a day opening w x h, with the clearance that belongs to the rebate. */
const inOpening = (w, h) => [`${wrap(w)} + 2 * (r - 4)`, `${wrap(h)} + 2 * (r - 4)`];
/** What fills one bay of a frame: 0 fixed glass, 1 a tilt and turn sash, 2 a bottom-hung sash, 3 a panel. */
function bay(K, value, o, w, h) {
  K.when(`${value} == 0`, () => glazing(K, o, w, h, `d - ${DEEP}`, 'd', { spacer: false }));
  const [bw, bh] = inOpening(w, h);
  const s = { ...o, z: less(o.z, 'r - 4') };
  const back = depths(false)[1];
  K.when(`if(${value} == 1, true, ${value} == 2)`, () => sash(K, s, bw, bh, { spacer: false }));
  K.when(`${value} == 1`, () => { windowHandle(K, [`${o.x} + ${half(bw)} - q / 2`, `${s.z} + ${half(bh)}`], back); hinges(K, `${o.x} - ${half(bw)} - 6`, sum(back, 2), sum(s.z, 80), `${s.z} + ${wrap(bh)} - 60`, { l: 70 }); });
  K.when(`${value} == 2`, () => K.box('snapslot', [`${o.x} - 28`, `${o.x} + 28`], [back, sum(back, 16)], [`${s.z} + ${wrap(bh)} - q + 12`, `${s.z} + ${wrap(bh)} - 8`], 'steel'));
  K.when(`${value} == 3`, () => { K.pane('paneel', o, [less(o.x, half(w), 'r - 4'), sum(o.x, half(w), 'r - 4')], [`d - ${DEEP - 4}`, `d - ${DEEP - 28}`], [less(o.z, 'r - 4'), sum(o.z, h, 'r - 4')], 'r - 4', 'white'); K.ring('glaslat', o, w, h, neg('r'), flat('r', `d - ${DEEP - 28}`, 'd'), 'material', { mitre: true }); });
}
const fill = (name, a, b, v = 0) => whole(name, name, `Vulling ${a} (0 vast, 1 draaikiep, 2 valraam, 3 paneel)`, `Filling ${b} (0 fixed, 1 tilt and turn, 2 bottom-hung, 3 panel)`, v, 0, 3);
const BAYS = [length('bv', 'b_v', 'Breedte vak', 'Bay width')];
const BV = { parameter: 'bv', expression: '(b - 2 * p - (n - 1) * pm) / n' };
const TOP = wide('hb', 'h_b', 'Hoogte bovenlicht', 'Height of the top light', 400, 250, 1200);

WINDOWS.push(
  light('kozijn-tuimelraam', ['Kozijn met tuimelraam', 'Frame with horizontal pivot window'], ['Raam dat om een liggende as in het midden draait: boven naar binnen, onder naar buiten.', 'Window that pivots on a level axis at mid height: the top inwards, the foot outwards.'], false,
    (K) => { plainFrame(K); const y = ['d / 2 - t / 2', 'd / 2 + t / 2'];
      tipping(K, { x: '0', z: 'p + 4', axis: 'h / 2', pivot: 'd / 2', sign: -1 }, (o) => { sash(K, o, 'bw', 'hw', { y, lip: '0' }); for (const s of [-1, 1]) K.strut('draaipunt', 'x', roundAt(`${o.z} + hw / 2`, sum(o.y, 'd / 2'), 16), { at: 0, from: `${o.x} + ${s} * (bw / 2 - 1) - 3`, to: `${o.x} + ${s} * (bw / 2 - 1) + 4` }, 'steel'); windowHandle(K, [`${o.x}`, `${o.z} + hw - q / 2`], sum(o.y, y[1]), { up: false }); });
      for (const [s, at] of [[1, '-b / 2 + p'], [-1, 'b / 2 - p']]) { K.strut('aanslaglat', 'z', flat(14, 'd / 2 - t / 2 - 18', 'd / 2 - t / 2 - 2'), { side: s, at, from: 'h / 2 + 20', to: 'h - p' }, 'material'); K.strut('aanslaglat', 'z', flat(14, 'd / 2 + t / 2 + 2', 'd / 2 + t / 2 + 18'), { side: s, at, from: 'p', to: 'h / 2 - 20' }, 'material'); } },
    systems(['Tuimelraam', 'Horizontal pivot window'], [[800, 1000], [900, 1200], [1000, 1000], [1200, 1200], [1200, 1500], [1500, 1200], [1500, 1500], [1800, 1200]], ['kantelraam', 'draaivenster'], Q), { more: [ANGLE(85)] }),
  light('kozijn-taatsraam', ['Kozijn met taatsraam', 'Frame with vertical pivot window'], ['Raam dat om een staande as draait, in het midden of dichter bij een kant.', 'Window that pivots on an upright axis, in the middle or closer to one side.'], false,
    (K) => { plainFrame(K); const y = ['d / 2 - t / 2', 'd / 2 + t / 2']; const e = 'bw * (as / 100 - 0.5)';
      const leafOf = (o) => { sash(K, o, 'bw', 'hw', { y, lip: '0' }); windowHandle(K, [`${o.x} + bw / 2 - q / 2`, `${o.z} + hw / 2`], sum(o.y, y[1])); for (const z of ['-3', 'hw - 1']) K.strut('taats', 'z', roundAt(0, sum(o.y, 'd / 2'), 16), { at: `${o.x} + ${e}`, from: sum(o.z, z), to: sum(o.z, z, 4) }, 'steel'); };
      K.pose({ dx: e, dy: 'd / 2', swing: 'open' }, () => leafOf({ x: neg(e), y: '0 - d / 2', z: 'p + 4' }));
      for (const s of [-1, 1]) K.strut('aanslaglat', 'z', s < 0 ? flat(14, 'd / 2 + t / 2 + 2', 'd / 2 + t / 2 + 18') : flat(14, 'd / 2 - t / 2 - 18', 'd / 2 - t / 2 - 2'), { side: -s, at: `${s} * (b / 2 - p)`, from: 'p', to: 'h - p' }, 'material'); },
    systems(['Taatsraam', 'Vertical pivot window'], [[600, 1200], [800, 1400], [900, 1500], [1000, 1000], [1000, 1800], [1000, 2100], [1200, 1500], [1200, 2100]], ['pivotraam', 'draairaam op taats'], Q), { more: [ANGLE(90), { ...wide('as', 'a', 'Plaats van de as', 'Place of the axis', 50, 25, 75), kind: 'number', unit: '%' }] }),
);
/** Sizes of a sash that hangs in a frame without a rebate. */
for (const w of WINDOWS.slice(-2)) w.formulas = [R, { parameter: 'bw', expression: 'b - 2 * p - 8' }, { parameter: 'hw', expression: 'h - 2 * p - 8' }];

WINDOWS.push(
  win('kozijn-schuifraam', ['Kozijn met schuifraam', 'Frame with vertical sliding sashes'], ['Twee ramen boven elkaar; het onderste schuift voor het bovenste omhoog.', 'Two sashes above each other; the lower one slides up past the upper one.'],
    [WIDE(1000, 500, 1600), HIGH(1800, 1000, 3000), wide('open', 's', 'Opening', 'Opening', 0, 0, 1200), ...RECIPE, ...LEAF, ...BW, whole('nr', 'n_r', 'Ruiten naast elkaar in het bovenraam', 'Panes across in the upper sash', 1, 1, 6)],
    (K) => { plainFrame(K); const up = 'min(open, hw - q - 60)';
      const [a, c] = [['28', '28 + t'], ['38 + t', '38 + 2 * t']];
      sash(K, { x: '0', y: '0', z: 'h - p - 4 - hw' }, 'bw', 'hw', { y: a, lip: '0' });
      K.pose({ dz: up }, () => {
        sash(K, { x: '0', y: '0', z: 'p + 4' }, 'bw', 'hw', { y: c, lip: '0' });
        for (const s of [-1, 1]) K.strut('raamlichter', 'x', [['p + 4 + q / 2 - 6', '38 + 2 * t'], ['p + 4 + q / 2 + 6', '38 + 2 * t'], ['p + 4 + q / 2 + 14', '62 + 2 * t'], ['p + 4 + q / 2 + 6', '62 + 2 * t']], { at: 0, from: `${s} * bw / 4 - 35`, to: `${s} * bw / 4 + 35` }, 'steel');
      });
      for (const [s, at] of [[1, '-b / 2 + p'], [-1, 'b / 2 - p']]) for (const [y0, y1] of [['8', '26'], ['30 + t', '36 + t'], ['40 + 2 * t', 'd']]) K.strut('geleidelat', 'z', flat(14, y0, y1), { side: s, at, from: 'p', to: 'h - p' }, 'material');
      K.strut('roede', 'z', [[-12, '28'], [12, '28'], [12, '42'], [-12, '42']], { at: '-(bw / 2 - q) + (bw - 2 * q) / nr', from: 'h - p - 4 - hw + q', to: 'h - p - 4 - q', count: 'nr - 1', step: '(bw - 2 * q) / nr' }, 'material');
      K.box('sluiting', [-26, 26], ['28 + t', '38 + 2 * t'], ['h - p - 4 - hw + q', 'h - p - 4 - hw + q + 12'], 'steel'); },
    systems(['Schuifraam', 'Sliding sash window'], [[700, 1400], [800, 1600], [900, 1600], [900, 1800], [1000, 1800], [1000, 2000], [1100, 2100], [1200, 1800], [1200, 2200], [1200, 2400]].map(([b, h], i) => [b, h, { nr: i % 2 ? 2 : 1 }]), ['schuifvenster', 'hefraam', 'Amsterdams schuifraam'], { keys: ['q'], over: { hout: { d: 175, q: 54 }, kunststof: { d: 205, q: 60, t: 66 }, aluminium: { d: 195, q: 45, t: 66 } } }),
    { formulas: [R, { parameter: 'bw', expression: 'b - 2 * p - 8' }, { parameter: 'hw', expression: '(h - 2 * p - 8 + q) / 2' }] }),
  win('kozijn-schuifraam-horizontaal', ['Kozijn met horizontaal schuifraam', 'Frame with horizontal sliding window'], ['Twee ramen naast elkaar; het rechter schuift achter het linker langs.', 'Two sashes side by side; the right one slides past the back of the left one.'],
    [WIDE(1800, 1000, 4000), HIGH(1200, 500, 2400), { ...wide('open', 's', 'Opening', 'Opening', 0, 0, 90), kind: 'number', unit: '%' }, ...RECIPE, ...LEAF, ...BW],
    (K) => { plainFrame(K); const to = 'open / 100 * (bw - q)';
      sash(K, { x: '-b / 2 + p + 4 + bw / 2', y: '0', z: 'p + 8' }, 'bw', 'hw', { y: ['20', '20 + t'], lip: '0' });
      K.pose({ dx: `0 - ${to}` }, () => { sash(K, { x: 'b / 2 - p - 4 - bw / 2', y: '0', z: 'p + 8' }, 'bw', 'hw', { y: ['30 + t', '30 + 2 * t'], lip: '0' }); K.box('schuifgreep', ['b / 2 - p - 4 - q / 2 - 12', 'b / 2 - p - 4 - q / 2 + 12'], ['30 + 2 * t', '44 + 2 * t'], ['p + 8 + hw / 2 - 80', 'p + 8 + hw / 2 + 80'], 'steel'); });
      for (const y of ['20 + t / 2', '30 + t * 1.5']) K.strut('looprail', 'x', [['p', `${y} - 5`], ['p + 7', `${y} - 5`], ['p + 7', `${y} + 5`], ['p', `${y} + 5`]], { at: 0, from: '-b / 2 + p', to: 'b / 2 - p' }, 'steel');
    },
    systems(['Horizontaal schuifraam', 'Horizontal sliding window'], [[1200, 900], [1500, 1000], [1500, 1200], [1800, 1200], [1800, 1500], [2100, 1200], [2400, 1200], [2400, 1500], [3000, 1500]], ['schuifvenster', 'schuivend raam'], { keys: ['q'], over: { hout: { d: 160 }, kunststof: { d: 190, q: 66, t: 66 }, aluminium: { d: 180, q: 45, t: 66 } } }),
    { formulas: [R, { parameter: 'bw', expression: '(b - 2 * p - 8 + q) / 2' }, { parameter: 'hw', expression: 'h - 2 * p - 16' }] }),
  win('kozijn-stolpraam', ['Kozijn met stolpraam', 'Frame with double casement window'], ['Twee draairamen die in het midden op elkaar sluiten, zonder vaste stijl.', 'Two side-hung sashes that close onto each other, without a fixed mullion.'],
    [WIDE(1500, 900, 2400), HIGH(1500, 500, 2700), ANGLE(), no('buiten', 'buiten', 'Naar buiten draaiend', 'Opening outwards'), ...RECIPE, ...LEAF, ...BW],
    (K) => { for (const out of [false, true]) K.when(out ? 'buiten' : 'if(buiten, false, true)', () => { frame(K, { out }); const [y0, y1] = depths(out);
      for (const s of [-1, 1]) turning(K, { x: `${s} * (bw / 2 + 2)`, z: FOOT, w: 'bw', pivot: out ? y0 : y1, hand: s < 0 ? 'false' : 'true', into: out ? -1 : 1 }, (o) => { sash(K, o, 'bw', 'hw', { out, lip: '0', spacer: false }); hinges(K, `${o.x} + ${s} * (bw / 2 + 5)`, sum(o.y, out ? y0 : y1, out ? '-2' : 2), `${o.z} + 100`, `${o.z} + hw - 100`, { l: 80 });
        if (s > 0) { windowHandle(K, [`${o.x} - bw / 2 + q / 2${out ? ' + 8' : ''}`, `${o.z} + hw / 2`], sum(o.y, y1)); K.strut('naaldlat', 'z', flat(1, 0, 1).map((_, i) => [[-20, 16, 16, -20][i], out ? sum(o.y, y0, [-14, -14, '-1', '-1'][i]) : sum(o.y, y1, [1, 1, 14, 14][i])]), { at: `${o.x} - bw / 2`, from: sum(o.z, 6), to: `${o.z} + hw - 6` }, 'material'); } }); }); },
    systems(['Stolpraam', 'Double casement'], [[1000, 1200], [1200, 1200], [1200, 1500], [1500, 1200], [1500, 1500], [1500, 1800], [1800, 1200], [1800, 1500], [1800, 2100]], ['dubbel draairaam', 'stulpraam', 'openslaande ramen'], Q),
    { formulas: [R, { parameter: 'bw', expression: '(b - 2 * p + 2 * (r - 4) - 4) / 2' }, { parameter: 'hw', expression: 'h - 2 * p + 2 * (r - 4)' }] }),
  win('kozijn-combinatie', ['Combinatiekozijn', 'Combination frame'], ['Kozijn met een tot vier vakken naast elkaar en een bovenlicht, elk vak met een eigen vulling.', 'Frame with one to four bays side by side and top lights, each bay with a filling of its own.'],
    [WIDE(2400, 800, 6000), HIGH(1800, 900, 3000), whole('n', 'n', 'Aantal vakken naast elkaar', 'Bays side by side', 3, 1, 4), whole('m', 'm', 'Aantal vakken boven elkaar', 'Bays upwards', 2, 1, 2), TOP, ...range(4).map((i) => fill(`k${i + 1}`, `vak ${i + 1}`, `bay ${i + 1}`, i % 2)), ...range(4).map((i) => fill(`t${i + 1}`, `bovenlicht ${i + 1}`, `top light ${i + 1}`, 0)), ...RECIPE, ...LEAF, PM, ...BAYS, many('na', 'n_a', 'Aantal vakken dat past', 'Number of bays that fits'), length('hl', 'h_l', 'Hoogte onderste vak', 'Height of the lower bay')],
    (K) => { frame(K); mullion(K, '-b / 2 + p + bv + pm / 2', { n: 'na - 1', s: 'bv + pm' }); K.when('m > 1', () => transom(K, 'p + hl + pm / 2', '-b / 2 + p', '-b / 2 + p + bv', { n: 'na', s: 'bv + pm' }));
      range(4).forEach((i) => K.when(`na > ${i}`, () => { const x = `-b / 2 + p + bv / 2 + ${i} * (bv + pm)`; bay(K, `k${i + 1}`, { x, z: 'p' }, 'bv', 'hl'); K.when('m > 1', () => bay(K, `t${i + 1}`, { x, z: 'p + hl + pm' }, 'bv', 'hb')); })); },
    systems(['Combinatiekozijn', 'Combination frame'], [
      [1200, 1500, { n: 2, m: 1, k1: 0, k2: 1 }], [1800, 1500, { n: 2, m: 1, k1: 1, k2: 1 }], [2400, 1500, { n: 3, m: 1, k1: 1, k2: 0, k3: 1 }], [3000, 1500, { n: 3, m: 1, k1: 1, k2: 0, k3: 1 }], [900, 2100, { n: 1, m: 2, k1: 1, t1: 2, hb: 400 }], [1800, 2100, { n: 2, m: 2, k1: 0, k2: 1, t1: 0, t2: 2, hb: 400 }], [2400, 2400, { n: 3, m: 2, k1: 1, k2: 0, k3: 1, t1: 0, t2: 2, t3: 0, hb: 450 }], [3600, 2400, { n: 4, m: 2, k1: 1, k2: 0, k3: 0, k4: 1, t1: 2, t2: 0, t3: 0, t4: 2, hb: 450 }], [1200, 2400, { n: 2, m: 2, k1: 3, k2: 3, t1: 0, t2: 1, hb: 1200 }], [2400, 1800, { n: 4, m: 1, k1: 0, k2: 1, k3: 1, k4: 0 }],
    ].map(([b, h, more]) => [b, h, more, [`${more.n} x ${more.m} vakken`, `${more.n} x ${more.m} bays`]]), ['samengesteld kozijn', 'pui', 'gevelkozijn'], Q),
    { formulas: [R, MID, { parameter: 'na', expression: 'max(1, min(n, round((b - 2 * p) / 280 - 0.49)))' }, { parameter: 'bv', expression: '(b - 2 * p - (max(1, min(n, round((b - 2 * p) / 280 - 0.49))) - 1) * pm) / max(1, min(n, round((b - 2 * p) / 280 - 0.49)))' }, { parameter: 'hl', expression: 'if(m > 1, h - 2 * p - pm - hb, h - 2 * p)' }] }),
);

/** Glass of a leaf made of loose stiles and rails: rows of cells from the foot up, each a share of the height. */
function panelLeaf(K, o, w, h, [y0, y1], rows, { qs = 110, qt = 110, qb = 190, qm = 90, qc = 80, name = 'deurhout', paint = 'material', single = false, slats = 0 } = {}) {
  const [xl, xr] = [less(o.x, half(w)), sum(o.x, half(w))];
  const at = (l) => l.map(([u, v]) => [u, sum(o.y, v)]);
  const [c, e] = [y0, y1].map((y) => y); const mid = `(${c} + ${e}) / 2`;
  const rect = (q) => at([[0, c], [q, c], [q, e], [0, e]]);
  for (const [side, x] of [[1, xl], [-1, xr]]) K.strut(name, 'z', rect(qs), { side, at: x, from: o.z, to: sum(o.z, h) }, paint);
  const [rl, rr] = [sum(xl, qs), less(xr, qs)];
  K.strut(name, 'x', rect(qb), { at: o.z, from: rl, to: rr }, paint);
  K.strut(name, 'x', rect(qt), { side: -1, at: sum(o.z, h), from: rl, to: rr }, paint);
  const free = `(${wrap(h)} - ${qt + qb + (rows.length - 1) * qm})`;
  let share = 0;
  rows.forEach(({ f, n = 1, kind }, i) => {
    const z = `${wrap(o.z)} + ${qb + i * qm} + ${Number(share.toFixed(4))} * ${free}`; const ch = `${f} * ${free}`; share += f;
    if (i) K.strut(name, 'x', rect(qm), { at: less(z, qm), from: rl, to: rr }, paint);
    const cw = `(${wrap(w)} - ${2 * qs + (n - 1) * qc}) / ${n}`;
    const cell = { x: `${xl} + ${qs} + ${half(cw)}`, y: '0', z, ...(n > 1 ? { n: String(n), s: `${cw} + ${qc}` } : {}) };
    if (n > 1) K.strut(name, 'z', rect(qc).map(([u, v]) => [u, v]), { at: `${xl} + ${qs} + ${cw}`, from: z, to: sum(z, ch), count: n - 1, step: `${cw} + ${qc}` }, paint);
    const span = (q) => [`${cell.x} - ${half(cw)} + ${q}`, `${cell.x} + ${half(cw)} - ${q}`]; const high = (q) => [sum(z, q), `${z} + ${ch} - ${q}`];
    const y = (a, b) => [sum(o.y, mid, a), sum(o.y, mid, b)];
    if (kind === 'glas') { if (single) K.pane('ruit', cell, span(0), y('-3', 3), high(0), 14); else { K.pane('ruit', cell, span(0), y('-12', '-8'), high(0), 14); K.pane('ruit', cell, span(0), y(8, 12), high(0), 14); } }
    else if (kind === 'rooster') range(slats || 8).forEach((k) => K.strut('lamel', 'x', at([[0, sum(c, 4)], [6, sum(c, 4)], [`${Number((0.9 / (slats || 8)).toFixed(4))} * ${wrap(ch)}`, less(e, 4)], [`${Number((0.9 / (slats || 8)).toFixed(4))} * ${wrap(ch)} - 6`, less(e, 4)]]), { at: `${z} + ${k} * ${wrap(ch)} / ${slats || 8}`, from: span(0)[0], to: span(0)[1] }, paint));
    else { K.pane('paneel', cell, span(0), y('-8', 8), high(0), 0, paint); K.pane('paneelveld', cell, span(45), y('-14', 14), high(45), 0, paint); }
    if (kind !== 'rooster') { const inner = kind === 'glas' ? (single ? 3 : 12) : 8; for (const s of [-1, 1]) K.ring('kaderlat', { ...cell, y: o.y }, cw, ch, 0, s < 0 ? [[0, sum(c, 2)], [6, sum(c, 2)], [15, `${mid} - ${inner + 4}`], [15, `${mid} - ${inner}`], [0, `${mid} - ${inner}`]] : [[0, `${mid} + ${inner}`], [15, `${mid} + ${inner}`], [15, `${mid} + ${inner + 4}`], [6, less(e, 2)], [0, less(e, 2)]], paint, { mitre: true }); }
  });
}
const G = 'glas'; const P = 'paneel';
/** Leaves of an outside door by number, with the size of their stiles and rails. */
const MODELS = [
  ['vlak', 'flush', null], ['vier panelen', 'four panels', [{ f: 0.42, n: 2, kind: P }, { f: 0.58, n: 2, kind: P }]], ['half glas', 'half glazed', [{ f: 0.42, kind: P }, { f: 0.58, kind: G }]],
  ['vier ruiten', 'four panes', [{ f: 0.25, kind: G }, { f: 0.25, kind: G }, { f: 0.25, kind: G }, { f: 0.25, kind: G }]], ['vol glas', 'fully glazed', [{ f: 1, kind: G }]], ['zes panelen', 'six panels', [{ f: 0.4, n: 2, kind: P }, { f: 0.4, n: 2, kind: P }, { f: 0.2, n: 2, kind: P }]], ['jaren dertig', 'thirties', [{ f: 0.66, n: 3, kind: P }, { f: 0.34, n: 3, kind: G }]],
];
const MODEL = (numbers) => ({ ...whole('model', 'm', `Model (${numbers.map((i) => `${i + 1} ${MODELS[i][0]}`).join(', ')})`, `Model (${numbers.map((i) => `${i + 1} ${MODELS[i][1]}`).join(', ')})`, numbers[0] + 1, 1, MODELS.length) });
function modelLeaf(K, o, w, h, y, numbers, { slim = false, ...more } = {}) {
  for (const i of numbers) K.when(`model == ${i + 1}`, () => { const rows = MODELS[i][2]; const paint = more.paint ?? 'material';
    if (rows) return panelLeaf(K, o, w, h, y, rows, { ...(slim ? { qs: 100, qt: 100, qb: 180, qm: 80, qc: 70 } : {}), ...more });
    K.pane('deurblad', o, [less(o.x, half(w)), sum(o.x, half(w))], y.map((v) => sum(o.y, v)), [o.z, sum(o.z, h)], 0, paint);
    return null; });
}
const DW = [length('bw', 'b_d', 'Breedte deur', 'Door width'), length('hw', 'h_d', 'Hoogte deur', 'Door height')];
const DOORLEAF = [FIX('t', 't', 'Dikte deur', 'Door thickness')];
const door = (id, name, text, parameters, build, types, more = {}) => complete(id, name, text, 'IfcDoor', parameters, build, types, { code: '31.3', ...more });
/** Clear height under the leaf: the threshold and a gap. */
const LOW = 25;
const DH = { parameter: 'hw', expression: `h - p + r - 4 - ${LOW}` };
const DB = { parameter: 'bw', expression: 'b - 2 * p + 2 * (r - 4)' };
const doorTypes = (names, rows, words, options = {}) => systems(names, rows, words, { ...options, keys: ['q'], over: { hout: { q: 105, d: 114 }, kunststof: { q: 100 }, aluminium: { q: 75 }, ...(options.over ?? {}) } }).map((t) => { if (options.noq) delete t.values.q; return t; });
const threeHinges = (K, o, x, y, r = 8) => hinges(K, x, y, `${o.z} + 180`, `${o.z} + hw - 180`, { l: 100, n: 3, r });

// --- Outside doors ---------------------------------------------------------------------------------------------
const oneDoor = (id, name, text, out, parameters, build, types, { formulas = [DB, DH], ...more } = {}) => door(id, name, text, [WIDE(1000, 800, 1600), HIGH(2315, 1900, 3000), ANGLE(), RIGHT, ...parameters, ...RECIPE, ...DOORLEAF, ...DW], build, types, { formulas: [R, ...formulas], ...more });
const latch = (o, back = 55) => `${o.x} + if(rechts, -1, 1) * (bw / 2 - ${back})`;
const WAY = 'if(rechts, 1, -1)';
const single = (out, K, build) => { frame(K, { out, foot: 'deur' }); const y = depths(out); turning(K, { x: '0', z: String(LOW), w: 'bw', pivot: out ? y[0] : y[1], into: out ? -1 : 1 }, (o) => { build(o, y); threeHinges(K, o, hingeSide(o, 5), sum(o.y, out ? y[0] : y[1], out ? '-2' : 2)); }); };
const FRONT = [1, 2, 3, 4, 5, 6, 0];
const DOORSIZE = [[930, 2115], [930, 2315], [980, 2315], [1000, 2315], [1050, 2415], [1100, 2500]];
const wooden = (names, rows, words, more = {}) => doorTypes(names, rows, words, { noq: true, of: ['hout'], ...more });
const OUTSIDE = [
  oneDoor('kozijn-voordeur', ['Voordeur met kozijn', 'Front door with frame'], ['Houten voordeur in een kozijn op een kunststenen dorpel, met een keuze uit zeven bladen.', 'Timber front door in a frame on a cast stone threshold, with a choice of seven leaves.'], false, [MODEL(FRONT), yes('brief', 'brief', 'Briefplaat', 'Letter plate')],
    (K) => single(false, K, (o, y) => { modelLeaf(K, o, 'bw', 'hw', y, FRONT); doorHandle(K, [latch(o), `${o.z} + 1025`], sum(o.y, y[0]), sum(o.y, y[1]), WAY, { knobOut: true });
      K.when('if(brief, if(model != 5, model != 4, false), false)', () => { K.box('briefplaat', [`${o.x} - 150`, `${o.x} + 150`], [sum(o.y, y[0], '-5'), sum(o.y, y[0])], [`${o.z} + 0.42 * hw - 35`, `${o.z} + 0.42 * hw + 35`], 'steel'); K.box('briefklep', [`${o.x} - 125`, `${o.x} + 125`], [sum(o.y, y[0], '-9'), sum(o.y, y[0], '-5')], [`${o.z} + 0.42 * hw - 20`, `${o.z} + 0.42 * hw + 20`], 'steel'); });
      K.strut('weldorpel', 'x', [[12, sum(o.y, y[0], '-32')], [18, sum(o.y, y[0], '-32')], [52, sum(o.y, y[0])], [12, sum(o.y, y[0])]], { at: o.z, from: `${o.x} - bw / 2 + 20`, to: `${o.x} + bw / 2 - 20` }, 'material'); }),
    MODELS.flatMap(([a, e], i) => wooden(['Voordeur', 'Front door'], [[930, 2315], [1000, 2315], [1050, 2415]].map(([b, h]) => [b, h, { model: i + 1 }, [a, e]]), ['buitendeur', 'huisdeur', 'entreedeur'])), { preview: '1000x2315-vier-panelen-hout', note: 'De voordeur draait naar binnen.' }),
  oneDoor('kozijn-achterdeur', ['Achterdeur met kozijn', 'Back door with frame'], ['Buitendeur met glas in een kozijn, die naar buiten draait.', 'External door with glass in a frame, that opens outwards.'], true, [wide('hb', 'h_b', 'Hoogte onderregel of paneel', 'Height of the bottom rail or panel', 800, 150, 1200), FIX('q', 'q', 'Breedte deurstijl', 'Stile width')],
    (K) => single(true, K, (o, y) => { sash(K, o, 'bw', 'hw', { out: true, qb: 'hb', y }); doorHandle(K, [latch(o, 'q / 2 - 5'), `${o.z} + 1025`], sum(o.y, y[0]), sum(o.y, y[1]), WAY, { plate: true }); }),
    doorTypes(['Achterdeur', 'Back door'], DOORSIZE.flatMap(([b, h]) => [[b, h, { hb: 800 }, ['half glas', 'half glazed']], [b, h, { hb: 210 }, ['vol glas', 'fully glazed']]]), ['tuindeur', 'keukendeur', 'buitendeur', 'loopdeur'])),
  oneDoor('kozijn-staldeur', ['Staldeur met kozijn', 'Stable door with frame'], ['Deur in twee helften: de bovendeur kan open terwijl de onderdeur dicht blijft.', 'Door in two halves: the upper one can open while the lower one stays shut.'], true, [slope('onder', 'γ', 'Openingshoek onderdeur', 'Opening angle of the lower half', 0, 0, 90), wide('ho', 'h_o', 'Hoogte onderdeur', 'Height of the lower half', 1050, 700, 1300), yes('ruit', 'ruit', 'Ruiten in de bovendeur', 'Panes in the upper half')],
    (K) => { frame(K, { out: true, foot: 'deur' }); const y = depths(true); const half2 = (o, h, rows, top) => { panelLeaf(K, o, 'bw', h, y, rows, { qb: 140 }); hinges(K, hingeSide(o, 5), sum(o.y, y[0], '-2'), `${o.z} + 120`, `${o.z} + ${h} - 120`, { l: 100 }); if (top) doorHandle(K, [latch(o), `${o.z} + 70`], sum(o.y, y[0]), sum(o.y, y[1]), WAY, { cylinder: false }); else { doorHandle(K, [latch(o), `${o.z} + ho - 200`], sum(o.y, y[0]), sum(o.y, y[1]), WAY); K.strut('kraal', 'x', [[0, sum(o.y, y[0], '-16')], [16, sum(o.y, y[0], '-16')], [22, sum(o.y, y[0])], [0, sum(o.y, y[0])]], { at: `${o.z} + ho - 24`, from: `${o.x} - bw / 2 + 20`, to: `${o.x} + bw / 2 - 20` }, 'material'); } };
      const on = (angle, z, h, rows, top) => turning(K, { x: '0', z, w: 'bw', pivot: y[0], into: -1, angle }, (o) => half2(o, h, rows, top));
      on('onder', String(LOW), 'ho', [{ f: 1, n: 2, kind: P }], false); K.when('ruit', () => on('open', `${LOW} + ho + 4`, '(hw - ho - 4)', [{ f: 1, n: 2, kind: G }], true)); K.when('if(ruit, false, true)', () => on('open', `${LOW} + ho + 4`, '(hw - ho - 4)', [{ f: 1, n: 2, kind: P }], true)); },
    wooden(['Staldeur', 'Stable door'], [...DOORSIZE, [1200, 2315], [1300, 2415]].flatMap(([b, h]) => [[b, h, { ruit: true, ho: 1050 }, ['met ruiten', 'with panes']], [b, h, { ruit: false, ho: 1050 }, ['dicht', 'solid']]]), ['boerendeur', 'halve deur', 'onder- en bovendeur'])),
  door('kozijn-tuindeuren', ['Openslaande tuindeuren', 'French doors'], ['Twee glazen deuren in een kozijn, die in het midden op elkaar sluiten.', 'Two glazed doors in a frame, that close onto each other in the middle.'],
    [WIDE(1800, 1200, 3000), HIGH(2315, 1900, 2800), ANGLE(), yes('buiten', 'buiten', 'Naar buiten draaiend', 'Opening outwards'), wide('hb', 'h_b', 'Hoogte onderregel', 'Height of the bottom rail', 210, 120, 900), FIX('q', 'q', 'Breedte deurstijl', 'Stile width'), ...RECIPE, ...DOORLEAF, ...DW],
    (K) => { for (const out of [true, false]) K.when(out ? 'buiten' : 'if(buiten, false, true)', () => { frame(K, { out, foot: 'deur' }); const y = depths(out); for (const s of [-1, 1]) turning(K, { x: `${s} * (bw / 2 + 2)`, z: String(LOW), w: 'bw', pivot: out ? y[0] : y[1], hand: s < 0 ? 'false' : 'true', into: out ? -1 : 1 }, (o) => { sash(K, o, 'bw', 'hw', { out, qb: 'hb', lip: '0', y }); threeHinges(K, o, `${o.x} + ${s} * (bw / 2 + 5)`, sum(o.y, out ? y[0] : y[1], out ? '-2' : 2)); if (s > 0) { doorHandle(K, [`${o.x} - bw / 2 + q / 2 + 6`, `${o.z} + 1025`], sum(o.y, y[0]), sum(o.y, y[1]), 1, { plate: true }); K.strut('naaldlat', 'z', (out ? [[-18, sum(y[0], '-12')], [18, sum(y[0], '-12')], [18, sum(y[0], '-1')], [-18, sum(y[0], '-1')]] : [[-18, sum(y[1], 1)], [18, sum(y[1], 1)], [18, sum(y[1], 12)], [-18, sum(y[1], 12)]]).map(([u, v]) => [u, sum(o.y, v)]), { at: `${o.x} - bw / 2`, from: sum(o.z, 4), to: `${o.z} + hw - 4` }, 'material'); } }); }); },
    doorTypes(['Tuindeuren', 'French doors'], [[1500, 2115], [1600, 2115], [1600, 2315], [1800, 2115], [1800, 2315], [2000, 2315], [2100, 2400], [2400, 2400]].map(([b, h]) => [b, h]), ['openslaande deuren', 'dubbele tuindeur', 'balkondeuren', 'terrasdeuren']), { formulas: [R, { parameter: 'bw', expression: '(b - 2 * p + 2 * (r - 4) - 4) / 2' }, DH] }),
  door('kozijn-deur-zijlicht', ['Deurkozijn met zij- en bovenlicht', 'Door frame with side and top light'], ['Kozijn met een buitendeur, een smal zijlicht en een bovenlicht over de volle breedte.', 'Frame with an external door, a narrow side light and a top light over the whole width.'],
    [WIDE(1500, 900, 3000), HIGH(2700, 2300, 3200), ANGLE(), MODEL(FRONT), yes('zij', 'zij', 'Zijlicht', 'Side light'), yes('boven', 'boven', 'Bovenlicht', 'Top light'), wide('bd', 'b_d', 'Breedte deurvak', 'Width of the door bay', 930, 700, 1200), wide('hd', 'h_d', 'Hoogte deurvak', 'Height of the door bay', 2230, 1900, 2500), wide('hz', 'h_z', 'Hoogte paneel in het zijlicht', 'Height of the panel in the side light', 0, 0, 1200), ...RECIPE, PM, ...DOORLEAF, ...DW, length('zx', 'x_z', 'Breedte zijlicht', 'Width of the side light'), length('dv', 'h_v', 'Hoogte van het deurvak', 'Clear height below the transom')],
    (K) => { frame(K, { foot: 'deur' }); const y = depths(false); const cx = '(-b / 2 + p + dx / 2)'; const zx = '(b / 2 - p - zx / 2)'; const at = '(-b / 2 + p + dx + pm / 2)';
      K.when('zij', () => { mullion(K, at, { from: '20 + if(v, 0, 9)', to: 'dv', ends: false }); K.strut('onderregel', 'x', [[0, 0], [58, 0], [67, `d - ${DEEP}`], [50, `d - ${DEEP}`], [50, 'd'], [0, 'd']], { at: 20, from: '-b / 2 + p + dx + pm - r', to: 'b / 2 - p + r' }, 'material');
        K.when('hz == 0', () => glazing(K, { x: zx, z: '87' }, 'zx', 'dv - 87', `d - ${DEEP}`, 'd'));
        K.when('hz > 0', () => { K.strut('tussenregel', 'x', [[neg('33'), 0], [24, 0], [33, `d - ${DEEP}`], [16, `d - ${DEEP}`], [16, 'd'], [-16, 'd'], [-16, `d - ${DEEP}`], [-33, `d - ${DEEP}`]], { at: '87 + max(hz, 100) + 33', from: '-b / 2 + p + dx + pm - r', to: 'b / 2 - p + r' }, 'material'); K.pane('paneel', {}, [`${zx} - zx / 2 - 12`, `${zx} + zx / 2 + 12`], [`d - ${DEEP - 3}`, 'd - 20'], [75, '87 + max(hz, 100) + 12'], 12, 'material'); glazing(K, { x: zx, z: '87 + max(hz, 100) + 66' }, 'zx', 'dv - 153 - max(hz, 100)', `d - ${DEEP}`, 'd'); }); });
      K.when('boven', () => { transom(K, 'dv + pm / 2', '-b / 2 + p', 'b / 2 - p'); glazing(K, { x: '0', z: 'dv + pm' }, 'b - 2 * p', 'h - p - pm - dv', `d - ${DEEP}`, 'd'); });
      turning(K, { x: cx, z: String(LOW), w: 'bw', pivot: y[1], hand: 'false' }, (o) => { modelLeaf(K, o, 'bw', 'hw', y, FRONT, { slim: true }); doorHandle(K, [`${o.x} + bw / 2 - 55`, `${o.z} + 1025`], sum(o.y, y[0]), sum(o.y, y[1]), -1, { knobOut: true }); threeHinges(K, o, `${o.x} - bw / 2 - 5`, sum(o.y, y[1], 2)); }); },
    wooden(['Deurkozijn', 'Door frame'], [[1400, 2400, { zij: true, boven: false }, ['met zijlicht', 'with side light']], [1500, 2400, { zij: true, boven: false }, ['met zijlicht', 'with side light']], [1800, 2400, { zij: true, boven: false }, ['met zijlicht', 'with side light']], [1000, 2700, { zij: false, boven: true }, ['met bovenlicht', 'with top light']], [1050, 2800, { zij: false, boven: true }, ['met bovenlicht', 'with top light']], [1100, 3000, { zij: false, boven: true }, ['met bovenlicht', 'with top light']], [1500, 2700, { zij: true, boven: true }, ['met zij- en bovenlicht', 'with side and top light']], [1600, 2800, { zij: true, boven: true }, ['met zij- en bovenlicht', 'with side and top light']], [1800, 3000, { zij: true, boven: true, hz: 700 }, ['met zij- en bovenlicht', 'with side and top light']], [2100, 2700, { zij: true, boven: true, hz: 700 }, ['met zij- en bovenlicht', 'with side and top light']]].map(([b, h, m, w], i) => [b, h, { model: [3, 5, 2, 3, 6, 7, 4, 2, 7, 3][i], ...m }, w]), ['voordeurkozijn', 'pui', 'entree', 'zijraam']),
    { formulas: [R, MID, { parameter: 'dx', expression: 'if(zij, min(bd, b - 2 * p - pm - 200), b - 2 * p)' }, { parameter: 'zx', expression: 'b - 2 * p - pm - dx' }, { parameter: 'dv', expression: 'if(boven, min(hd, h - p - pm - 200), h - p)' }, { parameter: 'bw', expression: 'dx + 2 * (r - 4)' }, { parameter: 'hw', expression: `dv + r - 4 - ${LOW}` }] }),
  door('entreedeur-dubbel', ['Dubbele entreedeur', 'Double entrance door'], ['Dubbele glazen toegangsdeur met grepen buiten en paniekstangen binnen.', 'Double glazed entrance door with pull handles outside and panic bars inside.'],
    [WIDE(2000, 1500, 3000), HIGH(2500, 2000, 3500), ANGLE(), yes('paniek', 'paniek', 'Paniekstangen', 'Panic bars'), yes('dranger', 'dranger', 'Deurdrangers', 'Door closers'), wide('hb', 'h_b', 'Hoogte onderregel', 'Height of the bottom rail', 160, 100, 900), FIX('q', 'q', 'Breedte deurstijl', 'Stile width'), ...RECIPE, ...DOORLEAF, ...DW],
    (K) => { frame(K, { out: true, foot: 'deur' }); const y = depths(true); for (const s of [-1, 1]) turning(K, { x: `${s} * (bw / 2 + 2)`, z: String(LOW), w: 'bw', pivot: y[0], hand: s < 0 ? 'false' : 'true', into: -1 }, (o) => { sash(K, o, 'bw', 'hw', { out: true, qb: 'hb', lip: '0', y }); threeHinges(K, o, `${o.x} + ${s} * (bw / 2 + 5)`, sum(o.y, y[0], '-2')); const x = `${o.x} - ${s} * (bw / 2 - q / 2)`;
      K.strut('greep', 'z', roundAt(0, sum(o.y, y[0], '-60'), 14), { at: x, from: `${o.z} + 750`, to: `${o.z} + 1550` }, 'steel'); for (const z of [850, 1450]) K.knob('greephals', [[sum(o.y, y[0], '-60'), 0], [sum(o.y, y[0], '-60'), 9], [sum(o.y, y[0]), 9], [sum(o.y, y[0]), 0]], [x, `${o.z} + ${z}`], 'steel');
      K.when('paniek', () => { K.strut('paniekstang', 'x', roundAt(`${o.z} + 1000`, sum(o.y, y[1], 85), 14), { at: 0, from: `${o.x} - bw / 2 + 40`, to: `${o.x} + bw / 2 - 40` }, 'steel'); for (const e of [-1, 1]) { K.box('paniekslot', [`${o.x} + ${e} * (bw / 2 - q / 2) - 20`, `${o.x} + ${e} * (bw / 2 - q / 2) + 20`], [sum(o.y, y[1]), sum(o.y, y[1], 32)], [`${o.z} + 900`, `${o.z} + 1110`], 'dark'); K.strut('paniekarm', 'x', [[`${o.z} + 985`, sum(o.y, y[1], 32)], [`${o.z} + 1015`, sum(o.y, y[1], 32)], [`${o.z} + 1012`, sum(o.y, y[1], 100)], [`${o.z} + 988`, sum(o.y, y[1], 100)]], { at: 0, from: `${o.x} + ${e} * (bw / 2 - q / 2) - 11`, to: `${o.x} + ${e} * (bw / 2 - q / 2) + 11` }, 'dark'); } });
      K.when('dranger', () => { const c = `${o.x} + ${s} * (bw / 2 - 190)`; K.box('dranger', [`${c} - 130`, `${c} + 130`], [sum(o.y, y[1]), sum(o.y, y[1], 48)], [`${o.z} + hw - 70`, `${o.z} + hw - 14`], 'zinc'); }); }); },
    doorTypes(['Entreedeur', 'Entrance door'], [[1800, 2300], [2000, 2300], [2000, 2500], [2100, 2700], [2200, 2500], [2400, 2700], [2600, 3000]], ['toegangsdeur', 'vluchtdeur', 'winkeldeur', 'schooldeur'], { of: ['aluminium', 'hout'] }), { material: ALU, formulas: [R, { parameter: 'bw', expression: '(b - 2 * p + 2 * (r - 4) - 4) / 2' }, DH] }),
];
OUTSIDE.find((f) => f.id === 'kozijn-deur-zijlicht').parameters.push(length('dx', 'x_d', 'Breedte van het deurvak', 'Clear width of the door bay'));

/** Leaves that slide along each other: [place from the left, way it opens, 0 when it stays]. */
const PLANS = { 2: [0, -1], 3: [0, -1, 0], 4: [0, -1, 1, 0] };
const slab = (K, o, y, more) => sash(K, o, 'bw', 'hw', { y, lip: '0', ...more });
const SLIDING = [
  door('hefschuifpui', ['Hefschuifpui', 'Lift and slide door'], ['Pui met twee tot vier glazen delen, waarvan er een of twee opzij schuiven.', 'Screen with two to four glazed parts, one or two of which slide aside.'],
    [WIDE(3000, 1800, 8000), HIGH(2400, 1900, 3000), whole('n', 'n', 'Aantal delen', 'Number of parts', 2, 2, 4), { ...wide('open', 's', 'Opening', 'Opening', 0, 0, 95), kind: 'number', unit: '%' }, wide('hb', 'h_b', 'Hoogte onderregel', 'Height of the bottom rail', 120, 80, 400), ...RECIPE, ...LEAF, ...DW],
    (K) => { plainFrame(K, { door: true }); const to = 'open / 100 * (bw - q)';
      for (const n of [2, 3, 4]) K.when(`n == ${n}`, () => PLANS[n].forEach((way, i) => { const x = `(-b / 2 + p + 4 + bw / 2 + ${i} * (bw - ${n === 4 && i > 1 ? 'q * (1 - 1 / ' + i + ')' : 'q'}))`; const y = way ? ['26 + t', '26 + 2 * t'] : ['16', '16 + t'];
        const part = () => { slab(K, { x, y: '0', z: way ? '30' : '22' }, y, { qb: 'hb', spacer: n === 2 });
        if (way) { const gx = `${x} + ${-way} * (bw / 2 - q / 2)`; K.box('greepplaat', [`${gx} - 18`, `${gx} + 18`], [y[1], sum(y[1], 10)], [950, 1190], 'steel'); K.strut('schuifgreep', 'z', roundAt(0, sum(y[1], 50), 11), { at: gx, from: 960, to: 1180 }, 'steel'); for (const z of [985, 1155]) K.knob('greephals', [[sum(y[1], 10), 0], [sum(y[1], 10), 7], [sum(y[1], 50), 7], [sum(y[1], 50), 0]], [gx, z], 'steel'); } }; if (way) K.pose({ dx: `${way} * ${to}` }, part); else part(); }));
      K.strut('looprail', 'x', [[20, '26 + 1.5 * t - 14'], [23, '26 + 1.5 * t - 14'], [23, '26 + 1.5 * t - 4'], [30, '26 + 1.5 * t - 3'], [30, '26 + 1.5 * t + 3'], [23, '26 + 1.5 * t + 4'], [23, '26 + 1.5 * t + 14'], [20, '26 + 1.5 * t + 14']], { at: 0, from: '-b / 2 + p', to: 'b / 2 - p' }, 'zinc'); },
    systems(['Hefschuifpui', 'Lift and slide door'], [[2000, 2300, 2], [2500, 2300, 2], [3000, 2400, 2], [3500, 2400, 2], [4000, 2500, 2], [4000, 2400, 3], [4800, 2400, 3], [5000, 2400, 4], [6000, 2500, 4]].map(([b, h, n]) => [b, h, { n }, [`${n} delen`, `${n} parts`]]), ['schuifpui', 'schuifdeur', 'terrasdeur', 'HS-portaal'], { keys: ['q'], over: { hout: { d: 184, q: 92, t: 67 }, kunststof: { d: 204, q: 98 }, aluminium: { d: 180, q: 72 } } }),
    { code: '31.32', formulas: [R, { parameter: 'bw', expression: 'if(n == 4, (b - 2 * p - 8 + 2 * q - 4) / 4, (b - 2 * p - 8 + (n - 1) * q) / n)' }, { parameter: 'hw', expression: 'h - p - 34' }], note: 'In de tekening staat de pui van buiten gezien.' }),
  door('vouwwand-glas', ['Glazen vouwwand', 'Glazed folding wall'], ['Wand van drie tot zeven glazen deuren die in een rail opzij vouwen.', 'Wall of three to seven glazed doors that fold aside in a rail.'],
    [WIDE(4000, 1800, 8400), HIGH(2400, 1900, 3000), whole('n', 'n', 'Aantal delen', 'Number of leaves', 5, 3, 7), ANGLE(85), wide('hb', 'h_b', 'Hoogte onderregel', 'Height of the bottom rail', 120, 80, 900), ...RECIPE, ...LEAF, ...DW],
    (K) => { plainFrame(K, { door: true }); const y = ['d / 2 - t / 2', 'd / 2 + t / 2']; const o = (n, s) => ({ z: '30', n, s });
      K.when('open == 0', () => { slab(K, { x: '-b / 2 + p + 4 + bw / 2', y: '0', ...o('n', 'bw + 4') }, y, { qb: 'hb' }); K.strut('scharnier', 'z', roundAt(0, 'd / 2 + t / 2 + 3', 7), { at: '-b / 2 + p + 2 + bw + 4', from: 250, to: 340, count: 'n - 1', step: 'bw + 4', runs: 2, runStep: 'h - 600' }, 'steel'); });
      // The leaves stand in a zigzag: the odd ones turn one way, the even ones the other.
      K.when('open > 0', () => { for (const odd of [1, 0]) K.pose({ countX: odd ? 'round(n / 2 + 0.1)' : 'round(n / 2 - 0.1)', stepX: '2 * (bw + 4) * cos(open)', dx: `-b / 2 + p + 4${odd ? '' : ' + (bw + 4) * cos(open)'}`, dy: `d / 2${odd ? '' : ' + (bw + 4) * sin(open) - t / 2 * 0'}` }, () => K.pose({ swing: odd ? 'open' : '0 - open' }, () => slab(K, { x: 'bw / 2', y: '0 - d / 2', z: '30' }, y, { qb: 'hb', spacer: false }))); });
      K.strut('looprail', 'x', [[20, 'd / 2 - 9'], [26, 'd / 2 - 9'], [26, 'd / 2 + 9'], [20, 'd / 2 + 9']], { at: 0, from: '-b / 2 + p', to: 'b / 2 - p' }, 'zinc');
      K.when('open == 0', () => { K.box('greepplaat', ['b / 2 - p - 4 - q / 2 - 15', 'b / 2 - p - 4 - q / 2 + 15'], [y[1], sum(y[1], 9)], [950, 1190], 'steel'); K.strut('greep', 'z', roundAt(0, sum(y[1], 40), 9), { at: 'b / 2 - p - 4 - q / 2', from: 940, to: 1070 }, 'steel'); K.knob('krukhals', [[y[1], 0], [y[1], 8], [sum(y[1], 46), 8], [sum(y[1], 46), 0]], ['b / 2 - p - 4 - q / 2', 1060], 'steel'); }); },
    systems(['Vouwwand', 'Folding wall'], [[2400, 2300, 3], [2700, 2400, 3], [3200, 2400, 4], [3600, 2400, 4], [4000, 2400, 5], [4500, 2500, 5], [4800, 2400, 6], [5400, 2500, 6], [5600, 2400, 7], [6300, 2500, 7]].map(([b, h, n]) => [b, h, { n }, [`${n} delen`, `${n} leaves`]]), ['harmonicapui', 'vouwpui', 'harmonicadeur', 'vouwdeur'], { keys: ['q'], over: { hout: { d: 114, q: 78, t: 67 }, kunststof: { d: 120, q: 86 }, aluminium: { d: 95, q: 60 } } }),
    { code: '31.32', formulas: [R, { parameter: 'bw', expression: '(b - 2 * p - 4 - 4 * n) / n' }, { parameter: 'hw', expression: 'h - p - 38' }] }),
];

// --- Interior doors ----------------------------------------------------------------------------------------------
const MDF = 'hout-plaatmateriaal-mdf';
const choice = (name, dutch, english, choices) => ({ name, kind: 'choice', unit: '1', role: 'fixed', choices, ifc: 'Material', names: T(dutch, english) });
const INNER = [wide('bw', 'b_d', 'Breedte deurblad', 'Leaf width', 830, 630, 1300), wide('hw', 'h_d', 'Hoogte deurblad', 'Leaf height', 2115, 1900, 2800), wide('d', 'd', 'Diepte kozijn', 'Frame depth', 114, 90, 300), ANGLE(), RIGHT, choice('material', 'Materiaal kozijn', 'Frame material', [MERANTI, PINE, MDF, STEEL]), choice('blad', 'Materiaal deurblad', 'Leaf material', [MDF, PINE, 'hout-eiken', MERANTI, STEEL]), flag('staal', 'Stalen kozijn', 'Steel frame'), FIX('p', 'p', 'Breedte kozijn', 'Frame face width'), FIX('t', 't', 'Dikte deurblad', 'Leaf thickness'), length('b', 'b', 'Breedte kozijn buitenwerks', 'Overall frame width'), length('h', 'h', 'Hoogte kozijn buitenwerks', 'Overall frame height')];
const RIM = 15;
const OVERALL = [{ parameter: 'b', expression: `bw + 6 + 2 * (p - ${RIM})` }, { parameter: 'h', expression: `hw + 8 + p - ${RIM}` }];
/** A frame of timber with a rebate for the leaf at the inside, or one folded from steel sheet. */
function innerFrame(K, deep = 't') {
  const k = `d - ${deep} - 3`; const q = `p - ${RIM}`;
  const solid = [[0, 0], ['p', 0], ['p', k], [q, k], [q, 'd'], [0, 'd']];
  const folded = [[0, 0], ['p', 0], ['p', k], [q, k], [q, 'd'], [0, 'd'], [0, 'd - 2'], [`${q} - 2`, 'd - 2'], [`${q} - 2`, `${k} - 2`], ['p - 2', `${k} - 2`], ['p - 2', 2], [0, 2]];
  for (const [l, when, m] of [[folded, 'staal', 1], [solid, 'if(staal, false, true)', 0]]) K.when(when, () => {
    for (const [side, at] of [[1, '-b / 2'], [-1, 'b / 2']]) K.strut('kozijn', 'z', l, { side, at, from: 0, to: m ? 'h' : 'h - p', mitreTo: -m }, 'material');
    K.strut('kozijn', 'x', l, { side: -1, at: 'h', from: '-b / 2', to: 'b / 2', mitreFrom: m, mitreTo: -m }, 'material');
    if (!m) K.strut('kozijn', 'z', [[0, k], [q, k], [q, 'd'], [0, 'd']], { at: '-b / 2', from: 'h - p', to: `h - ${wrap(q)}`, count: 2, step: `b - ${wrap(q)}` }, 'material');
  });
  // The strip the leaf closes against.
  K.strut('aanslagdichting', 'z', [[RIM - 9 + 1, 0], [RIM - 1, 0], [RIM - 1, 3], [RIM - 9 + 1, 3]].map(([u, v]) => [u, `${k} + ${v} * 0.9`]), { at: `-b / 2 + ${q}`, from: 5, to: 'h - p' }, 'rubber');
  K.strut('aanslagdichting', 'z', [[RIM - 9 + 1, 0], [RIM - 1, 0], [RIM - 1, 3], [RIM - 9 + 1, 3]].map(([u, v]) => [u, `${k} + ${v} * 0.9`]), { side: -1, at: `b / 2 - ${wrap(q)}`, from: 5, to: 'h - p' }, 'rubber');
}
function innerDoor(K, build, { plate = false, handle = true, n = 3 } = {}) {
  innerFrame(K);
  turning(K, { x: '0', z: '5', w: 'bw', pivot: 'd' }, (o) => {
    build(o, ['d - t', 'd']);
    if (handle) doorHandle(K, [latch(o), `${o.z} + 1045`], sum(o.y, 'd - t'), sum(o.y, 'd'), WAY, { plate });
    hinges(K, hingeSide(o, 2), sum(o.y, 'd', 5), `${o.z} + 180`, `${o.z} + hw - 180`, { l: 89, n, r: 6.5 });
  });
}
const LEAF_SIZES = [[730, 2015], [830, 2015], [830, 2115], [880, 2115], [930, 2115], [830, 2315], [880, 2315], [930, 2315]];
const JAMBS = { hout: ['houten kozijn', 'timber frame', { material: MERANTI, staal: false, p: 67 }], staal: ['stalen kozijn', 'steel frame', { material: STEEL, staal: true, p: 50 }] };
const inner = ([dutch, english], rows, words, { of = ['hout', 'staal'], more = {} } = {}) => of.flatMap((j) => rows.map(([bw, hw, own = {}, [a, e] = []]) => type(`${dutch}${a ? ` ${a}` : ''} ${bw} x ${hw}, ${JAMBS[j][0]}`, `${english}${e ? ` ${e}` : ''} ${bw} x ${hw}, ${JAMBS[j][1]}`, { bw, hw, blad: MDF, t: 40, ...JAMBS[j][2], ...more, ...own }, [`${bw}x${hw}`, JAMBS[j][0], ...words], slug(`${bw}x${hw}${a ? `-${a}` : ''}-${j}`))));
const inside = (id, name, text, extra, build, types, more = {}) => door(id, name, text, [...INNER, ...extra], build, types, { code: '32.3', formulas: OVERALL, material: MDF, preview: types.find((t) => /^(880|930)x2315.*-hout$/.test(t.id))?.id, ...more });
const TOPS = ['binnendeur', 'kamerdeur', 'deur met kozijn'];
const rowsOf = (sizes, variants) => variants.flatMap(([a, e, own]) => sizes.map(([bw, hw]) => [bw, hw, own, [a, e]]));
const SOME = [[830, 2115], [880, 2315], [930, 2315]];
const INSIDE = [
  inside('binnendeur-vlak-kozijn', ['Vlakke binnendeur met kozijn', 'Flush interior door with frame'], ['Vlakke deur in een houten of stalen kozijn, stomp of opdek, met een ruitje als keuze.', 'Flush door in a timber or steel frame, square-edged or rebated, with a small pane as an option.'], [flag('opdek', 'Opdekdeur', 'Rebated leaf'), no('ruit', 'ruit', 'Ruitje', 'Vision panel')],
    (K) => innerDoor(K, (o, y) => { const at = y.map((v) => sum(o.y, v)); const [x, z] = [[`${o.x} - bw / 2`, `${o.x} + bw / 2`], [o.z, sum(o.z, 'hw')]];
      K.when('if(ruit, false, true)', () => K.pane('deurblad', o, x, at, z, 0, 'blad'));
      K.when('ruit', () => { K.strut('deurrand', 'z', flat('bw / 2 - 100', ...at), { at: x[0], from: z[0], to: z[1] }, 'blad'); K.strut('deurrand', 'z', flat('bw / 2 - 100', ...at), { side: -1, at: x[1], from: z[0], to: z[1] }, 'blad'); for (const [a, b] of [[z[0], sum(o.z, 1350)], [`${o.z} + hw - 200`, z[1]]]) K.strut('deurrand', 'x', flat(`${wrap(b)} - ${wrap(a)}`, ...at), { at: a, from: `${o.x} - 100`, to: `${o.x} + 100` }, 'blad'); const cell = { x: o.x, y: '0', z: sum(o.z, 1350) }; K.pane('ruit', cell, [`${o.x} - 100`, `${o.x} + 100`], [`${at[0]} + t / 2 - 3`, `${at[0]} + t / 2 + 3`], [cell.z, `${o.z} + hw - 200`], 12); for (const s of [0, 1]) K.ring('glaslat', cell, '200', 'hw - 1550', 0, flat(14, ...(s ? [`${at[0]} + t / 2 + 3`, sum(at[1], 4)] : [`${at[0]} - 4`, `${at[0]} + t / 2 - 3`])), 'blad', { mitre: true }); });
      K.when('opdek', () => { K.pane('opdekrand', o, [`${o.x} - bw / 2 - 12`, `${o.x} - bw / 2`], [sum(at[1], 1), sum(at[1], 14)], [sum(o.z, 1), sum(z[1], 12)], 0, 'blad'); K.pane('opdekrand', o, [`${o.x} + bw / 2`, `${o.x} + bw / 2 + 12`], [sum(at[1], 1), sum(at[1], 14)], [sum(o.z, 1), sum(z[1], 12)], 0, 'blad'); K.pane('opdekrand', o, x, [sum(at[1], 1), sum(at[1], 14)], [z[1], sum(z[1], 12)], 0, 'blad'); K.when('if(ruit, false, true)', () => K.pane('opdekrand', o, x, [at[1], sum(at[1], 14)], [sum(o.z, 1), z[1]], 0, 'blad')); }); }),
    inner(['Binnendeur', 'Interior door'], LEAF_SIZES.flatMap(([bw, hw], i) => [[bw, hw, { opdek: false }, ['stomp', 'square-edged']], ...(i % 2 ? [[bw, hw, { opdek: true }, ['opdek', 'rebated']]] : [])]), [...TOPS, 'vlakke deur', 'boarddeur']), { note: 'Een ruit past alleen bij een stompe deur.' }),
  inside('binnendeur-paneel', ['Paneeldeur met kozijn', 'Panelled interior door with frame'], ['Binnendeur met stijlen, regels en panelen of ruiten.', 'Interior door with stiles, rails and panels or panes.'], [MODEL([1, 2, 3, 5, 6])],
    (K) => innerDoor(K, (o, y) => modelLeaf(K, o, 'bw', 'hw', y, [1, 2, 3, 5, 6], { paint: 'blad', single: true, slim: true })),
    inner(['Paneeldeur', 'Panelled door'], rowsOf(SOME, [1, 2, 3, 5, 6].map((i) => [MODELS[i][0], MODELS[i][1], { model: i + 1 }])), [...TOPS, 'stijldeur'], { of: ['hout'] })),
  inside('binnendeur-glas', ['Glazen binnendeur met kozijn', 'Glass interior door with frame'], ['Deur van gehard glas met glasscharnieren en een slotkast.', 'Door of tempered glass with patch hinges and a lock case.'], [],
    (K) => innerDoor(K, (o, y) => { const at = [sum(o.y, 'd - t'), sum(o.y, 'd')]; K.pane('deurglas', o, [`${o.x} - bw / 2 + 2`, `${o.x} + bw / 2 - 2`], at, [o.z, sum(o.z, 'hw')], 0, 'glass'); for (const z of ['225', 'hw - 225']) K.box('glasscharnier', [`${o.x} - ${wrap('if(rechts, -1, 1)')} * (bw / 2 - 30) - 28`, `${o.x} - ${wrap('if(rechts, -1, 1)')} * (bw / 2 - 30) + 28`], [`${at[0]} - 10`, sum(at[1], 8)], [`${o.z} + ${z} - 45`, `${o.z} + ${z} + 45`], 'steel'); K.box('slotkast', [`${latch(o)} - 48`, `${latch(o)} + 48`], [`${at[0]} - 14`, sum(at[1], 14)], [`${o.z} + 940`, `${o.z} + 1110`], 'steel'); for (const [y0, y1, face] of [[less(at[0], 60), less(at[0], 14), -1], [sum(at[1], 14), sum(at[1], 60), 1]]) { K.knob('krukhals', [[y0, 0], [y0, 9], [y1, 9], [y1, 0]], [latch(o), `${o.z} + 1045`], 'steel'); K.strut('deurkruk', 'x', roundAt(`${o.z} + 1045`, face < 0 ? sum(y0, 8) : less(y1, 8), 9), { at: 0, from: `${latch(o)} - if(${WAY} > 0, 9, 130)`, to: `${latch(o)} + if(${WAY} > 0, 130, 9)` }, 'steel'); } }, { handle: false, n: 2 }),
    inner(['Glazen binnendeur', 'Glass door'], LEAF_SIZES.slice(1, 8).map(([bw, hw]) => [bw, hw]), [...TOPS, 'glasdeur', 'hardglazen deur'], { more: { t: 8, blad: STEEL } }), { preview: '930x2315-staal' }),
  inside('binnendeur-rooster', ['Binnendeur met rooster', 'Interior door with grille'], ['Binnendeur met vaste schoepen onderin of over de hele hoogte.', 'Interior door with fixed louvres at the foot or over the whole height.'], [flag('vol', 'Schoepen over de hele hoogte', 'Louvres over the whole height')],
    (K) => innerDoor(K, (o, y) => { K.when('vol', () => panelLeaf(K, o, 'bw', 'hw', y, [{ f: 0.45, kind: 'rooster' }, { f: 0.55, kind: 'rooster' }], { paint: 'blad', qs: 95, qt: 95, qb: 150, slats: 18 })); K.when('if(vol, false, true)', () => panelLeaf(K, o, 'bw', 'hw', y, [{ f: 0.2, kind: 'rooster' }, { f: 0.8, kind: P }], { paint: 'blad', qs: 95, qt: 95, qb: 120, slats: 8 })); }),
    inner(['Binnendeur', 'Interior door'], rowsOf([[730, 2015], [830, 2115], [880, 2315], [930, 2315]], [['met rooster onderin', 'with a grille at the foot', { vol: false }], ['met schoepen', 'louvred', { vol: true }]]), [...TOPS, 'louvredeur', 'ventilatierooster', 'meterkastdeur', 'bergingsdeur'])),
  inside('binnendeur-brandwerend', ['Brandwerende binnendeur met kozijn', 'Fire-rated interior door with frame'], ['Zware zelfsluitende deur met opschuimende strips, een deurdranger en als keuze een brandwerende ruit.', 'Heavy self-closing door with intumescent strips, a door closer and a fire-rated pane as an option.'], [{ name: 'w', symbol: 'w', kind: 'integer', unit: '1', role: 'fixed', names: T('Brandwerendheid in minuten', 'Fire resistance in minutes') }, flag('ruit', 'Brandwerende ruit', 'Fire-rated pane')],
    (K) => innerDoor(K, (o, y) => { const at = y.map((v) => sum(o.y, v)); K.when('if(ruit, false, true)', () => K.pane('deurblad', o, [`${o.x} - bw / 2`, `${o.x} + bw / 2`], at, [o.z, sum(o.z, 'hw')], 0, 'blad')); K.when('ruit', () => panelLeaf(K, o, 'bw', 'hw', y, [{ f: 1, kind: G }], { paint: 'blad', qs: 170, qt: 200, qb: 900, single: true }));
      for (const s of [-1, 1]) K.strut('schuimstrip', 'z', [[0, `${at[0]} + t / 2 - 8`], [1.5, `${at[0]} + t / 2 - 8`], [1.5, `${at[0]} + t / 2 + 8`], [0, `${at[0]} + t / 2 + 8`]], { side: s, at: `${o.x} + ${s} * bw / 2`, from: sum(o.z, 10), to: `${o.z} + hw - 10` }, 'rubber');
      const c = `${o.x} - if(rechts, -1, 1) * (bw / 2 - 200)`; K.box('dranger', [`${c} - 140`, `${c} + 140`], [at[1], sum(at[1], 52)], [`${o.z} + hw - 85`, `${o.z} + hw - 25`], 'zinc'); }, { plate: true, n: 4 }),
    inner(['Brandwerende deur', 'Fire door'], rowsOf([[930, 2115], [930, 2315], [1030, 2315]], [['30 minuten', '30 minutes', { w: 30, t: 54, ruit: false }], ['30 minuten met ruit', '30 minutes with pane', { w: 30, t: 54, ruit: true }], ['60 minuten', '60 minutes', { w: 60, t: 67, ruit: false }], ['60 minuten met ruit', '60 minutes with pane', { w: 60, t: 67, ruit: true }]]), [...TOPS, 'branddeur', 'WBDBO', 'EI30', 'EI60'], { more: { d: 139 } }), { note: 'De brandwerendheid hangt af van een beproefde combinatie van deur, kozijn en wand.' }),
  door('binnendeur-staallook', ['Stalen binnendeur met roeden', 'Steel interior door with glazing bars'], ['Slanke stalen deur met ruiten en roeden, met een vast zijlicht als keuze.', 'Slender steel door with panes and glazing bars, with a fixed side light as an option.'],
    [WIDE(1000, 700, 3000), HIGH(2400, 1900, 3200), ANGLE(), RIGHT, whole('m', 'm', 'Ruiten boven elkaar', 'Panes upwards', 4, 1, 8), whole('n', 'n', 'Ruiten naast elkaar', 'Panes across', 1, 1, 4), no('zij', 'zij', 'Vast zijlicht links', 'Fixed side light at the left'), wide('dx', 'b_d', 'Breedte deurvak', 'Width of the door bay', 930, 600, 1200), choice('material', 'Materiaal', 'Material', [STEEL, ALU, 'hout-eiken']), FIX('p', 'p', 'Breedte profiel', 'Face width'), FIX('d', 'd', 'Diepte profiel', 'Depth'), length('bw', 'b_v', 'Breedte vleugel', 'Leaf width'), length('hw', 'h_v', 'Hoogte vleugel', 'Leaf height'), length('zx', 'b_z', 'Breedte zijlicht', 'Width of the side light')],
    (K) => { K.ring('kozijn', { x: '0', y: '0', z: '0' }, 'b', 'h', 0, flat('p', 0, 'd'), 'material', { mitre: true, below: false });
      const lights = (o, w, h, n) => { K.ring('profiel', o, w, h, 0, flat('p', 2, 'd - 2'), 'material', { mitre: true }); const [iw, ih] = [`(${w} - 2 * p)`, `(${h} - 2 * p)`]; const x0 = `${o.x} - ${iw} / 2`; K.pane('ruit', o, [`${x0} - 6`, `${o.x} + ${iw} / 2 + 6`], [sum(o.y, 'd / 2 - 4'), sum(o.y, 'd / 2 + 4')], [`${o.z} + p - 6`, `${o.z} + ${h} - p + 6`], 6); for (const [a, c] of [['4', 'd / 2 - 4'], ['d / 2 + 4', 'd - 4']]) { K.strut('roede', 'x', [[-11, sum(o.y, a)], [11, sum(o.y, a)], [11, sum(o.y, c)], [-11, sum(o.y, c)]], { at: `${o.z} + p + ${ih} / m`, from: x0, to: `${o.x} + ${iw} / 2`, count: 'm - 1', step: `${ih} / m` }, 'material'); K.strut('roede', 'z', [[-11, sum(o.y, a, 1)], [11, sum(o.y, a, 1)], [11, sum(o.y, c, '-1')], [-11, sum(o.y, c, '-1')]], { at: `${x0} + ${iw} / ${n}`, from: `${o.z} + p`, to: `${o.z} + ${h} - p`, count: `${n} - 1`, step: `${iw} / ${n}` }, 'material'); } };
      K.when('zij', () => { K.strut('kozijn', 'z', flat('p', 0, 'd'), { at: '-b / 2 + p + zx', from: 0, to: 'h - p' }, 'material'); lights({ x: '-b / 2 + p + zx / 2', y: '0', z: '0' }, 'zx', '(h - p)', 'n'); });
      turning(K, { x: 'b / 2 - p - 3 - bw / 2', z: '6', w: 'bw', pivot: 'd' }, (o) => { lights(o, 'bw', 'hw', 'n'); hinges(K, hingeSide(o, 1), sum(o.y, 'd', 6), `${o.z} + 200`, `${o.z} + hw - 200`, { l: 110, r: 7 }); const x = `${o.x} + if(rechts, -1, 1) * (bw / 2 - p / 2)`; for (const [f, s] of [[0, -1], ['d', 1]]) { const y = sum(o.y, f, s * 45); K.strut('greep', 'z', roundAt(0, y, 8), { at: x, from: `${o.z} + 900`, to: `${o.z} + 1200` }, 'dark'); for (const z of [930, 1170]) K.knob('greephals', s < 0 ? [[y, 0], [y, 6], [sum(o.y, f, 2), 6], [sum(o.y, f, 2), 0]] : [[sum(o.y, f, '-2'), 0], [sum(o.y, f, '-2'), 6], [y, 6], [y, 0]], [x, `${o.z} + ${z}`], 'dark'); } }); },
    [[830, 2100, 3, 1], [930, 2100, 4, 1], [930, 2300, 4, 1], [1000, 2400, 4, 1], [1000, 2400, 4, 2], [1000, 2600, 5, 2], [1100, 2600, 5, 1], [1500, 2400, 4, 1, 930], [1800, 2400, 4, 1, 930], [2000, 2600, 5, 2, 1000], [2400, 2600, 5, 2, 1000]].map(([b, h, m, n, dx]) => type(`Staallook deur${dx ? ' met zijlicht' : ''} ${b} x ${h}, ${n * m} ruiten`, `Steel-look door${dx ? ' with side light' : ''} ${b} x ${h}, ${n * m} panes`, { b, h, m, n, zij: Boolean(dx), dx: dx ?? 930, material: STEEL, p: 40, d: 40 }, [`${b}x${h}`, 'taatsdeur', 'industriele deur', 'stalen deur', 'steellook'], `${b}x${h}-${n}x${m}${dx ? '-zijlicht' : ''}`)),
    { dark: true, code: '32.3', material: STEEL, preview: '1800x2400-1x4-zijlicht', formulas: [{ parameter: 'zx', expression: 'if(zij, max(b - 3 * p - dx, 150), 0)' }, { parameter: 'bw', expression: 'if(zij, b - 3 * p - max(b - 3 * p - dx, 150), b - 2 * p) - 6' }, { parameter: 'hw', expression: 'h - p - 9' }] }),
  door('schuifdeur-wandrail', ['Schuifdeur aan een wandrail', 'Sliding door on a wall rail'], ['Deur die met twee hangers en wielen aan een stalen rail voor de wand langs schuift.', 'Door that slides past the wall on a steel rail, with two hangers and wheels.'],
    [wide('bw', 'b_d', 'Breedte deurblad', 'Leaf width', 930, 600, 1500), wide('hw', 'h_d', 'Hoogte deurblad', 'Leaf height', 2150, 1900, 2800), { ...wide('open', 's', 'Opening', 'Opening', 0, 0, 100), kind: 'number', unit: '%' }, choice('blad', 'Materiaal deurblad', 'Leaf material', ['hout-eiken', PINE, MDF, STEEL]), { ...whole('model', 'm', 'Model (1 planken met Z, 2 panelen, 3 glas met roeden)', 'Model (1 planks with a Z, 2 panels, 3 glass with bars)', 1, 1, 3) }, FIX('t', 't', 'Dikte deurblad', 'Leaf thickness')],
    (K) => { const x = '(bw * -0.5)'; const o = { x, y: '0', z: '12' }; const y = ['0', 't']; const span = [`${x} - bw / 2`, `${x} + bw / 2`]; const top = '12 + hw';
      K.pose({ dx: 'bw * open / 100' }, () => {
      K.when('model == 1', () => { K.strut('plank', 'z', [[1.5, 't * 0.4'], ['bw / 6 - 1.5', 't * 0.4'], ['bw / 6 - 1.5', 't'], [1.5, 't']], { at: span[0], from: 12, to: top, count: 6, step: 'bw / 6' }, 'blad'); for (const [a, s] of [['12', 1], [top, -1], ['12 + hw / 2 - 60', 1]]) K.strut('regel', 'x', flat(120, 0, 't * 0.4'), { side: s, at: a, from: span[0], to: span[1] }, 'blad'); for (const z of ['132', '72 + hw / 2']) K.nodesOf(facing(`schoor-${z.length}`, [[[`${span[0]}`, z], [`${span[0]} + 130`, z], [span[1], `${z} + hw / 2 - 180`], [`${span[1]} - 130`, `${z} + hw / 2 - 180`]]], 0, 't * 0.4', 'hout-eiken').map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { name: 'material', expression: 'blad' } : i)) }))); });
      K.when('model == 2', () => panelLeaf(K, o, 'bw', 'hw', y, [{ f: 0.45, n: 2, kind: P }, { f: 0.55, n: 2, kind: P }], { paint: 'blad' })); K.when('model == 3', () => panelLeaf(K, o, 'bw', 'hw', y, range(4).map(() => ({ f: 0.25, kind: G })), { paint: 'blad', qs: 90, qt: 90, qb: 120, qm: 45, single: true }));
      });
      K.strut('rail', 'x', flat(1, 0, 1).map((_, i) => [[-20, 20, 20, -20][i], ['8', '8', '16', '16'][i]]), { at: `${top} + 75`, from: '-bw * 1 + 0', to: 'bw' }, 'dark');
      K.nodesOf(range(5).map((i) => knob(`afstandhouder-${i + 1}`, [[16, 0], [16, 11], ['t + 25', 11], ['t + 25', 0]], STEEL, { dx: `-bw + 60 + ${i} * (2 * bw - 120) / 4`, dz: `${top} + 75` })));
      K.pose({ dx: 'bw * open / 100' }, () => { for (const s of [-1, 1]) { const c = `${x} + ${s} * (bw / 2 - 110)`; K.box('hanger', [`${c} - 20`, `${c} + 20`], ['-6', '-0.5'], [`${top} - 260`, `${top} + 145`], 'dark'); K.knob('wiel', [[-0.4, 0], [-0.4, 42], [6, 42], [9, 35], [15, 35], [18, 42], [22, 42], [22, 0]], [c, `${top} + 130`], 'dark'); for (const z of [-60, -200]) K.knob('bout', [[-14, 0], [-14, 9], [-6.2, 11], [-6.2, 0]], [c, `${top} + ${z}`], 'steel'); }
      K.strut('greep', 'z', roundAt(0, -48, 10), { at: `${span[0]} + 70`, from: 900, to: 1200 }, 'dark'); for (const z of [925, 1175]) K.knob('greephals', [[-48, 0], [-48, 7], ['t * 0.4 - 0.5', 7], ['t * 0.4 - 0.5', 0]], [`${span[0]} + 70`, z], 'dark'); });
      for (const s of [-1, 1]) K.box('eindstop', [`${s} * (bw - 30) - 14`, `${s} * (bw - 30) + 14`], [0, 24], [`${top} + 96`, `${top} + 122`], 'dark');
      K.box('vloergeleider', [-25, 25], [3, 't - 3'], [0, 8], 'dark'); },
    [['planken', 'planks', 1, 'hout-eiken'], ['panelen', 'panels', 2, MDF], ['glas', 'glass', 3, STEEL], ['grenen planken', 'pine planks', 1, PINE]].flatMap(([a, e, model, blad]) => [[830, 2100], [930, 2150], [1030, 2300]].map(([bw, hw]) => type(`Schuifdeur ${a} ${bw} x ${hw}`, `Sliding door, ${e}, ${bw} x ${hw}`, { bw, hw, model, blad, t: 40 }, [`${bw}x${hw}`, 'loftdeur', 'barndeur', 'schuurdeur', 'schuifdeursysteem'], slug(`${bw}x${hw}-${a}`)))),
    { code: '32.3', material: 'hout-eiken', preview: '930x2150-planken' }),
  door('schuifdeur-in-wand', ['Schuifdeur in de wand', 'Pocket door'], ['Deur die in een metalen casco in de wand schuift; het casco is als keuze zichtbaar.', 'Door that slides into a metal casing within the wall; the casing can be shown.'],
    [wide('bw', 'b_d', 'Breedte deurblad', 'Leaf width', 930, 600, 1300), wide('hw', 'h_d', 'Hoogte deurblad', 'Leaf height', 2115, 1900, 2800), wide('w', 'w', 'Wanddikte', 'Wall thickness', 100, 90, 200), { ...wide('open', 's', 'Opening', 'Opening', 40, 0, 95), kind: 'number', unit: '%' }, yes('casco', 'casco', 'Casco tonen', 'Show the casing'), no('dubbel', 'dubbel', 'Twee deuren', 'Two doors'), MODEL([0, 1, 4]), choice('blad', 'Materiaal deurblad', 'Leaf material', [MDF, PINE, 'hout-eiken']), FIX('t', 't', 'Dikte deurblad', 'Leaf thickness')],
    (K) => { const y = ['w / 2 - t / 2', 'w / 2 + t / 2']; const go = 'open / 100 * bw';
      const leaf = (s) => { const o = { x: s > 0 ? '0' : '(0 - bw - 4)', y: '0', z: '8' }; modelLeaf(K, o, 'bw', 'hw', y, [0, 1, 4], { paint: 'blad', single: true, slim: true }); const x = s > 0 ? `${o.x} - bw / 2 + 45` : `${o.x} + bw / 2 - 45`; for (const f of [['w / 2 - t / 2 - 1.5', 'w / 2 - t / 2'], ['w / 2 + t / 2', 'w / 2 + t / 2 + 1.5']]) K.box('komgreep', [`${x} - 20`, `${x} + 20`], f, [975, 1125], 'steel'); };
      K.pose({ dx: go }, () => leaf(1)); K.when('dubbel', () => K.pose({ dx: `0 - ${go}` }, () => leaf(-1)));
      const near = 'if(dubbel, 0 - 5 * bw / 2 - 44, 0 - bw / 2)';
      const pocket = (s, edge) => { const at = (v) => `${edge} + ${s} * (${v})`; for (const f of [[0, 'w / 2 - t / 2 - 8'], ['w / 2 + t / 2 + 8', 'w']]) { K.strut('stijl', 'z', [[0, f[0]], [18, f[0]], [18, f[1]], [0, f[1]]], { side: s, at: edge, from: 0, to: 'hw + 14' }, 'white'); K.when('casco', () => { K.strut('casco', 'z', [[0, f[0]], [40, f[0]], [40, f[1]], [0, f[1]]], { side: s, at: at('20 + bw * 0.25'), from: 10, to: 'hw + 14', count: 3, step: `${s} * bw * 0.25` }, 'zinc'); K.strut('regel', 'x', [[0, f[0]], [18, f[0]], [18, `${f[0]} + 2`], [0, `${f[0]} + 2`]].map(([u, v]) => [u, f[0] ? `${v} + w / 2 - t / 2 - 10` : v]), { at: 300, from: s > 0 ? sum(edge, 18) : at('bw + 40'), to: s > 0 ? at('bw + 40') : less(edge, 18), count: 4, step: '(hw - 500) / 3' }, 'zinc'); }); }
        K.when('casco', () => K.strut('achterstijl', 'z', [[0, 0], [30, 0], [30, 'w'], [0, 'w']], { side: s, at: at('bw + 40'), from: 0, to: 'hw + 74' }, 'zinc')); };
      pocket(1, '(bw / 2)'); K.when('dubbel', () => pocket(-1, '(0 - 3 * bw / 2 - 4)'));
      K.when('if(dubbel, false, true)', () => { K.strut('sluitstijl', 'z', [[0, 0], [30, 0], [30, 'w / 2 - t / 2 - 4'], [18, 'w / 2 - t / 2 - 4'], [18, 'w / 2 + t / 2 + 4'], [30, 'w / 2 + t / 2 + 4'], [30, 'w'], [0, 'w']], { at: '0 - bw / 2 - 30', from: 0, to: 'hw + 14' }, 'white'); });
      for (const f of [[0, 'w / 2 - t / 2 - 8'], ['w / 2 + t / 2 + 8', 'w']]) K.strut('bovendorpel', 'x', [[0, f[0]], [30, f[0]], [30, f[1]], [0, f[1]]], { at: 'hw + 14', from: 'if(dubbel, 0 - 3 * bw / 2 - 4, 0 - bw / 2 - 30)', to: 'bw / 2 + 18' }, 'white');
      const y0 = 'w / 2 - 17'; K.strut('looprail', 'x', [[34, sum(y0, 34)], [0, sum(y0, 34)], [0, sum(y0, 22)], [2, sum(y0, 22)], [2, sum(y0, 32)], [32, sum(y0, 32)], [32, sum(y0, 2)], [2, sum(y0, 2)], [2, sum(y0, 12)], [0, sum(y0, 12)], [0, y0], [34, y0]], { at: 'hw + 26', from: near, to: '3 * bw / 2 + 40' }, 'net'); },
    [...[0, 1, 4].flatMap((i) => [[830, 2115], [930, 2115], [930, 2315]].map(([bw, hw]) => [bw, hw, i, false])), [830, 2315, 1, true], [930, 2315, 4, true], [1030, 2400, 4, true]].map(([bw, hw, i, dubbel]) => type(`Schuifdeur in de wand${dubbel ? ', dubbel' : ''}, ${MODELS[i][0]}, ${bw} x ${hw}`, `Pocket door${dubbel ? ', double' : ''}, ${MODELS[i][1]}, ${bw} x ${hw}`, { bw, hw, model: i + 1, dubbel, blad: MDF, t: 40 }, [`${bw}x${hw}`, 'inbouwschuifdeur', 'pocketdeur', 'casco schuifdeur', ...(dubbel ? ['en-suite', 'kamer en suite'] : [])], slug(`${bw}x${hw}-${MODELS[i][0]}${dubbel ? '-dubbel' : ''}`))),
    { code: '32.3', material: MDF, preview: '930x2115-vier-panelen' }),
  door('klapdeur-saloon', ['Saloondeuren', 'Saloon doors'], ['Twee halfhoge klapdeuren met schoepen, die naar beide kanten open zwaaien.', 'Two half-height louvred doors that swing both ways.'],
    [WIDE(1000, 700, 1800), wide('hw', 'h_d', 'Hoogte deuren', 'Height of the doors', 1100, 700, 1600), wide('z', 'z', 'Hoogte boven de vloer', 'Height above the floor', 450, 100, 700), slope('open', 'β', 'Openingshoek', 'Opening angle', 0, 0, 90), choice('blad', 'Materiaal', 'Material', [PINE, 'hout-eiken', MDF]), FIX('t', 't', 'Dikte deuren', 'Leaf thickness'), length('bw', 'b_d', 'Breedte per deur', 'Width of each leaf')],
    (K) => { for (const s of [-1, 1]) { K.strut('stijl', 'z', [[0, 0], [30, 0], [30, 100], [0, 100]], { side: -s, at: `${s} * b / 2`, from: 0, to: 'z + hw + 200' }, 'blad'); turning(K, { x: `${s} * (bw / 2 + 4)`, z: 'z', w: 'bw', pivot: '50', hand: s < 0 ? 'false' : 'true' }, (o) => { panelLeaf(K, o, 'bw', 'hw', ['50 - t / 2', '50 + t / 2'], [{ f: 0.4, kind: P }, { f: 0.6, kind: 'rooster' }], { paint: 'blad', qs: 65, qt: 90, qb: 90, qm: 65, slats: 11 }); K.strut('bomerscharnier', 'z', roundAt(0, sum(o.y, 50), 7), { at: `${o.x} + ${s} * (bw / 2 + 7)`, from: `${o.z} + 90`, to: `${o.z} + 190`, runs: 2, runStep: 'hw - 280' }, 'brass'); }); } },
    [[800, 900], [900, 1000], [1000, 1100], [1200, 1100], [1400, 1200]].flatMap(([b, hw]) => [[PINE, 'grenen', 'pine'], ['hout-eiken', 'eiken', 'oak']].map(([blad, a, e]) => type(`Saloondeuren ${b} x ${hw}, ${a}`, `Saloon doors ${b} x ${hw}, ${e}`, { b, hw, blad, t: 30 }, [`${b}x${hw}`, 'klapdeuren', 'cafedeuren', 'westerndeuren'], `${b}x${hw}-${a}`))),
    { code: '32.3', material: PINE, formulas: [{ parameter: 'bw', expression: '(b - 60 - 36) / 2' }], preview: '1000x1100-grenen' }),
  door('tuinpoortdeur', ['Tuinpoortdeur', 'Garden gate door'], ['Houten poortdeur van planken op een frame, tussen twee palen, met gehengen en een grendelslot.', 'Timber gate of planks on a frame between two posts, with strap hinges and a latch.'],
    [WIDE(1000, 800, 1500), HIGH(1900, 900, 2400), ANGLE(110), RIGHT, whole('n', 'n', 'Aantal planken', 'Number of planks', 7, 4, 12), yes('boog', 'boog', 'Bovenregel verhoogd in het midden', 'Top raised in the middle'), choice('blad', 'Materiaal', 'Material', ['hout-loof', PINE, MERANTI]), FIX('p', 'p', 'Dikte palen', 'Post size'), length('b1', 'b_t', 'Breedte met palen', 'Width with posts')],
    (K) => { for (const s of [-1, 1]) { K.strut('paal', 'z', flat('p', 0, 'p'), { side: s, at: `${s} * (b / 2 + 8)`, from: 0, to: 'h + 60' }, 'blad'); K.strut('paalkap', 'z', flat('p + 16', -8, 'p + 8').map(([u, v]) => [`${u} - 8`, v]), { side: s, at: `${s} * (b / 2 + 8)`, from: 'h + 60', to: 'h + 78' }, 'zinc'); }
      turning(K, { x: '0', z: '50', w: 'b', pivot: 'p / 2', into: 1 }, (o) => { const y = (v) => sum(o.y, 'p / 2 - 32', v); const h = '(h - 50)'; const w = 'b / n';
        range(12).forEach((i) => K.when(`n > ${i}`, () => { const c = `${o.x} - b / 2 + ${i} * ${w}`; const u = `((${i} + 0.5) / n * 2 - 1)`; K.strut('plank', 'z', [[1.5, y(0)], [`${w} - 1.5`, y(0)], [`${w} - 1.5`, y(18)], [1.5, y(18)]], { at: c, from: o.z, to: `${o.z} + ${h} - if(boog, 160 * ${u} * ${u}, 0)` }, 'blad'); }));
        for (const [z, s] of [['60', 1], [`${h} / 2`, 1], [`${h} - 280`, 1]]) K.strut('regel', 'x', [[0, y(18)], [95, y(18)], [95, y(46)], [0, y(46)]], { side: s, at: sum(o.z, z), from: `${o.x} - b / 2 + 30`, to: `${o.x} + b / 2 - 30` }, 'blad');
        for (const z of ['95', `${h} - 245`]) { K.strut('geheng', 'x', [[0, y(-5)], [38, y(-5)], [38, y(-0.5)], [0, y(-0.5)]], { at: `${o.z} + ${z}`, from: `${o.x} - b / 2 + if(rechts, b - 450, 0)`, to: `${o.x} - b / 2 + if(rechts, b, 450)` }, 'zinc'); K.strut('scharnierpen', 'z', roundAt(0, y(-3), 8), { at: hingeSide({ x: o.x }, 0).replace('bw', 'b').replace(' / 2 + 0', ' / 2 + 4'), from: `${o.z} + ${z} - 12`, to: `${o.z} + ${z} + 50` }, 'zinc'); }
        const x = `${o.x} + if(rechts, -1, 1) * (b / 2 - 70)`; K.box('grendelplaat', [`${x} - 24`, `${x} + 24`], [y(-4), y(-0.5)], [`${o.z} + ${h} / 2 + 20`, `${o.z} + ${h} / 2 + 220`], 'dark'); K.knob('ring', [[y(-34), 0], [y(-34), 26], [y(-26), 30], [y(-18), 26], [y(-18), 12], [y(-4), 10], [y(-4), 0]], [x, `${o.z} + ${h} / 2 + 150`], 'dark'); K.strut('schuifgrendel', 'x', roundAt(`${o.z} + ${h} / 2 + 130`, y(58), 9), { at: 0, from: `${x} - 110`, to: `${x} + 110` }, 'zinc'); K.box('grendelhuis', [`${x} - 50`, `${x} + 50`], [y(46), y(70)], [`${o.z} + ${h} / 2 + 114`, `${o.z} + ${h} / 2 + 146`], 'zinc'); }); },
    [['hardhout', 'hardwood', 'hout-loof'], ['vuren', 'softwood', PINE]].flatMap(([a, e, blad]) => [[900, 1800, 6], [1000, 1800, 7], [1000, 1900, 7], [1000, 2000, 7], [1200, 1900, 8], [1000, 1000, 7]].map(([b, h, n]) => type(`Tuinpoortdeur ${b} x ${h}, ${a}`, `Garden gate ${b} x ${h}, ${e}`, { b, h, n, blad, p: 90, boog: h > 1800 }, [`${b}x${h}`, 'tuindeur', 'poortdeur', 'schuttingdeur', 'tuinhek'], `${b}x${h}-${a}`))),
    { material: 'hout-loof', formulas: [{ parameter: 'b1', expression: 'b + 16 + 2 * p' }], preview: '1000x1900-hardhout' }),
];

// --- Windows of another shape ----------------------------------------------------------------------------------------
Kit.prototype.shaped = function shaped(nodes, base, paint) {
  const put = PAINT[paint] ? { name: 'material', text: PAINT[paint] } : { name: 'material', expression: paint };
  if (COLOUR[paint]) this.colours[base] = COLOUR[paint];
  this.used[base] = (this.used[base] ?? 0) + 1;
  this.nodesOf(nodes.flat(9).map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? put : i)) })));
};
/** A flat part of any outline, seen from the front in x and z, or from above in x and y. */
Kit.prototype.face = function face(base, l, y0, t, paint) { this.shaped(facing(`${base}-${(this.used[base] ?? 0) + 1}`, l, y0, t, STEEL), base, paint); };
Kit.prototype.deck = function deck(base, l, z0, t, paint) { this.shaped(upright(`${base}-${(this.used[base] ?? 0) + 1}`, l, z0, t, STEEL), base, paint); };
const STEPS = 24;
/** The outline of an arched opening, `o` within the outside; its foot lies at height `foot`. */
const vault = (o, foot, half_, centre = 'zc') => { const rr = `(R - ${wrap(o)})`; return [[`0 - ${half_(o)}`, foot], [half_(o), foot], ...range(STEPS + 1).slice(...(centre === '0' ? [1, -1] : [])).map((i) => `${Math.cos((i * Math.PI) / STEPS).toFixed(5)} * ${half_(o)}`).map((x) => [x, `${centre} + sqrt(max(${rr} * ${rr} - (${x}) * (${x}), 0))`])]; };
const back = (l) => l.toReversed();
function archedFrame(K, half_, foot, centre) {
  const v = (o, z = foot(o)) => vault(o, z, half_, centre);
  K.face('kozijn', [v('0'), back(v('p'))], 0, `d - ${DEEP}`, 'material');
  K.face('kozijn', [v('0'), back(v('p - r'))], `d - ${DEEP}`, DEEP, 'material');
  for (const y of [`d - ${DEEP - 4}`, `d - ${DEEP} + g`]) K.face('ruit', [v('p - r + 4')], y, 4, 'glass');
  K.face('afstandhouder', [v('p - r + 6'), back(v('p - 5'))], `d - ${DEEP - 8}`, 'g - 8', 'spacer');
  K.face('glaslat', [v('p - r'), back(v('p'))], `d - ${DEEP - 4} + g`, `${DEEP - 4} - g`, 'material');
}
const DORMER = [1, 2, 3, 4];
const bays = (K, h) => { mullion(K, '-b / 2 + p + bv + pm / 2', { n: 'n - 1', s: 'bv + pm', to: `${h} - p` }); DORMER.forEach((k, i) => K.when(`n > ${i}`, () => bay(K, `k${k}`, { x: `-b / 2 + p + bv / 2 + ${i} * (bv + pm)`, z: 'p' }, 'bv', `${h} - 2 * p`))); };
const SPECIAL = [
  win('raam-segmentboog', ['Raam met segmentboog', 'Window with segmental arch'], ['Houten kozijn met vast glas en een flauw gebogen of halfronde bovenkant.', 'Timber frame with fixed glass and a shallow or semicircular arched head.'],
    [WIDE(1000, 500, 2400), HIGH(1800, 1300, 3200), wide('f', 'f', 'Pijl van de boog', 'Rise of the arch', 150, 60, 250), ...RECIPE, length('R', 'R', 'Straal', 'Radius'), length('zc', 'z_c', 'Hoogte middelpunt', 'Height of the centre')],
    (K) => { archedFrame(K, (o) => `(b / 2 - ${wrap(o)})`, (o) => o); K.strut('weldorpel', 'x', [[0, -28], [12, -28], [26, 0], [0, 0]], { at: 'p - 40', from: '-b / 2 + 10', to: 'b / 2 - 10' }, 'material'); },
    [[600, 1400, 100], [800, 1500, 120], [800, 1800, 120], [900, 1600, 130], [1000, 1800, 150], [1000, 2100, 150], [1200, 1800, 180], [1200, 2100, 180], [1500, 1800, 220], [1800, 2100, 250]].map(([b, h, f]) => { const { q, t, ...v } = SYSTEMS.hout[2]; return type(`Raam met segmentboog ${b} x ${h}`, `Segmental arch window ${b} x ${h}`, { b, h, f, ...v }, [`${b}x${h}`, 'toograam', 'getoogd raam', 'boogkozijn', 'steektoog'], `${b}x${h}`); }),
    { code: '31.21', formulas: [R, { parameter: 'R', expression: '((b / 2) * (b / 2) + f * f) / (2 * f)' }, { parameter: 'zc', expression: 'h - ((b / 2) * (b / 2) + f * f) / (2 * f)' }], preview: '1000x1800' }),
  win('raam-halfrond', ['Halfrond raam', 'Half-round window'], ['Raam in de vorm van een halve cirkel, met stralende roeden als keuze.', 'Window in the shape of a half circle, with radiating glazing bars as an option.'],
    [WIDE(1200, 700, 3000), yes('roeden', 'roeden', 'Stralende roeden', 'Radiating bars'), ...RECIPE, length('R', 'R', 'Straal', 'Radius')],
    (K) => { archedFrame(K, (o) => `(if(${o} > 0, sqrt((R - ${wrap(o)}) * (R - ${wrap(o)}) - ${wrap(o)} * ${wrap(o)}), R))`, (o) => o, '0');
      K.when('roeden', () => { const y = [`d - ${DEEP + 14}`, `d - ${DEEP - 4}`]; const hub = '(0.3 * R)'; const arc = (r) => range(17).map((i) => (i * Math.PI) / 16).map((a) => [`${Math.cos(a).toFixed(5)} * ${r}`, `p + ${Math.sin(a).toFixed(5)} * ${r}`]); K.face('roede', [[...arc(`(${hub} + 12)`), ...back(arc(`(${hub} - 12)`))]], y[0], 18, 'material'); for (const a of [45, 90, 135]) { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; const n = (v) => v.toFixed(5); const at = (r, u) => [`${n(c)} * (${r}) + ${n(-s * u)}`, `p + ${n(s)} * (${r}) + ${n(c * u)}`]; const end = `(sqrt((R - p + 3) * (R - p + 3) - p * p * ${n(c * c)}) - p * ${n(s)})`; K.face('roede', [[at(`${hub} + 10`, -11), at(end, -11), at(end, 11), at(`${hub} + 10`, 11)]], `${y[0]} + 1`, 17, 'material'); } }); },
    [800, 1000, 1200, 1400, 1500, 1600, 1800, 2000, 2400].flatMap((b) => [[true, 'met roeden', 'with bars'], [false, 'zonder roeden', 'without bars']].slice(0, b % 400 ? 1 : 2).map(([roeden, a, e]) => { const { q, t, ...v } = SYSTEMS.hout[2]; return type(`Halfrond raam ${b}, ${a}`, `Half-round window ${b}, ${e}`, { b, roeden, ...v }, [`b${b}`, 'lunet', 'waaierraam', 'halve cirkel', 'bovenlicht'], slug(`${b}-${a}`)); })),
    { code: '31.21', formulas: [R, { parameter: 'R', expression: 'b / 2' }], preview: '1200-met-roeden' }),
  win('kozijn-hoekraam', ['Hoekraam', 'Corner window'], ['Twee kozijnen die op een hoek van het gebouw tegen een hoekstijl sluiten.', 'Two frames that meet at a corner post on the corner of a building.'],
    [wide('b1', 'b_1', 'Breedte voorkant', 'Width at the front', 1500, 500, 3000), wide('b2', 'b_2', 'Breedte zijkant', 'Width at the side', 900, 500, 3000), HIGH(1500, 500, 2700), fill('k1', 'voorkant', 'at the front', 0), fill('k2', 'zijkant', 'at the side', 1), ...RECIPE, ...LEAF],
    (K) => { const one = (b, k) => { frame(K, { b }); bay(K, k, { x: '0', z: 'p' }, `(${b} - 2 * p)`, '(h - 2 * p)'); }; K.pose({ dx: 'd + b1 / 2' }, () => one('b1', 'k1')); K.pose({ dy: 'd + b2 / 2', swing: -90 }, () => one('b2', 'k2')); K.strut('hoekstijl', 'z', [[3, 0], ['d', 0], ['d', 'd'], [0, 'd'], [0, 3]], { at: 0, from: 0, to: 'h' }, 'material'); },
    ['hout', 'kunststof', 'aluminium'].flatMap((s) => [[1200, 600, 1200], [1500, 900, 1500], [1800, 900, 1500], [2400, 1200, 1500], [1500, 1500, 2100]].map(([b1, b2, h]) => type(`Hoekraam ${b1} + ${b2} x ${h}, ${SYSTEMS[s][0]}`, `Corner window ${b1} + ${b2} x ${h}, ${SYSTEMS[s][1]}`, { b1, b2, h, ...SYSTEMS[s][2] }, [`${b1}x${b2}x${h}`, 'hoekkozijn', 'hoekraam', ...SYSTEMS[s][3]], `${b1}x${b2}x${h}-${s}`))),
    { formulas: [R], preview: '1500x900x1500-hout' }),
  win('kozijn-erker', ['Erker', 'Bay window'], ['Uitbouw met een breed kozijn aan de voorkant en twee schuine of haakse zijkanten, met een plat dak.', 'Projecting bay with a wide frame at the front and two slanting or square sides, with a flat roof.'],
    [WIDE(2400, 1500, 4500), wide('s', 's', 'Breedte zijkozijn', 'Width of the side frames', 700, 450, 1500), HIGH(1800, 1000, 2600), whole('n', 'n', 'Vakken aan de voorkant', 'Bays at the front', 3, 1, 4), ...DORMER.map((k, i) => fill(`k${k}`, `voorkant ${k}`, `at the front ${k}`, i === 1 ? 1 : 0)), fill('ks', 'zijkanten', 'at the sides', 0), slope('hoek', 'α', 'Hoek van de zijkanten', 'Angle of the sides', 45, 25, 90), wide('hd', 'h_d', 'Hoogte dakrand', 'Height of the roof edge', 250, 120, 500), ...RECIPE, ...LEAF, PM, ...BAYS, length('e', 'e', 'Maat van de hoekstijl', 'Size of the corner post'), length('fb', 'b_v', 'Breedte kozijn aan de voorkant', 'Width of the front frame')],
    (K) => { const [c, n] = ['cos(hoek)', 'sin(hoek)'];
      const plan = (over, deep = '0') => { const x = `(b / 2 + (e + s) * ${c} + ${over} * ${n})`; const y = `((e + s) * ${n} - ${over} * ${c})`; const f = `(b / 2 + ${over} * tan(hoek / 2))`; return [[`0 - ${f}`, `0 - ${over}`], [f, `0 - ${over}`], [x, sum(y, deep)], [`0 - ${x}`, sum(y, deep)]]; };
      K.deck('plaat', [plan(35)], 0, 40, 'material'); K.pose({ dz: 40 }, () => { K.pose({}, () => { frame(K, { b: 'fb' }); mullion(K, '-fb / 2 + p + bv + pm / 2', { n: 'n - 1', s: 'bv + pm' }); DORMER.forEach((k, i) => K.when(`n > ${i}`, () => bay(K, `k${k}`, { x: `-fb / 2 + p + bv / 2 + ${i} * (bv + pm)`, z: 'p' }, 'bv', '(h - 2 * p)'))); });
        for (const s of [-1, 1]) K.pose({ dx: `${s} * (b / 2 + (e + s / 2) * ${c})`, dy: `(e + s / 2) * ${n}`, swing: `${s} * hoek` }, () => { frame(K, { b: 's' }); bay(K, 'ks', { x: '0', z: 'p' }, '(s - 2 * p)', '(h - 2 * p)'); });
        for (const s of [-1, 1]) { const l = [['b / 2', 0], [`b / 2 + e * ${c}`, `e * ${n}`], ['b / 2 - e', 'd'], ['b / 2 - e', 0]]; K.deck('hoekstijl', [(s > 0 ? l : l.map(([x, y]) => [`0 - (${x})`, y]).toReversed())], 0, 'h', 'material'); } });
      K.deck('dakrand', [plan(60)], 'h + 40', 'hd', 'white'); K.deck('daktrim', [plan(72)], 'h + 40 + hd', 12, 'zinc'); K.deck('daktrim', [plan(66)], 'h + 40 + hd - 45', 45, 'zinc'); },
    [[1800, 500, 1500, 2, 45], [2400, 700, 1800, 3, 45], [3000, 700, 1800, 3, 45], [3000, 900, 2100, 4, 45], [2400, 600, 1800, 3, 60], [3000, 700, 2100, 4, 60], [2400, 600, 1800, 3, 90], [3000, 800, 2100, 4, 90], [2100, 600, 1500, 2, 30]].map(([b, s, h, n, hoek]) => type(`Erker ${b} x ${h}, zijkanten ${hoek} graden`, `Bay window ${b} x ${h}, sides at ${hoek} degrees`, { b, s, h, n, hoek, ...SYSTEMS.hout[2], d: 114 }, [`${b}x${h}`, 'uitbouw', 'driezijdige erker', 'erkerkozijn'], `${b}x${h}-${hoek}`)),
    { formulas: [R, MID, { parameter: 'e', expression: 'd * tan(hoek / 2)' }, { parameter: 'fb', expression: 'b - 2 * d * tan(hoek / 2)' }, { parameter: 'bv', expression: '(b - 2 * d * tan(hoek / 2) - 2 * p - (n - 1) * pm) / n' }], preview: '2400x1800-45', note: 'De borstwering en de dakopbouw horen er niet bij.' }),
  win('kozijn-dakkapel', ['Dakkapelkozijn', 'Dormer frame'], ['Laag en breed kozijn met zijstijlen voor de wangen, een boeideel erboven en een loodslabbe eronder.', 'Low, wide frame with side posts for the cheeks, a fascia above and a lead apron below.'],
    [WIDE(2400, 1200, 6000), HIGH(1300, 800, 1800), whole('n', 'n', 'Aantal vakken', 'Number of bays', 3, 1, 4), ...DORMER.map((k, i) => fill(`k${k}`, `vak ${k}`, `bay ${k}`, i % 2 ? 0 : 1)), wide('hb', 'h_b', 'Hoogte boeideel', 'Height of the fascia', 250, 120, 400), ...RECIPE, ...LEAF, PM, ...BAYS],
    (K) => { frame(K); bays(K, 'h'); for (const s of [-1, 1]) { K.strut('zijstijl', 'z', flat(90, 0, 'd + 20'), { side: -s, at: `${s} * (b / 2 + 90)`, from: 0, to: 'h' }, 'material'); K.strut('zijwang', 'z', flat(18, -4, 200), { side: -s, at: `${s} * (b / 2 + 110)`, from: 0, to: 'h' }, 'white'); }
      K.strut('boeideel', 'x', flat('hb', -62, -44), { at: 'h', from: '-b / 2 - 150', to: 'b / 2 + 150' }, 'white'); K.strut('regelwerk', 'x', flat('hb - 40', -44, 'd'), { at: 'h', from: '-b / 2 - 110', to: 'b / 2 + 110' }, 'panel'); K.strut('daktrim', 'x', [[-42, -72], [8, -72], [8, -30], [0, -30], [0, -62], [-42, -62]], { at: 'h + hb', from: '-b / 2 - 160', to: 'b / 2 + 160' }, 'spacer');
      K.strut('loodslabbe', 'x', [[0, 'd'], [-3, 'd'], [-3, -4], [-152, -128], [-150, -130], [0, -6]], { at: 0, from: '-b / 2 - 150', to: 'b / 2 + 150' }, 'zinc'); },
    ['hout', 'kunststof'].flatMap((s) => [[1500, 1200, 2], [2000, 1300, 2], [2400, 1300, 3], [3000, 1300, 3], [3600, 1300, 4], [4200, 1400, 4], [5000, 1400, 4]].map(([b, h, n]) => type(`Dakkapelkozijn ${b} x ${h}, ${n} vakken, ${SYSTEMS[s][0]}`, `Dormer frame ${b} x ${h}, ${n} bays, ${SYSTEMS[s][1]}`, { b, h, n, ...SYSTEMS[s][2] }, [`${b}x${h}`, 'kozijn dakkapel', 'koekoek', ...SYSTEMS[s][3]], `${b}x${h}-${s}`))),
    { formulas: [R, MID, BV], preview: '2400x1300-hout' }),
  win('raam-staal-roeden', ['Stalen raam met roeden', 'Steel window with glazing bars'], ['Slank stalen raam met ruiten in een raster en een uitzetraampje als keuze.', 'Slender steel window with a grid of panes and a small vent as an option.'],
    [WIDE(1500, 500, 4000), HIGH(1800, 500, 3600), whole('n', 'n', 'Ruiten naast elkaar', 'Panes across', 3, 1, 8), whole('m', 'm', 'Ruiten boven elkaar', 'Panes upwards', 4, 1, 8), yes('klep', 'klep', 'Uitzetraampje', 'Vent'), choice('material', 'Materiaal', 'Material', [STEEL, ALU]), FIX('p', 'p', 'Breedte profiel', 'Face width'), FIX('d', 'd', 'Diepte profiel', 'Depth'), FIX('g', 'g', 'Dikte glas', 'Glass thickness'), length('cw', 'b_r', 'Breedte ruit', 'Pane width'), length('ch', 'h_r', 'Hoogte ruit', 'Pane height')],
    (K) => { const o = { x: '0', y: '0', z: '0' }; K.ring('kozijn', o, 'b', 'h', 0, [[0, 0], ['p', 0], ['p', 8], [8, 8], [8, 'd'], [0, 'd']], 'material', { mitre: true }); K.pane('ruit', o, ['-b / 2 + 14', 'b / 2 - 14'], [10, '10 + g'], [14, 'h - 14'], 'p - 14'); K.ring('stopverf', o, 'b', 'h', 8, [[0, '10 + g'], ['p - 10', '10 + g'], [0, '20 + g']], 'material', { mitre: true });
      const T_ = (w, y) => [[-w, y], [w, y], [w, 9.5], [-w, 9.5]]; const rib = (y) => [[-3, '10.5 + g'], [3, '10.5 + g'], [3, y], [-3, y]];
      for (const l of [T_(11, 0.5), rib('d')]) K.strut('roede', 'z', l, { at: '-b / 2 + p / 2 + cw', from: 'p', to: 'h - p', count: 'n - 1', step: 'cw' }, 'material'); for (const l of [T_(11, 0), rib('d - 1')]) K.strut('roede', 'x', l, { at: 'p / 2 + ch', from: '-b / 2 + p', to: 'b / 2 - p', count: 'm - 1', step: 'ch' }, 'material');
      K.when('if(klep, if(n > 1, m > 2, false), false)', () => { const v = { x: 'if(round(n / 2) * 2 == n, 0, cw / 2)', y: '0', z: '0' }; const z = '(p / 2 + round(m / 2 - 0.1) * ch)'; K.ring('klepraam', { ...v, z }, '(2 * cw + 20)', '(ch + 20 - 10)', 0, [[0, -14], [26, -14], [26, -2], [0, -2]], 'material', { mitre: true }); K.strut('uitzetter', 'x', [[`${z} + 5`, 'd + 2'], [`${z} + 19`, 'd + 2'], [`${z} + 19`, 'd + 8'], [`${z} + 5`, 'd + 8']], { at: 0, from: `${v.x} - 110`, to: `${v.x} + 110` }, 'steel'); }); },
    [[600, 900, 2, 3], [900, 1200, 2, 3], [1000, 1500, 3, 4], [1200, 1200, 3, 3], [1200, 1800, 3, 5], [1500, 1800, 3, 4], [1800, 1500, 4, 3], [2000, 2000, 4, 4], [2400, 1800, 5, 4], [3000, 2400, 6, 5]].map(([b, h, n, m]) => type(`Stalen raam ${b} x ${h}, ${n * m} ruiten`, `Steel window ${b} x ${h}, ${n * m} panes`, { b, h, n, m, g: 6, material: STEEL, p: 32, d: 38 }, [`${b}x${h}`, 'staalkozijn', 'industrieel raam', 'stalen kozijn', 'fabrieksraam'], `${b}x${h}-${n}x${m}`)),
    { dark: true, material: STEEL, formulas: [{ parameter: 'cw', expression: '(b - p) / n' }, { parameter: 'ch', expression: '(h - p) / m' }], preview: '1500x1800-3x4' }),
];

// --- Glass -----------------------------------------------------------------------------------------------------------------
const pane = (id, name, text, parameters, build, types, more) => complete(id, name, text, 'IfcPlate', parameters, build, types, { material: GLASS, code: '31.2', ...more });
const SPAN = [WIDE(1000, 200, 3200), HIGH(1200, 200, 3200)];
const sheetAt = (K, y, t, inset = '0', paint = 'glass', base = 'ruit') => K.pane(base, {}, [`-b / 2 + ${inset}`, `b / 2 - ${inset}`], [y, `${wrap(y)} + ${wrap(t)}`], [inset, `h - ${inset}`], 0, paint);
const comma = (v) => String(v).replace('.', ',');
const GLAZING = [
  pane('beglazing-isolerend', ['Isolerend glas met afstandhouder', 'Insulating glass unit with spacer'], ['Dubbel of drievoudig glas met afstandhouders, droogmiddel en een randafdichting.', 'Double or triple glazing with spacers, desiccant and an edge seal.'],
    [...SPAN, ...[['g1', 'g_1', 'Buitenste ruit', 'Outer pane'], ['s1', 's_1', 'Buitenste spouw', 'Outer cavity'], ['g2', 'g_2', 'Tweede ruit', 'Second pane'], ['s2', 's_2', 'Binnenste spouw', 'Inner cavity'], ['g3', 'g_3', 'Derde ruit', 'Third pane']].map(([a, s, n, e]) => ({ ...size(a, s, n, e), minimum: 0 })), length('d', 'd', 'Totale dikte', 'Overall thickness')],
    (K) => { const gap = (y, s) => { K.ring('afstandhouder', { x: '0', z: '0' }, 'b', 'h', 0, [[8, sum(y, 0.3)], [15, sum(y, 0.3)], [15, `${wrap(y)} + ${s} - 0.3`], [8, `${wrap(y)} + ${s} - 0.3`]], 'spacer', { mitre: true }); K.ring('randafdichting', { x: '0', z: '0' }, 'b', 'h', 0, flat(8, y, `${wrap(y)} + ${s}`), 'rubber', { mitre: true }); }; sheetAt(K, '0', 'g1'); gap('g1', 's1'); sheetAt(K, 'g1 + s1', 'g2'); K.when('g3 > 0', () => { gap('g1 + s1 + g2', 'max(s2, 6)'); sheetAt(K, 'g1 + s1 + g2 + s2', 'max(g3, 1)'); }); },
    [[4, 6, 4], [4, 9, 4], [4, 12, 4], [4, 14, 4], [4, 15, 4], [4, 16, 4], [4, 18, 4], [4, 20, 4], [5, 15, 4], [5, 16, 5], [6, 12, 6], [6, 15, 4], [6, 16, 4], [8, 15, 5], [10, 15, 4], [4, 8, 4, 8, 4], [4, 10, 4, 10, 4], [4, 12, 4, 12, 4], [4, 14, 4, 14, 4], [4, 15, 4, 15, 4], [4, 16, 4, 16, 4], [4, 18, 4, 18, 4], [6, 12, 4, 12, 4], [6, 14, 4, 14, 6]].map((v) => { const triple = v.length > 3; return type(`${triple ? 'Drievoudig' : 'Dubbel'} glas ${v.join('-')}`, `${triple ? 'Triple' : 'Double'} glazing ${v.join('-')}`, { g1: v[0], s1: v[1], g2: v[2], s2: v[3] ?? 0, g3: v[4] ?? 0 }, [v.join('-'), v.join('/'), ...(triple ? ['HR+++', 'triple glas'] : ['HR++', 'isolatieglas', 'thermopane'])], v.join('-')); }),
    { formulas: [{ parameter: 'd', expression: 'g1 + s1 + g2 + s2 + g3' }], preview: '4-16-4', lod: 400, note: 'De opbouw staat van buiten naar binnen.' }),
  pane('beglazing-enkel', ['Enkel, gehard en gelaagd glas', 'Single, tempered and laminated glass'], ['Glasplaat uit een stuk, of twee platen met folie ertussen.', 'Glass sheet in one piece, or two sheets with interlayers.'],
    [...SPAN, FIX('g1', 'g_1', 'Buitenste plaat', 'Outer sheet'), { ...size('f', 'f', 'Dikte folie', 'Interlayer thickness'), minimum: 0 }, { ...size('g2', 'g_2', 'Binnenste plaat', 'Inner sheet'), minimum: 0 }, length('d', 'd', 'Totale dikte', 'Overall thickness')],
    (K) => { sheetAt(K, '0', 'g1'); K.when('g2 > 0', () => { sheetAt(K, 'g1', 'max(f, 0.1)', '0', 'glass', 'folie'); sheetAt(K, 'g1 + f', 'max(g2, 1)'); }); },
    [...[3, 4, 5, 6, 8, 10].map((g) => type(`Floatglas ${g} mm`, `Float glass ${g} mm`, { g1: g, f: 0, g2: 0 }, [`${g} mm`, 'enkel glas', 'blank glas', 'vensterglas'], `float-${g}`)), ...[6, 8, 10, 12, 15].map((g) => type(`Gehard glas ${g} mm`, `Tempered glass ${g} mm`, { g1: g, f: 0, g2: 0 }, [`${g} mm`, 'veiligheidsglas', 'ESG'], `gehard-${g}`)), ...[[3, 1], [3, 2], [4, 1], [4, 2], [4, 4], [5, 2], [5, 4], [6, 2], [6, 4], [8, 2], [8, 4], [10, 4]].map(([g, n]) => type(`Gelaagd glas ${g}${g}.${n}`, `Laminated glass ${g}${g}.${n}`, { g1: g, f: Number((n * 0.38).toFixed(2)), g2: g }, [`${g}${g}.${n}`, `${g}${g}/${n}`, 'letselveilig glas', 'doorvalveilig', 'VSG'], `gelaagd-${g}${g}-${n}`))],
    { formulas: [{ parameter: 'd', expression: 'g1 + f + g2' }], preview: 'gelaagd-44-2', note: 'De tint van de folie is alleen voor de tekening.' }),
  pane('beglazing-brandwerend', ['Brandwerend glas', 'Fire-resistant glass'], ['Glasplaten met lagen ertussen die bij brand opschuimen, met een beschermde rand.', 'Sheets of glass with layers between them that foam up in a fire, with a protected edge.'],
    [...SPAN, whole('n', 'n', 'Aantal glasplaten', 'Number of glass sheets', 3, 2, 8), FIX('t', 't', 'Dikte glasplaat', 'Sheet thickness'), FIX('s', 's', 'Dikte tussenlaag', 'Interlayer thickness'), length('d', 'd', 'Totale dikte', 'Overall thickness')],
    (K) => { range(8).forEach((i) => K.when(`n > ${i}`, () => sheetAt(K, `${i} * (t + s)`, 't'))); range(7).forEach((i) => K.when(`n > ${i + 1}`, () => sheetAt(K, `${i + 1} * t + ${i} * s`, 's', '0', 'glass', 'tussenlaag'))); K.ring('randband', { x: '0', z: '0' }, '(b + 2)', '(h + 2)', 0, flat(1, 0, 'd'), 'spacer', { mitre: true }); },
    [[2, 3, 1.5], [3, 3, 1.5], [4, 3, 1.5], [5, 3, 1.5], [6, 3, 1.5], [8, 3, 1.5], [2, 5, 3], [2, 6, 6], [3, 5, 6], [4, 5, 6]].map(([n, t, s]) => { const d = n * t + (n - 1) * s; return type(`Brandwerend glas ${comma(d)} mm, ${n} platen`, `Fire-resistant glass ${d} mm, ${n} sheets`, { n, t, s }, [`${comma(d)} mm`, 'brandglas', 'EI-glas', 'EW-glas', 'WBDBO'], slug(`${n}x${t}-${s}`)); }),
    { formulas: [{ parameter: 'd', expression: 'n * t + (n - 1) * s' }], lod: 400, note: 'De brandwerendheid volgt uit een beproeving van glas en kozijn samen.' }),
  pane('beglazing-roeden', ['Isolerend glas met roeden', 'Insulating glass with glazing bars'], ['Dubbel glas met een raster van geplakte roeden, met of zonder afstandhouder ertussen.', 'Double glazing with a grid of bonded glazing bars, with or without spacer bars between the panes.'],
    [...SPAN, whole('n', 'n', 'Ruiten naast elkaar', 'Panes across', 2, 1, 6), whole('m', 'm', 'Ruiten boven elkaar', 'Panes upwards', 3, 1, 8), flag('w', 'Afstandhouder in de spouw', 'Spacer bars in the cavity'), FIX('f', 'f', 'Breedte roede', 'Bar width'), FIX('u', 'u', 'Dikte roede', 'Bar projection'), choice('material', 'Materiaal roede', 'Bar material', [MERANTI, PVC, ALU])],
    (K) => { sheetAt(K, '0', '4'); sheetAt(K, '20', '4'); K.ring('afstandhouder', { x: '0', z: '0' }, 'b', 'h', 0, flat(7, 4.3, 19.7).map(([u, v]) => [`${u} + 8`, v]), 'spacer', { mitre: true }); K.ring('randafdichting', { x: '0', z: '0' }, 'b', 'h', 0, flat(8, 4, 20), 'rubber', { mitre: true });
      const oval = (y, s) => { const l = [['0 - f / 2', y], ['f / 2', y], ['f / 2', `${y} ${s} 0.4 * u`], ['f / 5', `${y} ${s} u`], ['0 - f / 5', `${y} ${s} u`], ['0 - f / 2', `${y} ${s} 0.4 * u`]]; return s === '+' ? l : l.toReversed(); };
      for (const [y, s] of [['0', '-'], ['24', '+']]) { K.strut('roede', 'z', oval(y, s), { at: '-b / 2 + b / n', from: 15, to: 'h - 15', count: 'n - 1', step: 'b / n' }, 'material'); K.strut('roede', 'x', oval(y, s), { at: 'h / m', from: '-b / 2 + 15', to: 'b / 2 - 15', count: 'm - 1', step: 'h / m' }, 'material'); }
      K.when('w', () => { K.strut('spouwroede', 'z', flat('f * 0.7', 6, 18).map(([u, v]) => [`${u} - f * 0.35`, v]), { at: '-b / 2 + b / n', from: 15, to: 'h - 15', count: 'n - 1', step: 'b / n' }, 'spacer'); K.strut('spouwroede', 'x', flat('f * 0.7', 6, 18).map(([u, v]) => [`${u} - f * 0.35`, v]), { at: 'h / m', from: '-b / 2 + 15', to: 'b / 2 - 15', count: 'm - 1', step: 'h / m' }, 'spacer'); }); },
    [[MERANTI, 'hout', 'timber', 25, 14], [PVC, 'kunststof', 'plastic', 26, 10], [ALU, 'aluminium', 'aluminium', 20, 8]].flatMap(([material, a, e, f, u]) => [[true, 'Wiener roede', 'with spacer bars'], [false, 'plakroede', 'bonded only']].flatMap(([w, c, x]) => [f, f + 20].map((width) => type(`${c[0].toUpperCase()}${c.slice(1)} ${width} mm, ${a}`, `Glazing bar ${width} mm, ${e}, ${x}`, { w, f: width, u, material }, [`${width} mm`, 'roedeverdeling', 'kruisroede', 'roeden'], slug(`${c}-${width}-${a}`))))),
    { lod: 350 }),
];

// --- Ironmongery --------------------------------------------------------------------------------------------------------------
const FITTING = [FOLDER, 'windows', '31.2', 'IfcDiscreteAccessory', 'staal-rvs', 400];
const DOORFIT = [FOLDER, 'windows', '31.3', 'IfcDiscreteAccessory', 'staal-rvs', 400];
const circleAt = (x, z, r, n = 20) => range(n).map((i) => (i * 2 * Math.PI) / n).map((a) => [`${x} + ${(Math.cos(a)).toFixed(5)} * ${r}`, `${z} + ${(Math.sin(a)).toFixed(5)} * ${r}`]);
const hole = (...a) => circleAt(...a).toReversed();
/** A plate from -b/2 to b/2 and z0 to z1 with rounded corners. */
const round4 = (x0, x1, z0, z1, r) => [[x1, z1, 1, 1, 0], [x0, z1, -1, 1, 1], [x0, z0, -1, -1, 2], [x1, z0, 1, -1, 3]].flatMap(([x, z, sx, sz, k]) => range(5).map((i) => ((k + i / 4) * Math.PI) / 2).map((a) => [`${x} - ${wrap(sx * r)} + ${(Math.cos(a) * r).toFixed(3)}`, `${z} - ${wrap(sz * r)} + ${(Math.sin(a) * r).toFixed(3)}`]));
/** The outline of a profile cylinder, the middle of its round part at (x, z). */
const euro = (x, z, e = 0) => [...range(15).map((i) => (-54 + (i * 288) / 14) * (Math.PI / 180)).map((a) => [`${x} + ${(Math.cos(a) * (8.5 + e)).toFixed(3)}`, `${z} + ${(Math.sin(a) * (8.5 + e)).toFixed(3)}`]), ...range(7).map((i) => Math.PI + (i * Math.PI) / 6).map((a) => [`${x} + ${(Math.cos(a) * (5 + e)).toFixed(3)}`, `${z} - 19.5 + ${(Math.sin(a) * (5 + e)).toFixed(3)}`])];
const screwAt = (id, x, z, y, paint = 'steel', r = 4) => knob(id, [[y, 0], [`${y} + 0.6`, r], [`${y} + 2`, r], [`${y} + 2`, 0]], paint, { dx: x, dz: z });
const LONG = (v, a, z, nlName = 'Lengte', enName = 'Length') => wide('l', 'l', nlName, enName, v, a, z);
const HARDWARE = [
  ware(FITTING, 'paumelle', ['Paumelle', 'Lift-off hinge'], ['Scharnier uit twee delen: het bovenste deel is van de pen te lichten.', 'Hinge in two parts: the upper part lifts off the pin.'], [size('h', 'h', 'Hoogte', 'Height'), size('b', 'b', 'Breedte geopend', 'Width when open'), size('t', 't', 'Dikte blad', 'Leaf thickness'), size('d', 'd', 'Diameter knoop', 'Knuckle diameter'), slope('open', 'β', 'Hoek tussen de bladen', 'Angle between the leaves', 0, 0, 90)],
    [...both((s, i) => { const [z0, z1] = i ? [0, 'h / 2 - 1'] : ['h / 2 + 1', 'h']; const l = [['d / 4', z0], ['b / 2 - 6', z0], ['b / 2', `${wrap(z0)} + 6`], ['b / 2', `${wrap(z1)} - 6`], ['b / 2 - 6', z1], ['d / 4', z1]]; 
      return [set(`blad-plaats-${i + 1}`, { swing: i ? 180 : '0 - open' }, facing(`blad-${i + 1}`, [l, ...[[-0.11, 0.3], [0.13, 0.7]].map(([u, v]) => hole(`b / 4 + d / 8 + ${u} * b`, `${wrap(z0)} + ${v} * h / 2`, 3))], 0, 't', 'steel')), can(`knoop-${i + 1}`, z0, z1, 'd', 'steel')]; }), can('ring', 'h / 2 - 1', 'h / 2 + 1', 'd - 1', 'brass'), ...both((s, i) => post(`dop-${i + 1}`, i ? [[0, 0], [0, 'd / 2 - 1'], [-3, 'd / 4'], [-4, 0]].toReversed() : [['h', 0], ['h', 'd / 2 - 1'], ['h + 3', 'd / 4'], ['h + 4', 0]], 'steel'))],
    sized(['Paumelle', 'Lift-off hinge'], ['h', 'b', 't', 'd'], [[80, 60, 2, 10], [80, 80, 2.5, 13], [89, 89, 2.5, 13], [89, 89, 3, 15], [89, 100, 3, 14], [89, 125, 3, 14], [89, 150, 3, 14], [100, 100, 3, 16], [110, 80, 3, 14], [110, 110, 3, 16], [125, 90, 3, 16], [125, 125, 4, 18], [140, 100, 3.5, 18], [150, 150, 4, 20]], ['scharnier', 'deurscharnier', 'kogelstiftpaumelle']), { read: false }),
  ware(FITTING, 'espagnolet', ['Espagnolet', 'Espagnolette bolt'], ['Stang over de hele hoogte van een raam of deur, die met een kruk of knop boven en onder sluit.', 'Rod over the whole height of a window or door, that locks at the top and foot by a handle or knob.'], [LONG(1500, 700, 3000), size('d', 'd', 'Diameter stang', 'Rod diameter'), whole('n', 'n', 'Aantal geleiders', 'Number of guides', 4, 2, 8), flag('knop', 'Met knop', 'With a knob')],
    [bar('stang', [[0, 0], [0, 'l']], 'd', 'steel', { dy: '-14' }), facing('kast', [round4(-22, 22, '0.45 * l - 70', '0.45 * l + 70', 8)], -28, 28, 'steel'), knob('hals', [[-58, 0], [-58, 7], [-28, 9], [-28, 0]], 'steel', { dz: '0.45 * l' }),
      set('kruk-plaats', { countX: 'if(knop, 0, 1)' }, bar('kruk', [[0, 12], [0, -8], [0, -118]], 13, 'steel', { dy: -54, dz: '0.45 * l' })), set('knop-plaats', { countX: 'if(knop, 1, 0)' }, knob('knop', [[-84, 0], [-84, 14], [-78, 22], [-68, 24], [-60, 18], [-56, 8], [-56, 0]], 'steel', { dz: '0.45 * l' })),
      set('geleider-plaats', { countZ: 'n', stepZ: '(l - 160) / (n - 1)', dz: 80 }, facing('geleiderplaat', [round4(-24, 24, -10, 10, 5)], -3, 3, 'steel'), box('geleider', [-11, 11], ['-14 - d / 2 - 3', -3], [-7, 7], 'steel'), both((s, i) => screwAt(`schroef-${i + 1}`, s * 17, 0, -5))),
      ...both((s, i) => facing(`sluitplaat-${i + 1}`, [round4(-20, 20, i ? 0 : 'l - 28', i ? 28 : 'l', 4)], -3.1, 3, 'zinc'))],
    [[12, false], [14, false], [16, false], [12, true], [14, true], [16, true]].flatMap(([d, knop]) => [1200, 2100].map((l) => type(`Espagnolet Ø${d} x ${l}, met ${knop ? 'knop' : 'kruk'}`, `Espagnolette bolt Ø${d} x ${l}, with ${knop ? 'knob' : 'handle'}`, { l, d, knop, n: l > 1500 ? 5 : 4 }, [`Ø${d}`, 'pompespagnolet', 'raamsluiting', 'stangsluiting'], `d${d}-${l}-${knop ? 'knop' : 'kruk'}`))), { read: false }),
  ware(FITTING, 'raamuitzetter', ['Raamuitzetter', 'Casement stay'], ['Platte arm met gaten die over een pen valt en een raam op een kier houdt.', 'Flat arm with holes that drops over a pin and holds a window ajar.'], [LONG(300, 160, 500), size('b', 'b', 'Breedte arm', 'Arm width'), whole('n', 'n', 'Aantal gaten', 'Number of holes', 4, 2, 8), size('t', 't', 'Dikte arm', 'Arm thickness')],
    [upright('arm', [round4('0 - l / 2', 'l / 2', '0 - b / 2', 'b / 2', 6)], 14, 't', 'steel'), set('gat-plaats', { countX: 'n', stepX: '(l - 120) / n', dx: '0 - l / 2 + 60' }, can('gat', '14 + t', '14 + t + 0.4', 9, 'black')), upright('voetplaat', [round4('l / 2 - 38', 'l / 2 + 10', -16, 16, 5)], 0, 4, 'steel'), can('scharnierpen', 4, '18 + t', 9, 'steel', { dx: 'l / 2 - 14' }), upright('penplaat', [round4('0 - l / 2 + 32', '0 - l / 2 + 88', -12, 12, 5)], 0, 4, 'steel'), can('pen', 4, '24 + t', 8, 'steel', { dx: '0 - l / 2 + 60' }), post('handknop', [['14 + t', 0], ['14 + t', 7], ['22 + t', 5], ['30 + t', 10], ['36 + t', 7], ['37 + t', 0]], 'steel', { dx: '0 - l / 2 + 14' })],
    sized(['Raamuitzetter', 'Casement stay'], ['l', 'b', 't'], [[200, 18, 4], [250, 18, 4], [250, 20, 5], [300, 18, 4], [300, 20, 5], [350, 20, 5], [400, 20, 5], [400, 25, 5]], ['uitzetijzer', 'raamhaak', 'windhaak', 'pennenuitzetter']), { read: false, note: 'De arm ligt plat; z = 0 is het vlak van de dorpel.' }),
  ware(FITTING, 'raamboompje', ['Raamboompje', 'Casement fastener'], ['Draaigreep met een neus die achter een sluitplaatje of haak op het kozijn valt.', 'Turning handle with a nose that catches behind a keep on the frame.'], [LONG(95, 70, 140, 'Lengte greep', 'Handle length'), size('b', 'b', 'Breedte plaat', 'Plate width'), size('h', 'h', 'Hoogte plaat', 'Plate height'), slope('open', 'β', 'Stand van de greep', 'Position of the handle', 0, 0, 90)],
    [facing('plaat', [round4('0 - b / 2', 'b / 2', '0 - h / 2', 'h / 2', 5)], -4, 4, 'steel'), ...both((s, i) => screwAt(`schroef-${i + 1}`, 0, `${s} * (h / 2 - 9)`, -5.5)), knob('as', [[-30, 0], [-30, 9], [-26, 11], [-8, 11], [-4, 13], [-4, 0]], 'steel'), set('greep-plaats', { lean: 'open' }, bar('greep', [[0, 0], [0, -20], [0, '0 - l']], 13, 'steel', { dy: -26 }), facing('neus', [[[-6, -7], [40, -5], [44, 0], [40, 6], [-6, 8]]], -20, 9, 'steel')), facing('sluitplaat', [round4(36, 60, -26, 26, 4)], -4, 4, 'steel'), box('haak', [36.5, 48], [-24, -4], [-22, -10], 'steel')],
    sized(['Raamboompje', 'Casement fastener'], ['l', 'b', 'h'], [[80, 18, 55], [90, 18, 60], [95, 20, 60], [100, 20, 65], [110, 22, 70], [120, 24, 75]], ['raamsluiting', 'boompje', 'raamkruk']), { read: false }),
  ware(FITTING, 'raamgrendel', ['Schuifgrendel', 'Slide bolt'], ['Ronde schuif op een plaat met een schietkom, voor een deur of raam.', 'Round bolt on a plate with a keep, for a door or window.'], [LONG(120, 60, 600), size('d', 'd', 'Diameter schuif', 'Bolt diameter'), size('b', 'b', 'Breedte plaat', 'Plate width'), wide('uit', 'u', 'Uitgeschoven', 'Extension', 25, 0, 40)],
    [facing('plaat', [round4('0 - b / 2', 'b / 2', 0, 'l', 4)], -2.5, 2.5, 'zinc'), bar('schuif', [[0, 'uit - 12'], [0, 'l + uit']], 'd', 'steel', { dy: '-2.5 - d / 2 - 1' }), ...[0.12, 0.72].map((f, i) => sideways(`beugel-${i + 1}`, [[[-2.5, `${f} * l`], [-2.5, `${f} * l + 14`], ['-6.5 - d', `${f} * l + 14`], ['-6.5 - d', `${f} * l`]]], '0 - d / 2 - 4', 'd + 8', 'zinc')), knob('knop', [['-26 - d', 0], ['-26 - d', 6], ['-20 - d', 8], ['-14 - d', 5], ['-2.5 - d / 2', 4], ['-2.5 - d / 2', 0]], 'steel', { dz: '0.45 * l + uit' }), facing('schietplaat', [round4('0 - b / 2', 'b / 2', 'l + 12', 'l + 44', 4)], -2.5, 2.5, 'zinc'), sideways('schietkom', [[[-2.5, 'l + 20'], [-2.5, 'l + 36'], ['-6.5 - d', 'l + 36'], ['-6.5 - d', 'l + 20']]], '0 - d / 2 - 4', 'd + 8', 'zinc')],
    sized(['Schuifgrendel', 'Slide bolt'], ['l', 'd', 'b'], [[60, 8, 28], [80, 8, 30], [100, 10, 34], [120, 10, 38], [150, 12, 40], [200, 14, 45], [250, 16, 50], [300, 16, 50], [400, 16, 50]], ['grendel', 'rolgrendel', 'deurgrendel', 'schuif']), { read: false }),
  ware(DOORFIT, 'deurkruk-schild', ['Deurkruk op langschild', 'Lever handle on long plate'], ['Twee krukken op een lang schild, met een gat voor een cilinder of een sleutel, of een vrij-bezetknop.', 'Two levers on a long plate, with a hole for a cylinder or a key, or a privacy turn.'], [size('h', 'h', 'Hoogte schild', 'Plate height'), size('b', 'b', 'Breedte schild', 'Plate width'), size('pc', 'p_c', 'Afstand kruk tot slotgat', 'Distance from lever to keyhole'), wide('t', 't', 'Dikte deur', 'Door thickness', 40, 30, 90), LONG(130, 90, 160, 'Lengte kruk', 'Lever length'), { ...whole('gat', 'g', 'Gat (1 cilinder, 2 sleutel, 3 vrij-bezet, 4 blind)', 'Hole (1 cylinder, 2 key, 3 privacy, 4 blank)', 1, 1, 4) }],
    [...both((s, i) => { const y = i ? ['0 - t / 2 - 8', 8] : ['t / 2', 8]; const face = (v) => (i ? `0 - t / 2 - ${v}` : `t / 2 + ${v}`); const k = i + 1; const pin = (a, b, r) => (i ? [[face(b), 0], [face(b), r], [face(a), r], [face(a), 0]] : [[face(a), 0], [face(a), r], [face(b), r], [face(b), 0]]); const top = '0.32 * h'; const plateWith = (name, n, inner) => set(`${name}-plaats-${k}`, { countX: `if(gat == ${n}, 1, 0)` }, facing(`schild-${name}-${k}`, [round4('0 - b / 2', 'b / 2', `${top} - h`, top, 6), ...inner], y[0], y[1], 'steel'));
      return [plateWith('cilinder', 1, [euro(0, '0 - pc', 0.3).toReversed()]), plateWith('sleutel', 2, [[...circleAt(0, '0 - pc', 4.5, 12).slice(10), ...circleAt(0, '0 - pc', 4.5, 12).slice(0, 9), [-1.8, '0 - pc - 14'], [1.8, '0 - pc - 14']].toReversed()]), plateWith('vrij', 3, []), plateWith('blind', 4, []),
        set(`draaiknop-plaats-${k}`, { countX: 'if(gat == 3, 1, 0)' }, knob(`draaiknop-${k}`, pin(8, i ? 11 : 26, i ? 9 : 8), 'steel', { dz: '0 - pc' })), knob(`hals-${k}`, pin(8, 50, 9.5), 'steel'), bar(`kruk-${k}`, [[-9, 0], ['l', 0]], 19, 'steel', { dy: face(50) }), ...both((q, j) => screwAt(`schroef-${k}-${j + 1}`, 0, j ? `${top} - h + 12` : `${top} - 12`, i ? '0 - t / 2 - 9.5' : 't / 2 + 7.5'))]; }), box('krukstift', [-4, 4], ['0 - t / 2 - 40', 't / 2 + 40'], [-4, 4], 'zinc')],
    [[236, 41, 72, 'cilinder', 'cylinder', 1], [236, 41, 55, 'cilinder', 'cylinder', 1], [245, 45, 92, 'cilinder', 'cylinder', 1], [220, 40, 56, 'sleutel', 'key', 2], [185, 40, 56, 'sleutel', 'key', 2], [185, 40, 63, 'vrij-bezet', 'privacy', 3], [220, 40, 57, 'vrij-bezet', 'privacy', 3], [185, 40, 55, 'blind', 'blank', 4], [220, 40, 55, 'blind', 'blank', 4], [250, 50, 72, 'veiligheid', 'security', 1], [250, 50, 92, 'veiligheid', 'security', 1]].map(([h, b, pc, a, e, gat]) => type(`Deurkruk op schild ${h} x ${b}, ${a}${gat < 4 ? ` ${pc}` : ''}`, `Lever on plate ${h} x ${b}, ${e}${gat < 4 ? ` ${pc}` : ''}`, { h, b, pc, gat }, [`PC${pc}`, 'deurschild', 'langschild', 'deurbeslag', 'krukstel'], slug(`${h}x${b}-${a}-${pc}`))), { read: false, note: 'De as van de kruk ligt op z = 0; de deur zelf is niet getekend.' }),
  ware(DOORFIT, 'cilinder', ['Profielcilinder', 'Profile cylinder'], ['Cilinder voor een insteekslot, met sleutels, een draaiknop of maar een kant.', 'Cylinder for a mortice lock, with keys, a turn or one side only.'], [size('a', 'a', 'Maat buitenkant', 'Outer length'), { ...size('c', 'c', 'Maat binnenkant', 'Inner length'), minimum: 0 }, flag('knop', 'Met draaiknop', 'With a turn')],
    [facing('huis-buiten', [euro(0, 0)], '0 - a', 'a - 5', 'brass'), facing('huis-binnen', [euro(0, 0)], 5, 'max(c, 10) - 5', 'brass'), box('brug', [-4.5, 4.5], [-5, 5], [-24, -14], 'brass'), knob('meenemer', [[-4.6, 0], [-4.6, 8], [4.6, 8], [4.6, 0]], 'zinc'), box('meenemernok', [-4, 4], [-4.5, 4.5], [6, 15], 'zinc'), knob('kern', [['0 - a - 1.5', 0], ['0 - a - 1.5', 6.5], ['0 - a', 6.5], ['0 - a', 0]], 'steel'), box('sleutelhals', [-1.1, 1.1], ['0 - a - 12', '0 - a - 1.4'], [-4, 4], 'steel'), sideways('sleutelgreep', [round4('0 - a - 36', '0 - a - 12', -11, 11, 7), [['0 - a - 32', -3], ['0 - a - 32', 3], ['0 - a - 26', 3], ['0 - a - 26', -3]]], -1.2, 2.4, 'steel'), set('knop-plaats', { countX: 'if(knop, 1, 0)' }, knob('knop', [['max(c, 10)', 0], ['max(c, 10)', 8], ['max(c, 10) + 8', 8], ['max(c, 10) + 9', 14], ['max(c, 10) + 26', 14.5], ['max(c, 10) + 28', 12], ['max(c, 10) + 28', 0]], 'steel'))],
    [[30, 30], [30, 35], [30, 40], [30, 45], [30, 50], [35, 35], [35, 40], [35, 45], [40, 40], [40, 45], [40, 50], [45, 45], [50, 50], [55, 55], [60, 60]].map(([a, c]) => type(`Profielcilinder ${a}/${c}`, `Profile cylinder ${a}/${c}`, { a, c, knop: false }, [`${a}/${c}`, `${a}-${c}`, 'dubbele cilinder', 'eurocilinder', 'veiligheidscilinder'], `${a}-${c}`)).concat([[30, 30], [30, 40], [35, 35]].map(([a, c]) => type(`Knopcilinder ${a}/${c}`, `Turn cylinder ${a}/${c}`, { a, c, knop: true }, [`${a}/${c}`, 'knopcilinder', 'draaiknopcilinder'], `knop-${a}-${c}`)), [30, 35, 40].map((a) => type(`Halve cilinder ${a}/10`, `Half cylinder ${a}/10`, { a, c: 10, knop: false }, [`${a}/10`, 'halve cilinder', 'enkele cilinder'], `half-${a}`))), { read: false }),
  ware(DOORFIT, 'insteekslot', ['Insteekslot', 'Mortice lock'], ['Slotkast met een voorplaat, een dagschoot, een nachtschoot, een krukgat en een cilindergat.', 'Lock case with a forend, a latch, a dead bolt, a follower and a cylinder hole.'], [size('dm', 'd_m', 'Doornmaat', 'Backset'), size('pc', 'p_c', 'Afstand kruk tot slotgat', 'Distance from follower to keyhole'), size('h', 'h', 'Hoogte voorplaat', 'Forend height'), size('b', 'b', 'Breedte voorplaat', 'Forend width'), wide('uit', 'u', 'Nachtschoot uitgeschoven', 'Dead bolt extension', 14, 0, 20)],
    [facing('kast', [[['0 - dm - 25', '0 - pc - 45'], [-0.1, '0 - pc - 45'], [-0.1, 45], ['0 - dm - 25', 45]], euro('0 - dm', '0 - pc', 0.4).toReversed(), [['0 - dm - 4', -4], ['0 - dm + 4', -4], ['0 - dm + 4', 4], ['0 - dm - 4', 4]].toReversed(), hole('0 - dm', 24, 3.5, 12), hole('0 - dm', -24, 3.5, 12)], -7, 14, 'zinc'),
      sideways('voorplaat', [round4('0 - b / 2', 'b / 2', '0 - pc / 2 - h / 2', '0 - pc / 2 + h / 2', 9), ...both((s) => hole(0, `0 - pc / 2 + ${s} * (h / 2 - 12)`, 2.6, 12))], 0, 3, 'steel'), upright('dagschoot', [[[-10, -5.5], [3, -5.5], [15, 4], [15, 5.5], [-10, 5.5]]], -2, 32, 'steel'), box('nachtschoot', [-12, '3 + uit'], [-5.5, 5.5], ['0 - pc - 6', '0 - pc + 30'], 'steel')],
    sized(['Insteekslot', 'Mortice lock'], ['dm', 'pc', 'h', 'b'], [[50, 55, 235, 20], [50, 72, 235, 20], [55, 72, 235, 20], [55, 72, 235, 24], [60, 72, 235, 20], [65, 72, 235, 20], [65, 72, 265, 24], [80, 72, 265, 24], [50, 63, 174, 20], [50, 56, 174, 20], [30, 92, 245, 24], [35, 92, 245, 24], [45, 92, 265, 24]], ['deurslot', 'cilinderslot', 'dag- en nachtslot', 'slotkast', 'doornmaat']), { read: false, note: 'De eerste maat is de doornmaat, de tweede de afstand van kruk tot slotgat.' }),
  ware(DOORFIT, 'sluitplaat-deur', ['Sluitplaat voor een deurslot', 'Strike plate'], ['Plaat in het kozijn met gaten voor de dagschoot en de nachtschoot en een lip.', 'Plate in the frame with holes for the latch and the dead bolt, and a lip.'], [size('h', 'h', 'Hoogte', 'Height'), size('b', 'b', 'Breedte', 'Width'), size('t', 't', 'Dikte', 'Thickness'), wide('u', 'u', 'Lengte lip', 'Lip length', 14, 5, 40)],
    [facing('plaat', [round4('0 - b / 2', 'b / 2', '0 - h / 2', 'h / 2', 4), ...[['0.10', '0.3'], ['-0.28', '-0.05']].map(([z0, z1]) => [[-5.5, `${z0} * h`], [6.5, `${z0} * h`], [6.5, `${z1} * h`], [-5.5, `${z1} * h`]].toReversed()), ...both((s) => hole(0, `${s} * (h / 2 - 10)`, 2.6, 12))], '0 - t', 't', 'steel'), upright('lip', [[['b / 2', '0 - t'], ['b / 2 + u * 0.7', '0 - t'], ['b / 2 + u', '0 - t + 5'], ['b / 2 + u - t * 0.6', '0 - t + 6'], ['b / 2 + u * 0.6', 0], ['b / 2', 0]]], '0.08 * h', '0.24 * h', 'steel'), ...[['0.10', '0.3'], ['-0.28', '-0.05']].map(([z0, z1], i) => facing(`kom-${i + 1}`, [[[-7, `${z0} * h - 1.5`], [8, `${z0} * h - 1.5`], [8, `${z1} * h + 1.5`], [-7, `${z1} * h + 1.5`]], [[-5.5, `${z0} * h`], [6.5, `${z0} * h`], [6.5, `${z1} * h`], [-5.5, `${z1} * h`]].toReversed()], 0, 18, 'zinc'))],
    sized(['Sluitplaat', 'Strike plate'], ['h', 'b', 't'], [[140, 24, 2], [170, 24, 3], [170, 28, 3], [200, 25, 3], [235, 24, 3], [250, 30, 3], [300, 25, 3]], ['sluitkom', 'slotplaat', 'hoeksluitplaat']), { read: false }),
  ware(DOORFIT, 'deurdranger', ['Deurdranger', 'Door closer'], ['Opbouwdranger met een schaararm of een glijarm, die een deur vanzelf sluit.', 'Surface-mounted closer with a scissor arm or a slide arm, that shuts a door by itself.'], [size('b', 'b', 'Breedte huis', 'Body width'), size('h', 'h', 'Hoogte huis', 'Body height'), size('u', 'u', 'Diepte huis', 'Body depth'), flag('glij', 'Met glijrail', 'With slide rail')],
    [facing('huis', [round4('0 - b / 2', 'b / 2', '0 - h', 0, 5)], '0 - u', 'u', 'steel'), can('as', 0, 14, 20, 'steel', { dx: 'b * 0.22', dy: '0 - u / 2' }), ...both((s, i) => knob(`regelschroef-${i + 1}`, [['0 - u - 1.5', 0], ['0 - u - 1.5', 5], ['0 - u + 0.1', 5], ['0 - u + 0.1', 0]], 'black', { dx: `0 - b / 2 + 22 + ${i} * 18`, dz: '0 - h / 2' })),
      set('schaar-plaats', { countX: 'if(glij, 0, 1)' }, upright('arm-1', [[['b * 0.22 - 100', '0 - u / 2 - 205'], ['b * 0.22 - 84', '0 - u / 2 - 197'], ['b * 0.22 + 11', '0 - u / 2 - 5'], ['b * 0.22 + 4', '0 - u / 2 + 11'], ['b * 0.22 - 10', '0 - u / 2 + 5']]], 14, 7, 'steel'), upright('arm-2', [[['b * 0.22 - 101', '0 - u / 2 - 208'], ['b * 0.22 - 84', '0 - u / 2 - 204'], ['b * 0.22 - 150', '-6'], ['b * 0.22 - 166', '-6']]], 21, 6, 'steel'), can('armpen', 12, 30, 14, 'steel', { dx: 'b * 0.22 - 92', dy: '0 - u / 2 - 200' }), box('armvoet', ['b * 0.22 - 185', 'b * 0.22 - 131'], [-6, 0], [12, 44], 'steel')),
      set('rail-plaats', { countX: 'if(glij, 1, 0)' }, upright('glijarm', [[['b * 0.22 - 10', '0 - u / 2 - 8'], ['b * 0.22 + 10', '0 - u / 2 - 8'], ['b * 0.22 + 10', '0 - u / 2 + 8'], ['b * 0.22 - 196', '0 - u / 2 + 6'], ['b * 0.22 - 196', '0 - u / 2 - 6']]], 14, 7, 'steel'), sideways('glijrail', [[['0 - u / 2 - 11', 24], ['0 - u / 2 - 4', 24], ['0 - u / 2 - 4', 27], ['0 - u / 2 - 8', 27], ['0 - u / 2 - 8', 41], ['0 - u / 2 + 8', 41], ['0 - u / 2 + 8', 27], ['0 - u / 2 + 4', 27], ['0 - u / 2 + 4', 24], ['0 - u / 2 + 11', 24], ['0 - u / 2 + 11', 44], ['0 - u / 2 - 11', 44]]], 'b * 0.22 - 330', 430, 'steel'), can('glijblok', 20.5, 38, 13, 'black', { dx: 'b * 0.22 - 185', dy: '0 - u / 2' }))],
    [[180, 55, 40], [200, 60, 45], [220, 60, 45], [225, 60, 47], [245, 60, 50], [285, 62, 50]].flatMap(([b, h, u]) => [false, true].map((glij) => type(`Deurdranger ${b} x ${h}, ${glij ? 'glijarm' : 'schaararm'}`, `Door closer ${b} x ${h}, ${glij ? 'slide arm' : 'scissor arm'}`, { b, h, u, glij }, [`${b}x${h}`, 'dranger', 'deursluiter', glij ? 'glijarmdranger' : 'schaararmdranger'], `${b}x${h}-${glij ? 'glijarm' : 'schaararm'}`))), { read: false, note: 'y = 0 is het vlak van de deur.' }),
  ware(DOORFIT, 'deurstopper', ['Deurstopper', 'Door stop'], ['Stootdop voor op de vloer of aan de wand, met een rubber ring.', 'Buffer for on the floor or on the wall, with a rubber ring.'], [size('d', 'd', 'Diameter', 'Diameter'), size('h', 'h', 'Hoogte', 'Height'), flag('wand', 'Aan de wand', 'On the wall')],
    [set('vloer-plaats', { countX: 'if(wand, 0, 1)' }, post('voet', [[0, 0], [0, 'd / 2'], [3, 'd / 2'], [5, 'd / 2 - 3'], ['h * 0.45', 'd / 2 - 5'], ['h * 0.45', 0]], 'steel'), post('buffer', [['h * 0.45', 0], ['h * 0.45', 'd / 2 - 3'], ['h * 0.5', 'd / 2'], ['h * 0.8', 'd / 2'], ['h * 0.85', 'd / 2 - 3'], ['h * 0.85', 0]], 'rubber'), post('kap', [['h * 0.85', 0], ['h * 0.85', 'd / 2 - 4'], ['h * 0.96', 'd / 2 - 5'], ['h', 'd / 2 - 9'], ['h', 0]], 'steel')),
      set('wand-plaats', { countX: 'if(wand, 1, 0)', dz: 60 }, knob('rozet', [[-5, 0], [-5, 'd / 2 - 1'], [-3, 'd / 2 + 4'], [0, 'd / 2 + 4'], [0, 0]], 'steel'), knob('steel', [['8 - h', 0], ['8 - h', 'd / 4'], [-5, 'd / 4'], [-5, 0]], 'steel'), knob('dop', [['0 - h', 0], ['0 - h', 'd / 2 - 4'], ['3 - h', 'd / 2'], ['12 - h', 'd / 2'], ['14 - h', 'd / 4 + 1'], ['14 - h', 0]], 'rubber'))],
    [[30, 25, false], [35, 30, false], [40, 25, false], [45, 45, false], [50, 45, false], [30, 60, true], [30, 75, true], [35, 85, true], [40, 100, true]].map(([d, h, wand]) => type(`Deurstopper Ø${d} x ${h}, ${wand ? 'wand' : 'vloer'}`, `Door stop Ø${d} x ${h}, ${wand ? 'wall' : 'floor'}`, { d, h, wand }, [`Ø${d}`, 'deurbuffer', 'stootdop', 'deurstop'], `d${d}-${h}-${wand ? 'wand' : 'vloer'}`)), { read: false }),
  ware(DOORFIT, 'dorpelstrip', ['Dorpelstrip', 'Threshold strip'], ['Aluminium strip op de vloer of dorpel onder een deur, met schroefgaten en als keuze een rubber.', 'Aluminium strip on the floor or threshold under a door, with screw holes and a rubber as an option.'], [LONG(930, 300, 3000), size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), flag('rubber', 'Met rubber', 'With rubber'), whole('n', 'n', 'Aantal schroeven', 'Number of screws', 5, 2, 12)],
    [sideways('strip', [[['0 - b / 2', 0], ['0 - b / 2 + 4', 0], ['0 - b / 2 + 8', 'h * 0.55'], ['b / 2 - 8', 'h * 0.55'], ['b / 2 - 4', 0], ['b / 2', 0], ['b / 2 - 3', 'h * 0.45'], ['b / 2 - 10', 'h'], ['0 - b / 2 + 10', 'h'], ['0 - b / 2 + 3', 'h * 0.45']]], '0 - l / 2', 'l', 'alu'), set('schroef-plaats', { countX: 'n', stepX: '(l - 60) / (n - 1)', dx: '0 - l / 2 + 30', dy: 'b / 4 - 2' }, post('schroef', [['h', 0], ['h', 4], ['h + 0.8', 3], ['h + 1', 0]], 'steel')), set('rubber-plaats', { countX: 'if(rubber, 1, 0)' }, sideways('rubber', [[[-6, 'h'], [6, 'h'], [6, 'h + 2'], [4, 'h + 6'], [0, 'h + 8'], [-4, 'h + 6'], [-6, 'h + 2']]], '0 - l / 2 + 1', 'l - 2', 'rubber'))],
    [[40, 6, false], [50, 8, false], [70, 10, false], [90, 12, false], [100, 15, false], [120, 18, false], [150, 20, false], [70, 12, true], [90, 15, true], [100, 18, true], [120, 20, true]].map(([b, h, rubber]) => type(`Dorpelstrip ${b} x ${h}${rubber ? ' met rubber' : ''}`, `Threshold strip ${b} x ${h}${rubber ? ' with rubber' : ''}`, { b, h, rubber }, [`${b}x${h}`, 'drempelstrip', 'overgangsprofiel', 'dorpelprofiel'], `${b}x${h}${rubber ? '-rubber' : ''}`)), { read: false }),
  ware(DOORFIT, 'deurspion', ['Deurspion', 'Door viewer'], ['Kijkgaatje met een wijde lens, dat met twee helften in de deur wordt geschroefd.', 'Peephole with a wide lens, screwed into the door in two halves.'], [size('d', 'd', 'Diameter boorgat', 'Hole diameter'), size('k', 'k', 'Diameter kop', 'Head diameter'), wide('t', 't', 'Dikte deur', 'Door thickness', 40, 30, 90)],
    [knob('buis-buiten', [['0 - t / 2 - 3', 'd * 0.36'], ['0 - t / 2 - 1.5', 'k / 2'], ['0 - t / 2', 'k / 2'], ['0 - t / 2', 'd / 2'], ['t / 2 - 8', 'd / 2'], ['t / 2 - 8', 'd * 0.36']], 'brass'), knob('buis-binnen', [['t / 2 - 8', 'd * 0.3'], ['t / 2 - 8', 'd * 0.48'], ['t / 2', 'd * 0.48'], ['t / 2', 'k / 2'], ['t / 2 + 2.5', 'k / 2 - 1'], ['t / 2 + 2.5', 'd * 0.3']], 'brass'), knob('lens', [['0 - t / 2 - 4', 0], ['0 - t / 2 - 3', 'd * 0.2'], ['0 - t / 2 - 1', 'd * 0.35'], ['0 - t / 2 + 4', 'd * 0.35'], ['0 - t / 2 + 4', 0]], 'glass'), knob('oculair', [['t / 2 - 5', 0], ['t / 2 - 5', 'd * 0.29'], ['t / 2 + 1', 'd * 0.29'], ['t / 2 + 1', 0]], 'pane'), facing('klepje', [round4('0 - k / 2 + 2', 'k / 2 - 2', '0 - k / 2 + 1', 'k / 2 + 3', 3)], 't / 2 + 2.6', 1.4, 'brass')],
    sized(['Deurspion', 'Door viewer'], ['d', 'k'], [[12, 18], [14, 22], [15, 26], [16, 28], [26, 40]], ['kijkgaatje', 'deuroog', 'deurkijker']), { read: false }),
  ware(DOORFIT, 'kierstandhouder', ['Kierstandhouder', 'Door limiter'], ['Beugel op de deur en een pen op het kozijn, waarmee de deur op een kier blijft.', 'Bracket on the door and a stud on the frame, that keep the door ajar.'], [LONG(110, 80, 200), size('d', 'd', 'Diameter beugel', 'Bracket diameter'), slope('open', 'β', 'Stand van de beugel', 'Position of the bracket', 0, 0, 180)],
    [facing('deurplaat', [round4(-40, 0, -32, 32, 5), ...both((s) => hole(-28, s * 22, 3, 12))], -4, 4, 'steel'), ...both((s, i) => can(`oog-${i + 1}`, i ? -22 : 10, i ? -10 : 22, 16, 'steel', { dx: -4, dy: -12 })), set('beugel-plaats', { dx: -4, dy: -12, swing: '0 - open' }, [bar('beugel-boven', [[0, 8], ['l', 8]], 'd', 'steel'), bar('beugel-onder', [[0, -8], ['l', -8]], 'd', 'steel'), can('beugeleind', -13, 13, 18, 'steel', { dx: 'l' })]), facing('kozijnplaat', [round4(20, 56, -24, 24, 5), ...both((s) => hole(38, s * 17, 3, 12))], -4, 4, 'steel'), knob('pen', [[-26, 0], [-26, 7], [-20, 8], [-18, 4], [-4, 4], [-4, 0]], 'steel', { dx: 38 })],
    sized(['Kierstandhouder', 'Door limiter'], ['l', 'd'], [[90, 7], [100, 7], [110, 8], [130, 8], [150, 10]], ['deurketting', 'deurbeugel', 'inbraakbeveiliging', 'kierstandbeveiliging']), { read: false }),
  ware(DOORFIT, 'dievenklauw', ['Dievenklauw', 'Hinge bolt'], ['Stalen pen met plaat aan de scharnierkant, die in een gat in het kozijn valt.', 'Steel stud with a plate at the hinge side, that drops into a hole in the frame.'], [size('d', 'd', 'Diameter pen', 'Stud diameter'), size('h', 'h', 'Hoogte plaat', 'Plate height'), size('b', 'b', 'Breedte plaat', 'Plate width'), wide('s', 's', 'Naad', 'Gap', 3, 1, 10)],
    [facing('penplaat', [round4('0 - b / 2', 'b / 2', '0 - h / 2', 'h / 2', 5), ...both((s) => hole(0, `${s} * (h / 2 - 9)`, 2.6, 12))], 0, 3, 'zinc'), knob('pen', [[-14, 0], [-14, 'd / 2 - 3'], [-10, 'd / 2'], [0, 'd / 2'], [0, 0]], 'steel'), knob('schacht', [[3, 0], [3, 'd / 2 - 1'], [32, 'd / 2 - 1'], [36, 1], [36, 0]], 'zinc'), facing('gatplaat', [round4('0 - b / 2', 'b / 2', '0 - h / 2', 'h / 2', 5), hole(0, 0, '(d / 2 + 1.5)', 20), ...both((s) => hole(0, `${s} * (h / 2 - 9)`, 2.6, 12))], '0 - s - 3', 3, 'zinc')],
    sized(['Dievenklauw', 'Hinge bolt'], ['d', 'h', 'b'], [[10, 60, 22], [12, 70, 24], [12, 80, 25], [14, 80, 28], [16, 90, 30]], ['scharnierbeveiliging', 'inbraakwerend', 'dievenpen']), { read: false }),
  ware(DOORFIT, 'meerpuntssluiting', ['Meerpuntssluiting', 'Multi-point lock'], ['Lange voorplaat met een slotkast in het midden en bijzetsloten met haken of nokken boven en onder.', 'Long forend with a lock case in the middle and extra locks with hooks or cams above and below.'], [LONG(1750, 1400, 2400, 'Lengte voorplaat', 'Forend length'), size('dm', 'd_m', 'Doornmaat', 'Backset'), size('pc', 'p_c', 'Afstand kruk tot slotgat', 'Distance from follower to keyhole'), size('b', 'b', 'Breedte voorplaat', 'Forend width'), flag('haak', 'Haakschoten', 'Hook bolts'), wide('a', 'a', 'Hart bijzetslot tot kruk', 'Extra lock to follower', 720, 500, 800)],
    [box('voorplaat', [0, 3], ['0 - b / 2', 'b / 2'], ['0 - l / 2', 'l / 2'], 'steel'), facing('kast', [[['0 - dm - 20', '0 - pc - 40'], [-0.1, '0 - pc - 40'], [-0.1, 45], ['0 - dm - 20', 45]], euro('0 - dm', '0 - pc', 0.4).toReversed(), [['0 - dm - 4', -4], ['0 - dm + 4', -4], ['0 - dm + 4', 4], ['0 - dm - 4', 4]].toReversed()], -7, 14, 'zinc'), upright('dagschoot', [[[3, -5.5], [15, 4], [15, 5.5], [3, 5.5]]], -2, 32, 'steel'), box('nachtschoot', [3, 22], [-5.5, 5.5], ['0 - pc - 6', '0 - pc + 28'], 'steel'), ...both((s, i) => [facing(`bijzetkast-${i + 1}`, [round4(-48, -0.1, `${s} * a - 70`, `${s} * a + 70`, 3)], -7, 14, 'zinc'), set(`haak-plaats-${i + 1}`, { countX: 'if(haak, 1, 0)', dz: `${s} * a` }, facing(`haak-${i + 1}`, [[[3, -14], [14, -16], [24, -8], [26, 8], [24, 22], [17, 22], [16, 6], [10, 0], [3, 0]]], -4, 8, 'steel')), set(`nok-plaats-${i + 1}`, { countX: 'if(haak, 0, 1)', dz: `${s} * a` }, knob(`nok-${i + 1}`, [[-5, 0], [-5, 7], [5, 7], [5, 0]], 'steel', { dx: 11 }))]), box('trekstang', [-8, -0.1], [-3, 3], ['45.5', 'a - 70.5'], 'zinc'), box('trekstang-onder', [-8, -0.1], [-3, 3], ['70.5 - a', '0 - pc - 40.5'], 'zinc'), set('schroef-plaats', { countZ: 5, stepZ: '(l - 40) / 4', dz: '0 - l / 2 + 20' }, box('schroef', [3, 3.6], [-4, 4], [-4, 4], 'steel'))],
    [[55, 72, 20], [55, 92, 16], [35, 92, 16], [45, 92, 16], [65, 72, 20]].flatMap(([dm, pc, b]) => [true, false].map((haak) => type(`Meerpuntssluiting ${dm}/${pc}, ${haak ? 'haken' : 'nokken'}`, `Multi-point lock ${dm}/${pc}, ${haak ? 'hooks' : 'cams'}`, { dm, pc, b, haak }, [`${dm}/${pc}`, 'driepuntssluiting', '3-puntssluiting', haak ? 'haakslot' : 'rolnokken'], `${dm}-${pc}-${haak ? 'haken' : 'nokken'}`))), { read: false }),
  ware(DOORFIT, 'schuifdeurkom', ['Komgreep', 'Flush pull'], ['Verzonken greep voor een schuifdeur, rond, ovaal of rechthoekig.', 'Recessed pull for a sliding door, round, oval or rectangular.'], [size('h', 'h', 'Hoogte', 'Height'), size('b', 'b', 'Breedte', 'Width'), size('u', 'u', 'Diepte kom', 'Recess depth'), size('r', 'r', 'Straal hoeken', 'Corner radius')],
    [(() => { const o = (e) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sz, k]) => range(8).map((i) => ((k + (i + 0.5) / 8) * Math.PI) / 2).map((a) => [`${sx} * (b / 2 - r) + ${Math.cos(a).toFixed(5)} * (r - ${e})`, `${sz} * (h / 2 - r) + ${Math.sin(a).toFixed(5)} * (r - ${e})`])); return [facing('rand', [o(0), o(4).toReversed()], -1.5, 1.5, 'steel'), facing('komwand', [o(2.8), o(4).toReversed()], 0, 'u', 'steel'), facing('bodem', [o(2.8)], 'u', 1.2, 'steel')]; })()],
    [[150, 40, 12, 5, 'rechthoekig', 'rectangular'], [120, 40, 12, 5, 'rechthoekig', 'rectangular'], [200, 50, 14, 5, 'rechthoekig', 'rectangular'], [120, 40, 12, 20, 'ovaal', 'oval'], [150, 45, 12, 22.5, 'ovaal', 'oval'], [50, 50, 12, 25, 'rond', 'round'], [60, 60, 14, 30, 'rond', 'round'], [80, 80, 14, 40, 'rond', 'round']].map(([h, b, u, r, a, e]) => type(`Komgreep ${h} x ${b}, ${a}`, `Flush pull ${h} x ${b}, ${e}`, { h, b, u, r: r === b / 2 ? r - 0.05 : r }, [`${h}x${b}`, 'schuifdeurgreep', 'schelpgreep', 'verzonken greep'], `${h}x${b}-${a}`)), { read: false }),
];

export const FAMILIES = tidy([...PROFILES, ...WINDOWS, ...OUTSIDE, ...SLIDING, ...INSIDE, ...SPECIAL, ...GLAZING, ...HARDWARE]);
// Only codes the library already gives to the same kind of thing; the rest keeps the group it was made in.
const GROUPS = {
  '31.21': ['kozijn-vast-glas', 'raam-segmentboog', 'raam-halfrond'],
  '31.31': ['kozijn-voordeur', 'kozijn-achterdeur', 'kozijn-staldeur', 'kozijn-tuindeuren', 'kozijn-deur-zijlicht', 'entreedeur-dubbel'],
  '31.32.30': ['hefschuifpui'],
  '32.31': ['binnendeur-vlak-kozijn', 'binnendeur-paneel', 'binnendeur-glas', 'binnendeur-rooster', 'binnendeur-brandwerend', 'binnendeur-staallook'],
};
export const CODES = Object.fromEntries(FAMILIES.map(({ id }) => [id, Object.keys(GROUPS).find((code) => GROUPS[code].includes(id)) ?? null]));
export const ENGLISH = {
  'De maten zijn de gangbare houtmaten; de afrondingen, groeven en sponningen zijn een eigen uitwerking.': 'The sizes are the usual timber sizes; the roundings, grooves and rebates are our own design.',
  'De houtmaten en de sponning': 'The timber sizes and the rebate',
  'De gangbare houtmaten': 'The usual timber sizes',
  'De maten van de dorpel zijn een eigen voorbeeld; de kamers erin zijn aangenomen.': 'The sizes of the sill are our own example; the chambers in it are assumed.',
  'De maten en de vorm zijn een eigen voorbeeld; het profiel van een echt product wijkt af.': 'The sizes and the shape are our own example; the profile of a real product differs.',
  'Eigen maten als voorbeeld': 'Own sizes as an example',
  'De maten zijn gangbare voorbeelden; breedte en hoogte zijn vrij in te stellen.': 'The sizes are common examples; the width and height can be set freely.',
  'De profielen zijn vereenvoudigd en horen bij geen leverancier.': 'The profiles are simplified and belong to no supplier.',
  'Gekiept gaat het raam niet verder open dan 8 graden.': 'Tilted, the window opens no further than 8 degrees.',
  'De voordeur draait naar binnen.': 'The front door opens inwards.',
  'In de tekening staat de pui van buiten gezien.': 'The drawing shows the screen as seen from outside.',
  'Een ruit past alleen bij een stompe deur.': 'A vision panel only goes with a square-edged door.',
  'De brandwerendheid hangt af van een beproefde combinatie van deur, kozijn en wand.': 'The fire resistance depends on a tested combination of door, frame and wall.',
  'De borstwering en de dakopbouw horen er niet bij.': 'The wall below the sill and the roof build-up are not included.',
  'De opbouw staat van buiten naar binnen.': 'The build-up is given from the outside inwards.',
  'De tint van de folie is alleen voor de tekening.': 'The tint of the interlayer is for the drawing only.',
  'De brandwerendheid volgt uit een beproeving van glas en kozijn samen.': 'The fire resistance follows from a test of the glass and the frame together.',
  'De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.': 'The sizes are our own example; the shape stands for no existing product.',
  'De arm ligt plat; z = 0 is het vlak van de dorpel.': 'The arm lies flat; z = 0 is the face of the sill.',
  'De as van de kruk ligt op z = 0; de deur zelf is niet getekend.': 'The axis of the lever lies at z = 0; the door itself is not drawn.',
  'De eerste maat is de doornmaat, de tweede de afstand van kruk tot slotgat.': 'The first size is the backset, the second the distance from the follower to the keyhole.',
  'y = 0 is het vlak van de deur.': 'y = 0 is the face of the door.',
};
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-frames-more.mjs')) writeFamilies(FAMILIES);
