// "Cosa mangio?": idee per un pasto calcolate sul telefono, gratis e senza internet.
// Ogni idea è fatta di alimenti veri del database (con i grammi), scalata su quanto ti serve per quel pasto.
// Tiene conto di cosa hai già mangiato oggi e negli ultimi giorni, per non ripeterti.
// L'obiettivo è salire di peso: le porzioni non scendono mai sotto quello che ti serve.

import { ALIMENTI, PASTI, obiettivoPasto, normalizza, cercaLocale } from './foods.js';
import { perQuantita, totali } from './nutrition.js';
import { daysBetween } from './dates.js';

// voce: [id alimento senza "db-", grammi, passo di arrotondamento (0 = automatico), fissa (non si scala)]
const v = (id, g, passo = 0, fissa = false) => ({ id: 'db-' + id, g, passo, fissa });
const F = (id, g) => v(id, g, 0, true);
const t = (id, nome, pasti, gusto, voci, veloce = true) => ({ id, nome, pasti, gusto, voci, veloce });

const COLAZIONE = ['colazione'];
const SPUNTINO = ['spuntino', 'merenda', 'notte'];
const PRINCIPALE = ['pranzo', 'cena'];

export const IDEE = [
  // ---------- Colazione
  t('c-porridge', 'Porridge con banana e burro d\'arachidi', COLAZIONE, 'dolce', [v('avena', 70), v('latte', 250, 50), v('banana', 120, 60), v('burro-arachidi', 15)], false),
  t('c-uova-pane', 'Uova, pane integrale e prosciutto', COLAZIONE, 'salato', [v('uova', 110, 55), v('pane-integrale', 70, 35), v('prosciutto-cotto', 40), F('arancia', 200)], false),
  t('c-yogurt-muesli', 'Yogurt greco, muesli e mandorle', COLAZIONE, 'dolce', [v('yogurt-greco', 200, 50), v('muesli', 60), v('mandorle', 20), F('miele', 10)]),
  t('c-pancake', 'Pancake di avena, uova e banana', COLAZIONE, 'dolce', [v('avena', 60), v('uova', 110, 55), v('banana', 120, 60), F('miele', 10)], false),
  t('c-toast', 'Toast prosciutto e formaggio con latte', COLAZIONE, 'salato', [v('pancarre', 75, 25), v('prosciutto-cotto', 50), v('formaggio', 20), v('latte', 250, 50)]),
  t('c-cereali', 'Latte, cereali, banana e frutta secca', COLAZIONE, 'dolce', [v('latte', 300, 50), v('cereali', 60), v('banana', 120, 60), v('frutta-secca', 20)]),
  t('c-nocciole', 'Pane e crema di nocciole, latte e yogurt greco', COLAZIONE, 'dolce', [v('pane', 70, 35), v('crema-nocciole', 20), v('latte', 250, 50), v('yogurt-greco', 150, 50)]),
  t('c-skyr', 'Skyr con granola e frutti di bosco', COLAZIONE, 'dolce', [v('skyr', 200, 50), v('granola', 50), F('frutti-bosco', 100), F('miele', 10)]),
  t('c-fette-ricotta', 'Fette biscottate, ricotta e miele con latte', COLAZIONE, 'dolce', [v('fette-biscottate', 36, 9), v('ricotta', 100), v('miele', 15), v('latte', 250, 50)]),
  t('c-piadina-uova', 'Piadina con uova strapazzate', COLAZIONE, 'salato', [v('piadina', 110), v('uova', 110, 55), F('pomodori', 150)], false),
  t('c-frullato', 'Frullato di latte, banana, avena e burro d\'arachidi', COLAZIONE, 'dolce', [v('latte', 300, 50), v('banana', 120, 60), v('avena', 40), v('burro-arachidi', 15)]),
  // ---------- Spuntino, merenda, prima di dormire
  t('s-panino-cotto', 'Panino prosciutto cotto e formaggio', SPUNTINO, 'salato', [v('pane', 90, 45), v('prosciutto-cotto', 50), v('formaggio', 20)]),
  t('s-yogurt-cereali', 'Yogurt greco, cereali e banana', SPUNTINO, 'dolce', [v('yogurt-greco', 150, 50), v('cereali', 40), v('banana', 120, 60)]),
  t('s-barretta', 'Barretta proteica, banana e frutta secca', SPUNTINO, 'dolce', [v('barretta', 60, 60), v('banana', 120, 60), v('frutta-secca', 20)]),
  t('s-panino-arachidi', 'Panino burro d\'arachidi e banana', SPUNTINO, 'dolce', [v('pane', 90, 45), v('burro-arachidi', 30), v('banana', 120, 60)]),
  t('s-frullato', 'Frullato latte, banana e avena', SPUNTINO, 'dolce', [v('latte', 250, 50), v('banana', 120, 60), v('avena', 30), v('burro-arachidi', 15)]),
  t('s-gallette-tonno', 'Gallette di riso, tonno e mandorle', SPUNTINO, 'salato', [v('gallette-riso', 30), v('tonno-naturale', 80, 80), v('mandorle', 20)]),
  t('s-piadina-bresaola', 'Piadina con bresaola e stracchino', SPUNTINO, 'salato', [v('piadina', 110), v('bresaola', 50), v('stracchino', 40)]),
  t('s-fiocchi', 'Fiocchi di latte, crackers e noci', SPUNTINO, 'salato', [v('fiocchi-latte', 150, 150), v('crackers', 25, 25), v('noci', 15)]),
  t('s-latte-biscotti', 'Latte e biscotti con frutta secca', SPUNTINO, 'dolce', [v('latte', 250, 50), v('biscotti', 40), v('frutta-secca', 15)]),
  t('s-skyr-noci', 'Skyr, noci e miele', SPUNTINO, 'dolce', [v('skyr', 170), v('noci', 15), F('miele', 10)]),
  t('s-toast', 'Toast con prosciutto e sottilette', SPUNTINO, 'salato', [v('pancarre', 50, 25), v('prosciutto-cotto', 40), v('sottilette', 20)]),
  // ---------- Pranzo e cena
  t('m-pasta-pollo', 'Pasta al pomodoro con pollo', PRINCIPALE, 'salato', [v('pasta', 100), v('pollo', 120), F('passata', 100), F('olio', 10), F('parmigiano', 10)], false),
  t('m-riso-salmone', 'Riso e salmone con verdure', PRINCIPALE, 'salato', [v('riso', 100), v('salmone', 120), F('verdure', 200), F('olio', 10)], false),
  t('m-pasta-tonno', 'Pasta al tonno e pomodorini', PRINCIPALE, 'salato', [v('pasta', 110), v('tonno-olio', 80, 80), F('pomodori', 150), F('olio', 10)], false),
  t('m-pollo-patate', 'Pollo con patate al forno e pane', PRINCIPALE, 'salato', [v('pollo', 150), v('patate-forno', 300), v('pane', 50, 25), F('insalata', 80)], false),
  t('m-manzo-riso', 'Manzo con riso basmati e zucchine', PRINCIPALE, 'salato', [v('manzo', 150), v('riso-basmati', 100), F('zucchine', 200), F('olio', 10)], false),
  t('m-frittata', 'Frittata con pane e verdure', PRINCIPALE, 'salato', [v('uova', 165, 55), v('pane', 100, 25), F('verdure', 200), F('olio', 10), F('parmigiano', 10)], false),
  t('m-burger', 'Hamburger nel panino con patate al forno', PRINCIPALE, 'salato', [v('hamburger-manzo', 120, 60), v('pane-hamburger', 70), v('patate-forno', 200), F('insalata', 80)], false),
  t('m-gnocchi', 'Gnocchi al ragù con parmigiano', PRINCIPALE, 'salato', [v('gnocchi', 250), v('ragu', 100), F('parmigiano', 15)], false),
  t('m-pasta-ceci', 'Pasta e ceci', PRINCIPALE, 'salato', [v('pasta', 90), v('ceci', 120), F('olio', 10), F('parmigiano', 10)], false),
  t('m-couscous', 'Cous cous con pollo e verdure', PRINCIPALE, 'salato', [v('couscous', 90), v('pollo', 120), F('verdure', 200), F('olio', 10)], false),
  t('m-merluzzo', 'Merluzzo con patate e pane', PRINCIPALE, 'salato', [v('merluzzo', 200), v('patate', 300), v('pane', 50, 25), F('olio', 15)], false),
  t('m-piadina-pollo', 'Piadina con pollo e mozzarella', PRINCIPALE, 'salato', [v('piadina', 110), v('pollo', 120), v('mozzarella', 60), F('insalata', 80)], false),
  t('m-pizza', 'Pizza margherita', PRINCIPALE, 'salato', [v('pizza', 350, 50)]),
  t('m-riso-lenticchie', 'Riso e lenticchie con parmigiano', PRINCIPALE, 'salato', [v('riso', 90), v('lenticchie', 200), F('olio', 10), F('parmigiano', 10)], false),
  t('m-tacchino-farro', 'Farro con tacchino e verdure', PRINCIPALE, 'salato', [v('farro', 90), v('tacchino', 130), F('verdure', 200), F('olio', 10)], false),
];

