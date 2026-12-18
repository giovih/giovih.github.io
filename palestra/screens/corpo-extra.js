// Progressi > Corpo: previsione del peso, misure del corpo e foto con la sagoma della foto precedente.

import { html, useState, useEffect, useRef } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Card, Button, Segmented, EmptyState } from '../ui/kit.js';
import { GraficoTempo } from '../ui/charts.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { useBlob, pref, setPref } from './comuni.js';
import { previsionePeso, MISURE, riepilogoMisure } from '../core/extra.js';
import { fmtKg1, fmtNum, fmtDelta, parseNum, plural } from '../core/format.js';
import { parseDay, formatDayShort, formatDayLong, cap, isoDay, addDaysIso, MESI } from '../core/dates.js';

const giornoBreve = g => formatDayShort(parseDay(g));
const meseAnno = g => { const d = parseDay(g); return `${MESI[d.getMonth()]} ${d.getFullYear()}`; };

/* =====================================================================
   Previsione del peso
   ===================================================================== */

export function Previsione({ pesi, oggi }) {
  const imp = S.impostazioni();
  const traguardo = imp.pesoTraguardo || null;
  const p = previsionePeso(pesi, oggi, traguardo);
  const scegli = () => apriTraguardo(traguardo, pesi.at(-1)?.kg);
  if (!p) {
    return pesi.length > 0 && html`<${Card} class="prev-card">
      <div class="card-head"><span class="t-headline">Previsione</span></div>
      <p class="t-sub secondary">Servono pesate su almeno una settimana per capire dove stai andando. Pesati di nuovo tra qualche giorno.</p>
    <//>`;
  }
  return html`<${Card} class="prev-card">
    <div class="card-head">
      <span class="t-headline">Se continui così</span>
      <span class="spacer"></span>
      <button type="button" class="st-action" onClick=${scegli}>${traguardo ? 'Cambia traguardo' : 'Scegli traguardo'}</button>
    </div>
    ${p.sale ? html`
      <div class="prev-righe">
        <div><span>Tra 1 mese</span><b class="num">${fmtKg1(p.tra1m)} kg</b></div>
        <div><span>Tra 3 mesi</span><b class="num">${fmtKg1(p.tra3m)} kg</b></div>
        ${p.traguardo && html`<div class="prev-traguardo"><span>Traguardo ${fmtKg1(p.traguardo.kg)} kg</span>
          <b>${p.traguardo.raggiunto ? 'Raggiunto' : `verso ${meseAnno(p.traguardo.giorno)}`}</b></div>`}
      </div>
      <p class="t-foot secondary mt-8">Al ritmo di ${fmtDelta(p.ritmo, 2)} kg a settimana (ultime 4 settimane). È una stima: conta la costanza nel mangiare.</p>`
    : html`
      <p class="t-sub">Al momento il peso non sale (${fmtDelta(p.ritmo, 2)} kg a settimana).</p>
      <p class="t-foot secondary mt-8">Per crescere serve mangiare di più: prova ad aggiungere uno spuntino al giorno (per esempio un frullato con latte, banana e avena) e guarda il consiglio sulle calorie qui sotto.</p>
      ${p.traguardo && !p.traguardo.raggiunto && html`<p class="t-foot secondary mt-4">Traguardo: ${fmtKg1(p.traguardo.kg)} kg.</p>`}`}
  <//>`;
}

function apriTraguardo(attuale, pesoOra) {
  apriFoglio(chiudi => html`<${Traguardo} attuale=${attuale} pesoOra=${pesoOra} chiudi=${chiudi} />`, { titolo: 'Traguardo di peso' });
}

