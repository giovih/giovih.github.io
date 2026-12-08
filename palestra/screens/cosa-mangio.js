// "Cosa mangio?": una chat che propone 2-3 idee per un pasto, con kcal e macro, e le aggiunge al diario con un tocco.
// Le idee sono calcolate sul telefono (core/suggerimenti.js): gratis, senza internet, senza chiavi.

import { html, useState, useRef, useEffect } from '../lib/preact.js';
import * as S from '../data/store.js';
import * as A from '../data/actions.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio, toast } from '../ui/overlay.js';
import { aptico } from '../ui/haptics.js';
import { PASTI, nomePasto, pastoPerOra } from '../core/foods.js';
import { proponi, capisci, obiettivoIdea, mangiatiDiRecente, ideaColazioneId, quantitaTesto } from '../core/suggerimenti.js';
import { fmtInt } from '../core/format.js';
import { isoDay } from '../core/dates.js';

const SCORCIATOIE = ['Altre idee', 'Qualcosa di dolce', 'Qualcosa di salato', 'Veloce, senza cucinare', 'Più proteine'];

export function apriCosaMangio(giorno, pasto = null) {
  apriFoglio(chiudi => html`<${CosaMangio} giorno=${giorno} pastoIniziale=${pasto} chiudi=${chiudi} />`, { titolo: 'Cosa mangio?', alto: true });
}

/** Le proposte per un pasto, partendo dai dati dell'app. */
function calcola(giorno, pasto, testo, escludi, giro) {
  const oggi = isoDay();
  const ob = S.impostazioni().obiettivi;
  const vociGiorno = A.cibiDelGiorno(giorno);
  const adesso = giorno === oggi ? pastoPerOra() : null;
  const recenti = mangiatiDiRecente(S.lista('cibo'), giorno, 3);
  const prima = (capisci(testo).pasto || pasto) === 'colazione' && giorno === oggi && !escludi.size ? ideaColazioneId(oggi, recenti, oggi) : null;
  const base = { obiettivo: null, recenti, escludi, testo, seme: `${giorno}|${giro}`, prima };
  const p = capisci(testo).pasto || pasto; // "a cena qualcosa con…" cambia il pasto
  const r = proponi({ ...base, pasto: p, obiettivo: obiettivoIdea(p, ob, vociGiorno, adesso) });
  return { ...r, giorno: A.totaliGiorno(giorno), ob };
}

/** Frase di apertura della risposta. */
function intro(r) {
  const o = r.obiettivo;
  const parti = [];
  if (r.nonTrovato.length) parti.push(`Non ho idee con ${r.nonTrovato.join(' e ')} per questo pasto, ma eccone altre.`);
  if (r.capito.senza.length) parti.push(`Senza ${r.capito.senza.join(' e ')}.`);
  const nome = nomePasto(r.pasto).toLowerCase();
  if (o.giaMangiato > 0) parti.push(`Per ${nome} hai già ${fmtInt(o.giaMangiato)} kcal: ti propongo circa ${fmtInt(o.kcal)} kcal in più, con almeno ${o.prot} g di proteine.`);
  else parti.push(`Per ${nome} ti servono circa ${fmtInt(o.kcal)} kcal e ${o.prot} g di proteine.`);
  const manca = r.ob.kcalMin - r.giorno.kcal;
  if (manca > 0) parti.push(`Oggi sei a ${fmtInt(r.giorno.kcal)} kcal su ${fmtInt(r.ob.kcalMin)}.`);
  else parti.push('L\'obiettivo di oggi è raggiunto: queste sono idee in più se hai ancora fame.');
  return parti.join(' ');
}

