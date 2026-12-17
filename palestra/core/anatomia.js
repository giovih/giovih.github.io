// Disegno del corpo (davanti e dietro) e "atlante" dei muscoli: cosa fanno, come si muovono, esercizi.
// Coordinate in un riquadro 200 x 440. Le forme "lato" sono la metà sinistra: l'altra metà è specchiata.
// Ogni forma ha m = muscolo dell'atlante (vedi MUSCOLI) e il gruppo per i conti delle serie viene da lì.

export const VIEWBOX = '0 0 200 440';
export const SPECCHIO = 'translate(200 0) scale(-1 1)';

/** Sagoma (metà sinistra, dal collo in giù). */
export const SAGOMA = 'M100 58 L92 58 C91 66 90 72 88 76 C80 80 68 80 60 83 C50 87 44 96 44 110 C43 130 41 150 42 168 '
  + 'C39 182 36 205 35 240 C31 252 30 268 33 282 C36 287 42 287 44 280 C47 268 48 254 47 242 C51 220 56 198 58 172 '
  + 'C61 156 63 140 64 122 C67 128 69 134 70 142 C72 162 73 182 73 198 C70 212 67 224 66 236 C63 262 64 300 69 330 '
  + 'C67 350 67 375 73 398 C74 408 72 416 68 424 C70 431 88 432 95 427 C96 420 93 412 91 404 C93 382 94 356 91 334 '
  + 'C95 300 98 268 99 244 L100 242 Z';
export const TESTA = { cx: 100, cy: 34, rx: 18, ry: 23 };

const DELTOIDE = 'M61 84 C51 87 45 96 45 110 C45 122 47 130 50 134 C53 124 56 114 60 106 C64 98 70 92 76 88 C71 85 66 84 61 84 Z';
const AVAMBRACCIO = 'M44 174 C40 188 37 210 36 236 L45 238 C48 220 53 200 57 178 C55 172 48 170 44 174 Z';

/** Forme viste davanti. lato = metà sinistra (specchiata), centro = già intera. */
export const DAVANTI = [
  { m: 'trapezio', lato: 'M90 72 C84 78 74 80 62 83 C70 86 80 86 88 84 C90 80 90 76 90 72 Z' },
  { m: 'spalle', lato: DELTOIDE },
  { m: 'petto', lato: 'M98 88 L78 88 C70 92 63 101 61 112 C61 124 67 132 77 135 C87 137 95 135 98 131 Z' },
  { m: 'bicipiti', lato: 'M51 136 C48 146 47 158 49 168 C53 172 57 170 59 164 C61 152 62 140 62 126 C58 128 54 131 51 136 Z' },
  { m: 'avambracci', lato: AVAMBRACCIO },
  { m: 'addome', lato: 'M98 140 L89 141 C88 147 88 152 89 156 L98 156 Z' },
  { m: 'addome', lato: 'M98 159 L89 159 C88 165 88 170 89 174 L98 174 Z' },
  { m: 'addome', lato: 'M98 177 L89 177 C88 183 88 188 89 192 L98 192 Z' },
  { m: 'addome', lato: 'M98 195 L89 195 C89 208 92 222 98 232 Z' },
  { m: 'obliqui', lato: 'M78 139 C74 156 74 178 77 198 C80 210 84 218 87 222 L87 160 C85 150 82 143 78 139 Z' },
  { m: 'quadricipiti', lato: 'M68 240 C64 262 64 290 68 318 C71 324 75 322 77 316 C77 292 77 264 79 246 C76 242 72 240 68 240 Z' },
  { m: 'quadricipiti', lato: 'M81 244 C78 266 78 292 82 314 C85 318 89 316 91 312 C93 290 93 266 91 248 C88 244 84 243 81 244 Z' },
  { m: 'quadricipiti', lato: 'M93 288 C91 300 90 312 92 322 C96 324 98 320 98 312 C98 302 97 294 93 288 Z' },
  { m: 'polpacci', lato: 'M86 344 C90 360 91 376 88 392 C85 380 84 362 84 348 Z' },
  { m: 'polpacci', lato: 'M72 346 C69 358 69 370 71 380 C73 372 73 358 73.5 347 Z' },
];

