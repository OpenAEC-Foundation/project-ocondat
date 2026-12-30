// The heat models of the details that do not carry one of their own: which way the drawing runs on
// beyond its edges, where the air is, and over what length each build-up counts. The air starts in
// small boxes and fills what is open up to the parts, so it follows every choice of the detail.

const AIR = { side: 0.13, up: 0.1, down: 0.17 };
const CAVITY = 0.13;
const OPEN = 0.04;
/** A small box of air at a point. */
const air = (side, x, y, r) => ({ side, x0: x - 10, y0: y - 10, x1: x + 10, y1: y + 10, resistance: typeof r === 'number' ? { side: r, up: r, down: r } : r });
const room = (x, y) => air('inside', x, y, AIR);
const cavity = (x, y) => air('outside', x, y, CAVITY);
const open = (x, y) => air('outside', x, y, OPEN);
const cut = (edge, at, extend = 1000) => ({ edge, at, extend });
const wall = (edge, inner, outer, more = {}) => ({ buildUp: 'gevel', edge, inner, ...(outer === undefined ? {} : { outer }), rsi: 0.13, rse: 0.13, ...more });
const roof = (edge, inner, outer, more = {}) => ({ buildUp: 'dak', edge, inner, ...(outer === undefined ? {} : { outer }), rsi: 0.1, rse: 0.04, ...more });
/** A flank that ends at a cut across is measured from a point. */
const placed = ({ inner, outer, ...flank }) => ({ ...flank, ...(Array.isArray(inner) ? { innerAt: inner } : { inner }), ...(outer === undefined ? {} : Array.isArray(outer) ? { outerAt: outer } : { outer }) });
const model = (cuts, zones, flanks, more = {}) => ({ inside: 20, outside: 0, nta: {}, fill: true, leaveOut: ['cladding', 'connector'], cuts, zones, flanks: flanks.map(placed), ...more });
const window = (reveals) => ({ alone: true, nta: { reveals } });
const PANE = (at, pane = 'isolatieglas-1') => window([{ pane, at }]);

/* The pitched roof of 40 degrees through (x, y) on its inner face; it runs up to the left, or down to the right. */
const [COS, SIN] = [Math.cos((40 * Math.PI) / 180), Math.sin((40 * Math.PI) / 180)];
const mm = (v) => Math.round(v * 1e4) / 1e4;
const THICK = 297;
const slope = (x0, y0, side = 1) => ({
  /** The point u along the inner face, down to the right (or down to the left). */
  at: (u) => [mm(x0 + side * u * COS), mm(y0 - u * SIN)],
  /** The point of the outer face straight above x. */
  over: (x) => [x, mm(y0 - side * (x - x0) * (SIN / COS) + THICK / COS)],
  down: [mm(side * COS), mm(-SIN)],
  up: [mm(-side * COS), mm(SIN)],
});
const PITCH = 'hellend-dak';

/** By the system of a house: the inner face of the wall, the reveals of an opening. */
const HOUSE = { ks: { face: 690, sill: 618, head: 587.5, jamb: 257.5 }, clt: { face: 687.5, sill: 618, head: 587.5, jamb: 257.5 }, hsb: { face: 701.5, sill: 613, head: 592.5, jamb: 262.5 } };

const sill = ({ sill: at }) => model([cut('bottom', 0)], [room(400, 500), cavity(990, 200), open(1220, 900)], [wall('bottom', at, 600)], PANE(at));
const head = ({ head: at }) => model([cut('top', 1240)], [room(400, 800), cavity(990, 1050), open(1220, 350)], [wall('top', at, 600)], PANE(at));
const jamb = ({ jamb: at }) => model([cut('right', 900)], [room(100, 480), cavity(600, 120), open(100, -80)], [wall('right', at, 270)], PANE(at));
/** A door has no pane: it counts whole, up to the edge of its frame. */
const doorHead = () => model([cut('top', 1240)], [room(400, 800), cavity(990, 1050), open(1220, 350)], [wall('top', 600, 600)], { alone: true });

