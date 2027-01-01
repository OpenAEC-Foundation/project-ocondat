# Bibliotheek: eerste proef

Maakt van de bronnen in `library/` de 2D- en 3D-weergave, een statische API en een
webpagina. Het ontwerp staat in `docs/design/2026-12-18-centrale-bibliotheek.md`.

## Gebruik

Nodig: Node 24. Er zijn geen pakketten om te installeren.

```sh
node tools/library/build.mjs                  # weergaven en dist/ maken
node tools/library/build.mjs --check          # alleen controleren
node --test "tools/library/test/*.test.mjs"   # tests
python -m http.server 8791 --directory dist   # daarna http://localhost:8791/library/
```

Controle met IFCX Explorer:

```sh
node tools/library/package.mjs <nieuwe-map-2d> <map-van-ifcx-explorer> 2d-1   # bronnen en een zesde van de tekeningen, tot en met 2d-6
node tools/library/package.mjs <nieuwe-map-3d> <map-van-ifcx-explorer> 3d-1   # bronnen en een zesde van de modellen, tot en met 3d-6
ifcx-reference validate <nieuwe-map-2d>
ifcx-reference validate <nieuwe-map-3d>
```

## Wat is bron en wat is gemaakt

| Bestand | Soort |
|---|---|
| `family.ifcx` van het kozijn, `materials.ifcx`, `schemas/*.ifcx` | bron, met de hand te wijzigen |
| `shared/profiles/*/family.ifcx`, `nl/library.ifcx` | gemaakt uit `steelprofile.json` met `import-steel.mjs` |
| `shared/profiles/hoedligger/family.ifcx` | gemaakt uit `sources/parametric/*.json` met `import-parametric.mjs`; die JSON bevat parameters, formules en referentievlakken |
| `shared/profiles/sfb-ligger`, `ifb-ligger` | gemaakt met `import-floor-beams.mjs` uit `sources/stm/hat-beams.json` (door `export-stm.py` uit de tabellen van de leverancier gehaald) en de walsprofielen van de bibliotheek |
| `nl/23-vloeren/kanaalplaatvloer`, `isolatieplaatvloer`, `ps-isolatievloer` | gemaakt met `import-floors.mjs` uit `sources/open-pdf-studio/floors.json` |
| `shared/symbols/*/symbols.ifcx` | gemaakt met `import-symbols.mjs` uit `sources/open-pdf-studio/library.json` (met `export-symbols.mjs` uit de Open PDF Studio library gehaald), de eigen symbolen in `sources/symbols/fire-plan.mjs` en de componenten in `vendor/open-pdf-studio/`; namen staan in `sources/symbols/names.txt`; componenten die de bibliotheek zelf op schaal tekent, staan in `src/components.mjs` |
| `shared/profiles-world/*/family.ifcx` | gemaakt met `import-world-steel.mjs` uit hetzelfde `library.json` |
| `nl/27-daken/dakplaat-staal` | gemaakt met `import-roofs.mjs` uit `sources/sab/roof-decks.json`: hartlijn, werkende breedte en massa uit de documentatie van de fabrikant |
| `shared/standards/hatches.ifcx` | gemaakt met `import-standards.mjs` uit `sources/open-bim-suite/hatches-nl.json` |
| `nl/systemen/*` | gemaakt met `import-systems.mjs`: opbouwen in lagen (stijlen, platen, isolatie, metselverbanden), uitgewerkt door `src/layers.mjs`; de groepen staan in `src/systems.mjs` |
| dakranden, goten, houtverbindingen, ladders, hekwerk en hang- en sluitwerk | gemaakt met `import-envelope.mjs` |
| bedden, kasten, zitmeubels, witgoed, liften en roltrap | gemaakt met `import-interior.mjs` |
| `nl/terrein/*`: beplanting, straatmeubilair, voertuigen en bouwplaats | gemaakt met `import-site.mjs` |
| paalpoeren, kelkpoeren, keerwanden, raat- en plaatliggers, koudgevormde gordingen, brugdelen, vangrails en kolomverbindingen | gemaakt met `import-structures.mjs` |
| `nl/28-draagconstructie/gording-sadef-*`, `gording-hardeman-sigma` | gemaakt met `import-purlins.mjs` uit `sources/sadef/purlins.json` en `sources/hardeman/purlins.json`; de gezette doorsnede staat in `src/cold-formed.mjs` |
| betonkolommen en -balken, poeren op vier tot zes palen, raat-, cellen- en plaatligger, algemene koudgevormde profielen | opnieuw getekend met `import-upgrade-structure.mjs`, met afrondingen, lassen en wapening |
| booster- en ventilatiewarmtepomp, waterslagdemper, douche-wtw, regenwaterunit, ontvochtiger, suskast, knikarm- en uitvalscherm, inbouwkasten voor vogels en vleermuizen; verdeler vloerverwarming | gemaakt met `import-more-mep.mjs` |
| strengenanker, klapanker, ankerscherm, afdekkap, damwandgording, stalen en prefab deksloof, buisstempel, Berliner wand, combiwand, beschoeiing, uitstroomklep, peilbuis; kadebolder, haalkom, kadeladder, fenders, wrijfstijl, meerpaal, dukdalf, remmingwerk, peilschaal | gemaakt met `import-quay.mjs` |
| schotbalkstuw, kantelstuw, puntdeuren, vijzel, duiker met kopmuren, ecoduiker, amfibieëntunnel, vistrap; tunnelring, tunnelbak, fietstunnel; dijk, stortsteen, blokkenmuur, caisson, diepwand; steigers, boeien; vakwerkbrug, vingervoeg, obstakelbeveiliger, wildrooster, hectometerpaal; wadi, zinker, bergbezinkbassin; perron, bovenleidingportaal, stootjuk, overwegboom | gemaakt met `import-civil.mjs` |
| RAW-hoofdstukken, IMBOR 2025 en de objecttypenbibliotheek van Rijkswaterstaat bij de onderdelen voor grond-, weg- en waterbouw | regels in `src/gww.mjs`, adressen in `src/gww-codes.mjs` |
| waterslagen Barok, Rococo en Primaire en lekdorpels van Roval, per artikel (`sources/roval/sills.json`) | gemaakt met `import-roval.mjs` |
| hoekprofielen, AS 500, HZ-profielen en sloten voor damwand, Deltabeam, SIP-paneel Kingspan TEK, schilwand, Nehobo- en Thermositevloer, muurafdekkingen Roval (`sources/arcelormittal/accessories.json`, `sources/peikko/deltabeam.json`) | gemaakt met `import-maker-parts.mjs` |
| NLCS 5.02 als standaard: lagen, lijntypen, arceringen, kleuren en symbolen (`library/shared/codes/nlcs-standard.ifcx`, pagina `nlcs/`) | gemaakt met `import-nlcs.mjs` |
| lampen, lichtmasten, elektrische toestellen, klimaattechniek, pompen, vaten en brandkranen | gemaakt met `import-technical.mjs` |
| keukenkasten, extra sanitair, kantoormeubels, bijzondere deuren en lichtkoepels | gemaakt met `import-fittings.mjs` |
| kranen met hun lastentabel | gemaakt met `import-cranes.mjs`, de tabellen staan in `sources/cranes` |
| gevelsteiger, trappentoren en losse steigerdelen | gemaakt met `import-scaffold.mjs` |
| zinken daken met fels of roef, en houten gevels: Zweeds rabat, bevelsiding, rabat en rhombus | gemaakt met `import-cladding.mjs` |
| hout, lijstwerk en plaatmateriaal uit de handel (`nl/28-hout`) | gemaakt met `import-wood.mjs`, naar het aanbod van een houthandel |
| roosters, kleppen, dempers en luchtbehandelingskasten uit het aanbod van een leverancier (`nl/57-luchtbehandeling`) | gemaakt met `import-grilles.mjs` en `import-climate.mjs`; gedeelde vormen in `climate.mjs` |
| balkonplaat, verhoogde vloer, kanteldeur, zonwering, vloerluik, pompput, zonnecollector, pergola en glijbaan | gemaakt met `import-exterior.mjs` |
| afsluiters, regelkleppen, filters en meters met flenzen, hulpstukken voor rechthoekige kanalen, hulpstukken voor kabelladders en installatiebuis | gemaakt met `import-valves.mjs` |
| hoogwerkers, bouwliften, betonmixer en vrachtwagen | gemaakt met `import-lifts.mjs` |
| `nl/21-wanden/geveldrager`, `geveldrager-anker` | gemaakt met `import-masonry.mjs`; de vorm staat in `src/facade.mjs` |
| `nl/spoor/*` | gemaakt met `import-track.mjs` uit `sources/rails/rails.json`: maten en massa volgens de leveranciers |
| `nl/28-draagconstructie/ligger-*`, `kolom-*` | gemaakt met `import-members.mjs` uit de staalprofielen van de bibliotheek |
| `shared/profiles/damwand-*` | gemaakt met `import-sheet-piles.mjs` uit `sources/open-geotechniek-studio/sheet-piles.json` en de omtrekken in `sources/arcelormittal/` (met `export-sheet-piles.py` uit de catalogus gehaald) |
| `shared/profiles/damwand-larssen`, `damwand-hoesch` | gemaakt met `import-sheet-piles.mjs` uit `sources/terra-infrastructure/sheet-piles.json`: de tabellen en de hartlijn van de doorsnedetekeningen uit het handboek van de fabrikant (met `export-terra-sheet-piles.py` uit de pdf gehaald) |
| `nl/28-prefab-verbindingen/*` | gemaakt met `import-prefab.mjs` uit `sources/prefab/connections.json`: maten uit leveranciersdocumentatie en uit de 3BM-bibliotheek |
| `sources/normen/*.json` | formules per norm, met de hand en door lezen van de norm geschreven; controleer met `check-formulas.mjs` en zet ze met `typeset-formulas.mjs` (beide vragen het pad naar de rekenkern van Open CalcSheet Studio) |
| `shared/normen/formules.ifcx` | gemaakt met `import-texts.mjs` uit `sources/open-calcsheet-studio/formulas.json` (met `export-formulas.mjs` uit Open CalcSheet Studio gehaald) |
| `nl/bestek/bestek.ifcx`, `nl/uitvoering/technieken.ifcx` | gemaakt met `import-texts.mjs` uit `sources/open-requirements-studio/bestek.json` (met `export-specifications.py` uit de TOML-bestanden gehaald) en `sources/techniques/technieken.json` (met de hand geschreven) |
| `2d.ifcx`, `3d.ifcx` | gemaakt door de build; bewaart de hash van de bron; profielen hebben geen 3D |
| `dist/` | gemaakt door de build; staat niet in git |

