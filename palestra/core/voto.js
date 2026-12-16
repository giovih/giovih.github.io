// Voto da 1 a 10 di un alimento per l'obiettivo dell'app: SALIRE di peso e mettere muscolo.
// Premia proteine, calorie utili e carboidrati "da pasto"; toglie qualcosa per tanti zuccheri, grassi saturi,
// sale e cibi molto lavorati. Non dice mai di mangiare meno: i consigli parlano solo di cosa abbinare.
// Valori per 100 g (o 100 ml). zuccheri, fibre, saturi, sale, nova sono facoltativi (arrivano da Open Food Facts).

const n = v => (Number.isFinite(+v) && v !== null && v !== '' ? +v : null);

/**
 * @param {{kcal:number, prot:number, carb:number, grassi:number, unita?:string,
 *          zuccheri?:number, fibre?:number, saturi?:number, sale?:number, nova?:number}} al
 * @returns {{voto:number, motivi:{testo:string, buono:boolean}[], consiglio:string}|null}
 */
export function votoMassa(al) {
  const kcal = n(al?.kcal);
  if (kcal == null || kcal <= 0) return null;
  const prot = n(al.prot) || 0, carb = n(al.carb) || 0;
  const liquido = al.unita === 'ml';
  const zuccheri = n(al.zuccheri), fibre = n(al.fibre), saturi = n(al.saturi), sale = n(al.sale), nova = n(al.nova);
  const motivi = [];

  // 1) proteine per 100 kcal (fino a 4 punti)
  const protPer100kcal = prot / kcal * 100;
  let punti = Math.min(4, protPer100kcal * 0.4);
  if (protPer100kcal >= 8) motivi.push({ testo: 'Tante proteine', buono: true });
  else if (protPer100kcal >= 5) motivi.push({ testo: 'Buone proteine', buono: true });
  else if (protPer100kcal < 3) motivi.push({ testo: 'Poche proteine', buono: false });

  // 2) calorie che aiutano a crescere (fino a 2 punti)
  const energia = liquido
    ? (kcal >= 60 ? 2 : kcal >= 40 ? 1 : 0.5)
    : (kcal >= 300 ? 2 : kcal >= 150 ? 1.5 : kcal >= 80 ? 1 : 0.5);
  punti += energia;
  if (energia >= 2 && !liquido) motivi.push({ testo: 'Tante calorie utili', buono: true });

  // 3) carboidrati "da pasto" (amido, non zuccheri): fino a 1,5 punti
  const amido = carb - (zuccheri ?? carb * 0.3);
  if (amido >= 40) { punti += 1.5; motivi.push({ testo: 'Carboidrati buoni', buono: true }); }
  else if (amido >= 15) punti += 0.75;

  // 4) qualità: si parte da 2,5
  let q = 2.5;
  const zAlto = liquido ? 10 : 22.5, zMedio = liquido ? 5 : 10;
  if (zuccheri != null && zuccheri > zAlto) { q -= 1.5; motivi.push({ testo: 'Molti zuccheri', buono: false }); }
  else if (zuccheri != null && zuccheri > zMedio) q -= 0.75;
  if (saturi != null && saturi > 10) { q -= 1; motivi.push({ testo: 'Molti grassi saturi', buono: false }); }
  else if (saturi != null && saturi > 5) q -= 0.5;
  if (sale != null && sale > 1.5) { q -= 0.5; motivi.push({ testo: 'Molto salato', buono: false }); }
  if (nova === 4) { q -= 0.5; motivi.push({ testo: 'Molto lavorato', buono: false }); }
  if (fibre != null && fibre >= 6) { q += 0.5; motivi.push({ testo: 'Ricco di fibre', buono: true }); }
  punti += Math.max(0, q);

  const voto = Math.max(1, Math.min(10, Math.round(punti)));
  const buoni = motivi.filter(m => m.buono), altri = motivi.filter(m => !m.buono);
  const scelti = [...buoni.slice(0, 2), ...altri.slice(0, 2)];

  let consiglio;
  if (voto >= 8) consiglio = 'Ottimo per crescere.';
  else if (voto >= 6) consiglio = protPer100kcal < 5 ? 'Va bene: abbinalo a qualcosa con proteine.' : 'Buona scelta per crescere.';
  else if (voto >= 4) consiglio = 'Va bene ogni tanto: abbinalo a qualcosa con proteine.';
  else consiglio = 'Dà poco per i muscoli: mangialo insieme a un cibo con proteine.';
  return { voto, motivi: scelti, consiglio };
}
