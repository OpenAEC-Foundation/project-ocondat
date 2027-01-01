// Objects of civil works, and the codes of RAW, IMBOR and Rijkswaterstaat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { FAMILIES } from '../import-civil.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { classify } from '../src/classes.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { gwwOf, IMBOR, OTL, RAW_CHAPTERS, RULES } from '../src/gww.mjs';
import { groupOf } from '../src/groups.mjs';
import { sectorsOf } from '../src/sectors.mjs';

const made = FAMILIES.map(documentOf);
const families = made.map(({ document }) => readFamily(JSON.parse(document)));
const family = (id) => families.find((f) => f.path.endsWith(`/${id}`));
const first = (f) => f.types[0].path;
const points = (f, type, over, name) => resolve(f, type, over).solids.filter((s) => name.test(s.id)).flatMap((s) => meshOf(s, 1).points);
const span = (list, k) => [list.reduce((a, p) => Math.min(a, p[k]), Infinity), list.reduce((a, p) => Math.max(a, p[k]), -Infinity)];

test('the files are what the script makes', () => {
  for (const { path, document } of made) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every size makes closed bodies', () => {
  for (const f of families) for (const t of f.types) for (const s of resolve(f, t.path).solids) assert.ok(volumeOf(meshOf(s, 1)) > 0, `${t.path} ${s.id}`);
});

test('every NLCS code is one that NLCS knows', () => {
  const list = JSON.parse(readFileSync(new URL('../../../library/shared/codes/nlcs.ifcx', import.meta.url), 'utf8')).data[0].attributes['openaec::library::codelist'];
  const known = new Set(list.codes.map((c) => c.code));
  for (const f of families) for (const { code } of f.classification.filter((c) => c.system === list.system)) assert.ok(known.has(code), code);
});

test('mitre gates meet in the middle and cover the width', () => {
  const f = family('sluisdeur-punt');
  for (const t of f.types) {
    const { b } = resolve(f, t.path).values;
    const left = span(points(f, t.path, {}, /^voorhar-2/), 0); const right = span(points(f, t.path, {}, /^voorhar-1/), 0);
    const [l, r] = left[1] < right[1] ? [left, right] : [right, left];
    assert.ok(Math.abs(l[1]) < 60 && Math.abs(r[0]) < 60, `${t.path}: ${l[1]} and ${r[0]}`);
    assert.ok(span(points(f, t.path, {}, /^achterhar/), 0)[1] > b / 2 - 60, t.path);
  }
});

test('the flap of a weir rises with its angle', () => {
  const f = family('stuw-klep');
  const top = (a) => span(points(f, first(f), { a }, /^klepplaat/), 2)[1];
  assert.ok(top(70) > top(30) && top(30) > top(10));
});

test('the pools of a fish pass climb by the drop that is asked', () => {
  const f = family('vistrap');
  const floors = resolve(f, first(f), { n: 5, dh: 100 }).solids.filter((s) => s.id.startsWith('bodem-')).map((s) => span(meshOf(s, 1).points, 2)[1]).sort((a, b) => a - b);
  assert.deepEqual(floors.map(Math.round), [0, 100, 200, 300, 400]);
});

test('a ring of a bored tunnel has seven segments and a key, and closes', () => {
  const f = family('tunnelring-geboord');
  const ring = resolve(f, first(f), { n: 2 }).solids.filter((s) => /^(segment|sluitsteen)-/.test(s.id));
  assert.equal(ring.length, 16);
  const { d, t, br } = resolve(f, first(f)).values;
  const whole = 2 * Math.PI * ((d / 2 + t) ** 2 - (d / 2) ** 2) / 2 * (br - 8);
  const sum = ring.slice(0, 8).reduce((v, s) => v + volumeOf(meshOf(s, 1)), 0);
  assert.ok(Math.abs(sum / whole - 1) < 0.02, String(sum / whole));
});

test('the riprap lies on the slope', () => {
  const f = family('oever-stortsteen');
  for (const t of f.types) {
    const { a, h, ds } = resolve(f, t.path).values;
    for (const [, y, z] of points(f, t.path, {}, /^breuksteen/)) {
      const above = z * Math.cos((a * Math.PI) / 180) - y * Math.sin((a * Math.PI) / 180);
      assert.ok(above > -1 && above < 1.7 * ds && z < ds && z > -h - ds, `${t.path}: ${y}, ${z}`);
    }
  }
});

test('the barrier of a level crossing turns up', () => {
  const f = family('overweg-boom');
  assert.ok(span(points(f, first(f), { a: 80 }, /^boombaan/), 2)[1] > span(points(f, first(f), { a: 0 }, /^boombaan/), 2)[1] + 2000);
});

test('the new objects are found under infra', () => {
  for (const f of FAMILIES) assert.ok(sectorsOf(`nl-${f.id}`, f.category, '').includes('infra'), f.id);
  assert.equal(groupOf('nl-sluisdeur-punt', 'site', 'IfcDoor', '90.34'), 'bridge');
});

test('every code of civil works has a name in its own list, and a link', () => {
  for (const [, raw, imbor, otl] of RULES) {
    if (raw) assert.ok(raw in RAW_CHAPTERS, String(raw));
    if (imbor) assert.match(IMBOR[imbor] ?? '', /^https:\/\/data\.(crow|gwsw)\.nl\//, imbor);
    if (otl) assert.match(OTL[otl] ?? '', /^[A-Z]\.html#/, otl);
  }
});

test('each rule is for a component that exists, and every civil object has codes', () => {
  const root = new URL('../../../library/nl/', import.meta.url);
  const ids = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => readdirSync(new URL(`${d.name}/`, root)).filter((id) => existsSync(new URL(`${d.name}/${id}/family.ifcx`, root))));
  const used = new Set(ids.map((id) => RULES.find(([name]) => name.test(id))));
  assert.deepEqual(RULES.filter((r) => !used.has(r)).map((r) => String(r[0])), []);
  assert.deepEqual(FAMILIES.map((f) => f.id).filter((id) => !gwwOf(id).length && id !== 'stootjuk'), []);
});

test('codes of civil works come with the others, and not twice', () => {
  const codes = classify('nl-damwand-az', [{ system: 'NL-SfB 2005', reason: 'x' }, { system: 'RAW 2020', code: '99' }], { category: 'sheetpiles' });
  assert.deepEqual(codes.filter((c) => ['RAW 2020', 'IMBOR 2025', 'RWS OTL'].includes(c.system)).map((c) => c.code), ['41', 'Damwand', 'Damwand']);
  assert.equal(classify('nl-beugel', [{ system: 'NL-SfB 2005', reason: 'x' }], { category: 'parts', isPart: true }).some((c) => c.system === 'RAW 2020'), false);
});
