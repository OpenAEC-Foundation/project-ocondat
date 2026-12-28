// The files a visitor makes for other programs: DXF, IFC 4.3 and the model as IFCX.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { readFamily, resolve } from '../src/engine.mjs';
import { drawingCommands, modelCommands, sheetOf } from '../src/export.mjs';
import { dxfOf } from '../src/dxf.mjs';
import { classFor, guidOf, ifcOf, said } from '../src/ifc-step.mjs';
import { modelIfcxOf } from '../src/model-ifcx.mjs';
import { sectionStyle } from '../src/hatch.mjs';
import { bodyOf } from '../src/views.mjs';

const root = new URL('../../../library/nl/', import.meta.url);
const look = { title: 'Proef', colourOf: () => ({ colour: [0.5, 0.25, 0], opacity: 1 }), materialName: (id) => id };
// A profile with arcs, one with holes, a mesh, blocks, a thread and parts with a class of their own.
const SAMPLE = ['28-draagconstructie/ligger-ipe', '28-draagconstructie/kolom-buis', '66-transport/roltrap', 'bevestigingsmiddelen/raveelijzer', 'bevestigingsmiddelen/bout-moer', '57-luchtbehandeling/bocht-rond', 'systemen/hsb-buitenwand', '17-paalfundering/stalen-buispaal-voetplaat'];
const made = SAMPLE.map((path) => {
  const family = readFamily(JSON.parse(readFileSync(new URL(`${path}/family.ifcx`, root), 'utf8')));
  const [type] = family.types;
  const result = resolve(family, type.path);
  const about = { id: family.identity.id, path: type.path, name: `${type.name} é`, version: '1.0.0', values: result.values, classification: family.classification, sizes: family.parameters.map((p) => ({ name: p.name, title: p.names[0].text, unit: p.unit })), page: 'https://open-aec.com/library/', date: '2026-01-02' };
  return { path, family, result, solids: bodyOf(result, family), about, sheet: sheetOf(result, sectionStyle(family, result.values, new Map(), new Map()), { number: String }) };
});

/** The pairs of a DXF file, each a number and a value. */
function pairsOf(text) {
  const rows = text.trimEnd().split('\n');
  assert.equal(rows.length % 2, 0);
  return Array.from({ length: rows.length / 2 }, (_, i) => [Number(rows[2 * i]), rows[2 * i + 1]]);
}
const count = (pairs, name) => pairs.filter(([code, value]) => code === 0 && value === name).length;

test('a drawing in DXF holds what the commands ask for', () => {
  for (const { path, sheet } of made) {
    const commands = drawingCommands(sheet);
    const text = dxfOf(commands);
    assert.doesNotMatch(text, /NaN|undefined|Infinity|[^\n -~]/, path);
    const pairs = pairsOf(text);
    const asked = (letters) => commands.split('\n').filter((l) => letters.includes(l[0])).length;
    assert.equal(count(pairs, 'LWPOLYLINE'), asked('P'), path);
    assert.equal(count(pairs, 'HATCH'), asked('FH'), path);
    assert.equal(count(pairs, 'TEXT'), asked('T'), path);
    assert.equal(count(pairs, 'LAYER'), asked('L') + 1, path);
    assert.deepEqual(pairs.at(-1), [0, 'EOF']);
    assert.equal(pairs[pairs.findIndex(([c, v]) => c === 9 && v === '$INSUNITS') + 1][1], '4');
  }
});

test('every handle in a DXF file is used once and every owner is there', () => {
  for (const { path, sheet, solids } of made) {
    for (const text of [dxfOf(drawingCommands(sheet)), dxfOf(modelCommands(solids, look))]) {
      const body = pairsOf(text.slice(text.indexOf('TABLES')).replace(/^TABLES\n/, ''));
      const handles = body.filter(([code]) => code === 5 || code === 105).map(([, v]) => v);
      const known = new Set(handles);
      assert.equal(known.size, handles.length, path);
      for (const [code, value] of body) if ([330, 340, 350, 390].includes(code)) assert.ok(value === '0' || known.has(value), `${path}: ${code} ${value}`);
      const seed = /\$HANDSEED\n5\n([0-9A-F]+)\n/.exec(text)[1];
      assert.ok(handles.every((h) => parseInt(h, 16) < parseInt(seed, 16)));
    }
  }
});

test('a wrong command gives no DXF file', () => {
  assert.throws(() => dxfOf('L 0 0 0 25 Continuous Lijnen\nQ 0 2 3'), /command 'Q' is not known/);
  assert.throws(() => dxfOf('P 3 1 0'), /layer 3 is not there/);
  assert.throws(() => dxfOf('L 0 0 0 25 Continuous Lijnen\nP 0 0 2 0 0 0 1'), /is no number/);
});

