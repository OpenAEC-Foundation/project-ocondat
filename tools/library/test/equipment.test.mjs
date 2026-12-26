// Climate, water, fire and electrical equipment, and furniture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { writes } from '../src/replaced.mjs';
import { EQUIPMENT, build } from '../import-equipment.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const made = new Map(build().map(({ path, document }) => [path.split('/').at(-1), { path, document, family: readFamily(JSON.parse(document)) }]));
const solidsOf = (id, type, values) => { const { family } = made.get(id); return resolve(family, `${family.path}/types/${type}`, values).solids; };
const extent = (solids, i) => { const all = solids.flatMap((s) => meshOf(s).points.map((p) => p[i])); return [Math.min(...all), Math.max(...all)]; };
const reach = (solids, i, low, high, slack = 0.5) => { const [a, b] = extent(solids, i); assert.ok(Math.abs(a - low) <= slack && Math.abs(b - high) <= slack, `${a}..${b} is not ${low}..${high}`); };

test('the files are what the script makes', () => {
  for (const { path, document } of made.values()) if (writes(path.split('/').at(-1))) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size has closed shapes that face outwards, and a preview', () => {
  for (const [id, { family }] of made) {
    assert.ok(family.types.some((t) => t.id === family.identity.preview), id);
    for (const type of family.types) {
      for (const solid of resolve(family, type.path).solids) {
        const { points, faces } = meshOf(solid);
        const edges = new Map();
        const key = (i) => points[i].map((v) => Math.round(v * 1e4)).join();
        const add = (name, n) => edges.set(name, (edges.get(name) ?? 0) + n);
        for (const t of faces) t.forEach((a, k) => { const [p, q] = [key(a), key(t[(k + 1) % 3])]; if (p !== q) { add(`${p}>${q}`, 1); add(`${q}>${p}`, -1); } });
        assert.ok([...edges.values()].every((n) => n === 0), `${id} ${type.id} ${solid.id} is open`);
        assert.ok(volumeOf({ points, faces }) > 0, `${id} ${type.id} ${solid.id}`);
      }
    }
  }
});

test('every colour belongs to a part that exists', () => {
  for (const thing of EQUIPMENT) {
    const ids = new Set(solidsOf(thing.id, thing.types[0].id).flatMap((s) => [s.id, s.id.replace(/-\d+$/, '')]));
    for (const part of Object.keys(thing.colours ?? {})) assert.ok(ids.has(part), `${thing.id} ${part}`);
  }
});

test('a thing is as wide, deep and high as its size says', () => {
  for (const [id, type, b, l, h] of [['europallet', '1200x800x144', 1200, 800, 144], ['bureau', '1600x800x750', 1600, 800, 752], ['legkast', '1200x600x1800', 1200, 600, 1800], ['bijzettafel', '420x420x410', 420, 420, 410], ['tv-meubel', '1500x400x530', 1500, 428, 530], ['keukenonderkast', '600x600x870', 600, 602, 870], ['vaatwasser', '598x570x870', 598, 584, 870], ['legkast-dicht', '1200x600x1800', 1200, 621, 1800]]) {
    const solids = solidsOf(id, type);
    reach(solids, 0, -b / 2, b / 2);
    const [y0, y1] = extent(solids, 1);
    assert.ok(Math.abs(y1 - y0 - l) < 25, `${id} ${y0}..${y1}`);
    reach(solids, 2, 0, h, 2.5);
  }
});

test('wall equipment stays in front of the wall and hangs at its height', () => {
  for (const [id, type, z] of [['handbrandmelder', '98x98x48', 1400], ['thermostaat', '104x104x26', 1450], ['televisie', '55', 1000], ['brandmeldcentrale', '450x500x150', 1200]]) {
    const solids = solidsOf(id, type);
    assert.ok(extent(solids, 1)[1] < 1e-6, id);
    assert.ok(Math.abs(extent(solids, 2)[0] - z) < 1, id);
    assert.ok(Math.abs(extent(solidsOf(id, type, { zo: z + 100 }), 2)[0] - z - 100) < 1, id);
  }
});

test('a pallet has eleven boards and nine blocks', () => {
  const ids = solidsOf('europallet', '1200x800x144').map((s) => s.id);
  assert.equal(ids.filter((i) => i.startsWith('klos-')).length, 9);
  assert.equal(ids.filter((i) => i.includes('plank-')).length, 11);
});
