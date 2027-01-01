// Makes the profiled steel sheets for facades and pitched roofs, the liner trays and the sandwich
// panels, with the products of SAB-profiel and Falk. A type carries its section: the middle line of
// a sheet, or the two sheets and the core of a panel. The section lies in y and z and repeats over
// the width; the sheets run along x.
//   node tools/library/import-steel-sheets.mjs
import { readFileSync } from 'node:fs';
import { IFC, SFB, T, free, node, size, type, writeFamilies } from './import-library-parts.mjs';

const READ = '2026-12-25';
const open = (name) => JSON.parse(readFileSync(new URL(`./sources/${name}.json`, import.meta.url), 'utf8'));
const [SHEETS, PANELS] = [open('sab/sheets'), open('sab/panels').shapes];
const [SAB, FALK] = ['SAB-profiel', 'Falk Bouwsystemen'];
const [STEEL, FOIL, PIR] = ['staal-thermisch-verzinkt', 'metaal-aluminium', 'isolatie-pir'];
const tenth = (v) => Math.round(v * 10) / 10;
const nl = (v) => String(v).replace('.', ',');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// --- Sections by their sizes ----------------------------------------------------------------
/** Ribs as pairs [rise along y, height], one after the other from 0, over the cover width and a bit over the next sheet. */
const chain = (steps, times, lap = []) => {
  const line = [[-12, 0], [0, 0]];
  const add = (list) => { for (const [dy, z] of list) line.push([tenth(line.at(-1)[0] + dy), z]); };
  for (let i = 0; i < times; i++) add(steps);
  add(lap);
  return line;
};
/** A trapezoidal sheet: `n` ribs, `top` wide at their top and `foot` at their foot, and half a rib over the next sheet. */
const trapezium = ({ n, pitch, h, top, foot, groove }) => {
  const s = (foot - top) / 2;
  const rib = (y) => [[y - foot / 2, 0], [y - top / 2, h], [y + top / 2, h], [y + foot / 2, 0]];
  const w = groove ? (pitch - foot) / 5 : 0;
  const valley = (y) => (groove ? [1, 3].flatMap((k) => [[k * w, 0], [k * w + 4, groove], [(k + 1) * w - 4, groove], [(k + 1) * w, 0]]).map(([a, z]) => [y + foot / 2 + a, z]) : []);
  const line = Array.from({ length: n + 1 }, (_, i) => [...rib(i * pitch), ...(i < n ? valley(i * pitch) : [])]).flat();
  line[0] = [-top / 2 - 0.7 * s, 0.3 * h];
  line[line.length - 1] = [n * pitch + top / 2 + 0.7 * s, 0.3 * h];
  return line.map((p) => p.map(tenth));
};
/** A corrugated sheet of `n` waves and a quarter to both sides. */
const wave = ({ n, pitch, h, from = -0.3, to = 0.3 }) => Array.from({ length: Math.round((n + to - from) * 12) + 1 }, (_, i) => { const y = from + i / 12; return [tenth(y * pitch), Math.round((h / 2 + (h / 2) * Math.cos(2 * Math.PI * y)) * 100) / 100]; });
/** The same sheet with its other side up. */
const turned = (line) => { const h = Math.max(...line.map((p) => p[1])); return line.map(([y, z]) => [y, tenth(h - z)]); };

// --- Sheets -----------------------------------------------------------------------------------
const THICK = { ...free('t', 't', 'Plaatdikte', 'Sheet thickness', 0.75, 0.5), maximum: 1.5 };
const count = (name, nlName, enName, value) => ({ name, symbol: name, kind: 'integer', unit: '1', role: 'instance', default: { number: value }, minimum: 1, maximum: 20, names: T(nlName, enName) });
const number = (name, symbol, unit, role, nlName, enName, more = {}) => ({ name, symbol, kind: 'number', unit, role, names: T(nlName, enName), ...more });
const MASS = number('massa', 'm', 'kg', 'computed', 'Gewicht', 'Weight', { ifc: 'GrossWeight' });
const COVER = size('bw', 'b_w', 'Werkende breedte', 'Cover width');
const LENGTH = { ...free('L', 'L', 'Lengte', 'Length', 1000, 200), maximum: 25000 };
const WIDTH = { ...size('B', 'B', 'Breedte van het vlak', 'Width of the whole'), role: 'computed', minimum: undefined };
const sheets = (family) => ({
  lod: 350, material: STEEL, constraints: [], ...family,
  parameters: [size('h', 'h', 'Profielhoogte', 'Profile height'), COVER, THICK, count('n', 'Aantal platen', 'Number of sheets', 1), LENGTH,
    number('g1', 'g_1', 'kg/m2', 'fixed', 'Massa per m² bij 1 mm plaatdikte', 'Mass per m² at 1 mm sheet thickness'), number('G', 'G', 'kg/m2', 'computed', 'Massa per m²', 'Mass per m²'), WIDTH, MASS],
  formulas: [{ parameter: 'G', expression: 'g1 * t' }, { parameter: 'B', expression: 'n * bw' }, { parameter: 'massa', expression: 'G * n * bw * L / 1000000' }],
  nodes: [{ id: 'vorm', type: 'sheet@1', inputs: [{ name: 't', expression: 't' }] }, node('plaat', 'row', { count: 'n', step: 'bw', x0: 0, length: 'L' }, { profile: 'vorm', material: STEEL, ifc: 'IfcPlate' })],
});
const made = (maker, article, [nlName, enName], values, aliases, shape, id) => ({ ...type(nlName, enName, values, aliases, id), shape, product: { manufacturer: maker, article } });
const sab = (use, aliases) => SHEETS.sheets.filter((s) => s.use === use).map(({ profile, height, cover, mass75, line }) => made(SAB, `SAB ${profile}`, [`SAB ${profile}`, `SAB ${profile}`],
  { h: height, bw: cover, g1: Math.round((mass75 / 0.75) * 1000) / 1000 }, [profile, `SAB ${profile.replace('/', '-')}`, `SAB${profile}`, ...aliases], { sheet: line }, `sab-${slug(profile)}`));
