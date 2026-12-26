// Allenamento flessibile: schede create da te, superserie dopo spostamenti, allenamenti liberi nello storico.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizzaImpostazioni, sedutaDelGiorno } from '../core/settings.js';
import { BLOCCHI, scambiabili, bloccoVoce, SCHEDE, ordineSchede, schedeArchivio, sistemaSuperserie, calendarioVariante, varianteAttiva, riserva, durataStimata, PARTENZA, CALENDARIO_BASE, SEDUTE_ATTIVE, trovaEsercizio, gruppoDi, attrezzoDi, GRUPPI } from '../core/scheda.js';
import { storico, recordPersonali, statistiche, suggerisci } from '../core/progression.js';
import { TECNICA } from '../core/tecnica.js';

const mia = { nome: 'Petto e braccia', sotto: 'Scheda tua', tono: 'teal', mia: true, righe: [{ ex: 'Panca piana', serie: 3, min: 8, max: 12, recMin: 90, recMax: 90, ss: null, drop: false }] };

test('le schede create da te restano nelle impostazioni, quelle fisse non cambiano', () => {
  const imp = normalizzaImpostazioni({ schede: { M1: mia, A: { righe: [{ ex: 'Squat', serie: 2, min: 5, max: 5 }] } }, calendario: { 2: 'M1' } });
  assert.equal(imp.schede.M1.nome, 'Petto e braccia');
  assert.equal(imp.schede.M1.mia, true);
  assert.equal(imp.calendario[2], 'M1');
  assert.equal(imp.schede.A.righe[0].ex, 'Squat');
  assert.equal(imp.schede.A.nome, SCHEDE.A.nome);
  assert.deepEqual(ordineSchede(imp), ['L4', 'M4', 'V4', 'S4', 'L4B', 'M4B', 'S4B', 'F', 'M1']);
});

test('una scheda senza "mia", vuota o rotta viene ignorata', () => {
  const imp = normalizzaImpostazioni({ schede: { X: { nome: 'x', righe: [{ ex: 'Squat' }] }, M2: { mia: true, righe: [] }, M9: 'rotta' }, calendario: { 1: 'X' } });
  assert.equal(imp.schede.X, undefined);
  assert.equal(imp.schede.M2, undefined);
  assert.equal(imp.schede.M9, undefined);
  assert.equal(imp.calendario[1], null);
});

test('impostazioni vecchie (senza schede tue): la Scheda 4 attiva, le altre in archivio', () => {
  const imp = normalizzaImpostazioni({});
  assert.deepEqual(ordineSchede(imp), ['L4', 'M4', 'V4', 'S4', 'L4B', 'M4B', 'S4B', 'F']);
  assert.deepEqual(schedeArchivio(imp), ['L3', 'M3', 'V3', 'S3', 'F3', 'A', 'B', 'G', 'C']);
});

test('Scheda 3: le impostazioni salvate prima tengono le schede vecchie con le tue modifiche, in archivio', () => {
  const vecchie = { calendario: { 1: 'A', 2: null, 3: 'B', 4: null, 5: 'G', 6: 'C', 7: null }, schede: { C: { righe: [{ ex: 'Panca presa stretta', serie: 3, min: 8, max: 12, recMin: 120, recMax: 120 }] } } };
  const imp = normalizzaImpostazioni(vecchie);
  assert.equal(imp.schede.C.archivio, true);
  assert.equal(imp.schede.C.righe[0].ex, 'Panca presa stretta');
  assert.equal(imp.calendario[6], 'C'); // il calendario lo cambia il passaggio (una volta sola), non la normalizzazione
  assert.ok(imp.schede.S3 && imp.schede.L3 && imp.schede.M3 && imp.schede.V3);
});

const serie = c => SCHEDE[c].righe.reduce((t, r) => t + r.serie, 0);

test('Scheda 4: calendario, serie e recuperi come nel piano, versioni A e B', () => {
  assert.deepEqual(CALENDARIO_BASE, { 1: 'L4', 2: null, 3: 'M4', 4: null, 5: 'V4', 6: 'S4', 7: null });
  assert.equal(sedutaDelGiorno(normalizzaImpostazioni({}), 4), 'F'); // avambracci a casa il giovedì
  assert.deepEqual(['L4', 'M4', 'V4', 'S4', 'L4B', 'M4B', 'S4B', 'F'].map(serie), [20, 21, 22, 23, 20, 21, 23, 11]);
  assert.deepEqual([SCHEDE.L4.righe[0].ex, SCHEDE.L4.righe[0].min, SCHEDE.L4.righe[0].max, SCHEDE.L4.righe[0].recMin], ['Trazioni', 5, 8, 150]);
  for (const c of SEDUTE_ATTIVE) for (const r of SCHEDE[c].righe) { assert.equal(r.ss, null); assert.equal(r.drop, false); }
  for (const c of ['L4B', 'M4B', 'S4B']) for (const r of SCHEDE[c].righe) assert.equal(r.conferma, 2);
  // nella B niente tricipiti sopra la testa né dip
  assert.ok(!['L4B', 'M4B', 'S4B'].some(c => SCHEDE[c].righe.some(r => /sopra la testa|Dip/.test(r.ex))));
  for (const c of ['L4', 'M4', 'V4', 'S4', 'L4B', 'M4B', 'S4B']) { const m = durataStimata(SCHEDE[c]); assert.ok(m >= 50 && m <= 80, `${c}: ${m} min`); }
});

