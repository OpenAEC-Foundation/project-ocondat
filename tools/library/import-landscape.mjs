// Makes the landscape library: trees by species, hedges, shrubs, grasses, perennials and
// planted areas. The heights and widths of the trees come from the species pages of a
// tree nursery, the shapes are our own.
//   node tools/library/import-landscape.mjs
import { IFC, NLSFB, type, writeFamilies } from './import-library-parts.mjs';
import { T, box, free, node, on, pose, size, whole, wide } from './climate.mjs';
import { nlcs } from './src/coding.mjs';
import { bar, post, sideways, upright } from './shapes.mjs';

export const READ = '2026-12-26';
const SITE = 'De NL-SfB geldt voor gebouwen; dit object staat op het terrein.';
const WOOD = 'hout';
const GREEN = 'beplanting';
const SOIL = 'grondstof-grond';
const H = size('h', 'h', 'Hoogte', 'Height');
const LEAVES = { name: 'blad', symbol: 'blad', kind: 'boolean', unit: '1', role: 'instance', default: { boolean: true }, names: T('Met blad', 'With leaves') };
const SHAPE = whole('nr', 'nr', 'Variant', 'Variant', 1, 1, 99);
const plant = (id, name, text, code, options) => ({
  id, name, text, folder: 'landschap', category: 'landscape', lod: 300, material: GREEN, classification: [IFC(options.ifc ?? 'IfcGeographicElement'), NLSFB(SITE), nlcs(code)], preview: options.types[0].id,
  sources: [{ name: 'OpenAEC Foundation', consulted: READ, use: 'De vorm en de maten' }], ...options, nodes: options.nodes.flat(9),
});
const ASSUMED = 'De maten zijn gangbare maten en dus aangenomen; een plant groeit niet op maat.';
const flagged = (n) => ({ ...n, inputs: [...n.inputs, { name: 'leaves', expression: 'blad' }] });
const tree = (values, texts, flags = {}) => { const n = (flags.always ? (x) => x : flagged)(node('boom', 'tree', { h: 'h', d: 'dk', trunk: 'ds', clear: 'hs', seed: 'nr', ...values }, { material: WOOD, foliage: GREEN, ...texts })); return { ...n, inputs: [...n.inputs, ...Object.keys(flags).filter((name) => name !== 'always').map((name) => ({ name, expression: 'true' }))] }; };

const BARK = { grey: [0.42, 0.38, 0.33, 0.05], brown: [0.34, 0.25, 0.18, 0.05], white: [0.86, 0.85, 0.81, 0.1], red: [0.55, 0.33, 0.2, 0.05], olive: [0.5, 0.5, 0.38, 0.05], dark: [0.23, 0.19, 0.16, 0.05] };
const LEAF = { green: [0.33, 0.5, 0.17, 0.05], fresh: [0.45, 0.6, 0.2, 0.05], dark: [0.19, 0.36, 0.15, 0.05], grey: [0.5, 0.58, 0.42, 0.05], bronze: [0.36, 0.16, 0.14, 0.05], yellow: [0.68, 0.68, 0.2, 0.05], blue: [0.27, 0.42, 0.3, 0.05], pink: [0.87, 0.56, 0.66, 0.05], white: [0.92, 0.92, 0.86, 0.05], larch: [0.48, 0.6, 0.28, 0.05] };