function Traguardo({ attuale, pesoOra, chiudi }) {
  const [t, setT] = useState(fmtNum(attuale || Math.ceil((pesoOra || 56) + 4)));
  const salva = v => { S.salvaImpostazioni(i => ({ ...i, pesoTraguardo: v })); aptico('successo'); chiudi(); };
  return html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">Il peso a cui vuoi arrivare. L'app ti dice quando ci arrivi se continui così.</p>
    <label class="col gap-4"><span class="field-label">Traguardo (kg)</span>
      <input class="field num" inputmode="decimal" value=${t} onInput=${e => setT(e.currentTarget.value)} /></label>
    <${Button} block onClick=${() => {
      const v = parseNum(t);
      if (!(v >= 30 && v <= 200)) { toast('Scrivi un peso tra 30 e 200 kg', 'info'); return; }
      if (pesoOra && v <= pesoOra) { toast('Il traguardo deve essere più alto del peso di adesso', 'info'); return; }
      salva(Math.round(v * 10) / 10);
    }}>Salva<//>
    ${attuale && html`<${Button} kind="plain" block onClick=${() => salva(null)}>Togli il traguardo<//>`}
  </div>`;
}

/* =====================================================================
   Misure del corpo
   ===================================================================== */

export function Misure({ oggi }) {
  const lista = S.lista('misura');
  const rie = riepilogoMisure(lista);
  const conDati = MISURE.filter(m => rie[m.k]);
  const [scelta, setScelta] = useState(() => pref('misuraGrafico', 'braccio'));
  const m = rie[scelta] ? scelta : conDati[0]?.k;
  const scegli = k => { aptico(); setScelta(k); setPref('misuraGrafico', k); };
  return html`
    <div class="section-title">
      <h2>Misure</h2>
      <button type="button" class="st-action" onClick=${() => { aptico(); apriMisure(oggi); }}>Aggiungi</button>
    </div>
    ${!conDati.length ? html`<${Card}><${EmptyState} icon="target" title="Nessuna misura"
        text="Con un metro da sarta misura braccio, petto, coscia e gli altri punti una volta al mese: vedi dove stai crescendo, anche quando la bilancia si muove poco."
        action="Prendi le misure" actionIcon="plus" onAction=${() => apriMisure(oggi)} /><//>`
    : html`<${Card}>
      <div class="misure-griglia">${conDati.map(x => {
        const r = rie[x.k];
        return html`<button type="button" class=${'misura-tile' + (x.k === m ? ' on' : '')} aria-pressed=${x.k === m ? 'true' : 'false'} onClick=${() => scegli(x.k)}>
          <span class="t-foot secondary">${x.nome}</span>
          <b class="num">${fmtNum(r.ultimo)} cm</b>
          <span class=${'t-caption num ' + (r.diff > 0 ? 'accent' : 'secondary')}>${r.punti.length > 1 ? `${fmtDelta(r.diff, 1)} cm` : 'prima misura'}</span>
        </button>`;
      })}</div>
      ${m && rie[m].punti.length > 1 && html`<div class="mt-16"><${GraficoTempo} punti=${rie[m].punti}
          dominio=${[rie[m].punti[0].giorno, oggi > rie[m].punti.at(-1).giorno ? oggi : rie[m].punti.at(-1).giorno]}
          fmtY=${v => fmtNum(v)} minSpan=${2} altezza=${150}
          fumetto=${q => ({ valore: `${fmtNum(q.y)} cm`, data: cap(formatDayLong(parseDay(q.giorno))), righe: [] })}
          etichetta=${`${MISURE.find(x => x.k === m).nome}: da ${fmtNum(rie[m].primo)} a ${fmtNum(rie[m].ultimo)} centimetri.`} /></div>`}
      <p class="t-foot secondary mt-8">Ultima misura: ${giornoBreve(lista.map(x => x.giorno).sort().at(-1))}. Misura sempre nello stesso punto, al mattino, prima di allenarti.</p>
    <//>`}`;
}

function apriMisure(oggi) {
  apriFoglio(chiudi => html`<${NuoveMisure} oggi=${oggi} chiudi=${chiudi} />`, { titolo: 'Misure del corpo', alto: true });
}

function NuoveMisure({ oggi, chiudi }) {
  const esistente = S.leggi('misura', oggi) || {};
  const rie = riepilogoMisure(S.lista('misura'));
  const [val, setVal] = useState(() => Object.fromEntries(MISURE.map(m => [m.k, esistente[m.k] ? fmtNum(esistente[m.k]) : ''])));
  const salva = () => {
    const dati = { giorno: oggi };
    let n = 0;
    for (const m of MISURE) {
      const v = parseNum(val[m.k]);
      if (v > 0) {
        if (v < 10 || v > 200) { toast(`${m.nome}: scrivi i centimetri (tra 10 e 200)`, 'info'); return; }
        dati[m.k] = Math.round(v * 10) / 10; n++;
      }
    }
    if (!n) { toast('Scrivi almeno una misura', 'info'); return; }
    S.salva('misura', oggi, dati);
    aptico('successo'); toast('Misure salvate', 'checkCircle'); chiudi();
  };
  return html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">In centimetri, con un metro da sarta. Lascia vuoto quello che non misuri.</p>
    <div class="list">${MISURE.map(m => html`<label class="row misura-riga">
      <span class="row-main"><span class="row-title">${m.nome}</span><span class="row-sub">${m.aiuto}${rie[m.k] ? ` · prima ${fmtNum(rie[m.k].ultimo)}` : ''}</span></span>
      <input class="field num misura-campo" inputmode="decimal" placeholder="cm" value=${val[m.k]} aria-label=${`${m.nome} in centimetri`}
        onInput=${e => { const v = e.currentTarget.value; setVal(x => ({ ...x, [m.k]: v })); }} />
    </label>`)}</div>
    <${Button} block onClick=${salva}>Salva<//>
  </div>`;
}

