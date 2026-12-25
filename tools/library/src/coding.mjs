// The codes of NLCS, the Dutch CAD standard for civil works, that belong to a component:
// the main group with the object. A family has one code for all its sizes, or one per size.
// The objects themselves are in library/shared/codes/nlcs.ifcx.
export const NLCS = { system: 'NLCS 5.0', uri: 'https://github.com/nl-digigo/NLCS' };

const FAMILIES = [
  [/^nl-heipaal-/, 'FC-PAAL_BETON_PREFAB'],
  [/^nl-(mortelschroefpaal|vibropaal|buisschroefpaal)$/, 'FC-PAAL_BETON_IN DE GRONDGEVORMD'],
  [/^nl-(grondverdringende-schroefpaal|schroefinjectiepaal)$/, 'FC-PAAL_BETON_SCHROEFPAAL'],
  [/^nl-stalen-buispaal-schroefpunt$/, 'FC-PAAL_STAALBUIS_SCHROEFPAAL'],
  [/^nl-(stalen-buispaal|stalen-buispaal-voetplaat)$/, 'FC-PAAL_STAALBUIS'],
  [/^nl-stalen-h-paal$/, 'FC-PAAL'],
  [/^nl-micropaal$/, 'FC-PAAL'],
  [/^nl-houten-paal$/, 'FC-PAAL_HOUT'],
  [/^(nl-)?damwand-(hout|houten-planken)$/, 'GC-DAMWAND_HOUT'],
  [/^(nl-)?damwand-beton$/, 'GC-DAMWAND_BETON'],
  [/^(nl-)?(damwand|combiwand)/, 'GC-DAMWAND_STAAL'],
  [/^nl-groutanker/, 'GC-VERANKERING_GROUTANKER'],
  [/^nl-gording-unp$/, 'GC-GORDING_STAAL'],
  [/^nl-deksloof-beton$/, 'GC-DEKSLOOF_BETON'],
  [/^nl-deksloof-staal$/, 'GC-DEKSLOOF_STAAL'],
  [/^nl-boom-(loof|naald)$/, 'GR-BOOM'],
  [/^nl-heg$/, 'GR-HAAG'],
  [/^nl-struik$/, 'GR-HEESTER'],
  [/^nl-(keerwand-l$|bosch-(keerwand-l|hoek-))/, 'GK-KEERWAND_LWAND'],
  [/^nl-(keerwand-t|bosch-keerwand-t)$/, 'GK-KEERWAND_TWAND'],
  [/^nl-brug(pijler-|juk$)/, 'KW-KUNSTWERK_PIJLER'],
  [/^nl-landhoofd$/, 'KW-KUNSTWERK_LANDHOOFD'],
  [/^nl-brugoplegging-rubber$/, 'BC-OPLEGBLOK'],
  [/^nl-geleiderail$/, 'BV-GELEIDECONSTRUCTIE_GELEIDERAIL'],
  [/^nl-geleidebarrier-beton$/, 'BV-GELEIDECONSTRUCTIE_GELEIDEBARRIER_STEPBARRIER_BETON'],
  [/^nl-lichtmast-(uithouder|klassiek)$/, 'OV-LICHTMAST'],
  [/^nl-windturbine-klein$/, 'OG-BEBOUWING_WINDTURBINE'],
  [/^nl-fietsenrek$/, 'IE-MEUBILAIR_WEGMEUBILAIR_FIETSENREK'],
  [/^nl-vlaggenmast$/, 'IE-MEUBILAIR_WEGMEUBILAIR_VLAGGENMAST'],
  [/^nl-slagboom$/, 'IE-MEUBILAIR_WEGMEUBILAIR_SLAGBOOM'],
  [/^nl-informatiebord$/, 'IE-BORD'],
  [/^nl-(spijlenhekwerk|staafmathekwerk)$/, 'IE-TERREINAFSCHEIDING_KUNSTMATIG_HEKWERK'],
  [/^nl-afzetpaal-verzinkbaar$/, 'VW-AFZETTING_POLLER_BEWEEGBAAR'],
  [/^nl-betontegel$/, 'VH-OPENVERHARDING_TEGEL'],
];

/** One code as an entry of a classification. */
export const nlcs = (code) => ({ ...NLCS, code });
/** The entry for a whole family; undefined when it has none or when it differs per size. */
export const nlcsOf = (id) => { const code = FAMILIES.find(([name]) => name.test(id))?.[1]; return code && nlcs(code); };
