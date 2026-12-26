// Riepilogo e consigli quando il peso cambia tra le serie, e intervallo di ripetizioni dell'esercizio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggerisci, confronto, pesoLavoro, descriviSerie } from '../core/progression.js';
import { rigaPropria, recuperoDi } from '../core/scheda.js';
import { normalizzaImpostazioni } from '../core/settings.js';

const h = sets => ({ data: '2026-12-19', sets: sets.map(([kg, reps]) => ({ kg, reps })), pulita: true });

test('peso di lavoro: quello della maggior parte delle serie (a parità il più alto)', () => {
  assert.equal(pesoLavoro([{ kg: 40, reps: 8 }, { kg: 45, reps: 10 }, { kg: 45, reps: 9 }]), 45);
  assert.equal(pesoLavoro([{ kg: 40, reps: 8 }, { kg: 45, reps: 10 }]), 45);
  assert.equal(pesoLavoro([{ kg: 40, reps: 8 }, { kg: 40, reps: 8 }, { kg: 45, reps: 6 }]), 40);
  assert.equal(pesoLavoro([]), 0);
});

test('riepilogo: ogni serie con il suo peso vero', () => {
  const oggi = [{ kg: 40, reps: 8 }, { kg: 45, reps: 10 }, { kg: 45, reps: 9 }];
  assert.equal(descriviSerie(oggi), '40 kg × 8, 45 kg × 10, 45 kg × 9');
  assert.equal(confronto(oggi, null).testo, 'Prima volta: 40 kg × 8, 45 kg × 10, 45 kg × 9');
  assert.equal(descriviSerie([{ kg: 45, reps: 10 }, { kg: 45, reps: 9 }]), '45 kg × 10/9');
});

test('lat machine presa stretta 40×8, 45×10, 45×9: la prossima volta 45 kg, non 40', () => {
  const riga = { serie: 3, min: 10, max: 12 };
  const s = suggerisci(riga, [h([[40, 8], [45, 10], [45, 9]])], 'cav');
  assert.equal(s.kg, 45);
  assert.equal(s.tipo, 'aggiungi');
  assert.ok(s.reps.every(r => r >= 10 && r <= 12));
});

test('military press manubri 8-10: 8/8/8 non fa salire di peso, 10/10/10 sì (+1 kg)', () => {
  const riga = { serie: 3, min: 8, max: 10 };
  const a = suggerisci(riga, [h([[10, 8], [10, 8], [10, 8]])], 'man');
  assert.equal(a.kg, 10);
  assert.deepEqual(a.reps, [9, 9, 9]);
  const b = suggerisci(riga, [h([[10, 10], [10, 10], [10, 10]])], 'man');
  assert.equal(b.tipo, 'sali');
  assert.equal(b.kg, 11);
  assert.deepEqual(b.reps, [8, 8, 8]);
});

test('intervallo dell\'esercizio: si prende dalla sua scheda, anche se ha sostituito un altro', () => {
  const imp = normalizzaImpostazioni({});
  const r = rigaPropria(imp, 'Military press manubri', 'reps', 'S3'); // in S3 c'è il bilanciere 6-8: si usa la riga della scheda attiva (M4)
  assert.deepEqual([r.min, r.max], [6, 10]);
  assert.equal(rigaPropria(imp, 'Esercizio che non esiste'), null);
});

test('recupero: scheda, uguale per tutti, scelto per l\'esercizio, scelto nella riga', () => {
  const riga = { ex: 'Curl EZ', recMin: 90, recMax: 90 };
  assert.deepEqual(recuperoDi(riga, {}), { recMin: 90, recMax: 90 });
  assert.deepEqual(recuperoDi(riga, { recuperoBase: 120 }), { recMin: 120, recMax: 120 });
  assert.deepEqual(recuperoDi(riga, { recuperoBase: 120, recuperi: { 'Curl EZ': 75 } }), { recMin: 75, recMax: 75 });
  assert.deepEqual(recuperoDi({ ...riga, recMin: 60, recMax: 60, recMio: true }, { recuperoBase: 120, recuperi: { 'Curl EZ': 75 } }), { recMin: 60, recMax: 60 });
  const imp = normalizzaImpostazioni({ recuperi: { 'Curl EZ': 'x', Squat: 150 }, recuperoBase: 0 });
  assert.deepEqual(imp.recuperi, { Squat: 150 });
  assert.equal(imp.recuperoBase, null);
});

test('confronti a parità di serie: 3 serie di oggi contro le 4 di prima', () => {
  const alz = { serie: 3, min: 12, max: 20 };
  const oggi = h([[6, 17], [6, 15], [6, 16]]), prima = h([[6, 15], [6, 15], [6, 8], [6, 15]]);
  assert.match(confronto(oggi.sets, prima.sets).testo, /\+10 ripetizioni$/);
  assert.equal(suggerisci(alz, [oggi, prima, prima], 'man').tipo, 'aggiungi'); // non "fermo"
  assert.equal(suggerisci(alz, [prima, prima, prima], 'man').tipo, 'fermo');
  assert.match(confronto(h([[45, 7], [45, 8], [45, 8]]).sets, h([[40, 8], [45, 10], [45, 9]]).sets).testo, /−4 ripetizioni$/);
});

test('una serie più pesante non blocca la salita di peso', () => {
  const rem = { serie: 4, min: 8, max: 12 };
  const s = suggerisci(rem, [h([[35, 12], [40, 7], [35, 12], [35, 12]])], 'cav');
  assert.deepEqual([s.kg, s.tipo], [37.5, 'sali']);
  assert.equal(suggerisci(rem, [h([[35, 12], [40, 4], [35, 12], [35, 12]])], 'cav').tipo, 'aggiungi');
});

test('una serie più pesante non abbassa le ripetizioni proposte', () => {
  const s = suggerisci({ serie: 4, min: 6, max: 10 }, [h([[10, 9], [12, 6], [10, 8], [10, 7]])], 'man');
  assert.deepEqual([s.kg, s.reps], [10, [10, 8, 9, 8]]);
});
