// Makes the sewers and pits, the loose kerbs and tiles and the fixed parts of a garden.
// Sizes come from the data sheets and pages that every component names; the rest is assumed.
//   node tools/library/import-sewer.mjs
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { T, box, flag, free, node, on, pose, ringOf, field, shell, size, whole, wide } from './climate.mjs';
import { row } from './import-cladding.mjs';
import { nlcs } from './src/coding.mjs';
import { facing, post, sideways, upright } from './shapes.mjs';
import { READ } from './import-landscape.mjs';

const REASON = 'De NL-SfB geldt voor gebouwen; dit onderdeel ligt in de grond of op het terrein.';
const CONCRETE = 'beton-prefab';
const IRON = 'staal-gietijzer';
const PLASTIC = 'kunststof';
const own = { name: 'OpenAEC Foundation', consulted: READ, use: 'De vorm en de aangenomen maten' };
/** A long part with its section as the drawing. */
const drawnOut = (id, loops) => [{ id: 'vorm', type: 'outline@1', inputs: [named(loops)] }, node(id, 'piece', { x0: 0, length: 'L', model: true }, { profile: 'vorm', material: CONCRETE }), { id: 'doorsnede', type: 'region@1', inputs: [named(loops), { name: 'material', text: CONCRETE }] }];
const named = (loops) => ({ name: 'loops', loops: loops.map((l) => l.map(([x, y]) => ({ x: String(x), y: String(y) }))) });
const web = (name, url, use) => ({ name, url, consulted: READ, use });
const part = (folder, category) => (id, name, text, ifc, code, options) => ({
  id, name, text, folder, category, lod: 300, material: CONCRETE, classification: [IFC(ifc), NLSFB(REASON), nlcs(code)], preview: options.types[0].id, sources: [own], ...options, nodes: options.nodes.flat(9),
});
const sewer = part('riolering', 'sewer');
const pave = part('verharding', 'paving');
const garden = part('landschap', 'landscape');
const B = size('b', 'b', 'Breedte', 'Width');
const L = size('l', 'l', 'Lengte', 'Length');
const H = size('h', 'h', 'Hoogte', 'Height');
const D = size('d', 'd', 'Diameter', 'Diameter');
const TW = size('tw', 't_w', 'Wanddikte', 'Wall thickness');
const TB = size('tb', 't_b', 'Bodemdikte', 'Base thickness');
const DL = size('dl', 'd_l', 'Aansluiting', 'Connection');
const LONG = (value = 2400, maximum = 12000) => wide('L', 'L', 'Lengte', 'Length', value, 200, maximum);
const both = (f) => [-1, 1].map(f);
const ASSUMED = 'De maten zijn gangbare maten en aangenomen; kijk voor een bestelling bij de leverancier.';
const pipeAt = (id, axis, from, to, z, d, t, material) => node(id, 'turn', { section: [[from, `${d} / 2 - ${t}`], [to, `${d} / 2 - ${t}`], [to, `${d} / 2`], [from, `${d} / 2`]], dx: 0, dy: 0, dz: z }, { material, ...(axis === 'x' ? {} : { axis }) });
const round = (r, z, n = 32) => ringOf(r, n, [0, z]);

