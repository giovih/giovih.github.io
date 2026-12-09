// Progressi > Allenamenti: figura del corpo (davanti e dietro) con i muscoli colorati in base alle serie della settimana.
// Tocchi un muscolo e vedi gli esercizi fatti; i muscoli indietro rispetto alla scheda hanno il bordo ambra.

import { html } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { EmptyState } from '../ui/kit.js';
import { apriFoglio } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { GRUPPI, gruppoDi } from '../core/scheda.js';
import { sedutaDelGiorno } from '../core/settings.js';
import { serieFatte } from '../core/progression.js';
import { giornoSeduta } from '../core/stats.js';
import { fmtNum, plural } from '../core/format.js';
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
      gr.esercizi.push({ ex: v.ex, giorno: g, sets: fatte, id: s.id });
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

/** Livello di colore: 0 nessuna serie, poi 1-4, 5-9, 10-14, 15 e più. */
export const livello = n => (n <= 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 15 ? 3 : 4);
const LIVELLI = ['Nessuna', '1-4', '5-9', '10-14', '15+'];

/* ---------- disegno ---------- */
// Coordinate in un riquadro 100 x 206. Le forme "lato" sono la metà sinistra: l'altra metà è specchiata.

const DAVANTI = [
  { g: 'spalle', lato: 'M37 33 C30 32 25.5 37 25 46 C27.5 47.5 30.5 46.5 32.5 44 C34 40 36.5 37 40 35.5 Z' },
  { g: 'petto', lato: 'M49 36 L41.5 36 C36.5 38 33.5 42.5 33.5 48.5 C35.5 54.5 42 56.5 49 54.5 Z' },
  { g: 'bicipiti', lato: 'M25 49.5 C23 55.5 23 62 25 68 C28 69.5 31 67.5 32 63 C33 57 32.5 51.5 31.5 48 Z' },
  { g: 'avambracci', lato: 'M24.5 71.5 C21.5 79 19.5 87 19 95 L24 96.5 C27.5 88 30.5 80 31.5 71 Z' },
  { g: 'addome', centro: 'M42.5 58.5 C45 57.5 55 57.5 57.5 58.5 L56.5 87.5 C54 91.5 46 91.5 43.5 87.5 Z' },
  { g: 'quadricipiti', lato: 'M39 98 C34.5 110 34.5 126 37.5 140 C40.5 143 45 142.5 47 138.5 C49 125 49 110 48.5 99 Z' },
  { g: 'polpacci', lato: 'M37.5 153 C36 165 37 178 39.5 189 L44 189 C46 178 46.5 165 46 153 Z' },
];
const DAVANTI_NEUTRO = [
  { lato: 'M34 52 C34.5 63 36.5 77 41.5 88.5 L41.5 60 Z' }, // fianchi
  { centro: 'M41.5 90.5 C45 93.5 55 93.5 58.5 90.5 L60.5 97 C55.5 100 44.5 100 39.5 97 Z' }, // bacino
  { lato: 'M38 146 a4.2 4.2 0 1 0 8.4 0 a4.2 4.2 0 1 0 -8.4 0 Z' }, // ginocchio
];