// alimenti che si mangiano quasi ogni giorno: ripeterli non conta (o conta poco)
const BASE_COMUNI = new Set(['db-olio', 'db-verdure', 'db-insalata', 'db-pomodori', 'db-passata', 'db-miele', 'db-parmigiano', 'db-latte', 'db-pane', 'db-banana']);

const alimento = id => ALIMENTI.find(x => x.id === id);

const arrotonda = (g, passo) => {
  const p = passo || (g >= 100 ? 10 : 5);
  return Math.max(p, Math.round(g / p) * p);
};

/** Un'idea con i grammi adattati alle kcal che ti servono. */
export function scala(idea, kcal) {
  const base = idea.voci.map(x => ({ ...x, al: alimento(x.id) })).filter(x => x.al);
  const kcalDi = (al, g) => (al.kcal * g) / 100;
  const fisse = base.filter(x => x.fissa).reduce((s, x) => s + kcalDi(x.al, x.g), 0);
  const variabili = base.filter(x => !x.fissa).reduce((s, x) => s + kcalDi(x.al, x.g), 0) || 1;
  const f = Math.max(0.6, Math.min(1.9, (kcal - fisse) / variabili));
  const voci = base.map(x => {
    const g = x.fissa ? x.g : arrotonda(x.g * f, x.passo);
    const val = perQuantita(x.al, g);
    return {
      rif: x.al.id, nome: x.al.nome, quantita: g, unita: x.al.unita || 'g',
      per100: { kcal: x.al.kcal, prot: x.al.prot, carb: x.al.carb, grassi: x.al.grassi },
      ...val,
    };
  });
  return { id: idea.id, nome: idea.nome, gusto: idea.gusto, voci, tot: totali(voci) };
}

