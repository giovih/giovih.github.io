// Altro → Scheda e calendario, editor di una scheda, orari della palestra.
// Le modifiche valgono dal prossimo allenamento: lo storico resta com'è.

import { html, useState } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { List, SectionLabel, SectionFoot, Button, Chip, RigaScelta, RigaNumero, RigaInterruttore, RigaOra, EmptyState, Segmented } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { coloreTono, apriTecnica, haTecnica, Pallino, LegendaOrdine } from './comuni.js';
import { bloccoDi, varianteAttiva, inVariante, calendarioVariante, SCHEDE, CALENDARIO_BASE, CALENDARIO_ALT, GRUPPI, rigaNuova, misuraVoce, misuraDi, durataStimata, gruppoDi, ordineSchede, schedeArchivio, SEDUTE_ATTIVE, sistemaSuperserie, recuperoDi, TEMPI_RECUPERO } from '../core/scheda.js';
import { SceltaEsercizio, SceltaMisura, chiediMisura } from './scelta-esercizio.js';
import { fmtRest, fmtSetsReps } from '../core/format.js';
import { GIORNI, cap, parseDay, formatDayShort, isoDay, mondayOf } from '../core/dates.js';
import { sedutaDelGiorno } from '../core/settings.js';

const uguali = (a, b) => [1, 2, 3, 4, 5, 6, 7].every(d => (a[d] || null) === (b[d] || null));

/* =====================================================================
   Scheda e calendario
   ===================================================================== */

function testoRientro() {
  const { acceso, pausa } = A.statoRientro();
  if (!acceso) return 'Spento: parti dall\'ultimo peso usato, +1 ripetizione ogni volta. Al massimo in tutte le serie sali di peso.';
  return pausa ? `Acceso: ${pausa.pausa} giorni di pausa, sei alla settimana ${pausa.n} di 3 (70%, 85-90%, 100%).`
    : 'Acceso, ma non risulta una pausa di almeno 14 giorni: i pesi sono pieni.';
}

