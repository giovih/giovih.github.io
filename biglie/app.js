// Mette insieme gara, disegno, chat e regia.
import { Gara, REGOLE, vuoleEntrare } from "./gara.js";
import { Disegno, scuro } from "./disegno.js";
import { collega } from "./chat.js";
import { POTERI, LISTINO, FIGURE, SORPRESE, leggiComando, normale, scegli } from "./poteri.js";
import * as suoni from "./suoni.js";

// il palco può stare in un'altra finestra: gli elementi si cercano anche lì
const palco = document.getElementById("palco"), corpo = document.body, spazio = document.getElementById("spazio");
const $ = id => document.getElementById(id) ?? spazio.querySelector("#" + id);

// ---------- memoria ----------
const CHIAVE = "biglie.v1";
const memoria = (() => { try { return JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { return {}; } })();
const scelte = { fonte: "tiktok", canale: "", formato: "verticale", suoni: true, urla: true, voce: "", pubblico: true, ...memoria.scelte, sconosciuti: memoria.scelte?.sconosciuti ?? [] };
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
for (const [id, d] of memoria.donatori ?? []) gara.donatori.set(id, d);
for (const id of memoria.banditi ?? []) gara.banditi.add(id);

function salva() {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify({ scelte, regole: gara.regole, vittorie: [...gara.vittorie].sort((a, b) => b[1].n - a[1].n).slice(0, 300), donatori: [...gara.donatori].sort((a, b) => b[1].monete - a[1].monete).slice(0, 300), banditi: [...gara.banditi] }));
  } catch { /* memoria piena o bloccata: si gioca lo stesso */ }
}

// ---------- eventi della gara ----------
function avviso(evento, dati) {
  if (evento === "urti") { suoni.urto(dati.find(u => u.respingente) ?? dati[0]); return; }
  listaVecchia = true;
  if (evento === "nuova") { disegno.cam = null; colora(); }
  else if (evento === "entra") suoni.entra(gara.giocatori.size);
  else if (evento === "conto") { suoni.conto(); numerone(dati, "batte"); }
  else if (evento === "via") { 
    suoni.via(); numerone("VIA!", "via");
    const s = gara.mappa.speciale;
    if (s) annuncia({ classe: "sorpresa", titolo: s.nome, testo: s.spiega }, true);
  }
  else if (evento === "vince") { suoni.vittoria(); salva(); }
  else if (evento === "podio") mostraPodio();
  else if (evento === "comando") suoni.salto();
  else if (evento === "portale") suoni.portale();
  else if (evento === "ritrovo") {
    if (dati) { suoni.via(); numerone("VIA!", "via"); }
    else { suoni.alt(); annuncia({ classe: "sorpresa", titolo: "Tutti fermi!", testo: "Si riparte quando arriva il gruppo" }, true); }
  }
  else if (evento === "risale") {
    suoni.risale();
    // si annuncia solo il primo che cade, e mai sopra l'annuncio di un regalo
    if (dati.primo && !annunci.length && $("annuncio").hidden) annuncia({ classe: "sorpresa", titolo: `${dati.g.nome} torna su!`, testo: "Era in testa: gara riaperta" }, true);
  }
  else if (evento === "potere") {
    suoni.effetto(dati.potere);
    const trema = { bomba: 400, raffica: 400, leone: 1200, galassia: 1500, fuochi: 400, superbomba: 900, pugno: 250 }[dati.potere];
    if (trema) disegno.scossa = performance.now() + trema;
  }
  else if (evento === "sorpresa") {
    suoni.effetto(dati);
    if (dati === "terremoto") disegno.scossa = performance.now() + 1500;
    annuncia({ classe: "sorpresa", titolo: SORPRESE[dati], testo: "Merito dei vostri like" }, true);
  } else if (evento === "destino") annuncia({ chi: dati.g, titolo: dati.g.nome, testo: `Il destino ha scelto: ${POTERI[dati.potere].nome}!`, icona: { id: "destino" }, muta: true }, true);
  else if (evento === "follow" || evento === "condivide") {
    const f = evento === "follow";
    annuncia({ chi: dati, titolo: dati.nome, testo: f ? "ora ti segue: piccolo turbo in regalo!" : "ha condiviso: piccolo turbo in regalo!", suono: f ? suoni.follow : suoni.condivide, voce: `Grazie ${dati.nome}` });
  } else if (evento === "dono") {
    const p = dati.potere && POTERI[dati.potere], { suo } = dati, quanti = Math.round(dati.monete / dati.unitario);
    const nome = suo?.regalo ?? (dati.regalo && dati.regalo !== "bit" ? dati.regalo : "");
    const cosa = nome ? (quanti > 1 ? `${quanti} x ${nome}` : nome) : `${dati.monete} ${moneta(dati.monete)}`;
    const icona = { id: suo?.id, foto: dati.icona, emoji: suo?.icona ?? (twitch() ? "💎" : "🎁") };
    if (!suo && !dati.prova && dati.regalo && !twitch()) segnaSconosciuto(dati);
    annuncia({
      chi: dati, titolo: dati.nome, icona, quanti, urlo: suo?.urlo, classe: dati.monete >= 1000 ? "grande enorme" : dati.monete >= 99 ? "grande" : "",
      testo: p ? `${cosa}: ${p.nome}, ${p.spiega}!` : `ha regalato ${cosa}, grazie!`,
      suono: () => suoni.dono(dati.monete, suo?.id), voce: `${suo?.urlo ?? ""} Grazie ${dati.nome}${suo ? "" : " per " + cosa}!`,
    }, dati.monete >= 30);
    salva();
  }
}

