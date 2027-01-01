// The cross-section of a folded or extruded aluminium sill. The wall face is y = 0 and the sill comes
// to the viewer, to -y; z = 0 is the outer corner under the upstand, where the sill meets the frame.
const rad = (degrees) => (degrees * Math.PI) / 180;
const round = (v) => Math.round(v * 1000) / 1000 + 0;

/** A corner of an outline cut off by an arc of radius r. */
function eased(points, radii) {
  return points.flatMap((p, i) => {
    const r = radii[i];
    if (!r) return [p];
    const [a, b] = [points.at(i - 1), points[(i + 1) % points.length]];
    const way = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const [u, v] = [way(a), way(b)];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    const cut = r / Math.tan(half);
    const l = Math.hypot(u[0] + v[0], u[1] + v[1]);
    const centre = [0, 1].map((k) => p[k] + ((u[k] + v[k]) / l) * (r / Math.sin(half)));
    const [from, to] = [u, v].map((w) => Math.atan2(p[1] + w[1] * cut - centre[1], p[0] + w[0] * cut - centre[0]));
    const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return Array.from({ length: 5 }, (_, k) => from + (turn * k) / 4).map((g) => [centre[0] + r * Math.cos(g), centre[1] + r * Math.sin(g)]);
  });
}

/**
 * The outline of a sill: `A` deep, a front of `hv`, an upstand of `ha` from the outer corner, under a
 * slope. `lip` returns under the front parallel to the slope, `foot` level, and `hook` at 45 degrees.
 * `below` is how far the upstand runs on under the slope; `tr` is its own thickness.
 */
export function sillOutline({ A, hv, ha, slope, t, tr = t, lip = 0, foot = 0, hook = 0, below = 0, double, outline, radius = 0 }) {
  if (outline) { const low = 6; return outline.map(([x, z]) => [round(x - A), round(z - low), 0]); }
  const [tan, cos] = [Math.tan(rad(slope)), Math.cos(rad(slope))];
  const under = (x) => x * tan - t / cos;
  const corner = under(A);
  const top = corner - below + ha;
  const r = (v) => (radius ? v : 0);
  // From the inside of the front, down and round the outside, along the top and back underneath.
  const front = [];
  const add = (x, z, e = 0) => front.push([x, z, e]);
  add(t, under(t), r(radius));
  if (lip) { add(t, -hv + t / cos + t * tan, r(radius)); add(lip, -hv + t / cos + lip * tan); add(lip, -hv + lip * tan); } else if (hook) { const s = t * Math.SQRT2; add(t, -hv + t + s); add(hook - t / Math.SQRT2, -hv + hook - t / Math.SQRT2 + s); add(hook, -hv + hook); } else if (foot) { add(t, -hv + t); add(foot, -hv + t); add(foot, -hv); } else add(t, -hv);
  add(0, -hv, lip || foot ? r(radius + t) : 0);
  add(0, 0, r(radius + t));
  add(A - tr, (A - tr) * tan, r(radius));
  if (double) { const [wide, high] = double; add(A - tr, top - high); add(A - wide, top - high); add(A - wide, top); } else add(A - tr, top);
  add(A, top);
  if (below) { add(A, corner - below); add(A - tr, corner - below); add(A - tr, under(A - tr)); } else add(A, corner, lip ? r(radius + t) : 0);
  return eased(front.map(([x, z]) => [x, z]), front.map((p) => p[2])).map(([x, z]) => [round(x - A), round(z - corner), 0]).reverse();
}

/** A plain end plate as high as the upstand behind and `over` above the slope in front. */
export function endPlate({ A, hv, ha, slope, t }, over = 10) {
  const tan = Math.tan(rad(slope)); const corner = A * tan - t / Math.cos(rad(slope));
  return [[-A, -hv - corner], [0, 0], [0, ha], [-A, over - corner]].map(([y, z]) => [round(y), round(z), 0]);
}

/**
 * A folded cap on a wall `bm` wide, t thick: a deep left side of `left` with a return, a top, and a right
 * side of `front`. `lean` turns the right side out by 20 degrees, `rim` puts a raised edge at the left,
 * `slope` lets the top fall to the right, `ridge` makes a roof of two slopes and `round` a half-round
 * left edge. The top of the wall is z = 0 and the wall stands in the middle under y = 0.
 */
export function copingOutline({ t, return: back, front, extra, left, bm, lean, rim, slope = 0, ridge = 0, round: bent }) {
  const width = bm + extra;
  // The left side hangs 30 mm in front of the wall, or as the drawing of the half-round one says.
  const x0 = -bm / 2 - (bent ? 60 : 30);
  const x1 = x0 + width;
  // The middle line of the sheet, from the left return to the right one.
  const fall = (x) => (ridge ? -Math.abs(x - (x0 + x1) / 2) * Math.tan(rad(ridge)) : -(x - x0) * Math.tan(rad(slope)));
  const level = 12; // room for the clips between the wall and the cap
  const lift = level - Math.min(...[-bm / 2, bm / 2].map(fall)) - t / 2 + t;
  const z = (x) => fall(x) + lift;
  const [a, b] = [x0 + t / 2, x1 - t / 2];
  const line = [];
  if (bent) {
    const r = left / 2 - t / 2; const c = [a + r, z(a) - r];
    line.push([x0 + 45, c[1] - r]); for (let k = 0; k <= 12; k += 1) { const g = -Math.PI / 2 - (Math.PI * k) / 12; line.push([c[0] + r * Math.cos(g), c[1] + r * Math.sin(g)]); }
  } else {
    const high = z(a) + (rim ? left - front : 0); const foot = z(a) + t / 2 - front + t / 2;
    line.push([x0 + back, foot], [a, foot], [a, high]);
    if (rim) line.push([a + 1.4 * (left - front), z(a + 1.4 * (left - front))]);
  }
  if (ridge) line.push([(x0 + x1) / 2, z((x0 + x1) / 2)]);
  line.push([b, z(b)]);
  const g = lean ? rad(20) : 0; const down = front - t;
  const foot = [b + down * Math.sin(g), z(b) - down * Math.cos(g)];
  line.push(foot, [foot[0] - (back - t / 2) * Math.cos(g), foot[1] - (back - t / 2) * Math.sin(g)]);
  // The sheet: the line moved half its thickness to either side, with mitred corners.
  const side = (s) => line.map((p, i) => {
    const way = (q, w) => { const l = Math.hypot(w[0] - q[0], w[1] - q[1]); return [(w[0] - q[0]) / l, (w[1] - q[1]) / l]; };
    const u = i ? way(line[i - 1], p) : way(p, line[1]); const v = i < line.length - 1 ? way(p, line[i + 1]) : u;
    const n = [-(u[1] + v[1]), u[0] + v[0]]; const scale = 2 / (n[0] ** 2 + n[1] ** 2);
    return [round(p[0] + (s * t * n[0] * scale) / 2), round(p[1] + (s * t * n[1] * scale) / 2), 0];
  });
  return [...side(-1), ...side(1).reverse()];
}
