// The fields of work a component belongs to: building, infra and building services (MEP).
// The kind of a component decides; the families below differ from their kind.
export const SECTORS = ['building', 'infra', 'mep'];

const [BUILDING, INFRA, MEP] = SECTORS.map((s) => [s]);
const BOTH = ['building', 'infra'];
const INDOORS = ['building', 'mep'];

const KINDS = {
  profiles: BOTH, worldprofiles: BOTH, reinforcement: BOTH, beams: BOTH, columns: BOTH, foundations: BOTH, sheetpiles: BOTH, connections: BOTH, castin: BOTH, site: BOTH,
  track: INFRA, paving: INFRA, sewer: ['infra', 'mep'], landscape: BOTH, traffic: INFRA, street: BOTH, systems: BUILDING, walls: BUILDING, floors: BUILDING, roofs: BUILDING, windows: BUILDING, parts: BUILDING, timber: BUILDING, precast: BUILDING, masonry: BUILDING, stairs: BUILDING, fasteners: BUILDING, furniture: BUILDING,
  ventilation: MEP, plumbing: MEP, electrical: MEP, services: MEP,
};
const FAMILIES = [
  [/^nl-(abus-|bovenloopkraan$|zwenkkraan$)/, INDOORS],
  [/^nl-(kelder|hoedligger|funderingsbalk$)/, BUILDING],
  [/^nl-(betonlaag|ballastlaag|aanvulling|stapelblok|betontegel|stelconplaat|trottoirtegel|straatsteen|grasbetontegel|traptrede-beton)$/, BOTH],
  [/^nl-(kokerligger-brug|kokerligger-brug-(twee|drie|vier)cellig|brugligger-(koker|i|u|boog|staal)|brugdekplaat|brugleuning-beton|brug-hout|brugpijler-(hamerstuk|v|kolommen|portaal)|brugjuk|landhoofd|brugoplegging-rubber)$/, INFRA],
  [/^nl-(kadebolder|dubbele-bolder|haalkom|kadeladder|fender-(cilinder|d)|wrijfstijl|meerpaal-staal|dukdalf-hout|remmingwerk|peilschaal|peilbuis|strengenanker|klapanker|ankerscherm-legankers|ankerkop-afdekkap|gording-dubbel-unp|deksloof-(staal|prefab)|combiwand|beschoeiing-hout|damwand-uitstroomklep)$/, INFRA],
  [/^nl-(stuw-(schotbalken|klep)|sluisdeur-punt|vijzel-gemaal|ecoduiker|amfibieentunnel|vistrap|tunnelring-geboord|tunnelbak-open|fietstunnel-koker|steiger-hout|drijfsteiger|boei-(spits|stomp)|vakwerkbrug-fiets|voegovergang-vinger|dijk-dwarsprofiel|oever-stortsteen|zinkcaisson|kademuur-blokken|duiker-rond-kopmuur|zinker|bergbezinkbassin)$/, INFRA],
  [/^nl-(poer-kelk|poer-kelk-opgezet|ligger-beton-i|dakligger-beton-zadel|kolom-beton-consoles|(c|z|sigma)-gording|gording-(sadef-(zed|sigma|sigma-plus)|hardeman-sigma)|hoedprofiel|kolomschoen|raatligger|cellenligger)$/, BUILDING],
  [/^nl-(varkensrug|veiligheidstourniquet|wielstop|parkeervakken|drukknopmast)$/, BOTH],
  [/^nl-(laadpaal|laadpaal-openbaar|compactstation|straatkast|lichtmast-(conisch|arm|zon)|(signify|hydro)-[a-z-]+|spandraadverlichting|sportveldmast|hoge-lichtmast|laadlichtmast|gevelarmatuur-uithouder|grondspot|tbs-straatkolk)$/, SECTORS],
  [/^nl-(paalarmatuur|lichtmast-uithouder|lichtmast-klassiek|putdeksel-rond|brandkraan-bovengronds)$/, ['infra', 'mep']],
  [/^nl-(put-beton|straatkolk|trottoirkolk|lichtmast|flens(bocht|-t-stuk|verloop|-y-stuk|kruisstuk|voetbocht))$/, ['infra', 'mep']],
  [/^nl-(afzetpaal-(beton|verzinkbaar)|rolcontainer|spijlenhekwerk|staafmathekwerk|gaashekwerk|rampaal-staal|fietser|wielklem-fiets|bouwhek|slagboom|informatiebord|fietsenrek|fiets|auto|bouwkeet|bouwcontainer|toiletcabine-mobiel|rolsteiger|brandstoftank|heg|struik|boom-(loof|naald)|vlaggenmast)$/, BOTH],
  [/^nl-(bout-moer|doorsteekanker|chemisch-anker|betonschroef|zeskantmoer|(lage|borg|dop|flens|vleugel|verbindings|oog)moer|sluitring|carrosseriering|veerring|draadeind|slotbout|flensbout|bolkopbout|verzonken-binnenzeskantbout|stelschroef|stokschroef|hamerkopbout|oogbout|scharnieroogbout|u-beugel|inslaganker|keilhulsanker|spanwartel|d-sluiting|mantelbuis-wand|muurkraag|sparingsblok|aardpunt)$/, SECTORS],
  [/^nl-(centraaldoos-instort|rookgasdoorvoer|leidingdoorvoer-dak|toegangspoort-klapdeur|zuurkast|duco-(raamrooster-(glas|brandwerend|kozijn)|gevelrooster|lamellenwand|deurrooster|doorvent)|storax-(lamel|lamelhouder|draagprofiel|lamellenwand|lamellenwand-akoestisch|(muur|kozijn|deur)?rooster(-[a-z]+)?|muurrooster-[a-z]+|dakkap))$/, INDOORS],
  [/^nl-(liftkooi|liftdeur|roltrap|plateaulift|traplift)$/, INDOORS],
];
// Sanitary ware and kitchen equipment are chosen by the architect and connected by the installer.
const CLASSES = { plumbing: ['IfcSanitaryTerminal', 'IfcRailing', 'IfcFurniture'], furniture: ['IfcElectricAppliance', 'IfcAudioVisualAppliance'] };

/** The fields of work of a family, from its id, its kind and the IFC class of the whole. */
export const sectorsOf = (id, category, ifc) => FAMILIES.find(([name]) => name.test(id))?.[1]
  ?? (CLASSES[category]?.includes(ifc) ? INDOORS : KINDS[category] ?? []);
