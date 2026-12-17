import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggerisci, storico, statistiche, recordPersonali, recordBattuti, tipoRecord, confronto } from '../core/progression.js';
import { misuraDi, misuraVoce, rigaNuova } from '../core/scheda.js';
import { fmtSerie, fmtSetsReps } from '../core/format.js';

const seduta = (id, data, voci) => ({ id, data, fine: data, voci });
const voce = (ex, sets, misura) => ({ ex, ...(misura ? { misura } : {}), pulita: true, sets: sets.map(([kg, reps]) => ({ kg, reps, fatto: true })) });

test('misura: catalogo, scelta personale e dati vecchi', () => {
  assert.equal(misuraDi('Plank'), 'sec');
  assert.equal(misuraDi('Panca piana'), 'reps');
  assert.equal(misuraDi('Panca piana', [{ nome: 'Panca piana', misura: 'sec' }]), 'sec');
  assert.equal(misuraDi('Plank', [{ nome: 'Plank', misura: 'reps' }]), 'reps');
  assert.equal(misuraVoce({ ex: 'Plank' }), 'reps'); // voce vecchia senza campo: resta a ripetizioni
  assert.deepEqual([rigaNuova('sec').min, rigaNuova('sec').max, rigaNuova('sec').misura], [20, 40, 'sec']);
});

test('progressione a secondi: +5 secondi, messaggi in secondi', () => {
  const riga = { serie: 3, min: 20, max: 40, misura: 'sec' };
  const primo = suggerisci(riga, [], 'cl');
  assert.match(primo.msg, /secondi/);
  const hist = [{ data: '2026-12-10', sets: [{ kg: 0, reps: 25 }, { kg: 0, reps: 25 }, { kg: 0, reps: 20 }], pulita: true }];
  const s = suggerisci(riga, hist, 'cl');
  assert.deepEqual(s.reps, [30, 30, 25]);
  assert.match(s.msg, /\+5 secondi/);
  const max = suggerisci(riga, [{ data: 'x', sets: [{ kg: 0, reps: 40 }, { kg: 0, reps: 40 }, { kg: 0, reps: 45 }], pulita: true }], 'cl');
  assert.equal(max.tipo, 'sali');
});

test('storico separato per misura, niente volume né 1RM per i secondi', () => {
  const vecchia = seduta('a', '2026-11-01T10:00:00Z', [voce('Plank', [[0, 12]])]); // segnato a ripetizioni
  const nuova = seduta('b', '2026-12-01T10:00:00Z', [voce('Plank', [[0, 45], [0, 40]], 'sec'), voce('Panca piana', [[40, 8]])]);
  assert.equal(storico([vecchia, nuova], 'Plank', 'sec').length, 1);
  assert.equal(storico([vecchia, nuova], 'Plank', 'reps').length, 1);
  const st = statistiche(nuova);
  assert.equal(st.serie, 3);
  assert.equal(st.volume, 320);
  assert.equal(st.ripetizioni, 8);
  const rec = recordPersonali([vecchia, nuova]).get('Plank');
  assert.equal(rec.misura, 'sec');
  assert.equal(rec.reps.reps, 45);
  assert.equal(rec.forza, null);
  assert.equal(tipoRecord(rec, { kg: 0, reps: 50 }), 'reps');
  const dopo = seduta('c', '2026-12-08T10:00:00Z', [voce('Plank', [[0, 50]], 'sec')]);
  const battuti = recordBattuti([vecchia, nuova, dopo], dopo);
  assert.equal(battuti.length, 1);
  assert.equal(battuti[0].misura, 'sec');
});

test('testi in secondi', () => {
  assert.equal(fmtSerie({ kg: 0, reps: 30 }, 'sec'), '30 s');
  assert.equal(fmtSerie({ kg: 5, reps: 30 }, 'sec'), '5 kg × 30 s');
  assert.equal(fmtSerie({ kg: 40, reps: 8 }), '40 × 8');
  assert.equal(fmtSetsReps(3, 20, 40, 'sec'), '3 × 20-40 s');
  assert.match(confronto([{ kg: 0, reps: 40 }], [{ kg: 0, reps: 30 }], 'sec').testo, /\+10 secondi/);
});
