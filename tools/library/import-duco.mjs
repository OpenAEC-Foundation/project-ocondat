// Makes the parametric components of the Duco range: window ventilators, louvre grilles and walls,
// solar shading, ventilation units, valves and controls. The sizes come from the product pages, data
// sheets and section drawings of the maker; the shapes are simplified and drawn by ourselves.
//   node tools/library/import-duco.mjs
// In a facade the outside is at -y. On a wall inside, the wall is y = 0 and the room is at -y.
import { IFC, SFB, type, writeFamilies } from './import-library-parts.mjs';
import { READ } from './import-cranes.mjs';
import { ALU, DARK, GREY, LIGHT, SHEET, WHITE, WOOL, box, fit, flag, frame, free, many, no, node, on, pose, row, size, slope, square, start, steep, tidy, weather, whole, wide } from './climate.mjs';
import { tube, turn } from './bolts.mjs';
import { facing, sideways } from './shapes.mjs';

const BLACK = [0.12, 0.12, 0.13, 0.5];
const CLOTH = [0.42, 0.43, 0.45, 0.9];
const FOAM = [0.25, 0.25, 0.27, 0.95];
const PLASTIC = 'kunststof';
const slug = (v) => String(v).toLowerCase().replaceAll('++', '-plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const SITE = 'https://www.duco.eu/nl/producten/';
const from = (page, use = 'De maten') => ({ name: 'Duco, productinformatie', url: `${SITE}${page}`, consulted: READ, use });

const KINDS = {
  window: ['57-luchtbehandeling', 'ventilation', 'IfcAirTerminal', '57.11'], wall: ['57-luchtbehandeling', 'ventilation', 'IfcAirTerminal', '57.1'],
  unit: ['57-luchtbehandeling', 'ventilation', 'IfcUnitaryEquipment', '57.31'], valve: ['57-luchtbehandeling', 'ventilation', 'IfcAirTerminal', '57.31'],
  damper: ['57-luchtbehandeling', 'ventilation', 'IfcDamper', '57.31'], control: ['57-luchtbehandeling', 'ventilation', 'IfcController', '57.31'],
  sun: ['31-kozijnen', 'windows', 'IfcShadingDevice', '41'], door: ['31-kozijnen', 'windows', 'IfcDoor', '31.3'],
};
const make = (id, name, text, kind, options) => {
  const [folder, category, ifc, sfb] = KINDS[kind];
  return { id: `duco-${id}`, name, text, folder, category, lod: 350, material: ALU, classification: [IFC(ifc), SFB(sfb)], ...options, nodes: options.nodes.flat(9), preview: options.preview ?? options.types[0].id };
};
/** One product of the range. `aliases` are other words for it. */
const item = (name, values, aliases = [], id = slug(name), english = name) => ({ ...type(name, english, values, [name.replace(/^Duco /, ''), ...aliases], id), product: { manufacturer: 'Duco', article: name.startsWith('Duco') ? name : `Duco ${name}` } });
const shown = (nodes, when) => nodes.map((n) => ({ id: `toon-${n}`, kind: 'visible', node: n, when }));
const LONG = wide('b', 'b', 'Lengte rooster', 'Length of the ventilator', 1200, 300, 4000);
const zero = (p) => ({ ...p, minimum: 0 });
const HAND = 'De doorsnede is vereenvoudigd: de buitenmaten kloppen, de kamers en de dichtingen in het profiel niet.';

// --- Window ventilators ---------------------------------------------------------------------
/** A bent sheet t thick: its path, and the way back beside it. */
const sheet = (path, t, [ny, nz]) => [...path, ...path.toReversed().map(([y, z]) => [`${y} + ${ny * t}`, `${z} + ${nz * t}`])];
const along = (id, loop, material) => row(id, loop, { count: 1, x0: 2, length: 'b - 4' }, material);
const caps = (loop) => [sideways('eindkap-1', [loop], 0, 2, PLASTIC), sideways('eindkap-2', [loop], 'b - 2', 2, PLASTIC)];
const onGlass = (h, foot) => [
  along('buitenkap', sheet([['-o', `${h} * 0.3`], ['-o', `${h} * 0.82`], ['-0.35 * o', h], [0, h]], 1.6, [0.7, -0.75]), ALU),
  along('bovenprofiel', [[0, `${h} - 14`], ['gg', `${h} - 14`], ['gg', h], ['gg - 1.8', h], ['gg - 1.8', `${h} - 12.2`], [1.8, `${h} - 12.2`], [1.8, h], [0, h]], ALU),
  along('onderprofiel', [[0, 0], [1.6, 0], [1.6, foot - 3], ['gg - 1.6', foot - 3], ['gg - 1.6', 0], ['gg', 0], ['gg', foot], [0, foot]], ALU),
  along('lekdorpel', sheet([['-o * 0.85', foot - 3], [0, foot + 3]], 1.6, [0, 1]), ALU),
  along('gaas', [['0.45 * gg', foot], ['0.45 * gg + 1.2', foot], ['0.45 * gg + 1.2', `${h} - 14`], ['0.45 * gg', `${h} - 14`]], ALU),
  along('binnenklep', [['gg', `${h} * 0.34`], ['gg + 0.3 * i', `${h} * 0.3`], ['gg + 0.92 * i', `${h} * 0.42`], ['gg + i', `${h} * 0.5`], ['gg + 0.75 * i', `${h} * 0.88`], ['gg + 0.62 * i', `${h} * 0.88`], ['gg + 0.8 * i', `${h} * 0.5`], ['gg + 0.3 * i', `${h} * 0.36`], ['gg', `${h} * 0.4`]], ALU),
  along('binnenbrug', [['gg', `${h} * 0.9`], ['gg + 0.7 * i', `${h} * 0.9`], ['gg + 0.7 * i', `${h} * 0.97`], ['gg', h]], PLASTIC),
  caps([['-o', `${h} * 0.28`], [0, 0], ['gg', 0], ['gg + i', `${h} * 0.4`], ['gg + i', `${h} * 0.6`], ['gg + 0.7 * i', h], ['-0.35 * o', h], ['-o', `${h} * 0.82`]]),
];
const GLASS = [size('h', 'h', 'Hoogte', 'Height'), size('gg', 'g', 'Glassponning', 'Glass channel'), size('o', 'd_u', 'Deel buiten het glas', 'Part outside the glass'), size('i', 'd_i', 'Deel binnen het glas', 'Part inside the glass'), size('ga', 'a', 'Glasaftrek', 'Glass deduction')];
const glassy = (name, h, o, i, ga, channels) => channels.map(([gg, inner = i]) => item(`${name}, GG${gg}`, { h, gg, o, i: inner, ga }, ['raamventilatierooster', 'glasrooster', `glas ${gg - 6} mm`], slug(`${name}-gg${gg}`), `${name}, GG${gg}`));
const WINDOW_COLOURS = { eindkap: BLACK, gaas: BLACK, binnenklep: WHITE, binnenbrug: WHITE, buitenkap: GREY, bovenprofiel: GREY, onderprofiel: GREY, lekdorpel: GREY };
const WINDOWS = [
  make('raamrooster-glas', ['Duco raamrooster op glas', 'Duco window ventilator on glass'], ['Zelfregelend ventilatierooster dat op het glas staat, met een klep aan de binnenkant.', 'Self-regulating ventilator that stands on the glass, with a flap on the inside.'], 'window', {
    parameters: [{ ...LONG, maximum: 2500 }, ...GLASS], nodes: onGlass('h', 20),
    types: [
      ...glassy('DucoTon 10 ZR', 94, 21, 24, 80, [[12, 39], [21, 30], [26, 25], [30, 21], [34, 24]]), ...glassy('DucoKlep 15 ZR', 95, 28, 11, 80, [[26], [30], [34], [38], [42], [46], [50]]), ...glassy('DucoLine ZR', 95, 46, 16, 80, [[26], [30], [34], [38], [42], [48], [52]]),
      ...glassy('DucoFlat 12 ZR', 95, 2.5, 2.5, 80, [[30], [34], [38]]), ...glassy('DucoSmart 60', 75, 18, 14, 60, [[26], [30], [34], [38]]), ...glassy('DucoTon 18', 136, 36, 35, 120, [[26], [30, 31]]),
      ...glassy('GlasMax ZR', 97, 60, 59, 80, [[26], [30], [34], [38]]), ...glassy('GlasVent 16 ZR AK', 116, 79, 53, 100, [[30]]),
    ], preview: 'ducoklep-15-zr-gg30', colours: WINDOW_COLOURS,
    sources: [from('raamventilatie/standaard-ventilatieroosters'), { name: 'Duco, KOMO-attest 40057', url: 'https://www.duco.eu/Wes/CDN/1/Attachments/40057-25%20Vero%20Duco%20N.V.%20(versie%202)_638937990857340369.pdf', consulted: READ, use: 'De hoogten en glasaftrek' }],
    note: `De glasdikte is de glassponning min 6 mm. Trek van de glashoogte de glasaftrek af. ${HAND} Het deel binnen en buiten het glas is afgeleid uit de totale diepte; bij GlasVent is de glassponning aangenomen.`,
  }),
  make('raamrooster-brandwerend', ['Duco FireMax, brandwerend raamrooster', 'Duco FireMax, fire-resistant window ventilator'], ['Raamrooster dat bij brand sluit met opschuimend materiaal.', 'Window ventilator that closes in a fire with intumescent material.'], 'window', {
    parameters: [{ ...LONG, maximum: 2500 }, ...GLASS.slice(0, 4), zero(GLASS[4])], nodes: [onGlass('h', 20), along('brandstrip', [[2, '0.6 * h'], ['0.4 * gg', '0.6 * h'], ['0.4 * gg', '0.75 * h'], [2, '0.75 * h']], 'generiek')],
    types: [['EI 30', 107, 92], ['EW 30', 100, 85], ['EW 90', 120, 0]].map(([mark, h, ga]) => item(`FireMax ${mark} ZR`, { h, gg: 42, o: 67, i: 56, ga }, ['brandwerend ventilatierooster', mark.replace(' ', '')])), colours: { ...WINDOW_COLOURS, brandstrip: [0.6, 0.2, 0.16, 0.9] },
    sources: [from('raamventilatie/standaard-ventilatieroosters')], note: `De totale diepte is 165 mm. EW 90 staat op een tussenregel in plaats van op glas. ${HAND}`,
  }),
];
// The box of a ventilator on the frame: y = 0 is the front of the frame.
const onFrame = [
  along('buitenkap', sheet([['-o', '0.12 * h'], ['-o', '0.9 * h'], ['-0.5 * o', 'h'], [0, 'h']], 1.6, [0.6, -0.8]), ALU),
  along('bodem', square([0, 'k'], [0, 2]), ALU), along('dek', square([0, 'k'], ['h - 2', 'h']), ALU), along('gaas', square([4, 5.2], [2, 'h - 2']), ALU),
  row('demping', square([12, 'k - 8'], ['0.62 * h', 'h - 2']), { count: 'if(ak, 1, 0)', x0: 4, length: 'b - 8' }, 'generiek'), row('demping-onder', square([12, 'k - 8'], [2, '0.2 * h']), { count: 'if(ak, 1, 0)', x0: 4, length: 'b - 8' }, 'generiek'),
  along('binnenprofiel', square(['k', 'k + 0.35 * i'], [0, 2]), ALU),
  along('binnenklep', [['k + 0.1 * i', 3], ['k + 0.9 * i', '0.1 * hi'], ['k + i', '0.25 * hi'], ['k + 0.85 * i', '0.9 * hi'], ['k + 0.6 * i', 'hi'], ['k + 0.5 * i', 'hi - 2'], ['k + 0.72 * i', '0.86 * hi'], ['k + 0.86 * i', '0.26 * hi'], ['k + 0.8 * i', '0.16 * hi'], ['k + 0.1 * i', 6]], ALU),
  caps([['-o', '0.1 * h'], [0, 0], ['k + 0.8 * i', 0], ['k + i', '0.25 * hi'], ['k + 0.85 * i', '0.9 * hi'], ['k + 0.6 * i', 'hi'], ['k', 'h'], ['-0.5 * o', 'h'], ['-o', '0.9 * h']]),
];
const DEPTHS = { Corto: 85, Medio: 115, Alto: 165, Largo: 215 };
const above = (name, values, sizes, more = []) => sizes.map(([mark, k, least]) => item(`${name}${mark ? ` ${mark}` : ''}`, { ...values, k, kmin: least }, ['raamventilatierooster', 'kozijnrooster', 'suskast', ...more]));
const deep = (marks, most = DEPTHS) => marks.map((m) => [m, most[m], { Corto: 60, Medio: 60, Alto: 110, Largo: 160 }[m]]);
WINDOWS.push(
  make('raamrooster-kozijn', ['Duco raamrooster op het kozijn', 'Duco window ventilator on the frame'], ['Zelfregelend ventilatierooster boven op het kozijn, uit het zicht achter het buitenblad, ook geluiddempend.', 'Self-regulating ventilator on top of the frame, out of sight behind the outer leaf, also sound-absorbing.'], 'window', {
    parameters: [LONG, size('h', 'h', 'Hoogte rooster', 'Height of the ventilator'), size('hb', 'h_b', 'Inbouwhoogte', 'Built-in height'), size('hi', 'h_i', 'Hoogte binnendeel', 'Height of the inner part'), size('k', 'd_k', 'Diepte op het kozijn', 'Depth on the frame'), size('kmin', 'd_min', 'Kleinste kozijndiepte', 'Smallest frame depth'), size('o', 'd_u', 'Kap buiten', 'Outer hood'), size('i', 'd_i', 'Deel binnen', 'Inner part'), no('ak', 'ak', 'Geluiddempend', 'Sound-absorbing')],
    nodes: onFrame,
    types: [
      ...above('TopVent NL ZR', { h: 61, hb: 65, hi: 78, o: 5, i: 47 }, deep(['Medio', 'Alto', 'Largo'])), ...above('SkyVent NL ZR', { h: 63, hb: 70, hi: 78, o: 33, i: 47 }, deep(['Medio', 'Alto', 'Largo'])), ...above('TopVent CK ZR', { h: 61, hb: 65, hi: 78, o: 5, i: 47 }, deep(['Medio', 'Alto', 'Largo'])), ...above('SkyVent CK ZR', { h: 63, hb: 70, hi: 78, o: 33, i: 47 }, deep(['Medio', 'Alto', 'Largo'])),
      ...above('TopVent BE ZR', { h: 60, hb: 65, hi: 78, o: 5, i: 47 }, deep(['Corto', 'Medio', 'Alto', 'Largo'])), ...above('SkyVent BE ZR', { h: 65, hb: 70, hi: 78, o: 33, i: 47 }, deep(['Corto', 'Medio', 'Alto', 'Largo'])), ...above('TopVent FLENS ZR', { h: 60, hb: 70, hi: 78, o: 5, i: 47 }, deep(['Corto', 'Medio', 'Alto', 'Largo'])),
      ...above('DucoTop 50 ZR', { h: 50, hb: 55, hi: 75, o: 23, i: 44 }, [['Corto', 45, 35], ['Medio', 75, 50], ['Alto', 95, 80], ['Largo', 115, 100]]),
      ...above('MiniMax ZR', { h: 105, hb: 115, hi: 105, o: 22, i: 15 }, [['', 78, 60]]), ...['DucoMax', 'SkyMax'].flatMap((name) => above(`${name} ZR`, { h: 105, hb: 115, hi: 105, o: 26, i: 15 }, [['Corto', 166, 115], ['Medio', 216, 165], ['Alto', 266, 215], ['Largo', 316, 265]])),
    ], preview: 'topvent-nl-zr-medio', colours: { ...WINDOW_COLOURS, demping: FOAM, 'demping-onder': FOAM, bodem: GREY, dek: GREY, binnenprofiel: WHITE },
    sources: [from('raamventilatie/standaard-ventilatieroosters/topvent-nl-zr-ak'), { name: 'Duco, doorsnede TopVent en SkyVent NL en CK', url: 'https://www.duco.eu/Wes/CDN/1/Attachments/TopVent-NL-CK-SkyVent-NL-CK-doorsnede_638604423171238469.pdf', consulted: READ, use: 'De hoogten en diepten' }, from('raamventilatie/standaard-ventilatieroosters', 'DucoTop, MiniMax, DucoMax en SkyMax')],
    note: `De elektrische Tronic-uitvoeringen hebben dezelfde maten. ${HAND} Aangenomen: de diepten van BE en FLENS binnen en buiten het kozijn (gelijk aan NL), de verdeling van de diepte bij MiniMax, DucoMax en SkyMax en de kleinste kozijndiepte daarvan.`,
  }),
);

// --- Louvre grilles and walls ---------------------------------------------------------------
const FORM = [flag('vv', 'Omgekeerde V-lamel', 'Inverted V blade'), flag('ak', 'Geluiddempende lamel', 'Sound-absorbing blade')];
/** Blades one above the other from x0, `n` of them, bd deep behind y0; the shape follows the type. */
const blades = (y0, [x0, len], z0, high, count = 'n') => {
  const rise = 'min(0.8 * bd, 0.9 * s)';
  const z = start(z0, high, rise, 's', count === 'n' ? 'n' : `(${count})`);
  const at = (q) => `${y0} + ${q} * bd`;
  return [
    row('lamel', weather(y0, z, 'bd', rise, 'min(6, 0.12 * s)', 1.5), { count: `if(vv, 0, if(ak, 0, ${count}))`, rise: 's', x0, length: len }, ALU),
    row('lamel-v', [[at(0), `${z} + 0`], [at(0.5), `${z} + 0.75 * ${rise}`], [at(1), `${z} + 0`], [at(1), `${z} + 2`], [at(0.5), `${z} + 0.75 * ${rise} + 2`], [at(0), `${z} + 2`]], { count: `if(vv, ${count}, 0)`, rise: 's', x0, length: len }, ALU),
    row('lamel-ak', [[at(0), z], [at(0.06), z], [at(1), `${z} + 0.45 * s`], [at(1), `${z} + 0.8 * s`], [at(0.92), `${z} + 0.8 * s`], [at(0), `${z} + 0.3 * s`]], { count: `if(ak, ${count}, 0)`, rise: 's', x0, length: len }, ALU),
    row('lamel-wol', [[at(0.1), `${z} - 0.5`], [at(1), `${z} + 0.45 * s - 0.5`], [at(1), `${z} + 0.45 * s - 0.12 * s`], [at(0.2), `${z} - 0.05 * s`]], { count: `if(ak, ${count}, 0)`, rise: 's', x0, length: len }, WOOL),
  ];
};
const AREA = (b, h) => [wide('b', 'b', 'Breedte', 'Width', b, 200, 6000), wide('h', 'h', 'Hoogte', 'Height', h, 200, 6000)];
const S = size('s', 's', 'Steek van de lamellen', 'Pitch of the blades');
const N = many('n', 'n', 'Aantal lamellen', 'Number of blades');
const N_FIT = (high) => ({ parameter: 'n', expression: fit(high, 'min(0.8 * bd, 0.9 * s)', 's') });
const BD = size('bd', 'd_l', 'Diepte lamel', 'Blade depth');
const grille = (name, s, d, fl, [vv, ak] = [false, false], more = []) => item(`DucoGrille ${name}`, { s, dp: d, fl, bd: Math.round(d * 0.88 * 10) / 10, vv, ak, luik: false }, ['buitenluchtrooster', 'muurrooster', 'gevelrooster', ...more]);
const V = [true, false];
const QUIET = [false, true];
const LOUVRES = [
  make('gevelrooster', ['DucoGrille, gevelrooster', 'DucoGrille, louvre grille'], ['Aluminium lamellenrooster met kader voor een opening in een gevel, voor veel ventilatie.', 'Aluminium louvre grille with a frame for an opening in a facade, for intensive ventilation.'], 'wall', {
    parameters: [...AREA(1000, 800), S, size('dp', 'd', 'Inbouwdiepte', 'Built-in depth'), size('fl', 'f', 'Flens', 'Flange'), BD, ...FORM, flag('luik', 'Geïsoleerd luik erachter', 'Insulated panel behind it'), N], formulas: [N_FIT('h - 6')],
    nodes: [frame('kader', { dp: 'dp', out: 'fl', inn: 3, ft: 2, nt: 2 }), blades(1, [5, 'b - 10'], 3, 'h - 6'), row('luik', square(['dp + 2', 'dp + 72'], [12, 'h - 12']), { count: 'if(luik, 1, 0)', x0: 12, length: 'b - 24' }, 'isolatie-pir')],
    types: [
      grille('Solid 30Z', 37.5, 34.4, 18.2), grille('Solid++ 30Z', 37.5, 38.4, 15, undefined, ['inbraakwerend']), grille('Solid 20Z', 30, 28, 23), grille('Classic 20V', 20, 30, 19, V), grille('Classic 50Z', 65, 62, 48), grille('Classic 50/75Z', 75, 62, 48), grille('Classic 45HP', 50, 62, 48), grille('Classic 50HP', 50, 62, 48), grille('Classic 60HP', 25, 76.5, 33), grille('Classic 70HP', 50, 83, 48),
      grille('Classic 130HP', 50, 158, 48), grille('Classic 70V', 65, 82, 48, V), grille('Acoustic 75Z', 60, 82, 48, QUIET, ['geluiddempend']), grille('Acoustic 75L', 60, 82, 48, QUIET, ['geluiddempend']), grille('Acoustic 150', 150, 158, 48, QUIET, ['geluiddempend']), grille('Acoustic Panel 150', 130, 158, 37, QUIET, ['geluiddempend']), grille('Acoustic Panel 300', 130, 303, 37, QUIET, ['geluiddempend']), grille('Close 35Z', 50, 45, 20, undefined, ['regelbaar']),
      { ...grille('NightVent', 37.5, 43, 30, undefined, ['nachtventilatie', 'spuiventilatie']) },
    ].map((t) => (t.id.endsWith('nightvent') ? { ...t, values: { ...t.values, luik: true } } : t)), preview: 'ducogrille-classic-50z', colours: { luik: LIGHT, 'lamel-ak': GREY },
    sources: [from('intensieve-ventilatie/muur-en-raamroosters/ducogrille-classic'), from('intensieve-ventilatie/muur-en-raamroosters/ducogrille-solid'), from('intensieve-ventilatie/muur-en-raamroosters/ducogrille-acoustic'), { name: 'Duco, brochure louvre grilles', url: 'https://www.duco.eu/Wes/CDN/1/Attachments/Brochure-louvre-grilles-(en)_638229338741281684.pdf', consulted: READ, use: 'De steek, de inbouwdiepte en de flens' }],
    note: 'De maten horen bij de uitvoering met flens (G). De vorm van de lamellen is vereenvoudigd en hun diepte is aangenomen op 88% van de inbouwdiepte. Bij NightVent tekent het rooster een geïsoleerd luik van 70 mm; de totale diepte is daar 115 mm.',
  }),
];
const wall = (name, s, d12, width = 50, thin = 12, [vv, ak] = [false, false], span = 1500) => item(`DucoWall ${name}`, { s, bd: Math.round((d12 - thin) * 10) / 10, mb: width, ov: span, vv, ak }, ['lamellenwand', 'gevelbekleding', 'lamellengevel']);
LOUVRES.push(make('lamellenwand', ['DucoWall, lamellenwand', 'DucoWall, louvre wall'], ['Doorgaande aluminium lamellen op stijlen, als gevel die lucht doorlaat.', 'Continuous aluminium blades on mullions, as a facade that lets air through.'], 'wall', {
  parameters: [...AREA(3000, 2500), S, BD, size('mb', 'b_s', 'Breedte stijl', 'Mullion width'), free('md', 'd_s', 'Diepte stijl', 'Mullion depth', 50, 10), size('ov', 'L_max', 'Grootste overspanning bij 800 Pa', 'Largest span at 800 Pa'), ...FORM, N, many('ns', 'n_s', 'Aantal vakken', 'Number of bays')], formulas: [N_FIT('h'), { parameter: 'ns', expression: 'max(1, round((b - mb) / ov + 0.499))' }],
  nodes: [blades(0, [0, 'b'], 0, 'h'), pose('stijlen', { countX: 'ns + 1', stepX: '(b - mb) / ns' }), on('stijlen', box('stijl', [0, 'mb'], ['bd', 'bd + md'], [0, 'h'], ALU))],
  types: [
    wall('Classic W 20V', 20, 35, 50, 12, V, 1850), wall('Classic W 20Z', 35, 35, 50, 12, undefined, 1200), wall('Classic W 35V', 35, 50, 50, 12, V, 2650), wall('Classic W 45HP', 50, 106, 50, 12, undefined, 1330), wall('Classic W 50Z', 65, 65, 50, 12, undefined, 1550), wall('Classic W 50/75Z', 75, 65, 50, 12, undefined, 1550), wall('Classic W 50HP', 50, 68, 50, 12, undefined, 1100), wall('Classic W 60C', 50, 89, 50, 12, undefined, 1250),
    wall('Classic W 70HP', 50, 87, 50, 12, undefined, 750), wall('Classic W 70V', 65, 87, 50, 12, V, 2150), wall('Classic W 130HP', 50, 145, 50, 12, undefined, 2300), wall('Solid W 30Z', 37.5, 52, 40, 21, undefined, 1970), wall('Acoustic W 75Z', 60, 79, 50, 12, QUIET, 1700), wall('Acoustic W 75L', 60, 79, 50, 12, QUIET, 1650), wall('Acoustic W 150', 150, 154, 50, 12, QUIET, 2150), wall('Acoustic W 300', 150, 334, 50, 50, QUIET, 2150),
    ...[['75', 75], ['112', 112.5], ['150', 150]].flatMap(([m, s]) => [wall(`Screening 55/${m}`, s, 77, 40, 21, undefined, 2050), wall(`Screening 70/${m}`, s, 94.5, 40, 21, undefined, 2400)]), wall('Screening Acoustic', 150, 162, 40, 21, QUIET, 2425),
  ], preview: 'ducowall-classic-w-50z', colours: { stijl: GREY, 'lamel-ak': GREY },
  sources: [from('intensieve-ventilatie/lamellenwandsystemen/ducowall-classic/ducowall-classic-w50z'), from('intensieve-ventilatie/lamellenwandsystemen/ducowall-solid/ducowall-solid-w30z'), from('intensieve-ventilatie/lamellenwandsystemen/ducowall-acoustic/ducowall-acoustic-w75zl')],
  note: 'Het aantal stijlen volgt uit de grootste overspanning bij 800 Pa; reken een echte wand door. De vorm van de lamellen is vereenvoudigd en hun diepte is de inbouwdiepte min de dunste stijl. De steek van de lamelhouders op de stijl is niet getekend.',
}));
LOUVRES.push(make('dakkap', ['DucoRoof, lamellenkap', 'DucoRoof, louvre turret'], ['Kap op een plat dak met lamellen aan vier kanten, voor de aan- of afvoer van lucht.', 'Turret on a flat roof with louvres on four sides, for supply or extract air.'], 'wall', {
  parameters: [wide('b', 'b', 'Breedte', 'Width', 800, 200, 1180), wide('l', 'l', 'Lengte', 'Length', 1000, 200, 2630), wide('h', 'h', 'Hoogte', 'Height', 600, 255, 1600), S, BD, ...FORM, N], formulas: [N_FIT('h - 150')],
  nodes: [
    box('voet', [0, 'b'], [0, 'l'], [0, 70], ALU), ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => box(`hoek-${i + 1}`, x ? ['b - 45', 'b'] : [0, 45], y ? ['l - 45', 'l'] : [0, 45], [70, 'h - 60'], ALU)), sideways('kap', [[[-40, 'h - 60'], ['l + 40', 'h - 60'], ['l + 40', 'h - 45'], ['l / 2', 'h'], [-40, 'h - 45']]], -40, 'b + 80', ALU),
    ...[['voor', 0, 0, 0, 'b'], ['rechts', 90, 'b', 0, 'l'], ['achter', 180, 'b', 'l', 'b'], ['links', 270, 0, 'l', 'l']].flatMap(([id, swing, dx, dy, len]) => [pose(id, { swing, dx, dy }), on(id, blades(2, [45, `${len} - 90`], 72, 'h - 134')[0].map((n) => ({ ...n, id: `${id}-${n.id}`, inputs: n.inputs.map((x) => (x.name === 'profile' ? { ...x, from: `${id}-${x.from}` } : x)) })))]),
  ],
  types: [item('DucoRoof lamellenkap 30Z', { s: 37.5, bd: 30, vv: false, ak: false }, ['dakkap', 'lichtkoepelkap', 'ventilatiekap'], 'ducoroof-30z', 'DucoRoof louvre turret 30Z')], colours: { kap: GREY, hoek: GREY },
  sources: [{ name: 'Duco, brochure louvre grilles', url: 'https://www.duco.eu/Wes/CDN/1/Attachments/Brochure-louvre-grilles-(en)_638229338741281684.pdf', consulted: READ, use: 'De grenzen van de maten en de steek' }], note: 'De kap, de hoekstijlen en de voet zijn aangenomen.',
}));