const PITS = [
  sewer('inspectieput-vierkant', ['Inspectieput, vierkant', 'Manhole, square'], ['Betonnen put met een stroomprofiel in de bodem, een dekplaat met mangat en twee buisaansluitingen.', 'Concrete manhole with a channel in its base, a cover slab with an opening and two pipe connections.'], 'IfcDistributionChamberElement', 'RI-DWA_RIOOLPUT_INSPECTIEPUT_BETON', {
    parameters: [B, wide('h', 'h', 'Hoogte binnenwerks', 'Inside height', 1500, 1000, 6000), TW, TB, DL, size('dm', 'd_m', 'Mangat', 'Opening')],
    nodes: [box('bodem', ['-b/2 - tw', 'b/2 + tw'], ['-b/2 - tw', 'b/2 + tw'], ['-tb', 0], CONCRETE),
      both((s, i) => facing(`wand-${i + 1}`, [[['-b/2 - tw', 0], ['b/2 + tw', 0], ['b/2 + tw', 'h'], ['-b/2 - tw', 'h']], round('dl/2', 'dl/2 + 40')], s < 0 ? '-b/2 - tw' : 'b/2', 'tw', CONCRETE, 0)),
      both((s, i) => box(`wand-${i + 3}`, s < 0 ? ['-b/2 - tw', '-b/2'] : ['b/2', 'b/2 + tw'], ['-b/2', 'b/2'], [0, 'h'], CONCRETE)),
      facing('profiel', [[['-b/2', 0], ['b/2', 0], ['b/2', 'dl/2 + 90'], ['dl/2', 'dl/2 + 40'], ...Array.from({ length: 9 }, (_, i) => (i + 1) * 18).map((a) => [`${Math.cos((a * Math.PI) / 180).toFixed(5)} * dl/2`, `dl/2 + 40 - ${Math.sin((a * Math.PI) / 180).toFixed(5)} * dl/2`]), ['-dl/2', 'dl/2 + 40'], ['-b/2', 'dl/2 + 90']]], '-b/2', 'b', 'beton', 0),
      upright('dekplaat', [field('b/2 + tw', 'b/2 + tw'), ringOf('dm/2')], 'h', 150, CONCRETE),
      Array.from({ length: 5 }, (_, i) => box(`klimijzer-${i + 1}`, ['b/2 - 120', 'b/2'], [-150, 150], [`h - ${250 + 300 * i} * min(1, h / 1700)`, `h - ${250 + 300 * i} * min(1, h / 1700) + 20`], 'staal-rvs'))],
    types: [[800, 300, 1000], [800, 500, 1500], [1000, 700, 1500]].map(([b, dl, h]) => ({ ...type(`Inspectieput ${b} x ${b}, aansluiting Ø${dl}`, `Manhole ${b} x ${b}, connection Ø${dl}`, { b, tw: 100, tb: 120, dl, dm: 600 }, [`${b}x${b}`, 'rioolput', 'controleput', 'betonput'], `${b}-d${dl}`) })),
    note: 'Wand, bodem en de grootste aansluiting komen van de bronnen. Het stroomprofiel, de dekplaat van 150 mm en de klimijzers zijn aangenomen. De voegen tussen de putdelen zijn niet getekend.',
    sources: [web('Martens beton, inspectieput Mikz', 'https://martensgroep.eu/nl/file-download/download/public/9179', 'De inwendige maat, de wand en de bodem'), web('Gemeente Rotterdam, standaarddetails riolering', 'https://www.rotterdam.nl/media/2020', 'De grootste aansluiting'), own],
  }),
  sewer('inspectieput-rond', ['Inspectieput, rond', 'Manhole, round'], ['Ronde betonnen put van ringen, met dekplaat en twee aansluitmoffen.', 'Round concrete manhole of rings, with a cover slab and two connection sockets.'], 'IfcDistributionChamberElement', 'RI-DWA_RIOOLPUT_INSPECTIEPUT_BETON', {
    parameters: [D, wide('h', 'h', 'Hoogte binnenwerks', 'Inside height', 1500, 700, 6000), TW, TB, DL, size('dm', 'd_m', 'Mangat', 'Opening')],
    nodes: [post('put', [['-tb', 0], ['-tb', 'd/2 + tw'], ['h', 'd/2 + tw'], ['h', 'd/2'], [0, 'd/2'], [0, 0]], CONCRETE), upright('dekplaat', [ringOf('d/2 + tw'), ringOf('dm/2')], 'h', 150, CONCRETE), both((s, i) => pipeAt(`mof-${i + 1}`, 'y', s < 0 ? '-d/2 - tw - 120' : 'd/2 + tw', s < 0 ? '-d/2 - tw' : 'd/2 + tw + 120', 'dl/2 + 40', 'dl + 50', 20, PLASTIC)),
      Array.from({ length: 4 }, (_, i) => box(`klimijzer-${i + 1}`, ['d/2 - 130', 'd/2'], [-150, 150], [`h * ${0.25 + 0.2 * i}`, `h * ${0.25 + 0.2 * i} + 20`], 'staal-rvs'))],
    types: [[800, 165, 150, 250], [1000, 165, 150, 400]].map(([d, tw, tb, dl]) => type(`Inspectieput Ø${d}`, `Manhole Ø${d}`, { d, tw, tb, dl, dm: 600 }, [`Ø${d}`, 'rioolput', 'controleput'], `d${d}`)),
    note: 'De wand en de bodem van Ø800 komen van de bron; voor Ø1000 zijn dezelfde diktes aangenomen. De moffen geven alleen de plaats van de buizen aan; het gat in de ronde wand is niet getekend.',
    sources: [web('Tubobel, inspectieput Capitan 800 mm', 'https://data.tubobel.group/fiches/inspectieputten/Inspectieputten-Capitan-800mm-Basiselementen.pdf', 'De wand, de bodem en de buitenmaat van Ø800'), own],
  }),
  sewer('put-kunststof', ['Inspectieput, kunststof', 'Inspection chamber, plastic'], ['Kunststof put met een schacht, een bodem met drie aansluitingen en een deksel.', 'Plastic chamber with a shaft, a base with three connections and a cover.'], 'IfcDistributionChamberElement', 'RI-DWA_RIOOLPUT_KUNSTSTOF', {
    material: PLASTIC, parameters: [D, wide('h', 'h', 'Hoogte', 'Height', 1200, 500, 4000), TW, DL],
    nodes: [post('schacht', [[0, 0], [0, 'd/2'], ['h - 60', 'd/2'], ['h - 60', 'd/2 - tw'], ['2 * tw', 'd/2 - tw'], ['2 * tw', 0]], PLASTIC), [0, 1, 2, 3].map((k) => post(`rib-${k + 1}`, shell([[`dl + 160 + ${k} * (h - dl - 320) / 3`, 'd/2'], [`dl + 190 + ${k} * (h - dl - 320) / 3`, 'd/2']], 0, 14), PLASTIC)), both((s, i) => pipeAt(`aansluiting-${i + 1}`, 'x', s < 0 ? '-d/2 - 110' : 'd/2 - tw', s < 0 ? 'tw - d/2' : 'd/2 + 110', 'dl/2 + 40', 'dl', 'max(3, 0.03 * dl)', PLASTIC)), pipeAt('aansluiting-3', 'y', 'd/2 - tw', 'd/2 + 110', 'dl/2 + 40', 'dl', 'max(3, 0.03 * dl)', PLASTIC), post('deksel', [['h - 60', 0], ['h - 60', 'd/2 + 35'], ['h', 'd/2 + 35'], ['h', 0]], IRON)],
    types: [[315, 160, 6], [425, 200, 8], [600, 315, 10]].map(([d, dl, tw]) => type(`Kunststof put Ø${d}, aansluiting Ø${dl}`, `Plastic chamber Ø${d}, connection Ø${dl}`, { d, dl, tw }, [`Ø${d}`, 'ontstoppingsput', 'PP', 'PVC', 'huisaansluiting'], `d${d}`)), colours: { schacht: [0.55, 0.32, 0.2, 0.3], rib: [0.55, 0.32, 0.2, 0.3], aansluiting: [0.6, 0.36, 0.22, 0.3], deksel: [0.25, 0.26, 0.28, 0.4] }, note: ASSUMED,
  }),
  sewer('infiltratieput', ['Infiltratieput', 'Soakaway'], ['Put van betonringen zonder bodem, omgeven door grind, waaruit regenwater in de grond zakt.', 'Pit of concrete rings without a base, surrounded by gravel, from which rainwater sinks into the soil.'], 'IfcDistributionChamberElement', 'RI-HWA_RIOOLPUT', {
    parameters: [D, wide('n', 'n', 'Aantal ringen', 'Number of rings', 3, 1, 8), size('hr', 'h_r', 'Hoogte ring', 'Height of a ring'), TW, size('g', 'g', 'Dikte grind', 'Thickness of the gravel')].map((p) => (p.name === 'n' ? { ...p, kind: 'integer', unit: '1' } : p)),
    nodes: [post('grind', [['-g', 0], ['-g', 'd/2 + tw + g'], ['0.8 * n * hr', 'd/2 + tw + g'], ['0.8 * n * hr', 'd/2 + tw'], [0, 'd/2 + tw'], [0, 0]], 'grondstof-grind'), pose('ringen', { countZ: 'n', stepZ: 'hr' }), ...on('ringen', post('ring', [[2, 'd/2'], [2, 'd/2 + tw'], ['hr - 2', 'd/2 + tw'], ['hr - 2', 'd/2']], CONCRETE)), post('deksel', [['n * hr', 0], ['n * hr', 'd/2 + tw'], ['n * hr + 80', 'd/2 + tw'], ['n * hr + 80', 0]], CONCRETE)],
    types: [[800, 500, 60], [1000, 500, 70]].map(([d, hr, tw]) => type(`Infiltratieput Ø${d}`, `Soakaway Ø${d}`, { d, hr, tw, g: 300 }, [`Ø${d}`, 'zakput', 'wadi', 'regenwater', 'putring'], `d${d}`)), note: `${ASSUMED} De gaten in de ringen zijn niet getekend.`,
  }),
  sewer('uitstroombak', ['Uitstroombak', 'Outfall'], ['Betonnen bak in een talud, waar een riool of drain in een sloot uitkomt.', 'Concrete box in a slope, where a sewer or drain discharges into a ditch.'], 'IfcDistributionChamberElement', 'RI-DRAINAGE_UITLAATCONSTRUCTIE', {
    parameters: [B, L, H, DL], nodes: [box('bodem', ['-b/2', 'b/2'], [0, 'l'], [0, 80], CONCRETE), facing('achterwand', [[['-b/2', 80], ['b/2', 80], ['b/2', 'h'], ['-b/2', 'h']], round('dl/2', 'dl/2 + 100')], 'l - 80', 80, CONCRETE, 0), both((s, i) => sideways(`vleugel-${i + 1}`, [[[0, 80], ['l - 80', 80], ['l - 80', 'h'], [0, 160]]], s < 0 ? '-b/2' : 'b/2 - 80', 80, CONCRETE))],
    types: [[600, 900, 600, 160], [800, 1200, 750, 315], [1100, 1600, 1000, 500]].map(([b, l, h, dl]) => type(`Uitstroombak voor buis Ø${dl}`, `Outfall for pipe Ø${dl}`, { b, l, h, dl }, [`Ø${dl}`, 'taludbak', 'uitmonding', 'lozingspunt'], `d${dl}`)), note: ASSUMED,
  }),
];

