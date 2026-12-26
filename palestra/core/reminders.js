// Promemoria programmati: allenamento, pasti, pesata, creatina, acqua, ora di andare a letto.
// Il telefono calcola gli orari dei prossimi giorni; il server (Supabase) li invia come notifiche push.
// Testi brevi e senza emoji.

import { isoDay, addDays, atTime, weekdayIt, parseDay, timeToMinutes, minutesToTime, GIORNI } from './dates.js';
import { oraPalestra, sedutaDelGiorno, sedutaInPalestra } from './settings.js';
import { fmtLitri } from './format.js';
import { tappeAcqua, giornoDiScuola } from './acqua.js';

const MIN = 60000;

/** Testo "tra 1 ora" / "tra 45 minuti". */
function tra(min) {
  if (min % 60 === 0) return min === 60 ? 'tra un\'ora' : `tra ${min / 60} ore`;
  return `tra ${min} minuti`;
}

/**
 * Calcola i promemoria dei prossimi giorni.
 * @param {object} imp impostazioni normalizzate
 * @param {{ora?: Date, giorni?: number, fatti?: {creatina?: Record<string,boolean>, acquaMl?: Record<string,number>, scuola?: Record<string,boolean>, allenamento?: Record<string,boolean>, colazione?: Record<string,boolean>}, ideaColazione?: (giorno:string) => string|null}} opz
 * @returns {{tag:string, tipo:'promemoria', categoria:string, invio:string, scade:string, titolo:string, testo:string, url:string}[]}
 */
