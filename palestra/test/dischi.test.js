import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcolaDischi, raggruppa } from '../core/dischi.js';

test('dischi per lato con bilanciere da 20', () => {
  assert.deepEqual(calcolaDischi(60).perLato, [20]);
  assert.deepEqual(calcolaDischi(72.5).perLato, [25, 1.25]);
  assert.deepEqual(calcolaDischi(100).perLato, [25, 15]);
  const r = calcolaDischi(42.5);
  assert.deepEqual(r.perLato, [10, 1.25]);
  assert.equal(r.caricato, 42.5);
  assert.ok(r.esatto);
});

test('solo bilanciere o meno', () => {
  assert.deepEqual(calcolaDischi(20).perLato, []);
  assert.ok(calcolaDischi(20).esatto);
  assert.ok(calcolaDischi(15).sotto);
  assert.ok(calcolaDischi(0).sotto);
  assert.ok(calcolaDischi('ciao').sotto);
});

test('peso non preciso: arriva al più vicino sotto', () => {
  const r = calcolaDischi(61);
  assert.equal(r.caricato, 60);
  assert.equal(r.esatto, false);
  const s = calcolaDischi(50, 20, [20, 10]);
  assert.deepEqual(s.perLato, [10]);
  assert.equal(s.caricato, 40);
});

test('altro bilanciere e raggruppamento', () => {
  assert.deepEqual(calcolaDischi(35, 15).perLato, [10]);
  assert.deepEqual(raggruppa([20, 20, 5, 1.25]), [{ kg: 20, n: 2 }, { kg: 5, n: 1 }, { kg: 1.25, n: 1 }]);
});