const DIETRO = [
  { g: 'schiena', centro: 'M50 25.5 C46 29.5 40.5 31.5 37.5 33.5 C42 38 46 46 50 54 C54 46 58 38 62.5 33.5 C59.5 31.5 54 29.5 50 25.5 Z' },
  { g: 'schiena', lato: 'M39.5 38.5 C35 44.5 34 54.5 37 66 C40.5 74 45.5 80 49 82 L49 57 C46 49 43 43 39.5 38.5 Z' },
  { g: 'post', lato: 'M37 33 C30 32 25.5 37 25 46 C27.5 47.5 30.5 46.5 32.5 44 C34 40 36.5 37 40 35.5 Z' },
  { g: 'tricipiti', lato: 'M25 49.5 C23 55.5 23 62 25 68 C28 69.5 31 67.5 32 63 C33 57 32.5 51.5 31.5 48 Z' },
  { g: 'avambracci', lato: 'M24.5 71.5 C21.5 79 19.5 87 19 95 L24 96.5 C27.5 88 30.5 80 31.5 71 Z' },
  { g: 'femorali', lato: 'M38.5 113 C36 123 36 133 38.5 142.5 C41.5 144.5 45.5 143.5 47 140 C49 130 49 121 48.5 113 Z' },
  { g: 'polpacci', lato: 'M37.5 150 C34.5 158 35 168 38 176.5 C41 178.5 45 176.5 46 170.5 C47 162.5 46.5 155 45.5 150 Z' },
];
const DIETRO_NEUTRO = [
  { lato: 'M49.5 89 C44 88.5 39 92 38.5 99.5 C38.5 106.5 43.5 110.5 49.5 108.5 Z' }, // glutei
  { lato: 'M39.5 180.5 L44.5 180.5 L44 190 L40 190 Z' }, // tallone
];
const COMUNE = [
  { el: 'ellipse', cx: 50, cy: 13.5, rx: 8.5, ry: 10.5 }, // testa
  { el: 'path', d: 'M45.5 23 L54.5 23 L55.5 31 L44.5 31 Z' }, // collo
  { el: 'ellipse', cx: 21.2, cy: 101.5, rx: 3.6, ry: 5 }, { el: 'ellipse', cx: 78.8, cy: 101.5, rx: 3.6, ry: 5 }, // mani
  { el: 'ellipse', cx: 42, cy: 195.5, rx: 5.2, ry: 3 }, { el: 'ellipse', cx: 58, cy: 195.5, rx: 5.2, ry: 3 }, // piedi
];
const SPECCHIO = 'translate(100 0) scale(-1 1)';

function Forme({ forme, dati, scelto, onTocca }) {
  return forme.map((f, i) => {
    const d = dati[f.g] || {};
    const liv = livello(d.serie || 0);
    const cls = 'corpo-m l' + liv + (d.indietro ? ' indietro' : '') + (scelto === f.g ? ' scelto' : '');
    const etichetta = `${GRUPPI[f.g]}: ${plural(d.serie || 0, 'serie', 'serie')}${d.indietro ? ', indietro rispetto alla scheda' : ''}`;
    const tocca = () => { aptico(); onTocca(f.g); };
    const tasto = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocca(); } };
    // solo la prima forma di ogni muscolo per lato è raggiungibile da tastiera
    const prima = forme.findIndex(x => x.g === f.g) === i;
    const prop = { class: cls, onClick: tocca };
    const acc = prima ? { role: 'button', tabindex: 0, 'aria-label': etichetta, onKeyDown: tasto } : { 'aria-hidden': 'true' };
    if (f.centro) return html`<path key=${i} d=${f.centro} ...${prop} ...${acc}><title>${etichetta}</title></path>`;
    return html`<g key=${i} ...${prop} ...${acc}><title>${etichetta}</title>
      <path d=${f.lato} /><path d=${f.lato} transform=${SPECCHIO} /></g>`;
  });
}

function Neutre({ forme }) {
  return html`${COMUNE.map((c, i) => c.el === 'ellipse'
    ? html`<ellipse key=${'c' + i} class="corpo-n" cx=${c.cx} cy=${c.cy} rx=${c.rx} ry=${c.ry} />`
    : html`<path key=${'c' + i} class="corpo-n" d=${c.d} />`)}
  ${forme.map((f, i) => f.centro
    ? html`<path key=${i} class="corpo-n" d=${f.centro} />`
    : html`<g key=${i} class="corpo-n"><path d=${f.lato} /><path d=${f.lato} transform=${SPECCHIO} /></g>`)}`;
}

