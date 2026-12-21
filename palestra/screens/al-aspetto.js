// Altro → Aspetto: design dell'app, tema e colori.

import { html } from '../lib/preact.js';
import * as S from '../data/store.js';
import { SectionLabel, SectionFoot, Segmented } from '../ui/kit.js';
import { Icon } from '../ui/icons.js';
import { aptico } from '../ui/haptics.js';
import { PALETTE, STILI } from '../core/settings.js';

const stileDi = imp => STILI.find(x => x.id === imp.stile) || STILI[0];

/** Testo breve per la riga in Altro. */
export const riassuntoAspetto = imp => stileDi(imp).nome;

export function PaginaAspetto() {
  const imp = S.impostazioni();
  const tema = imp.tema;
  const stile = stileDi(imp);
  const cambiaTema = v => S.salvaImpostazioni(i => ({ ...i, tema: v }));
  return html`
    <${SectionLabel}>Design<//>
    <div class="stili-griglia" role="radiogroup" aria-label="Design dell'app">
      ${STILI.map(x => html`<button type="button" role="radio" aria-checked=${stile.id === x.id ? 'true' : 'false'}
        class=${'stile-scelta' + (stile.id === x.id ? ' on' : '') + (x.chiaro ? ' chiaro' : '')}
        style=${`--s-sfondo:${x.sfondo};--s-accento:${x.accento};--s-font:${x.font}`}
        onClick=${() => { aptico('successo'); S.salvaImpostazioni(i => ({ ...i, stile: x.id })); }}>
        <span class="ss-anteprima"><b>Aa</b><i></i><i></i></span>
        <span class="ss-nome">${x.nome}</span>
        <span class="ss-descr">${x.descr}</span>
        ${stile.id === x.id && html`<span class="ss-spunta"><${Icon} name="checkBold" size=${12} /></span>`}
      </button>`)}
    </div>
    <${SectionFoot}>Ogni design cambia colori, caratteri, forme e animazioni. Provali tutti: si cambia subito e non si perde niente.<//>

    ${!stile.colori ? html`<${SectionLabel}>Tema e colori<//>
    <div class="card tema-card">
      <${Segmented} label="Tema" value=${tema} onChange=${cambiaTema}
        options=${[{ value: 'auto', label: 'Automatico' }, { value: 'scuro', label: 'Scuro' }, { value: 'chiaro', label: 'Chiaro' }]} />
    </div>
    <div class="card palette-card mt-12" role="radiogroup" aria-label="Colori">
      ${PALETTE.map(p => html`<button type="button" role="radio" aria-checked=${(imp.palette || 'classico') === p.id ? 'true' : 'false'}
        class=${'palette-scelta' + ((imp.palette || 'classico') === p.id ? ' on' : '')}
        onClick=${() => { aptico(); S.salvaImpostazioni(i => ({ ...i, palette: p.id })); }}>
        <span class="ps-cerchio" style=${`--a:${p.accento};--s:${p.scuro}`}><${Icon} name="checkBold" size=${14} /></span>
        <span class="ps-nome">${p.nome}</span>
      </button>`)}
    </div>
    <${SectionFoot}>Automatico segue il tema dell'iPhone. I colori cambiano sfondi e accento.<//>`
    : html`<${SectionFoot}>${stile.nome} ha già i suoi colori: tema e colori tornano attivi con Sport o iOS.<//>`}`;
}
