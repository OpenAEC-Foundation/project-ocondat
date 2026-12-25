// Parts for the restoration of old buildings: oak beams and their scarfs, old window sections, a
// timber gutter lined with zinc, lead and mortar. Every outline is our own drawing; the sizes follow the
// guidelines that details-restoration.mjs names.
const OAK = 'hout-eiken';
const PINE = 'hout-naald';
const LIME = 'mortel-kalk';

/** Brickwork seen square on: stretcher and header courses of old brick, 220 x 110 x 50 with joints of 12.5. */
const [COURSE, BRICK, HALF] = [62.5, 230, 115];
const joints = (width, courses) => Array.from({ length: courses }, (_, k) => {
  const step = k % 2 ? HALF : BRICK;
  const first = k % 2 ? HALF / 2 : step;
  const y = k * COURSE;
  return [...(k ? [[[0, y], [width, y]]] : []), ...Array.from({ length: Math.ceil((width - first) / step) }, (_, i) => first + i * step).filter((x) => x < width).map((x) => [[x, y], [x, y + COURSE]])];
}).flat();

/** A rod with washers and nuts, sunk into the beam and closed with plugs of the same timber. */
const rod = (h, sunk) => {
  const [w, n, r] = [25, 13, 8];
  const half = [[-w, sunk], [w, sunk], [w, sunk + 4], [n, sunk + 4], [n, sunk + 17], [r, sunk + 17]];
  const up = half.slice(1).map(([x, y]) => [x, h - y]).reverse();
  return [...half, ...up, [-w, h - sunk], [-w, h - sunk - 4], [-n, h - sunk - 4], [-n, h - sunk - 17], [-r, h - sunk - 17], [-r, sunk + 17], [-n, sunk + 17], [-n, sunk + 4], [-w, sunk + 4]];
};
const plug = (y0, y1) => [[-25, y0], [25, y0], [25, y1], [-25, y1]];

/** Brickwork cut across, brick by brick: every course is a stretcher of 110, or a header of 230 that reaches into the wall behind. */
const TIED = (k) => k % 4 === 2;
const skin = (courses) => Array.from({ length: courses }, (_, k) => {
  const from = TIED(k) ? -120 : 0;
  const y = k * COURSE;
  return [{ material: LIME, loops: [[[from, y], [110, y], [110, y + 12.5], [from, y + 12.5]]] }, ...(TIED(k) ? [{ material: LIME, loops: [[[-120, y + 12.5], [-110, y + 12.5], [-110, y + COURSE], [-120, y + COURSE]]] }] : []), { material: 'metselwerk-baksteen', loops: [[[TIED(k) ? -110 : 0, y + 12.5], [110, y + 12.5], [110, y + COURSE], [TIED(k) ? -110 : 0, y + COURSE]]] }];
}).flat();
const core = (courses) => Array.from({ length: courses }, (_, k) => {
  const y = k * COURSE;
  const to = TIED(k) ? 110 : 220;
  return [{ material: LIME, loops: [[[0, y], [to, y], [to, y + 12.5], [0, y + 12.5]]] }, ...(TIED(k) || k % 2 ? [[0, to]] : [[0, 105], [115, 220]]).map(([a, b]) => ({ material: 'metselwerk-baksteen', loops: [[[a, y + 12.5], [b, y + 12.5], [b, y + COURSE], [a, y + COURSE]]] })), ...(TIED(k) || k % 2 ? [] : [{ material: LIME, loops: [[[105, y + 12.5], [115, y + 12.5], [115, y + COURSE], [105, y + COURSE]]] }])];
}).flat();

/**
 * Slates of 300 x 200 x 6 in double cover: every third row laps the first by 90, so the rows lie 105 apart.
 * Each lies with its head on the boarding and its tail on the row below, and so leans by asin(6 / 105).
 */
