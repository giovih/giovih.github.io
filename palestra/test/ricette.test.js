import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valoriRicetta, ciboDaRicetta, listaSpesa } from '../core/ricette.js';

const ric = { id: 'r1', nome: 'Pasta e pollo', porzioni: 2, ingredienti: [
  { nome: 'Pasta', quantita: 200, unita: 'g', per100: { kcal: 350, prot: 12, carb: 72, grassi: 1.5 } },
  { nome: 'Petto di pollo', quantita: 200, unita: 'g', per100: { kcal: 100, prot: 23, carb: 0, grassi: 1 } },
  { nome: 'Sugo', quantita: 1, unita: 'porzione', kcal: 80, prot: 2, carb: 8, grassi: 4 },
] };

test('valori della ricetta per porzione', () => {
  const v = valoriRicetta(ric);
  assert.deepEqual(v.totale, { kcal: 980, prot: 72, carb: 152, grassi: 9 });
  assert.deepEqual(v.porzione, { kcal: 490, prot: 36, carb: 76, grassi: 4.5 });
  const c = ciboDaRicetta(ric);
  assert.equal(c.kcal, 490); assert.equal(c.fonte, 'ricetta'); assert.equal(c.rif, 'r1');
});

test('lista della spesa dai pasti pianificati', () => {
  const cibi = [
    { giorno: '2026-12-10', pianificato: true, fonte: 'ricetta', rif: 'r1', porzioni: 1, nome: 'Pasta e pollo' },
    { giorno: '2026-12-11', pianificato: true, fonte: 'ricetta', rif: 'r1', porzioni: 2, nome: 'Pasta e pollo' },
    { giorno: '2026-12-10', pianificato: true, fonte: 'db', nome: 'Pasta', quantita: 100, unita: 'g' },
    { giorno: '2026-12-10', pianificato: true, fonte: 'preset', nome: 'Uova e pane', descrizione: '3 uova, 2 fette di pane' },
    { giorno: '2026-12-08', pianificato: true, fonte: 'db', nome: 'Vecchio', quantita: 50, unita: 'g' }, // passato
    { giorno: '2026-12-10', fonte: 'db', nome: 'Già mangiato', quantita: 50, unita: 'g' }, // non pianificato
  ];
  const l = listaSpesa(cibi, [ric], '2026-12-09');
  const pasta = l.find(v => v.nome === 'Pasta');
  assert.equal(pasta.quantita, 100 + 300); // 100 g + 3 porzioni da 100 g
  assert.deepEqual(pasta.giorni, ['2026-12-10', '2026-12-11']);
  assert.equal(l.find(v => v.nome === 'Petto di pollo').quantita, 300);
  assert.ok(l.find(v => v.nome === '3 uova'));
  assert.ok(!l.some(v => v.nome === 'Vecchio' || v.nome === 'Già mangiato'));
});

import { PRESET } from '../core/foods.js';
test('spesa: i pasti del menu si aprono negli ingredienti e le quantità si sommano', () => {
  const p = PRESET.filter(x => x.pasto === 'pranzo' && x.nome.startsWith('Pasta'));
  const l = listaSpesa(p.map((x, i) => ({ ...x, giorno: `2026-12-2${i + 7 > 9 ? 9 : i + 7}`, pianificato: true })), [], '2026-12-26');
  assert.equal(l.find(x => x.nome === 'Pasta').quantita, p.reduce((t, x) => t + x.ingredienti.find(y => y[0] === 'Pasta')[1], 0));
  assert.equal(l.find(x => x.nome === 'Olio d\'oliva').unita, 'ml');
});
