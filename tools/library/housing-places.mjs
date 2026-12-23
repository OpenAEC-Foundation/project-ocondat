// The fixed places of a terraced house. A place has one name and one number, whatever the
// house is built of; `details` says which detail stands there in every building system.
const KS = 'kalkzandsteen';
const CAST = 'gietbouw';
export const SYSTEMS = [KS, CAST, 'hsb', 'clt'];
/** One detail for masonry and cast concrete, and one each for timber frame and CLT. */
const own = (masonry, timber) => ({ [masonry]: [KS, CAST], [timber('hsb')]: ['hsb'], [timber('clt')]: ['clt'] });
const same = (id) => ({ [id]: SYSTEMS });
const PLACES = [
  ['fundering-langsgevel', 'Fundering met langsgevel', 'Foundation with long facade', own('fundering-ks-langsgevel', (s) => `fundering-${s}-langsgevel`)],
  ['fundering-kopgevel', 'Fundering met kopgevel', 'Foundation with gable wall', own('fundering-ks-kopgevel', (s) => `fundering-${s}-kopgevel`)],
  ['fundering-woningscheiding', 'Fundering met woningscheidende wand', 'Foundation with party wall', own('fundering-ks-woningscheiding', (s) => `fundering-${s}-woningscheiding`)],
  ['fundering-voordeur', 'Fundering bij de voordeur', 'Foundation at the front door', same('fundering-ks-voordeur')],
  ['fundering-schuifpui', 'Fundering bij de schuifpui', 'Foundation at the sliding door', same('fundering-schuifpui')],
  ['fundering-aanbouw', 'Fundering van de aanbouw tegen de woning', 'Foundation of the extension against the house', same('fundering-aanbouw-woning')],
  ['verdiepingsvloer-langsgevel', 'Verdiepingsvloer met langsgevel', 'Storey floor with long facade', own('verdiepingsvloer-ks-langsgevel', (s) => `verdiepingsvloer-${s}-langsgevel`)],
  ['verdiepingsvloer-kopgevel', 'Verdiepingsvloer met kopgevel', 'Storey floor with gable wall', own('verdiepingsvloer-ks-kopgevel', (s) => `verdiepingsvloer-${s}-kopgevel`)],
  ['verdiepingsvloer-woningscheiding', 'Verdiepingsvloer met woningscheidende wand', 'Storey floor with party wall', own('verdiepingsvloer-ks-woningscheiding', (s) => `verdiepingsvloer-${s}-woningscheiding`)],
  ['verdiepingsvloer-trapgat', 'Verdiepingsvloer bij het trapgat', 'Storey floor at the stairwell', own('verdiepingsvloer-ks-trapgat', (s) => `verdiepingsvloer-${s}-trapgat`)],
  ['kozijn-onderdorpel', 'Kozijn, onderdorpel', 'Window, sill', own('kozijn-ks-onderdorpel', (s) => `kozijn-${s}-onderdorpel`)],
  ['kozijn-bovendorpel', 'Kozijn, bovendorpel', 'Window, head', own('kozijn-ks-bovendorpel', (s) => `kozijn-${s}-bovendorpel`)],
  ['kozijn-stijl', 'Kozijn, stijl', 'Window, jamb', own('kozijn-ks-stijl', (s) => `kozijn-${s}-stijl`)],
  ['voordeur-bovendorpel', 'Voordeur, bovendorpel', 'Front door, head', own('voordeur-ks-bovendorpel', (s) => `voordeur-${s}-bovendorpel`)],
  ['gevelhoek', 'Gevelhoek', 'Corner of the facade', own('gevelhoek-ks', (s) => `gevelhoek-${s}`)],
  ['dakvoet', 'Dakvoet met goot', 'Eaves with gutter', own('dakvoet-ks', (s) => `dakvoet-${s}`)],
  ['nok', 'Nok van het pannendak', 'Ridge of the tiled roof', same('nok-hellend-dak')],
  ['dak-kopgevel', 'Hellend dak met kopgevel', 'Pitched roof with gable wall', own('dakrand-ks-kopgevel', (s) => `dakrand-${s}-kopgevel`)],
  ['dak-woningscheiding', 'Hellend dak met woningscheidende wand', 'Pitched roof with party wall', own('dak-ks-woningscheiding', (s) => `dak-${s}-woningscheiding`)],
  ['dakraam', 'Dakraam in het pannendak', 'Roof window in the tiled roof', same('dakraam-hellend-dak')],
  ['dakkapel-onderdorpel', 'Dakkapel, onderdorpel', 'Dormer, sill', same('dakkapel-onderdorpel')],
  ['dakkapel-dakrand', 'Dakkapel, dakrand', 'Dormer, roof edge', same('dakkapel-dakrand')],
  ['dakkapel-hellend-dak', 'Dakkapel tegen het pannendak', 'Dormer against the tiled roof', same('dakkapel-hellend-dak')],
  ['dakkapel-zijwang', 'Dakkapel, zijwang', 'Dormer, cheek', same('dakkapel-zijwang')],
  ['dakrand', 'Plat dak, dakrand', 'Flat roof, roof edge', own('dakrand-ks', (s) => `dakrand-${s}-gevel`)],
  ['aanbouw-dakrand', 'Aanbouw, dakrand', 'Extension, roof edge', own('dakrand-aanbouw', (s) => `aanbouw-${s}-dakrand`)],
  ['aanbouw-doorbraak', 'Aanbouw, dak tegen de gevel', 'Extension, roof against the facade', own('aanbouw-doorbraak', (s) => `aanbouw-${s}-doorbraak`)],
  ['aanbouw-gevelhoek', 'Aanbouw, inwendige hoek', 'Extension, inner corner', own('gevelhoek-aanbouw', (s) => `aanbouw-${s}-gevelhoek`)],
  ['ligger-oplegging', 'Oplegging van de stalen ligger', 'Bearing of the steel beam', own('ligger-oplegging', (s) => `ligger-${s}-oplegging`)],
  ['lichtkoepel', 'Lichtkoepel in het platte dak', 'Rooflight in the flat roof', same('lichtkoepel-plat-dak')],
];

/** What the place gives a detail: its name, its number and the systems it is drawn for. */
export const placeOf = (id, { cast = false } = {}) => {
  const at = PLACES.findIndex(([, , , details]) => details[id]);
  if (at < 0) throw new Error(`${id} has no place in the house`);
  const [place, nl, en, details] = PLACES[at];
  return { place, number: `D-${String(at + 1).padStart(2, '0')}`, names: [nl, en], systems: details[id].map((system) => ({ system, ...(system === CAST && cast ? { values: [{ parameter: 'binnenblad', number: 2 }] } : {}) })) };
};
