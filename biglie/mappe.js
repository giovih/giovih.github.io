// Mappe a ostacoli: ogni gara pesca alcuni tratti e li mette in fila a caso.
import { casuale, LARGHEZZA, BORDO } from "./fisica.js";

const SIN = BORDO, DES = LARGHEZZA - BORDO, CENTRO = LARGHEZZA / 2;

const seg = (ax, ay, bx, by, altro = {}) => ({ tipo: "seg", ax, ay, bx, by, s: 9, ...altro });
const cerchio = (x, y, r, altro = {}) => ({ tipo: "cer", x, y, r, ...altro });

function mobile(o, moto) {
  const c = moto.cx != null;
  if (o.tipo === "seg") {
    o.lax = o.ax - (c ? moto.cx : 0); o.lay = o.ay - (c ? moto.cy : 0);
    o.lbx = o.bx - (c ? moto.cx : 0); o.lby = o.by - (c ? moto.cy : 0);
  } else { o.lx = o.x - moto.cx; o.ly = o.y - moto.cy; }
  return { ...o, moto };
}

function mulino(cx, cy, raggio, bracci, vel, fase = 0) {
  const pezzi = [];
  for (let i = 0; i < bracci; i++) {
    const a = i * 2 * Math.PI / bracci;
    pezzi.push(mobile(
      seg(cx, cy, cx + Math.cos(a) * raggio, cy + Math.sin(a) * raggio, { e: 0.3 }),
      { tipo: "gira", cx, cy, vel, fase },
    ));
  }
  pezzi.push(cerchio(cx, cy, 20, { perno: true }));
  return pezzi;
}

/** Ogni tratto riceve la y di partenza e restituisce [ostacoli, altezza]. */
export const TRATTI = {
  chiodi(y, caso) {
    const o = [];
    const righe = 6;
    for (let i = 0; i < righe; i++) {
      const dispari = i % 2;
      for (let x = dispari ? SIN : 100; x <= DES; x += 160) o.push(cerchio(x, y + i * 130, 13, { e: 0.55 }));
    }
    return [o, righe * 130 + 10];
  },

  zigzag(y, caso, verso) {
    const o = [];
    const rampe = 3, buco = 230, cade = 240, salto = 370;
    for (let i = 0; i < rampe; i++) {
      const daSinistra = (i % 2 === 0) === (verso > 0);
      const y0 = y + i * salto;
      if (daSinistra) o.push(seg(SIN, y0, DES - buco, y0 + cade));
      else o.push(seg(DES, y0, SIN + buco, y0 + cade));
    }
    return [o, rampe * salto + 60];
  },

  mulini(y, caso, verso) {
    return [[
      ...mulino(255, y + 160, 145, 4, 1.9 * verso),
      ...mulino(745, y + 160, 145, 4, -1.9 * verso),
      ...mulino(CENTRO, y + 430, 170, 4, 1.7 * verso, 0.6),
      seg(SIN, y + 370, 150, y + 440), seg(DES, y + 370, 850, y + 440),
    ], 640];
  },

  respingenti(y) {
    const o = [];
    const righe = [[210, 500, 790], [355, 645], [210, 500, 790]];
    righe.forEach((xs, i) => xs.forEach(x => o.push(cerchio(x, y + 60 + i * 205, 48, { spinta: 470, e: 0.9 }))));
    return [o, 640];
  },

  imbuto(y, caso, verso) {
    return [[
      seg(SIN, y, CENTRO - 95, y + 250), seg(DES, y, CENTRO + 95, y + 250),
      ...mulino(CENTRO, y + 440, 125, 3, 2.4 * verso),
      cerchio(250, y + 520, 13, { e: 0.5 }), cerchio(750, y + 520, 13, { e: 0.5 }),
    ], 640];
  },

  tettoie(y, caso, verso) {
    const o = [];
    for (let i = 0; i < 3; i++) {
      const y0 = y + 50 + i * 200;
      const moto = { tipo: "scorri", ampiezza: 125, vel: 1.7 + i * 0.15, fase: i * 2 * verso };
      const centri = i % 2 ? [CENTRO] : [260, 740];
      const mezza = i % 2 ? 210 : 130;
      for (const cx of centri) {
        o.push(mobile(seg(cx, y0 - 45, cx - mezza, y0), { ...moto }), mobile(seg(cx, y0 - 45, cx + mezza, y0), { ...moto }));
      }
    }
    return [o, 610];
  },

  bivio(y, caso, verso) {
    // al centro la corsia veloce, protetta da un mulinello; ai lati si scende tra i chiodi
    const o = [
      seg(CENTRO - 82, y + 170, CENTRO - 82, y + 720), seg(CENTRO + 82, y + 170, CENTRO + 82, y + 720),
      ...mulino(CENTRO, y + 60, 105, 4, 3 * verso),
    ];
    for (let i = 0; i < 5; i++) {
      for (const lato of [-1, 1]) {
        const xs = i % 2 ? [160, 320] : [240, 400];
        for (const d of xs) o.push(cerchio(CENTRO + lato * d, y + 210 + i * 115, 13, { e: 0.5 }));
      }
    }
    return [o, 800];
  },

  martello(y, caso, verso) {
    const cx = CENTRO, lungo = 330;
    const moto = { tipo: "pendolo", cx, cy: y, ampiezza: 1.05, vel: 1.9, fase: verso > 0 ? 0 : Math.PI };
    return [[
      mobile(seg(cx, y, cx, y + lungo - 50, { s: 7, e: 0.2 }), moto),
      mobile(cerchio(cx, y + lungo, 52, { e: 0.6 }), moto),
      cerchio(cx, y, 20, { perno: true }),
      seg(SIN, y + 270, cx - 145, y + 430), seg(DES, y + 270, cx + 145, y + 430),
    ], 530];
  },

  rulli(y, caso, verso) {
    const o = [];
    [[200, 500, 800], [350, 650], [200, 500, 800]].forEach((xs, i) => xs.forEach((x, j) => {
      o.push(cerchio(x, y + 80 + i * 215, 78, { giro: 6.5 * ((i + j) % 2 ? -1 : 1) * verso, e: 0.3, mu: 0.6 }));
    }));
    return [o, 670];
  },

  nastri(y, caso, verso) {
    // solo il primo nastro cambia verso: con due si restava fermi troppo a lungo
    // una biglia che rotola prende circa un terzo della velocità del nastro
    const cambia = { periodo: 8, fase: caso() * 8 };
    return [[
      seg(210, y + 40, 790, y + 40, { s: 16, nastro: 900 * verso, inverti: cambia, mu: 0.7 }),
      seg(SIN, y + 230, 350, y + 230, { s: 16, nastro: 800, mu: 0.7 }),
      seg(650, y + 230, DES, y + 230, { s: 16, nastro: -800, mu: 0.7 }),
      seg(210, y + 420, 790, y + 420, { s: 16, nastro: -900 * verso, mu: 0.7 }),
    ], 570];
  },
};