export const SLATE = { length: 300, width: 200, thick: 6, lap: 90, row: 105 };
const STONE = 'natuursteen-lei';
const LEAD = 'metaal-lood';
/** A slate seen lengthwise; its lower edge is dressed at the upper side. */
const slate = (length) => [[0, 0], [length, 0], [length - 4, SLATE.thick], [0, SLATE.thick]];
const tile = (w, h, lines) => [[[0, -h], [w, -h], [w, 0], [0, 0]], lines];
/** The outer face of the ridge roll and the slates beside it, right half, from the top down; the origin is where the boarding of both slopes meets. */
const RIDGE = [[10, 57.5], [20.2, 52.2], [24.4, 44], [24.4, -5.2], [157.3, -105.8]];
/** The upper face of the boarding on both sides of a valley, 150 up each side, with the edges turned up. */
const VALLEY = (() => {
  const [c, s] = [0.890737, 0.454519];
  const right = [[0, 0], [147, 0], [150, 1.2]].map(([u, v]) => [u * c - v * s, u * s + v * c].map((q) => Number(q.toFixed(2)) + 0));
  return [...right.slice(1).reverse().map(([x, y]) => [-x, y]), ...right];
})();
const arcOf = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos((i * 2 * Math.PI) / n), r * Math.sin((i * 2 * Math.PI) / n)].map((v) => Number(v.toFixed(2)) + 0));

