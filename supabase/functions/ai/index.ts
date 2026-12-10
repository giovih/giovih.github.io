// Funzione "ai" (Supabase Edge Function): le idee di "Cosa mangio?" e la stima del piatto dalla foto, con Gemini di Google.
// La chiave di Gemini sta solo qui, nel segreto GEMINI_API_KEY del progetto: mai nell'app né su git.
// Ogni richiesta deve venire da un utente collegato (token di accesso di Supabase) e c'è un massimo al giorno.
// Se qualcosa non va, l'app usa le sue idee (calcolate sul telefono), quindi "Cosa mangio?" funziona sempre.

// se un modello è sovraccarico (503) provo il successivo
// (i modelli 2.5 non si possono più usare con le chiavi nuove: Google consiglia gemini-3.5-flash-lite)
const MODELLI = [Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash"];
const MASSIMO_AL_GIORNO = 80;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const risposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// Niente emoji nell'app: le tolgo anche dalle risposte dell'AI.
const senzaEmoji = (s: string) =>
  String(s ?? "").replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();

/* ---------- utente e limite giornaliero ---------- */

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

/** Chiave di servizio: legacy (JWT) oppure nuova (sb_secret_…). */
function chiaveServizio(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    const nuove = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    return nuove.default ?? Object.values(nuove)[0] ?? "";
  } catch {
    return "";
  }
}

function intestazioniServizio(): Record<string, string> {
  const k = chiaveServizio();
  const h: Record<string, string> = { apikey: k, "Content-Type": "application/json" };
  if (k.startsWith("eyJ")) h.Authorization = `Bearer ${k}`; // le chiavi nuove non vanno nell'Authorization
  return h;
}

async function utenteDa(req: Request): Promise<{ id: string } | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const apikey = req.headers.get("apikey") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!token || token === apikey) return null;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey, Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return u?.id ? { id: u.id } : null;
}

async function puoUsare(utente: string): Promise<boolean> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ai_conta`, {
      method: "POST",
      headers: intestazioniServizio(),
      body: JSON.stringify({ p_utente: utente, p_massimo: MASSIMO_AL_GIORNO }),
    });
    if (!r.ok) return true; // se il contatore non risponde non blocco l'utente
    return (await r.json()) === true;
  } catch {
    return true;
  }
}

/* ---------- istruzioni per Gemini ---------- */

const SISTEMA = `Sei dentro l'app Palestra di un ragazzo italiano di 15 anni, alto circa 172 cm, che si allena per l'ipertrofia
e vuole SALIRE di peso (0,25-0,5 kg a settimana). Gli proponi cosa mangiare in un pasto.

Regole:
- Proponi esattamente 3 idee diverse tra loro, per il pasto indicato, con cibi normali che si trovano in una casa italiana.
- Ogni idea deve arrivare circa alle kcal e alle proteine indicate per quel pasto (puoi superarle un po', mai stare molto sotto).
- L'obiettivo è salire di peso: non proporre mai di mangiare meno, di saltare pasti, cibi "light" per dimagrire o diete.
- Non ripetere i cibi principali che ha mangiato negli ultimi giorni né le idee che ha già visto, se non te lo chiede lui.
- Rispetta quello che chiede: cosa vuole, cosa non vuole o non ha in casa, dolce o salato, veloce.
- Integratori: niente, a parte la creatina che prende già. Niente alcol, niente energy drink.
- Ingredienti con i grammi (o ml per i liquidi) e, per ognuno, kcal, proteine, carboidrati e grassi realistici per quella quantità
  (valori da tabelle italiane, pasta e riso a crudo, carne e pesce a crudo se non dici "cotto").
- "nome" dell'ingrediente breve e comune, come in una tabella nutrizionale: "Petto di pollo", "Pasta", "Latte intero", "Banana".
- "messaggio": una o due frasi brevi in italiano semplice, che rispondono a quello che ha scritto. Niente emoji, niente elenchi.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    messaggio: { type: "STRING" },
    proposte: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          nome: { type: "STRING" },
          ingredienti: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                nome: { type: "STRING" },
                grammi: { type: "NUMBER" },
                unita: { type: "STRING", enum: ["g", "ml"] },
                kcal: { type: "NUMBER" },
                proteine: { type: "NUMBER" },
                carboidrati: { type: "NUMBER" },
                grassi: { type: "NUMBER" },
              },
              required: ["nome", "grammi", "unita", "kcal", "proteine", "carboidrati", "grassi"],
            },
          },
        },
        required: ["nome", "ingredienti"],
      },
    },
  },
  required: ["messaggio", "proposte"],
};

