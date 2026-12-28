// What moves in a component must really move as its joints say, as stiff bodies.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { rangeOf, readFamily, resolve } from '../src/engine.mjs';
import { meshOf, placed } from '../src/geometry.mjs';
import { bodiesOf, bodyMesh, bodyNodes, handlesOf, jointsOf, motionOf, motionProblems, movesAsSaid, placeIn, positionsOf } from '../src/motion.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'library', 'nl');
// Only the text is searched first: reading thousands of components takes far longer.
const moving = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !['details', 'detailonderdelen', 'materials', 'bestek', 'producten', 'uitvoering'].includes(d.name))
  .flatMap((d) => readdirSync(join(root, d.name)).map((id) => join(root, d.name, id, 'family.ifcx')))
  .flatMap((file) => { let text; try { text = readFileSync(file, 'utf8'); } catch { return []; } return text.includes('"openaec::library::motion"') ? [readFamily(JSON.parse(text))] : []; });
const byId = (id) => moving.find((f) => f.identity.id === `nl-${id}`);

const held = new Map();
const holds = (family, path, values) => {
  const key = `${path} ${JSON.stringify(values)}`;
  if (!held.has(key)) held.set(key, new Set(bodiesOf(resolve(family, path, values).solids).bodies.map((b) => b.id)));
  return held.get(key);
};

test('the cranes move', () => {
  for (const id of ['telescoopkraan-100t', 'vouwkraan-44m', 'snelopbouwkraan-55m', 'torenkraan-62m']) assert.ok(handlesOf(byId(id)).length >= 3, id);
});

test('every joint moves its body as it says', () => {
  for (const family of moving) {
    assert.deepEqual(motionProblems(family), [], family.identity.id);
    const made = new Map();
    for (const joint of family.motion.joints.filter((j) => j.pose)) {
      // A body can belong to some of the types only, such as the third and fourth leaf of a lift door, or
      // to one side of a choice, such as doors that open outwards.
      const flags = family.parameters.filter((p) => p.kind === 'boolean' && p.role === 'instance');
      const ways = [{}, ...flags.flatMap((p) => [{ [p.name]: true }, { [p.name]: false }])].filter((way) => !joint.needs || way[joint.needs]);
      const at = ways.flatMap((values) => family.types.map(({ path }) => ({ values, path })));
      const { values, path } = at.find((one) => holds(family, one.path, one.values).has(joint.pose)) ?? { values: ways[0], path: family.types[0].path };
      // Joints that move together share the same positions.
      const key = `${path} ${joint.parameter} ${JSON.stringify(values)}`;
      if (!made.has(key)) made.set(key, positionsOf(family, path, joint.parameter, values, 2));
      assert.equal(movesAsSaid(family, path, joint, values, 2, made.get(key)), null, `${family.identity.id}, ${joint.id}`);
    }
  }
});

test('bodies with their places make the same model', () => {
  const family = byId('telescoopkraan-100t');
  const { solids } = resolve(family, family.types[0].path, { s: 35, w: 48, lg: 30000, kc: 12 });
  const { bodies, parts } = bodiesOf(solids);
  for (const part of parts) {
    const whole = meshOf(part.solid).points;
    const place = placeIn(bodies, part.body);
    bodyMesh(part).points.forEach((p, i) => placed(place, p).forEach((v, k) => assert.ok(Math.abs(v - whole[i][k]) < 1e-3, part.solid.id)));
  }
});

test('joints have limits, and a trolley stops at the end of a short jib', () => {
  const crane = byId('telescoopkraan-100t');
  const joints = jointsOf(crane, crane.types[0].path, { s: 20 });
  assert.ok(joints.length > 10);
  for (const j of joints) assert.ok(j.lower < j.upper && j.position >= j.lower - 1e-6 && j.position <= j.upper + 1e-6, j.id);
  const tower = byId('torenkraan-62m');
  const { values } = resolve(tower, tower.types[0].path);
  const [, far] = rangeOf(tower, tower.types[0].path, values, 'R');
  assert.ok(Math.abs(far - values.lg) < 30, `${far} for a jib of ${values.lg}`);
});

test('the tree of nodes that leaves the library is the same model, and its joints point at bodies', () => {
  const family = byId('telescoopkraan-100t');
  const path = family.types[0].path;
  const set = { s: -40, w: 55, lg: 25000 };
  const { solids } = resolve(family, path, set);
  const { nodes, children } = bodyNodes('/crane', solids, motionOf(family, path, set), (solid) => ({ id: solid.id }));
  const byPath = new Map([...nodes, { path: '/crane', children }].map((n) => [n.path, n]));
  assert.equal(byPath.size, nodes.length + 1, 'every path is there once');
  assert.ok(nodes.every((n) => !n.inherits), 'a shape that is used again is a child of each place');
  // A viewer multiplies a row of four with the matrix of the node, then with that of the node above it.
  const times = ([x, y, z], m) => [0, 1, 2].map((k) => x * m[0][k] + y * m[1][k] + z * m[2][k] + m[3][k]);
  const found = new Map();
  const walk = (node, above) => {
    const matrices = [node.attributes?.['usd::xformop']?.transform, ...above].filter(Boolean);
    const from = node;
    const mesh = from.attributes?.['usd::usdgeom::mesh'];
    if (mesh) found.set(from.attributes.id, [...(found.get(from.attributes.id) ?? []), ...mesh.points.map((p) => matrices.reduce(times, p))]);
    for (const child of Object.values(node.children ?? {})) walk(byPath.get(child), matrices);
  };
  walk(byPath.get('/crane'), []);
  const box = (points) => [0, 1, 2].flatMap((k) => { let [a, b] = [Infinity, -Infinity]; for (const p of points) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return [a, b]; });
  for (const solid of solids) {
    const [own, made] = [box(meshOf(solid).points).map((v) => v / 1000), box(found.get(solid.id))];
    own.forEach((v, i) => assert.ok(Math.abs(v - made[i]) < 1e-5, `${solid.id}: ${own} is not ${made}`));
  }
  const joints = nodes.flatMap((n) => n.attributes['openaec::library::joint'] ?? []);
  assert.equal(joints.length, family.motion.joints.length);
  for (const j of joints) {
    assert.ok(byPath.has(j.body0) && byPath.has(j.body1), j.id);
    // The body stands where its joint says, along the axis of a slide.
    const [, , , at] = byPath.get(j.body1).attributes['usd::xformop']?.transform ?? [0, 0, 0, [0, 0, 0]];
    const along = j.type === 'PhysicsPrismaticJoint' ? { X: 0, Y: 1, Z: 2 }[j.axis] : -1;
    j.localPos0.forEach((v, k) => assert.ok(Math.abs(v + (k === along ? j.position : 0) - at[k]) < 1e-5, `${j.id} ${k}`));
  }
  for (const n of nodes) if (n.attributes['openaec::library::link']) assert.ok(n.attributes['openaec::library::link'].parts.length, n.path);
});
