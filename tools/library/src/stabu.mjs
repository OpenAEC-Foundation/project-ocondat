// The chapter of a STABU specification in which the work with a component is described. STABU divides
// by kind of work and NL-SfB by building element, so the two numbers have nothing to do with each
// other: a hollow-core floor is element 23.21 and chapter 23, a sand-lime wall is 21.21 and chapter 22.
// What a chapter is about stands here in words of our own. The numbers were read in public
// specifications on 28 December 2026.
export const STABU_SOURCE = 'https://ketenstandaard.nl/stabu-facts/wat-is-de-stabu2-besteksystematiek/';

/** The chapters that are used, each in our own words. */
export const CHAPTERS = {
  '05': ['bouwplaats', 'building site'], 12: ['grondwerk', 'earthworks'], 14: ['riolering buiten', 'drains outside'], 15: ['bestrating', 'paving'],
  16: ['beplanting', 'planting'], 17: ['inrichting van het terrein', 'site furnishing'], 20: ['palen en damwanden', 'piles and sheet piling'], 21: ['beton in het werk', 'concrete on site'],
  22: ['metselwerk', 'masonry'], 23: ['prefab beton en steen', 'precast concrete and stone'], 24: ['timmerwerk ruwbouw', 'structural carpentry'], 25: ['staalbouw', 'structural steelwork'],
  26: ['bouwkundige kanalen', 'builders’ ducts and flues'], 30: ['kozijnen, ramen en deuren', 'frames, windows and doors'], 31: ['gevelbekleding als systeem', 'cladding systems'], 32: ['trappen en leuningen', 'stairs and railings'],
  33: ['dakbedekking', 'roof covering'], 34: ['glas', 'glazing'], 35: ['natuursteen en kunststeen', 'natural and cast stone'], 36: ['voegen dichten', 'sealing of joints'], 38: ['zonwering en luiken', 'sun blinds and shutters'],
  40: ['stucwerk', 'plastering'], 41: ['tegelwerk', 'tiling'], 42: ['dekvloeren', 'screeds and raised floors'], 43: ['metaal en kunststof afbouw', 'metal and plastic finishing'], 44: ['plafonds en lichte wanden', 'ceilings and light partitions'],
  45: ['timmerwerk afbouw', 'finishing carpentry'], 47: ['inrichting binnen', 'fittings inside'], 48: ['vloerbedekking', 'floor covering'], 50: ['goten en regenwater', 'gutters and rainwater'], 51: ['riolering binnen', 'drains inside'],
  52: ['water', 'water'], 53: ['sanitair', 'sanitary ware'], 54: ['brandbestrijding', 'fire fighting'], 55: ['gas', 'gas'], 56: ['perslucht en vacuüm', 'compressed air and vacuum'],
  60: ['verwarming', 'heating'], 61: ['ventilatie en luchtbehandeling', 'ventilation and air treatment'], 62: ['koeling', 'cooling'], 68: ['regeling', 'controls'], 70: ['elektra', 'electricity'], 75: ['communicatie en beveiliging', 'communication and security'],
  78: ['gebouwbeheer', 'building management'], 80: ['liften', 'lifts'], 81: ['roltrappen', 'escalators'], 82: ['hijsen en heffen', 'hoisting and lifting'], 84: ['gevelonderhoud', 'facade maintenance'],
};

