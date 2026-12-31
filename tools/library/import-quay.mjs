// Parts of quays, building pits and banks: anchors with their heads, walings, capping beams, struts,
// combined walls, and what stands on or against a quay. All drawn by ourselves; no maker is copied.
//   node tools/library/import-quay.mjs
// A wall runs along x with the water at -y and the soil at +y; z = 0 is its top. An anchor lies along
// x, with the outside of its bearing plate at the left and the soil at the right.
import { readFileSync } from 'node:fs';
import { nlcs } from './src/coding.mjs';
import { readFamily } from './src/engine.mjs';
import { pilesOf } from './src/retaining.mjs';
import { box, many, no, ringOf, size, tidy, whole, wide, yes } from './climate.mjs';
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { shown } from './import-upgrade-building.mjs';
import { rods, round } from './machines.mjs';
import { both, can, range, set, ware } from './paints.mjs';
import { facing, knob, post, sideways, upright } from './shapes.mjs';

const REASON = 'De NL-SfB geldt voor gebouwen; voor grond-, weg- en waterbouw staat hier de code van NLCS.';
const DESIGN = 'De constructeur bepaalt de maten.';
const profile = (id) => readFamily(JSON.parse(readFileSync(new URL(`../../library/shared/profiles/${id}/family.ifcx`, import.meta.url), 'utf8')));
/** One part: where it belongs, its IFC class and its NLCS code. */
const part = ([folder, category, ifc, code, material = 'staal'], id, name, text, parameters, parts, types, note, more = {}) => ware([folder, category, null, ifc, material, 350], id, name, text, parameters, parts, types, {
  read: false, note, classification: [IFC(ifc), NLSFB(REASON), nlcs(code)], ...more,
});
const WALL = (ifc, code, material) => ['grondkering', 'sheetpiles', ifc, code, material];
const QUAY = (ifc, code, material) => ['kunstwerken', 'site', ifc, code, material];
const [B, D, H, L] = [size('b', 'b', 'Breedte', 'Width'), size('d', 'd', 'Diameter', 'Diameter'), size('h', 'h', 'Hoogte', 'Height'), size('L', 'L', 'Lengte', 'Length')];
/** A tube along x. */
const pipe = (id, x0, x1, di, d, paint, at) => round(id, 'x', [[x0, `(${di}) / 2`], [x1, `(${di}) / 2`], [x1, `(${d}) / 2`], [x0, `(${d}) / 2`]], paint, at);
const solid = (id, x0, x1, d, paint, at) => round(id, 'x', [[x0, 0], [x1, 0], [x1, `(${d}) / 2`], [x0, `(${d}) / 2`]], paint, at);
const hex = (id, x0, x1, d, paint, y = 0, z = 0) => rods(id, [[[x0, y, z], [x1, y, z]]], d, paint, 6);
/** An upright tube, open at both ends. */
const tube = (id, z0, z1, d, t, paint, at) => post(id, [[z0, `(${d}) / 2 - ${t}`], [z0, `(${d}) / 2`], [z1, `(${d}) / 2`], [z1, `(${d}) / 2 - ${t}`]], paint, at);
const slab = (id, x0, x1, half, paint, high = half) => box(id, [x0, x1], [`-(${half})`, half], [`-(${high})`, high], paint);
const comma = (v) => String(v).replace('.', ',');

// --- Anchors ------------------------------------------------------------------------------------
const FREE = [wide('lf', 'L_v', 'Vrije ankerlengte', 'Free anchor length', 5000, 1000, 40000), wide('lb', 'L_g', 'Lengte groutlichaam', 'Length of the grout body', 5000, 1000, 20000), wide('dg', 'd_g', 'Diameter groutlichaam', 'Grout body diameter', 250, 120, 500)];
const LAYOUT = 'De strengen liggen in één ring getekend; de fabrikant van de ankerkop bepaalt de echte plaatsing.';
const strands = part(WALL('IfcTendonAnchor', 'GC-VERANKERING_GROUTANKER'), 'strengenanker', ['Strengenanker met groutlichaam', 'Strand anchor with grout body'], ['Groutanker van voorspanstrengen, met ankerkop, wiggen, ankerplaat, trompet, glijbuis en groutlichaam.', 'Grout anchor of prestressing strands, with anchor head, wedges, bearing plate, trumpet, sheath and grout body.'],
  [size('n', 'n', 'Aantal strengen', 'Number of strands'), size('r', 'r', 'Straal van de ring', 'Radius of the ring'), size('p', 'p', 'Ankerplaat', 'Bearing plate'), size('tp', 't_p', 'Dikte ankerplaat', 'Bearing plate thickness'), wide('ds', 'd_s', 'Diameter streng', 'Strand diameter', 15.3, 12, 16), wide('hk', 'h_k', 'Hoogte ankerkop', 'Height of the anchor head', 60, 40, 120), ...FREE],
  [
    slab('ankerplaat', '-tp', 0, 'p / 2', 'steel'), solid('ankerkop', '-tp - hk', '-tp', '2 * r + 64', 'steel'),
    pipe('trompet', 0, 350, '2 * r + 42', '2 * r + 50', 'zinc'), pipe('glijbuis', 250, 'lf', '2 * r + 26', '2 * r + 34', 'black'),
    pipe('grout', 'lf', 'lf + lb - 150', '2 * r + 26', 'dg', 'mortel-cement'), solid('groutvoet', 'lf + lb - 150', 'lf + lb', 'dg', 'mortel-cement'),
    // Each strand with its wedge; a strand that this size does not have is left out.
    range(12).map((k) => { const [y, z] = [`r * cos(360 * ${k} / n)`, `r * sin(360 * ${k} / n)`]; return shown(`streng-aan-${k + 1}`, `n > ${k}`, rods(`streng-${k + 1}`, [[['-tp - hk - 80', y, z], ['lf + lb - 150', y, z]]], 'ds', 'steel', 8), round(`wig-${k + 1}`, 'x', [['-tp - hk - 9', 'ds / 2'], ['-tp - hk', 'ds / 2'], ['-tp - hk', 14], ['-tp - hk - 9', 13]], 'zinc', [0, y, z])); }),
  ],
  [[3, 24, 220, 30], [4, 27, 240, 35], [5, 31, 260, 40], [7, 41, 300, 45], [9, 52, 340, 50], [12, 68, 400, 60]].map(([n, r, p, tp]) => type(`Strengenanker, ${n} strengen`, `Strand anchor, ${n} strands`, { n, r, p, tp }, [`${n} strengen`, 'streng 0,6 inch', 'voorspananker', 'groutanker', 'damwandanker'], `${n}-strengen`)),
  `${LAYOUT} De afstandhouders en de injectieslang zijn niet getekend. ${DESIGN}`);

const TIE = size('d', 'd', 'Diameter ankerstang', 'Tie rod diameter');
/** The nut with its washer and the end of the rod, seen from the outside of a plate at x = 0. */
const nut = (id, x, s = -1) => [hex(`${id}-moer`, x, `${x} ${s < 0 ? '-' : '+'} 0.9 * d`, '1.85 * d', 'zinc')];
const toggle = part(WALL('IfcTendonAnchor', 'GC-VERANKERING_KLAPANKER'), 'klapanker', ['Klapanker', 'Toggle plate anchor'], ['Trekstang met een klapplaat, die in de grond dwars gaat staan zodra er aan het anker getrokken wordt.', 'Tie rod with a hinged plate, that turns across in the soil as soon as the anchor is pulled.'],
  [TIE, size('bk', 'b_k', 'Breedte klapplaat', 'Width of the toggle plate'), size('hk', 'h_k', 'Hoogte klapplaat', 'Height of the toggle plate'), size('tk', 't_k', 'Dikte klapplaat', 'Thickness of the toggle plate'), wide('L', 'L', 'Lengte', 'Length', 4000, 1000, 20000), wide('p', 'p', 'Ankerplaat', 'Bearing plate', 180, 80, 400), { name: 'a', symbol: 'α', kind: 'number', unit: 'deg', role: 'instance', default: { number: 90 }, minimum: 15, maximum: 90, names: [{ language: 'nl', text: 'Stand van de klapplaat' }, { language: 'en', text: 'Position of the toggle plate' }] }],
  [
    slab('ankerplaat', -20, 0, 'p / 2', 'zinc'), nut('kop', '-20'), solid('ankerstang', '-20 - 0.9 * d - 50', 'L - 0.6 * d', 'd', 'steel'),
    // The plate turns about a pin at the end of the rod: 15 degrees while driving, 90 when it holds.
    knob('scharnierpen', [['-1.3 * d - 14', 0], ['-1.3 * d - 14', '0.4 * d'], ['1.3 * d + 14', '0.4 * d'], ['1.3 * d + 14', 0]], 'zinc', { dx: 'L' }),
    both((s, i) => box(`gaffel-${i + 1}`, ['L - 1.4 * d', 'L + 0.7 * d'], s > 0 ? ['0.5 * d', '0.5 * d + 12'] : ['-0.5 * d - 12', '-0.5 * d'], ['-0.6 * d', '0.6 * d'], 'steel')), box('gaffelbrug', ['L - 1.4 * d', 'L - 0.6 * d'], ['-0.5 * d', '0.5 * d'], ['-0.6 * d', '0.6 * d'], 'steel'),
    facingPlate(),
  ],
  [[20, 200, 300, 10], [25, 250, 400, 12], [32, 300, 500, 15], [40, 400, 600, 20], [55, 500, 800, 25]].map(([d, bk, hk, tk]) => type(`Klapanker Ø${d}, plaat ${bk} x ${hk}`, `Toggle anchor Ø${d}, plate ${bk} x ${hk}`, { d, bk, hk, tk }, [`Ø${d}`, `anker ${d}mm`, 'kiepanker', 'damwandanker', 'beschoeiingsanker'], `d${d}`)),
  `De klapplaat staat dwars getekend, zoals onder belasting; bij het inbrengen ligt hij langs de stang. ${DESIGN}`);
