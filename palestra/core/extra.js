// Calcoli per: recupero dei muscoli, cibi fuori casa, "mi mancano kcal", costo dei pasti,
// cosa cucinare in anticipo, previsione del peso e misure del corpo.
// Tutto puro (senza interfaccia), così si prova con i test.

import { sedutePassate, serieFatte } from './progression.js';
import { normalizza } from './foods.js';
import { addDaysIso, daysBetween } from './dates.js';
import { pesiOrdinati, ritmoPeso } from './nutrition.js';
import { listaSpesa } from './ricette.js';

/* =====================================================================
   Recupero dei muscoli
   ===================================================================== */

/**
 * Per ogni gruppo: quando l'hai allenato l'ultima volta e se è già recuperato.
 * Tempo di recupero: 48 ore, 72 se hai fatto 6 serie o più in quella seduta.
 * stato: 'stanco' (meno di 2/3 del tempo), 'quasi', 'pronto'.
 * @returns {Object<string, {ore:number, serie:number, servono:number, stato:string, pronto:number}>}
 */
export function recuperoMuscoli(sessioni, adesso = Date.now(), gruppoDi = () => null) {
  const out = {};
  for (const s of sedutePassate(sessioni)) { // dalla più recente
    const fine = Date.parse(s.fine || s.data);
    if (!Number.isFinite(fine) || fine > adesso) continue;
    const perGruppo = {};
    for (const v of s.voci || []) {
      const n = serieFatte(v).length;
      if (!n) continue;
      const g = v.gruppo || gruppoDi(v.ex) || null;
      if (g) perGruppo[g] = (perGruppo[g] || 0) + n;
    }
    for (const [g, serie] of Object.entries(perGruppo)) {
      if (out[g]) continue;
      const ore = (adesso - fine) / 3600000;
      const servono = serie >= 6 ? 72 : 48;
      const stato = ore < servono * 2 / 3 ? 'stanco' : ore < servono ? 'quasi' : 'pronto';
      out[g] = { ore: Math.max(0, ore), serie, servono, stato, pronto: fine + servono * 3600000 };
    }
  }
  return out;
}

/* =====================================================================
   Cibi fuori casa (valori indicativi a porzione)
   ===================================================================== */

const p = (nome, porzione, kcal, prot, carb, grassi) => ({ nome, porzione, kcal, prot, carb, grassi });

export const FUORI_CASA = [
  { categoria: 'Al bar', voci: [
    p('Cornetto vuoto', '1 pezzo', 280, 5, 33, 14),
    p('Cornetto alla crema', '1 pezzo', 330, 6, 40, 16),
    p('Cappuccino', '1 tazza', 90, 5, 7, 5),
    p('Toast prosciutto e formaggio', '1 toast', 330, 17, 32, 14),
    p('Tramezzino tonno e uova', '1 tramezzino', 300, 12, 25, 17),
    p('Panino prosciutto crudo e mozzarella', '1 panino', 480, 24, 48, 20),
    p('Piadina crudo e formaggio', '1 piadina', 600, 26, 55, 30),
    p('Spremuta d\'arancia', '1 bicchiere', 90, 1, 20, 0),
  ] },
  { categoria: 'Supermercato', voci: [
    p('Yogurt greco bianco', '1 vasetto 170 g', 125, 17, 6, 3),
    p('Latte proteico', '1 bottiglia 250 ml', 150, 25, 10, 2),
    p('Barretta proteica', '1 barretta 55 g', 200, 20, 18, 7),
    p('Frutta secca mista', '1 bustina 40 g', 240, 7, 6, 21),
    p('Banana', '1 banana', 105, 1, 27, 0),
    p('Sandwich al pollo', '1 confezione', 400, 20, 40, 17),
    p('Insalata di riso pronta', '1 vaschetta 300 g', 450, 12, 60, 17),
    p('Mozzarella', '1 da 125 g', 300, 23, 2, 23),
    p('Bresaola', '1 confezione 80 g', 120, 26, 0, 2),
    p('Pane e prosciutto cotto', '100 g pane, 60 g cotto', 340, 19, 55, 5),
  ] },
  { categoria: 'Fast food e pizzeria', voci: [
    p('Cheeseburger', '1 panino', 300, 15, 33, 13),
    p('Hamburger doppio con formaggio', '1 panino', 510, 26, 42, 26),
    p('Patatine fritte medie', '1 porzione', 340, 4, 43, 17),
    p('Crocchette di pollo', '6 pezzi', 270, 15, 16, 16),
    p('Pizza margherita', '1 pizza intera', 800, 32, 110, 25),
    p('Pizza al taglio', '1 trancio', 300, 10, 40, 11),
    p('Panino kebab', '1 panino', 650, 35, 60, 28),
  ] },
  { categoria: 'Distributore', voci: [
    p('Cracker', '1 pacchetto', 130, 3, 20, 4),
    p('Merendina tipo cornetto', '1 pezzo 50 g', 200, 3, 25, 10),
    p('Snack cioccolato e arachidi', '1 barretta 50 g', 250, 5, 30, 12),
    p('Taralli', '1 pacchetto 40 g', 190, 4, 25, 8),
  ] },
];