export const restorationParts = ({ layered, shaped, sections, fill, folded, ccw }) => [
  layered('balkhout', 'Balk in de lengte', 'Beam lengthwise', ['Zware houten balk, spoor of stijl in de lengte gezien; de lengte is vrij.', 'Heavy timber beam, rafter or post seen lengthwise; its length is free.'], 'IfcBeam', [
    ['eiken-250', 'Eiken balk', 'Oak beam', 250, OAK], ['eiken-70', 'Eiken onderdorpel', 'Oak sill', 70, OAK], ['spoor-100', 'Eiken spoor', 'Oak rafter', 100, OAK], ['eiken-30', 'Eiken onderlegplank', 'Oak bearing board', 30, OAK], ['eiken-20', 'Eiken dwarslat', 'Oak cross batten', 20, OAK],
  ]),
  sections('balkdoorsnede', 'Balk in doorsnede', 'Beam in section', ['Eiken', 'Oak'], ['Zware houten balk, muurplaat of spoor, dwars doorgesneden.', 'Heavy timber beam, wall plate or rafter, cut across.'], 'IfcMember', [[100, 100, OAK], [175, 100, OAK], [25, 74, OAK]]),
  shaped('houtlas', 'Houtlas', 'Timber scarf', ['De twee helften van een las waarmee een aangetast stuk hout wordt vervangen. De maten volgen uit de hoogte van het hout.', 'The two halves of a scarf that replaces a decayed piece of timber. Its sizes follow from the depth of the timber.'], 'IfcMember', [
    // Three times the depth long, with shoulders of an eighth. What is there lies on top of what is new.
    ['balk-250-bestaand', 'Eiken balk met schuine liplas', 'Oak beam with a sloping scarf', OAK, [[0, 0], [250, 0], [250, 31], [1000, 219], [1000, 250], [0, 250]]],
    ['balk-250-nieuw', 'Nieuwe balkkop met schuine liplas', 'New beam end with a sloping scarf', OAK, [[0, 0], [1110, 0], [1110, 250], [750, 250], [750, 219], [0, 31]]],
    ['stijl-90-bestaand', 'Kozijnstijl met schuine las', 'Frame jamb with a sloping scarf', PINE, [[0, 60], [12, 60], [78, 360], [90, 360], [90, 800], [0, 800]]],
    ['stijl-90-nieuw', 'Nieuw stijlstuk met pen', 'New piece of jamb with a tenon', PINE, [[0, 0], [30, 0], [30, -45], [60, -45], [60, 0], [90, 0], [90, 360], [78, 360], [12, 60], [0, 60]]],
    ['dorpel-120-bestaand', 'Onderdorpel, gezond deel', 'Sill, sound part', PINE, [[0, 0], [100, 0], [100, 6], [108, 6], [108, 0], [120, 0], [120, 22], [58, 38], [58, 66], [46, 66], [46, 80], [0, 80]]],
    ['dorpel-120-nieuw', 'Aangelijmd stuk onderdorpel', 'Glued-on piece of sill', PINE, [[58, 38], [120, 22], [120, 50], [90, 58], [90, 66], [58, 66]]],
    ['dorpel-120-heel', 'Onderdorpel van het kozijn', 'Sill of the frame', PINE, [[0, 0], [100, 0], [100, 6], [108, 6], [108, 0], [120, 0], [120, 50], [90, 58], [90, 66], [46, 66], [46, 80], [0, 80]]],
  ]),
  shaped('lasbout', 'Lasbout', 'Scarf bolt', ['Draadeind door een houtlas, met ringen en moeren die in het hout zijn verzonken en met een houten prop zijn afgedekt.', 'Threaded rod through a timber scarf, with washers and nuts sunk into the timber and covered by a timber plug.'], 'IfcMechanicalFastener', [
    ['m16x250', 'Draadeind M16 met verzonken moeren', 'Threaded rod M16 with sunk nuts', 'staal-rvs', rod(250, 15), undefined, { regions: [{ material: 'staal-rvs', loops: [ccw(rod(250, 15))] }, ...[[0, 15], [235, 250]].map(([a, b]) => ({ material: OAK, loops: [plug(a, b)] }))] }],
  ]),
  shaped('toognagel', 'Toognagel', 'Timber peg', ['Houten pen die een pen-en-gatverbinding aantrekt, dwars doorgesneden.', 'Timber peg that draws a mortise and tenon tight, cut across.'], 'IfcMechanicalFastener', [['eiken-12', 'Toognagel, eiken', 'Oak peg', OAK, Array.from({ length: 16 }, (_, i) => [6 * Math.cos((i * Math.PI) / 8), 6 * Math.sin((i * Math.PI) / 8)].map((v) => Number(v.toFixed(2)) + 0))]]),
  fill('epoxymortel', ['Epoxymortel', 'Epoxy mortar'], ['Kunstharsmortel die een aangetaste balkkop vervangt; lengte en hoogte zijn vrij.', 'Resin mortar that takes the place of a decayed beam end; length and height are free.'], 'IfcBuildingElementPart', [['balkkop', 'Balkkop van epoxymortel', 'Beam end of epoxy mortar', 'epoxymortel']]),
  layered('glasvezelstaaf', 'Glasvezelstaaf', 'Glass-fibre rod', ['Staaf van glasvezel in kunsthars die nieuw en oud hout koppelt, in de lengte gezien; de lengte is vrij.', 'Rod of glass fibre in resin that ties new to old timber, seen lengthwise; its length is free.'], 'IfcReinforcingBar', [['rond-20', 'Glasvezelstaaf', 'Glass-fibre rod', 20, 'glasvezel']]),
  shaped('schieteranker', 'Schieteranker', 'Wall anchor with pin', ['Smeedijzeren anker dat een balk aan de gevel koppelt: een veer langs de balk en een schieter tegen het metselwerk.', 'Wrought iron anchor that ties a beam to the facade: a strap along the beam and a bar against the brickwork.'], 'IfcDiscreteAccessory', [
    ['schieter-560', 'Smeedijzeren muuranker', 'Wrought iron wall anchor', 'staal-aanzicht', [[-560, 0], [0, 0], [0, 40], [-560, 40]], undefined, { regions: [{ material: 'staal-aanzicht', loops: [[[-560, 0], [0, 0], [0, 40], [-560, 40]]] }, { material: 'staal-s235', loops: [[[0, -230], [28, -230], [28, 270], [0, 270]]] }] }],
  ]),
  shaped('metselwerkvlak', 'Metselwerk in aanzicht', 'Brickwork in elevation', ['Vlak metselwerk van oude steen met zijn voegen, en de stenen die er bij herstel in komen.', 'Face of old brickwork with its joints, and the bricks set into it in a repair.'], 'IfcWall', [
    ['staand-1840x1000', 'Metselwerk in staand verband', 'Brickwork in English cross bond', 'metselwerk-baksteen', [[0, 0], [1840, 0], [1840, 1000], [0, 1000]], joints(1840, 16)],
    ['inboeting', 'Ingeboete stenen', 'Bricks set in', 'metselwerk-baksteen', [[0, 0]], undefined, { regions: [[2, 460, 690], [6, 460, 690], [10, 690, 920], [12, 690, 920], [14, 690, 920]].map(([k, a, b]) => [k, a, b]).map(([k, a, b]) => ({ material: 'metselwerk-baksteen', loops: [[[a + 5, k * COURSE + 6], [b - 5, k * COURSE + 6], [b - 5, (k + 1) * COURSE - 6], [a + 5, (k + 1) * COURSE - 6]]] })) }],
  ]),
  shaped('buitenschil', 'Buitenschil met koppen', 'Outer skin with headers', ['Halfsteens buitenschil die met koppen in de muur erachter is vertand, en die muur zelf. Steen voor steen getekend.', 'Half-brick outer skin toothed into the wall behind with headers, and that wall itself. Drawn brick by brick.'], 'IfcWall', [
    ['kern-220-vertand', 'Bestaande muur, uitgehakt voor de koppen', 'Existing wall, cut out for the headers', 'metselwerk-baksteen', [[0, 0]], undefined, { regions: core(16) }],
    ['schil-110-koppen', 'Nieuwe buitenschil, om de vier lagen een kop', 'New outer skin, a header every four courses', 'metselwerk-baksteen', [[0, 0]], undefined, { regions: skin(16) }],
  ]),
  shaped('scheur', 'Scheur', 'Crack', ['Scheur in metselwerk die trapsgewijs door de voegen loopt.', 'Crack in brickwork that steps through the joints.'], 'IfcVoidingFeature', [['trap-1000', 'Scheur, gevuld met kalkmortel', 'Crack, filled with lime mortar', LIME, (() => {
    const run = [[460, 0], [460, 125], [517.5, 125], [517.5, 375], [575, 375], [575, 500], [690, 500], [690, 625], [747.5, 625], [747.5, 875], [805, 875], [805, 1000]];
    return ccw([...run.map(([x, y], i) => [x - 4, y + (i && i < run.length - 1 ? 4 : 0)]), ...run.toReversed().map(([x, y], i) => [x + 4, y - (i && i < run.length - 1 ? 4 : 0)])]);
  })()]]),
  layered('vensterglas', 'Vensterglas', 'Window glass', ['Enkele ruit; de lengte is vrij.', 'Single pane; its length is free.'], 'IfcPlate', [['enkel-4', 'Enkel glas', 'Single glazing', 4, 'glas-helder'], ['lowe-4', 'Enkel glas met isolerende laag', 'Single glazing with a low-emissivity coating', 4, 'glas-helder']]),
  shaped('raamhout', 'Raamhout', 'Sash timber', ['Onderregel van een oud raam met zijn stopverf, en van een achterzetraam.', 'Bottom rail of an old sash with its putty, and of a secondary window.'], 'IfcMember', [
    // The glass stands in a rebate of 12 x 13, from x = 24.
    ['onderregel-40x65', 'Onderregel van het raam', 'Bottom rail of the sash', PINE, [[0, 0], [40, 0], [40, 46], [36, 52], [24, 52], [24, 65], [10, 65], [0, 56]]],
    ['stopverf', 'Stopverfzoom', 'Putty fillet', 'stopverf', [[0, 0], [8, 0], [0, 13]]],
    ['achterzetraam-36x45', 'Onderregel van het achterzetraam', 'Bottom rail of the secondary window', PINE, [[0, 0], [36, 0], [36, 33], [16, 33], [16, 45], [0, 45]]],
    ['glaslat-12x12', 'Glaslat', 'Glazing bead', PINE, [[0, 0], [16, 0], [16, 8], [12, 12], [0, 12]]],
  ]),
  shaped('raamdorpel', 'Raamdorpel', 'Window sill', ['Hardstenen dorpel onder een kozijn, met afschot en een waterhol.', 'Stone sill below a window frame, with a fall and a drip.'], 'IfcBuildingElementPart', [['hardsteen-250', 'Hardstenen raamdorpel', 'Stone window sill', 'natuursteen-hardsteen', [[0, 0], [214, 0], [214, 8], [226, 8], [226, 0], [250, 0], [250, 48], [100, 62], [100, 65], [0, 65]]]]),
  shaped('spoorvoet', 'Spoorvoet', 'Foot of a rafter', ['Voet van een spoor onder 40 graden, vlak gezaagd op de muurplaat, en de klos die het dakbeschot over de muur draagt.', 'Foot of a rafter at 40 degrees, cut level on the wall plate, and the block that carries the boarding across the wall.'], 'IfcMember', [
    ['spoor-100-40', 'Eiken spoor, voet', 'Oak rafter, foot', OAK, [[0, 0], [155.6, 0], [-444.4, 503.5], [-600, 503.5]]],
    ['nok-100-40', 'Eiken spoor bij de nok', 'Oak rafter at the ridge', OAK, [[0, -130.5], [800, -801.8], [800, -671.3], [0, 0]]],
    ['klos-105x120', 'Klos onder het beschot', 'Block below the boarding', OAK, [[0, 0], [105, 0], [105, 32.4], [0.6, 120]]],
  ]),
  shaped('houtengoot', 'Houten bakgoot', 'Timber box gutter', ['Onderdelen van een houten bakgoot in doorsnede: de klos in het metselwerk, de bodem, het achterschot en de gootlijst.', 'Parts of a timber box gutter in section: the bracket in the brickwork, the bottom, the back and the moulded front.'], 'IfcMember', [
    ['klos-345x62', 'Gootklos, eiken', 'Gutter bracket, oak', OAK, [[0, 0], [325, 0], [345, 20], [345, 62.5], [0, 62.5]]],
    ['achterschot-25x84', 'Achterschot van de goot', 'Back of the gutter', PINE, [[0, 0], [25, 0], [25, 78], [19, 83.5], [5, 67.5], [0, 71.5]]],
    // Below the thicker boarding of a slate roof, whose slates end higher above the gutter.
    ['achterschot-25x152', 'Achterschot van de goot, onder leien', 'Back of the gutter, below slates', PINE, [[0, 0], [25, 0], [25, 149.7], [22.8, 151.6], [4.8, 130.2], [0, 134.2]]],
    ['bodem-235x25', 'Gootbodem, massief hout', 'Gutter bottom, solid timber', PINE, [[0, 0], [235, 0], [235, 25], [0, 25]]],
    ['gootlijst-60x145', 'Gootlijst', 'Moulded gutter front', PINE, [[0, 0], [22, 0], [22, 18], [30, 18], [34, 34], [34, 84], [44, 100], [60, 112], [60, 145], [0, 140]]],
  ]),
  shaped('gootbekleding', 'Zinken gootbekleding', 'Zinc gutter lining', ['Zink van 1,0 mm in een houten goot, met een kraal aan de voorkant en een waterkering onder de pannen. Dikker getekend dan het is.', 'Zinc of 1.0 mm in a timber gutter, with a bead at the front and a welt below the tiles. Drawn thicker than it is.'], 'IfcCovering', [
    // From the bead on the front down into the gutter, up the back and on over the boarding.
    ['zink-235', 'Zinken gootbekleding, 1,0 mm', 'Zinc gutter lining, 1.0 mm', 'metaal-zink', folded([[297, 116], [297, 131.5], [233, 126], [233, 27], [27, 27], [27, 105], [-62, 179.7], [-54, 190]], 2)],
    // Up a higher back and round the edge of the boarding, where the lead lies over it.
    ['zink-235-leien', 'Zinken gootbekleding, 1,0 mm, onder leien', 'Zinc gutter lining, 1.0 mm, below slates', 'metaal-zink', folded([[297, 116], [297, 131.5], [233, 126], [233, 27], [27, 27], [27, 175.5], [-6.6, 203.8]], 2)],
  ]),
  shaped('nokmortel', 'Nokmortel', 'Ridge mortar', ['Mortelbed onder een nokvorst, in lagen opgezet op de bovenste pannen.', 'Mortar bed below a ridge tile, built up in layers on the upper tiles.'], 'IfcBuildingElementPart', [
    ['vorst-225', 'Mortelbed onder de vorst', 'Mortar bed below the ridge tile', LIME, [[-112, -70], [-60, -26], [-40, -4], [-11, 6], [-11, 70], [11, 70], [11, 6], [40, -4], [60, -26], [112, -70], [111, 0], [103, 41], [82, 74], [55, 95], [0, 110], [-55, 95], [-82, 74], [-103, 41], [-111, 0]]],
  ]),
  shaped('windveer', 'Windveer', 'Barge board', ['Plank langs de rand van een pannendak, met een dekplank die naar de pannen afloopt.', 'Board along the edge of a tiled roof, with a capping that falls towards the tiles.'], 'IfcMember', [
    ['veer-22x220', 'Windveer', 'Barge board', OAK, [[0, 0], [22, 0], [22, 220], [0, 213]]], ['dekker-125x20', 'Dekplank op de windveer', 'Capping on the barge board', OAK, [[0, 0], [125, 40], [125, 60], [0, 20]]],
  ]),
  shaped('loodloket', 'Loodloket', 'Lead soaker', ['Lood tegen opgaand metselwerk: in een ingeslepen voeg, langs de muur omlaag en over de pan. Dikker getekend dan het is.', 'Lead against brickwork: in a cut joint, down the wall and over the tile. Drawn thicker than it is.'], 'IfcCovering', [
    ['muurlood-150', 'Muurlood, 20 kg/m\u00b2', 'Wall lead, 20 kg/m\u00b2', 'metaal-lood', folded([[-158, -30], [-150, -39], [-130, -29], [-113, -16], [-95, 0], [-77, 12], [-62, 16], [-46, 14], [-30, 6], [0, 2], [0, 150], [35, 150], [35, 156]], 2)],
  ]),
  shaped('lei', 'Dakleien', 'Roofing slates', ['Natuursteen leien voor een rechthoekige Maasdekking, in de lengte en overdwars doorgesneden en in aanzicht. De onderkant is aan de bovenzijde afgeschuind.', 'Natural slates for a rectangular double-lap covering, cut lengthwise and across, and in elevation. The lower edge is dressed at the upper side.'], 'IfcCovering', [
    ['lengte-300', 'Maaslei 300 x 200, 6 mm', 'Slate 300 x 200, 6 mm', STONE, slate(300)],
    ['lengte-270', 'Maaslei 300 x 200, 6 mm, ingekort bij de nok', 'Slate 300 x 200, 6 mm, shortened at the ridge', STONE, slate(270)],
    ['lengte-195', 'Korte lei 195 x 200, 6 mm', 'Short slate 195 x 200, 6 mm', STONE, slate(195)],
    // Two millimetres stay open between slates side by side.
    ['dwars-200', 'Maaslei 300 x 200, 6 mm', 'Slate 300 x 200, 6 mm', STONE, [[1, 0], [199, 0], [199, 6], [1, 6]]],
    ['dwars-100', 'Halve lei 300 x 100, 6 mm', 'Half slate 300 x 100, 6 mm', STONE, [[1, 0], [99, 0], [99, 6], [1, 6]]],
    ['schuin-250', 'Maaslei 300 x 200, 6 mm, langs de kil', 'Slate 300 x 200, 6 mm, along the valley', STONE, [[1, 0], [249, 0], [249, 6], [1, 6]]],
    ['schuin-172', 'Maaslei 300 x 200, 6 mm, aangehakt langs de kil', 'Slate 300 x 200, 6 mm, cut along the valley', STONE, [[1, 0], [171, 0], [171, 6], [1, 6]]],
    ['aanzicht-300x200', 'Maaslei 300 x 200, 6 mm', 'Slate 300 x 200, 6 mm', 'natuursteen-lei-aanzicht', ...tile(200, 300)],
    ['aanzicht-300x100', 'Halve lei 300 x 100, 6 mm', 'Half slate 300 x 100, 6 mm', 'natuursteen-lei-aanzicht', ...tile(100, 300)],
  ]),
  shaped('leinagel', 'Leinagel', 'Slate nail', ['Nagel met een brede platte kop waarmee een lei op het beschot vastzit, en de kop in aanzicht.', 'Nail with a wide flat head that fixes a slate to the boarding, and its head in elevation.'], 'IfcMechanicalFastener', [
    // Its head lies at y = 0 and it points down.
    ['koper-3x32', 'Koperen leinagel 3 x 32 mm', 'Copper slate nail 3 x 32 mm', 'metaal-koper', [[0, -32], [1.5, -28], [1.5, -1.5], [5, -1.5], [5, 0], [-5, 0], [-5, -1.5], [-1.5, -1.5], [-1.5, -28]]],
    ['rvs-3x32', 'Roestvaststalen nagel 3 x 32 mm', 'Stainless steel nail 3 x 32 mm', 'staal-rvs', [[0, -32], [1.5, -28], [1.5, -1.5], [5, -1.5], [5, 0], [-5, 0], [-5, -1.5], [-1.5, -1.5], [-1.5, -28]]],
    ['koper-kop-10', 'Koperen leinagel 3 x 32 mm', 'Copper slate nail 3 x 32 mm', 'metaal-koper', arcOf(5, 16)],
  ]),
  shaped('leihaak', 'Leihaak', 'Slate hook', ['Haak van roestvast staaldraad (AISI 316) van 2,7 mm. De punt zit boven de kop van een lei in het beschot en de bek houdt de onderkant van de lei vast.', 'Hook of 2.7 mm stainless steel wire (AISI 316). Its point is driven into the boarding above the head of a slate and its mouth holds the lower edge of the slate.'], 'IfcMechanicalFastener', [
    // As long as the lap plus twice the wire; the mouth is the thickness of the slate plus 1.
    ['inslag-95', 'Leihaak, inslaghaak 95 mm', 'Slate hook, drive-in, 95 mm', 'staal-rvs', folded([[0, -25], [0, 0], [92.3, 0], [92.3, 12.4], [80, 12.4]], 2.7)],
    ['aanzicht-95', 'Leihaak, inslaghaak 95 mm', 'Slate hook, drive-in, 95 mm', 'staal-rvs', [[-1.4, -95], [1.4, -95], [1.4, 0], [-1.4, 0]]],
  ]),
  shaped('leidakhout', 'Hout onder leien', 'Timber below slates', ['Lat die de voetleien of de bovenste rij optilt, en de ruiter waar het noklood over ligt.', 'Batten that lifts the slates at the eaves or the top row, and the roll that carries the lead of the ridge.'], 'IfcMember', [
    ['voetlat-40x10', 'Voetlat 40 x 10 mm, afgeschuind', 'Tilting batten 40 x 10 mm, bevelled', PINE, [[0, 0], [40, 0], [40, 10], [0, 7]]],
    ['noklat-25x8', 'Latje 25 x 8 mm onder de bovenste rij', 'Batten 25 x 8 mm below the top row', PINE, [[0, 0], [25, 0], [25, 8], [0, 8]]],
    // It stands on the boarding of both slopes, which meets at the origin.
    ['ruiter-48x78', 'Ruiter 48 x 78 mm, bovenkant afgerond', 'Ridge roll 48 x 78 mm, rounded top', PINE, [[-24, -20.1], [0, 0], [24, -20.1], [24, 44], [20, 52], [10, 57.5], [-10, 57.5], [-20, 52], [-24, 44]]],
    // The boarding of two slopes of 40 degrees falls by 27 degrees to both sides of the valley.
    ['kilkeper-120x210', 'Kilkeper 120 x 210 mm, eiken', 'Valley rafter 120 x 210 mm, oak', OAK, [[0, 0], [60, 30.6], [60, -180], [-60, -180], [-60, 30.6]]],
  ]),
  layered('beschotdeel', 'Dakbeschot in aanzicht', 'Roof boarding in elevation', ['Deel van het dakbeschot recht van voren gezien; de lengte is vrij.', 'Board of the roof boarding seen square on; its length is free.'], 'IfcPlate', [['deel-180', 'Beschotdeel, 28 mm dik', 'Board, 28 mm thick', 180, PINE]]),
  shaped('leilood', 'Lood bij een leien dak', 'Lead for a slate roof', ['Loodstukken bij de voet, de nok, een muur, een dakrand en een kil. Dikker getekend dan het is.', 'Lead pieces at the eaves, the ridge, a wall, a verge and a valley. Drawn thicker than it is.'], 'IfcCovering', [
    // On the slope: from its welt down over the tilting batten and then plumb into the gutter.
    ['voetlood', 'Voetlood, 25 kg/m\u00b2', 'Lead at the eaves, 25 kg/m\u00b2', LEAD, folded([[0, 6], [0, 0], [33.5, 0], [34.5, 9.3], [75.3, 12], [113.9, -34]], 2.4)],
    // Over the ridge roll, with flaps on the slates of both slopes; the boarding meets at the origin.
    ['noklood', 'Noklood, 25 kg/m\u00b2', 'Lead of the ridge, 25 kg/m\u00b2', LEAD, folded([...RIDGE.toReversed().map(([x, y]) => [-x, y]), ...RIDGE], 2.4)],
    ['trotseerlood-30', 'Trotseerloodje', 'Lead patch over the nail', LEAD, [[-15, 0], [15, 0], [15, 2.4], [-15, 2.4]]],
    // One lies below every slate, up against the wall.
    ['indeklood-100x80', 'Indeklood, per rij leien', 'Lead soaker, one per row', LEAD, folded([[-100, 3.5], [-98, 0], [0, 0], [0, 80]], 2)],
    ['muurlood-140', 'Muurlood, 25 kg/m\u00b2', 'Wall lead, 25 kg/m\u00b2', LEAD, folded([[48, 9], [48, 3], [-2.4, 3], [-2.4, -64], [-8.6, -72], [-8.6, -138]], 2.4)],
    ['windveerloketten', 'Loodloketten over de windveer, per rij leien', 'Lead soakers over the barge board, one per row', LEAD, [[0, 0]], undefined, { regions: [0, 1, 2].map((i) => ({ material: LEAD, loops: [folded([[-100, 3.5 + 8 * i], [-98, 8 * i], [-2 * i, 8 * i], [-2 * i, 57 + 2 * i], [22 + 2 * i, 64 + 2 * i], [22 + 2 * i, 20], [27 + 2 * i, 14]], 2)] })) }],
    ['killood-150', 'Loodstrook langs de kil, 25 kg/m\u00b2', 'Lead strip along the valley, 25 kg/m\u00b2', LEAD, folded([[0, 2.2], [90, 2.2], [92, 3.6], [96, 3.6], [100, 0], [155, 0]], 2.4)],
  ]),
  shaped('kilgoot', 'Kilgoot', 'Valley gutter', ['Metalen kilgoot tussen twee dakvlakken, aan beide kanten met een felsrand die het water keert. Dikker getekend dan het is.', 'Metal valley between two slopes, with a welt on both sides that stops the water. Drawn thicker than it is.'], 'IfcCovering', [
    // The slopes of the section are 27 degrees; the origin lies on the boarding, in the middle.
    ['zink-300', 'Zinken kilgoot met felsranden', 'Zinc valley with welted edges', 'metaal-zink', folded(VALLEY, 2)],
  ]),
  shaped('loodprop', 'Loodprop', 'Lead plug', ['Prop die muurlood in de voeg klemt.', 'Plug that wedges wall lead in the joint.'], 'IfcDiscreteAccessory', [['lood-14', 'Loodprop', 'Lead plug', 'metaal-lood', [[0, 0], [16, 0], [16, 8], [0, 8]]]]),
];
