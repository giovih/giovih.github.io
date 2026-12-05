// Importa cose da comprare da una foto, un file o un testo incollato.
//
// - Foto e file (immagini, PDF, testo) li legge Gemini tramite Firebase AI Logic,
//   che va acceso una volta nella console di Firebase (vedi README).
// - Il testo incollato, se Gemini non c'è, si legge anche con le regole qui sotto.
//
// Ogni cosa trovata: { nome, quantita, nota, categoria }

import { REPARTI, indovinaReparto } from "./reparti.js";

const MAX_BYTE = 15 * 1024 * 1024;   // oltre, la richiesta a Gemini sarebbe troppo grossa
const LATO_MAX = 1600;               // le foto si rimpiccioliscono: bastano per leggere

export class ErroreImporta extends Error {
  constructor(codice, messaggio) { super(messaggio); this.codice = codice; }
}

const ISTRUZIONI = `Sei l'assistente della lista della spesa di una famiglia italiana.
Dal contenuto che ricevi (foto di una lista scritta a mano, ricetta, scontrino, volantino, file o testo) estrai le cose da comprare al supermercato.
Se è una ricetta, elenca gli ingredienti (esclusa l'acqua).
Rispondi SOLO con JSON in questa forma:
{"cose":[{"nome":"Latte","quantita":2,"nota":"senza lattosio","reparto":"latticini"}]}
Regole:
- "nome": breve, in italiano, con l'iniziale maiuscola, come lo si direbbe al supermercato (es. "Uova", "Pomodori pelati", "Carta igienica").
- "quantita": numero intero di pezzi o confezioni da prendere; 1 se non è indicato. Per pesi e volumi metti 1 e scrivi la misura nella nota.
- "nota": dettagli utili (misura come "500 g" o "1 l", marca, gusto, tipo); "" se non c'è niente.
- "reparto": uno tra ${REPARTI.map(r => r.id).join(", ")}.
- Ignora prezzi, totali, date, intestazioni e tutto ciò che non si compra. Non inventare niente.
- Se non trovi niente da comprare rispondi {"cose":[]}.`;

// ---------- preparazione dei file ----------

const base64 = buf => {
  let s = "";
  const a = new Uint8Array(buf);
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
  return btoa(s);
};

async function fotoRidotta(file) {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, LATO_MAX / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.85));
    if (blob) return { mimeType: "image/jpeg", data: base64(await blob.arrayBuffer()) };
  } catch (e) {
    // formati che il browser non sa aprire (es. HEIC su Android): si manda l'originale
    console.warn("Foto non ridotta", e);
  }
  if (file.size > MAX_BYTE) throw new ErroreImporta("grande", "La foto è troppo grande.");
  return { mimeType: file.type || "image/jpeg", data: base64(await file.arrayBuffer()) };
}

const eTesto = f => /^text\//.test(f.type) || /\.(txt|csv|md|tsv)$/i.test(f.name);

// Trasforma un file scelto dall'utente nelle "parti" da mandare a Gemini.
export async function partiDaFile(file) {
  if (eTesto(file)) return { testo: await file.text() };
  if (file.type.startsWith("image/") || /\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) {
    return { parti: [{ inlineData: await fotoRidotta(file) }] };
  }
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    if (file.size > MAX_BYTE) throw new ErroreImporta("grande", "Il PDF è troppo grande (massimo 15 MB).");
    return { parti: [{ inlineData: { mimeType: "application/pdf", data: base64(await file.arrayBuffer()) } }] };
  }
  throw new ErroreImporta("formato", "Questo tipo di file non lo so leggere: usa una foto, un PDF o un file di testo.");
}

// ---------- Gemini ----------

export async function leggiConAI(server, parti, modelli) {
  if (!server.modelloAI) throw new ErroreImporta("spento", "Serve il server della famiglia.");
  let ultimo;
  for (const nome of modelli) {
    try {
      const modello = await server.modelloAI(nome, { responseMimeType: "application/json", temperature: 0.1 });
      const r = await modello.generateContent([{ text: ISTRUZIONI }, ...parti]);
      return pulisci(JSON.parse(r.response.text()).cose);
    } catch (e) {
      console.error("Gemini (" + nome + ")", e);
      ultimo = e;
      const m = String(e && (e.message || e.code) || e);
      // modello non disponibile: si prova il successivo
      if (/\b404\b|not found|is not supported/i.test(m)) continue;
      throw traduci(m);
    }
  }
  throw traduci(String(ultimo && ultimo.message || ultimo));
}

