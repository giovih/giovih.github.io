// Cibo: ricette mie, pianificazione dei prossimi giorni e lista della spesa.
// Tutto si salva nel telefono (e online se l'account è collegato): funziona anche senza internet,
// tranne la ricerca nei prodotti del supermercato (Open Food Facts).

import { html, useState, useEffect, useRef } from '../lib/preact.js';
import * as A from '../data/actions.js';
import { cercaProdotti } from '../data/off.js';
import { Button, EmptyState, IconButton, Callout } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { ALIMENTI, PRESET, cercaLocale, normalizza } from '../core/foods.js';
import { valoriRicetta, valoriIngrediente } from '../core/ricette.js';
import { kcalDaMacro } from '../core/nutrition.js';
import { fmtNum, fmtInt, parseNum, plural } from '../core/format.js';
import { apriFuoriCasa, apriCucina, apriCosti } from './strumenti.js';
import { addDaysIso, parseDay, formatDayShort, daysBetween, isoDay, weekdayIt, GIORNI, cap } from '../core/dates.js';

const giornoBreve = g => formatDayShort(parseDay(g));

/* =====================================================================
   Riquadro nella scheda Cibo
   ===================================================================== */

/** Avviso nei giorni futuri: quello che aggiungi è un piano. */
export function AvvisoPiano() {
  return html`<div class="list piano-card mt-12"><div class="row piano-avviso"><${Icon} name="calendar" size=${18} class="accent" />
    <span class="row-main"><span class="row-title">Stai pianificando</span>
    <span class="row-sub">Quello che aggiungi qui lo trovi nel diario di quel giorno.</span></span></div></div>`;
}

/** Gli strumenti del cibo in una griglia compatta, sotto i pasti. */
export function StrumentiCibo({ giorno, oggi, onGiorno }) {
  const nRic = A.ricette().length;
  const daComprare = A.spesa(oggi).filter(v => !v.fatto).length;
  const domani = () => { onGiorno(addDaysIso(oggi, 1)); document.getElementById('pagina-cibo')?.scrollTo({ top: 0 }); };
  const voci = [
    ...(giorno > oggi ? [] : [{ nome: 'Pianifica domani', sotto: 'Scegli prima', icona: 'calendar', tinta: 'var(--tono-teal)', apri: domani }]),
    { nome: 'Ricette', sotto: nRic ? plural(nRic, 'ricetta', 'ricette') : 'Crea un piatto', icona: 'book', tinta: 'var(--tono-ambra)', apri: apriRicette },
    { nome: 'Spesa', sotto: daComprare ? `${daComprare} da comprare` : 'Dai pasti pianificati', icona: 'bag', tinta: 'var(--tono-lavanda)', apri: apriSpesa },
    { nome: 'Mangio fuori', sotto: 'Bar, fast food', icona: 'cup', tinta: 'var(--tono-rosa)', apri: () => apriFuoriCasa(giorno) },
    { nome: 'Cucina in anticipo', sotto: 'Per la settimana', icona: 'forkKnife', tinta: 'var(--accent)', apri: apriCucina },
    { nome: 'Quanto spendi', sotto: 'Costo al giorno', icona: 'chart', tinta: 'var(--tono-sabbia)', apri: apriCosti },
  ];
  return html`<div class="strumenti-griglia">
    ${voci.map(v => html`<button type="button" key=${v.nome} class="card strumento" style=${`--tinta:${v.tinta}`} onClick=${() => { aptico(); v.apri(); }}>
      <span class="str-icona"><${Icon} name=${v.icona} size=${19} /></span>
      <span class="str-nome">${v.nome}</span>
      <span class="str-sotto">${v.sotto}</span>
    </button>`)}
  </div>`;
}

/* =====================================================================
   Menu della settimana
   ===================================================================== */

