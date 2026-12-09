// Doppia progressione della scheda e statistiche degli allenamenti.
//
// Regole:
// - si parte dal minimo dell'intervallo (es. 4 × 6-8 → 6 ripetizioni) e si aggiunge 1 ripetizione a settimana a parità di peso;
// - quando si fa il massimo delle ripetizioni in tutte le serie con tecnica pulita, la volta dopo si sale di peso e si riparte dal minimo;
// - quanto salire dipende dall'attrezzo (bilanciere +2,5 kg, manubri +1-2 kg, macchine e cavi +1 tacca, trazioni e dip zavorra);
// - se non si aggiunge una ripetizione si ripete lo stesso peso; fermi da 3 sedute → -10% e risalita;
// - le sedute di scarico (settimana 8) non contano: dopo lo scarico si riparte dai pesi di prima.

import { ATTREZZI } from './scheda.js';
import { fmtNum } from './format.js';

/** Arrotonda al multiplo di `passo` più vicino. */
export const arrotonda = (kg, passo = 0.5) => Math.round(kg / passo) * passo;

/** Sedute finite, dalla più recente. */
export function sedutePassate(sessioni) {
  return sessioni
    .filter(s => s && s.fine && Array.isArray(s.voci))
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
}

/** Serie completate (con ripetizioni) di una voce. */
export const serieFatte = voce => (voce?.sets || [])
  .filter(x => x && x.fatto && (x.reps || 0) > 0)
  .map(x => ({ kg: +x.kg || 0, reps: +x.reps }));

/**
 * Storico di un esercizio per la progressione: niente sedute di scarico, dalla più recente.
 * @returns {{data: string, sets: {kg:number, reps:number}[], pulita: boolean}[]}
 */
export function storico(sessioni, nome) {
  const out = [];
  for (const s of sedutePassate(sessioni)) {
    if (s.scarico) continue;
    const v = s.voci.find(v => v.ex === nome);
    if (!v) continue;
    const sets = serieFatte(v);
    if (sets.length) out.push({ data: s.data, sets, pulita: v.pulita !== false });
  }
  return out;
}

/** Ultima volta in assoluto (anche scarico): serie fatte, per la colonna "Precedente". */
export function ultimaVolta(sessioni, nome, esclusoId = null) {
  for (const s of sedutePassate(sessioni)) {
    if (s.id && s.id === esclusoId) continue;
    const v = s.voci.find(v => v.ex === nome);
    const sets = serieFatte(v);
    if (sets.length) return { data: s.data, sets, nota: v.nota || '' };
  }
  return null;
}

const totaleRip = h => h.sets.reduce((t, x) => t + x.reps, 0);
const kgTop = h => h.sets[0]?.kg ?? 0;

/**
 * Cosa fare oggi per un esercizio.
 * @param {{serie:number, min:number, max:number}} riga
 * @param {ReturnType<typeof storico>} hist  storico (dal più recente)
 * @param {string} eq  attrezzo (bil, man, mac, cav, cl)
 * @param {boolean} scarico  settimana di scarico
 * @returns {{kg: number|null, reps: number[], tipo: string, msg: string}}
 */
