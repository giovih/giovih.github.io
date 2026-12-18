import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recuperoMuscoli, proposteMancanti, AGGIUNTE, FUORI_CASA, costoCibo, riepilogoCosti, chiavePrezzo, daCucinare,
  previsionePeso, riepilogoMisure, tabellaRipetizioni } from '../core/extra.js';

const ora = Date.parse('2026-12-18T18:00:00Z');
const sed = (id, fine, voci) => ({ id, data: fine, fine, voci });
const set = n => Array.from({ length: n }, () => ({ kg: 30, reps: 8, fatto: true }));

test('recupero: stanco, quasi, pronto', () => {
  const r = recuperoMuscoli([
    sed('a', '2026-12-18T10:00:00Z', [{ ex: 'Panca', gruppo: 'petto', sets: set(8) }]),
    sed('b', '2026-12-16T22:00:00Z', [{ ex: 'Squat', gruppo: 'quadricipiti', sets: set(4) }, { ex: 'Panca', gruppo: 'petto', sets: set(3) }]),
    sed('c', '2026-12-10T10:00:00Z', [{ ex: 'Curl', gruppo: 'bicipiti', sets: set(3) }]),
  ], ora);
  assert.equal(r.petto.stato, 'stanco');
  assert.equal(r.petto.servono, 72);
  assert.equal(r.quadricipiti.stato, 'quasi'); // 44 ore su 48
  assert.equal(r.bicipiti.stato, 'pronto');
  assert.equal(r.femorali, undefined);
});

test('mi mancano kcal: proposte vicine e senza emoji', () => {
  for (const m of [150, 300, 600, 900, 1400]) {
    const pr = proposteMancanti(m);
    assert.ok(pr.length >= 1, `nessuna proposta per ${m}`);
    for (const c of pr) { assert.ok(c.voci.length >= 1 && c.voci.length <= 3); }
    if (m <= 900) for (const c of pr) assert.ok(c.kcal >= m * 0.9 && c.kcal <= Math.max(m * 1.3, m + 150), `${m}: ${c.kcal}`);
  }
  assert.deepEqual(proposteMancanti(0), []);
  const tutti = [...AGGIUNTE, ...FUORI_CASA.flatMap(c => c.voci)];
  for (const x of tutti) {
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(x.nome));
    const k = x.prot * 4 + x.carb * 4 + x.grassi * 9;
    assert.ok(Math.abs(k - x.kcal) / x.kcal < 0.25, `${x.nome}: macro ${k} vs ${x.kcal}`);
  }
});

test('costi', () => {
  assert.equal(chiavePrezzo('Petto di pollo · 200 g'), 'petto-di-pollo');
  assert.equal(costoCibo({ quantita: 200 }, { euro: 10, grammi: 1000 }), 2);
  assert.equal(costoCibo({ porzioni: 2 }, { euro: 1.5, grammi: null }), 3);
  assert.equal(costoCibo({}, { euro: 10, grammi: 1000 }), null);
  const cibi = [
    { giorno: '2026-12-17', nome: 'Petto di pollo', quantita: 200, prot: 46 },
    { giorno: '2026-12-18', nome: 'Petto di pollo', quantita: 100, prot: 23 },
    { giorno: '2026-12-18', nome: 'Banana', quantita: 120, prot: 1 },
    { giorno: '2026-12-25', nome: 'Pasta', quantita: 100, pianificato: true },
  ];
  const r = riepilogoCosti(cibi, { 'petto-di-pollo': { euro: 10, grammi: 1000 } }, '2026-12-18');
  assert.equal(r.alimenti[0].nome, 'Petto di pollo');
  assert.equal(r.alimenti.length, 2);
  assert.ok(Math.abs(r.perGiorno - 1.5) < 1e-9);
  assert.ok(Math.abs(r.alimenti[0].euroPer10gProt - (3 / 69) * 10) < 1e-9);
});

test('cucinare in anticipo', () => {
  const ricette = [{ id: 'r1', nome: 'Pollo e riso', porzioni: 2, ingredienti: [{ nome: 'Petto di pollo', quantita: 300, unita: 'g' }, { nome: 'Riso', quantita: 160, unita: 'g' }, { nome: 'Olio', quantita: 20, unita: 'g' }] }];
  const cibi = [
    { giorno: '2026-12-19', pianificato: true, fonte: 'ricetta', rif: 'r1', porzioni: 1, nome: 'Pollo e riso' },
    { giorno: '2026-12-20', pianificato: true, fonte: 'ricetta', rif: 'r1', porzioni: 1, nome: 'Pollo e riso' },
    { giorno: '2026-12-20', pianificato: true, nome: 'Pasta', quantita: 120, unita: 'g' },
    { giorno: '2026-12-30', pianificato: true, nome: 'Riso', quantita: 100, unita: 'g' },
  ];
  const r = daCucinare(cibi, ricette, '2026-12-18');
  assert.equal(r.ricette[0].porzioni, 2);
  const nomi = r.cuocere.map(x => x.nome);
  assert.ok(nomi.includes('Petto di pollo') && nomi.includes('Riso') && nomi.includes('Pasta'));
  assert.ok(!nomi.includes('Olio'));
  assert.equal(r.cuocere.find(x => x.nome === 'Riso').quantita, 160);
});

test('previsione del peso', () => {
  const pesi = [{ giorno: '2026-11-20', kg: 56 }, { giorno: '2026-11-27', kg: 56.3 }, { giorno: '2026-12-04', kg: 56.6 }, { giorno: '2026-12-11', kg: 56.9 }, { giorno: '2026-12-18', kg: 57.2 }];
  const p = previsionePeso(pesi, '2026-12-18', 60);
  assert.ok(Math.abs(p.ritmo - 0.3) < 0.01);
  assert.ok(p.sale);
  assert.ok(p.tra1m > 58 && p.tra1m < 58.7);
  assert.ok(p.traguardo.giorno > '2027-02-01' && p.traguardo.giorno < '2027-04-01');
  const fermo = previsionePeso([{ giorno: '2026-12-01', kg: 57 }, { giorno: '2026-12-18', kg: 57 }], '2026-12-18', 60);
  assert.equal(fermo.sale, false);
  assert.equal(fermo.traguardo.giorno, null);
  assert.equal(previsionePeso([{ giorno: '2026-12-18', kg: 57 }], '2026-12-18'), null);
});

test('misure e tabella ripetizioni', () => {
  const r = riepilogoMisure([{ giorno: '2026-12-18', braccio: 30.5, vita: 70 }, { giorno: '2026-11-18', braccio: 29 }]);
  assert.equal(r.braccio.ultimo, 30.5);
  assert.equal(r.braccio.diff, 1.5);
  assert.equal(r.vita.diff, 0);
  assert.equal(r.petto, undefined);
  const t = tabellaRipetizioni(100);
  assert.equal(t[0].kg, 100);
  assert.ok(t.find(x => x.reps === 10).kg === 75);
  assert.deepEqual(tabellaRipetizioni(0), []);
});
