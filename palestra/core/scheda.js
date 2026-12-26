// La scheda cartacea (dati iniziali), il catalogo esercizi e le regole di esecuzione.

/** Gruppi muscolari: servono per proporre le sostituzioni. */
export const GRUPPI = {
  petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', post: 'Deltoidi posteriori',
  bicipiti: 'Bicipiti', tricipiti: 'Tricipiti', avambracci: 'Avambracci',
  quadricipiti: 'Quadricipiti', femorali: 'Femorali', polpacci: 'Polpacci', addome: 'Addome',
};

/**
 * Attrezzi: decidono come si sale di peso e come si legge il campo kg.
 * passo = quanto si aggiunge quando si fa il massimo in tutte le serie;
 * arrot = arrotondamento dei pesi suggeriti (es. scarico -10%).
 */
export const ATTREZZI = {
  bil: { nome: 'Bilanciere', peso: 'kg totali', passo: 2.5, arrot: 2.5, consiglio: '+2,5 kg (1,25 per lato)' },
  man: { nome: 'Manubri', peso: 'kg per manubrio', passo: 1, arrot: 1, consiglio: '+1 kg per manubrio (+2 se non c\'è la via di mezzo)' },
  mac: { nome: 'Macchina', peso: 'kg', passo: 2.5, arrot: 2.5, consiglio: '+1 tacca' },
  cav: { nome: 'Cavi', peso: 'kg', passo: 2.5, arrot: 2.5, consiglio: '+1 tacca' },
  cl: { nome: 'Corpo libero', peso: 'kg di zavorra', passo: 2.5, arrot: 1.25, consiglio: 'aggiungi 1-2,5 kg di zavorra' },
};

/**
 * Esercizi simili, da proporre per primi quando devi sostituirne uno (attrezzo occupato).
 * Sono gli stessi nei due sensi: se A è simile a B, anche B è simile ad A.
 */
export const SIMILI = {
  'Panca piana': ['Panca piana manubri', 'Panca inclinata manubri', 'Chest press'],
  'Panca inclinata manubri': ['Panca inclinata bilanciere', 'Panca piana manubri', 'Chest press'],
  'Trazioni': ['Lat machine presa larga', 'Pulldown alla macchina (due maniglie)', 'Lat machine presa stretta', 'Trazioni assistite'],
  'Lat machine presa larga': ['Pulldown alla macchina (due maniglie)', 'Lat machine presa stretta', 'Trazioni assistite', 'Pulley presa neutra'],
  'Pulldown alla macchina (due maniglie)': ['Lat machine presa larga', 'Lat machine presa stretta', 'Trazioni assistite'],
  'Pullover ai cavi (braccia dritte)': ['Pulley presa neutra', 'Lat machine presa stretta'],
  'Rematore con bilanciere': ['Rematore manubrio', 'Rematore al cavo basso', 'Rematore alla macchina'],
  'Rematore al cavo basso': ['Rematore alla macchina', 'Rematore manubrio', 'Pulley presa neutra'],
  'Military press bilanciere': ['Military press manubri', 'Shoulder press macchina'],
  'Military press manubri': ['Shoulder press macchina'],
  'Alzate laterali': ['Alzate laterali ai cavi', 'Alzate laterali macchina'],
  'Alzate posteriori (reverse pec deck)': ['Alzate posteriori manubri', 'Alzate posteriori ai cavi', 'Face pull'],
  'Curl EZ': ['Curl manubri', 'Curl ai cavi', 'Curl alla panca Scott'],
  'Curl inclinato manubri': ['Curl manubri', 'Curl ai cavi', 'Curl a martello'],
  'Curl a martello': ['Curl manubri', 'Curl ai cavi'],
  'French press': ['Estensione tricipiti sopra la testa', 'Pushdown ai cavi', 'Panca presa stretta'],
  'Panca presa stretta': ['Pushdown ai cavi', 'Estensione tricipiti sopra la testa', 'French press'],
  'Estensione tricipiti sopra la testa': ['Estensione sopra la testa (un braccio)', 'Pushdown con la corda', 'Pushdown ai cavi', 'French press'],
  'Estensione sopra la testa (un braccio)': ['Estensione incrociata al cavo (un braccio)', 'Pushdown (un braccio)', 'Pushdown con la corda'],
  'Pushdown con la corda': ['Pushdown ai cavi', 'Pushdown (un braccio)'],
  'Curl alla panca Scott (un braccio)': ['Curl con manubrio (un braccio)', 'Curl alla panca Scott (bilanciere EZ)', 'Curl EZ'],
  'Curl alla panca Scott (bilanciere EZ)': ['Curl EZ', 'Curl alla panca Scott', 'Curl con manubrio (un braccio)'],
  'Curl al cavo basso (un braccio)': ['Curl con manubrio (un braccio)', 'Curl ai cavi'],
  'Rematore manubri (petto appoggiato)': ['Rematore alla macchina', 'Rematore al cavo basso'],
  'Spinte per le spalle (presa neutra)': ['Military press manubri', 'Shoulder press macchina'],
  'Panca inclinata manubri (presa semi-neutra)': ['Panca inclinata manubri', 'Chest press'],
  'Panca piana manubri (presa semi-neutra)': ['Panca piana manubri', 'Chest press'],
};

