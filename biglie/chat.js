// Collegamento alla chat della live. Ogni fonte chiama messaggio({ id, nome, foto, testo })
// e stato(tipo, spiegazione), dove tipo è "collego", "ok" o "errore". Se cade, si ricollega da sola.

const TIKFINITY = "ws://localhost:21213/";
const TWITCH = "wss://irc-ws.chat.twitch.tv:443";

/** Messaggio di TikFinity → commento, o null. Accetta il formato vecchio (dati piatti) e quello con "user". */
export function leggiTikTok(dati) {
  let m;
  try { m = JSON.parse(dati); } catch { return null; }
  if (m?.event !== "chat" || !m.data) return null;
  const d = m.data, u = d.user ?? d;
  const id = u.userId ?? d.userId ?? u.uniqueId ?? d.uniqueId;
  if (!id) return null;
  const foto = [u.profilePictureUrl, d.profilePictureUrl, u.profilePicture?.url?.[0], u.profilePicture?.urls?.[0]]
    .find(f => typeof f === "string" && f.startsWith("https://"));
  return { id: "tt:" + id, nome: u.nickname || u.uniqueId || d.uniqueId, foto: foto ?? null, testo: d.comment ?? "" };
}

/** Riga IRC di Twitch → commento, o null. */
export function leggiTwitch(riga) {
  const m = /^(?:@(\S+) )?:([^!\s]+)!\S+ PRIVMSG #\S+ :(.*)$/.exec(riga);
  if (!m) return null;
  const tag = Object.fromEntries((m[1] ?? "").split(";").map(t => {
    const i = t.indexOf("=");
    return [t.slice(0, i), t.slice(i + 1)];
  }));
  return { id: "tw:" + (tag["user-id"] || m[2]), nome: tag["display-name"] || m[2], foto: null, testo: m[3] };
}

export const pulisciCanale = c => String(c ?? "").trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?twitch\.tv\//, "").replace(/[^a-z0-9_].*$/, "");

/** Restituisce una funzione che scollega. */
export function collega(fonte, canale, messaggio, stato) {
  let ws, timer, chiuso = false, tentativi = 0;
  const nome = pulisciCanale(canale);
  if (fonte === "twitch" && !nome) { stato("errore", "Scrivi il nome del tuo canale Twitch."); return () => {}; }

  const apri = () => {
    stato("collego", tentativi ? "Riprovo a collegarmi…" : "Mi collego…");
    try { ws = new WebSocket(fonte === "twitch" ? TWITCH : TIKFINITY); } catch { return riprova(); }
    ws.onopen = () => {
      if (fonte === "twitch") {
        ws.send("CAP REQ :twitch.tv/tags");
        ws.send("NICK justinfan" + (10000 + Math.floor(Math.random() * 80000)));
        ws.send("JOIN #" + nome);
      } else { tentativi = 0; stato("ok", "Collegato a TikFinity."); }
    };
    ws.onmessage = e => {
      if (fonte === "tiktok") { const c = leggiTikTok(e.data); if (c) messaggio(c); return; }
      for (const riga of String(e.data).split("\r\n")) {
        if (riga.startsWith("PING")) ws.send("PONG" + riga.slice(4));
        else if (/ 366 /.test(riga)) { tentativi = 0; stato("ok", `Collegato alla chat di ${nome}.`); }
        else { const c = leggiTwitch(riga); if (c) messaggio(c); }
      }
    };
    ws.onclose = riprova;
  };
  const riprova = () => {
    if (chiuso) return;
    tentativi++;
    stato("errore", fonte === "twitch"
      ? "Twitch non risponde. Controlla la connessione, riprovo tra poco."
      : "Non trovo TikFinity. Aprilo su questo computer e, se il browser chiede di accedere alla rete locale, premi Consenti.");
    timer = setTimeout(apri, Math.min(15000, 2000 * tentativi));
  };
  apri();
  return () => { chiuso = true; clearTimeout(timer); if (ws) { ws.onclose = null; ws.onmessage = null; ws.close(); } };
}
