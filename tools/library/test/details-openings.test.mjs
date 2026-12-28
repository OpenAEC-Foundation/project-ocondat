// The lintel in the outer leaf, the free reveal and the seals of a front door.
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLibrary } from '../build.mjs';
import { behindOf, compose, defaultsOf, rangesOf, settled, solidsOf, vary } from '../src/detail.mjs';
import { meshOf } from '../src/geometry.mjs';
import { textsOf, textWords } from '../src/sheet.mjs';

const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const details = library.details.map(({ detail }) => detail);
const make = (detail, values) => { const own = vary(detail, values); return { own, parts: compose(own, families) }; };
const spanOf = (p, k) => { const v = p.profiles.flatMap((q) => q.loops.flat()).map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; };
const of = (parts, folder) => parts.filter((p) => p.component.type.includes(`/${folder}`));
const near = (a, b, text) => assert.ok(Math.abs(a - b) < 0.02, `${text}: ${a} is not ${b}`);
const heads = details.filter((d) => d.parameters?.some((p) => p.name === 'latei_buitenblad'));
const FRAME = 600;

test('a size with a range takes any number in it, and the nearest one outside', () => {
  const detail = heads[0];
  assert.equal(settled(detail, { negge: 47.5 }).negge, 47.5);
  assert.equal(settled(detail, { negge: 90 }).negge, 80);
  assert.equal(settled(detail, { negge: 5000 }).negge, Math.max(...detail.parameters.find((p) => p.name === 'negge').range.map((r) => r.max)));
  assert.equal(settled(detail, { latei_hoogte: -30 }).latei_hoogte, 5);
  assert.equal(settled(detail, { negge: 110, latei_hoogte: -30 }).latei_hoogte, -30);
  assert.throws(() => settled(detail, { negge: NaN }), /negge cannot be/);
  assert.throws(() => settled(detail, { latei_buitenblad: 9 }), /latei_buitenblad cannot be 9/);
});

test('every window and front door head in brickwork offers the same lintels, a Catnic first', () => {
  assert.equal(heads.length, 6);
  for (const d of details) for (const c of d.source?.components ?? d.components) assert.doesNotMatch(c.type, /\/hoeklijn\/types\/latei-/, d.id);
  for (const detail of heads) {
    const p = detail.parameters.find((q) => q.name === 'latei_buitenblad');
    assert.deepEqual([p.default, p.choices.length], [0, 5], detail.id);
    assert.equal(of(make(detail, {}).parts, 'lateiprofiel/types/catnic-pg-91').length, 1, detail.id);
  }
});

test('the lintel, the brickwork on it and its reinforcement fit at every height and reveal', () => {
  const words = textWords('nl', (part) => part.type.id);
  for (const detail of heads) for (const lintel of [0, 1, 2, 3, 4]) for (const [negge, height] of [[60, 10], [30, 5], [47, 33.5], [80, 60], [110, -40], [110, 0], [110, 10]]) {
    const id = `${detail.id}, lintel ${lintel}, reveal ${negge}, height ${height}`;
    const { own, parts } = make(detail, { latei_buitenblad: lintel, negge, latei_hoogte: height });
    const [frame] = of(parts, 'kozijnhout/types/bovendorpel');
    near(spanOf(frame, 0)[1], spanOf(of(parts, 'steenlaag/types/baksteen-100')[0], 0)[1] - negge, `${id}: front of the frame`);
    const above = [...of(parts, 'lateiprofiel/'), ...of(parts, 'steenlaag/types/rollaag-'), ...of(parts, 'natuursteenlatei/')];
    assert.equal(above.length, [1, 2, 0, 1, 1][lintel], id);
    const brick = of(parts, 'steenlaag/types/baksteen-100').find((p) => spanOf(p, 1)[0] > FRAME - 50);
    const under = Math.min(...[...above, brick].map((p) => spanOf(p, 1)[0]));
    // The front edge of a pressed lintel drips 2.5 lower.
    near(under, FRAME + height - (lintel < 2 ? 2.5 : 0), `${id}: underside`);
    near(spanOf(brick, 1)[1], 1240, `${id}: top of the wall`);
    // Brickwork stands right on what carries it.
    const carrier = [...of(parts, 'steenlaag/types/rollaag-'), ...of(parts, 'natuursteenlatei/')][0];
    near(spanOf(brick, 1)[0], carrier ? spanOf(carrier, 1)[1] : FRAME + height + (lintel === 0 ? 3 : 0), `${id}: foot of the brickwork`);
    const wires = of(parts, 'lintvoegwapening-doorsnede/');
    assert.deepEqual([wires.length, of(parts, 'lateihaak-doorsnede/').length], [2, 3].includes(lintel) ? [2, 1] : [0, 0], id);
    if (wires.length) {
      // In the middle of a joint of 12.5, with 15 of mortar to either face at least.
      const first = lintel === 3 ? spanOf(brick, 1)[0] - 6.25 : spanOf(brick, 1)[0] + 56.25;
      near((spanOf(wires[0], 1)[0] + spanOf(wires[0], 1)[1]) / 2, first, `${id}: first joint`);
      for (const w of wires) assert.ok(spanOf(w, 0)[0] - spanOf(brick, 0)[0] >= 15 && spanOf(brick, 0)[1] - spanOf(w, 0)[1] >= 15, `${id}: cover`);
    }
    assert.doesNotThrow(() => { textsOf(own, parts, { behind: behindOf(own, families, parts), words, shown: () => true }); solidsOf(own, parts, { opened: false }); }, id);
  }
});

