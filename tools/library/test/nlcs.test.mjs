// NLCS as a standard: its tables hold together, and layers, line types and hatches follow its rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, linesOf, piecesOf, shapesOf } from '../import-nlcs.mjs';
import { csvFile, layHatch, layLine, layerName, linFile, patFile, penOf } from '../site/nlcs/layers.js';

const text = build();
const standard = JSON.parse(text).data[0].attributes['openaec::library::cadstandard'];
const object = (code) => standard.objects.find((o) => o.code === code);

test('the file is what the script makes', () => assert.equal(readFileSync(new URL('../../../library/shared/codes/nlcs-standard.ifcx', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), text));

test('every pen has a colour and a line type of the standard, and every line type its shapes', () => {
  const [types, colours, shapes] = [new Set(standard.linetypes.map((l) => l.name)), new Set(standard.colours.map((c) => c.number)), new Set(standard.shapes.map((s) => s.name))];
  assert.deepEqual([standard.objects.length, standard.linetypes.length, standard.hatches.length, standard.colours.length], [3659, 543, 435, 256]);
  for (const o of standard.objects) for (const p of o.pens) assert.ok(types.has(p.linetype) && colours.has(p.colour) && p.lineweight > 0, o.code);
  for (const l of standard.linetypes) for (const p of l.pieces) if (p.shape) assert.ok(shapes.has(p.shape), `${l.name}: ${p.shape}`);
  for (const h of standard.hatches) assert.ok(h.lines.length, h.name);
});

test('the codes are those that the components use', () => {
  const list = JSON.parse(readFileSync(new URL('../../../library/shared/codes/nlcs.ifcx', import.meta.url), 'utf8')).data[0].attributes['openaec::library::codelist'];
  assert.deepEqual(standard.objects.map((o) => o.code), list.codes.map((c) => c.code));
});

test('a layer is named after status, discipline, main group, object and element', () => {
  assert.equal(layerName(object('GC-DAMWAND_STAAL'), { status: 'N', discipline: 'WE' }), 'N-WE-GC-DAMWAND_STAAL-G');
  const general = standard.objects.find((o) => o.discipline === 'XX');
  assert.match(layerName(general, { status: 'N', discipline: 'WE' }), /^X-XX-AL-/);
});

test('a revision has the pen of new work, and existing work a thinner one', () => {
  const sheet = object('GK-BESCHOEIING_STAAL');
  assert.deepEqual(penOf(sheet, 'R', standard.statuses), penOf(sheet, 'N', standard.statuses));
  assert.deepEqual([penOf(sheet, 'N', standard.statuses).lineweight, penOf(sheet, 'B', standard.statuses).lineweight], [0.35, 0.18]);
});

test('a line type is read into dashes, dots, shapes and letters', () => {
  assert.deepEqual(piecesOf('A,5.5,-2,["K",standard,U=0.0,y=-.9,s=1.8],0,[KRUISJE,NLCS.SHX,s=0.75],-2'), [{ length: 5.5 }, { length: -2 }, { text: 'K', scale: 1.8, y: -0.9 }, { length: 0 }, { shape: 'KRUISJE', scale: 0.75 }, { length: -2 }]);
  assert.deepEqual(layLine(piecesOf('A,10,-2,2,-2'), 20).dashes, [[0, 10], [12, 14], [16, 20]]);
  assert.deepEqual(layLine([], 20).dashes, [[0, 20]]);
});

test('a shape is drawn with its pen up and down, its scale and its arcs', () => {
  const shapes = shapesOf('*01,9,VIERKANT\n2,8,(2,0),1,020,024,028,02C,0\n*02,4,ROND\n10,(3,-040),0\n');
  assert.deepEqual(shapes.get('VIERKANT'), [[[2, 0], [4, 0], [4, 2], [2, 2], [2, 0]]]);
  const round = shapes.get('ROND').flat();
  for (const [x, y] of round) assert.ok(Math.abs(Math.hypot(x - 3, y) - 3) < 0.002, 'on a circle of radius 3');
  assert.ok(Math.hypot(round.at(-1)[0] - round[0][0], round.at(-1)[1] - round[0][1]) < 0.01, 'a full circle ends where it begins');
});

test('hatch lines lie at their own distance and stay near the sample', () => {
  const found = layHatch(linesOf('0,0,0,0,2'), 10, 6);
  assert.deepEqual(found.map(([[, y]]) => y), [0, 2, 4, 6]);
  for (const h of standard.hatches) assert.ok(layHatch(h.lines, 200, 120).length > 0, h.name);
});

test('the files for a drawing program hold everything, with source and licence', () => {
  assert.equal(linFile(standard).match(/^\*/gm).length, 542);
  assert.equal(patFile(standard).match(/^\*/gm).length, 435);
  for (const file of [linFile(standard), patFile(standard)]) assert.match(file, /DigiGO, CC BY 4\.0/);
  const rows = csvFile(standard, { status: 'N', discipline: 'WE' }).trim().split('\r\n');
  assert.ok(rows.length > 4000 && rows.slice(1).every((r) => r.split(';').length === 4));
});
