// "La mia dieta": tutto il piano in un foglio. Oggi (pasti in ordine con le dosi), settimana (pranzi e cene), regole.

import { html, useState, useEffect, useRef } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Button, Segmented, IconButton } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { PASTI, PRESET, presetDi } from '../core/foods.js';
import { orariPasti } from '../core/reminders.js';
import { sedutaInPalestra } from '../core/settings.js';
import { fmtInt, fmtNum } from '../core/format.js';
import { isoDay, parseDay, weekdayIt, timeToMinutes, GIORNI, cap } from '../core/dates.js';

const adesso = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/** Il prossimo pasto di oggi non ancora segnato: vale fino a 90 minuti dopo il suo orario. */
export function prossimoPasto(ora = adesso()) {
  const oggi = isoDay();
  const orari = orariPasti(S.impostazioni(), oggi);
  const fatti = new Set(A.cibiDelGiorno(oggi).map(c => c.pasto));
  const p = PASTI.find(x => !fatti.has(x.key) && timeToMinutes(orari[x.key]) + 90 >= ora);
  return p ? { ...p, ora: orari[p.key], scelte: presetDi(p.key, weekdayIt(parseDay(oggi))) } : null;
}

export function apriDieta(tab = 'oggi') {
  apriFoglio(chiudi => html`<${Dieta} iniziale=${tab} chiudi=${chiudi} />`, { titolo: 'La mia dieta', alto: true });
}

function Dieta({ iniziale, chiudi }) {
  const [tab, setTab] = useState(iniziale);
  return html`<div class="col gap-12 dieta">
    <${Segmented} label="Parte della dieta" value=${tab} onChange=${setTab}
      options=${[{ value: 'oggi', label: 'Oggi' }, { value: 'settimana', label: 'Settimana' }, { value: 'regole', label: 'Regole' }]} />
    ${tab === 'oggi' ? html`<${Oggi} />` : tab === 'settimana' ? html`<${Settimana} chiudi=${chiudi} />` : html`<${Regole} />`}
  </div>`;
}

/** Un pasto con le dosi complete. onPiu = lo segna nel diario di oggi. */
function Piatto({ p, prima, fatto, onPiu }) {
  return html`<div class="row">
    <span class="row-main"><span class="row-title">${p.nome}</span>
      <span class="row-sub dieta-dosi">${prima ? `${prima} · ` : ''}${p.descrizione}</span>
      <span class="row-sub num">${fmtInt(p.kcal)} kcal · ${fmtNum(p.prot)} g proteine</span></span>
    ${onPiu && (fatto ? html`<span class="ex-ok" role="img" aria-label="Già nel diario"><${Icon} name="checkBold" size=${12} /></span>`
      : html`<${IconButton} icon="plus" label=${`Segna ${p.nome} nel diario di oggi`} onClick=${onPiu} />`)}
  </div>`;
}

function Oggi() {
  const [, rifai] = useState(0);
  const oggi = isoDay(), gs = weekdayIt(parseDay(oggi)), imp = S.impostazioni();
  const orari = orariPasti(imp, oggi);
  const [prossimo] = useState(() => prossimoPasto()?.key);
  const rif = useRef(null);
  useEffect(() => { const t = setTimeout(() => rif.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 350); return () => clearTimeout(t); }, []);
  const cibi = A.cibiDelGiorno(oggi);
  const segna = p => { aptico('successo'); A.aggiungiCibo(oggi, p.pasto, p); toast(`Segnato nel diario: ${fmtInt(p.kcal)} kcal`, 'checkCircle'); rifai(x => x + 1); };
  const piatto = p => html`<${Piatto} key=${p.id} p=${p} fatto=${cibi.some(c => c.pasto === p.pasto && c.rif === p.id)} onPiu=${() => segna(p)} />`;
  const palestra = !!sedutaInPalestra(imp, gs);
  return html`
    <p class="t-sub secondary" style="margin:0 4px">${cap(GIORNI[gs])}${palestra ? ', giorno di palestra' : ', niente palestra'}. Pesi a crudo. Con il + lo segni nel diario.</p>
    ${PASTI.map(m => {
      const scelte = presetDi(m.key, gs), fisso = !!scelte[0]?.giorno;
      return html`<section key=${m.key} class="dieta-pasto" ref=${m.key === prossimo ? rif : null}>
        <div class="dieta-testa"><h3>${m.nome}</h3><span class="num secondary">${orari[m.key]}</span>${m.key === prossimo && html`<span class="tag-piano">Prossimo</span>`}</div>
        <div class="list">${(fisso ? scelte.slice(0, 1) : scelte).map(piatto)}</div>
        ${fisso ? html`<details class="altri-pasti"><summary>Non c'è? Scegli un'altra ${m.key === 'cena' ? 'cena' : 'idea per pranzo'}</summary>
            <div class="list">${scelte.slice(1).map(piatto)}</div></details>`
          : html`<p class="section-foot">Scegline uno.</p>`}
      </section>`;
    })}`;
}

