// Details for a hall: the twelve places of the demonstration hall, drawn for a steel portal frame.
// The hall is 18 m wide with frames at 6 m centres, eaves at 6 m and a roof of 6 degrees. Heights are
// those above the finished floor. In a section across the facade x = 0 is the outer face of the
// column and the outside lies to the right; in a plan the outside lies below.
const PLACES = [
  ['kolomvoet', 'Fundering met kolomvoet', 'Foundation with column base'], ['plint', 'Gevel op de funderingsbalk', 'Facade on the foundation beam'],
  ['knie', 'Kolom met dakligger', 'Column with roof beam'], ['nok-spant', 'Nok van het spant', 'Ridge of the frame'], ['gording', 'Dak op het spant', 'Roof on the frame'],
  ['dakrand-langs', 'Dakrand met goot', 'Eaves with gutter'], ['dakrand-kop', 'Dakrand van de kopgevel', 'Roof edge of the end wall'], ['gevel-kolom', 'Gevel tegen de kolom', 'Facade against the column'],
  ['hoek-hal', 'Hoek van de gevel', 'Corner of the facade'], ['overheaddeur', 'Overheaddeur, bovenkant', 'Overhead door, head'], ['windverband', 'Windverband op de kolom', 'Bracing on the column'], ['lichtstraat', 'Lichtstraat in de nok', 'Rooflight along the ridge'],
];
const RAD = (6 * Math.PI) / 180;
const [SIN, COS, TAN] = [Math.sin(RAD), Math.cos(RAD), Math.tan(RAD)];
const EAVES = 6000;
const RIDGE = EAVES + 9000 * TAN;
const mm = (v) => Math.round(v * 100) / 100;
/** The layers on the deck, from its underside. */
const [DECK, WOOL, FELT] = [0, 35, 195];
const PURLIN = 200;
const IPE = 450;

