// Operazioni dell'app (usate dalle schermate). Tutto passa dall'archivio locale:
// funziona senza internet e viene sincronizzato quando c'è rete.

import * as S from './store.js';
import { uuid } from './store.js';
import { isoDay, addDaysIso, weekdayIt, parseDay } from '../core/dates.js';
import { settimanaProgramma } from '../core/cycle.js';
import { storico, suggerisci, statistiche, recordBattuti, serieFatte, confronto, rampaRientro, trovaRientro, giaAPesoPieno, ultimaVolta, recordPersonali, tipoRecord, forzaStimata } from '../core/progression.js';
import { bloccoVoce, CALENDARIO_BASE, PARTENZA, SCHEDE, calendarioVariante, inVariante, rigaPropria, recuperoDi, attrezzoDi, gruppoDi, trovaEsercizio, RIGA_NUOVA, rigaNuova, misuraDi, misuraVoce, sistemaSuperserie, compagnoSuperserie, inSuperserie } from '../core/scheda.js';
import { sedutaDelGiorno } from '../core/settings.js';
import { tappeAcqua } from '../core/acqua.js';
import { totali, OBIETTIVI_BASE } from '../core/nutrition.js';
import { PRESET } from '../core/foods.js';
import { slug } from '../core/migrate.js';
import { listaSpesa } from '../core/ricette.js';

/* =====================================================================
   Letture
   ===================================================================== */

export const esercizi = () => S.lista('esercizio');

export function sessioni() {
  return [...S.lista('sessione')].sort((a, b) => (b.data || '').localeCompare(a.data || ''));
}
/** Sedute vere: senza i carichi di riferimento inseriti a mano (servono solo come "serie precedente"). */
export const sessioniVere = () => sessioni().filter(s => !s.riferimento);
export const sessioneAttiva = () => sessioni().find(s => !s.fine) || null;
export const sessioniDelGiorno = giorno => sessioni().filter(s => s.fine && isoDay(new Date(s.data)) === giorno);

export function settimana(giorno = isoDay()) {
  return settimanaProgramma(S.impostazioni().inizioProgramma, giorno);
}

/** Seduta prevista per un giorno (codice) o null se riposo. */
export function sedutaPrevista(giorno = isoDay()) {
  return sedutaDelGiorno(S.impostazioni(), weekdayIt(parseDay(giorno)));
}

export function cibiDelGiorno(giorno) {
  return S.lista('cibo').filter(c => c.giorno === giorno).sort((a, b) => (a.ora || '').localeCompare(b.ora || ''));
}
export const totaliGiorno = giorno => totali(cibiDelGiorno(giorno));

export function giorno(g) {
  return { acquaMl: 0, creatina: false, nota: '', ...(S.leggi('giorno', g) || {}), id: g };
}

export function pesi() {
  return S.lista('peso').map(p => ({ giorno: p.giorno || p.id, kg: +p.kg })).filter(p => p.kg > 0)
    .sort((a, b) => a.giorno.localeCompare(b.giorno));
}
export const pesoAttuale = () => pesi().at(-1) || null;

export const diario = () => [...S.lista('diario')].sort((a, b) => (b.giorno || '').localeCompare(a.giorno || ''));
export const foto = () => [...S.lista('foto')].sort((a, b) => (a.giorno || '').localeCompare(b.giorno || '') || (a.id || '').localeCompare(b.id || ''));
export const preferiti = () => [...S.lista('preferito')].sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));

