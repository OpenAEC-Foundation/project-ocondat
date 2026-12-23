import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readFamily } from '../src/engine.mjs';
import { behindOf, compose, layersAlong, readDetail, solidsOf } from '../src/detail.mjs';
import { breakLines, cutOff, frameOf, levelsOf, measuresOf, paperOf, textsOf, textWidth, textWords, wordsOf } from '../src/sheet.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const library = new URL('../../../library/', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, library), 'utf8'));
const parts = 'nl/detailonderdelen/';
const families = new Map(readdirSync(new URL(parts, library)).map((id) => { const f = readFamily(json(`${parts}${id}/family.ifcx`)); return [f.path, f]; }));
const details = readdirSync(new URL('nl/details/', library), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => { const detail = readDetail(json(`nl/details/${e.name}/detail.ifcx`)); const all = compose(detail, families); return { detail, all, behind: behindOf(detail, families, all) }; });
const VIEWS = [() => true, (p) => ['structure', 'timber', 'connector'].includes(p.component.group), (p) => ['finish', 'cladding', 'frame', 'glass'].includes(p.component.group)];
const cache = new Map();
const texts = (d, shown = VIEWS[0], marked = shown, extra = []) => {
  const key = [d.detail.id, VIEWS.indexOf(shown), VIEWS.indexOf(marked), extra.length].join();
  if (!cache.has(key) || cache.get(key).d !== d) cache.set(key, { d, made: textsOf(d.detail, d.all, { behind: d.behind, shown, marked, words: textWords('nl', undefined, () => extra) }) });
  return cache.get(key).made;
};
const boxOfNote = (n) => { const w = Math.max(...n.lines.map((l) => textWidth(l, n.height))); const x = n.side === 'left' ? n.at[0] - w : n.at[0]; return [x, n.at[1] - n.high / 2, x + w, n.at[1] + n.high / 2]; };
const apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];

const markOf = (d, note) => d.all.find((p) => p.component.id === note.component)?.component.mark?.[0].text ?? '';

test('every type that shows is named once: in a build-up or in a note', () => {
  for (const d of details) for (const shown of VIEWS) {
    const { lists, notes } = texts(d, shown);
    const listed = new Set(lists.flatMap((l) => l.rows.map((r) => r.type).filter(Boolean)));
    const types = new Set(d.all.filter(shown).map((p) => `${p.component.type} ${p.component.mark?.[0].text ?? ''}`));
    const own = notes.filter((n) => !n.behind);
    // A foil under another layer has no spot of its own to point at.
    assert.ok(listed.size + own.length >= types.size - 1, `${d.detail.id}: ${listed.size} + ${own.length} for ${types.size} types`);
    // Reinforcement of one type has a note for each of its marks.
    assert.equal(new Set(own.map((n) => `${n.type} ${markOf(d, n)}`)).size, own.length, `${d.detail.id}: ${own.map((n) => n.lines.join(' ')).sort().join(' | ')}`);
    for (const n of own) {
      assert.ok(!listed.has(n.type), `${d.detail.id}: ${n.lines} is named twice`);
      assert.ok(d.all.some((p) => p.component.id === n.component && p.component.type === n.type));
    }
  }
});

test('a build-up lists its layers with a total that adds up', () => {
  const value = (t) => Number(t.replace(',', '.'));
  for (const d of details) {
    const { lists } = texts(d);
    assert.equal(lists.length, d.detail.buildUps.length, d.detail.id);
    for (const l of lists) {
      const { from, to } = d.detail.buildUps.find((b) => b.id === l.buildUp);
      const total = layersAlong(d.all, from, to).reduce((sum, x) => sum + x.thickness, 0);
      assert.ok(Math.abs(value(l.total.size) - total) < 0.06, d.detail.id);
      assert.ok(Math.abs(l.rows.reduce((sum, x) => sum + value(x.size), 0) - total) < 0.3, d.detail.id);
    }
  }
});

test('texts stay inside the frame, off the title block, off the marks and off each other', () => {
  for (const d of details) for (const shown of VIEWS) for (const marked of [shown, VIEWS[0]]) for (const extra of [[], ['second line']]) {
    const { frame, block } = paperOf(d.detail, d.all);
    const { marks } = measuresOf(d.detail, d.all, marked);
    const { lists, notes } = texts(d, shown, marked, extra);
    const boxes = [...lists.map((l) => [l.title.text, l.box]), ...notes.map((n) => [n.lines.join(' '), boxOfNote(n)])];
    for (const [name, box] of boxes) {
      assert.ok(box[0] > frame[0] && box[2] < frame[2] && box[1] > frame[1] && box[3] < frame[3], `${d.detail.id}: ${name} runs off the sheet`);
      assert.ok(apart(box, block), `${d.detail.id}: ${name} lies on the title block`);
      for (const m of marks) assert.ok(apart(box, m.box), `${d.detail.id}: ${name} lies on a level mark`);
      for (const [other, o] of boxes) if (o !== box) assert.ok(apart(box, o), `${d.detail.id}: ${name} lies on ${other}`);
    }
  }
});