/* =====================================================================
   "Mi mancano X kcal": aggiunte veloci e combinazioni
   ===================================================================== */

export const AGGIUNTE = [
  p('Frullato massa (latte, banana, avena, burro d\'arachidi)', '300 ml latte, 1 banana, 40 g avena, 20 g burro d\'arachidi', 680, 24, 88, 25),
  p('Panino prosciutto e formaggio', '1 panino', 450, 24, 48, 17),
  p('Frutta secca', '40 g', 240, 7, 6, 21),
  p('Yogurt greco, miele e granola', '170 g yogurt, 15 g miele, 40 g granola', 340, 21, 45, 9),
  p('Pane e crema di nocciole', '60 g pane, 20 g crema', 270, 6, 41, 9),
  p('Latte e biscotti', '250 ml latte, 6 biscotti', 340, 11, 46, 12),
  p('Banana e burro d\'arachidi', '1 banana, 20 g burro d\'arachidi', 225, 6, 30, 10),
  p('Ciotola di cereali e latte', '50 g cereali, 250 ml latte', 310, 12, 49, 7),
  p('Toast prosciutto e formaggio', '1 toast', 330, 17, 32, 14),
  p('Uova sode', '3 uova', 230, 19, 1, 16),
  p('Riso al latte o budino proteico', '1 vasetto', 200, 20, 20, 4),
  p('Avena con latte', '60 g avena, 250 ml latte', 350, 16, 50, 10),
];

/**
 * Fino a 3 proposte (da 1 a 3 aggiunte ciascuna) per coprire `mancano` kcal:
 * il totale sta tra il 90% e il 130% di quello che manca. Prima quelle con meno pezzi e più proteine.
 */
export function proposteMancanti(mancano, aggiunte = AGGIUNTE, quante = 3) {
  if (!(mancano > 0)) return [];
  const n = aggiunte.length;
  const combo = [];
  const prova = idx => {
    const voci = idx.map(i => aggiunte[i]);
    const kcal = voci.reduce((t, x) => t + x.kcal, 0);
    if (kcal < mancano * 0.9 || kcal > Math.max(mancano * 1.3, mancano + 150)) return;
    const prot = voci.reduce((t, x) => t + x.prot, 0);
    combo.push({ voci, kcal, prot, scarto: Math.abs(kcal - mancano) });
  };
  for (let i = 0; i < n; i++) {
    prova([i]);
    for (let j = i + 1; j < n; j++) {
      prova([i, j]);
      for (let k = j + 1; k < n; k++) prova([i, j, k]);
    }
  }
  combo.sort((a, b) => a.voci.length - b.voci.length || (b.prot - a.prot) || a.scarto - b.scarto);
  // niente due proposte con la stessa aggiunta principale
  const usate = new Set(), out = [];
  for (const c of combo) {
    if (usate.has(c.voci[0].nome)) continue;
    usate.add(c.voci[0].nome);
    out.push(c);
    if (out.length >= quante) break;
  }
  if (!out.length) { // manca tantissimo: le aggiunte più grandi insieme
    const top = [...aggiunte].sort((a, b) => b.kcal - a.kcal).slice(0, 3);
    out.push({ voci: top, kcal: top.reduce((t, x) => t + x.kcal, 0), prot: top.reduce((t, x) => t + x.prot, 0), scarto: 0 });
  }
  return out;
}