const egg = (grow) => {
  // The common egg: a top of radius r, a foot of radius r/2 and sides of radius 3r, b = 2r wide and 3r high.
  const arc = (cx, cy, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n).map((a) => [cx + (r) * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]);
  const s = Math.atan2(-1.5, 2);
  const half = [...arc(0, 0, 1, Math.PI / 2, 0, 10), ...arc(-2, 0, 3, 0, s, 8).slice(1), ...arc(0, -1.5, 0.5, s, -Math.PI / 2, 5).slice(1)];
  return [...half, ...half.slice(1, -1).reverse().map(([x, y, nx, ny]) => [-x, y, -nx, ny])].map(([x, y, nx, ny]) => [`${x.toFixed(5)} * b/2 + ${nx.toFixed(5)} * (${grow})`, `${y.toFixed(5)} * b/2 + ${ny.toFixed(5)} * (${grow})`]).reverse();
};
const PVC = web('Deschacht, PVC-mofbuis BENOR', 'https://assets.deschacht.eu/nl-be/fc/3061/3879cda6/pvc-mofbuis-grijs-benor-110x3-2mm-sn4-8-5m.pdf', 'De diameter en de wanddikte');
const socketed = (id, d, t, out, material) => node(id, 'turn', { section: [['0', `${d}/2 - ${t}`], ['L', `${d}/2 - ${t}`], ['L', `${d}/2`], [out, `${d}/2`], [`0.75 * ${out}`, `${d}/2 + 1.15 * ${t}`], ['0', `${d}/2 + 1.15 * ${t}`]] }, { material });
const PIPES = [
  sewer('rioolbuis-beton', ['Rioolbuis, beton', 'Sewer pipe, concrete'], ['Ronde betonnen buis met een mof aan één kant.', 'Round concrete pipe with a socket at one end.'], 'IfcPipeSegment', 'RI-DWA_RIOOLLEIDING_BETON', {
    parameters: [size('di', 'd_i', 'Inwendige diameter', 'Inside diameter'), TW, LONG(2400, 2400)], nodes: [socketed('buis', '(di + 2 * tw)', 'tw', 140, CONCRETE)],
    types: [[300, 55], [400, 55], [500, 70], [600, 85], [700, 95], [800, 105], [1000, 125]].map(([di, tw]) => type(`Betonbuis Ø${di}`, `Concrete pipe Ø${di}`, { di, tw }, [`Ø${di}`, `rond ${di}`, 'betonriool'], `d${di}`)), preview: 'd500', note: 'De mof is aangenomen; de rubberring is niet getekend.',
    sources: [web('Martens beton, ronde buizen', 'https://martensgroep.eu/nl/file-download/download/public/9610', 'De diameter, de wand en de lengte'), own],
  }),
  sewer('rioolbuis-ei', ['Rioolbuis, eivormig', 'Sewer pipe, egg-shaped'], ['Betonnen buis met een eivormige doorsnede, die ook bij weinig water schoon blijft.', 'Concrete pipe with an egg-shaped section that stays clean with little water too.'], 'IfcPipeSegment', 'RI-DWA_RIOOLLEIDING_BETON_EI', {
    parameters: [B, H, TW, LONG(2400, 2400)], nodes: [drawnOut('buis', [egg('tw'), egg('0')])],
    types: [[400, 600, 80], [600, 900, 110]].map(([b, h, tw]) => type(`Eivormige buis ${b}/${h}`, `Egg-shaped pipe ${b}/${h}`, { b, h, tw }, [`${b}/${h}`, `ei ${b}/${h}`, 'eiprofiel'], `${b}-${h}`)), note: 'De wanddikte is aangenomen en overal gelijk; echte buizen hebben een vlakke voet.',
    sources: [web('Giverbo, eivormige buizen', 'https://www.giverbo.nl/producten-group/1415/ei-vormige-buizen', 'De inwendige maat en de lengte'), own],
  }),
  sewer('rioolbuis-pvc', ['Rioolbuis, PVC', 'Sewer pipe, PVC'], ['Kunststof buis voor buitenriolering met een mof aan één kant.', 'Plastic pipe for outdoor sewers with a socket at one end.'], 'IfcPipeSegment', 'RI-DWA_RIOOLLEIDING_PVC', {
    material: PLASTIC, parameters: [D, TW, LONG(2000, 5000)], nodes: [socketed('buis', 'd', 'tw', '0.6 * d + 40', PLASTIC)],
    types: [[110, 3.2, 3.2], [125, 3.2, 3.7], [160, 4, 4.7], [200, 4.9, 5.9], [250, 6.2, 7.3], [315, 7.7, 9.2], [400, 9.8, 11.7]].flatMap(([d, a, b]) => (a === b ? [[d, a, 'SN4/SN8']] : [[d, a, 'SN4'], [d, b, 'SN8']])).map(([d, tw, sn]) => type(`PVC-buis Ø${d} x ${String(tw).replace('.', ',')}, ${sn}`, `PVC pipe Ø${d} x ${tw}, ${sn}`, { d, tw }, [`Ø${d}`, `${d}x${tw}`, sn, 'rioolbuis', 'HWA', 'DWA'], `d${d}-${sn.toLowerCase().replace('/', '-')}`)), preview: 'd160-sn4', colours: { buis: [0.62, 0.36, 0.22, 0.35] }, note: 'De vorm en de lengte van de mof zijn aangenomen.', sources: [PVC, own],
  }),
  sewer('drainagebuis', ['Drainagebuis', 'Drain pipe'], ['Geribbelde kunststof buis die grondwater afvoert.', 'Corrugated plastic pipe that drains groundwater.'], 'IfcPipeSegment', 'RI-DRAINAGE_DRAIN_PVC', {
    material: PLASTIC, parameters: [D, wide('L', 'L', 'Lengte', 'Length', 500, 100, 3000), { ...flag('kokos', 'Omhuld', 'Wrapped') }], nodes: [node('buis', 'turn', { section: [[0, '0.45 * d'], ['L', '0.45 * d'], ['L', '0.47 * d'], [0, '0.47 * d']] }, { material: PLASTIC }), pose('ribben', { countX: 'round(L / 12.5)', stepX: 'L / round(L / 12.5)' }), ...on('ribben', node('rib', 'turn', { section: [[0, '0.46 * d'], [6, '0.46 * d'], [5, '0.5 * d'], [1, '0.5 * d']] }, { material: PLASTIC })), pose('omhuld', { countX: 'if(kokos, 1, 0)' }), ...on('omhuld', node('omhulling', 'turn', { section: [['0.25 * L', '0.5 * d'], ['L', '0.5 * d'], ['L', '0.5 * d + 8'], ['0.25 * L', '0.5 * d + 8']] }, { material: 'textiel' }))],
    types: [65, 80, 100].flatMap((d) => [[d, false], [d, true]]).map(([d, kokos]) => type(`Drainagebuis Ø${d}${kokos ? ', omhuld' : ''}`, `Drain pipe Ø${d}${kokos ? ', wrapped' : ''}`, { d, kokos }, [`Ø${d}`, 'drain', 'drainage', ...(kokos ? ['kokos', 'PP450'] : [])], `d${d}${kokos ? '-omhuld' : ''}`)), colours: { buis: [0.86, 0.68, 0.16, 0.3], rib: [0.86, 0.68, 0.16, 0.3], omhulling: [0.5, 0.38, 0.24, 0.05] }, note: `${ASSUMED} De sleufjes zijn niet getekend; de omhulling is voor een deel weggelaten om de buis te laten zien.`,
  }),
  sewer('duiker-rechthoekig', ['Duikerelement, rechthoekig', 'Box culvert'], ['Rechthoekig betonelement dat water onder een weg door leidt.', 'Rectangular concrete unit that takes water below a road.'], 'IfcPipeSegment', 'KW-KUNSTWERK_DUIKER', {
    parameters: [size('b', 'b', 'Breedte binnenwerks', 'Inside width'), size('h', 'h', 'Hoogte binnenwerks', 'Inside height'), TW, LONG(1500, 1500)],
    nodes: [drawnOut('element', [[['-b/2 - tw', '-tw'], ['b/2 + tw', '-tw'], ['b/2 + tw', 'h + tw'], ['-b/2 - tw', 'h + tw']], [['-b/2 + 150', 0], ['b/2 - 150', 0], ['b/2', 150], ['b/2', 'h - 150'], ['b/2 - 150', 'h'], ['-b/2 + 150', 'h'], ['-b/2', 'h - 150'], ['-b/2', 150]]])],
    types: [[1500, 1000, 180], [1000, 1500, 180], [2000, 1500, 200]].map(([b, h, tw]) => type(`Duikerelement ${b} x ${h}`, `Box culvert ${b} x ${h}`, { b, h, tw }, [`${b}x${h}`, 'duiker', 'koker', 'kokerprofiel'], `${b}x${h}`)), note: 'De afschuining van 150 mm in de hoeken is aangenomen. De verbinding tussen de elementen is niet getekend.',
    sources: [web('Kijlstra, duikerelementen', 'https://www.kijlstra.eu/specialiteiten/m-s-duikerelementen/', 'De binnenmaat, de wand en de lengte'), own],
  }),
];