export function calcolaPromemoria(imp, opz = {}) {
  const ora = opz.ora || new Date();
  const giorni = opz.giorni ?? 14;
  const fatti = opz.fatti || {};
  const n = imp?.notifiche || {};
  const out = [];
  const acquaObiettivo = imp?.obiettivi?.acquaMl || 2500;

  const add = (categoria, tag, quando, titolo, testo, url = './', altro = {}) => {
    if (!(quando instanceof Date) || isNaN(quando) || quando <= ora) return;
    out.push({
      tag, tipo: 'promemoria', categoria,
      invio: quando.toISOString(),
      scade: new Date(quando.getTime() + 30 * MIN).toISOString(),
      titolo, testo, url, ...altro,
    });
  };

  for (let i = 0; i < giorni; i++) {
    const d = addDays(new Date(ora.getFullYear(), ora.getMonth(), ora.getDate()), i);
    const giorno = isoDay(d);
    const gs = weekdayIt(d);
    const cod = sedutaDelGiorno(imp, gs);
    const scheda = cod ? imp.schede?.[cod] : null;
    const inPalestra = !!sedutaInPalestra(imp, gs);
    const scuola = g => giornoDiScuola(g, fatti.scuola?.[g]);
    const palestra = oraPalestra(imp, gs);
    const allenato = !!fatti.allenamento?.[giorno];

    // Allenamento: nei giorni di palestra, di default un'ora prima.
    if (n.allenamento?.on && scheda && !allenato) {
      const anticipo = Math.max(5, +n.allenamento.anticipo || 60);
      add('allenamento', `allenamento:${giorno}`, atTime(giorno, minutesToTime(timeToMinutes(palestra) - anticipo)),
        `Allenamento ${tra(anticipo)}`, `Oggi alle ${palestra}: ${scheda.nome}, ${scheda.sotto[0].toLowerCase()}${scheda.sotto.slice(1)}.`, './#oggi');
    }

    // Pasti.
    const pasti = [
      ['colazione', 'Colazione', 'È ora di fare colazione.'],
      ['spuntino', scuola(giorno) ? 'Spuntino a scuola' : 'Spuntino', 'Non saltare lo spuntino.'],
      ['pranzo', inPalestra ? 'Pranzo pre-allenamento' : 'Pranzo', inPalestra ? `Mangia ora: alle ${palestra} hai ${scheda.nome}.` : 'È ora di pranzo.'],
      ['merenda', inPalestra ? 'Merenda post-allenamento' : 'Merenda', inPalestra ? 'Appena torni a casa: proteine e carboidrati.' : 'È ora della merenda.'],
      ['cena', 'Cena', 'È ora di cena.'],
      ['notte', 'Prima di dormire', 'Uno spuntino prima di andare a letto.'],
    ];
    // Idea per la colazione: ogni mattina una diversa, dentro il promemoria della colazione (o da sola alla stessa ora).
    const idea = n.ideaColazione?.on && opz.ideaColazione && !fatti.colazione?.[giorno] ? opz.ideaColazione(giorno) : null;
    if (idea && !n.colazione?.on) {
      add('pasti', `idea-colazione:${giorno}`, atTime(giorno, n.colazione?.ora || '07:00'), 'Idea per la colazione', idea, './#cibo');
    }
    if (idea) pasti[0] = ['colazione', 'Colazione: un\'idea per oggi', idea];

    // Ora di andare a letto (la sera prima di un giorno di scuola, se scelto).
    const letto = serataSonno(imp, gs, scuola(isoDay(addDays(d, 1)))) ? n.sonno.letto : null;
    if (letto) {
      const anticipo = Math.max(0, +n.sonno.anticipo || 0);
      const ore = oreDiSonno(letto, n.sonno.sveglia);
      const quando = timeToMinutes(letto) - anticipo;
      const sera = quando < 720 && quando >= 0 ? isoDay(addDays(d, 1)) : giorno; // a letto dopo mezzanotte
      add('sonno', `sonno:${giorno}`, atTime(sera, minutesToTime(quando)),
        anticipo ? `A letto ${tra(anticipo)}` : 'Ora di andare a letto',
        `Alle ${letto} a letto, sveglia alle ${n.sonno.sveglia}: ${fmtOre(ore)} di sonno. Dormire bene fa crescere i muscoli.`, './#oggi');
    }

    for (const [k, titolo, testo] of pasti) {
      const cfg = n[k];
      if (!cfg?.on) continue;
      let orario = cfg.ora;
      // lo spuntino prima di dormire non può arrivare dopo l'ora di andare a letto
      if (k === 'notte' && letto) orario = orarioSpuntinoNotte(cfg.ora, letto);
      if (k === 'pranzo' && cfg.auto && inPalestra) orario = minutesToTime(timeToMinutes(palestra) - (+cfg.anticipo || 90));
      if (k === 'merenda' && cfg.auto && inPalestra) orario = minutesToTime(timeToMinutes(palestra) + (+cfg.dopo || 105));
      add('pasti', `pasto-${k}:${giorno}`, atTime(giorno, orario), titolo, testo, './#cibo');
    }

    // Creatina: tutti i giorni, anche di riposo, se non l'hai già segnata.
    if (n.creatina?.on && !fatti.creatina?.[giorno]) {
      add('creatina', `creatina:${giorno}`, atTime(giorno, n.creatina.ora || '07:30'),
        'Creatina', '5 g di creatina, anche nei giorni di riposo.', './#oggi');
    }

    // Acqua, piano a tappe: solo se a quell'ora sei indietro. "acqua" = quanto segnare col tasto della notifica.
    if (n.acqua?.on && n.acqua.piano !== false) {
      const bevuti = fatti.acquaMl?.[giorno] || 0;
      for (const t of tappeAcqua(imp, giorno, { scuola: fatti.scuola?.[giorno], allenato })) {
        if (!t.tipo || bevuti >= t.entro) continue;
        const ml = Math.min(t.ml, t.entro - bevuti, t.tipo === 'bevi' ? 500 : 1000);
        const a = bevuti ? ` Finora ${fmtLitri(bevuti)} su ${fmtLitri(acquaObiettivo)}.` : '';
        const testo = t.tipo === 'bevi' ? `Bevi ${ml} ml adesso.${a}`
          : t.id === 'scuola' ? `Hai bevuto a scuola? Segna ${fmtLitri(ml)}.${a}` : `Hai bevuto in palestra? Segna ${fmtLitri(ml)}.${a}`;
        add('acqua', `acqua:${giorno}:${t.id}`, atTime(giorno, t.ora), `Acqua: ${t.nome.toLowerCase()}`, testo, './#oggi', { acqua: { giorno, ml } });
      }
    } else if (n.acqua?.on && (fatti.acquaMl?.[giorno] || 0) < acquaObiettivo) {
      (n.acqua.ore || []).forEach((o, j) => add('acqua', `acqua:${giorno}:${j}`, atTime(giorno, o),
        'Acqua', `Bevi un bicchiere d'acqua. Obiettivo: ${fmtLitri(acquaObiettivo)} al giorno.`, './#oggi'));
    }

    // Pesata settimanale.
    if (n.pesata?.on && gs === (+n.pesata.giorno || 1)) {
      add('pesata', `pesata:${giorno}`, atTime(giorno, n.pesata.ora || '07:00'),
        'Pesata settimanale', 'Pesati a digiuno, dopo il bagno, e segna il peso.', './#progressi');
    }
  }
  return out.sort((a, b) => a.invio.localeCompare(b.invio));
}

