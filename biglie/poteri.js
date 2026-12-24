// Poteri, regali di TikTok che li attivano e comandi della chat.
// "piccolo": potere da una moneta. Se ne tiene uno solo in attesa e tra uno e l'altro c'è una pausa.
export const POTERI = {
  mini: { nome: "Mini turbo", durata: 1, spiega: "una spintarella", piccolo: true },
  turbo: { nome: "Turbo", durata: 2.2, spiega: "scende a tutta velocità" }, // scatole e destino
  scudo: { nome: "Scudo", durata: 8, piccolo: true, spiega: "niente gelo, bombe o botole" },
  bomba: { nome: "Bomba", durata: 0.5, piccolo: true, spiega: "fa saltare le biglie vicine" },
  superturbo: { nome: "Super turbo", durata: 3, spiega: "turbo lungo, a tutta velocità" },
  nuvola: { nome: "Nuvola", durata: 1, spiega: "chi ci passa dentro rallenta" },
  gigante: { nome: "Gigante", durata: 7, spiega: "enorme e pesante, spinge via tutti" },
  razzo: { nome: "Volo", durata: 1.6, spiega: "attraversa tutti gli ostacoli" },
  scambio: { nome: "Scambio", durata: 0.5, spiega: "prende il posto di chi è 10 posizioni avanti" },
  festa: { nome: "Festa", durata: 2.2, spiega: "turbo per tutti!" },
  re: { nome: "Corona", durata: 7, spiega: "la tiene per tutta la live, con volo e gigante" },
  raffica: { nome: "Raffica", durata: 0.5, spiega: "congela 10 rivali" },
  sorpasso: { nome: "Sorpasso", durata: 0.5, spiega: "scambia posto con chi è primo" },
  galassia: { nome: "Buco nero", durata: 2.6, spiega: "tutti gli altri volano indietro" },
  leone: { nome: "Ruggito", durata: 7, spiega: "travolge tutti e vola verso il traguardo" },
  fulmine: { nome: "Fulmine", durata: 0.5, spiega: "congela 3 rivali" },
  neve: { nome: "Palla di neve", durata: 0.5, piccolo: true, spiega: "congela per un attimo chi ha davanti" },
  decollo: { nome: "Decollo", durata: 0.35, spiega: "vola dritto per un attimo" },
  fuochi: { nome: "Fuochi", durata: 0.5, spiega: "botto che allontana chi è vicino" },
  calcio: { nome: "Calcio", durata: 0.5, spiega: "calcia indietro chi ha davanti" },
  pugno: { nome: "Pugno", durata: 0.5, spiega: "stende i 3 rivali davanti" },
  dino: { nome: "Bestione", durata: 4, spiega: "gigante per 4 secondi" },
  protetto: { nome: "Turbo scudo", durata: 4, spiega: "turbo e scudo insieme" },
  destino: { nome: "Destino", durata: 0.5, spiega: "un potere a caso, anche fortissimo" },
  calma: { nome: "Calma", durata: 3, spiega: "tutti gli altri al rallentatore" },
  superbomba: { nome: "Superbomba", durata: 5, spiega: "spazza via tutti e parte col turbo" },
  ricercato: { nome: "Wanted", durata: 0.5, spiega: "arresta chi è primo e scappa col turbo" },
  canna: { nome: "Pesca", durata: 0.5, spiega: "tira indietro chi è primo e scappa col turbo" },
};

/** Cosa può uscire dalla sfera del destino. */
export const DESTINI = ["turbo", "nuvola", "gigante", "razzo", "fulmine", "scambio", "protetto", "fuochi", "raffica", "sorpasso"];
/** Poteri che lasciano la corona per tutta la live. */
export const REGALI_DA_RE = ["re", "galassia", "leone"];

