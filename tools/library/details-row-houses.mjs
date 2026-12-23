// Details for serial housing: sand-lime brick walls, hollow-core floors and a brick
// facade. Own principle details, drawn from left (inside) to right (outside). They
// share their helpers with the other details, which hand them over as a kit.
export const rowHouses = ({ flat, up, tape, tapeFlat, foil, foilFlat, across, line, zone, level, OVER, UNDER, PEIL, RAW, GRADE, AIR, BEAM, SLAB, footing, cageSizes, beyond, NOTES }) => {
  const MASONRY = ['Eigen principedetail voor seriematige woningbouw. Maten zijn gangbare maten, geen berekening.', 'Own principle detail for serial housing. Its sizes are common ones, not the outcome of a calculation.'];
  const TIES = ['De spouwankers staan als voorbeeld in de tekening en tellen niet mee in de Rc-waarde.', 'The cavity ties are an example and are left out of the Rc value.'];
  const SOUND = ['Twee bladen met een spouw zonder ankers. Laat de geluidwering toetsen: die hangt ook af van de fundering en het dak.', 'Two leaves with a cavity without ties. Have the sound insulation checked: it also depends on foundation and roof.'];
  const STRIP = ['Kies op staal of op palen. De strook, de paal en hun maten zijn een voorbeeld en tellen niet mee in de psi-waarde.', 'Choose shallow or on piles. Strip, pile and their sizes are an example and are left out of the psi value.'];
  const leaf = (x, y, L, d = 100, block = 'kalkzandsteen') => up('structure', `steenlaag/${block}-${d}`, x, y, L);
  const brick = (x, y, L) => up('cladding', 'steenlaag/baksteen-100', x, y, L);
  const wool = (x, y, L) => up('insulation', 'isolatielaag/glaswol-170', x, y, L);
  const ties = (...ys) => ys.map((y) => flat('connector', 'spouwanker/rvs-4', 750, y, 310));
  const slab = (x, y, L) => flat('structure', 'betonlaag/kanaalplaat-200', x, y, L);
  /** The cores of a slab that is cut across them. */
  const cores = (y, ...xs) => xs.map((x) => flat('core', 'kanaal/110x140', x, y + 30));
  const screed = (x, y, L) => flat('finish', 'dekvloer/zandcement-70', x, y, L);
  /** Three courses of the brickwork, as a repeating size beside the wall. */
  const courses = (x, y) => ({ along: 'y', at: x, stops: [0, 1, 2, 3].map((n) => y + 62.5 * n), group: 'cladding' });
  const FLOOR = [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB];
  const FACADE = (y) => line('gevel', ['Gevel', 'Facade'], [500, y], [1300, y]);
  const CHOICES = { spouwisolatie: [170, 130, 150, 170, 200], dekvloer: [70, 50, 60, 70, 80, 90] };
  const CAVITY = (at = 900) => ({ by: 'spouwisolatie', axis: 'x', at });

  /** Foundation of a facade; the inner leaf is 100 thick, or 120 where the floor bears on it. */
  const foundation = ({ id, number, d, names, text, bearing, r = 160 }) => ({
    id, number, breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names, text, own: true,
    frame: [160, -220, 1290, 1340 + r],
    parts: [
      flat('insulation', 'isolatielaag/eps-150', 0, 350 + r, 800), slab(0, 500 + r, 800), ...(bearing ? [] : cores(500 + r, 60, 230, 400, 570)),
      ...footing(620, 0, 1360, 800, [660], [flat('ground', 'aanvulling/zand', 1120, 0, 0, { values: { L: 240, d: 500 } }), flat('ground', 'aanvulling/zand', 1110, 500, 0, { values: { L: 250, d: 180 + r } })]),
      screed(0, 700 + r, 800 - d - 7), up('insulation', 'isolatielaag/steenwol-7', 800 - d - 7, 700 + r, 70),
      leaf(800 - d, 700 + r, 100, d, 'kimblok'), leaf(800 - d, 800 + r, 720, d), up('insulation', 'isolatielaag/xps-210', 800, 500, 250 + r), wool(800, 750 + r, 770),
      up('structure', 'steenlaag/baksteen-100', 1010, 500, 248 + r), flat('membrane', 'strook/epdm-2', 1010, 748 + r, 100), brick(1010, 750 + r, 770), ...ties(1000 + r, 1300 + r),
      tape(800 - d, 700 + r),
    ],
    sizes: [...cageSizes(620, 0, 500, 500), courses(1165, 875 + r)],
    levels: [...FLOOR, ...BEAM, GRADE('aanvulling-4')],
    buildUps: [FACADE(1200 + r), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1000 + r], [200, 350 + r])],
    heat: {
      inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1360, extend: 20000 }, { edge: 'bottom', at: -290, extend: 20000 }, { edge: 'top', at: 1520 + r, extend: 1000 }],
      zones: [zone('inside', 0, 770 + r, 800 - d, 1520 + r, AIR), zone('outside', 970, 748 + r, 1010, 1520 + r, 0.13), zone('outside', 1010, 748 + r, 1110, 1520 + r, 0.13), zone('outside', 1110, 680 + r, 1360, 1520 + r, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 770 + r, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 800 - d, rsi: 0.17, rse: 0.04, ground: { wall: 310 + d, conductivity: 2 } },
      ],
    },
    choices: { ...CHOICES, vloerisolatie: [150, 100, 150, 200, 250] },
    stretch: [CAVITY(), { by: 'dekvloer', axis: 'y', at: 735 + r }, { by: 'vloerisolatie', axis: 'y', at: 585 }],
    notes: [MASONRY, STRIP, TIES, NOTES.NIBS, NOTES.GROUND, NOTES.REBAR],
  });

  const W = 1600;
  /** Two leaves of 120 with a cavity of 60 between them. */
  const twin = (y, L, block) => [650, 830].map((x) => leaf(x, y, L, 120, block));
  const TWIN = [{ by: 'wand', axis: 'x', at: 700 }, { by: 'spouw', axis: 'x', at: 800 }, { by: 'wand', axis: 'x', at: 900 }];
  const TWIN_CHOICES = { wand: [120, 120, 150], spouw: [60, 60, 80], dekvloer: CHOICES.dekvloer };
  const PARTY = (y) => line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, y], [1100, y]);

  /* The pitched roof: 40 degrees, elements with ribs and glass wool, battens and tiles. */
  const [COS, SIN] = [Math.cos((40 * Math.PI) / 180), Math.sin((40 * Math.PI) / 180)];
  const TAN = SIN / COS;
  const mm = (v) => Math.round(v * 1e4) / 1e4;
  /**
   * Places parts on a slope through (x0, y0) on the inner face. u runs down the slope and v
   * outwards; `left` is the other side of the ridge. `run: 'up'` starts at u and goes up the slope.
   */
  const slope = (x0, y0, left = false) => {
    const side = left ? -1 : 1;
    const at = (u, v) => [mm(x0 + side * (u * COS + v * SIN)), mm(y0 - u * SIN + v * COS)];
    const put = (group, ref, u, v, L, { run = 'down', s, ...more } = {}) => {
      const flip = left !== (run === 'up');
      return { group, ref, position: at(u, v), values: { ...(L ? { L } : {}), ...(s ? { s: mm(s) } : {}) }, rotation: left ? 40 : 320, ...(flip ? { mirror: true } : {}), ...more };
    };
    /** The roof element: it starts with a plumb face through (x0, y0), or square at `from`. */
    const element = (L, { run = 'down', from } = {}) => {
      const start = (v) => (from ?? -v * TAN);
      const bevel = (d) => (from === undefined ? { run, s: (run === 'up' ? 1 : -1) * d * TAN } : { run });
      return [
        put('board', 'plaat/osb-12', start(0), 0, L, bevel(12)), put('insulation', 'isolatielaag/glaswol-285', start(12), 12, L, bevel(285)),
        put('foil', 'folie/dampremmend', start(12), 12, L, { run }), put('foil', 'folie/dampopen', start(297), 297, L, { run }),
      ];
    };
    const batten = (u, L, run) => put('cladding', 'lat/tengel-25', u, 297, L, { run });
    const tiles = (...us) => us.flatMap((u) => [put('cladding', 'panlat/50x22', u, 322), put('cladding', 'dakpan/lengte-420', u, 344)]);
    const rib = (u) => put('timber', 'houten-deel/38x285', u, 12);
    const through = (u) => line('hellend-dak', ['Hellend dak', 'Pitched roof'], at(u, -60), at(u, 400));
    return { at, put, element, batten, tiles, rib, through };
  };
  /** The same roof cut along the ridge, from x0 to x1 with its inner face at y. */
  const flatRoof = (x0, x1, y, ribs = []) => [
    flat('board', 'plaat/osb-12', x0, y, x1 - x0), flat('insulation', 'isolatielaag/glaswol-285', x0, y + 12, x1 - x0), ...ribs.map((x) => flat('timber', 'houten-deel/38x285', x, y + 12)), foilFlat('dampremmend', x0, y + 12, x1 - x0),
  ];
  const tiled = (x1, y, battens, tiles) => [...battens.map((x) => flat('cladding', 'panlat/50x25', x, y + 297)), flat('cladding', 'lat/panlat-22', 0, y + 322, x1), ...tiles.map((x) => flat('cladding', 'dakpan/dwars-300', x, y + 344))];
  /** Joists seen beside the section. */
  const joists = (x, y, L) => beyond('timber', 'houten-deel/38x185', 'left', 'x', x, y, L);
  const ROOFED = ['Pannendak van 40 graden op dakelementen met ribben en glaswol. De elementen, hun verankering en de latafstand volgen uit de berekening en de gekozen pan.', 'Tiled roof of 40 degrees on elements with ribs and glass wool. The elements, their fixing and the batten spacing follow from the calculation and the chosen tile.'];
  const LATER = ['De psi-waarde van deze aansluiting is nog niet berekend.', 'The psi value of this junction has not been calculated yet.'];
  const TRIMMED = ['De raveling in het dak is een voorbeeld; maten en verbindingen volgen uit een berekening.', 'The trimming of the roof is an example; sizes and fixings follow from a calculation.'];
  const HEAD = (x, y, top) => [flat('frame', 'kozijnhout/bovendorpel-67x114', x, y), up('glass', 'isolatieglas/hr-plus-plus-24', x + 27, top, y + 15 - top), up('frame', 'houten-deel/17x21', x + 6, y)];
  const pitched = () => {
    const eaves = slope(680, 660);
    const [right, left] = [slope(800, 500), slope(800, 500, true)];
    const below = slope(700, 500);
    const above = slope(600, 500);
    return [
      {
        id: 'verdiepingsvloer-ks-kopgevel', number: 'D-212', breaks: ['left', 'bottom', 'top'], subject: 'floor', own: true,
        names: ['Verdiepingsvloer met kopgevel in kalkzandsteen', 'Storey floor with sand-lime brick gable wall'], text: ['Kanaalplaatvloer die met zijn kop op het dragende binnenblad ligt; de isolatie loopt voor de vloer door.', 'Hollow-core floor that bears with its head on the load-bearing inner leaf; the insulation runs on in front of it.'],
        frame: [60, 60, 1240, 1240], sizes: [courses(1165, 625)],
        parts: [
          slab(0, 500, 800), screed(0, 700, 673), up('insulation', 'isolatielaag/steenwol-7', 673, 700, 70), leaf(680, 0, 500, 120), leaf(680, 700, 600, 120), wool(800, 0, 1300), brick(1010, 0, 1300), ...ties(250, 1000), tape(680, 500), tape(680, 700),
        ],
        levels: FLOOR, buildUps: [FACADE(1100), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [200, 1000], [200, 300])],
        heat: {
          inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
          cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1300, extend: 1000 }],
          zones: [zone('inside', 0, 770, 680, 1300, AIR), zone('inside', 0, 0, 680, 500, AIR), zone('outside', 970, 0, 1240, 1300, 0.13)],
          flanks: [{ buildUp: 'gevel', edge: 'top', inner: 770, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 700, rsi: 0.13, rse: 0.13 }],
        },
        choices: { ...CHOICES, vloer: [200, 200, 260, 320] }, stretch: [CAVITY(), { by: 'dekvloer', axis: 'y', at: 735 }, { by: 'vloer', axis: 'y', at: 600 }], notes: [MASONRY, TIES],
      },
      {
        id: 'dak-ks-woningscheiding', number: 'D-412', breaks: ['left', 'right', 'bottom'], subject: 'separation', own: true,
        names: ['Hellend dak op ankerloze spouwmuur', 'Pitched roof on party wall without ties'], text: ['Doorsnede evenwijdig aan de nok: de dakelementen zijn boven de spouw onderbroken en de naad is met steenwol gevuld.', 'Section parallel to the ridge: the roof elements are interrupted above the cavity and the joint is filled with stone wool.'],
        frame: [180, 60, 1420, 960],
        parts: [
          ...twin(0, 480), ...[650, 830].map((x) => flat('insulation', 'isolatielaag/steenwol-20', x, 480, 120)),
          ...flatRoof(0, 770, 500, [332, 732]), ...flatRoof(830, W, 500, [830, 1230]), up('insulation', 'isolatielaag/steenwol-60', 770, 480, 317),
          foilFlat('dampopen', 0, 797, W), ...tiled(W, 500, [326, 726, 824, 1224], [-140, 160, 460, 760, 1060, 1360]), tape(650, 500), tape(950, 500),
        ],
        buildUps: [PARTY(300), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [260, 400], [260, 930])],
        heat: {
          inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
          cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'right', at: W, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
          zones: [zone('inside', 0, 0, 650, 500, AIR), zone('inside', 950, 0, W, 500, AIR), zone('outside', 0, 797, W, 960, 0.04)],
          flanks: [{ buildUp: 'hellend-dak', edge: 'left', inner: 650, outer: 800, rsi: 0.1, rse: 0.04 }, { buildUp: 'hellend-dak', edge: 'right', inner: 950, outer: 800, rsi: 0.1, rse: 0.04 }],
        },
        notes: [MASONRY, SOUND, ROOFED],
      },
      {
        id: 'dakvoet-ks', number: 'D-512', breaks: ['left', 'bottom'], subject: 'roof', own: true,
        names: ['Dakvoet met goot op spouwmuur', 'Eaves with gutter on cavity wall'], text: ['Pannendak op een muurplaat op de zoldervloer; de isolatie van dak en spouw sluit op elkaar aan.', 'Tiled roof on a wall plate on the attic floor; the insulation of roof and cavity meets.'],
        frame: [300, 60, 1340, 1490],
        parts: [
          slab(0, 300, 800), ...cores(300, 60, 230, 400, 570), leaf(700, 0, 300), screed(0, 500, 673), up('insulation', 'isolatielaag/steenwol-7', 673, 500, 70),
          wool(800, 0, 480), flat('insulation', 'isolatiewig/dakvoet-170', 800, 480), brick(1010, 0, 655), ...ties(150), flat('timber', 'muurplaat/120x160', 680, 500), flat('connector', 'hoekanker/70x70x3', 610, 500),
          ...eaves.element(1240, { from: 240, run: 'up' }), eaves.rib(202), eaves.batten(322, 1340, 'up'), eaves.put('cladding', 'panlat/50x37', 270, 322), ...eaves.tiles(-19, -364, -709, -1054),
          up('cladding', 'plaat/multiplex-18', 1110, 560, 110), flat('cladding', 'dakgoot/bak-165x110', 1128, 560), eaves.put('membrane', 'strook/epdm-2', 200, 295, 165), tape(680, 660), tape(700, 300),
        ],
        levels: [level('top', 'dekvloer-1', 'zoldervloer', 'attic floor', { datum: true }), OVER('betonlaag-1', 'ruwe vloer', 'bare floor'), OVER('dakgoot-1', 'goot', 'gutter')],
        buildUps: [FACADE(200), eaves.through(-200)], notes: [MASONRY, TIES, ROOFED, LATER],
      },
      {
        id: 'nok-hellend-dak', number: 'D-513', breaks: ['left', 'right'], subject: 'roof', own: true,
        names: ['Nok van het pannendak', 'Ridge of the tiled roof'], text: ['Twee dakelementen steunen in de nok tegen elkaar; de nokvorst ligt op een ruiter.', 'Two roof elements lean against each other at the ridge; the ridge tile lies on a ridge batten.'],
        frame: [250, 0, 1350, 1040],
        parts: [
          ...left.element(1200), ...right.element(1200), ...[left, right].flatMap((r) => [r.rib(0), r.batten(-322 * TAN + 20, 1200), ...r.tiles(-219, 126, 471, 816), r.put('membrane', 'strook/epdm-2', -270, 366, 130)]),
          flat('cladding', 'panlat/50x37', 775, 924), flat('cladding', 'dakpan/nokvorst-230', 800, 885), tapeFlat(800, 499.8),
        ],
        buildUps: [right.through(300)], notes: [MASONRY, ROOFED, LATER],
      },
      {
        id: 'dakrand-ks-kopgevel', number: 'D-514', breaks: ['left', 'bottom'], subject: 'roof', own: true,
        names: ['Hellend dak op kopgevel', 'Pitched roof on gable wall'], text: ['Doorsnede evenwijdig aan de nok: het dakelement loopt over het binnenblad door tot aan de spouwisolatie; een gevelpan dekt het metselwerk af.', 'Section parallel to the ridge: the roof element runs over the inner leaf up to the cavity insulation; a verge tile covers the brickwork.'],
        frame: [60, 60, 1240, 960], sizes: [courses(1185, 250)],
        parts: [
          leaf(680, 0, 480, 120), flat('insulation', 'isolatielaag/steenwol-20', 680, 480, 120), wool(800, 0, 500), brick(1010, 0, 800), ...ties(200),
          ...flatRoof(0, 970, 500, [332, 932]), foilFlat('dampopen', 0, 797, 970), ...tiled(1080, 500, [326, 920], [-270, 30, 330, 630]), flat('cladding', 'dakpan/gevelpan-213', 930, 844), tape(680, 500),
        ],
        buildUps: [FACADE(320), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [500, 400], [500, 930])],
        heat: {
          inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
          cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
          zones: [zone('inside', 0, 0, 680, 500, AIR), zone('outside', 970, 0, 1240, 960, 0.13), zone('outside', 0, 797, 1240, 960, 0.04)],
          flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 797, rsi: 0.13, rse: 0.13 }, { buildUp: 'hellend-dak', edge: 'left', inner: 680, outer: 970, rsi: 0.1, rse: 0.04 }],
        },
        notes: [MASONRY, TIES, ROOFED],
      },
      {
        id: 'dakkapel-onderdorpel', number: 'D-515', breaks: ['right', 'top'], subject: 'opening', own: true,
        names: ['Dakkapel: onderdorpel boven het pannendak', 'Dormer: sill above the tiled roof'], text: ['Borstwering van de dakkapel op de raveling, met een loodslabbe over de pannen.', 'Apron wall of the dormer on the trimmed roof, with a lead flashing over the tiles.'],
        frame: [380, 20, 1250, 1480],
        parts: [
          ...below.element(1200), below.rib(10), below.batten(-262, 1300), ...below.tiles(-240, 105, 450, 795),
          up('timber', 'houten-deel/38x185', 515, 500), up('insulation', 'isolatielaag/glaswol-185', 515, 538, 526), up('timber', 'houten-deel/38x185', 515, 1064), up('board', 'plaat/osb-12', 503, 500, 602), foil('dampremmend', 503, 500, 602), up('finish', 'plaat/gips-12-5', 490.5, 500, 602),
          up('board', 'plaat/multiplex-9', 700, 888, 214), foil('dampopen', 709, 888, 214), up('membrane', 'strook/lood-2', 709.5, 979, 120), below.put('membrane', 'strook/lood-2', -299, 374, 190),
          flat('finish', 'plaat/multiplex-18', 470, 1102, 240), flat('frame', 'kozijnhout/onderdorpel-67x114', 640, 1120), up('glass', 'isolatieglas/hr-plus-plus-24', 667, 1189, 331), up('frame', 'houten-deel/17x21', 646, 1187), flat('cladding', 'zetwerk/waterslag-99x71', 736, 1061), tapeFlat(640, 1120),
        ],
        behind: [beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 754, 1152, 368, { mirror: true })],
        levels: [level('bottom', 'kozijnhout-1', 'ok. kozijn', 'u/s window', { datum: true })],
        buildUps: [line('gevel', ['Borstwering', 'Apron wall'], [430, 960], [711, 960]), below.through(300)], notes: [MASONRY, ROOFED, TRIMMED, LATER],
      },
      {
        id: 'dakkapel-dakrand', number: 'D-516', breaks: ['left', 'bottom'], subject: 'roof', own: true,
        names: ['Dakkapel: dakrand boven het kozijn', 'Dormer: roof edge above the window'], text: ['Plat dak van de dakkapel met een boeiboord; de isolatie loopt voor de kopbalk langs.', 'Flat roof of the dormer with a fascia; the insulation runs on in front of the header.'],
        frame: [400, 330, 1160, 1160],
        parts: [
          flat('board', 'plaat/multiplex-18', 0, 803, 960), flat('timber', 'plaat/multiplex-18', 700, 600, 278), flat('timber', 'houten-deel/38x185', 884, 618), flat('timber', 'houten-deel/38x185', 922, 618), up('board', 'plaat/multiplex-18', 960, 618, 442),
          foilFlat('dampremmend', 0, 821, 900), flat('insulation', 'isolatielaag/pir-160', 0, 821, 900), up('insulation', 'isolatielaag/pir-60', 900, 821, 239), up('insulation', 'isolatielaag/pir-60', 978, 600, 460),
          flat('membrane', 'strook/bitumen-5', 0, 981, 900), up('membrane', 'strook/bitumen-5', 895, 986, 74), flat('timber', 'plaat/multiplex-18', 895, 1060, 151), flat('cladding', 'zetwerk/dakrandkap-190x60', 875, 1022),
          up('cladding', 'plaat/gevelplaat-8', 1038, 585, 475), flat('cladding', 'plaat/multiplex-9', 974, 591, 64), flat('finish', 'plaat/gips-12-5', 0, 605.5, 700), flat('finish', 'plaat/gips-12-5', 700, 587.5, 160), ...HEAD(860, 533, 200), tapeFlat(860, 600),
        ],
        behind: [joists(0, 618, 884), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 974, 200, 333, { mirror: true })],
        levels: [level('top', 'kozijnhout-1', 'bk. kozijn', 'top of window', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing'), OVER('zetwerk-1', 'dakrand', 'roof edge')],
        buildUps: [line('dak', ['Dak van de dakkapel', 'Roof of the dormer'], [550, 520], [550, 1050])], notes: [MASONRY, TRIMMED, LATER, ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.']],
      },
      {
        id: 'dakkapel-hellend-dak', number: 'D-517', breaks: ['left', 'right'], subject: 'roof', own: true,
        names: ['Dakkapel: plat dak tegen het pannendak', 'Dormer: flat roof against the tiled roof'], text: ['Het platte dak van de dakkapel sluit aan op het pannendak; de dakbedekking loopt onder de pannen omhoog.', 'The flat roof of the dormer meets the tiled roof; its roofing runs up below the tiles.'],
        frame: [100, 360, 1150, 1430],
        parts: [
          ...above.element(1400, { run: 'up' }), above.rib(-300), above.batten(-345, 1200, 'up'), above.put('cladding', 'panlat/50x37', -400, 322), ...above.tiles(-710, -1055),
          flat('timber', 'houten-deel/38x185', 600, 512.5), flat('timber', 'houten-deel/38x185', 638, 512.5), flat('finish', 'plaat/gips-12-5', 600, 500, 700), flat('board', 'plaat/multiplex-18', 600, 697.5, 700), foilFlat('dampremmend', 600, 715.5, 700), flat('insulation', 'isolatielaag/pir-160', 600, 715.5, 700),
          flat('membrane', 'strook/bitumen-5', 600, 875.5, 700), above.put('membrane', 'strook/bitumen-5', -245, 297.5, 300, { run: 'up' }), tape(600, 500),
        ],
        behind: [joists(676, 512.5, 624)], levels: [level('top', 'strook-1', 'dakbedekking', 'roofing', { datum: true })],
        buildUps: [line('dak', ['Dak van de dakkapel', 'Roof of the dormer'], [900, 440], [900, 950]), above.through(-560)], notes: [MASONRY, ROOFED, TRIMMED, LATER],
      },
      {
        id: 'dakkapel-zijwang', number: 'D-518', breaks: ['left', 'top'], subject: 'roof', own: true,
        names: ['Dakkapel: zijwang op het pannendak', 'Dormer: cheek on the tiled roof'], text: ['Doorsnede evenwijdig aan de nok: de geïsoleerde zijwang staat op de raveling, met een loden goot langs de pannen.', 'Section parallel to the ridge: the insulated cheek stands on the trimmed roof, with a lead gutter beside the tiles.'],
        frame: [60, 420, 900, 1200],
        parts: [
          ...flatRoof(0, 600, 500, [524, 562]), foilFlat('dampopen', 0, 797, 591), flat('cladding', 'panlat/50x25', 250, 797), flat('cladding', 'panlat/50x25', 535, 797), flat('cladding', 'lat/panlat-22', 0, 822, 560), flat('membrane', 'strook/lood-2', 400, 844, 188), ...[-140, 160].map((x) => flat('cladding', 'dakpan/dwars-300', x, 846)),
          up('timber', 'houten-deel/38x185', 600, 500), up('insulation', 'isolatielaag/glaswol-185', 600, 538, 702), up('board', 'plaat/osb-12', 785, 500, 740), foil('dampremmend', 785, 500, 740), up('finish', 'plaat/gips-12-5', 797, 500, 740),
          up('board', 'plaat/multiplex-9', 591, 797, 443), foil('dampopen', 591, 797, 443), up('membrane', 'strook/lood-2', 588, 846, 174), up('cladding', 'lat/tengel-25', 563, 990, 250), up('cladding', 'plaat/gevelplaat-8', 555, 970, 270),
        ],
        buildUps: [line('gevel', ['Zijwang', 'Cheek'], [860, 1100], [500, 1100]), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [400, 440], [400, 930])], notes: [MASONRY, ROOFED, TRIMMED, LATER],
      },
      {
        id: 'dakrand-aanbouw', number: 'D-521', breaks: ['left', 'bottom'], subject: 'roof', own: true,
        names: ['Aanbouw: dakrand op spouwmuur', 'Extension: roof edge on cavity wall'], text: ['Houten balklaag met een warm dak; de spouwisolatie loopt door tot onder de dakrand.', 'Timber joists with a warm roof; the cavity insulation runs on up to the roof edge.'],
        frame: [240, 60, 1190, 1120],
        parts: [
          leaf(700, 0, 500), up('timber', 'houten-deel/38x89', 705, 500), wool(800, 0, 1040), brick(1010, 0, 1040), ...ties(300), flat('board', 'plaat/multiplex-18', 0, 723, 782), up('board', 'plaat/multiplex-18', 782, 538, 502),
          foilFlat('dampremmend', 0, 741, 782), flat('insulation', 'isolatielaag/pir-160', 0, 741, 722), up('insulation', 'isolatielaag/pir-60', 722, 741, 299), flat('membrane', 'strook/bitumen-5', 0, 901, 722), up('membrane', 'strook/bitumen-5', 717, 906, 134),
          flat('timber', 'plaat/multiplex-18', 717, 1040, 393), flat('cladding', 'zetwerk/dakrandkap-425x60', 701, 1002), flat('finish', 'plaat/gips-12-5', 0, 525.5, 700), tape(700, 500),
        ],
        behind: [joists(0, 538, 782)], levels: [level('top', 'steenlaag-1', 'bk. binnenblad', 'top of inner leaf', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing'), OVER('zetwerk-1', 'dakrand', 'roof edge')],
        buildUps: [FACADE(200), line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [400, 440], [400, 1000])],
        choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [CAVITY()], notes: [MASONRY, TIES, LATER, ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.']],
      },
      {
        id: 'aanbouw-doorbraak', number: 'D-522', breaks: ['left', 'right', 'top'], subject: 'roof', own: true,
        names: ['Aanbouw: dak tegen de gevel boven de doorbraak', 'Extension: roof against the facade above the opening'], text: ['Een stalen ligger vangt vloer en binnenblad op en een hoeklijn het metselwerk; dakisolatie en spouwisolatie sluiten op elkaar aan.', 'A steel beam carries floor and inner leaf and an angle the brickwork; the insulation of roof and cavity meets.'],
        frame: [300, 200, 1560, 1240],
        parts: [
          slab(0, 500, 800), ...cores(500, 60, 230, 400, 570), screed(0, 700, 693), up('insulation', 'isolatielaag/steenwol-7', 693, 700, 70), leaf(700, 700, 600), flat('structure', 'staalprofiel/hea200', 650, 310),
          flat('finish', 'plaat/gips-12-5', 0, 297.5, 1700), flat('timber', 'houten-deel/38x185', 860, 310), flat('board', 'plaat/multiplex-18', 800, 495, 900), foilFlat('dampremmend', 800, 513, 900), wool(800, 513, 787), flat('insulation', 'isolatielaag/pir-160', 970, 513, 730),
          flat('structure', 'hoeklijn/100x100x10', 1000, 700), brick(1010, 710, 590), ...ties(1050), flat('membrane', 'strook/bitumen-5', 970, 673, 730), up('membrane', 'strook/bitumen-5', 1110, 678, 170), up('membrane', 'strook/lood-2', 1115, 780, 90), flat('membrane', 'strook/lood-2', 1060, 870, 57),
          up('membrane', 'strook/epdm-2', 970, 712, 300), flat('membrane', 'strook/epdm-2', 970, 710, 140), tape(700, 700),
        ],
        behind: [joists(898, 310, 802)], levels: [PEIL('dekvloer-1'), UNDER('staalprofiel-1', 'ligger', 'beam'), OVER('strook-1', 'dakbedekking', 'roofing')],
        buildUps: [FACADE(1120), line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [1400, 250], [1400, 760])],
        choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [CAVITY(905)], notes: [MASONRY, TIES, LATER, ['Ligger, hoeklijn en brandwerende bekleding volgen uit een berekening. Stut de gevel voordat de doorbraak wordt gemaakt.', 'Beam, angle and fire protection follow from a calculation. Prop the facade before the opening is made.']],
      },
    ];
  };

  return [
    ...pitched(),
    foundation({ id: 'fundering-ks-langsgevel', number: 'D-111', d: 100, bearing: false, names: ['Fundering met langsgevel in kalkzandsteen', 'Foundation with sand-lime brick long facade'], text: ['Spouwmuur op een funderingsbalk, langs een geïsoleerde kanaalplaatvloer die evenwijdig aan de gevel ligt.', 'Cavity wall on a foundation beam, beside an insulated hollow-core floor that spans parallel to the facade.'] }),
    foundation({ id: 'fundering-ks-kopgevel', number: 'D-112', d: 120, bearing: true, names: ['Fundering met kopgevel in kalkzandsteen', 'Foundation with sand-lime brick gable wall'], text: ['Dragende spouwmuur aan het einde van het blok; de geïsoleerde kanaalplaatvloer ligt met nokken op de funderingsbalk.', 'Load-bearing cavity wall at the end of the terrace; the insulated hollow-core floor bears on the foundation beam with nibs.'] }),
    {
      id: 'fundering-ks-woningscheiding', number: 'D-113', breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', own: true,
      names: ['Fundering onder ankerloze spouwmuur', 'Foundation below party wall without ties'], text: ['Woningscheidende wand van twee bladen kalkzandsteen op één funderingsbalk; de vloeren liggen los van elkaar.', 'Party wall of two sand-lime brick leaves on one foundation beam; the floors are kept apart.'],
      frame: [230, -220, 1370, 1460],
      parts: [
        flat('insulation', 'isolatielaag/eps-150', 0, 510, 770), flat('insulation', 'isolatielaag/eps-150', 830, 510, 770), slab(0, 660, 770), slab(830, 660, 770),
        ...footing(550, 0, W, 1050, [560, 920], [flat('ground', 'aanvulling/zand', 1050, 0, 0, { values: { L: 550, d: 510 } })]),
        screed(0, 860, 643), screed(957, 860, 643), up('insulation', 'isolatielaag/steenwol-7', 643, 860, 70), up('insulation', 'isolatielaag/steenwol-7', 950, 860, 70),
        ...twin(860, 100, 'kimblok'), ...twin(960, 600), tape(650, 860), tape(950, 860),
      ],
      sizes: cageSizes(550, 0, 500, 500),
      levels: [...FLOOR, ...BEAM],
      buildUps: [PARTY(1260), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1160], [200, 510])],
      choices: { ...TWIN_CHOICES, vloerisolatie: [150, 100, 150, 200, 250] }, stretch: [...TWIN, { by: 'dekvloer', axis: 'y', at: 895 }, { by: 'vloerisolatie', axis: 'y', at: 585 }],
      notes: [MASONRY, STRIP, NOTES.NIBS, SOUND, NOTES.REBAR],
    },
    {
      id: 'verdiepingsvloer-ks-langsgevel', number: 'D-211', breaks: ['left', 'bottom', 'top'], subject: 'floor', own: true,
      names: ['Verdiepingsvloer met langsgevel in kalkzandsteen', 'Storey floor with sand-lime brick long facade'], text: ['Kanaalplaatvloer langs de gevel; de isolatie loopt voor de vloerrand door.', 'Hollow-core floor along the facade; the insulation runs on in front of the floor edge.'],
      frame: [60, 60, 1240, 1240], sizes: [courses(1165, 625)],
      parts: [
        slab(0, 500, 800), ...cores(500, 60, 230, 400, 570), screed(0, 700, 693), up('insulation', 'isolatielaag/steenwol-7', 693, 700, 70),
        leaf(700, 0, 500), leaf(700, 700, 600), wool(800, 0, 1300), brick(1010, 0, 1300), ...ties(250, 1000), tape(700, 500), tape(700, 700),
      ],
      levels: FLOOR, buildUps: [FACADE(1100), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [200, 1000], [200, 300])],
      heat: {
        inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1300, extend: 1000 }],
        zones: [zone('inside', 0, 770, 700, 1300, AIR), zone('inside', 0, 0, 700, 500, AIR), zone('outside', 970, 0, 1170, 1300, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 770, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 700, rsi: 0.13, rse: 0.13 }],
      },
      choices: { ...CHOICES, vloer: [200, 200, 260, 320] }, stretch: [CAVITY(), { by: 'dekvloer', axis: 'y', at: 735 }, { by: 'vloer', axis: 'y', at: 600 }],
      notes: [MASONRY, TIES],
    },
    {
      id: 'verdiepingsvloer-ks-woningscheiding', number: 'D-411', breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', own: true,
      names: ['Verdiepingsvloer op ankerloze spouwmuur', 'Storey floor on party wall without ties'], text: ['De kanaalplaatvloeren van twee woningen liggen elk op een eigen blad; de spouw loopt door.', 'The hollow-core floors of two dwellings each bear on their own leaf; the cavity runs on.'],
      frame: [180, 60, 1420, 1240],
      parts: [
        slab(0, 500, 770), slab(830, 500, 770), screed(0, 700, 643), screed(957, 700, 643), up('insulation', 'isolatielaag/steenwol-7', 643, 700, 70), up('insulation', 'isolatielaag/steenwol-7', 950, 700, 70),
        ...twin(0, 500), ...twin(700, 600), tape(650, 500), tape(650, 700), tape(950, 500), tape(950, 700),
      ],
      levels: FLOOR, buildUps: [PARTY(1100), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [200, 1000], [200, 300])],
      choices: { ...TWIN_CHOICES, vloer: [200, 200, 260, 320] }, stretch: [...TWIN, { by: 'dekvloer', axis: 'y', at: 735 }, { by: 'vloer', axis: 'y', at: 600 }],
      notes: [MASONRY, SOUND],
    },
    {
      id: 'kozijn-ks-onderdorpel', number: 'D-311', breaks: ['bottom', 'top'], subject: 'opening', own: true,
      names: ['Onderdorpel in spouwmuur', 'Window sill in cavity wall'], text: ['Houten kozijn voor in de spouw, op een multiplex strook die de isolatie afdekt.', 'Timber window at the front of the cavity, on a plywood strip that covers the insulation.'],
      frame: [560, 60, 1240, 900],
      parts: [
        leaf(700, 0, 600), wool(800, 0, 582), brick(1010, 0, 570), flat('timber', 'plaat/multiplex-18', 800, 582, 194), flat('finish', 'plaat/multiplex-18', 670, 600, 210),
        flat('frame', 'kozijnhout/onderdorpel-67x114', 880, 600), up('glass', 'isolatieglas/hr-plus-plus-24', 907, 669, 331), up('frame', 'houten-deel/17x21', 886, 667),
        flat('cladding', 'zetwerk/waterslag-164x71', 976, 541), ...ties(300), tapeFlat(880, 600),
      ],
      behind: [beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 994, 632, 368, { mirror: true })],
      levels: [level('bottom', 'kozijnhout-1', 'ok. kozijn', 'u/s window', { datum: true }), OVER('plaat-2', 'vensterbank', 'window board')],
      buildUps: [FACADE(200)], choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [CAVITY(860)],
      notes: [MASONRY, TIES],
    },
    {
      id: 'kozijn-ks-bovendorpel', number: 'D-312', breaks: ['bottom', 'top'], subject: 'opening', own: true,
      names: ['Bovendorpel in spouwmuur', 'Window head in cavity wall'], text: ['Betonlatei in het binnenblad en een stalen hoeklijn onder het metselwerk, met een waterkering boven het kozijn.', 'Concrete lintel in the inner leaf and a steel angle below the brickwork, with a damp-proof course above the window.'],
      frame: [560, 300, 1240, 1160],
      parts: [
        flat('structure', 'latei/100x140', 700, 600), leaf(700, 740, 500), wool(800, 618, 622), flat('structure', 'hoeklijn/100x100x10', 1000, 590), brick(1010, 600, 640),
        flat('timber', 'plaat/multiplex-18', 800, 600, 194), up('membrane', 'strook/epdm-2', 970, 618, 300), flat('membrane', 'strook/epdm-2', 970, 616, 30),
        flat('frame', 'kozijnhout/bovendorpel-67x114', 880, 533), up('glass', 'isolatieglas/hr-plus-plus-24', 907, 200, 348), up('frame', 'houten-deel/17x21', 886, 533),
        flat('finish', 'plaat/gips-12-5', 700, 587.5, 180), ...ties(950), tapeFlat(880, 600),
      ],
      behind: [beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 994, 200, 333, { mirror: true })],
      levels: [level('top', 'kozijnhout-1', 'bk. kozijn', 'top of window', { datum: true }), OVER('latei-1', 'latei', 'lintel')],
      buildUps: [FACADE(1050)], choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [CAVITY(860)],
      notes: [MASONRY, TIES, ['Maat en oplegging van latei en hoeklijn volgen uit een berekening.', 'Size and bearing of lintel and angle follow from a calculation.']],
    },
    {
      id: 'kozijn-ks-stijl', number: 'D-313', plane: 'horizontal', breaks: ['left', 'right'], subject: 'opening', own: true,
      names: ['Kozijnstijl in spouwmuur', 'Window jamb in cavity wall'], text: ['Horizontale doorsnede over de stijl; het metselwerk dekt de buitenrand van het kozijn af.', 'Horizontal section through the jamb; the brickwork covers the outer edge of the window.'],
      frame: [0, -20, 840, 430],
      parts: [
        flat('glass', 'isolatieglas/hr-plus-plus-24', 0, 185, 215), flat('frame', 'houten-deel/17x21', 200, 209), flat('frame', 'kozijnhout/stijl-67x114', 200, 116), up('timber', 'plaat/multiplex-18', 270, 116, 194),
        flat('cladding', 'steenlaag/baksteen-100', 250, 0, 650), flat('insulation', 'isolatielaag/glaswol-170', 288, 140, 612), flat('structure', 'steenlaag/kalkzandsteen-100', 270, 310, 630),
        up('finish', 'plaat/gips-12-5', 257.5, 230, 180), up('connector', 'spouwanker/rvs-4', 450, 50, 310), up('connector', 'spouwanker/rvs-4', 750, 50, 310), tape(267, 230),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [600, 500], [600, -50])], choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [{ by: 'spouwisolatie', axis: 'y', at: 260 }],
      notes: [MASONRY, TIES],
    },
    {
      id: 'gevelhoek-ks', number: 'D-314', plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', own: true,
      names: ['Gevelhoek van spouwmuren', 'Corner of cavity walls'], text: ['Horizontale doorsnede over een buitenhoek; isolatie en luchtspouw lopen de hoek om.', 'Horizontal section through an outer corner; insulation and air gap run round it.'],
      frame: [-20, -20, 840, 840],
      parts: [
        up('cladding', 'steenlaag/baksteen-100', 0, 0, 900), flat('cladding', 'steenlaag/baksteen-100', 100, 0, 800), up('insulation', 'isolatielaag/glaswol-170', 140, 140, 760), flat('insulation', 'isolatielaag/glaswol-170', 310, 140, 590),
        up('structure', 'steenlaag/kalkzandsteen-100', 310, 310, 590), flat('structure', 'steenlaag/kalkzandsteen-100', 410, 310, 490), up('connector', 'spouwanker/rvs-4', 560, 50, 310), flat('connector', 'spouwanker/rvs-4', 50, 560, 310),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [700, 700], [700, -50])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'right', at: 900, extend: 1000 }, { edge: 'top', at: 900, extend: 1000 }],
        zones: [zone('inside', 410, 410, 900, 900, 0.13), zone('outside', -20, -20, 140, 900, 0.13), zone('outside', 140, -20, 900, 140, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 410, outer: 140, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'right', inner: 410, outer: 140, rsi: 0.13, rse: 0.13 }],
      },
      choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: ['x', 'y'].map((axis) => ({ by: 'spouwisolatie', axis, at: 200 })),
      notes: [MASONRY, TIES],
    },
    {
      id: 'dakrand-ks', number: 'D-511', breaks: ['left', 'bottom'], subject: 'roof', own: true,
      names: ['Dakrand op spouwmuur', 'Roof edge on cavity wall'], text: ['Plat dak van kanaalplaat met een gemetselde opstand; de dakisolatie loopt tegen de opstand omhoog.', 'Flat roof of hollow-core slabs with a masonry upstand; the roof insulation turns up against it.'],
      frame: [60, 60, 1190, 1080],
      parts: [
        slab(0, 500, 800), ...cores(500, 60, 230, 400, 570), leaf(700, 0, 500), leaf(700, 700, 300), wool(800, 0, 1000), brick(1010, 0, 1000),
        flat('insulation', 'isolatielaag/pir-160', 0, 700, 640), up('insulation', 'isolatielaag/pir-60', 640, 700, 300), flat('membrane', 'strook/bitumen-5', 0, 860, 640), up('membrane', 'strook/bitumen-5', 635, 865, 135),
        flat('timber', 'plaat/multiplex-18', 635, 1000, 475), flat('cladding', 'zetwerk/dakrandkap-505x60', 620, 962), ...ties(300), tape(700, 500),
      ],
      levels: [level('top', 'betonlaag-1', 'bk. kanaalplaat', 'top of slab', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing'), OVER('zetwerk-1', 'dakrand', 'roof edge')],
      buildUps: [FACADE(200), line('dak', ['Dak', 'Roof'], [200, 300], [200, 1000])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
        zones: [zone('inside', 0, 0, 700, 500, AIR), zone('outside', 970, 0, 1190, 1080, 0.13), zone('outside', 0, 860, 1190, 1080, 0.04)],
        flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 865, rsi: 0.13, rse: 0.13 }, { buildUp: 'dak', edge: 'left', inner: 700, outer: 970, rsi: 0.1, rse: 0.04 }],
      },
      choices: { spouwisolatie: CHOICES.spouwisolatie, dakisolatie: [160, 140, 160, 180, 200] }, stretch: [CAVITY(), { by: 'dakisolatie', axis: 'y', at: 770 }],
      notes: [MASONRY, TIES, ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.']],
    },
  ];
};
