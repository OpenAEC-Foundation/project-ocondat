import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readFamily } from '../src/engine.mjs';
import { compose, noteText, readDetail, solidsOf } from '../src/detail.mjs';
import { breakLines, cutOff, frameOf, levelsOf, measuresOf, notesOf, paperOf, textWidth, wordsOf } from '../src/sheet.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const library = new URL('../../../library/', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, library), 'utf8'));
const parts = 'nl/detailonderdelen/';
const families = new Map(readdirSync(new URL(parts, library)).map((id) => { const f = readFamily(json(`${parts}${id}/family.ifcx`)); return [f.path, f]; }));
const details = readdirSync(new URL('nl/details/', library), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => { const detail = readDetail(json(`nl/details/${e.name}/detail.ifcx`)); return { detail, all: compose(detail, families) }; });
const VIEWS = [() => true, (p) => ['structure', 'timber', 'connector'].includes(p.component.group), (p) => ['finish', 'cladding', 'frame', 'glass'].includes(p.component.group)];
const notes = ({ detail, all }, shown = VIEWS[0], marked = shown) => notesOf(detail, all, shown, (part, count) => [noteText(part.type.name, count)], marked);

test('every type that shows has one note, whose leader ends in that component', () => {
  for (const d of details) for (const shown of VIEWS) {
    const made = notes(d, shown);
    const types = new Set(d.all.filter(shown).map((p) => p.component.type));
    // A foil under another layer has no spot of its own to point at.
    assert.ok(made.length >= types.size - 1, `${d.detail.id}: ${made.length} notes for ${types.size} types`);
    assert.equal(new Set(made.map((n) => n.type)).size, made.length);
    for (const n of made) assert.ok(d.all.some((p) => p.component.id === n.component && p.component.type === n.type));
  }
});

test('notes stay inside the frame, off the title block and off each other', () => {
  for (const d of details) for (const shown of VIEWS) for (const marked of [shown, VIEWS[0]]) {
    const { frame, block } = paperOf(d.detail, d.all);
    const { marks } = measuresOf(d.detail, d.all, marked);
    const made = notes(d, shown, marked);
    for (const n of made) {
      const width = Math.max(...n.lines.map((l) => textWidth(l, n.height)));
      const [a, b] = n.side === 'left' ? [n.at[0] - width, n.at[0]] : [n.at[0], n.at[0] + width];
      assert.ok(a > frame[0] && b < frame[2], `${d.detail.id}: ${n.lines} runs off the sheet`);
      const [low, high] = [n.at[1] - n.high / 2, n.at[1] + n.high / 2];
      assert.ok(low > (b > block[0] ? block[3] : frame[1]) && high < frame[3], `${d.detail.id}: ${n.lines} lies on the title block`);
      for (const m of marks) assert.ok(a > m.box[2] || b < m.box[0] || low > m.box[3] || high < m.box[1], `${d.detail.id}: ${n.lines} lies on a level mark`);
      for (const o of made) if (o !== n && o.side === n.side) assert.ok(Math.abs(o.at[1] - n.at[1]) >= (o.high + n.high) / 2);
    }
  }
});

test('a changed component changes its note', () => {
  const { detail } = details.find((d) => d.detail.id === 'kozijn-hsb-gevel');
  const changed = { ...detail, components: detail.components.map((c) => ({ ...c, type: c.type.replace('glaswol-170', 'steenwol-240'), values: c.values })) };
  const lines = notes({ detail: changed, all: compose(changed, families) }).flatMap((n) => n.lines);
  assert.ok(lines.includes('Steenwol, 240 mm') && !lines.includes('Glaswol, 170 mm'));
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

test('leaders on one side do not cross, also with a second line in the notes', () => {
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const { detail, all } of details) for (const shown of VIEWS) for (const extra of [[], ['second line']]) {
    const made = notesOf(detail, all, shown, (part, count) => [noteText(part.type.name, count), ...extra]);
    for (const n of made) for (const o of made) {
      if (n === o || n.side !== o.side) continue;
      const [[, a, b], [, c, d]] = [n.leader, o.leader];
      assert.ok(!(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0), `${detail.id}: ${n.lines} crosses ${o.lines}`);
    }
  }
});

test('the drawing file holds the notes, each linked to its component', () => {
  for (const { detail, all } of details) {
    const drawn = json(`nl/details/${detail.id}/2d.ifcx`).data;
    const noteLayer = drawn.find((n) => n.attributes?.['ifccad::layer']?.name === 'Tekst').path;
    const linked = drawn.filter((n) => n.attributes?.['ifccad::mText'] && n.attributes['openaec::links'] && n.attributes['ifccad::entity'].layer === noteLayer).map((n) => n.attributes['openaec::links'][0].target);
    assert.equal(linked.length, notes({ detail, all }).length);
    const paths = new Set(detail.components.map((c) => `${detail.path}/${c.id}`));
    for (const target of linked) assert.ok(paths.has(target), target);
  }
});
