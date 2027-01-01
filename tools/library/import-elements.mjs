// Makes the components that came out of the older 3BM libraries: precast
// lintels, sills and copings, stud walls, a concrete sandwich wall, foundation
// beams, boards, pits and a paving slab. Sizes of precast parts are the maker's.
//   node tools/library/import-elements.mjs
import { writes } from './src/replaced.mjs';
import { ranged } from './more-sizes.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const IFC = (code) => ({ system: 'IFC 4.3', code, uri: `https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/${code}` });
const NLSFB = (reason) => ({ system: 'NL-SfB 2005', reason });
const SFB = (code) => ({ system: 'NL-SfB 2005', code, uri: `https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/${code}` });
const nl = (v) => String(v).replace('.', ',');

const { products } = read('./sources/vebo/elements.json');
const { walls } = read('./sources/parametric/stud-walls.json');
const { walls: gyproc } = read('./sources/parametric/gyproc-walls.json');
const OURS = { name: '3BM-bibliotheek', consulted: DATE };

const size = (name, symbol, nlName, enName, more = {}) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nlName, enName), ...more });
const H = size('h', 'h', 'Hoogte', 'Height');
const B = size('b', 'b', 'Breedte', 'Width');
const N = size('n', 'n', 'Hoogte voorzijde', 'Height at the front');
const ANGLE = { name: 'helling', symbol: 'α', kind: 'number', unit: '1', role: 'fixed', names: T('Helling in graden', 'Slope in degrees') };
const MASS = { name: 'G', symbol: 'G', kind: 'number', unit: 'kg/m', role: 'fixed', names: T('Massa per meter volgens de fabrikant', 'Mass per metre by the maker') };
const SHAPE = [{ id: 'doorsnede', type: 'typeShape@1', inputs: [] }];

const round = (v) => Math.round(v * 100) / 100;
/** Lay a section, drawn from its lower front corner, with its middle on the origin. */
const centred = (corners, b, h) => corners.map(([x, y]) => [round(x - b / 2), round(y - h / 2)]);
const rise = (length, angle) => length * Math.tan((angle * Math.PI) / 180);

/** The section of each kind of precast part; the front is at the left. */
export const SECTIONS = {
  block: ({ b, h }) => [[0, 0], [b, 0], [b, h], [0, h]],
  oneSlope: ({ n, b, h }) => [[0, 0], [b, 0], [b, h], [0, n]],
  twoSlopes: ({ n, b, h }) => [[0, 0], [b, 0], [b, n], [b / 2, h], [0, n]],
  // The window stands on the upstand at the back; the slope ends at its foot.
  sill: ({ n, b, h, kh, kb }) => [[0, 0], [b, 0], [b, h], [b - kb, h], [b - kb, h - kh], [0, n]],
  // The slope runs over the part `s` that shows below the masonry.
  slopedFront: ({ n, b, h, s, angle }) => { const top = Math.min(h, n + rise(s, angle)); return [[0, 0], [b, 0], [b, h], [s, h], ...(h - top > 0.5 ? [[s, top]] : []), [0, n]]; },
};

function typeOf(row, kind) {
  const article = row.type.replace(/^([A-Z]+)(?=\d)/, '$1 ');
  return {
    id: article.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: `Vebo ${article}`, aliases: [article, article.replaceAll(' ', ''), ...(article.includes('/') ? [article.replace('/', 'x')] : [])],
    values: Object.fromEntries([['n', row.n], ['h', row.h], ['b', row.b], ['s', row.s], ['helling', row.angle], ['G', row.mass]].filter(([k, v]) => v !== undefined && (k !== 'n' || kind !== SECTIONS.block))),
    shape: { regions: [{ material: 'beton-prefab', loops: [centred(kind(row), row.b, row.h)] }] }, product: { manufacturer: 'Vebo', article },
  };
}
/** The mass per metre of a section of reinforced concrete, 2450 kg/m3. */
export const massOf = (loop) => Math.abs(loop.reduce((sum, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return sum + x * v - u * y; }, 0)) / 2 * 2450e-6;
/** Rows whose mass in the table does not go with their section. */
const oddMasses = (types) => types.filter((t) => Math.abs(t.values.G / massOf(t.shape.regions[0].loops[0]) - 1) > 0.06).map((t) => t.product.article);

