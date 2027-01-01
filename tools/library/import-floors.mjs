// Makes the floors. The hollow core slabs and insulated floor slabs come from
// Open PDF Studio; other kinds of floors from the 3BM library; three
// are drawn here. Each size keeps its own fixed shape; these are not parametric.
//   node tools/library/import-floors.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA_ID, header, serialize } from './src/ifcx.mjs';
import { updateCollection } from './src/collection.mjs';
import { familiesOf } from './src/hatch.mjs';
import { hatches } from './import-standards.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-21';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
export const source = JSON.parse(readFileSync(new URL('tools/library/sources/open-pdf-studio/floors.json', root), 'utf8'));
const round = (v) => Number(v.toFixed(3)) + 0;
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const FAMILIES = {
  kanaalplaatvloer: { prefix: 'Kanaalplaat', name: ['Kanaalplaatvloer', 'Hollow core slab'], text: ['Voorgespannen betonplaat met holle kanalen; plaat van 1,2 m en pasplaat per dikte.', 'Prestressed concrete slab with hollow cores; slab of 1.2 m and make-up slab per depth.'] },
  isolatieplaatvloer: { prefix: 'Isolatieplaat', name: ['Isolatieplaatvloer', 'Insulated hollow core slab'], text: ['Kanaalplaat met isolatie aan de onderzijde, voor de begane grond.', 'Hollow core slab with insulation underneath, for ground floors.'] },
  'ps-isolatievloer': { prefix: 'PS-isolatie', name: ['PS-isolatievloer', 'EPS insulated rib floor'], text: ['Ribbenvloer met isolatie van geëxpandeerd polystyreen, voor de begane grond.', 'Rib floor with expanded polystyrene insulation, for ground floors.'] },
};
const own3bm = JSON.parse(readFileSync(new URL('tools/library/sources/3bm/floors.json', root), 'utf8'));
const LIBRARY = { name: '3BM-bibliotheek, Vloersystemen 2D', consulted: own3bm.consulted, use: 'De doorsneden' };
const MATERIAL = { c: 'concrete', i: 'insulation' };
// The hatch of a cut through each material: precast concrete and insulation of NEN 47.
const HATCH = Object.fromEntries(Object.entries({ concrete: 'nen47-6', insulation: 'nen47-17' })
  .map(([material, key]) => {
    const hatch = hatches().find((h) => h.key === key);
    return [material, { key, families: hatch.families ?? familiesOf(hatch), ...(hatch.fit ? { fit: hatch.fit } : {}) }];
  }));

