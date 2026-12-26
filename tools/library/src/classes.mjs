// Which class of the element systems a component belongs to. NL-SfB 2005 and STABU-Element
// share their first four digits; STABU-Element adds two for the material or the kind.
// Only codes stand here: the names belong to their owners and are behind the links.
const NLSFB = 'https://identifier.buildingsmart.org/uri/nlsfb/nlsfb2005/2.2/class/';
const ETIM = 'https://identifier.buildingsmart.org/uri/etim/etim/10.1/class/';
/** The list of STABU-Element that Bonsai publishes. It is the edition of 1991, which has no newer one in this form. */
const STABU = 'https://github.com/IfcOpenShell/IfcOpenShell/blob/v0.9.0/src/bonsai/bonsai/bim/data/classifications/STABU-Element%20(6%20Cijfers).ifc';

/** bSDD writes a group of two digits with a point behind it. */
export const nlsfbUri = (code) => `${NLSFB}${/^\d\d$/.test(code) ? `${code}.` : code}`;

// The first rule that fits an ID: the most precise code that holds for every size.
const ELEMENTS = [
  // Ground, foundations and piles.
  [/^kelder/, '28.31.43'], [/^damwand-(hout|houten-planken)$/, '11.15.21'], [/^damwand-beton$/, '11.15.24'], [/^(damwand|combiwand)/, '11.15.22'], [/^groutanker/, '17.13.11'],
  [/^vorstrand-prefab$/, '16.12.42'], [/^mortelschroefpaal$/, '17.12.10'], [/^houten-paal$/, '17.21.11'], [/^heipaal-/, '17.21.12'], [/^(stalen-buispaal-voetplaat|stalen-h-paal)$/, '17.21.13'], [/^vibropaal$/, '17.22'],
  // Walls, floors, stairs, roofs and structure.
  [/^hsb-buitenwand$/, '21.23.18'], [/^glazenbouwsteen$/, '21.11.61'], [/^sandwichwand-beton$/, '21.21.42'], [/^borstwering-sandwich$/, '21.25.42'], [/^vliesgevel-/, '21.14.20'], [/^metalstudwand/, '22.13'],
  [/^(appartementenvloer|combinatievloer|isolatieplaatvloer|kanaalplaatvloer|ps-isolatievloer|ribbenvloer|siegwartvloer|tt-plaatvloer)$/, '23.21.42'], [/^(massieve-plaatvloer|breedplaatvloer|bollenplaatvloer|leidingplaatvloer|staalplaatbetonvloer)$/, '23.21'],
  [/^(clt-vloer-klh|houten-balklaag)$/, '23.21.10'], [/^balkonplaat-prefab$/, '23.22.42'], [/^(trap-hout|vlizotrap|ruimtebesparende-trap)$/, '24.10.11'], [/^betontrap$/, '24.11.14'], [/^bordes-beton$/, '24.15.14'], [/^spiltrap$/, '24.13'],
  [/^(kapspant|sporenkapelement)$/, '27.22.11'], [/^dakplaat-staal$/, '27.21.12'],
  [/^((kolom|ligger)-(he|ipe|inp|unp|upe|buis|koker|thq|ifb|sfb|hoed)|c-gording|cellenligger|hoedprofiel|hoedligger-gelast|windverband)/, '28.11.21'],
  [/^ligger-gelamineerd-vuren$/, '28.11.11'], [/^(balk-beton|kolom-beton|kolom-beton-rond|kolom-beton-ovaal)$/, '28.11.41'], [/^(kolom-beton-|ligger-beton-|dakligger-beton)/, '28.11.42'],
  // Openings and finishes.
  [/^raam-vast-reynaers/, '31.21.22'], [/^vast-kozijn$/, '31.21'], [/^raam-rond$/, '31.21'], [/^deur-buiten-reynaers/, '31.31.22'], [/^schuifpui$/, '31.32.30'], [/^(tourniquetdeur|veiligheidstourniquet)$/, '31.34.30'], [/^(binnendeur-hout|deur-binnen-reynaers)/, '32.31'],
  [/^lichtkoepel/, '37.21.11'], [/^lichtstraat$/, '37.21.30'], [/^dakraam-hout$/, '37.22.20'], [/^dakluik$/, '37.22.28'], [/^verhoogde-vloer$/, '43.12.10'], [/^(dakpannen|keramische-dakpan|gevelpan|nokvorst-kraag|felsplaat-zink|roevenbekleding-zink)$/, '47.12'],
  // Heating, water and drainage.
  [/^cv-ketel$/, '51.21'], [/^warmtepomp-buitenunit$/, '51.51'], [/^zonnecollector$/, '51.52'], [/^brandstoftank$/, '51.29'],
  [/^(geberit-pluvia|pluviatrechter|dakafvoer)/, '52.11'], [/^hemelwaterafvoer$/, '52.12'], [/^(geberit-(pe|silent|brandmanchet)|afvoerbuis|bocht-afvoer|dakontluchting)/, '52.2'], [/^vloerput$/, '52.3'],
  [/^watermeter$/, '53.11'], [/^hydrofoor$/, '53.14'], [/^watertank$/, '53.19'], [/^(boiler-staand|close-in-boiler)$/, '53.21'], [/^doorstroomverwarmer$/, '53.23'], [/^geberit-mapress-koper-gas/, '54.11'],
  [/^(drycooler|koeltoren)$/, '55.2'], [/^(koelmachine-lucht|condensor-lucht|condensing-unit)$/, '55.21'], [/^(inlinepomp|luchtafscheider-tangentieel)$/, '56.10'], [/^radiator$/, '56.11.11'], [/^plintconvector$/, '56.12'], [/^verdeler-vloerverwarming$/, '56.13'], [/^thermostaat$/, '58.11'],
  // Air.
  [/^(raamventilatierooster|duco-(raam|klep))/, '57.11'], [/^(buitenluchtrooster|dakkap)/, '57.1'], [/^(afzuigventiel|dakventilator|mv-box)$/, '57.31'], [/^(wtw-unit|duco-wtw|ventilatie-unit-klaslokaal)$/, '57.52'],
  [/^(luchtbehandelingskast|kanaalbatterij)/, '57.71'], [/^(ventilatorconvector|inductie-unit|luchtgordijn)/, '57.61'],
  [/^((bocht|broekstuk|eindkap|geluiddemper|kanaal|koppelstuk|kruisstuk|sprong|t-stuk|verloop|volumeregelaar|brandklep|vav-regelaar)-(rechthoekig|rond|spiraal|kanaal|ovaal)|coulissendemper|deurrooster|inregelklep-rond|inspectierooster|kleppenregister|oplegplenum|overstroomrooster|pcm-element|plafondrooster|rooster-|stikstoffilter|straal|vloerrooster|wandrooster|zakkenfilter)/, '57'],
  // Electricity, light, communication, safety and transport.
  [/^noodstroomaggregaat$/, '61.11.1'], [/^zonnepaneel$/, '61.11.5'], [/^windturbine-klein$/, '61.11.6'], [/^transformator$/, '61.41'], [/^(verdeelinrichting|meterkast)$/, '61.51'], [/^((bocht|kruisstuk|t-stuk|verloop)-kabel|bocht-installatiebuis|installatiebuis|kabelgoot|ladderbaan|lasdoos|sok-installatiebuis|schuifsok-installatiebuis|buiszadel|trekdoos)/, '61.32'],
  [/^(krachtstroomcontactdoos|wandcontactdoos|handendroger)$/, '62.2'], [/^(noodverlichting|vluchtrouteaanduiding)$/, '63.2'], [/^(armatuur-paneel|downlight|hanglamp|lijnarmatuur|plafondlamp|wandlamp|schakelaar)/, '63.11'],
  [/^(camera|domecamera)$/, '64.31'], [/^(codepaneel|kaartlezer)$/, '65.22'], [/^(datapunt|patchkast)$/, '64.41'], [/^intercom$/, '64.22'], [/^deurbel$/, '64.14'], [/^wandklok$/, '64.13'], [/^kleefmagneet$/, '65.12'],
  [/^bewegingsmelder/, '65.21'], [/^(alarmklep-sprinkler|blusdeken|brandblusser|brandkraan|brandslanghaspel|brandweeraansluiting|droge-blusleiding|sprinkler)/, '65.13'], [/^(brandbel|brandmeldcentrale|flitslicht|handbrandmelder|rookmelder|sirene|thermische-melder)$/, '65.11'],
  [/^liftkooi$/, '66.1'], [/^plateaulift$/, '66.14'], [/^dockleveller$/, '66.32'], [/^roltrap$/, '66.21'], [/^traplift$/, '66.13'],
  // Fixed and loose fittings.
  [/^(balie|kleedbank)$/, '72.11'], [/^keuken(boven|hoek|lade|onder)?(kast|blad)/, '73.11'], [/^(afzuigkap|bakplaat|fornuis|friteuse|koel|koffiemachine|kookplaat|magnetron|oven$|vaatwasser|vriezer|wijnkoeler)/, '73.12'],
  [/^(toilet-miva|wastafel-miva|douchezitje|toiletbeugel)$/, '74.12'], [/^(spiegel-|bekersifon|hoekstopkraan)/, '74.13'], [/^(bad|bad-vrijstaand|bidet|douche|douchebak|drinkfontein|fontein|spoeltafel|toilet-|uitstortgootsteen|urinoir|wandcloset|wastafel|wastafel-rond|wastrog|whirlpool)/, '74.11'],
  [/^(bibliotheekstelling|legkast|palletstelling)/, '76.11'], [/^(televisie|smartboard|waterkoeler)$/, '82.22'], [/^ziekenhuisbed$/, '82.21'], [/^picknicktafel$/, '90.71'],
  [/^(bank|barkruk|bijzettafel|boekenkast|archiefkast|bureau|eenpersoonsbed|eettafel|fauteuil|kapstok|kledingkast|kruk|ladekast|nachtkastje|poef|prullenbak|salontafel|scheidingswand-kantoor|stapelbed|stoel|tafel-rond|theaterstoel|tv-meubel|tweepersoonsbed|wachtkamerbank)/, '82.11'],
  // The site of a building.
  [/^(stapelmuur|schanskorf)$/, '90.44'], [/^schutting$/, '90.32'], [/^(boombank$|boomrooster$|grijsen-nietje|falco-|haltepaal$|fietskluis|parkeerautomaat)/, '90.71'], [/^(boom|heg$|struik|haag-|leiboom|dakboom|blokboom|knotwilg|fruitboom|buxusbol|zuil-taxus|bosplantsoen|siergras-|riet$|lisdodde|lavendel|zonnehoed|sierui|salie|margriet|varen$|bamboe$|plantvak|bodembedekker|grasveld|klimplant)/, '90.42'], [/^(bouwhek|dranghek|spijlenhekwerk|staafmathekwerk)$/, '90.32'], [/^draaipoort$/, '90.34'], [/^parkeervakken$/, '90.41'], [/^afzetpaal/, '90.33'], [/^slagboom$/, '90.34'], [/^pergola$/, '90.45'], [/^(keerwand-|bosch-)/, '90.44'], [/^(straatkolk|tbs-straatkolk|trottoirkolk|inspectieput-|put-kunststof|infiltratie|uitstroombak|rioolbuis-|drainagebuis|putrand-|lijngoot)/, '90.52'],
  [/^lichtmast/, '90.63'], [/^informatiebord$/, '90.72'], [/^(bloembak|plantenbak-beton|fietsenrek|fietsbeugel|speeltoestel-glijbaan|klimrek|tafeltennistafel|basketbalpaal|vlaggenmast)$/, '90.71'],
  [/^(verharding-(betonstraatsteen|straatbaksteen))$/, '90.41.11'], [/^(verharding-betontegel|betontegel|trottoirtegel|noppentegel|ribbeltegel)$/, '90.41.12'], [/^straatsteen$/, '90.41.11'], [/^verharding-asfalt$/, '90.41.13'], [/^(verharding-|stelconplaat|gazonband|opsluitband|trottoirband|rijwielpadband|struyk-|bochtband|inritblok|molgoot|grasbetontegel|verkeersdrempel)/, '90.41'],
];

