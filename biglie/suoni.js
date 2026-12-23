// Suoni generati dal browser: nessun file audio, nessun problema di diritti in live.
let ctx, uscita, acceso = true, ultimoUrto = 0;

/** Il browser permette l'audio solo dopo un clic o un tasto. */
export function sveglia() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    uscita = ctx.createGain();
    uscita.gain.value = 0.5;
    uscita.connect(ctx.destination);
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
  g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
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
function soffio(da, a, durata, volume = 0.25) {
  if (!acceso || !ctx || ctx.state !== "running") return;
  const n = Math.floor(ctx.sampleRate * durata), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2;
  f.frequency.setValueAtTime(da, t); f.frequency.exponentialRampToValueAtTime(a, t + durata);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
  s.connect(f).connect(g).connect(uscita);
  s.start(t);
}
const melodia = (note, passo, altro) => note.forEach((f, i) => nota(f, i === note.length - 1 ? 0.5 : passo * 1.4, { dopo: i * passo, ...altro }));

export const follow = () => melodia([784, 988, 1175, 1568], 0.09, { tipo: "sine", volume: 0.32 });
export const condivide = () => melodia([988, 1319], 0.1, { tipo: "sine", volume: 0.28 });
/** Più il regalo è grande, più la fanfara è lunga. */
export function dono(monete) {
  melodia([1319, 1976], 0.07, { tipo: "square", volume: 0.12 });
  if (monete >= 10) setTimeout(() => melodia([523, 659, 784, 1047], 0.1, { tipo: "square", volume: 0.14 }), 180);
  if (monete >= 99) setTimeout(() => melodia([784, 1047, 1319, 1047, 1319, 1568], 0.12, { tipo: "sawtooth", volume: 0.12 }), 620);
}
export const portale = () => nota(300, 0.35, { tipo: "sine", scivola: 4, volume: 0.16 });
export const salto = () => nota(330, 0.16, { tipo: "sine", scivola: 2, volume: 0.2 });
const EFFETTI = {
  turbo: () => soffio(500, 3000, 0.5),
  razzo: () => { soffio(200, 5000, 1.3, 0.4); nota(110, 1.2, { tipo: "sawtooth", scivola: 4, volume: 0.12 }); },
  gigante: () => { nota(220, 0.5, { tipo: "square", scivola: 0.35, volume: 0.2 }); },
  fulmine: () => { soffio(6000, 300, 0.45, 0.45); nota(1800, 0.3, { tipo: "sawtooth", scivola: 0.08, volume: 0.16 }); },
  bomba: () => { soffio(900, 60, 0.6, 0.6); nota(120, 0.5, { tipo: "sine", scivola: 0.3, volume: 0.45 }); },
  re: () => { EFFETTI.razzo(); melodia([523, 659, 784, 1047, 1319], 0.1, { tipo: "square", volume: 0.14 }); },
  terremoto: () => { soffio(300, 50, 1.5, 0.7); nota(60, 1.4, { tipo: "sawtooth", scivola: 0.6, volume: 0.35 }); },
  vento: () => soffio(400, 1600, 2.2, 0.4),
  gelo: () => melodia([2093, 1760, 1397, 1047], 0.09, { tipo: "sine", volume: 0.25 }),
};
export const effetto = nome => EFFETTI[nome]?.();

/** Voce del browser che ringrazia. */
export function parla(testo) {
  const v = window.speechSynthesis;
  if (!v || v.pending) return;   // se sta già parlando e c'è una frase in coda, salta
  const u = new SpeechSynthesisUtterance(testo);
  u.lang = "it-IT"; u.rate = 1.1;
  v.speak(u);
}
