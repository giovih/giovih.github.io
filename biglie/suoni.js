// Suoni generati dal browser: nessun file audio, nessun problema di diritti in live.
let ctx, uscita, forza = 1, acceso = true, ultimoUrto = 0;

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
  for (let i = 0; i < quante; i++) {
    const f = 190 + Math.random() * 330;
    gola(f, f * (1.15 + Math.random() * 0.3), durata * (0.7 + Math.random() * 0.4), vocale, { volume: 0.55 / Math.sqrt(quante) / 2, dopo: dopo + Math.random() * 0.18 });
  }
  soffio(1500, 2300, durata, 0.09, dopo);
}
const applausi = (durata, dopo = 0) => { for (let t = 0; t < durata; t += 0.035) soffio(1400 + Math.random() * 900, 900, 0.05, 0.22, dopo + t + Math.random() * 0.03); };
const dolce = (note, passo, altro) => melodia(note, passo, { tipo: "sine", volume: 0.26, ...altro });

// Un suono per ogni regalo, fatto a somiglianza di ciò che rappresenta.
const REGALI = {
  mini: () => dolce([1047, 1319, 1568], 0.08),
  scudo: () => { for (const d of [0, 0.5]) { nota(70, 0.16, { tipo: "sine", volume: 0.5, dopo: d }); nota(58, 0.2, { tipo: "sine", volume: 0.42, dopo: d + 0.17 }); } dolce([1175, 1480], 0.12, { dopo: 0 }); },
  bomba: () => { melodia([392, 523, 659, 784], 0.07, { tipo: "square", volume: 0.12 }); nota(1568, 0.3, { tipo: "square", volume: 0.1, dopo: 0.32 }); },
  superturbo: () => { dolce([1568, 2093], 0.13); folla("o", 0.7, 5, 0.15); },
  nuvola: () => { for (const d of [0, 0.22, 0.44]) soffio(7000, 4500, 0.16, 0.35, d); gola(260, 380, 0.7, "a", { dopo: 0.65, volume: 0.25 }); },
  gigante: () => { for (const d of [0, 0.24, 0.48]) { soffio(2600, 700, 0.1, 0.5, d); nota(160, 0.08, { dopo: d }); } gola(210, 150, 0.6, "u", { dopo: 0.75, volume: 0.35 }); },
  razzo: () => { for (let i = 0; i < 7; i++) soffio(500, 1300, 0.09, 0.4, i * 0.11); dolce([880, 1175, 1760, 2349], 0.14); },
  scambio: () => { dolce([784, 988, 1175, 1568], 0.11); folla("a", 1.3, 9, 0.25); },
  festa: () => { soffio(3000, 300, 0.18, 0.7); nota(420, 0.7, { tipo: "sawtooth", scivola: 1.35, volume: 0.16, dopo: 0.15 }); folla("e", 1.6, 11, 0.3); applausi(1.6, 0.4); },
  re: () => { for (const d of [0, 0.26, 0.7, 0.96]) { gola(430, 230, 0.14, "a", { dopo: d, volume: 0.6, ruvida: 0.25 }); soffio(1500, 500, 0.09, 0.3, d); } folla("o", 1.3, 9, 1.2); },
  raffica: () => { for (let i = 0; i < 16; i++) { soffio(4200, 2200, 0.05, 0.4, i * 0.06); nota(2200 + i * 40, 0.04, { tipo: "square", volume: 0.05, dopo: i * 0.06 }); } nota(1976, 0.12, { tipo: "square", volume: 0.14, dopo: 1.05 }); nota(2637, 0.8, { tipo: "square", volume: 0.14, dopo: 1.15 }); folla("e", 1.6, 11, 1.1); },
  sorpasso: () => { dolce([523, 659, 784, 988, 1175, 1568, 1976, 2349], 0.085); folla("u", 1.4, 9, 0.75); applausi(1.4, 0.9); },
  galassia: () => { nota(55, 2.6, { tipo: "sawtooth", scivola: 5, volume: 0.25 }); soffio(120, 4200, 2.4, 0.4); melodia([1568, 2093, 1760, 2637, 2349, 3136], 0.2, { tipo: "sine", volume: 0.15 }); folla("a", 2.4, 14, 1.7); applausi(2, 2); },
  leone: () => { gola(150, 62, 2.3, "o", { volume: 0.95, ruvida: 0.45 }); gola(98, 45, 2.5, "a", { volume: 0.8, ruvida: 0.5 }); soffio(700, 160, 2.3, 0.6); folla("e", 2.8, 16, 2); applausi(2.8, 2.2); },
};
// i regali devono sentirsi sopra al resto: quanto alzare ognuno
const ALZA = { mini: 2.4, scudo: 1.2, bomba: 3.2, superturbo: 2.6, nuvola: 2.8, gigante: 2, razzo: 2.6, scambio: 2.6, festa: 2, re: 2, raffica: 2.6, sorpasso: 2.6, galassia: 2.1, leone: 1 };
/** Il suono di quel regalo; per quelli sconosciuti una fanfara più lunga se il regalo è grande. */
export function dono(monete, quale) {
  if (REGALI[quale]) {
    forza = ALZA[quale];
    REGALI[quale]();
    forza = 1;
    return;
  }
  melodia([1319, 1976], 0.07, { tipo: "square", volume: 0.12 });
  if (monete >= 10) setTimeout(() => melodia([523, 659, 784, 1047], 0.1, { tipo: "square", volume: 0.14 }), 180);
  if (monete >= 99) setTimeout(() => folla("e", 1.6, 10), 500);
}
export const portale = () => nota(300, 0.35, { tipo: "sine", scivola: 4, volume: 0.16 });
export const salto = () => nota(330, 0.16, { tipo: "sine", scivola: 2, volume: 0.2 });
const EFFETTI = {
  mini: () => soffio(700, 2200, 0.3, 0.16),
  turbo: () => soffio(500, 3000, 0.5),
  razzo: () => { soffio(200, 5000, 1.3, 0.4); nota(110, 1.2, { tipo: "sawtooth", scivola: 4, volume: 0.12 }); },
  gigante: () => { nota(220, 0.5, { tipo: "square", scivola: 0.35, volume: 0.2 }); },
  fulmine: () => { soffio(6000, 300, 0.45, 0.45); nota(1800, 0.3, { tipo: "sawtooth", scivola: 0.08, volume: 0.16 }); },
  bomba: () => { soffio(900, 60, 0.6, 0.6); nota(120, 0.5, { tipo: "sine", scivola: 0.3, volume: 0.45 }); },
  re: () => { EFFETTI.razzo(); melodia([523, 659, 784, 1047, 1319], 0.1, { tipo: "square", volume: 0.14 }); },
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

/** Voce del browser che urla il regalo e ringrazia. */
export function parla(testo) {
  const v = window.speechSynthesis;
  if (!v || v.pending) return;   // se sta già parlando e c'è una frase in coda, salta
  const u = new SpeechSynthesisUtterance(testo);
  u.lang = "it-IT"; u.rate = 1.15; u.pitch = 1.35; u.volume = 1;
  v.speak(u);
}
