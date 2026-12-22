import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { bodyOf } from '../src/views.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const family = (name) => readFamily(JSON.parse(readFileSync(new URL(`../../../library/nl/28-hout/${name}/family.ifcx`, import.meta.url), 'utf8')));
const volume = (solids) => solids.reduce((sum, s) => sum + volumeOf(meshOf(s)), 0);
const near = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-9, `${a} is not ${b}`);

test('spruce beams keep the trade sizes, and planing takes some off', () => {
  const [sawn, planed] = ['balk-vuren-gezaagd', 'balk-vuren-geschaafd'].map(family);
  assert.equal(sawn.types.length, 42);
  assert.equal(planed.types.length, 42);
  sawn.types.forEach((t, i) => assert.ok(planed.types[i].values.b < t.values.b && planed.types[i].values.h < t.values.h, t.name));
  const { solids } = resolve(sawn, sawn.types.find((t) => t.id === '75x225').path);
  near(volume(solids), 75 * 225 * 500);
});

test('a glued laminated beam is built from lamellas of 40 mm', () => {
  const beam = family('ligger-gelamineerd-vuren');
  for (const type of beam.types) {
    const { solids, values } = resolve(beam, type.path);
    assert.equal(solids.length * 40, values.h, type.name);
    near(volume(solids), values.b * values.h * values.L);
  }
});

test('the layers of a CLT panel cross each other and fill the panel', () => {
  for (const [name, count] of [['clt-vloer-klh', 58], ['clt-wand-klh', 37]]) {
    const clt = family(name);
    assert.equal(clt.types.length, count);
    if (name === 'clt-vloer-klh') for (const mark of ['5s 160 TL', '5ss 160 TL', '7ss 280 TL', '8ss 320 TL']) assert.ok(clt.types.some((t) => t.name === `KLH ${mark}`), mark);
    for (const type of clt.types) {
      const { layers } = type.shape;
      // The usual mark of the family has its outer layers along; the other mark turns them.
      const usual = / (TL|TT)/.exec(type.name)[1] === (name === 'clt-vloer-klh' ? 'TL' : 'TT');
      assert.ok(layers[0].along === usual && layers.at(-1).along === usual && layers.some((l) => l.along !== usual), type.name);
      assert.deepEqual(layers.map((l) => l.thickness), layers.map((l) => l.thickness).reverse(), type.name);
      assert.equal(layers.reduce((sum, l) => sum + l.thickness, 0), type.values.h);
      near(volume(bodyOf(resolve(clt, type.path), clt, 1500)), 1000 * 1500 * type.values.h);
    }
  }
});

test('a CLT wall stands up with upright outer boards', () => {
  const wall = family('clt-wand-klh');
  const type = wall.types.find((t) => t.id === '3s-100-tt');
  assert.deepEqual(type.shape.layers.map((l) => l.thickness), [30, 40, 30]);
  const solids = bodyOf(resolve(wall, type.path), wall, 1000);
  assert.equal(solids.length, 15);
  const spans = solids.map((s) => { const zs = meshOf(s).points.map((p) => p[2]); return Math.round(Math.max(...zs) - Math.min(...zs)); });
  assert.deepEqual([spans.filter((v) => v === 1000).length, spans.filter((v) => v === 200).length], [10, 5]);
});