/** Nomi degli esercizi simili a uno dato (nei due sensi), nell'ordine di preferenza. */
export function simili(nome) {
  const out = [...(SIMILI[nome] || [])];
  for (const [k, lista] of Object.entries(SIMILI)) if (lista.includes(nome) && !out.includes(k)) out.push(k);
  return out;
}

/** Catalogo: esercizi della scheda + alternative per quando un attrezzo è occupato. */
export const CATALOGO = [
  ['Panca piana', 'petto', 'bil'], ['Panca inclinata manubri', 'petto', 'man'], ['Croci ai cavi', 'petto', 'cav'],
  ['Panca piana manubri', 'petto', 'man'], ['Panca inclinata bilanciere', 'petto', 'bil'],
  ['Chest press', 'petto', 'mac'], ['Pec deck', 'petto', 'mac'], ['Croci manubri', 'petto', 'man'],
  ['Piegamenti', 'petto', 'cl'],
  ['Panca inclinata manubri (presa semi-neutra)', 'petto', 'man'], ['Panca piana manubri (presa semi-neutra)', 'petto', 'man'],
  ['Rematore con bilanciere', 'schiena', 'bil'], ['Trazioni', 'schiena', 'cl'],
  ['Lat machine presa larga', 'schiena', 'cav'], ['Rematore al cavo basso', 'schiena', 'cav'],
  ['Rematore manubrio', 'schiena', 'man'], ['Rematore alla macchina', 'schiena', 'mac'],
  ['Lat machine presa stretta', 'schiena', 'cav'], ['Trazioni assistite', 'schiena', 'mac'],
  ['Pulley presa neutra', 'schiena', 'cav'], ['Pulldown alla macchina (due maniglie)', 'schiena', 'mac'],
  ['Pullover ai cavi (braccia dritte)', 'schiena', 'cav'],
  ['Rematore manubri (petto appoggiato)', 'schiena', 'man'],
  ['Spinte per le spalle (presa neutra)', 'spalle', 'man'],
  ['Military press manubri', 'spalle', 'man'], ['Military press bilanciere', 'spalle', 'bil'],
  ['Alzate laterali', 'spalle', 'man'], ['Shoulder press macchina', 'spalle', 'mac'],
  ['Alzate laterali ai cavi', 'spalle', 'cav'], ['Alzate laterali macchina', 'spalle', 'mac'],
  ['Face pull', 'post', 'cav'], ['Alzate posteriori (reverse pec deck)', 'post', 'mac'],
  ['Alzate posteriori manubri', 'post', 'man'], ['Alzate posteriori ai cavi', 'post', 'cav'],
  ['Curl EZ', 'bicipiti', 'bil'], ['Curl inclinato manubri', 'bicipiti', 'man'], ['Curl a martello', 'bicipiti', 'man'],
  ['Curl ai cavi', 'bicipiti', 'cav'], ['Curl manubri', 'bicipiti', 'man'], ['Curl alla panca Scott', 'bicipiti', 'mac'],
  ['Curl alla panca Scott (un braccio)', 'bicipiti', 'man'], ['Curl alla panca Scott (bilanciere EZ)', 'bicipiti', 'bil'], ['Curl con manubrio (un braccio)', 'bicipiti', 'man'],
  ['Curl al cavo basso (un braccio)', 'bicipiti', 'cav'],
  ['Estensione sopra la testa (un braccio)', 'tricipiti', 'cav'], ['Estensione incrociata al cavo (un braccio)', 'tricipiti', 'cav'],
  ['Pushdown con la corda', 'tricipiti', 'cav'], ['Pushdown (un braccio)', 'tricipiti', 'cav'],
  ['French press', 'tricipiti', 'bil'], ['Dip alle parallele', 'tricipiti', 'cl'], ['Panca presa stretta', 'tricipiti', 'bil'],
  ['Estensione tricipiti sopra la testa', 'tricipiti', 'cav'], ['Pushdown ai cavi', 'tricipiti', 'cav'],
  ['Dip assistite', 'tricipiti', 'mac'], ['Estensione manubrio sopra la testa', 'tricipiti', 'man'],
  ['Wrist curl con manubri', 'avambracci', 'man'], ['Reverse wrist curl', 'avambracci', 'man'],
  ['Hammer curl concentrato', 'avambracci', 'man'], ['Wrist curl con bilanciere', 'avambracci', 'bil'],
  ['Reverse curl EZ', 'avambracci', 'bil'], ['Wrist curl ai cavi', 'avambracci', 'cav'],
  ['Squat', 'quadricipiti', 'bil'], ['Leg press', 'quadricipiti', 'mac'], ['Hack squat', 'quadricipiti', 'mac'],
  ['Affondi manubri', 'quadricipiti', 'man'], ['Leg extension', 'quadricipiti', 'mac'], ['Goblet squat', 'quadricipiti', 'man'],
  ['Stacco rumeno', 'femorali', 'bil'], ['Leg curl', 'femorali', 'mac'], ['Stacco rumeno manubri', 'femorali', 'man'],
  ['Leg curl da seduto', 'femorali', 'mac'],
  ['Calf raise in piedi', 'polpacci', 'mac'], ['Calf raise alla leg press', 'polpacci', 'mac'],
  ['Calf raise da seduto', 'polpacci', 'mac'],
  ['Hanging leg raise', 'addome', 'cl'], ['Crunch ai cavi', 'addome', 'cav'], ['Plank', 'addome', 'cl', 'sec'],
  ['Plank laterale', 'addome', 'cl', 'sec'], ['Hollow hold', 'addome', 'cl', 'sec'],
  ['Tenuta con due manubri', 'avambracci', 'man', 'sec'],
  ['Appeso alla sbarra (dead hang)', 'avambracci', 'cl', 'sec'],
].map(([nome, gruppo, eq, misura]) => (misura ? { nome, gruppo, eq, misura } : { nome, gruppo, eq }));

