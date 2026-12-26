// Doppia progressione della scheda e statistiche degli allenamenti.
//
// Regole:
// - si parte dal minimo dell'intervallo (es. 4 × 6-8 → 6 ripetizioni) e si aggiunge 1 ripetizione a settimana a parità di peso;
// - quando si fa il massimo delle ripetizioni in tutte le serie con tecnica pulita, la volta dopo si sale di peso e si riparte dal minimo;
// - quanto salire dipende dall'attrezzo (bilanciere +2,5 kg, manubri +1-2 kg, macchine e cavi +1 tacca, trazioni e dip zavorra);
// - se non si aggiunge una ripetizione si ripete lo stesso peso; fermi da 3 sedute → stesso peso, con il consiglio di scendere del 10% se non riesci;
// - le sedute di scarico (settimana 8) non contano: dopo lo scarico si riparte dai pesi di prima.
// Esercizi a tempo (misura 'sec', es. plank): il campo reps contiene i secondi e si sale di 5 secondi invece di 1 ripetizione.
// Lo storico tiene separate le due misure, così un esercizio segnato prima a ripetizioni non confonde quello a secondi.

import { ATTREZZI, misuraVoce } from './scheda.js';
import { fmtNum } from './format.js';
import { daysBetween } from './dates.js';
import { settimanaProgramma } from './cycle.js';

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
export function storico(sessioni, nome, misura = 'reps') {
  const out = [];
  for (const s of sedutePassate(sessioni)) {
    if (s.scarico) continue;
    const v = s.voci.find(v => v.ex === nome && misuraVoce(v) === misura);
    if (!v) continue;
    const sets = serieFatte(v);
    if (sets.length) out.push({ data: s.data, sets, pulita: v.pulita !== false });
  }
  return out;
}

/** Ultima volta in assoluto (anche scarico): serie fatte, per la colonna "Precedente". */
export function ultimaVolta(sessioni, nome, esclusoId = null, misura = 'reps') {
  for (const s of sedutePassate(sessioni)) {
    if (s.id && s.id === esclusoId) continue;
    const v = s.voci.find(v => v.ex === nome && misuraVoce(v) === misura);
    const sets = serieFatte(v);
    if (sets.length) return { data: s.data, sets, nota: v.nota || '' };
  }
  return null;
}

/**
 * Peso di lavoro di una seduta: il peso usato nella maggior parte delle serie (a parità, il più alto).
 * Es. 40 × 8, 45 × 10, 45 × 9 → 45 kg (la prima serie più leggera non conta come riferimento).
 */
export function pesoLavoro(sets) {
  const conta = new Map();
  for (const x of sets || []) { const kg = +x.kg || 0; conta.set(kg, (conta.get(kg) || 0) + 1); }
  let top = 0, n = 0;
  for (const [kg, c] of conta) if (c > n || (c === n && kg > top)) { top = kg; n = c; }
  return top;
}
/** Serie fatte al peso di lavoro (o più): sono quelle che decidono la progressione. */
export const serieLavoro = sets => { const kg = pesoLavoro(sets); return (sets || []).filter(x => (+x.kg || 0) >= kg); };

/**
 * Ripetizioni in più (o in meno) tra due sedute, contando lo stesso numero di serie:
 * così 3 serie di oggi non sembrano peggio delle 4 della scheda di prima.
 */
function diffRip(oggi, prima) {
  const a = serieLavoro(oggi), b = serieLavoro(prima), n = Math.min(a.length, b.length);
  const somma = l => l.slice(0, n).reduce((t, x) => t + (+x.reps || 0), 0);
  return somma(a) - somma(b);
}
const kgTop = h => pesoLavoro(h.sets);

/** Testo del passo per salire di peso (manubri: +1 kg per manubrio, +2 solo se non c'è la via di mezzo). */
function testoSali(kg, eq, A) {
  const nuovo = kg + A.passo;
  if (eq === 'man') return `${fmtNum(nuovo)} kg per manubrio (se non ci sono, ${fmtNum(kg + 2)} kg)`;
  return `${fmtNum(nuovo)} kg${kg === 0 ? ' di zavorra' : ''}`;
}

/**
 * Le ripetizioni dell'ultima volta più una, serie per serie, dentro l'intervallo.
 * Una serie fatta con più peso (es. 12 × 6 tra serie da 10 × 10) conta come la peggiore delle altre: si torna al peso di lavoro.
 */
