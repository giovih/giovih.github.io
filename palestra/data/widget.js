// Widget dell'iPhone: l'app manda al salvataggio online un piccolo riassunto (allenamento di oggi, calorie e proteine)
// e il widget lo legge con un codice segreto. Il widget non può leggere i dati dell'app perché con l'account Apple
// gratuito non ci sono gli "App Group": per questo passa da Supabase (funzioni widget_salva e widget_leggi).

import * as S from './store.js';
import * as C from './cloud.js';
import * as A from './actions.js';
import { sedutaDelGiorno } from '../core/settings.js';
import { giornoSeduta } from '../core/stats.js';
import { isoDay, parseDay, weekdayIt } from '../core/dates.js';

const META = 'widgetCodice';

/** Il riassunto per il widget. Contiene anche la settimana, così il widget sa l'allenamento anche se l'app non si apre da un giorno. */
export function riassunto(oggi = isoDay()) {
  const imp = S.impostazioni();
  const scheda = cod => (cod ? imp.schede[cod] : null);
  const sc = scheda(sedutaDelGiorno(imp, weekdayIt(parseDay(oggi))));
  const fatta = A.sessioniVere().some(s => s.fine && giornoSeduta(s) === oggi);
  const t = A.totaliGiorno(oggi);
  const sett = [1, 2, 3, 4, 5, 6, 7].map(d => scheda(sedutaDelGiorno(imp, d)));
  return {
    v: 1, g: oggi,
    nome: sc?.nome || '', sotto: sc?.sotto || '', fatta,
    sett: sett.map(x => x?.nome || ''), settSotto: sett.map(x => x?.sotto || ''),
    kcal: Math.round(t.kcal), kcalOb: Math.round(imp.obiettivi.kcalMin), prot: Math.round(t.prot), protOb: Math.round(imp.obiettivi.proteine),
  };
}

export const attivo = () => !!S.getMeta(META);

/** Crea (o ritrova) il codice e manda il primo riassunto. */
export async function attiva() {
  const codice = await C.rpc('widget_salva', { p_dati: riassunto() });
  if (typeof codice !== 'string' || codice.length !== 32) throw new C.ErroreCloud('Il server non ha dato il codice: hai aggiornato il database?', 'risposta', 0);
  await S.setMeta(META, codice);
  ultimo = JSON.stringify(riassunto());
  return codiceCompleto(codice);
}

/** Codice nuovo: quello vecchio nel widget smette di funzionare. */
export async function nuovoCodice() {
  const codice = await C.rpc('widget_nuovo_codice', {});
  if (typeof codice !== 'string' || codice.length !== 32) throw new C.ErroreCloud('Non riesco a cambiare il codice.', 'risposta', 0);
  await S.setMeta(META, codice);
  return codiceCompleto(codice);
}

export async function spegni() { await S.setMeta(META, null); }

/** Quello che si incolla nel widget: indirizzo del server, chiave pubblica e codice, in un'unica riga. */
export function codiceCompleto(codice = S.getMeta(META)) {
  if (!codice) return null;
  const { url, chiave } = C.configurazione();
  const testo = `${url}\n${chiave}\n${codice}`;
  return 'P1' + btoa(unescape(encodeURIComponent(testo))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* ---------- aggiornamento automatico ---------- */

let ultimo = '';
let timer = null;
async function invia() {
  if (!attivo() || !C.collegato()) return;
  const dati = riassunto();
  const firma = JSON.stringify(dati);
  if (firma === ultimo) return;
  try {
    await C.rpc('widget_salva', { p_dati: dati });
    ultimo = firma;
  } catch (e) { console.warn('widget', e); }
}
const presto = (ms = 4000) => { clearTimeout(timer); timer = setTimeout(invia, ms); };

/** Da chiamare all'avvio: aggiorna il widget quando cambiano i dati, quando torni nell'app e quando torna la rete. */
export function avviaWidget() {
  S.ascolta(() => presto());
  C.ascolta(() => presto(1000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) presto(1000); });
  addEventListener('online', () => presto(1000));
  presto(2500);
}
