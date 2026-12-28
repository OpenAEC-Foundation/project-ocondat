// The later details for a hall: doors, windows, dock, intermediate floor, concrete elements, fire wall,
// crane runway and roof outlet. Coordinates as in details-halls.mjs: in a section x = 0 is the outer face
// of the column and the outside lies to the right; in a plan the outside lies below.
export const MORE_PLACES = [
  ['deur-onder', 'Overheaddeur, onderkant', 'Overhead door, foot'], ['deur-zij', 'Overheaddeur, zijkant', 'Overhead door, jamb'], ['laadkuil', 'Laadkuil met dockleveller', 'Loading dock with leveller'],
  ['loopdeur', 'Loopdeur, onderkant', 'Personnel door, foot'], ['raam-onder', 'Raam in de gevel, onderkant', 'Window in the facade, sill'], ['raam-boven', 'Raam in de gevel, bovenkant', 'Window in the facade, head'],
  ['tussenvloer', 'Tussenvloer tegen de gevel', 'Intermediate floor at the facade'], ['vloerrand', 'Vloerrand met hekwerk', 'Floor edge with balustrade'], ['hoge-plint', 'Hoge betonplint onder het paneel', 'High concrete plinth below the panel'],
  ['elementnaad', 'Naad tussen elementen', 'Joint between elements'], ['brandwand', 'Brandwand onder het dak', 'Fire wall below the roof'], ['kraanbaan', 'Kraanbaan aan de kolom', 'Crane runway on the column'], ['dakafvoer', 'Afvoer in het platte dak', 'Outlet in the flat roof'],
];

