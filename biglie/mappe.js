// Generatore di mappe: per ogni gara sceglie tratti, misure, velocità, ambiente e a volte una regola speciale.
// Con "evita" si passa la mappa appena giocata, così quella dopo usa cose diverse.
import { casuale, LARGHEZZA, BORDO } from "./fisica.js";

const SIN = BORDO, DES = LARGHEZZA - BORDO, CENTRO = LARGHEZZA / 2;

const seg = (ax, ay, bx, by, altro = {}) => ({ tipo: "seg", ax, ay, bx, by, s: 9, ...altro });
const cerchio = (x, y, r, altro = {}) => ({ tipo: "cer", x, y, r, ...altro });
const chiodo = (x, y, r = 13) => cerchio(x, y, r, { e: 0.5 });
const tra = (caso, a, b) => a + caso() * (b - a);
const intero = (caso, a, b) => Math.floor(tra(caso, a, b + 1));

function mescola(lista, caso) {
  const m = [...lista];
  for (let i = m.length - 1; i > 0; i--) {
    const j = Math.floor(caso() * (i + 1));
    [m[i], m[j]] = [m[j], m[i]];
  }
  return m;
}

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

/**
 * Ogni tratto riceve la y di partenza, il generatore casuale e un verso (-1 o 1).
 * Restituisce { o: ostacoli, alto: altezza, zone?, portali? }.
 */