export function PaginaSchede({ apri }) {
  const imp = S.impostazioni();
  const opzioni = [
    ...ordineSchede(imp).filter(c => c !== 'F').map(c => ({ value: c, label: imp.schede[c].nome })),
    ...schedeArchivio(imp).map(c => ({ value: c, label: `${imp.schede[c].nome} (archivio)` })),
    { value: 'riposo', label: 'Riposo' },
  ];
  const imposta = (d, v) => S.salvaImpostazioni(i => { i.calendario[d] = v === 'riposo' ? null : v; return i; });
  const preset = cal => { aptico('successo'); S.salvaImpostazioni(i => ({ ...i, calendario: { ...cal } })); };
  const inizio = parseDay(imp.inizioProgramma);
  const variante = varianteAttiva(imp.calendario);
  const calBase = calendarioVariante(CALENDARIO_BASE, variante || 'A'), calAlt = calendarioVariante(CALENDARIO_ALT, variante || 'A');
  const base = uguali(imp.calendario, calBase), alt = uguali(imp.calendario, calAlt);
  const conteggio = {};
  for (let d = 1; d <= 7; d++) if (imp.calendario[d]) conteggio[imp.calendario[d]] = (conteggio[imp.calendario[d]] || 0) + 1;
  const mancanti = SEDUTE_ATTIVE.map(c => inVariante(c, variante || 'A')).filter(c => !conteggio[c]).map(c => imp.schede[c].nome);
  const doppie = Object.entries(conteggio).filter(([, n]) => n > 1).map(([c]) => imp.schede[c]?.nome).filter(Boolean);

  return html`
    <${SectionLabel}>Quale scheda<//>
    <div class="card" style="padding:12px 14px"><${Segmented} label="Quale scheda" value=${variante}
      options=${[{ value: 'A', label: 'Scheda A' }, { value: 'B', label: 'Scheda B' }]}
      onChange=${v => { aptico('successo'); A.scegliVariante(v); toast(`Scheda ${v} in calendario`, 'calendar'); }} /></div>
    <${SectionFoot}>${variante === 'B' ? 'B: più prudente per braccia e spalle, niente carichi sopra la testa coi tricipiti. Sali di peso dopo 2 sedute di fila al massimo.'
      : variante === 'A' ? 'A: la più completa. Se un braccio o una spalla dà fastidio passa alla B: giorni e storico restano.'
      : 'Hai mescolato le due schede nel calendario. Tocca A o B per metterne una sola.'}<//>
    <${SectionLabel}>Calendario<//>
    <${List}>
      ${[1, 2, 3, 4, 5, 6, 7].map(d => html`<${RigaScelta} key=${d} title=${cap(GIORNI[d])}
        sub=${!imp.calendario[d] && sedutaDelGiorno(imp, d) === 'F' ? 'Avambracci, a casa' : null}
        value=${imp.calendario[d] || 'riposo'} options=${opzioni} onChange=${v => imposta(d, v)} />`)}
    <//>
    <div class="preset-cal">
      <button type="button" class=${'scelta' + (base ? ' on' : '')} onClick=${() => preset(calBase)}>Lun, mer, ven, sab</button>
      <button type="button" class=${'scelta' + (alt ? ' on' : '')} onClick=${() => preset(calAlt)}>Lun, mer, ven, dom</button>
    </div>
    ${(mancanti.length > 0 || doppie.length > 0) && html`<div class="callout warning mt-12">
      <span class="co-icon"><${Icon} name="warning" /></span>
      <span class="grow"><span class="co-text">${[
        mancanti.length ? `Manca ${mancanti.join(', ')}.` : null,
        doppie.length ? `${doppie.join(', ')} è in calendario più di una volta.` : null,
      ].filter(Boolean).join(' ')} Ogni seduta va fatta una volta a settimana.</span></span>
    </div>`}
    <${SectionFoot}>Le quattro sedute, ognuna una volta a settimana.<//>

    <${SectionLabel}>Avambracci e ciclo<//>
    <${List}>
      <${RigaInterruttore} title="Seduta avambracci" sub="Facoltativa, a casa in un giorno di riposo"
        checked=${imp.avambracci.attivo} onChange=${v => S.salvaImpostazioni(i => { i.avambracci.attivo = v; return i; })} />
      ${imp.avambracci.attivo && html`<div class="row">
        <span class="row-main"><span class="row-title">Giorno</span></span>
        <div class="seg-piccolo"><${Segmented} label="Giorno degli avambracci" value=${+imp.avambracci.giorno}
          options=${[{ value: 2, label: 'Martedì' }, { value: 4, label: 'Giovedì' }]}
          onChange=${v => S.salvaImpostazioni(i => { i.avambracci.giorno = v; return i; })} /></div>
      </div>`}
      <label class="row">
        <span class="row-main"><span class="row-title">Inizio programma</span></span>
        <input class="time-input" type="date" value=${imp.inizioProgramma} max=${isoDay()} aria-label="Inizio del programma"
          onChange=${e => { const v = e.currentTarget.value; if (v) S.salvaImpostazioni(i => ({ ...i, inizioProgramma: isoDay(mondayOf(parseDay(v))) })); }} />
      </label>
    <//>
    <${SectionFoot}>Settimana 1 dal lunedì ${inizio ? formatDayShort(inizio) : ''}. Ogni 8 settimane una di scarico.<//>

    <${SectionLabel}>Pesi proposti<//>
    <${List}>
      <${RigaInterruttore} title="Rientro graduale" sub="Pesi ridotti per 3 settimane dopo una pausa"
        checked=${!!imp.rientro} onChange=${v => { aptico(); A.impostaRientro(v); }} />
    <//>
    <${SectionFoot}>${testoRientro()}<//>

    <${SectionLabel}>Recupero<//>
    <${List}>
      <${RigaScelta} title="Recupero per tutti gli esercizi" value=${imp.recuperoBase || 0}
        options=${[{ value: 0, label: 'Come da scheda' }, ...TEMPI_RECUPERO.map(x => ({ value: x, label: fmtRec(x) }))]}
        onChange=${v => { aptico(); S.salvaImpostazioni(i => ({ ...i, recuperoBase: +v > 0 ? +v : null })); }} />
    <//>
    ${Object.keys(imp.recuperi).length > 0 && html`<div class="mt-8"><${Button} kind="tinted" small block icon="reset" onClick=${() => {
      A.ripristinaRecuperi(); aptico('successo'); toast('Recuperi della scheda rimessi', 'reset');
    }}>Rimetti i recuperi della scheda<//></div>
    <${SectionFoot}>Cambiati: ${Object.entries(imp.recuperi).map(([ex, x]) => `${ex} ${fmtRec(x)}`).join(', ')}.<//>`}
    <${SectionFoot}>Vale per gli esercizi a cui non hai cambiato il recupero. Quello di un singolo esercizio lo cambi toccandolo nella seduta qui sotto, oppure durante l'allenamento.<//>

    <${SectionLabel}>Sedute<//>
    <${List}>
      ${ordineSchede(imp).map(cod => {
        const sc = imp.schede[cod];
        const off = cod === 'F' && !imp.avambracci.attivo;
        return html`<button type="button" key=${cod} class="row riga-scheda" onClick=${() => { aptico(); apri('scheda', { cod }); }}>
          <span class="pallino-tono" style=${`--tono:${coloreTono(sc.tono)}`} aria-hidden="true"></span>
          <span class="row-main">
            <span class="row-title">${sc.nome}</span>
            <span class="row-sub">${sc.righe.length} esercizi · circa ${durataStimata(sc)} min${off ? ' · spenta' : ''}${sc.mia ? ' · tua' : ''}</span>
          </span>
          <${Icon} name="chevronRight" class="chev" size=${14} />
        </button>`;
      })}
    <//>
    <${SectionFoot}>Tocca una seduta per cambiare esercizi, serie, ripetizioni e recuperi. Le schede tue nascono salvando un allenamento libero.<//>
    ${schedeArchivio(imp).length > 0 && html`
      <${SectionLabel}>Archivio: schede di prima<//>
      <${List}>
        ${schedeArchivio(imp).map(cod => {
          const sc = imp.schede[cod];
          return html`<button type="button" key=${cod} class="row riga-scheda archivio" onClick=${() => { aptico(); apri('scheda', { cod }); }}>
            <span class="pallino-tono" style=${`--tono:${coloreTono(sc.tono)}`} aria-hidden="true"></span>
            <span class="row-main">
              <span class="row-title">${sc.nome}</span>
              <span class="row-sub">${sc.righe.length} esercizi · non in calendario</span>
            </span>
            <${Icon} name="chevronRight" class="chev" size=${14} />
          </button>`;
        })}
      <//>
      <${SectionFoot}>Le schede di prima, con le tue modifiche. Non sono attive, ma le puoi ancora scegliere per un allenamento in Cambia scheda.<//>`}`;
}

/* =====================================================================
   Una scheda
   ===================================================================== */

const RECUPERI = TEMPI_RECUPERO;
const fmtRec = s => (s >= 120 ? (s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} min`) : `${s} s`);