export function apriMenuSettimana() {
  const oggi = weekdayIt(parseDay(isoDay()));
  const giorni = [0, 1, 2, 3, 4, 5, 6].map(i => (oggi - 1 + i) % 7 + 1);
  apriFoglio(chiudi => html`<div class="col gap-12">
    <p class="t-sub secondary" style="margin:0 4px">Pesi a crudo. Colazione, spuntino, merenda e prima di dormire li scegli dal tasto + di ogni pasto.</p>
    ${giorni.map(g => html`<div key=${g}>
      <div class="section-label" style="margin:4px 4px 6px">${cap(GIORNI[g])}${g === oggi ? ' · oggi' : ''}</div>
      <div class="list">${PRESET.filter(p => p.giorno === g).map(p => html`<div class="row" key=${p.id}>
        <span class="row-main"><span class="row-title">${p.nome}</span>
          <span class="row-sub" style="display:block;overflow:visible;-webkit-line-clamp:none">${p.pasto === 'pranzo' ? 'Pranzo' : 'Cena'} · ${p.descrizione}</span></span>
        <span class="cr-kcal num">${fmtInt(p.kcal)}</span></div>`)}</div>
    </div>`)}
    <${Button} block icon="calendar" onClick=${() => {
      const n = A.pianificaMenu(); aptico('successo'); chiudi();
      toast(n ? `${n} pasti in programma: la spesa è pronta` : 'Pranzi e cene sono già in programma', 'calendar');
    }}>Metti in programma i prossimi 7 giorni<//>
    <p class="t-foot secondary center">I pasti che hai già pianificato restano. Gli ingredienti finiscono nella lista della spesa.</p>
  </div>`, { titolo: 'Menu della settimana', alto: true });
}

/* =====================================================================
   Ricette
   ===================================================================== */

const sottoRicetta = r => { const v = valoriRicetta(r).porzione; return `${fmtInt(v.kcal)} kcal · ${fmtNum(v.prot)} g proteine a porzione · ${plural(r.porzioni || 1, 'porzione', 'porzioni')}`; };

export function apriRicette() {
  apriFoglio(() => html`<${ListaRicette} />`, { titolo: 'Le mie ricette', alto: true });
}

function ListaRicette() {
  const lista = A.ricette();
  return html`<div class="col gap-12">
    ${lista.length
      ? html`<div class="list">${lista.map(r => html`<button key=${r.id} type="button" class="row" onClick=${() => { aptico(); apriEditorRicetta(r); }}>
          <span class="row-main"><span class="row-title">${r.nome}</span><span class="row-sub">${sottoRicetta(r)}</span></span>
          <${Icon} name="chevronRight" class="chev" size=${14} /></button>`)}</div>`
      : html`<${EmptyState} icon="book" title="Nessuna ricetta" text="Crea un piatto con i suoi ingredienti: l'app calcola calorie e macro a porzione e lo trovi quando aggiungi il cibo." />`}
    <${Button} block icon="plus" onClick=${() => apriEditorRicetta(null)}>Nuova ricetta<//>
    <p class="t-foot secondary center">Per usarla: nel diario tocca + su un pasto, poi "Pasti" o cerca il nome.</p>
  </div>`;
}

export function apriEditorRicetta(ricetta) {
  apriFoglio(chiudi => html`<${EditorRicetta} ricetta=${ricetta} chiudi=${chiudi} />`, { titolo: ricetta ? 'Modifica ricetta' : 'Nuova ricetta', alto: true });
}

let chiaveIng = 0;
const conChiave = x => ({ ...x, k: ++chiaveIng, q: fmtNum(x.quantita ?? 100) });

