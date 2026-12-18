// Progressi > Allenamenti: figura del corpo (davanti e dietro) con i muscoli colorati in base alle serie della settimana.
// Toccando la figura si apre l'atlante a tutto schermo: tocchi un muscolo e vedi come si muove quando lavora,
// cosa fa, gli esercizi che lo allenano e le serie fatte nella settimana.
// I muscoli indietro rispetto alla scheda hanno il bordo ambra.

import { html, useState, useEffect, useRef, useMemo } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Segmented, Chip } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { pref, setPref } from './comuni.js';
import { GRUPPI, CATALOGO, gruppoDi, misuraVoce } from '../core/scheda.js';
import { VIEWBOX, SPECCHIO, SAGOMA, TESTA, DAVANTI, DAVANTI_NEUTRO, DIETRO, DIETRO_NEUTRO, MUSCOLI, ORDINE_MUSCOLI,
  MUSCOLO_DI_GRUPPO } from '../core/anatomia.js';
import { SCENE, disegnaScena, riquadro, momento } from '../core/manichino.js';
import { sedutaDelGiorno } from '../core/settings.js';
import { serieFatte } from '../core/progression.js';
import { giornoSeduta } from '../core/stats.js';
import { fmtNum, plural, fmtSerie } from '../core/format.js';
import { parseDay, addDaysIso, formatDayShort } from '../core/dates.js';

/* ---------- calcoli ---------- */

const giornoSett = g => parseDay(g).getDay() || 7; // 1 = lunedì … 7 = domenica

/**
 * Per ogni muscolo: serie fatte nella settimana, esercizi fatti e serie previste dalla scheda
 * nei giorni già passati (per capire se un muscolo è indietro).
 */
export function datiCorpo(sedute, da, a, oggi, imp = S.impostazioni(), pers = A.esercizi()) {
  const gruppi = {};
  const prendi = g => (gruppi[g] ||= { serie: 0, esercizi: [], previste: 0, inScheda: false });
  for (const s of sedute) {
    if (!s.fine) continue;
    const g = giornoSeduta(s);
    if (g < da || g > a) continue;
    for (const v of s.voci) {
      const fatte = serieFatte(v);
      if (!fatte.length) continue;
      const gr = prendi(v.gruppo || gruppoDi(v.ex, pers) || 'altro');
      gr.serie += fatte.length;
      gr.esercizi.push({ ex: v.ex, giorno: g, sets: fatte, id: s.id, misura: misuraVoce(v) });
    }
  }
  for (let d = 1; d <= 7; d++) {
    for (const r of imp.schede[sedutaDelGiorno(imp, d)]?.righe || []) {
      const g = gruppoDi(r.ex, pers);
      if (g) prendi(g).inScheda = true;
    }
  }
  // serie previste nei giorni già finiti (oggi non conta: magari ti alleni stasera)
  for (let g = da; g <= a && g < oggi; g = addDaysIso(g, 1)) {
    for (const r of imp.schede[sedutaDelGiorno(imp, giornoSett(g))]?.righe || []) {
      const gr = gruppoDi(r.ex, pers);
      if (gr) prendi(gr).previste += +r.serie || 0;
    }
  }
  for (const gr of Object.values(gruppi)) {
    gr.esercizi.sort((x, y) => (x.giorno < y.giorno ? -1 : 1));
    gr.indietro = gr.previste >= 3 && gr.serie < gr.previste * 0.5;
  }
  return gruppi;
}

/* ---------- disegno del corpo ---------- */

const LIVELLI = ['Nessuna', '1-4', '5-9', '10-14', '15+'];
const ETICHETTA_VISTA = { davanti: 'Corpo visto davanti', dietro: 'Corpo visto dietro' };

/** Serie della settimana di un muscolo dell'atlante (dal suo gruppo). */
const datiMuscolo = (m, dati) => (MUSCOLI[m]?.gruppo ? dati[MUSCOLI[m].gruppo] : null) || { serie: 0, esercizi: [], previste: 0 };

/**
 * Un corpo (davanti o dietro). scelto = muscolo evidenziato. onTocca(m) quando tocchi un muscolo.
 * Con "grande" ogni muscolo è un pulsante (tastiera e lettore di schermo), altrimenti la figura intera è un pulsante.
 */