/** id, Dutch, English, Latin, page, mature height, mature width, shape of the crown, leaf, bark, more. */
export const SPECIES = [
  ['winterlinde', 'Winterlinde', 'Small-leaved lime', 'Tilia cordata', 'tilia-cordata', [20, 25], [10, 15], 'egg', 'green', 'grey'],
  ['koningslinde', 'Koningslinde', 'Pallida lime', 'Tilia europaea ’Pallida’', 'tilia-europaea-pallida', [20, 30], [10, 15], 'pyramid', 'fresh', 'grey'],
  ['zomereik', 'Zomereik', 'English oak', 'Quercus robur', 'quercus-robur', [25, 30], [25, 30], 'round', 'green', 'grey', { stout: 1.35 }],
  ['zuileik', 'Zuileik', 'Fastigiate oak', 'Quercus robur ’Fastigiata’', 'quercus-robur-fastigiata', [15, 20], [5, 6], 'column', 'green', 'grey'],
  ['amerikaanse-eik', 'Amerikaanse eik', 'Red oak', 'Quercus rubra', 'quercus-rubra', [20, 25], [20, 25], 'oval', 'fresh', 'grey'],
  ['beuk', 'Beuk', 'Beech', 'Fagus sylvatica', 'fagus-sylvatica', [30, 35], [25, 30], 'round', 'green', 'grey', { dense: true, stout: 1.2 }],
  ['bruine-beuk', 'Bruine beuk', 'Copper beech', 'Fagus sylvatica ’Atropunicea’', 'fagus-sylvatica-atropunicea', [25, 30], [20, 25], 'round', 'bronze', 'grey', { dense: true, stout: 1.2 }],
  ['noorse-esdoorn', 'Noorse esdoorn', 'Norway maple', 'Acer platanoides', 'acer-platanoides', [20, 30], [15, 20], 'egg', 'fresh', 'grey', { dense: true }],
  ['bolesdoorn', 'Bolesdoorn', 'Globe maple', 'Acer platanoides ’Globosum’', 'acer-platanoides-globosum', [5, 7], [5, 7], 'ball', 'fresh', 'grey', { dense: true, clear: 2200 }],
  ['gewone-esdoorn', 'Gewone esdoorn', 'Sycamore', 'Acer pseudoplatanus', 'acer-pseudoplatanus', [25, 30], [20, 25], 'oval', 'green', 'grey', { dense: true }],
  ['veldesdoorn', 'Veldesdoorn', 'Field maple', 'Acer campestre', 'acer-campestre', [12, 12], [7, 8], 'oval', 'green', 'brown', { dense: true }],
  ['rode-esdoorn', 'Rode esdoorn', 'Red maple', 'Acer rubrum', 'acer-rubrum', [15, 20], [10, 14], 'round', 'green', 'grey', { dense: true }],
  ['ruwe-berk', 'Ruwe berk', 'Silver birch', 'Betula pendula', 'betula-pendula', [15, 20], [8, 12], 'oval', 'fresh', 'white', { slim: true, density: 6 }],
  ['haagbeuk', 'Haagbeuk', 'Hornbeam', 'Carpinus betulus', 'carpinus-betulus', [15, 20], [12, 15], 'egg', 'green', 'grey', { dense: true }],
  ['zuilhaagbeuk', 'Zuilhaagbeuk', 'Fastigiate hornbeam', 'Carpinus betulus ’Fastigiata’', 'carpinus-betulus-fastigiata', [15, 18], [6, 12], 'egg', 'green', 'grey', { dense: true }],
  ['plataan', 'Plataan', 'London plane', 'Platanus hispanica', 'platanus-hispanica', [20, 30], [18, 25], 'round', 'fresh', 'olive', { stout: 1.2 }],
  ['paardenkastanje', 'Paardenkastanje', 'Horse chestnut', 'Aesculus hippocastanum', 'aesculus-hippocastanum', [20, 25], [16, 20], 'round', 'dark', 'brown', { dense: true }],
  ['iep', 'Iep', 'Elm', 'Ulmus ’New Horizon’', 'ulmus-new-horizon', [25, 25], [10, 15], 'pyramid', 'dark', 'grey', { dense: true }],
  ['gewone-es', 'Gewone es', 'Ash', 'Fraxinus excelsior', 'fraxinus-excelsior', [25, 30], [20, 25], 'oval', 'green', 'grey', { density: 6 }],
  ['zwarte-els', 'Zwarte els', 'Black alder', 'Alnus glutinosa', 'alnus-glutinosa', [10, 20], [6, 12], 'pyramid', 'dark', 'dark'],
  ['hartbladige-els', 'Hartbladige els', 'Italian alder', 'Alnus cordata', 'alnus-cordata', [10, 15], [4, 8], 'pyramid', 'dark', 'brown'],
  ['italiaanse-populier', 'Italiaanse populier', 'Lombardy poplar', 'Populus nigra ’Italica’', 'populus-nigra-italica', [15, 20], [3, 5], 'column', 'fresh', 'grey'],
  ['canadapopulier', 'Canadapopulier', 'Canadian poplar', 'Populus canadensis', 'populus-canadensis', [25, 30], [15, 20], 'oval', 'fresh', 'grey', { density: 6 }],
  ['schietwilg', 'Schietwilg', 'White willow', 'Salix alba', 'salix-alba', [20, 25], [14, 18], 'oval', 'grey', 'grey'],
  ['treurwilg', 'Treurwilg', 'Weeping willow', 'Salix sepulcralis ’Chrysocoma’', 'salix-sepulcralis-chrysocoma', [20, 20], [15, 20], 'weeping', 'yellow', 'brown', { droop: true, density: 4 }],
  ['zoete-kers', 'Zoete kers', 'Wild cherry', 'Prunus avium', 'prunus-avium', [15, 20], [10, 15], 'round', 'green', 'red'],
  ['sierkers', 'Sierkers', 'Ornamental cherry', 'Prunus serrulata ’Kanzan’', 'prunus-serrulata-kanzan', [8, 10], [8, 10], 'vase', 'pink', 'red'],
  ['sierappel', 'Sierappel', 'Crab apple', 'Malus ’Evereste’', 'malus-evereste', [5, 6], [4, 6], 'pyramid', 'white', 'brown'],
  ['sierpeer', 'Sierpeer', 'Ornamental pear', 'Pyrus calleryana ’Chanticleer’', 'pyrus-calleryana-chanticleer', [8, 12], [4, 6], 'egg', 'green', 'dark'],
  ['lijsterbes', 'Lijsterbes', 'Rowan', 'Sorbus aucuparia', 'sorbus-aucuparia', [10, 15], [6, 8], 'egg', 'green', 'grey', { density: 6 }],
  ['meidoorn', 'Meidoorn', 'Hawthorn', 'Crataegus monogyna', 'crataegus-monogyna', [6, 8], [4, 6], 'ball', 'dark', 'brown'],
  ['robinia', 'Robinia', 'Black locust', 'Robinia pseudoacacia', 'robinia-pseudoacacia', [20, 25], [15, 20], 'oval', 'fresh', 'brown', { density: 5 }],
  ['valse-christusdoorn', 'Valse christusdoorn', 'Honey locust', 'Gleditsia triacanthos ’Sunburst’', 'gleditsia-triacanthos-sunburst', [6, 10], [6, 8], 'pyramid', 'yellow', 'dark', { density: 5 }],
  ['amberboom', 'Amberboom', 'Sweet gum', 'Liquidambar styraciflua ’Worplesdon’', 'liquidambar-styraciflua-worplesdon', [12, 15], [8, 12], 'pyramid', 'green', 'grey'],
  ['ginkgo', 'Japanse notenboom', 'Ginkgo', 'Ginkgo biloba', 'ginkgo-biloba', [15, 25], [9, 12], 'pyramid', 'fresh', 'grey', { density: 5 }],
  ['boltrompetboom', 'Boltrompetboom', 'Globe catalpa', 'Catalpa bignonioides ’Nana’', 'catalpa-bignonioides-nana', [4, 6], [5, 7], 'ball', 'fresh', 'grey', { dense: true, clear: 2200 }],
  ['magnolia', 'Magnolia', 'Magnolia', 'Magnolia kobus', 'magnolia-kobus', [8, 12], [6, 8], 'pyramid', 'white', 'grey'],
  ['krentenboom', 'Krentenboompje', 'Juneberry', 'Amelanchier lamarckii', 'amelanchier-lamarckii', [6, 9], [6, 9], 'vase', 'green', 'grey', { stems: 5, clear: 300 }],
  ['walnoot', 'Walnoot', 'Walnut', 'Juglans regia', 'juglans-regia', [15, 30], [15, 30], 'round', 'green', 'grey'],
  ['grove-den', 'Grove den', 'Scots pine', 'Pinus sylvestris', 'pinus-sylvestris', [10, 30], [10, 15], 'umbrella', 'blue', 'red', { dense: true, bare: 0.5 }],
  ['fijnspar', 'Fijnspar', 'Norway spruce', 'Picea abies', 'picea-abies', [25, 35], [8, 10], 'cone', 'dark', 'brown', { whorled: true, bare: 0.03 }],
  ['taxus', 'Taxus', 'Yew', 'Taxus baccata', 'taxus-baccata', [10, 15], [8, 12], 'egg', 'dark', 'red', { dense: true, bare: 0.05 }],
  ['watercipres', 'Watercipres', 'Dawn redwood', 'Metasequoia glyptostroboides', 'metasequoia-glyptostroboides', [25, 35], [7, 10], 'cone', 'larch', 'red', { whorled: true, bare: 0.08 }],
  ['lariks', 'Lariks', 'Larch', 'Larix decidua', 'larix-decidua', [25, 35], [12, 15], 'cone', 'larch', 'brown', { whorled: true, bare: 0.1 }],
];
const round = (v, to) => Math.round(v / to) * to;
const middle = ([a, b]) => 500 * (a + b);
const sized = (h, dk, more) => {
  const ds = round(h * 0.026 * (more.stout ?? 1) * (more.slim ? 0.75 : 1), 10);
  const hs = more.bare !== undefined ? round(h * more.bare, 50) : Math.min(more.clear ?? round(Math.max(1800, 0.2 * h), 100), round(0.55 * h, 50));
  return { h, dk, ds: Math.max(60, ds), hs };
};
const TREE = [H, size('dk', 'd_k', 'Kroondiameter', 'Crown diameter'), size('ds', 'd_s', 'Stamdiameter', 'Trunk diameter'), size('hs', 'h_s', 'Hoogte tot de kroon', 'Height up to the crown'), LEAVES, SHAPE];
const AGES = [['jong', 'young', 0.32], ['halfwas', 'half-grown', 0.62], ['volwassen', 'mature', 1]];
export const TREES = SPECIES.map(([id, nl, en, latin, page, high, broad, form, leaf, bark, more = {}]) => plant(`boom-${id}`, [`Boom, ${nl.toLowerCase()}`, `Tree, ${en.toLowerCase()}`], [`${nl} (${latin}), van jong tot volwassen, met of zonder blad.`, `${en} (${latin}), from young to mature, with or without leaves.`], 'GR-BOOM', {
  parameters: TREE,
  nodes: [tree({ ...(more.density ? { density: more.density } : {}), ...(more.stems ? { stems: more.stems } : {}) }, { form }, { ...(more.dense ? { dense: true } : {}), ...(more.whorled ? { whorled: true } : {}), ...(more.droop ? { droop: true } : {}) })],
  types: AGES.map(([a, e, k]) => { const h = round(k * middle(high), 500); return type(`${nl} ${h / 1000} m, ${a}`.replace('.', ','), `${en} ${h / 1000} m, ${e}`, sized(h, round(k * middle(broad), 100), more), [latin.replaceAll('’', ''), nl, a], `h${h}`); }), preview: `h${round(0.62 * middle(high), 500)}`,
  colours: { 'boom-hout': BARK[bark], 'boom-blad': LEAF[leaf] },
  note: `De hoogte en breedte van de volwassen boom zijn het midden van wat de kweker noemt (${high[0] === high[1] ? high[0] : high.join(' tot ')} m hoog, ${broad[0] === broad[1] ? broad[0] : broad.join(' tot ')} m breed). De maten van de jonge en halfwas boom, de stam en de hoogte tot de kroon zijn aangenomen. De takken zijn berekend; met Variant krijg je een andere boom van dezelfde maat.`,
  sources: [{ name: `Boomkwekerij Van den Berk, ${latin}`, url: `https://www.vdberk.nl/bomen/${page}/`, consulted: READ, use: 'De hoogte, de breedte en de kroonvorm van de volwassen boom' }],
}));

