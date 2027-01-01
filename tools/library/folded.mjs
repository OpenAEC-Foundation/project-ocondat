// Punched and folded steel, worked out per article: strips along a path with rounded bends, and holes
// spread evenly over their legs. The outlines go into the type; the node typeParts draws them.
// x is the width, y comes out of the wall and z goes up. All numbers are millimetres.

const r2 = (v) => { const n = Math.round(v * 100) / 100; return n === 0 ? 0 : n; };
const tidy = (loop) => loop.map(([x, y, b = 0]) => (Math.abs(b) > 1e-6 ? [r2(x), r2(y), Math.round(b * 1e5) / 1e5] : [r2(x), r2(y)]));
/** Points of a loop with its arcs worked out. */
const flat = (loop) => loop.flatMap(([x1, y1, b = 0], i) => {
  if (!b) return [[x1, y1]];
  const [x2, y2] = loop[(i + 1) % loop.length];
  const k = (1 - b * b) / (4 * b);
  const [cx, cy] = [(x1 + x2) / 2 - k * (y2 - y1), (y1 + y2) / 2 + k * (x2 - x1)];
  const sweep = 4 * Math.atan(b);
  const from = Math.atan2(y1 - cy, x1 - cx);
  const r = Math.hypot(x1 - cx, y1 - cy);
  return Array.from({ length: 12 }, (_, j) => from + (sweep * j) / 12).map((a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]);
});

