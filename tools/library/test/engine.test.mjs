import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf, flatten, lineworkOf } from '../src/geometry.mjs';

const json = (path) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url)));
const hea = readFamily(json('library/shared/profiles/hea/family.ifcx'));
const frame = readFamily(json('library/nl/31-kozijnen/vast-kozijn/family.ifcx'));
const hea200 = `${hea.path}/types/hea-200`;
const twoBays = `${frame.path}/types/1800x1500-2`;

const near = (actual, expected, tolerance) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected} ± ${tolerance}`);
};
const assertClosed = ({ faces }) => {
  const edges = new Set(faces.flatMap(([a, b, c]) => [`${a}-${b}`, `${b}-${c}`, `${c}-${a}`]));
  assert.equal(edges.size, faces.length * 3, 'an edge is used twice in the same direction');
  for (const edge of edges) assert.ok(edges.has(edge.split('-').reverse().join('-')), `open edge ${edge}`);
};

test('HEA 200 has the known area and mass', () => {
  const { values } = resolve(hea, hea200);
  near(values.area, 5383.1, 0.1);
  near(values.massPerMetre, 42.26, 0.01);
});

test('HEA rows equal the existing steel table', () => {
  const table = Object.assign({}, ...json('steelprofile.json'));
  assert.equal(hea.types.length, 24);
  for (const { name, values } of hea.types) {
    const row = table[name.replace(' ', '')][0].shape_coords;
    assert.deepEqual(['h', 'b', 'tw', 'tf', 'r'].map((k) => values[k]), row, name);
  }
});

test('every type gives closed solids with the right volume', () => {
  for (const family of [hea, frame]) {
    for (const type of family.types) {
      const { solids, values } = resolve(family, type.path);
      assert.ok(solids.length > 0);
      for (const solid of solids) {
        const mesh = meshOf(solid);
        assertClosed(mesh);
        const volume = volumeOf(mesh);
        if (solid.kind === 'box') near(volume, (solid.x1 - solid.x0) * (solid.y1 - solid.y0) * (solid.z1 - solid.z0), 1e-3);
        else near(volume / (values.area * values.length), 1, 0.005);
      }
    }
  }
});

test('fillets stay inside the outline', () => {
  const [solid] = resolve(hea, hea200).solids;
  assert.equal(solid.outline.filter((p) => p[2]).length, 4);
  for (const [x, y] of flatten(solid.outline)) assert.ok(Math.abs(x) <= 100 && Math.abs(y) <= 95);
});

test('panes follow the width and the number of bays', () => {
  near(resolve(frame, twoBays).values.paneWidth, 799.5, 1e-9);
  const wide = resolve(frame, twoBays, { width: 2400 });
  near(wide.values.paneWidth, 1099.5, 1e-9);
  const panes = wide.solids.filter((s) => s.material === 'glass');
  assert.equal(panes.length, 2);
  near(panes[0].x1 - panes[0].x0, 1099.5, 1e-9);
  const three = resolve(frame, twoBays, { columns: 3 });
  assert.equal(three.solids.filter((s) => s.id.startsWith('mullions')).length, 2);
});

test('the transom only exists when it is switched on', () => {
  const ids = (values) => resolve(frame, twoBays, values).solids.map((s) => s.id);
  assert.ok(!ids({}).includes('transom'));
  assert.ok(ids({ hasTransom: true }).includes('transom'));
  assert.equal(ids({ hasTransom: true }).filter((id) => id.startsWith('topPanes')).length, 2);
});

test('parts of the frame do not overlap', () => {
  for (const type of frame.types) {
    const { solids } = resolve(frame, type.path);
    solids.forEach((a, i) => solids.slice(i + 1).forEach((b) => {
      const apart = ['x', 'y', 'z'].some((k) => Math.min(a[`${k}1`], b[`${k}1`]) - Math.max(a[`${k}0`], b[`${k}0`]) <= 1e-6);
      assert.ok(apart, `${type.name}: ${a.id} and ${b.id}`);
    }));
  }
});

test('the glass area in the values equals the glass in the model', () => {
  for (const type of frame.types) {
    const { solids, values } = resolve(frame, type.path);
    const area = solids.filter((s) => s.material === 'glass').reduce((sum, s) => sum + (s.x1 - s.x0) * (s.z1 - s.z0), 0);
    near(values.glassArea, area / 1e6, 1e-9);
  }
});

test('the member length equals the timber in the model', () => {
  for (const type of frame.types) {
    const { solids, values } = resolve(frame, type.path);
    const timber = solids.filter((s) => s.material === 'timber').reduce((sum, s) => sum + volumeOf(meshOf(s)), 0);
    near(values.memberLength, timber / (values.member * values.depth) / 1000, 1e-9);
  }
});

test('too narrow for the bays is an error that names the parameter', () => {
  assert.throws(() => resolve(frame, twoBays, { width: 600, columns: 4 }), (e) => e.parameter === 'paneWidth');
  assert.throws(() => resolve(frame, twoBays, { columns: 1.5 }), /whole number/);
  assert.throws(() => resolve(frame, twoBays, { width: Number.NaN }), /must be a number/);
});

test('computed or unknown parameters cannot be set', () => {
  assert.throws(() => resolve(hea, hea200, { area: 1 }), /follows from a formula/);
  assert.throws(() => resolve(hea, hea200, { colour: 1 }), /Unknown parameter/);
  assert.throws(() => resolve(hea, hea200, { h: 200 }), /fixed by the type/);
});

test('a circle of formulas names the cycle', () => {
  const broken = structuredClone(hea);
  broken.formulas.find((f) => f.parameter === 'area').expression = 'massPerMetre';
  assert.throws(() => resolve(broken, hea200), /area → massPerMetre → area/);
});

test('unknown constraints and nodes are errors', () => {
  const constraint = structuredClone(frame);
  constraint.constraints[0].kind = 'tangent';
  assert.throws(() => resolve(constraint, twoBays), /unknown kind/);
  const node = structuredClone(frame);
  node.graph.nodes[0].type = 'script@1';
  assert.throws(() => resolve(node, twoBays), /unknown type/);
});

test('2D shows section, front view and glass', () => {
  const layers = new Set(lineworkOf(resolve(frame, twoBays).solids).map((l) => l.layer));
  assert.deepEqual([...layers].sort(), ['elevation', 'glass', 'section']);
  assert.equal(lineworkOf(resolve(hea, hea200).solids).length, 1);
});

test('every HEA parameter has a symbol', () => {
  const symbols = Object.fromEntries(hea.parameters.map((p) => [p.name, p.symbol]));
  assert.deepEqual(symbols, { h: 'h', b: 'b', tw: 't_w', tf: 't_f', r: 'r', length: 'L', density: 'ρ', area: 'A', massPerMetre: 'G', mass: 'm' });
});

test('HEA types keep the other names from the steel table', () => {
  const type = hea.types.find((t) => t.id === 'hea-200');
  assert.deepEqual(type.aliases, ['HEA200', 'HE200A', 'HEA 200']);
  for (const t of hea.types) assert.equal(new Set(t.aliases.map((a) => a.toLowerCase())).size, t.aliases.length, t.id);
});
