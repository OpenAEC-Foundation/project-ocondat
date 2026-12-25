// Details for the restoration of old buildings with solid walls, timber floors and tiled roofs.
// What stands there carries `state: 'existing'`; what is repaired or added does not. Every drawing is
// our own; the solution and its sizes follow a guideline of Stichting ERM, named with its section.
const SOURCES = {
  3001: ['Historische houtconstructies', '2.0', '26-01-2026'], 4001: ['Historisch timmerwerk', '2.0', '15-11-2019'], 4003: ['Historisch metselwerk', '1.3', '6-11-2020'], 4006: ['Historisch voegwerk', '2.1', '26-06-2015'],
  4010: ['Historisch leidak', '2.1', '26-11-2021'], 4011: ['Metalen dakbedekkingen en goten', '2.1', '26-11-2021'], 4014: ['Historisch pannendak', '2.1', '10-09-2021'], 4015: ['Beglazing met vlakglas', '1.0', '16-10-2025'],
};
/** What a detail is based on: [number, where in Dutch, where in English]. */
const basis = (rows) => ['Bron: ', 'Source: '].map((word, k) => `${word}Stichting ERM, ${rows.map(([number, ...where]) => { const [title, version, date] = SOURCES[number]; return `URL ${number} ${title} ${version} (${date}), ${where[k]}`; }).join('; ')}. ${k ? 'The drawing is our own' : 'De tekening is van onszelf'}; ${k ? 'the guideline itself is on' : 'de richtlijn zelf staat op'} stichtingerm.nl.`);
const PAGE = ['Bron: Stichting ERM, pagina Verduurzaming (stichtingerm.nl/verduurzaming, bekeken op 24-12-2026). De tekening is van onszelf.', 'Source: Stichting ERM, page on sustainability (stichtingerm.nl/verduurzaming, viewed on 24-12-2026). The drawing is our own.'];