const r = (ex, serie, min, max, recMin, recMax = recMin, ss = null, drop = false) =>
  ({ ex, serie, min, max, recMin, recMax, ss, drop });
/** Riga della scheda B: si sale di peso solo dopo 2 sedute di fila al massimo (conferma). */
const rb = (...x) => ({ ...r(...x), conferma: 2 });

/**
 * Sedute. tono = colore tenue della seduta (vedi ui/design.css).
 * ss = stesso numero → superserie (due esercizi di fila, recupero a fine coppia).
 * drop = drop set sull'ultima serie dalla settimana 5 alla 7.
 * archivio = scheda vecchia: non è più in calendario ma resta (con le tue modifiche) e la puoi ancora scegliere.
 * Recuperi in secondi: per un intervallo (es. 2-3 min) il timer parte dalla media.
 */
export const SCHEDE = {
  // Scheda 4 (dal 26/12/2026): due versioni con le stesse giornate. A = completa; B = più prudente per braccia e spalle.
  // Gambe (V4) e avambracci (F) sono uguali per tutte e due.
  L4: {
    sigla: 'SB', nome: 'Schiena + braccia', sotto: 'Lunedì · Scheda A', tono: 'teal', variante: 'A', righe: [
      r('Trazioni', 4, 5, 8, 150),
      r('Rematore alla macchina', 4, 8, 10, 150),
      r('Pullover ai cavi (braccia dritte)', 2, 12, 15, 90),
      r('Alzate laterali', 3, 12, 20, 75),
      r('Curl inclinato manubri', 4, 8, 12, 90),
      r('Pushdown ai cavi', 3, 10, 15, 90),
    ],
  },
  M4: {
    sigla: 'PS', nome: 'Spalle + petto + tricipiti', sotto: 'Mercoledì · Scheda A', tono: 'ambra', variante: 'A', righe: [
      r('Military press manubri', 4, 6, 10, 150),
      r('Panca inclinata manubri', 3, 6, 10, 150),
      r('Croci ai cavi', 3, 10, 15, 90),
      r('Alzate laterali', 4, 12, 20, 75),
      r('Estensione tricipiti sopra la testa', 4, 10, 15, 90),
      r('Alzate posteriori (reverse pec deck)', 3, 12, 20, 75),
    ],
  },
  V4: {
    sigla: 'G', nome: 'Gambe + addome', sotto: 'Venerdì · Schede A e B', tono: 'rosa', righe: [
      r('Squat', 3, 6, 8, 180),
      r('Stacco rumeno', 3, 8, 10, 150),
      r('Leg press', 3, 10, 12, 120),
      r('Leg curl', 3, 10, 12, 90),
      r('Leg extension', 3, 12, 15, 90),
      r('Calf raise in piedi', 4, 10, 15, 60),
      r('Crunch ai cavi', 3, 10, 15, 60),
    ],
  },
  S4: {
    sigla: 'SP', nome: 'Schiena + petto + braccia', sotto: 'Sabato · Scheda A', tono: 'lavanda', variante: 'A', righe: [
      r('Rematore al cavo basso', 4, 8, 12, 150),
      r('Panca piana manubri', 4, 6, 10, 150),
      r('Lat machine presa stretta', 3, 8, 12, 120),
      r('Alzate laterali', 3, 12, 20, 75),
      r('Alzate posteriori (reverse pec deck)', 3, 12, 20, 75),
      r('Curl alla panca Scott (un braccio)', 3, 8, 12, 60),
      r('Estensione tricipiti sopra la testa', 3, 10, 15, 90),
    ],
  },
  L4B: {
    sigla: 'SB', nome: 'Schiena + braccia (B)', sotto: 'Lunedì · Scheda B', tono: 'teal', variante: 'B', righe: [
      rb('Pulldown alla macchina (due maniglie)', 4, 8, 10, 150),
      rb('Rematore manubri (petto appoggiato)', 4, 8, 12, 150),
      rb('Pullover ai cavi (braccia dritte)', 2, 12, 15, 90),
      rb('Alzate laterali', 3, 12, 20, 75),
      rb('Curl con manubrio (un braccio)', 4, 10, 12, 60),
      rb('Pushdown con la corda', 3, 12, 15, 90),
    ],
  },
  M4B: {
    sigla: 'PS', nome: 'Spalle + petto + tricipiti (B)', sotto: 'Mercoledì · Scheda B', tono: 'ambra', variante: 'B', righe: [
      rb('Spinte per le spalle (presa neutra)', 4, 8, 12, 150),
      rb('Panca inclinata manubri (presa semi-neutra)', 3, 8, 12, 150),
      rb('Croci ai cavi', 3, 12, 15, 90),
      rb('Alzate laterali', 4, 12, 20, 75),
      rb('Estensione incrociata al cavo (un braccio)', 4, 12, 15, 60),
      rb('Alzate posteriori (reverse pec deck)', 3, 12, 20, 75),
    ],
  },
  S4B: {
    sigla: 'SP', nome: 'Schiena + petto + braccia (B)', sotto: 'Sabato · Scheda B', tono: 'lavanda', variante: 'B', righe: [
      rb('Rematore al cavo basso', 4, 10, 12, 150),
      rb('Panca piana manubri (presa semi-neutra)', 4, 8, 12, 150),
      { ...rb('Lat machine presa stretta', 3, 10, 12, 120), partenza: 42.5 },
      rb('Alzate laterali', 3, 12, 20, 75),
      rb('Alzate posteriori (reverse pec deck)', 3, 12, 20, 75),
      rb('Curl al cavo basso (un braccio)', 3, 10, 12, 60),
      rb('Pushdown (un braccio)', 3, 12, 15, 60),
    ],
  },
  // Scheda 3 (19-26/12/2026): in archivio
  L3: {
    archivio: true,
    sigla: 'SB', nome: 'Schiena + bicipiti', sotto: 'Lunedì · Scheda 3', tono: 'teal', righe: [
      r('Pulldown alla macchina (due maniglie)', 4, 8, 10, 120),
      r('Rematore con bilanciere', 4, 6, 8, 120, 180),
      r('Rematore alla macchina', 3, 10, 12, 90),
      r('Pullover ai cavi (braccia dritte)', 3, 12, 15, 60, 90),
      r('Curl EZ', 3, 8, 10, 90),
      r('Curl a martello', 3, 10, 12, 90),
    ],
  },
  M3: {
    archivio: true,
    sigla: 'PS', nome: 'Petto + spalle + tricipiti', sotto: 'Mercoledì · Scheda 3', tono: 'ambra', righe: [
      r('Panca inclinata manubri', 4, 8, 10, 120),
      r('Military press manubri', 3, 8, 10, 120),
      r('Croci ai cavi', 3, 12, 15, 60, 90),
      r('Alzate laterali', 4, 12, 15, 60),
      r('Pushdown ai cavi', 3, 10, 12, 90),
    ],
  },
  V3: {
    archivio: true,
    sigla: 'G', nome: 'Gambe', sotto: 'Venerdì · Scheda 3', tono: 'rosa', righe: [
      r('Squat', 4, 6, 8, 180),
      r('Stacco rumeno', 3, 8, 10, 120, 180),
      r('Leg press', 3, 10, 12, 120),
      r('Leg curl', 3, 10, 12, 90),
      r('Calf raise in piedi', 4, 12, 15, 60),
      r('Crunch ai cavi', 3, 12, 12, 60),
    ],
  },
  S3: {
    archivio: true,
    sigla: 'SP', nome: 'Schiena + petto + spalle', sotto: 'Sabato · Scheda 3', tono: 'lavanda', righe: [
      r('Lat machine presa stretta', 3, 10, 12, 90),
      r('Panca piana manubri', 3, 8, 10, 120),
      r('Military press bilanciere', 3, 6, 8, 120, 180),
      r('Alzate laterali', 4, 12, 15, 60),
      r('Alzate posteriori (reverse pec deck)', 4, 15, 15, 60),
      r('Croci ai cavi', 3, 12, 15, 60, 90),
      r('Curl inclinato manubri', 3, 10, 12, 90),
      r('Pushdown ai cavi', 3, 10, 12, 90),
    ],
  },
  // Scheda 2 (fino al 18/12/2026): in archivio
  A: {
    archivio: true,
    nome: 'Upper A', sotto: 'Forza petto e schiena · Scheda 2', tono: 'ambra', righe: [
      r('Panca piana', 4, 6, 8, 120, 180),
      r('Rematore con bilanciere', 4, 6, 8, 120, 180),
      r('Military press manubri', 3, 8, 10, 120),
      r('Trazioni', 3, 6, 10, 120),
      r('Curl EZ', 3, 8, 10, 90, 90, 1),
      r('French press', 3, 8, 10, 90, 90, 1),
    ],
  },
  B: {
    archivio: true,
    nome: 'Upper B', sotto: 'Volume petto e schiena · Scheda 2', tono: 'teal', righe: [
      r('Panca inclinata manubri', 4, 8, 10, 120),
      r('Lat machine presa larga', 4, 8, 10, 120),
      r('Croci ai cavi', 3, 12, 15, 60, 90, null, true),
      r('Rematore al cavo basso', 3, 10, 12, 90),
      r('Alzate laterali', 3, 12, 15, 60, 60, null, true),
      r('Face pull', 3, 15, 15, 60),
    ],
  },
  G: {
    archivio: true,
    nome: 'Gambe', sotto: 'Seduta compatta · Scheda 2', tono: 'rosa', righe: [
      r('Squat', 4, 6, 8, 180),
      r('Stacco rumeno', 3, 8, 10, 120, 180),
      r('Leg press', 2, 10, 12, 120),
      r('Leg curl', 2, 10, 12, 90),
      r('Calf raise in piedi', 3, 12, 15, 60),
      r('Hanging leg raise', 3, 10, 15, 60),
    ],
  },
  C: {
    archivio: true,
    nome: 'Upper C', sotto: 'Spalle e braccia · Scheda 2', tono: 'lavanda', righe: [
      r('Military press bilanciere', 4, 6, 8, 120, 180),
      r('Alzate laterali', 4, 12, 15, 60, 60, null, true),
      r('Alzate posteriori (reverse pec deck)', 3, 15, 15, 60),
      r('Panca presa stretta', 3, 8, 12, 120),
      r('Curl inclinato manubri', 3, 10, 12, 90, 90, null, true),
      r('Curl a martello', 3, 10, 12, 90, 90, 1),
      r('Estensione tricipiti sopra la testa', 3, 10, 12, 90, 90, 1),
    ],
  },
  F: {
    nome: 'Avambracci', sotto: 'A casa, seduta breve', tono: 'sabbia', facoltativa: true, righe: [
      r('Curl a martello', 3, 8, 12, 75),
      r('Wrist curl con manubri', 3, 12, 20, 45),
      r('Reverse wrist curl', 3, 12, 20, 45),
      { ...r('Tenuta con due manubri', 2, 30, 40, 60), misura: 'sec' },
    ],
  },
  F3: {
    archivio: true, sigla: 'F',
    nome: 'Avambracci (di prima)', sotto: 'Seduta breve · Scheda 3', tono: 'sabbia', righe: [
      r('Wrist curl con manubri', 3, 15, 20, 60),
      r('Reverse wrist curl', 3, 12, 15, 60),
      r('Hammer curl concentrato', 3, 10, 12, 60),
    ],
  },
};

