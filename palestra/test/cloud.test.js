import test from 'node:test';
import assert from 'node:assert/strict';

const mem = { 'palestra-cloud': JSON.stringify({ url: 'https://prova.supabase.co', chiave: 'k' }),
  'palestra-sessione': JSON.stringify({ access_token: 't', refresh_token: 'r', expires_at: Date.now() + 9e6 }) };
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
let rete = true;
Object.defineProperty(globalThis, 'navigator', { value: { get onLine() { return rete; } }, configurable: true });
const C = await import('../data/cloud.js');
const json = (x, status = 200) => new Response(JSON.stringify(x), { status });
const eSalute = u => String(u).includes('/health');
const codice = async (...a) => { try { await C.funzione('ai', {}, ...a); return null; } catch (e) { return e.codice; } };

test('funzioni: il motivo vero quando non rispondono', async () => {
  rete = false;
  globalThis.fetch = async () => { throw new TypeError('rete'); };
  assert.equal(await codice(), 'offline');
  rete = true;
  assert.equal(await codice(), 'pausa');       // non risponde niente
  globalThis.fetch = async u => { if (eSalute(u)) return json({}); throw new TypeError('rete'); };
  assert.equal(await codice(), 'funzione');    // il server c'è, la funzione no
  globalThis.fetch = async () => json({ code: 'NOT_FOUND' }, 404);
  assert.equal(await codice(), 'funzione');
  globalThis.fetch = (u, o) => new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('abort'))));
  assert.equal(await codice(30), 'timeout');
});

test('funzioni: una connessione caduta si riprova una volta', async () => {
  let n = 0;
  globalThis.fetch = async () => { if (++n === 1) throw new TypeError('rete'); return json({ ok: true }); };
  assert.deepEqual(await C.funzione('ai'), { ok: true });
  assert.equal(n, 2);
});
