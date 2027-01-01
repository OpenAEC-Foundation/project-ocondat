// Details for renovation: openings in walls, an opening in a floor and an extension against a house.
// What stands there already carries `state: 'existing'`; the boxes in `demolished` are taken away.
// Every place is drawn for each kind of existing floor, as `systems` in housing-places.mjs.
export const FLOORS = ['balklaag', 'breedplaat', 'kanaalplaat', 'gestort'];
const PLACES = [
  ['doorbraak-ligger-onder', 'Doorbraak, ligger onder de vloer', 'Opening, beam below the floor'],
  ['doorbraak-ligger-in-vloer', 'Doorbraak, ligger in de vloer', 'Opening, beam within the floor'],
  ['doorbraak-oplegging-wand', 'Doorbraak, oplegging op de wand', 'Opening, bearing on the wall'],
  ['doorbraak-oplegging-kolom', 'Doorbraak, oplegging op een stalen kolom', 'Opening, bearing on a steel column'],
  ['doorbraak-kolomvoet', 'Doorbraak, voet van de stalen kolom', 'Opening, foot of the steel column'],
  ['doorbraak-woningscheiding', 'Doorbraak in de woningscheidende wand', 'Opening in the party wall'],
  ['doorbraak-achtergevel', 'Doorbraak in de achtergevel met aanbouw', 'Opening in the rear facade with extension'],
  ['sparing-vloer', 'Nieuwe sparing in de vloer', 'New opening in the floor'],
  ['aanbouw-fundering-bestaand', 'Fundering van de aanbouw tegen de bestaande', 'Foundation of the extension against the existing one'],
  ['aanbouw-dak-bestaand', 'Dak van de aanbouw tegen de bestaande gevel', 'Roof of the extension against the existing facade'],
];

/** The foundation of an extension on the old beam, with its floor kept apart: one detail for every existing floor. */
export const APART = { place: 'verbouw-aanbouw-fundering-los', number: 'V-11', names: ['Fundering van de aanbouw, vloer los van de woning', 'Foundation of the extension, floor kept apart from the house'], systems: FLOORS.map((system) => ({ system })) };

