import test from 'node:test';
import assert from 'node:assert/strict';
import { tappeAcqua, prossimaTappa, arretrato, giornoDiScuola } from '../core/acqua.js';
import { impostazioniIniziali } from '../core/settings.js';
import { calcolaPromemoria } from '../core/reminders.js';

const imp = impostazioniIniziali();
imp.calendario = { 1: 'A', 2: null, 3: 'B', 4: null, 5: 'G', 6: null, 7: null };
const id = t => t.map(x => x.id).join();
const MAR = '2026-11-10', MER = '2026-11-11', DOM = '2026-11-15';
const acqua = (g, ora, fatti) => calcolaPromemoria(imp, { ora: new Date(`${g}T${ora}:00`), giorni: 1, fatti }).filter(x => x.categoria === 'acqua');

test('acqua: tappe diverse tra riposo, scuola e palestra', () => {
  assert.equal(id(tappeAcqua(imp, MAR)), 'scuola,pranzo,pomeriggio,sera,cena');
  assert.equal(id(tappeAcqua(imp, MER)), 'scuola,pranzo,palestra,cena');
  assert.equal(id(tappeAcqua(imp, DOM)), 'sveglia,mattina,pranzo,pomeriggio,sera,cena');
  assert.equal(id(tappeAcqua(imp, '2026-11-12')), 'scuola,pranzo,pomeriggio,sera,cena'); // avambracci a casa = riposo
  assert.equal(tappeAcqua(imp, MAR, { scuola: false })[0].id, 'sveglia');
});

test('acqua: la somma è sempre l\'obiettivo, in ordine di orario', () => {
  for (const ml of [1000, 1250, 2500, 3250, 5000]) for (const ora of ['10:00', '16:00', '19:00']) for (const scuola of [true, false]) for (const g of [MAR, MER, DOM]) {
    const t = tappeAcqua({ ...imp, obiettivi: { ...imp.obiettivi, acquaMl: ml }, palestra: { ora, perGiorno: {} } }, g, { scuola });
    assert.equal(t.reduce((s, x) => s + x.ml, 0), ml);
    assert.equal(t.at(-1).entro, ml);
    assert.deepEqual(t.map(x => x.ora), t.map(x => x.ora).sort());
  }
});

test('acqua: vacanze e scelta a mano', () => {
  assert.equal(giornoDiScuola(MAR), true);
  assert.equal(giornoDiScuola(DOM), false);
  assert.equal(giornoDiScuola('2026-12-28'), false);
  assert.equal(giornoDiScuola('2026-12-28', true), true);
});

test('acqua: avviso solo se sei indietro', () => {
  assert.deepEqual(acqua(MAR, '15:00', {}).map(x => x.tag.split(':')[2]), ['pomeriggio', 'sera', 'cena']);
  assert.deepEqual(acqua(MAR, '15:00', { acquaMl: { [MAR]: 1750 } }).map(x => x.tag.split(':')[2]), ['sera', 'cena']);
  assert.equal(acqua(MAR, '15:00', { acquaMl: { [MAR]: 2500 } }).length, 0);
  const p = acqua(MAR, '15:00', { acquaMl: { [MAR]: 1500 } })[0];
  assert.deepEqual(p.acqua, { giorno: MAR, ml: 250 });
  assert.match(p.testo, /Bevi 250 ml/);
});

test('acqua: prossima tappa', () => {
  const t = tappeAcqua(imp, MAR);
  assert.equal(prossimaTappa(t, 0).manca, 1000);
  assert.equal(prossimaTappa(t, 1100).id, 'pranzo');
  assert.equal(prossimaTappa(t, 1100).manca, 150);
  assert.equal(prossimaTappa(t, 2500), null);
});

test('acqua: senza piano restano i tuoi orari', () => {
  const x = structuredClone(imp); x.notifiche.acqua.piano = false;
  const p = calcolaPromemoria(x, { ora: new Date(`${MAR}T06:00:00`), giorni: 1 }).filter(y => y.categoria === 'acqua');
  assert.equal(p.length, 4);
});

test('acqua: in arretrato di più tappe dice quanto bere adesso, mai più di 500 ml', () => {
  const t = tappeAcqua(imp, DOM);
  assert.equal(arretrato(t, 0, '08:00'), null);
  assert.equal(arretrato(t, 0, '10:00'), null); // una sola tappa: si mostra quella
  assert.deepEqual(arretrato(t, 0, '18:30'), { atteso: 2250, ml: 500 });
  assert.deepEqual(arretrato(t, 1500, '18:30'), { atteso: 2250, ml: 500 });
  assert.equal(arretrato(t, 1750, '18:30'), null);
  assert.equal(arretrato(t, 2500, '22:00'), null);
});

test('promemoria: vacanze senza scuola, avambracci a casa come un riposo', () => {
  const tutti = (g, giorni = 1) => calcolaPromemoria(imp, { ora: new Date(`${g}T06:00:00`), giorni });
  const di = (l, tag) => l.find(x => x.tag.startsWith(tag));
  assert.equal(di(tutti('2026-12-28'), 'pasto-spuntino').titolo, 'Spuntino');
  assert.equal(di(tutti(MAR), 'pasto-spuntino').titolo, 'Spuntino a scuola');
  assert.equal(di(tutti('2026-12-28'), 'sonno'), undefined); // domani niente sveglia
  assert.ok(di(tutti('2027-01-06'), 'sonno')); // il 7 si torna a scuola
  assert.equal(di(tutti('2026-11-12'), 'pasto-pranzo').titolo, 'Pranzo'); // giovedì, avambracci
  assert.equal(di(tutti(MER), 'pasto-pranzo').titolo, 'Pranzo pre-allenamento');
});