/**
 * Quanto ti serve in quel pasto: l'obiettivo del pasto meno quello che hai già messo,
 * più una parte di quello che manca alla giornata se sei rimasto indietro. Mai meno di uno spuntino.
 */
export function obiettivoIdea(pasto, ob, vociGiorno = [], adesso = null) {
  const mio = obiettivoPasto(pasto, ob);
  const mangiato = totali(vociGiorno.filter(c => c.pasto === pasto));
  const giorno = totali(vociGiorno);
  // i pasti ancora vuoti contano come "da mangiare", tranne quelli prima dell'ora attuale (saltati)
  const ia = adesso ? PASTI.findIndex(p => p.key === adesso) : -1;
  const dopo = PASTI.filter((p, j) => p.key !== pasto && j >= ia && !vociGiorno.some(c => c.pasto === p.key))
    .reduce((s, p) => s + obiettivoPasto(p.key, ob).kcal, 0);
  const resto = Math.max(0, mio.kcal - mangiato.kcal);
  const indietro = Math.max(0, ob.kcalMin - giorno.kcal - resto - dopo);
  const kcal = Math.min(1200, Math.max(250, resto + Math.min(400, indietro * 0.5)));
  const prot = Math.max(10, mio.prot - mangiato.prot);
  return { kcal: Math.round(kcal / 10) * 10, prot, giaMangiato: mangiato.kcal, pastoKcal: mio.kcal };
}

