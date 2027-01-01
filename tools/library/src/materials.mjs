// One name for each material. Every family is written through `harmonise`, so a
// part never carries an English double, or no material where it clearly has one.

/** Names that were in use beside the Dutch ones, and the one name that stays. */
export const ALIASES = {
  steel: 'staal', rebar: 'betonstaal', stainless: 'staal-rvs', sheet: 'staal-thermisch-verzinkt', timber: 'hout-loof', glass: 'glas',
  air: 'lucht', plastic: 'kunststof', pvc: 'kunststof-pvc-hard', concrete: 'beton-prefab', insulation: 'isolatie-eps',
};

const STEEL = 'staal-gelakt';
const BOARD = 'hout-plaatmateriaal';
/**
 * The material of a part that was still "generiek", by folder/family/part. The first
 * rule that fits counts. Null keeps "generiek": the part has no material of its own,
 * such as a painted mark, a turning circle or the open side of a connection.
 */
const RULES = [
  [/draaicirkel|middenlijn|-veld$|aanzuiggleuf$|geberit-brandmanchet|(dockshelter|telescoopkraan[^/]*)\/.*markering|stempel-markering/, null],
  [/\/(o-ring|afdichting|manchet|membraan|zijflap|topflap|stootbuffer|slang|leuning|tredenband|band|wiel|deurring)$/, 'rubber'],
  [/\/(doek|vlagbaan|bekleding|zak)$|(bank|fauteuil|theaterstoel)\/(zit|rug|arm)|barkruk\/zit|bureaustoel\/(zit|rug|armlegger)|poef|(tafellamp|vloerlamp)\/kap/, 'textiel'],
  [/\/(matras|hoofdkussen|zitkussen|rugkussen|kussen)$/, 'textiel'],
  [/boom-|\/heg|struik|\/plant$/, 'beplanting'], [/\/grond$/, 'grondstof-grond'],
  [/\/(ruit|ruiten|spiegel|glasplaat|bol|ampul|deurlijst)$/, 'glas'],
  [/isolatieblok/, 'isolatie-eps'], [/nokvorst\//, 'keramiek'],
  // Pipes and fittings.
  [/52-afvoer\/geberit-(pe|silent)-/, 'kunststof-pe'], [/52-afvoer\/(afvoerbuis|bocht-afvoer)|61-elektra\/(bocht-)?installatiebuis|platdakraam/, 'kunststof-pvc-hard'],
  [/geberit-mepla-buis/, 'kunststof-pe'], [/74-sanitair\/.*\/(afvoerbocht|afvoermof|aansluitbuis-afvoer|spoelbuis|sifonbak|sifonbak-achter|onderbak|bovenbak)$/, 'kunststof-pe'],
  [/centrifugaalpomp\/(pomphuis|aanzuiging|flens|persstuk)/, 'staal-gietijzer'], [/(centrifugaalpomp|hydrofoor)\/(motor|koelrib|koppeling|voet|drukvat)/, STEEL],
  [/plaatbout|(oogdouche)\/schaal|paniekstang\/arm|leiboog|\/tap$/, 'staal-rvs'],
  // Furniture and kitchens.
  [/roltrap\/trede|informatiebord\/paneel/, 'metaal-aluminium'], [/brandweeraansluiting\/gevelplaat|close-in-boiler\/boiler/, STEEL],
  [/73-keuken\/keuken[^/]*\/|badkamermeubel|82-losse-inrichting\/(archiefkast|kledingkast|ladekast|nachtkastje|tv-meubel)\/(deur|lade)|ziekenhuisbed\/(hoofd|voet)einde|\/pannendrager$/, null, (at) => (/archiefkast/.test(at) ? STEEL : /pannendrager/.test(at) ? 'staal-gietijzer' : BOARD)],
  [/kookplaat-gas\/drager/, 'staal-gietijzer'], [/smartboard\/pennenbak|bank\/onderstel|scheidingswand/, 'metaal-aluminium'],
  // Coated sheet steel: the housings of appliances and cabinets.
  [/73-keuken\/[^/]*\/(kast|deur|ovendeur|front|paneel|bovenkast|plint|achterwand|zijwand|bodem)$/, STEEL],
  [/(cv-ketel\/ketel|boiler-staand\/(poot|deksel)|doorstroomverwarmer\/kast|dakventilator|luchtgordijn|wtw-unit\/kast|mv-box\/kast|noodstroomaggregaat|verdeelinrichting\/kast|handendroger\/kast|patchkast|brandmeldcentrale\/kast|ibc-container\/x|legkast-dicht|slagboom|bouwkeet\/deur|auto\/carrosserie|carrosserie|brandslanghaspelkast\/deur|sleutelkluis\/front|droge-blusleiding|brandbel|windturbine-klein\/gondel|afvalscheider\/|deur-scharnier|scharnier|klassenlokaal|ventilatie-unit-klaslokaal\/(plint|inspectie)|aansluitkast|koeltoren\/ventilatorring|drycooler\/ventilatorring|beschermrooster|deurbel\/plaat|toiletcabine-mobiel\/slede|bureaustoel\/voetkruis|prullenbak\/klep)/, STEEL],
  [/(wandrooster|overstroomrooster-brandwerend|vloerrooster-rond|raamventilatierooster\/bovenbrug|afzuigventiel|koppelstuk-rond)\//, null, (at) => (/wandrooster/.test(at) ? 'metaal-aluminium' : /koppelstuk/.test(at) ? 'rubber' : /afzuigventiel/.test(at) ? STEEL : 'kunststof')],
  [/bouwkeet\/kozijn/, 'kunststof-pvc-hard'], [/windturbine-klein\//, 'kunststof'],
  // What is left is a knob, a cover, a lens, a lamp or another moulded part.
  [/./, 'kunststof'],
];
/** The material for a generic part, or null when it stays generic. */
export function materialFor(folder, id, node) {
  const at = `${folder}/${id}/${node}`;
  const [, material, pick] = RULES.find(([test]) => test.test(at));
  return pick ? pick(at) : material;
}

const swap = (name) => ALIASES[name] ?? name;
/** The same family document with the one name for each material. */
export function harmonise(document) {
  const root = document.data.find((n) => n.attributes?.['openaec::library::family']);
  if (!root || root.path.includes('/detailonderdelen/')) return document;
  const [folder, id] = root.path.split('/').slice(-2);
  const input = (node) => (i) => {
    if (i.name !== 'material' || i.text === undefined) return i;
    return { ...i, text: i.text === 'generiek' ? materialFor(folder, id, node.id.replace(/-\d+(?=-|$)/g, '')) ?? i.text : swap(i.text) };
  };
  const loose = (at) => (typeof at?.material === 'string' ? { ...at, material: swap(at.material) } : at);
  // The shape of a size names materials at more than one depth: regions, layers and studs.
  const deep = (at) => (Array.isArray(at) ? at.map(deep) : at && typeof at === 'object' ? Object.fromEntries(Object.entries(at).map(([k, v]) => [k, k === 'material' && typeof v === 'string' ? swap(v) : deep(v)])) : at);
  const materialValue = (v) => (/^material/.test(v.parameter ?? '') && v.text ? { ...v, text: swap(v.text) } : v);
  const rewrite = (a) => {
    const out = { ...a };
    const family = a['openaec::library::family'];
    if (family?.material) out['openaec::library::family'] = loose(family);
    const nodes = a['openaec::nodes'];
    if (nodes) out['openaec::nodes'] = { ...nodes, nodes: nodes.nodes.map((n) => ({ ...n, inputs: n.inputs.map(input(n)) })) };
    const shape = a['openaec::library::shape'];
    if (shape) out['openaec::library::shape'] = deep(shape);
    const type = a['openaec::library::type'];
    if (type?.values) out['openaec::library::type'] = { ...type, values: type.values.map(materialValue) };
    const parameters = a['openaec::parametric::parameters'];
    if (parameters) out['openaec::parametric::parameters'] = parameters.map((p) => (/^material/.test(p.name) && p.kind === 'choice' ? { ...p, ...(p.choices ? { choices: p.choices.map(swap) } : {}), ...(p.default?.text ? { default: { ...p.default, text: swap(p.default.text) } } : {}) } : p));
    return out;
  };
  return { ...document, data: document.data.map((n) => (n.attributes ? { ...n, attributes: rewrite(n.attributes) } : n)) };
}

/** Names that a material may not have any more; each has one Dutch name. */
export const DOUBLES = new Set(Object.keys(ALIASES));

// A drawing shows cut metal in black. In a model each metal gets the colour it has.
const METALS = { 'staal-rvs': [0.76, 0.77, 0.79], 'staal-gietijzer': [0.27, 0.28, 0.3], 'staal-corten': [0.5, 0.29, 0.18], betonstaal: [0.47, 0.43, 0.41], 'staal-thermisch-verzinkt': [0.7, 0.73, 0.76] };
/** The colour and the opacity of a material in a model. */
export function modelLook({ id, category, base, colour, opacity }) {
  const black = category === 'steel' && !colour.some(Boolean);
  return { colour: black ? METALS[id] ?? (base === 'betonstaal' ? METALS.betonstaal : [0.55, 0.58, 0.63]) : colour, opacity: category === 'glass' ? Math.min(opacity, 0.45) : opacity };
}