// Trees that a gardener shaped, and trees in a group.
const treeParameters = (extra) => [...TREE.slice(0, 4), ...extra, LEAVES, SHAPE];
const shaped = (nl, en, rows) => rows.map(([h, dk, ds, hs, more = {}]) => type(`${nl} ${h} x ${dk}`, `${en} ${h} x ${dk}`, { h, dk, ds, hs, ...more }, [`${h}x${dk}`], `${h}x${dk}`));
const wood = (bark, leaf, extra = {}) => ({ 'boom-hout': BARK[bark], 'boom-blad': LEAF[leaf], ...extra });
const CLEAR = 'De maten zijn gangbare handelsmaten en aangenomen.';
const SHAPED = [
  plant('leiboom', ['Leiboom', 'Espalier tree'], ['Boom met een platte kroon, geleid langs een rek van bamboe.', 'Tree with a flat crown, trained along a bamboo frame.'], 'GR-BOOM_LEI', {
    parameters: treeParameters([size('dd', 'd_d', 'Diepte kroon', 'Depth of the crown')]),
    nodes: [tree({ depth: 'dd', tips: 90, leaf: 130, density: 11 }, { form: 'block' }, { dense: true }), [0, 1, 2, 3].map((k) => bar(`rek-ligger-${k + 1}`, [['-dk / 2', `hs + ${k} * (h - hs - 100) / 3 + 50`], ['dk / 2', `hs + ${k} * (h - hs - 100) / 3 + 50`]], 18, 'hout-bamboe')), [-1, 1].map((q, i) => bar(`rek-stijl-${i + 1}`, [[`${q} * dk / 3`, 'hs - 100'], [`${q} * dk / 3`, 'h']], 18, 'hout-bamboe'))],
    types: shaped('Leiboom', 'Espalier tree', [[3000, 1500, 80, 1800, { dd: 400 }], [3500, 2000, 110, 1900, { dd: 400 }], [4500, 3000, 160, 2200, { dd: 500 }]]), colours: wood('grey', 'green', { 'rek-ligger': [0.72, 0.6, 0.38, 0.1], 'rek-stijl': [0.72, 0.6, 0.38, 0.1] }), note: CLEAR,
  }),
  plant('dakboom', ['Dakboom', 'Roof-trained tree'], ['Boom met een vlakke, vierkante kroon die als een dak schaduw geeft.', 'Tree with a flat square crown that gives shade like a roof.'], 'GR-BOOM_LEI', {
    parameters: treeParameters([size('dd', 'd_d', 'Diepte kroon', 'Depth of the crown')]), nodes: [tree({ depth: 'dd', tips: 110, leaf: 170, density: 10 }, { form: 'block' }, { dense: true })],
    types: shaped('Dakboom', 'Roof-trained tree', [[2900, 2000, 100, 2400, { dd: 2000 }], [3000, 3000, 140, 2450, { dd: 3000 }], [3200, 4000, 200, 2500, { dd: 4000 }]]), colours: wood('olive', 'fresh'), note: CLEAR,
  }),
  plant('blokboom', ['Blokboom', 'Block-clipped tree'], ['Boom met een kroon die als een blok is geschoren.', 'Tree with a crown clipped as a block.'], 'GR-BOOM', {
    parameters: treeParameters([size('dd', 'd_d', 'Diepte kroon', 'Depth of the crown')]), nodes: [tree({ depth: 'dd', tips: 150, density: 10, leaf: '0.1 * dk' }, { form: 'block' }, { dense: true })],
    types: shaped('Blokboom', 'Block-clipped tree', [[5000, 2000, 140, 2300, { dd: 2000 }], [7000, 3000, 220, 2500, { dd: 3000 }]]), colours: wood('grey', 'green'), note: CLEAR,
  }),
  plant('boom-meerstammig', ['Boom, meerstammig', 'Tree, multi-stemmed'], ['Boom met meer stammen vanaf de grond.', 'Tree with several stems from the ground.'], 'GR-BOOM_SOLITAIR', {
    parameters: treeParameters([whole('n', 'n', 'Aantal stammen', 'Number of stems', 4, 2, 7)]), nodes: [tree({ stems: 'n' }, { form: 'vase' })],
    types: shaped('Meerstammige boom', 'Multi-stemmed tree', [[4000, 3000, 120, 700], [6000, 4500, 180, 1000], [9000, 7000, 260, 1500]]), colours: wood('white', 'fresh'), note: CLEAR,
  }),
  plant('knotwilg', ['Knotwilg', 'Pollard willow'], ['Wilg die op vaste hoogte wordt geknot, met een dikke kop en rechte jonge takken.', 'Willow that is cut at a fixed height, with a thick head and straight young branches.'], 'GR-BOOM_KNOT', {
    parameters: TREE.filter((p) => p.name !== 'nr'),
    nodes: [post('stam', [[0, 0], [0, '0.62 * ds'], [200, '0.5 * ds'], ['0.6 * hs', '0.46 * ds'], ['hs - 0.5 * ds', '0.6 * ds'], ['hs - 0.15 * ds', '0.82 * ds'], ['hs + 0.1 * ds', '0.6 * ds'], ['hs + 0.15 * ds', 0]], WOOD),
      node('tak', 'tuft', { h: 'h - hs', d: 'dk', foot: '1.2 * ds', count: 46, blade: 14, bend: 0.12, z: 'hs - 0.1 * ds' }, { material: WOOD }), pose('bebladerd', { countX: 'if(blad, 1, 0)' }), ...on('bebladerd', node('blad-kop', 'foliage', { b: '0.95 * dk', l: '0.95 * dk', h: '(h - hs) * 1.02', z: 'hs', leaf: 190, count: 700, wide: 0.28 }, { form: 'mound', material: GREEN }))],
    types: shaped('Knotwilg', 'Pollard willow', [[3500, 2200, 300, 1900], [4500, 3200, 500, 2100], [5500, 4000, 750, 2200]]), colours: { stam: BARK.brown, tak: [0.62, 0.55, 0.25, 0.05], 'blad-kop': LEAF.grey }, note: `${CLEAR} De schors van een oude knotwilg is ruwer en de stam vaak hol; dat is niet getekend.`,
  }),
  plant('fruitboom', ['Fruitboom, hoogstam', 'Fruit tree, standard'], ['Appel- of perenboom op hoge stam voor een boomgaard, met fruit.', 'Apple or pear tree on a tall trunk for an orchard, with fruit.'], 'GR-FRUITTEELT_BOOMGAARD_HOOGSTAM', {
    parameters: TREE, nodes: [tree({}, { form: 'round' }), pose('oogst', { countX: 'if(blad, 1, 0)' }), ...on('oogst', node('fruit', 'foliage', { b: '0.94 * dk', l: '0.94 * dk', h: '0.92 * (h - hs)', z: 'hs + 0.03 * (h - hs)', leaf: 90, count: 70, wide: 0.9 }, { form: 'ball', material: GREEN }))],
    types: shaped('Fruitboom', 'Fruit tree', [[3500, 2500, 100, 1800], [6000, 5000, 220, 1900], [8000, 7000, 320, 2000]]), colours: wood('brown', 'green', { fruit: [0.76, 0.2, 0.13, 0.1] }), note: CLEAR,
  }),
  plant('bomenrij', ['Bomenrij', 'Row of trees'], ['Rij gelijke bomen op vaste afstand, zoals in een laan.', 'Row of equal trees at a fixed distance, as in an avenue.'], 'GR-BOMENRIJ', {
    parameters: [...TREE, whole('n', 'n', 'Aantal bomen', 'Number of trees', 4, 1, 20), wide('a', 'a', 'Afstand tussen de bomen', 'Distance between the trees', 8000, 1500, 25000)],
    nodes: [pose('rij', { countX: 'n', stepX: 'a' }), ...on('rij', tree({}, { form: 'egg' }))],
    types: shaped('Bomenrij', 'Row of trees', [[6000, 3000, 120, 2000], [10000, 6000, 260, 2500], [16000, 9000, 420, 4000]]), colours: wood('grey', 'green'), note: `${CLEAR} Alle bomen in de rij zijn gelijk; met Variant verandert de hele rij.`,
  }),
];

