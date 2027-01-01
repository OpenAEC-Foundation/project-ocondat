import test from 'node:test';
import assert from 'node:assert/strict';
import { behindOf, compose, layersAlong, solidsOf, vary } from '../src/detail.mjs';
import { breakLines, cutOff, frameOf, levelsOf, measuresOf, paperOf, textWidth, wordsOf } from '../src/sheet.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { details, DRAWINGS, families, json, SLOPED, structural, texts, VIEWS } from './drawings.mjs';

// The bars above and below in a beam have a note each.
const markOf = (d, note) => { const c = d.all.find((p) => p.component.id === note.component)?.component; return `${note.lines.some((l) => l.includes('bestaand')) ? 'existing' : ''} ${c?.mark?.[0].text ?? ''} ${c?.type.includes('/wapeningsdoorsnede/') ? c.position[1] : ''}`; };

test('every type that shows is named once: in a build-up or in a note', () => {
  for (const d of details) for (const shown of VIEWS) {
    const { lists, notes } = texts(d, shown);
    const listed = new Set(lists.flatMap((l) => l.rows.map((r) => r.type).filter(Boolean)));
    const types = new Set(d.all.filter((p) => shown(p) && p.component.group !== 'core').map((p) => `${p.component.type} ${p.component.mark?.[0].text ?? ''}`));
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

/** A build-up of one component, such as a sandwich panel, needs no list. */
const single = (d, id) => { const { from, to } = d.detail.buildUps.find((b) => b.id === id); return new Set(layersAlong(d.all, from, to).map((l) => l.part).filter(Boolean)).size < 2; };

test('a build-up lists its layers with a total that adds up', () => {
  const value = (t) => Number(t.replace(',', '.'));
  for (const d of details) {
    const { lists } = texts(d);
    // Below a pitched roof a list may find no room; its layers then have notes of their own.
    assert.deepEqual(d.detail.buildUps.map((b) => b.id).filter((id) => id !== 'hellend-dak' && !single(d, id) && !lists.some((l) => l.buildUp === id)), [], d.detail.id);
    for (const l of lists) {
      const { from, to } = d.detail.buildUps.find((b) => b.id === l.buildUp);
      const total = layersAlong(d.all, from, to).reduce((sum, x) => sum + x.thickness, 0);
      assert.ok(Math.abs(value(l.total.size) - total) < 0.06, d.detail.id);
      assert.ok(Math.abs(l.rows.reduce((sum, x) => sum + value(x.size), 0) - total) < 0.3, d.detail.id);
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

test('a gutter stands wholly on the sheet, with its outer side', () => {
  for (const { detail, all } of details) for (const part of all.filter((p) => /\/dakgoot\//.test(p.component.type))) for (const [x, y] of part.profiles.flatMap((p) => p.loops.flat())) {
    const [x0, y0, x1, y1] = detail.frame;
    assert.ok(x > x0 && x < x1 && y > y0 && y < y1, `${detail.id}: ${part.component.id} runs out of the drawing`);
  }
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

test('every detail stands at 1:5, or a large one of a hall or hospital at 1:10 and its loading dock at 1:20, on a sheet that holds it, and the title block says what it is', () => {
  for (const { detail, all } of details) {
    assert.ok(detail.scale === 5 || (detail.scale === 10 && /^[HZ]-/.test(detail.number)) || (detail.scale === 20 && detail.place === 'laadkuil'), detail.id);
    const sheet = frameOf(detail, all, wordsOf(detail, 'Bouwkundig'));
    const { frame, block } = sheet;
    const [x0, y0, x1, y1] = detail.frame;
    assert.ok(x0 > frame[0] && x1 < frame[2] && y0 > frame[1] && y1 < frame[3], detail.id);
    assert.ok(y0 > block[3] || x1 < block[0], `${detail.id} lies on the title block`);
    const texts = sheet.texts.map((t) => t.text);
    for (const word of [detail.names[0].text, detail.number, `1:${detail.scale}`, sheet.name, wordsOf(detail, 'Bouwkundig').view[1]]) assert.ok(texts.includes(word) || texts.join(' ').includes(word), word);
    assert.equal(sheet.logo.name, 'OpenAEC Foundation');
  }
  // One number per place; the same place in another building system, or in a hall with another roof or facade, is another detail.
  const own = details.map(({ detail }) => `${detail.number} ${detail.systems?.map((s) => s.system).join('+') ?? ''}${/^hal-/.test(detail.id) ? detail.id.match(/(-plat)?(-binnendoos|-gevelplaat|-beton)?$/)[0] : ''}`);
  assert.equal(new Set(own).size, details.length);
});

test('the title block keeps its texts apart, in both languages and with the longest title', () => {
  for (const { detail, all } of details) for (const language of ['nl', 'en']) {
    const { block, texts, fills, bar } = frameOf(detail, all, wordsOf(detail, language === 'nl' ? 'Bouwkundig' : 'Architectural engineering', language));
    const s = detail.scale;
    // The heading letter takes nine tenths of the width of the others.
    const boxes = [...texts, bar.text].map((t) => {
      const w = textWidth(t.text, t.height) * 0.9;
      const x = t.at[0] - (t.align === 'middle' ? w / 2 : 0);
      return { text: t.text, box: [x, t.at[1], x + w, t.at[1] + t.height] };
    }).concat({ text: 'bar', box: bar.box });
    for (const { text, box } of boxes) assert.ok(box[0] >= block[0] + 2 * s && box[2] <= block[2] - s && box[1] >= block[1] + s && box[3] <= block[3] - s, `${detail.id}: ${text} runs out of the title block`);
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.ok(a.box[2] <= b.box[0] || b.box[2] <= a.box[0] || a.box[3] <= b.box[1] || b.box[3] <= a.box[1], `${detail.id}: ${a.text} lies on ${b.text}`);
    for (const f of fills) assert.ok(f.box[0] >= block[0] && f.box[2] <= block[2] && f.box[1] >= block[1] && f.box[3] <= block[3], detail.id);
    // Twenty millimetres on paper stand for what the bar says.
    assert.equal(Number.parseInt(bar.text.text, 10), Math.round(bar.box[2] - bar.box[0]), detail.id);
  }
});

test('dimensions add up, and everything beside the detail stays on the sheet and apart', () => {
  for (const [d, views] of DRAWINGS) for (const shown of views) for (const language of ['nl', 'en']) {
    const { detail, all } = d;
    const { frame, block, chains } = paperOf(detail, all);
    assert.ok(chains.length || !detail.buildUps.length || SLOPED(d) || (detail.style === 'structural' && (all.length < 4 || d.behind.length || detail.buildUps.every((b) => single(d, b.id)))), `${detail.id} has no dimensions`);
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
    // On a structural sheet the chain of heights stands at the start of the level lines, so its ends reach just into them.
    const lead = detail.style === 'structural' ? 1.5 * detail.scale : 0;
    for (const m of marks) for (const l of lines.filter((x) => x.kind === 'dimension')) for (const [x, y] of l.points) assert.ok(!(x > m.box[0] + lead && x < m.box[2] && y > m.box[1] && y < m.box[3]), `${detail.id}: a level lies on a dimension`);
  }
});

test('levels follow the components they name', () => {
  const upright = details.filter((d) => d.detail.plane !== 'horizontal');
  for (const { detail, all } of upright.filter((d) => d.detail.levels)) assert.equal(levelsOf(detail, all).filter((l) => l.datum && l.value === Math.round(detail.datumAt ?? 0) / 1000).length, 1, detail.id);
  const { detail } = details.find((d) => d.detail.id === 'fundering-hsb-gevel');
  const moved = { ...detail, components: detail.components.map((c) => (c.id === 'dekvloer-1' ? { ...c, position: [c.position[0], c.position[1] + 10] } : c)) };
  const raw = (d) => levelsOf(d, compose(d, families)).find((l) => l.component === 'betonlaag-1' && l.text.includes('ruwe vloer'));
  assert.equal(raw(detail).text, '\u22120,090  bk. ruwe vloer');
  assert.equal(raw(moved).value, -0.1);
  assert.match(levelsOf(detail, compose(detail, families), 'en')[1].text, /0\.090 {2}top of bare floor/);
});

// Room is not a body, and cores that lie lengthwise in a slab are drawn as lines only.
const ROOM = /\/(kruipruimte\/|stootvoeg\/|kanaal\/types\/kop-)/;
test('the model has a closed body for every section of the detail', () => {
  for (const { detail, all } of details) for (const opened of [true, false]) {
    const solids = solidsOf(detail, all, { opened });
    assert.equal(new Set(solids.map((s) => s.part)).size, all.filter((p) => p.profiles.some((q) => !q.open) && !ROOM.test(p.component.type)).length);
    for (const s of solids) assert.ok(volumeOf(meshOf(s)) > 0, `${detail.id}: ${s.id}`);
  }
});

test('the structural view is at 1:20, with only what bears or loads', () => {
  assert.equal(structural.scale, 20);
  for (const group of ['insulation', 'finish', 'ground', 'foil']) assert.ok(![...structural.full, ...structural.faint].includes(group), group);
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

test('no core sticks out beside its slab in the model', () => {
  const { detail } = details.find((d) => d.detail.id === 'fundering-ks-langsgevel');
  for (const values of [{}, { binnenblad: 2 }, { wanddikte: 150 }]) {
    const own = vary(detail, values);
    const all = compose(own, families);
    const solids = solidsOf(own, all);
    const reach = (type) => Math.min(...solids.filter((s) => all.find((p) => p.component.id === s.part).component.type.includes(type)).flatMap((s) => s.outline.map(([x]) => x)));
    assert.ok(reach('/kanaal/') >= reach('/betonlaag/types/kanaalplaat-') - 0.1);
  }
});

test('slates are separate slates of 6 mm in half bond, within the depth of the model', () => {
  const slated = details.filter((d) => d.all.some((p) => p.component.type.includes('/lei/types/')));
  assert.equal(slated.length, 7);
  for (const { detail, all } of slated) {
    const ids = new Map(all.filter((p) => p.component.type.includes('/lei/types/')).map((p) => [p.component.id, p.component.type]));
    const own = solidsOf(detail, all).filter((s) => ids.has(s.part));
    assert.ok(own.length > 20, `${detail.id} has ${own.length} slates`);
    assert.equal(new Set(own.map((s) => s.id)).size, own.length, detail.id);
    for (const s of own) {
      const points = meshOf(s).points ?? [];
      // Seen square on, the slates hang in front of the boarding; elsewhere the model is a metre deep.
      if (!ids.get(s.part).includes('/aanzicht-')) for (const [x] of points) assert.ok(x > -8 && x < 1008, `${detail.id}: ${s.id} at ${x}`);
      if (s.aim && !/\/dwars-/.test(ids.get(s.part))) assert.equal(s.length, 6, `${detail.id}: ${s.id}`);
    }
  }
});

test('roof tiles lie as whole tiles in rows, on battens of 50 mm wide', () => {
  const tiled = details.filter((d) => d.all.some((p) => p.component.type.includes('/dakpan/types/')));
  assert.ok(tiled.length >= 8);
  for (const { detail, all } of tiled) {
    const solids = solidsOf(detail, all);
    for (const { component } of all) {
      const own = solids.filter((s) => s.part === component.id);
      if (/\/dakpan\/types\/(lengte|dwars|gevelpan)-/.test(component.type)) {
        assert.ok(own.length > 2, `${detail.id}: ${component.id} has ${own.length} pieces`);
        // The model stays within its depth of one metre.
        for (const s of own) for (const [x] of meshOf(s).points ?? []) assert.ok(x > -1 && x < 1001, `${detail.id}: ${s.id} at ${x}`);
      }
      if (component.type.includes('/lat/types/') && own.length) for (const s of own) assert.ok(s.length <= 50.1, `${detail.id}: ${s.id}`);
    }
  }
});