/** The toggle plate as a leaning strip behind the pin. */
function facingPlate() {
  const at = (u, v) => [`L + 0.7 * d + (${u}) * cos(a) + (${v}) * sin(a)`, `(${u}) * sin(a) - (${v}) * cos(a)`];
  return facing('klapplaat', [[at('-hk / 2', 0), at('-hk / 2', 'tk'), at('hk / 2', 'tk'), at('hk / 2', 0)]], '-bk / 2', 'bk', 'steel');
}

const deadman = part(WALL('IfcTendonAnchor', 'GC-VERANKERING_ANKERSCHERM'), 'ankerscherm-legankers', ['Ankerscherm met ankerstangen', 'Anchor wall with tie rods'], ['Scherm van beton achter een kade of damwand, met ankerstangen en spanwartels die de wand vasthouden.', 'Concrete wall behind a quay or sheet pile wall, with tie rods and turnbuckles that hold the wall back.'],
  [TIE, size('hs', 'h_s', 'Hoogte scherm', 'Height of the anchor wall'), size('ts', 't_s', 'Dikte scherm', 'Thickness of the anchor wall'), wide('L', 'L', 'Lengte ankerstang', 'Length of the tie rod', 8000, 2000, 40000), whole('n', 'n', 'Aantal ankerstangen', 'Number of tie rods', 2, 1, 12), wide('e', 'e', 'Afstand ankerstangen', 'Spacing of the tie rods', 1800, 600, 5000), wide('p', 'p', 'Ankerplaat', 'Bearing plate', 250, 100, 600)],
  [
    box('scherm', ['L', 'L + ts'], ['-n * e / 2', 'n * e / 2'], ['-hs / 2', 'hs / 2'], 'stone'),
    set('ankers', { countY: 'n', stepY: 'e', dy: '-(n - 1) * e / 2' },
      slab('plaat-voor', -30, 0, 'p / 2', 'steel'), nut('voor', '-30'), solid('stang-voor', '-30 - 0.9 * d - 60', 'L / 2 - 1.2 * d', 'd', 'steel'), pipe('spanwartel', 'L / 2 - 3.5 * d', 'L / 2 + 3.5 * d', 'd', '1.7 * d', 'zinc'), solid('stang-achter', 'L / 2 + 1.2 * d', 'L + ts + 30 + 0.9 * d + 60', 'd', 'steel'),
      slab('plaat-achter', 'L + ts', 'L + ts + 30', 'p / 2', 'steel'), nut('achter', 'L + ts + 30', 1)),
  ],
  [[36, 1000, 250], [42, 1250, 300], [52, 1500, 300], [64, 2000, 400], [76, 2500, 500]].map(([d, hs, ts]) => type(`Ankerscherm ${hs} x ${ts}, stang Ø${d}`, `Anchor wall ${hs} x ${ts}, tie rod Ø${d}`, { d, hs, ts }, [`Ø${d}`, 'leganker', 'ankerschot', 'ankerwand', 'trekstang'], `d${d}`)),
  `De schroefdraad op de stangen en de wapening van het scherm zijn niet getekend. ${DESIGN}`);

const cover = part(WALL('IfcDiscreteAccessory', 'GC-VERANKERING_GROUTANKER', 'staal-thermisch-verzinkt'), 'ankerkop-afdekkap', ['Afdekkap voor een ankerkop', 'Cover for an anchor head'], ['Stalen kap met flens, die de ankerkop en de uitstekende strengen beschermt en met vet of was gevuld wordt.', 'Steel cover with a flange, that protects the anchor head and the ends of the strands and is filled with grease or wax.'],
  [D, H, wide('t', 't', 'Wanddikte', 'Wall thickness', 5, 3, 10), wide('fl', 'f', 'Flensbreedte', 'Flange width', 45, 30, 80), wide('db', 'd_b', 'Diameter bouten', 'Bolt diameter', 16, 10, 24)],
  [
    pipe('pakking', -4, 0, 'd', 'd + 2 * fl', 'rubber'), pipe('flens', -14, -4, 'd', 'd + 2 * fl', 'zinc'), pipe('kap', 't - h', -14, 'd - 2 * t', 'd', 'zinc'), solid('deksel', '-h', 't - h', 'd', 'zinc'),
    range(8).map((k) => { const [y, z] = [`(d + fl) / 2 * cos(${22.5 + 45 * k})`, `(d + fl) / 2 * sin(${22.5 + 45 * k})`]; return hex(`bout-${k + 1}`, '-14 - 0.65 * db', -14, '1.7 * db', 'zinc', y, z); }),
    hex('vulplug', '-h - 14', '-h', 32, 'brass', 0, 'd / 4'),
  ],
  [[180, 160], [220, 180], [260, 200], [320, 220], [380, 250]].map(([d, h]) => type(`Afdekkap Ø${d} x ${h}`, `Cover Ø${d} x ${h}`, { d, h }, [`Ø${d}`, 'ankerkap', 'afdekkap strengenanker', 'corrosiebescherming'], `d${d}`)),
  `De ankerplaat hoort er niet bij. ${DESIGN}`);

// --- Walings, capping beams and struts ----------------------------------------------------------
const channels = profile('unp').types.filter((t) => [200, 240, 260, 300, 350, 400].includes(Number(t.id.replace('unp-', '')))).map((t) => t.values);
const waling = part(WALL('IfcBeam', 'GC-GORDING_STAAL'), 'gording-dubbel-unp', ['Damwandgording, dubbel UNP', 'Waling of two channels'], ['Gording van twee UNP-profielen met de ruggen naar elkaar, met afstandhouders en consoles tegen de damwand.', 'Waling of two channels back to back, with spacers and brackets against the sheet pile wall.'],
  [H, B, size('tw', 't_w', 'Dikte lijf', 'Web thickness'), size('tf', 't_f', 'Dikte flens', 'Flange thickness'), wide('L', 'L', 'Lengte', 'Length', 3000, 500, 18000), wide('s', 's', 'Ruimte tussen de profielen', 'Gap between the channels', 120, 40, 300), wide('e', 'e', 'Afstand afstandhouders, hooguit', 'Spacing of the spacers, at most', 1200, 300, 3000), yes('co', 'c_o', 'Consoles tonen', 'Show the brackets'), many('n', 'n', 'Aantal vakken', 'Number of bays')],
  [
    both((s, i) => sideways(`unp-${i + 1}`, [[['-h', `${s} * s / 2`], [0, `${s} * s / 2`], [0, `${s} * (s / 2 + b)`], ['-tf', `${s} * (s / 2 + b)`], ['-tf', `${s} * (s / 2 + tw)`], ['tf - h', `${s} * (s / 2 + tw)`], ['tf - h', `${s} * (s / 2 + b)`], ['-h', `${s} * (s / 2 + b)`]]], 0, 'L', 'steel')),
    set('afstandhouder-rij', { countX: 'n + 1', stepX: '(L - 300) / n', dx: 150 }, box('afstandhouder', [-8, 8], ['20 - h', '-20'], ['-s / 2', 's / 2'], 'steel')),
    shown('consoles', 'co', set('console-rij', { countX: 2, stepX: 'L - 600', dx: 300 }, sideways('console', [[[0, '-s / 2 - b'], ['-h', '-s / 2 - b'], ['-h', '-s / 2 - b - 40'], [-30, '-s / 2 - b - h'], [0, '-s / 2 - b - h']]], -8, 16, 'steel'))),
  ],
  channels.map(({ h, b, tw, tf }) => type(`Damwandgording 2 x UNP ${h}`, `Waling 2 x UNP ${h}`, { h, b, tw, tf }, [`2xUNP${h}`, `UNP ${h}`, 'gording', 'ankergording'], `unp-${h}`)),
  `De flenzen zijn recht en zonder afronding getekend. De ankers lopen tussen de twee profielen door. ${DESIGN}`, { formulas: [{ parameter: 'n', expression: 'max(1, round((L - 300) / e + 0.499))' }] });

