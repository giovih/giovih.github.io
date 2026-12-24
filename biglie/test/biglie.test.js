import test from "node:test";
import assert from "node:assert/strict";
import { Gara, vuoleEntrare, pulisciNome } from "../gara.js";
import { casuale, PASSO } from "../fisica.js";
import { creaMappa, RITORNI, SPECIALI, TEMI, TRATTI } from "../mappe.js";
import { DESTINI, FIGURE, leggiComando, LISTINO, listino, POTERI, riconosci, scegli } from "../poteri.js";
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

test("stesso seme, stessa mappa; nessun tratto due volte di fila", () => {
  assert.deepEqual(creaMappa(9), creaMappa(9));
  for (let s = 0; s < 200; s++) { const t = creaMappa(s, { lunghezza: "lunga" }).tratti; t.forEach((x, i) => assert.notEqual(x, t[i + 1])); }
});

test("messaggi di TikFinity, formato piatto e con user", () => {
  const piatto = leggiTikTok(JSON.stringify({ event: "chat", data: { comment: "me", userId: "7", uniqueId: "gio", nickname: "Gio", profilePictureUrl: "https://x/a.webp" } }));
  assert.deepEqual(piatto, { tipo: "chat", id: "tt:7", nome: "Gio", foto: "https://x/a.webp", testo: "me" });
  const annidato = leggiTikTok(JSON.stringify({ event: "chat", data: { comment: "me", user: { userId: "7", uniqueId: "gio", nickname: "Gio", profilePicture: { url: ["https://x/b"] } } } }));
  assert.deepEqual(annidato, { tipo: "chat", id: "tt:7", nome: "Gio", foto: "https://x/b", testo: "me" });
  assert.equal(leggiTikTok(JSON.stringify({ event: "roomUser", data: { userId: "7" } })), null);
  assert.equal(leggiTikTok("non json"), null);
});

test("messaggi di Twitch", () => {
  assert.deepEqual(leggiTwitch("@color=#FF0000;display-name=Gio;user-id=42 :gio!gio@gio.tmi.twitch.tv PRIVMSG #canale :me: ok"), { tipo: "chat", id: "tw:42", nome: "Gio", foto: null, testo: "me: ok" });
  assert.deepEqual(leggiTwitch(":gio!gio@gio.tmi.twitch.tv PRIVMSG #canale :me"), { tipo: "chat", id: "tw:gio", nome: "gio", foto: null, testo: "me" });
  assert.equal(leggiTwitch(":tmi.twitch.tv 001 justinfan1 :Welcome"), null);
  assert.equal(pulisciCanale("https://www.twitch.tv/Gio_Live?x=1"), "gio_live");
});

test("follow, like e regali di TikTok; di una serie conta solo l'ultimo messaggio", () => {
  const l = (event, data) => leggiTikTok(JSON.stringify({ event, data: { userId: "7", nickname: "Gio", ...data } }));
  assert.equal(l("follow").tipo, "follow");
  assert.equal(l("share").tipo, "condivide");
  assert.equal(l("like", { likeCount: 15, totalLikeCount: 900 }).quanti, 15);
  assert.equal(l("gift", { giftType: 1, repeatEnd: false, repeatCount: 3, diamondCount: 1 }), null);
  const serie = l("gift", { giftType: 1, repeatEnd: true, repeatCount: 12, diamondCount: 1, giftName: "Rose", giftPictureUrl: "https://x.it/rosa.png" });
  assert.deepEqual([serie.tipo, serie.monete, serie.unitario, serie.regalo, serie.icona], ["dono", 12, 1, "Rose", "https://x.it/rosa.png"]);
  assert.equal(l("gift", { giftType: 2, repeatEnd: false, repeatCount: 1, diamondCount: 299 }).monete, 299);
  assert.equal(l("gift", { giftDetails: { giftType: 1, diamondCount: 5, giftName: "x" }, repeatEnd: 1, repeatCount: 2 }).monete, 10);
});

test("bit e abbonamenti di Twitch", () => {
  const bit = leggiTwitch("@bits=100;display-name=Gio;user-id=42 :gio!gio@gio.tmi.twitch.tv PRIVMSG #c :Cheer100 me");
  assert.deepEqual([bit.tipo, bit.monete], ["dono", 100]);
  const sub = leggiTwitch("@display-name=Gio;login=gio;msg-id=resub;user-id=42 :tmi.twitch.tv USERNOTICE #c :ciao");
  assert.deepEqual([sub.tipo, sub.id, sub.nome], ["dono", "tw:42", "Gio"]);
  assert.equal(leggiTwitch("@login=gio;msg-id=raid;user-id=42 :tmi.twitch.tv USERNOTICE #c"), null);
});

