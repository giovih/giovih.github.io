// Test dei record personali.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordPersonali, tipoRecord, recordBattuti, forzaStimata } from '../core/progression.js';

const seduta = (id, data, voci, extra = {}) => ({ id, data, fine: data, voci: voci.map(([ex, sets]) => ({ ex, sets: sets.map(([kg, reps]) => ({ kg, reps, fatto: true })) })), ...extra });

const hevy = seduta('riferimento-hevy', '2026-10-20T10:00:00Z', [['Panca piana', [[50, 6], [45, 8]]], ['Trazioni', [[0, 6]]]], { riferimento: true });
const s1 = seduta('s1', '2026-11-23T16:00:00Z', [['Panca piana', [[40, 10], [40, 10]]], ['Trazioni', [[0, 7]]]]);
const s2 = seduta('s2', '2026-11-30T16:00:00Z', [['Panca piana', [[45, 10]]], ['Trazioni', [[0, 9]]], ['Curl', [[12, 10]]]]);

test('record da tutto lo storico, compreso Hevy', () => {
  const r = recordPersonali([s2, hevy, s1]);
  const panca = r.get('Panca piana');
  assert.deepEqual([panca.peso.kg, panca.peso.reps], [50, 6]);
  assert.equal(panca.peso.data, hevy.data);
  // 45 × 10 → 60 di 1RM stimato, meglio di 50 × 6 (60) ? 45*(1+10/30)=60, 50*(1+6/30)=60: a parità resta il primo
  assert.equal(panca.forza.e1rm, 60);
  assert.equal(panca.sedute, 3);
  assert.equal(r.get('Trazioni').reps.reps, 9);
  assert.equal(r.get('Curl').forza.e1rm, 16);
});

test('tipo di record di una serie', () => {
  const rec = recordPersonali([hevy]).get('Panca piana');
  assert.equal(tipoRecord(rec, { kg: 52.5, reps: 3 }), 'peso');
  assert.equal(tipoRecord(rec, { kg: 50, reps: 7 }), 'peso');
  assert.equal(tipoRecord(rec, { kg: 47.5, reps: 10 }), 'forza');
  assert.equal(tipoRecord(rec, { kg: 40, reps: 10 }), null);
  assert.equal(tipoRecord(null, { kg: 100, reps: 1 }), null); // prima volta
  const traz = recordPersonali([hevy]).get('Trazioni');
  assert.equal(tipoRecord(traz, { kg: 0, reps: 8 }), 'reps');
  assert.equal(tipoRecord(traz, { kg: 0, reps: 5 }), null);
});

test('record battuti in una seduta', () => {
  const r = recordBattuti([hevy, s1, s2], s2);
  assert.deepEqual(r.map(x => [x.ex, x.tipo]), [['Trazioni', 'reps']]); // panca 45×10 = 60 non supera 60
  const s3 = seduta('s3', '2026-12-07T16:00:00Z', [['Panca piana', [[47.5, 10]]], ['Curl', [[12, 9]]]]);
  const r3 = recordBattuti([hevy, s1, s2, s3], s3);
  assert.deepEqual(r3.map(x => [x.ex, x.tipo, x.e1rm]), [['Panca piana', 'forza', Math.round(forzaStimata(47.5, 10) * 10) / 10]]);
});