/** Parti senza muscolo da toccare (ginocchia, tibie, adduttori): solo per il disegno. */
export const DAVANTI_NEUTRO = [
  { lato: 'M97 250 C93 262 92 276 93 288 C96 278 98 266 99 254 Z' },
  { lato: 'M74 344 C72 364 73 384 77 402 L81 402 C81 384 81 364 80 344 Z' },
  { ellisse: { cx: 82, cy: 332, rx: 7, ry: 6 } },
];

export const DIETRO = [
  { m: 'trapezio', centro: 'M100 60 C96 68 88 74 64 82 C76 88 86 100 91 118 C95 134 98 150 100 164 C102 150 105 134 109 118 C114 100 124 88 136 82 C112 74 104 68 100 60 Z' },
  { m: 'post', lato: DELTOIDE },
  { m: 'schiena', lato: 'M70 96 C66 104 66 114 70 120 C76 122 84 118 88 110 C86 102 80 97 70 96 Z' },
  { m: 'schiena', lato: 'M66 124 C65 142 68 162 76 180 C82 192 90 198 96 200 L96 172 C92 154 89 136 88 122 C82 126 73 128 66 124 Z' },
  { m: 'lombari', centro: 'M93 168 C92 182 92 196 94 210 L106 210 C108 196 108 182 107 168 C104 176 96 176 93 168 Z' },
  { m: 'tricipiti', lato: 'M47 112 C44 128 44 148 48 166 C52 170 57 168 59 162 C61 148 62 132 62 118 C57 112 51 110 47 112 Z' },
  { m: 'avambracci', lato: AVAMBRACCIO },
  { m: 'glutei', lato: 'M99 214 C88 212 74 218 70 232 C68 246 76 256 88 256 C94 256 98 252 99 248 Z' },
  { m: 'femorali', lato: 'M70 262 C66 282 66 302 70 320 C74 324 80 322 82 316 C84 298 84 280 82 264 C78 260 74 260 70 262 Z' },
  { m: 'femorali', lato: 'M86 264 C86 282 86 302 88 318 C92 322 97 318 97 310 C98 294 97 276 95 262 C92 260 88 261 86 264 Z' },
  { m: 'polpacci', lato: 'M71 342 C66 356 67 374 73 386 C77 390 81 386 82 378 C83 364 81 350 78 342 Z' },
  { m: 'polpacci', lato: 'M85 342 C83 356 84 372 87 386 C91 390 96 386 96 376 C96 360 93 348 89 342 Z' },
];
export const DIETRO_NEUTRO = [
  { lato: 'M78 392 L86 392 L87 410 L79 410 Z' }, // tendine d'Achille
];

/**
 * Atlante dei muscoli. gruppo = gruppo della scheda (per le serie della settimana), null se nessun gruppo ne tiene conto.
 * scena = animazione (vedi SCENE), esercizi = quelli tipici in più rispetto al catalogo del gruppo.
 */