// Hedges and shrubs: a core of leaves with loose leaves over its outside.
const LONG = wide('L', 'L', 'Lengte', 'Length', 2000, 300, 50000);
const W = size('b', 'b', 'Breedte', 'Width');
const HEDGE = [['beuk', 'Beukenhaag', 'Beech hedge', 'Fagus sylvatica', 'green', 75, [[300, 1000], [400, 1500], [500, 2000]]], ['bruine-beuk', 'Bruine beukenhaag', 'Copper beech hedge', 'Fagus sylvatica Atropunicea', 'bronze', 75, [[400, 1500], [500, 2000]]], ['haagbeuk', 'Haagbeukhaag', 'Hornbeam hedge', 'Carpinus betulus', 'fresh', 70, [[300, 1000], [400, 1500], [500, 2000]]],
  ['taxus', 'Taxushaag', 'Yew hedge', 'Taxus baccata', 'dark', 45, [[300, 600], [400, 1200], [500, 1800]]], ['liguster', 'Ligusterhaag', 'Privet hedge', 'Ligustrum ovalifolium', 'green', 50, [[300, 1000], [400, 1500]]], ['buxus', 'Buxushaag', 'Box hedge', 'Buxus sempervirens', 'fresh', 30, [[150, 200], [250, 400], [300, 600]]],
  ['laurier', 'Laurierhaag', 'Laurel hedge', 'Prunus laurocerasus', 'dark', 120, [[500, 1500], [600, 2000]]], ['meidoorn', 'Meidoornhaag', 'Hawthorn hedge', 'Crataegus monogyna', 'green', 45, [[400, 1200], [600, 1800]]]];
