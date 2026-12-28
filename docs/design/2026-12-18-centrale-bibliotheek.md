# Ontwerp: Ocondat als centrale bouwbibliotheek

Status: voorstel. De eerste proef wordt lokaal gebouwd; de rest wacht op akkoord.
Datum: 18 december 2026, bijgewerkt 19 december 2026.

## Doel

Ocondat (Open Construction Data) wordt de ene centrale bibliotheek voor alle
OpenAEC-tools: 2D-onderdelen, symbolen, 3D-onderdelen, materialen, profielen,
parametrische families en kosten. Alles staat in IFCX, 2D als IFCCAD. Nederland is het
eerste land. Mensen gebruiken de bibliotheek via `open-aec.com/library/`, tools
via een API.

Waarom: nu heeft elke tool een eigen kopie van symbolen, profielen en materialen.
Die lopen uiteen en een verbetering komt maar op één plek terecht.

**Wel:** één bron, versies, herkomst en rechten per onderdeel, bSDD en NL-SfB,
parametrische informatie in meerdere vormen, en een kostenbibliotheek die naar
de onderdelen en materialen verwijst.

**Niet in de eerste versie:** alle landen, een server met zoekfunctie, online
bewerken, een landelijk dekkende prijzenset, en het volledig nabootsen van de parametrische motor van andere
programma's.

**Mislukt als:** tools toch eigen kopieën houden, bestanden zonder geldige
rechten openbaar staan, niemand ziet waar een waarde vandaan komt, of een
voorbeeldprijs ongemerkt als echte prijs in een begroting belandt.

## Wat er nu staat

Van de 99.935 bestanden staan er 98.080 in `DXF Library/` (3,3 GB uitgepakt).

| Deel | Bestanden | Bevinding |
|---|---:|---|
| `Downloads/` | 22.138 | 21.580 zijn exact gelijk aan bestanden in `components/`; 23 zijn zips |
| `components/Halfen` | 37.288 | variantbladen met één pagina per variant |
| `components/Community` | 7.696 | herkomst gemengd; `dxfBlocks` is CC0, de rest is niet vastgesteld |
| `components/Generic` | 3.948 | eigen onderdelen, 1.307 tekeningen |
| `components/ArcelorMittal` | 1.079 | fabrikantbestanden |
| `component-library/svg` | 24.319 | voorbeelden die uit de DXF zijn gemaakt |
| `Componenten/` | 1.477 | 1.305 tekeningen zijn gelijk aan `Generic` |

Andere projecten lezen rechtstreeks uit deze repository:

| Pad | Gebruikt door |
|---|---|
| `steelprofile.json` | building-py (live vanaf `master`), Open BIM Suite |
| `BlenderBIM/Library.xlsx` | Open BIM Suite |
| `Libraries/Netherlands/data/hout.py` | Open BIM Suite |
| `DXF Library/component-library/data/components.json` | Open BIM Suite |
| `DXF Library/001 Vloeren` | Open PDF Studio |

Deze paden blijven bestaan totdat die projecten over zijn op de nieuwe bibliotheek.

## Opschonen

Elke stap is een eigen pull request. De geschiedenis van git blijft intact, dus
alles is terug te halen.

1. **Dubbel en tijdelijk.** Verwijder de exacte kopieën en zips uit `Downloads/`,
   logbestanden, back-ups (`.dxf~`), `_batch_tmp.txt`, `batch_push4.sh` en
   `PROMPTS.md` (ook in `Symbol Library/`). Per verwijderd bestand wordt vooraf
   met de hash bewezen dat dezelfde inhoud blijft bestaan; zips worden uitgepakt
   vergeleken. Unieke bestanden blijven staan.
2. **Rechten.** Fabrikantbestanden en onderdelen zonder vastgestelde licentie
   gaan naar een privé-archief, totdat de status per leverancier vastligt.
   In de openbare bibliotheek blijft per product een regel met naam, kenmerken
   en een link naar de fabrikant.
3. **Generiek eerst.** De 1.307 eigen onderdelen worden omgezet naar IFCX.
   `Componenten/` en de mappen `001` tot en met `004` vervallen daarna, zodra de
   tools over zijn.
4. **Eén tabel in plaats van duizenden pagina's.** Varianten worden rijen in hun
   familie. De losse pagina's per variant vervallen.

De geschiedenis herschrijven om de repository kleiner te maken hoort hier niet
bij. Het verandert alle commits en raakt iedereen met een kopie. Fabrikant-
bestanden blijven dus wel in de oude geschiedenis staan; of dat mag, is een
aparte beslissing.

## Indeling

```
library/
  shared/                     internationaal, door landen hergebruikt
    materials/  profiles/  symbols/  resources/
  nl/
    library.ifcx              naam "Nederland", versie, normen, gebruikte delen
    31-kozijnen/<familie>/
      family.ifcx             identiteit, classificatie, parameters, typen
      2d.ifcx                 IFCCAD (alleen los als het groot is)
      3d.ifcx
    costs/
      resources.ifcx          middelen: arbeid, materiaal, materieel
      assemblies.ifcx         kostenposten met normen
      prices-<uitgave>.ifcx   prijzen met datum en bron
sources/                      leveranciers, bronbestanden, hash, rechten, status
tools/                        omzetten, controleren, index en API maken
dist/                         gegenereerd: index, API, formaten voor de tools
```

