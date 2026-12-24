// Suoni generati dal browser: nessun file audio, nessun problema di diritti in live.
let ctx, uscita, forza = 1, pubblico = true, acceso = true, ultimoUrto = 0;

/** Il browser permette l'audio solo dopo un clic o un tasto. */
export function sveglia() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    uscita = ctx.createGain();
    uscita.gain.value = 0.5;
    // tanti suoni insieme non devono gracchiare
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -8; limite.ratio.value = 12; limite.attack.value = 0.003;
    uscita.connect(limite).connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}
export const accendi = si => { acceso = si; };
export const conPubblico = si => { pubblico = si; };

function nota(freq, durata, { tipo = "triangle", volume = 0.3, dopo = 0, scivola = 1 } = {}) {
  if (!acceso || !ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + dopo, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * scivola, t + durata);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume * forza, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
  o.connect(g).connect(uscita);
  o.start(t); o.stop(t + durata + 0.02);
}

export const entra = n => nota(420 + (n % 12) * 35, 0.14, { scivola: 1.5, volume: 0.18 });
export const conto = () => nota(440, 0.18, { tipo: "square", volume: 0.16 });
export const via = () => { nota(880, 0.5, { tipo: "square", volume: 0.18 }); nota(1320, 0.5, { volume: 0.2 }); };
export const vittoria = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, i > 4 ? 0.6 : 0.16, { dopo: i * 0.12, tipo: "square", volume: 0.14 }));
export function urto(u) {
  const ora = performance.now();
  if (ora - ultimoUrto < 55) return;
  ultimoUrto = ora;
  if (u.respingente) nota(620, 0.12, { tipo: "sine", scivola: 1.8, volume: 0.16 });
  else nota(1500 + Math.random() * 900, 0.035, { volume: Math.min(0.1, u.forza / 7000) });
}

/** Fruscio (rumore filtrato) per turbo, razzo, vento e terremoto. */
function soffio(da, a, durata, volume = 0.25, dopo = 0) {
  if (!acceso || !ctx || ctx.state !== "running") return;
  const n = Math.floor(ctx.sampleRate * durata), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + dopo;
  s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2;
  f.frequency.setValueAtTime(da, t); f.frequency.exponentialRampToValueAtTime(a, t + durata);
  g.gain.setValueAtTime(volume * forza, t); g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
  s.connect(f).connect(g).connect(uscita);
  s.start(t);
}
const melodia = (note, passo, altro) => note.forEach((f, i) => nota(f, i === note.length - 1 ? 0.5 : passo * 1.4, { ...altro, dopo: i * passo + (altro?.dopo ?? 0) }));

export const follow = () => melodia([784, 988, 1175, 1568], 0.09, { tipo: "sine", volume: 0.32 });
export const condivide = () => melodia([988, 1319], 0.1, { tipo: "sine", volume: 0.28 });
// Vocali: due risonanze ciascuna. Con un suono ricco in ingresso sembrano una gola che grida.
const VOCALI = { a: [800, 1250], e: [480, 1900], o: [480, 850], u: [330, 700] };

/** Una voce che scivola da un'altezza all'altra. ruvida: quanto gratta (0 = pulita). */
function gola(da, a, durata, vocale, { volume = 0.3, dopo = 0, ruvida = 0 } = {}) {
  if (!acceso || !ctx || ctx.state !== "running") return;
  volume *= forza;
  const t = ctx.currentTime + dopo, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(da, t);
  o.frequency.exponentialRampToValueAtTime(a, t + durata);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.08, durata / 4));
  g.gain.setValueAtTime(volume, t + durata * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
  if (ruvida) {
    const m = ctx.createOscillator(), q = ctx.createGain();
    m.type = "sawtooth"; m.frequency.value = 31; q.gain.value = da * ruvida;
    m.connect(q).connect(o.frequency); m.start(t); m.stop(t + durata);
  }
  for (const f of VOCALI[vocale]) {
    const b = ctx.createBiquadFilter();
    b.type = "bandpass"; b.frequency.value = f; b.Q.value = 5;
    o.connect(b).connect(g);
  }
  g.connect(uscita);
  o.start(t); o.stop(t + durata + 0.02);
}

