// Draws every choice of every detail with its texts. Fitting in the texts takes a
// while, so the choices are dealt out over test files that can run side by side.
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLibrary } from '../build.mjs';
import { behindOf, compose, vary } from '../src/detail.mjs';
import { textsOf, textWords } from '../src/sheet.mjs';

const HANDS = 12;
export function dealt(hand) {
  test(`every choice can be drawn with its texts, part ${hand + 1} of ${HANDS}`, () => {
    const library = loadLibrary();
    const families = new Map(library.families.map((f) => [f.family.path, f.family]));
    const words = textWords('nl', (part) => part.type.id);
    const choices = library.details.flatMap(({ detail }) => (detail.parameters ?? []).flatMap((p) => p.choices.filter((c) => c.value !== p.default).map((c) => ({ detail, name: p.name, value: c.value }))));
    for (const { detail, name, value } of choices.filter((_, i) => i % HANDS === hand)) {
      const own = vary(detail, { [name]: value });
      const parts = compose(own, families);
      assert.doesNotThrow(() => textsOf(own, parts, { behind: behindOf(own, families, parts), words, shown: (part) => part.component.group !== 'rebar' }), `${detail.id}: ${name} = ${value}`);
    }
  });
}