/** Cibi usati di recente (unici per nome), dal più recente. */
export function recenti(max = 25) {
  const visti = new Set(), out = [];
  const tutti = [...S.lista('cibo')].sort((a, b) => (b.ora || b.giorno || '').localeCompare(a.ora || a.giorno || ''));
  for (const c of tutti) {
    const k = (c.nome || '').toLowerCase();
    if (!k || visti.has(k)) continue;
    visti.add(k);
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}

/* =====================================================================
   Allenamento
   ===================================================================== */

/** Recupero da usare per il timer: media dell'intervallo, arrotondata a 15 s. */
export const recuperoSecondi = v => Math.round(((+v.recMin || 90) + (+v.recMax || +v.recMin || 90)) / 2 / 15) * 15;

/**
 * Cosa fare in un certo giorno per un esercizio: doppia progressione dall'ultimo peso usato.
 * Solo se il rientro graduale è acceso e c'è stata una pausa vera, nelle prime 3 settimane i carichi sono ridotti.
 */
function suggerimento(riga, nome, eq, sedute, giorno, scarico) {
  const misura = misuraVoce(riga);
  const r = S.impostazioni().rientro && !scarico ? trovaRientro(giorniAllenamento(), giorno) : null;
  if (r) {
    const prima = [], dopo = [];
    for (const s of sedute) if (s.data) (isoDay(new Date(s.data)) < r.ritorno ? prima : dopo).push(s);
    const hPrima = storico(prima, nome, misura);
    const rampa = giaAPesoPieno(hPrima, storico(dopo, nome, misura)) ? null : rampaRientro(riga, hPrima, eq, r.n);
    if (rampa) return rampa;
  }
  return suggerisci({ ...riga, partenza: riga.partenza ?? PARTENZA[nome] }, storico(sedute, nome, misura), eq, scarico);
}

/** Il rientro graduale: acceso o no, e la pausa trovata (null = nessuna pausa recente). */
export const statoRientro = () => ({ acceso: !!S.impostazioni().rientro, pausa: trovaRientro(giorniAllenamento(), isoDay()) });

/** Accende o spegne il rientro graduale. Vale subito, anche per le serie ancora da fare dell'allenamento in corso. */
export function impostaRientro(si) {
  S.salvaImpostazioni(i => ({ ...i, rientro: !!si }));
  ricalcolaSuggerimenti();
}

/** Rifà le proposte dell'allenamento in corso. Le serie fatte e i numeri scritti da te non si toccano, gli allenamenti finiti nemmeno. */
export function ricalcolaSuggerimenti() {
  const att = sessioneAttiva();
  if (!att) return;
  const sedute = sessioni().filter(x => x.id !== att.id);
  modSessione(att.id, s => {
    for (const v of s.voci) {
      if (v.sets.every(x => x.fatto)) continue;
      const sug = suggerimento(v, v.ex, v.eq, sedute, isoDay(new Date(s.data)), !!s.scarico);
      Object.assign(v, { sugKg: sug.kg, sugReps: sug.reps, msg: sug.msg, tipo: sug.tipo });
    }
  });
}

/** All'avvio: un allenamento aperto con una versione vecchia può avere ancora i pesi ridotti. */
export function togliRampaVecchia() {
  if (!S.impostazioni().rientro && sessioneAttiva()?.voci.some(v => v.tipo === 'rampa')) ricalcolaSuggerimenti();
}

/** L'ultima volta che hai fatto un esercizio prima di una seduta (niente scarico, se si può): la stessa per allenamento e riepilogo. */
export function voltaPrima(sedute, s, ex, misura) {
  const prima = sedute.filter(x => x.fine && x.id !== s.id && x.data < s.data);
  return ultimaVolta(prima.filter(x => !x.scarico), ex, null, misura) || ultimaVolta(prima, ex, null, misura);
}

function creaVoce(r0, sedute, w, pers) { // w: { giorno, scarico }
  // la misura (ripetizioni o secondi) viene dalla riga: se manca sono ripetizioni, come prima (le schede vecchie non cambiano)
  const misura = misuraVoce(r0);
  const r = { ...r0, misura, ...recuperoDi(r0, S.impostazioni()) };
  const eq = attrezzoDi(r.ex, pers);
  const sug = suggerimento(r, r.ex, eq, sedute, w.giorno, w.scarico);
  return {
    ex: r.ex, eq, gruppo: gruppoDi(r.ex, pers), ...(misura === 'sec' ? { misura } : {}),
    serie: r.serie, min: r.min, max: r.max, recMin: r.recMin, recMax: r.recMax,
    ss: r.ss ?? null, drop: !!r.drop, ...(r.conferma ? { conferma: r.conferma } : {}), ...(r.partenza ? { partenza: r.partenza } : {}),
    pulita: true, nota: '',
    sugKg: sug.kg, sugReps: sug.reps, msg: sug.msg, tipo: sug.tipo,
    sets: sug.reps.map(() => ({ kg: null, reps: null, fatto: false })),
  };
}

export const NOME_LIBERO = 'Allenamento libero';

/** Inizia un allenamento da una scheda, oppure vuoto (codice null = allenamento libero). Restituisce l'id. */
export function avviaAllenamento(codice) {
  const att = sessioneAttiva();
  if (att) return att.id;
  const imp = S.impostazioni();
  const sc = codice ? imp.schede[codice] : null;
  if (codice && !sc) return null;
  const w = { ...settimana(), giorno: isoDay() };
  const sedute = sessioni();
  const pers = esercizi();
  const id = uuid();
  S.salva('sessione', id, {
    data: new Date().toISOString(), fine: null, codice: sc ? codice : null,
    nome: sc ? sc.nome : NOME_LIBERO, tono: sc ? sc.tono : 'ambra', libero: !sc,
    settimana: w.n, ciclo: w.ciclo, scarico: w.scarico,
    voci: sc ? sc.righe.map(r => creaVoce(r, sedute, w, pers)) : [],
  });
  return id;
}

const modSessione = (id, fn) => S.modifica('sessione', id, s => { fn(s); return s; });

/**
 * Valore mostrato in una serie: quello scritto o il suggerimento.
 * Se in una serie prima hai scritto un peso più alto di quello proposto (o non c'era una proposta), vale anche per le serie dopo.
 */
export function valoriSerie(v, i) {
  const x = v.sets[i] || {};
  const scritto = v.sets.slice(0, i).findLast(y => y.kg != null)?.kg;
  const sugReps = v.sugReps?.[i] ?? v.sugReps?.at?.(-1) ?? v.min;
  return {
    kg: x.kg ?? (scritto != null && (v.sugKg == null || scritto > v.sugKg) ? scritto : v.sugKg) ?? null,
    reps: x.reps ?? sugReps ?? null,
    kgSuggerito: x.kg == null,
    repsSuggerito: x.reps == null,
  };
}

export function aggiornaSerie(id, vi, si, patch) {
  modSessione(id, s => { Object.assign(s.voci[vi].sets[si], patch); });
}

/**
 * Spunta (o toglie la spunta) a una serie. Se i campi sono vuoti usa i valori suggeriti.
 * @returns {{fatto:boolean, recupero:number|null, prossimo:string|null, serveKg:boolean}}
 */
export function spuntaSerie(id, vi, si) {
  const s = S.leggi('sessione', id);
  const v = s?.voci[vi];
  if (!v) return { fatto: false, recupero: null, prossimo: null, serveKg: false };
  const x = v.sets[si];
  if (x.fatto) {
    aggiornaSerie(id, vi, si, { fatto: false });
    return { fatto: false, recupero: null, prossimo: null, serveKg: false };
  }
  const val = valoriSerie(v, si);
  if (val.kg == null && v.eq !== 'cl') return { fatto: false, recupero: null, prossimo: null, serveKg: true };
  aggiornaSerie(id, vi, si, { kg: val.kg ?? 0, reps: val.reps ?? v.min, fatto: true });

  // Superserie: si passa subito all'esercizio collegato, il recupero arriva a fine coppia.
  const succ = s.voci[vi + 1];
  if (inSuperserie(s.voci, vi, 1)) {
    return { fatto: true, recupero: null, prossimo: succ.ex, serveKg: false };
  }
  const dopo = s.voci[vi];
  const restanti = dopo.sets.some((y, j) => j !== si && !y.fatto);
  let prossimo = null;
  if (inSuperserie(s.voci, vi, -1) && restanti) prossimo = s.voci[vi - 1].ex;
  else if (restanti) prossimo = v.ex;
  else prossimo = s.voci.slice(vi + 1).find(w => w.sets.some(y => !y.fatto))?.ex || null;
  return { fatto: true, recupero: recuperoSecondi(v), prossimo, serveKg: false, ex: v.ex };
}

/**
 * Cambia il recupero di un esercizio (secondi): vale subito nell'allenamento e resta salvato per le volte dopo
 * (in tutte le schede dove c'è quell'esercizio).
 */
export function impostaRecupero(id, ex, secondi) {
  const sec = Math.max(15, Math.min(600, Math.round(+secondi / 5) * 5));
  if (!ex || !(sec > 0)) return null;
  if (id) modSessione(id, s => { for (const v of s.voci) if (v.ex === ex) { v.recMin = sec; v.recMax = sec; } });
  S.salvaImpostazioni(imp => {
    imp.recuperi = { ...(imp.recuperi || {}), [ex]: sec };
    for (const sc of Object.values(imp.schede)) for (const r of sc.righe) if (r.ex === ex) delete r.recMio;
    return imp;
  });
  return sec;
}

/** Torna al recupero della scheda per un esercizio (toglie quello scelto da te). */
export function togliRecuperoMio(ex) {
  S.salvaImpostazioni(imp => { if (imp.recuperi) delete imp.recuperi[ex]; return imp; });
}

/** Toglie tutti i recuperi salvati per esercizio: tornano quelli della scheda, anche nell'allenamento aperto. */
export function ripristinaRecuperi() {
  S.salvaImpostazioni(imp => { imp.recuperi = {}; return imp; });
  const att = sessioneAttiva(), imp = S.impostazioni();
  if (att) modSessione(att.id, s => {
    for (const v of s.voci) {
      const riga = rigaPropria(imp, v.ex, misuraVoce(v), s.codice);
      if (riga) Object.assign(v, recuperoDi(riga, imp));
    }
  });
}

/**
 * La serie appena spuntata è un nuovo record? Confronta con tutte le sedute di prima (anche Hevy)
 * e con le serie già fatte oggi nello stesso esercizio. La prima volta che fai un esercizio non conta.
 * @returns {{ex:string, kg:number, reps:number, tipo:'peso'|'forza'|'reps', e1rm:number}|null}
 */
export function recordSerie(id, vi, si) {
  const s = S.leggi('sessione', id);
  const v = s?.voci[vi];
  const x = v?.sets[si];
  if (!x?.fatto || !(x.reps > 0)) return null;
  const prima = sessioni().filter(y => y.fine && y.id !== id);
  const misura = misuraVoce(v);
  const r0 = recordPersonali(prima).get(v.ex);
  if (!r0 || misuraVoce(r0) !== misura) return null; // prima volta (o prima con l'altra misura)
  const oggi = { ...s, fine: s.data, voci: [{ ...v, sets: v.sets.filter((_, j) => j !== si) }] };
  const rec = recordPersonali([...prima, oggi]).get(v.ex);
  const tipo = tipoRecord(rec, { kg: +x.kg || 0, reps: +x.reps });
  const e1rm = misura === 'sec' ? 0 : Math.round(forzaStimata(+x.kg || 0, +x.reps) * 10) / 10;
  return tipo ? { ex: v.ex, kg: +x.kg || 0, reps: +x.reps, tipo, ...(misura === 'sec' ? { misura } : {}), e1rm } : null;
}

export function aggiungiSerie(id, vi) {
  modSessione(id, s => { s.voci[vi].sets.push({ kg: null, reps: null, fatto: false }); });
}
export function rimuoviSerie(id, vi) {
  modSessione(id, s => {
    const sets = s.voci[vi].sets;
    if (sets.length > 1) sets.pop();
  });
}
export function impostaNota(id, vi, nota) { modSessione(id, s => { s.voci[vi].nota = nota; }); }
export function impostaPulita(id, vi, pulita) { modSessione(id, s => { s.voci[vi].pulita = pulita; }); }

/** Accende o spegne la superserie di una coppia, solo per questo allenamento (es. panca occupata). */
export function impostaSuperserie(id, vi, attiva) {
  modSessione(id, s => {
    const j = compagnoSuperserie(s.voci, vi);
    if (j < 0) return;
    for (const k of [vi, j]) { if (attiva) delete s.voci[k].ssNo; else s.voci[k].ssNo = true; }
  });
}

/** Sostituisce un esercizio (attrezzo occupato) mantenendo serie, ripetizioni e recupero. */
export function sostituisciEsercizio(id, vi, nome, ancheScheda = false) {
  const s0 = S.leggi('sessione', id);
  const vecchio = s0?.voci[vi]?.ex;
  if (!vecchio) return;
  const pers = esercizi();
  const sedute = sessioni();
  modSessione(id, s => {
    const v = s.voci[vi];
    const eq = attrezzoDi(nome, pers);
    const fatte = v.sets.filter(x => x.fatto).length;
    if (fatte >= v.sets.length) return; // tutte le serie sono già fatte: niente da sostituire
    const resto = v.sets.length - fatte;
    // se cambia la misura (es. da ripetizioni a secondi) cambio anche l'intervallo
    const misura = misuraDi(nome, pers);
    // l'intervallo di ripetizioni e il recupero sono quelli dell'esercizio nuovo (es. Military press manubri 8-10), se è in una scheda
    const propria = rigaPropria(S.impostazioni(), nome, misura, s.codice);
    const base = propria ? { min: propria.min, max: propria.max }
      : misura === misuraVoce(v) ? { min: v.min, max: v.max } : { min: rigaNuova(misura).min, max: rigaNuova(misura).max };
    Object.assign(base, recuperoDi(propria || { ex: nome, recMin: v.recMin, recMax: v.recMax }, S.impostazioni()));
    delete v.partenza;
    if (propria?.conferma) base.conferma = propria.conferma;
    const sug = suggerimento({ serie: resto, ...base, misura }, nome, eq, sedute, isoDay(new Date(s.data)), s.scarico);
    const nuova = { ...structuredClone(v), ex: nome, eq, gruppo: gruppoDi(nome, pers), serie: resto, nota: '', pulita: true, ...base, misura,
      sugKg: sug.kg, sugReps: sug.reps, msg: sug.msg, tipo: sug.tipo,
      sets: Array.from({ length: Math.max(resto, sug.reps.length) }, () => ({ kg: null, reps: null, fatto: false })) };
    const blocco = bloccoVoce(s, v);
    if (blocco) nuova.blocco = blocco;
    if (fatte === 0) {
      s.voci[vi] = nuova;
    } else {
      // le serie già fatte restano all'esercizio di prima (storico separato), le altre passano a quello nuovo, subito dopo
      v.sets = v.sets.filter(x => x.fatto);
      v.serie = fatte;
      s.voci.splice(vi + 1, 0, nuova);
    }
  });
  if (ancheScheda && s0.codice) {
    S.salvaImpostazioni(imp => {
      const r = imp.schede[s0.codice]?.righe.find(r => r.ex === vecchio);
      if (r) {
        const misura = misuraDi(nome, esercizi());
        if (misura !== misuraVoce(r)) Object.assign(r, { min: rigaNuova(misura).min, max: rigaNuova(misura).max });
        r.ex = nome;
        if (misura === 'sec') r.misura = 'sec'; else delete r.misura;
      }
      return imp;
    });
  }
}

/** Crea un esercizio personalizzato. */
export function creaEsercizio(nome, gruppo, eq, misura = 'reps') {
  const n = nome.trim();
  if (!n) return null;
  if (trovaEsercizio(n, esercizi())) { impostaMisura(n, misura); return n; }
  S.salva('esercizio', 'ex-' + slug(n), { nome: n, gruppo, eq, ...(misura === 'sec' ? { misura } : {}) });
  return n;
}

/** Ricorda come segni un esercizio (ripetizioni o secondi), anche per quelli del catalogo. */
export function impostaMisura(nome, misura) {
  const pers = esercizi();
  if (misuraDi(nome, pers) === misura && !pers.some(e => e.nome === nome && e.misura && e.misura !== misura)) return;
  const mio = pers.find(e => e.nome === nome);
  const id = mio?.id || 'ex-' + slug(nome);
  S.salva('esercizio', id, { ...(mio ? { nome: mio.nome, gruppo: mio.gruppo, eq: mio.eq } : { nome, gruppo: gruppoDi(nome, pers), eq: attrezzoDi(nome, pers) }), misura });
}

/* ---------- modifiche all'allenamento in corso ---------- */

const settimanaDi = s => ({ giorno: isoDay(new Date(s.data)), scarico: !!s.scarico });

/** Aggiunge un esercizio in fondo (o dopo la posizione "dopo"), con i carichi suggeriti dallo storico. */
export function aggiungiEsercizio(id, nome, dopo = null, misura = null) {
  const s0 = S.leggi('sessione', id);
  if (!s0 || !nome) return;
  const pers = esercizi();
  const m = misura || misuraDi(nome, pers);
  const voce = creaVoce({ ex: nome, ...rigaNuova(m), misura: m }, sessioni().filter(x => x.id !== id), settimanaDi(s0), pers);
  modSessione(id, s => {
    if (dopo == null || dopo >= s.voci.length - 1) s.voci.push(voce);
    else s.voci.splice(dopo + 1, 0, voce);
  });
}

/** Toglie un esercizio dall'allenamento di oggi (anche con serie già fatte: la conferma la chiede la schermata). */
export function rimuoviEsercizio(id, vi) {
  modSessione(id, s => {
    if (!s.voci[vi]) return;
    s.voci.splice(vi, 1);
    sistemaSuperserie(s.voci);
  });
}

/** Sposta un esercizio su (delta -1) o giù (+1). */
export function spostaEsercizio(id, vi, delta) {
  modSessione(id, s => {
    const j = vi + delta;
    if (!s.voci[vi] || j < 0 || j >= s.voci.length) return;
    [s.voci[vi], s.voci[j]] = [s.voci[j], s.voci[vi]];
    sistemaSuperserie(s.voci);
  });
}

/** Attrezzo occupato: l'esercizio in posizione j si fa adesso, prima di quello in posizione i (solo per questo allenamento). */
export function anticipaEsercizio(id, j, i) {
  modSessione(id, s => {
    if (!s.voci[j] || !s.voci[i] || j === i) return;
    if (j > i) s.voci.splice(i, 0, ...s.voci.splice(j, 1));
    else s.voci.splice(j, 0, ...s.voci.splice(i, 1)); // l'altro è già prima: scendo io
    sistemaSuperserie(s.voci);
  });
}

/**
 * Cambia la scheda dell'allenamento in corso (codice null = allenamento libero).
 * Gli esercizi con serie già fatte restano (solo le serie fatte), poi arrivano quelli della nuova scheda.
 */
export function cambiaScheda(id, codice) {
  const s0 = S.leggi('sessione', id);
  if (!s0 || s0.fine) return;
  const sc = codice ? S.impostazioni().schede[codice] : null;
  if (codice && !sc) return;
  const sedute = sessioni().filter(x => x.id !== id);
  const pers = esercizi();
  const w = settimanaDi(s0);
  modSessione(id, s => {
    const tenute = s.voci.filter(v => v.sets.some(x => x.fatto)).map(v => {
      const sets = v.sets.filter(x => x.fatto);
      return { ...v, sets, serie: sets.length };
    });
    s.codice = sc ? codice : null;
    s.nome = sc ? sc.nome : NOME_LIBERO;
    s.tono = sc ? sc.tono : 'ambra';
    s.libero = !sc;
    s.voci = sistemaSuperserie([...tenute, ...(sc ? sc.righe.map(r => creaVoce(r, sedute, w, pers)) : [])]);
  });
}

const TONI = ['ambra', 'teal', 'rosa', 'lavanda', 'sabbia'];

/** Salva gli esercizi di un allenamento (di solito libero e già finito) come nuova scheda. Restituisce il codice. */
export function salvaComeScheda(id, nome) {
  const s = S.leggi('sessione', id);
  const n = String(nome || '').trim().slice(0, 40);
  if (!s || !n) return null;
  const righe = sistemaSuperserie(s.voci.filter(v => v.sets.length).map(v => ({
    ex: v.ex, serie: Math.min(8, Math.max(1, v.sets.length)),
    min: +v.min || RIGA_NUOVA.min, max: Math.max(+v.max || RIGA_NUOVA.max, +v.min || RIGA_NUOVA.min),
    recMin: +v.recMin || RIGA_NUOVA.recMin, recMax: Math.max(+v.recMax || +v.recMin || RIGA_NUOVA.recMax, +v.recMin || RIGA_NUOVA.recMin),
    ss: v.ss ?? null, drop: !!v.drop, ...(misuraVoce(v) === 'sec' ? { misura: 'sec' } : {}),
  })));
  if (!righe.length) return null;
  const cod = 'M' + Date.now().toString(36);
  S.salvaImpostazioni(imp => {
    const mie = Object.values(imp.schede).filter(x => x.mia).length;
    imp.schede[cod] = { nome: n, sotto: 'Scheda tua', tono: TONI[mie % TONI.length], mia: true, righe };
    return imp;
  });
  return cod;
}

/** Elimina una scheda creata da te (lo storico degli allenamenti resta). */
export function eliminaScheda(cod) {
  S.salvaImpostazioni(imp => {
    if (!imp.schede[cod]?.mia) return imp;
    delete imp.schede[cod];
    for (let d = 1; d <= 7; d++) if (imp.calendario[d] === cod) imp.calendario[d] = null;
    return imp;
  });
}

/** Fine allenamento: toglie le serie non fatte. Restituisce il riepilogo, o null se non c'era niente. */
export function terminaAllenamento(id) {
  const s = S.leggi('sessione', id);
  if (!s) return null;
  const fatte = s.voci.some(v => v.sets.some(x => x.fatto));
  if (!fatte) { S.elimina('sessione', id); return null; }
  const fine = new Date().toISOString();
  const finita = modSessione(id, x => {
    x.fine = fine;
    for (const v of x.voci) v.sets = v.sets.filter(y => y.fatto);
  });
  return riepilogo(finita);
}

export function annullaAllenamento(id) { S.elimina('sessione', id); }

/** Il prossimo giorno in calendario (entro una settimana) con quell'esercizio, e la sua riga nella scheda. */
function prossimaInCalendario(imp, ex, misura, da) {
  for (let i = 1; i <= 7; i++) {
    const g = addDaysIso(da, i);
    const riga = imp.schede[sedutaPrevista(g)]?.righe.find(r => r.ex === ex && misuraVoce(r) === misura);
    if (riga) return { giorno: g, riga };
  }
  return null;
}

/** Riepilogo di un allenamento finito: statistiche, record e cosa fare la prossima volta. */
export function riepilogo(s) {
  const sedute = sessioni();
  const imp = S.impostazioni();
  const sc = imp.schede[s.codice];
  const pers = esercizi();
  const finora = sedute.filter(x => x.data <= s.data);
  const fatti = s.voci.filter(v => serieFatte(v).length);
  const prossima = (fatti.length ? fatti : (sc?.righe || s.voci)).map(v => {
    const misura = misuraVoce(v);
    // la riga e il giorno della prossima volta in calendario: gli stessi numeri che troverai nell'allenamento
    const p = prossimaInCalendario(imp, v.ex, misura, isoDay(new Date(s.data)));
    const r = p?.riga || rigaPropria(imp, v.ex, misura, s.codice) || v;
    const eq = attrezzoDi(v.ex, pers);
    const sug = suggerimento({ serie: r.serie, min: r.min, max: r.max, misura, conferma: r.conferma }, v.ex, eq, finora,
      p?.giorno || addDaysIso(isoDay(new Date(s.data)), 7), p ? settimana(p.giorno).scarico : false);
    const oggi = serieFatte(v);
    const prima = voltaPrima(sedute, s, v.ex, misura)?.sets || null;
    return { ex: v.ex, kg: sug.kg, reps: sug.reps, tipo: sug.tipo, msg: sug.msg, eq, misura, confronto: oggi.length ? confronto(oggi, prima, misura) : null };
  });
  return { sessione: s, stat: statistiche(s), record: recordBattuti(sedute, s), prossima };
}

/* =====================================================================
   Cibo, acqua, creatina
   ===================================================================== */

export function aggiungiCibo(giornoIso, pasto, item) {
  const id = uuid();
  S.salva('cibo', id, {
    giorno: giornoIso, pasto,
    nome: item.nome || 'Alimento', descrizione: item.descrizione || '',
    kcal: Math.round(+item.kcal || 0), prot: r1(item.prot), carb: r1(item.carb), grassi: r1(item.grassi),
    quantita: item.quantita ?? null, unita: item.unita || null,
    per100: item.per100 || null, porzioni: +item.porzioni > 0 ? +item.porzioni : null, base: item.base || null,
    fonte: item.fonte || 'manuale', rif: item.rif || null, barcode: item.barcode || null,
    foto: item.foto || null, ora: new Date().toISOString(),
    // aggiunto per un giorno che deve ancora arrivare: è un pasto pianificato (finisce nella lista della spesa)
    pianificato: giornoIso > isoDay(),
  });
  return id;
}
/** Un pasto pianificato è stato mangiato davvero. */
export function confermaCibo(id) { S.modifica('cibo', id, c => ({ ...c, pianificato: false })); }

/* ---------- ricette mie ---------- */
export const ricette = () => [...S.lista('ricetta')].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'it'));
export function salvaRicetta(id, dati) {
  const rid = id || uuid();
  S.salva('ricetta', rid, { ...dati, nome: (dati.nome || '').trim() || 'Ricetta', porzioni: +dati.porzioni > 0 ? +dati.porzioni : 1 });
  return rid;
}
export function eliminaRicetta(id) { S.elimina('ricetta', id); }