const eaves = ({ face }, ceiling) => {
  const s = slope(680, 660);
  const out = s.over(970);
  return model(
    [cut('left', 0), cut('bottom', 0), { edge: 'top', from: s.at(-985), along: s.up, extend: 500 }],
    [room(300, 100), room(300, 700), cavity(990, 100), open(1250, 1300)],
    [wall('bottom', ceiling, out[1], { nta: 660 }), { buildUp: PITCH, edge: 'top', inner: [680, 660], outer: out, rsi: 0.1, rse: 0.04 }],
  );
};

const extensionRoof = ({ face }) => model(
  [cut('left', 0, 1500), cut('bottom', 0)], [room(300, 200), cavity(990, 200), open(400, 1020)],
  [wall('bottom', 525, 905), roof('left', face, 970)],
);
/** Where the old outer wall stands on a beam above the opening to the extension. */
const breakthrough = ({ face }, { ceiling, top }) => model(
  [cut('left', 0), cut('right', 1700, 1500), cut('top', 1300)], [room(400, 1100), room(1200, ceiling - 50), cavity(990, 1200), open(1500, 1000)],
  [wall('top', 790, top), roof('right', face, 970)], { leaveOut: ['cladding', 'connector', 'membrane'] },
);
const innerCorner = (face) => model([cut('left', 0), cut('bottom', 0)], [room(500, 960), room(960, 500), cavity(300, 620), cavity(620, 300)], [wall('left', face, 640), wall('bottom', face, 640)]);

/** A threshold on the foundation: the ground floor on one side, paving on the other. */
const threshold = (front) => model(
  [cut('left', 0, 3309), cut('right', 1360, 20000), cut('bottom', -440, 20000)], [room(300, 1200), { ...cavity(990, 700), deep: false }, open(1250, 1300)],
  [{ buildUp: 'begane-grondvloer', edge: 'left', inner: front, rsi: 0.17, rse: 0.04, ground: { wall: 1110 - front, conductivity: 2 } }], { alone: true, nibs: { spacing: 1000, length: 200 } },
);

const ridge = () => {
  const [r, l] = [slope(800, 500), slope(800, 500, -1)];
  const side = (edge) => ({ buildUp: PITCH, edge, inner: [800, 500], outer: r.over(800), rsi: 0.1, rse: 0.04 });
  return model([{ edge: 'right', from: r.at(1185), along: r.down, extend: 300 }, { edge: 'left', from: l.at(1185), along: l.down, extend: 300 }], [room(800, 200), open(300, 1050), open(1300, 1050)], [side('left'), side('right')]);
};
const dormerSill = () => {
  const s = slope(700, 500);
  const out = s.over(709.5);
  return model(
    [{ edge: 'bottom', from: s.at(1185), along: s.down, extend: 300 }], [room(430, 700), room(900, 100), open(1300, 900)],
    [wall('left', 500, out[1], { to: 1120, rse: 0.04 }), { buildUp: PITCH, edge: 'bottom', inner: [700, 500], outer: out, rsi: 0.1, rse: 0.04 }], PANE(1120),
  );
};
const dormerSlope = () => {
  const s = slope(600, 500);
  return model(
    [{ edge: 'left', from: s.at(-1380), along: s.up, extend: 100 }, cut('right', 1300)], [room(300, 480), open(1000, 1300)],
    [{ buildUp: PITCH, edge: 'left', inner: [600, 500], outer: s.over(609), rsi: 0.1, rse: 0.04 }, roof('right', 600, 609)],
  );
};

