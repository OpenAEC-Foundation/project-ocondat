// The codes of civil works that belong to a component: the chapter of a RAW specification in which its
// work is described, its class in IMBOR of CROW and its concept in the object type library of
// Rijkswaterstaat. A class is only given where its definition fits the component as a whole.
// RAW: only numbers, read in public specifications on 1 January 2027; the words are our own.
// IMBOR 2025 is CC BY-ND 4.0 and is named here as it is; the library of Rijkswaterstaat is CC BY 4.0.
import { IMBOR, OTL } from './gww-codes.mjs';

export const RAW_SOURCE = 'https://www.crow.nl/raw';
/** The chapters that are used, each in our own words. */
export const RAW_CHAPTERS = {
  10: 'hekken, poorten en palen', 22: 'grondwerk', 23: 'drainage', 25: 'riolering', 26: 'kabels en mantelbuizen', 32: 'wegbebakening', 34: 'verlichting', 35: 'verkeerslichten', 36: 'geluidsschermen',
  41: 'funderingen', 42: 'betonconstructies', 43: 'staalconstructies', 44: 'houtconstructies', 47: 'kleine kunstwerken', 51: 'groen', 52: 'kust- en oeverwerk', 62: 'tijdelijke verkeersmaatregelen', 71: 'sport, spel en recreatie', 72: 'meubilair',
  80: 'funderingslagen', 81: 'asfalt', 82: 'betonverharding', 83: 'bestrating en kantopsluiting',
};

