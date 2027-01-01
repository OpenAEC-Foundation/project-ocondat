// The CO2 values of materials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILE, build } from '../import-co2.mjs';
import { loadLibrary } from '../build.mjs';
import { checkValues } from '../src/validate.mjs';

const rows = JSON.parse(build()).data.map((n) => n.attributes['openaec::material::environment']);
const of = (id, module) => { const r = rows.find((x) => x.id === id); return r.values.filter((v) => v.module === module).map((v) => v.value / r.amount); };

test('the file is what the script makes, and passes the check', () => {
  assert.equal(readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n'), build());
  const { materials } = loadLibrary();
  assert.deepEqual(checkValues([JSON.parse(build())], materials), []);
  const broken = JSON.parse(build());
  broken.data[0].attributes['openaec::material::environment'].material = 'bestaat-niet';
  assert.match(checkValues([broken], materials).join(), /unknown material/);
});

test('every row still has to be verified and names its source record once', () => {
  assert.ok(rows.every((r) => r.status === 'to-verify' && r.valid >= 2026));
  assert.equal(new Set(rows.map((r) => r.uuid)).size, rows.length);
});

test('values per tonne are divided by their amount', () => {
  assert.ok(Math.abs(of('steel-sections-hot-rolled', 'A1-A3')[0] - 0.560287) < 1e-6);
  assert.ok(Math.abs(of('steel-reinforcement', 'A1-A3')[0] - 0.473984) < 1e-6);
  assert.deepEqual(of('concrete-ready-mix-c30-37', 'A1-A3'), [196]);
  // Making a kilo of any of these materials gives between -2 and 8 kg.
  for (const r of rows.filter((x) => x.unit === 'kg')) assert.ok(of(r.id, 'A1-A3')[0] > 0 && of(r.id, 'A1-A3')[0] < 8, r.id);
});

test('scenarios stay apart', () => {
  assert.equal(of('steel-sections-hot-rolled', 'D').length, 3);
  for (const r of rows) for (const m of new Set(r.values.map((v) => v.module))) { const mine = r.values.filter((v) => v.module === m); assert.ok(mine.length === 1 || mine.every((v) => v.scenario), `${r.id} ${m}`); }
});
