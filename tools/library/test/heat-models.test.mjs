import test from 'node:test';
import assert from 'node:assert/strict';
import { modelled } from '../details-heat.mjs';
import { loadLibrary } from '../build.mjs';
import { compose, heatOf } from '../src/detail.mjs';

const library = loadLibrary();
const families = new Map(library.families.map(({ family }) => [family.path, family]));
const details = new Map(library.details.map(({ detail }) => [detail.id, detail]));

test('every heat model gives a psi value that closes the balance', () => {
  for (const id of modelled) {
    const detail = details.get(id);
    assert.ok(detail?.heat?.fill, `${id} has no heat model`);
    const { L2D, balance, f, nta } = heatOf(detail, compose(detail, families), library.properties, { fine: 12, coarse: 80 });
    assert.ok(L2D > 0.2 && balance < 1e-4, `${id}: L2D ${L2D}, balance ${balance}`);
    assert.ok(f > 0.15 && f < 1 && Math.abs(nta.psi) < 1.4, `${id}: f ${f}, psi ${nta.psi}`);
  }
});

test('a detail without a psi value says why', () => {
  for (const [id, { heat, notes }] of details) if (!heat) assert.ok(notes.flat().some(({ text }) => /geen psi-waarde/i.test(text)), id);
});