// ETIM 10.1 (ODC-By), for what is bought as an installation product or a fastener.
const PRODUCTS = [
  [/^(slotbout|flensbout|bolkopbout|verzonken-binnenzeskantbout)$/, 'EC003861'], [/^(zeskantmoer|lage-moer|borgmoer|dopmoer|flensmoer)$/, 'EC003863'], [/^(sluitring|carrosseriering|volgring-hout|volgplaat)$/, 'EC000098'],
  [/^veerring$/, 'EC002345'], [/^hamerkopbout/, 'EC002354'], [/^vleugelmoer$/, 'EC002347'], [/^verbindingsmoer$/, 'EC010592'], [/^oogmoer$/, 'EC002366'], [/^inslagmoer$/, 'EC004206'],
  [/^(oogbout|scharnieroogbout)$/, 'EC002367'], [/^schroefoog$/, 'EC002368'], [/^u-beugel$/, 'EC002370'], [/^d-sluiting$/, 'EC002371'], [/^draadeind$/, 'EC000028'],
  [/^nylonplug$/, 'EC000089'], [/^slagplug$/, 'EC000097'], [/^hollewandplug$/, 'EC000040'], [/^isolatieplug$/, 'EC004186'], [/^schroefhaak$/, 'EC000092'], [/^schroefduim$/, 'EC002361'],
  [/^stelschroef$/, 'EC002390'], [/^stokschroef$/, 'EC002392'], [/^blindklinknagel$/, 'EC002339'], [/^splitpen$/, 'EC003020'],
  [/^pomp-gedeeld-huis$/, 'EC004577'], [/^condensor-lucht$/, 'EC003842'], [/^waterontharder$/, 'EC011732'], [/^opslagtank-(staand|liggend)$/, 'EC012339'], [/^inlinepomp$/, 'EC011333'], [/^kanaal-ovaal$/, 'EC011217'], [/^koppelstuk-ovaal$/, 'EC011264'], [/^eindkap-ovaal$/, 'EC011265'], [/^sok-installatiebuis$/, 'EC000939'],
  [/^schuifafsluiter$/, 'EC010163'], [/^klepafsluiter$/, 'EC010120'], [/^vlinderklep$/, 'EC010910'], [/^terugslagklep$/, 'EC011469'],
  [/^terugslagklep-tussenbouw$/, 'EC010596'], [/^veiligheidsventiel$/, 'EC011311'], [/^drukreduceerventiel$/, 'EC010122'], [/^magneetklep$/, 'EC010261'],
  [/^terugstroombeveiliger$/, 'EC004501'], [/^(vuilfilter-y|korffilter)$/, 'EC010151'], [/^luchtafscheider$/, 'EC010260'], [/^manometer$/, 'EC011170'],
  [/^thermometer$/, 'EC010059'], [/^thermostaat$/, 'EC010927'], [/^expansievat$/, 'EC010958'], [/^verdeler-vloerverwarming$/, 'EC010292'],
  [/^warmtewisselaar-buizen$/, 'EC011736'], [/^warmtepomp-buitenunit$/, 'EC012035'], [/^radiator$/, 'EC011022'], [/^zonnepaneel$/, 'EC001746'],
  [/^wtw-unit$/, 'EC011285'], [/^(bocht-rechthoekig|bocht-rechthoekig-schoepen)$/, 'EC010056'], [/^bocht-rond$/, 'EC010121'], [/^kanaal-rechthoekig$/, 'EC010137'],
  [/^sprong-rechthoekig$/, 'EC010203'], [/^kruisstuk-rond$/, 'EC010051'], [/^(brandklep-kanaal|brandklep-rechthoekig)$/, 'EC010352'], [/^(brandklep-kanaal-rond|brandklep-rond)$/, 'EC010354'],
  [/^geluiddemper-rechthoekig$/, 'EC010346'], [/^luchtgordijn$/, 'EC010007'], [/^(overstroomrooster-(brandwerend|regelbaar))$/, 'EC010230'], [/^buitenluchtrooster$/, 'EC010275'],
  [/^(plafondrooster-geperforeerd|wandrooster-geperforeerd)$/, 'EC010156'], [/^vloerrooster-rond$/, 'EC010634'], [/^ladderbaan$/, 'EC000854'], [/^kabelgoot$/, 'EC000047'],
  [/^(bocht-kabelladder|bocht-kabelladder-verticaal)$/, 'EC001535'], [/^bocht-kabelgoot$/, 'EC002400'], [/^t-stuk-kabelladder$/, 'EC001540'], [/^t-stuk-kabelgoot$/, 'EC001544'],
  [/^kruisstuk-kabelladder$/, 'EC001559'], [/^kruisstuk-kabelgoot$/, 'EC001542'], [/^verloop-kabelladder$/, 'EC001011'], [/^installatiebuis$/, 'EC001174'],
  [/^bocht-installatiebuis$/, 'EC000936'], [/^wandcontactdoos$/, 'EC000125'], [/^verdeelinrichting$/, 'EC000214'], [/^handendroger$/, 'EC001212'],
  [/^(armatuur-paneel|plafondlamp-rond|wandlamp-bol|wandlamp-uplight|wandarmatuur-buiten)$/, 'EC002892'], [/^lijnarmatuur$/, 'EC000109'], [/^(hanglamp-(koepel|schijf))$/, 'EC001743'], [/^(downlight|schijnwerper)$/, 'EC001744'],
  [/^vloerlamp$/, 'EC000300'], [/^tafellamp$/, 'EC000302'], [/^(noodverlichting|vluchtrouteaanduiding)$/, 'EC001957'], [/^(lichtmast-(klassiek|uithouder)|paalarmatuur)$/, 'EC000062'],
  [/^(camera|domecamera)$/, 'EC001511'], [/^intercom$/, 'EC003603'], [/^deurbel$/, 'EC000132'], [/^wandklok$/, 'EC000338'],
  [/^(rookmelder|thermische-melder)$/, 'EC001763'], [/^(bewegingsmelder-(plafond|wand))$/, 'EC001762'], [/^handbrandmelder$/, 'EC001765'], [/^brandmeldcentrale$/, 'EC002685'],
  [/^blusdeken$/, 'EC011054'], [/^brandblusser$/, 'EC011055'], [/^brandslanghaspel$/, 'EC010264'], [/^brandslanghaspelkast$/, 'EC004361'],
  [/^brandkraan-bovengronds$/, 'EC011387'], [/^(bad|bad-vrijstaand)$/, 'EC011609'], [/^douchebak$/, 'EC011443'], [/^bidet$/, 'EC010126'],
  [/^urinoir$/, 'EC010235'], [/^(wandcloset|toilet-staand)$/, 'EC011289'], [/^(toilet-(inbouwreservoir|miva))$/, 'EC004653'], [/^(wastafel|wastafel-rond|wastafel-miva|fontein)$/, 'EC011550'],
  [/^wastafelkraan$/, 'EC011328'], [/^keukenmengkraan$/, 'EC011431'], [/^badkamermeubel$/, 'EC011381'], [/^bekersifon$/, 'EC010195'],
  [/^douchezitje$/, 'EC010872'], [/^schaamschot$/, 'EC011001'], [/^(spiegel-(ovaal|wand))$/, 'EC010550'], [/^douchegoot$/, 'EC011720'],
  [/^(geberit-(omega|sigma)\d+)$/, 'EC010063'], [/^geberit-ap140$/, 'EC010864'], [/^draingoot$/, 'EC011737'], [/^vloerput$/, 'EC010284'],
  [/^(bakgoot|mastgoot)$/, 'EC010280'], [/^gootbeugel$/, 'EC011447'], [/^dakafvoer$/, 'EC010278'], [/^wasmachine$/, 'EC000638'],
  [/^wasdroger$/, 'EC000639'], [/^vaatwasser$/, 'EC000633'], [/^(koelkast-(tafelmodel|amerikaans))$/, 'EC000628'], [/^koel-vriescombinatie$/, 'EC000629'],
  [/^vriezer$/, 'EC000630'], [/^wijnkoeler$/, 'EC001858'], [/^magnetron$/, 'EC000661'], [/^oven$/, 'EC001859'],
  [/^(kookplaat-(elektrisch|gas))$/, 'EC000664'], [/^(afzuigkap-(wand|eiland))$/, 'EC000655'], [/^friteuse$/, 'EC000589'], [/^koffiemachine$/, 'EC000598'],
  [/^televisie$/, 'EC001630'], [/^fietsenrek$/, 'EC003977'], [/^palletstelling$/, 'EC004066'], [/^(legkast|bibliotheekstelling)$/, 'EC004064'],
  [/^(lichtkoepel|lichtkoepel-piramide)$/, 'EC011752'], [/^(wapeningsstaaf|stek-recht)$/, 'EC003184'], [/^betonschroef$/, 'EC002910'], [/^nagel$/, 'EC000103'],
  [/^(plaatschroef|zelfborende-schroef)$/, 'EC000889'], [/^(schroef-torx|houtdraadbout|tellerkopschroef)$/, 'EC002385'], [/^(zeskantbout|binnenzeskantbout)$/, 'EC003861'], [/^chemisch-anker$/, 'EC002393'],
  [/^doorsteekanker$/, 'EC000048'], [/^kogelafsluiter-flens$/, 'EC011343'], [/^verloop-(rechthoekig|rond|rechthoekig-rond)$/, 'EC010935'],
];