export const normale = s => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Regali di TikTok Italia in ordine di prezzo. "nomi": altre forme con cui il regalo può arrivare dal collegamento, di
// solito in inglese (non tutte verificate: quelli che non si riconoscono si abbinano dalla regia).
// Chi non ha "icona" è disegnato in regali.webp.
const g = (id, regalo, monete, potere, urlo, nomi = [], icona) => ({ id, regalo, monete, potere, urlo, nomi: [normale(regalo), ...nomi], ...(icona && { icona }) });
export const LISTINO = [
  g("rosa", "Rosa", 1, "mini", "Rosa!", ["rose"]),
  g("lovvami", "Lovvami", 1, "scudo", "Ti amo!", ["heart me", "love me"]),
  g("gg", "GG", 1, "bomba", "GG!"),
  g("cuoreneve", "Cuore di neve", 1, "neve", "Brrr!", ["snowy heart", "snow heart"]),
  g("tiktok", "TikTok", 1, "mini", "Tik tok!"),
  g("bacio", "Bacio", 1, "scudo", "Smack!", ["kiss"]),
  g("elfo", "Elfo di Babbo Natale", 1, "bomba", "Ihihih!", ["santa s elf", "santa elf", "christmas elf"]),
  g("bastone", "Bastone di zucchero", 1, "neve", "Buon Natale!", ["candy cane"]),
  g("livefest", "LIVE FEST 26", 1, "mini", "Live fest!", ["live fest"]),
  g("tiadoro", "Ti adoro", 1, "scudo", "Ti adoro!", ["adore you", "love you", "love you so much"]),
  g("massimo", "Dai il massimo", 1, "mini", "Gas!", ["go all out", "full throttle"]),
  g("slay", "Slay", 1, "bomba", "Slay!"),
  g("grande", "Grande", 1, "mini", "Miao!", ["great", "awesome"]),
  g("fumocuore", "Fumo a cuore", 1, "scudo", "Che amore!", ["heart puff", "heart smoke", "smoke heart"]),
  g("rosabianca", "Rosa bianca", 1, "mini", "Rosa bianca!", ["white rose"]),
  g("tulipano", "Tulipano di metallo", 1, "neve", "Di ferro!", ["metal tulip", "metallic tulip"]),
  g("cuoredita", "Cuore con le dita", 5, "superturbo", "Cuoricino!", ["finger heart"]),
  g("razzo", "Razzo", 5, "decollo", "Decollo!", ["rocket"]),
  g("onda", "Fuoco d'artificio onda", 5, "fuochi", "Che botto!", ["wave firework", "wave fireworks", "firework wave"]),
  g("pallone", "Pallone da calcio rotante", 5, "calcio", "Goool!", ["spinning soccer", "spinning soccer ball", "spinning football"]),
  g("southcoast", "Atmosfera South Coast", 5, "superturbo", "Si va al mare!", ["south coast vibes", "south coast vibe"]),
  g("rosarossa", "Rosa", 10, "protetto", "Che rosa!"),
  g("guantoni", "Guantoni da boxe dorati", 10, "pugno", "K.O.!", ["gold boxing gloves", "golden boxing gloves", "gold boxing glove", "guantoni da boxe d oro"]),
  g("diny", "Tiny Diny", 10, "dino", "Graaar!"),
  g("tomnatale", "Tom Natale", 10, "fulmine", "Oh oh oh!", ["christmas tom", "xmas tom"]),
  g("palma", "Palma d'Oro", 10, "protetto", "Palma d'oro!", ["golden palm", "gold palm", "golden palm tree"]),
  g("biscotto", "Biscotto canterino", 10, "fulmine", "Che bontà!", ["singing gingerbread", "singing gingerbread man", "singing cookie"]),
  g("corona", "Corona di Natale", 10, "fulmine", "Auguri!", ["christmas wreath"]),
  g("profumo", "Profumo", 20, "nuvola", "Che profumo!", ["perfume"]),
  g("destino", "Abbraccia il destino", 20, "destino", "Il destino ha scelto!", ["embrace destiny", "embrace fate"]),
  g("ciambella", "Ciambella", 30, "gigante", "Gnam gnam!", ["doughnut", "donut"]),
  g("capibara", "Capibara", 30, "calma", "Tranquilli!", ["capybara"]),
  g("cappello", "Cappello e baffi", 99, "razzo", "Ihaaa!", ["hat and mustache"]),
  g("gru", "Gru di carta", 99, "razzo", "Si vola!", ["paper crane"], "🕊️"),
  g("cuoremani", "Cuore con le mani", 100, "scambio", "Tutto cuore!", ["hand hearts", "hand heart", "cuori con le mani"]),
  g("supergg", "Super GG", 100, "superbomba", "Super GG!"),
  g("cuoresumani", "Cuore su mani", 100, "festa", "Festa per tutti!", ["heart in hands", "heart on hands"]),
  g("stelle", "Stelle ricercate", 100, "ricercato", "Mani in alto!", ["wanted stars", "wanted"]),
  g("canna", "Canna di legno", 100, "canna", "Ha abboccato!", ["wooden rod", "wooden fishing rod"]),
  g("coriandoli", "Coriandoli", 100, "festa", "Festa!", ["confetti"], "🎊"),
  g("corgi", "Corgi", 299, "re", "Bau bau!", [], "🐶"),
  g("moneygun", "Money Gun", 500, "raffica", "Piovono soldi!", [], "💸"),
  g("cigno", "Cigno", 699, "sorpasso", "Che eleganza!", ["swan"], "🦢"),
  g("galassia", "Galassia", 1000, "galassia", "Galassia!", ["galaxy"], "🌌"),
  g("leone", "Leone", 29999, "leone", "Il leone! Roar!", ["lion"], "🦁"),
];
/** L'ordine delle figure in regali.webp: 8 per riga, 5 righe. */
export const FIGURE = ("rosa gg livefest lovvami bacio tiktok bastone cuoredita elfo cuoreneve guantoni onda ciambella grande palma cuoremani " +
  "massimo pallone biscotto supergg cuoresumani southcoast razzo destino stelle slay cappello rosabianca tiadoro tulipano rosarossa canna " +
  "profumo tomnatale corona fumocuore capibara diny").split(" ");