export const TRATTI = {
  chiodi(y, caso) {
    const o = [], righe = intero(caso, 5, 7), passo = tra(caso, 122, 140);
    for (let i = 0; i < righe; i++) for (let x = i % 2 ? SIN : 100; x <= DES; x += 160) o.push(cerchio(x, y + i * passo, 13, { e: 0.55 }));
    return { o, alto: righe * passo + 10 };
  },

  zigzag(y, caso, verso) {
    const o = [], rampe = intero(caso, 2, 3), buco = 230, cade = 240, salto = 370;
    for (let i = 0; i < rampe; i++) {
      const y0 = y + i * salto;
      if ((i % 2 === 0) === (verso > 0)) o.push(seg(SIN, y0, DES - buco, y0 + cade));
      else o.push(seg(DES, y0, SIN + buco, y0 + cade));
    }
    return { o, alto: rampe * salto };
  },

  mulini(y, caso, verso) {
    const v = tra(caso, 1.5, 2.4), bracci = intero(caso, 3, 5);
    return { alto: 640, o: [
      ...mulino(255, y + 160, 145, bracci, v * verso), ...mulino(745, y + 160, 145, bracci, -v * verso),
      ...mulino(CENTRO, y + 430, 170, 4, tra(caso, 1.4, 2) * verso, 0.6),
      seg(SIN, y + 370, 150, y + 440), seg(DES, y + 370, 850, y + 440),
    ] };
  },

  respingenti(y, caso) {
    const o = [], tre = [210, 500, 790], due = [355, 645], righe = intero(caso, 3, 4), r = tra(caso, 42, 54), prima = intero(caso, 0, 1);
    for (let i = 0; i < righe; i++) for (const x of (i + prima) % 2 ? due : tre) o.push(cerchio(x, y + 60 + i * 205, r, { spinta: 470, e: 0.9 }));
    return { o, alto: righe * 205 + 25 };
  },

  imbuto(y, caso, verso) {
    return { alto: 640, o: [
      seg(SIN, y, CENTRO - 95, y + 250), seg(DES, y, CENTRO + 95, y + 250),
      ...mulino(CENTRO, y + 440, 125, intero(caso, 2, 4), tra(caso, 1.9, 2.8) * verso),
      chiodo(250, y + 520), chiodo(750, y + 520),
    ] };
  },

  tettoie(y, caso, verso) {
    const o = [], righe = intero(caso, 3, 4), vel = tra(caso, 1.4, 2), prima = intero(caso, 0, 1);
    for (let i = 0; i < righe; i++) {
      const y0 = y + 50 + i * 200, sola = (i + prima) % 2, mezza = sola ? 210 : 130;
      const moto = { tipo: "scorri", ampiezza: 125, vel: vel + i * 0.12, fase: i * 2 * verso };
      for (const cx of sola ? [CENTRO] : [260, 740]) {
        o.push(mobile(seg(cx, y0 - 45, cx - mezza, y0), { ...moto }), mobile(seg(cx, y0 - 45, cx + mezza, y0), { ...moto }));
      }
    }
    return { o, alto: righe * 200 + 10 };
  },

  bivio(y, caso, verso) {
    // al centro la corsia veloce, protetta da un mulinello; ai lati si scende tra i chiodi
    const o = [
      seg(CENTRO - 82, y + 170, CENTRO - 82, y + 720), seg(CENTRO + 82, y + 170, CENTRO + 82, y + 720),
      ...mulino(CENTRO, y + 60, 105, 4, tra(caso, 2.4, 3.6) * verso),
    ];
    for (let i = 0; i < 5; i++) for (const lato of [-1, 1]) for (const d of i % 2 ? [160, 320] : [240, 400]) o.push(chiodo(CENTRO + lato * d, y + 210 + i * 115));
    return { o, alto: 800 };
  },

  martello(y, caso, verso) {
    const cx = CENTRO, lungo = 330;
    const moto = { tipo: "pendolo", cx, cy: y, ampiezza: tra(caso, 0.9, 1.1), vel: tra(caso, 1.7, 2.1), fase: verso > 0 ? 0 : Math.PI };
    return { alto: 530, o: [
      mobile(seg(cx, y, cx, y + lungo - 50, { s: 7, e: 0.2 }), moto), mobile(cerchio(cx, y + lungo, 52, { e: 0.6 }), moto),
      cerchio(cx, y, 20, { perno: true }),
      seg(SIN, y + 270, cx - 145, y + 430), seg(DES, y + 270, cx + 145, y + 430),
    ] };
  },

  rulli(y, caso, verso) {
    const o = [], righe = intero(caso, 2, 4), giro = tra(caso, 5, 8);
    for (let i = 0; i < righe; i++) (i % 2 ? [350, 650] : [200, 500, 800]).forEach((x, j) => {
      o.push(cerchio(x, y + 80 + i * 215, 78, { giro: giro * ((i + j) % 2 ? -1 : 1) * verso, e: 0.3, mu: 0.6 }));
    });
    return { o, alto: righe * 215 + 25 };
  },

  nastri(y, caso, verso) {
    // solo il primo nastro cambia verso: con due si restava fermi troppo a lungo
    // una biglia che rotola prende circa un terzo della velocità del nastro
    return { alto: 570, o: [
      seg(210, y + 40, 790, y + 40, { s: 16, nastro: 900 * verso, inverti: { periodo: 8, fase: caso() * 8 }, mu: 0.7 }),
      seg(SIN, y + 230, 350, y + 230, { s: 16, nastro: 800, mu: 0.7 }), seg(650, y + 230, DES, y + 230, { s: 16, nastro: -800, mu: 0.7 }),
      seg(210, y + 420, 790, y + 420, { s: 16, nastro: -900 * verso, mu: 0.7 }),
    ] };
  },

  giostra(y, caso, verso) {
    // una ruota cava con tre aperture: chi entra esce quando gli capita davanti un buco
    const cy = y + 290, r = 215, lati = 9, vel = tra(caso, 0.8, 1.2) * verso;
    const p = i => [CENTRO + Math.cos(i * 2 * Math.PI / lati) * r, cy + Math.sin(i * 2 * Math.PI / lati) * r];
    const o = [cerchio(CENTRO, cy, 34, { spinta: 330, e: 0.9 }), seg(SIN, y + 20, 190, y + 90), seg(DES, y + 20, 810, y + 90)];
    for (let i = 0; i < lati; i++) if (i % 3) o.push(mobile(seg(...p(i), ...p(i + 1)), { tipo: "gira", cx: CENTRO, cy, vel, fase: 0 }));
    return { o, alto: 560 };
  },

  altalene(y, caso) {
    const o = [], righe = intero(caso, 2, 4), prima = intero(caso, 0, 1);
    for (let i = 0; i < righe; i++) for (const cx of (i + prima) % 2 ? [CENTRO] : [260, 740]) {
      const cy = y + 80 + i * 215, moto = { tipo: "pendolo", cx, cy, ampiezza: 0.5, vel: tra(caso, 1.5, 2.2), fase: caso() * 6 };
      o.push(mobile(seg(cx - 165, cy, cx + 165, cy), moto), cerchio(cx, cy, 17, { perno: true }));
    }
    return { o, alto: righe * 215 + 30 };
  },

  cassetti(y, caso, verso) {
    const o = [], quanti = intero(caso, 2, 4), vel = tra(caso, 1.2, 1.8);
    for (let i = 0; i < quanti; i++) {
      const y0 = y + i * 250, moto = { tipo: "scorri", ampiezza: 110, vel, fase: i * 1.7 };
      if ((i % 2 === 0) === (verso > 0)) o.push(mobile(seg(SIN - 130, y0 - 40, 540, y0 + 170), moto));
      else o.push(mobile(seg(DES + 130, y0 - 40, 460, y0 + 170), moto));
    }
    return { o, alto: quanti * 250 + 20 };
  },

  tegole(y, caso) {
    const o = [], righe = intero(caso, 4, 6);
    for (let i = 0; i < righe; i++) for (const x of i % 2 ? [280, 500, 720] : [170, 390, 610, 830]) {
      const a = tra(caso, 0.4, 0.9) * (caso() < 0.5 ? -1 : 1), dx = Math.cos(a) * 44, dy = Math.sin(a) * 44, cy = y + 40 + i * 130;
      o.push(seg(x - dx, cy - dy, x + dx, cy + dy, { e: 0.45 }));
    }
    return { o, alto: righe * 130 + 20 };
  },

  costellazione(y, caso) {
    // cerchi di misure diverse messi a caso, sempre con lo spazio per passare
    const o = [], alto = 640;
    for (let prove = 0; prove < 260 && o.length < 24; prove++) {
      const r = tra(caso, 12, 36), x = tra(caso, SIN + r + 85, DES - r - 85), cy = tra(caso, y + 30, y + alto - 70);
      if (o.some(p => Math.hypot(p.x - x, p.y - cy) < p.r + r + 100)) continue;
      o.push(cerchio(x, cy, r, r > 27 ? { spinta: 400, e: 0.9 } : { e: 0.5 }));
    }
    return { o, alto };
  },

  molle(y, caso, verso) {
    const o = [];
    for (let i = 0; i < 4; i++) {
      const y0 = y + 20 + i * 150, sinistra = (i % 2 === 0) === (verso > 0);
      o.push(sinistra ? seg(SIN, y0, 190, y0 + 120, { s: 13, spinta: 560, e: 0.9 }) : seg(DES, y0, 810, y0 + 120, { s: 13, spinta: 560, e: 0.9 }));
      if (i) o.push(chiodo(CENTRO + (sinistra ? 130 : -130), y0 + 30, 18));
    }
    return { o, alto: 640 };
  },

  corsie(y, caso) {
    // quattro corsie: quale sarà quella buona?
    const o = [260, 500, 740].map(x => seg(x, y + 70, x, y + 600)), zone = [];
    mescola(["turbo", "fango", "vento", "chiodi"], caso).forEach((cosa, i) => {
      const z = { x1: SIN + i * 240, x2: SIN + (i + 1) * 240, y1: y + 100, y2: y + 600, cosa };
      if (cosa === "turbo") zone.push({ ...z, fy: 1500 });
      else if (cosa === "fango") zone.push({ ...z, freno: 3.4 });
      else if (cosa === "vento") zone.push({ ...z, fy: -470 });
      else for (let k = 0; k < 4; k++) o.push(chiodo(z.x1 + (k % 2 ? 75 : 165), y + 180 + k * 115));
    });
    return { o, zone, alto: 650 };
  },

  portali(y, caso) {
    // tre cerchi: uno manda avanti, uno a metà, uno riporta in cima
    const uscite = mescola([560, 340, 10], caso), xs = mescola([220, 500, 780], caso);
    const portali = [220, 500, 780].map((x, i) => ({ x, y: y + 160, r: 44, ax: xs[i], ay: y + uscite[i], colore: ["#ff5ea8", "#5ee0ff", "#b6ff5e"][i] }));
    return { portali, alto: 640, o: [chiodo(360, y + 90), chiodo(640, y + 90), chiodo(110, y + 260), chiodo(360, y + 260), chiodo(640, y + 260), chiodo(890, y + 260), chiodo(110, y + 460), chiodo(360, y + 460), chiodo(640, y + 460), chiodo(890, y + 460)] };
  },

  ingranaggi(y, caso, verso) {
    const o = [], v = tra(caso, 2, 3), bracci = intero(caso, 2, 3);
    [[150, 383, 617, 850], [266, 500, 734]].forEach((xs, i) => xs.forEach((x, j) => o.push(...mulino(x, y + 100 + i * 230, 85, bracci, v * verso * ((i + j) % 2 ? -1 : 1), j))));
    return { o, alto: 480 };
  },

  ventilatori(y, caso, verso) {
    const o = [], zone = [], fasce = intero(caso, 2, 3), forza = tra(caso, 900, 1300);
    for (let i = 0; i < fasce; i++) {
      const y1 = y + 40 + i * 260;
      zone.push({ x1: SIN, x2: DES, y1, y2: y1 + 170, cosa: "aria", fx: forza * verso * (i % 2 ? -1 : 1) });
      for (let x = i % 2 ? 180 : 100; x < DES; x += 160) o.push(chiodo(x, y1 + 215));
    }
    return { o, zone, alto: fasce * 260 + 60 };
  },

  flipper(y, caso) {
    // respingenti in alto e due palette che sbattono sul buco in fondo
    const o = [cerchio(CENTRO, y + 60, 48, { spinta: 470, e: 0.9 }), cerchio(280, y + 170, 42, { spinta: 470, e: 0.9 }), cerchio(720, y + 170, 42, { spinta: 470, e: 0.9 })];
    const vel = tra(caso, 5, 7);
    o.push(seg(SIN, y + 300, 250, y + 420), seg(DES, y + 300, 750, y + 420));
    for (const lato of [-1, 1]) {
      const cx = CENTRO + lato * 235, cy = y + 440;
      o.push(mobile(seg(cx, cy, cx - lato * 130, cy + 60, { s: 12, e: 0.5 }), { tipo: "pendolo", cx, cy, ampiezza: 0.42, vel, fase: lato > 0 ? Math.PI : 0 }), cerchio(cx, cy, 16, { perno: true }));
    }
    return { o, alto: 600 };
  },

  sabbie(y, caso) {
    // fango per tutta la larghezza, con due strisce veloci da trovare
    const [a, b] = mescola([80, 300, 520, 740], caso), alto = 380;
    const zone = [{ x1: SIN, x2: DES, y1: y, y2: y + alto, cosa: "fango", freno: 2.6 }];
    for (const x of [a, b]) zone.push({ x1: x, x2: x + 150, y1: y, y2: y + alto, cosa: "turbo", fy: 2600 });
    return { zone, alto: alto + 40, o: [chiodo(260, y + 120), chiodo(500, y + 120), chiodo(740, y + 120), chiodo(140, y + 260), chiodo(380, y + 260), chiodo(620, y + 260), chiodo(860, y + 260)] };
  },

  trampolini(y, caso) {
    const o = [], righe = intero(caso, 2, 3), prima = intero(caso, 0, 1);
    for (let i = 0; i < righe; i++) for (const x of (i + prima) % 2 ? [330, 670] : [180, 500, 820]) {
      const a = tra(caso, 0.18, 0.4) * (caso() < 0.5 ? -1 : 1), dx = Math.cos(a) * 62, dy = Math.sin(a) * 62, cy = y + 90 + i * 220;
      o.push(seg(x - dx, cy - dy, x + dx, cy + dy, { s: 13, spinta: 520, e: 0.9 }));
    }
    return { o, alto: righe * 220 + 40 };
  },

  dischi(y, caso, verso) {
    const giro = tra(caso, 3, 5) * verso;
    return { alto: 720, o: [
      cerchio(CENTRO, y + 210, 190, { giro, e: 0.3, mu: 0.6 }), chiodo(130, y + 210, 18), chiodo(870, y + 210, 18),
      cerchio(215, y + 530, 125, { giro: -giro * 1.4, e: 0.3, mu: 0.6 }), cerchio(785, y + 530, 125, { giro: giro * 1.4, e: 0.3, mu: 0.6 }),
      chiodo(CENTRO, y + 560, 22),
    ] };
  },

  porte(y, caso, verso) {
    // tre porte girevoli, ognuna nel suo corridoio
    const o = [seg(345, y + 70, 345, y + 500), seg(655, y + 70, 655, y + 500)], bracci = intero(caso, 2, 3), v = tra(caso, 1.8, 2.8);
    [182, 500, 818].forEach((x, i) => o.push(...mulino(x, y + 280, 105, bracci, v * verso * (i % 2 ? -1 : 1) * tra(caso, 0.8, 1.2), i)));
    return { o, alto: 540 };
  },

  autoscontri(y, caso, verso) {
    // respingenti che girano in tondo
    const o = [], v = tra(caso, 1.2, 1.9) * verso;
    [[270, 180, 1], [730, 180, -1], [CENTRO, 470, 1]].forEach(([cx, d, s]) => {
      const cy = y + d;
      for (const k of [0, Math.PI]) o.push(mobile(cerchio(cx + Math.cos(k) * 115, cy + Math.sin(k) * 115, 38, { spinta: 420, e: 0.9 }), { tipo: "gira", cx, cy, vel: v * s, fase: 0 }));
      o.push(chiodo(cx, cy, 16));
    });
    return { o, alto: 640 };
  },

  pendoli(y, caso) {
    const o = [], vel = tra(caso, 1.6, 2.3);
    [220, 500, 780].forEach((cx, i) => {
      const cy = y + 10 + (i % 2) * 190, lungo = 250, moto = { tipo: "pendolo", cx, cy, ampiezza: 0.75, vel, fase: i * 2 };
      o.push(mobile(seg(cx, cy, cx, cy + lungo - 38, { s: 6, e: 0.2 }), moto), mobile(cerchio(cx, cy + lungo, 40, { e: 0.8 }), moto), cerchio(cx, cy, 17, { perno: true }));
    });
    return { o, alto: 530 };
  },
};

