// Impostazioni dell'app (un solo record, sincronizzato).

import { CALENDARIO_BASE, schedeIniziali, SCHEDE } from './scheda.js';
import { OBIETTIVI_BASE } from './nutrition.js';
import { DISCHI_STANDARD } from './dischi.js';

/** Lunedì della settimana 1 (prima settimana in cui è stata usata l'app). */
export const INIZIO_PROGRAMMA = '2026-10-12';
export const PESO_PARTENZA = 56.1;

export function impostazioniIniziali() {
  return {
    versione: 2,
    inizioProgramma: INIZIO_PROGRAMMA,
    pesoPartenza: PESO_PARTENZA,
    altezza: 172,
    calendario: { ...CALENDARIO_BASE },
    schede: schedeIniziali(),
    // Seduta facoltativa per gli avambracci in un giorno di riposo (2 = martedì, 4 = giovedì).
    avambracci: { attivo: true, giorno: 4 },
    // Orario in cui vai in palestra: serve per i promemoria (pranzo prima, merenda dopo).
    palestra: { ora: '14:30', perGiorno: {} },
    obiettivi: { ...OBIETTIVI_BASE, baseKcalMin: OBIETTIVI_BASE.kcalMin, baseKcalMax: OBIETTIVI_BASE.kcalMax, ultimoAggiustamento: null },
    notifiche: {
      recupero: true,
      allenamento: { on: true, anticipo: 60 },
      pesata: { on: true, giorno: 1, ora: '07:00' },
      colazione: { on: true, ora: '07:00' },
      ideaColazione: { on: true }, // ogni mattina un'idea di colazione diversa
      spuntino: { on: true, ora: '10:45' },
      pranzo: { on: true, auto: true, ora: '13:30', anticipo: 90 },
      merenda: { on: true, auto: true, ora: '17:00', dopo: 105 },
      cena: { on: true, ora: '20:00' },
      notte: { on: true, ora: '21:15' },
      creatina: { on: true, ora: '07:30' },
      // piano: tappe diverse tra scuola, palestra e riposo, avviso solo se sei indietro; ore: orari fissi (piano spento)
      acqua: { on: true, piano: true, ore: ['10:30', '13:00', '16:30', '19:00'] },
      // a letto in orario: promemoria la sera prima dei giorni di scuola (sveglia alle 6:20)
      sonno: { on: true, sveglia: '06:20', letto: '21:30', anticipo: 30, soloScuola: true },
    },
    tema: 'auto', // auto | scuro | chiaro
    palette: 'classico', // classico | energia | oceano | viola | lime
    schedaCSenzaDip: false, // l'Upper C senza dip (panca presa stretta al loro posto) è già stato applicato
    scheda3: false, // il passaggio alla Scheda 3 (calendario, avambracci il giovedì, nuovo ciclo) è già stato fatto
    scheda4: false, // il passaggio alla Scheda 4 (versioni A e B, menu e obiettivi nuovi) è già stato fatto
    estensioneCorda: false, // tricipiti sopra la testa con la corda a due mani al posto di un braccio alla volta, già cambiato
    scottManubrio: false, // sabato: Scott con un manubrio al posto del bilanciere EZ, già cambiato
    creatinaRiaccesa: false, // la 2.35.0 aveva spento il promemoria della creatina: già rimesso
    rientro: false, // rientro graduale: dopo una pausa vera (14 giorni) propone pesi ridotti per 3 settimane
    senzaRampa: null, // non più usato (prima della 2.34.0): resta solo per non toccare i dati salvati
    ripartenza: null, // data di una ripartenza del programma già applicata (es. dopo una pausa)
    stile: 'sport', // sport | ios | neon | brutale | vetro | atleta | giocoso
    recuperoBase: null, // recupero uguale per tutti gli esercizi (secondi); null = quello di ogni esercizio
    recuperi: {}, // recupero scelto per un esercizio durante l'allenamento: { nome: secondi }
    pesoTraguardo: 60, // peso a cui vuoi arrivare (previsione)
    dischi: { bilanciere: 20, disponibili: [...DISCHI_STANDARD] }, // calcolatore dei dischi
  };
}

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/** Unisce i valori salvati con quelli predefiniti (così i campi nuovi esistono sempre). */
function unisci(base, salvato) {
  if (!isObj(salvato)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(salvato)) {
    if (v === undefined) continue;
    out[k] = isObj(base[k]) && isObj(v) ? unisci(base[k], v) : v;
  }
  return out;
}