test("comandi e prezzi", () => {
  assert.equal(leggiComando("SALTA!!"), "salta");
  assert.equal(leggiComando("sx sx"), "sx");
  for (const s of ["", null, "salta tu", "sx dx", "constructor", "me"]) assert.equal(leggiComando(s), null);
});

test("ogni regalo dà il suo potere; serie e regali sconosciuti valgono per le monete", () => {
  const p = (regalo, unitario, quanti = 1, voci = LISTINO) => scegli({ regalo, unitario, monete: unitario * quanti }, voci)?.potere;
  for (const v of LISTINO) {
    assert.ok(POTERI[v.potere], v.id); assert.ok(FIGURE.includes(v.id) || v.icona, v.id);
    for (const n of v.nomi) assert.equal(riconosci(n.toUpperCase(), v.monete), v, n);
  }
  assert.equal(new Set(LISTINO.map(v => v.id)).size, LISTINO.length);
  assert.ok(DESTINI.every(d => POTERI[d]));
  assert.ok(FIGURE.every(f => LISTINO.some(v => v.id === f)));
  assert.equal(p("Rose", 1, 500), "mini", "una valanga di rose non deve far vincere");
  assert.equal(p("Snowy Heart", 1, 500), "neve");
  assert.equal(p("Regalo da poco", 1, 500), "mini");
  assert.equal(p("Finger Heart", 5, 6), "gigante");
  assert.equal(p("Rosa", 1), "mini"); assert.equal(p("Rosa", 10), "protetto", "due regali diversi si chiamano Rosa");
  assert.equal(p("Fuoco d'artificio onda", 5), "fuochi");
  assert.equal(p("Capybara", 35), "calma", "se TikTok cambia il prezzo il regalo resta quello");
  assert.equal(p("Regalo mai visto", 1500), "galassia");
  assert.equal(p("bit", 100), "scambio");
  assert.equal(p("x", 0), undefined);
  const miei = listino({ slay: { potere: "neve", monete: 2 } }, { "dance party": "canna" });
  assert.equal(p("Slay", 2, 1, miei), "neve");
  assert.equal(p("Dance Party!", 60, 1, miei), "canna");
});

test("chi manda rose a raffica ha un mini turbo ogni tanto, non di continuo", () => {
  const usati = [];
  const g = new Gara({ scatole: false, speciali: false }, (e, d) => { if (e === "potere") usati.push(g.mondo.t); }, casuale(12));
  riempi(g, 10); g.parti(); finoA(g, "corsa");
  for (let i = 0; i < 900; i++) { g.dono({ id: "u3", nome: "x", monete: 1, regalo: "Rose" }); g.avanza(1 / 60); }
  assert.ok(usati.length >= 2 && usati.length <= 3, `${usati.length} in 15 secondi`);
  for (let i = 1; i < usati.length; i++) assert.ok(usati[i] - usati[i - 1] >= 7);
});

test("ogni potere fa quello che promette", () => {
  const prova = (potere, posto) => {
    const g = new Gara({ scatole: false, speciali: false }, () => {}, casuale(11));
    riempi(g, 20); g.parti(); finoA(g, "corsa");
    for (let i = 0; i < 300; i++) g.avanza(1 / 60);
    const lista = g.classifica(), io = lista[posto], y = lista.map(x => x.biglia.y);
    g.usa(io, potere);
    return { g, io, lista, y, m: g.mondo };
  };
  let p = prova("sorpasso", 12);
  assert.equal(p.io.biglia.y, p.y[0]); assert.equal(p.lista[0].biglia.y, p.y[12]);
  p = prova("scambio", 12);
  assert.equal(p.io.biglia.y, p.y[2]);
  p = prova("raffica", 12);
  assert.equal(p.lista.filter(x => x.biglia.gelo > p.m.t).length, 10);
  p = prova("scudo", 0);
  p.g.gela(p.io, p.m.t + 2); p.m.esplodi(p.lista[1].biglia, 3000, 500);
  assert.equal(p.io.biglia.gelo, 0);
  p = prova("festa", 5);
  assert.ok(p.lista.every(x => x.biglia.turbo > p.m.t));
  p = prova("galassia", 10);
  for (let i = 0; i < 140; i++) p.g.avanza(1 / 60);
  assert.equal(p.g.classifica()[0], p.io);
  p = prova("leone", 19);
  for (let i = 0; i < 260; i++) p.g.avanza(1 / 60);
  assert.ok(p.io.biglia.y > p.y[19] + 3500);
  p = prova("canna", 12);
  assert.ok(p.lista[0].biglia.y < p.io.biglia.y);
  p = prova("ricercato", 12);
  assert.ok(p.lista[0].biglia.gelo > p.m.t + 3);
  p = prova("neve", 12);
  assert.ok(p.lista[11].biglia.gelo > p.m.t);
  p = prova("pugno", 12);
  assert.ok([9, 10, 11].every(i => p.lista[i].biglia.vy < -700));
  p = prova("protetto", 12);
  assert.ok(p.io.biglia.turbo > p.m.t && p.io.biglia.scudo > p.m.t);
  p = prova("calma", 12);
  assert.equal(p.m.calma.b, p.io.biglia);
  for (const potere of Object.keys(POTERI)) for (const posto of [0, 19]) { p = prova(potere, posto); for (let i = 0; i < 120; i++) p.g.avanza(1 / 60); assert.ok(p.m.biglie.every(b => Number.isFinite(b.x + b.y) && b.y > -600), potere); }
});