const precast = (id, name, text, ifc, kind, groups, { note = '', preview, extra = [] } = {}) => {
  const types = groups.flatMap((g) => products[g].rows.map((row) => typeOf(row, kind)));
  const odd = oddMasses(types);
  return {
  id, name, text, folder: '28-prefab-beton', category: 'precast', material: 'beton-prefab', lod: 300, preview,
  classification: [IFC(ifc), NLSFB('Hangt af van de plaats van het element in het gebouw.')],
  parameters: [...(kind === 'block' ? [] : [N]), H, B, ...extra, MASS], nodes: SHAPE,
  types,
  sources: groups.map((g) => ({ name: `Vebo, productselector: ${g.replaceAll('-', ' ')}`, url: products[g].url, consulted: DATE, use: 'De maten en de massa per meter' })),
  note: `Maten en massa volgens de fabrikant. ${note}Waterhollen, sponningen en wapening zijn niet getekend.${odd.length ? ` De opgegeven massa past niet bij de doorsnede van ${odd.join(', ')}; vraag die na.` : ''}`,
  };
};
const block = SECTIONS.block;
const lintel = (id, name, text, groups, kind, options) => { const f = precast(id, name, text, 'IfcBeam', kind, groups, options); if (kind === block) f.parameters = f.parameters.filter((p) => p.name !== 'n'); return f; };
const SLOPED = [size('s', 's', 'Diepte van het schuine deel', 'Depth of the sloped part'), ANGLE];

/**
 * A stud wall over 1.2 m, from its front to its back: boards, one or two rows of studs every
 * 600 mm with mineral wool in the first `insulated` rows, and boards again.
 */
function studWall({ front, studs: rows, back, gap = 0, insulated = rows.length }) {
  const [w, t, flange, pitch] = [1200, 0.6, 50, 600];
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const total = sum(front) + sum(rows) + sum(back) + gap * (rows.length - 1);
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => p.map(round));
  const channel = (x, from, stud) => [[x, from], [x + flange, from], [x + flange, from + t], [x + t, from + t], [x + t, from + stud - t], [x + flange, from + stud - t], [x + flange, from + stud], [x, from + stud]].map((p) => p.map(round));
  const studs = [-pitch / 2, pitch / 2];
  const edges = [-w / 2, ...studs, w / 2];
  let y = -total / 2;
  const sheet = (thick) => { y += thick; return { material: 'gips', loops: [rect(-w / 2, w / 2, y - thick, y)] }; };
  const row = (stud, i) => {
    const from = y + (i ? gap : 0);
    y = from + stud;
    return [
      ...(i < insulated ? edges.slice(1).map((x, k) => ({ material: 'isolatie-steenwol', loops: [rect(edges[k] + (k ? t : 0), x, from + t, from + stud - t)] })) : []),
      ...studs.map((x) => ({ material: 'staal-thermisch-verzinkt', loops: [channel(x, from, stud)] })),
    ];
  };
  return { regions: [...front.map(sheet), ...rows.flatMap(row), ...back.map(sheet)] };
}
const studType = (row) => {
  const [stud, front, back] = row;
  const d = stud + (front + back) * 12.5;
  const boards = back ? `${front} + ${back} platen` : `${front} ${front > 1 ? 'platen' : 'plaat'} aan één zijde`;
  const english = back ? `${front} + ${back} boards` : `${front} board${front > 1 ? 's' : ''} on one side`;
  const name = `${back ? 'Metalstudwand' : 'Voorzetwand'} ${nl(d)} mm (${stud}), ${boards}`;
  return { id: `ms-${stud}-${front}-${back}`, name, names: T(name, `${back ? 'Metal stud wall' : 'Lining'} ${d} mm (${stud}), ${english}`), aliases: [`MS ${nl(d)}/${stud}`, `${stud}/${nl(d)}`, `metal stud ${stud}`, `${front}.${stud}.${back}`], values: { d, stijl: stud, voor: front, achter: back }, shape: studWall({ front: Array(front).fill(12.5), studs: [stud], back: Array(back).fill(12.5) }) };
};
const SOUND = 'niet opgegeven';
const gyprocType = ({ series, code, thickness, boards, studs, insulated, sound }) => {
  const [frame, wool] = [studs.join(' + '), insulated ? '' : ', zonder isolatie'];
  const layers = boards.map(nl).join(' + ');
  const name = `Gyproc ${series} ${code}`;
  return {
    id: code.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, names: T(name, name), aliases: [code, code.replace('/', '_'), `${series} ${thickness} mm, stijl ${frame}, platen ${layers}${wool}`],
    values: { d: thickness, stijl: studs[0], rijen: studs.length, platen: boards.length, plaat: boards.reduce((a, b) => a + b, 0), isolatie: insulated, geluid: sound ? `${sound} dB` : SOUND },
    shape: studWall({ front: boards, studs, back: [...boards].reverse(), gap: 5, insulated }),
  };
};
const count = (name, nlName, enName) => ({ name, kind: 'number', unit: '1', role: 'fixed', names: T(nlName, enName) });

