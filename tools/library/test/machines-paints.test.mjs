// Every paint of the machines and the furniture must be a render material that exists, otherwise a part shines like nothing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PAINTS } from '../machines.mjs';
import { PAINTS as SOFT } from '../paints.mjs';

test('every paint is a render material of the library', () => {
  const known = readFileSync(new URL('../../../library/nl/materials/render.ifcx', import.meta.url), 'utf8');
  for (const [name, paint] of [...Object.entries(PAINTS), ...Object.entries(SOFT)]) assert.ok(paint.length < 6 || known.includes(`"/library/nl/render-materials/${paint[5]}"`), `${name}: ${paint[5]}`);
});
