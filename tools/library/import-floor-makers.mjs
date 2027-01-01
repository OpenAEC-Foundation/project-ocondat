// Makes the precast floors of VBI and of Van Nieuwpoort Prefab Beton, which used to be Betonson. The
// sections are those of the generic floors in this library, which match the areas both makers give;
// weights, areas, lengths and sizes come from their product sheets and pages.
//   node tools/library/import-floor-makers.mjs
import { SFB, T, node, size } from './climate.mjs';
import { READ } from './import-cranes.mjs';
import { cut, from3bm, sectionOf, source } from './import-floors.mjs';
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { on, pose } from './machines.mjs';
import { bar, sideways } from './shapes.mjs';

const [CONCRETE, BAR] = ['beton-prefab', 'betonstaal'];
const number = (name, symbol, unit, nl, en) => ({ name, symbol, kind: 'number', unit, role: 'fixed', minimum: 0, names: T(nl, en) });
const SIZES = [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Depth')];
const MASS = number('G', 'G', 'kg/m2', 'Gewicht per m²', 'Weight per m²');
const AREA = number('A', 'A', 'mm2', 'Betondoorsnede', 'Concrete area');
const LONGEST = size('lmax', 'l_max', 'Grootste lengte', 'Longest length');
const RC = number('Rc', 'R_c', '1', 'Warmteweerstand Rc in m²K/W', 'Thermal resistance Rc in m²K/W');
const EPS = size('i', 'i', 'Dikte isolatie', 'Insulation thickness');
const [GROOVE, DEEP] = [size('bs', 'b_s', 'Breedte leidingsleuf', 'Groove width'), size('ds', 'd_s', 'Diepte leidingsleuf', 'Groove depth')];

// --- Sections ------------------------------------------------------------------------------------
const generic = (id) => source.families.find((f) => f.id === id);
const drawn = (id, label) => { const f = generic(id); const v = f.variants.find((o) => o.label === label); if (!v) throw new Error(`No section ${label}`); return { b: v.w, h: v.h, shape: sectionOf(f, v) }; };
const hollow = (h) => { const f = generic('kanaalplaatvloer'); return drawn('kanaalplaatvloer', f.variants.find((v) => v.h === h && !/pasplaat/i.test(v.label)).label); };
const apartment = (h) => { const { values, shape } = from3bm('appartementenvloer').find((t) => t.values.h === h); return { ...values, shape: { regions: shape.regions } }; };
const spread = (loop, k) => [Math.min(...loop.map((p) => p[k])), Math.max(...loop.map((p) => p[k]))];
/** The apartment slab with a groove in its top; the cores in its way are left out. */
const grooved = (h, wide, deep) => {
  const { b, shape: { regions: [{ loops: [outline, ...cores] }] } } = apartment(h);
  const [low, high, top] = [150 - wide / 2, 150 + wide / 2, h / 2];
  const at = outline.findIndex(([, y], i) => y === top && outline[(i + 1) % outline.length][1] === top);
  const [from, to] = [outline[at][0], outline[(at + 1) % outline.length][0]];
  const steps = [[low, top], [low, top - deep], [high, top - deep], [high, top]];
  const loop = [...outline.slice(0, at + 1), ...(from < to ? steps : steps.reverse()), ...outline.slice(at + 1)];
  const left = cores.filter((l) => { const [a, z] = spread(l, 0); return z < low - 15 || a > high + 15; });
  return { b, h, shape: { regions: cut([{ material: 'concrete', loops: [loop, ...left] }]) } };
};
/** An insulated slab with its insulation as deep as asked: 132, 152 or 212. */
const insulated = (h, i, light) => drawn('isolatieplaatvloer', `${{ 132: 'H', 152: 'Q', 212: 'T' }[i]}${light ? 'L' : ''}${h === 320 ? 'VU320' : h} Standaard`);

// --- Families --------------------------------------------------------------------------------------
const ON_PLACE = NLSFB('Hangt af van de plaats van de vloer in het gebouw.');
const WEB = { vbi: 'https://vbi.nl/wp-content/uploads/2024/03/', vnp: 'https://van-nieuwpoort.com/prefab-beton/product/' };
const DRAWING = { name: `Open PDF Studio (uitgave ${source.commit}), js/symbols/data/vbi-vloeren.js`, url: source.url, consulted: source.consulted, use: 'De doorsneden' };
const OWN = { name: '3BM-bibliotheek', consulted: '2026-12-19', use: 'De doorsneden' };
const sheet = (file, title) => ({ name: `VBI, productblad ${title}`, url: `${WEB.vbi}${file}.pdf`, consulted: READ, use: 'Gewicht, betondoorsnede, lengte en maten' });
const page = (path, title) => ({ name: `Van Nieuwpoort Prefab Beton, ${title}`, url: `${WEB.vnp}${path}/`, consulted: READ, use: 'Gewicht, betondoorsnede, lengte en maten' });
const FIXED = 'Elke maat heeft een vaste vorm. Het gewicht is met voegvulling; de betondoorsnede is de opgave van de fabrikant en wijkt tot 0,5% af van de tekening.';
const make = (maker, id, name, text, parameters, types, sources, note, more = {}) => ({
  id: `${maker.id}-${id}`, name: name.map((n) => `${maker.name} ${n}`), text, folder: '23-vloeren', category: 'floors', material: CONCRETE, lod: 350, classification: [IFC('IfcSlab'), ON_PLACE],
  parameters, nodes: [node('doorsnede', 'typeShape', {})], types, preview: types[0].id, sources, note, ...more,
});
const VBI = { id: 'vbi', name: 'VBI', manufacturer: 'VBI', words: ['VBI', 'Consolis'] };
const VNP = { id: 'van-nieuwpoort', name: 'Van Nieuwpoort', manufacturer: 'Van Nieuwpoort', words: ['Van Nieuwpoort', 'Betonson'] };
const slug = (text) => text.toLowerCase().replaceAll(',', '-').replaceAll(/[^a-z0-9]+/g, '-');
const one = (maker, nl, en, article, { b, h, shape }, values, words) => ({ ...type(`${maker.name} ${nl}`, `${maker.name} ${en}`, { b, h, ...values }, [article, ...words, ...maker.words], slug(article)), ...(shape ? { shape } : {}), product: { manufacturer: maker.manufacturer, article } });

const HOLLOW = [[150, 268, 126076, 8100], [200, 308, 143823, 10000], [260, 383, 177829, 12600], [320, 429, 198483, 14700], [400, 490, 225911, 18000]];
const PIPES = [[200, 386, 182527, 7600, 100], [260, 511, 238789, 9000, 120]];
const INSTALLATION = [[200, 385, 182552, 7600, 100], [260, 511, 238967, 9000, 120], [320, 711, 337840, 12000, 135]];
const INSULATED = [[200, 10000, 308, [132, 152, 212]], [260, 12600, 383, [132, 152, 212]], [320, 14700, 432, [132, 152]]];
/** The makers give two resistances for 152 mm without saying what makes the difference. */
const RESISTANCE = { 132: [3.7], 152: [4.2, 5], 212: [6.5] };
const comma = (v) => v.toFixed(1).replace('.', ',');
const hollowTypes = (maker, code) => HOLLOW.map(([h, G, A, lmax]) => one(maker, `kanaalplaat ${h}`, `hollow core slab ${h}`, `${code} ${h}`, hollow(h), { G, A, lmax }, [`kanaalplaatvloer ${h}`, `KPV ${h}`]));
const grooves = (maker, code, words, list) => list.flatMap(([h, G, A, lmax, ds]) => [140, 240, 340, 440].map((bs) => one(maker, `${words[0]} ${h}, sleuf ${bs} x ${ds}`, `${words[1]} ${h}, groove ${bs} x ${ds}`, `${code} ${h} sleuf ${bs}`, grooved(h, bs, ds), { G, A, lmax, bs, ds }, [`leidingvloer ${h}`, `installatievloer ${h}`, 'leidingsleuf'])));
const warm = (maker, code, words, list) => list.flatMap(([h, lmax, G, layers, light]) => layers.flatMap((i) => RESISTANCE[i].map((Rc) => one(maker, `${words[0]} ${h}${light ? ' licht' : ''}, Rc ${comma(Rc)}`, `${words[1]} ${h}${light ? ' light' : ''}, Rc ${Rc.toFixed(1)}`, `${code} ${h}${light ? ' licht' : ''} Rc ${comma(Rc)}`, insulated(h, i, light), { G, lmax, i, Rc }, [`isolatieplaatvloer ${h}`, `geïsoleerde kanaalplaat ${h}`, `EPS ${i}`]))));
const INSULATION_NOTE = 'De hoogte is met de isolatie, de naam noemt de hoogte van de betonplaat. De oplegging en de randen zonder isolatie zijn niet getekend. Bij 152 mm isolatie noemt de fabrikant twee warmteweerstanden; het verschil staat niet in de bron.';
const PIPE_NOTE = `${FIXED} De betondoorsnede geldt voor de plaat zonder sleuf. De plaats van de sleuf en de kanalen die daar vervallen zijn aangenomen; de leverancier bepaalt ze. Zonder leidingen en vulbeton getekend.`;

const vbi = [
  make(VBI, 'kanaalplaatvloer', ['kanaalplaatvloer', 'hollow core floor'], ['Voorgespannen kanaalplaat van 1200 mm breed, voor verdiepingen en daken.', 'Prestressed hollow core slab, 1200 mm wide, for upper floors and roofs.'], [...SIZES, MASS, AREA, LONGEST], hollowTypes(VBI, 'Kanaalplaatvloer'),
    [DRAWING, sheet('PDB06-014-Kanaalplaatvloer_150', 'Kanaalplaatvloer 150'), sheet('PDB07-014-Kanaalplaatvloer_200', 'Kanaalplaatvloer 200'), sheet('PDB08-013-Kanaalplaatvloer_260', 'Kanaalplaatvloer 260'), sheet('PDB05-016-Kanaalplaatvloer_320', 'Kanaalplaatvloer 320'), sheet('PDB01-018-Kanaalplaatvloer_400', 'Kanaalplaatvloer 400')], `${FIXED} Pasplaten zijn niet opgenomen. Sterkteklasse C40/50 bij 150 en C45/55 bij de andere hoogten.`, { preview: 'kanaalplaatvloer-200' }),
  make(VBI, 'isolatieplaatvloer', ['isolatieplaatvloer', 'insulated hollow core floor'], ['Kanaalplaat met isolatie eronder, voor de begane grond boven een kruipruimte.', 'Hollow core slab with insulation below, for the ground floor over a crawl space.'], [...SIZES, MASS, LONGEST, EPS, RC],
    warm(VBI, 'Isolatieplaatvloer', ['isolatieplaat', 'insulated slab'], [[200, 9500, 310, [132, 152, 212]], [200, 9500, 285, [132, 152, 212], true], [260, 12600, 383, [132, 152, 212]], [320, 14700, 432, [132, 152]]]),
    [DRAWING, sheet('PDB02-020-Isolatieplaatvloer_200', 'Isolatieplaatvloer 200'), sheet('PDB03-020-Isolatieplaatvloer_260', 'Isolatieplaatvloer 260'), sheet('PDB04-019-Isolatieplaatvloer_320', 'Isolatieplaatvloer 320')], `Elke maat heeft een vaste vorm. ${INSULATION_NOTE}`),
  make(VBI, 'leidingvloer', ['leidingvloer', 'floor with pipe grooves'], ['Kanaalplaat met een sleuf in de bovenzijde voor leidingen, voor grondgebonden woningen.', 'Hollow core slab with a groove in its top for pipes, for houses.'], [...SIZES, MASS, AREA, LONGEST, GROOVE, DEEP], grooves(VBI, 'Leidingvloer', ['leidingvloer', 'floor with pipe groove'], PIPES),
    [OWN, sheet('PDB09-014-Leidingvloer_200_Groen', 'Leidingvloer 200 Groen'), sheet('PDB11-016-Leidingvloer_260_Groen', 'Leidingvloer 260 Groen')], PIPE_NOTE, { preview: 'leidingvloer-200-sleuf-240' }),
  make(VBI, 'appartementenvloer', ['appartementenvloer', 'apartment floor'], ['Zware kanaalplaat met kleine, hoog liggende kanalen, voor appartementen.', 'Heavy hollow core slab with small cores placed high, for apartments.'], [...SIZES, MASS, AREA, LONGEST], INSTALLATION.map(([h, , , lmax], k) => one(VBI, `appartementenvloer ${h}`, `apartment floor ${h}`, `Appartementenvloer ${h}`, apartment(h), { G: [386, 511, 712][k], A: [182527, 238789, 337621][k], lmax }, [`appartementenvloer ${h}`])),
    [OWN, sheet('PDB10-014-Appartementenvloer_200_Groen', 'Appartementenvloer 200 Groen'), sheet('PDB12-015-Appartementenvloer_260_Groen', 'Appartementenvloer 260 Groen'), sheet('PDB13-014-Appartementenvloer_320_Groen', 'Appartementenvloer 320 Groen')], `${FIXED} Ook leverbaar met een leidingsleuf in de bovenzijde.`),
  make(VBI, 'ps-isolatievloer', ['PS-isolatievloer', 'PS insulated beam floor'], ['Betonnen liggers met vulelementen van EPS ertussen, waarop een druklaag wordt gestort.', 'Concrete beams with EPS blocks between them, on which a topping is cast.'], [...SIZES, LONGEST, RC, size('bw', 'a', 'Hart-op-hart liggers', 'Beam spacing')],
    from3bm('combinatievloer').map((t) => { const [, bw, rc] = t.id.match(/cv-(\d+)-rc(\d+)/); const Rc = rc / 10; return one(VBI, `PS-isolatievloer ${bw}, Rc ${comma(Rc)}`, `PS insulated floor ${bw}, Rc ${Rc.toFixed(1)}`, `PS-isolatievloer ${bw} Rc ${comma(Rc)}`, { ...t.values, shape: t.shape }, { lmax: 6880, Rc, bw: Number(bw) }, ['combinatievloer', 'ligger en broodje', 'EPS-vulelement']); }),
    [OWN, { ...sheet('PDB18-010-PS-isolatievloer_200_210', 'PS-isolatievloer 200 / 210'), use: 'De opbouw, de liggerhoogte, de lengten en de warmteweerstanden' }], 'Twee liggers met één vulelement, zonder de druklaag van 40 of 50 mm. Met druklaag is de vloer 200 of 210 mm dik en weegt hij 171 of 194 kg/m². De liggers zijn 170 mm hoog en 380 tot 6880 mm lang. De tekening is die van de algemene combinatievloer; welke vorm bij welke warmteweerstand hoort, is aangenomen. De werkende breedte is volgens de fabrikant 515 of 635 mm.'),
];

// --- Planks: a thin slab with lattice girders, that carries the concrete cast on it ----------------------
const ROUGH = 'round((L - 200) / 200 - 0.5)';
const girder = [
  pose('ligger', { dy: '-600 * (n - 1) / 2', countY: 'n', stepY: 600 }),
  on('ligger', bar('bovenstaaf', [[0, 'h + 70'], ['L', 'h + 70']], 10, BAR), bar('onderstaaf-links', [[0, 28], ['L', 28]], 6, BAR, { dy: -40 }), bar('onderstaaf-rechts', [[0, 28], ['L', 28]], 6, BAR, { dy: 40 })),
  pose('slag', { dx: 100, countX: ROUGH, stepX: 200 }, 'ligger'),
  on('slag', bar('diagonaal-links', [[0, 28], [100, 'h + 62'], [200, 28]], 6, BAR, { dy: -28 }), bar('diagonaal-rechts', [[0, 28], [100, 'h + 62'], [200, 28]], 6, BAR, { dy: 28 })),
];
const plank = [sideways('plaat', [[['10 - b / 2', 0], ['b / 2 - 10', 0], ['b / 2', 10], ['b / 2 - 15', 'h'], ['15 - b / 2', 'h'], ['-b / 2', 10]]], 0, 'L', CONCRETE), ...girder].flat(9);
const planks = (id, name, text, code, wide, count, rows, lmax, sources, more) => ({
  ...make(VNP, id, name, text, [...SIZES, MASS, size('bw', 'b_w', 'Werkende breedte', 'Module width'), size('L', 'L', 'Lengte', 'Length', { role: 'instance', default: { number: 3000 }, minimum: 600, maximum: lmax }), { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', minimum: 1, names: T('Aantal tralieliggers', 'Number of lattice girders') }],
    rows.map(([h, b, G]) => one(VNP, `${name[0]} ${h}`, `${name[1]} ${h}`, `${code} ${h}`, { b, h }, { G, bw: wide, n: count }, [`${name[0]} ${h}`, 'breedplaat', 'schilvloer'])), sources, `${more} De tralieliggers en hun afstand van 600 mm zijn een voorbeeld; het wapeningsnet in de plaat en het beton dat erop komt zijn niet getekend. De constructeur bepaalt de totale vloerdikte.`), nodes: plank, material: CONCRETE,
});
const vnp = [
  planks('breedplaatvloer', ['breedplaat', 'plank floor'], ['Prefab betonschil met tralieliggers van 3 meter breed; de rest van de vloer wordt op de bouw gestort.', 'Precast concrete plank with lattice girders, 3 metres wide; the rest of the floor is cast on site.'], 'BPV', 3000, 5, [[50, 2997, 125], [60, 2998, 150], [65, 2999, 163], [70, 2999, 175], [80, 2999, 200]], 12000,
    [page('breedplaatvloer/bpv-50-mm', 'BPV 50'), page('breedplaatvloer/bpv-60-mm', 'BPV 60'), page('breedplaatvloer/bpv-65-mm', 'BPV 65'), page('breedplaatvloer/bpv-70-mm', 'BPV 70'), page('breedplaatvloer/bpv-80-mm', 'BPV 80')], 'Beton vanaf C30/37. Pasplaten zijn er vanaf 550 mm. De grootste lengte van 12 meter is aangenomen.'),
  planks('polyplaatvloer', ['polyplaat', 'polyplate floor'], ['Voorgespannen betonschil met tralieliggers van 2,4 meter breed, voor grotere overspanningen.', 'Prestressed concrete plank with lattice girders, 2.4 metres wide, for longer spans.'], 'PPV', 2400, 4, [[60, 2398, 150], [65, 2398, 163], [70, 2398, 175], [80, 2398, 200]], 13500,
    [page('polyplaatvloer1/ppv-60-mm', 'PPV 60'), page('polyplaatvloer1/ppv-65-mm', 'PPV 65'), page('polyplaatvloer1/ppv-70-mm', 'PPV 70'), page('polyplaatvloer1/ppv-80-mm', 'PPV 80')], 'Tot 13,5 meter lang.'),
  make(VNP, 'kanaalplaatvloer', ['kanaalplaatvloer', 'hollow core floor'], ['Voorgespannen kanaalplaat van 1200 mm breed, voor verdiepingen en daken.', 'Prestressed hollow core slab, 1200 mm wide, for upper floors and roofs.'], [...SIZES, MASS, AREA, LONGEST], hollowTypes(VNP, 'HVP'), [page('kanaalplaatvloer/hvp-150', 'HVP 150 tot en met 400'), DRAWING], `${FIXED} De doorsnede is die van de algemene kanaalplaat in deze bibliotheek. Pasplaten zijn niet opgenomen.`, { preview: 'hvp-200' }),
  make(VNP, 'installatievloer', ['installatievloer', 'services floor'], ['Zware kanaalplaat met een sleuf in de bovenzijde voor leidingen.', 'Heavy hollow core slab with a groove in its top for pipes.'], [...SIZES, MASS, AREA, LONGEST, GROOVE, DEEP], grooves(VNP, 'Installatievloer', ['installatievloer', 'services floor'], INSTALLATION), [200, 260, 320].map((h) => page(`breedplaatvloer/installatievloer-${h}`, `installatievloer ${h}`)).concat(OWN), `${PIPE_NOTE} De doorsnede is die van de algemene appartementenvloer in deze bibliotheek.`, { preview: 'installatievloer-200-sleuf-240' }),
  make(VNP, 'geisoleerde-kanaalplaatvloer', ['geïsoleerde kanaalplaatvloer', 'insulated hollow core floor'], ['Kanaalplaat met isolatie eronder, voor de begane grond boven een kruipruimte.', 'Hollow core slab with insulation below, for the ground floor over a crawl space.'], [...SIZES, MASS, LONGEST, EPS, RC], warm(VNP, 'IVP', ['geïsoleerde kanaalplaat', 'insulated slab'], INSULATED), [200, 260, 320].map((h) => page(`geisoleerde-kanaalplaatvloer/ivp-${h}`, `IVP ${h}`)).concat(DRAWING), `Elke maat heeft een vaste vorm, die van de algemene isolatieplaatvloer in deze bibliotheek. ${INSULATION_NOTE} De fabrikant noemt 133 en 213 mm isolatie; getekend is 132 en 212.`),
  make(VNP, 'ribcassettevloer', ['ribcassettevloer', 'rib cassette floor'], ['Betonnen plaat op twee ribben met isolatie eronder, voor de begane grond.', 'Concrete slab on two ribs with insulation below, for the ground floor.'], [...SIZES, MASS, AREA, LONGEST, RC], [3.7, 4, 5].map((Rc) => one(VNP, `ribcassette 350, Rc ${comma(Rc)}`, `rib cassette 350, Rc ${Rc.toFixed(1)}`, `CVP 350 Rc ${comma(Rc)}`, cassette(), { G: 226, A: 103891, lmax: 6000, Rc }, ['ribbenvloer', 'cassettevloer'])), [page('ribcassettevloer/cvp-350', 'CVP 350')], 'Hoogte 350, breedte 1196 en een plaat van 50 mm volgens de fabrikant. De vorm van de ribben is zo gekozen dat de betondoorsnede klopt met de opgave; de isolatie is een voorbeeld en is bij elke warmteweerstand gelijk getekend. Ook leverbaar 900 mm breed. Beton C35/45, isolatie EPS 60.', { classification: [IFC('IfcSlab'), SFB('23.2')] }),
];
/** A slab of 50 on two ribs of 200 deep whose width follows from the concrete area, on insulation. */
function cassette() {
  const [b, h, A, plate, rib] = [1196, 350, 103891, 50, 200];
  const wide = (A - b * plate) / 2 / rib;
  const [x, top, deck, foot] = [b / 2, h / 2, h / 2 - plate, h / 2 - plate - rib];
  const [inTop, inFoot] = [x - wide - 25, x - wide + 25].map((v) => Math.round(v * 100) / 100);
  const concrete = [[-x, foot], [-inFoot, foot], [-inTop, deck], [inTop, deck], [inFoot, foot], [x, foot], [x, top], [-x, top]];
  const foam = [[-x, -top], [-inFoot + 10, -top], [-inTop + 40, deck - 100], [inTop - 40, deck - 100], [inFoot - 10, -top], [x, -top], [x, foot], [inFoot, foot], [inTop, deck], [-inTop, deck], [-inFoot, foot], [-x, foot]];
  return { b, h, shape: { regions: cut([{ material: 'concrete', loops: [concrete] }, { material: 'insulation', loops: [foam] }]) } };
}

export const FAMILIES = [...vbi, ...vnp];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-floor-makers.mjs')) writeFamilies(FAMILIES);