export function Corpo({ vista, dati, scelto = null, onTocca, grande = false, recupero = null }) {
  const forme = vista === 'dietro' ? DIETRO : DAVANTI;
  const neutre = vista === 'dietro' ? DIETRO_NEUTRO : DAVANTI_NEUTRO;
  const id = 'cg-' + vista + (grande ? '-g' : '');
  return html`<svg viewBox=${VIEWBOX} class=${'corpo-svg' + (grande ? ' grande' : '')} role=${grande ? 'group' : 'img'} aria-label=${ETICHETTA_VISTA[vista]}>
    <defs>
      <linearGradient id=${id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".28" /><stop offset=".55" stop-color="#fff" stop-opacity="0" />
      </linearGradient>
    </defs>
    <g class="corpo-pelle">
      <path d=${SAGOMA} /><path d=${SAGOMA} transform=${SPECCHIO} />
      <ellipse cx=${TESTA.cx} cy=${TESTA.cy} rx=${TESTA.rx} ry=${TESTA.ry} />
    </g>
    <g class="corpo-n">${neutre.map((f, i) => f.ellisse
      ? html`<g key=${i}><ellipse ...${f.ellisse} /><ellipse ...${f.ellisse} transform=${SPECCHIO} /></g>`
      : html`<g key=${i}><path d=${f.lato} /><path d=${f.lato} transform=${SPECCHIO} /></g>`)}</g>
    ${forme.map((f, i) => {
      const m = MUSCOLI[f.m];
      const d = datiMuscolo(f.m, dati);
      const liv = m?.gruppo ? livello(d.serie || 0) : 0;
      const rec = recupero && m?.gruppo ? (recupero[m.gruppo]?.stato || 'pronto') : null;
      const cls = 'corpo-m ' + (recupero ? (rec ? 'r-' + rec : 'r-nessuno') : 'l' + liv + (d.indietro ? ' indietro' : '')) + (scelto === f.m ? ' scelto' : '') + (scelto && scelto !== f.m ? ' spento' : '');
      const etichetta = recupero
        ? `${m.nome}${rec ? ': ' + TESTO_REC[rec].toLowerCase() : ''}`
        : `${m.nome}${m.gruppo ? ': ' + plural(d.serie || 0, 'serie', 'serie') : ''}${d.indietro ? ', indietro rispetto alla scheda' : ''}`;
      const tocca = e => { e.stopPropagation(); aptico(); onTocca?.(f.m); };
      const tasto = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocca(e); } };
      const prima = forme.findIndex(x => x.m === f.m) === i;
      const acc = grande && prima ? { role: 'button', tabindex: 0, 'aria-label': etichetta, 'aria-pressed': scelto === f.m ? 'true' : 'false', onKeyDown: tasto } : { 'aria-hidden': 'true' };
      const forma = f.centro ? html`<path d=${f.centro} />` : html`<path d=${f.lato} /><path d=${f.lato} transform=${SPECCHIO} />`;
      return html`<g key=${i} class=${cls} onClick=${tocca} ...${acc}>${grande && prima ? html`<title>${etichetta}</title>` : null}
        ${forma}<g class="corpo-luce" fill=${`url(#${id})`}>${forma}</g></g>`;
    })}
  </svg>`;
}

/** Figura piccola (davanti e dietro). Toccandola si apre l'atlante. `dati` viene da datiCorpo. */
const TESTO_REC = { pronto: 'Recuperato', quasi: 'Quasi pronto', stanco: 'Stanco' };

/** Quando un muscolo stanco torna pronto, detto semplice. */
function quandoPronto(ms, adesso = Date.now()) {
  const ore = Math.max(1, Math.round((ms - adesso) / 3600000));
  if (ore < 20) return `tra ${plural(ore, 'ora', 'ore')}`;
  const d = new Date(ms), oggi = new Date(adesso);
  const giorni = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate())) / 86400000);
  return giorni <= 1 ? 'domani' : giorni === 2 ? 'dopodomani' : `tra ${giorni} giorni`;
}