const slots = (id, half, z) => [-3, -2, -1, 0, 1, 2, 3].map((k) => box(`${id}-${k + 4}`, [`-0.72 * ${half} * ${Math.sqrt(1 - (k / 4.4) ** 2).toFixed(3)}`, `0.72 * ${half} * ${Math.sqrt(1 - (k / 4.4) ** 2).toFixed(3)}`], [`${k} * ${half} / 4.6 - 9`, `${k} * ${half} / 4.6 + 9`], [z, `${z} + 5`], IRON));
const COVERS = [
  sewer('putrand-rond', ['Putrand met deksel, rond', 'Manhole cover, round'], ['Ronde rand van beton en gietijzer met een gietijzeren deksel.', 'Round frame of concrete and cast iron with a cast-iron cover.'], 'IfcDistributionChamberElement', 'RI-DWA_PUTDEKSELNIVEAU', {
    material: IRON, parameters: [size('du', 'd_u', 'Uitwendige diameter', 'Outside diameter'), size('dm', 'd_m', 'Mangat', 'Opening'), H], nodes: [post('rand-beton', [[0, 'dm/2 + 12'], [0, 'du/2'], ['h', 'du/2'], ['h', 'dm/2 + 45']], CONCRETE), post('rand-ijzer', [[0, 'dm/2'], [0, 'dm/2 + 12'], ['h', 'dm/2 + 45'], ['h', 'dm/2 + 30'], ['h - 50', 'dm/2 + 28'], ['h - 50', 'dm/2']], IRON), post('deksel', [['h - 50', 0], ['h - 50', 'dm/2 + 26'], ['h - 5', 'dm/2 + 26'], ['h - 5', 0]], IRON), slots('nok', 'dm/2', 'h - 5')],
    types: [type('Putrand Ø785, mangat Ø610, D400', 'Manhole cover Ø785, opening Ø610, D400', { du: 785, dm: 610, h: 160 }, ['D400', 'putdeksel', 'putafdekking', 'beton-gietijzer'], 'd785-d400')], note: 'De doorsnede van de rand en het reliëf op het deksel zijn aangenomen.', sources: [web('Aquafix, putrand rond beton/gietijzer', 'https://aquafix.nl/nl/producten/112818/putrand-rond-beton-gietijzer', 'De diameters, de hoogte en de klasse'), own],
  }),
  sewer('putrand-vierkant', ['Putrand met deksel, vierkant', 'Manhole cover, square'], ['Vierkante gietijzeren rand met een rond deksel.', 'Square cast-iron frame with a round cover.'], 'IfcDistributionChamberElement', 'RI-DWA_PUTDEKSELNIVEAU', {
    material: IRON, parameters: [B, size('dm', 'd_m', 'Mangat', 'Opening'), H], nodes: [upright('voet', [field('b/2', 'b/2'), ringOf('dm/2')], 0, 15, IRON), upright('rand', [field('b/2 - 25', 'b/2 - 25'), ringOf('dm/2 + 28')], 15, 'h - 15', IRON), post('deksel', [['h - 45', 0], ['h - 45', 'dm/2 + 25'], ['h - 5', 'dm/2 + 25'], ['h - 5', 0]], IRON), slots('nok', 'dm/2', 'h - 5')],
    types: [[735, 520, 75], [735, 520, 100], [735, 520, 175], [740, 600, 170], [740, 600, 240]].map(([b, dm, h]) => type(`Putrand ${b} x ${b} x ${h}, mangat Ø${dm}`, `Manhole cover ${b} x ${b} x ${h}, opening Ø${dm}`, { b, dm, h }, [`${b}x${b}x${h}`, 'D400', 'putdeksel', 'putafdekking'], `${b}-${dm}-${h}`)), note: 'De doorsnede van de rand en het reliëf op het deksel zijn aangenomen.', sources: [web('SVA, putafdekkingen', 'https://data.sva.group/Brochures/SVA-Putafdekkingen-2022.pdf', 'De maten van 740 x 740'), web('Aquafix, putranden', 'https://aquafix.nl/', 'De maten van 735 x 735'), own],
  }),
  sewer('infiltratiekrat', ['Infiltratiekrat', 'Infiltration crate'], ['Open kunststof krat die regenwater bergt en in de grond laat zakken, te stapelen en te koppelen.', 'Open plastic crate that stores rainwater and lets it sink into the soil, to stack and connect.'], 'IfcTank', 'RI-ITR_RESERVOIR_INFILTRATIERESERVOIR', {
    material: PLASTIC, parameters: [L, B, H, whole('nx', 'n_x', 'Aantal in de lengte', 'Number along the length', 1, 1, 10), whole('ny', 'n_y', 'Aantal in de breedte', 'Number along the width', 1, 1, 10), whole('nz', 'n_z', 'Aantal lagen', 'Number of layers', 1, 1, 4)],
    nodes: [pose('kratten', { countX: 'nx', stepX: 'l', countY: 'ny', stepY: 'b', countZ: 'nz', stepZ: 'h' }), pose('regels', { countZ: 3, stepZ: '(h - 20) / 2' }, 'kratten'), pose('langs', { countY: 7, stepY: '(b - 14) / 6' }, 'regels'), ...on('langs', box('regel-lang', [2, 'l - 2'], [2, 12], [2, 18], PLASTIC)), pose('dwars', { countX: 13, stepX: '(l - 14) / 12' }, 'regels'), ...on('dwars', box('regel-dwars', [2, 12], [2, 'b - 2'], [2, 18], PLASTIC)), pose('kolommen', { countX: 4, stepX: '(l - 74) / 3', countY: 3, stepY: '(b - 74) / 2' }, 'kratten'), ...on('kolommen', box('kolom', [2, 72], [2, 72], [18, 'h - 18'], PLASTIC))],
    types: [type('Infiltratiekrat 1200 x 600 x 400', 'Infiltration crate 1200 x 600 x 400', { l: 1200, b: 600, h: 400 }, ['1200x600x400', '288 liter', 'regenwater', 'waterberging'], '1200x600x400')], colours: { 'regel-lang': [0.2, 0.42, 0.3, 0.3], 'regel-dwars': [0.2, 0.42, 0.3, 0.3], kolom: [0.17, 0.36, 0.26, 0.3] }, note: 'Eén krat bergt 274 liter. Het raster is aangenomen; het geotextiel eromheen is niet getekend.', sources: [web('Wildkamp, infiltratiekrat 288 liter', 'https://www.wildkamp.nl/product/heitkerbloc-infiltratiekrat-geotextiel-omhulling-600-x-1200-x-400-mm-288-l/15004260', 'De maten en de inhoud'), own],
  }),
  sewer('lijngoot', ['Lijngoot met rooster', 'Channel drain with grating'], ['Betonnen goot met een rooster in de verharding.', 'Concrete channel with a grating in the pavement.'], 'IfcWasteTerminal', 'RI-HWA_KOLK', {
    parameters: [B, H, wide('L', 'L', 'Lengte', 'Length', 1000, 250, 10000)], nodes: [sideways('goot', [[['-b/2', 0], ['b/2', 0], ['b/2', 'h'], ['b/2 - 16', 'h'], ['b/2 - 16', 'h - 25'], ['b/2 - 30', 'h - 25'], ['b/2 - 30', 'b/2 - 5'], ...[30, 60, 90, 120, 150].map((a) => [`${Math.cos((a * Math.PI) / 180).toFixed(4)} * (b/2 - 30)`, `b/2 - 5 - ${Math.sin((a * Math.PI) / 180).toFixed(4)} * (b/2 - 30)`]), ['30 - b/2', 'b/2 - 5'], ['30 - b/2', 'h - 25'], ['16 - b/2', 'h - 25'], ['16 - b/2', 'h'], ['-b/2', 'h']]], 0, 'L', CONCRETE), both((s, i) => box(`rooster-rand-${i + 1}`, [0, 'L'], s < 0 ? ['17 - b/2', '27 - b/2'] : ['b/2 - 27', 'b/2 - 17'], ['h - 24', 'h - 2'], IRON)), pose('staven', { countX: 'round(L / 25)', stepX: 'L / round(L / 25)' }), ...on('staven', box('rooster-staaf', [6, 17], ['27 - b/2', 'b/2 - 27'], ['h - 22', 'h - 2'], IRON))],
    types: [[135, 150], [160, 200], [210, 250]].map(([b, h]) => type(`Lijngoot ${b} x ${h}`, `Channel drain ${b} x ${h}`, { b, h }, [`${b}x${h}`, 'afvoergoot', 'roostergoot', 'sleufgoot'], `${b}x${h}`)), note: ASSUMED,
  }),
];

