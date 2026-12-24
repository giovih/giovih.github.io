// Motore fisico 2D delle biglie: cerchi contro segmenti, cerchi e altre biglie.
// Nessuna dipendenza e nessun DOM, così si può provare anche con Node.

export const LARGHEZZA = 1000;
export const BORDO = 20;           // spessore dei muri laterali
const GRAVITA = 760;
const ATTRITO_ARIA = 0.75;
const VEL_MAX = 1500;
const FASCIA = 120;                // altezza delle fasce con cui si cercano gli ostacoli vicini
export const PASSO = 1 / 240;
const GIGANTE = 1.45;
const RIMONTA = 0.3;               // spinta in più per chi è indietro, in rapporto alla gravità
const DISTACCO = 1800;             // distanza dal primo a cui la spinta è piena
const ATTESA_RITROVO = 12;         // secondi al massimo davanti al cancello della ripartenza
const CADUTE = 3;                  // dopo tante volte rimandata su, una biglia non ci cade più
const GRUPPO = 0.65;               // parte delle biglie che basta per ripartire
const RAGGIO_MAX = 40;             // oltre non passerebbe più tra gli ostacoli

/** Generatore casuale con seme: stesso seme, stessa mappa. */
export function casuale(seme) {
  let s = seme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Posizione attuale di un ostacolo che si muove. Scrive ax, ay, bx, by (o x, y) e la velocità. */
export function muovi(o, t) {
  const m = o.moto;
  if (m.tipo === "gira" || m.tipo === "pendolo") {
    let a, w;
    if (m.tipo === "gira") { a = m.fase + m.vel * t; w = m.vel; }
    else {
      a = m.ampiezza * Math.sin(m.vel * t + m.fase);
      w = m.ampiezza * m.vel * Math.cos(m.vel * t + m.fase);
    }
    const c = Math.cos(a), s = Math.sin(a);
    o.w = w;
    if (o.tipo === "seg") {
      o.ax = m.cx + o.lax * c - o.lay * s; o.ay = m.cy + o.lax * s + o.lay * c;
      o.bx = m.cx + o.lbx * c - o.lby * s; o.by = m.cy + o.lbx * s + o.lby * c;
    } else {
      o.x = m.cx + o.lx * c - o.ly * s; o.y = m.cy + o.lx * s + o.ly * c;
    }
  } else if (m.tipo === "scorri") {
    const d = m.ampiezza * Math.sin(m.vel * t + m.fase);
    o.vx = m.ampiezza * m.vel * Math.cos(m.vel * t + m.fase);
    o.ax = o.lax + d; o.bx = o.lbx + d;
  } else if (m.tipo === "cancello") {
    // resta chiuso finché m.aperto non diventa l'istante di apertura
    const k = m.aperto == null ? 0 : Math.min(1, (t - m.aperto) / 0.35);
    const d = m.verso * 500 * k * k;
    o.ax = o.lax + d; o.bx = o.lbx + d;
    o.vx = 0;
  }
}

export class Mondo {
  constructor(mappa, caso = Math.random) {
    this.mappa = mappa;
    this.caso = caso;
    this.regola = { gravita: 1, attrito: 1, rimbalzo: 0, tempesta: 0, ...mappa.speciale };
    this.t = 0;
    this.biglie = [];
    this.passaggi = [];           // portali attraversati nell'ultimo passo
    this.vento = 0;
    this.ventoFino = 0;
    this.nuvole = [];             // { x, y, r, fino, b }: rallentano tutti tranne b
    this.calma = null;            // { b, fino }: rallenta tutti tranne b
    this.buco = null;             // { b, fino }: tira indietro tutti tranne b
    this.urti = [];               // urti forti dell'ultimo passo, per i suoni
    this.mobili = mappa.ostacoli.filter(o => o.moto);
    // cancello a metà pista: ferma chi arriva finché il gruppo non si ricompatta
    this.ritrovo = mappa.ritrovo ? { y: mappa.ritrovo, da: null, aperto: null, qui: 0, servono: 0 } : null;
    this.risalite = [];           // biglie rimandate su nell'ultimo passo: { b, da }
    this.fasce = new Map();
    for (const o of mappa.ostacoli) {
      if (o.moto) continue;
      const su = o.tipo === "seg" ? Math.min(o.ay, o.by) - o.s : o.y - o.r;
      const giu = o.tipo === "seg" ? Math.max(o.ay, o.by) + o.s : o.y + o.r;
      for (let f = Math.floor((su - 40) / FASCIA); f <= Math.floor((giu + 40) / FASCIA); f++) {
        if (!this.fasce.has(f)) this.fasce.set(f, []);
        this.fasce.get(f).push(o);
      }
    }
    for (const o of this.mobili) muovi(o, 0);
  }

  aggiungi(r, x, y) {
    const b = {
      r, x, y, vx: (this.caso() - 0.5) * 120, vy: 0, a: 0, w: 0,
      yMax: y, tMax: 0, xRif: x, yRif: y, tRif: 0, spinte: 0, fantasma: 0, arrivo: null,
      // effetti dei poteri: istante in cui finiscono
      base: r, m: 1, mini: 0, turbo: 0, gigante: 0, gelo: 0, razzo: 0, scudo: 0, portale: 0, sale: 0, getto: 0,
      cadute: 0, salvo: false,     // salvo: niente botole e geyser (regalo importante, o già rimandata su abbastanza)
    };
    this.biglie.push(b);
    return b;
  }

  /** Spinge via tutte le biglie entro il raggio dato. */
  esplodi(da, raggio, forza) {
    for (const b of this.biglie) {
      const dx = b.x - da.x, dy = b.y - da.y, d = Math.hypot(dx, dy);
      if (b === da || d > raggio || !d || this.t < b.scudo) continue;
      const k = forza * (1 - d / raggio / 2);
      b.vx += dx / d * k; b.vy += dy / d * k - 150;
    }
  }

  /** Scambia di posto due biglie. */
  scambia(a, b) {
    for (const k of ["x", "y", "vx", "vy"]) [a[k], b[k]] = [b[k], a[k]];
    for (const c of [a, b]) { c.yMax = c.y; c.tMax = c.tRif = this.t; c.lampo = this.t; }
  }

  /** Rimanda una biglia verso l'alto, attraverso gli ostacoli. */
  respingi(b, forza) {
    if (this.t < b.scudo || this.t < b.razzo) return;
    b.vy = -forza; b.vx += (this.caso() - 0.5) * 500; b.fantasma = 0.35; b.lampo = this.t;
    b.yMax = b.y; b.tMax = b.tRif = this.t;
  }

  /** Fa risalire una biglia attraverso gli ostacoli per un po' di secondi. Restituisce false se è protetta. */
  risali(b, secondi) {
    if (this.t < b.scudo || this.t < b.razzo || b.arrivo != null) return false;
    b.sale = this.t + secondi; b.getto = b.sale + 5; b.turbo = b.mini = 0;
    this.risalite.push({ b, da: b.y });
    return true;
  }

  /** Vero se la biglia è ferma (o quasi) davanti al cancello della ripartenza. */
  aspetta(b) { const r = this.ritrovo; return !!r && r.aperto == null && b.y > r.y - 330 && b.y < r.y; }

  controllaRitrovo() {
    const r = this.ritrovo;
    if (!r || r.aperto != null) return;
    const qui = r.qui = this.biglie.filter(b => this.aspetta(b)).length;
    r.servono = Math.ceil(this.biglie.length * GRUPPO);
    if (r.da == null) { if (qui) r.da = this.t; return; }
    const da = this.t - r.da;
    if (da < ATTESA_RITROVO && !(da > 2.5 && qui >= r.servono)) return;
    r.aperto = this.t;
    for (const o of this.mobili) if (o.moto.ritrovo) o.moto.aperto = this.t;
    for (const b of this.biglie) { b.yMax = b.y; b.tMax = b.tRif = this.t; }
  }

  /** Porta una biglia accanto a un'altra, appena più in alto. */
  tira(b, verso) {
    b.x = verso.x; b.y = verso.y - verso.r - b.r - 6; b.vx = verso.vx; b.vy = verso.vy;
    b.yMax = b.y; b.tMax = b.tRif = b.lampo = this.t;
  }

  apriCancello() {
    for (const o of this.mobili) if (o.moto.tipo === "cancello" && !o.moto.ritrovo) o.moto.aperto = this.t;
    // ogni botola ha posto per poche biglie, poi si chiude: così ci cade soprattutto chi è davanti
    for (const p of this.mappa.portali) if (p.botola) p.posti = Math.max(1, Math.round(this.biglie.length / 25));
    for (const b of this.biglie) { b.yMax = b.y; b.tMax = b.tRif = this.t; }
    this.aperto = true;
  }

  passo() {
    const dt = PASSO, B = this.biglie;
    this.t += dt;
    this.urti.length = this.passaggi.length = this.risalite.length = 0;
    for (const o of this.mobili) muovi(o, this.t);

    const { tempesta } = this.regola, g = GRAVITA * this.regola.gravita;
    let vento = this.t < this.ventoFino ? this.vento : 0;
    if (tempesta && this.aperto) vento += tempesta * Math.sin(this.t * 0.9) * Math.sin(this.t * 0.37 + 1);
    for (const b of B) { b.px = b.x; b.py = b.y; }
    if (this.aperto) this.controllaRitrovo();
    const limite = this.ritrovo && this.ritrovo.aperto == null ? this.ritrovo.y - 12 : Infinity;
    let testa = -Infinity;
    const rimonta = g * (this.ritrovo?.da != null && limite < Infinity ? 1.4 : RIMONTA); // chi manca alla ripartenza si sbriga
    if (this.aperto) for (const b of B) if (b.arrivo == null && b.y > testa) testa = b.y;
    this.rMax = 0;
    if (this.nuvole.length) this.nuvole = this.nuvole.filter(n => this.t < n.fino);
    if (this.buco && this.t >= this.buco.fino) this.buco = null;
    if (this.calma && this.t >= this.calma.fino) this.calma = null;
    for (const b of B) {
      const r = this.t < b.gigante ? Math.max(b.base, Math.min(RAGGIO_MAX, b.base * GIGANTE)) : b.base;
      if (b.r !== r) b.r = Math.abs(r - b.r) < 0.05 ? r : b.r + (r - b.r) * 6 * dt;
      if (b.r > this.rMax) this.rMax = b.r;
      b.m = (b.r / b.base) ** 4;
      if (this.t < b.gelo) { b.vx = b.vy = b.w = 0; b.m = 1e5; b.tRif = b.tMax = this.t; continue; }
      if (this.t < b.sale) {
        if (b.y < this.mappa.inizi[0]) b.sale = 0;
        b.vy = -1000; b.vx *= 0.99; b.fantasma = 0.02; b.yMax = b.y; b.tMax = b.tRif = this.t;
      }
      else if (this.t < b.razzo) { b.vy = 950; b.vx *= 0.99; b.fantasma = 0.02; }
      else if (this.buco && b !== this.buco.b && b.arrivo == null && b.y > this.mappa.inizi[0]) {
        b.vy = Math.max(-720, b.vy - (g + 2200) * dt); b.fantasma = 0.02;
        b.yMax = b.y; b.tMax = b.tRif = this.t;
      }
      if (this.t < b.turbo) b.vy += g * 1.8 * dt;
      else if (this.t < b.gigante) b.vy += g * 1.5 * dt; // enorme e pesante: scende più in fretta
      else if (this.t < b.mini) b.vy += g * 0.9 * dt;
      if (this.calma && b !== this.calma.b && this.t >= b.scudo) { b.vx *= 1 - 3.2 * dt; b.vy *= 1 - 3.2 * dt; }
      for (const n of this.nuvole) if (b !== n.b && this.t >= b.scudo && Math.hypot(b.x - n.x, b.y - n.y) < n.r) { b.vx *= 1 - 4.5 * dt; b.vy *= 1 - 4.5 * dt; }
      b.vx += vento * dt;
      b.vy += g * dt;
      if (testa > b.y && b.arrivo == null) b.vy += rimonta * Math.min(1, (testa - b.y) / DISTACCO) * dt;
      for (const z of this.mappa.zone) {
        if (b.y < z.y1 || b.y > z.y2 || b.x < z.x1 || b.x > z.x2) continue;
        if (z.getto) { if (!b.salvo && this.t > b.getto && attivo(z.getto, this.t) && this.risali(b, z.getto.su) && ++b.cadute >= CADUTE) b.salvo = true; continue; }
        b.vx += (z.fx ?? 0) * dt; b.vy += (z.fy < 0 ? z.fy * this.regola.gravita : z.fy ?? 0) * dt; // il vento in su non deve vincere sulla gravità
        if (z.freno) { b.vx *= 1 - z.freno * dt; b.vy *= 1 - z.freno * dt; }
      }
      if (this.t > b.portale) for (const p of this.mappa.portali) {
        if (Math.hypot(p.x - b.x, p.y - b.y) > p.r) continue;
        if (p.botola) {
          if (!p.posti || b.salvo || this.t < b.scudo || this.t < b.razzo) continue;
          p.posti--;
          if (++b.cadute >= CADUTE) b.salvo = true;
          this.risalite.push({ b, da: b.y });
        } else this.passaggi.push(p);
        b.x = p.ax; b.y = p.ay; b.vx = (this.caso() - 0.5) * 260; b.vy = 180;
        b.portale = this.t + 0.8; b.yMax = b.y; b.tMax = b.tRif = b.lampo = this.t;
        break;
      }
      const k = 1 - ATTRITO_ARIA * dt;
      b.vx *= k; b.vy *= k; b.w *= 1 - 0.3 * dt;
      const v = Math.hypot(b.vx, b.vy);
      if (v > VEL_MAX) { b.vx *= VEL_MAX / v; b.vy *= VEL_MAX / v; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      if (b.y > limite - b.r && b.py <= limite) { b.y = limite - b.r; b.vy = Math.min(0, b.vy); } // nemmeno chi vola passa il cancello chiuso
      if (b.fantasma > 0) b.fantasma -= dt;
    }

    this.traBiglie();

    for (const b of B) {
      if (b.fantasma <= 0) {
        const vicini = this.fasce.get(Math.floor(b.y / FASCIA));
        if (vicini) for (const o of vicini) this.contro(b, o);
        for (const o of this.mobili) this.contro(b, o);
      }
      if (b.x < BORDO + b.r) this.contatto(b, 1, 0, BORDO + b.r - b.x, 0, 0, 0.4, 0.1, 0);
      else if (b.x > LARGHEZZA - BORDO - b.r) this.contatto(b, -1, 0, b.x - (LARGHEZZA - BORDO - b.r), 0, 0, 0.4, 0.1, 0);
      const fondo = this.mappa.fondo - b.r;
      if (b.y > fondo) this.contatto(b, 0, -1, b.y - fondo, 0, 0, 0.3, 0.4, 0);
    }
    if (this.aperto) this.sblocca();
  }

  traBiglie() {
    // ordinate per y: ogni biglia guarda solo quelle appena sotto
    const B = this.ordine && this.ordine.length === this.biglie.length ? this.ordine : (this.ordine = [...this.biglie]);
    for (let i = 1; i < B.length; i++) {
      const b = B[i]; let j = i - 1;
      while (j >= 0 && B[j].y > b.y) { B[j + 1] = B[j]; j--; }
      B[j + 1] = b;
    }
    for (let i = 0; i < B.length; i++) {
      const a = B[i];
      for (let j = i + 1; j < B.length; j++) {
        const b = B[j], somma = a.r + b.r, dy = b.y - a.y;
        if (dy > a.r + this.rMax + 4) break;
        if (this.t < a.razzo || this.t < b.razzo) continue;
        const dx = b.x - a.x, d2 = dx * dx + dy * dy;
        if (d2 >= somma * somma) continue;
        const d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0;
        // chi pesa di più si sposta di meno
        const ka = b.m / (a.m + b.m), kb = 1 - ka, p = (somma - d) * 0.8;
        a.x -= nx * p * ka; a.y -= ny * p * ka; b.x += nx * p * kb; b.y += ny * p * kb;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const g = -(vn < -40 ? 1.45 : 1) * vn;
          a.vx -= nx * g * ka; a.vy -= ny * g * ka; b.vx += nx * g * kb; b.vy += ny * g * kb;
          if (vn < -260) this.urti.push({ y: a.y, forza: -vn });
        }
      }
    }
  }

  contro(b, o) {
    let px, py, limite;
    if (o.tipo === "seg") {
      limite = o.s + b.r;
      if (b.y + limite < (o.ay < o.by ? o.ay : o.by) || b.y - limite > (o.ay > o.by ? o.ay : o.by)) return;
      const ex = o.bx - o.ax, ey = o.by - o.ay;
      const l2 = ex * ex + ey * ey;
      const k = l2 ? Math.max(0, Math.min(1, ((b.x - o.ax) * ex + (b.y - o.ay) * ey) / l2)) : 0;
      px = o.ax + ex * k; py = o.ay + ey * k;
    } else {
      limite = o.r + b.r; px = o.x; py = o.y;
      if (Math.abs(b.y - py) > limite) return;
    }
    const dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy;
    if (d2 >= limite * limite) return;
    const d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : -1;
    let vx = o.vx || 0, vy = 0;
    if (o.moto && o.w) {
      const cx = b.x - nx * b.r - o.moto.cx, cy = b.y - ny * b.r - o.moto.cy;
      vx = -o.w * cy; vy = o.w * cx;
    }
    // giro: velocità della superficie dei rulli; nastro: velocità del nastro trasportatore
    let superficie = 0;
    if (o.giro) superficie = o.giro * o.r;
    else if (o.nastro) superficie = velNastro(o, this.t) * (ny < 0 ? 1 : -1);
    this.contatto(b, nx, ny, limite - d, vx, vy, o.e ?? 0.35, o.mu ?? 0.25, superficie, o);
  }

  contatto(b, nx, ny, entra, vx, vy, e, mu, superficie, o) {
    b.x += nx * entra; b.y += ny * entra;
    e = Math.min(0.92, e + this.regola.rimbalzo); mu *= this.regola.attrito;
    const rx = b.vx - vx, ry = b.vy - vy, vn = rx * nx + ry * ny;
    if (vn >= 0) return;
    let jn = -(1 + (vn < -45 ? e : 0)) * vn;
    if (o && o.spinta) {
      jn = Math.max(jn, o.spinta - vn);
      o.colpo = this.t;
      this.urti.push({ y: b.y, forza: 900, respingente: true });
    } else if (vn < -260) this.urti.push({ y: b.y, forza: -vn });
    b.vx += nx * jn; b.vy += ny * jn;
    // attrito con rotolamento (disco pieno)
    const tx = -ny, ty = nx;
    const vt = rx * tx + ry * ty - b.w * b.r - superficie;
    const max = mu * jn;
    const jt = Math.max(-max, Math.min(max, -vt / 3));
    b.vx += tx * jt; b.vy += ty * jt;
    b.w -= 2 * jt / b.r;
  }

  /** Chi resta incastrato riceve una spinta; se non basta, attraversa l'ostacolo. */
  sblocca() {
    for (const b of this.biglie) {
      if (b.arrivo != null || this.aspetta(b)) continue;
      if (b.y > b.yMax + 40) { b.yMax = b.y; b.tMax = this.t; }
      if (Math.hypot(b.x - b.xRif, b.y - b.yRif) > 70) { b.xRif = b.x; b.yRif = b.y; b.tRif = this.t; b.spinte = 0; }
      const ferma = this.t - b.tRif > 3.5, gira = this.t - b.tMax > 12;
      if (!ferma && !gira) continue;
      b.tRif = this.t - 1.5;
      b.spinte++;
      b.vx += (this.caso() - 0.5) * 900;
      b.vy -= 200 + this.caso() * 250;
      if (b.spinte > 2 || gira) { b.fantasma = 0.3; b.vy = 250; b.tMax = this.t - 9; }
    }
  }
}

/** Un geyser erutta a intervalli regolari. */
export const attivo = (g, t) => ((t + g.fase) % g.periodo) < g.dura;

export function velNastro(o, t) {
  return o.inverti ? o.nastro * Math.max(-1, Math.min(1, 4 * Math.sin((t + o.inverti.fase) * 2 * Math.PI / o.inverti.periodo))) : o.nastro;
}
