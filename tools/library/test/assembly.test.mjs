// The systems that fill a wall, a floor, a ceiling or a roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { CUTS, amounts, assemble, cutThrough, openersOf, ruleOf } from '../src/assembly.mjs';
import { volumeOf } from '../src/geometry.mjs';

const library = loadLibrary();
const systems = library.families.map((f) => f.family).filter((f) => ruleOf(f.identity.id));
const get = (id) => systems.find((f) => f.identity.id === id);
const first = (f) => f.types.find((t) => t.id === f.identity.preview) ?? f.types[0];
const box = (solids) => [0, 1, 2].map((k) => { let [low, high] = [Infinity, -Infinity]; for (const s of solids) for (const p of s.points) { low = Math.min(low, p[k]); high = Math.max(high, p[k]); } return [low, high]; });
const volume = (solids) => solids.reduce((sum, s) => sum + volumeOf(s), 0) / 1e9;
const near = (a, b, part, text) => assert.ok(Math.abs(a / b - 1) < part, `${text ?? ''} ${a} is not ${b}`);

const L = [[0, 0], [3000, 0], [3000, 1200], [1800, 1200], [1800, 2000], [0, 2000]];
test('every system fills a surface with closed bodies, also with a shape of its own and openings over its edge', () => {
  assert.ok(systems.length >= 89);
  for (const f of systems) for (const more of [{ length: 2600, width: 2000 }, { contour: L, openings: [{ at: 600, sill: 500, width: 700, height: 800 }, { at: 2700, sill: 300, width: 600, round: true }] }]) {
    const { solids } = assemble(f, first(f).path, more);
    assert.ok(solids.length, f.identity.id);
    // The volume of a closed body does not depend on where it lies.
    for (const s of solids) near(1e6 + volumeOf({ ...s, points: s.points.map(([x, y, z]) => [x + 5e4, y - 4e4, z + 3e4]) }), 1e6 + volumeOf(s), 2e-3, `${f.identity.id} ${s.id}`);
  }
});

test('a shape of its own and round openings take off what lies outside them', () => {
  const f = get('nl-massieve-plaatvloer');
  const whole = assemble(f, first(f).path, { length: 3000, width: 2000 });
  const made = assemble(f, first(f).path, { contour: L, openings: [{ at: 300, sill: 300, width: 600, round: true }, { at: 2900, sill: 200, width: 400, height: 400 }] });
  near(made.area, 6 - 0.96 - Math.PI * 0.09 - 0.04, 1e-6);
  near(volume(made.solids) / volume(whole.solids), made.area / 6, 5e-3);
  assert.deepEqual([made.length, made.width], [3000, 2000]);
});

test('a roof of tiles lies with its eaves in front, and an opening goes through the slope in front', () => {
  const f = get('nl-dakpannen');
  const [whole, open] = [[], [{ at: 1000, sill: 600, width: 800, height: 900 }]].map((openings) => assemble(f, first(f).path, { length: 4000, width: 3000, openings }));
  const [[x0, x1]] = box(whole.solids);
  assert.ok(x1 - x0 > 3800 && x1 - x0 < 4500, `${x1 - x0}`);
  const less = 1 - volume(open.solids) / volume(whole.solids);
  assert.ok(less > 0.01 && less < 0.06, `${less}`);
});

const adviceOf = (id, openings, more = {}) => { const f = get(id); return assemble(f, (f.types.find((t) => t.id === more.type) ?? first(f)).path, { length: 7200, width: 4800, ...more.size, openings }); };
test('a hollow-core floor gets hangers where the factory cannot make the opening', () => {
  const small = adviceOf('nl-vbi-kanaalplaatvloer', [{ at: 3000, sill: 1200, width: 300, height: 200 }]);
  assert.equal(small.advice[0].level, 'ok');
  const wide = adviceOf('nl-vbi-kanaalplaatvloer', [{ at: 3000, sill: 1200, width: 2000, height: 1200 }]);
  assert.deepEqual([wide.advice[0].parts[0].component, wide.advice[0].parts[0].count, wide.advice[0].parts[0].size], ['nl-raveelijzer', 2, '1200 mm']);
  assert.ok(wide.solids.some((s) => s.added));
  const end = adviceOf('nl-vbi-kanaalplaatvloer', [{ at: -100, sill: 1200, width: 1100, height: 1200 }]);
  assert.equal(end.advice[0].parts[0].count, 1);
  assert.equal(adviceOf('nl-vbi-kanaalplaatvloer', [{ at: 2000, sill: 0, width: 1500, height: 4800 }]).advice[0].level, 'ask');
});

test('joists get trimmers, a timber frame studs and a lintel, and masonry a lintel above 800 mm', () => {
  const names = (made) => made.advice.flatMap((a) => a.parts).map((p) => p.name);
  assert.ok(names(adviceOf('nl-houten-balklaag', [{ at: 2000, sill: 1000, width: 2000, height: 900 }])).includes('Raveelbalk'));
  assert.deepEqual(names(adviceOf('nl-hsb-buitenwand', [{ at: 2000, sill: 900, width: 1500, height: 1200 }], { size: { width: 2700 } })), ['Stijl', 'Latei', 'Regel']);
  const wall = (width) => adviceOf('nl-spouwmuur', [{ at: 2000, sill: 900, width, height: 1000 }], { size: { width: 2700 } });
  assert.deepEqual(names(wall(800)), []);
  assert.ok(names(wall(810)).includes('Stalen latei'));
});

test('an opening beside the surface is named and changes nothing', () => {
  const made = adviceOf('nl-kanaalplaatvloer', [{ at: 9000, sill: 0, width: 500, height: 500 }]);
  near(volume(made.solids), volume(adviceOf('nl-kanaalplaatvloer', []).solids), 1e-9);
  assert.match(made.advice[0].text.join(' '), /buiten het vlak/);
});

test('a floor has the size that is asked for, and rounded corners take off what lies outside them', () => {
  const f = get('nl-massieve-plaatvloer') ?? get('nl-breedplaatvloer');
  const [square, round] = [0, 1500].map((corner) => assemble(f, first(f).path, { length: 6000, width: 4000, corner }));
  const [[x0, x1], [y0, y1]] = box(square.solids);
  near(x1 - x0, 6000, 1e-3); near(y1 - y0, 4000, 1e-3);
  near(volume(round.solids) / volume(square.solids), round.area / square.area, 5e-3);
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
