// Every size of every system as a type for Open BIM Suite; in parts, so that they can run at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLibrary } from '../build.mjs';
import { assemble, ruleOf } from '../src/assembly.mjs';
import { resolve } from '../src/engine.mjs';
import { materialsOf } from '../src/suite-type.mjs';
import { systemFile } from '../src/system-file.mjs';
import { systemOf } from '../src/systems.mjs';

const sizes = loadLibrary().families.map((f) => f.family).filter((f) => ruleOf(f.identity.id)).flatMap((f) => f.types.map((t) => [f, t]));

export const checkTypes = (part, parts) => test(`every size of every system becomes a type that Open BIM Suite can read, part ${part} of ${parts}`, () => {
  for (const [f, t] of sizes.filter((_, i) => i % parts === part - 1)) {
    const file = systemFile(f, t.path, { made: assemble(f, t.path, { length: 2400, width: 2000 }), plain: resolve(f, t.path), group: systemOf(f.identity.id, f.identity.category), slope: 30, colourOf: () => [0.5, 0.5, 0.5], materialName: (m) => m, about: { id: f.identity.id, version: '1.0.0', name: t.name, date: '2026-01-01', page: '', sizes: {} } });
    const type = file.data.find((n) => n.attributes?.['openaec::systemtype']).attributes['openaec::systemtype'];
    for (const key of materialsOf(type)) assert.ok(file.data.some((n) => n.attributes?.['openaec::material']?.key === key), `${t.path}: ${key}`);
    // The core lies in the middle; from there every layer has its own place, and none leaves a gap or lies in another.
    const spans = [{ offset: 0, ...type }, ...(type.layers ?? [])].map((l) => { const half = Math.max(l.panels.thickness * (l.lapped ? 2 : 1), l.members?.depth ?? 0) / 2; return [l.offset - half, l.offset + half]; }).sort((a, b) => a[0] - b[0]);
    spans.slice(1).forEach(([low], i) => assert.ok(Math.abs(low - spans[i][1]) < 2e-4, `${t.path}: ${JSON.stringify(spans)}`));
  }
});
