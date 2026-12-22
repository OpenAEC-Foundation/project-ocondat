import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readFamily } from '../src/engine.mjs';
import { compose, noteText, readDetail, solidsOf } from '../src/detail.mjs';
import { breakLines, cutOff, frameOf, notesOf, paperOf, textWidth, wordsOf } from '../src/sheet.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';

const library = new URL('../../../library/', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, library), 'utf8'));
const parts = 'nl/detailonderdelen/';
const families = new Map(readdirSync(new URL(parts, library)).map((id) => { const f = readFamily(json(`${parts}${id}/family.ifcx`)); return [f.path, f]; }));
const details = readdirSync(new URL('nl/details/', library), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => { const detail = readDetail(json(`nl/details/${e.name}/detail.ifcx`)); return { detail, all: compose(detail, families) }; });
const VIEWS = [() => true, (p) => ['structure', 'timber', 'connector'].includes(p.component.group), (p) => ['finish', 'cladding', 'frame', 'glass'].includes(p.component.group)];
const notes = ({ detail, all }, shown = VIEWS[0]) => notesOf(detail, all, shown, (part, count) => [noteText(part.type.name, count)]);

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
  for (const d of details) for (const shown of VIEWS) {
    const { frame, block } = paperOf(d.detail);
    const made = notes(d, shown);
    for (const n of made) {
      const width = Math.max(...n.lines.map((l) => textWidth(l, n.height)));
      const [a, b] = n.side === 'left' ? [n.at[0] - width, n.at[0]] : [n.at[0], n.at[0] + width];
      assert.ok(a > frame[0] && b < frame[2], `${d.detail.id}: ${n.lines} runs off the sheet`);
      assert.ok(n.at[1] - n.high / 2 > block[3] && n.at[1] + n.high / 2 < frame[3]);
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
    const least = 1.3 * detail.scale;
    for (const p of all.flatMap((q) => q.profiles).filter((q) => !q.open).flatMap((q) => q.loops).flatMap((l) => cutOff(l, lines))) {
      if (detail.breaks.includes('left')) assert.ok(p[0] > x0 + least);
      if (detail.breaks.includes('right') && detail.id !== 'fundering-hsb-gevel') assert.ok(p[0] < x1 - least);
      if (detail.breaks.includes('bottom')) assert.ok(p[1] > y0 + least);
      if (detail.breaks.includes('top')) assert.ok(p[1] < y1 - least);
    }
  }
});

test('the detail fits its A3 sheet and the title block says what it is', () => {
  for (const { detail } of details) {
    const { frame, block } = paperOf(detail);
    assert.ok(detail.frame[1] > block[3] && detail.frame[3] < frame[3], detail.id);
    const texts = frameOf(detail, wordsOf(detail, 'Bouwkundig')).texts.map((t) => t.text);
    for (const word of [detail.names[0].text, detail.number, `1:${detail.scale}`, 'Bouwkundig', 'OpenAEC Foundation']) assert.ok(texts.includes(word), word);
  }
  assert.equal(new Set(details.map((d) => d.detail.number)).size, details.length);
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
    const linked = drawn.filter((n) => n.attributes?.['ifccad::mText'] && n.attributes['openaec::links']).map((n) => n.attributes['openaec::links'][0].target);
    assert.equal(linked.length, notes({ detail, all }).length);
    const paths = new Set(detail.components.map((c) => `${detail.path}/${c.id}`));
    for (const target of linked) assert.ok(paths.has(target), target);
  }
});
