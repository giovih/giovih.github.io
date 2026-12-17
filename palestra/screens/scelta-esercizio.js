// Scelta di un esercizio: tutti quelli del catalogo e quelli creati da te, con ricerca, più "Crea un esercizio".
// La usano l'allenamento (aggiungi, sostituisci) e l'editor delle schede.

import { html, useState } from '../lib/preact.js';
import * as A from '../data/actions.js';
import { Button, EmptyState } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { ATTREZZI, CATALOGO, GRUPPI, misuraDi } from '../core/scheda.js';
import { normalizza } from '../core/foods.js';

/** Tutti gli esercizi: catalogo + creati da te (senza doppioni). */
export function tuttiEsercizi() {
  const pers = A.esercizi().filter(p => p?.nome && !CATALOGO.some(c => c.nome === p.nome));
  return [...CATALOGO, ...pers.map(e => ({ nome: e.nome, gruppo: e.gruppo, eq: e.eq, misura: e.misura, mio: true }))];
}

/**
 * Elenco con ricerca. Senza ricerca mostra prima i "consigliati" (es. esercizi simili), poi tutti divisi per gruppo
 * con il gruppo indicato per primo. escludi = nomi da non mostrare.
 */
export function SceltaEsercizio({ gruppo = null, consigliati = [], titoloConsigliati = 'Consigliati', escludi = [], sopra = null, onScegli }) {
  const [q, setQ] = useState('');
  const [nuovo, setNuovo] = useState(null);
  const tutti = tuttiEsercizi().filter(e => !escludi.includes(e.nome));
  const f = normalizza(q);
  const cons = f ? [] : consigliati.map(n => tutti.find(e => e.nome === n)).filter(Boolean);
  const filtrati = tutti.filter(e => !cons.includes(e) && (!f || normalizza(e.nome).includes(f)));
  const ordine = Object.keys(GRUPPI).sort((a, b) => (a === gruppo ? -1 : b === gruppo ? 1 : 0));
  const scegli = (nome, misura = null) => { aptico('successo'); onScegli(nome, misura); };
  const pers = A.esercizi();

  const riga = e => html`<button type="button" class="row" onClick=${() => scegli(e.nome)}>
    <span class="row-main"><span class="row-title">${e.nome}</span>
      <span class="row-sub">${ATTREZZI[e.eq]?.nome || ''}${misuraDi(e.nome, pers) === 'sec' ? ' · a tempo' : ''}${f ? ' · ' + (GRUPPI[e.gruppo] || '') : ''}${e.mio ? ' · creato da te' : ''}</span></span>
    <${Icon} name="chevronRight" class="chev" size=${14} />
  </button>`;

  if (nuovo) {
    return html`<div class="col gap-12">
      <label class="field-label" for="nuovo-nome">Nome</label>
      <input id="nuovo-nome" class="field" value=${nuovo.nome} placeholder="Es. Panca alla Smith machine" maxlength="60"
        onInput=${e => setNuovo({ ...nuovo, nome: e.currentTarget.value })} />
      <span class="field-label">Gruppo muscolare</span>
      <div class="scelte">${Object.entries(GRUPPI).map(([k, n]) => html`<button type="button" class=${'scelta' + (nuovo.gruppo === k ? ' on' : '')}
        onClick=${() => setNuovo({ ...nuovo, gruppo: k })}>${n}</button>`)}</div>
      <span class="field-label">Attrezzo</span>
      <div class="scelte">${Object.entries(ATTREZZI).map(([k, a]) => html`<button type="button" class=${'scelta' + (nuovo.eq === k ? ' on' : '')}
        onClick=${() => setNuovo({ ...nuovo, eq: k })}>${a.nome}</button>`)}</div>
      <span class="field-label">Come lo segni</span>
      <${SceltaMisura} valore=${nuovo.misura} onCambia=${m => setNuovo({ ...nuovo, misura: m })} />
      <div class="row-flex mt-8">
        <${Button} kind="secondary" onClick=${() => setNuovo(null)}>Indietro<//>
        <${Button} class="grow" disabled=${!nuovo.nome.trim()} onClick=${() => { const n = A.creaEsercizio(nuovo.nome, nuovo.gruppo, nuovo.eq, nuovo.misura); if (n) scegli(n, nuovo.misura); }}>Crea e usa<//>
      </div>
    </div>`;
  }

  return html`<div class="col gap-12">
    <label class="search"><${Icon} name="search" /><input type="search" placeholder="Cerca tra tutti gli esercizi" value=${q}
      onInput=${e => setQ(e.currentTarget.value)} aria-label="Cerca esercizio" /></label>
    ${sopra}
    ${cons.length > 0 && html`<div><div class="section-label">${titoloConsigliati}</div><div class="list">${cons.map(riga)}</div></div>`}
    ${ordine.map(g => {
      const lista = filtrati.filter(e => e.gruppo === g);
      return lista.length ? html`<div><div class="section-label">${GRUPPI[g]}</div><div class="list">${lista.map(riga)}</div></div>` : null;
    })}
    ${(() => { const altri = filtrati.filter(e => !GRUPPI[e.gruppo]); return altri.length ? html`<div><div class="section-label">Altri</div><div class="list">${altri.map(riga)}</div></div>` : null; })()}
    ${!filtrati.length && !cons.length && html`<${EmptyState} icon="search" title="Nessun esercizio trovato" text="Puoi crearlo qui sotto." />`}
    <${Button} kind="tinted" block icon="plus" onClick=${() => setNuovo({ nome: q.trim(), gruppo: gruppo || 'petto', eq: 'mac', misura: 'reps' })}>Crea un esercizio<//>
  </div>`;
}