class ErroreGemini extends Error {
  constructor(messaggio: string, public status: number) { super(messaggio); }
}

const testo = (v: unknown, max: number) => senzaEmoji(String(v ?? "")).slice(0, max);
const numero = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 10) / 10)) : min;
};

/** Il messaggio per Gemini, costruito dai dati che manda l'app (solo numeri e nomi di cibi). */
function domanda(c: Record<string, any>): string {
  const lista = (v: unknown, max: number) => (Array.isArray(v) ? v : []).slice(0, max).map(x => testo(x, 80)).filter(Boolean);
  const righe = [
    `Pasto: ${testo(c.pasto, 30)}.`,
    `Per questo pasto gli servono circa ${numero(c.kcal, 0, 3000)} kcal e almeno ${numero(c.proteine, 0, 300)} g di proteine.`,
    `Obiettivo del giorno: ${numero(c.giornoObiettivo?.kcal, 0, 6000)} kcal, ${numero(c.giornoObiettivo?.proteine, 0, 400)} g di proteine. Oggi finora: ${numero(c.giornoFatto?.kcal, 0, 9000)} kcal, ${numero(c.giornoFatto?.proteine, 0, 600)} g di proteine.`,
  ];
  const oggi = lista(c.oggi, 40);
  if (oggi.length) righe.push(`Già mangiato oggi: ${oggi.join("; ")}.`);
  const recenti = lista(c.recenti, 60);
  if (recenti.length) righe.push(`Mangiato negli ultimi giorni (non ripeterli): ${recenti.join("; ")}.`);
  const viste = lista(c.giaViste, 30);
  if (viste.length) righe.push(`Idee che ha già visto adesso (proponine di diverse): ${viste.join("; ")}.`);
  const chat = (Array.isArray(c.chat) ? c.chat : []).slice(-6).map((m: any) => testo(m, 300)).filter(Boolean);
  if (chat.length) righe.push(`Cosa ha scritto prima: ${chat.join(" / ")}.`);
  righe.push(`Cosa chiede adesso: ${testo(c.richiesta, 300) || "dammi 3 idee per questo pasto"}.`);
  return righe.join("\n");
}

type Richiesta = { sistema: string; parti: unknown[]; schema: unknown; temperatura: number };

async function chiediGemini({ sistema, parti: contenuto, schema, temperatura }: Richiesta): Promise<any> {
  const chiave = Deno.env.get("GEMINI_API_KEY") ?? "";
  let ultimo: ErroreGemini | null = null;
  for (const modello of [...new Set(MODELLI)]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modello}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": chiave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sistema }] },
        contents: [{ role: "user", parts: contenuto }],
        generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: temperatura, maxOutputTokens: 4096 },
      }),
      signal: AbortSignal.timeout(40_000),
    });
    if (r.ok) {
      const j = await r.json();
      const parti = j?.candidates?.[0]?.content?.parts ?? [];
      const t = parti.map((p: any) => p?.text ?? "").join("");
      if (!t) throw new ErroreGemini("L'AI non ha risposto, riprova.", 502);
      return JSON.parse(t);
    }
    const errore = await r.text().catch(() => "");
    console.error("Gemini", modello, r.status, errore.slice(0, 500));
    if (r.status === 404) { ultimo ??= new ErroreGemini("Modello di Gemini non trovato.", 502); continue; } // provo il prossimo
    if (r.status === 503 || r.status === 500) { ultimo = new ErroreGemini("Gemini è molto occupato adesso, riprova tra poco.", 503); continue; } // sovraccarico: provo il prossimo
    if (r.status === 429) throw new ErroreGemini("Limite gratuito di Gemini raggiunto: riprova più tardi.", 429);
    if (r.status === 400 && /API_KEY|API key/i.test(errore)) throw new ErroreGemini("La chiave di Gemini non è valida: controlla il segreto GEMINI_API_KEY.", 500);
    if (r.status === 403) throw new ErroreGemini("La chiave di Gemini non ha il permesso: controlla il segreto GEMINI_API_KEY.", 500);
    throw new ErroreGemini("Gemini non risponde adesso, riprova tra poco.", 502);
  }
  throw ultimo ?? new ErroreGemini("Gemini non risponde adesso.", 502);
}