Het onderscheid tussen bron, afgeleide en handmatig ingevoerde gegevens komt uit
het structuurvoorstel in issue #3. Een afgeleid bestand bewaart de hash van zijn
bron, zodat een gewijzigde bron zichtbaar wordt.

## Wat er in een familie staat

| Laag | Inhoud |
|---|---|
| Identiteit | vaste ID, naam per taal, land, versie, licentie, herkomst |
| Classificatie | IFC-klasse, bSDD-URI's, NL-SfB |
| Parameters | naam, soort, eenheid, standaardwaarde, grenzen, keuzes |
| Typen | rijen met waarden, elk met een vaste ID |
| Gedrag | hoe waarden en vorm elkaar bepalen (zie hieronder) |
| Weergave | kant-en-klare 2D en 3D per type |

Gedrag kent vier vormen, die samen in één familie mogen:

1. **Typentabel:** vaste combinaties van maten.
2. **Formules:** een waarde volgt uit andere waarden.
3. **Constraints:** uitlijnen, vaste afstand, gelijk verdelen, herhalen,
   zichtbaarheid en geneste families.
4. **Nodes:** een schema van stappen met in- en uitgangen dat de vorm maakt.

Regels:

- De weergave is altijd meegeleverd. Een programma zonder rekenkern toont het
  onderdeel dus gewoon en negeert het gedrag.
- Parameters, constraints en nodes hebben voorlopig een eigen, klein schema:
  `openaec::parametric` en `openaec::nodes`.
- Een node heeft een naam, een versie en een vaste betekenis. Nodes voeren geen
  vrije programmacode uit, zodat een bibliotheekbestand veilig te openen is.
- Wat een omzetting uit een ander programma niet aankan, wordt gemeld en niet
  stilzwijgend weggelaten.

### Rekenen aan een familie

Er bestaat nog geen programma dat dit gedrag uitvoert. De eerste proef krijgt
daarom een kleine rekenkern in `tools/`, die van een familie en een set waarden
de 2D- en 3D-weergave maakt. Die kern is de referentie; tools mogen hem
overnemen of zelf iets bouwen dat dezelfde testuitkomsten geeft.

- Formules kennen getallen, `+ - * /`, haakjes, vergelijken, `if`, `min`, `max`,
  `round`, `sqrt` en namen van parameters. Meer niet.
- Volgorde: typewaarden, dan formules, dan constraints, dan nodes. Een kring
  van afhankelijkheden is een fout.
- Constraints worden in vaste volgorde uitgerekend. Een algemene oplosser voor
  stelsels hoort niet bij de eerste versie.
- Parameters en 2D staan in millimeter, hoeken in graden, massa in kilogram. Elke
  parameter noemt zijn eenheid. 3D staat in meter, zoals IFCX Explorer verwacht.
- De eerste versie kent drie constraints: afstand, uitlijnen en zichtbaarheid.
  Gelijk verdelen en herhalen gaan via nodes. Geneste families komen later. Een
  onbekende constraint of node is een fout, geen stille overslag.

### Bewegen

Een component mag bewegen: een kraan zwenkt, een deur gaat open. Het attribuut `openaec::library::motion`
noemt de gewrichten. Elk gewricht hoort bij een parameter van de component (`parameter`) en draait of
schuift (`kind`: `rotate` of `slide`) langs een as (`axis`). Er is dus één beschrijving: wie de parameter
invult, krijgt de vorm in die stand, ook in de tekening en in elk bestand om te downloaden.

Noemt een gewricht ook een stand (`pose`), dan beweegt alles in die stand als één star lichaam. Zo'n gewricht
gaat mee in het IFCX-model, in de woorden van UsdPhysics: `PhysicsRevoluteJoint` voor draaien, in graden, en
`PhysicsPrismaticJoint` voor schuiven, in meters, met de grenzen erbij. Een kabel of een cilinder tussen twee
lichamen staat als verbinding (`links`) in het bestand. `test/motion.test.mjs` controleert voor elke
component of de delen echt zo bewegen als het gewricht zegt.

## Identiteit

| Wat | Vorm | Voorbeeld |
|---|---|---|
| Familie | vast pad, zonder versie | `/library/shared/profiles/hea` |
| Type | pad onder de familie | `/library/shared/profiles/hea/types/hea-200` |
| Document | URN met versie | `urn:openaec:library:shared:profiles:hea:1.0.0` |

Een import wijst naar het document en ligt daarmee vast op een versie. Het pad
verandert nooit en wordt nooit hergebruikt, ook niet als een naam wijzigt. Een
project gebruikt één versie van een familie tegelijk, omdat twee versies
dezelfde paden zouden vullen. Vervallen typen blijven staan met status
`withdrawn` en zo mogelijk een verwijzing naar hun opvolger.

## Profielen

Een staalprofiel is een doorsnede, geen bouwdeel. In IFC is het een
profieldefinitie, zoals `IfcIShapeProfileDef` of `IfcRectangleHollowProfileDef`.
Of een HEA een ligger of een kolom wordt, bepaalt het element dat het profiel
gebruikt. Daarom:

- heeft een profiel alleen een 2D-doorsnede, geen lengte en geen 3D;
- noemen naam en omschrijving geen toepassing;
- krijgt een profiel geen NL-SfB-code; die hoort bij het element;
- verwijst de IFC-classificatie naar de IFC-documentatie, omdat bSDD geen
  profieldefinities bevat;
