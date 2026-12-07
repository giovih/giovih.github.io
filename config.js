// Impostazioni dell'app.
//
// Il server (Firebase) di solito NON si scrive qui: si collega dall'app
// (tocca il pallino in alto → "Collega il server") e poi si invitano gli altri
// telefoni con il link o il codice QR. Se però vuoi che sia già dentro l'app
// per tutti, incolla qui i dati di firebaseConfig, ad esempio:
//
//   firebase: {
//     apiKey: "AIza...",
//     authDomain: "spesa-famiglia.firebaseapp.com",
//     projectId: "spesa-famiglia",
//     appId: "1:1234567890:web:abcdef"
//   },

export const CONFIG = {
  // Progetto Firebase della famiglia (questi dati sono pubblici: la lista è protetta
  // dalla password della famiglia, non da questi).
  firebase: {
    apiKey: "AIzaSyAnUZJZB_CTHsYb51d5FqMK5HejVLQEv2A",
    authDomain: "spesa-famiglia-2fc44.firebaseapp.com",
    projectId: "spesa-famiglia-2fc44",
    storageBucket: "spesa-famiglia-2fc44.firebasestorage.app",
    messagingSenderId: "409742204392",
    appId: "1:409742204392:web:c541c6c39edda380d0185d"
  },

  // Modelli di Gemini per leggere foto e file (si prova il primo, poi gli altri).
  modelliAI: ["gemini-2.5-flash", "gemini-2.5-flash-lite"],

  // false = la famiglia esiste già: nella schermata della password non compare
  // "Crea la famiglia" (serve solo se si perde la password e si ricomincia da capo).
  creaFamiglia: false,

  // colore e colore2 formano la sfumatura dell'avatar e della pagina di ognuno
  persone: [
    { id: "gio",   nome: "Gio",   colore: "#4f8cff", colore2: "#1d4ed8" },
    { id: "bea",   nome: "Bea",   colore: "#ff5fa2", colore2: "#c2185b" },
    { id: "luca",  nome: "Luca",  colore: "#ff9147", colore2: "#d9480f" },
    { id: "ori",   nome: "Ori",   colore: "#a77bff", colore2: "#6d28d9" }
  ]
};
