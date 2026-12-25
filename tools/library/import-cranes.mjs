// Makes the cranes: ten telescopic cranes, a folding crane, a tower crane and a
// self-erecting crane, each with the load chart of one crane of its kind.
// The main sizes and the loads were read from data sheets of makers and hirers; the shape
// between those sizes is our own. The charts are in sources/cranes.
//   node tools/library/import-cranes.mjs
import { readFileSync } from 'node:fs';
import { IFC, T, free, size, type, writeFamilies } from './import-library-parts.mjs';
import { across, axles, block, both, craneCab, disc, hookBlock, lattice, line, lorryCab, on, painted, plan, pose, ram, ringed, rods, round, side, skirt } from './machines.mjs';

export const READ = '2026-12-24';
const REASON = 'Materieel voor de uitvoering; NL-SfB deelt onderdelen van het gebouw in.';
export const PROXY = [IFC('IfcBuildingElementProxy'), { system: 'NL-SfB 2005', reason: REASON }];
export const yes = (name, symbol, nl, en) => ({ name, symbol, kind: 'boolean', unit: '1', role: 'instance', default: { boolean: true }, names: T(nl, en) });
export const turned = (name, symbol, nl, en, value, minimum, maximum) => ({ name, symbol, kind: 'number', unit: 'deg', role: 'instance', default: { number: value }, minimum, maximum, names: T(nl, en) });
const worked = (name, symbol, nl, en) => ({ name, symbol, kind: 'length', unit: 'mm', role: 'computed', names: T(nl, en) });
export const mass = (name, symbol, nl, en) => ({ name, symbol, kind: 'number', unit: 'kg', role: 'fixed', names: T(nl, en) });

/** The load chart as the library keeps it: for each boom length the radii and the loads in tonnes. */
// `nearest` is how close the trolley of a level jib comes; from there to the first row the largest load holds.
function chartOf(file, { crane, setup, source, nearest, ...more }) {
  const { lengths, rows } = JSON.parse(readFileSync(new URL(`sources/cranes/${file}.json`, import.meta.url), 'utf8'));
  const columns = lengths.map((length, i) => { const own = rows.filter((r) => r[i + 1] !== null); if (nearest) own.unshift([nearest, ...own[0].slice(1)]); return { length, radii: own.map((r) => r[0]), loads: own.map((r) => r[i + 1]) }; });
  return { crane, setup: T(...setup), source: source.name, url: source.url, consulted: READ, ...(lengths.length > 1 ? { lengthParameter: 'lg' } : {}), radiusParameter: 'R', ...more, columns };
}
const CHART_NOTE = 'De tabel geldt voor één kraan in één opstelling. Gebruik voor een hijsplan altijd de tabel van de kraan die komt.';

/** The lorry under a crane: chassis, cab, wheels and outriggers. */
function carrier({ wide: B, tyre: [D, W], front, rear, axle, out }, { deck, cabTop, pedestal, paint = 'yellow' }) {
  const first = Math.max(...axle);
  const cab = Math.min(2050, front - 330 > first + D / 2 ? front - first - D / 2 - 110 : 1400);
  const cabBack = front - cab;
  const ahead = out.right[0] > first;
  const engineLong = Math.min(1500, cabBack - 1500);
  return [
    skirt('spatbord', [rear + 120, cabBack - 30], [deck - 620, deck], axle, D, B / 2, 40, 'grey'),
    block('dek', [rear + 60, cabBack - 30], [-B / 2 + 42, B / 2 - 42], [deck - 46, deck], 'grey'),
    side('dekrand', [[rear + 60, deck], [cabBack - 30, deck], [cabBack - 30, deck + 36], [rear + 60, deck + 36]], -B / 2, 30 - B / 2, 'dark'),
    block('chassis', [rear + 80, cabBack + 500], [-(B / 2 - W - 130), B / 2 - W - 130], [D * 0.42, deck - 46], 'dark', 40),
    lorryCab(front, B - 60, 560, cabTop, cab, paint, { cut: ahead || cab < 1700 ? 620 : 380 }),
    side('motorkap', [[cabBack - 60, deck], [cabBack - 60, cabTop - 120], [cabBack - engineLong + 200, cabTop - 160, 80], [cabBack - engineLong, cabTop - 420, 80], [cabBack - engineLong, deck]], 80 - B / 2, B / 2 - 80, paint),
    rods('motorkap-rooster', both((s) => Array.from({ length: 6 }, (_, i) => [[cabBack - 240, s * (B / 2 - 78), deck + 180 + i * 70], [cabBack - engineLong + 260, s * (B / 2 - 78), deck + 180 + i * 70]])).flat(), 30, 'dark', 4),
    disc('uitlaat', 'z', 170, deck, cabTop + 40, 'chrome', [cabBack - engineLong - 170, B / 2 - 330, 0], 10),
    round('uitlaat-demper', 'z', [[deck + 60, 0], [cabTop - 420, 0], [cabTop - 420, 120], [cabTop - 450, 150], [deck + 90, 150], [deck + 60, 120]], 'chrome', [cabBack - engineLong - 170, B / 2 - 330, 0]),
    axles('wiel', axle, B - W - 20, D, W, { nuts: 10 }, 'wagen'),
    // The outriggers: a housing across the chassis, a beam in two stages and a jack with its foot.
    out.star ? both((s, k) => [out.right, out.left][k ? 1 : 0].map((x, i) => swung(`stempel-${2 * k + i + 1}`, [out.star[i], s * (B / 2 - 290)], [x, (s * out.wide) / 2], { B, deck, foot: out.foot })))
      : [out.right.map((x, i) => stage(`stempel-${i + 1}`, x, -1, { B, deck, st: out.wide / 2, foot: out.foot })), out.left.map((x, i) => stage(`stempel-${i + 3}`, x, 1, { B, deck, st: out.wide / 2, foot: out.foot }))],
    side('achterbumper', [[rear, 620, 30], [rear + 160, 620, 30], [rear + 160, 940, 30], [rear, 940, 30]], 30 - B / 2, B / 2 - 30, 'grey'),
    both((s, i) => block(`achterlicht-${i + 1}`, [rear - 26, rear + 2], [s * (B / 2 - 260) - 200, s * (B / 2 - 260) + 200], [720, 850], 'signal')),
    both((s, i) => block(`achterlicht-richting-${i + 1}`, [rear - 27, rear + 2], [s * (B / 2 - 110) - 40, s * (B / 2 - 110) + 40], [722, 848], 'amber')),
    block('kenteken-achter', [rear - 12, rear + 2], [-260, 260], [650, 760], 'plate'),
    disc('trekhaak', 'x', 120, rear - 180, rear, 'dark', [0, 0, 560], 10),
    // Boxes and ladders where there is room between the wheels.
    gaps(axle, D).flatMap(([x0, x1], i) => {
      const [a, z] = [[x0 + 60, x1 - 60].map(Math.round), [560, deck - 660]];
      if (out.right.concat(out.left).some((x) => x > a[0] - 330 && x < a[1] + 330) || a[1] - a[0] < 500) return [];
      return [both((s, k) => block(`kist-${2 * i + k + 1}`, a, [s > 0 ? B / 2 - 560 : 40 - B / 2, s > 0 ? B / 2 - 40 : 560 - B / 2], z, 'grey', 50)),
        rods(`kist-lijst-${i + 1}`, both((s) => [[[a[0] + 90, s * (B / 2 - 36), z[1] - 120], [a[1] - 90, s * (B / 2 - 36), z[1] - 120]]]).flat(), 22, 'dark')];
    }),
    both((s, i) => { const x = cabBack - 480; const y = s * (B / 2 + 24); const low = axle.some((v) => Math.abs(v - x) < D / 2 + 260) ? deck : 620; return rods(`ladder-${i + 1}`, [[[x - 200, y, low - 20], [x - 200, y, deck + 700]], [[x + 200, y, low - 20], [x + 200, y, deck + 700]], [[x - 200, y, deck + 700], [x + 200, y, deck + 700]], ...[640, 920, 1200].filter((z) => z > low).map((z) => [[x - 200, y, z], [x + 200, y, z]])], 32, 'zinc'); }),
    rods('markering', both((s) => axle.map((x) => [[x - 60, s * (B / 2 + 2), deck - 60], [x + 60, s * (B / 2 + 2), deck - 60]])).flat(), 44, 'amber', 4),
    disc('draaikrans-onder', 'z', 1.52 * pedestal, deck - 200, deck + 60, 'grey', [0, 0, 0], 20),
  ];
}

