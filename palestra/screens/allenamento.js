// Allenamento a tutto schermo: serie da spuntare, tastierino, timer di recupero, sostituzioni, riepilogo.
// Tutto si può cambiare mentre ti alleni: esercizi (aggiungi, togli, sostituisci, sposta), serie e anche la scheda.

import { html, useState, useEffect, useRef } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import * as R from '../data/rest.js';
import { Button, IconButton, Chip, Toggle, StatTile } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, apriMenu, toast } from '../ui/overlay.js';
import { aptico, suonoFine, schermoAcceso } from '../ui/haptics.js';
import { Tastierino, apriTastierino, chiudiTastierino, testoCampo, ascoltaTastierino } from '../ui/keypad.js';
import { useOra, coloreTono, NomeEx, apriTecnica, haTecnica, Pallino, LegendaOrdine } from './comuni.js';
import { TECNICA } from '../core/tecnica.js';
import { fmtNum, fmtDuration, fmtRest, fmtSetsReps, fmtInt, fmtMinutes, nomeMisura } from '../core/format.js';
import { bloccoVoce, scambiabili, ATTREZZI, REGOLE, simili, ordineSchede, schedeArchivio, TEMPI_RECUPERO, durataStimata, compagnoSuperserie, inSuperserie, misuraVoce } from '../core/scheda.js';
import { statistiche } from '../core/progression.js';
import { SceltaEsercizio, apriSceltaEsercizio, tuttiEsercizi } from './scelta-esercizio.js';
import { festeggia } from '../ui/festa.js';
import { apriDischi, impDischi, testoDischi, DisegnoBilanciere } from './dischi.js';
import { calcolaDischi } from '../core/dischi.js';

const PASSO_KG = { bil: 2.5, man: 1, mac: 2.5, cav: 2.5, cl: 1.25 };
const ICONA_TIPO = { rampa: 'arrowUpRight', sali: 'arrowUpRight', aggiungi: 'plus', ripeti: 'sync', fermo: 'sync', scarico: 'moonZ', primo: 'sparkles' };

/* =====================================================================
   Riga di una serie
   ===================================================================== */

export function SetRow({ numero, prec, kg, reps, kgSugg, repsSugg, fatto, focus, attuale, onKg, onReps, onCheck, onPrec, etichetta, unitaKg, misura = 'reps' }) {
  return html`<div class=${'set-row' + (fatto ? ' done' : attuale ? ' attuale' : '')} role="group" aria-label=${etichetta}>
    <span class="sr-num" aria-hidden="true">${numero}</span>
    ${prec && onPrec
      ? html`<button type="button" class="sr-prev ellipsis" onClick=${onPrec} aria-label=${`Ultima volta ${prec}. Tocca per usare gli stessi valori`}>${prec}</button>`
      : html`<span class="sr-prev ellipsis" aria-label=${prec ? `Ultima volta ${prec}` : 'Nessun dato precedente'}>${prec || '–'}</span>`}
    <button type="button" class=${'sr-field' + (kgSugg ? ' sugg' : '') + (focus === 'kg' ? ' focus' : '')} onClick=${onKg}
      aria-label=${`${unitaKg}: ${kg ?? 'vuoto'}`}>${kg ?? '–'}</button>
    <button type="button" class=${'sr-field' + (repsSugg ? ' sugg' : '') + (focus === 'reps' ? ' focus' : '')} onClick=${onReps}
      aria-label=${`${misura === 'sec' ? 'Secondi' : 'Ripetizioni'}: ${reps ?? 'vuoto'}`}>${reps ?? '–'}${misura === 'sec' && reps != null ? html`<small class="sr-unita">s</small>` : null}</button>
    <button type="button" class="sr-check" onClick=${onCheck} aria-pressed=${fatto ? 'true' : 'false'}
      aria-label=${fatto ? `Serie ${numero} completata, tocca per annullare` : `Completa la serie ${numero}`}>
      <${Icon} name="checkBold" />
    </button>
  </div>`;
}

/* =====================================================================
   Card di un esercizio
   ===================================================================== */

