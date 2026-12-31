// The aluminium sills and drip profiles of Roval, each article with its own cross-section
// (sources/roval/sills.json).
//   node tools/library/import-roval.mjs
// A sill runs along x; the wall face is y = 0 and the sill comes to the viewer, to -y.
import { readFileSync } from 'node:fs';
import { no, tidy, wide } from './climate.mjs';
import { IFC, SFB, node, size, writeFamilies } from './import-library-parts.mjs';
import { shown } from './import-upgrade-building.mjs';
import { endPlate, sillOutline } from './src/sills.mjs';

export const ROVAL = JSON.parse(readFileSync(new URL('./sources/roval/sills.json', import.meta.url), 'utf8'));
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const ALU = 'metaal-aluminium';
const slope = { name: 'helling', symbol: 'α', kind: 'number', unit: 'deg', role: 'fixed', names: T('Helling', 'Slope') };
const SIZES = [size('A', 'A', 'Diepte', 'Depth'), size('hv', 'h_v', 'Hoogte voorkant', 'Height of the front'), size('ha', 'h_a', 'Hoogte opstand', 'Height of the upstand'), slope, size('t', 't', 'Dikte', 'Thickness')];
const THICK = 'Roval geeft de dikte niet op; zij is uit de tekening gemeten.';

/** The articles of a series, each with all its sizes. */
export const rowsOf = (key) => { const { articles, special = {}, longest, ...shared } = ROVAL.series[key]; return Object.entries(articles).map(([article, A]) => ({ article, A, ...shared, ...special[article] })); };
const type = (row, nl, en, words, plates) => ({
  id: `roval-${row.article}`, name: nl, names: T(nl, en), values: Object.fromEntries(SIZES.map(({ name }) => [name, name === 'helling' ? row.slope : row[name]])),
  aliases: [...new Set([row.article, `Roval ${row.article}`, `A=${row.A}`, ...words])],
  shape: { regions: [], profiles: [{ name: 'doorsnede', loops: [sillOutline(row)] }, ...(plates ? [{ name: 'kopschot', loops: [endPlate(row)] }] : [])] },
  product: { manufacturer: ROVAL.maker, article: row.article },
});
const family = (id, name, text, types, preview, note, longest, plates) => ({
  id, name, text, folder: '31-kozijnen', category: 'parts', lod: 350, preview: `roval-${preview}`, material: ALU,
  classification: [IFC('IfcCovering'), SFB('31.2')],
  parameters: [...SIZES, wide('L', 'L', 'Lengte', 'Length', 1000, 50, longest), ...(plates ? [no('ks', 'k_s', 'Kopschotten', 'End caps')] : [])],
  nodes: [node('profiel-vorm', 'typeProfile', {}, { name: 'doorsnede' }), node('profiel', 'piece', { x0: 0, length: 'L', dz: 0 }, { profile: 'profiel-vorm', material: ALU }),
    ...(plates ? [node('kopschot-vorm', 'typeProfile', {}, { name: 'kopschot' }), ...shown('kopschotten', 'ks', ['-2', 'L'].map((x0, i) => node(`kopschot-${i + 1}`, 'piece', { x0, length: 2, dz: 0 }, { profile: 'kopschot-vorm', material: ALU }))).flat(3)] : [])],
  types, note,
  sources: [{ name: ROVAL.source, url: ROVAL.url, consulted: ROVAL.consulted, use: 'De maten en de vorm per artikel' }],
});
const WORDS = ['waterslag', 'raamdorpel', 'aluminium waterslag', 'window sill'];
const FIT = 'Houd bij montage rekening met uitzetting, ongeveer 1 mm per meter. De kopschotten zijn vereenvoudigd; Roval heeft verschillende typen. Ankers, koppelplaten en bevestigingsgaten zijn niet getekend.';
const sill = (key, label, nl, en, preview, note, round) => family(`waterslag-roval-${key}`, [`Waterslag Roval-${label}`, `Sill Roval-${label}`], [nl, en],
  rowsOf(key).map((row) => type({ ...row, ...(round ? { radius: 1.5 } : {}) }, `Waterslag Roval-${label} ${row.A} mm`, `Sill Roval-${label} ${row.A} mm`, [`Roval-${label}`, `${label} ${row.A}`, `waterslag ${row.A}`, ...WORDS], true)), preview, `${note} ${THICK} ${FIT}`, ROVAL.series[key].longest, true);

export const FAMILIES = tidy([
  sill('barok', 'Barok', 'Aluminium waterslag met een helling van 5 graden, een voorkant van 35 mm en een omgezette onderrand.', 'Aluminium sill with a slope of 5 degrees, a front of 35 mm and a returned lower edge.', '305150', 'De voorkant is 35 mm hoog en de opstand 20 mm.', true),
  sill('rococo', 'Rococo', 'Aluminium waterslag met een helling van 15 graden, een voorkant van 35 mm en een omgezette onderrand.', 'Aluminium sill with a slope of 15 degrees, a front of 35 mm and a returned lower edge.', '410110', 'De voorkant is 35 mm hoog en de opstand 20 mm.', true),
  sill('primaire', 'Primaire', 'Aluminium waterslag met een lage, rechte voorkant, met een helling van 10 of 15 graden.', 'Aluminium sill with a low, straight front, with a slope of 10 or 15 degrees.', '153100', 'De maten 40 en 50 hebben een helling van 10 graden en een voorkant van 10 mm, de andere 15 graden en 15 mm.', false),
  family('lekdorpel-roval', ['Lekdorpel, Roval', 'Drip profile, Roval'], ['Smal aluminium profiel onder een raam of deur dat het water over de dorpel naar buiten leidt.', 'Narrow aluminium profile below a window or door that leads the water out over the sill.'],
    ROVAL.drips.map((row) => type(row, `Lekdorpel Roval ${row.article}, ${row.A} mm`, `Drip profile Roval ${row.article}, ${row.A} mm`, [`lekdorpel ${row.A}`, 'lekprofiel', 'druipprofiel', 'waterslag'], false)), '157680',
    `${THICK} Een maat die niet op de tekening staat, zoals de helling, is ook gemeten. De ribbels op de achterkant van sommige profielen zijn niet getekend.`, 6000, false),
]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-roval.mjs')) writeFamilies(FAMILIES);
