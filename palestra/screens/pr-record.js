// Progressi → Allenamenti → Record personali: per ogni esercizio la serie migliore (kg × ripetizioni),
// il massimale stimato (1RM) e il massimo di ripetizioni. Calcolati da tutto lo storico, compresi i carichi di Hevy.

import { html, useState } from '../lib/preact.js';
import * as A from '../data/actions.js';
import { EmptyState } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio } from '../ui/overlay.js';
import { GRUPPI, gruppoDi } from '../core/scheda.js';
import { recordPersonali } from '../core/progression.js';
import { fmtNum, plural } from '../core/format.js';
import { formatDayShort, parseDay, isoDay } from '../core/dates.js';
import { normalizza } from '../core/foods.js';

const quando = iso => formatDayShort(parseDay(isoDay(new Date(iso))));

/** Riga da mettere in Progressi → Allenamenti. */
export function RigaRecord() {
  const n = recordPersonali(A.sessioni()).size;
  return html`<button type="button" class="card riga-record" onClick=${apriRecord}>
    <span class="rr-icona"><${Icon} name="trophy" size=${20} /></span>
    <span class="row-main"><span class="row-title">Record personali</span>
      <span class="row-sub">${n ? `${plural(n, 'esercizio', 'esercizi')}: peso migliore e 1RM stimato` : 'Compaiono dopo il primo allenamento'}</span></span>
    <${Icon} name="chevronRight" class="chev" size=${14} />
  </button>`;
}

export function apriRecord() {
  apriFoglio(() => html`<${PaginaRecord} />`, { titolo: 'Record personali', alto: true });
}

function PaginaRecord() {
  const [q, setQ] = useState('');
  const pers = A.esercizi();
  const tutti = [...recordPersonali(A.sessioni()).values()];
  const f = normalizza(q);
  const vis = tutti.filter(r => !f || normalizza(r.ex).includes(f));
  const gruppi = [...Object.keys(GRUPPI), null].map(g => ({
    g, titolo: g ? GRUPPI[g] : 'Altri esercizi',
    righe: vis.filter(r => (gruppoDi(r.ex, pers) || null) === g || (g === null && !GRUPPI[gruppoDi(r.ex, pers)]))
      .sort((a, b) => (b.forza?.e1rm || 0) - (a.forza?.e1rm || 0)),
  })).filter(x => x.righe.length);
  if (!tutti.length) return html`<${EmptyState} icon="trophy" title="Ancora nessun record" text="Finisci un allenamento: qui trovi il massimo di ogni esercizio." />`;
  return html`<div class="pagina-record">
    <label class="search"><${Icon} name="search" /><input type="search" placeholder="Cerca esercizio" value=${q}
      onInput=${e => setQ(e.currentTarget.value)} aria-label="Cerca esercizio" /></label>
    <p class="t-foot secondary mt-8">1RM stimato: il peso che potresti alzare per una ripetizione, calcolato dalle tue serie (formula di Epley). È solo una stima: non serve provarlo.</p>
    ${gruppi.map(x => html`
      <div class="section-label">${x.titolo}</div>
      <div class="list">${x.righe.map(r => html`<${RigaEsercizio} key=${r.ex} r=${r} />`)}</div>`)}
    ${!vis.length && html`<${EmptyState} icon="search" title="Nessun esercizio" text="Prova con un altro nome." />`}
  </div>`;
}

function RigaEsercizio({ r }) {
  const corpoLibero = r.peso.kg === 0;
  const sec = r.misura === 'sec';
  const u = sec ? ' s' : '';
  return html`<div class="row record-riga">
    <span class="row-main">
      <span class="row-title">${r.ex}</span>
      <span class="row-sub num">${corpoLibero
        ? `${sec ? `Massimo ${r.reps.reps} secondi` : `Massimo ${r.reps.reps} ripetizioni`} · ${quando(r.reps.data)}`
        : `Migliore ${fmtNum(r.peso.kg)} kg × ${r.peso.reps}${u} · ${quando(r.peso.data)}`}</span>
      ${!corpoLibero && r.reps.reps > r.peso.reps && html`<span class="row-sub num">${sec ? 'Più tempo' : 'Più ripetizioni'}: ${fmtNum(r.reps.kg)} kg × ${r.reps.reps}${u}</span>`}
    </span>
    ${!corpoLibero && r.forza && html`<span class="record-1rm num"><b>${fmtNum(Math.round(r.forza.e1rm * 2) / 2)}</b><small>kg 1RM</small></span>`}
  </div>`;
}
