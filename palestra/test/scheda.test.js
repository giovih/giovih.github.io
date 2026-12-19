// Allenamento flessibile: schede create da te, superserie dopo spostamenti, allenamenti liberi nello storico.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizzaImpostazioni, sedutaDelGiorno } from '../core/settings.js';
import { SCHEDE, ordineSchede, schedeArchivio, sistemaSuperserie, CALENDARIO_BASE, SEDUTE_ATTIVE, trovaEsercizio, gruppoDi, attrezzoDi, GRUPPI } from '../core/scheda.js';
import { storico, recordPersonali, statistiche } from '../core/progression.js';

const mia = { nome: 'Petto e braccia', sotto: 'Scheda tua', tono: 'teal', mia: true, righe: [{ ex: 'Panca piana', serie: 3, min: 8, max: 12, recMin: 90, recMax: 90, ss: null, drop: false }] };

test('le schede create da te restano nelle impostazioni, quelle fisse non cambiano', () => {
  const imp = normalizzaImpostazioni({ schede: { M1: mia, A: { righe: [{ ex: 'Squat', serie: 2, min: 5, max: 5 }] } }, calendario: { 2: 'M1' } });
  assert.equal(imp.schede.M1.nome, 'Petto e braccia');
  assert.equal(imp.schede.M1.mia, true);
  assert.equal(imp.calendario[2], 'M1');
  assert.equal(imp.schede.A.righe[0].ex, 'Squat');
  assert.equal(imp.schede.A.nome, SCHEDE.A.nome);
  assert.deepEqual(ordineSchede(imp), ['L3', 'M3', 'V3', 'S3', 'F', 'M1']);
});

test('una scheda senza "mia", vuota o rotta viene ignorata', () => {
  const imp = normalizzaImpostazioni({ schede: { X: { nome: 'x', righe: [{ ex: 'Squat' }] }, M2: { mia: true, righe: [] }, M9: 'rotta' }, calendario: { 1: 'X' } });
  assert.equal(imp.schede.X, undefined);
  assert.equal(imp.schede.M2, undefined);
  assert.equal(imp.schede.M9, undefined);
  assert.equal(imp.calendario[1], null);
});

test('impostazioni vecchie (senza schede tue): la Scheda 3 attiva, la Scheda 2 in archivio', () => {
  const imp = normalizzaImpostazioni({});
  assert.deepEqual(ordineSchede(imp), ['L3', 'M3', 'V3', 'S3', 'F']);
  assert.deepEqual(schedeArchivio(imp), ['A', 'B', 'G', 'C']);
});

test('Scheda 3: le impostazioni salvate prima tengono le schede vecchie con le tue modifiche, in archivio', () => {
  const vecchie = { calendario: { 1: 'A', 2: null, 3: 'B', 4: null, 5: 'G', 6: 'C', 7: null }, schede: { C: { righe: [{ ex: 'Panca presa stretta', serie: 3, min: 8, max: 12, recMin: 120, recMax: 120 }] } } };
  const imp = normalizzaImpostazioni(vecchie);
  assert.equal(imp.schede.C.archivio, true);
  assert.equal(imp.schede.C.righe[0].ex, 'Panca presa stretta');
  assert.equal(imp.calendario[6], 'C'); // il calendario lo cambia il passaggio (una volta sola), non la normalizzazione
  assert.ok(imp.schede.S3 && imp.schede.L3 && imp.schede.M3 && imp.schede.V3);
});

test('Scheda 3: calendario, recuperi e serie come sul foglio', () => {
  assert.deepEqual(CALENDARIO_BASE, { 1: 'L3', 2: null, 3: 'M3', 4: null, 5: 'V3', 6: 'S3', 7: null });
  const imp = normalizzaImpostazioni({});
  assert.equal(sedutaDelGiorno(imp, 4), 'F'); // avambracci a casa il giovedì
  const s3 = SCHEDE.S3.righe;
  assert.equal(s3.length, 8);
  assert.deepEqual([s3[0].ex, s3[0].serie, s3[0].min, s3[0].max, s3[0].recMin, s3[0].recMax], ['Lat machine presa stretta', 3, 10, 12, 90, 90]);
  assert.deepEqual([s3[4].serie, s3[4].min, s3[4].max], [4, 15, 15]);
  const l3 = SCHEDE.L3.righe;
  assert.equal(l3[0].ex, 'Pulldown alla macchina (due maniglie)');
  assert.deepEqual([l3[1].recMin, l3[1].recMax], [120, 180]);
  assert.deepEqual([SCHEDE.V3.righe[0].recMin, SCHEDE.V3.righe[0].recMax], [180, 180]);
  assert.deepEqual([SCHEDE.V3.righe[5].ex, SCHEDE.V3.righe[5].min, SCHEDE.V3.righe[5].max], ['Crunch ai cavi', 12, 12]);
  // niente superserie né drop: si fanno normali
  for (const c of SEDUTE_ATTIVE) for (const r of SCHEDE[c].righe) { assert.equal(r.ss, null); assert.equal(r.drop, false); }
});

test('Scheda 3: ogni esercizio è nel catalogo con il suo muscolo; manubri e macchine giusti', () => {
  for (const c of SEDUTE_ATTIVE) for (const r of SCHEDE[c].righe) {
    const e = trovaEsercizio(r.ex);
    assert.ok(e, r.ex);
    assert.ok(GRUPPI[e.gruppo], r.ex);
  }
  assert.equal(gruppoDi('Pullover ai cavi (braccia dritte)'), 'schiena');
  assert.equal(attrezzoDi('Pullover ai cavi (braccia dritte)'), 'cav');
  assert.equal(attrezzoDi('Panca inclinata manubri'), 'man');
  assert.equal(attrezzoDi('Pulldown alla macchina (due maniglie)'), 'mac');
  assert.equal(gruppoDi('Alzate posteriori (reverse pec deck)'), 'post');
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