/** Il pubblico che urla: tante gole insieme, ognuna un po' diversa. */
function folla(vocale = "e", durata = 1.4, quante = 9, dopo = 0) {
  if (!pubblico) { applausi(Math.min(durata, 1.2), dopo); return; }
  for (let i = 0; i < quante; i++) {
    const f = 190 + Math.random() * 330;
    gola(f, f * (1.15 + Math.random() * 0.3), durata * (0.7 + Math.random() * 0.4), vocale, { volume: 0.55 / Math.sqrt(quante) / 2, dopo: dopo + Math.random() * 0.18 });
  }
  soffio(1500, 2300, durata, 0.09, dopo);
}
const applausi = (durata, dopo = 0) => { for (let t = 0; t < durata; t += 0.035) soffio(1400 + Math.random() * 900, 900, 0.05, 0.22, dopo + t + Math.random() * 0.03); };
const dolce = (note, passo, altro) => melodia(note, passo, { tipo: "sine", volume: 0.26, ...altro });

// Un suono per ogni regalo, fatto a somiglianza di ciò che rappresenta.
const campanelle = (note, passo = 0.14, dopo = 0) => note.forEach((f, i) => { nota(f, 0.5, { tipo: "sine", volume: 0.2, dopo: dopo + i * passo }); nota(f * 2.76, 0.25, { tipo: "sine", volume: 0.07, dopo: dopo + i * passo }); });
const NATALE = [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659];       // Jingle Bells, melodia di pubblico dominio
const jingle = quante => NATALE.slice(0, quante).forEach((f, i) => { if (f) campanelle([f * 2], 0, i * 0.15); });
const marimba = (note, passo = 0.12) => note.forEach((f, i) => { nota(f, 0.28, { tipo: "sine", volume: 0.3, dopo: i * passo }); nota(f * 4, 0.07, { tipo: "sine", volume: 0.08, dopo: i * passo }); });
const colpo = (dopo, f = 130) => { nota(f, 0.16, { tipo: "sine", scivola: 0.35, volume: 0.5, dopo }); soffio(1800, 300, 0.09, 0.45, dopo); };
const REGALI = {
  rosa: () => dolce([1047, 1319, 1568], 0.08),
  lovvami: () => { for (const d of [0, 0.5]) { nota(70, 0.16, { tipo: "sine", volume: 0.5, dopo: d }); nota(58, 0.2, { tipo: "sine", volume: 0.42, dopo: d + 0.17 }); } dolce([1175, 1480], 0.12, { dopo: 0 }); },
  gg: () => { melodia([392, 523, 659, 784], 0.07, { tipo: "square", volume: 0.12 }); nota(1568, 0.3, { tipo: "square", volume: 0.1, dopo: 0.32 }); },
  cuoredita: () => { dolce([1568, 2093], 0.13); folla("o", 0.7, 5, 0.15); },
  profumo: () => { for (const d of [0, 0.22, 0.44]) soffio(7000, 4500, 0.16, 0.35, d); gola(260, 380, 0.7, "a", { dopo: 0.65, volume: 0.25 }); },
  ciambella: () => { for (const d of [0, 0.24, 0.48]) { soffio(2600, 700, 0.1, 0.5, d); nota(160, 0.08, { dopo: d }); } gola(210, 150, 0.6, "u", { dopo: 0.75, volume: 0.35 }); },
  gru: () => { for (let i = 0; i < 7; i++) soffio(500, 1300, 0.09, 0.4, i * 0.11); dolce([880, 1175, 1760, 2349], 0.14); },
  cuoremani: () => { dolce([784, 988, 1175, 1568], 0.11); folla("a", 1.3, 9, 0.25); },
  coriandoli: () => { soffio(3000, 300, 0.18, 0.7); nota(420, 0.7, { tipo: "sawtooth", scivola: 1.35, volume: 0.16, dopo: 0.15 }); folla("e", 1.6, 11, 0.3); applausi(1.6, 0.4); },
  corgi: () => { for (const d of [0, 0.26, 0.7, 0.96]) { gola(430, 230, 0.14, "a", { dopo: d, volume: 0.6, ruvida: 0.25 }); soffio(1500, 500, 0.09, 0.3, d); } folla("o", 1.3, 9, 1.2); },
  moneygun: () => { for (let i = 0; i < 16; i++) { soffio(4200, 2200, 0.05, 0.4, i * 0.06); nota(2200 + i * 40, 0.04, { tipo: "square", volume: 0.05, dopo: i * 0.06 }); } nota(1976, 0.12, { tipo: "square", volume: 0.14, dopo: 1.05 }); nota(2637, 0.8, { tipo: "square", volume: 0.14, dopo: 1.15 }); folla("e", 1.6, 11, 1.1); },
  cigno: () => { dolce([523, 659, 784, 988, 1175, 1568, 1976, 2349], 0.085); folla("u", 1.4, 9, 0.75); applausi(1.4, 0.9); },
  galassia: () => { nota(55, 2.6, { tipo: "sawtooth", scivola: 5, volume: 0.25 }); soffio(120, 4200, 2.4, 0.4); melodia([1568, 2093, 1760, 2637, 2349, 3136], 0.2, { tipo: "sine", volume: 0.15 }); folla("a", 2.4, 14, 1.7); applausi(2, 2); },
  leone: () => { gola(150, 62, 2.3, "o", { volume: 0.95, ruvida: 0.45 }); gola(98, 45, 2.5, "a", { volume: 0.8, ruvida: 0.5 }); soffio(700, 160, 2.3, 0.6); folla("e", 2.8, 16, 2); applausi(2.8, 2.2); },
  cuoreneve: () => { for (const d of [0, 0.13, 0.26]) soffio(3500, 1800, 0.08, 0.35, d); campanelle([1568, 2093, 2637], 0.1, 0.35); },
  tiktok: () => { colpo(0, 150); colpo(0.22, 110); dolce([1319, 988], 0.22); },
  bacio: () => { nota(500, 0.12, { tipo: "sine", scivola: 2.6, volume: 0.3 }); soffio(2500, 5000, 0.07, 0.5, 0.12); dolce([1568, 2093], 0.1, { dopo: 0.28 }); },
  elfo: () => { campanelle([1319, 1568, 2093], 0.08); for (let i = 0; i < 5; i++) gola(620 + i * 25, 520, 0.09, "e", { dopo: 0.35 + i * 0.13, volume: 0.35 }); },
  bastone: () => jingle(7),
  livefest: () => { for (let i = 0; i < 4; i++) colpo(i * 0.22, 120); melodia([523, 784, 1047, 784], 0.22, { tipo: "sawtooth", volume: 0.08 }); folla("e", 0.8, 6, 0.6); },
  tiadoro: () => { dolce([988, 1319], 0.12); gola(420, 300, 0.8, "o", { dopo: 0.2, volume: 0.3 }); gola(530, 380, 0.8, "o", { dopo: 0.24, volume: 0.25 }); },
  massimo: () => { gola(70, 190, 0.5, "a", { volume: 0.6, ruvida: 0.4 }); gola(80, 260, 0.8, "a", { dopo: 0.5, volume: 0.6, ruvida: 0.4 }); soffio(2500, 3500, 0.6, 0.25, 0.7); },
  slay: () => { nota(1200, 0.16, { tipo: "sine", scivola: 1.8, volume: 0.25 }); folla("e", 0.8, 7, 0.12); },
  grande: () => { gola(480, 760, 0.22, "e", { volume: 0.5 }); gola(760, 430, 0.45, "a", { dopo: 0.2, volume: 0.5 }); },
  fumocuore: () => { soffio(900, 300, 0.4, 0.4); dolce([1175, 1480, 1760], 0.09, { dopo: 0.25 }); },
  rosabianca: () => dolce([1175, 1480, 1760], 0.1),
  tulipano: () => { for (const [i, f] of [1720, 2310, 3170].entries()) nota(f, 0.7, { tipo: "triangle", volume: 0.16, dopo: i * 0.09 }); },
  razzo: () => { soffio(150, 3500, 1.1, 0.6); nota(90, 1, { tipo: "sawtooth", scivola: 4, volume: 0.15 }); },
  onda: () => { nota(700, 0.55, { tipo: "sine", scivola: 3.2, volume: 0.2 }); colpo(0.6, 90); for (let i = 0; i < 10; i++) soffio(5000, 2500, 0.05, 0.3, 0.75 + Math.random() * 0.6); },
  pallone: () => { nota(2300, 0.2, { tipo: "square", scivola: 1.02, volume: 0.08 }); colpo(0.3, 160); folla("o", 1.7, 14, 0.45); },
  southcoast: () => { soffio(400, 1200, 1.1, 0.25); marimba([523, 659, 784, 659, 880]); },
  rosarossa: () => dolce([784, 988, 1175, 1568, 1976], 0.09),
  guantoni: () => { colpo(0); colpo(0.18, 150); colpo(0.42, 90); campanelle([1047, 1047, 1047], 0.16, 0.65); },
  diny: () => { gola(330, 170, 0.7, "a", { volume: 0.7, ruvida: 0.4 }); colpo(0.7, 80); colpo(0.95, 80); },
  tomnatale: () => { for (const d of [0, 0.32, 0.64]) gola(150, 115, 0.26, "o", { dopo: d, volume: 0.8 }); jingle(3); },
  palma: () => { marimba([659, 784, 1047, 1319, 1047]); campanelle([2093], 0, 0.62); },
  biscotto: () => jingle(13),
  corona: () => { campanelle([1047, 988, 880, 784, 698, 659, 587, 523], 0.16); }, // scampanata in discesa
  destino: () => { nota(220, 1.4, { tipo: "sine", scivola: 2, volume: 0.25 }); for (let i = 0; i < 9; i++) nota(900 + Math.random() * 1600, 0.2, { tipo: "sine", volume: 0.1, dopo: i * 0.13 }); campanelle([1568, 2349], 0.1, 1.25); },
  capibara: () => { marimba([392, 330, 294], 0.26); gola(170, 140, 0.9, "u", { dopo: 0.7, volume: 0.5 }); },
  cappello: () => { melodia([330, 440, 494, 440, 659], 0.13, { tipo: "sawtooth", volume: 0.12 }); gola(400, 900, 0.35, "a", { dopo: 0.75, volume: 0.6 }); gola(900, 600, 0.6, "a", { dopo: 1.08, volume: 0.6 }); soffio(1500, 700, 0.1, 0.5, 1.75); },
  supergg: () => { melodia([392, 523, 659, 784, 1047, 1319, 1568], 0.08, { tipo: "square", volume: 0.14 }); colpo(0.6, 80); folla("e", 1.6, 12, 0.6); },
  cuoresumani: () => { for (const f of [523, 659, 784, 1047]) gola(f / 2, f / 2, 1.5, "a", { volume: 0.2 }); dolce([1047, 1319, 1568, 2093], 0.16); folla("e", 1.4, 10, 1); },
  stelle: () => { for (let i = 0; i < 4; i++) { nota(660, 0.24, { tipo: "square", scivola: 1.5, volume: 0.13, dopo: i * 0.48 }); nota(990, 0.24, { tipo: "square", scivola: 0.667, volume: 0.13, dopo: i * 0.48 + 0.24 }); } },
  canna: () => { for (let i = 0; i < 14; i++) soffio(3200, 2600, 0.025, 0.45, i * 0.05); soffio(500, 1600, 0.45, 0.6, 0.8); folla("o", 1.1, 8, 1); },
};
// i regali devono sentirsi sopra al resto: quanto alzare ognuno
const ALZA = { rosa: 2.8, tiktok: 1.0, gg: 5.9, lovvami: 1.7, cuoreneve: 2.3, bacio: 2.7, bastone: 2.5, elfo: 2.3, rosabianca: 2.7, tulipano: 3.4, tiadoro: 2.1, fumocuore: 2.7, massimo: 1.9, razzo: 6.0, grande: 2.3, slay: 3.7, cuoredita: 3.0, livefest: 1.3, onda: 1.5, southcoast: 1.9, rosarossa: 2.7, guantoni: 1.3, diny: 1.3, profumo: 2.5, biscotto: 2.5, palma: 1.9, corona: 2.5, tomnatale: 1.6, ciambella: 2.1, destino: 2.4, pallone: 1.4, capibara: 2.0, gru: 2.6, cappello: 1.6, cuoremani: 2.4, stelle: 5.4, supergg: 1.6, canna: 2.4, cuoresumani: 1.6, corgi: 1.8, cigno: 2.7, moneygun: 2.5, coriandoli: 3.0, galassia: 2.9, leone: 1.1 };
/** Il suono di quel regalo; per quelli sconosciuti una fanfara più lunga se il regalo è grande. */
export function dono(monete, quale) {
  if (REGALI[quale]) {
    forza = ALZA[quale] ?? 2;
    REGALI[quale]();
    forza = 1;
    return;
  }
  melodia([1319, 1976], 0.07, { tipo: "square", volume: 0.12 });
  if (monete >= 10) setTimeout(() => melodia([523, 659, 784, 1047], 0.1, { tipo: "square", volume: 0.14 }), 180);
  if (monete >= 99) setTimeout(() => folla("e", 1.6, 10), 500);
}
export const portale = () => nota(300, 0.35, { tipo: "sine", scivola: 4, volume: 0.16 });
export const risale = () => { soffio(300, 2600, 0.7, 0.3); nota(180, 0.7, { tipo: "sine", scivola: 5, volume: 0.22 }); };
export const alt = () => [660, 440].forEach((f, i) => nota(f, 0.22, { dopo: i * 0.2, tipo: "square", volume: 0.16 }));
export const salto = () => nota(330, 0.16, { tipo: "sine", scivola: 2, volume: 0.2 });
const EFFETTI = {
  risalita: () => { soffio(300, 2600, 0.9, 0.35); nota(140, 0.9, { tipo: "sine", scivola: 6, volume: 0.25 }); },
  mini: () => soffio(700, 2200, 0.3, 0.16),
  turbo: () => soffio(500, 3000, 0.5),
  razzo: () => { soffio(200, 5000, 1.3, 0.4); nota(110, 1.2, { tipo: "sawtooth", scivola: 4, volume: 0.12 }); },
  gigante: () => { nota(220, 0.5, { tipo: "square", scivola: 0.35, volume: 0.2 }); },
  fulmine: () => { soffio(6000, 300, 0.45, 0.45); nota(1800, 0.3, { tipo: "sawtooth", scivola: 0.08, volume: 0.16 }); },
  bomba: () => { soffio(900, 60, 0.6, 0.6); nota(120, 0.5, { tipo: "sine", scivola: 0.3, volume: 0.45 }); },
  re: () => { EFFETTI.razzo(); melodia([523, 659, 784, 1047, 1319], 0.1, { tipo: "square", volume: 0.14 }); },
  neve: () => { soffio(3500, 1500, 0.15, 0.4); nota(1760, 0.3, { tipo: "sine", scivola: 0.6, volume: 0.2 }); },
  decollo: () => { soffio(200, 4500, 0.7, 0.4); },
  fuochi: () => { EFFETTI.bomba(); for (let i = 0; i < 6; i++) soffio(5000, 2500, 0.05, 0.3, 0.2 + i * 0.07); },
  calcio: () => { soffio(900, 200, 0.12, 0.6); nota(170, 0.2, { tipo: "sine", scivola: 0.4, volume: 0.5 }); },
  pugno: () => { for (const d of [0, 0.12, 0.24]) { soffio(1200, 200, 0.1, 0.6, d); nota(140, 0.15, { tipo: "sine", scivola: 0.4, volume: 0.5, dopo: d }); } },
  dino: () => EFFETTI.gigante(),
  protetto: () => { EFFETTI.superturbo(); EFFETTI.scudo(); },
  calma: () => nota(500, 1.6, { tipo: "sine", scivola: 0.4, volume: 0.25 }),
  superbomba: () => { EFFETTI.bomba(); setTimeout(EFFETTI.bomba, 130); },
  ricercato: () => { nota(1400, 0.08, { tipo: "square", volume: 0.15 }); nota(1400, 0.08, { tipo: "square", volume: 0.15, dopo: 0.12 }); EFFETTI.gelo(); },
  canna: () => { soffio(2600, 500, 0.5, 0.4); nota(900, 0.5, { tipo: "sine", scivola: 0.3, volume: 0.25 }); },
  scudo: () => nota(500, 0.4, { tipo: "sine", scivola: 1.6, volume: 0.25 }),
  superturbo: () => { soffio(400, 4000, 0.9, 0.35); nota(180, 0.7, { tipo: "sawtooth", scivola: 3, volume: 0.1 }); },
  nuvola: () => soffio(5000, 1200, 0.8, 0.3),
  scambio: () => { nota(400, 0.25, { tipo: "sine", scivola: 3, volume: 0.25 }); nota(1200, 0.25, { tipo: "sine", scivola: 0.33, volume: 0.25, dopo: 0.18 }); },
  sorpasso: () => { EFFETTI.scambio(); EFFETTI.superturbo(); },
  festa: () => { EFFETTI.superturbo(); melodia([659, 784, 1047, 1319], 0.08, { tipo: "square", volume: 0.12 }); },
  raffica: () => { EFFETTI.fulmine(); setTimeout(EFFETTI.fulmine, 160); setTimeout(EFFETTI.gelo, 320); },
  galassia: () => { nota(260, 2.4, { tipo: "sawtooth", scivola: 0.12, volume: 0.3 }); soffio(3000, 80, 2.5, 0.6); },
  leone: () => { gola(140, 60, 1.4, "o", { volume: 0.9, ruvida: 0.45 }); EFFETTI.razzo(); },
  terremoto: () => { soffio(300, 50, 1.5, 0.7); nota(60, 1.4, { tipo: "sawtooth", scivola: 0.6, volume: 0.35 }); },
  vento: () => soffio(400, 1600, 2.2, 0.4),
  gelo: () => melodia([2093, 1760, 1397, 1047], 0.09, { tipo: "sine", volume: 0.25 }),
};
export const effetto = nome => EFFETTI[nome]?.();

// ---------- voce che ringrazia ----------
const bravura = v => (/natural|online/i.test(v.name) ? 3 : /google|enhanced|premium/i.test(v.name) ? 2 : 1);
/** Le voci italiane del browser, dalla più naturale. */
export const voci = () => (window.speechSynthesis?.getVoices() ?? []).filter(v => /^it/i.test(v.lang)).sort((a, b) => bravura(b) - bravura(a));
export const naturale = v => bravura(v) === 3;

/** Dice una frase con la voce scelta, o con la migliore che c'è. */
export function parla(testo, quale = "") {
  const v = window.speechSynthesis;
  if (!v || v.pending) return;   // se sta già parlando e c'è una frase in coda, salta
  const u = new SpeechSynthesisUtterance(testo), lista = voci();
  u.voice = lista.find(x => x.name === quale) ?? lista[0] ?? null;
  u.lang = "it-IT"; u.rate = 1.05;
  v.speak(u);
}