export function renovation({ flat, up, cores, beyond, line, level, OVER, UNDER, PEIL }) {
  const old = (...rows) => rows.flat().map((r) => ({ ...r, state: 'existing' }));
  const OWN = ['Eigen principedetail voor verbouw. Maten zijn gangbare maten, geen berekening. Meet de bestaande constructie in voordat je dit detail gebruikt.', 'Own principle detail for renovation. Its sizes are common ones, not the outcome of a calculation. Survey the existing structure before using this detail.'];
  const SIZES = ['Staalprofielen, platen, ankers en wapening zijn een voorbeeld. Ze volgen uit een berekening, ook voor de bestaande wand en fundering die de last krijgen.', 'Steel sections, plates, anchors and reinforcement are an example. They follow from a calculation, also for the existing wall and foundation that take the load.'];
  const PROPS = ['Stempel de vloer aan beide kanten en vang de wand erboven op voordat je sloopt. Sabel de ligger onder met krimpvrije mortel en haal de stempels pas weg als die hard is.', 'Prop the floor on both sides and carry the wall above before demolition. Pack the beam with non-shrink mortar and remove the props only when it has set.'];
  const FIRE = ['Gipsplaten rond het staal staan er als voorbeeld van brandwerende bekleding; het aantal platen volgt uit de eis.', 'The gypsum boards round the steel are an example of fire protection; their number follows from the requirement.'];
  const ABOUT = {
    balklaag: ['De bestaande vloer is een houten balklaag van 71 x 196 mm, hart op hart 600 mm, met vloerdelen. De balken liggen achter de doorsnede waar ze in de lengte te zien zijn.', 'The existing floor has timber joists of 71 x 196 mm at 600 mm centres, with floorboards. Joists seen lengthwise lie behind the section.'],
    breedplaat: ['De bestaande vloer is een breedplaatvloer van 200 mm: een prefab schil van 50 mm met 150 mm beton uit het werk. De wapening ligt vooral in de schil; zoek de overspanningsrichting op.', 'The existing floor is a plank floor of 200 mm: a precast plank of 50 mm with 150 mm of cast concrete. Most reinforcement lies in the plank; look up the direction of span.'],
    kanaalplaat: ['De bestaande vloer is een kanaalplaatvloer van 200 mm zonder druklaag. Zaag niet door de voorspanstrengen zonder akkoord van de constructeur; de kanalen lopen in de richting van de overspanning.', 'The existing floor is a hollow-core floor of 200 mm without a topping. Do not cut prestressing strands without the approval of the structural engineer; the cores run in the direction of span.'],
    gestort: ['De bestaande vloer is een betonvloer van 200 mm die in het werk is gestort. Zo\u2019n vloer draagt vaak door over de wand; controleer de bovenwapening voordat het steunpunt verandert.', 'The existing floor is a cast concrete slab of 200 mm. Such a slab is often continuous over the wall; check the top reinforcement before the support changes.'],
  };

  /** The existing floor in the direction of its span, from x0 to x1 with its underside at y. `ends` says where it stops, so that the cores show there. */
  const across = (kind, x0, x1, y, { left = false, right = false, finish = [x0, x1] } = {}) => {
    const L = x1 - x0;
    const screed = flat('finish', 'dekvloer/zandcement-50', finish[0], y + 200, finish[1] - finish[0]);
    if (kind === 'balklaag') return old(flat('board', 'plaat/vloerdelen-22', finish[0], y + 196, finish[1] - finish[0]));
    if (kind === 'breedplaat') return old(flat('structure', 'betonlaag/breedplaat-50', x0, y, L), flat('structure', 'betonlaag/druklaag-150', x0, y + 50, L), screed);
    if (kind === 'gestort') return old(flat('structure', 'betonlaag/vloer-200', x0, y, L), screed);
    const end = (x, more) => ({ ...cores(x, y, more)[1], when: undefined });
    return old(flat('structure', 'betonlaag/kanaalplaat-200', x0, y, L), ...(right ? [end(x1)] : []), ...(left ? [end(x0, { mirror: true })] : []), screed);
  };
  /** The joists that lie behind such a section. */
  const joists = (kind, x0, x1, y) => (kind === 'balklaag' ? [{ ...beyond('timber', 'houten-deel/71x196', 'left', 'x', x0, y, x1 - x0), state: 'existing' }] : []);
  /** The same floor cut across its span: joists, or the cores of the slabs. */
  const along = (kind, x0, x1, y, first = 100) => {
    if (kind === 'balklaag') return old([0, 1, 2].map((n) => first + n * 600).filter((x) => x + 71 <= x1).map((x) => flat('timber', 'houten-deel/71x196', x, y)), flat('board', 'plaat/vloerdelen-22', x0, y + 196, x1 - x0));
    if (kind !== 'kanaalplaat') return across(kind, x0, x1, y);
    return old(flat('structure', 'betonlaag/kanaalplaat-200', x0, y, x1 - x0), [{}, { mirror: true }].map((side) => ({ ...cores(x0 + 680, y, side)[0], when: undefined })), flat('finish', 'dekvloer/zandcement-50', x0, y + 200, x1 - x0));
  };
  const wood = (kind) => kind === 'balklaag';
  /** Top of the finished floor: what a wall on it starts from. */
  const bare = (kind, y) => y + (wood(kind) ? 0 : 200);
  const levelsOf = (kind, more = [], raw = true) => [PEIL(wood(kind) ? 'plaat-1' : 'dekvloer-1'), ...(raw && !wood(kind) ? [OVER({ breedplaat: 'betonlaag-2' }[kind] ?? 'betonlaag-1', 'ruwe vloer', 'bare floor')] : []), ...more];
  /** A brick wall, and the same in its own plane. */
  const wall = (x, y, L, d = 100) => up('structure', `steenlaag/baksteen-${d}`, x, y, L);
  const face = (x, y, L, d) => flat('structure', 'wandvlak/metselwerk', x, y, 0, { values: { L, d } });
  const cast = (x, y, L, d, more) => flat('structure', 'aangieting/beton', x, y, 0, { values: { L, d }, ...more });
  const plaster = (x0, x1, y) => old(flat('finish', 'pleisterlaag/gips-10', x0, y - 10, x1 - x0));
  const BOLT = 'schroef/bout-m16x60';
  const GLUED = { mark: ['lijmanker M16, 125 mm diep', 'bonded anchor M16, 125 mm deep'] };
  /** The flat roof of an extension that starts at x, on joists of 185 with their underside at y; it turns up against brickwork at `against`. */
  const roof = (x, y, to, against) => [
    flat('board', 'plaat/multiplex-18', against, y + 185, to - against), flat('foil', 'folie/dampremmend', against, y + 202.9, to - against), flat('insulation', 'isolatielaag/pir-160', against, y + 203, to - against), flat('membrane', 'strook/bitumen-5', against, y + 363, to - against),
    up('membrane', 'strook/bitumen-5', against, y + 368, 160), up('membrane', 'strook/lood-2', against + 5, y + 448, 100), flat('finish', 'plaat/gips-12-5', x, y - 12.5, to - x),
  ];
  const rafters = (x, y, to) => beyond('timber', 'houten-deel/38x185', 'left', 'x', x, y, to - x);
  const ROOF = ['Het afschot van het dak is niet getekend. Zorg dat achter de nieuwe opstand geen vocht in de bestaande spouw blijft staan.', 'The fall of the roof is not drawn. Make sure no moisture stays in the existing cavity behind the new upstand.'];

  const made = {
    'doorbraak-ligger-onder': (kind) => ({
      breaks: ['left', 'right', 'top'], subject: 'opening', frame: [160, 80, 1240, 1240],
      text: ['De wand eronder is weg. Een stalen ligger onder de vloer draagt de vloer en de wand erboven.', 'The wall below is gone. A steel beam below the floor carries the floor and the wall above.'],
      parts: [
        ...(wood(kind) ? [...across(kind, 0, 650, 500), ...across(kind, 750, 1400, 500)] : across(kind, 0, 1400, 500, { finish: [0, 650] })), ...(wood(kind) ? [] : old(flat('finish', 'dekvloer/zandcement-50', 750, 700, 650))),
        ...old(wall(650, bare(kind, 500), 1300 - bare(kind, 500))), ...plaster(0, 580, 500), ...plaster(820, 1400, 500),
        flat('membrane', 'strook/mortel-20', 600, 480, 200), flat('structure', 'staalprofiel/hea200', 600, 290),
        flat('finish', 'plaat/gips-12-5', 587.5, 277.5, 225), up('finish', 'plaat/gips-12-5', 587.5, 290, 200), up('finish', 'plaat/gips-12-5', 800, 290, 200),
      ],
      behind: wood(kind) ? [...joists(kind, 0, 650, 500), ...joists(kind, 750, 1400, 500)] : [], demolished: [[650, 100, 750, 270]],
      levels: levelsOf(kind, [UNDER('staalprofiel-1', 'ligger', 'beam')]), notes: [PROPS, FIRE],
    }),
    'doorbraak-ligger-in-vloer': (kind) => {
      // Joists hang on the beam; a slab bears on a plate below the bottom flange.
      const cut = wood(kind) ? 105 : 110;
      return {
        breaks: ['left', 'right', 'top'], subject: 'opening', frame: [160, 200, 1240, 1240],
        text: wood(kind) ? ['De ligger ligt tussen de balken, zodat het plafond vlak doorloopt. De balken hangen met balkdragers aan hout in de ligger.', 'The beam lies between the joists, so that the ceiling runs on level. The joists hang by hangers on timber in the beam.']
          : ['De ligger ligt in de vloer, zodat het plafond vlak doorloopt. De vloer is ingezaagd en ligt op een plaat onder de ligger; de ruimte ertussen is aangegoten.', 'The beam lies within the floor, so that the ceiling runs on level. The floor is cut and bears on a plate below the beam; the space between is grouted.'],
        parts: [
          ...across(kind, 0, 700 - cut, 500, { right: true, finish: [0, wood(kind) ? 650 : 590] }), ...across(kind, 700 + cut, 1400, 500, { left: true, finish: [wood(kind) ? 750 : 810, 1400] }),
          ...(wood(kind) ? [
            flat('structure', 'staalprofiel/hea200', 600, 500), flat('timber', 'houten-deel/90x170', 604, 510), flat('timber', 'houten-deel/90x170', 706, 510), flat('connector', 'schroef/bout-m12x200', 592, 595),
            up('connector', 'balkdrager/staal-2', 598, 510, 170), up('connector', 'balkdrager/staal-2', 800, 510, 170), ...old(wall(650, 700, 600)), flat('membrane', 'strook/mortel-10', 650, 690, 100),
          ] : [
            flat('structure', 'staalligger/plaat-15', 500, 485, 400),
            cast(590, 500, 10, 200), cast(800, 500, 10, 200), cast(600, 510, 96.75, 170), cast(703.25, 510, 96.75, 170), cast(600, 690, 200, 10),
            flat('structure', 'staalprofiel/hea200', 600, 500), ...old(wall(650, 700, 600)), flat('finish', 'dekvloer/zandcement-50', 590, 700, 60), flat('finish', 'dekvloer/zandcement-50', 750, 700, 60),
          ]),
          ...plaster(0, wood(kind) ? 595 : 500, 500), ...plaster(wood(kind) ? 805 : 900, 1400, 500), flat('finish', 'plaat/gips-12-5', wood(kind) ? 595 : 500, wood(kind) ? 487.5 : 472.5, wood(kind) ? 210 : 400),
        ],
        behind: wood(kind) ? [...joists(kind, 0, 595, 500), ...joists(kind, 805, 1400, 500)] : [], demolished: [[650, 220, 750, 465]],
        levels: levelsOf(kind, [UNDER(wood(kind) ? 'staalprofiel-1' : 'staalligger-1', 'ligger', 'beam')]), notes: [PROPS, ...(wood(kind) ? [] : [['De plaat onder de ligger is aan de onderflens gelast en steekt 100 mm uit. Reken met de excentrische last in de bouwfase.', 'The plate is welded to the bottom flange and stands out 100 mm. Allow for the eccentric load during construction.']]), FIRE],
      };
    },
    'doorbraak-oplegging-wand': (kind) => ({
      breaks: ['left', 'right', 'bottom', 'top'], subject: 'opening', frame: [60, -140, 1340, 1060],
      text: ['Doorsnede over de lengte van de ligger. Een oplegblok spreidt de last over het bestaande metselwerk.', 'Section along the beam. A padstone spreads the load over the existing brickwork.'],
      parts: [
        ...along(kind, 0, 1500, 500), ...old(face(0, -300, 600, 420), face(0, 120, 360, 380)),
        ...old(wood(kind) ? [face(0, 500, 100, 196), face(171, 500, 529, 196), face(771, 500, 529, 196), face(1371, 500, 129, 196), face(0, 718, 1500, 442)] : [face(0, 750, 1500, 410)]),
        flat('structure', 'oplegblok/beton-140', 360, 120, 240), flat('membrane', 'strook/mortel-10', 390, 260, 200), flat('structure', 'staalligger/plaat-20', 390, 270, 200),
        flat('structure', 'staalligger/flens-10', 380, 290, 1120), flat('structure', 'staalligger/hea200-lijf', 380, 300, 1120), flat('structure', 'staalligger/flens-10', 380, 470, 1120), flat('membrane', 'strook/mortel-20', 360, 480, 1140),
      ],
      demolished: [[600, -120, 1320, 280]], levels: levelsOf(kind, [UNDER('staalligger-2', 'ligger', 'beam'), UNDER('oplegblok-1', 'oplegblok', 'padstone')]), notes: [PROPS],
    }),
    'doorbraak-oplegging-kolom': (kind) => ({
      breaks: ['left', 'right', 'bottom', 'top'], subject: 'opening', frame: [60, -140, 1340, 1060],
      text: ['Waar de wand de last niet kan dragen, staat een stalen kolom onder de ligger. Een kopplaat met bouten verbindt ze.', 'Where the wall cannot take the load, a steel column stands below the beam. A cap plate with bolts connects them.'],
      parts: [
        ...along(kind, 0, 1500, 500), ...old(face(0, -300, 360, 800)),
        ...old(wood(kind) ? [face(0, 500, 100, 196), face(171, 500, 529, 196), face(771, 500, 529, 196), face(1371, 500, 129, 196), face(0, 718, 1500, 442)] : [face(0, 750, 1500, 410)]),
        up('structure', 'staalligger/koker-100', 450, -300, 575), flat('structure', 'staalligger/plaat-15', 400, 275, 200),
        flat('structure', 'staalligger/flens-10', 380, 290, 1120), flat('structure', 'staalligger/hea200-lijf', 380, 300, 1120), flat('structure', 'staalligger/flens-10', 380, 470, 1120), flat('membrane', 'strook/mortel-20', 380, 480, 1120),
        ...[425, 575].map((x) => flat('connector', BOLT, x, 262, null, { rotation: 90, mark: ['4x bout M16', '4x bolt M16'] })),
        up('structure', 'staalligger/schot-8', 496, 300, 170, { mark: ['schot 8 mm, a=4', 'stiffener 8 mm, a=4'] }),
      ],
      demolished: [[620, -120, 1320, 280]], levels: levelsOf(kind, [UNDER('staalligger-3', 'ligger', 'beam')]), notes: [PROPS, ['De kolom staat los van de wand of wordt eraan gekoppeld. De ruimte tussen kolom en wand is hier open gelaten.', 'The column stands clear of the wall or is tied to it. The space between column and wall is left open here.']],
    }),
    'doorbraak-kolomvoet': (kind, low = wood(kind) ? 196 : 200) => ({
      breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [160, -80, 1240, 1000],
      text: ['De kolom staat met een voetplaat op de bestaande funderingsbalk. Lijmankers houden hem op zijn plaats.', 'The column stands on the existing foundation beam with a base plate. Bonded anchors keep it in place.'],
      parts: [
        ...across(kind, 0, 560, 400, { right: true }), ...across(kind, 840, 1400, 400, { left: true }), ...old(flat('structure', 'funderingsbalk/400x400', 500, 0)),
        flat('membrane', 'strook/mortel-20', 600, 400, 200), flat('structure', 'staalligger/plaat-20', 600, 420, 200), up('structure', 'staalligger/koker-100', 650, 440, 700),
        ...[625, 775].map((x) => flat('connector', 'schroef/lijmanker-m16x190', x, 465, null, { rotation: 270, ...GLUED })),
        cast(560, 400, 40, low, { mark: ['aanstorten na het stellen', 'cast after setting'] }), cast(800, 400, 40, low, { mark: ['aanstorten na het stellen', 'cast after setting'] }), cast(600, 440, 50, low - 40, { mark: ['aanstorten na het stellen', 'cast after setting'] }), cast(750, 440, 50, low - 40, { mark: ['aanstorten na het stellen', 'cast after setting'] }),
        ...[560, 750].map((x) => (wood(kind) ? flat('board', 'plaat/vloerdelen-22', x, 596, 90) : flat('finish', 'dekvloer/zandcement-50', x, 600, 90))),
      ],
      behind: wood(kind) ? [...joists(kind, 0, 560, 400), ...joists(kind, 840, 1400, 400)] : [], demolished: [[650, 670, 750, 980]],
      levels: levelsOf(kind, [OVER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')]),
      notes: [['De kolom geeft een puntlast waar eerst een lijnlast stond. Reken de funderingsbalk en de palen of de ondergrond na.', 'The column gives a point load where there was a line load. Check the foundation beam and the piles or the soil.'], ['De wapening van de bestaande balk is niet getekend. Zoek haar op voordat je boort.', 'The reinforcement of the existing beam is not drawn. Locate it before drilling.']],
    }),
    'doorbraak-woningscheiding': (kind) => ({
      breaks: ['left', 'right', 'top'], subject: 'opening', frame: [160, 80, 1240, 1240],
      text: ['Twee gekoppelde UNP-profielen, elk vanaf een kant in de wand aangebracht, dragen de vloeren en de wand erboven.', 'Two coupled channels, each set into the wall from one side, carry the floors and the wall above.'],
      parts: [
        ...across(kind, 0, 690, 500, { right: true, finish: [0, 595] }), ...across(kind, 710, 1400, 500, { left: true, finish: [805, 1400] }),
        ...old(wood(kind) ? [wall(595, 500, 800, 210)] : [face(690, 500, 20, 200), wall(595, 700, 600, 210)]), ...plaster(0, 580, 500), ...plaster(820, 1400, 500),
        flat('membrane', 'strook/mortel-20', 595, 480, 210), flat('structure', 'staalprofiel/unp200', 670, 280, null, { mirror: true }), flat('structure', 'staalprofiel/unp200', 730, 280), cast(670, 280, 60, 200, { mark: ['aanstorten met beton', 'fill with concrete'] }),
        ...[330, 430].map((y) => flat('connector', 'schroef/bout-m16x120', 640, y, null, { mark: ['draadeind M16, h.o.h. 500', 'threaded rod M16 at 500'] })),
        flat('finish', 'plaat/gips-12-5', 582.5, 267.5, 235), up('finish', 'plaat/gips-12-5', 582.5, 280, 210), up('finish', 'plaat/gips-12-5', 805, 280, 210),
      ],
      behind: wood(kind) ? [...joists(kind, 0, 595, 500), ...joists(kind, 805, 1400, 500)] : [], demolished: [[595, 100, 805, 260]],
      levels: levelsOf(kind, [UNDER('staalprofiel-1', 'ligger', 'beam')]),
      notes: [PROPS, ['Breng eerst het ene profiel aan en sabel het onder, daarna pas het andere. Zo blijft de helft van de wand steeds dragen.', 'Set and pack one channel first and only then the other, so that half of the wall keeps carrying.'], ['Twee woningen worden samen \u00e9\u00e9n. Kijk ook naar de brandscheiding, het geluid en de stabiliteit van het blok.', 'Two dwellings become one. Look at fire separation, sound and the stability of the row as well.'], FIRE],
    }),
    'doorbraak-achtergevel': (kind) => ({
      breaks: ['left', 'right', 'top'], subject: 'roof', frame: [160, 120, 1640, 1240],
      text: ['E\u00e9n stalen ligger met een kopplaat draagt beide bladen van de spouwmuur en de vloer. Het dak van de aanbouw hangt aan de ligger.', 'One steel beam with a top plate carries both leaves of the cavity wall and the floor. The roof of the extension hangs on the beam.'],
      parts: [
        ...across(kind, 0, wood(kind) ? 700 : 800, 500, { right: true, finish: [0, 700] }), ...old(wood(kind) ? wall(700, 500, 800) : wall(700, 700, 600)), ...old(up('cladding', 'steenlaag/baksteen-100', 860, 500, 800)), ...plaster(0, 640, 500),
        flat('membrane', 'strook/mortel-10', 700, 490, 260), flat('structure', 'staalligger/plaat-15', 680, 475, 300), flat('structure', 'staalprofiel/hea200', 730, 285), flat('timber', 'houten-deel/90x170', 836, 295),
        up('connector', 'balkdrager/staal-2', 930, 290, 180), ...roof(932, 290, 1800, 980), flat('finish', 'plaat/gips-12-5', 640, 272.5, 292), up('finish', 'plaat/gips-12-5', 640, 285, 205),
      ],
      behind: [...joists(kind, 0, 700, 500), rafters(932, 290, 1800)], demolished: [[700, 140, 800, 260], [860, 140, 960, 260]],
      levels: levelsOf(kind, [UNDER('staalprofiel-1', 'ligger', 'beam'), { ...OVER('strook-2', 'dakbedekking', 'roofing'), side: 'right' }]),
      notes: [PROPS, ['De bestaande spouw is hier zonder isolatie getekend. Sluit de isolatie van het dak aan op die van de gevel als de spouw wordt gevuld.', 'The existing cavity is drawn without insulation. Join the insulation of the roof to that of the facade when the cavity is filled.'], ROOF, FIRE],
    }),
    'sparing-vloer': (kind) => ({
      breaks: ['left'], subject: 'floor', frame: [160, 200, 1240, 1000],
      text: wood(kind) ? ['Een dubbele raveelbalk vangt de doorgezaagde balken op. Balkdragers verbinden ze.', 'A double trimmer carries the joists that were cut. Joist hangers connect them.'] : ['Een UNP-profiel onder de zaagrand draagt de vloer langs de sparing. De rug ligt naar de sparing.', 'A channel below the cut edge carries the floor along the opening. Its back faces the opening.'],
      parts: [
        ...across(kind, 0, wood(kind) ? 580 : 720, 500, { right: true, finish: [0, 720] }),
        ...(wood(kind) ? [up('connector', 'balkdrager/staal-2', 580, 500, 190), flat('timber', 'houten-deel/71x196', 582, 500), flat('timber', 'houten-deel/71x196', 653, 500), flat('connector', 'schroef/bout-m12x160', 571, 598), up('finish', 'plaat/multiplex-18', 724, 490, 228)]
          : [flat('membrane', 'strook/mortel-10', 645, 490, 75), flat('structure', 'staalprofiel/unp200', 720, 290, null, { mirror: true }), up('finish', 'plaat/multiplex-18', 720, 280, 470)]),
        ...plaster(0, wood(kind) ? 580 : 640, 500), ...(wood(kind) ? [] : [flat('finish', 'plaat/gips-12-5', 632, 277.5, 88), up('finish', 'plaat/gips-12-5', 632.5, 290, 200)]),
      ],
      behind: wood(kind) ? joists(kind, 0, 580, 500) : [], demolished: [[750, 500, 1220, wood(kind) ? 718 : 750]],
      levels: levelsOf(kind, wood(kind) ? [UNDER('houten-deel-1', 'raveelbalk', 'trimmer')] : [UNDER('staalprofiel-1', 'UNP', 'channel')]),
      notes: [['Stempel de vloer rondom de sparing voordat je zaagt. De raveling draagt af op de balken of wanden ernaast; reken die ook na.', 'Prop the floor round the opening before cutting. The trimmer bears on the joists or walls beside it; check those as well.'], ['De afscheiding langs de sparing is niet getekend.', 'The barrier along the opening is not drawn.']],
    }),
    // The old floor lies on low walls, so that it ends level with the new one.
    'aanbouw-fundering-bestaand': (kind, low = wood(kind) ? 472 : 440) => ({
      breaks: ['left', 'right', 'bottom'], subject: 'foundation', frame: [160, -320, 1840, 1040],
      text: ['De nieuwe funderingsbalk ligt tegen de bestaande en is er met lijmankers aan gekoppeld. De nieuwe vloer is in \u00e9\u00e9n keer met de balk gestort.', 'The new foundation beam lies against the existing one and is tied to it with bonded anchors. The new floor is cast together with the beam.'],
      parts: [
        ...across(kind, 0, wood(kind) ? 700 : 800, low, { right: true, finish: [0, wood(kind) ? 700 : 800] }), ...old(flat('structure', 'funderingsbalk/500x400', 580, 0)), ...old(up('cladding', 'steenlaag/baksteen-100', 860, 400, 200)), ...old(wood(kind) ? wall(700, 400, 200) : face(700, 400, 100, 40)),
        flat('ground', 'aanvulling/zand', 1580, -400, 0, { values: { L: 420, d: 700 } }), flat('ground', 'aanvulling/zand', 1080, -400, 0, { values: { L: 500, d: 400 } }), flat('ground', 'aanvulling/zand', 0, -400, 0, { values: { L: 1080, d: 400 } }), flat('ground', 'kruipruimte/leeg', 0, 0, 0, { values: { L: 580, d: low } }),
        up('pile', 'heipaal/vierkant-220', 1220, -400, 400), flat('structure', 'funderingsbalk/500x400', 1080, 0), flat('insulation', 'isolatielaag/eps-100', 1580, 300, 420), flat('structure', 'betonlaag/vloer-200', 1080, 400, 920),
        up('insulation', 'isolatielaag/eps-20', 1060, 400, 200, { mark: ['EPS 20 mm', 'EPS 20 mm'] }), flat('insulation', 'isolatielaag/eps-20', wood(kind) ? 700 : 800, 600, wood(kind) ? 1300 : 1200),
        flat('finish', 'dekvloer/zandcement-70', wood(kind) ? 700 : 800, 620, wood(kind) ? 1300 : 1200),
        ...[100, 300].map((y) => flat('rebar', 'wapeningsstaaf/b500-16', 930, y - 8, 500, { mark: ['lijmankers \u00d816-300, 150 mm diep', 'bonded bars \u00d816-300, 150 mm deep'] })),
        flat('rebar', 'beugel/8-430x330', 1115, 35, null, { mark: ['bgls \u00d88-200', 'links \u00d88-200'] }),
        ...[51, 349].flatMap((y) => [0, 1, 2, 3].map((n) => flat('rebar', 'wapeningsdoorsnede/b500-16', 1131 + (398 * n) / 3, y, null, { mark: ['4\u00d816', '4\u00d816'] }))),
        ...[440, 560].map((y) => flat('rebar', 'wapeningsstaaf/b500-8', 1110, y - 4, 890, { mark: ['# \u00d88-150 onder en boven', '# \u00d88-150 bottom and top'] })),
      ],
      behind: joists(kind, 0, 700, low), demolished: [[700, 720, 800, 1020], [860, 720, 960, 1020]],
      levels: levelsOf(kind, [{ ...OVER('funderingsbalk-2', 'funderingsbalk', 'foundation beam') }, UNDER('funderingsbalk-2', 'funderingsbalk', 'foundation beam')], false),
      notes: [['Ruw het aansluitvlak van de bestaande balk op voordat er wordt gestort. Koppelen past alleen als beide funderingen even veel zetten; maak anders een voeg.', 'Roughen the face of the existing beam before casting. Tying suits only foundations that settle alike; otherwise make a joint.'], ['Graaf niet dieper dan de onderkant van een bestaande fundering op staal zonder maatregelen.', 'Do not dig below an existing shallow foundation without measures.'], ['De vloer van de aanbouw heeft hier weinig isolatie onder de balk. Laat de Rc-waarde berekenen.', 'The floor of the extension has little insulation at the beam. Have its Rc value calculated.']],
    }),
    'aanbouw-dak-bestaand': (kind) => ({
      breaks: ['left', 'right', 'bottom', 'top'], subject: 'roof', frame: [160, 60, 1640, 1240],
      text: ['De gevel blijft dicht. Een muurbalk met lijmankers aan het buitenblad draagt het dak van de aanbouw.', 'The facade stays closed. A ledger with bonded anchors in the outer leaf carries the roof of the extension.'],
      parts: [
        ...across(kind, 0, wood(kind) ? 700 : 800, 500, { right: true, finish: [0, 700] }), ...old(wood(kind) ? wall(700, 0, 1300) : [wall(700, 0, 500), wall(700, 700, 600)]), ...old(up('cladding', 'steenlaag/baksteen-100', 860, 0, 1300)), ...plaster(0, 700, 500),
        flat('timber', 'houten-deel/71x196', 960, 290), flat('connector', 'schroef/lijmanker-m12x150', 1045, 388, null, { rotation: 180, mark: ['lijmanker M12, 80 mm diep, h.o.h. 600', 'bonded anchor M12, 80 mm deep, at 600'] }), up('connector', 'balkdrager/staal-2', 1031, 290, 190),
        ...roof(1033, 301, 1800, 960),
      ],
      behind: [...joists(kind, 0, 700, 500), rafters(1033, 301, 1800)],
      levels: levelsOf(kind, [UNDER('houten-deel-1', 'muurbalk', 'ledger'), { ...OVER('strook-1', 'dakbedekking', 'roofing'), side: 'right' }]),
      notes: [['Het buitenblad draagt hier extra last. Controleer het metselwerk en de spouwankers; is het blad niet sterk genoeg, zet dan een eigen wand of kolommen langs de gevel.', 'The outer leaf takes extra load here. Check the brickwork and the cavity ties; if the leaf is not strong enough, put a wall or columns of its own along the facade.'], ROOF],
    }),
  };

  return PLACES.flatMap(([place, nl, en], i) => FLOORS.map((kind) => {
    const { behind = [], notes, ...d } = made[place](kind);
    return {
      id: `verbouw-${place}-${kind}`, place: `verbouw-${place}`, number: `V-${String(i + 1).padStart(2, '0')}`, names: [nl, en], systems: [{ system: kind }], own: true, buildUps: [], ...d, behind, notes: [OWN, ABOUT[kind], ...notes, SIZES],
    };
  }));
}
