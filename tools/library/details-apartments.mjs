// Details for apartment buildings with walls of sand-lime brick and concrete floors. Own principle
// details, drawn from left (inside) to right (outside). The other half of the set, in CLT and timber
// frame, stands in import-details.mjs.
export const APARTMENT_SYSTEMS = ['stapelbouw', 'houtbouw'];

export const apartments = (kit) => {
  const { flat, up, cores, tape, tie, line, zone, level, OVER, UNDER, PEIL, RAW, AIR, BEAM, SLAB, footing, cageSizes, beyond, reveal, ANCHORED, NOTES } = kit;

  const OWN = ['Eigen principedetail voor een appartementengebouw met wanden van kalkzandsteen en breedplaatvloeren. Maten zijn gangbare maten, geen berekening.', 'Own principle detail for an apartment building with walls of sand-lime brick and floors of precast planks. Its sizes are common ones, not the outcome of a calculation.'];
  const PLANKS = ['De vloer is een prefab breedplaat van 60 mm met een druklaag uit het werk. Hij draagt van woningscheidende wand naar woningscheidende wand. Tralieliggers en wapening zijn niet getekend.', 'The floor is a precast plank of 60 mm with a topping cast on site. It spans from party wall to party wall. Lattice girders and reinforcement are not drawn.'];
  const SOUND = ['Tussen twee woningen vraagt het Bbl ten minste 52 dB voor luchtgeluid en ten hoogste 54 dB voor contactgeluid. Een zware wand en vloer met een zwevende dekvloer zijn daarvoor gangbaar. Laat het toetsen: ook de gevel, het dak en de leidingen tellen mee.', 'Between two dwellings the Dutch building decree asks at least 52 dB for airborne and at most 54 dB for impact sound. A heavy wall and floor with a floating screed are common for this. Have it checked: facade, roof and pipes count as well.'];
  const FLOATS = ['De dekvloer ligt los van wanden en vloer, met een randstrook van 7 mm. Een plint of tegel die wand en vloer verbindt maakt een geluidlek.', 'The screed is kept clear of walls and floor by an edge strip of 7 mm. A skirting or tile that ties wall and floor together makes a sound bridge.'];
  const LOOSE = ['Het binnenblad van de gevel draagt niet. Boven het blad zit een voeg van ten minste 10 mm met steenwol, zodat de vloer mag doorbuigen. Veranker het blad aan de vloer en maak de voeg luchtdicht.', 'The inner leaf of the facade bears no load. Above it lies a joint of at least 10 mm with stone wool, so that the floor can deflect. Anchor the leaf to the floor and make the joint airtight.'];
  const TIES = ['De spouwankers zijn van roestvast staal rond 4 mm: ten minste 4 per m², met extra ankers langs openingen, randen en hoeken. Ze staan als voorbeeld in de tekening en tellen niet mee in de Rc-waarde. Bij een hoog gebouw volgt het aantal uit de windberekening.', 'The cavity ties are of stainless steel, 4 mm: at least 4 per m², with more along openings, edges and corners. They are an example and are left out of the Rc value. In a tall building their number follows from the wind calculation.'];
  const FALL = ['Het afschot van het dak is niet getekend.', 'The fall of the roof is not drawn.'];
  const STEP = ['De dorpel steekt 15 mm boven de vloer uit en 19 mm boven de vloer buiten; het Bbl staat bij de toegang ten hoogste 20 mm toe.', 'The sill rises 15 mm above the floor and 19 mm above the surface outside; the Dutch building decree allows 20 mm at most at an entrance.'];

  // The leaf of 100 in the facade bears no load; the walls between the dwellings do.
  const leaf = (x, y, L, d = 100) => up('structure', `steenlaag/kalkzandsteen-${d}`, x, y, L, d === 100 ? { bearing: false } : {});
  const brick = (x, y, L) => up('cladding', 'steenlaag/baksteen-100', x, y, L);
  const wool = (x, y, L) => up('insulation', 'isolatielaag/glaswol-170', x, y, L);
  const ties = (...ys) => ys.map((y) => tie(755, y, 0));
  const plaster = (x, y, L, side = -1) => up('finish', 'pleisterlaag/gips-10', side < 0 ? x - 10 : x, y, L);
  const skirting = (x, y, side = -1) => { const at = side < 0 ? x - 10 : x + 25; return flat('finish', 'plaat/designplint-15', at, y, 120, { rotation: 90, formulas: [{ at: 'position.0', expression: `${at} ${side < 0 ? '+' : '-'} 10 * (1 - stuclaag)` }] }); };
  /** A plank of 60 from x0 to x1 with its underside at 440: the floor is 260 thick and its top lies at 700. */
  const plank = (x0, x1) => flat('structure', 'betonlaag/breedplaat-60', x0, 440, x1 - x0);
  /** The topping over the planks; from `a` over a width of `b` it fills the space between them. */
  const topping = (L, a = 0, b = 0, more = {}) => ({ ...flat('structure', 'vloerdruklaag/d-200', 0, 500, L, more), values: { L, a, b, h: b ? 60 : 0 } });
  const floating = (x, L) => [flat('insulation', 'isolatielaag/steenwol-20', x, 700, L, { when: 'zwevend > 0' }), flat('finish', 'dekvloer/zandcement-70', x, 720, L)];
  const edging = (x) => up('insulation', 'isolatielaag/steenwol-7', x, 700, 90);
  /** The open joint above a leaf of the facade that bears no load. */
  const gap = (x, y, L = 100) => flat('insulation', 'isolatielaag/steenwol-10', x, y, L, { mark: ['vrije voeg 10 mm, met steenwol', 'free joint 10 mm, with stone wool'] });
  const weep = (y) => ({ ...up('core', 'stootvoeg/open-100', 1010, y, 50, { mark: ['open stootvoeg, om de 3 à 4 stenen', 'open head joint, every 3 to 4 bricks'] }), when: 'stootvoegen == 1' });

  const FACADE = (y) => line('gevel', ['Gevel', 'Facade'], [500, y], [1300, y]);
  const STOREY = (x = 200) => line('verdiepingsvloer', ['Verdiepingsvloer', 'Storey floor'], [x, 1020], [x, 300]);
  const PARTY = (y) => line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [500, y], [1100, y]);
  const TOP = [PEIL('dekvloer-1'), RAW('vloerdruklaag-1'), UNDER('betonlaag-1', 'ruwe vloer', 'bare floor')];
  const ROOF = [level('top', 'vloerdruklaag-1', 'bk. ruwe vloer', 'top of bare floor', { datum: true }), OVER('strook-1', 'dakbedekking', 'roofing')];

  const CAVITY = [170, 130, 150, 170, 200];
  const SCREED = [70, 50, 60, 70, 80, 90];
  const FLOATING = [20, 20, 30];
  const SLABS = [260, 240, 260, 280, 300];
  const PARTYWALL = [300, 250, 300];
  const by = (name, axis, at) => ({ by: name, axis, at });
  const [ON_SCREED, ON_FLOAT, ON_SLAB, ON_PARTY] = [by('dekvloer', 'y', 755), by('zwevend', 'y', 710), by('vloer', 'y', 600), by('woningwand', 'x', 800)];
  /** The joint between two planks on a party wall grows with that wall. */
  const between = { formulas: [{ at: 'values.b', expression: '260 + (woningwand - 300)' }] };
  /** Both sides of a party wall of 300, between x = 650 and x = 950. */
  const both = (y, L) => [plaster(650, y, L), plaster(950, y, L, 1)];

  return [
    {
      id: 'appartement-fundering-woningscheiding', number: 'D-104', breaks: ['left', 'right', 'bottom', 'top'], subject: 'foundation', bearing: true, names: ['Fundering met woningscheidende wand', 'Foundation with party wall'],
      text: ['Een massieve wand van kalkzandsteen staat op de funderingsbalk; de geïsoleerde vloeren van de twee woningen liggen er los naast, op nokken.', 'A solid wall of sand-lime brick stands on the foundation beam; the insulated floors of the two dwellings lie clear of it on either side, on nibs.'],
      frame: [180, -370, 1420, 1480],
      parts: [
        ...[[0, 640], [960, 640]].flatMap(([x, L]) => [flat('structure', 'betonlaag/kanaalplaat-200', x, 660, L), flat('insulation', 'isolatielaag/eps-150', x, 510, L)]), ...cores(640, 660), ...cores(960, 660, { mirror: true }),
        ...footing(550, 0, 1600, 1050, [[520, 640], [960, 960]], [flat('ground', 'kruipruimte/leeg', 1050, 0, 0, { values: { L: 550, d: 510 } })], { both: true }),
        ...[[0, 643], [957, 643]].flatMap(([x, L]) => [flat('insulation', 'isolatielaag/eps-20', x, 860, L, { when: 'zwevend > 0' }), flat('finish', 'dekvloer/zandcement-70', x, 880, L)]), up('insulation', 'isolatielaag/steenwol-7', 643, 860, 90), up('insulation', 'isolatielaag/steenwol-7', 950, 860, 90),
        leaf(650, 500, 1080, 300), ...both(950, 630), skirting(650, 950), skirting(950, 950, 1), ...[640, 950].map((x) => up('insulation', 'isolatielaag/steenwol-10', x, 660, 200, { mark: ['vrije ruimte 10 mm, met steenwol', 'clearance 10 mm, with stone wool'] })),
      ],
      sizes: cageSizes(550, 0, 500, 500, { both: true }), levels: [PEIL('dekvloer-1'), RAW('betonlaag-1'), SLAB, ...BEAM],
      buildUps: [PARTY(1280), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [200, 1180], [200, 510])],
      choices: { woningwand: PARTYWALL, dekvloer: SCREED, zwevend: [20, 0, 20, 30], vloerisolatie: [150, 100, 150, 200, 250] }, beam: { own: 600, widths: [600, 700, 800, 900], ribs: [600] },
      stretch: [by('balkpeil', 'y', 505), ON_PARTY, by('dekvloer', 'y', 915), by('zwevend', 'y', 870), by('vloerisolatie', 'y', 585)],
      notes: [OWN, ['De vloeren raken de wand niet: contact geeft geluid door. Vul de ruimte ertussen met steenwol en maak hem aan de bovenkant luchtdicht.', 'The floors do not touch the wall: contact passes on sound. Fill the space between with stone wool and make it airtight at the top.'], ['Kies op staal of op palen. De strook, de paal en hun maten zijn een voorbeeld.', 'Choose shallow or on piles. Strip, pile and their sizes are an example.'], SOUND, FLOATS, NOTES.NIBS, NOTES.FORMWORK, NOTES.REBAR],
    },
    {
      id: 'appartement-vloer-langsgevel', number: 'D-204', breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['Verdiepingsvloer met langsgevel', 'Storey floor with long facade'],
      text: ['De isolatie loopt voor de vloerrand door. Het binnenblad staat op de vloer en blijft vrij van de vloer erboven.', 'The insulation runs on in front of the floor edge. The inner leaf stands on the floor and stays clear of the floor above.'],
      frame: [60, 60, 1240, 1260],
      parts: [
        plank(0, 800), topping(800), ...floating(0, 693), edging(693), leaf(700, 0, 430), gap(700, 430), leaf(700, 700, 620), plaster(700, 0, 430), plaster(700, 790, 530), skirting(700, 790),
        wool(800, 0, 1320), brick(1010, 0, 1320), ...ties(250, 1020), tape(700, 435), tape(700, 700),
      ],
      levels: TOP, buildUps: [FACADE(1120), STOREY()],
      heat: {
        inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'bottom', at: 0, extend: 1000 }, { edge: 'top', at: 1320, extend: 1000 }],
        zones: [zone('inside', 0, 790, 700, 1320, AIR), zone('inside', 0, 0, 700, 440, AIR), zone('outside', 970, 0, 1170, 1320, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'top', inner: 790, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'bottom', inner: 440, outer: 700, rsi: 0.13, rse: 0.13 }],
      },
      choices: { wanddikte: [100, 100, 120, 150], spouwisolatie: CAVITY, dekvloer: SCREED, zwevend: FLOATING, vloer: SLABS }, stretch: [by('wanddikte', 'x', 750), by('spouwisolatie', 'x', 900), ON_SCREED, ON_FLOAT, ON_SLAB],
      notes: [OWN, PLANKS, LOOSE, SOUND, FLOATS, TIES],
    },
    {
      id: 'appartement-vloer-woningscheiding', number: 'D-205', breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', bearing: true, names: ['Verdiepingsvloer met woningscheidende wand', 'Storey floor with party wall'],
      text: ['De breedplaten van twee woningen liggen op een massieve wand; de druklaag loopt erover door en de dekvloeren zijn zwevend.', 'The planks of two dwellings bear on a solid wall; the topping runs on over it and the screeds are floating.'],
      frame: [180, 60, 1420, 1260],
      parts: [
        plank(0, 670), plank(930, 1600), topping(1600, 670, 260, between), ...floating(0, 643), ...floating(957, 643), edging(643), edging(950),
        leaf(650, 0, 440, 300), leaf(650, 700, 620, 300), ...both(0, 440), ...both(790, 530), skirting(650, 790), skirting(950, 790, 1),
      ],
      levels: TOP, buildUps: [PARTY(1120), STOREY()],
      choices: { woningwand: PARTYWALL, dekvloer: SCREED, zwevend: FLOATING, vloer: SLABS }, stretch: [ON_PARTY, ON_SCREED, ON_FLOAT, ON_SLAB],
      notes: [OWN, PLANKS, ['De breedplaat ligt hier 20 mm op de wand en wordt tijdens het storten onderstempeld. De oplegging volgt uit de berekening.', 'The plank bears 20 mm on the wall here and is propped while the topping is cast. The bearing follows from the calculation.'], SOUND, ['Een massieve wand van 300 mm weegt met een volumieke massa van 1750 kg/m³ ongeveer 525 kg/m². Bij 250 mm is een zwaardere steen nodig voor dezelfde massa.', 'At a density of 1750 kg/m³ a solid wall of 300 mm weighs about 525 kg/m². At 250 mm a heavier block is needed for the same mass.'], FLOATS],
    },
    {
      id: 'appartement-balkon', number: 'D-206', breaks: ['left', 'right', 'bottom', 'top'], subject: 'floor', names: ['Balkon met koudebrugonderbreking', 'Balcony with structural thermal break'],
      text: ['Een prefab balkonplaat hangt met een koudebrugonderbreking aan de vloer. De balkondeur staat op een drukvast blok; buiten liggen tegels op tegeldragers.', 'A precast balcony slab hangs on the floor by a structural thermal break. The balcony door stands on a pressure-resistant block; outside lie slabs on supports.'],
      frame: [300, 160, 1640, 1260],
      parts: [
        plank(0, 650), topping(800, 650, 150), flat('structure', 'koudebrugblok/120x200', 800, 450), flat('structure', 'balkonplaat/prefab-200', 920, 450, 1600),
        flat('rebar', 'wapeningsstaaf/b500-10', 260, 613, 540, { mark: ['trekstaven, volgens leverancier', 'tension bars, by the supplier'] }), flat('rebar', 'wapeningsstaaf/b500-10', 920, 613, 560, { mark: ['trekstaven, volgens leverancier', 'tension bars, by the supplier'] }),
        flat('insulation', 'isolatielaag/steenwol-20', 0, 700, 795), flat('finish', 'dekvloer/zandcement-70', 0, 720, 929), up('insulation', 'isolatielaag/steenwol-7', 929, 720, 70), up('seal', 'strook/luchtdicht-5', 795, 700, 20),
        flat('insulation', 'isolatielaag/xps-70', 800, 650, 250, { mark: ['drukvast blok, 70 mm', 'pressure-resistant block, 70 mm'] }), flat('seal', 'strook/luchtdicht-5', 950, 720, 10), up('membrane', 'strook/epdm-2', 1050, 650, 70), flat('membrane', 'strook/epdm-2', 1052, 649, 100),
        flat('frame', 'drempel/deur-114x85', 936, 720), up('frame', 'deurblad/hout-54', 936, 801, 600), flat('frame', 'kozijnhout/weldorpel-40x48', 990, 811),
        flat('finish', 'plaat/betontegel-50', 1070, 736, 300), flat('finish', 'plaat/betontegel-50', 1374, 736, 300),
        ...[[1070, 648, 0], [1372, 643.5, 1]].map(([x, low, nok]) => up('connector', 'tegeldrager-doorsnede/d200', x - (nok ? 100 : 0), low, 736 - low, { values: { L: 736 - low, nok } })),
        leaf(700, 0, 430), gap(700, 430), plaster(700, 0, 430), wool(800, 0, 450), brick(1010, 0, 440), flat('membrane', 'strook/afdichtband-10', 1070, 440, 40, { mark: ['vrije voeg 10 mm, met afdichtband', 'free joint 10 mm, with sealing tape'] }), ...ties(250), tape(700, 435),
      ],
      behind: [reveal('gips', 700, 936, 790, 610), reveal('metselwerk', 1050, 1110, 786, 614), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 1050, 805, 595, { mirror: true })],
      levels: [...TOP, UNDER('balkonplaat-1', 'balkonplaat', 'balcony slab'), level('top', 'plaat-1', 'balkontegels', 'balcony paving'), OVER('drempel-1', 'dorpel', 'sill')],
      buildUps: [FACADE(200), STOREY(400)], choices: { spouwisolatie: CAVITY }, stretch: [by('spouwisolatie', 'x', 925)],
      notes: [OWN, PLANKS, ['Een koudebrugonderbreking is een blok isolatie met roestvaste trekstaven, dwarskrachtstaven en een drukelement. Het type volgt uit het moment en de dwarskracht van het balkon. De breedplaat stopt 150 mm voor het blok, zodat de drukvoeg vol beton komt. Er is geen psi-waarde berekend: die hangt af van het gekozen element.', 'A structural thermal break is a block of insulation with stainless steel tension bars, shear bars and a compression element. The type follows from the moment and shear of the balcony. The plank ends 150 mm before the block, so that the compression joint is filled with concrete. No psi value was calculated: it depends on the element chosen.'], STEP, ['De plaat ligt op afschot van de gevel af, 15 mm per meter. Voer het water af met een goot of afvoer in de plaat; ook met een verstopte afvoer mag het niet over de dorpel naar binnen lopen.', 'The slab falls away from the facade, 15 mm per metre. Drain the water by a gutter or outlet in the slab; even with a blocked outlet it must not run in over the sill.'], ['Het metselwerk onder het balkon draagt de plaat niet: houd de voeg vrij. Naast de deur vangt de plaat het metselwerk erboven op, met een waterkering en open stootvoegen.', 'The brickwork below the balcony does not carry the slab: keep the joint free. Beside the door the slab carries the brickwork above, with a damp-proof course and open head joints.'], LOOSE, TIES],
    },
    {
      id: 'appartement-galerij', number: 'D-207', breaks: ['left', 'right', 'bottom', 'top'], subject: 'floor', names: ['Galerij bij de voordeur', 'Access gallery at the front door'],
      text: ['Een losse prefab galerijplaat ligt bij de gevel op stalen consoles en buiten op kolommen. De isolatie loopt achter de plaat door.', 'A separate precast gallery slab bears on steel brackets at the facade and on columns outside. The insulation runs on behind the slab.'],
      frame: [300, 160, 1640, 1260],
      parts: [
        plank(0, 800), topping(800), wool(800, 0, 670), brick(1010, 0, 708), flat('connector', 'galerijconsole/staal-114', 800, 455, 490, { mark: ['galerijconsole met koudebrugonderbreking', 'gallery bracket with thermal break'] }), flat('membrane', 'strook/elastomeer-12', 1150, 569, 120), flat('structure', 'balkonplaat/prefab-200', 1130, 581, 1400),
        flat('insulation', 'isolatielaag/steenwol-20', 0, 700, 800), flat('finish', 'dekvloer/zandcement-70', 0, 720, 929), up('insulation', 'isolatielaag/steenwol-7', 929, 720, 70),
        flat('timber', 'spouwlat/stelregel-50', 805, 670, 165), up('seal', 'strook/luchtdicht-5', 800, 673, 26), flat('seal', 'strook/luchtdicht-5', 950, 720, 10), flat('connector', 'hoekanker/drager-150x100x6', 950, 670, null, { rotation: 180 }), ANCHORED.hol(806, 605, 180), flat('connector', 'schroef/houtschroef-5x40', 880, 664, null, { rotation: 90, when: 'ankers * schroeven == 1' }),
        flat('membrane', 'strook/epdm-2', 1008, 708, 104), flat('membrane', 'strook/afdichtband-10', 1010, 710, 40, { mark: ['stelblokjes en afdichtband, 10 mm', 'setting blocks and sealing tape, 10 mm'] }),
        flat('frame', 'drempel/deur-114x85', 936, 720), up('frame', 'deurblad/hout-54', 936, 801, 600), flat('frame', 'kozijnhout/weldorpel-40x48', 990, 811), flat('cladding', 'zetwerk/voegplaat-130x5', 1062, 781, null, { mark: ['afdekplaat over de voeg, aan de galerij vast', 'cover plate over the joint, fixed to the gallery'] }),
        leaf(700, 0, 430), gap(700, 430), plaster(700, 0, 430), ...ties(250), tape(700, 435),
      ],
      behind: [reveal('gips', 700, 936, 790, 610), reveal('metselwerk', 1050, 1110, 786, 614), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 1050, 805, 595, { mirror: true })],
      levels: [...TOP, OVER('balkonplaat-1', 'galerij', 'gallery'), UNDER('balkonplaat-1', 'galerijplaat', 'gallery slab'), OVER('drempel-1', 'dorpel', 'sill')],
      buildUps: [FACADE(200), STOREY(400)], choices: { spouwisolatie: CAVITY }, stretch: [by('spouwisolatie', 'x', 910)],
      notes: [OWN, PLANKS, ['De consoles staan hart op hart op een afstand die uit de berekening volgt; tussen de consoles blijft de isolatie heel. Een kunststof plaat scheidt het staal van de vloer. Een elastomeer onder de plaat dempt het lopen op de galerij.', 'The spacing of the brackets follows from the calculation; between them the insulation stays whole. A plastic plate separates the steel from the floor. An elastomer strip below the slab dampens footsteps on the gallery.'], ['Tussen gevel en galerij zit een voeg van 20 mm: water kan weg en geluid gaat niet rechtstreeks de woning in. De plaat ligt op afschot van de gevel af, 15 mm per meter.', 'Between facade and gallery lies a joint of 20 mm: water can drain and sound does not pass straight into the dwelling. The slab falls away from the facade, 15 mm per metre.'], STEP, ['De dorpel ligt binnen op een stelregel met stalen hoekdragers aan de vloerrand en buiten op het metselwerk.', 'Inside the sill lies on a setting rail with steel brackets on the edge of the floor, outside on the brickwork.'], LOOSE, TIES],
    },
    {
      id: 'appartement-trapbordes', number: 'D-208', breaks: ['left', 'bottom'], subject: 'floor', names: ['Betontrap op het bordes', 'Concrete stair on the landing'],
      text: ['De neus van de prefab trap ligt op elastomeer in de sponning van het bordes; rondom blijft een voeg vrij.', 'The nib of the precast stair lies on elastomer in the rebate of the landing; a joint stays free all round.'],
      frame: [160, 60, 1580, 820],
      parts: [
        flat('structure', 'bordes/prefab-200', 0, 500, 700), flat('structure', 'trapkop/180x250', 590, 700), flat('membrane', 'strook/elastomeer-12', 595, 590, 100, { mark: ['elastomeer oplegband 12 mm', 'elastomer bearing strip 12 mm'] }),
        up('insulation', 'isolatielaag/steenwol-10', 580, 590, 95), up('seal', 'strook/afdichtband-10', 580, 685, 15, { mark: ['elastische kit op rugvulling, 10 mm', 'elastic sealant on a backer, 10 mm'] }),
      ],
      sizes: [{ along: 'x', at: 760, stops: [720, 970, 1220, 1470], group: 'structure' }, { along: 'y', at: 1530, stops: [160, 340, 520, 700], group: 'structure' }],
      levels: [level('top', 'bordes-1', 'vloerpeil', 'floor level', { datum: true }), UNDER('bordes-1', 'bordes', 'landing')], buildUps: [],
      notes: [OWN, ['Trap en bordes raken elkaar en de wanden niet. Zo gaat het lopen op de trap niet als contactgeluid de woningen in. Leg ook het bordes op elastomeer in de wanden van het trappenhuis.', 'Stair and landing touch neither each other nor the walls. This keeps footsteps on the stair from reaching the dwellings as impact sound. Set the landing on elastomer in the walls of the stairwell as well.'], ['De optrede is hier 180 mm en de aantrede 250 mm; vul de verdiepingshoogte in en reken het aantal treden na. Wapening, hijsvoorzieningen en de borging tegen verschuiven zijn niet getekend.', 'The rise is 180 mm and the going 250 mm here; take the storey height and work out the number of steps. Reinforcement, lifting anchors and the lock against shifting are not drawn.'], ['Een trap van beton brandt niet. Houd de voegen dicht met onbrandbaar materiaal als het bordes deel is van een brandscheiding.', 'A concrete stair does not burn. Close the joints with non-combustible material where the landing is part of a fire separation.']],
    },
    {
      id: 'appartement-geveldrager', number: 'D-209', breaks: ['left', 'bottom', 'top'], subject: 'floor', names: ['Geveldrager met horizontale dilatatie', 'Brick support with horizontal movement joint'],
      text: ['Een stalen hoeklijn op consoles draagt het metselwerk vanaf deze verdieping. Eronder blijft een voeg vrij en erboven voert een waterkering het spouwwater af.', 'A steel angle on brackets carries the brickwork from this storey up. Below it a joint stays free, and above it a damp-proof course drains the cavity.'],
      frame: [60, 60, 1240, 1260],
      parts: [
        plank(0, 800), topping(800), ...floating(0, 693), edging(693), leaf(700, 0, 430), gap(700, 430), leaf(700, 700, 620), plaster(700, 0, 430), plaster(700, 790, 530), skirting(700, 790), wool(800, 0, 1320),
        brick(1010, 0, 510), brick(1010, 528, 792), flat('connector', 'geveldragerconsole/rvs-m12', 800, 520, 200), flat('structure', 'hoeklijn/drager-95x80x8', 1000, 520),
        { ...flat('membrane', 'waterkering/spouw-2', 800, 705, null, { free: { y: { stay: 'dekvloer' } } }), values: { L: 208, h: 150, s: 85, v: 92, b: 100, n: 10 } }, weep(530),
        flat('membrane', 'strook/afdichtband-10', 1070, 510, 30, { mark: ['vrije voeg 10 mm, met afdichtband', 'free joint 10 mm, with sealing tape'] }), ...ties(250, 1020), tape(700, 435), tape(700, 700),
      ],
      levels: [...TOP, level('bottom', 'hoeklijn-1', 'ok. geveldrager', 'u/s brick support')], buildUps: [FACADE(1120), STOREY()],
      choices: { wanddikte: [100, 100, 120, 150], spouwisolatie: CAVITY, dekvloer: SCREED, zwevend: FLOATING }, stretch: [by('wanddikte', 'x', 750), by('spouwisolatie', 'x', 900), ON_SCREED, ON_FLOAT],
      notes: [OWN, PLANKS, ['Metselwerk zet uit en krimpt, en het draagt zijn eigen gewicht. Bij een gebouw van meer dan ongeveer drie of vier lagen komt er daarom een geveldrager, en daarna om de één of twee verdiepingen. Hoogte en afstand volgen uit de berekening.', 'Brickwork expands and shrinks, and it carries its own weight. A building of more than about three or four storeys therefore gets a brick support, and then one every one or two storeys. Height and spacing follow from the calculation.'], ['De voeg onder de geveldrager is ten minste 10 mm, met daarbij de doorbuiging van de vloer. Er mag geen mortel in blijven zitten.', 'The joint below the support is at least 10 mm, plus the deflection of the floor. No mortar may be left in it.'], ['De waterkering loopt van het binnenblad over de hoeklijn naar buiten. In de onderste laag zit een open stootvoeg op elke drie à vier stenen.', 'The damp-proof course runs from the inner leaf over the angle to the outside. The lowest course has an open head joint at every three or four bricks.'], ['Consoles gaan door de isolatie heen. Hun warmteverlies zit niet in de Rc-waarde.', 'Brackets go through the insulation. Their heat loss is not in the Rc value.'], LOOSE, TIES],
    },
    {
      id: 'appartement-wand-gevel', number: 'D-305', plane: 'horizontal', breaks: ['left', 'right', 'top'], subject: 'separation', names: ['Woningscheidende wand tegen de gevel', 'Party wall against the facade'],
      text: ['Horizontale doorsnede. De woningscheidende wand loopt door tot aan de isolatie; het binnenblad van de gevel stopt aan beide kanten.', 'Horizontal section. The party wall runs on up to the insulation; the inner leaf of the facade stops on either side of it.'],
      frame: [80, -60, 1320, 900],
      parts: [
        flat('cladding', 'steenlaag/baksteen-100', 0, 0, 1400), flat('insulation', 'isolatielaag/glaswol-170', 0, 140, 1400), up('structure', 'steenlaag/kalkzandsteen-300', 550, 310, 690),
        ...[[0, 540], [860, 540]].map(([x, L]) => flat('structure', 'steenlaag/kalkzandsteen-100', x, 310, L, { bearing: false })), ...[540, 850].map((x) => up('insulation', 'isolatielaag/steenwol-10', x, 310, 100, { mark: ['vrije voeg 10 mm, met steenwol', 'free joint 10 mm, with stone wool'] })),
        flat('finish', 'pleisterlaag/gips-10', 0, 410, 540), flat('finish', 'pleisterlaag/gips-10', 860, 410, 540), up('finish', 'pleisterlaag/gips-10', 540, 410, 590), up('finish', 'pleisterlaag/gips-10', 850, 410, 590), tie(300, 355, 270), tie(1100, 355, 270),
      ],
      buildUps: [line('gevel', ['Gevel', 'Facade'], [200, 700], [200, -50]), line('woningscheidende-wand', ['Woningscheidende wand', 'Wall between dwellings'], [450, 700], [950, 700])],
      heat: {
        inside: 20, outside: 0, nta: { middle: true }, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1000 }, { edge: 'right', at: 1400, extend: 1000 }, { edge: 'top', at: 1000, extend: 1000 }],
        zones: [zone('inside', 0, 420, 540, 1000, 0.13), zone('inside', 860, 420, 1400, 1000, 0.13), zone('outside', 0, -20, 1400, 140, 0.13)],
        flanks: [{ buildUp: 'gevel', edge: 'left', inner: 550, outer: 700, rsi: 0.13, rse: 0.13 }, { buildUp: 'gevel', edge: 'right', inner: 850, outer: 700, rsi: 0.13, rse: 0.13 }],
      },
      choices: { woningwand: PARTYWALL, wanddikte: [100, 100, 120, 150], spouwisolatie: CAVITY }, stretch: [by('woningwand', 'x', 700), by('wanddikte', 'y', 360), by('spouwisolatie', 'y', 220)],
      notes: [OWN, ['Het binnenblad loopt niet voor de wand langs door: dan zou het geluid via de gevel van woning naar woning gaan. De voeg van 10 mm houdt het ook los van zetting van de dragende wand. Verbind blad en wand met strips die beweging toelaten en maak de voeg luchtdicht.', 'The inner leaf does not run on past the wall: sound would then pass from dwelling to dwelling by way of the facade. The joint of 10 mm also keeps it clear of settlement of the bearing wall. Tie leaf and wall with strips that allow movement and make the joint airtight.'], SOUND, ['Zet een verticale dilatatie in het metselwerk op de plaats die uit de lengte van de gevel volgt; die is hier niet getekend.', 'Place a vertical movement joint in the brickwork where the length of the facade asks for it; it is not drawn here.'], TIES],
    },
    {
      id: 'appartement-woningentree', number: 'D-404', breaks: ['left', 'right', 'bottom', 'top'], subject: 'separation', bearing: true, names: ['Woningtoegangsdeur aan de hal', 'Entrance door to a dwelling from the hall'],
      text: ['Doorsnede over de deur tussen woning (links) en gemeenschappelijke hal (rechts). De zwevende dekvloeren zijn onder de deur gescheiden.', 'Section through the door between dwelling (left) and common hall (right). The floating screeds are separated below the door.'],
      frame: [180, 60, 1420, 1260],
      parts: [
        plank(0, 670), plank(930, 1600), topping(1600, 670, 260), ...floating(0, 862), ...floating(872, 728), up('insulation', 'isolatielaag/steenwol-10', 862, 700, 80, { mark: ['scheidingsvoeg 10 mm', 'separating joint 10 mm'] }), up('seal', 'strook/afdichtband-10', 862, 780, 10, { mark: ['elastische kit, 10 mm', 'elastic sealant, 10 mm'] }),
        leaf(650, 0, 440, 300), ...both(0, 440), flat('finish', 'drempel/binnen-90x15', 768, 790), flat('seal', 'strook/luchtdicht-5', 802, 805, 22, { mark: ['valdorpel', 'drop-down seal'] }), up('frame', 'deurblad/hout-54', 786, 810, 510),
      ],
      behind: [reveal('gips', 650, 950, 790, 530), beyond('frame', 'kozijnhout/stijl-67x114', 'left', 'y', 900, 790, 530, { mirror: true })],
      levels: [...TOP, OVER('drempel-1', 'dorpel', 'sill')], buildUps: [STOREY(300)],
      choices: { dekvloer: SCREED, zwevend: FLOATING, vloer: SLABS }, stretch: [ON_SCREED, ON_FLOAT, ON_SLAB],
      notes: [OWN, PLANKS, ['Deur en kozijn zitten in een brandscheiding: ze zijn als geheel getest, zelfsluitend en rookwerend. De weerstand tegen branddoorslag en brandoverslag volgt uit het Bbl.', 'Door and frame are part of a fire separation: they are tested as one set, self-closing and smoke-tight. The fire resistance follows from the Dutch building decree.'], ['De dorpel is 15 mm hoog, zodat een rolstoel erover kan. Hij ligt alleen op de dekvloer van de woning; de voeg ernaast houdt de twee vloeren los.', 'The sill is 15 mm high, so that a wheelchair can cross it. It lies on the screed of the dwelling only; the joint beside it keeps the two floors apart.'], ['Ook de vloer van de hal is zwevend: lopen in de hal mag in de woningen niet te horen zijn. Een valdorpel sluit de spleet onder de deur.', 'The floor of the hall floats as well: footsteps in the hall should not be heard in the dwellings. A drop-down seal closes the gap below the door.'], SOUND],
    },
    {
      id: 'appartement-dakrand', number: 'D-503', breaks: ['left', 'bottom'], subject: 'roof', names: ['Dakrand', 'Roof edge'],
      text: ['Plat dak op een breedplaatvloer met een gemetselde opstand; de dakisolatie loopt tegen de opstand omhoog.', 'Flat roof on a plank floor with a masonry upstand; the roof insulation turns up against it.'],
      frame: [60, 60, 1190, 1140],
      parts: [
        plank(0, 800), topping(800), leaf(700, 0, 430), gap(700, 430), leaf(700, 700, 360), plaster(700, 0, 430), wool(800, 0, 1060), brick(1010, 0, 1060), flat('foil', 'folie/dampremmend', 0, 699.9, 640),
        flat('insulation', 'isolatielaag/pir-160', 0, 700, 640), up('insulation', 'isolatielaag/pir-60', 640, 700, 360), flat('membrane', 'strook/bitumen-5', 0, 860, 640), up('membrane', 'strook/bitumen-5', 635, 865, 195),
        flat('timber', 'plaat/multiplex-18', 635, 1060, 475), flat('cladding', 'muurafdekking/aluminium-60', 620, 1022, 505), ...ties(250, 1000), tape(700, 435),
      ],
      levels: [...ROOF, OVER('muurafdekking-1', 'dakrand', 'roof edge')], buildUps: [FACADE(200), line('dak', ['Dak', 'Roof'], [200, 300], [200, 1000])],
      heat: {
        inside: 20, outside: 0, nta: {}, leaveOut: ['cladding', 'connector'],
        cuts: [{ edge: 'left', at: 0, extend: 1500 }, { edge: 'bottom', at: 0, extend: 1000 }],
        zones: [zone('inside', 0, 0, 700, 440, AIR), zone('outside', 970, 0, 1190, 1140, 0.13), zone('outside', 0, 860, 1190, 1140, 0.04)],
        flanks: [{ buildUp: 'gevel', edge: 'bottom', inner: 440, outer: 865, rsi: 0.13, rse: 0.13 }, { buildUp: 'dak', edge: 'left', inner: 700, outer: 970, rsi: 0.1, rse: 0.04 }],
      },
      choices: { wanddikte: [100, 100, 120, 150], spouwisolatie: CAVITY, dakisolatie: [160, 140, 160, 180, 200] }, stretch: [by('wanddikte', 'x', 750), by('spouwisolatie', 'x', 900), by('dakisolatie', 'y', 770)],
      notes: [OWN, PLANKS, LOOSE, ['De opstand steekt ten minste 120 mm boven de dakbedekking uit. Zet noodafvoeren in de dakrand, zodat het dak bij een verstopte afvoer niet volloopt.', 'The upstand rises at least 120 mm above the roofing. Place emergency outlets in the roof edge, so that the roof does not fill up when a drain is blocked.'], ['Reken de bevestiging van dakbedekking en isolatie na op wind; bij een hoog gebouw is die langs de rand groot.', 'Check the fixing of roofing and insulation for wind; on a tall building it is large along the edge.'], TIES, FALL],
    },
    {
      id: 'appartement-dak-woningscheiding', number: 'D-504', breaks: ['left', 'right', 'bottom'], subject: 'separation', bearing: true, names: ['Plat dak met woningscheidende wand', 'Flat roof with party wall'],
      text: ['De woningscheidende wand eindigt onder het betonnen dak; isolatie en dakbedekking lopen eroverheen door.', 'The party wall ends below the concrete roof; insulation and roofing run on over it.'],
      frame: [180, 60, 1420, 940],
      parts: [
        plank(0, 670), plank(930, 1600), topping(1600, 670, 260, between), leaf(650, 0, 440, 300), ...both(0, 440), flat('foil', 'folie/dampremmend', 0, 699.9, 1600), flat('insulation', 'isolatielaag/pir-160', 0, 700, 1600), flat('membrane', 'strook/bitumen-5', 0, 860, 1600),
      ],
      levels: ROOF, buildUps: [PARTY(200), line('dak', ['Dak', 'Roof'], [250, 300], [250, 1000])],
      choices: { woningwand: PARTYWALL, vloer: SLABS, dakisolatie: [160, 140, 160, 180, 200] }, stretch: [ON_PARTY, ON_SLAB, by('dakisolatie', 'y', 770)],
      notes: [OWN, PLANKS, SOUND, ['Boven de wand is geen spouw of holte: het geluid kan niet door het dak omlopen. Vul ook de voeg tussen de breedplaten vol met beton.', 'There is no cavity above the wall: sound cannot pass round it through the roof. Fill the joint between the planks with concrete as well.'], FALL],
    },
  ].map((d) => ({ ...d, own: true, place: d.id, systems: [{ system: 'stapelbouw' }] }));
};
