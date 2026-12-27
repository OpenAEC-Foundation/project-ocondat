// Makes the special pieces and accessories of tiled roofs: verge, half and mansard tiles, ridge and
// hip tiles with their ends and hoods, tiles for a pipe, a hook or light, snow guards, walkways,
// ornaments and fixings. Sizes were read from the sheets of the makers; the shapes are our own.
//   node tools/library/import-tiles-parts.mjs
// A tile lies on a flat roof: x runs across, the foot is at y = 0 and y goes up the slope, and z = 0
// is the top of the battens. A ridge tile lies along x with its springing at z = 0.
import { box, flag, length, on, pose, size, slope, tidy, whole, wide } from './climate.mjs';
import { T, node, type, writeFamilies } from './import-library-parts.mjs';
import { make } from './import-loose-building.mjs';
import { COLOURS, roofTiles } from './import-roof-tiles.mjs';
import { rods } from './machines.mjs';
import { both, can, dressed, range } from './paints.mjs';
import { facing, loft, post, prism, ring, sideways, upright } from './shapes.mjs';
import { cutAt, looseTile, piecesOf } from './src/tiles.mjs';

const RAD = Math.PI / 180;
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1e4) / 1e4;
const READ = '2026-12-26';
export const ENGLISH = {};
/** A Dutch sentence of which the English one is kept for the list at the end. */
const say = (nl, en) => { ENGLISH[nl] = en; return nl; };

// --- Sources -----------------------------------------------------------------------------------
const WB = 'https://www.wienerberger.be/content/dam/wienerberger/belgium/marketing/documents-magazines/commercial/';
const PIECES = say('De hoofdmaten van de hulpstukken en hun artikelnummers', 'The main sizes of the special pieces and their article numbers');
const source = (name, url, use) => ({ name, url, consulted: READ, use });
const SRC = {
  wb: source('Wienerberger, technische informatie van de Koramic dakpannen', 'https://www.wienerberger.nl/producten/dak/dakpannen.html', PIECES),
  vario: source('Wienerberger, brochure Stormpan Vario 18', `${WB}Stormpan-Vario-18_NL.pdf`, PIECES),
  p993: source('Wienerberger, brochure Stormpan 993', `${WB}Stormpan-993_NL.pdf`, PIECES),
  alegra: source('Wienerberger, brochure Alegra 10', `${WB}Alegra%2010%20SE_NL.pdf`, PIECES),
  jura: source('Wienerberger, brochure Jura Nova', `${WB}Jura%20Nova_NL.pdf`, PIECES),
  stormpan: source('Wienerberger, brochure Stormpan 44', `${WB}Stormpan%2044_NL.pdf`, PIECES),
  mega: source('Wienerberger, brochure Mega', `${WB}Mega_NL.pdf`, PIECES),
  romane: source('Wienerberger, brochure Romane 1.2', `${WB}Romane_NL.pdf`, PIECES),
  standard: source('Wienerberger, brochure Standard', `${WB}Standard_NL.pdf`, PIECES),
  datura: source('Wienerberger, brochure Datura', `${WB}Datura_NL.pdf`, PIECES),
  tegelpan: source('Wienerberger, brochure Tegelpan 301', `${WB}Tegelpan%20301_NL.pdf`, PIECES),
  extra: source('Wienerberger, brochure technische hulpstukken', `${WB}Technische%20hulpstukken_NL.pdf`, say('De maten van ondervorsten, vogelschermen, panhaken en ruiters', 'The sizes of ridge rolls, bird combs, tile clips and ridge batten holders')),
  bmi: source('BMI Monier, technische documentatie Sneldek', 'https://andrecelis.be/andrecelis_nl/amfile/file/download/file/291/product/252429', PIECES),
  nelskamp: source('Nelskamp, overzicht van vormpannen en toebehoren', 'https://www.leinweber-baucentrum.de/upload/rm/20/16/2016270-zubehoer-1.pdf', PIECES),
  own: { name: 'OpenAEC', consulted: READ, use: say('Eigen maten als voorbeeld', 'Our own sizes as an example') },
};
const SHAPE = say('De vorm, de sluitingen en de ribben zijn vereenvoudigd en zelf getekend naar de hoofdmaten.', 'The shape, the locks and the ribs are simplified and drawn by us after the main sizes.');
const BRANDS = say('Maten zijn nominaal; merknamen zijn een voorbeeld en geen aanbeveling.', 'Sizes are nominal; brand names are an example and no recommendation.');
const REST = say('Maten die niet op het blad van de fabrikant staan, zijn een eigen voorbeeld.', 'Sizes that the sheet of the maker does not give are our own example.');
const OWN = say('De maten zijn een eigen voorbeeld; de vorm staat voor geen bestaand product.', 'The sizes are our own example; the shape stands for no product.');
const NOTE = `${SHAPE} ${BRANDS} ${REST}`;

// --- The tiles the pieces belong to ------------------------------------------------------------
const KOR = 'Wienerberger';
const known = Object.fromEntries(roofTiles().map((m) => [m.id, { ...m, maker: KOR, words: ['Koramic'] }]));
const other = (id, name, maker, form, [width, len, cover, height, thickness], lath, pitch, verge, words = [], more = {}) => ({ id, name, maker, pitch, words, tile: { form, width, length: len, cover, covers: [cover, cover], lath, height, thickness, ridge: 40, eaves: 300, verge, ridgeTile: { width: 225, step: 322 } }, ...more });
const M = {
  tdn18: known['tuile-du-nord-18'], tdn44: known['tuile-du-nord-44'], tdn993: known['tuile-du-nord-993'], opalys: known['tuile-du-nord-opalys'], holle: known['oude-holle-451'],
  vauban: known.vauban, leipan: known['leipan-301'], datura: known.datura, jura: known['jura-nova'], alegra: known['alegra-10'], standard: known['standard-mulden'],
  mega: other('mega', 'Mega', KOR, 'troughs', [303, 467, 261, 31, 13], [335, 393], 25, [175, 176], ['Koramic']),
  romane: other('romane-1-2', 'Romane 1.2', KOR, 'roll', [297, 463, 237, 66, 12], [347, 372], 25, [200, 230], ['Koramic', 'Romaanse pan']),
  sneldek: other('sneldek', 'Sneldek', 'BMI Monier', 'double', [332, 420, 300, 48, 12], [295, 345], 17.5, [300, 298], ['Monier', 'betonpan', 'betondakpan'], { colour: 'beton' }),
  nelskamp: other('nelskamp-255x439', 'Nelskamp 255 x 439', 'Nelskamp', 'troughs', [255, 439, 215, 40, 12], [356, 380], 25, [217, 180], ['Falzziegel']),
};
for (const [k, words] of Object.entries({ tdn18: ['Stormpan Vario 18'], tdn44: ['Stormpan 44'], tdn993: ['Stormpan 993'], holle: ['Oude Pottelbergse Pan 451'], leipan: ['Tegelpan 301'], standard: ['Standard'] })) M[k].words = [...M[k].words, ...words];
const FLAT = new Set(['flat', 'troughs']);
const CHOICES = [...COLOURS, 'beton'];
const KLEUR = { name: 'kleur', kind: 'choice', unit: '1', role: 'type', choices: CHOICES, names: T('Kleur', 'Colour') };
const deg = (name, symbol, nl, en) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'fixed', names: T(nl, en) });
const [PL, PB, PH, PT] = [size('l', 'l', 'Lengte pan', 'Tile length'), size('b', 'b', 'Breedte pan', 'Tile width'), size('h', 'h', 'Hoogte pan', 'Tile height'), size('t', 't', 'Dikte van de scherf', 'Thickness of the clay')];
const PAN = [PL, PB, PH, PT, size('lmin', 'a_min', 'Kleinste latafstand', 'Smallest batten spacing'), size('lmax', 'a_max', 'Grootste latafstand', 'Largest batten spacing'), size('lat', 'a', 'Latafstand', 'Batten spacing'), size('dekkend', 'b_d', 'Dekkende breedte', 'Cover'), deg('dakhelling', 'alpha', 'Kleinste dakhelling', 'Smallest roof pitch'), KLEUR];
const lathOf = ({ tile }) => Math.round((tile.lath[0] + tile.lath[1]) / 2);
const valuesOf = (m, more = {}) => ({ l: m.tile.length, b: m.tile.width, h: m.tile.height, t: m.tile.thickness, lmin: m.tile.lath[0], lmax: m.tile.lath[1], lat: lathOf(m), dekkend: m.tile.cover, dakhelling: m.pitch, kleur: m.colour ?? COLOURS[0], ...more });
/** The type of a piece that belongs to a tile. */
const piece = ([nl, en], m, { word, article, values = {}, shape, aliases = [], id = '' }) => ({
  ...type(`${nl} ${m.name}${word ? `, ${word[0]}` : ''}`, `${en} ${m.name}${word ? `, ${word[1]}` : ''}`, valuesOf(m, values), [m.name, m.maker, ...m.words, ...aliases, ...(article ? [article] : [])], `${m.id}${id && `-${id}`}`),
  shape: { tile: m.tile, ...shape, ...(m.colour === 'beton' && !shape?.parts ? { piece: { headLock: false, ...shape?.piece } } : {}) }, ...(article ? { product: { manufacturer: m.maker, article } } : {}),
});

// --- Drawing -----------------------------------------------------------------------------------
const CLAY = 'KLEUR';
/** The parts whose material is the colour that the type chooses. */
const fired = (nodes) => nodes.map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' && i.text === CLAY ? { name: 'material', expression: 'kleur' } : i)) }));
const ROOF = (ifc = 'IfcCovering', material = 'keramiek', lod = 350) => ['27-daken', 'roofs', '47.10', ifc, material, lod];
const comp = (kind, id, name, text, parameters, parts, types, { note = NOTE, sources = [SRC.wb], colours = {}, ...rest } = {}) => {
  const made = dressed(parts);
  return make(id, kind, name, text, parameters, fired(made.nodes), types, note, '', { sources, colours: { ...made.colours, ...colours }, ...rest });
};
const PARTS = (id = 'pan') => node(id, 'typeParts', { material: 'kleur' });
/** A verge tile pressed like the tile it belongs to: its width and the depth of its side are sizes of the component. */
const VERGE = node('pan', 'roofTile', { lath: 'lat', wide: 'bt', foot: 'zv', head: 'zk', material: 'kleur' });
const TILE = node('pan', 'roofTile', { lath: 'lat', material: 'kleur' });

const min = (loop) => Math.min(...loop.map((p) => p[0]));
const max = (loop) => Math.max(...loop.map((p) => p[0]));
/** An outline over x and z drawn out up the slope from y0 to y1, or along a direction that leans. */
const up = (id, loop, y0, y1, lean = 0, at) => ({ id, from: r2(y0), length: r2(y1 - y0), loops: [loop.map(([x, z]) => [r2(-x), r2(z)]).reverse()], aim: [lean, 90], ...(at ? { move: at.map(r2) } : {}) });
/** An outline over y and z drawn out across. */
const side = (id, loop, x0, x1) => ({ id, from: r2(x0), length: r2(x1 - x0), loops: [loop.map((p) => p.map(r2))] });
const mirrored = (loop, xc) => loop.map(([x, z]) => [2 * xc - x, z]).reverse();
const moved = (loop, dx) => loop.map(([x, z]) => [x + dx, z]);
/** The loose tile as parts of a type, each with its outline over x and z. */
const loose = (tile, lath, more) => looseTile(tile, lath, more).map((s) => ({ name: s.id, loop: s.outline.map(([x, z]) => [-x, z]).reverse(), y0: s.x0, y1: s.x0 + s.length }));
const drawn = (list) => list.map(({ name, loop, y0, y1 }) => up(name, loop, y0, y1));

/**
 * The section of a tile in loops that run over its whole length, that lie over the next tile and
 * that lie below the previous one. `cut` leaves out a strip, for a narrower tile; `kind` is a tile
 * with a roll on both sides (dubbel) or a verge tile (links, rechts), `wide` its whole width.
 */
function profile(tile, { kind, cut, wide: W, drop = 60 } = {}) {
  const lath = tile.lath[1];
  const parts = loose(tile, lath, kind === 'rechts' ? { side: kind, drop } : kind === 'links' && FLAT.has(tile.form) ? { side: kind, drop } : {});
  const of = (...names) => parts.filter((p) => names.includes(p.name)).map((p) => p.loop);
  if (kind === 'dubbel' || (kind === 'links' && !FLAT.has(tile.form))) {
    const xc = tile.width - W / 2;
    const half = cutAt(piecesOf(tile).body, xc, Infinity);
    const lid = piecesOf(tile).cover;
    const flange = kind === 'links' ? loose(tile, lath, { side: 'rechts', drop }).find((p) => p.name === 'wel').loop : lid;
    return { all: [half, mirrored(half, xc), ...(kind === 'links' ? [mirrored(flange, xc)] : [])], foot: [lid, ...(kind === 'links' ? [] : [mirrored(lid, xc)])], head: [], lost: -Infinity };
  }
  const squeezed = (loops) => (cut ? loops.flatMap((loop) => { const [a, b] = cut; return [min(loop) < a - 0.01 ? cutAt(loop, -1e4, a) : null, max(loop) > b + 0.01 ? moved(cutAt(loop, b, 1e4), a - b) : null].filter((l) => l?.length > 2); }) : loops);
  const round = kind === 'rechts' && !FLAT.has(tile.form);
  return { all: squeezed([...of('pan', 'rand', 'zijkant'), ...(round ? of('wel') : [])]), foot: squeezed(round ? [] : of('wel')), head: squeezed(of('sluiting')) };
}
/** A flat tile with such a section, with its nibs and the ribs at its head and foot. */
function straight(tile, options = {}) {
  const { kind, cut, wide: W } = options;
  const section = profile(tile, options);
  const [L, lath] = [tile.length, lathOf({ tile })];
  const shift = kind === 'dubbel' || (kind === 'links' && !FLAT.has(tile.form)) ? tile.width - W / 2 : 0;
  const [low, high] = [Math.min(...section.all.map(min)), Math.max(...section.all.map(max))];
  const extra = loose(tile, lath).filter((p) => /^(neus|rib)/.test(p.name)).map((p) => (cut && min(p.loop) > cut[1] - 40 ? { ...p, loop: moved(p.loop, cut[0] - cut[1]) } : p))
    .filter((p) => (cut ? !(max(p.loop) > cut[0] - 4 && min(p.loop) < cut[0] + 4) : true) && min(p.loop) > Math.max(low, shift ? -1e4 : low) + 3 && max(p.loop) < high - 3);
  const nibs = extra.some((p) => p.name.startsWith('neus')) ? extra : [...extra, { name: 'neus-1', loop: (([a, b]) => [[a - 18, -16], [a + 18, -16], [a + 18, 3], [a - 18, 3]])([(low + high) / 2]), y0: L - 24, y1: L - 10 }];
  return [
    ...section.all.map((l, i) => up(`pan-${i + 1}`, l, 0, L)), ...section.foot.map((l, i) => up(`wel-${i + 1}`, l, 0, lath)), ...section.head.map((l, i) => up(`sluiting-${i + 1}`, l, L - lath, L)), ...drawn(nibs),
  ];
}
/**
 * A tile that is bent across the slope, convex on top. `path` starts at the foot: a length, or a
 * bend as [angle, radius]. It lies flat where the angle is 0, so `start` is the lean of the foot.
 */
function bent(section, path, { start = 0, height, lock = 0, lid = Infinity, flange }) {
  const out = [];
  const line = [[0, 0]];
  let [y, z, lean, done] = [0, 0, start, 0];
  const total = path.reduce((s, p) => s + (Array.isArray(p) ? 0 : p), 0);
  const add = (from, to, k, lockFrom = total - done <= lock ? from : to) => {
    const loops = [...section.all.map((l) => ['pan', l, from]), ...(done < lid ? section.foot.map((l) => ['wel', l, from]) : []), ...(lockFrom < to - 1 ? section.head.map((l) => ['sluiting', l, lockFrom]) : [])];
    loops.forEach(([n, l, y0], i) => out.push(up(`${n}-${k}-${i + 1}`, l, y0, to, lean, [0, y, z])));
  };
  const walk = (d) => { y += d * Math.cos(lean * RAD); z += d * Math.sin(lean * RAD); line.push([y, z]); };
  path.forEach((p, k) => {
    if (!Array.isArray(p)) {
      // The lock begins part of the way.
      add(0, p, `${k + 1}`, Math.max(0, Math.min(p, total - done - lock))); walk(p); done += p;
      return;
    }
    const [turn, radius] = p;
    const n = Math.max(3, Math.ceil(turn / 9));
    const step = turn / n;
    for (let i = 0; i < n; i += 1) {
      lean -= step / 2;
      const chord = 2 * radius * Math.sin((step * RAD) / 2);
      const outer = 2 * (radius + height) * Math.tan((step * RAD) / 2) + 0.4;
      add((chord - outer) / 2, (chord + outer) / 2, `${k + 1}-${i + 1}`);
      walk(chord);
      lean -= step / 2;
    }
  });
  if (!flange) return out;
  // The side of a verge tile is one flat plate that follows the bend.
  const [x0, x1, deep] = flange;
  const below = ([a, b], to) => [a + deep * Math.sin(to * RAD), b - deep * Math.cos(to * RAD)];
  const [end] = [line.at(-1)];
  const [first, last] = [below(line[0], start), below(end, lean)];
  const way = [[Math.cos(start * RAD), Math.sin(start * RAD)], [Math.cos(lean * RAD), Math.sin(lean * RAD)]];
  // Where the lower edges of both legs meet, measured along the first and back along the last.
  const det = way[0][0] * way[1][1] - way[0][1] * way[1][0];
  const [dy, dz] = [last[0] - first[0], last[1] - first[1]];
  const [u, v] = [(dy * way[1][1] - dz * way[1][0]) / det, (dy * way[0][1] - dz * way[0][0]) / det];
  const corner = [first[0] + u * way[0][0], first[1] + u * way[0][1]];
  const loop = v < -1 ? [...line, last, corner, first] : null;
  const plate = (outline) => ({ ...side('zijkant', outline.filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.5).reverse(), x0, x1), move: [0, 0, 0] });
  if (loop) return [...out, plate(loop)];
  // A last leg that is shorter than the side is deep: the plate stops at its end.
  const foot = (([a, b]) => { const k = (a - first[0]) * way[0][0] + (b - first[1]) * way[0][1]; return [first[0] + k * way[0][0], first[1] + k * way[0][1]]; })(end);
  const above = (end[0] - foot[0]) * -way[0][1] + (end[1] - foot[1]) * way[0][0];
  return [...out, plate(above > 1 ? [...line, foot, first] : [...line.filter((q) => (q[0] - first[0]) * -way[0][1] + (q[1] - first[1]) * way[0][0] > 1), foot, first])];
}
/** Where the side of a verge tile stands: its two faces and its depth. */
const flangeOf = (m, v, s, deep = 60) => { if (v !== 'links' && v !== 'rechts') return undefined; const xs = s.all.flat().map((p) => p[0]); const t = m.tile.thickness; const [a, b] = [Math.min(...xs), Math.max(...xs)]; return v === 'links' ? [a, a + t, deep] : [b - t, b, deep]; };
const vergeWords = { links: ['links', 'left'], rechts: ['rechts', 'right'] };