export function restoration({ flat, up, beyond, line, level, OVER, screw, DOWN }) {
  const old = (...rows) => rows.flat().map((r) => ({ ...r, state: 'existing' }));
  const FIRST = ['Behoud gaat voor herstel en herstel gaat voor vernieuwing. Onderzoek eerst waardoor de schade komt en neem die oorzaak weg. Voor een monument is vaak een vergunning nodig.', 'Conservation comes before repair, and repair before renewal. First find out what causes the damage and take that cause away. A listed building often needs a permit.'];
  const SIZES = ['De maten horen bij dit voorbeeld. Meet het bestaande werk in en laat de constructeur de verbinding berekenen.', 'The sizes belong to this example. Survey the existing work and have the structural engineer calculate the connection.'];
  const SAME = ['Gebruik dezelfde houtsoort, met dezelfde maten en een vergelijkbaar vochtgehalte.', 'Use the same species of timber, with the same sizes and a similar moisture content.'];

  /* The wall is 330 thick with its inner face at x = 1200; the beam lies on 500 and is 250 deep. */
  const POCKET = 470;
  const wall = ({ plaster = true } = {}) => [
    ...old(up('structure', 'steenlaag/baksteen-330', 1200, POCKET - 375, 375), up('structure', 'steenlaag/baksteen-110', 1420, POCKET, 312.5), up('structure', 'steenlaag/baksteen-330', 1200, 782.5, 375)),
    ...(plaster ? old(up('finish', 'pleisterlaag/kalk-15', 1185, 60, 440), up('finish', 'pleisterlaag/kalk-15', 1185, 778, 422)) : []),
  ];
  const anchor = { ...flat('connector', 'schieteranker/schieter-560', 1530, 605), state: 'existing' };
  const boards = (to) => old(flat('board', 'plaat/vloerdelen-28', 60, 750, to - 60));
  const plate = flat('timber', 'balkhout/eiken-20', 1200, POCKET + 10, 200);
  const bed = flat('membrane', 'strook/kalkmortel-10', 1200, POCKET, 200);
  const FLOOR = [level('top', 'plaat-1', 'peil', 'datum', { datum: true }), level('bottom', 'BEAM', 'ok. balk', 'u/s beam')];
  const floor = (beam) => FLOOR.map((l) => (l.component === 'BEAM' ? { ...l, component: beam } : l));
  /** The side of the pocket, seen behind the beam. */
  const side = { ...beyond('cladding', 'wandvlak/metselwerk', 'left', 'x', 1200, POCKET, 220, { values: { d: 312.5 } }), state: 'existing' };
  const END = { breaks: ['left', 'top', 'bottom'], subject: 'floor', frame: [160, 150, 1650, 1100], behind: [side] };
  const DRY = ['Houd rond de balkkop minstens 10 mm vrij, zodat er lucht bij kan. De onderlegplank is iets korter en smaller dan de kas, zodat vocht weg kan.', 'Keep at least 10 mm clear round the beam end, so that air can reach it. The bearing board is slightly shorter and narrower than the pocket, so that moisture can get away.'];
  const TIED = ['Maak de muurankers een voor een los en zet ze meteen weer vast; ze houden de gevel bij de vloer.', 'Release the wall anchors one at a time and fix them again at once; they tie the facade to the floor.'];

  /* A window in the wall: the stone sill lies on y = 400, the frame on it; its inner face is at x = 705. */
  const sill = (frame) => [
    ...old(up('structure', 'steenlaag/baksteen-330', 580, 77.5, 312.5), up('structure', 'steenlaag/baksteen-110', 580, 390, 75), up('finish', 'pleisterlaag/kalk-15', 565, 60, 405), flat('membrane', 'strook/kalkmortel-10', 690, 390, 220), flat('cladding', 'raamdorpel/hardsteen-250', 705, 400), flat('finish', 'plaat/vensterbank-25', 530, 465, 175)),
    ...frame,
    ...old(flat('frame', 'raamhout/onderregel-40x65', 753, 534), up('glass', 'vensterglas/enkel-4', 777, 588, 412), flat('frame', 'raamhout/stopverf', 781, 586)),
  ];
  const WINDOW = { breaks: ['top', 'bottom'], subject: 'opening', frame: [420, 140, 1080, 920] };

  /* The roof: 40 degrees, rafters of 100, boarding of 22, counter battens and battens of 22. */
  const [COS, SIN] = [Math.cos((40 * Math.PI) / 180), Math.sin((40 * Math.PI) / 180)];
  const TAN = SIN / COS;
  const mm = (v) => Math.round(v * 1e4) / 1e4;
  /** Places parts on the slope through (x0, y0) on top of the rafters: u runs down, v outwards. */
  const slope = (x0, y0, left = false) => {
    const side = left ? -1 : 1;
    const put = (group, ref, u, v, L, { s, tilt = 0, ...more } = {}) => ({ group, ref, position: [mm(x0 + side * (u * COS + v * SIN)), mm(y0 - u * SIN + v * COS)], values: { ...(L ? { L } : {}), ...(s ? { s: mm(s) } : {}) }, rotation: mm(left ? 40 - tilt : 320 + tilt), ...(left ? { mirror: true } : {}), ...more });
    const tiles = (...us) => us.toSorted((a, b) => b - a).flatMap((u) => [put('cladding', 'panlat/45x22', u, 44), put('cladding', 'dakpan/lengte-382', u, 66)]);
    return { put, tiles };
  };
  /** The same roof cut along the ridge: whole tiles 202 apart, of which the last has its lock at `last`; y is the underside of the counter battens. */
  const tiled = (x0, x1, y, battens, last) => [
    ...battens.map((x) => flat('cladding', 'panlat/45x22', x, y)), flat('cladding', 'lat/panlat-22', x0, y + 22, x1 - x0, { grain: 'along' }),
    ...Array.from({ length: Math.ceil((last - x0) / 202) + 1 }, (_, i) => flat('cladding', 'dakpan/dwars-202', last - i * 202, y + 44)).reverse(),
  ];
  const ROOFED = ['Tengels van 22 x 45 mm horen bij een helling boven 30 graden; bij een flauwer dak zijn ze 28 mm dik. De panlatafstand volgt uit de pan. Gebruik de oude pannen opnieuw en vul aan met dezelfde soort.', 'Counter battens of 22 x 45 mm go with a slope above 30 degrees; on a flatter roof they are 28 mm thick. The batten spacing follows from the tile. Use the old tiles again and add the same kind.'];
  const SQUARE = ['De doorsnede staat haaks op het dakvlak.', 'The section is square to the slope.'];

  /* A slate roof: slates of 300 x 200 x 6 on boarding of 28, with rows 105 apart; every third row laps the first by 90. */
  const [ROW, THICK, SLATE] = [105, 6, 300];
  const degrees = (t) => (Math.atan(t) * 180) / Math.PI;
  /**
   * Rows of slates from the lowest one up, on the slope `r`; each head lies on the boarding at v and each
   * tail on the row below. `below` is how steep the row under the lowest one leans.
   */
  const slated = (r, heads, v, below = THICK / ROW) => heads.reduce(({ rows, t: under }, u) => {
    const t = (under * (SLATE - ROW) + THICK) / SLATE;
    return { t, rows: [...rows, r.put('cladding', 'lei/lengte-300', u, v, null, { tilt: degrees(t) }), r.put('connector', 'leinagel/koper-3x32', u + 95, v + 95 * t + THICK, null, { tilt: degrees(t) })] };
  }, { rows: [], t: below }).rows;
  /** The same roof cut along the ridge: three layers of slates in bond, from `end` at the right to `start`, `pitch` apart. */
  const layers = (start, end, y, pitch = THICK) => [0, 1, 2].flatMap((i) => {
    const out = [];
    let x = end;
    const lay = (wide) => { x -= wide; out.push(flat('cladding', `lei/dwars-${wide}`, x, y + i * pitch)); };
    if (i % 2) lay(100);
    while (x - 200 > start - 1) lay(200);
    if (x - 100 > start - 1) lay(100);
    return out;
  });
  const RHENISH = ['Dit is een Maasdekking: rechthoekige leien in halfsteensverband. Een Rijndekking, met geschubde leien, is specialistisch werk en is niet getekend.', 'This is a double-lap covering of rectangular slates in half bond. A covering of scale-shaped slates is specialist work and is not drawn.'];
  const LAID = ['De maten gelden voor dit voorbeeld: leien van 300 x 200 x 6 mm, een helling van 40 graden, een overlap van 90 mm en dus een rijafstand van (300 - 90) / 2 = 105 mm. De overlap volgt uit de helling, de lengte van het dakvlak en het windgebied. Hij is nooit meer dan een derde van de lengte van de lei.', 'The sizes go with this example: slates of 300 x 200 x 6 mm, a slope of 40 degrees, a lap of 90 mm and so rows (300 - 90) / 2 = 105 mm apart. The lap follows from the slope, the length of the roof and the wind area. It is never more than a third of the length of the slate.'];
  const BOARDED = ['Leien liggen op dakbeschot van 24 tot 28 mm dik, met delen van minstens 180 mm breed die met drie nagels per spoor vastzitten. Boven 30 graden is een folie niet nodig; komt er toch een, dan moet hij dampopen zijn (Sd kleiner dan 0,2 m).', 'Slates lie on roof boarding 24 to 28 mm thick, with boards at least 180 mm wide that are fixed with three nails per rafter. Above 30 degrees no membrane is needed; if there is one, it has to be breathable (Sd below 0.2 m).'];
  /* The section square to a valley between two slopes of 40 degrees: each falls by 27 degrees towards it. */
  const VALLEY = (Math.acos(COS * COS) * 90) / Math.PI;
  const [VC, VS] = [Math.cos((VALLEY * Math.PI) / 180), Math.sin((VALLEY * Math.PI) / 180)];
  /** Places parts on a slope beside the valley, whose boarding meets at (x0, y0): u runs up, v outwards. */
  const besideValley = (x0, y0, left) => (group, ref, u, v, L, { s, tilt = 0, ...more } = {}) => ({ group, ref, position: [mm(x0 + (left ? -1 : 1) * (u * VC - v * VS)), mm(y0 + u * VS + v * VC)], values: { ...(L ? { L } : {}), ...(s ? { s: mm(s) } : {}) }, rotation: mm(left ? 360 - VALLEY + tilt : VALLEY - tilt), ...(left ? { mirror: true } : {}), ...more });

  const right = slope(800, 700);
  const mirrored = slope(800, 700, true);
  const eaves = slope(430, 903);
  /** How steep the short slates at the eaves lean on their batten and lead, and where the boarding of 28 meets at the ridge. */
  const FOOT = 0.0815;
  const APEX = mm(700 + 28 / COS);

  const made = [
    {
      id: 'balkkop-houtlas', names: ['Balkkop, nieuwe kop met schuine liplas', 'Beam end, new end with a sloping scarf'], ...END,
      text: ['De kop van de eiken balk is aangetast. Het zieke deel gaat weg en een nieuwe eiken kop wordt met een schuine liplas aangezet. Het oude hout ligt boven op het nieuwe en draadeinden houden de las dicht.', 'The end of the oak beam has decayed. The bad part is taken away and a new oak end is joined on with a sloping scarf. The old timber lies on top of the new, and threaded rods keep the scarf closed.'],
      parts: [
        ...boards(1178), ...wall(), bed, plate,
        { ...flat('timber', 'houtlas/balk-250-bestaand', 50, 500), state: 'existing' }, flat('timber', 'houtlas/balk-250-nieuw', 300, 500),
        ...[425, 590, 755, 920].map((x) => flat('connector', 'lasbout/m16x250', x, 500)), anchor,
      ],
      levels: floor('houtlas-1'),
      notes: [
        ['De las is drie keer zo lang als de balk hoog is: 750 mm bij een balk van 250 mm. De borsten zijn een achtste van de balkhoogte.', 'The scarf is three times as long as the beam is deep: 750 mm for a beam of 250 mm. Its shoulders are an eighth of the depth.'],
        ['De ringen en moeren liggen 15 mm verzonken onder een prop van hetzelfde hout.', 'The washers and nuts are sunk 15 mm below a plug of the same timber.'], DRY, TIED, SAME, SIZES, FIRST,
      ],
      basis: basis([[3001, 'paragraaf 3.6 en bijlage 3.16', 'section 3.6 and annex 3.16']]),
    },
    {
      id: 'balkkop-epoxy', names: ['Balkkop, hersteld met epoxymortel', 'Beam end, repaired with epoxy mortar'], ...END,
      text: ['De aangetaste kop is vervangen door epoxymortel. Glasvezelstaven koppelen de nieuwe kop aan het gezonde hout. Dit is een uitweg voor als een houten las te veel waardevol werk zou kosten, zoals een beschilderde balk of een stucplafond.', 'The decayed end has been replaced by epoxy mortar. Glass-fibre rods tie the new end to the sound timber. This is a way out where a timber scarf would cost too much valuable work, such as a painted beam or a plaster ceiling.'],
      parts: [
        ...boards(1178), ...wall(), bed, plate, ...old(flat('timber', 'balkhout/eiken-250', 60, 500, 940)),
        flat('structure', 'epoxymortel/balkkop', 1000, 500, 0, { values: { L: 410, d: 250 } }), ...[540, 690].map((y) => flat('connector', 'glasvezelstaaf/rond-20', 640, y, 740)), anchor,
      ],
      levels: floor('balkhout-2'),
      notes: [
        ['Epoxymortel mag hooguit een vijfde van de overspanning beslaan en hooguit 1,20 m uit de muur komen. De staven zijn 4 tot 22 mm dik; aantal en lengte volgen uit een berekening.', 'Epoxy mortar may take up at most a fifth of the span and reach at most 1.20 m from the wall. The rods are 4 to 22 mm thick; their number and length follow from a calculation.'],
        ['Kies eerst voor een houten las. Dit herstel is niet terug te draaien.', 'Choose a timber scarf first. This repair cannot be undone.'], DRY, TIED, SIZES, FIRST,
      ],
      basis: basis([[3001, 'paragraaf 3.8.2', 'section 3.8.2']]),
    },
    {
      id: 'scheur-lintvoegwapening', names: ['Scheur, wapening in de lintvoeg', 'Crack, reinforcement in the bed joint'], breaks: ['left', 'right', 'top', 'bottom'], subject: 'facade', frame: [40, 60, 1800, 940],
      text: ['Aanzicht van een steensmuur met een scheur die door de voegen loopt. Gebroken stenen zijn vervangen en in de lintvoegen liggen roestvaststalen staven die de scheur overbruggen.', 'Elevation of a one-brick wall with a crack that runs through the joints. Broken bricks have been replaced and stainless steel bars in the bed joints bridge the crack.'],
      parts: [
        ...old(flat('structure', 'metselwerkvlak/staand-1840x1000', 0, 0)), flat('membrane', 'scheur/trap-1000', 230, 0), flat('structure', 'metselwerkvlak/inboeting', 230, 0),
        ...[[247.5, 247], [477.5, 684.5]].map(([x, y]) => flat('connector', 'wapeningsstaaf/rvs-6', x, y, 1000)),
      ],
      notes: [
        ['Leg de staven minstens 500 mm door aan beide kanten van de scheur. In een steensmuur ligt om de zeven lagen een staaf, halfsteens om de acht en in een dikkere muur om de zes.', 'Run the bars at least 500 mm past the crack on both sides. A one-brick wall has a bar every seven courses, a half-brick wall every eight and a thicker wall every six.'],
        ['Slijp de voeg 40 tot 80 mm diep uit, of 30 tot 50 mm in een halfsteensmuur. De staaf ligt in een laag mortel van ongeveer 15 mm; houd aan de voorkant minstens 15 mm over voor het voegwerk.', 'Cut the joint out 40 to 80 mm deep, or 30 to 50 mm in a half-brick wall. The bar lies in about 15 mm of mortar; leave at least 15 mm at the front for the pointing.'],
        ['Vul een voeg die dieper is dan 20 mm in lagen van hooguit 15 mm.', 'Fill a joint deeper than 20 mm in layers of at most 15 mm.'],
        ['Steen, mortel en voeg sluiten aan bij het oude werk in maat, kleur en hardheid. Een te harde voeg maakt de steen kapot.', 'Brick, mortar and pointing match the old work in size, colour and hardness. Pointing that is too hard breaks the brick.'], SIZES, FIRST,
      ],
      basis: basis([[4003, 'paragraaf 3.3 en 3.4', 'sections 3.3 and 3.4'], [4006, 'het vullen van diepe voegen', 'filling deep joints']]),
    },
    {
      id: 'buitenschil-inboeten', names: ['Losse buitenschil, ingeboet met koppen', 'Loose outer skin, toothed in with headers'], breaks: ['top', 'bottom'], subject: 'facade', frame: [420, 60, 1120, 940],
      text: ['De halfsteens buitenkant van de muur stond los van de rest. De schil is opnieuw gemetseld en grijpt met koppen in de muur erachter.', 'The half-brick outside of the wall had come away from the rest. The skin has been rebuilt and grips the wall behind with headers.'],
      parts: [...old(up('finish', 'pleisterlaag/kalk-15', 585, 0, 1000), flat('structure', 'buitenschil/kern-220-vertand', 600, 0)), flat('structure', 'buitenschil/schil-110-koppen', 830, 0), { ...up('membrane', 'strook/kalkmortel-10', 820, 0, 125) }, ...[187.5, 437.5, 687.5].map((y) => up('membrane', 'strook/kalkmortel-10', 820, y, 187.5)), up('membrane', 'strook/kalkmortel-10', 820, 937.5, 62.5)],
      notes: [
        ['De koppen gaan een steen diep de oude muur in. Hak de kassen een voor een uit, zodat de muur blijft staan, en vul de ruimte achter de schil helemaal met mortel.', 'The headers reach one brick deep into the old wall. Cut the pockets one by one, so that the wall keeps standing, and fill the space behind the skin completely with mortar.'],
        ['Volg het oude verband. Gebruik voor het achterwerk geen gipsblokken of kalkzandsteen.', 'Follow the old bond. Do not use gypsum blocks or sand-lime brick for the backing.'], SIZES, FIRST,
      ],
      basis: basis([[4003, 'paragraaf 3.3 en bijlage 3', 'section 3.3 and annex 3']]),
    },
    {
      id: 'onderdorpel-aangeheeld', names: ['Kozijn, onderdorpel aangeheeld', 'Window frame, sill pieced in'], ...WINDOW,
      text: ['De buitenkant van de onderdorpel is verrot. Alleen dat deel is weggezaagd en vervangen door een aangelijmd stuk. De lijmnaad loopt af naar buiten, zodat er geen water in blijft staan.', 'The outside of the sill has rotted. Only that part has been sawn away and replaced by a glued-on piece. The glue line falls to the outside, so that no water stays in it.'],
      parts: sill([{ ...flat('frame', 'houtlas/dorpel-120-bestaand', 705, 465), state: 'existing' }, flat('frame', 'houtlas/dorpel-120-nieuw', 705, 465)]),
      notes: [
        ['Een lijmnaad die rechtop staat mag alleen achter de lijn van het glas liggen.', 'An upright glue line is only allowed behind the line of the glass.'],
        ['Zaag terug tot in gezond hout en neem dezelfde houtsoort en houtrichting. Maak de waterholte en het afschot weer zoals ze waren.', 'Saw back into sound timber and use the same species and direction of grain. Make the drip and the fall as they were.'], FIRST,
      ],
      basis: basis([[3001, 'bijlage 3.17 en verder', 'annex 3.17 and further'], [4001, 'herstel van kozijnen', 'repair of window frames']]),
    },
    {
      id: 'kozijnstijl-aangelast', names: ['Kozijn, voet van de stijl aangelast', 'Window frame, foot of the jamb scarfed'], breaks: ['left', 'right', 'top', 'bottom'], subject: 'opening', frame: [340, 220, 1020, 1200],
      text: ['Doorsnede evenwijdig aan de gevel. De voet van de stijl is vernieuwd met een lange schuine las. Het nieuwe stuk staat met een pen in de onderdorpel, vastgezet met een toognagel.', 'Section parallel to the facade. The foot of the jamb has been renewed with a long sloping scarf. The new piece stands with a tenon in the sill, held by a timber peg.'],
      parts: [
        ...old(flat('structure', 'wandvlak/metselwerk', 820, 470, 0, { values: { L: 280, d: 800 } }), flat('cladding', 'wandvlak/hardsteen', 200, 335, 0, { values: { L: 700, d: 65 } }), flat('structure', 'wandvlak/metselwerk', 200, 150, 0, { values: { L: 900, d: 185 } }), flat('structure', 'wandvlak/metselwerk', 900, 335, 0, { values: { L: 200, d: 135 } }), up('membrane', 'strook/kalkmortel-10', 810, 470, 800), flat('frame', 'balkhout/eiken-70', 200, 400, 700), flat('frame', 'houtlas/stijl-90-bestaand', 810, 470, null, { mirror: true })),
        flat('frame', 'houtlas/stijl-90-nieuw', 810, 470, null, { mirror: true }), flat('connector', 'toognagel/eiken-12', 765, 448), ...[620, 740].map((y) => flat('connector', 'toognagel/eiken-12', 765, y)),
      ],
      notes: [
        ['Hoe langer en schuiner de las, hoe beter hij draagt en hoe minder water erin blijft staan.', 'The longer and steeper the scarf, the better it bears and the less water stays in it.'],
        ['De oude stijl is van naaldhout; het nieuwe stuk ook. Zet de kopse kanten in de verf of grondverf voordat het stuk erin gaat.', 'The old jamb is softwood, and so is the new piece. Prime the end grain before the piece goes in.'], FIRST,
      ],
      basis: basis([[3001, 'bijlage 3.17 en verder', 'annex 3.17 and further'], [4001, 'herstel van kozijnen', 'repair of window frames']]),
    },
    {
      id: 'achterzetraam', names: ['Achterzetraam achter een oud raam', 'Secondary window behind an old window'], ...WINDOW,
      text: ['Het oude raam met enkel glas blijft zoals het is. Aan de binnenkant staat een los raam met isolerend enkel glas, dat luchtdicht op de vensterbank aansluit.', 'The old window with single glazing stays as it is. On the inside stands a separate window with low-emissivity single glazing, which closes airtight on the window board.'],
      parts: [
        ...sill(old(flat('frame', 'houtlas/dorpel-120-heel', 705, 465))),
        flat('seal', 'strook/zwelband-6', 590, 490, 36), flat('frame', 'raamhout/achterzetraam-36x45', 590, 496), up('glass', 'vensterglas/lowe-4', 606, 531, 469), flat('frame', 'raamhout/glaslat-12x12', 610, 529),
      ],
      notes: [
        ['Maak het achterzetraam aan de kamerkant luchtdicht en laat de ruimte tussen de ramen een klein beetje met buitenlucht ventileren, met openingen verdeeld over onder en boven. Zo beslaat het oude raam niet.', 'Make the secondary window airtight on the room side and let the space between the windows breathe slightly with outside air, with openings spread over top and bottom. This keeps the old window free of condensation.'],
        ['Het raam moet weer weg te halen zijn zonder schade aan het oude werk.', 'It must be possible to take the window away again without damage to the old work.'],
        ['Vacuümglas of dun dubbelglas in het oude raam is een andere weg, als de sponning en de roeden dat aankunnen. Dubbelglas dikker dan 14 mm en drievoudig glas passen niet in een historisch raam.', 'Vacuum glazing or thin double glazing in the old window is another way, if the rebate and the bars can take it. Double glazing thicker than 14 mm and triple glazing do not fit a historic window.'], FIRST,
      ],
      basis: basis([[4015, 'achterzetbeglazing', 'secondary glazing'], [3001, 'bijlage 3.17 en verder', 'annex 3.17 and further']]),
    },
    {
      id: 'binnenisolatie-balkkop', names: ['Binnenisolatie van een massieve gevel bij de balkkop', 'Internal insulation of a solid facade at the beam end'], ...END,
      text: ['Tegen de massieve gevel zit een capillair actieve plaat, helemaal vol verlijmd op de oude kalkpleister. De plaat neemt vocht op en geeft het weer af aan de kamer. Rond de balk sluit een band de naad.', 'A capillary active board is bonded over its whole face to the old lime plaster of the solid facade. The board takes up moisture and gives it back to the room. A strip closes the joint round the beam.'],
      parts: [
        ...boards(1112), ...wall(), ...old(flat('membrane', 'strook/kalkmortel-10', 1200, POCKET, 200), flat('timber', 'balkhout/eiken-20', 1200, POCKET + 10, 200), flat('timber', 'balkhout/eiken-250', 60, 500, 1350)),
        ...[[60, 434], [756, 444]].flatMap(([y, L]) => [up('membrane', 'strook/lijmmortel-5', 1180, y, L), up('insulation', 'isolatielaag/calciumsilicaat-50', 1130, y, L), up('finish', 'pleisterlaag/kalk-10', 1120, y, L)]),
        flat('seal', 'strook/zwelband-6', 1120, 494, 65), flat('seal', 'strook/zwelband-6', 1120, 750, 65), anchor,
      ],
      levels: floor('balkhout-2'),
      buildUps: [line('gevel', ['Gevel met binnenisolatie', 'Facade with internal insulation'], [1000, 300], [1640, 300])],
      notes: [
        ['Houd de isolatie dun, ongeveer 50 mm. Met meer isolatie wordt de oude muur kouder en natter, en loopt de balkkop gevaar.', 'Keep the insulation thin, about 50 mm. With more of it the old wall becomes colder and wetter, and the beam end is at risk.'],
        ['Gebruik geen folie en geen dampdichte verf. Haal gips en dichte verf eerst van de muur; op kalkpleister kan de plaat blijven zitten.', 'Use no foil and no vapour-tight paint. First take gypsum and dense paint off the wall; the board can go on lime plaster.'],
        ['Los eerst natte plekken, slecht voegwerk en lekke goten op. Laat een bouwfysisch adviseur de balkkoppen beoordelen.', 'First solve damp patches, poor pointing and leaking gutters. Have a building physics adviser assess the beam ends.'],
        ['De U-waarde volgt uit de lagen; voor een bestaande muur geldt de eis voor nieuwbouw niet. De psi-waarde van de aansluiting is niet berekend.', 'The U value follows from the layers; the requirement for new buildings does not apply to an existing wall. The psi value of the junction was not calculated.'], FIRST,
      ],
      basis: PAGE,
    },
    {
      id: 'dakvoet-bakgoot', names: ['Dakvoet met houten bakgoot', 'Eaves with a timber box gutter'], breaks: ['left', 'bottom'], subject: 'roof', frame: [445, 60, 1560, 1090],
      text: ['De houten bakgoot rust op klossen in het metselwerk en is met zink bekleed. De muurplaat ligt op dwarslatten, zodat er lucht onderdoor kan. De pannen steken over de goot, zodat het water in de stroom valt.', 'The timber box gutter rests on brackets in the brickwork and is lined with zinc. The wall plate lies on cross battens, so that air can pass below it. The tiles reach over the gutter, so that the water drips into the stream.'],
      parts: [
        ...old(up('structure', 'steenlaag/baksteen-220', 800, 50, 250), up('structure', 'steenlaag/baksteen-110', 1020, 0, 156.5), up('structure', 'steenlaag/baksteen-110', 1020, 219, 81), up('finish', 'pleisterlaag/kalk-15', 785, 0, 300)),
        flat('timber', 'balkhout/eiken-20', 830, 300, 175), flat('timber', 'balkdoorsnede/175x100', 830, 320), { ...flat('timber', 'spoorvoet/spoor-100-40', 850, 420), state: 'existing' }, flat('timber', 'spoorvoet/klos-105x120', 1005, 300),
        eaves.put('board', 'plaat/dakbeschot-22', -60, 0, 980), eaves.put('foil', 'folie/dampopen', -60, 22, 980), eaves.put('cladding', 'lat/tengel-22', -60, 22, 975, { grain: 'along' }), eaves.put('cladding', 'panlat/45x32', 868, 44),
        flat('timber', 'houtengoot/klos-345x62', 1020, 156.5), flat('timber', 'houtengoot/bodem-235x25', 1130, 219), flat('timber', 'houtengoot/achterschot-25x84', 1130, 244), flat('timber', 'houtengoot/gootlijst-60x145', 1365, 203), flat('membrane', 'gootbekleding/zink-235', 1130, 219), ...eaves.tiles(10, 322, 634),
      ],
      levels: [level('top', 'balkdoorsnede-1', 'bk. muurplaat', 'top of wall plate', { datum: true })],
      notes: [
        ['De achterkant van de goot staat minstens 30 mm hoger dan de voorkant. Loopt de goot over, dan valt het water naar buiten en niet in de muur.', 'The back of the gutter is at least 30 mm higher than the front. When the gutter overflows, the water falls outside and not into the wall.'],
        ['Zink is 1,0 mm dik, met zetrondingen van 5 mm en ruimte om uit te zetten. Op verduurzaamd hout hoort een structuurmat. Een loden goot is per stuk hooguit 4 m lang.', 'The zinc is 1.0 mm thick, with bends of 5 mm radius and room to expand. Treated timber needs a structured mat. A lead gutter is at most 4 m long per piece.'],
        ['Maak de gootbodem van massief hout, niet van multiplex, en houd de ruimte onder de goot geventileerd. Het verval van de goot is niet getekend.', 'Make the gutter bottom of solid timber, not plywood, and keep the space below the gutter ventilated. The fall of the gutter is not drawn.'], ROOFED, FIRST,
      ],
      basis: basis([[3001, 'bijlage 3-1', 'annex 3-1'], [4011, 'goten', 'gutters'], [4014, 'bijlage 4', 'annex 4']]),
    },
    {
      id: 'dak-buitenisolatie', names: ['Pannendak, van buitenaf geïsoleerd', 'Tiled roof, insulated from the outside'], breaks: ['left', 'right'], subject: 'roof', frame: [100, 120, 1240, 720],
      text: ['De sporen en het dakbeschot blijven in het zicht. De isolatie ligt erbovenop, met een damprem op het beschot en een dampopen folie aan de koude kant. De pannen gaan terug op nieuwe tengels en panlatten.', 'The rafters and the boarding stay in sight. The insulation lies on top of them, with a vapour barrier on the boarding and a breathable membrane on the cold side. The tiles go back on new counter battens and battens.'],
      parts: [
        ...old([250, 950].map((x) => flat('timber', 'balkdoorsnede/100x100', x, 200)), flat('board', 'plaat/dakbeschot-22', 0, 300, 1340)),
        flat('insulation', 'isolatielaag/houtvezel-120', 0, 322, 1340), flat('insulation', 'isolatielaag/houtvezel-60', 0, 442, 1340), flat('foil', 'folie/dampremmend', 0, 322, 1340), flat('foil', 'folie/dampopen', 0, 502, 1340),
        ...tiled(0, 1340, 502, [277, 977], 1098), ...[300, 1000].map((x) => screw('8x300', x, 524, DOWN)),
      ],
      buildUps: [line('hellend-dak', ['Hellend dak', 'Pitched roof'], [505.3, 140], [505.3, 547])],
      notes: [
        ['Isoleren van buitenaf is het best voor het dak, maar het dak wordt er dikker van. Kijk vooraf wat dat doet met de goot, de nok, de dakkapellen en de aansluiting op de buren.', 'Insulating from the outside is best for the roof, but makes it thicker. Check beforehand what that does to the gutter, the ridge, the dormers and the neighbouring roof.'],
        ['Kan het alleen van binnenuit, leg de isolatie dan direct tegen het beschot en sluit de binnenkant luchtdicht af met een damprem met een Sd-waarde boven 10 m. De banen lappen 100 mm over.', 'If it can only be done from the inside, lay the insulation directly against the boarding and close the inside airtight with a vapour barrier with an Sd value above 10 m. The sheets lap by 100 mm.'],
        ['Isolatiedikte en schroeven volgen uit een berekening.', 'The insulation thickness and the screws follow from a calculation.'], ROOFED, SQUARE, FIRST,
      ],
      basis: basis([[4014, 'paragraaf 3.8.3 en bijlage 5 en 6', 'section 3.8.3 and annexes 5 and 6']]),
    },
    {
      id: 'nok-mortel', names: ['Nok, vorsten in de mortel', 'Ridge, ridge tiles bedded in mortar'], breaks: ['left', 'right'], subject: 'roof', frame: [330, 270, 1270, 980],
      text: ['De vorsten liggen in een bed van gewapende mortel op de bovenste pannen. Ze zitten met koperen nagels vast op de nokruiter.', 'The ridge tiles lie in a bed of reinforced mortar on the upper tiles. Copper nails fix them to the ridge batten.'],
      parts: [
        ...old(flat('timber', 'spoorvoet/nok-100-40', 800, 700), flat('timber', 'spoorvoet/nok-100-40', 800, 700, null, { mirror: true })),
        ...[mirrored, right].flatMap((r) => [{ ...r.put('board', 'plaat/dakbeschot-22', 0, 0, 780, { s: 22 * TAN }), state: 'existing' }, r.put('foil', 'folie/dampopen', -22 * TAN, 22, 800), r.put('cladding', 'lat/tengel-22', 0, 22, 780, { grain: 'along' }), ...r.tiles(4, 316, 628)]),
        flat('timber', 'panlat/22x100', 789, 751), flat('membrane', 'nokmortel/vorst-225', 800, 781), flat('cladding', 'dakpan/nokvorst-225', 800, 781),
      ],
      notes: [
        ['Zet de mortel in lagen op en leg er wapening in. De koperen nagels zijn 80 mm lang. Gebruik een zachte kalkmortel die met het dak mee kan bewegen.', 'Build the mortar up in layers and put reinforcement in it. The copper nails are 80 mm long. Use a soft lime mortar that can move with the roof.'],
        ['Noklood kan ook, als dat op dit dak de oude oplossing was: 30 kg per m², in stukken van een meter, met koperen klangen.', 'A lead ridge is possible as well, if that was the old solution on this roof: 30 kg per m², in pieces of a metre, with copper clips.'], ROOFED, FIRST,
      ],
      basis: basis([[4014, 'bijlage 4.4 tot en met 4.7', 'annexes 4.4 to 4.7']]),
    },
    {
      id: 'dak-topgevel-lood', names: ['Dak tegen de topgevel, loodloketten', 'Roof against the gable, lead soakers'], breaks: ['left', 'top', 'bottom'], subject: 'roof', frame: [140, 100, 1240, 850],
      text: ['De topgevel steekt boven het dak uit. Lood ligt over de laatste pan, gaat langs de muur omhoog en zit in een ingeslepen voeg, vast met loodproppen.', 'The gable rises above the roof. Lead lies over the last tile, goes up the wall and is let into a cut joint, wedged with lead plugs.'],
      parts: [
        ...old(up('structure', 'steenlaag/baksteen-330', 820, 0, 877.5), [300, 690].map((x) => flat('timber', 'balkdoorsnede/100x100', x, 200)), flat('board', 'plaat/dakbeschot-22', 0, 300, 810)),
        flat('foil', 'folie/dampopen', 0, 322, 810), ...tiled(0, 805, 322, [327, 717], 555), flat('membrane', 'loodloket/muurlood-150', 820, 417), flat('connector', 'loodprop/lood-14', 834, 569),
      ],
      notes: [
        ['Slijp de voeg 30 tot 40 mm diep in. Zet om de 300 mm een prop en voeg daarna af. Het lood gaat met de helling mee in trappen omhoog.', 'Cut the joint 30 to 40 mm deep. Set a plug every 300 mm and point it afterwards. The lead steps up with the slope.'],
        ['Het lood is minstens 18 en liever 20 kg per m², in stukken van hooguit een meter die 80 tot 100 mm overlappen. De rand op de pan is 15 mm omgezet.', 'The lead is at least 18 and preferably 20 kg per m², in pieces of at most a metre that lap by 80 to 100 mm. Its edge on the tile is turned over by 15 mm.'],
        ['Houd het hout minstens 10 mm vrij van de muur.', 'Keep the timber at least 10 mm clear of the wall.'], ROOFED, SQUARE, FIRST,
      ],
      basis: basis([[4014, 'bijlage 4.4 tot en met 4.7', 'annexes 4.4 to 4.7']]),
    },
    {
      id: 'dakrand-windveer', names: ['Dakrand met windveer', 'Verge with a barge board'], breaks: ['left', 'bottom'], subject: 'roof', frame: [140, 60, 1330, 700],
      text: ['Een houten windveer sluit het pannendak af langs de topgevel. De dekplank loopt af naar de pannen, zodat het water op het dak blijft.', 'A timber barge board closes the tiled roof along the gable. Its capping falls towards the tiles, so that the water stays on the roof.'],
      parts: [
        ...old(up('structure', 'steenlaag/baksteen-330', 800, 0, 300), up('finish', 'pleisterlaag/kalk-15', 785, 0, 300), [300, 685].map((x) => flat('timber', 'balkdoorsnede/100x100', x, 200)), flat('board', 'plaat/dakbeschot-22', 0, 300, 1143)),
        flat('foil', 'folie/dampopen', 0, 322, 1143), ...tiled(0, 1143, 322, [327, 712, 1098], 880), flat('cladding', 'windveer/veer-22x220', 1143, 256), flat('cladding', 'windveer/dekker-125x20', 1050, 439.3),
      ],
      notes: [
        ['Houd de windveer minstens 10 mm vrij van het metselwerk, zodat hij kan drogen.', 'Keep the barge board at least 10 mm clear of the brickwork, so that it can dry.'],
        ['Een rand van mortel op de gevel kan ook, als dat bij het gebouw hoort. Neem het profiel van de oude windveer over.', 'A verge of mortar on the gable is possible as well, if that belongs to the building. Copy the profile of the old barge board.'], ROOFED, SQUARE, FIRST,
      ],
      basis: basis([[4014, 'bijlage 4.4 tot en met 4.7', 'annexes 4.4 to 4.7']]),
    },
    {
      id: 'leien-dakvlak', names: ['Leien dak in Maasdekking, aanzicht', 'Slate roof in double lap, elevation'], breaks: ['left', 'right', 'top', 'bottom'], subject: 'roof', frame: [60, 60, 1120, 860],
      text: ['Aanzicht van een dakvlak met rechthoekige leien, laag voor laag teruggelegd. Elke lei zit met twee nagels vast, net boven de kop van de lei eronder. Een haak kan ook: die zit in de voeg van de rij eronder.', 'Elevation of a roof with rectangular slates, laid back layer by layer. Each slate is fixed with two nails, just above the head of the slate below. A hook is possible as well: it sits in the joint of the row below.'],
      parts: [
        ...old([130, 630].map((x) => up('timber', 'balkhout/spoor-100', x, 0, 900)), [1180, 1180, 1180, 680, 180].map((L, j) => flat('board', 'beschotdeel/deel-180', 0, j * 180, L, { grain: 'along' }))),
        ...[1200, 1100, 800, 700, 400].flatMap((end, n, ends) => {
          const [tail, from] = [n * ROW - 45, ends[n + 1] ?? 0];
          const xs = [...(n % 2 ? [[0, 100]] : []), ...Array.from({ length: 6 }, (_, k) => [(n % 2) * 100 + k * 200, 200])].filter(([x, w]) => x + w <= end);
          return [...xs.map(([x, w]) => flat('cladding', `lei/aanzicht-300x${w}`, x, tail + SLATE)), ...xs.flatMap(([x, w]) => (w === 200 ? [x + 40, x + 160] : [])).filter((x) => x > from && x < 1120).map((x) => flat('connector', 'leinagel/koper-kop-10', x, tail + 205))];
        }),
        ...[[500, 465], [900, 255]].map(([x, y]) => flat('connector', 'leihaak/aanzicht-95', x, y)),
      ],
      sizes: [{ along: 'y', at: 450, stops: [60, 165, 270, 375], group: 'cladding' }, { along: 'y', at: 840, stops: [165, 255], group: 'cladding' }, { along: 'x', at: 715, stops: [200, 400], group: 'cladding' }],
      notes: [
        ['Leien liggen altijd in verband. De zijdelingse overlap is minstens 50 mm en een passtuk is minstens een halve lei breed.', 'Slates always lie in bond. They lap sideways by at least 50 mm, and a cut piece is at least half a slate wide.'],
        ['Koperen nagels zijn minstens 3 mm dik en 32 mm lang. Haken zijn van roestvast staal AISI 316 en minstens 2,7 mm dik; de haak is zo lang als de overlap plus twee keer de draad. Het aantal per m\u00b2 volgt uit de hoogte van de nok, het windgebied en de vorm van het dak.', 'Copper nails are at least 3 mm thick and 32 mm long. Hooks are of stainless steel AISI 316 and at least 2.7 mm thick; a hook is as long as the lap plus twice the wire. The number per m\u00b2 follows from the height of the ridge, the wind area and the shape of the roof.'],
        ['Leg reserveleien van dezelfde soort op zolder, ongeveer 50 stuks, zodat een kapotte lei later vervangen kan worden.', 'Keep some 50 spare slates of the same kind in the attic, so that a broken slate can be replaced later.'], LAID, BOARDED, RHENISH, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.4, 3.7 en 4.1', 'sections 3.4, 3.7 and 4.1']]),
    },
    {
      id: 'leien-dakvoet', names: ['Leien dak, dakvoet met houten bakgoot', 'Slate roof, eaves with a timber box gutter'], breaks: ['left', 'bottom'], subject: 'roof', frame: [445, 0, 1560, 1090],
      text: ['De onderste rij begint met korte leien op een schuine voetlat. Het voetlood ligt over de lat en hangt in de goot. Zo liggen de leien vlak en loopt het water altijd in de goot.', 'The lowest row starts with short slates on a bevelled tilting batten. The lead lies over the batten and hangs into the gutter. This way the slates lie flat and the water always runs into the gutter.'],
      parts: [
        ...old(up('structure', 'steenlaag/baksteen-220', 800, -12.5, 312.5), up('structure', 'steenlaag/baksteen-110', 1020, -31, 125), up('structure', 'steenlaag/baksteen-110', 1020, 156.5, 143.5), up('finish', 'pleisterlaag/kalk-15', 785, -12.5, 312.5)),
        flat('timber', 'balkhout/eiken-20', 830, 300, 175), flat('timber', 'balkdoorsnede/175x100', 830, 320), { ...flat('timber', 'spoorvoet/spoor-100-40', 850, 420), state: 'existing' }, flat('timber', 'spoorvoet/klos-105x120', 1005, 300),
        eaves.put('board', 'plaat/leibeschot-28', -210, 0, 1130),
        flat('timber', 'houtengoot/klos-345x62', 1020, 94), flat('timber', 'houtengoot/bodem-235x25', 1130, 156.5), flat('timber', 'houtengoot/achterschot-25x152', 1130, 181.5), flat('timber', 'houtengoot/gootlijst-60x145', 1365, 140.5), flat('membrane', 'gootbekleding/zink-235-leien', 1130, 156.5),
        eaves.put('timber', 'leidakhout/voetlat-40x10', 880, 30), eaves.put('membrane', 'leilood/voetlood', 845, 28),
        eaves.put('cladding', 'lei/lengte-195', 740, 28, null, { tilt: degrees(FOOT) }), eaves.put('connector', 'leinagel/koper-3x32', 825, 28 + 85 * FOOT + THICK, null, { tilt: degrees(FOOT) }),
        ...slated(eaves, [635, 530, 425, 320, 215, 110, 5, -100, -205], 28, FOOT),
      ],
      levels: [level('top', 'balkdoorsnede-1', 'bk. muurplaat', 'top of wall plate', { datum: true })],
      notes: [
        ['De voetleien eindigen minstens 30 mm boven de voorkant van de goot en steken ongeveer 10 mm voorbij het beschot. De voetlat is vooraan 10 tot 12 mm dik.', 'The slates at the eaves end at least 30 mm above the front of the gutter and reach about 10 mm past the boarding. The tilting batten is 10 to 12 mm thick at its front.'],
        ['Voetlood is 25 kg per m\u00b2, in stukken van hooguit een meter die 100 mm overlappen, met een felsrand aan de bovenkant. Sla geen leinagels door het lood.', 'The lead is 25 kg per m\u00b2, in pieces of at most a metre that lap by 100 mm, with a welt at the top. Drive no slate nails through the lead.'],
        ['Een zwaar leien dak vraagt om ladderhaken (NEN-EN 517) voor het onderhoud. Reken op 20 tot 60 kg per m\u00b2 voor de leien.', 'A slate roof needs ladder hooks (NEN-EN 517) for maintenance. Allow 20 to 60 kg per m\u00b2 for the slates.'], LAID, BOARDED, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.5.1 en 3.9.1 en bijlage 4', 'sections 3.5.1 and 3.9.1 and annex 4'], [3001, 'bijlage 3-1', 'annex 3-1'], [4011, 'goten', 'gutters']]),
    },
    {
      id: 'leien-nok', names: ['Leien dak, nok met noklood', 'Slate roof, ridge with lead'], breaks: ['left', 'right'], subject: 'roof', frame: [330, 270, 1270, 980],
      text: ['Het noklood ligt over een houten ruiter met een afgeronde bovenkant en loopt aan beide kanten over de bovenste rij leien. Een latje onder die rij zorgt dat de leien goed aansluiten.', 'The lead of the ridge lies over a timber roll with a rounded top and runs over the top row of slates on both sides. A batten below that row makes the slates lie tight.'],
      parts: [
        ...old(flat('timber', 'spoorvoet/nok-100-40', 800, 700), flat('timber', 'spoorvoet/nok-100-40', 800, 700, null, { mirror: true })),
        ...[mirrored, right].flatMap((r) => [
          { ...r.put('board', 'plaat/leibeschot-28', 0, 0, 850, { s: -28 * TAN }), state: 'existing' }, ...slated(r, [545, 440, 335, 230, 125], 28),
          r.put('cladding', 'lei/lengte-270', 50, 28, null, { tilt: degrees(17.15 / 270) }), r.put('connector', 'leinagel/koper-3x32', 115, 28 + 65 * (17.15 / 270) + THICK, null, { tilt: degrees(17.15 / 270) }),
          r.put('timber', 'leidakhout/noklat-25x8', 20, 28), r.put('cladding', 'lei/lengte-195', 20, 34.75, null, { tilt: degrees(0.05) }), r.put('connector', 'leinagel/koper-3x32', 34, 28 + 13.4, null, { tilt: degrees(0.05) }),
        ]),
        flat('timber', 'leidakhout/ruiter-48x78', 800, APEX), flat('membrane', 'leilood/noklood', 800, APEX),
        ...[0, 1].flatMap((k) => { const [x, side] = [800 + (k ? -1 : 1) * 26.8, k ? 90 : 270]; return [{ ...flat('connector', 'leinagel/rvs-3x32', x, APEX + 22), rotation: side }, { ...flat('membrane', 'leilood/trotseerlood-30', x, APEX + 22), rotation: side }]; }),
      ],
      notes: [
        ['Noklood is minstens 25 kg per m\u00b2, uit een of drie stukken, en hooguit een meter lang. De stukken lappen 100 mm over. Het ligt minstens 50 mm over de leien.', 'The lead of the ridge is at least 25 kg per m\u00b2, in one or three pieces, and at most a metre long. The pieces lap by 100 mm. It lies at least 50 mm over the slates.'],
        ['Zet het lood opzij in de ruiter vast met roestvaststalen nagels en dek elke nagel af met een loodje. De ruiter zelf houdt minstens 1000 N per meter.', 'Fix the lead to the sides of the roll with stainless steel nails and cover every nail with a small lead patch. The roll itself holds at least 1000 N per metre.'],
        ['De bovenste rij is ingekort. De bovenste plank van het beschot is een hele plank, zodat de nagels goed houvast hebben. Een hoekkeper krijgt lood op dezelfde manier, van minstens 20 kg per m\u00b2.', 'The top row has been shortened. The top board of the boarding is a full board, so that the nails hold well. A hip is covered with lead in the same way, of at least 20 kg per m\u00b2.'], LAID, BOARDED, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.9.2 en 3.9.6 en bijlage 4', 'sections 3.9.2 and 3.9.6 and annex 4']]),
    },
    {
      id: 'leien-opgaand-werk', names: ['Leien dak tegen opgaand metselwerk', 'Slate roof against a brick wall'], breaks: ['left', 'top', 'bottom'], subject: 'roof', frame: [140, 100, 1240, 850],
      text: ['Onder elke rij leien ligt een loodstuk dat tegen de muur omhoog staat. Muurlood in een ingeslepen voeg hangt daar overheen en houdt het water uit de naad.', 'Below every row of slates lies a piece of lead that stands up against the wall. Wall lead in a cut joint hangs over it and keeps the water out of the joint.'],
      parts: [
        ...old(up('structure', 'steenlaag/baksteen-330', 820, 0, 877.5), [300, 690].map((x) => flat('timber', 'balkdoorsnede/100x100', x, 200)), flat('board', 'plaat/leibeschot-28', 0, 300, 810)),
        ...[0, 1, 2].map((i) => flat('membrane', 'leilood/indeklood-100x80', 820 - 2 * i, 328 + 8 * i)), ...layers(8, 808, 330, 8), flat('membrane', 'leilood/muurlood-140', 820, 500), flat('connector', 'loodprop/lood-14', 834, 503),
      ],
      notes: [
        ['Elke rij heeft zijn eigen indeklood: minstens 75 mm onder de lei en 75 mm tegen de muur omhoog, zo lang als de lei. Het ligt 10 mm terug van de onderkant van de lei en is daardoor niet te zien.', 'Every row has its own soaker: at least 75 mm below the slate and 75 mm up the wall, as long as the slate. It lies 10 mm back from the lower edge of the slate and so does not show.'],
        ['Slijp de voeg 45 tot 50 mm diep in. Het muurlood is 25 kg per m\u00b2, in stukken van een meter die 100 mm overlappen, met een felsrand in de voeg en loodproppen ervoor. Voeg daarna af. Het lood gaat met de helling mee in trappen omhoog.', 'Cut the joint 45 to 50 mm deep. The wall lead is 25 kg per m\u00b2, in pieces of a metre that lap by 100 mm, with a welt in the joint and lead plugs in front. Point it afterwards. The lead steps up with the slope.'],
        ['Houd het hout minstens 10 mm vrij van de muur.', 'Keep the timber at least 10 mm clear of the wall.'], LAID, SQUARE, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.9.3 en bijlage 4', 'section 3.9.3 and annex 4']]),
    },
    {
      id: 'leien-dakrand', names: ['Leien dak, dakrand met windveer', 'Slate roof, verge with a barge board'], breaks: ['left', 'bottom'], subject: 'roof', frame: [140, 60, 1330, 700],
      text: ['Een houten windveer sluit het leien dak af langs de topgevel. Onder elke rij leien ligt een loodstuk dat over de windveer is gezet, zodat het hout droog blijft.', 'A timber barge board closes the slate roof along the gable. Below every row of slates lies a piece of lead that is dressed over the barge board, so that the timber stays dry.'],
      parts: [
        ...old(up('structure', 'steenlaag/baksteen-330', 800, 0, 300), up('finish', 'pleisterlaag/kalk-15', 785, 0, 300), [300, 685].map((x) => flat('timber', 'balkdoorsnede/100x100', x, 200)), flat('board', 'plaat/leibeschot-28', 0, 300, 1143)),
        flat('cladding', 'windveer/veer-22x220', 1143, 172), flat('membrane', 'leilood/windveerloketten', 1143, 328), ...layers(31, 1131, 330, 8),
      ],
      notes: [
        ['De loodstukken over de windveer zijn minstens 25 kg per m\u00b2 en zo lang als de lei. In de doorsnede liggen er drie boven elkaar, een per rij.', 'The lead pieces over the barge board are at least 25 kg per m\u00b2 and as long as the slate. The section shows three of them on top of each other, one per row.'],
        ['Werk de rand af met een hele of een halve lei, nooit met een smaller passtuk.', 'Finish the edge with a whole or a half slate, never with a narrower piece.'],
        ['Houd de windveer minstens 10 mm vrij van het metselwerk, zodat hij kan drogen. Neem het profiel van de oude windveer over.', 'Keep the barge board at least 10 mm clear of the brickwork, so that it can dry. Copy the profile of the old barge board.'], LAID, SQUARE, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.9.4 en bijlage 4', 'section 3.9.4 and annex 4']]),
    },
    {
      id: 'leien-kil', names: ['Leien dak, open kil', 'Slate roof, open valley'], breaks: ['left', 'right'], subject: 'roof', frame: [220, 180, 1180, 720],
      text: ['Waar twee dakvlakken samenkomen ligt een metalen kilgoot met een felsrand aan beide kanten. Een loodstrook sluit de naad naar het beschot. De leien zijn langs de kil schuin gehakt en laten de goot open.', 'Where two slopes meet lies a metal valley with a welt on both sides. A strip of lead closes the joint towards the boarding. The slates are cut at an angle along the valley and leave the gutter open.'],
      parts: [
        ...old(flat('timber', 'leidakhout/kilkeper-120x210', 700, 400)),
        ...[true, false].flatMap((left) => {
          const put = besideValley(700, 400, left);
          const open = 28 * (VS / VC);
          return [
            { ...put('board', 'plaat/leibeschot-28', 0, 0, 640, { s: open }), state: 'existing' }, put('membrane', 'leilood/killood-150', open + 55, 28),
            // This section crosses the rows at an angle: each starts 172 further up and leans by 6 in 172.
            ...[[330, [250]], [502, [250, 172]], [674, [250, 250]], [846, [250, 250]], [1018, [250, 250]]].flatMap(([head, row]) => row.map((wide, k) => {
              const u = head - row.slice(0, k + 1).reduce((a, b) => a + b, 0);
              return put('cladding', `lei/schuin-${wide}`, open + u, 28 + ((head - u) * THICK) / 172, null, { tilt: degrees(THICK / 172) });
            })),
          ];
        }),
        flat('membrane', 'kilgoot/zink-300', 700, 400 + 28 / VC),
      ],
      notes: [
        ['De kilgoot is van zink, lood of koper, in stukken die 100 mm overlappen. De loodstroken ernaast zijn minstens 150 mm breed, 25 kg per m\u00b2, en liggen minstens 70 mm over de kilgoot.', 'The valley is of zinc, lead or copper, in pieces that lap by 100 mm. The lead strips beside it are at least 150 mm wide, 25 kg per m\u00b2, and lap the valley by at least 70 mm.'],
        ['Sla geen nagels door de kilgoot. De nagels van de leien zitten naast de felsrand.', 'Drive no nails through the valley. The nails of the slates sit beside the welt.'],
        ['Een gesloten kil kan ook: dan ligt onder elke rij een loodstuk van minstens 20 kg per m\u00b2 en lopen de leien tegen elkaar aan.', 'A closed valley is possible as well: a piece of lead of at least 20 kg per m\u00b2 then lies below every row, and the slates run up against each other.'],
        ['De doorsnede staat haaks op de kil. Twee daken van 40 graden lopen daar elk onder 27 graden naar de kil toe.', 'The section is square to the valley. Two roofs of 40 degrees each fall towards it at 27 degrees there.'], LAID, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.9.5 en bijlage 4', 'section 3.9.5 and annex 4']]),
    },
    {
      id: 'leien-buitenisolatie', names: ['Leien dak, van buitenaf geïsoleerd', 'Slate roof, insulated from the outside'], breaks: ['left', 'right'], subject: 'roof', frame: [100, 120, 1240, 740],
      text: ['De sporen en het oude beschot blijven in het zicht. De isolatie ligt erbovenop, met een damprem op het beschot en een dampopen folie aan de koude kant. De leien liggen op leilatten met een geventileerde ruimte eronder.', 'The rafters and the old boarding stay in sight. The insulation lies on top of them, with a vapour barrier on the boarding and a breathable membrane on the cold side. The slates lie on battens with a ventilated space below.'],
      parts: [
        ...old([250, 950].map((x) => flat('timber', 'balkdoorsnede/100x100', x, 200)), flat('board', 'plaat/leibeschot-28', 0, 300, 1340)),
        flat('insulation', 'isolatielaag/houtvezel-120', 0, 328, 1340), flat('insulation', 'isolatielaag/houtvezel-60', 0, 448, 1340), flat('foil', 'folie/dampremmend', 0, 328, 1340), flat('foil', 'folie/dampopen', 0, 508, 1340),
        ...[277, 977].map((x) => flat('cladding', 'panlat/45x22', x, 508)), flat('cladding', 'lat/leilat-28', 0, 530, 1340, { grain: 'along' }), ...layers(0, 1340, 558), ...[300, 1000].map((x) => screw('8x300', x, 530, DOWN)),
      ],
      buildUps: [line('hellend-dak', ['Hellend dak', 'Pitched roof'], [595.3, 140], [595.3, 577])],
      notes: [
        ['Isoleren van buitenaf is het best voor een leien dak. Het dak wordt er dikker van: kijk vooraf wat dat doet met de goot, de nok, de kil en de aansluiting op de buren.', 'Insulating from the outside is best for a slate roof. It makes the roof thicker: check beforehand what that does to the gutter, the ridge, the valley and the neighbouring roof.'],
        ['De damprem aan de warme kant heeft een Sd-waarde boven 10 m, de folie aan de koude kant onder 0,2 m. De naden zijn luchtdicht dicht.', 'The vapour barrier on the warm side has an Sd value above 10 m, the membrane on the cold side below 0.2 m. The joints are sealed airtight.'],
        ['Leilatten zijn minstens 28 x 52 mm en liggen op dezelfde afstand als de rijen, hier 105 mm. De isolatiedikte en de schroeven volgen uit een berekening.', 'Slate battens are at least 28 x 52 mm and lie as far apart as the rows, here 105 mm. The insulation thickness and the screws follow from a calculation.'], LAID, SQUARE, FIRST,
      ],
      basis: basis([[4010, 'paragraaf 3.4.6 en 3.10 en bijlage 6', 'sections 3.4.6 and 3.10 and annex 6']]),
    },
  ];
  return made.map(({ id, basis: source, notes, buildUps = [], ...d }, i) => ({ ...d, id: `restauratie-${id}`, place: `restauratie-${id}`, number: `R-${String(i + 1).padStart(2, '0')}`, systems: [{ system: 'monument' }], own: true, buildUps, notes: [...notes, source], source: source[0] }));
}