const BOARDS = [
  ['mdf', 'MDF', 'MDF', 'hout-plaatmateriaal-mdf', [4, 6, 8, 10, 12, 16, 18, 22, 25, 28, 38], ['1220x2440']],
  ['osb', 'OSB', 'OSB', 'hout-plaatmateriaal-osb', [12, 18, 21, 25], ['1220x2440']],
  ['spaanplaat', 'Spaanplaat', 'Chipboard', 'hout-plaatmateriaal', [8, 10, 12, 16, 18, 22], ['1250x2500', '1250x3050']],
  ['multiplex', 'Multiplex', 'Plywood', 'hout-plaatmateriaal-multiplex', [9, 12, 15, 18, 22, 25, 40], ['1220x2500', '1530x3100']],
  ['gipsplaat', 'Gipsplaat', 'Gypsum board', 'gips', [12.5, 15], ['1200x3000']],
  ['gipsplaat-brandwerend', 'Gipsplaat, brandwerend', 'Gypsum board, fire resistant', 'gips', [12.5, 15], ['1200x3000']],
];
const BEAMS = ['200x500', '250x400', '250x600', '300x400', '300x500', '350x400', '350x450', '350x500', '400x350', '400x400', '400x500', '400x800', '450x500', '500x400', '500x500', '500x600', '600x250'];
const box = (id, x0, x1, y0, y1, z0, z1) => ({ id, type: 'box@1', inputs: [...Object.entries({ x0, x1, y0, y1, z0, z1 }).map(([name, v]) => ({ name, expression: String(v) })), { name: 'material', text: 'beton-prefab' }] });