- noemt elke parameter zijn symbool (`h`, `t_w`) en zijn IFC-attribuut
  (`OverallDepth`, `WebThickness`);
- volgen oppervlakte (A) en massa per meter (G) exact uit de vorm, met
  7850 kg/m³.

Alle 1074 rijen van `steelprofile.json` staan in 23 reeksen, samen 1054 maten,
met de andere namen uit de bron. De oude N.P.-namen zijn andere namen van de
INP-maten met dezelfde afmetingen. Oude reeksen (DIN, DIE, DIL, DIR, Differdinger
B) zijn als zodanig gemarkeerd.

Bekende fouten in de bron worden bij het inlezen gecorrigeerd en bij de herkomst
genoemd, totdat `steelprofile.json` zelf is verbeterd. Maten die afwijken van
gepubliceerde tabellen krijgen de status `review` en de pagina toont ze als "te
controleren". Ter controle zijn de massa's van HEA, HEB, HEM, IPE, INP, UPE en
UNP vergeleken met de tabellen van Bouwen met Staal; die tabellen zelf zijn niet
overgenomen.

## Eén geheel met Open BIM Suite (besloten 21 december 2026)

Open BIM Suite heeft een eigen bibliotheek in IFCX (`crates/bim-library`, en de
losse Open BIM Library met 747 objecten en 362 lineaire types). Die is sterk in
materialen (arceringen per norm, sterkteklassen, fysica), laagopbouwen,
systeemtypes, LOD en IFC-eigenschappen, maar kent geen parametriek: een object is
een blok van zijn maat. Ocondat is sterk in parametrische families, 2D en 3D,
versies, herkomst en de API.

Om één geheel te maken:

- **Ocondat is de bron.** Open BIM Suite leest de bibliotheek via de API, zoals
  het nu de index van de Open BIM Library leest. De inhoud van die bibliotheek
  verhuist naar Ocondat.
- **Waar Open BIM Suite al een schema heeft, geldt dat schema**:
  `openaec::material`, `openaec::buildup`, `openaec::hatchstandard`,
  `openaec::profile`, `openaec::lineartype`, `openaec::objecttype`,
  `nlsfb::class` en IFC's eigen eigenschappen als `bsi::ifc::prop::*`. De eigen
  varianten in Ocondat (`openaec::library::material`, de wanden en vloeren van één
  laag) gaan daarin op.
- **De parametrische laag van Ocondat komt erbovenop**: `openaec::library::family`
  en `::type`, `openaec::parametric::*` en `openaec::nodes`. Een familie schrijft
  per type ook de vaste vorm die Open BIM Suite verwacht (bijvoorbeeld
  `openaec::profile` met de IFC-attribuutnamen), zodat een programma zonder
  rekenkern het onderdeel toch gebruikt.
- **LOD in twee lagen, zoals Open BIM Suite ze al kent**: het
  ontwikkelingsniveau van een type (LOD 200, 300, 350, 400: hoe ver maat,
  materiaal en eigenschappen vastliggen) en het detailniveau van een tekening
  (200 omtrek, 350 lagen en arcering, 500 alles). Elke familie levert zijn
  weergave per detailniveau.
- **Paden blijven leesbaar** (`/library/shared/profiles/hea`), omdat de API ze
  toont. Open BIM Suite gebruikt nu UUID's afgeleid van een sleutel; de sleutel
  wordt daar het leesbare pad.
- **Op de pagina** is van elk onderdeel de IFCX-code te zien. Materialen maken
  gebeurt in de materiaaleditor van Open BIM Suite; de bibliotheekpagina krijgt
  een eenvoudige editor die een IFCX-bestand oplevert om in te sturen.

Revit-families gaan via de Revit-lezer van Open BIM Suite naar IFCX. Die lezer
haalt parameternamen, waarden per type, materiaal- en zichtbaarheidskoppelingen en
de vorm uit een familie; formules en maatbeperkingen nog niet. Een omgezette
familie is dus een typetabel met vormen tot de lezer meer kan.

## Inhoud uit het INB-Template

Uit het INB-Template (IFC4, LGPL-3.0) zijn overgenomen: 110 materialen met
categorie, kleur, arcering en Wikidata-link; 36 wandtypes en 35 vloertypes van
één laag; 44 rechthoekige en 5 ronde profielen; 13 wapeningsdiameters.

Nog niet overgenomen: de balk- en kolomtypes (die verwijzen naar een profiel en
vragen eerst geneste families), de NEN 47-arceringen en 2D-symbolen, en de
3D-objecten (palen, meubels, sanitair, deur). De NL-SfB- en STABU-tabellen en de
NAA.K.T.-termen blijven buiten de bibliotheek, omdat de rechten bij derden liggen.

## Kostenbibliotheek

Uitgesteld (21 december 2026). Kosten komen later. Op de pagina komen ze achter
een knop die een aparte weergave opent, omdat één onderdeel bij veel kostenposten
hoort (één op veel). Wat hieronder staat, is de richting voor dan.

### Wat er al is

| Bron in Open Calc Studio | Inhoud | Bruikbaar |
|---|---|---|
| `src/data/price-libraries/NL.json` | 98 middelen; 94 met een richtprijs, geen enkele met datum of aangetoonde bron | namen, codes en eenheden wel; bedragen niet |
| `src/data/price-libraries/EN.json` | dezelfde 98 middelen in het Engels, zonder prijzen | ja |
| `public/libraries/middelen-gww.json` | 771 middelen, 71 met prijs, afkomstig uit een commercieel pakket | nee, tot schriftelijke toestemming er is |
| `docs/examples/own-price-library.json` | verzonnen voorbeeld | alleen als test |

