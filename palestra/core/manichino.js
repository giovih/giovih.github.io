// Manichino animato per l'atlante dei muscoli: un corpo stilizzato fa l'esercizio tipico del muscolo,
// e il muscolo si accorcia, si gonfia e si accende quando lavora.
// Solo calcoli, niente DOM: disegnaScena() restituisce la lista dei percorsi SVG, sempre nello stesso ordine,
// così lo schermo crea gli elementi una volta e poi cambia solo l'attributo "d" a ogni fotogramma.
//
// Angoli in gradi come in SVG: 0 = destra, 90 = giù, -90 = su. Di lato il manichino guarda a destra.
// Pose di lato (angoli delle articolazioni, relativi):
//   t = direzione del busto (dal bacino al collo), fl = flessione della schiena (in avanti +),
//   nk = testa (mento in giù +), sh = spalla (0 = braccio lungo il fianco, 90 = braccio in avanti),
//   el = gomito (0 = dritto), wr = polso, hp = anca (0 = coscia in linea col busto, 90 = coscia in avanti),
//   kn = ginocchio (0 = dritto), an = caviglia (0 = piede a squadra, + = in punta).
// Pose di fronte / di schiena (angoli assoluti del lato destro dello schermo, il sinistro è a specchio):
//   U = braccio, F = avambraccio, k = quanto si vede il braccio (1 = di lato, 0 = puntato verso di te),
//   T = coscia, Sn = gamba, lat = piega di lato del busto, su = spalle alzate.

const R = Math.PI / 180;
const dir = g => [Math.cos(g * R), Math.sin(g * R)];
const piu = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const meno = (a, b) => [a[0] - b[0], a[1] - b[1]];
const lungh = v => Math.hypot(v[0], v[1]);
const angoloDi = v => Math.atan2(v[1], v[0]) / R;
const mix = (a, b, x) => a + (b - a) * x;
const liscio = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const n1 = v => (Math.round(v * 10) / 10).toString();
const P2 = p => `${n1(p[0])} ${n1(p[1])}`;

/* ---------- percorsi ---------- */

// mentre si calcola il riquadro della scena, ogni punto disegnato finisce qui
let raccolta = null;
const segna = (p, r = 0) => { if (raccolta) raccolta.push([p[0] - r, p[1] - r], [p[0] + r, p[1] + r]); };

/** Curva chiusa e morbida che passa per tutti i punti (Catmull-Rom). */
export function chiuso(p) {
  const n = p.length;
  if (n < 3) return '';
  if (raccolta) p.forEach(q => segna(q));
  let d = `M${P2(p[0])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${P2(c)}`;
  }
  return d + 'Z';
}

/** Curva aperta e morbida. */
export function aperto(p) {
  if (p.length < 2) return '';
  if (raccolta) p.forEach(q => segna(q));
  let d = `M${P2(p[0])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${P2(c)}`;
  }
  return d;
}

const cerchio = (c, r) => (segna(c, r), `M${n1(c[0] - r)} ${n1(c[1])}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0Z`);
const linea = (a, b) => (segna(a), segna(b), `M${P2(a)}L${P2(b)}`);

/** Ellisse ruotata (come percorso). */
function ellisse(c, rx, ry, ang = 0) {
  const p = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    const [ca, sa] = dir(ang);
    p.push([c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]);
  }
  return chiuso(p);
}

/** Rettangolo con gli angoli tondi, centrato in c e ruotato di ang gradi. */
function rettangolo(c, w, h, ang = 0, r = 3) {
  r = Math.min(r, w / 2, h / 2);
  const [ca, sa] = dir(ang);
  const T = ([x, y]) => [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca];
  if (raccolta) [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].forEach(q => segna(T(q)));
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
  const arco = q => `A${n1(r)} ${n1(r)} 0 0 1 ${P2(T(q))}`;
  return `M${P2(T([x0 + r, y0]))}L${P2(T([x1 - r, y0]))}${arco([x1, y0 + r])}L${P2(T([x1, y1 - r]))}${arco([x1 - r, y1])}`
    + `L${P2(T([x0 + r, y1]))}${arco([x0, y1 - r])}L${P2(T([x0, y0 + r]))}${arco([x0 + r, y0])}Z`;
}

/** Valore di un profilo [[s, v], ...] in s (a tratti lineari). */
function valore(prof, s) {
  if (s <= prof[0][0]) return prof[0][1];
  for (let i = 1; i < prof.length; i++) {
    if (s <= prof[i][0]) { const [s0, v0] = prof[i - 1], [s1, v1] = prof[i]; return v0 + (v1 - v0) * (s - s0) / (s1 - s0); }
  }
  return prof[prof.length - 1][1];
}

/** Gobba: 0 ai bordi di [s1, s2], 1 al centro. */
const gobba = (s, s1, s2) => (s <= s1 || s >= s2 ? 0 : Math.sin(Math.PI * (s - s1) / (s2 - s1)));

/* ---------- misure del corpo (unità del disegno) ---------- */

const BUSTO = 52, COLLO = 7, BRACCIO = 29, AVAMBRACCIO = 25, COSCIA = 39, GAMBA = 37;
const SPALLA_S = 0.88; // dove sta la spalla lungo il busto

// profili di lato: f = davanti, b = dietro (spessore dall'asse)
const PR_BRACCIO = { f: [[0, 6.2], [0.25, 5.6], [0.55, 5.1], [0.85, 4.2], [1, 3.7]], b: [[0, 6.4], [0.3, 5.8], [0.6, 5.0], [0.85, 4.2], [1, 3.8]] };
const PR_AVAMBRACCIO = { f: [[0, 3.9], [0.25, 4.3], [0.7, 3.1], [1, 2.6]], b: [[0, 4.1], [0.3, 4.3], [1, 2.6]] };
const PR_COSCIA = { f: [[0, 8.2], [0.3, 8.3], [0.7, 6.5], [0.92, 5.0], [1, 4.6]], b: [[0, 8.6], [0.25, 7.3], [0.6, 6.1], [0.9, 4.7], [1, 4.4]] };
const PR_GAMBA = { f: [[0, 4.7], [0.3, 4.1], [0.8, 3.0], [1, 2.8]], b: [[0, 4.6], [0.18, 5.9], [0.36, 6.2], [0.62, 4.0], [1, 2.6]] };
const PR_BUSTO_F = [[-0.2, 4], [-0.08, 6.5], [0.1, 8.4], [0.3, 9.0], [0.5, 9.6], [0.66, 11.6], [0.8, 12.2], [0.9, 10.4], [0.97, 7], [1.02, 4.6]];
const PR_BUSTO_B = [[-0.22, 4], [-0.18, 9], [-0.06, 12.2], [0.08, 11.2], [0.2, 8.6], [0.36, 8.0], [0.55, 9.4], [0.75, 11.0], [0.9, 9.8], [0.98, 6.4], [1.02, 5]];
const S_BUSTO = [-0.21, -0.14, -0.06, 0.04, 0.14, 0.25, 0.36, 0.46, 0.56, 0.66, 0.76, 0.85, 0.93, 1.0];

