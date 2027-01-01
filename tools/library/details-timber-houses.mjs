// The places of a terraced house in timber frame and in CLT, with a brick facade. The house
// keeps its lines: the floor lies at 790 above the origin of a storey, the cavity starts at
// x = 970 and the brickwork at 1010, as in the masonry details.
export const timberHouses = (kit) => ['hsb', 'clt'].flatMap((system) => houseOf(system, kit));

const W = 1600;
/** The nth part of a family in a detail; levels name their parts this way. Without one the check of the library reports the level. */
const nth = (parts, wanted, group) => { const folder = wanted.split('/')[0]; const list = parts.filter((p) => p.ref.startsWith(`${folder}/`)); const at = list.findIndex((p) => p.ref.startsWith(wanted) && (!group || p.group === group)); return `${folder}-${at + 1}`; };

function houseOf(system, kit) {
  const { cores, flat, up, deep, tape, tapeFlat, foil, foilFlat, across, line, zone, level, OVER, UNDER, PEIL, RAW, GRADE, AIR, BEAM, SLAB, footing, cageSizes, beyond, reveal, revealFlat, WINDOW, OPENING, tie, AT_NIBS, screw, fixed, bolted, DOWN, LEFT, RIGHT, INSIDE, OUTSIDE, NOTES } = kit;
  const { MASONRY: OWN, TIES: CAVITY_TIES, STRIP, FOOT, DRAINED, ROOFED, LATER, FLOATING, FLOAT, CHOICES, LOWER, CAVITY, FOOTED, weep, brick, slab, floating, foot, slope, flatRoof, tiled, verge, joists, HEAD, lowered } = kit.house;
  const H = system === 'hsb';
  const TIES = H ? [`${CAVITY_TIES[0]} In een HSB-wand zitten ze met schroefdraad in de stijlen.`, `${CAVITY_TIES[1]} In a timber-frame wall they are screwed into the studs.`] : CAVITY_TIES;
  const pick = (hsb, clt) => (H ? hsb : clt);
  const SCREED = CHOICES.dekvloer;
  const SPLIT = [60, 60, 80, 100];

  /* The outer wall. Timber frame: gypsum, OSB, studs with glass wool, sheathing. CLT: gypsum, panel, glass wool. */
  /** Structural inner face, and the face of the gypsum. A gable that bears is 120 of CLT. */
  const bare = (d = 100) => pick(714, 800 - d);
  const room = (d = 100) => bare(d) - 12.5;
  const WALL = pick({ by: 'gevelisolatie', axis: 'x', at: 843 }, CAVITY());
  const THICK = pick({ gevelisolatie: [235, 185, 235, 285, 300] }, { spouwisolatie: CHOICES.spouwisolatie });
  const gypsum = (x, y, L) => up('finish', 'plaat/gips-12-5', x, y, L);
  /** Stands on the bare floor, whatever lies below the screed beside it. */
  const rooted = (rows) => rows.map((r) => ({ ...r, free: { y: { stay: 'zwevend' } } }));
  const plate = (y, x = 726) => up('timber', 'houten-deel/38x235', x, y);
  /** The inner leaf from y0 to y1, its gypsum from g0 to g1. A timber frame gets a rail at an end that is not cut off. */
  const wall = (y0, y1, { d = 100, g0 = y0, g1 = y1, foot: low = true, head = true } = {}) => (low && !head ? rooted : (rows) => rows)(pick([
    ...(low ? [plate(y0)] : []), ...(head ? [plate(y1 - 38)] : []), up('insulation', 'isolatielaag/glaswol-235', 726, y0 + (low ? 38 : 0), y1 - y0 - (low ? 38 : 0) - (head ? 38 : 0)),
    up('board', 'plaat/osb-12', 714, y0, y1 - y0), foil(INSIDE, 726, y0, y1 - y0), gypsum(701.5, g0, g1 - g0),
  ], [up('structure', `clt-paneel/clt-${d}-5s`, 800 - d, y0, y1 - y0), gypsum(room(d), g0, g1 - g0)]));
  /** What runs on in front of the floors. */
  const skin = (y0, y1) => [...pick([up('board', 'plaat/multiplex-9', 961, y0, y1 - y0)], [up('insulation', 'isolatielaag/glaswol-170', 800, y0, y1 - y0)]), foil(OUTSIDE, 970, y0, y1 - y0)];
  const ties = (...ys) => ys.map((y) => tied(pick(895, 755), y, 0));
  /** A tie screwed into a stud, or driven into the panel through its insulation. */
  const tied = (x, y, rotation) => tie(x, y, rotation, pick({ L: 160, disc: 0 }, {}));
  const skirting = (x, y, side = -1) => flat('finish', 'plaat/designplint-15', side < 0 ? x : x + 15, y, 120, { rotation: 90 });
  const strip = (x, y) => up('insulation', 'isolatielaag/steenwol-7', x, y, 90);

  /* The storey floor with its deck at 700. Timber frame: joists of 235 under plywood. CLT: panel of 200 with grit. */
  const SOFFIT = pick(409.5, 440);
  const wool = (x, L) => flat('insulation', 'isolatielaag/glaswol-110', x, 447, L);
  const ceiling = (L, x = 0) => [flat('timber', 'lat/tengel-25', x, 422, L), flat('finish', 'plaat/gips-12-5', x, 409.5, L)];
  const joist = (x) => flat('timber', 'houten-deel/38x235', x, 447);
  const insulated = (x, y, L) => flat('insulation', 'isolatielaag/glaswol-235', x, y, L);
  /** Floor against a facade; with `across` its joists run onto the wall. */
  const floor = (d, onto) => pick([
    flat('board', 'plaat/multiplex-18', 0, 682, 961), joist(726), joist(764), insulated(802, 447, 159),
    ...(onto ? [wool(0, 726)] : [joist(126), wool(0, 126), wool(164, 562)]), ...ceiling(714),
  ], [flat('structure', 'clt-paneel/clt-200-7s', 0, 440, 800), flat('finish', 'ballastlaag/split-60', 0, 640, room(d))]);
  const DECK = (parts) => pick(
    [PEIL('dekvloer-1'), OVER(nth(parts, 'plaat/multiplex-18'), 'vloerplaat', 'floor deck'), UNDER(nth(parts, 'houten-deel/38x235'), 'balklaag', 'joists')],
    [PEIL('dekvloer-1'), RAW(nth(parts, 'clt-paneel/clt-200')), UNDER(nth(parts, 'clt-paneel/clt-200'), 'CLT-vloer', 'CLT floor')],
  );
  const FLOOR_CHOICES = { dekvloer: SCREED, zwevend: FLOATING, ...pick({}, { split: SPLIT }) };
  const FLOOR_STRETCH = [...pick([], [{ by: 'split', axis: 'y', at: 670 }]), FLOAT(700), { by: 'dekvloer', axis: 'y', at: 755 }];

  /* The party wall: two leaves with a cavity of 60 of stone wool. */
  const PARTY_ROOM = pick(593, 657.5);
  const PARTY_BARE = pick(618, 670);
  const mirrored = (make) => [false, true].flatMap((far) => make({
    h: (group, ref, x, y, L, more) => flat(group, ref, far ? W - x - L : x, y, L, more), v: (group, ref, x, y, L, more) => up(group, ref, far ? W - x - across(ref) : x, y, L, more),
    piece: (group, ref, x, y, b) => flat(group, ref, far ? W - x - b : x, y), seal: (x, y) => tape(far ? W - x : x, y), at: (x) => (far ? W - x : x), far,
  }));
  const leafOf = ({ v }, y0, y1, { g0 = y0, g1 = y1, foot: low = true, head = true } = {}) => (low && !head ? rooted : (rows) => rows)(pick([
    ...(low ? [v('timber', 'houten-deel/38x140', 630, y0)] : []), ...(head ? [v('timber', 'houten-deel/38x140', 630, y1 - 38)] : []),
    v('insulation', 'isolatielaag/glaswol-140', 630, y0 + (low ? 38 : 0), y1 - y0 - (low ? 38 : 0) - (head ? 38 : 0)), v('board', 'plaat/osb-12', 618, y0, y1 - y0),
    v('finish', 'plaat/gips-12-5', 605.5, g0, g1 - g0), v('finish', 'plaat/gips-12-5', 593, g0, g1 - g0),
  ], [v('structure', 'clt-paneel/clt-100-5s', 670, y0, y1 - y0), v('finish', 'plaat/gips-12-5', 657.5, g0, g1 - g0)]));
  const between = (y, L) => up('insulation', 'isolatielaag/steenwol-60', 770, y, L);
  const PARTY = (y) => line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, y], [1100, y]);
  const FACADE = (y) => line('gevel', ['Gevel', 'Facade'], [500, y], [1300, y]);

  /* Notes. */
  const BUILT = pick(['HSB-binnenblad van stijlen 38 x 235 met glaswol, OSB als schijf en dampremmer, en metselwerk aan de buitenkant. Hart op hart van stijlen en balken 600 mm. Maten volgen uit een berekening.', 'Timber-frame inner leaf of studs 38 x 235 with glass wool, OSB for bracing, a vapour control layer and brickwork outside. Studs and joists at 600 mm centres. Sizes follow from a calculation.'],
    ['CLT-binnenblad met glaswol en metselwerk aan de buitenkant. De CLT-diktes en de verbindingen volgen uit een berekening; bij luchtdicht getapete naden is geen aparte dampremmer getekend.', 'CLT inner leaf with glass wool and brickwork outside. Panel thicknesses and fixings follow from a calculation; with taped joints no separate vapour control layer is drawn.']);
  const SOUND = pick(['Twee losse HSB-bladen met steenwol in de spouw en dubbel gips aan elke kant. Laat geluid en brand toetsen: beide hangen ook af van vloer, plafond en dak.', 'Two separate timber-frame leaves with stone wool in the cavity and double gypsum on each side. Have sound and fire checked: both also depend on floor, ceiling and roof.'],
    ['Twee losse CLT-bladen met steenwol in de spouw. Laat geluid en brand toetsen: beide hangen ook af van vloer en dak.', 'Two separate CLT leaves with stone wool in the cavity. Have sound and fire checked: both also depend on floor and roof.']);
  const TIMBER_SOUND = pick(['De vloer is een voorbeeld: balken 38 x 235, vloerplaat, zwevende dekvloer en een plafond op rachels. Contactgeluid en trillingen vragen een eigen toets.', 'The floor is an example: joists of 38 x 235, a deck, a floating screed and a ceiling on battens. Impact sound and vibration need a check of their own.'], NOTES.GRIT);
  const DAMP = ['De onderregel of het paneel staat op mortel boven de vloer en boven het maaiveld. Leg er een vochtkering onder en houd hem droog tijdens de bouw.', 'The bottom rail or panel stands on mortar above the floor and the ground. Put a damp-proof layer below it and keep it dry during construction.'];
  const FIXINGS = ['Ankers en schroeven zijn een voorbeeld; aantal en maat volgen uit een berekening.', 'Brackets and screws are an example; their number and size follow from a calculation.'];
  const FALL = ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.'];
  const STUDS = pick([NOTES.STUDS], []);
  const common = { own: true };

  /** Foundation of a facade. The slab reaches below the studs, or up to the panel. */
  const foundation = (id, d, bearing, text) => {
    const E = pick(870, 800);
    const parts = [
      slab(0, 660, E), flat('insulation', 'isolatielaag/eps-150', 0, 510, E), ...cores(E, 660),
      ...footing(620, 0, 1360, E, [[E - 120, E]], [flat('ground', 'aanvulling/zand', 1120, 0, 0, { values: { L: 240, d: 500 } }), flat('ground', 'aanvulling/zand', 1110, 500, 0, { values: { L: 250, d: 360 } })], { face: 1110 }),
      ...floating(0, 860, room(d) - 7, 'eps'), strip(room(d) - 7, 860), flat('structure', 'strook/mortel-20', pick(726, 800 - d), 860, pick(144, d), { free: { y: { stay: 'zwevend' } } }),
      ...wall(880, 1700, { d, head: false }), deep(pick(up('insulation', 'isolatielaag/xps-100', 870, 500, 380), up('insulation', 'isolatielaag/xps-170', 800, 500, 430))), ...(H ? rooted : (rows) => rows)(skin(pick(880, 930), 1700)),
      skirting(room(d), 950), deep(up('structure', 'steenlaag/baksteen-100', 1010, 500, 377.5)), weep(1010, 515), flat('membrane', 'strook/epdm-2', 970, 877.5, 140), ...foot(1010, 879.5, 820.5), ...ties(1240, 1490), tape(bare(d), 880),
      flat('connector', 'hoekanker/100x70x3', bare(d) - 100, 860), bolted(bare(d) - 61, 863), ...rooted([fixed('5x60', bare(d) - 3, 912, RIGHT)]),
    ];
    return {
      ...common, id, text, bearing, breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', frame: [160, -370, 1290, 1520], parts,
      sizes: cageSizes(620, 0, 500, 500, { to: E, face: 1110 }), lifted: FOOTED, levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB, ...BEAM, GRADE('aanvulling-3')],
      buildUps: [FACADE(1380), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1180], [200, 510])],
      heat: {
        nibs: AT_NIBS, inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1360, extend: 20000 }, { edge: 'bottom', at: -440, extend: 20000 }, { edge: 'top', at: 1700, extend: 1000 }],
        zones: [{ ...zone('outside', 970, 500, 1010, 877.5, 0.13), deep: true }, zone('inside', 0, 950, room(d), 1700, AIR), zone('outside', 970, 877.5, 1010, 1700, 0.13), zone('outside', 1010, 877.5, 1110, 1700, 0.13), zone('outside', 1110, 860, 1360, 1700, 0.04)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 950, rsi: 0.13, rse: 0.13 }, { buildUp: 'begane-grondvloer', edge: 'left', inner: room(d), rsi: 0.17, rse: 0.04, ground: { wall: 1110 - room(d), conductivity: 2 } }],
      },
      beam: { right: 1120, limit: pick(710, 640) }, choices: { ...THICK, dekvloer: SCREED, zwevend: FLOATING, vloerisolatie: [150, 100, 150, 200, 250] },
      stretch: [LOWER, WALL, { by: 'dekvloer', axis: 'y', at: 925 }, FLOAT(860), { by: 'vloerisolatie', axis: 'y', at: 585 }],
      notes: [OWN, BUILT, DAMP, STRIP, TIES, FOOT, DRAINED, FIXINGS, ...STUDS, NOTES.NIBS, NOTES.FORMWORK, NOTES.GROUND, NOTES.REBAR],
    };
  };

  /** Storey floor with a facade above and below. */
  const storey = (id, d, onto, text) => {
    const parts = [
      ...floor(d, onto), ...floating(0, 700, room(d) - 7), strip(room(d) - 7, 700), ...wall(0, pick(447, 440), { d, g1: SOFFIT, foot: false }), ...wall(pick(700, 640), 1320, { d, head: false }), ...skin(0, 1320),
      skirting(room(d), 790), brick(1010, 0, 1320), ...ties(250, 1020), ...pick([tape(726, 700), tape(726, 447), ...rooted([screw('8x160', 850, 738, DOWN)])], [tape(800 - d, 640), tape(800 - d, 440), flat('connector', 'hoekanker/70x70x3', 730 - d, 640), fixed('5x60', 760 - d, 643, DOWN), fixed('5x60', 797 - d, 685, RIGHT), screw('8x300', 800 - d / 2, 640, DOWN)]),
    ];
    return {
      ...common, id, text, breaks: ['left', 'bottom', 'top'], subject: 'floor', frame: [60, 60, 1240, 1260], parts, levels: DECK(parts), ...(H && onto ? { behind: [joists235(0, 447, 726)] } : {}),
      buildUps: [FACADE(1120), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [250, 1020], [250, 200])],
      heat: {
        inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1320, extend: 1000 }],
        zones: [zone('inside', 0, 790, room(d), 1320, AIR), zone('inside', 0, 0, room(d), SOFFIT, AIR), zone('outside', 970, 0, 1240, 1320, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 790, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'bottom', inner: SOFFIT, outer: 700, rsi: 0.13, rse: 0.13 }],
      },
      choices: { ...THICK, ...FLOOR_CHOICES }, stretch: [WALL, ...FLOOR_STRETCH], notes: [OWN, BUILT, TIMBER_SOUND, TIES, FIXINGS, ...STUDS],
    };
  };
  const joists235 = (x, y, L) => beyond('timber', 'houten-deel/38x235', 'left', 'x', x, y, L);

  const party = [
    (() => {
      const parts = [
        flat('insulation', 'isolatielaag/eps-150', 0, 510, 770), flat('insulation', 'isolatielaag/eps-150', 830, 510, 770), slab(0, 660, 770), slab(830, 660, 770), ...cores(770, 660), ...cores(830, 660, { mirror: true }),
        ...footing(550, 0, W, 1050, [[650, 770], [830, 830]], [flat('ground', 'kruipruimte/leeg', 1050, 0, 0, { values: { L: 550, d: 510 } })], { both: true }),
        ...floating(0, 860, PARTY_ROOM - 7, 'eps'), ...floating(W - PARTY_ROOM + 7, 860, PARTY_ROOM - 7, 'eps'),
        ...mirrored((m) => [m.v('insulation', 'isolatielaag/steenwol-7', PARTY_ROOM - 7, 860, 90), m.h('structure', 'strook/mortel-20', pick(630, 670), 860, pick(140, 100), { free: { y: { stay: 'zwevend' } } }), ...leafOf(m, 880, 1580, { head: false }), skirting(m.at(PARTY_ROOM), 950, m.far ? 1 : -1), m.seal(PARTY_BARE, 880)]), between(860, 720),
      ];
      return {
        ...common, id: `fundering-${system}-woningscheiding`, bearing: true, breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', frame: [230, -370, 1370, 1480], parts,
        text: pick(['Woningscheidende wand van twee losse HSB-bladen op één funderingsbalk; de vloeren liggen los van elkaar.', 'Party wall of two separate timber-frame leaves on one foundation beam; the floors are kept apart.'], ['Woningscheidende wand van twee losse CLT-bladen op één funderingsbalk; de vloeren liggen los van elkaar.', 'Party wall of two separate CLT leaves on one foundation beam; the floors are kept apart.']),
        sizes: cageSizes(550, 0, 500, 500, { both: true }), levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB, ...BEAM],
        buildUps: [PARTY(1280), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [240, 1180], [240, 510])],
        choices: { dekvloer: SCREED, zwevend: FLOATING, vloerisolatie: [150, 100, 150, 200, 250] }, beam: {}, stretch: [LOWER, { by: 'dekvloer', axis: 'y', at: 925 }, FLOAT(860), { by: 'vloerisolatie', axis: 'y', at: 585 }],
        notes: [OWN, SOUND, DAMP, STRIP, NOTES.NIBS, NOTES.FORMWORK, NOTES.REBAR],
      };
    })(),
    (() => {
      const parts = [
        ...mirrored((m) => [
          ...pick([m.h('board', 'plaat/multiplex-18', 0, 682, 770), m.piece('timber', 'houten-deel/38x235', 732, 447, 38), m.h('insulation', 'isolatielaag/glaswol-110', 0, 447, 732), m.h('timber', 'lat/tengel-25', 0, 422, 618), m.h('finish', 'plaat/gips-12-5', 0, 409.5, 618)],
            [m.h('structure', 'clt-paneel/clt-200-7s', 0, 440, 770), m.h('finish', 'ballastlaag/split-60', 0, 640, PARTY_ROOM)]),
          ...floating(m.far ? W - PARTY_ROOM + 7 : 0, 700, PARTY_ROOM - 7), m.v('insulation', 'isolatielaag/steenwol-7', PARTY_ROOM - 7, 700, 90),
          ...leafOf(m, 0, pick(447, 440), { g1: SOFFIT, foot: false }), ...leafOf(m, pick(700, 640), 1320, { head: false }), skirting(m.at(PARTY_ROOM), 790, m.far ? 1 : -1), m.seal(PARTY_BARE, pick(700, 640)), m.seal(PARTY_BARE, pick(447, 440)),
          ...rooted([screw(pick('8x160', '8x300'), m.at(pick(700, 720)), pick(738, 640), DOWN)]),
        ]), between(0, 1320),
      ];
      return {
        ...common, id: `verdiepingsvloer-${system}-woningscheiding`, breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', frame: [180, 60, 1420, 1260], parts, levels: DECK(parts),
        ...(H ? { behind: [joists235(0, 447, 732), joists235(868, 447, 732)] } : {}),
        text: pick(['De houten vloeren van twee woningen dragen elk op een eigen HSB-blad; de spouw loopt door.', 'The timber floors of two dwellings each bear on their own timber-frame leaf; the cavity runs on.'], ['De CLT-vloeren van twee woningen dragen elk op een eigen CLT-blad; de spouw loopt door.', 'The CLT floors of two dwellings each bear on their own CLT leaf; the cavity runs on.']),
        buildUps: [PARTY(1120), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [250, 1020], [250, 200])],
        choices: FLOOR_CHOICES, stretch: FLOOR_STRETCH, notes: [OWN, SOUND, TIMBER_SOUND, FIXINGS],
      };
    })(),
    {
      ...common, id: `dak-${system}-woningscheiding`, breaks: ['left', 'right', 'bottom'], subject: 'separation', frame: [180, 60, 1420, 960],
      text: ['Doorsnede evenwijdig aan de nok: de dakelementen zijn boven de spouw onderbroken en de naad is met steenwol gevuld.', 'Section parallel to the ridge: the roof elements are interrupted above the cavity and the joint is filled with stone wool.'],
      parts: [
        ...mirrored((m) => [...leafOf(m, 0, 480, { g1: 500, foot: false }), m.h('insulation', 'isolatielaag/steenwol-20', pick(630, 670), 480, pick(140, 100)), m.seal(PARTY_BARE, 500)]),
        ...flatRoof(0, 770, 500, [332, 732]), ...flatRoof(830, W, 500, [830, 1230]), between(0, 797), foilFlat('dampopen', 0, 797, W), ...tiled(W, 500, [326, 726, 824, 1224], 1490),
      ],
      buildUps: [PARTY(300), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [260, 400], [260, 930])],
      heat: {
        inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'right', at: W, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
        zones: [zone('inside', 0, 0, PARTY_ROOM, 500, AIR), zone('inside', W - PARTY_ROOM, 0, W, 500, AIR), zone('outside', 0, 797, W, 960, 0.04)],
        flanks: [{ buildUp: 'hellend-dak', edge: 'left', inner: PARTY_ROOM, outer: 800, rsi: 0.1, rse: 0.04 }, { buildUp: 'hellend-dak', edge: 'right', inner: W - PARTY_ROOM, outer: 800, rsi: 0.1, rse: 0.04 }],
      },
      notes: [OWN, SOUND, ROOFED],
    },
  ];

  /* The opening: a batten in the cavity closes it, and the frame bears on that. */
  const AROUND = [pick(OPENING.framed, OPENING.cavity), OPENING.strips];
  const lintel = () => [
    ...pick([plate(605), flat('timber', 'houten-deel/38x235', 726, 643), flat('timber', 'houten-deel/38x235', 764, 643), insulated(802, 643, 159), ...wall(878, 1240, { head: false }).filter((p) => !['board', 'finish', 'foil'].includes(p.group)), up('board', 'plaat/osb-12', 714, 605, 635), foil(INSIDE, 726, 605, 635), gypsum(701.5, 592.5, 647.5)],
      wall(600, 1240, { g0: 587.5 })), ...skin(pick(605, 650), 1240), ...OPENING.above(H), WINDOW.less(flat('finish', 'plaat/gips-12-5', bare(), pick(592.5, 587.5), 936 - bare())), ...ties(950),
  ];
  const HEADED = pick(['Boven de opening ligt een dubbele houten latei in het element, met isolatie ervoor.', 'A double timber lintel lies in the element above the opening, with insulation in front.'], ['Het CLT-paneel loopt boven de opening door en werkt als latei.', 'The CLT panel runs on above the opening and works as the lintel.']);
  const headed = (id, text, own, name) => {
    const parts = [...WINDOW.in(own), ...lintel()];
    return {
      ...common, id, text, least: 110, breaks: ['bottom', 'top'], subject: 'opening', frame: [560, 300, 1240, 1160], parts, behind: OPENING.seen(WINDOW.behind(room(), [200, pick(392.5, 387.5)], [200, 333], [200, 410])), sizes: [WINDOW.size(440), ...OPENING.sizes],
      levels: [level('top', 'kozijnhout-1', ...name, { datum: true }), ...pick([UNDER(nth(parts, 'houten-deel/38x235') === 'houten-deel-1' ? 'houten-deel-2' : `houten-deel-${Number(nth(parts, 'houten-deel/38x235').split('-').pop()) + 1}`, 'latei', 'lintel')], [])],
      buildUps: [FACADE(1050)], choices: { negge: WINDOW.choice, ...THICK }, stretch: [{ ...WALL, at: pick(843, 860) }], notes: [OWN, BUILT, ...(id.startsWith('voordeur') ? [OPENING.door.note, OPENING.door.size] : []), HEADED, AROUND[0], OPENING.water, OPENING.steel, OPENING.other, OPENING.move, WINDOW.note, TIES, ...STUDS, OPENING.source, ...(id.startsWith('voordeur') ? [LATER] : [])],
    };
  };
  const openings = [
    (() => {
      const parts = [
        ...wall(0, pick(595, 600), { foot: false }), ...skin(0, pick(595, 550)), ...OPENING.below(pick(null, 'hout')), WINDOW.less(flat('finish', 'plaat/multiplex-18', 670, pick(595, 600), 261)),
        ...WINDOW.in([flat('frame', 'kozijnhout/onderdorpel-spouwlat-67x114', 936, 600), up('glass', 'isolatieglas/hr-plus-plus-24', 963, 669, 331), up('frame', 'houten-deel/17x21', 942, 667)]), ...ties(300),
      ];
      return {
        ...common, id: `kozijn-${system}-onderdorpel`, least: 110, breaks: ['bottom', 'top'], subject: 'opening', frame: [560, 60, 1240, 900], parts,
        text: pick(['Houten kozijn met een vrij te kiezen negge, deels op het HSB-element en deels op een lat in de spouw.', 'Timber window with an outer reveal of any depth, partly on the timber-frame element and partly on a batten in the cavity.'], ['Houten kozijn met een vrij te kiezen negge op een massieve spouwlat, die met een stalen hoekanker aan het CLT vastzit.', 'Timber window with an outer reveal of any depth on a solid cavity batten, held to the CLT by a steel angle bracket.']),
        behind: WINDOW.behind(room(), [618, 382], [632, 368], [580, 420]), sizes: [WINDOW.size(760)], levels: [level('bottom', 'kozijnhout-1', 'ok. kozijn', 'u/s window', { datum: true }), OVER(nth(parts, 'plaat/multiplex-18', 'finish'), 'vensterbank', 'window board')],
        buildUps: [FACADE(200)], choices: { negge: WINDOW.choice, ...THICK }, stretch: [{ ...WALL, at: pick(843, 860) }], notes: [OWN, BUILT, ...AROUND, WINDOW.note, TIES, ...STUDS, OPENING.source],
      };
    })(),
    headed(`kozijn-${system}-bovendorpel`, ['Een Catnic-latei draagt het metselwerk; een rollaag, Murfor of natuursteen kan ook. De waterkering loopt vanaf de wand over de spouwlat en onder de latei door naar buiten.', 'A Catnic lintel carries the brickwork; a soldier course, Murfor or natural stone is possible too. The damp-proof course runs from the wall over the batten and out below the lintel.'],
      [flat('frame', 'kozijnhout/bovendorpel-spouwlat-67x114', 936, 533), up('glass', 'isolatieglas/hr-plus-plus-24', 963, 200, 348, { values: { L: 348, rand: 1 } }), up('frame', 'houten-deel/17x21', 942, 533)], ['bk. kozijn', 'top of window']),
    headed(`voordeur-${system}-bovendorpel`, ['Bovendorpel van de voordeur, met dezelfde spouwlat, waterkering en latei als bij een raam. Het deurblad draait naar binnen en heeft een dubbele kierdichting: in de sponning en onder de opdek.', 'Head of the front door, with the same batten, damp-proof course and lintel as a window. The leaf opens inwards and has two seals: in the rebate and below its lip.'],
      OPENING.door.head(), ['bk. kozijn', 'top of frame']),
    {
      ...common, id: `kozijn-${system}-stijl`, plane: 'horizontal', breaks: ['left', 'right'], subject: 'opening', frame: [0, -50, 840, 460],
      text: pick(['Horizontale doorsnede over de stijl, met een vrij te kiezen negge. Een lat in de spouw sluit de aansluiting op het HSB-element af.', 'Horizontal section through the jamb, with an outer reveal of any depth. A batten in the cavity closes the joint with the timber-frame element.'], ['Horizontale doorsnede over de stijl, met een vrij te kiezen negge. Een massieve spouwlat sluit de isolatie af en houdt het kozijn vast.', 'Horizontal section through the jamb, with an outer reveal of any depth. A solid batten closes the insulation and holds the frame.']),
      parts: [
        ...pick([
          flat('timber', 'houten-deel/38x235', 275, 149), flat('timber', 'houten-deel/38x235', 313, 149), flat('insulation', 'isolatielaag/glaswol-235', 351, 149, 380), flat('timber', 'houten-deel/38x235', 731, 149), flat('insulation', 'isolatielaag/glaswol-235', 769, 149, 131), flat('board', 'plaat/multiplex-9', 275, 140, 625), flat('board', 'plaat/osb-12', 275, 384, 625), foilFlat(INSIDE, 275, 384, 625), flat('finish', 'plaat/gips-12-5', 262.5, 396, 637.5),
        ], [flat('insulation', 'isolatielaag/glaswol-170', 320, 140, 580), flat('structure', 'clt-paneel/clt-100-5s', 270, 310, 630), flat('finish', 'plaat/gips-12-5', 257.5, 410, 642.5)]),
        foilFlat(OUTSIDE, pick(275, 320), 140, pick(625, 580)), ...WINDOW.jamb(...pick([262.5, 396], [257.5, 410]), OPENING.beside(pick(null, 'hout'))), ...[pick(332, 450), 750].map((x) => tied(x, pick(215, 355), 270)),
      ],
      behind: WINDOW.jambBehind(pick(262.5, 257.5)), sizes: [WINDOW.jambSize],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [600, 500], [600, -80])], choices: { negge: WINDOW.choice, ...THICK }, stretch: [{ ...WALL, axis: 'y', at: pick(320, 260) }], notes: [OWN, BUILT, ...AROUND, WINDOW.note, TIES, OPENING.source],
    },
  ];

  const TURN = pick([250, 760], [200, 700]);
  const round = (at) => ['x', 'y'].map((axis) => ({ ...WALL, axis, at }));
  const corners = [
    {
      ...common, id: `gevelhoek-${system}`, plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', frame: [-20, -20, 840, 840],
      text: pick(['Horizontale doorsnede over een buitenhoek: twee HSB-elementen zijn met een hoekstijl gekoppeld en de luchtspouw loopt de hoek om.', 'Horizontal section through an outer corner: two timber-frame elements are joined at a corner stud and the air gap runs round.'], ['Horizontale doorsnede over een buitenhoek: twee CLT-panelen zijn stomp op elkaar geschroefd; isolatie en luchtspouw lopen de hoek om.', 'Horizontal section through an outer corner: two CLT panels are butted and screwed; insulation and air gap run round it.']),
      parts: [
        up('cladding', 'steenlaag/baksteen-100', 0, 0, 900), flat('cladding', 'steenlaag/baksteen-100', 100, 0, 800),
        ...pick([
          up('board', 'plaat/multiplex-9', 140, 140, 760), flat('board', 'plaat/multiplex-9', 149, 140, 751), flat('timber', 'houten-deel/38x235', 149, 149), flat('insulation', 'isolatielaag/glaswol-235', 187, 149, 159), flat('timber', 'houten-deel/38x235', 346, 149), flat('insulation', 'isolatielaag/glaswol-235', 384, 149, 516),
          up('timber', 'houten-deel/38x235', 149, 384), up('insulation', 'isolatielaag/glaswol-235', 149, 422, 478), up('board', 'plaat/osb-12', 384, 384, 516), flat('board', 'plaat/osb-12', 396, 384, 504), foil(INSIDE, 384, 384, 516), foilFlat(INSIDE, 384, 384, 516), up('finish', 'plaat/gips-12-5', 396, 396, 504), flat('finish', 'plaat/gips-12-5', 408.5, 396, 491.5), screw('8x160', 260, 422, DOWN),
        ], [
          up('insulation', 'isolatielaag/glaswol-170', 140, 140, 760), flat('insulation', 'isolatielaag/glaswol-170', 310, 140, 590), up('structure', 'clt-paneel/clt-100-5s', 310, 310, 590), flat('structure', 'clt-paneel/clt-100-5s', 410, 310, 490), up('finish', 'plaat/gips-12-5', 410, 410, 490), flat('finish', 'plaat/gips-12-5', 422.5, 410, 477.5), screw('8x240', 310, 360, RIGHT), tape(410, 410),
        ]),
        foil(OUTSIDE, 140, 140, 760), foilFlat(OUTSIDE, 140, 140, 760), tied(pick(365, 560), pick(215, 355), 270), tied(pick(215, 355), pick(403, 560), 180),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [700, 700], [700, -50])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'], cuts: [{ edge: 'right', at: 900, extend: 1000 }, { edge: 'top', at: 900, extend: 1000 }],
        zones: [zone('inside', pick(408.5, 422.5), pick(408.5, 422.5), 900, 900, 0.13), zone('outside', -20, -20, 140, 900, 0.13), zone('outside', 140, -20, 900, 140, 0.13)],
        flanks: ['top', 'right'].map((edge) => ({ buildUp: 'gevel', edge, inner: pick(408.5, 422.5), outer: 140, rsi: 0.13, rse: 0.13 })),
      },
      choices: THICK, stretch: round(TURN[0]), notes: [OWN, BUILT, TIES, FIXINGS],
    },
    {
      ...common, id: `aanbouw-${system}-gevelhoek`, plane: 'horizontal', breaks: ['left', 'bottom'], subject: 'corner', frame: [60, 60, 1000, 1000],
      text: ['Horizontale doorsnede waar de gevel van de aanbouw op die van de woning aansluit; isolatie en luchtspouw lopen de hoek om.', 'Horizontal section where the facade of the extension meets that of the house; insulation and air gap run round the corner.'],
      parts: [
        flat('cladding', 'steenlaag/baksteen-100', 0, 500, 500), up('cladding', 'steenlaag/baksteen-100', 500, 0, 600),
        ...pick([
          flat('board', 'plaat/multiplex-9', 0, 640, 649), up('board', 'plaat/multiplex-9', 640, 0, 640), flat('insulation', 'isolatielaag/glaswol-235', 0, 649, 231), flat('timber', 'houten-deel/38x235', 231, 649), flat('insulation', 'isolatielaag/glaswol-235', 269, 649, 342), flat('timber', 'houten-deel/38x235', 611, 649), flat('timber', 'houten-deel/38x235', 649, 649), flat('insulation', 'isolatielaag/glaswol-235', 687, 649, 159), flat('timber', 'houten-deel/38x235', 846, 649),
          up('insulation', 'isolatielaag/glaswol-235', 649, 0, 231), up('timber', 'houten-deel/38x235', 649, 231), up('insulation', 'isolatielaag/glaswol-235', 649, 269, 342), up('timber', 'houten-deel/38x235', 649, 611), up('board', 'plaat/osb-12', 884, 0, 896), flat('board', 'plaat/osb-12', 0, 884, 884), foil(INSIDE, 884, 0, 884), foilFlat(INSIDE, 0, 884, 884), up('finish', 'plaat/gips-12-5', 896, 0, 908.5), flat('finish', 'plaat/gips-12-5', 0, 896, 896),
        ], [
          flat('insulation', 'isolatielaag/glaswol-170', 0, 640, 640), up('insulation', 'isolatielaag/glaswol-170', 640, 0, 810), flat('structure', 'clt-paneel/clt-100-5s', 0, 810, 910), up('structure', 'clt-paneel/clt-100-5s', 810, 0, 810), flat('finish', 'plaat/gips-12-5', 0, 910, 922.5), up('finish', 'plaat/gips-12-5', 910, 0, 910), screw('8x240', 860, 910, DOWN), tape(910, 810),
        ]),
        foil(OUTSIDE, 640, 0, 640), foilFlat(OUTSIDE, 0, 640, 640), tied(250, pick(715, 855), 270), tied(pick(715, 855), 250, 180),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [350, 980], [350, 440])], choices: THICK, stretch: round(TURN[1]), notes: [OWN, BUILT, TIES, FIXINGS, LATER],
    },
  ];

  const eaves = slope(680, 660);
  const roofs = [
    (() => {
      const parts = [
        ...pick([flat('board', 'plaat/multiplex-18', 0, 482, 802), ...[426, 726, 764].map((x) => flat('timber', 'houten-deel/38x235', x, 247)), insulated(802, 247, 168), flat('insulation', 'isolatielaag/glaswol-110', 0, 247, 426), flat('insulation', 'isolatielaag/glaswol-110', 464, 247, 262), flat('timber', 'lat/tengel-25', 0, 222, 714), flat('finish', 'plaat/gips-12-5', 0, 209.5, 714), ...wall(0, 247, { g1: 209.5, foot: false }), up('board', 'plaat/multiplex-9', 961, 0, 247), foil(OUTSIDE, 970, 0, 482)],
          [flat('structure', 'clt-paneel/clt-200-7s', 0, 300, 800), ...wall(0, 300), ...skin(0, 480), screw('8x300', 750, 500, DOWN)]),
        ...floating(0, 500, 673, 'steenwol', true), strip(673, 500), flat('insulation', 'isolatiewig/dakvoet-170', 800, 480), brick(1010, 0, 655), ...ties(150), flat('timber', 'muurplaat/120x160', 680, 500), flat('connector', 'hoekanker/70x70x3', 610, 500),
        ...eaves.element(1240, { from: 240, run: 'up' }), eaves.rib(202), eaves.batten(322, 1340, 'up'), eaves.put('cladding', 'panlat/50x37', 270, 322), ...eaves.tiles(30, -282, -594, -906, -1218),
        up('cladding', 'plaat/multiplex-18', 1110, 560, 110), flat('cladding', 'dakgoot/bak-165x110', 1128, 560), eaves.put('membrane', 'strook/epdm-2', 200, 295, 165), tape(680, 660), tape(pick(726, 700), pick(247, 300)),
      ];
      return {
        ...common, id: `dakvoet-${system}`, breaks: ['left', 'bottom'], subject: 'roof', frame: [300, 60, 1340, 1490], parts,
        text: ['Pannendak op een muurplaat op de zoldervloer; de isolatie van dak en gevel sluit op elkaar aan.', 'Tiled roof on a wall plate on the attic floor; the insulation of roof and facade meets.'],
        levels: [level('top', 'dekvloer-1', 'zoldervloer', 'attic floor', { datum: true }), OVER(nth(parts, pick('plaat/multiplex-18', 'clt-paneel/clt-200')), 'ruwe vloer', 'bare floor'), OVER('dakgoot-1', 'goot', 'gutter')],
        buildUps: [FACADE(130), eaves.through(-200)], notes: [OWN, BUILT, TIES, ROOFED, FIXINGS, LATER],
      };
    })(),
    {
      ...common, id: `dakrand-${system}-kopgevel`, breaks: ['left', 'bottom'], subject: 'roof', frame: [60, 60, 1240, 960],
      text: ['Doorsnede evenwijdig aan de nok: het dakelement loopt over het binnenblad door tot aan de luchtspouw; het metselwerk is onder de panlatten dichtgezet en de gevelpan hangt ervoor. De doorsnede staat haaks op het dakvlak.', 'Section parallel to the ridge: the roof element runs over the inner leaf up to the air gap; the brickwork is closed below the battens and the verge tile hangs in front of it. The section is square to the slope.'],
      parts: [
        ...wall(0, 480, { d: 120, g1: 500, foot: false }), flat('insulation', 'isolatielaag/steenwol-20', pick(726, 680), 480, pick(235, 120)), ...skin(0, 500), brick(1010, 0, 800), ...ties(200),
        ...flatRoof(0, 970, 500, [332, 932]), foilFlat('dampopen', 0, 797, 970), ...verge(500), tape(bare(120), 500),
      ],
      buildUps: [FACADE(320), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [425, 400], [425, 930])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'], cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
        zones: [zone('inside', 0, 0, room(120), 500, AIR), zone('outside', 970, 0, 1240, 960, 0.13), zone('outside', 0, 797, 1240, 960, 0.04)],
        flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 797, rsi: 0.13, rse: 0.13 }, { buildUp: 'hellend-dak', edge: 'left', inner: room(120), outer: 970, rsi: 0.1, rse: 0.04 }],
      },
      notes: [OWN, BUILT, TIES, ROOFED, ...STUDS],
    },
    (() => {
      // The upstand starts at its own face; the roof insulation turns up against it.
      const U = pick(714, 700);
      const parts = [
        ...pick([flat('board', 'plaat/multiplex-18', 0, 682, 961), joist(726), joist(764), joist(126), insulated(802, 447, 159), ...ceiling(714), plate(700), plate(962), up('insulation', 'isolatielaag/glaswol-235', 726, 738, 224), up('board', 'plaat/osb-12', 714, 700, 300)], [flat('structure', 'clt-paneel/clt-200-7s', 0, 500, 800), up('structure', 'clt-paneel/clt-100-5s', 700, 700, 300), screw('8x300', 750, 700, DOWN)]),
        ...wall(0, pick(447, 500), { g1: pick(409.5, 500), foot: false }), ...skin(0, 1000), brick(1010, 0, 1000), foilFlat(INSIDE, 0, 700, U),
        flat('insulation', 'isolatielaag/pir-160', 0, 700, U - 60), up('insulation', 'isolatielaag/pir-60', U - 60, 700, 300), flat('membrane', 'strook/bitumen-5', 0, 860, U - 60), up('membrane', 'strook/bitumen-5', U - 65, 865, 135),
        flat('timber', 'plaat/multiplex-18', U - 65, 1000, 1110 - U + 65), flat('cladding', 'muurafdekking/aluminium-60', U - 80, 962, 1125 - U + 80), ...ties(300), tape(pick(726, 700), pick(447, 500)),
      ];
      const under = pick(409.5, 500);
      return {
        ...common, id: `dakrand-${system}-gevel`, breaks: ['left', 'bottom'], subject: 'roof', frame: [60, 60, 1190, 1080], parts,
        text: pick(['Plat dak met houten balken en een warm dak; de dakisolatie loopt tegen de HSB-opstand omhoog.', 'Flat roof with timber joists and a warm roof; the roof insulation turns up against the timber-frame upstand.'], ['Plat dak van CLT met een CLT-opstand; de dakisolatie loopt tegen de opstand omhoog.', 'Flat CLT roof with a CLT upstand; the roof insulation turns up against it.']),
        levels: [level('top', nth(parts, pick('plaat/multiplex-18', 'clt-paneel/clt-200')), pick('bk. dakplaat', 'bk. CLT-dak'), pick('top of roof deck', 'top of CLT roof'), { datum: true }), OVER(nth(parts, 'strook/bitumen'), 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')],
        buildUps: [FACADE(200), line('dak', ['Dak', 'Roof'], [300, 300], [300, 1000])],
        heat: {
          inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'], cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
          zones: [zone('inside', 0, 0, room(), under, AIR), zone('outside', 970, 0, 1190, 1080, 0.13), zone('outside', 0, 860, 1190, 1080, 0.04)],
          // The air between the joists: heat flows up through it (ISO 6946, table 8).
          ...pick({ voids: [{ x0: 0, y0: 447, x1: 726, y1: 682, resistance: 0.16 }] }, {}),
          flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: under, outer: 865, rsi: 0.13, rse: 0.13 }, { buildUp: 'dak', edge: 'left', inner: room(), outer: 970, rsi: 0.1, rse: 0.04 }],
        },
        choices: { ...THICK, dakisolatie: [160, 140, 160, 180, 200] }, stretch: [WALL, { by: 'dakisolatie', axis: 'y', at: 770 }], notes: [OWN, BUILT, TIES, ...STUDS, FALL],
      };
    })(),
  ];

  const extension = [
    (() => {
      const top = pick(538, 500);
      const parts = [
        ...wall(0, top, { g1: 525.5, foot: false }), ...pick([plate(462)], [up('timber', 'houten-deel/38x89', 705, 500)]), ...pick([...skin(0, 538), up('insulation', 'isolatielaag/glaswol-170', 800, 538, 502), foil(OUTSIDE, 970, 538, 502)], skin(0, 1040)), brick(1010, 0, 1040), ...ties(300), flat('board', 'plaat/multiplex-18', 0, 723, 782), up('board', 'plaat/multiplex-18', 782, 538, 502),
        foilFlat('dampremmend', 0, 741, 782), flat('insulation', 'isolatielaag/pir-160', 0, 741, 722), up('insulation', 'isolatielaag/pir-60', 722, 741, 299), flat('membrane', 'strook/bitumen-5', 0, 901, 722), up('membrane', 'strook/bitumen-5', 717, 906, 134),
        flat('timber', 'plaat/multiplex-18', 717, 1040, 393), flat('cladding', 'muurafdekking/aluminium-60', 701, 1002, 425), flat('finish', 'plaat/gips-12-5', 0, 525.5, bare()), tape(bare(), top),
      ];
      // The rail doubled below the joists leaves less room for insulation.
      if (H) parts.find((p) => p.ref === 'isolatielaag/glaswol-235').values.L -= 38;
      return {
        ...common, id: `aanbouw-${system}-dakrand`, breaks: ['left', 'bottom'], subject: 'roof', frame: [240, 60, 1190, 1120], parts, behind: [joists(0, 538, 782)],
        text: ['Houten balklaag met een warm dak; de gevelisolatie loopt door tot onder de dakrand.', 'Timber joists with a warm roof; the facade insulation runs on up to the roof edge.'],
        levels: [level('top', nth(parts, pick('houten-deel/38x235', 'clt-paneel/clt-100')), 'bk. binnenblad', 'top of inner leaf', { datum: true }), OVER(nth(parts, 'strook/bitumen'), 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')],
        buildUps: [FACADE(200), line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [400, 440], [400, 1000])], ...pick({}, { choices: THICK, stretch: [WALL] }), notes: [OWN, BUILT, TIES, LATER, FALL],
      };
    })(),
    (() => {
      // The beam lies right below the floor, and the roof of the extension below the insulation that runs on.
      const [b, r] = pick([257, -75], [250, -60]);
      const parts = [
        flat('structure', 'staalprofiel/hea200', 650, b), ...floor(100, false).filter((p) => !(p.ref.startsWith('lat/') || p.ref === 'plaat/gips-12-5')), ...floating(0, 700, room() - 7, 'steenwol', true), strip(room() - 7, 700), ...wall(pick(700, 640), 1300, { head: false }), skirting(room(), 790),
        flat('finish', 'plaat/gips-12-5', 0, 297.5 + r, 1700), ...lowered(310 + r, pick(447, 440), pick('lat/panlat-22', 'lat/tengel-25')), flat('timber', 'houten-deel/38x185', 860, 310 + r), flat('board', 'plaat/multiplex-18', 800, 495 + r, 900), foilFlat('dampremmend', 800, 513 + r, 900), ...skin(513 + r, 1300), flat('insulation', 'isolatielaag/pir-160', 970, 513 + r, 730),
        flat('membrane', 'strook/bitumen-5', 970, 673 + r, 730), ...OPENING.abutment(H, 678 + r), ...ties(1175), tape(pick(726, 700), pick(700, 640)),
      ];
      return {
        ...common, id: `aanbouw-${system}-doorbraak`, breaks: ['left', 'right', 'top'], subject: 'roof', frame: [60, 140, 1560, 1240], parts, behind: [joists(898, 310 + r, 802)],
        text: ['Een stalen ligger vangt vloer en binnenblad op en een hoeklijn het metselwerk; dakisolatie en gevelisolatie sluiten op elkaar aan.', 'A steel beam carries floor and inner leaf and an angle the brickwork; the insulation of roof and facade meets.'],
        levels: [PEIL('dekvloer-1'), UNDER('staalprofiel-1', 'ligger', 'beam'), OVER(nth(parts, 'strook/bitumen'), 'dakbedekking', 'roofing')],
        buildUps: [FACADE(1120), line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [1400, 180], [1400, 700])], choices: THICK, stretch: [{ ...WALL, at: 905 }],
        notes: [OWN, BUILT, OPENING.outlet, TIES, LATER, ['Ligger, hoeklijn en brandwerende bekleding volgen uit een berekening. Stut de gevel voordat de doorbraak wordt gemaakt.', 'Beam, angle and fire protection follow from a calculation. Prop the facade before the opening is made.']],
      };
    })(),
    (() => {
      const long = (x, y, L, d, kind = 'stijl') => flat(kind === 'stijl' ? 'timber' : 'structure', `wandvlak/${kind}`, x, y, 0, { values: { L, d } });
      const parts = [
        ...pick([
          flat('board', 'plaat/multiplex-18', 0, 735, 1500), long(0, 500, 1500, 235), long(0, 753, 1500, 38), ...[62, 662, 1262].map((x) => long(x, 791, 38, 309)), ...[[0, 62], [100, 562], [700, 562], [1300, 200]].map(([x, L]) => flat('insulation', 'isolatielaag/glaswol-300', x, 791, L)),
          long(39, -200, 38, 700), up('insulation', 'isolatielaag/glaswol-285', 77, -200, 700), long(362, -200, 38, 700), ...[0, 1, 2, 3, 4].map((n) => long(400 + 38 * n, -200, 38, 490)),
        ], [flat('structure', 'clt-paneel/clt-200-7s', 0, 500, 1500), long(0, -200, 600, 490, 'clt'), long(0, 290, 380, 210, 'clt'), long(0, 700, 1500, 400, 'clt')]),
        flat('structure', 'staalligger/plaat-20', 400, 290, 190), flat('structure', 'staalligger/flens-10', 400, 310, 1100), flat('structure', 'staalligger/hea200-lijf', 400, 320, 1100), flat('structure', 'staalligger/flens-10', 400, 490, 1100), flat('finish', 'plaat/gips-12-5', 600, 297.5, 900),
      ];
      return {
        ...common, id: `ligger-${system}-oplegging`, breaks: ['left', 'right', 'bottom', 'top'], subject: 'opening', frame: [60, -60, 1340, 1000], parts, buildUps: [],
        text: pick(['Doorsnede over de lengte van de ligger boven de doorbraak. De ligger staat op een kolom van vijf stijlen in het element.', 'Section along the beam above the opening. The beam stands on a post of five studs in the element.'], ['Doorsnede over de lengte van de ligger boven de doorbraak. De ligger ligt in een inkeping van het CLT-paneel, op een stalen plaat.', 'Section along the beam above the opening. The beam lies in a notch of the CLT panel, on a steel plate.']),
        levels: [level('top', nth(parts, pick('plaat/multiplex-18', 'clt-paneel/clt-200')), pick('bk. vloerplaat', 'bk. CLT-vloer'), pick('top of floor deck', 'top of CLT floor'), { datum: true }), UNDER('staalligger-2', 'ligger', 'beam')],
        notes: [OWN, ['Ligger, oplegplaat, kolom en brandwerende bekleding volgen uit een berekening; toets ook de druk loodrecht op de vezel. Stut de vloer en de gevel voordat de doorbraak wordt gemaakt.', 'Beam, bearing plate, post and fire protection follow from a calculation; also check compression perpendicular to the grain. Prop the floor and the facade before the opening is made.']],
      };
    })(),
  ];

  const stair = (() => {
    const parts = [
      ...pick([flat('board', 'plaat/multiplex-18', 0, 682, 800), joist(126), joist(724), joist(762), wool(0, 126), wool(164, 560), ...ceiling(800)], [flat('structure', 'clt-paneel/clt-200-7s', 0, 440, 800), flat('finish', 'ballastlaag/split-60', 0, 640, 780)]),
      ...floating(0, 700, 780), up('insulation', 'isolatielaag/steenwol-20', 780, 700, 50, { mark: ['randstrook 20 mm', 'edge strip 20 mm'] }), up('timber', 'plaat/multiplex-18', 800, pick(400, 420), pick(350, 330)), flat('timber', 'houten-deel/38x185', 818, pick(490, 450)), flat('timber', 'trede/vuren-40', 780, 750, 110),
      flat('timber', 'trede/vuren-40', 870, 560, 250), flat('timber', 'trede/vuren-40', 1090, 370, 250), screw('8x160', 856, pick(590, 540), LEFT),
    ];
    return {
      ...common, id: `verdiepingsvloer-${system}-trapgat`, breaks: ['left'], subject: 'floor', frame: [120, 260, 1380, 1340], parts, levels: DECK(parts),
      text: pick(['Een dubbele balk vormt de raveling; de trap hangt aan een houten regel en de bovenste trede dekt de rand en de dekvloer af.', 'A double joist trims the opening; the stair hangs on a timber rail and the top tread covers the edge and the screed.'], ['De trap hangt aan een houten regel tegen de rand van het CLT-paneel; de bovenste trede dekt de rand, het split en de dekvloer af.', 'The stair hangs on a timber rail against the edge of the CLT panel; the top tread covers the edge, the grit and the screed.']),
      behind: [beyond('timber', 'houten-deel/38x89', 'bottom', 'y', 786, 790, 460), beyond('timber', 'houten-deel/38x89', 'bottom', 'y', 976, 600, 460)],
      buildUps: [line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1000], [300, 300])], choices: FLOOR_CHOICES, stretch: FLOOR_STRETCH.map((s) => (s.by === 'dekvloer' ? { ...s, at: 735 } : s)),
      notes: [OWN, TIMBER_SOUND, ['De optrede is hier 190 mm en de aantrede 220 mm. De bevestiging van de trap en de raveling in de vloer volgen uit een berekening.', 'The rise is 190 mm and the going 220 mm here. The fixing of the stair and the trimming of the floor follow from a calculation.']],
    };
  })();

  /** The studs of a timber-frame wall stand behind its insulation: they show in the structural view, which leaves the insulation out. */
  const framed = (detail) => {
    if (!H || detail.plane === 'horizontal') return detail;
    const studs = detail.parts.flatMap(({ ref, rotation, position: [x, y], values, free }) => {
      const depth = Number(ref.match(/^isolatielaag\/glaswol-(235|140)$/)?.[1]);
      return depth && rotation === 90 ? [{ group: 'timber', ref: `houten-deel/38x${depth}`, seen: 'left', along: 'y', position: [x - depth, y], length: values.L, stud: depth, free }] : [];
    });
    return { ...detail, behind: [...(detail.behind ?? []), ...studs] };
  };

  const NAME = pick(['HSB-wand', 'Timber-frame wall'], ['CLT-wand', 'CLT wall']);
  return [
    foundation(`fundering-${system}-langsgevel`, 100, false, [`${NAME[0]} met metselwerk op een funderingsbalk en een geïsoleerde kanaalplaatvloer op nokken. De plaat ligt hier met zijn zijkant langs de gevel; kopoplegging kan ook.`, `${NAME[1]} with brickwork on a foundation beam and an insulated hollow-core floor on nibs. The slab lies with its side along the facade here; end bearing is a choice.`]),
    foundation(`fundering-${system}-kopgevel`, 120, true, [`Dragende ${NAME[0]} aan het einde van het blok; de geïsoleerde kanaalplaatvloer ligt met nokken op de funderingsbalk.`, `Load-bearing wall at the end of the terrace; the insulated hollow-core floor bears on the foundation beam with nibs.`]),
    storey(`verdiepingsvloer-${system}-langsgevel`, 100, false, pick(['Houten vloer langs de gevel, tussen twee HSB-elementen; voor de randbalken loopt de isolatie door.', 'Timber floor along the facade, between two timber-frame elements; the insulation runs on in front of the rim joists.'], ['CLT-vloer langs de gevel, tussen twee CLT-wanden; de isolatie loopt voor de vloerrand door.', 'CLT floor along the facade, between two CLT walls; the insulation runs on in front of the floor edge.'])),
    storey(`verdiepingsvloer-${system}-kopgevel`, 120, true, pick(['Houten balken die op het dragende HSB-element van de kopgevel liggen, met een doorgaande randbalk.', 'Joists that bear on the timber-frame element of the gable wall, with a continuous rim joist.'], ['CLT-vloer die op de dragende CLT-wand van de kopgevel ligt; de isolatie loopt voor de vloer door.', 'CLT floor that bears on the CLT gable wall; the insulation runs on in front of it.'])),
    ...party, stair, ...openings, ...corners, ...roofs, ...extension,
  ].map(framed);
}