/* ---------- lista della spesa ---------- */
export function spesa(oggi = isoDay()) {
  return listaSpesa(S.lista('cibo'), S.lista('ricetta'), oggi).map(v => ({ ...v, fatto: !!S.leggi('spesa', v.chiave)?.fatto }));
}
export function spuntaSpesa(chiave, si) {
  if (si) S.salva('spesa', chiave, { fatto: true });
  else S.elimina('spesa', chiave);
}
export function azzeraSpesa() { for (const x of S.lista('spesa')) S.elimina('spesa', x.id); }
const r1 = v => Math.round((+v || 0) * 10) / 10;

export function modificaCibo(id, patch) { S.modifica('cibo', id, c => ({ ...c, ...patch })); }
export function eliminaCibo(id) { S.elimina('cibo', id); }

/** Copia un pasto da un altro giorno. Restituisce quanti cibi ha copiato. */
export function copiaPasto(daGiorno, aGiorno, pasto) {
  const lista = cibiDelGiorno(daGiorno).filter(c => c.pasto === pasto);
  for (const c of lista) {
    const { id, ora, giorno: _g, ...resto } = c;
    aggiungiCibo(aGiorno, pasto, resto);
  }
  return lista.length;
}
export const pastoDiIeri = (oggiIso, pasto) => cibiDelGiorno(addDaysIso(oggiIso, -1)).filter(c => c.pasto === pasto);

