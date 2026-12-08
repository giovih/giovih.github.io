// Test di "Cosa mangio?" e dell'idea di colazione nelle notifiche.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daRispostaAI, IDEE, scala, proponi, capisci, obiettivoIdea, mangiatiDiRecente, ideaColazioneId, testoIdeaColazione } from '../core/suggerimenti.js';
import { ALIMENTI, obiettivoPasto } from '../core/foods.js';
import { calcolaPromemoria } from '../core/reminders.js';
import { impostazioniIniziali } from '../core/settings.js';
import { addDaysIso } from '../core/dates.js';

const OB = { kcalMin: 3000, kcalMax: 3300, proteine: 120 };
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('ogni idea usa alimenti che esistono', () => {
  const ids = new Set(ALIMENTI.map(a => a.id));
  for (const i of IDEE) for (const v of i.voci) assert.ok(ids.has(v.id), `${i.id}: ${v.id}`);
  for (const i of IDEE) assert.ok(!EMOJI.test(i.nome));
});

test('le porzioni si adattano alle kcal e i valori tornano', () => {
  const p = IDEE.find(i => i.id === 'c-porridge');
  const piccolo = scala(p, 500), grande = scala(p, 900);
  assert.ok(grande.tot.kcal > piccolo.tot.kcal + 250);
  for (const sc of [piccolo, grande]) {
    const somma = sc.voci.reduce((s, v) => s + v.kcal, 0);
    assert.ok(Math.abs(somma - sc.tot.kcal) <= 1);
    for (const v of sc.voci) assert.ok(v.quantita > 0 && v.per100);
  }
});

test('2-3 proposte per ogni pasto, vicine all\'obiettivo e mai sotto uno spuntino', () => {
  for (const pasto of ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena', 'notte']) {
    const o = obiettivoIdea(pasto, OB, []);
    assert.ok(o.kcal >= 250);
    const r = proponi({ pasto, obiettivo: o, seme: 'x' });
    assert.ok(r.idee.length >= 2 && r.idee.length <= 3, pasto);
    for (const i of r.idee) assert.ok(i.tot.kcal >= o.kcal * 0.7, `${pasto} ${i.nome} ${i.tot.kcal}/${o.kcal}`);
    assert.equal(new Set(r.idee.map(i => i.id)).size, r.idee.length);
  }
});

test('se hai già mangiato una parte del pasto propone il resto, se sei indietro di più', () => {
  const pr = obiettivoPasto('pranzo', OB).kcal;
  const meta = obiettivoIdea('pranzo', OB, [{ pasto: 'pranzo', kcal: pr / 2, prot: 10 }]);
  assert.ok(meta.kcal < pr && meta.kcal >= 250);
  // a cena con poco mangiato in tutto il giorno: più della cena normale (mai meno)
  const cena = obiettivoPasto('cena', OB).kcal;
  const indietro = obiettivoIdea('cena', OB, [{ pasto: 'colazione', kcal: 300, prot: 10 }], 'cena');
  assert.ok(indietro.kcal > cena);
});

test('capisce pasto, cosa vuoi e cosa no', () => {
  const c = capisci('a cena qualcosa con il pollo, senza latte e uova');
  assert.equal(c.pasto, 'cena');
  assert.deepEqual(c.con, ['pollo']);
  assert.deepEqual(c.senza, ['latte', 'uova']);
  assert.equal(capisci('colazione dolce veloce').gusto, 'dolce');
  assert.ok(capisci('colazione dolce veloce').veloce);
});

test('rispetta "con" e "senza"', () => {
  const r = proponi({ pasto: 'cena', obiettivo: { kcal: 650, prot: 30 }, testo: 'con il pollo' });
  assert.ok(r.idee.length >= 2);
  for (const i of r.idee) assert.ok(i.voci.some(v => /pollo/i.test(v.nome)), i.nome);
  const s = proponi({ pasto: 'colazione', obiettivo: { kcal: 570, prot: 22 }, testo: 'senza uova' });
  for (const i of s.idee) assert.ok(!i.voci.some(v => /uov/i.test(v.nome)), i.nome);
});

