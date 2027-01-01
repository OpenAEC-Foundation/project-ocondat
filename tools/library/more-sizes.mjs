// More sizes for components that came with one. A row holds the values in the order of the first
// type, and the numbers in the name, the id and the aliases follow. These are common sizes of the
// trade, chosen as an example range; they state no product of a maker.
const by = (list, f) => list.flatMap(f);
export const SIZES = {
  stelconplaat: [[2000, 1500, 140], [2000, 1000, 140], [1500, 1500, 140], [2000, 2000, 160]],
  betontegel: [[300, 150, 50], [300, 300, 60], [300, 300, 80], [400, 400, 50], [500, 500, 50], [600, 400, 50], [600, 600, 50], [600, 600, 80], [1000, 1000, 100]],
  luchtbehandelingskast: [[2500, 800, 1000, 400, 300], [3200, 1000, 1200, 500, 350], [5000, 1600, 1800, 800, 500], [6500, 2000, 2200, 1000, 600]],
  'cv-ketel': [[390, 280, 590, 100, 15], [400, 300, 700, 125, 15], [440, 350, 780, 125, 22], [500, 500, 900, 150, 28]],
  drycooler: [[2000, 1000, 300], [4000, 1400, 300], [6000, 2200, 400], [8000, 2200, 400]],
  hydrofoor: [[500, 210, 700], [900, 400, 1200], [1300, 700, 1500]],
  radiator: by([300, 400, 500, 600, 900], (h) => by([400, 600, 800, 1000, 1200, 1500, 1800, 2000, 2400, 3000], (l) => [[l, h, 80]])).filter(([l, h]) => !(l === 1500 && h === 400)),
  'toilet-staand': [[360, 620], [370, 680], [400, 700]], 'toilet-miva': [[360, 650], [370, 750]], urinoir: [[300, 300], [320, 350], [400, 380]], schaamschot: [[400, 700], [450, 1200], [500, 1500]],
  'wastafel-miva': [[600, 550], [670, 600]], wastrog: [[900, 400, 180], [1200, 400, 180], [1800, 400, 180], [2400, 450, 180]], uitstortgootsteen: [[450, 350], [500, 400], [600, 450]], douchezitje: [[360, 360], [400, 380], [450, 450]],
  stapelbed: [[815, 2083, 1500], [915, 2083, 1700], [1015, 2183, 1700]], ziekenhuisbed: [[900, 2100, 940], [1000, 2200, 940]], nachtkastje: [[400, 350, 500], [450, 400, 600], [500, 450, 650]],
  fauteuil: [[750, 750, 800], [850, 850, 850], [900, 950, 1050]], wachtkamerbank: [[1140, 620, 820], [1710, 620, 820], [2850, 620, 820]], theaterstoel: [[500, 650, 950], [520, 700, 1000], [600, 750, 1050]],
  wasmachine: [[600, 450, 850], [600, 550, 850], [700, 750, 1050]], wasdroger: [[600, 550, 850], [600, 650, 850], [700, 750, 1050]], dockshelter: [[3250, 600, 3250], [3450, 900, 3500], [3600, 900, 3800]],
  'bordes-beton': by([2200, 2400, 2500, 2700, 3000], (l) => [[l, 1000, 200, 100], [l, 1200, 200, 100], [l, 1500, 220, 100]]).filter(([l, b]) => !(l === 2500 && b === 1200)),
  'balustrade-glas': [[1000, 16], [1000, 20], [1100, 20], [1200, 24]],
  'damwand-hout': [[182, 30], [200, 40], [200, 50], [200, 60], [225, 80]], steigerdeel: [[195, 30], [225, 38], [250, 50]],
  'dockvloerplaat-beton': [[3000, 2000, 200], [3000, 2500, 200], [3500, 2500, 250]],
  'luidspreker-plafond': [[165, 80], [200, 95], [230, 105]],
  bouwhek: [[2200, 2000], [3500, 1200], [3450, 2300]], windverband: [[60, 8, 8, 16], [80, 10, 10, 20], [100, 10, 12, 24], [120, 12, 15, 30]],
  noodverlichting: [[280, 120, 50], [400, 150, 70]], vluchtrouteaanduiding: [[200, 100, 40], [260, 130, 45], [400, 200, 50], [600, 300, 60]], brandmeldcentrale: [[350, 400, 120], [450, 650, 200], [600, 900, 250]],
  'kookplaat-elektrisch': [[290, 510], [600, 520], [780, 520], [900, 520]], 'kookplaat-gas': [[600, 510], [750, 520], [900, 520]], oven: [[595, 550, 455], [595, 550, 595], [900, 600, 600]],
  vaatwasser: [[448, 570, 820], [598, 570, 820], [600, 650, 850]], magnetron: [[460, 350, 280], [510, 420, 310], [595, 550, 455]], friteuse: [[400, 700], [400, 900], [800, 900]], bakplaat: [[400, 700], [400, 900], [800, 900], [1200, 900]],
  europallet: [[1200, 1000, 144], [800, 600, 144], [1140, 1140, 138]], palletstelling: by([1825, 2700, 3600], (b) => by([3000, 4500, 6000, 8000, 10000], (h) => [[b, 1000, h], [b, 1100, h]])).filter(([b, l, h]) => !(b === 2700 && l === 1000 && h === 8000)),
  toiletcabine: [[900, 1200, 2000], [1000, 1500, 2100], [1650, 2200, 2100]], prullenbak: [[250, 300], [300, 600], [380, 700]], stoel: [[450, 500, 820], [480, 520, 850], [600, 580, 900]], bureaustoel: [[600, 600, 950], [700, 700, 1250]],
  bank: [[1600, 900, 800], [2000, 950, 800], [2400, 950, 800]], picknicktafel: [[1500, 1500, 740], [1800, 1500, 750], [2000, 1550, 750], [3000, 1650, 770]], barkruk: [[360, 650], [380, 800]], 'tv-meubel': [[1200, 400, 450], [1800, 400, 500], [2200, 450, 500]],
  smartboard: [[1460, 850, 85], [1710, 1010, 85], [1960, 1160, 90]], bijzettafel: [[350, 350, 500], [450, 450, 500], [500, 500, 550], [600, 600, 450]], waterkoeler: [[310, 330, 1050], [350, 400, 1150]], 'draaicirkel-rolstoel': [[1100], [1700], [2100]],
  handendroger: [[240, 240, 200], [300, 660, 220]], fietsenrek: [[1100, 800], [1800, 800], [3500, 914]], klimrek: [[1500, 900, 1500], [3000, 900, 2300]], fiets: [[1500, 500, 900], [1900, 650, 1150]],
  'toiletcabine-mobiel': [[1100, 1200, 2300], [1600, 1600, 2300]], straatkolk: [[450, 450, 1000, 80], [500, 500, 1000, 80], [600, 600, 1500, 100]], trottoirkolk: [[450, 450, 1000, 80], [500, 500, 1000, 80], [600, 600, 1500, 100]],
  lichtmast: [[3000, 90, 60, 600, 340], [5000, 115, 60, 800, 340], [6000, 130, 60, 1000, 340], [8000, 150, 76, 1200, 340]], kruipluik: [[700, 500], [900, 600], [1000, 800]],
  infiltratiekrat: [[600, 600, 300], [800, 800, 350], [1200, 600, 300], [1200, 600, 600]], inritblok: [[450, 500, 200, 100], [900, 800, 200, 100]], molgoot: [[300, 100, 25], [300, 125, 30], [500, 140, 40], [600, 150, 45]],
  'geluidsscherm-beton': [[3000, 1000, 120], [4000, 1500, 140], [5000, 1000, 150], [6000, 1000, 180]], haltepaal: [[2600, 76], [3500, 89]], fietskluis: [[750, 2000, 1200], [900, 2100, 1400]], heftruck: [[2650, 1070, 2000], [3200, 1150, 2150], [4600, 1450, 2500]],
  graafmachine: [[5800, 1980, 2600], [7500, 2500, 2900], [9500, 2800, 3050], [12000, 3200, 3600]], wiellader: [[5200, 1750, 2450], [6200, 2200, 2800], [8300, 2750, 3450]], 'trekker-oplegger': [[13600, 2550, 4000], [15500, 2550, 4000]],
  'siergras-struisriet': [[1200, 500], [1800, 800]], 'siergras-pampasgras': [[1500, 1200], [2800, 2200]], lisdodde: [[1200, 400], [2200, 800]], zonnehoed: [[600, 400], [1000, 600]], sierui: [[600, 300], [1200, 600]], salie: [[400, 350], [700, 600]], margriet: [[400, 300], [800, 500]],
 
};