export const chiavePreferito = item => 'fav-' + slug(item.rif || item.barcode || item.nome || 'x');
export const ePreferito = item => !!S.leggi('preferito', chiavePreferito(item));
export function preferito(item, si) {
  const id = chiavePreferito(item);
  if (!si) return S.elimina('preferito', id);
  const { id: _id, giorno: _g, ora: _o, pasto: _p, ...dati } = item;
  S.salva('preferito', id, dati);
}

export function impostaAcqua(g, ml) {
  S.modifica('giorno', g, d => ({ ...d, acquaMl: Math.max(0, Math.min(8000, Math.round(ml))) }), giorno(g));
}
export const aggiungiAcqua = (g, delta) => impostaAcqua(g, giorno(g).acquaMl + delta);
/** Tappe dell'acqua di un giorno (core/acqua.js). */
export const acquaTappe = g => tappeAcqua(S.impostazioni(), g, {
  scuola: giorno(g).scuola, allenato: sessioniDelGiorno(g).some(s => s.fine),
});
/** Quel giorno vai a scuola? Corregge il calendario (vacanze, assenze). */
export function impostaScuola(g, si) { S.modifica('giorno', g, d => ({ ...d, scuola: !!si }), giorno(g)); }
/** Allenamento fatto senza dettagli (per esempio prima di usare l'app): conta nel calendario. */
export function segnaAllenamento(g, si) { S.modifica('giorno', g, d => ({ ...d, allenato: !!si }), giorno(g)); }
/** Giorni con un allenamento: sedute finite più quelli segnati a mano. */
export function giorniAllenamento() {
  const out = new Set(S.lista('sessione').filter(s => s.fine && s.data && !s.riferimento).map(s => isoDay(new Date(s.data))));
  for (const r of S.lista('giorno')) if (r.allenato) out.add(r.id);
  return out;
}

