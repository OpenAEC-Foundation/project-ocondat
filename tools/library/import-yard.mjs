// Makes objects round a building: gullies, a bollard, a street light, containers, and openings
// with their closings. The sizes were read from the parts library of the owner.
//   node tools/library/import-yard.mjs
import { B, D, H, L, SFB, NLSFB, box, count, family, free, node, size, turnUp, type, writeFamilies } from './import-library-parts.mjs';
import { nlcs } from './src/coding.mjs';

const CONCRETE = 'beton-prefab';
const IRON = 'staal-gietijzer';
const STEEL = 'staal-thermisch-verzinkt';
const ALU = 'metaal-aluminium';
const PLASTIC = 'generiek';
const SITE = 'De NL-SfB geldt voor gebouwen; dit object staat op het terrein.';
const GREY = [0.36, 0.38, 0.4, 0.4];
const DARK = [0.12, 0.13, 0.14, 0.4];
const GREEN = [0.08, 0.3, 0.2, 0.35];
const WHITE = [0.95, 0.95, 0.93, 0.5];
const X = ['-b/2', 'b/2'];
const DEPTH = size('l', 'l', 'Diepte', 'Depth');
const site = (f, code) => ({ ...f, classification: [f.classification[0], NLSFB(SITE), nlcs(code)] });
/** Four boxes round a rectangle b wide and l deep, `t` thick, inside its outline. */
const ring = (id, t, z, material, [b, l] = ['b', 'l']) => [
  box(`${id}-1`, [`-${b}/2`, `${b}/2`], [`-${l}/2`, `${t} - ${l}/2`], z, material), box(`${id}-2`, [`-${b}/2`, `${b}/2`], [`${l}/2 - ${t}`, `${l}/2`], z, material),
  box(`${id}-3`, [`-${b}/2`, `${t} - ${b}/2`], [`${t} - ${l}/2`, `${l}/2 - ${t}`], z, material), box(`${id}-4`, [`${b}/2 - ${t}`, `${b}/2`], [`${t} - ${l}/2`, `${l}/2 - ${t}`], z, material)];
const across = (id, d, x0, length, material, dy, dz) => [node(`${id}-doorsnede`, 'circle', { d }), node(id, 'piece', { x0, length, dy, dz }, { profile: `${id}-doorsnede`, material })];

const WALL = size('tw', 't_w', 'Wanddikte', 'Wall thickness');
const GULLY = [B, DEPTH, H, WALL, free('tv', 't_v', 'Dikte bodem', 'Base thickness', 100, 20), free('hr', 'h_r', 'Hoogte rand en rooster', 'Height of frame and grating', 100, 30)];
const pit = [box('bodem', X, ['-l/2', 'l/2'], ['-h', 'tv - h'], CONCRETE), ...ring('wand', 'tw', ['tv - h', '-hr'], CONCRETE)];
const GULLYNOTE = 'De bodem, de rand en het rooster zijn een voorbeeld. De aansluiting op het riool en het stankscherm zijn niet getekend.';
const gully = (id, name, text, nodes, title, code) => site(family(id, name, text, '52-afvoer', 'plumbing', 'IfcWasteTerminal', SITE, 300, '600x600x1200', GULLY, [...pit, ...nodes],
  [type(`${title[0]} 600 x 600 x 1200`, `${title[1]} 600 x 600 x 1200`, { b: 600, l: 600, h: 1200, tw: 100 }, ['600x600x1200', 'kolk', 'betonput'])], 'De buitenmaten en de wanddikte', GULLYNOTE, CONCRETE), code);

const WHEEL = (s, i) => node(`wiel-${i}`, 'turn', { section: [['-15', 0], ['-15', 'dw/2'], ['15', 'dw/2'], ['15', 0]], dx: `${s} * (b/2 - 40)`, dy: 'l/2 - dw/2', dz: 'dw/2' }, { material: PLASTIC, ifc: 'IfcBuildingElementPart' });

