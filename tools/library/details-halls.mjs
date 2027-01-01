// Details for a hall: the places of the demonstration hall, drawn for a steel portal frame. The first
// twelve are here, the later ones in details-halls-more.mjs.
// The hall is 18 m wide with frames at 6 m centres, eaves at 6 m and a roof of 6 degrees. Heights are
// those above the finished floor. In a section across the facade x = 0 is the outer face of the
// column and the outside lies to the right; in a plan the outside lies below.
// A place whose detail follows the roof or the facade has one for each: a pitched roof on purlins or a
// flat roof whose deck spans from frame to frame; and sandwich panels on rails, liner trays on the columns
// with a profiled sheet or with ventilated facade boards, or precast concrete sandwich elements.
import { MORE_PLACES, moreHalls } from './details-halls-more.mjs';

/** The name of a place where a flat roof calls for another one. */
const FLAT_NAMES = { 'nok-spant': ['Midden van de dakligger', 'Middle of the roof beam'], 'dakrand-langs': ['Dakrand van de lange gevel', 'Roof edge of the long facade'], lichtstraat: ['Lichtstraat in het dak', 'Rooflight in the roof'] };
const PLACES = [
  ['kolomvoet', 'Fundering met kolomvoet', 'Foundation with column base'], ['plint', 'Gevel op de funderingsbalk', 'Facade on the foundation beam'],
  ['knie', 'Kolom met dakligger', 'Column with roof beam'], ['nok-spant', 'Nok van het spant', 'Ridge of the frame'], ['gording', 'Dak op het spant', 'Roof on the frame'],
  ['dakrand-langs', 'Dakrand met goot', 'Eaves with gutter'], ['dakrand-kop', 'Dakrand van de kopgevel', 'Roof edge of the end wall'], ['gevel-kolom', 'Gevel tegen de kolom', 'Facade against the column'],
  ['hoek-hal', 'Hoek van de gevel', 'Corner of the facade'], ['overheaddeur', 'Overheaddeur, bovenkant', 'Overhead door, head'], ['windverband', 'Windverband op de kolom', 'Bracing on the column'], ['lichtstraat', 'Lichtstraat in de nok', 'Rooflight along the ridge'], ...MORE_PLACES,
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

/** The layers on a flat roof, from the underside of its deck. */
const [FLAT_WOOL, FLAT_FELT, FLAT_TOP] = [106, 266, 271];
/** The parapet of a flat roof stands this high above the underside of the deck. */
const PARAPET = 450;
/** A facade of liner trays: tray, insulation over its lips and the outer sheet. */
const TRAYS = 226;
/** A precast sandwich element: how far it stands from the column, and its thickness. */
const [BETON_IN, BETON] = [40, 290];
const FACADES = ['sandwich', 'binnendoos', 'gevelplaat', 'beton'];
/** Which details follow the roof and which the facade. */
const BY_ROOF = ['knie', 'nok-spant', 'gording', 'dakrand-langs', 'dakrand-kop', 'lichtstraat', 'brandwand'];
const BY_FACADE = ['kolomvoet', 'plint', 'knie', 'dakrand-langs', 'dakrand-kop', 'gevel-kolom', 'hoek-hal', 'overheaddeur', 'deur-zij', 'raam-onder', 'raam-boven', 'tussenvloer'];
/** Places that only one roof or facade has. */
const ONLY = { dakafvoer: { roof: 'plat' }, elementnaad: { facade: 'beton' }, 'hoge-plint': { facade: 'sandwich' } };

export function halls(tools) {
  return PLACES.flatMap((row, i) => (BY_ROOF.includes(row[0]) ? ['hellend', 'plat'] : [ONLY[row[0]]?.roof ?? null]).flatMap((roof) => (BY_FACADE.includes(row[0]) ? FACADES : [ONLY[row[0]]?.facade ?? null]).map((facade) => hall(tools, i, roof, facade))));
}

function hall({ flat, up, beyond, line, OVER, UNDER, PEIL, level }, i, roofKind, facadeKind) {
  const OWN = ['Eigen principedetail voor een demonstratiehal van 18 meter breed met spanten om de 6 meter. Maten zijn gangbare maten, geen berekening.', 'Own principle detail for a demonstration hall 18 metres wide with frames at 6 metre centres. Its sizes are common ones, not the outcome of a calculation.'];
  const SIZES = ['Profielen, platen, bouten, ankers, lassen en wapening zijn een voorbeeld. Ze volgen uit de berekening van de constructeur.', 'Sections, plates, bolts, anchors, welds and reinforcement are an example. They follow from the calculation of the structural engineer.'];
  const FIRE = ['Staal is hier zonder brandwerende bekleding getekend. Of die nodig is, volgt uit de eis aan de constructie en aan de afstand tot de erfgrens.', 'Steel is drawn without fire protection. Whether it is needed follows from the requirement for the structure and the distance to the plot boundary.'];
  const PANEL = ['Sandwichpanelen staan rechtop en zitten met zelfborende schroeven door en door vast op de gevelregels. Aantal en afstand volgen uit de windbelasting en de opgave van de leverancier.', 'Sandwich panels stand upright and are fixed right through to the facade rails with self-drilling screws. Their number and spacing follow from the wind load and the data of the supplier.'];
  const ROOF = ['De dakplaat overspant van gording naar gording. De isolatie ligt in twee lagen met verspringende naden en is hier als \u00e9\u00e9n laag getekend.', 'The deck spans from purlin to purlin. The insulation lies in two layers with staggered joints and is drawn here as one layer.'];
  const AIR = ['De naden van de binnenplaat van het paneel en die van de dampremmende folie zijn luchtdicht afgeplakt of gekit; vul de golven van de dakplaat bij de gevel met profielvullers.', 'The joints of the inner sheet of the panel and those of the vapour-retarding foil are taped or sealed airtight; close the ribs of the deck at the facade with profile fillers.'];
  const LAMBDA = ['De Rc-waarde telt de stalen platen en schroeven niet als koudebrug. Reken met de waarde van het gekozen product.', 'The Rc value does not count the steel sheets and screws as thermal bridges. Use the value of the product chosen.'];

  // Which hall is drawn: a flat roof or a pitched one, liner trays or sandwich panels.
  const [isFlat, boards, concrete] = [roofKind === 'plat', facadeKind === 'gevelplaat', facadeKind === 'beton'];
  const tray = facadeKind === 'binnendoos' || boards;
  const TRAY = ['Binnendozen liggen van kolom naar kolom en zitten met schroeven op de flens vast; er zijn geen gevelregels nodig. De buitenplaat staat rechtop en zit met afstandsschroeven op de lippen, door de isolatie heen. Hoogten van dozen worden per gevel ingedeeld.', 'Liner trays run level from column to column and are screwed to the flange; no facade rails are needed. The outer sheet stands upright and is fixed to the lips with spacer screws, through the insulation. The heights of the trays are set out per facade.'];
  const TRAY_AIR = ['De binnenplaat van de dozen is de luchtdichte laag: band tussen de dozen onderling en tegen de kolom. Vul de golven van de buitenplaat onder en boven af met ventilerende profielvullers.', 'The inner sheet of the trays is the airtight layer: tape between the trays and against the column. Close the ribs of the outer sheet at the foot and head with ventilating profile fillers.'];
  const TRAY_LAMBDA = ['De lippen van de binnendozen en de schroeven zijn koudebruggen, die de Rc-waarde hier niet meetelt. De echte waarde ligt duidelijk lager; reken met de opgave van de leverancier.', 'The lips of the trays and the screws are thermal bridges that the Rc value here does not count. The real value is clearly lower; use the data of the supplier.'];
  const BOARDS = ['Binnendozen liggen van kolom naar kolom en zitten op de flens vast. Op hun lippen zitten omegaprofielen, met afstandsschroeven door de isolatie en de dampopen folie heen. Daarop zitten de gevelplaten van 8 mm, met een open spouw van 27 mm erachter.', 'Liner trays run level from column to column and are fixed to the flange. Omega sections are fixed to their lips with spacer screws, through the insulation and the vapour-open foil. They carry the facade boards of 8 mm, with an open cavity of 27 mm behind them.'];
  const BOARDS_AIR = ['De binnenplaat van de dozen is de luchtdichte laag: band tussen de dozen onderling en tegen de kolom. De folie keert het water dat door de open naden komt. Houd de spouw onder en boven open, met een rooster tegen ongedierte.', 'The inner sheet of the trays is the airtight layer: tape between the trays and against the column. The foil stops the water that passes the open joints. Keep the cavity open at the foot and head, with a grille against vermin.'];
  const ELEMENT = ['Het element heeft een buitenblad van 70 mm, 120 mm PIR en een binnenblad van 100 mm. Het overspant van kolom naar kolom en staat op het element eronder. Dikte, wapening en hijspunten horen bij de berekening van de leverancier.', 'The element has an outer leaf of 70 mm, 120 mm of PIR and an inner leaf of 100 mm. It spans from column to column and stands on the element below. Thickness, reinforcement and lifting points belong to the calculation of the supplier.'];
  const ELEMENT_AIR = ['De naden zijn 20 mm. Kit op rugvulling buiten keert het water, kit of band binnen maakt de naad luchtdicht.', 'The joints are 20 mm. Sealant on a backing rod keeps the water out on the outside; sealant or tape on the inside makes the joint airtight.'];
  const ELEMENT_LAMBDA = ['Langs randen en openingen is het beton dicht, met alleen 20 mm isolatie achter het buitenblad. De Rc-waarde geldt voor het vlak ertussen; reken de randen en de koppelankers apart mee.', 'Along edges and openings the concrete is solid, with only 20 mm of insulation behind the outer leaf. The Rc value holds for the field between; count the edges and the connectors apart.'];
  const FLAT_ROOF = ['De dakplaat van 106 mm overspant 6 meter, van ligger naar ligger, zonder gordingen. Plaatdikte en bevestiging volgen uit de berekening. De isolatie ligt in twee lagen met verspringende naden en is hier als \u00e9\u00e9n laag getekend.', 'The deck of 106 mm spans 6 metres, from beam to beam, without purlins. Sheet thickness and fixing follow from the calculation. The insulation lies in two layers with staggered joints and is drawn here as one layer.'];
  const AIR_FLAT = ['De naden van de dampremmende folie zijn luchtdicht afgeplakt; bij de gevel sluit de folie op de binnenplaat aan.', 'The joints of the vapour-retarding foil are taped airtight; at the facade the foil is joined to the inner sheet.'];
  const FALLS = ['Een plat dak heeft afschot nodig, door afschotisolatie of door de liggers onder een kleine helling te leggen; hier is het vlak getekend. Maak naast de afvoeren noodoverlopen en laat de constructeur wateraccumulatie narekenen.', 'A flat roof needs a fall, by tapered insulation or by setting the beams to a slight slope; it is drawn level here. Provide emergency overflows beside the outlets and have the engineer check for ponding.'];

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
  const wall = (y) => line('gevel', FACADE, [tray ? 0 : concrete ? 30 : 100, y], [concrete ? BETON_IN + BETON + 1 : tray ? TRAYS : 251, y]);
  /** A precast element standing in the facade: `v` and `k` are the solid concrete at its foot and head. */
  const element = (y, L, values = {}, x = BETON_IN) => up('structure', 'betonsandwich/s-70-120-100', x, y, L, { values: { L: mm(L), ...values } });
  const cast = (x0, x1, y0, y1, more) => flat('structure', 'aangieting/beton', x0, y0, null, { values: { L: x1 - x0, d: y1 - y0 }, ...more });
  const sand = (x0, x1, y0, y1) => flat('ground', 'aanvulling/zand', x0, y0, null, { values: { L: x1 - x0, d: y1 - y0 } });
  const bolts = (x, ys, size = 'm20x70', head = 13) => ys.map((y) => flat('connector', `schroef/bout-${size}`, x - head, y, null, { mark: [`2x${ys.length} bouten M20-8.8`, `2x${ys.length} bolts M20-8.8`] }));

  /** Liner trays upright in section: whole trays from `from` to at most `to`, or down from `to`; the outer sheet runs from `foot` to `head`. */
  const trays = (x, first, count, foot, head) => [
    ...Array.from({ length: count }, (_, i) => first + i * 600).flatMap((y) => [flat('cladding', 'binnendoos/b600x130', x, y), up('insulation', 'isolatielaag/steenwol-130', x + 1, y + 1, 597)]),
    up('insulation', 'isolatielaag/steenwol-60', x + 131, foot, head - foot), up('cladding', 'gevelplaat/langs-35', x + 191, foot, head - foot),
    ...Array.from({ length: count }, (_, i) => first + i * 600 + 590).filter((y) => y > foot && y < head).map((y) => flat('cladding', 'schroef/afstandsschroef-6x100', x + 193, y, null, { rotation: 180 })),
  ];
  const X_IN = concrete ? BETON_IN : tray ? 0 : 120;
  /** The outer face of the facade, and its thickness. */
  const X_OUT = concrete ? BETON_IN + BETON : tray ? TRAYS : 250;
  const THICK = X_OUT - X_IN;
  const FACADE_NOTES = concrete ? [ELEMENT, ELEMENT_AIR, ELEMENT_LAMBDA] : boards ? [BOARDS, BOARDS_AIR, TRAY_LAMBDA] : tray ? [TRAY, TRAY_AIR, TRAY_LAMBDA] : [PANEL, AIR, LAMBDA];
  /** The layers of a flat roof from x0 to x1, on a deck whose underside lies at EAVES. */
  const levelRoof = (x0, x1) => [flat('foil', 'folie/dampremmend', x0, EAVES + 105.8, x1 - x0), flat('insulation', 'isolatielaag/pir-160', x0, EAVES + FLAT_WOOL, x1 - x0), flat('membrane', 'strook/bitumen-5', x0, EAVES + FLAT_FELT, x1 - x0)];
  /** A deck cut across its ribs that ends just before x, with its last trough there. */
  const ribs = (x) => flat('structure', 'dakplaatgolf/dwars-106', x - 10, EAVES, null, { mirror: true });
  const roofScrew = (x) => flat('cladding', 'schroef/dakschroef-5x200', x, EAVES + FLAT_TOP - 1, null, { rotation: 270 });
  /** The parapet on a facade whose inner face lies at x: roofing up its inside, board and capping on top. */
  const crown = (x, thick, foot, top) => [
    up('membrane', 'strook/bitumen-5', x - 5, foot, top - foot), flat('board', 'plaat/multiplex-18', x - 5, top + 0.2, thick + 10), flat('membrane', 'strook/bitumen-5', x - 8, top + 18.2, thick + 16), flat('cladding', 'muurafdekking/aluminium-60', x - 15, top - 33, thick + 30),
  ];
  /** The long facade up to the parapet of a flat roof. */
  const flatEdge = (from, foot) => {
    const top = EAVES + PARAPET;
    return [
      ribs(X_IN), flat('structure', 'hoeklijn/100x100x10', X_IN, EAVES, null, { rotation: 180, mark: ['randhoeklijn 100x100x10', 'edge angle 100x100x10'] }), ...levelRoof(from, X_IN),
      ...(concrete ? [element(foot, top - foot, { k: 100 })] : tray ? trays(0, top - 600 * Math.ceil((top - foot) / 600), Math.ceil((top - foot) / 600), foot, top) : [rail(5800), panel(foot, top - foot), fixing(5835), fixing(5950)]), ...crown(X_IN, THICK, EAVES + FLAT_TOP, top),
    ];
  };

  /** The edge of the roof on the long facade: eaves rail, panel, edge timber, roof and gutter. */
  const eaves = (from, foot) => {
    const roof = slope(0, EAVES);
    const back = tray ? 25 : concrete ? -80 : 0;
    const count = Math.ceil((5964 - foot) / 600);
    return {
      roof,
      parts: [
        ...(concrete ? [element(foot, 5953 - foot, { k: 100 }), flat('insulation', 'isolatiewig/elementkop-290', 40, 5953), flat('structure', 'hoeklijn/100x100x10', 40, 5985, null, { rotation: 180, mark: ['randhoeklijn 100x100x10', 'edge angle 100x100x10'] })] : tray ? trays(0, 5964 - 600 * count, count, foot, 5964) : [rail(5914), panel(foot, 5962 - foot)]), roof.put('membrane', 'strook/afdichtband-10', X_IN + 1, -10, concrete ? 290 : tray ? 225 : 130),
        ...roof.layers(from, 262 - back, { end: 200 - back, top: 262 - back }), roof.put('timber', 'houten-deel/60x160', 201 - back, WOOL), roof.put('cladding', 'zetwerk/druiprand-hal', 186 - back, FELT + 5),
        flat('cladding', 'dakgoot/bak-hal-200x170', 284 - back, concrete ? 5937 : 5945), ...(tray || concrete ? [] : [fixing(5950)]), roof.purlin(-150),
      ],
    };
  };
  /** The foot of the facade between two frames, on concrete whose top lies at -380. */
  const plinth = () => (concrete ? [flat('membrane', 'strook/mortel-30', 40, -380, BETON), element(-350, 1430, { v: 100 }), up('insulation', 'isolatielaag/eps-20', 20, -350, 350)] : [
    flat('membrane', 'strook/mortel-30', 40, -380, 270), up('cladding', 'betonplint/plint-270', 40, -350, 700),
    ...(tray ? [flat('insulation', 'isolatielaag/pir-20', 20, 350, 170), flat('cladding', 'zetwerk/lekdorpel-binnendoos', 189, 370), up('insulation', 'isolatielaag/eps-20', 20, -350, 700)] : [flat('connector', 'hoeklijn/80x80x8', 120, 350, null, { mirror: true }),
      flat('connector', 'schroef/betonschroef-10x100', 78, 358, null, { rotation: 270 }), flat('insulation', 'isolatielaag/pir-20', 121, 350, 114), flat('cladding', 'zetwerk/lekdorpel-hal', 120, 370), up('insulation', 'isolatielaag/eps-20', 20, -350, 350)]),
  ]);
  /** The first metre of the facade on its plinth. */
  const start = () => (concrete ? [] : tray ? trays(0, 372, 2, 390, 1080) : [panel(380, 700)]);
  const GROUND = -70;
  /** The outer face of the facade at the ground. */
  const FOOT = concrete ? X_OUT : 310;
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

  const LIGHT = [['De opstand is minstens 150 mm hoger dan de dakbedekking. Kies een lichtstraat die doorvalveilig is, of leg er een net onder.', 'The upstand stands at least 150 mm above the roofing. Choose a rooflight that resists a person falling through, or put a net below it.'], ['Condens aan de binnenkant loopt via het voetprofiel naar buiten. Plaat, profiel en tussenspanten geeft de leverancier.', 'Condensation on the inside drains outwards through the base profile. The supplier gives sheet, profile and glazing bars.'], ['Rook- en warmteafvoer kan in de lichtstraat komen; dat hoort bij het brandveiligheidsplan.', 'Smoke and heat vents can be placed in the rooflight; that belongs to the fire safety plan.']];

  /** How much further out the door and its gear stand against a concrete element. */
  const DOOR = concrete ? BETON_IN : 0;
  const steel = {
    ...moreHalls({ flat, up, beyond, line, level, OVER, UNDER, PEIL, mm, rail, panel, fixing, trays, element, wall, cast, sand, paving, floor, mesh, dots, bolts, levelRoof, roofScrew, eavesAt: EAVES, tan: TAN, X_IN, X_OUT, DOOR, FACADE, tray, boards, concrete, isFlat, FACADE_NOTES, FROST, SLAB, FIRE, FLAT_ROOF, FALLS, AIR_FLAT, LAMBDA, ROOF, ELEMENT, ELEMENT_AIR, ELEMENT_LAMBDA, PANEL, AIR }),
    kolomvoet: () => {
      const [L, R] = [-1400, 900];
      return {
        scale: 10, breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-1250, -1320, 750, 700],
        text: concrete ? ['De kolom staat met een voetplaat en vier ankers op de poer, onder de vloer. De poer loopt aan de buitenkant door onder het gevelelement van beton.', 'The column stands on the pad with a base plate and four anchors, below the floor. The pad runs on outside below the concrete facade element.'] : ['De kolom staat met een voetplaat en vier ankers op de poer, onder de vloer. De poer loopt aan de buitenkant door onder de betonplint.', 'The column stands on the pad with a base plate and four anchors, below the floor. The pad runs on outside below the concrete plinth.'],
        parts: [
          sand(L, R, -1450, -1200), sand(L, -945, -1200, -380), sand(-945, -450, -800, -380), sand(655, R, -1200, GROUND), sand(410, 655, -800, GROUND), sand(FOOT, 410, -380, GROUND), sand(L, -325, -380, -350), paving(FOOT, R),
          ...pad(-450, 860, -145), ...floor(L, -290), ...mesh(L, -290), cast(0, 20, -350, 0), ...plinth(), ...start(), flat('membrane', 'strook/mortel-30', -325, -380, 360), flat('structure', 'staalligger/plaat-20', -325, -350, 360, { mark: ['voetplaat 20 mm', 'base plate 20 mm'] }),
          up('structure', 'staalligger/flens-14', -14, -330, 1400), up('structure', 'staalligger/hea300-lijf', -276, -330, 1400), up('structure', 'staalligger/flens-14', -290, -330, 1400), ...anchors(-220, -70),
        ],
        levels: [PEIL('betonlaag-1'), UNDER('staalligger-1', 'voetplaat', 'base plate'), OVER('poer-1', 'poer', 'pad'), UNDER('poer-2', 'fundering', 'foundation')],
        sizes: [{ along: 'x', at: -1290, stops: [-945, -450, 410, 655], group: 'structure' }, { along: 'y', at: -1010, stops: [-1200, -800, -380], group: 'structure' }],
        buildUps: [line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [-700, 20], [-700, -350])],
        notes: [['Stel de kolom op moeren of stelplaatjes en sabel de voetplaat daarna onder met krimpvrije mortel. Stort de vloer pas als de kolom vaststaat.', 'Level the column on nuts or shims and then pack the base plate with non-shrink mortar. Cast the floor only when the column is fixed.'], FROST, SLAB, ...FACADE_NOTES.slice(tray || concrete ? 0 : 2)],
      };
    },
    plint: () => {
      const [L, R] = [-1000, 900];
      return {
        breaks: ['left', 'right', 'top'], subject: 'foundation', frame: [-600, -1070, 560, 640],
        text: concrete ? ['Tussen de poeren draagt een funderingsbalk het gevelelement van beton. Het element begint onder het maaiveld; een aparte plint is niet nodig.', 'Between the pads a foundation beam carries the concrete facade element. The element starts below ground level; a separate plinth is not needed.'] : ['Tussen de poeren draagt een funderingsbalk de ge\u00efsoleerde betonplint. De plint vangt stoten en vocht op; daarboven begint de gevel.', 'Between the pads a foundation beam carries the insulated concrete plinth. The plinth takes knocks and damp; the facade starts above it.'],
        parts: [
          sand(L, R, -1200, -980), sand(L, -40, -980, -380), sand(410, R, -980, GROUND), sand(FOOT, 410, -380, GROUND), sand(L, 40, -380, -350), paving(FOOT, R),
          flat('structure', 'funderingsbalk/450x600', -40, -980), ...floor(L, 20), ...mesh(L, 20), ...plinth(), ...start(),
          flat('rebar', 'beugel/8-380x530', -5, -945, null, { mark: ['bgls \u00d88-200', 'links \u00d88-200'] }), ...[-929, -431].flatMap((y) => dots([11, 185, 359], y, 16, '3\u00d816')),
        ],
        levels: [PEIL('betonlaag-1'), ...(concrete ? [] : [OVER('betonplint-1', 'plint', 'plinth')]), OVER('funderingsbalk-1', 'funderingsbalk', 'foundation beam'), UNDER('funderingsbalk-1', 'funderingsbalk', 'foundation beam')],
        sizes: [{ along: 'x', at: -1060, stops: [-40, 410], group: 'rebar' }, { along: 'y', at: -100, stops: [-980, -380], group: 'rebar' }],
        buildUps: [wall(560), ...(concrete ? [] : [line('gevel-plint', ['Betonplint', 'Concrete plinth'], [30, 180], [311, 180])]), line('begane-grondvloer', ['Begane grondvloer', 'Ground floor'], [-350, 20], [-350, -350])],
        notes: [...(concrete ? [['Het element staat op stelblokjes en is daarna ondersabeld. De voet is dicht beton: die vangt stoten en vocht op en verdeelt de last van de elementen erboven.', 'The element stands on setting blocks and is then packed. Its foot is solid concrete: it takes knocks and damp and spreads the load of the elements above.']] : [['De plint staat op stelblokjes en is daarna ondersabeld. Zij is met ankers aan de kolommen gekoppeld; die zijn hier niet te zien.', 'The plinth stands on setting blocks and is then packed. Anchors tie it to the columns; they do not show here.'], ['De waterslag heeft afschot naar buiten en een druiprand. Kit of band houdt de naad onder de gevel luchtdicht.', 'The flashing slopes outwards and has a drip. Sealant or tape keeps the joint below the facade airtight.']]), FROST, SLAB, ...FACADE_NOTES.filter((n) => n !== AIR)],
      };
    },
    knie: () => {
      const KNEE = [['De kopplaat op de kolom en het schot onderin brengen de krachten uit de bovenflens en de vute over. Lassen zijn niet getekend.', 'The cap plate and the lower stiffener in the column take the forces from the top flange and the haunch. Welds are not drawn.'], tray || concrete ? ['Een kniesteun naar de binnenflens steunt de ligger en de kolom tegen kip; hij is hier niet getekend.', 'A fly brace to the inner flange holds beam and column against lateral buckling; it is not drawn here.'] : ['Een kniesteun van de gording of gevelregel naar de binnenflens steunt de ligger en de kolom tegen kip; hij is hier niet getekend.', 'A fly brace from the purlin or rail to the inner flange holds beam and column against lateral buckling; it is not drawn here.']];
      if (isFlat) {
        const low = EAVES - IPE;
        return {
          scale: 10, breaks: ['left', 'bottom'], subject: 'frame', frame: [-1400, 4650, 560, 6600],
          text: ['De momentvaste knoop van het spant met een vlakke ligger. De dakplaat ligt direct op de ligger; de gevel loopt door tot boven het dak.', 'The rigid joint of the frame with a level beam. The deck lies directly on the beam; the facade runs on above the roof.'],
          parts: [
            up('structure', 'staalligger/flens-14', -14, 4300, 1680), up('structure', 'staalligger/hea300-lijf', -276, 4300, 1680), up('structure', 'staalligger/flens-14', -290, 4300, 1680), flat('structure', 'staalligger/plaat-20', -290, EAVES - 20, 290, { mark: ['kopplaat kolom 20 mm', 'cap plate 20 mm'] }),
            up('structure', 'staalligger/plaat-20', -310, low - 445, 890, { mark: ['kopplaat 20 mm', 'end plate 20 mm'] }), flat('structure', 'dakligger/ipe450', -2100, low, 1790), flat('structure', 'vute/ipe450-1500x420-vlak', -310, low, null, { mirror: true }),
            flat('structure', 'staalligger/schot-12', -276, low - 418, 262), ...bolts(-310, [low - 379, low - 109, low + 261, low + 371]), ...flatEdge(-1700, 4300).filter((p) => p.ref !== 'hoeklijn/100x100x10' || !tray), ...(tray || concrete ? [] : [rail(4800), fixing(4835)]),
          ],
          buildUps: [], notes: [...KNEE, FLAT_ROOF, FALLS, ...FACADE_NOTES.slice(0, 1), FIRE],
        };
      }
      const { roof, parts } = eaves(-1700, 4300);
      const plate = mm(under(310) - 445);
      return {
        scale: 10, breaks: ['left', 'bottom'], subject: 'frame', frame: [-1400, 4650, concrete ? 620 : 560, 6480],
        text: ['De momentvaste knoop van het spant. De ligger is met een kopplaat en bouten aan de kolom verbonden; een vute vergroot de hefboomsarm.', 'The rigid joint of the frame. The beam is connected to the column with an end plate and bolts; a haunch gives the bolts more lever arm.'],
        parts: [
          flat('structure', 'spantkolom/hea300', 0, 4300, mm(EAVES - PURLIN / COS - 4300), { mirror: true }), up('structure', 'staalligger/plaat-20', -310, plate, 890, { mark: ['kopplaat 20 mm', 'end plate 20 mm'] }), beam(310, 2100), flat('structure', 'vute/ipe450-1500x420', -310, mm(under(310)), null, { mirror: true }),
          flat('structure', 'staalligger/schot-12', -276, mm(under(310) - 418), 262), ...bolts(-310, [5000, 5270, 5640, 5750]), ...parts, ...(tray || concrete ? [] : [rail(4800), fixing(4835)]), ...roof.cleat(-150), roof.purlin(-1350), ...roof.cleat(-1350),
        ],
        buildUps: [], notes: [...KNEE, ROOF, ...FACADE_NOTES.slice(0, 1), FIRE],
      };
    },
    'nok-spant': () => {
      if (isFlat) {
        const low = EAVES - IPE;
        return {
          scale: 10, breaks: ['left', 'right'], subject: 'frame', frame: [-900, 5330, 900, 6400],
          text: ['De dakligger bestaat uit twee delen, die in het midden met kopplaten tegen elkaar komen. De plaat steekt onder de ligger uit, waar de trek zit.', 'The roof beam is made in two parts, which meet in the middle with end plates. The plate stands out below the beam, where the tension is.'],
          parts: [
            flat('structure', 'dakligger/ipe450', -1220, low, 1200), flat('structure', 'dakligger/ipe450', 20, low, 1200), ...[-20, 0].map((x) => up('structure', 'staalligger/plaat-20', x, low - 100, 550, { mark: ['2x kopplaat 20 mm', '2x end plate 20 mm'] })),
            ...bolts(-20, [low - 55, low + 70, low + 370], 'm20x75'), ribs(1232), ...levelRoof(-1200, 1200), ...[327, -423].map((x) => roofScrew(x)),
          ],
          buildUps: [line('dak', ['Dak', 'Roof'], [600, 6000], [600, 6272])],
          notes: [['De stuik mag ook op een andere plek zitten, bijvoorbeeld waar het moment klein is. Dat bepaalt de constructeur samen met het vervoer.', 'The splice can also lie elsewhere, for example where the moment is small. The engineer decides that together with the transport.'], FLAT_ROOF, FALLS, LAMBDA, FIRE],
        };
      }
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
      if (isFlat) return {
        breaks: ['left', 'right'], subject: 'roof', frame: [-500, 5480, 500, 6400],
        text: ['Doorsnede in de lengte van de hal, over een spant. De dakplaat ligt direct op de bovenflens van de ligger; gordingen zijn er niet.', 'Section along the hall, over a frame. The deck lies directly on the top flange of the beam; there are no purlins.'],
        parts: [
          flat('structure', 'staalprofiel/ipe450', -95, EAVES - IPE), flat('structure', 'dakplaat/langs-106', -800, EAVES, 798), flat('structure', 'dakplaat/langs-106', 2, EAVES, 798), ...levelRoof(-800, 800),
          ...[-50, 50].map((x) => flat('connector', 'schroef/plaatschroef-6x30', x, EAVES + 1, null, { rotation: 270, mark: ['schroef of schietnagel, elk dal', 'screw or shot pin, every trough'] })), roofScrew(-250), roofScrew(250),
        ],
        levels: [{ ...level('top', 'staalprofiel-1', 'bk. ligger', 'top of beam', { datum: true }) }, OVER('strook-1', 'dakbedekking', 'roofing')], datumAt: EAVES,
        buildUps: [line('dak', ['Dak', 'Roof'], [350, 6000], [350, 6272])],
        notes: [['De dakplaten komen op de ligger bij elkaar. Een doorgaande plaat over twee vakken buigt minder door; de platen overlappen dan of liggen verspringend.', 'The decks meet on the beam. A sheet that runs on over two bays deflects less; the sheets then overlap or lie staggered.'], ['De dakplaat steunt de bovenflens tegen kip als zij in elk dal vastzit. Schijfwerking van het dak alleen als de constructeur daarop rekent.', 'The deck holds the top flange against lateral buckling when it is fixed in every trough. Count on diaphragm action of the roof only if the engineer does.'], FLAT_ROOF, FALLS, AIR_FLAT, LAMBDA, FIRE],
      };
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
      if (isFlat) return {
        breaks: ['left', 'bottom'], subject: 'roof', frame: [-620, 5480, 560, 6560],
        text: ['De gevel loopt door tot boven het dak en vormt de dakrand. Het water gaat naar afvoeren in het dakvlak; een goot aan de buitenkant is er niet.', 'The facade runs on above the roof and forms its edge. The water goes to outlets in the roof; there is no gutter on the outside.'],
        parts: [...flatEdge(-900, 5000), roofScrew(X_IN - 155)],
        levels: [{ ...level('bottom', 'dakplaatgolf-1', 'ok. dakplaat', 'u/s deck', { datum: true }) }, OVER('strook-1', 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')], datumAt: EAVES,
        buildUps: [wall(5640), line('dak', ['Dak', 'Roof'], [X_IN - 400, 6000], [X_IN - 400, 6272])],
        notes: [['De randhoeklijn steunt de laatste golf van de dakplaat en verbindt haar met de gevel. Zij loopt van spant naar spant.', 'The edge angle supports the last rib of the deck and ties it to the facade. It runs from frame to frame.'], ['De dakbedekking loopt tegen de gevel op tot onder de dakrandkap, minstens 120 mm boven het dakvlak.', 'The roofing runs up the facade to below the capping, at least 120 mm above the roof.'], FLAT_ROOF, FALLS, ...FACADE_NOTES],
      };
      const { roof, parts } = eaves(-900, 5000);
      return {
        breaks: ['left', 'bottom'], subject: 'roof', frame: [-620, 5480, concrete ? 620 : 560, 6330],
        text: ['Het dak loopt over de gevel heen en watert af in een goot aan de buitenkant. Lekt de goot, dan blijft het water buiten.', 'The roof runs over the facade and drains into a gutter on the outside. If the gutter leaks, the water stays outside.'],
        parts: [...parts, roof.screw(-120)], behind: [],
        levels: [{ ...level('bottom', 'dakgoot-1', 'ok. goot', 'u/s gutter', { datum: true }) }], datumAt: concrete ? 5937 : 5945,
        buildUps: [wall(5640), line('hellend-dak', ['Dak', 'Roof'], [-400, 6030], [-400 + 240 * SIN, 6030 + 240 * COS])],
        notes: [['De goot hangt aan beugels in de randregel en heeft afschot naar de afvoeren. Reken de goot en de afvoeren uit op de neerslag van het hele dakvlak.', 'The gutter hangs on brackets in the edge timber and falls to the outlets. Size the gutter and outlets for the rain on the whole roof.'], ['De randregel is verduurzaamd hout en sluit de isolatie op. ' + (concrete ? 'De randhoeklijn op het gevelelement steunt de rand van de dakplaat.' : tray ? 'De bovenste binnendoos steunt de rand van de dakplaat.' : 'De bovenste gevelregel steunt het paneel en de rand van de dakplaat.'), 'The edge timber is treated and holds the insulation. ' + (concrete ? 'The edge angle on the facade element supports the edge of the deck.' : tray ? 'The top liner tray supports the edge of the deck.' : 'The top facade rail supports the panel and the edge of the deck.')], ROOF, ...FACADE_NOTES],
      };
    },
    'dakrand-kop': () => {
      const Y = isFlat ? EAVES : Math.round(EAVES + 5500 * TAN);
      // The end wall stands 150 mm from the centre of the last frame, plus the depth of its rails.
      const X = concrete ? 150 + BETON_IN : tray ? 150 : 270;
      const top = Y + (isFlat ? PARAPET : 380);
      const felt = Y + (isFlat ? FLAT_FELT : 195.2);
      return {
        breaks: ['left', 'bottom'], subject: 'roof', frame: [-620, Y - 720, 560, top + 140],
        text: isFlat ? ['Doorsnede in de lengte van de hal. De dakplaat steekt over het laatste spant uit tot aan de kopgevel, die doorloopt tot boven het dak.', 'Section along the hall. The deck reaches over the last frame up to the end wall, which runs on above the roof.']
          : ['Doorsnede in de lengte van de hal. De gevel loopt door tot boven het dak; de gordingen steken over het laatste spant uit tot aan de gevel.', 'Section along the hall. The facade runs on above the roof; the purlins reach over the last frame up to the facade.'],
        parts: [
          flat('structure', 'staalprofiel/ipe450', -95, Y - (isFlat ? 0 : PURLIN) - IPE), ...(isFlat ? [] : [flat('structure', 'gordinglengte/c200', -900, Y - PURLIN, X + 790)]), ...(tray || concrete ? [] : [flat('structure', 'gording/c120x70', 150, Y - 480, null, { rotation: 270 })]), ...(isFlat && tray ? [] : [flat('connector', 'hoeklijn/100x100x10', X, Y, null, { rotation: 180 })]),
          ...(concrete ? [element(Y - 1000, top - Y + 1000, { k: 100 }, X)] : tray ? trays(X, top - 1800, 3, Y - 1000, top) : [panel(Y - 1000, top - Y + 1000, X), ...[Y - 515, Y - 50].map((y) => flat('cladding', 'schroef/gevelschroef-6x160', 401, y, null, { rotation: 180 }))]),
          ...(isFlat ? [flat('structure', 'dakplaat/langs-106', -900, Y, X + 900), ...levelRoof(-900, X), ...[-50, 50].map((x) => flat('connector', 'schroef/plaatschroef-6x30', x, Y + 1, null, { rotation: 270, mark: ['schroef of schietnagel, elk dal', 'screw or shot pin, every trough'] }))]
            : [flat('structure', 'dakplaatgolf/dwars-35', X - 1454, Y), flat('foil', 'folie/dampremmend', -900, Y + 35, X + 900), flat('insulation', 'isolatielaag/pir-160', -900, Y + 35.2, X + 900), flat('membrane', 'strook/bitumen-5', -900, felt, X + 900)]),
          ...crown(X, THICK, felt + 5, top), flat('cladding', 'schroef/dakschroef-5x200', X - 462, felt + 4, null, { rotation: 270 }),
        ],
        levels: [{ ...(isFlat ? level('top', 'staalprofiel-1', 'bk. ligger', 'top of beam', { datum: true }) : level('top', 'gordinglengte-1', 'bk. gording', 'top of purlin', { datum: true })) }, OVER('strook-1', 'dakbedekking', 'roofing'), OVER('muurafdekking-1', 'dakrand', 'roof edge')], datumAt: Y,
        buildUps: [line('gevel', FACADE, [tray ? X : concrete ? X - 10 : 250, Y - 250], [X + THICK + (tray ? 0 : 1), Y - 250]), line('dak', ['Dak', 'Roof'], [-450, Y], [-450, felt + 6])],
        notes: [...(isFlat ? [] : [['De hoogtematen gelden voor een plek op 5,5 meter uit de lange gevel; de dakrand loopt met de helling mee.', 'The levels hold for a place 5.5 metres from the long facade; the roof edge follows the slope.']]), concrete ? ['De elementen van de kopgevel zitten vast aan de kolommen van de kopgevel, die boven tegen het laatste spant steunen. Die kolommen liggen buiten deze doorsnede.', 'The elements of the end wall are fixed to the columns of the end wall, which lean against the last frame at the top. Those columns lie outside this section.'] : tray ? ['De kolommen van de kopgevel dragen de binnendozen en steunen boven tegen het laatste spant. Ze liggen buiten deze doorsnede.', 'The columns of the end wall carry the liner trays and lean against the last frame at the top. They lie outside this section.'] : ['De kolommen van de kopgevel dragen de gevelregels en steunen boven tegen het laatste spant. Ze liggen buiten deze doorsnede.', 'The columns of the end wall carry the rails and lean against the last frame at the top. They lie outside this section.'], ...(isFlat ? [FLAT_ROOF, FALLS] : [ROOF]), ...FACADE_NOTES],
      };
    },
    'gevel-kolom': () => (concrete ? {
      plane: 'horizontal', breaks: ['left', 'right'], subject: 'facade', frame: [-560, -400, 560, 380],
      text: ['Horizontale doorsnede ter hoogte van de verankering. Twee elementen komen voor de kolom bij elkaar; klemplaten grijpen achter de flens.', 'Horizontal section at the level of the fixings. Two elements meet in front of the column; clamping plates grip behind the flange.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('structure', 'betonsandwich/s-70-120-100', -800, -330, 790, { values: { L: 790, k: 100 } }), flat('structure', 'betonsandwich/s-70-120-100', 10, -330, 790, { values: { L: 790, v: 100 } }),
        flat('membrane', 'kitvoeg/20', 10, -330, null, { rotation: 90 }), ...[-10, 0].map((x) => up('membrane', 'strook/afdichtband-10', x, -80, 40)), up('insulation', 'isolatielaag/pir-20', -10, -290, 210),
        flat('connector', 'elementanker/klemplaat-m16', 185, -40), flat('connector', 'elementanker/klemplaat-m16', -185, -40, null, { mirror: true }),
      ],
      buildUps: [line('gevel', FACADE, [430, -30], [430, -331])],
      notes: [['De klemplaat houdt het element tegen de kolom, maar laat het in zijn vlak schuiven als het door warmte langer wordt. Het gewicht gaat via de elementen naar de fundering.', 'The clamping plate holds the element against the column but lets it slide in its own plane when it lengthens with heat. The weight goes through the elements to the foundation.'], ...FACADE_NOTES, FIRE],
    } : tray ? {
      plane: 'horizontal', breaks: ['left', 'right'], subject: 'facade', frame: [-560, -320, 560, 380],
      text: ['Horizontale doorsnede halverwege een binnendoos. De dozen komen op de kolom bij elkaar en zitten daar op de flens vast.', 'Horizontal section halfway up a liner tray. The trays meet on the column and are fixed to its flange there.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('cladding', 'binnendoosplaat/langs-1', -700, -1, 698), flat('cladding', 'binnendoosplaat/langs-1', 2, -1, 698), flat('insulation', 'isolatielaag/steenwol-130', -700, -131, 1400), flat('insulation', 'isolatielaag/steenwol-60', -700, -191, 1400), flat('cladding', 'gevelplaatgolf/dwars-35', -712, -226),
        ...[-90, -40, 40, 90].map((x) => flat('connector', 'schroef/plaatschroef-6x30', x, -1, null, { rotation: 90, mark: ['zelfborende schroeven 6x30', 'self-drilling screws 6x30'] })),
      ],
      buildUps: [line('gevel', FACADE, [430, 0], [430, -TRAYS])],
      notes: [['De binnendozen schrankt men niet: de naden liggen boven elkaar op de kolom, met een afdichtband eronder.', 'The liner trays are not staggered: their joints lie above each other on the column, on a sealing tape.'], ['De binnendoos steunt de kolom in de richting van de gevel. Of zij ook stabiliteit geeft, bepaalt de constructeur.', 'The liner tray supports the column in the plane of the facade. Whether it also gives stability is for the engineer to decide.'], ...FACADE_NOTES, FIRE],
    } : {
      plane: 'horizontal', breaks: ['left', 'right'], subject: 'facade', frame: [-560, -330, 560, 380],
      text: ['Horizontale doorsnede ter hoogte van een gevelregel. De regel loopt voor de kolom langs en houdt het paneel vrij van het staal van het spant.', 'Horizontal section at the level of a facade rail. The rail runs past the column and keeps the panel clear of the steel of the frame.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('structure', 'gordinglengte/c120', -700, -120, 1400), flat('cladding', 'sandwichpaneel/gevel-130', -700, -250, 875), up('membrane', 'strook/afdichtband-10', 175, -250, 130), flat('cladding', 'sandwichpaneel/gevel-130', 185, -250, 515),
        ...[-90, 90].map((x) => flat('connector', 'schroef/bout-m16x50', x, -12.9, null, { rotation: 90, mark: ['2x bout M16', '2x bolt M16'] })), ...[-325, 75, 285].map((x) => flat('cladding', 'schroef/gevelschroef-6x160', x, -251, null, { rotation: 90 })),
      ],
      buildUps: [line('gevel', FACADE, [430, -120], [430, -251])],
      notes: [['Panelen hebben in werkelijkheid een messing en groef met band; de naad is hier vereenvoudigd getekend.', 'In reality panels have a tongue and groove with tape; the joint is simplified here.'], ['Laat de gevelregel op een kolom kunnen schuiven bij een lange gevel, zodat hij door warmte kan uitzetten.', 'Let the rail slide on a column in a long facade, so that it can expand when it warms up.'], PANEL, AIR, LAMBDA, FIRE],
    }),
    'hoek-hal': () => (concrete ? {
      plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', frame: [-580, -420, 560, 620],
      text: ['Horizontale doorsnede over de hoek van de lange gevel en de kopgevel. Alleen het buitenblad van het kopgevelelement loopt door tot de hoek; zo sluit de isolatie bijna aan.', 'Horizontal section through the corner of the long facade and the end wall. Only the outer leaf of the end wall element runs on to the corner, so that the insulation almost meets.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('connector', 'hoeklijn/100x100x10', -150, 14, null, { mark: ['hoekstaal 100x100x10 op de kolom', 'angle 100x100x10 on the column'] }),
        flat('structure', 'betonsandwich/s-70-120-100', -390, -330, 1300), flat('structure', 'betonsandwich/s-70-120-100', -480, -20, null, { values: { L: 1200, t: 310 }, rotation: 270, mirror: true }),
        up('insulation', 'isolatielaag/pir-20', -410, -290, 250), flat('insulation', 'isolatielaag/pir-20', -410, -40, 186), flat('membrane', 'kitvoeg/20', -390, -330, null, { rotation: 90 }), flat('membrane', 'kitvoeg/20', -190, -20, null, { rotation: 180 }),
        flat('connector', 'elementanker/klemplaat-m16', 185, -40), flat('connector', 'elementanker/bout-m16', -190, 75, null, { rotation: 270 }),
      ],
      buildUps: [line('gevel', FACADE, [400, -30], [400, -331]), line('gevel-kop', ['Kopgevel', 'End wall'], [-180, 480], [-481, 480])],
      notes: [['Een hoekstaal tussen de flenzen van de hoekkolom draagt de verankering van de kopgevel over. De naad van 20 mm in de hoek is over de hele diepte met isolatie gevuld.', 'An angle between the flanges of the corner column takes the fixings of the end wall. The joint of 20 mm in the corner is filled with insulation over its full depth.'], ...FACADE_NOTES],
    } : tray ? {
      plane: 'horizontal', breaks: ['right', 'top'], subject: 'corner', frame: [-500, -340, 560, 620],
      text: ['Horizontale doorsnede over de hoek van de lange gevel en de kopgevel. De isolatie loopt om de hoek door; hoekzetwerk verbindt de twee buitenplaten.', 'Horizontal section through the corner of the long facade and the end wall. The insulation runs on round the corner; a corner flashing joins the two outer sheets.'],
      parts: [
        flat('structure', 'staalprofiel/hea300', -150, 0), flat('connector', 'hoeklijn/100x100x10', -150, 14, null, { mark: ['hoekstaal 100x100x10 op de kolom', 'angle 100x100x10 on the column'] }),
        flat('cladding', 'binnendoosplaat/langs-1', -150, -1, 900), up('cladding', 'binnendoosplaat/langs-1', -151, -1, 900),
        up('insulation', 'isolatielaag/steenwol-130', -281, -131, 1000), up('insulation', 'isolatielaag/steenwol-60', -341, -191, 1060), flat('insulation', 'isolatielaag/steenwol-130', -151, -131, 900), flat('insulation', 'isolatielaag/steenwol-60', -281, -191, 1030),
        flat('cladding', 'gevelplaatgolf/dwars-35', -341, -226), flat('cladding', 'gevelplaatgolf/dwars-35', -376, 1234, null, { rotation: 270 }), flat('cladding', 'zetwerk/hoekprofiel-hal', -378, -228),
        ...[-90, 90].map((x) => flat('connector', 'schroef/plaatschroef-6x30', x, -1, null, { rotation: 90, mark: ['zelfborende schroeven 6x30', 'self-drilling screws 6x30'] })), flat('connector', 'schroef/plaatschroef-6x30', -151, 80, null, { mark: ['zelfborende schroeven 6x30', 'self-drilling screws 6x30'] }),
      ],
      buildUps: [line('gevel', FACADE, [380, 0], [380, -TRAYS]), line('gevel-kop', ['Kopgevel', 'End wall'], [-150, 560], [-150 - TRAYS, 560])],
      notes: [['Een hoekstaal tussen de flenzen van de hoekkolom draagt de binnendozen van de kopgevel. Dicht de naad tussen de twee binnenplaten met band.', 'An angle between the flanges of the corner column carries the liner trays of the end wall. Seal the joint between the two inner sheets with tape.'], ...FACADE_NOTES],
    } : {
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
      text: concrete ? ['Het element boven de opening rust op de elementen ernaast en draagt het loopwerk van de deur. Het deurblad sluit aan de binnenkant tegen het beton aan.', 'The element above the opening bears on the elements beside it and carries the running gear of the door. The leaf closes against the concrete on the inside.'] : ['Een koker boven de opening draagt de gevel en het loopwerk van de deur. Het deurblad sluit aan de binnenkant tegen de koker aan.', 'A hollow section above the opening carries the facade and the running gear of the door. The leaf closes against it on the inside.'],
      parts: [
        ...(concrete ? [element(4300, 1000, { v: 100 })] : [flat('structure', 'staalprofiel/koker-120x5', 0, 4320)]), ...(concrete ? [] : tray ? [...trays(0, 4440, 2, 4440, 5320).filter((p) => p.ref !== 'gevelplaat/langs-35'), up('insulation', 'isolatielaag/steenwol-70', 121, 4320, 120), up('cladding', 'gevelplaat/langs-35', 191, 4320, 1000), flat('insulation', 'isolatielaag/pir-20', 0, 4300, 225), flat('cladding', 'zetwerk/deurkader-binnendoos', 0, 4298)] : [panel(4320, 1000), flat('insulation', 'isolatielaag/pir-20', 0, 4300, 250), flat('cladding', 'zetwerk/deurkader-hal', 0, 4298), fixing(4400)]),
        ...[[3500, 498], [4000, 380]].map(([y, L]) => up('finish', 'sandwichpaneel/deur-40', DOOR - 62, y, L)), up('membrane', 'strook/deurrubber-20', DOOR - 21, 4335, 40),
        flat('connector', 'deurloopwerk/looprail', DOOR - 92, 3550), flat('connector', 'deurloopwerk/looprol', DOOR - 112, 4345), flat('connector', 'deurloopwerk/looprol', DOOR - 112, 3995), flat('connector', 'deurloopwerk/torsieveer', DOOR - 130, 4790),
      ],
      levels: [concrete ? { ...level('bottom', 'betonsandwich-1', 'dagmaat deur', 'clear height of door', { datum: true }) } : { ...level('bottom', 'zetwerk-1', 'dagmaat deur', 'clear height of door', { datum: true }) }, ...(concrete ? [] : [UNDER('staalprofiel-1', 'koker', 'hollow section')])], datumAt: concrete ? 4300 : 4298,
      buildUps: [wall(4700)],
      notes: [concrete ? ['Rond de opening is het beton over 100 mm dicht. Neem de ruimte boven en naast de opening over van de leverancier van de deur en leg de ankers voor de rails vast voordat het element wordt gestort.', 'Round the opening the concrete is solid over 100 mm. Take the room above and beside the opening from the supplier of the door and fix the anchors for the tracks before the element is cast.'] : ['De koker zit met kopplaten tussen twee stijlen. Neem de ruimte boven en naast de opening over van de leverancier van de deur.', 'The hollow section is bolted between two posts with end plates. Take the room above and beside the opening from the supplier of the door.'], ['Rail, rollen en torsieveer zijn vereenvoudigd en liggen achter de doorsnede.', 'Track, rollers and torsion spring are simplified and lie behind the section.'], ['Een deur van 40 mm haalt een U-waarde rond 1,0 tot 1,5 W/m\u00b2K, afhankelijk van maat en product.', 'A door of 40 mm reaches a U value of about 1.0 to 1.5 W/m\u00b2K, depending on size and product.'], ...FACADE_NOTES.slice(0, 2)],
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
      if (isFlat) {
        const foot = EAVES + 108;
        const top = foot + 360;
        return {
          breaks: ['left', 'right'], subject: 'roof', frame: [440, 5740, 1560, 6760],
          text: ['De lichtstraat ligt in de lengte van de hal op een ge\u00efsoleerde stalen opstand. Een C-profiel van spant naar spant draagt de rand van de dakplaat en de opstand.', 'The rooflight lies along the hall on an insulated steel upstand. A C section from frame to frame carries the edge of the deck and the upstand.'],
          parts: [
            flat('structure', 'gording/c200x70', 905, EAVES - PURLIN), flat('structure', 'dakplaatgolf/dwars-106', 902, EAVES), flat('foil', 'folie/dampremmend', 903, foot, 900), flat('insulation', 'isolatielaag/pir-160', 963, foot, 840), flat('membrane', 'strook/bitumen-5', 963, foot + 160, 840),
            flat('structure', 'zetwerk/opstand-vlak', 900, foot), up('insulation', 'isolatielaag/pir-60', 903, foot, 319), flat('timber', 'houten-deel/60x40', 902, foot + 320), up('membrane', 'strook/bitumen-5', 963, foot + 165, 195), flat('membrane', 'strook/epdm-2', 902, top + 1, 66), flat('frame', 'lichtstraatprofiel/voet-80', 896, top + 3),
            { group: 'glass', ref: 'lichtplaat/polycarbonaat-32', position: [1002, top - 1], values: { L: 700 }, rotation: 345, mirror: true }, roofScrew(1297), flat('connector', 'schroef/plaatschroef-6x30', 922, EAVES + 1, null, { rotation: 270, mark: ['schroef 6x30', 'screw 6x30'] }),
          ],
          levels: [{ ...level('top', 'houten-deel-1', 'bk. opstand', 'top of upstand', { datum: true }) }, OVER('strook-1', 'dakbedekking', 'roofing')], datumAt: top,
          buildUps: [line('dak', ['Dak', 'Roof'], [1420, 6000], [1420, 6276])],
          notes: [...LIGHT, FLAT_ROOF, FALLS, LAMBDA],
        };
      }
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
        notes: [...LIGHT, ROOF, LAMBDA],
      };
    },
  };

  /** Facade boards on omega sections where the plain liner tray has its profiled sheet. */
  const boarded = (p) => {
    const [x, y] = p.position;
    if (p.ref === 'gevelplaat/langs-35') { const left = x - 35; const L = p.values.L; return [up('cladding', 'omegaprofiel/langs-27', left, y, L), up('foil', 'folie/dampopen', left, y, L), up('cladding', 'plaat/gevelplaat-8', left + 27, y, L)]; }
    if (p.ref !== 'gevelplaatgolf/dwars-35') return [p];
    // Seen from above; at a corner the sheet of the end wall is turned.
    const [back, L] = [p.mirror ? -1 : 1, 1440];
    if (p.rotation === 270) { const foot = y - 1449 - 191 + 226; return [up('foil', 'folie/dampopen', x + 34.5, foot, L), up('cladding', 'plaat/gevelplaat-8', x, foot - 35, L), ...[220, 820].map((v) => flat('cladding', 'omegadoorsnede/27', x + 35, foot + v, null, { rotation: 90 }))]; }
    return [flat('foil', 'folie/dampopen', back > 0 ? x : x - L, y + 34.5, L), flat('cladding', 'plaat/gevelplaat-8', back > 0 ? x : x - L, y, L), ...(p.mirror ? [120, 720, 1320] : [220, 820]).map((v) => flat('cladding', 'omegadoorsnede/27', x + back * v, y + 35, null, { rotation: 180 }))];
  };

  const [place, ...names] = PLACES[i];
  const { notes, datumAt, ...d } = steel[place]();
  if (boards) d.parts = d.parts.flatMap(boarded);
  // From 1:10 insulation is only named where it says so itself.
  if (d.scale >= 10) for (const p of d.parts) { if (p.ref === 'isolatiewig/elementkop-290') p.mark ??= ['Wig van steenwol', 'Stone wool wedge']; const [, kind, size] = /isolatielaag\/([a-z]+)-(\d+)$/.exec(p.ref) ?? []; if (kind) p.mark ??= (kind === 'steenwol' ? ['Steenwol', 'Stone wool'] : [kind.toUpperCase(), kind.toUpperCase()]).map((name) => `${name}, ${size} mm`); }
  return {
    id: `hal-${place}-staal${isFlat ? '-plat' : ''}${facadeKind && facadeKind !== 'sandwich' && !ONLY[place] ? `-${facadeKind}` : ''}`, place, number: `H-${String(i + 1).padStart(2, '0')}`, names: (isFlat && FLAT_NAMES[place]) || names, systems: [{ system: 'staal' }], ...(roofKind ? { roof: roofKind } : {}), ...(facadeKind ? { facade: facadeKind } : {}),
    own: true, ...d, ...(d.levels && datumAt ? { datumAt } : {}), notes: [OWN, ...notes, SIZES],
  };
}
