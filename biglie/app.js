// Mette insieme gara, disegno, chat e regia.
import { Gara, REGOLE, vuoleEntrare } from "./gara.js";
import { Disegno } from "./disegno.js";
import { collega } from "./chat.js";
import * as suoni from "./suoni.js";

const $ = id => document.getElementById(id);
const palco = $("palco"), corpo = document.body;

// ---------- memoria ----------
const CHIAVE = "biglie.v1";
const memoria = (() => { try { return JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { return {}; } })();
const scelte = { fonte: "tiktok", canale: "", formato: "verticale", suoni: true, ...memoria.scelte };
const regole = { ...REGOLE, ...memoria.regole };

// per OBS: ?chat=twitch&canale=nome&formato=orizzontale&pulito=1
const url = new URLSearchParams(location.search);
if (["tiktok", "twitch"].includes(url.get("chat"))) scelte.fonte = url.get("chat");
if (url.get("canale")) scelte.canale = url.get("canale");
if (["verticale", "orizzontale"].includes(url.get("formato"))) scelte.formato = url.get("formato");
if (url.get("pulito") === "1") corpo.classList.add("pulito");

let listaVecchia = true, gara;     // la gara chiama avviso() già mentre nasce
const disegno = new Disegno($("pista"));
gara = new Gara(regole, avviso);
for (const [id, v] of memoria.vittorie ?? []) gara.vittorie.set(id, v);
for (const id of memoria.banditi ?? []) gara.banditi.add(id);

function salva() {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify({ scelte, regole: gara.regole, vittorie: [...gara.vittorie].sort((a, b) => b[1].n - a[1].n).slice(0, 300), banditi: [...gara.banditi] }));
  } catch { /* memoria piena o bloccata: si gioca lo stesso */ }
}

// ---------- eventi della gara ----------
function avviso(evento, dati) {
  if (evento === "urti") { suoni.urto(dati.find(u => u.respingente) ?? dati[0]); return; }
  listaVecchia = true;
  if (evento === "nuova") { disegno.cam = null; colora(); }
  else if (evento === "entra") suoni.entra(gara.giocatori.size);
  else if (evento === "conto") { suoni.conto(); numerone(dati, "batte"); }
  else if (evento === "via") { suoni.via(); numerone("VIA!", "via"); }
  else if (evento === "vince") { suoni.vittoria(); salva(); }
  else if (evento === "podio") mostraPodio();
}

function numerone(testo, classe) {
  const n = $("numerone");
  n.textContent = testo;
  n.className = "numerone";
  void n.offsetWidth; // fa ripartire l'animazione
  n.classList.add(classe);
}
$("numerone").addEventListener("animationend", e => { if (e.animationName === "vola") e.target.className = "numerone"; });

function colora() {
  if (!gara) return;
  for (const k of ["sfondo", "pieno", "mobile", "ombra"]) palco.style.setProperty("--" + k, gara.mappa.tema[k]);
}

const crea = (tag, classe, testo) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo != null) e.textContent = testo;
  return e;
};

function mostraPodio() {
  const p = $("podio"), [primo, ...altri] = gara.podio;
  p.replaceChildren();
  if (!primo) return;
  const faccia = crea("div", "faccia", [...primo.nome][0].toUpperCase());
  faccia.style.background = primo.colore;
  if (primo.foto) {
    const i = new Image();
    i.referrerPolicy = "no-referrer"; i.alt = ""; i.src = primo.foto;
    i.onerror = () => i.remove();
    faccia.append(i);
  }
  const nome = crea("h2", "", primo.nome);
  nome.style.setProperty("--corpo", Math.min(13, 92 / Math.max(6, [...primo.nome].length)).toFixed(1));
  const n = gara.vittorie.get(primo.id)?.n ?? 1;
  p.append(faccia, nome, crea("p", "vinto", n > 1 ? `vince la gara, è la numero ${n}!` : "vince la gara!"));
  if (altri.length) {
    const riga = crea("div", "altri");
    altri.forEach((g, i) => { const r = crea("p"); r.append(crea("span", "", `${i + 2}°`), crea("span", "", g.nome)); riga.append(r); });
    p.append(riga);
  }
  const albo = [...gara.vittorie.values()].sort((a, b) => b.n - a.n).slice(0, 3);
  if (albo[0]?.n > 1) {
    const d = crea("div", "albo", "Più vittorie"), ul = crea("ul");
    for (const v of albo) { const li = crea("li"); li.append(crea("span", "", v.nome), crea("span", "", v.n)); ul.append(li); }
    d.append(ul); p.append(d);
  }
  p.append(crea("p", "prossima"));
}

// ---------- scritte sul palco ----------
const minuti = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const scrivi = (e, testo) => { testo = String(testo); if (e && e.textContent !== testo) e.textContent = testo; };

