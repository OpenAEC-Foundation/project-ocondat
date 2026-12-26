# Ontwerp: de bibliotheek opschalen

Datum: 26 december 2026.

## Doel

De bibliotheek moet zo volledig worden dat een ontwerper of installateur geen andere
productbibliotheek nodig heeft. Grote productbibliotheken tellen tienduizenden artikelen.
Dat aantal is hier alleen haalbaar als een artikel een maat van een parametrisch component
is, en niet een los model.

## Uitgangspunten

- Tel in maten, niet in modellen. Eén goed component met een reeks van 200 maten is meer
  waard dan 200 bestanden, en kleiner.
- Elke maat heeft een bron en een raadpleegdatum. Aangenomen maten staan erbij als aanname.
- Niets komt uit andere productbibliotheken. De bron is de fabrikant, een norm die wij
  zelf in formules hebben uitgewerkt, of ons eigen werk.
- Merknamen, logo's en bestanden van een fabrikant alleen na toestemming.
- Elk component heeft een IFC-klasse, en waar die past een NL-SfB- en STABU-code.

## Drie wegen naar meer inhoud

1. **Generieke reeksen.** Per vakgebied alle gangbare vormen met hun volledige maatreeks.
   Dit kan zonder anderen en dekt het grootste deel van het tekenwerk.
2. **Reeksen van fabrikanten.** Een fabrikant levert een tabel met artikelnummer, maten,
   gewicht en link. De bibliotheek koppelt die aan een bestaand component. Een nieuw model is
   alleen nodig als de vorm echt anders is.
3. **Bijdragen.** Iemand stuurt een component of tabel in. De controle die nu al draait
   (gesloten lichamen, geldige maten, bron, namen in twee talen) keurt die eerst.

## Volgorde

| Stap | Inhoud | Klaar als |
| --- | --- | --- |
| 1 | Generieke installaties: kanalen, leidingen, kabelwegen, sanitair, brandveiligheid | elk vakgebied zijn gangbare reeksen heeft |
| 2 | Generieke bouwkunde: kozijnen, trappen, plafonds, bevestiging | idem |
| 3 | Vast tabelformaat voor fabrikanten, met controle en koppeling aan een component | een fabrikant zonder hulp een reeks kan aanleveren |
| 4 | Per fabrikant toestemming, tabel en logo | de reeks compleet is, met artikelnummers |
| 5 | Zoeken op artikelnummer, eigenschap en maat over alle fabrikanten | een vraag als "brandklep Ø 250 EI 120" direct resultaat geeft |

## Wat de techniek aankan

De pagina laadt eerst alleen een overzicht en haalt een component op als dat in beeld komt.
Dat overzicht groeit mee met het aantal maten. Boven ongeveer 50.000 maten moet het worden
gesplitst: een kort overzicht per component en een aparte zoeklijst voor maten en
artikelnummers. Dat hoort bij stap 5.