// --- Air through doors, walls and sloping roofs ----------------------------------------------
const THROUGH = [
  make('deurrooster', ['Duco deurrooster', 'Duco door grille'], ['Rooster in een binnendeur dat lucht doorlaat en niet doorkijkt.', 'Grille in an internal door that lets air through and blocks the view.'], 'wall', {
    parameters: [wide('b', 'b', 'Breedte sparing', 'Opening width', 417, 190, 1200), wide('h', 'h', 'Hoogte sparing', 'Opening height', 200, 48, 1000), wide('dd', 'd', 'Dikte deur', 'Door thickness', 40, 28, 84), S, size('fl', 'f', 'Flens', 'Flange'), size('t', 't', 'Dikte lamel', 'Blade thickness'), N], formulas: [{ parameter: 'n', expression: fit('h - 6', '0.35 * dd', 's') }],
    nodes: [frame('kader', { dp: 'dd', out: 'fl', inn: 3, ft: 2, nt: 1.5 }), frame('tegenkader', { out: 'fl', inn: 3, ft: 2, at: 'dd', back: true, neck: false }), (() => { const z = start(3, 'h - 6', '0.35 * dd', 's'); return row('lamel', [[2, z], ['dd / 2', `${z} + 0.35 * dd - t`], ['dd - 2', z], ['dd - 2', `${z} + t`], ['dd / 2', `${z} + 0.35 * dd`], [2, `${z} + t`]], { count: 'n', rise: 's', x0: 5, length: 'b - 10' }, ALU); })()],
    types: [item('DucoGrille Transfer', { s: 20, fl: 21, t: 1.5 }, ['overstroomrooster', 'deurrooster']), item('DucoGrille Transfer Acoustic', { s: 35, fl: 21, t: 9 }, ['overstroomrooster', 'deurrooster', 'geluiddempend'])], sources: [from('mechanische-ventilatie/luchtdoorvoer')], note: 'Het tegenkader is getekend. De vorm en de dikte van de lamellen zijn aangenomen.',
  }),
  make('doorvent', ['Duco DoorVent', 'Duco DoorVent'], ['Smal overstroomrooster in een binnendeur, met een kap aan beide kanten.', 'Narrow transfer grille in an internal door, with a cover on both sides.'], 'wall', {
    parameters: [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('bs', 'b_s', 'Breedte sparing', 'Opening width'), size('hs', 'h_s', 'Hoogte sparing', 'Opening height'), wide('dd', 'd', 'Dikte deur', 'Door thickness', 40, 37, 47)],
    nodes: [...[['kap-1', -5], ['kap-2', 'dd']].flatMap(([id, y]) => facing(id, [[['-b / 2', 0], ['b / 2', 0], ['b / 2', 'h'], ['-b / 2', 'h']], ...['0.18', '0.55'].map((q) => [['-b / 2 + 14', `${q} * h`], ['b / 2 - 14', `${q} * h`], ['b / 2 - 14', `${q} * h + 0.24 * h`], ['-b / 2 + 14', `${q} * h + 0.24 * h`]])], y, 5, PLASTIC)), facing('koker', [[['-bs / 2', '(h - hs) / 2'], ['bs / 2', '(h - hs) / 2'], ['bs / 2', '(h + hs) / 2'], ['-bs / 2', '(h + hs) / 2']], [['-bs / 2 + 1.5', '(h - hs) / 2 + 1.5'], ['bs / 2 - 1.5', '(h - hs) / 2 + 1.5'], ['bs / 2 - 1.5', '(h + hs) / 2 - 1.5'], ['-bs / 2 + 1.5', '(h + hs) / 2 - 1.5']]], 0, 'dd', PLASTIC)],
    types: [item('DoorVent', { b: 436, h: 58, bs: 417, hs: 48 }, ['overstroomrooster', 'deurrooster'])], material: PLASTIC, colours: { kap: WHITE, koker: DARK }, sources: [from('mechanische-ventilatie/luchtdoorvoer/doorvent')], note: 'De openingen in de kap en de dikte ervan zijn aangenomen.',
  }),
  make('muurventilator', ['Duco Silenzio, ventilatie door de muur', 'Duco Silenzio, ventilation through the wall'], ['Geluiddempende luchttoevoer door een buis in de gevel, met een vlakke binnenkap.', 'Sound-absorbing air supply through a tube in the facade, with a flat indoor cover.'], 'wall', {
    parameters: [size('b', 'b', 'Breedte binnenkap', 'Width of the indoor cover'), size('h', 'h', 'Hoogte binnenkap', 'Height of the indoor cover'), size('dk', 'd_k', 'Diepte binnenkap', 'Depth of the indoor cover'), size('do', 'd_b', 'Diameter buis', 'Tube diameter'), wide('w', 'w', 'Dikte muur', 'Wall thickness', 350, 100, 700)],
    nodes: [
      box('binnenkap', ['-b / 2', 'b / 2'], ['w + 14', 'w + dk'], ['-h / 2', 'h / 2'], PLASTIC), box('achterkant', ['-b / 2 + 14', 'b / 2 - 14'], ['w', 'w + 14'], ['-h / 2 + 14', 'h / 2 - 14'], PLASTIC), node('buis', 'turn', { section: [[0, 'do / 2 - 3'], ['w', 'do / 2 - 3'], ['w', 'do / 2'], [0, 'do / 2']] }, { material: PLASTIC, axis: 'y' }),
      node('demping', 'turn', { section: [[8, 'do / 2 - 28'], ['w', 'do / 2 - 28'], ['w', 'do / 2 - 3'], [8, 'do / 2 - 3']] }, { material: 'generiek', axis: 'y' }), row('buitenrooster', weather(-24, '-do / 2 - 4', 22, 16, 3, 1.5), { count: 11, rise: '(do - 8) / 10', x0: '-do / 2 - 12', length: 'do + 24' }, ALU),
      ...[-1, 1].map((s, i) => box(`buitenkader-${i + 1}`, [`${s} * (do / 2 + 17) - 5`, `${s} * (do / 2 + 17) + 5`], [-26, 0], ['-do / 2 - 14', 'do / 2 + 22'], ALU)),
    ],
    types: [item('Silenzio ZR AK', { b: 350, h: 350, dk: 105, do: 250 }, ['muurrooster', 'suskast', 'gevelventilatie']), item('Silenzio Retro ZR', { b: 350, h: 350, dk: 107, do: 250 }, ['muurrooster', 'suskast', 'renovatie'])], colours: { binnenkap: WHITE, achterkant: DARK, buis: LIGHT, demping: FOAM, buitenrooster: GREY, buitenkader: GREY },
    sources: [from('specifieke-ventilatie-oplossingen/ventilatie-door-de-muur/silenziozrak'), from('specifieke-ventilatie-oplossingen/ventilatie-door-de-muur/silenzio-retro')], note: 'Aangenomen: het buitenrooster, de dikte van de demping en de schaduwrand achter de binnenkap.',
  }),
  make('dakventilatie', ['Duco RoofMax, ventilatie door het dak', 'Duco RoofMax, ventilation through the roof'], ['Regelbare luchttoevoer aan de binnenkant van een hellend dak, onder een ventilatiepan.', 'Adjustable air supply on the inside of a sloping roof, below a ventilation tile.'], 'wall', {
    parameters: [size('b', 'b', 'Breedte', 'Width'), size('l', 'l', 'Lengte langs het dak', 'Length along the roof'), size('dk', 'd', 'Dikte', 'Depth'), slope('a', 'α', 'Dakhelling', 'Roof pitch', 40, 5, 55), wide('w', 'w', 'Dikte dak', 'Roof thickness', 250, 80, 500)],
    nodes: [pose('dak', { lean: 'a' }), on('dak', box('kast', ['-b / 2', 'b / 2'], [0, 'l'], ['-dk', 0], PLASTIC), box('klep', ['-b / 2 + 25', 'b / 2 - 25'], [22, 82], ['-dk - 8', '-dk'], PLASTIC), node('buis', 'turnUp', { section: [[0, 60], [0, 62.5], ['w', 62.5], ['w', 60]], dy: 'l / 2' }, { material: PLASTIC }))],
    types: [item('RoofMax ZR', { b: 320, l: 335, dk: 107 }, ['dakventilatie', 'dakrooster'])], material: PLASTIC, colours: { kast: WHITE, klep: LIGHT, buis: GREY }, sources: [from('specifieke-ventilatie-oplossingen/ventilatie-door-hellend-dak/roofmaxzr')], note: 'De buis van 125 mm door het dak en de klep zijn aangenomen. Geschikt voor een dakhelling van 5 tot 55 graden.',
  }),
];

