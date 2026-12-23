import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadLibrary } from '../build.mjs';
import { buildUp, compose, defaultsOf, vary } from '../src/detail.mjs';

const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const make = (detail, values) => { const own = vary(detail, values); const parts = compose(own, families); return { detail: own, parts }; };
const thickness = (d, id) => buildUp(d.detail, d.parts, id).reduce((sum, l) => sum + l.thickness, 0);
const find = (id) => library.details.find((d) => d.detail.id === id).detail;

test('the values of a detail give the detail as it stands', () => {
  for (const { detail } of library.details) assert.deepEqual(make(detail, defaultsOf(detail)).detail.components, detail.components, detail.id);
});

test('a thicker layer makes its build-up thicker by as much', () => {
  const cases = [['fundering-hsb-gevel', 'gevelisolatie', 'gevel'], ['fundering-hsb-gevel', 'vloerisolatie', 'begane-grondvloer'], ['verdiepingsvloer-hsb-gevel', 'dekvloer', 'verdiepingsvloer'], ['verdiepingsvloer-hsb-gevel', 'split', 'verdiepingsvloer'], ['dakrand-ks', 'dakisolatie', 'dak'], ['dakrand-ks', 'spouwisolatie', 'gevel'], ['verdiepingsvloer-ks-langsgevel', 'vloer', 'verdiepingsvloer'], ['verdiepingsvloer-ks-woningscheiding', 'spouw', 'woningscheidende-wand']];
  for (const [id, name, line] of cases) {
    const detail = find(id);
    const p = detail.parameters.find((x) => x.name === name);
    for (const { value } of p.choices) assert.ok(Math.abs(thickness(make(detail, { [name]: value }), line) - thickness(make(detail, {}), line) - (value - p.default)) < 0.01, `${id}: ${name} = ${value}`);
  }
  const wall = find('verdiepingsvloer-ks-woningscheiding');
  assert.equal(Math.round(thickness(make(wall, { wand: 150 }), 'woningscheidende-wand') - thickness(make(wall, {}), 'woningscheidende-wand')), 60);
});

test('every foundation bears its insulated floor on nibs, 10 mm clear of the beam', () => {
  const box = (p) => { const y = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[1]); return [Math.min(...y), Math.max(...y)]; };
  const list = library.details.filter(({ detail }) => detail.subject === 'foundation');
  assert.equal(list.length, 6);
  for (const { detail } of list) for (const vloerisolatie of [100, 150, 250]) {
    const { detail: own, parts } = make(detail, { vloerisolatie });
    const at = (part) => box(parts.find((p) => p.component.type.includes(part)));
    const [slab, eps, nib, beam] = ['/kanaalplaat-', '/eps-', '/oplegnok/', '/funderingsbalk/'].map(at);
    assert.deepEqual([slab[0] - eps[1], eps[0] - beam[1], nib[0] - beam[1], slab[0] - nib[1], eps[1] - eps[0]].map(Math.round), [0, 10, 10, 0, vloerisolatie], detail.id);
    assert.deepEqual(own.levels.filter((l) => l.component === 'funderingsbalk-1').map((l) => l.edge), ['top', 'bottom'], detail.id);
    const bars = parts.filter((p) => p.component.type.endsWith('/wapeningsdoorsnede/types/b500-16'));
    assert.deepEqual([bars.length, parts.filter((p) => p.component.type.includes('beugel/')).length], [8, 2], detail.id);
  }
});

test('switching off a part leaves it out', () => {
  const d = make(find('fundering-hsb-gevel'), { fundering: 0, wapening: 0, schroeven: 0 });
  assert.ok(!d.parts.some((p) => p.component.group === 'rebar' || /\/(schroef|heipaal)\//.test(p.component.type)));
  assert.ok(d.parts.some((p) => p.component.type.endsWith('/strook-200')));
  assert.throws(() => vary(find('fundering-hsb-gevel'), { dekvloer: 55 }), /cannot be 55/);
});