/** Impostazioni sempre complete e valide, anche se salvate da una versione precedente. */
export function normalizzaImpostazioni(salvate) {
  const s = unisci(impostazioniIniziali(), salvate);
  // le schede: tengo quelle salvate ma completo nome/tono/sotto se mancano
  const schede = {};
  for (const [cod, def] of Object.entries(SCHEDE)) {
    const x = salvate?.schede?.[cod];
    schede[cod] = x && Array.isArray(x.righe) && x.righe.length
      ? { ...JSON.parse(JSON.stringify(def)), righe: x.righe.filter(r => r && r.ex) }
      : JSON.parse(JSON.stringify(def));
  }
  // le schede create da te (es. salvando un allenamento libero): codice diverso da quelli fissi e "mia: true"
  for (const [cod, x] of Object.entries(salvate?.schede || {})) {
    if (SCHEDE[cod] || !isObj(x) || !x.mia || !Array.isArray(x.righe)) continue;
    const righe = x.righe.filter(r => r && r.ex);
    if (!righe.length) continue;
    schede[cod] = { nome: String(x.nome || 'La mia scheda'), sotto: String(x.sotto || 'Scheda tua'), tono: x.tono || 'ambra', mia: true, righe };
  }
  s.schede = schede;
  for (let d = 1; d <= 7; d++) {
    const c = s.calendario[d];
    if (c != null && !schede[c]) s.calendario[d] = null;
  }
  if (![2, 4].includes(+s.avambracci.giorno)) s.avambracci.giorno = 2;
  if (!isObj(s.recuperi)) s.recuperi = {};
  for (const [k, v] of Object.entries(s.recuperi)) if (!(+v > 0)) delete s.recuperi[k];
  if (!(+s.recuperoBase > 0)) s.recuperoBase = null;
  if (!['auto', 'scuro', 'chiaro'].includes(s.tema)) s.tema = 'auto';
  if (!PALETTE.some(p => p.id === s.palette)) s.palette = 'classico';
  if (!STILI.some(x => x.id === s.stile)) s.stile = 'sport';
  return s;
}

/** Orario della palestra in un giorno della settimana (1 = lunedì). */
export const oraPalestra = (imp, giornoSett) => imp?.palestra?.perGiorno?.[giornoSett] || imp?.palestra?.ora || '14:30';

/** Seduta prevista in un giorno della settimana (1-7), compresa quella facoltativa degli avambracci. */
export function sedutaDelGiorno(imp, giornoSett) {
  const c = imp?.calendario?.[giornoSett];
  if (c) return c;
  if (imp?.avambracci?.attivo && +imp.avambracci.giorno === giornoSett) return 'F';
  return null;
}

/** Seduta che si fa davvero in palestra: gli avambracci si fanno a casa, quindi per pasti e acqua è un giorno di riposo. */
export const sedutaInPalestra = (imp, giornoSett) => { const c = sedutaDelGiorno(imp, giornoSett); return c === 'F' ? null : c; };

/** Palette dei colori (Altro, Aspetto): sfondo scuro, sfondo chiaro e accento per l'anteprima. */
export const PALETTE = [
  { id: 'classico', nome: 'Classico', scuro: '#0b0b0d', chiaro: '#f2f2f7', accento: '#3d8bff' },
  { id: 'energia', nome: 'Energia', scuro: '#140b07', chiaro: '#fbf3ee', accento: '#ff7a3d' },
  { id: 'oceano', nome: 'Oceano', scuro: '#04111b', chiaro: '#eef6fb', accento: '#38bdf8' },
  { id: 'viola', nome: 'Viola', scuro: '#0e0716', chiaro: '#f6f1fc', accento: '#c084fc' },
  { id: 'lime', nome: 'Lime', scuro: '#070906', chiaro: '#f3f7ee', accento: '#a3e635' },
];

/** Design dell'app (Altro, Aspetto). I primi due usano tema e palette; gli altri hanno i loro colori. */
export const STILI = [
  { id: 'sport', nome: 'Sport', descr: 'Titoli grossi, barra flottante', sfondo: '#0b0b0d', accento: '#3d8bff', font: '-apple-system, system-ui', colori: false },
  { id: 'ios', nome: 'iOS', descr: 'Lo stile di prima, sobrio', sfondo: '#18181b', accento: '#3d8bff', font: '-apple-system, system-ui', colori: false },
  { id: 'neon', nome: 'Neon', descr: 'Da videogioco, luci che brillano', sfondo: '#04050a', accento: '#00f0ff', font: '"Space Grotesk"', colori: true },
  { id: 'brutale', nome: 'Brutale', descr: 'Da rivista: carta, nero e giallo', sfondo: '#f3efe4', accento: '#ffd400', font: '"Archivo Black"', colori: true, chiaro: true },
  { id: 'vetro', nome: 'Vetro', descr: 'Vetro sfumato su colori vivi', sfondo: '#3a1f8a', accento: '#ff4fa3', font: '"Plus Jakarta Sans"', colori: true },
  { id: 'atleta', nome: 'Atleta', descr: 'Nero e giallo fluo, da campione', sfondo: '#000000', accento: '#d4ff00', font: '"Bebas Neue"', colori: true },
  { id: 'giocoso', nome: 'Giocoso', descr: 'Allegro, pulsanti che rimbalzano', sfondo: '#f7f7f2', accento: '#2e8b00', font: '"Nunito"', colori: true, chiaro: true },
];
