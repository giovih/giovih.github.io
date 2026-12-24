// Bot di compagnia: riempiono la pista quando in live c'è poca gente e lasciano il posto a chi arriva.
// Il segno accanto al nome li distingue dalle persone vere: non toglierlo, chi manda regali deve sapere contro chi corre.
export const SEGNO = "🤖";

const NOMI = ["giuly", "Marco", "ale.07", "Sofi", "Tommy", "chiara_b", "Fede", "Pippo", "Ele", "Nico", "lollo99", "Vale", "Matti", "Bea", "Samu", "ila.ria", "Gabri", "Marti", "Ricky", "Aury",
  "dany_x", "Greta", "Simo", "Cami", "Leo", "Noe", "Ste", "Miky", "Anna", "Jack", "Vane", "Edo", "Giada", "Pietro", "Lety", "Andre", "Emma", "Dodo", "Sara", "Kevin",
  "robi.88", "Alice", "Manu", "Tato", "Ludo", "Fabio", "Mery", "Cris", "Viola", "Ema"];

const scegli = (lista, n) => lista[n % lista.length];

/** Faccina disegnata, diversa per ogni bot, come immagine SVG. */
export function ritratto(n) {
  const k = Math.imul(n + 11, 2654435761) >>> 0;
  const sfondo = scegli(["#ffb703", "#8ecae6", "#ff8fab", "#95d5b2", "#cdb4db", "#f4a261", "#a0c4ff", "#e9edc9"], n);
  const pelle = scegli(["#ffdbc4", "#f1c09b", "#d99a6c", "#a86b43", "#7a4a2b"], k >>> 3), capelli = scegli(["#2b1d14", "#5a3520", "#a5652a", "#e3b55b", "#c0452c", "#3b3b52"], k >>> 7);
  const maglia = scegli(["#e63946", "#1d3557", "#2a9d8f", "#ffffff", "#6a4c93", "#ff7b00"], k >>> 11);
  const chioma = scegli([
    ["", `<path d="M27 46Q25 18 50 18T73 46Q66 32 50 33T27 46Z"/>`],
    [`<path d="M24 78Q18 17 50 16T76 78Z"/>`, `<path d="M29 46Q30 24 52 25T71 46Q58 41 49 32 42 42 29 46Z"/>`],
    [`<circle cx="50" cy="14" r="11"/>`, `<path d="M27 47Q26 19 50 19T73 47Q63 31 50 31T27 47Z"/>`],
    ["", `<g><circle cx="33" cy="30" r="10"/><circle cx="46" cy="23" r="11"/><circle cx="60" cy="24" r="11"/><circle cx="69" cy="34" r="8"/></g>`],
    [`<path d="M26 62Q21 17 50 17T74 62Z"/>`, `<path d="M28 44Q28 23 50 23T72 44Z"/>`],
  ], k >>> 14);
  const occhiali = (k >>> 18) % 4 === 0 ? `<g fill="none" stroke="#222" stroke-width="2.5"><circle cx="41" cy="50" r="7"/><circle cx="59" cy="50" r="7"/><path d="M48 50h4"/></g>` : "";
  const bocca = scegli([`<path d="M42 61Q50 69 58 61" fill="none" stroke="#7a2e2e" stroke-width="3" stroke-linecap="round"/>`, `<path d="M41 60h18Q57 71 50 71T41 60Z" fill="#8c2f39"/>`], k >>> 21);
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 100 100"><rect width="100" height="100" fill="${sfondo}"/><g fill="${capelli}">${chioma[0]}</g><path d="M14 100Q17 78 50 78T86 100Z" fill="${maglia}"/><path d="M42 66h16v16q-8 6-16 0Z" fill="${pelle}"/><ellipse cx="50" cy="50" rx="22" ry="25" fill="${pelle}"/><g fill="${capelli}">${chioma[1]}</g><circle cx="41" cy="50" r="3" fill="#222"/><circle cx="59" cy="50" r="3" fill="#222"/>${occhiali}${bocca}</svg>`);
}

export const BOT = NOMI.map((nome, n) => ({ id: "bot:" + n, nome: `${nome} ${SEGNO}`, foto: ritratto(n), bot: true }));
