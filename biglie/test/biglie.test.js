import test from "node:test";
import assert from "node:assert/strict";
import { Gara, vuoleEntrare, pulisciNome } from "../gara.js";
import { casuale, PASSO } from "../fisica.js";
import { creaMappa, LUNGHEZZE } from "../mappe.js";
import { leggiTikTok, leggiTwitch, pulisciCanale } from "../chat.js";

const riempi = (g, n, da = 0) => { for (let i = da; i < da + n; i++) g.iscrivi({ id: "u" + i, nome: "Utente " + i }); };
const finoA = (g, stato, limite = 240) => {
  for (let t = 0; t < limite; t += 1 / 60) { if (g.stato === stato) return; g.avanza(1 / 60); }
  assert.fail(`mai arrivata a "${stato}", ferma su "${g.stato}"`);
};

test("entra solo chi scrive la parola", () => {
  for (const s of ["me", "ME", " Me!! ", "me me me", "me 🙋"]) assert.ok(vuoleEntrare(s, "me"), s);
  for (const s of ["", "come va", "anche me", "mex", "🙋", null]) assert.ok(!vuoleEntrare(s, "me"), String(s));
});

test("nomi puliti e corti", () => {
  assert.equal(pulisciNome("  a\n\tb "), "a b");
  assert.equal(pulisciNome("\u202e\u200b"), "Anonimo");
  assert.equal([...pulisciNome("x".repeat(80))].length, 16);
});

test("una biglia a testa, al completo si parte, gli altri vanno alla gara dopo", () => {
  const g = new Gara({ massimo: 5, podio: 1 }, () => {}, casuale(1));
  riempi(g, 4);
  assert.equal(g.iscrivi({ id: "u0", nome: "doppio" }), "gia");
  assert.equal(g.iscrivi({ id: "u4", nome: "ultimo" }), "dentro");
  assert.equal(g.iscrivi({ id: "u5", nome: "tardi" }), "coda");
  assert.equal(g.iscrivi({ id: "u5", nome: "tardi" }), "gia");
  finoA(g, "corsa");
  assert.equal(g.iscrivi({ id: "u1", nome: "rigioca" }), "coda");
  finoA(g, "podio");
  assert.equal(g.podio.length, 3);
  assert.equal(g.vittorie.get(g.podio[0].id).n, 1);
  finoA(g, "attesa");
  assert.deepEqual([...g.giocatori.keys()], ["u5", "u1"]);
});

test("chi è escluso sparisce e non rientra", () => {
  const g = new Gara({}, () => {}, casuale(2));
  riempi(g, 3);
  g.togli("u1");
  assert.equal(g.giocatori.size, 2);
  assert.equal(g.mondo.biglie.length, 2);
  assert.equal(g.iscrivi({ id: "u1", nome: "x" }), "no");
  g.togli("u0");
  assert.equal(g.conto, null);
});

test("cambiare mappa tiene i giocatori", () => {
  const g = new Gara({}, () => {}, casuale(3));
  riempi(g, 8);
  const seme = g.mappa.seme;
  g.cambiaMappa();
  assert.notEqual(g.mappa.seme, seme);
  assert.equal(g.giocatori.size, 8);
});

test("prima del via nessuno passa il cancello", () => {
  const g = new Gara({ attesa: 20 }, () => {}, casuale(4));
  riempi(g, 49);
  for (let i = 0; i < 60 * 15; i++) g.avanza(1 / 60);
  assert.ok(g.mondo.biglie.every(b => b.y < 420));
});

for (const lunghezza of Object.keys(LUNGHEZZE)) {
  test(`pista ${lunghezza}: arrivano tutti, da 1 a 200 biglie`, () => {
    [1, 50, 200].forEach((n, k) => {
      const g = new Gara({ massimo: n, minimo: 1, lunghezza }, () => {}, casuale(50 + k));
      riempi(g, n);
      while (g.stato !== "corsa") g.avanza(PASSO);
      const m = g.mondo, da = m.t;
      while (m.t - da < 170 && m.biglie.some(b => b.y < g.mappa.traguardo)) m.passo();
      const fuori = m.biglie.filter(b => b.y < g.mappa.traguardo || b.x < 0 || b.x > 1000 || !Number.isFinite(b.x));
      assert.equal(fuori.length, 0);
    });
  });
}

test("stesso seme, stessa mappa; nessun tratto due volte di fila", () => {
  assert.deepEqual(creaMappa(9), creaMappa(9));
  for (let s = 0; s < 200; s++) { const t = creaMappa(s, "lunga").tratti; t.forEach((x, i) => assert.notEqual(x, t[i + 1])); }
});

test("messaggi di TikFinity, formato piatto e con user", () => {
  const piatto = leggiTikTok(JSON.stringify({ event: "chat", data: { comment: "me", userId: "7", uniqueId: "gio", nickname: "Gio", profilePictureUrl: "https://x/a.webp" } }));
  assert.deepEqual(piatto, { id: "tt:7", nome: "Gio", foto: "https://x/a.webp", testo: "me" });
  const annidato = leggiTikTok(JSON.stringify({ event: "chat", data: { comment: "me", user: { userId: "7", uniqueId: "gio", nickname: "Gio", profilePicture: { url: ["https://x/b"] } } } }));
  assert.deepEqual(annidato, { id: "tt:7", nome: "Gio", foto: "https://x/b", testo: "me" });
  assert.equal(leggiTikTok(JSON.stringify({ event: "gift", data: { userId: "7" } })), null);
  assert.equal(leggiTikTok("non json"), null);
});

test("messaggi di Twitch", () => {
  assert.deepEqual(leggiTwitch("@color=#FF0000;display-name=Gio;user-id=42 :gio!gio@gio.tmi.twitch.tv PRIVMSG #canale :me: ok"), { id: "tw:42", nome: "Gio", foto: null, testo: "me: ok" });
  assert.deepEqual(leggiTwitch(":gio!gio@gio.tmi.twitch.tv PRIVMSG #canale :me"), { id: "tw:gio", nome: "gio", foto: null, testo: "me" });
  assert.equal(leggiTwitch(":tmi.twitch.tv 001 justinfan1 :Welcome"), null);
  assert.equal(pulisciCanale("https://www.twitch.tv/Gio_Live?x=1"), "gio_live");
});
