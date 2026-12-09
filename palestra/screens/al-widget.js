// Altro → Widget: come aggiungere il widget sulla schermata Home e il codice da incollare.

import { html, useState } from '../lib/preact.js';
import * as C from '../data/cloud.js';
import * as W from '../data/widget.js';
import { List, ListRow, SectionLabel, SectionFoot, Button, Callout } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { eNativo } from '../data/nativo.js';

const Passi = ({ passi }) => html`<ol class="passi">${passi.map(p => html`<li>${p}</li>`)}</ol>`;

async function copia(testo) {
  try { await navigator.clipboard.writeText(testo); aptico('successo'); toast('Codice copiato', 'checkCircle'); }
  catch { toast('Non riesco a copiare: tieni premuto sul codice e scegli Copia', 'info'); }
}

export function riassuntoWidget() { return W.attivo() ? 'Attivo' : ''; }

export function PaginaWidget({ apri }) {
  const [codice, setCodice] = useState(() => W.codiceCompleto());
  const [lavoro, setLavoro] = useState(false);
  const [errore, setErrore] = useState('');
  const esegui = async fn => {
    setLavoro(true); setErrore('');
    try { setCodice(await fn()); aptico('successo'); }
    catch (e) {
      setErrore(/widget_salva|widget_nuovo|PGRST202|404|function/i.test(String(e.message) + e.codice)
        ? 'Il server non ha ancora la parte del widget: rifai il punto 2 di Prepara il server (copia il codice del database e premi Run).'
        : (e.message || 'Non riesco, riprova.'));
    } finally { setLavoro(false); }
  };

  return html`
    <div class="card info-testa">
      <span class="at-icona"><${Icon} name="photoStack" size=${28} /></span>
      <p class="t-sub secondary center">Sulla schermata Home: l'allenamento di oggi e quante calorie e proteine ti mancano.
        Si aggiorna circa ogni mezz'ora.</p>
    </div>

    ${!eNativo() && html`<${Callout} icon="info" title="Solo nell'app per iPhone" text="Il widget c'è nell'app installata con Sideloadly, non nel sito." />`}

    ${!C.collegato()
      ? html`<${SectionLabel}>Prima cosa<//>
        <${List}><${ListRow} icon="cloud" tile="#0a84ff" title="Collega il salvataggio online" sub="Il widget legge i dati da lì" chevron onClick=${() => apri('account')} /><//>`
      : html`
        <${SectionLabel}>1. Il tuo codice<//>
        ${codice
          ? html`<div class="card codice-widget"><code>${codice}</code></div>
            <div class="mt-12"><${Button} block icon="copy" onClick=${() => copia(codice)}>Copia il codice<//></div>`
          : html`<${Button} block icon="key" disabled=${lavoro} onClick=${() => esegui(W.attiva)}>${lavoro ? 'Preparo…' : 'Crea il codice del widget'}<//>`}
        ${errore && html`<div class="mt-12"><${Callout} kind="warning" icon="warning" title="Non riesco" text=${errore} /></div>`}

        <${SectionLabel}>2. Aggiungi il widget<//>
        <div class="card"><${Passi} passi=${[
          'Vai sulla schermata Home, tieni premuto su uno spazio vuoto finché le icone tremano.',
          'Tocca Modifica (in alto a sinistra), poi Aggiungi widget e cerca Palestra.',
          'Scegli la grandezza (piccolo o medio) e tocca Aggiungi widget.',
          'Tieni premuto sul widget, scegli Modifica widget, tocca Codice del widget e incolla il codice.',
        ]} /><//>
        <${SectionFoot}>C'è anche per la schermata di blocco: tieni premuto sul blocco schermo, Personalizza, poi tocca lo spazio dei widget sotto l'ora.<//>

        <${SectionLabel}>Se Palestra non c'è tra i widget<//>
        <div class="card"><p class="t-sub secondary">Allora Sideloadly ha tolto il widget quando ha installato l'app (con l'account Apple gratuito può succedere).
          L'app funziona lo stesso. Prova a reinstallarla: in Sideloadly, in Advanced options, controlla che "Remove app extensions" sia spento.</p><//>

        ${codice && html`<${SectionLabel}>Codice<//>
          <${List}>
            <${ListRow} icon="reset" tile="#ff9500" title="Cambia codice" sub="Il widget con il codice vecchio smette di funzionare"
              onClick=${lavoro ? null : () => esegui(W.nuovoCodice)} />
          <//>
          <${SectionFoot}>Con il codice si vedono solo il nome dell'allenamento di oggi e calorie e proteine del giorno. Non darlo a nessuno.<//>`}`}`;
}
