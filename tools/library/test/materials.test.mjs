import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACTS, MATERIALS, RENDERS } from '../import-finishes.mjs';
import { gltf, lookOf, mapNames, materialX } from '../src/material-files.mjs';
import { TEXTURES, bake, ball } from '../src/texture.mjs';
import { crc32, zip } from '../src/zip.mjs';

/** The largest step in colour between neighbours, inside a texture and across its edges. */
function steps({ width, height, colour }) {
  const step = (a, b) => Math.abs(colour[a] - colour[b]) + Math.abs(colour[a + 1] - colour[b + 1]) + Math.abs(colour[a + 2] - colour[b + 2]);
  const at = (x, y) => 4 * (y * width + x); let [inside, n, edge, m] = [0, 0, 0, 0];
  for (let y = 0; y < height; y += 1) { edge += step(at(width - 1, y), at(0, y)); m += 1; for (let x = 1; x < width; x += 1) { inside += step(at(x - 1, y), at(x, y)); n += 1; } }
  let [insideDown, k, edgeDown, l] = [0, 0, 0, 0];
  for (let x = 0; x < width; x += 1) { edgeDown += step(at(x, height - 1), at(x, 0)); l += 1; for (let y = 1; y < height; y += 1) { insideDown += step(at(x, y - 1), at(x, y)); k += 1; } }
  return { across: [edge / m, inside / n], down: [edgeDown / l, insideDown / k] };
}

test('every texture repeats without a seam', () => {
  // Smooth ones only: with joints or grains every pixel differs from the next, also inside.
  const smooth = { trowelled: {}, concrete: {}, marble: {}, layered: {}, weathered: {}, marbled: {}, water: {}, tread: {}, ribbed: {}, brushed: {} };
  for (const [texture, more] of Object.entries(smooth)) {
    const { across, down } = steps(bake({ texture, colour: [0.6, 0.45, 0.3], roughness: 0.5, ...more }, 256));
    assert.ok(across[0] <= 2.5 * across[1] + 3, `${texture}: ${across}`); assert.ok(down[0] <= 2.5 * down[1] + 3, `${texture}: ${down}`);
  }
});

test('elements repeat a whole number of times', () => {
  for (const [w, l, joint, bond] of [[50, 210, 12, 'half'], [150, 150, 3, 'stack'], [40, 490, 12, 'wild'], [100, 200, 4, 'herringbone'], [66, 200, 4, 'herringbone'], [90, 540, 0, 'herringbone']]) {
    const { size, at } = TEXTURES.masonry({ colour: [0.5, 0.5, 0.5], roughness: 0.8, w, l, joint, bond, variation: 0.4, face: 0 });
    for (let k = 0; k < 60; k += 1) {
      const [x, y] = [((k * 37.7) % size[0]), ((k * 91.3) % size[1])]; const here = at(x, y, x / size[0], y / size[1]);
      const next = at(x + size[0], y, x / size[0], y / size[1]); const up = at(x, y + size[1], x / size[0], y / size[1]);
      assert.deepEqual(next.colour.map((c) => c.toFixed(6)), here.colour.map((c) => c.toFixed(6)), `${bond} ${w}x${l} across`); assert.deepEqual(up.colour.map((c) => c.toFixed(6)), here.colour.map((c) => c.toFixed(6)), `${bond} ${w}x${l} up`);
    }
  }
});

test('the maps are whole and the normal of a flat face points out', () => {
  const m = bake({ texture: 'plain', colour: [1, 0, 0.5], roughness: 0.4, relief: 0 }, 64);
  assert.equal(m.colour.length, 4 * m.width * m.height); assert.deepEqual([...m.normal.slice(0, 4)], [128, 128, 255, 255]);
  assert.throws(() => bake({ texture: 'nothing', colour: [0, 0, 0] }, 8), /Unknown texture/);
  const picture = ball({ texture: 'plain', colour: [0.5, 0.5, 0.5], roughness: 0.5 }, 40); assert.equal(picture[3], 0); assert.equal(picture[4 * (20 * 40 + 20) + 3], 255);
});

test('every material has a look and every look draws', () => {
  const known = new Set(MATERIALS.map((m) => m.id)); const ids = RENDERS.map((r) => r.id); assert.equal(new Set(ids).size, ids.length);
  for (const { id, material, look } of RENDERS) { assert.ok(known.has(material), id); const m = bake(look, 24); assert.ok(m.size.every((s) => s > 0) && m.colour.some((v) => v > 0), id); }
  for (const m of MATERIALS) if (!/^(lucht|onbekend)|verborgen/.test(m.id)) assert.ok(RENDERS.some((r) => r.standard && r.material === m.id), m.id);
  assert.ok(FACTS.every((f) => known.has(f.id)));
});

test('the files name each other and hold the look', () => {
  const look = lookOf({ texture: 'plain', colour: [0.2, 0.4, 0.6], roughness: 0.1, metallic: 0, opacity: 0.3, settings: '{"relief":0}' }); assert.equal(look.relief, 0);
  const names = mapNames('glas-blauw'); const x = materialX('glas-blauw', 'glas <blauw>', look, [200, 200], 1);
  for (const name of [names.colour, names.normal, names.roughness]) assert.ok(x.includes(name)); assert.ok(x.includes('glas &lt;blauw&gt;') && x.includes('name="transmission" type="float" value="0.7"'));
  const g = JSON.parse(gltf('glas-blauw', 'glas', look, [200, 400])); assert.deepEqual(g.images.map((i) => i.uri), [names.colour, names.packed, names.normal]);
  assert.equal(Buffer.from(g.buffers[0].uri.split(',')[1], 'base64').length, g.buffers[0].byteLength); assert.equal(g.materials[0].extensions.KHR_materials_transmission.transmissionFactor, 0.7);
});

test('the zip holds its files', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const bytes = zip([{ name: 'a.txt', bytes: 'hallo' }, { name: 'é/b.bin', bytes: new Uint8Array([1, 2, 3]) }]); const view = new DataView(bytes.buffer); const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50); assert.equal(view.getUint16(end + 10, true), 2); assert.equal(view.getUint32(view.getUint32(end + 16, true), true), 0x02014b50);
});
