// Details for serial housing: sand-lime brick walls, hollow-core floors and a brick
// facade. Own principle details, drawn from left (inside) to right (outside). They
// share their helpers with the other details, which hand them over as a kit.
export const rowHouses = ({ flat, up, tape, tapeFlat, line, zone, level, OVER, UNDER, PEIL, RAW, GRADE, AIR, SINK, pile, cage, cageSizes, beyond, NOTES }) => {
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
  const strip = (cx) => ({ ...flat('pile', 'betonlaag/strook-200', cx - 450, -200, 900), when: 'fundering == 0' });
  const FLOOR = [PEIL('dekvloer-1'), RAW('betonlaag-1'), UNDER('betonlaag-1', 'kanaalplaat', 'hollow-core slab')];
  const FACADE = (y) => line('gevel', ['Gevel', 'Facade'], [500, y], [1300, y]);
  const CHOICES = { spouwisolatie: [170, 130, 150, 170, 200], dekvloer: [70, 50, 60, 70, 80, 90] };
  const CAVITY = (at = 900) => ({ by: 'spouwisolatie', axis: 'x', at });

  /** Foundation of a facade; the inner leaf is 100 thick, or 120 where the floor bears on it. */
  const foundation = ({ id, number, d, names, text, bearing }) => ({
    id, number, breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', names, text, own: true, deep: true,
    frame: [60, -260, 1290, 1420],
    parts: [
      flat('ground', 'aanvulling/zand', 0, -290, 0, { values: { L: 1360, d: 290 } }), flat('ground', 'aanvulling/zand', 0, 0, 0, { values: { L: 620, d: 350 } }),
      flat('ground', 'aanvulling/zand', 1120, 0, 0, { values: { L: 240, d: 500 } }), flat('ground', 'aanvulling/zand', 1110, 500, 0, { values: { L: 250, d: 180 } }),
      pile(870, 0, -130), strip(870),
      flat('insulation', 'isolatielaag/eps-150', 0, 350, 620), flat('structure', 'funderingsbalk/500x500', 620, 0),
      slab(0, 500, 800), ...(bearing ? [] : cores(500, 60, 230, 400, 570)), screed(0, 700, 800 - d - 7), up('insulation', 'isolatielaag/steenwol-7', 800 - d - 7, 700, 70),
      leaf(800 - d, 700, 100, d, 'kimblok'), leaf(800 - d, 800, 720, d), up('insulation', 'isolatielaag/xps-210', 800, 500, 250), wool(800, 750, 770),
      up('structure', 'steenlaag/baksteen-100', 1010, 500, 248), flat('membrane', 'strook/epdm-2', 1010, 748, 100), brick(1010, 750, 770), ...ties(1000, 1300),
      tape(800 - d, 700), ...cage(620, 0, 500, 500),
    ],
    sizes: cageSizes(620, 0, 500, 500),
    levels: [...FLOOR, UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), GRADE('aanvulling-4')],
    buildUps: [FACADE(1200), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1000], [200, 350])],
    heat: {
      inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
      cuts: [{ edge: 'left', at: 0, extend: 3309 }, { edge: 'right', at: 1360, extend: 20000 }, { edge: 'bottom', at: -290, extend: 20000 }, { edge: 'top', at: 1520, extend: 1000 }],
      zones: [zone('inside', 0, 770, 800 - d, 1520, AIR), zone('outside', 970, 748, 1010, 1520, 0.13), zone('outside', 1010, 748, 1110, 1520, 0.13), zone('outside', 1110, 680, 1360, 1520, 0.04)],
      flanks: [
        { buildUp: 'gevel', edge: 'top', inner: 770, rsi: 0.13, rse: 0.13 },
        { buildUp: 'begane-grondvloer', edge: 'left', inner: 800 - d, rsi: 0.17, rse: 0.04, ground: { wall: 310 + d, conductivity: 2 } },
      ],
    },
    choices: { ...CHOICES, vloerisolatie: [150, 100, 150, 200, 250] },
    stretch: [CAVITY(), { by: 'dekvloer', axis: 'y', at: 735 }], grow: { by: 'vloerisolatie', edge: 350 },
    notes: [MASONRY, STRIP, TIES, NOTES.GROUND, NOTES.REBAR],
  });

  const W = 1600;
  /** Two leaves of 120 with a cavity of 60 between them. */
  const twin = (y, L, block) => [650, 830].map((x) => leaf(x, y, L, 120, block));
  const TWIN = [{ by: 'wand', axis: 'x', at: 700 }, { by: 'spouw', axis: 'x', at: 800 }, { by: 'wand', axis: 'x', at: 900 }];
  const TWIN_CHOICES = { wand: [120, 120, 150], spouw: [60, 60, 80], dekvloer: CHOICES.dekvloer };
  const PARTY = (y) => line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, y], [1100, y]);

  return [
    foundation({ id: 'fundering-ks-langsgevel', number: 'D-111', d: 100, bearing: false, names: ['Fundering met langsgevel in kalkzandsteen', 'Foundation with sand-lime brick long facade'], text: ['Spouwmuur op een funderingsbalk, langs een geïsoleerde kanaalplaatvloer die evenwijdig aan de gevel ligt.', 'Cavity wall on a foundation beam, beside an insulated hollow-core floor that spans parallel to the facade.'] }),
    foundation({ id: 'fundering-ks-kopgevel', number: 'D-112', d: 120, bearing: true, names: ['Fundering met kopgevel in kalkzandsteen', 'Foundation with sand-lime brick gable wall'], text: ['Dragende spouwmuur aan het einde van het blok; de kanaalplaatvloer ligt op de funderingsbalk.', 'Load-bearing cavity wall at the end of the terrace; the hollow-core floor bears on the foundation beam.'] }),
    {
      id: 'fundering-ks-woningscheiding', number: 'D-113', breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', own: true, deep: true,
      names: ['Fundering onder ankerloze spouwmuur', 'Foundation below party wall without ties'], text: ['Woningscheidende wand van twee bladen kalkzandsteen op één funderingsbalk; de vloeren liggen los van elkaar.', 'Party wall of two sand-lime brick leaves on one foundation beam; the floors are kept apart.'],
      frame: [180, -260, 1420, 1300],
      parts: [
        flat('ground', 'aanvulling/zand', 0, -290, 0, { values: { L: W, d: 290 } }), flat('ground', 'aanvulling/zand', 0, 0, 0, { values: { L: 550, d: 350 } }), flat('ground', 'aanvulling/zand', 1050, 0, 0, { values: { L: 550, d: 350 } }),
        pile(800, 0, -130), strip(800),
        flat('insulation', 'isolatielaag/eps-150', 0, 350, 550), flat('insulation', 'isolatielaag/eps-150', 1050, 350, 550), flat('structure', 'funderingsbalk/500x500', 550, 0),
        slab(0, 500, 770), slab(830, 500, 770), screed(0, 700, 643), screed(957, 700, 643), up('insulation', 'isolatielaag/steenwol-7', 643, 700, 70), up('insulation', 'isolatielaag/steenwol-7', 950, 700, 70),
        ...twin(700, 100, 'kimblok'), ...twin(800, 600), tape(650, 700), tape(950, 700), ...cage(550, 0, 500, 500),
      ],
      sizes: cageSizes(550, 0, 500, 500),
      levels: [...FLOOR, UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
      buildUps: [PARTY(1100), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1000], [200, 350])],
      choices: { ...TWIN_CHOICES, vloerisolatie: [150, 100, 150, 200, 250] }, stretch: [...TWIN, { by: 'dekvloer', axis: 'y', at: 735 }], grow: { by: 'vloerisolatie', edge: 350 },
      notes: [MASONRY, STRIP, SOUND, NOTES.REBAR],
    },
    {
      id: 'verdiepingsvloer-ks-langsgevel', number: 'D-211', breaks: ['left', 'bottom', 'top'], subject: 'floor', own: true,
      names: ['Verdiepingsvloer met langsgevel in kalkzandsteen', 'Storey floor with sand-lime brick long facade'], text: ['Kanaalplaatvloer langs de gevel; de isolatie loopt voor de vloerrand door.', 'Hollow-core floor along the facade; the insulation runs on in front of the floor edge.'],
      frame: [60, 60, 1170, 1240],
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
