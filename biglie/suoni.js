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