const eased = (id, l, b, h, v, material) => node(id, 'frustum', { b0: l, d0: b, b1: `${l} - 2 * ${v}`, d1: `${b} - 2 * ${v}`, z0: `${h} - ${v}`, z1: h }, { material });
const slab = (id, material) => [box(id, ['-l/2', 'l/2'], ['-b/2', 'b/2'], [0, 'h - v'], material), eased(`${id}-velling`, 'l', 'b', 'h', 'v', material)];
const EDGE = size('v', 'v', 'Vellingkant', 'Chamfer');
const TILE = 'VH-OPENVERHARDING_TEGEL';
const tiles = (nl, en, rows, aliases) => rows.map(([l, b, h, v = 4, more = {}]) => type(`${nl} ${l} x ${b} x ${h}`, `${en} ${l} x ${b} x ${h}`, { l, b, h, v, ...more }, [`${l}x${b}x${h}`, `${l / 10}x${b / 10}x${h / 10}`, ...aliases], `${l}x${b}x${h}`));
const BOSCH = (page, use) => web(`Van den Bosch Beton, ${page}`, `https://vdboschbeton.nl/oplossingen/producten/${page}`, use);
const PAVERS = [
  pave('trottoirtegel', ['Tegel, beton', 'Tile, concrete'], ['Losse betontegel met een vellingkant voor trottoir, terras of oprit.', 'Loose concrete tile with a chamfer for a footway, terrace or drive.'], 'IfcPavement', TILE, {
    parameters: [L, B, H, EDGE], nodes: [slab('tegel', CONCRETE)], types: tiles('Betontegel', 'Concrete tile', [[300, 300, 45], [300, 300, 60], [300, 300, 80], [150, 300, 60], [400, 400, 50], [400, 600, 50], [500, 500, 50], [600, 600, 50], [800, 800, 60], [1000, 1000, 60]], ['stoeptegel', 'terrastegel', 'halve tegel']), preview: '300x300x60', note: ASSUMED,
  }),
  pave('noppentegel', ['Noppentegel', 'Blister tile'], ['Waarschuwingstegel met noppen voor blinden en slechtzienden.', 'Warning tile with blisters for blind and partially sighted people.'], 'IfcPavement', TILE, {
    parameters: [L, B, H, EDGE, size('dn', 'd_n', 'Diameter nop', 'Diameter of a blister'), size('hn', 'h_n', 'Hoogte nop', 'Height of a blister'), size('a', 'a', 'Afstand tussen de noppen', 'Distance between the blisters')],
    nodes: [slab('tegel', CONCRETE), pose('noppen', { dx: '-2 * a', dy: '-2 * a', dz: 'h', countX: 5, stepX: 'a', countY: 5, stepY: 'a' }), ...on('noppen', post('nop', [[0, 0], [0, 'dn/2'], ['0.7 * hn', '0.42 * dn'], ['hn', '0.28 * dn'], ['hn', 0]], CONCRETE))],
    types: tiles('Noppentegel', 'Blister tile', [[300, 300, 60, 3, { dn: 25, hn: 5, a: 60 }], [300, 300, 80, 3, { dn: 25, hn: 5, a: 60 }]], ['waarschuwingstegel', 'attentietegel', 'blindentegel', 'geleidelijn']), colours: { tegel: [0.9, 0.9, 0.88, 0.1], nop: [0.93, 0.93, 0.91, 0.1] }, note: 'De noppen staan hier in een vierkant raster van 60 mm. De dikte van 80 mm is aangenomen.',
    sources: [web('Securiton, waarschuwingstegels', 'http://www.securitontegels.nl/producten/waarschuwingstegels.htm', 'Het aantal noppen en hun maten'), BOSCH('waarschuwingsmarkeringstegel', 'De maat van de tegel'), own],
  }),
  pave('ribbeltegel', ['Ribbeltegel', 'Ribbed tile'], ['Geleidetegel met ribbels in de looprichting, voor blinden en slechtzienden.', 'Guide tile with ribs in the walking direction, for blind and partially sighted people.'], 'IfcPavement', TILE, {
    parameters: [L, B, H, EDGE, size('hn', 'h_r', 'Hoogte ribbel', 'Height of a rib')], nodes: [slab('tegel', CONCRETE), pose('ribbels', { dy: '-b/2 + b/12', countY: 6, stepY: 'b/6' }), ...on('ribbels', sideways('ribbel', [[[-14, 'h'], [14, 'h'], [8, 'h + hn'], [-8, 'h + hn']]], '10 - l/2', 'l - 20', CONCRETE))],
    types: tiles('Ribbeltegel', 'Ribbed tile', [[300, 300, 60, 3, { hn: 5 }], [300, 300, 80, 3, { hn: 5 }]], ['geleidetegel', 'lijntegel', 'blindentegel', 'geleidelijn']), colours: { tegel: [0.9, 0.9, 0.88, 0.1], ribbel: [0.93, 0.93, 0.91, 0.1] }, note: ASSUMED,
  }),
  pave('grasbetontegel', ['Grasbetontegel', 'Grass paver'], ['Betontegel met openingen waar gras in groeit.', 'Concrete tile with openings for grass to grow in.'], 'IfcPavement', 'VH-OPENVERHARDING_TEGEL_GRAS', {
    parameters: [L, B, H], nodes: [upright('tegel', [field('l/2', 'b/2'), ...[-1, 0, 1].flatMap((i) => [-0.5, 0.5].map((j) => [[-1, -0.6], [-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6]].map(([u, w]) => [`${i} * l/3 + ${u} * (l/6 - 25)`, `${j} * b/2 + ${w} * (b/4 - 25)`])))], 0, 'h', CONCRETE), pose('gaten', { dx: '-l/3', dy: '-b/4', countX: 3, stepX: 'l/3', countY: 2, stepY: 'b/2' }), ...on('gaten', box('aarde', ['30 - l/6', 'l/6 - 30'], ['45 - b/4', 'b/4 - 45'], [0, 'h - 15'], 'grondstof-grond'), node('gras', 'tuft', { h: 70, d: 150, foot: 90, count: 26, blade: 2, bend: 0.4, z: 'h - 15' }, { material: 'beplanting' }))],
    types: [[600, 400, 100], [600, 400, 120]].map(([l, b, h]) => type(`Grasbetontegel ${l} x ${b} x ${h}`, `Grass paver ${l} x ${b} x ${h}`, { l, b, h }, [`${l}x${b}x${h}`, 'grastegel', 'grasbetonsteen', 'halfverharding'], `${l}x${b}x${h}`)), colours: { aarde: [0.24, 0.18, 0.13, 0.05], gras: [0.42, 0.6, 0.2, 0.05] }, note: `${ASSUMED} De vorm van de openingen verschilt per fabrikant.`,
  }),
  pave('straatsteen', ['Straatsteen', 'Paving brick'], ['Losse betonstraatsteen of straatbaksteen in de gangbare formaten.', 'Loose concrete or clay paving brick in the usual sizes.'], 'IfcPavement', 'VH-OPENVERHARDING_BETONSTRAATSTEEN', {
    parameters: [L, B, H, EDGE, { name: 'material', kind: 'choice', unit: '1', role: 'fixed', choices: [CONCRETE, 'metselwerk-baksteen'], ifc: 'Material', names: T('Materiaal', 'Material') }], nodes: [box('steen', ['-l/2', 'l/2'], ['-b/2', 'b/2'], [0, 'h - v'], CONCRETE), eased('steen-velling', 'l', 'b', 'h', 'v', CONCRETE)].map((n) => ({ ...n, inputs: n.inputs.map((i) => (i.name === 'material' ? { name: 'material', expression: 'material' } : i)) })),
    types: [['Betonstraatsteen keiformaat', 'Concrete paver, sett size', 211, 105, 80, CONCRETE, 'BKK', 'KF'], ['Betonstraatsteen keiformaat', 'Concrete paver, sett size', 211, 105, 70, CONCRETE, 'BKK', 'KF'], ['Betonstraatsteen dikformaat', 'Concrete paver, thick size', 211, 69, 80, CONCRETE, 'DF'], ['Straatbaksteen keiformaat', 'Clay paver, sett size', 200, 100, 80, 'metselwerk-baksteen', 'klinker', 'KF'], ['Straatbaksteen dikformaat', 'Clay paver, thick size', 200, 65, 85, 'metselwerk-baksteen', 'klinker', 'DF'], ['Straatbaksteen waalformaat', 'Clay paver, Waal size', 200, 50, 85, 'metselwerk-baksteen', 'klinker', 'WF']].map(([nl, en, l, b, h, material, ...aliases]) => type(`${nl} ${l} x ${b} x ${h}`, `${en} ${l} x ${b} x ${h}`, { l, b, h, v: 4, material }, [`${l}x${b}x${h}`, ...aliases], `${material === CONCRETE ? 'beton' : 'gebakken'}-${l}x${b}x${h}`)), note: ASSUMED,
  }),
  pave('bochtband', ['Trottoirband, bocht', 'Kerb, curved'], ['Gebogen trottoirband voor een hoek of een inrit.', 'Curved kerb for a corner or a drive.'], 'IfcKerb', 'VH-KANTOPSLUITING_TROTTOIRBAND', {
    parameters: [size('r', 'r', 'Inwendige straal', 'Inside radius'), B, size('bt', 'b_t', 'Breedte boven', 'Width at the top'), H, size('l', 'l', 'Lengte langs de binnenkant', 'Length along the inside'), { name: 'ho', symbol: 'α', kind: 'number', unit: 'deg', role: 'computed', names: T('Hoek per band', 'Angle per kerb') }],
    formulas: [{ parameter: 'ho', expression: 'l / r * 180 / 3.14159265' }],
    nodes: [node('band', 'bend', { section: [['r', 0], ['r + b', 0], ['r + b', 'h - 120'], ['r + bt', 'h'], ['r', 'h']], angle: 'ho' }, { material: CONCRETE })],
    types: [500, 1000, 2000].map((r) => type(`Bochtband 130/150 x 250, R = ${r}`, `Curved kerb 130/150 x 250, R = ${r}`, { r, b: 150, bt: 130, h: 250, l: 785 }, ['13/15x25', `R${r}`, `bocht ${r / 1000} m`], `130-150x250-r${r}`)), note: 'De straal van 500 mm heeft vier banden in een hele cirkel. Dat de banden met een grotere straal even lang zijn, is aangenomen. Het schuine vlak ligt aan de buitenkant van de bocht.',
    sources: [BOSCH('trottoirband-1315', 'De stralen'), own],
  }),
  pave('inritblok', ['Inritblok', 'Drive kerb'], ['Schuin betonblok waarover een voertuig het trottoir op rijdt.', 'Sloping concrete block over which a vehicle drives onto the footway.'], 'IfcKerb', 'VH-KANTOPSLUITING_TROTTOIRBAND', {
    parameters: [L, B, size('h', 'h', 'Hoogte achter', 'Height at the back'), size('hv', 'h_v', 'Hoogte voor', 'Height at the front')], nodes: [pose('rij', { countX: 'round(Lr / l)', stepX: 'l' }), ...on('rij', sideways('blok', [[[0, 0], ['b', 0], ['b', 'h'], ['b - 40', 'h'], [0, 'hv']]], 2, 'l - 4', CONCRETE))],
    types: [type('Inritblok 900 x 500 x 100/200', 'Drive kerb 900 x 500 x 100/200', { l: 900, b: 500, h: 200, hv: 100 }, ['90x50x10/20', 'inritband', 'uitrit'], '900x500x100-200')], extra: 1, note: 'De vlakke rand van 40 mm aan de achterkant is aangenomen.', sources: [BOSCH('trottoirband-2830', 'De maten van het inritblok'), own],
  }),
  pave('molgoot', ['Molgoot', 'Gutter kerb'], ['Betonelement met een holle bovenkant dat water langs de weg afvoert.', 'Concrete unit with a hollow top that drains water along the road.'], 'IfcKerb', 'VH-KANTOPSLUITING', {
    parameters: [B, H, size('k', 'k', 'Diepte van de holte', 'Depth of the hollow'), LONG(1000, 10000)], nodes: [drawnOut('goot', [[['-b/2', 0], ['b/2', 0], ['b/2', 'h'], ...Array.from({ length: 11 }, (_, i) => 1 - (i + 1) / 6).map((u) => [`${u.toFixed(4)} * (b/2 - 20)`, `h - k * ${(1 - u * u).toFixed(4)}`]), ['-b/2', 'h']]])],
    types: [type('Molgoot 400 x 125', 'Gutter kerb 400 x 125', { b: 400, h: 125, k: 30 }, ['40x12,5', 'goot', 'gootband'], '400x125')], note: 'De diepte van de holte is aangenomen.', sources: [web('Kijlstra Oprey, banden', 'https://www.kijlstraoprey.nl/gwwinfra/banden/alle-banden', 'De breedte en de hoogte'), own],
  }),
  pave('verkeersdrempel', ['Verkeersdrempel', 'Speed hump'], ['Drempel met een sinusvormige helling over de breedte van de rijbaan.', 'Hump with sine-shaped slopes across the carriageway.'], 'IfcPavement', 'VH-GESLOTENVERHARDING_ASFALT', {
    material: 'grondstof-asfalt', parameters: [wide('L', 'L', 'Breedte rijbaan', 'Width of the carriageway', 5000, 2500, 12000), size('lt', 'l_t', 'Lengte plateau', 'Length of the top'), size('lh', 'l_h', 'Lengte helling', 'Length of a slope'), H], nodes: [sideways('drempel', [[...Array.from({ length: 13 }, (_, i) => i / 12).map((t) => [`-lt/2 - lh * (1 - ${t.toFixed(4)})`, `h * ${((1 - Math.cos(Math.PI * t)) / 2).toFixed(5)}`]), ...Array.from({ length: 13 }, (_, i) => 1 - i / 12).map((t) => [`lt/2 + lh * (1 - ${t.toFixed(4)})`, `h * ${((1 - Math.cos(Math.PI * t)) / 2).toFixed(5)}`])].reverse()], 0, 'L', 'grondstof-asfalt'), pose('markering', { dx: 'L / 12', countX: 6, stepX: 'L / 6' }), ...on('markering', both((s, i) => box(`blok-${i + 1}`, ['-L/28', 'L/28'], s < 0 ? ['-lt/2 - 0.12 * lh', '-lt/2 + 200'] : ['lt/2 - 200', 'lt/2 + 0.12 * lh'], ['h - 4', 'h + 3'], 'generiek')))],
    types: [[2400, 1000, 80, 30], [2400, 1700, 120, 30], [4800, 2400, 120, 50]].map(([lt, lh, h, v]) => type(`Drempel ${h} hoog, helling ${lh}`, `Hump ${h} high, slope ${lh}`, { lt, lh, h }, [`${v} km/u`, 'plateau', 'sinusdrempel'], `h${h}-${lh}-${lt}`)), colours: { blok: [0.95, 0.95, 0.93, 0.1] }, note: 'De maten zijn aangenomen. Kies de drempel volgens de richtlijn van de wegbeheerder.',
  }),
  pave('traptrede-beton', ['Traptrede, beton', 'Step, concrete'], ['Massieve betonnen trede voor een trap in tuin of talud.', 'Solid concrete step for stairs in a garden or slope.'], 'IfcStairFlight', 'IE-MEUBILAIR_WEGMEUBILAIR_TRAP', {
    parameters: [L, B, H, whole('n', 'n', 'Aantal treden', 'Number of steps', 5, 1, 30), wide('ov', 'o', 'Overlap', 'Overlap', 60, 0, 150)], nodes: [row('trede', [[0, 0], ['b', 0], ['b', 'h'], [0, 'h']], { count: 'n', step: 'b - ov', rise: 'h', length: 'l' }, CONCRETE)],
    types: [[1000, 370, 150], [1000, 400, 150], [1500, 400, 150]].map(([l, b, h]) => type(`Traptrede ${l} x ${b} x ${h}`, `Step ${l} x ${b} x ${h}`, { l, b, h }, [`${l}x${b}x${h}`, 'bloktrede', 'massieve trede', 'tuintrap'], `${l}x${b}x${h}`)), note: ASSUMED,
  }),
].map(({ extra, ...f }) => (extra ? { ...f, parameters: [...f.parameters, wide('Lr', 'L', 'Lengte van de rij', 'Length of the row', 2700, 900, 18000)] } : f));

