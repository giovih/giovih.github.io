// Poteri e comandi della chat. "monete" è il prezzo di partenza: si cambia dalla regia.
export const POTERI = {
  turbo: { nome: "Turbo", monete: 1, durata: 2.2, spiega: "scende a tutta velocità" },
  gigante: { nome: "Gigante", monete: 10, durata: 7, spiega: "diventa enorme e spinge via tutti" },
  fulmine: { nome: "Fulmine", monete: 30, durata: 0.5, spiega: "congela 3 rivali" },
  razzo: { nome: "Razzo", monete: 99, durata: 1.6, spiega: "attraversa tutti gli ostacoli" },
  re: { nome: "Corona", monete: 299, durata: 7, spiega: "la tiene per tutta la live, con razzo e gigante" },
  bomba: { nome: "Bomba", durata: 0.5, spiega: "fa saltare le biglie vicine" }, // solo nelle scatole
};
export const IN_VENDITA = ["turbo", "gigante", "fulmine", "razzo", "re"];
export const PREZZI = Object.fromEntries(IN_VENDITA.map(p => [p, POTERI[p].monete]));

/** Il potere più caro che si può avere con quelle monete, o null. */
export function potereDa(monete, prezzi) {
  let scelto = null;
  for (const p of IN_VENDITA) if (monete >= prezzi[p] && (!scelto || prezzi[p] >= prezzi[scelto])) scelto = p;
  return scelto;
}

const COMANDI = { salta: "salta", salto: "salta", jump: "salta", sx: "sx", sinistra: "sx", dx: "dx", destra: "dx" };

/** "SALTA!!", "sx sx" → comando; qualsiasi altra frase → null. */
export function leggiComando(testo) {
  const parole = String(testo ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const c = Object.hasOwn(COMANDI, parole[0] ?? "") ? COMANDI[parole[0]] : null;
  return c && parole.every(p => Object.hasOwn(COMANDI, p) && COMANDI[p] === c) ? c : null;
}

/** Cosa può succedere a tutti quando la chat riempie la barra dei like. */
export const SORPRESE = {
  terremoto: "Terremoto!",
  vento: "Raffica di vento!",
  gelo: "I primi 3 congelati!",
};