## Prefab-verbindingen

- Een generieke maat en de producten van leveranciers wijzen naar elkaar met
  `openaec::links` (`product` en `generic`). De validatie keurt een koppeling af die
  maar één kant op gaat.
- Met de parameter `tekening` op uit blijft een onderdeel van de 2D-tekening weg. Het
  model en het gewicht veranderen niet.
- Het gewicht volgt uit de vorm en de dichtheid van het materiaal (`src/quantities.mjs`),
  tenzij het component zelf een `GrossWeight` berekent, zoals bij gaines.
- `api/v1/nl/connections.json` is de hoeveelhedenstaat. Het veld `path` is de vaste
  sleutel van een object; een kostenbibliotheek kan daarnaar verwijzen.

## Grenzen

- Constraints: afstand, uitlijnen, zichtbaarheid en wel of niet op tekening (`drawn`). Nodes: acht profielvormen, een
  vrij profiel (`outline`), een vaste vorm per maat (`typeShape`, `typeProfile` voor een van meer doorsneden met een naam, en `typeParts` voor platen met gaten), `extrude`, `prism`, `turn`, `bar`, `horn`, `box`, `plate`, `weld`, `divide` en `boxes`. Geneste families
  zijn er nog niet.
- Uit een parametrische bron komen formules, referentievlakken, gelabelde maten, gelijke
  verdelingen en rechte schetslijnen mee. Gelabelde hoekmaten en bogen nog niet.
- Het kozijn is vereenvoudigd: geen sponningen, glaslatten of draaiende delen.
- De build bewaakt nog niet dat een uitgebrachte versie ongewijzigd blijft. Dat moet
  er zijn voor de eerste publicatie.
- De pagina is alleen in het Nederlands.
- T-profielen zijn vereenvoudigd: lijf en flens zonder helling.
- Na een nieuwe build kan de browser oude scripts uit zijn cache gebruiken; voor de
  website is een versienummer in de bestandsnamen nodig.

## Afbeeldingen op de site

De foto's van onderdelen worden in de browser gemaakt, uit de modellen van de bibliotheek zelf. Er staan geen fotobestanden in de repository.

- `site/surface.js`: hoe een materiaal eruitziet (kleur, structuur, glans). Een nieuw materiaal krijgt hier zo nodig een regel.
- `site/studio.js`: maakt een foto met zacht licht en schaduw. Zonder WebGL 2 maakt `site/viewer.js` een eenvoudiger beeld.
- `site/covers.js`: wat er op de tegels van de startpagina staat.