/**
 * Una volta sola: gli allenamenti fatti prima di registrarli nell'app.
 * Settembre a giorni alterni, i giorni di Hevy e, dall'1 al 24 ottobre, la scheda (lunedì, mercoledì, venerdì, sabato).
 */
export async function importaStoricoAllenamenti() {
  if (S.getMeta('storicoAllenamenti2')) return;
  const giorni = new Set(['2026-09-21', '2026-09-30', '2026-10-02', '2026-10-05', '2026-10-07', '2026-10-12', '2026-10-14', '2026-10-16', '2026-10-19', '2026-10-22']);
  for (let g = '2026-09-01'; g <= '2026-09-29'; g = addDaysIso(g, 2)) giorni.add(g);
  for (let g = '2026-10-01'; g <= '2026-10-24'; g = addDaysIso(g, 1)) if ([1, 3, 5, 6].includes(weekdayIt(parseDay(g)))) giorni.add(g);
  // la prima versione aveva segnato anche l'1 ottobre (giovedì): in ottobre c'era già la scheda
  if (S.getMeta('storicoAllenamenti') && giorno('2026-10-01').allenato) segnaAllenamento('2026-10-01', false);
  for (const g of giorni) if (!giorno(g).allenato) segnaAllenamento(g, true);
  await S.scriviOra();
  await S.setMeta('storicoAllenamenti2', true);
}

