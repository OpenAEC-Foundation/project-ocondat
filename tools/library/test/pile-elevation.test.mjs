import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { compose, vary } from '../src/detail.mjs';
import { sectionStyle } from '../src/hatch.mjs';
import { besidePiles, breakLines, cutOff } from '../src/sheet.mjs';

const library = loadLibrary();
const families = new Map(library.families.map((f) => [f.family.path, f.family]));
const onPiles = library.details.map(({ detail }) => ({ detail, parts: compose(detail, families) })).filter(({ parts }) => parts.some((p) => p.component.type.includes('/heipaal/')));

test('a pile in elevation is an outline without hatch, with the end of the pile symbol', () => {
  assert.ok(onPiles.length >= 6);
  for (const { detail, parts } of onPiles) {
    const lines = breakLines(detail, parts);
    for (const part of parts.filter((p) => p.component.type.includes('/heipaal/'))) {
      const [profile] = part.profiles;
      assert.equal(part.profiles.length, 1, detail.id);
      const style = sectionStyle(part.family, { material: profile.material, grain: profile.grain }, library.materials, library.hatches);
      assert.ok(!style.hatch && !style.solid, `${detail.id}: the pile has a hatch`);
      const end = lines.find((l) => l.pile === part);
      assert.ok(end && (end.open ? end.lens.length === 3 : end.lens.length > 10) && end.head.length === 4, detail.id);
      const outline = cutOff(profile.loops[0], lines, part);
      assert.deepEqual([Math.min(...outline.map((p) => p[0])), Math.max(...outline.map((p) => p[0]))], end.span);
      // The soil and its break line stop at the sides of the pile.
      for (const soil of parts.filter((p) => p.component.group === 'ground')) for (const loop of soil.profiles.flatMap((p) => p.loops).flatMap((l) => besidePiles(l, lines))) {
        const xs = loop.map((p) => p[0]);
        assert.ok(Math.max(...xs) <= end.span[0] + 0.01 || Math.min(...xs) >= end.span[1] - 0.01 || Math.min(...loop.map((p) => p[1])) >= end.top - 0.01, detail.id);
      }
      for (const l of lines.filter((x) => x.edge === 'bottom' && !x.pile)) assert.ok(l.span[1] <= end.span[0] + 0.01 || l.span[0] >= end.span[1] - 0.01, detail.id);
    }
  }
});

test('a detail on a strip has no pile end', () => {
  const { detail } = onPiles.find(({ detail: d }) => (d.parameters ?? []).some((p) => p.name === 'fundering'));
  const own = vary(detail, { fundering: 0 });
  assert.ok(!breakLines(own, compose(own, families)).some((l) => l.pile));
});