test('dalla A alla B e ritorno: stessi giorni, le altre sedute non cambiano', () => {
  const cal = { 1: 'L4', 2: 'M1', 3: 'M4', 4: null, 5: 'V4', 6: null, 7: 'S4' };
  const b = calendarioVariante(cal, 'B');
  assert.deepEqual(b, { 1: 'L4B', 2: 'M1', 3: 'M4B', 4: null, 5: 'V4', 6: null, 7: 'S4B' });
  assert.deepEqual(calendarioVariante(b, 'A'), cal);
  assert.equal(varianteAttiva(cal), 'A'); assert.equal(varianteAttiva(b), 'B');
  assert.equal(varianteAttiva({ ...cal, 1: 'L4B' }), null);
  assert.deepEqual([1, 2, 5, 8].map(c => riserva(c)), [3, 2, 1, 3]);
  assert.equal(riserva(6, 'B'), 2);
});

test('ogni esercizio della Scheda 4 ha la tecnica e un peso di partenza (o è a corpo libero, gambe o macchina senza dato)', () => {
  const senza = new Set();
  for (const c of ['L4', 'M4', 'V4', 'S4', 'L4B', 'M4B', 'S4B', 'F']) for (const r of SCHEDE[c].righe) {
    assert.ok(trovaEsercizio(r.ex), r.ex);
    assert.ok(TECNICA[r.ex]?.presa && TECNICA[r.ex].come && TECNICA[r.ex].breve, r.ex);
    if (!PARTENZA[r.ex]) senza.add(r.ex);
  }
  assert.deepEqual([...senza], ['Trazioni', 'Rematore alla macchina', ...SCHEDE.V4.righe.map(r => r.ex)]);
});

test('peso di partenza la prima volta; nella B si sale dopo 2 sedute al massimo', () => {
  const p = suggerisci({ serie: 4, min: 8, max: 12, partenza: 14 }, [], 'man');
  assert.equal(p.kg, 14); assert.match(p.msg, /14 kg/);
  const h = { sets: [{ kg: 14, reps: 12 }, { kg: 14, reps: 12 }, { kg: 14, reps: 12 }, { kg: 14, reps: 12 }], pulita: true };
  const b = { serie: 4, min: 8, max: 12, conferma: 2, partenza: 14 };
  assert.deepEqual([suggerisci(b, [h], 'man').kg, suggerisci(b, [h], 'man').tipo], [14, 'ripeti']);
  assert.deepEqual([suggerisci(b, [h, h], 'man').kg, suggerisci(b, [h, h], 'man').tipo], [15, 'sali']);
  assert.equal(suggerisci({ ...b, conferma: undefined }, [h], 'man').kg, 15);
});

test('ogni esercizio della scheda è nel catalogo con il suo muscolo; manubri e macchine giusti', () => {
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

test('pallini: ogni esercizio della Scheda 4 ha un blocco, e i blocchi seguono l\'ordine della seduta', () => {
  for (const [cod, bl] of Object.entries(BLOCCHI)) {
    const nomi = SCHEDE[cod].righe.map(r => r.ex);
    assert.deepEqual([...bl.flat()].sort(), [...nomi].sort(), cod);
    const n = nomi.map(x => bl.findIndex(b => b.includes(x)));
    assert.deepEqual(n, [...n].sort(), cod);
    assert.ok(bl.length <= 3, cod); // tre colori
  }
  const voce = (ex, fatto = false, extra = {}) => ({ ex, sets: [{ fatto }], ...extra });
  const s = { codice: 'S4', voci: SCHEDE.S4.righe.map(r => voce(r.ex)) };
  assert.deepEqual(scambiabili(s, 0), [1, 2]);
  s.voci[1].sets[0].fatto = true; // la panca è già iniziata: non si propone più
  assert.deepEqual(scambiabili(s, 0), [2]);
  s.voci[2] = voce('Trazioni assistite', false, { blocco: bloccoVoce(s, s.voci[2]) }); // sostituito: tiene il pallino
  assert.deepEqual(scambiabili(s, 0), [2]);
  assert.deepEqual(scambiabili({ codice: 'V4', voci: SCHEDE.V4.righe.map(r => voce(r.ex)) }, 0), []); // squat: resta lì
  assert.deepEqual(scambiabili({ codice: null, voci: [voce('Squat'), voce('Leg press')] }, 0), []);
});
