// Sections folded from steel strip: the middle line of the strip, its folds rounded, given a thickness.

const unit = ([ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay); return [(bx - ax) / l, (by - ay) / l]; };
const round = (v) => Math.round(v * 1000) / 1000;

/**
 * The outline of a strip of thickness t that follows a line, counter-clockwise.
 * `inside` is the radius on the inner side of each fold. The middle of an arc of
 * `steps` pieces lies a little inside the true arc.
 */
export function folded(line, t, inside, steps = 4) {
  const [left, right] = [[], []];
  const put = ([x, y], [u, v]) => { left.push([x - (v * t) / 2, y + (u * t) / 2]); right.push([x + (v * t) / 2, y - (u * t) / 2]); };
  const radius = inside + t / 2;
  line.forEach((q, i) => {
    if (i === 0) { put(q, unit(q, line[1])); return; }
    const u = unit(line[i - 1], q);
    if (i === line.length - 1) { put(q, u); return; }
    const v = unit(q, line[i + 1]);
    const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    const side = Math.sign(turn);
    const cut = radius * Math.tan(Math.abs(turn) / 2);
    const start = [q[0] - u[0] * cut, q[1] - u[1] * cut];
    const centre = [start[0] - u[1] * radius * side, start[1] + u[0] * radius * side];
    const pieces = Math.max(1, Math.round((steps * Math.abs(turn)) / (Math.PI / 2)));
    for (let k = 0; k <= pieces; k += 1) {
      const [c, s] = [Math.cos((turn * k) / pieces), Math.sin((turn * k) / pieces)];
      const [x, y] = [start[0] - centre[0], start[1] - centre[1]];
      put([x * c - y * s + centre[0], x * s + y * c + centre[1]], [u[0] * c - u[1] * s, u[0] * s + u[1] * c]);
    }
  });
  const loop = [...left, ...right.reverse()].map((p) => p.map(round));
  const area = loop.reduce((sum, [x, y], i) => { const [p, q] = loop[(i + 1) % loop.length]; return sum + x * q - p * y; }, 0);
  return area > 0 ? loop : loop.reverse();
}

/** The middle line of a Z: the bottom flange to the left, the top flange to the right, the web at x = 0. */
export const zLine = ({ h, b1, c1, b2, c2, t }) => {
  const m = t / 2;
  return [[t - b1, c1], [t - b1, m], [0, m], [0, h - m], [b2 - t, h - m], [b2 - t, h - c2]];
};

/**
 * The middle line of a Sigma, open to the right, its back at x = 0. The web is
 * straight over `he` beside each flange and folds inwards by `e` over a height `k`.
 * The lip may end in a return: a piece of `back` long that turns in, `fall` times
 * as steep as it is long.
 */
export function sigmaLine({ h, b, c, t, he, e, k, back = 0, fall = 0 }) {
  const m = t / 2;
  const x = b - m;
  const lip = back ? [[x - back * Math.sqrt(1 - fall * fall), c - m], [x, c - m - back * fall]] : [[x, c]];
  const half = [...lip, [x, m], [m, m], [m, he], [m + e, he + k]];
  return [...half, ...half.toReversed().map(([px, py]) => [px, h - py])];
}

/** The area and the moments of inertia about the level and the upright axis through the middle of gravity of a loop. */
export function propertiesOf(loop) {
  let [a, sx, sy, xx, yy] = [0, 0, 0, 0, 0];
  loop.forEach(([x, y], i) => {
    const [p, q] = loop[(i + 1) % loop.length];
    const w = x * q - p * y;
    a += w / 2; sx += (w * (x + p)) / 6; sy += (w * (y + q)) / 6;
    xx += (w * (x * x + x * p + p * p)) / 12; yy += (w * (y * y + y * q + q * q)) / 12;
  });
  return { A: a, Iy: yy - (sy * sy) / a, Iz: xx - (sx * sx) / a };
}