export function suggerisci(riga, hist, eq = 'mac', scarico = false) {
  const A = ATTREZZI[eq] || ATTREZZI.mac;
  const serie = Math.max(1, riga.serie | 0);
  const out = { kg: null, reps: Array(serie).fill(riga.min), tipo: 'primo', msg: `Prima volta: scegli un peso con cui fai ${riga.min} ripetizioni pulite.` };

  const ult = hist[0];
  if (ult) {
    const kg = kgTop(ult);
    const massimo = ult.sets.length >= serie && ult.sets.every(x => x.reps >= riga.max);
    const tuttoMax = massimo && ult.pulita;
    const fermo = hist.length >= 3
      && hist.slice(0, 3).every(h => kgTop(h) === kg)
      && totaleRip(hist[0]) <= totaleRip(hist[2]);

    if (tuttoMax) {
      out.kg = kg + A.passo;
      out.tipo = 'sali';
      out.msg = `Hai fatto ${riga.max} in tutte le serie: sali di peso, la prossima volta ${fmtNum(out.kg)} kg${kg === 0 ? ' di zavorra' : ''} e riparti da ${riga.min}.`;
    } else if (fermo && kg > 0) {
      out.kg = Math.max(0, Math.min(kg - A.arrot, arrotonda(kg * 0.9, A.arrot)));
      out.tipo = 'fermo';
      out.msg = `Fermo da 3 sedute: scendi del 10% (${fmtNum(out.kg)} kg) e risali.`;
    } else {
      out.kg = kg;
      out.reps = out.reps.map((_, i) => {
        const prec = (ult.sets[i] ?? ult.sets[ult.sets.length - 1]).reps;
        return Math.max(riga.min, Math.min(prec + 1, riga.max));
      });
      const migliorato = hist.length < 2 || totaleRip(hist[0]) > totaleRip(hist[1]);
      out.tipo = migliorato ? 'aggiungi' : 'ripeti';
      out.msg = migliorato
        ? 'Stesso peso, +1 ripetizione per serie.'
        : 'L\'ultima volta non hai aggiunto ripetizioni: stesso peso, riprova a fare +1.';
      if (massimo) out.msg = 'Massimo in tutte le serie, ma non con tecnica pulita: stesso peso finché è pulita, poi sali.';
      if (eq === 'cl' && kg === 0) out.msg += ' Quando fai il massimo in tutte le serie si aggiunge zavorra.';
    }
  }

  if (scarico) {
    if (out.kg) out.kg = arrotonda(out.kg * 0.9, A.arrot);
    out.reps = out.reps.slice(0, Math.ceil(serie / 2));
    out.tipo = 'scarico';
    out.msg = 'Settimana di scarico: metà serie e -10% di peso. ' + out.msg;
  }
  return out;
}

/**
 * Confronto di un esercizio con la volta prima: peso più alto e ripetizioni totali.
 * @param {{kg:number, reps:number}[]} oggi serie fatte oggi
 * @param {{kg:number, reps:number}[]|null} prima serie fatte la volta prima
 */
export function confronto(oggi, prima) {
  const top = sets => Math.max(0, ...sets.map(x => +x.kg || 0));
  const rip = sets => sets.reduce((t, x) => t + (+x.reps || 0), 0);
  const descr = sets => {
    const kg = top(sets);
    const reps = sets.map(x => x.reps).join('/');
    return kg > 0 ? `${fmtNum(kg)} kg × ${reps}` : `${reps} ripetizioni`;
  };
  if (!prima?.length) return { primaVolta: true, dKg: 0, dReps: 0, oggi: descr(oggi), prima: null, testo: `Prima volta: ${descr(oggi)}` };
  const dKg = Math.round((top(oggi) - top(prima)) * 10) / 10;
  const dReps = rip(oggi) - rip(prima);
  const parti = [];
  if (dKg) parti.push(`${dKg > 0 ? '+' : '−'}${fmtNum(Math.abs(dKg))} kg`);
  if (dReps) parti.push(`${dReps > 0 ? '+' : '−'}${Math.abs(dReps)} ${Math.abs(dReps) === 1 ? 'ripetizione' : 'ripetizioni'}`);
  const esito = parti.length ? parti.join(', ') : 'uguale alla volta prima';
  return { primaVolta: false, dKg, dReps, oggi: descr(oggi), prima: descr(prima), testo: `Oggi ${descr(oggi)} · prima ${descr(prima)} · ${esito}` };
}

/** Dopo una pausa: quanta parte del carico di prima si usa nelle prime 3 settimane (1: 70%, 2: 85-90%, 3: 100%). */
export const RAMPA_RIENTRO = { 1: 0.7, 2: 0.875, 3: 1 };