export const MUSCOLI = {
  petto: { nome: 'Petto', sotto: 'Grande pettorale', gruppo: 'petto', scena: 'petto', lato: 'davanti',
    cosa: 'Porta il braccio in avanti e verso il centro del corpo, come quando spingi o abbracci qualcosa.',
    consiglio: 'Scapole indietro e in basso: senti lavorare il petto, non le spalle.' },
  spalle: { nome: 'Spalle', sotto: 'Deltoide anteriore e laterale', gruppo: 'spalle', scena: 'spalle', lato: 'davanti',
    cosa: 'Alza il braccio di lato e in avanti. Le spalle larghe fanno sembrare la vita più stretta.',
    consiglio: 'Nelle alzate laterali sali fino all\'altezza delle spalle, senza slanci.' },
  post: { nome: 'Deltoidi posteriori', sotto: 'Parte dietro della spalla', gruppo: 'post', scena: 'post', lato: 'dietro',
    cosa: 'Porta il braccio indietro e tiene le spalle dritte. Aiuta la postura e protegge le spalle.',
    consiglio: 'Peso leggero e movimento lento: è un muscolo piccolo.' },
  trapezio: { nome: 'Trapezio', sotto: 'Collo e parte alta della schiena', gruppo: 'schiena', scena: 'trapezio', lato: 'dietro',
    cosa: 'Alza le spalle verso le orecchie e avvicina le scapole tra loro.',
    consiglio: 'Lavora già nei rematori e nelle trazioni.',
    esercizi: ['Rematore con bilanciere', 'Rematore manubrio', 'Face pull', 'Trazioni', 'Alzate laterali'] },
  schiena: { nome: 'Dorsali', sotto: 'Gran dorsale e muscoli delle scapole', gruppo: 'schiena', scena: 'schiena', lato: 'dietro',
    cosa: 'Tira il braccio verso il basso e indietro, come nelle trazioni. Danno la forma a V alla schiena.',
    consiglio: 'Pensa a tirare con i gomiti, non con le mani.' },
  lombari: { nome: 'Lombari', sotto: 'Muscoli lungo la colonna', gruppo: 'schiena', scena: 'lombari', lato: 'dietro',
    cosa: 'Tengono la schiena dritta e la raddrizzano quando sei piegato in avanti.',
    consiglio: 'Schiena neutra in squat, stacchi e rematori: mai incurvata.',
    esercizi: ['Stacco rumeno', 'Stacco rumeno manubri', 'Squat', 'Rematore con bilanciere'] },
  bicipiti: { nome: 'Bicipiti', sotto: 'Parte davanti del braccio', gruppo: 'bicipiti', scena: 'bicipiti', lato: 'davanti',
    cosa: 'Piegano il gomito e girano il palmo verso l\'alto.',
    consiglio: 'Gomiti fermi vicino al corpo, scendi piano.' },
  tricipiti: { nome: 'Tricipiti', sotto: 'Parte dietro del braccio', gruppo: 'tricipiti', scena: 'tricipiti', lato: 'dietro',
    cosa: 'Distendono il gomito. Sono circa due terzi del volume del braccio.',
    consiglio: 'Distendi del tutto il braccio a ogni ripetizione.' },
  avambracci: { nome: 'Avambracci', sotto: 'Flessori ed estensori del polso', gruppo: 'avambracci', scena: 'avambracci', lato: 'davanti',
    cosa: 'Piegano e distendono il polso e stringono la presa.',
    consiglio: 'Una presa forte aiuta in trazioni, rematori e stacchi.' },
  addome: { nome: 'Addome', sotto: 'Retto dell\'addome', gruppo: 'addome', scena: 'addome', lato: 'davanti',
    cosa: 'Piega il busto in avanti e tiene ferma la pancia quando sollevi pesi.',
    consiglio: 'Arrotola la schiena, non tirare con il collo.' },
  obliqui: { nome: 'Obliqui', sotto: 'Fianchi dell\'addome', gruppo: 'addome', scena: 'obliqui', lato: 'davanti',
    cosa: 'Ruotano e piegano il busto di lato, e lo tengono stabile.',
    consiglio: 'Il plank laterale li allena senza attrezzi.',
    esercizi: ['Plank laterale', 'Hanging leg raise', 'Crunch ai cavi', 'Plank'] },
  glutei: { nome: 'Glutei', sotto: 'Grande gluteo', gruppo: null, scena: 'glutei', lato: 'dietro',
    cosa: 'Portano la gamba indietro e ti fanno alzare da accosciato. Sono i muscoli più grandi del corpo.',
    consiglio: 'Nello squat scendi almeno con le cosce parallele al pavimento.',
    esercizi: ['Squat', 'Stacco rumeno', 'Affondi manubri', 'Leg press', 'Stacco rumeno manubri', 'Goblet squat'] },
  quadricipiti: { nome: 'Quadricipiti', sotto: 'Parte davanti della coscia', gruppo: 'quadricipiti', scena: 'quadricipiti', lato: 'davanti',
    cosa: 'Distendono il ginocchio. Lavorano quando ti alzi da seduto o salti.',
    consiglio: 'Ginocchia nella direzione delle punte dei piedi.' },
  femorali: { nome: 'Femorali', sotto: 'Parte dietro della coscia', gruppo: 'femorali', scena: 'femorali', lato: 'dietro',
    cosa: 'Piegano il ginocchio e aiutano i glutei a portare la gamba indietro.',
    consiglio: 'Nello stacco rumeno senti tirare dietro la coscia: schiena dritta.' },
  polpacci: { nome: 'Polpacci', sotto: 'Gastrocnemio e soleo', gruppo: 'polpacci', scena: 'polpacci', lato: 'dietro',
    cosa: 'Ti fanno salire sulle punte dei piedi. Lavorano a ogni passo e salto.',
    consiglio: 'Fermati un secondo in alto e scendi fino in fondo.' },
};

