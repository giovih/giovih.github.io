// Ricette mie e lista della spesa: solo calcoli (niente salvataggio), così si possono provare nei test.

import { perQuantita } from './nutrition.js';
import { normalizza, PRESET } from './foods.js';

const r1 = v => Math.round((+v || 0) * 10) / 10;

/**
 * Valori di un ingrediente: se ha i valori per 100 g si ricalcolano dai grammi,
 * altrimenti valgono quelli scritti (per la quantità indicata).
 */
export function valoriIngrediente(x) {
  if (x?.per100) return perQuantita(x.per100, x.quantita);
  return { kcal: Math.round(+x?.kcal || 0), prot: r1(x?.prot), carb: r1(x?.carb), grassi: r1(x?.grassi) };
}

/** Totale della ricetta e valori di una porzione. */
export function valoriRicetta(ricetta) {
  const tot = { kcal: 0, prot: 0, carb: 0, grassi: 0 };
  for (const x of ricetta?.ingredienti || []) {
    const v = valoriIngrediente(x);
    for (const k in tot) tot[k] += v[k];
  }
  const n = +ricetta?.porzioni > 0 ? +ricetta.porzioni : 1;
  const porzione = { kcal: Math.round(tot.kcal / n), prot: r1(tot.prot / n), carb: r1(tot.carb / n), grassi: r1(tot.grassi / n) };
  return { totale: { kcal: Math.round(tot.kcal), prot: r1(tot.prot), carb: r1(tot.carb), grassi: r1(tot.grassi) }, porzione, porzioni: n };
}

/** Cibo da aggiungere al diario a partire da una ricetta (valori di 1 porzione). */
export function ciboDaRicetta(ricetta) {
  const { porzione } = valoriRicetta(ricetta);
  return {
    nome: ricetta.nome || 'Ricetta', ...porzione, porzioni: 1, base: porzione,
    descrizione: (ricetta.ingredienti || []).map(x => x.nome).join(', '),
    fonte: 'ricetta', rif: ricetta.id,
  };
}

/** Chiave stabile di una voce della spesa (nome senza accenti e maiuscole + unità). */
export const chiaveSpesa = (nome, unita = '') => (normalizza(nome).replace(/ /g, '-') || 'voce') + (unita ? '_' + unita : '');

/**
 * Lista della spesa dai pasti pianificati (cibi con pianificato e giorno da oggi in poi).
 * Le ricette si aprono nei loro ingredienti, in proporzione alle porzioni. Le voci uguali si sommano.
 * @returns {{chiave:string, nome:string, quantita:number|null, unita:string|null, volte:number, giorni:string[]}[]}
 */
export function listaSpesa(cibi, ricette, oggi) {
  const perId = new Map((ricette || []).map(r => [r.id, r]));
  const voci = new Map();
  const metti = (nome, quantita, unita, giorno) => {
    const u = quantita > 0 ? (unita || 'g') : null;
    const k = chiaveSpesa(nome, u);
    const v = voci.get(k) || { chiave: k, nome: nome.trim(), quantita: null, unita: u, volte: 0, giorni: [] };
    if (quantita > 0) v.quantita = Math.round(((v.quantita || 0) + quantita) * 10) / 10;
    v.volte++;
    if (!v.giorni.includes(giorno)) v.giorni.push(giorno);
    voci.set(k, v);
  };
  for (const c of cibi || []) {
    if (!c.pianificato || !(c.giorno >= oggi)) continue;
    const ric = c.fonte === 'ricetta' ? perId.get(c.rif) : null;
    if (ric) {
      const f = (+c.porzioni > 0 ? +c.porzioni : 1) / (+ric.porzioni > 0 ? +ric.porzioni : 1);
      for (const x of ric.ingredienti || []) metti(x.nome, (+x.quantita || 0) * f, x.unita, c.giorno);
    } else if (c.fonte === 'preset' && PRESET.some(p => p.id === c.rif)) {
      // pasti del menu: ingredienti con le quantità, così la spesa si somma
      const f = +c.porzioni > 0 ? +c.porzioni : 1;
      for (const [nome, q, unita] of PRESET.find(p => p.id === c.rif).ingredienti) metti(nome, q * f, unita || 'g', c.giorno);
    } else if (c.quantita > 0) {
      metti(c.nome, +c.quantita, c.unita, c.giorno);
    } else if (c.fonte === 'preset' && c.descrizione) {
      // pasti della scheda: "3 uova, 2 fette di pane, 1 banana" → una voce per pezzo
      for (const pezzo of c.descrizione.split(/,| e (?=\d)/).map(x => x.trim()).filter(Boolean)) metti(pezzo, 0, null, c.giorno);
    } else {
      metti(c.nome.split(' · ')[0], 0, null, c.giorno);
    }
  }
  return [...voci.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
}