test('a changed component changes its text', () => {
  const d = details.find((x) => x.detail.id === 'kozijn-hsb-gevel');
  const changed = { ...d.detail, components: d.detail.components.map((c) => ({ ...c, type: c.type.replace('glaswol-170', 'steenwol-240'), values: c.values })) };
  const all = compose(changed, families);
  const names = texts({ detail: changed, all, behind: behindOf(changed, families, all) }).lists.flatMap((l) => l.rows.map((r) => r.name));
  assert.ok(names.includes('Steenwol') && !names.includes('Glaswol'));
});

test('lines behind the section follow from the type, and stop at the parts that are cut', () => {
  const seen = Object.fromEntries(details.map((d) => [d.detail.id, d.behind]));
  for (const id of ['vloer-tussen-kozijnen', 'galerij-kozijn', 'dakrand-kozijn', 'dakrand-clt', 'kozijn-hsb-gevel']) assert.ok(seen[id].length && seen[id].every((b) => b.lines.length), id);
  const jamb = seen['vloer-tussen-kozijnen'].find((b) => b.type.name.startsWith('Kozijnstijl'));
  const at = [...new Set(jamb.lines.map((l) => l[0][0]))];
  // The faces of a jamb 114 deep lie 114 apart.
  assert.equal(Math.max(...at) - Math.min(...at), 114);
  for (const b of seen['vloer-tussen-kozijnen']) for (const [p, q] of b.lines) assert.ok(p[0] === q[0] && Math.abs(q[1] - p[1]) >= 4);
});

test('break lines lie along the cut edges and nothing is left beyond them', () => {
  for (const { detail, all } of details) {
    const lines = breakLines(detail, all);
    assert.deepEqual([...new Set(lines.map((l) => l.edge))].sort(), [...detail.breaks].sort(), detail.id);
    const [x0, y0, x1, y1] = detail.frame;
    const least = 0.9 * detail.scale;
    for (const p of all.flatMap((q) => q.profiles).filter((q) => !q.open).flatMap((q) => q.loops).flatMap((l) => cutOff(l, lines))) {
      if (detail.breaks.includes('left')) assert.ok(p[0] > x0 + least);
      if (detail.breaks.includes('right') && detail.id !== 'fundering-hsb-gevel') assert.ok(p[0] < x1 - least);
      if (detail.breaks.includes('bottom')) assert.ok(p[1] > y0 + least);
      if (detail.breaks.includes('top')) assert.ok(p[1] < y1 - least);
    }
  }
});

test('every detail stands at 1:5 on a sheet that holds it, and the title block says what it is', () => {
  for (const { detail, all } of details) {
    assert.equal(detail.scale, 5, detail.id);
    const sheet = frameOf(detail, all, wordsOf(detail, 'Bouwkundig'));
    const { frame, block } = sheet;
    const [x0, y0, x1, y1] = detail.frame;
    assert.ok(x0 > frame[0] && x1 < frame[2] && y0 > frame[1] && y1 < frame[3], detail.id);
    assert.ok(y0 > block[3] || x1 < block[0], `${detail.id} lies on the title block`);
    const texts = sheet.texts.map((t) => t.text);
    for (const word of [detail.names[0].text, detail.number, '1:5', sheet.name, 'Bouwkundig', 'OpenAEC Foundation']) assert.ok(texts.includes(word), word);
  }
  assert.equal(new Set(details.map((d) => d.detail.number)).size, details.length);
});

