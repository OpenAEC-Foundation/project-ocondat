import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadLibrary } from '../build.mjs';
import { buildUp, compose, crossOf, defaultsOf, heatOf, hiddenOf, jointsOf, offered, settled, vary } from '../src/detail.mjs';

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
const foundations = library.details.filter(({ detail }) => detail.subject === 'foundation' && !/^(verbouw|hal|restauratie)-/.test(detail.id));

test('every new foundation bears its insulated floor on nibs, 10 mm clear of the beam', () => {
  const box = (p) => { const y = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[1]); return [Math.min(...y), Math.max(...y)]; };
  const list = foundations;
  assert.equal(list.length, 16);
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
    assert.ok(parts.filter((p) => p.component.type.includes('/stootvoeg/')).every((p) => hiddenOf(p).length === 2), id);
    const soldier = parts.find((p) => p.component.type.includes('/rollaag-'));
    assert.equal(crossOf(soldier).length, 2, id);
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
    // A wall of 300 with a nib on either side fills a rib of 600.
    assert.ok(!all('/funderingsbalk/').length && (rib[1] - rib[0] < 500 || (detail.number === 'D-104' && rib[1] - rib[0] === 600)), detail.id);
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

test('a nib runs up to the edge of its slab, and a cast wall stands 10 mm clear of the slab', () => {
  const box = (p) => [0, 1].flatMap((k) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; });
  for (const { detail } of foundations) for (const values of [{}, { fundering: 0 }, ...(detail.parameters.some((p) => p.name === 'binnenblad') ? [{ binnenblad: 2 }, { binnenblad: 2, balkbreedte: 800 }, { binnenblad: 2, overspanning: 0 }] : [])]) {
    if (values.fundering === 0 && detail.id === 'fundering-aanbouw-woning') continue;
    const { parts } = make(detail, values);
    const all = (part) => parts.filter((p) => p.component.type.includes(part)).map(box);
    const [slabs, walls, nibs] = ['/betonlaag/types/kanaalplaat-', '/wand-gestort-', '/oplegnok/'].map(all);
    const edges = slabs.flatMap(([a, b]) => [a, b]);
    // The nib lies below its slab and ends where the slab ends.
    for (const [a, b] of nibs) assert.ok(slabs.some(([l, r]) => a >= l - 0.01 && b <= r + 0.01) && edges.some((x) => Math.abs(x - a) < 0.01 || Math.abs(x - b) < 0.01), detail.id);
    for (const [a, b] of values.binnenblad === 2 ? slabs : []) assert.ok(walls.some(([l, r]) => Math.abs(l - b - 10) < 0.01 || Math.abs(a - r - 10) < 0.01), detail.id);
  }
});

test('brickwork on a foundation starts with a bed of 15 mm, whatever its height', () => {
  for (const { detail } of foundations.filter((d) => d.parts?.length !== 0)) for (const balkpeil of [400, 450, 500, 600, 850]) {
    let made;
    try { made = make(detail, { balkpeil }); } catch { continue; }
    for (const part of made.parts.filter((p) => p.component.group === 'structure' && p.component.type.includes('/steenlaag/types/baksteen-'))) {
      const ys = part.profiles[0].loops[0].map((q) => q[1]);
      const [[, low, , high], ...rest] = jointsOf(part, made.detail).sort((a, b) => a[1] - b[1]);
      assert.deepEqual([low, high - low].map(Math.round), [Math.min(...ys), 15].map(Math.round), detail.id);
      assert.ok(rest.every(([, a, , b]) => b - a >= 7), detail.id);
    }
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
  const list = library.details.filter(({ detail }) => detail.subject === 'foundation' && detail.parameters?.some((p) => p.name === 'bekisting'));
  assert.equal(list.length, 15);
  for (const { detail } of list) for (const paalmaat of [220, 320]) {
    const { parts } = make(detail, { bekisting: 1, paalmaat, balkbreedte: 700 });
    const xs = (p) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[0]); return [Math.min(...v), Math.max(...v)].map(Math.round); };
    const box = parts.filter((p) => p.component.type.includes('/bekisting/')).map(xs);
    const [beam, pile] = ['/funderingsbalk/', '/heipaal/'].map((t) => xs(parts.find((p) => p.component.type.includes(t))));
    assert.deepEqual(box, [[beam[0] - 80, beam[0]], [beam[1], beam[1] + 80], [beam[0] - 80, pile[0]], [pile[1], beam[1] + 80]], detail.id);
  }
  for (const { detail } of list) assert.ok(!make(detail, { fundering: 0, bekisting: 1 }).parts.some((p) => p.component.type.includes('/bekisting/')), detail.id);
});

