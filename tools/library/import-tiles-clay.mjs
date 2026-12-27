// Clay roof tiles, one component per kind of tile, with the models of the makers as types.
// Only facts were read from the sheets of the makers: sizes, play, least pitch and weight. The shapes are our own.
//   node tools/library/import-tiles-clay.mjs
import { withMakers } from './tile-makers.mjs';
import { T, mass, node, on, pose, size, tidy } from './climate.mjs';
import { IFC, SFB, writeFamilies } from './import-library-parts.mjs';

const READ = '2026-12-26';
const COLOURS = ['keramiek-rood', 'keramiek-bruin', 'keramiek-antraciet', 'keramiek-zwart'];
const COLOUR = { name: 'kleur', kind: 'choice', unit: '1', role: 'type', choices: COLOURS, names: T('Kleur', 'Colour') };
const SIZES = [['l', 'l', 'Lengte pan', 'Tile length'], ['b', 'b', 'Breedte pan', 'Tile width'], ['t', 't', 'Dikte van de scherf', 'Thickness of the clay'], ['lmin', 'a_min', 'Kleinste latafstand', 'Smallest batten spacing'], ['lmax', 'a_max', 'Grootste latafstand', 'Largest batten spacing'], ['lat', 'a', 'Latafstand', 'Batten spacing'], ['dekkend', 'b_d', 'Dekkende breedte', 'Cover']].map((p) => size(...p));
const PLAY = [['dmin', 'b_min', 'Kleinste dekkende breedte', 'Smallest cover'], ['dmax', 'b_max', 'Grootste dekkende breedte', 'Largest cover']].map((p) => size(...p));
const HEIGHT = size('h', 'h', 'Hoogte van het profiel', 'Height of the profile');
const PITCH = { name: 'dakhelling', symbol: 'α', kind: 'number', unit: 'deg', role: 'fixed', names: T('Kleinste dakhelling', 'Smallest roof pitch') };
const COUNT = { name: 'n', symbol: 'n', kind: 'number', unit: '1', role: 'computed', names: T('Aantal per m²', 'Number per m²') };

export const ENGLISH = {};
const say = (nl, en) => { ENGLISH[nl] = en; return nl; };

// --- Makers --------------------------------------------------------------------------------------------------------
const USE = say('Maten, speling, kleinste dakhelling en gewicht', 'Sizes, play, smallest roof pitch and weight');
const sheet = (name, url, use = USE) => ({ name, url, consulted: READ, use });
const WNL = 'https://www.wienerberger.nl/content/dam/wienerberger/netherlands/marketing/documents-magazines/commercial/commercial-product-info-sheet/roof/NL_MKT_DOC_KOR_Technisch_Infoblad_Tuile_du_Nord_18.pdf';
const EDILIANS = 'https://edilians.com/media/wysiwyg/Encyclopedie/';
const SOURCE = {
  wnl: ['Wienerberger', sheet('Wienerberger, technische infobladen van de dakpannen', 'https://www.wienerberger.nl/producten/dak/dakpannen.html')],
  tdn: ['Wienerberger', sheet('Wienerberger, technisch infoblad Tuile du Nord 18', WNL)],
  wbe: ['Wienerberger', sheet('Wienerberger België, Kleidakpannengids en technische fiches', 'https://www.wienerberger.be/content/dam/wienerberger/belgium/marketing/documents-magazines/commercial/Kleidakpannengids_NL.pdf')],
  creaton: ['Creaton', sheet('Creaton en Koramic, Technik kompakt 2026-07', 'https://www.wienerberger.de/content/dam/wienerberger/germany/marketing/documents-magazines/instructions-guidelines/roof/Creaton_Koramic_Technik-kompakt_2026-07.pdf')],
  monier: ['Monier', sheet('BMI Monier, assortimentsgids 2027 en productpagina’s', 'https://www.bmigroup.com/nl/')],
  nelskamp: ['Nelskamp', sheet('Nelskamp, productpagina’s van de Dachziegel', 'https://www.nelskamp.de/de/dachziegel.html')],
  roben: ['Röben', sheet('Röben, Maßgebende Daten januari 2026', 'https://ftp.roeben.com/MAASSGENAU202601.pdf')],
  laumans: ['Laumans', sheet('Laumans, Technische Daten 2025', 'https://www.laumans.de/wp-content/uploads/2025/03/RandersTeglLaumans_TechnischeDaten_DE.pdf')],
  meyer: ['Meyer-Holsen', sheet('Meyer-Holsen, Technische Daten 2024', 'https://www.meyer-holsen.de/wp-content/uploads/2024_MH_TechDaten_Mini_A6_2026.pdf')],
  erlus: ['Erlus', sheet('Erlus, productpagina’s Falzziegel en Mönch und Nonne', 'https://www.erlus.com/produktdetails?pid=7978')],
  escandella: ['La Escandella', sheet('La Escandella, General catalogue 2023', 'https://www.laescandella.com/wp-content/uploads/2023/06/LaEscandella-2023_ENG.pdf', say('Maten, speling en gewicht', 'Sizes, play and weight'))],
  edilians: ['Edilians', sheet('Edilians, documentation tuiles faiblement galbées 2024', `${EDILIANS}documentation-tuile-fag-edilians-2024.pdf`, 'Maten, speling en gewicht')],
  romane: ['Edilians', sheet('Edilians, documentation tuiles fortement galbées 2025', `${EDILIANS}2025/documentations-tuiles-fortement-galbees-2024-bd-maj2025.pdf`, 'Maten, speling en gewicht')],
  canal: ['Edilians', sheet('Edilians, documentation tuiles canal 2026', `${EDILIANS}2026/documentations-tuiles-canal-2026-bd.pdf`, 'Maten, speling en gewicht')],
  jacobi: ['Jacobi', sheet('Jacobi Tonwerke, tekeningen van de dakpannen', 'https://www.jacobi-dakpannen.nl/service/downloads-mediatheek/', say('Lengte, breedte, dekkende breedte, latafstand en de lijn van de doorsnede', 'Length, width, cover, batten spacing and the line of the section'))],
  dijkstra: ['Dijkstra', sheet('Dijkstra Friese Kleiwarenfabriek, artikellijst 2022', 'https://assets.nextchapter-ecommerce.com/Media/czgwd9ye/71852-56862_Artikellijst_Dijkstra_Friese_Kleiwarenfabriek_2022.pdf', say('Lengte, breedte, aantal per m² en gewicht', 'Length, width, number per m² and weight'))],
};
/**
 * One model: maker, name, width x length, cover (a number, or least, middle and largest), batten spacing
 * (a number, or least and largest), least pitch, weight, and what is special: `t` and `h` when the maker
 * gives them, `free` for the batten spacing and cover that are our own, `ours` for a pitch of our own,
 * `weight` for a weight calculated from the shape.
 */
const tile = (from, name, b, l, cover, lath, pitch, m, more = {}) => {
  const c = [cover].flat(); const a = [lath].flat();
  return { from, maker: more.brand ?? SOURCE[from][0], name, b, l, cover: c.length === 3 ? c[1] : c.length === 2 ? (c[0] + c[1]) / 2 : c[0], covers: [c[0], c.at(-1)], lath: [a[0], a.at(-1)], pitch, m, ...more };
};
const KOR = { brand: 'Koramic' };