// --- Outlines, counter-clockwise, and holes, clockwise ----------------------------------------------
export const rect = ([x0, x1], [y0, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Corners rounded with radius r, or with the third number of a corner. */
export const rounded = (corners, r = 0) => corners.flatMap(([x, y, own = r], i) => {
  if (!own) return [[x, y]];
  const [p, q] = [corners.at(i - 1), corners[(i + 1) % corners.length]];
  const way = ([a, b]) => { const l = Math.hypot(a - x, b - y); return [(a - x) / l, (b - y) / l]; };
  const [u, v] = [way(p), way(q)];
  const between = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
  const back = own / Math.tan(between / 2);
  const left = -u[0] * v[1] + u[1] * v[0] > 0 ? 1 : -1;
  return [[x + u[0] * back, y + u[1] * back, left * Math.tan((Math.PI - between) / 4)], [x + v[0] * back, y + v[1] * back]];
});
export const circle = (x, y, d) => [[x - d / 2, y, 1], [x + d / 2, y, 1]];
const bore = (x, y, d) => [[x - d / 2, y, -1], [x + d / 2, y, -1]];
/** A slot w wide and l long, turned over an angle; w equal to l with `square` is a square hole. */
const slot = (x, y, w, l, turn = 0, square = false) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [a, h] = [w / 2, square ? l / 2 : (l - w) / 2];
  return (square ? [[-a, -h], [-a, h], [a, h], [a, -h]] : [[-a, -h], [-a, h, -1], [a, h], [a, -h, -1]]).map(([u, v, b = 0]) => [x + u * c - v * s, y + u * s + v * c, b]);
};

// --- Holes -----------------------------------------------------------------------------------------
const num = (s) => Number(String(s).replace(',', '.'));
/** Reads "4/6,5-2/13" and "2/13x50-11x30"; what is no size of a hole is left out. */
export function holesOf({ holes, slots, diagonal, square } = {}) {
  const made = [];
  const read = (text, more = {}) => String(text ?? '').replaceAll(/\s/g, '').replaceAll(/diag\.?|open|dicht/g, '').split('-').forEach((part) => {
    const m = /^(?:(\d+)[/])?(\d+(?:,\d+)?)(?:x(\d+(?:,\d+)?))?$/.exec(part);
    if (!m) return;
    const [a, b] = [num(m[2]), m[3] ? num(m[3]) : 0];
    for (let i = 0; i < (m[1] ? Number(m[1]) : 1); i++) made.push(b ? { w: Math.min(a, b), l: Math.max(a, b), ...more } : { w: a, l: a });
  });
  read(String(holes ?? '').replaceAll('M', '').replace(/^(\d+)x(\d+)-(\d+)x(\d+)$/, '$1/$2-$3/$4'));
  read(slots, /diag/.test(slots ?? '') ? { turn: Math.PI / 4 } : {});
  read(diagonal === 1 ? '' : diagonal, { turn: Math.PI / 4 });
  read(square, { square: true });
  return made.sort((p, q) => q.w * q.l - p.w * p.l);
}
/** How far a point lies outside a hole that is already there. */
const away = (x, y, q) => {
  const h = (q.l - q.w) / 2;
  const [u, v] = [Math.sin(q.turn ?? 0) * -1, Math.cos(q.turn ?? 0)];
  const k = Math.max(-h, Math.min(h, (x - q.x) * u + (y - q.y) * v));
  return Math.hypot(x - q.x - k * u, y - q.y - k * v) - q.w / 2;
};
/** Spreads holes over a field x0..x1 by y0..y1: the large ones in the middle, the others as far apart as they go. */
export function spread(all, [x0, x1], [y0, y1], given = []) {
  const [w, h] = [x1 - x0, y1 - y0];
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const tall = h >= w;
  const put = [...given];
  const missed = [];
  const spots = (o) => {
    const ends = [0, (o.l - o.w) / 2];
    const a = o.turn ?? (tall ? 0 : Math.PI / 2);
    return ends.flatMap((e) => (e ? [-e, -e / 2, 0, e / 2, e] : [0])).map((e) => [-Math.sin(a) * e, Math.cos(a) * e]);
  };
  // The free room round a hole at x and y; it stops as soon as there is no more than `least`.
  const room = (o, around, x, y, least, line) => {
    let free = (line ? cap : 60) + o.w / 2;
    for (const [dx, dy] of around) {
      const [px, py] = [x + dx, y + dy];
      const [across, on] = tall ? [Math.min(px - x0, x1 - px), Math.min(py - y0, y1 - py)] : [Math.min(py - y0, y1 - py), Math.min(px - x0, x1 - px)];
      if (Math.min(across, on) - o.w / 2 <= 0.6) return -1;
      free = Math.min(free, on, line ? free : across);
      if (free - o.w / 2 <= least) return -1;
      for (const q of put) {
        // A hole that is far off along either side needs no exact distance.
        const reach = q.l / 2 + free;
        if (Math.abs(px - q.x) > reach || Math.abs(py - q.y) > reach) continue;
        free = Math.min(free, away(px, py, q));
        if (free - o.w / 2 <= least) return -1;
      }
    }
    return free - o.w / 2;
  };
  const add = (o, x, y) => put.push({ ...o, x, y, turn: o.turn ?? (tall ? 0 : Math.PI / 2) });
  // Many equal holes in a long strip stand in two staggered rows or more.
  const sizes = Map.groupBy(all, (o) => `${o.w}x${o.l}`);
  const [long, short] = tall ? [h, w] : [w, h];
  const [most] = [...sizes.values()].sort((p, q) => q.length - p.length || q[0].w - p[0].w).filter((list) => list.length > 11 && (sizes.size === 1 || list[0].w >= 0.2 * short));
  const rows = most ? Math.max(2, Math.round(Math.sqrt((most.length * short) / long))) : 0;
  const step = most ? Math.min(long / most.length, (long - most[0].l - 2) / (most.length - 1)) : 0;
  // Only where they stay clear of the edges and of each other.
  const fits = most && short / rows > most[0].w + 1 && step * rows > most[0].l + 1 && Math.hypot(step, short / rows) > most[0].l + 1;
  if (fits && long / short > 2.2 && !given.length) {
    most.forEach((o, i) => {
      const u = (i - (most.length - 1) / 2) * step;
      const v = ((i % rows) - (rows - 1) / 2) * (short / rows);
      add(o, ...(tall ? [mx + v, my + u] : [mx + u, my + v]));
    });
    all = all.filter((o) => !most.includes(o));
  }
  const known = new Map();
  const fieldOf = (nx, ny) => {
    const key = `${nx}x${ny}`;
    let f = known.get(key);
    if (!f) {
      const at = Array.from({ length: (nx + 1) * (ny + 1) }, (_, k) => [nx ? x0 + (w * Math.floor(k / (ny + 1))) / nx : mx, ny ? y0 + (h * (k % (ny + 1))) / ny : my]);
      f = { done: 0, xs: at.map(([x]) => x), ys: at.map(([, y]) => y), free: at.map(([x, y]) => (nx && ny ? Math.min(x - x0, x1 - x, y - y0, y1 - y) : nx ? Math.min(x - x0, x1 - x) : Math.min(y - y0, y1 - y))), far: at.map(([x, y]) => 0.002 * Math.hypot(x - mx, y - my)) };
      known.set(key, f);
    }
    for (; f.done < put.length; f.done++) for (let k = 0; k < f.free.length; k++) if (f.free[k] > 0) f.free[k] = Math.min(f.free[k], away(f.xs[k], f.ys[k], put[f.done]));
    return f;
  };
  const n = 24;
  // Large holes stand on the middle line, and small ones too where the strip is narrow.
  const onLine = (o) => o.w >= 9 || o.l > o.w || short < 3 * o.w;
  const cap = Math.min(60, Math.max(2, (long - all.filter(onLine).reduce((sum, o) => sum + o.l, 0)) / (all.filter(onLine).length + 1)));
  const fine = Math.min(300, Math.max(n * 2, Math.round((long / short) * 12)));
  for (const o of all) {
    let best = [0.6];
    // A round hole reads its room from a field that is kept up to date with the holes already there.
    const round = ({ w: bore }, nx, ny) => {
      const line = !nx || !ny;
      if (line && short / 2 - bore / 2 <= 0.6) return;
      const { xs, ys, free, far } = fieldOf(nx, ny);
      for (let k = 0; k < free.length; k++) {
        const room = Math.min((line ? cap : 60) + bore / 2, free[k]) - bore / 2 - far[k];
        if (room > best[0]) best = [room, xs[k], ys[k]];
      }
    };
    const around = spots(o);
    // First on the middle line, where the large holes belong; small ones may go anywhere.
    const grid = (nx, ny) => { if (o.l === o.w) { round(o, nx, ny); return; } for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const [x, y] = [nx ? x0 + (w * i) / nx : mx, ny ? y0 + (h * j) / ny : my]; const off = 0.002 * Math.hypot(x - mx, y - my); const free = room(o, around, x, y, best[0] + off, !nx || !ny) - off; if (free > best[0]) best = [free, x, y]; } };
    if (onLine(o)) grid(tall ? 0 : fine, tall ? fine : 0);
    if (best.length === 1 || !onLine(o)) grid(Math.min(tall ? n : fine, Math.ceil(w / 2)), Math.min(tall ? fine : n, Math.ceil(h / 2)));
    if (best.length === 1) missed.push(o); else add(o, best[1], best[2]);
  }
  return { put, missed };
}
export const cuts = (put) => put.map((o) => (o.l > o.w || o.square ? slot(o.x, o.y, o.w, o.l, o.turn, o.square) : bore(o.x, o.y, o.w)));

