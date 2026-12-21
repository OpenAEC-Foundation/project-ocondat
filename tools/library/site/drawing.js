// 2D drawing as SVG, with the overall sizes next to it.
import { flatten, lineworkOf } from './core/geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const make = (name, attributes, text) => {
  const element = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  return element;
};
const size = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1, useGrouping: false });

function bounds(lines) {
  const points = lines.flatMap((l) => l.outline);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

export function drawing({ solids, profiles = [] }, { dimensions = true, label = '' } = {}) {
  const lines = lineworkOf(solids, profiles);
  const all = bounds(lines);
  const front = lines.filter((l) => l.layer === 'elevation');
  const main = bounds(front.length ? front : lines);
  const scale = Math.max(all.x1 - all.x0, all.y1 - all.y0);
  const side = dimensions ? scale * 0.13 : scale * 0.02;
  const edge = scale * 0.02;
  const svg = make('svg', {
    viewBox: [all.x0 - side, -all.y1 - side, all.x1 - all.x0 + side + edge, all.y1 - all.y0 + side + edge].join(' '),
    ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }),
  });
  // Glass first, so the edges of the frame stay whole. Loops of one profile
  // form one shape, so a hole stays open.
  const groups = new Map();
  for (const line of [...lines].sort((a, b) => (b.layer === 'glass') - (a.layer === 'glass'))) {
    const key = line.group ?? Symbol('line');
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  for (const group of groups.values()) {
    const { layer } = group[0];
    svg.append(make('path', {
      class: layer,
      'fill-rule': 'evenodd',
      'vector-effect': 'non-scaling-stroke',
      'stroke-width': layer === 'section' ? 1.8 : 1.1,
      d: group.map(({ outline }) => `M${flatten(outline, 12).map(([x, y]) => `${x},${-y}`).join('L')}Z`).join(''),
    }));
  }
  if (!dimensions) return svg;

  const [gap, tick, font] = [scale * 0.045, scale * 0.012, scale * 0.042];
  const line = (x1, y1, x2, y2) => svg.append(make('line', { class: 'dimension', 'vector-effect': 'non-scaling-stroke', x1, y1, x2, y2 }));
  const top = -main.y1 - gap;
  line(main.x0, top, main.x1, top);
  for (const x of [main.x0, main.x1]) line(x - tick, top + tick, x + tick, top - tick);
  svg.append(make('text', { x: (main.x0 + main.x1) / 2, y: top - tick * 1.4, 'font-size': font }, size.format(main.x1 - main.x0)));
  const left = main.x0 - gap;
  line(left, -main.y1, left, -main.y0);
  for (const y of [-main.y0, -main.y1]) line(left - tick, y + tick, left + tick, y - tick);
  const middle = -(main.y0 + main.y1) / 2;
  const x = left - tick * 1.4;
  svg.append(make('text', { x, y: middle, 'font-size': font, transform: `rotate(-90 ${x} ${middle})` }, size.format(main.y1 - main.y0)));
  return svg;
}