/** Ordine nella lista dei muscoli (dall'alto in basso). */
export const ORDINE_MUSCOLI = ['trapezio', 'spalle', 'post', 'petto', 'schiena', 'bicipiti', 'tricipiti', 'avambracci',
  'addome', 'obliqui', 'lombari', 'glutei', 'quadricipiti', 'femorali', 'polpacci'];

/** Muscolo dell'atlante principale per un gruppo della scheda (per aprire l'atlante da un gruppo). */
export const MUSCOLO_DI_GRUPPO = { petto: 'petto', schiena: 'schiena', spalle: 'spalle', post: 'post', bicipiti: 'bicipiti',
  tricipiti: 'tricipiti', avambracci: 'avambracci', quadricipiti: 'quadricipiti', femorali: 'femorali', polpacci: 'polpacci', addome: 'addome' };

/* ---------- scene animate: un osso fermo, uno che si muove intorno a un'articolazione, il muscolo che si accorcia ---------- */
// Angoli in gradi, in coordinate SVG (0 = verso destra, 90 = verso il basso). Riquadro 160 x 130.
// muscolo: da O (fisso) al punto d'inserzione sull'osso che si muove (a = distanza lungo l'osso, b = spostamento di lato).
// pancia: se c'è, il muscolo sta fermo tra O e P e si gonfia; un tendine va al punto d'inserzione.

