# Ontwerp: Ocondat als centrale bouwbibliotheek

Status: voorstel, wacht op akkoord. Datum: 18 december 2026.

## Doel

Ocondat (Open Construction Data) wordt de ene centrale bibliotheek voor alle
OpenAEC-tools: 2D-onderdelen, symbolen, 3D-onderdelen, materialen, profielen en
parametrische families. Alles staat in IFCX, 2D als IFCCAD. Nederland is het
eerste land. Mensen gebruiken de bibliotheek via `open-aec.com/library/`, tools
via een API.

Waarom: nu heeft elke tool een eigen kopie van symbolen, profielen en materialen.
Die lopen uiteen en een verbetering komt maar op één plek terecht.

**Wel:** één bron, versies, herkomst en rechten per onderdeel, bSDD en NL-SfB,
parametrische informatie in meerdere vormen.

**Niet in de eerste versie:** alle landen, een server met zoekfunctie, online
bewerken, en het volledig nabootsen van de parametrische motor van andere
programma's.

**Mislukt als:** tools toch eigen kopieën houden, bestanden zonder geldige
rechten openbaar staan, of niemand ziet waar een waarde vandaan komt.

## Wat er nu staat

98.080 van de bestanden (3,3 GB uitgepakt) staan in `DXF Library/`.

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
    materials/  profiles/  symbols/
  nl/
    library.ifcx              naam "Nederland", versie, normen, gebruikte delen
    31-kozijnen/<familie>/
      family.ifcx             identiteit, classificatie, parameters, typen
      2d.ifcx                 IFCCAD (alleen los als het groot is)
      3d.ifcx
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
- Parameters volgen het parametermodel van een ander OpenAEC-project. Constraints ook, waar dat kan.
  Nodes ontbreken daar en krijgen een eigen schema, `openaec::nodes`.
- Een node heeft een naam, een versie en een vaste betekenis. Nodes voeren geen
  vrije programmacode uit, zodat een bibliotheekbestand veilig te openen is.
- Wat een omzetting uit een ander programma niet aankan, wordt gemeld en niet
  stilzwijgend weggelaten.

## Aansluiting op het IFCX-project

Dezelfde spelregels als IFCX Explorer: identiteit via `path`, imports op
document-ID, onbekende velden blijven bewaard, afgeleiden met een hash van hun
invoer. Twee punten vragen overleg met de beheerder daarvan:

- De huidige lader weigert `inherits`. Typen die van een familie erven zijn daar
  wel voor bedoeld. Tot dat werkt, verwijst een type met een gewone verwijzing
  naar zijn familie.
- De schema's voor parameters, constraints en nodes horen op één plek. Voorstel:
  de schema's in `ifcx-rs`, de inhoud hier.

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
/library/api/v1/nl/<familie>/family.ifcx    de familie zelf
/library/api/v1/search/nl.json              zoekindex voor de browser
```

De index is JSON, omdat het een wegwijzer is. De inhoud is altijd IFCX.

## Website

`open-aec.com/library/` krijgt een landkeuze, zoeken, filters op soort en
classificatie, en per familie een pagina met voorbeeld, parameters, typen,
herkomst, licentie en download. De kennisbank staat er als eigen onderdeel naast
en linkt heen en weer. In het menu: Forum, Academy, Library, Kennisbank.

De inhoud uit de bibliotheek van Open PDF Studio (100 collecties, 41 landen) komt
hierheen. Die app krijgt zijn huidige formaat uit `dist/`, zodat er voor
gebruikers niets verandert.

## Afgewogen

| Aanpak | Voor | Tegen |
|---|---|---|
| **Ocondat opschonen (gekozen)** | bestaande data, naam en koppelingen blijven | eerst rechten en dubbel werk oplossen |
| Nieuwe repository | schone start | nog een plek erbij, koppelingen verhuizen |
| Bibliotheek van Open PDF Studio uitbouwen | landen en versies bestaan al | formaat is op SVG en één app gericht |

## Eerste proef

1. **HEA-profielen:** een typentabel met een formule, in 2D en 3D.
2. **Een kozijn:** breedte, hoogte en vakverdeling met constraints, plus een
   klein nodeschema dat de vakken verdeelt.

Klaar als beide bestanden:

- door de controle in `ifcx-rs` komen;
- met hun 2D- en 3D-weergave te openen zijn;
- een bSDD-URI en NL-SfB-code hebben;
- via de API en op een eerste `/library/`-pagina te vinden zijn;
- bij een andere maat opnieuw te genereren zijn.

Openstaande datacorrecties in `steelprofile.json` (pull request #5) worden eerst
nagerekend, omdat de HEA-proef op die tabel bouwt.

## Open punten

1. Mag Halfen-, ArcelorMittal- en communitymateriaal openbaar staan? Tot dat
   vaststaat gaat het naar het privé-archief.
2. Welke licentie geldt voor de inhoud? De repository is LGPL-3.0, maar
   `Libraries/Netherlands` noemt GPL-3.0. Voor data past CC BY 4.0 beter; dat
   vraagt toestemming van iedereen die heeft bijgedragen.