function EditorRicetta({ ricetta, chiudi }) {
  const [nome, setNome] = useState(ricetta?.nome || '');
  const [porz, setPorz] = useState(String(ricetta?.porzioni || 1));
  const [ing, setIng] = useState(() => (ricetta?.ingredienti || []).map(conChiave));
  const [cerca, setCerca] = useState(false);
  const [conferma, setConferma] = useState(false);
  const pronta = ing.map(({ k, q, ...x }) => ({ ...x, quantita: parseNum(q) ?? 0 }));
  const n = parseNum(porz) ?? 0;
  const v = valoriRicetta({ ingredienti: pronta, porzioni: n > 0 ? n : 1 });
  const ok = nome.trim().length > 0 && pronta.length > 0 && n > 0;

  if (cerca) {
    return html`<${CercaIngrediente} onIndietro=${() => setCerca(false)}
      onScegli=${x => { setIng(l => [...l, conChiave(x)]); setCerca(false); }} />`;
  }
  const salva = () => {
    aptico('successo');
    A.salvaRicetta(ricetta?.id, { nome, porzioni: n, ingredienti: pronta });
    toast('Ricetta salvata');
    chiudi();
  };
  return html`<div class="col gap-12">
    <label class="field-label" for="ric-nome">Nome del piatto</label>
    <input id="ric-nome" class="field" placeholder="Es. Pasta al tonno della mamma" value=${nome} onInput=${e => setNome(e.currentTarget.value)} />
    <div class="row-flex gap-6">
      <label class="field-label grow" for="ric-porz">Quante porzioni fa</label>
      <${IconButton} icon="minus" label="Una porzione in meno" onClick=${() => setPorz(p => fmtNum(Math.max(1, (parseNum(p) || 1) - 1)))} />
      <input id="ric-porz" class="field num center ric-porz" inputmode="decimal" value=${porz} onInput=${e => setPorz(e.currentTarget.value)} onFocus=${e => e.currentTarget.select()} />
      <${IconButton} icon="plus" label="Una porzione in più" onClick=${() => setPorz(p => fmtNum((parseNum(p) || 0) + 1))} />
    </div>
    <div class="section-label" style="margin:8px 4px 0">Ingredienti (per tutta la ricetta)</div>
    ${ing.length > 0 && html`<div class="list">${ing.map(x => {
      const val = valoriIngrediente({ ...x, quantita: parseNum(x.q) ?? 0 });
      return html`<div key=${x.k} class="row stima-ing">
        <span class="row-main"><span class="row-title ellipsis">${x.nome}</span>
          <span class="row-sub num">${fmtInt(val.kcal)} kcal · ${fmtNum(val.prot)} g proteine</span></span>
        ${x.per100
          ? html`<input class="field num stima-g" inputmode="decimal" value=${x.q} aria-label=${'Grammi di ' + x.nome}
              onFocus=${e => e.currentTarget.select()} onInput=${e => { const q = e.currentTarget.value; setIng(l => l.map(y => (y.k === x.k ? { ...y, q } : y))); }} />
            <small class="secondary">${x.unita || 'g'}</small>`
          : html`<span class="secondary t-foot num">${fmtNum(x.quantita)} ${x.unita || ''}</span>`}
        <${IconButton} icon="xmark" size=${16} label=${'Togli ' + x.nome} onClick=${() => setIng(l => l.filter(y => y.k !== x.k))} />
      </div>`;
    })}</div>`}
    <${Button} kind="secondary" block icon="plus" onClick=${() => setCerca(true)}>Aggiungi ingrediente<//>
    <div class="card ric-tot">
      <div class="t-foot secondary">Una porzione</div>
      <div class="rounded t-title2 num">${fmtInt(v.porzione.kcal)} <small class="t-sub secondary">kcal</small></div>
      <div class="t-foot secondary num">Proteine ${fmtNum(v.porzione.prot)} g · Carboidrati ${fmtNum(v.porzione.carb)} g · Grassi ${fmtNum(v.porzione.grassi)} g</div>
      <div class="t-cap tertiary num mt-4">Tutta la ricetta: ${fmtInt(v.totale.kcal)} kcal, ${fmtNum(v.totale.prot)} g proteine</div>
    </div>
    <${Button} block disabled=${!ok} onClick=${salva}>Salva ricetta<//>
    ${ricetta && (conferma
      ? html`<${Callout} kind="warning" icon="trash" title="Eliminare la ricetta?" text="I pasti già nel diario restano."
          right=${html`<${Button} small kind="danger" onClick=${() => { A.eliminaRicetta(ricetta.id); toast('Ricetta eliminata', 'trash'); chiudi(); }}>Elimina<//>`} />`
      : html`<${Button} kind="plain" onClick=${() => setConferma(true)}><span style="color:var(--danger)">Elimina ricetta</span><//>`)}
  </div>`;
}

/** Cerca un ingrediente: alimenti di base, i tuoi alimenti, Open Food Facts, oppure a mano. */
function CercaIngrediente({ onScegli, onIndietro }) {
  const [q, setQ] = useState('');
  const [mano, setMano] = useState(false);
  const [off, setOff] = useState({ lista: [], stato: 'vuoto' });
  const timer = useRef(null);
  useEffect(() => {
    clearTimeout(timer.current);
    const t = q.trim();
    if (t.length < 3) { setOff({ lista: [], stato: 'vuoto' }); return; }
    const ctrl = new AbortController();
    setOff(o => ({ ...o, stato: 'cerco' }));
    timer.current = setTimeout(async () => {
      try { setOff({ lista: await cercaProdotti(t, ctrl.signal), stato: 'ok' }); }
      catch (e) { if (e.name !== 'AbortError') setOff({ lista: [], stato: 'errore' }); }
    }, 450);
    return () => { clearTimeout(timer.current); ctrl.abort(); };
  }, [q]);

  if (mano) return html`<${IngredienteAMano} nome=${q} onScegli=${onScegli} onIndietro=${() => setMano(false)} />`;

  const daAl = al => ({
    nome: al.marca ? `${al.nome} · ${al.marca}` : al.nome, quantita: al.porzioni?.[0]?.g || 100, unita: al.unita || 'g',
    per100: { kcal: al.kcal, prot: al.prot, carb: al.carb, grassi: al.grassi },
  });
  const qn = normalizza(q);
  const miei = q ? A.recenti(60).filter(c => c.per100 && normalizza(c.nome).includes(qn)).slice(0, 5) : [];
  const base = q ? cercaLocale(q, ALIMENTI, 12) : [];
  const riga = (titolo, sotto, fn, k) => html`<button key=${k} type="button" class="row" onClick=${() => { aptico(); fn(); }}>
    <span class="row-main"><span class="row-title ellipsis">${titolo}</span><span class="row-sub ellipsis">${sotto}</span></span>
    <${Icon} name="plus" size=${18} class="accent" /></button>`;
  return html`<div class="col gap-12">
    <button type="button" class="back-btn" onClick=${onIndietro}><${Icon} name="chevronLeft" />Torna alla ricetta</button>
    <div class="search"><${Icon} name="search" />
      <input type="search" placeholder="Cerca un ingrediente" value=${q} onInput=${e => setQ(e.currentTarget.value)} aria-label="Cerca ingrediente" autofocus />
    </div>
    ${miei.length > 0 && html`<div class="section-label">I tuoi alimenti</div><div class="list">${miei.map((c, i) =>
      riga(c.nome, `${fmtInt(c.per100.kcal)} kcal per 100 ${c.unita || 'g'}`, () => onScegli({ nome: c.nome, quantita: c.quantita || 100, unita: c.unita || 'g', per100: c.per100 }), 'm' + i))}</div>`}
    ${base.length > 0 && html`<div class="section-label">Alimenti · valori per 100 g</div><div class="list">${base.map((al, i) =>
      riga(al.nome, `${fmtInt(al.kcal)} kcal · P ${fmtNum(al.prot)} · C ${fmtNum(al.carb)} · G ${fmtNum(al.grassi)}`, () => onScegli(daAl(al)), 'b' + i))}</div>`}
    ${off.stato === 'cerco' && html`<div class="list"><div class="row"><span class="spinner"></span><span class="secondary t-sub">Cerco nei prodotti del supermercato…</span></div></div>`}
    ${off.stato === 'errore' && html`<p class="t-foot secondary">Open Food Facts non risponde (forse sei offline): usa gli alimenti di base o scrivilo a mano.</p>`}
    ${off.stato === 'ok' && off.lista.length > 0 && html`<div class="section-label">Open Food Facts</div><div class="list">${off.lista.map((al, i) =>
      riga(al.nome, [al.marca, `${fmtInt(al.kcal)} kcal per 100 ${al.unita}`].filter(Boolean).join(' · '), () => onScegli(daAl(al)), 'o' + i))}</div>`}
    <${Button} kind="secondary" block icon="pencil" onClick=${() => setMano(true)}>Scrivi a mano<//>
  </div>`;
}

function IngredienteAMano({ nome: n0, onScegli, onIndietro }) {
  const [v, setV] = useState({ nome: n0 || '', g: '100', kcal: '', prot: '', carb: '', grassi: '' });
  const set = k => e => setV({ ...v, [k]: e.currentTarget.value });
  const n = k => parseNum(String(v[k])) ?? 0;
  const kcal = n('kcal') || kcalDaMacro({ prot: n('prot'), carb: n('carb'), grassi: n('grassi') });
  const ok = v.nome.trim() && n('g') > 0 && kcal > 0;
  const campo = (k, label, unita) => html`<label class="campo-macro"><span>${label}</span>
    <span class="row-flex gap-6"><input class="field num" inputmode="decimal" value=${v[k]} onInput=${set(k)} placeholder="0" aria-label=${label} /><small>${unita}</small></span></label>`;
  const scegli = () => {
    const f = 100 / n('g');
    onScegli({ nome: v.nome.trim(), quantita: n('g'), unita: 'g', per100: { kcal: Math.round(kcal * f), prot: n('prot') * f, carb: n('carb') * f, grassi: n('grassi') * f } });
  };
  return html`<div class="col gap-12">
    <button type="button" class="back-btn" onClick=${onIndietro}><${Icon} name="chevronLeft" />Indietro</button>
    <label class="field-label" for="ing-nome">Ingrediente</label>
    <input id="ing-nome" class="field" value=${v.nome} onInput=${set('nome')} placeholder="Es. Tonno sott'olio" />
    <div class="griglia-macro">
      ${campo('g', 'Quantità', 'g')}${campo('kcal', 'Calorie', 'kcal')}${campo('prot', 'Proteine', 'g')}${campo('carb', 'Carboidrati', 'g')}${campo('grassi', 'Grassi', 'g')}
    </div>
    <p class="t-foot secondary">Scrivi i valori per la quantità indicata (li trovi sull'etichetta: se sono per 100 g lascia 100).</p>
    <${Button} block disabled=${!ok} onClick=${scegli}>Aggiungi alla ricetta<//>
  </div>`;
}

/* =====================================================================
   Lista della spesa
   ===================================================================== */

export function apriSpesa() {
  apriFoglio(() => html`<${ListaSpesa} />`, { titolo: 'Lista della spesa', alto: true });
}

function ListaSpesa() {
  const [, setVer] = useState(0);
  const oggi = isoDay();
  const voci = A.spesa();
  const fatte = voci.filter(v => v.fatto).length;
  const spunta = (v) => { aptico(v.fatto ? 'leggero' : 'successo'); A.spuntaSpesa(v.chiave, !v.fatto); setVer(x => x + 1); };
  if (!voci.length) {
    return html`<${EmptyState} icon="bag" title="Lista vuota"
      text="Pianifica i pasti dei prossimi giorni (nel diario del cibo, freccia a destra o Pianifica domani): qui trovi tutto quello che serve, da spuntare quando lo compri." />`;
  }
  const quando = v => v.giorni.map(g => (daysBetween(oggi, g) === 0 ? 'oggi' : daysBetween(oggi, g) === 1 ? 'domani' : giornoBreve(g))).join(', ');
  return html`<div class="col gap-12">
    <p class="t-sub secondary">Dai pasti pianificati da oggi in poi. ${fatte ? `${fatte} di ${voci.length} prese.` : ''}</p>
    <div class="list">${voci.map(v => html`<button key=${v.chiave} type="button" class=${'row spesa-riga' + (v.fatto ? ' fatto' : '')}
        role="checkbox" aria-checked=${v.fatto ? 'true' : 'false'} onClick=${() => spunta(v)}>
      <span class="spesa-check">${v.fatto && html`<${Icon} name="checkBold" size=${14} />`}</span>
      <span class="row-main"><span class="row-title">${v.nome}</span><span class="row-sub">Per ${quando(v)}</span></span>
      ${v.quantita ? html`<span class="secondary num">${fmtNum(Math.round(v.quantita))} ${v.unita}</span>` : v.volte > 1 ? html`<span class="secondary num">x${v.volte}</span>` : null}
    </button>`)}</div>
    ${fatte > 0 && html`<${Button} kind="plain" onClick=${() => { A.azzeraSpesa(); setVer(x => x + 1); }}>Togli tutte le spunte<//>`}
    <p class="t-foot secondary center">Le quantità sono la somma dei pasti pianificati: controlla cosa hai già in casa.</p>
  </div>`;
}
