// Fogli "strumento": calcolo dei pesi dal massimale (1RM), "mi mancano kcal", cibi fuori casa,
// cosa cucinare in anticipo e quanto spendi per mangiare.

import { html, useState } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Button, Segmented, EmptyState } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { fmtNum, fmtInt, parseNum, plural } from '../core/format.js';
import { PASTI, nomePasto, pastoPerOra } from '../core/foods.js';
import { forzaStimata } from '../core/progression.js';
import { isoDay, addDaysIso, parseDay, formatDayShort, daysBetween } from '../core/dates.js';
import { tabellaRipetizioni, proposteMancanti, FUORI_CASA, daCucinare, riepilogoCosti, chiavePrezzo } from '../core/extra.js';

const euro = x => (x == null ? '–' : `${x.toFixed(2).replace('.', ',')} €`);
const giornoBreve = (g, oggi = isoDay()) => { const d = daysBetween(oggi, g); return d === 0 ? 'oggi' : d === 1 ? 'domani' : formatDayShort(parseDay(g)); };

/* =====================================================================
   1RM: dal peso e le ripetizioni ai pesi per ogni numero di ripetizioni
   ===================================================================== */

export function apriUnoRM({ kg = 0, reps = 0, nome = '' } = {}) {
  apriFoglio(() => html`<${UnoRM} kg0=${kg} reps0=${reps} nome=${nome} />`, { titolo: 'Massimale stimato (1RM)', alto: true });
}

function UnoRM({ kg0, reps0, nome }) {
  const [kgT, setKg] = useState(kg0 > 0 ? fmtNum(kg0) : '');
  const [repsT, setReps] = useState(reps0 > 0 ? String(reps0) : '');
  const kg = parseNum(kgT), reps = Math.round(parseNum(repsT));
  const uno = kg > 0 && reps > 0 ? forzaStimata(kg, reps) : 0;
  const tab = tabellaRipetizioni(uno);
  return html`<div class="col gap-12">
    ${nome && html`<p class="t-sub secondary" style="margin:0 4px">Dalla tua serie migliore di ${nome}. Puoi cambiare i numeri.</p>`}
    <div class="duo">
      <label class="col gap-4"><span class="field-label">Peso (kg)</span>
        <input class="field num" inputmode="decimal" value=${kgT} placeholder="60" onInput=${e => setKg(e.currentTarget.value)} /></label>
      <label class="col gap-4"><span class="field-label">Ripetizioni</span>
        <input class="field num" inputmode="numeric" value=${repsT} placeholder="8" onInput=${e => setReps(e.currentTarget.value)} /></label>
    </div>
    ${uno > 0 ? html`<div class="card center">
        <div class="t-foot secondary">Massimale stimato (1 ripetizione)</div>
        <div class="rounded t-title1 num">${fmtNum(Math.round(uno * 2) / 2)} kg</div>
        ${reps > 12 && html`<p class="t-foot secondary mt-4">Con più di 12 ripetizioni la stima è meno precisa.</p>`}
      </div>
      <div class="list">${tab.map(r => html`<div class="row">
        <span class="row-main"><span class="row-title">${plural(r.reps, 'ripetizione', 'ripetizioni')}</span><span class="row-sub">${r.perc}% del massimale</span></span>
        <span class="row-detail num"><b>${fmtNum(r.kg)} kg</b></span>
      </div>`)}</div>
      <p class="t-foot secondary" style="margin:0 4px">Pesi indicativi (formula di Epley), arrotondati a 2,5 kg. Per crescere lavora soprattutto tra 6 e 12 ripetizioni. Non serve provare il massimale vero: è rischioso e non fa crescere di più.</p>`
    : html`<p class="t-sub secondary center">Scrivi il peso e le ripetizioni di una serie fatta bene.</p>`}
  </div>`;
}

/* =====================================================================
   Mi mancano X kcal
   ===================================================================== */

export function apriMiMancano(giorno, mancano) {
  apriFoglio(chiudi => html`<${MiMancano} giorno=${giorno} mancano=${mancano} chiudi=${chiudi} />`, { titolo: `Ti mancano ${fmtInt(mancano)} kcal`, alto: true });
}

