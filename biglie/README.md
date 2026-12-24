# Corsa di biglie

Gioco per le live: chi scrive **ME** in chat diventa una biglia. Quando i posti sono pieni (o scade il tempo)
si apre il cancello, le biglie scendono tra gli ostacoli e la prima al traguardo vince. Poi riparte da solo, con una mappa nuova.

Indirizzo, una volta pubblicato: https://giovih.github.io/biglie/

## Mappe
Ogni gara ha una mappa generata sul momento: 12 tratti presi da 27 tipi, con misure e velocità a caso, uno dei 16 ambienti
e, 6 volte su 10, una regola speciale (gravità lunare, corsa al buio, tempesta, biglie enormi...). Di una mappa all'altra
restano al massimo 3 tratti, e ambiente e regola cambiano sempre. Le regole speciali si spengono dalla regia.

Per non far vincere sempre chi parte bene:
- **Ripartenza**: oltre metà pista un cancello ferma tutti finché non arriva il 65% delle biglie (12 secondi al massimo). Chi è fermo lì tiene i poteri per dopo.
- **Botole** (freccia in su) e **geyser**: rimandano in alto. Ce ne sono tre in ogni mappa, l'ultimo poco prima del traguardo. Ogni botola prende poche biglie e poi si chiude, e dopo 3 volte una biglia non ci cade più.
- Chi è indietro va un po' più veloce.
- Lo scudo, il volo e i regali da 30 monete in su proteggono da botole e geyser (i regali per tutta la gara).

## Cosa può fare la chat
| Cosa | Effetto |
|---|---|
| `ME` | entra in gara |
| `SALTA`, `SX`, `DX` | muove la propria biglia, una volta ogni 3 secondi |
| Follow o condivisione | suono, annuncio e un mini turbo in regalo (una volta a persona) |
| Like | riempiono una barra: quando è piena arriva terremoto, vento, gelo sui primi 3 o i primi 5 rimandati su |
| Regali | ognuno ha il suo potere, il suo suono e il suo urlo (tabella sotto) |

Chi regala o segue entra in gara da solo; se la gara è già partita, il potere lo usa in quella dopo.

| Monete | Regali → potere |
|---|---|
| 1 | Rosa, TikTok, LIVE FEST 26, Dai il massimo, Grande, Rosa bianca → mini turbo |
| 1 | Lovvami, Bacio, Ti adoro, Fumo a cuore → scudo |
| 1 | GG, Elfo di Babbo Natale, Slay → bomba |
| 1 | Cuore di neve, Bastone di zucchero, Tulipano di metallo → palla di neve |
| 5 | Cuore con le dita, Atmosfera South Coast → super turbo; Razzo → decollo; Fuoco d'artificio onda → fuochi; Pallone → calcio |
| 10 | Rosa grande, Palma d'Oro → turbo scudo; Guantoni → pugno; Tiny Diny → bestione; Tom Natale, Biscotto, Corona di Natale → fulmine |
| 20 | Profumo → nuvola; Abbraccia il destino → potere a caso |
| 30 | Ciambella → gigante; Capibara → tutti gli altri al rallentatore |
| 99 | Cappello e baffi, Gru di carta → volo |
| 100 | Cuore con le mani → scambio; Super GG → superbomba; Cuore su mani, Coriandoli → turbo per tutti; Stelle ricercate → arresta il primo; Canna di legno → pesca il primo |
| 299 e oltre | Corgi → corona; Money Gun (500) → raffica; Cigno (699) → sorpasso; Galassia (1000) → buco nero; Leone (29999) → ruggito |

Le serie valgono per il totale (6 cuori con le dita = potere della ciambella), tranne i regali da meno di 5 monete: 100 rose danno sempre un solo mini turbo.
I poteri da una moneta si possono usare una volta ogni tanto: se ne tiene uno per tipo in attesa e c'è una pausa di 6 secondi. Un regalo fuori elenco prende il potere più caro che si può permettere.
Potere e prezzo di ogni regalo si cambiano dalla regia, che ha anche i pulsanti "Prova". Se in live arriva un regalo con un nome sconosciuto (TikFinity può mandarlo in inglese),
vale per le sue monete e compare nella regia: lì si sceglie a quale corrisponde, e da quel momento viene riconosciuto.
Le figure in `regali.webp` sono ritagliate dall'app di TikTok e appartengono a TikTok. I suoni sono generati dal gioco, non sono quelli di TikTok.

Sulla pista ci sono scatole "?" con poteri a caso.
Su Twitch valgono i bit (1 bit = 1 moneta) e gli abbonamenti (250). Follow e like lì non arrivano senza accesso.

## In live su TikTok
1. Installa e apri **TikFinity** sul computer, accedi e collega la tua live.
2. Apri il gioco in Chrome sullo stesso computer, scegli TikTok e premi **Collega**.
   Se Chrome chiede di accedere alla rete locale, premi **Consenti**.
3. Premi **Apri la finestra per la live** e cattura quella con TikTok LIVE Studio o OBS: è già 9:16, non va ingrandita. La regia resta nell'altra finestra.

La finestra del gioco deve restare visibile: se è ridotta a icona o del tutto coperta il browser la ferma. Se il computer non sta al passo, il gioco abbassa da solo la risoluzione e la rialza appena può; la regia mostra quanto va veloce.
La voce che ringrazia è quella del browser: con Microsoft Edge ci sono voci italiane molto più naturali.

## In live su Twitch
Scegli Twitch, scrivi il canale e premi **Collega**. Non servono password.
Come "sorgente browser" di OBS: `https://giovih.github.io/biglie/?chat=twitch&canale=NOME&formato=orizzontale&pulito=1`

## File
- `fisica.js` motore fisico, `mappe.js` tratti e temi, `gara.js` svolgimento della partita (senza DOM, si provano con Node)
- `poteri.js` poteri, regali (`LISTINO`) e comandi
- `bot.js` nomi e faccine dei bot che riempiono la pista quando c'è poca gente (si accendono dalla regia, hanno 🤖 nel nome, non contano nelle vittorie)
- `disegno.js` pista, `chat.js` TikFinity e Twitch, `suoni.js` audio, `app.js` scritte e regia
- Per aggiungere un ostacolo: una funzione in `TRATTI` e il suo nome in `TITOLI`, dentro `mappe.js`. Ambienti in `TEMI`, regole in `SPECIALI`.
- Prove: `npm test`