// --- Drawing: most tiles are pressed in one piece and drawn by src/pan.mjs; `pan` says of which kind they are ---------
const pan = (form, more = {}) => (m) => { const own = m.draw ?? {}; return { pan: { form, ...more, ...own, ...(more.shape || own.shape ? { shape: { ...(more.shape ?? {}), ...(own.shape ?? {}) } } : {}) } }; };
const footed = (m, more) => ({ pan: { form: 'leipan', ...(m.foot ? { foot: m.foot } : {}), ...(m.own ? { rise: m.own } : {}), ...(m.grooves ? { grooves: m.grooves } : {}), ...more } });
// The few tiles of another shape are put together from parts: x lies across the tile, y up the slope, z up from the batten.
const r1 = (v) => Math.round(v * 10) / 10 + 0;
const area = (loop) => loop.reduce((s, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return s + x * v - u * y; }, 0) / 2;
const ccw = (loop) => (area(loop) < 0 ? [...loop].reverse() : loop);
const clean = (loop) => { const p = loop.map(([x, y]) => [r1(x), r1(y)]); return p.filter(([x, y], i) => { const q = p.at(i - 1); return Math.abs(q[0] - x) + Math.abs(q[1] - y) > 0.05; }); };
/** A section [x, z] that runs up the slope from `from` to `to`. */
const run = (id, loop, from, to) => ({ id, axis: 'y', from: r1(from), length: r1(to - from), loops: [ccw(clean(loop).map(([x, z]) => [-x || 0, z]))] });
/** A plate with outline [x, y] at height z. */
const lay = (id, loops, z, t) => ({ id, axis: 'z', from: r1(z), length: r1(t), loops: loops.map((l, i) => { const p = ccw(clean(l)); return i ? p.reverse() : p; }) });
const box = (id, x0, x1, y0, y1, z0, z1) => run(id, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1);
/** A plate with an eased edge on its upper side. */
const eased = (id, outline, z, t, holes = [], ease = 1.5) => {
  const loop = ccw(clean(outline)); const n = loop.length;
  const inner = loop.map((p, i) => { const [a, c] = [loop.at(i - 1), loop[(i + 1) % n]]; const [u, v] = [[p[0] - a[0], p[1] - a[1]], [c[0] - p[0], c[1] - p[1]]]; const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)]; const [n1, n2] = [[-u[1] / lu, u[0] / lu], [-v[1] / lv, v[0] / lv]]; const k = ease / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + k * (n1[0] + n2[0]), p[1] + k * (n1[1] + n2[1])]; });
  return [lay(id, [loop, ...holes], z, t - ease), lay(id, [inner, ...holes], z + t - ease, ease)];
};
/** A leaf with a point at its foot and a waist, with veins that fan out. */
function leaf({ b, l, t }) {
  const half = [[0, 0], [0.13, 0.05], [0.27, 0.12], [0.39, 0.21], [0.47, 0.32], [0.5, 0.44], [0.5, 0.5], [0.44, 0.535], [0.35, 0.57], [0.27, 0.63], [0.21, 0.71], [0.17, 0.8], [0.15, 0.9], [0.13, 0.965], [0.08, 0.99], [0, 1]].flatMap((p, i, all) => { const q = all[i + 1]; if (!q || !i || i > all.length - 3) return [p]; const [a, d] = [all[i - 1], all[i + 2]]; return [p, [0, 1].map((k) => Math.min(k ? 1 : 0.5, (9 * (p[k] + q[k]) - a[k] - d[k]) / 16))]; });
  const at = (s, k = 1, d = 0) => half.map(([u, v]) => [b / 2 + s * u * b * k, d + v * l * (1 - (2 * d) / l)]);
  const outline = [...at(1), ...at(-1).slice(1, -1).reverse()];
  const vein = (s, u, v) => { const n = 9; const mid = Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return [b / 2 + s * b * u * f ** 1.7, l * (0.74 - (0.74 - v) * f)]; }); const w = (i) => 3.2 * (1 - 0.6 * (i / (n - 1))); return [...mid.map(([x, y], i) => [x + w(i), y]), ...mid.map(([x, y], i) => [x - w(i), y]).reverse()]; };
  const rim = (s) => { const out = at(s, 0.93, 13).slice(1, 10); const inn = at(s, 0.86, 21).slice(1, 10); return [...out, ...inn.reverse()]; };
  return [...eased('scherf', outline, 0, t), ...[1, -1].flatMap((s) => [lay('nerf', [vein(s, 0.34, 0.33)], t - 0.5, 4), lay('nerf', [vein(s, 0.17, 0.2)], t - 0.5, 4), lay('rand', [rim(s)], t - 0.5, 4.5)]), lay('nerf', [[[b / 2 - 3, 0.74 * l], [b / 2 - 1.5, 0.09 * l], [b / 2 + 1.5, 0.09 * l], [b / 2 + 3, 0.74 * l]]], t - 0.5, 4), box('neus', b / 2 - 16, b / 2 + 16, l - HEAD, l - HEAD + 12, -14, 0.5)];
}
/** A square on its point: two edges at the head with a lock, two at the foot that lie over it. */
function rhomb({ b, l, t }) {
  const z = 9; const foot = 0.47 * l; const side = 0.09 * l;
  const outline = [[b / 2, 0], [b, foot], [b, foot + side], [b / 2 + 14, l], [b / 2 - 14, l], [0, foot + side], [0, foot]];
  const strip = (s, d, w) => { const p = [b / 2 + s * (b / 2 - d * 0.7), foot + side - d]; const q = [b / 2 + s * 10, l - d * 1.45 - 6]; return [p, q, [q[0], q[1] - w * 1.4], [p[0] - s * w * 0.4, p[1] - w * 1.15]]; };
  const lines = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((f) => { const x = b * f; const y0 = foot * Math.abs((2 * x) / b - 1); return box('groef', x - 4, x + 4, y0 + 22, l - 92 - (l - foot - side) * Math.abs((2 * x) / b - 1) * 0.95, z + t - 0.5, z + t + 2); });
  return [...eased('scherf', outline, z, t), ...[1, -1].flatMap((s) => [lay('sluiting', [strip(s, 8, 6)], z + t - 0.5, 5.5), lay('sluiting', [strip(s, 24, 6)], z + t - 0.5, 5.5)]), ...lines,
    ...[1, -1].map((s) => lay('voetlip', [[[b / 2 + s * 4, 12], [b / 2 + s * (b / 2 - 12), foot - 2], [b / 2 + s * (b / 2 - 20), foot - 2], [b / 2 + s * 4, 22]]], 1, z)), box('neus', b / 2 - 20, b / 2 + 20, l - HEAD - 6, l - HEAD + 7, -16, z + 1)];
}
/** Where the batten stops: the nibs hang behind it. */
const HEAD = 24;

// --- Families ------------------------------------------------------------------------------------------------------
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** The models with the maker before the first of each. */
const listed = (models) => models.map((m, i) => (m.maker === models[i - 1]?.maker ? m.name : `${m.maker} ${m.name}`)).join(', ');
const NOTES = [
  say('Het blad van de maker is gebruikt voor de maten; de vorm, de sluitingen, de ribben en de neuzen zijn zelf getekend naar het gangbare model.', 'The sheet of the maker was used for the sizes; the shape, the locks, the ribs and the nibs are our own drawing after the common model.'),
  say('Maten zijn nominaal: leg voor het uitzetten eerst pannen van de partij uit.', 'Sizes are nominal: lay out tiles of the batch before setting out the roof.'),
  say('Het aantal per m² volgt uit de latafstand en de dekkende breedte.', 'The number per m² follows from the batten spacing and the cover.'),
  say('Merknamen zijn een voorbeeld en geen aanbeveling.', 'Brand names are an example and not a recommendation.'),
];
/** One kind of tile. `draw` makes the parts of a type; `h` is the height of the section and `t` the thickness when the maker gives none. */
function kind(id, name, text, models, draw, { t = 12, h, words = [], noun = [], notes = [], preview, nodes, parameters = [], values, weighed = true, formulas = [] } = {}) {
  const rows = models.map((m) => ({ ...m, t: m.t ?? t, h: m.h ?? h, told: { t: m.t !== undefined, h: m.h !== undefined } }));
  const play = rows.some((m) => m.covers[0] !== m.covers[1]);
  const own = [];
  const drawn = (m) => { const made = draw(m); return Array.isArray(made) ? { parts: made } : made; };
  const pressed = draw && drawn(rows[0]).pan;
  const tell = (list, nl, en, [is, was] = ['zijn', 'are']) => { if (list.length) own.push(list.length === rows.length ? say(`${nl} ${is} een eigen voorbeeld.`, `${en} ${was} an example of our own.`) : say(`${nl} ${is} een eigen voorbeeld bij: ${listed(list)}.`, `${en} ${was} an example of our own for: ${listed(list)}.`)); };
  const thin = rows.filter((m) => !m.told.t); const tall = h ? rows.filter((m) => !m.told.h) : [];
  if (h && listed(thin) === listed(tall)) tell(thin, 'De dikte van de scherf en de hoogte van het profiel', 'The thickness of the clay and the height of the profile');
  else { tell(thin, 'De dikte van de scherf en de afronding', 'The thickness of the clay and the easing'); tell(tall, 'De hoogte en de ronding van het profiel', 'The height and the curve of the profile'); }
  tell(rows.filter((m) => m.free), 'Latafstand en dekkende breedte', 'Batten spacing and cover');
  tell(rows.filter((m) => m.ours), 'De kleinste dakhelling', 'The smallest roof pitch', ['is', 'is']);
  if (rows.some((m) => m.weight)) own.push(say(`Het gewicht is berekend uit de vorm bij: ${listed(rows.filter((m) => m.weight))}.`, `The weight is calculated from the shape for: ${listed(rows.filter((m) => m.weight))}.`));
  const types = rows.map((m) => {
    const lat = Math.round((m.lath[0] + m.lath[1]) / 2); const full = `${m.maker} ${m.name}`;
    return {
      id: slug(full), name: full, names: T(full, m.en ? `${m.maker} ${m.en}` : full), aliases: [...new Set([m.name, name[0], m.maker, ...words, ...(m.words ?? []), `${m.b}x${m.l}`, 'dakpan'])],
      values: { l: m.l, b: m.b, t: m.t, ...(pressed && h ? { h: m.h } : {}), lmin: m.lath[0], lmax: m.lath[1], lat, dekkend: m.cover, ...(play ? { dmin: m.covers[0], dmax: m.covers[1] } : {}), dakhelling: m.pitch, ...(weighed && m.m ? { m: m.m } : {}), kleur: m.kleur ?? COLOURS[0], ...(values ? values(m) : {}) },
      ...(nodes ? {} : { shape: drawn(m) }),
    };
  });
  return {
    id, folder: '27-daken', category: 'roofs', lod: 350, classification: [IFC('IfcCovering'), SFB('47.10')], name, text, preview: preview ?? types[0].id,
    parameters: [...SIZES, ...(pressed && h ? [HEIGHT] : []), ...(play ? PLAY : []), PITCH, ...(weighed ? [noun.length ? { ...mass, names: T(...noun) } : mass] : []), COUNT, ...parameters, COLOUR],
    formulas: [{ parameter: 'n', expression: '1000000 / (lat * dekkend)' }, ...formulas],
    nodes: nodes ?? [pressed ? node('pan', 'pressedTile', { b: 'b', l: 'l', cover: 'dekkend', lath: 'lat', t: 't', h: h ? 'h' : 't', material: 'kleur' }) : node('pan', 'typeParts', { material: 'kleur' })], types,
    sources: [...new Map(rows.map((m) => [SOURCE[m.from][1].url, SOURCE[m.from][1]])).values()],
    note: [...NOTES.slice(0, 1), ...notes.map((n) => say(...n)), ...own, ...NOTES.slice(1)].join(' '),
  };
}