const MODELS = {
  ...Object.fromEntries(Object.entries(HOUSE).flatMap(([system, h]) => [
    [`kozijn-${system}-onderdorpel`, sill(h)], [`kozijn-${system}-bovendorpel`, head(h)], [`kozijn-${system}-stijl`, jamb(h)], [`voordeur-${system}-bovendorpel`, doorHead()],
    [`dakvoet-${system}`, eaves(h, { ks: 300, hsb: 209.5, clt: 300 }[system])],
  ])),
  'dakrand-aanbouw': extensionRoof(HOUSE.ks), 'aanbouw-hsb-dakrand': extensionRoof(HOUSE.hsb), 'aanbouw-clt-dakrand': extensionRoof(HOUSE.clt),
  'aanbouw-doorbraak': breakthrough(HOUSE.ks, { ceiling: 310, top: 680 }),
  'aanbouw-hsb-doorbraak': breakthrough(HOUSE.hsb, { ceiling: 235, top: 605 }),
  'aanbouw-clt-doorbraak': breakthrough(HOUSE.clt, { ceiling: 250, top: 617 }),
  'gevelhoek-aanbouw': innerCorner(920), 'aanbouw-hsb-gevelhoek': innerCorner(909), 'aanbouw-clt-gevelhoek': innerCorner(922.5),
  'fundering-ks-voordeur': threshold(936), 'fundering-schuifpui': threshold(928),
  'nok-hellend-dak': ridge(), 'dakkapel-onderdorpel': dormerSill(), 'dakkapel-hellend-dak': dormerSlope(),
  'dakkapel-dakrand': model([cut('left', 0)], [room(400, 400), open(1150, 700), open(500, 1060)], [roof('left', 860)], PANE(587.5)),
  'dakkapel-zijwang': model([cut('left', 0), cut('top', 1240)], [room(500, 450), room(860, 900), open(300, 1100)], [wall('top', 500, 797, { rse: 0.13 }), { buildUp: PITCH, edge: 'left', inner: 810, outer: 588, rsi: 0.1, rse: 0.04 }], { leaveOut: ['cladding', 'connector', 'membrane'] }),
  'appartement-dak-woningscheiding': model([cut('left', 0, 1500), cut('right', 1600, 1500), cut('bottom', 0)], [room(300, 200), room(1300, 200), open(400, 950)], [roof('left', 640, 800), roof('right', 960, 800)], { nta: { middle: true } }),
  'lichtkoepel-plat-dak': model([cut('left', 0)], [room(300, 450), room(1000, 800), open(300, 1160)], [roof('left', 718, 618)], { alone: true }),
  'appartement-galerij': model([cut('left', 0), cut('bottom', 0)], [room(400, 200), room(400, 1200), cavity(990, 200), open(1700, 1200)], [wall('bottom', 440, 720, { nta: 720 })], { alone: true }),
  'appartement-geveldrager': model([cut('left', 0), cut('bottom', 0), cut('top', 1320)], [room(300, 200), room(300, 1100), cavity(990, 200), cavity(990, 1100)], [wall('top', 790, 700), wall('bottom', 440, 700)], { nta: { middle: true } }),
};

/* Halls. The steel frame inside only touches the envelope here and there, so it is no linear bridge. */
const STEEL = ['gording/', 'gordinglengte/', 'spantkolom/', 'spantligger/', 'dakligger/', 'staalligger/', 'vute/', 'hoeklijn/', 'staalprofiel/ipe', 'staalprofiel/hea', 'staalprofiel/heb'];
const ALONG = { left: [-1, 0], right: [1, 0], bottom: [0, -1], top: [0, 1] };
/** A cut across layers that end at different places: they all run on to the same end. */
const across = (edge, at, extend = 500) => ({ edge, from: ALONG[edge][0] ? [at, 0] : [0, at], along: ALONG[edge], extend });
const hall = (cuts, zones, flanks, more = {}) => model(cuts, zones, flanks, { leaveOut: ['cladding', 'connector', ...STEEL], ...more });
/** The facades: how far their inner and outer faces lie from the steel, and whether air passes behind the cladding. */
const FACES = { '': [120, 250, OPEN], '-binnendoos': [1, 191, CAVITY], '-gevelplaat': [1, 191, CAVITY], '-beton': [40, 330, OPEN] };
const point = (edge, v) => (ALONG[edge][0] ? [v, 0] : [0, v]);
/** A flank up to a cut across; an outer length is left out where it says nothing. */
const side = (buildUp, edge, inner, outer, rse, rsi = 0.13) => ({ buildUp, edge, inner: point(edge, inner), ...(outer === undefined ? {} : { outer: point(edge, outer) }), rsi, rse });