/** Le due misure: ripetizioni o secondi. */
const MISURE = [
  { k: 'reps', titolo: 'Ripetizioni', sotto: 'Conti quante volte lo fai, es. 3 × 8-12', icona: 'sync' },
  { k: 'sec', titolo: 'Secondi', sotto: 'Tieni la posizione a tempo, es. plank o appeso alla sbarra', icona: 'stopwatch' },
];

/** Scelta compatta (due pulsanti), per il modulo "Crea un esercizio". */
export function SceltaMisura({ valore, onCambia }) {
  return html`<div class="scelte" role="radiogroup" aria-label="Come lo segni">${MISURE.map(m => html`<button type="button" role="radio"
    aria-checked=${valore === m.k ? 'true' : 'false'} class=${'scelta' + (valore === m.k ? ' on' : '')}
    onClick=${() => { aptico(); onCambia(m.k); }}>${m.titolo}</button>`)}</div>`;
}

/**
 * Chiede se l'esercizio si segna a ripetizioni o a secondi. La risposta viene ricordata per la prossima volta.
 * onScelta(misura) viene chiamata solo se scegli; chiudendo il foglio non succede niente.
 */
export function chiediMisura(nome, onScelta) {
  const attuale = misuraDi(nome, A.esercizi());
  apriFoglio(chiudi => html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">Come vuoi segnare <b>${nome}</b>?</p>
    <div class="list">${MISURE.map(m => html`<button type="button" class="row" onClick=${() => {
      aptico('successo'); A.impostaMisura(nome, m.k); chiudi(); onScelta(m.k);
    }}>
      <span class="mini-icona" style=${`color:#fff;background:${m.k === 'sec' ? 'var(--tono-teal)' : 'var(--accent-fill)'}`}><${Icon} name=${m.icona} size=${18} /></span>
      <span class="row-main"><span class="row-title">${m.titolo}</span><span class="row-sub">${m.sotto}</span></span>
      ${attuale === m.k && html`<span style="color:var(--accent);display:flex" aria-label="Scelta attuale"><${Icon} name="check" size=${18} /></span>`}
    </button>`)}</div>
  </div>`, { titolo: 'Ripetizioni o secondi?' });
}

/**
 * Apre la scelta in un foglio; chiude e chiama onScegli(nome, misura).
 * Con chiedi = true, per un esercizio scelto dalla lista chiede anche ripetizioni o secondi.
 */
export function apriSceltaEsercizio({ titolo, onScegli, chiedi = false, ...resto }) {
  apriFoglio(chiudi => html`<${SceltaEsercizio} ...${resto} onScegli=${(n, misura) => {
    chiudi();
    if (misura || !chiedi) onScegli(n, misura || misuraDi(n, A.esercizi()));
    else setTimeout(() => chiediMisura(n, m => onScegli(n, m)), 200);
  }} />`, { titolo, alto: true });
}