const NORTH = kind('tuile-du-nord', ['Tuile du Nord', 'Tuile du Nord'], ['Kleine keramische pan met een vlakke schotel en een smalle, bolle wel, bekend van Vlaanderen, Zeeland en Noord-Frankrijk.', 'Small clay tile with a flat pan and a narrow bold roll, known from Flanders, Zeeland and the north of France.'], [
  tile('tdn', 'Tuile du Nord 18', 255, 322, 225, [235, 260], 25, 2.35, { h: 39, t: 12, words: ['Stormpan Vario 18', 'Koramic'] }),
  tile('wnl', 'Tuile du Nord 44', 221, 304, 195, 248, 25, 1.71, { h: 38, t: 15, words: ['Stormpan 44', 'Koramic'] }),
  tile('wnl', 'Tuile du Nord 993', 255, 322, 210, 248, 25, 2.04, { h: 38, t: 15, words: ['Stormpan 993', 'Koramic'] }),
  tile('monier', 'Tuile du Nord', 216, 285, 190, [223, 231], 15, 1.8, { words: ['BMI'] }),
  tile('monier', 'Postel Orage', 230, 315, 203, [237, 250], 22, 2.0, { words: ['BMI', 'stormpan'] }),
], pan('roll'), { h: 38, words: ['stormpan', 'pan van het noorden', 'tuile flamande', 'bolle wel'] });

const MINI = kind('mini-tuile-du-nord', ['Mini tuile du nord', 'Miniature Tuile du Nord'], ['Kleine uitvoering van de tuile du nord voor dakkapellen, torentjes en luifels.', 'Small version of the Tuile du Nord for dormers, turrets and canopies.'], [
  tile('dijkstra', 'Mini tuile du nord', 150, 210, 130, 192, 25, undefined, { free: true, ours: true }),
], pan('roll'), { h: 28, t: 10, weighed: false, words: ['miniatuurdakpan', 'dakkapelpan'], notes: [['De latafstand en de dekkende breedte passen bij het opgegeven aantal van ongeveer 40 per m².', 'The batten spacing and the cover go with the stated number of about 40 per m².']] });

const HOLLOW = kind('oude-holle-pan', ['Oude holle pan', 'Old pantile'], ['De S-vormige pan zonder sluitingen: elke pan valt met zijn wel over de volgende. Twee hoeken zijn uitgespaard.', 'The S-shaped pantile without locks: the roll of every tile lies over the next one. Two corners are left out.'], [
  tile('wnl', 'Oude Holle 451', 246, 348, 194, 277, 25, 2.3, { h: 65, t: 17, words: ['Oude Pottelbergse Pan 451', 'Koramic'] }),
  tile('monier', 'Oude Holle', 242, 343, 202, [304, 306], 15, 2.2, { words: ['BMI'] }),
  tile('nelskamp', 'Hohlziegel Classic', 250, 419, 220, [339, 342], 40, 2.9),
  tile('laumans', 'Hohlpfanne Langschnitt', 247, 405, 220, 330, 40, 2.9, { h: 65 }),
  tile('laumans', 'Hohlpfanne Kurzschnitt', 247, 414, 220, [315, 335], 35, 2.9, { h: 65 }),
  tile('meyer', 'Hohlziegel Kurzschnitt', 235, 400, 197, [300, 320], 35, 2.5),
], pan('hol'), { h: 65, t: 14, words: ['Hollandse pan', 'golfpan', 'holle pan', 'Hohlpfanne', 'OH'] });

const VH = kind('verbeterde-holle-pan', ['Verbeterde holle pan', 'Improved pantile'], ['Holle pan met een zijsluiting en een kopsluiting, met dezelfde golf als de oude holle pan.', 'Pantile with a side lock and a head lock, with the same wave as the old pantile.'], [
  tile('wnl', 'VHV Klassiek', 261, 371, 218, [288, 308], 25, 2.44, { h: 52, t: 10, words: ['Koramic'] }),
  tile('wnl', 'VHV Vario', 269, 379, [216, 222], [288, 308], 25, 2.75, { h: 60, t: 11, words: ['Koramic'] }),
  tile('wbe', 'Vlaamse Pan 401', 248, 368, 201, 300, 22, 2.68, { h: 62, t: 14, words: ['Koramic'] }),
  tile('monier', 'VH-Variabel', 256, 361, 220, [288, 300], 15, 2.6, { words: ['BMI'] }),
  tile('monier', 'VH-Variabel Plus', 255, 377, 220, [288, 310], 15, 2.83, { words: ['BMI'] }),
], pan('wave', { shape: { p: 1.55 } }), { h: 58, words: ['VH', 'VHV', 'verbeterde Hollandse pan', 'holle pan'], preview: 'wienerberger-vhv-vario' });

const OVH = kind('opnieuw-verbeterde-holle-pan', ['Opnieuw verbeterde holle pan', 'Twice improved pantile'], ['Slankere holle pan met een dubbele sluiting aan de zijkant en de kop, voor lagere dakhellingen.', 'Slimmer pantile with a double lock at its side and its head, for lower pitches.'], [
  tile('wnl', 'OVH Klassiek', 267, 367, 204, 308, 25, 2.46, { h: 68, t: 11, words: ['Koramic'] }),
  tile('wnl', 'OVH Vario', 256, 382, [200, 204], [305, 320], 25, 2.45, { h: 65, t: 10, words: ['Koramic'] }),
  tile('monier', 'OVH 206', 272, 372, 206, [311, 315], 25, 2.5, { words: ['BMI'] }),
  tile('jacobi', 'OVH 2.7 flex', 256, 441, 211, [323, 350], 22, 2.9, { weight: true, h: 62, ours: true }),
], pan('wave', { shape: { p: 1.3 } }), { h: 65, t: 11, words: ['OVH', 'holle pan'], preview: 'wienerberger-ovh-vario' });

const HOHLFALZ = kind('holle-sluitpan', ['Holle sluitpan', 'Interlocking pantile'], ['Grotere S-vormige pan met een dubbele zijsluiting en kopsluiting en veel speling in de latafstand.', 'Larger S-shaped tile with a double side lock and head lock and much play in the batten spacing.'], [
  tile('wnl', 'Madura', 287, 457, [234, 240], [335, 370], 25, 3.55, { h: 60, t: 12, words: ['Koramic'] }),
  tile('wnl', 'MaduraMax', 303, 476, [250, 257], [355, 389], 25, 3.7, { h: 60, t: 12, words: ['Koramic'] }),
  tile('monier', 'De Nieuwe Hollander Plus', 267, 425, 225, [325, 355], 15, 3.63, { words: ['BMI'] }),
  tile('creaton', 'Sinfonie', 300, 482, [228, 230, 232], [361, 389], 14, 4.6),
  tile('creaton', 'Melodie', 255, 440, [208, 209, 210], [314, 347], 16, 3.3),
  tile('creaton', 'Cavus 13', 267, 435, [215, 216, 217], [337, 359], 18, 3.7, KOR),
  tile('nelskamp', 'H 10', 299, 488, 249, [369, 399], 22, 4.4),
  tile('nelskamp', 'H 14', 268, 434, 217, [325, 345], 22, 3.5),
  tile('roben', 'Limburg', 270, 425, 212, [310, 345], 22, 3.5),
  tile('roben', 'Milano', 306, 466, 243, [357, 398], 22, 3.9),
  tile('meyer', 'Vario Hohlfalzziegel', 261, 425, 211, [320, 345], 22, 2.9),
  tile('laumans', 'Skandinavia', 275, 425, 225, [330, 358], 22, 3.0, { h: 70, words: ['Højslev'] }),
  tile('jacobi', 'Z5 Geradschnitt', 276, 450, 217, [338, 358], 22, 3.9, { weight: true, h: 68, t: 14, ours: true }),
  tile('jacobi', 'Z5 variwell', 276, 450, 217, [338, 358], 22, 3.9, { weight: true, h: 68, t: 14, ours: true }),
], pan('wave', { shape: { p: 1.4 } }), { h: 60, words: ['Hohlfalzziegel', 'holle pan', 'S-pan'], preview: 'wienerberger-maduramax' });