function EsercizioCard({ s, v, vi, sedute, settDrop, campo, onCampo }) {
  const misura = misuraVoce(v);
  const sec = misura === 'sec';
  const prec = A.voltaPrima(sedute, s, v.ex, misura);
  const prossimaDaFare = v.sets.findIndex(x => !x.fatto);
  const A_ = ATTREZZI[v.eq] || ATTREZZI.mac;
  const conSucc = inSuperserie(s.voci, vi, 1);
  const conPrec = inSuperserie(s.voci, vi, -1);
  const partner = conSucc ? s.voci[vi + 1] : conPrec ? s.voci[vi - 1] : null;
  const compagno = compagnoSuperserie(s.voci, vi);
  // L'interruttore sta sul primo esercizio della coppia.
  const mostraSS = compagno > vi;
  const btnMenu = useRef(null);
  const finito = v.sets.length > 0 && v.sets.every(x => x.fatto);

  const menu = () => apriMenu(btnMenu.current, [
    ...(v.sets.every(x => x.fatto) ? [] : [{ label: 'Sostituisci esercizio', icona: 'swap', azione: () => apriSostituzione(s, vi) }]),
    { label: v.nota ? 'Modifica nota' : 'Aggiungi nota', icona: 'pencil', azione: () => apriNota(s, vi) },
    { label: 'Tempo di recupero', icona: 'timer', azione: () => apriRecupero(s.id, v.ex, A.recuperoSecondi(v)) },
    { label: 'Aggiungi serie', icona: 'plus', azione: () => A.aggiungiSerie(s.id, vi) },
    ...(v.sets.length > 1 && !v.sets.at(-1).fatto ? [{ label: 'Togli l\'ultima serie', icona: 'minus', azione: () => A.rimuoviSerie(s.id, vi) }] : []),
    '-',
    ...(vi > 0 ? [{ label: 'Sposta su', icona: 'chevronUp', azione: () => sposta(-1) }] : []),
    ...(vi < s.voci.length - 1 ? [{ label: 'Sposta giù', icona: 'chevronDown', azione: () => sposta(1) }] : []),
    { label: 'Aggiungi un esercizio dopo', icona: 'plus', azione: () => apriAggiungi(s, vi) },
    '-',
    { label: 'Regole di esecuzione', icona: 'info', azione: apriRegole },
    { label: 'Togli esercizio', icona: 'trash', pericolo: true, azione: () => togliEsercizio(s, vi) },
  ]);
  const sposta = d => { chiudiTastierino(); aptico(); A.spostaEsercizio(s.id, vi, d); setTimeout(() => document.getElementById('ex-' + (vi + d))?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); };

  const apriCampo = (si, tipo) => onCampo(vi, si, tipo);

  return html`<article class=${'ex-card tono-' + s.tono + (conSucc ? ' paired-top' : '') + (conPrec ? ' paired-bottom' : '') + (finito ? ' finito' : '')}
    id=${'ex-' + vi} aria-label=${v.ex}>
    ${conPrec && html`<div class="ss-link"><${Icon} name="link" size=${14} />Subito dopo ${partner.ex}</div>`}
    <div class="ex-head">
      <div class="ex-name grow"><${Pallino} b=${bloccoVoce(s, v)} /><${NomeEx} nome=${v.ex} />${finito && html`<span class="ex-ok" role="img" aria-label="Completato"><${Icon} name="checkBold" size=${12} /></span>`}</div>
      <button type="button" ref=${btnMenu} class="icon-btn plain" style="color:var(--label-2)" onClick=${() => { aptico(); menu(); }} aria-label=${'Altre azioni per ' + v.ex}>
        <${Icon} name="ellipsisCircle" size=${24} />
      </button>
    </div>
    <div class="ex-meta">
      <b class="num">${fmtSetsReps(v.sets.length, v.min, v.max, misura)}</b>
      ${conSucc ? html`<span>senza pausa</span>` : html`<button type="button" class="ex-rec" onClick=${() => { chiudiTastierino(); aptico(); apriRecupero(s.id, v.ex, A.recuperoSecondi(v)); }}
        aria-label=${`Recupero ${fmtRest(v.recMin, v.recMax)}: cambialo`}><${Icon} name="timer" size=${13} />${fmtRest(v.recMin, v.recMax)}</button>`}
      ${!v.sets.some(x => x.fatto) && html`<button type="button" class="ex-rec" onClick=${() => { chiudiTastierino(); aptico(); apriSostituzione(s, vi); }}
        aria-label=${`${v.ex} è occupato: scegli un esercizio simile`}><${Icon} name="swap" size=${13} />Occupato?</button>`}
      ${v.eq === 'cl' && !sec && html`<${Chip}>kg di zavorra<//>`}
      ${conSucc && html`<${Chip} tono=${s.tono} icon="link">Superserie<//>`}
    </div>
    ${haTecnica(v.ex) && html`<button type="button" class="ex-note ex-come" onClick=${() => { chiudiTastierino(); aptico(); apriTecnica(v.ex); }}
      aria-label=${`${TECNICA[v.ex].breve} Tocca per vedere come si fa`}><span class="grow">${TECNICA[v.ex].breve}</span><b class="accent">Come si fa</b></button>`}
    ${v.msg && html`<div class="ex-hint"><${Icon} name=${ICONA_TIPO[v.tipo] || 'sparkles'} /><span>${v.msg}</span></div>`}
    ${prec?.nota && html`<div class="ex-note"><b>Nota dell'ultima volta:</b> ${prec.nota}</div>`}
    ${v.nota && html`<div class="ex-note">${v.nota}</div>`}
    <div class="sets-head" aria-hidden="true"><span>Serie</span><span>Prima</span><span>${v.eq === 'man' ? 'kg/man.' : v.eq === 'cl' ? '+kg' : 'kg'}</span><span>${nomeMisura(misura, true)}</span><span></span></div>
    ${v.sets.map((x, si) => {
      const val = A.valoriSerie(v, si);
      const p = prec?.sets[si];
      const chiaveKg = `${vi}-${si}-kg`, chiaveReps = `${vi}-${si}-reps`;
      const tKg = testoCampo(chiaveKg), tReps = testoCampo(chiaveReps);
      const drop = settDrop && v.drop && si === v.sets.length - 1 && !s.scarico;
      return html`
        <${SetRow} numero=${si + 1}
          prec=${p ? (sec ? `${p.kg > 0 ? fmtNum(p.kg) + ' × ' : ''}${p.reps} s` : `${fmtNum(p.kg)} × ${p.reps}`) : null}
          misura=${misura}
          kg=${tKg != null ? (tKg || '0') : val.kg == null ? null : fmtNum(val.kg)}
          reps=${tReps != null ? (tReps || '0') : val.reps}
          kgSugg=${tKg == null && val.kgSuggerito && !x.fatto} repsSugg=${tReps == null && val.repsSuggerito && !x.fatto}
          fatto=${x.fatto} attuale=${si === prossimaDaFare}
          focus=${campo === chiaveKg ? 'kg' : campo === chiaveReps ? 'reps' : null}
          unitaKg=${A_.peso}
          etichetta=${`Serie ${si + 1} di ${v.ex}`}
          onKg=${() => apriCampo(si, 'kg')} onReps=${() => apriCampo(si, 'reps')}
          onCheck=${() => onCampo(vi, si, 'check')}
          onPrec=${p && !x.fatto ? () => { aptico(); A.aggiornaSerie(s.id, vi, si, { kg: p.kg, reps: p.reps }); } : null} />
        ${drop && html`<div class="sr-drop-row"><${Icon} name="flame" size=${14} />Drop set: a cedimento, poi ${val.kg ? fmtNum(Math.round(val.kg * 0.75 * 2) / 2) + ' kg' : '-25%'} e di nuovo a cedimento. Segna solo la serie normale.</div>`}`;
    })}
    ${v.eq === 'bil' && !sec && (() => {
      const si = prossimaDaFare >= 0 ? prossimaDaFare : v.sets.length - 1;
      const t = testoCampo(`${vi}-${si}-kg`);
      const kg = t != null ? parseFloat(String(t).replace(',', '.')) : A.valoriSerie(v, si).kg;
      const id = impDischi();
      const r = kg > 0 ? calcolaDischi(kg, id.bilanciere, id.disponibili) : null;
      return html`<button type="button" class="dischi-riga" onClick=${() => { chiudiTastierino(); aptico(); apriDischi(kg); }}
        aria-label=${r && !r.sotto ? `Dischi per ${fmtNum(kg)} kg: per lato ${testoDischi(r.perLato)}. Apri il calcolatore` : 'Apri il calcolatore dei dischi'}>
        ${r && !r.sotto
          ? html`<${DisegnoBilanciere} perLato=${r.perLato} piccolo />
            <span class="grow"><span class="t-caption secondary">Per ${fmtNum(kg)} kg, per lato</span><b>${testoDischi(r.perLato)}${r.esatto ? '' : ' (circa)'}</b></span>`
          : html`<${Icon} name="dumbbell" size=${18} /><span class="grow"><b>Calcola i dischi</b></span>`}
        <${Icon} name="chevronRight" size=${14} class="chev" />
      </button>`;
    })()}
    ${sec && prossimaDaFare >= 0 && html`<div class="mt-8"><${Button} kind="tinted" small block icon="stopwatch"
      onClick=${() => { chiudiTastierino(); apriCronometro({ v, si: prossimaDaFare, obiettivo: A.valoriSerie(v, prossimaDaFare).reps || v.min,
        onFatto: secondi => { A.aggiornaSerie(s.id, vi, prossimaDaFare, { reps: secondi }); onCampo(vi, prossimaDaFare, 'check'); } }); }}>
      Cronometro · serie ${prossimaDaFare + 1}<//></div>`}
    ${mostraSS && html`<div class="clean-row">
      <span>In superserie con ${s.voci[compagno].ex}</span>
      <${Toggle} small checked=${!v.ssNo} label="Superserie" onChange=${on => { aptico(); A.impostaSuperserie(s.id, vi, on); toast(on ? 'Superserie attiva' : 'Fai un esercizio alla volta'); }} />
    </div>`}
    <div class="clean-row">
      <span>Tecnica pulita in tutte le serie</span>
      <${Toggle} small checked=${v.pulita !== false} label="Tecnica pulita" onChange=${on => A.impostaPulita(s.id, vi, on)} />
    </div>
  </article>`;
}

/* =====================================================================
   Fogli: sostituzione, nota, regole, conferme
   ===================================================================== */

function apriSostituzione(s, vi) {
  apriFoglio(chiudi => html`<${Sostituzione} sessione=${s.id} vi=${vi} chiudi=${chiudi} />`, { titolo: 'Attrezzo occupato?', alto: true });
}

function Sostituzione({ sessione, vi, chiudi }) {
  const s = S.leggi('sessione', sessione);
  const v = s?.voci[vi];
  const [anche, setAnche] = useState(false);
  if (!v) return null;
  const gruppo = v.gruppo || tuttiEsercizi().find(e => e.nome === v.ex)?.gruppo || null;
  const scegli = nome => { A.sostituisciEsercizio(sessione, vi, nome, anche); chiudi(); toast(`${nome} al posto di ${v.ex}`, 'swap'); };
  // prima possibilità: fare adesso un altro esercizio dello stesso colore e tornare dopo su questo
  const b = bloccoVoce(s, v), altri = v.sets.some(x => x.fatto) ? [] : scambiabili(s, vi);
  const ordine = b && html`<div>
    <div class="section-label">Fai prima un altro</div>
    ${altri.length ? html`<div class="list">${altri.map(j => html`<button type="button" class="row" key=${j} onClick=${() => {
        aptico('successo'); chiudi(); A.anticipaEsercizio(sessione, j, vi); toast(`Ora: ${s.voci[j].ex.replace(/ \(.*/, '')}`, 'swap');
      }}><${Pallino} b=${b} /><span class="row-main"><span class="row-title"><${NomeEx} nome=${s.voci[j].ex} /></span></span>
        <${Icon} name="chevronRight" class="chev" size=${14} /></button>`)}</div>
      <p class="section-foot">Hanno lo stesso colore di ${v.ex}: cambia solo l'ordine di oggi, le serie restano.</p>`
      : html`<p class="section-foot">${b.fisso ? `${v.ex} va fatto in questo punto: aspetta, oppure sostituiscilo qui sotto.`
        : 'Non ci sono altri esercizi di questo colore da scambiare: aspetta, oppure sostituiscilo qui sotto.'}</p>`}
    <div class="section-label mt-16">Oppure sostituiscilo</div></div>`;
  const sopra = s.codice ? html`${ordine}<div class="list">
      <label class="row">
        <span class="row-main"><span class="row-title">Cambia anche nella scheda</span><span class="row-sub">Di solito spento: vale solo per questo allenamento</span></span>
        <${Toggle} checked=${anche} onChange=${setAnche} label="Cambia anche nella scheda" />
      </label>
    </div>` : null;
  return html`<${SceltaEsercizio} gruppo=${gruppo} consigliati=${simili(v.ex)} titoloConsigliati=${'Simili a ' + v.ex}
    escludi=${[v.ex]} sopra=${sopra} onScegli=${scegli} />`;
}

/** Aggiunge un esercizio (in fondo, o subito dopo quello in posizione "dopo"). */
function apriAggiungi(s, dopo = null) {
  chiudiTastierino();
  apriSceltaEsercizio({
    titolo: 'Aggiungi esercizio',
    gruppo: dopo != null ? s.voci[dopo]?.gruppo : null,
    chiedi: true, // ripetizioni o secondi?
    onScegli: (nome, misura) => {
      A.aggiungiEsercizio(s.id, nome, dopo, misura);
      toast(`${nome} aggiunto`, 'plus');
      const pos = dopo == null ? s.voci.length : dopo + 1;
      setTimeout(() => document.getElementById('ex-' + pos)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
    },
  });
}

function togliEsercizio(s, vi) {
  const v = s.voci[vi];
  const fatte = v.sets.filter(x => x.fatto).length;
  const via = () => { chiudiTastierino(); aptico(); A.rimuoviEsercizio(s.id, vi); toast(`${v.ex} tolto`, 'trash'); };
  if (!fatte) return via();
  conferma({ titolo: `Togliere ${v.ex}?`, testo: `Hai già fatto ${fatte} serie: verranno cancellate da questo allenamento.`,
    ok: 'Togli esercizio', okKind: 'danger', annulla: 'Tienilo', onOk: via });
}

/** Cambia la scheda dell'allenamento in corso. */
function apriCambiaScheda(s) {
  chiudiTastierino();
  const imp = S.impostazioni();
  const fatte = s.voci.some(v => v.sets.some(x => x.fatto));
  const vai = (cod, chiudi) => {
    aptico('successo'); chiudi(); A.cambiaScheda(s.id, cod);
    toast(cod ? `Ora: ${imp.schede[cod].nome}` : 'Allenamento libero: aggiungi gli esercizi', 'swap');
  };
  apriFoglio(chiudi => html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">${fatte
      ? 'Le serie che hai già fatto restano; gli esercizi non iniziati vengono sostituiti da quelli della scheda scelta.'
      : 'Gli esercizi di oggi vengono sostituiti da quelli della scheda scelta.'}</p>
    <div class="list">
      ${[...ordineSchede(imp), ...schedeArchivio(imp)].map(cod => {
        const sc = imp.schede[cod];
        const attuale = cod === s.codice;
        return html`<button type="button" class=${'row' + (sc.archivio ? ' archivio' : '')} disabled=${attuale} onClick=${() => vai(cod, chiudi)}>
          <span class="pallino-tono" style=${`--tono:${coloreTono(sc.tono)}`}></span>
          <span class="row-main"><span class="row-title">${sc.nome}</span><span class="row-sub">${sc.sotto} · ${sc.righe.length} esercizi · ${durataStimata(sc)} min${attuale ? ' · quella di adesso' : ''}</span></span>
          ${!attuale && html`<${Icon} name="chevronRight" class="chev" size=${14} />`}
        </button>`;
      })}
      <button type="button" class="row" disabled=${!s.codice} onClick=${() => vai(null, chiudi)}>
        <span class="pallino-tono" style="--tono:var(--label-3)"></span>
        <span class="row-main"><span class="row-title">Allenamento libero</span><span class="row-sub">Parti da vuoto e scegli tu gli esercizi${!s.codice ? ' · quello di adesso' : ''}</span></span>
      </button>
    </div>
  </div>`, { titolo: 'Cambia scheda', alto: true });
}