/** Tratti che rimandano indietro. Ce ne sono sempre alcuni in ogni mappa, in più rispetto a quelli scelti a caso. */
export const RITORNI = {
  botole(y, caso) {
    // cinque corridoi: in fondo ad alcuni c'è una botola che riporta su
    const o = [], portali = [], quali = mescola([0, 1, 2, 3, 4], caso).slice(0, 3);
    for (let i = 1; i < 5; i++) o.push(seg(SIN + i * 192, y + 60, SIN + i * 192, y + 330));
    for (const i of quali) portali.push({ x: SIN + 96 + i * 192, y: y + 250, r: 70, botola: true, posti: 1 });
    return { o, portali, alto: 380 };
  },

  geyser(y, caso) {
    // quattro bocche che eruttano a turno: chi ci passa nel momento sbagliato vola su
    const o = [], zone = [], periodo = tra(caso, 2.4, 3.2);
    const fasi = mescola([0, 0.25, 0.5, 0.75], caso);
    for (let i = 0; i < 4; i++) {
      const cx = SIN + 120 + i * 240;
      zone.push({ x1: cx - 72, x2: cx + 72, y1: y + 150, y2: y + 330, getto: { periodo, fase: fasi[i] * periodo, dura: periodo * 0.42, su: tra(caso, 1, 1.35) } });
      if (i) { const m = cx - 120; o.push(seg(m, y + 90, m - 46, y + 150), seg(m, y + 90, m + 46, y + 150), seg(m - 46, y + 150, m - 46, y + 330), seg(m + 46, y + 150, m + 46, y + 330)); }
    }
    o.push(seg(SIN, y + 110, SIN + 46, y + 150), seg(SIN + 46, y + 150, SIN + 46, y + 330), seg(DES, y + 110, DES - 46, y + 150), seg(DES - 46, y + 150, DES - 46, y + 330));
    return { o, zone, alto: 380 };
  },
};

