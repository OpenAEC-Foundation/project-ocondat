// Parts from the catalogues of makers and floors in older buildings: closed bodies with the sizes of their source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES } from '../import-maker-parts.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { copingOutline } from '../src/sills.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const made = FAMILIES.map(documentOf);
const families = made.map(({ document }) => readFamily(JSON.parse(document)));
const family = (id) => families.find((f) => f.path.endsWith(`/${id}`));
const points = (solids, k) => solids.flatMap((s) => meshOf(s, 1).points.map((p) => p[k]));
const span = (solids, k) => { const v = points(solids, k); return v.reduce((a, b) => Math.max(a, b)) - v.reduce((a, b) => Math.min(a, b)); };
const near = (a, b, off, what) => assert.ok(Math.abs(a - b) <= off, `${what}: ${a} is not ${b}`);

test('the files are what the script makes', () => {
  for (const { path, document } of made) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size makes closed bodies, also with everything shown', () => {
  for (const f of families) for (const t of f.types) for (const over of [{}, Object.fromEntries(f.parameters.filter((p) => p.kind === 'boolean').map((p) => [p.name, true]))]) for (const s of resolve(f, t.path, over).solids) assert.ok(volumeOf(meshOf(s, 1)) > 0, `${t.path} ${s.id}`);
});

test('a section for a sheet pile wall weighs what its area says', () => {
  for (const id of ['damwand-hoekprofiel', 'damwand-as500', 'damwand-hz', 'damwand-hz-slot']) for (const t of family(id).types) {
    const { solids, values } = resolve(family(id), t.path);
    near(volumeOf(meshOf(solids[0])) / values.L / 100 / values.A, 1, 0.01, t.path);
  }
});

test('an HP pile weighs what its name says', () => {
  for (const [name, h, b, tw, tf, A] of read('../sources/arcelormittal/hp-piles.json').piles) {
    near(A * 0.785, Number(name.split(' x ')[1]), 1, name);
    assert.ok(2 * b * tf + (h - 2 * tf) * tw < A * 100, `${name} has no room for a fillet`);
  }
});

test('a Deltabeam has the widths and the height of the table, and its web meets the top plate', () => {
  for (const id of ['deltabeam', 'deltabeam-rand']) for (const t of family(id).types) {
    const { solids, values: v } = resolve(family(id), t.path);
    const part = (name) => solids.filter((s) => s.id.startsWith(name));
    near(span(part('onderplaat'), 1), v.bo, 0.01, `${t.path} bottom`);
    near(span(part('bovenplaat'), 1), v.b2, 0.01, `${t.path} top`);
    near(points(solids, 2).reduce((a, b) => Math.max(a, b)), v.h, 2, `${t.path} height`);
    // The leaning web ends beside the top plate, not through it or far from it.
    const web = part(id === 'deltabeam' ? 'lijf-1' : 'lijf-vloer').flatMap((s) => meshOf(s, 1).points).filter((p) => p[2] > v.h - 3).map((p) => Math.abs(p[1]));
    const edge = id === 'deltabeam' ? v.b2 / 2 : v.bo - v.b1 - 20 - v.b2;
    near(web.reduce((a, b) => a + b) / web.length, edge + (id === 'deltabeam' ? 3 : -3), 4, `${t.path} web`);
  }
});

test('a coping is as wide as the wall with its margin, and lies above the wall', () => {
  const { types, ...shared } = read('../sources/roval/sills.json').copings;
  for (const [model, form] of Object.entries(types)) for (const bm of [100, 200, 400]) {
    const outline = copingOutline({ ...shared, ...form, bm });
    // The half-round edge is widest below the top of the wall.
    const top = outline.filter((p) => form.round || p[1] > 0).map((p) => p[0]);
    near(Math.max(...top) - Math.min(...top), bm + form.extra, form.lean ? 6 : 0.1, `type ${model}, wall ${bm}`);
    assert.ok(outline.filter(([y]) => Math.abs(y) < bm / 2).every(([, z]) => z > 0), `type ${model} runs into the wall`);
  }
});