// di fronte / di schiena: mezza larghezza del busto
const PR_FRONTE = [[-0.2, 12.4], [-0.06, 13.2], [0.16, 12.2], [0.34, 11.0], [0.52, 12.0], [0.68, 13.8], [0.8, 15.2], [0.9, 16.4], [0.97, 13.6], [1.02, 6.8], [1.05, 5]];
const S_FRONTE = [-0.2, -0.1, 0.02, 0.16, 0.34, 0.52, 0.68, 0.8, 0.9, 0.97, 1.02];
const PR_BRACCIO_FR = { f: [[0, 6.6], [0.3, 6.0], [0.65, 5.1], [1, 4.0]], b: [[0, 6.6], [0.3, 6.0], [0.65, 5.1], [1, 4.0]] };
const PR_AVAMB_FR = { f: [[0, 4.3], [0.3, 4.7], [1, 2.9]], b: [[0, 4.3], [0.3, 4.7], [1, 2.9]] };
const PR_COSCIA_FR = { f: [[0, 9.0], [0.3, 8.5], [0.75, 6.4], [1, 4.9]], b: [[0, 9.0], [0.3, 8.5], [0.75, 6.4], [1, 4.9]] };
const PR_GAMBA_FR = { f: [[0, 4.7], [0.25, 5.3], [0.6, 4.1], [1, 3.0]], b: [[0, 4.7], [0.25, 5.3], [0.6, 4.1], [1, 3.0]] };

/* ---------- pezzi del corpo ---------- */

/**
 * Un arto tra J1 e J2. Il lato "f" è a destra di chi va da J1 a J2 ruotato di -90°, il lato "b" dall'altra parte.
 * piu = { f: s => cm in più, b: ... } per il muscolo gonfio.
 */
function arto(J1, J2, pr, piuF, piuB) {
  const v = meno(J2, J1), L = lungh(v) || 0.01, u = [v[0] / L, v[1] / L];
  const nf = [u[1], -u[0]], nb = [-u[1], u[0]];
  const S = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const pt = (s, n, r) => piu(piu(J1, u, s * L), n, r);
  const p = [];
  for (const s of S) p.push(pt(s, nf, valore(pr.f, s) + (piuF ? piuF(s) : 0)));
  p.push(piu(J2, u, Math.min(valore(pr.f, 1), valore(pr.b, 1)) * 0.9));
  for (let i = S.length - 1; i >= 0; i--) p.push(pt(S[i], nb, valore(pr.b, S[i]) + (piuB ? piuB(S[i]) : 0)));
  p.push(piu(J1, u, -Math.min(valore(pr.f, 0), valore(pr.b, 0)) * 0.85));
  return chiuso(p);
}

/** Muscolo a mezzaluna lungo un lato di un arto: segue il bordo e si gonfia. Restituisce forma e fibre. */
function mezzaluna(punto, raggio, s1, s2, spess, c) {
  // punto(s, r) = punto sul bordo a distanza r dall'asse; raggio(s) = bordo esterno (già gonfio)
  const N = 8, out = [], inn = [], f1 = [], f2 = [];
  for (let i = 0; i <= N; i++) {
    const s = s1 + (s2 - s1) * i / N;
    const g = gobba(s, s1, s2), r = raggio(s);
    const sp = spess * Math.pow(g, 0.6) * (1 + 0.25 * c);
    out.push(punto(s, r));
    inn.push(punto(s, r - sp));
    if (i > 0 && i < N) { f1.push(punto(s, r - sp * 0.36)); f2.push(punto(s, r - sp * 0.7)); }
  }
  return { d: chiuso([...out, ...inn.slice(1, -1).reverse()]), fibre: aperto(f1) + aperto(f2) };
}

/** Spina dorsale piegabile: restituisce mappa(s, f) → punto, con asse e normale "davanti" continui. */
function spina(P, t, t2, alza = null) {
  // l'angolo passa da t a t2 tra s = 0.3 e 0.66
  const ang = s => t + (t2 - t) * liscio((s - 0.3) / 0.36);
  const passo = 0.02, tab = [];
  let p = [...P];
  for (let s = 0; s <= 1.12 + 1e-9; s += passo) { tab.push({ s, p: [...p], a: ang(s) }); p = piu(p, dir(ang(s + passo / 2)), BUSTO * passo); }
  const sotto = [];
  p = [...P];
  for (let s = 0; s >= -0.3 - 1e-9; s -= passo) { sotto.push({ s, p: [...p], a: t }); p = piu(p, dir(t), -BUSTO * passo); }
  const cerca = s => {
    if (s <= 0) { const i = Math.min(sotto.length - 1, Math.round(-s / passo)); return sotto[i]; }
    const i = Math.min(tab.length - 1, Math.round(s / passo)); return tab[i];
  };
  return (s, f) => {
    const q = cerca(s);
    const extra = (s - q.s) * BUSTO;
    let base = piu(q.p, dir(q.a), extra);
    if (alza) base = piu(base, dir(q.a), alza(s));
    return piu(base, dir(q.a + 90), f);
  };
}

/* ---------- risolutore a due ossa (ginocchio o gomito tra due punti fissi) ---------- */