/**
 * Suggerimento dopo una pausa: carico di prima ridotto (settimana 1 circa 70%, 2 circa 85-90%, 3 il 100%).
 * Dalla settimana 4 si torna alla progressione normale.
 * @param {{serie:number, min:number, max:number, ex?:string}} riga
 * @param {ReturnType<typeof storico>} histPrima  storico di prima della pausa (dal più recente)
 * @param {string} eq  attrezzo
 * @param {number} n  settimana del programma (1, 2, 3…)
 * @returns {{kg:number, reps:number[], tipo:string, msg:string}|null} null se non serve (nessun carico di prima, o settimana > 3)
 */
export function rampaRientro(riga, histPrima, eq, n) {
  const f = RAMPA_RIENTRO[n];
  const hist = (histPrima || []).filter(h => kgTop(h) > 0);
  if (!f || !hist.length) return null;
  const A = ATTREZZI[eq] || ATTREZZI.mac;
  const serie = Math.max(1, riga.serie | 0);
  const rif = kgTop(hist[0]);
  const kg = Math.max(A.arrot, arrotonda(rif * f, A.arrot));
  const normale = suggerisci(riga, hist, eq, false);
  const reps = n === 3
    ? (normale.tipo === 'sali' ? Array(serie).fill(riga.min) : normale.reps)
    : Array.from({ length: serie }, (_, i) => {
      const prec = (hist[0].sets[i] ?? hist[0].sets[hist[0].sets.length - 1]).reps;
      return Math.max(riga.min, Math.min(prec, riga.max));
    });
  const msg = n === 3
    ? `Rientro, settimana 3 di 3: oggi torni al carico di prima, ${fmtNum(kg)} kg.`
    : `Rientro dopo la pausa, settimana ${n} di 3: oggi prova ${fmtNum(kg)} kg (circa ${n === 1 ? '70' : '85-90'}% di ${fmtNum(rif)} kg). Puoi cambiarlo.`;
  return { kg, reps, tipo: 'rampa', msg };
}

/** Statistiche di una seduta. */
export function statistiche(s) {
  let serie = 0, totali = 0, volume = 0, ripetizioni = 0;
  for (const v of s?.voci || []) {
    for (const x of v.sets || []) {
      totali++;
      if (x.fatto && x.reps > 0) {
        serie++;
        ripetizioni += +x.reps;
        volume += (+x.kg || 0) * x.reps;
      }
    }
  }
  const durata = s?.fine && s?.data ? Math.max(0, (new Date(s.fine) - new Date(s.data)) / 1000) : 0;
  return { serie, totali, volume: Math.round(volume), ripetizioni, durata };
}

/** Serie migliore: più peso, a parità di peso più ripetizioni. */
export function serieMigliore(sets) {
  let top = null;
  for (const x of sets) if (!top || x.kg > top.kg || (x.kg === top.kg && x.reps > top.reps)) top = x;
  return top;
}

/**
 * Record personali di ogni esercizio, da tutte le sedute finite (anche i carichi di Hevy):
 * - peso: la serie migliore (più kg, a parità di kg più ripetizioni);
 * - forza: il massimale stimato (1RM, formula di Epley) e la serie da cui viene;
 * - reps: il massimo di ripetizioni in una serie (utile per trazioni, dip, addome).
 * @returns {Map<string, {ex:string, peso:{kg:number,reps:number,data:string}, forza:{e1rm:number,kg:number,reps:number,data:string}, reps:{kg:number,reps:number,data:string}, sedute:number, ultima:string}>}
 */