const TITOLI = {
  chiodi: "dei chiodi", zigzag: "a zig zag", mulini: "dei mulini", respingenti: "dei respingenti", imbuto: "dell'imbuto",
  tettoie: "dei tetti ballerini", bivio: "del bivio", martello: "del martello", rulli: "dei rulli", nastri: "dei nastri",
  giostra: "della giostra", altalene: "delle altalene", cassetti: "dei cassetti", tegole: "delle tegole", costellazione: "delle bolle",
  molle: "delle molle", corsie: "delle quattro corsie", portali: "dei portali", ingranaggi: "degli ingranaggi", ventilatori: "dei ventilatori",
  flipper: "del flipper", sabbie: "delle sabbie mobili", trampolini: "dei trampolini", dischi: "dei dischi giganti",
  porte: "delle porte girevoli", autoscontri: "degli autoscontri", pendoli: "dei pendoli",
};

export const TEMI = [
  { nome: "Piscina", sfondo: "#0f7f8c", segno: "#0c7280", trama: "piastrelle", pieno: "#f6f1dd", mobile: "#ff7a45", ombra: "#08505a" },
  { nome: "Cortile", sfondo: "#b5432e", segno: "#a63a27", trama: "mattoni", pieno: "#fbe9cf", mobile: "#ffcb3d", ombra: "#74230f" },
  { nome: "Prato", sfondo: "#2f7d4b", segno: "#2a7345", trama: "strisce", pieno: "#fbfbef", mobile: "#ffd23f", ombra: "#184c2b" },
  { nome: "Mezzanotte", sfondo: "#24306b", segno: "#4a58a0", trama: "stelle", pieno: "#e6e9ff", mobile: "#ff6f91", ombra: "#131a42" },
  { nome: "Vulcano", sfondo: "#3a1a1c", segno: "#57211d", trama: "onde", pieno: "#ffd9b8", mobile: "#ff6a2b", ombra: "#1c0b0d" },
  { nome: "Ghiacciaio", sfondo: "#3f7fa6", segno: "#4b8cb3", trama: "triangoli", pieno: "#ffffff", mobile: "#ffd84d", ombra: "#173f5a" },
  { nome: "Luna park", sfondo: "#a8326f", segno: "#b53d7c", trama: "diagonali", pieno: "#ffeef7", mobile: "#63ecc6", ombra: "#5f1239" },
  { nome: "Officina", sfondo: "#50555e", segno: "#5a606a", trama: "diagonali", pieno: "#f1f1ec", mobile: "#ffc21a", ombra: "#2b2e34" },
  { nome: "Abisso", sfondo: "#0b3c5d", segno: "#134b70", trama: "bolle", pieno: "#d8f3ff", mobile: "#5ef2c2", ombra: "#052338" },
  { nome: "Astronave", sfondo: "#2a2147", segno: "#4a3d78", trama: "stelle", pieno: "#efeaff", mobile: "#b18cff", ombra: "#140e27" },
  { nome: "Deserto", sfondo: "#b0622a", segno: "#a25722", trama: "onde", pieno: "#fff0d6", mobile: "#6fe3da", ombra: "#5e2c0d" },
  { nome: "Giungla", sfondo: "#3d5f1f", segno: "#4a7027", trama: "bolle", pieno: "#fdf6d8", mobile: "#ff9d3c", ombra: "#1e330c" },
  { nome: "Pasticceria", sfondo: "#d9668f", segno: "#e0769c", trama: "bolle", pieno: "#fff6ec", mobile: "#8ff0e0", ombra: "#7d2546" },
  { nome: "Castello", sfondo: "#565a78", segno: "#4b4f6b", trama: "mattoni", pieno: "#f3ead2", mobile: "#ff5a4e", ombra: "#2c2e42" },
  { nome: "Sala giochi", sfondo: "#17181d", segno: "#2b2d38", trama: "piastrelle", pieno: "#f4f4f8", mobile: "#3df08a", ombra: "#000000" },
  { nome: "Tramonto", sfondo: "#c2513f", segno: "#cf6247", trama: "strisce", pieno: "#fff1d9", mobile: "#ffd84a", ombra: "#5b1d2b" },
];

