// Piccolo involucro di IndexedDB con le Promise.
// Archivi: records (dati), blobs (foto), meta (stato della sincronizzazione e flag).

const NOME = 'palestra2';
const VERSIONE = 1;
let dbp = null;

const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

// iOS a volte chiude il database quando l'app va in sottofondo ("The database connection is closing"):
// in quel caso dimentico la connessione vecchia e ne apro una nuova.
const chiusa = e => !!e && (e.name === 'InvalidStateError' || e.name === 'AbortError' || /clos/i.test(e.message || ''));

export function apri() {
  if (dbp) return dbp;
  const p = new Promise((ok, ko) => {
    const r = indexedDB.open(NOME, VERSIONE);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: ['kind', 'id'] });
      if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    r.onsuccess = () => {
      const db = r.result;
      // se un'altra scheda aggiorna il database, chiudo per non bloccarla
      db.onversionchange = () => { db.close(); if (dbp === p) dbp = null; };
      // chiuso dal sistema: la prossima volta riapro
      db.onclose = () => { if (dbp === p) dbp = null; };
      ok(db);
    };
    r.onerror = () => { if (dbp === p) dbp = null; ko(r.error); };
    r.onblocked = () => console.warn('IndexedDB bloccato da un\'altra scheda');
  });
  dbp = p;
  return p;
}

/** Esegue un'operazione su una transazione; se la connessione era chiusa riapre e riprova (una volta). */
async function conTx(store, modo, fn) {
  for (let giro = 0; ; giro++) {
    const db = await apri();
    try {
      return await fn(db.transaction(store, modo));
    } catch (e) {
      if (giro === 0 && chiusa(e)) {
        try { db.close(); } catch { /* niente */ }
        if (dbp && (await dbp.catch(() => null)) === db) dbp = null;
        continue;
      }
      throw e;
    }
  }
}

const fine = tx => new Promise((ok, ko) => {
  tx.oncomplete = () => ok();
  tx.onerror = () => ko(tx.error || new DOMException('Transazione non riuscita', 'AbortError'));
  tx.onabort = () => ko(tx.error || new DOMException('Transazione interrotta', 'AbortError'));
});

export const tutti = store => conTx(store, 'readonly', tx => req(tx.objectStore(store).getAll()));
export const leggi = (store, key) => conTx(store, 'readonly', tx => req(tx.objectStore(store).get(key)));

/** Scrive più valori in una sola transazione. */
export async function scrivi(store, valori) {
  if (!valori.length) return;
  await conTx(store, 'readwrite', tx => { const os = tx.objectStore(store); for (const v of valori) os.put(v); return fine(tx); });
}

export const cancella = (store, key) => conTx(store, 'readwrite', tx => { tx.objectStore(store).delete(key); return fine(tx); });
export const svuota = store => conTx(store, 'readwrite', tx => { tx.objectStore(store).clear(); return fine(tx); });

/** Legge un database IndexedDB della versione precedente (senza crearlo se non esiste). */
export function leggiDbEsterno(nome, store) {
  return new Promise(ok => {
    let creato = false;
    const r = indexedDB.open(nome);
    r.onupgradeneeded = () => { creato = true; };
    r.onsuccess = () => {
      const db = r.result;
      if (creato || !db.objectStoreNames.contains(store)) {
        db.close();
        if (creato) indexedDB.deleteDatabase(nome);
        return ok([]);
      }
      const g = db.transaction(store).objectStore(store).getAll();
      g.onsuccess = () => { ok(g.result || []); db.close(); };
      g.onerror = () => { ok([]); db.close(); };
    };
    r.onerror = () => ok([]);
  });
}