test('an IFC file is whole: every reference is there and every number is its own', () => {
  for (const { path, solids, about } of made) {
    const text = ifcOf(solids, look, about);
    assert.match(text, /FILE_SCHEMA\(\('IFC4X3_ADD2'\)\)/);
    assert.doesNotMatch(text, /NaN|undefined|Infinity|[^\n -~]/, path);
    const rows = text.split('\n').filter((l) => l.startsWith('#'));
    const ids = new Set(rows.map((l) => /^#(\d+)=[A-Z0-9]+\(.*\);$/.exec(l)[1]));
    assert.equal(ids.size, rows.length);
    for (const row of rows) for (const [, id] of row.replace(/'(?:[^']|'')*'/g, '').matchAll(/#(\d+)/g)) assert.ok(ids.has(id), `${path}: ${row.slice(0, 120)}`);
    const guids = [...text.matchAll(/^#\d+=IFC[A-Z]+\('([0-3][0-9A-Za-z_$]{21})',\$,/gm)].map((m) => m[1]);
    assert.ok(guids.length > 8);
    assert.equal(new Set(guids).size, guids.length);
    assert.equal(text, ifcOf(solids, look, about), 'the same component gives the same file');
    assert.match(text, /'CC BY 4\.0'/);
  }
});

test('a beam stays a section drawn out, with its arcs, and gives its codes', () => {
  const { solids, about, family } = made[0];
  const text = ifcOf(solids, look, about);
  assert.match(text, /=IFCBEAM\(/);
  assert.match(text, /=IFCBEAMTYPE\(/);
  assert.match(text, /=IFCEXTRUDEDAREASOLID\(/);
  assert.equal([...text.matchAll(/IFCARCINDEX/g)].length, 4);
  assert.match(text, /=IFCMATERIALPROFILESET\(/);
  for (const { system, code } of family.classification.filter((c) => c.code && c.system !== 'IFC 4.3')) {
    assert.ok(text.includes(`,'${code}',$,`), code);
    assert.ok(text.includes(`(${['$', '$', '$', said(system)].join(',')}`), system);
  }
  assert.match(text, /=IFCPROPERTYSINGLEVALUE\('Hoogte','h',IFCLENGTHMEASURE\(80\.\),\$\)/);
});

test('parts with a class of their own are elements in the whole', () => {
  const { solids, about } = made.find(({ solids: all }) => all.length > 1 && all.some((s) => s.part?.ifc));
  const text = ifcOf(solids, look, about);
  const kinds = new Set(solids.map((s) => (s.part?.ifc ?? 'IfcBuildingElementPart').toUpperCase()));
  for (const kind of kinds) assert.ok(text.includes(`=${kind}(`), kind);
});

test('the page can say what it shows', () => {
  assert.deepEqual(classFor({ ifc: { class: 'IfcSlab', predefined: 'FLOOR' } }), { class: 'IfcSlab', typeClass: 'IfcSlabType', predefined: 'FLOOR' });
  assert.deepEqual(classFor({ classification: [{ system: 'IFC 4.3', code: 'IfcIShapeProfileDef' }] }), { class: 'IfcMember', typeClass: 'IfcMemberType', predefined: null });
  assert.equal(classFor({}).class, 'IfcBuildingElementProxy');
  const text = ifcOf(made[0].solids, look, { ...made[0].about, ifc: { class: 'IfcCovering', predefined: 'CEILING' } });
  assert.match(text, /=IFCCOVERINGTYPE\(.*,\.CEILING\.\);/);
});

test('every class of the library has a place in a file', () => {
  // The elements that become another one, for they cannot stand on a storey by themselves.
  const changed = new Set(['IfcAnnotation', 'IfcSpace', 'IfcSpatialZone', 'IfcRoad', 'IfcRailway', 'IfcVoidingFeature']);
  const classes = new Set();
  for (const folder of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !['materials', 'properties'].includes(d.name))) {
    for (const one of readdirSync(new URL(`${folder.name}/`, root), { withFileTypes: true }).filter((d) => d.isDirectory())) {
      let text;
      try { text = readFileSync(new URL(`${folder.name}/${one.name}/family.ifcx`, root), 'utf8'); } catch { continue; }
      const found = /"system":"IFC 4\.3","code":"(Ifc\w+)"/.exec(text)?.[1];
      if (found) classes.add(found);
    }
  }
  assert.ok(classes.size > 80);
  for (const code of classes) if (!changed.has(code) && !code.endsWith('ProfileDef')) assert.equal(classFor({ classification: [{ system: 'IFC 4.3', code }] }).class, code);
});

test('the model as IFCX has the element on its storey, with its type', () => {
  for (const { solids, about } of made) {
    const { header, imports, data } = JSON.parse(modelIfcxOf(solids, look, about));
    assert.equal(header.ifcxVersion, 'ifcx_alpha');
    assert.ok(imports.length);
    const paths = new Set(data.map((n) => n.path));
    assert.equal(paths.size, data.length);
    for (const node of data) for (const child of [...Object.values(node.children ?? {}), ...Object.values(node.inherits ?? {})]) assert.ok(paths.has(child), child);
    const meshes = data.map((n) => n.attributes['usd::usdgeom::mesh']).filter(Boolean);
    assert.equal(meshes.length, solids.length);
    for (const { points, faceVertexIndices } of meshes) assert.ok(faceVertexIndices.every((i) => points[i]));
  }
});

test('text and numbers in the form IFC asks for', () => {
  assert.equal(said("Hoek 90°, 'los'"), "'Hoek 90\\X2\\00B0\\X0\\, ''los'''");
  assert.equal(said(''), '$');
  assert.match(guidOf('a'), /^[0-3][0-9A-Za-z_$]{21}$/);
  assert.notEqual(guidOf('a'), guidOf('b'));
});