function CosaMangio({ giorno, pastoIniziale }) {
  const [pasto, setPasto] = useState(pastoIniziale || (giorno === isoDay() ? pastoPerOra() : 'pranzo'));
  const [messaggi, setMessaggi] = useState([]); // { ruolo: 'io'|'idee', testo, r }
  const [testo, setTesto] = useState('');
  const [aggiunte, setAggiunte] = useState({});
  const mostrate = useRef(new Set());
  const giro = useRef(0);
  const ultimaRichiesta = useRef('');
  const fine = useRef(null);
  // mostro l'inizio della nuova risposta (la frase e la prima idea), non la fine
  const inFondo = () => requestAnimationFrame(() => {
    const r = [...(fine.current?.parentElement?.querySelectorAll('.cm-risposta') || [])].at(-1);
    const prima = r?.previousElementSibling?.classList.contains('io') ? r.previousElementSibling : r;
    prima?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });

  const rispondi = (p, richiesta, domanda = null) => {
    let r = calcola(giorno, p, richiesta, mostrate.current, giro.current);
    if (!r.idee.length) { // finite: ricomincio da capo
      mostrate.current = new Set();
      r = calcola(giorno, p, richiesta, mostrate.current, ++giro.current);
    }
    giro.current++;
    for (const i of r.idee) mostrate.current.add(i.id);
    if (r.pasto !== p) setPasto(r.pasto);
    setMessaggi(m => [...m, ...(domanda ? [{ ruolo: 'io', testo: domanda }] : []), { ruolo: 'idee', testo: intro(r), r }].slice(-30));
    inFondo();
  };

  // prima risposta appena si apre
  useEffect(() => { rispondi(pasto, ''); }, []);

  const cambiaPasto = p => {
    if (p === pasto) return;
    aptico();
    setPasto(p);
    mostrate.current = new Set();
    ultimaRichiesta.current = '';
    rispondi(p, '', nomePasto(p));
  };

  const invia = t => {
    const q = (t ?? testo).trim();
    if (!q) return;
    aptico();
    setTesto('');
    // "altre idee" ripete l'ultima richiesta escludendo quelle già viste
    const altre = /^(altre|altro|ancora|ne vorrei altre|cambia)/i.test(q);
    const richiesta = altre ? ultimaRichiesta.current : q;
    if (!altre) ultimaRichiesta.current = q;
    rispondi(pasto, richiesta, q);
  };

  const aggiungi = (idea, p, k) => {
    aptico('successo');
    for (const x of idea.voci) {
      A.aggiungiCibo(giorno, p, {
        nome: x.nome, kcal: x.kcal, prot: x.prot, carb: x.carb, grassi: x.grassi,
        quantita: x.quantita, unita: x.unita, per100: x.per100, fonte: 'db', rif: x.rif,
        descrizione: `Idea: ${idea.nome}`,
      });
    }
    setAggiunte(a => ({ ...a, [k]: true }));
    toast(`Aggiunto a ${nomePasto(p)}: ${idea.voci.length} alimenti`, 'checkCircle');
  };

  return html`<div class="cosa-mangio">
    <div class="cm-pasti" role="tablist" aria-label="Pasto">
      ${PASTI.map(p => html`<button type="button" role="tab" aria-selected=${p.key === pasto} key=${p.key}
        class=${'cm-pasto' + (p.key === pasto ? ' on' : '')} onClick=${() => cambiaPasto(p.key)}>${p.key === 'spuntino' ? 'Spuntino' : p.nome}</button>`)}
    </div>

    <div class="chat cm-chat" aria-live="polite">
      ${messaggi.map((m, i) => m.ruolo === 'io'
        ? html`<div class="bolla io" key=${i}>${m.testo}</div>`
        : html`<div key=${i} class="cm-risposta">
            <div class="bolla coach">${m.testo}</div>
            ${m.r.idee.map((idea, j) => html`<${Idea} key=${j} idea=${idea} pasto=${m.r.pasto}
              fatta=${aggiunte[`${i}-${j}`]} onAggiungi=${() => aggiungi(idea, m.r.pasto, `${i}-${j}`)} />`)}
          </div>`)}
      <div ref=${fine} class="chat-fine"></div>
    </div>

    <div class="cm-scorciatoie">
      ${SCORCIATOIE.map(s => html`<button type="button" class="domanda" key=${s} onClick=${() => invia(s)}>${s}</button>`)}
    </div>
    <div class="cm-scrivi">
      <input type="text" maxlength="200" enterkeyhint="send" placeholder="Es. cena con pollo, senza latte" value=${testo}
        aria-label="Cosa ti va di mangiare" onInput=${e => setTesto(e.currentTarget.value)}
        onKeyDown=${e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); invia(); } }} />
      <button type="button" class="invia" disabled=${!testo.trim()} onClick=${() => invia()} aria-label="Invia">
        <${Icon} name="arrowUp" size=${18} strokeWidth=${2.6} />
      </button>
    </div>
  </div>`;
}

function Idea({ idea, pasto, fatta, onAggiungi }) {
  const t = idea.tot;
  return html`<div class="card cm-idea">
    <div class="cm-idea-testa">
      <div class="t-headline grow">${idea.nome}</div>
      <div class="cm-kcal num"><b>${fmtInt(t.kcal)}</b> kcal</div>
    </div>
    <div class="cm-macro num">
      <span><i style="background:var(--dato-prot)"></i>Proteine <b>${fmtInt(t.prot)} g</b></span>
      <span><i style="background:var(--tono-ambra)"></i>Carboidrati <b>${fmtInt(t.carb)} g</b></span>
      <span><i style="background:var(--tono-lavanda)"></i>Grassi <b>${fmtInt(t.grassi)} g</b></span>
    </div>
    <ul class="cm-voci">${idea.voci.map(x => html`<li key=${x.rif}><span>${quantitaTesto(x)}</span><span class="num secondary">${fmtInt(x.kcal)} kcal</span></li>`)}</ul>
    <button type="button" class=${'btn btn-small ' + (fatta ? 'btn-secondary' : 'btn-primary')} disabled=${fatta} onClick=${onAggiungi}>
      <${Icon} name=${fatta ? 'check' : 'plus'} size=${16} /> ${fatta ? 'Aggiunta al diario' : `Aggiungi a ${nomePasto(pasto)}`}
    </button>
  </div>`;
}