const extent = (list) => [0, 1].flatMap((k) => { const v = list.flatMap((p) => p.profiles.flatMap((q) => q.loops.flat())).map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; });

test('another ground floor lies at the level of the hollow-core slab and bears on the foundation', () => {
  const list = foundations.filter(({ detail }) => detail.parameters.some((p) => p.name === 'grondvloer'));
  assert.ok(list.length >= 13, `${list.length}`);
  for (const { detail } of list) for (const overspanning of [0, 1]) for (const binnenblad of detail.parameters.find((p) => p.name === 'binnenblad')?.choices.map((c) => c.value) ?? [0]) {
    const settings = { overspanning, binnenblad };
    const bare = extent(make(detail, settings).parts.filter((p) => p.component.type.includes('/kanaalplaat-')))[3];
    for (const grondvloer of [1, 2, 3, 4]) {
      const { detail: own, parts } = make(detail, { ...settings, grondvloer });
      const of = (...names) => parts.filter((p) => names.some((n) => p.component.type.includes(n)));
      const where = `${detail.id} ${JSON.stringify({ ...settings, grondvloer })}`;
      assert.ok(!of('/kanaalplaat-', '/kanaal/', '/eps-150').length, where);
      const [bearing, beam] = [of('/grondvloer/'), of('/funderingsbalk/')].map(extent);
      // The beam keeps its place in the drawing; with a beam and block floor all above it comes 130 down.
      assert.equal(Math.round(extent(of('/grondvloer/', '/grondvloerdruklaag/', '/druklaag-50'))[3] - bare), grondvloer < 3 ? 0 : -130, where);
      assert.equal(of('/oplegnok/').length > 0, grondvloer < 3, where);
      if (grondvloer < 3) for (const nib of of('/oplegnok/')) { const [, , a, b] = extent([nib]); assert.deepEqual([a - beam[3], bearing[2] - b].map(Math.round), [10, 0], where); } else assert.equal(Math.round(bearing[2] - beam[3]), 10, where);
      // The psi value holds for the hollow-core slab only.
      assert.equal(own.heat, undefined, where);
    }
  }
});

test('a storey floor can be an apartment slab or one with pipe grooves, as thick as the hollow-core slab', () => {
  const list = library.details.filter(({ detail }) => detail.parameters?.some((p) => p.name === 'vloersoort'));
  assert.ok(list.length >= 3, `${list.length}`);
  for (const { detail } of list) for (const [vloersoort, id] of [[1, 'app'], [2, 'leiding']]) for (const overspanning of [0, 1]) for (const { value: vloer } of (detail.parameters.find((p) => p.name === 'vloer') ? offered(detail.parameters.find((p) => p.name === 'vloer'), settled(detail, { vloersoort })) : [{ value: 200 }])) {
    const { parts } = make(detail, { vloersoort, overspanning, vloer });
    const slabs = parts.filter((p) => p.component.type.includes('/betonlaag/types/kanaalplaat-'));
    assert.ok(slabs.length && slabs.every((p) => p.component.type.endsWith(`kanaalplaat-${id}-${vloer}`)), detail.id);
    const cores = parts.filter((p) => p.component.type.includes('/kanaal/'));
    assert.ok(cores.length && cores.every((p) => p.component.type.endsWith(`${overspanning ? 'zij' : 'kop'}-${id}-${vloer}`)), detail.id);
  }
});

test('a storey floor can be a precast plank with a topping, in the place of the hollow-core slab', () => {
  const box = (parts) => { const all = parts.flatMap((p) => p.profiles.flatMap((q) => q.loops.flat())); return [0, 1].flatMap((k) => [Math.min(...all.map((q) => q[k])), Math.max(...all.map((q) => q[k]))]).map(Math.round); };
  const list = library.details.filter(({ detail }) => detail.parameters?.some((p) => p.name === 'vloersoort'));
  assert.ok(list.length >= 3, `${list.length}`);
  for (const { detail } of list) {
    const thickness = detail.parameters.find((p) => p.name === 'vloer');
    for (const { value: vloer } of thickness ? offered(thickness, settled(detail, { vloersoort: 3 })) : [{ value: 200 }]) {
      const [hollow, plank] = [0, 3].map((vloersoort) => make(detail, { vloersoort, vloer }).parts);
      const of = (parts, name) => parts.filter((p) => p.component.type.includes(`/betonlaag/types/${name}`));
      const [shell, topping] = [of(plank, 'breedplaat-60'), of(plank, `druklaag-${vloer - 60}`)];
      assert.ok(shell.length && shell.length === topping.length, `${detail.id}, ${vloer}`);
      assert.ok(!plank.some((p) => /\/kanaal\/|kanaalplaat-/.test(p.component.type)), detail.id);
      assert.deepEqual(box([...shell, ...topping]), box(of(hollow, 'kanaalplaat-')), `${detail.id}, ${vloer}`);
    }
  }
});