// --- Solar shading --------------------------------------------------------------------------
/** A blade of w by t about its middle (y, z), at an angle: as an ellipse or as a flat box. */
const about = (points, y, z) => points.map(([u, v]) => [`${y} + (${u}) * w * cos(a) - (${v}) * t * sin(a)`, `${z} - (${u}) * w * sin(a) - (${v}) * t * cos(a)`]);
const OVAL = Array.from({ length: 28 }, (_, i) => (i * Math.PI) / 14).map((q) => [(Math.cos(q) / 2).toFixed(5), (Math.sin(q) / 2).toFixed(5)]);
const FLAT = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
const W = size('w', 'w', 'Breedte lamel', 'Blade width');
const TT = size('t', 't', 'Dikte lamel', 'Blade thickness');
const sun = (name, w, t, ellips, span, a = 0) => item(`DucoSun ${name}`, { w, t, ellips, ov: span, a }, ['zonwering', 'zonweringslamel', 'brise soleil', 'lamellenluifel'], undefined, `DucoSun ${name}`);
const SUN = [
  make('zonwering-lamellen', ['DucoSun, zonwering met lamellen', 'DucoSun, solar shading blades'], ['Vaste aluminium lamellen op dragers voor een raam of gevel.', 'Fixed aluminium blades on carriers in front of a window or facade.'], 'sun', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 3000, 300, 12000), whole('n', 'n', 'Aantal lamellen', 'Number of blades', 5, 1, 40), W, TT, wide('s', 's', 'Steek van de lamellen', 'Pitch of the blades', 250, 30, 1500), { ...slope('a', 'α', 'Hoek van de lamel', 'Angle of the blade', 0, 0, 90), role: 'fixed', default: undefined }, flag('ellips', 'Ellipsvormig', 'Elliptical'), size('ov', 'L_max', 'Grootste overspanning', 'Largest span'), free('v', 'v', 'Vrije ruimte tot de gevel', 'Clearance to the facade', 100, 70), many('ns', 'n_s', 'Aantal vakken', 'Number of bays')].map((p) => (p.default === undefined ? Object.fromEntries(Object.entries(p).filter(([k]) => k !== 'default')) : p)),
    formulas: [{ parameter: 'ns', expression: 'max(1, round((b - 100) / ov + 0.499))' }],
    nodes: [
      row('lamel-ellips', about(OVAL, '-v - w / 2 * cos(a)', 'w / 2 * sin(a) + t / 2 * cos(a)'), { count: 'if(ellips, n, 0)', rise: 's', x0: 0, length: 'b' }, ALU), row('lamel-vlak', about(FLAT, '-v - w / 2 * cos(a)', 'w / 2 * sin(a) + t / 2 * cos(a)'), { count: 'if(ellips, 0, n)', rise: 's', x0: 0, length: 'b' }, ALU),
      pose('dragers', { countX: 'ns + 1', stepX: '(b - 100) / ns', dx: 50 }), on('dragers', box('stijl', [-21, 21], ['-v + 4', '-v + 66'], ['-0.2 * s', '(n - 1) * s + w * sin(a) + t + 40 + 0.2 * s'], ALU)),
      pose('houders', { countX: 'ns + 1', stepX: '(b - 100) / ns', dx: 50, countZ: 'n', stepZ: 's' }), on('houders', box('houder', [-20, 20], ['-v - 0.15 * w * cos(a)', '-v + 4'], ['w / 2 * sin(a) + t / 2 * cos(a) - 6', 'w / 2 * sin(a) + t / 2 * cos(a) + 6'], ALU)),
      pose('ankers', { countX: 'ns + 1', stepX: '(b - 100) / ns', dx: 50, countZ: 2, stepZ: '(n - 1) * s' }), on('ankers', box('anker', [-30, 30], ['-v + 66', 0], ['t / 2', 't / 2 + 40'], ALU)),
    ],
    types: [
      sun('Ellips 100', 100, 26, true, 2650), sun('Ellips 150', 150, 35, true, 3700, 45), sun('Ellips 200', 200, 37, true, 3950, 45), sun('Ellips 250', 250, 43.5, true, 4300, 45), sun('Ellips 300', 300, 50, true, 4650, 45), sun('Cubic 100x20', 100, 20, false, 2950), sun('Cubic 100x37', 100, 37, false, 4300), sun('Cubic 140x37', 140, 37, false, 3950), sun('Cubic 150x30', 150, 30, false, 3550), sun('Cubic 200x37', 200, 37, false, 4000), sun('Cubic 250x37', 250, 37, false, 4350), sun('Cubic 300x37', 300, 37, false, 4200),
      sun('Cubic 300x48 InsertFit', 300, 48, false, 4515), sun('Cubic Design 300', 300, 68, false, 6000), sun('Cubic Design 500', 500, 68, false, 6000), sun('Cubic Design 600', 600, 68, false, 6000), sun('Linear 200', 200, 37, false, 4000, 45), sun('Linear 300', 300, 37, false, 4450, 45),
    ], preview: 'ducosun-ellips-150', colours: { stijl: GREY, houder: DARK, anker: DARK },
    sources: [from('buitenzonwering/architecturale-zonwering/ducosun-ellips'), from('buitenzonwering/architecturale-zonwering/ducosun-cubic'), from('buitenzonwering/architecturale-zonwering/ducosun-cubic-design'), from('buitenzonwering/architecturale-zonwering/ducosun-linear')],
    note: 'De grootste overspanning geldt bij 800 Pa, bij Cubic Design bij 1250 Pa; reken de echte situatie door. Aangenomen: massief getekende lamellen, de stijlen, de houders, de ankers en de hoek van 45 graden bij Ellips vanaf 150 mm.',
  }),
];
const LEAF = [size('fb', 'b_k', 'Breedte kader', 'Frame width'), size('fd', 'd_k', 'Diepte kader', 'Frame depth'), S, size('w', 'w', 'Hoogte lamel', 'Blade height'), steep('a', 'α', 'Hoek van de lamel', 'Angle of the blade'), N];
const LEAF_N = { parameter: 'n', expression: fit('h - 2 * fb', 'w * sin(a)', 's') };
/** A leaf with a frame and slanted blades in it, from x = 0 to b, its middle at y = 0. */
const leaf = (b) => {
  const z = start('fb', 'h - 2 * fb', 'w * sin(a)', 's');
  const [dy, dz] = ['min(w * cos(a), 0.92 * fd)', 'w * sin(a)'];
  return [
    box('kader-links', [0, 'fb'], ['-fd / 2', 'fd / 2'], [0, 'h'], ALU), box('kader-rechts', [`${b} - fb`, b], ['-fd / 2', 'fd / 2'], [0, 'h'], ALU), box('kader-onder', ['fb', `${b} - fb`], ['-fd / 2', 'fd / 2'], [0, 'fb'], ALU), box('kader-boven', ['fb', `${b} - fb`], ['-fd / 2', 'fd / 2'], ['h - fb', 'h'], ALU),
    row('lamel', [[`-(${dy}) / 2`, z], [`-(${dy}) / 2 + 2`, z], [`(${dy}) / 2`, `${z} + ${dz} - 2`], [`(${dy}) / 2`, `${z} + ${dz}`], [`(${dy}) / 2 - 2`, `${z} + ${dz}`], [`-(${dy}) / 2`, `${z} + 2`]], { count: 'n', rise: 's', x0: 'fb', length: `${b} - 2 * fb` }, ALU),
  ];
};
const slide = (range, frameName, blade, fb, fd, s, w, a) => item(`DucoSlide ${range} ${frameName} ${blade}`, { fb, fd, s, w, a }, ['schuifpaneel', 'schuifluik', 'zonwering']);
const FRAMES = [slide('LuxFrame', '40/40', 'Linear 55', 40, 40, 70, 39.4, 33), slide('LuxFrame', '40/40', 'Lux 40 Wood', 40, 40, 70, 53, 53), slide('LuxFrame', '40/40', '40Z', 40, 40, 110, 85, 48), slide('LuxFrame', '40/40', '60F', 40, 40, 75, 51, 55), slide('LuxFrame', '40/80', 'Lux 80 Wood', 40, 80, 100, 65, 37), slide('LuxFrame', '40/80', 'Linear 115', 40, 80, 145, 115, 39), slide('LuxFrame', '45/130', 'Ellips 150', 45, 130, 190, 150, 45), slide('SlimFrame', '5/80', '100D', 5, 80, 140, 100, 45), slide('SlimFrame', '5/80', 'Ellips 100', 5, 80, 140, 100, 45), slide('SlimFrame', '5/40', '40Z', 5, 40, 110, 85, 48), slide('SlimFrame', '5/40', '80D', 5, 40, 100, 70, 61), slide('SlimFrame', '5/40', '60F', 5, 40, 75, 51, 55), slide('SlimFrame', '5/40', 'Linear 55', 5, 40, 70, 39, 33)];
const wood = (types) => types.map((t) => (t.id.endsWith('wood') ? { ...t, colours: { lamel: [0.66, 0.47, 0.3, 0.8] } } : t));
SUN.push(
  make('schuifpaneel', ['DucoSlide, schuifpaneel', 'DucoSlide, sliding panel'], ['Schuivend paneel met aluminium of houten lamellen, als zonwering voor een raam.', 'Sliding panel with aluminium or timber blades, as solar shading in front of a window.'], 'sun', {
    parameters: [wide('b', 'b', 'Breedte paneel', 'Panel width', 1100, 300, 1900), wide('h', 'h', 'Hoogte paneel', 'Panel height', 2500, 500, 4000), ...LEAF], formulas: [LEAF_N], nodes: [leaf('b'), box('rail', ['-0.15 * b', '1.15 * b'], [-24, 24], ['h + 12', 'h + 62'], ALU), box('geleider', ['0.45 * b', '0.55 * b'], [-6, 6], [-22, 0], ALU), box('loopwerk-1', ['0.12 * b', '0.12 * b + 60'], [-9, 9], ['h', 'h + 12'], SHEET), box('loopwerk-2', ['0.88 * b - 60', '0.88 * b'], [-9, 9], ['h', 'h + 12'], SHEET)],
    types: wood(FRAMES), colours: { rail: GREY, geleider: DARK }, sources: [from('buitenzonwering/ducoslide-schuif-vouwpanelen/ducoslide-luxframe'), from('buitenzonwering/ducoslide-schuif-vouwpanelen/ducoslide-slimframe')], note: 'De lamellen zijn als vlakke stroken getekend. Aangenomen: de rail, het loopwerk en de geleider. De grootste maat hangt af van het kader en de lamel; zie de productpagina.',
  }),
  make('vouwpaneel', ['DucoSlide, vouwpaneel', 'DucoSlide, folding panel'], ['Twee of vier panelen met lamellen die opzij vouwen, als zonwering voor een raam.', 'Two or four panels with blades that fold aside, as solar shading in front of a window.'], 'sun', {
    parameters: [wide('lw', 'b_v', 'Breedte vleugel', 'Leaf width', 600, 300, 800), wide('h', 'h', 'Hoogte vleugel', 'Leaf height', 2400, 500, 3000), slope('v', 'β', 'Vouwhoek', 'Folding angle', 35, 0, 85), flag('vier', 'Vier vleugels', 'Four leaves'), ...LEAF], formulas: [LEAF_N],
    nodes: [
      ...[1, 2, 3, 4].flatMap((i) => { const place = `vleugel-${i}`; const odd = i % 2 === 1; const x = `${2 * Math.floor((i - 1) / 2)} * (lw + 4) * cos(v)`; return [pose(place, { dx: odd ? x : `${x} + 2 * (lw + 4) * cos(v)`, swing: odd ? '-v' : '180 + v', ...(i > 2 ? { countX: 'if(vier, 1, 0)' } : {}) }), on(place, leaf('lw').flat(9).map((n) => ({ ...n, id: `${n.id.replace(/-vorm$/, '')}-${i}${n.id.endsWith('-vorm') ? '-vorm' : ''}`, inputs: n.inputs.map((p) => (p.name === 'profile' ? { ...p, from: p.from.replace('lamel-vorm', `lamel-${i}-vorm`) } : p)) })))]; }),
      box('rail', [-30, 'if(vier, 4, 2) * (lw + 4) * cos(v) + 30'], [-24, 24], ['h + 15', 'h + 90'], ALU), box('onderrail', [-30, 'if(vier, 4, 2) * (lw + 4) * cos(v) + 30'], [-24, 24], [-25, -5], ALU),
    ],
    types: [item('DucoSlide BiFold', { vier: false, fb: 40, fd: 40, s: 70, w: 39.4, a: 33 }, ['vouwpaneel', 'vouwluik', 'zonwering']), item('DucoSlide QuadraFold', { vier: true, fb: 40, fd: 40, s: 70, w: 39.4, a: 33 }, ['vouwpaneel', 'vouwluik', 'zonwering'])], colours: { rail: GREY, onderrail: GREY },
    sources: [from('buitenzonwering/ducoslide-schuif-vouwpanelen/ducoslide-bifold-quadrafold')], note: 'De dagmaat is voor BiFold 637 tot 1637 mm en voor QuadraFold 1251 tot 3251 mm. Getekend met lamel Linear 55; andere lamellen kunnen ook. De scharnieren zijn niet getekend.',
  }),
);
const H = wide('h', 'h', 'Hoogte', 'Height', 2000, 300, 6000);
const DROP = { name: 'neer', symbol: 'q', kind: 'number', unit: '%', role: 'instance', default: { number: 60 }, minimum: 0, maximum: 100, names: { nl: 'Doek neer', en: 'Cloth down' } };
/** Cloth, its bottom rail and the guides, in front of y = 0; hk is the height of the box above h. */
const cloth = (y) => [
  box('doek', ['gb - 6', 'b - gb + 6'], [`${y} - 0.5`, `${y} + 0.5`], ['h * (1 - neer / 100) + 45 * neer / 100', 'h + 4'], 'textiel'), box('onderlat', ['gb', 'b - gb'], [`${y} - 13`, `${y} + 13`], ['(h - 45) * (1 - neer / 100)', '(h - 45) * (1 - neer / 100) + 45'], ALU),
  box('geleider-1', [0, 'gb'], [`${y} - gd / 2`, `${y} + gd / 2`], [0, 'h'], ALU), box('geleider-2', ['b - gb', 'b'], [`${y} - gd / 2`, `${y} + gd / 2`], [0, 'h'], ALU),
];
const roll = (y, z) => { const r = `sqrt(dr * dr / 4 + 0.5 * h * (1 - neer / 100) / 3.1416)`; return [node('doekbuis', 'turn', { section: [[8, 0], ['b - 8', 0], ['b - 8', 'dr / 2'], [8, 'dr / 2']], dy: y, dz: z }, { material: ALU }), node('doekrol', 'turn', { section: [[12, 'dr / 2'], ['b - 12', 'dr / 2'], ['b - 12', `max(dr / 2 + 0.5, ${r})`], [12, `max(dr / 2 + 0.5, ${r})`]], dy: y, dz: z }, { material: 'textiel' })]; };
const GUIDE = [size('gb', 'b_g', 'Breedte geleider', 'Guide width'), size('gd', 'd_g', 'Diepte geleider', 'Guide depth'), size('dr', 'd_r', 'Diameter doekbuis', 'Tube diameter')];
const SCREEN_COLOURS = { doek: CLOTH, doekrol: CLOTH, kast: DARK, geleider: DARK, onderlat: DARK, 'kast-kop': DARK };
SUN.push(
  make('screen', ['DucoScreen Front, screen voor het raam', 'DucoScreen Front, screen in front of the window'], ['Doekzonwering in een kast voor het raam, met geleiders langs de zijkanten.', 'Fabric screen in a box in front of the window, with guides along the sides.'], 'sun', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 1800, 664, 6000), H, DROP, size('hk', 'h_k', 'Hoogte kast', 'Box height'), size('dk', 'd_k', 'Diepte kast', 'Box depth'), ...GUIDE],
    nodes: [row('kast', [['-dk', 'h'], ['-dk', 'h + 0.75 * hk'], ['-0.7 * dk', 'h + hk'], [0, 'h + hk'], [0, 'h'], [-2, 'h'], [-2, 'h + hk - 2'], ['-0.7 * dk + 1', 'h + hk - 2'], ['-dk + 2', 'h + 0.75 * hk - 1'], ['-dk + 2', 'h']], { count: 1, x0: 0, length: 'b' }, ALU), sideways('kast-kop-1', [[['-dk + 2', 'h'], ['-dk + 2', 'h + 0.75 * hk - 1'], ['-0.7 * dk + 1', 'h + hk - 2'], [-2, 'h + hk - 2'], [-2, 'h']]], 0, 5, ALU), sideways('kast-kop-2', [[['-dk + 2', 'h'], ['-dk + 2', 'h + 0.75 * hk - 1'], ['-0.7 * dk + 1', 'h + hk - 2'], [-2, 'h + hk - 2'], [-2, 'h']]], 'b - 5', 5, ALU), roll('-dk / 2', 'h + hk / 2'), cloth('-gd / 2 - 2')],
    types: [item('DucoScreen Front 95', { hk: 95, dk: 95, gb: 33.5, gd: 48.5, dr: 63 }, ['zipscreen', 'doekzonwering', 'zonnescherm']), item('DucoScreen Front 150', { hk: 150, dk: 110, gb: 34, gd: 49, dr: 78 }, ['zipscreen', 'doekzonwering', 'zonnescherm']), item('DucoScreen Front 150 Curtain Wall', { hk: 150, dk: 110, gb: 60, gd: 57, dr: 78 }, ['zipscreen', 'doekzonwering', 'vliesgevel'])], colours: SCREEN_COLOURS,
    sources: [from('buitenzonwering/doekzonwering/screens-zonder-ventilatie/ducoscreen-front-95'), from('buitenzonwering/doekzonwering/screens-zonder-ventilatie/ducoscreen-front-150'), from('buitenzonwering/doekzonwering/screens-zonder-ventilatie/ducoscreen-front-150-curtain-wall')], note: 'Front 95 gaat tot 3300 x 3300 mm, Front 150 tot 6000 mm. De maat h is de hoogte onder de kast. De doekbuis hangt af van de breedte. Aangenomen: de wanddikte en de vorm van de kast en de dikte van het doek van 1 mm.',
  }),
  make('screen-kozijn', ['Duco screen op het kozijn', 'Duco screen on the frame'], ['Doekzonwering in een kast boven op het kozijn, met of zonder ventilatierooster.', 'Fabric screen in a box on top of the frame, with or without a ventilator.'], 'sun', {
    parameters: [wide('b', 'b', 'Breedte', 'Width', 1800, 664, 4000), H, DROP, size('hk', 'h_k', 'Hoogte kast', 'Box height'), size('dk', 'd', 'Totale diepte', 'Total depth'), size('km', 'd_max', 'Grootste kozijndiepte', 'Largest frame depth'), flag('vent', 'Met ventilatie', 'With ventilation'), ...GUIDE],
    nodes: [
      row('kast', [['-115', 'h'], ['-115', 'h + hk'], ['dk - 115', 'h + hk'], ['dk - 115', 'h'], ['-15', 'h'], ['-15', 'h + 2'], ['dk - 117', 'h + 2'], ['dk - 117', 'h + hk - 2'], ['-113', 'h + hk - 2'], ['-113', 'h']], { count: 1, x0: 0, length: 'b' }, ALU), roll(-62, 'h + hk / 2'), cloth('-gd / 2 - 16'),
      row('demping', square(['-15', 'dk - 125'], ['h + 0.72 * hk', 'h + hk - 2']), { count: 'if(vent, 1, 0)', x0: 5, length: 'b - 10' }, 'generiek'), row('binnenklep', [['dk - 115', 'h + 0.12 * hk'], ['dk - 103', 'h + 0.2 * hk'], ['dk - 97', 'h + 0.6 * hk'], ['dk - 100', 'h + 0.62 * hk'], ['dk - 106', 'h + 0.24 * hk'], ['dk - 115', 'h + 0.18 * hk']], { count: 'if(vent, 1, 0)', x0: 4, length: 'b - 8' }, ALU),
    ],
    types: [['DucoScreen Top 120', false, 49, { Corto: [95, 156], Basso: [115, 176], Medio: [135, 196], Alto: [155, 216], Largo: [175, 236] }], ['DucoTwin 120 ZR', true, 69, { Corto: [95, 210], Basso: [115, 230], Medio: [135, 250], Alto: [155, 270], Largo: [175, 290] }]].flatMap(([name, vent, gd, sizes]) => Object.entries(sizes).map(([mark, [km, dk]]) => item(`${name} ${mark}`, { hk: 120, dk, km, vent, gb: 33, gd, dr: 78 }, ['zipscreen', 'doekzonwering', ...(vent ? ['raamventilatierooster'] : [])]))),
    preview: 'ducotwin-120-zr-medio', colours: { ...SCREEN_COLOURS, demping: FOAM, binnenklep: WHITE }, sources: [from('buitenzonwering/doekzonwering/screens-zonder-ventilatie/ducoscreen-top-120-fix'), { name: 'Duco, prijslijst ventilatieroosters 2026', url: 'https://www.duco.eu/Wes/CDN/1/Attachments/prijslijst-ventilatieroosters-NL-01.09.2026_639228111504201397.pdf', consulted: READ, use: 'De maten van DucoTwin' }],
    note: 'De maat h is de hoogte onder de kast. Aangenomen: de plaats van het doek in de kast en de vorm van het ventilatiedeel.',
  }),
);