// The first rule that fits an id: RAW, IMBOR, Rijkswaterstaat.
const RULES = [
  // Piles and earth retaining.
  [/^(heipaal-|houten-paal$|stalen-h-paal$|stalen-buispaal|vibropaal$|mortelschroefpaal$|buisschroefpaal$|grondverdringende-schroefpaal$|schroefinjectiepaal$|micropaal$|paalfundering-)/, 41, 'Paalfundering', 'Paal'],
  [/^(damwand-deksloof|deksloof-)/, 41, null, 'Sloof'], [/^damwand-uitstroomklep$/, 41, null, 'Terugslagklep'], [/^combiwand$/, 41, 'Damwand', 'Combiwand'], [/^damwand-/, 41, 'Damwand', 'Damwand'],
  [/^(groutanker|strengenanker|klapanker|ankerscherm-legankers)/, 41, 'Verankering', 'Anker'], [/^ankerkop-afdekkap$/, 41], [/^gording-dubbel-unp$/, 41, null, 'Gording'], [/^stempel-buis$/, 41, null, 'Stempelbuis'],
  [/^berlinerwand$/, 41, null, 'Grondkering'], [/^beschoeiing-hout$/, 52, 'Beschoeiing', 'Beschoeiing'], [/^diepwand$/, 41, 'Diepwand', 'Diepwand'], [/^(bosch-|keerwand-)/, 42, 'Keermuur', 'Keerwand'], [/^(kademuur-blokken|zinkcaisson)$/, 42, 'Kademuur', null],
  [/^stapelblok$/, 42, null, 'Stapelement'], [/^stapelmuur$/, 42, 'Keermuur', null], [/^schanskorf$/, 52, 'Schanskorf', 'Schanskorf'], [/^peilbuis$/, 23, 'Peilbuis', 'Peilbuis'],
  // Bridges.
  [/^brug-hout$/, 44, 'Vaste brug', 'Brug vast'], [/^vakwerkbrug-fiets$/, 43, 'Vaste brug', 'Brug vast'], [/^brugligger-staal$/, 43, null, 'Langsligger'], [/^(brugligger-|kokerligger-brug)/, 42, null, 'Langsligger'], [/^brugdekplaat$/, 42, null, 'Dekconstructie'],
  [/^brugpijler-hamerstuk$/, 42, 'Pijler', 'Hamerstuk'], [/^brugpijler-/, 42, 'Pijler', 'Pijler'], [/^brugjuk$/, 42, null, 'Juk'], [/^landhoofd$/, 42, 'Landhoofd', null], [/^brugoplegging-rubber$/, 42, null, 'Oplegging'], [/^brugleuning/, 42, 'Leuning', 'Leuning'], [/^voegovergang-vinger$/, 43, 'Voegovergang', 'Vingervoegovergang'],
  // Water and quays.
  [/^stuw-schotbalken$/, 47, 'Schotbalkstuw', 'Stuw'], [/^stuw-klep$/, 47, 'Klepstuw', 'Stuw'], [/^sluisdeur-punt$/, 44, 'Sluisdeur', 'Puntdeur'], [/^vijzel-gemaal$/, 47, 'Vijzelpomp', 'Vijzel'], [/^vistrap$/, 47, 'Vistrap', 'Vistrap'],
  [/^(kadebolder|dubbele-bolder)$/, 43, 'Bolder', 'Bolder'], [/^haalkom$/, 43, null, 'Haalkom'], [/^kadeladder$/, 43, null, 'Ladder'], [/^fender-/, 43], [/^wrijfstijl$/, 44, null, 'Wrijfstijl'], [/^meerpaal-staal$/, 43, 'Meerpaal', 'Meerpaal'], [/^dukdalf-hout$/, 44, 'Meerstoel', 'Meerstoel'],
  [/^remmingwerk$/, 44, 'Remmingswerk', 'Remming- en geleidewerk'], [/^peilschaal$/, 72, null, 'Peilschaal'], [/^steiger-hout$/, 44, 'Steiger', 'Steiger'], [/^drijfsteiger$/, 42, 'Ponton', 'Ponton'], [/^boei-/, null, 'Betonning', 'Boei'],
  [/^dijk-dwarsprofiel$/, 22, 'Dijklichaam', 'Dijk'], [/^oever-stortsteen$/, 52, 'Taludbekleding', 'Stortsteen'], [/^zinkstuk$/, 52, 'Bodembescherming', 'Zinkstuk'], [/^sloot-dwarsprofiel$/, 22, 'Sloot', 'Sloot'], [/^vijver$/, 22, 'Vijver', 'Vijver'],
  // Tunnels and passages for animals.
  [/^tunnelring-geboord$/, 42, 'Tunnelsegment', 'Tunnelbuis'], [/^tunnelbak-open$/, 42, 'Tunnelbak', 'Open tunnelbak'], [/^fietstunnel-koker$/, 42, 'Tunneldeel', 'Onderdoorgang'], [/^ecoduiker$/, 25, 'Faunaduiker', 'Duiker'], [/^amfibieentunnel$/, 47, 'Faunatunnel', 'Faunatunnel'], [/^wildrooster$/, 47, 'Wildrooster', null],
  // Sewers and drainage.
  [/^duiker-/, 25, 'Duiker', 'Duiker'], [/^(rioolbuis-)/, 25, 'Rioolleiding', 'Leiding'], [/^drainagebuis$/, 23, 'Drain', 'Drainagebuis'], [/^infiltratiekrat$/, 25, 'Infiltratiekrat', 'Infiltratiekratten'], [/^infiltratieput$/, 25, 'Infiltratieput', null], [/^inspectieput-/, 25, 'Inspectieput', 'Put'], [/^(put-kunststof|put-beton)$/, 25, 'Rioolput', 'Put'],
  [/^lijngoot$/, 25, 'Lijngoot', 'Goot'], [/^putrand-/, 25, null, 'Putrand'], [/^putdeksel/, 25, 'Putdeksel', 'Deksel'], [/^(straatkolk|tbs-straatkolk)$/, 25, 'Straatkolk', 'Kolk'], [/^trottoirkolk$/, 25, 'Trottoirkolk', 'Kolk'], [/^uitstroombak$/, 25, 'Uitstroombak', 'Uitstroombak'],
  [/^wadi$/, 25, 'Wadi', 'Wadi'], [/^zinker$/, 25, 'Zinker', 'Zinker'], [/^bergbezinkbassin$/, 25, 'Bergbezinkbassin', 'Bergbezinkbassin'], [/^pompput/, 25, 'Pompput', 'Put'], [/^olieafscheider/, 25, 'Olie-/benzineafscheider', 'Olie- en benzineafscheider'],
  // Pavements and kerbs.
  [/^verharding-asfalt$/, 81, 'Asfaltverharding', 'Asfaltverharding'], [/^verharding-halfverharding$/, 80, 'Halfverharding', 'Halfverharding'], [/^verharding-/, 83, 'Elementenverharding', 'Elementenverharding'], [/^wegprofiel$/, null, null, 'Dwarsprofiel'],
  [/^(betontegel|trottoirtegel|straatsteen|grasbetontegel|noppentegel|ribbeltegel|struyk-tegel)$/, 83, null, 'Elementenverharding'], [/^stelconplaat$/, 83, null, 'Elementenverharding'], [/^trottoirband$/, 83, 'Band', 'Trottoirband'], [/^(opsluitband|gazonband)$/, 83, 'Band', 'Opsluitband'], [/^(rijwielpadband|rws-band|struyk-|bochtband|inritblok)/, 83, 'Band', null], [/^geleideband$/, 83, 'Geleideband', null],
  [/^molgoot$/, 83, 'Molgoot', 'Goot'], [/^verkeersdrempel$/, 83, 'Verkeersdrempel', null], [/^parkeereiland$/, 83, 'Verkeerseiland', 'Verkeerseiland'], [/^traptrede-beton$/, 83],
  // Traffic.
  [/^geleiderail$/, null, 'Geleiderail', 'Geleiderail'], [/^(geleidebarrier-beton|varkensrug)$/, null, 'Geleidebarrier', 'Geleidebarriër'], [/^obstakelbeveiliger$/, null, 'Obstakelbeveiliger', null], [/^step-barrier$/, null, 'Stepbarrier', 'Geleidebarriër'], [/^geluidsscherm-/, 36, 'Geluidsscherm', 'Geluidwerende constructie'],
  [/^verkeersbord-/, null, 'Verkeersbord', 'Verkeersbord'], [/^straatnaambord$/, null, 'Straatnaambord', 'Straatnaambord'], [/^bewegwijzering-portaal$/, null, 'Bewegwijzeringsbord', 'Bewegwijzeringsbord'], [/^hectometerpaal$/, null, 'Hectometerpaal', 'Hectometerbord'], [/^flespaal$/, null, 'Flespaal', null], [/^verkeerszuil$/, null, 'Verkeerszuil', null], [/^informatiebord$/, 72, 'Informatiebord', 'Informatiebord'],
  [/^(verkeerslicht-|verkeerslichtmast)/, 35, 'Verkeerslichtmast', 'Verkeersregelinstallatie'], [/^swarco-/, 35, 'Verkeerslantaarn', 'Verkeersregelinstallatie'], [/^drukknopmast$/, 35, 'Drukknoppaal', 'Drukknoppaal'], [/^(afzetkegel|bebakeningsschild)$/, 62, null, 'Bebakening'], [/^schrikhek$/, 62, null, 'Schrikhek'],
  [/^(rotonde|kruispunt)$/, null, 'Kruispunt', null], [/^straatkast$/, 34, 'Kast', 'Kast'], [/^laadpaal/, 26, 'Oplaadpaal', 'Laadpaal elektrische voertuigen'], [/^compactstation$/, null, 'Transformatorstation', 'Trafohuis'],
  [/^(lichtmast|hydro-lichtmast|laadlichtmast|hoge-lichtmast|sportveldmast)/, 34, 'Lichtmast', 'Mast'], [/^(signify-|hydro-hilo|gevelarmatuur-uithouder|grondspot|spandraadverlichting|paalarmatuur)/, 34, 'Armatuur', 'Armatuur'],
  // Track.
  [/^(ballastspoor|groefrail)$/, null, 'Spoorbaan', 'Railbaan'], [/^spoorstaaf$/, null, null, 'Rail'], [/^perron$/, 42, 'Perron', 'Perron'], [/^bovenleidingportaal$/, null, 'Bovenleidingmast', 'Bovenleiding'], [/^overweg-boom$/, null, 'Slagboominstallatie', 'Afsluitboominstallatie'],
  // Street furniture, fences and play.
  [/^(abri)$/, 72, 'Abri', null], [/^(fietskluis)$/, 72, 'Fietsenkluis', null], [/^fietsenrek$/, 72, 'Fietsenrek', null], [/^fietsbeugel$|^grijsen-nietje$/, 72, 'Fietsbeugel', null], [/^fietsoverkapping$/, 72, 'Fietsenstalling', null], [/^(falco-sinus-bank|boombank)$/, 72, 'Bank', 'Bank'], [/^picknicktafel$/, 72, 'Picknicktafel', 'Tafel'], [/^falco-linea-afvalbak$/, 72, 'Afvalbak', 'Afvalbak'],
  [/^falco-ranger-boombeschermer$/, 72, 'Boombeschermer', null], [/^boomrooster$/, 72, 'Boomrooster', 'Rooster'], [/^haltepaal$/, 72, 'Haltebord', null], [/^parkeerautomaat$/, 72, 'Parkeerautomaat', null], [/^(bloembak|plantenbak-beton)$/, 72, 'Plantenbak', 'Bloembak'], [/^vlaggenmast$/, 72, 'Vlaggenmast', 'Mast'], [/^ondergrondse-container$/, 72, 'Container', 'Afvalcontainer'], [/^rolcontainer$/, null, 'Rolcontainer', 'Afvalcontainer'],
  [/^afzetpaal-/, 72, 'Afsluitpaal', null], [/^pergola$/, 72, 'Pergola', 'Pergola'], [/^schommel$/, 71, 'Schommel', 'Schommel'], [/^veerwip$/, 71, 'Wiptoestel', 'Wiptoestel'], [/^speeltoestel-glijbaan$/, 71, 'Glijbaan', 'Glijbaan'], [/^(klimrek|trampoline)$/, 71, 'Speeltoestel', 'Speeltoestel'], [/^zandbak$/, 71, 'Zandspeelplaats', 'Zandbak'], [/^tafeltennistafel$/, 71, 'Tafeltennistafel', 'Tafeltennistafel'], [/^basketbalpaal$/, 71, 'Basketbalpaal', 'Basketbalpaal'],
  [/^spijlenhekwerk$/, 10, 'Spijlenhek', 'Hek'], [/^staafmathekwerk$/, 10, 'Staafmathek', 'Hek'], [/^gaashekwerk$/, 10, 'Gaashek', 'Hek'], [/^schuifpoort$/, 10, 'Toegangspoort', 'Schuifpoort'], [/^draaipoort$/, 10, 'Toegangspoort', 'Draaipoort'], [/^slagboom$/, 10, 'Slagboominstallatie', 'Afsluitboom'], [/^vlonder$/, 44, 'Vlonder', 'Vlonder'],
  [/^schutting$/, 10, 'Hek', 'Hek'], [/^parkeervakken$/, null, 'Parkeervak', null],
  // Planting.
  [/^boompalen$/, 51, null, null],
  [/^(boom-|leiboom$|knotwilg$|dakboom$|blokboom$|fruitboom$|bomenrij$)/, 51, 'Boom', 'Boom'], [/^(haag-|heg$)/, 51, 'Haag', 'Haag'], [/^struik-roos$/, 51, 'Struikrozen', 'Struikroos'], [/^struik/, 51, 'Heesters', 'Heester'], [/^(siergras-|grasveld$)/, 51, 'Gras- en kruidachtigen', 'Gras en/of kruid'], [/^bodembedekker$/, 51, 'Bodembedekkers', 'Bodembedekker'], [/^bosplantsoen$/, 51, 'Bosplantsoen', null], [/^klimplant$/, 51, 'Klimplant', null],
  [/^(lavendel|salie|margriet|zonnehoed|sierui|varen|plantvak|lisdodde|riet|bamboe|buxusbol|zuil-taxus)$/, 51, 'Planten', 'Plant'],
];

/** The entries of a component, without the name of its country before its id. */
export function gwwOf(id) {
  const rule = RULES.find(([test]) => test.test(id));
  if (!rule) return [];
  const [, raw, imbor, otl] = rule;
  return [
    ...(raw ? [{ system: 'RAW 2020', code: String(raw), uri: RAW_SOURCE, reason: `Hoofdstuk over ${RAW_CHAPTERS[raw]}.` }] : []),
    ...(imbor ? [{ system: 'IMBOR 2025', code: imbor, uri: IMBOR[imbor] }] : []),
    ...(otl ? [{ system: 'RWS OTL', code: otl, uri: `https://rws-nl.github.io/rws-otl/concepten-${OTL[otl]}` }] : []),
  ];
}
export const GWW_SYSTEMS = ['RAW 2020', 'IMBOR 2025', 'RWS OTL'];
export { IMBOR, OTL, RULES };