const steelCap = part(WALL('IfcCovering', 'GC-DEKSLOOF_STAAL'), 'deksloof-staal', ['Stalen deksloof', 'Steel capping'], ['Gezette stalen kap over de kop van een damwand, met schotten die op de planken rusten.', 'Folded steel cap over the head of a sheet pile wall, with plates that rest on the piles.'],
  [B, H, size('t', 't', 'Dikte', 'Thickness'), wide('L', 'L', 'Lengte', 'Length', 3000, 500, 12000), wide('e', 'e', 'Afstand schotten, hooguit', 'Spacing of the plates, at most', 700, 300, 1500), no('tr', 't_r', 'Tranen op het dek', 'Tread pattern on the deck'), many('n', 'n', 'Aantal vakken', 'Number of bays')],
  [
    sideways('kap', [[['-b / 2', '-h'], ['t - b / 2', '-h'], ['t - b / 2', '-1.8 * t'], ['1.8 * t - b / 2', '-t'], ['b / 2 - 1.8 * t', '-t'], ['b / 2 - t', '-1.8 * t'], ['b / 2 - t', '-h'], ['b / 2', '-h'], ['b / 2', '-2 * t'], ['b / 2 - 0.6 * t', '-0.6 * t'], ['b / 2 - 2 * t', 0], ['2 * t - b / 2', 0], ['0.6 * t - b / 2', '-0.6 * t'], ['-b / 2', '-2 * t']]], 0, 'L', 'steel'),
    set('schot-rij', { countX: 'n + 1', stepX: '(L - 100) / n', dx: 50 }, box('schot', ['-t / 2', 't / 2'], ['t - b / 2', 'b / 2 - t'], ['-0.45 * h', '-1.8 * t'], 'steel')),
    shown('tranen', 'tr', set('traan-rij', { countX: 'round(L / 60) - 1', stepX: 60, dx: 60, countY: 'round((b - 60) / 40)', stepY: 40, dy: '-(round((b - 60) / 40) - 1) * 20' }, box('traan', [-14, 14], [-4, 4], [0, 2], 'steel'))),
  ],
  [[350, 200, 8], [450, 250, 10], [500, 300, 10], [600, 300, 12], [800, 350, 15]].map(([b, h, t]) => type(`Stalen deksloof ${b} x ${h} x ${t}`, `Steel capping ${b} x ${h} x ${t}`, { b, h, t }, [`${b}x${h}x${t}`, 'damwandkap', 'U-kap', 'afdekprofiel damwand'], `${b}x${h}x${t}`)),
  DESIGN, { formulas: [{ parameter: 'n', expression: 'max(1, round((L - 100) / e + 0.499))' }] });

const shell = part(WALL('IfcBeam', 'GC-DEKSLOOF_BETON', 'beton-prefab'), 'deksloof-prefab', ['Prefab deksloof', 'Precast capping beam'], ['Betonnen deksloof die over de kop van een damwand valt; de sparing wordt na het stellen volgestort.', 'Concrete capping beam that fits over the head of a sheet pile wall; the recess is filled after setting.'],
  [B, H, size('bs', 'b_s', 'Breedte sparing', 'Width of the recess'), wide('hs', 'h_s', 'Hoogte sparing', 'Height of the recess', 350, 150, 1000), wide('L', 'L', 'Lengte', 'Length', 2990, 1000, 8000), wide('v', 'v', 'Vellingkant', 'Chamfer', 20, 5, 50), wide('dv', 'd_v', 'Diameter vulopening', 'Diameter of the filling hole', 120, 60, 200), yes('ha', 'h_a', 'Hijsankers tonen', 'Show the lifting anchors')],
  [
    sideways('sloof', [[['v - b / 2', '-h'], ['-bs / 2 - 15', '-h'], ['-bs / 2', 'hs - h'], ['bs / 2', 'hs - h'], ['bs / 2 + 15', '-h'], ['b / 2 - v', '-h'], ['b / 2', 'v - h'], ['b / 2', '-v'], ['b / 2 - v', 0], ['v - b / 2', 0], ['-b / 2', '-v'], ['-b / 2', 'v - h']]], 0, 'L', 'cast'),
    [0.25, 0.75].map((k, i) => can(`vulopening-${i + 1}`, 0, 1.5, 'dv', 'dark', { dx: `${k} * L` })),
    shown('hijsankers', 'ha', [0.2, 0.8].map((k, i) => rods(`hijslus-${i + 1}`, [[[`${k} * L - 60`, 0, -4], [`${k} * L - 60`, 0, 70]], [[`${k} * L - 60`, 0, 70], [`${k} * L + 60`, 0, 70]], [[`${k} * L + 60`, 0, 70], [`${k} * L + 60`, 0, -4]]], 16, 'steel', 8))),
  ],
  [[700, 600, 450], [800, 700, 500], [1000, 800, 600], [1200, 1000, 700], [1500, 1200, 900]].map(([b, h, bs]) => type(`Prefab deksloof ${b} x ${h}`, `Precast capping beam ${b} x ${h}`, { b, h, bs }, [`${b}x${h}`, 'betonsloof', 'damwandsloof', 'kadesloof'], `${b}x${h}`)),
  `De vulopeningen zijn alleen als vlak op de bovenkant getekend; de wapening staat er niet in. ${DESIGN}`);

const strut = part(WALL('IfcMember', 'GC-STEMPEL_STAAL'), 'stempel-buis', ['Buisstempel voor een bouwkuip', 'Tubular strut for a building pit'], ['Stalen buis die de gordingen aan twee zijden van een bouwkuip uit elkaar houdt, met kopplaten, schotten en een stelstuk.', 'Steel tube that keeps the walings at two sides of a building pit apart, with end plates, stiffeners and an adjustable end.'],
  [D, size('t', 't', 'Wanddikte', 'Wall thickness'), wide('L', 'L', 'Lengte', 'Length', 8000, 2000, 30000), wide('tp', 't_p', 'Dikte kopplaat', 'End plate thickness', 30, 15, 60), wide('ls', 'l_s', 'Lengte stelstuk', 'Length of the adjustable end', 500, 300, 1200)],
  [
    pipe('buis', 'tp', 'L - ls', 'd - 2 * t', 'd', 'steel'), slab('kopplaat', 0, 'tp', 'd / 2 + 60', 'steel'), slab('kopplaat-stelstuk', 'L - ls', 'L - ls + tp', 'd / 2 + 60', 'steel'), slab('kopplaat-eind', 'L - tp', 'L', 'd / 2 + 60', 'steel'),
    // The adjustable end: four screw jacks between two plates, with a tube in the middle.
    both((s, i) => both((q, k) => { const [y, z] = [`${s} * 0.32 * d`, `${q} * 0.32 * d`]; const n = 2 * i + k + 1; return [solid(`vijzel-${n}`, 'L - ls + tp', 'L - tp', '0.13 * d', 'zinc', [0, y, z]), hex(`stelmoer-${n}`, 'L - 0.55 * ls', 'L - 0.55 * ls + 0.12 * d', '0.24 * d', 'zinc', y, z)]; })),
    range(4).map((k) => { const flat = k % 2 === 0; const s = k < 2 ? 1 : -1; const [near, far] = ['d / 2 - 1', 'd / 2 + 55']; const loop = [['tp', `${s} * (${near})`], ['tp', `${s} * (${far})`], ['tp + 40', `${s} * (${far})`], ['tp + 0.6 * d', `${s} * (${near})`]]; return flat ? facing(`schot-${k + 1}`, [loop], -8, 16, 'steel') : upright(`schot-${k + 1}`, [loop], -8, 16, 'steel'); }),
  ],
  [[323.9, 10], [406.4, 10], [508, 12.5], [610, 12.5], [813, 12.5], [1016, 16]].map(([d, t]) => type(`Buisstempel Ø${comma(d)} x ${comma(t)}`, `Tubular strut Ø${d} x ${t}`, { d, t }, [`Ø${comma(d)}`, 'stempel', 'stempelraam', 'bouwkuip'], `d${String(d).replace('.', '-')}`)),
  `Knik en de aansluiting op de gording vragen een berekening. ${DESIGN}`);