Er is dus nog geen prijs die als echte prijs gepubliceerd kan worden. Normen
zijn in deze bestanden niet aanwezig. De bibliotheek begint met de middelen en de structuur;
prijzen komen er pas in als datum, bron en rechten kloppen.

### Drie lagen

| Laag | Inhoud | Wijzigt |
|---|---|---|
| **Middel** | arbeid, materiaal, materieel, onderaanneming of overig; code, naam, eenheid | zelden |
| **Kostenpost** | wat er per eenheid nodig is: middelen met norm en verlies | soms |
| **Prijs** | bedrag voor één middel, in één land, op één datum | vaak |

Een prijs staat nooit in een familie of materiaal. Kosten verwijzen naar het
onderdeel, niet andersom. Zo verandert een nieuwe prijs niets aan de versie van
het onderdeel, en werkt de onderdelenbibliotheek ook zonder prijzen.

### Velden

**Middel** (`openaec::cost::resource`): ID, code, naam per taal, soort, eenheid,
categorie en status.

**Kostenpost** (`openaec::cost::assembly`): ID, code, naam per taal, eenheid en
regels. Elke regel noemt het middel, de norm per eenheid, het verliespercentage,
en de bron, datum, licentie en status van de norm. De norm is een getal of een
formule met parameters van de gekoppelde familie. Verlies staat los van de norm,
zodat het niet dubbel telt.

**Prijs** (`openaec::cost::price`):

| Veld | Regel |
|---|---|
| middel, bedrag, munt, prijseenheid | verplicht, bijvoorbeeld `EUR/kg` |
| land, eventueel regio | verplicht; nooit stil een prijs uit een ander land |
| peildatum | verplicht bij `verified`; geldig tot is optioneel |
| bron en licentie | verplicht bij `verified`, met link of documentnaam |
| status | `verified`, `unverified` of `example` |
| btw | `excl`, `incl` of `unknown`; `verified` vraagt `excl` of `incl` |
| omvang | wat erin zit: levering, montage, toeslagen, minimale afname |

Een ontbrekende prijs blijft leeg en wordt nooit nul. Een berekening met een lege
of niet-geverifieerde prijs meldt dat bij het totaal. Opslagen, btw en
winst horen in de begroting van de gebruiker, niet in de bibliotheek.

### Koppeling met onderdelen

Een kostenpost of materiaalmiddel verwijst via `openaec::links` met relatie
`costs` naar een materiaal, familie of type. Is er meer dan één, dan wint het
meest precieze: type boven familie, familie boven materiaal. Meerdere treffers op
hetzelfde niveau zijn een keuze voor de gebruiker, geen optelsom. Arbeid en
materieel hoeven geen eigen koppeling te hebben; zij hangen aan de kostenpost.

Voorbeeld: de post "stalen ligger leveren en monteren" rekent per meter en hoort
bij het element ligger. De staalregel gebruikt de massa per meter van het profiel
dat die ligger heeft. Eén staalprijs per kilogram werkt zo voor elk profiel.

### Opslag in IFCX

Gekozen: middelen, kostenposten en prijzen zijn IFCX-nodes in eigen bestanden.

| Aanpak | Voor | Tegen |
|---|---|---|
| **Eigen IFCX-bestanden (gekozen)** | één formaat, aparte versies, koppelen op pad | Open Calc Studio heeft een afgeleid bestand nodig |
| Prijs als eigenschap in de familie | alles bij elkaar | elke prijswijziging wordt een nieuwe familieversie |
| JSON van Open Calc Studio als bron | werkt direct | breekt de afspraak dat alles IFCX is; geen koppelingen of normen |

De namen sluiten aan op het bestaande `openaec::cost::estimateItem`, dat een regel
in een begroting blijft. `costItem` wordt niet gebruikt, omdat IFCX Explorer die
naam al anders gebruikt. De nieuwe schema's worden met de beheerders van beide
programma's afgestemd.

### Gebruik door Open Calc Studio

`dist/` maakt per land het bestaande JSON-prijsformaat uit de IFCX-bron.

- Alleen een `verified` prijs vult `defaultUnitPrice`. Een `unverified` prijs gaat
  naar `referenceUnitPrice`. Een `example` gaat niet mee.
- Bestaande bibliotheeknamen en artikel-ID's blijven exact gelijk, anders breken
  prijskoppelingen in opgeslagen begrotingen.
- Het huidige formaat heeft geen kostenposten met normen. Die komen via de
  IFCX-import beschikbaar; daarvoor is later een aanpassing in de app nodig.
- Eigen bedrijfsprijzen blijven bij de gebruiker en gaan nooit naar de openbare
  bibliotheek.

### Bronnen voor Nederland

- **Prijsindex:** het CBS publiceert de inputprijsindex voor nieuwbouwwoningen
  onder CC BY 4.0. Die is te gebruiken om een prijs naar een andere datum om te
  rekenen. Het resultaat is een afgeleide schatting met status `unverified`, met
  de bronprijs en indexmaanden erbij. Het is geen bron van eenheidsprijzen.
- **Kostenkentallen:** RVO publiceert kosten van verduurzamingsmaatregelen. De
  licentie van die dataset moet eerst bevestigd worden.