/** Ore dormite la notte prima del giorno g (null per toglierle). */
export function impostaSonno(g, ore) {
  const v = ore == null ? null : Math.max(0, Math.min(16, Math.round(+ore * 4) / 4));
  S.modifica('giorno', g, d => ({ ...d, sonnoOre: v }), giorno(g));
}
export function impostaCreatina(g, si) { S.modifica('giorno', g, d => ({ ...d, creatina: !!si }), giorno(g)); }
export function impostaNotaGiorno(g, nota) { S.modifica('giorno', g, d => ({ ...d, nota }), giorno(g)); }

/* =====================================================================
   Peso, diario, foto
   ===================================================================== */

export function registraPeso(g, kg) {
  if (!(kg > 20 && kg < 250)) return false;
  S.salva('peso', g, { giorno: g, kg: Math.round(kg * 10) / 10 });
  return true;
}
export function eliminaPeso(g) { S.elimina('peso', g); }

export function salvaDiario(id, dati) { S.salva('diario', id || uuid(), dati); }
export function eliminaDiario(id) { S.elimina('diario', id); }

/** Ridimensiona un'immagine e restituisce un Blob JPEG. */
export function ridimensiona(file, lato, qualita = 0.85) {
  return new Promise((ok, ko) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, lato / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob(b => (b ? ok({ blob: b, w, h }) : ko(new Error('Immagine non valida'))), 'image/jpeg', qualita);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('Immagine non valida')); };
    img.src = url;
  });
}

export const blobInDataUrl = blob => new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });

/** Aggiunge una foto di progresso (resta sul telefono e, se c'è l'account, va nello spazio privato online). */
export async function aggiungiFoto(file, g = isoDay()) {
  const id = uuid();
  const grande = await ridimensiona(file, 1600, 0.85);
  const mini = await ridimensiona(file, 420, 0.8);
  await S.salvaBlob(`foto/${id}`, grande.blob);
  await S.salvaBlob(`foto/${id}_t`, mini.blob);
  S.salva('foto', id, { giorno: g, w: grande.w, h: grande.h, nota: '' });
  return id;
}
export async function eliminaFoto(id) {
  S.elimina('foto', id);
  await S.eliminaBlob(`foto/${id}`);
  await S.eliminaBlob(`foto/${id}_t`);
}

/* =====================================================================
   Ripartenza dopo una pausa
   ===================================================================== */

const DATA_RIPARTENZA = '2026-11-23';

/** Una volta sola: il programma riparte dalla settimana 1 (dopo circa un mese di pausa). */
export function ripartiProgramma(data = DATA_RIPARTENZA) {
  if (S.impostazioni().ripartenza === data) return false;
  S.salvaImpostazioni(i => ({ ...i, inizioProgramma: data, ripartenza: data }));
  return true;
}

/** Carichi veri di prima (da Hevy), come "serie precedente". Gli altri esercizi restano vuoti. */
const CARICHI_HEVY = [
  ['Panca piana', [[35, 6], [35, 6], [35, 6], [35, 6]]],
  ['Rematore con bilanciere', [[42.5, 8], [32.5, 10], [32.5, 10], [40, 10]]],
  ['Military press manubri', [[10, 10], [12, 6], [10, 10]]],
  ['Lat machine presa larga', [[50, 8], [50, 6], [50, 8]]],   // "lat pulldown"
  ['Curl EZ', [[20, 8], [17.5, 9]]],
];

/** Una volta sola: li salva come una seduta "di riferimento" (non conta nelle statistiche né nel calendario). */
export async function importaCarichiPartenza() {
  if (S.getMeta('caricoPartenzaHevy')) return false;
  const pers = esercizi();
  const imp = S.impostazioni();
  const voci = CARICHI_HEVY.map(([ex, serie]) => {
    const riga = Object.values(imp.schede).flatMap(sc => sc.righe).find(r => r.ex === ex);
    return {
      ex, eq: attrezzoDi(ex, pers), gruppo: gruppoDi(ex, pers),
      serie: serie.length, min: riga?.min ?? 6, max: riga?.max ?? 10, recMin: riga?.recMin ?? 90, recMax: riga?.recMax ?? 90,
      ss: null, drop: false, pulita: true, nota: '',
      sets: serie.map(([kg, reps]) => ({ kg, reps, fatto: true })),
    };
  });
  const data = '2026-11-22T12:00:00.000Z';
  S.salva('sessione', 'riferimento-hevy', {
    data, fine: data, codice: 'A', nome: 'Carichi di partenza (Hevy)', tono: imp.schede.A?.tono || 'ambra',
    settimana: 0, ciclo: 0, scarico: false, riferimento: true, voci,
  });
  await S.scriviOra(); // prima i dati su disco, poi il segno "fatto": se l'app si chiude nel mezzo si rifà
  await S.setMeta('caricoPartenzaHevy', true);
  return true;
}

/* =====================================================================
   "Il solito": i cibi di un pasto salvati per rimetterli con un tocco
   ===================================================================== */

const COPIA_SOLITO = ['nome', 'descrizione', 'kcal', 'prot', 'carb', 'grassi', 'quantita', 'unita', 'per100', 'porzioni', 'base', 'fonte', 'rif', 'barcode'];
const firmaSolito = lista => JSON.stringify((lista || []).map(c => [c.nome, c.quantita ?? null, c.porzioni ?? null, c.kcal]));

/** Il solito di un pasto (colazione, pranzo…) o null. */
export const solito = pasto => S.leggi('solito', pasto);

/** Salva i cibi che hai messo oggi in quel pasto come "il solito". */
export function salvaSolito(giornoIso, pasto) {
  const voci = cibiDelGiorno(giornoIso).filter(c => c.pasto === pasto)
    .map(c => Object.fromEntries(COPIA_SOLITO.filter(k => c[k] != null).map(k => [k, c[k]])));
  if (!voci.length) return 0;
  S.salva('solito', pasto, { pasto, voci });
  return voci.length;
}

