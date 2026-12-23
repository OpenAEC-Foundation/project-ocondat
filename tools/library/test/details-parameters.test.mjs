import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadLibrary } from '../build.mjs';
import { buildUp, compose, crossOf, defaultsOf, heatOf, hiddenOf, offered, settled, vary } from '../src/detail.mjs';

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
    for (const { value } of offered(p, settled(detail, {}))) assert.ok(Math.abs(thickness(make(detail, { [name]: value }), line) - thickness(make(detail, {}), line) - (value - p.default)) < 0.01, `${id}: ${name} = ${value}`);
  }
  const wall = find('verdiepingsvloer-ks-woningscheiding');
  assert.equal(Math.round(thickness(make(wall, { wand: 150 }), 'woningscheidende-wand') - thickness(make(wall, {}), 'woningscheidende-wand')), 60);
});

// A hall has a solid floor on the ground. In a renovation the floor that is there bears on the old beam, without nibs.
const foundations = library.details.filter(({ detail }) => detail.subject === 'foundation' && !/^(verbouw|hal)-/.test(detail.id));

test('every new foundation bears its insulated floor on nibs, 10 mm clear of the beam', () => {
  const box = (p) => { const y = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[1]); return [Math.min(...y), Math.max(...y)]; };
  const list = foundations;
  assert.equal(list.length, 15);
  for (const { detail } of list) for (const vloerisolatie of [100, 150, 250]) {
    const { detail: own, parts } = make(detail, { vloerisolatie });
    const at = (part) => box(parts.find((p) => p.component.type.includes(part)));
    const [slab, eps, nib, beam] = ['/kanaalplaat-', '/eps-', '/oplegnok/', '/funderingsbalk/'].map(at);
    // Thinner insulation leaves the beam where it is; a filling closes what is left below it.
    const fill = parts.find((p) => p.component.type.includes('/opvulling/'));
    const extra = fill ? box(fill)[1] - box(fill)[0] : 0;
    assert.deepEqual([slab[0] - eps[1], eps[0] - beam[1], nib[0] - beam[1], slab[0] - nib[1], eps[1] - eps[0]].map(Math.round), [0, 10 + Math.round(extra), 10, 0, vloerisolatie], detail.id);
    assert.deepEqual(own.levels.filter((l) => l.component === 'funderingsbalk-1').map((l) => l.edge), ['top', 'bottom'], detail.id);
    const bars = parts.filter((p) => p.component.type.endsWith('/wapeningsdoorsnede/types/b500-16'));
    assert.deepEqual([bars.length, parts.filter((p) => p.component.type.includes('beugel/')).length], [8, 2], detail.id);
  }
});

test('the beam takes the width and the level that are asked, and its cage goes along', () => {
  const box = (p) => [0, 1].flatMap((k) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; });
  for (const { detail } of foundations) {
    const { parts } = make(detail, { balkbreedte: 800, balkpeil: 550 });
    const one = (part) => box(parts.find((p) => p.component.type.includes(part)));
    const [beam, link, nib, fill] = ['/funderingsbalk/', '/beugel/', '/oplegnok/', '/opvulling/'].map(one);
    assert.equal(beam[1] - beam[0], 800, detail.id);
    assert.ok(Math.abs(link[0] - beam[0] - 35) < 0.01 && Math.abs(beam[1] - link[1] - 35) < 0.01, detail.id);
    assert.equal(Math.round(nib[3] - nib[2]), Math.round(box(make(detail, {}).parts.find((p) => p.component.type.includes('/oplegnok/')))[3] - box(make(detail, {}).parts.find((p) => p.component.type.includes('/oplegnok/')))[2]) + 100, detail.id);
    assert.equal(Math.round(fill[3] - fill[2]), 100, detail.id);
  }
});

test('the inner leaf is a choice: in cast concrete the wall stands on a wider beam', () => {
  for (const id of ['fundering-ks-langsgevel', 'fundering-ks-kopgevel']) {
    const has = (values, part) => make(find(id), values).parts.filter((p) => p.component.type.includes(part));
    assert.ok(has({}, '/kalkzandsteen-').length && !has({}, '/wand-gestort-').length, id);
    assert.ok(has({ binnenblad: 1 }, '/poriso-').length, id);
    assert.ok(has({ binnenblad: 2 }, '/wand-gestort-').length && !has({ binnenblad: 2 }, '/kimblok-').length, id);
    assert.ok(Number(has({ binnenblad: 2 }, '/funderingsbalk/')[0].component.type.match(/(\d+)x/)[1]) > 500, id);
  }
});

test('double and triple glazing show every pane', () => {
  for (const [value, panes] of [[0, 2], [1, 3]]) for (const id of ['kozijn-ks-onderdorpel', 'dakraam-hellend-dak']) {
    const glass = make(find(id), { beglazing: value }).parts.find((p) => p.component.type.includes('/isolatieglas/'));
    assert.equal(glass.profiles.filter((p) => p.material === 'glas-helder').length, panes, id);
  }
});