- **Leveranciers en bedrijven:** prijzen en normen die zij schriftelijk onder de
  gekozen licentie vrijgeven.
- **Niet:** betaalde kostendatabases, cao-tabellen of offertes zonder
  toestemming, ook niet omgerekend of samengevat.

Prijzen komen in een eigen uitgave, zoals `nl-prices 2026.52`. Oude
uitgaven blijven beschikbaar, zodat een begroting naspeurbaar blijft.

## Aansluiting op het IFCX-project

Dezelfde spelregels als IFCX Explorer: identiteit via `path`, imports op
document-ID, onbekende velden blijven bewaard, afgeleiden met een hash van hun
invoer. Drie punten vragen overleg met de beheerder daarvan:

- De huidige lader weigert `inherits`. Typen die van een familie erven zijn daar
  wel voor bedoeld. Tot dat werkt, verwijst een type met een gewone verwijzing
  naar zijn familie.
- De schema's voor parameters, constraints en nodes horen op één plek. Voorstel:
  de schema's in `ifcx-rs`, de inhoud hier.
- `ifcx-rs` heeft nog geen werkende schemacontrole. De huidige controle van
  pakketten en verwijzingen zit in `ifcx-explorer`. De proef gebruikt die, plus
  eigen controles in `tools/` voor rechten, eenheden, ID's en kosten.

De parameterschema's van dat project staan in een besloten repository. Overnemen in deze
openbare repository vraagt vooraf akkoord.

## Classificatie

De bSDD-dienst bevat NL-SfB 2005 en geeft daarbij aan dat alle rechten zijn
voorbehouden. De bibliotheek slaat daarom alleen de code en de URI op. De
omschrijvingen worden niet gekopieerd, maar via de link getoond. Een onderdeel
zonder passende klasse krijgt een lege waarde met reden, geen gok.

## Versies

- Elke familie heeft een versie `groot.klein.patch`. Een gewijzigde maat of
  betekenis is een grote stap, een nieuw type een kleine, een tekstcorrectie een patch.
- Elke landbibliotheek heeft een uitgave, zoals `nl 2026.52`, die vastlegt welke
  familieversies erin zitten. Een project kan aan een uitgave hangen.

## API

Eerst vaste bestanden, zonder server:

```
/library/api/v1/index.json                  landen en uitgaven
/library/api/v1/nl/index.json               alle families met filtervelden
/library/api/v1/nl/<uitgave>/index.json      dezelfde lijst, vast per uitgave
/library/api/v1/families/<id>/index.json    beschikbare versies van een familie
/library/api/v1/families/<id>/<versie>/family.ifcx
/library/api/v1/search/nl.json              zoekindex voor de browser
```

De index is JSON, omdat het een wegwijzer is. De inhoud is altijd IFCX.

Een adres met een versie of uitgave verandert nooit meer van inhoud. Alleen de
gewone indexen wijzen naar de nieuwste. Elk item in de index heeft een hash. Tools
leggen een uitgave vast en leveren die mee, zodat ze offline blijven werken.

Ocondat publiceert `dist/` als bestand bij een release. De website haalt een vaste
release op en controleert de hash. De bibliotheek komt dus niet als kopie in de
broncode van de website. Een push naar Ocondat zet niets live; het kiezen van een
nieuwe release in de website wel.

## Website

`open-aec.com/library/` krijgt een landkeuze, zoeken, filters op soort en
classificatie, en per familie een pagina met voorbeeld, parameters, typen,
herkomst, licentie, kosten en download. Bij elke prijs staan datum, bron en
status direct naast het bedrag. De kennisbank staat er als eigen onderdeel naast
en linkt heen en weer. In het menu: Forum, Academy, Library, Kennisbank.

De inhoud uit de bibliotheek van Open PDF Studio (100 collecties, 41 landen) komt
hierheen. Die app krijgt zijn huidige formaat uit `dist/`, zodat er voor
gebruikers niets verandert.

De kennisbank kan beginnen met de 142 bestanden uit `master-builder-library`, maar
die repository heeft geen licentie. Eerst moet vaststaan wat hergebruikt mag worden.

Stand op 21 december 2026: de bibliotheek staat op `open-aec.com/library/`, nog
zonder link in het menu en met `noindex`. De API-uitleg staat op
`/library/api/`. `tools/library/publish-website.mjs` kopieert een build naar de
website, met de gedeelde navigatie.

## Beheer

- Wijzigingen gaan via een pull request. Automatische controle kijkt naar schema,
  ID's, rechten, eenheden en kapotte verwijzingen. Een beheerder controleert de inhoud.
- Elk gegeven noemt zijn bron. Zonder vastgestelde rechten wordt het niet gepubliceerd.
- Tools gaan één voor één over: eerst Open PDF Studio voor symbolen, daarna Open
  Calc Studio voor middelen en Open BIM Suite voor onderdelen. Een tool is pas over
  als zijn eigen kopie weg is en de uitvoer gelijk is gebleven.