const moneta = n => scelte.fonte === "twitch" ? "bit" : n === 1 ? "moneta" : "monete";

// ---------- annunci: uno alla volta, i più importanti passano davanti ----------
const annunci = [];
let annuncioFino = 0;
function annuncia(a, davanti = false) {
  if (a.classe === "sorpresa") { annunci.unshift({ ...a, davanti }); annuncioFino = 0; return; } // la sorpresa è adesso, non può aspettare
  if (annunci.length >= (davanti ? 20 : 8)) return;
  const primoNormale = annunci.findIndex(x => !x.davanti);
  annunci.splice(davanti && primoNormale >= 0 ? primoNormale : annunci.length, 0, { ...a, davanti });
}
function giraAnnunci(ora) {
  if (ora < annuncioFino) return;
  const e = $("annuncio"), a = annunci.shift();
  if (!a) { e.hidden = true; return; }
  annuncioFino = ora + (annunci.length > 1 ? 1300 : a.classe?.includes("enorme") ? 5200 : a.classe ? 4000 : 2600);
  const testi = crea("div");
  testi.append(crea("strong", "", a.titolo), crea("span", "", a.testo));
  e.className = "annuncio " + (a.classe ?? "");
  e.replaceChildren(...(a.chi ? [volto(a.chi)] : []), testi, ...(a.icona ? [figura(a.icona)] : []));
  if (a.icona && !a.muta) lancia(a);
  e.hidden = false;
  e.style.animation = "none"; void e.offsetWidth; e.style.animation = "";
  a.suono?.();
  if (scelte.urla && scelte.suoni && a.voce) suoni.parla(a.voce, scelte.voce);
}

/** La figura del regalo: quella di regali.webp, o l'immagine mandata da TikTok, o l'emoji. */
function figura({ id, foto, emoji }) {
  const n = FIGURE.indexOf(id);
  if (n >= 0) {
    const e = crea("span", "icona disegnata");
    e.style.backgroundPosition = `${(n % 8) / 7 * 100}% ${Math.floor(n / 8) / 4 * 100}%`;
    return e;
  }
  const e = crea("span", "icona", emoji);
  if (foto) {
    const i = new Image();
    i.referrerPolicy = "no-referrer"; i.alt = "";
    i.onload = () => e.replaceChildren(i);
    i.src = foto;
  }
  return e;
}

