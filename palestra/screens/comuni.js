// Funzioni comuni alle schermate.

import { html, useState, useEffect } from '../lib/preact.js';
import { isoDay } from '../core/dates.js';
import * as S from '../data/store.js';
import { PALETTE, STILI } from '../core/settings.js';
import { TECNICA } from '../core/tecnica.js';
import { Icon } from '../ui/icons.js';
import { apriFoglio } from '../ui/overlay.js';

/** Ora corrente che si aggiorna ogni `ms` (per orologi e conti alla rovescia). */
export function useOra(ms = 1000, attivo = true) {
  const [ora, setOra] = useState(() => Date.now());
  useEffect(() => {
    if (!attivo) return;
    const t = setInterval(() => setOra(Date.now()), ms);
    const vis = () => { if (!document.hidden) setOra(Date.now()); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [ms, attivo]);
  return ora;
}

/** Giorno di oggi che cambia anche a mezzanotte se l'app resta aperta. */
export function useOggi() {
  const ora = useOra(30000);
  return isoDay(new Date(ora));
}

/** Colore CSS di un tono. */
export const coloreTono = tono => `var(--tono-${tono || 'ambra'})`;

/** Applica il tema (auto, scuro, chiaro) e il colore della barra di stato. */
export function applicaTema(tema, palette = 'classico', stile = 'sport') {
  const root = document.documentElement;
  const st = STILI.find(x => x.id === stile) || STILI[0];
  root.dataset.stile = st.id;
  if (tema === 'scuro' || tema === 'chiaro') root.dataset.tema = tema;
  else delete root.dataset.tema;
  const pal = PALETTE.find(p => p.id === palette) || PALETTE[0];
  if (pal.id === 'classico' || st.colori) delete root.dataset.palette; // i design con i loro colori ignorano la palette
  else root.dataset.palette = pal.id;
  if (st.colori) {
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute('content', st.sfondo);
    return;
  }
  const scuro = tema === 'scuro' || (tema !== 'chiaro' && matchMedia('(prefers-color-scheme: dark)').matches);
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
    if (tema === 'auto') {
      m.setAttribute('content', m.getAttribute('media')?.includes('dark') ? pal.scuro : pal.chiaro);
    } else {
      m.setAttribute('content', scuro ? pal.scuro : pal.chiaro);
    }
  }
}

/** Apre il selettore di file (foto) e restituisce il file scelto. */
export function scegliFile({ accept = 'image/*', capture } = {}) {
  return new Promise(ok => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    if (capture) i.setAttribute('capture', capture);
    i.style.display = 'none';
    i.onchange = () => { ok(i.files?.[0] || null); i.remove(); };
    document.body.appendChild(i);
    i.click();
  });
}

/** Scarica un file sul telefono (o apre la condivisione su iPhone). */
export async function salvaFile(nome, testo, tipo = 'application/json') {
  const blob = new Blob([testo], { type: tipo });
  const file = new File([blob], nome, { type: tipo });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e?.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

/**
 * Indirizzo di una foto salvata sul telefono, o null se non c'è (ancora).
 * Riprova quando l'archivio cambia: così una foto scaricata dal cloud compare da sola.
 */
export function useBlob(key) {
  const [url, setUrl] = useState(null);
  const ver = url ? 0 : S.getVersione();
  useEffect(() => {
    let vivo = true;
    if (!key) { setUrl(null); return; }
    S.urlDiBlob(key).then(u => { if (vivo) setUrl(u); }).catch(() => {});
    return () => { vivo = false; };
  }, [key, ver]);
  return url;
}

/** Preferenze di visualizzazione di questo telefono (es. ultima sezione aperta). Mai dati importanti. */
export function pref(chiave, def) {
  try { const v = localStorage.getItem('palestra-pref-' + chiave); return v == null ? def : JSON.parse(v); } catch { return def; }
}
export function setPref(chiave, valore) {
  try { localStorage.setItem('palestra-pref-' + chiave, JSON.stringify(valore)); } catch { /* niente */ }
}

/**
 * Altezza della tastiera di iOS (0 se chiusa). Su iPhone la tastiera copre la pagina invece di accorciarla:
 * con visualViewport so quanto spazio resta e sposto in su la barra per scrivere.
 */
export function useTastiera() {
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const f = () => {
      const h = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const v = h > 80 ? Math.round(h) : 0;
      setKb(v);
      document.documentElement.classList.toggle('tastiera-aperta', v > 0);
    };
    vv.addEventListener('resize', f);
    vv.addEventListener('scroll', f);
    return () => {
      vv.removeEventListener('resize', f);
      vv.removeEventListener('scroll', f);
      document.documentElement.classList.remove('tastiera-aperta');
    };
  }, []);
  return kb;
}

/** Nome di un esercizio: quello che sta tra parentesi in fondo è un dettaglio, più piccolo e tenue. */
export function NomeEx({ nome }) {
  const m = /^(.+?)\s*\(([^()]+)\)$/.exec(nome || '');
  return m ? html`${m[1]} <small class="ex-par">${m[2]}</small>` : nome;
}

/* ---------- come si fa un esercizio ---------- */

export const haTecnica = nome => !!TECNICA[nome];

/** Foglio con attrezzo, mani, altezze, posizione e movimento di un esercizio della scheda. */
export function apriTecnica(nome) {
  const t = TECNICA[nome];
  if (!t) return;
  apriFoglio(() => html`<div class="col gap-12">
    <div class="regola"><span class="co-icon"><${Icon} name="dumbbell" /></span>
      <div><div class="t-headline">Cosa ti serve</div><p class="t-sub secondary mt-4">${t.presa}</p></div></div>
    <div class="regola"><span class="co-icon"><${Icon} name="info" /></span>
      <div><div class="t-headline">Come si fa</div><p class="t-sub secondary mt-4">${t.come}</p></div></div>
  </div>`, { titolo: nome });
}

/* ---------- ordine degli esercizi: pallini ---------- */

const COLORI_BLOCCO = ['var(--accent)', 'var(--tono-ambra)', 'var(--tono-teal)'];

/** Pallino del blocco: stesso colore = scambiabili; lucchetto = va fatto in quel punto. */
export function Pallino({ b }) {
  if (!b) return null;
  return b.fisso ? html`<span class="ord-fisso" role="img" aria-label="Da fare in questo punto"><${Icon} name="lock" size=${11} /></span>`
    : html`<span class="ord-pallino" role="img" aria-label=${`Pallino ${b.n + 1}: si scambia con quelli dello stesso colore`} style=${`background:${COLORI_BLOCCO[b.n % 3]}`}></span>`;
}

/** Spiegazione dei pallini. */
export const LegendaOrdine = ({ fissi }) => html`<div class="ord-legenda">
  <span class="ord-pallini" aria-hidden="true">${COLORI_BLOCCO.map(c => html`<i style=${`background:${c}`}></i>`)}</span>
  <span class="grow"><b>Stesso colore</b> = puoi scambiarli. Finisci un colore prima di passare al prossimo.${fissi && html` <span class="ord-fisso"><${Icon} name="lock" size=${11} /></span> = resta lì.`}</span>
</div>`;