/* The roof of a hall: 6 degrees, or flat on deep profiled sheets. */
const PITCHED = { tan: Math.tan((6 * Math.PI) / 180), cos: Math.cos((6 * Math.PI) / 180), sin: Math.sin((6 * Math.PI) / 180) };
const pitch = (x0, y0) => {
  const y = (x) => mm(y0 - Math.abs(x) * PITCHED.tan + Math.abs(x0) * PITCHED.tan);
  return { inner: (x) => [x, y(x)], outer: (x) => [x, mm(y(x) + 200 / PITCHED.cos)] };
};
const incline = (edge, inner, outer) => ({ buildUp: PITCH, edge, inner, outer, rsi: 0.1, rse: 0.04 });

const hallModels = ([kind, [face, back, rse]]) => {
  const out = (x, y) => air('outside', x, y, rse);
  const plinth = kind === '-beton' ? null : 360;
  const base = plinth === null ? 0 : plinth;
  // The eaves: the facade ends below a pitched roof, or runs up past a flat one.
  const slopeOf = { inner: (x) => [x, mm(6041.7 - (x + 398.8) * PITCHED.tan)], outer: (x) => [x, mm(6041.7 - (x + 398.8) * PITCHED.tan + 200 / PITCHED.cos)] };
  const parapet = (dx, bottom, low, high) => hall(
    [across('left', -890), across('bottom', bottom)], [room(-600, bottom + 250), out(dx + back + 200, bottom + 500), open(-600, high + 120)],
    [side('gevel', 'bottom', low, high, rse), side('dak', 'left', dx + face, dx + back, 0.04, 0.1)],
  );
  const opening = (edge, at, alone, more) => hall([across(edge, more.cut)], more.zones, [side('gevel', edge, at, at, rse)], { alone });
  const DOOR = ['finish/sandwichpaneel/deur'];
  return {
    [`hal-plint-staal${kind}`]: hall(
      [across('left', -990, 3000), across('right', 890, 20000), across('bottom', -1190, 19000), across('top', 1060)], [room(-400, 300), out(700, 700)],
      [side('gevel', 'top', base, undefined, rse), ...(plinth === null ? [] : [{ buildUp: 'gevel-plint', edge: 'top', to: plinth, inner: 0, rsi: 0.13, rse: 0.04 }]),
        { buildUp: 'begane-grondvloer', edge: 'left', inner: [40, 0], rsi: 0.17, rse: 0.04, ground: { wall: kind === '-beton' ? 290 : 270, conductivity: 2 } }],
    ),
    [`hal-dakrand-langs-staal${kind}`]: hall(
      [{ edge: 'left', from: slopeOf.inner(-880), along: [mm(-PITCHED.cos), mm(PITCHED.sin)], extend: 500 }, across('bottom', 5010)], [room(-600, 5400), out(700, 5500), open(-300, 6400)],
      [side('gevel', 'bottom', slopeOf.inner(face)[1], slopeOf.outer(back)[1], rse), incline('left', slopeOf.inner(face), slopeOf.outer(back))],
    ),
    [`hal-dakrand-langs-staal-plat${kind}`]: parapet(0, 5010, 6000, 6271),
    [`hal-dakrand-kop-staal${kind}`]: parapet(150, 5590, 6578, 6778),
    [`hal-dakrand-kop-staal-plat${kind}`]: parapet(150, 5010, 6000, 6271),
    [`hal-gevel-kolom-staal${kind}`]: hall([across('left', -690), across('right', 690)], [room(400, 200), room(-400, 200), out(0, -back - 150)], [side('gevel', 'left', 0, 0, rse), side('gevel', 'right', 0, 0, rse)]),
    [`hal-hoek-hal-staal${kind}`]: hall(
      [across('right', 715), across('top', 725)], [room(450, 500), out(200, -back - 150), out(-back - 300, 200)],
      [side('gevel', 'right', -face - 150, -back - 150, rse), side('gevel-kop', 'top', -face, -back, rse)],
    ),
    [`hal-overheaddeur-staal${kind}`]: opening('top', 4300, DOOR, { cut: 5290, zones: [room(-300, 4900), room(-300, 3800), out(500, 4900), open(200, 3800)] }),
    [`hal-deur-zij-staal${kind}`]: opening('left', kind === '-beton' ? 0 : 20, DOOR, { cut: -890, zones: [room(-400, 200), out(-400, -500), open(500, -200)] }),
    [`hal-raam-onder-staal${kind}`]: opening('bottom', 1000, true, { cut: 110, zones: [room(-200, 700), out(600, 500), open(600, 1400)] }),
    [`hal-raam-boven-staal${kind}`]: opening('top', 2200, true, { cut: 3080, zones: [room(-200, 2500), out(600, 2700), open(600, 1800)] }),
    [`hal-tussenvloer-staal${kind}`]: hall(
      [across('left', -1090), across('top', 3880), across('bottom', 1720)], [room(-600, 3500), room(-600, 2000), out(600, 2800)],
      [side('gevel', 'top', 3000, 3000, rse), side('gevel', 'bottom', 2580, 3000, rse)], { nta: { middle: true } },
    ),
  };
};
const hallDoor = (front, ground) => hall(
  [across('left', -990, 3000), across('right', 890, 20000), across('bottom', -1190, 19000)], [room(-500, 300), open(600, 300)],
  [{ buildUp: 'begane-grondvloer', edge: 'left', inner: [front, 0], rsi: 0.17, rse: 0.04, ground: { wall: ground, conductivity: 2 } }], { alone: ['finish/sandwichpaneel', 'frame/'] },
);
const apex = () => {
  const r = pitch(602.5, 6883.4);
  const end = (edge, sign) => ({ edge, from: r.inner(sign * 1180), along: [mm(sign * PITCHED.cos), mm(-PITCHED.sin)], extend: 300 });
  return hall([end('left', -1), end('right', 1)], [room(0, 6400), open(0, 7300)], ['left', 'right'].map((edge) => incline(edge, r.inner(0), r.outer(0))));
};
const purlin = () => {
  const y = (x) => mm(6446.4 - (x + 4248.8) * PITCHED.tan);
  const end = (edge, x, sign) => ({ edge, from: [x, y(x)], along: [mm(sign * PITCHED.cos), mm(-sign * PITCHED.sin)], extend: 300 });
  const [low, high] = [[-4500, y(-4500)], [-4500, mm(y(-4500) + 200 / PITCHED.cos)]];
  return hall([end('left', -5270, -1), end('right', -3730, 1)], [room(-4800, 6200), open(-4400, 6900)], ['left', 'right'].map((edge) => incline(edge, low, high)));
};
/** A flat roof that runs on over what stands below it. */
const flat = (from, to, x, low, more = []) => hall(
  [across('left', from), across('right', to), ...more], [room(from + 60, low - 200), room(to - 60, low - 200), open(x, low + 450)], ['left', 'right'].map((edge) => side('dak', edge, x, x, 0.04, 0.1)), { nta: { middle: true } },
);
/** A rooflight on an upstand; the sheet of the light itself is cut where the drawing ends. */
const rooflight = (cut, zones, flank, end) => hall([cut, { edge: 'top', from: end, along: [-0.9659, 0.2588], extend: 0 }], zones, [flank], { alone: true });
const light = () => {
  const y = (x) => mm(6803.9 - (x - 1352.5) * PITCHED.tan);
  return rooflight({ edge: 'right', from: [1780, y(1780)], along: [mm(PITCHED.cos), mm(-PITCHED.sin)], extend: 500 }, [room(600, 6900), open(1500, 7300)], incline('right', [900, y(900)], [968, mm(y(968) + 200 / PITCHED.cos)]), [345, 7440]);
};
const HALLS = {
  ...Object.assign({}, ...Object.entries(FACES).map(hallModels)),
  'hal-deur-onder-staal': hallDoor(-62, 370), 'hal-loopdeur-staal': hallDoor(140, 170),
  'hal-nok-spant-staal': apex(), 'hal-gording-staal': purlin(), 'hal-nok-spant-staal-plat': flat(-1180, 1180, 0, 6000), 'hal-gording-staal-plat': flat(-780, 780, 0, 6000),
  'hal-brandwand-staal': flat(-405, 545, 225, 6578, [across('bottom', 5500)]), 'hal-brandwand-staal-plat': flat(-405, 545, 225, 6000, [across('bottom', 5000)]),
  'hal-lichtstraat-staal': light(), 'hal-lichtstraat-staal-plat': rooflight(across('right', 1790), [room(600, 6100), open(1500, 6600)], side('dak', 'right', 900, 968, 0.04, 0.1), [345, 6660]),
  'hal-hoge-plint-staal': hall([across('top', 2320), across('bottom', 510)], [room(-200, 1000), open(600, 1000)], [side('gevel', 'top', 1415, 1415, 0.04), side('gevel-plint', 'bottom', 1415, 1415, 0.04)]),
  'hal-elementnaad-staal': hall([across('top', 3760), across('bottom', 1910)], [room(-200, 2850), open(600, 2850)], [side('gevel', 'top', 2850, 2850, 0.04), side('gevel', 'bottom', 2850, 2850, 0.04)]),
};