/** Ordine in cui mostrare le sedute. */
export const ORDINE_SCHEDE = ['L4', 'M4', 'V4', 'S4', 'L4B', 'M4B', 'S4B', 'F', 'L3', 'M3', 'V3', 'S3', 'F3', 'A', 'B', 'G', 'C'];

/** Le sedute in uso: quelle fisse della scheda attiva, gli avambracci e poi quelle create da te (senza l'archivio). */
export const ordineSchede = imp => [
  ...ORDINE_SCHEDE.filter(c => imp?.schede?.[c] && !imp.schede[c].archivio),
  ...Object.keys(imp?.schede || {}).filter(c => imp.schede[c]?.mia),
];

/** Una o due lettere per la seduta (striscia della settimana, agenda). */
export function siglaScheda(cod, sc) {
  if (sc?.sigla) return sc.sigla;
  if (cod && cod.length <= 2 && !sc?.mia) return cod;
  return String(sc?.nome || cod || '?')[0].toUpperCase();
}

/** Le sedute delle schede vecchie (archivio): non sono in calendario ma si possono ancora scegliere. */
export const schedeArchivio = imp => ORDINE_SCHEDE.filter(c => imp?.schede?.[c]?.archivio);

/** Le sedute della Scheda A che vanno in calendario (senza avambracci né schede tue). Per la B vedi inVariante. */
export const SEDUTE_ATTIVE = ORDINE_SCHEDE.filter(c => !SCHEDE[c].archivio && !SCHEDE[c].facoltativa && SCHEDE[c].variante !== 'B');

