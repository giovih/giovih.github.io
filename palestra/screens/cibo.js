// Scheda "Cibo": calorie e macro del giorno, acqua e creatina, i sei pasti con gli alimenti.

import { apriMiMancano } from './strumenti.js';
import { html, useState, useEffect } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Page, Card, ProgressRing, Bar, IconButton } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { aptico } from '../ui/haptics.js';
import { useOggi } from './comuni.js';
import { AcquaCreatina } from './oggi.js';
import { apriAggiungi, apriModificaCibo } from './aggiungi-cibo.js';
import { apriCosaMangio } from './cosa-mangio.js';
import { AvvisoPiano, StrumentiCibo } from './cibo-piano.js';
import { apriDieta } from './dieta.js';
import { PASTI, nomePasto, obiettivoPasto } from '../core/foods.js';
import { quota, totali } from '../core/nutrition.js';
import { fmtInt, fmtNum } from '../core/format.js';
import { addDaysIso, parseDay, weekdayIt, GIORNI, MESI, cap, daysBetween, isoDay } from '../core/dates.js';
import { sedutaInPalestra } from '../core/settings.js';
import { giornoDiScuola } from '../core/acqua.js';
import { toast } from '../ui/overlay.js';

function titoloGiorno(g, oggi) {
  const diff = daysBetween(oggi, g);
  if (diff === 0) return 'Oggi';
  if (diff === -1) return 'Ieri';
  if (diff === 1) return 'Domani';
  const d = parseDay(g);
  return `${cap(GIORNI[weekdayIt(d)])} ${d.getDate()} ${MESI[d.getMonth()]}`;
}

function Riepilogo({ giorno }) {
  const imp = S.impostazioni();
  const o = imp.obiettivi;
  const t = A.totaliGiorno(giorno);
  const mancano = o.kcalMin - t.kcal;
  return html`<${Card} class="cibo-riep">
    <div class="cr-top">
      <${ProgressRing} value=${quota(t.kcal, o.kcalMin)} size=${118} stroke=${12} label=${`Calorie mangiate: ${t.kcal} su ${o.kcalMin}`}>
        <div>
          <div class="rounded num cr-kcal-big">${fmtInt(t.kcal)}</div>
          <div class="t-cap secondary">kcal</div>
        </div>
      <//>
      <div class="cr-testo">
        <div class="t-foot secondary">${mancano > 0 ? 'Ti mancano' : t.kcal <= o.kcalMax ? 'Obiettivo raggiunto' : 'Sopra l\'obiettivo di'}</div>
        <div class="rounded t-title1 num">${mancano > 0 ? fmtInt(mancano) : t.kcal <= o.kcalMax ? fmtInt(t.kcal) : fmtInt(t.kcal - o.kcalMax)}<small class="t-sub secondary"> kcal</small></div>
        <div class="t-foot secondary num">Obiettivo ${fmtInt(o.kcalMin)}-${fmtInt(o.kcalMax)} kcal</div>
        ${mancano > 100 && html`<button type="button" class="cr-arriva" onClick=${() => { aptico(); apriMiMancano(giorno, mancano); }}>
          Come arrivarci<${Icon} name="chevronRight" size=${12} /></button>`}
      </div>
    </div>
    <div class="macro-row mt-16">
      <div class="macro"><div class="macro-top"><b>Proteine</b><span>${fmtInt(t.prot)} di ${o.proteine} g</span></div><${Bar} value=${quota(t.prot, o.proteine)} color="var(--dato-prot)" label="Proteine" /></div>
      <div class="macro"><div class="macro-top"><b>Carboidrati</b><span>${fmtInt(t.carb)} di ${o.carboidrati} g</span></div><${Bar} value=${quota(t.carb, o.carboidrati)} color="var(--tono-ambra)" label="Carboidrati" /></div>
      <div class="macro"><div class="macro-top"><b>Grassi</b><span>${fmtInt(t.grassi)} di ${o.grassi} g</span></div><${Bar} value=${quota(t.grassi, o.grassi)} color="var(--tono-lavanda)" label="Grassi" /></div>
    </div>
  <//>`;
}