/** Alimenti mangiati negli ultimi giorni (id del database e nomi), per non ripetersi. */
export function mangiatiDiRecente(cibi, oggi, giorni = 3) {
  const ids = new Map(), nomi = new Set();
  for (const c of cibi || []) {
    if (!c?.giorno) continue;
    const d = daysBetween(c.giorno, oggi);
    if (d < 0 || d > giorni) continue;
    if (c.rif) ids.set(c.rif, Math.min(ids.get(c.rif) ?? 99, d));
    if (c.nome) nomi.add(normalizza(c.nome));
    const m = /^Idea: (.+)$/.exec(c.descrizione || '');
    if (m) nomi.add('idea:' + normalizza(m[1]));
  }
  return { ids, nomi };
}

/* ---------- capire cosa scrivi ---------- */

const PAROLE_PASTO = [
  ['colazione', /colazion/], ['spuntino', /spuntin|scuola|ricreazion|intervall/], ['pranzo', /pranz/],
  ['merenda', /merend|dopo (la )?palestra|post/], ['cena', /cena|stasera/], ['notte', /dormire|notte|letto/],
];
const VUOTE = new Set('vorrei voglio mangiare mangio qualcosa cosa che per una uno un il lo la le gli di da in a e o con senza non ho mi va oggi ora adesso tipo fare idea idee altro altre piu meno po poco molto tanto tanta tanti tante sia anche ma pero proposta proposte qualche oppure del della dei delle al alla ai alle nel nella sul sulla'.split(' '));

/** Ricava da una frase il pasto, cosa vuoi, cosa non vuoi e se preferisci dolce, salato o veloce. */
export function capisci(testo) {
  const q = normalizza(testo);
  const out = { pasto: null, con: [], senza: [], gusto: null, veloce: false, proteine: false };
  if (!q) return out;
  for (const [k, re] of PAROLE_PASTO) if (re.test(q)) { out.pasto = k; break; }
  if (/\bdolc/.test(q)) out.gusto = 'dolce';
  if (/\bsalat/.test(q)) out.gusto = 'salato';
  if (/velo|fretta|pront|senza cucinare|non cucin/.test(q)) out.veloce = true;
  if (/protein/.test(q)) out.proteine = true;
  // "senza latte", "niente uova", "non ho il pane", "no tonno": negato fino a "e"/"con"/"ma"
  const NEG = ['senza', 'niente', 'no', 'non ho', 'non mi va', 'non voglio', 'finito', 'finita', 'finiti', 'finite', 'odio'];
  const pezzi = q.split(/\b(con|ma|pero|e|ed|o|oppure|senza|niente|no|non ho|non mi va|non voglio|finit[oaie]|odio)\b/);
  let negato = false;
  for (const pz of pezzi) {
    const s = pz.trim();
    if (['con', 'ma', 'pero', 'o', 'oppure'].includes(s)) { negato = false; continue; }
    if (s === 'e' || s === 'ed') continue; // "senza latte e uova": restano negati
    if (NEG.includes(s)) { negato = true; continue; }
    const parole = s.split(' ').filter(w => w.length > 2 && !VUOTE.has(w)
      && !/colazion|spuntin|pranz|merend|cena|dormir|dolc|salat|veloc|fretta|protein|palestra|scuola|stasera|notte|letto/.test(w));
    (negato ? out.senza : out.con).push(...parole);
  }
  return out;
}

const radice = w => (w.length > 4 ? w.replace(/(he|hi|e|i|a|o)$/, '') : w);
const testoIdea = idea => normalizza([idea.nome, ...idea.voci.map(x => { const al = alimento(x.id); return al ? `${al.nome} ${al.alias || ''}` : ''; })].join(' '));
const contiene = (idea, parola) => {
  const r = radice(parola);
  return testoIdea(idea).split(' ').some(w => w.startsWith(r) || radice(w) === r);
};

/* ---------- scegliere le idee ---------- */

// numero "casuale" ma sempre uguale per lo stesso seme
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

/**
 * Propone fino a `max` idee per un pasto.
 * @param {{pasto:string, obiettivo:{kcal:number, prot:number}, recenti?:{ids:Map, nomi:Set}, escludi?:Set<string>, testo?:string, max?:number, seme?:string, prima?:string}} o
 */
