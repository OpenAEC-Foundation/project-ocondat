// The sheets of all details, and the checks on their texts. Fitting in the texts takes a while,
// so the sheets are dealt out over test files that can run side by side.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { readFamily } from '../src/engine.mjs';
import { behindOf, compose, forView, readDetail, shownAs } from '../src/detail.mjs';
import { measuresOf, paperOf, textsOf, textWidth, textWords } from '../src/sheet.mjs';

const library = new URL('../../../library/', import.meta.url);
export const json = (path) => JSON.parse(readFileSync(new URL(path, library), 'utf8'));
const parts = 'nl/detailonderdelen/';
export const families = new Map(readdirSync(new URL(parts, library)).map((id) => { const f = readFamily(json(`${parts}${id}/family.ifcx`)); return [f.path, f]; }));
export const details = readdirSync(new URL('nl/details/', library), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => { const detail = readDetail(json(`nl/details/${e.name}/detail.ifcx`)); const all = compose(detail, families); return { detail, all, behind: behindOf(detail, families, all) }; });
export const VIEWS = [() => true, (p) => ['structure', 'timber', 'connector'].includes(p.component.group), (p) => ['finish', 'cladding', 'frame', 'glass'].includes(p.component.group)];
export const SLOPED = (d) => d.all.some((p) => p.component.rotation % 90);
/** The structural view has a scale of its own. */
export const structural = json('nl/details/views.ifcx').data.map((n) => n.attributes['openaec::detail::view']).find((v) => v.id === 'constructief');
const STRUCTURAL = (p) => shownAs(structural, p) === 'full';
const small = details.map((d) => { const own = forView(d.detail, d.all, structural); return { ...d, detail: own.detail, all: own.parts, behind: behindOf(own.detail, families, own.parts) }; });
export const DRAWINGS = [...details.map((d) => [d, VIEWS]), ...small.map((d) => [d, [STRUCTURAL]])];
const cache = new Map();
export const texts = (d, shown = VIEWS[0], marked = shown, extra = []) => {
  const key = [d.detail.id, d.detail.scale, VIEWS.indexOf(shown), VIEWS.indexOf(marked), extra.length].join();
  if (!cache.has(key) || cache.get(key).d !== d) cache.set(key, { d, made: textsOf(d.detail, d.all, { behind: d.behind, shown, marked, words: textWords('nl', undefined, () => extra) }) });
  return cache.get(key).made;
};
const boxOfNote = (n) => { const w = Math.max(...n.lines.map((l) => textWidth(l, n.height))); const x = n.side === 'left' ? n.at[0] - w : n.at[0]; return [x, n.at[1] - n.high / 2, x + w, n.at[1] + n.high / 2]; };
const apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];

const HANDS = 6;
export function dealt(hand) {
  const own = DRAWINGS.filter((_, i) => i % HANDS === hand);
  test(`texts stay inside the frame, off the title block, off the marks and off each other, part ${hand + 1} of ${HANDS}`, () => {
    for (const [d, views] of own) for (const shown of views) for (const marked of [shown, VIEWS[0]]) for (const extra of [[], ['second line']]) {
      const { frame, block } = paperOf(d.detail, d.all);
      const { marks } = measuresOf(d.detail, d.all, marked, 'nl', shown);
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
  test(`leaders do not cross, also with a second line in the notes, part ${hand + 1} of ${HANDS}`, () => {
    const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (const [d, views] of own) for (const shown of views) for (const extra of [[], ['second line']]) {
      const { detail } = d;
      const made = texts(d, shown, shown, extra).notes;
      for (const n of made) for (const o of made) {
        if (n === o) continue;
        const [[, a, b], [, c, d]] = [n.leader, o.leader];
        assert.ok(!(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0), `${detail.id}: ${n.lines} crosses ${o.lines}`);
      }
    }
  });
}