let ultimaScritta = 0;
function scritte(ora) {
  if (palco.dataset.stato !== gara.stato) { palco.dataset.stato = gara.stato; listaVecchia = true; }
  if (ora - ultimaScritta < 120) return;
  ultimaScritta = ora;
  const r = gara.regole, PAROLA = r.parola.toUpperCase();
  if (gara.stato === "attesa") {
    palco.querySelectorAll(".parola").forEach(e => scrivi(e, r.parola));
    scrivi($("dentro"), gara.giocatori.size);
    scrivi($("massimo"), r.massimo);
    const mancano = r.minimo - gara.giocatori.size;
    scrivi($("quando"), gara.conto != null ? `Si parte tra ${minuti(Math.ceil(Math.max(0, gara.conto)))}`
      : gara.giocatori.size ? `Ne ${mancano === 1 ? "manca" : "mancano"} ${mancano} per partire` : "e diventi una biglia");
  } else if (gara.stato === "corsa") {
    scrivi($("tempo"), minuti(gara.tempo));
    const primi = gara.classifica().slice(0, scelte.formato === "orizzontale" ? 5 : 3), ol = $("classifica");
    while (ol.children.length > primi.length) ol.lastChild.remove();
    primi.forEach((g, i) => {
      let li = ol.children[i];
      if (!li) { li = crea("li"); li.append(crea("b", "", i + 1), crea("i"), crea("span")); ol.append(li); }
      li.children[1].style.background = g.colore;
      scrivi(li.children[2], g.nome);
    });
    scrivi($("coda"), `Scrivi ${PAROLA} per la prossima gara` + (gara.coda.size ? `: ${gara.coda.size} in attesa` : ""));
    binario();
  } else if (gara.stato === "podio") {
    scrivi($("podio").querySelector(".prossima"), `Scrivi ${PAROLA} per la prossima: si riparte tra ${Math.ceil(Math.max(0, gara.conto))}`);
  }
  if (listaVecchia && !corpo.classList.contains("pulito")) { listaVecchia = false; elenco(); }
}

/** Barra col percorso: un pallino per ogni biglia. */
function binario() {
  const t = $("binario"), d = Math.min(2, devicePixelRatio || 1), w = Math.round(t.clientWidth * d), h = Math.round(t.clientHeight * d);
  if (!w || !h) return;
  if (t.width !== w || t.height !== h) { t.width = w; t.height = h; }
  const c = t.getContext("2d"), tema = gara.mappa.tema, sdraiato = w > h;
  const lungo = Math.max(w, h), largo = Math.min(w, h), r = largo * 0.2, q = largo / 4;
  c.clearRect(0, 0, w, h);
  c.fillStyle = sdraiato ? tema.ombra : tema.sfondo;
  c.beginPath();
  if (sdraiato) c.roundRect(0, largo * 0.3, lungo, largo * 0.4, r); else c.roundRect(largo * 0.3, 0, largo * 0.4, lungo, r);
  c.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i % 4) * q, b = lungo - q * (1 + (i >> 2));
    c.fillStyle = (i + (i >> 2)) & 1 ? "#17181d" : "#fff";
    if (sdraiato) c.fillRect(b, a, q, q); else c.fillRect(a, b, q, q);
  }
  const lista = gara.classifica().reverse();
  lista.forEach((g, i) => {
    const primo = i === lista.length - 1, k = Math.max(0, Math.min(1, g.biglia.y / gara.mappa.traguardo));
    const lontano = r * 2 + k * (lungo - r * 4);
    c.beginPath(); c.arc(sdraiato ? lontano : largo / 2, sdraiato ? largo / 2 : lontano, primo ? r * 1.9 : r, 0, 7);
    c.fillStyle = g.colore; c.fill();
    c.lineWidth = largo * (primo ? 0.08 : 0.04); c.strokeStyle = primo ? "#fff" : "#17181d"; c.stroke();
  });
}

// ---------- misure ----------
function misura() {
  const s = $("spazio"), orizzontale = scelte.formato === "orizzontale", forma = orizzontale ? 16 / 9 : 9 / 16;
  const w = Math.floor(Math.min(s.clientWidth, s.clientHeight * forma)), h = Math.floor(w / forma);
  palco.style.width = w + "px"; palco.style.height = h + "px";
  palco.classList.toggle("orizzontale", orizzontale);
  const lw = orizzontale ? w * 0.64 : w;
  $("pista").style.width = lw + "px"; $("pista").style.height = h + "px";
  disegno.misura(lw, h);
}
new ResizeObserver(misura).observe($("spazio"));

// ---------- regia ----------
function elenco() {
  const ul = $("giocatori");
  const tutti = [...gara.giocatori.values(), ...gara.coda.values()].reverse().slice(0, 250);
  ul.replaceChildren(...tutti.map(g => {
    const li = crea("li"), b = crea("button", "", "Escludi");
    b.type = "button"; b.setAttribute("aria-label", "Escludi " + g.nome);
    b.onclick = () => { gara.togli(g.id); if (gara.stato === "podio") mostraPodio(); listaVecchia = true; salva(); };
    li.append(crea("span", "", g.nome + (gara.coda.has(g.id) ? " (prossima)" : "")), b);
    return li;
  }));
  if (!tutti.length) ul.append(crea("li", "aiuto", "Ancora nessuno."));
  $("riammetti").disabled = !gara.banditi.size;
  $("azzera").disabled = !gara.vittorie.size;
  $("parti").disabled = gara.stato !== "attesa" || !gara.giocatori.size;
}