/* =====================================================================
   Costo dei pasti
   ===================================================================== */

export const chiavePrezzo = nome => (normalizza(String(nome || '').split(' · ')[0]).replace(/ /g, '-') || 'cibo').slice(0, 60);

/** Costo in euro di un cibo del diario, se c'è il prezzo. prezzo = { euro, grammi } (grammi null = a porzione). */
export function costoCibo(c, prezzo) {
  if (!prezzo || !(prezzo.euro >= 0)) return null;
  if (prezzo.grammi > 0) return c.quantita > 0 ? (prezzo.euro * c.quantita) / prezzo.grammi : null;
  return prezzo.euro * (+c.porzioni > 0 ? +c.porzioni : 1);
}

/**
 * Riepilogo dei costi negli ultimi `giorni` giorni (fino a oggi compreso, solo cibi mangiati).
 * @returns {{ alimenti: {chiave, nome, volte, prezzo, costo, prot, euroPer10gProt}[], perGiorno:number|null, giorniConDati:number, coperti:number }}
 */
export function riepilogoCosti(cibi, prezzi, oggi, giorni = 7) {
  const da = addDaysIso(oggi, -(giorni - 1));
  const recenti = (cibi || []).filter(c => c.giorno >= da && c.giorno <= oggi && !c.pianificato);
  const mappa = new Map();
  const perGiorno = {};
  let coperti = 0;
  for (const c of recenti) {
    const k = chiavePrezzo(c.nome);
    const a = mappa.get(k) || { chiave: k, nome: String(c.nome || 'Cibo').split(' · ')[0], volte: 0, prezzo: prezzi[k] || null, costo: 0, prot: 0, conQuantita: false };
    a.volte++;
    if (c.quantita > 0) a.conQuantita = true;
    const e = costoCibo(c, prezzi[k]);
    if (e != null) {
      a.costo += e; a.prot += +c.prot || 0;
      perGiorno[c.giorno] = (perGiorno[c.giorno] || 0) + e;
      coperti++;
    }
    mappa.set(k, a);
  }
  const alimenti = [...mappa.values()].map(a => ({ ...a, euroPer10gProt: a.prot >= 1 && a.costo > 0 ? (a.costo / a.prot) * 10 : null }))
    .sort((x, y) => y.volte - x.volte || x.nome.localeCompare(y.nome, 'it'));
  const gg = Object.keys(perGiorno);
  return {
    alimenti, coperti, totali: recenti.length, giorniConDati: gg.length,
    perGiorno: gg.length ? gg.reduce((t, g) => t + perGiorno[g], 0) / gg.length : null,
  };
}

/* =====================================================================
   Cucinare in anticipo (dai pasti pianificati)
   ===================================================================== */

const DA_CUCINARE = /pollo|tacchino|manzo|maiale|vitello|carne|macinato|hamburger|salmone|merluzzo|pesce|riso|pasta|quinoa|farro|orzo|cous|patat|uova|uovo|ceci|lentic|fagiol|legumi|zucchin|broccol|verdur|spinac/;

/**
 * Cosa preparare per i prossimi `giorni` giorni: ricette (porzioni totali) e ingredienti da cuocere.
 * @returns {{ ricette: {id, nome, porzioni, giorni:string[]}[], cuocere: {nome, quantita, unita, giorni:string[]}[] }}
 */
export function daCucinare(cibi, ricette, oggi, giorni = 7) {
  const fino = addDaysIso(oggi, giorni - 1);
  const pianificati = (cibi || []).filter(c => c.pianificato && c.giorno >= oggi && c.giorno <= fino);
  const perId = new Map((ricette || []).map(r => [r.id, r]));
  const ric = new Map();
  for (const c of pianificati) {
    const r = c.fonte === 'ricetta' ? perId.get(c.rif) : null;
    if (!r) continue;
    const x = ric.get(r.id) || { id: r.id, nome: r.nome, porzioni: 0, giorni: [] };
    x.porzioni += +c.porzioni > 0 ? +c.porzioni : 1;
    if (!x.giorni.includes(c.giorno)) x.giorni.push(c.giorno);
    ric.set(r.id, x);
  }
  const cuocere = listaSpesa(pianificati, ricette, oggi)
    .filter(v => DA_CUCINARE.test(normalizza(v.nome)))
    .map(v => ({ nome: v.nome, quantita: v.quantita, unita: v.unita, giorni: [...v.giorni].sort() }));
  return { ricette: [...ric.values()].sort((a, b) => b.porzioni - a.porzioni), cuocere };
}