const FLEMISH = kind('vlaamse-pan', ['Vlaamse pan', 'Flemish pan tile'], ['Pan met een brede, ondiepe goot en een zachte, smalle wel, de vorm van de Vlaamse en Picardische daken.', 'Tile with a wide, shallow trough and a soft, narrow roll, the shape of the roofs of Flanders and Picardy.'], [
  tile('wbe', 'Panne TFP', 258, 410, 200, [338, 350], 10, 3.0, { h: 46, t: 12, words: ['Terreal'] }),
  tile('wbe', 'Tradiva', 270, 433, [208, 216], [340, 370], 20, 3.18, { h: 46, t: 11, words: ['Koramic'] }),
  tile('edilians', 'Panne H2', 255, 432, 197, 360, 25, 3.2, { ours: true }),
], pan('wave', { shape: { p: 2.6, crest: 0.45 } }), { h: 46, words: ['panne flamande', 'panne picarde', 'pottelbergse pan'] });

const ROMAN = kind('romaanse-pan', ['Romaanse pan', 'Roman tile'], ['Pan met een vlakke goot en een grote, halfronde wel, als een monnik en non in een stuk.', 'Tile with a flat trough and a large half-round roll, as a monk and nun in one piece.'], [
  tile('wbe', 'Romane', 297, 463, 237, [347, 372], 25, 3.9, { h: 68, t: 12, words: ['Terreal'] }),
  tile('creaton', 'Karthago 14', 262, 424, [207, 209, 211], [330, 345], 16, 3.8, KOR),
  tile('escandella', 'Mixed large', 286, 470, [227, 230, 233], [392, 403], 25, 3.85, { h: 75, ours: true }),
  tile('escandella', 'Mixed small', 263, 441, [199, 203, 207], [365, 375], 25, 3.4, { h: 73, ours: true }),
  tile('escandella', 'Selectum', 280, 468, [206, 231], [348, 383], 25, 3.5, { h: 75, ours: true }),
  tile('romane', 'Romane Sans', 273, 420, 209, 355, 25, 3.2, { ours: true }),
  tile('romane', 'Aquitaine', 315, 455, 247, 375, 25, 4.2, { ours: true }),
  tile('romane', 'Canal S', 280, 490, 233, 375, 25, 4.45, { ours: true }),
  tile('romane', 'Médiane Réno', 294, 453, [205, 240], [360, 376], 25, 3.8, { ours: true }),
  tile('romane', 'Méridionale', 270, 430, 210, 358, 25, 3.4, { ours: true }),
  tile('romane', 'Oméga 10', 305, 495, [220, 245], [390, 410], 25, 4.83, { ours: true }),
  tile('romane', 'Oméga 13', 270, 450, [190, 210], [367, 377], 25, 3.7, { ours: true }),
  tile('romane', 'Oméga Max', 305, 525, 259, [400, 440], 25, 5.2, { ours: true }),
  tile('romane', 'Plein Sud', 316, 480, [231, 257], [380, 404], 25, 4.4, { ours: true }),
  tile('jacobi', 'W6v', 275, 440, [217, 220], [333, 361], 22, 3.4, { weight: true, ours: true }),
], (m) => pan('roll', { shape: { w: Math.round(0.215 * m.b) } })(m), { h: 70, words: ['romane', 'mediterrane pan', 'Romanische Ziegel'] });

const DOUBLE = kind('dubbele-muldenpan', ['Dubbele muldenpan', 'Double trough tile'], ['Vlakke sluitpan met twee ondiepe goten en een ribbe in het midden.', 'Flat interlocking tile with two shallow troughs and a ridge in the middle.'], [
  tile('wnl', 'Standard Mulden', 242, 420, 210, [336, 347], 25, 3.15, { h: 30, t: 12, words: ['Koramic'] }),
  tile('wnl', 'Jura Nova', 306, 471, 263, [335, 390], 25, 4.25, { h: 32, t: 12, words: ['Koramic'] }),
  tile('wbe', 'Mega', 303, 467, 261, [335, 393], 25, 4.25, { h: 31, t: 13, words: ['Koramic'] }),
  tile('monier', 'Vlakke Mulden', 244, 418, 205, [338, 350], 20, 3.1, { words: ['BMI'] }),
  tile('creaton', 'Ratio', 265, 446, [221, 223, 225], [357, 380], 18, 3.3),
  tile('creaton', 'Rustico', 225, 405, [198, 200, 202], [328, 348], 18, 3.1),
  tile('creaton', 'Tradi 12', 273, 455, [231, 233], [333, 363], 18, 4.1, KOR),
  tile('creaton', 'Mondo 11', 284, 458, [238, 240, 242], [364, 384], 18, 4.2, KOR),
  tile('creaton', 'Mondo 15 S', 233, 420, [201, 203, 205], [324, 342], 18, 3.2, KOR),
  tile('nelskamp', 'D 13 Ü', 255, 439, 216, [356, 380], 25, 3.6),
  tile('nelskamp', 'D Classic', 254, 439, 216, [334, 354], 25, 3.4),
  tile('roben', 'Elsass', 245, 423, 203, [275, 355], 25, 3.4),
  tile('laumans', 'Mulden Variabel', 245, 415, 200, [330, 350], 25, 3.7, { h: 35 }),
  tile('meyer', 'Doppelfalzziegel', 244, 407, 204, [335, 344], 25, 3.1, { ours: true }),
  tile('erlus', 'Falzziegel', 230, 405, 199, [326, 346], 30, 3.2),
], pan('troughs', { nibs: 2, shape: { n: 2, strip: 0.13, p: 5 } }), { h: 32, words: ['muldenpan', 'Doppelmuldenfalzziegel', 'mulden'], notes: [['De kleinste dakhelling van Nelskamp D 13 Ü en D Classic geldt voor leggen in halfsteensverband; in rechte rijen is die 30 graden.', 'The smallest roof pitch of Nelskamp D 13 Ü and D Classic holds for laying in half bond; in straight rows it is 30 degrees.'], ['Het gewicht van Erlus Falzziegel is afgeleid uit het opgegeven gewicht en aantal per m².', 'The weight of Erlus Falzziegel is derived from the stated weight and number per m².']] });

const SINGLE = kind('enkele-muldenpan', ['Muldenpan, enkel (reformpan)', 'Single trough tile (reform tile)'], ['Sluitpan met een brede, vlakke goot tussen twee opstaande randen.', 'Interlocking tile with one wide, flat trough between two raised edges.'], [
  tile('creaton', 'Cantus', 265, 450, [222, 223, 224], [348, 384], 18, 3.6),
  tile('creaton', 'Terra Optima', 262, 444, [221, 222, 223], [330, 375], 18, 3.3),
  tile('creaton', 'Eleganz', 230, 420, [204, 205, 207], [337, 350], 24, 3.1),
  tile('creaton', 'Cosmo 11', 284, 458, [239, 241, 243], [362, 380], 18, 4.2, KOR),
  tile('creaton', 'Cosmo 12 S', 268, 438, [224, 226], [333, 363], 18, 3.6, KOR),
  tile('creaton', 'Cosmo 13 S', 260, 440, [222, 223, 225], [300, 368], 18, 3.6, KOR),
  tile('nelskamp', 'R 10', 297, 487, 252, [300, 420], 25, 4.8, { words: ['Kombi-Ziegel'] }),
  tile('nelskamp', 'R 13 S', 253, 438, 214, [310, 365], 25, 3.8),
  tile('roben', 'Rheinland', 245, 423, 203, [275, 355], 25, 3.4),
  tile('laumans', 'Rheinland Variabel', 245, 415, 200, [330, 350], 25, 3.7, { h: 35 }),
], pan('troughs', { nibs: 2, shape: { n: 1, strip: 0.2, p: 6 } }), { h: 34, words: ['reformpan', 'Reformziegel', 'Rheinlandziegel', 'muldenpan'], notes: [['De speling van Nelskamp R 10 vraagt verschuifbare gevelpannen; met gewone gevelpannen is de latafstand 400 tot 420 mm.', 'The play of Nelskamp R 10 asks for sliding verge tiles; with common verge tiles the batten spacing is 400 to 420 mm.']] });