const number = (v) => String(v).replace('.', ',');
/** The text with the numbers of the first type replaced by those of a new one, each once. */
function follow(text, keys, from, to) {
  const left = new Set(keys);
  return text.replace(/\d+(?:[.,]\d+)?/g, (token) => {
    const key = [...left].find((k) => number(from[k]) === token.replace('.', ','));
    if (!key) return token;
    left.delete(key);
    return number(to[key]);
  });
}
/** The types of a component with those of its range. */
export function ranged(id, types) {
  const [first] = types;
  const taken = new Set(types.map((t) => t.id));
  const keys = Object.keys(first.values).filter((k) => typeof first.values[k] === 'number');
  const extra = (SIZES[id] ?? []).map((row) => {
    const values = { ...first.values, ...Object.fromEntries(row.map((v, i) => [keys[i], v])) };
    const put = (text) => follow(text, keys, first.values, values);
    const type = { ...first, id: put(first.id), name: put(first.name), names: first.names.map((n) => ({ ...n, text: put(n.text) })), aliases: [...new Set(first.aliases.map(put))], values };
    if (taken.has(type.id) || type.name === first.name) throw new Error(`${id}: size ${row.join(' x ')} does not show in its name`);
    taken.add(type.id);
    return type;
  });
  return [...types, ...extra];
}
