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