function SceltaPasto({ pasto, onPasto }) {
  return html`<div class="pasto-scelta" role="group" aria-label="Pasto">
    ${PASTI.map(p => html`<button type="button" class=${'chip-tasto' + (p.key === pasto ? ' on' : '')} aria-pressed=${p.key === pasto ? 'true' : 'false'}
      onClick=${() => { aptico(); onPasto(p.key); }}>${p.nome}</button>`)}
  </div>`;
}

const aggiungiVoce = (giorno, pasto, x, fonte) => A.aggiungiCibo(giorno, pasto, {
  nome: x.nome, descrizione: x.porzione, kcal: x.kcal, prot: x.prot, carb: x.carb, grassi: x.grassi, fonte,
});

function MiMancano({ giorno, mancano, chiudi }) {
  const [pasto, setPasto] = useState(giorno === isoDay() ? pastoPerOra() : 'notte');
  const obiettivo = Math.min(mancano, 900);
  const proposte = proposteMancanti(obiettivo);
  const aggiungi = c => {
    for (const x of c.voci) aggiungiVoce(giorno, pasto, x, 'veloce');
    aptico('successo'); chiudi();
    toast(`Aggiunto a ${nomePasto(pasto).toLowerCase()}: ${fmtInt(c.kcal)} kcal`, 'checkCircle');
  };
  return html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">${mancano > 900
      ? `Ti mancano tante calorie: queste idee ne coprono circa ${fmtInt(obiettivo)} in un colpo, il resto con i pasti normali.`
      : 'Tre modi veloci per arrivare all\'obiettivo, senza cucinare quasi niente.'} Tocca "Aggiungi" quando l'hai mangiato.</p>
    <${SceltaPasto} pasto=${pasto} onPasto=${setPasto} />
    ${proposte.map((c, i) => html`<div class="card proposta">
      <div class="row-title">${i === 0 ? 'La più semplice' : i === 1 ? 'Alternativa' : 'Altra idea'}</div>
      <ul class="proposta-voci">${c.voci.map(x => html`<li><b>${x.nome}</b><span class="t-foot secondary">${x.porzione} · ${fmtInt(x.kcal)} kcal</span></li>`)}</ul>
      <div class="proposta-piede">
        <span class="t-foot secondary num">${fmtInt(c.kcal)} kcal · ${fmtInt(c.prot)} g proteine</span>
        <${Button} kind="tinted" small icon="plus" onClick=${() => aggiungi(c)}>Aggiungi<//>
      </div>
    </div>`)}
  </div>`;
}

/* =====================================================================
   Cibi fuori casa
   ===================================================================== */

export function apriFuoriCasa(giorno, pasto = null) {
  apriFoglio(() => html`<${FuoriCasa} giorno=${giorno} pasto0=${pasto} />`, { titolo: 'Mangio fuori', alto: true });
}

function FuoriCasa({ giorno, pasto0 }) {
  const [pasto, setPasto] = useState(pasto0 || (giorno === isoDay() ? pastoPerOra() : 'pranzo'));
  const [cat, setCat] = useState(0);
  const [aggiunti, setAggiunti] = useState({});
  const aggiungi = x => {
    aggiungiVoce(giorno, pasto, x, 'fuoricasa');
    aptico('successo');
    setAggiunti(a => ({ ...a, [x.nome]: (a[x.nome] || 0) + 1 }));
    toast(`${x.nome}: aggiunto a ${nomePasto(pasto).toLowerCase()}`, 'checkCircle');
  };
  const c = FUORI_CASA[cat];
  return html`<div class="col gap-12">
    <${SceltaPasto} pasto=${pasto} onPasto=${setPasto} />
    <div class="fc-categorie" role="tablist">${FUORI_CASA.map((x, i) => html`<button type="button" role="tab" aria-selected=${i === cat ? 'true' : 'false'}
      class=${'chip-tasto' + (i === cat ? ' on' : '')} onClick=${() => { aptico(); setCat(i); }}>${x.categoria}</button>`)}</div>
    <div class="list">${c.voci.map(x => html`<div class="row">
      <span class="row-main"><span class="row-title">${x.nome}</span>
        <span class="row-sub num">${x.porzione} · ${fmtInt(x.kcal)} kcal · ${fmtInt(x.prot)} g proteine</span></span>
      <button type="button" class=${'fc-piu' + (aggiunti[x.nome] ? ' fatto' : '')} aria-label=${`Aggiungi ${x.nome}`} onClick=${() => aggiungi(x)}>
        ${aggiunti[x.nome] ? html`<span class="num">${aggiunti[x.nome]}</span>` : html`<${Icon} name="plus" size=${16} />`}
      </button>
    </div>`)}</div>
    <p class="t-foot secondary" style="margin:0 4px">Valori indicativi a porzione: cambiano un po' da posto a posto, ma vanno bene per non perdere il conto.</p>
  </div>`;
}

/* =====================================================================
   Cucinare in anticipo
   ===================================================================== */

export function apriCucina() {
  apriFoglio(() => html`<${Cucina} />`, { titolo: 'Cucina in anticipo', alto: true });
}

function Cucina() {
  const oggi = isoDay();
  const r = daCucinare(S.lista('cibo'), A.ricette(), oggi, 7);
  if (!r.ricette.length && !r.cuocere.length) {
    return html`<${EmptyState} icon="calendar" title="Niente da preparare"
      text="Pianifica i pasti dei prossimi giorni (nel diario del cibo, con la freccia a destra o Pianifica domani): qui vedi cosa cucinare in una volta, per esempio la domenica." />`;
  }
  return html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">Dai pasti pianificati nei prossimi 7 giorni. Cucinando tutto in una volta, durante la settimana ti basta scaldare.</p>
    ${r.ricette.length > 0 && html`<div class="section-label">Ricette da preparare</div>
      <div class="list">${r.ricette.map(x => html`<div class="row">
        <span class="row-main"><span class="row-title">${x.nome}</span><span class="row-sub">Per ${x.giorni.sort().map(g => giornoBreve(g, oggi)).join(', ')}</span></span>
        <span class="row-detail num"><b>${plural(x.porzioni, 'porzione', 'porzioni')}</b></span>
      </div>`)}</div>`}
    ${r.cuocere.length > 0 && html`<div class="section-label">Da cuocere (in tutto)</div>
      <div class="list">${r.cuocere.map(x => html`<div class="row">
        <span class="row-main"><span class="row-title">${x.nome}</span><span class="row-sub">Per ${x.giorni.map(g => giornoBreve(g, oggi)).join(', ')}</span></span>
        ${x.quantita ? html`<span class="row-detail num"><b>${fmtNum(Math.round(x.quantita))} ${x.unita}</b></span>` : null}
      </div>`)}</div>`}
    <div class="card">
      <div class="row-title">Come conservare</div>
      <ul class="cucina-consigli t-foot secondary">
        <li>Carne, pesce, riso e pasta cotti: in frigo, in contenitori chiusi, per 3 giorni al massimo.</li>
        <li>Per i giorni dopo il terzo: congela le porzioni subito dopo averle cotte e fatte raffreddare.</li>
        <li>Il riso cotto va messo in frigo entro un'ora, e si scalda bene fino a che è caldissimo.</li>
        <li>Le quantità sono da crude: il riso e la pasta raddoppiano di peso cuocendo.</li>
      </ul>
    </div>
  </div>`;
}

