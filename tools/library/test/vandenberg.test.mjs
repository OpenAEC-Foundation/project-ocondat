// The basements of Van den Berg: the list is whole and agrees with the shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { BASEMENTS, build } from '../import-vandenberg.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { EN } from '../site/en.js';

const made = build().map(({ path, document }) => ({ path, document, family: readFamily(JSON.parse(document)) }));

test('all 556 sizes are there, and the files are what the script makes', () => {
  assert.deepEqual(made.map((m) => m.family.types.length), [142, 142, 136, 136]);
  for (const { path, document } of made) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('mass and volume inside of the list follow from the sizes', () => {
  for (const { family } of made) {
    for (const type of family.types) {
      const { solids, values: v } = resolve(family, type.path);
      const concrete = solids.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0) / 1e9;
      assert.ok(v.m / concrete > 2500 && v.m / concrete < 2650, `${type.id}: ${v.m / concrete} kg/m3`);
      const inside = ((v.l - 2 * v.tw) * (v.b - 2 * v.tw) * (v.h - v.tv - (v.td ?? 0))) / 1e9;
      assert.ok(Math.abs(inside / v.V - 1) < 0.005, `${type.id}: ${inside} m3`);
    }
  }
});

test('the notes and sources are there in English too', () => {
  for (const f of BASEMENTS) for (const text of [...f.note.split(/(?<=\.) /), ...f.sources.map((s) => s.use)]) assert.ok(text in EN, text);
});