/** Controllo e pulisco la risposta: numeri sensati, testi brevi, niente emoji. */
function pulisci(r: any) {
  const proposte = (Array.isArray(r?.proposte) ? r.proposte : []).slice(0, 3).map((p: any) => ({
    nome: testo(p?.nome, 80) || "Idea",
    ingredienti: (Array.isArray(p?.ingredienti) ? p.ingredienti : []).slice(0, 8).map((x: any) => ({
      nome: testo(x?.nome, 60) || "Alimento",
      grammi: numero(x?.grammi, 1, 1000),
      unita: x?.unita === "ml" ? "ml" : "g",
      kcal: Math.round(numero(x?.kcal, 0, 2500)),
      proteine: numero(x?.proteine, 0, 200),
      carboidrati: numero(x?.carboidrati, 0, 400),
      grassi: numero(x?.grassi, 0, 200),
    })),
  })).filter((p: any) => p.ingredienti.length);
  if (!proposte.length) throw new ErroreGemini("L'AI non ha dato idee valide, riprova.", 502);
  return { messaggio: testo(r?.messaggio, 400), proposte };
}

/* ---------- stima del piatto dalla foto ---------- */

const SISTEMA_STIMA = `Sei dentro l'app Palestra di un ragazzo italiano di 15 anni che vuole salire di peso.
Ti manda la foto di un piatto (e a volte una descrizione). Riconosci cosa c'è e stima le quantità.

Regole:
- Elenca gli ingredienti visibili (massimo 8) con i grammi (o ml per i liquidi) che vedi nella foto, e per ognuno kcal,
  proteine, carboidrati e grassi realistici per quella quantità (valori da tabelle italiane; per cibi cotti usa valori da cotto).
- Conta anche olio e condimenti probabili (es. 1 cucchiaio d'olio = 10 g).
- Se la descrizione dice i grammi o cosa c'è, segui la descrizione: vale più della foto.
- "nome" dell'ingrediente breve e comune: "Pasta al pomodoro", "Petto di pollo", "Olio d'oliva".
- "descrizione": nome breve del piatto in italiano, es. "Pasta al pomodoro con pollo".
- "kcal_min" e "kcal_max": l'intervallo realistico del totale, perché dalla foto non si vedono bene le quantità.
- "note": una frase breve in italiano semplice su cosa è più incerto (es. "Non si vede quanto olio c'è"). Niente emoji.
- Non dare consigli per mangiare meno o dimagrire.
- Se nella foto non c'è cibo, restituisci ingredienti vuoti e scrivilo in "note".`;

const SCHEMA_STIMA = {
  type: "OBJECT",
  properties: {
    descrizione: { type: "STRING" },
    ingredienti: (SCHEMA.properties.proposte.items as any).properties.ingredienti,
    kcal_min: { type: "NUMBER" },
    kcal_max: { type: "NUMBER" },
    note: { type: "STRING" },
  },
  required: ["descrizione", "ingredienti", "kcal_min", "kcal_max", "note"],
};

