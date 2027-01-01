// Parts round windows and doors in a cavity wall: what carries the outer leaf above an opening, a
// sill flashing of any depth, and a front door with two seals all round.
/** A pressed lintel: an upright back behind the brickwork and a flange below it, whose last part falls as a drip. */
const pressed = (h) => [[3, 0], [74, 0], [91, -2.5], [91, 0.5], [74, 3], [3, 3], [3, h], [0, h], [0, 3], [0.9, 0.9]];
const ring = (x, y, r) => Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return [x + r * Math.cos(a), y + r * Math.sin(a)].map((v) => Number(v.toFixed(2)) + 0); });
/** The openings that go with each height of the back, from the sheet of the supplier of March 2022. */
export const CATNIC = [[91, 1600], [125, 2050], [150, 2500], [215, 3300]];

export const openingParts = ({ shaped, fill, mm, choice, LENGTH, region, corners, folded }) => {
  const own = (name, nl, en, number, minimum = 1) => mm(name, nl, en, { role: 'instance', default: { number }, minimum });
  const steel = 'staal-thermisch-verzinkt';
  return [
    shaped('lateiprofiel', 'Stalen latei van gezet profiel', 'Pressed steel lintel', ['Latei van gezet en thermisch verzinkt staal onder halfsteens metselwerk. De rug staat strak tegen de spouwzijde van het metselwerk, de voorrand is een druiprand. De lengte is de opening met aan weerszijden ten minste 150 mm oplegging.', 'Lintel of pressed and hot-dip galvanised steel below half-brick masonry. Its back stands tight against the cavity side of the brickwork, its front edge is a drip. Its length is the opening with a bearing of at least 150 mm on either side.'], 'IfcBeam',
      CATNIC.map(([h, span]) => [`catnic-pg-${h}`, `Catnic-latei PG-${h}/3, opening tot ${span} mm`, `Catnic lintel PG-${h}/3, opening up to ${span} mm`, steel, pressed(h)])),
    // Between two wires, 50 apart over their outsides, runs a zigzag wire. The middle of the wires is at y = 0.
    shaped('lintvoegwapening-doorsnede', 'Lintvoegwapening in doorsnede', 'Bed joint reinforcement in section', ['Wapening in de lintvoeg, dwars doorgesneden: twee langsdraden met een zigzagdraad ertussen. In een buitenblad is zij van roestvast staal of heeft zij een epoxylaag.', 'Reinforcement in the bed joint, cut across: two long wires with a zigzag wire between them. In an outer leaf it is stainless steel or has an epoxy coating.'], 'IfcReinforcingBar',
      [['murfor-rnd-s-50', 'Murfor RND/S 4 mm, 50 breed, RVS', 'Murfor RND/S 4 mm, 50 wide, stainless steel', 'staal-rvs', ring(2, 0, 2), undefined, { also: [{ material: 'staal-rvs', loops: [ring(48, 0, 2)] }, { material: 'staal-aanzicht', loops: [[[4, -1], [46, -1], [46, 1], [4, 1]]] }] }]]),
    shaped('lateihaak-doorsnede', 'Lateihaak in doorsnede', 'Lintel hook in section', ['V-vormige haak van roestvast draad in een stootvoeg. Hij hangt aan de lintvoegwapening en houdt de laag of rollaag eronder vast.', 'V-shaped hook of stainless steel wire in a head joint. It hangs on the bed joint reinforcement and holds the course or soldier course below.'], 'IfcDiscreteAccessory',
      [40, 150].map((h) => [`v-${h}`, `Lateihaak, ${h} mm hoog, RVS`, `Lintel hook, ${h} mm high, stainless steel`, 'staal-rvs', folded([[-4, 2], [6, 2], [25, -h], [29, -h], [48, 2], [58, 2]], 2)])),
    // The mortar joint on top belongs to it, so that the brickwork goes on in its own courses.
    shaped('natuursteenlatei', 'Natuurstenen latei', 'Natural stone lintel', ['Latei van natuursteen in het gevelvlak, met een waterhol onderin en een mortelvoeg erop. De hoogte volgt de lagen van het metselwerk.', 'Lintel of natural stone in the plane of the facade, with a drip groove below and a mortar joint on top. Its height follows the courses of the brickwork.'], 'IfcBeam',
      [['hardsteen-100x175', 'Hardstenen latei 100 x 175', 'Bluestone lintel 100 x 175', 'natuursteen-hardsteen', [[0, 0], [80, 0], [80, 6], [88, 6], [88, 0], [100, 0], [100, 175], [0, 175]], undefined, { also: [{ material: 'mortel-cement', loops: [[[0, 175], [100, 175], [100, 187.5], [0, 187.5]]] }] }]]),
    (() => {
      const types = [{ id: 'aluminium-2', name: 'Waterslag van aluminium, 15 graden', english: 'Aluminium sill flashing, 15 degrees', values: { material: 'metaal-aluminium' } }];
      // The back stays at one height; the front drops 15 degrees.
      const drop = (y) => `${y} - 0.268 * (b - 4)`;
      return {
        folder: 'waterslag-doorsnede', names: ['Waterslag in doorsnede, met vrije diepte', 'Sill flashing in section, of any depth'], ifc: 'IfcCovering', types,
        text: ['Gezette waterslag onder een kozijn, onder 15 graden. De achterkant blijft op één hoogte en de voorkant komt lager bij een grotere diepte.', 'Folded sill flashing below a window, at 15 degrees. The back stays at one height and the front comes lower with a larger depth.'],
        parameters: [choice(types), own('b', 'Diepte', 'Depth', 108, 20)],
        nodes: [region('profiel', [corners([[0, 47], ['b - 2', drop(47)], ['b - 2', drop(15)], ['b', drop(15)], ['b', drop(49)], [2, 49], [2, 71], [0, 71]])])],
      };
    })(),
    fill('voegband', ['Voegband', 'Joint tape'], ['Voorgecomprimeerd afdichtband dat een voeg tussen kozijn en metselwerk vult; breedte en dikte zijn vrij.', 'Precompressed sealing tape that fills a joint between frame and brickwork; its width and thickness are free.'], 'IfcCovering', [['schuimband', 'Voorgecomprimeerd afdichtband', 'Precompressed sealing tape', 'elastomeer']]),
    (() => {
      // Lies with its foot at x = 0 and its outer face at y = 0. The core of 54 ends at L in the rebate; the lip of 14 runs on 13 along the inside of the frame, 4 clear of it.
      const types = [{ id: 'hout-72', name: 'Houten deurblad met opdek, 72 mm', english: 'Rebated timber door leaf, 72 mm', values: { d: 72, material: 'hout-meranti' } }];
      return {
        folder: 'opdekdeur', names: ['Deurblad met opdek en dubbele kierdichting', 'Rebated door leaf with two seals'], ifc: 'IfcDoor', types,
        text: ['Deurblad van een naar binnen draaiende voordeur. De opdek valt binnen over het kozijn, zodat er plaats is voor twee tochtprofielen: een in de sponning en een onder de opdek. Onderin zit een sleuf voor een valdorpel. De hoogte is vrij.', 'Leaf of a front door that opens inwards. Its lip lies over the frame on the inside, which leaves room for two seals: one in the rebate and one below the lip. A groove at the foot holds a drop seal. Its height is free.'],
        parameters: [mm('d', 'Dikte', 'Thickness'), choice(types), LENGTH],
        nodes: [region('blad', [corners([[0, 0], ['L - 8.5', 0], ['L - 8.5', 5], ['L - 5.5', 5], ['L - 5.5', 0], ['L', 0], ['L', 58], ['L + 7', 58], ['L + 7', 63], ['L + 10', 63], ['L + 10', 58], ['L + 13', 58], ['L + 13', 'd'], [0, 'd'], [0, 49], [30, 49], [30, 35], [0, 35]])])],
      };
    })(),
    // Its foot sits in a groove of 3 x 5, its tube bridges the gap of 4 mm.
    shaped('tochtprofiel-doorsnede', 'Tochtprofiel in doorsnede', 'Draught seal in section', ['Rubber tochtprofiel in een groef, dat dicht drukt als de deur sluit. Het loopt rondom door, met dichte hoeken, ook achter scharnieren en sluitkommen.', 'Rubber seal in a groove, that is pressed shut when the door closes. It runs on all round with closed corners, also behind hinges and strikes.'], 'IfcDiscreteAccessory',
      [['kader-4', 'Tochtprofiel voor een kier van 4 mm', 'Draught seal for a gap of 4 mm', 'epdm', [[[-5, -1.5], [0, -1.5], [0, -4], [2.5, -4], [4, -2.5], [4, 2.5], [2.5, 4], [0, 4], [0, 1.5], [-5, 1.5]], [[1.1, -2.9], [1.1, 2.9], [2.1, 2.9], [2.9, 2.1], [2.9, -2.1], [2.1, -2.9]]]]]),
    shaped('valdorpel', 'Valdorpel', 'Drop seal', ['Tochtprofiel in een sleuf onder in het deurblad, dat zakt als de deur dichtgaat. Het sluit de kier boven de dorpel en is geen waterkering.', 'Seal in a groove at the foot of the leaf, that drops when the door closes. It closes the gap above the sill and does not keep out water.'], 'IfcDiscreteAccessory',
      [['alu-14x30', 'Valdorpel 14 x 30', 'Drop seal 14 x 30', 'metaal-aluminium', [[0, 0], [1.5, 0], [1.5, 28.5], [12.5, 28.5], [12.5, 0], [14, 0], [14, 30], [0, 30]], undefined, { also: [{ material: 'metaal-aluminium', loops: [[[3, 10], [11, 10], [11, 14], [3, 14]]] }, { material: 'epdm', loops: [[[4, -4], [10, -4], [10, 10], [4, 10]]] }] }]]),
  ];
};