export const FAMILIES = [
  precast('raamdorpel-beton', ['Raamdorpel, prefab beton', 'Window sill, precast concrete'], ['Hellende dorpel onder een kozijn, met een opstand aan de achterzijde.', 'Sloping sill below a window, with an upstand at the back.'], 'IfcMember', SECTIONS.sill, ['raamdorpel'],
    { preview: 'rd-60-104x160', extra: [ANGLE], note: 'Getekend is een rechte helling van de voorzijde tot de voet van de opstand; de opstand is de klikhoogte en klikbreedte uit de tabel. Lengte ten hoogste 1500 mm. ' }),
  precast('afdekband-eenzijdig', ['Afdekband, eenzijdig afwaterend', 'Coping, sloping to one side'], ['Prefab betonnen afdekking van een muur, met één helling.', 'Precast concrete capping of a wall, with one slope.'], 'IfcCovering', SECTIONS.oneSlope, ['afdekband-eenzijdig'], { preview: 'ab-50-109x350', extra: [ANGLE] }),
  precast('afdekband-tweezijdig', ['Afdekband, tweezijdig afwaterend', 'Coping, sloping to both sides'], ['Prefab betonnen afdekking van een muur, met de nok in het midden.', 'Precast concrete capping of a wall, with its ridge in the middle.'], 'IfcCovering', SECTIONS.twoSlopes, ['afdekband-tweezijdig'], { preview: 'ab-60-86x300', extra: [ANGLE] }),
  lintel('latei-schoonwerk', ['Latei, schoonwerk', 'Lintel, fair-faced'], ['Betonnen latei in het zicht; SAS werkt samen met het metselwerk, ZS draagt zelf.', 'Concrete lintel that stays in view; SAS works with the masonry, ZS bears by itself.'], ['schoonwerk', 'zelfdragend-schoonwerk'], block, { preview: 'sas-114x100' }),
  lintel('latei-schuine-voorzijde', ['Latei met schuine voorzijde', 'Lintel with sloping front'], ['Schoonwerklatei die aan de voorzijde afwatert, met of zonder opstand.', 'Fair-faced lintel that sheds water at the front, with or without an upstand.'], ['schuin', 'schuin-opstand'], SECTIONS.slopedFront, { preview: 'sas-60-114x150', extra: SLOPED }),
  lintel('latei-vuilwerk', ['Latei, vuilwerk', 'Lintel, to be covered'], ['Betonnen latei die uit het zicht komt; SAV werkt samen met het metselwerk, ZV en ZBB dragen zelf.', 'Concrete lintel that is covered later; SAV works with the masonry, ZV and ZBB bear by themselves.'], ['vuilwerk', 'zelfdragend-vuilwerk', 'zbb'], block, { preview: 'zv-185x100' }),
  lintel('latei-vellingkant', ['Vellingkantlatei', 'Lintel with chamfered edges'], ['Betonnen latei in de maten van lijmblokken.', 'Concrete lintel in the sizes of glued blocks.'], ['vellingkant'], block, { preview: 'vk-198x100', note: 'De vellingkanten zijn niet getekend: de tabel noemt hun maat niet. ' }),
  { ...lintel('vorstrand-prefab', ['Vorstrand, prefab beton', 'Frost edge, precast concrete'], ['Betonnen rand die de bevriezing onder een vloer op staal tegenhoudt.', 'Concrete edge that keeps frost from getting below a ground-bearing floor.'], ['vorstrand'], block, { preview: 'vr-600x70' }), classification: [IFC('IfcFooting'), SFB('16.12')] },
  {
    id: 'put-beton', name: ['Betonput, vierkant', 'Concrete pit, square'], text: ['Vierkante put met bodem en open bovenkant.', 'Square pit with a bottom and an open top.'], folder: '28-prefab-beton', category: 'precast', material: 'beton-prefab', lod: 300, preview: '800x800x1200',
    classification: [IFC('IfcDistributionChamberElement'), NLSFB('Hangt af van het gebruik: riool, regenwater of installatie.')],
    parameters: [B, H, size('t', 't', 'Wanddikte', 'Wall thickness'), size('bodem', 't_b', 'Dikte bodem', 'Bottom thickness')],
    nodes: [box('bodem', '-b/2', 'b/2', '-b/2', 'b/2', 0, 'bodem'), box('voor', '-b/2', 'b/2', '-b/2', 't - b/2', 'bodem', 'h'), box('achter', '-b/2', 'b/2', 'b/2 - t', 'b/2', 'bodem', 'h'), box('links', '-b/2', 't - b/2', 't - b/2', 'b/2 - t', 'bodem', 'h'), box('rechts', 'b/2 - t', 'b/2', 't - b/2', 'b/2 - t', 'bodem', 'h')],
    types: [[600, 1200, 100, 100], [800, 1200, 100, 100], [1200, 1500, 150, 150]].map(([b, h, t, bodem]) => ({ id: `${b}x${b}x${h}`, name: `Betonput ${b} x ${b} x ${h}`, names: T(`Betonput ${b} x ${b} x ${h}`, `Concrete pit ${b} x ${b} x ${h}`), aliases: [`${b}x${b}x${h}`, `put ${b}`], values: { b, h, t, bodem } })),
    sources: [{ ...OURS, use: 'De maten van de putten' }], note: 'Afdekking, rooster en aansluitingen horen er niet bij. Vraag de fabrikant naar de leverbare maten.',
  },
  {
    id: 'stelconplaat', name: ['Stelconplaat', 'Concrete paving slab'], text: ['Zware betonplaat voor terreinverharding.', 'Heavy concrete slab for paving.'], folder: '28-prefab-beton', category: 'precast', material: 'beton-prefab', lod: 200, preview: '2000x2000x140',
    classification: [IFC('IfcPavement'), SFB('90.40')], parameters: [B, size('l', 'l', 'Lengte', 'Length'), H],
    nodes: [box('plaat', 0, 'l', '-b/2', 'b/2', 0, 'h')],
    types: [{ id: '2000x2000x140', name: 'Stelconplaat 2000 x 2000 x 140', names: T('Stelconplaat 2000 x 2000 x 140', 'Concrete paving slab 2000 x 2000 x 140'), aliases: ['stelcon 2x2', '2000x2000x140'], values: { b: 2000, l: 2000, h: 140 } }],
    sources: [{ ...OURS, use: 'De maten van de plaat' }], note: 'De stalen randen en hijsgaten zijn niet getekend.',
  },
  {
    id: 'metalstudwand', name: ['Metalstudwand', 'Metal stud wall'], text: ['Gipsplaten van 12,5 mm op stalen stijlen, aan twee zijden of als voorzetwand.', 'Gypsum boards of 12.5 mm on steel studs, on both sides or as a lining.'], folder: '21-wanden', category: 'walls', lod: 300, preview: 'ms-75-1-1',
    classification: [IFC('IfcWall'), SFB('22.11')],
    parameters: [size('d', 'd', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), size('stijl', 'h_s', 'Breedte stijl', 'Stud width'), count('voor', 'Platen aan de voorzijde', 'Boards at the front'), count('achter', 'Platen aan de achterzijde', 'Boards at the back')],
    nodes: SHAPE, types: walls.map(studType), sources: [{ ...OURS, use: 'De opbouwen: stijl en aantal platen' }],
    note: 'Getekend over 1,2 m. De stijlen om de 600 mm, hun flens van 50 mm, de staaldikte van 0,6 mm en de steenwol zijn een voorbeeld: de bron noemt alleen de laagdikten. Neem hoogte, brandwerendheid en geluidwering van de leverancier van het systeem.',
  },
  {
    id: 'metalstudwand-gyproc', name: ['Metalstudwand, Gyproc-systemen', 'Metal stud wall, Gyproc systems'], text: ['Wandsystemen van Gyproc met enkele of dubbele stijlen, per plaatsoort.', 'Gyproc wall systems with single or double studs, per kind of board.'], folder: '21-wanden', category: 'walls', lod: 300, preview: 'gf-100-1-75-1-a',
    classification: [IFC('IfcWall'), SFB('22.11')],
    parameters: [
      size('d', 'd', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), size('stijl', 'h_s', 'Breedte stijl', 'Stud width'), count('rijen', 'Rijen stijlen', 'Rows of studs'),
      count('platen', 'Platen per zijde', 'Boards on each side'), size('plaat', 't_p', 'Plaatdikte per zijde', 'Board thickness on each side'), count('isolatie', 'Rijen met isolatie', 'Rows with insulation'),
      { name: 'geluid', kind: 'choice', unit: '1', role: 'fixed', choices: [SOUND, ...[...new Set(gyproc.filter((w) => w.sound).map((w) => w.sound))].sort().map((v) => `${v} dB`)], names: T('Geluidsisolatie volgens het bestand', 'Sound insulation by the file') },
    ],
    nodes: SHAPE, types: gyproc.map(gyprocType), sources: [{ ...OURS, consulted: '2026-12-23', use: 'De opbouwen en de geluidsisolatie, uit de BIM-objecten van Saint-Gobain Gyproc van 2013' }],
    note: 'De gegevens zijn van 2013: vraag Gyproc of het systeem nog bestaat en welke waarden nu gelden. Bij dubbele stijlen zit er 5 mm tussen de rijen; dat volgt uit de totale dikte. Een A of AA achter de code is gelezen als isolatie in één of twee rijen; dat staat niet letterlijk in de bron. De stijlen om de 600 mm, hun flens en staaldikte en een geheel gevulde rij zijn een voorbeeld.',
  },
  {
    id: 'sandwichwand-beton', name: ['Betonnen sandwichwand', 'Concrete sandwich wall'], text: ['Prefab wand met buitenblad, isolatie en dragend binnenblad.', 'Precast wall with an outer leaf, insulation and a bearing inner leaf.'], folder: '21-wanden', category: 'walls', lod: 200, preview: '100-120-120',
    classification: [IFC('IfcWall'), SFB('21.21')], parameters: [size('d', 'd', 'Dikte', 'Thickness', { ifc: 'LayerThickness' })], nodes: SHAPE,
    types: [{ id: '100-120-120', name: 'Betonnen sandwichwand 100/120/120', names: T('Betonnen sandwichwand 100/120/120', 'Concrete sandwich wall 100/120/120'), aliases: ['100.120.120', 'sandwich 340'], values: { d: 340 }, shape: { regions: [['beton-prefab', -170, -70], ['isolatie', -70, 50], ['beton-prefab', 50, 170]].map(([material, y0, y1]) => ({ material, loops: [[[-500, y0], [500, y0], [500, y1], [-500, y1]]] })) } }],
    sources: [{ ...OURS, use: 'De dikte van de lagen' }], note: 'De verankering tussen de bladen is niet getekend. De bron noemt de soort isolatie niet.',
  },
  {
    id: 'funderingsbalk-beton', name: ['Funderingsbalk, beton', 'Foundation beam, concrete'], text: ['Rechthoekige funderingsbalk van gestort beton.', 'Rectangular foundation beam of cast concrete.'], folder: '28-draagconstructie', category: 'beams', material: 'beton', lod: 200, preview: '400x500',
    classification: [IFC('IfcFooting'), SFB('16.12')],
    parameters: [{ ...B, ifc: 'XDim' }, { ...H, ifc: 'YDim' }, size('L', 'L', 'Lengte', 'Length', { role: 'instance', default: { number: 500 }, minimum: 10 })],
    nodes: [{ id: 'section', type: 'rectangle@1', inputs: [{ name: 'b', expression: 'b' }, { name: 'h', expression: 'h' }] }, { id: 'balk', type: 'extrude@1', inputs: [{ name: 'profile', from: 'section.profile' }, { name: 'length', expression: 'L' }, { name: 'material', text: 'beton' }] }],
    types: BEAMS.map((id) => { const [b, h] = id.split('x').map(Number); return { id, name: `Funderingsbalk ${b} x ${h}`, names: T(`Funderingsbalk ${b} x ${h}`, `Foundation beam ${b} x ${h}`), aliases: [id, `vorstrand ${id}`], values: { b, h } }; }),
    sources: [{ ...OURS, use: 'De gebruikte maten, breedte x hoogte' }], note: 'Zonder wapening en betondekking; de constructeur bepaalt beide.',
  },
  {
    id: 'plaatmateriaal', name: ['Plaatmateriaal', 'Boards'], text: ['MDF, OSB, spaanplaat, multiplex en gipsplaat in handelsdikten.', 'MDF, OSB, chipboard, plywood and gypsum board in trade thicknesses.'], folder: 'detailonderdelen', category: 'parts', lod: 200, preview: 'multiplex-18',
    classification: [IFC('IfcPlate'), NLSFB('Hangt af van de toepassing: het onderdeel komt in vloeren, wanden en daken voor.')],
    parameters: [size('d', 'd', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), { name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: [...new Set(BOARDS.map((b) => b[3]))], ifc: 'Material', names: T('Materiaal', 'Material') }, size('L', 'L', 'Lengte in de doorsnede', 'Length in the section', { role: 'instance', default: { number: 200 }, minimum: 1 })],
    nodes: [{ id: 'laag', type: 'region@1', inputs: [{ name: 'loops', loops: [[['0', '0'], ['L', '0'], ['L', 'd'], ['0', 'd']].map(([x, y]) => ({ x, y }))] }, { name: 'material', expression: 'material' }] }],
    types: BOARDS.flatMap(([id, nlName, enName, material, sizes, formats]) => sizes.map((d) => ({ id: `${id}-${String(d).replace('.', '-')}`, name: `${nlName}, ${nl(d)} mm`, names: T(`${nlName}, ${nl(d)} mm`, `${enName}, ${d} mm`), aliases: [`${nlName} ${nl(d)}`, ...formats.map((f) => `${nl(d)} mm ${f}`)], values: { d, material } }))),
    sources: [{ ...OURS, use: 'De dikten en de plaatmaten' }], note: 'De plaatmaten staan bij de andere namen. Vraag de leverancier naar de voorraad.',
  },
];