test('dimensions add up, and everything beside the detail stays on the sheet and apart', () => {
  for (const { detail, all } of details) for (const shown of VIEWS) for (const language of ['nl', 'en']) {
    const { frame, block, chains } = paperOf(detail, all);
    assert.ok(chains.length, `${detail.id} has no dimensions`);
    const { lines, texts, marks } = measuresOf(detail, all, shown, language);
    for (const c of chains) {
      const own = texts.filter((t) => t.buildUp === c.buildUp).map((t) => Number(t.text.replace(',', '.')));
      const total = c.stops.at(-1) - c.stops[0];
      assert.ok(Math.abs(own.at(-1) - total) < 0.11, detail.id);
      if (own.length > 1) assert.ok(Math.abs(own.slice(0, -1).reduce((a, b) => a + b) - total) < 0.3, `${detail.id}: ${own}`);
    }
    const boxes = texts.map((t) => {
      const [w, h] = [textWidth(t.text, t.height), t.height];
      const [x, y] = t.at;
      const from = t.align === 'middle' ? -w / 2 : 0;
      return { text: t.text, box: t.turned ? [x - h, y + from, x, y + from + w] : [x + from, y, x + from + w, y + h] };
    });
    for (const { text, box } of boxes) {
      assert.ok(box[0] > frame[0] && box[2] < frame[2] && box[1] > frame[1] && box[3] < frame[3], `${detail.id}: ${text} runs off the sheet`);
      assert.ok(box[2] < block[0] || box[1] > block[3], `${detail.id}: ${text} lies on the title block`);
      for (const other of boxes) if (other.box !== box) assert.ok(box[0] >= other.box[2] || box[2] <= other.box[0] || box[1] >= other.box[3] || box[3] <= other.box[1], `${detail.id}: ${text} lies on ${other.text}`);
    }
    for (const m of marks) for (const l of lines.filter((x) => x.kind === 'dimension')) for (const [x, y] of l.points) assert.ok(!(x > m.box[0] && x < m.box[2] && y > m.box[1] && y < m.box[3]), `${detail.id}: a level lies on a dimension`);
  }
});

test('levels follow the components they name', () => {
  const upright = details.filter((d) => d.detail.plane !== 'horizontal');
  for (const { detail, all } of upright) assert.equal(levelsOf(detail, all).filter((l) => l.datum && l.value === 0).length, 1, detail.id);
  const { detail } = details.find((d) => d.detail.id === 'fundering-hsb-gevel');
  const moved = { ...detail, components: detail.components.map((c) => (c.id === 'dekvloer-1' ? { ...c, position: [c.position[0], c.position[1] + 10] } : c)) };
  const raw = (d) => levelsOf(d, compose(d, families)).find((l) => l.component === 'betonlaag-1' && l.text.includes('ruwe vloer'));
  assert.equal(raw(detail).text, '\u22120,090  bk. ruwe vloer');
  assert.equal(raw(moved).value, -0.1);
  assert.match(levelsOf(detail, compose(detail, families), 'en')[1].text, /0\.090 {2}top of bare floor/);
});

test('the model has a closed body for every section of the detail', () => {
  for (const { detail, all } of details) for (const opened of [true, false]) {
    const solids = solidsOf(detail, all, { opened });
    assert.equal(new Set(solids.map((s) => s.part)).size, all.filter((p) => p.profiles.some((q) => !q.open)).length);
    for (const s of solids) assert.ok(volumeOf(meshOf(s)) > 0, `${detail.id}: ${s.id}`);
  }
});

test('leaders do not cross, also with a second line in the notes', () => {
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const d of details) for (const shown of VIEWS) for (const extra of [[], ['second line']]) {
    const { detail } = d;
    const made = texts(d, shown, shown, extra).notes;
    for (const n of made) for (const o of made) {
      if (n === o) continue;
      const [[, a, b], [, c, d]] = [n.leader, o.leader];
      assert.ok(!(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0), `${detail.id}: ${n.lines} crosses ${o.lines}`);
    }
  }
});

test('the drawing file holds the notes, each linked to its component', () => {
  for (const whole of details) {
    // The file holds the architectural drawing: no reinforcement.
    const d = { ...whole, all: whole.all.filter((p) => p.component.group !== 'rebar') };
    const { detail } = d;
    const drawn = json(`nl/details/${detail.id}/2d.ifcx`).data;
    const noteLayer = drawn.find((n) => n.attributes?.['ifccad::layer']?.name === 'Tekst').path;
    const linked = drawn.filter((n) => n.attributes?.['ifccad::mText'] && n.attributes['openaec::links'] && n.attributes['ifccad::entity'].layer === noteLayer).map((n) => n.attributes['openaec::links'][0].target);
    assert.equal(linked.length, texts(d).notes.length + texts(d).lists.flatMap((l) => l.rows).filter((r) => r.component).length);
    const paths = new Set([...detail.components, ...detail.behind].map((c) => `${detail.path}/${c.id}`));
    for (const target of linked) assert.ok(paths.has(target), target);
  }
});