/* =====================================================================
   Previsione del peso
   ===================================================================== */

/**
 * Se continui al ritmo attuale: peso tra 1 e 3 mesi e quando arrivi al traguardo.
 * @returns {{ ritmo:number, tra1m:number, tra3m:number, traguardo:{kg:number, giorno:string|null}|null, sale:boolean }|null}
 */
export function previsionePeso(pesiIn, oggi, traguardo = null) {
  const pesi = pesiOrdinati(pesiIn);
  const ritmo = ritmoPeso(pesi, oggi);
  if (ritmo == null || !pesi.length) return null;
  const ult = pesi[pesi.length - 1];
  const giorniDa = daysBetween(ult.giorno, oggi);
  const ora = ult.kg + (ritmo / 7) * Math.max(0, giorniDa);
  const sale = ritmo > 0.05;
  const t = Number(traguardo) > 0 ? Number(traguardo) : null;
  let tg = null;
  if (t) {
    if (t <= ora) tg = { kg: t, giorno: oggi, raggiunto: true };
    else tg = { kg: t, giorno: sale ? addDaysIso(oggi, Math.ceil(((t - ora) / ritmo) * 7)) : null, raggiunto: false };
  }
  const r1 = x => Math.round(x * 10) / 10;
  return { ritmo, ora: r1(ora), tra1m: r1(ora + ritmo * (30 / 7)), tra3m: r1(ora + ritmo * (91 / 7)), traguardo: tg, sale };
}

/* =====================================================================
   Misure del corpo
   ===================================================================== */

export const MISURE = [
  { k: 'braccio', nome: 'Braccio', aiuto: 'Contratto, nel punto più grosso' },
  { k: 'petto', nome: 'Petto', aiuto: 'All\'altezza dei capezzoli, braccia giù' },
  { k: 'spalle', nome: 'Spalle', aiuto: 'Giro completo nel punto più largo' },
  { k: 'vita', nome: 'Vita', aiuto: 'All\'altezza dell\'ombelico, senza tirare la pancia' },
  { k: 'coscia', nome: 'Coscia', aiuto: 'Nel punto più grosso, in piedi' },
  { k: 'polpaccio', nome: 'Polpaccio', aiuto: 'Nel punto più grosso, in piedi' },
];

/** Per ogni misura: ultimo valore, primo valore e differenza. misure = [{giorno, braccio, ...}]. */
export function riepilogoMisure(misure) {
  const ord = [...(misure || [])].sort((a, b) => (a.giorno < b.giorno ? -1 : 1));
  const out = {};
  for (const m of MISURE) {
    const con = ord.filter(x => +x[m.k] > 0);
    if (!con.length) continue;
    const primo = con[0], ultimo = con[con.length - 1];
    out[m.k] = { ultimo: +ultimo[m.k], giorno: ultimo.giorno, primo: +primo[m.k], diff: Math.round((ultimo[m.k] - primo[m.k]) * 10) / 10, punti: con.map(x => ({ giorno: x.giorno, y: +x[m.k] })) };
  }
  return out;
}

/* =====================================================================
   1RM: tabella dei pesi per ripetizioni
   ===================================================================== */

/** Dal massimale stimato, il peso per 1..12 ripetizioni (Epley inverso), arrotondato a `passo`. */
export function tabellaRipetizioni(unoRM, passo = 2.5) {
  if (!(unoRM > 0)) return [];
  return [1, 2, 3, 4, 5, 6, 8, 10, 12].map(r => {
    const kg = r === 1 ? unoRM : unoRM / (1 + r / 30);
    return { reps: r, kg: r === 1 ? Math.round(kg * 2) / 2 : Math.round(kg / passo) * passo, perc: Math.round((kg / unoRM) * 100) };
  });
}
