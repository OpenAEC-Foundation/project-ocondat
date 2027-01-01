// The building part or installation a component belongs to: exactly one for each component.
// With the field of work it is the way in to the library: first the field, then the part.
// The kind of a component decides where that is enough, else its NL-SfB code.
export const GROUPS = [
  ['foundation', 'Fundering', 'Foundations'],
  ['structure', 'Draagconstructie', 'Structure'],
  ['bridge', 'Bruggen, tunnels & water', 'Bridges, tunnels & waterways'],
  ['retaining', 'Grondkering', 'Earth retaining'],
  ['paving', 'Verharding', 'Paving'],
  ['track', 'Spoor', 'Track'],
  ['sewer', 'Riolering', 'Sewers'],
  ['wall', 'Wanden & metselwerk', 'Walls & masonry'],
  ['facade', 'Gevels', 'Facades'],
  ['opening', 'Kozijnen, ramen & deuren', 'Frames, windows & doors'],
  ['floor', 'Vloeren', 'Floors'],
  ['roof', 'Daken', 'Roofs'],
  ['ceiling', 'Plafonds', 'Ceilings'],
  ['stair', 'Trappen & balustrades', 'Stairs & railings'],
  ['air', 'Ventilatie', 'Ventilation'],
  ['heating', 'Verwarming & koeling', 'Heating & cooling'],
  ['water', 'Waterleiding', 'Water supply'],
  ['drainage', 'Afvoer', 'Drainage'],
  ['sanitary', 'Sanitair', 'Sanitary ware'],
  ['gas', 'Gas', 'Gas'],
  ['fire', 'Brandbeveiliging', 'Fire protection'],
  ['power', 'Elektra', 'Electrical'],
  ['lighting', 'Verlichting', 'Lighting'],
  ['data', 'Data & beveiliging', 'Data & security'],
  ['transport', 'Liften & kranen', 'Lifts & cranes'],
  ['traffic', 'Verkeer & laden', 'Traffic & charging'],
  ['street', 'Straatmeubilair & hekwerk', 'Street furniture & fences'],
  ['green', 'Groen', 'Planting'],
  ['fixing', 'Verbindingen & bevestiging', 'Connections & fixings'],
  ['interior', 'Keuken & inrichting', 'Kitchen & furniture'],
  ['site', 'Bouwplaats & materieel', 'Building site & plant'],
].map(([code, nl, en]) => ({ code, names: { nl, en } }));

/** The parts within each field of work: those it is about, and the others that components of it are in. */
export const SECTOR_GROUPS = {
  building: { main: ['foundation', 'structure', 'floor', 'wall', 'facade', 'opening', 'roof', 'ceiling', 'stair', 'fixing', 'interior'], more: ['sanitary', 'transport', 'air', 'drainage', 'fire', 'lighting', 'retaining', 'paving', 'sewer', 'street', 'traffic', 'green', 'site'] },
  infra: { main: ['paving', 'sewer', 'track', 'traffic', 'lighting', 'street', 'green', 'bridge', 'retaining', 'foundation'], more: ['structure', 'fixing', 'water', 'fire', 'opening', 'interior', 'transport', 'site'] },
  mep: { main: ['air', 'heating', 'water', 'drainage', 'sanitary', 'gas', 'fire', 'power', 'lighting', 'data', 'transport'], more: ['sewer', 'fixing', 'interior', 'roof', 'opening', 'traffic'] },
};

