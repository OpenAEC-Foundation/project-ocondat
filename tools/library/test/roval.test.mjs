// The sills and drip profiles of Roval: every article has the sizes of its drawing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES, ROVAL, rowsOf } from '../import-roval.mjs';
import { documentOf } from '../import-library-parts.mjs';
import { readFamily, resolve } from '../src/engine.mjs';
import { meshOf, volumeOf } from '../src/geometry.mjs';
import { sillOutline } from '../src/sills.mjs';

const made = FAMILIES.map(documentOf);
const families = made.map(({ document }) => readFamily(JSON.parse(document)));
const span = (points, k) => { const v = points.map((p) => p[k]); return Math.max(...v) - Math.min(...v); };
const near = (a, b, off, what) => assert.ok(Math.abs(a - b) <= off, `${what}: ${a} is not ${b}`);

test('the files are what the script makes', () => {
  for (const { path, document } of made) assert.equal(readFileSync(new URL(`../../../${path.slice(1)}/family.ifcx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), document);
});

test('every article makes closed bodies, with and without end caps', () => {
  for (const f of families) for (const t of f.types) for (const ks of f.parameters.some((p) => p.name === 'ks') ? [false, true] : [null]) {
    const { solids } = resolve(f, t.path, ks === null ? {} : { ks });
    assert.equal(solids.length, ks ? 3 : 1, t.path);
    for (const s of solids) assert.ok(volumeOf(meshOf(s)) > 0, `${t.path} ${s.id}`);
  }
});

test('a sill is as deep as its article says and its upstand has the height of the drawing', () => {
  for (const row of [...Object.keys(ROVAL.series).flatMap(rowsOf), ...ROVAL.drips]) {
    const outline = sillOutline(row);
    near(span(outline, 0), row.A, 0.01, `${row.article} depth`);
    if (!row.outline) near(Math.max(...outline.map((p) => p[1])), row.ha - (row.below ?? 0), 0.01, `${row.article} upstand`);
  }
});

// The drawings have two to five pixels for a millimetre; the written sizes go first.
test('the whole height agrees with what is measured on the drawings', () => {
  const measured = { 305110: 61.5, 305230: 71.6, 410055: 67.5, 410190: 103.6, 152040: 29.4, 153100: 59.2, 153140: 70.3, 157265: 15.6, 157675: 31.6, 157679: 58.9, 157680: 62.4, 157682: 64.8, 157687: 33.1, 157688: 44.4, 157395: 44.7, 157250: 25, 164440: 23.1 };
  const rows = [...Object.keys(ROVAL.series).flatMap(rowsOf), ...ROVAL.drips];
  for (const [article, height] of Object.entries(measured)) near(span(sillOutline(rows.find((r) => r.article === article)), 1), height, 2, article);
});