/** Deals holes out over fields, the largest first, each to the field with most room for its size. */
export function deal(all, fields) {
  const load = fields.map(() => 0);
  const lists = fields.map(() => []);
  const missed = [];
  for (const o of all) {
    const order = fields.map(([x, y], i) => ({ i, area: (x[1] - x[0]) * (y[1] - y[0]), long: Math.max(x[1] - x[0], y[1] - y[0]) }))
      .filter(({ long }) => long > o.l + 2).sort((p, q) => (load[p.i] + 1) / p.area - (load[q.i] + 1) / q.area);
    if (!order.length) { missed.push(o); continue; }
    load[order[0].i] += o.w > 20 ? 4 : 1;
    lists[order[0].i].push(o);
  }
  let out = lists.map((list, i) => spread(list, ...fields[i]));
  // What does not fit in its own field gets a chance in the next.
  for (const [i, { missed: left }] of out.entries()) for (const o of left) {
    const other = fields.findIndex((f, j) => j !== i && !spread([...lists[j], o].sort((p, q) => q.w * q.l - p.w * p.l), ...f).missed.length);
    if (other < 0) missed.push(o); else { lists[other].push(o); lists[other].sort((p, q) => q.w * q.l - p.w * p.l); out = lists.map((list, k) => (k === other ? spread(list, ...fields[k]) : out[k])); }
  }
  return { puts: out.map(({ put }) => put), missed };
}