/** La stessa giornata nelle due versioni della scheda. */
const COPPIE = { L4: 'L4B', M4: 'M4B', S4: 'S4B' };
const COPPIE_INVERSE = Object.fromEntries(Object.entries(COPPIE).map(([x, y]) => [y, x]));
/** Codice della seduta nella versione scelta ('A' o 'B'); gli altri codici restano uguali. */
export const inVariante = (cod, v) => (v === 'B' ? COPPIE[cod] : COPPIE_INVERSE[cod]) || cod;
/** Calendario con le sedute della versione scelta, negli stessi giorni. */
export const calendarioVariante = (cal, v) => Object.fromEntries(Object.entries(cal).map(([d, c]) => [d, inVariante(c, v)]));
/** Quale versione è in calendario: 'A', 'B' o null (nessuna, o un misto fatto a mano). */
export function varianteAttiva(cal) {
  const v = new Set(Object.values(cal || {}).map(c => SCHEDE[c]?.variante).filter(Boolean));
  return v.size === 1 ? [...v][0] : null;
}

/** Nuovo esercizio aggiunto a mano (durante l'allenamento o nella scheda). */
/** Indice dell'esercizio collegato in superserie (prima il successivo), anche se la superserie è spenta. */
export function compagnoSuperserie(voci, i) {
  const v = voci[i];
  if (v?.ss == null) return -1;
  if (voci[i + 1]?.ss === v.ss) return i + 1;
  if (voci[i - 1]?.ss === v.ss) return i - 1;
  return -1;
}