/* An extension against an old cavity wall. The old wall gets a build-up here, as the detail has none. */
const line = (id, names, use, from, to) => ({ id, names: ['nl', 'en'].map((language, i) => ({ language, text: names[i] })), use, from, to });
const OLD = [line('gevel', ['Bestaande gevel', 'Existing facade'], 'facade', [500, 1000], [1100, 1000]), line('dak', ['Dak', 'Roof'], 'roof', [1500, 200], [1500, 800])];
const renovated = (below) => (kind) => model(
  [cut('left', 0), cut('right', 1800), cut('top', 1300), ...(below ? [cut('bottom', 0)] : [])], [room(300, 1000), room(1400, 180), ...(below ? [room(300, 200)] : []), open(1400, 1100)],
  [{ ...wall('top', kind === 'balklaag' ? 718 : 750, 660), rse: 0.04 }, roof('right', 700, 960)], { leaveOut: ['connector'] },
);
const RENOVATED = Object.fromEntries(['balklaag', 'breedplaat', 'kanaalplaat', 'gestort'].flatMap((kind) => [
  [`verbouw-doorbraak-achtergevel-${kind}`, renovated(false)(kind)], [`verbouw-aanbouw-dak-bestaand-${kind}`, renovated(true)(kind)],
]));

/** Why a detail has no psi value. */
const WITHOUT = [
  [/^(verdiepingsvloer-.*-(woningscheiding|trapgat)|ligger-|appartement-vloer-woningscheiding|hal-(vloerrand|kraanbaan)|verbouw-(sparing|doorbraak-(ligger|oplegging|woningscheiding)))/, ['Dit detail ligt helemaal binnen de warme schil, dus hier hoort geen psi-waarde bij.', 'This detail lies wholly within the heated envelope, so there is no psi value here.']],
  [/^(fundering-.*woningscheiding|appartement-fundering-woningscheiding|fundering-aanbouw-woning|verbouw-(aanbouw-fundering|doorbraak-kolomvoet))/, ['Aan beide kanten is het warm. Het verlies naar de grond hangt hier af van de afstand tot de gevels; daarvoor is geen psi-waarde berekend.', 'Both sides are heated. The heat loss to the ground depends here on the distance to the facades; no psi value was calculated for it.']],
  [/^hal-(kolomvoet|knie|windverband|dakafvoer)/, ['Dit is een knooppunt op één plek en geen doorlopende aansluiting, dus hier hoort geen psi-waarde bij. Zo’n punt vraagt een berekening in drie dimensies.', 'This is a node in one place and not a junction that runs on, so there is no psi value here. Such a point needs a calculation in three dimensions.']],
  [/^hal-laadkuil/, ['De dockleveller en de put zijn niet overal gelijk van doorsnede. Er is geen psi-waarde berekend; dat vraagt drie dimensies.', 'The dock leveller and its pit do not have the same section throughout. No psi value was calculated; that needs three dimensions.']],
  [/^dakraam/, ['Er is geen psi-waarde berekend: die hoort bij het dakraam met zijn isolatiekraag en komt van de leverancier.', 'No psi value was calculated: it belongs to the roof window with its insulating collar and comes from the maker.']],
  [/^appartement-(trapbordes|woningentree)/, ['De temperatuur in het trappenhuis is niet bekend. Daarom is er geen psi-waarde berekend.', 'The temperature in the stairwell is not known, so no psi value was calculated.']],
  [/^ziekenhuis-/, ['Dit detail ligt helemaal binnen de warme schil, dus hier hoort geen psi-waarde bij.', 'This detail lies wholly within the heated envelope, so there is no psi value here.']],
  [/^restauratie-/, ['Er is geen psi-waarde berekend: opbouw en isolatie van het bestaande gebouw verschillen per geval.', 'No psi value was calculated: the build-up and insulation of the existing building differ from case to case.']],
];

