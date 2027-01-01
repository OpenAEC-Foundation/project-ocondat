// Makes the cold-formed Z and Sigma purlins of two suppliers, each size with the section and the
// values of the supplier's table (sources/sadef/purlins.json and sources/hardeman/purlins.json).
//   node tools/library/import-purlins.mjs
// A purlin runs along x with its underside at z = 0.
import { readFileSync } from 'node:fs';
import { IFC, SFB, free, node, size, writeFamilies } from './import-library-parts.mjs';
import { ZINC } from './shapes.mjs';
import { folded, sigmaLine, zLine } from './src/cold-formed.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(`./sources/${path}/purlins.json`, import.meta.url), 'utf8'));
export const SADEF = read('sadef');
export const HARDEMAN = read('hardeman');
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const slug = (text) => text.toLowerCase().replaceAll('+', 'plus-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The radius inside a fold. The tables do not give it; with 3 mm the area and the stiffness come nearest to theirs. */
const INSIDE = 3;
/** The return at the lip: its length and how far it falls, read from the drawings. */
const RETURN = { plus: { back: 16, fall: 0.5 }, square: { back: 10, fall: 0 } };

export const lineOf = {
  zed: zLine,
  sigma: (r) => sigmaLine({ ...r, e: SADEF.e, k: (r.h - r.hc) / 2 - r.he }),
  'sigma-plus': (r) => sigmaLine({ ...r, e: SADEF.e, k: (r.h - r.hc) / 2 - r.he, ...RETURN.plus }),
  hardeman: (r) => sigmaLine({ ...r, e: HARDEMAN.e, ...(r.name.includes('200+') ? RETURN.square : {}) }),
};
export const sectionOf = (kind, row) => folded(lineOf[kind](row), row.t, INSIDE);

const value = (name, symbol, unit, nl, en) => ({ name, symbol, kind: 'number', unit, role: 'fixed', names: T(nl, en) });
const H = size('h', 'h', 'Hoogte', 'Height');
const TAIL = [
  size('t', 't', 'Dikte', 'Thickness'),
  value('G', 'G', 'kg/m', 'Massa volgens de leverancier', 'Mass by the supplier'),
  value('A', 'A', 'cm2', 'Oppervlakte volgens de leverancier', 'Area by the supplier'),
  value('Iy', 'I_y', 'cm4', 'Traagheidsmoment, sterke as', 'Moment of inertia, strong axis'),
  value('Wy', 'W_y', 'cm3', 'Weerstandsmoment, sterke as', 'Section modulus, strong axis'),
  value('Iz', 'I_z', 'cm4', 'Traagheidsmoment, zwakke as', 'Moment of inertia, weak axis'),
  value('Wz', 'W_z', 'cm3', 'Weerstandsmoment, zwakke as', 'Section modulus, weak axis'),
];
const Z = [H, size('b1', 'b_1', 'Breedte onderflens', 'Bottom flange width'), size('c1', 'c_1', 'Hoogte lip onder', 'Bottom lip height'), size('b2', 'b_2', 'Breedte bovenflens', 'Top flange width'), size('c2', 'c_2', 'Hoogte lip boven', 'Top lip height'), ...TAIL];
const S = [H, size('b', 'b', 'Breedte', 'Width'), size('c', 'c', 'Hoogte lip', 'Lip height'), size('he', 'h_e', 'Hoogte recht deel naast de flens', 'Height of the straight part beside the flange')];
const SIGMA = [...S, size('hc', 'h_c', 'Hoogte recht middendeel', 'Height of the straight middle'), ...TAIL];
const HARD = [...S, size('k', 'k', 'Hoogte van de knik', 'Height of the fold'), ...TAIL.filter((p) => p.name !== 'A')];

// The brochure prints the area in the place of Iy for this size; Iy follows from Wy and half the height.
const corrected = (r) => (r.h === 300 && r.t === 4 ? { ...r, Iy: Math.round((r.Wy * r.h) / 2) / 10 } : r);
const GROSS = 'De waarden zijn die van de bruto doorsnede; een dun profiel wordt met de effectieve doorsnede getoetst. Reken met de waarden uit de tabel: de getekende doorsnede benadert ze.';
const RADIUS = `De bron geeft geen zettingsstraal; getekend is een binnenstraal van ${INSIDE} mm, waarmee de oppervlakte het dichtst bij de tabel komt.`;

function family({ id, name, text, kind, rows, parameters, maker, table, words, preview, note }) {
  const types = rows.map((r) => {
    const values = Object.fromEntries(parameters.map((p) => [p.name, r[p.name]]));
    const label = `${maker} ${r.name}`;
    const [, series, t] = /^(.*?)\s*x\s*([\d,]+)$/.exec(r.name);
    return {
      id: slug(r.name), name: label, names: T(label, label), values,
      aliases: [...new Set([r.name, r.name.replaceAll(' ', ''), `${series.replace(' ', '')}/${t}`, ...words])],
      shape: { regions: [], profiles: [{ name: 'doorsnede', loops: [sectionOf(kind, r)] }] },
      product: { manufacturer: maker, article: r.name },
    };
  });
  return {
    id, name, text, folder: '28-draagconstructie', category: 'beams', lod: 300, preview, material: ZINC,
    classification: [IFC('IfcMember'), SFB('28.11')],
    parameters: [...parameters, free('L', 'L', 'Lengte', 'Length', 1000, 100)],
    nodes: [node('profiel-vorm', 'typeProfile', {}, { name: 'doorsnede' }), node('profiel', 'piece', { x0: 0, length: 'L', dz: 0 }, { profile: 'profiel-vorm', material: ZINC })],
    types, note: `${note} ${RADIUS} ${GROSS}`,
    sources: [{ name: `${table.source}, blz. ${table.pages}`, url: table.url, consulted: table.consulted, use: 'De maten en de waarden per maat' }],
  };
}

const PURLIN = ['gording', 'gevelregel', 'koudgevormd', 'purlin'];
export const FAMILIES = [
  family({
    id: 'gording-sadef-zed', name: ['ZED-gording, Sadef', 'ZED purlin, Sadef'], kind: 'zed', rows: SADEF.series.zed, parameters: Z, maker: 'Sadef', table: SADEF, words: ['Z-gording', 'Z-profiel', ...PURLIN], preview: 'z-200x2',
    text: ['Koudgevormd Z-profiel met ongelijke flenzen, zodat twee gordingen bij een steunpunt in elkaar passen.', 'Cold-formed Z-section with unequal flanges, so that two purlins fit into each other at a support.'],
    note: 'De brede flens is onder getekend.',
  }),
  family({
    id: 'gording-sadef-sigma', name: ['SIGMA-gording, Sadef', 'SIGMA purlin, Sadef'], kind: 'sigma', rows: SADEF.series.sigma, parameters: SIGMA, maker: 'Sadef', table: SADEF, words: ['Sigma-gording', 'Sigmaprofiel', ...PURLIN], preview: 's-200x2',
    text: ['Koudgevormd profiel met een geknikt lijf en rechte lippen, voor gordingen en gevelregels.', 'Cold-formed section with a folded web and straight lips, for purlins and rails.'],
    note: 'Het lijf springt 26,5 mm in.',
  }),
  family({
    id: 'gording-sadef-sigma-plus', name: ['SIGMA-PLUS-gording, Sadef', 'SIGMA-PLUS purlin, Sadef'], kind: 'sigma-plus', rows: SADEF.series['sigma-plus'], parameters: SIGMA, maker: 'Sadef', table: SADEF, words: ['Sigma-gording', 'Sigmaprofiel', 'Sigma plus', ...PURLIN], preview: 'splus-250x2',
    text: ['Koudgevormd profiel met een geknikt lijf en omgezette lippen, voor grotere overspanningen.', 'Cold-formed section with a folded web and lips that turn in, for longer spans.'],
    note: 'Het lijf springt 26,5 mm in. De lengte van de omgezette lip staat niet in de tabel; zij is uit de tekening afgeleid.',
  }),
  family({
    id: 'gording-hardeman-sigma', name: ['Sigma-gording, Hardeman', 'Sigma purlin, Hardeman'], kind: 'hardeman', rows: HARDEMAN.series.sigma.map(corrected), parameters: HARD, maker: 'Hardeman', table: HARDEMAN, words: ['Sigma-gording', 'Sigmaprofiel', ...PURLIN], preview: 'sigma-200plus-x-2',
    text: ['Koudgevormd profiel met een geknikt lijf, voor daken, gevels en verdiepingsvloeren.', 'Cold-formed section with a folded web, for roofs, facades and mezzanine floors.'],
    note: 'Het lijf springt 25 mm in. De hoogte van de knik, de omgezette lip van de 200+ en de lip van de 230 en 350 zijn niet gemaatvoerd en uit de tekening gemeten. Bij 300 x 4 drukt de brochure bij Iy de oppervlakte af; Iy is hier berekend uit Wy.',
  }),
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-purlins.mjs')) writeFamilies(FAMILIES);