const FAMILIES = [
  [/^nl-(kokerligger-brug|brugligger|brugdekplaat|brugleuning|brug-|brugpijler|brugjuk|landhoofd|brugoplegging)/, 'bridge'],
  [/^nl-(abus-|hal-kraanbaan|kraanrail|kraanconsole)/, 'transport'],
  [/^nl-(keerwand|l-wand|damwand|combiwand|bosch-.*(keer|wand))/, 'retaining'],
  [/^nl-(kadebolder|dubbele-bolder|haalkom|kadeladder|fender-(cilinder|d)|wrijfstijl|meerpaal-staal|dukdalf-hout|remmingwerk|peilschaal)$/, 'bridge'],
  [/^nl-(stuw-(schotbalken|klep)|sluisdeur-punt|vijzel-gemaal|ecoduiker|amfibieentunnel|vistrap|tunnelring-geboord|tunnelbak-open|fietstunnel-koker|steiger-hout|drijfsteiger|boei-(spits|stomp)|vakwerkbrug-fiets|voegovergang-vinger)$/, 'bridge'], [/^nl-(dijk-dwarsprofiel|oever-stortsteen|zinkcaisson|kademuur-blokken)$/, 'retaining'],
  [/^nl-(betontegel|stelconplaat|betonlaag|ballastlaag)$/, 'paving'],
  [/^nl-(put-beton|straatkolk|trottoirkolk|putdeksel-rond)$/, 'sewer'],
  [/^nl-(vlonderplank|onderligger-hardhout|vloerdruklaag|omegaprofiel|stootrubber|vloerranddoken|balkonplaat|galerijconsole|koudebrugblok)$/, 'floor'],
  [/^nl-(bordes|trapkop)$/, 'stair'],
  [/^nl-(spouwlat|waterkering|betonsandwich|geveldragerconsole|kitvoeg)$/, 'facade'],
  [/^nl-(elementanker|zetprofiel|aluprofiel|omegadoorsnede)$/, 'fixing'],
  [/^nl-(dakafvoer-doorsnede|standleiding)$/, 'drainage'],
  [/^nl-(toegangspoort-klapdeur|veiligheidstourniquet|dockleveller-doorsnede)$/, 'opening'],
  [/^nl-liftdeur$/, 'transport'],
  [/^nl-(hekwerk|tuinpaal(-punt)?|spijlenhekwerk|staafmathekwerk|gaashekwerk|rampaal-staal|wielklem-fiets)$/, 'street'],
];
const KINDS = {
  profiles: 'structure', worldprofiles: 'structure', beams: 'structure', columns: 'structure', reinforcement: 'structure', foundations: 'foundation', sheetpiles: 'retaining', track: 'track', paving: 'paving', sewer: 'sewer',
  landscape: 'green', street: 'street', walls: 'wall', masonry: 'wall', floors: 'floor', roofs: 'roof', fasteners: 'fixing', connections: 'fixing', castin: 'fixing', furniture: 'interior', site: 'site',
};
// By the first two figures of the NL-SfB code.
const CODES = {
  11: 'retaining', 13: 'floor', 16: 'foundation', 17: 'foundation', 21: 'wall', 22: 'wall', 23: 'floor', 24: 'stair', 27: 'roof', 28: 'structure', 31: 'opening', 32: 'opening', 34: 'stair', 37: 'roof', 41: 'facade', 42: 'wall', 43: 'floor', 44: 'stair', 45: 'ceiling', 47: 'roof',
  51: 'heating', 52: 'drainage', 53: 'water', 54: 'gas', 55: 'heating', 56: 'heating', 57: 'air', 58: 'data', 61: 'power', 62: 'power', 63: 'lighting', 64: 'data', 65: 'data', 66: 'transport', 67: 'data', 72: 'interior', 73: 'interior', 74: 'sanitary', 75: 'interior', 76: 'interior', 82: 'interior', 84: 'sanitary',
};
// Detection and extinguishing have the code of security, but are looked for with the fire hoses.
const FIRE = /brand|rook|blus|melder|vlam|rwa-|evacuatie|pictogram|signaalgever/;
const LIGHT = /licht|armatuur|mast|spot|signify|hydro/;

/** The part a component belongs to, from its id, its kind, the IFC class of the whole and its NL-SfB code. */
export function groupOf(id, category, ifc, code = '') {
  const own = FAMILIES.find(([name]) => name.test(id))?.[1];
  if (own) return own;
  const part = CODES[code.slice(0, 2)];
  if (code.startsWith('65') && FIRE.test(id)) return 'fire';
  if (category === 'stairs') return part === 'transport' ? part : 'stair';
  if (category === 'windows') return ifc === 'IfcCurtainWall' || part === 'facade' ? 'facade' : 'opening';
  if (category === 'traffic') return LIGHT.test(id) ? 'lighting' : 'traffic';
  if (category === 'plumbing') return code.startsWith('65') ? 'fire' : part ?? 'water';
  if (category === 'ventilation') return part === 'heating' ? part : 'air';
  if (category === 'electrical') return part === 'interior' ? 'power' : part ?? 'power';
  return KINDS[category] ?? part ?? 'site';
}