const signed = (loop) => loop.reduce((sum, [x, y], i) => {
  const [nx, ny] = loop[(i + 1) % loop.length];
  return sum + (x * ny - nx * y) / 2;
}, 0);
function inside([px, py], loop) {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i, i += 1) {
    const [[xi, yi], [xj, yj]] = [loop[i], loop[j]];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** One size: regions of concrete and insulation with their holes, and loose lines; centred, y up. */
export function shapeOf({ w, h, paths }) {
  const point = (p, i) => [round(p[i] - w / 2), round(h / 2 - p[i + 1])];
  const read = paths.map(({ c, m, p }) => ({ closed: Boolean(c), material: MATERIAL[m], points: Array.from({ length: p.length / 2 }, (_, i) => point(p, 2 * i)) }));
  // Some sizes are stored as loose pieces. Pieces that meet end to end are
  // joined; a chain that closes is an outline of the material of its pieces.
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6;
  const pieces = read.filter((l) => !l.closed);
  const chains = [];
  while (pieces.length) {
    const chain = pieces.shift();
    for (let grown = true; grown;) {
      grown = false;
      const at = pieces.findIndex((l) => near(l.points[0], chain.points.at(-1)) || near(l.points.at(-1), chain.points.at(-1)));
      if (at >= 0) {
        const [next] = pieces.splice(at, 1);
        const points = near(next.points[0], chain.points.at(-1)) ? next.points : [...next.points].reverse();
        chain.points.push(...points.slice(1));
        chain.material ??= next.material;
        grown = true;
      }
    }
    chains.push(chain);
  }
  const loops = [...read.filter((l) => l.closed), ...chains].map((l) => {
    const closing = l.points.length > 3 && near(l.points[0], l.points.at(-1));
    return { closed: l.closed || closing, material: l.material, points: closing ? l.points.slice(0, -1) : l.points };
  });
  const regions = [];
  for (const material of Object.values(MATERIAL)) {
    const mine = loops.filter((l) => l.closed && l.material === material && l.points.length > 2 && Math.abs(signed(l.points)) > 1e-6)
      .sort((a, b) => Math.abs(signed(b.points)) - Math.abs(signed(a.points)));
    const made = [];
    for (const { points } of mine) {
      // A loop inside the outline of a region, and outside its holes, is a hole of it.
      const host = made.find((r) => inside(points[0], r.loops[0]) && !r.loops.slice(1).some((hole) => inside(points[0], hole)));
      const outer = !host;
      const turned = (signed(points) > 0) === outer ? points : [...points].reverse();
      if (host) host.loops.push(turned); else made.push({ material, hatch: HATCH[material], loops: [turned] });
    }
    regions.push(...made);
  }
  const lines = loops.filter((l) => !l.material || !l.closed || l.points.length < 3)
    .map((l) => (l.closed ? [...l.points, l.points[0]] : l.points));
  return { regions, ...(lines.length ? { lines } : {}) };
}

export const cut = (regions) => regions.map(({ material, loops }) => ({ material, ...(HATCH[material] ? { hatch: HATCH[material] } : {}), loops }));
export const from3bm = (id, prefix) => own3bm.families[id].map((v) => ({ id: v.id, name: prefix && !v.name.startsWith(prefix) ? `${prefix} ${v.name}` : v.name, aliases: prefix ? [v.name] : [], values: { b: v.b, h: v.h }, shape: { ...(v.lugs ? { lugs: v.lugs, cuts: v.cuts } : {}), regions: cut(v.regions) } }));
const area = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A plank of precast concrete with lattice girders, and the concrete cast on it. */
export function plank(plate, h, b = 2400) {
  const [x, y] = [b / 2, h / 2];
  const top = plate - y;
  // Edges bevelled at the bottom and sloping back above it, so that the joint is filled.
  const sides = [[-x, 10 - y], [-x + 10, -y], [x - 10, -y], [x, 10 - y], [x - 15, top], [-x + 15, top]];
  const girders = [-900, -300, 300, 900].map((c) => [[c - 45, 25 - y], [c, y - 45], [c + 45, 25 - y]]);
  return {
    id: `bpv-${plate}-${h}`, name: `Breedplaatvloer ${plate} + ${h - plate}`, aliases: [`breedplaat ${plate}, vloer ${h}`], values: { b, h },
    shape: { regions: cut([{ material: 'concrete', loops: [sides] }, { material: 'beton', loops: [[[-x, 10 - y], [-x + 15, top], [x - 15, top], [x, 10 - y], [x, y], [-x, y]]] }]), lines: girders },
  };
}

/** A double T: a thin slab on two ribs that taper downwards. */
function doubleT(h, b = 2400) {
  const [x, y] = [b / 2, h / 2];
  const under = y - 50;
  const rib = (c) => [[c - 100, under], [c - 100 + (h - 50) * 0.05, -y], [c + 100 - (h - 50) * 0.05, -y], [c + 100, under]];
  return { id: `tt-${h}`, name: `TT-plaat ${h}`, aliases: [`dubbel-T-plaat ${h}`, `TT${h / 10}`], values: { b, h }, shape: { regions: cut([{ material: 'concrete', loops: [[[x, under], [x, y], [-x, y], [-x, under], ...rib(-600), ...rib(600)]] }]) } };
}

/** A slab with hollow balls between two nets: a precast plate below, the rest cast on site. */
function ballFloor(h, d, step, plate = 60, b = 2400) {
  const count = Math.floor(b / step);
  const x = (count * step) / 2;
  const y = h / 2;
  const centres = Array.from({ length: count }, (_, i) => [round((i - (count - 1) / 2) * step), 0]);
  const STEPS = 24;
  // Where the top of the plate meets a ball.
  const rise = plate - y;
  const half = Math.sqrt((d / 2) ** 2 - rise ** 2);
  const start = Math.asin(rise / (d / 2));
  const arc = (c, from, to) => Array.from({ length: STEPS + 1 }, (_, i) => { const t = from + ((to - from) * i) / STEPS; return [round(c + (d / 2) * Math.cos(t)), round((d / 2) * Math.sin(t))]; });
  if (!(half > 0)) throw new Error(`The plate of ${h} does not reach the balls`);
  const lower = [[-x, -y], [x, -y], [x, rise], ...[...centres].reverse().flatMap(([c]) => arc(c, start, -Math.PI - start)), [-x, rise]];
  const upper = [[x, rise], [x, y], [-x, y], [-x, rise], ...centres.flatMap(([c]) => arc(c, Math.PI - start, start))];
  return {
    id: `bol-${h}`, name: `Bollenplaatvloer ${h}`, aliases: [`BD ${h}`, `BD${h}`, `Bubbledeck ${h}`], values: { b: 2 * x, h },
    shape: { regions: cut([{ material: 'concrete', loops: [lower] }, { material: 'beton', loops: [upper] }]), balls: { d, step, centres } },
  };
}

const HERITAGE = { name: 'Rijksdienst voor het Cultureel Erfgoed, Betonvloeren', url: 'https://kennis.cultureelerfgoed.nl/index.php/Betonvloeren', consulted: own3bm.consulted, use: 'De toepassingsperiode' };
/** From when a floor was used in the Netherlands, as far as the source says; it names no last years. */
const PERIODS = {
  kanaalplaatvloer: { from: 1965 },
  isolatieplaatvloer: { from: 1982 },
  'ps-isolatievloer': { from: 1979 },
  breedplaatvloer: { from: 1968, about: true },
  'tt-plaatvloer': { from: 1963 },
  staalplaatbetonvloer: { from: 1975 },
  ribbenvloer: { from: 1970, about: true, note: ['Voorgespannen en zelfdragend; ribbenvloeren op prefab elementen zijn er al sinds de jaren dertig.', 'Prestressed and self-supporting; ribbed floors on precast elements date back to the 1930s.'] },
  combinatievloer: { from: 1950, about: true },
  siegwartvloer: { from: 1900, about: true, historic: true, note: ['Alleen in bestaande gebouwen. Het laatste jaar van toepassing staat niet in de bron.', 'Only in existing buildings. The source does not give the last year of use.'] },
};
const DRAWN = 'OpenAEC Library, eigen tekening';

/** Depth of the groove for pipes per depth of the slab, and where the middle of each width lies; the cores in its way are left out. */
const GROOVE = { 200: { deep: 100, widths: [140, 240, 340, 440] }, 260: { deep: 120, widths: [140, 240, 340, 440] } };
const MIDDLE = { 140: 157, 240: 198, 340: 157, 440: 157 };
/** A hollow core slab with a groove in its top, made from the section of the slab without it. */
export function grooved(h, wide) {
  const slab = source.families.find((f) => f.id === 'kanaalplaatvloer').variants.find((v) => v.h === h && !/pasplaat/i.test(v.label));
  const [{ loops: [outline, ...cores] }] = shapeOf(slab).regions;
  const { deep } = GROOVE[h];
  const [a, b, top] = [MIDDLE[wide] - wide / 2, MIDDLE[wide] + wide / 2, h / 2];
  const at = outline.findIndex(([, y], i) => y === top && outline[(i + 1) % outline.length][1] === top);
  const cutOut = [...outline.slice(0, at + 1), [b, top], [b, top - deep], [a, top - deep], [a, top], ...outline.slice(at + 1)];
  const left = cores.filter((l) => Math.max(...l.map((p) => p[0])) < a - 15 || Math.min(...l.map((p) => p[0])) > b + 15);
  return { id: `lp-${h}-s${wide}`, name: `Leidingplaatvloer ${h}, sleuf ${wide} × ${deep}`, aliases: [`LPV ${h}`, `leidingplaat ${h}`, `leidingvloer ${h}`], values: { b: slab.w, h }, shape: { regions: cut([{ material: 'concrete', loops: [cutOut, ...left] }]) } };
}
const SHEETS = 'https://vbi.nl/wp-content/uploads/';
/** The floors that do not come from Open PDF Studio. */
const MORE = [
  { id: 'breedplaatvloer', name: ['Breedplaatvloer', 'Lattice girder plank floor'], text: ['Dunne prefab plaat met tralieliggers als blijvende bekisting; de rest wordt op de bouw gestort.', 'Thin precast plank with lattice girders as permanent formwork; the rest is cast on site.'],
    types: [plank(50, 200), plank(60, 200), plank(60, 250), plank(60, 260), plank(60, 320), plank(70, 280), plank(100, 320)], source: DRAWN, rights: 'own', lod: 300,
    sources: [{ name: '3BM-bibliotheek, bekistingsplaatvloeren', consulted: own3bm.consulted, use: 'De plaatdikten 50, 70 en 100' }],
    note: 'De plaatdikten komen uit de bron of zijn gangbaar. De totale dikte, de breedte van 2400 en de plaats van de tralieliggers zijn voorbeelden; de constructeur en de leverancier bepalen ze.' },
  { id: 'bollenplaatvloer', name: ['Bollenplaatvloer', 'Bubble deck floor'], text: ['Breedplaatvloer met holle kunststof bollen, die gewicht besparen; ook bekend als Bubbledeck.', 'Plank floor with hollow plastic balls that save weight; also known as Bubbledeck.'],
    types: [ballFloor(230, 180, 200), ballFloor(280, 225, 250), ballFloor(340, 270, 300), ballFloor(390, 315, 350), ballFloor(450, 360, 400, 70)], source: DRAWN, rights: 'own', lod: 300,
    sources: [{ name: 'Overzicht van BubbleDeck over warmteweerstand', url: 'https://www.scribd.com/doc/263773950/BD-TIS-2-Thermal-pdf', consulted: own3bm.consulted, use: 'De vloerdikten' }],
    note: 'De vloerdikten staan in de bron. Diameter en afstand van de bollen zijn de gangbare reeks en niet bij de leverancier nagekeken. In 3D staat het element zoals het op de bouw komt: de plaat met de bollen, zonder het beton dat later wordt gestort.' },
  { id: 'tt-plaatvloer', name: ['TT-plaatvloer', 'Double T floor'], text: ['Voorgespannen plaat met twee ribben, voor grote overspanningen; ook dubbel-T-plaat.', 'Prestressed slab with two ribs, for long spans; also double T.'],
    types: [300, 400, 500, 600, 760].map((h) => doubleT(h)), source: DRAWN, rights: 'own', lod: 300,
    sources: [{ name: 'Spæncom, TT/TTD projekteringskatalog', url: 'https://spaencom.dk/media/2452/tt-ttd_projekteringskatalog.pdf', consulted: own3bm.consulted, use: 'De hoogten en de breedte van 2400' }],
    note: 'Hoogte en breedte staan in de bron. De plaatdikte van 50, de ribben van 200 breed die naar onderen smaller worden en hun afstand van 1200 zijn voorbeelden.' },
  { id: 'staalplaatbetonvloer', name: ['Staalplaatbetonvloer', 'Composite steel deck floor'], text: ['Geprofileerde staalplaat met beton erop; de plaat is bekisting en wapening tegelijk.', 'Profiled steel sheet with concrete on it; the sheet is formwork and reinforcement in one.'],
    types: from3bm('staalplaatbetonvloer', 'Staalplaatbetonvloer'), preview: 'comflor-75', lod: 350, note: 'De vorm van de staalplaat komt uit de bron. De totale dikte is een voorbeeld; zij hangt af van overspanning, belasting en brandwerendheid.' },
  { id: 'ribbenvloer', name: ['Ribbenvloer', 'Ribbed floor'], text: ['Betonplaat op ribben met isolatie eronder, voor de begane grond; ook ribcassettevloer.', 'Concrete slab on ribs with insulation below, for ground floors; also rib cassette floor.'],
    types: from3bm('ribbenvloer'), lod: 350,
    sources: [LIBRARY, { name: 'Spaansen, standaarddetails', url: 'https://www.spaansen.nl//media/standaard-details-spaansen-11-2021.pdf', consulted: own3bm.consulted, use: 'De nokken' }],
    note: 'De bron noemt de warmteweerstanden, maar niet welke vorm erbij hoort; de vorm met meer isolatie heeft hier de hogere waarde gekregen. De nokken zitten onder de rib, door de isolatie heen, hart op hart hooguit 1000 mm. Hun lengte van 200 mm is een voorbeeld.' },
  { id: 'combinatievloer', name: ['Combinatievloer', 'Beam and block floor'], text: ['Betonnen liggers met vulelementen van isolatie ertussen; daarop komt een druklaag.', 'Concrete beams with insulation blocks between them; a topping is cast on them.'],
    types: from3bm('combinatievloer'), lod: 350, note: 'Twee liggers met één vulelement, zonder de druklaag. De bron noemt de warmteweerstanden, maar niet welke vorm erbij hoort; de vorm met meer isolatie heeft hier de hogere waarde gekregen.' },
  { id: 'appartementenvloer', name: ['Appartementenvloer', 'Apartment hollow core slab'], text: ['Kanaalplaat met kleine, hoog liggende kanalen, zodat er leidingen in de onderzijde passen.', 'Hollow core slab with small cores placed high, so that services fit in the underside.'],
    types: from3bm('appartementenvloer'), lod: 350 },
  { id: 'leidingplaatvloer', name: ['Leidingplaatvloer', 'Hollow core slab with pipe groove'], text: ['Kanaalplaat met een sleuf in de bovenzijde voor leidingen; de sleuf wordt op de bouw volgestort. Ook leidingvloer.', 'Hollow core slab with a groove in its top for pipes; the groove is filled with concrete on site.'],
    types: Object.entries(GROOVE).flatMap(([h, { widths }]) => widths.map((wide) => grooved(Number(h), wide))), preview: 'lp-260-s240', source: 'Open PDF Studio, doorsneden van vloeren', lod: 300,
    sources: [{ name: `Open PDF Studio (uitgave ${source.commit}), js/symbols/data/vbi-vloeren.js`, url: source.url, consulted: source.consulted, use: 'De doorsnede van de kanaalplaat zonder sleuf' },
      { name: 'VBI, productblad Leidingvloer 260', url: `${SHEETS}2024/03/PDB11-015-Leidingvloer_260.pdf`, consulted: '2026-12-24', use: 'De sleufdiepte van 120 en de sleufbreedten bij 260' },
      { name: 'VBI, productblad Leidingvloer 200 Groen', url: `${SHEETS}2024/03/PDB09-014-Leidingvloer_200_Groen.pdf`, consulted: '2026-12-25', use: 'De sleufbreedten bij 200' },
      { name: 'Officiële publicatie exb-2016-18554, leidingvloer 200', url: 'https://repository.officiele-overheidspublicaties.nl/externebijlagen/exb-2016-18554/currentItem', consulted: '2026-12-24', use: 'De sleufdiepte van 100 bij 200' }],
    note: 'Getekend zonder leidingen en zonder het beton dat later in de sleuf komt. De plaats van de sleuf en de kanalen die bij de sleuf vervallen zijn een voorbeeld; de leverancier bepaalt ze.' },
  { id: 'massieve-plaatvloer', name: ['Massieve plaatvloer', 'Solid precast slab'], text: ['Prefab betonplaat zonder kanalen.', 'Precast concrete slab without cores.'], types: from3bm('massieveplaatvloer'), lod: 350 },
  { id: 'siegwartvloer', name: ['Siegwartvloer', 'Siegwart floor'], text: ['Holle betonbalken naast elkaar, een vloer die in bestaande gebouwen voorkomt.', 'Hollow concrete beams side by side, a floor found in existing buildings.'], types: from3bm('siegwartvloer'), lod: 300 },
];

const size = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en) });