/* =====================================================================
   Foto con la sagoma della foto precedente
   ===================================================================== */

export const fotocameraDisponibile = () => !!navigator.mediaDevices?.getUserMedia;

/** Fotocamera dentro l'app, con la foto precedente in trasparenza per rimettersi nella stessa posa. */
export function apriFotoGuidata(oggi, ultima) {
  apriFoglio(chiudi => html`<${FotoGuidata} oggi=${oggi} ultima=${ultima} chiudi=${chiudi} />`, { titolo: 'Foto con la sagoma', alto: true });
}

function FotoGuidata({ oggi, ultima, chiudi }) {
  const video = useRef(null);
  const [fronte, setFronte] = useState(() => pref('fotoFronte', true));
  const [stato, setStato] = useState('apre'); // apre | pronto | errore | salva
  const [velo, setVelo] = useState(() => pref('fotoVelo', 40));
  const [timer, setTimer] = useState(() => pref('fotoTimer', 5));
  const [conto, setConto] = useState(0);
  const sagoma = useBlob(ultima ? `foto/${ultima.id}` : null);

  useEffect(() => {
    let stream = null, fermo = false;
    setStato('apre');
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: fronte ? 'user' : { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
        if (fermo) { stream.getTracks().forEach(t => t.stop()); return; }
        const v = video.current;
        v.srcObject = stream; v.setAttribute('playsinline', ''); v.muted = true;
        await v.play();
        setStato('pronto');
      } catch { if (!fermo) setStato('errore'); }
    })();
    return () => { fermo = true; stream?.getTracks().forEach(t => t.stop()); };
  }, [fronte]);

  const scatta = async () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    setStato('salva');
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92));
    if (!blob) { setStato('pronto'); toast('Non sono riuscito a scattare', 'info'); return; }
    try { await A.aggiungiFoto(blob, oggi); aptico('successo'); toast('Foto salvata', 'photo'); chiudi(); }
    catch { setStato('pronto'); toast('Non sono riuscito a salvare la foto', 'info'); }
  };
  const premi = () => {
    aptico();
    if (!timer) { scatta(); return; }
    let n = timer; setConto(n);
    const giro = () => { n--; if (n <= 0) { setConto(0); scatta(); } else { aptico('leggero'); setConto(n); setTimeout(giro, 1000); } };
    setTimeout(giro, 1000);
  };

  if (stato === 'errore') {
    return html`<${EmptyState} icon="camera" title="Fotocamera non disponibile"
      text="Permetti all'app di usare la fotocamera (Impostazioni dell'iPhone) oppure aggiungi la foto dalla libreria." />`;
  }
  return html`<div class="col gap-12 foto-guida">
    <div class=${'fg-mirino' + (fronte ? ' specchio' : '')}>
      <video ref=${video} playsinline muted></video>
      ${sagoma && velo > 0 && html`<img class="fg-sagoma" src=${sagoma} alt="" style=${`opacity:${velo / 100}`} />`}
      <div class="fg-griglia" aria-hidden="true"></div>
      ${conto > 0 && html`<div class="fg-conto" aria-live="assertive">${conto}</div>`}
      ${stato === 'apre' && html`<div class="fg-conto piccolo">Apro la fotocamera...</div>`}
    </div>
    ${ultima && html`<label class="fg-velo">
      <span class="t-foot secondary">Sagoma della foto del ${giornoBreve(ultima.giorno)}</span>
      <input type="range" min="0" max="80" step="5" value=${velo} aria-label="Trasparenza della sagoma"
        onInput=${e => { const v = +e.currentTarget.value; setVelo(v); setPref('fotoVelo', v); }} />
    </label>`}
    <div class="duo">
      <${Segmented} label="Fotocamera" value=${fronte ? 'f' : 'r'} onChange=${v => { const f = v === 'f'; setFronte(f); setPref('fotoFronte', f); }}
        options=${[{ value: 'f', label: 'Davanti' }, { value: 'r', label: 'Dietro' }]} />
      <${Segmented} label="Timer" value=${timer} onChange=${v => { setTimer(v); setPref('fotoTimer', v); }}
        options=${[{ value: 0, label: 'No' }, { value: 5, label: '5 s' }, { value: 10, label: '10 s' }]} />
    </div>
    <${Button} block icon="camera" disabled=${stato !== 'pronto' || conto > 0} onClick=${premi}>${conto > 0 ? `Scatto tra ${conto}...` : stato === 'salva' ? 'Salvo...' : 'Scatta'}<//>
    <p class="t-foot secondary center">Mettiti in modo che il tuo corpo copra la sagoma: stessa distanza, stessa posa, stessa luce.</p>
  </div>`;
}
