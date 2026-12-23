# Corsa di biglie

Gioco per le live: chi scrive **ME** in chat diventa una biglia. Quando i posti sono pieni (o scade il tempo)
si apre il cancello, le biglie scendono tra gli ostacoli e la prima al traguardo vince. Poi riparte da solo, con una mappa nuova.

Indirizzo, una volta pubblicato: https://giovih.github.io/biglie/

## Mappe
Ogni gara ha una mappa generata sul momento: 10 tratti presi da 20 tipi, con misure e velocità a caso, uno dei 12 ambienti
e, 6 volte su 10, una regola speciale (gravità lunare, corsa al buio, tempesta, biglie enormi...). Di una mappa all'altra
restano al massimo 3 tratti, e ambiente e regola cambiano sempre. Le regole speciali si spengono dalla regia.

## Cosa può fare la chat
| Cosa | Effetto |
|---|---|
| `ME` | entra in gara |
| `SALTA`, `SX`, `DX` | muove la propria biglia, una volta ogni 3 secondi |
| Follow o condivisione | suono, annuncio e un turbo in regalo (una volta a persona) |
| Like | riempiono una barra: quando è piena arriva terremoto, vento o gelo sui primi 3 |
| Regali | più monete, più potere: Turbo 1, Gigante 10, Fulmine 30, Razzo 99, Corona 299 |

Chi regala o segue entra in gara da solo; se la gara è già partita, il potere lo usa in quella dopo.
Prezzi e like si cambiano dalla regia, che ha anche i pulsanti "Prova". Sulla pista ci sono scatole "?" con poteri a caso.
Su Twitch valgono i bit (1 bit = 1 moneta) e gli abbonamenti (250). Follow e like lì non arrivano senza accesso.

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
- `poteri.js` poteri, prezzi e comandi
- `disegno.js` pista, `chat.js` TikFinity e Twitch, `suoni.js` audio, `app.js` scritte e regia
- Per aggiungere un ostacolo: una funzione in `TRATTI` e il suo nome in `TITOLI`, dentro `mappe.js`. Ambienti in `TEMI`, regole in `SPECIALI`.
- Prove: `npm test`