const find = (rules, id) => rules.find(([test]) => test.test(id))?.[1];
const four = (code) => code.split('.').slice(0, 2).join('.');
/** The classification of a component with its codes made complete and its links made right. */
export function classify(fullId, classification) {
  const id = fullId.replace(/^nl-/, '');
  const element = find(ELEMENTS, id);
  const kept = classification.filter((c) => !['STABU-Element', 'ETIM 10.1'].includes(c.system)).map((c) => {
    if (c.system !== 'NL-SfB 2005') return c;
    const code = element ? four(element) : c.code;
    return code ? { system: c.system, code, uri: nlsfbUri(code) } : c;
  });
  const own = kept.find((c) => c.system === 'NL-SfB 2005')?.code;
  const product = find(PRODUCTS, id);
  return [...kept,
    ...(own ? [{ system: 'STABU-Element', code: element ?? own, uri: STABU }] : []),
    ...(product ? [{ system: 'ETIM 10.1', code: product, uri: `${ETIM}${product}` }] : [])];
}
/** The same component document with its codes; another document stays as it is. */
export function classified(document) {
  // The parts of details have their own coding.
  if (!document.data.some((n) => n.attributes?.['openaec::library::family'] && !n.path.includes('/detailonderdelen/'))) return document;
  return { ...document, data: document.data.map((n) => {
    const family = n.attributes?.['openaec::library::family'];
    return family ? { ...n, attributes: { ...n.attributes, 'openaec::library::classification': classify(family.id, n.attributes['openaec::library::classification'] ?? []) } } : n;
  }) };
}

// Street parts that came in with other sets, by the kind they are shown under.
const KINDS = [
  [/^(lichtmast|lichtmast-klassiek|lichtmast-uithouder|paalarmatuur|mast-hout|laadpaal|slagboom|geleiderail|geleidebarrier-beton|varkensrug|wielstop|afzetpaal-(beton|verzinkbaar)|parkeervakken)$/, 'traffic'],
  [/^(fietsenrek|fietsbeugel|vlaggenmast|informatiebord|picknicktafel|ondergrondse-container|tafeltennistafel|basketbalpaal|klimrek|speeltoestel-glijbaan)$/, 'street'],
];
/** The kind a component is shown under: that of its set, unless it is a street part. */
export const kindOf = (id, kind) => KINDS.find(([name]) => name.test(id))?.[1] ?? kind;