function Settimana({ chiudi }) {
  const oggi = weekdayIt(parseDay(isoDay()));
  const giorni = [0, 1, 2, 3, 4, 5, 6].map(i => (oggi - 1 + i) % 7 + 1);
  return html`
    <p class="t-sub secondary" style="margin:0 4px">Pranzi e cene, pesi a crudo. Mostrala a chi fa la spesa.</p>
    ${giorni.map(g => html`<section key=${g}>
      <div class="dieta-testa"><h3>${cap(GIORNI[g])}</h3>${g === oggi && html`<span class="tag-piano">Oggi</span>`}</div>
      <div class="list">${PRESET.filter(p => p.giorno === g).map(p => html`<${Piatto} key=${p.id} p=${p} prima=${p.pasto === 'pranzo' ? 'Pranzo' : 'Cena'} />`)}</div>
    </section>`)}
    <${Button} block icon="calendar" onClick=${() => {
      const n = A.pianificaMenu(); aptico('successo'); chiudi();
      toast(n ? `${n} pasti in programma: la spesa è pronta` : 'Pranzi e cene sono già in programma', 'calendar');
    }}>Metti in programma i prossimi 7 giorni<//>
    <p class="t-foot secondary center">I pasti che hai già pianificato restano. Gli ingredienti finiscono nella lista della spesa.</p>`;
}

const Punti = ({ titolo, voci }) => html`<section><div class="dieta-testa"><h3>${titolo}</h3></div>
  <div class="card"><ul class="dieta-punti">${voci.map(v => html`<li>${v}</li>`)}</ul></div></section>`;

function Regole() {
  const o = S.impostazioni().obiettivi;
  return html`
    <${Punti} titolo="Ogni giorno" voci=${[
      `${fmtInt(o.kcalMin)}-${fmtInt(o.kcalMax)} kcal, anche quando riposi.`,
      `Almeno ${o.proteine} g di proteine. Con questi pasti le polveri non servono.`,
      'Acqua: 2 litri, più mezzo litro in palestra.',
    ]} />
    <${Punti} titolo="Scambi alla pari" voci=${[
      '100 g di pasta = 100 g di riso = 130 g di pane = 450 g di patate.',
      '100 g di pollo = 110 g di manzo magro = 140 g di merluzzo.',
      'Le verdure cambiale come vuoi. Pesi sempre a crudo.',
    ]} />
    <${Punti} titolo="Se il tempo è poco" voci=${[
      'Meno di un\'ora tra scuola e palestra: prima un panino col tacchino e una banana, il resto del pranzo subito dopo.',
      'Hai saltato un pasto: non raddoppiare quello dopo, aggiungi uno spuntino.',
    ]} />
    <${Punti} titolo="Il peso" voci=${[
      'Pesati una volta a settimana, al mattino, a digiuno.',
      'Deve salire di 0,25-0,35 kg a settimana.',
      'Fermo da 2 settimane: aggiungi 200 kcal al giorno, bastano 300 ml di latte intero.',
      'Più di 0,5 kg a settimana per 3 settimane: togli 200 kcal.',
    ]} />
    <${Punti} titolo="Recupero" voci=${[
      'Dormi 8-10 ore. Telefono lontano dal letto mezz\'ora prima.',
      'Niente energy drink e pre-workout: ti tolgono il sonno.',
      'Martedì e domenica cammina 20-30 minuti e basta.',
      'Perdi ripetizioni per 2 sedute di fila, ti svegli stanco da giorni, non hai fame o un\'articolazione fa male da fermo? Se ne hai due insieme: 3 giorni senza pesi, più cibo e più sonno. Se un dolore resta, vai dal medico.',
    ]} />
    <p class="t-foot secondary center">Calorie e proteine sono stime: cambiano un po' da una marca all'altra.</p>`;
}
