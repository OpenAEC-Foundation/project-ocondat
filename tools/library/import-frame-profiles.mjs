// Makes the profile series for frames, from sources/open-frame-studio/profiles.json.
//   node tools/library/import-frame-profiles.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { updateCollection } from './src/collection.mjs';
import { documentOf } from './import-frames.mjs';

const root = new URL('../../', import.meta.url);
const VERSION = '1.0.0';
const DATE = '2026-12-22';
const T = (nl, en) => [{ language: 'nl', text: nl }, { language: 'en', text: en }];
const { profiles } = JSON.parse(readFileSync(new URL('./sources/open-frame-studio/profiles.json', import.meta.url), 'utf8'));
const size = (name, nl, en) => ({ name, symbol: name, kind: 'length', unit: 'mm', role: 'fixed', minimum: 0.1, names: T(nl, en) });

const MATERIALS = { aluminum: 'metaal-aluminium', pvc: 'pvc', insulator: 'plastic', reinforcement: 'staal' };
// The kind of timber decides the hatch; a frame without a named kind is hardwood, as most are.
const WOOD = { meranti: 'hout-meranti', naaldhout: 'hout-vuren', accoya: 'hout-naald', latten: 'hout-vuren' };
const SCHEME = 'Bij de schematische maten hoort de bouwdiepte bij het systeem; wanden, kamers en sponning zijn aangenomen.';
const DRAWN = 'De andere doorsneden zijn vereenvoudigd overgenomen van een tekening van de fabrikant, zonder rubbers en beslag.';
const TIMBER = 'Vereenvoudigde doorsnede met een sponning voor het glas; afrondingen, groeven en waterholen staan er meestal niet in.';

/** One family per manufacturer or kind; `take` picks its profiles. */
const from = (...files) => (p) => files.includes(p.file);
const maker = (id, name, files, note, extra = {}) => ({ id, name: [`Kozijnprofiel ${name}`, `Frame profile ${name}`], maker: name.replace(/ (AWS|LivIng)$/, ''), take: from(...files), note, ...extra });
const FAMILIES = [
  maker('reynaers-systemen', 'Reynaers', ['aluminum/reynaers', 'aluminum/reynaers-divider', 'aluminum/reynaers-sash'], `${SCHEME} ${DRAWN}`, { text: ['Aluminium systemen MasterLine 8, SlimLine 38, CS 77, CS 86 en CP 155.', 'Aluminium systems MasterLine 8, SlimLine 38, CS 77, CS 86 and CP 155.'], preview: 'reynaers-cs77-standard' }),
  maker('schuco-aws', 'Schüco AWS', ['aluminum/schuco'], SCHEME, { text: ['Aluminium raamsystemen AWS 70, 75 en 90.', 'Aluminium window systems AWS 70, 75 and 90.'] }),
  maker('schuco-living', 'Schüco LivIng', ['pvc/schuco-living'], SCHEME, { text: ['Kunststof raamsysteem van 82 mm diep.', 'Plastic window system 82 mm deep.'] }),
  maker('veka', 'VEKA', ['pvc/veka', 'pvc/veka-divider'], `${SCHEME} ${DRAWN}`, { text: ['Kunststof kozijnen en ramen Softline 70 en 82.', 'Plastic frames and windows Softline 70 and 82.'], preview: 'veka-softline82' }),
  maker('gealan', 'Gealan', ['pvc/gealan'], SCHEME, { text: ['Kunststof systemen S 8000 en S 9000.', 'Plastic systems S 8000 and S 9000.'] }),
  maker('kommerling', 'Kömmerling', ['pvc/kommerling'], SCHEME, { text: ['Kunststof systemen 76 en 88.', 'Plastic systems 76 and 88.'] }),
  maker('aluplast', 'Aluplast', ['pvc/aluplast'], SCHEME, { text: ['Kunststof systemen IDEAL 4000, 7000 en 8000.', 'Plastic systems IDEAL 4000, 7000 and 8000.'] }),
  maker('deceuninck', 'Deceuninck', ['pvc/deceuninck'], SCHEME, { text: ['Kunststof systemen Elegant 76 en Eforte 84.', 'Plastic systems Elegant 76 and Eforte 84.'] }),
  maker('berkvens', 'Berkvens', [], 'De doorsneden zijn overgenomen van de tekening van de fabrikant.', { take: (p) => p.manufacturer === 'Berkvens', text: ['Houten binnenkozijn Berdu RZ 200, voor stompe deuren.', 'Timber internal frame Berdu RZ 200, for square-edged doors.'] }),
  maker('provix', 'Provix', [], 'De doorsneden zijn overgenomen van de tekening van de fabrikant.', { take: (p) => p.manufacturer === 'Provix', text: ['Houten buitenkozijn: bovendorpel, glasstijl en deurstijl.', 'Timber external frame: head, glazing jamb and door jamb.'] }),
  { id: 'aluminium-generiek', name: ['Kozijnprofiel aluminium, generiek', 'Aluminium frame profile, generic'], text: ['Aluminium profiel van 50 x 70 mm, met of zonder thermische onderbreking.', 'Aluminium profile of 50 x 70 mm, with or without a thermal break.'], take: from('aluminum/generic'), preview: 'alu-generic-50x70-thermisch', note: 'Generiek. De hele doorsnede is een aanname, zonder leverancier.' },
  { id: 'kunststof-generiek', name: ['Kozijnprofiel kunststof, generiek', 'Plastic frame profile, generic'], text: ['Kunststof profiel met kamers en een stalen versterking.', 'Plastic profile with chambers and steel reinforcement.'], take: from('pvc/generic'), note: 'Generiek. De hele doorsnede is een aanname, zonder leverancier.' },
  { id: 'hout-aluminium', name: ['Kozijnprofiel hout-aluminium', 'Timber-aluminium frame profile'], text: ['Houten profiel met een aluminium schaal aan de buitenkant.', 'Timber profile with an aluminium cap on the outside.'], take: from('wood-aluminum/hout-aluminium'), note: `${TIMBER} De schaal is 2 mm dik, met 4 mm lucht erachter.` },
  { id: 'kozijnhout', name: ['Kozijnprofiel hout', 'Timber frame profile'], text: ['Stijlen, dorpels en tussenstijlen in de gangbare houtmaten.', 'Jambs, heads, sills and mullions in the common timber sizes.'], take: from('wood/kvt-standaard', 'wood/meranti', 'wood/accoya', 'wood/hardhout-fsc', 'wood/naaldhout', 'wood/abc-profiel', 'wood/ontwerp'), skip: /glasroede/, preview: 'kvt-67x114', note: TIMBER },
  { id: 'raamhout', name: ['Raam- en deurhout', 'Window and door timber'], text: ['Houten profielen voor draaiende ramen en deuren.', 'Timber profiles for opening windows and doors.'], take: from('wood/raamhout'), preview: 'raamhout-69x90', note: TIMBER },
  { id: 'latten', name: ['Glaslatten, roeden en spouwlatten', 'Glazing beads, bars and cavity battens'], text: ['Rechthoekige latten rond het glas en in de spouw.', 'Rectangular strips round the glass and in the cavity.'], take: (p) => ['wood/glaslatten', 'wood/latten'].includes(p.file) || /glasroede/.test(p.id), note: 'Rechthoekige doorsnede, zonder afschuining.' },
];

