// Components that were drawn again in more detail. Their first, plain shape is still in an older
// import script, because names and sizes are read from there; only the script named here writes them.
import { basename } from 'node:path';

const OWNERS = {
  'import-renew-services.mjs': [
    'patchkast', 'netwerkswitch', 'camera', 'intercom', 'kaartlezer', 'deurbel', 'sirene', 'bewegingsmelder-plafond', 'sleutelkluis',
    'kleefmagneet', 'vlammelder', 'lijnrookmelder', 'sprinkler-hangend', 'sprinkler-staand', 'meterkast', 'thermostaat', 'wandlamp-uplight',
    'mv-box', 'brandslanghaspelkast', 'luchtbehandelingskast', 'luchtbehandelingskast-modulair', 'plafondventilator', 'luchtgordijn',
    'ventilatorconvector', 'membraanexpansievat', 'expansievat', 'centrifugaalpomp', 'inlinepomp',
  ],
  'import-renew-stairs-roofs.mjs': [
    'trap-hout', 'betontrap', 'spiltrap', 'vlizotrap', 'ladder', 'trapleuning', 'kapspant', 'nokvorst', 'daktrim', 'loodslabbe',
    'dakkapel-plat', 'dakkapel-aangekapt', 'dakkapel-zadeldak', 'hellingbaan',
  ],
  'import-renew-interior.mjs': [
    'bureau-hoek', 'studiecel', 'bibliotheekstelling', 'legkast', 'legkast-dicht', 'boekenkast', 'kledingkast', 'salontafel', 'balie',
    'inbouwhaard', 'schoolbord', 'spreekgestoelte', 'kassameubel', 'ligstoel', 'rolcontainer', 'eenpersoonsbed', 'tweepersoonsbed',
    'loopband', 'hometrainer', 'spiegel-ovaal', 'wastafel', 'toilet-staand', 'wandcloset', 'gevelkraan',
  ],
  'import-renew-openings.mjs': [
    'schuifpui', 'draaikiepraam', 'raam-met-roeden', 'vast-kozijn', 'stelkozijn', 'platdakraam', 'lichtkoepel-piramide', 'dakraam-hout',
    'zonnescherm-screen', 'rolluik', 'sectionaaldeur', 'roldeur',
  ],
  'import-renew-outdoor.mjs': [
    'brievenbus', 'informatiebord', 'basketbalpaal', 'haltepaal', 'parkeerautomaat', 'straatkast', 'schommel', 'bouwkeet',
    'carport', 'serre', 'pergola', 'tuinhuis', 'brugleuning-beton', 'toiletcabine-mobiel', 'traphekje',
  ],
  'import-transport.mjs': [
    'roltrap', 'traplift', 'plateaulift', 'dockleveller', 'liftkooi',
  ],
  'import-upgrade-building.mjs': [
    'poer-twee-palen', 'poer-drie-palen', 'poer-kelk', 'poer-kelk-opgezet', 'poer-opstorting', 'poer-trapezium', 'damwand-hout', 'keerwand-l',
    'keerwand-t', 'stelconplaat', 'dockvloerplaat-beton', 'put-beton', 'binnendeur-hout', 'deur-dubbel', 'kruipluik', 'vloerluik', 'dakluik',
    'balustrade-glas', 'balustrade-plaat', 'borstwering-sandwich', 'boeiboord', 'schutting', 'vlonder', 'bakfiets', 'motorfiets', 'abri',
    'fietsoverkapping', 'laadpaal', 'brugligger-i', 'brugligger-u', 'brugligger-koker', 'brugpijler-v',
  ],
  'import-more-mep.mjs': ['verdeler-vloerverwarming'],
  'import-upgrade-structure.mjs': [
    'poer-vier-palen', 'poer-vijf-palen', 'poer-zes-palen', 'raatligger', 'cellenligger', 'plaatligger', 'c-gording', 'z-gording', 'sigma-gording', 'hoedprofiel',
    'balk-beton', 'ligger-beton-l', 'ligger-beton-t', 'kolom-beton', 'kolom-beton-prefab', 'kolom-beton-rond',
  ],
  'import-upgrade-interior.mjs': [
    'urinoir', 'wastafelkraan', 'douchebak', 'bad', 'bad-vrijstaand', 'bidet', 'bekersifon', 'hoekstopkraan', 'close-in-boiler', 'drinkfontein',
    'schaamschot', 'toiletrolhouder', 'zeepdispenser', 'spiegel-wand', 'planchet', 'oven', 'magnetron', 'vaatwasser', 'wasmachine', 'wasdroger',
    'koelkast-tafelmodel', 'koel-vriescombinatie', 'vriezer', 'koelkast-amerikaans', 'keukenonderkast', 'keukenbovenkast', 'keukenladekast',
    'keukenkast-hoog', 'keukenhoekkast', 'afzuigkap-wand', 'afzuigkap-eiland', 'beeldscherm', 'laptop', 'televisie', 'projector', 'projectiescherm',
    'lockerkast', 'prullenbak', 'tafel-rond', 'stoel', 'bureau', 'bureaustoel', 'bank',
  ],
  'import-upgrade-services.mjs': [
    'radiator', 'cv-ketel', 'zonnepaneel', 'kabelgoot', 'brandklep-rechthoekig', 'bocht-rechthoekig-schoepen', 'sprong-rechthoekig', 'afsluiter',
    't-stuk-koper', 'afvoerbuis', 'bocht-afvoer', 'vloerput', 'kanaal-rechthoekig', 'kanaal-rond', 't-stuk-rond', 'kruisstuk-rond',
    'vav-regelaar-rond', 'geluiddemper-rond', 'geluiddemper-rechthoekig', 'afzuigventiel', 'buisventilator', 'brandblusser', 'rookmelder',
    'thermische-melder', 'handbrandmelder', 'brandbel', 'flitslicht', 'bewegingsmelder-wand', 'noodverlichting', 'vluchtrouteaanduiding',
    'downlight', 'wandarmatuur-buiten', 'wandcontactdoos', 'schakelaar', 'serieschakelaar', 'noodstopschakelaar', 'handendroger', 'thuisbatterij',
    'luidspreker-wand', 'luidspreker-plafond', 'domecamera',
  ],
};
const OWNER = new Map(Object.entries(OWNERS).flatMap(([file, ids]) => ids.map((id) => [id, file])));

/** Whether the script that runs now is the one that writes this component. */
export const writes = (id, script = process.argv[1] ?? '') => !OWNER.has(id) || OWNER.get(id) === basename(script.replaceAll('\\', '/'));