const TILES = [
  comp(ROOF(), 'gevelpan-taps', ['Gevelpan met tapse zijkant', 'Verge tile with tapered side'], ['Gevelpan of kantpan waarvan de zijkant naar de voet toe dieper wordt, zodat hij over de pan eronder valt. Links en rechts zijn gezien vanaf de goot.', 'Verge tile whose side gets deeper towards its foot, so that it falls over the tile below. Left and right are seen from the eaves.'],
    [...PAN, size('zv', 'z_v', 'Zijkant onder de panlatten aan de voet', 'Side below the battens at the foot'), size('zk', 'z_k', 'Zijkant onder de panlatten aan de kop', 'Side below the battens at the head'), size('bt', 'b_t', 'Breedte gevelpan', 'Width of the verge tile')], [VERGE],
    [['tdn18', 258, 255, 65, 7080], ['tdn44', 232, 225, 70, 7080], ['holle', 285, 245, 65, 7080], ['alegra', 313, 273, 70, 7080], ['jura', 313, 313, 70, 7080], ['vauban', 199, 234, 85, 7080], ['datura', 210, 253, 80, 7080], ['mega', 175, 176, 67, 7080], ['standard', 248, 250, 65, 7080], ['nelskamp', 238, 242, 85, 0], ['sneldek', 330, 332, 116, 0]].flatMap(([k, left, right, foot, art]) => Object.entries(vergeWords).map(([kind, word], i) => {
      const bt = i ? right : left;
      const head = Math.round(foot * 0.7);
      return piece(['Gevelpan', 'Verge tile'], M[k], { word, id: kind, article: art ? String(art + 10 * i) : undefined, values: { zv: foot, zk: head, bt }, aliases: ['kantpan', 'randpan', kind === 'links' ? 'linker gevelpan' : 'rechter gevelpan'], shape: { piece: { verge: { kind } } } });
    })), { sources: [SRC.wb, SRC.stormpan, SRC.datura, SRC.mega, SRC.standard, SRC.alegra, SRC.jura, SRC.nelskamp, SRC.bmi], preview: 'tuile-du-nord-18-links' }),

  comp(ROOF(), 'halve-pan', ['Halve pan', 'Half tile'], ['Dakpan van een halve breedte, om een dakvlak op maat te krijgen of voor een dak in verband.', 'Tile of half the width, to make a slope fit or for a roof laid in bond.'], PAN, [TILE],
    [['sneldek', 182, 150, 0], ['mega', 177, 132, 8010], ['standard', 138, 107, 8010], ['datura', 146, 106, 8010], ['nelskamp', 146, 107, 0], ['opalys', 239, 202, 8010], ['jura', 175, 132, 0], ['vauban', 118, 84, 0]].map(([k, b, dekkend, art]) => {
      const { tile } = M[k];
      const s = tile.cover - dekkend;
      return piece(['Halve pan', 'Half tile'], M[k], { article: art ? String(art) : undefined, values: { b, dekkend }, aliases: ['1/2 pan', `${b}x${tile.length}`], shape: { piece: { nibs: 1, cut: [tile.cover - s, tile.cover] } } });
    }), { sources: [SRC.wb, SRC.mega, SRC.standard, SRC.datura, SRC.nelskamp, SRC.bmi], preview: 'sneldek' }),

  comp(ROOF(), 'driekwart-pan', ['Driekwart pan', 'Three-quarter tile'], ['Smallere dakpan waarmee de breedte van een dakvlak wordt uitgevuld.', 'Narrower tile that makes up the width of a slope.'], PAN, [TILE],
    [['tdn18', 198, 170, 8030], ['tdn44', 174, 148, 8030], ['tdn993', 233, 186, 8030], ['alegra', 240, 188, 8030], ['jura', 237, 197, 8030]].map(([k, b, dekkend, art]) => {
      const { tile } = M[k];
      const s = tile.cover - dekkend;
      const at = tile.form === 'troughs' ? [0.22 * tile.cover, 0.22 * tile.cover + s] : [0.36 * tile.cover, 0.36 * tile.cover + s];
      return piece(['Driekwart pan', 'Three-quarter tile'], M[k], { article: String(art), values: { b, dekkend }, aliases: ['3/4 pan', `${b}x${tile.length}`], shape: { piece: { nibs: 1, cut: at.map(Math.round), ...(tile.form === 'roll' ? { shape: { dish: 0 } } : {}) } } });
    }), { sources: [SRC.vario, SRC.stormpan, SRC.p993, SRC.alegra, SRC.jura] }),

  comp(ROOF(), 'anderhalve-pan', ['Anderhalve pan', 'Tile-and-a-half'], ['Vlakke dakpan van anderhalve breedte, voor de rand van een dak in verband.', 'Flat tile of one and a half times the width, for the edge of a roof laid in bond.'], PAN, [TILE],
    [['vauban', 295, 252, '8080', 1], ['leipan', 255, 255, '8020', 0], ['datura', 356, 316, undefined, 1]].map(([k, b, dekkend, article]) => {
      const tile = { ...M[k].tile, width: b, cover: dekkend };
      return piece(['Anderhalve pan', 'Tile-and-a-half'], M[k], { article, values: { b, dekkend }, aliases: ['1,5 pan', 'anderhalf', `${b}x${tile.length}`], shape: { tile } });
    }), { sources: [SRC.wb, SRC.tegelpan], preview: 'vauban' }),

  comp(ROOF(), 'dubbele-welpan', ['Dubbele welpan', 'Double-roll tile'], ['Dakpan met een wel aan beide kanten, voor de linker rand van een dakvlak zonder gevelpannen of langs een verholen goot.', 'Tile with a roll on both sides, for the left edge of a slope without verge tiles or beside a secret gutter.'], PAN, [TILE],
    [['tdn44', 237, '8050'], ['tdn18', 258], ['holle', 276, '8050'], ['opalys', 477, '8050'], ['sneldek', 332], ['nelskamp', 253], ['romane', 330]].map(([k, b, article]) => piece(['Dubbele welpan', 'Double-roll tile'], M[k], { article, values: { b }, aliases: ['pan met dubbele wel', 'linker eindpan', `${b}x${M[k].tile.length}`], shape: { piece: { verge: { kind: 'dubbel', wide: b } } } })), { sources: [SRC.wb, SRC.stormpan, SRC.bmi, SRC.nelskamp], preview: 'sneldek' }),

  comp(ROOF(), 'eindpan', ['Eindpan', 'End tile'], ['Dakpan voor het einde van een rij: links zonder zijsluiting en rechts zonder wel, met een rechte rand langs een muur of een goot.', 'Tile for the end of a row: on the left without a side lock and on the right without a roll, with a straight edge beside a wall or a gutter.'], PAN, [PARTS()],
    [['vauban', 168, '8045'], ['datura', 211, '8045'], ['sneldek', 300], ['holle', 194], ['tdn18', 225], ['mega', 261]].flatMap(([k, b, article]) => Object.entries(vergeWords).map(([kind, word], i) => {
      const { tile } = M[k];
      const over = tile.width - tile.cover;
      const parts = loose(tile, lathOf(M[k])).filter((p) => p.name !== (i ? 'wel' : 'sluiting') && !/^(kopribbe|voetlip)/.test(p.name));
      const edge = i ? [up('opstand', [[tile.cover - 10, 0], [tile.cover, 0], [tile.cover, tile.height + 4], [tile.cover - 10, tile.height + 4]], 0, tile.length)] : [up('opstand', [[over, 0], [over + 10, 0], [over + 10, tile.height + 4], [over, tile.height + 4]], 0, tile.length)];
      return piece(['Eindpan', 'End tile'], M[k], { word, id: kind, article: i ? undefined : article, values: { b }, aliases: [`eindpan ${kind}`, i ? 'pan zonder wel' : 'pan zonder zijsluiting'], shape: { parts: [...drawn(parts), ...edge] } });
    })), { sources: [SRC.wb, SRC.datura, SRC.bmi], preview: 'sneldek-links' }),
];

// --- Bent tiles --------------------------------------------------------------------------------
const VARIANT = { gewoon: ['', '', {}], links: ['links', 'left', { kind: 'links' }], rechts: ['rechts', 'right', { kind: 'rechts' }], half: ['halve', 'half', {}], driekwart: ['driekwart', 'three-quarter', {}], dubbel: ['dubbele wel', 'double roll', { kind: 'dubbel' }] };
/** The section of a variant of a bent tile, with its width and its cover. */
function varied(m, v, b, dekkend) {
  const { tile } = m;
  const s = tile.cover - (dekkend ?? tile.cover);
  const options = { ...VARIANT[v][2], wide: b, drop: 3, ...(v === 'half' ? { cut: [tile.cover - s, tile.cover] } : v === 'driekwart' ? { cut: [0.36 * tile.cover, 0.36 * tile.cover + s] } : {}) };
  return profile(tile, options);
}
/** The nibs behind the batten at the head of a tile that ends at y. */
const nibs = (section, y) => { const [a, b] = [Math.min(...section.all.map(min)), Math.max(...section.all.map(max))]; return [0.3, 0.7].map((k, i) => { const x = a + (b - a) * k; return up(`neus-${i + 1}`, [[x - 16, -16], [x + 16, -16], [x + 16, 3], [x - 16, 3]], y - 24, y - 10); }); };
const wordOf = (v, more = []) => { const [nl, en] = VARIANT[v]; const all = [nl, more[0]].filter(Boolean).join(', '); return all ? [all, [en, more[1]].filter(Boolean).join(', ')] : undefined; };
const KNIK = [['tdn18', 'gewoon', 255, 225, 225, 100, 135, 70, 8200], ['tdn18', 'links', 258, 225, 225, 100, 135, 70, 7280], ['tdn18', 'rechts', 255, 225, 225, 100, 135, 70, 7290], ['tdn18', 'driekwart', 198, 170, 225, 100, 135, 70, 8230],
  ['tdn44', 'gewoon', 221, 195, 200, 95, 135, 70, 8200], ['tdn44', 'links', 232, 195, 200, 95, 135, 70, 7280], ['tdn44', 'rechts', 225, 195, 200, 95, 135, 70, 7290], ['tdn44', 'driekwart', 174, 148, 200, 95, 135, 70, 8230], ['tdn44', 'dubbel', 237, 195, 200, 95, 135, 70, 8250],
  ['holle', 'gewoon', 246, 194, 217, 116, 140, 12, 8200], ['vauban', 'gewoon', 202, 168, 229, 122, 140, 12, 8200], ['datura', 'gewoon', 251, 211, 270, 145, 115, 25, 8200], ['datura', 'links', 210, 211, 270, 145, 115, 25, 7280], ['datura', 'rechts', 253, 211, 270, 145, 115, 25, 7290], ['leipan', 'gewoon', 170, 170, 123, 64, 120, 14, 8200],
  ['sneldek', 'gewoon', 332, 300, 245, 135, 140, 12, 0], ['sneldek', 'links', 330, 300, 245, 135, 140, 12, 0], ['sneldek', 'rechts', 332, 300, 245, 135, 140, 12, 0], ['sneldek', 'half', 182, 150, 245, 135, 140, 12, 0]];
const HAAK = [['tdn44', 'gewoon', 221, 195, 300, 50, 70, 40, 8500], ['tdn44', 'driekwart', 174, 148, 300, 50, 70, 40, 8530], ['tdn44', 'dubbel', 237, 195, 300, 50, 70, 40, 8550], ['tdn44', 'links', 232, 195, 300, 50, 70, 40, 7580], ['tdn44', 'rechts', 225, 195, 300, 50, 70, 40, 7590],
  ['datura', 'gewoon', 251, 211, 360, 120, 70, 10, 8500], ['datura', 'links', 210, 211, 360, 120, 70, 10, 7580], ['datura', 'rechts', 253, 211, 360, 120, 70, 10, 7590], ['leipan', 'gewoon', 170, 170, 185, 110, 70, 10, 8510], ['leipan', 'gewoon', 170, 170, 190, 105, 90, 10, 8520],
  ['sneldek', 'gewoon', 332, 300, 400, 95, 90, 8, 0], ['sneldek', 'links', 330, 300, 400, 95, 90, 8, 0], ['sneldek', 'rechts', 332, 300, 400, 95, 90, 8, 0], ['sneldek', 'half', 182, 150, 400, 95, 90, 8, 0], ['nelskamp', 'gewoon', 255, 215, 400, 95, 90, 10, 0], ['nelskamp', 'half', 146, 107, 400, 95, 90, 10, 0], ['nelskamp', 'links', 238, 215, 400, 95, 90, 10, 0], ['nelskamp', 'rechts', 242, 180, 400, 95, 90, 10, 0]];
const SEEN = { gewoon: 'gewoon', links: 'links', rechts: 'rechts', half: 'half', driekwart: 'driekwart', dubbel: 'dubbel' };
const BENT = [
  comp(ROOF(), 'knikpan', ['Knikpan', 'Mansard tile'], ['Geknikte dakpan voor de overgang van een flauw naar een steil dakvlak, zoals bij een mansardekap.', 'Bent tile for the change from a shallow to a steep slope, as on a mansard roof.'],
    [...PAN, size('lb', 'l_b', 'Lengte boven de knik', 'Length above the bend'), size('lo', 'l_o', 'Lengte onder de knik', 'Length below the bend'), deg('hoek', 'beta', 'Hoek tussen de dakvlakken', 'Angle between the slopes')], [PARTS()],
    KNIK.map(([k, v, b, dekkend, lb, lo, hoek, R, art]) => {
      const m = M[k];
      const s = varied(m, v, b, dekkend);
      const turn = 180 - hoek;
      const half = R * Math.tan((turn / 2) * RAD);
      const parts = bent(s, [Math.max(10, lo - half), [turn, R], lb - half], { start: turn, height: m.tile.height, lock: lb + lo - 90, flange: flangeOf(m, v, s) });
      const end = parts.filter((p) => p.id.startsWith('pan-3')).at(-1);
      const y = end.move[1] + end.length;
      // The straight part above the bend lies flat on the battens.
      const lift = -end.move[2];
      const laid = parts.map((p) => ({ ...p, move: [p.move[0], p.move[1], r2(p.move[2] + lift)] }));
      return piece(['Knikpan', 'Mansard tile'], m, { word: wordOf(v), id: v === 'gewoon' ? '' : SEEN[v], article: art ? String(art) : undefined, values: { b, dekkend, lb, lo, hoek, l: lb + lo }, aliases: ['mansardepan', `knikpan ${hoek} graden`, ...(v === 'links' || v === 'rechts' ? ['gevelknikpan'] : [])], shape: { parts: [...laid, ...nibs(s, y)] } });
    }), { sources: [SRC.wb, SRC.stormpan, SRC.datura, SRC.tegelpan, SRC.bmi], preview: 'tuile-du-nord-18' }),

  comp(ROOF(), 'chaperonpan', ['Chaperonpan', 'Mono-ridge tile'], ['Bovenste dakpan van een lessenaarsdak, met een omgezette rand die voor de achterkant van het dak hangt.', 'Top tile of a mono-pitch roof, with an edge that turns down over the back of the roof.'],
    [...PAN, size('lb', 'l_b', 'Lengte op het dakvlak', 'Length on the slope'), size('lo', 'l_o', 'Omgezette rand', 'Turned-down edge'), deg('hoek', 'beta', 'Hoek van de rand', 'Angle of the edge')], [PARTS()],
    HAAK.map(([k, v, b, dekkend, lb, lo, hoek, R, art]) => {
      const m = M[k];
      const s = varied(m, v, b, dekkend);
      const turn = 180 - hoek;
      const half = R * Math.tan((turn / 2) * RAD);
      return piece(['Chaperonpan', 'Mono-ridge tile'], m, { word: wordOf(v, k === 'leipan' ? [`${hoek}°`, `${hoek}°`] : []), id: [v === 'gewoon' ? '' : SEEN[v], k === 'leipan' ? hoek : ''].filter(Boolean).join('-'), article: art ? String(art) : undefined, values: { b, dekkend, lb, lo, hoek, l: lb }, aliases: ['haakvorst', 'lessenaarspan', `chaperonpan ${hoek} graden`, ...(v === 'links' || v === 'rechts' ? ['chaperongevelpan'] : [])], shape: { parts: bent(s, [lb - Math.min(half, lb - 60), [turn, R], Math.max(12, lo - half)], { height: m.tile.height, lock: lb + lo - 90, lid: m.tile.lath[0] - 40, flange: flangeOf(m, v, s) }) } });
    }), { sources: [SRC.wb, SRC.stormpan, SRC.datura, SRC.tegelpan, SRC.bmi, SRC.nelskamp], preview: 'sneldek' }),
];