const PLANK = [0.6, 0.43, 0.27, 0.1];
const STONE = [0.6, 0.59, 0.56, 0.05];
/** A natural stone with uneven sides, b by l by h. */
const boulder = (id, b, l, h, seed) => node(id, 'boulder', { b, l, h, seed }, { material: 'natuursteen' });
const GARDEN = [
  garden('boomrooster', ['Boomrooster', 'Tree grate'], ['Gietijzeren rooster rond een boom in de verharding.', 'Cast-iron grate round a tree in the pavement.'], 'IfcFurniture', 'IE-MEUBILAIR_WEGMEUBILAIR_BOOMROOSTER', {
    material: IRON, parameters: [B, size('dg', 'd_g', 'Opening voor de stam', 'Opening for the trunk'), H], nodes: [upright('rand', [field('b/2', 'b/2'), field('b/2 - 45', 'b/2 - 45')], 0, 'h', IRON), [0, 1, 2, 3, 4].map((k) => upright(`ring-${k + 1}`, [ringOf(`dg/2 + 25 + ${k} * (b/2 - 45 - dg/2 - 25) / 4`), ringOf(`dg/2 + ${k} * (b/2 - 45 - dg/2 - 25) / 4`)], 0, 'h', IRON)), [0, 1].map((k) => both((s, i) => box(`spaak-${2 * k + i + 1}`, k ? [-9, 9] : s < 0 ? ['45 - b/2', '-dg/2'] : ['dg/2', 'b/2 - 45'], k ? (s < 0 ? ['45 - b/2', '-dg/2'] : ['dg/2', 'b/2 - 45']) : [-9, 9], [2, 'h - 2'], IRON)))],
    types: [[1000, 400, 40], [1200, 450, 45], [1500, 500, 50]].map(([b, dg, h]) => type(`Boomrooster ${b} x ${b}`, `Tree grate ${b} x ${b}`, { b, dg, h }, [`${b}x${b}`, 'boomspiegel'], `${b}x${b}`)), note: ASSUMED,
  }),
  garden('boompalen', ['Boompalen met band', 'Tree stakes with tie'], ['Houten palen met een band die een jonge boom steunen.', 'Timber stakes with a tie that support a young tree.'], 'IfcFurniture', 'GR-BOOM', {
    material: 'hout', parameters: [size('h', 'h', 'Hoogte boven de grond', 'Height above ground'), size('hg', 'h_g', 'Diepte in de grond', 'Depth in the ground'), D, wide('a', 'a', 'Afstand tussen de palen', 'Distance between the stakes', 800, 400, 1500)], nodes: [both((s, i) => post(`paal-${i + 1}`, [['-hg', 0], ['150 - hg', 'd/2'], ['h - 10', 'd/2'], ['h', 'd/2 - 10'], ['h', 0]], 'hout', { dx: `${s} * a/2` })), both((s, i) => box(`band-${i + 1}`, ['-a/2 - d/2', 'a/2 + d/2'], s < 0 ? ['-d/2 - 4', '-d/2'] : ['d/2', 'd/2 + 4'], ['h - 200', 'h - 150'], 'rubber'))],
    types: [[1500, 1000, 80], [1500, 1000, 100]].map(([h, hg, d]) => type(`Boompalen Ø${d}`, `Tree stakes Ø${d}`, { h, hg, d }, [`Ø${d}`, 'boomsteun', 'boomband', 'boomverankering'], `d${d}`)), colours: { paal: PLANK, band: [0.12, 0.12, 0.13, 0.05] }, note: ASSUMED,
  }),
  garden('boombank', ['Boombank, rond', 'Tree bench, round'], ['Ronde bank rond een boom, met houten latten op stalen poten.', 'Round bench round a tree, with timber slats on steel legs.'], 'IfcFurniture', 'IE-MEUBILAIR_WEGMEUBILAIR_ZITBANK', {
    material: 'hout', parameters: [D, size('di', 'd_i', 'Inwendige diameter', 'Inside diameter'), H], nodes: [[0, 1, 2, 3].map((k) => upright(`lat-${k + 1}`, [ringOf(`di/2 + ${k + 1} * (d - di) / 8 - 5`, 48), ringOf(`di/2 + ${k} * (d - di) / 8 + 5`, 48)], 'h - 45', 45, 'hout')), Array.from({ length: 6 }, (_, k) => [pose(`plek-${k + 1}`, { swing: 60 * k }), ...on(`plek-${k + 1}`, box(`poot-${2 * k + 1}`, ['di/2 + 30', 'di/2 + 70'], [-20, 20], [0, 'h - 85'], 'staal-thermisch-verzinkt'), box(`poot-${2 * k + 2}`, ['d/2 - 70', 'd/2 - 30'], [-20, 20], [0, 'h - 85'], 'staal-thermisch-verzinkt'), box(`steun-${k + 1}`, ['di/2 + 5', 'd/2 - 5'], [-20, 20], ['h - 85', 'h - 45'], 'staal-thermisch-verzinkt'))])],
    types: [[1800, 900], [2400, 1400]].map(([d, di]) => type(`Boombank Ø${d}`, `Tree bench Ø${d}`, { d, di, h: 450 }, [`Ø${d}`, 'rondombank', 'zitbank'], `d${d}`)), colours: { lat: PLANK }, note: ASSUMED,
  }),
  garden('zwerfkei', ['Zwerfkei', 'Boulder'], ['Grote natuursteen als blikvanger of afscheiding.', 'Large natural stone as an accent or barrier.'], 'IfcGeographicElement', 'GR-GROENVOORZIENING', {
    material: 'natuursteen', parameters: [L, B, H], nodes: [boulder('kei', 'l', 'b', 'h', 1.3)], types: [[500, 400, 300], [900, 700, 550], [1500, 1100, 900]].map(([l, b, h]) => type(`Zwerfkei ${l} x ${b} x ${h}`, `Boulder ${l} x ${b} x ${h}`, { l, b, h }, [`${l}x${b}x${h}`, 'kei', 'rotsblok', 'veldkei'], `${l}x${b}x${h}`)), colours: { kei: STONE }, note: ASSUMED,
  }),
  garden('schutting', ['Schutting, hout', 'Fence, timber'], ['Schutting met verticale planken op regels tussen palen.', 'Fence with vertical boards on rails between posts.'], 'IfcRailing', 'IE-TERREINAFSCHEIDING_KUNSTMATIG_SCHUTTING', {
    material: 'hout', parameters: [H, whole('n', 'n', 'Aantal velden', 'Number of bays', 2, 1, 20), size('a', 'a', 'Afstand tussen de palen', 'Distance between the posts'), size('bp', 'b_p', 'Breedte plank', 'Width of a board'), size('tp', 't_p', 'Dikte plank', 'Thickness of a board')], nodes: [pose('palen', { countX: 'n + 1', stepX: 'a' }), ...on('palen', box('paal', [-35, 35], [-35, 35], [-600, 'h + 50'], 'hout')), pose('regels', { countZ: 3, stepZ: '(h - 350) / 2', dz: 150 }), ...on('regels', box('regel', [0, 'n * a'], ['35', '80'], [0, 45], 'hout')), pose('planken', { countX: 'round(n * a / (bp - 20))', stepX: 'n * a / round(n * a / (bp - 20))' }), ...on('planken', box('plank', [3, 'bp - 25'], [80, '80 + tp'], [50, 'h'], 'hout'))],
    types: [[1800, 1800, 145, 18], [1500, 1800, 145, 18]].map(([h, a, bp, tp]) => type(`Schutting ${h} hoog`, `Fence ${h} high`, { h, a, bp, tp }, [`${h}`, 'tuinscherm', 'erfafscheiding', 'tuinhek'], `h${h}`)), colours: { paal: [0.5, 0.36, 0.23, 0.1], regel: [0.52, 0.38, 0.24, 0.1], plank: PLANK }, note: ASSUMED,
  }),
  garden('schanskorf', ['Schanskorf', 'Gabion'], ['Korf van staalgaas gevuld met stenen, als keermuur of afscheiding.', 'Basket of steel mesh filled with stones, as a retaining wall or fence.'], 'IfcWall', 'GK-KEERWAND_SCHANSKORF', {
    material: 'natuursteen', parameters: [L, B, H], nodes: [pose('stenen', { dx: '-l/2 + 50', dy: '-b/2 + 50', dz: 8, countX: 'round((l - 90) / 90)', stepX: '(l - 100) / (round((l - 90) / 90) - 1)', countY: 'round((b - 90) / 90)', stepY: '(b - 100) / (round((b - 90) / 90) - 1)', countZ: 'round((h - 90) / 80)', stepZ: '(h - 106) / (round((h - 90) / 80) - 1)' }), ...on('stenen', boulder('steen', '96', '92', '90', 0.6)), both((s, i) => [pose(`gaas-${i + 1}`, { dy: `${s} * b/2`, dx: '-l/2', countX: 'round(l / 100) + 1', stepX: 'l / round(l / 100)' }), ...on(`gaas-${i + 1}`, box(`draad-staand-${i + 1}`, [-2, 2], [-2, 2], [0, 'h'], 'staal-thermisch-verzinkt')), pose(`gaas-${i + 3}`, { dy: `${s} * b/2`, countZ: 'round(h / 100) + 1', stepZ: 'h / round(h / 100)' }), ...on(`gaas-${i + 3}`, box(`draad-liggend-${i + 1}`, ['-l/2', 'l/2'], [-2, 2], [-2, 2], 'staal-thermisch-verzinkt')),
      pose(`kop-${i + 1}`, { dx: `${s} * l/2`, dy: '-b/2', countY: 'round(b / 100) + 1', stepY: 'b / round(b / 100)' }), ...on(`kop-${i + 1}`, box(`draad-kop-${i + 1}`, [-2, 2], [-2, 2], [0, 'h'], 'staal-thermisch-verzinkt'))]), pose('boven', { dz: 'h', dx: '-l/2', countX: 'round(l / 100) + 1', stepX: 'l / round(l / 100)' }), ...on('boven', box('draad-boven', [-2, 2], ['-b/2', 'b/2'], [-2, 2], 'staal-thermisch-verzinkt'))],
    types: [[1000, 500, 500], [1000, 1000, 1000], [2000, 500, 1000]].map(([l, b, h]) => type(`Schanskorf ${l} x ${b} x ${h}`, `Gabion ${l} x ${b} x ${h}`, { l, b, h }, [`${l}x${b}x${h}`, 'steenkorf', 'gabion', 'keermuur'], `${l}x${b}x${h}`)), colours: { steen: STONE }, note: `${ASSUMED} De stenen zijn gelijk van vorm en liggen in een raster.`,
  }),
  garden('stapelmuur', ['Stapelmuur', 'Stacked garden wall'], ['Lage muur van gestapelde blokken in halfsteensverband.', 'Low wall of stacked blocks in stretcher bond.'], 'IfcWall', 'IE-TERREINAFSCHEIDING_KUNSTMATIG_MUUR', {
    parameters: [size('l', 'l', 'Lengte blok', 'Length of a block'), size('b', 'b', 'Breedte blok', 'Width of a block'), size('h', 'h', 'Hoogte blok', 'Height of a block'), whole('nx', 'n_x', 'Aantal in de lengte', 'Number along the length', 4, 1, 60), whole('nz', 'n_z', 'Aantal lagen', 'Number of layers', 4, 1, 12)],
    nodes: [['a', 0, 'round((nz + 0.5) / 2)', 0], ['b', 'l/2', 'round((nz - 0.5) / 2)', 'h']].flatMap(([p, dx, countZ, dz]) => [pose(`laag-${p}`, { dx, dz, countX: 'nx', stepX: 'l', countZ, stepZ: '2 * h' }), ...on(`laag-${p}`, box(`blok-${p}`, [1.5, 'l - 1.5'], ['-b/2', 'b/2'], [1, 'h - 1'], CONCRETE))]),
    types: [[400, 100, 100], [600, 120, 120], [600, 150, 150]].map(([l, b, h]) => type(`Stapelblok ${l} x ${b} x ${h}`, `Stacking block ${l} x ${b} x ${h}`, { l, b, h }, [`${l}x${b}x${h}`, 'stapelelement', 'tuinmuur', 'border'], `${l}x${b}x${h}`)), note: ASSUMED,
  }),
  garden('vlonder', ['Vlonder', 'Decking'], ['Terras van planken op onderregels.', 'Terrace of boards on joists.'], 'IfcPavement', 'VH-OPENVERHARDING_PLANKEN', {
    material: 'hout', parameters: [wide('L', 'L', 'Lengte', 'Length', 2400, 500, 12000), wide('B', 'B', 'Breedte', 'Width', 2000, 300, 8000), size('bp', 'b_p', 'Breedte plank', 'Width of a board'), size('tp', 't_p', 'Dikte plank', 'Thickness of a board'), size('vg', 'v', 'Voeg', 'Gap')], nodes: [pose('regels', { countX: 'round(L / 500) + 1', stepX: '(L - 60) / round(L / 500)' }), ...on('regels', box('regel', [0, 60], [0, 'B'], [0, 60], 'hout')), pose('planken', { countY: 'max(1, round(B / (bp + vg)))', stepY: 'B / max(1, round(B / (bp + vg)))' }), ...on('planken', box('plank', [0, 'L'], ['vg/2', 'B / max(1, round(B / (bp + vg))) - vg/2'], [60, '60 + tp'], 'hout'))],
    types: [[145, 28, 6], [145, 21, 6], [190, 25, 7]].map(([bp, tp, vg]) => type(`Vlonder, plank ${tp} x ${bp}`, `Decking, board ${tp} x ${bp}`, { bp, tp, vg }, [`${tp}x${bp}`, 'terras', 'terrasplanken'], `${tp}x${bp}`)), colours: { plank: PLANK, regel: [0.45, 0.33, 0.21, 0.1] }, note: `${ASSUMED} De plank past zich iets aan, zodat er hele planken op de breedte passen.`,
  }),
  garden('vijver', ['Vijver', 'Pond'], ['Tuinvijver met folie, water en een plantrand.', 'Garden pond with a liner, water and a planting ledge.'], 'IfcGeographicElement', 'OB-WATERLIJN', {
    material: 'grondstof-water', parameters: [size('d', 'd', 'Diameter', 'Diameter'), size('h', 'h', 'Diepte', 'Depth')], nodes: [post('folie', [['-h - 5', 0], ['-h - 5', '0.3 * d'], ['-0.45 * h', '0.36 * d'], ['-0.45 * h', '0.45 * d'], [0, 'd/2'], [0, 'd/2 + 200'], [5, 'd/2 + 200'], [5, 'd/2 - 4'], ['5 - 0.45 * h', '0.45 * d - 4'], ['5 - 0.45 * h', '0.36 * d - 4'], ['-h', '0.3 * d - 4'], ['-h', 0]], 'epdm'), post('water', [['-h + 1', 0], ['-h + 1', '0.3 * d - 6'], ['6 - 0.45 * h', '0.36 * d - 8'], ['6 - 0.45 * h', '0.45 * d - 8'], [-60, '0.485 * d - 8'], [-60, 0]], 'grondstof-water'), pose('riet', { dz: '10 - 0.45 * h', dx: '-0.405 * d', countY: 3, stepY: '0.1 * d', dy: '-0.1 * d' }), ...on('riet', node('plant', 'tuft', { h: '700 + 0.45 * h', d: 350, count: 24, blade: 8, bend: 0.15, foot: 180 }, { material: 'beplanting' }))],
    types: [[2500, 800], [4000, 1100]].map(([d, h]) => type(`Vijver Ø${d}`, `Pond Ø${d}`, { d, h }, [`Ø${d}`, 'tuinvijver', 'vijverfolie'], `d${d}`)), colours: { plant: [0.38, 0.52, 0.22, 0.05], water: [0.33, 0.48, 0.5, 0.6] }, note: ASSUMED,
  }),
];

export const FAMILIES = [...PITS, ...PIPES, ...COVERS, ...PAVERS, ...GARDEN];
if (process.argv[1]?.endsWith('import-sewer.mjs')) writeFamilies(FAMILIES);