function dueOssa(J, T, L1, L2, piega) {
  const v = meno(T, J);
  const d = Math.max(Math.abs(L1 - L2) + 0.01, Math.min(L1 + L2 - 0.01, lungh(v)));
  const a = angoloDi(v);
  const b = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))) / R;
  const M = piu(J, dir(a + piega * b), L1);
  const fine = piu(J, dir(a), d);
  return { M, fine, a1: angoloDi(meno(M, J)), a2: angoloDi(meno(fine, M)) };
}

/* ---------- scheletro ---------- */

function scheletroLato(sc, q) {
  const t2 = q.t + (q.fl || 0);
  const mappa = spina(q.P, q.t, t2);
  const k = {};
  k.mappa = mappa; k.t = q.t; k.t2 = t2;
  k.S = mappa(SPALLA_S, -1);
  k.P = [...q.P];
  // braccio
  if (sc.ik?.braccia) {
    const bi = sc.ik.braccia;
    const W = bi.torso ? mappa(bi.torso[0], bi.torso[1]) : bi.mano;
    const r = dueOssa(k.S, W, BRACCIO, AVAMBRACCIO, bi.piega || 1);
    k.E = r.M; k.W = r.fine; k.aU = r.a1; k.aF = r.a2;
  } else {
    k.aU = t2 + 180 - (q.sh || 0);
    k.E = piu(k.S, dir(k.aU), BRACCIO);
    k.aF = k.aU - (q.el || 0);
    k.W = piu(k.E, dir(k.aF), AVAMBRACCIO);
  }
  k.aH = k.aF - (q.wr || 0);
  k.pugno = piu(k.W, dir(k.aH), 3.4);
  // gamba
  if (sc.ik?.gambe) {
    const g = sc.ik.gambe;
    const r = dueOssa(k.P, g.caviglia, COSCIA, GAMBA, g.piega || -1);
    k.K = r.M; k.A = r.fine; k.aT = r.a1; k.aS = r.a2;
    k.aP = (g.piede ?? 0) + (q.an || 0);
  } else {
    k.aT = q.t + 180 - (q.hp || 0);
    k.K = piu(k.P, dir(k.aT), COSCIA);
    k.aS = k.aT + (q.kn || 0);
    k.A = piu(k.K, dir(k.aS), GAMBA);
    k.aP = k.aS - 90 + (q.an || 0);
  }
  // punta del piede (dove appoggia l'avampiede)
  k.punta = piu(piu(k.A, dir(k.aP), 14.5), dir(k.aP + 90), 4);
  // collo e testa
  k.N = mappa(1.0, -1.4);
  k.aN = t2 + (q.nk || 0) * 0.5;
  k.N2 = piu(k.N, dir(k.aN), COLLO);
  k.aTesta = t2 + (q.nk || 0);
  return k;
}

function scheletroFronte(sc, q) {
  const t2 = q.t + (q.lat || 0);
  const su = q.su || 0;
  const alza = su ? s => -su * liscio((s - 0.78) / 0.14) : null;
  const mappa = spina(q.P, q.t, t2, alza);
  const k = { mappa, t: q.t, t2, su };
  k.P = [...q.P];
  const lati = [['dx', 1], ['sx', -1]];
  for (const [l, seg] of lati) {
    const S = mappa(0.9, 15 * seg);
    const U = seg > 0 ? q.U : 180 - (q.Usx ?? q.U);
    const F = seg > 0 ? q.F : 180 - (q.Fsx ?? q.F);
    const kk = seg > 0 ? (q.k ?? 1) : (q.ksx ?? q.k ?? 1);
    const E = piu(S, dir(U), BRACCIO * kk), W = piu(E, dir(F), AVAMBRACCIO * kk);
    k['S' + l] = S; k['E' + l] = E; k['W' + l] = W; k['U' + l] = U; k['F' + l] = F; k['k' + l] = kk;
    k['pugno' + l] = piu(W, dir(F), 3.2 * Math.max(0.3, kk));
    const H = mappa(-0.06, 7.2 * seg);
    const T = seg > 0 ? q.T : 180 - (q.Tsx ?? q.T);
    const Sn = seg > 0 ? q.Sn : 180 - (q.Snsx ?? q.Sn);
    const K = piu(H, dir(T), COSCIA), A = piu(K, dir(Sn), GAMBA);
    k['H' + l] = H; k['K' + l] = K; k['A' + l] = A;
  }
  k.N = mappa(1.0, 0);
  k.aN = t2;
  k.N2 = piu(k.N, dir(t2), COLLO);
  return k;
}

/* ---------- scene: un esercizio per ogni muscolo ---------- */

const PAV = 168; // pavimento