function traduci(m) {
  if (/\b403\b|PERMISSION_DENIED|not enabled|has not been used|disabled|SERVICE_DISABLED|API_KEY_SERVICE_BLOCKED/i.test(m)) {
    return new ErroreImporta("spento", "La lettura di foto e file non è ancora accesa su Firebase.");
  }
  if (/\b429\b|quota|RESOURCE_EXHAUSTED/i.test(m)) {
    return new ErroreImporta("quota", "Per oggi sono state lette troppe foto: riprova più tardi o domani.");
  }
  if (/Failed to fetch|NetworkError|offline|network/i.test(m)) {
    return new ErroreImporta("rete", "Serve internet per leggere foto e file.");
  }
  if (/JSON|Unexpected token/i.test(m)) {
    return new ErroreImporta("capito", "Non sono riuscito a capire il contenuto: riprova con una foto più nitida.");
  }
  return new ErroreImporta("altro", "Non sono riuscito a leggerlo. Dettaglio: " + m.slice(0, 160));
}

function pulisci(lista) {
  if (!Array.isArray(lista)) return [];
  const ids = new Set(REPARTI.map(r => r.id));
  return lista
    .filter(x => x && typeof x.nome === "string" && x.nome.trim())
    .map(x => {
      const nome = x.nome.trim().replace(/\s+/g, " ").slice(0, 60);
      const q = Math.round(Number(x.quantita));
      return {
        nome: nome.charAt(0).toUpperCase() + nome.slice(1),
        quantita: q >= 1 && q <= 99 ? q : 1,
        nota: typeof x.nota === "string" ? x.nota.trim().slice(0, 80) : "",
        categoria: ids.has(x.reparto) ? x.reparto : indovinaReparto(nome)
      };
    });
}

// ---------- testo senza Gemini ----------

const UNITA = "kg|g|gr|grammi|hg|etti|etto|l|lt|litri|litro|ml|cl|dl";

// "2 latte", "latte x2", "500 g farina", "- uova (6)" → { nome, quantita, nota }
export function leggiTesto(testo) {
  let righe = testo.split(/\r?\n/);
  if (righe.filter(r => r.trim()).length === 1) righe = righe[0].split(/[,;]/);
  const fuori = [];
  for (let r of righe) {
    r = r.replace(/^\s*(?:[-*•·◦▪–—]|\[\s?[xX]?\s?\]|☐|☑|✓|✔|\d+[.)])\s*/, "").trim();
    // vuote, troppo lunghe, o intestazioni come "Lista della spesa:"
    if (!r || r.length > 80 || /:$/.test(r)) continue;
    let quantita = 1, nota = "", m;
    const misura = new RegExp(`^(\\d+(?:[.,]\\d+)?\\s*(?:${UNITA}))\\.?\\s+(?:di\\s+)?(.+)$`, "i");
    const misuraDopo = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?\\s*(?:${UNITA}))\\.?$`, "i");
    if ((m = r.match(misura))) { nota = m[1]; r = m[2]; }
    else if ((m = r.match(misuraDopo))) { r = m[1]; nota = m[2]; }
    else if ((m = r.match(/^(\d{1,2})\s*(?:x|×|pz\.?|pezzi|confezioni|conf\.?)?\s+(.+)$/i))) { quantita = +m[1]; r = m[2]; }
    else if ((m = r.match(/^(.+?)\s+(\d{1,2})\s*(?:pz\.?|pezzi|confezioni|conf\.?)$/i))) { r = m[1]; quantita = +m[2]; }
    else if ((m = r.match(/^(.+?)\s*(?:x|×)\s*(\d{1,2})$/i)) || (m = r.match(/^(.+?)\s*\((\d{1,2})\)$/))) { r = m[1]; quantita = +m[2]; }
    const nome = r.replace(/\s+/g, " ").replace(/[.:;,]+$/, "").trim();
    if (!nome || /^\d+([.,]\d+)?\s*€?$/.test(nome)) continue;
    fuori.push({
      nome: nome.charAt(0).toUpperCase() + nome.slice(1),
      quantita: Math.max(1, Math.min(99, quantita)),
      nota,
      categoria: indovinaReparto(nome)
    });
  }
  return fuori;
}