function richiestaStima(c: Record<string, any>): Richiesta {
  const parti: unknown[] = [];
  const img = typeof c.immagine === "string" ? c.immagine.replace(/^data:[^,]*,/, "") : "";
  if (img) {
    if (img.length > 4_000_000) throw new ErroreGemini("La foto è troppo grande.", 400);
    parti.push({ inline_data: { mime_type: "image/jpeg", data: img } });
  }
  const descr = testo(c.descrizione, 600);
  if (!img && descr.length < 3) throw new ErroreGemini("Manca la foto del piatto.", 400);
  parti.push({ text: descr ? `Descrizione: ${descr}` : "Stima il piatto nella foto." });
  return { sistema: SISTEMA_STIMA, parti, schema: SCHEMA_STIMA, temperatura: 0.2 };
}

function pulisciStima(r: any) {
  const ingredienti = (Array.isArray(r?.ingredienti) ? r.ingredienti : []).slice(0, 8).map((x: any) => ({
    nome: testo(x?.nome, 60) || "Alimento",
    grammi: numero(x?.grammi, 1, 1500),
    unita: x?.unita === "ml" ? "ml" : "g",
    kcal: Math.round(numero(x?.kcal, 0, 3000)),
    proteine: numero(x?.proteine, 0, 200),
    carboidrati: numero(x?.carboidrati, 0, 400),
    grassi: numero(x?.grassi, 0, 200),
  }));
  const somma = (k: string) => Math.round(ingredienti.reduce((t: number, x: any) => t + x[k], 0) * 10) / 10;
  const kcal = Math.round(somma("kcal"));
  const min = Math.round(numero(r?.kcal_min, 0, 6000)), max = Math.round(numero(r?.kcal_max, 0, 6000));
  return {
    descrizione: testo(r?.descrizione, 80) || "Piatto",
    ingredienti,
    kcal, proteine: somma("proteine"), carboidrati: somma("carboidrati"), grassi: somma("grassi"),
    kcal_min: Math.min(min || kcal, kcal), kcal_max: Math.max(max || kcal, kcal),
    note: testo(r?.note, 200),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return risposta({ message: "Metodo non permesso." }, 405);

  const utente = await utenteDa(req);
  if (!utente) return risposta({ message: "Accedi di nuovo all'account." }, 401);

  let corpo: Record<string, unknown>;
  try {
    corpo = await req.json();
  } catch {
    return risposta({ message: "Richiesta non valida." }, 400);
  }
  if (corpo.azione === "prova") return risposta({ ok: true, chiave: !!Deno.env.get("GEMINI_API_KEY") });
  if (corpo.azione !== "cibo" && corpo.azione !== "stima") return risposta({ message: "Azione sconosciuta." }, 400);
  if (!Deno.env.get("GEMINI_API_KEY")) {
    return risposta({ message: "Manca la chiave di Gemini: aggiungi il segreto GEMINI_API_KEY nelle Edge Functions di Supabase." }, 500);
  }
  if (!(await puoUsare(utente.id))) return risposta({ message: "Per oggi hai usato l'AI molte volte: riprova domani." }, 429);

  try {
    if (corpo.azione === "stima") return risposta(pulisciStima(await chiediGemini(richiestaStima(corpo))));
    const idee = { sistema: SISTEMA, parti: [{ text: domanda(corpo) }], schema: SCHEMA, temperatura: 0.9 };
    return risposta(pulisci(await chiediGemini(idee)));
  } catch (e) {
    if (e instanceof ErroreGemini) return risposta({ message: e.message }, e.status);
    if (e instanceof SyntaxError) return risposta({ message: "Risposta dell'AI non valida, riprova." }, 502);
    if (e instanceof DOMException && e.name === "TimeoutError") return risposta({ message: "L'AI ci mette troppo, riprova." }, 504);
    console.error(e);
    return risposta({ message: "Errore inatteso, riprova." }, 500);
  }
});