/** Salva un allenamento finito come nuova scheda (nome scelto da te). */
export function apriSalvaScheda(sessione, onFatto) {
  let nome = sessione.libero ? '' : `${sessione.nome} (mia)`;
  apriFoglio(chiudi => html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">Gli esercizi di oggi diventano una scheda tua, con le stesse serie. La trovi in Cambia scheda e in Altro, Scheda e calendario.</p>
    <label class="field-label" for="nome-scheda">Nome della scheda</label>
    <input id="nome-scheda" class="field" maxlength="40" placeholder="Es. Petto e braccia" value=${nome}
      onInput=${e => { nome = e.currentTarget.value; }} ref=${el => el && !el.dataset.f && (el.dataset.f = 1, setTimeout(() => el.focus(), 350))} />
    <${Button} block onClick=${() => {
      if (!nome.trim()) { toast('Scrivi un nome', 'info'); return; }
      const cod = A.salvaComeScheda(sessione.id, nome);
      if (!cod) { toast('Non ci sono esercizi da salvare', 'info'); return; }
      aptico('successo'); chiudi(); toast('Scheda salvata', 'checkCircle'); onFatto?.(cod);
    }}>Salva scheda<//>
  </div>`, { titolo: 'Salva come scheda' });
}

function apriNota(s, vi) {
  let testo = s.voci[vi].nota || '';
  apriFoglio(chiudi => html`<div class="col gap-12">
    <textarea class="field" rows="4" placeholder="Es. sedile alla tacca 4, presa stretta" onInput=${e => { testo = e.currentTarget.value; }}
      ref=${el => el && !el.dataset.f && (el.dataset.f = 1, setTimeout(() => el.focus(), 350))}>${testo}</textarea>
    <${Button} block onClick=${() => { A.impostaNota(s.id, vi, testo.trim()); chiudi(); }}>Salva nota<//>
  </div>`, { titolo: s.voci[vi].ex });
}

export function apriRegole() {
  apriFoglio(() => html`<div class="col gap-12">
    ${REGOLE.map(r => html`<div class="regola">
      <span class="co-icon"><${Icon} name=${r.icona} /></span>
      <div><div class="t-headline">${r.titolo}</div><p class="t-sub secondary mt-4">${r.testo}</p></div>
    </div>`)}
  </div>`, { titolo: 'Regole di esecuzione' });
}

/** Accende o spegne il rientro graduale mentre ti alleni: le serie ancora da fare cambiano subito. */
function cambiaRientro(si) {
  chiudiTastierino();
  aptico('successo');
  A.impostaRientro(si);
  toast(!si ? 'Pesi pieni: rientro graduale spento' : A.statoRientro().pausa ? 'Rientro graduale acceso' : 'Acceso, ma non risulta una pausa: pesi pieni', 'dumbbell');
}

function conferma({ titolo, testo, ok, okKind = 'primary', annulla = 'Continua allenamento', onOk }) {
  apriFoglio(chiudi => html`<div class="conferma">
    <div class="t-title3 center">${titolo}</div>
    ${testo && html`<p class="t-sub secondary center mt-8">${testo}</p>`}
    <div class="col gap-8 mt-24">
      <${Button} kind=${okKind} block onClick=${() => { chiudi(); onOk(); }}>${ok}<//>
      <${Button} kind="secondary" block onClick=${chiudi}>${annulla}<//>
    </div>
  </div>`, { destra: null });
}

/* =====================================================================
   Barra del recupero
   ===================================================================== */

/** Foglio per scegliere il recupero di un esercizio (dall'esercizio o dal timer in corso). */
function apriRecupero(sessioneId, ex, attuale, dalTimer = false) {
  apriFoglio(chiudi => html`<${SceltaRecupero} sessioneId=${sessioneId} ex=${ex} attuale=${attuale} dalTimer=${dalTimer} chiudi=${chiudi} />`,
    { titolo: 'Tempo di recupero' });
}

function SceltaRecupero({ sessioneId, ex, attuale, dalTimer, chiudi }) {
  const [sec, setSec] = useState(Math.max(15, Math.round((+attuale || 90) / 5) * 5));
  const salva = v => {
    const x = A.impostaRecupero(sessioneId, ex, v);
    if (!x) return;
    const st = R.statoRecupero();
    if (st.fine && st.ex === ex) R.imposta(x); // il timer che sta andando prende subito il tempo nuovo
    aptico('successo'); chiudi();
    toast(`Recupero di ${ex}: ${fmtRest(x, x)}`, 'timer');
  };
  const soloAdesso = () => { R.imposta(sec); aptico('successo'); chiudi(); toast(`Solo questa pausa: ${fmtRest(sec, sec)}`, 'timer'); };
  return html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">${ex}. ${dalTimer ? 'Scegli se cambiare solo questa pausa o salvare il tempo per questo esercizio.' : 'Vale da adesso e resta salvato per le volte dopo, in tutte le schede.'}</p>
    <div class="rec-stepper card">
      <button type="button" class="icon-btn" onClick=${() => { aptico(); setSec(x => Math.max(15, x - 15)); }} aria-label="Togli 15 secondi"><${Icon} name="minus" /></button>
      <div class="grow center"><div class="t-title1 num">${fmtDuration(sec)}</div><div class="t-cap secondary">minuti : secondi</div></div>
      <button type="button" class="icon-btn" onClick=${() => { aptico(); setSec(x => Math.min(600, x + 15)); }} aria-label="Aggiungi 15 secondi"><${Icon} name="plus" /></button>
    </div>
    <div class="rec-griglia">
      ${TEMPI_RECUPERO.map(t => html`<button type="button" class=${'scelta' + (t === sec ? ' on' : '')} onClick=${() => { aptico(); setSec(t); }}>${fmtRest(t, t)}</button>`)}
    </div>
    ${dalTimer && html`<${Button} block onClick=${soloAdesso}>Solo questa pausa<//>`}
    <${Button} kind=${dalTimer ? 'secondary' : 'primary'} block onClick=${() => salva(sec)}>${dalTimer ? 'Salva per questo esercizio' : 'Salva'}<//>
  </div>`;
}

function BarraRecupero({ sessioneId }) {
  const [st, setSt] = useState(R.statoRecupero());
  const [finito, setFinito] = useState(false);
  useEffect(() => R.ascolta(setSt), []);
  const attivo = !!st.fine && (!st.sessione || st.sessione === sessioneId);
  const ora = useOra(250, attivo || finito);
  const rest = R.rimanente(ora);

  useEffect(() => {
    if (attivo && rest <= 0) {
      R.concluso(!document.hidden);
      if (!document.hidden) {
        suonoFine();
        aptico('successo');
        setFinito(true);
        setTimeout(() => setFinito(false), 2600);
      }
    }
  }, [attivo, rest]);

  const on = (attivo && rest > 0) || finito;
  const quota = attivo && st.totale ? Math.max(0, Math.min(1, rest / st.totale)) : 0;
  return html`<div class=${'rest-bar' + (on ? ' on' : '')} role="timer" aria-live="off" aria-hidden=${on ? null : 'true'}>
    ${finito ? html`
      <div class="grow"><div class="rb-label">Recupero finito</div><div class="t-headline">Via con la prossima serie</div></div>
      <${Icon} name="checkCircle" size=${30} class="accent" />`
    : html`
      <div class="grow" style="min-width:0">
        <div class="rb-label"><b>Recupero</b>${st.prossimo ? ` · poi ${st.prossimo}` : ''}</div>
        <button type="button" class="rb-time" onClick=${() => { aptico(); if (st.ex) apriRecupero(st.sessione, st.ex, st.totale, true); }}
          aria-label=${`Recupero: mancano ${rest} secondi. Tocca per scegliere il tempo`}>${fmtDuration(rest)}</button>
      </div>
      <button type="button" class="rb-btn" onClick=${() => { aptico(); R.aggiungi(-15); }} aria-label="Togli 15 secondi solo a questa pausa">−15</button>
      <button type="button" class="rb-btn" onClick=${() => { aptico(); R.aggiungi(15); }} aria-label="Aggiungi 15 secondi solo a questa pausa">+15</button>
      <button type="button" class="rb-btn skip" onClick=${() => { aptico(); R.salta(); }}>Salta</button>
      <span class="rb-line" style=${`transform:scaleX(${quota})`}></span>`}
  </div>`;
}

/* =====================================================================
   Cronometro per gli esercizi a tempo (plank, appeso alla sbarra…)
   ===================================================================== */

function apriCronometro({ v, si, obiettivo, onFatto }) {
  apriFoglio(chiudi => html`<${Cronometro} v=${v} si=${si} obiettivo=${obiettivo}
    onFatto=${sec => { chiudi(); onFatto(sec); }} onAnnulla=${chiudi} />`, { titolo: `${v.ex} · serie ${si + 1}` });
}

function Cronometro({ obiettivo, onFatto, onAnnulla }) {
  const [stato, setStato] = useState('pronto'); // pronto | conto | via | pausa
  const [ms, setMs] = useState(0);
  const inizio = useRef(0);
  const accumulato = useRef(0);
  const avvisato = useRef(false);
  const preparazione = 3;
  const [conta, setConta] = useState(preparazione);

  // conto alla rovescia di 3 secondi per mettersi in posizione
  useEffect(() => {
    if (stato !== 'conto') return;
    if (conta <= 0) { aptico('successo'); inizio.current = performance.now(); setStato('via'); return; }
    aptico();
    const t = setTimeout(() => setConta(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [stato, conta]);

  useEffect(() => {
    if (stato !== 'via') return;
    schermoAcceso(true);
    let raf;
    const giro = () => {
      const tot = accumulato.current + performance.now() - inizio.current;
      setMs(tot);
      if (!avvisato.current && tot >= obiettivo * 1000) { avvisato.current = true; aptico('successo'); suonoFine(); }
      raf = requestAnimationFrame(giro);
    };
    raf = requestAnimationFrame(giro);
    return () => cancelAnimationFrame(raf);
  }, [stato]);

  const pausa = () => { accumulato.current += performance.now() - inizio.current; setStato('pausa'); aptico(); };
  const riprendi = () => { inizio.current = performance.now(); setStato('via'); aptico(); };
  const secondi = Math.floor(ms / 1000);
  const resto = Math.max(0, obiettivo - secondi);
  const oltre = secondi > obiettivo;
  const frazione = Math.min(1, ms / (obiettivo * 1000));
  const R = 88, C = 2 * Math.PI * R;
  const fatto = () => { aptico('successo'); onFatto(Math.max(1, secondi)); };

  return html`<div class="crono">
    <div class="crono-cerchio">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r=${R} class="crono-base" />
        <circle cx="100" cy="100" r=${R} class=${'crono-avanz' + (oltre ? ' oltre' : '')}
          stroke-dasharray=${C} stroke-dashoffset=${C * (1 - frazione)} transform="rotate(-90 100 100)" />
      </svg>
      <div class="crono-testo" role="timer" aria-live="off">
        ${stato === 'conto'
          ? html`<b class="num">${conta}</b><small>mettiti in posizione</small>`
          : html`<b class="num">${oltre ? '+' + (secondi - obiettivo) : stato === 'pronto' ? obiettivo : resto}</b>
            <small>${stato === 'pronto' ? 'secondi da tenere' : oltre ? 'oltre l\'obiettivo' : `fatti ${secondi} di ${obiettivo}`}</small>`}
      </div>
    </div>
    <div class="col gap-8 mt-16">
      ${stato === 'pronto' && html`<${Button} block icon="play" onClick=${() => { aptico(); setConta(preparazione); setStato('conto'); }}>Via<//>`}
      ${stato === 'conto' && html`<${Button} kind="secondary" block onClick=${() => setStato('pronto')}>Annulla<//>`}
      ${stato === 'via' && html`<${Button} block icon="checkBold" onClick=${() => { pausa(); fatto(); }}>Fatto: ${secondi} s<//>
        <${Button} kind="secondary" block onClick=${pausa}>Pausa<//>`}
      ${stato === 'pausa' && html`<${Button} block icon="checkBold" onClick=${fatto}>Segna ${secondi} s<//>
        <${Button} kind="secondary" block icon="play" onClick=${riprendi}>Riprendi<//>`}
      ${(stato === 'pronto' || stato === 'pausa') && html`<${Button} kind="plain" block onClick=${onAnnulla}>Chiudi senza segnare<//>`}
    </div>
  </div>`;
}

/* =====================================================================
   Riepilogo
   ===================================================================== */

/** "Nuovo record: Panca piana 50 kg × 8" (o il massimale stimato, o le ripetizioni a corpo libero). */
export function testoRecord(r) {
  const u = r.misura === 'sec' ? ' s' : '';
  if (r.tipo === 'reps') return r.misura === 'sec' ? `Nuovo record: ${r.ex}, ${r.reps} secondi` : `Nuovo record: ${r.ex}, ${r.reps} ripetizioni`;
  if (r.tipo === 'forza') return `Nuovo record: ${r.ex}, 1RM stimato ${fmtNum(r.e1rm)} kg`;
  return `Nuovo record: ${r.ex}, ${fmtNum(r.kg)} kg × ${r.reps}${u}`;
}
const dettaglioRecord = x => x.tipo === 'reps' ? (x.misura === 'sec' ? `${x.reps} secondi` : `${x.reps} ripetizioni`)
  : x.tipo === 'forza' ? `${fmtNum(x.kg)} kg × ${x.reps} · 1RM ${fmtNum(x.e1rm)}` : `${fmtNum(x.kg)} kg × ${x.reps}${x.misura === 'sec' ? ' s' : ''}`;

/** Apre il riepilogo di un allenamento già finito (dalla scheda Oggi). */
export function apriRiepilogo(sessione) {
  const r = A.riepilogo(sessione);
  apriFoglio(chiudi => html`<${Riepilogo} r=${r} onFatto=${chiudi} />`, { alto: true, titolo: 'Riepilogo' });
}

function Riepilogo({ r, onFatto, conIntestazione }) {
  const s = r.sessione;
  const [salvata, setSalvata] = useState(false);
  return html`<div class="riepilogo">
    ${conIntestazione && html`<div class="rp-top">
      <div class="rp-check pop"><${Icon} name="checkBold" size=${36} /></div>
      <div class="t-title1 center">Allenamento completato</div>
      <div class="t-sub secondary center">${s.nome} · ${fmtMinutes(r.stat.durata)}</div>
    </div>`}
    <div class="rp-stat">
      <div class="card"><${StatTile} label="Durata" icon="clock" value=${fmtDuration(r.stat.durata)} /></div>
      <div class="card"><${StatTile} label="Serie" icon="dumbbell" value=${r.stat.serie} /></div>
      <div class="card"><${StatTile} label="Volume" icon="chart" value=${fmtInt(r.stat.volume)} unit="kg" /></div>
      <div class="card"><${StatTile} label="Record" icon="trophy" value=${r.record.length} /></div>
    </div>
    ${r.record.length > 0 && html`<div class="section-label">Nuovi record</div>
      <div class="list">${r.record.map(x => html`<div class="row has-icon">
        <span class="row-icon" style="--tile:var(--tono-ambra)"><${Icon} name="trophy" /></span>
        <span class="row-main"><span class="row-title">${x.ex}</span><span class="row-sub">${x.tipo === 'peso' ? 'Record di peso' : x.tipo === 'forza' ? 'Record di forza (1RM stimato)' : x.misura === 'sec' ? 'Record di tempo' : 'Record di ripetizioni'}</span></span>
        <span class="row-detail num">${dettaglioRecord(x)}</span>
      </div>`)}</div>`}
    <div class="section-label">Rispetto alla volta prima e prossima volta</div>
    <div class="list">${r.prossima.map(p => html`<div class="row rp-esercizio">
      <span class="row-main">
        <span class="row-title">${p.ex}</span>
        ${p.confronto && html`<span class="row-sub num">${p.confronto.testo}</span>`}
        <span class=${'rp-consiglio' + (p.tipo === 'sali' ? ' sali' : '')}>
          ${p.tipo === 'sali' && html`<${Icon} name="arrowUp" size=${12} />`}${p.msg}
        </span>
      </span>
      <span class="prossima-val num">${p.kg != null ? `${fmtNum(p.kg)} kg` : ''}<small>${p.reps.every(x => x === p.reps[0]) ? `${p.reps.length} × ${p.reps[0]}` : p.reps.join('/')}${p.misura === 'sec' ? ' s' : ''}</small></span>
    </div>`)}</div>
    ${conIntestazione && s.libero && html`<div class="mt-24">${salvata
      ? html`<div class="callout"><span class="co-icon"><${Icon} name="checkCircle" /></span><span class="grow"><span class="co-text">Salvata come scheda: la trovi in Cambia scheda.</span></span></div>`
      : html`<${Button} kind="tinted" block icon="list" onClick=${() => apriSalvaScheda(s, () => setSalvata(true))}>Salva come nuova scheda<//>`}</div>`}
    <div class=${conIntestazione && s.libero ? 'mt-12' : 'mt-24'}><${Button} block onClick=${onFatto}>Fatto<//></div>
  </div>`;
}

/* =====================================================================
   Schermata dell'allenamento
   ===================================================================== */

export function Allenamento({ aperto, sessione, onChiudi }) {
  const [on, setOn] = useState(false);
  const [riep, setRiep] = useState(null);
  const [campo, setCampo] = useState(null);
  const corpo = useRef(null);
  const ora = useOra(1000, aperto && !!sessione);
  useEffect(() => ascoltaTastierino(st => setCampo(st?.chiave || null)), []);

  const visibile = aperto && (!!sessione || !!riep);
  useEffect(() => {
    if (visibile) requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    else setOn(false);
  }, [visibile]);
  useEffect(() => { schermoAcceso(aperto && !!sessione); }, [aperto, !!sessione]);
  useEffect(() => { if (!aperto) chiudiTastierino(); }, [aperto]);
  // se l'allenamento è stato chiuso altrove (es. da un altro dispositivo) chiudo la schermata
  useEffect(() => { if (aperto && !sessione && !riep) onChiudi(); }, [aperto, sessione, riep]);

  const s = sessione;
  const sedute = A.sessioni();

  const vaiAlCampo = (vi, si, tipo) => {
    const v = S.leggi('sessione', s.id)?.voci[vi];
    if (!v) return;
    if (tipo === 'check') {
      chiudiTastierino();
      const r = A.spuntaSerie(s.id, vi, si);
      if (r.serveKg) { aptico(); toast('Scrivi prima i kg della serie', 'info'); vaiAlCampo(vi, si, 'kg'); return; }
      if (r.fatto) {
        aptico('successo');
        const rec = A.recordSerie(s.id, vi, si);
        if (rec) setTimeout(() => festeggia('Nuovo record', `${rec.ex} · ${dettaglioRecord(rec)}`), 300);
        if (r.recupero) R.avvia(r.recupero, r.prossimo, s.id, r.ex);
        else if (r.prossimo) { R.salta(); toast(`Subito: ${r.prossimo}`, 'link'); }
      } else aptico();
      return;
    }
    const val = A.valoriSerie(v, si);
    const avanti = () => {
      if (tipo === 'kg') return vaiAlCampo(vi, si, 'reps');
      // dalle ripetizioni: completo la serie e passo alla successiva
      const fatto = S.leggi('sessione', s.id)?.voci[vi]?.sets[si]?.fatto;
      if (!fatto) vaiAlCampo(vi, si, 'check');
      else chiudiTastierino();
    };
    apriTastierino({
      chiave: `${vi}-${si}-${tipo}`,
      titolo: html`<b>${v.ex}</b> · serie ${si + 1} · ${tipo === 'kg' ? (ATTREZZI[v.eq]?.peso || 'kg') : nomeMisura(misuraVoce(v))}`,
      valore: tipo === 'kg' ? val.kg : val.reps,
      decimali: tipo === 'kg',
      passo: tipo === 'kg' ? (PASSO_KG[v.eq] || 2.5) : misuraVoce(v) === 'sec' ? 5 : 1,
      etichettaAvanti: tipo === 'kg' ? 'Avanti' : (v.sets[si].fatto ? 'Fine' : 'Completa'),
      onCambia: n => A.aggiornaSerie(s.id, vi, si, tipo === 'kg' ? { kg: n } : { reps: n == null ? null : Math.round(n) }),
      onAvanti: avanti,
    });
    // porto la riga in vista sopra il tastierino
    setTimeout(() => document.getElementById('ex-' + vi)?.querySelectorAll('.set-row')[si]?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  };

  const fine = () => {
    const st = statistiche(s);
    if (!st.serie) {
      conferma({ titolo: 'Nessuna serie completata', testo: 'Se chiudi ora l\'allenamento non viene salvato.', ok: 'Elimina allenamento', okKind: 'danger',
        onOk: () => { R.salta(); A.annullaAllenamento(s.id); onChiudi(); } });
      return;
    }
    conferma({
      titolo: 'Terminare l\'allenamento?',
      testo: st.serie < st.totali ? `Hai completato ${st.serie} serie su ${st.totali}. Quelle non spuntate non vengono salvate.` : 'Ottimo lavoro: tutte le serie completate.',
      ok: 'Termina e salva',
      onOk: () => {
        R.salta();
        chiudiTastierino();
        const r = A.terminaAllenamento(s.id);
        if (r) { aptico('successo'); setRiep(r); corpo.current?.scrollTo({ top: 0 }); } else onChiudi();
      },
    });
  };

  const menuTesta = e => apriMenu(e.currentTarget, [
    { label: 'Aggiungi esercizio', icona: 'plus', azione: () => apriAggiungi(s) },
    { label: 'Cambia scheda', icona: 'swap', azione: () => apriCambiaScheda(s) },
    { label: S.impostazioni().rientro ? 'Spegni rientro graduale' : 'Accendi rientro graduale', icona: 'gauge', azione: () => cambiaRientro(!S.impostazioni().rientro) },
    { label: 'Regole di esecuzione', icona: 'info', azione: apriRegole },
    '-',
    { label: 'Annulla allenamento', icona: 'trash', pericolo: true, azione: () => conferma({
      titolo: 'Annullare l\'allenamento?', testo: 'Le serie di oggi verranno cancellate.', ok: 'Annulla allenamento', okKind: 'danger', annulla: 'Continua',
      onOk: () => { R.salta(); A.annullaAllenamento(s.id); onChiudi(); } }) },
  ]);

  // ----- riepilogo dopo la fine
  if (riep) {
    return html`<div class=${'workout' + (on ? ' on' : '')} role="dialog" aria-label="Riepilogo allenamento">
      <div class="workout-body" ref=${corpo}><div class="inner" style="padding-top:calc(var(--safe-top) + 12px)">
        <${Riepilogo} r=${riep} conIntestazione onFatto=${() => { setRiep(null); onChiudi(); }} />
      </div></div>
    </div>`;
  }

  if (!s) return html`<div class="workout" aria-hidden="true"></div>`;

  const st = statistiche(s);
  const durata = (ora - new Date(s.data)) / 1000;
  const sc = S.impostazioni().schede[s.codice];

  return html`<div class=${'workout' + (on ? ' on' : '') + (campo ? ' con-tastierino' : '')} role="dialog" aria-label=${'Allenamento ' + s.nome}>
    <header class="workout-head">
      <div class="wh-row">
        <${IconButton} icon="chevronDown" label="Riduci" onClick=${onChiudi} class="plain" />
        <div class="wh-title">
          <b>${s.nome}</b>
          <span>${fmtDuration(durata)} · ${st.serie}/${st.totali} serie</span>
        </div>
        <${IconButton} icon="ellipsisCircle" label="Altre azioni" onClick=${menuTesta} class="plain" />
        <${Button} kind="tinted" small onClick=${fine}>Fine<//>
      </div>
      <div class="wh-progress"><i style=${`transform:translateX(${(st.totali ? st.serie / st.totali : 0) * 100 - 100}%)`}></i></div>
    </header>
    <div class="workout-body" ref=${corpo}>
      <div class="inner">
        <div class="wo-chips">
          <${Chip} tono=${s.tono}>${sc?.sotto || (s.libero ? 'Scegli tu gli esercizi' : s.nome)}<//>
          <${Chip}>Settimana ${s.settimana} · ciclo ${s.ciclo}/8<//>
          ${s.scarico && html`<${Chip} kind="warning" icon="moonZ">Scarico: metà serie, -10%<//>`}
        </div>
        ${s.voci.some(v => v.tipo === 'rampa') && html`<div class="card tappa-acqua" style="margin:0 0 12px">
          <span class="tappa-testo"><span class="t-headline">Rientro graduale</span><span class="t-foot secondary">Pesi ridotti dopo la pausa</span></span>
          <${Button} kind="tinted" small onClick=${() => cambiaRientro(false)}>Disattiva<//>
        </div>`}
        <button type="button" class="riscaldamento" onClick=${apriRegole}>
          <span class="co-icon"><${Icon} name="flame" /></span>
          <span class="grow"><b>Riscaldamento</b><span class="secondary"> · 5 min leggeri + 2 serie progressive</span></span>
          <${Icon} name="chevronRight" size=${14} class="chev" />
        </button>
        ${s.voci.some(v => bloccoVoce(s, v)) && html`<${LegendaOrdine} fissi=${s.voci.some(v => bloccoVoce(s, v)?.fisso)} />`}
        ${s.voci.map((v, vi) => html`<${EsercizioCard} key=${vi + v.ex} s=${s} v=${v} vi=${vi} sedute=${sedute}
          settDrop=${s.ciclo >= 5 && s.ciclo < 8} campo=${campo} onCampo=${vaiAlCampo} />`)}
        ${!s.voci.length && html`<div class="card center mt-16" style="padding:24px 16px">
          <div class="t-headline">Nessun esercizio</div>
          <p class="t-sub secondary mt-4">Aggiungi gli esercizi che vuoi fare, nell'ordine che preferisci. Alla fine puoi salvarlo come scheda.</p>
        </div>`}
        <div class="col gap-8 mt-16">
          <${Button} kind="tinted" block icon="plus" onClick=${() => apriAggiungi(s)}>Aggiungi esercizio<//>
          <${Button} kind="secondary" block icon="swap" onClick=${() => apriCambiaScheda(s)}>Cambia scheda<//>
        </div>
        <div class="mt-24"><${Button} block icon="check" onClick=${fine}>Fine allenamento<//></div>
        <div class="center mt-8"><${Button} kind="plain" onClick=${e => menuTesta(e)}>Altre azioni<//></div>
      </div>
    </div>
    <${BarraRecupero} sessioneId=${s.id} />
    <${Tastierino} />
  </div>`;
}