const lengths = (use) => { const of = SHEETS.sheets.filter((s) => s.use === use); const by = [...new Set(of.map((s) => s.longest))]; return by.map((l) => `${of.filter((s) => s.longest === l).map((s) => s.profile).join(', ')}: tot ${nl(l)} m`).join('; '); };
const sabSources = (use) => SHEETS.sheets.filter((s) => s.use === use).map((s) => ({ name: `SAB-profiel, SAB ${s.profile}`, url: s.url, consulted: READ, use: 'De massa per m² en de grootste lengte' }));
const MANUAL = { name: 'SAB-profiel, Technisch handboek H2 2027', url: 'https://www.sabprofiel.nl/wp-content/uploads/2026/SAB-Technisch-handboek-Digitaal-2027-H2.pdf', consulted: READ, use: 'De doorsnedetekeningen, waaruit de vorm van de platen is uitgelezen' };
const falkSource = (path, name, use) => ({ name: `Falk, ${name}`, url: `https://www.falk.com/nl-nl/${path}`, consulted: READ, use });
const falk = (name, line, bw, g63, aliases, id) => made(FALK, name, [name, name], { h: tenth(Math.max(...line.map((p) => p[1]))), bw, g1: Math.round((g63 / 0.63) * 1000) / 1000 }, aliases, { sheet: line }, id);
const SHEET = (path, name) => falkSource(`profielen/${path}`, name, 'De werkende breedte, de steek, de hoogte, de massa per m² en de lengte');
const FALK_SHAPE = 'De bladen van Falk geven steek en hoogte, niet de breedte van de ribben; die is afgelezen van de productafbeeldingen en kan enkele millimeters afwijken.';
const DISCLAIM = 'Neem overspanning en bevestiging uit de tabellen van de fabrikant.';

const TR35 = { n: 5, pitch: 200, h: 35, top: 55, foot: 130 };
const TR32 = { n: 6, pitch: 1000 / 6, h: 32, top: 30, foot: 70 };
const TR3 = { n: 3, pitch: 1100 / 3, h: 30, top: 50, foot: 96, groove: 3 };
const falkRoof = [falk('Falk 1000/35 TR dak', trapezium(TR35), 1000, 6.4, ['1000/35 TR', '35/200', 'Falk 1000 35 TR'], 'falk-1000-35-tr-dak'), falk('Falk 1000/32 TR dak', trapezium(TR32), 1000, 6.4, ['1000/32 TR', '32/167', 'Falk 1000 32 TR'], 'falk-1000-32-tr-dak')];