const SOFT = kind('vlakke-welpan', ['Vlakke welpan', 'Low-pitch roll tile'], ['Sluitpan met een vlakke schotel en een lage, zachte wel, voor flauwe hellingen.', 'Interlocking tile with a flat pan and a low, soft roll, for slight pitches.'], [
  tile('wnl', 'Alegra 12', 270, 433, [208, 216], [340, 370], 25, 3.2, { h: 46, t: 11, words: ['Koramic'] }),
  tile('monier', 'Rubin 11V', 280, 443, 233, [338, 373], 15, 3.4, { words: ['BMI'] }),
  tile('creaton', 'Premion', 280, 460, [222, 225, 228], [357, 379], 14, 3.5),
  tile('creaton', 'Futura', 300, 482, [235, 238, 240], [360, 388], 14, 3.8),
  tile('creaton', 'MZ3', 268, 442, [216, 218, 220], [334, 360], 16, 3.6),
  tile('creaton', 'MZ3 Klassik', 255, 420, [203, 205, 207], [343, 358], 16, 3.6),
  tile('creaton', 'Harmonie', 250, 410, [197, 199, 201], [328, 352], 16, 3.1),
  tile('creaton', 'Alegra 12 B', 270, 440, [223, 225], [330, 360], 16, 3.7, KOR),
  tile('creaton', 'Alegra 15', 258, 432, [203, 205, 207], [320, 350], 16, 3.2, KOR),
  tile('creaton', 'Universo 14', 260, 410, [206, 208, 210], [333, 353], 16, 3.3, KOR),
  tile('nelskamp', 'F 12 Ü Süd', 286, 457, 235, [327, 363], 22, 4.0),
  tile('nelskamp', 'F 14', 261, 423, 200, [332, 345], 22, 3.4),
  tile('roben', 'Bari', 287, 445, 227, [335, 365], 22, 3.7),
  tile('roben', 'Flandern', 266, 414, 204, 345, 22, 3.3),
  tile('roben', 'Piemont', 290, 472, 245, [365, 403], 22, 3.97),
  tile('meyer', 'Opus', 258, 430, 211, [328, 360], 22, 3.0),
  tile('laumans', 'Ideal Variabel', 250, 415, 204, [332, 347], 22, 3.4, { h: 55 }),
  tile('laumans', 'Tiefa XL Top', 284, 420, 230, [340, 360], 22, 3.7, { h: 50 }),
], pan('soft'), { h: 48, words: ['Flachdachziegel', 'Flachdachpfanne', 'gegolfde sluitpan'] });

const LARGE = kind('grootformaat-dakpan', ['Grootformaat dakpan', 'Large-format roof tile'], ['Grote sluitpan met een zachte wel, met ongeveer acht tot twaalf pannen op een vierkante meter.', 'Large interlocking tile with a soft roll, about eight to twelve on a square metre.'], [
  tile('wnl', 'Alegra 10', 304, 477, 254, [333, 370], 25, 4.0, { h: 46, t: 12, words: ['Koramic'] }),
  tile('creaton', 'Alegra 8', 336, 478, [283, 285, 287], [370, 400], 14, 4.5, KOR),
  tile('creaton', 'Alegra 9', 314, 477, [267, 269, 271], [394, 414], 16, 4.2, KOR),
  tile('creaton', 'Alegra 10 E', 300, 470, [247, 249], [330, 375], 16, 4.2, KOR),
  tile('creaton', 'Titania', 324, 514, [260, 262, 263], [380, 420], 16, 4.7),
  tile('creaton', 'Universo 10', 312, 486, [248, 250, 252], [370, 390], 16, 4.5, KOR),
  tile('monier', 'Rubin 9V', 313, 472, 267, [370, 400], 16, 4.0, { words: ['BMI'] }),
  tile('nelskamp', 'F 10 Pro', 295, 489, 254, [380, 410], 22, 3.75),
  tile('roben', 'Eifel', 302, 460, 252, [348, 378], 22, 4.3),
  tile('roben', 'Flandern plus', 302, 460, 255, [380, 395], 22, 4.0),
  tile('roben', 'Monza', 304, 464, 263, [383, 403], 22, 4.07),
], pan('soft', { nibs: 2 }), { h: 48, words: ['Jumbo', 'XL-pan', 'grote dakpan', 'Flachdachziegel'], preview: 'creaton-titania' });

const TWIN = kind('dubbelwelfpan', ['Dubbelwelfpan', 'Double roll tile'], ['Brede sluitpan met twee wellen: op het dak lijkt elke pan op twee smalle pannen naast elkaar.', 'Wide interlocking tile with two rolls: on the roof every tile looks like two narrow ones side by side.'], [
  tile('wnl', 'Tuile du Nord Opalys', 440, 304, 403, [253, 260], 25, 3.8, { h: 45, t: 13, words: ['Koramic', 'tuile du nord'], draw: { form: 'roll', shape: { n: 2, w: 27 } } }),
  tile('wbe', 'Renaissance Evo', 440, 304, 403, [251, 260], 21, 3.8, { t: 13, words: ['Terreal', 'tuile du nord'], h: 45, draw: { form: 'roll', shape: { n: 2, w: 27 } } }),
  tile('wnl', 'Modula', 328, 443, 300, [320, 370], 25, 3.89, { h: 40, t: 12, words: ['Koramic'], draw: { shape: { n: 2, p: 1.9 } } }),
  tile('meyer', 'Zwilling', 396, 365, 346, [266, 285], 22, 4.5),
  tile('meyer', 'Tandem', 404, 390, 363, [310, 327], 22, 4.3),
  tile('edilians', 'Double Panne S', 423, 339, 378, 275, 25, 4.3, { ours: true, draw: { shape: { n: 2, p: 2.2 } } }),
], pan('wave', { nibs: 2, shape: { n: 2, p: 1.6 } }), { h: 48, words: ['dubbele welpan', 'tweelingpan', 'dubbelpan'] });

const FLAT = kind('vlakke-dakpan', ['Vlakke dakpan', 'Flat interlocking tile'], ['Strakke, vlakke pan met verborgen zijsluiting en kopsluiting, vaak in halfsteensverband gelegd.', 'Sleek flat tile with a hidden side lock and head lock, often laid in half bond.'], [
  tile('wnl', 'Actua 10 EB', 303, 472, 262, [310, 380], 25, 4.2, { h: 31, t: 12, words: ['Koramic'] }),
  tile('wnl', 'Datura', 251, 404, 211, [270, 307], 25, 3.02, { h: 30, t: 12, words: ['Koramic'] }),
  tile('wbe', 'Nueva', 320, 466, 282, [345, 370], 20, 4.7, { h: 31, t: 13, words: ['Koramic'] }),
  tile('creaton', 'Domino', 257, 436, [224, 225, 226], [343, 354], 18, 4.2),
  tile('creaton', 'Visio', 265, 450, [220, 221, 222], [350, 380], 18, 3.5),
  tile('creaton', 'Mikado', 275, 446, [227, 229, 231], [343, 371], 18, 3.4),
  tile('creaton', 'Maxima Pro', 329, 397, 300, [307, 347], 16, 3.6),
  tile('creaton', 'Actua 10', 303, 472, [261, 263], [340, 380], 18, 4.5, KOR),
  tile('creaton', 'Plano 11', 282, 451, [238, 240, 242], [360, 380], 18, 4.1, KOR),
  tile('creaton', 'V11', 272, 480, [232, 233, 235], [365, 395], 18, 4.3, KOR),
  tile('monier', 'Belmont', 326, 465, 280, [300, 370], 15, 4.1, { words: ['BMI'] }),
  tile('monier', 'Signy-Finnez', 329, 483, 283, [300, 370], 15, 4.9, { words: ['BMI'] }),
  tile('monier', 'Tuile Plat', 277, 470, 240, [339, 397], 15, 4.4, { words: ['BMI'] }),
  tile('nelskamp', 'G 10', 297, 488, 250, [386, 406], 25, 4.5, { words: ['Nibra'] }),
  tile('roben', 'Bergamo', 285, 436, 237, [334, 358], 25, 3.95),
  tile('meyer', 'Piano', 240, 410, 204, [330, 345], 25, 3.1),
  tile('escandella', 'Planum', 278, 441, 237, [326, 376], 25, 3.5, { h: 32, ours: true }),
  tile('escandella', 'Innova', 255, 460, [213, 214, 215], [321, 401], 25, 3.4, { h: 30, ours: true }),
  tile('escandella', 'Vienna', 255, 460, [213, 214, 215], [321, 401], 25, 3.6, { h: 30, ours: true }),
  tile('jacobi', 'Stylist', 270, 420, 231, [336, 356], 25, 2.8, { weight: true, ours: true }),
  tile('jacobi', 'J160', 290, 445, 234, [334, 364], 22, 3.9, { weight: true, t: 14, h: 28, ours: true, words: ['getrapte dakpan'], draw: { form: 'knots', shape: { knots: [[0, 1], [0.2, 1], [0.26, 0], [0.7, 0], [0.745, 1], [1.5, 1]] } } }),
], pan('flat', { raised: 11, nibs: 2, ribsUnder: 4 }), {
  h: 31, words: ['vlakpan', 'Glattziegel', 'strakke dakpan'],
  notes: [['De kleinste dakhelling van Nelskamp en Röben geldt voor leggen in halfsteensverband; in rechte rijen is die vijf graden meer.', 'The smallest roof pitch of Nelskamp and Röben holds for laying in half bond; in straight rows it is five degrees more.'], ['Wienerberger Datura vraagt in rechte rijen een helling van 40 graden.', 'Wienerberger Datura asks for a pitch of 40 degrees in straight rows.'], ['Bij Monier Tuile Plat is de speling in latafstand afgeleid uit het opgegeven aantal per m² en de dekkende breedte.', 'For Monier Tuile Plat the play in the batten spacing is derived from the stated number per m² and the cover.']],
});