/** Figura davanti e dietro. `dati` viene da datiCorpo. */
export function FiguraCorpo({ dati, titoloSett, onTocca = g => apriMuscolo(g, dati, titoloSett) }) {
  const indietro = Object.entries(dati).filter(([g, d]) => d.indietro && GRUPPI[g]);
  return html`<div class="corpo">
    <div class="corpo-figure">
      <figure>
        <svg viewBox="0 0 100 206" role="group" aria-label="Corpo visto davanti">
          <${Neutre} forme=${DAVANTI_NEUTRO} />
          <${Forme} forme=${DAVANTI} dati=${dati} onTocca=${onTocca} />
        </svg>
        <figcaption>Davanti</figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 100 206" role="group" aria-label="Corpo visto dietro">
          <${Neutre} forme=${DIETRO_NEUTRO} />
          <${Forme} forme=${DIETRO} dati=${dati} onTocca=${onTocca} />
        </svg>
        <figcaption>Dietro</figcaption>
      </figure>
    </div>
    <div class="corpo-legenda" aria-label="Legenda: colore più forte, più serie">
      <span class="t-caption secondary">Serie</span>
      ${LIVELLI.map((t, i) => html`<span class="corpo-chiave"><i class=${'corpo-m l' + i}></i>${t}</span>`)}
      ${indietro.length > 0 && html`<span class="corpo-chiave"><i class="corpo-m l0 indietro"></i>Indietro</span>`}
    </div>
    ${indietro.length > 0 && html`<div class="corpo-indietro">
      <b>Da recuperare:</b> ${indietro.map(([g, d]) => `${GRUPPI[g]} (${d.serie} di ${d.previste} serie previste finora)`).join(', ')}.
      Se riesci, aggiungi qualche serie nei prossimi allenamenti.
    </div>`}
    <p class="t-foot secondary center mt-8">Tocca un muscolo per vedere gli esercizi.</p>
  </div>`;
}

/* ---------- foglio del muscolo ---------- */

export function apriMuscolo(g, dati, titoloSett = 'Questa settimana') {
  apriFoglio(() => html`<${DettaglioMuscolo} g=${g} d=${dati[g] || { serie: 0, esercizi: [], previste: 0 }} titoloSett=${titoloSett} />`,
    { titolo: GRUPPI[g] || g });
}

function DettaglioMuscolo({ g, d, titoloSett }) {
  const imp = S.impostazioni();
  const pers = A.esercizi();
  const nellaScheda = [...new Set(Object.values(imp.schede).flatMap(sc => sc.righe || []).map(r => r.ex))]
    .filter(ex => gruppoDi(ex, pers) === g);
  return html`<div class="corpo-dett">
    <div class="corpo-dett-testa">
      <span class="num t-title2 w-bold">${d.serie}</span>
      <span class="t-sub secondary">serie · ${titoloSett.toLowerCase()}${d.previste ? ` · ${d.previste} previste finora` : ''}</span>
    </div>
    ${d.indietro && html`<p class="corpo-indietro">Sei un po' indietro rispetto alla scheda. Nessun problema: recupera con qualche serie in più nei prossimi giorni.</p>`}
    ${d.esercizi.length
      ? html`<div class="list">${d.esercizi.map((e, i) => html`<div key=${i} class="row">
          <div class="row-main"><div class="row-title">${e.ex}</div>
            <div class="row-sub num">${formatDayShort(parseDay(e.giorno))} · ${e.sets.map(x => (x.kg > 0 ? `${fmtNum(x.kg)} × ${x.reps}` : `${x.reps} rip.`)).join(', ')}</div></div>
          <span class="secondary num">${e.sets.length}</span></div>`)}</div>`
      : html`<${EmptyState} icon="dumbbell" title="Nessun esercizio" text="In questa settimana non hai ancora allenato questo muscolo." />`}
    ${nellaScheda.length > 0 && html`<p class="t-foot secondary mt-12">Nella tua scheda: ${nellaScheda.join(', ')}.</p>`}
  </div>`;
}