export function proponi(o) {
  const cap = capisci(o.testo || '');
  const pasto = cap.pasto || o.pasto;
  const obiettivo = o.obiettivo;
  const recenti = o.recenti || { ids: new Map(), nomi: new Set() };
  const escludi = o.escludi || new Set();
  const candidate = IDEE.filter(i => i.pasti.includes(pasto) && !escludi.has(i.id)
    && !cap.senza.some(p => contiene(i, p))
    && (!cap.veloce || i.veloce));
  const conTutto = cap.con.length ? candidate.filter(i => cap.con.every(p => contiene(i, p))) : [];
  const conQualcosa = cap.con.length ? candidate.filter(i => cap.con.some(p => contiene(i, p))) : [];
  const nonTrovato = cap.con.filter(p => !candidate.some(i => contiene(i, p)));
  const punteggio = i => {
    let s = hash(`${o.seme || ''}|${i.id}`) * 1.5;
    for (const x of i.voci) {
      if (x.fissa) continue;
      const d = recenti.ids.get(x.id);
      if (d == null) continue;
      s += (BASE_COMUNI.has(x.id) ? 0.4 : 2.2) * (d === 0 ? 1.5 : d === 1 ? 1.2 : 0.8);
    }
    if (recenti.nomi.has('idea:' + normalizza(i.nome))) s += 3;
    if (cap.gusto && i.gusto !== cap.gusto) s += 4;
    if (cap.con.length) s -= conTutto.includes(i) ? 8 : conQualcosa.includes(i) ? 5 : 0;
    if (o.prima === i.id) s -= 20;
    const sc = scala(i, obiettivo.kcal);
    s += Math.max(0, (obiettivo.kcal - sc.tot.kcal) / obiettivo.kcal) * 8; // meglio quelle che arrivano alle kcal
    if (sc.tot.prot < obiettivo.prot * 0.8) s += (obiettivo.prot - sc.tot.prot) / (cap.proteine ? 3 : 8);
    if (cap.proteine) s -= sc.tot.prot / 15;
    return { i, s, sc };
  };
  const ordinate = candidate.map(punteggio).sort((a, b) => a.s - b.s);
  // varietà: non due idee con lo stesso alimento principale
  const scelte = [], principali = new Set();
  for (const r of ordinate) {
    const princ = r.i.voci.find(x => !x.fissa && !BASE_COMUNI.has(x.id))?.id || r.i.voci[0].id;
    if (principali.has(princ) && !conQualcosa.includes(r.i)) continue;
    scelte.push(r.sc); principali.add(princ);
    if (scelte.length >= (o.max || 3)) break;
  }
  for (const r of ordinate) { if (scelte.length >= (o.max || 3)) break; if (!scelte.some(x => x.id === r.i.id)) scelte.push(r.sc); }
  return { pasto, obiettivo, idee: scelte, capito: cap, nonTrovato, finite: candidate.length === 0 };
}

/* ---------- idea per la colazione della notifica ---------- */

const GIORNO0 = Date.UTC(2026, 0, 1);
const numeroGiorno = iso => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - GIORNO0) / 86400000);
const ORDINE_COLAZIONI = IDEE.filter(i => i.pasti.includes('colazione')).map(i => i.id)
  .sort((a, b) => hash('ordine|' + a) - hash('ordine|' + b));

/**
 * L'idea di colazione di un giorno: ogni giorno una diversa (a rotazione), mai uguale a quella del giorno prima
 * o dopo. Per il giorno `oggi` salta quelle con alimenti principali mangiati di recente.
 */
