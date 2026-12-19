# Bibliotheek: eerste proef

Maakt van de bronnen in `library/` de 2D- en 3D-weergave, een statische API en een
webpagina. Het ontwerp staat in `docs/design/2026-12-18-centrale-bibliotheek.md`.

Alle prijzen en normen zijn verzonnen voorbeelden. Gebruik ze niet in een begroting.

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
node tools/library/package.mjs <nieuwe-map> <map-van-ifcx-explorer>
ifcx-reference validate <nieuwe-map>
```

## Wat is bron en wat is gemaakt

| Bestand | Soort |
|---|---|
| `family.ifcx`, `materials.ifcx`, `library.ifcx`, `costs/*.ifcx`, `schemas/*.ifcx` | bron, met de hand te wijzigen |
| `shared/profiles/hea/family.ifcx` | gemaakt uit `steelprofile.json` met `import-hea.mjs` |
| `2d.ifcx`, `3d.ifcx` | gemaakt door de build; bewaart de hash van de bron |
| `dist/` | gemaakt door de build; staat niet in git |

## Grenzen

- Constraints: afstand, uitlijnen en zichtbaarheid. Nodes: `iSection`, `extrude`,
  `box`, `divide` en `boxes`. Geneste families zijn er nog niet.
- Het kozijn is vereenvoudigd: geen sponningen, glaslatten of draaiende delen.
- De build bewaakt nog niet dat een uitgebrachte versie ongewijzigd blijft. Dat moet
  er zijn voor de eerste publicatie.
- De pagina is alleen in het Nederlands.