- De Nederlandse BIM-bibliotheek van Open BIM Suite (issue #307 daar) wordt deel
  van deze bibliotheek. Er komt geen tweede verzameling naast.

## Afgewogen

| Aanpak | Voor | Tegen |
|---|---|---|
| **Ocondat opschonen (gekozen)** | bestaande data, naam en koppelingen blijven | eerst rechten en dubbel werk oplossen |
| Nieuwe repository | schone start | nog een plek erbij, koppelingen verhuizen |
| Bibliotheek van Open PDF Studio uitbouwen | landen en versies bestaan al | formaat is op SVG en één app gericht |

## Eerste proef

1. **Staalprofielen:** alle reeksen uit `steelprofile.json` als profieldefinitie
   met een 2D-doorsnede.
2. **Een kozijn:** breedte, hoogte en vakverdeling met constraints, plus een
   klein nodeschema dat de vakken verdeelt, in 2D en 3D.

Kosten zitten niet in de eerste proef.

Klaar als de bestanden:

- door de controle in `ifcx-explorer` en de eigen controles komen;
- met hun weergave te openen zijn;
- een geldige classificatie hebben, of een reden waarom niet;
- via de API en op een eerste `/library/`-pagina te vinden zijn;
- bij een andere maat opnieuw te genereren zijn.

## Stand van de proef (21 december 2026)

De proef is lokaal gebouwd in `library/` en `tools/library/`.

| Eis | Uitkomst |
|---|---|
| Staalprofielen | 23 reeksen, 1054 maten; alle 1074 bronrijen geplaatst |
| Massa tegen gepubliceerde tabellen | HEA, HEB, HEM, IPE, INP en UNP binnen 1,5%; UPE 80 tot en met 270 niet: te controleren |
| Kozijn | constraints en nodes werken; andere maten opnieuw te maken |
| Andere maten opnieuw maken | werkt, op de pagina en in de tests |
| API en pagina | werken lokaal, ook op telefoonformaat |
| Openen in de viewer van IFCX Explorer | nog niet geprobeerd |

Ontbreekt nog ten opzichte van gangbare tabellen: INP 600, koudgevormde C- en
Z-profielen, en veel buis- en kokermaten. Koudgevormde C-profielen met lippen en
sigma-profielen uit de tabel van Open FEM Studio blijven weg zolang hun bron
onbekend is (besloten 21 december 2026). Nog nodig voor een eerste publicatie:
een controle die voorkomt dat een uitgebrachte versie achteraf verandert, en de
besluiten hieronder.

## Voorlopige keuzes

Deze keuzes zijn bij de bouw van de proef gemaakt om door te kunnen. Ze zijn nog
niet afzonderlijk bevestigd en kunnen worden teruggedraaid.

| Keuze | Gevolg |
|---|---|
| Kosten staan later in eigen IFCX-bestanden, los van de onderdelen | een nieuwe prijs verandert geen onderdeel |
| Eigen, klein schema voor parameters en nodes | er is niets overgenomen uit de besloten OpenAEC-repository |
| Schema's staan voorlopig hier in `library/schemas/` | ze verhuizen na overleg naar het IFCX-project |
| De rekenkern is JavaScript zonder afhankelijkheden | dezelfde code rekent bij het bouwen en op de webpagina |
| De eerste pagina wordt in deze repository gemaakt | de website zelf blijft ongewijzigd tot er akkoord is |

## Licentie (besloten 21 december 2026)

- Inhoud van de bibliotheek valt onder CC BY 4.0: vrij te gebruiken, ook
  commercieel, met bronvermelding. Zie `library/LICENSE.md`.
- Nieuwe inhoud krijgt meteen CC BY 4.0. Wie bijdraagt, stemt daarmee in.
- Alle inhoud staat onder CC BY 4.0, ook wat uit het INB-Template, Open PDF Studio
  en tabellen van leveranciers komt; besloten 21 december 2026. De controle staat
  geen andere licentie toe. Elke familie noemt haar bronnen.
- Prijzen en normen van anderen houden de licentie van hun bron en worden alleen
  opgenomen als die publicatie toestaat.
- Programmacode blijft LGPL-3.0.
- De BIM Tutorials-bibliotheek (Revit, uitgaven 2019, 2022 en 2023) mag openbaar
  worden omgezet en gepubliceerd; besloten 21 december 2026. De herkomst van elke
  omgezette familie verwijst naar die bibliotheek.
- De Revit-lezer van Open BIM Suite leest sinds 21 december 2026 ook wat een
  familie parametrisch maakt: formules, gelabelde maten, gelijke verdelingen,
  uitlijningen en gekoppelde eigenschappen. Alle 88 families van de uitgave 2019
  worden gelezen. Dat werk staat op een eigen branch van de lezer en is nog niet
  met de API vergeleken.
- De eerste familie is omgezet: de hoedligger (`shared/profiles/hoedligger`) uit
  `28_SF_THQ.rfa`. `tools/library/import-revit.mjs` neemt parameters en formules
  over, lost de plaats van elk referentievlak op uit de gelabelde maten en
  gelijke verdelingen, en legt de hoeken van de schets op die vlakken. Gelabelde
  hoekmaten worden nog niet omgezet; bogen in een schets ook niet.
- Detailniveau staat per familie in `lod`. Het hoedprofiel is LOD 300. De gelaste
  hoedligger (`nl/28-draagconstructie/hoedligger-gelast`) is LOD 400: een IfcBeam
  uit vier platen (IfcPlate) en vier hoeklassen (IfcFastener, WELD), elk een eigen
  IFCX-object; een las draagt keeldoorsnede, beenlengten en lengte. De opbouw en de
  lasmaat staan niet in de bron en zijn een voorbeeld, geen berekende las.
- Voor hoedliggers is geen norm met een maatreeks; leveranciers publiceren eigen
  tabellen. Uit de tabellen van STM Steel (geraadpleegd 21 december 2026) zijn de
  maten overgenomen, niet de capaciteiten: 199 THQ-maten in het hoedprofiel en de
  gelaste ligger, en de SFB- en IFB-liggers (`sfb-ligger`, `ifb-ligger`) voor zover
  het walsprofiel in de bibliotheek staat. De massa per meter uit de tabel is bij
  elke maat de controle.
- Uit Open PDF Studio zijn de doorsneden van prefab vloeren
  overgenomen: kanaalplaatvloer (12 maten), isolatieplaatvloer (39) en
  PS-isolatievloer (8), in `nl/23-vloeren/`. Elke maat draagt haar eigen vaste vorm
  (`openaec::library::shape`: gebieden per materiaal met gaten, en losse lijnen); de
  node `typeShape` tekent die. Open PDF Studio haalde ze uit de DXF-bibliotheek van
  een leverancier.
- Tekenstandaarden staan als IFCX in `shared/standards/`. De eerste is
  `hatches.ifcx`: de 23 arceringen van NEN 47 en 72 in kleur, overgenomen uit Open
  BIM Suite (oorspronkelijk uit het INB-Template), onder `openaec::hatchstandard`
  zoals Open BIM Suite die kent. Een arcering is een tegel met tekens; 61 van de 95
  bestaan uit hele lijnen en hebben ook hun lijnfamilies. De API geeft het bestand
  onder `standards/`.
- `shared/standards/drawing.ifcx` is de Nederlandse tekenstandaard van Open BIM
  Suite, in dezelfde vorm (`openaec::drawing::*`) maar met leesbare paden: 15
  lijnpatronen (ISO 128-2), 9 pendiktes, 11 lijnstijlen, 5 teksthoogten, de schalen
  en 20 soorten tekeningen. De pagina `standards/` toont alles met voorbeelden.
  Maatvoeringsstijlen en lagen heeft geen van de bronnen; die staan er niet in.
- De kanaalplaatvloer houdt haar echte doorsneden, met randprofiel en de juiste
  vorm van de kanalen, en heet naar haar dikte: Kanaalplaat 200 en Kanaalplaat 200
  pasplaat. Een vereenvoudigde, parametrische vorm (rechthoek met ronde kanalen)
  is geprobeerd en weer verwijderd: die klopte niet met de werkelijke doorsnede.
  Van andere leveranciers zijn online alleen gewichten en breedten gevonden, geen
  doorsneden; die zijn niet opgenomen.
- Een gebied van een vaste doorsnede noemt zijn arcering: prefab beton krijgt
  NEN 47 teken 6, isolatie teken 17. De pagina en de IFCCAD-tekening (als
  `ifccad::hatch` met lijnfamilies) tekenen die voor schaal 1:10.
- Een doorsnede door staal is massief zwart; een familie zegt met `material` dat zij
  van staal is. Een ander materiaal krijgt de arcering die zijn patroon noemt
  (`NEN47_17_isolatie` is teken 17), als die uit hele lijnen bestaat. Isolatie is
  onder 60 graden gearceerd; de bron tekent haar onder 45.
- Stalen liggers en kolommen (`nl/28-draagconstructie/ligger-*` en `kolom-*`) zijn
  de staalprofielen met een lengte: IfcBeam en IfcColumn, NL-SfB 28.11 (uit bSDD) en
  hoofdstuk 25 van STABU. Dat zijn twee verschillende indelingen: NL-SfB deelt een
  gebouw in naar element, STABU een bestek naar soort werk. Van STABU staat er alleen
  het hoofdstuk; de catalogus zelf is niet geraadpleegd (`src/stabu.mjs`).
  Liggers: HEA, HEB, HEM, IPE, INP, UNP, UPE en kokers;
  kolommen: HEA, HEB, HEM, IPE, kokers en buizen. Een koker of buis blijft in 3D hol.
- Het overzicht is een raster van tegels per soort, elk met haar tekening op
  millimeterpapier. Een familie kan met `preview` de maat noemen waarmee zij wordt
  getoond.
- Isolatie in een laag wordt van vlak tot vlak gearceerd (`fit: thickness`): de
  kruisende lijnen beginnen in een hoek en raken beide vlakken, zodat er hele
  kruisen in de dikte passen.
- Damwandprofielen (`shared/profiles/damwand-az`, `-au`, `-pu` en `-gu`, 77 maten)
  hebben de omtrek die de catalogus van de fabrikant tekent, met de sloten; die is
  met `export-sheet-piles.py` uit de vectortekeningen van de catalogus gehaald. De
  waarden per meter wand komen uit Open Geotechniek Studio. Per walsgroep tekent de
  catalogus één vorm, dus dunnere en dikkere planken van een groep delen die. Een
  eerdere schets met een aangenomen flensbreedte klopte niet en is verwijderd.
  Profielen zonder eigen tekening, en die van andere fabrikanten, staan er niet in.
- Kokers hebben extra namen (Koker, Kokerprofiel, RHS of SHS). Liggers en kolommen
  worden met een lengte van 1000 mm getoond.
- De pagina `materials/` toont alle materialen als tegels, met kleur, arcering en
  de naam volgens NAA.K.T. (naam en kenmerk uit `base` en `type`; een toepassing
  is bij de materialen niet vastgelegd). Daarboven staat een editor voor een
  laagopbouw: soort, lagen met materiaal en dikte, een doorsnede met de arceringen
  en het resultaat als IFCX met `openaec::buildup`, de vorm die Open BIM Suite leest
  (dikte in meters). De editor bewaart niets; je downloadt het bestand.
  Materialen van leveranciers staan er nog niet in: daarvoor is geen bron aangewezen.
- De bibliotheek begint met tegels per richting: bouwonderdelen per soort,
  materialen en laagopbouw, arceringen, tekenstandaarden, de IFCCAD-viewer en de
  API, uitvoeringstechnieken en bestekparagrafen.
- Bestekparagrafen (`nl/bestek/bestek.ifcx`) komen uit Open Requirements Studio:
  59 eigen, generieke paragrafen in 15 hoofdstukken, elk met omschrijving,
  materialen, uitvoering en oplevering en hun invulvelden, plus 21 aanvullende
  bepalingen. Het zijn geen teksten uit een bestekssystematiek van een ander.
- Daarbij komen 254 formules die uit de normen zelf zijn overgeschreven als eigen
  rekenfragment (`tools/library/sources/normen/`): NEN-EN 1993-1-1 (82) en NEN-EN
  1992-1-1 (172). De pdf's zijn webafdrukken waarin formulebeelden ontbreken; die
  formules zijn uit kennis van de norm geschreven en nagelopen, niet tegen de pagina
  gecontroleerd. Elke formule heeft gezette regels (TeX) met de uitkomst van het
  voorbeeld, gemaakt met `typeset-formulas.mjs`.
- De formules vormen een net van nodes: elke norm (`openaec::library::standard`, met
  jaar van uitgave en de wijzigingen, correcties en nationale bijlage met hun jaar)
  heeft artikelen (`standardClause`) en elk artikel de formules die eruit komen. Een
  formule wijst met `source` naar haar norm en artikel, en met `uses` naar de
  formules die een grootheid leveren die zij vraagt. De uitgave staat alleen bij
  formules die uit de norm zelf zijn overgeschreven; bij de 137 uit de app is niet
  vastgelegd welke uitgave gevolgd is.
- Normen en formules (`shared/normen/formules.ifcx`) zijn de 137 formules van Open
  CalcSheet Studio: 94 bij EN 1990, 1991, 1992, 1993 en 1995, elk met artikel en
  formulenummer, en 43 uit de mechanica. Het zijn eigen rekenfragmenten. De tekst en
  de tabellen van de Eurocodes zelf staan er niet in: daarop rust auteursrecht van
  de normalisatie-instituten, en alle formules en tabellen overnemen kan pas met
  hun toestemming. EN 1994, 1996, 1997, 1998 en 1999 ontbreken nog.
- Prefab-verbindingen (`nl/28-prefab-verbindingen`): 16 generieke families en 9 van
  leveranciers, met een koppeling in beide richtingen. Per onderdeel is in te stellen
  of het op de tekening komt; het gewicht telt altijd mee. Prijzen staan er niet in:
  een kostenbibliotheek verwijst naar het pad van het leveranciersobject.
- Van brand (EN 1991-1-2, 1992-1-2, 1993-1-2, 1995-1-2) en van bevestigingen in beton
  (EN 1992-4) staan de formules erin; tabelwaarden zijn invoer.
- Uitvoeringstechnieken (`nl/uitvoering/technieken.ifcx`) zijn in eigen woorden
  beschreven, met methoden, werkwijze in stappen, aandachtspunten en bronnen met
  raadpleegdatum. De eerste twee, als referentie: een kanaalplaatvloer leggen
  (naar het verwerkingsvoorschrift van een leverancier, de getallen daarin
  nagelezen) en een stalen damwand inbrengen (naar een productmethodeblad van
  Rijkswaterstaat en twee aannemers; die bron is dunner).
- Arceringen zijn ook objecten: elke arcering heeft een tegel en een eigen pagina
  met haar eigenschappen en IFCX.
- De spouw is een materiaal (`air`) en staat in de spouwmuur van de laagopbouw.
- De hartlijnen van een samengestelde doorsnede (SFB, IFB) gaan door het
  zwaartepunt van het geheel.
- De IFCCAD-viewer (`site/cad/`) tekent een IFCCAD-tekening uit een IFCX-bestand in
  de browser: lijnen, polylijnen met bogen, cirkels, ellipsen, vlakken, arceringen
  als vlak, tekst, blokken en maatvoering, per laag aan en uit te zetten. Een
  arcering van doorgetrokken lijnen wordt getekend; een arcering met streepjes wordt
  nog een lichte tint, en lijnpatronen een doorgetrokken lijn. Elke 2D-tekening van de bibliotheek opent er met één klik in.
- Herkomst noemt per bron de naam, het adres en de dag van raadplegen
  (`provenance.sources`); de pagina toont die.

## Besluiten die op de gebruiker wachten

1. Mag Halfen-, ArcelorMittal- en communitymateriaal openbaar staan, en waar komt
   het privé-archief voor bestanden zonder vastgestelde rechten?
2. Mag het parametermodel uit de besloten OpenAEC-repository hier openbaar worden?
3. Mag het opschonen beginnen (verwijderen en verplaatsen van bestaande bestanden)?
4. Mag de bibliotheek op de website komen, en wanneer?
5. Wat antwoorden we op issue #3 en pull request #2?
