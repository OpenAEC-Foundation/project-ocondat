// The module that writes DWG, as the page uses it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readFamily, resolve } from '../src/engine.mjs';
import { drawingCommands, modelCommands, sheetOf } from '../src/export.mjs';
import { sectionStyle } from '../src/hatch.mjs';
import { moduleOf, write } from '../site/dwg.js';

const module_ = await moduleOf(readFileSync(new URL('../site/dwg.wasm', import.meta.url)));
const family = readFamily(JSON.parse(readFileSync(new URL('../../../library/nl/28-draagconstructie/ligger-ipe/family.ifcx', import.meta.url), 'utf8')));
const result = resolve(family, family.types[0].path);
const start = (file) => new TextDecoder().decode(file.slice(0, 6));

test('a drawing and a model become DWG files', () => {
  const sheet = sheetOf(result, sectionStyle(family, result.values, new Map(), new Map()), { number: String });
  const drawing = write(module_, drawingCommands(sheet));
  const model = write(module_, modelCommands(result.solids, { title: 'Proef', colourOf: () => ({ colour: [0.5, 0.5, 0.5], opacity: 1 }), materialName: (id) => id }));
  for (const file of [drawing, model]) {
    assert.equal(start(file), 'AC1027');
    assert.ok(file.length > 10000);
  }
});

test('a wrong command gives a reason and no file', () => {
  assert.throws(() => write(module_, 'L 0 0 0 25 Continuous Lijnen\nQ 0 2 3'), /command 'Q' is not known/);
  assert.throws(() => write(module_, 'P 3 1 0'), /layer 3 is not there/);
  // The module still works after that.
  assert.equal(start(write(module_, 'L 0 0 0 25 Continuous Lijnen\nP 0 0 2 0 0 0 100 0 0')), 'AC1027');
});