export const SCENE = {
  bicipiti: {
    vista: 'lato', esercizio: 'Curl con manubri',
    testo: 'Il gomito si piega e porta su il manubrio: il bicipite si accorcia e si gonfia.',
    a: { P: [92, 88], t: -90, sh: 4, el: 8, wr: 0, hp: 0, kn: 2, an: 2 },
    b: { sh: 14, el: 138, wr: -18 },
    muscolo: 'bicipiti', ombra: [96, 30],
    attrezzi: [{ tipo: 'manubrio', mano: 'lontana' }, { tipo: 'manubrio', mano: 'vicina' }],
  },
  tricipiti: {
    vista: 'lato', esercizio: 'Pushdown al cavo',
    testo: 'Il gomito si distende e spinge giù la maniglia: il tricipite, dietro il braccio, si accorcia.',
    a: { P: [82, 90], t: -78, sh: 0, el: 112, wr: 0, hp: 12, kn: 12, an: -12 },
    b: { sh: -4, el: 2 },
    muscolo: 'tricipiti', ombra: [90, 30],
    attrezzi: [{ tipo: 'torre', x: 150 }, { tipo: 'cavo', da: [150, 6], mano: 'vicina' }],
  },
  avambracci: {
    vista: 'lato', esercizio: 'Curl dei polsi',
    testo: 'Gli avambracci sono appoggiati sulle cosce: il polso si piega verso l\'alto e lavorano i muscoli dell\'avambraccio.',
    a: { P: [86, 117], t: -42, fl: 8, nk: 16, sh: 24, el: 108, wr: -64, hp: 124, kn: 76, an: 0 },
    b: { wr: 42 },
    muscolo: 'avambracci', ombra: [100, 34],
    attrezzi: [{ tipo: 'panca', x1: 52, x2: 112, y: 127 }, { tipo: 'manubrio', mano: 'lontana' }, { tipo: 'manubrio', mano: 'vicina' }],
  },
  petto: {
    vista: 'lato', esercizio: 'Panca piana con manubri',
    testo: 'Sdraiato sulla panca, le braccia spingono i manubri verso l\'alto: il petto si accorcia.',
    a: { P: [128, 108], t: 180, nk: -4, sh: -58, el: 148, wr: 0 },
    b: { sh: 88, el: 2 },
    ik: { gambe: { caviglia: [168, 163.8], piega: -1 } },
    muscolo: 'petto', ombra: [112, 50],
    attrezzi: [{ tipo: 'panca', x1: 52, x2: 140, y: 118 }, { tipo: 'manubrio', mano: 'lontana' }, { tipo: 'manubrio', mano: 'vicina' }],
  },
  addome: {
    vista: 'lato', esercizio: 'Crunch',
    testo: 'Sdraiato a terra, le spalle si staccano e il busto si arrotola: l\'addome si accorcia.',
    a: { P: [118, 154], t: 180, fl: 0, nk: 0, sh: 16, el: 158 },
    b: { fl: 42, nk: 16 },
    ik: { gambe: { caviglia: [160, 163.8], piega: -1 } },
    muscolo: 'addome', ombra: [110, 52],
    attrezzi: [{ tipo: 'tappetino', x1: 30, x2: 182 }],
  },
  lombari: {
    vista: 'lato', esercizio: 'Iperestensioni',
    testo: 'Le gambe sono bloccate e il busto risale da piegato fino in linea: lavorano i muscoli lungo la colonna.',
    a: { P: [100, 76], t: 64, fl: 14, nk: 0, sh: 16, el: 158, hp: 109, kn: 0, an: 0 },
    b: { t: -45, fl: -6, hp: 0 },
    muscolo: 'lombari', ombra: [90, 40],
    attrezzi: [{ tipo: 'iperestensione' }],
  },
  glutei: {
    vista: 'lato', esercizio: 'Hip thrust',
    testo: 'Con la schiena sulla panca, il bacino sale fino a fare un ponte: il gluteo si accorcia e si stringe.',
    a: { P: [101, 147], t: 214, nk: 0, sh: 4, el: 20 },
    b: { P: [112, 121], t: 180, nk: 8 },
    ancora: 'spalla',
    ik: { gambe: { caviglia: [154, 163.8], piega: -1 } },
    muscolo: 'glutei', ombra: [110, 48],
    attrezzi: [{ tipo: 'panca', x1: 22, x2: 66, y: 128 }, { tipo: 'disco', su: 'bacino', f: 13, r: 12 }],
  },
  quadricipiti: {
    vista: 'lato', esercizio: 'Squat',
    testo: 'Dall\'accosciata il ginocchio si distende e ti rialzi: il quadricipite davanti alla coscia si accorcia.',
    a: { P: [76, 124], t: -46, fl: -4, nk: -10 },
    b: { P: [99, 88], t: -86, fl: 0, nk: 0 },
    ik: { gambe: { caviglia: [103, 163.8], piega: -1 }, braccia: { torso: [0.92, -11], piega: -1 } },
    muscolo: 'quadricipiti', ombra: [100, 34],
    attrezzi: [{ tipo: 'disco', su: 'torso', s: 0.93, f: -11, r: 15 }],
  },
  femorali: {
    vista: 'lato', esercizio: 'Leg curl sdraiato',
    testo: 'A pancia in giù, il ginocchio si piega e porta il rullo verso il sedere: i femorali dietro la coscia si accorciano.',
    a: { P: [100, 112], t: 0, nk: -12, sh: 120, el: 50, hp: 0, kn: 6, an: 10 },
    b: { kn: 112 },
    muscolo: 'femorali', ombra: [104, 60],
    attrezzi: [{ tipo: 'panca', x1: 50, x2: 168, y: 123 }, { tipo: 'leva', perno: [60, 120] }],
  },
  polpacci: {
    vista: 'lato', esercizio: 'Calf raise sul gradino',
    testo: 'L\'avampiede resta sul gradino e il tallone sale: il polpaccio si accorcia.',
    a: { P: [92, 79.6], t: -90, sh: 4, el: 10, hp: 0, kn: 0, an: -14 },
    b: { an: 34 },
    ancora: 'punta',
    muscolo: 'polpacci', ombra: [110, 26],
    attrezzi: [{ tipo: 'gradino', x1: 98, x2: 146, y: 156.4 }],
  },
  spalle: {
    vista: 'fronte', esercizio: 'Alzate laterali',
    testo: 'Le braccia salgono di lato fino all\'altezza delle spalle: il deltoide sopra la spalla si accorcia.',
    a: { P: [100, 88], t: -90, U: 80, F: 84, T: 93, Sn: 91 },
    b: { U: -2, F: 6 },
    muscolo: 'spalle', ombra: [100, 34],
    attrezzi: [{ tipo: 'manubrio', mano: 'dx' }, { tipo: 'manubrio', mano: 'sx' }],
  },
  obliqui: {
    vista: 'fronte', esercizio: 'Piegamenti laterali',
    testo: 'Il busto si piega di lato con il manubrio nell\'altra mano: l\'obliquo sul fianco si accorcia.',
    a: { P: [100, 88], t: -90, lat: 17, U: 88, F: 90, Usx: -58, Fsx: -168, T: 93, Sn: 91 },
    b: { lat: -17 },
    muscolo: 'obliqui', ombra: [100, 34],
    attrezzi: [{ tipo: 'manubrio', mano: 'dx' }],
  },
  schiena: {
    vista: 'retro', esercizio: 'Trazioni alla sbarra',
    testo: 'Appeso alla sbarra, i gomiti scendono verso i fianchi e il corpo sale: i dorsali si accorciano e si allargano.',
    a: { P: [100, 104], t: -90, U: -62, F: -72, T: 93, Sn: 92 },
    b: { U: 36, F: -100 },
    ancora: 'mani',
    muscolo: 'schiena', ombra: [100, 18],
    attrezzi: [{ tipo: 'sbarra', y: 4, x1: 46, x2: 154 }],
  },
  trapezio: {
    vista: 'retro', esercizio: 'Scrollate con manubri',
    testo: 'Le spalle salgono verso le orecchie: il trapezio si accorcia.',
    a: { P: [100, 88], t: -90, su: 0, U: 87, F: 89, T: 93, Sn: 91 },
    b: { su: 7 },
    muscolo: 'trapezio', ombra: [100, 34],
    attrezzi: [{ tipo: 'manubrio', mano: 'dx' }, { tipo: 'manubrio', mano: 'sx' }],
  },
  post: {
    vista: 'retro', esercizio: 'Alzate posteriori (reverse fly)',
    testo: 'Le braccia, tese in avanti, si aprono indietro fino a fare una T: la parte dietro della spalla si accorcia.',
    a: { P: [100, 88], t: -90, U: 14, F: 14, k: 0.2, T: 93, Sn: 91 },
    b: { U: 0, F: 0, k: 1 },
    bracciaSotto: true,
    muscolo: 'post', ombra: [100, 34],
    attrezzi: [],
  },
};

