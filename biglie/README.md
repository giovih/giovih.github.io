# Corsa di biglie

Gioco per le live: chi scrive **ME** in chat diventa una biglia. Quando i posti sono pieni (o scade il tempo)
si apre il cancello, le biglie scendono tra gli ostacoli e la prima al traguardo vince. Poi riparte da solo, con una mappa nuova.

Indirizzo, una volta pubblicato: https://giovih.github.io/biglie/

## Mappe
Ogni gara ha una mappa generata sul momento: 10 tratti presi da 27 tipi, con misure e velocità a caso, uno dei 16 ambienti
e, 6 volte su 10, una regola speciale (gravità lunare, corsa al buio, tempesta, biglie enormi...). Di una mappa all'altra
restano al massimo 3 tratti, e ambiente e regola cambiano sempre. Le regole speciali si spengono dalla regia.

## Cosa può fare la chat
| Cosa | Effetto |
|---|---|
| `ME` | entra in gara |
| `SALTA`, `SX`, `DX` | muove la propria biglia, una volta ogni 3 secondi |
| Follow o condivisione | suono, annuncio e un mini turbo in regalo (una volta a persona) |
| Like | riempiono una barra: quando è piena arriva terremoto, vento o gelo sui primi 3 |
| Regali | ognuno ha il suo potere, il suo suono e il suo urlo (tabella sotto) |

Chi regala o segue entra in gara da solo; se la gara è già partita, il potere lo usa in quella dopo.

| Regalo | Monete | Potere |
|---|---|---|
| Rosa (Rose) | 1 | Mini turbo |
| Heart Me | 1 | Scudo: niente gelo, bombe o nuvole |
| GG | 1 | Bomba |
| Finger Heart | 5 | Super turbo |
| Profumo (Perfume) | 20 | Nuvola che rallenta chi ci passa |
| Ciambella (Doughnut) | 30 | Gigante |
| Gru di carta (Paper Crane) | 99 | Volo attraverso gli ostacoli |
| Cuori con le mani (Hand Hearts) | 100 | Prende il posto di chi è 5 posizioni avanti |
| Coriandoli (Confetti) | 100 | Turbo per tutti |
| Corgi | 299 | Corona |
| Money Gun | 500 | Congela 10 rivali |
| Cigno (Swan) | 699 | Scambia posto con chi è primo |
| Galassia (Galaxy) | 1000 | Buco nero: gli altri volano indietro |
| Leone (Lion) | 29999 | Travolge tutti e vola verso il traguardo |

Le serie valgono per il totale (6 Finger Heart = potere della ciambella), tranne i regali da meno di 5 monete: 100 rose danno sempre un solo mini turbo.
Rosa, Heart Me e GG si possono usare una volta ogni tanto: se ne tiene uno in attesa e c'è una pausa di 6 secondi. Un regalo fuori elenco prende il potere più caro che si può permettere.
I regali disponibili cambiano da paese a paese: nome e prezzo si cambiano dalla regia, che ha anche i pulsanti "Prova".
Si vedono emoji finché non arriva il primo regalo di quel tipo, poi l'immagine vera mandata da TikTok. I suoni sono generati dal gioco, non sono quelli di TikTok.
 Sulla pista ci sono scatole "?" con poteri a caso.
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
- `poteri.js` poteri, regali (`LISTINO`) e comandi
- `disegno.js` pista, `chat.js` TikFinity e Twitch, `suoni.js` audio, `app.js` scritte e regia
- Per aggiungere un ostacolo: una funzione in `TRATTI` e il suo nome in `TITOLI`, dentro `mappe.js`. Ambienti in `TEMI`, regole in `SPECIALI`.
- Prove: `npm test`
