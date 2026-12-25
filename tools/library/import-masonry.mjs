// Makes the supports for a brick outer leaf. The shape follows the way the makers draw it; the sizes
// of the bolts, the channels and the place of the pressure bolt are theirs, the rest is an example.
//   node tools/library/import-masonry.mjs
import { DATE, PLACE, family, free, node, size, type, writeFamilies } from './import-library-parts.mjs';

const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const STEEL = { name: 'staal', kind: 'choice', unit: '1', role: 'type', choices: ['staal-thermisch-verzinkt', 'staal-rvs'], ifc: 'Material', names: T('Materiaal', 'Material') };
const between = (parameter, maximum) => ({ ...parameter, maximum });
const PARAMETERS = [
  size('c', 'c', 'Spouw', 'Cavity', { ifc: 'CavityWidth' }), size('u', 'u', 'Onderkant vloer boven oplegvlak', 'Underside of floor above bearing', { minimum: 0 }),
  { name: 'd', symbol: 'M', kind: 'integer', unit: 'mm', role: 'fixed', minimum: 12, names: T('Bout of anker', 'Bolt or anchor') }, STEEL,
  between(free('L', 'L', 'Lengte', 'Length', 1200, 200), 6000), between(free('hoh', 'a', 'Grootste afstand consoles', 'Largest bracket spacing', 750, 200), 1500), free('e', 'e', 'Afstand console tot einde', 'Bracket to end', 225, 40),
  between(free('b', 'b', 'Breedte been onder steen', 'Leg under the brick', 85, 40), 200), between(free('h', 'h', 'Hoogte staand been', 'Upright leg', 90, 40), 300), between(free('t', 't', 'Dikte hoeklijn', 'Angle thickness', 6, 4), 15),
  between(free('hb', 'h_b', 'Hoogte bevestiging boven onderkant vloer', 'Fixing above underside of floor', 110, 90), 400), between(free('w', 'w', 'Breedte console', 'Bracket width', 50, 40), 120), between(free('tc', 't_c', 'Plaatdikte console', 'Bracket plate thickness', 4, 3), 10),
];
const draw = (fixing) => [node('drager', 'shelfAngle', { length: 'L', cavity: 'c', below: 'u', leg: 'b', upright: 'h', t: 't', rise: 'hb', web: 'w', plate: 'tc', spacing: 'hoh', end: 'e', bolt: 'd', embed: 'd * 10 - 30', material: 'staal' }, { fixing })];
const CAVITIES = [100, 120, 140, 160, 180, 200, 220];
const sizes = (rail) => [12, 16].flatMap((d) => [0, 100].flatMap((u) => CAVITIES.map((c) => ({
  ...type(`Geveldrager spouw ${c}, M${d}${u ? ', onder de vloer' : ''}`, `Brick support cavity ${c}, M${d}${u ? ', below the floor' : ''}`, { c, u, d, staal: 'staal-thermisch-verzinkt' }, [`spouw ${c}`, `GD ${c}`, rail ? `ankerrail ${d === 12 ? '38/17' : '50/30'}` : `chemisch anker M${d}`]),
  id: `s${c}-m${d}${u ? '-onder' : ''}`,
}))));
const SOURCES = [
  { name: 'Vebo Staal, Verwerkingsadvies geveldragers, 2026', url: 'https://www.vebo.nl/hubfs/8.%20Vebo/Vebo%20-%20Downloads/Verwerkingsadviezen/Vebo%20Staal%20B.V.-Verwerkingsadvies-Geveldragers-2026.pdf', consulted: DATE, use: 'De opbouw, de plaats van de drukbout en de grootste afstand van de consoles' },
  { name: 'Nehobo Beton & Staal, Stalen lateien en geveldragers, 2017', url: 'https://www.joostdevree.nl/images/l/latei_16_nehobo_staal_brochure_2017-1_www_nehobo_nl.pdf', consulted: DATE, use: 'De bouten, de ankerrails en de vormen van de console' },
];
const NOTE = 'De drukbout zit 44 mm boven de onderkant van de vloer. Hoeklijn, console en plaatdikten zijn een voorbeeld: de leverancier berekent ze per project. De stelplaat is zonder sleufgat getekend; vulplaten en de vloer zelf zijn niet getekend.';
const support = (id, name, text, fixing) => ({ ...family(id, name, text, '21-wanden', 'masonry', 'IfcDiscreteAccessory', PLACE, 350, 's160-m12', PARAMETERS, draw(fixing), sizes(fixing === 'rail'), '', NOTE, 'staal-thermisch-verzinkt'), sources: SOURCES });
export const FAMILIES = [
  support('geveldrager', ['Geveldrager met ankerrail', 'Brick support with cast-in channel'], ['Hoeklijn op consoles die het buitenblad draagt, met hamerkopbouten in een ingestorte ankerrail.', 'Angle on brackets that carries the outer leaf, with T-head bolts in a cast-in channel.'], 'rail'),
  support('geveldrager-anker', ['Geveldrager met ankers', 'Brick support with anchors'], ['Hoeklijn op consoles die het buitenblad draagt, met chemische ankers in de vloerrand.', 'Angle on brackets that carries the outer leaf, with bonded anchors in the edge of the floor.'], 'anchor'),
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-masonry.mjs')) writeFamilies(FAMILIES);