/** Posa a metà strada tra a e b (fase 0 = a, 1 = b). */
function posa(sc, fase) {
  const q = {};
  const chiavi = new Set([...Object.keys(sc.a), ...Object.keys(sc.b || {})]);
  for (const c of chiavi) {
    const va = sc.a[c], vb = sc.b?.[c] ?? va;
    if (Array.isArray(va)) q[c] = [mix(va[0], vb[0], fase), mix(va[1], vb[1], fase)];
    else q[c] = mix(va ?? 0, vb ?? 0, fase);
  }
  return q;
}

const PUNTI_ANCORA = {
  spalla: k => k.S,
  punta: k => k.punta,
  mani: k => [(k.Wdx[0] + k.Wsx[0]) / 2, (k.Wdx[1] + k.Wsx[1]) / 2],
};

/** Scheletro alla fase data, con il punto d'appoggio fermo dov'era all'inizio. */
export function scheletro(sc, fase) {
  const fare = sc.vista === 'lato' ? scheletroLato : scheletroFronte;
  const q = posa(sc, fase);
  let k = fare(sc, q);
  if (sc.ancora) {
    const fermo = PUNTI_ANCORA[sc.ancora](fare(sc, posa(sc, 0)));
    const ora = PUNTI_ANCORA[sc.ancora](k);
    const d = meno(fermo, ora);
    if (Math.abs(d[0]) + Math.abs(d[1]) > 0.01) k = fare(sc, { ...q, P: piu(q.P, d) });
  }
  return k;
}

/* ---------- disegno ---------- */

// dove sta ogni muscolo, di lato
const MUSCOLI_LATO = {
  bicipiti: { parte: 'braccio', lato: 'f', s1: 0.14, s2: 0.9, gonfio: 2.4, spess: 3.6 },
  tricipiti: { parte: 'braccio', lato: 'b', s1: 0.04, s2: 0.86, gonfio: 1.7, spess: 3.6 },
  avambracci: { parte: 'avambraccio', lato: 'f', s1: 0.03, s2: 0.74, gonfio: 1.3, spess: 2.8 },
  quadricipiti: { parte: 'coscia', lato: 'f', s1: 0.08, s2: 0.95, gonfio: 2.2, spess: 5.4 },
  femorali: { parte: 'coscia', lato: 'b', s1: 0.1, s2: 0.9, gonfio: 2.2, spess: 5 },
  polpacci: { parte: 'gamba', lato: 'b', s1: 0.04, s2: 0.72, gonfio: 2.8, spess: 5.2 },
  petto: { parte: 'busto', lato: 'f', s1: 0.6, s2: 0.96, gonfio: 1.8, spess: 5.2 },
  addome: { parte: 'busto', lato: 'f', s1: 0.05, s2: 0.6, gonfio: 0.9, spess: 4.2, tagli: 3 },
  lombari: { parte: 'busto', lato: 'b', s1: 0.1, s2: 0.56, gonfio: 1.4, spess: 4.4 },
  glutei: { parte: 'busto', lato: 'b', s1: -0.22, s2: 0.15, gonfio: 2.0, spess: 6.5 },
};

const pelle = (d, lontano) => ({ c: lontano ? 'mn-lontano' : 'mn-pelle', d });

/** Aggiunge alla lista le quattro forme di un muscolo: alone, base, colore acceso, fibre. */
function aggiungiMuscolo(out, m, c, pulsa) {
  out.push({ c: 'mn-alone', d: m.d, o: Math.min(1, 0.08 + 0.5 * c + 0.18 * pulsa) });
  out.push({ c: 'mn-muscolo', d: m.d });
  out.push({ c: 'mn-muscolo-acceso', d: m.d, o: Math.min(1, 0.12 + 0.88 * c) });
  out.push({ c: 'mn-fibre', d: m.fibre || '' });
}