// --- Pieces for the eaves and the ridge, and loose verge plates --------------------------------
/** A strip that closes the waves of a tile: its lower side at `low`, its upper side the tile itself. */
const closing = (tile, low) => { const { body } = piecesOf(tile); const xs = body.map((p) => p[0]); const top = body.slice(body.findIndex((p) => p[0] === Math.max(...xs)) + 1); return [[top.at(-1)[0], low], [top[0][0], low], ...top]; };
const ENDS = [
  comp(ROOF(), 'onderpan', ['Onderpan', 'Eaves tile'], ['Dakpan voor de onderste rij, met een voorkant die de golven bij de goot sluit.', 'Tile for the bottom row, with a front that closes the waves at the gutter.'], [...PAN, size('v', 'v', 'Hoogte voorkant onder de latten', 'Front below the battens')], [PARTS()],
    ['holle', 'tdn18', 'romane', 'sneldek', 'opalys', 'vauban'].map((k) => { const { tile } = M[k]; return piece(['Onderpan', 'Eaves tile'], M[k], { values: { v: 45 }, aliases: ['voetpan', 'aansluitpan', 'gootpan'], shape: { parts: [...straight(tile), up('voorkant', closing(tile, -45), 0, 14)] } }); }), { note: `${SHAPE} ${BRANDS} ${say('De voorkant en zijn hoogte zijn een eigen voorbeeld.', 'The front and its height are our own example.')}`, preview: 'romane-1-2' }),
  comp(ROOF(), 'bovenpan', ['Bovenpan', 'Top tile'], ['Dakpan voor de rij onder de vorst, met een opstaande rand aan de kop, of een korte pan die een laatste halve rij vult.', 'Tile for the row below the ridge, with an upstand at its head, or a short tile that fills a last half row.'], PAN, [PARTS()],
    [['romane', 463, 1, '8100'], ['leipan', 185, 0, '8110'], ['sneldek', 420, 1], ['holle', 348, 1], ['tdn18', 322, 1], ['tdn18', 200, 0], ['sneldek', 260, 0]].map(([k, l, rim, article]) => {
      const tile = { ...M[k].tile, length: l, lath: l < M[k].tile.length ? [l - 75, l - 75] : M[k].tile.lath };
      const over = tile.width - tile.cover;
      return piece(['Bovenpan', 'Top tile'], M[k], { word: rim ? undefined : [`kort ${l}`, `short ${l}`], id: rim ? '' : `kort-${l}`, article, values: { l, lat: Math.round((tile.lath[0] + tile.lath[1]) / 2), lmin: tile.lath[0], lmax: tile.lath[1] }, aliases: ['ondervorstpan', 'korte pan', 'nokpan'], shape: { parts: [...straight(tile), ...(rim ? [up('kopschot', [...closing(tile, 0).slice(0, 2), [tile.cover, tile.height + 10], [over, tile.height + 10]], l - 12, l)] : [])] } });
    }), { sources: [SRC.romane, SRC.tegelpan, SRC.bmi], preview: 'romane-1-2' }),
  comp(ROOF(), 'gevelplaat-dakpan', ['Gevelplaat voor dakpannen', 'Verge plate for tiles'], ['Losse keramische plaat langs de gevelrand, met een lip die onder of over de laatste pan valt.', 'Loose clay plate along the verge, with a lip that goes below or over the last tile.'], [PL, size('hz', 'h_z', 'Hoogte zijkant', 'Height of the side'), size('b', 'b', 'Breedte', 'Width'), PT, KLEUR], [PARTS()],
    [['Romane 1.2', 463, 140, 48, 12, 7060], ['sarking', 300, 195, 78, 12, 7061], ['', 330, 160, 60, 14, 0], ['', 400, 200, 60, 14, 0]].flatMap(([name, l, hz, b, t, art]) => Object.entries(vergeWords).map(([kind, [nl, en]], i) => {
      const s = i ? 1 : -1;
      const place = ([a, c]) => (s > 0 ? [a, c] : [-c, -a]);
      const parts = [side('zijkant', [[4, -hz], [l - 60, 14 - hz], [l, 14 - hz], [l, 0], [0, 0], [0, 4 - hz]], ...place([0, t])), side('bovenkant', [[0, 0], [l, 0], [l, t - 1], [3, t], [0, t - 3]], ...place([t - b, t])), side('waterkering', [[0, t], [l, t], [l, t + 9], [0, t + 9]], ...place([t - b, t - b + 8])), side('neus', [[l - 30, -18], [l - 16, -18], [l - 16, 1], [l - 30, 1]], ...place([t - b + 6, -8]))];
      return { ...type(`Gevelplaat${name ? ` ${name}` : ''} ${b} x ${l}, ${nl}`, `Verge plate${name ? ` ${name}` : ''} ${b} x ${l}, ${en}`, { l, hz, b, t, kleur: COLOURS[0] }, ['windveer keramisch', 'randplaat', `${b}x${l}`, ...(art ? [KOR, String(art + 10 * i)] : [])], `${b}x${l}-${kind}`), shape: { parts }, ...(art ? { product: { manufacturer: KOR, article: String(art + 10 * i) } } : {}) };
    })), { sources: [SRC.romane, SRC.stormpan], note: `${NOTE}` }),
];

// --- Ridge and hip tiles -----------------------------------------------------------------------
/** A shell t thick below a line from right to left over the top. */
function shellOf(line, t) {
  const way = line.slice(1).map((p, i) => { const d = [p[0] - line[i][0], p[1] - line[i][1]]; const n = Math.hypot(...d); return [-d[1] / n, d[0] / n]; });
  const inner = line.map((p, i) => { const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i)]]; const k = t / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
  // The ends stay on the springing line.
  inner[0] = [inner[0][0] - (inner[0][0] - inner[1][0]) * 0, line[0][1]]; inner[inner.length - 1] = [inner.at(-1)[0], line.at(-1)[1]];
  return [...line, ...inner.reverse()];
}
/** The line over a ridge tile w wide and h high: an arc, or angular with a small flat top. */
const over = (w, h, round, n = 26) => {
  if (!round) { const k = Math.max(8, w * 0.07); return [[w / 2, 0], [k, h - k * 0.18], [k * 0.5, h], [-k * 0.5, h], [-k, h - k * 0.18], [-w / 2, 0]]; }
  const r = (w * w / 4 + h * h) / (2 * h);
  const from = Math.asin((r - h) / r);
  return range(n + 1).map((i) => from + ((Math.PI - 2 * from) * i) / n).map((a) => [r * Math.cos(a), r * Math.sin(a) + h - r]);
};
const loopOf = (w, h, t, round, n) => shellOf(over(w, h, round, n), t);
const seg = (id, w, h, t, round, x0, x1) => side(id, loopOf(w, h, t, round), x0, x1);
/** A collar that stands out by e, with eased edges. */
const collar = (id, w, h, t, round, x0, x1, e = 14) => [[0.35, 0, 0.12], [0.75, 0.12, 0.28], [1, 0.28, 0.8], [0.7, 0.8, 0.93], [0.3, 0.93, 1]].map(([k, a, b], i) => side(`${id}-${i + 1}`, loopOf(w + 2 * e * k, h + e * k, t * 0.8 + e * k, round), x0 + (x1 - x0) * a, x0 + (x1 - x0) * b));
/** The radius and the angles of a tile that gets narrower along x. */
const coneOf = ({ b, b2, h, l, t }) => { const r = (b * b / 4 + h * h) / (2 * h); const foot = Math.asin((r - h) / r) / RAD;
  // The sides are plates: their inner corner stands on the springing line.
  let slant = Math.atan(h / (b / 2));
  for (let i = 0; i < 20; i += 1) slant = Math.atan((h - t * Math.cos(slant)) / (b / 2));
  return { r: r2(r), boog: r2(180 - 2 * foot), voet: r2(foot), flank: r2(slant / RAD), val: r2(Math.atan((h * (1 - b2 / b)) / l) / RAD) }; };
/** The end plate under a ridge tile, down to `deep` below its springing. */
const shut = (id, w, h, round, deep, narrow, x0, x1) => side(id, [...over(w, h, round), [-w / 2, -8], [-narrow / 2, -deep], [narrow / 2, -deep], [w / 2, -8]].filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.5), x0, x1);

const RIDGE = [PL, size('w', 'l_w', 'Werkende lengte', 'Working length'), size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), PT, flag('rond', 'Rond', 'Round'), KLEUR];
const ridge = ([nl, en], label, { maker, article, name = '', words = [], ...values }, parts, id) => ({
  ...type(`${nl}${name ? ` ${name}` : ''} ${label}`, `${en}${name ? ` ${name}` : ''} ${label}`, { kleur: COLOURS[0], ...values }, [`${values.b}x${values.l}`, ...(maker ? [maker] : []), ...(article ? [article] : []), ...words], id ?? `${article ? `${article}-` : ''}${values.b}x${values.l}`),
  shape: { parts }, ...(maker && article ? { product: { manufacturer: maker, article } } : {}),
});
const shapeWords = (rond) => (rond ? ['halfrond', 'halfronde vorst'] : ['hoekig', 'hoekige vorst']);
/** A ridge tile with a narrower tail that slides below the next one. */
const spigot = (b, h, t, rond, l, w) => [seg('vorst', b, h, t, rond, 0, w), ...(l > w + 1 ? [seg('sluiting', b - 2 * t - 6, h - t - 3, t * 0.75, rond, w - 12, l), ...collar('rib', b - 2 * t - 6, h - t - 3, t * 0.7, rond, l - 12, l - 3, 2.5)] : []), ...[0.18, 0.78].map((k, i) => side(`binnenrib-${i + 1}`, loopOf(b - 2 * t + 1, h - t + 0.5, 9, rond), w * k, w * k + 9)), ];
/** One with a collar that lies over the one before and a tail with a rib. */
const collared = (b, wide_, h, t, rond, l, w) => [...collar('kraag', b, h - 14, t, rond, 0, 52, (wide_ - b) / 2), seg('vorst', b, h - 14, t, rond, 40, l - 34), ...collar('schouder', b, h - 14, t * 0.8, rond, l - 44, l - 32, 5), seg('sluiting', b - 8, h - 18, t * 0.8, rond, l - 36, l), ...collar('rib', b - 8, h - 18, t * 0.7, rond, l - 14, l - 4, 4)];
const C = ['keramiek'];
const RIDGES = [
  comp(ROOF(), 'nokvorst-inschuif', ['Nokvorst met inschuifsluiting', 'Ridge tile with spigot'], ['Nokvorst waarvan het smallere einde onder de volgende vorst schuift, zodat de bovenkant vlak doorloopt. Halfrond of hoekig.', 'Ridge tile whose narrower end slides below the next one, so that the top runs on level. Half round or angular.'], RIDGE, [PARTS('vorst')],
    [[438, 402, 262, 115, 14, true, '1001', KOR], [435, 370, 251, 120, 14, true, undefined, 'Nelskamp'], [380, 330, 225, 110, 15, false, '2800', KOR], [395, 335, 210, 110, 15, false, '1800', KOR], [250, 240, 240, 120, 14, true], [330, 300, 200, 100, 14, true]].map(([l, w, b, h, t, rond, article, maker]) => ridge(['Nokvorst', 'Ridge tile'], `${b} x ${l}${rond ? '' : ', hoekig'}`, { l, w, b, h, t, rond, article, maker, name: article ?? (maker || ''), words: ['vorst', 'nokpan', ...shapeWords(rond)] }, spigot(b, h, t, rond, l, w))).map((t) => ({ ...t, names: t.names.map((n) => (n.language === 'en' ? { ...n, text: n.text.replace('hoekig', 'angular') } : n)) })), { sources: [SRC.wb, SRC.tegelpan, SRC.nelskamp] }),
  comp(ROOF(), 'nokvorst-brede-kraag', ['Nokvorst met brede kraag', 'Ridge tile with wide collar'], ['Vorst met een brede ronde kraag aan het ene einde en een rib aan het andere, die in elkaar grijpen.', 'Ridge tile with a wide round collar at one end and a rib at the other, which grip into each other.'], [...RIDGE, size('bk', 'b_k', 'Breedte kraag', 'Width of the collar')], [PARTS('vorst')],
    [[367, 335, 270, 320, 120, 15, true, '1200', KOR], [445, 405, 224, 252, 125, 15, true, '1300', KOR], [340, 310, 225, 280, 120, 15, false, '500', KOR]].map(([l, w, b, bk, h, t, rond, article, maker]) => ridge(['Nokvorst', 'Ridge tile'], `${bk} x ${l}`, { l, w, b, bk, h, t, rond, article, maker, name: article, words: ['mofvorst', 'vorst met sluiting', ...shapeWords(rond)] }, collared(b, bk, h, t, rond, l, w))), { sources: [SRC.wb, SRC.stormpan, SRC.mega, SRC.tegelpan] }),
  comp(ROOF(), 'nokvorst-conisch', ['Nokvorst, conisch', 'Ridge tile, tapered'], ['Vorst die naar één kant smaller wordt en met zijn brede einde over de vorige schubt, voor nok en hoekkeper.', 'Ridge tile that narrows to one side and laps the one before with its wide end, for ridge and hip.'], [...RIDGE, size('b2', 'b_2', 'Breedte smalle einde', 'Width of the narrow end'), size('r', 'r', 'Straal', 'Radius'), deg('boog', 'phi', 'Hoek van de boog', 'Angle of the arc'), deg('voet', 'phi_0', 'Begin van de boog', 'Start of the arc'), deg('flank', 'delta', 'Helling van de flanken', 'Slope of the sides'), deg('val', 'epsilon', 'Verval van de nok', 'Fall of the top')], [
      // A round one is a piece of a cone, an angular one two tapered plates below a falling top.
      pose('rondom', { countX: 'if(rond, 1, 0)', lean: 90, swing: 180, dz: 'h - r' }), pose('boogdeel', { swing: 'voet - 90' }, 'rondom'), on('boogdeel', { ...node('kegel', 'bend', { angle: 'boog' }, { material: CLAY }), inputs: [{ name: 'section', loops: [[['r - t', 0], ['r', 0], ['r * b2 / b', 'l'], ['r * b2 / b - t', 'l']].map(([x, y]) => ({ x: String(x), y: String(y) }))] }, { name: 'angle', expression: 'boog' }, { name: 'material', text: CLAY }] }),
      pose('hoekig', { countX: 'if(rond, 0, 1)', lean: '-val' }), both((s, i) => { const [w0, w1] = ['(h - t * cos(flank)) / sin(flank)', '(h * b2 / b - t * cos(flank)) / sin(flank)']; const lp = '(l - h * sin(val)) / cos(val)'; return [pose(`flank-${i + 1}`, { lean: '-flank', swing: 90 * s, dz: 'h' }, 'hoekig'), on(`flank-${i + 1}`, upright(`plaat-${i + 1}`, [s > 0 ? [[0, 0], [0, `-${lp}`], [w1, `-${lp}`], [w0, 0]] : [[0, 0], [w0, 0], [w1, lp], [0, lp]]], '-t', 't', CLAY))]; }), PARTS('vorst')],
    [[420, 345, 270, 242, 120, 16, true, '', 'BMI Monier', 'Uni-vorst', 'beton'], [355, 250, 259, 200, 121, 15, false, '1900', KOR, '1900'], [220, 150, 160, 90, 90, 12, false, '3700', KOR, '3700'], [400, 330, 210, 180, 100, 14, true, '', '', ''], [330, 270, 200, 170, 95, 14, true, '', '', '']].map(([l, w, b, b2, h, t, rond, article, maker, name, kleur]) => ridge(['Nokvorst', 'Ridge tile'], `${b}/${b2} x ${l}`, { l, w, b, b2, h, t, rond, ...coneOf({ b, b2, h, l, t }), article: article || undefined, maker, name, kleur: kleur ?? COLOURS[0], words: ['schubvorst', 'conische vorst', 'kegelvorst', ...(kleur ? ['betonvorst'] : []), ...shapeWords(rond)] }, collar('lip', b - 2, h - 1, t, rond, 0, 26, 4), `${b}-${b2}x${l}`)), { sources: [SRC.bmi, SRC.wb] }),
  comp(ROOF(), 'nokvorst-sier', ['Nokvorst met sierkam', 'Crested ridge tile'], ['Hoekige vorst met een kam op de nok, zoals op oude villa’s en kerken.', 'Angular ridge tile with a crest on top, as on old villas and churches.'], [...RIDGE, size('hk', 'h_k', 'Hoogte met kam', 'Height with the crest')], [PARTS('vorst')],
    [[290, 245, 112, 140, 14, 5, '100', 'kleine schulpen', 'small scallops'], [250, 250, 100, 130, 14, 4, '200', 'schulpen', 'scallops'], [290, 245, 120, 170, 14, 0, '300', 'gladde kam', 'plain crest'], [330, 230, 110, 210, 15, 3, undefined, 'hoge schulpen', 'tall scallops']].map(([l, b, h, hk, t, n, article, nl, en]) => {
      const low = h + (hk - h) * 0.35;
      const crest = n ? [[0, h - 12], [l, h - 12], ...range(n).reverse().flatMap((i) => range(9).map((k) => (k * Math.PI) / 8).map((a) => [((i + 0.5) * l) / n + ((l / n) / 2) * Math.cos(a), low + (hk - low) * Math.sin(a)]))] : [[0, h - 12], [l, h - 12], [l, hk - 4], [l - 4, hk], [4, hk], [0, hk - 4]];
      const made = ridge(['Nokvorst', 'Ridge tile'], `${b} x ${l}, ${nl}`, { l, w: l, b, h, hk, t, rond: false, article, maker: article ? KOR : undefined, words: ['kamvorst', 'kerkvorst', 'duimslag', 'siervorst'] }, [seg('vorst', b, h, t, false, 0, l), { id: 'kam', axis: 'y', from: -t / 2, length: t, loops: [crest.map(([x, z]) => [r2(-x), r2(z)]).reverse()] }], `${b}x${l}-${n ? `schulp-${n}` : 'glad'}`);
      return { ...made, names: T(made.name, made.name.replace('Nokvorst', 'Ridge tile').replace(nl, en)) };
    }), { sources: [SRC.tegelpan] }),
  ...[['beginvorst', ['Beginvorst', 'Starting ridge tile'], ['Eerste vorst van een nok, met een kopplaat die de open kant bij de gevel sluit.', 'First tile of a ridge, with an end plate that closes the open side at the gable.'], [[160, 110, 225, 110, 15, false, '2810', KOR, 110, 150, ''], [420, 385, 270, 120, 16, true, undefined, 'BMI Monier', 110, 150, 'Uni-vorst'], [435, 340, 245, 120, 14, true, undefined, 'Nelskamp', 110, 150, ''], [375, 314, 270, 110, 15, true, '1230', KOR, 0, 0, ''], [410, 290, 210, 110, 15, false, '1830', KOR, 0, 0, ''], [347, 321, 230, 110, 15, true, undefined, undefined, 100, 140, '']]],
    ['eindvorst', ['Eindvorst', 'Closing ridge tile'], ['Laatste vorst van een nok, met een kopplaat die de open kant bij de andere gevel sluit.', 'Last tile of a ridge, with an end plate that closes the open side at the other gable.'], [[110, 95, 225, 110, 15, false, '2820', KOR, 110, 150, ''], [421, 396, 270, 120, 16, true, undefined, 'BMI Monier', 110, 150, 'Uni-vorst'], [435, 415, 251, 120, 14, true, undefined, 'Nelskamp', 110, 150, ''], [330, 300, 230, 110, 15, true, undefined, undefined, 100, 140, '']]]].map(([id, name, text, rows]) => comp(ROOF(), id, name, text, [...RIDGE, size('hp', 'h_p', 'Kopplaat onder de vorst', 'End plate below the ridge tile', { minimum: 0 })], [PARTS('vorst')],
    rows.map(([l, w, b, h, t, rond, article, maker, hp, narrow, label]) => {
      const first = id === 'beginvorst';
      const plain = first ? [seg('vorst', b, h, t, rond, 0, w), seg('sluiting', b - 2 * t - 6, h - t - 3, t * 0.75, rond, w - 12, l)] : [seg('vorst', b, h, t, rond, 0, l)];
      // A first tile without a plate has a tail on both sides.
      const parts = hp ? [...plain, shut('kopplaat', b - 1, h - 0.5, rond, hp, narrow, first ? 0 : l - t, first ? t : l)] : [seg('vorst', b, h, t, rond, (l - w) / 2, (l + w) / 2), ...both((s, i) => seg(`sluiting-${i + 1}`, b - 2 * t - 6, h - t - 3, t * 0.75, rond, s > 0 ? 0 : (l + w) / 2 - 10, s > 0 ? (l - w) / 2 + 10 : l)), ...both((s, i) => collar(`rib-${i + 1}`, b - 2 * t - 6, h - t - 3, t * 0.7, rond, s > 0 ? 3 : l - 13, s > 0 ? 13 : l - 3, 3)).flat()];
      const made = ridge(name, `${b} x ${l}${hp ? '' : ', zonder kopplaat'}`, { l, w, b, h, t, rond, hp, article, maker, name: article ?? (label || (maker === 'Nelskamp' ? maker : '')), kleur: maker === 'BMI Monier' ? 'beton' : COLOURS[0], words: [...shapeWords(rond), first ? 'begin nokvorst' : 'eind nokvorst', 'kopvorst', ...(label ? [`${label.split('-')[0]}-${id}`] : [])] }, parts);
      return { ...made, names: T(made.name, made.names[1].text.replace('zonder kopplaat', 'without end plate')) };
    }), { sources: [SRC.wb, SRC.bmi, SRC.nelskamp] })),
  comp(ROOF('IfcCovering', 'keramiek', 300), 'kopplaat-vorst', ['Kopplaat voor vorst', 'End plate for a ridge tile'], ['Losse plaat die het einde van een nok sluit; de omgezette rand valt over de vorst.', 'Loose plate that closes the end of a ridge; its turned edge lies over the ridge tile.'], [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('d', 'd', 'Diepte rand', 'Depth of the edge'), PT, KLEUR], [PARTS('kopplaat')],
    [[334, 230, 50, 15, 120, 150, true, '1240'], [290, 375, 80, 13, 130, 96, true, '1041'], [325, 375, 55, 14, 103, 98, true, '1241'], [210, 196, 74, 13, 96, 113, false, '1840'], [240, 235, 50, 13, 100, 120, false, '540'], [252, 251, 125, 13, 125, 145, true, '1340']].map(([b, h, d, t, top, narrow, rond, article]) => ({
      ...type(`Kopplaat ${article}, ${b} x ${h}`, `End plate ${article}, ${b} x ${h}`, { b, h, d, t, kleur: COLOURS[0] }, ['eindplaat', 'begin- en eindplaat', KOR, article, `${b}x${h}`], `${article}-${b}x${h}`), product: { manufacturer: KOR, article },
      shape: { parts: [shut('plaat', b, top, rond, h - top, narrow, 0, t), seg('rand', b, top, t, rond, t - 0.5, d), ...collar('kraal', b, top, t * 0.8, rond, d - 14, d, 3)] },
    })), { sources: [SRC.wb, SRC.stormpan, SRC.mega, SRC.tegelpan] }),
  comp(ROOF(), 'hoekkepervorst', ['Hoekkepervorst', 'Hip tile'], ['Vlakke of smalle vorst voor een hoekkeper, met een kraag over de vorige of een inschuifsluiting.', 'Shallow or narrow tile for a hip, with a collar over the one before or a spigot.'], [...RIDGE, size('bk', 'b_k', 'Breedte kraag', 'Width of the collar')], [PARTS('vorst')],
    [[367, 335, 222, 254, 80, 14, true, '3100'], [390, 345, 170, 170, 60, 12, false, '3400'], [350, 310, 200, 224, 75, 14, true], [400, 350, 190, 190, 70, 13, false]].map(([l, w, b, bk, h, t, rond, article]) => ridge(['Hoekkepervorst', 'Hip tile'], `${bk} x ${l}`, { l, w, b, bk, h, t, rond, article, maker: article ? KOR : undefined, name: article, words: ['noordboom', 'hoekkeper', ...shapeWords(rond)] }, bk > b ? collared(b, bk, h, t, rond, l, w) : spigot(b, h, t, rond, l, w))), { sources: [SRC.wb, SRC.tegelpan] }),
];