test("un regalo fa entrare in gara e il potere scatta dopo il via", () => {
  const usati = [];
  const g = new Gara({ scatole: false }, (e, d) => { if (e === "potere") usati.push([d.g.id, d.potere]); }, casuale(5));
  riempi(g, 6);
  assert.equal(g.dono({ id: "ricco", nome: "Ricco", monete: 99, regalo: "Paper Crane" }), "razzo");
  assert.ok(g.giocatori.has("ricco"));
  assert.ok(g.ringrazia("follow", { id: "u1", nome: "Uno" }));
  assert.equal(g.ringrazia("follow", { id: "u1", nome: "Uno" }), false);
  assert.equal(usati.length, 0);
  g.parti(); finoA(g, "corsa");
  for (let i = 0; i < 240; i++) g.avanza(1 / 60);
  assert.deepEqual(usati.sort(), [["ricco", "razzo"], ["u1", "mini"]]);
  assert.equal(g.donatori.get("ricco").monete, 99);
});

test("le prove della regia non contano e gli esclusi non ricevono nulla", () => {
  const g = new Gara({}, () => {}, casuale(6));
  riempi(g, 3);
  g.dono({ id: "u0", nome: "x", monete: 299 }, true);
  assert.equal(g.donatori.size, 0);
  g.togli("u1");
  assert.equal(g.dono({ id: "u1", nome: "x", monete: 299 }), null);
  assert.equal(g.ringrazia("follow", { id: "u1", nome: "x" }), false);
  assert.equal(g.giocatori.size, 2);
});

test("comandi solo in gara, con una pausa; i like fanno partire una sorpresa", () => {
  const sorprese = [];
  const g = new Gara({ like: 50, scatole: false }, (e, d) => { if (e === "sorpresa") sorprese.push(d); }, casuale(7));
  riempi(g, 8);
  assert.equal(g.comanda("u0", "salta"), false);
  g.metteLike(500);
  assert.equal(g.like, 50);
  g.parti(); finoA(g, "corsa");
  assert.equal(g.comanda("u0", "salta"), true);
  assert.equal(g.comanda("u0", "sx"), false);
  assert.equal(g.comanda("nessuno", "sx"), false);
  for (let i = 0; i < 360; i++) g.avanza(1 / 60);
  assert.equal(sorprese.length, 1);
  assert.equal(g.like, 0);
});

test("con tutti i poteri insieme nessuna biglia sparisce e la gara finisce", () => {
  const caso = casuale(8), g = new Gara({ attesa: 5, like: 10 }, () => {}, caso);
  riempi(g, 50);
  finoA(g, "corsa");
  for (let i = 0; g.stato === "corsa"; i++) {
    g.avanza(1 / 60);
    const r = LISTINO[Math.floor(caso() * (i % 60 ? 32 : LISTINO.length))];
    if (i % 6 === 0) g.dono({ id: "u" + Math.floor(caso() * 50), nome: "x", monete: r.monete, regalo: r.regalo });
    g.comanda("u" + Math.floor(caso() * 50), ["salta", "sx", "dx"][Math.floor(caso() * 3)]);
    g.metteLike(1);
    for (const b of g.mondo.biglie) assert.ok(b.x > 0 && b.x < 1000 && b.y < g.mappa.fondo + 5, `biglia fuori: ${b.x}, ${b.y}`);
  }
  assert.equal(g.stato, "podio");
  assert.ok(g.arrivi.length >= 3);
});