const pulito = si => { corpo.classList.toggle("pulito", si); listaVecchia = true; };
$("nascondi").onclick = () => pulito(true);
$("mostra").onclick = () => pulito(false);
addEventListener("keydown", e => {
  suoni.sveglia();
  if (e.target.closest?.("input, select") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === "r") pulito(!corpo.classList.contains("pulito"));
});
addEventListener("pointerdown", suoni.sveglia);
let fermo;
addEventListener("pointermove", () => { corpo.classList.add("mosso"); clearTimeout(fermo); fermo = setTimeout(() => corpo.classList.remove("mosso"), 2000); });

$("parti").onclick = () => gara.parti();
$("mappa").onclick = () => gara.cambiaMappa();
$("azzera").onclick = () => { if (confirm("Azzero le vittorie di tutti?")) { gara.vittorie.clear(); listaVecchia = true; salva(); } };
$("riammetti").onclick = () => { gara.banditi.clear(); listaVecchia = true; salva(); };

let contatore = 0;
$("aggiungi").onsubmit = e => {
  e.preventDefault();
  const nome = $("nome").value.trim();
  if (nome) gara.iscrivi({ id: "mano:" + ++contatore, nome });
  $("nome").value = "";
};
const NOMI = "Giulia Marco Sofia Luca Aurora Matteo Chiara Leo Martina Davide Sara Tommaso Alice Andrea Emma Riccardo Noemi Simone Greta Pietro Irene Nicolò Elisa Fabio Marta".split(" ");
const finti = n => { while (n-- > 0) gara.iscrivi({ id: "prova:" + ++contatore, nome: NOMI[contatore % NOMI.length] + "_" + (10 + Math.floor(Math.random() * 90)) }); };
$("finti").onclick = () => finti(10);
$("riempi").onclick = () => finti(gara.stato === "attesa" ? gara.regole.massimo - gara.giocatori.size : gara.regole.massimo - gara.coda.size);

function regola(id, chiave, leggi) {
  const e = $("r-" + id);
  e.value = gara.regole[chiave];
  e.onchange = () => {
    const v = leggi(e.value);
    if (v != null) gara.regole[chiave] = v;
    e.value = gara.regole[chiave];
    // la pista si rifà subito solo se non c'è ancora nessuno
    if (gara.stato === "attesa" && !gara.giocatori.size) gara.nuova();
    salva();
  };
}
const intero = (min, max) => v => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null; };
regola("parola", "parola", v => /^[\p{L}\p{N}]+$/u.test(v.trim()) ? v.trim().toLowerCase() : null);
regola("massimo", "massimo", intero(2, 200));
regola("attesa", "attesa", intero(5, 600));
regola("lunghezza", "lunghezza", v => v);
$("r-formato").value = scelte.formato;
$("r-formato").onchange = e => { scelte.formato = e.target.value; misura(); salva(); };
$("r-suoni").checked = scelte.suoni;
suoni.accendi(scelte.suoni);
$("r-suoni").onchange = e => { scelte.suoni = e.target.checked; suoni.accendi(scelte.suoni); salva(); };

// ---------- chat ----------
let scollega = null;
function mostraFonte() {
  document.querySelectorAll("[name=fonte]").forEach(r => { r.checked = r.value === scelte.fonte; });
  $("rigaCanale").hidden = scelte.fonte !== "twitch";
  $("aiutoTikTok").hidden = scelte.fonte !== "tiktok";
  $("collega").textContent = scollega ? "Scollega" : "Collega";
}
function statoChat(tipo, testo) { const s = $("statoChat"); s.dataset.tipo = tipo; s.textContent = testo; }
function stacca() { scollega?.(); scollega = null; statoChat("", "Non collegato."); mostraFonte(); }
function attacca() {
  scollega?.();
  scollega = collega(scelte.fonte, scelte.canale, m => { if (vuoleEntrare(m.testo, gara.regole.parola)) gara.iscrivi(m); }, statoChat);
  if (scelte.fonte === "twitch" && !scelte.canale.trim()) scollega = null;
  mostraFonte();
}
document.querySelectorAll("[name=fonte]").forEach(r => { r.onchange = () => { scelte.fonte = r.value; stacca(); salva(); }; });
$("canale").value = scelte.canale;
$("canale").oninput = e => { scelte.canale = e.target.value; salva(); };
$("collega").onclick = () => scollega ? stacca() : attacca();
mostraFonte();
if (url.get("chat")) attacca();

// ---------- ciclo ----------
colora();
misura();
let prima = performance.now();
function ciclo(ora) {
  const dt = Math.min(0.1, Math.max(0, (ora - prima) / 1000));
  prima = ora;
  gara.avanza(dt);
  disegno.fotogramma(gara, dt);
  scritte(ora);
  requestAnimationFrame(ciclo);
}
document.fonts.load('20px "Archivo Black"').catch(() => {}).finally(() => requestAnimationFrame(ciclo));

// lo schermo non si spegne durante la live
const sveglio = () => { if (!document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); };
document.addEventListener("visibilitychange", sveglio);
sveglio();
