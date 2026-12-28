// Parts for halls: precast sandwich facades, the ventilated finish on liner trays, aluminium windows,
// a floor edge with its balustrade, a crane runway, a roof outlet and a dock leveller. Sizes are common
// ones, drawn from scratch; a supplier gives those of the product.
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const hallParts = ({ layered, shaped, mm, choice, LENGTH, region, piece, corners, rect, folded, arc }) => {
  const own = (name, nl, en) => mm(name, nl, en, { role: 'instance', default: { number: 0 }, minimum: 0 });
  const ZINC = 'staal-thermisch-verzinkt';
  const ALU = 'metaal-aluminium';
  return [
    (() => {
      // Lies with its outer leaf below; standing in a section its outer leaf is on the right.
      const types = [{ id: 's-70-120-100', name: 'Prefab betonsandwich 70 + 120 + 100, 290 mm', english: 'Precast concrete sandwich 70 + 120 + 100, 290 mm', values: { d: 290, material: 'beton-prefab' } }];
      return {
        folder: 'betonsandwich', names: ['Prefab betonnen sandwichelement', 'Precast concrete sandwich element'], ifc: 'IfcWall', types,
        text: ['Gevelelement met een buitenblad van 70 mm, een kern van PIR en een dragend binnenblad van 100 mm. Langs een rand of opening kan het beton dicht zijn, met een strook isolatie van 20 mm achter het buitenblad. Het buitenblad kan aan elk eind verspringen, voor een naad met een trede. De lengte is vrij.', 'Facade element with an outer leaf of 70 mm, a core of PIR and a loadbearing inner leaf of 100 mm. Along an edge or opening the concrete can be solid, with a strip of insulation of 20 mm behind the outer leaf. The outer leaf can be offset at either end, for a stepped joint. Its length is free.'],
        parameters: [mm('d', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), choice(types), LENGTH, own('v', 'Dicht beton aan het begin', 'Solid concrete at the start'), own('k', 'Dicht beton aan het eind', 'Solid concrete at the end'), own('t', 'Buitenblad steekt uit aan het begin', 'Outer leaf stands out at the start'), own('u', 'Buitenblad is korter aan het eind', 'Outer leaf is shorter at the end')],
        nodes: [
          region('buitenblad', [corners([['0 - t', 0], ['L - u', 0], ['L - u', 70], ['0 - t', 70]])]),
          piece('kern', [corners([[0, 70], ['L', 70], ['L', 90], ['L - k', 90], ['L - k', 190], ['v', 190], ['v', 90], [0, 90]])], 'isolatie-pir'),
          region('binnenblad', [corners([[0, '190 - 100 * min(1, v)'], ['v', '190 - 100 * min(1, v)'], ['v', 190], ['L - k', 190], ['L - k', '190 - 100 * min(1, k)'], ['L', '190 - 100 * min(1, k)'], ['L', 'd'], [0, 'd']])]),
        ],
      };
    })(),
    shaped('elementanker', 'Verankering van een betonelement', 'Fixing of a precast element', ['Ankerrail in het binnenblad met een bout M16, van boven gezien. Een klemplaat grijpt achter de flens van de kolom, zodat het element kan schuiven. Aantal en maat volgen uit een berekening.', 'Channel cast into the inner leaf with a bolt M16, seen from above. A clamping plate grips behind the flange of the column, so that the element can move. Number and size follow from a calculation.'], 'IfcDiscreteAccessory', [
      ['klemplaat-m16', 'Klemplaat met bout M16 in ankerrail', 'Clamping plate with bolt M16 in a cast-in channel', ZINC, box(-75, 54, 45, 66), undefined, { also: [...rail(), { material: ZINC, loops: [box(-8, -20, 8, 54)] }, { material: ZINC, loops: [box(-13, 66, 13, 82)] }, { material: 'staal-s235', loops: [box(20, 0, 40, 54)] }] }],
      ['bout-m16', 'Bout M16 in ankerrail', 'Bolt M16 in a cast-in channel', ZINC, box(-8, -20, 8, 50), undefined, { also: [...rail(), { material: ZINC, loops: [box(-13, 50, 13, 66)] }] }],
    ]),
    shaped('kitvoeg', 'Kitvoeg met rugvulling', 'Sealant joint with backing rod', ['Elastische kit op een rugvulling, in doorsnede. De voeg begint bij het oppervlak.', 'Elastic sealant on a backing rod, in section. The joint starts at the surface.'], 'IfcCovering', [['20', 'Kitvoeg op rugvulling, 20 mm', 'Sealant on backing rod, 20 mm', 'elastomeer', [[4, 0], [16, 0], [12, 5], [11, 10], [12, 15], [16, 20], [4, 20], [6, 15], [7, 10], [6, 5]], undefined, { also: [{ material: 'kunststof-polypropeen', loops: [arc(23.5, 10, 10, 0, 345, 24)] }] }]]),
    layered('omegaprofiel', 'Omegaprofiel in de lengte', 'Omega section lengthwise', ['Stalen omegaprofiel van opzij, dat een geventileerde spouw achter de gevelplaten maakt; de lengte is vrij.', 'Steel omega section from the side, which makes a ventilated cavity behind the facade boards; its length is free.'], 'IfcMember', [['langs-27', 'Omegaprofiel, in de lengte', 'Omega section, lengthwise', 27, 'staal-aanzicht']]),
    shaped('omegadoorsnede', 'Omegaprofiel', 'Omega section', ['Stalen omegaprofiel in doorsnede, met twee flenzen op de achterliggende laag.', 'Steel omega section, with two flanges on the layer behind it.'], 'IfcMember', [['27', 'Omegaprofiel 27 mm', 'Omega section 27 mm', ZINC, folded([[-55, 0], [-25, 0], [-20, 25.5], [20, 25.5], [25, 0], [55, 0]], 1.5)]]),
    // Inside at x = 0, outside at x = 75; the wall is at y = 0 and the glass stands from y = 47.
    shaped('aluprofiel', 'Aluminium kozijn', 'Aluminium window frame', ['Thermisch onderbroken aluminium kozijn van een vast raam, met glaslat en rubbers; vereenvoudigd. De leverancier geeft het profiel.', 'Thermally broken aluminium frame of a fixed window, with glazing bead and gaskets; simplified. The supplier gives the section.'], 'IfcWindow', [['vast-75x65', 'Aluminium kozijn 75 x 65', 'Aluminium frame 75 x 65', ALU, [box(0, 0, 30, 42), box(2, 2, 28, 40)], undefined, { also: [
      { material: ALU, loops: [[[45, 0], [75, 0], [75, 65], [63, 65], [63, 42], [45, 42]], [[47, 2], [73, 2], [73, 63], [65, 63], [65, 40], [47, 40]]] }, { material: ALU, loops: [box(5, 42, 27, 65), box(7, 44, 25, 63)] },
      { material: 'kunststof-pvc-hard', loops: [box(30, 6, 45, 9)] }, { material: 'kunststof-pvc-hard', loops: [box(30, 33, 45, 36)] }, { material: 'epdm', loops: [box(27, 50, 33, 63)] }, { material: 'epdm', loops: [box(57, 50, 63, 63)] }, { material: 'kunststof-polypropeen', loops: [box(33, 42, 57, 47)] },
    ] }]]),
    shaped('hekwerk', 'Hekwerk', 'Balustrade', ['Stalen hekwerk van opzij, met een leuning, twee regels, een schopplaat en een voetplaat op de vloer.', 'Steel balustrade from the side, with a handrail, two rails, a toe board and a base plate on the floor.'], 'IfcRailing', [['h1000', 'Hekwerk met schopplaat, 1000 mm', 'Balustrade with toe board, 1000 mm', 'staal-aanzicht', box(-6, 12, 6, 958), undefined, { also: [
      { material: ZINC, loops: [box(-60, 0, 60, 12)] }, { material: 'staal-s235', loops: [arc(0, 979, 21, 0, 345, 24)] }, ...[380, 680].map((y) => ({ material: 'staal-s235', loops: [arc(20, y, 13.5, 0, 345, 24)] })), { material: ZINC, loops: [box(6, 14, 11, 164)] },
    ] }]]),
    shaped('kraanconsole', 'Console van een kraanbaan', 'Bracket of a crane runway', ['Gelaste console met kopplaat aan een kolom, van opzij gezien. Zij loopt naar het uiteinde lager uit.', 'Welded bracket with an end plate on a column, seen from the side. It tapers towards its end.'], 'IfcBeam', [['500x350', 'Console, 500 lang en 350 hoog', 'Bracket, 500 long and 350 high', 'staal-aanzicht', [[-500, -185], [0, -335], [0, -15], [-500, -15]], undefined, { also: [
      { material: 'staal-s235', loops: [box(-500, -15, 0, 0)] }, { material: 'staal-s235', loops: [[[-500, -200], [0, -350], [0, -335], [-500, -185]]] },
    ] }]]),
    shaped('dakafvoer-doorsnede', 'Dakafvoer in doorsnede', 'Roof outlet in section', ['Afvoer in een plat dak met een plakplaat, een bladvanger en een standleiding, in doorsnede.', 'Outlet in a flat roof with a flange, a leaf guard and a downpipe, in section.'], 'IfcWasteTerminal', [['125', 'Dakafvoer met bladvanger, 125 mm', 'Roof outlet with leaf guard, 125 mm', ALU, [[-200, -2], [-62.5, -2], [-62.5, -180], [-59.5, -180], [-59.5, 0], [-200, 0]], undefined, { also: [
      { material: ALU, loops: [[[59.5, 0], [59.5, -180], [62.5, -180], [62.5, -2], [200, -2], [200, 0]]] }, ...[-54, -36, -18, 0, 18, 36, 54].map((x) => ({ material: ALU, loops: [box(x - 1.5, 6, x + 1.5, Math.round(6 + Math.sqrt(90 * 90 - x * x)))] })), { material: ALU, loops: [box(-70, 0, -56, 6)] }, { material: ALU, loops: [box(56, 0, 70, 6)] },
    ] }]]),
    layered('standleiding', 'Buiswand in de lengte', 'Pipe wall lengthwise', ['Wand van een leiding, in de lengte doorgesneden; de lengte is vrij.', 'Wall of a pipe, cut lengthwise; its length is free.'], 'IfcPipeSegment', [['pe-5', 'Standleiding, kunststof', 'Downpipe, plastic', 5, 'kunststof-polypropeen']]),
    // The top of the platform is at y = 0; its hinge at x = 0 and the front of the dock at x = 2000.
    shaped('dockleveller-doorsnede', 'Dockleveller van opzij', 'Dock leveller from the side', ['Beweegbaar plateau met een klaplip, een hydraulische cilinder en een onderraam, van opzij gezien en vereenvoudigd.', 'Movable platform with a hinged lip, a hydraulic cylinder and a base frame, seen from the side and simplified.'], 'IfcTransportElement', [['2000x600', 'Dockleveller, 2000 lang', 'Dock leveller, 2000 long', 'staal-aanzicht', [[0, -100], [1960, -140], [1960, -8], [0, -8]], undefined, { also: [
      { material: 'staal-s235', loops: [box(0, -8, 1980, 0)] }, { material: 'staal-s235', loops: [[[1980, 0], [1996, -6], [1996, -400], [1980, -400]]] }, { material: 'staal-aanzicht', loops: [box(0, -590, 1900, -530)] }, { material: 'staal-aanzicht', loops: [box(20, -530, 90, -110)] },
      { material: 'staal-s235', loops: [[[330, -530], [390, -530], [930, -190], [900, -145], [870, -145]]] },
    ] }]]),
    shaped('stootrubber', 'Stootrubber', 'Dock bumper', ['Rubber blok dat een vrachtwagen bij een laadkuil opvangt, van opzij gezien.', 'Rubber block that stops a lorry at a loading dock, seen from the side.'], 'IfcDiscreteAccessory', [['100x450', 'Stootrubber, 100 dik en 450 hoog', 'Dock bumper, 100 thick and 450 high', 'epdm', box(0, 0, 100, 450)]]),
    shaped('vloerranddoken', 'Hoeklijn met doken', 'Angle with anchors', ['Hoeklijn die de rand van een betonvloer beschermt, met een opgelaste strip in het beton.', 'Angle that protects the edge of a concrete floor, with a welded strap in the concrete.'], 'IfcDiscreteAccessory', [['80x80x8', 'Hoeklijn L80 met doken', 'Angle L80 with anchors', ZINC, [[0, 0], [-80, 0], [-80, -8], [-8, -8], [-8, -80], [0, -80]], undefined, { also: [{ material: 'staal-s235', loops: [[[-8, -14], [-8, -22], [-120, -134], [-160, -134], [-160, -128], [-122, -128]]] }] }]]),
  ];
  function rail() { return [{ material: 'staal-s235', loops: [[[-20, 0], [-20, -28], [20, -28], [20, 0], [11, 0], [11, -3], [17, -3], [17, -25], [-17, -25], [-17, -3], [-11, -3], [-11, 0]]] }]; }
};