// --- Walls --------------------------------------------------------------------------------------
const wideFlange = profile('heb').types.filter((t) => [200, 240, 260, 300, 360].includes(Number(t.id.replace('heb-', '')))).map((t) => ({ id: t.id, name: t.name, ...t.values }));
const berlin = part(WALL('IfcWall', 'GK-KEERWAND_BERLINER WAND'), 'berlinerwand', ['Berliner wand', 'Soldier pile wall'], ['Grondkering van stalen H-profielen met houten schotbalken ertussen, die tijdens het ontgraven worden geplaatst.', 'Retaining wall of steel H sections with timber lagging in between, that is placed while digging.'],
  [size('hp', 'h_p', 'Hoogte profiel', 'Section height'), size('bp', 'b_p', 'Breedte profiel', 'Section width'), size('tw', 't_w', 'Dikte lijf', 'Web thickness'), size('tf', 't_f', 'Dikte flens', 'Flange thickness'), whole('n', 'n', 'Aantal vakken', 'Number of bays', 2, 1, 12), wide('a', 'a', 'Afstand van de profielen', 'Spacing of the sections', 1800, 1000, 3500), wide('L', 'L', 'Lengte profiel', 'Section length', 6000, 2000, 20000), wide('hk', 'h_k', 'Kerende hoogte', 'Retained height', 3000, 500, 8000), wide('ts', 't_s', 'Dikte schotbalk', 'Lagging thickness', 80, 40, 160), wide('hs', 'h_s', 'Hoogte schotbalk', 'Lagging height', 200, 100, 300)],
  [
    set('profielen', { countX: 'n + 1', stepX: 'a', dx: '-n * a / 2' }, upright('profiel', [[['-bp / 2', '-hp / 2'], ['bp / 2', '-hp / 2'], ['bp / 2', 'tf - hp / 2'], ['tw / 2', 'tf - hp / 2'], ['tw / 2', 'hp / 2 - tf'], ['bp / 2', 'hp / 2 - tf'], ['bp / 2', 'hp / 2'], ['-bp / 2', 'hp / 2'], ['-bp / 2', 'hp / 2 - tf'], ['-tw / 2', 'hp / 2 - tf'], ['-tw / 2', 'tf - hp / 2'], ['-bp / 2', 'tf - hp / 2']]], '-L', 'L', 'steel')),
    // The boards lie behind the front flange, with room beside the web.
    set('schotbalken', { countX: 'n', stepX: 'a', dx: '-(n - 1) * a / 2', countZ: 'round(hk / hs)', stepZ: '-hs' }, box('schotbalk', ['tw / 2 + 20 - a / 2', 'a / 2 - tw / 2 - 20'], ['tf - hp / 2', 'tf - hp / 2 + ts'], ['4 - hs', 0], 'pine')),
  ],
  wideFlange.map(({ id, name, h, b, tw, tf }) => type(`Berliner wand, ${name}`, `Soldier pile wall, ${name}`, { hp: h, bp: b, tw, tf }, [name, 'berlinerwand', 'schotbalken', 'bouwkuip'], id)),
  `De profielen zijn zonder afronding getekend. De kerende hoogte wordt afgerond op hele schotbalken. ${DESIGN}`);

const AZ = profile('damwand-az').types.find((t) => t.id === 'az-18-700');
const pair = pilesOf({ shape: 'Z', outline: AZ.shape.regions[0].loops[0] }, 2, AZ.values.b, AZ.values.h);
// The locks at both ends of a pair lie at the same side; they come on the centre line of the tubes.
const every = pair.flat();
const leftMost = every.reduce((a, p) => Math.min(a, p[0]), Infinity);
const lock = every.filter((p) => p[0] < leftMost + 20).reduce(([a, b], p) => [Math.min(a, p[1]), Math.max(b, p[1])], [Infinity, -Infinity]).reduce((a, b) => (a + b) / 2);
const half = Math.round(-leftMost);
const combined = part(WALL('IfcWall', 'GK-KEERWAND_COMBIWAND'), 'combiwand', ['Combiwand van buispalen en damwand', 'Combined wall of tubes and sheet piles'], ['Zware kadewand van stalen buispalen met daartussen telkens een dubbele damwandplank.', 'Heavy quay wall of steel tubes with a pair of sheet piles between them.'],
  [D, size('t', 't', 'Wanddikte', 'Wall thickness'), whole('n', 'n', 'Aantal vakken', 'Number of bays', 2, 1, 10), wide('L', 'L', 'Lengte buispaal', 'Tube length', 12000, 4000, 45000), wide('lt', 'L_t', 'Lengte tussenplank', 'Length of the sheet piles', 9000, 3000, 40000), wide('ks', 'k', 'Ruimte voor het slot', 'Space for the interlock', 40, 20, 80), { ...size('e', 'e', 'Hart op hart buispalen', 'Centre distance of the tubes'), role: 'computed' }],
  [
    set('buizen', { countX: 'n + 1', stepX: 'e', dx: '-n * e / 2' }, tube('buispaal', '-L', 0, 'd', 't', 'steel'), both((s, i) => box(`slot-${i + 1}`, s > 0 ? ['d / 2 - 2', 'd / 2 + ks - 2'] : ['2 - d / 2 - ks', '2 - d / 2'], [16, 26], ['-lt', 0], 'steel'))),
    set('tussenplanken', { countX: 'n', stepX: 'e', dx: '-(n - 1) * e / 2' }, pair.map((outline, i) => upright(`tussenplank-${i + 1}`, [outline.map(([x, y]) => [String(x), String(Math.round((y - lock) * 100) / 100)])], '-lt', 'lt', 'steel'))),
  ],
  [[914, 14], [1016, 16], [1220, 18], [1420, 20], [1620, 22]].map(([d, t]) => type(`Combiwand, buis Ø${d} x ${t}, 2 x AZ 18-700`, `Combined wall, tube Ø${d} x ${t}, 2 x AZ 18-700`, { d, t }, [`Ø${d}`, 'AZ 18-700', 'gecombineerde wand', 'kademuur', 'buispalenwand'], `d${d}`)),
  `De sloten aan de buis zijn vereenvoudigd. De doorsnede van de tussenplank is die van AZ 18-700 in deze bibliotheek. ${DESIGN}`, { formulas: [{ parameter: 'e', expression: `d + 2 * ks + ${2 * half}` }] });

const bank = part(WALL('IfcWall', 'GK-BESCHOEIING_HOUT_SCHOT', 'hout'), 'beschoeiing-hout', ['Houten beschoeiing', 'Timber bank revetment'], ['Lage oeverbescherming van palen met planken erachter en een deksloof erop.', 'Low bank protection of posts with boards behind them and a capping on top.'],
  [size('dp', 'd_p', 'Diameter paal', 'Post diameter'), size('Lp', 'L_p', 'Lengte paal', 'Post length'), size('hs', 'h_s', 'Hoogte schot', 'Height of the boarding'), whole('n', 'n', 'Aantal vakken', 'Number of bays', 3, 1, 20), wide('a', 'a', 'Afstand palen', 'Post spacing', 800, 300, 1500), wide('hp', 'h_p', 'Hoogte plank', 'Board height', 200, 100, 300), wide('tp', 't_p', 'Dikte plank', 'Board thickness', 30, 18, 60), yes('ds', 'd_s', 'Deksloof tonen', 'Show the capping')],
  [
    set('palen', { countX: 'n + 1', stepX: 'a', dx: '-n * a / 2' }, post('paal', [['-Lp', 0], ['250 - Lp', 'dp / 2'], [0, 'dp / 2'], [0, 0]], 'pine')),
    set('planken', { countZ: 'round(hs / hp)', stepZ: '-hp' }, box('plank', ['-n * a / 2 - 100', 'n * a / 2 + 100'], ['dp / 2', 'dp / 2 + tp'], ['3 - hp', 0], 'pine')),
    shown('sloof', 'ds', box('deksloof', ['-n * a / 2 - 100', 'n * a / 2 + 100'], ['-dp / 2 - 20', 'dp / 2 + tp + 20'], [0, 50], 'pine')),
  ],
  [[80, 1500, 400], [100, 2000, 600], [120, 2500, 800], [150, 3000, 1000]].map(([dp, Lp, hs]) => type(`Houten beschoeiing, schot ${hs}, paal Ø${dp}`, `Timber revetment, boarding ${hs}, post Ø${dp}`, { dp, Lp, hs }, [`Ø${dp}`, 'walbeschoeiing', 'oeverbeschoeiing', 'walbescherming'], `h${hs}`)),
  `Het filterdoek achter de planken en de bevestiging zijn niet getekend. ${DESIGN}`);