/** Il solito è già uguale a quello che c'è oggi nel pasto? */
export const soloUgualeAlSolito = (giornoIso, pasto) =>
  firmaSolito(solito(pasto)?.voci) === firmaSolito(cibiDelGiorno(giornoIso).filter(c => c.pasto === pasto));

/** Rimette tutti i cibi del solito in quel pasto. Restituisce quanti. */
export function aggiungiSolito(giornoIso, pasto) {
  const s = solito(pasto);
  for (const v of s?.voci || []) aggiungiCibo(giornoIso, pasto, v);
  return s?.voci?.length || 0;
}

/* =====================================================================
   Modifiche alla scheda fatte una volta sola
   ===================================================================== */

/** Upper C senza dip (fastidio al petto): al loro posto la panca presa stretta, 3 × 8-12. I dip si rimettono dall'editor della scheda. */
export function schedaCSenzaDip() {
  if (S.impostazioni().schedaCSenzaDip) return false;
  S.salvaImpostazioni(imp => {
    const righe = imp.schede.C?.righe;
    if (righe) {
      const i = righe.findIndex(r => r.ex === 'Dip alle parallele');
      const gia = righe.some(r => r.ex === 'Panca presa stretta');
      if (i >= 0 && gia) righe.splice(i, 1);
      else if (i >= 0) righe[i] = { ex: 'Panca presa stretta', serie: 3, min: 8, max: 12, recMin: 120, recMax: 120, ss: null, drop: false };
    }
    imp.schedaCSenzaDip = true;
    return imp;
  });
  // se l'Upper C di oggi è già aperto e i dip non sono iniziati, li cambio anche lì
  const att = sessioneAttiva();
  const vi = att?.codice === 'C' ? att.voci.findIndex(v => v.ex === 'Dip alle parallele') : -1;
  if (vi >= 0 && !att.voci[vi].sets.some(x => x.fatto)) sostituisciEsercizio(att.id, vi, 'Panca presa stretta');
  return true;
}

/** Lunedì della settimana 1 della Scheda 3: sabato 19/12/2026 è già settimana 1, la settimana 8 (1-7 febbraio) è di scarico. */
export const INIZIO_SCHEDA3 = '2026-12-14';

/**
 * Una volta sola: la Scheda 3 diventa quella attiva. Cambia solo calendario, avambracci (giovedì) e inizio del ciclo;
 * le schede vecchie restano in archivio con le tue modifiche, lo storico e i record non si toccano.
 * Non parte su un telefono appena installato (impostazioni ancora iniziali): lì la Scheda 3 c'è già
 * e così non sovrascrivo le impostazioni salvate online prima di averle ricevute.
 */
export function passaAScheda3() {
  if (S.impostazioni().scheda3 || !S.getMeta('impostazioniToccate')) return false;
  S.salvaImpostazioni(imp => {
    imp.calendario = { ...CALENDARIO_BASE };
    imp.avambracci = { ...imp.avambracci, attivo: true, giorno: 4 };
    imp.inizioProgramma = INIZIO_SCHEDA3;
    imp.scheda3 = true;
    return imp;
  });
  // un allenamento aperto oggi e non ancora iniziato prende i numeri del ciclo nuovo; uno già iniziato resta com'è
  // (se era una seduta della scheda vecchia passa a quella nuova di oggi)
  const att = sessioneAttiva();
  if (att && !att.voci.some(v => v.sets.some(x => x.fatto))) {
    const w = settimana(isoDay(new Date(att.data)));
    modSessione(att.id, x => { x.settimana = w.n; x.ciclo = w.ciclo; x.scarico = w.scarico; });
    const imp = S.impostazioni();
    const oggi = sedutaPrevista(isoDay(new Date(att.data)));
    const cod = att.codice && imp.schede[att.codice]?.archivio && oggi ? oggi : att.codice;
    if (cod) cambiaScheda(att.id, cod);
  }
  return true;
}

/** Lunedì della settimana 1 della Scheda 4 (la settimana 8, 15-21 febbraio, è di scarico). Prima di quel giorno vale già come settimana 1. */
export const INIZIO_SCHEDA4 = '2026-12-28';

/** Passa tra la Scheda A e la B negli stessi giorni. Un allenamento aperto e non iniziato cambia subito. */
export function scegliVariante(v) {
  S.salvaImpostazioni(i => ({ ...i, calendario: calendarioVariante(i.calendario, v) }));
  const att = sessioneAttiva();
  if (att && !att.voci.some(x => x.sets.some(y => y.fatto)) && inVariante(att.codice, v) !== att.codice) cambiaScheda(att.id, inVariante(att.codice, v));
}

/**
 * Una volta sola: la Scheda 4 (versione A) diventa quella attiva, con menu, obiettivi e orari nuovi.
 * Storico, record, cibi, pesi e schede vecchie (in archivio, con le tue modifiche) non si toccano.
 * Obiettivi: non scendono mai sotto i tuoi. Orari: cambiano solo se erano ancora quelli di partenza dell'app.
 * Non parte su un telefono appena installato (vedi passaAScheda3).
 */
export function passaAScheda4() {
  const prima = S.impostazioni();
  if (prima.scheda4 || !(S.getMeta('impostazioniToccate') || prima.scheda3)) return false;
  S.salvaImpostazioni(imp => {
    const nuovo = { L3: 'L4', M3: 'M4', V3: 'V4', S3: 'S4' };
    const cal = Object.fromEntries(Object.entries(imp.calendario).map(([d, c]) => [d, nuovo[c] || c]));
    imp.calendario = Object.values(cal).some(c => SCHEDE[c]?.variante) ? cal : { ...CALENDARIO_BASE };
    if (!imp.calendario[4]) imp.avambracci = { ...imp.avambracci, attivo: true, giorno: 4 };
    // gli avambracci di prima (con le tue modifiche) vanno in archivio
    imp.schede.F3.righe = structuredClone(imp.schede.F.righe);
    imp.schede.F.righe = structuredClone(SCHEDE.F.righe);
    imp.inizioProgramma = INIZIO_SCHEDA4;
    const o = imp.obiettivi, B = OBIETTIVI_BASE;
    for (const k of ['kcalMin', 'kcalMax', 'proteine', 'carboidrati', 'grassi', 'acquaMl']) o[k] = Math.max(+o[k] || 0, B[k]);
    o.baseKcalMin = B.kcalMin; o.baseKcalMax = B.kcalMax;
    imp.pesoTraguardo ??= 60;
    if (imp.palestra.ora === '16:00') imp.palestra.ora = '14:30';
    const n = imp.notifiche;
    if (n.spuntino.ora === '10:00') n.spuntino.ora = '10:45';
    if (n.notte.ora === '22:30') n.notte.ora = '21:15';
    imp.scheda4 = true;
    imp.creatinaRiaccesa = true; // qui il promemoria non è mai stato spento
    return imp;
  });
  // un allenamento aperto e non ancora iniziato passa alla seduta nuova; uno già iniziato resta com'è
  const att = sessioneAttiva();
  if (att && !att.voci.some(v => v.sets.some(x => x.fatto))) {
    const g = isoDay(new Date(att.data)), w = settimana(g);
    modSessione(att.id, x => { x.settimana = w.n; x.ciclo = w.ciclo; x.scarico = w.scarico; });
    const imp = S.impostazioni();
    const cod = att.codice && imp.schede[att.codice]?.archivio ? sedutaPrevista(g) || att.codice : att.codice;
    if (cod) cambiaScheda(att.id, cod);
  }
  return true;
}