export const SCENE = {
  bicipiti: {
    testo: 'Il gomito si piega: il bicipite si accorcia e si gonfia.',
    fissi: [{ da: [70, 16], a: [70, 70], spessore: 15 }], perno: [70, 70], lungo: 50, angoli: [90, -55], spessore: 12,
    mano: true, peso: true,
    muscolo: { o: [75, 24], a: 10, b: -4, larg: 7 },
  },
  tricipiti: {
    testo: 'Il gomito si distende: il tricipite, dietro il braccio, si accorcia.',
    fissi: [{ da: [70, 16], a: [70, 70], spessore: 15 }], perno: [70, 70], lungo: 50, angoli: [-20, 90], spessore: 12,
    mano: true, peso: true, dietro: 6,
    muscolo: { o: [64, 20], a: -6, b: 5, larg: 7 },
  },
  avambracci: {
    testo: 'Il polso si piega verso l\'alto: lavorano i muscoli dell\'avambraccio.',
    fissi: [{ da: [20, 70], a: [96, 70], spessore: 13 }], perno: [96, 70], lungo: 24, angoli: [35, -50], spessore: 10,
    peso: true,
    muscolo: { o: [30, 65], pancia: [82, 65], a: 8, b: -4, larg: 5 },
  },
  spalle: {
    testo: 'Il braccio si alza di lato: il deltoide sopra la spalla si accorcia.',
    torso: { x: 38, y: 24, w: 44, h: 90 }, testa: [60, 12], perno: [88, 32], lungo: 58, angoli: [82, -4], spessore: 13,
    mano: true, peso: true,
    muscolo: { o: [84, 20], a: 24, b: -5, larg: 7 },
  },
  post: {
    testo: 'Il braccio va indietro: la parte dietro della spalla si accorcia.',
    torso: { x: 52, y: 24, w: 24, h: 90, lato: true }, testa: [64, 12], perno: [66, 34], lungo: 58, angoli: [0, 115], spessore: 13,
    mano: true, peso: true,
    muscolo: { o: [54, 30], a: 18, b: -5, larg: 7 },
  },
  petto: {
    testo: 'Visto dall\'alto: il braccio va in avanti verso il centro e il petto si accorcia.',
    alto: true, perno: [94, 76], lungo: 56, angoli: [0, -80], spessore: 13,
    mano: true,
    muscolo: { o: [64, 70], a: 14, b: -5, larg: 9 },
  },
  schiena: {
    testo: 'Il braccio scende dall\'alto verso il fianco, come nelle trazioni: il dorsale si accorcia.',
    torso: { x: 38, y: 52, w: 46, h: 72 }, testa: [61, 40], perno: [88, 60], lungo: 52, angoli: [-82, 60], spessore: 13,
    mano: true, sbarra: true,
    muscolo: { o: [72, 116], a: 12, b: -5, larg: 9 },
  },
  trapezio: {
    testo: 'Le spalle salgono verso le orecchie: il trapezio si accorcia.',
    scrollata: true,
  },
  lombari: {
    testo: 'Il busto si raddrizza da piegato in avanti: lavorano i muscoli lungo la colonna.',
    fissi: [{ da: [62, 118], a: [62, 92], spessore: 16 }], perno: [62, 92], lungo: 62, angoli: [-20, -90], spessore: 16,
    testaSu: true,
    muscolo: { o: [52, 96], a: 30, b: -8, larg: 6 },
  },
  addome: {
    testo: 'Il busto si piega in avanti: l\'addome si accorcia.',
    fissi: [{ da: [60, 118], a: [60, 92], spessore: 16 }], perno: [60, 92], lungo: 62, angoli: [-90, -35], spessore: 16,
    testaSu: true,
    muscolo: { o: [67, 114], a: 34, b: 8, larg: 6 },
  },
  obliqui: {
    testo: 'Il busto si piega di lato: lavorano gli obliqui sul fianco.',
    fissi: [{ da: [80, 120], a: [80, 92], spessore: 22 }], perno: [80, 92], lungo: 60, angoli: [-90, -125], spessore: 20,
    testaSu: true,
    muscolo: { o: [70, 116], a: 30, b: -10, larg: 6 },
  },
  glutei: {
    testo: 'La gamba va indietro (o ti alzi da accosciato): il gluteo si accorcia.',
    fissi: [{ da: [62, 8], a: [62, 58], spessore: 18 }], perno: [62, 58], lungo: 62, angoli: [45, 115], spessore: 15,
    muscolo: { o: [52, 50], a: 14, b: 6, larg: 9 },
  },
  quadricipiti: {
    testo: 'Il ginocchio si distende: il quadricipite davanti alla coscia si accorcia.',
    fissi: [{ da: [24, 50], a: [92, 50], spessore: 17 }], perno: [92, 50], lungo: 56, angoli: [95, 8], spessore: 13,
    piede: true, sedile: true,
    muscolo: { o: [30, 42], pancia: [82, 42], a: 8, b: -6, larg: 6 },
  },
  femorali: {
    testo: 'Il ginocchio si piega all\'indietro: i femorali dietro la coscia si accorciano.',
    fissi: [{ da: [70, 8], a: [70, 66], spessore: 17 }], perno: [70, 66], lungo: 52, angoli: [90, 165], spessore: 13,
    piede: true,
    muscolo: { o: [62, 14], a: 9, b: 6, larg: 7 },
  },
  polpacci: {
    testo: 'Sali sulle punte: il polpaccio si accorcia e tira il tallone.',
    fissi: [{ da: [60, 6], a: [60, 92], spessore: 14 }], perno: [60, 92], lungo: 30, angoli: [0, 40], spessore: 9, dietro: 11,
    muscolo: { o: [52, 18], pancia: [53, 62], a: -9, b: 3, larg: 7 },
  },
};