/** Sera con il promemoria del sonno: se "solo scuola", da domenica a giovedì (il giorno dopo c'è scuola), vacanze escluse. */
export function serataSonno(imp, giornoSett, scuolaDomani = [7, 1, 2, 3, 4].includes(giornoSett)) {
  const z = imp?.notifiche?.sonno;
  if (!z?.on || !z.letto) return false;
  return !z.soloScuola || scuolaDomani;
}

/** Ore tra l'ora di letto e la sveglia (anche a cavallo della mezzanotte). */
export function oreDiSonno(letto, sveglia) {
  const m = (timeToMinutes(sveglia) - timeToMinutes(letto) + 1440) % 1440;
  return Math.round(m / 6) / 10;
}

/** Spuntino della notte: al suo orario, ma almeno 45 minuti prima dell'ora di letto. */
export function orarioSpuntinoNotte(ora, letto) {
  const limite = timeToMinutes(letto) - 45;
  const t = timeToMinutes(ora);
  // orari dopo mezzanotte (es. 00:30) contano come "dopo"
  const dopo = t > limite || (t < 240 && limite > 720);
  return dopo ? minutesToTime(limite) : ora;
}

const fmtOre = h => { const ore = Math.floor(h); const min = Math.round((h - ore) * 60); return min ? `${ore} ore e ${min} minuti` : `${ore} ore`; };

/** Notifica di fine recupero. */
export function notificaRecupero(fine, prossimo) {
  const t = fine instanceof Date ? fine : new Date(fine);
  return {
    tag: 'recupero', tipo: 'recupero', categoria: 'recupero',
    invio: t.toISOString(),
    scade: new Date(t.getTime() + 2 * MIN).toISOString(),
    titolo: 'Recupero finito',
    testo: prossimo ? `Prossima serie: ${prossimo}.` : 'Via con la prossima serie.',
    url: './#allenamento',
  };
}

/** Descrizione breve di un promemoria per le impostazioni ("Lunedì alle 07:00"). */
export const descriviGiornoOra = (giornoSett, ora) => `${GIORNI[giornoSett][0].toUpperCase()}${GIORNI[giornoSett].slice(1)} alle ${ora}`;

/** A che ora sono i sei pasti in un giorno, con le stesse regole dei promemoria (pranzo prima della palestra, merenda dopo). */
export function orariPasti(imp, giorno) {
  const n = imp.notifiche, gs = weekdayIt(parseDay(giorno));
  const palestra = sedutaInPalestra(imp, gs) ? timeToMinutes(oraPalestra(imp, gs)) : null;
  const domani = isoDay(addDays(parseDay(giorno), 1));
  return {
    colazione: n.colazione.ora, spuntino: n.spuntino.ora, cena: n.cena.ora,
    pranzo: palestra != null && n.pranzo.auto ? minutesToTime(palestra - (+n.pranzo.anticipo || 90)) : n.pranzo.ora,
    merenda: palestra != null && n.merenda.auto ? minutesToTime(palestra + (+n.merenda.dopo || 105)) : n.merenda.ora,
    notte: serataSonno(imp, gs, giornoDiScuola(domani)) ? orarioSpuntinoNotte(n.notte.ora, n.sonno.letto) : n.notte.ora,
  };
}