test("ogni mappa cambia tratti, ambiente e regola rispetto a quella prima, e prima o poi esce tutto", () => {
  const visti = new Set(), gruppi = new Set();
  let prima = creaMappa(0);
  for (let s = 1; s < 300; s++) {
    const m = creaMappa(s, { evita: prima });
    assert.ok(m.tratti.filter(t => prima.tratti.includes(t)).length <= 3);
    gruppi.add([...m.tratti].sort().join());
    assert.notEqual(m.tema.nome, prima.tema.nome);
    if (m.speciale) assert.notEqual(m.speciale.id, prima.speciale?.id);
    [...m.tratti, m.tema.nome, m.speciale?.id].forEach(x => visti.add(x));
    prima = m;
  }
  for (const x of [...Object.keys(TRATTI), ...Object.keys(SPECIALI), ...TEMI.map(t => t.nome)]) assert.ok(visti.has(x), x);
  assert.ok(gruppi.size > 290, `solo ${gruppi.size} gruppi diversi su 299`);
  assert.equal(creaMappa(1, { speciali: false }).speciale, null);
});

test("in ogni mappa si torna su almeno tre volte, due dopo la ripartenza", () => {
  for (const lunghezza of ["corta", "media", "lunga"]) for (let s = 0; s < 40; s++) {
    const m = creaMappa(s, { lunghezza }), botole = m.portali.filter(p => p.botola), bocche = m.zone.filter(z => z.getto);
    assert.ok(botole.length && bocche.length);
    assert.equal(botole.length / 3 + bocche.length / 4, 3);
    assert.ok(botole.every(p => p.ay < p.y - 300 && p.ay >= m.inizi[0] - 40));
    assert.ok([...botole.map(p => p.y), ...bocche.map(z => z.y1)].some(y => y > m.ritrovo));
    assert.ok(m.ritrovo > m.traguardo * 0.4 && m.ritrovo < m.traguardo * 0.75);
  }
  assert.deepEqual(Object.keys(RITORNI), ["botole", "geyser"]);
});

test("alla ripartenza ci si ferma tutti, anche in volo, e i poteri restano da parte", () => {
  const eventi = [], g = new Gara({ scatole: false, speciali: false }, (e, d) => { if (e === "ritrovo") eventi.push(d); }, casuale(12));
  riempi(g, 20); g.parti(); finoA(g, "corsa");
  const r = g.mondo.ritrovo, b = g.giocatori.get("u4").biglia;
  Object.assign(b, { x: 500, y: r.y - 700, vx: 0, vy: 0, razzo: g.mondo.t + 3 });
  for (let i = 0; i < 60 * 2; i++) g.avanza(1 / 60);
  assert.deepEqual(eventi, [false]);
  assert.ok(b.y < r.y && g.mondo.aspetta(b));
  g.accredita({ id: "u4", nome: "x" }, "superturbo");
  for (let i = 0; i < 60; i++) g.avanza(1 / 60);
  assert.deepEqual(g.scorta.get("u4"), ["superturbo"]);
  for (let i = 0; i < 60 * 12 && eventi.length < 2; i++) g.avanza(1 / 60);
  assert.deepEqual(eventi, [false, true]);
  for (let i = 0; i < 60 * 3; i++) g.avanza(1 / 60);
  assert.ok(b.y > r.y || b.sale > 0);
  assert.deepEqual(g.scorta.get("u4"), []);
});

test("botole e geyser rimandano su, lo scudo protegge", () => {
  for (const [scudo, atteso] of [[0, true], [1e9, false]]) {
    const g = new Gara({ scatole: false, speciali: false }, () => {}, casuale(3));
    riempi(g, 2); g.parti(); finoA(g, "corsa");
    const p = g.mappa.portali.find(x => x.botola), [a, b] = g.mondo.biglie;
    g.mondo.ritrovo.aperto = 0;
    Object.assign(a, { x: p.x, y: p.y, scudo });
    g.mondo.passo();
    assert.equal(a.y < p.y - 200, atteso);
    assert.equal(p.posti, atteso ? 0 : 1);
    b.scudo = scudo;
    const y = b.y = g.mappa.traguardo - 900;
    assert.equal(g.mondo.risali(b, 1), atteso);
    for (let i = 0; i < 200; i++) g.mondo.passo();
    assert.equal(b.y < y - 500, atteso);
  }
});

test("i bot riempiono la pista, si riconoscono e lasciano il posto alle persone", () => {
  const g = new Gara({ bot: 10, attesa: 60 }, () => {}, casuale(5));
  const bot = () => [...g.giocatori.values()].filter(x => x.bot);
  for (let i = 0; i < 60 * 30; i++) g.avanza(1 / 60);
  assert.equal(bot().length, 10);
  assert.ok(bot().every(b => b.nome.includes("🤖") && b.foto));
  riempi(g, 4);
  assert.equal(bot().length, 6);
  assert.equal(g.mondo.biglie.length, 10);
  riempi(g, 20);
  assert.equal(bot().length, 0);
  assert.equal(g.giocatori.size, 20);
  g.vince({ id: "bot:1", nome: "x", bot: true });
  assert.equal(g.vittorie.size, 0);
  g.cambiaMappa();
  assert.equal(g.giocatori.size, 20);
});
