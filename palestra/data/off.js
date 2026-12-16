// Open Food Facts: ricerca alimenti e codici a barre (dati aperti, licenza ODbL).
// Funziona direttamente dal telefono (l'API permette le richieste dal browser).

import { normalizza } from '../core/foods.js';

const BASE = 'https://world.openfoodfacts.org';
// per il codice a barre provo anche il sito italiano e la vecchia API, se il primo non risponde
const BASI_CODICE = ['https://world.openfoodfacts.org/api/v2/product/', 'https://it.openfoodfacts.org/api/v0/product/'];

/** Errore di Open Food Facts: codice 'offline' (niente internet) oppure 'server' (il sito non risponde). */
export class ErroreOFF extends Error {
  constructor(messaggio, codice) { super(messaggio); this.codice = codice; }
}
const CAMPI = 'code,product_name,product_name_it,generic_name_it,brands,nutriments,serving_size,serving_quantity,quantity,image_front_small_url,nova_group';
const cache = new Map();

const num = v => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v;
  return isFinite(n) ? n : null;
};

/** Converte un prodotto di Open Food Facts nel formato dell'app (valori per 100 g/ml). */
export function daProdottoOFF(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (kcal == null && num(n.energy_100g) != null) kcal = num(n.energy_100g) / 4.184; // kJ → kcal
  if (kcal == null) kcal = num(n['energy-kcal']);
  const nome = (p.product_name_it || p.product_name || p.generic_name_it || '').trim();
  if (!nome || kcal == null) return null;
  const marca = (Array.isArray(p.brands) ? p.brands[0] : (p.brands || '').split(',')[0] || '').trim();
  const porz = num(p.serving_quantity);
  const unita = /ml|cl|l\b/i.test(p.serving_size || p.quantity || '') && !/g\b/i.test(p.serving_size || '') ? 'ml' : 'g';
  return {
    id: 'off-' + (p.code || normalizza(nome).replace(/ /g, '-')),
    nome, marca,
    kcal: Math.round(kcal),
    prot: Math.round((num(n.proteins_100g) || 0) * 10) / 10,
    carb: Math.round((num(n.carbohydrates_100g) || 0) * 10) / 10,
    grassi: Math.round((num(n.fat_100g) || 0) * 10) / 10,
    unita,
    porzioni: porz && porz > 0 && porz < 2000 ? [{ nome: p.serving_size ? `Porzione (${p.serving_size})` : 'Porzione', g: Math.round(porz) }] : [],
    // per il voto (core/voto.js): null se il prodotto non li ha
    zuccheri: num(n.sugars_100g), fibre: num(n.fiber_100g), saturi: num(n['saturated-fat_100g']), sale: num(n.salt_100g),
    nova: num(p.nova_group),
    barcode: p.code || null,
    immagine: p.image_front_small_url || null,
    fonte: 'off',
  };
}

// Nell'app per iPhone la richiesta parte dal telefono (CapacitorHttp), non dal browser interno:
// così non ci sono blocchi del browser (CORS) e funziona come nel sito.
let pluginHttp = null;
const httpNativo = () => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  try { return (pluginHttp ||= cap.Plugins?.CapacitorHttp || cap.registerPlugin('CapacitorHttp')); } catch { return null; }
};

/** GET di un JSON. Restituisce { status, dati } senza lanciare errori per 404 (prodotto che non c'è). */
async function scarica(url, signal, attesaMs = 12000) {
  const nat = httpNativo();
  if (nat) try {
    const r = await Promise.race([
      nat.get({ url, headers: { Accept: 'application/json' }, responseType: 'json', connectTimeout: attesaMs, readTimeout: attesaMs }),
      new Promise((_, no) => setTimeout(() => no(new ErroreOFF('Open Food Facts non risponde.', 'server')), attesaMs + 1000)),
    ]);
    let dati = r?.data;
    if (typeof dati === 'string') { try { dati = JSON.parse(dati); } catch { dati = null; } }
    return { status: r?.status ?? 0, dati };
  } catch (e) {
    console.warn('CapacitorHttp', e); // se il plugin non va, provo col browser
  }
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  signal?.addEventListener?.('abort', stop);
  const t = setTimeout(stop, attesaMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    let dati = null;
    try { dati = await r.json(); } catch { /* non è un JSON */ }
    return { status: r.status, dati };
  } finally {
    clearTimeout(t);
    signal?.removeEventListener?.('abort', stop);
  }
}

async function chiedi(url, signal) {
  const { status, dati } = await scarica(url, signal);
  if (status < 200 || status >= 300 || !dati) throw new ErroreOFF('Open Food Facts non risponde (' + status + ')', 'server');
  return dati;
}

/** Cerca prodotti per nome. Restituisce [] se non c'è rete. */
export async function cercaProdotti(testo, signal) {
  const q = (testo || '').trim();
  if (q.length < 3) return [];
  const k = 'q:' + normalizza(q);
  if (cache.has(k)) return cache.get(k);
  const url = `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1`
    + `&page_size=24&sort_by=unique_scans_n&lc=it&cc=it&fields=${CAMPI}`;
  const d = await chiedi(url, signal);
  const lista = (d.products || []).map(daProdottoOFF).filter(Boolean);
  // tolgo i doppioni (stesso nome e marca)
  const visti = new Set();
  const out = lista.filter(x => { const kk = normalizza(x.nome + ' ' + x.marca); if (visti.has(kk)) return false; visti.add(kk); return true; });
  cache.set(k, out);
  return out;
}

/**
 * Prodotto da codice a barre. null se non c'è nel database.
 * Lancia ErroreOFF('offline') solo se il telefono è davvero senza rete, altrimenti ErroreOFF('server').
 */
export async function prodottoDaCodice(codice, signal) {
  const c = String(codice || '').replace(/\D/g, '');
  if (c.length < 6) return null;
  if (cache.has('c:' + c)) return cache.get('c:' + c);
  let ultimoErrore = null;
  for (const base of BASI_CODICE) {
    try {
      const { status, dati } = await scarica(`${base}${c}.json?fields=${CAMPI}`, signal);
      const trovato = dati && dati.product && (dati.status === 1 || dati.status === 'success' || status === 200);
      if (trovato) {
        const p = daProdottoOFF({ code: c, ...dati.product });
        cache.set('c:' + c, p);
        return p;
      }
      // risposta valida ma prodotto assente (Open Food Facts risponde 404 con status 0): non c'è
      if (status === 404 || (dati && (dati.status === 0 || dati.status === 'failure'))) {
        cache.set('c:' + c, null);
        return null;
      }
      ultimoErrore = new ErroreOFF('Open Food Facts non risponde (' + status + ')', 'server');
    } catch (e) {
      if (e?.name === 'AbortError' && signal?.aborted) throw e;
      ultimoErrore = e;
    }
  }
  if (navigator.onLine === false) throw new ErroreOFF('Sei offline.', 'offline');
  throw ultimoErrore instanceof ErroreOFF ? ultimoErrore : new ErroreOFF('Open Food Facts non risponde.', 'server');
}
