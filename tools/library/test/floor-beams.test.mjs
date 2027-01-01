import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFamily, resolve } from '../src/engine.mjs';
import { build, rolled } from '../import-floor-beams.mjs';

const library = (path) => readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(readFileSync(new URL('../sources/stm/hat-beams.json', import.meta.url), 'utf8'));

test('a table name finds its rolled section, or nothing when the library lacks it', () => {
  assert.equal(rolled('HE180A').h, 171);
  assert.equal(rolled('HE160M').label, 'HEM 160');
  assert.equal(rolled('IPE500').h, 500);
  assert.equal(rolled('HE300C'), undefined);
  assert.equal(rolled('ITM500*155'), undefined);
});

test('the SFB and IFB families are the ones in the library and say where their data is from', () => {
  for (const { path, document } of build()) {
    assert.equal(document, library(`${path.replace('/library/', '')}/family.ifcx`));
    const { provenance } = readFamily(JSON.parse(document));
    assert.equal(provenance.sources[0].consulted, tables.consulted);
    assert.ok(provenance.sources[0].url.startsWith('https://'));
  }
});

test('every SFB and IFB size gives the mass per metre of its table', () => {
  for (const [kind, key, half] of [['sfb', 'profiel', false], ['ifb', 'halfprofiel', true]]) {
    const family = readFamily(JSON.parse(library(`shared/profiles/${kind}-ligger/family.ifcx`)));
    let found = 0;
    for (const row of tables.files[kind].rows) {
      const type = family.types.find((t) => t.name.endsWith(`${row[key]} + ${row.bu}x${row.tu}`));
      if (!type) { assert.equal(rolled(row[key]), undefined, row[key]); continue; }
      found += 1;
      const { profiles, values } = resolve(family, type.path);
      assert.equal(profiles.length, 2, 'the moved sections replace the originals');
      const area = profiles.reduce((sum, p) => sum + p.area, 0);
      // The table counts 8000 kg/m3.
      assert.ok(Math.abs((area * 8000) / 1e6 - row.G) < 0.6, `${type.name}: ${(area * 8000) / 1e6} is not ${row.G}`);
      assert.equal(values.ht, values.h + row.tu);
      if (half) assert.equal(values.h, rolled(row[key]).h / 2);
    }
    assert.equal(found, family.types.length);
  }
});
