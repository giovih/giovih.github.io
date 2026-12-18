// Calcolatore dei dischi per il bilanciere: dato il peso totale, quali dischi mettere per lato.

/** Dischi che di solito ci sono in palestra (kg), dal più grande al più piccolo. */
export const DISCHI_STANDARD = [25, 20, 15, 10, 5, 2.5, 1.25];
/** Bilancieri comuni: olimpico 20 kg, da donna 15 kg, corto / EZ 10 kg. */
export const BILANCIERI = [20, 15, 10];

const arrot = x => Math.round(x * 1000) / 1000;

/**
 * Dischi per lato per arrivare a `totale` kg (bilanciere compreso).
 * Ritorna { perLato: [kg...], caricato, esatto, sotto } dove `caricato` è il peso vero che ottieni
 * (se non si arriva preciso, il più vicino sotto), `sotto` è true se il totale è meno del solo bilanciere.
 */
export function calcolaDischi(totale, bilanciere = 20, disponibili = DISCHI_STANDARD) {
  const t = Number(totale);
  const bar = Number(bilanciere) || 0;
  if (!Number.isFinite(t) || t <= 0) return { perLato: [], caricato: bar, esatto: false, sotto: true };
  if (t < bar) return { perLato: [], caricato: bar, esatto: false, sotto: true };
  const dischi = [...new Set((disponibili || []).map(Number).filter(x => x > 0))].sort((a, b) => b - a);
  let resto = arrot((t - bar) / 2);
  const perLato = [];
  for (const d of dischi) {
    while (resto + 1e-9 >= d && perLato.length < 20) { perLato.push(d); resto = arrot(resto - d); }
  }
  const caricato = arrot(bar + 2 * perLato.reduce((a, b) => a + b, 0));
  return { perLato, caricato, esatto: Math.abs(caricato - t) < 1e-6, sotto: false };
}

/** Raggruppa i dischi uguali: [20, 20, 5] -> [{ kg: 20, n: 2 }, { kg: 5, n: 1 }]. */
export function raggruppa(perLato) {
  const out = [];
  for (const d of perLato) {
    const ult = out[out.length - 1];
    if (ult && ult.kg === d) ult.n++; else out.push({ kg: d, n: 1 });
  }
  return out;
}
