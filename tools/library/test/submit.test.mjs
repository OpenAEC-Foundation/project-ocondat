// The request of a maker to have its products in the library.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MESSAGE, checkFile, messageOf, problemsOf } from '../site/submit/request.js';

const right = { company: 'Voorbeeld BV', site: '', person: 'A. Bouwer', email: 'a@example.org', products: 'Vloerluiken, 12 maten', link: 'https://example.org/modellen', rights: true, logo: false, files: [] };
const limits = { maxFiles: 2, maxFileSize: 1000, types: ['ifc', 'dwg'] };

test('a whole request has no problems, and each missing part is named', () => {
  assert.deepEqual(problemsOf(right), {});
  for (const [name, value, problem] of [['company', '', 'company'], ['person', '', 'person'], ['email', 'a@b', 'email'], ['products', 'luik', 'products'], ['link', '', 'models'], ['link', 'javascript:alert(1)', 'link'], ['site', 'voorbeeld', 'link'], ['rights', false, 'rights']]) {
    assert.deepEqual(problemsOf({ ...right, [name]: value }), { [name]: problem }, `${name} ${value}`);
  }
});

test('a file replaces the link', () => assert.deepEqual(problemsOf({ ...right, link: '', files: [{ name: 'luik.ifc', size: 10 }] }), {}));

test('the message fits the inbox', () => {
  assert.equal(problemsOf({ ...right, products: 'x'.repeat(MAX_MESSAGE) }).products, 'long');
  const text = messageOf({ ...right, logo: true, files: [{ name: 'luik.ifc' }] });
  for (const part of ['Voorbeeld BV', 'https://example.org/modellen', 'luik.ifc', 'Logo mag erbij: ja']) assert.ok(text.includes(part), part);
  assert.ok(!text.includes('a@example.org'), 'the address goes in its own field');
});

test('files are checked before they go', () => {
  const file = { name: 'Luik.IFC', size: 10 };
  assert.equal(checkFile(file, [], limits), null);
  assert.equal(checkFile(file, [file], limits), 'twice');
  assert.equal(checkFile({ name: 'luik.exe', size: 10 }, [], limits), 'type');
  assert.equal(checkFile({ name: 'luik', size: 10 }, [], limits), 'type');
  assert.equal(checkFile({ name: 'a.dwg', size: 0 }, [], limits), 'empty');
  assert.equal(checkFile({ name: 'a.dwg', size: 1001 }, [], limits), 'size');
  assert.equal(checkFile({ name: 'c.dwg', size: 1 }, [{ name: 'a.dwg', size: 1 }, { name: 'b.dwg', size: 1 }], limits), 'many');
});