export const TEMI = [
  { nome: "Piscina", sfondo: "#0f7f8c", segno: "#0c7280", trama: "piastrelle", pieno: "#f6f1dd", mobile: "#ff7a45", ombra: "#08505a", testo: "#f6f1dd" },
  { nome: "Cortile", sfondo: "#b5432e", segno: "#a63a27", trama: "mattoni", pieno: "#fbe9cf", mobile: "#ffcb3d", ombra: "#74230f", testo: "#fbe9cf" },
  { nome: "Prato", sfondo: "#2f7d4b", segno: "#2a7345", trama: "strisce", pieno: "#fbfbef", mobile: "#ffd23f", ombra: "#184c2b", testo: "#fbfbef" },
  { nome: "Mezzanotte", sfondo: "#24306b", segno: "#4a58a0", trama: "stelle", pieno: "#e6e9ff", mobile: "#ff6f91", ombra: "#131a42", testo: "#e6e9ff" },
];

export const Y_CANCELLO = 420;
export const LUNGHEZZE = { corta: 6, media: 9, lunga: 14 };

export function creaMappa(seme, lunghezza = "media") {
  const caso = casuale(seme);
  const quanti = LUNGHEZZE[lunghezza] ?? LUNGHEZZE.media;
  const scelti = [];
  while (scelti.length < quanti) {
    // un mazzo mescolato alla volta: nessun tratto si ripete finché non sono usciti tutti
    const mazzo = Object.keys(TRATTI);
    for (let i = mazzo.length - 1; i > 0; i--) {
      const j = Math.floor(caso() * (i + 1));
      [mazzo[i], mazzo[j]] = [mazzo[j], mazzo[i]];
    }
    if (mazzo[0] === scelti.at(-1)) mazzo.push(mazzo.shift());
    scelti.push(...mazzo.slice(0, quanti - scelti.length));
  }
  const ostacoli = [
    mobile(seg(SIN - 30, Y_CANCELLO, CENTRO, Y_CANCELLO, { s: 12 }), { tipo: "cancello", verso: -1, aperto: null }),
    mobile(seg(CENTRO, Y_CANCELLO, DES + 30, Y_CANCELLO, { s: 12 }), { tipo: "cancello", verso: 1, aperto: null }),
  ];
  const inizi = [];
  const scatole = [];
  let y = Y_CANCELLO + 210;
  for (const nome of scelti) {
    const [pezzi, alto] = TRATTI[nome](y, caso, caso() < 0.5 ? -1 : 1);
    // scatole a sorpresa nello spazio libero tra un tratto e l'altro
    if (inizi.length % 2) for (let i = 0; i < 3; i++) scatole.push({ x: 170 + i * 330 + (caso() - 0.5) * 160, y: y - 62, r: 25, torna: 0 });
    inizi.push(y);
    ostacoli.push(...pezzi);
    y += alto + 70;
  }
  // gran finale: un mulino gigante davanti al traguardo
  ostacoli.push(...mulino(CENTRO, y + 290, 290, 4, caso() < 0.5 ? 1.3 : -1.3));
  const traguardo = y + 760;
  return { seme, tratti: scelti, inizi, scatole, ostacoli, traguardo, fondo: traguardo + 520, tema: TEMI[Math.floor(caso() * TEMI.length)] };
}
