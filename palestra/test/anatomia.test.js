import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAVANTI, DIETRO, MUSCOLI, ORDINE_MUSCOLI, MUSCOLO_DI_GRUPPO } from '../core/anatomia.js';
import { SCENE, disegnaScena, riquadro, momento, PERIODO } from '../core/manichino.js';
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

test('il manichino si disegna in tutto il movimento senza numeri rotti', () => {
  for (const [k, sc] of Object.entries(SCENE)) {
    assert.ok(sc.testo && sc.esercizio, `testi mancanti per ${k}`);
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(sc.testo + sc.esercizio), `${k}: niente emoji`);
    const n = disegnaScena(sc, 0).length;
    assert.ok(n > 5, `${k}: troppo pochi pezzi`);
    let prima = null;
    for (const [fase, pulsa] of [[0, 0], [0.25, 0], [0.5, 0], [0.75, 0], [1, 0], [1, 1]]) {
      const it = disegnaScena(sc, fase, pulsa);
      assert.equal(it.length, n, `${k}: il numero di pezzi cambia a fase ${fase}`);
      for (const x of it) {
        assert.ok(senzaNaN(x.d), `${k}: tracciato rotto (${x.c}) a fase ${fase}`);
        assert.ok(typeof x.c === 'string' && x.c.startsWith('mn-'), `${k}: classe strana ${x.c}`);
        if (x.o != null) assert.ok(x.o >= 0 && x.o <= 1, `${k}: opacità ${x.o}`);
      }
      const firma = it.map(x => x.d).join('|');
      if (prima != null && fase !== 1) assert.notEqual(firma, prima, `${k}: il manichino non si muove`);
      prima = firma;
    }
    const vb = riquadro(sc).split(' ').map(Number);
    assert.equal(vb.length, 4);
    assert.ok(vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0, `${k}: riquadro ${vb}`);
  }
});

test('il tempo dell\'animazione passa per tutti gli stati e torna da capo', () => {
  const visti = new Set();
  for (let t = 0; t < PERIODO; t += 50) {
    const m = momento(t);
    visti.add(m.stato);
    assert.ok(m.fase >= 0 && m.fase <= 1, `fase ${m.fase} a ${t}`);
  }
  assert.deepEqual([...visti].sort(), ['giu', 'pronto', 'su', 'tieni']);
  assert.deepEqual(momento(PERIODO + 100), momento(100));
});