// Telescopic cranes. Along x from the middle of the turntable, the front to +x; the whole then
// turns round, so that a drawing shows the left side of the crane, as its maker does.
const WA = 'if(werk, w, 0)';
function telescopic(c) {
  const { wide: B, high: H, tyre: [D, W], front, rear, axle, boom, out } = c;
  const [h, b] = boom.size;
  const pz = H - h / 2 - 150;
  const La = `if(werk, lg, ${boom.from})`;
  const Lh = `(${La} - ${boom.tail ?? 0})`;
  const deck = Math.max(1450, D + 190);
  const cabTop = Math.min(2720, pz - h / 2 - 60);
  const wagon = carrier(c, { deck, cabTop, pedestal: boom.pedestal });

  // The upper structure, that turns.
  const [half, a, top] = [b / 2 + 45, boom.behind, pz + 230];
  const z0 = deck + 170;
  const back = c.body ?? c.swing;
  // The largest cranes carry a counterweight that is wider than the lorry; it comes on lorries of its own.
  const { wide: bw, deep } = c.ballast ?? { wide: B - 80, deep: 880 };
  const cheek = [[720, z0], [720, z0 + 260, 60], [-a + 460, top - 60, 160], [-a + 200, top, 160], [-a - 260, top, 160], [-a - 460, pz - 260, 120], [Math.min(-a - 620, -back + 900), z0 + 260, 80], [Math.min(-a - 620, -back + 900), z0]];
  const slabs = c.slabs;
  const slab = Math.min(330, (pz + 40 - z0) / slabs);
  const upper = [
    round('draaikrans', 'z', [[deck + 60, 0], [z0, 0], [z0, 0.7 * boom.pedestal], [deck + 130, 0.72 * boom.pedestal], [deck + 130, 0.76 * boom.pedestal], [deck + 60, 0.76 * boom.pedestal]], 'dark'),
    rods('draaikrans-bout', Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).map((t) => [[0.735 * boom.pedestal * Math.cos(t), 0.735 * boom.pedestal * Math.sin(t), deck + 125], [0.735 * boom.pedestal * Math.cos(t), 0.735 * boom.pedestal * Math.sin(t), deck + 155]]), 40, 'light', 6),
    plan('bovenwagen-vloer', [[1150, -B / 2 + 90, 120], [1150, B / 2 - 90, 120], [-back + 900, B / 2 - 90], [-back + 900, 90 - B / 2]], z0, z0 + 70, 'yellow'),
    both((s, i) => side(`bovenwagen-wang-${i + 1}`, cheek, s > 0 ? half : -half - 50, s > 0 ? half + 50 : -half, 'yellow')),
    disc('giek-scharnier', 'y', 230, -half - 120, half + 120, 'chrome', [-a, 0, pz], 16),
    both((s, i) => disc(`giek-scharnier-kap-${i + 1}`, 'y', 380, s > 0 ? half + 50 : -half - 90, s > 0 ? half + 90 : -half - 50, 'yellow', [-a, 0, pz], 12)),
    pose('ballast', { countX: c.ballast ? 'if(werk, 1, 0)' : 1 }),
    on('ballast', Array.from({ length: slabs }, (_, i) => plan(`ballast-${i + 1}`, [[-c.swing, -bw / 2, 420], [-c.swing, bw / 2, 420], [deep - c.swing, bw / 2, 60], [deep - c.swing, -bw / 2, 60]], z0 + 75 + i * slab, z0 + 63 + (i + 1) * slab, 'dark'))),
    on('ballast', rods('ballast-oog', both((s) => [[-c.swing + 440, s * (B / 2 - 420)]]).flat().flatMap(([x, y]) => line([x - 70, y, z0 + 60 + slabs * slab], [x - 70, y, z0 + 170 + slabs * slab], [x + 70, y, z0 + 170 + slabs * slab], [x + 70, y, z0 + 60 + slabs * slab])), 40, 'chrome')),
    // The winch between the cheeks, wound with rope.
    round('lier', 'y', [[-half + 40, 0], [half - 40, 0], [half - 40, 330], [half - 70, 330], [half - 70, 245], ...Array.from({ length: 14 }, (_, i) => half - 80 - ((i + 0.5) * (2 * half - 160)) / 14).flatMap((y) => [[y + 12, 245], [y, 258], [y - 12, 245]]), [70 - half, 245], [70 - half, 330], [40 - half, 330]], 'rope', [-back + 1330, 0, z0 + 480]),
    craneCab('kraancabine', 60, B / 2 - 480, z0 + 70, 880),
    block('hydrauliek', [-back + 960, 640], [90 - B / 2, -half - 110], [z0 + 72, z0 + 960], 'yellow', 90),
    rods('hydrauliek-rooster', Array.from({ length: 8 }, (_, i) => [[-back + 1150, 88 - B / 2, z0 + 220 + i * 74], [180, 88 - B / 2, z0 + 220 + i * 74]]), 30, 'dark', 4),
    rods('bovenwagen-leuning', [[1080, 660], [-back + 980, 660]].flatMap(([x]) => [[[x, 110 - B / 2, z0 + 70], [x, 110 - B / 2, z0 + 1160]]]).concat([[[1080, 110 - B / 2, z0 + 1160], [-back + 980, 110 - B / 2, z0 + 1160]]]), 34, 'zinc'),
    ram('topcilinder', [820, 0, z0 + 190], [`${-a} + ${boom.push} * cos(${WA}) + ${h / 2 + 90} * sin(${WA})`, 0, `${pz} + ${boom.push} * sin(${WA}) - ${h / 2 + 90} * cos(${WA})`], boom.ram),
    disc('topcilinder-voet', 'y', 260, -half, half, 'dark', [820, 0, z0 + 190], 12),
  ];

  // The boom: its sections slide out alike. In its own pose x runs along the boom.
  const n = boom.sections;
  const [collar, nose] = [170, 560];
  const base = boom.from - (boom.tail ?? 0) - nose - (n - 1) * collar;
  const slide = `(${La} - ${boom.from}) / ${n - 1}`;
  const end = (k) => (k ? `${base + k * collar} + ${k} * ${slide}` : `${base}`);
  const shape = (hh, bb) => { const [y, z] = [bb / 2, hh / 2]; return [...Array.from({ length: 13 }, (_, i) => Math.PI + (i * Math.PI) / 12).map((t) => [Math.round(y * Math.cos(t)), Math.round(-0.12 * hh + 0.38 * hh * Math.sin(t))]), [y, z - 0.14 * hh], [y - 0.14 * bb, z], [0.14 * bb - y, z], [-y, z - 0.14 * hh]]; };
  const [dh, db] = [(h * 0.42) / (n - 1), (b * 0.4) / (n - 1)];
  const [hn, bn] = [h - (n - 1) * dh, b - (n - 1) * db];
  const sheave = Math.min(560, Math.max(380, 0.75 * hn + 60));
  const telescope = [
    Array.from({ length: n }, (_, k) => {
      const [hh, bb] = [h - k * dh, b - k * db];
      const from = k ? `${end(k - 1)} - 260` : '-520';
      return [across(`giek-${k + 1}`, shape(hh, bb), from, end(k), 'yellow'), k < n - 1 ? across(`giek-kraag-${k + 1}`, shape(hh + 46, bb + 46), `${end(k)} - 130`, `${end(k)} + 6`, 'yellow') : null, k ? rods(`giek-glijlijst-${k + 1}`, both((s) => [[[`${end(k - 1)} + 20`, s * 0.28 * bb, hh / 2], [`${end(k)} - 135`, s * 0.28 * bb, hh / 2]]]).flat(), 26, 'dark', 4) : null];
    }),
    on('giekkop', both((s, i) => side(`giekkop-wang-${i + 1}`, [[-60, -0.42 * hn, 40], [nose - 30, -0.95 * hn, 90], [nose + 190, -0.8 * hn, 120], [nose + 210, 0.1 * hn, 120], [nose + 40, 0.56 * hn, 90], [-60, 0.5 * hn, 40]], s > 0 ? 0.42 * bn : -0.42 * bn - 40, s > 0 ? 0.42 * bn + 40 : -0.42 * bn, 'yellow')),
      Array.from({ length: 4 }, (_, i) => { const y = (i - 1.5) * 0.19 * bn; return round(`giekkop-schijf-${i + 1}`, 'y', [[y - 24, 0], [y + 24, 0], [y + 24, sheave / 2], [y, sheave / 2 - 30], [y - 24, sheave / 2]], 'dark', [nose, 0, 0]); }),
      Array.from({ length: 2 }, (_, i) => { const y = (i - 0.5) * 0.3 * bn; return round(`giekkop-geleideschijf-${i + 1}`, 'y', [[y - 22, 0], [y + 22, 0], [y + 22, 0.32 * sheave], [y, 0.27 * sheave], [y - 22, 0.32 * sheave]], 'dark', [nose - 180, 0, 0.56 * hn + 40]); }),
      disc('giekkop-as', 'y', 110, -0.42 * bn - 70, 0.42 * bn + 70, 'chrome', [nose, 0, 0], 8),
      rods('giekkop-windmeter', [[[nose - 60, 0.3 * bn, 0.5 * hn], [nose - 60, 0.3 * bn, 0.5 * hn + 420]], [[nose - 150, 0.3 * bn, 0.5 * hn + 400], [nose + 30, 0.3 * bn, 0.5 * hn + 400]]], 26, 'dark')),
    rods('hijskabel', [[[-300, 0, h / 2 + 60], [`${Lh} - 180`, 0, `${h / 2 + 60}`]]], 24, 'rope'),
    rods('hijskabel-steun', [[[base - 150, -90, h / 2 - 10], [base - 150, -90, h / 2 + 110]], [[base - 150, 90, h / 2 - 10], [base - 150, 90, h / 2 + 110]], [[base - 150, -90, h / 2 + 110], [base - 150, 90, h / 2 + 110]]], 36, 'dark'),
    // The folding jib, carried along beside the boom.
    c.jib ? [on('hulpgiek-plaats', lattice('hulpgiek', 'square', { length: c.jib, bays: Math.round(c.jib / 620), b: 420, h: 620, b1: 300, h1: 380, z1: 90, chord: 62, brace: 34 }, 'yellow')),
      rods('hulpgiek-beugel', [0.22, 0.75].flatMap((t) => [[[700 + t * c.jib, -b / 2 + 30, -0.1 * h], [700 + t * c.jib, -b / 2 - 330, -0.1 * h]]]), 70, 'dark', 4)] : null,
    rods('giek-hydrauliek', both((s) => [[[200, s * (b / 2 + 26), 0.1 * h], [base - 260, s * (b / 2 + 26), 0.1 * h]]]).flat(), 40, 'hose'),
    disc('kabelhaspel', 'y', 620, -b / 2 - 150, -b / 2 - 40, 'dark', [1500, 0, 0.05 * h], 12),
    block('giek-lamp', [base - 520, base - 340], [-b / 2 - 150, -b / 2 - 10], [-0.42 * h - 60, -0.42 * h + 80], 'lamp'),
  ];
  const head = [`${-a} + ${Lh} * cos(${WA})`, `${pz} + ${Lh} * sin(${WA})`];
  const falls = 'if(werk, max(900, min(hk, (Hk + hk) - 1500)), 1100)';
  const spread = [-0.285, -0.095, 0.095, 0.285].map((k) => k * bn);
  const nodes = [
    pose('wagen', { swing: 180 }), on('wagen', wagon),
    pose('boven', { swing: 'if(werk, s, 0)' }, 'wagen'), on('boven', upper),
    pose('giek', { lean: WA, dx: -a, dz: pz }, 'boven'), pose('giekkop', { dx: `${Lh} - ${nose}` }, 'giek'), c.jib ? pose('hulpgiek-plaats', { dx: 700, dy: -b / 2 - 560, dz: -0.42 * h }, 'giek') : null, on('giek', telescope),
    pose('haak', { dx: head[0], dz: `${head[1]} - ${falls}` }, 'boven'),
    on('boven', rods('hijsstreng', spread.flatMap((y) => both((s) => [[`${head[0]} + ${s * 0.46 * sheave}`, y, head[1]], [`${head[0]} + ${s * 0.4 * sheave}`, 0.9 * y, `${head[1]} - ${falls}`]])), 22, 'rope')),
    on('haak', hookBlock('haakblok', c.hook ?? 520, 3)),
  ];
  const { nodes: made, colours } = painted(...nodes);
  const span = [boom.from, boom.to];
  return {
    id: `telescoopkraan-${c.id}`, name: [`Telescoopkraan ${c.tonnes} t`, `Telescopic crane ${c.tonnes} t`], text: [`Mobiele telescoopkraan met ${axle.length} assen en een giek tot ${dutch(boom.to / 1000)} m, met lastentabel.`, `Mobile telescopic crane with ${axle.length} axles and a boom of up to ${boom.to / 1000} m, with its load chart.`],
    folder: 'terrein', category: 'site', lod: 350, preview: 'standaard', material: 'staal', classification: PROXY,
    parameters: [mass('mq', 'Q', 'Grootste hijslast', 'Largest load'), { name: 'as', symbol: 'n', kind: 'integer', unit: '1', role: 'fixed', names: T('Aantal assen', 'Number of axles') }, size('l', 'l', 'Lengte wagen', 'Carrier length'), size('b', 'b', 'Breedte wagen', 'Carrier width'), size('h', 'h', 'Hoogte in rijstand', 'Height on the road'),
      size('ls', 'l_s', 'Stempelbasis, lengte', 'Outrigger base, length'), size('bs', 'b_s', 'Stempelbasis, breedte', 'Outrigger base, width'), size('Rb', 'R_b', 'Zwenkstraal ballast', 'Counterweight radius'),
      yes('werk', 'werk', 'Op stempels, giek omhoog', 'On outriggers, boom up'), { ...free('lg', 'l_g', 'Gieklengte', 'Boom length', c.show.length, span[0]), maximum: span[1] }, turned('w', 'w', 'Giekhoek', 'Boom angle', c.show.angle, 0, 83), turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180), { ...free('hk', 'h_k', 'Haak onder de giekkop', 'Hook below the boom head', 5000, 900), maximum: 60000 },
      { ...worked('R', 'R', 'Vlucht', 'Radius') }, { ...worked('Hk', 'H_k', 'Haakhoogte', 'Hook height') }],
    formulas: [{ parameter: 'R', expression: `if(werk, ${head[0]}, 0)` }, { parameter: 'Hk', expression: `if(werk, ${head[1]} - hk, 0)` }],
    nodes: made, colours,
    types: [type(`Telescoopkraan ${c.tonnes} t, giek ${dutch(boom.to / 1000)} m`, `Telescopic crane ${c.tonnes} t, boom ${boom.to / 1000} m`, { mq: c.tonnes * 1000, as: axle.length, l: front - rear, b: B, h: H, ls: Math.round(out.right[0] - out.right[1]), bs: out.wide, Rb: c.swing }, [`${c.model}`, 'mobiele kraan', 'autokraan', `${c.tonnes} tonner`], 'standaard')],
    sources: [{ ...c.source, consulted: READ, use: 'De hoofdmaten en de lastentabel' }],
    note: `De hoofdmaten en de lasten zijn overgenomen van ${c.model}; ${c.assumed ?? ''}de vorm ertussen is een eigen, algemene vorm. ${CHART_NOTE}`,
    loadChart: chartOf(c.id, { crane: c.model, setup: c.setup, source: c.source, angleParameter: 'w', angles: [0, 83], conditions: [{ parameter: 'werk', value: 1 }] }),
  };
}
const dutch = (v) => String(v).replace('.', ',');
/** One outrigger at x on the side s, with its foot st from the middle. */
function stage(id, x, s, { B, deck, st, foot }) {
  const y = `if(werk, ${st}, ${B / 2 - 170})`;
  const z = 'if(werk, 0, 330)';
  const [inner, outer] = [B / 2 - 60, B / 2 + 0.52 * (st - B / 2)];
  const span = (from, to) => (s > 0 ? [from, to] : [`-(${to})`, `-(${from})`]);
  const low = deck - 560;
  return [
    block(`${id}-koker`, [x - 230, x + 230], span(200, inner), [low - 60, low + 400], 'grey', 30),
    block(`${id}-balk`, [x - 185, x + 185], span(300, `if(werk, ${outer}, ${B / 2 - 58})`), [low - 20, low + 340], 'grey', 20),
    block(`${id}-uitschuif`, [x - 140, x + 140], span(400, `if(werk, ${st - 130}, ${B / 2 - 56})`), [low + 20, low + 300], 'light', 20),
    disc(`${id}-cilinder`, 'z', 260, low - 140, low + 420, 'light', [x, `${s} * ${y}`, 0], 16),
    disc(`${id}-stang`, 'z', 160, `${z} + 60`, low - 100, 'chrome', [x, `${s} * ${y}`, 0]),
    round(`${id}-voet`, 'z', [[z, 0], [`${z} + 150`, 0], [`${z} + 150`, 110], [`${z} + 45`, foot / 2 - 60], [`${z} + 30`, foot / 2], [z, foot / 2]], 'grey', [x, `${s} * ${y}`, 0]),
    block(`${id}-markering`, [x - 90, x + 90], [`${s} * ${y} - 134`, `${s} * ${y} + 134`], [low + 422, low + 440], 'signal'),
  ];
}
/** An outrigger that swings out from a hinge in the chassis to its foot, and lies along the lorry on the road. */
function swung(id, [x0, y0], [x1, y1], { B, deck, foot }) {
  const s = Math.sign(y1);
  const [long, out] = [Math.hypot(x1 - x0, y1 - y0), (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI];
  const home = x1 > x0 ? 0 : 180;                 // along the lorry, towards its own end
  const reach = `if(werk, ${Math.round(long)}, ${Math.round(0.56 * long)})`;
  const z = 'if(werk, 0, 420)';
  const [low, first] = [deck - 560, Math.round(0.56 * long) - 330];
  return [
    disc(`${id}-scharnier`, 'z', 460, low - 80, deck + 20, 'grey', [x0, y0, 0], 20),
    pose(`${id}-plaats`, { dx: x0, dy: y0, swing: `if(werk, ${Math.round(out * 100) / 100}, ${home})` }),
    on(`${id}-plaats`, block(`${id}-koker`, [0, first], [-230, 230], [low - 40, low + 460], 'yellow', 40), across(`${id}-balk`, [[-170, low + 20, 30], [170, low + 20, 30], [170, low + 400, 30], [-170, low + 400, 30]], 300, `${reach} - 130`, 'grey'),
      block(`${id}-kraag`, [first - 160, first + 20], [-255, 255], [low - 65, low + 485], 'yellow', 40), ram(`${id}-ram`, [260, -s * 330, low + 200], [first - 260, -s * 290, low + 200], 130),
      disc(`${id}-cilinder`, 'z', 330, low - 160, low + 480, 'light', [reach, 0, 0], 20), disc(`${id}-stang`, 'z', 200, `${z} + 60`, low - 120, 'chrome', [reach, 0, 0]),
      round(`${id}-voet`, 'z', [[z, 0], [`${z} + 170`, 0], [`${z} + 170`, 140], [`${z} + 50`, foot / 2 - 70], [`${z} + 34`, foot / 2], [z, foot / 2]], 'grey', [reach, 0, 0]), disc(`${id}-markering`, 'z', 250, low + 480, low + 496, 'signal', [reach, 0, 0], 20)),
  ];
}
/** Free lengths between the wheels, from the back to the front. */
const gaps = (axle, d) => { const a = [...axle].sort((p, q) => p - q); return a.slice(1).map((x, i) => [a[i] + d / 2 + 110, x - d / 2 - 110]).filter(([p, q]) => q > p); };
/** Places of the axles from the front bumper: the distance to the first, and between the others. */
const placed = (front, ...steps) => steps.reduce((all, step) => [...all, (all.at(-1) ?? front) - step], []);

const DIN = (ballast, more = '') => [`${ballast} t ballast, volledig afgestempeld, 360° rondom, volgens DIN/ISO${more}`, `${ballast} t counterweight, on full outriggers, 360°, to DIN/ISO${more ? ', 75 %' : ''}`];
const EN = (ballast) => [`${ballast} t ballast, volledig afgestempeld, 360° rondom, volgens EN 13000`, `${ballast} t counterweight, on full outriggers, 360°, to EN 13000`];
const CDN = 'https://assets-cdn.liebherr.com/assets/api';
export const TELESCOPIC = [
  { id: '30t', tonnes: 30, model: 'LTM 1030-2.1', wide: 2500, high: 3550, tyre: [1300, 390], front: 5505, rear: -2884, axle: placed(5505, 2855, 3580), swing: 3150, slabs: 3, jib: 5600, setup: DIN('5,5'),
    boom: { from: 9200, to: 30000, sections: 4, size: [620, 480], behind: 2100, pedestal: 900, push: 3300, ram: 240 }, out: { right: [3664, -2610], left: [3664, -2610], wide: 6000, foot: 500 }, show: { length: 14400, angle: 48 }, hook: 440,
    source: { name: 'Free Crane Specs, datablad LTM 1030-2.1', url: 'https://freecranespecs.com/Liebherr-LTM-1030-2-1(2).pdf' } },
  { id: '50t', tonnes: 50, model: 'LTM 1050-3.1', wide: 2550, high: 3840, tyre: [1370, 445], front: 5969, rear: -3276, axle: placed(5969, 2794, 2743, 1651), swing: 3500, slabs: 3, jib: 6800, setup: DIN('9', ', 75 %'),
    boom: { from: 11400, to: 38000, sections: 5, size: [700, 540], behind: 2642, tail: 600, pedestal: 960, push: 4100, ram: 280 }, out: { right: [4521, -2616], left: [4267, -2896], wide: 6400, foot: 500 }, show: { length: 16700, angle: 48 }, hook: 480,
    source: { name: 'Felbermayr, datablad LTM 1050-3.1', url: 'https://www.felbermayr.cc/fileadmin/machines/Kranverleih/Teleskopkrane/Felbermayr-LTM-1050-31.pdf' } },
  { id: '60t', tonnes: 60, model: 'LTM 1060-3.1', wide: 2550, high: 3750, tyre: [1370, 445], front: 6262, rear: -3182, axle: placed(6262, 2787, 3000, 1650), swing: 3540, slabs: 4, jib: 7200, setup: EN('12,8'),
    boom: { from: 10300, to: 48000, sections: 6, size: [760, 580], behind: 2400, pedestal: 1000, push: 3900, ram: 300 }, out: { right: [4574, -2785], left: [4574, -2785], wide: 6300, foot: 500 }, show: { length: 20700, angle: 48 }, hook: 500,
    source: { name: 'Universal Cranes, datablad LTM 1060-3.1', url: 'https://universalcranes.com/wp-content/uploads/2024/07/60T-Liebherr-LTM-1060-3.1-Specifications.pdf' } },
  { id: '90t', tonnes: 90, model: 'LTM 1090-4.2', wide: 2550, high: 3950, tyre: [1370, 385], front: 8081, rear: -3470, axle: placed(8081, 2241, 2480, 2860, 1670), swing: 3770, slabs: 4, jib: 8200, setup: EN('22,5'),
    boom: { from: 11400, to: 60000, sections: 7, size: [840, 640], behind: 2025, pedestal: 1080, push: 4300, ram: 320 }, out: { right: [4729, -2717], left: [4441, -3033], wide: 7300, foot: 500 }, show: { length: 22600, angle: 48 },
    source: { name: 'Liebherr, technische gegevens LTM 1090-4.2', url: 'https://assets-cdn.liebherr.com/versions/2c96d46e-3f5b-45c0-bcee-d3268afbb303/original' } },
  { id: '100t', tonnes: 100, model: 'LTM 1100-5.1', wide: 2750, high: 3945, tyre: [1370, 445], front: 7890, rear: -3376, axle: placed(7890, 2350, 2420, 1600, 1620, 1600), swing: 3940, slabs: 5, jib: 8200, setup: DIN('35'),
    boom: { from: 11500, to: 52000, sections: 6, size: [900, 700], behind: 1850, pedestal: 1150, push: 4400, ram: 340 }, out: { right: [4462, -2767], left: [4188, -3069], wide: 7000, foot: 550 }, show: { length: 22700, angle: 48 },
    source: { name: 'Sarens, datablad LTM 1100-5.1', url: 'https://www.sarens.com/media/catalog/LiebherrLTM1100-5.1/LTM1100-5.1.pdf' } },
  { id: '200t', tonnes: 200, model: 'LTM 1200-5.1', wide: 3000, high: 3950, tyre: [1370, 385], front: 9061, rear: -4321, axle: placed(9061, 2496, 2650, 1650, 2440, 1650), swing: 4850, slabs: 6, jib: 6000, setup: EN('72'),
    boom: { from: 13200, to: 72000, sections: 7, size: [1040, 840], behind: 2450, pedestal: 1300, push: 5000, ram: 400 }, out: { right: [5396, -3483], left: [5034, -3865], wide: 8300, foot: 600 }, show: { length: 26700, angle: 50 }, hook: 620,
    source: { name: 'Free Crane Specs, datablad LTM 1200-5.1', url: 'https://freecranespecs.com/Liebherr-LTM-1200-5-1(4).pdf' } },
  { id: '250t', tonnes: 250, model: 'LTM 1250-6.1', wide: 3000, high: 3950, tyre: [1450, 480], front: 10990, rear: -4295, axle: placed(10990, 2590, 1850, 2850, 1650, 2580, 1650), swing: 4985, slabs: 6, setup: DIN('97,5'),
    boom: { from: 15500, to: 72000, sections: 6, size: [1120, 900], behind: 2600, pedestal: 1350, push: 5600, ram: 420 }, out: { right: [5343, -3496], left: [4956, -3904], wide: 8500, foot: 600 }, show: { length: 31100, angle: 50 }, hook: 640,
    source: { name: 'Sarens, datablad LTM 1250-6.1', url: 'https://www.sarens.com/media/catalog/LiebherrLTM1250-61/LTM1250-6.1.pdf' } },
  { id: '350t', tonnes: 350, model: 'LTM 1350-6.1', wide: 3000, high: 3950, tyre: [1450, 480], front: 11060, rear: -4310, axle: placed(11060, 2540, 1650, 3100, 1650, 2440, 1650), swing: 5700, slabs: 6, setup: EN('140'),
    boom: { from: 14900, to: 70000, sections: 6, size: [1220, 960], behind: 1900, pedestal: 1450, push: 5600, ram: 460 }, out: { right: [5416, -3500], left: [5022, -3910], wide: 8530, foot: 600 }, show: { length: 30100, angle: 50 }, hook: 700,
    source: { name: 'Sarens, datablad LTM 1350-6.1', url: 'https://www.sarens.com/media/catalog/LiebherrLTM1350-6.1/LTM1350-6.1.pdf' } },
  { id: '400t', tonnes: 400, model: 'LTM 1400-7.1', wide: 3000, high: 4000, tyre: [1450, 445], front: 11895, rear: -4665, axle: placed(11895, 2475, 1650, 3200, 1650, 2200, 1650, 1650), swing: 6600, body: 5300, slabs: 6, setup: DIN('120'),
    boom: { from: 15400, to: 60000, sections: 5, size: [1260, 1000], behind: 2050, pedestal: 1500, push: 5800, ram: 480 }, out: { right: [6147, -3835], left: [5733, -4265], wide: 9500, foot: 700 }, ballast: { wide: 6230, deep: 2100 }, show: { length: 30800, angle: 52 }, hook: 760,
    assumed: 'de grootste last geldt alleen naar achteren bij 3 m vlucht, de tabel geldt rondom; ',
    source: { name: 'Sarens, datablad LTM 1400-7.1', url: 'https://www.sarens.com/media/catalog/LiebherrLTM1400-7.1/ltm1400-7.1.pdf' } },
  { id: '750t', tonnes: 750, model: 'LTM 1750-9.1', wide: 3000, high: 3950, tyre: [1370, 385], front: 14615, rear: -6300, axle: placed(14615, 2645, 1610, 1590, 2150, 1600, 1650, 3370, 3400, 1600), swing: 8330, body: 5700, slabs: 7, setup: EN('204'),
    boom: { from: 16300, to: 52000, sections: 5, size: [1360, 1140], behind: 1300, pedestal: 1800, push: 6400, ram: 560 }, out: { right: [6502, -5497], left: [6502, -5497], star: [1670, -1580], wide: 12000, foot: 610 }, ballast: { wide: 7170, deep: 2900 }, show: { length: 32700, angle: 52 }, hook: 900,
    assumed: 'de grootste last geldt alleen naar achteren bij 3 m vlucht, de tabel geldt rondom; ',
    source: { name: 'Felbermayr, datablad LTM 1750-9.1', url: 'https://www.felbermayr.cc/fileadmin/machines/Kranverleih/Teleskopkrane/Felbermayr-LTM-1750-91.pdf' } },
].map(telescopic);


// Cranes with a trolley. The jib lies along x from the mast, the trolley at the radius R.
/** The trolley under a jib whose lower chords lie at z = 0, b apart; `drop` is the rope below it. */
function trolley(b, drop, d = 360, falls = 2) {
  const reeving = falls === 4 ? [-0.2, 0.2] : [0];
  return [
    rods('kat-raam', [...ringed([-700, -b / 2 - 90, -90], [700, -b / 2 - 90, -90], [700, b / 2 + 90, -90], [-700, b / 2 + 90, -90]), [[-250, -b / 2 - 90, -90], [-250, b / 2 + 90, -90]], [[250, -b / 2 - 90, -90], [250, b / 2 + 90, -90]]], 90, 'dark', 4),
    Array.from({ length: 4 }, (_, i) => { const s = i < 2 ? 1 : -1; const y = s * (b / 2 + 90); return disc(`kat-wiel-${i + 1}`, 'y', 190, y - 30, y + 30, 'light', [i % 2 ? 560 : -560, 0, 40], 8); }),
    both((s, i) => disc(`kat-schijf-${i + 1}`, 'y', d, -30, 30, 'dark', [0.55 * d * s, 0, -120], 10)),
    rods('hijsstreng', reeving.flatMap((y) => both((s) => [[s * 0.52 * d, y * d, -120], [s * 0.48 * d, y * d, `-(${drop})`]])), 18, 'rope'),
    rods('kat-korf', [...ringed([-700, b / 2 + 120, -650], [100, b / 2 + 120, -650], [100, b / 2 + 620, -650], [-700, b / 2 + 620, -650]), ...ringed([-700, b / 2 + 120, 350], [100, b / 2 + 120, 350], [100, b / 2 + 620, 350], [-700, b / 2 + 620, 350]), ...[[-700, 120], [100, 120], [100, 620], [-700, 620]].map(([x, y]) => [[x, b / 2 + y, -650], [x, b / 2 + y, 350]])], 36, 'zinc'),
    block('kat-korfvloer', [-700, 100], [b / 2 + 120, b / 2 + 620], [-670, -640], 'zinc'),
  ];
}
/** A ladder up a mast from z0 to z1, with its rungs. */
const ladder = (id, x, y, z0, z1) => [rods(`${id}-boom`, both((s) => [[x, y + s * 200, z0], [x, y + s * 200, z1]]), 40, 'zinc'), pose(`${id}-sporten`, { countZ: `round(((${z1}) - (${z0})) / 280 - 0.5)`, stepZ: 280 }), on(`${id}-sporten`, rods(`${id}-sport`, [[[x, y - 200, `(${z0}) + 140`], [x, y + 200, `(${z0}) + 140`]]], 26, 'zinc'))];
const nested = (within, parts) => parts.flat(9).map((n) => (n.type === 'pose@1' && !n.inputs.some((i) => i.name === 'pose') ? { ...n, inputs: [...n.inputs, { name: 'pose', from: `${within}.pose` }] } : n));

/** A crane whose mast turns with it, tied back to its ballast: a folding or a self-erecting crane. */
function bottomSlewing(c) {
  const { mast, jib, z0 } = c;
  const zp = c.pivot;                       // the hinge of the jib, a formula
  const [w0, w1] = mast.wide;
  const split = mast.split;
  const tail = c.tail;
  const top = [600, 0, jib.apex];
  const back = [-tail, 0, 0.45 * jib.apex];
  const LG = c.lengths ? 'lg' : jib.length;
  const first = jib.first;
  const parts = [
    rods('mast-voet', [...ringed([-w0 / 2, -w0 / 2, z0 + 260], [w0 / 2, -w0 / 2, z0 + 260], [w0 / 2, w0 / 2, z0 + 260], [-w0 / 2, w0 / 2, z0 + 260])], 160, 'dark', 4),
    on('mast-onder-plaats', lattice('mast-onder', 'square', { length: `${split} - ${z0}`, bays: `round((${split} - ${z0}) / ${mast.bay})`, b: w0, h: w0, chord: 130, brace: 70, sides: 4 }, 'yellow')),
    on('mast-boven-plaats', lattice('mast-boven', 'square', { length: `${zp} - 700 - ${split} + 900`, bays: `round((${zp} - ${split}) / ${mast.bay})`, b: w1, h: w1, chord: 110, brace: 60, sides: 4 }, c.second)),
    ladder('mast-ladder', -0.1 * w1, 0, z0 + 400, `${zp} - 900`),
    pose('masttop', { dz: zp }), on('masttop',
      block('masttop-kop', [-w1 / 2 - 60, w1 / 2 + 60], [-w1 / 2 - 60, w1 / 2 + 60], [-760, -640], 'dark'),
      both((s, i) => side(`masttop-wang-${i + 1}`, [[-w1 / 2, -640], [w1 / 2, -640], [560, 160, 120], [200, 200, 80], [-w1 / 2, -160]], s > 0 ? 0.42 * w1 : -0.42 * w1 - 40, s > 0 ? 0.42 * w1 + 40 : -0.42 * w1, 'yellow')),
      disc('masttop-as', 'y', 140, -0.42 * w1 - 90, 0.42 * w1 + 90, 'chrome', [420, 0, 40], 10),
      // The struts that hold the ties of the jib off the mast, and the ties down to the ballast.
      rods('tuibok', both((s) => [[[300, s * 0.42 * w1, 0], [top[0], s * 260, top[2]]], [[-w1 / 2 + 60, s * 0.42 * w1, -200], [back[0], s * 420, back[2]]], [[back[0], s * 420, back[2]], [top[0], s * 260, top[2]]]]).flat().concat([[[top[0], -260, top[2]], [top[0], 260, top[2]]], [[back[0], -420, back[2]], [back[0], 420, back[2]]], [[300, 0.42 * w1, 0], [(300 + top[0]) / 2, -340, top[2] / 2]]]), 110, 'yellow', 4),
      both((s, i) => disc(`tuibok-schijf-${i + 1}`, 'y', 380, s * 300 - 30, s * 300 + 30, 'dark', [back[0], 0, back[2]], 10))),
    rods('tui-achter', both((s) => [[-tail, s * 420, `${zp} + ${back[2]}`], [-tail, s * 420, z0 + 1350]]), 46, 'dark'),
    // The jib in parts that fold, with its ties.
    pose('giek', { lean: c.lean, dx: 420, dz: `${zp} + 40` }),
    on('giek',
      lattice('giekdeel-1', 'triangle', { length: first, bays: Math.round(first / jib.bay), b: jib.b, h: jib.h, chord: 90, brace: 48 }, 'yellow'),
      rods('giekscharnier', [first, ...(c.lengths ? [] : jib.joints)].flatMap((x) => [[[x, -jib.b / 2 - 60, 0], [x, jib.b / 2 + 60, 0]], [[x, -jib.b / 2, 0], [x, 0, 0.8 * jib.h]], [[x, jib.b / 2, 0], [x, 0, 0.8 * jib.h]]]), 110, 'dark'),
      pose('giekdeel-2-plaats', { dx: first }, 'giek'), on('giekdeel-2-plaats', lattice('giekdeel-2', 'triangle', { length: `${LG} - ${420 + first - 700}`, bays: `round((${LG} - ${first}) / ${jib.bay})`, b: jib.b, h: jib.h, b1: jib.b, h1: 0.6 * jib.h, chord: 76, brace: 40 }, c.second === 'yellow' ? 'yellow' : 'yellow')),
      rods('giekloop', both((s) => [[[200, s * (jib.b / 2), -40], [`${LG} + 280`, s * (jib.b / 2), -40]]]).flat(), 60, 'dark', 4),
      rods('giekeind', ringed([`${LG} + 280`, -jib.b / 2, 0], [`${LG} + 280`, jib.b / 2, 0], [`${LG} + 280`, 0, 0.6 * jib.h]), 90, 'dark', 4),
      disc('giekeind-schijf', 'y', 320, -30, 30, 'dark', [first - 200, 0, 0.9 * jib.h + 180], 10)),
    rods('tui-voor', jib.ties.map((x) => [[top[0], 0, `${zp} + ${top[2]}`], [`420 + (${x}) * cos(${c.lean}) - ${0.95 * jib.h} * sin(${c.lean})`, 0, `${zp} + 40 + (${x}) * sin(${c.lean}) + ${0.95 * jib.h} * cos(${c.lean})`]]), 40, 'dark'),
    pose('kat', { dx: '(R - 420) / cos(' + c.lean + ')' }, 'giek'), pose('kat-recht', { dx: 'R', dz: `${zp} + 40 + (R - 420) * tan(${c.lean})` }),
    on('kat-recht', trolley(jib.b, 'hk')), pose('haak', { dz: '-hk' }, 'kat-recht'), on('haak', hookBlock('haakblok', c.hook, 1)),
    c.cabin ? on('kraancabine-plaats', craneCab('kraancabine', w1 / 2 + 120, 0, 0, 1000, 'yellow'), rods('kraancabine-ophanging', [[[w1 / 2, -300, 200], [w1 / 2 + 140, -300, 200]], [[w1 / 2, 300, 200], [w1 / 2 + 140, 300, 200]], [[w1 / 2, -300, 1300], [w1 / 2 + 140, -300, 1300]], [[w1 / 2, 300, 1300], [w1 / 2 + 140, 300, 1300]]], 90, 'dark', 4)) : null,
  ].flat(9).filter(Boolean);
  // The trolley hangs straight below the jib, so it only needs its place along it.
  const kept = parts.filter((n) => n.id !== 'kat');
  return [
    pose('boven', { swing: 's' }, 'wagen'),
    ...nested('boven', [pose('mast-onder-plaats', { lean: 90, dx: w0 / 2, dz: z0 }), pose('mast-boven-plaats', { lean: 90, dx: w1 / 2, dz: `${split} - 900` }), c.cabin ? pose('kraancabine-plaats', { dz: c.cabin }) : null].filter(Boolean)),
    on('boven', c.platform, nested('boven', kept)),
  ];
}

// A crane that folds up on its own lorry.
const folding = (() => {
  const c = { wide: 2750, tyre: [1270, 445], front: 8265, rear: -3020, axle: placed(8265, 2700, 2290, 2035, 2710), out: { right: [4350, -2575], left: [4101, -2825], wide: 6850, foot: 700 } };
  const deck = 1420;
  const nodes = [
    pose('wagen', { swing: 180 }), on('wagen', carrier(c, { deck, cabTop: 2620, pedestal: 1000 })),
    bottomSlewing({ z0: 1750, pivot: '27300', lean: 'w', tail: 2825, second: 'yellow', hook: 420, cabin: 21000, mast: { wide: [1450, 1180], split: '14600', bay: 1250 },
      jib: { apex: 2700, length: 44000, first: 13500, joints: [28500], b: 900, h: 1150, bay: 1100, ties: ['9500', '27500'] },
      platform: [
        round('draaikrans', 'z', [[deck + 60, 0], [1700, 0], [1700, 780], [deck + 60, 780]], 'dark'),
        plan('bovenwagen-vloer', [[1300, -1150, 150], [1300, 1150, 150], [-3300, 1150, 120], [-3300, -1150, 120]], 1700, 1790, 'yellow'),
        Array.from({ length: 4 }, (_, i) => plan(`ballast-${i + 1}`, [[-3380, -1150, 160], [-3380, 1150, 160], [-2250, 1150, 60], [-2250, -1150, 60]], 1800 + 300 * i, 2090 + 300 * i, 'dark')),
        side('aggregaat', [[-2150, 1790], [-900, 1790], [-900, 3000, 120], [-2150, 3000, 120]], -1150, -150, 'yellow'),
        rods('aggregaat-rooster', Array.from({ length: 9 }, (_, i) => [[-2050, -1152, 1950 + i * 100], [-1000, -1152, 1950 + i * 100]]), 34, 'dark', 4),
        round('lier', 'y', [[200, 0], [1050, 0], [1050, 300], [1020, 300], [1020, 220], [230, 220], [230, 300], [200, 300]], 'rope', [-1500, 0, 2250]),
        side('schakelkast', [[-2100, 1790], [-1300, 1790], [-1300, 1800], [-2100, 1800]], 200, 1050, 'grey'),
        rods('trekstang-voet', both((s) => [[[-2825, s * 420, 2900], [-2825, s * 420, 3150]]]).flat(), 120, 'dark', 4),
      ] }),
  ];
  const { nodes: made, colours } = painted(...nodes);
  const source = { name: 'Spierings Mobile Cranes, specificaties SK498-AT4', url: 'https://www.spieringscranes.com/' };
  return {
    id: 'vouwkraan-44m', name: ['Vouwkraan, giek 44 m', 'Folding crane, 44 m jib'], text: ['Mobiele torenkraan die zichzelf uitvouwt vanaf een wagen met vier assen, met lastentabel.', 'Mobile tower crane that unfolds itself from a four-axle carrier, with its load chart.'], folder: 'terrein', category: 'site', lod: 350, preview: 'standaard', material: 'staal', classification: PROXY,
    parameters: [mass('mq', 'Q', 'Grootste hijslast', 'Largest load'), mass('m', 'm', 'Eigen gewicht', 'Own mass'), size('l', 'l', 'Lengte wagen', 'Carrier length'), size('b', 'b', 'Breedte wagen', 'Carrier width'), size('lg', 'l_g', 'Gieklengte', 'Jib length'), size('ho', 'h_o', 'Hoogte onder de giek', 'Height under the jib'), size('ls', 'l_s', 'Stempelbasis, lengte', 'Outrigger base, length'), size('bs', 'b_s', 'Stempelbasis, breedte', 'Outrigger base, width'), size('Rb', 'R_b', 'Zwenkstraal ballast', 'Counterweight radius'),
      yes('werk', 'werk', 'Stempels uitgeschoven', 'Outriggers out'), { ...free('R', 'R', 'Vlucht', 'Radius', 24000, 3500), maximum: 44000 }, turned('w', 'w', 'Giekhoek', 'Jib angle', 0, 0, 30), turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180), { ...free('hk', 'h_k', 'Haak onder de giek', 'Hook below the jib', 9000, 1500), maximum: 25000 }, { ...worked('kx', 'x_k', 'Kat langs de giek', 'Trolley along the jib'), maximum: 44500 }, worked('Hk', 'H_k', 'Haakhoogte', 'Hook height')],
    formulas: [{ parameter: 'kx', expression: '(R - 420) / cos(w)' }, { parameter: 'Hk', expression: '27340 + (R - 420) * tan(w) - hk - 1000' }], nodes: made, colours,
    types: [type('Vouwkraan 44 m, 8 t', 'Folding crane 44 m, 8 t', { mq: 8000, m: 48000, l: 11285, b: 2750, lg: 44000, ho: 27300, ls: 6925, bs: 6850, Rb: 3570 }, ['SK498-AT4', 'mobiele torenkraan', 'mobiele bouwkraan'], 'standaard')],
    sources: [{ ...source, consulted: READ, use: 'De hoofdmaten en de lastentabel' }],
    note: `De hoofdmaten en de lasten zijn overgenomen van SK498-AT4; de vorm ertussen is een eigen, algemene vorm. De tabel geldt voor een liggende giek. ${CHART_NOTE}`,
    loadChart: chartOf('folding', { nearest: 3.5, crane: 'SK498-AT4', setup: ['stempels 6,925 x 6,85 m, giek horizontaal, tot en met windkracht 7', 'outriggers 6.925 x 6.85 m, jib horizontal, up to wind force 7'], source, conditions: [{ parameter: 'werk', value: 1 }, { parameter: 'w', value: 0 }] }),
  };
})();