export function PaginaScheda({ voce, indietro }) {
  const cod = voce.cod;
  const imp = S.impostazioni();
  const sc = imp.schede[cod];
  if (!sc) return html`<${EmptyState} icon="list" title="Scheda non trovata" />`;
  const modificata = !sc.mia && SCHEDE[cod] && JSON.stringify(sc.righe) !== JSON.stringify(SCHEDE[cod].righe);
  const pers = A.esercizi();

  const aggiungi = () => apriCatalogo({
    titolo: 'Aggiungi esercizio',
    chiedi: true, // ripetizioni o secondi?
    onScegli: (nome, misura) => {
      S.salvaImpostazioni(i => { i.schede[cod].righe.push({ ex: nome, ...rigaNuova(misura) }); return i; });
      toast(`${nome} aggiunto`, 'plus');
    },
  });
  const ripristina = () => apriFoglio(chiudi => html`<div>
    <p class="t-sub">Torna la scheda originale di ${sc.nome}: esercizi, serie, ripetizioni e recuperi. Lo storico degli allenamenti non cambia.</p>
    <div class="mt-16"><${Button} kind="danger" block onClick=${() => {
      S.salvaImpostazioni(i => { i.schede[cod].righe = JSON.parse(JSON.stringify(SCHEDE[cod].righe)); return i; });
      aptico('successo'); chiudi(); toast('Scheda ripristinata', 'reset');
    }}>Ripristina<//></div>
  </div>`, { titolo: 'Ripristina la scheda' });

  return html`
    <div class="card scheda-testa" style=${`--tono:${coloreTono(sc.tono)}`}>
      <span class="pallino-tono"></span>
      <div class="grow">
        <div class="t-title3">${sc.nome}</div>
        <div class="t-foot secondary">${sc.sotto} · circa ${durataStimata(sc)} min</div>
      </div>
    </div>
    <${SectionLabel}>Esercizi<//>
    ${sc.righe.some(r => bloccoDi(cod, r.ex)) && html`<${LegendaOrdine} fissi=${sc.righe.some(r => bloccoDi(cod, r.ex)?.fisso)} />`}
    <${List}>
      ${sc.righe.map((r, i) => {
        const conSucc = r.ss != null && sc.righe[i + 1]?.ss === r.ss;
        const conPrec = r.ss != null && sc.righe[i - 1]?.ss === r.ss;
        return html`<button type="button" key=${i + r.ex} class="row riga-esercizio" onClick=${() => { aptico(); apriRiga(cod, i); }}>
          <span class="re-n num">${i + 1}</span><${Pallino} b=${bloccoDi(cod, r.ex)} />
          <span class="row-main">
            <span class="row-title">${r.ex}</span>
            <span class="row-sub num">${fmtSetsReps(r.serie, r.min, r.max, misuraVoce(r))} · recupero ${(q => fmtRest(q.recMin, q.recMax))(recuperoDi(r, imp))}${gruppoDi(r.ex, pers) ? ` · ${GRUPPI[gruppoDi(r.ex, pers)].toLowerCase()}` : ''}</span>
          </span>
          ${(conSucc || conPrec) && html`<${Chip} kind="accent">SS<//>`}
          ${r.drop && html`<${Chip}>Drop<//>`}
          <${Icon} name="chevronRight" class="chev" size=${14} />
        </button>`;
      })}
      <button type="button" class="row" onClick=${() => { aptico(); aggiungi(); }}>
        <span class="re-n accent"><${Icon} name="plus" size=${16} /></span>
        <span class="row-main"><span class="row-title accent">Aggiungi esercizio</span></span>
      </button>
    <//>
    <${SectionFoot}>Le modifiche valgono dal prossimo allenamento. SS = superserie: due esercizi di fila, recupero alla fine della coppia.<//>
    ${modificata && html`<div class="center mt-16"><button type="button" class="btn btn-plain danger" onClick=${ripristina}>Ripristina la scheda originale</button></div>`}
    ${sc.mia && html`<div class="center mt-16"><button type="button" class="btn btn-plain danger" onClick=${() => elimina(cod, sc, indietro)}>Elimina questa scheda</button></div>`}`;
}

