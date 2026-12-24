// Svolgimento della partita: attesa → via → corsa → podio, e da capo.
import { Mondo, PASSO, casuale, LARGHEZZA } from "./fisica.js";
import { creaMappa } from "./mappe.js";
import { BOT } from "./bot.js";
import { DESTINI, LISTINO, POTERI, REGALI_DA_RE, SORPRESE, listino, riconosci, scegli } from "./poteri.js";

export const REGOLE = { bot: 0, parola: "me", massimo: 50, minimo: 2, attesa: 45, podio: 14, lunghezza: "media", speciali: true, scatole: true, like: 300, regali: {}, abbinati: {} };
const CONTO_VIA = 3;
const LIMITE_CORSA = 240;
const CODA_MAX = 500;
const VALORE = {};                 // quanto costa ogni potere
for (const v of LISTINO) VALORE[v.potere] ??= v.monete;
const OGNI_SCAMBIO = 8;             // regola "scambi"
const SALVO = 30;                  // regali da queste monete in su: niente botole e geyser fino all'arrivo
const RIPOSO_COMANDO = 3;          // secondi tra un comando e l'altro della stessa persona
const RIPOSO_SORPRESA = 7;
const RIPOSO_PICCOLI = 6;          // pausa tra due poteri da una moneta della stessa persona

const PALETTE = ["#ff4d4d", "#ff9f1c", "#ffe14d", "#7bd84a", "#1fbf8f", "#36c5f0", "#3d6bff", "#8b5cf6", "#e056c1", "#ff8fab", "#ffffff", "#2b2b33"];

/** Vero se il messaggio è solo la parola d'ingresso ("me", "ME!!", "me me 🙋"). */
export function vuoleEntrare(testo, parola) {
  const parole = String(testo ?? "").normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const giusta = String(parola).trim().normalize("NFC").toLowerCase();
  return giusta !== "" && parole.length > 0 && parole.every(p => p === giusta);
}

export function pulisciNome(nome) {
  const s = String(nome ?? "").replace(/[\p{C}\p{Z}]+/gu, " ").trim() || "Anonimo";
  const lettere = [...s];
  return lettere.length > 16 ? lettere.slice(0, 15).join("") + "…" : s;
}