/** Il manichino di lato. */
function disegnaLato(sc, k, c, pulsa) {
  const out = [];
  const mu = MUSCOLI_LATO[sc.muscolo];
  const gonfio = (parte, lato) => (mu && mu.parte === parte && mu.lato === lato ? s => mu.gonfio * c * gobba(s, mu.s1, mu.s2) : null);
  const OFF = sc.lontano || [-2.4, -1.4];
  const sposta = p => piu(p, OFF);

  attrezzi(out, sc, k, 'fondo');
  out.push({ c: 'mn-ombra', d: ellisse([sc.ombra[0], PAV + 1.5], sc.ombra[1], 2.6) });

  const gamba = (lontano) => {
    const T = lontano ? sposta : p => p;
    out.push(pelle(arto(T(k.P), T(k.K), PR_COSCIA, lontano ? null : gonfio('coscia', 'f'), lontano ? null : gonfio('coscia', 'b')), lontano));
    if (!lontano && mu?.parte === 'coscia') muscoloArto(out, k.P, k.K, PR_COSCIA, mu, c, pulsa);
    out.push(pelle(arto(T(k.K), T(k.A), PR_GAMBA, lontano ? null : gonfio('gamba', 'f'), lontano ? null : gonfio('gamba', 'b')), lontano));
    if (!lontano && mu?.parte === 'gamba') muscoloArto(out, k.K, k.A, PR_GAMBA, mu, c, pulsa);
    out.push(pelle(piede(T(k.A), k.aP), lontano));
  };
  const braccio = (lontano) => {
    const T = lontano ? sposta : p => p;
    out.push(pelle(arto(T(k.S), T(k.E), PR_BRACCIO, lontano ? null : gonfio('braccio', 'f'), lontano ? null : gonfio('braccio', 'b')), lontano));
    if (!lontano && mu?.parte === 'braccio') muscoloArto(out, k.S, k.E, PR_BRACCIO, mu, c, pulsa);
    out.push(pelle(arto(T(k.E), T(k.W), PR_AVAMBRACCIO, lontano ? null : gonfio('avambraccio', 'f'), lontano ? null : gonfio('avambraccio', 'b')), lontano));
    if (!lontano && mu?.parte === 'avambraccio') muscoloArto(out, k.E, k.W, PR_AVAMBRACCIO, mu, c, pulsa);
    out.push(pelle(cerchio(T(k.pugno), 4.1), lontano));
  };

  gamba(true);
  braccio(true);
  attrezzi(out, sc, k, 'lontano');

  // busto
  const gF = gonfio('busto', 'f'), gB = gonfio('busto', 'b');
  const fF = s => valore(PR_BUSTO_F, s) + (gF ? gF(s) : 0);
  const fB = s => valore(PR_BUSTO_B, s) + (gB ? gB(s) : 0);
  const pts = [];
  for (const s of S_BUSTO) pts.push(k.mappa(s, fF(s)));
  pts.push(k.mappa(1.04, 0));
  for (let i = S_BUSTO.length - 1; i >= 0; i--) pts.push(k.mappa(S_BUSTO[i], -fB(S_BUSTO[i])));
  pts.push(k.mappa(-0.26, 0));
  out.push(pelle(chiuso(pts)));
  // linea del petto e dell'addome (solo disegno, leggera)
  out.push({ c: 'mn-linea', d: aperto([k.mappa(0.62, 9.2), k.mappa(0.6, 6.5), k.mappa(0.63, 3.5)]) });

  // testa e collo
  out.push(pelle(testaLato(k.N2, k.aTesta)));
  out.push(pelle(arto(k.N, k.N2, { f: [[0, 4.8], [1, 4.2]], b: [[0, 5.2], [1, 4.4]] })));

  gamba(false);
  attrezzi(out, sc, k, 'gamba');
  if (mu?.parte === 'busto') muscoloBusto(out, k, mu, c, pulsa, fF, fB);
  attrezzi(out, sc, k, 'cavo');
  braccio(false);
  attrezzi(out, sc, k, 'vicino');
  attrezzi(out, sc, k, 'davanti');
  return out;
}

function muscoloArto(out, J1, J2, pr, mu, c, pulsa) {
  const v = meno(J2, J1), L = lungh(v) || 0.01, u = [v[0] / L, v[1] / L];
  const n = mu.lato === 'f' ? [u[1], -u[0]] : [-u[1], u[0]];
  const prof = pr[mu.lato];
  const raggio = s => valore(prof, s) + mu.gonfio * c * gobba(s, mu.s1, mu.s2);
  const punto = (s, r) => piu(piu(J1, u, s * L), n, r);
  // accorciandosi, il muscolo si stringe un po' verso il centro
  const acc = 0.05 * c;
  aggiungiMuscolo(out, mezzaluna(punto, raggio, mu.s1 + acc, mu.s2 - acc, mu.spess, c), c, pulsa);
}

function muscoloBusto(out, k, mu, c, pulsa, fF, fB) {
  const segno = mu.lato === 'f' ? 1 : -1;
  const raggio = mu.lato === 'f' ? fF : fB;
  const punto = (s, r) => k.mappa(s, segno * r);
  const m = mezzaluna(punto, raggio, mu.s1, mu.s2, mu.spess, c);
  if (mu.tagli) {
    // i "quadretti" dell'addome: tagli orizzontali
    let t = '';
    for (let i = 1; i <= mu.tagli; i++) {
      const s = mu.s1 + (mu.s2 - mu.s1) * i / (mu.tagli + 1);
      const r = raggio(s);
      t += linea(punto(s, r - 0.3), punto(s, r - mu.spess * 0.8));
    }
    m.fibre = t;
  }
  aggiungiMuscolo(out, m, c, pulsa);
}

/** Testa di profilo (guarda verso "davanti"). */
function testaLato(N2, ang) {
  const u = dir(ang), f = dir(ang + 90);
  const P = [[0, -5], [5, -8.6], [11, -10], [17, -8.6], [21, -4.6], [22.4, 0.6], [21, 5], [17.4, 8.0], [14, 9.0], [12.2, 10.6], [10.2, 9.3],
    [8, 9.4], [5.4, 8.8], [2.6, 6.6], [1, 3.8]];
  return chiuso(P.map(([a, b]) => piu(piu(N2, u, a), f, b)));
}

/** Piede di profilo dalla caviglia, ruotato di ang (0 = punta a destra). */
function piede(A, ang) {
  const u = dir(ang), g = dir(ang + 90);
  const P = [[-3, -2.2], [-5, 1.6], [-3.6, 4.2], [7, 4.3], [14.5, 4.0], [17.2, 3.0], [16.4, 1.0], [9, -0.6], [2.4, -3.2]];
  return chiuso(P.map(([a, b]) => piu(piu(A, u, a), g, b)));
}

/* --- di fronte e di schiena --- */

// forme dei muscoli nel busto (s lungo il busto, w di lato; lato destro, il sinistro a specchio)
const DORSALE = [[0.83, 15.0], [0.7, 14.0], [0.52, 12.2], [0.36, 10.8], [0.26, 7.6], [0.28, 2.6], [0.44, 1.8], [0.6, 2.6], [0.72, 5.2], [0.8, 9.6]];
const TRAPEZIO = [[1.06, 4.4], [1.0, 9], [0.95, 14.8], [0.89, 13.6], [0.8, 8.4], [0.7, 4.2], [0.58, 0.01]];
const OBLIQUO = [[0.6, 13.2], [0.46, 12.0], [0.31, 11.2], [0.17, 11.8], [0.08, 9.4], [0.22, 7.0], [0.42, 6.6], [0.56, 9.0]];

