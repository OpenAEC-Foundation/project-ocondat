// Details for the inner walls, doors and screens of a hospital. Coordinates: in a plan the corridor lies
// below; in a section the storey floor is at y = 0. A single wall is 150 thick, with studs of 100 and two
// boards on either side; a double one is 155, with two rows of studs of 50.
//
// A junction with a frame is set up once, with the end of the wall at u = 0, the opening at u > 0 and the
// depth of the wall along v. `turn` puts it in place as a jamb, a head or a sill.
const W = 150;
const TILED = 'tegelwerk == 1';
const RATED = 'brandwerend == 1';
const PLAIN = 'brandwerend == 0';
/** How high things lie: the second storey, and the head of a door in it. */
const [STOREY, HEAD] = [3600, 5720];

/** Turns rows about the origin, mirrored first if asked, and moves them to `at`. */
const turn = (rows, { at = [0, 0], rot = 0, mirror = false } = {}) => rows.flat().filter(Boolean).map((r) => {
  const [c, s] = { 0: [1, 0], 90: [0, 1], 180: [-1, 0], 270: [0, -1] }[rot];
  const x = mirror ? -r.position[0] : r.position[0];
  const rotation = (((mirror ? -(r.rotation ?? 0) : (r.rotation ?? 0)) + rot) % 360 + 360) % 360;
  const { rotation: _, mirror: own = false, ...rest } = r;
  return { ...rest, position: [at[0] + x * c - r.position[1] * s, at[1] + x * s + r.position[1] * c], ...(rotation ? { rotation } : {}), ...(own !== mirror ? { mirror: true } : {}) };
});
const RIGHT = (x, y = 0) => ({ at: [x, y], mirror: true });
/** Above and below an opening: the depth of the wall runs to the right. */
const ABOVE = (x, y) => ({ at: [x, y], rot: 270 });
const BELOW = (x, y) => ({ at: [x, y], rot: 270, mirror: true });

const RATING = ['Brandwerendheid hoort bij het geheel van wand, kozijn, blad, glas, hang- en sluitwerk en bevestiging. Gebruik een combinatie met een testrapport of classificatie voor precies deze opbouw. De plaats van de opschuimende strips en de vulling van het kozijn is een voorbeeld.', 'Fire resistance belongs to the whole of wall, frame, leaf, glass, ironmongery and fixing. Use a combination with a test report or classification for exactly this build-up. The place of the intumescent strips and the filling of the frame are an example.'];
const CLOSER = ['Een brandwerende deur is zelfsluitend. In een gang waar bedden rijden staat zij meestal open op een kleefmagneet, die loslaat bij brandmelding.', 'A fire door closes by itself. In a corridor where beds pass it usually stands open on a holding magnet, which lets go when the fire alarm sounds.'];
const CLEAN = ['Kies in zorgruimten voor vlakke, dichte en gladde aansluitingen: naden en randen moeten schoon te maken zijn en bestand tegen desinfectiemiddel.', 'In care rooms choose flush, closed and smooth junctions: joints and edges have to be cleanable and resist disinfectant.'];
const SOUND = ['De profielen tegen vloer, wand en gevel liggen op een geluidsband en de naad is afgekit. De geluidwering van de wand volgt uit een meting van de leverancier; een kier of een doorlopende laag haalt die waarde omlaag.', 'The sections against floor, wall and facade lie on an acoustic strip and the joint is sealed. The sound insulation of the wall follows from a test by the supplier; a gap or a layer that runs on brings that value down.'];
const HEAVY = ['Naast en boven een deur staan verzwaarde stijlen van 2 mm die van vloer tot vloer lopen. Zet op plekken waar iets zwaars hangt, zoals een wastafel, een beugel of een schuifdeurrail, een houten plaat achter de beplating.', 'Beside a door stand heavy studs of 2 mm that run from floor to floor. Where something heavy hangs, such as a basin, a grab rail or a sliding door track, put a timber board behind the lining.'];
const WET = ['Breng achter de tegels een waterdichte laag aan, met band in de hoeken en rond doorvoeren. De gietvloer loopt met een holle plint tegen de wand omhoog, zodat er geen naad in de hoek zit.', 'Apply a waterproof coat behind the tiles, with tape in the corners and round penetrations. The poured floor turns up the wall with a coved skirting, so that there is no joint in the corner.'];
const FIXED = ['Klangen houden het stalen kozijn aan de verzwaarde stijl vast. Ze staan niet in deze doorsnede.', 'Clips hold the steel frame to the heavy stud. They are not in this section.'];
const TRACK = ['Rail, loopwagen en kap zijn vereenvoudigd. De leverancier geeft de maten, het toegestane deurgewicht en de ruimte voor onderhoud.', 'Track, carriage and cover are simplified. The supplier gives the sizes, the weight of door they carry and the room for maintenance.'];
const GAP = ['Hoe groot de kier onder een deur mag zijn, volgt uit de ventilatie en, bij een brandwerende deur, uit het testrapport.', 'How large the gap below a door may be follows from the ventilation and, for a fire door, from the test report.'];
const GLAZED = ['Kies letselveilig glas en maak een glasvlak naast een looproute herkenbaar met een markering.', 'Choose safety glass and make a pane beside a route recognisable with a marking.'];
const FACADE = ['De vliesgevel is een schema. Er is hier geen psi-waarde berekend: die hoort bij de gevel van de leverancier.', 'The curtain wall is a diagram. No psi value was calculated here: it belongs to the facade of the supplier.'];

