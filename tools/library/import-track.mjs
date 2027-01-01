// Makes the parts of a railway track: flat-bottomed rails, grooved rails, a concrete
// sleeper and a ballasted track. The sizes come from the tables of the suppliers. The foot
// of a rail, and its head where its depth is not published, follow from the published mass
// and neutral axis; `solve` finds them.
//   node tools/library/import-track.mjs
import { readFileSync } from 'node:fs';
import { flatten } from './src/geometry.mjs';
import { railShape } from './src/profiles.mjs';
import { B, DATE, H, IFC, NLSFB, free, node, size, type, writeFamilies } from './import-library-parts.mjs';

const read = JSON.parse(readFileSync(new URL('./sources/rails/rails.json', import.meta.url), 'utf8'));
const DENSITY = 7850;
const tenth = (v) => Math.round(v * 10) / 10;

/** Area of a rail in mm² and the depth of its centre of gravity from the top. */
export function areaAndAxis(sizes) {
  const points = flatten(railShape(sizes)[0], 24);
  let [area, moment] = [0, 0];
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    const cross = x1 * y2 - x2 * y1;
    area += cross / 2;
    moment += ((y1 + y2) * cross) / 6;
  });
  return { area, axis: sizes.h / 2 - moment / area };
}
/** The height of the foot that gives the mass, and with a neutral axis the depth of the head as well. */
function solve({ mass, axis, hk, ...sizes }) {
  const wanted = (mass / DENSITY) * 1e6;
  const attempt = (head, foot) => { try { return areaAndAxis({ ...sizes, hk: head, hf: foot }); } catch { return null; } };
  let best = null;
  for (const head of hk ? [hk] : Array.from({ length: 81 }, (_, i) => sizes.h * (0.24 + i * 0.002))) {
    let [low, high] = [0.13 * sizes.h, 0.3 * sizes.h];
    for (let i = 0; i < 30; i += 1) {
      const middle = (low + high) / 2;
      const found = attempt(head, middle);
      if (found ? found.area < wanted : middle < 0.2 * sizes.h) low = middle; else high = middle;
    }
    const found = attempt(head, low);
    if (!found) continue;
    const off = Math.abs(found.area / wanted - 1) * 100 + (axis ? Math.abs(found.axis - axis) : 0);
    if (!best || off < best.off) best = { hk: tenth(head), hf: tenth(low), off };
  }
  if (!best || best.off > 0.5) throw new Error('No rail fits these sizes');
  return { hk: best.hk, hf: best.hf };
}

const LENGTH = free('L', 'L', 'Lengte', 'Length', 1000, 10);
const MASS = { name: 'G', symbol: 'G', kind: 'number', unit: 'kg/m', role: 'fixed', names: [{ language: 'nl', text: 'Massa per meter' }, { language: 'en', text: 'Mass per metre' }] };
const HK = size('hk', 'h_k', 'Hoogte kop', 'Head depth');
const HF = size('hf', 'h_f', 'Hoogte voet in het hart', 'Foot height in the middle');
const TW = size('tw', 't_w', 'Dikte lijf', 'Web thickness');
const K = size('k', 'k', 'Breedte kop', 'Head width');
const TRACK = 'NL-SfB heeft geen code voor spoorwegen.';
const source = (key, name, use) => ({ name, url: read[key].url, consulted: read[key].read, use });

const rails = [
  ...read.arcelormittal.rows.map(([name, other, h, b, k, tw, hk, mass]) => ({ name, other, mass, sizes: { h, b, k, tw, hk } })),
  ...read.bemo.rows.map(([name, other, h, b, k, tw, axis, mass]) => ({ name, other, mass, axis, sizes: { h, b, k, tw } })),
].map((r) => ({ ...r, values: { ...r.sizes, ...solve({ ...r.sizes, mass: r.mass, axis: r.axis }), G: r.mass } })).sort((a, b) => b.mass - a.mass);
const named = ({ name, other }) => [name, ...(other ? [other, other.replace(/ /g, '')] : []), `rail ${name}`, `spoorrail ${name}`].filter((v, i, all) => all.indexOf(v) === i);
const profile = (kind, names) => node('doorsnede', kind, Object.fromEntries(names.map((n) => [n, n])));
const along = node('staaf', 'extrude', { length: 'L' }, { profile: 'doorsnede', material: 'staal' });