// The rounded or sloping nose of a hip: a hollow body through rings above each other.
const hw = (z, d) => `if(rond, sqrt(max(4, (r - ${d}) * (r - ${d}) - (${z} - h + r) * (${z} - h + r))), max(6, (b / 2 - ${d} * 1.3) - (b / 2 - 10) * (${z}) / (h - ${d} * 0.4)))`;
const NOSE = (flat) => {
  const levels = [0, 0.2, 0.4, 0.6, 0.76, 0.88, 0.96, 1];
  const line = (z, d) => { const half = hw(z, d); const front = flat ? `min(-3, -n * (1 - (${z}) / h) - 2 + ${d})` : `-(${half}) * n / (b / 2)`; return ring(z, d ? '-1' : '1', front, `2 * (${half})`, flat ? 24 : 'if(rond, 14, 24)', flat ? 24 : 'if(rond, 2, 24)'); };
  return [loft('neus', [...levels.map((k) => line(`${k} * h`, 0)), ...levels.slice().reverse().map((k) => line(`${k} * (h - t)`, 't'))], CLAY)];
};
const HIP = [
  comp(ROOF(), 'hoekkeper-beginvorst', ['Hoekkeper-beginvorst', 'Hip starter tile'], ['Onderste vorst van een hoekkeper, met een gesloten ronde of schuine neus boven de goot.', 'Lowest tile of a hip, with a closed round or sloping nose above the gutter.'],
    [...RIDGE, size('n', 'n', 'Lengte neus', 'Length of the nose'), { ...length('r', 'r', 'Straal', 'Radius') }], [pose('stand', { swing: -90, dx: 'n' }), on('stand', ...NOSE()), PARTS('vorst')],
    [[276, 240, 260, 75, 15, true, 120, '1260', KOR], [188, 137, 222, 74, 11, true, 95, '3110', KOR], [438, 402, 262, 104, 14, true, 120, '1061', KOR], [449, 390, 252, 125, 15, true, 130, '1360', KOR], [370, 320, 225, 110, 15, false, 90, '2860', KOR], [375, 330, 170, 60, 12, false, 70, '3410', KOR], [440, 370, 230, 100, 14, true, 110, undefined, 'Nelskamp'], [420, 420, 267, 90, 16, false, 85, undefined, 'BMI Monier', 'Uni-vorst']].map(([l, w, b, h, t, rond, n, article, maker, label]) => {
      const tail = l > w + 1;
      const parts = [seg('vorst', b, h, t, rond, n - 1, w), ...(tail ? [seg('sluiting', b - 2 * t - 6, h - t - 3, t * 0.75, rond, w - 12, l), ...collar('rib', b - 2 * t - 6, h - t - 3, t * 0.7, rond, l - 13, l - 3, 3)] : [])];
      return ridge(['Hoekkeper-beginvorst', 'Hip starter tile'], `${b} x ${l}`, { l, w, b, h, t, rond, n, article, maker, name: article ?? label ?? maker, kleur: label ? 'beton' : COLOURS[0], words: ['beginkapje', 'beginkepervorst', 'beginnoordboom', 'hoekkeper begin', ...shapeWords(rond)] }, parts);
    }), { formulas: [{ parameter: 'r', expression: '(b * b / 4 + h * h) / (2 * h)' }], sources: [SRC.wb, SRC.stormpan, SRC.mega, SRC.nelskamp, SRC.bmi], preview: '1260-260x276' }),
  comp(ROOF(), 'hoekkeper-eindvorst', ['Hoekkeper-eindvorst', 'Hip closing tile'], ['Bovenste vorst van een hoekkeper, die met een schuine kopplaat tegen de nok aansluit.', 'Upper tile of a hip, which meets the ridge with a sloping end plate.'], [...RIDGE, deg('kh', 'beta', 'Hoek van de kopplaat', 'Angle of the end plate'), { ...length('n', 'n', 'Lengte schuin deel', 'Length of the sloping part') }, { ...length('r', 'r', 'Straal', 'Radius') }], [pose('stand', { swing: 90, dx: 'l - n' }), on('stand', ...NOSE(true)), PARTS('vorst')],
    [[330, 254, 80, 14, true, 30], [330, 230, 110, 15, true, 30], [330, 270, 120, 16, true, 35], [330, 170, 60, 12, false, 30], [330, 225, 110, 15, false, 35]].map(([l, b, h, t, rond, kh]) => ridge(['Hoekkeper-eindvorst', 'Hip closing tile'], `${b} x ${l}${rond ? '' : ', hoekig'}`, { l, w: l - 40, b, h, t, rond, kh, words: ['eindkepervorst', 'hoekkeper eind', ...shapeWords(rond)] }, [...collar('kraag', b, h, t, rond, 0, 45, 8), seg('vorst', b, h, t, rond, 34, l - h * Math.tan(kh * RAD) + 1)])).map((t) => ({ ...t, names: t.names.map((n) => (n.language === 'en' ? { ...n, text: n.text.replace('hoekig', 'angular') } : n)) })), { formulas: [{ parameter: 'n', expression: 'h * tan(kh)' }, { parameter: 'r', expression: '(b * b / 4 + h * h) / (2 * h)' }], sources: [SRC.own], note: OWN }),
];