const flap = part(WALL('IfcValve', 'GC-DAMWAND_STAAL'), 'damwand-uitstroomklep', ['Uitstroomopening met terugslagklep', 'Outlet with flap valve'], ['Buis door een damwand of kade met een scharnierende klep, die water van de landzijde doorlaat en buitenwater tegenhoudt.', 'Pipe through a sheet pile or quay wall with a hinged flap, that lets water out from the land side and keeps outside water back.'],
  [D, wide('lb', 'L_b', 'Lengte buis achter de wand', 'Pipe length behind the wall', 600, 100, 3000), wide('t', 't', 'Wanddikte buis', 'Pipe wall thickness', 6, 4, 16), { name: 'a', symbol: 'α', kind: 'number', unit: 'deg', role: 'instance', default: { number: 0 }, minimum: 0, maximum: 75, names: [{ language: 'nl', text: 'Stand van de klep' }, { language: 'en', text: 'Opening of the flap' }] }],
  [
    knob('buis', [[-70, 'd / 2 - t'], ['lb', 'd / 2 - t'], ['lb', 'd / 2'], [-70, 'd / 2']], 'zinc'), knob('wandflens', [[-12, 'd / 2'], [0, 'd / 2'], [0, 'd / 2 + 70'], [-12, 'd / 2 + 70']], 'zinc'), knob('zitting', [[-82, 'd / 2 - t'], [-70, 'd / 2 - t'], [-70, 'd / 2 + 22'], [-82, 'd / 2 + 22']], 'rubber'),
    range(8).map((k) => rods(`bout-${k + 1}`, [[[`(d / 2 + 45) * cos(${22.5 + 45 * k})`, -24, `(d / 2 + 45) * sin(${22.5 + 45 * k})`], [`(d / 2 + 45) * cos(${22.5 + 45 * k})`, -12, `(d / 2 + 45) * sin(${22.5 + 45 * k})`]]], 28, 'zinc', 6)),
    rods('scharnieras', [[['-0.3 * d - 20', -76, 'd / 2 + 40'], ['0.3 * d + 20', -76, 'd / 2 + 40']]], 18, 'zinc'), both((s, i) => box(`scharnieroog-${i + 1}`, [`${s} * 0.3 * d - 8`, `${s} * 0.3 * d + 8`], [-90, 0], ['d / 2 + 26', 'd / 2 + 54'], 'zinc')),
    // The flap hangs from the hinge and swings to the water. It is made facing -x and then turned a quarter.
    set('klepstand', { lean: '-a', swing: 90, dy: -76, dz: 'd / 2 + 40' }, round('klep', 'x', [[-22, 0], [-7, 0], [-7, 'd / 2 + 22'], [-22, 'd / 2 + 22']], 'iron', [0, 0, '-d / 2 - 40']), both((s, i) => box(`klepband-${i + 1}`, [-30, -22], [`${s} * 0.22 * d - 12`, `${s} * 0.22 * d + 12`], ['-0.8 * d', 12], 'iron'))),
  ],
  [160, 200, 315, 400, 500, 630, 800].map((d) => type(`Uitstroomopening met klep Ø${d}`, `Outlet with flap Ø${d}`, { d }, [`Ø${d}`, 'terugslagklep', 'klepstuk', 'ontwatering damwand', 'uitlaatklep'], `d${d}`)),
  `De klep draait open met de stand in graden. ${DESIGN}`);

// --- On and against the quay --------------------------------------------------------------------
const MOOR = 'IE-MEUBILAIR_WATERWEGMEUBILAIR_BOLDER';
const FORCE = 'De trekkracht staat er niet bij: die volgt uit de bolder, de ankers en het beton samen.';
const bollard = part(QUAY('IfcMooringDevice', MOOR, 'staal-gietijzer'), 'kadebolder', ['Kadebolder', 'Quay bollard'], ['Gietijzeren bolder met voetplaat en ankers, waaraan een schip zijn trossen vastmaakt.', 'Cast iron bollard with base plate and anchors, to which a ship makes fast its ropes.'],
  [D, H, size('dk', 'd_k', 'Diameter kop', 'Head diameter'), size('p', 'p', 'Voetplaat', 'Base plate'), wide('tp', 't_p', 'Dikte voetplaat', 'Base plate thickness', 40, 20, 80), wide('da', 'd_a', 'Diameter ankers', 'Anchor diameter', 30, 16, 64), wide('la', 'l_a', 'Ankerlengte in het beton', 'Anchor length in the concrete', 500, 150, 1200)],
  [
    upright('voetplaat', [ringOf('p / 2', 32)], 0, 'tp', 'iron'),
    post('bolder', [['tp', 0], ['tp', '0.68 * d'], ['tp + 0.12 * h', '0.55 * d'], ['tp + 0.25 * h', 'd / 2'], ['0.62 * h', 'd / 2'], ['0.72 * h', '0.58 * d'], ['0.8 * h', 'dk / 2'], ['0.88 * h', 'dk / 2'], ['0.96 * h', '0.4 * dk'], ['h', '0.2 * dk'], ['h', 0]], 'iron'),
    range(6).map((k) => { const [x, y] = [`0.42 * p * cos(${30 + 60 * k})`, `0.42 * p * sin(${30 + 60 * k})`]; return [can(`anker-${k + 1}`, '-la', 'tp + 1.3 * da', 'da', 'zinc', { dx: x, dy: y }), rods(`moer-${k + 1}`, [[[x, y, 'tp'], [x, y, 'tp + 0.8 * da']]], '1.8 * da', 'zinc', 6)]; }),
  ],
  [[150, 300, 230, 400], [200, 400, 310, 500], [250, 450, 380, 600], [320, 550, 480, 750], [400, 650, 600, 900]].map(([d, h, dk, p]) => type(`Kadebolder Ø${d}, hoogte ${h}`, `Quay bollard Ø${d}, height ${h}`, { d, h, dk, p }, [`Ø${d}`, 'bolder', 'meerbolder', 'afmeerbolder', 'mooring bollard'], `d${d}`)),
  `${FORCE} ${DESIGN}`);
const twin = part(QUAY('IfcMooringDevice', MOOR), 'dubbele-bolder', ['Dubbele bolder', 'Double bollard'], ['Twee stalen bolders op één voetplaat, met een neus om de tros op zijn plaats te houden.', 'Two steel bollards on one base plate, with a lip that keeps the rope in place.'],
  [D, H, size('a', 'a', 'Hart op hart', 'Centre distance'), wide('t', 't', 'Wanddikte', 'Wall thickness', 10, 6, 25), wide('tp', 't_p', 'Dikte voetplaat', 'Base plate thickness', 25, 12, 50), wide('da', 'd_a', 'Diameter ankers', 'Anchor diameter', 24, 12, 48), wide('la', 'l_a', 'Ankerlengte in het beton', 'Anchor length in the concrete', 300, 100, 800)],
  [
    box('voetplaat', ['-a / 2 - 1.1 * d', 'a / 2 + 1.1 * d'], ['-1.1 * d', '1.1 * d'], [0, 'tp'], 'coated'),
    both((s, i) => [tube(`bolder-${i + 1}`, 'tp', 'h - t', 'd', 't', 'coated', { dx: `${s} * a / 2` }), can(`kopplaat-${i + 1}`, 'h - t', 'h', 'd + 40', 'coated', { dx: `${s} * a / 2` }), knob(`neus-${i + 1}`, [['-d / 2 - 0.45 * d', 0], ['-d / 2 - 0.45 * d', '0.12 * d'], ['4 - d / 2', '0.12 * d'], ['4 - d / 2', 0]], 'coated', { dx: `${s} * a / 2`, dz: '0.72 * h' })]),
    [-1, 0, 1].flatMap((i) => both((q) => [i, q])).map(([i, q], k) => { const [x, y] = [`${i} * (a / 2 + 0.85 * d)`, `${q} * 0.85 * d`]; return [can(`anker-${k + 1}`, '-la', 'tp + 1.3 * da', 'da', 'zinc', { dx: x, dy: y }), rods(`moer-${k + 1}`, [[[x, y, 'tp'], [x, y, 'tp + 0.8 * da']]], '1.8 * da', 'zinc', 6)]; }),
  ],
  [[114.3, 300, 300], [168.3, 400, 420], [219.1, 500, 550], [273, 600, 700], [323.9, 700, 800]].map(([d, h, a]) => type(`Dubbele bolder Ø${comma(d)}, hoogte ${h}`, `Double bollard Ø${d}, height ${h}`, { d, h, a }, [`Ø${comma(d)}`, 'bolder', 'dubbele meerbolder', 'binnenvaart'], `d${String(d).replace('.', '-')}`)),
  `${FORCE} ${DESIGN}`);

