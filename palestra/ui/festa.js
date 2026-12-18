// Festa per un nuovo record: coppa che salta, raggi e coriandoli (solo forme, niente emoji). Si chiude da sola o con un tocco.

import { aptico } from './haptics.js';

const COLORI = ['#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#ff375f', '#bf5af2'];

/** Mostra la festa. titolo = "Nuovo record", dettaglio = "Panca piana · 50 kg × 8". */
export function festeggia(titolo, dettaglio) {
  try {
    document.querySelector('.festa')?.remove();
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = document.createElement('div');
    el.className = 'festa' + (calmo ? ' calma' : '');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    let coriandoli = '';
    if (!calmo) {
      for (let i = 0; i < 34; i++) {
        const x = Math.round(Math.random() * 100), r = Math.round(Math.random() * 720 - 360);
        const d = (0.9 + Math.random() * 0.9).toFixed(2), rit = (Math.random() * 0.35).toFixed(2);
        const c = COLORI[i % COLORI.length], w = 6 + Math.round(Math.random() * 5);
        coriandoli += `<i style="left:${x}%;--r:${r}deg;--d:${d}s;--rit:${rit}s;background:${c};width:${w}px;height:${Math.round(w * 1.6)}px;border-radius:${i % 3 ? 2 : 50}px"></i>`;
      }
    }
    el.innerHTML = `<div class="festa-coriandoli" aria-hidden="true">${coriandoli}</div>
      <div class="festa-carta">
        <div class="festa-raggi" aria-hidden="true"></div>
        <svg class="festa-coppa" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M18 8h28v12c0 9-6 16-14 16S18 29 18 20z" fill="#ffd60a" stroke="#b8860b" stroke-width="2"/>
          <path d="M18 12H9c0 9 4 14 10 15M46 12h9c0 9-4 14-10 15" fill="none" stroke="#b8860b" stroke-width="3" stroke-linecap="round"/>
          <path d="M28 36h8v8h-8z" fill="#e0b000"/><path d="M20 46h24v6H20z" fill="#b8860b"/><path d="M16 52h32v5H16z" fill="#8a6508"/>
          <path d="M25 13c0 6 1 10 4 13" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
        <div class="festa-titolo"></div>
        <div class="festa-dettaglio"></div>
      </div>`;
    el.querySelector('.festa-titolo').textContent = titolo;
    el.querySelector('.festa-dettaglio').textContent = dettaglio || '';
    const via = () => { el.classList.add('esce'); setTimeout(() => el.remove(), 320); };
    el.addEventListener('click', via);
    document.body.appendChild(el);
    aptico('successo');
    setTimeout(() => aptico('successo'), 380);
    setTimeout(via, 2800);
  } catch (e) { console.error(e); }
}