function disegnaFronte(sc, k, c, pulsa) {
  const out = [];
  const retro = sc.vista === 'retro';
  attrezzi(out, sc, k, 'fondo');
  out.push({ c: 'mn-ombra', d: ellisse([sc.ombra[0], PAV + 1.5], sc.ombra[1], 2.6) });

  const braccia = () => {
    for (const l of ['dx', 'sx']) {
      out.push(pelle(arto(k['S' + l], k['E' + l], PR_BRACCIO_FR)));
      out.push(pelle(arto(k['E' + l], k['W' + l], PR_AVAMB_FR)));
      out.push(pelle(cerchio(k['pugno' + l], 4)));
      attrezzi(out, sc, k, 'mano-' + l);
    }
  };
  const deltoidi = () => {
    for (const l of ['dx', 'sx']) aggiungiMuscolo(out, deltoide(k, l, c), c, pulsa);
  };

  if (sc.bracciaSotto) braccia();
  // gambe
  for (const l of ['dx', 'sx']) {
    out.push(pelle(arto(k['H' + l], k['K' + l], PR_COSCIA_FR)));
    out.push(pelle(arto(k['K' + l], k['A' + l], PR_GAMBA_FR)));
    out.push(pelle(ellisse(piu(k['A' + l], [l === 'dx' ? 2.4 : -2.4, 3.6]), 5.6, 3.4)));
  }
  // busto
  const largo = s => valore(PR_FRONTE, s);
  const pts = [];
  for (const s of S_FRONTE) pts.push(k.mappa(s, largo(s)));
  pts.push(k.mappa(1.06, 0));
  for (let i = S_FRONTE.length - 1; i >= 0; i--) pts.push(k.mappa(S_FRONTE[i], -largo(S_FRONTE[i])));
  pts.push(k.mappa(-0.24, 0));
  out.push(pelle(chiuso(pts)));
  if (retro) {
    out.push({ c: 'mn-linea', d: aperto([k.mappa(0.96, 0), k.mappa(0.6, 0), k.mappa(0.2, 0), k.mappa(-0.02, 0)]) });
    out.push({ c: 'mn-linea', d: aperto([k.mappa(-0.04, 0), k.mappa(-0.14, 0.4), k.mappa(-0.22, 0)]) });
  } else {
    out.push({ c: 'mn-linea', d: aperto([k.mappa(0.6, 0), k.mappa(0.36, 0), k.mappa(0.1, 0)]) });
    for (const seg of [1, -1]) out.push({ c: 'mn-linea', d: aperto([k.mappa(0.68, 1.2 * seg), k.mappa(0.63, 7 * seg), k.mappa(0.7, 12.6 * seg)]) });
  }
  // collo e testa
  out.push(pelle(arto(k.N, k.N2, { f: [[0, 5.2], [1, 4.6]], b: [[0, 5.2], [1, 4.6]] })));
  out.push(pelle(ellisse(piu(k.N2, dir(k.aN), 10.4), 11.4, 9.2, k.aN)));
  if (retro) out.push({ c: 'mn-linea', d: aperto([piu(k.N2, dir(k.aN), 3), piu(k.N2, dir(k.aN), 7.5)]) });

  // muscoli del busto
  const forma = (pp, seg, cambia) => chiuso(pp.map(([s, w]) => { const [s2, w2] = cambia ? cambia(s, w) : [s, w]; return k.mappa(s2, w2 * seg); }));
  if (sc.muscolo === 'schiena') {
    for (const seg of [1, -1]) {
      const d = forma(DORSALE, seg, (s, w) => [s + (0.82 - s) * 0.06 * c, w * (1 + 0.08 * c)]);
      aggiungiMuscolo(out, { d, fibre: aperto([k.mappa(0.78, 12 * seg), k.mappa(0.6, 9 * seg), k.mappa(0.4, 6 * seg)]) }, c, pulsa);
    }
  } else if (sc.muscolo === 'trapezio') {
    const pp = [...TRAPEZIO, ...TRAPEZIO.slice(0, -1).reverse().map(([s, w]) => [s, -w])];
    const d = chiuso(pp.map(([s, w]) => k.mappa(s + (s > 0.9 ? 0.012 * c : 0), w * (1 + 0.05 * c))));
    const fibre = [1, -1].map(seg => aperto([k.mappa(1.03, 5 * seg), k.mappa(0.96, 10 * seg), k.mappa(0.93, 13.5 * seg)])).join('');
    aggiungiMuscolo(out, { d, fibre }, c, pulsa);
  } else if (sc.muscolo === 'obliqui') {
    const d = forma(OBLIQUO, -1, (s, w) => [s, w * (1 + 0.06 * c)]);
    aggiungiMuscolo(out, { d, fibre: aperto([k.mappa(0.54, -11), k.mappa(0.36, -9.4), k.mappa(0.18, -9.6)]) }, c, pulsa);
  }

  if (!sc.bracciaSotto) braccia();
  if (sc.muscolo === 'spalle' || sc.muscolo === 'post') deltoidi();
  attrezzi(out, sc, k, 'davanti');
  return out;
}

/** Deltoide: una calotta sopra la spalla, che segue il braccio. */
function deltoide(k, l, c) {
  const S = k['S' + l], U = k['U' + l];
  const u = dir(U);
  const fuori = l === 'dx' ? dir(U - 90) : dir(U + 90);
  const g = 1 + 0.14 * c;
  const P = [[14, 1.2], [9.5, 6.6 * g], [3.5, 7.8 * g], [-1.5, 7.4 * g], [-5.2, 4.6 * g], [-6.4, 0.6], [-4.4, -3.4], [1.2, -4.6], [7.6, -3.6]];
  const pt = ([a, b]) => piu(piu(S, u, a), fuori, b);
  return { d: chiuso(P.map(pt)), fibre: aperto([[11, 2], [5, 4.4], [-1.5, 4.6]].map(pt)) + aperto([[10, -0.6], [3.5, 0.4], [-3.4, 1.4]].map(pt)) };
}

/* ---------- attrezzi ---------- */

