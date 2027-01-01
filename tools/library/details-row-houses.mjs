// Details for serial housing: sand-lime brick walls, hollow-core floors and a brick
// facade. Own principle details, drawn from left (inside) to right (outside). They
// share their helpers with the other details, which hand them over as a kit.
import { timberHouses } from './details-timber-houses.mjs';

/** What stands there already, in a detail of an extension. */
const old = (...rows) => rows.flat().map((r) => ({ ...r, state: 'existing' }));

export const rowHouses = (kit) => {
  const { cores, flat, up, deep, OLD_BEAM, tape, tapeFlat, foil, foilFlat, across, line, zone, level, OVER, UNDER, PEIL, RAW, GRADE, AIR, BEAM, SLAB, footing, cageSizes, beyond, reveal, revealFlat, WINDOW, OPENING, tie, ANCHORED, MASONRY_ONLY, CAST, AT_NIBS, NOTES } = kit;
  const MASONRY = ['Eigen principedetail voor seriematige woningbouw. Maten zijn gangbare maten, geen berekening.', 'Own principle detail for serial housing. Its sizes are common ones, not the outcome of a calculation.'];
  const TIES = ['De spouwankers zijn van roestvast staal rond 4 mm: ten minste 4 per m², met extra ankers langs openingen, randen en hoeken. Ze liggen in een lintvoeg, iets aflopend naar buiten. Ze staan als voorbeeld in de tekening en tellen niet mee in de Rc-waarde.', 'The cavity ties are of stainless steel, 4 mm: at least 4 per m², with more along openings, edges and corners. They lie in a bed joint and fall slightly to the outside. They are an example and are left out of the Rc value.'];
  const SOUND = ['Twee bladen met een spouw zonder ankers. Laat de geluidwering toetsen: die hangt ook af van de fundering en het dak.', 'Two leaves with a cavity without ties. Have the sound insulation checked: it also depends on foundation and roof.'];
  const STRIP = ['Kies op staal of op palen. De strook, de paal en hun maten zijn een voorbeeld en tellen niet mee in de psi-waarde.', 'Choose shallow or on piles. Strip, pile and their sizes are an example and are left out of the psi value.'];
  const leaf = (x, y, L, d = 100) => up('structure', `steenlaag/kalkzandsteen-${d}`, x, y, L);
  const brick = (x, y, L) => up('cladding', 'steenlaag/baksteen-100', x, y, L);
  const wool = (x, y, L) => up('insulation', 'isolatielaag/glaswol-170', x, y, L);
  const ties = (...ys) => ys.map((y) => tie(755, y, 0));
  const slab = (x, y, L) => flat('structure', 'betonlaag/kanaalplaat-200', x, y, L);
  /** The cores of a ground floor that ends against a cast wall. */
  const poured = (x, y, more = {}) => cores(x, y, more).map((c) => ({ ...c, when: c.when.replace(/^overspanning/, 'if(binnenblad == 2, overspanning, 9)') }));
  /** Floating floor on a slab with its top at y: 20 of insulation and 70 of screed, 90 in all. `own` is without a choice. */
  const floating = (x, y, L, kind = 'steenwol', own = false) => [flat('insulation', `isolatielaag/${kind}-20`, x, y, L, own ? {} : { when: 'zwevend > 0' }), flat('finish', 'dekvloer/zandcement-70', x, y + 20, L)];
  const FLOATING = [20, 0, 20, 30];
  /** The same choice as a stretch: y is the top of the slab. */
  const FLOAT = (y) => ({ by: 'zwevend', axis: 'y', at: y + 10 });
  /** Plaster on the inner face of a leaf at x; `side` 1 is a room on its right. */
  const plaster = (x, y, L, side = -1) => up('finish', 'pleisterlaag/gips-10', side < 0 ? x - 10 : x, y, L);
  /** Straight skirting on the floor at y, against the plaster or against the bare leaf. */
  const skirting = (x, y, side = -1) => { const at = side < 0 ? x - 10 : x + 25; return flat('finish', 'plaat/designplint-15', at, y, 120, { rotation: 90, formulas: [{ at: 'position.0', expression: `${at} ${side < 0 ? '+' : '-'} 10 * (1 - stuclaag)` }] }); };
  /** The foot of the brickwork: a soldier course or plain courses, with the open head joints in the lowest one. */
  const foot = (x, y, L) => [
    { ...up('cladding', 'steenlaag/rollaag-100', x, y, 222.5), when: 'rollaag == 1' }, { ...brick(x, y + 222.5, L - 222.5), when: 'rollaag == 1' }, { ...brick(x, y, L), when: 'rollaag == 0' },
    { ...up('core', 'stootvoeg/open-100', x, y, 50, { mark: ['open stootvoeg, h.o.h. ca. 1000 mm', 'open head joint, at about 1000 mm'] }), when: 'stootvoegen == 1' },
  ];
  /** Open head joints in the lowest course of the outer leaf, where the open cavity ends. */
  const weep = (x, y) => deep({ ...up('core', 'stootvoeg/open-100', x, y, 50, { mark: ['open stootvoeg, h.o.h. ca. 1000 mm', 'open head joint, at about 1000 mm'], free: { y: 'still' } }), when: 'stootvoegen == 1' });
  /** The membrane and the foot of the brickwork stand one course above the ground outside. They go with the finished floor. */
  const FOOTED = { x: 900, ys: [860, 877.5, 879.5], by: 62.5 };
  const FLOOR = [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB];
  /** On a storey the floor is a hollow-core slab or cast concrete. */
  const UPPER = [PEIL('dekvloer-1'), RAW('betonlaag-1'), UNDER('betonlaag-1', 'ruwe vloer', 'bare floor')];
  const FACADE = (y) => line('gevel', ['Gevel', 'Facade'], [500, y], [1300, y]);
  const CHOICES = { spouwisolatie: [170, 130, 150, 170, 200], dekvloer: [70, 50, 60, 70, 80, 90] };
  const CAVITY = (at = 900) => ({ by: 'spouwisolatie', axis: 'x', at });
  /** The choice of the inner leaf with its thickness: `at` lies in the leaf. */
  const LEAF = (at = 750, axis = 'x') => ({ by: 'wanddikte', axis, at });
  const FOOT = ['Onderin de gevel staan open stootvoegen op de waterkering, net boven het maaiveld, hier hart op hart ongeveer 1000 mm. Ze voeren water af en ventileren de spouw. In de onderste laag van het metselwerk staan ze ook. De rollaag is een keuze.', 'At the foot of the facade open head joints stand on the damp-proof course, just above the ground, here at about 1000 mm centres. They drain water and ventilate the cavity. The lowest course of the brickwork has them too. The soldier course is a choice.'];
  const DRAINED = ['Onder de waterkering blijft de luchtspouw open. In de berekening telt die spouw als buitenlucht, aan de veilige kant.', 'Below the damp-proof course the cavity stays open. In the calculation it counts as outside air, on the safe side.'];
  const FINISHED = ['De stuclaag van 10 mm en de designplint van 120 x 15 mm zijn voorbeelden.', 'The plaster of 10 mm and the design skirting of 120 x 15 mm are examples.'];
  const LOWER = { by: 'balkpeil', axis: 'y', at: 505 };
  const SHELLS = ['Dit detail geldt voor kalkzandsteen en voor gietbouw. Bij gietbouw is de vloer op de verdieping in het werk gestort en staat de betonwand op de funderingsbalk; de kanaalplaatvloer op de begane grond ligt 10 mm vrij van die wand. De maten zijn een voorbeeld.', 'This detail holds for sand-lime brick and for cast concrete. In cast concrete the storey floor is poured in place and the wall stands on the foundation beam; the hollow-core ground floor is kept 10 mm clear of that wall. The sizes are an example.'];

  /** Foundation of a facade; the inner leaf is 100 thick, or 120 where the floor bears on it. */
  const foundation = ({ id, d, text, bearing, r = 160, q = r + 20, cast = true }) => ({
    id, breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', text, own: true,
    frame: [160, -370, 1290, 1340 + q], bearing,
    parts: [
      ...(cast ? [{ ...slab(0, 500 + r, 800), when: MASONRY_ONLY }, { ...slab(0, 500 + r, 790 - d), when: CAST }, { ...flat('insulation', 'isolatielaag/eps-150', 0, 350 + r, 800), when: MASONRY_ONLY }, { ...flat('insulation', 'isolatielaag/eps-150', 0, 350 + r, 790 - d), when: CAST }] : [slab(0, 500 + r, 800), flat('insulation', 'isolatielaag/eps-150', 0, 350 + r, 800)]), ...cores(800, 500 + r),
      ...(cast ? poured(790 - d, 500 + r) : []),
      ...footing(620, 0, 1360, 800, [[680, 800]], [flat('ground', 'aanvulling/zand', 1120, 0, 0, { values: { L: 240, d: 500 } }), flat('ground', 'aanvulling/zand', 1110, 500, 0, { values: { L: 250, d: 180 + q } })], { face: 1110, ...(cast ? { cast: { x: 790 - d, nibs: [[670 - d, 790 - d]] } } : {}) }),
      ...floating(0, 700 + r, 800 - d - 7, 'eps', !cast), up('insulation', 'isolatielaag/steenwol-7', 800 - d - 7, 700 + r, 90),
      { ...leaf(800 - d, 700 + r, 840, d), ...(cast ? { when: MASONRY_ONLY } : {}) }, ...(cast ? [{ ...up('structure', `betonlaag/wand-gestort-${d}`, 800 - d, 500, 1020 + q), when: CAST }] : []), plaster(800 - d, 770 + q, 750), skirting(800 - d, 770 + q), deep(up('insulation', 'isolatielaag/xps-170', 800, 500, 250 + q)), wool(800, 750 + q, 770),
      deep(up('structure', 'steenlaag/baksteen-100', 1010, 500, 377.5)), weep(1010, 515), flat('membrane', 'strook/epdm-2', 970, 877.5, 140), ...foot(1010, 879.5, 640.5 + q), ...ties(1060 + q, 1310 + q),
      tape(800 - d, 700 + r),
    ],
    sizes: cageSizes(620, 0, 500, 500, { to: 800, face: 1110 }), lifted: FOOTED,
    levels: [...FLOOR, ...(cast ? [RAW('betonlaag-2'), { ...SLAB, component: 'betonlaag-2' }] : []), ...BEAM, GRADE('aanvulling-3')],
    buildUps: [FACADE(1200 + q), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1000 + q], [200, 350 + r])],
    heat: {
      nibs: AT_NIBS, inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1360, extend: 20000 }, { edge: 'bottom', at: -440, extend: 20000 }, { edge: 'top', at: 1520 + q, extend: 1000 }],
      zones: [{ ...zone('outside', 970, 500, 1010, 877.5, 0.13), deep: true }, zone('inside', 0, 770 + q, 800 - d, 1520 + q, AIR), zone('outside', 970, 877.5, 1010, 1520 + q, 0.13), zone('outside', 1010, 877.5, 1110, 1520 + q, 0.13), zone('outside', 1110, 680 + q, 1360, 1520 + q, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 770 + q, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 800 - d, rsi: 0.17, rse: 0.04, ground: { wall: 310 + d, conductivity: 2 } },
      ],
    },
    ...(cast ? { shell: { cast: true } } : {}), beam: { right: 1120, limit: cast ? `if(binnenblad == 2, ${640 - d}, 660)` : 640 },
    choices: { ...(cast ? { wanddikte: [d] } : {}), ...CHOICES, zwevend: FLOATING, vloerisolatie: [150, 100, 150, 200, 250] },
    stretch: [LOWER, ...(cast ? [LEAF(800 - d / 2)] : []), CAVITY(), { by: 'dekvloer', axis: 'y', at: 735 + q }, FLOAT(700 + r), { by: 'vloerisolatie', axis: 'y', at: 585 }],
    notes: [MASONRY, ...(cast ? [SHELLS] : []), STRIP, TIES, FOOT, DRAINED, FINISHED, NOTES.NIBS, NOTES.FORMWORK, NOTES.GROUND, NOTES.REBAR],
  });

  /**
   * Foundation below a door: no wall on it, and the floor runs on over the top of the insulation up
   * to the threshold. `sill` is what stands there, `front` its inner face.
   */
  const entrance = ({ id, text, front, sill, behind, notes }) => {
    const base = foundation({ id, d: 100, text, bearing: false, cast: false });
    const gone = /^(steenlaag|spouwanker|dekvloer|strook\/epdm|isolatielaag\/(glaswol|xps|steenwol-7|eps-20)|folie|pleisterlaag|plaat|stootvoeg)/;
    return {
      ...base, heat: undefined, breaks: ['left', 'right', 'bottom'], frame: [160, -370, 1290, 1520], behind,
      parts: [
        ...base.parts.filter((p) => !gone.test(p.ref) && !(p.ref === 'aanvulling/zand' && p.position[1] === 500)),
        deep(flat('ground', 'aanvulling/zand', 1110, 500, 0, { values: { L: 250, d: 396 } }), 'd'), flat('ground', 'aanvulling/zand', 1052, 870, 0, { values: { L: 58, d: 26 } }),
        deep(up('insulation', 'isolatielaag/xps-170', 800, 500, 324)), deep(up('structure', 'steenlaag/baksteen-100', 1010, 500, 368)), weep(1010, 515), flat('membrane', 'strook/epdm-2', 1008, 868, 104), up('membrane', 'strook/epdm-2', 1110, 668, 202), flat('membrane', 'strook/afdichtband-10', 1010, 870, 40, { mark: ['stelblokjes en afdichtband, 10 mm', 'setting blocks and sealing tape, 10 mm'] }), flat('structure', 'vulblok/zij-200', 800, 660, null, { when: 'overspanning == 1' }),
        flat('timber', 'spouwlat/stelregel-50', 805, 830, 165), up('seal', 'strook/luchtdicht-5', 800, 833, 26), flat('seal', 'strook/luchtdicht-5', front + 14, 880, 10), flat('connector', 'hoekanker/drager-150x100x6', 950, 830, null, { rotation: 180 }),
        ANCHORED.hol(806, 765, 180), flat('connector', 'schroef/houtschroef-5x40', 880, 824, null, { rotation: 90, when: 'ankers * schroeven == 1' }),
        ...floating(0, 860, 800, 'eps', true).slice(0, 1), flat('finish', 'dekvloer/zandcement-70', 0, 880, front - 7), up('insulation', 'isolatielaag/steenwol-7', front - 7, 880, 70),
        flat('cladding', 'zetwerk/gevelgoot-100x50', 1065, 896), flat('finish', 'plaat/betontegel-50', 1169, 896, 191), ...sill,
      ],
      levels: [...FLOOR, ...BEAM, level('top', 'plaat-1', 'bestrating', 'paving'), OVER('drempel-1', 'dorpel', 'sill')],
      buildUps: [base.buildUps[1]], choices: { spouwisolatie: base.choices.spouwisolatie, vloerisolatie: base.choices.vloerisolatie }, stretch: [LOWER, CAVITY(910), base.stretch.at(-1)],
      notes: [MASONRY, ...notes, BORNE, STEP, STRIP, NOTES.NIBS, NOTES.FORMWORK, NOTES.REBAR, OPENING.source, LATER],
    };
  };
  const BORNE = ['De dorpel ligt binnen op een stelregel, die met stalen hoekdragers aan de vloerrand vastzit, en buiten op het metselwerk. Ondersteun en veranker hem ten minste om de 300 mm. Tussen dorpel, stelregel en vloer zit een luchtdichte band. Stort de kanalen van de vloer vol waar de ankers komen.', 'Inside the sill lies on a setting rail, held to the edge of the floor by steel angle brackets; outside it lies on the brickwork. Support and anchor it at least every 300 mm. An airtight strip lies between sill, rail and floor. Fill the cores of the slab with concrete where the anchors come.'];
  const STEP = ['De dorpel steekt 15 mm boven de vloer uit en 19 mm boven de bestrating; het Bbl staat bij de toegang ten hoogste 20 mm toe. Houd de bestrating ten minste 15 mm vrij van de dorpel, leg hem met afschot van de gevel af en voer het water af met een gevelgoot.', 'The sill rises 15 mm above the floor and 19 mm above the paving; the Dutch building decree allows 20 mm at most at an entrance. Keep the paving at least 15 mm clear of the sill, lay it to fall away from the facade and drain the water with a facade drain.'];

  const W = 1600;
  /** Two leaves of 120 with a cavity of 60 between them. */
  const twin = (y, L) => [650, 830].map((x) => leaf(x, y, L, 120));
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
      // Every layer ends at the same place as the insulation.
      const end = (v) => Number((from === undefined ? L + (run === 'up' ? -1 : 1) * (v - 12) * TAN : L).toFixed(1));
      const bevel = (d) => (from === undefined ? { run, s: (run === 'up' ? 1 : -1) * d * TAN } : { run });
      return [
        put('board', 'plaat/osb-12', start(0), 0, L, bevel(12)), put('insulation', 'isolatielaag/glaswol-285', start(12), 12, L, bevel(285)),
        put('foil', 'folie/dampremmend', start(12), 12, L, { run }), put('foil', 'folie/dampopen', start(297), 297, end(297), { run }),
      ];
    };
    const batten = (u, L, run) => put('cladding', 'lat/tengel-25', u, 297, L, { run, grain: 'along' });
    /* The lower row comes first, so that each row lies over the one below. */
    const tiles = (...us) => us.toSorted((a, b) => b - a).flatMap((u) => [put('cladding', 'panlat/50x22', u, 322), put('cladding', 'dakpan/lengte-382', u, 344)]);
    const rib = (u) => put('timber', 'houten-deel/38x285', u, 12);
    const through = (u) => line('hellend-dak', ['Hellend dak', 'Pitched roof'], at(u, -60), at(u, 400));
    /** Something that stands square on the slope: its far side lies at u, its foot at v. */
    const stand = (group, ref, u, v, L) => ({ group, ref, position: at(u, v), values: { L }, rotation: 50 });
    return { at, put, stand, element, batten, tiles, rib, through };
  };
  /** The same roof cut along the ridge, from x0 to x1 with its inner face at y. */
  const flatRoof = (x0, x1, y, ribs = []) => [
    flat('board', 'plaat/osb-12', x0, y, x1 - x0), flat('insulation', 'isolatielaag/glaswol-285', x0, y + 12, x1 - x0), ...ribs.map((x) => flat('timber', 'houten-deel/38x285', x, y + 12)), foilFlat('dampremmend', x0, y + 12, x1 - x0),
  ];
  /** Counter battens, a batten and the tiles across: whole tiles 202 apart, of which the last has its lock at `last`. */
  const tiled = (x1, y, battens, last) => [...battens.map((x) => flat('cladding', 'panlat/50x25', x, y + 297)), flat('cladding', 'lat/panlat-22', 0, y + 322, x1, { grain: 'along' }), ...Array.from({ length: Math.ceil(last / 202) + 1 }, (_, i) => flat('cladding', 'dakpan/dwars-202', last - i * 202, y + 344)).reverse()];
  /** The verge above a brick leaf with its outer face at x = 1110: the leaf is closed below the battens and the verge tile hangs in front of it. */
  const verge = (y) => [...tiled(1099, y, [326, 920], 683), flat('cladding', 'dakpan/gevelpan-rechts', 885, y + 344), flat('cladding', 'strook/mortel-20', 1010, y + 300, 100)];
  /** What a lowered ceiling beside a beam hangs on: battens on rails, one on hangers below the floor and one against the beam. `y` is the top of the board. */
  const lowered = (y, soffit, batten = 'lat/tengel-25', on = y + Number(batten.split('-').at(-1))) => [
    flat('finish', batten, 0, y, 650, { grain: 'along' }), flat('finish', 'houten-deel/38x89', 164, on), flat('finish', 'houten-deel/38x89', 612, on),
    flat('finish', 'wandvlak/stijl', 126, on, 0, { values: { L: 38, d: soffit - on }, mark: ['hanger 38 mm, h.o.h. 600', 'hanger 38 mm, at 600'] }),
  ];
  /** Joists seen beside the section. */
  const joists = (x, y, L) => beyond('timber', 'houten-deel/38x185', 'left', 'x', x, y, L);
  const ROOFED = ['Pannendak van 40 graden op dakelementen met ribben en glaswol. De elementen, hun verankering en de latafstand volgen uit de berekening en de gekozen pan.', 'Tiled roof of 40 degrees on elements with ribs and glass wool. The elements, their fixing and the batten spacing follow from the calculation and the chosen tile.'];
  const LATER = ['De psi-waarde van deze aansluiting is nog niet berekend.', 'The psi value of this junction has not been calculated yet.'];
  const TRIMMED = ['De raveling in het dak is een voorbeeld; maten en verbindingen volgen uit een berekening.', 'The trimming of the roof is an example; sizes and fixings follow from a calculation.'];
  const HEAD = (x, y, top) => [flat('frame', 'kozijnhout/bovendorpel-67x114', x, y), up('glass', 'isolatieglas/hr-plus-plus-24', x + 27, top, y + 15 - top, { values: { L: y + 15 - top, rand: 1 } }), up('frame', 'houten-deel/17x21', x + 6, y)];
  const pitched = () => {
    const eaves = slope(680, 660);
    const [right, left] = [slope(800, 500), slope(800, 500, true)];
    const below = slope(700, 500);
    const above = slope(600, 500);
    return [
      {
        id: 'verdiepingsvloer-ks-kopgevel', breaks: ['left', 'bottom', 'top'], subject: 'floor', own: true, bearing: true,
        text: ['Vloer die met zijn kop op het dragende binnenblad ligt; de isolatie loopt voor de vloer door.', 'Floor that bears with its head on the load-bearing inner leaf; the insulation runs on in front of it.'],
        frame: [60, 60, 1240, 1260],
        parts: [
          slab(0, 500, 800), ...cores(800, 500), ...floating(0, 700, 673), up('insulation', 'isolatielaag/steenwol-7', 673, 700, 90), leaf(680, 0, 500, 120), leaf(680, 700, 620, 120), plaster(680, 0, 500), plaster(680, 790, 530), skirting(680, 790), wool(800, 0, 1320), brick(1010, 0, 1320), ...ties(250, 1020), tape(680, 500), tape(680, 700),
        ],
        levels: UPPER, buildUps: [FACADE(1120), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [200, 1020], [200, 300])],
        heat: {
          inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
          cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1320, extend: 1000 }],
          zones: [zone('inside', 0, 790, 680, 1320, AIR), zone('inside', 0, 0, 680, 500, AIR), zone('outside', 970, 0, 1240, 1320, 0.13)],
          flanks: [{ buildUp: 'gevel', edge: 'top', inner: 790, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 700, rsi: 0.13, rse: 0.13 }],
        },
        shell: { cast: true }, choices: { wanddikte: [120], ...CHOICES, zwevend: FLOATING, vloer: [200, 200, 260, 320] }, stretch: [LEAF(740), CAVITY(), { by: 'dekvloer', axis: 'y', at: 755 }, FLOAT(700), { by: 'vloer', axis: 'y', at: 600 }], notes: [MASONRY, SHELLS, TIES, FINISHED],
      },
      {
        id: 'dak-ks-woningscheiding', breaks: ['left', 'right', 'bottom'], subject: 'separation', own: true, shell: { cast: true },
        text: ['Doorsnede evenwijdig aan de nok: de dakelementen zijn boven de spouw onderbroken en de naad is met steenwol gevuld.', 'Section parallel to the ridge: the roof elements are interrupted above the cavity and the joint is filled with stone wool.'],
        frame: [180, 60, 1420, 960],
        parts: [
          ...twin(0, 480), plaster(650, 0, 500), plaster(950, 0, 500, 1), ...[650, 830].map((x) => flat('insulation', 'isolatielaag/steenwol-20', x, 480, 120)),
          ...flatRoof(0, 770, 500, [332, 732]), ...flatRoof(830, W, 500, [830, 1230]), up('insulation', 'isolatielaag/steenwol-60', 770, 480, 317),
          foilFlat('dampopen', 0, 797, W), ...tiled(W, 500, [326, 726, 824, 1224], 1490), tape(650, 500), tape(950, 500),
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
        id: 'dakvoet-ks', breaks: ['left', 'bottom'], subject: 'roof', own: true, shell: { cast: true },
        text: ['Pannendak op een muurplaat op de zoldervloer; de isolatie van dak en spouw sluit op elkaar aan.', 'Tiled roof on a wall plate on the attic floor; the insulation of roof and cavity meets.'],
        frame: [300, 60, 1340, 1490],
        parts: [
          slab(0, 300, 800), ...cores(800, 300), leaf(700, 0, 300), plaster(700, 0, 300), ...floating(0, 500, 673, 'steenwol', true), up('insulation', 'isolatielaag/steenwol-7', 673, 500, 90),
          wool(800, 0, 480), flat('insulation', 'isolatiewig/dakvoet-170', 800, 480), brick(1010, 0, 655), ...ties(150), flat('timber', 'muurplaat/120x160', 680, 500), flat('connector', 'hoekanker/70x70x3', 610, 500),
          ...eaves.element(1240, { from: 240, run: 'up' }), eaves.rib(202), eaves.batten(322, 1340, 'up'), eaves.put('cladding', 'panlat/50x37', 270, 322), ...eaves.tiles(30, -282, -594, -906, -1218),
          up('cladding', 'plaat/multiplex-18', 1110, 560, 110), flat('cladding', 'dakgoot/bak-165x110', 1128, 560), eaves.put('membrane', 'strook/epdm-2', 200, 295, 165), tape(680, 660), tape(700, 300),
        ],
        levels: [level('top', 'dekvloer-1', 'zoldervloer', 'attic floor', { datum: true }), OVER('betonlaag-1', 'ruwe vloer', 'bare floor'), OVER('dakgoot-1', 'goot', 'gutter')],
        buildUps: [FACADE(200), eaves.through(-200)], notes: [MASONRY, TIES, ROOFED, LATER],
      },
      {
        id: 'nok-hellend-dak', breaks: ['left', 'right'], subject: 'roof', own: true,
        text: ['Twee dakelementen steunen in de nok te lood tegen elkaar. De nokvorst ligt op de bovenste pannen en zit vast op een staande ruiter; de ondervorst sluit de nok af en laat lucht door.', 'Two roof elements lean plumb against each other at the ridge. The ridge tile rests on the upper tiles and is fixed to an upright ridge batten; the ridge roll closes the ridge and lets air through.'],
        frame: [250, 0, 1350, 1160],
        parts: [
          ...left.element(1200), ...right.element(1200), ...[left, right].flatMap((r) => [r.put('timber', 'nokregel/38x285-40', -12 * TAN, 12), r.batten(-322 * TAN + 20, 1300), ...r.tiles(-234, 78, 390, 702, 1014), r.put('membrane', 'strook/ondervorst-3', -281, 362, 120)]),
          flat('timber', 'houten-deel/38x120', 781, 926), flat('cladding', 'dakpan/nokvorst-225', 800, 944), tapeFlat(800, 499.8),
        ],
        buildUps: [right.through(300)], notes: [MASONRY, ROOFED, LATER],
      },
      {
        id: 'dakrand-ks-kopgevel', breaks: ['left', 'bottom'], subject: 'roof', own: true, shell: { cast: true },
        text: ['Doorsnede evenwijdig aan de nok: het dakelement loopt over het binnenblad door tot aan de spouwisolatie; het metselwerk is onder de panlatten dichtgezet en de gevelpan hangt ervoor. De doorsnede staat haaks op het dakvlak.', 'Section parallel to the ridge: the roof element runs over the inner leaf up to the cavity insulation; the brickwork is closed below the battens and the verge tile hangs in front of it. The section is square to the slope.'],
        frame: [60, 60, 1240, 960],
        parts: [
          leaf(680, 0, 480, 120), plaster(680, 0, 500), flat('insulation', 'isolatielaag/steenwol-20', 680, 480, 120), wool(800, 0, 500), brick(1010, 0, 800), ...ties(200),
          ...flatRoof(0, 970, 500, [332, 932]), foilFlat('dampopen', 0, 797, 970), ...verge(500), tape(680, 500),
        ],
        buildUps: [FACADE(320), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [425, 400], [425, 930])],
        heat: {
          inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
          cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
          zones: [zone('inside', 0, 0, 680, 500, AIR), zone('outside', 970, 0, 1240, 960, 0.13), zone('outside', 0, 797, 1240, 960, 0.04)],
          flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 797, rsi: 0.13, rse: 0.13 }, { buildUp: 'hellend-dak', edge: 'left', inner: 680, outer: 970, rsi: 0.1, rse: 0.04 }],
        },
        notes: [MASONRY, TIES, ROOFED],
      },
      {
        id: 'dakkapel-onderdorpel', breaks: ['right', 'top'], subject: 'opening', own: true,
        text: ['Borstwering van de dakkapel op de raveling, met een loodslabbe over de pannen.', 'Apron wall of the dormer on the trimmed roof, with a lead flashing over the tiles.'],
        frame: [380, 20, 1250, 1480],
        parts: [
          ...below.element(1200), below.rib(10), below.batten(-262, 1300), ...below.tiles(-240, 72, 384, 696, 1008),
          up('timber', 'houten-deel/38x185', 515, 500), up('insulation', 'isolatielaag/glaswol-185', 515, 538, 526), up('timber', 'houten-deel/38x185', 515, 1064), up('board', 'plaat/osb-12', 503, 500, 602), foil('dampremmend', 503, 500, 602), up('finish', 'plaat/gips-12-5', 490.5, 500, 602),
          up('board', 'plaat/multiplex-9', 700, 888, 214), foil('dampopen', 709, 888, 214), up('membrane', 'strook/lood-2', 709.5, 979, 120), below.put('membrane', 'strook/lood-2', -299, 374, 190),
          flat('finish', 'plaat/multiplex-18', 470, 1102, 240), flat('frame', 'kozijnhout/onderdorpel-67x114', 640, 1120), up('glass', 'isolatieglas/hr-plus-plus-24', 667, 1189, 331), up('frame', 'houten-deel/17x21', 646, 1187), flat('cladding', 'zetwerk/waterslag-99x71', 736, 1061), tapeFlat(640, 1120),
        ],
        behind: [reveal('gips', 490.5, 640, 1120, 400), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 754, 1152, 368, { mirror: true })],
        levels: [level('bottom', 'kozijnhout-1', 'ok. kozijn', 'u/s window', { datum: true })],
        buildUps: [line('gevel', ['Borstwering', 'Apron wall'], [430, 960], [711, 960]), below.through(300)], notes: [MASONRY, ROOFED, TRIMMED, LATER],
      },
      {
        id: 'dakkapel-dakrand', breaks: ['left', 'bottom'], subject: 'roof', own: true,
        text: ['Plat dak van de dakkapel met een boeiboord; de isolatie loopt voor de kopbalk langs.', 'Flat roof of the dormer with a fascia; the insulation runs on in front of the header.'],
        frame: [400, 330, 1160, 1160],
        parts: [
          flat('board', 'plaat/multiplex-18', 0, 803, 960), flat('timber', 'plaat/multiplex-18', 700, 600, 278), flat('timber', 'houten-deel/38x185', 884, 618), flat('timber', 'houten-deel/38x185', 922, 618), up('board', 'plaat/multiplex-18', 960, 618, 442),
          foilFlat('dampremmend', 0, 821, 900), flat('insulation', 'isolatielaag/pir-160', 0, 821, 900), up('insulation', 'isolatielaag/pir-60', 900, 821, 239), up('insulation', 'isolatielaag/pir-60', 978, 600, 460),
          flat('membrane', 'strook/bitumen-5', 0, 981, 900), up('membrane', 'strook/bitumen-5', 895, 986, 74), flat('timber', 'plaat/multiplex-18', 895, 1060, 151), flat('cladding', 'zetwerk/dakrandkap-190x60', 875, 1022),
          up('cladding', 'plaat/gevelplaat-8', 1038, 585, 475), flat('cladding', 'plaat/multiplex-9', 974, 591, 64), flat('finish', 'plaat/gips-12-5', 0, 605.5, 700), flat('finish', 'plaat/gips-12-5', 700, 587.5, 160), ...HEAD(860, 533, 200), tapeFlat(860, 600),
        ],
        behind: [reveal('gips', 700, 860, 200, 387.5), joists(0, 618, 884), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 974, 200, 333, { mirror: true })],
        levels: [level('top', 'kozijnhout-1', 'bk. kozijn', 'top of window', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing'), OVER('zetwerk-1', 'dakrand', 'roof edge')],
        buildUps: [line('dak', ['Dak van de dakkapel', 'Roof of the dormer'], [550, 520], [550, 1050])], notes: [MASONRY, TRIMMED, LATER, ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.']],
      },
      {
        id: 'dakkapel-hellend-dak', breaks: ['left', 'right'], subject: 'roof', own: true,
        text: ['Het platte dak van de dakkapel sluit aan op het pannendak; de dakbedekking loopt onder de pannen omhoog.', 'The flat roof of the dormer meets the tiled roof; its roofing runs up below the tiles.'],
        frame: [100, 360, 1150, 1430],
        parts: [
          ...above.element(1400, { run: 'up' }), above.rib(-300), above.batten(-345, 1200, 'up'), above.put('cladding', 'panlat/50x37', -438, 322), ...above.tiles(-678, -990, -1302),
          flat('timber', 'houten-deel/38x185', 600, 512.5), flat('timber', 'houten-deel/38x185', 638, 512.5), flat('finish', 'plaat/gips-12-5', 600, 500, 700), flat('board', 'plaat/multiplex-18', 600, 697.5, 700), foilFlat('dampremmend', 600, 715.5, 700), flat('insulation', 'isolatielaag/pir-160', 600, 715.5, 700),
          flat('membrane', 'strook/bitumen-5', 600, 875.5, 700), above.put('membrane', 'strook/bitumen-5', -245, 297.5, 300, { run: 'up' }), tape(600, 500),
        ],
        behind: [joists(676, 512.5, 624)], levels: [level('top', 'strook-1', 'dakbedekking', 'roofing', { datum: true })],
        buildUps: [line('dak', ['Dak van de dakkapel', 'Roof of the dormer'], [900, 440], [900, 950]), above.through(-560)], notes: [MASONRY, ROOFED, TRIMMED, LATER],
      },
      {
        id: 'dakkapel-zijwang', breaks: ['left', 'top'], subject: 'roof', own: true,
        text: ['Doorsnede evenwijdig aan de nok: de geïsoleerde zijwang staat op de raveling, met een loden goot langs de pannen.', 'Section parallel to the ridge: the insulated cheek stands on the trimmed roof, with a lead gutter beside the tiles.'],
        frame: [60, 420, 900, 1200],
        parts: [
          ...flatRoof(0, 600, 500, [524, 562]), foilFlat('dampopen', 0, 797, 591), flat('cladding', 'panlat/50x25', 250, 797), flat('cladding', 'panlat/50x25', 535, 797), flat('cladding', 'lat/panlat-22', 0, 822, 560, { grain: 'along' }), flat('membrane', 'strook/lood-2', 400, 844, 188), ...[-178, 24, 226].map((x) => flat('cladding', 'dakpan/dwars-202', x, 846)),
          up('timber', 'houten-deel/38x185', 600, 500), up('insulation', 'isolatielaag/glaswol-185', 600, 538, 702), up('board', 'plaat/osb-12', 785, 500, 740), foil('dampremmend', 785, 500, 740), up('finish', 'plaat/gips-12-5', 797, 500, 740),
          up('board', 'plaat/multiplex-9', 591, 797, 443), foil('dampopen', 591, 797, 443), up('membrane', 'strook/lood-2', 588, 846, 174), up('cladding', 'lat/tengel-25', 563, 990, 250), up('cladding', 'plaat/gevelplaat-8', 555, 970, 270),
        ],
        buildUps: [line('gevel', ['Zijwang', 'Cheek'], [860, 1100], [500, 1100]), line('hellend-dak', ['Hellend dak', 'Pitched roof'], [400, 440], [400, 930])], notes: [MASONRY, ROOFED, TRIMMED, LATER],
      },
      {
        id: 'dakrand-aanbouw', breaks: ['left', 'bottom'], subject: 'roof', own: true, shell: { cast: true },
        text: ['Houten balklaag met een warm dak; de spouwisolatie loopt door tot onder de dakrand.', 'Timber joists with a warm roof; the cavity insulation runs on up to the roof edge.'],
        frame: [240, 60, 1190, 1120],
        parts: [
          leaf(700, 0, 500), plaster(700, 0, 525.5), up('timber', 'houten-deel/38x89', 705, 500), wool(800, 0, 1040), brick(1010, 0, 1040), ...ties(300), flat('board', 'plaat/multiplex-18', 0, 723, 782), up('board', 'plaat/multiplex-18', 782, 538, 502),
          foilFlat('dampremmend', 0, 741, 782), flat('insulation', 'isolatielaag/pir-160', 0, 741, 722), up('insulation', 'isolatielaag/pir-60', 722, 741, 299), flat('membrane', 'strook/bitumen-5', 0, 901, 722), up('membrane', 'strook/bitumen-5', 717, 906, 134),
          flat('timber', 'plaat/multiplex-18', 717, 1040, 393), flat('cladding', 'muurafdekking/aluminium-60', 701, 1002, 425), flat('finish', 'plaat/gips-12-5', 0, 525.5, 700), tape(700, 500),
        ],
        behind: [joists(0, 538, 782)], levels: [level('top', 'steenlaag-1', 'bk. binnenblad', 'top of inner leaf', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')],
        buildUps: [FACADE(200), line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [400, 440], [400, 1000])],
        choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [CAVITY()], notes: [MASONRY, TIES, LATER, ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.']],
      },
      {
        id: 'aanbouw-doorbraak', breaks: ['left', 'right', 'top'], subject: 'roof', own: true, shell: { cast: true },
        text: ['Een stalen ligger vangt vloer en binnenblad op en een hoeklijn het metselwerk; dakisolatie en spouwisolatie sluiten op elkaar aan.', 'A steel beam carries floor and inner leaf and an angle the brickwork; the insulation of roof and cavity meets.'],
        frame: [60, 200, 1560, 1240],
        parts: [
          slab(0, 500, 800), ...cores(800, 500), ...floating(0, 700, 693, 'steenwol', true), up('insulation', 'isolatielaag/steenwol-7', 693, 700, 90), leaf(700, 700, 600), plaster(700, 790, 510), skirting(700, 790), flat('structure', 'staalprofiel/hea200', 650, 310),
          flat('finish', 'plaat/gips-12-5', 0, 297.5, 1700), ...lowered(310, 500), flat('timber', 'houten-deel/38x185', 860, 310), flat('board', 'plaat/multiplex-18', 800, 495, 900), foilFlat('dampremmend', 800, 513, 900), wool(800, 513, 787), flat('insulation', 'isolatielaag/pir-160', 970, 513, 730),
          flat('membrane', 'strook/bitumen-5', 970, 673, 730), ...OPENING.abutment(false, 678), ...ties(1175), tape(700, 700),
        ],
        behind: [joists(898, 310, 802)], levels: [PEIL('dekvloer-1'), UNDER('staalprofiel-1', 'ligger', 'beam'), OVER('strook-1', 'dakbedekking', 'roofing')],
        buildUps: [FACADE(1120), line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [1400, 250], [1400, 760])],
        choices: { spouwisolatie: CHOICES.spouwisolatie }, stretch: [CAVITY(905)], notes: [MASONRY, OPENING.outlet, TIES, LATER, ['Ligger, hoeklijn en brandwerende bekleding volgen uit een berekening. Stut de gevel voordat de doorbraak wordt gemaakt.', 'Beam, angle and fire protection follow from a calculation. Prop the facade before the opening is made.']],
      },
    ];
  };

  const upper = slope(100, 1350);
  /** The details that complete the building: doors, stairwell, extension, roof window and rooflight. */
  const completing = [
    entrance({
      id: 'fundering-ks-voordeur', front: 936,
      text: ['De voordeur staat op een laagreliëfdorpel, die binnen op een stelregel aan de vloerrand ligt en buiten op het metselwerk. De deur heeft een dubbele kierdichting.', 'The front door stands on a low-relief sill, which lies on a setting rail at the floor edge inside and on the brickwork outside. The door has two seals.'],
      sill: OPENING.door.sill(880, 700),
      behind: [reveal('gips', 700, 936, 950, 570), reveal('metselwerk', 1050, 1110, 946, 574), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 1050, 965, 700, { mirror: true })],
      notes: [OPENING.door.note, OPENING.door.size, ['Het kozijn staat op neuten, zodat het kopshout van de stijlen boven de dorpel begint. De weldorpel houdt slagregen uit de naad.', 'The jambs stand on blocks, so that their end grain starts above the sill. The weather bar keeps driving rain out of the joint.']],
    }),
    {
      id: 'fundering-aanbouw-woning', breaks: ['left', 'right', 'bottom'], subject: 'foundation', own: true, bearing: false,
      text: ['Onder de doorbraak blijven de oude funderingsbalk en de voet van het metselwerk staan. De vloer van de aanbouw ligt er los van en mag apart zetten. De begane grond van de woning is hier een kanaalplaatvloer.', 'Below the opening the old foundation beam and the foot of the brickwork stay in place. The floor of the extension is kept apart and may settle on its own. The ground floor of the house is a hollow-core slab here.'],
      frame: [160, -370, 1640, 1150],
      parts: [
        ...old(flat('insulation', 'isolatielaag/eps-150', 0, 510, 800), slab(0, 660, 800), cores(800, 660)), flat('insulation', 'isolatielaag/eps-150', 1170, 510, 630), slab(1170, 660, 630), ...cores(1170, 660, { mirror: true }),
        ...old(footing(620, 0, 1800, 800, [[680, 800]], [flat('ground', 'kruipruimte/leeg', 1120, 0, 0, { values: { L: 680, d: 510 } })], { existing: true })),
        ...old(up('insulation', 'isolatielaag/xps-170', 800, 500, 342), up('structure', 'steenlaag/baksteen-100', 1010, 500, 342)), up('insulation', 'isolatielaag/steenwol-60', 1110, 510, 332, { free: { y: 'foot' } }), flat('timber', 'plaat/multiplex-18', 800, 842, 368),
        ...floating(0, 860, 1160, 'eps'), up('insulation', 'isolatielaag/steenwol-10', 1160, 860, 90, { mark: ['zettingsvoeg 10 mm', 'settlement joint 10 mm'] }), ...floating(1170, 860, 630, 'eps'),
      ],
      sizes: cageSizes(620, 0, 500, 500, { existing: true }), levels: [...FLOOR, ...OLD_BEAM],
      buildUps: [line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1180], [200, 510])],
      beam: { right: 1120, limit: 640, existing: true }, choices: { dekvloer: CHOICES.dekvloer, zwevend: FLOATING, vloerisolatie: [150, 100, 150, 200, 250] }, stretch: [LOWER, { by: 'dekvloer', axis: 'y', at: 915 }, FLOAT(860), { by: 'vloerisolatie', axis: 'y', at: 585 }],
      notes: [MASONRY, STRIP, NOTES.NIBS, ['De vloer van de aanbouw draagt op de eigen fundering van de aanbouw, buiten deze doorsnede. Zet de voeg ook door in de vloerafwerking.', 'The floor of the extension bears on its own foundation, outside this section. Carry the joint through in the floor finish.'], NOTES.REBAR, LATER],
    },
    entrance({
      id: 'fundering-schuifpui', front: 928,
      text: ['Doorsnede waar het schuivende en het vaste deel elkaar overlappen. Het schuifdeel loopt binnen op een rail in de laagreliëfdorpel, het vaste deel staat buiten op een vulstuk op het afschot.', 'Section where the sliding and the fixed leaf overlap. The sliding leaf runs inside on a rail in the low-relief sill, the fixed leaf stands outside on a filler on its slope.'],
      sill: [flat('frame', 'drempel/schuifpui-122x85', 928, 880), flat('frame', 'drempel/looprail-40x13', 936, 962), ...[['schuifdeel', 928], ['vastdeel', 994]].flatMap(([kind, x]) => [flat('frame', `kozijnhout/${kind}-56x190`, x, 971), up('glass', 'isolatieglas/hr-plus-plus-24', x + 16, 1143, 460)])],
      behind: [reveal('gips', 700, 928, 950, 570), reveal('hout', 928, 1050, 965, 555), reveal('metselwerk', 1050, 1110, 946, 574)],
      notes: [['De dorpel is hier 122 mm breed, voor twee delen van 56 mm met 10 mm ertussen. De spouwlat rondom het kozijn is bij een schuifpui verplicht. Belast de bovendorpel niet. De leverancier geeft het profiel, het hang- en sluitwerk en de bevestiging.', 'The sill is 122 mm wide here, for two leaves of 56 mm with 10 mm between them. A sliding door needs the cavity batten all round its frame. Put no load on its head. The supplier gives the profile, the fittings and the fixing.']],
    }),
    {
      id: 'verdiepingsvloer-ks-trapgat', shell: { cast: true, floor: true }, breaks: ['left'], subject: 'floor', own: true, bearing: false,
      text: ['De trap hangt aan een houten regel tegen de vloerrand; de bovenste trede dekt de rand en de dekvloer af.', 'The stair hangs on a timber rail against the floor edge; the top tread covers the edge and the screed.'],
      frame: [120, 260, 1380, 1340],
      parts: [
        slab(0, 500, 800), ...cores(800, 500), flat('structure', 'vulblok/zij-200', 800, 500, null, { when: 'overspanning == 1' }), ...floating(0, 700, 780), up('insulation', 'isolatielaag/steenwol-20', 780, 700, 50, { mark: ['randstrook 20 mm', 'edge strip 20 mm'] }), up('timber', 'plaat/multiplex-18', 800, 480, 270), flat('timber', 'houten-deel/38x185', 818, 510), flat('timber', 'trede/vuren-40', 780, 750, 110),
        flat('timber', 'trede/vuren-40', 870, 560, 250), flat('timber', 'trede/vuren-40', 1090, 370, 250), flat('connector', 'schroef/betonschroef-10x100', 856, 600, null, { rotation: 180 }),
      ],
      behind: [beyond('timber', 'houten-deel/38x89', 'bottom', 'y', 786, 790, 460), beyond('timber', 'houten-deel/38x89', 'bottom', 'y', 976, 600, 460)],
      levels: UPPER, buildUps: [line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [300, 1000], [300, 300])],
      choices: { dekvloer: CHOICES.dekvloer, zwevend: FLOATING }, stretch: [{ by: 'dekvloer', axis: 'y', at: 735 }, FLOAT(700)],
      notes: [MASONRY, ['De optrede is hier 190 mm en de aantrede 220 mm. De bevestiging van de trap en de raveling in de vloer volgen uit een berekening.', 'The rise is 190 mm and the going 220 mm here. The fixing of the stair and the trimming of the floor follow from a calculation.']],
    },
    {
      id: 'voordeur-ks-bovendorpel', least: 110, breaks: ['bottom', 'top'], subject: 'opening', own: true,
      text: ['Bovendorpel van de voordeur, met dezelfde spouwlat, waterkering en latei als bij een raam. Het deurblad draait naar binnen en heeft een dubbele kierdichting: in de sponning en onder de opdek.', 'Head of the front door, with the same batten, damp-proof course and lintel as a window. The leaf opens inwards and has two seals: in the rebate and below its lip.'],
      frame: [560, 300, 1240, 1160],
      parts: [
        { ...flat('structure', 'latei/100x140', 700, 600), when: 'binnenblad < 2' }, { ...up('structure', 'betonlaag/wand-prefab-100', 700, 600, 140), when: 'binnenblad == 3' }, { ...up('structure', 'betonlaag/wand-gestort-100', 700, 600, 140), when: CAST }, leaf(700, 740, 500), plaster(700, 587.5, 652.5), wool(800, 650, 590), ...OPENING.above(),
        ...WINDOW.in(OPENING.door.head()), WINDOW.less(flat('finish', 'plaat/gips-12-5', 700, 587.5, 236)), ...ties(950),
      ],
      behind: OPENING.seen(WINDOW.behind(700, [200, 387.5], [200, 333], [200, 410])), sizes: [WINDOW.size(440), ...OPENING.sizes],
      levels: [level('top', 'kozijnhout-1', 'bk. kozijn', 'top of frame', { datum: true }), OVER('latei-1', 'latei', 'lintel')],
      buildUps: [FACADE(1050)], shell: { cast: true }, choices: { negge: WINDOW.choice, wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie }, stretch: [LEAF(), CAVITY(860)],
      notes: [MASONRY, SHELLS, OPENING.door.note, OPENING.door.size, OPENING.cavity, OPENING.water, OPENING.steel, OPENING.other, OPENING.move, WINDOW.note, TIES, OPENING.source, LATER],
    },
    {
      id: 'gevelhoek-aanbouw', plane: 'horizontal', breaks: ['left', 'bottom'], subject: 'corner', own: true,
      text: ['Horizontale doorsnede waar de gevel van de aanbouw op die van de woning aansluit; isolatie en luchtspouw lopen de hoek om.', 'Horizontal section where the facade of the extension meets that of the house; insulation and air gap run round the corner.'],
      frame: [60, 60, 1000, 1000],
      parts: [
        flat('cladding', 'steenlaag/baksteen-100', 0, 500, 500), up('cladding', 'steenlaag/baksteen-100', 500, 0, 600), flat('insulation', 'isolatielaag/glaswol-170', 0, 640, 640), up('insulation', 'isolatielaag/glaswol-170', 640, 0, 810),
        flat('structure', 'steenlaag/kalkzandsteen-100', 0, 810, 910), flat('finish', 'pleisterlaag/gips-10', 0, 910, 920), up('finish', 'pleisterlaag/gips-10', 910, 0, 910), up('structure', 'steenlaag/kalkzandsteen-100', 810, 0, 810), tie(250, 855, 270), tie(855, 250, 180),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [350, 980], [350, 440])],
      shell: { cast: true }, choices: { wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie }, stretch: ['x', 'y'].flatMap((axis) => [LEAF(860, axis), { by: 'spouwisolatie', axis, at: 700 }]),
      notes: [MASONRY, SHELLS, TIES, LATER],
    },
    {
      id: 'ligger-oplegging', breaks: ['left', 'right', 'bottom', 'top'], subject: 'opening', own: true, shell: { cast: true },
      text: ['Doorsnede over de lengte van de ligger boven de doorbraak. Een oplegblok spreidt de last over het binnenblad.', 'Section along the beam above the opening. A padstone spreads the load over the inner leaf.'],
      frame: [60, -60, 1340, 1000],
      parts: [
        slab(0, 500, 1500), ...[680, 1500].map((x) => { return { ...cores(x, 500)[0], when: MASONRY_ONLY }; }),
        flat('structure', 'wandvlak/kalkzandsteen', 0, -200, 0, { values: { L: 600, d: 340 } }), flat('structure', 'wandvlak/kalkzandsteen', 0, 140, 0, { values: { L: 380, d: 360 } }), flat('structure', 'wandvlak/kalkzandsteen', 0, 700, 0, { values: { L: 1500, d: 400 } }),
        flat('structure', 'oplegblok/beton-140', 380, 140, 220), flat('membrane', 'strook/mortel-10', 400, 280, 200), flat('structure', 'staalligger/plaat-20', 400, 290, 200),
        flat('structure', 'staalligger/flens-10', 400, 310, 1100), flat('structure', 'staalligger/hea200-lijf', 400, 320, 1100), flat('structure', 'staalligger/flens-10', 400, 490, 1100), flat('finish', 'plaat/gips-12-5', 600, 297.5, 900),
      ],
      levels: [level('top', 'betonlaag-1', 'bk. ruwe vloer', 'top of bare floor', { datum: true }), UNDER('staalligger-2', 'ligger', 'beam')], buildUps: [],
      notes: [MASONRY, ['Ligger, oplegplaat, oplegblok en brandwerende bekleding volgen uit een berekening. Stut de vloer en de gevel voordat de doorbraak wordt gemaakt.', 'Beam, bearing plate, padstone and fire protection follow from a calculation. Prop the floor and the facade before the opening is made.']],
    },
    {
      id: 'dakraam-hellend-dak', breaks: ['left', 'right'], subject: 'opening', own: true,
      text: ['Doorsnede in de lengte van de helling: een VELUX GGL-dakraam tussen twee ravelingen, met gootstukken onder en over de pannen.', 'Section along the slope: a VELUX GGL roof window between two trimmers, with flashings below and over the tiles.'],
      frame: [380, 130, 1500, 1660],
      parts: [
        ...upper.element(504.5, { from: 0 }), upper.rib(504.5), upper.batten(-200, 704), ...upper.tiles(-240, 72), upper.put('membrane', 'strook/lood-2', 440, 346, 103),
        upper.put('frame', 'dakraam/velux-ggl-boven-70', 545, 255), upper.put('frame', 'dakraam/velux-ggl-onder-70', 1095, 255, null, { run: 'up' }), upper.put('glass', 'isolatieglas/velux-70', 635, 358, 408, { values: { L: 408, rand: 2 } }),
        ...[[575, 562.5], [1078.5, 1098.5]].flatMap(([board, wool]) => [upper.stand('finish', 'plaat/gips-12-5', board, 0, 268), upper.stand('insulation', 'isolatielaag/steenwol-20', wool, 12, 243)]),
        ...upper.element(750, { from: 1136.5 }), upper.rib(1098.5), upper.batten(1098.5, 790), ...upper.tiles(1175, 1487, 1799), upper.put('membrane', 'strook/lood-2', 1108, 374, 190),
      ],
      behind: [
        { ...revealFlat('gips', 0, 491, 0, 268), position: upper.at(575, 0), rotation: 320 }, { ...revealFlat('hout', 0, 550, 0, 43), group: 'frame', position: upper.at(545, 255), rotation: 320 }, { ...revealFlat('hout', 0, 408, 0, 60), group: 'frame', position: upper.at(635, 298), rotation: 320 },
      ],
      buildUps: [upper.through(1390)], notes: [MASONRY, ROOFED, TRIMMED, ['Maten, glasopbouw en U-waarden komen van de productbladen van de VELUX GGL, versies van 3 en 15 december 2026. Uw is 1,3 W/m2K met beglazing 70 en 1,0 met 66SG. De kozijndoorsnede is vereenvoudigd en getekend voor de kleinste hoogte, 550 mm; het merk is een voorbeeld en geen aanbeveling.', 'Sizes, glazing and U values come from the data sheets of the VELUX GGL, versions of 3 and 15 December 2026. Uw is 1.3 W/m2K with glazing 70 and 1.0 with 66SG. The section of the frame is simplified and drawn for the smallest height, 550 mm; the brand is an example and not a recommendation.'], ['Inbouwdiepte en gootstukken staan er als principe; volg de inbouwtekening van de fabrikant.', 'Installation depth and flashings are shown in principle; follow the installation drawing of the maker.'], LATER],
    },
    {
      id: 'lichtkoepel-plat-dak', breaks: ['left', 'right'], subject: 'opening', own: true,
      text: ['Geïsoleerde opstand op de raveling; de dakbedekking loopt tot onder de rand van de lichtkoepel omhoog.', 'Insulated upstand on the trimmer; the roofing runs up to below the rim of the rooflight.'],
      frame: [180, 420, 1120, 1200],
      parts: [
        flat('board', 'plaat/multiplex-18', 0, 723, 700), flat('timber', 'houten-deel/38x185', 624, 538), flat('timber', 'houten-deel/38x185', 662, 538), foilFlat('dampremmend', 0, 741, 622),
        flat('insulation', 'isolatielaag/pir-160', 0, 741, 622), up('insulation', 'isolatielaag/pir-60', 622, 741, 259), up('timber', 'plaat/multiplex-18', 682, 741, 259), flat('membrane', 'strook/bitumen-5', 0, 901, 622), up('membrane', 'strook/bitumen-5', 617, 906, 94),
        flat('timber', 'plaat/multiplex-18', 617, 1000, 83), flat('frame', 'kozijnhout/koepelrand-83x50', 617, 1018), flat('glass', 'isolatieglas/hr-plus-plus-24', 625, 1068, 675), flat('finish', 'plaat/gips-12-5', 0, 525.5, 700), up('finish', 'plaat/multiplex-18', 700, 525.5, 492.5), tapeFlat(680, 741),
      ],
      behind: [revealFlat('hout', 718, 582, 525.5, 1018), beyond('frame', 'kozijnhout/koepelrand-83x50', 'left', 'x', 718, 1018, 582), joists(0, 538, 624)], levels: [level('top', 'strook-1', 'dakbedekking', 'roofing', { datum: true }), OVER('kozijnhout-1', 'opstand', 'upstand')],
      buildUps: [line('dak', ['Dak van de aanbouw', 'Roof of the extension'], [380, 440], [380, 1000])],
      choices: { dakisolatie: [160, 140, 160, 180, 200] }, stretch: [{ by: 'dakisolatie', axis: 'y', at: 820 }],
      notes: [MASONRY, TRIMMED, ['Het afschot van het dak is niet getekend. De beglazing van de lichtkoepel is een voorbeeld.', 'The fall of the roof is not drawn. The glazing of the rooflight is an example.'], LATER],
    },
  ];

  return [
    ...pitched(), ...completing,
    ...timberHouses({ ...kit, house: { MASONRY, TIES, STRIP, FOOT, DRAINED, ROOFED, LATER, FLOATING, FLOAT, CHOICES, LOWER, CAVITY, FOOTED, weep, brick, slab, floating, foot, slope, flatRoof, tiled, verge, joists, HEAD, lowered } }),
    foundation({ id: 'fundering-ks-langsgevel', d: 100, bearing: false, text: ['Spouwmuur op een funderingsbalk met een geïsoleerde kanaalplaatvloer op nokken. De plaat ligt hier met zijn zijkant langs de gevel; kopoplegging kan ook.', 'Cavity wall on a foundation beam with an insulated hollow-core floor on nibs. The slab lies with its side along the facade here; end bearing is a choice.'] }),
    foundation({ id: 'fundering-ks-kopgevel', d: 120, bearing: true, text: ['Dragende spouwmuur aan het einde van het blok; de geïsoleerde kanaalplaatvloer ligt met nokken op de funderingsbalk.', 'Load-bearing cavity wall at the end of the terrace; the insulated hollow-core floor bears on the foundation beam with nibs.'] }),
    {
      id: 'fundering-ks-woningscheiding', breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', own: true, shell: { cast: true }, bearing: true,
      text: ['Woningscheidende wand van twee losse bladen op één funderingsbalk; de vloeren liggen los van elkaar.', 'Party wall of two separate leaves on one foundation beam; the floors are kept apart.'],
      frame: [230, -370, 1370, 1480],
      parts: [
        ...[[770, 830, MASONRY_ONLY], [640, 960, CAST]].flatMap(([to, from, when]) => [slab(0, 660, to), slab(from, 660, W - from), flat('insulation', 'isolatielaag/eps-150', 0, 510, to), flat('insulation', 'isolatielaag/eps-150', from, 510, W - from)].map((r) => ({ ...r, when }))), ...cores(770, 660), ...cores(830, 660, { mirror: true }), ...poured(640, 660), ...poured(960, 660, { mirror: true }),
        ...footing(550, 0, W, 1050, [[650, 770], [830, 830]], [flat('ground', 'kruipruimte/leeg', 1050, 0, 0, { values: { L: 550, d: 510 } })], { both: true, cast: { x: 640, right: 960, nibs: [[520, 640], [960, 960]] } }),
        ...floating(0, 860, 643, 'eps'), ...floating(957, 860, 643, 'eps'), up('insulation', 'isolatielaag/steenwol-7', 643, 860, 90), up('insulation', 'isolatielaag/steenwol-7', 950, 860, 90),
        ...twin(860, 720).map((l) => ({ ...l, when: MASONRY_ONLY })), ...[650, 830].map((x) => ({ ...up('structure', 'betonlaag/wand-gestort-120', x, 500, 1080), when: CAST })), plaster(650, 950, 630), plaster(950, 950, 630, 1), skirting(650, 950), skirting(950, 950, 1), tape(650, 860), tape(950, 860),
      ],
      sizes: cageSizes(550, 0, 500, 500, { both: true }),
      levels: [...FLOOR, RAW('betonlaag-3'), { ...SLAB, component: 'betonlaag-3' }, ...BEAM],
      buildUps: [PARTY(1280), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1180], [200, 510])],
      choices: { ...TWIN_CHOICES, zwevend: FLOATING, vloerisolatie: [150, 100, 150, 200, 250] }, beam: { cast: 100 }, stretch: [LOWER, ...TWIN, { by: 'dekvloer', axis: 'y', at: 915 }, FLOAT(860), { by: 'vloerisolatie', axis: 'y', at: 585 }],
      notes: [MASONRY, STRIP, NOTES.NIBS, NOTES.FORMWORK, SOUND, FINISHED, NOTES.REBAR],
    },
    {
      id: 'verdiepingsvloer-ks-langsgevel', breaks: ['left', 'bottom', 'top'], subject: 'floor', own: true,
      text: ['Vloer langs de gevel; de isolatie loopt voor de vloerrand door.', 'Floor along the facade; the insulation runs on in front of the floor edge.'],
      frame: [60, 60, 1240, 1260],
      parts: [
        slab(0, 500, 800), ...cores(800, 500), ...floating(0, 700, 693), up('insulation', 'isolatielaag/steenwol-7', 693, 700, 90),
        leaf(700, 0, 500), leaf(700, 700, 620), plaster(700, 0, 500), plaster(700, 790, 530), skirting(700, 790), wool(800, 0, 1320), brick(1010, 0, 1320), ...ties(250, 1020), tape(700, 500), tape(700, 700),
      ],
      levels: UPPER, buildUps: [FACADE(1120), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [200, 1020], [200, 300])],
      heat: {
        inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1320, extend: 1000 }],
        zones: [zone('inside', 0, 790, 700, 1320, AIR), zone('inside', 0, 0, 700, 500, AIR), zone('outside', 970, 0, 1170, 1320, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 790, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 700, rsi: 0.13, rse: 0.13 }],
      },
      shell: { cast: true }, choices: { wanddikte: [100], ...CHOICES, zwevend: FLOATING, vloer: [200, 200, 260, 320] }, stretch: [LEAF(), CAVITY(), { by: 'dekvloer', axis: 'y', at: 755 }, FLOAT(700), { by: 'vloer', axis: 'y', at: 600 }],
      notes: [MASONRY, SHELLS, TIES, FINISHED],
    },
    {
      id: 'verdiepingsvloer-ks-woningscheiding', breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', own: true, shell: { cast: true }, bearing: true,
      text: ['De vloeren van twee woningen liggen elk op een eigen blad; de spouw loopt door.', 'The floors of two dwellings each bear on their own leaf; the cavity runs on.'],
      frame: [180, 60, 1420, 1260],
      parts: [
        slab(0, 500, 770), slab(830, 500, 770), ...cores(770, 500), ...cores(830, 500, { mirror: true }), ...floating(0, 700, 643), ...floating(957, 700, 643), up('insulation', 'isolatielaag/steenwol-7', 643, 700, 90), up('insulation', 'isolatielaag/steenwol-7', 950, 700, 90),
        ...twin(0, 500), ...twin(700, 620), plaster(650, 0, 500), plaster(950, 0, 500, 1), plaster(650, 790, 530), plaster(950, 790, 530, 1), skirting(650, 790), skirting(950, 790, 1), tape(650, 500), tape(650, 700), tape(950, 500), tape(950, 700),
      ],
      levels: UPPER, buildUps: [PARTY(1120), line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [200, 1020], [200, 300])],
      choices: { ...TWIN_CHOICES, zwevend: FLOATING, vloer: [200, 200, 260, 320] }, stretch: [...TWIN, { by: 'dekvloer', axis: 'y', at: 755 }, FLOAT(700), { by: 'vloer', axis: 'y', at: 600 }],
      notes: [MASONRY, SOUND, FINISHED],
    },
    {
      id: 'kozijn-ks-onderdorpel', least: 110, breaks: ['bottom', 'top'], subject: 'opening', own: true,
      text: ['Houten kozijn met een vrij te kiezen negge op een massieve spouwlat, die met een stalen hoekanker aan het binnenblad vastzit.', 'Timber window with an outer reveal of any depth on a solid cavity batten, held to the inner leaf by a steel angle bracket.'],
      frame: [560, 60, 1240, 900],
      parts: [
        leaf(700, 0, 600), plaster(700, 0, 600), wool(800, 0, 550), ...OPENING.below('steen'), WINDOW.less(flat('finish', 'plaat/multiplex-18', 670, 600, 261)),
        ...WINDOW.in([flat('frame', 'kozijnhout/onderdorpel-spouwlat-67x114', 936, 600), up('glass', 'isolatieglas/hr-plus-plus-24', 963, 669, 331), up('frame', 'houten-deel/17x21', 942, 667)]),
        ...ties(300),
      ],
      behind: WINDOW.behind(700, [618, 382], [632, 368], [580, 420]), sizes: [WINDOW.size(760)],
      levels: [level('bottom', 'kozijnhout-1', 'ok. kozijn', 'u/s window', { datum: true }), OVER('plaat-1', 'vensterbank', 'window board')],
      buildUps: [FACADE(200)], shell: { cast: true }, choices: { negge: WINDOW.choice, wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie }, stretch: [LEAF(), CAVITY(860)],
      notes: [MASONRY, SHELLS, OPENING.cavity, OPENING.strips, WINDOW.note, TIES, OPENING.source],
    },
    {
      id: 'kozijn-ks-bovendorpel', least: 110, breaks: ['bottom', 'top'], subject: 'opening', own: true,
      text: ['Een Catnic-latei draagt het metselwerk; een rollaag, Murfor of natuursteen kan ook. De waterkering loopt vanaf het binnenblad over de spouwlat en onder de latei door naar buiten. Een gemetseld binnenblad ligt op een betonlatei.', 'A Catnic lintel carries the brickwork; a soldier course, Murfor or natural stone is possible too. The damp-proof course runs from the inner leaf over the batten and out below the lintel. An inner leaf of blockwork bears on a concrete lintel.'],
      frame: [560, 300, 1240, 1160],
      parts: [
        { ...flat('structure', 'latei/100x140', 700, 600), when: 'binnenblad < 2' }, { ...up('structure', 'betonlaag/wand-prefab-100', 700, 600, 140), when: 'binnenblad == 3' }, { ...up('structure', 'betonlaag/wand-gestort-100', 700, 600, 140), when: CAST }, leaf(700, 740, 500), plaster(700, 587.5, 652.5), wool(800, 650, 590), ...OPENING.above(),
        ...WINDOW.in([flat('frame', 'kozijnhout/bovendorpel-spouwlat-67x114', 936, 533), up('glass', 'isolatieglas/hr-plus-plus-24', 963, 200, 348, { values: { L: 348, rand: 1 } }), up('frame', 'houten-deel/17x21', 942, 533)]),
        WINDOW.less(flat('finish', 'plaat/gips-12-5', 700, 587.5, 236)), ...ties(950),
      ],
      behind: OPENING.seen(WINDOW.behind(700, [200, 387.5], [200, 333], [200, 410])), sizes: [WINDOW.size(440), ...OPENING.sizes],
      levels: [level('top', 'kozijnhout-1', 'bk. kozijn', 'top of window', { datum: true }), OVER('latei-1', 'latei', 'lintel')],
      buildUps: [FACADE(1050)], shell: { cast: true }, choices: { negge: WINDOW.choice, wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie }, stretch: [LEAF(), CAVITY(860)],
      notes: [MASONRY, SHELLS, OPENING.cavity, OPENING.water, OPENING.steel, OPENING.other, OPENING.move, WINDOW.note, TIES, OPENING.source],
    },
    {
      id: 'kozijn-ks-stijl', plane: 'horizontal', breaks: ['left', 'right'], subject: 'opening', own: true,
      text: ['Horizontale doorsnede over de stijl, met een vrij te kiezen negge. Een massieve spouwlat sluit de isolatie af en houdt het kozijn vast.', 'Horizontal section through the jamb, with an outer reveal of any depth. A solid batten closes the insulation and holds the frame.'],
      frame: [0, -50, 840, 460],
      parts: [
        flat('insulation', 'isolatielaag/glaswol-170', 320, 140, 580), ...WINDOW.jamb(257.5, 410, OPENING.beside('steen')),
        flat('structure', 'steenlaag/kalkzandsteen-100', 270, 310, 630), flat('finish', 'pleisterlaag/gips-10', 257.5, 410, 642.5),
        tie(450, 355, 270), tie(750, 355, 270),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [600, 500], [600, -80])],
      behind: WINDOW.jambBehind(257.5), sizes: [WINDOW.jambSize], shell: { cast: true }, choices: { negge: WINDOW.choice, wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie }, stretch: [LEAF(360, 'y'), { by: 'spouwisolatie', axis: 'y', at: 260 }],
      notes: [MASONRY, SHELLS, OPENING.cavity, OPENING.strips, WINDOW.note, TIES, OPENING.source],
    },
    {
      id: 'gevelhoek-ks', plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', own: true,
      text: ['Horizontale doorsnede over een buitenhoek; isolatie en luchtspouw lopen de hoek om.', 'Horizontal section through an outer corner; insulation and air gap run round it.'],
      frame: [-20, -20, 840, 840],
      parts: [
        up('cladding', 'steenlaag/baksteen-100', 0, 0, 900), flat('cladding', 'steenlaag/baksteen-100', 100, 0, 800), up('insulation', 'isolatielaag/glaswol-170', 140, 140, 760), flat('insulation', 'isolatielaag/glaswol-170', 310, 140, 590),
        up('structure', 'steenlaag/kalkzandsteen-100', 310, 310, 590), flat('structure', 'steenlaag/kalkzandsteen-100', 410, 310, 490), up('finish', 'pleisterlaag/gips-10', 410, 410, 490), flat('finish', 'pleisterlaag/gips-10', 420, 410, 480), tie(560, 355, 270), tie(355, 560, 180),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [700, 700], [700, -50])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'right', at: 900, extend: 1000 }, { edge: 'top', at: 900, extend: 1000 }],
        zones: [zone('inside', 410, 410, 900, 900, 0.13), zone('outside', -20, -20, 140, 900, 0.13), zone('outside', 140, -20, 900, 140, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 410, outer: 140, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'right', inner: 410, outer: 140, rsi: 0.13, rse: 0.13 }],
      },
      shell: { cast: true }, choices: { wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie }, stretch: ['x', 'y'].flatMap((axis) => [LEAF(360, axis), { by: 'spouwisolatie', axis, at: 200 }]),
      notes: [MASONRY, SHELLS, TIES],
    },
    {
      id: 'dakrand-ks', breaks: ['left', 'bottom'], subject: 'roof', own: true,
      text: ['Plat dak van kanaalplaat met een gemetselde opstand; de dakisolatie loopt tegen de opstand omhoog.', 'Flat roof of hollow-core slabs with a masonry upstand; the roof insulation turns up against it.'],
      frame: [60, 60, 1190, 1080],
      parts: [
        slab(0, 500, 800), ...cores(800, 500), leaf(700, 0, 500), leaf(700, 700, 300), plaster(700, 0, 500), wool(800, 0, 1000), brick(1010, 0, 1000),
        flat('insulation', 'isolatielaag/pir-160', 0, 700, 640), up('insulation', 'isolatielaag/pir-60', 640, 700, 300), flat('membrane', 'strook/bitumen-5', 0, 860, 640), up('membrane', 'strook/bitumen-5', 635, 865, 135),
        flat('timber', 'plaat/multiplex-18', 635, 1000, 475), flat('cladding', 'muurafdekking/aluminium-60', 620, 962, 505), ...ties(300), tape(700, 500),
      ],
      levels: [level('top', 'betonlaag-1', 'bk. ruwe vloer', 'top of bare floor', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')],
      buildUps: [FACADE(200), line('dak', ['Dak', 'Roof'], [200, 300], [200, 1000])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
        zones: [zone('inside', 0, 0, 700, 500, AIR), zone('outside', 970, 0, 1190, 1080, 0.13), zone('outside', 0, 860, 1190, 1080, 0.04)],
        flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: 500, outer: 865, rsi: 0.13, rse: 0.13 }, { buildUp: 'dak', edge: 'left', inner: 700, outer: 970, rsi: 0.1, rse: 0.04 }],
      },
      shell: { cast: true }, choices: { wanddikte: [100], spouwisolatie: CHOICES.spouwisolatie, dakisolatie: [160, 140, 160, 180, 200] }, stretch: [LEAF(), CAVITY(), { by: 'dakisolatie', axis: 'y', at: 770 }],
      notes: [MASONRY, SHELLS, TIES, ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.']],
    },
  ];
};