const HEDGES = HEDGE.map(([id, nl, en, latin, leaf, blad, rows]) => plant(`haag-${id}`, [nl, en], [`Geschoren haag van ${latin}.`, `Clipped hedge of ${latin}.`], 'GR-HAAG', {
  parameters: [LONG, W, H, SHAPE],
  nodes: [box('kern', [`${blad} / 2`, `L - ${blad} / 2`], [`${blad} / 2 - b / 2`, `b / 2 - ${blad} / 2`], [0, `h - ${blad} / 2`], GREEN), pose('midden', { dx: 'L / 2' }), ...on('midden', node('blad', 'foliage', { b: 'L', l: 'b', h: 'h', leaf: `${1.25 * blad}`, count: `min(3000, max(40, round((2 * (L + b) * h + L * b) / ${blad * blad * 0.95})))`, seed: 'nr' }, { form: 'box', material: GREEN }))],
  types: rows.map(([b, h]) => type(`${nl} ${b} x ${h}`, `${en} ${b} x ${h}`, { b, h }, [`${b}x${h}`, latin, 'heg', 'erfafscheiding'], `${b}x${h}`)), colours: { kern: LEAF[leaf].map((v, i) => (i < 3 ? v * 0.55 : v)), blad: LEAF[leaf] }, note: `${ASSUMED} Bij een lange haag staan de bladeren verder uit elkaar.`,
}));
const ROUND = [H, size('dk', 'd_k', 'Diameter', 'Diameter')];
const SHRUB = [['hortensia', 'Hortensia', 'Hydrangea', 'Hydrangea macrophylla', 'green', [0.55, 0.6, 0.85, 0.05], 'mound', 130, [[800, 900], [1200, 1400]]], ['rododendron', 'Rododendron', 'Rhododendron', 'Rhododendron', 'dark', [0.72, 0.35, 0.62, 0.05], 'mound', 130, [[1000, 1200], [1800, 2200]]], ['hulst', 'Hulst', 'Holly', 'Ilex aquifolium', 'dark', [0.78, 0.13, 0.1, 0.05], 'mound', 90, [[1500, 1000], [2500, 1600]]],
  ['vlinderstruik', 'Vlinderstruik', 'Butterfly bush', 'Buddleja davidii', 'grey', [0.5, 0.33, 0.68, 0.05], 'mound', 150, [[1800, 1600], [2500, 2200]]], ['forsythia', 'Forsythia', 'Forsythia', 'Forsythia intermedia', 'fresh', [0.93, 0.8, 0.15, 0.05], 'mound', 90, [[1500, 1400], [2200, 2000]]], ['roos', 'Struikroos', 'Shrub rose', 'Rosa', 'green', [0.82, 0.2, 0.28, 0.05], 'mound', 70, [[700, 700], [1200, 1200]]]];