const recess = part(QUAY('IfcMooringDevice', 'IE-MEUBILAIR_WATERWEGMEUBILAIR_AFMEERCONSTRUCTIE'), 'haalkom', ['Haalkom met haalpen', 'Recessed mooring pin'], ['Stalen kom in een kademuur of sluiswand met een verticale pen, waaraan een schip op waterhoogte vastmaakt.', 'Steel recess in a quay or lock wall with an upright pin, to which a ship makes fast at water level.'],
  [B, H, size('t', 'd', 'Diepte', 'Depth'), size('dp', 'd_p', 'Diameter haalpen', 'Pin diameter'), wide('tw', 't_w', 'Plaatdikte', 'Plate thickness', 12, 6, 25), wide('fl', 'f', 'Randbreedte', 'Rim width', 60, 30, 120)],
  [
    box('achterwand', ['-b / 2', 'b / 2'], ['t - tw', 't'], [0, 'h'], 'zinc'), both((s, i) => box(`zijwand-${i + 1}`, s > 0 ? ['b / 2 - tw', 'b / 2'] : ['-b / 2', 'tw - b / 2'], [0, 't - tw'], [0, 'h'], 'zinc')),
    // The floor slopes to the water, so that nothing stays behind in the recess.
    sideways('bodem', [[[0, '-40'], ['t - tw', 0], ['t - tw', 'tw'], [0, 'tw - 40']]], 'tw - b / 2', 'b - 2 * tw', 'zinc'), box('bovenplaat', ['tw - b / 2', 'b / 2 - tw'], [0, 't - tw'], ['h - tw', 'h'], 'zinc'),
    facing('rand', [[['-b / 2 - fl', '-40 - fl'], ['b / 2 + fl', '-40 - fl'], ['b / 2 + fl', 'h + fl'], ['-b / 2 - fl', 'h + fl']], [['tw - b / 2', '-40'], ['b / 2 - tw', '-40'], ['b / 2 - tw', 'h - tw'], ['tw - b / 2', 'h - tw']]], '-tw', 'tw', 'zinc'),
    can('haalpen', 'tw - 20', 'h - tw', 'dp', 'steel', { dy: '0.45 * t' }),
    both((s, i) => both((q, k) => rods(`muuranker-${2 * i + k + 1}`, [[[`${s} * 0.3 * b`, 't', `(0.5 + ${q} * 0.3) * h`], [`${s} * 0.3 * b`, 't + 250', `(0.5 + ${q} * 0.3) * h`]]], 20, 'steel'))),
  ],
  [[300, 400, 200, 50], [350, 500, 250, 70], [400, 600, 300, 90], [500, 750, 350, 110]].map(([b, h, t, dp]) => type(`Haalkom ${b} x ${h}, pen Ø${dp}`, `Mooring recess ${b} x ${h}, pin Ø${dp}`, { b, h, t, dp }, [`${b}x${h}`, 'haalring', 'haalpen', 'sluis', 'afmeren'], `${b}x${h}`)),
  `De voorkant van de wand is y = 0; de kom ligt in het beton. ${FORCE} ${DESIGN}`);

const ladder = part(QUAY('IfcStair', 'IE-MEUBILAIR_WATERWEGMEUBILAIR', 'staal-thermisch-verzinkt'), 'kadeladder', ['Kadeladder', 'Quay ladder'], ['Vaste stalen ladder tegen een kade of damwand, waarmee iemand uit het water kan klimmen.', 'Fixed steel ladder against a quay or sheet pile wall, by which a person can climb out of the water.'],
  [H, B, wide('wa', 'w', 'Afstand tot de wand', 'Distance to the wall', 180, 150, 300), wide('sp', 's', 'Afstand sporten', 'Rung spacing', 300, 250, 300), wide('bb', 'b_b', 'Breedte boom', 'Stile width', 70, 50, 100), wide('tb', 't_b', 'Dikte boom', 'Stile thickness', 12, 8, 20), wide('dr', 'd_r', 'Maat sport', 'Rung size', 30, 20, 40), many('n', 'n', 'Aantal sporten', 'Number of rungs'), many('m', 'm', 'Aantal vakken beugels', 'Number of bracket bays')],
  [
    both((s, i) => box(`boom-${i + 1}`, s > 0 ? ['b / 2', 'b / 2 + tb'] : ['-b / 2 - tb', '-b / 2'], ['-wa - bb / 2', '-wa + bb / 2'], ['-h', 0], 'zinc')),
    // Square rungs with an edge upwards give a better foothold than round ones.
    set('sport-rij', { countZ: 'n', stepZ: '-sp', dz: -150 }, rods('sport', [[['-b / 2', '-wa', 0], ['b / 2', '-wa', 0]]], 'dr * 1.41421', 'zinc', 4)),
    set('beugel-rij', { countZ: 'm + 1', stepZ: '-(h - 400) / m', dz: -200 }, both((s, i) => [box(`beugel-${i + 1}`, s > 0 ? ['b / 2 + tb', 'b / 2 + tb + 10'] : ['-b / 2 - tb - 10', '-b / 2 - tb'], ['-wa - 20', 0], [-30, 30], 'zinc'), box(`voet-${i + 1}`, s > 0 ? ['b / 2 + tb + 10', 'b / 2 + tb + 90'] : ['-b / 2 - tb - 90', '-b / 2 - tb - 10'], [-10, 0], [-40, 40], 'zinc'), rods(`voetbout-${i + 1}`, [[[`${s} * (b / 2 + tb + 55)`, -22, 0], [`${s} * (b / 2 + tb + 55)`, -10, 0]]], 28, 'zinc', 6)])),
  ],
  [2000, 3000, 4000, 5000, 6000].map((h) => type(`Kadeladder, hoogte ${h}`, `Quay ladder, height ${h}`, { h, b: 400 }, [`${h / 1000} m`, 'drenkelingenladder', 'damwandladder', 'uitklimvoorziening', 'veiligheidsladder'], `h${h}`)),
  `De ladder hangt aan z = 0, de bovenkant van de kade; laat hem tot onder de laagste waterstand doorlopen. ${DESIGN}`, { formulas: [{ parameter: 'n', expression: 'round((h - 150) / sp - 0.5) + 1' }, { parameter: 'm', expression: 'max(1, round((h - 400) / 1500))' }] });

const FENDER = 'De energie die de fender opneemt staat er niet bij; vraag die op bij de fabrikant.';
const AFMEER = 'IE-MEUBILAIR_WATERWEGMEUBILAIR_AFMEERCONSTRUCTIE';
const roll = part(QUAY('IfcMooringDevice', AFMEER, 'epdm'), 'fender-cilinder', ['Cilinderfender', 'Cylindrical fender'], ['Holle rubber cilinder die met een ketting langs de kade hangt en de stoot van een schip opvangt.', 'Hollow rubber cylinder that hangs along the quay from a chain and takes up the impact of a ship.'],
  [D, size('di', 'd_i', 'Binnendiameter', 'Inner diameter'), wide('L', 'L', 'Lengte', 'Length', 1500, 500, 4000), wide('zk', 'h_k', 'Diepte onder de kade', 'Depth below the quay', 900, 300, 3000), wide('dk', 'd_k', 'Dikte ketting', 'Chain size', 24, 12, 50)],
  [
    pipe('fender', '-L / 2', 'L / 2', 'di', 'd', 'rubber', [0, '-d / 2', '-zk']),
    // The chain as links: a bar through the fender and links up to the eyes on the quay.
    rods('draagstang', [[['-L / 2 - 80', '-d / 2', '-zk - di / 2 + dk'], ['L / 2 + 80', '-d / 2', '-zk - di / 2 + dk']]], '1.4 * dk', 'zinc', 8),
    both((s, i) => [rods(`ketting-${i + 1}`, [[[`${s} * (L / 2 + 65)`, '-d / 2', '-zk - di / 2 + dk'], [`${s} * (L / 2 + 65)`, -40, -120]]], '1.3 * dk', 'zinc', 6), box(`oogplaat-${i + 1}`, [`${s} * (L / 2 + 65) - 90`, `${s} * (L / 2 + 65) + 90`], [-20, 0], [-220, -40], 'zinc'), rods(`oog-${i + 1}`, [[[`${s} * (L / 2 + 65)`, -65, -120], [`${s} * (L / 2 + 65)`, -20, -120]]], '2 * dk', 'zinc', 8)]),
  ],
  [[200, 100], [300, 150], [400, 200], [500, 250], [600, 300], [800, 400]].map(([d, di]) => type(`Cilinderfender Ø${d}/${di}`, `Cylindrical fender Ø${d}/${di}`, { d, di }, [`Ø${d}`, `${d}/${di}`, 'rubber fender', 'stootrubber', 'afmeerfender'], `d${d}`)),
  `De ketting is als staaf getekend, zonder losse schakels. ${FENDER} ${DESIGN}`);