/* =====================================================================
   Quanto spendi
   ===================================================================== */

export function apriCosti() {
  apriFoglio(() => html`<${Costi} />`, { titolo: 'Quanto spendi', alto: true });
}

function prezziSalvati() {
  const out = {};
  for (const p of S.lista('prezzo')) out[p.id] = { euro: +p.euro, grammi: p.grammi > 0 ? +p.grammi : null };
  return out;
}

function Costi() {
  const oggi = isoDay();
  const [, setVer] = useState(0);
  const [apri, setApri] = useState(null);
  const prezzi = prezziSalvati();
  const r = riepilogoCosti(S.lista('cibo'), prezzi, oggi, 7);
  if (!r.alimenti.length) {
    return html`<${EmptyState} icon="bag" title="Nessun cibo negli ultimi 7 giorni" text="Quando segni quello che mangi, qui puoi scrivere i prezzi e vedere quanto spendi." />`;
  }
  const classifica = r.alimenti.filter(a => a.euroPer10gProt != null && a.prot >= 5).sort((a, b) => a.euroPer10gProt - b.euroPer10gProt).slice(0, 5);
  return html`<div class="col gap-12">
    <div class="card costi-top">
      <div>
        <div class="t-foot secondary">Spesa media al giorno</div>
        <div class="rounded t-title1 num">${euro(r.perGiorno)}</div>
      </div>
      <div class="t-foot secondary">${r.coperti
        ? `Calcolata su ${plural(r.coperti, 'cibo', 'cibi')} di ${r.totali}: aggiungi altri prezzi per un conto più preciso.`
        : 'Scrivi il prezzo di quello che mangi più spesso (in basso): il conto parte da lì.'}</div>
    </div>
    ${classifica.length > 0 && html`<div class="section-label">Proteine che costano meno</div>
      <div class="list">${classifica.map((a, i) => html`<div class="row">
        <span class="costi-pos num">${i + 1}</span>
        <span class="row-main"><span class="row-title">${a.nome}</span></span>
        <span class="row-detail num">${euro(a.euroPer10gProt)} ogni 10 g</span>
      </div>`)}</div>`}
    <div class="section-label">Prezzi (ultimi 7 giorni)</div>
    <div class="list">${r.alimenti.map(a => html`<div key=${a.chiave}>
      <button type="button" class="row" onClick=${() => { aptico(); setApri(apri === a.chiave ? null : a.chiave); }}>
        <span class="row-main"><span class="row-title">${a.nome}</span>
          <span class="row-sub">${plural(a.volte, 'volta', 'volte')}${a.costo > 0 ? ` · ${euro(a.costo)} in tutto` : ''}</span></span>
        <span class="row-detail">${a.prezzo ? (a.prezzo.grammi ? `${euro(a.prezzo.euro)} / ${fmtNum(a.prezzo.grammi)} g` : `${euro(a.prezzo.euro)} a porzione`) : 'Scrivi prezzo'}</span>
      </button>
      ${apri === a.chiave && html`<${FormPrezzo} a=${a} onFatto=${() => { setApri(null); setVer(v => v + 1); }} />`}
    </div>`)}</div>
    <p class="t-foot secondary" style="margin:0 4px">Scrivi il prezzo della confezione e quanti grammi contiene (per esempio 6,90 € per 1000 g di petto di pollo). Per le cose senza grammi, il prezzo è a porzione.</p>
  </div>`;
}