test('non ripete quello che hai mangiato negli ultimi giorni', () => {
  const oggi = '2026-12-08';
  const cibi = [
    { giorno: '2026-12-07', pasto: 'cena', rif: 'db-pollo', nome: 'Petto di pollo' },
    { giorno: '2026-12-08', pasto: 'pranzo', rif: 'db-pollo', nome: 'Petto di pollo' },
  ];
  const recenti = mangiatiDiRecente(cibi, oggi);
  const r = proponi({ pasto: 'cena', obiettivo: { kcal: 650, prot: 30 }, recenti, seme: 'a' });
  assert.ok(r.idee.every(i => !i.voci.some(v => v.rif === 'db-pollo')));
  // "altre idee": quelle già viste non tornano
  const dopo = proponi({ pasto: 'cena', obiettivo: { kcal: 650, prot: 30 }, recenti, escludi: new Set(r.idee.map(i => i.id)), seme: 'a' });
  assert.ok(dopo.idee.every(i => !r.idee.some(x => x.id === i.id)));
});

test('idea di colazione: ogni giorno diversa dal giorno prima', () => {
  let prima = null;
  for (let d = 0; d < 30; d++) {
    const g = addDaysIso('2026-12-01', d);
    const id = ideaColazioneId(g);
    assert.notEqual(id, prima);
    prima = id;
  }
  const t = testoIdeaColazione('2026-12-08', OB).testo;
  assert.match(t, /kcal e \d+ g di proteine\.$/);
  assert.ok(!EMOJI.test(t));
});

test('la notifica della colazione porta l\'idea del giorno', () => {
  const imp = impostazioniIniziali();
  const ora = new Date(2026, 11, 8, 6, 0);
  const lista = calcolaPromemoria(imp, { ora, giorni: 2, ideaColazione: g => `Idea ${g}` });
  const col = lista.filter(p => p.tag.startsWith('pasto-colazione'));
  assert.equal(col.length, 2);
  assert.equal(col[0].testo, 'Idea 2026-12-08');
  assert.notEqual(col[0].testo, col[1].testo);
  // spenta: torna il testo normale
  imp.notifiche.ideaColazione.on = false;
  const senza = calcolaPromemoria(imp, { ora, giorni: 1, ideaColazione: g => `Idea ${g}` });
  assert.equal(senza.find(p => p.tag.startsWith('pasto-colazione')).testo, 'È ora di fare colazione.');
  // colazione già segnata: niente idea
  imp.notifiche.ideaColazione.on = true;
  const fatta = calcolaPromemoria(imp, { ora, giorni: 1, ideaColazione: g => `Idea ${g}`, fatti: { colazione: { '2026-12-08': true } } });
  assert.equal(fatta.find(p => p.tag.startsWith('pasto-colazione')).testo, 'È ora di fare colazione.');
  // promemoria colazione spento ma idea accesa: arriva da sola
  imp.notifiche.colazione.on = false;
  const sola = calcolaPromemoria(imp, { ora, giorni: 1, ideaColazione: g => `Idea ${g}` });
  assert.ok(sola.some(p => p.tag === 'idea-colazione:2026-12-08'));
});

test('idee dall\'AI: valori del database quando sono simili, se no quelli dell\'AI', () => {
  const [i] = daRispostaAI({ proposte: [{ nome: 'Pasta e pollo', ingredienti: [
    { nome: 'Pasta', grammi: 110, unita: 'g', kcal: 395, proteine: 14, carboidrati: 78, grassi: 2 },
    { nome: 'Olio extravergine di oliva', grammi: 10, unita: 'ml', kcal: 88, proteine: 0, carboidrati: 0, grassi: 10 },
    { nome: 'Salsa misteriosa', grammi: 30, unita: 'g', kcal: 60, proteine: 1, carboidrati: 5, grassi: 4 },
    { nome: 'Petto di pollo', grammi: 150, unita: 'g', kcal: 900, proteine: 35, carboidrati: 0, grassi: 2 },
  ] }] });
  assert.equal(i.voci[0].rif, 'db-pasta');
  assert.equal(i.voci[1].rif, 'db-olio');
  assert.equal(i.voci[2].fonte, 'ai');
  assert.equal(i.voci[2].per100.kcal, 200);
  assert.equal(i.voci[3].fonte, 'ai'); // valori troppo diversi dal pollo del database: tengo quelli dell'AI
  assert.equal(i.tot.kcal, i.voci.reduce((s, v) => s + v.kcal, 0));
  assert.deepEqual(daRispostaAI({ proposte: [{ nome: 'Vuota', ingredienti: [] }] }), []);
});
