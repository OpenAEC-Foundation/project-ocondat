// Parts for apartment buildings of sand-lime brick and concrete: a cast topping that also fills the
// joint between the planks, balconies and galleries, the support of the brickwork and a precast stair.
export const apartmentParts = ({ shaped, mm, choice, LENGTH, region, piece, corners, rect }) => {
  const own = (name, nl, en, number) => mm(name, nl, en, { role: 'instance', default: { number }, minimum: 0 });
  const concrete = (rows) => rows.map(([id, name, english, d, material = 'beton-tpg']) => ({ id, name, english, values: { d, material } }));
  return [
    (() => {
      const types = concrete([180, 200, 220, 240].map((d) => [`d-${d}`, `Druklaag op breedplaten, ${d} mm`, `Topping on floor planks, ${d} mm`, d]));
      return {
        folder: 'vloerdruklaag', names: ['Druklaag op breedplaten', 'Topping on floor planks'], ifc: 'IfcSlab', types,
        text: ['Beton dat in het werk op breedplaten is gestort. Tussen twee breedplaten, bij een steunpunt of langs een balkon, vult het ook de ruimte ernaast. De lengte is vrij.', 'Concrete cast on site on floor planks. Between two planks, at a support or along a balcony, it also fills the space beside them. Its length is free.'],
        parameters: [mm('d', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), choice(types), LENGTH, own('a', 'Begin van de ruimte tussen de breedplaten', 'Start of the space between the planks', 0), own('b', 'Breedte van die ruimte', 'Width of that space', 0), own('h', 'Dikte van de breedplaten ernaast', 'Thickness of the planks beside it', 0)],
        nodes: [region('laag', [corners([[0, 0], ['a', 0], ['a', '0 - h'], ['a + b', '0 - h'], ['a + b', 0], ['L', 0], ['L', 'd'], [0, 'd']])])],
      };
    })(),
    (() => {
      const types = concrete([['prefab-200', 'Balkon- of galerijplaat, prefab beton, 200 mm', 'Balcony or gallery slab, precast concrete, 200 mm', 200, 'beton-prefab']]);
      return {
        folder: 'balkonplaat', names: ['Balkonplaat in doorsnede', 'Balcony slab in section'], ifc: 'IfcSlab', types,
        text: ['Prefab betonplaat van een balkon of galerij. De bovenkant loopt 15 mm per meter af van de gevel; onderin zit een waterhol bij de rand. De lengte is vrij.', 'Precast concrete slab of a balcony or access gallery. Its top falls 15 mm per metre away from the facade; its underside has a drip near the edge. Its length is free.'],
        parameters: [mm('d', 'Dikte bij de gevel', 'Thickness at the facade'), choice(types), LENGTH],
        nodes: [region('plaat', [corners([[0, 0], ['L - 60', 0], ['L - 60', 12], ['L - 45', 12], ['L - 45', 0], ['L', 0], ['L', 'd - 0.015 * L'], [0, 'd']])])],
      };
    })(),
    // The bars that stick out into the concrete are drawn as reinforcement of their own.
    shaped('koudebrugblok', 'Koudebrugonderbreking in doorsnede', 'Structural thermal break in section', ['Isolatie tussen een vloer en een betonnen balkon, met roestvaste trekstaven boven en een drukelement onder. Een algemeen model; de leverancier geeft het type en de staven.', 'Insulation between a floor and a concrete balcony, with stainless steel tension bars above and a compression element below. A general model; the supplier gives the type and the bars.'], 'IfcBuildingElementPart', [
      ['120x200', 'Koudebrugonderbreking 120 x 200', 'Structural thermal break 120 x 200', 'isolatie-eps', [[0, 60], [120, 60], [120, 163], [0, 163]], undefined, { also: [
        { material: 'isolatie-eps', loops: [[[0, 0], [120, 0], [120, 20], [0, 20]]] }, { material: 'isolatie-eps', loops: [[[0, 173], [120, 173], [120, 200], [0, 200]]] },
        { material: 'beton-prefab', loops: [[[0, 20], [120, 20], [120, 60], [0, 60]]] }, { material: 'staal-rvs', loops: [[[0, 163], [120, 163], [120, 173], [0, 173]]] },
      ] }],
    ]),
    (() => {
      // The slab edge is at x = 0 and the back of the angle at x = L; y = 0 is the underside of the angle.
      const types = [{ id: 'rvs-m12', name: 'Console van een geveldrager, M12 in een ankerrail', english: 'Bracket of a brick support, M12 in a cast-in channel', values: { material: 'staal-aanzicht' } }];
      return {
        folder: 'geveldragerconsole', names: ['Console van een geveldrager', 'Bracket of a brick support'], ifc: 'IfcDiscreteAccessory', types,
        text: ['Stalen console die de hoeklijn onder het metselwerk aan de vloerrand hangt, van opzij gezien, met de ingestorte ankerrail en de bout. De lengte volgt uit de spouw. Afstand en maat van de consoles volgen uit een berekening.', 'Steel bracket that hangs the angle below the brickwork on the edge of the floor, seen from the side, with the cast-in channel and the bolt. Its length follows from the cavity. Spacing and size of the brackets follow from a calculation.'],
        parameters: [choice(types), LENGTH],
        nodes: [
          region('arm', [corners([[10, 25], ['L', 5], ['L', 75], [10, 155]])]), piece('voetplaat', [rect(0, 15, 10, 165)], 'staal-rvs'),
          piece('ankerrail', [corners([[-32, 75], [0, 75], [0, 90], [-3, 90], [-3, 78], [-29, 78], [-29, 122], [-3, 122], [-3, 110], [0, 110], [0, 125], [-32, 125]])], 'staal-rvs'),
          piece('railanker', [corners([[-104, 90], [-98, 90], [-98, 97], [-32, 97], [-32, 103], [-98, 103], [-98, 110], [-104, 110]])], 'staal-rvs'), piece('bout', [corners([[-26, 90], [-18, 90], [-18, 94], [34, 94], [34, 106], [-18, 106], [-18, 110], [-26, 110]])], 'staal-rvs'), piece('moer', [rect(10, 88, 21, 112)], 'staal-rvs'),
        ],
      };
    })(),
    (() => {
      // The slab edge is at x = 0; y = 0 is the underside of the arm.
      const types = [{ id: 'staal-114', name: 'Galerijconsole, 114 mm hoog', english: 'Gallery bracket, 114 mm high', values: { material: 'staal-aanzicht' } }];
      const rod = (y) => corners([[-112, y - 14], [-104, y - 14], [-104, y - 8], [50, y - 8], [50, y + 8], [-104, y + 8], [-104, y + 14], [-112, y + 14]]);
      return {
        folder: 'galerijconsole', names: ['Console onder een galerij', 'Bracket below an access gallery'], ifc: 'IfcDiscreteAccessory', types,
        text: ['Stalen console aan de vloerrand waar een losse galerijplaat op ligt, van opzij gezien, met een kunststof plaat ertussen als koudebrugonderbreking. De lengte is vrij; maat en afstand volgen uit een berekening.', 'Steel bracket on the edge of the floor that carries a separate gallery slab, seen from the side, with a plastic plate between as a thermal break. Its length is free; size and spacing follow from a calculation.'],
        parameters: [choice(types), LENGTH],
        nodes: [region('arm', [corners([[35, 0], ['L', 40], ['L', 114], [35, 114]])]), piece('onderbreking', [rect(0, -5, 20, 114)], 'kunststof-pvc-hard'), piece('voetplaat', [rect(20, -5, 35, 114)], 'staal-thermisch-verzinkt'), piece('anker', [rod(88)], 'staal-thermisch-verzinkt')],
      };
    })(),
    (() => {
      const types = concrete([['prefab-200', 'Prefab bordes, 200 mm, met sponning', 'Precast landing, 200 mm, with rebate', 200, 'beton-prefab']]);
      return {
        folder: 'bordes', names: ['Bordes in doorsnede', 'Landing in section'], ifc: 'IfcSlab', types,
        text: ['Prefab betonnen bordes met een sponning van 120 x 110 mm waar de neus van de trap in ligt. De lengte is vrij.', 'Precast concrete landing with a rebate of 120 x 110 mm for the nib of the stair. Its length is free.'],
        parameters: [mm('d', 'Dikte', 'Thickness'), choice(types), LENGTH],
        nodes: [region('plaat', [corners([[0, 0], ['L', 0], ['L', 90], ['L - 120', 90], ['L - 120', 'd'], [0, 'd']])])],
      };
    })(),
    // The top of the stair is at y = 0; its nib of 98 high is 110 long and hangs in the rebate of the landing.
    shaped('trapkop', 'Bovenkant van een betontrap', 'Top of a concrete stair', ['Prefab betontrap in doorsnede met zijn neus en de eerste treden: optrede 180, aantrede 250 en een schil van 150 mm.', 'Precast concrete stair in section with its nib and the first steps: rise 180, going 250 and a waist of 150 mm.'], 'IfcStairFlight', [
      ['180x250', 'Betontrap, optrede 180, aantrede 250', 'Concrete stair, rise 180, going 250', 'beton-prefab', [[0, -98], [122, -98], [122, -359], [1130, -1085], [1130, -720], [880, -720], [880, -540], [630, -540], [630, -360], [380, -360], [380, -180], [130, -180], [130, 0], [0, 0]]],
    ]),
  ];
};
