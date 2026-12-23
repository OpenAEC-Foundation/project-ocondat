// Makes the parts that building details are put together from: layers with a
// free length, timber sections, membranes, and small parts with a fixed section.
// Also the properties of materials for heat and fire, each with its source.
//   node tools/library/import-layers.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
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
  const types = rows.map(([id, name, english, material, loop]) => ({ id, name, english, values: { material }, shape: { regions: [{ material, loops: typeof loop[0][0] === 'number' ? [loop] : loop }] } }));
  return { folder, names: [nl, en], text, ifc, types, parameters: [choice(types)], nodes: [{ id: 'vorm', type: 'typeShape@1', inputs: [] }] };
};

/** Fill has no thickness of its own: both sizes belong to the place. */
const fill = (folder, rows) => {
  const types = rows.map(([id, name, english, material]) => ({ id, name, english, values: { material } }));
  return {
    folder, names: ['Aanvulling', 'Backfill'], text: ['Zand of grond rond de fundering; lengte en hoogte zijn vrij.', 'Sand or soil round the foundation; length and height are free.'], ifc: 'IfcEarthworksFill', types,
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
/** Points on a circle, from one angle to another. */
const arc = (x, y, r, from, to, n) => Array.from({ length: n }, (_, i) => { const t = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180; return [x + r * Math.cos(t), y + r * Math.sin(t)].map((v) => Number(v.toFixed(2)) + 0); });
const rounded = (x0, y0, x1, y1, r) => [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, from]) => arc(x, y, r, from, from + 90, 5));
/** The bend goes round a mandrel of 4 d. */
/** A single leg of a stirrup, hooked around a bar of 16 above and below; the bar lies at x = 0. */
const leg = (d, h) => { const [r, R, t] = [8, 8 + d, 48]; return [[[R, h - R - t], ...arc(0, h - R, R, 0, 180, 9), ...arc(0, R, R, 180, 360, 9), [R, R + t], [r, R + t], ...arc(0, R, r, 360, 180, 9), ...arc(0, h - R, r, 180, 0, 9), [r, h - R - t]]]; };
const stirrup = (d, b, h) => [rounded(0, 0, b, h, 3 * d), rounded(d, d, b - d, h - d, 2 * d)];

/** A pan tile across the slope: one wave of 300 wide, `th` thick. */
const wave = (to, th = 13) => { const xs = Array.from({ length: Math.round(to / 15) + 1 }, (_, i) => i * 15); const y = (x) => Number((12 * (1 - Math.cos((2 * Math.PI * x) / 300))).toFixed(1)); return [xs.map((x) => [x, y(x)]), xs.map((x) => [x, y(x) + th]).reverse()]; };
const VERGE = (() => { const [under, over] = wave(195); return [...under, [200, under.at(-1)[1]], [200, -90], [213, -90], [213, over[0][1]], ...over]; })();