export function moreHalls(o) {
  const { flat, up, beyond, line, level, OVER, UNDER, PEIL, mm, rail, panel, fixing, trays, element, wall, cast, sand, paving, floor, mesh, bolts, levelRoof, roofScrew, eavesAt: EAVES, tan: TAN, X_IN, X_OUT, DOOR, FACADE, tray, boards, concrete, isFlat, FACADE_NOTES, FROST, SLAB, FIRE, FLAT_ROOF, FALLS, AIR_FLAT, LAMBDA, ROOF, ELEMENT, ELEMENT_AIR, ELEMENT_LAMBDA, PANEL, AIR } = o;
  const LEAF = ['Een deur van 40 mm haalt een U-waarde rond 1,0 tot 1,5 W/m\u00b2K, afhankelijk van maat en product.', 'A door of 40 mm reaches a U value of about 1.0 to 1.5 W/m\u00b2K, depending on size and product.'];
  const FRAME = ['Het aluminium kozijn is vereenvoudigd getekend. De leverancier geeft het profiel, de U-waarde en de verankering.', 'The aluminium frame is drawn simplified. The supplier gives the section, the U value and the fixings.'];
  const HOLLOW = ['De kanaalplaat van 320 mm en de druklaag zijn een voorbeeld voor een zwaarbelaste tussenvloer. De plaat volgt uit de overspanning en de last.', 'The hollow-core slab of 320 mm and its topping are an example for a heavily loaded intermediate floor. The slab follows from the span and the load.'];
  /** The plane of a window: its frame stands 45 mm behind the outer face. */
  const W = X_OUT - 120;
  const glazed = (y, L, more = {}) => up('glass', 'isolatieglas/hr-plus-plus-24', W + 33, y, L, { values: { L, ...more } });
  /** Beam, planks and topping of the intermediate floor up to an edge at x; its top lies at 3000. */
  const storey = (from, x) => [
    flat('structure', 'staalprofiel/hea300', x - 292, 2280), flat('membrane', 'strook/mortel-10', x - 292, 2570, 222), flat('structure', 'betonlaag/kanaalplaat-320', from, 2580, x - 60 - from), flat('core', 'kanaal/kop-320', x - 60, 2580),
    cast(x - 60, x - 2, 2580, 2900), flat('structure', 'betonlaag/druklaag-100', from, 2900, x - 2 - from), flat('cladding', 'zetwerk/randkist-420', x - 2, 2580),
    flat('rebar', 'wapeningsstaaf/b500-8', from + 30, 2940, x - 62 - from, { mark: ['# \u00d88-150 in de druklaag', '# \u00d88-150 in the topping'] }),
  ];

  return {
    'deur-onder': () => {
      const [L, R] = [-1000, 900];
      return {
        breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-600, -1070, 560, 520],
        text: ['De betonvloer loopt door tot onder het deurblad. Een strook isolatie onder de deur scheidt de vloer van de betonrand buiten.', 'The concrete floor runs on to below the door leaf. A strip of insulation below the door separates the floor from the concrete kerb outside.'],
        parts: [
          sand(L, R, -1200, -980), sand(L, -40, -980, -380), sand(410, R, -980, -70), sand(310, 410, -380, -70), sand(L, 15, -380, -350), paving(310, R), flat('structure', 'funderingsbalk/450x600', -40, -980),
          ...floor(L, -20), ...mesh(L, -20), up('insulation', 'isolatielaag/pir-35', -20, -350, 335), flat('membrane', 'strook/afdichtband-10', -20, -14, 35), flat('membrane', 'strook/mortel-30', 15, -380, 295), cast(15, 310, -350, -15, { mark: ['betonrand, prefab of gestort', 'concrete kerb, precast or cast'] }),
          flat('connector', 'vloerranddoken/80x80x8', -20, 0), flat('connector', 'vloerranddoken/80x80x8', 310, -15), up('finish', 'sandwichpaneel/deur-40', -62, 25, 600), flat('membrane', 'deurloopwerk/onderrubber', -62, 0),
        ],
        levels: [PEIL('betonlaag-1'), OVER('aangieting-1', 'betonrand', 'kerb'), OVER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
        sizes: [{ along: 'x', at: -1060, stops: [-40, 410], group: 'structure' }], buildUps: [line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [-350, 20], [-350, -350])],
        notes: [['De hoeklijnen beschermen de randen tegen heftrucks. De doken zitten hart op hart ongeveer 300 mm.', 'The angles protect the edges against fork-lift trucks. Their anchors are at about 300 mm centres.'], ['De betonrand ligt 15 mm lager dan de vloer en loopt af naar buiten, zodat er geen water onder de deur door komt. Leg een goot voor de deur als het terrein naar de hal toe afloopt.', 'The kerb lies 15 mm lower than the floor and slopes outwards, so that no water passes below the door. Lay a drain in front of the door where the ground falls towards the hall.'], ['Onder zwaar verkeer moet de vloerrand dragen: laat de constructeur bepalen of hij op de funderingsbalk of op het zand steunt.', 'Below heavy traffic the edge of the floor has to bear: have the engineer decide whether it rests on the foundation beam or on the sand.'], FROST, SLAB, LEAF],
      };
    },
    'deur-zij': () => {
      const facade = concrete ? [flat('structure', 'betonsandwich/s-70-120-100', -900, -330, 900, { values: { L: 900, k: 100 } })]
        : [flat('structure', 'staalprofiel/koker-120x5', -120, -120), ...(tray ? [flat('cladding', 'binnendoosplaat/langs-1', -900, -1, 780), flat('insulation', 'isolatielaag/steenwol-130', -900, -131, 780), flat('insulation', 'isolatielaag/steenwol-10', -120, -131, 120), flat('insulation', 'isolatielaag/steenwol-60', -900, -191, 900), flat('cladding', 'gevelplaatgolf/dwars-35', 0, -226, null, { mirror: true })] : [flat('cladding', 'sandwichpaneel/gevel-130', -900, -250, 900), flat('cladding', 'schroef/gevelschroef-6x160', -60, -251, null, { rotation: 90 })]),
          up('insulation', 'isolatielaag/pir-20', 0, -X_OUT, X_OUT), flat('cladding', tray ? 'zetwerk/deurkader-binnendoos' : 'zetwerk/deurkader-hal', 22, 0, null, { rotation: 90, mirror: true })];
      const y = -DOOR;
      return {
        plane: 'horizontal', breaks: ['left', 'right'], subject: 'opening', frame: [-640, -X_OUT - 80, 560, 240],
        text: concrete ? ['Horizontale doorsnede. Het beton is rond de opening dicht; de looprail zit met een hoeklijn op het binnenblad.', 'Horizontal section. The concrete is solid round the opening; the track is fixed to the inner leaf with an angle.'] : ['Horizontale doorsnede. Een koker naast de opening draagt de gevel en de looprail. Het deurblad loopt achter de koker langs en sluit op een rubber.', 'Horizontal section. A hollow section beside the opening carries the facade and the track. The leaf runs behind it and closes on a rubber seal.'],
        parts: [
          ...facade, flat('finish', 'sandwichpaneel/deur-40', -80, y + 22, 1000), flat('membrane', 'strook/deurrubber-20', -65, y + 1, 45), flat('connector', 'deurloopwerk/looprail-dwars', -118, y + 72),
          ...(concrete ? [flat('connector', 'hoeklijn/80x80x8', -118, y, null, { mirror: true }), flat('connector', 'schroef/betonschroef-10x100', -165, y + 16, null, { rotation: 270 })] : [up('connector', 'staalligger/schot-8', -128, -70, 210, { mark: ['strip 8 mm aan de koker', 'plate 8 mm on the hollow section'] })]),
        ],
        buildUps: [line('gevel', FACADE, [-430, X_IN ? -X_IN + 10 : 0], [-430, -X_OUT - (tray ? 0 : 1)])],
        notes: [concrete ? ['Rond de opening is het beton over 100 mm dicht, met 20 mm isolatie achter het buitenblad. Zet aanrijdbeugels voor de hoeken als er vrachtwagens komen.', 'Round the opening the concrete is solid over 100 mm, with 20 mm of insulation behind the outer leaf. Put guard rails in front of the corners where lorries come.'] : ['De koker loopt van de vloer tot de ligger boven de deur. Zet aanrijdbeugels voor de hoeken als er heftrucks of vrachtwagens komen.', 'The hollow section runs from the floor to the beam above the door. Put guard rails in front of the corners where fork-lift trucks or lorries come.'], ['De looprail en de rol zijn vereenvoudigd. Neem de vrije ruimte naast de opening over van de leverancier van de deur.', 'The track and roller are simplified. Take the free room beside the opening from the supplier of the door.'], LEAF, ...FACADE_NOTES],
      };
    },
    laadkuil: () => {
      const [L, R] = [-3200, 1500];
      return {
        scale: 20, breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-2700, -2060, 1100, 640],
        text: ['Doorsnede over een laadplek. Het terrein ligt 1,2 meter lager dan de vloer; een dockleveller overbrugt het hoogteverschil met de laadvloer van de vrachtwagen.', 'Section through a loading dock. The yard lies 1.2 metres below the floor; a dock leveller bridges the difference in height with the floor of the lorry.'],
        parts: [
          sand(L, R, -2200, -1950), sand(L, -1900, -1950, -350), sand(-1900, -290, -1950, -1650), sand(-1900, 60, -1650, -800), sand(660, R, -1950, -1400), sand(310, 660, -1650, -1400),
          ...floor(L, -1920), up('insulation', 'isolatielaag/eps-20', -1920, -350, 350), cast(-1900, -1700, -600, 0, { mark: ['kuil van gewapend beton', 'pit of reinforced concrete'] }), cast(-1900, 310, -800, -600, { mark: ['kuil van gewapend beton', 'pit of reinforced concrete'] }), cast(60, 310, -1650, -800, { mark: ['keerwand', 'retaining wall'] }), cast(-290, 660, -1950, -1650, { mark: ['voet van de keerwand', 'footing of the retaining wall'] }),
          flat('structure', 'betonlaag/vloer-200', 310, -1400, R - 310), flat('connector', 'vloerranddoken/80x80x8', -1700, 0), flat('connector', 'dockleveller-doorsnede/2000x600', -1690, 0), flat('finish', 'stootrubber/100x450', 310, -520), up('finish', 'sandwichpaneel/deur-40', -62, 25, 900), flat('membrane', 'deurloopwerk/onderrubber', -62, 0),
        ],
        levels: [PEIL('betonlaag-1'), UNDER('aangieting-2', 'kuil', 'pit'), OVER('betonlaag-2', 'laadterrein', 'yard'), UNDER('aangieting-4', 'fundering', 'foundation')],
        sizes: [{ along: 'x', at: -2020, stops: [-1900, -1700, 60, 310], group: 'structure' }],
        buildUps: [], notes: [['De maten van de kuil, de sponningen en de leidingen geeft de leverancier van de dockleveller. Stort de kuil pas als die tekening er is.', 'The supplier of the dock leveller gives the sizes of the pit, its rebates and its conduits. Cast the pit only when that drawing is there.'], ['Het hoogteverschil van 1,2 meter past bij gewone vrachtwagens; bestelwagens vragen een lagere plek. De stootrubbers zitten naast de klaplip en vangen de wagen op.', 'The difference of 1.2 metres suits common lorries; vans call for a lower place. The bumpers sit beside the lip and stop the vehicle.'], ['De keerwand en de voet volgen uit de gronddruk en de wiellasten. Voer het hemelwater van het laadterrein af met een goot voor de wand.', 'The retaining wall and its footing follow from the soil pressure and the wheel loads. Drain the rainwater of the yard with a channel in front of the wall.'], ['Een plateau van staal lekt warmte. Bij een verwarmde hal kan de deur v\u00f3\u00f3r het plateau sluiten, tot op de bodem van de kuil.', 'A steel platform leaks heat. In a heated hall the door can close in front of the platform, down to the bottom of the pit.']],
      };
    },
    loopdeur: () => {
      const [L, R] = [-1000, 900];
      return {
        breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-600, -1070, 560, 520],
        text: ['De plint is bij de deur lager. De dorpel ligt vlak met de vloer en het terrein, zodat iedereen er zonder drempel door kan.', 'The plinth is lower at the door. The threshold lies level with the floor and the ground, so that everyone can pass without a step.'],
        parts: [
          sand(L, R, -1200, -980), sand(L, -40, -980, -380), sand(410, R, -980, -70), sand(310, 410, -380, -70), sand(L, 40, -380, -350), paving(310, R), flat('structure', 'funderingsbalk/450x600', -40, -980),
          ...floor(L, 20), ...mesh(L, 20), up('insulation', 'isolatielaag/eps-20', 20, -350, 330), flat('membrane', 'strook/mortel-30', 40, -380, 270), up('cladding', 'betonplint/plint-270', 40, -350, 330),
          flat('insulation', 'isolatielaag/pir-20', 20, -20, 100), flat('membrane', 'strook/mortel-10', 125, -20, 85), flat('frame', 'drempel/loopdeur-75x20', 130, -10), flat('finish', 'strook/traanplaat-5', -40, 0, 168), up('finish', 'sandwichpaneel/loopdeur-60', 137, 14, 600),
          flat('connector', 'schroef/betonschroef-8x70', 0, 4, null, { rotation: 270 }),
        ],
        levels: [PEIL('betonlaag-1'), OVER('betonplint-1', 'plint', 'plinth'), OVER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
        sizes: [{ along: 'x', at: -1060, stops: [-40, 410], group: 'structure' }], buildUps: [line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [-350, 20], [-350, -350])],
        notes: [['Het hoogteverschil bij de deur is ten hoogste 20 mm. Leg de bestrating met afschot van de gevel af en zet een rooster voor de deur als er veel regen op valt.', 'The step at the door is at most 20 mm. Lay the paving to fall away from the facade and put a grating in front of the door where much rain falls on it.'], ['Een vluchtdeur draait naar buiten open en is van binnen zonder sleutel te openen. Aantal, breedte en plaats volgen uit het brandveiligheidsplan.', 'An escape door opens outwards and can be opened from inside without a key. Number, width and place follow from the fire safety plan.'], ['Het deurkozijn zit tussen twee kokers in de gevel; die zijn hier niet te zien.', 'The door frame stands between two hollow sections in the facade; they do not show here.'], FROST, SLAB],
      };
    },
    'raam-onder': () => {
      const Z = 1000;
      return {
        breaks: ['left', 'right', 'top', 'bottom'].filter((b) => b === 'top' || b === 'bottom'), subject: 'opening', frame: [-320, 560, 560, 1380],
        text: concrete ? ['Het raam staat op het dichte beton rond de opening, achter het buitenblad en voor de isolatiestrook.', 'The window stands on the solid concrete round the opening, in line with the strip of insulation.'] : ['Een koker onder de opening draagt het raam. Multiplex op de koker steunt het kozijn, dat in het vlak van de gevelisolatie staat.', 'A hollow section below the opening carries the window. Plywood on it supports the frame, which stands in the plane of the facade insulation.'],
        parts: [
          ...(concrete ? [element(100, 900, { k: 100 })] : [
            flat('structure', 'staalprofiel/koker-120x5', 0, Z - 138), flat('board', 'plaat/multiplex-18', 0, Z - 18, X_OUT), ...(tray ? [...trays(0, Z - 1338, 2, 100, Z - 18), up('insulation', 'isolatielaag/steenwol-10', 121, Z - 138, 120)] : [panel(100, Z - 118), fixing(Z - 78)]),
            flat('cladding', 'zetprofiel/afdekhoek', -2, Z, W + 2),
          ]),
          flat('membrane', 'strook/afdichtband-10', W, Z, 75), flat('frame', 'aluprofiel/vast-75x65', W, Z + 10), glazed(Z + 57, 500), flat('cladding', 'zetwerk/waterslag-80x71', W + 75, Z - 33),
        ],
        levels: [concrete ? { ...level('top', 'betonsandwich-1', 'ruwe opening', 'structural opening', { datum: true }) } : { ...level('top', 'plaat-1', 'ruwe opening', 'structural opening', { datum: true }) }], datumAt: Z,
        buildUps: [wall(660)], notes: [['De waterslag heeft afschot en steekt 35 mm voor de gevel uit, met een druiprand. Zet aan de zijkanten kopschotjes.', 'The sill flashing slopes and stands 35 mm in front of the facade, with a drip. Fit end caps at its sides.'], ['Voorgecomprimeerd band rondom maakt de aansluiting regen- en luchtdicht. Dicht de naad binnen af met kit of folie.', 'Precompressed tape all round makes the joint tight to rain and air. Seal the joint on the inside with sealant or foil.'], FRAME, ...FACADE_NOTES],
      };
    },
    'raam-boven': () => {
      const Z = 2200;
      const under = Z - (concrete ? 10 : 12);
      return {
        breaks: ['top', 'bottom'], subject: 'opening', frame: [-320, 1820, 560, 2640],
        text: concrete ? ['Het raam sluit boven aan op het dichte beton rond de opening. Een druipgroef of druiplijst houdt het water van het kozijn af.', 'At its head the window meets the solid concrete round the opening. A drip groove or drip edge keeps the water off the frame.'] : ['Een koker boven de opening draagt de gevel. Zetwerk om het multiplex maakt de neg af en laat het water voor het kozijn afdruipen.', 'A hollow section above the opening carries the facade. Flashing round the plywood finishes the reveal and lets the water drip off in front of the frame.'],
        parts: [
          ...(concrete ? [element(Z, 900, { v: 100 })] : [
            flat('structure', 'staalprofiel/koker-120x5', 0, Z + 18), flat('board', 'plaat/multiplex-18', 0, Z, X_OUT), ...(tray ? [...trays(0, Z + 138, 2, Z + 18, 3100), up('insulation', 'isolatielaag/steenwol-10', 121, Z + 18, 120)] : [panel(Z + 18, 900), fixing(Z + 78)]),
            flat('cladding', tray ? 'zetwerk/deurkader-binnendoos' : 'zetwerk/deurkader-hal', 0, Z - 2),
          ]),
          flat('membrane', 'strook/afdichtband-10', W, under, 75), flat('frame', 'aluprofiel/vast-75x65', W, under, null, { rotation: 180, mirror: true }), glazed(1600, under - 47 - 1600, { rand: 1 }),
        ],
        levels: [concrete ? { ...level('bottom', 'betonsandwich-1', 'ruwe opening', 'structural opening', { datum: true }) } : { ...level('bottom', 'plaat-1', 'ruwe opening', 'structural opening', { datum: true }) }], datumAt: Z,
        buildUps: [wall(2560)], notes: [concrete ? ['Laat in het buitenblad een druipgroef meestorten. Het element boven de opening draagt zichzelf en de elementen erboven.', 'Have a drip groove cast in the outer leaf. The element above the opening carries itself and the elements above.'] : ['Kit de gevel boven het zetwerk niet dicht: water dat achter de buitenplaat komt, moet eruit kunnen.', 'Do not seal the facade above the flashing: water that gets behind the outer sheet has to drain.'], FRAME, ...FACADE_NOTES],
      };
    },
    tussenvloer: () => ({
      breaks: ['left', 'top', 'bottom'], subject: 'floor', frame: [-760, 2160, 460, 3460],
      text: ['De tussenvloer ligt op een stalen ligger tussen de kolommen. De gevel loopt voor de vloerrand langs; de naad ertussen is met steenwol gevuld.', 'The intermediate floor bears on a steel beam between the columns. The facade runs past the edge of the floor; the joint between them is filled with stone wool.'],
      parts: [
        ...storey(-1100, -10), up('insulation', concrete ? 'isolatielaag/steenwol-50' : tray ? 'isolatielaag/steenwol-10' : 'isolatielaag/steenwol-130', -10, 2700, 300),
        ...(concrete ? [element(1700, 2200)] : tray ? trays(0, 1500, 4, 1700, 3900) : [rail(3300), rail(2300), panel(1700, 2200), fixing(3335), fixing(2335)]), ...(tray ? [] : [flat('finish', 'strook/traanplaat-5', -90, 3000, 88 + X_IN)]),
      ],
      levels: [{ ...level('top', 'betonlaag-2', 'vloerpeil', 'floor level', { datum: true }) }, UNDER('betonlaag-1', 'kanaalplaat', 'hollow-core slab'), UNDER('staalprofiel-1', 'ligger', 'beam')], datumAt: 3000,
      buildUps: [wall(3420), line('verdiepingsvloer', ['Tussenvloer', 'Intermediate floor'], [-560, 3001], [-560, 2579])],
      notes: [HOLLOW, ['Stort de randstrook en de druklaag samen. Koppelwapening verbindt de platen met de ligger; die is hier niet getekend.', 'Cast the edge strip and the topping together. Tie bars connect the slabs to the beam; they are not drawn here.'], ['De steenwol houdt rook en vuur tegen bij de vloerrand. Is de vloer een brandscheiding, kies dan een getest systeem en bekleed de ligger.', 'The stone wool stops smoke and fire at the edge of the floor. Where the floor is a fire separation, choose a tested system and protect the beam.'], ...FACADE_NOTES, FIRE],
    }),
    vloerrand: () => ({
      scale: 10, breaks: ['left'], subject: 'floor', frame: [-840, 2060, 500, 4140],
      text: ['De vrije rand van de tussenvloer, met een hekwerk op de druklaag. Een stalen randplaat houdt het beton tegen bij het storten en maakt de rand af.', 'The free edge of the intermediate floor, with a balustrade on the topping. A steel edge plate holds the concrete during casting and finishes the edge.'],
      parts: [...storey(-1300, 0), flat('finish', 'hekwerk/h1000', -90, 3000), ...[-130, -50].map((x) => flat('connector', 'schroef/betonschroef-10x100', x, 3020, null, { rotation: 270 }))],
      levels: [{ ...level('top', 'betonlaag-2', 'vloerpeil', 'floor level', { datum: true }) }, OVER('hekwerk-1', 'leuning', 'handrail'), UNDER('betonlaag-1', 'kanaalplaat', 'hollow-core slab'), UNDER('staalprofiel-1', 'ligger', 'beam')], datumAt: 3000,
      sizes: [{ along: 'x', at: 2120, stops: [-292, 0], group: 'structure' }], buildUps: [line('verdiepingsvloer', ['Tussenvloer', 'Intermediate floor'], [-600, 3001], [-600, 2579])],
      notes: [HOLLOW, ['Het hekwerk is hier 1 meter hoog. De eis hangt af van de hoogte van de vloer en van het gebruik; bij een werkvloer horen een knieregel en een schopplaat.', 'The balustrade is 1 metre high here. The requirement depends on the height of the floor and its use; a working floor calls for a knee rail and a toe board.'], ['De ankers van de voetplaat brengen het moment van de leuning in de druklaag. Laat randafstand en ankers narekenen.', 'The anchors of the base plate take the moment of the handrail into the topping. Have the edge distance and anchors checked.'], ['Maak voor het laden met een heftruck een deel uitneembaar of kies een kantelhek.', 'For loading by fork-lift truck, make a part removable or choose a pivoting safety gate.'], FIRE],
    }),
    'hoge-plint': () => {
      const Z = 1400;
      return {
        breaks: ['top', 'bottom'], subject: 'facade', frame: [-460, 900, 560, 1980],
        text: ['Waar vrachtwagens en heftrucks rijden, loopt het betonnen sandwichelement door tot 1,4 meter. Daarboven begint het stalen sandwichpaneel.', 'Where lorries and fork-lift trucks drive, the concrete sandwich element runs on up to 1.4 metres. The steel sandwich panel starts above it.'],
        parts: [
          element(500, Z - 500, { k: 100 }, 40), flat('connector', 'hoeklijn/80x80x8', 120, Z, null, { mirror: true }), flat('connector', 'schroef/betonschroef-10x100', 78, Z + 8, null, { rotation: 270 }), flat('insulation', 'isolatielaag/pir-20', 121, Z, 114), flat('cladding', 'zetwerk/lekdorpel-beton', 120, Z + 20),
          rail(1700), panel(Z + 30, 900), fixing(1735), fixing(Z + 55),
        ],
        levels: [{ ...level('top', 'betonsandwich-1', 'bk. betonplint', 'top of plinth', { datum: true }) }], datumAt: Z,
        buildUps: [wall(1860), line('gevel-plint', ['Betonplint', 'Concrete plinth'], [30, 1080], [331, 1080])],
        notes: [['De waterslag overbrugt het verschil in dikte en voert het water voor het beton af. Zet haar minstens om de drie meter in een schuifnaad.', 'The flashing bridges the difference in thickness and drains the water in front of the concrete. Give it a sliding joint at least every three metres.'], ['Band tussen de hoeklijn en het paneel maakt de naad luchtdicht. De hoeklijn loopt van kolom naar kolom.', 'Tape between the angle and the panel makes the joint airtight. The angle runs from column to column.'], ELEMENT, ELEMENT_LAMBDA, PANEL, AIR],
      };
    },
    elementnaad: () => {
      const Z = 2850;
      return {
        breaks: ['top', 'bottom'], subject: 'facade', frame: [-460, 2380, 520, 3340],
        text: ['Verticale doorsnede over de liggende naad, bij een kolom. De naad heeft een trede naar buiten, zodat water niet naar binnen kan lopen.', 'Vertical section through the level joint, at a column. The joint steps down towards the outside, so that water cannot run in.'],
        parts: [
          ...[[-14, 'flens-14'], [-276, 'hea300-lijf'], [-290, 'flens-14']].map(([x, id]) => up('structure', `staalligger/${id}`, x, 1900, 1900)),
          element(1900, Z - 1900, { k: 100, u: 30 }), element(Z + 20, 900, { v: 100, t: 30 }), flat('membrane', 'strook/stelplaat-20', 75, Z, 100), flat('insulation', 'isolatielaag/pir-20', 180, Z, 58),
          flat('membrane', 'kitvoeg/20', 330, Z - 30, null, { mirror: true }), flat('membrane', 'kitvoeg/20', 40, Z),
        ],
        levels: [{ ...level('top', 'betonsandwich-1', 'bk. element', 'top of element', { datum: true }) }], datumAt: Z,
        buildUps: [wall(3200)], notes: [['De stelplaten dragen de last op het binnenblad over; het buitenblad hangt vrij aan zijn ankers.', 'The bearing pads take the load on the inner leaf; the outer leaf hangs freely on its connectors.'], ['Aan de kolom zit het element met klemplaten vast, zie het detail van de gevel tegen de kolom.', 'The element is fixed to the column with clamping plates, see the detail of the facade against the column.'], ELEMENT, ELEMENT_AIR, ELEMENT_LAMBDA],
      };
    },
    brandwand: () => {
      const Y = isFlat ? EAVES : Math.round(EAVES + 5500 * TAN);
      const deck = isFlat ? 106 : 35;
      const [L, R, WOOL] = [-900, 1100, -420];
      const seal = isFlat ? 36 : 236;
      return {
        breaks: ['left', 'right', 'bottom'], subject: 'roof', frame: [-620, Y - 720, 820, Y + 380],
        text: isFlat ? ['Doorsnede in de lengte van de hal. De brandwand staat naast het spant en loopt door tot onder de dakplaat. In het dak ligt bij de wand steenwol in plaats van PIR.', 'Section along the hall. The fire wall stands beside the frame and runs up to below the deck. Near the wall the roof has stone wool instead of PIR.']
          : ['Doorsnede in de lengte van de hal, tussen twee gordingen. De brandwand staat naast het spant; de ruimte tussen de wand en de dakplaat is met steenwol gevuld. In het dak ligt bij de wand steenwol in plaats van PIR.', 'Section along the hall, between two purlins. The fire wall stands beside the frame; the space between the wall and the deck is filled with stone wool. Near the wall the roof has stone wool instead of PIR.'],
        parts: [
          flat('structure', 'staalprofiel/ipe450', -95, Y - (isFlat ? 0 : 200) - 450), up('structure', 'betonlaag/wandpaneel-200', 125, Y - 1100, 1100 - seal), ...(isFlat ? [flat('insulation', 'isolatielaag/steenwol-36', 125, Y - 36, 200)] : [up('insulation', 'isolatielaag/steenwol-200', 125, Y - 236, 236)]),
          ...(isFlat ? [flat('structure', 'dakplaat/langs-106', L, Y, R - L)] : [flat('structure', 'dakplaatgolf/dwars-35', -627, Y)]), flat('foil', 'folie/dampremmend', L, Y + deck - (isFlat ? 0.2 : 0), R - L),
          flat('insulation', 'isolatielaag/pir-160', L, Y + deck + (isFlat ? 0 : 0.2), WOOL - L), flat('insulation', 'isolatielaag/steenwol-160', WOOL, Y + deck + (isFlat ? 0 : 0.2), R - WOOL), flat('membrane', 'strook/bitumen-5', L, Y + deck + 160 + (isFlat ? 0 : 0.2), R - L),
          flat('connector', 'hoeklijn/100x100x10', 125, Y - (isFlat ? 0 : 200) - 435, null, { mirror: true, mark: ['koppelhoek met smeltanker', 'angle with fusible anchor'] }), flat('connector', 'schroef/bout-m16x240', 115, Y - (isFlat ? 0 : 200) - 375, null, { mark: ['doorgaande bout M16', 'through-bolt M16'] }), ...[-200, 560].map((x) => flat('cladding', 'schroef/dakschroef-5x200', x, Y + deck + 164, null, { rotation: 270 })),
        ],
        levels: [{ ...level('bottom', isFlat ? 'dakplaat-1' : 'dakplaatgolf-1', 'ok. dakplaat', 'u/s deck', { datum: true }) }, OVER('betonlaag-1', 'brandwand', 'fire wall')], datumAt: Y,
        buildUps: [line('dak', ['Dak bij de wand', 'Roof near the wall'], [620, Y + (isFlat ? 0 : deck + 0.1)], [620, Y + deck + 166])],
        notes: [['Hoe lang de wand vuur moet tegenhouden, volgt uit het brandveiligheidsplan. Neem de aansluiting over uit een getest systeem van de leverancier.', 'How long the wall has to resist fire follows from the fire safety plan. Take the junction from a tested system of the supplier.'], isFlat ? ['Vul de golven van de dakplaat boven de wand met steenwol. De naad van 36 mm laat het dak doorbuigen zonder op de wand te drukken.', 'Fill the ribs of the deck above the wall with stone wool. The joint of 36 mm lets the roof deflect without pressing on the wall.'] : ['Gordingen gaan door een sparing in de wand; vul de ruimte eromheen met steenwol en brandwerende kit. Vul ook de golven van de dakplaat boven de wand.', 'Purlins pass through an opening in the wall; fill the room around them with stone wool and fire-resistant sealant. Fill the ribs of the deck above the wall as well.'], ['Het spant naast de wand mag de wand bij brand niet omtrekken. Koppel de wand aan beide kanten met smeltankers of laat hem zelfstandig staan.', 'In a fire the frame beside the wall must not pull the wall down. Tie the wall on both sides with fusible anchors or let it stand on its own.'], ['De breedte van de strook steenwol in het dak volgt uit de eis tegen brandoverslag via het dak.', 'The width of the strip of stone wool in the roof follows from the requirement against fire spread across the roof.'], ...(isFlat ? [FLAT_ROOF, FALLS] : [ROOF]), LAMBDA, FIRE],
      };
    },
    kraanbaan: () => {
      const T = 4200;
      return {
        scale: 10, breaks: ['top', 'bottom'], subject: 'frame', frame: [-1060, 3600, 200, 4900],
        text: ['Een gelaste console aan de binnenflens draagt de kraanbaanligger. Een koppelstrip bovenaan houdt de ligger zijdelings vast aan de kolom.', 'A welded bracket on the inner flange carries the runway girder. A tie at the top holds the girder sideways to the column.'],
        parts: [
          ...[[-14, 'flens-14'], [-276, 'hea300-lijf'], [-290, 'flens-14']].map(([x, id]) => up('structure', `staalligger/${id}`, x, 3200, 2200)), ...[T - 350, T - 12].map((y) => flat('structure', 'staalligger/schot-12', -276, y, 262)),
          up('structure', 'staalligger/plaat-20', -310, T - 430, 530, { mark: ['kopplaat 20 mm', 'end plate 20 mm'] }), flat('structure', 'kraanconsole/500x350', -310, T), ...bolts(-310, [T - 395, T - 270, T - 80, T + 60]),
          flat('structure', 'staalligger/plaat-20', -760, T, 300, { mark: ['oplegplaat 20 mm', 'bearing plate 20 mm'] }), flat('structure', 'staalprofiel/hea300', -760, T + 20), flat('structure', 'staalprofiel/kraanrail-50x30', -635, T + 310), flat('structure', 'staalligger/schot-12', -500, T + 310, 210, { mark: ['koppelstrip 12 mm', 'tie plate 12 mm'] }),
          ...[-720, -500].map((x) => flat('connector', 'schroef/bout-m20x70', x, T + 48, null, { rotation: 270, mark: ['4x bout M20', '4x bolt M20'] })),
        ],
        levels: [{ ...level('top', 'staalprofiel-2', 'bk. kraanrail', 'top of rail', { datum: true }) }, OVER('kraanconsole-1', 'console', 'bracket')], datumAt: T + 340,
        sizes: [{ along: 'x', at: 3660, stops: [-610, -290, 0], group: 'structure' }],
        buildUps: [], notes: [['De ligger, de rail en de console volgen uit de hijslast, de overspanning en het aantal hijsbewegingen; reken ook op vermoeiing.', 'The girder, rail and bracket follow from the hoisting load, the span and the number of lifts; allow for fatigue as well.'], ['De koppelstrip moet meebuigen als de ligger doorbuigt. Maak de gaten sleufvormig, zodat de rail te stellen is.', 'The tie plate has to give when the girder deflects. Slot the holes, so that the rail can be adjusted.'], ['Houd rond de kraan de vrije ruimte aan die de leverancier opgeeft, ook onder de vute van het spant.', 'Keep the clearance around the crane that the supplier gives, also below the haunch of the frame.'], ['De gevel is hier niet getekend.', 'The facade is not drawn here.'], FIRE],
      };
    },
    dakafvoer: () => {
      const base = EAVES + 106;
      const felt = base + 140;
      return {
        breaks: ['left', 'right', 'bottom'], subject: 'roof', frame: [-620, 5480, 620, 6420],
        text: ['De afvoer ligt in een verdiept vlak van de isolatie, zodat het water er vanzelf heen loopt. De dakbedekking ligt op de plakplaat.', 'The outlet lies in a sunken field of the insulation, so that the water runs to it by itself. The roofing lies on its flange.'],
        parts: [
          flat('structure', 'dakplaat/langs-106', -900, EAVES, 800), flat('structure', 'dakplaat/langs-106', 100, EAVES, 800), flat('structure', 'staalligger/schot-12', -300, EAVES - 12, 230, { mark: ['raveelplaat 12 mm', 'trimming plate 12 mm'] }), flat('structure', 'staalligger/schot-12', 70, EAVES - 12, 230, { mark: ['raveelplaat 12 mm', 'trimming plate 12 mm'] }),
          ...[[-900, -75], [75, 900]].map(([a, b]) => flat('foil', 'folie/dampremmend', a, base - 0.2, b - a)), ...[[-900, -300], [300, 900]].map(([a, b]) => flat('insulation', 'isolatielaag/pir-160', a, base, b - a)), ...[[-300, -75], [75, 300]].map(([a, b]) => flat('insulation', 'isolatielaag/pir-140', a, base, b - a)),
          ...[-70, 63].map((x) => up('insulation', 'isolatielaag/steenwol-7', x, base, 138)),
          ...[[-900, -295], [295, 900]].map(([a, b]) => flat('membrane', 'strook/bitumen-5', a, base + 160, b - a)), ...[-300, 295].map((x) => up('membrane', 'strook/bitumen-5', x, felt + 5, 15)), ...[[-300, -75], [75, 300]].map(([a, b]) => flat('membrane', 'strook/bitumen-5', a, felt, b - a)),
          flat('connector', 'dakafvoer-doorsnede/125', 0, felt), ...[-62.5, 57.5].map((x) => up('finish', 'standleiding/pe-5', x, 5000, felt - 180 - 5000)), ...[-92.5, 62.5].map((x) => up('insulation', 'isolatielaag/steenwol-30', x, 5000, EAVES - 12 - 5000)),
          roofScrew(-420), roofScrew(420),
        ],
        levels: [{ ...level('bottom', 'dakplaat-1', 'ok. dakplaat', 'u/s deck', { datum: true }) }, OVER('strook-1', 'dakbedekking', 'roofing')], datumAt: EAVES,
        buildUps: [line('dak', ['Dak', 'Roof'], [520, EAVES], [520, EAVES + 272])],
        notes: [['Leg de afvoeren op de laagste plekken, dus waar de liggers het meest doorbuigen of waar het afschot heen loopt. Zet bij een kolom een standleiding achter een aanrijdbescherming.', 'Put the outlets at the lowest places, where the beams deflect most or where the falls lead. At a column, place the downpipe behind a guard.'], ['Isoleer de leiding binnen tegen condens. Twee afvoeren per dakvlak voorkomen dat \u00e9\u00e9n verstopping het dak onder water zet.', 'Insulate the pipe inside against condensation. Two outlets per roof area prevent one blockage from flooding the roof.'], ['Maak naast de afvoeren noodoverlopen door de dakrand, zo laag dat het water niet hoger komt dan waar de constructeur mee rekent.', 'Beside the outlets, make emergency overflows through the roof edge, low enough that the water never stands higher than the engineer allows for.'], FLAT_ROOF, FALLS, AIR_FLAT, LAMBDA],
      };
    },
  };
}