/** Regole che valgono per una gara sola. gravita, attrito e raggio moltiplicano; rimbalzo si somma. */
export const SPECIALI = {
  luna: { nome: "Gravità lunare", spiega: "si cade al rallentatore", gravita: 0.5 },
  gomma: { nome: "Super rimbalzo", spiega: "le biglie sono di gomma", rimbalzo: 0.4 },
  ghiaccio: { nome: "Pista ghiacciata", spiega: "si scivola ovunque", attrito: 0.05 },
  colossi: { nome: "Biglie enormi", spiega: "spazio stretto per tutti", raggio: 1.25 },
  mini: { nome: "Mini biglie", spiega: "passano dappertutto", raggio: 0.68 },
  buio: { nome: "Corsa al buio", spiega: "si vede solo vicino alle biglie", buio: true },
  impazziti: { nome: "Ostacoli impazziti", spiega: "tutto gira più veloce", ritmo: 1.6 },
  tempesta: { nome: "Tempesta", spiega: "il vento cambia di continuo", tempesta: 520 },
  pesante: { nome: "Gravità pesante", spiega: "si cade a tutta velocità", gravita: 1.6 },
  scambi: { nome: "Cambio di posto", spiega: "ogni 8 secondi il primo finisce decimo", scambi: true },
  comandi: { nome: "Comandi scatenati", spiega: "SALTA, SX e DX ogni secondo", riposo: 1 },
  scatole: { nome: "Pioggia di scatole", spiega: "sorprese a ogni tratto", scatole: 5 },
};

