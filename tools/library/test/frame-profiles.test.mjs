import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hatchParts } from '../src/hatch.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { bodyOf } from '../src/views.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { build } from '../import-frame-profiles.mjs';
import { derivedFiles, loadLibrary } from '../build.mjs';

const { profiles } = JSON.parse(readFileSync(new URL('../sources/open-frame-studio/profiles.json', import.meta.url), 'utf8'));
const families = build().map(({ document }) => readFamily(JSON.parse(document)));
const sizes = families.flatMap((family) => family.types.map((type) => ({ family, type })));
const areaOf = (l) => l.reduce((sum, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return sum + (x * v - u * y) / 2; }, 0);

test('the files in the library are the ones the script makes', () => {
  for (const { path, document } of build()) assert.equal(readFileSync(new URL(`../../..${path}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document, path);
});

test('every profile of the source is in the library once', () => {
  assert.equal(sizes.length, profiles.length);
  assert.equal(new Set(sizes.map(({ type }) => type.path)).size, sizes.length);
});

test('a section is as wide and deep as its sizes say', () => {
  for (const { family, type } of sizes) {
    const { values, profiles: cut } = resolve(family, type.path);
    const points = cut.flatMap((p) => p.loops.flat());
    for (const [i, name] of ['b', 'd'].entries()) {
      const at = points.map((p) => p[i]);
      assert.ok(Math.abs(Math.max(...at) - Math.min(...at) - values[name]) < 0.01, `${type.path} ${name}`);
    }
  }
});

test('the body keeps the chambers open and is closed itself', () => {
  for (const { family, type } of sizes) {
    const result = resolve(family, type.path);
    for (const [i, solid] of bodyOf(result, family, 100).entries()) {
      const [outer, ...holes] = result.profiles[i].loops.map((l) => Math.abs(areaOf(l)));
      const volume = Math.abs(volumeOf(meshOf(solid)));
      assert.ok(Math.abs(volume - (outer - holes.reduce((a, b) => a + b, 0)) * 100) < 0.5, `${type.path} ${solid.id}: ${volume}`);
    }
  }
});

test('an aluminium profile with a thermal break is two shells joined by insulators', () => {
  const family = families.find((f) => f.identity.id === 'nl-profiel-reynaers-systemen');
  const { profiles: cut } = resolve(family, family.types.find((t) => t.id === 'reynaers-masterline8').path);
  assert.deepEqual(cut.map((p) => p.material).sort(), ['kunststof', 'kunststof', 'metaal-aluminium', 'metaal-aluminium']);
});

test('each part of a section has the hatch of its own material', () => {
  const { materials, hatches } = loadLibrary();
  const family = families.find((f) => f.identity.id === 'nl-profiel-hout-aluminium');
  const { profiles: cut } = hatchParts(resolve(family, family.types[0].path), family, materials, hatches);
  assert.equal(cut.find((p) => p.material === 'hout-loof').hatch.key, 'nen47-13');
  assert.notEqual(cut.find((p) => p.material === 'metaal-aluminium').hatch?.key, 'nen47-13');
});

test('assumed sections of a manufacturer are marked', () => {
  for (const p of profiles.filter((q) => q.manufacturer && q.scheme)) assert.equal(sizes.find(({ type }) => type.id === p.id).type.status, 'review', p.id);
});

test('each size with a body is a type object with an IFC class', () => {
  const library = loadLibrary();
  // Only the frames are worked out: that is what is looked at here.
  const frames = library.families.filter(({ file }) => /31-kozijnen/.test(file));
  const models = derivedFiles({ ...library, details: [], families: frames }).filter((d) => /31-kozijnen\/.*\/3d\.ifcx$/.test(d.file));
  const nameOf = (file) => file.split('/').at(-2);
  const drawn = new Set(models.map(({ file }) => nameOf(file)));
  // These two are known by their outline alone.
  assert.deepEqual(frames.map(({ file }) => nameOf(file)).filter((name) => !drawn.has(name)).sort(), ['schuifrail', 'tochtprofiel']);
  for (const { file, content } of models) {
    const { data } = JSON.parse(content);
    const types = data.filter((n) => /\/types\/[^/]+$/.test(n.path));
    assert.ok(types.length, file);
    for (const type of types) {
      assert.match(type.attributes['bsi::ifc::class'].code, /^Ifc(Door|Window|CurtainWall|Member|ShadingDevice|DiscreteAccessory|Covering|Plate|ElementAssembly)$/);
      const body = data.find((n) => n.path === type.children.body);
      assert.ok(Object.keys(body.children).length > 0);
      // One class for the whole: a body with its own class would count as a second element.
      assert.equal(body.attributes['bsi::ifc::class'], undefined);
    }
  }
});
