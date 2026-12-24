// Disegno della pista su canvas. Legge lo stato della gara e lo lascia com'è.
import { LARGHEZZA, BORDO, PASSO, attivo, muovi, velNastro } from "./fisica.js";
import { Y_CANCELLO } from "./mappe.js";

const LATO = 128;                  // lato del disegno di una biglia, poi portato alla misura dello schermo
const STRISCIA = 256;              // altezza in pixel delle strisce di sfondo
const figurine = new WeakMap();
const foto = new Map();
const etichette = new Map();       // nomi già disegnati: scriverli da capo a ogni fotogramma costa troppo

// La live non mostra più di così: oltre, si sprecano pixel e il computer va a scatti.
const LARGO_MAX = { verticale: 1080, orizzontale: 1230 };
const QUALITA = [1, 0.85, 0.72], LARGO_MIN = 480;

function etichetta(testo, corpo, scala, colore, bordo) {
  const px = Math.max(8, Math.round(corpo * scala)), chiave = `${testo}|${px}|${colore}|${bordo}`;
  let e = etichette.get(chiave);
  if (!e) {
    if (etichette.size > 800) etichette.clear();
    const tela = document.createElement("canvas"), c = tela.getContext("2d"), font = `700 ${px}px Barlow, sans-serif`, orlo = bordo ? 6 * scala : 0;
    c.font = font;
    const l = c.measureText(testo).width;
    tela.width = Math.ceil(l + orlo * 2 + 4); tela.height = Math.ceil(px * 1.4 + orlo);
    c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    if (bordo) { c.lineWidth = orlo; c.strokeStyle = bordo; c.strokeText(testo, tela.width / 2, tela.height / 2); }
    c.fillStyle = colore; c.fillText(testo, tela.width / 2, tela.height / 2);
    e = { tela: pronta(tela), l: l / scala };
    etichette.set(chiave, e);
  }
  return e;
}

function caricaFoto(url) {
  if (!foto.has(url)) {
    if (foto.size > 600) foto.clear();
    const i = new Image();
    i.referrerPolicy = "no-referrer";
    i.src = url;
    foto.set(url, i);
  }
  return foto.get(url);
}

export function scuro(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 140;
}

/** Immagine pronta e immutabile: il browser la copia molto più in fretta di una tela. */
function pronta(tela) {
  const o = new OffscreenCanvas(tela.width, tela.height);
  o.getContext("2d").drawImage(tela, 0, 0);
  return o.transferToImageBitmap();
}