/** Punto sull'osso che si muove: a lungo l'osso, b di lato. */
export function puntoSuOsso(perno, gradi, a, b) {
  const t = gradi * Math.PI / 180;
  const u = [Math.cos(t), Math.sin(t)], n = [-Math.sin(t), Math.cos(t)];
  return [perno[0] + a * u[0] + b * n[0], perno[1] + a * u[1] + b * n[1]];
}

/** Forma a fuso (muscolo) tra due punti, larga "larg" al centro. */
export function fuso(p, q, larg) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  const n = [-dy / l, dx / l];
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const c1 = [m[0] + n[0] * larg * 1.3, m[1] + n[1] * larg * 1.3];
  const c2 = [m[0] - n[0] * larg * 1.3, m[1] - n[1] * larg * 1.3];
  const f = v => v.toFixed(1);
  return `M${f(p[0])} ${f(p[1])} Q${f(c1[0])} ${f(c1[1])} ${f(q[0])} ${f(q[1])} Q${f(c2[0])} ${f(c2[1])} ${f(p[0])} ${f(p[1])} Z`;
}

/** Fibre del muscolo: due linee curve dentro il fuso, da un capo all'altro. */
export function fibre(p, q, larg) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  const n = [-dy / l, dx / l];
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const f = v => v.toFixed(1);
  // le fibre partono un po' dentro i capi, così restano dentro la forma
  const a = [p[0] + dx * 0.12, p[1] + dy * 0.12], b = [q[0] - dx * 0.12, q[1] - dy * 0.12];
  return [0.45, -0.45].map(k => {
    const c = [m[0] + n[0] * larg * k * 1.3, m[1] + n[1] * larg * k * 1.3];
    return `M${f(a[0])} ${f(a[1])} Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`;
  }).join(' ');
}

/**
 * Stato della scena a un certo punto del movimento (fase da 0 a 1: 0 = muscolo lungo, 1 = muscolo accorciato).
 * Restituisce l'angolo dell'osso, il percorso del muscolo, del tendine e quanto è contratto (0-1).
 */
export function statoScena(sc, fase) {
  const [a0, a1] = sc.angoli;
  const ang = a0 + (a1 - a0) * fase;
  const m = sc.muscolo;
  const ins = puntoSuOsso(sc.perno, ang, m.a, m.b);
  if (m.pancia) {
    // la pancia del muscolo sta ferma e si gonfia, il tendine va all'osso che si muove
    const p = [m.o[0] + (m.pancia[0] - m.o[0]) * (1 - 0.12 * fase), m.o[1] + (m.pancia[1] - m.o[1]) * (1 - 0.12 * fase)];
    const larg = m.larg * (1 + 0.55 * fase);
    return { ang, p: m.o, q: p, larg, muscolo: fuso(m.o, p, larg), tendine: [p, ins], contrazione: fase };
  }
  const l0 = Math.hypot(...[0, 1].map(k => puntoSuOsso(sc.perno, a0, m.a, m.b)[k] - m.o[k]));
  const l = Math.hypot(ins[0] - m.o[0], ins[1] - m.o[1]);
  const larg = m.larg * Math.min(1.8, Math.sqrt(l0 / Math.max(1, l)));
  return { ang, p: m.o, q: ins, larg, muscolo: fuso(m.o, ins, larg), tendine: null, contrazione: fase };
}
