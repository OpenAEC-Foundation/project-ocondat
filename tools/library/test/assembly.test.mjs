// The systems that fill a wall, a floor, a ceiling or a roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { CUTS, amounts, assemble, cutThrough, openersOf, ruleOf, surfaceArea } from '../src/assembly.mjs';
import { volumeOf } from '../src/geometry.mjs';

const library = loadLibrary();
const systems = library.families.map((f) => f.family).filter((f) => ruleOf(f.identity.id));
const get = (id) => systems.find((f) => f.identity.id === id);
const first = (f) => f.types.find((t) => t.id === f.identity.preview) ?? f.types[0];
const box = (solids) => [0, 1, 2].map((k) => { let [low, high] = [Infinity, -Infinity]; for (const s of solids) for (const p of s.points) { low = Math.min(low, p[k]); high = Math.max(high, p[k]); } return [low, high]; });
const volume = (solids) => solids.reduce((sum, s) => sum + volumeOf(s), 0) / 1e9;
const near = (a, b, part, text) => assert.ok(Math.abs(a / b - 1) < part, `${text ?? ''} ${a} is not ${b}`);

test('every system fills a surface with closed bodies, also with rounded corners or an opening', () => {
  assert.ok(systems.length >= 89);
  for (const f of systems) for (const more of [{}, { corner: 700, openings: [{ at: 600, sill: 500, width: 800, height: 900 }] }]) {
    const { solids } = assemble(f, first(f).path, { length: 2600, width: 2000, ...more });
    assert.ok(solids.length, f.identity.id);
    // The volume of a closed body does not depend on where it lies.
    for (const s of solids) near(1e6 + volumeOf({ ...s, points: s.points.map(([x, y, z]) => [x + 5e4, y - 4e4, z + 3e4]) }), 1e6 + volumeOf(s), 2e-3, `${f.identity.id} ${s.id}`);
  }
});

test('a floor has the size that is asked for, and rounded corners take off what lies outside them', () => {
  const f = get('nl-massieve-plaatvloer') ?? get('nl-breedplaatvloer');
  const [square, round] = [0, 1500].map((corner) => assemble(f, first(f).path, { length: 6000, width: 4000, corner }));
  const [[x0, x1], [y0, y1]] = box(square.solids);
  near(x1 - x0, 6000, 1e-3); near(y1 - y0, 4000, 1e-3);
  near(volume(round.solids) / volume(square.solids), surfaceArea({ ...round, corner: 1500 }) / 24, 5e-3);
});

test('an opening takes its area from every layer of a wall', () => {
  const f = get('nl-spouwmuur');
  const [whole, open] = [[], [{ at: 1000, sill: 800, width: 1200, height: 1000 }]].map((openings) => assemble(f, first(f).path, { length: 4000, width: 2600, openings }));
  near(volume(open.solids) / volume(whole.solids), 1 - 1.2 / 10.4, 0.02);
});

test('a wall on a curve keeps its height and both its ends on one line', () => {
  const f = get('nl-spouwmuur');
  const { solids } = assemble(f, first(f).path, { length: 4000, width: 2600, radius: 4000 });
  const [[x0, x1], , [z0, z1]] = box(solids);
  near(z1 - z0, 2600, 1e-3);
  assert.ok(x1 - x0 < 4100 && x1 - x0 > 3500, `${x1 - x0}`);
});

test('what a ceiling leaves out to show its frame is there when it is not laid open', () => {
  const f = systems.find((s) => openersOf(s).includes('o') && s.identity.id.includes('plafond'));
  const [shut, open] = [false, true].map((o) => volume(assemble(f, first(f).path, { length: 4800, width: 3600, open: o }).solids));
  assert.ok(open < shut, `${open} ${shut}`);
});

test('a section and the amounts of a system come from the same bodies', () => {
  const f = get('nl-kanaalplaatvloer');
  const made = assemble(f, first(f).path, { length: 5000, width: 3600 });
  for (const name of Object.keys(CUTS[made.lie])) assert.ok(cutThrough(made, name, 0.42).length, name);
  const rows = amounts(made.solids, library.materials);
  near(rows.reduce((sum, r) => sum + r.volume, 0), volume(made.solids), 1e-6);
  assert.ok(rows[0].mass > rows[0].volume * 2000);
});