export function hospital({ flat, up, line, level, OVER, UNDER, PEIL }) {
  const only = (when, rows) => rows.map((r) => ({ ...r, when }));
  /* Layers along u from a to b. `edges` can end the boards of a side elsewhere: [outer, inner] at v = 0 and at v = 150. */
  const layers = (a, b, rows) => rows.map(([group, ref, v, from = a, to = b]) => flat(group, ref, from, v, to - from));
  const WOOL = 'isolatielaag/glaswol-100';
  const [FIBRE, PLASTER] = ['plaat/gipsvezel-12-5', 'plaat/gipskarton-12-5'];
  const single = (a, b, studs = [], { low = [], high = [], core = [a, b] } = {}) => [
    ...layers(a, b, [['finish', FIBRE, 0, ...(low[0] ?? [])], ['board', PLASTER, 12.5, ...(low[1] ?? [])], ['insulation', WOOL, 25, ...core], ['board', PLASTER, 125, ...(high[1] ?? [])], ['finish', FIBRE, 137.5, ...(high[0] ?? [])]]),
    ...studs.map(([u, back]) => flat('board', 'metalstudprofiel/c-100', u, 25, null, back ? { mirror: true } : {})),
  ];
  const double = (a, b, studs = []) => [
    ...layers(a, b, [['finish', FIBRE, 0], ['board', PLASTER, 12.5], ['insulation', 'isolatielaag/glaswol-50', 25], ['insulation', 'isolatielaag/glaswol-50', 80], ['board', PLASTER, 130], ['finish', FIBRE, 142.5]]),
    ...studs.flatMap(([u, back]) => [25, 80].map((v) => flat('board', 'metalstudprofiel/c-50', u, v, null, back ? { mirror: true } : {}))),
  ];
  /** Screws through both boards into a stud, on either side. */
  const screws = (us, depth = W) => us.flatMap((u) => [flat('connector', 'schroef/snelbouwschroef-4x35', u, 0, null, { rotation: 90 }), flat('connector', 'schroef/snelbouwschroef-4x35', u, depth, null, { rotation: 270 })]);
  /** Tiles on the side v = 0, or on the far side with `depth`. */
  const tiles = (a, b, depth) => [flat('finish', 'wandtegel/keramiek-10', a, depth ?? -10, b - a, { when: TILED })];
  const kit = (u, v, L) => up('seal', 'strook/kit-5', u, v, L);
  /** The end of a wall beside a door. A head has a track in place of the heavy stud. */
  const end = (length, { head = false, studs } = {}) => [
    ...single(-length, 0, studs ?? (length > 420 ? [[-400, false]] : [])),
    head ? flat('board', 'metalstudprofiel/u-100', 0, 25, null, { rotation: 90 }) : flat('board', 'metalstudprofiel/ua-100', 0, 25, null, { mirror: true }), ...screws([-22]),
  ];
  const tiled = (length) => [...tiles(-length, -21), { ...kit(-21, -10, 10), when: TILED }];
  const filled = (u) => only(RATED, [up('board', PLASTER, u, 1, W - 2), up('board', PLASTER, u + 12.5, 1, W - 2)]);
  /** A pressed steel frame; `leaf` is how much of the door is drawn. */
  const steel = ({ leaf, k = 1 } = {}) => [
    flat('frame', 'stalenkozijn/sponning-150', 0, 0), ...filled(6),
    ...(leaf ? [flat('frame', 'binnendeurblad/vol-40', 42, 0, null, { values: { L: leaf, s: 50, k } }), flat('seal', 'opschuimstrip/3x20', 42, 10, null, { when: RATED }), flat('seal', 'tochtprofiel-doorsnede/kader-4', 53, 44, null, { rotation: 270 })] : []),
  ];
  /** A pane against the stop of a steel frame, from u on; `far` closes it at the other end as well. */
  const steelPane = (u, L, far) => [
    flat('glass', 'binnenglas/gelaagd-10', u + 6, 28, L - (far ? 12 : 6), { when: PLAIN }), flat('glass', 'binnenglas/brandwerend-16', u + 6, 22, L - (far ? 12 : 6), { when: RATED }),
    ...[u, ...(far ? [u + L - 20] : [])].flatMap((a) => [flat('frame', 'stalenglaslat/20x22', a, 0), flat('seal', 'strook/zwelband-6', a + (a === u ? 6 : 0), 38, 14), flat('seal', 'strook/zwelband-6', a + (a === u ? 6 : 0), 22, 14, { when: PLAIN })]),
  ];
  /** The joint between the end of a wall and a timber frame, with timber in the heavy stud and strips over it. */
  const packed = [flat('timber', 'binnenkozijnhout/vulhout-44x96', -46, 27), flat('seal', 'voegband/schuimband', 0, 25, 12, { values: { L: 12, d: 100 } }), flat('frame', 'binnenkozijnhout/afdeklat-12x40', 26, 0, null, { rotation: 180 }), flat('frame', 'binnenkozijnhout/afdeklat-12x40', -14, W)];
  const timber = (type) => [flat('frame', `binnenkozijnhout/${type}`, 12, 0)];
  const timberLeaf = (L, k = 1) => [flat('frame', 'binnendeurblad/vol-40', 53, 0, null, { values: { L, s: 50, k } }), flat('seal', 'opschuimstrip/3x20', 53, 10, null, { when: RATED }), flat('seal', 'tochtprofiel-doorsnede/kader-4', 59, 44, null, { rotation: 270 })];
  /** A pane in a rebate that starts at u. */
  const pane = (u, L, far) => [
    flat('glass', 'binnenglas/gelaagd-10', u + 5, 62, L - (far ? 10 : 5), { when: PLAIN }), flat('glass', 'binnenglas/brandwerend-16', u + 5, 56, L - (far ? 10 : 5), { when: RATED }),
    ...[u, ...(far ? [u + L - 17] : [])].flatMap((a) => [flat('frame', 'binnenkozijnhout/glaslat-17x50', a + (a === u ? 0 : 17), 0, null, a === u ? {} : { mirror: true }), ...[50, 72].map((v) => flat('seal', 'strook/zwelband-6', a + (a === u ? 5 : 0), v, 12)), flat('seal', 'strook/zwelband-6', a + (a === u ? 5 : 0), 56, 12, { when: PLAIN })]),
  ];

  /* The storey floor: its finish at y = 0, a screed of 50 and concrete. `wet` is where it is a poured floor. */
  const floor = (a, b, wet) => {
    const slab = flat('structure', 'betonlaag/vloer-200', a, wet === undefined ? -253 : -254, b - a);
    if (wet === undefined) return [flat('finish', 'vloerafwerking/linoleum-3', a, -3, b - a), flat('finish', 'dekvloer/zandcement-50', a, -53, b - a), slab];
    return [flat('finish', 'vloerafwerking/linoleum-3', a, -4, wet - a), flat('finish', 'vloerafwerking/gietvloer-4', wet, -4, b - wet), flat('finish', 'dekvloer/zandcement-50', a, -54, b - a), slab];
  };
  const AT_FLOOR = { levels: [PEIL('vloerafwerking-1'), OVER('betonlaag-1', 'ruwe vloer', 'bare floor')], datumAt: STOREY };
  const atHead = (component, nl = 'kozijn', en = 'frame') => ({ levels: [level('bottom', component, `ok. ${nl}`, `u/s ${en}`, { datum: true })], datumAt: HEAD });
  const PLAN = { plane: 'horizontal' };
  const THROUGH = (x, y0 = -30, y1 = W + 30) => [line('binnenwand', ['Binnenwand', 'Partition'], [x, y0], [x, y1])];
  const ACROSS = (y, x0 = -30, x1 = W + 30) => [line('binnenwand', ['Binnenwand', 'Partition'], [x0, y], [x1, y])];
  const TWICE = (from, to) => [line('dubbele-wand', ['Dubbele wand', 'Double wall'], from, to)];

  /* A sliding door in front of a wall: its leaf lies from v = -58 to -18. */
  const hung = (y) => [
    up('frame', 'binnendeurblad/vol-40', -58, y - 900, null, { values: { L: 900, s: 1, k: 50 } }), flat('connector', 'schuifdeurrail/enkel-40', -38, y), up('board', 'plaat/multiplex-18', -18, y + 14, 50), flat('cladding', 'schuifdeurkap/72x92', 0, y + 6, null, { mirror: true }),
    flat('connector', 'schroef/houtschroef-5x90', -18, y + 40, null, { rotation: 0 }),
  ];

  const LIST = [
    /* Walls */
    ['wand-vloer', 'Binnenwand op de vloer', 'Partition on the floor', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'inner-wall', frame: [-300, -190, 450, 480],
      text: ['Metalstudwand met dubbele beplating op de dekvloer, tussen twee droge ruimten.', 'Metal stud wall with double lining on the screed, between two dry rooms.'],
      parts: [...floor(-400, 550), flat('seal', 'strook/geluidsband-5', 25, 0, 100), flat('board', 'metalstudprofiel/u-100', 25, 5), ...turn(single(5, 600), { rot: 90, at: [W, 0] }), ...[0, 145].map((x) => up('seal', 'strook/kit-5', x, 0, 5)), flat('finish', 'wandplint/kunststof-100', W, 0), flat('finish', 'wandplint/kunststof-100', 0, 0, null, { mirror: true }), flat('connector', 'schroef/betonschroef-6x50', 75, 6, null, { rotation: 270 }), ...turn(screws([30]), { rot: 90, at: [W, 0] })],
      ...AT_FLOOR, buildUps: ACROSS(350), notes: [SOUND, CLEAN, ['Een wand op de dekvloer is later te verplaatsen. Voor meer geluidwering zet je hem op de ruwe vloer en stopt de dekvloer aan weerszijden.', 'A wall on the screed can be moved later. For better sound insulation it stands on the bare floor and the screed stops on either side.']],
    })],
    ['wand-vloer-nat', 'Binnenwand bij een natte ruimte', 'Partition beside a wet room', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'inner-wall', frame: [-300, -190, 450, 480],
      text: ['Links de gang met linoleum, rechts een badkamer met een gietvloer die met een holle plint tegen de wand omhoog loopt.', 'On the left the corridor with linoleum, on the right a bathroom with a poured floor that turns up the wall with a cove.'],
      parts: [...floor(-400, 550, 75), flat('seal', 'strook/geluidsband-5', 25, 0, 100), flat('board', 'metalstudprofiel/u-100', 25, 5), ...turn(single(5, 600), { rot: 90, at: [W, 0] }), ...[0, 145].map((x) => up('seal', 'strook/kit-5', x, 0, 5)), flat('finish', 'wandplint/gietvloer-hol-150', W, 0), flat('finish', 'wandplint/kunststof-100', 0, 0, null, { mirror: true }), up('finish', 'wandtegel/keramiek-10', W, 155, 445), flat('seal', 'strook/kit-5', W, 150, 10), flat('connector', 'schroef/betonschroef-6x50', 75, 6, null, { rotation: 270 }), ...turn(screws([30]), { rot: 90, at: [W, 0] })],
      ...AT_FLOOR, buildUps: ACROSS(350), notes: [WET, SOUND, ['Het afschot van de natte vloer, ongeveer 10 mm per meter naar de afvoer, is niet getekend.', 'The fall of the wet floor, about 10 mm per metre towards the outlet, is not drawn.']],
    })],
    ['wand-hoek', 'Hoek van een binnenwand', 'Corner of a partition', () => ({
      ...PLAN, breaks: ['left', 'top'], subject: 'inner-wall', frame: [-470, -80, 80, 470],
      text: ['Buitenhoek langs een gang, met een hoekbeschermer van roestvast staal.', 'External corner along a corridor, with a stainless steel corner guard.'],
      parts: [...single(-600, 0, [[-25, true]], { low: [[], [-600, -12.5]], high: [[-600, -137.5], [-600, -125]], core: [-600, -25] }), up('finish', FIBRE, -12.5, 12.5, 588), up('board', PLASTER, -25, 25, 575), up('insulation', WOOL, -125, 126, 474), up('board', PLASTER, -137.5, 137.5, 462.5), up('finish', FIBRE, -W, W, 450), flat('board', 'metalstudprofiel/c-100', -25, W, null, { rotation: 90 }), flat('cladding', 'hoekbeschermer/rvs-60', 0, 0, null, { mirror: true }), ...screws([-47]).slice(0, 1), flat('connector', 'schroef/snelbouwschroef-4x35', 0, 172, null, { rotation: 180 })],
      buildUps: THROUGH(-360), notes: [['De hoekbeschermer begint boven de plint en loopt tot ongeveer 1200 mm hoogte, of hoger waar bedden langskomen.', 'The corner guard starts above the skirting and runs up to about 1200 mm, or higher where beds pass.'], CLEAN],
    })],
    ['wand-t', 'Aansluiting van twee binnenwanden', 'Junction of two partitions', () => ({
      ...PLAN, breaks: ['left', 'right', 'top'], subject: 'inner-wall', frame: [-380, -80, 380, 480],
      text: ['Een dwarswand sluit aan op de doorgaande wand langs de gang. De beplating van de gangwand loopt door.', 'A cross wall meets the wall that runs along the corridor. The lining of the corridor wall runs on.'],
      parts: [...single(-500, 500, [[-52, false], [4, false]]), ...turn(single(5, 450, [[5, false]]), { rot: 90, at: [75, W] }), flat('seal', 'strook/geluidsband-5', -50, W, 100), ...[-75, 70].map((x) => up('seal', 'strook/kit-5', x, W, 5)), { ...flat('finish', 'wandtegel/keramiek-10', 85, W, 415), when: TILED }, { ...up('finish', 'wandtegel/keramiek-10', 75, 160, 440), when: TILED }, ...screws([-30, 26])],
      buildUps: THROUGH(-260), notes: [['Vraagt de dwarswand veel geluidwering, zoals tussen twee patiëntenkamers, onderbreek dan de beplating van de gangwand achter de aansluiting. Een doorlopende plaat geeft geluid langs de wand door.', 'If the cross wall needs much sound insulation, as between two patient rooms, interrupt the lining of the corridor wall behind the junction. A board that runs on carries sound past the wall.'], SOUND, WET],
    })],
    ['wand-beton', 'Binnenwand tegen een betonwand', 'Partition against a concrete wall', () => ({
      ...PLAN, breaks: ['right', 'top', 'bottom'], subject: 'inner-wall', frame: [-260, -230, 500, 380],
      text: ['Lichte scheidingswand tegen een betonnen stabiliteitswand of kern.', 'Light partition against a concrete stability wall or core.'],
      parts: [up('structure', 'betonlaag/wand-gestort-250', -250, -350, 850), up('seal', 'strook/geluidsband-5', 0, 25, 100), ...single(5, 600, [[5, false]]), kit(0, 0, 12.5), kit(0, 137.5, 12.5), flat('connector', 'schroef/betonschroef-6x50', 7, 75, null, { rotation: 180 }), ...screws([28])],
      buildUps: THROUGH(300), notes: [SOUND, ['Kan de betonwand of de vloer bewegen, geef de aansluiting dan ruimte: de platen staan los van het beton en de kitvoeg vangt de beweging op.', 'Where the concrete can move, leave room at the junction: the boards stand clear of the concrete and the sealant takes up the movement.']],
    })],
    ['wand-dubbel-beton', 'Dubbele wand tegen een beklede betonwand', 'Double wall against a lined concrete wall', () => ({
      ...PLAN, breaks: ['right', 'top', 'bottom'], subject: 'inner-wall', frame: [-260, -240, 520, 400],
      text: ['Wand met twee losse rijen stijlen, voor ruimten die veel geluidwering vragen. De bekleding van de betonwand stopt aan weerszijden.', 'Wall with two separate rows of studs, for rooms that need much sound insulation. The lining of the concrete wall stops on either side.'],
      parts: [up('structure', 'betonlaag/wand-gestort-250', -250, -350, 860), ...[25, 80].map((y) => up('seal', 'strook/geluidsband-5', 0, y, 50)), ...double(5, 620, [[5, false]]), ...screws([28], 155),
        ...[[-350, -5], [160, 510]].flatMap(([a, b]) => [up('insulation', 'isolatielaag/glaswol-50', 0, a, b - a), up('board', PLASTER, 50, a, b - a), up('finish', FIBRE, 62.5, a, b - a)]), ...[[-53, false], [208, true]].map(([y, back]) => flat('board', 'metalstudprofiel/c-50', 50, y, null, { rotation: 90, ...(back ? { mirror: true } : {}) })), flat('seal', 'strook/kit-5', 50, -5, 25), flat('seal', 'strook/kit-5', 50, 155, 25)],
      buildUps: TWICE([330, -30], [330, 185]), notes: [['De twee rijen stijlen raken elkaar nergens: ook niet via leidingen, dozen of vulhout. Anders gaat de winst van de dubbele wand verloren.', 'The two rows of studs touch nowhere, not through pipes, boxes or timber either. Otherwise the gain of the double wall is lost.'], SOUND],
    })],
    ['wand-gevelstijl', 'Binnenwand tegen een gevelstijl', 'Partition against a facade mullion', () => ({
      ...PLAN, breaks: ['left', 'right', 'top'], subject: 'inner-wall', frame: [-330, -190, 330, 480],
      text: ['De wand loopt voor het glas smaller uit, zodat hij past op de stijl van de vliesgevel.', 'In front of the glass the wall narrows, so that it fits the mullion of the curtain wall.'],
      parts: [flat('frame', 'vliesgevelstijl/60x150', 0, 0), flat('glass', 'isolatieglas/hr-plus-plus-24', -450, -138, 438), flat('glass', 'isolatieglas/hr-plus-plus-24', 12, -138, 438), flat('seal', 'strook/geluidsband-5', -25, 0, 50), flat('board', 'metalstudprofiel/c-50', 25, 5, null, { rotation: 90 }), up('insulation', 'isolatielaag/glaswol-50', -25, 5, 175), up('finish', FIBRE, -37.5, 5, 175), up('finish', FIBRE, 25, 5, 175), ...[-37.5, 32.5].map((x) => up('seal', 'strook/kit-5', x, 0, 5)), flat('board', 'metalstudprofiel/c-50', 25, 179, null, { rotation: 90, mirror: true }),
        ...turn(single(0, 420, [[0, false]]), { rot: 90, at: [75, 180] }), ...[[-75, 37.5], [37.5, 37.5]].map(([x, L]) => flat('finish', FIBRE, x, 167.5, L))],
      buildUps: ACROSS(380, -110, 110), notes: [['Het smalle deel houdt minder geluid tegen dan de wand zelf. Laat de leverancier van de gevel ook opgeven wat er door de stijl gaat; soms is vulling van de stijl nodig.', 'The narrow part stops less sound than the wall itself. Have the supplier of the facade state what passes through the mullion as well; sometimes the mullion has to be filled.'], SOUND, FACADE],
    })],
    ...[['wand-gevelpaneel', 'Binnenwand tegen een dicht gevelpaneel', 'Partition against a closed facade panel', false], ['wand-dubbel-gevel', 'Dubbele wand tegen een dicht gevelpaneel', 'Double wall against a closed facade panel', true]].map(([id, nl, en, twice]) => [id, nl, en, () => {
      const D = twice ? 155 : W;
      return {
        ...PLAN, breaks: ['left', 'right', 'top'], subject: 'inner-wall', frame: [-400, -190, 400, 430],
        text: twice ? ['De dubbele wand staat tussen twee gevelstijlen voor een dicht vak. De beplating van het vak is tussen de twee rijen stijlen onderbroken.', 'The double wall stands between two mullions in front of a closed bay. The lining of the bay is interrupted between the two rows of studs.'] : ['De wand staat tussen twee gevelstijlen voor een dicht, geïsoleerd vak, zodat hij niet op het glas uitkomt.', 'The wall stands between two mullions in front of a closed, insulated bay, so that it does not end on the glass.'],
        parts: [
          ...[-210, 210].map((x) => flat('frame', 'vliesgevelstijl/60x150', x, 0)), flat('glass', 'isolatieglas/hr-plus-plus-24', -520, -138, 298), flat('glass', 'isolatieglas/hr-plus-plus-24', 222, -138, 298), flat('cladding', 'plaat/gevelplaat-8', -198, -138, 396), flat('insulation', 'isolatielaag/steenwol-110', -180, -122, 360), flat('membrane', 'strook/zwelband-6', -198, -128, 396),
          ...(twice ? [[-180, -2.5], [2.5, 180]] : [[-180, 180]]).map(([a, b]) => flat('finish', FIBRE, a, -12.5, b - a)), ...(twice ? [-77.5, 80].flatMap((x, i) => [flat('seal', 'strook/geluidsband-5', i ? 2.5 : -52.5, 0, 50)]) : [flat('seal', 'strook/geluidsband-5', -50, 0, 100)]),
          ...turn(twice ? double(5, 550, [[5, false]]) : single(5, 550, [[5, false]]), { rot: 90, at: [D / 2, 0] }), ...[-D / 2, D / 2 - 5].map((x) => up('seal', 'strook/kit-5', x, 0, 5)),
        ],
        buildUps: twice ? TWICE([-110, 300], [110, 300]) : ACROSS(300, -110, 110), notes: [...(twice ? [['Houd de naad tussen de twee helften open tot aan de isolatie. Zo loopt er geen plaat door van de ene kamer naar de andere.', 'Keep the joint between the two halves open as far as the insulation. That way no board runs on from one room to the other.']] : []), SOUND, FACADE],
      };
    }]),
    ['kolom-deur', 'Beklede betonkolom naast een deur', 'Lined concrete column beside a door', () => ({
      ...PLAN, breaks: ['right'], subject: 'inner-wall', frame: [-560, -210, 330, 360],
      text: ['Een betonkolom staat in de lijn van de wand. De bekleding staat vrij van het beton; een kort stuk wand draagt het deurkozijn.', 'A concrete column stands in the line of the wall. The lining stands clear of the concrete; a short piece of wall carries the door frame.'],
      parts: [
        flat('structure', 'aangieting/beton', -470, -75, 0, { values: { L: 300, d: 300 } }),
        ...[[-75, 180, -420], [-75, 180, -220], [225, 0, -420], [225, 0, -220]].map(([y, rotation, x]) => flat('board', 'omegadoorsnede/27', x, y, null, rotation ? { rotation } : {})), ...[0, 150].map((y) => flat('board', 'omegadoorsnede/27', -470, y, null, { rotation: 90 })),
        flat('board', PLASTER, -522, -114.5, 404), flat('finish', FIBRE, -522, -127, 404), flat('board', PLASTER, -522, 252, 404), flat('finish', FIBRE, -522, 264.5, 404), up('board', PLASTER, -509.5, -102, 354), up('finish', FIBRE, -522, -102, 354),
        ...[[-102, 0], [W, 252]].flatMap(([a, b]) => [up('board', PLASTER, -143, a, b - a), up('finish', FIBRE, -130.5, a, b - a)]),
        up('seal', 'strook/geluidsband-5', -170, 25, 100), ...single(-165, 0, [[-165, false]]), flat('board', 'metalstudprofiel/ua-100', 0, 25, null, { mirror: true }), ...screws([-22]), ...steel({ leaf: 400 }),
      ],
      buildUps: [], notes: [RATING, FIXED, ['De bekleding is hier een afwerking. Moet zij de kolom ook tegen brand beschermen, dan volgen dikte en bevestiging uit de berekening van de constructeur en de leverancier.', 'The lining is a finish here. If it also has to protect the column against fire, its thickness and fixing follow from the calculation of the engineer and the supplier.']],
    })],
    ['wandbekleding-onder', 'Stootvaste wandbekleding, onderkant', 'Impact-resistant wall lining, foot', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'inner-wall', frame: [-280, -190, 420, 420],
      text: ['Voorzetwand voor een betonwand in een gang, met een plaat van HPL die tegen stoten kan.', 'Wall lining in front of a concrete wall in a corridor, with an HPL board that takes knocks.'],
      parts: [flat('structure', 'betonlaag/vloer-200', -400, -253, 950), up('structure', 'betonlaag/wand-gestort-250', -250, -53, 600), flat('finish', 'dekvloer/zandcement-50', 0, -53, 550), flat('finish', 'vloerafwerking/linoleum-3', 0, -3, 550), flat('seal', 'strook/geluidsband-5', 10, 0, 50), flat('board', 'metalstudprofiel/u-50', 10, 5), up('insulation', 'isolatielaag/glaswol-50', 10, 6, 540), up('board', PLASTER, 60, 5, 540), up('seal', 'strook/kit-5', 60, 0, 5), up('finish', 'plaat/hpl-spaan-13', 72.5, 105, 440), flat('finish', 'wandplint/kunststof-100', 72.5, 0), flat('connector', 'schroef/betonschroef-6x50', 35, 6, null, { rotation: 270 }), flat('connector', 'schroef/snelbouwschroef-4x35', 72.5, 30, null, { rotation: 180 })],
      levels: [PEIL('vloerafwerking-1'), OVER('betonlaag-1', 'ruwe vloer', 'bare floor')], datumAt: STOREY, buildUps: [line('voorzetwand', ['Voorzetwand', 'Wall lining'], [120, 300], [-251, 300])],
      notes: [['De HPL-plaat begint boven de plint, zodat er bij het dweilen geen water in de rand trekt. Werk de zijkanten van de plaat dicht af.', 'The HPL board starts above the skirting, so that no water soaks into its edge when the floor is mopped. Seal the edges of the board.'], CLEAN],
    })],
    ['wandbekleding-licht', 'Wandbekleding met indirect licht', 'Wall lining with indirect light', () => ({
      breaks: ['bottom', 'top'], subject: 'inner-wall', frame: [-280, -420, 260, 330],
      text: ['De bekleding stopt onder het plafond. Achter de rand schijnt een ledlijn langs de betonwand omhoog.', 'The lining stops below the ceiling. Behind its edge an LED line shines up along the concrete wall.'],
      parts: [up('structure', 'betonlaag/wand-gestort-250', -250, -550, 1050), up('insulation', 'isolatielaag/glaswol-50', 10, -550, 510), flat('board', 'metalstudprofiel/u-50', 60, -40, null, { rotation: 180 }), up('board', PLASTER, 60, -550, 520), up('finish', 'plaat/hpl-spaan-13', 72.5, -550, 610), flat('board', 'plaat/multiplex-18', 10, -40, 44), up('board', 'plaat/multiplex-18', 54.5, -30, 60), flat('connector', 'ledprofiel/30x20', 18, -20), flat('connector', 'schroef/houtschroef-5x40', 85.5, 15, null, { rotation: 180 })],
      levels: [level('top', 'plaat-2', 'bk. bekleding', 'top of lining', { datum: true })], datumAt: 5900, buildUps: [line('voorzetwand', ['Voorzetwand', 'Wall lining'], [120, -300], [-251, -300])],
      notes: [['Houd de rand hoog genoeg om de lichtbron niet te zien en laag genoeg om de goot schoon te maken. De voeding zit op een bereikbare plek.', 'Keep the edge high enough to hide the light source and low enough to clean the trough. The driver sits in a place that can be reached.'], CLEAN],
    })],
    /* Hinged doors in a steel frame */
    ['deur-staal-stijl', 'Deur in een stalen kozijn, stijl', 'Door in a steel frame, jamb', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', frame: [-380, -110, 360, 240],
      text: ['Vlakke deur in een gezet stalen kozijn om de kop van de wand. Kies of de wand betegeld is en of de deur brandwerend is.', 'Flush door in a pressed steel frame round the end of the wall. Choose whether the wall is tiled and whether the door is fire-resisting.'],
      parts: [...end(500), ...tiled(500), ...steel({ leaf: 450 })], defaults: { tegelwerk: 0 },
      buildUps: THROUGH(-250), notes: [FIXED, HEAVY, RATING, CLOSER],
    })],
    ['deur-staal-boven', 'Deur in een stalen kozijn, bovendorpel', 'Door in a steel frame, head', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-120, -340, 270, 380],
      text: ['Bovenkant van dezelfde deur. Boven de opening ligt een U-profiel tussen de verzwaarde stijlen.', 'Head of the same door. Above the opening a U track lies between the heavy studs.'],
      parts: turn([...end(500, { head: true }), ...tiled(500), ...steel({ leaf: 450 })], ABOVE(0, 0)), defaults: { tegelwerk: 0 },
      ...atHead('stalenkozijn-1'), buildUps: ACROSS(280), notes: [FIXED, RATING],
    })],
    ['deur-onder', 'Binnendeur, onderkant', 'Inner door, foot', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'opening', frame: [-250, -190, 350, 330],
      text: ['De vloer loopt onder de deur door. Een valdorpel zakt als de deur sluit en dicht de kier.', 'The floor runs on below the door. A drop seal comes down when the door closes and shuts the gap.'],
      parts: [...floor(-350, 450), up('frame', 'binnendeurblad/vol-40', 0, 6, null, { values: { L: 450, s: 50, k: 1 } }), flat('seal', 'valdorpel/alu-14x30', 13, 6)],
      ...AT_FLOOR, buildUps: [], notes: [GAP, ['Zonder dorpel rijden bedden, karren en rolstoelen er zonder schok overheen. Een valdorpel is nodig als de deur geluid of rook moet tegenhouden.', 'Without a threshold beds, trolleys and wheelchairs pass without a jolt. A drop seal is needed when the door has to stop sound or smoke.']],
    })],
    ['deur-staal-hoek', 'Deur naast een dwarswand', 'Door beside a cross wall', () => ({
      ...PLAN, breaks: ['left', 'right', 'top'], subject: 'opening', frame: [-470, -110, 360, 470],
      text: ['De deur staat vlak naast een dwarswand, zoals bij een badkamer in een patiëntenkamer. Een kort stuk wand houdt ruimte voor de deurkruk.', 'The door stands close to a cross wall, as at a bathroom in a patient room. A short piece of wall leaves room for the handle.'],
      parts: [...end(620, { studs: [[-290, false], [-234, false]] }), ...steel({ leaf: 450 }), ...turn(single(5, 450, [[5, false]]), { rot: 90, at: [-160, W] }), flat('seal', 'strook/geluidsband-5', -285, W, 100), ...[-310, -165].map((x) => up('seal', 'strook/kit-5', x, W, 5)), { ...up('finish', 'wandtegel/keramiek-10', -160, 160, 440), when: TILED }, { ...flat('finish', 'wandtegel/keramiek-10', -160, W, 139), when: TILED }, { ...kit(-21, W, 10), when: TILED }, ...screws([-268])],
      buildUps: THROUGH(-400), notes: [HEAVY, WET, RATING],
    })],
    ['deur-magneet', 'Brandwerende deur op een kleefmagneet', 'Fire door on a holding magnet', () => ({
      ...PLAN, breaks: ['left', 'right', 'bottom'], subject: 'opening', scale: 10, frame: [-1040, -430, 380, 230], rated: true,
      text: ['Deur dwars op de gang. In de open stand ligt het blad vlak langs de wand tegen een kleefmagneet. De open en de gesloten stand zijn allebei getekend.', 'Door across the corridor. When open, the leaf lies along the wall against a holding magnet. Both the open and the closed position are drawn.'],
      parts: [
        ...single(-1200, 500, [[-1000, false], [-800, false], [-400, false], [2, false], [148, true], [400, false]]), flat('timber', 'binnenkozijnhout/vulhout-44x96', 54, 27), ...screws([-780, 22, 128]),
        ...turn([flat('seal', 'voegband/schuimband', 0, 25, 12, { values: { L: 12, d: 100 } }), ...['deur-54x150'].flatMap(timber), ...timberLeaf(500), flat('frame', 'binnenkozijnhout/afdeklat-12x40', 0, 0, null, { rotation: 90 }), flat('frame', 'binnenkozijnhout/afdeklat-12x40', 0, W, null, { rotation: 90, mirror: true })], ABOVE(0, 0)),
        flat('frame', 'binnendeurblad/vol-40', -950, -88, null, { mark: ['deur in open stand', 'door when open'], values: { L: 930, s: 50, k: 50 } }), flat('connector', 'kleefmagneet-doorsnede/wand-60', -790, 0, null, { rotation: 180, mark: ['kleefmagneet', 'holding magnet'] }),
      ],
      buildUps: THROUGH(-600, -40), notes: [CLOSER, RATING, ['Een nis zo diep als het open deurblad houdt de gang op volle breedte vrij voor bedden.', 'A niche as deep as the open leaf keeps the full width of the corridor free for beds.']],
    })],
    ['deur-dubbel', 'Dubbele brandwerende deur, naald', 'Double fire door, meeting stiles', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', frame: [-330, -90, 330, 130], rated: true,
      text: ['De twee bladen van een gangdeur komen samen op een naald met aanslag.', 'The two leaves of a corridor door meet on a rebated stile.'],
      parts: [flat('frame', 'binnendeurblad/vol-40', -454, 0, null, { values: { L: 450, s: 1, k: 50 } }), flat('frame', 'binnendeurblad/vol-40', 4, 0, null, { values: { L: 450, s: 50, k: 1 } }), flat('frame', 'deurnaald/alu-40', 0, 0)],
      buildUps: [], notes: [CLOSER, RATING, ['Met een aanslag moet het ene blad altijd eerder sluiten dan het andere. Een sluitvolgorderegelaar zorgt daarvoor.', 'With a rebate one leaf always has to close before the other. A door selector takes care of that.']],
    })],
    /* Timber frames */
    ['deur-hout-sprong', 'Houten kozijn in een wandsprong', 'Timber frame in a step of the wall', () => ({
      ...PLAN, breaks: ['left', 'top'], subject: 'opening', frame: [-470, -80, 110, 700],
      text: ['De wand maakt een hoek en eindigt met een kort stuk op een houten deurkozijn. Zo ligt de deur terug uit de looproute.', 'The wall turns a corner and ends in a short piece on a timber door frame. That way the door lies back from the route.'],
      parts: [...single(-600, 0, [[-25, true]], { low: [[], [-600, -12.5]], high: [[-600, -137.5], [-600, -125]], core: [-600, -25] }), up('finish', FIBRE, -12.5, 12.5, 337.5), up('board', PLASTER, -25, 25, 325), up('insulation', WOOL, -125, 126, 224), up('board', PLASTER, -137.5, 137.5, 212.5), up('finish', FIBRE, -W, W, 200), flat('board', 'metalstudprofiel/c-100', -25, W, null, { rotation: 90 }), flat('cladding', 'hoekbeschermer/rvs-60', 0, 0, null, { mirror: true }),
        ...turn([flat('board', 'metalstudprofiel/ua-100', 0, 25, null, { mirror: true }), ...packed, ...timber('deur-54x150'), ...timberLeaf(420)], { rot: 90, at: [0, 350] })],
      buildUps: THROUGH(-360), notes: [HEAVY, RATING, CLEAN],
    })],
    ['pui-hout-stijl', 'Houten binnenpui met deur en glas', 'Timber screen with door and glass', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', scale: 10, frame: [-190, -140, 1700, 290],
      text: ['Horizontale doorsnede over een deur met een glasvlak ernaast, tussen twee wanden.', 'Horizontal section through a door with a pane beside it, between two walls.'],
      parts: [...end(400), ...packed, ...timber('deur-54x150'), ...timberLeaf(879, 50), flat('seal', 'opschuimstrip/3x20', 929, 10, null, { when: RATED }), flat('frame', 'binnenkozijnhout/tussenstijl-90x150', 919, 0), flat('seal', 'tochtprofiel-doorsnede/kader-4', 928, 44, null, { rotation: 270 }), ...pane(992, 459, true), ...turn([...end(400), ...packed, ...timber('glas-54x150')], RIGHT(1500))],
      buildUps: THROUGH(-120), notes: [GLAZED, RATING, HEAVY],
    })],
    ['pui-hout-boven', 'Houten binnenpui, bovendorpel met glas', 'Timber screen, head with glass', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-120, -340, 270, 380],
      text: ['Bovenkant van het glasvlak. De wand erboven rust op een U-profiel tussen de verzwaarde stijlen.', 'Top of the pane. The wall above rests on a U track between the heavy studs.'],
      parts: turn([...end(500, { head: true }), ...packed, ...timber('glas-54x150'), ...pane(49, 420)], ABOVE(0, 0)),
      ...atHead('binnenkozijnhout-4'), buildUps: ACROSS(280), notes: [GLAZED, RATING],
    })],
    ['pui-hout-onder', 'Houten binnenpui, onderdorpel met glas', 'Timber screen, sill with glass', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'opening', frame: [-250, -190, 400, 330],
      text: ['Het glasvlak staat op een onderdorpel, die met afdichtband op de vloer staat.', 'The pane stands on a sill, which stands on the floor with a sealing strip.'],
      parts: [...floor(-350, 500), ...turn([...timber('glas-54x150').map((r) => ({ ...r, position: [10, 0] })), ...pane(47, 420), ...[20, 110].map((v) => up('seal', 'strook/afdichtband-10', 0, v, 20))], BELOW(0, 0)), flat('connector', 'schroef/houtschroef-5x90', 75, 47, null, { rotation: 270 })],
      ...AT_FLOOR, buildUps: [], notes: [GLAZED, RATING, ['In een gang met veel verkeer beschermt een hogere, dichte onderdorpel of een stootrand het glas.', 'In a busy corridor a higher, solid sill or a bumper rail protects the glass.']],
    })],
    ['pui-hout-koppel', 'Koppeling van twee houten puien', 'Joint between two timber screens', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', frame: [-330, -100, 330, 230],
      text: ['Twee kozijnen staan met de rug tegen elkaar, met een afdichtband in de naad en een afdeklat aan beide kanten.', 'Two frames stand back to back, with a sealing strip in the joint and a cover strip on both sides.'],
      parts: [...[RIGHT(7), { at: [-7, 0] }].flatMap((where) => turn([...timber('glas-54x150'), ...pane(49, 350)], where)), ...[25, 105].map((y) => up('seal', 'strook/afdichtband-10', -5, y, 20)), flat('frame', 'binnenkozijnhout/afdeklat-12x40', 20, 0, null, { rotation: 180 }), flat('frame', 'binnenkozijnhout/afdeklat-12x40', -20, W), flat('connector', 'schroef/houtschroef-5x90', -42, 90, null, { rotation: 0 })],
      buildUps: [], notes: [GLAZED, RATING, ['Is een van de puien er al, neem dan zijn diepte en profilering over en laat de brandwerendheid van de koppeling beoordelen.', 'If one of the screens is already there, take over its depth and profile and have the fire resistance of the joint assessed.']],
    })],
    ['pui-hout-beton', 'Houten binnenpui onder een betonbalk', 'Timber screen below a concrete beam', () => ({
      breaks: ['bottom', 'top'], subject: 'opening', frame: [-150, -330, 300, 330],
      text: ['De pui loopt door tot tegen de betonbalk. De naad vangt de doorbuiging van de balk op.', 'The screen runs up to the concrete beam. The joint takes up the deflection of the beam.'],
      parts: [flat('structure', 'aangieting/beton', -50, 0, 0, { values: { L: 250, d: 450 } }), ...turn([flat('insulation', 'isolatielaag/steenwol-70', 0, 40, 20), ...timber('glas-54x150').map((r) => ({ ...r, position: [20, 0] })), ...pane(57, 420)], ABOVE(0, 0)), flat('seal', 'kitvoeg/20', 0, -20), flat('seal', 'kitvoeg/20', W, -20, null, { mirror: true })],
      ...atHead('binnenkozijnhout-1'), buildUps: [], notes: [['De voeg van 20 mm is een voorbeeld. De constructeur geeft op hoeveel de balk nog doorbuigt nadat de pui staat.', 'The joint of 20 mm is an example. The engineer states how much the beam still deflects once the screen is in place.'], GLAZED, RATING],
    })],
    ['pendeldeur', 'Pendeldeur in een houten kozijn', 'Double-swing door in a timber frame', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', frame: [-330, -100, 360, 240],
      text: ['De deur draait naar twee kanten en hangt midden in een kozijn zonder sponning.', 'The door swings both ways and hangs in the middle of a frame without a rebate.'],
      parts: [...end(500), ...packed, ...timber('vlak-54x150'), flat('frame', 'binnendeurblad/vol-40', 72, 55, null, { values: { L: 420, s: 50, k: 1 } }), flat('seal', 'opschuimstrip/3x20', 72, 65, null, { when: RATED }), flat('seal', 'tochtprofiel-doorsnede/kader-4', 66, 75)],
      buildUps: THROUGH(-220), notes: [['De deur draait op een vloerveer of een veer in de bovendorpel. Zet er een ruit in, zodat mensen elkaar aan de andere kant zien.', 'The door turns on a floor spring or a spring in the head. Put a pane in it, so that people see each other on the other side.'], RATING],
    })],
    /* Steel screens */
    ['pui-staal-stijl', 'Stalen binnenpui met deur en glas', 'Steel screen with door and glass', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', scale: 10, frame: [-190, -120, 1700, 270],
      text: ['Horizontale doorsnede over een deur met een glasvlak ernaast in één stalen kozijn.', 'Horizontal section through a door with a pane beside it in one steel frame.'],
      parts: [...end(400), ...steel({ leaf: 888, k: 50 }), flat('seal', 'opschuimstrip/3x20', 927, 10, null, { when: RATED }), flat('frame', 'stalenkozijn/tussenstijl-150', 959, 0), ...filled(947), flat('seal', 'tochtprofiel-doorsnede/kader-4', 921, 44, null, { rotation: 270 }), ...steelPane(984, 478, true), ...turn([...end(400), ...steel()], RIGHT(1500))],
      buildUps: THROUGH(-120), notes: [GLAZED, RATING, FIXED],
    })],
    ['pui-staal-boven', 'Stalen binnenpui, bovendorpel met glas', 'Steel screen, head with glass', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-120, -340, 270, 380],
      text: ['Bovenkant van het glasvlak in het stalen kozijn, met een losse glaslat.', 'Top of the pane in the steel frame, with a loose bead.'],
      parts: turn([...end(500, { head: true }), ...steel(), ...steelPane(38, 420)], ABOVE(0, 0)),
      ...atHead('stalenkozijn-1'), buildUps: ACROSS(280), notes: [GLAZED, RATING, FIXED],
    })],
    ['pui-staal-onder', 'Stalen binnenpui, onderdorpel met glas', 'Steel screen, sill with glass', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'opening', frame: [-250, -190, 400, 330],
      text: ['De stalen onderdorpel staat met twee afdichtbanden op de vloer.', 'The steel sill stands on the floor with two sealing strips.'],
      parts: [...floor(-350, 500), ...turn([...steel(), ...steelPane(38, 420)].map((r) => ({ ...r, position: [r.position[0] + 15, r.position[1]] })), BELOW(0, 0)), flat('board', 'metalstudprofiel/u-100', 25, 0), ...[-8, 138].map((x) => flat('seal', 'strook/kit-5', x, 0, 20))],
      ...AT_FLOOR, buildUps: [], notes: [GLAZED, RATING, CLEAN],
    })],
    /* Sliding doors */
    ['schuifdeur-in-wand', 'Schuifdeur in de wand', 'Sliding door in the wall', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', scale: 10, frame: [-190, -120, 1330, 270],
      text: ['De deur schuift in een kast in de wand. Rechts is de wand hol; de beplating zit daar op vlakke stalen regels.', 'The door slides into a pocket in the wall. On the right the wall is hollow; its lining is fixed to flat steel rails.'],
      parts: [
        ...end(400), flat('frame', 'stalenkozijn/vlak-150', 0, 0), flat('seal', 'tochtprofiel-doorsnede/kader-4', 38, 75), flat('frame', 'binnendeurblad/vol-40', 42, 55, null, { values: { L: 888, s: 50, k: 50 } }),
        ...layers(876, 1500, [['finish', FIBRE, 0], ['board', PLASTER, 12.5], ['board', PLASTER, 125], ['finish', FIBRE, 137.5]]), flat('frame', 'stalenkozijn/schuifkast-25', 876, 0, null, { mirror: true }), flat('frame', 'stalenkozijn/schuifkast-25', 876, W, null, { rotation: 180 }),
      ],
      buildUps: THROUGH(-120), notes: [['Leidingen, dozen en zware beugels kunnen niet in de kast. Zorg dat de deur eruit kan voor onderhoud.', 'Pipes, boxes and heavy grab rails cannot go in the pocket. Make sure the door can be taken out for maintenance.'], FIXED, CLEAN],
    })],
    ['schuifdeur-in-wand-boven', 'Schuifdeur in de wand, bovenkant', 'Sliding door in the wall, head', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-120, -360, 270, 380],
      text: ['De rail ligt in het hart van de wand. Twee losse kapjes maken de rail bereikbaar.', 'The track lies in the middle of the wall. Two loose strips make the track accessible.'],
      parts: [...turn(end(500, { head: true }), ABOVE(0, 0)), flat('timber', 'houten-deel/38x89', 119.5, -38, null, { rotation: 90 }), flat('connector', 'schuifdeurrail/enkel-40', 75, -96), up('frame', 'binnendeurblad/vol-40', 55, -546, null, { values: { L: 450, s: 1, k: 50 } }), ...[[0, false], [W, true]].map(([x, back]) => flat('frame', 'stalenkozijn/raillat-110', x, 0, null, back ? { mirror: true } : {}))],
      ...atHead('stalenkozijn-1', 'kap', 'strip'), buildUps: ACROSS(280), notes: [TRACK, HEAVY],
    })],
    ['schuifdeur-voor-wand', 'Schuifdeur voor de wand', 'Sliding door in front of the wall', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', scale: 10, frame: [-240, -170, 1130, 270],
      text: ['De deur hangt aan de gangzijde voor de opening en valt aan beide kanten over het kozijn.', 'The door hangs in front of the opening on the corridor side and laps the frame on both sides.'],
      parts: [...end(400), { ...flat('finish', 'wandtegel/keramiek-10', -400, W, 379), when: TILED }, { ...kit(-21, W, 10), when: TILED }, flat('frame', 'stalenkozijn/vlak-150', 0, 0), ...turn([...end(400), { ...flat('finish', 'wandtegel/keramiek-10', -400, W, 379), when: TILED }, { ...kit(-21, W, 10), when: TILED }, flat('frame', 'stalenkozijn/vlak-150', 0, 0)], RIGHT(976)), flat('frame', 'binnendeurblad/vol-40', -10, -58, null, { values: { L: 996, s: 50, k: 50 } })],
      buildUps: THROUGH(-120), notes: [['De ruimte tussen deur en wand laat lucht en geluid door. Voor een badkamer is dat meestal goed; voor een spreekkamer is een draaideur beter.', 'The room between door and wall lets air and sound pass. For a bathroom that is usually fine; for a consulting room a hinged door is better.'], FIXED, WET],
    })],
    ['schuifdeur-voor-wand-boven', 'Schuifdeur voor de wand, bovenkant', 'Sliding door in front of the wall, head', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-190, -340, 270, 380],
      text: ['De rail zit door de beplating heen op een houten plaat in de wand, onder een afneembare kap.', 'The track is fixed through the lining to a timber board in the wall, below a removable cover.'],
      parts: [...turn([...end(500, { head: true }), { ...flat('finish', 'wandtegel/keramiek-10', -500, W, 479), when: TILED }, { ...kit(-21, W, 10), when: TILED }, flat('frame', 'stalenkozijn/vlak-150', 0, 0)], ABOVE(0, 0)), up('board', 'plaat/multiplex-18', 25, 42, 130), ...hung(18)],
      ...atHead('stalenkozijn-1'), buildUps: ACROSS(280), notes: [TRACK, HEAVY, WET],
    })],
    ['schuifdeur-dorpel', 'Schuifdeur bij een natte ruimte, dorpel', 'Sliding door at a wet room, threshold', () => ({
      breaks: ['left', 'right', 'top', 'bottom'], subject: 'opening', frame: [-300, -190, 450, 300],
      text: ['Een lage dorpel van kunststeen houdt het water in de badkamer. De deur hangt aan de droge kant.', 'A low cast stone threshold keeps the water in the bathroom. The door hangs on the dry side.'],
      parts: [flat('finish', 'vloerafwerking/linoleum-3', -400, -3, 400), flat('finish', 'dekvloer/zandcement-50', -400, -53, 400), flat('structure', 'betonlaag/vloer-200', -400, -253, 950), flat('finish', 'binnendorpel/kunststeen-150', 0, -53), flat('finish', 'dekvloer/zandcement-40', W, -53, 400), flat('finish', 'vloerafwerking/gietvloer-4', W, -13, 400), up('frame', 'binnendeurblad/vol-40', -58, 8, null, { values: { L: 400, s: 50, k: 1 } }), flat('connector', 'vloergeleider/t-24', -38, 0)],
      levels: [PEIL('vloerafwerking-1'), OVER('binnendorpel-1', 'dorpel', 'threshold'), OVER('betonlaag-1', 'ruwe vloer', 'bare floor')], datumAt: STOREY, buildUps: [],
      notes: [['De dorpel steekt aan de droge kant 10 mm boven de vloer uit. Voor rolstoelen en bedden is 20 mm het uiterste; lager rijdt beter.', 'The threshold stands 10 mm above the floor on the dry side. For wheelchairs and beds 20 mm is the limit; lower is easier to cross.'], ['Het afschot van de natte vloer, ongeveer 10 mm per meter naar de afvoer, is niet getekend. De waterdichte laag loopt tegen de dorpel omhoog.', 'The fall of the wet floor, about 10 mm per metre towards the outlet, is not drawn. The waterproof coat turns up against the threshold.'], GAP],
    })],
    ['schuifdeur-dubbele-wand', 'Schuifdeur voor een dubbele wand', 'Sliding door in front of a double wall', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', scale: 10, frame: [-240, -170, 1130, 275],
      text: ['Zelfde deur voor een wand met twee losse rijen stijlen. Alleen het kozijn verbindt de twee helften.', 'The same door in front of a wall with two separate rows of studs. Only the frame links the two halves.'],
      parts: [{}, RIGHT(976)].flatMap((where) => turn([...double(-400, 0), ...[25, 80].map((v) => flat('board', 'metalstudprofiel/ua-50', 0, v, null, { mirror: true })), ...screws([-22], 155), flat('frame', 'stalenkozijn/vlak-155', 0, 0)], where)).concat([flat('frame', 'binnendeurblad/vol-40', -10, -58, null, { values: { L: 996, s: 50, k: 50 } })]),
      buildUps: TWICE([-120, -30], [-120, 185]), notes: [['Een kozijn uit één stuk koppelt de twee helften van de wand. Vraagt de deur zelf ook veel geluidwering, kies dan een kozijn met een onderbreking.', 'A frame in one piece links the two halves of the wall. If the door itself needs much sound insulation as well, choose a frame with a break in it.'], FIXED],
    })],
    ['schuifdeur-dubbele-wand-boven', 'Schuifdeur voor een dubbele wand, bovenkant', 'Sliding door in front of a double wall, head', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-190, -340, 275, 380],
      text: ['De rail hangt aan één helft van de dubbele wand, op een houten plaat achter de beplating.', 'The track hangs on one half of the double wall, on a timber board behind the lining.'],
      parts: [...turn([...double(-500, 0), ...[25, 80].map((v) => flat('board', 'metalstudprofiel/u-50', 0, v, null, { rotation: 90 })), ...screws([-22], 155), flat('frame', 'stalenkozijn/vlak-155', 0, 0)], ABOVE(0, 0)), up('board', 'plaat/multiplex-18', 25, 42, 130), ...hung(18)],
      ...atHead('stalenkozijn-1'), buildUps: TWICE([-30, 280], [185, 280]), notes: [TRACK, HEAVY],
    })],
    ['schuifdeur-dubbel', 'Twee schuifdeuren achter elkaar', 'Two sliding doors behind each other', () => ({
      ...PLAN, breaks: ['left', 'right'], subject: 'opening', scale: 10, frame: [-190, -120, 1890, 270],
      text: ['Twee bladen schuiven langs elkaar binnen de dikte van de wand, zoals bij een kast of een omkleedruimte.', 'Two leaves slide past each other within the thickness of the wall, as at a cupboard or a changing room.'],
      parts: [...end(400), flat('frame', 'stalenkozijn/vlak-150', 0, 0), ...turn([...end(400), flat('frame', 'stalenkozijn/vlak-150', 0, 0)], RIGHT(1700)), flat('frame', 'binnendeurblad/vol-40', 40, 20, null, { values: { L: 840, s: 50, k: 50 } }), flat('frame', 'binnendeurblad/vol-40', 820, 80, null, { values: { L: 840, s: 50, k: 50 } })],
      buildUps: THROUGH(-120), notes: [['Er is altijd maar de helft van de opening vrij. Gebruik deze oplossing niet in een vluchtroute.', 'Only half of the opening is ever free. Do not use this solution in an escape route.'], FIXED],
    })],
    ['schuifdeur-dubbel-boven', 'Twee schuifdeuren achter elkaar, bovenkant', 'Two sliding doors behind each other, head', () => ({
      breaks: ['top', 'bottom'], subject: 'opening', frame: [-120, -380, 270, 380],
      text: ['Twee rails naast elkaar onder het vlakke stalen kozijn.', 'Two tracks side by side below the plain steel frame.'],
      parts: [...turn([...end(500, { head: true }), flat('frame', 'stalenkozijn/vlak-150', 0, 0)], ABOVE(0, 0)), ...[40, 100].flatMap((x) => [flat('connector', 'schuifdeurrail/enkel-40', x, -96), up('frame', 'binnendeurblad/vol-40', x - 20, -546, null, { values: { L: 450, s: 1, k: 50 } })])],
      ...atHead('stalenkozijn-1'), buildUps: ACROSS(280), notes: [TRACK, HEAVY],
    })],
    /* Reception desk */
    ['balie-stijl', 'Balieopening, stijl tegen een kolom', 'Desk opening, post against a column', () => ({
      ...PLAN, breaks: ['right'], subject: 'opening', frame: [-350, -110, 400, 330], rated: true,
      text: ['Zijkant van een balie die bij brand dichtgaat met een rolscherm. De geleider zit op de houten stijl.', 'Side of a desk that a fire shutter closes in a fire. The guide is fixed to the timber post.'],
      parts: [flat('structure', 'aangieting/beton', -300, -50, 0, { values: { L: 300, d: 300 } }), up('insulation', 'isolatielaag/steenwol-20', 0, 34, 82), flat('seal', 'kitvoeg/20', 20, 0, null, { rotation: 90 }), flat('seal', 'kitvoeg/20', 0, W, null, { rotation: 270 }), flat('frame', 'binnenkozijnhout/vlak-54x150', 20, 0), flat('frame', 'rolschermprofiel/geleider-60x40', 22, W), flat('frame', 'rolschermdoek/glasweefsel-2', 40, 169, 460), flat('connector', 'schroef/houtschroef-5x40', 40, 152, null, { rotation: 270 })],
      buildUps: [], notes: [['Het rolscherm, de geleiders en de aansluiting op beton en hout horen samen in één testrapport of beoordeling. Vaak is achter de geleider een brandwerende strook nodig.', 'The shutter, its guides and the junction with concrete and timber belong together in one test report or assessment. Often a fire-resisting strip is needed behind the guide.'], CLEAN],
    })],
    ['balie-blad', 'Balieblad op een lage wand', 'Desk top on a low wall', () => ({
      breaks: ['bottom'], subject: 'opening', frame: [-400, 640, 260, 1330], rated: true,
      text: ['Het blad ligt op een lage metalstudwand en steekt aan de kant van de bezoeker uit. Het rolscherm loopt achter het blad langs tot op de vloer.', 'The top lies on a low metal stud wall and stands out on the side of the visitor. The shutter passes behind the top down to the floor.'],
      parts: [...turn([...single(0, 600), flat('board', 'metalstudprofiel/u-100', 0, 25, null, { rotation: 270, mirror: true })], ABOVE(0, 1000)), flat('frame', 'balieblad/mdf-500x40', -100, 1040), up('frame', 'rolschermdoek/glasweefsel-2', 170, 500, 900), flat('connector', 'schroef/houtschroef-5x40', 75, 997, null, { rotation: 90 })],
      levels: [level('top', 'balieblad-1', 'bk. blad', 'top of desk', { datum: true })], datumAt: STOREY + 1040, buildUps: ACROSS(780),
      notes: [['Een deel van de balie op ongeveer 750 mm hoogte met beenruimte eronder is bruikbaar vanuit een rolstoel.', 'A part of the desk at about 750 mm high with leg room below can be used from a wheelchair.'], ['Houd de baan van het scherm altijd vrij: er mag niets op of achter het blad staan dat het scherm tegenhoudt.', 'Always keep the path of the shutter clear: nothing on or behind the top may stop it.']],
    })],
    ['balie-rolscherm', 'Brandwerend rolscherm boven de balie', 'Fire shutter above the desk', () => ({
      breaks: ['top', 'bottom', 'left', 'right'], subject: 'opening', frame: [-220, -260, 480, 560], rated: true,
      text: ['De kast van het rolscherm hangt achter de wand boven de balie, tegen de verdiepingsvloer aan afgewerkt.', 'The casing of the shutter hangs behind the wall above the desk, which is finished against the storey floor.'],
      parts: [flat('structure', 'betonlaag/vloer-200', -350, 420, 950), ...turn([...single(-405, 0), flat('board', 'metalstudprofiel/u-100', 0, 25, null, { rotation: 90 })], ABOVE(0, 0)), flat('board', 'metalstudprofiel/u-100', 125, 420, null, { rotation: 180 }), flat('seal', 'voegband/schuimband', 0, 405, 25, { values: { L: 25, d: 15 } }), flat('seal', 'voegband/schuimband', 125, 405, 25, { values: { L: 25, d: 15 } }), flat('frame', 'plaat/multiplex-18', 0, -18, W), up('board', 'plaat/multiplex-18', 107, 40, 150), flat('frame', 'rolschermkast/180x180', W, 190), up('frame', 'rolschermdoek/glasweefsel-2', 170, -350, 380), flat('connector', 'schroef/houtschroef-5x60', 153, 160, null, { rotation: 180 }), flat('connector', 'schroef/houtschroef-5x60', 153, 60, null, { rotation: 180 })],
      levels: [level('bottom', 'plaat-5', 'ok. opening', 'u/s opening', { datum: true })], datumAt: STOREY + 2300, buildUps: [],
      notes: [['De naad onder de verdiepingsvloer vangt de doorbuiging op en is brandwerend gevuld volgens het testrapport van de wand.', 'The joint below the storey floor takes up its deflection and has a fire-resisting filling by the test report of the wall.'], ['Het scherm sluit bij brandmelding, ook zonder stroom. Zorg voor een luik om de motor te bereiken en test het scherm regelmatig.', 'The shutter closes when the fire alarm sounds, without power as well. Provide a hatch to reach its motor and test it regularly.']],
    })],
  ];
  return LIST.map(([id, nl, en, make], i) => {
    const { rated, ...made } = make();
    const notes = rated ? made.notes : made.parts.some((p) => p.when === RATED) || !made.notes.includes(RATING) ? made.notes : made.notes.filter((n) => n !== RATING && n !== CLOSER);
    return { own: true, id: `ziekenhuis-${id}`, place: `ziekenhuis-${id}`, number: `Z-${String(i + 1).padStart(2, '0')}`, systems: [{ system: 'ziekenhuis' }], names: [nl, en], ...made, notes };
  });
}
