// Building systems: components that are a whole built-up wall, floor, ceiling or track.
// Each belongs to one group, by which the library can be filtered.
export const SYSTEMS = ['timber-frame', 'masonry', 'stud-wall', 'curtain-wall', 'cladding', 'precast', 'floor', 'ceiling', 'track', 'paving', 'retaining', 'roof'];

const FAMILIES = [
  [/^nl-(hsb-(buiten|binnen)wand|clt-(vloer|wand)-klh|blokhutwand)$/, 'timber-frame'],
  [/^nl-(metselverband|spouwmuur(-baksteen)?|muur-staand-verband|geveldrager(-anker)?|spekband-metselwerk)$/, 'masonry'],
  [/^nl-(metalstudwand(-gyproc)?|staalframewand|systeemwand-glas)$/, 'stud-wall'],
  [/^nl-vliesgevel-/, 'curtain-wall'],
  [/^nl-(gevelbekleding|zweeds-rabat|bevelsiding|rabatdeel|rhombusdeel|gevelplaat-staal|golfplaat-staal|designgevelplaat-staal|binnendoos-staal|sandwichpaneel-gevel|gevelcassette-(zeshoek|composiet)|gevelisolatie-stucwerk|storax-(lamellenwand(-akoestisch)?|gevelprofiel))$/, 'cladding'],
  [/^nl-sandwichwand-beton$/, 'precast'],
  [/^nl-houten-balklaag$/, 'floor'],
  [/^nl-(systeemplafond$|plafond-(mineraal|houten|houtwol|metaal|lamellen|open|strek|vilt|kunststof|gips|bandraster$|spanfolie|cleanroom|klimaat)|inteco-|plafondeiland-|plafondbaffle$)/, 'ceiling'],
  [/^nl-ballastspoor$/, 'track'],
  [/^nl-(betondakpannen|leien-(dubbele-dekking|ruitdekking|rijndekking|dakvlak)|shingles-(hout|bitumen)|dakpannen|felsplaat-zink|roevenbekleding-zink|kouddakplaat-staal|sandwichpaneel-dak|sedumdak|dakelement-geisoleerd)$/, 'roof'],
  [/^nl-(verharding-|wegprofiel$)/, 'paving'],
  [/^nl-(damwand-(deksloof|verankerd)|combiwand)$/, 'retaining'],
];

// Floors by category that are no build-up of a floor.
const LOOSE = /^nl-(vloer|vloerluik|dilatatieprofiel-vloer|vloerovergangsprofiel|entresolvloer|storax-(vloerluik-[a-z]+|kruipluik-geisoleerd))$/;
/** The group of systems a family belongs to; undefined when it is a single part. */
export const systemOf = (id, category) => FAMILIES.find(([name]) => name.test(id))?.[1] ?? (category === 'floors' && !LOOSE.test(id) ? 'floor' : undefined);