const facade = sheets({
  id: 'gevelplaat-staal', name: ['Stalen gevelplaat', 'Steel facade sheet'], folder: 'systemen', category: 'systems', preview: 'sab-35-1035',
  text: ['Geprofileerde stalen plaat als buitenste laag van een gevel; plaatdikte, lengte en aantal platen zijn vrij te kiezen.', 'Profiled steel sheet as the outer layer of a facade; sheet thickness, length and number of sheets are free.'],
  classification: [IFC('IfcCovering'), SFB('41')],
  types: [...sab('gevel', ['damwandplaat', 'trapeziumplaat', 'geprofileerde plaat']),
    falk('Falk 1000/35 TR gevel', turned(trapezium(TR35)), 1000, 6.4, ['1000/35 TR', '35/200', 'damwandplaat', 'trapeziumplaat'], 'falk-1000-35-tr-gevel'), falk('Falk 1000/32 TR gevel', turned(trapezium(TR32)), 1000, 6.4, ['1000/32 TR', '32/167', 'damwandplaat', 'trapeziumplaat'], 'falk-1000-32-tr-gevel'),
    falk('Falk 1100/30 TR3+', trapezium(TR3), 1100, 6.4, ['1100/30 TR3', '30/367', 'damwandplaat', 'trapeziumplaat'], 'falk-1100-30-tr3')],
  sources: [MANUAL, ...sabSources('gevel'), SHEET('trapeziumprofielen/falk-1000-35-tr-gevel', '1000/35 TR gevel'), SHEET('trapeziumprofielen/falk-1000-32-tr-gevel', '1000/32 TR gevel'), SHEET('trapeziumprofielen/falk-1100-30-tr3-plus', '1100/30 TR3+')],
  note: `Dikten: SAB 0,63, 0,75, 0,88 en 1,00 mm (19/1050 ook 1,25 mm); Falk 0,55 en 0,63 mm. Lengte per plaat ${lengths('gevel')}; Falk 1000 tot 20 m en 1100/30 tot 8 m. ${FALK_SHAPE} ${DISCLAIM}`,
});
const corrugated = sheets({
  id: 'golfplaat-staal', name: ['Stalen golfplaat', 'Corrugated steel sheet'], folder: 'systemen', category: 'systems', preview: 'sab-27-1000',
  text: ['Gegolfde stalen plaat voor gevel en dak; plaatdikte, lengte en aantal platen zijn vrij te kiezen.', 'Corrugated steel sheet for facade and roof; sheet thickness, length and number of sheets are free.'],
  classification: [IFC('IfcCovering'), SFB('41')],
  types: [...sab('golf', ['golfplaat', 'sinusplaat', 'sinusprofiel']),
    falk('Falk 1000/20 GL', wave({ n: 13, pitch: 1000 / 13, h: 20 }), 1000, 6.4, ['20/77', '1000/20 GL', 'golfplaat', 'sinusplaat'], 'falk-1000-20-gl'), falk('Falk 1000/40 GL', wave({ n: 6, pitch: 1000 / 6, h: 40 }), 1000, 6.4, ['40/167', '1000/40 GL', 'golfplaat', 'sinusplaat'], 'falk-1000-40-gl')],
  sources: [MANUAL, ...sabSources('golf'), SHEET('golfprofielen/falk-1000-20-gl', '1000/20 GL'), SHEET('golfprofielen/falk-1000-40-gl', '1000/40 GL')],
  note: `Dikten: SAB 0,63 tot en met 1,25 mm; Falk 0,55 en 0,63 mm. Lengte per plaat ${lengths('golf')}; Falk 1000/20 tot 18 m en 1000/40 tot 20 m. De golf van Falk is als zuivere sinus getekend. ${DISCLAIM}`,
});
const roofing = sheets({
  id: 'kouddakplaat-staal', name: ['Stalen dakplaat, hellend dak', 'Steel sheet for a pitched roof'], folder: 'systemen', category: 'systems', preview: 'sab-45kd-1000',
  text: ['Geprofileerde stalen plaat als dakbedekking van een hellend, niet geïsoleerd dak; plaatdikte, lengte en aantal platen zijn vrij te kiezen.', 'Profiled steel sheet that covers a pitched roof without insulation; sheet thickness, length and number of sheets are free.'],
  classification: [IFC('IfcCovering'), SFB('47')],
  types: [...sab('dak', ['kouddakplaat', 'damwandplaat', 'KD']), ...falkRoof],
  sources: [MANUAL, ...sabSources('dak'), SHEET('trapeziumprofielen/falk-1000-35-tr-dak', '1000/35 TR dak'), SHEET('trapeziumprofielen/falk-1000-32-tr-dak', '1000/32 TR dak')],
  note: `Dikten: SAB 0,63, 0,75, 0,88 en 1,00 mm; Falk 0,55 en 0,63 mm. Lengte per plaat ${lengths('dak')}; Falk tot 20 m. ${FALK_SHAPE} ${DISCLAIM}`,
});
const tray = sheets({
  id: 'binnendoos-staal', name: ['Stalen binnendoos', 'Steel liner tray'], folder: '21-wanden', category: 'walls', preview: 'sab-b90-600',
  text: ['Stalen cassette die van kolom naar kolom loopt, de isolatie draagt en de binnenkant van de gevel is; plaatdikte, lengte en aantal zijn vrij te kiezen.', 'Steel tray that runs from column to column, holds the insulation and is the inside of the facade; sheet thickness, length and number are free.'],
  classification: [IFC('IfcPlate'), SFB('21')],
  types: sab('binnendoos', ['binnendoos', 'cassette', 'gevelcassette']),
  sources: [MANUAL, ...sabSources('binnendoos')],
  note: `Dikten: 0,75, 0,88, 1,00, 1,13, 1,25 en 1,50 mm. Lengte ${lengths('binnendoos')}. De massa per m² geldt voor een plaat zonder perforatie. ${DISCLAIM}`,
});