test('what can be dragged moves the way its handle says', () => {
  let count = 0;
  for (const detail of details) for (const p of detail.parameters ?? []) {
    if (!p.range) { assert.equal(p.grips, undefined, `${detail.id}: ${p.name}`); continue; }
    assert.ok(p.grips.length, `${detail.id}: ${p.name} has nothing to hold`);
    const now = settled(detail, {});
    const [range] = rangesOf(p, now);
    const to = now[p.name] + 1 <= range.max ? 1 : -1;
    const places = (values) => new Map(vary(detail, values).components.map((c) => [c.id, c.position]));
    const [a, b] = [places({}), places({ [p.name]: now[p.name] + to })];
    for (const g of p.grips) {
      assert.ok((detail.source ?? detail).components.some((c) => c.id === g.component), `${detail.id}: ${g.component}`);
      if (!a.has(g.component)) continue;
      const k = g.along === 'x' ? 0 : 1;
      near(b.get(g.component)[k] - a.get(g.component)[k], to * g.sign, `${detail.id}: ${g.component} along ${g.along}`);
      count += 1;
    }
  }
  assert.ok(count >= 30);
});

test('the sizes in the drawing that can be filled in say what they measure', () => {
  for (const detail of details) for (const s of detail.sizes ?? []) {
    if (!s.parameter) continue;
    for (const extra of [{}, { negge: 110, latei_hoogte: -20 }]) {
      const own = vary(detail, extra);
      const i = detail.sizes.indexOf(s);
      const size = own.sizes.find((q) => q.parameter === s.parameter && q.along === detail.sizes[i].along);
      near(size.stops[1] - size.stops[0], Math.abs(settled(detail, extra)[s.parameter]), `${detail.id}: ${s.parameter}`);
    }
  }
});

test('a front door has two seals that close the gap between leaf and frame', () => {
  const doors = details.filter((d) => make(d, {}).parts.some((p) => p.component.type.includes('/opdekdeur/')));
  assert.ok(doors.length >= 6, String(doors.length));
  for (const detail of doors) {
    const { parts } = make(detail, defaultsOf(detail));
    const [leaf] = of(parts, 'opdekdeur/');
    const frame = of(parts, 'drempel/')[0] ?? of(parts, 'kozijnhout/types/bovendorpel-deur')[0];
    const seals = [...of(parts, 'tochtprofiel-doorsnede/'), ...of(parts, 'valdorpel/')];
    assert.equal(seals.length, 2, detail.id);
    const [x0, x1] = spanOf(leaf, 0);
    // One at the outer face of the leaf, one further in: at its lip, or below it.
    const middles = seals.map((s) => (spanOf(s, 0)[0] + spanOf(s, 0)[1]) / 2).sort((a, b) => b - a);
    assert.ok(middles[0] > x1 - 5 && middles[1] < x1 - 30 && middles[1] > x0, `${detail.id}: ${middles}`);
    for (const s of seals) assert.ok([leaf, frame].every((p) => [0, 1].every((k) => { const [a, b] = [spanOf(s, k), spanOf(p, k)]; return a[0] <= b[1] + 0.02 && b[0] <= a[1] + 0.02; })), `${detail.id}: ${s.component.id} bridges nothing`);
  }
});

test('a soldier course stands in space as loose bricks on end, joint by joint', () => {
  const own = vary(heads[0], { latei_buitenblad: 1 });
  const parts = compose(own, families);
  const [course] = of(parts, 'steenlaag/types/rollaag-');
  const solids = solidsOf(own, parts, { opened: false }).filter((s) => s.part === course.component.id);
  const bricks = solids.filter((s) => s.material !== 'mortel');
  assert.equal(solids.length - bricks.length, 1, 'one body of mortar');
  assert.equal(bricks.length, 16, '1 metre in steps of 62.5');
  for (const [i, b] of bricks.entries()) {
    near(b.length, 50, b.id);
    near(b.x0 + b.length, 1000 - 62.5 * i, `${b.id}: the section goes through the first one`);
    const ys = b.outline.map((q) => q[1]);
    near(Math.max(...ys) - Math.min(...ys), 210, `${b.id}: on end`);
  }
});

test('every detail can be drawn and built at the ends of its free sizes', () => {
  const words = textWords('nl', (part) => part.type.id);
  let count = 0;
  for (const detail of details) for (const p of (detail.parameters ?? []).filter((q) => q.range)) for (const value of new Set(rangesOf(p, settled(detail, {})).flatMap((r) => [r.min, r.max]))) {
    const { own, parts } = make(detail, { [p.name]: value });
    assert.equal(settled(detail, { [p.name]: value })[p.name], value, `${detail.id}: ${p.name} = ${value}`);
    assert.doesNotThrow(() => { textsOf(own, parts, { behind: behindOf(own, families, parts), words, shown: (part) => part.component.group !== 'rebar' }); for (const s of solidsOf(own, parts, { opened: true })) meshOf(s); }, `${detail.id}: ${p.name} = ${value}`);
    count += 1;
  }
  assert.ok(count >= 60, String(count));
});
