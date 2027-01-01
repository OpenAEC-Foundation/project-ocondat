// Pavements, kerbs, roads, walls of sheet piles, the added piles, objects on the site, and the codes of NLCS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { FAMILIES as INFRA } from '../import-infra.mjs';
import { FAMILIES as PILES } from '../import-piles.mjs';
import { FAMILIES as YARD } from '../import-yard.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { areaOf } from '../src/profiles.mjs';
import { LAYS, stonesOf } from '../src/paving.mjs';
import { drawingOf } from '../src/views.mjs';

const made = [...INFRA, ...PILES, ...YARD].map(documentOf);
const families = made.map(({ document }) => readFamily(JSON.parse(document)));
const family = (id) => families.find((f) => f.path.endsWith(`/${id}`));
const type = (f, id) => f.types.find((t) => t.id === id).path;
const near = (a, b, part, what) => assert.ok(Math.abs(a / b - 1) < part, `${what ?? ''} ${a} is not ${b}`);

test('the files are what the scripts make', () => {
  for (const { path, document } of made) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size can be made and drawn', () => {
  for (const f of families) for (const t of f.types) {
    const { solids, profiles } = resolve(f, t.path);
    for (const s of solids) assert.ok(volumeOf(meshOf(s, 1)) > 0, `${t.path} ${s.id}`);
    assert.ok(drawingOf(solids, profiles).length, t.path);
  }
});

test('the stones of every bond lie beside each other and fill the pavement', () => {
  const inside = (s, p) => s.every((a, i) => { const b = s[(i + 1) % s.length]; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-6; });
  for (const lay of LAYS) for (const unit of [[210, 105, 3], [210, 69, 3], [200, 48, 3]]) {
    const stones = stonesOf(lay, unit, 1500, 1200);
    for (let x = 7; x < 1500; x += 31) for (let y = 5; y < 1200; y += 29) assert.ok(stones.filter((s) => inside(s, [x, y])).length < 2, `${lay} at ${x}, ${y}`);
    near(stones.reduce((sum, s) => sum + areaOf([s.map(([a, b]) => [a, b, 0])]), 0), 1500 * 1200, 0.1, `${lay} ${unit}`);
  }
});

test('a pavement is as thick as its layers', () => {
  for (const f of families.filter((g) => g.path.includes('/verharding-'))) for (const t of f.types) {
    const { solids, values } = resolve(f, t.path);
    const zs = solids.flatMap((s) => meshOf(s, 1).points).map((p) => p[2]);
    near(zs.reduce((a, b) => Math.max(a, b)) - zs.reduce((a, b) => Math.min(a, b)), values.d, 1e-6, t.path);
  }
});

test('the piles of a wall weigh what the catalogue says, and the anchors pass between the channels', () => {
  const f = family('damwand-verankerd');
  const catalogue = readFamily(JSON.parse(readFileSync(new URL('../../../library/shared/profiles/damwand-az/family.ifcx', import.meta.url), 'utf8')));
  const { solids, values } = resolve(f, type(f, 'az-18-700'));
  const area = volumeOf(meshOf(solids.find((s) => s.id === 'plank-1'))) / values.L / values.b;
  near(area * 10, catalogue.types.find((t) => t.id === 'az-18-700').values.A, 0.01);
  for (const a of [0, 15, 30, 45]) { const v = resolve(f, type(f, 'az-18-700'), { a }).values; assert.ok(v.s >= v.da / Math.cos((a * Math.PI) / 180) + v.h * Math.tan((a * Math.PI) / 180) + 19); }
  assert.throws(() => resolve(f, type(f, 'az-18-700'), { zg: 300 }), /capping/);
});

test('an H pile has the area of the catalogue', () => {
  const f = family('stalen-h-paal');
  const { solids, values } = resolve(f, type(f, 'hp-305x110'));
  near(volumeOf(meshOf(solids.find((s) => s.id === 'paal'), 3)) / (values.L - values.hs), 14000, 0.005);
});

test('every code of NLCS that is used is on the list', () => {
  const list = JSON.parse(readFileSync(new URL('../../../library/shared/codes/nlcs.ifcx', import.meta.url), 'utf8')).data[0].attributes['openaec::library::codelist'];
  const known = new Set(list.codes.map((c) => c.code));
  const used = families.flatMap((f) => [f, ...f.types]).flatMap((x) => x.classification).filter((c) => c.system === list.system);
  assert.ok(used.length > 100);
  for (const { code } of used) assert.ok(known.has(code), code);
  // Every pavement and kerb has a code, by itself or per size.
  for (const f of families.filter((g) => g.path.includes('/verharding/'))) for (const t of f.types) assert.ok([...f.classification, ...t.classification].some((c) => c.system === list.system), t.path);
});