/** Superserie attiva tra l'esercizio i e quello a distanza d (+1 o -1). Si spegne con ssNo. */
export function inSuperserie(voci, i, d) {
  const v = voci[i], o = voci[i + d];
  return v?.ss != null && o?.ss === v.ss && !v.ssNo && !o.ssNo;
}

export const RIGA_NUOVA = { serie: 3, min: 8, max: 12, recMin: 90, recMax: 90, ss: null, drop: false };
/** Riga nuova per un esercizio a tempo: 3 serie da 20-40 secondi. */
export const RIGA_SECONDI = { serie: 3, min: 20, max: 40, recMin: 60, recMax: 60, ss: null, drop: false, misura: 'sec' };
/** Riga nuova con la misura scelta. */
export const rigaNuova = misura => (misura === 'sec' ? { ...RIGA_SECONDI } : { ...RIGA_NUOVA });

/** Le superserie valgono solo tra esercizi vicini: dopo uno spostamento o una cancellazione sciolgo quelle rimaste sole. */
export function sistemaSuperserie(righe) {
  righe.forEach((x, k) => { if (x.ss != null && righe[k - 1]?.ss !== x.ss && righe[k + 1]?.ss !== x.ss) x.ss = null; });
  return righe;
}

/** Calendario: 1 = lunedì … 7 = domenica. null = riposo. */
export const CALENDARIO_BASE = { 1: 'L4', 2: null, 3: 'M4', 4: null, 5: 'V4', 6: 'S4', 7: null };
export const CALENDARIO_ALT = { 1: 'L4', 2: null, 3: 'M4', 4: null, 5: 'V4', 6: null, 7: 'S4' };

/**
 * Ordine degli esercizi: quelli nello stesso blocco si possono scambiare tra loro (stesso pallino colorato).
 * Un blocco con un esercizio solo = va fatto in quel punto. I blocchi vanno invece in ordine:
 * prima i pesanti, poi gli altri; bicipiti e tricipiti mai prima di schiena e petto.
 */