test('switching off a part leaves it out', () => {
  const d = make(find('fundering-hsb-gevel'), { fundering: 0, wapening: 0, schroeven: 0 });
  assert.ok(!d.parts.some((p) => p.component.group === 'rebar' || /\/(schroef|heipaal)\//.test(p.component.type)));
  assert.ok(d.parts.some((p) => p.component.type.endsWith('/strook-200')));
  assert.throws(() => vary(find('fundering-hsb-gevel'), { dekvloer: 55 }), /cannot be 55/);
});

test('the foot of a cavity wall keeps its cavity open and drains it', () => {
  for (const id of ['fundering-ks-langsgevel', 'fundering-ks-kopgevel']) for (const spouwisolatie of [130, 200]) {
    const { parts } = make(find(id), { spouwisolatie });
    const xs = (part) => { const v = parts.filter((p) => p.component.type.includes(part)).flatMap((p) => p.profiles.flatMap((q) => q.loops.flat())).map((q) => q[0]); return [Math.min(...v), Math.max(...v)]; };
    assert.equal(Math.round(xs('/baksteen-')[0] - xs('/xps-')[1]), 40, id);
    assert.deepEqual(xs('/epdm-2').map(Math.round), [xs('/xps-')[1], xs('/baksteen-')[1]].map(Math.round), id);
    assert.equal(parts.filter((p) => p.component.type.includes('/rollaag-')).length, 1, id);
    // Open joints on the membrane, and in the lowest course where the open cavity ends.
    assert.equal(parts.filter((p) => p.component.type.includes('/stootvoeg/')).length, 2, id);
    assert.ok(parts.filter((p) => p.component.type.includes('/stootvoeg/')).every((p) => hiddenOf(p).length === 6), id);
    const soldier = parts.find((p) => p.component.type.includes('/rollaag-'));
    assert.equal(crossOf(soldier, parts).length, 2, id);
    assert.ok(!parts.some((p) => p.component.type.includes('/kimblok-')), id);
    assert.ok(!make(find(id), { rollaag: 0 }).parts.some((p) => p.component.type.includes('/rollaag-')), id);
  }
});

test('a shallow foundation has a narrower rib on its strip, with its sizes and the level of its underside', () => {
  const box = (p) => [0, 1].flatMap((k) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; });
  // Below the old wall at an extension the beam that is there stays.
  for (const { detail } of foundations.filter((d) => d.detail.id !== 'fundering-aanbouw-woning')) {
    const { detail: own, parts } = make(detail, { fundering: 0 });
    const all = (part) => parts.filter((p) => p.component.type.includes(part)).map(box);
    const [[rib], [strip], nibs] = ['/funderingsrib/', '/betonlaag/types/strook-', '/oplegnok/'].map(all);
    assert.ok(!all('/funderingsbalk/').length && rib[1] - rib[0] < 500, detail.id);
    assert.ok(strip[0] < rib[0] && strip[1] > rib[1] && Math.abs(strip[3] - rib[2]) < 0.01, detail.id);
    for (const nib of nibs) assert.ok(nib[0] >= rib[0] - 0.01 && nib[1] <= rib[1] + 0.01, detail.id);
    assert.deepEqual(own.levels.filter((l) => /^(funderingsrib|funderingsbalk|betonlaag)-/.test(l.component) && l.when === 'fundering == 0').map((l) => l.names[0].text), ['bk. rib', 'bk. strook', 'ok. strook'], detail.id);
    const width = own.sizes.find((s) => s.along === 'x');
    assert.deepEqual(width.stops.map(Math.round), [strip[0], rib[0], rib[1], strip[1]].map(Math.round), detail.id);
  }
});

test('a nib stands tight against the end of its slab', () => {
  const xs = (p) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[0]); return [Math.min(...v), Math.max(...v)]; };
  for (const { detail } of foundations) for (const values of [{}, ...(detail.parameters.some((p) => p.name === 'binnenblad') ? [{ binnenblad: 1 }, { binnenblad: 2 }] : [])]) {
    const { parts } = make(detail, values);
    const ends = parts.filter((p) => /\/betonlaag\/types\/kanaalplaat-/.test(p.component.type)).flatMap(xs);
    for (const nib of parts.filter((p) => p.component.type.includes('/oplegnok/')).map(xs)) assert.ok(ends.some((x) => nib.some((n) => Math.abs(n - x) < 0.01)), `${detail.id} ${JSON.stringify(values)}`);
  }
});

test('the bearing nibs count in the psi value', () => {
  const detail = find('fundering-ks-langsgevel');
  const psi = (heat) => heatOf({ ...make(detail, {}).detail, heat }, make(detail, {}).parts, library.properties, { fine: 5 }).nta.psi;
  const { heat } = make(detail, {}).detail;
  assert.deepEqual(heat.nibs, { spacing: 1000, length: 200 });
  const [without, far, near] = [undefined, { spacing: 2000, length: 200 }, heat.nibs].map((nibs) => psi({ ...heat, nibs }));
  assert.ok(without < far && far < near, `${without} ${far} ${near}`);
});

test('EPS formwork lies round a beam on piles only, clear of the pile', () => {
  const list = library.details.filter(({ detail }) => detail.subject === 'foundation' && detail.parameters.some((p) => p.name === 'bekisting'));
  assert.equal(list.length, 14);
  for (const { detail } of list) for (const paalmaat of [220, 320]) {
    const { parts } = make(detail, { bekisting: 1, paalmaat, balkbreedte: 700 });
    const xs = (p) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[0]); return [Math.min(...v), Math.max(...v)].map(Math.round); };
    const box = parts.filter((p) => p.component.type.includes('/bekisting/')).map(xs);
    const [beam, pile] = ['/funderingsbalk/', '/heipaal/'].map((t) => xs(parts.find((p) => p.component.type.includes(t))));
    assert.deepEqual(box, [[beam[0] - 80, beam[0]], [beam[1], beam[1] + 80], [beam[0] - 80, pile[0]], [pile[1], beam[1] + 80]], detail.id);
  }
  for (const { detail } of list) assert.ok(!make(detail, { fundering: 0, bekisting: 1 }).parts.some((p) => p.component.type.includes('/bekisting/')), detail.id);
});