/** Figura piccola (davanti e dietro). Toccandola si apre l'atlante. `dati` viene da datiCorpo, `recupero` da recuperoMuscoli. */
export function FiguraCorpo({ dati, titoloSett, recupero = null }) {
  const [modo, setModo] = useState(() => (recupero && pref('modoCorpo', 'serie') === 'recupero' ? 'recupero' : 'serie'));
  const cambia = v => { aptico(); setModo(v); setPref('modoCorpo', v); };
  const rec = modo === 'recupero' && recupero ? recupero : null;
  const indietro = rec ? [] : Object.entries(dati).filter(([g, d]) => d.indietro && GRUPPI[g]);
  const stanchi = rec ? Object.entries(rec).filter(([g, r]) => GRUPPI[g] && r.stato !== 'pronto').sort((a, b) => a[1].pronto - b[1].pronto) : [];
  const apri = (vista, m = null) => apriAtlante({ dati, titoloSett, vista, muscolo: m });
  return html`<div class="corpo">
    ${recupero && html`<div class="corpo-modo"><${Segmented} label="Cosa mostra la figura" value=${modo} onChange=${cambia}
      options=${[{ value: 'serie', label: 'Serie' }, { value: 'recupero', label: 'Recupero' }]} /></div>`}
    <div class="corpo-figure">
      ${['davanti', 'dietro'].map(v => html`<button type="button" class="corpo-tocca" key=${v}
          aria-label=${`${ETICHETTA_VISTA[v]}: tocca per ingrandire e vedere i muscoli`} onClick=${() => { aptico(); apri(v); }}>
        <${Corpo} vista=${v} dati=${dati} recupero=${rec} onTocca=${m => apri(v, m)} />
        <span class="corpo-cap">${v === 'davanti' ? 'Davanti' : 'Dietro'}</span>
      </button>`)}
    </div>
    ${rec ? html`<div class="corpo-legenda" aria-label="Legenda del recupero">
        ${['pronto', 'quasi', 'stanco'].map(k => html`<span class="corpo-chiave"><i class=${'r-' + k}></i>${TESTO_REC[k]}</span>`)}
      </div>
      <div class="corpo-indietro">${stanchi.length
        ? html`<b>Ancora da recuperare:</b> ${stanchi.map(([g, r]) => `${GRUPPI[g]} (pronto ${quandoPronto(r.pronto)})`).join(', ')}.
          Un muscolo cresce mentre riposa: allenalo di nuovo quando è verde.`
        : html`Tutti i muscoli sono recuperati: puoi allenarti al massimo.`}</div>`
    : html`<div class="corpo-legenda" aria-label="Legenda: colore più forte, più serie">
      <span class="t-caption secondary">Serie</span>
      ${LIVELLI.map((t, i) => html`<span class="corpo-chiave"><i class=${'l' + i}></i>${t}</span>`)}
      ${indietro.length > 0 && html`<span class="corpo-chiave"><i class="indietro"></i>Indietro</span>`}
    </div>
    ${indietro.length > 0 && html`<div class="corpo-indietro">
      <b>Da recuperare:</b> ${indietro.map(([g, d]) => `${GRUPPI[g]} (${d.serie} di ${d.previste} serie previste finora)`).join(', ')}.
      Se riesci, aggiungi qualche serie nei prossimi allenamenti.
    </div>`}`}
    <button type="button" class="corpo-ingrandisci" onClick=${() => { aptico(); apri('davanti'); }}>
      <${Icon} name="figure" size=${18} /><span>Apri i muscoli: come lavorano e con quali esercizi</span><${Icon} name="chevronRight" size=${14} />
    </button>
  </div>`;
}

/* ---------- atlante dei muscoli (a tutto schermo) ---------- */

/** Apre l'atlante; dati = serie della settimana (datiCorpo). Se muscolo è un gruppo della scheda va bene lo stesso. */
export function apriAtlante({ dati, titoloSett = 'Questa settimana', vista = 'davanti', muscolo = null }) {
  const m = MUSCOLI[muscolo] ? muscolo : MUSCOLO_DI_GRUPPO[muscolo] || null;
  apriFoglio(() => html`<${Atlante} dati=${dati} titoloSett=${titoloSett} vistaIniziale=${m ? MUSCOLI[m].lato : vista} muscoloIniziale=${m} />`,
    { titolo: 'I tuoi muscoli', alto: true });
}