// Hoods and junctions: arms of ridge tiles that meet, with a dome over their middle.
const ANGLES = [1, 2, 3, 4];
const arch = (d) => [...range(17).map((i) => (i * Math.PI) / 16).map((a) => [`${Math.cos(a).toFixed(5)} * (ba / 2 - ${d})`, `${Math.sin(a).toFixed(5)} * (ha - ${d})`])];
const DOME = (d) => range(9).map((i) => (i * Math.PI) / 16).map((a) => [`${(Math.sin(a) ** 1).toFixed(5)} * (h - ${d}) + ${Math.sin(a) > 0.99 ? 0 : 0}`, `${Math.cos(a).toFixed(5)} * (dk / 2 - ${d})`]);
const steepest = (name, nl, en) => ({ name, symbol: name, kind: 'number', unit: 'deg', role: 'fixed', names: T(nl, en) });
const HOODS = [
  comp(ROOF(), 'broekstuk', ['Broekstuk', 'Ridge hood'], ['Vorstenhoed waarin een nok en twee hoekkepers, vier hoekkepers of drie nokken bij elkaar komen.', 'Hood where a ridge and two hips, four hips or three ridges meet.'],
    [size('l', 'l', 'Grootste maat', 'Largest size'), size('h', 'h', 'Hoogte', 'Height'), size('dk', 'd_k', 'Doorsnede hoed', 'Diameter of the hood'), size('ba', 'b_a', 'Breedte aansluiting', 'Width of an arm'), size('ha', 'h_a', 'Hoogte aansluiting', 'Height of an arm'), PT, { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', minimum: 3, names: T('Aantal aansluitingen', 'Number of arms') }, ...ANGLES.map((i) => steepest(`a${i}`, `Richting ${i}`, `Direction ${i}`)), steepest('e1', 'Helling eerste arm', 'Slope of the first arm'), steepest('e', 'Helling andere armen', 'Slope of the other arms'), flag('knop', 'Met punt', 'With a point'), KLEUR],
    [post('hoed', [...DOME(0), ...DOME('t').reverse()], CLAY), ANGLES.map((i) => { const p = `richting-${i}`; const parts = [sideways(`arm-${i}`, [[...arch(0), ...arch('t').reverse()]], 0, 'l / 2', CLAY), sideways(`kraag-${i}`, [[...arch(-7), ...arch(4).reverse()]], 'l / 2 - 24', 24, CLAY)]; return [pose(p, { lean: i === 1 ? 'e1' : 'e', swing: `a${i}`, countX: `if(n >= ${i}, 1, 0)`, dz: i === 1 ? 0 : '(h - ha) * 0.35' }), on(p, ...parts)]; }), pose('punt', { countX: 'if(knop, 1, 0)' }), on('punt', post('knopje', [['h - 14', 0], ['h - 14', 46], ['h - 2', 30], ['h + 12', 20], ['h + 26', 16], ['h + 34', 9], ['h + 37', 0]], CLAY))],
    [['1 nok en 2 hoekkepers', '1 ridge and 2 hips', 400, 170, 320, 250, 110, 20, 3, [0, 135, 225, 0], 0, -18, false, '5740', KOR], ['3 vorsten', '3 ridge tiles', 400, 170, 320, 230, 105, 18, 3, [0, 135, 225, 0], 0, -15, false, '5500', KOR], ['3 hoekige vorsten', '3 angular ridge tiles', 360, 155, 290, 225, 100, 12, 3, [0, 135, 225, 0], 0, -15, false, '5870', KOR], ['3 vorsten 1001', '3 ridge tiles 1001', 360, 150, 300, 262, 100, 14, 3, [0, 135, 225, 0], 0, -15, false, '5330', KOR], ['4 hoekkepers', '4 hips', 350, 200, 300, 190, 80, 18, 4, [45, 135, 225, 315], -28, -28, true, '5630', KOR], ['4 vorsten 1001', '4 ridge tiles 1001', 350, 190, 280, 205, 100, 14, 4, [45, 135, 225, 315], -20, -20, false, '5610', KOR], ['Uni, 3-zijdig', 'Uni, 3-way', 403, 155, 330, 242, 110, 16, 3, [0, 135, 225, 0], 0, -15, false, undefined, 'BMI Monier'], ['Uni, 4-zijdig', 'Uni, 4-way', 403, 175, 330, 242, 105, 16, 4, [45, 135, 225, 315], -22, -22, false, undefined, ''],
      ['T-stuk, 3 vorsten 1200', 'tee, 3 ridge tiles 1200', 525, 121, 240, 270, 120, 15, 3, [0, 180, 270, 0], 0, 0, false, '5020', KOR], ['hoek, 2 vorsten en 1 hoekkeper', 'corner, 2 ridge tiles and 1 hip', 440, 125, 260, 250, 118, 15, 3, [0, 270, 135, 0], 0, 0, false, '5120', KOR]].map(([nl, en, l, h, dk, ba, ha, t, n, a, e1, e, knop, article, maker]) => ({
      ...type(`Broekstuk ${nl}`, `Ridge hood ${en}`, { l, h, dk, ba, ha, t, n, a1: a[0], a2: a[1], a3: a[2], a4: a[3], e1, e, knop, kleur: nl.startsWith('Uni') ? 'beton' : COLOURS[0] }, ['vorstenhoed', 'verbindingsstuk', n > 3 ? 'vierwegstuk' : 'driewegstuk', 'walmkap', ...(maker ? [maker] : []), ...(article ? [article] : [])], `${article ?? 'uni'}-${n}${article ? '' : '-zijdig'}`), ...(article ? { product: { manufacturer: KOR, article } } : {}),
    })), { sources: [SRC.wb, SRC.mega, SRC.bmi], colours: {}, preview: '5740-3' }),
  comp(ROOF(), 'hoekkeperstuk', ['Hoekkeperstuk', 'Bonnet hip tile'], ['Waaiervormige pan die in het verband van vlakke pannen over de hoekkeper gaat, of omgekeerd in de kil ligt.', 'Fan-shaped tile that goes over the hip within the bond of plain tiles, or lies upside down in the valley.'],
    [PL, size('b', 'b', 'Breedte', 'Width'), PT, deg('dak', 'alpha', 'Dakhelling', 'Roof pitch'), deg('g', 'gamma', 'Halve kegelhoek', 'Half cone angle'), deg('q', 'phi', 'Waaierhoek', 'Fan angle'), flag('kil', 'Voor de kil', 'For the valley'), KLEUR],
    [pose('ligging', { lean: 'if(kil, g - 90, 90 - g)', swing: -90 }), pose('keren', { swing: '-q / 2' }, 'ligging'), on('keren', { ...node('waaier', 'bend', { angle: 'q' }, { material: CLAY }), inputs: [{ name: 'section', loops: [[['28 * sin(g)', 'if(kil, 1, -1) * 28 * cos(g)'], ['l * sin(g)', 'if(kil, 1, -1) * l * cos(g)'], ['l * sin(g) + t * cos(g)', 'if(kil, 1, -1) * l * cos(g) + t * sin(g)'], ['28 * sin(g) + t * cos(g)', 'if(kil, 1, -1) * 28 * cos(g) + t * sin(g)']].map(([x, y]) => ({ x, y }))] }, { name: 'angle', expression: 'q' }, { name: 'material', text: CLAY }] })],
    [[310, 340, 35, false, '3470'], [315, 340, 45, false, '3480'], [325, 340, 55, false, '3490'], [315, 340, 45, true, '3180']].map(([l, b, dak, kil, article]) => { // The edges follow both slopes: half the angle between them sets the cone.
      const m = Math.sqrt((1 - Math.cos(dak * RAD) ** 2) / 2); const g = r2(Math.atan(b / 2 / (l * m)) / RAD); return { ...type(`${kil ? 'Slaper voor de kil' : 'Ingewerkte schubvorst'} ${dak}°`, `${kil ? 'Valley tile' : 'Bonnet hip tile'} ${dak}°`, { l, b, t: 12, dak, g, q: r2((2 * Math.asin(m / Math.cos(g * RAD))) / RAD), kil, kleur: COLOURS[0] }, ['eindschild', 'hoekkeperpan', 'noordboom', 'Leipan 301', 'Tegelpan 301', KOR, article, ...(kil ? ['kilpan', 'kielgoot'] : [])], `${article}-${dak}`), product: { manufacturer: KOR, article } }; }), { sources: [SRC.wb, SRC.tegelpan], preview: '3480-45' }),
  comp(ROOF(), 'chaperonvorst', ['Chaperonvorst', 'Mono-ridge capping'], ['Haakse vorst voor de top van een lessenaarsdak: één been ligt op de pannen en het andere hangt voor de achterkant.', 'Hooked ridge tile for the top of a mono-pitch roof: one leg lies on the tiles and the other hangs over the back.'], [PL, size('w', 'l_w', 'Werkende lengte', 'Working length'), size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), PT, KLEUR], [PARTS('vorst')],
    [[347, 308, 200, 128, 15, '2200', ['', ''], 0], [347, 321, 200, 128, 15, '2210', ['begin', 'start'], -1], [288, 261, 200, 128, 15, '2220', ['eind', 'end'], 1], [455, 412, 225, 148, 16, '2200', ['', ''], 0], [330, 330, 185, 130, 14, '400', ['lessenaarsvorst', 'mono-pitch'], 0]].map(([l, w, b, h, t, article, [nl, en], end]) => {
      const line = (e) => [[b / 2 - e, 0], [b * 0.1, h - 6 - e], [b * 0.03, h - 1 - e], [-b * 0.06, h - e], [-b * 0.14, h - 7 - e], [-b * 0.4 + e, h * 0.62], [-b / 2 + e, 0]];
      const tail = end < 1 && l > w + 1;
      const parts = [side('vorst', shellOf(line(0), t), 0, tail ? w : l), ...(tail ? [side('sluiting', shellOf(line(t + 2), t * 0.7), w - 14, l)] : []), ...(end ? [side('kopplaat', [...line(1), [-b * 0.36, -60], [b * 0.05, -84], [b * 0.2, -70]], end < 0 ? 0 : l - t, end < 0 ? t : l)] : [])];
      return { ...type(`Chaperonvorst ${article}${nl ? `, ${nl},` : ''} ${b} x ${l}`, `Mono-ridge capping ${article}${en ? `, ${en},` : ''} ${b} x ${l}`, { l, w, b, h, t, kleur: COLOURS[0] }, ['haakvorst', 'lessenaarsvorst', KOR, article, `${b}x${l}`], `${article}-${b}x${l}`), product: { manufacturer: KOR, article }, shape: { parts } };
    }), { sources: [SRC.wb, SRC.mega, SRC.tegelpan] }),
];

// --- Tiles with something on them --------------------------------------------------------------
/** The middle of the trough of a tile, where a hood or a hook stands. */
const middle = ({ tile }) => { const o = tile.width - tile.cover; return Math.round(tile.form === 'roll' ? Math.max(0.38 * tile.cover, o + 60) : tile.form === 'wave' || tile.form === 'double' ? 0.5 * tile.cover + (tile.form === 'double' ? 0 : 6) : (o + tile.cover) / 2); };
const MX = size('mx', 'm_x', 'Plaats over de breedte', 'Place across the width');
const PITCH = slope('helling', 'alpha', 'Dakhelling', 'Roof pitch', 35, 15, 45);
/** Parts whose z runs down to the foot of the tile, x across and y up. */
const toFoot = (id, at, ...parts) => [pose(id, { lean: 90, swing: 90, ...at }), pose(`${id}-as`, { swing: -90 }, id), on(`${id}-as`, ...parts)];
/** Parts that stand plumb or lie level on a roof with a pitch. */
const plumb = (id, at, ...parts) => [pose(id, { lean: 'helling', swing: -90, ...at }), pose(`${id}-as`, { swing: 90 }, id), on(`${id}-as`, ...parts)];
/** A hollow hood that opens to the foot: `w` wide and `hh` high at its mouth, `L` long. */
const scoop = (id, { w, hh, L, z = 't' }, paint = CLAY) => {
  const step = (k) => k * k * (3 - 2 * k);
  const at = (k, d) => ring(`${k} * (${L})`, `${z} + 2 + ${r2(step(k))} * (${hh}) - ${d}`, 1 + d, `(${w}) * ${r2(0.62 + 0.38 * step(k))} - ${2 * d}`, 2.6, 9);
  return loft(id, [at(0, 0), ...[0.2, 0.4, 0.6, 0.8, 1].map((k) => at(k, 0)), at(1, 7), at(0.85, 7), at(0.7, 7)], paint);
};
const cm2 = { name: 'vo', symbol: 'A', kind: 'number', unit: 'cm2', role: 'fixed', names: T('Ventilatieopening', 'Ventilation opening') };
const onTile = ([nl, en], rows, words, values = () => ({})) => rows.map(([k, article, ...rest]) => piece([nl, en], M[k], { article, aliases: words, values: { mx: middle(M[k]), ...values(M[k], ...rest) } }));
/** The clay foot of a pipe: from an oval on the tile, wide enough for the plumb pipe, to a level ring. */
const boss = (id, d, paint = CLAY) => {
  const level = (z, r) => ring([`${z} - (${r}) * sin(helling)`, `${z} + (${r}) * sin(helling)`], `yc + (${r}) * cos(helling)`, `yc - (${r}) * cos(helling)`, `2 * (${r})`);
  const low = [`yc + ${d} / 2 + 6`, `yc - (zc - 3) * tan(helling) - ${d} / 2 / cos(helling) - 9`];
  const half = `min(b / 2 - 12, ${d} / 2 + 34)`;
  return loft(id, [ring(3, low[0], low[1], `2 * ${half}`, 2.5), ring('t + 7', `${low[0]} - 3`, `${low[1]} + 6`, `2 * ${half} - 10`, 2.3), level('zc - 10', `${d} / 2 + 9`), level('zc', `${d} / 2 + 9`)], paint);
};
const ZC = [{ ...length('zc', 'z_c', 'Hoogte kraag', 'Height of the collar') }, { ...length('yc', 'y_c', 'Plaats langs de pan', 'Place along the tile') }];
const collarAt = (d) => [{ parameter: 'zc', expression: `h + 16 + (${d} / 2 + 9) * sin(helling)` }, { parameter: 'yc', expression: `if(l > 2 * lat, 0.85 * l, lat) - (${d} / 2 + 9) * cos(helling) - 6` }];
const tube = (id, d, z0, z1, paint, t = 4) => post(id, [[z0, `(${d}) / 2 - ${t}`], [z0, `(${d}) / 2`], [z1, `(${d}) / 2`], [z1, `(${d}) / 2 - ${t}`]], paint);
const VENT = [['tdn18', '8610', 12], ['tdn44', '8610', 12], ['tdn993', '8610', 12], ['holle', '8640', 23], ['vauban', '8640', 10], ['opalys', '8640', 30], ['datura', '8640', 26], ['mega', '8640', 26], ['standard', '8640', 31], ['romane', '8640', 22], ['jura', '8640', 30], ['alegra', '8640', 9], ['leipan', '8611', 41], ['sneldek', undefined, 30], ['nelskamp', undefined, 15]];
const PIPES = [['tdn18', '8728', 125, 1], ['tdn44', '8728', 125, 1], ['tdn993', '8728', 125, 1], ['holle', '8741', 100, 1], ['opalys', '8729', 150, 1], ['datura', '8728', 125, 1], ['mega', '8729', 150, 1], ['standard', '8728', 125, 1], ['romane', '8728', 125, 1], ['jura', '8729', 150, 1], ['alegra', '8729', 150, 1], ['sneldek', undefined, 125, 2], ['nelskamp', undefined, 125, 2]];
const WOOD = 'pine';
/** A band t thick along a line in y and z, `w` wide across. */
const strap = (id, line, t, w, paint, x = 0) => sideways(id, [shellNumbers(line, t)], x - w / 2, w, paint);
/** The outline of a band along any open line; the line is its one side. */
function shellNumbers(line, t) {
  const way = line.slice(1).map((p, i) => { const d = [p[0] - line[i][0], p[1] - line[i][1]]; const n = Math.hypot(...d); return [-d[1] / n, d[0] / n]; });
  const inner = line.map((p, i) => { const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i)]]; const k = t / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [r2(p[0] + (a[0] + b[0]) * k), r2(p[1] + (a[1] + b[1]) * k)]; });
  const loop = [...line.map((p) => p.map(r2)), ...inner.reverse()];
  const area = loop.reduce((s, p, i) => { const q = loop[(i + 1) % loop.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  return area > 0 ? loop : loop.reverse();
}
/** Corners of a line rounded with short straight pieces. */
const eased = (line, r = 8) => line.flatMap((p, i) => {
  if (!i || i === line.length - 1) return [p];
  const [a, b] = [line[i - 1], line[i + 1]].map((q) => { const n = Math.hypot(q[0] - p[0], q[1] - p[1]); const k = Math.min(r, n * 0.45) / n; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; });
  return [0, 0.25, 0.5, 0.75, 1].map((k) => [0, 1].map((c) => (1 - k) ** 2 * a[c] + 2 * k * (1 - k) * p[c] + k * k * b[c]));
});
/** A ladder hook: a band from the rafter through the row of tiles, over the tile and up in a hook. */
const ladderHook = (z) => [strap('haakband', eased([[430, z - 20], [300, z - 20], [270, z + 18], [150, z + 22], [60, z + 60], [30, z + 105], [60, z + 150]], 26), 8, 34, 'zinc'), [380, 320].map((y, i) => can(`schroef-${i + 1}`, z - 21, z - 6, 14, 'steel', { dy: y }))];
const OURS = { sources: [SRC.own], note: OWN };
const FIX = (ifc = 'IfcDiscreteAccessory', material = 'staal-rvs', lod = 300) => ROOF(ifc, material, lod);
const HOOKS = ['tdn18', 'holle', 'vauban', 'opalys', 'jura', 'sneldek', 'nelskamp', 'romane'];
const plainRows = (keys) => keys.map((k) => [k, undefined]);
const TOPS = [
  comp(ROOF(), 'ventilatiepan', ['Ventilatiepan', 'Ventilating tile'], ['Dakpan met een kapje en een rooster dat de ruimte onder de pannen ventileert.', 'Tile with a small hood and a grille that ventilates the space below the tiles.'], [...PAN, MX, cm2, size('bv', 'b_v', 'Breedte kapje', 'Width of the hood'), size('hv', 'h_v', 'Hoogte kapje', 'Height of the hood')],
    [TILE, toFoot('kap', { dx: 'mx', dy: '0.72 * lat' }, scoop('kapje', { w: 'bv', hh: 'hv', L: '0.46 * lat' }), range(5).map((i) => box(`rooster-${i + 1}`, [`${i - 2} * bv / 7 - 2`, `${i - 2} * bv / 7 + 2`], ['t - 3', `t + hv * ${[0.62, 0.84, 0.88, 0.84, 0.62][i]} - 4`], ['0.46 * lat - 24', '0.46 * lat - 20'], 'black')))],
    onTile(['Ventilatiepan', 'Ventilating tile'], VENT, ['ventilerende dakpan', 'ontluchtingspan', 'haakdoorvoerpan'], ({ tile }, vo) => { const bv = Math.round(FLAT.has(tile.form) && tile.cover < 180 ? 0.8 * tile.cover : Math.min(0.52 * tile.cover, 130)); return { vo, bv, hv: Math.round(Math.max(24, (vo * 100) / bv / 0.7 + 8)) }; }), { sources: [SRC.wb, SRC.mega, SRC.standard, SRC.romane, SRC.bmi, SRC.nelskamp], preview: 'sneldek' }),
  comp(ROOF(), 'doorvoerpan', ['Doorvoerpan voor ventilatie', 'Vent pipe tile'], ['Dakpan met een kraag en een kap voor een ventilatie- of ontluchtingspijp. De pijp staat te lood op de dakhelling.', 'Tile with a collar and a cap for a ventilation or soil vent pipe. The pipe stands plumb on the roof pitch.'], [...PAN, MX, size('d', 'd', 'Diameter doorvoer', 'Diameter of the pipe'), PITCH, flag('vlak', 'Vlakke kap', 'Flat cap'), ...ZC, wide('lp', 'l_p', 'Pijp onder het dak', 'Pipe below the roof', 250, 80, 1000)],
    [TILE, pose('voet', { dx: 'mx' }), on('voet', boss('kraag', 'd')), plumb('pijp', { dx: 'mx', dy: 'yc', dz: 'zc' }, tube('buis', 'd', '-lp', 30, 'dark'), pose('vlakke-kap', { countX: 'if(vlak, 1, 0)' }, 'pijp-as'), on('vlakke-kap', post('deksel', [[30, 0], [30, 'd / 2 + 22'], [35, 'd / 2 + 30'], [43, 'd / 2 + 30'], [50, 'd / 2 + 24'], [55, 'd / 4'], [56, 0]], CLAY), range(6).map((i) => i * 60).map((g, i) => rods(`pootje-${i + 1}`, [[[`${Math.cos(g * RAD).toFixed(4)} * (d / 2 + 4)`, `${Math.sin(g * RAD).toFixed(4)} * (d / 2 + 4)`, -6], [`${Math.cos(g * RAD).toFixed(4)} * (d / 2 + 4)`, `${Math.sin(g * RAD).toFixed(4)} * (d / 2 + 4)`, 32]]], 12, 'dark', 6))),
      pose('ronde-kap', { countX: 'if(vlak, 0, 1)' }, 'pijp-as'), on('ronde-kap', tube('opzet', 'd + 14', -10, 70, CLAY, 6), post('kapje', [[70, 'd / 2 + 7'], [80, 'd / 2 + 34'], [96, 'd / 2 + 38'], [150, 'd / 2 + 26'], [180, 'd / 4 + 14'], [190, 0], [178, 0], [168, 'd / 4 + 6'], [142, 'd / 2 + 18'], [96, 'd / 2 + 28'], [84, 'd / 2 + 26'], [76, 'd / 2 + 2']].map(([z, r]) => [z, r]), CLAY), range(8).map((i) => i * 45).map((g, i) => rods(`stijl-${i + 1}`, [[[`${Math.cos(g * RAD).toFixed(4)} * (d / 2 + 4)`, `${Math.sin(g * RAD).toFixed(4)} * (d / 2 + 4)`, 66], [`${Math.cos(g * RAD).toFixed(4)} * (d / 2 + 4)`, `${Math.sin(g * RAD).toFixed(4)} * (d / 2 + 4)`, 160]]], 9, CLAY, 6))))],
    [...onTile(['Doorvoerpan', 'Vent pipe tile'], PIPES, ['kokerpan', 'ontluchtingspan', 'dakdoorvoer', 'kapje'], (m, d, cap) => ({ d, vlak: cap === 1 })), piece(['Doorvoerpan', 'Vent pipe tile'], { ...M.vauban, tile: { ...M.vauban.tile, width: 375, cover: 336 } }, { article: '8770', values: { mx: 206, d: 160, vlak: false }, aliases: ['kokerpan', 'dakdoorvoer'] }), piece(['Doorvoerpan', 'Vent pipe tile'], { ...M.leipan, tile: { ...M.leipan.tile, width: 340, cover: 340 } }, { article: '8961', values: { mx: 170, d: 100, vlak: true }, aliases: ['kokerpan', 'dakdoorvoer'] })].map((t) => ({ ...t, aliases: [...t.aliases, `Ø${t.values.d}`, `${t.values.d} mm`] })), { formulas: collarAt('d'), sources: [SRC.wb, SRC.mega, SRC.standard, SRC.romane, SRC.bmi, SRC.nelskamp], preview: 'sneldek' }),
  comp(ROOF(), 'doorvoerpan-rookgas', ['Doorvoerpan voor rookgas', 'Flue tile'], ['Dakpan met een rubber manchet voor een concentrische rookgasafvoer: rookgas door de binnenbuis en lucht door de ring.', 'Tile with a rubber sleeve for a concentric flue: flue gas through the inner pipe and air through the ring.'], [...PAN, MX, size('d', 'd', 'Diameter buitenbuis', 'Outer pipe diameter'), size('di', 'd_i', 'Diameter binnenbuis', 'Inner pipe diameter'), PITCH, ...ZC, wide('lp', 'l_p', 'Pijp onder het dak', 'Pipe below the roof', 400, 100, 2000), wide('hp', 'h_p', 'Pijp boven de kraag', 'Pipe above the collar', 550, 400, 1500)],
    [TILE, pose('voet', { dx: 'mx' }), on('voet', boss('kraag', 'd')), plumb('pijp', { dx: 'mx', dy: 'yc', dz: 'zc' }, post('manchet', [[-4, 'd / 2 + 1'], [-4, 'd / 2 + 16'], [10, 'd / 2 + 15'], ...range(3).flatMap((i) => [[12 + i * 14, `d / 2 + ${14 - i * 4}`], [24 + i * 14, `d / 2 + ${13 - i * 4}`]]), [56, 'd / 2 + 3'], [56, 'd / 2 + 1']], 'rubber'), tube('buitenbuis', 'd', '-lp', 'hp - 150', 'coated', 2), tube('binnenbuis', 'di', '-lp - 40', 'hp - 40', 'alu', 2), range(5).map((i) => post(`luchtring-${i + 1}`, [[`hp - ${150 - i * 14}`, 'di / 2 + 4'], [`hp - ${152 - i * 14}`, 'd / 2 + 8'], [`hp - ${147 - i * 14}`, 'd / 2 + 8'], [`hp - ${143 - i * 14}`, 'di / 2 + 4']], 'coated')), post('regenkraag', [['hp - 76', 'di / 2 + 1'], ['hp - 76', 'd / 2 + 10'], ['hp - 72', 'd / 2 + 10'], ['hp - 60', 'di / 2 + 5'], ['hp - 60', 'di / 2 + 1']], 'coated'), post('uitlaatkap', [['hp', 0], ['hp - 14', 'd / 2 + 4'], ['hp - 18', 'd / 2 + 4'], ['hp - 5', 0]].reverse(), 'coated'), range(4).map((i) => i * 90 + 45).map((g, i) => rods(`kapsteun-${i + 1}`, [[[`${Math.cos(g * RAD).toFixed(4)} * (di / 2 + 2)`, `${Math.sin(g * RAD).toFixed(4)} * (di / 2 + 2)`, 'hp - 62'], [`${Math.cos(g * RAD).toFixed(4)} * (di / 2 + 2)`, `${Math.sin(g * RAD).toFixed(4)} * (di / 2 + 2)`, 'hp - 8']]], 4, 'coated', 6)))],
    ['tdn18', 'holle', 'jura', 'alegra', 'sneldek', 'nelskamp'].flatMap((k) => [[60, 100], [80, 125]].map(([di, d]) => piece(['Rookgasdoorvoerpan', 'Flue tile'], M[k], { word: [`${di}/${d}`, `${di}/${d}`], id: `${di}-${d}`, values: { mx: middle(M[k]), d, di }, aliases: ['rookgaspan', 'cv-doorvoer', 'HR-doorvoer', `${di}/${d}`] }))), { formulas: collarAt('d'), sources: [SRC.nelskamp, SRC.bmi, SRC.wb], preview: 'sneldek-80-125' }),
  comp(ROOF(), 'antennepan', ['Antennepan', 'Aerial tile'], ['Dakpan met een getrapte rubber manchet waar een antennemast door het dak gaat.', 'Tile with a stepped rubber sleeve where an aerial mast goes through the roof.'], [...PAN, MX, wide('d', 'd', 'Diameter mast', 'Mast diameter', 48, 20, 70), PITCH, ...ZC, wide('hp', 'h_p', 'Mast boven de kraag', 'Mast above the collar', 700, 200, 3000), wide('lp', 'l_p', 'Mast onder het dak', 'Mast below the roof', 300, 50, 2000)],
    [TILE, pose('voet', { dx: 'mx' }), on('voet', boss('kraag', '90')), plumb('mast', { dx: 'mx', dy: 'yc', dz: 'zc' }, post('manchet', [[-4, 0], [-4, 58], [6, 58], ...range(5).flatMap((i) => [[8 + i * 17, `58 - ${i + 1} / 5 * (54 - d / 2)`], [23 + i * 17, `57 - ${i + 1} / 5 * (54 - d / 2)`]]), [96, 'd / 2 + 2'], [96, 0]], 'rubber'), can('mastbuis', '-lp', 'hp', 'd', 'zinc'), can('mastdop', 'hp', 'hp + 8', 'd + 6', 'black'))],
    onTile(['Antennepan', 'Aerial tile'], plainRows(['nelskamp', 'tdn18', 'holle', 'jura', 'alegra', 'sneldek', 'romane']), ['antennedoorvoer', 'mastdoorvoer']), { formulas: collarAt('90'), sources: [SRC.nelskamp, SRC.wb, SRC.bmi], preview: 'nelskamp-255x439' }),
  comp(ROOF(), 'kabeldoorvoerpan', ['Kabeldoorvoerpan', 'Cable entry tile'], ['Dakpan met een kap die naar de goot opent, voor kabels en leidingen van zonnepanelen en collectoren.', 'Tile with a hood that opens to the eaves, for cables and pipes of solar panels and collectors.'], [...PAN, MX, size('bv', 'b_v', 'Breedte kap', 'Width of the hood'), size('hv', 'h_v', 'Hoogte kap', 'Height of the hood'), whole('n', 'n', 'Aantal kabels', 'Number of cables', 2, 0, 4), wide('d', 'd', 'Diameter kabel', 'Cable diameter', 14, 5, 22)],
    [TILE, toFoot('kap', { dx: 'mx', dy: '0.78 * lat' }, scoop('kapje', { w: 'bv', hh: 'hv', L: '0.5 * lat' })), pose('kabels', { countX: 'n', stepX: 24, dx: 'mx - (n - 1) * 12' }), on('kabels', node('kabel', 'bar', { path: [['0.48 * lat', 't + hv * 0.42'], ['0.24 * lat', 't + hv * 0.42'], ['0.1 * lat', 'h + d'], [-60, 'h + d']], d: 'd', di: 0, r: 20, y: 0, count: 1, step: 0 }, { material: 'black', axis: 'y' }))],
    [['tdn44', '8958', 100, 50], ['tdn18', undefined, 100, 50], ['holle', undefined, 95, 50], ['jura', undefined, 110, 50], ['sneldek', undefined, 110, 55], ['nelskamp', undefined, 105, 60], ['vauban', undefined, 85, 45]].map(([k, article, bv, hv]) => piece(['Kabeldoorvoerpan', 'Cable entry tile'], M[k], { article, values: { mx: middle(M[k]), bv, hv }, aliases: ['solardoorvoerpan', 'leidingdoorvoerpan', 'zonnepanelen'] })), { sources: [SRC.stormpan, SRC.nelskamp, SRC.bmi], preview: 'sneldek' }),
  comp(ROOF('IfcCovering', 'glas'), 'glazen-dakpan', ['Glazen dakpan', 'Glass tile'], ['Doorzichtige dakpan van glas of kunststof die daglicht op een onbeschoten zolder brengt.', 'Transparent tile of glass or plastic that brings daylight into an unlined loft.'], PAN.map((p) => (p === KLEUR ? { name: 'stof', kind: 'choice', unit: '1', role: 'type', choices: ['glas', 'kunststof', 'kunststof'], names: T('Materiaal', 'Material') } : p)), [node('pan', 'roofTile', { lath: 'lat', material: 'stof' })],
    [['tdn44', 'kunststof', '6090104'], ['tdn993', 'kunststof'], ['holle', 'glas'], ['mega', 'glas'], ['nelskamp', 'kunststof'], ['sneldek', 'kunststof'], ['jura', 'glas'], ['alegra', 'glas'], ['tdn18', 'glas'], ['romane', 'glas']].map(([k, stof, article]) => { const t = piece(stof === 'glas' ? ['Glazen dakpan', 'Glass tile'] : ['Kunststof lichtpan', 'Plastic light tile'], M[k], { article, aliases: ['lichtpan', 'glaspan', 'transparante pan', 'acrylpan'] }); const { kleur, ...values } = t.values; return { ...t, values: { ...values, stof } }; }), { sources: [SRC.extra, SRC.nelskamp, SRC.bmi], colours: { pan: [0.72, 0.85, 0.87, 0.06] }, preview: 'oude-holle-451' }),
  comp(FIX('IfcCovering', 'keramiek', 350), 'dakhaakpan', ['Dakhaakpan', 'Tile with ladder hook'], ['Dakpan met een vaste haak voor een dakladder of een veiligheidslijn.', 'Tile with a fixed hook for a roof ladder or a safety line.'], [...PAN, MX], [TILE, pose('haak', { dx: 'mx', dy: '0.32 * lat', dz: 'h + 12' }), on('haak', strap('grondplaat', [[0, -4], [170, -4]], 5, 70, 'coated'), strap('haakband', eased([[165, 1], [70, 1], [15, 30], [-8, 72], [12, 118], [40, 128]], 24), 8, 34, 'coated'), [30, 140].map((y, i) => can(`bout-${i + 1}`, 1, 12, 16, 'steel', { dx: 24, dy: y })), can('steun', '-h - 8', -4, 30, 'coated', { dy: 85 }))],
    onTile(['Dakhaakpan', 'Tile with ladder hook'], plainRows(HOOKS), ['ladderhaakpan', 'dakladderhaak', 'veiligheidshaak']), { sources: [SRC.wb, SRC.bmi, SRC.nelskamp], preview: 'sneldek' }),
  comp(FIX('IfcCovering', 'kunststof', 350), 'sneeuwvangerpan', ['Sneeuwvangerpan', 'Snow guard tile'], ['Dakpan met een steun die een sneeuwrooster of een rondhout draagt.', 'Tile with a bracket that carries a snow grid or a round timber.'], [...PAN, MX, flag('hout', 'Met rondhout', 'With round timber'), wide('L', 'L', 'Lengte rooster of hout', 'Length of the grid or timber', 900, 400, 3000)],
    [TILE, pose('steun', { dx: 'mx', dy: '0.3 * lat', dz: 'h' }), on('steun', box('grondplaat', [-32, 32], [-20, 170], [-2, 4], 'coated'), can('voet', '-h', 0, 40, 'coated', { dy: 60 })), pose('roostersteun', { countX: 'if(hout, 0, 1)' }, 'steun'), on('roostersteun', sideways('steunplaat', [[[0, 4], [160, 4], [16, 205], [0, 205]]], -3, 6, 'coated'), ...[30, 110, 190].map((z, i) => rods(`regel-${i + 1}`, [[['-L / 2', -7, z], ['L / 2', -7, z]]], 8, 'zinc')), pose('spijlen', { countX: 'round(L / 60)', stepX: 'L / round(L / 60)', dx: '-L / 2 + L / round(L / 60) / 2' }, 'roostersteun'), on('spijlen', rods('spijl', [[[0, -14, 14], [0, -14, 204]]], 6, 'zinc', 6))),
      pose('houtsteun', { countX: 'if(hout, 1, 0)' }, 'steun'), on('houtsteun', strap('beugel', eased([[150, 5], [118, 30], [128, 95], [74, 142], [16, 118], [2, 62], [22, 5]], 24), 7, 40, 'coated'), rods('rondhout', [[['-L / 2', 66, 76], ['L / 2', 66, 76]]], 110, WOOD, 20))],
    HOOKS.flatMap((k) => [['rooster', 'grid', false], ['rondhout', 'round timber', true]].map(([nl, en, hout]) => piece(['Sneeuwvangerpan', 'Snow guard tile'], M[k], { word: [nl, en], id: nl, values: { mx: middle(M[k]), hout }, aliases: ['sneeuwvangpan', 'sneeuwstop', 'sneeuwrooster'] }))), { sources: [SRC.nelskamp, SRC.bmi, SRC.wb], preview: 'sneldek-rooster' }),
  comp(FIX('IfcCovering', 'kunststof', 350), 'treepan', ['Treepan', 'Step tile'], ['Dakpan met een vlakke trede, waarop de schoorsteenveger of installateur kan staan.', 'Tile with a level tread, on which the chimney sweep or fitter can stand.'], [...PAN, MX, PITCH, size('bv', 'b_t', 'Breedte trede', 'Width of the tread')],
    [TILE, pose('stap', { dx: 'mx', dy: '0.72 * lat', dz: 't' }), on('stap', sideways('trede', [[[0, 0], ['-150 * cos(helling)', '150 * sin(helling)'], ['-150 * cos(helling) - 14', '150 * sin(helling) - 6'], ['-150 * cos(helling) - 34', '-t']]], '-bv / 2', 'bv', CLAY), range(5).map((i) => sideways(`antislip-${i + 1}`, [[[`-${22 + i * 27} * cos(helling)`, `${22 + i * 27} * sin(helling) - 1`], [`-${22 + i * 27} * cos(helling) + 5 * sin(helling)`, `${22 + i * 27} * sin(helling) + 5 * cos(helling)`], [`-${32 + i * 27} * cos(helling) + 5 * sin(helling)`, `${32 + i * 27} * sin(helling) + 5 * cos(helling)`], [`-${32 + i * 27} * cos(helling)`, `${32 + i * 27} * sin(helling) - 1`]]], '6 - bv / 2', 'bv - 12', 'dark')))],
    onTile(['Treepan', 'Step tile'], plainRows(HOOKS), ['trappan', 'veiligheidstredepan', 'dakstap', 'schoorsteenvegerpan'], ({ tile }) => ({ bv: Math.round(Math.min(tile.cover * 0.72, 190)) })), { sources: [SRC.nelskamp, SRC.wb, SRC.bmi], preview: 'nelskamp-255x439' }),
  comp(FIX('IfcCovering', 'metaal-aluminium', 350), 'zonnepaneelpan', ['Dakpan met haak voor zonnepanelen', 'Tile with solar hook'], ['Dakpan met een montagehaak, en als u wilt een stuk rail, waarop zonnepanelen worden vastgezet.', 'Tile with a mounting hook, and if wanted a length of rail, to which solar panels are fixed.'], [...PAN, MX, whole('rail', 'n_r', 'Rail erbij (0 of 1)', 'With rail (0 or 1)', 1, 0, 1), wide('L', 'L', 'Lengte rail', 'Length of the rail', 700, 200, 6000)],
    [TILE, pose('haak', { dx: 'mx', dy: '0.3 * lat', dz: 'h' }), on('haak', box('grondplaat', [-45, 45], [-10, 150], [-3, 3], 'alu'), can('voet', '-h', 0, 50, 'alu', { dy: 70 }), strap('haakband', eased([[120, 3], [20, 3], [20, 66], [70, 66]].map(([y, z]) => [y, z + 0]), 9), 6, 44, 'steel'), [40, 100].map((y, i) => can(`bout-${i + 1}`, 3, 14, 16, 'steel', { dx: 32, dy: y })), can('railbout', 60, 80, 15, 'steel', { dy: 46 })), pose('railstuk', { countX: 'rail' }, 'haak'), on('railstuk', prismRail())],
    onTile(['Zonnepaneelpan', 'Solar hook tile'], plainRows(HOOKS), ['solardragerpan', 'zonnepaneelhaak', 'montagehaak', 'PV-dakhaak']), { sources: [SRC.nelskamp, SRC.wb, SRC.bmi], preview: 'nelskamp-255x439' }),
];
/** A rail of extruded aluminium with a slot on top. */
function prismRail() {
  return sideways('rail', [[[26, 72], [66, 72], [66, 112], [52, 112], [52, 108], [62, 108], [62, 76], [30, 76], [30, 108], [40, 108], [40, 112], [26, 112]]], '-L / 2', 'L', 'alu');
}

// --- Loose accessories on the roof -------------------------------------------------------------
const [B, D, H, L] = [size('b', 'b', 'Breedte', 'Width'), size('d', 'd', 'Diepte', 'Depth'), size('h', 'h', 'Hoogte', 'Height'), size('l', 'l', 'Lengte', 'Length')];
const simple = ([nl, en], label, values, words = [], id, product) => ({ ...type(`${nl} ${label[0]}`, `${en} ${label[1] ?? label[0]}`, values, [...words, ...(product ? product : [])], id ?? label[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')), ...(product ? { product: { manufacturer: product[0], article: product[1] } } : {}) });
const LONG = (v, a, b) => wide('L', 'L', 'Lengte', 'Length', v, a, b);
const ACC = [
  comp(FIX('IfcDiscreteAccessory', 'staal-thermisch-verzinkt'), 'ladderhaak-dak', ['Ladderhaak voor pannendak', 'Ladder hook for tiled roof'], ['Haak die op een spoor of rachel wordt geschroefd, tussen twee rijen pannen door komt en een dakladder draagt.', 'Hook that is screwed to a rafter or batten, comes out between two rows of tiles and carries a roof ladder.'], [L, B, size('t', 't', 'Dikte', 'Thickness'), H], [node('haakband', 'typeParts', {}, { material: 'zinc' }), box('montageplaat', ['-b / 2 - 25', 'b / 2 + 25'], ['0.74 * l', '0.98 * l'], ['-4', 0], 'zinc'), both((s, i) => both((q, k) => can(`schroef-${2 * i + k + 1}`, 0, 5, 14, 'steel', { dx: `${s} * (b / 2 + 14)`, dy: q > 0 ? '0.93 * l' : '0.79 * l' })))],
    [[430, 30, 8, 190], [400, 25, 6, 150], [500, 30, 8, 190], [350, 40, 5, 130]].map(([l, b, t, h]) => ({ ...simple(['Ladderhaak', 'Ladder hook'], [`${b} x ${t} x ${l}`], { l, b, t, h }, ['dakhaak', 'dakladderhaak', 'veiligheidsdakhaak', `${b}x${t}x${l}`]), shape: { parts: [side('1', shellNumbers(eased([[l, 0], [0.62 * l, 0], [0.55 * l, 34], [0.3 * l, 38], [0.14 * l, 62], [0.03 * l, h * 0.62], [0.06 * l, h - 6], [0.16 * l, h]], 26), -t), -b / 2, b / 2)] } })), OURS),
  comp(FIX('IfcDiscreteAccessory', 'staal-thermisch-verzinkt'), 'sneeuwhek-dak', ['Sneeuwhek voor pannendak', 'Snow guard for tiled roof'], ['Rooster, buizen of een rondhout langs de goot op steunen, dat sneeuw op het dak houdt.', 'Grid, tubes or a round timber along the eaves on brackets, which holds snow on the roof.'], [H, whole('soort', 's', 'Rooster 1, buizen 2, rondhout 3', 'Grid 1, tubes 2, timber 3', 1, 1, 3), LONG(3000, 600, 12000), size('a', 'a', 'Grootste afstand steunen', 'Largest bracket spacing'), { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'computed', names: T('Aantal steunen', 'Number of brackets') }].map((p) => (p.name === 'soort' ? { ...p, role: 'fixed', default: undefined } : p)),
    [pose('steunen', { countX: 'n', stepX: '(L - 200) / (n - 1)', dx: '100 - L / 2' }), on('steunen', strap('steunband', eased([[330, -14], [324, 10], [0, 6]], 5), 6, 32, 'zinc'), sideways('steunplaat', [[[0, 10], [150, 10], [14, 'h'], [0, 'h']]], -3, 6, 'zinc')),
      pose('rooster', { countX: 'if(soort == 1, 1, 0)' }), on('rooster', ...[0.12, 0.5, 0.92].map((k, i) => rods(`regel-${i + 1}`, [[['-L / 2', -8, `${k} * h`], ['L / 2', -8, `${k} * h`]]], 10, 'zinc', 8)), pose('spijlen', { countX: 'round(L / 60)', stepX: 'L / round(L / 60)', dx: '-L / 2 + L / round(L / 60) / 2' }, 'rooster'), on('spijlen', rods('spijl', [[[0, -16, 12], [0, -16, 'h']]], 6, 'zinc', 6))),
      pose('buizen', { countX: 'if(soort == 2, 1, 0)' }), on('buizen', ...[0.35, 0.8].map((k, i) => node(`buis-${i + 1}`, 'bar', { path: [['-L / 2', `${k} * h`], ['L / 2', `${k} * h`]], d: 32, di: 27, r: 0, y: 14, count: 1, step: 0 }, { material: 'zinc' }))),
      pose('hout', { countX: 'if(soort == 3, 1, 0)' }), on('hout', rods('rondhout', [[['-L / 2', '-0.35 * h', '0.42 * h'], ['L / 2', '-0.35 * h', '0.42 * h']]], '0.66 * h', WOOD, 20))],
    [[200, 1, 'rooster', 'grid'], [150, 1, 'rooster', 'grid'], [250, 1, 'rooster', 'grid'], [200, 2, 'twee buizen', 'two tubes'], [250, 2, 'twee buizen', 'two tubes'], [180, 3, 'rondhout', 'round timber'], [210, 3, 'rondhout', 'round timber']].map(([h, soort, nl, en]) => simple(['Sneeuwhek', 'Snow guard'], [`${nl}, hoogte ${h}`, `${en}, height ${h}`], { h, soort, a: 700 }, ['sneeuwvanger', 'sneeuwvanghek', 'sneeuwrooster', 'sneeuwstop'])), { formulas: [{ parameter: 'n', expression: 'max(2, round((L - 200) / a + 0.49) + 1)' }], sources: [SRC.own], note: `${OWN} ${say('Roosters zijn meestal 3 m lang; het aantal steunen volgt uit de sneeuwbelasting.', 'Grids are usually 3 m long; the number of brackets follows from the snow load.')}` }),
  comp(FIX('IfcDiscreteAccessory', 'staal-thermisch-verzinkt'), 'looprooster-dak', ['Looprooster voor pannendak', 'Walkway for tiled roof'], ['Vlak loopvlak op twee verstelbare steunen, voor de weg naar de schoorsteen.', 'Level walkway on two adjustable brackets, for the way to the chimney.'], [L, B, PITCH],
    [plumb('vlak', { dz: 'b / 2 * sin(helling) + 95' }, both((s, i) => box(`langsrand-${i + 1}`, ['-l / 2', 'l / 2'], s > 0 ? ['b / 2 - 3', 'b / 2'] : ['-b / 2', '3 - b / 2'], [0, 30], 'zinc')), both((s, i) => box(`kopse-rand-${i + 1}`, s > 0 ? ['l / 2 - 3', 'l / 2'] : ['-l / 2', '3 - l / 2'], ['3 - b / 2', 'b / 2 - 3'], [0, 30], 'zinc')), pose('draagstaven', { countX: 'round(l / 34) - 1', stepX: 'l / round(l / 34)', dx: 'l / round(l / 34) - l / 2' }, 'vlak-as'), on('draagstaven', box('draagstaaf', [-1.5, 1.5], ['3 - b / 2', 'b / 2 - 3'], [4, 29], 'zinc')), pose('dwarsstaven', { countY: 'round(b / 40) - 1', stepY: 'b / round(b / 40)', dy: 'b / round(b / 40) - b / 2' }, 'vlak-as'), on('dwarsstaven', box('dwarsstaaf', ['3 - l / 2', 'l / 2 - 3'], [-2, 2], [22, 28], 'zinc'))),
      both((s, i) => [pose(`steun-${i + 1}`, { dx: `${s} * (l / 2 - 90)` }), on(`steun-${i + 1}`, strap(`grondstrip-${i + 1}`, [[-170, 40], [230, 40]], 5, 40, 'zinc'), rods(`schoor-${i + 1}`, [[[0, '-b / 2 * cos(helling) + 10', 44], [0, '-b / 2 * cos(helling) + 10', 'b * sin(helling) + 92']], [[0, 'b / 2 * cos(helling) - 10', 44], [0, 'b / 2 * cos(helling) - 10', 96]], [[0, '-b / 2 * cos(helling) + 10', 'b * sin(helling) + 90'], [0, 'b / 2 * cos(helling) - 10', 93]]], 16, 'zinc', 4), strap(`haak-${i + 1}`, eased([[230, 36], [285, 30], [292, -8], [280, -20]], 10), 6, 32, 'zinc'))])],
    [[400, 250, 'Nelskamp'], [800, 250, 'Nelskamp'], [600, 250], [1200, 250], [2000, 250], [3000, 250], [800, 350], [1200, 350]].map(([l, b, maker]) => simple(['Looprooster', 'Walkway'], [`${b} x ${l}`], { l, b }, ['loopplank', 'loopbrug', 'dakstap', 'schoorsteenvegerstap', `${b}x${l}`, ...(maker ? [maker] : [])])), { sources: [SRC.nelskamp, SRC.own], note: `${REST} ${say('Nominale maten van het loopvlak; de steunen en de staven zijn vereenvoudigd getekend.', 'Nominal sizes of the tread; the brackets and bars are drawn in a simple way.')}`, preview: '250-x-800' }),
];

// --- Ornaments ---------------------------------------------------------------------------------
/** A smooth line through points. */
const flowing = (points, n = 5) => points.slice(1).flatMap((p, i) => { const [a, b, c] = [points[Math.max(0, i - 1)], points[i], points[Math.min(points.length - 1, i + 2)]]; return range(n).map((k) => (k + 1) / n).map((u) => [0, 1].map((d) => r3(0.5 * (2 * b[d] + (p[d] - a[d]) * u + (2 * a[d] - 5 * b[d] + 4 * p[d] - c[d]) * u * u + (3 * b[d] - a[d] - 3 * p[d] + c[d]) * u ** 3)))); });
/** A half section through points [height, radius] as parts of the whole height and the whole width. */
const vase = (id, points, paint) => post(id, points.map(([z, r]) => [`${z} * h`, `${r} * d`]), paint);
const DIA = size('d', 'd', 'Doorsnede', 'Diameter');
const PIRON = [{ ...whole('vorm', 'v', 'Vlam 1, bol 2, pinakel 3', 'Flame 1, ball 2, spire 3', 1, 1, 3), role: 'fixed', default: undefined }];
const shown = (id, when, part) => [pose(`${id}-stand`, { countX: `if(${when}, 1, 0)` }), on(`${id}-stand`, part)];
const COCK = [[-250, 150], [-210, 60], [-150, 20], [-90, 0], [-20, -10], [20, -40], [40, -40], [36, -8], [90, 20], [140, 70], [170, 130], [182, 180], [230, 178], [262, 190], [236, 206], [232, 232], [210, 262], [186, 268], [170, 254], [150, 262], [132, 244], [118, 200], [90, 150], [40, 122], [-20, 118], [-70, 140], [-96, 190], [-90, 250], [-120, 300], [-170, 318], [-214, 296], [-190, 286], [-160, 260], [-196, 262], [-236, 236], [-204, 226], [-172, 200], [-214, 196]];
const ORN = [
  comp(ROOF(), 'piron', ['Piron', 'Finial'], ['Keramische bekroning op een broekstuk of op de punt van een dak.', 'Clay finial on a ridge hood or on the point of a roof.'], [H, DIA, ...PIRON, KLEUR], [
    shown('vlam', 'vorm == 1', vase('vlamvorm', [[0, 0], [0, 0.5], [0.03, 0.5], ...flowing([[0.03, 0.5], [0.06, 0.4], [0.12, 0.29], [0.24, 0.24], [0.42, 0.26]]), [0.44, 0.3], [0.47, 0.3], [0.485, 0.27], ...flowing([[0.49, 0.27], [0.54, 0.38], [0.61, 0.47], [0.68, 0.495], [0.75, 0.45], [0.83, 0.31], [0.89, 0.19], [0.94, 0.11], [0.985, 0.06]]), [1, 0]], CLAY)),
    shown('bol', 'vorm == 2', vase('bolvorm', [[0, 0], [0, 0.48], [0.03, 0.48], ...flowing([[0.03, 0.48], [0.07, 0.36], [0.14, 0.27], [0.28, 0.21], [0.44, 0.21], [0.5, 0.24]]), [0.52, 0.27], [0.545, 0.27], ...range(24).map((i) => ((i - 9.6) * Math.PI) / 30).map((a) => [r2(0.775 + 0.225 * Math.sin(a)), r2(0.5 * Math.cos(a))]).filter(([z]) => z > 0.56 && z < 0.985), [0.99, 0.13], [1, 0]], CLAY)),
    shown('pinakel', 'vorm == 3', vase('pinakelvorm', [[0, 0], [0, 0.5], [0.04, 0.5], [0.07, 0.42], [0.1, 0.42], [0.13, 0.3], [0.3, 0.24], [0.33, 0.34], [0.37, 0.4], [0.41, 0.34], [0.44, 0.2], [0.62, 0.13], [0.65, 0.2], [0.69, 0.23], [0.73, 0.18], [0.76, 0.09], [0.97, 0.02], [1, 0]], CLAY))],
    [[470, 175, 1, '5900', ' nr. 1'], [445, 210, 2, '5910', ' nr. 2'], [320, 125, 1, '5930', ' nr. 4'], [600, 180, 3], [800, 240, 3], [600, 220, 1], [600, 280, 2]].map(([h, d, vorm, article, nr = '']) => simple(['Piron', 'Finial'], [`${['vlam', 'bol', 'pinakel'][vorm - 1]}${nr}, hoogte ${h}`, `${['flame', 'ball', 'spire'][vorm - 1]}${nr.replace('nr.', 'no.')}, height ${h}`], { h, d, vorm, kleur: COLOURS[0] }, ['pinakel', 'dakornament', 'topgevelornament', 'daksieraad'], undefined, article ? [KOR, article] : undefined)), { sources: [SRC.datura], note: NOTE }),
  comp(ROOF('IfcDiscreteAccessory', 'hout-loof'), 'makelaar-dak', ['Makelaar', 'Gable finial post'], ['Houten sierstijl in de top van een gevel, waar de windveren tegenaan komen, met een punt boven en een druppel onder.', 'Timber post in the top of a gable, where the bargeboards meet, with a point above and a drop below.'], [H, size('b', 'b', 'Dikte', 'Thickness'), { ...whole('vorm', 'v', 'Punt 1, bol 2', 'Point 1, ball 2', 1, 1, 2), role: 'fixed', default: undefined }], [
    box('stijl', ['-b / 2', 'b / 2'], ['-b / 2', 'b / 2'], ['0.16 * h', '0.76 * h'], 'white'), box('kraal-1', ['-b / 2 - 8', 'b / 2 + 8'], ['-b / 2 - 8', 'b / 2 + 8'], ['0.7 * h', '0.72 * h'], 'white'), box('kraal-2', ['-b / 2 - 8', 'b / 2 + 8'], ['-b / 2 - 8', 'b / 2 + 8'], ['0.19 * h', '0.205 * h'], 'white'),
    loft('druppel', [ring(0, 5, -5, 10), ring('0.02 * h', '0.2 * b', '-0.2 * b', '0.4 * b'), ring('0.055 * h', '0.38 * b', '-0.38 * b', '0.76 * b'), ring('0.09 * h', '0.34 * b', '-0.34 * b', '0.68 * b'), ring('0.115 * h', '0.24 * b', '-0.24 * b', '0.48 * b'), ring('0.13 * h', '0.3 * b', '-0.3 * b', '0.6 * b', 3), ring('0.16 * h', 'b / 2', '-b / 2', 'b', 16)], 'white'),
    shown('punt', 'vorm == 1', loft('puntvorm', [ring('0.76 * h', '0.5 * b', '-0.5 * b', 'b', 24), ring('0.79 * h', '0.5 * b + 10', '-0.5 * b - 10', 'b + 20', 24), ring('0.8 * h', '0.5 * b + 10', '-0.5 * b - 10', 'b + 20', 24), ring('h', 3, -3, 6, 24)], 'white')), shown('kogel', 'vorm == 2', post('kogelvorm', [['0.76 * h', 0], ['0.76 * h', '0.5 * b'], ['0.78 * h', '0.5 * b'], ['0.8 * h', '0.22 * b'], ...range(9).map((i) => ((i - 2.6) * Math.PI) / 13).map((a) => [`h - 0.62 * b + ${(0.62 * Math.sin(a)).toFixed(4)} * b`, `${(0.62 * Math.cos(a)).toFixed(4)} * b`]), ['h', 0]], 'white'))],
    [[1200, 90, 1], [1500, 90, 1], [1800, 115, 1], [2400, 140, 1], [1200, 90, 2], [1500, 115, 2]].map(([h, b, vorm]) => simple(['Makelaar', 'Gable finial post'], [`${b} x ${b} x ${h}, ${['punt', 'bol'][vorm - 1]}`, `${b} x ${b} x ${h}, ${['point', 'ball'][vorm - 1]}`], { h, b, vorm }, ['geveltop', 'topgevelornament', 'windveer', 'uilenbord', `${b}x${b}x${h}`])), OURS),
  comp(ROOF('IfcDiscreteAccessory', 'metaal-koper'), 'windhaan', ['Windhaan', 'Weathercock'], ['Draaibare haan op een stang met windwijzers, boven op een nok of een torenspits.', 'Turning cock on a rod with the points of the compass, on top of a ridge or a spire.'], [H, B, slope('draai', 'psi', 'Stand van de haan', 'Direction of the cock', 0, 0, 180)], [
    can('stang', 0, 'h - 0.62 * b', 18, 'iron'), post('voet', [[0, 0], [0, 50], [8, 50], [14, 24], [60, 14], [60, 0]], 'iron'), post('bol', range(11).map((i) => ((i - 5) * Math.PI) / 10).map((a) => [`0.3 * h + ${(0.09 * Math.sin(a)).toFixed(4)} * b`, `${Math.max(0, 0.09 * Math.cos(a)).toFixed(4)} * b`]), 'brass'), rods('windkruis', [[['-0.42 * b', 0, '0.44 * h'], ['0.42 * b', 0, '0.44 * h']], [[0, '-0.42 * b', '0.44 * h'], [0, '0.42 * b', '0.44 * h']]], 10, 'iron', 8), [0, 90, 180, 270].map((g, i) => [pose(`wijzer-${i + 1}`, { swing: g }), on(`wijzer-${i + 1}`, facing(`letterplaat-${i + 1}`, [[['0.38 * b', '0.44 * h + 6'], ['0.38 * b + 44', '0.44 * h + 6'], ['0.38 * b + 44', '0.44 * h + 62'], ['0.38 * b', '0.44 * h + 62']], [['0.38 * b + 12', '0.44 * h + 18'], ['0.38 * b + 12', '0.44 * h + 50'], ['0.38 * b + 32', '0.44 * h + 50'], ['0.38 * b + 32', '0.44 * h + 18']]], -2, 4, 'brass'))]),
    pose('haan', { swing: 'draai' }), on('haan', facing('haanplaat', [COCK.map(([x, z]) => [`${r2(x / 500)} * b`, `h - 0.62 * b + ${r2((z + 40) / 500)} * b`])], -2, 4, 'brass'), can('lager', 'h - 0.66 * b', 'h - 0.52 * b', 24, 'iron')),
  ], [[900, 350], [1200, 450], [1500, 600], [2000, 800], [2500, 1000]].map(([h, b]) => simple(['Windhaan', 'Weathercock'], [`${b} x ${h}`], { h, b }, ['weerhaan', 'windwijzer', 'torenhaan', 'dakhaan', `${b}x${h}`])), OURS),
];

// --- Fixings, battens and flashings ------------------------------------------------------------
const wire = (id, points, d, paint) => rods(id, points.slice(1).map((p, i) => [points[i], p]), d, paint, 8);
const BATTENS = [[21, 48, 'BMI Monier'], [24, 38, 'BMI Monier'], [30, 52, 'BMI Monier'], [24, 32, KOR], [27, 40, KOR], [22, 50], [25, 50], [30, 50], [38, 50], [40, 60], [22, 48], [30, 48]];
const timber = (id, name, text, rows, words, more) => comp(ROOF('IfcMember', 'hout-vuren', 300), id, name, text, [H, B, LONG(more.L, 100, 6000), { ...whole('n', 'n', 'Aantal latten', 'Number of battens', 1, 1, 40) }, wide('a', 'a', 'Hart op hart', 'Centre to centre', more.a, 60, 1200)], [pose('rij', { countY: 'n', stepY: 'a' }), on('rij', prism(id === 'tengel-dak' ? 'tengel' : 'lat', [[['1.5 - b / 2', 0], ['b / 2 - 1.5', 0], ['b / 2', 1.5], ['b / 2', 'h - 1.5'], ['b / 2 - 1.5', 'h'], ['1.5 - b / 2', 'h'], ['-b / 2', 'h - 1.5'], ['-b / 2', 1.5]]], '-L / 2', 'L', 'pine', 0, 'h / 2'))],
  rows.map(([h, b, maker]) => simple(name, [`${h} x ${b}`], { h, b }, [...words, `${h}x${b}`, ...(maker ? [maker] : [])])), more);
const FIXINGS = [
  comp(FIX('IfcMechanicalFastener'), 'panhaak-zijdelings', ['Panhaak, zijdelings', 'Side tile clip'], ['Haak van roestvast draad die de wel van een dakpan aan de zijkant grijpt en achter de panlat haakt.', 'Clip of stainless wire that grips the side of a tile and hooks behind the batten.'], [H, B, size('hl', 'h_l', 'Hoogte panlat', 'Batten height'), size('d', 'd', 'Draaddikte', 'Wire thickness')], [
    wire('haakdraad', [[0, 'b + 4', '-hl - 2'], [0, 'b + 4', '4 - hl / 2'], [0, 'b + 4', '-hl - 2']], 'd', 'chrome'), wire('panhaak', [[0, 8, '-hl - 3'], [0, 'b + 3', '-hl - 3'], [0, 'b + 3', 4], [0, 0, 12], [0, -14, 'h - 14'], [0, -14, 'h'], [18, -14, 'h + 3'], [26, -14, 'h - 8']], 'd', 'chrome')],
    [[32, 24, 55, 3, 'Stormpan 44, 993 en Vario 18', 'Stormpan 44, 993 and Vario 18', '6060162'], [32, 24, 50, 3, 'Datura en Mega', 'Datura and Mega', '6060162'], [32, 24, 70, 3, 'Vlaamse Pan 401', 'Vlaamse Pan 401', '6060164'], [32, 24, 80, 3, 'Oude Pottelbergse Pan 451', 'Oude Pottelbergse Pan 451', '6060111'], [32, 24, 72, 3, 'VHV en Tradiva', 'VHV and Tradiva', '6060161'], [32, 24, 75, 3, 'OVH Klassiek', 'OVH Klassiek', '6060109'], [32, 24, 64, 3, 'Alegra 10', 'Alegra 10', '6060184'], [32, 24, 46, 3, 'Vauban', 'Vauban', '6060198'], [40, 27, 60, 3, 'zware lat', 'heavy batten'], [48, 21, 62, 3.5, 'betonpan', 'concrete tile'], [38, 24, 62, 3.5, 'betonpan', 'concrete tile']].map(([b, hl, h, d, nl, en, art]) => simple(['Panhaak', 'Tile clip'], [`${nl}, lat ${hl} x ${b}`, `${en}, batten ${hl} x ${b}`], { h, b, hl, d }, ['stormhaak', 'zijpanhaak', 'twintikker', 'tikpanhaak', 'euro-panhaak', `${hl}x${b}`], undefined, art ? [KOR, art] : undefined)), { sources: [SRC.extra, SRC.bmi], note: `${say('De maten van de lat komen van de fabrikant; de vorm en de maten van de haak zijn een eigen voorbeeld.', 'The batten sizes come from the maker; the shape and the sizes of the clip are our own example.')} ${BRANDS}` }),
  comp(FIX('IfcMechanicalFastener', 'metaal-aluminium'), 'nokvorsthaak', ['Nokvorsthaak', 'Ridge clip'], ['Klem van aluminium die op de ruiter wordt geschroefd en het einde van een vorst vasthoudt.', 'Aluminium clip that is screwed to the ridge batten and holds the end of a ridge tile.'], [L, B, H, size('t', 't', 'Dikte', 'Thickness'), { ...KLEUR, choices: ['metaal-aluminium', 'staal-rvs', 'metaal-koper'], names: T('Materiaal', 'Material') }], [
    sideways('klem', [[[0, 0], ['0.62 * l', 0], ['0.62 * l + 8', 'h - 8'], ['l - 6', 'h - 6'], ['l', 'h + 8'], ['l - t', 'h + 8'], ['l - 8', 'h - 6 + t'], ['0.62 * l + 8 - t', 'h - 6 + t'], ['0.62 * l - t', 't'], [0, 't']]], '-b / 2', 'b', CLAY), can('schroefkop', 't', 't + 3.5', 13, 'steel', { dy: '0.2 * l' }), can('schroefsteel', -60, 't', 4.5, 'steel', { dy: '0.2 * l' }), post('ring', [['t', 3], ['t', 9], ['t + 1.5', 9], ['t + 1.5', 3]], 'rubber', { dy: '0.2 * l' })],
    [[90, 25, 22, 2, 'halfronde vorst', 'half-round ridge', 'metaal-aluminium', '6060019'], [80, 20, 18, 2, 'hoekkepervorst', 'hip tile', 'metaal-aluminium'], [100, 25, 26, 2, 'hoekige vorst', 'angular ridge', 'metaal-aluminium', '6060085'], [110, 30, 30, 2, 'betonvorst', 'concrete ridge', 'staal-rvs'], [90, 25, 22, 1.5, 'halfronde vorst, koper', 'half-round ridge, copper', 'metaal-koper']].map(([l, b, h, t, nl, en, kleur, art]) => simple(['Nokvorsthaak', 'Ridge clip'], [nl, en], { l, b, h, t, kleur }, ['vorstklem', 'vorsthaak', 'noordboomhaak'], undefined, art ? [KOR, art] : undefined)), { sources: [SRC.extra], note: `${OWN} ${say('De artikelnummers wijzen de klem bij die vorst aan.', 'The article numbers point to the clip for that ridge tile.')}` }),
  comp(FIX('IfcDiscreteAccessory', 'staal-thermisch-verzinkt'), 'ruiterbeugel', ['Ruiterbeugel', 'Ridge batten bracket'], ['Beugel op de bovenste latten of de nokgording die de ruiter onder de vorsten draagt; in hoogte te verstellen.', 'Bracket on the top battens or ridge purlin that carries the ridge batten; its height can be adjusted.'], [size('br', 'b_r', 'Breedte ruiter', 'Width of the ridge batten'), wide('hs', 'h_s', 'Hoogte', 'Height', 80, 40, 220), slope('helling', 'alpha', 'Dakhelling', 'Roof pitch', 40, 15, 60), size('b', 'b', 'Breedte strip', 'Width of the strip'), whole('lat', 'n', 'Ruiter tekenen (0 of 1)', 'Draw the batten (0 or 1)', 1, 0, 1)], [
    sideways('bak', [[['-br / 2 - 2', 'hs'], ['br / 2 + 2', 'hs'], ['br / 2 + 2', 'hs + 34'], ['br / 2', 'hs + 34'], ['br / 2', 'hs + 2'], ['-br / 2', 'hs + 2'], ['-br / 2', 'hs + 34'], ['-br / 2 - 2', 'hs + 34']]], '-b / 2', 'b', 'zinc'), can('stelbout', 6, 'hs', 10, 'zinc'), post('stelmoer', [['hs - 14', 0], ['hs - 14', 9], ['hs - 5', 9], ['hs - 5', 0]], 'steel'),
    both((s, i) => sideways(`been-${i + 1}`, [[[0, 14], [`${s} * 130 * cos(helling)`, '14 - 130 * sin(helling)'], [`${s} * 130 * cos(helling)`, '16.5 - 130 * sin(helling)'], [0, 16.5 + 0.1 * i]].slice()].map((l) => (s > 0 ? [l[0], l[1], l[2], l[3]].reverse() : l)).map((l) => (s > 0 ? l.reverse().reverse() : l)), '-b / 2', 'b', 'zinc')),
    pose('ruiterstuk', { countX: 'lat' }), on('ruiterstuk', box('ruiter', [-150, 150], ['-br / 2', 'br / 2'], ['hs + 2', 'hs + 52'], 'pine'))],
    [[30, 40, KOR], [38, 40], [40, 40], [48, 40], [50, 40]].map(([br, b, maker]) => simple(['Ruiterbeugel', 'Ridge batten bracket'], [`voor ruiter ${br} mm`, `for batten ${br} mm`], { br, b }, ['nokruiter', 'ruitersteun', 'noklathouder', 'verstelbare nokruiter', `${br} mm`, ...(maker ? [maker] : [])])), { sources: [SRC.extra], note: `${say('De breedte van 30 mm komt van de fabrikant; de andere maten zijn een eigen voorbeeld.', 'The width of 30 mm comes from the maker; the other sizes are our own example.')} ${BRANDS}` }),
  comp(ROOF('IfcCovering', 'metaal-aluminium', 300), 'ondervorst', ['Ventilerende ondervorst', 'Ventilated ridge roll'], ['Rol over de ruiter met geplooide flappen die op de pannen kleven: houdt regen en stuifsneeuw buiten en laat de nok ventileren.', 'Roll over the ridge batten with pleated flaps that stick to the tiles: keeps out rain and drifting snow and lets the ridge breathe.'], [B, LONG(1000, 200, 5000), slope('helling', 'alpha', 'Dakhelling', 'Roof pitch', 40, 15, 60), size('gaas', 'b_g', 'Breedte ventilerend deel', 'Width of the ventilated part')], (() => {
    const flap = '(b - gaas) / 2';
    const fold = [['gaas / 2', 0], ['gaas / 2', 1.5]];
    return [sideways('gaasrug', [[[-22, 0], [22, 0], [22, 1.6], [-22, 1.6]]], '-L / 2', 'L', 'black'),
      both((s, i) => [pose(`flap-${i + 1}`, { lean: '-helling', swing: 90 * s, dy: 21 * s }), on(`flap-${i + 1}`, box(`gaasstrook-${i + 1}`, [0, 'gaas / 2 - 20'], ['-L / 2', 'L / 2'], [0, 1.6], 'black'), pose(`plooien-${i + 1}`, { countY: 'round(L / 12)', stepY: 'L / round(L / 12)', dy: 'L / round(L / 12) / 2 - L / 2' }, `flap-${i + 1}`), on(`plooien-${i + 1}`, box(`plooi-${i + 1}`, ['gaas / 2 - 24', `gaas / 2 - 20 + ${flap}`], [-3.4, 3.4], [0, 4], 'cloak'), box(`vlak-${i + 1}`, ['gaas / 2 - 24', `gaas / 2 - 20 + ${flap}`], ['-L / round(L / 12) / 2', 'L / round(L / 12) / 2'], [-0.6, 0.9], 'cloak')), box(`kleefstrook-${i + 1}`, [`gaas / 2 - 44 + ${flap}`, `gaas / 2 - 22 + ${flap}`], ['-L / 2', 'L / 2'], [-3, -0.6], 'black'))])].concat(fold.length ? [] : []);
  })().flat(9).map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.text === 'cloak' ? { ...i, text: 'red' } : i)) })),
    [[230, KOR], [280, KOR], [320, KOR], [300, 'Nelskamp'], [340, 'Nelskamp'], [310, 'Nelskamp'], [390, 'Nelskamp']].map(([b, maker]) => simple(['Ondervorst', 'Ridge roll'], [`${b} mm`], { b, gaas: Math.round(b * 0.42) }, ['nokrol', 'rolvorst', 'nokband', 'ventilerende ondervorst', maker, `${b} mm x 5 m`])), { sources: [SRC.extra, SRC.nelskamp], note: `${say('Een rol is 5 m lang en wordt met 10 cm overlap gelegd; de plooien en het gaas zijn vereenvoudigd getekend.', 'A roll is 5 m long and is laid with a lap of 10 cm; the pleats and the mesh are drawn in a simple way.')} ${BRANDS}` }),
  comp(FIX('IfcDiscreteAccessory', 'kunststof'), 'vogelschroot', ['Vogelschroot', 'Eaves comb'], ['Kam onder de voet van de onderste pannen, die vogels en muizen weert en lucht doorlaat.', 'Comb below the foot of the bottom tiles, which keeps out birds and mice and lets air through.'], [H, LONG(1000, 200, 5000), size('hv', 'h_v', 'Hoogte ventilerend profiel', 'Height of the ventilating profile', { minimum: 0 }), size('dk', 'd_k', 'Diepte', 'Depth')], [
    box('strip', ['-L / 2', 'L / 2'], [0, 3], ['hv', 'hv + 10'], 'dark'), pose('tanden', { countX: 'round(L / 14)', stepX: 'L / round(L / 14)', dx: 'L / round(L / 14) / 2 - L / 2' }), on('tanden', box('tand', [-3.5, 3.5], [0.4, 2.6], ['hv + 8', 'hv + h'], 'dark')),
    pose('profiel', { countX: 'if(hv > 1, 1, 0)' }), on('profiel', box('bovenplaat', ['-L / 2', 'L / 2'], [0, 'dk'], ['max(1, hv) - 2.5', 'max(3, hv)'], 'dark')), pose('schotten', { countX: 'if(hv > 1, round(L / 25), 0)', stepX: 'L / round(L / 25)', dx: 'L / round(L / 25) / 2 - L / 2' }), on('schotten', box('schot', [-1.5, 1.5], [1, 'dk - 1'], [0, 'max(3, hv) - 2'], 'dark'))],
    [[60, 0, 30, 'kam', 'comb', KOR], [100, 0, 30, 'kam', 'comb'], [50, 0, 30, 'kam', 'comb'], [80, 0, 30, 'kam', 'comb'], [60, 32, 40, 'ventilerende onderlat', 'ventilating batten', KOR], [60, 25, 40, 'ventilerende onderlat', 'ventilating batten']].map(([h, hv, dk, nl, en, maker]) => simple(['Vogelschroot', 'Eaves comb'], [`${nl} ${hv ? `${hv} + ` : ''}${h}`, `${en} ${hv ? `${hv} + ` : ''}${h}`], { h, hv, dk }, ['vogelscherm', 'vogelwering', 'vogelkam', 'dakvoetprofiel', 'muizentrap', ...(maker ? [maker] : [])])), { sources: [SRC.extra], note: `${say('De hoogte van 60 mm en van de onderlat van 32 mm komen van de fabrikant; de andere maten zijn een eigen voorbeeld.', 'The height of 60 mm and that of the 32 mm batten come from the maker; the other sizes are our own example.')} ${BRANDS}` }),
  comp(['27-daken', 'roofs', '52.12', 'IfcCovering', 'metaal-zink', 300], 'kilgoot-pannendak', ['Kilgoot voor pannendak', 'Valley gutter for tiled roof'], ['Gezette metalen goot in de kil tussen twee dakvlakken, met waterkeringen aan de randen en een opstand in het midden.', 'Folded metal gutter in the valley between two slopes, with water stops at the edges and an upstand in the middle.'], [B, LONG(2000, 300, 6000), slope('helling', 'alpha', 'Helling van de flanken', 'Slope of the sides', 28, 5, 50), size('t', 't', 'Dikte', 'Thickness'), size('hm', 'h_m', 'Opstand in het midden', 'Upstand in the middle', { minimum: 0 }), { ...KLEUR, choices: ['metaal-zink', 'metaal-aluminium', 'metaal-koper', 'metaal-lood'], names: T('Materiaal', 'Material') }], [
    both((s, i) => { const [c, q] = ['cos(helling)', 'sin(helling)']; const w = 'b / 2'; const line = [[0, 0], [`${s} * (${w} - 26) * ${c}`, `(${w} - 26) * ${q}`], [`${s} * ((${w} - 26) * ${c} - 16 * ${q})`, `(${w} - 26) * ${q} + 16 * ${c}`], [`${s} * (${w} * ${c} - 16 * ${q})`, `${w} * ${q} + 16 * ${c}`]]; const back = [[`${s} * (${w} * ${c} - (16 + t) * ${q})`, `${w} * ${q} + (16 + t) * ${c}`], [`${s} * ((${w} - 26 - t) * ${c} - (16 + t) * ${q})`, `(${w} - 26 - t) * ${q} + (16 + t) * ${c}`], [`${s} * ((${w} - 26 - t) * ${c} - t * ${q})`, `(${w} - 26 - t) * ${q} + t * ${c}`], [0, `t / ${c}`]]; const loop = [...line, ...back]; return sideways(`flank-${i + 1}`, [s > 0 ? loop : loop.reverse()], '-L / 2', 'L', CLAY); }),
    pose('middenrib', { countX: 'if(hm > 1, 1, 0)' }), on('middenrib', sideways('opstand', [[['-t - 3', 't / 2'], ['t + 3', 't / 2'], ['t + 1', 'max(3, hm)'], ['-t - 1', 'max(3, hm)']]], '-L / 2', 'L', CLAY)),
    pose('klangen', { countX: 'round(L / 500) + 1', stepX: '(L - 80) / max(1, round(L / 500))', dx: '40 - L / 2' }), on('klangen', both((s, i) => [pose(`klangzijde-${i + 1}`, { lean: 'helling', swing: 90 * s }, 'klangen'), on(`klangzijde-${i + 1}`, box(`klang-${i + 1}`, ['b / 2 - 14', 'b / 2 + 45'], [-14, 14], ['16 + t', '18 + t'], 'zinc'))]))],
    [[333, 'metaal-zink', 'zink', 'zinc', 0, 2], [400, 'metaal-zink', 'zink', 'zinc', 0, 2], [500, 'metaal-zink', 'zink', 'zinc', 20, 2], [650, 'metaal-zink', 'zink', 'zinc', 25, 2], [500, 'metaal-aluminium', 'aluminium', 'aluminium', 25, 2], [625, 'metaal-aluminium', 'aluminium', 'aluminium', 25, 2], [500, 'metaal-koper', 'koper', 'copper', 20, 2], [400, 'metaal-lood', 'lood', 'lead', 0, 3], [500, 'metaal-lood', 'lood', 'lead', 0, 3]].map(([b, kleur, nl, en, hm, t]) => simple(['Kilgoot', 'Valley gutter'], [`${b}, ${nl}`, `${b}, ${en}`], { b, t, hm, kleur }, ['kielgoot', 'kil', 'kilkeper', 'slaper', `${b} mm`])), { sources: [SRC.own], note: `${OWN} ${say('Het metaal is dikker getekend dan het is.', 'The metal is drawn thicker than it is.')}` }),
  timber('dakpanlat', ['Panlat', 'Tile batten'], ['Lat waar dakpannen achter haken; met een aantal en een latafstand als een veld latten.', 'Batten that tiles hook behind; with a number and a spacing it makes a field of battens.'], BATTENS, ['panlat', 'daklat', 'tengellat'], { L: 1000, a: 320, sources: [SRC.bmi, SRC.extra, SRC.own], note: `${say('De maten bij een fabrikant zijn de latten uit zijn blad; de andere zijn gewone handelsmaten.', 'The sizes with a maker are the battens from its sheet; the others are ordinary trade sizes.')}`, preview: '22-x-50' }),
  timber('tengel-dak', ['Tengel', 'Counter batten'], ['Lat in de lengte van het dakvlak onder de panlatten, waardoor water en lucht onder de pannen door kunnen.', 'Batten up the slope below the tile battens, so that water and air can pass below the tiles.'], [[10, 48, 'BMI Monier'], [20, 48, 'BMI Monier'], [15, 50, KOR], [12, 48], [22, 50], [25, 50], [30, 50], [38, 50], [50, 50]], ['tengellat', 'contralat', 'tengel'], { L: 1000, a: 600, sources: [SRC.bmi, SRC.extra, SRC.own], note: `${say('Van de fabrikanten is alleen de kleinste hoogte overgenomen; de breedten zijn gewone handelsmaten.', 'Only the least height was taken from the makers; the widths are ordinary trade sizes.')}`, preview: '22-x-50' }),
];

export const FAMILIES = tidy([...TILES, ...BENT, ...ENDS, ...RIDGES, ...HIP, ...HOODS, ...TOPS, ...ACC, ...ORN, ...FIXINGS]);
// Codes that are not certain stay open.
const OTHER = { 'kilgoot-pannendak': '52.12', 'panhaak-zijdelings': '27.22.11', 'ladderhaak-dak': null, 'looprooster-dak': null, 'sneeuwhek-dak': null, 'makelaar-dak': null, windhaan: null };
export const CODES = Object.fromEntries(FAMILIES.map((f) => [f.id, f.id in OTHER ? OTHER[f.id] : '47.12']));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-tiles-parts.mjs')) writeFamilies(FAMILIES);
