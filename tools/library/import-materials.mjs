// Makes the tables of material values: strength by standard (current and
// historic), values for heat and moisture, products of makers with the declared
// resistance per board, and what a window is made of.
//   node tools/library/import-materials.mjs
// Sources: sources/material-values.json (from the programs of OpenAEC and the
// sheets of makers) and sources/historic-strength.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { header, serialize } from './src/ifcx.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const MATERIALS_ID = 'urn:openaec:library:nl:materials:1.0.0';
export const VALUES_SCHEMA_ID = 'urn:openaec:library:schema:materials:0.1.0';
const HOME = '/library/nl/material-values';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const read = (name) => JSON.parse(readFileSync(new URL(`sources/${name}`, import.meta.url), 'utf8'));
const slug = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/³/g, '3').replace(/\+/g, '-plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const ENGLISH = read('material-values-en.json');
/** The English of a name: as a whole, or with a number behind it. Brand names and grades stay as they are. */
const english = (name) => {
  if (ENGLISH.names[name]) return ENGLISH.names[name];
  const brick = /^Baksteen (\d+) met mortel (M\d+)$/.exec(name);
  if (brick) return `Brick ${brick[1]} with mortar ${brick[2]}`;
  const sized = /^(\D+?)( [\d.]+ ?(?:mm|kg\/m³)?)( \(AVS\))?$/.exec(name);
  if (sized && ENGLISH.names[sized[1]]) return `${ENGLISH.names[sized[1]]}${sized[2]}${sized[3] ?? ''}`;
  return name.replace(/, tot (\d)/, ', up to $1').replace(/(\d) tot (\d)/, '$1 to $2');
};
const noted = (note) => (note ? { notes: T(note, note.split(/(?<=\.) (?=[A-ZGK])/).map((s) => { if (!ENGLISH.notes[s]) throw new Error(`No English for: ${s}`); return ENGLISH.notes[s]; }).join(' ')) } : {});

const N = 'N/mm²';
/** Every property in the tables: its unit and its name. */
export const QUANTITIES = {
  fck: [N, 'Karakteristieke cilinderdruksterkte', 'Characteristic cylinder strength'], fck_cube: [N, 'Karakteristieke kubusdruksterkte', 'Characteristic cube strength'],
  fcm: [N, 'Gemiddelde druksterkte', 'Mean compressive strength'], fcd: [N, 'Rekenwaarde van de druksterkte', 'Design compressive strength'], fctm: [N, 'Gemiddelde treksterkte', 'Mean tensile strength'], fctk: [N, 'Karakteristieke treksterkte (5%)', 'Characteristic tensile strength (5%)'],
  fctd: [N, 'Rekenwaarde van de treksterkte', 'Design tensile strength'], E: [N, 'Elasticiteitsmodulus', 'Modulus of elasticity'],
  fy: [N, 'Vloeigrens', 'Yield strength'], fyd: [N, 'Rekenwaarde van de vloeigrens', 'Design yield strength'], fu: [N, 'Treksterkte', 'Tensile strength'], k: ['-', 'Verhouding treksterkte en vloeigrens', 'Ratio of tensile and yield strength'], euk: ['%', 'Rek bij maximale last', 'Strain at maximum load'],
  fmk: [N, 'Buigsterkte', 'Bending strength'], ft0k: [N, 'Treksterkte evenwijdig aan de vezel', 'Tensile strength along the grain'], ft90k: [N, 'Treksterkte loodrecht op de vezel', 'Tensile strength across the grain'],
  fc0k: [N, 'Druksterkte evenwijdig aan de vezel', 'Compressive strength along the grain'], fc90k: [N, 'Druksterkte loodrecht op de vezel', 'Compressive strength across the grain'], fvk: [N, 'Schuifsterkte', 'Shear strength'],
  E005: [N, 'Elasticiteitsmodulus, 5%-waarde', 'Modulus of elasticity, 5% value'], G: [N, 'Afschuifmodulus', 'Shear modulus'], rhok: ['kg/m³', 'Karakteristieke dichtheid', 'Characteristic density'],
  fkm: [N, 'Gemiddelde druksterkte van het metselwerk', 'Mean compressive strength of the masonry'],
  haz: [N, 'Rekgrens naast een las', 'Proof strength beside a weld'], fb: [N, 'Druksterkte van de steen', 'Strength of the unit'], fk: [N, 'Karakteristieke druksterkte van het metselwerk', 'Characteristic strength of the masonry'], fm: [N, 'Druksterkte van de mortel', 'Strength of the mortar'], fd: [N, 'Rekenwaarde van de druksterkte', 'Design compressive strength'],
};
const valuesOf = (entries) => Object.entries(entries).filter(([, v]) => v !== null && v !== undefined).map(([quantity, value]) => {
  if (!QUANTITIES[quantity]) throw new Error(`Unknown quantity ${quantity}`);
  return { quantity, value: Number(value.toFixed(4)), unit: QUANTITIES[quantity][0] };
});

const ENGINE = 'Rekenkern van Open FEM Studio';
/** Materials of the library that carry the grade in their name. */
const OWN = { 'C20/25': 'beton-c20-25', 'C35/45': 'beton-c35-45', S235: 'staal-s235', S275: 'staal-s275', S355: 'staal-s355', C18: 'hout-vuren-c18', FeB220: 'betonstaal-feb220', FeB400: 'betonstaal-feb400', FeB500: 'betonstaal-feb500', B500B: 'betonstaal-b500' };

function grades({ concrete, timber, aluminium }) {
  const row = (kind, name, standard, values, more = {}) => ({ kind, name, standard, period: 'current', values, source: ENGINE, ...more });
  return [
    ...concrete.map((c) => row('concrete', c.name, 'NEN-EN 1992-1-1, tabel 3.1', { fck: c.f_ck, fck_cube: c.f_ck_cube, fcm: c.f_cm, fctm: c.f_ctm, fctk: c.f_ctk_005, E: c.e_cm })),
    ...[['B500A', 1.05, 2.5], ['B500B', 1.08, 5], ['B500C', 1.15, 7.5]].map(([n, k, euk]) => row('reinforcement', n, 'NEN-EN 1992-1-1, bijlage C', { fy: 500, k, euk })),
    ...[['S235', 235, 360], ['S275', 275, 430], ['S355', 355, 490], ['S420', 420, 520], ['S460', 460, 540]].map(([n, fy, fu]) => row('steel', n, 'NEN-EN 1993-1-1, tabel 3.1', { fy, fu }, { note: 'Waarde voor een dikte tot en met 40 mm.' })),
    ...timber.map((t) => row(t.name.startsWith('GL') ? 'glulam' : 'timber', t.name, t.name.startsWith('GL') ? 'NEN-EN 14080:2013' : 'NEN-EN 338:2009, tabel 1', { fmk: t.f_mk, ft0k: t.f_t0k, ft90k: t.f_t90k, fc0k: t.f_c0k, fc90k: t.f_c90k, fvk: t.f_vk, E: t.e0_mean, E005: t.e0_05, G: t.g_mean, rhok: t.rho_k }, t.name === 'D50' ? { check: true, note: 'Nog naast de normtekst leggen.' } : {})),
    ...aluminium.map((a) => row('aluminium', a.t_min_mm || a.t_max_mm < 15 ? `${a.aanduiding}, ${a.t_min_mm ? `${a.t_min_mm} tot ` : 'tot '}${a.t_max_mm} mm` : a.aanduiding, 'NEN-EN 1999-1-1, tabel 3.2b', { fy: a.f_o, fu: a.f_u, haz: a.f_o_haz }, { note: 'Geëxtrudeerd profiel. De vloeigrens is hier de 0,2%-rekgrens.' })),
    ...read('historic-strength.json').grades.map((g) => ({ ...g, period: 'historic' })),
  ].map((g) => ({ ...g, id: slug(`${g.kind}-${g.name}${g.period === 'historic' ? `-${g.standard.split(',')[0]}` : ''}`), ...(OWN[g.name] ? { material: OWN[g.name] } : {}) }));
}

const HEAT = 'Materialendatabase van Open Heatloss Studio';
const GROUPS = {
  Spouw: ['Luchtspouw', 'Cavity'], Mortel: ['Mortel', 'Mortar'], Natuursteen: ['Natuursteen', 'Natural stone'], Metselwerk: ['Metselwerk', 'Masonry'], Beton: ['Beton', 'Concrete'], Plaatmateriaal: ['Plaatmateriaal', 'Boards'], Hout: ['Hout', 'Wood'],
  'Isolatie - Mineraal': ['Isolatie, mineraal', 'Insulation, mineral'], 'Isolatie - Kunststof': ['Isolatie, kunststof', 'Insulation, plastic'], 'Isolatie - Natuurlijk': ['Isolatie, natuurlijk', 'Insulation, natural'],
  'Folie - Dampremmend': ['Folie', 'Membrane'], 'Folie - Miofol': ['Folie', 'Membrane'], 'Folie - Pro Clima': ['Folie', 'Membrane'], 'Folie - Overig': ['Folie', 'Membrane'],
  Afwerking: ['Afwerking', 'Finish'], Vloer: ['Vloerafwerking', 'Floor finish'], Metaal: ['Metaal', 'Metal'], Kunststof: ['Kunststof', 'Plastic'], Glas: ['Glas', 'Glass'], Overig: ['Grond', 'Soil'],
};
function physical({ thermal }) {
  const seen = new Map();
  // Paint and wallpaper have no value of their own that is worth a row.
  return thermal.filter((m) => m.lambda || m.rd_vast || m.sd_vast).map((m) => {
    const base = slug(`${m.categorie}-${m.naam}`);
    seen.set(base, (seen.get(base) ?? 0) + 1);
    return {
      id: seen.get(base) > 1 ? `${base}-${seen.get(base)}` : base, names: T(...[m.naam.replace(/ Rd=[\d.]+$/, '')].flatMap((n) => [n, english(n)])), group: T(...GROUPS[m.categorie]), ...(m.merk ? { maker: m.merk } : {}),
      ...(m.lambda ? { conductivity: m.lambda } : {}), ...(m.lambda_nat ? { conductivityWet: m.lambda_nat } : {}), ...(m.rd_vast ? { resistance: m.rd_vast } : {}),
      ...(m.sd_vast ? { sd: m.sd_vast } : { mu: m.mu }), ...(m.rho ? { density: m.rho } : {}), ...(m.alpha ? { expansion: m.alpha } : {}), source: HEAT,
    };
  });
}

/** Glass, spacers and joints of a window. The rates of the joints are assumptions, and say so. */
function windows({ glazings, frames }) {
  const guide = 'Richtwaarde uit Open Heatloss Studio; neem de waarde van het gekozen product.';
  const assumed = 'Aanname, geen normwaarde: vraag bij een gebouw een meting van de luchtdichtheid.';
  return [
    ...glazings.map((g) => ({ kind: 'glazing', id: g.id, names: T(g.name, { 'enkel-glas': 'Single glass', 'dubbel-glas-blank': 'Double glass, uncoated' }[g.id] ?? g.name.replace('-glas', ' glass').replace('Vacuümglas', 'Vacuum glass')), U: g.u_g, panes: g.panes, source: guide })),
    ...frames.map((f) => ({ kind: 'frame', id: f.id, names: T(f.manufacturer.startsWith('Generiek') ? f.system : `${f.manufacturer} ${f.system}`, f.manufacturer.startsWith('Generiek') ? f.system : `${f.manufacturer} ${f.system}`), group: f.material, U: f.u_f, source: guide })),
    ...[['aluminium', 'Afstandhouder van aluminium', 'Aluminium spacer', 0.08], ['rvs', 'Afstandhouder van roestvast staal', 'Stainless steel spacer', 0.06], ['kunststof', 'Afstandhouder van kunststof', 'Plastic spacer', 0.04], ['schuim', 'Afstandhouder van schuim', 'Foam spacer', 0.02]].map(([id, nl, en, psi]) => ({ kind: 'spacer', id, names: T(nl, en), psi, source: guide })),
    ...[
      ['beglazing', 'Glas in het kozijn', 'Glass in the frame', 'Celband en kit rondom, aan twee kanten van het glas.', 'Foam tape and sealant all round, on both sides of the glass.', 0.1],
      ['aansluiting', 'Kozijn tegen de wand', 'Frame to the wall', 'Binnen luchtdicht getapet, in het midden isolatie, buiten een zwelband of slabbe die regen keert.', 'Airtight tape inside, insulation in the middle, and outside a swelling tape or membrane against rain.', 0.1],
      ['aansluiting-schuim', 'Kozijn tegen de wand, alleen schuim', 'Frame to the wall, foam only', 'Alleen purschuim in de voeg, zonder band of tape.', 'Only PU foam in the joint, without tape.', 0.5],
      ['draaiend-deel', 'Raam in het kozijn', 'Sash in the frame', 'Twee doorgaande kaderprofielen met gesloten hoeken.', 'Two continuous gaskets with closed corners.', 0.2],
    ].map(([id, nl, en, how, howEn, rate]) => ({ kind: 'joint', id, names: T(nl, en), descriptions: T(how, howEn), leak: { rate, pressure: 10 }, assumed: true, source: assumed })),
  ];
}

/** Default psi values of annex I of NTA 8800, only for the junctions that the details show. `met` holds when the detail meets the condition. */
const ANNEX = { source: 'NTA 8800, bijlage I, wijziging van 01-07-2021', url: 'https://uniec3.nl/wp-content/uploads/2021/06/Interpretatiedocument-wijzigingen-op-bijlage-I.pdf' };
const WINDOW = ['het midden van het kozijn in de isolatielaag van de gevel ligt', 'the middle of the frame lies within the insulation layer of the facade'];
const THROUGH = ['de isolatie overal minstens 65% van de dikte houdt en alleen hout erdoorheen gaat', 'the insulation keeps at least 65% of its thickness and only wood passes through it'];
const EDGE = ['de galerij alleen op nokken aan de vloer vastzit, met minstens Rc 3,0 aan isolatie ertussen', 'the gallery only joins the floor at nibs, with at least Rc 3.0 of insulation between them'];
const ROOF_EDGE = ['de dakrand een onderbreking heeft van minstens Rc 2,5 en de isolatie daarop aansluit', 'the roof edge has a break of at least Rc 2.5 that joins the insulation'];
const FOOTING = (more = ['', '']) => [`er een systeemvloer ligt en de gevelisolatie hooguit 60 mm van de funderingsbalk begint, bij minstens Rc 4,7${more[0]}`, `there is a precast system floor and the facade insulation starts at most 60 mm from the foundation beam, with at least Rc 4.7${more[1]}`];
const junctions = () => [
  ['1', 'Fundering, niet-dragende gevel', 'Foundation, non-bearing facade', 0.27, 0.41, FOOTING()],
  ['3', 'Fundering, dragende gevel', 'Foundation, bearing facade', 0.6, 0.9, FOOTING([', de dragende wand van steen is en de vloeroplegging half is geïsoleerd', ', the bearing wall is of masonry and half of the floor bearing is insulated'])],
  ['4', 'Fundering, woningscheidende wand', 'Foundation, wall between dwellings', 0, 0],
  ['5', 'Onderdorpel van een kozijn', 'Window sill', 0.15, 0.25, WINDOW], ['6', 'Stijl van een kozijn', 'Window jamb', 0.09, 0.19, WINDOW], ['7', 'Bovendorpel van een kozijn', 'Window head', 0.1, 0.2, WINDOW],
  ['9', 'Uitwendige gevelhoek', 'Outer corner of the facade', 0.14, 0.24, THROUGH], ['10', 'Gevel met verdiepingsvloer', 'Facade with storey floor', 0.09, 0.19, THROUGH],
  ['58', 'Verdiepingsvloer met galerij, bij een gevel', 'Storey floor with gallery, at a facade', 0.7, 1.05, EDGE], ['59', 'Verdiepingsvloer met galerij, bij een kozijn', 'Storey floor with gallery, at a window', 0.7, 1.05, EDGE],
  ['68', 'Dakrand van een plat dak', 'Edge of a flat roof', 0.16, 0.26, ROOF_EDGE],
  ['geen', 'Aansluiting die niet in de tabel staat', 'Junction that is not in the table', 0.5, 0.5],
].map(([position, nl, en, met, otherwise, condition]) => ({ kind: 'junction', id: position, names: T(nl, en), psi: met, psiOtherwise: otherwise, ...(condition ? { descriptions: T(...condition) } : {}), ...ANNEX }));

const text = (id, attribute, rows, nameOf) => serialize({
  header: header(`urn:openaec:library:nl:material-values:${id}:${VERSION}`, VERSION, DATE),
  imports: [{ uri: 'urn:openaec:library:schema:0.1.0' }, { uri: VALUES_SCHEMA_ID }, { uri: MATERIALS_ID }],
  schemas: {},
  data: rows.map((row) => ({
    path: `${HOME}/${id}/${row.kind && id === 'windows' ? `${row.kind}-` : ''}${row.id}`,
    attributes: { 'openaec::label': nameOf(row), ...(row.material ? { 'openaec::links': [{ relation: 'material', target: `/library/nl/materials/${row.material}` }] } : {}), [attribute]: row },
  })),
});

const object = (values, optional = false) => ({ dataType: 'Object', objectRestrictions: { values }, ...(optional ? { optional: true } : {}) });
const list = (value, optional = false) => ({ dataType: 'Array', arrayRestrictions: { value }, ...(optional ? { optional: true } : {}) });
const [S, R, B] = ['String', 'Real', 'Boolean'].map((dataType) => (optional = false) => ({ dataType, ...(optional ? { optional: true } : {}) }));
const names = (optional) => list(object({ language: S(), text: S() }), optional);
const schema = () => `${JSON.stringify({
  header: header(VALUES_SCHEMA_ID, '0.1.0', DATE),
  imports: [],
  schemas: {
    'openaec::material::quantity': { value: object({ id: S(), unit: S() }) },
    'openaec::material::grade': { value: object({ id: S(), kind: S(), name: S(), names: names(), standard: S(), period: S(), years: S(true), values: list(object({ quantity: S(), value: R(), unit: S() })), source: S(), url: S(true), notes: names(true), check: B(true), material: S(true) }) },
    'openaec::material::physical': { value: object({ id: S(), names: names(), group: names(), maker: S(true), conductivity: R(true), conductivityWet: R(true), resistance: R(true), mu: R(true), sd: R(true), density: R(true), expansion: R(true), source: S() }) },
    'openaec::material::product': { value: object({ id: S(), maker: S(), name: S(), kinds: names(), material: S(), conductivity: R(true), range: list(R(), true), boards: list(object({ thickness: R(), resistance: R() })), density: R(true), reactionToFire: S(true), strength: R(true), market: S(true), url: S(), edition: S(true), read: S() }) },
    'openaec::window::value': { value: object({ kind: S(), id: S(), names: names(), descriptions: names(true), group: S(true), U: R(true), panes: R(true), psi: R(true), leak: object({ rate: R(), pressure: R() }, true), assumed: B(true), source: S() }) },
    'openaec::junction::default': { value: object({ kind: S(), id: S(), names: names(), descriptions: names(true), psi: R(), psiOtherwise: R(), source: S(), url: S() }) },
  },
  data: [],
}, null, 1)}\n`;

export function build() {
  const values = read('material-values.json');
  const strength = grades(values).map(({ note, ...g }) => ({ ...g, names: T(g.name, english(g.name)), values: valuesOf(g.values), ...noted(note) }));
  const products = values.products.map(({ boards, fire, fb, kind, ...p }) => ({ ...p, kinds: T(kind, english(kind)), conductivity: p.conductivity ?? undefined, boards: boards.map(([thickness, resistance]) => ({ thickness, resistance })), ...(fire ? { reactionToFire: fire } : {}), ...(fb ? { strength: fb } : {}) }));
  const quantities = Object.entries(QUANTITIES).map(([id, [unit, nl, en]]) => ({ path: `${HOME}/quantities/${slug(id)}`, attributes: { 'openaec::label': nl, 'openaec::library::names': T(nl, en), 'openaec::material::quantity': { id, unit } } }));
  return [
    { file: 'schemas/openaec-materials.ifcx', text: schema() },
    { file: 'nl/materials/quantities.ifcx', text: serialize({ header: header(`urn:openaec:library:nl:material-values:quantities:${VERSION}`, VERSION, DATE), imports: [{ uri: 'urn:openaec:library:schema:0.1.0' }, { uri: VALUES_SCHEMA_ID }], schemas: {}, data: quantities }) },
    { file: 'nl/materials/strength.ifcx', text: text('strength', 'openaec::material::grade', strength, (g) => g.name) },
    { file: 'nl/materials/physical.ifcx', text: text('physical', 'openaec::material::physical', physical(values), (m) => m.names[0].text) },
    { file: 'nl/materials/products.ifcx', text: text('products', 'openaec::material::product', products, (p) => `${p.maker} ${p.name}`) },
    { file: 'nl/materials/windows.ifcx', text: text('windows', 'openaec::window::value', windows(values), (w) => w.names[0].text) },
    { file: 'nl/materials/junctions.ifcx', text: text('junctions', 'openaec::junction::default', junctions(), (j) => j.names[0].text) },
  ];
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-materials.mjs')) {
  for (const { file, text: content } of build()) {
    const url = new URL(`library/${file}`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, content);
  }
  console.log('Material values written');
}