const dee = part(QUAY('IfcMooringDevice', AFMEER, 'epdm'), 'fender-d', ['D-fender', 'D fender'], ['Rubber stootprofiel in de vorm van een D, met een strip en bouten vast op de kade of op een ponton.', 'Rubber fender with a D-shaped section, fixed to the quay or a pontoon with a flat bar and bolts.'],
  [B, H, size('di', 'd_i', 'Diameter holte', 'Diameter of the hollow'), wide('L', 'L', 'Lengte', 'Length', 2000, 300, 6000), wide('e', 'e', 'Afstand bouten, hooguit', 'Bolt spacing, at most', 300, 150, 500), wide('db', 'd_b', 'Diameter bouten', 'Bolt diameter', 20, 12, 36), many('n', 'n', 'Aantal vakken', 'Number of bays')],
  [
    // The hollow has a flat bottom, on which the flat bar lies.
    sideways('fender', [[[0, '-b / 2'], ...range(17).map((k) => { const a = -90 + (180 * k) / 16; return [`b / 2 - h - b / 2 * ${Math.cos((a * Math.PI) / 180).toFixed(5)}`, `b / 2 * ${Math.sin((a * Math.PI) / 180).toFixed(5)}`]; }), [0, 'b / 2']],
      [['-0.25 * h', '-di / 2'], ['-0.25 * h', 'di / 2'], ...range(9).map((k) => { const a = 90 - (180 * k) / 8; return [`-0.25 * h - di / 2 * ${Math.cos((a * Math.PI) / 180).toFixed(5)} - 0.1 * h`, `di / 2 * ${Math.sin((a * Math.PI) / 180).toFixed(5)}`]; })]], '-L / 2', 'L', 'rubber'),
    box('klemstrip', ['20 - L / 2', 'L / 2 - 20'], ['-0.25 * h - 10', '-0.25 * h'], ['-0.4 * di', '0.4 * di'], 'zinc'),
    set('bout-rij', { countX: 'n + 1', stepX: '(L - 200) / n', dx: '100 - L / 2' }, rods('bout', [[[0, '-0.25 * h - 10', 0], [0, '0.4 * h + 80', 0]]], 'db', 'zinc', 8), rods('boutkop', [[[0, '-0.25 * h - 10 - 0.65 * db', 0], [0, '-0.25 * h - 10', 0]]], '1.7 * db', 'zinc', 6)),
  ],
  [[100, 100, 50], [150, 150, 75], [200, 200, 100], [250, 250, 125], [300, 300, 150], [400, 400, 200]].map(([b, h, di]) => type(`D-fender ${b} x ${h}`, `D fender ${b} x ${h}`, { b, h, di }, [`${b}x${h}`, 'D-profiel', 'stootrubber', 'rubber fender', 'berghout'], `${b}x${h}`)),
  `${FENDER} ${DESIGN}`, { formulas: [{ parameter: 'n', expression: 'max(1, round((L - 200) / e + 0.499))' }] });
const rub = part(QUAY('IfcMooringDevice', AFMEER, 'hout'), 'wrijfstijl', ['Wrijfstijl met kunststof loopvlak', 'Rubbing post with plastic face'], ['Hardhouten stijl tegen een kade of damwand, met een strip kunststof waarlangs een schip schuurt.', 'Hardwood post against a quay or sheet pile wall, with a plastic strip along which a ship slides.'],
  [B, size('t', 'd', 'Diepte', 'Depth'), wide('L', 'L', 'Lengte', 'Length', 3000, 1000, 12000), wide('tk', 't_k', 'Dikte kunststof', 'Plastic thickness', 40, 20, 100), wide('e', 'e', 'Afstand bouten, hooguit', 'Bolt spacing, at most', 750, 300, 1500), wide('db', 'd_b', 'Diameter bouten', 'Bolt diameter', 24, 16, 36), many('n', 'n', 'Aantal vakken', 'Number of bays')],
  [
    box('stijl', ['-b / 2', 'b / 2'], ['-t', 0], ['-L', 0], 'walnut'), upright('loopvlak', [[['20 - b / 2', '-t'], ['20 - b / 2', '15 - t - tk'], ['35 - b / 2', '-t - tk'], ['b / 2 - 35', '-t - tk'], ['b / 2 - 20', '15 - t - tk'], ['b / 2 - 20', '-t']]], '50 - L', 'L - 100', 'black'),
    set('bout-rij', { countZ: 'n + 1', stepZ: '-(L - 400) / n', dz: -200 }, rods('bout', [[[0, '-t', 0], [0, 120, 0]]], 'db', 'zinc', 8), box('volgplaat', [-50, 50], [0, 10], [-50, 50], 'zinc'), rods('moer', [[[0, 10, 0], [0, '10 + 0.8 * db', 0]]], '1.8 * db', 'zinc', 6)),
  ],
  [[200, 200], [250, 250], [300, 300], [350, 350]].map(([b, t]) => type(`Wrijfstijl ${b} x ${t}`, `Rubbing post ${b} x ${t}`, { b, t }, [`${b}x${t}`, 'wrijfhout', 'wrijfgording', 'HMPE', 'schuurlijst'], `${b}x${t}`)),
  `De bouten van het loopvlak liggen verzonken en zijn niet getekend. ${DESIGN}`, { formulas: [{ parameter: 'n', expression: 'max(1, round((L - 400) / e + 0.499))' }] });

const dolphin = part(QUAY('IfcPile', 'IE-MEUBILAIR_WATERWEGMEUBILAIR_MEERPAAL'), 'meerpaal-staal', ['Stalen meerpaal', 'Steel mooring pile'], ['Vrijstaande stalen buispaal in het water met een kop, haalkommen en een kraag waar de tros achter blijft.', 'Free-standing steel tube in the water with a head, mooring pins and a collar that holds the rope.'],
  [D, size('t', 't', 'Wanddikte', 'Wall thickness'), wide('L', 'L', 'Lengte', 'Length', 14000, 4000, 40000), wide('hb', 'h_b', 'Hoogte boven de bodem', 'Height above the bed', 8000, 2000, 25000), wide('fs', 'f_s', 'Hoogte kunststof bekleding', 'Height of the plastic lining', 3000, 0, 12000), yes('bo', 'b_o', 'Bodem tonen', 'Show the bed')],
  [
    tube('buispaal', 'hb - L', 'hb', 'd', 't', 'coated'), post('kop', [['hb', 0], ['hb', 'd / 2 + 30'], ['hb + 30', 'd / 2 + 30'], ['hb + 0.18 * d + 30', '0.12 * d'], ['hb + 0.18 * d + 30', 0]], 'yellow'),
    post('kraag', [['hb - 1.2 * d', 'd / 2'], ['hb - 1.2 * d - 20', 'd / 2 + 60'], ['hb - 1.2 * d + 20', 'd / 2 + 60'], ['hb - 1.2 * d + 40', 'd / 2']], 'coated'),
    range(3).map((k) => rods(`haalpen-${k + 1}`, [[[0, '-d / 2 - 90', `hb - 1.7 * d - ${900 * k}`], [0, '-d / 2 - 90', `hb - 1.7 * d - ${900 * k} - 300`]], ...[0, 300].map((z) => [[0, '-d / 2 + 4', `hb - 1.7 * d - ${900 * k + z}`], [0, '-d / 2 - 90', `hb - 1.7 * d - ${900 * k + z}`]])], 40, 'zinc')),
    shown('bekleding', 'fs > 0', both((s, i) => box(`strip-${i + 1}`, s > 0 ? ['d / 2 - 6', 'd / 2 + 60'] : ['-d / 2 - 60', '6 - d / 2'], ['-0.15 * d', '0.15 * d'], ['hb - 1.5 * d - max(fs, 1)', 'hb - 1.5 * d'], 'black'))),
    shown('bodem', 'bo', pipeBed()),
  ],
  [[508, 12], [610, 14], [813, 16], [914, 18], [1220, 22], [1420, 25]].map(([d, t]) => type(`Stalen meerpaal Ø${d} x ${t}`, `Steel mooring pile Ø${d} x ${t}`, { d, t }, [`Ø${d}`, 'buispaal', 'afmeerpaal', 'dukdalf staal', 'monopile'], `d${d}`)),
  `z = 0 is de waterbodem. ${FORCE} ${DESIGN}`);
/** A slice of the bed round a pile. */
function pipeBed() { return tube('waterbodem', -300, 0, '3 * d', 'd - 2', 'sand'); }

const piles = [[0, 0], ...range(6).map((k) => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)])];
const cluster = part(QUAY('IfcPile', 'IE-MEUBILAIR_WATERWEGMEUBILAIR_DUKDALF', 'hout'), 'dukdalf-hout', ['Houten dukdalf', 'Timber dolphin'], ['Bundel houten palen in het water, bovenaan met stalen banden bij elkaar gehouden, om aan af te meren of een schip te geleiden.', 'Cluster of timber piles in the water, held together at the top by steel bands, to moor at or to guide a ship.'],
  [size('dp', 'd_p', 'Diameter paal', 'Pile diameter'), size('u', 'u', 'Uitstand onderaan', 'Spread at the bottom'), wide('L', 'L', 'Lengte palen', 'Pile length', 12000, 4000, 25000), wide('hb', 'h_b', 'Hoogte boven de bodem', 'Height above the bed', 7000, 2000, 18000)],
  [
    // One pile stands upright, six lean in towards it.
    piles.map(([x, y], k) => { const [i, j] = [x.toFixed(5), y.toFixed(5)]; const top = k ? 'hb - 250' : 'hb'; return rods(`paal-${k + 1}`, [[[`${i} * u`, `${j} * u`, 'hb - L'], [`${i} * dp`, `${j} * dp`, top]]], 'dp', 'oak', 16); }),
    [0, 1].map((k) => post(`band-${k + 1}`, [[`hb - 700 - ${900 * k}`, `1.5 * dp + ${20 + 40 * k}`], [`hb - 600 - ${900 * k}`, `1.5 * dp + ${20 + 40 * k}`], [`hb - 600 - ${900 * k}`, `1.5 * dp + ${32 + 40 * k}`], [`hb - 700 - ${900 * k}`, `1.5 * dp + ${32 + 40 * k}`]], 'zinc')),
    can('kopplaat', 'hb', 'hb + 6', 'dp + 20', 'zinc'),
  ],
  [[250, 700], [300, 900], [350, 1100], [400, 1300]].map(([dp, u]) => type(`Houten dukdalf, 7 palen Ø${dp}`, `Timber dolphin, 7 piles Ø${dp}`, { dp, u }, [`Ø${dp}`, 'ducdalf', 'meerstoel', 'paalbundel', 'geleidewerk'], `d${dp}`)),
  `z = 0 is de waterbodem. ${FORCE} ${DESIGN}`);

