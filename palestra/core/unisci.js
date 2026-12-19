// Unire i dati di un altro dispositivo (es. il sito senza salvataggio online) a quelli di questo,
// senza cancellare niente e senza doppioni. Funzioni pure: si provano con i test.

const giornoDi = iso => {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return String(iso || '').slice(0, 10);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/**
 * "Impronta" di un allenamento finito: giorno, seduta e tutte le serie fatte (esercizio, kg, ripetizioni).
 * Due allenamenti con la stessa impronta sono lo stesso allenamento registrato due volte. null se non ha serie fatte.
 */
export function firmaSessione(s) {
  if (!s || !s.fine || s.riferimento || !Array.isArray(s.voci)) return null;
  const serie = s.voci.map(v => `${v.ex}:${(v.sets || []).filter(x => x?.fatto).map(x => `${+x.kg || 0}x${+x.reps || 0}`).join(',')}`)
    .filter(t => !t.endsWith(':'));
  if (!serie.length) return null;
  return `${giornoDi(s.data)}|${s.codice || s.nome || ''}|${serie.join(';')}`;
}

/** Impronta di un cibo segnato: stesso giorno, pasto, nome, quantità e calorie = stesso cibo. */
export const firmaCibo = c => (c ? `${c.giorno}|${c.pasto || ''}|${String(c.nome || '').toLowerCase()}|${c.quantita ?? ''}|${c.porzioni ?? ''}|${Math.round(+c.kcal || 0)}` : null);

const FIRME = { sessione: firmaSessione, cibo: firmaCibo };

/**
 * Cosa prendere da un backup per unirlo ai dati di qui.
 * @param {{kind:string,id:string,data:any,updated:number,deleted?:boolean}[]} locali  i record di questo dispositivo
 * @param {{kind:string,id:string,data:any,updated?:number,deleted?:boolean}[]} importati  i record del file
 * @param {{conImpostazioni?: boolean}} opz  di solito le impostazioni restano quelle di qui
 * @returns {{prendi: object[], saltati: {doppioni:number, gia:number, aperti:number, impostazioni:number}, allenamenti:number}}
 */
export function pianoUnione(locali, importati, { conImpostazioni = false } = {}) {
  const loc = new Map(locali.map(r => [`${r.kind}|${r.id}`, r]));
  // quante volte c'è già ogni impronta qui: due banane uguali nello stesso pasto restano due, ma non diventano quattro
  const qui = new Map();
  for (const r of locali) {
    const f = !r.deleted && FIRME[r.kind]?.(r.data);
    if (f) qui.set(`${r.kind}|${f}`, (qui.get(`${r.kind}|${f}`) || 0) + 1);
  }
  const saltati = { doppioni: 0, gia: 0, aperti: 0, impostazioni: 0 };
  const prendi = [];
  let allenamenti = 0;
  for (const r of importati || []) {
    if (!r?.kind || r.id == null || r.deleted || r.data == null) continue;
    if (r.kind === 'impostazioni' && !conImpostazioni) { saltati.impostazioni++; continue; }
    // un allenamento ancora aperto sull'altro dispositivo non si porta: ne avresti due in corso
    if (r.kind === 'sessione' && !r.data.fine) { saltati.aperti++; continue; }
    const l = loc.get(`${r.kind}|${r.id}`);
    if (l) {
      // stesso record: vince il più recente; uno cancellato qui resta cancellato
      if (l.deleted || (l.updated || 0) >= (r.updated || 0)) { saltati.gia++; continue; }
    } else {
      const f = FIRME[r.kind]?.(r.data);
      const k = `${r.kind}|${f}`;
      if (f && qui.get(k) > 0) { qui.set(k, qui.get(k) - 1); saltati.doppioni++; continue; }
    }
    if (r.kind === 'sessione') allenamenti++;
    prendi.push(r);
  }
  return { prendi, saltati, allenamenti };
}

/**
 * Allenamenti doppi (stessa impronta, id diversi), es. dopo aver collegato due dispositivi che avevano
 * registrato lo stesso allenamento. Tiene quello con l'id più piccolo (così ogni dispositivo sceglie lo stesso)
 * e restituisce gli id degli altri.
 */
export function sessioniDoppie(sessioni) {
  const per = new Map();
  for (const s of sessioni) {
    const f = firmaSessione(s);
    if (!f) continue;
    (per.get(f) || per.set(f, []).get(f)).push(String(s.id));
  }
  const via = [];
  for (const ids of per.values()) if (ids.length > 1) via.push(...ids.sort().slice(1));
  return via;
}