const CROSS = kind('kruispan', ['Kruispan', 'Cross-bond ornament tile'], ['Vlakke sluitpan met een bol ornament, die in kruisverband wordt gelegd.', 'Flat interlocking tile with a ball ornament, laid in cross bond.'], [
  tile('monier', 'Kruispan', 224, 287, 199, [234, 238], 25, undefined, { words: ['BMI'] }),
], pan('ribbed', { shape: { edge: 13 }, reliefs: [{ kind: 'bol', x: 0.5, y: 0.3, w: 0.17, rise: 12 }, { kind: 'rib', x: 0.5, y: 0.68, w: 0.06, k: 0.6, rise: 5 }, { kind: 'rib', x: 0.28, y: 0.15, w: 0.05, thick: 105, rise: 5, lean: 48 }, { kind: 'rib', x: 0.72, y: 0.15, w: 0.05, thick: 105, rise: 5, lean: -48 }] }), {
  h: 24, weighed: false, words: ['bolpan', 'kruisverband'], notes: [['De plaats en de vorm van het ornament zijn een eigen voorbeeld.', 'The place and the shape of the ornament are an example of our own.'], ['Dit model loopt uit; de maker kondigt voor 2027 een nieuwe uitvoering aan.', 'This model is being phased out; the maker announces a new version for 2027.']],
});

const PLAINTILE = kind('leipan', ['Leipan (tegelpan)', 'Plain tile'], ['Kleine, vlakke pan zonder sluiting, dubbel gedekt in halfsteensverband. Ook voor gevels.', 'Small flat tile without a lock, laid double in half bond. Also for walls.'], [
  tile('wnl', 'Leipan 301', 170, 270, 170, [90, 110], 40, 1.02, { t: 12, words: ['Koramic', 'Tegelpan 301'], rib: true }),
  tile('wbe', 'Tegelpan Rustica', 170, 265, 170, 110, 35, 1.03, { t: 12, words: ['Koramic'], rib: true }),
  tile('wbe', 'Tegelpan Rustique', 170, 270, 170, 100, 35, 1.1, { t: 12, words: ['Terreal'] }),
  tile('wbe', 'Tegelpan Plate Origine', 170, 260, 170, 95, 31, 1.1, { t: 12, words: ['Terreal'] }),
  tile('wbe', 'Tegelpan Eminence', 170, 270, 170, [90, 100], 25, 1.1, { t: 12, words: ['Terreal'] }),
  tile('wbe', 'Aléonard Pontigny', 160, 270, 160, 100, 35, 1.26, { words: ['tegelpan'] }),
  tile('wbe', 'Aléonard Esprit Patrimoine 15 x 26', 150, 260, 150, 100, 35, 1.14, { words: ['tegelpan'] }),
  tile('wbe', 'Aléonard Esprit Patrimoine 16 x 27', 160, 270, 160, 100, 35, 1.27, { words: ['tegelpan'] }),
  tile('wbe', 'Keymer Shire', 165, 265, 165, 100, 35, 1.22, { t: 12, words: ['handgevormde tegelpan'], rib: true }),
  tile('wbe', 'Keymer Goxhill', 165, 265, 165, 100, 35, 1.2, { t: 12, words: ['handgevormde tegelpan'] }),
  tile('wbe', 'Tegelpan Plato', 255, 320, 255, [135, 145], 25, 2.26, { t: 12.5, words: ['Koramic'], rib: true }),
], (m) => footed(m), { words: ['tegelpan', 'tuile plate', 'platte pan', 'dubbele dekking'], notes: [['Bij Tegelpan Eminence en Tegelpan Plato geldt de helling van 25 graden bij de kleinste latafstand en 35 graden bij de grootste.', 'For Tegelpan Eminence and Tegelpan Plato the pitch of 25 degrees goes with the smallest batten spacing and 35 degrees with the largest.']] });

const FOOT = { rond: ['ronde voet', 'round foot'], segment: ['segmentvoet', 'segmental foot'], recht: ['rechte voet', 'straight foot'], punt: ['puntvoet', 'pointed foot'], korfboog: ['korfboogvoet', 'basket-arch foot'], 'ronde-hoek': ['rechte voet, ronde hoeken', 'straight foot, rounded corners'] };
const biber = (from, name, b, l, lath, pitch, m, foot, more = {}) => tile(from, `${name}, ${FOOT[foot][0]}`, b, l, b, lath, pitch, m, { en: `${name}, ${FOOT[foot][1]}`, foot, words: [FOOT[foot][0]], ...more });
const BEAVER = kind('beverstaartpan', ['Beverstaartpan', 'Beaver-tail tile'], ['Lange, vlakke pan met een vormgegeven voet, dubbel gedekt of in kroondekking. Met ronde, rechte, puntige en andere voeten.', 'Long flat tile with a shaped foot, laid double or in crown bond. With round, straight, pointed and other feet.'], [
  biber('creaton', 'Klassik', 180, 380, [145, 165], 24, 1.8, 'rond', { t: 14 }),
  biber('creaton', 'Österreich-Biber', 200, 400, [155, 175], 24, 2.3, 'rond', { t: 14 }),
  biber('creaton', 'Kera Biber', 180, 380, [145, 165], 24, 1.7, 'rond', { t: 12 }),
  biber('creaton', 'Ambiente', 180, 380, [145, 165], 24, 1.9, 'segment', { t: 14 }),
  biber('creaton', 'Ambiente', 180, 380, [145, 165], 24, 1.9, 'recht', { t: 14 }),
  biber('creaton', 'Berliner Kulturbiber', 160, 380, [145, 165], 24, 2.4, 'segment', { t: 16 }),
  biber('creaton', 'Sächsischer Biber 155', 155, 380, [145, 165], 24, 1.5, 'segment', { t: 12 }),
  biber('creaton', 'Sächsischer Biber 180', 180, 380, [145, 165], 24, 1.7, 'segment', { t: 12 }),
  biber('creaton', 'Antik', 180, 380, [145, 165], 24, 2.5, 'korfboog', { t: 19 }),
  biber('creaton', 'Antik', 180, 380, [145, 165], 24, 2.5, 'ronde-hoek', { t: 19 }),
  biber('creaton', 'Sakral', 180, 380, [145, 165], 24, 2.5, 'rond', { t: 18 }),
  biber('creaton', 'Turmbiber', 140, 280, [95, 115], 24, 1.1, 'rond', { t: 14 }),
  biber('creaton', 'Bunzlauer Biber', 180, 380, [145, 165], 24, 1.6, 'segment', KOR),
  biber('creaton', 'Biberschwanzziegel E', 180, 380, [145, 165], 24, 2.1, 'segment', KOR),
  biber('meyer', 'Biber 175 x 380', 175, 380, [145, 165], 30, 1.7, 'rond', { free: true, ours: true }),
  biber('meyer', 'Biber 175 x 380', 175, 380, [145, 165], 30, 1.7, 'recht', { free: true, ours: true }),
  biber('meyer', 'Biber 155 x 380', 155, 380, [145, 165], 30, 1.4, 'rond', { free: true, ours: true }),
  biber('meyer', 'Biber 155 x 380, drie rillen', 155, 380, [145, 165], 30, 1.4, 'segment', { free: true, ours: true, en: 'Biber 155 x 380, three grooves, segmental foot', grooves: 3 }),
  biber('meyer', 'Biber 155 x 380, op bestelling', 155, 380, [145, 165], 30, 1.4, 'punt', { free: true, ours: true, en: 'Biber 155 x 380, made to order, pointed foot' }),
], (m) => footed(m, { nibs: 1 }), {
  t: 14, words: ['Biberschwanz', 'biber', 'bevertje', 'staartpan', 'dubbele dekking', 'kroondekking'],
  notes: [['De latafstand geldt voor dubbele dekking en volgt uit de dakhelling; in kroondekking is hij twee keer zo groot.', 'The batten spacing holds for double covering and follows from the pitch; in crown covering it is twice as large.'], ['De pijl van de voet is een eigen voorbeeld.', 'The rise of the foot is an example of our own.'], ['Meyer-Holsen maakt de puntvoet op bestelling; maat en gewicht zijn hier die van de ronde uitvoering.', 'Meyer-Holsen makes the pointed foot to order; its size and weight here are those of the round version.']],
});

const TWOTAIL = kind('dubbele-leipan', ['Dubbele leipan', 'Double plain tile'], ['Vlakke pan met twee ronde lobben, die op het dak als twee pannen naast elkaar oogt.', 'Flat tile with two rounded lobes that looks like two tiles side by side on the roof.'], [
  tile('dijkstra', 'Dubbele leipan', 295, 295, 295, 110, 35, undefined, { free: true, ours: true }),
], (m) => footed({ ...m, foot: 'lobben' }), { weighed: false, words: ['beverstaartpan', 'Doppelbiber', 'restauratiepan'] });

