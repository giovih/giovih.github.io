// Guscio nativo (app per iPhone costruita con Capacitor): le notifiche sono LOCALI, programmate sul telefono stesso.
// Non passano da nessun server né da Apple Push: arrivano anche senza internet e con l'app chiusa.
// Fuori dal guscio (Safari, app aggiunta alla Home) questo file non fa niente.

const cap = () => window.Capacitor;
export const eNativo = () => !!cap()?.isNativePlatform?.();

let plugin = null;
const LN = () => (plugin ||= cap().registerPlugin('LocalNotifications'));

const mappa = d => (d === 'granted' ? 'granted' : d === 'denied' ? 'denied' : 'default');
let perm = 'default';
export const permessoNativo = () => perm;

export async function aggiornaPermesso() {
  try { perm = mappa((await LN().checkPermissions()).display); } catch (e) { console.warn('permesso notifiche', e); }
  return perm;
}
export async function chiediPermesso() {
  perm = mappa((await LN().requestPermissions()).display);
  return perm;
}

const ID_RECUPERO = 1, ID_PROVA = 2, ID_BASE = 100;
const MASSIMO = 56; // iPhone tiene al massimo 64 notifiche in attesa per app: le più vicine nel tempo, le altre alla prossima apertura

// una operazione alla volta: cancellare e riprogrammare in parallelo si pesterebbe i piedi
let coda = Promise.resolve();
const inCoda = fn => (coda = coda.then(fn, fn));

/** Programma i promemoria ({ tag, invio, titolo, testo, url }) sostituendo quelli di prima (il recupero non si tocca). */
export const programma = lista => inCoda(async () => {
  const ln = LN();
  const { notifications = [] } = await ln.getPending();
  const vecchie = notifications.filter(n => n.id >= ID_BASE).map(n => ({ id: n.id }));
  if (vecchie.length) await ln.cancel({ notifications: vecchie });
  const ora = Date.now();
  const prossime = lista.filter(x => new Date(x.invio).getTime() > ora + 5000)
    .sort((a, b) => new Date(a.invio) - new Date(b.invio)).slice(0, MASSIMO);
  if (!prossime.length) return 0;
  // tasto "Bevuto" sui promemoria dell'acqua (tieni premuta la notifica)
  if (prossime.some(x => x.acqua)) {
    await ln.registerActionTypes({ types: [{ id: 'acqua', actions: [{ id: 'bevuto', title: 'Bevuto, segnalo', foreground: true }] }] })
      .catch(e => console.warn('tasto acqua', e));
  }
  await ln.schedule({
    notifications: prossime.map((x, i) => ({
      id: ID_BASE + i, title: x.titolo, body: x.testo, sound: 'default',
      schedule: { at: new Date(x.invio) }, extra: { url: x.url || './', tag: x.tag, ...(x.acqua && { acqua: x.acqua }) },
      ...(x.acqua && { actionTypeId: 'acqua' }),
    })),
  });
  return prossime.length;
});

/**
 * Fine del recupero tra le serie: suona anche con l'app in background e il telefono bloccato.
 * Ha una fila tutta sua (non aspetta i promemoria, che possono metterci qualche secondo) e una sola chiamata:
 * una notifica con lo stesso id sostituisce quella di prima.
 */
let codaRec = Promise.resolve();
const inCodaRec = fn => (codaRec = codaRec.then(fn, fn));
export const recupero = (fineMs, titolo, testo) => inCodaRec(() => LN().schedule({
  notifications: [{ id: ID_RECUPERO, title: titolo, body: testo, sound: 'default', schedule: { at: new Date(fineMs), allowWhileIdle: true }, extra: { url: './#allenamento' } }],
}));
export const annullaRecupero = () => inCodaRec(() => LN().cancel({ notifications: [{ id: ID_RECUPERO }] }));

/**
 * Live Activity del recupero: il conto alla rovescia sulla schermata di blocco e nella Dynamic Island.
 * La disegna il widget dell'app (ios-app/widget/RecuperoVista.swift); se iOS non la permette non succede niente.
 */
let pluginRecupero = null;
const LA = () => (pluginRecupero ||= cap().registerPlugin('Recupero'));
export function attivitaRecupero(st) {
  if (!eNativo()) return Promise.resolve();
  const p = st?.fine && st.fine > Date.now() + 1000
    ? LA().avvia({ inizio: st.fine - (st.totale || 0) * 1000, fine: st.fine, prossimo: st.prossimo || '' })
    : LA().ferma();
  return p.catch(e => console.warn('live activity', e));
}

/** Notifica di prova tra 3 secondi (esci dall'app o blocca il telefono per vederla). */
export const prova = () => inCoda(async () => {
  const ln = LN();
  await ln.cancel({ notifications: [{ id: ID_PROVA }] });
  await ln.schedule({ notifications: [{ id: ID_PROVA, title: 'Palestra', body: 'Le notifiche funzionano.', sound: 'default', schedule: { at: new Date(Date.now() + 3000) } }] });
});

/** Quando tocchi una notifica: apro la schermata giusta. Col tasto "Bevuto" segno anche l'acqua. */
export function alTocco(fn, bevuto) {
  try { LN().addListener('localNotificationActionPerformed', ev => {
    const x = ev?.notification?.extra;
    if (ev?.actionId === 'bevuto' && x?.acqua) bevuto?.(x.acqua);
    fn(x?.url || './');
  }); } catch (e) { console.warn('tocco notifica', e); }
}