/** La biglia già disegnata alla misura esatta dello schermo: rimpicciolirla a ogni fotogramma costa troppo. */
function figurina(g, scala) {
  const b = g.biglia, lato = Math.max(12, Math.ceil(2 * b.base * (b.r > b.base * 1.15 ? 1.45 : 1) * scala));
  const img = g.foto ? caricaFoto(g.foto) : null;
  const conFoto = !!(img && img.complete && img.naturalWidth);
  const gia = figurine.get(g);
  if (gia && gia.conFoto === conFoto && gia.lato === lato) return gia.immagine;
  const tela = document.createElement("canvas");
  tela.width = tela.height = lato;
  const c = tela.getContext("2d"), m = LATO / 2;
  c.scale(lato / LATO, lato / LATO);
  c.imageSmoothingQuality = "high";
  c.beginPath(); c.arc(m, m, m - 1, 0, 7); c.fillStyle = "#17181d"; c.fill();
  c.beginPath(); c.arc(m, m, m - 6, 0, 7); c.fillStyle = g.colore; c.fill();
  if (conFoto) {
    c.save();
    c.beginPath(); c.arc(m, m, m - 13, 0, 7); c.clip();
    const l = Math.min(img.naturalWidth, img.naturalHeight), d = LATO - 26;
    c.drawImage(img, (img.naturalWidth - l) / 2, (img.naturalHeight - l) / 2, l, l, 13, 13, d, d);
    c.restore();
  } else {
    c.fillStyle = scuro(g.colore) ? "#fff" : "#17181d";
    c.font = `${LATO * 0.56}px "Archivo Black", sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText([...g.nome][0].toUpperCase(), m, m + LATO * 0.04);
  }
  gia?.immagine.close();
  const immagine = pronta(tela);
  figurine.set(g, { conFoto, lato, immagine });
  return immagine;
}

function trama(c, tema, su, giu) {
  c.strokeStyle = c.fillStyle = tema.segno;
  c.lineWidth = 4;
  c.beginPath();
  if (tema.trama === "piastrelle") {
    for (let x = 100; x < LARGHEZZA; x += 100) { c.moveTo(x, su); c.lineTo(x, giu); }
    for (let y = Math.floor(su / 100) * 100; y < giu; y += 100) { c.moveTo(0, y); c.lineTo(LARGHEZZA, y); }
    c.stroke();
  } else if (tema.trama === "mattoni") {
    for (let r = Math.floor(su / 70); r * 70 < giu; r++) {
      c.moveTo(0, r * 70); c.lineTo(LARGHEZZA, r * 70);
      for (let x = r & 1 ? 0 : 80; x < LARGHEZZA; x += 160) { c.moveTo(x, r * 70); c.lineTo(x, r * 70 + 70); }
    }
    c.stroke();
  } else if (tema.trama === "strisce") {
    for (let r = Math.floor(su / 240); r * 240 < giu; r++) if (r & 1) c.rect(0, r * 240, LARGHEZZA, 240);
    c.fill();
  } else if (tema.trama === "onde") {
    for (let r = Math.floor(su / 90); r * 90 < giu; r++) {
      c.moveTo(0, r * 90);
      for (let x = 0; x < LARGHEZZA; x += 125) c.quadraticCurveTo(x + 62, r * 90 + (x / 125 % 2 ? 26 : -26), x + 125, r * 90);
    }
    c.lineWidth = 9;
    c.stroke();
  } else if (tema.trama === "diagonali") {
    for (let r = Math.floor(su / 170) - 6; r * 170 < giu; r++) { c.moveTo(0, r * 170); c.lineTo(LARGHEZZA, r * 170 + 1000); }
    c.lineWidth = 60;
    c.stroke();
  } else if (tema.trama === "triangoli") {
    for (let r = Math.floor(su / 150); r * 150 < giu; r++) for (let x = r & 1 ? -100 : 0; x < LARGHEZZA; x += 200) {
      c.moveTo(x, r * 150 + 120); c.lineTo(x + 70, r * 150); c.lineTo(x + 140, r * 150 + 120); c.closePath();
    }
    c.fill();
  } else if (tema.trama === "bolle") {
    for (let i = Math.floor(su / 55); i * 55 < giu + 60; i++) {
      const x = ((i * 7919) % 997 + 997) % 997, r = 14 + (((i * 31) % 5) + 5) % 5 * 9;
      c.moveTo(x + r, i * 55); c.arc(x, i * 55, r, 0, 7);
    }
    c.lineWidth = 6;
    c.stroke();
  } else {
    for (let i = Math.floor(su / 40); i * 40 < giu; i++) {
      const x = ((i * 7919) % 997 + 997) % 997, r = 2 + (((i * 31) % 4) + 4) % 4;
      c.moveTo(x + r, i * 40); c.arc(x, i * 40, r, 0, 7);
    }
    c.fill();
  }
}

function sagoma(c, o) {
  c.beginPath();
  if (o.tipo === "seg") {
    c.lineWidth = o.s * 2;
    c.moveTo(o.ax, o.ay); c.lineTo(o.bx, o.by); c.stroke();
  } else { c.arc(o.x, o.y, o.r, 0, 7); c.fill(); }
}

function ostacolo(c, o, tema, t) {
  const vivo = o.moto || o.nastro || o.giro || o.spinta;
  c.strokeStyle = c.fillStyle = o.perno ? tema.ombra : vivo ? tema.mobile : tema.pieno;
  if (o.spinta && o.tipo === "seg") {
    const k = Math.max(0, 1 - (t - (o.colpo ?? -9)) / 0.18);
    sagoma(c, k ? { ...o, s: o.s * (1 + k * 0.7) } : o);
    c.strokeStyle = tema.pieno; c.lineWidth = o.s * 0.7;
    c.beginPath(); c.moveTo(o.ax, o.ay); c.lineTo(o.bx, o.by); c.stroke();
    return;
  }
  if (o.spinta) {
    const da = t - (o.colpo ?? -9), k = da < 0.18 ? 1 + 0.16 * (1 - da / 0.18) : 1;
    c.beginPath(); c.arc(o.x, o.y, o.r * k, 0, 7); c.fill();
    c.fillStyle = tema.pieno;
    c.beginPath(); c.arc(o.x, o.y, o.r * k * 0.62, 0, 7); c.fill();
    c.fillStyle = tema.mobile;
    c.beginPath(); c.arc(o.x, o.y, o.r * k * 0.3, 0, 7); c.fill();
    return;
  }
  sagoma(c, o);
  if (o.giro) {
    c.save();
    c.translate(o.x, o.y); c.rotate(o.giro * t / 3);
    c.strokeStyle = tema.ombra; c.lineWidth = 9;
    c.beginPath();
    for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.moveTo(o.r * 0.55, 0); c.lineTo(o.r * 0.86, 0); }
    c.stroke();
    c.restore();
  } else if (o.nastro) {
    const v = velNastro(o, t), verso = Math.sign(v) || 1, passo = 46;
    o.corsa = (o.corsa ?? 0) + v / 3 * Math.min(0.05, Math.max(0, t - (o.tDis ?? t)));
    o.tDis = t;
    c.strokeStyle = tema.ombra; c.lineWidth = 6;
    c.beginPath();
    for (let x = o.ax + ((o.corsa % passo) + passo) % passo; x < o.bx - 4; x += passo) {
      if (x < o.ax + 8) continue;
      c.moveTo(x - 5 * verso, o.ay - 8); c.lineTo(x + 3 * verso, o.ay); c.lineTo(x - 5 * verso, o.ay + 8);
    }
    c.stroke();
  }
}

export class Disegno {
  constructor(tela) { this.tela = tela; this.c = tela.getContext("2d", { alpha: false }); this.cam = null; this.qualita = 0; this.lento = this.bene = 0; this.pausa = 0; this.prova = null; }

  misura(w, h) {
    this.misure = [w, h];
    const d = Math.min(this.tela.ownerDocument.defaultView?.devicePixelRatio || 1, LARGO_MAX[h > w ? "verticale" : "orizzontale"] / w), q = Math.max(d * QUALITA[this.qualita], Math.min(d, LARGO_MIN / w));
    this.tela.width = Math.round(w * q); this.tela.height = Math.round(h * q);
    this.scala = this.tela.width / LARGHEZZA;
    this.alto = this.tela.height / this.scala;      // altezza visibile in unità di gioco
  }

  /**
   * Se il computer non sta al passo abbassa la risoluzione, ma solo se serve davvero: quando i fotogrammi non
   * aumentano (li frena il browser o la cattura) la rimette com'era. Se poi va bene per un po', la rialza.
   */
  adatta(dt) {
    if (dt > 0.2) return;          // finestra coperta o appena riaperta: non conta
    this.media = (this.media ?? 1 / 60) * 0.98 + dt * 0.02;
    const cambia = q => { this.qualita = q; this.lento = this.bene = 0; this.misura(...this.misure); };
    this.pausa = Math.max(0, this.pausa - dt);
    if (this.prova) {
      if ((this.prova.manca -= dt) > 0) return;
      const inutile = this.media > this.prova.media * 0.87;
      this.prova = null;
      if (inutile) { cambia(this.qualita - 1); this.pausa = 60; }
      return;
    }
    this.lento = this.media > 1 / 45 ? this.lento + dt : 0;
    this.bene = this.media < 1 / 55 ? this.bene + dt : 0;
    if (this.lento > 3 && !this.pausa && this.qualita < QUALITA.length - 1) { this.prova = { manca: 4, media: this.media }; cambia(this.qualita + 1); }
    else if (this.bene > 15 && this.qualita > 0) cambia(this.qualita - 1);
  }

  /** La telecamera segue chi è in testa e si ferma sul traguardo. */
  telecamera(gara, dt) {
    const verticale = this.alto > 1300;
    let meta;
    if (gara.stato === "attesa" || gara.stato === "via") meta = Y_CANCELLO - this.alto * (verticale ? 0.62 : 0.78);
    else {
      const primo = gara.classifica()[0];
      const y = primo ? Math.min(primo.biglia.y, gara.mappa.traguardo) : gara.mappa.traguardo;
      meta = Math.max(Y_CANCELLO - this.alto * (verticale ? 0.62 : 0.78), y - this.alto * 0.5);
      if (gara.arrivi.length || gara.stato === "podio") meta = gara.mappa.traguardo - this.alto * 0.5;
    }
    this.cam = this.cam == null ? meta : this.cam + (meta - this.cam) * (1 - Math.exp(-dt * 4.5));
  }

  fotogramma(gara, dt) {
    if (!this.scala) return;
    this.adatta(dt);
    // la fisica va a passi fissi: si disegna la posizione intermedia, se no a 75 o 144 Hz il moto trema
    const { mondo } = gara, k = Math.min(1, gara.avanzo / PASSO), vere = mondo.biglie.map(b => [b, b.x, b.y]);
    for (const [b, x, y] of vere) if (b.px != null && Math.abs(x - b.px) + Math.abs(y - b.py) < 40) { b.x = b.px + (x - b.px) * k; b.y = b.py + (y - b.py) * k; }
    for (const o of mondo.mobili) muovi(o, mondo.t - (1 - k) * PASSO);
    this.disegna(gara, dt);
    for (const [b, x, y] of vere) { b.x = x; b.y = y; }
    for (const o of mondo.mobili) muovi(o, mondo.t);
  }

  disegna(gara, dt) {
    this.telecamera(gara, dt);
    const { c, scala } = this, { mappa, mondo } = gara, tema = mappa.tema, t = mondo.t;
    const trema = Math.max(0, (this.scossa ?? 0) - performance.now()) / 1000;
    const su = Math.round((this.cam + (trema ? (Math.random() - 0.5) * 34 * trema : 0)) * scala) / scala, giu = su + this.alto;
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.fondale(mappa, tema, Math.round(su * scala));
    c.setTransform(scala, 0, 0, scala, 0, -su * scala);
    for (const z of mappa.zone) if (z.y2 > su && z.y1 < giu) this.zona(z, tema, t);
    this.traguardo(mappa, tema, giu);

    c.lineCap = "round"; c.lineJoin = "round";
    for (const p of mappa.portali) this.portale(p, su, giu, t);
    const visibili = this.vivi.filter(o => o.tipo === "seg"
      ? Math.max(o.ay, o.by) > su - 60 && Math.min(o.ay, o.by) < giu + 60
      : o.y + o.r > su - 60 && o.y - o.r < giu + 60);
    c.save();
    c.translate(7, 11);
    c.strokeStyle = c.fillStyle = tema.ombra;
    for (const o of visibili) sagoma(c, o);
    c.restore();
    for (const o of visibili) ostacolo(c, o, tema, t);
    if (mondo.ritrovo && mondo.ritrovo.y > su && mondo.ritrovo.y < giu + 300) this.ritrovo(mondo.ritrovo, tema);

    if (gara.regole.scatole) for (const s of mappa.scatole) if (t >= s.torna && s.y > su - 40 && s.y < giu + 40) this.scatola(s, tema, t);
    if (t < mondo.ventoFino) this.vento(mondo.vento, su, giu, t);
    else if (mappa.speciale?.tempesta && gara.stato === "corsa") this.vento(Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1), su, giu, t);
    for (const n of mondo.nuvole) if (n.y + n.r > su && n.y - n.r < giu) this.nuvola(n, t);
    if (mondo.buco) this.buco(mondo.buco, t);
    const classifica = gara.classifica();
    for (const g of gara.giocatori.values()) this.scia(g, t);
    for (const g of gara.giocatori.values()) this.biglia(g, su, giu, t, gara.donatori.get(g.id));
    for (const g of gara.giocatori.values()) if (g.fulmine && t - g.fulmine.t < 0.45) this.fulmine(g, t);
    for (const g of gara.giocatori.values()) if (g.lenza && t - g.lenza.t < 0.7) {
      c.strokeStyle = "#fff"; c.lineWidth = 4; // la lenza della canna da pesca
      c.beginPath(); c.arc(g.biglia.x, g.biglia.y, g.biglia.r + 24 + 60 * (t - g.lenza.t), 0, 7); c.stroke();
    }
    if (mondo.calma) { c.fillStyle = "rgba(180,210,255,.16)"; c.fillRect(0, su, LARGHEZZA, this.alto); }
    if (mappa.speciale?.buio && (gara.stato === "corsa" || gara.stato === "podio")) this.buio(gara, su, giu);
    c.fillStyle = tema.ombra;
    c.fillRect(0, su, BORDO, this.alto); c.fillRect(LARGHEZZA - BORDO, su, BORDO, this.alto);
    this.nomi(gara, classifica, tema, su, giu);
  }

  /** Zone delle corsie e dei ventilatori: frecce che scorrono nel verso della spinta, fango a chiazze. */
  /** Cancello della ripartenza: quante biglie sono arrivate e quante ne servono. */
  ritrovo(r, tema) {
    if (r.aperto != null) return;
    const { c } = this;
    c.fillStyle = tema.mobile;
    for (let x = BORDO; x < LARGHEZZA - BORDO; x += 80) { c.beginPath(); c.moveTo(x, r.y + 12); c.lineTo(x + 40, r.y + 12); c.lineTo(x + 24, r.y - 12); c.lineTo(x - 16 < BORDO ? BORDO : x - 16, r.y - 12); c.fill(); }
    c.fillStyle = tema.pieno; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = '46px "Archivo Black", sans-serif';
    c.fillText(r.da == null ? "Ripartenza" : `Arrivate ${Math.min(r.qui, r.servono)} su ${r.servono}`, LARGHEZZA / 2, r.y + 62);
  }

  geyser(z, tema, t) {
    const { c } = this, w = z.x2 - z.x1, m = (z.x1 + z.x2) / 2, si = attivo(z.getto, t), sta = !si && attivo(z.getto, t + 0.5);
    c.fillStyle = tema.ombra; c.globalAlpha = 0.45; c.fillRect(z.x1, z.y1, w, z.y2 - z.y1); c.globalAlpha = 1;
    if (si) {
      c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(z.x1 + 6, z.y1 - 240, w - 12, z.y2 - z.y1 + 240);
      c.fillStyle = "rgba(255,255,255,.75)";
      for (let i = 0; i < 14; i++) { const k = (t * 1.9 + i / 14) % 1; c.beginPath(); c.arc(m + Math.sin(i * 5 + t * 7) * w * 0.36, z.y2 - k * (z.y2 - z.y1 + 240), 10 + i % 4 * 4, 0, 7); c.fill(); }
    }
    // freccia in su: accesa quando erutta, lampeggia poco prima
    c.strokeStyle = si || (sta && t * 12 % 2 < 1) ? tema.mobile : "rgba(255,255,255,.4)"; c.lineWidth = 13;
    c.beginPath();
    for (const y of [z.y2 - 40, z.y2 - 85]) { c.moveTo(m - 28, y); c.lineTo(m, y - 28); c.lineTo(m + 28, y); }
    c.stroke();
  }

  botola(p, su, giu, t) {
    if (p.y < su - 80 || p.y > giu + 80) return;
    const { c } = this, k = p.posti ? 1 : 0.35;
    c.save();
    c.translate(p.x, p.y);
    c.globalAlpha = k;
    c.fillStyle = "#17181d"; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill();
    c.strokeStyle = "#ff4d4d"; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.stroke();
    if (p.posti) {
      const d = Math.sin(t * 6) * 5;
      c.strokeStyle = "#fff"; c.lineWidth = 11;
      c.beginPath(); c.moveTo(0, 30 + d); c.lineTo(0, -28 + d); c.moveTo(-24, -6 + d); c.lineTo(0, -30 + d); c.lineTo(24, -6 + d); c.stroke();
    }
    c.restore();
  }

  /** Sfondo, ombre e ostacoli fermi: disegnati una volta a strisce, poi si fanno solo scorrere. */
  fondale(mappa, tema, su) {
    const { c, scala } = this, w = this.tela.width, h = this.tela.height;
    if (this.strisce?.mappa !== mappa || this.strisce.w !== w || this.strisce.h !== h) {
      for (const s of this.strisce?.fatte.values() ?? []) s.close();
      this.strisce = { mappa, w, h, fatte: new Map() };
      // quello che si muove, o che sta sopra una zona animata, si disegna ogni volta
      const inZona = o => { const su = o.tipo === "seg" ? Math.min(o.ay, o.by) - o.s : o.y - o.r, giu = o.tipo === "seg" ? Math.max(o.ay, o.by) + o.s : o.y + o.r; return mappa.zone.some(z => z.y1 < giu + 20 && z.y2 > su - 20); };
      const fermo = o => !(o.moto || o.nastro || o.giro || o.spinta || o.perno) && !inZona(o);
      this.fermi = mappa.ostacoli.filter(fermo);
      this.vivi = mappa.ostacoli.filter(o => !fermo(o));
    }
    const { fatte } = this.strisce;
    for (let i = Math.floor(su / STRISCIA); i * STRISCIA < su + h; i++) {
      if (!fatte.has(i)) {
        if (fatte.size > h / STRISCIA + 4) { const [k, s] = fatte.entries().next().value; s.close(); fatte.delete(k); }
        fatte.set(i, this.striscia(tema, i, w));
      }
      c.drawImage(fatte.get(i), 0, i * STRISCIA - su);
    }
  }

  striscia(tema, i, w) {
    const o = new OffscreenCanvas(w, STRISCIA), c = o.getContext("2d", { alpha: false }), { scala } = this;
    c.fillStyle = tema.sfondo; c.fillRect(0, 0, w, STRISCIA);
    c.setTransform(scala, 0, 0, scala, 0, -i * STRISCIA);
    const su = i * STRISCIA / scala, giu = su + STRISCIA / scala;
    trama(c, tema, su, giu);
    c.lineCap = "round"; c.lineJoin = "round";
    const qui = this.fermi.filter(o => o.tipo === "seg" ? Math.max(o.ay, o.by) > su - 60 && Math.min(o.ay, o.by) < giu + 60 : o.y + o.r > su - 60 && o.y - o.r < giu + 60);
    c.save(); c.translate(7, 11); c.strokeStyle = c.fillStyle = tema.ombra;
    for (const x of qui) sagoma(c, x);
    c.restore();
    for (const x of qui) ostacolo(c, x, tema, 0);
    return o.transferToImageBitmap();
  }

  zona(z, tema, t) {
    if (z.getto) { this.c.lineCap = this.c.lineJoin = "round"; this.geyser(z, tema, t); return; }
    const { c } = this, w = z.x2 - z.x1, h = z.y2 - z.y1;
    c.save();
    c.beginPath(); c.rect(z.x1, z.y1, w, h); c.clip();
    if (z.freno) {
      c.fillStyle = "#5b3a1e"; c.fillRect(z.x1, z.y1, w, h);
      c.fillStyle = "#74502d";
      for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(z.x1 + (i * 97) % w, z.y1 + (i * 61) % h, 30, 13, 0, 0, 7); c.fill(); }
      c.restore();
      return;
    }
    c.fillStyle = tema.ombra; c.globalAlpha = 0.45; c.fillRect(z.x1, z.y1, w, h); c.globalAlpha = 1;
    c.strokeStyle = z.cosa === "turbo" ? tema.mobile : "rgba(255,255,255,.45)"; c.lineWidth = z.cosa === "turbo" ? 13 : 7;
    c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath();
    if (z.fy) {
      const v = Math.sign(z.fy), corsa = (((t * v * (v > 0 ? 420 : 200)) % 90) + 90) % 90;
      for (let y = z.y1 - 90 + corsa; y < z.y2 + 90; y += 90) { c.moveTo(z.x1 + w * 0.3, y - 20 * v); c.lineTo(z.x1 + w / 2, y + 20 * v); c.lineTo(z.x1 + w * 0.7, y - 20 * v); }
    } else {
      const v = Math.sign(z.fx);
      for (let i = 0; i < 14; i++) {
        const x = (((i * 211 + t * v * (520 + i * 23 % 200)) % (w + 200)) + w + 200) % (w + 200) - 100 + z.x1, y = z.y1 + 12 + (i * 53) % (h - 24);
        c.moveTo(x, y); c.lineTo(x + 70, y);
      }
    }
    c.stroke();
    c.restore();
  }

  portale(p, su, giu, t) {
    if (p.botola) { this.botola(p, su, giu, t); return; }
    const { c } = this;
    const anello = (x, y, r, pieno) => {
      if (y < su - 80 || y > giu + 80) return;
      c.save();
      c.translate(x, y); c.rotate(t * (pieno ? 2.5 : -2.5));
      c.fillStyle = pieno ? "#17181d" : "rgba(23,24,29,.35)"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
      c.strokeStyle = p.colore; c.lineWidth = 9; c.setLineDash([r * 0.9, r * 0.35]);
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
      if (pieno) { c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r * 0.52, 0, 7); c.stroke(); }
      c.restore();
    };
    anello(p.x, p.y, p.r, true);
    anello(p.ax, p.ay, p.r * 0.8, false);
  }

  /** Buio con un alone di luce attorno a ogni biglia (su una tela piccola, costa poco). */
  buio(gara, su, giu) {
    const k = 0.1, w = LARGHEZZA * k, h = Math.ceil(this.alto * k);
    const m = this.maschera ??= document.createElement("canvas");
    if (m.width !== w || m.height !== h) { m.width = w; m.height = h; }
    const o = m.getContext("2d");
    if (!this.luce) {
      const t = document.createElement("canvas"), q = t.getContext("2d");
      t.width = t.height = 48;
      const g = q.createRadialGradient(24, 24, 8, 24, 24, 24);
      g.addColorStop(0, "#000"); g.addColorStop(1, "transparent");
      q.fillStyle = g; q.fillRect(0, 0, 48, 48);
      this.luce = pronta(t);
    }
    o.globalCompositeOperation = "copy";
    o.fillStyle = "rgba(4,5,14,.93)"; o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = "destination-out";
    gara.classifica().forEach((g, i) => {
      const b = g.biglia, r = (i === 0 ? 230 : 120) * k;
      if (b.y > su - 230 && b.y < giu + 230) o.drawImage(this.luce, b.x * k - r, (b.y - su) * k - r, r * 2, r * 2);
    });
    this.c.drawImage(m, 0, su, LARGHEZZA, this.alto);
  }

  scatola(s, tema, t) {
    const { c } = this, l = s.r * 1.8;
    c.save();
    c.translate(s.x, s.y + Math.sin(t * 3 + s.x) * 4); c.rotate(Math.sin(t * 2 + s.x) * 0.12);
    c.fillStyle = "#17181d"; c.beginPath(); c.roundRect(-l / 2 - 4, -l / 2 - 4, l + 8, l + 8, 12); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.roundRect(-l / 2, -l / 2, l, l, 9); c.fill();
    c.fillStyle = "#17181d"; c.font = `${s.r * 1.5}px "Archivo Black", sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 0, 3);
    c.restore();
  }

  vento(forza, su, giu, t) {
    const { c } = this, verso = Math.sign(forza);
    c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 5; c.beginPath();
    for (let i = 0; i < 26; i++) {
      const lungo = 90 + (i * 53) % 130, giro = LARGHEZZA + 400;
      const x = (((i * 397 + t * verso * (1100 + (i * 71) % 500)) % giro) + giro) % giro - 200, y = su + (giu - su) * ((i * 0.618) % 1);
      c.moveTo(x, y); c.lineTo(x + lungo, y);
    }
    c.stroke();
  }

  fulmine(g, t) {
    const { c } = this, a = g.biglia;
    for (const { biglia: b } of g.fulmine.colpiti) {
      c.beginPath(); c.moveTo(a.x, a.y);
      for (let i = 1; i < 7; i++) c.lineTo(a.x + (b.x - a.x) * i / 7 + (Math.random() - 0.5) * 46, a.y + (b.y - a.y) * i / 7 + (Math.random() - 0.5) * 46);
      c.lineTo(b.x, b.y);
      c.lineWidth = 15; c.strokeStyle = "#17181d"; c.stroke();
      c.lineWidth = 8; c.strokeStyle = g.fulmine.neve ? "#d8f3ff" : "#ffe14d"; c.stroke();
    }
  }

  nuvola(n, t) {
    const { c } = this;
    c.save();
    c.globalAlpha = Math.min(1, n.fino - t) * 0.5;
    c.fillStyle = "#ffb3e6";
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + t * 0.4, d = i ? n.r * 0.58 : 0;
      c.beginPath(); c.arc(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, n.r * (0.42 + (i % 3) * 0.05), 0, 7); c.fill();
    }
    c.restore();
  }

  /** Buco nero attorno a chi ha regalato la galassia. */
  buco({ b, fino }, t) {
    const { c } = this, r = 240 * Math.min(1, (fino - t) * 2);
    c.save();
    c.translate(b.x, b.y); c.rotate(-t * 3);
    c.fillStyle = "rgba(10,6,30,.78)"; c.beginPath(); c.arc(0, 0, r * 0.62, 0, 7); c.fill();
    ["#b18cff", "#5ee0ff", "#ff5ea8"].forEach((colore, i) => {
      c.strokeStyle = colore; c.lineWidth = 13 - i * 3; c.rotate(2.1);
      c.beginPath();
      for (let k = 0; k <= 24; k++) { const a = k * 0.17, d = r * (1 - k / 32); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
      c.stroke();
    });
    c.restore();
  }

  /** Fiamme dietro a chi ha turbo o razzo. */
  scia(g, t) {
    const b = g.biglia, razzo = t < b.razzo, turbo = t < b.turbo;
    if (!razzo && !turbo && t >= b.mini) return;
    const { c } = this, v = Math.hypot(b.vx, b.vy) || 1, lungo = b.r * (razzo ? 4.6 : turbo ? 2.8 : 1.5);
    c.save();
    c.translate(b.x, b.y); c.rotate(Math.atan2(-b.vy / v, -b.vx / v));
    [["#ff4d2e", 1], ["#ffb02e", 0.68], ["#fff3b0", 0.36]].forEach(([colore, k]) => {
      const l = lungo * k * (0.85 + Math.random() * 0.3), h = b.r * (0.35 + 0.65 * k);
      c.fillStyle = colore;
      c.beginPath(); c.moveTo(0, -h); c.quadraticCurveTo(l * 0.6, -h * 0.7, l + b.r * 0.6, 0); c.quadraticCurveTo(l * 0.6, h * 0.7, 0, h); c.fill();
    });
    c.restore();
  }

  biglia(g, su, giu, t, donatore) {
    const { c } = this, b = g.biglia;
    if (b.y < su - 60 || b.y > giu + 60) return;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    c.drawImage(figurina(g, this.scala), -b.r, -b.r, b.r * 2, b.r * 2);
    c.restore();
    c.fillStyle = "rgba(255,255,255,.55)";
    c.beginPath(); c.ellipse(b.x - b.r * 0.34, b.y - b.r * 0.5, b.r * 0.26, b.r * 0.14, -0.6, 0, 7); c.fill();
    if (t < b.gelo) {
      c.fillStyle = "rgba(150,225,255,.72)"; c.strokeStyle = "#fff"; c.lineWidth = 4;
      c.beginPath(); c.roundRect(b.x - b.r - 7, b.y - b.r - 7, b.r * 2 + 14, b.r * 2 + 14, 9); c.fill(); c.stroke();
    }
    if (t < b.scudo) {
      c.fillStyle = "rgba(255,140,190,.25)"; c.strokeStyle = "#ff8cbe"; c.lineWidth = 5;
      c.beginPath(); c.arc(b.x, b.y, b.r + 12, 0, 7); c.fill(); c.stroke();
    }
    if (t - (b.lampo ?? -9) < 0.6) { // appena scambiata di posto
      const k = (t - b.lampo) / 0.6;
      c.strokeStyle = "#fff"; c.lineWidth = 12 * (1 - k);
      c.beginPath(); c.arc(b.x, b.y, b.r + 90 * k, 0, 7); c.stroke();
    }
    if (donatore || g.re) { // chi ha fatto regali ha l'anello d'oro, chi ha preso la corona la tiene
      c.strokeStyle = "#ffcb3d"; c.lineWidth = 5;
      c.beginPath(); c.arc(b.x, b.y, b.r + 1, 0, 7); c.stroke();
      if (donatore?.re || g.re) {
        const l = b.r * 0.85, y = b.y - b.r * 0.78;
        c.fillStyle = "#ffcb3d"; c.strokeStyle = "#17181d"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(b.x - l, y);
        [[-1.15, -0.95], [-0.5, -0.5], [0, -1.25], [0.5, -0.5], [1.15, -0.95], [1, 0]].forEach(([dx, dy]) => c.lineTo(b.x + dx * l, y + dy * l));
        c.closePath(); c.fill(); c.stroke();
      }
    }
    if (g.detto && t - g.detto.t < 0.7) {
      const v = { salta: [0, -1], sx: [-1, 0], dx: [1, 0] }[g.detto.comando], d = b.r + 16;
      c.fillStyle = "#fff"; c.strokeStyle = "#17181d"; c.lineWidth = 4;
      c.beginPath();
      c.moveTo(b.x + v[0] * (d + 18), b.y + v[1] * (d + 18));
      c.lineTo(b.x + v[0] * d - v[1] * 15, b.y + v[1] * d - v[0] * 15);
      c.lineTo(b.x + v[0] * d + v[1] * 15, b.y + v[1] * d + v[0] * 15);
      c.closePath(); c.stroke(); c.fill();
    }
  }

  nomi(gara, classifica, tema, su, giu) {
    const { c } = this, presi = [];
    const lista = gara.stato === "corsa" || gara.stato === "podio" ? classifica : [...classifica].reverse();
    const inTesta = gara.stato === "corsa" ? lista.find(g => g.biglia.arrivo == null) : null;
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    lista.forEach((g, i) => {
      const b = g.biglia, primo = g === inTesta;
      if (b.y < su || b.y > giu + 40) return;
      const corpo = primo ? 34 : i < 5 ? 27 : 23;
      const scritta = etichetta(g.nome, corpo, this.scala, primo ? "#17181d" : "#fff", primo ? null : tema.ombra);
      const l = scritta.l + (primo ? 28 : 6), a = corpo * 1.05;
      const x = Math.max(BORDO + l / 2, Math.min(LARGHEZZA - BORDO - l / 2, b.x)), y = b.y - b.r - a / 2 - (primo ? 10 : 2) - (g.re || gara.donatori.get(g.id)?.re ? b.r * 0.9 : 0);
      // un nome che coprirebbe quello di chi è più avanti non si scrive
      if (presi.some(p => Math.abs(p.x - x) < (p.l + l) / 2 && Math.abs(p.y - y) < (p.a + a) / 2)) return;
      presi.push({ x, y, l, a });
      if (primo) {
        c.fillStyle = tema.pieno;
        c.beginPath(); c.roundRect(x - l / 2, y - a / 2 - 3, l, a + 6, 8); c.fill();
      }
      const tl = scritta.tela.width / this.scala, ta = scritta.tela.height / this.scala;
      c.drawImage(scritta.tela, x - tl / 2, y + 1 - ta / 2, tl, ta);
    });
  }

  traguardo(mappa, tema, giu) {
    const { c } = this, y = mappa.traguardo, lato = 48;
    if (y > giu + 100) return;
    for (let r = 0; r < 2; r++) for (let x = 0; x * lato < LARGHEZZA; x++) {
      c.fillStyle = (x + r) & 1 ? "#17181d" : "#fff";
      c.fillRect(x * lato, y + r * lato, lato, lato);
    }
    c.fillStyle = tema.ombra;
    if (mappa.fondo < giu) c.fillRect(0, mappa.fondo, LARGHEZZA, giu - mappa.fondo);
  }
}
