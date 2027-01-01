// The outer tiles of a tiled roof are verge tiles: closed up to their side, and nothing sticks out beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const roof = (id) => readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/systemen/${id}/family.ifcx`, import.meta.url), 'utf8')));
const across = (solids) => { const ys = solids.flatMap((s) => meshOf(s, 1).points.map((p) => p[1])); return [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))]; };

for (const id of ['betondakpannen', 'dakpannen']) {
  const family = roof(id);
  for (const slopes of [1, 2]) test(`${id}, ${slopes} ${slopes === 1 ? 'slope' : 'slopes'}: the verge tiles close the roof at both sides`, () => {
    for (const type of family.types) {
      const { solids } = resolve(family, type.path, { rijen: 3, kolommen: 4, vlakken: slopes });
      for (const side of slopes === 2 ? ['voor', 'achter'] : ['voor']) for (const row of [1, 2, 3]) {
        const tiles = solids.filter((s) => s.id.startsWith(`pan-${side}-${row}-`));
        const edges = ['links', 'rechts'].map((word) => solids.filter((s) => s.id === `gevelpan-${side}-${word}-${row}`));
        assert.deepEqual(edges.map((e) => e.length), [1, 1], `${type.id}: one side left and one right`);
        const [field, [a, b]] = [across(tiles), edges.map(across).sort((p, q) => p[0] - q[0])];
        // The tile runs on to the side, without a gap and without passing it.
        assert.ok(field[0] <= a[1] + 0.5 && field[0] >= a[0] - 0.5, `${type.id} ${side} ${row}: ${field[0]} beside ${a}`);
        assert.ok(field[1] >= b[0] - 0.5 && field[1] <= b[1] + 0.5, `${type.id} ${side} ${row}: ${field[1]} beside ${b}`);
        for (const s of [...tiles, ...edges.flat()]) assert.ok(volumeOf(meshOf(s, 1)) > 0, `${type.id} ${s.id}`);
      }
      const all = across(solids.filter((s) => s.id.startsWith('gevelpan-')));
      const wood = across(solids.filter((s) => /^(panlat|tengel|ruiter)/.test(s.id)));
      assert.ok(wood[0] > all[0] && wood[1] < all[1], `${type.id}: the battens stay behind the verge tiles`);
    }
  });
}

test('below the ridge no slit is left between the tiles of the upper row', () => {
  for (const id of ['betondakpannen', 'dakpannen']) {
    const family = roof(id);
    for (const type of family.types) {
      const { solids } = resolve(family, type.path, { rijen: 3, kolommen: 4, vlakken: 1 });
      for (const cover of solids.filter((s) => /^pan-voor-3-\d+-wel$/.test(s.id))) {
        const body = solids.find((s) => s.id === cover.id.replace('-wel', ''));
        assert.ok(cover.length >= body.length - 0.5, `${type.id} ${cover.id}: ${cover.length} of ${body.length}`);
      }
    }
  }
});
