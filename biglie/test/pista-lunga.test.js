import test from "node:test";
import assert from "node:assert/strict";
import { Gara } from "../gara.js";
import { casuale, PASSO } from "../fisica.js";

test("pista lunga: arrivano tutti, da 1 a 200 biglie", () => {
  [1, 50, 200].forEach((n, k) => {
    const g = new Gara({ massimo: n, minimo: 1, lunghezza: "lunga" }, () => {}, casuale(50 + k));
    for (let i = 0; i < n; i++) g.iscrivi({ id: "u" + i, nome: "Utente " + i });
    while (g.stato !== "corsa") g.avanza(PASSO);
    const m = g.mondo, da = m.t;
    while (m.t - da < 230 && m.biglie.some(b => b.y < g.mappa.traguardo)) m.passo();
    const fuori = m.biglie.filter(b => b.y < g.mappa.traguardo || b.x < 0 || b.x > 1000 || !Number.isFinite(b.x));
    assert.equal(fuori.length, 0);
  });
});
