// Piano dell'acqua: l'obiettivo del giorno diviso in poche tappe, diverse tra scuola, palestra e riposo.
// I promemoria arrivano solo se a quell'ora sei indietro.

import { weekdayIt, parseDay, timeToMinutes, minutesToTime } from './dates.js';
import { sedutaInPalestra, oraPalestra } from './settings.js';

const SCUOLA_ML = 1000; // quello che bevi già a scuola

/** Vacanze di scuola indicative (Natale ed estate): il singolo giorno si può sempre correggere a mano. */
export function vacanza(giorno) {
  const md = giorno.slice(5);
  return md >= '12-23' || md <= '01-06' || (md >= '06-10' && md <= '09-12');
}

/** Oggi si va a scuola? Vale la scelta fatta per quel giorno, altrimenti da lunedì a venerdì fuori dalle vacanze. */
export const giornoDiScuola = (giorno, scelta) =>
  typeof scelta === 'boolean' ? scelta : weekdayIt(parseDay(giorno)) <= 5 && !vacanza(giorno);

/**
 * Tappe del giorno, in ordine di orario.
 * @param {{scuola?: boolean, allenato?: boolean}} [opz] scelta a mano sulla scuola, allenamento già fatto quel giorno
 * @returns {{id:string, nome:string, ora:string, ml:number, entro:number, tipo:'bevi'|'segna'|null}[]}
 *   ml = quanto bere in quella tappa, entro = totale a cui arrivare; tipo null = nessun promemoria
 */
export function tappeAcqua(imp, giorno, opz = {}) {
  const obiettivo = imp?.obiettivi?.acquaMl || 2500;
  const gs = weekdayIt(parseDay(giorno));
  const palestra = !!opz.allenato || !!sedutaInPalestra(imp, gs);
  const scuola = giornoDiScuola(giorno, opz.scuola);
  const n = imp?.notifiche || {};
  const inizio = timeToMinutes(oraPalestra(imp, gs));
  const dopo = (t, min) => minutesToTime(Math.min(timeToMinutes(t) + min, 23 * 60));
  const cena = n.cena?.ora || '20:00';
  const pranzo = palestra && inizio >= 14 * 60 && n.pranzo?.auto !== false
    ? minutesToTime(inizio - (+n.pranzo?.anticipo || 90)) : n.pranzo?.ora || '13:30';

  const t = [];
  const metti = (id, nome, ora, ml, tipo) => t.push({ id, nome, ora, ml, tipo });
  if (scuola) metti('scuola', 'A scuola', '14:00', SCUOLA_ML, 'segna');
  else metti('sveglia', 'Appena sveglio', '09:00', 500, 'bevi');
  if (!scuola && !(palestra && inizio < 14 * 60)) metti('mattina', 'Metà mattina', '11:00', 500, 'bevi');
  metti('pranzo', 'A pranzo', dopo(pranzo, 30), 250, null);
  if (palestra) metti('palestra', 'In palestra', dopo(minutesToTime(inizio), 120), 1000, 'segna');
  if (!palestra || (!scuola && inizio < 14 * 60)) metti('pomeriggio', 'Pomeriggio', '16:00', 500, 'bevi');
  if (!palestra) metti('sera', 'Tardo pomeriggio', '18:00', 500, 'bevi');
  metti('cena', 'A cena', dopo(cena, 30), 250, 'bevi');
  t.sort((a, b) => timeToMinutes(a.ora) - timeToMinutes(b.ora));

  // adatto le quantità al tuo obiettivo; il litro di scuola resta un litro
  const fisso = scuola ? Math.min(SCUOLA_ML, obiettivo) : 0;
  const altri = t.reduce((s, x) => s + (x.id === 'scuola' ? 0 : x.ml), 0);
  let somma = 0, prima = 0;
  for (const x of t) {
    somma += x.id === 'scuola' ? fisso : x.ml * (obiettivo - fisso) / altri;
    x.entro = Math.round(somma / 50) * 50;
    x.ml = x.entro - prima;
    prima = x.entro;
  }
  t.at(-1).ml += obiettivo - t.at(-1).entro;
  t.at(-1).entro = obiettivo;
  return t.filter(x => x.ml > 0);
}

/**
 * Quanto dovresti aver bevuto a quest'ora, se sei indietro di più di una tappa (altrimenti null).
 * Serve per non mostrare la sera la tappa della mattina.
 */
export function arretrato(tappe, bevuti, ora) {
  const passate = tappe.filter(t => t.ora < ora);
  if (passate.filter(t => t.entro > (bevuti || 0)).length < 2) return null;
  const atteso = passate.at(-1).entro;
  return { atteso, ml: Math.min(500, atteso - (bevuti || 0)) }; // mai più di mezzo litro in un colpo
}

/** La prossima tappa da bere (null se hai finito) e quanto manca per chiuderla. */
export function prossimaTappa(tappe, bevuti) {
  const t = tappe.find(x => x.entro > (bevuti || 0));
  return t ? { ...t, manca: Math.min(t.ml, t.entro - (bevuti || 0)) } : null;
}