function ripetizioniDopo(lavoro, riga, serie, passo) {
  const kg = pesoLavoro(lavoro);
  const minimo = Math.min(...lavoro.filter(x => (+x.kg || 0) === kg).map(x => x.reps));
  const reps = x => ((+x.kg || 0) > kg ? Math.max(x.reps, minimo) : x.reps);
  return Array.from({ length: serie }, (_, i) =>
    Math.max(riga.min, Math.min(reps(lavoro[i] ?? lavoro[lavoro.length - 1]) + passo, riga.max)));
}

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
  const sec = riga.misura === 'sec';
  const passoRip = sec ? 5 : 1;
  const out = { kg: null, reps: Array(serie).fill(riga.min), tipo: 'primo',
    msg: sec
      ? (eq === 'cl' ? `Prima volta: tieni la posizione per ${riga.min} secondi, con la tecnica pulita.` : `Prima volta: scegli un peso con cui tieni ${riga.min} secondi puliti.`)
      : `Prima volta: scegli un peso con cui fai ${riga.min} ripetizioni pulite.` };
  if (riga.partenza > 0 && eq !== 'cl') {
    out.kg = riga.partenza;
    out.msg = `Prima volta: parti da circa ${fmtNum(riga.partenza)} kg e fanne almeno ${riga.min}${sec ? ' secondi' : ''} con la tecnica pulita. Se è troppo facile o troppo pesante, cambia il peso.`;
  }

  const ult = hist[0];
  if (ult) {
    const kg = kgTop(ult);
    const lavoro = serieLavoro(ult.sets);
    // una serie con più peso vale come "al massimo" se la forza è la stessa (es. 40 × 7 tra serie da 35 × 12)
    const alMassimo = x => x.reps >= riga.max || (!sec && x.kg > kg && forzaStimata(x.kg, x.reps) >= forzaStimata(kg, riga.max));
    const massimo = lavoro.length >= serie && lavoro.every(alMassimo);
    const tuttoMax = massimo && ult.pulita;
    const fermo = hist.length >= 3
      && hist.slice(0, 3).every(h => kgTop(h) === kg)
      && diffRip(hist[0].sets, hist[2].sets) <= 0 && diffRip(hist[0].sets, hist[1].sets) <= 0;

    // scheda B: prima di salire il massimo va rifatto anche la seduta dopo
    const primaVolta = tuttoMax && riga.conferma > 1 && !(hist[1] && kgTop(hist[1]) >= kg && hist[1].pulita
      && serieLavoro(hist[1].sets).length >= serie && serieLavoro(hist[1].sets).every(x => x.reps >= riga.max));

    if (primaVolta) {
      out.kg = kg;
      out.reps = Array(serie).fill(riga.max);
      out.tipo = 'ripeti';
      out.msg = `Hai fatto ${riga.max} in tutte le serie: rifallo un'altra volta con lo stesso peso, poi sali.`;
    } else if (tuttoMax) {
      out.kg = kg + A.passo;
      out.tipo = 'sali';
      out.msg = sec
        ? `Hai tenuto ${riga.max} secondi in tutte le serie: sali di peso, ${testoSali(kg, eq, A)}, e riparti da ${riga.min} secondi.`
        : `Hai fatto ${riga.max} in tutte le serie: sali di peso, ${testoSali(kg, eq, A)}, e riparti da ${riga.min}.`;
    } else if (fermo && kg > 0) {
      // il peso proposto resta l'ultimo usato: scendere del 10% è solo un consiglio, decidi tu
      const giu = Math.max(0, Math.min(kg - A.arrot, arrotonda(kg * 0.9, A.arrot)));
      out.kg = kg;
      out.reps = ripetizioniDopo(lavoro, riga, serie, passoRip);
      out.tipo = 'fermo';
      out.msg = `Fermo da 3 sedute: riprova ${fmtNum(kg)} kg con ${sec ? '+5 secondi' : '+1 ripetizione'}. Se non riesci, scendi a ${fmtNum(giu)} kg e poi risali.`;
    } else {
      out.kg = kg;
      out.reps = ripetizioniDopo(lavoro, riga, serie, passoRip);
      const migliorato = hist.length < 2 || diffRip(hist[0].sets, hist[1].sets) > 0;
      out.tipo = migliorato ? 'aggiungi' : 'ripeti';
      out.msg = sec
        ? (migliorato ? 'Stesso peso, +5 secondi per serie.' : 'L\'ultima volta non hai aggiunto secondi: stesso peso, riprova a fare +5.')
        : (migliorato ? 'Stesso peso, +1 ripetizione per serie.' : 'L\'ultima volta non hai aggiunto ripetizioni: stesso peso, riprova a fare +1.');
      if (massimo) out.msg = 'Massimo in tutte le serie, ma non con tecnica pulita: stesso peso finché è pulita, poi sali.';
      if (eq === 'cl' && kg === 0) out.msg += sec ? ' Quando tieni il massimo in tutte le serie si aggiunge zavorra.' : ' Quando fai il massimo in tutte le serie si aggiunge zavorra.';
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
 * Confronto di un esercizio con la volta prima: peso più alto e ripetizioni a parità di serie.
 * @param {{kg:number, reps:number}[]} oggi serie fatte oggi
 * @param {{kg:number, reps:number}[]|null} prima serie fatte la volta prima
 */
export function confronto(oggi, prima, misura = 'reps') {
  const sec = misura === 'sec';
  const top = sets => pesoLavoro(sets);
  const descr = sets => descriviSerie(sets, sec);
  if (!prima?.length) return { primaVolta: true, dKg: 0, dReps: 0, oggi: descr(oggi), prima: null, testo: `Prima volta: ${descr(oggi)}` };
  const dKg = Math.round((top(oggi) - top(prima)) * 10) / 10;
  const dReps = diffRip(oggi, prima);
  const parti = [];
  if (dKg) parti.push(`${dKg > 0 ? '+' : '−'}${fmtNum(Math.abs(dKg))} kg`);
  if (dReps) parti.push(`${dReps > 0 ? '+' : '−'}${Math.abs(dReps)} ${sec ? (Math.abs(dReps) === 1 ? 'secondo' : 'secondi') : Math.abs(dReps) === 1 ? 'ripetizione' : 'ripetizioni'}`);
  const esito = parti.length ? parti.join(', ') : 'uguale alla volta prima';
  return { primaVolta: false, dKg, dReps, oggi: descr(oggi), prima: descr(prima), testo: `Oggi ${descr(oggi)} · prima ${descr(prima)} · ${esito}` };
}

/**
 * Le serie come le hai fatte, ognuna con il suo peso: "45 kg × 10/10/9" se il peso è sempre lo stesso,
 * altrimenti "40 kg × 8, 45 kg × 10, 45 kg × 9".
 */
export function descriviSerie(sets, sec = false) {
  const u = sec ? ' s' : '';
  if (!sets?.length) return '';
  const kgs = sets.map(x => +x.kg || 0);
  if (kgs.every(k => k === kgs[0])) {
    const reps = sets.map(x => x.reps).join('/') + u;
    return kgs[0] > 0 ? `${fmtNum(kgs[0])} kg × ${reps}` : sec ? reps : `${reps} ripetizioni`;
  }
  return sets.map(x => (+x.kg > 0 ? `${fmtNum(+x.kg)} kg × ${x.reps}${u}` : `${x.reps}${u || ' rip.'}`)).join(', ');
}

/** Dopo una pausa: quanta parte del carico di prima si usa nelle prime 3 settimane (1: 70%, 2: 85-90%, 3: 100%). */
export const RAMPA_RIENTRO = { 1: 0.7, 2: 0.875, 3: 1 };

/** Giorni senza allenamenti che contano come una pausa vera. */
export const GIORNI_PAUSA = 14;

/**
 * Sei nelle prime 3 settimane dopo una pausa vera? Guarda solo i giorni in cui ti sei allenato:
 * la data "Inizio programma" non c'entra (si può spostare anche senza essersi fermati).
 * @param {Iterable<string>} giorni  giorni con un allenamento ("AAAA-MM-GG")
 * @param {string} oggi
 * @returns {{ritorno:string, n:number, pausa:number}|null} ritorno = primo allenamento dopo la pausa (o oggi), n = settimana 1-3
 */
export function trovaRientro(giorni, oggi) {
  const g = [...new Set(giorni)].filter(x => x < oggi).sort();
  g.push(oggi);
  for (let i = g.length - 1; i > 0; i--) {
    const pausa = daysBetween(g[i - 1], g[i]);
    if (pausa < GIORNI_PAUSA) continue;
    const { n } = settimanaProgramma(g[i], oggi);
    return n <= 3 ? { ritorno: g[i], n, pausa } : null;
  }
  return null;
}

/** Dopo il ritorno hai già rifatto l'esercizio con il peso di prima (o di più)? Allora la rampa non serve. */
export const giaAPesoPieno = (histPrima, histDopo) => {
  const rif = histPrima.find(h => kgTop(h) > 0);
  return !!rif && histDopo.some(h => kgTop(h) >= kgTop(rif));
};

/**
 * Suggerimento dopo una pausa: carico di prima ridotto (settimana 1 circa 70%, 2 circa 85-90%, 3 il 100%).
 * Si usa solo se il rientro graduale è acceso. Dalla settimana 4 si torna alla progressione normale.
 * @param {{serie:number, min:number, max:number, ex?:string}} riga
 * @param {ReturnType<typeof storico>} histPrima  storico di prima della pausa (dal più recente)
 * @param {string} eq  attrezzo
 * @param {number} n  settimana dal ritorno (1, 2, 3…)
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
      const lav = serieLavoro(hist[0].sets); const prec = (lav[i] ?? lav[lav.length - 1]).reps;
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
        if (misuraVoce(v) === 'sec') continue; // i secondi non sono ripetizioni: niente volume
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
  const passate = sedutePassate(sessioni);
  // misura di ogni esercizio: quella dell'ultima volta (se è cambiata, le volte con l'altra misura non contano)
  const misure = new Map();
  for (const s of passate) for (const v of s.voci) if (!misure.has(v.ex) && serieFatte(v).length) misure.set(v.ex, misuraVoce(v));
  for (const s of [...passate].reverse()) { // dalla più vecchia: a parità vince la prima volta
    for (const v of s.voci) {
      const sets = serieFatte(v);
      if (!sets.length) continue;
      const misura = misuraVoce(v);
      if (misure.get(v.ex) !== misura) continue;
      let r = out.get(v.ex);
      if (!r) { r = { ex: v.ex, ...(misura === 'sec' ? { misura } : {}), peso: null, forza: null, reps: null, sedute: 0, ultima: s.data }; out.set(v.ex, r); }
      r.sedute++; r.ultima = s.data;
      for (const x of sets) {
        if (!r.peso || x.kg > r.peso.kg || (x.kg === r.peso.kg && x.reps > r.peso.reps)) r.peso = { kg: x.kg, reps: x.reps, data: s.data };
        const e = misura === 'sec' ? 0 : Math.round(forzaStimata(x.kg, x.reps) * 10) / 10; // niente massimale con i secondi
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
    if (!sets.length || !rec || misuraVoce(rec) !== misuraVoce(v)) continue;
    const sec = rec.misura === 'sec';
    let migliore = null;
    for (const x of sets) {
      const tipo = tipoRecord(rec, x);
      if (!tipo) continue;
      const e = sec ? 0 : forzaStimata(x.kg, x.reps);
      const meglio = !migliore || (x.kg > 0 && !sec ? e > migliore.e1rm : x.kg > migliore.kg || (x.kg === migliore.kg && x.reps > migliore.reps));
      if (meglio) migliore = { ex: v.ex, kg: x.kg, reps: x.reps, tipo, ...(sec ? { misura: 'sec' } : {}), e1rm: Math.round(e * 10) / 10 };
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
export function puntiEsercizio(sessioni, nome, misura = null) {
  return sedutePassate(sessioni).reverse().flatMap(s => {
    const v = s.voci.find(v => v.ex === nome && (!misura || misuraVoce(v) === misura));
    const sets = serieFatte(v);
    const sec = misuraVoce(v) === 'sec';
    if (!sets.length) return [];
    return [{
      data: s.data,
      kg: Math.max(...sets.map(x => x.kg)),
      reps: sets.reduce((t, x) => t + x.reps, 0),
      volume: sec ? 0 : Math.round(sets.reduce((t, x) => t + x.kg * x.reps, 0)),
      forza: sec ? 0 : Math.round(Math.max(...sets.map(x => forzaStimata(x.kg, x.reps))) * 2) / 2,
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
