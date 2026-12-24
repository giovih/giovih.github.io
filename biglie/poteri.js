// Poteri, regali di TikTok che li attivano e comandi della chat.
// "piccolo": potere da una moneta. Se ne tiene uno solo in attesa e tra uno e l'altro c'è una pausa.
export const POTERI = {
  mini: { nome: "Mini turbo", durata: 1, spiega: "una spintarella", piccolo: true },
  turbo: { nome: "Turbo", durata: 2.2, spiega: "scende a tutta velocità" }, // solo nelle scatole
  scudo: { nome: "Scudo", durata: 8, piccolo: true, spiega: "niente gelo, bombe o nuvole" },
  bomba: { nome: "Bomba", durata: 0.5, piccolo: true, spiega: "fa saltare le biglie vicine" },
  superturbo: { nome: "Super turbo", durata: 4.5, spiega: "turbo lungo, a tutta velocità" },
  nuvola: { nome: "Nuvola", durata: 1, spiega: "chi ci passa dentro rallenta" },
  gigante: { nome: "Gigante", durata: 7, spiega: "diventa enorme e spinge via tutti" },
  razzo: { nome: "Volo", durata: 1.6, spiega: "attraversa tutti gli ostacoli" },
  scambio: { nome: "Scambio", durata: 0.5, spiega: "prende il posto di chi è 5 posizioni avanti" },
  festa: { nome: "Festa", durata: 2.2, spiega: "turbo per tutti!" },
  re: { nome: "Corona", durata: 7, spiega: "la tiene per tutta la live, con volo e gigante" },
  raffica: { nome: "Raffica", durata: 0.5, spiega: "congela 10 rivali" },
  sorpasso: { nome: "Sorpasso", durata: 0.5, spiega: "scambia posto con chi è primo" },
  galassia: { nome: "Buco nero", durata: 2.6, spiega: "tutti gli altri volano indietro" },
  leone: { nome: "Ruggito", durata: 7, spiega: "travolge tutti e vola verso il traguardo" },
  fulmine: { nome: "Fulmine", durata: 0.5, spiega: "congela 3 rivali" }, // solo nelle scatole
};

/** Poteri che lasciano la corona per tutta la live. */
export const REGALI_DA_RE = ["re", "galassia", "leone"];

// Regali veri di TikTok, in ordine di prezzo. "nomi" sono le forme con cui può arrivare dal collegamento.
// Prezzi e regali cambiano da paese a paese: dalla regia si possono sostituire.
export const LISTINO = [
  { potere: "mini", regalo: "Rosa", monete: 1, icona: "🌹", urlo: "Rosa!", nomi: ["rose", "rosa"] },
  { potere: "scudo", regalo: "Heart Me", monete: 1, icona: "💖", urlo: "Ti amo!", nomi: ["heart me", "heartme"] },
  { potere: "bomba", regalo: "GG", monete: 1, icona: "🎮", urlo: "Gi gi!", nomi: ["gg"] },
  { potere: "superturbo", regalo: "Finger Heart", monete: 5, icona: "🫰", urlo: "Cuoricino!", nomi: ["finger heart", "cuore con le dita"] },
  { potere: "nuvola", regalo: "Profumo", monete: 20, icona: "🧴", urlo: "Che profumo!", nomi: ["perfume", "profumo"] },
  { potere: "gigante", regalo: "Ciambella", monete: 30, icona: "🍩", urlo: "Gnam gnam!", nomi: ["doughnut", "donut", "ciambella"] },
  { potere: "razzo", regalo: "Gru di carta", monete: 99, icona: "🕊️", urlo: "Si vola!", nomi: ["paper crane", "gru di carta"] },
  { potere: "scambio", regalo: "Cuori con le mani", monete: 100, icona: "🫶", urlo: "Tutto cuore!", nomi: ["hand hearts", "hand heart", "cuori con le mani", "cuore con le mani"] },
  { potere: "festa", regalo: "Coriandoli", monete: 100, icona: "🎊", urlo: "Festa!", nomi: ["confetti", "coriandoli"] },
  { potere: "re", regalo: "Corgi", monete: 299, icona: "🐶", urlo: "Bau bau!", nomi: ["corgi"] },
  { potere: "raffica", regalo: "Money Gun", monete: 500, icona: "💸", urlo: "Piovono soldi!", nomi: ["money gun"] },
  { potere: "sorpasso", regalo: "Cigno", monete: 699, icona: "🦢", urlo: "Che eleganza!", nomi: ["swan", "cigno"] },
  { potere: "galassia", regalo: "Galassia", monete: 1000, icona: "🌌", urlo: "Galassia!", nomi: ["galaxy", "galassia"] },
  { potere: "leone", regalo: "Leone", monete: 29999, icona: "🦁", urlo: "Il leone! Roar!", nomi: ["lion", "leone"] },
];

export const normale = s => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Il listino con le modifiche fatte dalla regia: { mini: { regalo, monete } }. */
export function listino(modifiche = {}) {
  return LISTINO.map(v => {
    const m = modifiche[v.potere];
    if (!m) return v;
    const altro = m.regalo && normale(m.regalo) !== normale(v.regalo);
    return { ...v, monete: m.monete ?? v.monete, ...(altro && { regalo: m.regalo, nomi: [normale(m.regalo)], icona: "🎁", urlo: m.regalo + "!" }) };
  });
}

/** La voce del listino con quel nome e quel prezzo, se c'è (su TikTok esistono regali diversi con nomi simili). */
export const riconosci = (regalo, unitario, voci = LISTINO) => { const n = normale(regalo); return voci.find(v => v.nomi.includes(n) && v.monete === unitario); };

/**
 * Quale voce del listino spetta a un regalo. Conta il regalo; le serie valgono per il totale, quindi 6 Finger Heart
 * danno il potere della ciambella. I regali da pochi spiccioli no: tanti hanno centinaia di rose, e vincerebbero sempre
 * loro. Un regalo che non è in listino prende il potere più caro che si può permettere.
 */
const SPICCIOLI = 5;
export function scegli({ regalo = "", monete, unitario = monete }, voci = LISTINO) {
  const perNome = riconosci(regalo, unitario, voci);
  const valore = unitario < SPICCIOLI ? unitario : monete;
  let perValore = null;
  for (const v of voci) if (v.monete <= valore && (!perValore || v.monete > perValore.monete)) perValore = v;
  return perNome && (!perValore || perValore.monete <= perNome.monete) ? perNome : perValore;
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