const i0 = (r) => (r < 1e-6 ? 0 : `${r.toFixed(4)} * 0.43 * dk`);
const shrubNodes = (form, leaf, count = 500) => [post('kern', Array.from({ length: 9 }, (_, i) => i / 8).map((t) => (form === 'ball' ? [`(0.06 + 0.88 * ${t}) * h`, i0(Math.sqrt(1 - (2 * t - 1) ** 2))] : [`0.9 * ${t} * h`, i0(Math.sqrt(1 - t ** 2.4))])).flatMap((p, i) => (form !== 'ball' && i === 0 ? [[0, 0], p] : [p])), GREEN), node('blad', 'foliage', { b: 'dk', l: 'dk', h: 'h', leaf: `${leaf}`, count, seed: 'nr' }, { form, material: GREEN })];
const dim = (c) => c.map((v, i) => (i < 3 ? v * 0.55 : v));
const rounds = (nl, en, rows, aliases) => rows.map(([h, dk]) => type(`${nl} ${h} x ${dk}`, `${en} ${h} x ${dk}`, { h, dk }, [`${h}x${dk}`, ...aliases], `${h}x${dk}`));
const SHRUBS = [
  ...SHRUB.map(([id, nl, en, latin, leaf, bloom, form, blad, rows]) => plant(`struik-${id}`, [nl, en], [`Struik ${latin} met bloemen of bessen.`, `Shrub ${latin} with flowers or berries.`], 'GR-HEESTER', {
    parameters: [...ROUND, { ...LEAVES, name: 'bloei', symbol: 'bloei', names: T('Bloei of bessen', 'Flowers or berries') }, SHAPE],
    nodes: [...shrubNodes(form, blad), pose('bloem-plek', { countX: 'if(bloei, 1, 0)' }), ...on('bloem-plek', node('bloem', 'foliage', { b: '1.02 * dk', l: '1.02 * dk', h: '1.02 * h', leaf: `${id === 'hulst' ? 35 : blad}`, count: id === 'hulst' ? 160 : 90, seed: 'nr + 7', wide: 0.95 }, { form, material: GREEN }))],
    types: rounds(nl, en, rows, [latin, 'heester', 'struik']), colours: { kern: dim(LEAF[leaf]), blad: LEAF[leaf], bloem: bloom }, note: ASSUMED,
  })),
  plant('buxusbol', ['Buxusbol', 'Box ball'], ['Buxus, taxus of hulst, geschoren als een bol.', 'Box, yew or holly, clipped as a ball.'], 'GR-HEESTER_SOLITAIR', { parameters: [...ROUND, SHAPE], nodes: shrubNodes('ball', '0.09 * dk', 620), types: rounds('Buxusbol', 'Box ball', [[300, 300], [500, 500], [800, 800]], ['bol', 'vormsnoei']), colours: { kern: dim(LEAF.fresh), blad: LEAF.fresh }, note: ASSUMED }),
  plant('zuil-taxus', ['Taxuszuil', 'Yew column'], ['Smalle zuil van taxus.', 'Narrow column of yew.'], 'GR-CONIFEER', { parameters: [...ROUND, SHAPE], nodes: shrubNodes('mound', '0.12 * dk', 900), types: rounds('Taxuszuil', 'Yew column', [[1500, 450], [2500, 700]], ['Taxus baccata Fastigiata', 'conifeer', 'zuil']), colours: { kern: dim(LEAF.dark), blad: LEAF.dark }, note: ASSUMED }),
  plant('bosplantsoen', ['Bosplantsoen', 'Woodland planting'], ['Vak met jonge struiken en bomen in een vast plantverband.', 'Area with young shrubs and trees in a fixed grid.'], 'GR-BEPLANTING_CULTUUR_BOSPLANTSOEN', {
    parameters: [H, whole('nx', 'n_x', 'Aantal in de lengte', 'Number along the length', 4, 1, 12), whole('ny', 'n_y', 'Aantal in de breedte', 'Number along the width', 3, 1, 12), wide('a', 'a', 'Plantafstand', 'Planting distance', 1250, 500, 3000), SHAPE],
    nodes: [pose('rijen', { countX: 'nx', stepX: 'a', countY: 'ny', stepY: 'a' }), ...on('rijen', { ...tree({ d: '0.9 * a', trunk: '0.02 * h', clear: 100, stems: 3, tips: 34, leaf: 170, density: 7 }, { form: 'egg' }, { always: true }), id: 'plant' })],
    types: [1000, 1500, 2500].map((h) => type(`Bosplantsoen ${h}`, `Woodland planting ${h}`, { h }, [`${h}`, 'veren', 'struweel'], `h${h}`)), colours: { 'plant-hout': BARK.brown, 'plant-blad': LEAF.green }, note: ASSUMED,
  }),
];