// --- Louvre doors ---------------------------------------------------------------------------
const DOORS = [make('lamellendeur', ['DucoDoor, deur in een lamellenwand', 'DucoDoor, louvre door'], ['Aluminium deur met lamellen, die in een lamellenwand of rooster wegvalt.', 'Aluminium door with blades that blends into a louvre wall or grille.'], 'door', {
  parameters: [wide('b', 'b', 'Breedte kozijn', 'Frame width', 1100, 710, 1600), wide('h', 'h', 'Hoogte kozijn', 'Frame height', 2300, 1500, 3000), size('fb', 'b_k', 'Breedte profiel', 'Profile width'), size('fd', 'd_k', 'Diepte profiel', 'Profile depth'), S, BD, slope('v', 'β', 'Openingshoek', 'Opening angle', 0, 0, 170), ...FORM, N], formulas: [N_FIT('h - 2 * fb - 116')],
  nodes: [
    box('kozijn-links', [0, 'fb'], [0, 'fd'], [0, 'h'], ALU), box('kozijn-rechts', ['b - fb', 'b'], [0, 'fd'], [0, 'h'], ALU), box('kozijn-boven', ['fb', 'b - fb'], [0, 'fd'], ['h - fb', 'h'], ALU), box('dorpel', ['fb', 'b - fb'], [-5, 55], [0, 5], ALU),
    pose('deur', { swing: '-v', dx: 'fb + 4' }), on('deur', box('vleugel-links', [0, 'fb'], [0, 'fd'], [8, 'h - fb - 4'], ALU), box('vleugel-rechts', ['b - 3 * fb - 8', 'b - 2 * fb - 8'], [0, 'fd'], [8, 'h - fb - 4'], ALU), box('vleugel-onder', ['fb', 'b - 3 * fb - 8'], [0, 'fd'], [8, '8 + fb'], ALU), box('vleugel-boven', ['fb', 'b - 3 * fb - 8'], [0, 'fd'], ['h - 2 * fb - 4', 'h - fb - 4'], ALU),
      blades('-bd - 1', [0, 'b - 2 * fb - 8'], 'fb + 8', 'h - 2 * fb - 116'), node('kruk', 'bar', { path: [['b - 2.5 * fb - 8', 0], ['b - 2.5 * fb - 128', 0]], d: 19, di: 0, r: 0, y: 'fd + 45', count: 1, step: 0, dz: 1064 }, { material: 'staal-rvs' }), node('krukhals', 'turn', { section: [['fd', 0], ['fd + 45', 0], ['fd + 45', 9.5], ['fd', 9.5]], dx: 'b - 2.5 * fb - 8', dz: 1064 }, { material: 'staal-rvs', axis: 'y' }), box('slotplaat', ['b - 2.5 * fb - 26', 'b - 2.5 * fb + 10'], ['fd', 'fd + 8'], [964, 1104], 'staal-rvs')),
  ],
  types: [item('DucoDoor Wall, W 50Z', { fb: 50, fd: 50, s: 65, bd: 53, vv: false, ak: false }, ['lamellendeur', 'loopdeur']), item('DucoDoor Louvre, W 50HP', { fb: 54, fd: 50, s: 50, bd: 56, vv: false, ak: false }, ['lamellendeur', 'loopdeur']), item('DucoDoor Grille, 30Z', { fb: 54, fd: 50, s: 37.5, bd: 30, vv: false, ak: false }, ['roosterdeur', 'loopdeur'])], colours: { 'kozijn-links': GREY, 'kozijn-rechts': GREY, 'kozijn-boven': GREY },
  sources: [from('intensieve-ventilatie/ducodoor/ducodoor-wall'), from('intensieve-ventilatie/ducodoor/ducodoor-louvre'), from('intensieve-ventilatie/ducodoor/ducodoor-grille')], note: 'Het hart van de kruk ligt op 1064 mm. Aangenomen: de diepte van het profiel bij Louvre en Grille, de lamel in het voorbeeld, de naden en het beslag. Dubbele deuren zijn er ook, maar niet getekend.',
})];