const LATER = /nog niet berekend/;
const NOTES = [
  [/^appartement-(geveldrager|galerij)/, ['De stalen consoles tellen niet mee in de psi-waarde: ze staan op afstand van elkaar en vragen een berekening in drie dimensies. Tel ze apart mee.', 'The steel brackets are not in the psi value: they stand at a distance from each other and need a calculation in three dimensions. Count them separately.']],
  [/^dakkapel-onderdorpel/, ['De psi-waarde geldt voor de borstwering als geheel: de aansluiting op het dak en die op het kozijn samen.', 'The psi value covers the apron wall as a whole: its junction with the roof and that with the window together.']],
  [/^hal-/, ['Het staalskelet binnen, de schroeven en de lijven van de binnendozen tellen niet mee in de psi-waarde: ze lopen niet door of herhalen zich in het vlak.', 'The steel frame inside, the screws and the webs of the liner trays are not in the psi value: they do not run on, or repeat within the surface.']],
  [/^hal-(deur|loopdeur|overheaddeur)/, ['De deur is apart berekend en eraf gehaald, met het hele deurblad als maat.', 'The door was solved apart and taken off, measured over its whole leaf.']],
  [/^verbouw-/, ['Voor de bestaande gevel geldt de eis voor nieuwbouw niet. De oude spouw is ongeïsoleerd gerekend.', 'The requirement for new buildings does not hold for the existing facade. The old cavity is taken as uninsulated.']],
];
/** The detail with its heat model, unless it has one. */
export function withHeat(given) {
  const heat = given.heat ? null : MODELS[given.id] ?? HALLS[given.id] ?? RENOVATED[given.id];
  if (!heat) {
    const why = given.heat || given.notes.some(([nl]) => /geen psi-waarde/i.test(nl)) ? null : WITHOUT.find(([id]) => id.test(given.id))?.[1];
    return why ? { ...given, notes: [...given.notes.filter(([nl]) => !LATER.test(nl)), why] } : given;
  }
  return { ...given, heat, ...(RENOVATED[given.id] ? { buildUps: OLD } : {}), notes: [...given.notes.filter(([nl]) => !LATER.test(nl)), ...NOTES.filter(([id]) => id.test(given.id)).map(([, note]) => note)] };
}
export const modelled = [...Object.keys(MODELS), ...Object.keys(HALLS), ...Object.keys(RENOVATED)];
