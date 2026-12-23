// Svolgimento della partita: attesa → via → corsa → podio, e da capo.
import { Mondo, PASSO, casuale, LARGHEZZA } from "./fisica.js";
import { creaMappa } from "./mappe.js";

export const REGOLE = { parola: "me", massimo: 50, minimo: 2, attesa: 45, podio: 14, lunghezza: "media" };
const CONTO_VIA = 3;
const LIMITE_CORSA = 180;
const CODA_MAX = 500;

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
    this.regole = { ...REGOLE, ...regole };
    this.avvisa = avvisa;
    this.caso = caso;
    this.coda = new Map();
    this.banditi = new Set();
    this.vittorie = new Map();
    this.nuova();
  }

  nuova(seme = Math.floor(this.caso() * 1e9)) {
    this.stato = "attesa";
    this.mappa = creaMappa(seme, this.regole.lunghezza);
    this.mondo = new Mondo(this.mappa, casuale(Math.floor(this.caso() * 1e9)));
    this.giocatori = new Map();
    this.arrivi = [];
    this.podio = [];
    this.conto = null;
    this.fine = null;
    this.avanzo = 0;
    // la misura delle biglie resta uguale per tutta la gara, anche se si cambiano le regole
    this.raggio = Math.max(14, Math.min(28, 27 * Math.sqrt(50 / Math.max(50, this.regole.massimo))));
    this.avvisa("nuova");
    for (const p of [...this.coda.values()]) {
      if (this.giocatori.size >= this.regole.massimo) break;
      this.coda.delete(p.id);
      this.metti(p);
    }
  }

  /** Ricomincia con un'altra mappa, tenendo chi era già dentro. */
  cambiaMappa() {
    const dentro = [...this.giocatori.values()].map(({ id, nome, foto, colore }) => [id, { id, nome, foto, colore }]);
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
    const g = { ...p, biglia: this.mondo.aggiungi(r, x, y) };
    this.giocatori.set(p.id, g);
    if (this.conto == null && this.giocatori.size >= this.regole.minimo) this.conto = this.regole.attesa;
    this.avvisa("entra", g);
    if (this.giocatori.size >= this.regole.massimo) this.conto = Math.min(this.conto ?? 2.5, 2.5);
  }

  /** Toglie un giocatore e non lo fa più rientrare (nomi offensivi, disturbatori). */
  togli(id) {
    this.banditi.add(id);
    this.coda.delete(id);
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
    const prima = this.conto;
    if (this.conto != null) this.conto -= dt;

    if (this.stato === "attesa" && this.conto != null && this.conto <= 0) this.parti();
    else if (this.stato === "via") {
      if (Math.ceil(this.conto) < Math.ceil(prima) && this.conto > 0) this.avvisa("conto", Math.ceil(this.conto));
      if (this.conto <= 0) {
        this.stato = "corsa"; this.conto = null; this.inizio = this.mondo.t;
        this.mondo.apriCancello();
        this.avvisa("via");
      }
    } else if (this.stato === "podio" && this.conto <= 0) { this.nuova(); return; }

    this.avanzo = Math.min(this.avanzo + dt, 0.06);
    while (this.avanzo >= PASSO) {
      this.avanzo -= PASSO;
      this.mondo.passo();
      if (this.mondo.urti.length) this.avvisa("urti", this.mondo.urti);
      if (this.stato === "corsa") this.controllaArrivi();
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
    const v = this.vittorie.get(g.id) ?? { nome: g.nome, colore: g.colore, n: 0 };
    this.vittorie.set(g.id, { nome: g.nome, colore: g.colore, n: v.n + 1 });
    this.avvisa("vince", g);
  }
}