const typeId = (p) => p.id.replace(/^(wood|ofs)-/, '').replace('67x150', '67x114-onderdorpel');
const typeName = (p) => p.name.replace(/(\d)\s?mm\b/g, '$1').replace(/^(KVT) Standaard/, '$1').replace(/Schuco/g, 'Schüco').replace(/Kommerling/g, 'Kömmerling').replaceAll('×', 'x').replace(/ · /g, ', ').replace(/ \(steellook\)|, schematisch$/, '');
const materialOf = (region, p) => (region.material === 'wood' ? WOOD[p.file.split('/')[1]] ?? 'hout-loof' : MATERIALS[region.material]);

function familyOf({ id, name, text, maker: by, take, skip, preview, note }) {
  const own = profiles.filter((p) => take(p) && !skip?.test(p.id));
  const drawn = own.filter((p) => !p.scheme);
  const systems = (p) => /^(aluminum|pvc)\//.test(p.file) && p.manufacturer;
  // Which pages the drawings came from; each address once, without its page number.
  const links = [...new Set(drawn.flatMap((p) => p.links).map((l) => l.replace(/#.*$/, '')))];
  const types = own.map((p) => ({
    id: typeId(p), name: typeName(p), status: p.open.length || (systems(p) && p.scheme) ? 'review' : 'active', values: { b: p.width, d: p.depth },
    ...(by ? { product: { manufacturer: by, article: p.article ?? p.series ?? typeName(p) } } : {}),
    shape: { regions: p.regions.map((r) => ({ material: materialOf(r, p), loops: r.loops })) },
  }));
  return {
    id: `profiel-${id}`, name, text, preview: typeId({ id: preview ?? own[0].id }), note, types,
    lod: drawn.length ? 300 : 200, material: types[0].shape.regions[0].material,
    classification: [{ system: 'IFC 4.3', code: 'IfcMember', uri: 'https://identifier.buildingsmart.org/uri/buildingsmart/ifc/4.3/class/IfcMember' }, { system: 'NL-SfB 2005', reason: 'Hangt af van het kozijn of de gevel waarin het profiel zit.' }],
    parameters: [size('b', 'Breedte', 'Width'), size('d', 'Diepte', 'Depth')], formulas: [], constraints: [],
    nodes: [{ id: 'section', type: 'typeShape@1', inputs: [] }],
    sources: [
      { name: 'Open Frame Studio, profielbibliotheek', url: 'https://github.com/OpenAEC-Foundation/open-frame-studio/tree/main/profiles', consulted: DATE, use: 'De maten en de doorsneden' },
      ...links.map((url) => ({ name: url.includes('/provix-') ? 'Provix, detaillering buitendeur' : new URL(url).hostname.replace(/^www\./, ''), url, consulted: DATE, use: 'De tekening achter de doorsnede, volgens Open Frame Studio' })),
    ],
  };
}

export const build = () => FAMILIES.map((f) => documentOf(familyOf(f)));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-frame-profiles.mjs')) {
  const made = build();
  for (const { path, document } of made) {
    const url = new URL(`library/${path.replace('/library/', '')}/family.ifcx`, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, document);
  }
  updateCollection(new URL('library/nl/library.ifcx', root), { owned: (path) => made.some((f) => f.path === path), families: made.map((f) => ({ family: f.path, version: VERSION })), edition: '2026.52', date: DATE });
  console.log(`${made.length} families, ${made.reduce((n, { document }) => n + JSON.parse(document).data.length - 1, 0)} sizes`);
}