const part = (id, name, text, ifc, lod, preview, parameters, nodes, types, sources, note, material) => ({
  id, name, text, folder: 'spoor', category: 'track', material, lod, preview, classification: [IFC(ifc), NLSFB(TRACK)], parameters, nodes, types, sources, note,
});
const SLEEPER = { name: 'Meteoor Railcon, dwarsligger NS90', url: 'https://www.meteoor.nl/producten/railcon/dwarsliggers/ns90-w14', consulted: DATE, use: 'Breedte onder en boven, hoogte en hoogte onder de rail' };
const RAILPRO = { name: 'Railpro, dwarsligger NS90', url: 'https://www.railpro.online/nl_NL/p/dwarsligger-ns90-46e3/5016/', consulted: DATE, use: 'De lengte en de massa' };
const SLEEPER_SHAPE = [['-b / 2', 0], ['b / 2', 0], ['bt / 2', 'h'], ['-bt / 2', 'h']];
const common = rails.filter((r) => ['46E3', '49E1', '54E1', '54E3', '60E1', '60E2'].includes(r.name));

export const FAMILIES = [
  part('spoorstaaf', ['Spoorstaaf', 'Rail'], ['Spoorstaaf met vlakke voet, van licht smalspoor tot hoofdspoor.', 'Flat-bottomed rail, from light narrow-gauge track to main lines.'], 'IfcRail', 300, '54e1',
    [H, B, K, TW, HK, HF, MASS, LENGTH], [profile('rail', ['h', 'b', 'k', 'tw', 'hk', 'hf']), along],
    rails.map((r) => type(`Spoorstaaf ${r.name}`, `Rail ${r.name}`, r.values, named(r), r.name.toLowerCase())),
    [source('arcelormittal', 'ArcelorMittal, Transport Rails, European Standards', 'De maten en de massa'), source('bemo', 'Bemo Rail, Vignola rail', 'De maten, de massa en de neutrale lijn van 46E3, 50E2 en de lichte rails')],
    'Hoogte, breedten, lijfdikte en massa volgens de leverancier. De hoogte van de voet volgt uit de massa. Bij 46E3, 50E2 en de lichte rails volgt de hoogte van de kop uit de neutrale lijn. Hellingen en afrondingen zijn die van 54E1, naar verhouding van de hoogte. Gebruik deze vorm niet om slijtage of passing te controleren.', 'staal'),
  part('groefrail', ['Groefrail', 'Grooved rail'], ['Spoorstaaf met een groef, voor tramsporen in de straat.', 'Rail with a groove, for tram tracks in the street.'], 'IfcRail', 300, '60r2',
    [H, B, TW, size('c', 'c', 'Breedte kop', 'Head width'), size('c1', 'c_1', 'Breedte loopvlak', 'Running surface width'), size('c2', 'c_2', 'Breedte groef', 'Groove width'), MASS, LENGTH],
    [profile('groovedRail', ['h', 'b', 'tw', 'c', 'c1', 'c2']), along],
    read.grooved.rows.map(([name, other, c, c1, c2, G]) => type(`Groefrail ${name}`, `Grooved rail ${name}`, { h: 180, b: 180, tw: 12, c, c1, c2, G }, [name, other, `tramrail ${name}`], name.toLowerCase())),
    [source('grooved', 'ArcelorMittal, Tram Rails', 'De maten, de massa en de tekening van 60R2')],
    'Maten en massa volgens de fabrikant. Groefdiepte, hellingen, afrondingen en de plaats van het lijf komen uit de tekening van 60R2 en zijn voor de andere profielen aangenomen. De berekende massa wijkt hoogstens 2% af van de opgegeven massa.', 'staal'),
  part('dwarsligger-beton', ['Dwarsligger, beton', 'Sleeper, concrete'], ['Voorgespannen betonnen dwarsligger voor normaalspoor.', 'Prestressed concrete sleeper for standard-gauge track.'], 'IfcTrackElement', 200, 'ns90',
    [size('l', 'l', 'Lengte', 'Length'), size('b', 'b', 'Breedte onder', 'Width at the bottom'), size('bt', 'b_t', 'Breedte boven', 'Width at the top'), H],
    [node('vorm', 'outline', { loops: SLEEPER_SHAPE }), node('dwarsligger', 'piece', { x0: 0, length: 'l', model: true }, { profile: 'vorm', material: 'beton-prefab' }), node('doorsnede', 'region', { loops: SLEEPER_SHAPE }, { material: 'beton-prefab' })],
    [type('Dwarsligger NS90', 'Sleeper NS90', { l: 2520, b: 300, bt: 171, h: 233 }, ['NS90', '14-002', 'biels', 'betonbiels', '2520x300x233'], 'ns90')],
    [SLEEPER, RAILPRO], 'Vereenvoudigd: de schuine vlakken onder de rails, het lagere midden, de voorspanstrengen en de bevestiging zijn niet getekend. De echte massa is 277 tot 286 kg; het getekende blok is zwaarder.', 'beton-prefab'),
  part('ballastspoor', ['Ballastspoor', 'Ballasted track'], ['Spoor met twee spoorstaven op betonnen dwarsliggers in ballast.', 'Track with two rails on concrete sleepers in ballast.'], 'IfcRailway', 300, '54e1',
    [H, B, K, TW, HK, HF, size('s', 's', 'Spoorwijdte', 'Track gauge'), free('hoh', 'a', 'Afstand dwarsliggers', 'Sleeper spacing', 600, 350), free('hb', 'h_b', 'Ballast onder dwarsligger', 'Ballast below the sleeper', 300, 50), free('sb', 'b_s', 'Ballast naast dwarsligger', 'Ballast beside the sleeper', 400, 0), free('L', 'L', 'Lengte', 'Length', 2400, 1000)],
    [profile('rail', ['h', 'b', 'k', 'tw', 'hk', 'hf']), node('spoor', 'track', { gauge: 's', railHeight: 'h', railHead: 'k', pad: 7, sleeperLength: 2520, sleeperWidth: 300, sleeperTop: 171, sleeperHeight: 214, spacing: 'hoh', depth: 'hb', shoulder: 'sb', length: 'L' }, { profile: 'doorsnede', rail: 'staal', sleeper: 'beton-prefab', ballast: 'grondstof-grind' })],
    common.map((r) => { const { G, ...values } = r.values; return type(`Ballastspoor met ${r.name}`, `Ballasted track with ${r.name}`, { ...values, s: 1435 }, [r.name, ...(r.other ? [r.other] : []), 'spoor', 'treinspoor', 'normaalspoor'], r.name.toLowerCase()); }),
    [source('arcelormittal', 'ArcelorMittal, Transport Rails, European Standards', 'De spoorstaven'), source('bemo', 'Bemo Rail, Vignola rail', 'De spoorstaaf 46E3'), SLEEPER, RAILPRO],
    'De bovenkant van de spoorstaven ligt op nul. De spoorwijdte is 1435 mm. De ballast onder en naast de dwarsliggers, het talud van 1 op 1,5 en de onderlegplaat van 7 mm zijn een voorbeeld; de spoorbeheerder bepaalt die maten. Het volume van de ballast is niet verminderd met dat van de dwarsliggers. De spoorstaven staan recht en de bevestiging is niet getekend.', 'grondstof-grind'),
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-track.mjs')) writeFamilies(FAMILIES);