// Design sheets: the sizes stand on the data sheet of each profile.
const TDS = 'https://www.sabprofiel.nl/wp-content/uploads/2025/';
const peak = (foot, h, flat) => [[foot / 2, h], [foot / 2, 0], [flat, 0]];
const box = (top, slope, h, flat, after = slope) => [[slope, h], [top, h], [after, 0], [flat, 0]];
const pyramid = (h, foot, flat, n) => [chain(peak(foot, h, flat), n, [[8, tenth((16 * h) / foot)]]), h, Math.round(n * (foot + flat))];
const merlon = (list) => chain([box(25, 4, 30, list[0], 17), ...list.slice(1, -1).map((gap) => box(25, 4, 30, gap)), box(25, 17, 30, list.at(-1), 4)].flat(), 1, [[3, 22]]);
const [LOW, HIGH] = [(w) => (gap) => box(w, 5, 24, gap), (w) => (gap) => box(w, 6.5, 43, gap)];
const robusta = (order) => chain(order.flatMap((of) => of(55)), 1, [[3, 14]]);
const DESIGN = [
  // name, sheet with [line, height, cover width], mass at 0.75 mm, data sheet, further names
  ['Pyramid 19/470', [...pyramid(19, 39, 19.75, 8).slice(0, 2), 470], 7.79, '01/SAB-Pyramid19-470_944', ['19/470']], ['Pyramid 19/944', [...pyramid(19, 39, 20, 16).slice(0, 2), 944], 7.79, '01/SAB-Pyramid19-470_944', ['19/944']],
  ['Pyramid 19/520', pyramid(19, 38, 92, 4), 7.04, '02/SAB-Pyramid19-520_1040', ['19/520']], ['Pyramid 19/1040', pyramid(19, 38, 92, 8), 7.04, '02/SAB-Pyramid19-520_1040', ['19/1040']],
  ['Pyramid 25/485', [...pyramid(25, 61, 485 / 6 - 61, 6).slice(0, 2), 485], 7.55, '01/SAB-Pyramid25-485_972', ['25/485']], ['Pyramid 25/972', [...pyramid(25, 61, 20, 12).slice(0, 2), 972], 7.55, '01/SAB-Pyramid25-485_972', ['25/972']],
  ['Pyramid 37/460', pyramid(35, 72, 20, 5), 7.96, '01/SAB-Pyramid37-460_920', ['37/460']], ['Pyramid 37/920', pyramid(35, 72, 20, 10), 7.96, '01/SAB-Pyramid37-460_920', ['37/920', '37/921']],
  ['Pyramid 37/510', pyramid(37, 72, 98, 3), 7.18, '02/SAB-Pyramid37-510_1020', ['37/510']], ['Pyramid 37/1020', pyramid(37, 72, 98, 6), 7.18, '02/SAB-Pyramid37-510_1020', ['37/1020']],
  ['Pyramid 50/440', [...pyramid(51, 102, 440 / 3 - 102, 3).slice(0, 2), 440], 8.32, '01/SAB-Pyramid50-440_881', ['50/440']], ['Pyramid 50/881', [...pyramid(51, 102, 881 / 6 - 102, 6).slice(0, 2), 881], 8.32, '01/SAB-Pyramid50-440_881', ['50/881']],
  ['Block 23/430', [chain(box(52.75, 1, 23, 52.75), 4, [[0.5, 12]]), 23, 430], 8.52, '02/SAB-Block23-430', ['23/430', 'blokprofiel']], ['Block 30/415', [chain(box(68.2, 1, 30, 68.13), 3, [[0.5, 15]]), 30, 415], 8.82, '02/SAB-Block30-415', ['30/415', 'blokprofiel']],
  ['Merlon 30/415-175', [merlon([27.3, 27.3, 175, 27.4]), 30, 415], 8.82, '02/SAB-Merlon', ['30/415-175']], ['Merlon 30/415-100', [merlon([100, 28.5, 100, 28.5]), 30, 415], 8.82, '02/SAB-Merlon', ['30/415-100']],
  ['Merlon 30/415-75', [merlon([75, 75, 75, 32]), 30, 415], 8.82, '02/SAB-Merlon', ['30/415-75']], ['Merlon 30/460', [merlon([153, 153, 29]), 30, 460], 7.96, '02/SAB-Merlon', ['30/460']],
  ['Robusta 43/440 A', [robusta([LOW(45), HIGH(105), LOW(75)]), 43, 440], 8.32, '02/SAB-Robusta', ['43/440 A']], ['Robusta 43/440 B', [robusta([LOW(45), LOW(75), HIGH(105)]), 43, 440], 8.32, '02/SAB-Robusta', ['43/440 B']], ['Robusta 43/440 C', [robusta([HIGH(105), LOW(45), LOW(75)]), 43, 440], 8.32, '02/SAB-Robusta', ['43/440 C']],
  ['Tribune 22/500', [chain([[1, 22], [104, 0], [20, 0]], 4, [[0.5, 11]]), 22, 500], 7.32, '01/SAB-Tribune22-500_1000', ['22/500']], ['Tribune 22/1000', [chain([[1, 22], [104, 0], [20, 0]], 8, [[0.5, 11]]), 22, 1000], 7.32, '01/SAB-Tribune22-500_1000', ['22/1000']],
  ['Wave 25/512', [chain([[14.7, 25], [84, 11.8], [9.3, 0], [20, 0]], 4, [[6, 10.2]]), 25, 512], 7.15, '02/SAB-Wave25-512', ['25/512']], ['Wave 32/513', [chain([[18.6, 32], [124, 12.4], [8.4, 0], [20, 0]], 3, [[6, 10.3]]), 32, 513], 7.14, '02/SAB-Wave32-513', ['32/513']],
  ['Diamond 40/440', [chain([[40, 40], [18.5, 21], [18.5, 40], [40, 0], [440 / 3 - 117, 0]], 3, [[8, 8]]), 40, 440], 8.32, '02/SAB-Diamond40-440', ['40/440']],
  ['Pagode 40/450', [chain([...peak(80, 40, 30), ...box(190, 5, 40, 30), ...peak(80, 40, 30)], 1, [[8, 8]]), 40, 450], 8.14, '02/SAB-Pagode40-450', ['40/450'], '-TDS-_NL.pdf'],
  ['Vinex 42/423', [chain([[61, 42], [21, 21], [0.5, 0], [23.25, 0]], 4, [[8, 5.5]]), 42, 423], 8.66, '02/SAB-Vinex42-423', ['42/423']], ['Vinex 59/413', [chain([[83.5, 59], [29, 30], [0.5, 0], [413 / 3 - 113, 0]], 3, [[8, 5.6]]), 59, 413], 8.87, '02/SAB-Vinex59-413', ['59/413']],
  ['Salsa 40/350', [chain([[23, 41], [23, 0], [39, 0], ...box(50, 5, 41, 39), ...box(10, 15, 41, 39), [6.5, 41], [41.5, 0], [39, 0]], 1, [[8, 14.3]]), 41, 350], 10.46, '07/SAB-Salsa40-350', ['40/350']],
  ['PZ 40/300', [chain([[0.5, 40], [274, 40], [0.5, 0], [25, 0]], 1, [[0.3, 24]]), 40, 300], 8.18, '02/SAB-PZ40-300', ['40/300']],
];
const design = sheets({
  id: 'designgevelplaat-staal', name: ['Stalen design-gevelplaat', 'Steel design facade sheet'], folder: 'systemen', category: 'systems', preview: 'sab-pyramid-37-510',
  text: ['Stalen gevelplaat met een sierprofiel, zoals punten, blokken, schubben of rabatdelen; plaatdikte, lengte en aantal platen zijn vrij te kiezen.', 'Steel facade sheet with a decorative profile, such as points, blocks, scales or boards; sheet thickness, length and number of sheets are free.'],
  classification: [IFC('IfcCovering'), SFB('41')],
  types: [...DESIGN.map(([name, [line, h, bw], mass75, , aliases]) => made(SAB, `SAB ${name}`, [`SAB ${name}`, `SAB ${name}`], { h, bw, g1: Math.round((mass75 / 0.75) * 1000) / 1000 }, [`SAB-${name}`, name, ...aliases, 'designprofiel'], { sheet: line }, `sab-${slug(name)}`)),
    ...[['Rabat 500', 3, 500 / 3, 25], ['Rabat 1000', 8, 125, 23]].map(([name, n, pitch, h]) => falk(`Falk ${name}`, chain([[1, h], [pitch - 21, 0], [20, 0]], n, [[0.5, h / 2]]), Math.round(n * pitch), 6.3, [name, 'rabatprofiel', 'potdekselprofiel', 'designprofiel'], `falk-${slug(name)}`))],
  sources: [...new Map(DESIGN.map(([name, , , sheet, , end = '-TDS-NL.pdf']) => [sheet, { name: `SAB-profiel, ${name.split(' ')[0]} ${sheet.replace(/^.*SAB-[A-Za-z]+/, '').replace(/^-/, '').replace('-', '/').replace('_', ' en ')}`.trim(), url: `${TDS}${sheet}${end}`, consulted: READ, use: 'De maten op de doorsnede en de massa per m²' }])).values(),
    SHEET('rabatprofielen/falk-rabat-500', 'Rabat 500'), SHEET('rabatprofielen/falk-rabat-1000', 'Rabat 1000')],
  note: 'Dikten: SAB 0,63, 0,75 en 0,88 mm (PZ, Merlon 30/415-175 en 30/460 en de Pyramid 19/520, 19/1040, 37/510 en 37/1020 vanaf 0,75 mm); Falk 0,63 mm. SAB Block, Merlon, Robusta en Vinex tot 6 m, PZ tot 7 m en Salsa tot 7,5 m lang; Falk Rabat 500 tot 8 m en 1000 tot 12 m. De afrondingen in de zettingen en de overlap zijn vereenvoudigd. Bij Merlon en Robusta zijn de maten die niet op het blad staan van de tekening afgelezen; bij Falk is de vorm van het deel aangenomen.',
});