function FormPrezzo({ a, onFatto }) {
  const [e, setE] = useState(a.prezzo ? fmtNum(a.prezzo.euro) : '');
  const [g, setG] = useState(a.prezzo?.grammi ? String(a.prezzo.grammi) : a.conQuantita ? '1000' : '');
  const salva = () => {
    const eu = parseNum(e);
    if (!(eu >= 0) || e === '') { toast('Scrivi il prezzo', 'info'); return; }
    const gr = parseNum(g);
    S.salva('prezzo', a.chiave, { nome: a.nome, euro: Math.round(eu * 100) / 100, grammi: gr > 0 ? Math.round(gr) : null });
    aptico('successo'); onFatto();
  };
  return html`<div class="prezzo-form">
    <label class="col gap-4"><span class="field-label">Prezzo (€)</span>
      <input class="field num" inputmode="decimal" value=${e} placeholder="6,90" onInput=${x => setE(x.currentTarget.value)} /></label>
    <label class="col gap-4"><span class="field-label">${a.conQuantita ? 'Per grammi' : 'Grammi (vuoto = a porzione)'}</span>
      <input class="field num" inputmode="numeric" value=${g} placeholder="1000" onInput=${x => setG(x.currentTarget.value)} /></label>
    <div class="duo">
      ${a.prezzo ? html`<${Button} kind="secondary" onClick=${() => { S.elimina('prezzo', a.chiave); onFatto(); }}>Togli<//>` : html`<span></span>`}
      <${Button} onClick=${salva}>Salva<//>
    </div>
  </div>`;
}
