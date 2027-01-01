// Takes the profile series of Open Frame Studio over as cut regions per material.
//   node tools/library/convert-frame-profiles.mjs <folder-of-open-frame-studio>
// The app splits a section into walls, chambers, thermal breaks and steel; this
// uses the app's own code for that, so both draw the same shape.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const app = process.argv[2];
if (!app) throw new Error('Usage: convert-frame-profiles.mjs <folder-of-open-frame-studio>');
const load = (name) => import(pathToFileURL(join(app, 'ui/src/lib', name)).href);
const { systemProfileSolids, sectionSweepLayers } = await load('systemProfileSolids.js');
const { generateProfileGeometry } = await load('profileContour.js');

const round = (v) => Number(v.toFixed(3));
const areaOf = (loop) => loop.reduce((sum, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return sum + (x * v - u * y) / 2; }, 0);
const inside = (loop, [px, py]) => loop.reduce((odd, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return (y > py) !== (v > py) && px < ((u - x) * (py - y)) / (v - y) + x ? !odd : odd; }, false);

/** The loops of one material: an outside with the chambers in it. */
function regionsOf({ pts, edges, material }) {
  const next = new Map(edges);
  if (next.size !== edges.length) throw new Error('two edges leave one corner');
  const loops = [];
  while (next.size) {
    const loop = [];
    for (let i = next.keys().next().value; next.has(i);) { loop.push(pts[i].map(round)); const to = next.get(i); next.delete(i); i = to; }
    loops.push(loop);
  }
  const outer = loops.filter((l) => areaOf(l) > 0);
  const around = (hole) => outer.filter((l) => hole.every((p) => inside(l, p) || l.some((q) => q[0] === p[0] && q[1] === p[1])) || inside(l, hole[0])).sort((a, b) => areaOf(a) - areaOf(b))[0];
  const holes = loops.filter((l) => areaOf(l) < 0);
  return outer.map((l) => ({ material, loops: [l, ...holes.filter((h) => around(h) === l)] }));
}

/** Timber behind an aluminium cap; the gap between them stays open. */
function timberAluminium({ crossSection, innerWalls: [cap, gap] }) {
  const w = Math.max(...crossSection.map((p) => p[0]));
  const deep = Math.max(...cap.map((p) => p[1]));
  const inner = Math.max(...gap.map((p) => p[1]).filter((y) => y < deep));
  const right = Math.max(...gap.map((p) => p[0]).filter((x) => gap.some((q) => q[0] === x && q[1] === inner)));
  const left = Math.min(...gap.filter((p) => p[1] === inner).map((p) => p[0]));
  const back = crossSection.filter((p) => p[1] > 0);
  return [
    { material: 'wood', loops: [[[left, inner], [right, inner], [right, deep], [w, deep], ...back, ...(left ? [[0, deep], [left, deep]] : [])]] },
    { material: 'aluminum', loops: [cap] },
  ];
}

const NAMES = { insulator: 'insulator', reinforcement: 'reinforcement' };
const found = [];
const left = [];
for (const folder of ['aluminum', 'pvc', 'wood-aluminum', 'wood']) {
  for (const file of readdirSync(join(app, 'profiles', folder)).sort()) {
    for (const p of JSON.parse(readFileSync(join(app, 'profiles', folder, file), 'utf8'))) {
      const open = p.unverifiedFields ?? [];
      // The depth names the system; without a source for it the profile says too little.
      if (open.includes('depth')) { left.push(p.id); continue; }
      const made = generateProfileGeometry(p);
      const same = JSON.stringify(made.crossSection) === JSON.stringify(p.crossSection);
      const solids = systemProfileSolids(p);
      const regions = folder === 'wood-aluminum' ? timberAluminium(p)
        : folder === 'wood' ? [{ material: 'wood', loops: [p.crossSection] }]
          : sectionSweepLayers(solids).flatMap(regionsOf).map((r) => ({ ...r, material: NAMES[r.material] ?? r.material }));
      found.push({
        id: p.id, file: `${folder}/${file.replace('.json', '')}`, name: p.name, ...(p.manufacturer && p.manufacturer !== 'Generiek' ? { manufacturer: p.manufacturer } : {}), ...(p.series ? { series: p.series } : {}), ...(p.articleNumber ? { article: p.articleNumber } : {}),
        width: p.width, depth: p.depth, scheme: same, open: open.map((f) => (/contour/.test(f) ? 'crossSection' : f)).filter((f) => ['width', 'crossSection'].includes(f)),
        links: [...new Set((p.sources ?? []).join(' ').match(/https:\/\/[^\s)]+?(?=[).,;]*(\s|$))/g) ?? [])], regions,
      });
    }
  }
}
const lines = found.map((p) => `  ${JSON.stringify(p)}`).join(',\n');
writeFileSync(new URL('./sources/open-frame-studio/profiles.json', import.meta.url), `{\n "note": "Profile series of Open Frame Studio in millimetres; x is the visible width, y the depth from outside to inside. scheme: the app drew the section from its main sizes. open: sizes without a source.",\n "consulted": "2026-12-22",\n "profiles": [\n${lines}\n ]\n}\n`);
console.log(`${found.length} profiles, left out: ${left.join(', ')}`);