// --- Plates and strips -------------------------------------------------------------------------------
export const lying = (id, loops, z, t) => ({ id, axis: 'z', from: z, length: t, loops });
/** An upright plate, seen from the front: its outline in x and z. */
export const facing = (id, loops, y, t) => ({ id, axis: 'y', from: y, length: t, loops: loops.map((l) => l.map(([x, z, b = 0]) => [-x, z, b])).map((l) => l.map((_, i) => { const p = l.at(-1 - i); const before = l.at(-2 - i) ?? l.at(-1); return [p[0], p[1], before[2]]; })) });
/** A plate seen from the side: its outline in y and z. */
export const sided = (id, loops, x, t) => ({ id, from: x, length: t, loops });
/** An upright round or many-sided bar. */
export const upright = (id, x, y, d, z, l) => lying(id, [circle(x, y, d)], z, l);

/**
 * A strip b wide and t thick along a path of points in y and z, its steel on the right of the way it
 * goes. Bends have an inner radius r. Holes are dealt out over the legs, or `own` gives them per leg.
 */
export function strip(id, path, b, t, { r = t * 0.6, holes = [], skip = [], corner = 0, legs: shape = {}, fields = {}, at = 0 } = {}) {
  const ways = path.slice(1).map(([y, z], i) => { const [dy, dz] = [y - path[i][0], z - path[i][1]]; const l = Math.hypot(dy, dz); return { u: [dy / l, dz / l], l }; });
  // A positive turn goes to the right, with the path on the outside of the bend.
  const turns = ways.slice(1).map(({ u }, i) => Math.asin(Math.max(-1, Math.min(1, ways[i].u[1] * u[0] - ways[i].u[0] * u[1])))).map((a, i) => (ways[i].u[0] * ways[i + 1].u[0] + ways[i].u[1] * ways[i + 1].u[1] < -1e-9 ? Math.sign(a) * (Math.PI - Math.abs(a)) : a));
  const trims = turns.map((a) => (a > 0 ? r + t : r) * Math.tan(Math.abs(a) / 2));
  const parts = [];
  const spans = ways.map(({ l }, i) => [trims[i - 1] ?? 0, l - (trims[i] ?? 0)]);
  if (spans.some(([a, z]) => z - a < 0.05)) throw new Error(`${id}: a leg is too short for its bends`);
  const margin = Math.min(3, b / 8);
  const usable = spans.map((s, i) => ({ s, i })).filter(({ i }) => !skip.includes(i));
  const { puts, missed } = deal(holes, usable.map(({ s: [a, z], i }) => fields[i]?.(at - b / 2, at + b / 2, a, z) ?? [[at - b / 2 + margin * 0.3, at + b / 2 - margin * 0.3], [a, z]]));
  ways.forEach(({ u, l }, i) => {
    const [a, z] = spans[i];
    const [first, last] = [i === 0 && corner ? corner : 0, i === ways.length - 1 && corner ? corner : 0];
    // The outline as width and way along the leg.
    const base = shape[i]?.(at - b / 2, at + b / 2, a, z) ?? [rounded([[at - b / 2, a, first], [at + b / 2, a, first], [at + b / 2, z, last], [at - b / 2, z, last]])];
    const loops = [...base, ...cuts(puts[usable.findIndex((q) => q.i === i)] ?? [])];
    const [y0, z0] = path[i];
    const name = ways.length === 1 ? id : `${id}-${i + 1}`;
    const turned = (f) => loops.map((loop) => loop.map(([x, s, bulge = 0]) => [...f(x, s), bulge]));
    /** Mirrored loops, put back in their own order: each arc keeps the way it bulges. */
    const back = (list) => list.map((loop) => loop.map((_, k) => { const p = loop.at(-1 - k); const before = loop.at(-2 - k) ?? loop.at(-1); return [p[0], p[1], before[2] ?? 0]; }));
    if (Math.abs(u[1]) < 1e-9) parts.push(lying(name, u[0] > 0 ? turned((x, s) => [x, y0 + s]) : back(turned((x, s) => [x, y0 - s])), u[0] > 0 ? z0 - t : z0, t));
    else if (Math.abs(u[0]) < 1e-9) parts.push({ id: name, axis: 'y', from: u[1] > 0 ? y0 : y0 - t, length: t, loops: u[1] > 0 ? back(turned((x, s) => [-x, z0 + s])) : turned((x, s) => [-x, z0 - s]) });
    // A slanted leg is made along x, lifted to its angle and then turned into the plane of the strip.
    else parts.push({ ...lying(name, turned((x, s) => [s, -x]), -t, t), aim: [(Math.atan2(u[1], u[0]) * 180) / Math.PI, 90], move: [0, y0, z0] });
  });
  turns.forEach((a, i) => {
    const [p, u, v] = [path[i + 1], ways[i].u, ways[i + 1].u];
    const right = ([y, z]) => [z, -y];
    const from = [p[0] - u[0] * trims[i], p[1] - u[1] * trims[i]];
    const to = [p[0] + v[0] * trims[i], p[1] + v[1] * trims[i]];
    const over = (q, w) => [q[0] + right(w)[0] * t, q[1] + right(w)[1] * t];
    const k = Math.tan(Math.abs(a) / 4);
    // Each bend is drawn counter-clockwise: along its outside, and back along its inside.
    const loop = a > 0 ? [[...to, k], from, [...over(from, u), -k], over(to, v)] : [[...over(from, u), k], over(to, v), [...to, -k], from];
    parts.push(sided(`${id}-zetting-${i + 1}`, [loop], at - b / 2, b));
  });
  return Object.assign(parts, { missed });
}