const FINE_SPALLE = ['Alzate laterali', 'Alzate posteriori (reverse pec deck)'];
export const BLOCCHI = {
  L4: [['Trazioni', 'Rematore alla macchina'], ['Pullover ai cavi (braccia dritte)', 'Alzate laterali'], ['Curl inclinato manubri', 'Pushdown ai cavi']],
  L4B: [['Pulldown alla macchina (due maniglie)', 'Rematore manubri (petto appoggiato)'], ['Pullover ai cavi (braccia dritte)', 'Alzate laterali'], ['Curl con manubrio (un braccio)', 'Pushdown con la corda']],
  M4: [['Military press manubri', 'Panca inclinata manubri'], ['Croci ai cavi', ...FINE_SPALLE, 'Estensione tricipiti sopra la testa']],
  M4B: [['Spinte per le spalle (presa neutra)', 'Panca inclinata manubri (presa semi-neutra)'], ['Croci ai cavi', ...FINE_SPALLE, 'Estensione incrociata al cavo (un braccio)']],
  V4: [['Squat'], ['Stacco rumeno', 'Leg press'], ['Leg curl', 'Leg extension', 'Calf raise in piedi', 'Crunch ai cavi']],
  S4: [['Rematore al cavo basso', 'Panca piana manubri', 'Lat machine presa stretta'], [...FINE_SPALLE, 'Curl alla panca Scott (un braccio)', 'Estensione tricipiti sopra la testa']],
  S4B: [['Rematore al cavo basso', 'Panca piana manubri (presa semi-neutra)', 'Lat machine presa stretta'], [...FINE_SPALLE, 'Curl al cavo basso (un braccio)', 'Pushdown (un braccio)']],
  F: [['Curl a martello'], ['Wrist curl con manubri', 'Reverse wrist curl'], ['Tenuta con due manubri']],
};

/** Blocco di un esercizio in una seduta: { n: 0, 1, 2…, fisso } oppure null (schede tue, archivio, esercizi aggiunti). */
export function bloccoDi(cod, ex) {
  const n = (BLOCCHI[cod] || []).findIndex(b => b.includes(ex));
  return n < 0 ? null : { n, fisso: BLOCCHI[cod][n].length === 1 };
}

/** Blocco di una voce dell'allenamento: chi sostituisce un esercizio tiene il suo pallino. */
export const bloccoVoce = (s, v) => v?.blocco || bloccoDi(s?.codice, v?.ex);

/** Posizioni degli esercizi non ancora iniziati che puoi scambiare con quello in posizione i. */
export function scambiabili(s, i) {
  const b = bloccoVoce(s, s.voci[i]);
  if (!b || b.fisso) return [];
  return s.voci.map((_, j) => j).filter(j => j !== i && bloccoVoce(s, s.voci[j])?.n === b.n && !s.voci[j].sets.some(x => x.fatto));
}

/** Pesi da cui partire la prima volta che fai un esercizio (poi decide lo storico). */
export const PARTENZA = {
  'Pullover ai cavi (braccia dritte)': 12.5, 'Alzate laterali': 6, 'Curl inclinato manubri': 8, 'Pushdown ai cavi': 12.5,
  'Military press manubri': 10, 'Panca inclinata manubri': 14, 'Croci ai cavi': 5, 'Estensione sopra la testa (un braccio)': 3, 'Estensione tricipiti sopra la testa': 7.5,
  'Alzate posteriori (reverse pec deck)': 29, 'Rematore al cavo basso': 35, 'Panca piana manubri': 16,
  'Lat machine presa stretta': 45, 'Curl alla panca Scott (bilanciere EZ)': 15, 'Curl alla panca Scott (un braccio)': 6,
  'Curl a martello': 8, 'Wrist curl con manubri': 8, 'Reverse wrist curl': 4, 'Tenuta con due manubri': 20,
  'Pulldown alla macchina (due maniglie)': 55, 'Rematore manubri (petto appoggiato)': 12, 'Curl con manubrio (un braccio)': 7,
  'Pushdown con la corda': 10, 'Spinte per le spalle (presa neutra)': 10, 'Panca inclinata manubri (presa semi-neutra)': 12,
  'Estensione incrociata al cavo (un braccio)': 5, 'Panca piana manubri (presa semi-neutra)': 14,
  'Curl al cavo basso (un braccio)': 5, 'Pushdown (un braccio)': 5,
};

/** Quante ripetizioni lasciare di riserva in ogni settimana del ciclo di 8 (la scheda B ne lascia sempre almeno 2). */
export const riserva = (ciclo, variante = 'A') => Math.max(variante === 'B' ? 2 : 1, [3, 2, 2, 2, 1, 1, 1, 3][ciclo - 1] ?? 2);