// --- Sandwich panels --------------------------------------------------------------------------
const sabPanel = (name) => ({ ...PANELS[name], core: PANELS[name].core.map(([y, z, face]) => [y, z, face === 'outer' ? 1 : 0]) });
const inner = (from, bw) => [[from, 10], [from, 0], [from + bw - 2, 0], [from + bw - 2, 10]];
/** A panel with a profiled outer sheet: the first rib is filled, and the sheet runs on over the first rib of the next panel. */
const ribbed = (line, bw) => {
  const h = Math.max(...line.map((p) => p[1]));
  const outer = line.map(([y, z]) => [y, tenth(z - h)]);
  const [y0, z0] = outer[0];
  const end = y0 + bw - 2;
  const last = outer.findIndex(([y]) => y >= end);
  const low = tenth(y0 - 14);
  return { outer, inner: inner(low, bw), core: [...outer.slice(0, last).map(([y, z]) => [y, z, 1]), [end, z0, 1], [tenth(low + bw - 2), 0, 0], [low, 0, 0]] };
};
/** A flat panel with a tongue on the right that goes in the next panel; `lip` covers the screws. */
const flat = (bw, lip) => {
  const drop = lip ? 12 : 8;
  const a = lip || 12;
  const outer = [[-a, -6], [-a, 0], [bw - a - 3, 0], [bw - a - 3, -drop], [bw - 2, -drop], [bw - 2, -drop - 8]];
  const low = lip ? inner(0, bw) : [[-a, 6], [-a, 0], [bw - a - 3, 0], [bw - a - 3, drop], [bw - 2, drop], [bw - 2, drop + 8]];
  return { outer, inner: low, core: [[0, 0, 1], ...outer.slice(2, 5).map(([y, z]) => [y, z, 1]), ...(lip ? [[bw - 2, 0, 0]] : low.slice(2, 5).reverse().map(([y, z]) => [y, z, 0])), [0, 0, 0]] };
};
const FALK_PANEL = { TR: ribbed(trapezium(TR35), 1000), TR3: ribbed(trapezium(TR3), 1100), GL: ribbed(wave({ n: 6, pitch: 1000 / 6, h: 40 }), 1000), WB: flat(1060, 40), 'WB+': flat(1000, 40), KV: flat(1140), WZ: flat(1170) };
const WIDE = { TR: 1000, TR3: 1100, GL: 1000, WB: 1060, 'WB+': 1000, KV: 1140, WZ: 1170 };
/** One size of a panel: total thickness, thickness of both sheets, Rc and mass per m². */
const panel = (maker, name, enName, shape, [d, to, ti, Rc, G], bw, aliases, foil = false) => made(maker, name, [name, enName], { d, bw, to, ti, Rc, G, materialIn: foil ? FOIL : STEEL }, aliases, { panel: shape }, slug(name));
const sabPanels = (label, shape, bw, list, aliases, [to, ti] = [0.5, 0.4], foil = false) => list.map(([d, Rc, G]) => panel(SAB, `SAB ${label.replace('#', d)}`, `SAB ${label.replace('#', d)}`, sabPanel(shape), [d, to, ti, Rc, G], bw, [label.replace('#', d), ...aliases], foil));
const falkPanels = (label, shape, list, aliases, [to, ti] = [0.5, 0.4], foil = false) => list.map(([kern, d, Rc, G]) => panel(FALK, `Falk ${label} ${kern}`, `Falk ${label.replace('gevel', 'facade').replace('platdak', 'flat roof').replace(' dak', ' roof')} ${kern}`, FALK_PANEL[shape], [d, to, ti, Rc, G], WIDE[shape], [`${label} ${kern}${kern === d ? '' : `/${d}`}`, `kern ${kern} mm`, ...aliases], foil));
const own = (family) => ({
  lod: 350, material: PIR, constraints: [], ...family,
  parameters: [size('d', 'd', 'Dikte paneel', 'Panel thickness'), COVER, size('to', 't_o', 'Dikte buitenplaat', 'Outer sheet thickness', { minimum: 0.01 }), size('ti', 't_i', 'Dikte binnenplaat', 'Inner sheet thickness', { minimum: 0.01 }),
    { name: 'materialIn', kind: 'choice', unit: '1', role: 'fixed', choices: [STEEL, FOIL], names: T('Materiaal binnenplaat', 'Material of the inner sheet') },
    count('n', 'Aantal panelen', 'Number of panels', 2), LENGTH, number('Rc', 'R_c', '1', 'fixed', 'Warmteweerstand Rc in m²K/W', 'Thermal resistance Rc in m²K/W'), number('G', 'G', 'kg/m2', 'fixed', 'Massa per m²', 'Mass per m²'), WIDTH, MASS],
  formulas: [{ parameter: 'B', expression: 'n * bw' }, { parameter: 'massa', expression: 'G * n * bw * L / 1000000' }],
  nodes: [{ id: 'paneel', type: 'panel@1', inputs: [{ name: 'd', expression: 'd' }, { name: 'outer', expression: 'to' }, { name: 'inner', expression: 'ti' }] },
    ...[['kern', 'core', PIR], ['buitenplaat', 'outer', STEEL], ['binnenplaat', 'inner', null]].map(([id, port, material]) => {
      const part = node(id, 'row', { count: 'n', step: 'bw', x0: 0, length: 'L' }, { ...(material ? { material } : {}), ifc: 'IfcBuildingElementPart' });
      return { ...part, inputs: [{ name: 'profile', from: `paneel.${port}` }, ...part.inputs, ...(material ? [] : [{ name: 'material', expression: 'materialIn' }])] };
    })],
});
const PANEL_MANUAL = { name: 'SAB-profiel, Technisch handboek H1 2027, sandwichpanelen', url: 'https://www.sabprofiel.nl/wp-content/uploads/2026/SAB-Technisch-handboek-Digitaal-2027-H1.pdf', consulted: READ, use: 'De doorsneden van de panelen en hun naden' };
const OVERVIEW = { name: 'SAB-profiel, Productoverzicht sandwichpanelen, juni 2026', url: 'https://www.sabprofiel.nl/wp-content/uploads/2026/SAB-NL-Productoverzicht-Sandwichpanelen-2026-06.pdf', consulted: READ, use: 'De dikten, de warmteweerstand en de lengten' };
const sabPage = (path, name) => ({ name: `SAB-profiel, SAB ${name}`, url: `https://www.sabprofiel.nl/product/${path}/`, consulted: READ, use: 'De massa per m² en de grootste lengte' });
const falkPage = (path, name) => falkSource(`sandwichpanelen/${path}`, name, 'De werkende breedte, de dikten, de warmteweerstand, de massa per m² en de lengte');
const FALK_JOINT = 'Falk toont de naden en de vorm van de ribben niet op de productpagina\'s: de naad is daar een algemene vorm en de ribbreedte is afgelezen van de productafbeeldingen.';
const FACADE = ['sandwichpaneel', 'PIR-paneel', 'gevelpaneel'];
const ROOF = ['sandwichpaneel', 'PIR-paneel', 'dakpaneel'];
const [CARRIER, FLAT_ROOF] = [[0.63, 0.4], [0.6, 0.6]];
const TR_ = [[40, 75, 2.12, 10.6], [60, 95, 3.09, 11.4], [100, 135, 5.02, 13], [125, 160, 6.28, 14], [150, 185, 7.42, 15]];
const TR3_ = [[40, 70, 2.07, 9.8], [50, 80, 2.55, 10.2], [60, 90, 3.03, 10.6], [80, 110, 3.98, 11.4], [100, 130, 4.92, 12.2], [130, 160, 6.35, 13.4], [150, 180, 7.3, 14.2]];
const WB_ = [[60, 60, 2.82, 10.7], [80, 80, 3.76, 11.5], [100, 100, 4.7, 12.3], [120, 120, 5.65, 13.1], [140, 140, 6.59, 13.9]];
const KV_ = [[80, 80, 3.73, 11.1], [100, 100, 4.7, 11.9], [120, 120, 5.63, 12.7], [140, 140, 6.56, 13.5], [200, 200, 9.38, 15.9], [225, 225, 10.57, 16.9]];
const TR_ROOF = [[40, 75, 2.14, 10.6], [60, 95, 3.11, 11.4], [100, 135, 5.03, 13], [125, 160, 6.3, 14], [150, 185, 7.43, 15]];
const TR3_ROOF = [[40, 70, 2.09, 9.8], [50, 80, 2.57, 10.2], [60, 90, 3.04, 10.6], [80, 110, 4, 11.4], [100, 130, 4.94, 12.2], [130, 160, 6.37, 13.4], [150, 180, 7.31, 14.2]];
/** The same panels with the mass that belongs to a heavier outer sheet. */
const heavier = (list, masses) => masses.map(([kern, G]) => { const [k, d, Rc] = list.find((p) => p[0] === kern); return [k, d, Rc, G]; });

