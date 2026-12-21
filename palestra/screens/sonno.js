// Sonno: ore dormite (scritte a mano la mattina) e grafico degli ultimi 7 giorni in Progressi.
// Apple Salute non si può leggere con l'app firmata con un account Apple gratuito, quindi le ore si segnano qui.

import { html, useState } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Card, Button, IconButton, EmptyState } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { oreDiSonno } from '../core/reminders.js';
import { fmtNum } from '../core/format.js';
import { addDaysIso, parseDay, GIORNI } from '../core/dates.js';

/** "8 h 30 min" */
export const fmtSonno = h => { const ore = Math.floor(h); const min = Math.round((h - ore) * 60); return min ? `${ore} h ${min} min` : `${ore} h`; };
const SCELTE = [7, 7.5, 8, 8.5, 9, 9.5, 10];

/** Ore che dormiresti con la sveglia e l'ora di letto scelte nelle notifiche. */
export function obiettivoSonno(imp = S.impostazioni()) {
  const z = imp.notifiche?.sonno;
  const h = z?.letto && z?.sveglia ? oreDiSonno(z.letto, z.sveglia) : 9;
  return h >= 6 && h <= 12 ? h : 9;
}

export function apriSonno(giorno) {
  apriFoglio(chiudi => html`<${SegnaSonno} giorno=${giorno} chiudi=${chiudi} />`, { titolo: 'Quanto hai dormito' });
}

function SegnaSonno({ giorno, chiudi }) {
  const prima = A.giorno(giorno).sonnoOre;
  const [h, setH] = useState(prima ?? Math.round(obiettivoSonno() * 4) / 4);
  const passo = d => { aptico(); setH(x => Math.max(0, Math.min(16, x + d))); };
  const salva = () => { aptico('successo'); A.impostaSonno(giorno, h); toast('Sonno segnato', 'moonZ'); chiudi(); };
  return html`<div class="col gap-12">
    <p class="t-sub secondary center">La notte prima di ${GIORNI[(parseDay(giorno).getDay() || 7)]} ${parseDay(giorno).getDate()}</p>
    <div class="row-flex sonno-scelta">
      <${IconButton} icon="minus" label="15 minuti in meno" onClick=${() => passo(-0.25)} />
      <div class="grow center"><span class="rounded num sonno-big">${fmtSonno(h)}</span></div>
      <${IconButton} icon="plus" label="15 minuti in più" onClick=${() => passo(0.25)} />
    </div>
    <div class="scelte" style="justify-content:center">
      ${SCELTE.map(x => html`<button type="button" class=${'scelta' + (h === x ? ' on' : '')} onClick=${() => { aptico(); setH(x); }}>${fmtNum(x)} h</button>`)}
    </div>
    <${Button} block onClick=${salva}>Salva<//>
    ${prima != null && html`<${Button} kind="plain" onClick=${() => { A.impostaSonno(giorno, null); chiudi(); }}>Togli<//>`}
  </div>`;
}

/** Riga in Oggi, solo la mattina finché non hai segnato il sonno. */
export function SonnoOggi({ oggi }) {
  const fatto = A.giorno(oggi).sonnoOre != null;
  if (fatto || new Date().getHours() >= 15) return null;
  return html`<button type="button" class="card riga-sonno mt-12" onClick=${() => { aptico(); apriSonno(oggi); }}>
    <span class="mini-icona" style="color:var(--tono-lavanda);background:color-mix(in srgb, var(--tono-lavanda) 15%, transparent)"><${Icon} name="moonZ" size=${18} /></span>
    <span class="row-main"><span class="row-title">Quanto hai dormito stanotte?</span><span class="row-sub">Un tocco per segnarlo: lo vedi nei progressi</span></span>
    <${Icon} name="chevronRight" class="chev" size=${14} />
  </button>`;
}

/** Riquadro in Progressi > Corpo: ultimi 7 giorni. */
export function SezioneSonno({ oggi }) {
  const ob = obiettivoSonno();
  const giorni = Array.from({ length: 7 }, (_, i) => addDaysIso(oggi, i - 6));
  const valori = giorni.map(g => ({ g, h: A.giorno(g).sonnoOre ?? null }));
  const segnati = valori.filter(v => v.h != null);
  const media = segnati.length ? segnati.reduce((t, v) => t + v.h, 0) / segnati.length : null;
  const max = Math.max(11, ...segnati.map(v => v.h));
  if (!segnati.length) {
    return html`
      <div class="section-title"><h2>Sonno</h2></div>
      <${Card}><${EmptyState} compatto icon="moonZ" title="Quanto dormi?"
        text="A 15 anni servono 8-10 ore: è mentre dormi che i muscoli crescono."
        action="Segna stanotte" actionIcon="plus" onAction=${() => apriSonno(oggi)} /><//>`;
  }
  return html`
    <div class="section-title"><h2>Sonno</h2></div>
    <${Card} class="sonno-card">
      <div class="card-head">
        <span class="grow">
          <span class="t-foot secondary">Media degli ultimi 7 giorni</span>
          <div class="rounded t-title1 num">${media != null ? fmtSonno(Math.round(media * 4) / 4) : '–'}</div>
        </span>
        <${Button} kind="tinted" small icon="plus" onClick=${() => apriSonno(oggi)}>Segna<//>
      </div>
      <div class="sonno-grafico" role="img" aria-label=${'Ore dormite: ' + valori.map(v => `${GIORNI[parseDay(v.g).getDay() || 7]} ${v.h != null ? fmtSonno(v.h) : 'non segnato'}`).join(', ')}>
        <i class="sonno-ob" style=${`bottom:calc(22px + ${(ob / max).toFixed(3)} * (100% - 22px))`}></i>
        ${valori.map(v => html`<button type="button" class="sonno-col" onClick=${() => apriSonno(v.g)} aria-label=${'Segna il sonno di ' + GIORNI[parseDay(v.g).getDay() || 7]}>
          <span class="sonno-barra-box">${v.h != null
            ? html`<span class=${'sonno-barra' + (v.h < 8 ? ' poco' : '')} style=${`height:${(v.h / max) * 100}%`}></span>`
            : html`<span class="sonno-vuota"></span>`}</span>
          <span class="t-cap secondary">${GIORNI[parseDay(v.g).getDay() || 7].slice(0, 1).toUpperCase()}</span>
        </button>`)}
      </div>
      <div class="ch-legenda mt-8"><span><i class="ch-chiave sonno-chiave"></i>Il tuo obiettivo: ${fmtSonno(ob)} (dalle ${S.impostazioni().notifiche.sonno.letto} alle ${S.impostazioni().notifiche.sonno.sveglia})</span></div>
      <p class="t-foot secondary mt-8">${media == null
        ? 'Segna ogni mattina quanto hai dormito. A 15 anni servono 8-10 ore: è mentre dormi che i muscoli crescono.'
        : media < 8
          ? 'Stai dormendo meno di 8 ore: prova ad andare a letto un po\' prima. I muscoli crescono mentre dormi.'
          : 'Bene: dormire abbastanza aiuta i muscoli a crescere e a recuperare.'}${' '}
        L'ora di andare a letto e il promemoria si cambiano in Altro, Notifiche.</p>
    <//>`;
}