/** I regali volano sul palco: i piccoli salgono dal basso, i grandi riempiono lo schermo con il loro urlo. */
function lancia({ icona, quanti = 1, classe, urlo }) {
  const volo = $("volo");
  const metti = e => { e.addEventListener("animationend", ev => { if (ev.target === e) e.remove(); }); volo.append(e); };
  if (classe) {
    const g = crea("div", "regalone " + classe);
    g.append(figura(icona), ...(urlo ? [crea("b", "", urlo)] : []));
    metti(g);
  }
  for (let i = classe ? 14 : Math.min(8, quanti); i > 0 && volo.children.length < 40; i--) {
    const e = figura(icona);
    e.style.left = 5 + Math.random() * 80 + "%";
    e.style.animationDelay = Math.random() * 0.8 + "s";
    e.style.setProperty("--giro", (Math.random() - 0.5) * 80 + "deg");
    metti(e);
  }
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

function volto(g) {
  const faccia = crea("div", "faccia", [...g.nome][0].toUpperCase());
  faccia.style.background = g.colore;
  faccia.style.color = scuro(g.colore) ? "#fff" : "#17181d";
  if (g.foto) {
    const i = new Image();
    i.referrerPolicy = "no-referrer"; i.alt = ""; i.src = g.foto;
    i.onerror = () => i.remove();
    faccia.append(i);
  }
  return faccia;
}

function mostraPodio() {
  const p = $("podio"), [primo, ...altri] = gara.podio;
  p.replaceChildren();
  if (!primo) return;
  const nome = crea("h2", "", primo.nome);
  nome.style.setProperty("--corpo", Math.min(13, 92 / Math.max(6, [...primo.nome].length)).toFixed(1));
  const n = gara.vittorie.get(primo.id)?.n ?? 1;
  p.append(volto(primo), nome, crea("p", "vinto", n > 1 ? `vince la gara, è la numero ${n}!` : "vince la gara!"));
  if (altri.length) {
    const riga = crea("div", "altri");
    altri.forEach((g, i) => { const r = crea("p"); r.append(crea("span", "", `${i + 2}°`), crea("span", "", g.nome)); riga.append(r); });
    p.append(riga);
  }
  const albi = crea("div", "albi");
  const albo = (titolo, voci) => {
    const d = crea("div", "albo", titolo), ul = crea("ul");
    for (const [chi, n] of voci) { const li = crea("li"); li.append(crea("span", "", chi), crea("span", "", n)); ul.append(li); }
    d.append(ul); albi.append(d);
  };
  const vittorie = [...gara.vittorie.values()].sort((a, b) => b.n - a.n).slice(0, 3), donatori = [...gara.donatori.values()].sort((a, b) => b.monete - a.monete).slice(0, 3);
  if (vittorie[0]?.n > 1) albo("Più vittorie", vittorie.map(v => [v.nome, v.n]));
  if (donatori.length) albo("Più generosi", donatori.map(d => [d.nome, d.monete]));
  if (albi.children.length) p.append(albi);
  p.append(crea("p", "prossima"));
}

// ---------- scritte sul palco ----------
const minuti = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const scrivi = (e, testo) => { testo = String(testo); if (e && e.textContent !== testo) e.textContent = testo; };

/** Frasi che ruotano per spiegare alla chat cosa può fare. La parte tra asterischi viene evidenziata. */
function inviti(ora) {
  const r = gara.regole, tw = scelte.fonte === "twitch";
  const giro = ["In gara scrivi *SALTA*, *SX* o *DX*"];
  if (gara.stato === "corsa") {
    giro.push(`Scrivi *${r.parola.toUpperCase()}* per la prossima gara` + (gara.coda.size ? `: ${gara.coda.size} in attesa` : ""));
    if (!tw) giro.push("*Segui*: piccolo turbo in regalo");
  } else {
    if (!tw) giro.push("*Segui*: piccolo turbo in regalo", `Ogni ${r.like} like una sorpresa in gara`);
  }
  // un regalo ogni due frasi, così si vedono tutti a rotazione
  const tutti = vendita(Math.floor(ora / 60000));
  return tutti.flatMap((v, i) => [{ v, testo: `*${twitch() ? v.monete + " bit" : v.regalo}* ${POTERI[v.potere].nome}: ${POTERI[v.potere].spiega}` }, { testo: giro[i % giro.length] }]);
}

const twitch = () => scelte.fonte === "twitch";
/** Un regalo per ogni potere; a ogni giro ne mostra un altro. Su Twitch, solo i poteri che si raggiungono coi bit. */
function vendita(turno = 0) {
  const { voci } = gara;
  if (twitch()) return voci.filter(v => scegli({ monete: v.monete }, voci) === v);
  const gruppi = new Map();
  for (const v of voci) gruppi.set(v.potere, [...(gruppi.get(v.potere) ?? []), v]);
  return [...gruppi.values()].map(l => l[turno % l.length]);
}

/** Il menu dei regali, a rotazione. Su TikTok la prima casella è sempre il follow. */
let menuFatto = "";
function menu(ora) {
  const posti = twitch() ? 5 : 4, pagine = Math.ceil(vendita().length / posti), passo = Math.floor(ora / 5000), pagina = passo % pagine;
  const voci = vendita(Math.floor(passo / pagine));
  const questi = voci.slice(pagina * posti, (pagina + 1) * posti), chiave = JSON.stringify([twitch(), questi]);
  if (chiave === menuFatto) return;
  menuFatto = chiave;
  $("menu").replaceChildren(...questi.map(v => {
    const li = crea("li");
    li.append(twitch() ? crea("span", "bit", v.monete) : figura({ id: v.id, emoji: v.icona }), crea("b", "", POTERI[v.potere].nome));
    return li;
  }));
  if (!twitch()) { const li = crea("li", "segui"); li.append(crea("span", "", "Segui"), crea("b", "", POTERI.mini.nome)); $("menu").prepend(li); }
}
function scriviInvito(ora) {
  const giro = inviti(ora), { v, testo: frase } = giro[Math.floor(ora / 3500) % giro.length];
  for (const e of palco.querySelectorAll(".invito")) {
    if (e.dataset.frase === frase) continue;
    e.dataset.frase = frase;
    e.replaceChildren(...(v && !twitch() ? [figura({ id: v.id, emoji: v.icona }), " "] : []), ...frase.split("*").map((t, i) => i % 2 ? crea("b", "", t) : t));
  }
}

let ultimaScritta = 0;
function scritte(ora) {
  if (palco.dataset.stato !== gara.stato) { palco.dataset.stato = gara.stato; listaVecchia = true; }
  if (ora - ultimaScritta < 120) return;
  ultimaScritta = ora;
  const r = gara.regole, PAROLA = r.parola.toUpperCase();
  scriviInvito(ora);
  menu(ora);
  if (gara.stato === "attesa") {
    palco.querySelectorAll(".parola").forEach(e => scrivi(e, r.parola));
    scrivi($("dentro"), gara.giocatori.size);
    scrivi($("massimo"), r.massimo);
    const m = gara.mappa;
    scrivi($("mappaNome").firstElementChild, m.nome);
    scrivi($("mappaNome").lastElementChild, m.speciale ? `${m.speciale.nome}: ${m.speciale.spiega}` : `Mappa numero ${gara.numero}`);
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
    $("like").firstElementChild.style.transform = `scaleX(${Math.min(1, gara.like / r.like)})`;
    scrivi($("like").lastElementChild, `Like ${gara.like}/${r.like}`);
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
  const s = spazio, orizzontale = scelte.formato === "orizzontale", forma = orizzontale ? 16 / 9 : 9 / 16;
  const w = Math.floor(Math.min(s.clientWidth, s.clientHeight * forma)), h = Math.floor(w / forma);
  palco.style.width = w + "px"; palco.style.height = h + "px";
  palco.classList.toggle("orizzontale", orizzontale);
  palco.classList.toggle("conlike", scelte.fonte === "tiktok");
  const lw = orizzontale ? w * 0.64 : w;
  $("pista").style.width = lw + "px"; $("pista").style.height = h + "px";
  disegno.misura(lw, h);
}
new ResizeObserver(misura).observe(spazio);

// ---------- finestra per la live: solo il gioco, già nel formato giusto. La regia resta qui. ----------
let vetrina = null;
function apriVetrina() {
  if (vetrina) { vetrina.close(); return; }
  const orizzontale = scelte.formato === "orizzontale";
  const h = orizzontale ? Math.min(720, Math.round((screen.availWidth - 40) * 9 / 16)) : Math.min(1280, screen.availHeight - 90), w = Math.round(orizzontale ? h * 16 / 9 : h * 9 / 16);
  const f = window.open("", "biglie-live", `popup,width=${w},height=${h},left=20,top=0`);
  if (!f) { alert("Il browser ha bloccato la finestra. Consenti i popup per questa pagina e riprova."); return; }
  vetrina = f;
  const d = f.document;
  d.title = "Corsa di biglie LIVE";
  d.documentElement.lang = "it";
  const base = d.createElement("base");
  base.href = location.href;
  d.head.append(base, ...[...document.querySelectorAll("style, link[rel=stylesheet]")].map(e => d.importNode(e, true)));
  d.body.className = "vetrina";
  d.body.append(spazio);
  corpo.classList.add("fuori");
  corpo.classList.remove("pulito");
  $("vetrina").textContent = "Riporta qui il gioco";
  f.addEventListener("resize", misura);
  f.addEventListener("pagehide", chiudiVetrina);
  d.querySelector("link")?.addEventListener("load", misura);
  misura();
  gira();
}
function chiudiVetrina() {
  if (!vetrina) return;
  vetrina = null;
  corpo.prepend(spazio);
  corpo.classList.remove("fuori");
  $("vetrina").textContent = "Apri la finestra per la live";
  misura();
  gira();
}
$("vetrina").onclick = apriVetrina;
addEventListener("pagehide", () => vetrina?.close());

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
  $("azzera").disabled = !gara.vittorie.size && !gara.donatori.size;
  $("parti").disabled = gara.stato !== "attesa" || !gara.giocatori.size;
}

const pulito = si => { corpo.classList.toggle("pulito", si); listaVecchia = true; };
$("nascondi").onclick = () => pulito(true);
$("mostra").onclick = () => pulito(false);
addEventListener("keydown", e => {
  suoni.sveglia();
  if (e.target.closest?.("input, select") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === "r" && !vetrina) pulito(!corpo.classList.contains("pulito"));
});
addEventListener("pointerdown", suoni.sveglia);
let fermo;
addEventListener("pointermove", () => { corpo.classList.add("mosso"); clearTimeout(fermo); fermo = setTimeout(() => corpo.classList.remove("mosso"), 2000); });

$("parti").onclick = () => gara.parti();
$("mappa").onclick = () => gara.cambiaMappa();
$("azzera").onclick = () => { if (confirm("Azzero vittorie e donatori di tutti?")) { gara.vittorie.clear(); gara.donatori.clear(); listaVecchia = true; salva(); } };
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
regola("bot", "bot", intero(0, 50));
regola("attesa", "attesa", intero(5, 600));
regola("lunghezza", "lunghezza", v => v);
regola("like", "like", intero(10, 100000));
for (const [id, dove, chiave] of [["scatole", gara.regole, "scatole"], ["speciali", gara.regole, "speciali"], ["urla", scelte, "urla"], ["pubblico", scelte, "pubblico"]]) {
  $("r-" + id).checked = dove[chiave];
  $("r-" + id).onchange = e => { dove[chiave] = e.target.checked; suoni.conPubblico(scelte.pubblico); salva(); };
}

// prove: su qualcuno che sta giocando, o su un giocatore finto se non c'è nessuno
function cavia() {
  if (!gara.giocatori.size && gara.stato === "attesa") finti(1);
  const vivi = [...gara.giocatori.values()].filter(g => g.biglia.arrivo == null);
  return vivi[Math.floor(Math.random() * vivi.length)] ?? null;
}
const opzione = (valore, testo) => { const o = crea("option", "", testo); o.value = valore; return o; };
for (const base of LISTINO) {
  const { id } = base, mia = () => gara.voci.find(v => v.id === id);
  const riga = crea("div", "voce"), titolo = crea("span"), quale = crea("select"), quanto = crea("input"), prova = crea("button", "", "Prova");
  titolo.append(figura({ id, emoji: base.icona }), " " + base.regalo);
  quale.append(...Object.entries(POTERI).map(([p, v]) => opzione(p, v.nome)));
  const scriviRiga = () => { quale.value = mia().potere; quanto.value = mia().monete; riga.title = POTERI[mia().potere].spiega; };
  quale.setAttribute("aria-label", "Potere di " + base.regalo);
  quanto.type = "number"; quanto.min = 1; quanto.max = 100000; quanto.setAttribute("aria-label", "Monete di " + base.regalo);
  quale.onchange = quanto.onchange = () => {
    const monete = intero(1, 100000)(quanto.value) ?? mia().monete, potere = quale.value;
    if (monete === base.monete && potere === base.potere) delete gara.regole.regali[id];
    else gara.regole.regali[id] = { potere, monete };
    menuFatto = ""; scriviRiga(); salva();
  };
  prova.type = "button"; prova.setAttribute("aria-label", "Prova " + base.regalo);
  prova.onclick = () => {
    const g = cavia(), v = mia();
    if (g) gara.dono({ id: g.id, nome: g.nome, foto: g.foto, monete: v.monete, regalo: v.regalo }, true);
  };
  riga.append(titolo, quale, quanto, prova);
  $("prezzi").append(riga);
  scriviRiga();
}

// regali arrivati in live con un nome che non conosco: da qui si dice a quale corrispondono
function segnaSconosciuto({ regalo, unitario }) {
  const nome = normale(regalo);
  if (!nome || scelte.sconosciuti.some(x => x.nome === nome)) return;
  scelte.sconosciuti = [{ nome, regalo: String(regalo).slice(0, 40), monete: unitario }, ...scelte.sconosciuti].slice(0, 30);
  mostraSconosciuti();
}
function mostraSconosciuti() {
  $("sconosciuti").hidden = !scelte.sconosciuti.length;
  $("sconosciuti").querySelector("div").replaceChildren(...scelte.sconosciuti.map(x => {
    const riga = crea("label", "", `${x.regalo} (${x.monete})`), quale = crea("select");
    quale.append(opzione("", "Vale per le monete"), ...LISTINO.map(v => opzione(v.id, `${v.regalo} (${v.monete})`)));
    quale.value = gara.regole.abbinati[x.nome] ?? "";
    quale.onchange = () => { if (quale.value) gara.regole.abbinati[x.nome] = quale.value; else delete gara.regole.abbinati[x.nome]; salva(); };
    riga.append(quale);
    return riga;
  }));
}
mostraSconosciuti();
$("provaFollow").onclick = () => { const g = cavia(); if (g) gara.ringrazia("follow", { id: g.id, nome: g.nome, foto: g.foto }, true); };
$("provaLike").onclick = () => gara.metteLike(gara.regole.like);

$("r-formato").value = scelte.formato;
$("r-formato").onchange = e => { scelte.formato = e.target.value; misura(); salva(); };
// voci: il browser le carica con calma e avvisa quando ci sono
function mostraVoci() {
  const lista = suoni.voci();
  $("r-voce").replaceChildren(opzione("", lista[0] ? `La migliore (${lista[0].name.replace(/ - .*/, "")})` : "Nessuna voce italiana"), ...lista.map(v => opzione(v.name, v.name.replace(/ - .*/, ""))));
  $("r-voce").value = lista.some(v => v.name === scelte.voce) ? scelte.voce : "";
  $("aiutoVoce").hidden = lista.some(suoni.naturale);
}
mostraVoci();
window.speechSynthesis?.addEventListener?.("voiceschanged", mostraVoci);
$("r-voce").onchange = e => { scelte.voce = e.target.value; salva(); provaVoce(); };
const provaVoce = () => { window.speechSynthesis?.cancel(); suoni.parla("Rosa! Grazie Giulia!", scelte.voce); };
$("provaVoce").onclick = provaVoce;
suoni.conPubblico(scelte.pubblico);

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
function ricevi(m) {
  if (m.tipo === "dono") gara.dono(m);
  else if (m.tipo === "follow" || m.tipo === "condivide") gara.ringrazia(m.tipo, m);
  else if (m.tipo === "like") gara.metteLike(m.quanti);
  if (m.testo == null) return;
  const comando = leggiComando(m.testo);
  if (comando) gara.comanda(m.id, comando);
  else if (vuoleEntrare(m.testo, gara.regole.parola)) gara.iscrivi(m);
}
function attacca() {
  scollega?.();
  scollega = collega(scelte.fonte, scelte.canale, ricevi, statoChat);
  if (scelte.fonte === "twitch" && !scelte.canale.trim()) scollega = null;
  mostraFonte();
}
document.querySelectorAll("[name=fonte]").forEach(r => { r.onchange = () => { scelte.fonte = r.value; stacca(); misura(); salva(); }; });
$("canale").value = scelte.canale;
$("canale").oninput = e => { scelte.canale = e.target.value; salva(); };
$("collega").onclick = () => scollega ? stacca() : attacca();
mostraFonte();
if (url.get("chat")) attacca();

// ---------- quanto va veloce il gioco, e perché rallenta ----------
function senzaScheda() {
  try {
    const g = document.createElement("canvas").getContext("webgl"), i = g?.getExtension("WEBGL_debug_renderer_info");
    return !g || /swiftshader|software|basic render|llvmpipe/i.test(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER));
  } catch { return false; }
}
const lentoDaSolo = senzaScheda();
setInterval(() => {
  if (!disegno.media || corpo.classList.contains("pulito")) return;
  const fps = Math.round(1 / disegno.media), t = $("pista");
  scrivi($("andatura"), `Va a ${fps} fotogrammi al secondo, ${t.width} x ${t.height}.` + (lentoDaSolo ? " Il browser non usa la scheda grafica: nelle impostazioni, sezione Sistema, attiva l'accelerazione grafica e riavvialo."
    : fps < 45 ? " È lento: collega il caricatore, spegni il risparmio energetico del browser e chiudi le altre schede." : ""));
}, 1000);

// ---------- ciclo ----------
colora();
misura();
let prima = performance.now(), turno = 0;
/** I fotogrammi li scandisce la finestra in cui si vede il gioco: quando cambia, il ciclo riparte da lì. */
function gira() {
  const mio = ++turno, f = vetrina ?? window, scarto = f.performance.timeOrigin - performance.timeOrigin; // ogni finestra ha il suo orologio
  const ciclo = t => {
    if (mio !== turno) return;
    f.requestAnimationFrame(ciclo);
    const ora = t + scarto, dt = Math.min(0.1, Math.max(0, (ora - prima) / 1000));
    prima = ora;
    gara.avanza(dt);
    disegno.fotogramma(gara, dt);
    scritte(ora);
    giraAnnunci(ora);
  };
  f.requestAnimationFrame(ciclo);
}
document.fonts.load('20px "Archivo Black"').catch(() => {}).finally(() => gira());

// lo schermo non si spegne durante la live
const sveglio = () => { if (!document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); };
document.addEventListener("visibilitychange", sveglio);
sveglio();