function elimina(cod, sc, indietro) {
  apriFoglio(chiudi => html`<div>
    <p class="t-sub">La scheda ${sc.nome} sparisce dall'elenco e dal calendario. Gli allenamenti già fatti restano nello storico.</p>
    <div class="mt-16"><${Button} kind="danger" block onClick=${() => {
      chiudi(); A.eliminaScheda(cod); aptico('successo'); toast('Scheda eliminata', 'trash'); indietro?.();
    }}>Elimina<//></div>
  </div>`, { titolo: 'Elimina la scheda' });
}

/** Foglio per modificare un esercizio della scheda. */
function apriRiga(cod, indice) {
  apriFoglio(chiudi => html`<${EditorRiga} cod=${cod} indice=${indice} chiudi=${chiudi} />`, { titolo: 'Esercizio', alto: true });
}

function EditorRiga({ cod, indice, chiudi }) {
  const [i, setI] = useState(indice);
  const imp = S.impostazioni();
  const righe = imp.schede[cod].righe;
  const r = righe[i];
  if (!r) return html`<${EmptyState} icon="list" title="Esercizio tolto" />`;
  const modifica = fn => S.salvaImpostazioni(x => { fn(x.schede[cod].righe); return x; });
  const set = patch => modifica(rr => { Object.assign(rr[i], patch); if (rr[i].misura !== 'sec') delete rr[i].misura; });
  const conSucc = r.ss != null && righe[i + 1]?.ss === r.ss;
  const succ = righe[i + 1];

  const superserie = on => modifica(rr => {
    if (on && rr[i + 1]) {
      const id = Math.max(0, ...rr.map(x => +x.ss || 0)) + 1;
      // se il successivo era in coppia con un altro, la sciolgo
      const vecchio = rr[i + 1].ss;
      if (vecchio != null) rr.forEach(x => { if (x.ss === vecchio) x.ss = null; });
      if (rr[i].ss != null) { const mio = rr[i].ss; rr.forEach(x => { if (x.ss === mio) x.ss = null; }); }
      rr[i].ss = id; rr[i + 1].ss = id;
    } else if (!on && r.ss != null) {
      const mio = rr[i].ss;
      rr.forEach(x => { if (x.ss === mio) x.ss = null; });
    }
  });
  const sposta = d => {
    const j = i + d;
    if (j < 0 || j >= righe.length) return;
    aptico();
    modifica(rr => {
      [rr[i], rr[j]] = [rr[j], rr[i]];
      sistemaSuperserie(rr); // spostando si sciolgono le superserie che non sono più vicine
    });
    setI(j);
  };
  const togli = () => {
    if (righe.length <= 1) { toast('Una scheda deve avere almeno un esercizio', 'info'); return; }
    modifica(rr => {
      const mio = rr[i].ss;
      rr.splice(i, 1);
      if (mio != null) rr.forEach(x => { if (x.ss === mio) x.ss = null; });
    });
    aptico();
    chiudi();
    toast(`${r.ex} tolto dalla scheda`, 'trash');
  };
  const cambia = () => apriCatalogo({
    titolo: 'Cambia esercizio', gruppo: gruppoDi(r.ex, A.esercizi()),
    onScegli: (nome, misura = misuraDi(nome, A.esercizi())) => {
      set({ ex: nome, ...(misura !== misuraVoce(r) ? datiMisura(misura) : {}) });
      toast(`Ora c'è ${nome}`, 'swap');
    },
  });
  // cambiando misura riparto dall'intervallo tipico (8-12 ripetizioni o 20-40 secondi)
  const datiMisura = m => { const b = rigaNuova(m); return { misura: m === 'sec' ? 'sec' : undefined, min: b.min, max: b.max }; };
  const misura = misuraVoce(r);
  const sec = misura === 'sec';

  const opzRec = RECUPERI.map(s => ({ value: s, label: fmtRec(s) }));
  const eff = recuperoDi(r, imp);
  const mioEx = +imp.recuperi?.[r.ex] > 0;
  const setRec = patch => set({ recMin: eff.recMin, recMax: eff.recMax, ...patch, recMio: true });
  const tornaScheda = () => {
    aptico();
    S.salvaImpostazioni(x => { if (x.recuperi) delete x.recuperi[r.ex]; delete x.schede[cod].righe[i].recMio; return x; });
    toast('Recupero della scheda', 'reset');
  };
  return html`<div class="editor-riga">
    <button type="button" class="card er-nome" onClick=${() => { aptico(); cambia(); }}>
      <span class="grow">
        <span class="t-cap secondary">Esercizio ${i + 1} di ${righe.length}</span>
        <span class="t-title3">${r.ex}</span>
      </span>
      <span class="t-sub accent">Cambia</span>
    </button>
    ${haTecnica(r.ex) && html`<div class="mt-8"><${Button} kind="tinted" small block icon="info" onClick=${() => { aptico(); apriTecnica(r.ex); }}>Come si fa<//></div>`}
    <div class="list mt-16">
      <${RigaNumero} title="Serie" value=${r.serie} min=${1} max=${8} onChange=${v => set({ serie: v })} />
    </div>
    <${SectionLabel}>Come lo segni<//>
    <div class="card" style="padding:12px 14px"><${SceltaMisura} valore=${misura} onCambia=${m => { if (m !== misura) { A.impostaMisura(r.ex, m); set(datiMisura(m)); } }} /></div>
    <${SectionLabel}>${sec ? 'Secondi per serie' : 'Ripetizioni per serie'}<//>
    <div class="list">
      <${RigaNumero} title="Da" value=${r.min} min=${sec ? 5 : 1} max=${sec ? 300 : 50} step=${sec ? 5 : 1} unit=${sec ? 's' : null}
        onChange=${v => set({ min: v, max: Math.max(v, r.max) })} />
      <${RigaNumero} title="A" value=${r.max} min=${r.min} max=${sec ? 300 : 50} step=${sec ? 5 : 1} unit=${sec ? 's' : null} onChange=${v => set({ max: v })} />
    </div>
    <${SectionFoot}>${sec
      ? 'Si parte dal tempo più basso e si aggiungono 5 secondi a settimana; arrivato in cima in tutte le serie, più peso (o zavorra).'
      : 'Si parte dal numero più basso e si sale di una ripetizione a settimana; arrivato in cima in tutte le serie, più peso.'}<//>
    <${SectionLabel}>Recupero<//>
    <div class="list">
      <${RigaScelta} title="Da" value=${eff.recMin} options=${opzRec} onChange=${v => setRec({ recMin: v, recMax: Math.max(v, eff.recMax) })} />
      <${RigaScelta} title="A" value=${eff.recMax} options=${opzRec.filter(o => o.value >= eff.recMin)} onChange=${v => setRec({ recMax: v })} />
    </div>
    <${SectionFoot}>${r.recMio ? 'Recupero scelto da te per questo esercizio della scheda.'
      : mioEx ? 'Recupero scelto da te durante l\'allenamento: vale in tutte le schede.'
      : imp.recuperoBase ? 'È il recupero uguale per tutti (Scheda e calendario).'
      : 'Se ci sono due tempi, il timer parte da quello in mezzo.'}
      ${(r.recMio || mioEx) && html` <button type="button" class="btn btn-plain btn-small" onClick=${tornaScheda}>Torna a quello della scheda</button>`}<//>
    <div class="list mt-16">
      <${RigaInterruttore} title="Superserie con il successivo" sub=${succ ? succ.ex : 'È l\'ultimo esercizio'}
        checked=${conSucc} disabled=${!succ} onChange=${superserie} />
      <${RigaInterruttore} title="Drop set nell'ultima serie" sub="Solo nelle settimane 5, 6 e 7 del ciclo" checked=${!!r.drop} onChange=${v => set({ drop: v })} />
    </div>
    <div class="duo mt-16">
      <${Button} kind="secondary" icon="chevronUp" disabled=${i === 0} onClick=${() => sposta(-1)}>Sposta su<//>
      <${Button} kind="secondary" icon="chevronDown" disabled=${i === righe.length - 1} onClick=${() => sposta(1)}>Sposta giù<//>
    </div>
    <div class="center mt-16"><button type="button" class="btn btn-plain danger" onClick=${togli}>Togli dalla scheda</button></div>
  </div>`;
}

/** Elenco di tutti gli esercizi (catalogo + creati da te), con ricerca e "Crea un esercizio". */
export function apriCatalogo({ titolo, gruppo = null, onScegli, chiedi = false }) {
  apriFoglio(chiudi => html`<${SceltaEsercizio} gruppo=${gruppo} onScegli=${(n, misura) => {
    chiudi();
    if (misura || !chiedi) onScegli(n, misura || misuraDi(n, A.esercizi()));
    else setTimeout(() => chiediMisura(n, m => onScegli(n, m)), 200);
  }} />`, { titolo, alto: true });
}

/* =====================================================================
   Orari della palestra
   ===================================================================== */

export function PaginaOrari() {
  const imp = S.impostazioni();
  const giorni = [1, 2, 3, 4, 5, 6, 7].filter(d => imp.calendario[d] || (imp.avambracci.attivo && +imp.avambracci.giorno === d));
  const imposta = (d, v) => S.salvaImpostazioni(i => {
    if (v == null || v === i.palestra.ora) delete i.palestra.perGiorno[d];
    else i.palestra.perGiorno[d] = v;
    return i;
  });
  return html`
    <${List}>
      <${RigaOra} icon="clock" tile="#5e5ce6" title="Di solito vado alle" value=${imp.palestra.ora}
        onChange=${v => S.salvaImpostazioni(i => { i.palestra.ora = v; return i; })} />
    <//>
    <${SectionFoot}>Serve per i promemoria: allenamento, pranzo prima della palestra e merenda dopo.<//>
    <${SectionLabel}>Se un giorno è diverso<//>
    <${List}>
      ${giorni.map(d => {
        const cod = imp.calendario[d] || 'F';
        const proprio = imp.palestra.perGiorno?.[d];
        return html`<div class="row" key=${d}>
          <span class="row-main">
            <span class="row-title">${cap(GIORNI[d])}</span>
            <span class="row-sub">${imp.schede[cod]?.nome || ''}${proprio ? '' : ' · come gli altri giorni'}</span>
          </span>
          ${proprio && html`<button type="button" class="btn btn-plain btn-small" onClick=${() => imposta(d, null)}>Come gli altri</button>`}
          <input class="time-input" type="time" value=${proprio || imp.palestra.ora} aria-label=${`Orario di ${GIORNI[d]}`}
            onChange=${e => e.currentTarget.value && imposta(d, e.currentTarget.value)} />
        </div>`;
      })}
    <//>`;
}