export function ideaColazioneId(giornoIso, recenti = null, oggi = null) {
  const n = ORDINE_COLAZIONI.length;
  const k = ((numeroGiorno(giornoIso) % n) + n) % n;
  if (!recenti || giornoIso !== oggi) return ORDINE_COLAZIONI[k];
  const vicini = new Set([ORDINE_COLAZIONI[(k + 1) % n], ORDINE_COLAZIONI[(k + n - 1) % n]]);
  for (let s = 0; s < n; s++) {
    const id = ORDINE_COLAZIONI[(k + (s === 0 ? 0 : s + 1)) % n];
    if (s > 0 && vicini.has(id)) continue;
    const idea = IDEE.find(i => i.id === id);
    const ripetuta = idea.voci.some(x => !x.fissa && !BASE_COMUNI.has(x.id) && recenti.ids.get(x.id) <= 1)
      || recenti.nomi.has('idea:' + normalizza(idea.nome));
    if (!ripetuta) return id;
  }
  return ORDINE_COLAZIONI[k];
}

/** Testo breve per la notifica: "Porridge con banana e burro d'arachidi: 70 g di avena, … Circa 600 kcal e 24 g di proteine." */
export function testoIdeaColazione(giornoIso, ob, recenti = null, oggi = null) {
  const idea = IDEE.find(i => i.id === ideaColazioneId(giornoIso, recenti, oggi));
  const sc = scala(idea, obiettivoPasto('colazione', ob).kcal);
  const ingredienti = sc.voci.map(quantitaTesto).join(', ');
  return { id: idea.id, nome: idea.nome, testo: `${idea.nome}: ${ingredienti}. Circa ${sc.tot.kcal} kcal e ${sc.tot.prot} g di proteine.` };
}

/** "Petto di pollo (crudo)" → "petto di pollo". */
export const nomeCorto = n => {
  const s = n.replace(/\s*\(.*\)\s*$/, '');
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
};

/** "2 uova", "70 g di fiocchi d'avena", "250 ml di latte intero". */
export function quantitaTesto(x) {
  const al = alimento(x.rif);
  const p = al?.porzioni?.find(p => p.g === x.quantita && /^\d/.test(p.nome));
  return p ? p.nome : `${x.quantita} ${x.unita || 'g'} di ${nomeCorto(x.nome)}`;
}

/* ---------- idee arrivate dall'AI (Gemini) ---------- */

/**
 * Trasforma le proposte dell'AI in idee come quelle dell'app. Ogni ingrediente, se lo trovo nel database
 * e i valori dell'AI sono simili, prende i valori del database (più affidabili); se no tengo quelli dell'AI.
 */
export function daRispostaAI(risposta) {
  return (risposta?.proposte || []).map((p, n) => {
    const voci = (p.ingredienti || []).map(x => {
      const g = Math.max(1, Math.round(+x.grammi || 0));
      const ai = { kcal: Math.round(+x.kcal || 0), prot: +x.proteine || 0, carb: +x.carboidrati || 0, grassi: +x.grassi || 0 };
      // tra i primi risultati della ricerca, il primo con valori simili a quelli dell'AI
      const q = normalizza(x.nome).split(' ').filter(w => !/^(di|del|della|dello|dei|con|al|alla|allo|e|in|d)$/.test(w)).join(' ');
      for (const al of cercaLocale(q || x.nome, ALIMENTI, 5)) {
        const db = perQuantita(al, g);
        const simili = (db.kcal < 40 && ai.kcal < 40) || (ai.kcal >= db.kcal * 0.6 && ai.kcal <= db.kcal * 1.6);
        if (simili) {
          return { rif: al.id, nome: al.nome, quantita: g, unita: al.unita || 'g', fonte: 'db',
            per100: { kcal: al.kcal, prot: al.prot, carb: al.carb, grassi: al.grassi }, ...db };
        }
      }
      const f = 100 / g, r = v => Math.round(v * f * 10) / 10;
      return { rif: null, nome: x.nome, quantita: g, unita: x.unita === 'ml' ? 'ml' : 'g', fonte: 'ai',
        per100: { kcal: Math.round(ai.kcal * f), prot: r(ai.prot), carb: r(ai.carb), grassi: r(ai.grassi) },
        kcal: ai.kcal, prot: Math.round(ai.prot * 10) / 10, carb: Math.round(ai.carb * 10) / 10, grassi: Math.round(ai.grassi * 10) / 10 };
    });
    return { id: 'ai-' + n + '-' + normalizza(p.nome).replace(/ /g, '-'), nome: p.nome, voci, tot: totali(voci), ai: true };
  }).filter(i => i.voci.length);
}