function attrezzi(out, sc, k, strato) {
  for (const a of sc.attrezzi || []) {
    const s = stratoDi(sc, a);
    if (s !== strato) continue;
    switch (a.tipo) {
      case 'manubrio': {
        const m = a.mano === 'lontana' ? piu(k.pugno, sc.lontano || [-2.4, -1.4]) : a.mano === 'vicina' ? k.pugno : k['pugno' + a.mano];
        out.push({ c: 'mn-att-scuro', d: cerchio(m, 7.2) });
        out.push({ c: 'mn-att-luce', d: cerchio(m, 3.2) });
        break;
      }
      case 'panca': {
        out.push({ c: 'mn-att', d: rettangolo([(a.x1 + a.x2) / 2, a.y + 4], a.x2 - a.x1, 8, 0, 3.5) });
        out.push({ c: 'mn-att-scuro', d: rettangolo([a.x1 + 8, (a.y + 8 + PAV) / 2], 4, PAV - a.y - 8, 0, 1.5) });
        out.push({ c: 'mn-att-scuro', d: rettangolo([a.x2 - 8, (a.y + 8 + PAV) / 2], 4, PAV - a.y - 8, 0, 1.5) });
        break;
      }
      case 'tappetino':
        out.push({ c: 'mn-att', d: rettangolo([(a.x1 + a.x2) / 2, PAV - 1.4], a.x2 - a.x1, 3.6, 0, 1.8) });
        break;
      case 'gradino':
        out.push({ c: 'mn-att', d: rettangolo([(a.x1 + a.x2) / 2, (a.y + PAV) / 2], a.x2 - a.x1, PAV - a.y, 0, 2) });
        break;
      case 'sbarra':
        out.push({ c: 'mn-att-scuro', d: rettangolo([(a.x1 + a.x2) / 2, a.y], a.x2 - a.x1, 4.2, 0, 2.1) });
        break;
      case 'torre':
        out.push({ c: 'mn-att', d: rettangolo([a.x + 6, (PAV + 0) / 2], 14, PAV, 0, 3) });
        out.push({ c: 'mn-att-scuro', d: cerchio([a.x, 6], 5.2) });
        break;
      case 'cavo': {
        const m = k.pugno;
        out.push({ c: 'mn-cavo', d: linea(a.da, m) });
        out.push({ c: 'mn-att-scuro', d: rettangolo(m, 12, 3.4, angoloDi(meno(m, a.da)) + 90, 1.7) });
        break;
      }
      case 'disco': {
        const p = a.su === 'bacino' ? k.mappa(-0.02, a.f) : k.mappa(a.s, a.f);
        out.push({ c: 'mn-att-scuro', d: cerchio(p, a.r) });
        out.push({ c: 'mn-att-luce', d: cerchio(p, a.r * 0.36) });
        break;
      }
      case 'leva': {
        // rullo dietro la caviglia, collegato al perno della macchina
        const rullo = piu(k.A, dir(k.aS + 90), 7.5);
        out.push({ c: 'mn-cavo', d: linea(a.perno, rullo) });
        out.push({ c: 'mn-att-scuro', d: cerchio(rullo, 5.2) });
        out.push({ c: 'mn-att-luce', d: cerchio(rullo, 1.8) });
        break;
      }
      case 'iperestensione': {
        // cuscino sotto il bacino e blocco per le caviglie, fissi
        const asse = 135, avanti = dir(asse - 90);
        const cusc = piu(piu(sc.a.P, dir(asse), 9), avanti, 12);
        const blocco = piu(piu(sc.a.P, dir(asse), COSCIA + GAMBA - 4), dir(asse + 90), 9);
        out.push({ c: 'mn-att-scuro', d: linea(cusc, [cusc[0] + 10, PAV]) + linea(blocco, [blocco[0] + 4, PAV]) + linea([cusc[0] + 10, PAV], [blocco[0] - 10, PAV]) });
        out.push({ c: 'mn-att', d: rettangolo(cusc, 26, 9, asse, 4.5) });
        out.push({ c: 'mn-att', d: cerchio(blocco, 5) });
        break;
      }
    }
  }
}

function stratoDi(sc, a) {
  if (a.tipo === 'manubrio') {
    if (a.mano === 'lontana') return 'lontano';
    if (a.mano === 'vicina') return 'vicino';
    return 'mano-' + a.mano;
  }
  if (a.tipo === 'cavo') return 'cavo';
  if (a.tipo === 'disco') return 'davanti';
  if (a.tipo === 'leva') return 'gamba';
  if (a.tipo === 'iperestensione') return 'fondo';
  return 'fondo';
}

/* ---------- tempo ---------- */

export const PERIODO = 3600;
const facile = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));

/** Dove siamo nel movimento: pausa in basso, salita, tenuta, discesa lenta. */
export function momento(ms) {
  const t = ((ms % PERIODO) + PERIODO) % PERIODO;
  if (t < 500) return { fase: 0, stato: 'pronto', pulsa: 0 };
  if (t < 1600) return { fase: facile((t - 500) / 1100), stato: 'su', pulsa: 0 };
  if (t < 2200) return { fase: 1, stato: 'tieni', pulsa: Math.sin((t - 1600) / 600 * Math.PI) };
  return { fase: 1 - facile((t - 2200) / 1400), stato: 'giu', pulsa: 0 };
}

/** Tutte le forme della scena alla fase data (stesso numero e ordine per ogni fase). */
export function disegnaScena(sc, fase, pulsa = 0) {
  const k = scheletro(sc, fase);
  return sc.vista === 'lato' ? disegnaLato(sc, k, fase, pulsa) : disegnaFronte(sc, k, fase, pulsa);
}

/**
 * Riquadro (viewBox) che contiene tutto il movimento, con un po' di margine e proporzione fissa (4:3),
 * così ogni esercizio riempie la scheda.
 */
export function riquadro(sc, prop = 4 / 3, margine = 7) {
  raccolta = [];
  try { for (const f of [0, 0.25, 0.5, 0.75, 1]) disegnaScena(sc, f, 0); } finally { var pts = raccolta; raccolta = null; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!Number.isFinite(x0)) return '0 0 200 150';
  x0 -= margine; y0 -= margine; x1 += margine; y1 += margine;
  let w = x1 - x0, h = y1 - y0;
  if (w / h < prop) { const nw = h * prop; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / prop; y0 -= (nh - h) / 2; h = nh; }
  return [x0, y0, w, h].map(v => n1(v)).join(' ');
}