// Lugs carry the ribs on the foundation, through the insulation below them.
const side = (name, nl, en) => ({ name, kind: 'boolean', unit: '1', role: 'instance', default: { boolean: false }, names: T(nl, en) });
const LUGS = [
  side('nokLinks', 'Nokken links', 'Lugs on the left'), side('nokRechts', 'Nokken rechts', 'Lugs on the right'),
  { name: 'lNok', symbol: 'l_nok', kind: 'length', unit: 'mm', role: 'instance', default: { number: 200 }, minimum: 50, maximum: 1000, names: T('Lengte nok', 'Lug length') },
  { name: 'aNok', symbol: 'a_nok', kind: 'length', unit: 'mm', role: 'instance', default: { number: 1000 }, minimum: 250, maximum: 1000, names: T('Grootste afstand nokken', 'Largest lug spacing') },
];

/** The document of one floor family. */
function documentOf({ id, name, text, lod, types, preview, period, provenance }) {
  const lugs = types.some((t) => t.shape.lugs);
  const path = `/library/nl/23-vloeren/${id}`;
  const document = serialize({
    header: header(`urn:openaec${path.replaceAll('/', ':')}:${VERSION}`, VERSION, DATE),
    imports: [{ uri: SCHEMA_ID }],
    schemas: {},
    data: [{
      path,
      children: Object.fromEntries(types.map((t) => [t.id, `${path}/types/${t.id}`])),
      attributes: {
        'openaec::label': name[0],
        'openaec::library::family': { id: `nl-${id}`, version: VERSION, status: 'proof', category: 'floors', region: 'NL', license: 'CC-BY-4.0', licenseStatus: 'final', lod, ...(preview ? { preview } : {}), ...(period?.historic ? { historic: true } : {}) },
        'openaec::library::names': T(...name),
        'openaec::library::descriptions': T(...text),
        'openaec::library::classification': [
          { system: 'IFC 4.3', code: 'IfcSlab', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcSlab' },
          { system: 'NL-SfB 2005', reason: 'Hangt af van de plaats van de vloer in het gebouw.' },
        ],
        ...(period ? { 'openaec::library::period': { from: period.from, about: Boolean(period.about), ...(period.note ? { notes: T(...period.note) } : {}) } } : {}),
        'openaec::library::provenance': period ? { ...provenance, sources: [...provenance.sources, HERITAGE] } : provenance,
        'openaec::parametric::parameters': [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Depth'), ...(lugs ? LUGS : [])],
        'openaec::parametric::formulas': [],
        'openaec::parametric::constraints': [],
        'openaec::nodes': { version: '0.1', nodes: [{ id: 'doorsnede', type: 'typeShape@1', inputs: lugs ? [['lugsLeft', 'nokLinks'], ['lugsRight', 'nokRechts'], ['lug', 'lNok'], ['pitch', 'aNok']].map(([name, expression]) => ({ name, expression })) : [] }] },
      },
    }, ...types.map((t) => ({
      path: `${path}/types/${t.id}`,
      attributes: {
        'openaec::label': t.name,
        'openaec::library::type': { id: t.id, family: path, status: 'active', aliases: t.aliases, values: Object.entries(t.values).map(([parameter, number]) => ({ parameter, number })) },
        'openaec::library::shape': t.shape,
      },
    }))],
  });
  return { path, document };
}

/**
 * Four sizes of the insulated slab miss a part of their section in the source, or hold that of another
 * size; the part comes from the size that is the same there. `HVU260` is a second `HVU320` by mistake.
 */
const MENDED = {
  'Q200 Randoplegging I': { concrete: 'Q200 Standaard' },
  'KL200 Randoplegging I': { insulation: 'K200 Randoplegging I' },
  'Q260 Randoplegging': { insulation: 'K260 Randoplegging' },
  'TL200 Randoplegging I': { concrete: 'TL200 Standaard', insulation: 'T200 Randoplegging I' },
};
const DOUBLE = ['HVU260 Standaard'];
export function sectionOf(f, v) {
  const shape = shapeOf(v);
  const fix = MENDED[v.label];
  if (!fix) return shape;
  const part = (kind) => shapeOf(f.variants.find((o) => o.label === (fix[kind] ?? v.label))).regions.find((r) => r.material === MATERIAL[kind[0]]);
  return { regions: ['concrete', 'insulation'].map(part) };
}

export function build() {
  const slabs = source.families.map((f) => {
    const { prefix, name, text } = FAMILIES[f.id];
    const hollow = f.id === 'kanaalplaatvloer';
    const types = f.variants.filter((v) => !DOUBLE.includes(v.label)).map((v) => {
      // The hollow core slab is named by its depth alone; the narrow one is the make-up slab.
      const narrow = /pasplaat/i.test(v.label);
      const generic = hollow ? { id: `kp-${v.h}${narrow ? '-pasplaat' : ''}`, name: `${prefix} ${v.h}${narrow ? ' pasplaat' : ''}`, aliases: [`KPV ${v.h}${narrow ? ' pasplaat' : ''}`, `kanaalplaatvloer ${v.h}${narrow ? ' pasplaat' : ''}`] } : null;
      const label = v.label.replace('Randoplogging', 'Randoplegging');
      return { id: slug(v.label), name: `${prefix} ${label}`, aliases: [label], ...generic, values: { b: v.w, h: v.h }, shape: sectionOf(f, v) };
    });
    // Two depths that only the other source has.
    if (hollow) types.push(...from3bm('kanaalplaatvloer').map((t) => ({ ...t, aliases: [`KPV ${t.values.h}`, `kanaalplaatvloer ${t.values.h}`] })));
    return documentOf({ id: f.id, name, text, lod: 350, types, period: PERIODS[f.id], provenance: {
      source: 'Open PDF Studio, doorsneden van vloeren',
      sourceSha256: source.sha256,
      rights: 'unknown',
      sources: [
        { name: `Open PDF Studio (uitgave ${source.commit}), js/symbols/data/vbi-vloeren.js`, url: source.url, consulted: source.consulted, use: 'De doorsneden' },
        ...(hollow ? [{ ...LIBRARY, use: 'De doorsneden van 165 en 265' }] : []),
      ],
      note: `Open PDF Studio heeft deze doorsneden omgezet uit de DXF-bibliotheek van een vloerenleverancier. Elke maat heeft een vaste vorm; het component is niet parametrisch. Waar de bron geen materiaal bij een omtrek geeft, staat die als losse lijn in de tekening.${f.id === 'isolatieplaatvloer' ? ' Bij Q200, KL200, Q260 en TL200 met randoplegging was de doorsnede niet compleet; het ontbrekende deel is overgenomen van de maat die daar gelijk is.' : ''}`,
    } });
  });
  return [...slabs, ...MORE.map(({ id, name, text, lod, types, preview, source: from = '3BM-bibliotheek', rights = 'unknown', sources = [LIBRARY], note }) => documentOf({
    id, name, text, lod, types, preview, period: PERIODS[id], provenance: { source: from, rights, sources, note: [note, 'Elke maat heeft een vaste vorm; het component is niet parametrisch.'].filter(Boolean).join(' ') },
  }))];
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-floors.mjs')) {
  const made = build();
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), {
    owned: (path) => made.some((f) => f.path === path),
    families: made.map((f) => ({ family: f.path, version: VERSION })),
    edition: '2026.52',
    date: DATE,
  });
  console.log(made.map((f) => f.path).join('\n'));
}