// Grasses, perennials and what grows low or along a wall.
const TUFT = [H, size('dk', 'd_k', 'Diameter', 'Diameter'), SHAPE];
const tuft = (id, name, latin, code, values, texts, rows, green, bloom, note = ASSUMED) => plant(id, name, [`${latin} als losse pol.`, `${latin} as a single clump.`], code, {
  parameters: TUFT, nodes: [node('blad', 'tuft', { h: 'h', d: 'dk', seed: 'nr', ...values }, { material: GREEN, ...texts, ...(bloom ? { bloom: GREEN } : {}) })],
  types: rounds(name[0], name[1], rows, [latin, 'pol']), colours: { blad: green, ...(id === 'varen' || id === 'bamboe' ? { 'blad-blad': LEAF.fresh } : {}), ...(bloom ? { 'blad-bloem': bloom } : {}) }, note,
});
const STRAW = [0.78, 0.68, 0.45, 0.05];
const PERENNIAL = 'GR-BEPLANTING_CULTUUR_VASTE PLANTENVAK';
const GRASSES = [
  tuft('siergras-lampenpoets', ['Lampenpoetsersgras', 'Fountain grass'], 'Pennisetum alopecuroides', PERENNIAL, { count: 130, blade: 5, bend: 0.75, flowers: 22, flower: 130 }, { kind: 'spike' }, [[600, 700], [900, 1000]], LEAF.fresh, [0.7, 0.55, 0.42, 0.05]),
  tuft('siergras-prachtriet', ['Prachtriet', 'Chinese silver grass'], 'Miscanthus sinensis', PERENNIAL, { count: 140, blade: 8, bend: 0.5, flowers: 18, flower: 240 }, { kind: 'plume' }, [[1500, 1200], [2000, 1500]], LEAF.green, [0.82, 0.72, 0.66, 0.05]),
  tuft('siergras-struisriet', ['Struisriet', 'Feather reed grass'], 'Calamagrostis acutiflora', PERENNIAL, { count: 110, blade: 5, bend: 0.3, flowers: 40, flower: 220 }, { kind: 'spike' }, [[1500, 700]], LEAF.green, STRAW),
  tuft('siergras-zegge', ['Zegge', 'Sedge'], 'Carex morrowii', 'GR-BEPLANTING_CULTUUR_BODEMBEDEKKER', { count: 150, blade: 6, bend: 0.9 }, {}, [[300, 450], [400, 600]], LEAF.dark, null),
  tuft('siergras-pampasgras', ['Pampasgras', 'Pampas grass'], 'Cortaderia selloana', PERENNIAL, { count: 160, blade: 7, bend: 0.8, flowers: 12, flower: 420 }, { kind: 'plume' }, [[2200, 1800]], LEAF.grey, [0.94, 0.91, 0.82, 0.05]),
  tuft('riet', ['Riet', 'Common reed'], 'Phragmites australis', 'GR-RIET', { count: 60, blade: 9, bend: 0.12, foot: '0.8 * dk', flowers: 26, flower: 200 }, { kind: 'plume' }, [[2000, 1000], [2500, 1000]], LEAF.grey, [0.5, 0.38, 0.3, 0.05]),
  tuft('lisdodde', ['Lisdodde', 'Bulrush'], 'Typha latifolia', 'GR-BEPLANTING_CULTUUR_WATERPLANT', { count: 40, blade: 11, bend: 0.12, foot: '0.7 * dk', flowers: 9, flower: 160 }, { kind: 'spike' }, [[1800, 700]], LEAF.green, [0.36, 0.22, 0.13, 0.05]),
  tuft('lavendel', ['Lavendel', 'Lavender'], 'Lavandula angustifolia', PERENNIAL, { count: 150, blade: 3, bend: 0.35, flowers: 60, flower: 70 }, { kind: 'spike' }, [[400, 450], [600, 650]], LEAF.grey, [0.45, 0.36, 0.7, 0.05]),
  tuft('zonnehoed', ['Zonnehoed', 'Coneflower'], 'Echinacea purpurea', PERENNIAL, { count: 70, blade: 9, bend: 0.6, flowers: 18, flower: 90 }, { kind: 'disc' }, [[800, 500]], LEAF.green, [0.78, 0.36, 0.55, 0.05]),
  tuft('sierui', ['Sierui', 'Ornamental onion'], 'Allium giganteum', 'GR-BOLLEN', { count: 26, blade: 12, bend: 0.95, flowers: 7, flower: 130 }, { kind: 'ball' }, [[900, 500]], LEAF.fresh, [0.56, 0.36, 0.68, 0.05]),
  tuft('salie', ['Siersalie', 'Ornamental sage'], 'Salvia nemorosa', PERENNIAL, { count: 80, blade: 7, bend: 0.6, flowers: 34, flower: 130 }, { kind: 'spike' }, [[500, 450]], LEAF.green, [0.36, 0.28, 0.66, 0.05]),
  tuft('margriet', ['Margriet', 'Ox-eye daisy'], 'Leucanthemum vulgare', PERENNIAL, { count: 80, blade: 5, bend: 0.5, flowers: 24, flower: 60 }, { kind: 'disc' }, [[600, 400]], LEAF.green, LEAF.white),
  tuft('varen', ['Varen', 'Fern'], 'Dryopteris filix-mas', PERENNIAL, { count: 24, blade: 5, bend: 0.85, foot: '0.1 * dk', leafy: '0.17 * dk' }, {}, [[600, 800], [1000, 1200]], LEAF.fresh, null),
  tuft('bamboe', ['Bamboe', 'Bamboo'], 'Fargesia murielae', 'GR-BEPLANTING_CULTUUR_HEESTERS', { count: 44, blade: 9, bend: 0.3, foot: '0.4 * dk', leafy: 170 }, {}, [[2500, 1500], [3500, 2000]], [0.55, 0.6, 0.25, 0.05], null),
];
const AREA = [wide('L', 'L', 'Lengte', 'Length', 2000, 300, 6000), wide('B', 'B', 'Breedte', 'Width', 1200, 300, 3000), SHAPE];
const area = (id, name, text, code, nodes, types, colours, note = ASSUMED, extra = []) => plant(id, name, text, code, { parameters: [...AREA, ...extra], nodes, types, colours, note });
const GROUND = [
  area('plantvak', ['Plantvak met vaste planten', 'Border with perennials'], ['Vak met aarde en vaste planten in rijen, met siergras ertussen.', 'Bed with soil and rows of perennials, with ornamental grass between them.'], PERENNIAL,
    [box('grond', [0, 'L'], [0, 'B'], ['-t', 0], SOIL), ...[['laag', 0.25, { h: '0.55 * h', d: '1.1 * a', count: 34, blade: 6, bend: 0.6, flowers: 16, flower: 90 }, 'spike'], ['hoog', 0.75, { h: 'h', d: '1.1 * a', count: 40, blade: 5, bend: 0.6, flowers: 9, flower: 90 }, 'ball']].flatMap(([p, at, v, kind]) => [pose(`rij-${p}`, { dx: `${at} * a + 0.1 * a`, dy: 'a / 2', countX: 'max(1, round(L / a - 0.5))', stepX: 'a', countY: 'max(1, round(B / a))', stepY: 'a' }), ...on(`rij-${p}`, node(`plant-${p}`, 'tuft', { ...v, seed: 'nr' }, { material: GREEN, bloom: GREEN, kind }))])],
    [[600, 400], [900, 500]].map(([h, a]) => type(`Plantvak, planten tot ${h}`, `Border, plants up to ${h}`, { h, a, t: 400 }, [`${h}`, 'border', 'perk', 'vaste planten'], `h${h}`)), { grond: [0.24, 0.18, 0.13, 0.05], 'plant-laag': LEAF.green, 'plant-hoog': LEAF.grey, 'plant-laag-bloem': [0.45, 0.35, 0.7, 0.05], 'plant-hoog-bloem': [0.85, 0.5, 0.62, 0.05] }, ASSUMED, [H, size('a', 'a', 'Plantafstand', 'Planting distance'), size('t', 't', 'Dikte teelaarde', 'Thickness of the topsoil')]),
  area('bodembedekker', ['Bodembedekker', 'Ground cover'], ['Lage dichte beplanting op een laag aarde.', 'Low dense planting on a layer of soil.'], 'GR-BEPLANTING_CULTUUR_BODEMBEDEKKER',
    [box('grond', [0, 'L'], [0, 'B'], ['-t', 0], SOIL), box('kern', [20, 'L - 20'], [20, 'B - 20'], [0, '0.6 * h'], GREEN), pose('midden', { dx: 'L / 2', dy: 'B / 2' }), ...on('midden', node('blad', 'foliage', { b: 'L', l: 'B', h: 'h', leaf: 70, count: 'min(3000, max(60, round(L * B / 2300)))', seed: 'nr' }, { form: 'box', material: GREEN }))],
    [['Klimop', 'Ivy', 'Hedera helix', 200], ['Maagdenpalm', 'Periwinkle', 'Vinca minor', 150]].map(([n, e, latin, h]) => type(`${n} als bodembedekker`, `${e} as ground cover`, { h, t: 300 }, [latin, n], n.toLowerCase())), { grond: [0.24, 0.18, 0.13, 0.05], kern: dim(LEAF.dark), blad: LEAF.dark }, ASSUMED, [H, size('t', 't', 'Dikte teelaarde', 'Thickness of the topsoil')]),
  area('grasveld', ['Gras', 'Grass'], ['Gazon of bloemrijk gras op een laag teelaarde.', 'Lawn or flower-rich grass on a layer of topsoil.'], 'GR-GRAS_GAZON',
    [box('grond', [0, 'L'], [0, 'B'], ['-t', 0], SOIL), box('zode', [0, 'L'], [0, 'B'], [0, 15], 'gras'), pose('sprieten', { dx: 150, dy: 150, countX: 'max(1, round(L / 300))', stepX: 300, countY: 'max(1, round(B / 300))', stepY: 300 }), ...on('sprieten', node('gras', 'tuft', { h: 'h', d: 340, foot: 290, count: 24, blade: 2.5, bend: 0.4, seed: 'nr' }, { material: GREEN }))],
    [['Gazon', 'Lawn', 50, 200], ['Ruig gras', 'Long grass', 400, 200]].map(([n, e, h, t]) => type(`${n}, ${h} mm hoog`, `${e}, ${h} mm high`, { h, t }, [n, 'graszoden'], n.toLowerCase().replace(' ', '-'))), { grond: [0.24, 0.18, 0.13, 0.05], zode: LEAF.green, gras: LEAF.fresh }, ASSUMED, [H, size('t', 't', 'Dikte teelaarde', 'Thickness of the topsoil')]),
  plant('klimplant', ['Klimplant op draden', 'Climber on wires'], ['Klimplant die langs gespannen draden een gevel begroeit.', 'Climber that covers a facade along tensioned wires.'], 'GR-BEPLANTING', {
    parameters: [H, W, { ...wide('dg', 'd_g', 'Dichtheid', 'Density', 60, 10, 100), kind: 'number', unit: '1' }, SHAPE],
    nodes: [bar('draad', [['50 - b / 2', 0], ['50 - b / 2', 'h']], 4, 'staal-rvs'), ...[1, 2, 3].map((k) => bar(`draad-${k + 1}`, [[`50 - b / 2 + ${k} * (b - 100) / 3`, 0], [`50 - b / 2 + ${k} * (b - 100) / 3`, 'h']], 4, 'staal-rvs')), pose('gevel', { dy: 60 }), ...on('gevel', node('blad', 'foliage', { b: 'b', l: 120, h: 'h', leaf: 110, count: 'round(b * h * dg / 260000)', seed: 'nr' }, { form: 'box', material: GREEN }))],
    types: [[3000, 1500], [6000, 2000]].map(([h, b]) => type(`Klimplant ${h} x ${b}`, `Climber ${h} x ${b}`, { h, b }, [`${h}x${b}`, 'gevelgroen', 'klimop', 'wingerd'], `${h}x${b}`)), colours: { blad: LEAF.green }, note: `${ASSUMED} De afstandhouders van de draden aan de gevel zijn niet getekend.`,
  }),
];

export const FAMILIES = [...TREES, ...SHAPED, ...HEDGES, ...SHRUBS, ...GRASSES, ...GROUND];
if (process.argv[1]?.endsWith('import-landscape.mjs')) writeFamilies(FAMILIES);
