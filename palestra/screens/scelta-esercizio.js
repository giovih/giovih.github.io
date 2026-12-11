// Scelta di un esercizio: tutti quelli del catalogo e quelli creati da te, con ricerca, più "Crea un esercizio".
// La usano l'allenamento (aggiungi, sostituisci) e l'editor delle schede.

import { html, useState } from '../lib/preact.js';
import * as A from '../data/actions.js';
import { Button, EmptyState } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { ATTREZZI, CATALOGO, GRUPPI } from '../core/scheda.js';
import { normalizza } from '../core/foods.js';

/** Tutti gli esercizi: catalogo + creati da te (senza doppioni). */
export function tuttiEsercizi() {
  const pers = A.esercizi().filter(p => p?.nome && !CATALOGO.some(c => c.nome === p.nome));
  return [...CATALOGO, ...pers.map(e => ({ nome: e.nome, gruppo: e.gruppo, eq: e.eq, mio: true }))];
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
  const scegli = nome => { aptico('successo'); onScegli(nome); };

  const riga = e => html`<button type="button" class="row" onClick=${() => scegli(e.nome)}>
    <span class="row-main"><span class="row-title">${e.nome}</span>
      <span class="row-sub">${ATTREZZI[e.eq]?.nome || ''}${f ? ' · ' + (GRUPPI[e.gruppo] || '') : ''}${e.mio ? ' · creato da te' : ''}</span></span>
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
      <div class="row-flex mt-8">
        <${Button} kind="secondary" onClick=${() => setNuovo(null)}>Indietro<//>
        <${Button} class="grow" disabled=${!nuovo.nome.trim()} onClick=${() => { const n = A.creaEsercizio(nuovo.nome, nuovo.gruppo, nuovo.eq); if (n) scegli(n); }}>Crea e usa<//>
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
    <${Button} kind="tinted" block icon="plus" onClick=${() => setNuovo({ nome: q.trim(), gruppo: gruppo || 'petto', eq: 'mac' })}>Crea un esercizio<//>
  </div>`;
}

/** Apre la scelta in un foglio; chiude e chiama onScegli(nome). */
export function apriSceltaEsercizio({ titolo, onScegli, ...resto }) {
  apriFoglio(chiudi => html`<${SceltaEsercizio} ...${resto} onScegli=${n => { chiudi(); onScegli(n); }} />`, { titolo, alto: true });
}