export function halls({ flat, up, beyond, line, OVER, UNDER, PEIL, GRADE, level }) {
  const OWN = ['Eigen principedetail voor een demonstratiehal van 18 meter breed met spanten om de 6 meter. Maten zijn gangbare maten, geen berekening.', 'Own principle detail for a demonstration hall 18 metres wide with frames at 6 metre centres. Its sizes are common ones, not the outcome of a calculation.'];
  const SIZES = ['Profielen, platen, bouten, ankers, lassen en wapening zijn een voorbeeld. Ze volgen uit de berekening van de constructeur.', 'Sections, plates, bolts, anchors, welds and reinforcement are an example. They follow from the calculation of the structural engineer.'];
  const FIRE = ['Staal is hier zonder brandwerende bekleding getekend. Of die nodig is, volgt uit de eis aan de constructie en aan de afstand tot de erfgrens.', 'Steel is drawn without fire protection. Whether it is needed follows from the requirement for the structure and the distance to the plot boundary.'];
  const PANEL = ['Sandwichpanelen staan rechtop en zitten met zelfborende schroeven door en door vast op de gevelregels. Aantal en afstand volgen uit de windbelasting en de opgave van de leverancier.', 'Sandwich panels stand upright and are fixed right through to the facade rails with self-drilling screws. Their number and spacing follow from the wind load and the data of the supplier.'];
  const ROOF = ['De dakplaat overspant van gording naar gording. De isolatie ligt in twee lagen met verspringende naden en is hier als \u00e9\u00e9n laag getekend.', 'The deck spans from purlin to purlin. The insulation lies in two layers with staggered joints and is drawn here as one layer.'];
  const AIR = ['De naden van de binnenplaat van het paneel en die van de dampremmende folie zijn luchtdicht afgeplakt of gekit; vul de golven van de dakplaat bij de gevel met profielvullers.', 'The joints of the inner sheet of the panel and those of the vapour-retarding foil are taped or sealed airtight; close the ribs of the deck at the facade with profile fillers.'];
  const LAMBDA = ['De Rc-waarde telt de stalen platen en schroeven niet als koudebrug. Reken met de waarde van het gekozen product.', 'The Rc value does not count the steel sheets and screws as thermal bridges. Use the value of the product chosen.'];

  /** Parts on a roof slope through (x0, y0) at the underside of the deck: u down the slope, v outwards. */
  const slope = (x0, y0, left = false) => {
    const side = left ? -1 : 1;
    const at = (u, v) => [mm(x0 + side * (u * COS + v * SIN)), mm(y0 - u * SIN + v * COS)];
    const put = (group, ref, u, v, L, { turn = 0, flip = false, s, ...more } = {}) => ({ group, ref, position: at(u, v), values: { ...(L ? { L: mm(L) } : {}), ...(s ? { s: mm(s) } : {}) }, rotation: ((left ? 6 : 354) + turn * side + 360) % 360, ...(flip !== left ? { mirror: true } : {}), ...more });
    /** Deck, foil, insulation and roofing from u0 to u1; at a ridge they start plumb. */
    const layers = (u0, u1, { ridge = false, end = u1, top = end } = {}) => {
      const from = (v) => (ridge ? -v * TAN : u0);
      return [
        put('structure', 'dakplaat/langs-35', ridge ? 12 : u0, DECK, u1 - (ridge ? 12 : u0)), put('foil', 'folie/dampremmend', from(WOOL), WOOL, end - from(WOOL)),
        put('insulation', 'isolatielaag/pir-160', from(WOOL), WOOL, end - from(WOOL), ridge ? { s: -160 * TAN } : {}), put('membrane', 'strook/bitumen-5', from(FELT), FELT, top - from(FELT)),
      ];
    };
    /** A purlin with its web at u, open towards the ridge, and the cleat that holds it on the beam. */
    const purlin = (u) => put('structure', 'gording/c200x70', u, -PURLIN, null, { flip: true });
    const cleat = (u) => [put('connector', 'hoeklijn/gordingsteun', u, -PURLIN), ...[-155, -85].map((v) => put('connector', 'schroef/bout-m12x30', u - 10.3, v, null, { mark: ['2x bout M12', '2x bolt M12'] })), put('connector', 'schroef/bout-m16x50', u + 50, -PURLIN + 18.4, null, { turn: 270, mark: ['bout M16', 'bolt M16'] })];
    const screw = (u) => put('cladding', 'schroef/dakschroef-5x200', u, FELT - 1, null, { turn: 270 });
    return { at, put, layers, purlin, cleat, screw };
  };
  /** The underside of the roof beam at a distance from the outer face of the column. */
  const under = (x) => EAVES + x * TAN - (PURLIN + IPE) / COS;
  /** The roof beam from x = -a to x = -b, rising to the left. */
  const beam = (a, b) => flat('structure', 'spantligger/ipe450', -a, mm(under(a)), b - a, { mirror: true });
  const rail = (y) => flat('structure', 'gording/c120x70', 0, y + 70, null, { rotation: 270 });
  const panel = (y, L, x = 120) => up('cladding', 'sandwichpaneel/gevel-130', x, y, L);
  const fixing = (y) => flat('cladding', 'schroef/gevelschroef-6x160', 251, y, null, { rotation: 180 });
  const FACADE = ['Gevel', 'Facade'];
  const wall = (y) => line('gevel', FACADE, [100, y], [251, y]);
  const cast = (x0, x1, y0, y1, more) => flat('structure', 'aangieting/beton', x0, y0, null, { values: { L: x1 - x0, d: y1 - y0 }, ...more });
  const sand = (x0, x1, y0, y1) => flat('ground', 'aanvulling/zand', x0, y0, null, { values: { L: x1 - x0, d: y1 - y0 } });
  const bolts = (x, ys, size = 'm20x70', head = 13) => ys.map((y) => flat('connector', `schroef/bout-${size}`, x - head, y, null, { mark: [`2x${ys.length} bouten M20-8.8`, `2x${ys.length} bolts M20-8.8`] }));

  /** The edge of the roof on the long facade: eaves rail, panel, edge timber, roof and gutter. */
  const eaves = (from, foot) => {
    const roof = slope(0, EAVES);
    return {
      roof,
      parts: [
        rail(5914), panel(foot, 5962 - foot), roof.put('membrane', 'strook/afdichtband-10', 121, -10, 130),
        ...roof.layers(from, 262, { end: 200, top: 262 }), roof.put('timber', 'houten-deel/60x160', 201, WOOL), roof.put('cladding', 'zetwerk/druiprand-hal', 186, FELT + 5),
        flat('cladding', 'dakgoot/bak-hal-200x170', 284, 5945), fixing(5950), roof.purlin(-150),
      ],
    };
  };
  /** The foot of the facade between two frames, on concrete whose top lies at -380. */
  const plinth = () => [
    flat('membrane', 'strook/mortel-30', 40, -380, 270), up('cladding', 'betonplint/plint-270', 40, -350, 700), flat('connector', 'hoeklijn/80x80x8', 120, 350, null, { mirror: true }),
    flat('connector', 'schroef/betonschroef-10x100', 78, 358, null, { rotation: 270 }), flat('insulation', 'isolatielaag/pir-20', 121, 350, 114), flat('cladding', 'zetwerk/lekdorpel-hal', 120, 370), up('insulation', 'isolatielaag/eps-20', 20, -350, 350),
  ];
  const GROUND = -70;
  const paving = (from, to) => flat('ground', 'plaat/betontegel-50', from, GROUND, to - from);
  const floor = (from, to) => [flat('structure', 'betonlaag/vloer-200', from, -200, to - from), flat('insulation', 'isolatielaag/eps-150', from, -350, to - from)];
  const mesh = (from, to) => [-168, -40].map((y) => flat('rebar', 'wapeningsstaaf/b500-8', from + 30, y, to - from - 60, { mark: ['# \u00d88-150 onder en boven', '# \u00d88-150 bottom and top'] }));
  const dots = (xs, y, d, mark, english = mark) => xs.map((x) => flat('rebar', `wapeningsdoorsnede/b500-${d}`, x, y, null, { mark: [mark, english] }));
  /** A pad on its footing: `x` and `b` of the pad, `c` the centre of the footing. */
  const pad = (x, b, c) => [
    flat('structure', `poer/${b}x420`, x, -800), flat('structure', 'poer/1600x400', c - 800, -1200),
    flat('rebar', 'wapeningsstaaf/b500-12', c - 760, -1160, 1520, { mark: ['# \u00d812-150 onder', '# \u00d812-150 bottom'] }), ...dots([-700, -500, -300, -100, 100, 300, 500, 700].map((v) => c + v), -1142, 12, 'kruislings \u00d812-150', 'crosswise \u00d812-150'),
    ...[x + 43, x + b - 55].map((u) => up('rebar', 'wapeningsstaaf/b500-12', u, -1148, 733, { mark: ['stekken \u00d812', 'starter bars \u00d812'] })), ...[-760, -590, -430].map((y) => flat('rebar', 'wapeningsstaaf/b500-8', x + 35, y, b - 70, { mark: ['bgls \u00d88-150', 'links \u00d88-150'] })),
  ];
  const FROST = ['De onderkant van de fundering ligt vorstvrij. Diepte en maat volgen uit het grondonderzoek; bij slappe grond komt de poer op palen.', 'The underside of the foundation lies below the frost line. Its depth and size follow from the soil survey; on soft ground the pad stands on piles.'];
  const SLAB = ['De betonvloer ligt los van de kolommen en de gevel op isolatie en verdicht zand. Dikte, wapening en voegen horen bij de vloerbelasting.', 'The concrete floor lies clear of the columns and the facade, on insulation and compacted sand. Its thickness, reinforcement and joints go with the floor load.'];
  const anchors = (...xs) => xs.map((x) => flat('connector', 'schroef/ankerbout-m24x450', x, -301, null, { rotation: 270, mark: ['4x ankerbout M24', '4x anchor bolt M24'] }));

  const steel = {
    kolomvoet: () => {
      const [L, R] = [-1400, 900];
      return {
        scale: 10, breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-1250, -1320, 750, 700],
        text: ['De kolom staat met een voetplaat en vier ankers op de poer, onder de vloer. De poer loopt aan de buitenkant door onder de betonplint.', 'The column stands on the pad with a base plate and four anchors, below the floor. The pad runs on outside below the concrete plinth.'],
        parts: [
          sand(L, R, -1450, -1200), sand(L, -945, -1200, -380), sand(-945, -450, -800, -380), sand(655, R, -1200, GROUND), sand(410, 655, -800, GROUND), sand(310, 410, -380, GROUND), sand(L, -325, -380, -350), paving(310, R),
          ...pad(-450, 860, -145), ...floor(L, -290), ...mesh(L, -290), cast(0, 20, -350, 0), ...plinth(), panel(380, 700), flat('membrane', 'strook/mortel-30', -325, -380, 360), flat('structure', 'staalligger/plaat-20', -325, -350, 360, { mark: ['voetplaat 20 mm', 'base plate 20 mm'] }),
          up('structure', 'staalligger/flens-14', -14, -330, 1400), up('structure', 'staalligger/hea300-lijf', -276, -330, 1400), up('structure', 'staalligger/flens-14', -290, -330, 1400), ...anchors(-220, -70),
        ],
        levels: [PEIL('betonlaag-1'), UNDER('staalligger-1', 'voetplaat', 'base plate'), OVER('poer-1', 'poer', 'pad'), UNDER('poer-2', 'fundering', 'foundation')],
        sizes: [{ along: 'x', at: -1290, stops: [-945, -450, 410, 655], group: 'structure' }, { along: 'y', at: -1010, stops: [-1200, -800, -380], group: 'structure' }],
        buildUps: [line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [-700, 20], [-700, -350])],
        notes: [['Stel de kolom op moeren of stelplaatjes en sabel de voetplaat daarna onder met krimpvrije mortel. Stort de vloer pas als de kolom vaststaat.', 'Level the column on nuts or shims and then pack the base plate with non-shrink mortar. Cast the floor only when the column is fixed.'], FROST, SLAB, LAMBDA],
      };
    },
    plint: () => {
      const [L, R] = [-1000, 900];
      return {
        breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-600, -1070, 560, 640],
        text: ['Tussen de poeren draagt een funderingsbalk de ge\u00efsoleerde betonplint. De plint vangt stoten en vocht op; daarboven begint het sandwichpaneel.', 'Between the pads a foundation beam carries the insulated concrete plinth. The plinth takes knocks and damp; the sandwich panel starts above it.'],
        parts: [
          sand(L, R, -1200, -980), sand(L, -40, -980, -380), sand(410, R, -980, GROUND), sand(310, 410, -380, GROUND), sand(L, 40, -380, -350), paving(310, R),
          flat('structure', 'funderingsbalk/450x600', -40, -980), ...floor(L, 20), ...mesh(L, 20), ...plinth(), panel(380, 700),
          flat('rebar', 'beugel/8-380x530', -5, -945, null, { mark: ['bgls \u00d88-200', 'links \u00d88-200'] }), ...[-929, -431].flatMap((y) => dots([11, 185, 359], y, 16, '3\u00d816')),
        ],
        levels: [PEIL('betonlaag-1'), OVER('betonplint-1', 'plint', 'plinth'), OVER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
        sizes: [{ along: 'x', at: -1060, stops: [-40, 410], group: 'rebar' }, { along: 'y', at: -100, stops: [-980, -380], group: 'rebar' }],
        buildUps: [wall(560), line('gevel-plint', ['Betonplint', 'Concrete plinth'], [30, 180], [311, 180]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [-350, 20], [-350, -350])],
        notes: [['De plint staat op stelblokjes en is daarna ondersabeld. Zij is met ankers aan de kolommen gekoppeld; die zijn hier niet te zien.', 'The plinth stands on setting blocks and is then packed. Anchors tie it to the columns; they do not show here.'], ['De waterslag heeft afschot naar buiten en een druiprand. Kit of band houdt de naad onder het paneel luchtdicht.', 'The flashing slopes outwards and has a drip. Sealant or tape keeps the joint below the panel airtight.'], FROST, SLAB, PANEL, LAMBDA],
      };
    },
    knie: () => {
      const { roof, parts } = eaves(-1700, 4300);
      const plate = mm(under(310) - 445);
      return {
        scale: 10, breaks: ['left', 'bottom'], subject: 'frame', frame: [-1400, 4650, 560, 6480],
        text: ['De momentvaste knoop van het spant. De ligger is met een kopplaat en bouten aan de kolom verbonden; een vute vergroot de hefboomsarm.', 'The rigid joint of the frame. The beam is connected to the column with an end plate and bolts; a haunch gives the bolts more lever arm.'],
        parts: [
          flat('structure', 'spantkolom/hea300', 0, 4300, mm(EAVES - PURLIN / COS - 4300), { mirror: true }), up('structure', 'staalligger/plaat-20', -310, plate, 890, { mark: ['kopplaat 20 mm', 'end plate 20 mm'] }), beam(310, 2100), flat('structure', 'vute/ipe450-1500x420', -310, mm(under(310)), null, { mirror: true }),
          flat('structure', 'staalligger/schot-12', -276, mm(under(310) - 418), 262), ...bolts(-310, [5000, 5270, 5640, 5750]), ...parts, rail(4800), fixing(4835), ...roof.cleat(-150), roof.purlin(-1350), ...roof.cleat(-1350),
        ],
        buildUps: [], notes: [['De kopplaat op de kolom en het schot onderin brengen de krachten uit de bovenflens en de vute over. Lassen zijn niet getekend.', 'The cap plate and the lower stiffener in the column take the forces from the top flange and the haunch. Welds are not drawn.'], ['Een kniesteun van de gording of gevelregel naar de binnenflens steunt de ligger en de kolom tegen kip; hij is hier niet getekend.', 'A fly brace from the purlin or rail to the inner flange holds beam and column against lateral buckling; it is not drawn here.'], ROOF, PANEL, FIRE],
      };
    },
    'nok-spant': () => {
      const [right, left] = [slope(0, RIDGE), slope(0, RIDGE, true)];
      const low = RIDGE - (PURLIN + IPE) / COS;
      return {
        scale: 10, breaks: ['left', 'right'], subject: 'frame', frame: [-900, 6080, 900, 7250],
        text: ['De twee liggers van het spant komen in de nok met kopplaten tegen elkaar. De plaat steekt onder de ligger uit, zodat de onderste bouten ver van de drukkant zitten.', 'The two beams of the frame meet at the ridge with end plates. The plate stands out below the beam, so that the lower bolts lie far from the compressed side.'],
        parts: [
          flat('structure', 'spantligger/ipe450', -1220, mm(low - 1220 * TAN), 1200), flat('structure', 'spantligger/ipe450', 1220, mm(low - 1220 * TAN), 1200, { mirror: true }), ...[-20, 0].map((x) => up('structure', 'staalligger/plaat-20', x, mm(low - 100), 550, { mark: ['2x kopplaat 20 mm', '2x end plate 20 mm'] })),
          ...bolts(-20, [low - 55, low + 70, low + 370].map(mm), 'm20x75'), ...[left, right].flatMap((r) => [...r.layers(0, 1200, { ridge: true }), r.purlin(190), ...r.cleat(190), r.screw(420)]), flat('membrane', 'zetwerk/nokplaat-hal', 0, mm(RIDGE + 1)),
        ],
        buildUps: [line('hellend-dak', ['Dak', 'Roof'], [600, 6860], [600 + 260 * SIN, 6860 + 260 * COS])],
        notes: [['Bij deze hal ligt in de middelste vakken een lichtstraat over de nok. Dit detail geldt waar het dak dicht is.', 'In the middle bays of this hall a rooflight lies over the ridge. This detail holds where the roof is closed.'], ROOF, LAMBDA, FIRE],
      };
    },
    gording: () => {
      const roof = slope(-4500, EAVES + 4500 * TAN);
      return {
        breaks: ['left', 'right', 'bottom'], subject: 'roof', frame: [-5000, 6060, -4000, 6800],
        text: ['Een C-gording draagt de dakplaat van spant naar spant. Een gordingsteun van hoekstaal houdt hem rechtop op de spantligger.', 'A C purlin carries the deck from frame to frame. A cleat of angle steel holds it upright on the frame beam.'],
        parts: [flat('structure', 'spantligger/ipe450', -3700, mm(under(3700)), 1600, { mirror: true }), roof.purlin(20), ...roof.cleat(20), ...roof.layers(-800, 800), roof.screw(-15), roof.screw(-330)],
        buildUps: [line('hellend-dak', ['Dak', 'Roof'], [-4250, 6435], [-4250 + 240 * SIN, 6435 + 240 * COS])],
        notes: [['De open kant van de gording wijst naar de nok, zodat zijn eigen wringing de dakhelling tegenwerkt. Gordingen liggen hart op hart ongeveer 1,5 meter.', 'The open side of the purlin faces the ridge, so that its own twist works against the slope. Purlins lie at about 1.5 metre centres.'], ['Schroef de dakbedekking met de isolatie door de bovenflens van de dakplaat. Het aantal schroeven volgt uit de windzuiging.', 'Fix the roofing and insulation through the top flange of the deck. The number of screws follows from the wind suction.'], ROOF, AIR, LAMBDA, FIRE],
      };
    },
    'dakrand-langs': () => {
      const { roof, parts } = eaves(-900, 5000);
      return {
        breaks: ['left', 'bottom'], subject: 'roof', frame: [-620, 5480, 560, 6330],
        text: ['Het dak loopt over het gevelpaneel heen en watert af in een goot aan de buitenkant. Lekt de goot, dan blijft het water buiten.', 'The roof runs over the facade panel and drains into a gutter on the outside. If the gutter leaks, the water stays outside.'],
        parts: [...parts, roof.screw(-120)], behind: [],
        levels: [{ ...level('bottom', 'dakgoot-1', 'ok. goot', 'u/s gutter', { datum: true }) }], datumAt: 5945,
        buildUps: [wall(5640), line('hellend-dak', ['Dak', 'Roof'], [-400, 6030], [-400 + 240 * SIN, 6030 + 240 * COS])],
        notes: [['De goot hangt aan beugels in de randregel en heeft afschot naar de afvoeren. Reken de goot en de afvoeren uit op de neerslag van het hele dakvlak.', 'The gutter hangs on brackets in the edge timber and falls to the outlets. Size the gutter and outlets for the rain on the whole roof.'], ['De randregel is verduurzaamd hout en sluit de isolatie op. De bovenste gevelregel steunt het paneel en de rand van de dakplaat.', 'The edge timber is treated and holds the insulation. The top facade rail supports the panel and the edge of the deck.'], ROOF, PANEL, AIR, LAMBDA],
      };
    },
    'dakrand-kop': () => {
      const Y = Math.round(EAVES + 5500 * TAN);
      return {
        breaks: ['left', 'bottom'], subject: 'roof', frame: [-620, Y - 720, 560, Y + 520],
        text: ['Doorsnede in de lengte van de hal. Het gevelpaneel loopt door tot boven het dak; de gordingen steken over het laatste spant uit tot aan de gevel.', 'Section along the hall. The facade panel runs on above the roof; the purlins reach over the last frame up to the facade.'],
        parts: [
          flat('structure', 'staalprofiel/ipe450', -95, Y - PURLIN - IPE), flat('structure', 'gordinglengte/c200', -900, Y - PURLIN, 1060), flat('structure', 'gording/c120x70', 150, Y - 480, null, { rotation: 270 }), flat('connector', 'hoeklijn/100x100x10', 270, Y, null, { rotation: 180 }),
          panel(Y - 1000, 1380, 270), ...[Y - 515, Y - 50].map((y) => flat('cladding', 'schroef/gevelschroef-6x160', 401, y, null, { rotation: 180 })),
          flat('structure', 'dakplaatgolf/dwars-35', -1184, Y), flat('foil', 'folie/dampremmend', -900, Y + 35, 1170), flat('insulation', 'isolatielaag/pir-160', -900, Y + 35.2, 1170), flat('membrane', 'strook/bitumen-5', -900, Y + 195.2, 1170), up('membrane', 'strook/bitumen-5', 265, Y + 200.2, 180),
          flat('board', 'plaat/multiplex-18', 265, Y + 380.2, 140), flat('membrane', 'strook/bitumen-5', 262, Y + 398.2, 146), flat('cladding', 'muurafdekking/aluminium-60', 255, Y + 347, 160),
          flat('cladding', 'schroef/dakschroef-5x200', -192, Y + 199.2, null, { rotation: 270 }),
        ],
        levels: [{ ...level('top', 'gordinglengte-1', 'bk. gording', 'top of purlin', { datum: true }) }, OVER('strook-1', 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')], datumAt: Y,
        buildUps: [line('gevel', FACADE, [250, Y - 250], [401, Y - 250]), line('dak', ['Dak', 'Roof'], [-450, Y], [-450, Y + 201])],
        notes: [['De hoogtematen gelden voor een plek op 5,5 meter uit de lange gevel; de dakrand loopt met de helling mee.', 'The levels hold for a place 5.5 metres from the long facade; the roof edge follows the slope.'], ['De kolommen van de kopgevel dragen de gevelregels en steunen boven tegen het laatste spant. Ze liggen buiten deze doorsnede.', 'The columns of the end wall carry the rails and lean against the last frame at the top. They lie outside this section.'], ROOF, PANEL, AIR, LAMBDA],
      };
    },
    'gevel-kolom': () => ({
      plane: 'horizontal', breaks: ['left', 'right'], subject: 'facade', frame: [-560, -330, 560, 380],
      text: ['Horizontale doorsnede ter hoogte van een gevelregel. De regel loopt voor de kolom langs en houdt het paneel vrij van het staal van het spant.', 'Horizontal section at the level of a facade rail. The rail runs past the column and keeps the panel clear of the steel of the frame.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('structure', 'gordinglengte/c120', -700, -120, 1400), flat('cladding', 'sandwichpaneel/gevel-130', -700, -250, 875), up('membrane', 'strook/afdichtband-10', 175, -250, 130), flat('cladding', 'sandwichpaneel/gevel-130', 185, -250, 515),
        ...[-90, 90].map((x) => flat('connector', 'schroef/bout-m16x50', x, -12.9, null, { rotation: 90, mark: ['2x bout M16', '2x bolt M16'] })), ...[-325, 75, 285].map((x) => flat('cladding', 'schroef/gevelschroef-6x160', x, -251, null, { rotation: 90 })),
      ],
      buildUps: [line('gevel', FACADE, [430, -120], [430, -251])],
      notes: [['Panelen hebben in werkelijkheid een messing en groef met band; de naad is hier vereenvoudigd getekend.', 'In reality panels have a tongue and groove with tape; the joint is simplified here.'], ['Laat de gevelregel op een kolom kunnen schuiven bij een lange gevel, zodat hij door warmte kan uitzetten.', 'Let the rail slide on a column in a long facade, so that it can expand when it warms up.'], PANEL, AIR, LAMBDA, FIRE],
    }),
    'hoek-hal': () => ({
      plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', frame: [-520, -360, 560, 620],
      text: ['Horizontale doorsnede over de hoek van de lange gevel en de kopgevel. Het paneel van de kopgevel loopt door; hoekzetwerk dekt de kopse kant af.', 'Horizontal section through the corner of the long facade and the end wall. The panel of the end wall runs on; a corner flashing covers its cut edge.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('structure', 'gordinglengte/c120', -168, -120, 900), up('structure', 'gordinglengte/c120', -270, -18, 800), flat('connector', 'hoeklijn/100x100x10', -270, -120),
        up('cladding', 'sandwichpaneel/gevel-130', -400, -250, 1000, { mirror: false }), up('membrane', 'strook/afdichtband-10', -270, -250, 130), flat('cladding', 'sandwichpaneel/gevel-130', -260, -250, 1000), flat('cladding', 'zetwerk/hoekprofiel-hal', -402, -252),
        flat('connector', 'schroef/bout-m16x50', 80, -12.9, null, { rotation: 90, mark: ['bout M16', 'bolt M16'] }), ...[-205, 330].map((x) => flat('cladding', 'schroef/gevelschroef-6x160', x, -251, null, { rotation: 90 })), ...[-60, 330].map((y) => flat('cladding', 'schroef/gevelschroef-6x160', -401, y, null, { rotation: 0 })),
      ],
      buildUps: [line('gevel', FACADE, [400, -120], [400, -251]), line('gevel-kop', ['Kopgevel', 'End wall'], [-270, 480], [-401, 480])],
      notes: [['Een doorgaande hoeklijn verbindt de twee panelen aan de binnenkant. De regels van de kopgevel zitten met een hoekstuk aan de kolom vast; dat is hier niet getekend.', 'A continuous angle connects the two panels on the inside. A bracket fixes the rails of the end wall to the column; it is not drawn here.'], ['Zaag de binnenplaat van het doorgaande paneel bij de hoek door als een koudebrug bezwaarlijk is.', 'Cut the inner sheet of the panel that runs on at the corner where a thermal bridge matters.'], PANEL, AIR, LAMBDA],
    }),
    overheaddeur: () => ({
      breaks: ['bottom', 'top'], subject: 'opening', frame: [-780, 3820, 480, 4960],
      text: ['Een koker boven de opening draagt het gevelpaneel en het loopwerk van de deur. Het deurblad sluit aan de binnenkant tegen de koker aan.', 'A hollow section above the opening carries the facade panel and the running gear of the door. The leaf closes against it on the inside.'],
      parts: [
        flat('structure', 'staalprofiel/koker-120x5', 0, 4320), panel(4320, 1000), flat('insulation', 'isolatielaag/pir-20', 0, 4300, 250), flat('cladding', 'zetwerk/deurkader-hal', 0, 4298), fixing(4400),
        ...[[3500, 498], [4000, 380]].map(([y, L]) => up('finish', 'sandwichpaneel/deur-40', -62, y, L)), up('membrane', 'strook/deurrubber-20', -21, 4335, 40),
        flat('connector', 'deurloopwerk/looprail', -92, 3550), flat('connector', 'deurloopwerk/looprol', -112, 4345), flat('connector', 'deurloopwerk/looprol', -112, 3995), flat('connector', 'deurloopwerk/torsieveer', -130, 4790),
      ],
      levels: [{ ...level('bottom', 'zetwerk-1', 'dagmaat deur', 'clear height of door', { datum: true }) }, UNDER('staalprofiel-1', 'koker', 'hollow section')], datumAt: 4298,
      buildUps: [wall(4700)],
      notes: [['De koker zit met kopplaten tussen twee stijlen. Neem de ruimte boven en naast de opening over van de leverancier van de deur.', 'The hollow section is bolted between two posts with end plates. Take the room above and beside the opening from the supplier of the door.'], ['Rail, rollen en torsieveer zijn vereenvoudigd en liggen achter de doorsnede.', 'Track, rollers and torsion spring are simplified and lie behind the section.'], ['Een deur van 40 mm haalt een U-waarde rond 1,0 tot 1,5 W/m\u00b2K, afhankelijk van maat en product.', 'A door of 40 mm reaches a U value of about 1.0 to 1.5 W/m\u00b2K, depending on size and product.'], PANEL, AIR],
    }),
    windverband: () => {
      const [L, R] = [-1300, 1300];
      const turn = 40.7;
      const [px, py] = [4.25 + 130, 330];
      const c = Math.cos((turn * Math.PI) / 180); const s = Math.sin((turn * Math.PI) / 180);
      return {
        scale: 10, breaks: ['left', 'right', 'top'], subject: 'frame', frame: [-950, -1290, 950, 740],
        text: ['Doorsnede evenwijdig aan de lange gevel, door het hart van de kolom. Een trekstang brengt de wind op de kopgevel naar de fundering.', 'Section parallel to the long facade, through the centre of the column. A tie rod takes the wind on the end wall to the foundation.'],
        parts: [
          sand(L, R, -1450, -1200), sand(L, -800, -1200, -380), sand(-800, -300, -800, -380), sand(800, R, -1200, -380), sand(300, 800, -800, -380), sand(L, -160, -380, -350), sand(160, R, -380, -350),
          ...pad(-300, 600, 0), ...floor(L, -160), ...floor(160, R), ...mesh(L, -160), ...mesh(160, R), ...[[-160, -4.25], [4.25, 160]].map(([a, b]) => cast(a, b, -330, 0, { mark: ['aanstorten na het stellen', 'cast after setting'] })),
          flat('membrane', 'strook/mortel-30', -160, -380, 320), flat('structure', 'staalligger/plaat-20', -160, -350, 320, { mark: ['voetplaat 20 mm', 'base plate 20 mm'] }), up('structure', 'staalligger/hea300-lijfdikte', -4.25, -330, 1500), ...anchors(-80, 80),
          flat('structure', 'schetsplaat-gaffel/200x260x12', 4.25, 200), flat('structure', 'schetsplaat-gaffel/gaffel-m24', px, py, null, { rotation: turn }), flat('structure', 'trekstang/m24', mm(px + 100 * c + 12 * s), mm(py + 100 * s - 12 * c), 1500, { rotation: turn }),
        ],
        behind: [beyond('structure', 'staalprofiel/hea300', 'bottom', 'y', -150, 0, 1170)],
        levels: [PEIL('betonlaag-1'), UNDER('staalligger-1', 'voetplaat', 'base plate'), OVER('poer-1', 'poer', 'pad'), UNDER('poer-2', 'fundering', 'foundation')],
        sizes: [{ along: 'x', at: -1290, stops: [-800, -300, 300, 800], group: 'structure' }, { along: 'y', at: -870, stops: [-1200, -800, -380], group: 'structure' }],
        buildUps: [], notes: [['De stangen kruisen in het vak en werken alleen op trek. Een spanmoer brengt ze op spanning.', 'The rods cross in the bay and work in tension only. A turnbuckle tightens them.'], ['De hartlijn van de stang hoort de kolom bij de voetplaat te snijden; een hogere aansluiting geeft een moment in de kolom. Laat dat narekenen.', 'The axis of the rod should meet the column at the base plate; a higher connection gives a moment in the column. Have that checked.'], ['De ankers en de poer krijgen hier ook trek en dwarskracht. Het gewicht van de poer en de grond moet het opwaaien tegenhouden.', 'The anchors and the pad also take tension and shear here. The weight of pad and soil has to resist the uplift.'], FROST],
      };
    },
    lichtstraat: () => {
      const roof = slope(900, RIDGE - 900 * TAN);
      const Y = roof.at(0, 0)[1];
      const top = Y + 35 + 320 + 40;
      const tilt = (15 * Math.PI) / 180;
      const [gx, gy] = [1002, top + 5];
      return {
        breaks: ['left', 'right'], subject: 'roof', frame: [440, 6560, 1560, 7440],
        text: ['De lichtstraat ligt over de nok en staat aan beide kanten op een ge\u00efsoleerde stalen opstand. De dakbedekking loopt tegen de opstand op tot onder het voetprofiel.', 'The rooflight lies over the ridge and stands on an insulated steel upstand on both sides. The roofing runs up the upstand to below the base profile.'],
        parts: [
          roof.purlin(72), ...roof.layers(2, 900, { end: 900 }), flat('structure', 'zetwerk/opstand-hal', 900, mm(Y + 36)), up('insulation', 'isolatielaag/pir-60', 903, mm(Y + 36), 318), flat('timber', 'houten-deel/60x40', 902, mm(Y + 356)),
          up('membrane', 'strook/bitumen-5', 963, mm(Y + 192), 204), flat('membrane', 'strook/epdm-2', 902, mm(top + 1), 66), flat('frame', 'lichtstraatprofiel/voet-80', 896, mm(top + 3)),
          { group: 'glass', ref: 'lichtplaat/polycarbonaat-32', position: [mm(gx), mm(gy - 6)], values: { L: 700 }, rotation: 345, mirror: true }, roof.screw(180),
        ],
        levels: [{ ...level('top', 'houten-deel-1', 'bk. opstand', 'top of upstand', { datum: true }) }], datumAt: mm(top),
        buildUps: [line('hellend-dak', ['Dak', 'Roof'], [1350, 6780], [1350 + 260 * SIN, 6780 + 260 * COS])],
        notes: [['De opstand is minstens 150 mm hoger dan de dakbedekking. Kies een lichtstraat die doorvalveilig is, of leg er een net onder.', 'The upstand stands at least 150 mm above the roofing. Choose a rooflight that resists a person falling through, or put a net below it.'], ['Condens aan de binnenkant loopt via het voetprofiel naar buiten. Plaat, profiel en tussenspanten geeft de leverancier.', 'Condensation on the inside drains outwards through the base profile. The supplier gives sheet, profile and glazing bars.'], ['Rook- en warmteafvoer kan in de lichtstraat komen; dat hoort bij het brandveiligheidsplan.', 'Smoke and heat vents can be placed in the rooflight; that belongs to the fire safety plan.'], ROOF, LAMBDA],
      };
    },
  };

  return PLACES.map(([place, nl, en], i) => {
    const { notes, datumAt, ...d } = steel[place]();
    // At 1:10 insulation is only named where it says so itself.
    if (d.scale === 10) for (const p of d.parts) { const [, kind, size] = /isolatielaag\/([a-z]+)-(\d+)$/.exec(p.ref) ?? []; if (kind) p.mark ??= [0, 1].map(() => `${kind.toUpperCase()}, ${size} mm`); }
    return { id: `hal-${place}-staal`, place, number: `H-${String(i + 1).padStart(2, '0')}`, names: [nl, en], systems: [{ system: 'staal' }], own: true, ...d, ...(d.levels && datumAt ? { datumAt } : {}), notes: [OWN, ...notes, SIZES] };
  });
}