/** Il listino con le modifiche della regia: { rosa: { potere, monete } } e i nomi abbinati a mano: { "nome arrivato": "rosa" }. */
export function listino(modifiche = {}, abbinati = {}) {
  return LISTINO.map(v => ({ ...v, ...modifiche[v.id], abbinati: Object.keys(abbinati).filter(n => abbinati[n] === v.id) }));
}

/** Il regalo con quel nome, se c'è. Esistono due "Rosa" diverse: in quel caso decide il prezzo. */
export function riconosci(regalo, unitario, voci = LISTINO) {
  const n = normale(regalo);
  if (!n) return undefined;
  const mano = voci.find(v => v.abbinati?.includes(n));
  if (mano) return mano;
  const uguali = voci.filter(v => v.nomi.includes(n));
  return uguali.find(v => v.monete === unitario) ?? (uguali.length === 1 ? uguali[0] : undefined);
}

/**
 * Quale voce del listino spetta a un regalo. Conta il regalo; le serie valgono per il totale, quindi 6 cuori con le dita
 * danno il potere della ciambella. I regali da pochi spiccioli no: tanti hanno centinaia di rose, e vincerebbero sempre
 * loro. Un regalo che non è in listino prende il potere più caro che si può permettere.
 */
const SPICCIOLI = 5;
export function scegli({ regalo = "", monete, unitario = monete }, voci = LISTINO) {
  const suo = riconosci(regalo, unitario, voci);
  const valore = unitario < SPICCIOLI ? unitario : monete;
  let perValore = null;
  for (const v of voci) if (v.monete <= valore && (!perValore || v.monete > perValore.monete)) perValore = v;
  // il suo potere, a meno che la serie intera non valga di più
  return suo && (monete === unitario || unitario < SPICCIOLI || !perValore || perValore.monete <= suo.monete) ? suo : perValore;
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
  risalita: "I primi 5 tornano su!",
};