function Pasto({ p, giorno, vai, allenamento }) {
  const voci = A.cibiDelGiorno(giorno).filter(c => c.pasto === p.key);
  const t = totali(voci);
  const ieri = voci.length ? [] : A.pastoDiIeri(giorno, p.key);
  const solito = A.solito(p.key);
  const ob = obiettivoPasto(p.key, S.impostazioni().obiettivi);
  const sotto = p.key === 'pranzo' ? (allenamento ? 'Pre-allenamento' : null) : p.key === 'merenda' ? (allenamento ? 'Post-allenamento' : null)
    : p.key === 'spuntino' && giornoDiScuola(giorno, A.giorno(giorno).scuola) ? 'A scuola' : null;
  return html`<section class="card flush pasto" aria-label=${p.nome}>
    <div class="pasto-testa">
      <span class="pasto-icona"><${Icon} name=${p.icona} size=${18} /></span>
      <div class="grow">
        <div class="t-headline pasto-nome">${p.nome}${sotto && html`<span class="pasto-quando">${sotto}</span>`}</div>
        <div class="t-foot secondary num pasto-sotto">
          ${voci.length
            ? html`<span>${fmtInt(t.kcal)} di ${fmtInt(ob.kcal)} kcal</span><span>${fmtInt(t.prot)} di ${ob.prot} g prot.</span>`
            : html`<span>Obiettivo ${fmtInt(ob.kcal)} kcal</span><span>${ob.prot} g prot.</span>`}
        </div>
      </div>
      ${voci.length > 0 && html`<div class="pasto-anelli">
        <${ProgressRing} value=${quota(t.kcal, ob.kcal)} size=${38} stroke=${5} color="var(--accent)" label=${`Calorie del pasto: ${fmtInt(t.kcal)} su ${fmtInt(ob.kcal)}`}><span class="pa-lettera">K</span><//>
        <${ProgressRing} value=${quota(t.prot, ob.prot)} size=${38} stroke=${5} color="var(--dato-prot)" label=${`Proteine del pasto: ${fmtInt(t.prot)} su ${ob.prot} grammi`}><span class="pa-lettera">P</span><//>
      </div>`}
      <${IconButton} icon="plus" label=${'Aggiungi a ' + p.nome} onClick=${() => apriAggiungi(giorno, p.key, vai)} />
    </div>
    ${voci.map(c => html`<button type="button" class="row voce-cibo" onClick=${() => { aptico(); apriModificaCibo(c); }}>
      ${c.foto ? html`<img class="cr-img" src=${c.foto} alt="" />` : html`<span class="cr-img vuota"><${Icon} name=${c.fonte === 'preset' ? 'list' : c.fonte === 'ricetta' ? 'book' : c.fonte === 'off' ? 'barcode' : c.fonte === 'ai' ? 'camera' : 'forkKnife'} size=${16} /></span>`}
      <span class="row-main">
        <span class="row-title ellipsis">${c.nome}</span>
        <span class="row-sub ellipsis">${c.pianificato && html`<span class="tag-piano">Pianificato</span> `}${[c.quantita ? `${fmtNum(c.quantita)} ${c.unita || 'g'}` : c.porzioni && c.porzioni !== 1 ? `${fmtNum(c.porzioni)} porzioni` : null, `${fmtNum(c.prot)} g proteine`].filter(Boolean).join(' · ')}</span>
      </span>
      <span class="cr-kcal num">${fmtInt(c.kcal)}</span>
      ${c.pianificato && giorno <= isoDay() && html`<span role="button" tabindex="0" class="conferma-piano" aria-label=${'Ho mangiato ' + c.nome}
        onClick=${e => { e.stopPropagation(); aptico('successo'); A.confermaCibo(c.id); toast('Segnato come mangiato'); }}><${Icon} name="check" size=${16} /></span>`}
    </button>`)}
    ${!voci.length && solito && html`<button type="button" class="row copia solito" onClick=${() => {
      aptico('successo');
      const n = A.aggiungiSolito(giorno, p.key);
      toast(`Aggiunto il solito: ${n} ${n === 1 ? 'alimento' : 'alimenti'}`, 'checkCircle');
    }}>
      <${Icon} name="plus" size=${18} class="accent" />
      <span class="row-main"><span class="row-title accent">Aggiungi il solito</span><span class="row-sub">${solito.voci.map(c => c.nome).join(', ')} · ${fmtInt(totali(solito.voci).kcal)} kcal</span></span>
    </button>`}
    ${voci.length > 0 && !A.soloUgualeAlSolito(giorno, p.key) && html`<button type="button" class="row copia piccola" onClick=${() => {
      aptico('successo');
      const n = A.salvaSolito(giorno, p.key);
      toast(`Salvato come il solito (${n} ${n === 1 ? 'alimento' : 'alimenti'})`, 'checkCircle');
    }}>
      <${Icon} name="star" size=${15} class="accent" />
      <span class="row-main"><span class="row-title accent">${solito ? 'Aggiorna il solito' : 'Salva come il solito'}</span></span>
    </button>`}
    ${!voci.length && ieri.length > 0 && html`<button type="button" class="row copia" onClick=${() => {
      aptico('successo');
      const n = A.copiaPasto(addDaysIso(giorno, -1), giorno, p.key);
      toast(`Copiati ${n} ${n === 1 ? 'alimento' : 'alimenti'} da ieri`, 'copy');
    }}>
      <${Icon} name="copy" size=${18} class="accent" />
      <span class="row-main"><span class="row-title accent">Copia da ieri</span><span class="row-sub">${ieri.map(c => c.nome).join(', ')}</span></span>
    </button>`}
  </section>`;
}