const valueOf = ([parameter, v]) => ({ parameter, ...(typeof v === 'number' ? { number: v } : { text: v }) });
function documentOf({ id, name, text, folder, category, material, lod, preview, classification, parameters, nodes, types: own, sources, note: said }) {
  const types = ranged(id, own);
  const note = types.length > own.length ? [said, 'De andere maten zijn een eigen maatreeks.'].filter(Boolean).join(' ') : said;
  const path = `/library/nl/${folder}/${id}`;
  return { path, document: serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: 'ifc' }, { uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id: `nl-${id}`, version: VERSION, status: 'proof', category, region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod, ...(material ? { material } : {}), preview },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': classification,
        'openaec::library::provenance': { source: sources[0].name, rights: 'own', sources, note },
        'openaec::parametric::parameters': parameters,
        'openaec::parametric::formulas': [],
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        ...(t.names ? { 'openaec::library::names': t.names } : {}),
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(valueOf) },
        ...(t.shape ? { 'openaec::library::shape': t.shape } : {}),
        ...(t.product ? { 'openaec::library::product': t.product } : {}),
      },
    }))],
  }) };
}
export const build = () => FAMILIES.map(documentOf);

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-elements.mjs')) {
  const made = build().filter((f) => writes(f.path.split('/').at(-1)));
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), { owned: (path) => made.some((f) => f.path === path), families: made.map((f) => ({ family: f.path, version: VERSION })), edition: '2026.52', date: DATE });
  console.log(`${made.length} families, ${FAMILIES.reduce((n, f) => n + f.types.length, 0)} sizes`);
}