// --- Ventilation units, valves and controls --------------------------------------------------
const spigot = (id, r, length, at = {}) => node(id, 'turnUp', { section: [[0, `${r} - 1.5`], [0, r], [length, r], [length, `${r} - 1.5`]], ...at }, { material: PLASTIC });
const BODY = [size('b', 'b', 'Breedte', 'Width'), size('h', 'h', 'Hoogte', 'Height'), size('dk', 'd', 'Diepte', 'Depth')];
const COLLAR = size('da', 'd_a', 'Diameter aansluiting', 'Spigot diameter');
const energy = (name, b, h, dk, da) => item(`DucoBox Energy ${name}`, { b, h, dk, da }, ['wtw-unit', 'warmteterugwinning', 'balansventilatie']);
const UNITS = [
  make('afvoerunit', ['DucoBox, afvoerventilator', 'DucoBox, extract ventilation unit'], ['Centrale unit voor mechanische afvoer in een woning, met regelbare aansluitingen.', 'Central unit for mechanical extract in a dwelling, with adjustable connections.'], 'unit', {
    parameters: [...BODY, COLLAR],
    nodes: [
      box('deksel', ['-0.3 * b', '0.3 * b'], ['-dk / 2 - 6', '-dk / 2'], ['-0.3 * h', '0.3 * h'], PLASTIC),
    ].slice(1).concat([box('kast', ['-b / 2', 'b / 2'], ['-dk / 2', 'dk / 2'], ['-h / 2', 'h / 2'], PLASTIC), ...[-1, 1].flatMap((s, i) => [spigot(`aansluiting-${i + 1}`, 'da / 2', 45, { dx: `${s} * b / 4`, dz: 'h / 2' }), spigot(`aansluiting-${i + 3}`, 'da / 2', 45, { dx: `${s} * b / 4`, dz: '-h / 2 - 45' })]), node('aansluiting-5', 'turn', { section: [['b / 2', 'da / 2 - 1.5'], ['b / 2 + 45', 'da / 2 - 1.5'], ['b / 2 + 45', 'da / 2'], ['b / 2', 'da / 2']] }, { material: PLASTIC })]),
    types: [['Silent 2.0', 480, 480, 194], ['Silent Connect', 480, 480, 194], ['Focus', 480, 480, 194], ['Reno', 381, 366, 204]].map(([name, b, h, dk]) => item(`DucoBox ${name}`, { b, h, dk, da: 125 }, ['mv-box', 'woonhuisventilator', 'afzuigbox'])), material: PLASTIC, colours: { kast: WHITE, deksel: DARK, aansluiting: GREY },
    sources: [from('mechanische-ventilatie/ventilatie-units/ducobox-silent-20'), from('mechanische-ventilatie/ventilatie-units/ducobox-silent-connect'), from('mechanische-ventilatie/ventilatie-units/ducoboxfocus'), from('mechanische-ventilatie/ventilatie-units/ducobox-reno')], note: 'Aangenomen: het aantal, de lengte en de plaats van de aansluitingen en het deksel. Het midden van de kast ligt in de oorsprong.',
  }),
  make('wtw', ['DucoBox Energy, wtw-unit', 'DucoBox Energy, heat recovery unit'], ['Unit voor balansventilatie die warmte uit de afvoerlucht terugwint.', 'Balanced ventilation unit that recovers heat from the extract air.'], 'unit', {
    parameters: [...BODY, COLLAR], nodes: [box('kast', ['-b / 2', 'b / 2'], ['-dk', 0], [0, 'h'], SHEET), box('filterdeur', ['-b / 2 + 40', 'b / 2 - 40'], ['-dk - 4', '-dk'], ['0.72 * h', '0.9 * h'], PLASTIC), box('bediening', ['-45', '45'], ['-dk - 3', '-dk'], ['0.58 * h', '0.65 * h'], PLASTIC), ...[-1, 1].flatMap((s, i) => [-1, 1].map((q, j) => spigot(`aansluiting-${2 * i + j + 1}`, 'da / 2', 40, { dx: `${s} * (b / 4)`, dy: `-dk / 2 + ${q} * min(dk / 4, da / 2 + 12)`, dz: 'h' }))), node('condensafvoer', 'turnUp', { section: [[-30, 14], [-30, 16], [0, 16], [0, 14]], dy: '-dk / 2' }, { material: PLASTIC })],
    types: [energy('Comfort D250', 561, 669, 491, 125), energy('Comfort D325', 700, 705, 525, 160), energy('Comfort D350', 756, 800, 584, 180), energy('Comfort D400', 756, 800, 584, 180), energy('Comfort D450', 756, 800, 584, 180), energy('Comfort Plus D250', 565, 669, 491, 125), energy('Comfort Plus D350', 760, 803, 584, 180), energy('Comfort Plus D450', 760, 803, 584, 180), energy('Comfort Plus D550', 760, 803, 584, 180), ...[325, 400, 460, 570].map((n) => energy(`Premium ${n}`, 740, 957, 585, 160)), energy('Sky D275', 670, 1180, 295, 125)].map((t) => (t.id.endsWith('sky-d275') ? { ...t, values: { ...t.values, da: 160 } } : t)),
    preview: 'ducobox-energy-comfort-d325', colours: { kast: WHITE, filterdeur: LIGHT, bediening: BLACK, aansluiting: DARK, condensafvoer: GREY }, material: SHEET, sources: [from('mechanische-ventilatie/ventilatie-units/ducobox-energy-comfort-plus'), from('mechanische-ventilatie/ventilatie-units/ducobox-energy'), from('mechanische-ventilatie/ventilatie-units/ducobox-energy-sky')],
    note: 'De hoogte is de buitenmaat volgens de fabrikant; de aansluitingen staan er hier bovenop. Hun plaats en de verdeling van het front zijn aangenomen. De condensafvoer is 32 mm.',
  }),
  make('dakventilator', ['Duco RoofFan, dakventilator', 'Duco RoofFan, roof fan'], ['Ventilator op een plat dak voor de afvoer uit een gestapeld gebouw.', 'Fan on a flat roof for the extract air of a multi-storey building.'], 'unit', {
    parameters: BODY, nodes: [box('voet', ['-0.36 * b', '0.36 * b'], ['-0.36 * dk', '0.36 * dk'], [0, '0.2 * h'], SHEET), row('schoep', weather('-dk / 2 + 20', '0.22 * h', 14, 9, 2, 1.5), { count: 6, rise: '0.075 * h', x0: '-b / 2 + 20', length: 'b - 40' }, ALU), box('kast', ['-b / 2 + 40', 'b / 2 - 40'], ['-dk / 2 + 40', 'dk / 2 - 40'], ['0.2 * h', '0.72 * h'], SHEET), sideways('kap', [[['-dk / 2', '0.72 * h'], ['dk / 2', '0.72 * h'], ['dk / 2', '0.85 * h'], ['0.3 * dk', 'h'], ['-0.3 * dk', 'h'], ['-dk / 2', '0.85 * h']]], '-b / 2', 'b', PLASTIC)],
    types: [1800, 3000].map((n) => item(`Duco RoofFan ${n}`, { b: 595, h: 297, dk: 580 }, ['dakventilator', 'dakafzuiging'])), material: SHEET, colours: { kap: DARK, kast: GREY, voet: GREY }, sources: [from('mechanische-ventilatie/ventilatie-units/duco-rooffan')], note: 'Alleen de buitenmaten komen van de fabrikant; de vorm is aangenomen. De twee maten zijn even groot; het getal is de grootste luchtstroom in m³/h bij 150 Pa.',
  }),
  make('regelklep', ['Duco Intelli Air Valve, regelklep', 'Duco Intelli Air Valve, control valve'], ['Regelklep in een luchtkanaal met een sensor voor CO₂, vocht of beide.', 'Control valve in a duct with a sensor for CO₂, humidity or both.'], 'damper', {
    parameters: [size('da', 'd_a', 'Diameter kanaal', 'Duct diameter'), size('b', 'b', 'Lengte behuizing', 'Housing length'), size('h', 'h', 'Hoogte behuizing', 'Housing height'), size('dk', 'd', 'Diepte behuizing', 'Housing depth'), slope('v', 'β', 'Stand van de klep', 'Position of the blade', 35, 0, 90)],
    nodes: [tube('huis', '-b / 2', 'b / 2', 'da / 2 - 2', 'da / 2', PLASTIC, {}, { ifc: 'IfcDamper' }), box('behuizing', ['-0.3 * b', '0.3 * b'], ['-da / 2 - 24', '-da / 2'], ['-h / 2', 'h / 2'], PLASTIC), pose('klep-stand', { swing: '90 - v' }), on('klep-stand', turn('klep', [[-1.5, 0], [1.5, 0], [1.5, 'da / 2 - 4'], [-1.5, 'da / 2 - 4']], PLASTIC, {}, { ifc: 'IfcDamper' }))],
    types: [item('Intelli Air Valve 125', { da: 125, b: 192, h: 150, dk: 138 }, ['regelklep', 'zoneklep', 'CO2-klep']), item('Intelli Air Valve 160', { da: 160, b: 220, h: 183, dk: 138 }, ['regelklep', 'zoneklep', 'CO2-klep'])], material: PLASTIC, colours: { huis: GREY, behuizing: DARK, klep: LIGHT }, sources: [from('mechanische-ventilatie/intelligente-regelklep/intelli-air-valve')], note: 'Aangenomen: de plaats en de dikte van de behuizing op de klep en het klepblad.',
  }),
  make('afvoerventiel', ['DucoVent, afvoerventiel', 'DucoVent, extract valve'], ['Rond of vierkant ventiel in plafond of wand voor de afvoer van lucht.', 'Round or square valve in a ceiling or wall for extract air.'], 'valve', {
    parameters: [size('df', 'd_f', 'Maat voorkant', 'Size of the face'), zero(size('u', 'u', 'Uitsteek in de ruimte', 'Projection into the room')), size('k', 'd_k', 'Diameter kraag', 'Collar diameter'), size('t', 'h', 'Inbouwdiepte', 'Built-in depth'), size('ds', 'd_s', 'Diameter schijf', 'Disc diameter'), flag('vier', 'Vierkante voorkant', 'Square face')],
    nodes: [
      node('kraag', 'turnUp', { section: [[0, 'k / 2 - 2'], [0, 'k / 2'], ['t', 'k / 2'], ['t', 'k / 2 - 2']] }, { material: PLASTIC }), node('rand', 'turnUp', { section: [['-max(1, 0.35 * u)', 'k / 2 - 2'], ['-max(1, 0.35 * u)', '0.97 * df / 2'], [0, 'df / 2'], [0, 'k / 2 - 2']] }, { material: SHEET }), node('schijf', 'turnUp', { section: [['-max(1.2, u)', 0], ['-max(1.2, u)', '0.92 * ds / 2'], ['-0.6 * max(1.2, u)', 'ds / 2'], ['8 - u', '0.8 * ds / 2'], ['8 - u', 0]] }, { material: SHEET }), node('as', 'turnUp', { section: [['8 - u', 0], ['t', 0], ['t', 4], ['8 - u', 4]] }, { material: SHEET }),
      box('plaat', ['-df / 2', 'df / 2'], ['-df / 2', 'df / 2'], ['-u', '3 - u'], SHEET),
    ],
    constraints: [...shown(['rand', 'schijf'], 'if(vier, 0, 1) > 0'), ...shown(['plaat'], 'vier')],
    types: [['Basic', 170, 12, 119, 45, 90], ['Comfort', 190, 24, 119, 38, 100], ['Premium Trim', 145, 1.5, 118, 68.5, 74], ['Premium Trimless', 108, 0, 107, 74, 74], ['ZR Hygro', 180, 20, 119, 24, 100]].map(([name, df, u, k, t, ds]) => item(`DucoVent ${name}`, { df, u, k, t, ds, vier: false }, ['afzuigventiel', 'plafondventiel', 'Ø125'])).concat([['Design AK 180', 180], ['Design AK 215 XL', 215]].map(([name, df]) => item(`DucoVent ${name}`, { df, u: 21, k: 119, t: 44.5, ds: 100, vier: true }, ['afzuigventiel', 'plafondventiel', 'Ø125']))),
    preview: 'ducovent-comfort', material: SHEET, colours: { rand: WHITE, schijf: WHITE, plaat: WHITE, kraag: DARK }, sources: ['basic', 'comfort', 'design-ak', 'premium-trim', 'premium-trimless', 'zr-hygro'].map((p) => from(`mechanische-ventilatie/afvoerventielen/ducovent-${p}`)), note: 'Alle ventielen passen op een kanaal van 125 mm. Het plafond ligt op z = 0. Aangenomen: de schijf van Basic, Comfort en ZR, de uitsteek van Basic en ZR en de inbouwdiepte van Basic. Bij Premium Trimless komt nog een pleisterring van 190 mm.',
  }),
  make('bediening', ['Duco bediening en ruimtesensor', 'Duco control switch and room sensor'], ['Schakelaar of sensor op de wand waarmee de ventilatie geregeld wordt.', 'Switch or sensor on the wall that controls the ventilation.'], 'control', {
    parameters: [size('b', 'b', 'Breedte afdekraam', 'Cover frame width'), size('m', 'm', 'Maat module', 'Module size'), size('dk', 'd', 'Diepte', 'Depth'), flag('sensor', 'Met sensor', 'With sensor')],
    nodes: [facing('raam', [[['-b / 2', '-b / 2'], ['b / 2', '-b / 2'], ['b / 2', 'b / 2'], ['-b / 2', 'b / 2']], [['-m / 2', '-m / 2'], ['m / 2', '-m / 2'], ['m / 2', 'm / 2'], ['-m / 2', 'm / 2']]], -10, 10, PLASTIC), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z], i) => box(`toets-${i + 1}`, [`${x} * m / 4 - m / 4 + 0.4`, `${x} * m / 4 + m / 4 - 0.4`], [-12, -2], [`${z} * m / 4 - m / 4 + 0.4`, `${z} * m / 4 + m / 4 - 0.4`], PLASTIC)), box('module', [-25, 25], [0, 'dk - 12'], [-25, 25], PLASTIC), box('sensorspleet', [-14, 14], [-12.4, -12], ['-m / 2 + 5', '-m / 2 + 8'], PLASTIC)],
    constraints: shown(['sensorspleet'], 'sensor'), types: [item('Duco bedieningsschakelaar, batterij', { b: 83, m: 69, dk: 17, sensor: false }, ['ventilatieschakelaar', 'draadloos'], undefined, 'Duco control switch, battery'), item('Duco bedieningsschakelaar, bedraad', { b: 83, m: 69, dk: 55.5, sensor: false }, ['ventilatieschakelaar'], undefined, 'Duco control switch, wired'), item('Duco CO2-ruimtesensor', { b: 83, m: 69, dk: 55.5, sensor: true }, ['CO2-sensor', 'ruimtesensor'], undefined, 'Duco CO2 room sensor'), item('Duco vochtruimtesensor', { b: 83, m: 69, dk: 55.5, sensor: true }, ['vochtsensor', 'ruimtesensor'], undefined, 'Duco humidity room sensor')],
    material: PLASTIC, colours: { raam: WHITE, toets: WHITE, module: DARK, sensorspleet: BLACK }, sources: [from('mechanische-ventilatie/sturingscomponenten/bedieningen-ruimtesensoren')], note: 'Met een zwart afdekraam is de maat 85 mm. Aangenomen: de dikte van het raam, de toetsen en het deel in de inbouwdoos.',
  }),
];

export const FAMILIES = tidy([...WINDOWS, ...LOUVRES, ...THROUGH, ...SUN, ...DOORS, ...UNITS]);
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-duco.mjs')) writeFamilies(FAMILIES);
