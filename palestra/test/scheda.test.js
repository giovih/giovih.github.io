// Allenamento flessibile: schede create da te, superserie dopo spostamenti, allenamenti liberi nello storico.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizzaImpostazioni } from '../core/settings.js';
import { SCHEDE, ordineSchede, sistemaSuperserie } from '../core/scheda.js';
import { storico, recordPersonali, statistiche } from '../core/progression.js';

const mia = { nome: 'Petto e braccia', sotto: 'Scheda tua', tono: 'teal', mia: true, righe: [{ ex: 'Panca piana', serie: 3, min: 8, max: 12, recMin: 90, recMax: 90, ss: null, drop: false }] };

test('le schede create da te restano nelle impostazioni, quelle fisse non cambiano', () => {
  const imp = normalizzaImpostazioni({ schede: { M1: mia, A: { righe: [{ ex: 'Squat', serie: 2, min: 5, max: 5 }] } }, calendario: { 2: 'M1' } });
  assert.equal(imp.schede.M1.nome, 'Petto e braccia');
  assert.equal(imp.schede.M1.mia, true);
  assert.equal(imp.calendario[2], 'M1');
  assert.equal(imp.schede.A.righe[0].ex, 'Squat');
  assert.equal(imp.schede.A.nome, SCHEDE.A.nome);
  assert.deepEqual(ordineSchede(imp), ['A', 'B', 'G', 'C', 'F', 'M1']);
});

test('una scheda senza "mia", vuota o rotta viene ignorata', () => {
  const imp = normalizzaImpostazioni({ schede: { X: { nome: 'x', righe: [{ ex: 'Squat' }] }, M2: { mia: true, righe: [] }, M3: 'rotta' }, calendario: { 1: 'X' } });
  assert.equal(imp.schede.X, undefined);
  assert.equal(imp.schede.M2, undefined);
  assert.equal(imp.schede.M3, undefined);
  assert.equal(imp.calendario[1], null);
});

test('impostazioni vecchie (senza schede tue): uguali a prima', () => {
  const imp = normalizzaImpostazioni({});
  assert.deepEqual(ordineSchede(imp), ['A', 'B', 'G', 'C', 'F']);
});

test('superserie: restano solo tra esercizi vicini', () => {
  const r = sistemaSuperserie([{ ex: 'a', ss: 1 }, { ex: 'b', ss: 1 }, { ex: 'c', ss: 2 }, { ex: 'd', ss: null }, { ex: 'e', ss: 2 }]);
  assert.deepEqual(r.map(x => x.ss), [1, 1, null, null, null]);
});

test('un allenamento libero (senza scheda) conta per storico, record e statistiche', () => {
  const vecchia = { id: 'v', data: '2026-12-01T16:00:00Z', fine: '2026-12-01T17:00:00Z', codice: 'A', voci: [{ ex: 'Panca piana', eq: 'bil', sets: [{ kg: 50, reps: 8, fatto: true }] }] };
  const libera = { id: 'l', data: '2026-12-08T16:00:00Z', fine: '2026-12-08T17:00:00Z', codice: null, libero: true, nome: 'Allenamento libero',
    voci: [{ ex: 'Panca piana', eq: 'bil', sets: [{ kg: 55, reps: 8, fatto: true }] }] };
  const st = storico([libera, vecchia], 'Panca piana');
  assert.equal(st.length, 2);
  assert.equal(recordPersonali([vecchia, libera]).get('Panca piana').peso.kg, 55);
  assert.equal(statistiche(libera).serie, 1);
});
