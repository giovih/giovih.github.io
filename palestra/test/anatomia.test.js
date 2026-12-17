import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAVANTI, DIETRO, MUSCOLI, ORDINE_MUSCOLI, MUSCOLO_DI_GRUPPO, SCENE, statoScena, fuso, fibre } from '../core/anatomia.js';
import { GRUPPI, CATALOGO } from '../core/scheda.js';

const senzaNaN = s => typeof s === 'string' && s.length > 0 && !/NaN|undefined|Infinity/.test(s);

test('ogni muscolo disegnato esiste, ha una scena e un lato', () => {
  for (const f of [...DAVANTI, ...DIETRO]) assert.ok(MUSCOLI[f.m], `manca il muscolo ${f.m}`);
  for (const [k, mu] of Object.entries(MUSCOLI)) {
    assert.ok(SCENE[mu.scena], `scena mancante per ${k}`);
    assert.ok(['davanti', 'dietro'].includes(mu.lato), `lato strano per ${k}`);
    assert.ok(mu.nome && mu.cosa && mu.consiglio, `testi mancanti per ${k}`);
    if (mu.gruppo) assert.ok(GRUPPI[mu.gruppo], `gruppo sconosciuto ${mu.gruppo}`);
  }
  assert.deepEqual([...ORDINE_MUSCOLI].sort(), Object.keys(MUSCOLI).sort());
});

test('ogni gruppo della scheda porta a un muscolo dell\'atlante', () => {
  for (const g of Object.keys(GRUPPI)) assert.ok(MUSCOLI[MUSCOLO_DI_GRUPPO[g]], `gruppo ${g} senza muscolo`);
});

test('gli esercizi suggeriti nell\'atlante esistono nel catalogo', () => {
  const nomi = new Set(CATALOGO.map(e => e.nome));
  for (const [k, mu] of Object.entries(MUSCOLI)) for (const e of mu.esercizi || []) assert.ok(nomi.has(e), `${k}: esercizio sconosciuto "${e}"`);
});

test('le scene si disegnano in tutto il movimento senza numeri rotti', () => {
  for (const [k, sc] of Object.entries(SCENE)) {
    assert.ok(sc.testo, `testo mancante per ${k}`);
    if (sc.scrollata) continue;
    let prima = null;
    for (const fase of [0, 0.25, 0.5, 0.75, 1]) {
      const st = statoScena(sc, fase);
      assert.ok(Number.isFinite(st.ang), `${k}: angolo`);
      assert.ok(senzaNaN(st.muscolo), `${k}: muscolo ${st.muscolo}`);
      assert.ok(senzaNaN(fibre(st.p, st.q, st.larg)), `${k}: fibre`);
      if (prima != null) assert.notEqual(st.ang, prima, `${k}: l'osso non si muove`);
      prima = st.ang;
    }
  }
});

test('fuso e fibre restano sensati anche con due punti uguali', () => {
  assert.ok(senzaNaN(fuso([10, 10], [10, 10], 5)));
  assert.ok(senzaNaN(fibre([10, 10], [10, 10], 5)));
});