const guide = part(QUAY('IfcMooringDevice', 'KW-KUNSTWERK_REMMINGSWERK', 'hout'), 'remmingwerk', ['Remmingwerk', 'Guide fender'], ['Rij palen met gordingen en wrijfhouten voor een brug of sluis, die schepen naar de doorvaart leidt.', 'Row of piles with walings and rubbing timbers before a bridge or lock, that guides ships into the passage.'],
  [size('dp', 'd_p', 'Diameter paal', 'Pile diameter'), size('bg', 'b_g', 'Maat gording', 'Waling size'), whole('n', 'n', 'Aantal vakken', 'Number of bays', 3, 1, 12), wide('a', 'a', 'Afstand palen', 'Pile spacing', 2500, 1200, 5000), wide('L', 'L', 'Lengte palen', 'Pile length', 10000, 4000, 25000), wide('hb', 'h_b', 'Hoogte boven de bodem', 'Height above the bed', 6000, 2500, 18000), whole('m', 'm', 'Aantal gordingen', 'Number of walings', 3, 2, 8), wide('vg', 'v', 'Afstand gordingen', 'Waling spacing', 900, 500, 2000)],
  [
    set('palen', { countX: 'n + 1', stepX: 'a', dx: '-n * a / 2' }, post('paal', [['hb - L', 0], ['hb - L + 400', 'dp / 2'], ['hb', 'dp / 2'], ['hb', 0]], 'oak'), can('paalkap', 'hb', 'hb + 5', 'dp + 20', 'zinc'), set('bout-hoogte', { countZ: 'm', stepZ: '-vg', dz: 'hb - 400 - bg / 2' }, rods('bout', [[[0, '-dp / 2 - bg - 10', 0], [0, 'dp / 2 + 40', 0]]], 24, 'zinc', 8))),
    set('gordingen', { countZ: 'm', stepZ: '-vg' }, box('gording', ['-n * a / 2 - 400', 'n * a / 2 + 400'], ['-dp / 2 - bg', '-dp / 2'], ['hb - 400 - bg', 'hb - 400'], 'oak')),
    set('wrijfhouten', { countX: '2 * n + 1', stepX: 'a / 2', dx: '-n * a / 2' }, box('wrijfhout', ['-0.4 * bg', '0.4 * bg'], ['-dp / 2 - 1.5 * bg', '-dp / 2 - bg - 11'], ['hb - 700 - bg - (m - 1) * vg', 'hb - 200'], 'walnut')),
  ],
  [[300, 200], [350, 250], [400, 300]].map(([dp, bg]) => type(`Remmingwerk, palen Ø${dp}, gording ${bg} x ${bg}`, `Guide fender, piles Ø${dp}, waling ${bg} x ${bg}`, { dp, bg }, [`Ø${dp}`, 'remmingswerk', 'geleidewerk', 'fuik', 'wrijfgording'], `d${dp}`)),
  `z = 0 is de waterbodem en het schip vaart langs de voorkant. ${DESIGN}`);

const gauge = part(QUAY('IfcSensor', 'IE-MEUBILAIR_WATERWEGMEUBILAIR_WATERSTANDMETER', 'generiek'), 'peilschaal', ['Peilschaal', 'Staff gauge'], ['Bord met een maatverdeling waarop de waterstand af te lezen is, op een stijl of tegen de kade.', 'Board with a scale on which the water level can be read, on a post or against the quay.'],
  [H, B, wide('st', 's_t', 'Verdeling', 'Graduation', 20, 10, 50), many('n', 'n', 'Aantal strepen', 'Number of marks')],
  [
    box('bord', ['-b / 2', 'b / 2'], [-4, 0], [0, 'h'], 'white'), set('streep-rij', { countZ: 'n', stepZ: '2 * st' }, box('streep', ['-b / 2 + 8', '0.1 * b'], [-5, -4], [0, 'st'], 'black')),
    set('decimeter-rij', { countZ: 'round(h / 100) - 1', stepZ: 100, dz: 100 }, box('decimeter', ['0.1 * b', 'b / 2 - 8'], [-5, -4], [-2, 2], 'red')),
    [0.06, 0.94].map((k, i) => rods(`schroef-${i + 1}`, [[['0.32 * b', -8, `${k} * h`], ['0.32 * b', -4, `${k} * h`]]], 14, 'zinc', 6)),
  ],
  [[1000, 100], [1000, 150], [2000, 150], [3000, 150]].map(([h, b]) => type(`Peilschaal ${h} x ${b}`, `Staff gauge ${h} x ${b}`, { h, b }, [`${h / 1000} m`, 'waterstandmeter', 'NAP', 'peilmeting'], `${h}x${b}`)),
  'De cijfers zijn niet getekend. Stel de schaal in op NAP.', { formulas: [{ parameter: 'n', expression: 'round(h / (2 * st) - 0.5)' }] });

const well = part(['grondkering', 'sewer', 'IfcSensor', 'MO-ONDERZOEK_PEILBUIS', 'generiek'], 'peilbuis', ['Peilbuis', 'Observation well'], ['Buis in de grond met een filter onderaan, waarin de grondwaterstand gemeten wordt.', 'Pipe in the ground with a filter at the bottom, in which the groundwater level is measured.'],
  [D, wide('L', 'L', 'Diepte', 'Depth', 4000, 1000, 30000), wide('lf', 'L_f', 'Lengte filter', 'Filter length', 1000, 500, 5000), wide('db', 'd_b', 'Diameter boorgat', 'Borehole diameter', 160, 80, 400), wide('hk', 'h_k', 'Dikte kleiafdichting', 'Clay seal thickness', 500, 200, 3000), wide('t', 't', 'Wanddikte', 'Wall thickness', 3, 2, 10), yes('ga', 'g_a', 'Boorgat tonen', 'Show the borehole')],
  [
    tube('stijgbuis', 'lf - L', -60, 'd', 't', 'pale'), tube('filter', '20 - L', 'lf - L', 'd', 't', 'blue'), can('bodemdop', '-L', '20 - L', 'd', 'pale'), can('afsluitdop', -60, -30, 'd + 8', 'red'),
    set('sleuf-rij', { countZ: 'round(lf / 50) - 2', stepZ: 50, dz: '60 - L' }, tube('filtersleuf', 0, 4, 'd + 1.5', 0.75, 'dark')),
    tube('straatpot', -250, 0, 'db + 20', 6, 'iron'), can('straatpotdeksel', -12, 0, 'db + 6', 'iron'),
    // The borehole as half a ring, so that the pipe stays in sight.
    shown('boorgat', 'ga', [['grind', '-L - 100', 'lf - L + 300', 'grondstof-grind'], ['klei', 'lf - L + 300', 'lf - L + 300 + hk', 'grondstof-grond']].map(([id, z0, z1, paint]) => upright(id, [halfRing('d / 2 + 2', 'db / 2')], z0, `(${z1}) - (${z0})`, paint))),
  ],
  [32, 50, 63, 75, 110].map((d) => type(`Peilbuis Ø${d}`, `Observation well Ø${d}`, { d }, [`Ø${d}`, 'grondwatermeting', 'peilput', 'piëzometer', 'monitoringsbuis'], `d${d}`)),
  'Van het boorgat is de achterste helft getekend. z = 0 is het maaiveld. De lengte van het filter en de plaats van de afdichting volgen uit de grondlagen.');
/** The rear half of a ring, seen from above. */
function halfRing(near, far) { const at = (r) => range(13).map((k) => (k * Math.PI) / 12).map((a) => [`${Math.cos(a).toFixed(5)} * (${r})`, `${Math.sin(a).toFixed(5)} * (${r})`]); return [...at(far), ...at(near).reverse()]; }

export const FAMILIES = tidy([strands, toggle, deadman, cover, waling, steelCap, shell, strut, berlin, combined, bank, flap, bollard, twin, recess, ladder, roll, dee, rub, dolphin, cluster, guide, gauge, well]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-quay.mjs')) writeFamilies(FAMILIES);