const LOCKTAIL = kind('leipan-met-sluiting', ['Leipan met sluiting', 'Interlocking plain tile'], ['Vlakke pan met een zijsluiting en een vormgegeven voet: het beeld van een leipan of beverstaart met een enkele dekking.', 'Flat tile with a side lock and a shaped foot: the look of a plain or beaver-tail tile in a single covering.'], [
  tile('wnl', 'Vauban', 202, 366, 168, [258, 273], 25, 2.25, { t: 14, words: ['Koramic'] }),
  tile('creaton', 'Falzbiber', 202, 390, 168, [258, 273], 24, 2.3, KOR),
  tile('monier', 'Bretagne', 244, 350, 200, [240, 255], 20, 2.6, { words: ['BMI'], foot: 'recht' }),
], (m) => pan('flat', { raised: 10, nibs: 2, ribsUnder: 3, foot: m.foot === 'recht' ? 'recht' : 'segment', rise: m.own ?? 26, ...(m.grooves ? { reliefs: Array.from({ length: m.grooves }, (_, i) => ({ kind: 'rib', x: (i + 0.5) / m.grooves, y: 0.54, w: 0.55 / m.grooves, k: 0.86, rise: 2.5 })) } : {}) })(m), { words: ['Falzbiber', 'sluitleipan', 'tegelpan'], notes: [['De voet van de pannen is een eigen voorbeeld.', 'The foot of the tiles is an example of our own.']] });

const EXTRUDED = kind('strengpers-sluitpan', ['Strengperspan met zijsluiting', 'Extruded tile with side lock'], ['Vlakke pan die als een streng uit de pers komt: ribbels over de hele lengte, een zijsluiting en geen kopsluiting.', 'Flat tile that leaves the press as a strand: ridges over its full length, a side lock and no head lock.'], [
  tile('creaton', 'Strangfalzziegel', 205, 400, 180, [270, 300], 24, 2.5, { t: 21 }),
  tile('creaton', 'Hohlstrangfalzziegel', 205, 400, 187, 280, 24, 2.8, KOR),
], (m) => {
  const { b, l, cover: c } = m; const over = b - c; const lap = l - (m.lath[0] + m.lath[1]) / 2; const z = 4; const t = 13;
  const ridge = (d) => [...Array.from({ length: 5 }, (_, i) => { const w = (b - over) / 5; const x = over + i * w; return [[x + 2, z + t - 2], [x + 6, z + t + 4 - d], [x + w - 7, z + t + 4 - d], [x + w - (i < 4 ? 3 : 0), z + t - 2]]; }).flat()];
  const under = [[over, z - 4], [c, z - 4], [c, z + 5], [b, z + 5]];
  return [run('scherf', [...under, ...ridge(2.5).reverse()], 0, 3), run('scherf', [...under, ...ridge(0).reverse()], 3, l), box('sluiting', 0, over, 0, l, 0, z + 2), box('sluitribbe', 3, 7, 0, l, z + 1.5, z + 4), ...[0.3, 0.7].map((f) => box('neus', over + (c - over) * f - 15, over + (c - over) * f + 15, l - HEAD, l - HEAD + 13, -16, 1)), box('voetlip', over + 3, c - 2, lap + 4, lap + 10, -2, 1)].filter((p) => p.length > 0);
}, { t: 17, words: ['Strangfalzziegel', 'strengpersdakpan'], notes: [['De ribbels en de sluiting zijn een eigen voorbeeld.', 'The ridges and the lock are an example of our own.']] });

const HEART = kind('hartpan', ['Hartpan', 'Heart tile'], ['Sluitpan met een ornament in de vorm van een hart of vierpas in de goot, een oud model uit Zuid-Duitsland.', 'Interlocking tile with a heart or quatrefoil ornament in its trough, an old model from the south of Germany.'], [
  tile('creaton', 'Herzziegel 230', 230, 420, [205, 207, 209], [337, 350], 24, 3.1),
  tile('creaton', 'Herzziegel 266', 266, 440, [221, 223, 225], [351, 376], 18, 4.3, KOR),
], pan('troughs', { nibs: 2, reliefs: [{ kind: 'hart', x: 0.5, y: 0.52, w: 0.52, k: 0.68, rise: 15 }], shape: { n: 1, strip: 0.16, p: 7 } }), { h: 34, words: ['Herzziegel', 'hartjespan', 'ornamentpan'] });

const LOZENGE = kind('ruitpan', ['Ruitpan (losangée)', 'Lozenge tile'], ['Sluitpan met een reliëf in de vorm van een ruit, laat negentiende-eeuws en nog altijd in de handel voor herstel.', 'Interlocking tile with a lozenge in relief, from the late nineteenth century and still sold for repair.'], [
  tile('edilians', 'Losangée Huguenot', 258, 437, 216, [350, 364], 25, 3.5, { ours: true }),
  tile('edilians', 'Losangée Ste Foy', 275, 455, 228, [330, 380], 25, 3.7, { ours: true }),
], pan('troughs', { nibs: 2, reliefs: [{ kind: 'ruit', x: 0.5, y: 0.52, w: 0.7, k: 0.68, rise: 16 }], shape: { n: 1, strip: 0.12, p: 9 } }), { h: 33, words: ['losangée', 'tuile losangée', 'ornamentpan'] });

const MARSEILLE = kind('marseille-pan', ['Marseillepan', 'Marseille tile'], ['Sluitpan met twee smalle goten en een middenrib met een ruit, het eerste model dat machinaal in heel Europa werd gemaakt.', 'Interlocking tile with two narrow troughs and a middle rib with a lozenge, the first model made by machine all over Europe.'], [
  tile('edilians', 'Marseille', 257, 445, 220, [317, 370], 25, 3.2, { ours: true }),
], pan('troughs', { nibs: 2, reliefs: [{ kind: 'ruit', x: 0.5, y: 0.4, w: 0.3, k: 0.34, rise: 18 }], shape: { n: 2, strip: 0.2, p: 7 } }), { h: 34, words: ['tuile de Marseille', 'mechanische pan', 'tuile mécanique'] });

const FRISIAN = kind('friese-golfpan', ['Friese golfpan', 'Frisian corrugated tile'], ['Pan met twee of drie even hoge golven, met de hand gemaakt voor boerderijen en stolpen in Friesland.', 'Tile with two or three equal waves, made by hand for farmhouses in Friesland.'], [
  tile('dijkstra', 'Friese golfpan, 2 golven', 250, 360, 215, 310, 30, 3.2, { free: true, ours: true, en: 'Frisian corrugated tile, 2 waves', words: ['2 golf'], h: 44, waves: 2 }),
  tile('dijkstra', 'Friese golfpan, 3 golven', 250, 360, 215, 310, 30, 3.2, { free: true, ours: true, en: 'Frisian corrugated tile, 3 waves', words: ['3 golf'], h: 36, waves: 3 }),
].map(({ h, ...m }) => ({ ...m, tall: h })), (m) => pan('wave', { shape: { n: m.waves, p: 1, crest: 0.5 } })(m), { h: 40, words: ['golfpan', 'Friese pan', 'restauratiepan'], notes: [['De latafstand en de dekkende breedte passen bij het opgegeven aantal van ongeveer 15 per m².', 'The batten spacing and the cover go with the stated number of about 15 per m².']] });

const FLATFRIES = kind('platte-friese-pan', ['Platte Friese pan', 'Flat Frisian tile'], ['Vlakke pan met opstaande randen, glad of met drie kantige ribben.', 'Flat tile with raised edges, smooth or with three angular ribs.'], [
  tile('dijkstra', 'Platte Fries', 250, 360, 215, 310, 30, 2.6, { free: true, ours: true, en: 'Flat Frisian tile', ribs: 0 }),
  tile('dijkstra', 'Platte Fries met 3 kant', 250, 360, 215, 310, 30, 2.6, { free: true, ours: true, en: 'Flat Frisian tile with 3 ribs', ribs: 3 }),
], (m) => pan('ribbed', { shape: { ribs: m.ribs, edge: 16 } })(m), { h: 30, words: ['platte fries', 'Friese pan', 'restauratiepan'], notes: [['De latafstand en de dekkende breedte passen bij het opgegeven aantal van ongeveer 15 per m².', 'The batten spacing and the cover go with the stated number of about 15 per m².']] });