export function recordPersonali(sessioni) {
  const out = new Map();
  for (const s of sedutePassate(sessioni).reverse()) { // dalla più vecchia: a parità vince la prima volta
    for (const v of s.voci) {
      const sets = serieFatte(v);
      if (!sets.length) continue;
      let r = out.get(v.ex);
      if (!r) { r = { ex: v.ex, peso: null, forza: null, reps: null, sedute: 0, ultima: s.data }; out.set(v.ex, r); }
      r.sedute++; r.ultima = s.data;
      for (const x of sets) {
        if (!r.peso || x.kg > r.peso.kg || (x.kg === r.peso.kg && x.reps > r.peso.reps)) r.peso = { kg: x.kg, reps: x.reps, data: s.data };
        const e = Math.round(forzaStimata(x.kg, x.reps) * 10) / 10;
        if (e > 0 && (!r.forza || e > r.forza.e1rm)) r.forza = { e1rm: e, kg: x.kg, reps: x.reps, data: s.data };
        if (!r.reps || x.reps > r.reps.reps || (x.reps === r.reps.reps && x.kg > r.reps.kg)) r.reps = { kg: x.kg, reps: x.reps, data: s.data };
      }
    }
  }
  return out;
}

/**
 * Una serie batte il record? Confronta con il record di prima (null = prima volta: non conta come record).
 * Con i kg: record di peso o di massimale stimato. A corpo libero (0 kg): record di ripetizioni.
 * @returns {'peso'|'forza'|'reps'|null}
 */
export function tipoRecord(rec, x) {
  if (!rec || !x || !(x.reps > 0)) return null;
  if (x.kg > 0) {
    if (x.kg > rec.peso.kg || (x.kg === rec.peso.kg && x.reps > rec.peso.reps)) return 'peso';
    if (rec.forza && forzaStimata(x.kg, x.reps) > rec.forza.e1rm + 0.05) return 'forza';
    return null;
  }
  return rec.peso.kg === 0 && x.reps > rec.reps.reps ? 'reps' : null;
}

/** Record battuti in una seduta rispetto a tutte quelle precedenti (una riga per esercizio, la serie migliore). */
export function recordBattuti(sessioni, s) {
  const prima = recordPersonali(sedutePassate(sessioni).filter(x => x.id !== s.id && (x.data || '') < (s.data || '')));
  const out = [];
  for (const v of s.voci || []) {
    const sets = serieFatte(v);
    const rec = prima.get(v.ex);
    if (!sets.length || !rec) continue;
    let migliore = null;
    for (const x of sets) {
      const tipo = tipoRecord(rec, x);
      if (!tipo) continue;
      const e = forzaStimata(x.kg, x.reps);
      if (!migliore || (x.kg > 0 ? e > migliore.e1rm : x.reps > migliore.reps)) migliore = { ex: v.ex, kg: x.kg, reps: x.reps, tipo, e1rm: Math.round(e * 10) / 10 };
    }
    if (migliore) out.push(migliore);
  }
  return out;
}

/**
 * Forza stimata: il peso che si alzerebbe per 1 ripetizione (formula di Epley).
 * Oltre le 12 ripetizioni la stima è meno precisa, ma resta utile per vedere se si migliora.
 */
export function forzaStimata(kg, reps) {
  if (!(kg > 0) || !(reps > 0)) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

/**
 * Punti per i grafici di un esercizio, dalla seduta più vecchia:
 * peso migliore, ripetizioni totali, volume, forza stimata e serie migliore.
 */
export function puntiEsercizio(sessioni, nome) {
  return sedutePassate(sessioni).reverse().flatMap(s => {
    const sets = serieFatte(s.voci.find(v => v.ex === nome));
    if (!sets.length) return [];
    return [{
      data: s.data,
      kg: Math.max(...sets.map(x => x.kg)),
      reps: sets.reduce((t, x) => t + x.reps, 0),
      volume: Math.round(sets.reduce((t, x) => t + x.kg * x.reps, 0)),
      forza: Math.round(Math.max(...sets.map(x => forzaStimata(x.kg, x.reps))) * 2) / 2,
      top: serieMigliore(sets),
      sets,
      scarico: !!s.scarico,
    }];
  });
}

/** Nomi degli esercizi fatti almeno una volta (dal più recente). */
export function eserciziFatti(sessioni) {
  const visti = new Set();
  for (const s of sedutePassate(sessioni)) for (const v of s.voci) if (serieFatte(v).length) visti.add(v.ex);
  return [...visti];
}
