// Unire i dati del sito a quelli dell'app: niente cancellazioni, niente doppioni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pianoUnione, firmaSessione, sessioniDoppie } from '../core/unisci.js';

const ses = (id, data, sets, extra = {}) => ({ kind: 'sessione', id, updated: 10, data: {
  data, fine: data, codice: 'S3', nome: 'Schiena + petto + spalle',
  voci: [{ ex: 'Lat machine presa stretta', sets: sets.map(([kg, reps]) => ({ kg, reps, fatto: true })) }], ...extra } });
const cibo = (id, nome) => ({ kind: 'cibo', id, updated: 5, data: { giorno: '2026-12-19', pasto: 'pranzo', nome, kcal: 100, quantita: 120 } });

test('l\'allenamento fatto solo sul sito si aggiunge; le impostazioni restano quelle di qui', () => {
  const app = [ses('a1', '2026-12-17T16:00:00Z', [[40, 10]]), { kind: 'impostazioni', id: 'impostazioni', updated: 3, data: { x: 1 } }];
  const sito = [ses('s1', '2026-12-19T15:00:00Z', [[40, 8], [45, 10], [45, 9]]), { kind: 'impostazioni', id: 'impostazioni', updated: 99, data: { x: 2 } }];
  const p = pianoUnione(app, sito);
  assert.deepEqual(p.prendi.map(r => r.id), ['s1']);
  assert.equal(p.allenamenti, 1);
  assert.equal(p.saltati.impostazioni, 1);
});

test('importare due volte non duplica niente', () => {
  const sito = [ses('s1', '2026-12-19T15:00:00Z', [[45, 10]]), cibo('c1', 'Riso')];
  const dopo = [...sito.map(r => ({ ...r, updated: 50 }))]; // già importati (aggiornati qui)
  const p = pianoUnione(dopo, sito);
  assert.equal(p.prendi.length, 0);
  assert.equal(p.saltati.gia, 2);
});

test('lo stesso allenamento con un id diverso (registrato in tutti e due) non si duplica', () => {
  const app = [ses('a9', '2026-12-19T15:30:00Z', [[40, 8], [45, 10], [45, 9]])];
  const sito = [ses('s1', '2026-12-19T15:00:00Z', [[40, 8], [45, 10], [45, 9]])];
  const p = pianoUnione(app, sito);
  assert.equal(p.prendi.length, 0);
  assert.equal(p.saltati.doppioni, 1);
});

test('allenamenti aperti, cancellati o già cancellati qui non si portano', () => {
  const aperto = ses('s2', '2026-12-19T15:00:00Z', [[45, 10]]); aperto.data.fine = null;
  const p = pianoUnione([{ kind: 'sessione', id: 's3', deleted: true, updated: 9, data: null }],
    [aperto, { ...ses('s3', '2026-12-18T15:00:00Z', [[1, 1]]), updated: 99 }, { kind: 'peso', id: 'x', deleted: true, data: null }]);
  assert.equal(p.prendi.length, 0);
  assert.equal(p.saltati.aperti, 1);
});

test('due cibi uguali nello stesso pasto restano due (non diventano quattro)', () => {
  const app = [cibo('a', 'Banana'), cibo('b', 'Banana')];
  const sito = [cibo('x', 'Banana'), cibo('y', 'Banana'), cibo('z', 'Banana')];
  const p = pianoUnione(app, sito);
  assert.deepEqual(p.prendi.map(r => r.id), ['z']);
});

test('peso dello stesso giorno: vince il più recente', () => {
  const p = pianoUnione([{ kind: 'peso', id: '2026-12-19', updated: 5, data: { kg: 57 } }], [{ kind: 'peso', id: '2026-12-19', updated: 8, data: { kg: 57.2 } }]);
  assert.equal(p.prendi[0].data.kg, 57.2);
});

test('doppioni dopo il collegamento: resta quello con l\'id più piccolo', () => {
  const a = { id: 'b-sito', ...ses('', '2026-12-19T15:00:00Z', [[45, 10]]).data };
  const b = { id: 'a-app', ...ses('', '2026-12-19T16:00:00Z', [[45, 10]]).data };
  const c = { id: 'c', ...ses('', '2026-12-19T16:00:00Z', [[50, 10]]).data };
  assert.deepEqual(sessioniDoppie([a, b, c]), ['b-sito']);
  assert.equal(firmaSessione({ ...a, riferimento: true }), null);
  assert.equal(firmaSessione({ ...a, voci: [{ ex: 'x', sets: [{ kg: 1, reps: 1, fatto: false }] }] }), null);
});