/** Compatibilità: aprire un gruppo apre l'atlante su quel muscolo. */
export const apriMuscolo = (g, dati, titoloSett) => apriAtlante({ dati, titoloSett, muscolo: g });

function Atlante({ dati, titoloSett, vistaIniziale, muscoloIniziale }) {
  const [vista, setVista] = useState(vistaIniziale);
  const [scelto, setScelto] = useState(muscoloIniziale);
  const info = useRef(null);
  const scegli = m => {
    setScelto(m);
    if (MUSCOLI[m].lato !== vista && !(vista === 'davanti' ? DAVANTI : DIETRO).some(f => f.m === m)) setVista(MUSCOLI[m].lato);
    setTimeout(() => info.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
  };
  return html`<div class="atlante">
    <${Segmented} options=${[{ value: 'davanti', label: 'Davanti' }, { value: 'dietro', label: 'Dietro' }]} value=${vista} onChange=${setVista} label="Lato del corpo" />
    <div class="atlante-figura">
      <${Corpo} vista=${vista} dati=${dati} scelto=${scelto} onTocca=${scegli} grande />
    </div>
    <div class="atlante-chips" role="list" aria-label="Tutti i muscoli">
      ${ORDINE_MUSCOLI.map(m => html`<button type="button" role="listitem" key=${m} class=${'scelta' + (scelto === m ? ' on' : '')}
        aria-pressed=${scelto === m ? 'true' : 'false'} onClick=${() => { aptico(); scegli(m); }}>${MUSCOLI[m].nome}</button>`)}
    </div>
    <div ref=${info}>
      ${scelto ? html`<${SchedaMuscolo} key=${scelto} m=${scelto} dati=${dati} titoloSett=${titoloSett} />`
        : html`<p class="t-sub secondary center mt-12">Tocca un muscolo per vedere come si muove quando lavora e con quali esercizi si allena.</p>`}
    </div>
  </div>`;
}

/** Esercizi che allenano un muscolo: quelli tipici dell'atlante, poi il catalogo e i tuoi dello stesso gruppo. */
function eserciziDi(m, pers) {
  const mu = MUSCOLI[m];
  const delGruppo = mu.gruppo && !mu.esercizi
    ? [...CATALOGO.filter(e => e.gruppo === mu.gruppo).map(e => e.nome), ...pers.filter(e => e.gruppo === mu.gruppo).map(e => e.nome)]
    : [];
  return [...new Set([...(mu.esercizi || []), ...delGruppo])];
}

function SchedaMuscolo({ m, dati, titoloSett }) {
  const mu = MUSCOLI[m];
  const d = datiMuscolo(m, dati);
  const imp = S.impostazioni();
  const pers = A.esercizi();
  const inScheda = new Set(Object.values(imp.schede).flatMap(sc => sc.righe || []).map(r => r.ex));
  const esercizi = eserciziDi(m, pers);
  const ordinati = [...esercizi.filter(e => inScheda.has(e)), ...esercizi.filter(e => !inScheda.has(e))];
  return html`<div class="muscolo-scheda">
    <div class="ms-testa">
      <div class="grow">
        <div class="t-title2">${mu.nome}</div>
        <div class="t-foot secondary">${mu.sotto}</div>
      </div>
      ${mu.gruppo && html`<div class="ms-serie"><b class="num">${d.serie}</b><small>serie<br />${titoloSett.toLowerCase()}</small></div>`}
    </div>
    <div class="card ms-anim">
      ${SCENE[mu.scena] && html`<div class="ms-esercizio"><span class="t-caption secondary">Esempio</span><b>${SCENE[mu.scena].esercizio}</b></div>`}
      <${Movimento} scena=${mu.scena} />
      <p class="t-foot secondary">${SCENE[mu.scena]?.testo}</p>
    </div>
    <div class="section-label">Cosa fa</div>
    <div class="card ms-testo"><p>${mu.cosa}</p><p class="ms-consiglio"><${Icon} name="info" size=${16} /><span>${mu.consiglio}</span></p></div>
    ${d.indietro && html`<p class="corpo-indietro">Questa settimana sei un po' indietro con ${mu.nome.toLowerCase()} (${d.serie} di ${d.previste} serie previste finora). Recupera con qualche serie in più.</p>`}
    ${d.esercizi.length > 0 && html`<div class="section-label">Fatti ${titoloSett.toLowerCase()}</div>
      <div class="list">${d.esercizi.map((e, i) => html`<div key=${i} class="row">
        <div class="row-main"><div class="row-title">${e.ex}</div>
          <div class="row-sub num">${formatDayShort(parseDay(e.giorno))} · ${e.sets.map(x => fmtSerie(x, e.misura)).join(', ')}</div></div>
        <span class="secondary num">${e.sets.length}</span></div>`)}</div>`}
    <div class="section-label">Esercizi che lo allenano</div>
    <div class="list">${ordinati.slice(0, 10).map(e => html`<div key=${e} class="row">
      <span class="row-main"><span class="row-title">${e}</span></span>
      ${inScheda.has(e) && html`<${Chip} kind="accent">Nella tua scheda<//>`}
    </div>`)}</div>
    ${!mu.gruppo && html`<p class="t-foot secondary mt-8">Non ha un gruppo nella scheda: lavora negli esercizi qui sopra, insieme ad altri muscoli.</p>`}
  </div>`;
}

/* ---------- animazione del movimento (manichino che fa l'esercizio, core/manichino.js) ---------- */

const ferma = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TESTI_STATO = { pronto: 'Pronto', su: 'Si accorcia', tieni: 'Contratto', giu: 'Si allunga', fermo: 'Contratto' };

/** Il manichino fa l'esercizio; il muscolo si accorcia, si gonfia e si accende quando lavora. */
export function Movimento({ scena }) {
  const sc = SCENE[scena];
  const svg = useRef(null), stato = useRef(null);
  const [inPausa, setPausa] = useState(ferma());
  const vb = useMemo(() => (sc ? riquadro(sc) : '0 0 200 150'), [scena]);
  const iniziale = useMemo(() => (sc ? disegnaScena(sc, 1) : []), [scena]);

  useEffect(() => {
    if (!sc || !svg.current) return;
    const els = svg.current.querySelectorAll('path[data-i]');
    const metti = (fase, pulsa) => {
      const it = disegnaScena(sc, fase, pulsa);
      for (let i = 0; i < it.length && i < els.length; i++) {
        if (els[i].getAttribute('d') !== it[i].d) els[i].setAttribute('d', it[i].d);
        if (it[i].o != null) els[i].style.opacity = it[i].o.toFixed(2);
      }
    };
    const scriviStato = k => {
      const el = stato.current;
      if (!el || el.dataset.s === k) return;
      el.dataset.s = k;
      el.querySelector('span').textContent = TESTI_STATO[k];
    };
    if (inPausa) { metti(1, 0); scriviStato('fermo'); return; }
    let raf;
    const t0 = performance.now();
    const giro = t => {
      const m = momento(t - t0);
      metti(m.fase, m.pulsa);
      scriviStato(m.stato);
      raf = requestAnimationFrame(giro);
    };
    raf = requestAnimationFrame(giro);
    return () => cancelAnimationFrame(raf);
  }, [scena, inPausa]);

  if (!sc) return null;
  return html`<div class="movimento">
    <svg ref=${svg} viewBox=${vb} class="mn-svg" role="img" aria-label=${`${sc.esercizio}: ${sc.testo}`}>
      ${iniziale.map((x, i) => html`<path key=${i} data-i=${i} class=${x.c} d=${x.d} style=${x.o != null ? `opacity:${x.o.toFixed(2)}` : ''} />`)}
    </svg>
    <div class="mov-barra">
      <span class="mov-stato" ref=${stato} aria-hidden="true"><i></i><span>${inPausa ? TESTI_STATO.fermo : TESTI_STATO.pronto}</span></span>
      <button type="button" class="mov-pausa" onClick=${() => { aptico(); setPausa(p => !p); }} aria-label=${inPausa ? 'Fai partire il movimento' : 'Ferma il movimento'}>
        <${Icon} name=${inPausa ? 'play' : 'pause'} size=${14} />${inPausa ? 'Muovi' : 'Ferma'}
      </button>
    </div>
  </div>`;
}

/** Livello di colore: 0 nessuna serie, poi 1-4, 5-9, 10-14, 15 e più. */
export const livello = n => (n <= 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 15 ? 3 : 4);