/** Regole di esecuzione, mostrate come promemoria durante l'allenamento. */
export const REGOLE = [
  { icona: 'flame', titolo: 'Riscaldamento', testo: '5 minuti leggeri, poi 2 serie progressive del primo esercizio: metà peso per 8, poi il 75% per 4 (per le trazioni: lat machine leggera). Non contano e non vanno nel diario.' },
  { icona: 'gauge', titolo: 'Ripetizioni in canna', testo: 'Vuol dire quante ne potresti ancora fare quando ti fermi: 3 nella settimana 1, 2 nelle settimane 2-4, 1 nelle settimane 5-7. Nella Scheda B lasciane sempre almeno 2.' },
  { icona: 'timer', titolo: 'Tempo e ampiezza', testo: 'Discesa in 2-3 secondi, ampiezza completa. Se fai un braccio alla volta, comincia dal sinistro e ripeti lo stesso numero col destro.' },
  { icona: 'dumbbell', titolo: 'Come segnare il peso', testo: 'Manubri: sempre il peso di un manubrio. Bilanciere: il totale con la sbarra. Pull-down: il peso caricato sulla macchina, non l\'assistenza.' },
  { icona: 'warning', titolo: 'Sicurezza', testo: 'Dolore acuto o a un\'articolazione: fermati e dillo a un adulto. Se un braccio o una spalla dà fastidio, passa alla Scheda B. Niente massimali a 1 ripetizione.' },
];

/** Copia profonda delle sedute iniziali (per le impostazioni). */
export const schedeIniziali = () => JSON.parse(JSON.stringify(SCHEDE));

/** Cerca un esercizio nel catalogo + quelli creati da te. */
export function trovaEsercizio(nome, personalizzati = []) {
  return CATALOGO.find(e => e.nome === nome) || personalizzati.find(e => e.nome === nome) || null;
}

export const attrezzoDi = (nome, pers = []) => trovaEsercizio(nome, pers)?.eq || 'mac';
export const gruppoDi = (nome, pers = []) => trovaEsercizio(nome, pers)?.gruppo || null;

/**
 * Come si segna un esercizio: 'reps' (ripetizioni) o 'sec' (secondi, es. plank o appeso alla sbarra).
 * Vince la scelta fatta da te (salvata negli esercizi personali), poi il catalogo.
 */
export function misuraDi(nome, pers = []) {
  const mia = pers.find(e => e?.nome === nome && e.misura);
  return (mia || trovaEsercizio(nome, pers))?.misura === 'sec' ? 'sec' : 'reps';
}

/** Misura di una voce o riga salvata: senza il campo è a ripetizioni (così i dati vecchi restano uguali). */
export const misuraVoce = v => (v?.misura === 'sec' ? 'sec' : 'reps');

/** Durata stimata di una seduta in minuti: ogni serie ~40 s di lavoro + recupero medio. */
export function durataStimata(scheda) {
  if (!scheda?.righe?.length) return 0;
  let sec = 5 * 60; // riscaldamento
  const righe = scheda.righe;
  righe.forEach((r, i) => {
    const conSuccessivo = r.ss != null && righe[i + 1]?.ss === r.ss;
    const conPrecedente = r.ss != null && righe[i - 1]?.ss === r.ss;
    const rec = conSuccessivo ? 15 : (r.recMin + r.recMax) / 2;
    sec += r.serie * (40 * (/un braccio/.test(r.ex) ? 2 : 1) + rec); // un braccio alla volta: il doppio del lavoro
    if (!conPrecedente) sec += 90; // preparare l'attrezzo
  });
  return Math.round(sec / 60 / 5) * 5;
}

/**
 * La riga "sua" di un esercizio: prima nella seduta indicata, poi nelle sedute in uso, poi nell'archivio.
 * Serve per usare sempre l'intervallo di ripetizioni dell'esercizio (es. Military press manubri 8-10),
 * anche quando l'hai messo al posto di un altro o aggiunto durante l'allenamento.
 */
export function rigaPropria(imp, ex, misura = 'reps', cod = null) {
  const codici = [cod, ...ordineSchede(imp), ...schedeArchivio(imp)].filter(Boolean);
  for (const c of codici) {
    const r = imp?.schede?.[c]?.righe?.find(x => x.ex === ex && misuraVoce(x) === misura);
    if (r) return r;
  }
  return null;
}

/** Tempi tra cui scegliere il recupero (secondi). */
export const TEMPI_RECUPERO = [30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300];

/**
 * Recupero da usare per una riga della scheda (o un esercizio aggiunto):
 * 1) quello cambiato da te nella scheda per quella riga; 2) quello scelto per l'esercizio durante l'allenamento;
 * 3) il recupero uguale per tutti (Altro, Scheda e calendario); 4) quello della scheda.
 */
export function recuperoDi(riga, imp) {
  const mio = +imp?.recuperi?.[riga?.ex];
  if (riga?.recMio) return { recMin: riga.recMin, recMax: riga.recMax };
  if (mio > 0) return { recMin: mio, recMax: mio };
  const base = +imp?.recuperoBase;
  if (base > 0) return { recMin: base, recMax: base };
  return { recMin: riga?.recMin ?? 90, recMax: riga?.recMax ?? riga?.recMin ?? 90 };
}