/** Una volta sola: riaccende il promemoria della creatina che la 2.35.0 aveva spento (stesso orario di prima). */
export function riaccendiCreatina() {
  const i = S.impostazioni();
  if (!i.scheda4 || i.creatinaRiaccesa) return false;
  S.salvaImpostazioni(imp => { imp.notifiche.creatina.on = true; imp.creatinaRiaccesa = true; return imp; });
  return true;
}

/** Una volta sola: il sabato (Scheda A) la Scott si fa con un manubrio, un braccio alla volta, al posto del bilanciere EZ. */
export function scottConManubrio() {
  const i = S.impostazioni();
  if (!i.scheda4 || i.scottManubrio) return false;
  const nuovo = 'Curl alla panca Scott (un braccio)', vecchi = ['Curl alla panca Scott (bilanciere EZ)', 'Curl con manubrio (un braccio)'];
  S.salvaImpostazioni(imp => {
    const righe = imp.schede.S4.righe;
    const r = righe.some(x => x.ex === nuovo) ? null : righe.find(x => vecchi.includes(x.ex));
    if (r) Object.assign(r, { ex: nuovo }, r.recMio ? {} : { recMin: 60, recMax: 60 });
    imp.scottManubrio = true;
    return imp;
  });
  // allenamento di oggi già aperto: lo cambio solo se quell'esercizio non è ancora iniziato
  const att = sessioneAttiva();
  if (att?.codice === 'S4' && !att.voci.some(v => v.ex === nuovo)) {
    const vi = att.voci.findIndex(v => vecchi.includes(v.ex) && !v.sets.some(x => x.fatto));
    if (vi >= 0) sostituisciEsercizio(att.id, vi, nuovo);
  }
  return true;
}

/** Una volta sola: tricipiti sopra la testa con la corda a due mani, al posto di un braccio alla volta (Scheda A, mercoledì e sabato). */
export function estensioneConCorda() {
  const i = S.impostazioni();
  if (!i.scheda4 || i.estensioneCorda) return false;
  const vecchio = 'Estensione sopra la testa (un braccio)', nuovo = 'Estensione tricipiti sopra la testa';
  S.salvaImpostazioni(imp => {
    for (const cod of ['M4', 'S4']) {
      const righe = imp.schede[cod].righe;
      const r = righe.some(x => x.ex === nuovo) ? null : righe.find(x => x.ex === vecchio);
      if (r) Object.assign(r, { ex: nuovo }, r.recMio ? {} : { recMin: 90, recMax: 90 });
    }
    imp.estensioneCorda = true;
    return imp;
  });
  // allenamento già aperto: lo cambio solo se quell'esercizio non è ancora iniziato
  const att = sessioneAttiva();
  if (['M4', 'S4'].includes(att?.codice) && !att.voci.some(v => v.ex === nuovo)) {
    const vi = att.voci.findIndex(v => v.ex === vecchio && !v.sets.some(x => x.fatto));
    if (vi >= 0) sostituisciEsercizio(att.id, vi, nuovo);
  }
  return true;
}

/** Sabato 26/12/2026: la Scott con il manubrio era segnata come "Curl con manubrio" (il nome giusto non c'era ancora). La sposto sotto il suo nome. */
export function aggiustaScott2612() {
  for (const s of sessioni()) {
    if (s.codice !== 'S4' || !s.fine || isoDay(new Date(s.data)) !== '2026-12-26' || s.voci.some(v => v.ex === 'Curl alla panca Scott (un braccio)')) continue;
    const vi = s.voci.findIndex(v => v.ex === 'Curl con manubrio (un braccio)');
    if (vi < 0) continue;
    modSessione(s.id, x => { Object.assign(x.voci[vi], { ex: 'Curl alla panca Scott (un braccio)', min: 8, max: 12 }); });
  }
}

/** Mette pranzi e cene del menu nei prossimi 7 giorni (da domani), solo dove non hai già pianificato qualcosa. Restituisce quanti pasti. */
export function pianificaMenu(oggi = isoDay()) {
  let n = 0;
  for (let i = 1; i <= 7; i++) {
    const g = addDaysIso(oggi, i), gs = weekdayIt(parseDay(g));
    for (const p of PRESET) {
      if (p.giorno !== gs || cibiDelGiorno(g).some(c => c.pasto === p.pasto)) continue;
      aggiungiCibo(g, p.pasto, p);
      n++;
    }
  }
  return n;
}

/** Lat machine di mercoledì 25/11/2026 (35 × 10, 40 × 8, 40 × 8): è l'ultima volta, quindi la "serie precedente". Una volta sola. */
export async function importaLatMercoledi() {
  if (S.getMeta('latMercoledi25')) return false;
  const pers = esercizi();
  const imp = S.impostazioni();
  const ex = 'Lat machine presa larga';
  const riga = Object.values(imp.schede).flatMap(sc => sc.righe).find(r => r.ex === ex);
  const data = '2026-11-25T23:00:00.000Z';
  S.salva('sessione', 'riferimento-lat-25-11', {
    data, fine: data, codice: 'B', nome: 'Lat machine del 25 novembre', tono: imp.schede.B?.tono || 'teal',
    settimana: 1, ciclo: 1, scarico: false, riferimento: true,
    voci: [{
      ex, eq: attrezzoDi(ex, pers), gruppo: gruppoDi(ex, pers), serie: 3, min: riga?.min ?? 8, max: riga?.max ?? 10,
      recMin: riga?.recMin ?? 120, recMax: riga?.recMax ?? 120, ss: null, drop: false, pulita: true, nota: '',
      sets: [[35, 10], [40, 8], [40, 8]].map(([kg, reps]) => ({ kg, reps, fatto: true })),
    }],
  });
  // quel giorno ti sei allenato: lo segno nel calendario se non c'è già una seduta vera
  if (!S.lista('sessione').some(s => !s.riferimento && s.fine && s.data && isoDay(new Date(s.data)) === '2026-11-25')) segnaAllenamento('2026-11-25', true);
  await S.scriviOra();
  await S.setMeta('latMercoledi25', true);
  return true;
}
