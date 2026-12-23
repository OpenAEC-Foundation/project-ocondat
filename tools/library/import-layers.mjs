// Makes the parts that building details are put together from: layers with a
// free length, timber sections, membranes, and small parts with a fixed section.
// Also the properties of materials for heat and fire, each with its source.
//   node tools/library/import-layers.mjs
import { HEAD, acrossOf, alongOf, ridgeOf, riseOf, vergeOf } from './src/tiles.mjs';
import { roofTiles } from './import-roof-tiles.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-23';
const MATERIALS_ID = 'urn:openaec:library:nl:materials:1.0.0';
export const PROPERTIES_ID = `urn:openaec:library:nl:material-properties:${VERSION}`;
export const DETAIL_SCHEMA_ID = 'urn:openaec:library:schema:details:0.1.0';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
const NLSFB = { system: 'NL-SfB 2005', reason: 'Hangt af van de toepassing: het onderdeel komt in vloeren, wanden en daken voor.' };

const mm = (name, nl, en, extra = {}) => ({ name, symbol: name, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en), ...extra });
const LENGTH = mm('L', 'Lengte in de doorsnede', 'Length in the section', { role: 'instance', default: { number: 1000 }, minimum: 1 });
const choice = (types) => ({ name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: [...new Set(types.map((t) => t.values.material))], ifc: 'Material', names: T('Materiaal', 'Material') });
const corners = (list) => list.map(([x, y]) => ({ x: String(x), y: String(y) }));
const rect = (x0, y0, x1, y1) => corners([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const region = (id, loops, extra = []) => ({ id, type: 'region@1', inputs: [{ name: 'loops', loops }, { name: 'material', expression: 'material' }, ...extra] });

/** Boards and insulation can start with a bevel, as at a ridge: how far the outer face lies further along. */
const BEVEL = mm('s', 'Verstek aan het begin', 'Bevel at the start', { role: 'instance', default: { number: 0 }, minimum: -2000 });
const bevelled = (family) => ({ ...family, parameters: [...family.parameters, BEVEL], nodes: [region('laag', [corners([[0, 0], ['L', 0], ['L', 'd'], ['s', 'd']])])] });
/** Layers of one material: [id, Dutch, English, thickness, material]. */
const layered = (folder, nl, en, text, ifc, rows) => {
  const types = rows.map(([id, nameNl, nameEn, d, material]) => ({ id, name: `${nameNl}, ${String(d).replace('.', ',')} mm`, english: `${nameEn}, ${d} mm`, values: { d, material } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [mm('d', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), choice(types), LENGTH], nodes: [region('laag', [rect(0, 0, 'L', 'd')])] };
};
/** Rectangular sections: [id, b, h, material]. */
const sections = (folder, nl, en, label, text, ifc, rows) => {
  const types = rows.map(([b, h, material]) => ({ id: `${b}x${h}`, name: `${label[0]} ${b} x ${h}`, english: `${label[1]} ${b} x ${h}`, values: { b, h, material } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [mm('b', 'Breedte', 'Width'), mm('h', 'Hoogte', 'Height'), choice(types)], nodes: [region('doorsnede', [rect(0, 0, 'b', 'h')])] };
};
/** Parts with their own outline: [id, Dutch, English, material, loop]. */
const shaped = (folder, nl, en, text, ifc, rows) => {
  const types = rows.map(([id, name, english, material, loop, lines]) => ({ id, name, english, values: { material }, shape: { regions: [{ material, loops: typeof loop[0][0] === 'number' ? [loop] : loop }], ...(lines ? { lines } : {}) } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [choice(types)], nodes: [{ id: 'vorm', type: 'typeShape@1', inputs: [] }] };
};

/** Fill has no thickness of its own: both sizes belong to the place. */
const fill = (folder, names, text, ifc, rows) => {
  const types = rows.map(([id, name, english, material]) => ({ id, name, english, values: { material } }));
  return {
    folder, names, text, ifc, types,
    parameters: [mm('d', 'Hoogte', 'Height', { role: 'instance', default: { number: 500 }, minimum: 1 }), choice(types), LENGTH], nodes: [region('laag', [rect(0, 0, 'L', 'd')])],
  };
};
const LAMELLAE = [1, 2, 3, 4, 5, 6, 7];
const clt = (rows) => {
  const types = rows.map((t) => ({
    id: `clt-${t.reduce((a, b) => a + b)}-${t.length}s`, name: `CLT ${t.reduce((a, b) => a + b)} mm, ${t.length} lagen`, english: `CLT ${t.reduce((a, b) => a + b)} mm, ${t.length} layers`,
    values: { n: t.length, ...Object.fromEntries(LAMELLAE.map((k) => [`t${k}`, t[k - 1] ?? 0])), material: 'hout-vuren-clt' },
  }));
  const upTo = (k) => (k ? LAMELLAE.slice(0, k).map((i) => `t${i}`).join(' + ') : '0');
  return {
    folder: 'clt-paneel', names: ['CLT-paneel', 'CLT panel'], ifc: 'IfcPlate',
    text: ['Kruislaaghout, met de dikte van elke laag. De buitenste lagen lopen in de draagrichting.', 'Cross-laminated timber, with the thickness of every layer. The outer layers run in the bearing direction.'],
    types,
    parameters: [
      { name: 'n', kind: 'integer', unit: '1', role: 'fixed', minimum: 3, maximum: 7, names: T('Aantal lagen', 'Number of layers') },
      ...LAMELLAE.map((k) => mm(`t${k}`, `Dikte laag ${k}`, `Thickness of layer ${k}`, { symbol: `t_${k}`, minimum: 0 })),
      mm('d', 'Dikte', 'Thickness', { role: 'computed', ifc: 'LayerThickness' }), choice(types), LENGTH,
    ],
    formulas: [{ parameter: 'd', expression: upTo(7) }],
    constraints: LAMELLAE.slice(3).map((k) => ({ id: `laag-${k}-aanwezig`, kind: 'visible', node: `laag${k}`, when: `n >= ${k}` })),
    nodes: LAMELLAE.map((k) => region(`laag${k}`, [rect(0, upTo(k - 1), 'L', upTo(k))], [{ name: 'grain', text: k % 2 ? 'along' : 'across' }])),
  };
};

/** A countersunk screw along x: head, thread and tip. */
const screw = (d, l) => { const r = d / 2; const core = Number((r / 1.4).toFixed(2)); return [[0, -d], [r, -core], [l - 2 * d, -core], [l, 0], [l - 2 * d, core], [r, core], [0, d]]; };
/** A bolt along x: head, washer and shank, and a nut unless it is glued in. `clear` is how far the shank sticks out of the nut. */
const bolt = (d, l, glued = false) => { const [r, s, h] = [d / 2, 0.8 * d, 0.65 * d]; const nut = glued ? [[10, -s], [10 + 0.8 * d, -s], [10 + 0.8 * d, -r], [l, -r], [l, r], [10 + 0.8 * d, r], [10 + 0.8 * d, s], [10, s], [10, r], [0, r], [0, -r], [10, -r]] : [[0, -s], [h, -s], [h, -r], [l - h - 6, -r], [l - h - 6, -s], [l - 6, -s], [l - 6, -r], [l, -r], [l, r], [l - 6, r], [l - 6, s], [l - h - 6, s], [l - h - 6, r], [h, r], [h, s], [0, s]]; return nut.map((p) => p.map((v) => Number(v.toFixed(2)))); };
/** Points on a circle, from one angle to another. */
const arc = (x, y, r, from, to, n) => Array.from({ length: n }, (_, i) => { const t = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180; return [x + r * Math.cos(t), y + r * Math.sin(t)].map((v) => Number(v.toFixed(2)) + 0); });
const rounded = (x0, y0, x1, y1, r) => [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, from]) => arc(x, y, r, from, from + 90, 5));
/** The bend goes round a mandrel of 4 d. */
/** A single leg of a stirrup, hooked around a bar of 16 above and below; the bar lies at x = 0. */
const leg = (d, h) => { const [r, R, t] = [8, 8 + d, 48]; return [[[R, h - R - t], ...arc(0, h - R, R, 0, 180, 9), ...arc(0, R, R, 180, 360, 9), [R, R + t], [r, R + t], ...arc(0, R, r, 360, 180, 9), ...arc(0, h - R, r, 180, 0, 9), [r, h - R - t]]]; };
const stirrup = (d, b, h) => [rounded(0, 0, b, h, 3 * d), rounded(d, d, b - d, h - d, 2 * d)];

/** A pan tile across the slope: one wave of 300 wide, `th` thick. */
/* The roof tile of the details: an OVH tile with play, laid at 312 mm along and 202 mm across. */
const TILE = roofTiles().find((t) => t.id === 'ovh-vario').tile;
const LATH = 312;
/** Down the slope from the upper edge of its batten, with the roll that is seen beside the section. */
const downhill = alongOf(TILE, LATH).map(([x, z]) => [Number((TILE.length - HEAD - x).toFixed(1)), z]).reverse();
const rollLine = (() => { const at = (x) => [x, Number((TILE.height + riseOf(TILE, LATH) * x).toFixed(1))]; const foot = TILE.length - HEAD; return [[foot, downhill.at(-1)[1]], at(foot), at(-HEAD), [-HEAD, 10]]; })();
const [across, verge] = [acrossOf(TILE), vergeOf(TILE)];
const ridgeTile = ridgeOf(TILE.ridgeTile.width);

/** Insulation of a maker, in the thicknesses the maker offers for a cavity or a flat roof. */
const PRODUCTS = [
  { id: 'rockwool-rockfit-mono-next', names: ['ROCKWOOL Rockfit Mono Next', 'ROCKWOOL Rockfit Mono Next'], material: 'isolatie-rockwool-rockfit-mono-next', sizes: [120, 130, 140, 150, 160, 170, 180, 190, 200] },
  { id: 'isover-mupan-ultra-xs', names: ['ISOVER Mupan Ultra XS', 'ISOVER Mupan Ultra XS'], material: 'isolatie-isover-mupan-ultra-xs', sizes: [128, 131, 138, 148, 157, 165] },
  { id: 'kingspan-kooltherm-k108', names: ['Kingspan Kooltherm K108', 'Kingspan Kooltherm K108'], material: 'isolatie-kingspan-kooltherm-k108', sizes: [75, 84, 94, 103, 113, 125, 144] },
  { id: 'kingspan-therma-tr26', names: ['Kingspan Therma TR26', 'Kingspan Therma TR26'], material: 'isolatie-kingspan-therma-tr26', sizes: [100, 110, 120, 142, 160] },
  { id: 'rockwool-rhinoxx', names: ['ROCKWOOL Rhinoxx', 'ROCKWOOL Rhinoxx'], material: 'isolatie-rockwool-rhinoxx', sizes: [120, 130, 140, 150, 160] },
];
/** Thicknesses a cavity can be filled with; the plinth board and the capping follow them. */
const CAVITIES = [...new Set([100, 120, 130, 140, 150, 170, 200, ...PRODUCTS.slice(0, 3).flatMap((p) => p.sizes)])];
const XPS = [...new Set([70, 120, 135, 150, 170, 190, 210, 215, 240, 265, ...CAVITIES, ...CAVITIES.map((d) => d + 40)])].sort((a, b) => a - b);

/**
 * What shows of a hollow-core slab, from the real sections in the library. `zij` is a slab that lies
 * along the wall: its cores cut across and the room beside its profiled edge. `kop` is one that ends
 * on the wall: its cores lie behind the section. The edge of the slab is at x = 0, its underside at y = 0.
 */
const CORES = JSON.parse(readFileSync(new URL('library/nl/23-vloeren/kanaalplaatvloer/family.ifcx', root), 'utf8')).data.filter((n) => /\/kp-(200|260|320)$/.test(n.path)).flatMap(({ path, attributes }) => {
  const h = Number(path.split('-').pop());
  const [outline, ...holes] = attributes['openaec::library::shape'].regions[0].loops;
  const right = Math.max(...outline.map(([x]) => x));
  const place = ([x, y]) => [x - right, y + h / 2].map((v) => Number(v.toFixed(1)) + 0);
  const cores = holes.map((l) => l.map(place)).filter((l) => Math.min(...l.map(([x]) => x)) > -830).sort((a, b) => b[0][0] - a[0][0]);
  const edge = outline.map(place).filter(([x, y]) => x > -40 && y >= 20).sort((a, b) => a[1] - b[1]);
  const [low, high] = [Math.min(...cores[0].map(([, y]) => y)), Math.max(...cores[0].map(([, y]) => y))];
  // A model is made of outlines that run counterclockwise.
  const area = (loop) => loop.reduce((sum, [x, y], i) => { const [p, q] = loop[(i + 1) % loop.length]; return sum + x * q - p * y; }, 0);
  const region = (loop) => ({ material: 'lucht', loops: [area(loop) < 0 ? loop.toReversed() : loop] });
  return [
    { id: `zij-${h}`, name: `Kanalen, kanaalplaat ${h}`, english: `Cores of slab ${h}`, values: { material: 'lucht' }, shape: { regions: [...cores.map(region), region([[0, h], ...edge.toReversed(), [0, 20]]), region([[-10, 0], [0, 0], [0, 10]])] } },
    { id: `kop-${h}`, name: `Kanalen in de lengte, kanaalplaat ${h}`, english: `Cores lengthwise, slab ${h}`, values: { material: 'lucht' }, shape: { regions: [region([[-820, low], [0, low], [0, high], [-820, high]])] } },
  ];
});

/**
 * Panes with the gas between them, and a spacer near the edge that sits in the frame. `t1` is the pane
 * at y = 0. `rand` says which end that is: 0 the start, 1 the far end, 2 both.
 */
const glazing = (rows) => {
  const SIZES = ['t1', 'g1', 't2', 'g2', 't3'];
  const types = rows.map(({ id, names, sizes, cavity }) => ({ id, name: names[0], english: names[1], values: { ...Object.fromEntries(SIZES.map((k, i) => [k, sizes[i] ?? 0])), material: 'glas-helder', spouw: cavity } }));
  const upTo = (k) => (k ? SIZES.slice(0, k).join(' + ') : '0');
  const fixed = (id, loops, material) => ({ id, type: 'region@1', inputs: [{ name: 'loops', loops }, { name: 'material', text: material }] });
  const of = (id, loops, name) => ({ id, type: 'region@1', inputs: [{ name: 'loops', loops }, { name: 'material', expression: name }] });
  const [NEAR, FAR] = [['if(rand == 1, L - 13, 5)', 'if(rand == 1, L - 5, 13)'], ['L - 13', 'L - 5']];
  return {
    folder: 'isolatieglas', names: ['Isolatieglas', 'Insulating glass'], ifc: 'IfcPlate',
    text: ['Dubbel of driedubbel glas met elke ruit, de spouwen en de afstandhouder. De geleiding van de spouw volgt uit de U-waarde in het midden van het glas.', 'Double or triple glazing with every pane, the cavities and the spacer. The conductivity of the cavity follows from the U value at the middle of the glass.'],
    types,
    parameters: [
      ...SIZES.map((k, i) => mm(k, i % 2 ? `Spouw ${(i + 1) / 2}` : `Ruit ${i / 2 + 1}`, i % 2 ? `Cavity ${(i + 1) / 2}` : `Pane ${i / 2 + 1}`, { symbol: `${k[0]}_${k[1]}`, minimum: 0 })),
      mm('d', 'Dikte', 'Thickness', { role: 'computed', ifc: 'LayerThickness' }), choice(types),
      { ...choice(types), name: 'spouw', choices: [...new Set(types.map((t) => t.values.spouw))], ifc: undefined, names: T('Vulling van de spouw', 'Filling of the cavity') },
      { name: 'rand', kind: 'integer', unit: '1', role: 'instance', default: { number: 0 }, minimum: 0, maximum: 2, names: T('Kant van de afstandhouder', 'End with the spacer') }, LENGTH,
    ].map(({ ifc: code, ...p }) => (code ? { ...p, ifc: code } : p)),
    formulas: [{ parameter: 'd', expression: SIZES.join(' + ') }],
    constraints: [
      ...['spouw2', 'ruit3', 'afstandhouder2'].map((node) => ({ id: `${node}-aanwezig`, kind: 'visible', node, when: 't3 > 0' })),
      { id: 'afstandhouder3-aanwezig', kind: 'visible', node: 'afstandhouder3', when: 'rand == 2' }, { id: 'afstandhouder4-aanwezig', kind: 'visible', node: 'afstandhouder4', when: 'rand * t3 > 7' },
    ],
    nodes: [
      ...[0, 2, 4].map((k) => of(`ruit${k / 2 + 1}`, [rect(0, upTo(k), 'L', upTo(k + 1))], 'material')),
      ...[1, 3].map((k) => of(`spouw${(k + 1) / 2}`, [rect(0, upTo(k), 'L', upTo(k + 1))], 'spouw')),
      ...[[1, 1, NEAR], [2, 3, NEAR], [3, 1, FAR], [4, 3, FAR]].map(([n, k, [a, b]]) => fixed(`afstandhouder${n}`, [rect(a, upTo(k), b, upTo(k + 1))], 'glas-afstandhouder')),
    ],
  };
};

/**
 * Roof window lengthwise on the slope, simplified from the section with sizes on the data sheet of the
 * GGL. x runs from the outer edge of the frame into the opening, y from the inner face of the frame out.
 * The glass of 26.8 or 39.8 mm lies on y = 103; its edge is at 90 above and at 52 below.
 */
const ccw = (loop) => (loop.reduce((sum, [x, y], i) => { const [p, q] = loop[(i + 1) % loop.length]; return sum + x * q - p * y; }, 0) < 0 ? loop.toReversed() : loop);
const VELUX = [['70', 0, 'beglazing 70', 'glazing 70'], ['66sg', 13, 'beglazing 66SG', 'glazing 66SG']].flatMap(([code, more, nl, en]) => [
  { id: `velux-ggl-boven-${code}`, name: `VELUX GGL, bovenkant, ${nl}`, english: `VELUX GGL, top, ${en}`, values: { material: 'hout-naald' }, shape: { regions: [
    { material: 'hout-naald', loops: [[[0, 0], [17.5, 0], [17.5, 14], [30, 14], [30, 2], [38, 2], [38, 76], [24, 76], [24, 108], [16, 130], [0, 130]]] },
    { material: 'hout-naald', loops: [[[74, 43], [100, 43], [104, 94], [86, 94], [86, 129 + more], [67, 129 + more]]] },
    { material: 'epdm', loops: [[[88, 94], [102, 94], [102, 103], [88, 103]]] },
    { material: 'isolatie-eps', loops: [[[28, 82], [64, 88], [62, 128 + more], [20, 128 + more]]] },
    { material: 'kunststof-pvc-hard', loops: [[[43, 40], [70, 40], [70, 62], [43, 62]]] },
    { material: 'metaal-aluminium', loops: [ccw([[-2, 122], [-2, 150 + more], [12, 170 + more], [104, 170 + more], [104, 134 + more], [90, 134 + more], [90, 136 + more], [102, 136 + more], [102, 168 + more], [13, 168 + more], [0, 149 + more], [0, 122]])] },
  ] } },
  { id: `velux-ggl-onder-${code}`, name: `VELUX GGL, onderkant, ${nl}`, english: `VELUX GGL, bottom, ${en}`, values: { material: 'hout-naald' }, shape: { regions: [
    { material: 'hout-naald', loops: [[[0, 0], [16.5, 0], [16.5, 14], [29, 14], [29, 2], [37, 2], [38, 34], [33, 56], [24, 58], [14, 104], [-11, 104], [-11, 70], [0, 70]]] },
    { material: 'hout-naald', loops: [[[42, 38], [86, 38], [90, 97], [22, 97], [28, 66], [36, 60]]] },
    { material: 'epdm', loops: [[[56, 97], [88, 97], [88, 103], [56, 103]]] },
    { material: 'isolatie-eps', loops: [[[4, 106], [44, 106], [44, 126 + more], [8, 122 + more]]] },
    { material: 'metaal-aluminium', loops: [ccw([[62, 131 + more], [62, 133 + more], [20, 135 + more], [-30, 129 + more], [-32, 122 + more], [-30, 122 + more], [-28, 127 + more], [20, 133 + more]])] },
  ] } },
]);

const FAMILIES = [
  bevelled(layered('plaat', 'Plaat', 'Board', ['Plaat van één materiaal; de lengte is vrij.', 'Board of one material; its length is free.'], 'IfcPlate', [
    ['gips-12-5', 'Gipsplaat', 'Gypsum board', 12.5, 'gips'], ['gips-15', 'Gipsplaat', 'Gypsum board', 15, 'gips'],
    ['multiplex-9', 'Multiplex', 'Plywood', 9, 'hout-plaatmateriaal-multiplex'], ['multiplex-18', 'Multiplex', 'Plywood', 18, 'hout-plaatmateriaal-multiplex'],
    ['osb-12', 'OSB', 'OSB', 12, 'hout-plaatmateriaal-osb'], ['gevelhout-18', 'Houten gevelbekleding', 'Timber cladding', 18, 'hout-naald'],
    ['designplint-15', 'Designplint, MDF', 'Design skirting, MDF', 15, 'hout-plaatmateriaal-mdf'], ['plint-15', 'Vezelcementplaat', 'Fibre cement board', 15, 'vezelcement'], ['gevelplaat-6', 'Vezelcement gevelplaat', 'Fibre cement cladding board', 6, 'vezelcement'], ['gevelplaat-8', 'Vezelcement gevelplaat', 'Fibre cement cladding board', 8, 'vezelcement'],
    ['vloerdelen-22', 'Houten vloerdelen', 'Floorboards', 22, 'hout-naald'], ['betontegel-50', 'Betontegel', 'Concrete paver', 50, 'beton-tpg'],
  ])),
  bevelled(layered('isolatielaag', 'Isolatielaag', 'Insulation layer', ['Isolatie van één dikte; de lengte is vrij.', 'Insulation of one thickness; its length is free.'], 'IfcCovering', [
    ...[50, 89, 110, 130, 135, 140, 150, 170, 185, 200, 235, 285, 300].map((d) => [`glaswol-${d}`, 'Glaswol', 'Glass wool', d, 'isolatie-glaswol']),
    ...[7, 10, 20, 30, 36, 60, 110, 130, 135, 140, 150, 160, 170, 180, 185, 200, 235, 240, 250, 280, 285, 290, 300, 320, 330].map((d) => [`steenwol-${d}`, 'Steenwol', 'Stone wool', d, 'isolatie-steenwol']),
    ...[20, 30, 70, 100, 120, 150, 170, 185, 200, 235, 240, 250, 280, 290, 320, 330].map((d) => [`eps-${d}`, 'EPS', 'EPS', d, 'isolatie-eps']),
    ...PRODUCTS.flatMap(({ id, names, sizes, material }) => sizes.map((d) => [`${id}-${d}`, ...names, d, material])),
    ...XPS.map((d) => [`xps-${d}`, 'XPS', 'XPS', d, 'isolatie-xps']), ...[20, 35, 60, 100, 120, 140, 150, 160, 180, 200, 240, 250, 280, 290, 320, 330].map((d) => [`pir-${d}`, 'PIR', 'PIR', d, 'isolatie-pir']),
  ])),
  // A pitched roof: battens, tiles, gutter and what the roof stands on.
  layered('lat', 'Tengel en panlat', 'Counter batten and batten', ['Lat in de lengte gezien; de lengte is vrij.', 'Batten seen lengthwise; its length is free.'], 'IfcMember', [['tengel-25', 'Tengel', 'Counter batten', 25, 'hout-vuren-c18'], ['panlat-22', 'Panlat', 'Tile batten', 22, 'hout-vuren-c18']]),
  sections('panlat', 'Panlat en tengel in doorsnede', 'Batten in section', ['Lat', 'Batten'], ['Lat van het pannendak, dwars doorgesneden.', 'Batten of the tiled roof, cut across.'], 'IfcMember', [[50, 22, 'hout-vuren-c18'], [50, 25, 'hout-vuren-c18'], [50, 30, 'hout-vuren-c18']]),
  shaped('dakpan', 'Dakpan', 'Roof tile', ['Keramische golfpan in doorsnede met zijn neus, sluiting en wel; in de lengte met een latafstand van 312 mm en dwars met een dekkende breedte van 202 mm.', 'Clay pantile in section with its nib, lock and cover; lengthwise for battens 312 mm apart and across for a cover of 202 mm.'], 'IfcCovering', [
    ['lengte-382', 'Dakpan', 'Roof tile', 'keramiek', downhill, [rollLine]], ['dwars-202', 'Dakpan, dwars', 'Roof tile, across', 'keramiek', across],
    ['gevelpan-rechts', 'Gevelpan', 'Verge tile', 'keramiek', verge], ['nokvorst-225', 'Nokvorst', 'Ridge tile', 'keramiek', ridgeTile],
  ]),
  // Along a ridge of 40 degrees: a plumb plate in each roof element, given square to the slope.
  shaped('nokregel', 'Nokregel', 'Ridge plate', ['Regel langs de nok van een dakelement, te lood afgeschuind voor een dak van 40 graden.', 'Plate along the ridge of a roof element, cut plumb for a roof of 40 degrees.'], 'IfcMember', [['38x285-40', 'Nokregel 38 x 285', 'Ridge plate 38 x 285', 'hout-vuren-c18', [[0, 0], [49.6, 0], [-189.5, 285], [-239.1, 285]]]]),
  shaped('dakgoot', 'Dakgoot', 'Gutter', ['Bakgoot van zink in doorsnede.', 'Zinc box gutter in section.'], 'IfcPipeSegment', [['bak-165x110', 'Zinken bakgoot', 'Zinc box gutter', 'metaal-zink', [[0, 0], [150, 0], [150, 98], [163, 98], [163, 85], [165, 85], [165, 100], [148, 100], [148, 2], [2, 2], [2, 110], [0, 110]]]]),
  shaped('muurplaat', 'Muurplaat', 'Wall plate', ['Houten muurplaat met een schuine bovenkant voor een dak van 40 graden.', 'Timber wall plate, bevelled for a roof of 40 degrees.'], 'IfcMember', [['120x160', 'Muurplaat 120 x 160', 'Wall plate 120 x 160', 'hout-vuren-c18', [[0, 0], [120, 0], [120, 59.3], [0, 160]]]]),
  shaped('isolatiewig', 'Isolatiewig', 'Insulation wedge', ['Op maat gesneden isolatie waar het dak op de spouw aansluit.', 'Insulation cut to size where the roof meets the cavity.'], 'IfcCovering', [['dakvoet-170', 'Isolatie op maat, steenwol', 'Insulation cut to size, stone wool', 'isolatie-steenwol', [[0, 0], [170, 0], [170, 152.2], [63.8, 25.7], [0, 79.3]]]]),
  shaped('staalprofiel', 'Staalprofiel', 'Steel section', ['Gewalst staalprofiel in doorsnede, zonder afrondingen.', 'Rolled steel section, without its fillets.'], 'IfcBeam', [['hea200', 'HEA200', 'HEA200', 'staal-s235', [[0, 0], [200, 0], [200, 10], [103.25, 10], [103.25, 180], [200, 180], [200, 190], [0, 190], [0, 180], [96.75, 180], [96.75, 10], [0, 10]]], ['unp200', 'UNP200', 'UNP200', 'staal-s235', [[0, 0], [75, 0], [75, 11.5], [8.5, 11.5], [8.5, 188.5], [75, 188.5], [75, 200], [0, 200]]]]),
  layered('dekvloer', 'Dekvloer', 'Screed', ['Dekvloer van één dikte; de lengte is vrij.', 'Screed of one thickness; its length is free.'], 'IfcCovering', [
    ...[50, 60, 70, 80, 90].map((d) => [`zandcement-${d}`, 'Zandcementdekvloer', 'Sand-cement screed', d, 'zandcement']), ['anhydriet-50', 'Anhydrietvloer', 'Anhydrite screed', 50, 'anhydriet'],
  ]),
  layered('betonlaag', 'Betonlaag', 'Concrete layer', ['Vloer, druklaag of wand van beton; de lengte is vrij.', 'Concrete slab, topping or wall; its length is free.'], 'IfcSlab', [
    ...[200, 260, 320].map((d) => [`kanaalplaat-${d}`, 'Kanaalplaatvloer', 'Hollow-core slab', d, 'beton-kanaalplaat']), ['breedplaat-50', 'Breedplaat, prefab schil', 'Precast floor plank', 50, 'beton-prefab'], ['druklaag-150', 'Druklaag', 'Concrete topping', 150, 'beton-tpg'], ['strook-200', 'Funderingsstrook', 'Strip footing', 200, 'beton-tpg'],
    ['druklaag-100', 'Druklaag', 'Concrete topping', 100, 'beton-tpg'], ['druklaag-180', 'Druklaag', 'Concrete topping', 180, 'beton-tpg'], ...[200, 260, 320].map((d) => [`vloer-${d}`, 'Betonvloer', 'Concrete slab', d, 'beton-tpg']), ...[100, 120, 150, 180, 200, 250].map((d) => [`wand-gestort-${d}`, 'Betonwand, in het werk gestort', 'Concrete wall, cast in place', d, 'beton-tpg']), ['wand-200', 'Prefab betonwand', 'Precast concrete wall', 200, 'beton-prefab'],
  ]),
  layered('ballastlaag', 'Ballastlaag', 'Ballast layer', ['Losse laag die massa geeft aan een lichte vloer; de lengte is vrij.', 'Loose layer that gives mass to a light floor; its length is free.'], 'IfcCovering', [
    ...[60, 80, 100, 120, 150].map((d) => [`split-${d}`, 'Split, los gestort', 'Loose grit', d, 'grondstof-split']),
  ]),
  layered('steenlaag', 'Steen en blok', 'Brick and block', ['Metselwerk of lijmwerk van één dikte; de lengte is vrij.', 'Brickwork or blockwork of one thickness; its length is free.'], 'IfcWall', [
    ...[100, 120, 150].map((d) => [`kalkzandsteen-${d}`, 'Kalkzandsteen', 'Sand-lime blockwork', d, 'kalkzandsteen']), ...[100, 120, 140, 150].map((d) => [`poriso-${d}`, 'Poriso', 'Poriso blockwork', d, 'metselwerk-poriso']), ['baksteen-100', 'Metselwerk van baksteen', 'Brickwork', 100, 'metselwerk-baksteen'], ['baksteen-210', 'Steensmuur van baksteen', 'One-brick wall', 210, 'metselwerk-baksteen'], ['rollaag-100', 'Rollaag van baksteen', 'Soldier course of brick', 100, 'metselwerk-baksteen'],
    ...[100, 120, 140, 150].map((d) => [`kimblok-${d}`, 'Isolerend kimblok', 'Insulating base block', d, 'cellenbeton']),
  ]),
  layered('spouwanker', 'Spouwanker', 'Cavity tie', ['Anker tussen twee spouwbladen, in de lengte gezien; de lengte is vrij.', 'Tie between two leaves of a cavity wall, seen lengthwise; its length is free.'], 'IfcDiscreteAccessory', [['rvs-4', 'Spouwanker', 'Cavity tie', 4, 'staal-thermisch-verzinkt']]),
  { folder: 'kanaal', names: ['Kanalen in een kanaalplaat', 'Cores of a hollow-core slab'], text: ['De kanalen en de geprofileerde rand van een plaat die langs de wand ligt, of de kanalen in de lengte bij een plaat die op de wand eindigt.', 'The cores and the profiled edge of a slab along the wall, or the cores lengthwise of a slab that ends on the wall.'], ifc: 'IfcVoidingFeature', types: CORES, parameters: [choice(CORES)], nodes: [{ id: 'vorm', type: 'typeShape@1', inputs: [] }] },
  sections('latei', 'Latei', 'Lintel', ['Betonlatei', 'Concrete lintel'], ['Rechthoekige prefab latei in doorsnede.', 'Rectangular precast lintel in section.'], 'IfcBeam', [100, 120, 140, 150].map((b) => [b, 140, 'beton-prefab'])),
  shaped('hoeklijn', 'Hoeklijn', 'Steel angle', ['Stalen hoeklijn als latei onder metselwerk.', 'Steel angle as a lintel below brickwork.'], 'IfcBeam', [['100x100x10', 'Hoeklijn 100 x 100 x 10', 'Steel angle 100 x 100 x 10', 'staal-thermisch-verzinkt', [[0, 0], [100, 0], [100, 10], [10, 10], [10, 100], [0, 100]]]]),
  layered('strook', 'Folie, band en voeg', 'Membrane, strip and joint', ['Dunne laag die afdicht, scheidt of vult; de lengte is vrij.', 'Thin layer that seals, separates or fills; its length is free.'], 'IfcCovering', [
    ['epdm-2', 'EPDM-folie', 'EPDM membrane', 2, 'epdm'], ['bitumen-5', 'Bitumen dakbedekking', 'Bitumen roofing', 5, 'bitumen'], ['lood-2', 'Loodslabbe', 'Lead flashing', 2, 'metaal-lood'],
    ['geluidsband-5', 'Geluidsband', 'Acoustic strip', 5, 'epdm'], ['elastomeer-12', 'Elastomeer oplegband', 'Elastomer bearing strip', 12, 'elastomeer'], ['mortel-10', 'Krimpvrije mortel', 'Non-shrink mortar', 10, 'mortel-cement'], ['mortel-20', 'Krimpvrije mortel', 'Non-shrink mortar', 20, 'mortel-cement'], ['ondervorst-3', 'Ondervorst', 'Ridge roll', 3, 'epdm'],
  ]),
  layered('folie', 'Folie en tape', 'Foil and tape', ['Folie of tape op ware dikte; op een tekening staat zij als gekleurde lijn. De lengte is vrij.', 'Foil or tape at its real thickness; on a drawing it is a coloured line. Its length is free.'], 'IfcCovering', [
    ['dampremmend', 'Dampremmende, luchtdichte folie', 'Vapour-retarding, airtight foil', 0.2, 'folie-dampremmend'], ['dampopen', 'Waterkerende, dampopen folie', 'Water-shedding, vapour-open foil', 0.5, 'folie-dampopen'],
    ['tape', 'Luchtdichte tape', 'Airtight tape', 0.3, 'tape-luchtdicht'],
  ]),
  shaped('schroef', 'Schroef', 'Screw', ['Schroef in de lengte: de kop begint bij nul en de punt wijst naar rechts.', 'Screw seen lengthwise: its head starts at zero and its tip points to the right.'], 'IfcMechanicalFastener', [
    ...[[5, 60], [5, 90], [8, 160], [8, 180], [8, 240], [8, 300]].map(([d, l]) => [`houtschroef-${d}x${l}`, `Houtschroef ${d} x ${l}`, `Wood screw ${d} x ${l}`, 'staal-thermisch-verzinkt', screw(d, l)]),
    ...[[10, 100], [6, 50]].map(([d, l]) => [`betonschroef-${d}x${l}`, `Betonschroef ${d} x ${l}`, `Concrete screw ${d} x ${l}`, 'staal-thermisch-verzinkt', screw(d, l)]),
    ...[[12, 160], [12, 200], [16, 60], [16, 120]].map(([d, l]) => [`bout-m${d}x${l}`, `Bout M${d} x ${l}`, `Bolt M${d} x ${l}`, 'staal-thermisch-verzinkt', bolt(d, l)]),
    ...[[12, 150], [16, 190]].map(([d, l]) => [`lijmanker-m${d}x${l}`, `Lijmanker M${d} x ${l}`, `Bonded anchor M${d} x ${l}`, 'staal-thermisch-verzinkt', bolt(d, l, true)]),
  ]),
  layered('wapeningsstaaf', 'Wapeningsstaaf', 'Reinforcing bar', ['Staaf in de lengte gezien; de lengte is vrij.', 'Bar seen lengthwise; its length is free.'], 'IfcReinforcingBar', [6, 8, 10, 12, 16].map((d) => [`b500-${d}`, 'Wapeningsstaaf B500', 'Reinforcing bar B500', d, 'betonstaal-b500'])),
  shaped('wapeningsdoorsnede', 'Wapening in doorsnede', 'Reinforcement in section', ['Staaf dwars doorgesneden; het hart ligt in de oorsprong.', 'Bar cut across; its centre lies in the origin.'], 'IfcReinforcingBar', [6, 8, 10, 12, 16, 20].map((d) => [`b500-${d}`, `Staaf B500 rond ${d}`, `Bar B500 diameter ${d}`, 'betonstaal-b500', arc(0, 0, d / 2, 0, 345, 24)])),
  shaped('haakbeugel', 'Haakbeugel', 'Single-leg stirrup', ['Los been met een haak om de boven- en onderstaaf: de derde snede van een beugel.', 'Single leg hooked around the top and bottom bar: the third leg of a stirrup.'], 'IfcReinforcingBar', [[8, 430]].map(([d, h]) => [`${d}-${h}`, `Haakbeugel rond ${d}, hoog ${h}`, `Single-leg stirrup diameter ${d}, height ${h}`, 'betonstaal-b500', leg(d, h)])),
  shaped('beugel', 'Beugel', 'Stirrup', ['Gesloten beugel, buitenmaat b x h.', 'Closed stirrup, outer size b x h.'], 'IfcReinforcingBar', [[8, 330, 525], [8, 430, 525], [8, 430, 330], ...[...new Set([230, 280, 330, 380, 530, 630, 730, 830, 390, 410, 430, 450, 460, 480, 490, 495, 510, 545, ...CAVITIES.map((d) => d + 260)])].sort((a, b) => a - b).map((b) => [8, b, 430])].map(([d, b, h]) => [`${d}-${b}x${h}`, `Beugel rond ${d}, ${b} x ${h}`, `Stirrup diameter ${d}, ${b} x ${h}`, 'betonstaal-b500', stirrup(d, b, h)])),
  layered('heipaal', 'Heipaal', 'Driven pile', ['Vierkante of ronde prefab betonpaal in aanzicht, alleen als omtrek; de getekende lengte is vrij.', 'Square or round precast concrete pile in elevation, as an outline only; the length drawn is free.'], 'IfcPile', [...[220, 250, 290, 320].map((b) => [`vierkant-${b}`, 'Prefab heipaal vierkant', 'Square precast pile', b, 'beton-aanzicht']), ...[300, 400].map((d) => [`rond-${d}`, 'Prefab heipaal rond', 'Round precast pile', d, 'beton-aanzicht'])]),
  layered('oplegnok', 'Oplegnok', 'Bearing nib', ['Betonnen nok onder een geïsoleerde kanaalplaat, door de isolatie heen. Hij ligt achter de doorsnede en staat als gestippeld kruis op de tekening; de hoogte is vrij.', 'Concrete nib below an insulated hollow-core slab, through the insulation. It lies behind the section and is drawn as a dashed cross; its height is free.'], 'IfcBuildingElementPart', [['beton-120', 'Oplegnok', 'Bearing nib', 120, 'beton-verborgen']]),
  layered('stootvoeg', 'Open stootvoeg', 'Open head joint', ['Open voeg tussen twee stenen, die de spouw ventileert en water uitlaat. Hij ligt niet in elke doorsnede en staat als gestippeld kruis op de tekening; de hoogte is vrij.', 'Open joint between two bricks that ventilates the cavity and lets water out. It is not in every section and is drawn as a dashed cross; its height is free.'], 'IfcVoidingFeature', [['open-100', 'Open stootvoeg', 'Open head joint', 100, 'lucht']]),
  layered('pleisterlaag', 'Stuclaag', 'Plaster', ['Gipspleister op een binnenwand; de lengte is vrij.', 'Gypsum plaster on an inner wall; its length is free.'], 'IfcCovering', [['gips-10', 'Stuclaag', 'Plaster', 10, 'gipspleister']]),
  layered('bekisting', 'PS-kist', 'EPS formwork', ['Blijvende bekisting van EPS rond een funderingsbalk op palen; de lengte is vrij. De dikte is een voorbeeld.', 'Permanent EPS formwork round a foundation beam on piles; its length is free. The thickness is an example.'], 'IfcCovering', [['ps-80', 'PS-kist, EPS', 'EPS formwork', 80, 'isolatie-eps']]),
  fill('aanvulling', ['Aanvulling', 'Backfill'], ['Zand of grond rond de fundering; lengte en hoogte zijn vrij.', 'Sand or soil round the foundation; length and height are free.'], 'IfcEarthworksFill', [['zand', 'Zand', 'Sand', 'grondstof-zand'], ['grond', 'Grond', 'Soil', 'grondstof-klei']]),
  fill('kruipruimte', ['Kruipruimte', 'Crawl space'], ['Lege ruimte onder de begane grondvloer; lengte en hoogte zijn vrij.', 'Empty space below the ground floor; length and height are free.'], 'IfcSpace', [['leeg', 'Kruipruimte', 'Crawl space', 'lucht-kruipruimte']]),
  fill('opvulling', ['Opvulling', 'Filling'], ['Isolatie tussen de fundering en de isolatie van de vloer; lengte en hoogte zijn vrij.', 'Insulation between the foundation and the insulation of the floor; length and height are free.'], 'IfcCovering', [['eps', 'Opvulling, EPS', 'Filling, EPS', 'isolatie-eps']]),
  fill('dagkant', ['Dagkant', 'Reveal'], ['Dagkant van een opening, in aanzicht achter de doorsnede; de diepte en de lengte zijn vrij.', 'Reveal of an opening, seen behind the section; its depth and length are free.'], 'IfcCovering', [['gips', 'Dagkant, afgewerkt', 'Reveal, finished', 'gips'], ['metselwerk', 'Dagkant van het metselwerk', 'Reveal of the brickwork', 'metselwerk-baksteen'], ['hout', 'Dagkant van hout', 'Timber reveal', 'hout-plaatmateriaal-multiplex'], ['gevelplaat', 'Dagkant van gevelplaat', 'Reveal of cladding board', 'vezelcement'], ['aluminium', 'Waterslag', 'Sill flashing', 'metaal-aluminium'], ['vensterbank', 'Vensterbank', 'Window board', 'hout-plaatmateriaal-multiplex']]),
  clt([[20, 20, 20], [30, 30, 30], [30, 40, 30], [20, 20, 20, 20, 20], [30, 20, 20, 20, 30], [30, 20, 40, 20, 30], [20, 40, 20, 40, 20, 40, 20]]),
  sections('houten-deel', 'Houten stijl of regel', 'Timber stud or rail', ['Vuren', 'Spruce'], ['Rechthoekig vurenhout in doorsnede.', 'Rectangular spruce section.'], 'IfcMember', [
    ...[[28, 35], [28, 49], [38, 89], [38, 110], [38, 120], [38, 135], [38, 140], [38, 170], [38, 185], [38, 200], [38, 235], [38, 285], [38, 300], [18, 46], [17, 21], [17, 9], [71, 196], [90, 170]].map(([b, h]) => [b, h, 'hout-vuren-c18']),
  ]),
  sections('funderingsbalk', 'Funderingsbalk', 'Foundation beam', ['Funderingsbalk', 'Foundation beam'], ['Rechthoekige betonbalk in doorsnede.', 'Rectangular concrete beam section.'], 'IfcFooting', [
    [400, 400, 'beton-tpg'], [500, 400, 'beton-tpg'], [500, 600, 'beton-tpg'], ...[...new Set([600, 700, 800, 900, 460, 480, 500, 520, 530, 550, 560, 565, 580, 615, ...CAVITIES.map((d) => d + 330)])].sort((a, b) => a - b).map((b) => [b, 500, 'beton-tpg']),
  ]),
  sections('funderingsrib', 'Funderingsrib', 'Foundation rib', ['Rib', 'Rib'], ['Betonnen rib op een funderingsstrook, in doorsnede. De breedte is een voorbeeld.', 'Concrete rib on a strip footing, in section. Its width is an example.'], 'IfcFooting', [300, 350, 400, 450, 500, 600].map((b) => [b, 500, 'beton-tpg'])),
  shaped('gevelregel', 'Schuine gevelregel', 'Bevelled cladding rail', ['Regel achter de gevelbekleding, met een schuine bovenkant die water afvoert.', 'Rail behind the cladding, with a bevelled top that sheds water.'], 'IfcMember', [
    ['28x59', 'Gevelregel 28 x 59', 'Cladding rail 28 x 59', 'hout-vuren-gewolmaniseerd', [[0, 0], [28, 0], [28, 59], [0, 39]]],
  ]),
  shaped('kozijnhout', 'Kozijnhout', 'Window frame timber', ['Doorsnede van een houten kozijn of stelkozijn, met sponningen.', 'Section of a timber window frame or subframe, with rebates.'], 'IfcMember', [
    ['stijl-67x114', 'Kozijnstijl 67 x 114', 'Frame jamb 67 x 114', 'hout-meranti', [[0, 0], [67, 0], [67, 51], [54.5, 51], [54.5, 81], [67, 81], [67, 114], [17, 114], [17, 67], [0, 67]]],
    ['onderdorpel-67x114', 'Onderdorpel 67 x 114', 'Frame sill 67 x 114', 'hout-meranti', [[0, 0], [44, 0], [44, 14], [98.5, 14], [102, 0], [114, 0], [114, 45], [57, 54.5], [57, 67], [0, 67]]],
    ['bovendorpel-67x114', 'Bovendorpel 67 x 114', 'Frame head 67 x 114', 'hout-meranti', [[0, 17], [53, 17], [53, 7], [67, 7], [67, 0], [95, 0], [95, 5], [101, 5], [102, 0], [114, 0], [114, 43], [44, 55], [44, 67], [0, 67]]],
    ['schuifdeel-56x90', 'Onderregel schuifdeel 56 x 90', 'Sliding leaf rail 56 x 90', 'hout-meranti', [[0, 0], [56, 0], [56, 90], [40, 90], [40, 72], [16, 72], [16, 90], [0, 90]]],
    ['koepelrand-83x50', 'Opzetrand lichtkoepel 83 x 50', 'Rooflight rim 83 x 50', 'kunststof-pvc-hard', [[0, 0], [83, 0], [83, 50], [0, 50]]],
    ['kozijnverhoging-117x114', 'Kozijnverhoging 117 x 114', 'Frame extension 117 x 114', 'hout-meranti', [[0, 24], [44, 24], [44, 12], [114, 0], [114, 107], [104, 110], [104, 117], [66, 117], [66, 112], [36, 112], [36, 117], [0, 117]]],
    ['stelregel-40x45', 'Stelregel 40 x 45', 'Mounting rail 40 x 45', 'hout-vuren-c18', [[0, 0], [40, 0], [40, 45], [21, 45], [21, 31], [0, 31]]],
    ['stelregel-35x49', 'Stelregel 35 x 49', 'Mounting rail 35 x 49', 'hout-vuren-c18', [[0, 0], [35, 0], [35, 49], [16, 49], [16, 35], [0, 35]]],
    ['stelkozijn-61x60', 'Stelkozijn 61,5 x 60', 'Subframe 61.5 x 60', 'hout-vuren-c18', [[0, 0], [61.5, 0], [61.5, 60], [12.5, 60], [12.5, 30], [0, 30]]],
  ]),
  layered('deurblad', 'Deurblad', 'Door leaf', ['Houten deurblad van één dikte; de lengte is vrij.', 'Timber door leaf of one thickness; its length is free.'], 'IfcDoor', [['hout-54', 'Houten deurblad', 'Timber door leaf', 54, 'hout-meranti']]),
  shaped('drempel', 'Onderdorpel van een deur', 'Door threshold', ['Doorsnede van de dorpel onder een deur of schuifpui, met afschot naar buiten.', 'Section of the threshold below a door or sliding door, sloping outwards.'], 'IfcMember', [
    ['deur-114x85', 'Hardstenen dorpel 114 x 85', 'Stone threshold 114 x 85', 'natuursteen-hardsteen', [[0, 0], [114, 0], [114, 72], [60, 78], [60, 85], [0, 85]]],
    ['schuifpui-160x85', 'Onderdorpel schuifpui 160 x 85', 'Sliding door sill 160 x 85', 'hout-meranti', [[0, 0], [160, 0], [160, 68], [146, 70], [146, 78], [86, 78], [86, 85], [0, 85]]],
  ]),
  layered('trede', 'Traptrede', 'Stair tread', ['Houten traptrede in doorsnede; de lengte is de aantrede met de wel.', 'Timber stair tread in section; its length is the going plus the nosing.'], 'IfcStairFlight', [['vuren-40', 'Traptrede van vuren', 'Spruce stair tread', 40, 'hout-vuren-c18']]),
  layered('staalligger', 'Stalen ligger in de lengte', 'Steel beam lengthwise', ['Lijf, flens of plaat van een ligger, in de lengte gezien; de lengte is vrij.', 'Web, flange or plate of a beam, seen lengthwise; its length is free.'], 'IfcBeam', [['hea200-lijf', 'HEA200', 'HEA200', 170, 'staal-aanzicht'], ['flens-10', 'Flens HEA200', 'Flange HEA200', 10, 'staal-s235'], ['plaat-20', 'Oplegplaat', 'Bearing plate', 20, 'staal-s235'], ['plaat-15', 'Stalen plaat', 'Steel plate', 15, 'staal-s235'], ['schot-8', 'Schot in de ligger', 'Web stiffener', 8, 'staal-s235'], ['koker-100', 'Kolom K100/5', 'Column SHS 100 x 5', 100, 'staal-aanzicht']]),
  layered('oplegblok', 'Oplegblok', 'Padstone', ['Prefab betonblok dat de last van een ligger over het metselwerk spreidt; de lengte is vrij.', 'Precast concrete block that spreads the load of a beam over the masonry; its length is free.'], 'IfcBuildingElementPart', [['beton-140', 'Betonnen oplegblok', 'Concrete padstone', 140, 'beton-prefab']]),
  layered('balkdrager', 'Balkdrager', 'Joist hanger', ['Stalen balkdrager van opzij, tussen een balk en waar hij aan hangt; de hoogte is vrij.', 'Steel joist hanger seen from the side, between a joist and what it hangs on; its height is free.'], 'IfcDiscreteAccessory', [['staal-2', 'Balkdrager', 'Joist hanger', 2, 'staal-thermisch-verzinkt']]),
  fill('aangieting', ['Aanstorting', 'Concrete infill'], ['Beton of gietmortel waarmee een ruimte in het werk wordt gevuld; lengte en hoogte zijn vrij.', 'Concrete or grout that fills a space on site; length and height are free.'], 'IfcBuildingElementPart', [['beton', 'Aanstorting, beton', 'Infill, concrete', 'beton-tpg']]),
  fill('wandvlak', ['Wand in de lengte', 'Wall lengthwise'], ['Wand die in zijn eigen vlak is doorgesneden; lengte en hoogte zijn vrij.', 'Wall cut in its own plane; length and height are free.'], 'IfcWall', [['kalkzandsteen', 'Kalkzandsteen', 'Sand-lime blockwork', 'kalkzandsteen'], ['metselwerk', 'Metselwerk van baksteen', 'Brickwork', 'metselwerk-baksteen'], ['poriso', 'Poriso', 'Poriso blockwork', 'metselwerk-poriso'], ['beton', 'Beton, in het werk gestort', 'Concrete, cast in place', 'beton-tpg'], ['clt', 'CLT-wand', 'CLT wall', 'hout-vuren-clt'], ['stijl', 'Houten stijl of regel', 'Timber stud or rail', 'hout-vuren-c18']]),
  glazing([
    { id: 'hr-plus-plus-24', names: ['Isolatieglas HR++ 4-16-4, dubbel', 'Insulating glass HR++ 4-16-4, double'], sizes: [4, 16, 4], cavity: 'gasspouw-hr-plus-plus' },
    { id: 'drievoudig-36', names: ['Isolatieglas HR+++ 4-12-4-12-4, driedubbel', 'Insulating glass HR+++ 4-12-4-12-4, triple'], sizes: [4, 12, 4, 12, 4], cavity: 'gasspouw-hr-plus-plus-plus' },
    { id: 'velux-70', names: ['VELUX beglazing 70, dubbel, 6,8-16-4', 'VELUX glazing 70, double, 6.8-16-4'], sizes: [6.8, 16, 4], cavity: 'gasspouw-velux-70' },
    { id: 'velux-66sg', names: ['VELUX beglazing 66SG, driedubbel, 6,8-13-3-13-4', 'VELUX glazing 66SG, triple, 6.8-13-3-13-4'], sizes: [6.8, 13, 3, 13, 4], cavity: 'gasspouw-velux-66sg' },
  ]),
  { folder: 'dakraam', names: ['Dakraam', 'Roof window'], text: ['Kozijn en vleugel van een dakraam in de lengte van de helling. Vereenvoudigd naar de maten op het productblad van de VELUX GGL, versie van 3 december 2026; geen fabriekstekening.', 'Frame and sash of a roof window along the slope. Simplified from the sizes on the data sheet of the VELUX GGL, version of 3 December 2026; not a drawing of the maker.'], ifc: 'IfcWindow', types: VELUX, parameters: [choice(VELUX)], nodes: [{ id: 'vorm', type: 'typeShape@1', inputs: [] }] },
  { folder: 'muurafdekking', names: ['Muurafdekking', 'Wall capping'], text: ['Gezette aluminium kap op een dakrand; de breedte is vrij.', 'Folded aluminium capping on a roof edge; its width is free.'], ifc: 'IfcCovering', types: [{ id: 'aluminium-60', name: 'Aluminium dakrandkap, 60 mm hoog', english: 'Aluminium parapet capping, 60 mm high', values: { material: 'metaal-aluminium' } }], parameters: [choice([{ values: { material: 'metaal-aluminium' } }]), LENGTH], nodes: [region('kap', [corners([[0, 0], [2, 0], [2, 58], ['L - 2', 58], ['L - 2', 0], ['L', 0], ['L', 60], [0, 60]])])] },
  shaped('hoekanker', 'Hoekanker', 'Angle bracket', ['Stalen hoekanker in doorsnede, zonder schroeven.', 'Steel angle bracket in section, without its screws.'], 'IfcDiscreteAccessory', [
    ...[[70, 70], [100, 70], [100, 100]].map(([a, b]) => [`${a}x${b}x3`, `Hoekanker ${a} x ${b} x 3`, `Angle bracket ${a} x ${b} x 3`, 'staal-thermisch-verzinkt', [[0, 0], [a, 0], [a, b], [a - 3, b], [a - 3, 3], [0, 3]]]),
  ]),
  shaped('zetwerk', 'Zetwerk', 'Folded sheet metal', ['Gezet aluminium of staal in doorsnede.', 'Folded aluminium or steel in section.'], 'IfcCovering', [
    ['druiplijst-20x45', 'Druiplijst 20 x 45', 'Drip edge 20 x 45', 'metaal-aluminium', [[18, 0], [20, 0], [20, 21], [2, 26], [2, 45], [0, 45], [0, 24], [18, 19]]],
    ...[338, 348, 358, 368, 378, 388, 398, 408, 418, 428, 438, 448, 458, 468, 478].map((h) => [`gevelband-150x${h}`, `Gevelband 150 x ${h}`, `Facade band 150 x ${h}`, 'metaal-aluminium', [[0, 0], [2, 0], [2, 23], [150, 20], [150, 22], [2, 25], [2, h - 47], [150, h - 44], [150, h - 42], [2, h - 45], [2, h], [0, h]]]),
    ...[99, 129, 159, 164].map((b) => [`waterslag-${b}x71`, `Waterslag ${b} x 71`, `Sill flashing ${b} x 71`, 'metaal-aluminium', [[0, 47], [b - 2, 32], [b - 2, 0], [b, 0], [b, 34], [2, 49], [2, 71], [0, 71]]]),
    ['afdekprofiel-28x45', 'Afdekprofiel 28 x 45', 'Cover flashing 28 x 45', 'metaal-aluminium', [[0, 43], [26, 43], [26, 0], [28, 0], [28, 45], [0, 45]]],
    ...[78, 108, 138].map((b) => [`randprofiel-${b}x24`, `Randprofiel ${b} x 24`, `Edge profile ${b} x 24`, 'staal-thermisch-verzinkt', [[0, 0], [b, 0], [b, 24], [b - 1, 24], [b - 1, 1], [0, 1]]]),
    ['afvoerrooster-100x50', 'Afvoerrooster 100 x 50', 'Drainage grating 100 x 50', 'staal-thermisch-verzinkt', [[0, 0], [3, 0], [3, 42], [97, 42], [97, 0], [100, 0], [100, 50], [0, 50]]],
    ...[...new Set([190, 385, 405, 425, 455, 465, 485, 505, 535, ...CAVITIES.flatMap((d) => [d + 255, d + 335])])].sort((a, b) => a - b).map((b) => [`dakrandkap-${b}x60`, `Dakrandkap ${b} x 60`, `Parapet capping ${b} x 60`, 'metaal-aluminium', [[0, 0], [2, 0], [2, 58], [b - 2, 58], [b - 2, 0], [b, 0], [b, 60], [0, 60]]]),
  ]),
];

/* Properties. A product value is an assumption: the product on site decides. */
const ISO = 'NEN-EN-ISO 10456, tabel 3';
const PRODUCT = 'Aanname voor een gangbaar product; neem de gedeclareerde waarde van het gekozen product.';
const A1 = ['A1', 'Beschikking 96/603/EG'];
const WOOD = ['D-s2,d0', 'Beschikking 2003/593/EG, constructiehout'];
const CLT_PANEL = ['D-s2,d0', 'Verordening (EU) 2017/2293, CLT en LVL'];
const PANEL = ['D-s2,d0', 'Beschikking 2003/43/EG, houtachtige platen vanaf 9 mm'];
const EN5 = 'NEN-EN 1995-1-2, tabel 3.1';
/** The conductivity of a cavity for which the whole pane has U in its middle; glass itself has 1.0. */
const gas = (u, cavity, panes) => Number((cavity / 1000 / (1 / u - 0.17 - panes / 1000)).toFixed(4));
const MIDDLE = (u, from) => `Afgeleid uit Ug = ${u} W/m2K in het midden van het glas (${from}); de rand van het glas is apart gerekend.`;
const PROPERTIES = {
  'beton-tpg': [2.0, ISO, A1], 'beton-prefab': [2.0, ISO, A1], 'grondstof-zand': [2.0, ISO, null], 'grondstof-klei': [1.5, ISO, null], 'grondstof-split': [0.7, 'Aanname voor droog, los gestort split', null], zandcement: [1.0, ISO, A1], anhydriet: [1.2, 'Aanname, dichtheid 2000 kg/m3', A1], 'mortel-cement': [1.0, ISO, A1],
  gips: [0.25, ISO, ['A2-s1,d0', 'Beschikking 2006/673/EG']], vezelcement: [0.35, 'Aanname, dichtheid 1500 kg/m3', null],
  'hout-vuren-clt': [0.13, ISO, CLT_PANEL, [0.65, EN5]], 'hout-vuren-c18': [0.13, ISO, WOOD, [0.65, EN5]], 'hout-vuren-gewolmaniseerd': [0.13, ISO, WOOD, [0.65, EN5]], 'hout-naald': [0.13, ISO, null, [0.9, EN5]], 'hout-meranti': [0.13, ISO, null, null],
  'hout-plaatmateriaal-multiplex': [0.17, ISO, PANEL, [1.0, EN5]], 'hout-plaatmateriaal-osb': [0.13, ISO, PANEL, [0.9, EN5]],
  'isolatie-glaswol': [0.035, PRODUCT, A1], 'isolatie-steenwol': [0.037, PRODUCT, A1], 'isolatie-eps': [0.036, PRODUCT, null], 'isolatie-xps': [0.034, PRODUCT, null], 'isolatie-pir': [0.023, PRODUCT, null],
  gipspleister: [0.51, 'Materialendatabase van Open Heatloss Studio, stucwerk gips', A1], 'hout-plaatmateriaal-mdf': [0.14, 'Materialendatabase van Open Heatloss Studio, MDF', null],
  keramiek: [1.0, ISO, A1], 'metaal-lood': [35, ISO, A1], 'metaal-zink': [110, ISO, A1], 'staal-s235': [50, ISO, A1], 'staal-aanzicht': [50, ISO, A1],
  'natuursteen-hardsteen': [2.3, 'NEN-EN-ISO 10456, tabel 3, kalksteen, extra hard', A1], 'kunststof-pvc-hard': [0.17, ISO, null],
  epdm: [0.25, ISO, null], elastomeer: [0.25, 'Aanname: als massief polyurethaan', null], bitumen: [0.23, ISO, null], 'staal-thermisch-verzinkt': [50, ISO, A1], 'metaal-aluminium': [160, ISO, A1],
  'folie-dampremmend': [0.33, ISO, null], 'folie-dampopen': [0.22, ISO, null], 'tape-luchtdicht': [0.33, 'Aanname: als polyetheen', null], 'betonstaal-b500': [50, ISO, A1],
  kalkzandsteen: [1.0, 'Aanname, dichtheid 1750 kg/m3', A1], 'metselwerk-poriso': [0.56, 'Materialendatabase van Open Heatloss Studio, A2 (Poriso)', A1], 'metselwerk-baksteen': [0.8, 'Aanname, dichtheid 1900 kg/m3', A1], cellenbeton: [0.12, 'Aanname voor een isolerend kimblok; neem de waarde van het product', A1],
  'beton-aanzicht': [2.3, 'Aanname: als gewapend beton', A1], 'beton-kanaalplaat': [1.4, 'Aanname: beton en kanalen als één laag', A1], lucht: [0.025, ISO, null],
  'beton-verborgen': [2.3, 'Aanname: als gewapend beton', A1], 'lucht-kruipruimte': [2.2, 'Aanname: stilstaande lucht, 0,51 m hoog met R = 0,23 m2K/W (NEN-EN-ISO 6946, warmte omlaag)', null],
  'isolatie-rockwool-rockfit-mono-next': [0.034, 'Opgave ROCKWOOL, productblad Rockfit Mono Next, geraadpleegd 2026-12-23', ['A1', 'Opgave ROCKWOOL, productblad Rockfit Mono Next']],
  'isolatie-isover-mupan-ultra-xs': [0.032, 'Opgave ISOVER, productblad Mupan Ultra XS 01/2024, zonder het effect van de folie', ['A1', 'Opgave ISOVER, productblad Mupan Ultra XS 01/2024']],
  'isolatie-kingspan-kooltherm-k108': [0.018, 'Opgave Kingspan, brochure Kooltherm K108; de maten volgens een leverancier, geraadpleegd 2026-12-23', ['C-s1,d0', 'Opgave van een leverancier, geraadpleegd 2026-12-23']],
  'isolatie-kingspan-therma-tr26': [0.022, 'Opgave Kingspan, productblad Therma TR26, versie 18, 02/2025', ['E', 'Opgave Kingspan, productblad Therma TR26, versie 18, 02/2025']],
  'isolatie-rockwool-rhinoxx': [0.04, 'Opgave ROCKWOOL, productblad Rhinoxx, november 2022', ['A2-s1,d0', 'Opgave ROCKWOOL, productblad Rhinoxx, november 2022']],
'glas-helder': [1.0, ISO, A1],
  'gasspouw-hr-plus-plus': [gas(1.1, 16, 8), MIDDLE('1,1', 'richtwaarde voor HR++'), null], 'gasspouw-hr-plus-plus-plus': [gas(0.7, 24, 12), MIDDLE('0,7', 'richtwaarde voor HR+++'), null],
  'gasspouw-velux-70': [gas(1.0, 16, 10.8), MIDDLE('1,0', 'opgave VELUX, productblad GGL, 3-12-2026'), null], 'gasspouw-velux-66sg': [gas(0.6, 26, 13.8), 'Aanname: Ug = 0,6 W/m2K; het productblad geeft alleen Uw = 1,0 W/m2K voor het hele raam.', null],
  'glas-afstandhouder': [gas(1.1, 16, 8), 'Gelijk aan de gasspouw: het verlies door de rand van het glas telt apart mee in de U-waarde van het raam.', null],
};
/** Density in kg/m3, for the weight of a build-up. Mean values: a calculation of the structure takes those of NEN-EN 1991-1-1 or of the product. */
const DENSITY = {
  'natuursteen-hardsteen': 2600, 'kunststof-pvc-hard': 1390,
  gipspleister: 1300, 'hout-plaatmateriaal-mdf': 750, keramiek: 2000, 'metaal-lood': 11300, 'metaal-zink': 7200, 'staal-s235': 7850, 'staal-aanzicht': 7850,
  'beton-tpg': 2500, 'beton-prefab': 2500, 'grondstof-zand': 1800, 'grondstof-klei': 1800, 'grondstof-split': 1600, zandcement: 2000, anhydriet: 2000, 'mortel-cement': 2000, gips: 900, vezelcement: 1500, 'hout-vuren-clt': 500, 'hout-vuren-c18': 380, 'hout-vuren-gewolmaniseerd': 450, 'hout-naald': 450, 'hout-meranti': 600, 'hout-plaatmateriaal-multiplex': 550, 'hout-plaatmateriaal-osb': 650, 'isolatie-glaswol': 25, 'isolatie-steenwol': 100, 'isolatie-eps': 20, 'isolatie-xps': 35, 'isolatie-pir': 35, epdm: 1200, bitumen: 1100, 'staal-thermisch-verzinkt': 7850, 'metaal-aluminium': 2700, 'isolatieglas-hr-plus-plus': 850,
  'beton-aanzicht': 2500, elastomeer: 500, kalkzandsteen: 1750, 'metselwerk-poriso': 1200, 'glas-helder': 2500, 'metselwerk-baksteen': 1900, cellenbeton: 600, 'beton-kanaalplaat': 1540, lucht: 1.2, 'lucht-kruipruimte': 1.2, 'beton-verborgen': 2500,
  'isolatie-rockwool-rockfit-mono-next': 40, 'isolatie-isover-mupan-ultra-xs': 40, 'isolatie-kingspan-kooltherm-k108': 35, 'isolatie-kingspan-therma-tr26': 30, 'isolatie-rockwool-rhinoxx': 130,
  'folie-dampremmend': 950, 'folie-dampopen': 400, 'tape-luchtdicht': 950, 'betonstaal-b500': 7850,
};
/** Materials the other file does not have. */
const EXTRA = [
  { id: 'gipspleister', names: ['gipspleister', 'gypsum plaster'], category: 'other', base: 'gips', type: 'pleister', pattern: 'CUSTOM_0_pleister', colour: [0.94, 0.93, 0.9] },
  { id: 'grondstof-split', names: ['grondstof split', 'grit'], category: 'earth', base: 'grondstof', type: 'split', pattern: 'NEN47_27_grind', colour: [0.8, 0.77, 0.71] },
  { id: 'isolatie-xps', names: ['isolatie XPS', 'XPS insulation'], category: 'insulation', base: 'isolatie', type: 'XPS', pattern: 'NEN47_17_isolatie', colour: [0.78, 0.86, 0.93] },
  { id: 'folie-dampremmend', names: ['dampremmende folie', 'vapour-retarding foil'], category: 'other', base: 'folie', type: 'dampremmend', pattern: 'CUSTOM_0_folie', colour: [0.78, 0.08, 0.36] },
  { id: 'folie-dampopen', names: ['dampopen folie', 'vapour-open foil'], category: 'other', base: 'folie', type: 'dampopen', pattern: 'CUSTOM_0_folie', colour: [0.08, 0.4, 0.75] },
  { id: 'tape-luchtdicht', names: ['luchtdichte tape', 'airtight tape'], category: 'other', base: 'tape', pattern: 'CUSTOM_0_folie', colour: [0.13, 0.55, 0.23] },
  { id: 'beton-kanaalplaat', names: ['beton, kanaalplaat', 'concrete, hollow-core slab'], category: 'concrete', base: 'beton', type: 'kanaalplaat', pattern: 'NEN47_6_gewapend_beton_prefab', colour: [0.7, 0.7, 0.7] },
  { id: 'beton-aanzicht', names: ['prefab beton, in aanzicht', 'precast concrete, in elevation'], category: 'concrete', base: 'beton', type: 'prefab', pattern: 'CUSTOM_0_aanzicht', colour: [0.86, 0.86, 0.85] },
  { id: 'kunststof-pvc-hard', names: ['hard pvc', 'rigid PVC'], category: 'plastic', base: 'kunststof', type: 'pvc', pattern: 'NEN47_22_kunststof', colour: [0.88, 0.89, 0.9] },
  { id: 'staal-aanzicht', names: ['staal, in aanzicht', 'steel, in elevation'], category: 'metal', base: 'staal', type: 'S235', pattern: 'CUSTOM_0_aanzicht', colour: [0.86, 0.88, 0.9] },
  { id: 'elastomeer', names: ['elastomeer', 'elastomer'], category: 'plastic', base: 'elastomeer', pattern: 'NEN47_22_kunststof', colour: [0.2, 0.35, 0.5] },
  { id: 'lucht', names: ['lucht', 'air'], category: 'other', base: 'lucht', pattern: 'CUSTOM_0_lucht', colour: [1, 1, 1] },
  { id: 'lucht-kruipruimte', names: ['lucht in de kruipruimte', 'air in the crawl space'], category: 'other', base: 'lucht', type: 'kruipruimte', pattern: 'CUSTOM_0_lucht', colour: [1, 1, 1] },
  { id: 'beton-verborgen', names: ['prefab beton, achter de doorsnede', 'precast concrete, behind the section'], category: 'concrete', base: 'beton', type: 'prefab', pattern: 'CUSTOM_0_verborgen', colour: [0.7, 0.7, 0.7] },
  ...[['rockwool-rockfit-mono-next', 'ROCKWOOL Rockfit Mono Next', [0.86, 0.8, 0.55]], ['isover-mupan-ultra-xs', 'ISOVER Mupan Ultra XS', [0.98, 0.87, 0.4]], ['kingspan-kooltherm-k108', 'Kingspan Kooltherm K108', [0.93, 0.72, 0.78]], ['kingspan-therma-tr26', 'Kingspan Therma TR26', [0.95, 0.85, 0.6]], ['rockwool-rhinoxx', 'ROCKWOOL Rhinoxx', [0.86, 0.8, 0.55]]].map(([id, name, colour]) => ({ id: `isolatie-${id}`, names: [`isolatie ${name}`, `${name} insulation`], category: 'insulation', base: 'isolatie', type: name, pattern: 'NEN47_17_isolatie', colour })),
  { id: 'vezelcement', names: ['vezelcement', 'fibre cement'], category: 'board', base: 'vezelcement', pattern: 'NEN47_16_bekledingsplaat', colour: [0.72, 0.73, 0.74] },
...[['hr-plus-plus', 'HR++'], ['hr-plus-plus-plus', 'HR+++'], ['velux-70', 'VELUX 70'], ['velux-66sg', 'VELUX 66SG']].map(([id, name]) => ({ id: `gasspouw-${id}`, names: [`gasspouw ${name}`, `gas-filled cavity ${name}`], category: 'glass', base: 'glas', type: name, pattern: 'CUSTOM_0_lucht', colour: [1, 1, 1], opacity: 0.2 })),
  { id: 'glas-afstandhouder', names: ['afstandhouder in isolatieglas', 'spacer in insulating glass'], category: 'glass', base: 'glas', type: 'afstandhouder', pattern: 'NEN47_22_kunststof', colour: [0.35, 0.36, 0.4] },
];

export function properties() {
  const base = '/library/nl/material-properties';
  return serialize({
    header: header(PROPERTIES_ID, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }, { uri: DETAIL_SCHEMA_ID }, { uri: MATERIALS_ID }],
    schemas: {},
    data: [
      ...EXTRA.map(({ names, ...m }) => ({ path: `/library/nl/materials/${m.id}`, attributes: { 'openaec::label': names[0], 'openaec::library::names': T(...names), 'openaec::library::material': { opacity: 1, ...m } } })),
      ...Object.entries(PROPERTIES).map(([id, [conductivity, basis, fire, char]]) => ({
        path: `${base}/${id}`,
        attributes: {
          'openaec::label': id,
          'openaec::links': [{ relation: 'material', target: `/library/nl/materials/${id}` }],
          'openaec::library::properties': {
            material: id, conductivity, conductivitySource: basis, assumed: /^Aanname/.test(basis), ...(DENSITY[id] ? { density: DENSITY[id] } : {}),
            ...(fire ? { reactionToFire: fire[0], reactionToFireSource: fire[1] } : {}),
            ...(char ? { charringRate: char[0], charringRateSource: char[1] } : {}),
          },
        },
      })),
    ],
  });
}

function family({ folder, names, text, ifc, types, parameters, formulas = [], constraints = [], nodes }) {
  const path = `/library/nl/detailonderdelen/${folder}`;
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }, { uri: MATERIALS_ID }, { uri: PROPERTIES_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': names[0],
        'openaec::library::family': { id: `nl-${folder}`, version: VERSION, status: 'proof', category: 'parts', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final' },
        'openaec::library::names': T(...names),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [IFC(ifc), NLSFB],
        'openaec::library::provenance': { source: 'Principedetails van 3BM, opnieuw opgezet voor de OpenAEC Library', rights: 'own', note: 'De maten zijn die van de details in de bibliotheek.' },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': formulas,
        'openaec::parametric::constraints': constraints,
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::names': T(t.name, t.english),
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: [t.english], values: Object.entries(t.values).map(([parameter, v]) => ({ parameter, [typeof v === 'number' ? 'number' : 'text']: v })) },
        ...(t.shape ? { 'openaec::library::shape': t.shape } : {}),
      },
    }))],
  });
  return { path, document };
}

export const build = () => FAMILIES.map(family);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-layers.mjs')) {
  const made = build();
  const write = (path, text) => {
    const url = new URL(`library/${path}`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  };
  for (const { path, document } of made) write(`${path.replace('/library/', '')}/family.ifcx`, document);
  write('nl/materials/properties.ifcx', properties());
  updateCollection(new URL('library/nl/library.ifcx', root), {
    // import-elements.mjs keeps a family of its own in the same folder.
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(`${made.length} families`);
}
