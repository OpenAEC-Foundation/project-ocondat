// Parts for hospitals and other public buildings: metal stud walls, pressed steel and hardwood inner
// frames, flush and sliding doors, wet room finishes and a reception desk with a fire shutter.
// Sizes are common ones, drawn from scratch; a supplier gives those of the product.
// A frame lies with the end of the wall at x = 0 and the opening to the right; the wall runs from y = 0 to its depth.
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** The depth of a single wall (studs of 100, two boards a side) and of a double one (twice 50, 5 apart). */
export const [SINGLE, DOUBLE] = [150, 155];

export const hospitalParts = ({ layered, shaped, mm, choice, LENGTH, corners, piece, folded, arc }) => {
  const ZINC = 'staal-thermisch-verzinkt';
  const [LACQUER, ALU, RVS, PVC, HARDWOOD] = ['staal-gelakt', 'metaal-aluminium', 'staal-rvs', 'kunststof-pvc-hard', 'hout-meranti'];
  /** A steel stud with its web at x = 0, `h` wide. */
  const stud = (h) => folded([[48, h - 7], [48, h], [0, h], [0, 0], [48, 0], [48, 7]], 1);
  const track = (h) => folded([[0, 40], [0, 0], [h, 0], [h, 40]], 1);
  const swing = (D) => folded([[-15, 0], [-15, -2], [38, -2], [38, 44], [62, 44], [62, D - 54], [38, D - 54], [38, D + 2], [-15, D + 2], [-15, D]], 1.5);
  const plain = (D) => folded([[-15, 0], [-15, -2], [38, -2], [38, D + 2], [-15, D + 2], [-15, D]], 1.5);
  const own = (name, nl, en, number, minimum) => mm(name, nl, en, { role: 'instance', default: { number }, minimum });
  const cove = (h) => [[0, 0], [29, 0], [29, 4], ...arc(29, 29, 25, 270, 180, 7).slice(1), [4, h], [0, h]];
  return [
    shaped('metalstudprofiel', 'Metalstudprofiel', 'Metal stud section', ['Koudgevormd stalen profiel voor een lichte scheidingswand, in doorsnede. De plaat is dikker getekend dan hij is: een C- of U-profiel is ongeveer 0,6 mm dik, een UA-profiel naast een deur 2 mm.', 'Cold-formed steel section for a light partition, in section. The sheet is drawn thicker than it is: a C or U section is about 0.6 mm thick, a UA section beside a door 2 mm.'], 'IfcMember', [
      ['c-100', 'C-stijl 100', 'C stud 100', ZINC, stud(100)], ['c-50', 'C-stijl 50', 'C stud 50', ZINC, stud(50)],
      ['ua-100', 'Verzwaarde UA-stijl 100', 'Heavy UA stud 100', ZINC, folded([[40, 100], [0, 100], [0, 0], [40, 0]], 2)], ['ua-50', 'Verzwaarde UA-stijl 50', 'Heavy UA stud 50', ZINC, folded([[40, 50], [0, 50], [0, 0], [40, 0]], 2)],
      ['u-100', 'U-profiel 100', 'U track 100', ZINC, track(100)], ['u-50', 'U-profiel 50', 'U track 50', ZINC, track(50)],
    ]),
    layered('wandtegel', 'Wandtegel', 'Wall tile', ['Keramische wandtegel met tegellijm op een waterdichte laag, als één laag getekend; de lengte is vrij.', 'Ceramic wall tile with adhesive on a waterproof coat, drawn as one layer; its length is free.'], 'IfcCovering', [['keramiek-10', 'Wandtegel in tegellijm', 'Wall tile in adhesive', 10, 'keramiek-tegel']]),
    layered('vloerafwerking', 'Vloerafwerking', 'Floor finish', ['Dunne afwerklaag op een dekvloer; de lengte is vrij.', 'Thin finish on a screed; its length is free.'], 'IfcCovering', [['linoleum-3', 'Linoleum', 'Linoleum', 3, 'linoleum'], ['gietvloer-4', 'Gietvloer met antislip', 'Poured floor with a non-slip finish', 4, 'epoxymortel']]),
    shaped('wandplint', 'Wandplint', 'Wall skirting', ['Plint tegen een wand, in doorsnede. Een holle plint loopt zonder naad van vloer naar wand en is goed schoon te maken.', 'Skirting against a wall, in section. A coved skirting runs from floor to wall without a joint and is easy to clean.'], 'IfcCovering', [
      ['kunststof-100', 'Kunststof plint, 100 mm', 'Plastic skirting, 100 mm', PVC, [[0, 0], [16, 0], [16, 1], [7, 3], [3, 8], [3, 98], [1.5, 100], [0, 100]]],
      ['gietvloer-hol-150', 'Holle plint van de gietvloer, 150 mm', 'Coved skirting of the poured floor, 150 mm', 'epoxymortel', cove(150)],
    ]),
    shaped('stalenkozijn', 'Stalen binnenkozijn', 'Pressed steel inner frame', ['Gezet stalen kozijn om de kop van een lichte wand, in doorsnede. De opening ligt rechts; een deur valt aan de onderkant in de sponning.', 'Pressed steel frame round the end of a light wall, in section. The opening is on the right; a door closes into the rebate at the bottom.'], 'IfcDoor', [
      ['sponning-150', 'Stalen kozijn met sponning, wand 150', 'Steel frame with rebate, wall 150', LACQUER, swing(SINGLE)], ['vlak-150', 'Stalen kozijn zonder sponning, wand 150', 'Steel frame without rebate, wall 150', LACQUER, plain(SINGLE)], ['vlak-155', 'Stalen kozijn zonder sponning, wand 155', 'Steel frame without rebate, wall 155', LACQUER, plain(DOUBLE)],
      ['schuifkast-25', 'Stalen rand van een schuifdeurkast', 'Steel edge of a sliding door pocket', LACQUER, folded([[-15, 0], [-15, -2], [38, -2], [38, 29], [-15, 29]], 1.5)], ['raillat-110', 'Afneembare stalen lat voor een rail', 'Removable steel strip in front of a track', LACQUER, folded([[-1.5, 15], [-1.5, -110], [40, -110], [40, -100]].map(([x, y]) => [x - 0.5, y]), 1.5)],
      // The middle of a post lies at x = 0, with a door on the left and glass on the right.
      ['tussenstijl-150', 'Stalen tussenstijl', 'Steel mullion', LACQUER, [[[-25, -2], [25, -2], [25, 44], [49, 44], [49, 96], [25, 96], [25, 152], [-25, 152], [-25, 96], [-49, 96], [-49, 44], [-25, 44]], [[-23.5, -0.5], [-23.5, 45.5], [-47.5, 45.5], [-47.5, 94.5], [-23.5, 94.5], [-23.5, 150.5], [23.5, 150.5], [23.5, 94.5], [47.5, 94.5], [47.5, 45.5], [23.5, 45.5], [23.5, -0.5]]]],
    ]),
    shaped('binnenkozijnhout', 'Houten binnenkozijn', 'Timber inner frame', ['Hardhouten kozijnstijl of -dorpel van 150 mm diep, in doorsnede. De opening ligt rechts.', 'Hardwood frame member 150 mm deep, in section. The opening is on the right.'], 'IfcDoor', [
      ['deur-54x150', 'Kozijnhout 54 x 150 met deursponning', 'Frame member 54 x 150 with door rebate', HARDWOOD, [[0, 0], [37, 0], [37, 44], [54, 44], [54, 150], [0, 150]]],
      ['glas-54x150', 'Kozijnhout 54 x 150 met glassponning', 'Frame member 54 x 150 with glazing rebate', HARDWOOD, [[0, 0], [37, 0], [37, 78], [54, 78], [54, 150], [0, 150]]],
      ['tussenstijl-90x150', 'Tussenstijl 90 x 150, deur links en glas rechts', 'Mullion 90 x 150, door on the left and glass on the right', HARDWOOD, [[17, 0], [73, 0], [73, 78], [90, 78], [90, 150], [0, 150], [0, 44], [17, 44]]],
      ['vlak-54x150', 'Kozijnhout 54 x 150', 'Frame member 54 x 150', HARDWOOD, box(0, 0, 54, 150)],
      ['glaslat-17x50', 'Glaslat 17 x 50', 'Glazing bead 17 x 50', HARDWOOD, [[0, 0], [14, 0], [17, 3], [17, 50], [0, 50]]],
      ['afdeklat-12x40', 'Afdeklat 12 x 40', 'Cover strip 12 x 40', HARDWOOD, [[0, 0], [40, 0], [40, 10], [38, 12], [2, 12], [0, 10]]],
      ['vulhout-44x96', 'Vulhout in de UA-stijl, 44 x 96', 'Timber infill of the UA stud, 44 x 96', 'hout-vuren-c18', box(0, 0, 44, 96)],
    ]),
    shaped('stalenglaslat', 'Stalen glaslat', 'Steel glazing bead', ['Koker van gelakt staal die de ruit in een stalen kozijn houdt.', 'Tube of lacquered steel that holds the pane in a steel frame.'], 'IfcDoor', [['20x22', 'Stalen glaslat 20 x 22', 'Steel glazing bead 20 x 22', LACQUER, [box(0, 0, 20, 22), [...box(1.5, 1.5, 18.5, 20.5)].reverse()]]]),
    (() => {
      const types = [{ id: 'vol-40', name: 'Vlakke binnendeur, volle vulling, 40 mm', english: 'Flush inner door, solid core, 40 mm', values: { d: 40, material: 'hout-plaatmateriaal-hdf' } }];
      return {
        folder: 'binnendeurblad', names: ['Vlakke binnendeur in doorsnede', 'Flush inner door in section'], ifc: 'IfcDoor', types,
        text: ['Deurblad met twee dekplaten, een houten rand en een volle vulling. Aan elk eind kan de rand zichtbaar zijn; de lengte is vrij.', 'Door leaf with two facings, a timber edge and a solid core. The edge can show at either end; its length is free.'],
        parameters: [mm('d', 'Dikte', 'Thickness', { ifc: 'LayerThickness' }), choice(types), LENGTH, own('s', 'Houten rand aan het begin', 'Timber edge at the start', 50, 1), own('k', 'Houten rand aan het eind', 'Timber edge at the end', 1, 1)],
        nodes: [
          piece('dekplaat-1', [corners([[0, 0], ['L', 0], ['L', 3], [0, 3]])], 'hout-plaatmateriaal-hdf'), piece('dekplaat-2', [corners([[0, 37], ['L', 37], ['L', 'd'], [0, 'd']])], 'hout-plaatmateriaal-hdf'),
          piece('rand-1', [corners([[0, 3], ['s', 3], ['s', 37], [0, 37]])], 'hout-loof'), piece('rand-2', [corners([['L - k', 3], ['L', 3], ['L', 37], ['L - k', 37]])], 'hout-loof'),
          piece('vulling', [corners([['s', 3], ['L - k', 3], ['L - k', 37], ['s', 37]])], 'hout-plaatmateriaal-spaanplaat'),
        ],
      };
    })(),
    shaped('opschuimstrip', 'Opschuimende strip', 'Intumescent strip', ['Strip die bij brand opzwelt en de naad tussen deur en kozijn dichtdrukt.', 'Strip that swells in a fire and closes the gap between door and frame.'], 'IfcCovering', [['3x20', 'Opschuimende strip 3 x 20', 'Intumescent strip 3 x 20', 'elastomeer', box(0, 0, 3, 20)]]),
    layered('binnenglas', 'Glas in een binnenpui', 'Glass in an inner screen', ['Letselveilig glas voor een binnenpui; de lengte is vrij.', 'Safety glass for an inner screen; its length is free.'], 'IfcPlate', [['gelaagd-10', 'Gelaagd letselveilig glas', 'Laminated safety glass', 10, 'glas-helder'], ['brandwerend-16', 'Brandwerend en letselveilig glas', 'Fire-resisting safety glass', 16, 'glas-helder']]),
    // The top of the leaf is at y = 0 and its middle at x = 0.
    shaped('schuifdeurrail', 'Rail van een schuifdeur', 'Track of a sliding door', ['Aluminium looprail met loopwagen en ophangbout boven een schuifdeur, in doorsnede en vereenvoudigd.', 'Aluminium track with a carriage and a hanger bolt above a sliding door, in section and simplified.'], 'IfcDiscreteAccessory', [
      ['enkel-40', 'Looprail met loopwagen', 'Track with carriage', ALU, folded([[6, 22], [20, 22], [20, 58], [-20, 58], [-20, 22], [-6, 22]], 2.5), undefined, { also: [{ material: PVC, loops: [box(-16, 28, -6, 50)] }, { material: PVC, loops: [box(6, 28, 16, 50)] }, { material: ZINC, loops: [[[-3, -24], [3, -24], [3, 6], [9, 6], [9, 12], [3, 12], [3, 36], [6, 36], [6, 42], [-6, 42], [-6, 36], [-3, 36], [-3, 12], [-9, 12], [-9, 6], [-3, 6]]] }] }],
    ]),
    shaped('schuifdeurkap', 'Afdekkap van een schuifdeur', 'Cover of a sliding door', ['Aluminium kap over de looprail. Hij is afneembaar voor onderhoud.', 'Aluminium cover over the track. It comes off for maintenance.'], 'IfcCovering', [['72x92', 'Afdekkap 72 x 92', 'Cover 72 x 92', ALU, folded([[70, -20], [70, 70], [0, 70], [0, 40]], 2)]]),
    // Stands on the floor at y = 0, below the middle of the leaf.
    shaped('vloergeleider', 'Vloergeleider van een schuifdeur', 'Floor guide of a sliding door', ['Geleider die in een groef onder de schuifdeur loopt en het blad in zijn baan houdt.', 'Guide that runs in a groove below a sliding door and keeps the leaf on its line.'], 'IfcDiscreteAccessory', [['t-24', 'Vloergeleider', 'Floor guide', RVS, [[-18, 0], [18, 0], [18, 3], [3, 3], [3, 24], [-3, 24], [-3, 3], [-18, 3]]]]),
    shaped('binnendorpel', 'Binnendorpel', 'Inner threshold', ['Lage dorpel van kunststeen tussen een droge en een natte ruimte, in doorsnede. Het water blijft aan de lage kant.', 'Low cast stone threshold between a dry and a wet room, in section. The water stays on the low side.'], 'IfcSlab', [['kunststeen-150', 'Kunststeen dorpel, 150 breed', 'Cast stone threshold, 150 wide', 'kunststeen-composiet', [[0, 0], [150, 0], [150, 53], [148, 55], [4, 63], [0, 61]]]]),
    // The outer corner of the wall is at the origin; the wall lies to the right and above.
    shaped('hoekbeschermer', 'Hoekbeschermer', 'Corner guard', ['Hoekprofiel van roestvast staal dat een wandhoek beschermt tegen bedden en karren.', 'Stainless steel angle that protects the corner of a wall against beds and trolleys.'], 'IfcCovering', [['rvs-60', 'Hoekbeschermer RVS 60 x 60', 'Stainless steel corner guard 60 x 60', RVS, [[60, -1.5], [60, 0], [0, 0], [0, 60], [-1.5, 60], [-1.5, 0], [0, -1.5]]]]),
    // Two leaves meet at x = 0; the door is 40 thick from y = 0.
    shaped('deurnaald', 'Deurnaald', 'Meeting stile', ['Profiel met aanslag op de naad tussen twee deurbladen, met een opschuimende strip.', 'Rebated section on the joint between two leaves, with an intumescent strip.'], 'IfcDoor', [['alu-40', 'Deurnaald met aanslag', 'Rebated meeting stile', ALU, [[-4, 0], [-2, 0], [-2, 40], [22, 40], [22, 43], [-4, 43]], undefined, { also: [{ material: ALU, loops: [[[4, 40], [2, 40], [2, 0], [-22, 0], [-22, -3], [4, -3]]] }, { material: 'elastomeer', loops: [box(-2, 10, 2, 30)] }] }]]),
    // Fixed to the face of a wall at y = 0; the open door lies beyond it.
    shaped('kleefmagneet-doorsnede', 'Kleefmagneet', 'Door holding magnet', ['Magneet aan de wand met een ankerplaat op de deur. Hij laat los bij brandmelding, waarna de deurdranger de deur sluit.', 'Magnet on the wall with an armature plate on the door. It lets go when the fire alarm sounds, after which the closer shuts the door.'], 'IfcDiscreteAccessory', [['wand-60', 'Kleefmagneet met ankerplaat', 'Holding magnet with armature plate', RVS, box(-30, 0, 30, 40), undefined, { also: [{ material: ZINC, loops: [box(-27, 40, 27, 48)] }] }]]),
    // The top left corner of the casing is at the origin.
    shaped('rolschermkast', 'Kast van een brandwerend rolscherm', 'Casing of a fire shutter', ['Stalen kast met de opgerolde doekrol van een brandwerend rolscherm, in doorsnede. Het scherm zakt bij brandmelding vanzelf.', 'Steel casing with the rolled-up fabric of a fire shutter, in section. The shutter comes down by itself when the fire alarm sounds.'], 'IfcDoor', [['180x180', 'Kast 180 x 180 met doekrol', 'Casing 180 x 180 with roll', LACQUER, folded([[30, -180], [180, -180], [180, 0], [0, 0], [0, -180], [12, -180]], 2), undefined, { also: [{ material: ZINC, loops: [arc(95, -90, 38, 0, 345, 24), arc(95, -90, 34, 345, 0, 24)] }, { material: 'glasvezel', loops: [arc(95, -90, 68, 0, 345, 24), arc(95, -90, 40, 345, 0, 24)] }] }]]),
    layered('rolschermdoek', 'Doek van een brandwerend rolscherm', 'Fabric of a fire shutter', ['Glasweefsel met een brandwerende laag; dikker getekend dan het is. De lengte is vrij.', 'Glass fabric with a fire-resisting coat; drawn thicker than it is. Its length is free.'], 'IfcDoor', [['glasweefsel-2', 'Brandwerend doek', 'Fire-resisting fabric', 2, 'glasvezel']]),
    shaped('rolschermprofiel', 'Profiel van een brandwerend rolscherm', 'Section of a fire shutter', ['Zijgeleider en onderlat van een brandwerend rolscherm, in doorsnede.', 'Side guide and bottom bar of a fire shutter, in section.'], 'IfcDoor', [
      ['geleider-60x40', 'Zijgeleider 60 x 40', 'Side guide 60 x 40', LACQUER, folded([[60, 16], [60, 0], [0, 0], [0, 40], [60, 40], [60, 24]], 2)], ['onderlat-30x45', 'Onderlat 30 x 45', 'Bottom bar 30 x 45', LACQUER, [[-15, 6], [-12, 0], [12, 0], [15, 6], [15, 45], [-15, 45]]],
    ]),
    // The top of the desk is at y = 0 and its middle at x = 0.
    shaped('balieblad', 'Balieblad', 'Desk top', ['Blad van mdf met een toplaag en ronde randen, in doorsnede.', 'Top of MDF with a laminate and rounded edges, in section.'], 'IfcFurniture', [['mdf-500x40', 'Balieblad 500 x 40', 'Desk top 500 x 40', 'hout-plaatmateriaal-mdf', [[-230, -38], [230, -38], ...arc(231, -20, 18, 270, 450, 9), [-231, -2], ...arc(-231, -20, 18, 90, 270, 9)].filter(([x, y], i, l) => { const [u, v] = l[(i + 1) % l.length]; return Math.hypot(x - u, y - v) > 0.05; }), undefined, { also: [{ material: 'kunststof-hpl', loops: [box(-231, -2, 231, 0)] }, { material: 'kunststof-hpl', loops: [box(-230, -40, 230, -38)] }] }]]),
    // Fixed to the back of the panel; the light shines up along the wall.
    shaped('ledprofiel', 'Ledprofiel', 'LED channel', ['Aluminium profiel met een ledstrip en een opalen afdekking, in doorsnede.', 'Aluminium channel with an LED strip and an opal cover, in section.'], 'IfcLightFixture', [['30x20', 'Ledprofiel 30 x 20', 'LED channel 30 x 20', ALU, folded([[30, 18], [30, 0], [0, 0], [0, 18]], 2), undefined, { also: [{ material: 'kunststof-polycarbonaat', loops: [box(2, 16, 28, 19)] }, { material: 'elastomeer', loops: [box(9, 2, 21, 4)] }] }]]),
    // The middle of the mullion is at x = 0, its inner face at y = 0; outside lies below.
    shaped('vliesgevelstijl', 'Stijl van een vliesgevel', 'Mullion of a curtain wall', ['Aluminium stijl met een klemlijst en afdeklijst, in horizontale doorsnede en vereenvoudigd. De leverancier geeft het profiel.', 'Aluminium mullion with a pressure plate and a cap, in horizontal section and simplified. The supplier gives the section.'], 'IfcCurtainWall', [['60x150', 'Vliesgevelstijl 60 x 150', 'Curtain wall mullion 60 x 150', ALU, [[[-30, -110], [30, -110], [30, 0], [-30, 0]], [[-27, -107], [-27, -3], [27, -3], [27, -107]]], undefined, { also: [
      { material: PVC, loops: [box(-6, -138, 6, -110)] }, { material: ALU, loops: [box(-28, -147, 28, -144)] }, { material: ALU, loops: [[[-30, -160], [30, -160], [30, -147], [28, -147], [28, -158], [-28, -158], [-28, -147], [-30, -147]]] },
      ...[[-28, -20], [20, 28]].flatMap(([a, b]) => [{ material: 'epdm', loops: [box(a, -114, b, -110)] }, { material: 'epdm', loops: [box(a, -144, b, -138)] }]),
    ] }]]),
  ];
};