function coloreDi(id) {
  let h = 7;
  for (const c of String(id)) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export class Gara {
  /** avvisa(evento, dati) viene chiamata quando succede qualcosa da mostrare o far sentire. */
  constructor(regole = {}, avvisa = () => {}, caso = Math.random) {
    this.regole = { ...REGOLE, ...regole, regali: { ...regole.regali }, abbinati: { ...regole.abbinati } };
    this.avvisa = avvisa;
    this.caso = caso;
    this.coda = new Map();
    this.banditi = new Set();
    this.vittorie = new Map();
    this.donatori = new Map();
    this.premiati = new Set();     // follow e condivisioni già premiati
    this.scorta = new Map();       // poteri in attesa di essere usati, per persona
    this.like = 0;
    this.nuova();
  }

  nuova(seme = Math.floor(this.caso() * 1e9)) {
    this.stato = "attesa";
    // la mappa di prima serve a non ripetere gli stessi tratti, ambiente e regola
    this.mappa = creaMappa(seme, { lunghezza: this.regole.lunghezza, speciali: this.regole.speciali, evita: this.mappa });
    this.numero = (this.numero ?? 0) + 1;
    this.mondo = new Mondo(this.mappa, casuale(Math.floor(this.caso() * 1e9)));
    this.giocatori = new Map();
    this.arrivi = [];
    this.podio = [];
    this.conto = null;
    this.fine = null;
    this.avanzo = 0;
    // la misura delle biglie resta uguale per tutta la gara, anche se si cambiano le regole
    this.raggio = Math.max(14, Math.min(28, 27 * Math.sqrt(50 / Math.max(50, this.regole.massimo)))) * (this.mappa.speciale?.raggio ?? 1);
    this.avvisa("nuova");
    for (const p of [...this.coda.values()]) {
      if (this.giocatori.size >= this.regole.massimo) break;
      this.coda.delete(p.id);
      this.metti(p);
    }
  }

  /** Ricomincia con un'altra mappa, tenendo chi era già dentro. */
  cambiaMappa() {
    const dentro = [...this.giocatori.values()].filter(g => !g.bot).map(({ id, nome, foto, colore }) => [id, { id, nome, foto, colore }]);
    this.coda = new Map([...dentro, ...this.coda]);
    this.nuova();
  }

  /** Restituisce "dentro", "coda", "gia" (già iscritto) o "no". */
  iscrivi({ id, nome, foto = null }) {
    id = String(id);
    if (!id || this.banditi.has(id)) return "no";
    const p = { id, nome: pulisciNome(nome), foto, colore: coloreDi(id) };
    if (this.stato === "attesa") {
      if (this.giocatori.has(id)) return "gia";
      if (this.giocatori.size >= Math.min(this.regole.bot, this.regole.massimo - 1)) this.viaUnBot(); // lascia il posto a una persona
      if (this.giocatori.size < this.regole.massimo) { this.metti(p); return "dentro"; }
    }
    if (this.coda.has(id)) return "gia";
    if (this.coda.size >= CODA_MAX) return "no";
    this.coda.set(id, p);
    this.avvisa("coda", p);
    return "coda";
  }

  metti(p) {
    const r = this.raggio;
    // chi entra insieme parte ad altezze diverse, così non si sovrappone
    const y = -260 - (this.giocatori.size % 10) * r * 2.2;
    const x = 60 + r + this.caso() * (LARGHEZZA - 120 - 2 * r);
    const g = { ...p, biglia: this.mondo.aggiungi(r, x, y), prossimoPotere: 0, prossimoPiccolo: 0, prossimoComando: 0 };
    this.giocatori.set(p.id, g);
    if (this.conto == null && this.giocatori.size >= this.regole.minimo) this.conto = this.regole.attesa;
    this.avvisa("entra", g);
    if (this.giocatori.size >= this.regole.massimo) this.conto = Math.min(this.conto ?? 2.5, 2.5);
  }

  /** Toglie un giocatore e non lo fa più rientrare (nomi offensivi, disturbatori). */
  togli(id) {
    this.banditi.add(id);
    this.leva(id);
  }

  viaUnBot() {
    const b = [...this.giocatori.values()].findLast(g => g.bot);
    if (b) this.leva(b.id);
  }

  /** Quando c'è poca gente fa entrare i bot, uno alla volta. In gara ogni tanto saltano. */
  muoviBot(dt) {
    if ((this.pausaBot = (this.pausaBot ?? 1) - dt) > 0) return;
    this.pausaBot = 0.4 + this.caso() * 1.8;
    if (this.stato === "attesa" && this.giocatori.size < Math.min(this.regole.bot, this.regole.massimo - 1)) {
      const liberi = BOT.filter(b => !this.giocatori.has(b.id) && !this.banditi.has(b.id));
      const b = liberi[Math.floor(this.caso() * liberi.length)];
      if (b) this.metti({ ...b, colore: coloreDi(b.id) });
    } else if (this.stato === "corsa") {
      const bot = [...this.giocatori.values()].filter(g => g.bot), b = bot[Math.floor(this.caso() * bot.length)];
      if (b) this.comanda(b.id, ["salta", "sx", "dx"][Math.floor(this.caso() * 3)]);
    }
  }

  leva(id) {
    this.coda.delete(id);
    this.scorta.delete(id);
    this.donatori.delete(id);
    const g = this.giocatori.get(id);
    if (g) {
      this.giocatori.delete(id);
      this.mondo.biglie = this.mondo.biglie.filter(b => b !== g.biglia);
      this.mondo.ordine = null;
      this.arrivi = this.arrivi.filter(a => a !== g);
      this.podio = this.podio.filter(a => a !== g);
    }
    if (this.stato === "attesa" && this.giocatori.size < this.regole.minimo) this.conto = null;
  }

  parti() {
    if (this.stato !== "attesa" || this.giocatori.size < 1) return false;
    this.stato = "via";
    this.conto = CONTO_VIA;
    this.avvisa("conto", CONTO_VIA);
    return true;
  }

  /** Dal primo all'ultimo: prima chi è arrivato, poi chi è più in basso. */
  classifica() {
    const inPista = [...this.giocatori.values()].filter(g => g.biglia.arrivo == null).sort((a, b) => b.biglia.y - a.biglia.y);
    return [...this.arrivi, ...inPista];
  }

  avanza(dt) {
    if (this.regole.bot) this.muoviBot(dt);
    const prima = this.conto;
    if (this.conto != null) this.conto -= dt;

    if (this.stato === "attesa" && this.conto != null && this.conto <= 0) this.parti();
    else if (this.stato === "via") {
      if (Math.ceil(this.conto) < Math.ceil(prima) && this.conto > 0) this.avvisa("conto", Math.ceil(this.conto));
      if (this.conto <= 0) {
        this.stato = "corsa"; this.conto = null; this.inizio = this.mondo.t;
        this.mondo.apriCancello();
        this.prossimaSorpresa = this.mondo.t + 4;
        this.prossimoScambio = this.mondo.t + OGNI_SCAMBIO;
        for (const g of this.giocatori.values()) g.prossimoPotere = this.mondo.t + 1.2 + this.caso() * 1.5;
        this.avvisa("via");
      }
    } else if (this.stato === "podio" && this.conto <= 0) { this.nuova(); return; }

    this.avanzo = Math.min(this.avanzo + dt, 0.06);
    while (this.avanzo >= PASSO) {
      this.avanzo -= PASSO;
      this.mondo.passo();
      if (this.mondo.urti.length) this.avvisa("urti", this.mondo.urti);
      if (this.mondo.passaggi.length) this.avvisa("portale");
      if (this.mondo.risalite.length) this.risalgono();
      if (this.stato === "corsa") {
        const r = this.mondo.ritrovo;
        if (r && r.da === this.mondo.t) this.avvisa("ritrovo", false);
        else if (r && r.aperto === this.mondo.t) this.avvisa("ritrovo", true);
        this.controllaPoteri(); this.controllaArrivi(); }
    }
  }

  /** Qualcuno è stato rimandato su: se era in testa lo si annuncia. */
  risalgono() {
    for (const { b, da } of this.mondo.risalite) {
      const altri = this.mondo.biglie.some(x => x !== b && x.arrivo == null && x.y > da);
      const g = [...this.giocatori.values()].find(x => x.biglia === b);
      if (g) this.avvisa("risale", { g, primo: !altri });
    }
  }

  // ---------- interazioni della chat ----------

  /** Follow o condivisione: un mini turbo in regalo, una volta sola a persona. */
  ringrazia(tipo, chi, prova = false) {
    const chiave = tipo + ":" + chi.id;
    if (this.banditi.has(String(chi.id)) || (!prova && this.premiati.has(chiave))) return false;
    if (!prova) this.premiati.add(chiave);
    this.accredita(chi, "mini");
    this.avvisa(tipo, { ...chi, nome: pulisciNome(chi.nome), colore: coloreDi(chi.id) });
    return true;
  }

  /** Regali e poteri in vigore, con le modifiche della regia. */
  get voci() { return listino(this.regole.regali, this.regole.abbinati); }

  /** Regalo: il potere dipende da quale regalo è. Chi non era in gara ci entra. */
  dono({ monete, unitario = monete, regalo = "", icona = null, ...chi }, prova = false) {
    const id = String(chi.id);
    if (this.banditi.has(id) || !(monete > 0)) return null;
    const potere = scegli({ regalo, monete, unitario }, this.voci)?.potere ?? null;
    if (!prova) {
      const d = this.donatori.get(id) ?? { monete: 0, re: false };
      this.donatori.set(id, { nome: pulisciNome(chi.nome), monete: d.monete + monete, re: d.re || REGALI_DA_RE.includes(potere) });
    }
    if (potere) this.accredita(chi, potere);
    this.avvisa("dono", { ...chi, nome: pulisciNome(chi.nome), colore: coloreDi(id), monete, unitario, regalo, icona, potere, prova, suo: riconosci(regalo, unitario, this.voci) });
    return potere;
  }

  accredita(chi, potere) {
    const id = String(chi.id), g = this.giocatori.get(id);
    if (!g || g.biglia.arrivo != null) this.iscrivi(chi);
    const lista = this.scorta.get(id) ?? [];
    if (POTERI[potere].piccolo && lista.includes(potere)) return;
    // prima i regali più preziosi; oltre i sei in attesa si perdono i più piccoli
    lista.push(potere);
    lista.sort((a, b) => (VALORE[b] ?? 0) - (VALORE[a] ?? 0));
    this.scorta.set(id, lista.slice(0, 6));
  }

  metteLike(n) {
    // fuori gara la barra si riempie al massimo una volta
    if (n > 0) this.like = Math.min(this.like + n, this.regole.like);
  }

  /** Salta, sinistra o destra. Restituisce true se la biglia ha obbedito. */
  comanda(id, comando) {
    const g = this.giocatori.get(String(id)), t = this.mondo.t;
    if (this.stato !== "corsa" || !g || g.biglia.arrivo != null || t < g.prossimoComando || t < g.biglia.gelo) return false;
    g.prossimoComando = t + (this.mappa.speciale?.riposo ?? RIPOSO_COMANDO);
    const b = g.biglia;
    if (comando === "salta") b.vy = Math.min(b.vy, 0) - 400;
    else { b.vx += comando === "sx" ? -430 : 430; b.vy -= 130; }
    g.detto = { comando, t };
    this.avvisa("comando", g);
    return true;
  }

  usa(g, potere) {
    if (potere === "destino") {
      potere = DESTINI[Math.floor(this.caso() * DESTINI.length)];
      this.avvisa("destino", { g, potere });
    }
    const b = g.biglia, t = this.mondo.t, fine = t + POTERI[potere].durata;
    g.prossimoPotere = fine + 0.4;
    const vivi = () => this.classifica().filter(x => x.biglia.arrivo == null);
    if (potere === "mini") b.mini = fine;
    else if (potere === "turbo" || potere === "superturbo") b.turbo = fine;
    else if (potere === "scudo") b.scudo = fine;
    else if (potere === "protetto") { b.turbo = fine; b.scudo = t + 6; }
    else if (potere === "decollo") b.razzo = fine;
    else if (potere === "dino") b.gigante = fine;
    else if (potere === "fuochi") this.mondo.esplodi(b, 450, 800);
    else if (potere === "superbomba") { this.mondo.esplodi(b, 1200, 1100); b.turbo = fine; }
    else if (potere === "calma") this.mondo.calma = { b, fino: fine };
    else if (["neve", "calcio", "pugno", "ricercato", "canna"].includes(potere)) {
      const lista = vivi(), i = lista.indexOf(g), primo = lista[i === 0 ? 1 : 0];
      // chi sta davanti, dal più vicino; chi è già primo se la prende con chi lo insegue
      const vicini = i > 0 ? lista.slice(0, i).reverse() : lista.slice(1);
      if (!vicini.length) b.turbo = t + 1;
      else if (potere === "neve") this.gela(vicini[0], t + 1.2);
      else if (potere === "calcio") this.mondo.respingi(vicini[0].biglia, 900);
      else if (potere === "pugno") for (const x of vicini.slice(0, 3)) this.mondo.respingi(x.biglia, 800);
      else if (potere === "ricercato") this.gela(primo, t + 3.5);
      else if (i > 0) this.mondo.tira(primo.biglia, b);
      if (potere === "neve" || potere === "ricercato") g.fulmine = { t, colpiti: potere === "neve" ? vicini.slice(0, 1) : [primo], neve: potere === "neve" };
      if (potere === "canna" && i > 0) g.lenza = { t, primo };
      if (potere === "canna" || potere === "ricercato") b.turbo = t + 5;
      if (potere === "pugno") b.turbo = t + 2;
    }
    else if (potere === "nuvola") this.mondo.nuvole.push({ x: b.x, y: b.y, r: 190, fino: t + 5, b });
    else if (potere === "festa") for (const x of vivi()) x.biglia.turbo = Math.max(x.biglia.turbo, fine);
    else if (potere === "scambio" || potere === "sorpasso") {
      const lista = vivi(), i = lista.indexOf(g), j = potere === "sorpasso" ? 0 : Math.max(0, i - 10);
      if (i > 0) this.mondo.scambia(b, lista[j].biglia);
      else b.turbo = t + 3; // è già in testa: allunga
    }
    else if (potere === "galassia") { g.re = true; this.mondo.buco = { b, fino: fine }; b.turbo = fine; }
    else if (potere === "leone") { g.re = true; this.mondo.esplodi(b, 900, 900); b.gigante = fine; b.razzo = t + 4.5; }
    else if (potere === "gigante") b.gigante = fine;
    else if (potere === "razzo") b.razzo = fine;
    else if (potere === "re") { g.re = true; b.gigante = fine; b.razzo = t + 2.2; }
    else if (potere === "bomba") this.mondo.esplodi(b, 280, 620);
    else if (potere === "fulmine" || potere === "raffica") {
      // prima chi sta davanti, a partire dal più vicino; se non basta, chi insegue
      const lista = vivi(), i = lista.indexOf(g), tanti = potere === "raffica";
      const colpiti = [...lista.slice(0, i).reverse(), ...lista.slice(i + 1)].slice(0, tanti ? 10 : 3);
      for (const c of colpiti) this.gela(c, t + (tanti ? 2.5 : 1.8));
      g.fulmine = { t, colpiti };
    }
    this.avvisa("potere", { g, potere });
  }

  gela(g, fino) { if (this.mondo.t >= g.biglia.razzo && this.mondo.t >= g.biglia.scudo) g.biglia.gelo = fino; }

  sorpresa(tipo) {
    const m = this.mondo;
    if (tipo === "terremoto") for (const b of m.biglie) { if (b.arrivo == null && m.t >= b.scudo) { b.vx += (this.caso() - 0.5) * 1100; b.vy -= 150 + this.caso() * 300; } }
    else if (tipo === "vento") { m.vento = this.caso() < 0.5 ? -800 : 800; m.ventoFino = m.t + 2.5; }
    else if (tipo === "risalita") for (const g of this.classifica().filter(x => x.biglia.arrivo == null).slice(0, 5)) m.risali(g.biglia, 1.1);
    else for (const g of this.classifica().filter(x => x.biglia.arrivo == null).slice(0, 3)) this.gela(g, m.t + 2.2);
    this.avvisa("sorpresa", tipo);
  }

  controllaPoteri() {
    const t = this.mondo.t;
    if (this.like >= this.regole.like && t >= this.prossimaSorpresa && !this.arrivi.length) {
      this.like = 0;
      this.prossimaSorpresa = t + RIPOSO_SORPRESA;
      const tipi = Object.keys(SORPRESE);
      this.sorpresa(tipi[Math.floor(this.caso() * tipi.length)]);
    }
    if (this.mappa.speciale?.scambi && t >= this.prossimoScambio) {
      this.prossimoScambio = t + OGNI_SCAMBIO;
      const lista = this.classifica().filter(x => x.biglia.arrivo == null);
      if (lista.length > 2 && !this.arrivi.length) { this.mondo.scambia(lista[0].biglia, lista[Math.min(9, lista.length - 1)].biglia); this.avvisa("potere", { g: lista[0], potere: "scambio" }); }
    }
    for (const g of this.giocatori.values()) {
      const b = g.biglia;
      // chi è fermo alla ripartenza tiene i poteri per dopo: lì andrebbero sprecati
      if (b.arrivo != null || t < g.prossimoPotere || t < b.gelo || t < b.sale || this.mondo.aspetta(b)) continue;
      const lista = this.scorta.get(g.id) ?? [], i = lista.findIndex(p => !POTERI[p].piccolo || t >= g.prossimoPiccolo);
      if (i >= 0) {
        const [potere] = lista.splice(i, 1);
        if (POTERI[potere].piccolo) g.prossimoPiccolo = t + POTERI[potere].durata + RIPOSO_PICCOLI;
        if (VALORE[potere] >= SALVO) b.salvo = true;
        this.usa(g, potere);
        continue;
      }
      if (!this.regole.scatole) continue;
      for (const s of this.mappa.scatole) {
        if (t < s.torna || Math.abs(s.y - b.y) > s.r + b.r || Math.hypot(s.x - b.x, s.y - b.y) > s.r + b.r) continue;
        s.torna = t + 2.5;
        // a chi è indietro capitano i poteri migliori
        const posto = this.classifica().indexOf(g) / this.giocatori.size;
        const sacco = posto < 0.25 ? ["bomba", "scudo", "turbo", "nuvola"] : posto < 0.6 ? ["turbo", "gigante", "bomba", "fulmine", "neve", "calcio", "nuvola"] : ["superturbo", "fulmine", "razzo", "gigante", "scambio", "pugno", "destino"];
        this.usa(g, sacco[Math.floor(this.caso() * sacco.length)]);
        break;
      }
    }
  }

  get tempo() { return this.stato === "corsa" ? this.mondo.t - this.inizio : 0; }

  controllaArrivi() {
    for (const g of this.giocatori.values()) {
      if (g.biglia.arrivo == null && g.biglia.y >= this.mappa.traguardo) {
        g.biglia.arrivo = this.mondo.t - this.inizio;
        this.arrivi.push(g);
        if (this.arrivi.length === 1) this.vince(g);
      }
    }
    const servono = Math.min(3, this.giocatori.size);
    if (this.arrivi.length >= servono && this.fine == null) this.fine = this.mondo.t + 2.5;
    if ((this.fine != null && this.mondo.t >= this.fine) || this.tempo > LIMITE_CORSA || !this.giocatori.size) {
      this.fine = null;
      if (!this.arrivi.length && this.giocatori.size) this.vince(this.classifica()[0]);
      this.podio = this.classifica().slice(0, 3);
      this.stato = "podio";
      this.conto = this.podio.length ? this.regole.podio : 0;
      this.avvisa("podio", this.podio);
    }
  }

  vince(g) {
    if (g.bot) { this.avvisa("vince", g); return; } // le vittorie dei bot non vanno in classifica
    const v = this.vittorie.get(g.id) ?? { nome: g.nome, colore: g.colore, n: 0 };
    this.vittorie.set(g.id, { nome: g.nome, colore: g.colore, n: v.n + 1 });
    this.avvisa("vince", g);
  }
}