const FAMILIES = [
  bevelled(layered('plaat', 'Plaat', 'Board', ['Plaat van één materiaal; de lengte is vrij.', 'Board of one material; its length is free.'], 'IfcPlate', [
    ['gips-12-5', 'Gipsplaat', 'Gypsum board', 12.5, 'gips'], ['gips-15', 'Gipsplaat', 'Gypsum board', 15, 'gips'],
    ['multiplex-9', 'Multiplex', 'Plywood', 9, 'hout-plaatmateriaal-multiplex'], ['multiplex-18', 'Multiplex', 'Plywood', 18, 'hout-plaatmateriaal-multiplex'],
    ['osb-12', 'OSB', 'OSB', 12, 'hout-plaatmateriaal-osb'], ['gevelhout-18', 'Houten gevelbekleding', 'Timber cladding', 18, 'hout-naald'],
    ['plint-15', 'Vezelcementplaat', 'Fibre cement board', 15, 'vezelcement'], ['gevelplaat-6', 'Vezelcement gevelplaat', 'Fibre cement cladding board', 6, 'vezelcement'], ['gevelplaat-8', 'Vezelcement gevelplaat', 'Fibre cement cladding board', 8, 'vezelcement'],
    ['betontegel-50', 'Betontegel', 'Concrete paver', 50, 'beton-tpg'],
  ])),
  bevelled(layered('isolatielaag', 'Isolatielaag', 'Insulation layer', ['Isolatie van één dikte; de lengte is vrij.', 'Insulation of one thickness; its length is free.'], 'IfcCovering', [
    ...[50, 89, 110, 130, 135, 140, 150, 170, 185, 200, 235, 285, 300].map((d) => [`glaswol-${d}`, 'Glaswol', 'Glass wool', d, 'isolatie-glaswol']),
    ...[7, 10, 20, 36, 60, 240, 250, 280, 290, 320, 330].map((d) => [`steenwol-${d}`, 'Steenwol', 'Stone wool', d, 'isolatie-steenwol']),
    ...[70, 100, 120, 150, 170, 185, 200, 235, 250].map((d) => [`eps-${d}`, 'EPS', 'EPS', d, 'isolatie-eps']),
    ...[70, 120, 135, 150, 170, 190, 210, 215, 240, 265].map((d) => [`xps-${d}`, 'XPS', 'XPS', d, 'isolatie-xps']), ...[20, 35, 60, 100, 140, 160, 180, 200].map((d) => [`pir-${d}`, 'PIR', 'PIR', d, 'isolatie-pir']),
  ])),
  // A pitched roof: battens, tiles, gutter and what the roof stands on.
  layered('lat', 'Tengel en panlat', 'Counter batten and batten', ['Lat in de lengte gezien; de lengte is vrij.', 'Batten seen lengthwise; its length is free.'], 'IfcMember', [['tengel-25', 'Tengel', 'Counter batten', 25, 'hout-vuren-c18'], ['panlat-22', 'Panlat', 'Tile batten', 22, 'hout-vuren-c18']]),
  sections('panlat', 'Panlat en tengel in doorsnede', 'Batten in section', ['Lat', 'Batten'], ['Lat van het pannendak, dwars doorgesneden.', 'Batten of the tiled roof, cut across.'], 'IfcMember', [[50, 22, 'hout-vuren-c18'], [50, 25, 'hout-vuren-c18'], [50, 37, 'hout-vuren-c18']]),
  shaped('dakpan', 'Dakpan', 'Roof tile', ['Keramische dakpan in doorsnede; in de lengte met een latafstand van 345 mm.', 'Clay roof tile in section; lengthwise for battens 345 mm apart.'], 'IfcCovering', [
    ['lengte-420', 'Dakpan', 'Roof tile', 'keramiek', [[-30, 0], [-20, 0], [-20, -18], [-2, -18], [-2, 0], [50, 0], [315, 15], [390, 15], [390, 29], [315, 29], [50, 14], [-30, 14]]],
    ['dwars-300', 'Dakpan, dwars', 'Roof tile, across', 'keramiek', wave(300).flat()], ['gevelpan-213', 'Gevelpan', 'Verge tile', 'keramiek', VERGE],
    ['nokvorst-230', 'Nokvorst', 'Ridge tile', 'keramiek', [...arc(0, 0, 115, 0, 180, 25), ...arc(0, 0, 100, 180, 0, 25)]],
  ]),
  shaped('dakgoot', 'Dakgoot', 'Gutter', ['Bakgoot van zink in doorsnede.', 'Zinc box gutter in section.'], 'IfcPipeSegment', [['bak-165x110', 'Zinken bakgoot', 'Zinc box gutter', 'metaal-zink', [[0, 0], [150, 0], [150, 98], [163, 98], [163, 85], [165, 85], [165, 100], [148, 100], [148, 2], [2, 2], [2, 110], [0, 110]]]]),
  shaped('muurplaat', 'Muurplaat', 'Wall plate', ['Houten muurplaat met een schuine bovenkant voor een dak van 40 graden.', 'Timber wall plate, bevelled for a roof of 40 degrees.'], 'IfcMember', [['120x160', 'Muurplaat 120 x 160', 'Wall plate 120 x 160', 'hout-vuren-c18', [[0, 0], [120, 0], [120, 59.3], [0, 160]]]]),
  shaped('isolatiewig', 'Isolatiewig', 'Insulation wedge', ['Op maat gesneden isolatie waar het dak op de spouw aansluit.', 'Insulation cut to size where the roof meets the cavity.'], 'IfcCovering', [['dakvoet-170', 'Isolatie op maat, steenwol', 'Insulation cut to size, stone wool', 'isolatie-steenwol', [[0, 0], [170, 0], [170, 152.2], [63.8, 25.7], [0, 79.3]]]]),
  shaped('staalprofiel', 'Staalprofiel', 'Steel section', ['Gewalst staalprofiel in doorsnede, zonder afrondingen.', 'Rolled steel section, without its fillets.'], 'IfcBeam', [['hea200', 'HEA200', 'HEA200', 'staal-s235', [[0, 0], [200, 0], [200, 10], [103.25, 10], [103.25, 180], [200, 180], [200, 190], [0, 190], [0, 180], [96.75, 180], [96.75, 10], [0, 10]]]]),
  layered('dekvloer', 'Dekvloer', 'Screed', ['Dekvloer van één dikte; de lengte is vrij.', 'Screed of one thickness; its length is free.'], 'IfcCovering', [
    ...[50, 60, 70, 80, 90].map((d) => [`zandcement-${d}`, 'Zandcementdekvloer', 'Sand-cement screed', d, 'zandcement']), ['anhydriet-50', 'Anhydrietvloer', 'Anhydrite screed', 50, 'anhydriet'],
  ]),
  layered('betonlaag', 'Betonlaag', 'Concrete layer', ['Vloer, druklaag of wand van beton; de lengte is vrij.', 'Concrete slab, topping or wall; its length is free.'], 'IfcSlab', [
    ...[200, 260, 320].map((d) => [`kanaalplaat-${d}`, 'Kanaalplaatvloer', 'Hollow-core slab', d, 'beton-kanaalplaat']), ['strook-200', 'Funderingsstrook', 'Strip footing', 200, 'beton-tpg'],
    ['druklaag-100', 'Druklaag', 'Concrete topping', 100, 'beton-tpg'], ['druklaag-180', 'Druklaag', 'Concrete topping', 180, 'beton-tpg'], ['vloer-200', 'Betonvloer', 'Concrete slab', 200, 'beton-tpg'], ['wand-200', 'Prefab betonwand', 'Precast concrete wall', 200, 'beton-prefab'],
  ]),
  layered('ballastlaag', 'Ballastlaag', 'Ballast layer', ['Losse laag die massa geeft aan een lichte vloer; de lengte is vrij.', 'Loose layer that gives mass to a light floor; its length is free.'], 'IfcCovering', [
    ...[60, 80, 100, 120, 150].map((d) => [`split-${d}`, 'Split, los gestort', 'Loose grit', d, 'grondstof-split']),
  ]),
  layered('steenlaag', 'Steen en blok', 'Brick and block', ['Metselwerk of lijmwerk van één dikte; de lengte is vrij.', 'Brickwork or blockwork of one thickness; its length is free.'], 'IfcWall', [
    ...[100, 120, 150].map((d) => [`kalkzandsteen-${d}`, 'Kalkzandsteen', 'Sand-lime blockwork', d, 'kalkzandsteen']), ['baksteen-100', 'Metselwerk van baksteen', 'Brickwork', 100, 'metselwerk-baksteen'],
    ...[100, 120, 150].map((d) => [`kimblok-${d}`, 'Isolerend kimblok', 'Insulating base block', d, 'cellenbeton']),
  ]),
  layered('spouwanker', 'Spouwanker', 'Cavity tie', ['Anker tussen twee spouwbladen, in de lengte gezien; de lengte is vrij.', 'Tie between two leaves of a cavity wall, seen lengthwise; its length is free.'], 'IfcDiscreteAccessory', [['rvs-4', 'Spouwanker', 'Cavity tie', 4, 'staal-thermisch-verzinkt']]),
  shaped('kanaal', 'Kanaal in een vloer', 'Core of a slab', ['Holte in een kanaalplaat, in doorsnede.', 'Hollow core of a slab, in section.'], 'IfcVoidingFeature', [140, 200, 260].map((h) => [`110x${h}`, `Kanaal 110 x ${h}`, `Core 110 x ${h}`, 'lucht', rounded(0, 0, 110, h, 50)])),
  sections('latei', 'Latei', 'Lintel', ['Betonlatei', 'Concrete lintel'], ['Rechthoekige prefab latei in doorsnede.', 'Rectangular precast lintel in section.'], 'IfcBeam', [[100, 140, 'beton-prefab']]),
  shaped('hoeklijn', 'Hoeklijn', 'Steel angle', ['Stalen hoeklijn als latei onder metselwerk.', 'Steel angle as a lintel below brickwork.'], 'IfcBeam', [['100x100x10', 'Hoeklijn 100 x 100 x 10', 'Steel angle 100 x 100 x 10', 'staal-thermisch-verzinkt', [[0, 0], [100, 0], [100, 10], [10, 10], [10, 100], [0, 100]]]]),
  layered('strook', 'Folie, band en voeg', 'Membrane, strip and joint', ['Dunne laag die afdicht, scheidt of vult; de lengte is vrij.', 'Thin layer that seals, separates or fills; its length is free.'], 'IfcCovering', [
    ['epdm-2', 'EPDM-folie', 'EPDM membrane', 2, 'epdm'], ['bitumen-5', 'Bitumen dakbedekking', 'Bitumen roofing', 5, 'bitumen'], ['lood-2', 'Loodslabbe', 'Lead flashing', 2, 'metaal-lood'],
    ['geluidsband-5', 'Geluidsband', 'Acoustic strip', 5, 'epdm'], ['elastomeer-12', 'Elastomeer oplegband', 'Elastomer bearing strip', 12, 'elastomeer'], ['mortel-10', 'Krimpvrije mortel', 'Non-shrink mortar', 10, 'mortel-cement'], ['mortel-20', 'Krimpvrije mortel', 'Non-shrink mortar', 20, 'mortel-cement'],
  ]),
  layered('folie', 'Folie en tape', 'Foil and tape', ['Folie of tape op ware dikte; op een tekening staat zij als gekleurde lijn. De lengte is vrij.', 'Foil or tape at its real thickness; on a drawing it is a coloured line. Its length is free.'], 'IfcCovering', [
    ['dampremmend', 'Dampremmende, luchtdichte folie', 'Vapour-retarding, airtight foil', 0.2, 'folie-dampremmend'], ['dampopen', 'Waterkerende, dampopen folie', 'Water-shedding, vapour-open foil', 0.5, 'folie-dampopen'],
    ['tape', 'Luchtdichte tape', 'Airtight tape', 0.3, 'tape-luchtdicht'],
  ]),
  shaped('schroef', 'Schroef', 'Screw', ['Schroef in de lengte: de kop begint bij nul en de punt wijst naar rechts.', 'Screw seen lengthwise: its head starts at zero and its tip points to the right.'], 'IfcMechanicalFastener', [
    ...[[5, 60], [5, 90], [8, 160], [8, 180], [8, 240], [8, 300]].map(([d, l]) => [`houtschroef-${d}x${l}`, `Houtschroef ${d} x ${l}`, `Wood screw ${d} x ${l}`, 'staal-thermisch-verzinkt', screw(d, l)]),
    ...[[10, 100], [6, 50]].map(([d, l]) => [`betonschroef-${d}x${l}`, `Betonschroef ${d} x ${l}`, `Concrete screw ${d} x ${l}`, 'staal-thermisch-verzinkt', screw(d, l)]),
  ]),
  layered('wapeningsstaaf', 'Wapeningsstaaf', 'Reinforcing bar', ['Staaf in de lengte gezien; de lengte is vrij.', 'Bar seen lengthwise; its length is free.'], 'IfcReinforcingBar', [6, 8, 10, 12].map((d) => [`b500-${d}`, 'Wapeningsstaaf B500', 'Reinforcing bar B500', d, 'betonstaal-b500'])),
  shaped('wapeningsdoorsnede', 'Wapening in doorsnede', 'Reinforcement in section', ['Staaf dwars doorgesneden; het hart ligt in de oorsprong.', 'Bar cut across; its centre lies in the origin.'], 'IfcReinforcingBar', [6, 8, 10, 12, 16, 20].map((d) => [`b500-${d}`, `Staaf B500 rond ${d}`, `Bar B500 diameter ${d}`, 'betonstaal-b500', arc(0, 0, d / 2, 0, 345, 24)])),
  shaped('haakbeugel', 'Haakbeugel', 'Single-leg stirrup', ['Los been met een haak om de boven- en onderstaaf: de derde snede van een beugel.', 'Single leg hooked around the top and bottom bar: the third leg of a stirrup.'], 'IfcReinforcingBar', [[8, 430]].map(([d, h]) => [`${d}-${h}`, `Haakbeugel rond ${d}, hoog ${h}`, `Single-leg stirrup diameter ${d}, height ${h}`, 'betonstaal-b500', leg(d, h)])),
  shaped('beugel', 'Beugel', 'Stirrup', ['Gesloten beugel, buitenmaat b x h.', 'Closed stirrup, outer size b x h.'], 'IfcReinforcingBar', [[8, 330, 525], [8, 430, 525], ...[390, 410, 430, 450, 460, 480, 490, 495, 510, 545].map((b) => [8, b, 430])].map(([d, b, h]) => [`${d}-${b}x${h}`, `Beugel rond ${d}, ${b} x ${h}`, `Stirrup diameter ${d}, ${b} x ${h}`, 'betonstaal-b500', stirrup(d, b, h)])),
  // The pile is seen from the side: its two chamfers show as lines.
  { ...layered('heipaal', 'Heipaal', 'Driven pile', ['Vierkante prefab betonpaal in aanzicht, met vellingkanten van 20 mm; de getekende lengte is vrij.', 'Square precast concrete pile in elevation, with chamfers of 20 mm; the length drawn is free.'], 'IfcPile', [220, 250, 290, 320].map((b) => [`vierkant-${b}`, 'Prefab heipaal', 'Precast pile', b, 'beton-aanzicht'])), nodes: [region('kant1', [rect(0, 0, 'L', 20)]), region('vlak', [rect(0, 20, 'L', 'd - 20')]), region('kant2', [rect(0, 'd - 20', 'L', 'd')])] },
  layered('oplegnok', 'Oplegnok', 'Bearing nib', ['Betonnen nok onder een geïsoleerde kanaalplaat, door de isolatie heen; de hoogte is vrij.', 'Concrete nib below an insulated hollow-core slab, through the insulation; its height is free.'], 'IfcBuildingElementPart', [['beton-120', 'Oplegnok', 'Bearing nib', 120, 'beton-prefab']]),
  fill('aanvulling', [['zand', 'Zand', 'Sand', 'grondstof-zand'], ['grond', 'Grond', 'Soil', 'grondstof-klei']]),
  clt([[20, 20, 20], [30, 30, 30], [30, 40, 30], [20, 20, 20, 20, 20], [30, 20, 20, 20, 30], [30, 20, 40, 20, 30], [20, 40, 20, 40, 20, 40, 20]]),
  sections('houten-deel', 'Houten stijl of regel', 'Timber stud or rail', ['Vuren', 'Spruce'], ['Rechthoekig vurenhout in doorsnede.', 'Rectangular spruce section.'], 'IfcMember', [
    ...[[28, 35], [28, 49], [38, 89], [38, 110], [38, 135], [38, 140], [38, 170], [38, 185], [38, 200], [38, 235], [38, 285], [38, 300], [18, 46], [17, 21]].map(([b, h]) => [b, h, 'hout-vuren-c18']),
  ]),
  sections('funderingsbalk', 'Funderingsbalk', 'Foundation beam', ['Funderingsbalk', 'Foundation beam'], ['Rechthoekige betonbalk in doorsnede.', 'Rectangular concrete beam section.'], 'IfcFooting', [
    [400, 400, 'beton-tpg'], [500, 400, 'beton-tpg'], [500, 600, 'beton-tpg'], ...[460, 480, 500, 520, 530, 550, 560, 565, 580, 615].map((b) => [b, 500, 'beton-tpg']),
  ]),
  shaped('gevelregel', 'Schuine gevelregel', 'Bevelled cladding rail', ['Regel achter de gevelbekleding, met een schuine bovenkant die water afvoert.', 'Rail behind the cladding, with a bevelled top that sheds water.'], 'IfcMember', [
    ['28x59', 'Gevelregel 28 x 59', 'Cladding rail 28 x 59', 'hout-vuren-gewolmaniseerd', [[0, 0], [28, 0], [28, 59], [0, 39]]],
  ]),
  shaped('kozijnhout', 'Kozijnhout', 'Window frame timber', ['Doorsnede van een houten kozijn of stelkozijn, met sponningen.', 'Section of a timber window frame or subframe, with rebates.'], 'IfcMember', [
    ['stijl-67x114', 'Kozijnstijl 67 x 114', 'Frame jamb 67 x 114', 'hout-meranti', [[0, 0], [67, 0], [67, 51], [54.5, 51], [54.5, 81], [67, 81], [67, 114], [17, 114], [17, 67], [0, 67]]],
    ['onderdorpel-67x114', 'Onderdorpel 67 x 114', 'Frame sill 67 x 114', 'hout-meranti', [[0, 0], [44, 0], [44, 14], [98.5, 14], [102, 0], [114, 0], [114, 45], [57, 54.5], [57, 67], [0, 67]]],
    ['bovendorpel-67x114', 'Bovendorpel 67 x 114', 'Frame head 67 x 114', 'hout-meranti', [[0, 17], [53, 17], [53, 7], [67, 7], [67, 0], [95, 0], [95, 5], [101, 5], [102, 0], [114, 0], [114, 43], [44, 55], [44, 67], [0, 67]]],
    ['kozijnverhoging-117x114', 'Kozijnverhoging 117 x 114', 'Frame extension 117 x 114', 'hout-meranti', [[0, 24], [44, 24], [44, 12], [114, 0], [114, 107], [104, 110], [104, 117], [66, 117], [66, 112], [36, 112], [36, 117], [0, 117]]],
    ['stelregel-40x45', 'Stelregel 40 x 45', 'Mounting rail 40 x 45', 'hout-vuren-c18', [[0, 0], [40, 0], [40, 45], [21, 45], [21, 31], [0, 31]]],
    ['stelregel-35x49', 'Stelregel 35 x 49', 'Mounting rail 35 x 49', 'hout-vuren-c18', [[0, 0], [35, 0], [35, 49], [16, 49], [16, 35], [0, 35]]],
    ['stelkozijn-61x60', 'Stelkozijn 61,5 x 60', 'Subframe 61.5 x 60', 'hout-vuren-c18', [[0, 0], [61.5, 0], [61.5, 60], [12.5, 60], [12.5, 30], [0, 30]]],
  ]),
  layered('isolatieglas', 'Isolatieglas', 'Insulating glass', ['Dubbel glas als één laag; de geleiding volgt uit de U-waarde van het midden van het glas.', 'Double glazing as one layer; its conductivity follows from the U value at the middle of the pane.'], 'IfcPlate', [
    ['hr-plus-plus-24', 'Isolatieglas HR++ 4-16-4', 'Insulating glass HR++ 4-16-4', 24, 'isolatieglas-hr-plus-plus'],
  ]),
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
    ...[190, 385, 405, 425, 455, 465, 485, 505, 535].map((b) => [`dakrandkap-${b}x60`, `Dakrandkap ${b} x 60`, `Parapet capping ${b} x 60`, 'metaal-aluminium', [[0, 0], [2, 0], [2, 58], [b - 2, 58], [b - 2, 0], [b, 0], [b, 60], [0, 60]]]),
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
const GLASS = { d: 0.024, u: 1.1, rs: 0.17 };
const PROPERTIES = {
  'beton-tpg': [2.0, ISO, A1], 'beton-prefab': [2.0, ISO, A1], 'grondstof-zand': [2.0, ISO, null], 'grondstof-klei': [1.5, ISO, null], 'grondstof-split': [0.7, 'Aanname voor droog, los gestort split', null], zandcement: [1.0, ISO, A1], anhydriet: [1.2, 'Aanname, dichtheid 2000 kg/m3', A1], 'mortel-cement': [1.0, ISO, A1],
  gips: [0.25, ISO, ['A2-s1,d0', 'Beschikking 2006/673/EG']], vezelcement: [0.35, 'Aanname, dichtheid 1500 kg/m3', null],
  'hout-vuren-clt': [0.13, ISO, CLT_PANEL, [0.65, EN5]], 'hout-vuren-c18': [0.13, ISO, WOOD, [0.65, EN5]], 'hout-vuren-gewolmaniseerd': [0.13, ISO, WOOD, [0.65, EN5]], 'hout-naald': [0.13, ISO, null, [0.9, EN5]], 'hout-meranti': [0.13, ISO, null, null],
  'hout-plaatmateriaal-multiplex': [0.17, ISO, PANEL, [1.0, EN5]], 'hout-plaatmateriaal-osb': [0.13, ISO, PANEL, [0.9, EN5]],
  'isolatie-glaswol': [0.035, PRODUCT, A1], 'isolatie-steenwol': [0.037, PRODUCT, A1], 'isolatie-eps': [0.036, PRODUCT, null], 'isolatie-xps': [0.034, PRODUCT, null], 'isolatie-pir': [0.023, PRODUCT, null],
  keramiek: [1.0, ISO, A1], 'metaal-lood': [35, ISO, A1], 'metaal-zink': [110, ISO, A1], 'staal-s235': [50, ISO, A1],
  epdm: [0.25, ISO, null], elastomeer: [0.25, 'Aanname: als massief polyurethaan', null], bitumen: [0.23, ISO, null], 'staal-thermisch-verzinkt': [50, ISO, A1], 'metaal-aluminium': [160, ISO, A1],
  'folie-dampremmend': [0.33, ISO, null], 'folie-dampopen': [0.22, ISO, null], 'tape-luchtdicht': [0.33, 'Aanname: als polyetheen', null], 'betonstaal-b500': [50, ISO, A1],
  kalkzandsteen: [1.0, 'Aanname, dichtheid 1750 kg/m3', A1], 'metselwerk-baksteen': [0.8, 'Aanname, dichtheid 1900 kg/m3', A1], cellenbeton: [0.12, 'Aanname voor een isolerend kimblok; neem de waarde van het product', A1],
  'beton-aanzicht': [2.3, 'Aanname: als gewapend beton', A1], 'beton-kanaalplaat': [1.4, 'Aanname: beton en kanalen als één laag', A1], lucht: [0.025, ISO, null],
  'isolatieglas-hr-plus-plus': [Number((GLASS.d / (1 / GLASS.u - GLASS.rs)).toFixed(4)), 'Afgeleid uit U = 1,1 W/m2K in het midden van het glas; de afstandhouder zit er niet in.', null],
};
/** Density in kg/m3, for the weight of a build-up. Mean values: a calculation of the structure takes those of NEN-EN 1991-1-1 or of the product. */
const DENSITY = {
  keramiek: 2000, 'metaal-lood': 11300, 'metaal-zink': 7200, 'staal-s235': 7850,
  'beton-tpg': 2500, 'beton-prefab': 2500, 'grondstof-zand': 1800, 'grondstof-klei': 1800, 'grondstof-split': 1600, zandcement: 2000, anhydriet: 2000, 'mortel-cement': 2000, gips: 900, vezelcement: 1500, 'hout-vuren-clt': 500, 'hout-vuren-c18': 380, 'hout-vuren-gewolmaniseerd': 450, 'hout-naald': 450, 'hout-meranti': 600, 'hout-plaatmateriaal-multiplex': 550, 'hout-plaatmateriaal-osb': 650, 'isolatie-glaswol': 25, 'isolatie-steenwol': 100, 'isolatie-eps': 20, 'isolatie-xps': 35, 'isolatie-pir': 35, epdm: 1200, bitumen: 1100, 'staal-thermisch-verzinkt': 7850, 'metaal-aluminium': 2700, 'isolatieglas-hr-plus-plus': 850,
  'beton-aanzicht': 2500, elastomeer: 500, kalkzandsteen: 1750, 'metselwerk-baksteen': 1900, cellenbeton: 600, 'beton-kanaalplaat': 1540, lucht: 1.2,
  'folie-dampremmend': 950, 'folie-dampopen': 400, 'tape-luchtdicht': 950, 'betonstaal-b500': 7850,
};
/** Materials the other file does not have. */
const EXTRA = [
  { id: 'grondstof-split', names: ['grondstof split', 'grit'], category: 'earth', base: 'grondstof', type: 'split', pattern: 'NEN47_27_grind', colour: [0.8, 0.77, 0.71] },
  { id: 'isolatie-xps', names: ['isolatie XPS', 'XPS insulation'], category: 'insulation', base: 'isolatie', type: 'XPS', pattern: 'NEN47_17_isolatie', colour: [0.78, 0.86, 0.93] },
  { id: 'folie-dampremmend', names: ['dampremmende folie', 'vapour-retarding foil'], category: 'other', base: 'folie', type: 'dampremmend', pattern: 'CUSTOM_0_folie', colour: [0.78, 0.08, 0.36] },
  { id: 'folie-dampopen', names: ['dampopen folie', 'vapour-open foil'], category: 'other', base: 'folie', type: 'dampopen', pattern: 'CUSTOM_0_folie', colour: [0.08, 0.4, 0.75] },
  { id: 'tape-luchtdicht', names: ['luchtdichte tape', 'airtight tape'], category: 'other', base: 'tape', pattern: 'CUSTOM_0_folie', colour: [0.13, 0.55, 0.23] },
  { id: 'beton-kanaalplaat', names: ['beton, kanaalplaat', 'concrete, hollow-core slab'], category: 'concrete', base: 'beton', type: 'kanaalplaat', pattern: 'NEN47_6_gewapend_beton_prefab', colour: [0.7, 0.7, 0.7] },
  { id: 'beton-aanzicht', names: ['prefab beton, in aanzicht', 'precast concrete, in elevation'], category: 'concrete', base: 'beton', type: 'prefab', pattern: 'CUSTOM_0_aanzicht', colour: [0.86, 0.86, 0.85] },
  { id: 'elastomeer', names: ['elastomeer', 'elastomer'], category: 'plastic', base: 'elastomeer', pattern: 'NEN47_22_kunststof', colour: [0.2, 0.35, 0.5] },
  { id: 'lucht', names: ['lucht', 'air'], category: 'other', base: 'lucht', pattern: 'CUSTOM_0_lucht', colour: [1, 1, 1] },
  { id: 'vezelcement', names: ['vezelcement', 'fibre cement'], category: 'board', base: 'vezelcement', pattern: 'NEN47_16_bekledingsplaat', colour: [0.72, 0.73, 0.74] },
  { id: 'isolatieglas-hr-plus-plus', names: ['isolatieglas HR++', 'insulating glass HR++'], category: 'glass', base: 'glas', type: 'HR++', pattern: 'NEN47_29_glas', colour: [0.75, 0.88, 0.95], opacity: 0.4 },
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