// --- The section ------------------------------------------------------------------------------------
/** Where a set of loops is crossed by the line x = at: pairs along the other axis. */
const crossed = (loops, at) => {
  const hits = loops.flatMap((loop) => { const p = flat(loop); return p.flatMap(([x1, y1], i) => { const [x2, y2] = p[(i + 1) % p.length]; return (x1 > at) === (x2 > at) ? [] : [y1 + ((at - x1) / (x2 - x1)) * (y2 - y1)]; }); }).sort((a, b) => a - b);
  return Array.from({ length: Math.floor(hits.length / 2) }, (_, i) => [hits[2 * i], hits[2 * i + 1]]).filter(([a, b]) => b - a > 0.02);
};
/** What the plane x = at cuts out of parts, as loops in y and z. */
export function sectionOf(parts, at = 0.013) {
  return parts.flatMap(({ axis, from, length, loops, aim, move = [0, 0, 0], material }) => {
    if (!axis) return from < at && from + length > at ? [{ loops, material }] : [];
    // Of what is turned round z, only what stands square to the section counts.
    if (axis === 'y' && aim && aim[1] % 180) return [];
    const lines = crossed(axis === 'z' && aim ? loops.map((l) => l.map(([x, y, b = 0]) => [-y, x, b])) : loops, axis === 'z' ? at : -at);
    if (axis === 'y' && aim?.[1]) return lines.map(([a, z]) => ({ loops: [rect([-from - length, -from], [a, z])], material }));
    if (axis === 'y') return lines.map(([a, z]) => ({ loops: [rect([from, from + length], [a, z])], material }));
    const [c, s] = aim ? [Math.cos((aim[0] * Math.PI) / 180), Math.sin((aim[0] * Math.PI) / 180)] : [1, 0];
    return lines.map(([a, z]) => ({ loops: [rect([a, z], [from, from + length]).map(([y, h]) => [move[1] + y * c - h * s, move[2] + y * s + h * c])], material }));
  });
}
/** Parts and their section as the shape of a type. */
export const shapeOf = (parts, material) => ({
  regions: sectionOf(parts).map(({ loops, material: own }) => ({ material: own ?? material, loops: loops.map((l) => flat(l).map(([y, z]) => [r2(y), r2(z)])) })),
  parts: parts.map(({ axis, from, length, loops, aim, move, material: own }, i) => ({ id: String(i + 1), ...(axis ? { axis } : {}), from: r2(from), length: r2(length), loops: loops.map(tidy), ...(aim ? { aim: aim.map(r2), move: move.map(r2) } : {}), ...(own ? { material: own } : {}) })),
});