// Components whose chapter does not follow from the element they belong to.
const OWN = [
  // Structure and walls.
  [/^(staalplaatbetonvloer|zwaluwstaartplaat|stalen-latei)/, 25], [/^dakplaat/, 33], [/^(troggewelf|hourdisvloer|stoep-gemetseld)$/, 22], [/^latei-/, 23], [/^(betonvoet|fundering-)/, 21], [/^(funderingsbalk|funderingsrib|poer|landhoofd|brugpijler)/, 21],
  [/^(betontrap|bordestrap-beton|wenteltrap-beton|bordes(-beton)?$|balkonplaat|galerij|trapkop|koudebrugblok|brugdekplaat|kokerligger-brug|stapelblok|kantplank-beton|penant-beton)/, 23], [/^(schoeck-|koudebrugonderbreking|bouwstaalnet|wapenings|betonlaag|vloerdruklaag|voegenband|waterkeringsplaat|injectieslang|zwelband|gb-(kimanker|metalen-|hoekstuk-randkist|randbekisting|betonkader|matrand|rb-))/, 21],
  [/^(sandwichpaneel|binnendoos|gevelplaat|golfplaat|designgevelplaat|gevelcassette|gevelbekleding|kouddakplaat)/, 31], [/^(zweeds-rabat|bevelsiding|rabatdeel|rhombusdeel)$/, 24], [/^(staalframewand|gevelregel|vakwerkspant-staal|polonceauspant)/, 25], [/^(hsb-|clt-|houten-i-ligger|houten-deel|heco-topix|heco-ufix|rothoblaas-)/, 24],
  [/^(paneelwand|metalstudwand|plafond-|inteco-|systeemplafond|cassetteplafond|caisson|lichtkoof|gordijnkoof)/, 44], [/^(tongewelf|kruisgewelf|kloostergewelf|koepel-|kruisribgewelf|schoorsteen-metselwerk|kantelen|fabrieksschoorsteen|open-haard-gemetseld|schouw-keuken|rookkanalen|smidse|regenbak-gemetseld|lintvoegwapening|spouwankerrail|gb-(instortanker|lijmkozijn|kozijnwandanker|kimblok))/, 22],
  [/^(rookgas|schoorsteen(kap|-)|geveldoorvoer)/, 26], [/^kolom-geklonken$/, 25], [/^(zuil-(toscaans|dorisch|ionisch|corinthisch|composiet|egyptisch|romaans)|hoofdgestel)/, 35], [/^kolom-gietijzer$/, 25],
  // Stone and lead of an ornament, of a sill or a coping.
  [/^(vensteromlijsting|deuromlijsting|serliana|poort-pilasters|lijst-|rozet|sluitsteen|console-|kraagsteen|acroterium|pinakel|wimberg|maaswerk|roosvenster|baluster-natuursteen|balustrade-(natuursteen|steen)|traptrede-(hardsteen|terrazzo)|stoep-hardsteen|siervaas|obelisk|(sokkel|kordon|impost|eier|parel)lijst|kroonlijst-|meanderband|lopende-hond|vlechtband|archivolt|hoekblokken|weldorpel|neut$|vensterbank|schoorsteenmantel|fronton|nis-)/, 35], [/^(afdekband|raamdorpel-beton)/, 23], [/^raamdorpel$/, 41], [/^lood(loket|prop|slabbe)/, 22],
  // Openings.
  [/^(vensterglas|isolatieglas|glasklem)/, 34], [/^(rolluik|zonwering|zonnescherm|duco-(zonwering|schuifpaneel|vouwpaneel|screen)|storax-(zonwering|loggia))/, 38], [/^(kluisdeur|dockshelter)/, 30], [/^(stucplafond|pleisterlaag|lijst-stuc|kolomomkleding)/, 40],
  // Finishes.
  [/^(visgraatparket|entreemat|storax-(entreemat|mattegel)|vloerdeel-vuren)/, 48], [/^(kruipluik|vloerluik|storax-(vloerluik|kruipluik)|leidingdoorvoer)/, 43], [/^betonplint$/, 42], [/^(gipsplaatschroef|gipsblok)/, 44], [/^(isolatie(laag|wig|plug)|folie|heco-mms-therm|gb-eps-plug|lat$)/, 24], [/^(plaat|zetwerk|wandvlak)$/, 31], [/^isolatie(slang|beugel)/, 60], [/^raveelijzer$/, 23], [/^vliesgevel-/, 30], [/^kelder/, 23], [/^(brug-hout|vakwerkspant-hout)$/, 24], [/^vorstrand-prefab$/, 23], [/^(spouwanker|buitenschil|steenlaag)/, 22], [/^(glazenbouwsteen)$/, 22],
  // Services.
  [/^(dakkapel|gevelkroonlijst|kilgootprofiel-hout|bakgoot-klossen)/, 24], [/^(olieafscheider|pompput|putdeksel|infiltratie|regenwatertank)/, 14], [/^(draingoot)$/, 14], [/^(badkamerradiator|elektrische-cv)/, 60], [/^(rookluik|overdrukluik)$/, 30], [/^zonnedakpan$/, 70],
  [/^zwembadwarmtepomp$/, 60], [/^(zwembad|doseerunit|skimmer)/, 52], [/^(rookgordijn|pictogram|evacuatiestoel|verbandkast|aed-kast)/, 47], [/^oogspoelstation$/, 53], [/^(sleutelkast|sleutelkluis|postkast|inloopzuurkast|veiligheidskabinet|koelcel)$/, 47], [/^(deurdranger|draaideurautomaat|deuropener|magneetslot)/, 30], [/^(gevelonderhoud|gevelgondel)/, 84],
  [/^(abus-|bovenloopkraan|zwenkkraan|heftafel|transportband|ladderlift|dockleveller|hefbrug)/, 82], [/^(rolpad|roltrap)/, 81], [/^(toegangspoort|tourniquet-|snelpoort)/, 75], [/^(regelkast-gebouwbeheer|weerstation)$/, 78], [/^(koelmachine-water)$/, 62], [/^(keukenkraan|kokendwaterkraan|handendroger)/, 53], [/^afzuigkap-/, 61], [/^(wasmachine|wasdroger|beddenpaneel|plafondpendel|saunacabine|infraroodcabine|stoomcabine|hamambank)$/, 47],
  // Round the building.
  [/^(trottoirhelling|drempelhelling|hellingbaan)/, 15], [/^(vlonder|onderligger-hardhout|verkeersdrempel)/, 17], [/^mast-hout$/, 17], [/^wegprofiel$/, 15], [/^gb-hoeklijn-zandcementvloer$/, 42], [/^(europallet|heftruck|ibc-container)$/, '05'], [/^(hijs|kogelkopanker|gb-hijsogen)/, 23],
];
// Else the element says it. For the structure the last two digits are its material: 1 timber, 2 metal, 4 concrete.
const TIMBER = /^\d\d\.\d\d\.1\d$/;
const METAL = /^\d\d\.\d\d\.2\d$/;
const CAST = /^\d\d\.\d\d\.(14|41)$/;
const PRECAST = /^\d\d\.\d\d\.42$/;
const BY_ELEMENT = [
  [/^0\./, '05'], [/^1[13]/, 12], [/^16/, 21], [/^17/, 20], [/^21\.14/, 30], [/^21\.23/, 24], [/^21/, 22], [/^22/, 44], [/^23\.21$/, 23], [/^23/, 21], [/^24/, 32], [/^27\.21/, 33], [/^27/, 24], [/^28\.2/, 21], [/^28/, 25],
  [/^3[12]/, 30], [/^34/, 32], [/^37/, 30], [/^41/, 31], [/^42\.11/, 40], [/^42/, 45], [/^43/, 42], [/^44/, 32], [/^45/, 44], [/^47/, 33],
  [/^51/, 60], [/^52\.1/, 50], [/^52/, 51], [/^53/, 52], [/^54\.2/, 56], [/^54/, 55], [/^55/, 62], [/^56/, 60], [/^57/, 61], [/^58/, 68], [/^6[123]/, 70], [/^65\.13/, 54], [/^6[45]/, 75], [/^66/, 80], [/^67/, 68],
  [/^74/, 53], [/^75/, 84], [/^[78]/, 47], [/^90\.41/, 15], [/^90\.42/, 16], [/^90\.52/, 14], [/^90\.6/, 70], [/^90/, 17],
];
/** The number of the chapter for a component with the code of its element, or null for what no specification describes. */
export function chapterOf(id, element, category) {
  const own = OWN.find(([name]) => name.test(id))?.[1];
  let found = own;
  if (!found && category === 'sheetpiles') found = 20;
  if (!found && element) {
    if (/^(2|17)/.test(element)) found = /^17/.test(element) ? 20 : /^2[1378]/.test(element) && (TIMBER.test(element) ? 24 : /^27/.test(element) ? null : METAL.test(element) ? 25 : CAST.test(element) ? 21 : PRECAST.test(element) ? 23 : null);
    found ||= BY_ELEMENT.find(([code]) => code.test(element))?.[1];
  }
  return found ? String(found) : null;
}