export function Cibo({ hidden, vai }) {
  const oggi = useOggi();
  const [giorno, setGiorno] = useState(oggi);
  // a mezzanotte, se stavi guardando "oggi", passo al giorno nuovo
  useEffect(() => { setGiorno(g => (daysBetween(g, oggi) === 1 ? oggi : g)); }, [oggi]);
  // dall'agenda si apre il cibo di un giorno preciso
  useEffect(() => {
    const f = e => {
      const { scheda, sotto } = e.detail || {};
      if (scheda === 'cibo' && /^\d{4}-\d{2}-\d{2}$/.test(sotto || '')) setGiorno(sotto > isoDay() ? isoDay() : sotto);
    };
    addEventListener('vai-sotto', f);
    return () => removeEventListener('vai-sotto', f);
  }, []);
  const allenamento = !!sedutaInPalestra(S.impostazioni(), weekdayIt(parseDay(giorno)));
  const ultimo = addDaysIso(oggi, 7); // si pianifica fino a una settimana avanti
  const cambia = n => { aptico(); setGiorno(g => (n > 0 && g >= ultimo ? g : addDaysIso(g, n))); };

  const azioni = html`
    <${IconButton} icon="chevronLeft" label="Giorno precedente" onClick=${() => cambia(-1)} />
    <${IconButton} icon="chevronRight" label="Giorno successivo" onClick=${() => cambia(1)} style=${giorno >= ultimo ? 'opacity:.3;pointer-events:none' : null} />`;

  return html`<${Page} id="cibo" hidden=${hidden} title="Cibo" caption=${titoloGiorno(giorno, oggi)} actions=${azioni}>
    <${Riepilogo} giorno=${giorno} />
    <button type="button" class="card cm-apri mt-12" onClick=${() => { aptico(); apriDieta(); }}>
      <span class="cm-apri-icona"><${Icon} name="list" size=${20} /></span>
      <span class="row-main"><span class="row-title">La mia dieta</span><span class="row-sub">Cosa mangiare oggi, settimana e regole</span></span>
      <${Icon} name="chevronRight" class="chev" size=${14} />
    </button>
    <button type="button" class="card cm-apri mt-12" onClick=${() => { aptico(); apriCosaMangio(giorno); }}>
      <span class="cm-apri-icona"><${Icon} name="sparkles" size=${20} /></span>
      <span class="row-main"><span class="row-title">Cosa mangio?</span><span class="row-sub">Idee pronte con kcal e proteine</span></span>
      <${Icon} name="chevronRight" class="chev" size=${14} />
    </button>
    ${giorno > oggi && html`<${AvvisoPiano} />`}
    <div class="section-title"><h2>Pasti</h2></div>
    <div class="pasti">
      ${PASTI.map(p => html`<${Pasto} key=${p.key} p=${p} giorno=${giorno} vai=${vai} allenamento=${allenamento} />`)}
    </div>
    ${giorno <= oggi && html`<div class="section-title"><h2>Acqua e creatina</h2></div><${AcquaCreatina} giorno=${giorno} />`}
    <div class="section-title"><h2>Strumenti</h2></div>
    <${StrumentiCibo} giorno=${giorno} oggi=${oggi} onGiorno=${setGiorno} />
    ${giorno !== oggi && html`<div class="center mt-16"><button type="button" class="btn btn-plain" onClick=${() => setGiorno(oggi)}>Torna a oggi</button></div>`}
  <//>`;
}

export { nomePasto };
