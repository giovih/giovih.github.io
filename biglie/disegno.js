// Disegno della pista su canvas. Legge lo stato della gara e non lo cambia mai.
import { LARGHEZZA, BORDO, velNastro } from "./fisica.js";
import { Y_CANCELLO } from "./mappe.js";

const LATO = 128;                  // lato delle figurine delle biglie, in pixel
const figurine = new WeakMap();
const foto = new Map();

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

function figurina(g) {
  const img = g.foto ? caricaFoto(g.foto) : null;
  const pronta = !!(img && img.complete && img.naturalWidth);
  const gia = figurine.get(g);
  if (gia && gia.pronta === pronta) return gia.tela;
  const tela = document.createElement("canvas");
  tela.width = tela.height = LATO;
  const c = tela.getContext("2d"), m = LATO / 2;
  c.beginPath(); c.arc(m, m, m - 1, 0, 7); c.fillStyle = "#17181d"; c.fill();
  c.beginPath(); c.arc(m, m, m - 6, 0, 7); c.fillStyle = g.colore; c.fill();
  if (pronta) {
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
  figurine.set(g, { pronta, tela });
  return tela;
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
  constructor(tela) { this.tela = tela; this.c = tela.getContext("2d"); this.cam = null; }

  misura(w, h) {
    const d = Math.min(2, window.devicePixelRatio || 1);
    this.tela.width = Math.round(w * d); this.tela.height = Math.round(h * d);
    this.scala = this.tela.width / LARGHEZZA;
    this.alto = this.tela.height / this.scala;      // altezza visibile in unità di gioco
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
    this.telecamera(gara, dt);
    const { c, scala } = this, { mappa, mondo } = gara, tema = mappa.tema, t = mondo.t;
    const trema = Math.max(0, (this.scossa ?? 0) - performance.now()) / 1000;
    const su = this.cam + (trema ? (Math.random() - 0.5) * 34 * trema : 0), giu = su + this.alto;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = tema.sfondo;
    c.fillRect(0, 0, this.tela.width, this.tela.height);
    c.setTransform(scala, 0, 0, scala, 0, -su * scala);
    trama(c, tema, su, giu);
    this.traguardo(mappa, tema, giu);

    c.lineCap = "round"; c.lineJoin = "round";
    const visibili = mappa.ostacoli.filter(o => o.tipo === "seg"
      ? Math.max(o.ay, o.by) > su - 60 && Math.min(o.ay, o.by) < giu + 60
      : o.y + o.r > su - 60 && o.y - o.r < giu + 60);
    c.save();
    c.translate(7, 11);
    c.strokeStyle = c.fillStyle = tema.ombra;
    for (const o of visibili) sagoma(c, o);
    c.restore();
    for (const o of visibili) ostacolo(c, o, tema, t);

    if (gara.regole.scatole) for (const s of mappa.scatole) if (t >= s.torna && s.y > su - 40 && s.y < giu + 40) this.scatola(s, tema, t);
    if (t < mondo.ventoFino) this.vento(mondo, su, giu, t);
    const classifica = gara.classifica();
    for (const g of gara.giocatori.values()) this.scia(g, t);
    for (const g of gara.giocatori.values()) this.biglia(g, su, giu, t, gara.donatori.get(g.id));
    for (const g of gara.giocatori.values()) if (g.fulmine && t - g.fulmine.t < 0.45) this.fulmine(g, t);
    c.fillStyle = tema.ombra;
    c.fillRect(0, su, BORDO, this.alto); c.fillRect(LARGHEZZA - BORDO, su, BORDO, this.alto);
    this.nomi(gara, classifica, tema, su, giu);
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

  vento(mondo, su, giu, t) {
    const { c } = this, verso = Math.sign(mondo.vento);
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
      c.lineWidth = 8; c.strokeStyle = "#ffe14d"; c.stroke();
    }
  }

  /** Fiamme dietro a chi ha turbo o razzo. */
  scia(g, t) {
    const b = g.biglia, razzo = t < b.razzo;
    if (!razzo && t >= b.turbo) return;
    const { c } = this, v = Math.hypot(b.vx, b.vy) || 1, lungo = b.r * (razzo ? 4.6 : 2.8);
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
    c.drawImage(figurina(g), -b.r, -b.r, b.r * 2, b.r * 2);
    c.restore();
    c.fillStyle = "rgba(255,255,255,.55)";
    c.beginPath(); c.ellipse(b.x - b.r * 0.34, b.y - b.r * 0.5, b.r * 0.26, b.r * 0.14, -0.6, 0, 7); c.fill();
    if (t < b.gelo) {
      c.fillStyle = "rgba(150,225,255,.72)"; c.strokeStyle = "#fff"; c.lineWidth = 4;
      c.beginPath(); c.roundRect(b.x - b.r - 7, b.y - b.r - 7, b.r * 2 + 14, b.r * 2 + 14, 9); c.fill(); c.stroke();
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
      c.font = `700 ${corpo}px Barlow, sans-serif`;
      const l = c.measureText(g.nome).width + (primo ? 28 : 6), a = corpo * 1.05;
      const x = Math.max(BORDO + l / 2, Math.min(LARGHEZZA - BORDO - l / 2, b.x)), y = b.y - b.r - a / 2 - (primo ? 10 : 2) - (g.re || gara.donatori.get(g.id)?.re ? b.r * 0.9 : 0);
      // un nome che coprirebbe quello di chi è più avanti non si scrive
      if (presi.some(p => Math.abs(p.x - x) < (p.l + l) / 2 && Math.abs(p.y - y) < (p.a + a) / 2)) return;
      presi.push({ x, y, l, a });
      if (primo) {
        c.fillStyle = tema.pieno;
        c.beginPath(); c.roundRect(x - l / 2, y - a / 2 - 3, l, a + 6, 8); c.fill();
        c.fillStyle = "#17181d";
      } else {
        c.lineWidth = 6; c.strokeStyle = tema.ombra; c.strokeText(g.nome, x, y);
        c.fillStyle = "#fff";
      }
      c.fillText(g.nome, x, y + 1);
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