// A crane that erects itself from a frame on the ground.
const selfErecting = (() => {
  const frame = [
    rods('onderwagen', [...both((s) => [[-2500, -2500 * s, 520], [2500, 2500 * s, 520]]), ...ringed([-1100, -1100, 520], [1100, -1100, 520], [1100, 1100, 520], [-1100, 1100, 520])], 300, 'dark', 4),
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].flatMap(([x, y], i) => [round(`spindel-${i + 1}`, 'z', [[60, 0], [760, 0], [760, 70], [130, 70], [130, 160], [60, 160]], 'light', [2500 * x, 2500 * y, 0]), block(`onderlegger-${i + 1}`, [2500 * x - 600, 2500 * x + 600], [2500 * y - 600, 2500 * y + 600], [0, 60], 'timber')]),
  ];
  const nodes = [
    pose('wagen', {}), on('wagen', frame),
    bottomSlewing({ z0: 1150, pivot: '(Hh + 1700)', lean: 1.5, lengths: true, tail: 3000, second: 'light', hook: 420, cabin: 0, mast: { wide: [1600, 1300], split: '(0.52 * Hh)', bay: 1300 },
      jib: { apex: 5200, first: 17600, b: 1000, h: 1300, bay: 1200, ties: ['16900', '(0.62 * lg)'] },
      platform: [
        round('draaikrans', 'z', [[700, 0], [900, 0], [900, 1000], [700, 1000]], 'grey'),
        plan('bovenwagen-vloer', [[1150, -1100, 200], [1150, 1100, 200], [-3700, 1100, 100], [-3700, -1100, 100]], 900, 1150, 'yellow'),
        Array.from({ length: 8 }, (_, i) => plan(`ballast-${i + 1}`, [[-3950, -1250, 60], [-3950, 1250, 60], [-3080, 1250, 60], [-3080, -1250, 60]], 1160 + 330 * i, 1480 + 330 * i, 'ballast')),
        side('schakelkast', [[-2300, 1150], [-1300, 1150], [-1300, 2750, 60], [-2300, 2750, 60]], 250, 1050, 'grey'),
        rods('schakelkast-deur', ringed([-2240, 1052, 1220], [-1360, 1052, 1220], [-1360, 1052, 2690], [-2240, 1052, 2690]), 14, 'dark'),
        round('lier', 'y', [[-950, 0], [50, 0], [50, 330], [10, 330], [10, 240], [-910, 240], [-910, 330], [-950, 330]], 'rope', [-1750, 0, 1650]),
        rods('leuning', [...line([1100, -1050, 2250], [-2900, -1050, 2250]), ...[1100, 100, -900, -1900, -2900].map((x) => [[x, -1050, 1150], [x, -1050, 2250]]), ...line([1100, -1050, 1700], [-2900, -1050, 1700])], 40, 'zinc'),
      ] }),
  ];
  const { nodes: made, colours } = painted(...nodes);
  const source = { name: 'Liebherr, technische gegevens 125 K', url: 'https://assets-cdn.liebherr.com/versions/2eb73e06-2b27-43dd-a66c-9b3cf820bb90/original' };
  return {
    id: 'snelopbouwkraan-55m', name: ['Snelopbouwkraan, giek 55 m', 'Self-erecting crane, 55 m jib'], text: ['Bouwkraan die onderaan draait en zichzelf opricht, met een verstelbare haakhoogte en lastentabel.', 'Bottom-slewing crane that erects itself, with a choice of hook heights and its load chart.'], folder: 'terrein', category: 'site', lod: 350, preview: 'standaard', material: 'staal', classification: PROXY,
    parameters: [mass('mq', 'Q', 'Grootste hijslast', 'Largest load'), size('bv', 'b_v', 'Voetvlak', 'Base'), size('Rb', 'R_b', 'Zwenkstraal ballast', 'Counterweight radius'),
      { ...free('lg', 'l_g', 'Gieklengte', 'Jib length', 40000, 35000), maximum: 55000 }, { ...free('Hh', 'H', 'Grootste haakhoogte', 'Largest hook height', 24800, 17600), maximum: 39800 }, { ...free('R', 'R', 'Vlucht', 'Radius', 22000, 3500), maximum: 55000 }, turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180), { ...free('hk', 'h_k', 'Haak onder de giek', 'Hook below the jib', 7000, 1500), maximum: 15000 }, { ...worked('over', 'x_r', 'Giek voorbij de haak', 'Jib beyond the hook'), minimum: 0 }],
    formulas: [{ parameter: 'over', expression: 'lg - R' }], nodes: made, colours,
    types: [type('Snelopbouwkraan 55 m, 8 t', 'Self-erecting crane 55 m, 8 t', { mq: 8000, bv: 5000, Rb: 4000 }, ['125 K', 'snelbouwkraan', 'onderdraaier'], 'standaard')],
    sources: [{ ...source, consulted: READ, use: 'De hoofdmaten en de lastentabel' }],
    note: `De hoofdmaten en de lasten zijn overgenomen van 125 K; de vorm ertussen is een eigen, algemene vorm. ${CHART_NOTE}`,
    loadChart: chartOf('self-erecting', { nearest: 3.5, crane: '125 K', setup: ['giek horizontaal, belastingstand LM1', 'jib horizontal, load mode LM1'], source }),
  };
})();

