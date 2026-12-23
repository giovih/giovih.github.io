// Collegamento alla chat della live. Ogni fonte chiama messaggio({ tipo, id, nome, foto, ... }), dove tipo è
// "chat" (testo), "follow", "condivide", "like" (quanti) o "dono" (monete in tutto, unitario, regalo, icona),
// e stato(tipo, spiegazione), dove tipo è "collego", "ok" o "errore". Se cade, si ricollega da sola.

const TIKFINITY = "ws://localhost:21213/";
const TWITCH = "wss://irc-ws.chat.twitch.tv:443";

/** Messaggio di TikFinity → evento, o null. Accetta il formato vecchio (dati piatti) e quello con "user". */
export function leggiTikTok(dati) {
  let m;
  try { m = JSON.parse(dati); } catch { return null; }
  const tipo = { chat: "chat", follow: "follow", share: "condivide", like: "like", gift: "dono" }[m?.event];
  if (!tipo || !m.data) return null;
  const d = m.data, u = d.user ?? d;
  const id = u.userId ?? d.userId ?? u.uniqueId ?? d.uniqueId;
  if (!id) return null;
  const foto = [u.profilePictureUrl, d.profilePictureUrl, u.profilePicture?.url?.[0], u.profilePicture?.urls?.[0]]
    .find(f => typeof f === "string" && f.startsWith("https://"));
  const e = { tipo, id: "tt:" + id, nome: u.nickname || u.uniqueId || d.uniqueId, foto: foto ?? null };
  if (tipo === "chat") e.testo = d.comment ?? "";
  if (tipo === "like") e.quanti = Number(d.likeCount ?? d.count) || 1;
  if (tipo === "dono") {
    const info = d.giftDetails ?? d.gift ?? {};
    const genere = d.giftType ?? info.giftType ?? info.type;
    // i regali in serie arrivano più volte col conteggio che sale: vale solo l'ultimo messaggio
    if (!d.repeatEnd && (genere === 1 || (genere == null && d.repeatEnd != null))) return null;
    e.unitario = Number(d.diamondCount ?? info.diamondCount) || 1;
    e.monete = e.unitario * (Number(d.repeatCount) || 1);
    e.regalo = String(d.giftName ?? info.giftName ?? info.name ?? "");
    // l'immagine vera del regalo, da mostrare al posto dell'emoji
    e.icona = [d.giftPictureUrl, info.giftPictureUrl, info.giftImage?.giftPictureUrl, info.image?.url?.[0], info.image?.urls?.[0]]
      .find(f => typeof f === "string" && f.startsWith("https://")) ?? null;
  }
  return e;
}

/** Riga IRC di Twitch → evento, o null. I bit valgono come monete, un abbonamento ne vale 250. */
export function leggiTwitch(riga) {
  const m = /^(?:@(\S+) )?:(\S+) (PRIVMSG|USERNOTICE) #\S+(?: :(.*))?$/.exec(riga);
  if (!m) return null;
  const tag = Object.fromEntries((m[1] ?? "").split(";").map(t => {
    const i = t.indexOf("=");
    return [t.slice(0, i), t.slice(i + 1)];
  }));
  const nick = m[3] === "PRIVMSG" ? m[2].split("!")[0] : tag.login;
  if (!nick) return null;
  const e = { tipo: "chat", id: "tw:" + (tag["user-id"] || nick), nome: tag["display-name"] || nick, foto: null, testo: m[4] ?? "" };
  if (m[3] === "USERNOTICE") {
    // "submysterygift" (il pacco) non c'è: ogni abbonamento del pacco arriva già da solo come "subgift"
    if (!["sub", "resub", "subgift"].includes(tag["msg-id"])) return null;
    return { ...e, tipo: "dono", monete: 250, regalo: "abbonamento" };
  }
  if (Number(tag.bits) > 0) return { ...e, tipo: "dono", monete: Number(tag.bits), regalo: "bit" };
  return e;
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
        ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands");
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