const wall = own({
  id: 'sandwichpaneel-gevel', name: ['Sandwichpaneel, gevel', 'Sandwich panel, facade'], folder: '21-wanden', category: 'walls', preview: 'sab-wb-100-1000',
  text: ['Gevelpaneel van twee stalen platen met een kern van PIR; lengte en aantal panelen zijn vrij te kiezen.', 'Facade panel of two steel sheets with a PIR core; length and number of panels are free.'],
  classification: [IFC('IfcPlate'), SFB('21')],
  types: [
    ...sabPanels('WB #.1000', 'WB', 1000, [[60, 2.74, 10.5], [80, 3.74, 11.3], [100, 4.71, 12.1], [120, 5.64, 12.9], [140, 6.6, 13.7]], [...FACADE, 'blinde bevestiging']),
    ...sabPanels('W #.1100', 'W 40-100', 1100, [[40, 1.94, 9.1], [60, 2.9, 9.9], [80, 3.84, 11], [100, 4.78, 11.8]], [...FACADE, 'zichtbare bevestiging']),
    ...sabPanels('W #.1100', 'W 120-150', 1100, [[120, 5.72, 12.6], [150, 7.13, 13.8]], [...FACADE, 'zichtbare bevestiging']),
    ...sabPanels('W #.1000 TL', 'W TL', 1000, [[95, 3.83, 11.4], [135, 5.72, 13]], [...FACADE, 'trapezium']), ...sabPanels('W #.1000 SL', 'W SL', 1000, [[120, 4.76, 14.9]], [...FACADE, 'golf'], [0.63, 0.5]),
    ...falkPanels('1060 WB', 'WB', WB_, [...FACADE, 'blinde bevestiging']), ...falkPanels('1060 WB', 'WB', [[160, 160, 7.53, 16]], [...FACADE, 'blinde bevestiging'], CARRIER), ...falkPanels('1000 WB+', 'WB+', [[100, 100, 4.7, 12.7], [120, 120, 5.65, 13.5], [140, 140, 6.59, 14.3], [160, 160, 7.53, 15.1]], [...FACADE, '1000 WB plus', 'blinde bevestiging']),
    ...falkPanels('1000 TR gevel', 'TR', TR_, [...FACADE, 'trapezium']), ...falkPanels('1100 TR3 gevel', 'TR3', TR3_, [...FACADE, 'trapezium']), ...falkPanels('1000 GL gevel', 'GL', [[43, 83, 2.54, 10.9], [60, 100, 3.35, 11.9], [90, 130, 4.78, 12.8], [120, 160, 6.35, 14]], [...FACADE, 'golf']),
    ...falkPanels('1140 KV', 'KV', KV_, [...FACADE, 'koelcelpaneel', 'koel- en vriescel']), ...falkPanels('1170 WZ', 'WZ', [[40, 40, 1.88, 9.2], [60, 60, 2.82, 10]], [...FACADE, 'scheidingswand', 'binnenwand']),
    ...falkPanels('1060 WB carrier', 'WB', heavier(WB_, [[60, 11.7], [80, 12.5], [100, 13.3], [120, 14.1], [140, 14.9]]), [...FACADE, 'carrierpaneel'], CARRIER), ...falkPanels('1000 TR gevel carrier', 'TR', heavier(TR_, [[40, 11.6], [60, 12.4], [100, 14], [125, 15], [150, 16]]), [...FACADE, 'carrierpaneel'], CARRIER),
    ...falkPanels('1100 TR3 gevel carrier', 'TR3', heavier(TR3_, [[40, 10.8], [50, 11.2], [60, 11.6], [80, 12.4], [100, 13.2], [130, 14.4], [150, 15.2]]), [...FACADE, 'carrierpaneel'], CARRIER), ...falkPanels('1140 KV carrier', 'KV', heavier(KV_, [[80, 11.9], [100, 12.7], [120, 13.5], [140, 14.3], [200, 16.7], [225, 17.7]]), [...FACADE, 'carrierpaneel'], CARRIER),
  ],
  sources: [PANEL_MANUAL, OVERVIEW, ...[60, 80, 100, 120, 140].map((d) => sabPage(`sab-wb-${d}-1000`, `WB ${d}.1000`)), ...[40, 60, 80, 100, 120, 150].map((d) => sabPage(`sab-w-${d}-1100`, `W ${d}.1100`)), sabPage('sab-w-95-tl', 'W 95.1000 TL'), sabPage('sab-w-135-1000-tl', 'W 135.1000 TL'),
    ...[['1060-wb', '1060 WB'], ['1000-wb-plus', '1000 WB+'], ['1000-tr-gevel', '1000 TR gevel'], ['1100-tr3-gevel', '1100 TR3 gevel'], ['1000-gl-gevel', '1000 GL gevel'], ['1140-kv', '1140 KV'], ['1170-wz', '1170 WZ']].map(([p, name]) => falkPage(`gevelpanelen/falk-${p}`, name)),
    ...[['1060-wb-carrier', '1060 WB carrier'], ['1000-tr-gevel-carrier', '1000 TR gevel carrier'], ['1100-tr3-gevel-carrier', '1100 TR3 gevel carrier'], ['1140-kv-carrier', '1140 KV carrier']].map(([p, name]) => falkPage(`carrierpanelen/falk-${p}`, name))],
  note: `Lengte: SAB W en WB 0,6 tot 16 m en W TL tot 18 m; Falk vlak 2 tot 20 m en trapezium of golf 2,5 tot 25 m. De doorsneden van SAB zijn uitgelezen uit de tekeningen in het handboek; de sluitstrip en het schuim in de naad zijn weggelaten. ${FALK_JOINT} ${DISCLAIM}`,
});
const roof = own({
  id: 'sandwichpaneel-dak', name: ['Sandwichpaneel, dak', 'Sandwich panel, roof'], folder: '27-daken', category: 'roofs', preview: 'sab-d-110-1000-tl',
  text: ['Dakpaneel van twee stalen platen met een kern van PIR, voor een hellend of een plat dak; lengte en aantal panelen zijn vrij te kiezen.', 'Roof panel of two steel sheets with a PIR core, for a pitched or a flat roof; length and number of panels are free.'],
  classification: [IFC('IfcPlate'), SFB('27')],
  types: [
    ...sabPanels('D #.1000 TL', 'D TL', 1000, [[70, 2.15, 9.7], [90, 3.08, 10.5], [110, 4.02, 11.3], [130, 4.95, 12.1], [160, 6.35, 13.2]], [...ROOF, 'trapezium']), ...sabPanels('D #.1000 SL', 'D SL', 1000, [[83, 2.82, 10.6], [120, 4.56, 12.1], [160, 6.52, 13.7]], [...ROOF, 'golf']),
    ...sabPanels('D #.1000 TL carrier', 'D TL', 1000, [[160, 6.35, 14.4]], [...ROOF, 'carrierpaneel'], CARRIER), ...sabPanels('D #.1000 TG Eco', 'D TL', 1000, [[70, 2.15, 6.6]], [...ROOF, 'trapezium', 'agrarisch', 'aluminiumfolie'], [0.5, 0.05], true), ...sabPanels('D #.1000 SG Eco', 'D SG', 1000, [[83, 2.82, 7.5]], [...ROOF, 'golf', 'agrarisch', 'aluminiumfolie'], [0.5, 0.05], true),
    ...falkPanels('1000 TR dak', 'TR', TR_ROOF, [...ROOF, 'trapezium']), ...falkPanels('1100 TR3 dak', 'TR3', TR3_ROOF, [...ROOF, 'trapezium']), ...falkPanels('1000 GL dak', 'GL', [[43, 83, 2.56, 10.9], [60, 100, 3.37, 11.6], [90, 130, 4.79, 12.8], [120, 160, 6.37, 14]], [...ROOF, 'golf']),
    ...falkPanels('1000 GL eko', 'GL', [[43, 83, 2.56, 7.6]], [...ROOF, 'golf', 'agrarisch', 'aluminiumfolie'], [0.5, 0.05], true), ...falkPanels('1100 TR3 eko', 'TR3', [[30, 60, 1.61, 6.2], [40, 70, 2.09, 6.6], [60, 90, 3.04, 7.4], [100, 130, 4.94, 9]], [...ROOF, 'trapezium', 'agrarisch', 'aluminiumfolie'], [0.5, 0.05], true),
    ...falkPanels('1000 TR platdak', 'TR', [[100, 135, 5.03, 15.7], [125, 160, 6.3, 16.7], [150, 185, 7.43, 17.7]], [...ROOF, 'platdakpaneel', 'PD'], FLAT_ROOF), ...falkPanels('1100 TR3 platdak', 'TR3', [[80, 110, 4, 14.1], [100, 130, 4.94, 14.9], [130, 160, 6.37, 16.1], [150, 180, 7.31, 16.9]], [...ROOF, 'platdakpaneel', 'PD'], FLAT_ROOF),
    ...falkPanels('1140 KV platdak', 'KV', [[80, 80, 3.75, 13.7], [100, 100, 4.7, 14.5], [120, 120, 5.65, 15.3], [140, 140, 6.58, 16.1], [200, 200, 9.4, 18.5], [225, 225, 10.59, 19.5]], [...ROOF, 'platdakpaneel', 'PD'], FLAT_ROOF),
    ...falkPanels('1000 TR dak carrier', 'TR', heavier(TR_ROOF, [[60, 12.4], [100, 14], [125, 15], [150, 16]]), [...ROOF, 'carrierpaneel'], CARRIER), ...falkPanels('1100 TR3 dak carrier', 'TR3', heavier(TR3_ROOF, [[40, 10.8], [50, 11.2], [60, 11.6], [80, 12.4], [100, 13.2], [130, 14.4], [150, 15.2]]), [...ROOF, 'carrierpaneel'], CARRIER),
  ],
  sources: [PANEL_MANUAL, OVERVIEW, ...[['dakpanelen/falk-1000-tr-dak', '1000 TR dak'], ['dakpanelen/falk-1100-tr3-dak', '1100 TR3 dak'], ['dakpanelen/falk-1000-gl-dak', '1000 GL dak'], ['dakpanelen/falk-1000-gl-eko', '1000 GL eko'], ['dakpanelen/falk-1100-tr3-eko', '1100 TR3 eko'], ['platdakpanelen/falk-1000-tr-pd', '1000 TR platdak'], ['platdakpanelen/falk-1100-tr3-pd', '1100 TR3 platdak'], ['platdakpanelen/falk-1140-kv-pd', '1140 KV platdak'], ['carrierpanelen/falk-1000-tr-dak-carrier', '1000 TR dak carrier'], ['carrierpanelen/falk-1100-tr3-plus-dak-carrier', '1100 TR3 dak carrier']].map(([p, name]) => falkPage(p, name))],
  note: `Lengte: SAB 0,6 tot 25 m en Eco tot 18 m; Falk 2,5 tot 25 m en vlak 2 tot 20 m. De Rc van de Eco-panelen van SAB is gelijk genomen aan die van D 70 TL en D 83 SL, en D 70 TG Eco heeft hier ook de doorsnede van D 70 TL. Een plat dak heeft een dakbaan op het paneel nodig; die is niet getekend. De aluminiumfolie van de Eco- en Eko-panelen is als 0,05 mm aangenomen. ${FALK_JOINT} ${DISCLAIM}`,
});

export const FAMILIES = [facade, corrugated, roofing, tray, design, wall, roof];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-steel-sheets.mjs')) writeFamilies(FAMILIES);
