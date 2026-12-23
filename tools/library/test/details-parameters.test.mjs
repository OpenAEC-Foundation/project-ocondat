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

test('switching off a part leaves it out', () => {
  const d = make(find('fundering-hsb-gevel'), { fundering: 0, wapening: 0, schroeven: 0 });
  assert.ok(!d.parts.some((p) => ['pile', 'rebar'].includes(p.component.group) || p.component.type.includes('/schroef/')));
  assert.throws(() => vary(find('fundering-hsb-gevel'), { dekvloer: 55 }), /cannot be 55/);
});
