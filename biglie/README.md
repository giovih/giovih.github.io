# Corsa di biglie

Gioco per le live: chi scrive **ME** in chat diventa una biglia. Quando i posti sono pieni (o scade il tempo)
si apre il cancello, le biglie scendono tra gli ostacoli e la prima al traguardo vince. Poi riparte da solo, con una mappa nuova.

Indirizzo, una volta pubblicato: https://giovih.github.io/biglie/

## In live su TikTok
1. Installa e apri **TikFinity** sul computer, accedi e collega la tua live.
2. Apri il gioco in Chrome sullo stesso computer, scegli TikTok e premi **Collega**.
   Se Chrome chiede di accedere alla rete locale, premi **Consenti**.
3. Premi `R` per nascondere la regia e cattura la finestra con TikTok LIVE Studio o OBS.

La finestra deve restare visibile: se è ridotta a icona il browser ferma il gioco.

## In live su Twitch
Scegli Twitch, scrivi il canale e premi **Collega**. Non servono password.
Come "sorgente browser" di OBS: `https://giovih.github.io/biglie/?chat=twitch&canale=NOME&formato=orizzontale&pulito=1`

## File
- `fisica.js` motore fisico, `mappe.js` tratti e temi, `gara.js` svolgimento della partita (senza DOM, si provano con Node)
- `disegno.js` pista, `chat.js` TikFinity e Twitch, `suoni.js` audio, `app.js` scritte e regia
- Per aggiungere un ostacolo basta una funzione nuova in `TRATTI` dentro `mappe.js`.
- Prove: `npm test`
