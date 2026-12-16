import { test } from 'node:test';
import assert from 'node:assert/strict';
import { votoMassa } from '../core/voto.js';

const v = x => votoMassa(x).voto;

test('voti sensati per alimenti tipici', () => {
  assert.ok(v({ kcal: 110, prot: 23, carb: 0, grassi: 1.5 }) >= 7, 'pollo');
  assert.ok(v({ kcal: 370, prot: 13, carb: 60, grassi: 7, zuccheri: 1, fibre: 10 }) >= 7, 'avena');
  assert.ok(v({ kcal: 355, prot: 12.5, carb: 72, grassi: 1.5, zuccheri: 3 }) >= 6, 'pasta');
  assert.ok(v({ kcal: 42, prot: 0, carb: 10.6, grassi: 0, zuccheri: 10.6, nova: 4, unita: 'ml' }) <= 3, 'bibita');
  assert.ok(v({ kcal: 539, prot: 6.3, carb: 57.5, grassi: 30.9, zuccheri: 56.3, saturi: 10.6, nova: 4 }) <= 4, 'crema spalmabile');
});

test('voto sempre tra 1 e 10, null senza calorie', () => {
  assert.equal(votoMassa({ kcal: 0 }), null);
  assert.equal(v({ kcal: 380, prot: 80, carb: 5, grassi: 5 }) <= 10, true);
  assert.equal(v({ kcal: 900, prot: 0, carb: 0, grassi: 100, saturi: 60, sale: 5, nova: 4 }) >= 1, true);
});

test('mai consigli di mangiare meno', () => {
  for (const x of [{ kcal: 42, prot: 0, carb: 10, grassi: 0, zuccheri: 10, unita: 'ml' }, { kcal: 539, prot: 6, carb: 57, grassi: 31, zuccheri: 56 }]) {
    assert.doesNotMatch(votoMassa(x).consiglio, /meno|evita|dimagr|limita/i);
  }
});