export const FAMILIES = [
  gully('straatkolk', ['Straatkolk', 'Road gully'], ['Betonnen kolk met een gietijzeren rooster in het wegdek, met zandvang.', 'Concrete gully with a cast-iron grating in the road surface, with a silt trap.'],
    [...ring('rand', 60, ['-hr', 0], IRON), ...Array.from({ length: 7 }, (_, i) => box(`staaf-${i + 1}`, [`-b/2 + 60 + (b - 120) * ${i + 0.5}/7 - 18`, `-b/2 + 60 + (b - 120) * ${i + 0.5}/7 + 18`], ['60 - l/2', 'l/2 - 60'], ['-hr/2', 0], IRON))], ['Straatkolk', 'Road gully'], 'RI-HWA_KOLK_STRAATKOLK'),
  gully('trottoirkolk', ['Trottoirkolk', 'Kerb gully'], ['Betonnen kolk onder de trottoirband, met een instroomopening aan de kant van de rijbaan.', 'Concrete gully below the kerb, with its inlet on the side of the carriageway.'],
    [box('deksel', X, ['-l/2', 'l/2'], [-30, 0], IRON), box('achterkant', X, ['l/2 - 60', 'l/2'], ['-hr', -30], IRON), ...[-1, 1].map((s, i) => box(`zijkant-${i + 1}`, s < 0 ? ['-b/2', '60 - b/2'] : ['b/2 - 60', 'b/2'], ['-l/2', 'l/2 - 60'], ['-hr', -30], IRON)),
      ...[-1, 0, 1].map((k) => box(`spijl-${k + 2}`, [`${k} * b/5 - 10`, `${k} * b/5 + 10`], ['-l/2', '40 - l/2'], ['-hr', -30], IRON))], ['Trottoirkolk', 'Kerb gully'], 'RI-HWA_KOLK_TROTTOIRKOLK'),
  site({ ...family('afzetpaal-beton', ['Afzetpaal, beton', 'Bollard, concrete'], ['Achtkantige betonnen paal met een ronde kop, tegen parkeren en inrijden.', 'Octagonal concrete post with a round head, against parking and entry.'], 'terrein', 'furniture', 'IfcFurniture', SITE, 300, '250x850', [B, H, size('v', 'v', 'Afschuining', 'Chamfer'), size('r', 'r', 'Straal kop', 'Head radius')],
    [node('doorsnede', 'outline', { loops: [['v - b/2', '-b/2'], ['b/2 - v', '-b/2'], ['b/2', 'v - b/2'], ['b/2', 'b/2 - v'], ['b/2 - v', 'b/2'], ['v - b/2', 'b/2'], ['-b/2', 'b/2 - v'], ['-b/2', 'v - b/2']] }), node('paal', 'standing', { z0: 0, length: 'h - r' }, { profile: 'doorsnede', material: CONCRETE }),
      turnUp('kop', [['h - r', 0], ...Array.from({ length: 10 }, (_, i) => [`h - r + r * sin(${i * 10})`, `r * cos(${i * 10})`]), ['h', 0]], CONCRETE)],
    [type('Afzetpaal 250 x 850', 'Bollard 250 x 850', { b: 250, h: 850, v: 77.8, r: 100 }, ['250x850', 'stoeppaal', 'poller', 'antiparkeerpaal'], '250x850')], 'De maten van paal en kop', 'De paal onder het maaiveld is niet getekend. De sierranden zijn weggelaten.', CONCRETE) }, 'VW-AFZETTING_POLLER_VAST'),
  site({ ...family('lichtmast', ['Lichtmast met kegelarmatuur', 'Lighting column with cone luminaire'], ['Lage mast met een ronde kegelvormige lamp, voor een pad of plein.', 'Low column with a round cone-shaped lamp, for a path or square.'], 'terrein', 'electrical', 'IfcLightFixture', SITE, 300, 'h4000', [H, size('db', 'd_b', 'Diameter onder', 'Diameter at the foot'), size('dt', 'd_t', 'Diameter boven', 'Diameter at the top'), size('da', 'd_a', 'Diameter armatuur', 'Luminaire diameter'), size('ha', 'h_a', 'Hoogte armatuur', 'Luminaire height')],
    [turnUp('mast', [[0, 0], [0, 'db/2'], ['h', 'dt/2'], ['h', 0]], STEEL), turnUp('houder', [['h', 0], ['h', 'dt'], ['h + 30', 'dt * 1.2'], ['h + 30', 0]], STEEL), turnUp('glas', [['h + 30', 0], ['h + 30', 'dt * 1.2'], ['h + 0.72 * ha', 'da/2 - 12'], ['h + 0.72 * ha', 0]], 'glas-mat'),
      turnUp('kap', [['h + 0.72 * ha', 0], ['h + 0.72 * ha', 'da/2'], ['h + 0.78 * ha', 'da/2'], ['h + ha', 'dt/2'], ['h + ha', 0]], STEEL)],
    [type('Lichtmast 4000', 'Lighting column 4000', { h: 4000, db: 100, dt: 60, da: 680, ha: 340 }, ['lantaarnpaal', 'lichtpunthoogte 4 m', 'straatlantaarn'], 'h4000')], 'De maten van mast en armatuur', 'De fundering, het deurtje en de kabel zijn niet getekend; de vorm van de lamp is vereenvoudigd.', STEEL), colours: { mast: DARK, houder: DARK, kap: DARK } }, 'OV-LICHTMAST'),
  site({ ...family('rolcontainer', ['Rolcontainer', 'Wheeled bin'], ['Kunststof afvalcontainer op twee wielen, met een deksel.', 'Plastic refuse bin on two wheels, with a lid.'], 'terrein', 'furniture', 'IfcFurniture', SITE, 200, '550x715x1200', [B, DEPTH, H, size('dw', 'd_w', 'Diameter wielen', 'Wheel diameter')],
    [node('bak', 'frustum', { b0: '0.73 * b', d0: '0.75 * l', b1: '0.96 * b', d1: '0.96 * l', z0: 40, z1: 'h - 35' }, { material: PLASTIC }), box('rand', X, ['-l/2', 'l/2'], ['h - 35', 'h'], PLASTIC), node('deksel', 'frustum', { b0: 'b', d0: 'l', b1: '0.8 * b', d1: '0.84 * l', z0: 'h', z1: 'h + 60' }, { material: PLASTIC }), WHEEL(-1, 1), WHEEL(1, 2)],
    [type('Rolcontainer 550 x 715', 'Wheeled bin 550 x 715', { b: 550, l: 715, h: 1200, dw: 200 }, ['kliko', 'afvalcontainer', 'minicontainer'], '550x715x1200')], 'De maten van rand, hoogte en wielen', 'De vorm van bak en deksel is vereenvoudigd; de greep is niet getekend.', PLASTIC), colours: { bak: GREY, rand: GREY, deksel: GREEN, wiel: DARK } }, 'IE-MEUBILAIR_WEGMEUBILAIR_CONTAINER'),
  { ...family('ibc-container', ['IBC-container', 'IBC tank'], ['Kunststof vat in een kooi van stalen buizen, voor vloeistoffen.', 'Plastic vessel in a cage of steel tubes, for liquids.'], '76-opslag', 'furniture', 'IfcTank', 'Los hulpmiddel zonder vaste plaats in het gebouw.', 300, '1200x1000x1310', [B, DEPTH, H, size('hp', 'h_p', 'Hoogte onderstel', 'Base height'), D],
    [box('vat', ['d - b/2', 'b/2 - d'], ['d - l/2', 'l/2 - d'], ['hp', 'h'], PLASTIC), ...[0.03, 0.27, 0.5, 0.74, 0.97].flatMap((k, i) => ring(`regel-${i + 1}`, 'd', [`hp + ${k} * (h - hp - d)`, `hp + ${k} * (h - hp - d) + d`], STEEL)),
      ...[-1, 1].flatMap((s, i) => [-0.3, 0, 0.3].map((k, j) => node(`staander-${3 * i + j + 1}`, 'turnUp', { section: [['hp', 0], ['hp', 'd/2'], ['h', 'd/2'], ['h', 0]], dx: `${k} * b`, dy: `${s} * (l/2 + d/2)` }, { material: STEEL }))),
      ...[-1, 0, 1].map((k) => box(`slof-${k + 2}`, [`${k} * (b/2 - 60) - 60`, `${k} * (b/2 - 60) + 60`], ['-l/2', 'l/2'], [0, 'hp - 20'], STEEL)), box('bodemplaat', X, ['-l/2', 'l/2'], ['hp - 20', 'hp'], STEEL),
      turnUp('vuldop', [['h', 0], ['h', 110], ['h + 30', 110], ['h + 30', 0]], PLASTIC)],
    [type('IBC-container 1290 x 1090', 'IBC tank 1290 x 1090', { b: 1290, l: 1090, h: 1310, hp: 150, d: 30 }, ['multibox', 'kubiekemetervat', 'vloeistofcontainer'], '1200x1000x1310')], 'De omtrek, de hoogte van het vat en de buizen', 'De hoogte van het onderstel en de verdeling van de buizen zijn een voorbeeld; de kraan is niet getekend.', PLASTIC), colours: { vat: WHITE, vuldop: DARK } },
  family('kruipluik', ['Kruipluik', 'Crawl-space hatch'], ['Houten luik in een rand van stalen hoeklijn, in de begane grondvloer.', 'Timber hatch in a frame of steel angle, in the ground floor.'], '23-vloeren', 'floors', 'IfcCovering', '43', 300, '800x600', [L, B, free('t', 't', 'Dikte luik', 'Hatch thickness', 22, 10), free('bh', 'b_h', 'Breedte hoeklijn', 'Angle width', 30, 15), free('th', 't_h', 'Dikte hoeklijn', 'Angle thickness', 3, 2), free('s', 's', 'Speling', 'Clearance', 2, 0)],
    [...ring('flens', 'bh', ['-t - th', '-t'], STEEL, ['l', 'b']), ...ring('lijf', 'th', ['-t', 0], STEEL, ['l', 'b']), box('luik', ['-l/2 + th + s', 'l/2 - th - s'], ['-b/2 + th + s', 'b/2 - th - s'], ['-t', 0], 'hout-plaatmateriaal-multiplex')],
    [type('Kruipluik 800 x 600', 'Crawl-space hatch 800 x 600', { l: 800, b: 600 }, ['800x600', 'vloerluik'])], 'De maten van de opening, het luik en de hoeklijn', 'De dikte van de hoeklijn is een voorbeeld. Isolatie, kierdichting en luikring zijn niet getekend.', 'hout-plaatmateriaal-multiplex'),
  { ...family('rolluik', ['Rolluik', 'Roller shutter'], ['Aluminium rolluik voor een raam, met kast en geleiders.', 'Aluminium roller shutter in front of a window, with box and guides.'], '31-kozijnen', 'windows', 'IfcShadingDevice', '31', 300, '1500x1390', [free('b', 'b', 'Breedte', 'Width', 1500, 400), free('h', 'h', 'Hoogte', 'Height', 1388, 400), size('hk', 'h_k', 'Hoogte kast', 'Box height'), size('dk', 'd_k', 'Diepte kast', 'Box depth'), size('bg', 'b_g', 'Breedte geleider', 'Guide width'), count('n', 'n', 'Aantal lamellen', 'Number of slats')],
    [box('kast', X, ['-dk', 0], ['h - hk', 'h'], ALU), box('geleider-1', ['-b/2', 'bg - b/2'], ['-bg', 0], [0, 'h - hk'], ALU), box('geleider-2', ['b/2 - bg', 'b/2'], ['-bg', 0], [0, 'h - hk'], ALU), ...Array.from({ length: 24 }, (_, i) => box(`lamel-${i + 1}`, ['bg - b/2', 'b/2 - bg'], ['-bg/2 - 5', '-bg/2 + 5'], [`(h - hk) * ${i}/n + 1`, `(h - hk) * ${i + 1}/n - 1`], ALU))],
    [type('Rolluik 1500 x 1388', 'Roller shutter 1500 x 1388', { hk: 128, dk: 143, bg: 30, n: 24 }, ['rolscherm', 'zonwering', 'inbraakwering'], '1500x1390')], 'De maten van kast en geleiders', 'Het rolluik is dicht getekend. De lamellen zijn een voorbeeld; bediening en motor zijn niet getekend.', ALU), colours: { kast: WHITE, geleider: WHITE, lamel: GREY } },
  family('dakraam-hout', ['Dakraam', 'Roof window'], ['Houten dakraam met dubbel glas, plat getekend in het vlak van het dak.', 'Timber roof window with double glazing, drawn flat in the plane of the roof.'], '31-kozijnen', 'windows', 'IfcWindow', '37', 300, '800x1500', [B, DEPTH, size('bp', 'b_p', 'Breedte profiel', 'Frame width'), size('hp', 'h_p', 'Hoogte profiel', 'Frame height'), size('dg', 'd_g', 'Dikte beglazing', 'Glazing thickness')],
    [...ring('kozijn', 'bp', [0, 'hp'], 'hout-vuren'), box('glas', ['bp - 17 - b/2', 'b/2 + 17 - bp'], ['bp - 17 - l/2', 'l/2 + 17 - bp'], ['hp', 'hp + dg'], 'glas'), ...ring('afdekprofiel', 'bp - 17', ['hp', 'hp + dg'], ALU)],
    [[800, 800], [800, 1500]].map(([b, l]) => type(`Dakraam ${b} x ${l}`, `Roof window ${b} x ${l}`, { b, l, bp: 67, hp: 128, dg: 24 }, [`${b}x${l}`, 'tuimelvenster', 'dakvenster'])), 'De maten van kozijn en glas', 'Kozijn en vleugel zijn als één profiel getekend. De gootstukken en het draaien zijn niet getekend.', 'hout-vuren'),
  { ...family('sectionaaldeur', ['Sectionaaldeur', 'Sectional overhead door'], ['Bedrijfsdeur van gestapelde panelen, die langs rails onder het plafond schuift.', 'Industrial door of stacked panels, which slides along rails to below the ceiling.'], '31-kozijnen', 'windows', 'IfcDoor', '31.30', 300, '3000x4500', [B, H, size('hp', 'h_p', 'Paneelhoogte', 'Panel height'), size('n', 'n', 'Aantal panelen', 'Number of panels', { kind: 'integer', unit: '1', minimum: 1 }), free('t', 't', 'Dikte paneel', 'Panel thickness', 40, 20), free('lr', 'l_r', 'Lengte rail onder het plafond', 'Rail length below the ceiling', 3000, 500)],
    [...Array.from({ length: 9 }, (_, i) => box(`paneel-${i + 1}`, ['-b/2 - 10', 'b/2 + 10'], [0, 't'], [`${i} * hp + 1`, `${i + 1} * hp - 1`], ALU)), ...[-1, 1].flatMap((s, i) => { const x = s < 0 ? ['-b/2 - 49', '-b/2 - 12'] : ['b/2 + 12', 'b/2 + 49']; return [box(`rail-${i + 1}`, x, [0, 60], [0, 'h + 100'], STEEL), box(`plafondrail-${i + 1}`, x, [0, 'lr'], ['h + 100', 'h + 160'], STEEL)]; }),
      ...across('as', 60, '-b/2 - 49', 'b + 98', STEEL, 90, 'h + 230')],
    [type('Sectionaaldeur 3000 x 4500', 'Sectional overhead door 3000 x 4500', { b: 3000, h: 4500, hp: 500, n: 9 }, ['overheaddeur', 'bedrijfsdeur', 'garagedeur'], '3000x4500')], 'De breedte, de paneelhoogte en de rails', 'De deur is dicht getekend. De bocht in de rail is als hoek getekend; de dikte van het paneel en de as zijn een voorbeeld.', ALU), colours: { paneel: [0.22, 0.33, 0.46, 0.4] } },
];

if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-yard.mjs')) writeFamilies(FAMILIES);