const LUCAS = kind('lucas-ijsbrandsz-pan', ['Lucas IJsbrandsz-pan', 'Lucas IJsbrandsz tile'], ['Sierpan met een ronde voet en een halve maan met een steel in reliëf, voor herstel van daken rond 1900.', 'Ornamental tile with a round foot and a half moon with a stem in relief, for the repair of roofs from about 1900.'], [
  tile('dijkstra', 'Lucas IJsbrandsz-pan', 230, 350, 200, 280, 30, undefined, { free: true, ours: true }),
], pan('flat', { raised: 9, foot: 'segment', rise: 34, reliefs: [{ kind: 'maan', x: 0.5, y: 0.3, w: 0.82, thick: 13, rise: 6 }, { kind: 'rib', x: 0.5, y: 0.81, w: 0.09, k: 0.36, rise: 6 }] }), { weighed: false, words: ['halvemaanpan', 'ornamentpan', 'restauratiepan'], notes: [['Het opgegeven aantal van ongeveer 12,5 per m² past niet bij de opgegeven maat van de pan en is niet overgenomen.', 'The stated number of about 12.5 per m² does not go with the stated size of the tile and was left out.']] });

const LEAF = kind('oegstgeester-pan', ['Oegstgeester pan', 'Oegstgeest leaf tile'], ['Sierpan in de vorm van een blad met een punt en nerven, in schubben gelegd.', 'Ornamental tile in the shape of a leaf with a point and veins, laid as scales.'], [
  tile('dijkstra', 'Oegstgeester pan', 275, 405, 275, 182, 35, undefined, { free: true, ours: true, kleur: 'keramiek-antraciet' }),
], leaf, { t: 13, weighed: false, words: ['bladpan', 'schubpan', 'ornamentpan', 'restauratiepan'], notes: [['De latafstand is afgeleid uit het opgegeven aantal van ongeveer 20 per m² en de breedte van de pan.', 'The batten spacing is derived from the stated number of about 20 per m² and the width of the tile.']] });

const RHOMB = kind('helderpan', ['Helderpan', 'Lozenge-shaped tile'], ['Pan in de vorm van een ruit die op zijn punt ligt, met sluitingen langs de twee bovenste zijden.', 'Tile in the shape of a lozenge that lies on its point, with locks along its two upper sides.'], [
  tile('dijkstra', 'Helderpan', 340, 430, 300, 175, 35, undefined, { free: true, ours: true }),
], rhomb, { weighed: false, words: ['ruitpan', 'ruitvormige dakpan', 'restauratiepan'], notes: [['De latafstand en de dekkende breedte passen bij het opgegeven aantal van ongeveer 19 per m².', 'The batten spacing and the cover go with the stated number of about 19 per m².']] });

// --- Half pipes: a lower one with its hollow up and an upper one over the joint ------------------------------------------
/** A tapered half pipe: `at` its middle, wide `w0` at the foot and `w1` at the head, over `angle` degrees. */
function pipe(id, { x, y = 0, z, w0, w1, l, angle, up, collar }) {
  const k = 2 * Math.sin((angle * Math.PI) / 360);
  const r = (w) => `(${w}) / ${k.toFixed(4)}`;
  // Its axis runs from z = 0; on its back it lies from the foot, else from the head.
  const [a, b] = up ? [w0, w1] : [w1, w0];
  // The collar at the foot of a monk gives its full width.
  const ringAt = collar ? [[`${r(b)}`, `${l} - 28`], [`${r(b)} + 5`, `${l} - 24`], [`${r(b)} + 5`, `${l} - 4`], [`${r(b)}`, l]] : [[`${r(b)}`, l]];
  return [
    pose(`${id}-stand`, { lean: up ? -90 : 90, swing: 90, dx: x, dy: up ? y : `${y} + ${l}`, dz: z }), pose(`${id}-as`, { swing: -angle / 2 }, `${id}-stand`),
    on(`${id}-as`, node(id, 'bend', { section: [[`${r(a)} - t`, 0], [`${r(a)}`, 0], ...ringAt, [`${r(b)} - t`, l]], angle, material: 'kleur' })),
  ].flat();
}
const DEEP = 0.7;
const MONK = kind('monnik-en-non-pan', ['Monnik-en-nonpan', 'Monk and nun tiles'], ['Twee halfronde pannen: de non ligt met de holte omhoog op de lat, de monnik dekt de naad tussen twee nonnen.', 'Two half-round tiles: the nun lies on the batten with its hollow up, the monk covers the joint between two nuns.'], [
  tile('creaton', 'Mönch und Nonne', 222, 450, 222, 365, 25, 4.7, { ...KOR, ours: true, monk: [140, 455] }),
  tile('erlus', 'Mönch und Nonne', 210, 410, 215, 340, 25, 4.6, { ours: true, monk: [110, 410] }),
], null, {
  noun: ['Gewicht van het paar', 'Weight of the pair'], words: ['monnik', 'non', 'Mönch und Nonne', 'kloosterpan', 'onder- en bovenpan'],
  parameters: [size('bm', 'b_m', 'Breedte monnik', 'Width of the monk'), size('lm', 'l_m', 'Lengte monnik', 'Length of the monk')], values: (m) => ({ bm: m.monk[0], lm: m.monk[1] }),
  nodes: [
    ...pipe('non', { x: 0, z: '0.866 * b / 1.732 + t', w0: '0.86 * b', w1: 'b', l: 'l', angle: 120, up: true }),
    ...pipe('monnik', { x: 'dekkend / 2', z: '0.289 * b + 2 * t - 0.42 * bm + 1', w0: 'bm - 10', w1: '0.84 * bm - 10', l: 'lm', angle: 170, collar: true }),
    node('neus', 'box', { x0: -18, x1: 18, y0: 'l - 24', y1: 'l - 11', z0: -16, z1: 4, material: 'kleur' }),
  ],
  notes: [['Breedte en lengte gelden voor de non; het aantal per m² geldt voor elk van beide pannen.', 'Width and length hold for the nun; the number per m² holds for each of both tiles.'], ['De breedte aan het smalle einde en de ronding zijn een eigen voorbeeld.', 'The width at the narrow end and the curve are an example of our own.']],
});
const canal = (from, name, l, wide, narrow, cover, lath, m, more = {}) => tile(from, name, wide, l, cover, lath, 15, m, { ours: true, narrow, ...more });
const CANAL = kind('canalpan', ['Canalpan (mediterrane holle pan)', 'Canal tile (Mediterranean half-round tile)'], ['Tapse halfronde pan zonder sluiting. Dezelfde pan dient als goot en als deksel over de naad.', 'Tapered half-round tile without a lock. The same tile serves as a trough and as a cover over the joint.'], [
  canal('canal', 'Canal 50 Poudenx', 500, 210, 150, [230, 260], [330, 360], 2.5),
  canal('canal', 'Canal Charentaise 40', 400, 180, 142, [200, 230], [230, 260], 1.6),
  canal('canal', 'Canal Gironde 50', 492, 180, 142, 215, [322, 352], 2.0),
  canal('canal', 'Canal Lyonnaise 40', 400, 220, 160, [240, 270], [230, 260], 2.1),
  canal('escandella', 'Curved T5', 500, 220, 163, 250, [350, 430], 2.55, { free: true }),
  canal('escandella', 'Curved TT5', 495, 210, 156, 240, [350, 430], 2.8, { free: true }),
  canal('escandella', 'Curved T45', 450, 220, 160, 250, [300, 380], 2.0, { free: true }),
  canal('escandella', 'Curved T4', 400, 182, 127, 210, [250, 330], 1.6, { free: true }),
  canal('escandella', 'Curved T40', 400, 160, 112, 185, [250, 330], 1.25, { free: true }),
], null, {
  words: ['tuile canal', 'teja curva', 'mediterrane pan', 'monnik en non'],
  parameters: [size('bs', 'b_s', 'Breedte aan het smalle einde', 'Width at the narrow end')], values: (m) => ({ bs: m.narrow }),
  nodes: [
    ...pipe('goot', { x: 0, z: `${DEEP} * b / 1.8794 + t`, w0: 'bs', w1: 'b', l: 'l', angle: 140, up: true }),
    ...pipe('deksel', { x: 'dekkend / 2', z: '0.35 * b + 2 * t - 0.532 * bs + 1', w0: 'b', w1: 'bs', l: 'l', angle: 140 }),
  ],
  notes: [['Getekend zijn een onderpan en een bovenpan; het gewicht geldt voor een pan en het aantal per m² voor elk van beide lagen.', 'One lower and one upper tile are drawn; the weight holds for one tile and the number per m² for each of both layers.'], ['De pannen worden met mortel, haken of een steunlat vastgezet en hebben hier geen neuzen.', 'The tiles are fixed with mortar, hooks or a bearing batten and have no nibs here.'], ['De ronding is een eigen voorbeeld.', 'The curve is an example of our own.']],
});

export const FAMILIES = withMakers(tidy([NORTH, MINI, HOLLOW, VH, OVH, HOHLFALZ, FLEMISH, ROMAN, SINGLE, DOUBLE, CROSS, FLAT, SOFT, LARGE, TWIN, PLAINTILE, BEAVER, TWOTAIL, LOCKTAIL, EXTRUDED, HEART, LOZENGE, MARSEILLE, FRISIAN, FLATFRIES, LUCAS, LEAF, RHOMB, MONK, CANAL]));
export const CODES = Object.fromEntries(FAMILIES.map((f) => [f.id, '47.12']));
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-tiles-clay.mjs')) writeFamilies(FAMILIES);