// A tower crane without a top above its jib, on a cross base with ballast.
const tower = (() => {
  const [m, zj] = [1600, '(Hh + 2500)'];
  const [first, jb, jh] = [11700, 1200, 1700];
  const base = [
    rods('voetkruis', both((s) => [[-1900, -1900 * s, 620], [1900, 1900 * s, 620]]), 420, 'grey', 4),
    rods('voetkruis-schoor', [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => [[1750 * x, 1750 * y, 820], [m / 2 * x, m / 2 * y, 3000]]), 150, 'grey', 4),
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].flatMap(([x, y], i) => [round(`voetplaat-${i + 1}`, 'z', [[200, 0], [430, 0], [430, 130], [240, 220], [200, 220]], 'grey', [1900 * x, 1900 * y, 0]), block(`fundatieblok-${i + 1}`, [1900 * x - 700, 1900 * x + 700], [1900 * y - 700, 1900 * y + 700], [0, 200], 'ballast')]),
    both((s, k) => Array.from({ length: 5 }, (_, i) => block(`ballast-${5 * k + i + 1}`, [-1850, 1850], [s > 0 ? 900 : -1750, s > 0 ? 1750 : -900], [850 + i * 400, 1235 + i * 400], 'ballast', 40))),
    pose('mastdelen', { countZ: 'n', stepZ: 3900, dz: 850 }, 'kraan'),
    pose('mastdeel-op', { lean: 90, dx: m / 2 }, 'mastdelen'),
    on('mastdeel-op', lattice('mastdeel', 'square', { length: 3900, bays: 3, b: m, h: m, chord: 150, brace: 75, sides: 4 }, 'yellow')),
    on('mastdelen', rods('mastkoppeling', [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => [[(m / 2) * x, (m / 2) * y, 3780], [(m / 2) * x, (m / 2) * y, 4020]]), 200, 'dark', 4),
      rods('mastladder', [...both((s) => [[-250, s * 200, 0], [-250, s * 200, 3900]]), ...Array.from({ length: 14 }, (_, i) => [[-250, -200, 140 + i * 278], [-250, 200, 140 + i * 278]])], 34, 'zinc'),
      block('mastbordes', [-m / 2 + 90, m / 2 - 90], [-m / 2 + 90, -240], [3560, 3590], 'zinc')),
  ];
  const upper = [
    block('mastkop', [-m / 2 - 100, m / 2 + 100], [-m / 2 - 100, m / 2 + 100], [-2150, -1650], 'grey', 60),
    round('draaikrans', 'z', [[-1650, 0], [-1400, 0], [-1400, 800], [-1500, 800], [-1500, 880], [-1650, 880]], 'dark'),
    side('draaikop', [[-900, -1400], [900, -1400], [800, -150], [-800, -150]], -650, 650, 'yellow'),
    rods('draaikop-bordes', [...ringed([-1500, -1300, -1350], [1500, -1300, -1350], [1500, 1300, -1350], [-1500, 1300, -1350]), ...ringed([-1500, -1300, -300], [1500, -1300, -300], [1500, 1300, -300], [-1500, 1300, -300]), ...[-1500, -500, 500, 1500].flatMap((x) => both((s) => [[x, 1300 * s, -1350], [x, 1300 * s, -300]]))], 44, 'zinc'),
    plan('draaikop-rooster', [[-1500, -1300], [1500, -1300], [1500, 1300], [-1500, 1300]], -1400, -1370, 'zinc'),
    craneCab('kraancabine', 950, -1350, -1750, 1150, 'white'),
    rods('giekwortel', [...both((s) => [[-800, s * 0.5 * jb, 0], [1060, s * 0.5 * jb, 0]]), ...both((s) => [[-800, s * 0.5 * jb, 0], [0, 0, 2300]]), ...both((s) => [[1060, s * 0.5 * jb, 0], [0, 0, 2300]]), [[0, 0, 2300], [1060, 0, jh]], [[0, 0, 2300], [-1030, 0, 900]]], 150, 'yellow', 4),
    pose('giek-1', { dx: 1060 }, 'boven'), on('giek-1', lattice('giekdeel-1', 'triangle', { length: first, bays: 8, b: jb, h: jh, chord: 120, brace: 62, sides: 4 }, 'light')),
    pose('giek-2', { dx: 1060 + first }, 'boven'), on('giek-2', lattice('giekdeel-2', 'triangle', { length: `lg - ${first} - 260`, bays: `round((lg - ${first}) / 1450)`, b: jb, h: jh, h1: 900, chord: 100, brace: 52, sides: 4 }, 'yellow')),
    rods('giekloop', both((s) => [[1060, s * jb / 2, -50], ['lg + 800', s * jb / 2, -50]]), 60, 'dark', 4),
    rods('giekeind', ringed(['lg + 1400', -jb / 2, 0], ['lg + 1400', jb / 2, 0], ['lg + 1400', 0, 700]).concat([[['lg + 800', -jb / 2, 0], ['lg + 1400', -jb / 2, 0]], [['lg + 800', jb / 2, 0], ['lg + 1400', jb / 2, 0]], [['lg + 800', 0, 900], ['lg + 1400', 0, 700]]]), 90, 'yellow', 4),
    disc('giekeind-schijf', 'y', 380, -30, 30, 'dark', ['lg + 1250', 0, 330], 10),
    // The counter-jib: two beams with a walkway, the winch, the cabinet and the ballast.
    rods('contragiek', both((s) => [[-900, s * 560, 60], [-13400, s * 560, 60]]), 260, 'yellow', 4),
    rods('contragiek-regel', Array.from({ length: 9 }, (_, i) => [[-1500 - i * 1450, -560, 60], [-1500 - i * 1450, 560, 60]]), 130, 'yellow', 4),
    plan('contragiek-rooster', [[-1000, 700], [-1000, 1350], [-13300, 1350], [-13300, 700]], 150, 180, 'zinc'),
    rods('contragiek-leuning', [...both((s) => [[-1000, s * 1330, 1230], [-13300, s * 1330, 1230]]), ...both((s) => [[-1000, s * 1330, 700], [-13300, s * 1330, 700]]), ...both((s) => Array.from({ length: 10 }, (_, i) => [[-1000 - i * 1366, s * 1330, 160], [-1000 - i * 1366, s * 1330, 1230]])).flat()], 42, 'zinc'),
    plan('contragiek-rooster-2', [[-1000, -1350], [-1000, -700], [-13300, -700], [-13300, -1350]], 150, 180, 'zinc'),
    rods('contragiek-tui', both((s) => [[[-900, s * 300, 1100], [-9200, s * 560, 200]]]).flat(), 90, 'yellow'),
    round('lier', 'y', [[-520, 0], [520, 0], [520, 420], [480, 420], [480, 300], [-480, 300], [-480, 420], [-520, 420]], 'rope', [-9900, 0, 640]),
    block('lier-motor', [-10900, -10350], [-450, 450], [200, 850], 'grey', 60),
    side('schakelkast', [[-5600, 190], [-3700, 190], [-3700, 2150, 60], [-5600, 2150, 60]], -500, 500, 'grey'),
    rods('schakelkast-deur', ringed([-5500, -502, 260], [-3800, -502, 260], [-3800, -502, 2080], [-5500, -502, 2080]).concat([[[-4650, -502, 260], [-4650, -502, 2080]]]), 16, 'dark'),
    Array.from({ length: 5 }, (_, i) => block(`contragewicht-${i + 1}`, [-13300 + i * 420, -12905 + i * 420], [-500, 500], [-1800, 420], 'ballast', 40)),
    rods('contragewicht-as', Array.from({ length: 5 }, (_, i) => [[-13100 + i * 420, -640, 330], [-13100 + i * 420, 640, 330]]), 80, 'dark'),
    rods('hijskabel', [[[-9900, 0, 950], [0, 0, 2420]], [[0, 0, 2420], [1300, 0, 180]], [[1300, 0, 180], ['lg + 1200', 0, 180]]], 20, 'rope'),
    pose('kat', { dx: 'R' }, 'boven'), on('kat', trolley(jb, 'hk', 420, 4)), pose('haak', { dz: '-hk' }, 'kat'), on('haak', hookBlock('haakblok', 480, 2)),
  ];
  const nodes = [pose('kraan', {}), on('kraan', base), pose('boven', { swing: 's', dz: zj }, 'kraan'), on('boven', upper),
    on('boven', []), on('kraan', rods('masttop-verlenging', [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => [[(m / 2) * x, (m / 2) * y, '850 + 3900 * n'], [(m / 2) * x, (m / 2) * y, `${zj} - 2100`]]), 150, 'yellow', 4))];
  const { nodes: made, colours } = painted(...nodes);
  const source = { name: 'Liebherr, technische gegevens 172 EC-B 8', url: 'https://assets-cdn.liebherr.com/assets/api/18fdc432-8f80-41d8-8210-1c9e82d580b4/Original' };
  return {
    id: 'torenkraan-62m', name: ['Torenkraan, giek 62,5 m', 'Tower crane, 62.5 m jib'], text: ['Bovendraaiende torenkraan op een kruisvoet met ballast, met mastdelen, contragiek, kat en lastentabel.', 'Top-slewing tower crane on a ballasted cross base, with mast sections, counter-jib, trolley and its load chart.'], folder: 'terrein', category: 'site', lod: 350, preview: 'standaard', material: 'staal', classification: PROXY,
    parameters: [mass('mq', 'Q', 'Grootste hijslast', 'Largest load'), size('bm', 'b_m', 'Breedte mast', 'Mast width'), size('hm', 'h_m', 'Hoogte mastdeel', 'Mast section height'), size('bv', 'b_v', 'Kruisvoet', 'Cross base'), size('Rb', 'R_b', 'Lengte contragiek', 'Counter-jib length'),
      { ...free('lg', 'l_g', 'Gieklengte', 'Jib length', 40000, 24400), maximum: 62500 }, { name: 'n', symbol: 'n', kind: 'integer', unit: '1', role: 'instance', default: { number: 6 }, minimum: 1, maximum: 8, names: T('Aantal mastdelen', 'Number of mast sections') }, { ...free('R', 'R', 'Vlucht', 'Radius', 22000, 2600), maximum: 62500 }, turned('s', 's', 'Zwenkhoek', 'Slewing angle', 0, -180, 180), { ...free('hk', 'h_k', 'Haak onder de giek', 'Hook below the jib', 4500, 1500), maximum: 35000 },
      worked('Hh', 'H', 'Grootste haakhoogte', 'Largest hook height'), { ...worked('over', 'x_r', 'Giek voorbij de haak', 'Jib beyond the hook'), minimum: 0 }],
    formulas: [{ parameter: 'Hh', expression: '2700 + 3900 * n' }, { parameter: 'over', expression: 'lg - R' }], nodes: made, colours,
    types: [type('Torenkraan 62,5 m, 8 t', 'Tower crane 62.5 m, 8 t', { mq: 8000, bm: m, hm: 3900, bv: 3800, Rb: 13400 }, ['172 EC-B 8', 'bouwkraan', 'flat-top', 'bovendraaier'], 'standaard')],
    sources: [{ ...source, consulted: READ, use: 'De hoofdmaten, de haakhoogten en de lastentabel' }],
    note: `De hoofdmaten en de lasten zijn overgenomen van 172 EC-B 8; de vorm ertussen is een eigen, algemene vorm. Vrijstaand op de kruisvoet gaat deze mast tot acht delen. ${CHART_NOTE}`,
    loadChart: chartOf('tower', { nearest: 2.6, crane: '172 EC-B 8', setup: ['tot 50 m haakhoogte, belastingstand LM1', 'up to 50 m hook height, load mode LM1'], source }),
  };
})();

export const FAMILIES = [...TELESCOPIC, folding, selfErecting, tower];
if (process.argv[1]?.replaceAll('\\', '/').endsWith('import-cranes.mjs')) writeFamilies(FAMILIES);
