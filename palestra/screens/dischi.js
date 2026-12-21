// Calcolatore dei dischi: scrivi il peso e vedi quali dischi mettere per lato sul bilanciere.

import { html, useState } from '../lib/preact.js';
import * as S from '../data/store.js';
import { Segmented, Button } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { fmtNum } from '../core/format.js';
import { calcolaDischi, raggruppa, DISCHI_STANDARD, BILANCIERI } from '../core/dischi.js';

const LARGO = { 25: 15, 20: 14, 15: 12, 10: 10, 5: 8, 2.5: 7, 1.25: 6 };
const ALTO = { 25: 100, 20: 100, 15: 92, 10: 80, 5: 58, 2.5: 46, 1.25: 38 };
const classeDisco = kg => 'disco disco-' + String(kg).replace('.', '-');

/** Impostazioni del calcolatore (bilanciere e dischi della tua palestra). */
export function impDischi() {
  const d = S.impostazioni().dischi || {};
  const disponibili = Array.isArray(d.disponibili) && d.disponibili.length ? d.disponibili.map(Number) : DISCHI_STANDARD;
  return { bilanciere: Number(d.bilanciere) || 20, disponibili };
}

/** Disegno del bilanciere carico, visto di fronte. */
export function DisegnoBilanciere({ perLato, piccolo }) {
  const W = 320, H = 120, cy = 60, colX = 116;
  const spazio = W / 2 - (W / 2 - colX) - 8; // da 8 al collare
  const largh = perLato.map(d => LARGO[d] || 8);
  const tot = largh.reduce((a, b) => a + b + 1.5, 0);
  const sc = tot > spazio ? spazio / tot : 1;
  const lato = segno => {
    let x = segno < 0 ? colX : W - colX;
    return perLato.map((d, i) => {
      const w = largh[i] * sc, h = ALTO[d] || 50;
      const x0 = segno < 0 ? x - w : x;
      x = segno < 0 ? x - w - 1.5 * sc : x + w + 1.5 * sc;
      return html`<rect class=${classeDisco(d)} x=${x0.toFixed(1)} y=${(cy - h / 2).toFixed(1)} width=${w.toFixed(1)} height=${h} rx=${Math.min(3, w / 2).toFixed(1)} />`;
    });
  };
  return html`<svg class=${'bil-svg' + (piccolo ? ' piccolo' : '')} viewBox=${piccolo ? `${W - colX - 26} 8 104 104` : `0 0 ${W} ${H}`} aria-hidden="true">
    <rect class="bil-barra" x="2" y=${cy - 3} width=${W - 4} height="6" rx="3" />
    <rect class="bil-presa" x=${colX + 8} y=${cy - 2.5} width=${W - 2 * colX - 16} height="5" rx="2.5" />
    <rect class="bil-collare" x=${colX - 0} y=${cy - 9} width="6" height="18" rx="2" />
    <rect class="bil-collare" x=${W - colX - 6} y=${cy - 9} width="6" height="18" rx="2" />
    ${lato(-1)}${lato(1)}
  </svg>`;
}

/** Testo breve "20 + 5 + 1,25" per lato. */
export function testoDischi(perLato) {
  return perLato.length ? raggruppa(perLato).map(g => (g.n > 1 ? `${g.n}×` : '') + fmtNum(g.kg)).join(' + ') : 'solo bilanciere';
}

function Calcolatore({ kgIniziale }) {
  const imp0 = impDischi();
  const [testo, setTesto] = useState(kgIniziale > 0 ? fmtNum(kgIniziale) : '');
  const [bar, setBar] = useState(imp0.bilanciere);
  const [disp, setDisp] = useState(imp0.disponibili);
  const kg = parseFloat(String(testo).replace(',', '.'));
  const r = calcolaDischi(kg, bar, disp);

  const salva = (b, d) => S.salvaImpostazioni(i => ({ ...i, dischi: { bilanciere: b, disponibili: d } }));
  const cambiaBar = b => { aptico(); setBar(b); salva(b, disp); };
  const cambiaDisco = d => {
    aptico();
    const nuovi = disp.includes(d) ? disp.filter(x => x !== d) : [...disp, d].sort((a, b) => b - a);
    if (!nuovi.length) return;
    setDisp(nuovi); salva(bar, nuovi);
  };
  const passo = delta => {
    aptico();
    const base = Number.isFinite(kg) ? kg : bar;
    setTesto(fmtNum(Math.max(bar, Math.round((base + delta) / 1.25) * 1.25)));
  };

  return html`<div class="col gap-12 dischi">
    <div class="dischi-peso">
      <button type="button" class="dischi-passo" aria-label="Meno 2,5 kg" onClick=${() => passo(-2.5)}><${Icon} name="minus" size=${18} /></button>
      <label class="dischi-campo">
        <input class="field num" inputmode="decimal" placeholder=${fmtNum(bar)} value=${testo} aria-label="Peso totale in kg"
          onInput=${e => setTesto(e.currentTarget.value)} />
        <span>kg totali</span>
      </label>
      <button type="button" class="dischi-passo" aria-label="Più 2,5 kg" onClick=${() => passo(2.5)}><${Icon} name="plus" size=${18} /></button>
    </div>

    <div class="card dischi-card">
      <${DisegnoBilanciere} perLato=${r.perLato} />
      ${!Number.isFinite(kg) || kg <= 0
        ? html`<p class="t-sub secondary center">Scrivi il peso totale, bilanciere compreso.</p>`
        : r.sotto
          ? html`<p class="t-sub secondary center">Il bilanciere da solo pesa già ${fmtNum(bar)} kg.</p>`
          : html`<div class="dischi-lato">
              <span class="t-caption secondary">Per ogni lato</span>
              <div class="dischi-lista">${r.perLato.length
                ? raggruppa(r.perLato).map(g => html`<span class="dischi-pill"><i class=${classeDisco(g.kg)}></i>${g.n > 1 ? `${g.n} × ` : ''}${fmtNum(g.kg)} kg</span>`)
                : html`<span class="dischi-pill">Nessun disco: solo bilanciere</span>`}</div>
              ${!r.esatto && html`<p class="t-foot dischi-avviso"><${Icon} name="info" size=${14} />Con i tuoi dischi arrivi a ${fmtNum(r.caricato)} kg, non a ${fmtNum(kg)}.</p>`}
            </div>`}
    </div>

    <div class="field-label">Bilanciere</div>
    <${Segmented} label="Peso del bilanciere" value=${bar} onChange=${cambiaBar}
      options=${BILANCIERI.map(b => ({ value: b, label: `${b} kg` }))} />

    <div class="field-label">Dischi della tua palestra</div>
    <div class="dischi-scelta" role="group" aria-label="Dischi disponibili">
      ${DISCHI_STANDARD.map(d => html`<button type="button" class=${'dischi-tasto' + (disp.includes(d) ? ' on' : '')}
        aria-pressed=${disp.includes(d) ? 'true' : 'false'} onClick=${() => cambiaDisco(d)}>${fmtNum(d)}</button>`)}
    </div>
    <p class="t-foot secondary" style="margin:0 4px">Togli i dischi che nella tua palestra non ci sono: il calcolo usa solo gli altri.</p>
  </div>`;
}

/** Apre il calcolatore, eventualmente con un peso già scritto. */
export function apriDischi(kg) {
  apriFoglio(() => html`<${Calcolatore} kgIniziale=${Number(kg) || 0} />`, { titolo: 'Dischi da caricare', alto: true });
}