export const LUNGHEZZE = { corta: 7, media: 12, lunga: 18 };
export const Y_CANCELLO = 420;

/** Sceglie dall'elenco evitando, se si può, quelli già usati. */
const nuovoDa = (lista, usato, caso) => { const l = lista.filter(x => x !== usato); return l[Math.floor(caso() * l.length)]; };

export function creaMappa(seme, { lunghezza = "media", speciali = true, evita = null } = {}) {
  const caso = casuale(seme);
  const quanti = LUNGHEZZE[lunghezza] ?? LUNGHEZZE.media;
  const scelti = [], vecchi = new Set(evita?.tratti ?? []);
  while (scelti.length < quanti) {
    // un mazzo mescolato alla volta, con davanti i tratti che non c'erano nella mappa di prima. Tre vecchi
    // restano in gioco: escludendoli tutti si finirebbe per alternare sempre gli stessi due gruppi.
    const ripescati = new Set(mescola([...vecchi], caso).slice(0, 3));
    const vecchio = t => vecchi.has(t) && !ripescati.has(t);
    const mazzo = mescola(Object.keys(TRATTI), caso).sort((a, b) => vecchio(a) - vecchio(b));
    if (mazzo[0] === scelti.at(-1)) mazzo.push(mazzo.shift());
    scelti.push(...mazzo.slice(0, quanti - scelti.length));
  }
  const tema = nuovoDa(TEMI, TEMI.find(t => t.nome === evita?.tema?.nome), caso);
  const regola = speciali && caso() < 0.6 ? nuovoDa(Object.keys(SPECIALI), evita?.speciale?.id, caso) : null;
  const speciale = regola ? { id: regola, ...SPECIALI[regola] } : null;

  const ostacoli = [
    mobile(seg(SIN - 30, Y_CANCELLO, CENTRO, Y_CANCELLO, { s: 12 }), { tipo: "cancello", verso: -1, aperto: null }),
    mobile(seg(CENTRO, Y_CANCELLO, DES + 30, Y_CANCELLO, { s: 12 }), { tipo: "cancello", verso: 1, aperto: null }),
  ];
  const inizi = [], scatole = [], zone = [], portali = [];
  const perRiga = speciale?.scatole ?? 3, largo = 660 / (perRiga - 1);
  let y = Y_CANCELLO + 210, ritrovo = null;
  // dove si torna su: una volta nella prima parte e due nel finale, dopo la ripartenza
  const giri = mescola(Object.keys(RITORNI), caso), fila = [...scelti];
  fila.push(giri[0]);
  fila.splice(Math.round(quanti * 0.75), 0, giri[1]);
  fila.splice(Math.round(quanti * 0.6), 0, "ritrovo");
  fila.splice(Math.round(quanti * 0.3), 0, giri[Math.floor(caso() * giri.length)]);
  for (const nome of fila) {
    if (nome === "ritrovo") {
      ritrovo = y + 330;
      for (const [ax, bx, verso] of [[SIN - 30, CENTRO, -1], [CENTRO, DES + 30, 1]]) ostacoli.push(mobile(seg(ax, ritrovo, bx, ritrovo, { s: 12 }), { tipo: "cancello", verso, aperto: null, ritrovo: true }));
      y += 330 + 230;
      continue;
    }
    const t = (TRATTI[nome] ?? RITORNI[nome])(y, caso, caso() < 0.5 ? -1 : 1);
    for (const p of t.portali ?? []) if (p.botola) { p.ax = tra(caso, 150, 850); p.ay = inizi[Math.max(0, inizi.length - 2)] - 40; }
    // scatole a sorpresa nello spazio libero tra un tratto e l'altro
    if (inizi.length % 2 || speciale?.scatole) {
      for (let i = 0; i < perRiga; i++) scatole.push({ x: 170 + i * largo + (caso() - 0.5) * largo / 2, y: y - 62, r: 25, torna: 0 });
    }
    inizi.push(y);
    ostacoli.push(...t.o);
    zone.push(...(t.zone ?? []));
    portali.push(...(t.portali ?? []));
    y += t.alto + 70;
  }
  // gran finale: un mulino gigante davanti al traguardo
  ostacoli.push(...mulino(CENTRO, y + 290, 290, intero(caso, 3, 5), tra(caso, 1.1, 1.5) * (caso() < 0.5 ? 1 : -1)));
  if (speciale?.ritmo) {
    for (const m of new Set(ostacoli.map(o => o.moto).filter(m => m?.vel))) m.vel *= speciale.ritmo;
    for (const o of ostacoli) if (o.giro) o.giro *= speciale.ritmo;
  }
  const traguardo = y + 760;
  const nuovi = scelti.filter(t => !vecchi.has(t));
  const simbolo = (nuovi.length ? nuovi : scelti)[Math.floor(caso() * (nuovi.length || scelti.length))];
  return {
    seme, nome: `${tema.nome} ${TITOLI[simbolo]}`,
    tratti: scelti, inizi, scatole, zone, portali, ostacoli, ritrovo, traguardo, fondo: traguardo + 520, tema, speciale,
  };
}
