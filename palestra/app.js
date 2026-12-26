// Avvio dell'app.

import { html, render } from './lib/preact.js';
import * as S from './data/store.js';
import * as C from './data/cloud.js';
import { AppShell } from './screens/app-shell.js';
import { applicaTema } from './screens/comuni.js';

/** Prima di cambiare le impostazioni aspetto quelle online (massimo 20 s), così non copro le modifiche fatte su un altro telefono. */
async function primoGiro() {
  if (!C.collegato() || (S.impostazioni().scheda4 && S.impostazioni().creatinaRiaccesa && S.impostazioni().scottManubrio && S.impostazioni().estensioneCorda)) return;
  const m = await import('./data/sync.js');
  await Promise.race([m.sincronizzaOra().catch(() => {}), new Promise(ok => setTimeout(ok, 20000))]);
}

async function avvia() {
  try {
    await S.avvia();
  } catch (e) {
    console.error(e);
  }
  applicaTema(S.impostazioni().tema, S.impostazioni().palette, S.impostazioni().stile);
  import('./data/actions.js').then(async A => { await A.importaStoricoAllenamenti(); await A.importaCarichiPartenza(); A.ripartiProgramma(); await A.importaLatMercoledi(); A.schedaCSenzaDip(); A.passaAScheda3(); A.togliRampaVecchia(); await primoGiro(); A.passaAScheda4(); A.riaccendiCreatina(); A.scottConManubrio(); A.estensioneConCorda(); A.aggiustaScott2612(); }).catch(e => console.error(e));
  // link di conferma dell'email: l'app si apre già collegata (in Altro)
  try { C.leggiTokenDaIndirizzo(); } catch (e) { console.error(e); }
  render(html`<${AppShell} />`, document.getElementById('app'));
  requestAnimationFrame(() => document.getElementById('avvio')?.remove());
  registraServiceWorker();
  // niente zoom con due dita (Safari a volte ignora user-scalable=no)
  document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
  // per i test automatici: ?debug espone archivio, azioni e cloud
  if (location.search.includes('debug')) {
    Promise.all([import('./data/actions.js'), import('./data/sync.js'), import('./data/push.js')])
      .then(([A, SY, P]) => { window.__p = { S, A, C, SY, P }; });
  }
  import('./data/sync.js').then(m => m.avviaSync()).catch(e => console.error(e));
  import('./data/push.js').then(P => avviaNotifiche(P)).catch(e => console.error(e));
  import('./data/widget.js').then(W => W.avviaWidget()).catch(e => console.error(e));
}

/** Notifiche: timer di recupero sul server e promemoria aggiornati quando cambiano dati o impostazioni. */
function avviaNotifiche(P) {
  if (P.nativo()) return avviaNotificheNative(P);
  P.collegaRecupero();
  S.ascolta(() => P.programmaPromemoria());
  // quando colleghi l'account (o rientri) e le notifiche sono già permesse, iscrivo questo telefono
  let eraCollegato = false;
  const iscrivi = () => {
    const ora = C.collegato();
    if (ora && !eraCollegato && P.permesso() === 'granted') P.iscrivi().then(() => P.programmaPromemoria(true)).catch(e => console.warn('push', e));
    eraCollegato = ora;
  };
  C.ascolta(iscrivi);
  iscrivi();

  // iPhone riprende l'app senza riavviarla: ogni volta che torni (e quando torna la rete) controllo che l'iscrizione alle notifiche
  // sia ancora valida e rinnovo i promemoria dei prossimi 14 giorni. Al massimo una volta ogni 20 minuti.
  let ultimoControllo = Date.now();
  const rinnova = () => {
    if (!C.collegato() || P.permesso() !== 'granted' || Date.now() - ultimoControllo < 20 * 60 * 1000) return;
    ultimoControllo = Date.now();
    P.iscrivi().then(() => P.programmaPromemoria(true)).catch(e => { ultimoControllo = 0; console.warn('push', e); });
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rinnova(); });
  addEventListener('online', rinnova);
}

/** App per iPhone: notifiche locali sul telefono, riprogrammate a ogni apertura e a ogni modifica. */
function avviaNotificheNative(P) {
  P.collegaRecupero();
  S.ascolta(() => P.programmaPromemoria());
  const rinnova = () => P.aggiornaPermesso().then(() => P.programmaPromemoria(true)).catch(e => console.warn('notifiche', e));
  rinnova();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rinnova(); });
  Promise.all([import('./data/nativo.js'), import('./data/actions.js')]).then(([N, A]) => N.alTocco(
    url => { location.hash = new URL(url, location.href).hash || '#oggi'; },
    ({ giorno, ml }) => { if (giorno && ml > 0) A.aggiungiAcqua(giorno, ml); },
  )).catch(e => console.error(e));
}

function registraServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const reg = navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker', e));
  // iOS riprende l'app senza ricaricarla: quando torni nell'app controllo se c'è una versione nuova
  const controlla = () => reg.then(r => r?.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) controlla(); });
  setInterval(controlla, 30 * 60 * 1000);
  // Nuova versione installata: ricarico subito, oppure (durante un allenamento) appena esci dall'app,
  // così non ti interrompe; l'allenamento in corso riprende da dove era.
  let ricaricato = false;
  let inAttesa = false;
  const avevaVersione = !!navigator.serviceWorker.controller; // al primo avvio non serve ricaricare
  const ricarica = () => { if (!ricaricato) { ricaricato = true; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avevaVersione) return;
    const inCorso = S.lista('sessione').some(s => !s.fine);
    if (!inCorso || document.hidden) ricarica();
    else inAttesa = true;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && inAttesa) ricarica(); });
}

avvia();