test('the inner leaf can be precast concrete of 100', () => {
  for (const id of ['fundering-ks-langsgevel', 'verdiepingsvloer-ks-langsgevel', 'verdiepingsvloer-ks-kopgevel']) {
    const { parts } = make(find(id), { binnenblad: 3, wanddikte: 100 });
    assert.ok(parts.some((p) => p.component.type.endsWith('/wand-prefab-100')) && !parts.some((p) => p.component.type.includes('/kalkzandsteen-')), id);
  }
});

const spanOf = (p, k) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; };

test('the reveal of a window is 60 mm and follows its choice', () => {
  for (const wall of ['ks', 'hsb', 'clt']) for (const [place, part, k] of [['onderdorpel', '/onderdorpel-', 0], ['bovendorpel', '/bovendorpel-', 0], ['stijl', '/stijl-', 1]]) {
    const detail = find(`kozijn-${wall}-${place}`);
    assert.equal(detail.parameters.find((p) => p.name === 'negge').default, 60, detail.id);
    const at = (negge) => spanOf(make(detail, { negge }).parts.find((p) => p.component.type.includes(part)), k);
    for (const negge of [70, 80, 110]) assert.ok(Math.abs(Math.abs(at(negge)[0] - at(60)[0]) - (negge - 60)) < 0.01, `${detail.id} ${negge}`);
  }
});

test('triple glazing gets a thinner bead that closes the rebate, in every window', () => {
  const beads = library.details.filter(({ detail }) => detail.parameters?.some((p) => p.name === 'beglazing') && /^kozijn-.*(onderdorpel|bovendorpel|stijl)$/.test(detail.id));
  assert.ok(beads.length >= 9);
  for (const { detail } of beads) {
    const bead = (beglazing) => make(detail, { beglazing }).parts.find((p) => p.component.type.includes('/houten-deel/') && /17x(15|21)$/.test(p.component.type));
    assert.match(bead(0).component.type, /17x21$/, detail.id);
    assert.match(bead(1).component.type, /17x15$/, detail.id);
  }
});

test('the long edge of a hollow-core slab at the stairwell is closed with a filler block', () => {
  const { parts } = make(find('verdiepingsvloer-ks-trapgat'), {});
  const block = parts.find((p) => p.component.type.includes('/vulblok/'));
  const slab = parts.find((p) => p.component.type.includes('/kanaalplaat-'));
  assert.ok(block && slab);
  assert.deepEqual(spanOf(block, 1), spanOf(slab, 1));
  assert.ok(!make(find('verdiepingsvloer-ks-trapgat'), { overspanning: 0 }).parts.some((p) => p.component.type.includes('/vulblok/')));
});

test('only the ground floor is at peil = 0; a floor or roof higher up has its own height', () => {
  const upstairs = library.details.filter(({ detail }) => detail.levels && (['floor', 'roof'].includes(detail.subject) || /^verdiepingsvloer|^dak/.test(detail.id)) && !/^(hal|verbouw)-/.test(detail.id));
  assert.ok(upstairs.length > 20, `${upstairs.length}`);
  for (const { detail } of upstairs) assert.ok(detail.datumAt > 0, detail.id);
  for (const { detail } of library.details.filter((d) => d.detail.levels)) {
    const datum = detail.levels.find((l) => l.datum);
    assert.equal(datum.names[0].text === 'peil', !detail.datumAt, detail.id);
  }
  assert.equal(find('verdiepingsvloer-ks-langsgevel').datumAt, 3000);
});

test('the slabs of a gallery lie on supports that fill the room below them, whatever the floor is', () => {
  for (const id of ['galerij-clt', 'galerij-kozijn']) for (const values of [{}, { dekvloer: 50, split: 60 }, { dekvloer: 90, split: 150 }]) {
    const { parts } = make(find(id), values);
    const supports = parts.filter((p) => p.component.type.includes('/tegeldrager-doorsnede/'));
    const slabs = parts.filter((p) => p.component.type.endsWith('/betontegel-50'));
    const felt = parts.find((p) => p.component.type.endsWith('/strook/types/bitumen-5') && !p.component.rotation);
    assert.equal(supports.length, 2, id);
    const [, top] = spanOf(felt, 1);
    const [under] = spanOf(slabs[0], 1);
    for (const s of supports) {
      const head = s.profiles.find((p) => /-kop-/.test(p.id)).loops.flat().map((q) => q[1]);
      assert.ok(Math.abs(spanOf(s, 1)[0] - top) < 0.01 && Math.abs(Math.max(...head) - under) < 0.01, `${id} ${JSON.stringify(values)}`);
    }
  }
});
