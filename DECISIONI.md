# Decisioni prese (app Palestra)

Qui scrivo le scelte che ho fatto da solo durante il lavoro, con il motivo.

## 1. PWA invece dell'app Swift
- Sul computer dove lavoro **non c'è Xcode** (`xcodebuild -version` → comando non trovato: è un computer Linux nel cloud).
  Come chiesto, ho costruito una **PWA installabile** (app web da aggiungere alla schermata Home), con la stessa grafica e gli stessi dati.
- L'app sta allo stesso indirizzo di prima: **https://giovih.github.io/palestra/**. Così l'icona che hai già sulla Home apre la nuova app
  e **i tuoi dati vengono importati da soli** al primo avvio (allenamenti, cibo, acqua, creatina, peso, diario, foto).
- La versione precedente resta raggiungibile in `palestra/v1/` (Altro → Versione precedente) per sicurezza.
- Il codice Swift scritto prima (`PalestraApp/`) resta nel repository: non l'ho aggiornato perché qui non posso compilarlo.

## 2. Tecnologia
- **Preact + htm** (16 KB, incluso nel progetto in `palestra/lib/preact.js`): componenti come in React, senza passaggi di compilazione.
  I file si modificano e si pubblicano così come sono.
- Dati sul telefono in **IndexedDB** (più capiente e affidabile di localStorage), tutti caricati in memoria all'avvio: l'app è istantanea anche senza rete.
- **Service worker** con cache versionata: l'app si apre anche in palestra senza internet; quando pubblico una versione nuova si aggiorna da sola
  (ma mai durante un allenamento in corso).

## 3. Grafica
- Le **SF Symbols** di Apple non si possono usare sul web (licenza solo per app Apple): ho disegnato un set di icone nello stesso stile
  (griglia 24×24, tratto arrotondato, varianti piene per la barra delle schede). Nessuna emoji in tutta l'app.
- Font: quello di sistema (**SF Pro** su iPhone), **SF Pro Rounded** per i numeri grandi (come l'app Fitness), cifre tabulari.
- Il testo segue la **dimensione del testo di iOS** (Dynamic Type) grazie a `font: -apple-system-body`.
- **Un solo colore di accento: blu** (#3D8BFF scuro / #1A68DC chiaro; i pulsanti pieni usano un blu un po' più profondo, #2170E6, perché il testo bianco si legga bene). I toni delle sedute sono tenui: A ambra, B verde acqua, Gambe rosa, C lavanda, Avambracci sabbia.
- Tema scuro predefinito (sfondo quasi nero, card a livelli di grigio, bordi da 0,5 px); tema chiaro automatico o forzabile in Altro.
- Animazioni con **molle** (curva `linear()` calcolata da una molla reale), feedback aptico: su iPhone il web non può vibrare,
  ma un interruttore nativo nascosto (`<input switch>`, iOS 18+) fa "tic" con il Taptic Engine a ogni serie completata.
- **Tastierino numerico dell'app** al posto di quello di iOS per kg e ripetizioni: tasti grandi, −/+ del passo giusto per l'attrezzo
  (2,5 kg bilanciere e macchine, 1 kg manubri) e il tasto **Avanti** (kg → ripetizioni → "Completa" la serie e fa partire il recupero).

## 4. Allenamento
- I campi delle serie mostrano in **grigio il valore consigliato** dalla doppia progressione; se tocchi la spunta senza scrivere niente
  vengono usati quelli. La colonna "Precedente" mostra l'ultima volta.
- Recupero del timer: la **media dell'intervallo** della scheda arrotondata a 15 s (es. 2-3 min → 2:30), poi −15/+15.
- Superserie: il timer parte solo dopo il secondo esercizio della coppia.
- Lo **schermo resta acceso** durante l'allenamento (Wake Lock), così il timer suona anche senza notifiche.
- Seduta **Avambracci** (wrist curl, reverse wrist curl, hammer curl concentrato, 3 serie ciascuno, 60 s): spenta di default, si attiva
  in Altro scegliendo martedì o giovedì.

## 5. Peso e calorie
- Pesi iniziali inseriti: **56,1 kg** (partenza, alla data di inizio del programma se non c'era già) e **54,7 kg il 23/10/2026**.
- Regole: se in 2 settimane non sali → **+250 kcal**; se il peso scende (anche prima delle 2 settimane) → **+250 kcal**;
  se sali più di 0,7 kg a settimana per più settimane → **−200 kcal ma mai sotto l'obiettivo di partenza (3000 kcal)**:
  così l'app non ti spinge mai a mangiare meno del piano o a dimagrire. Dopo un cambio aspetta 2 settimane di pesate.
- Data di inizio del programma: **12 ottobre 2026** (lunedì della prima settimana in cui hai usato l'app), modificabile.

## 6. Pasti preimpostati
Kcal e proteine sono quelli della tua scheda; carboidrati e grassi li ho stimati dagli ingredienti, controllando che
4×proteine + 4×carboidrati + 9×grassi torni con le calorie (scarto massimo 20 kcal, verificato dai test).

## 7. Progressi, agenda e grafici
- **Fascia obiettivo del peso**: parte dalla prima pesata e sale di +0,25-0,5 kg a settimana. Quando applichi un cambio di calorie
  (+250 o −200) la fascia **riparte dall'ultima pesata di quel giorno**: da lì, con le calorie nuove, si deve salire di nuovo
  al ritmo giusto. Altrimenti dopo un calo iniziale (56,1 → 54,7) resteresti "sotto" per sempre, anche salendo bene.
- **Grafico del peso**: con 0 pesate un invito a pesarsi (mai un errore), con 1 pesata il punto, con 2 o più la linea morbida
  (interpolazione monotona: non inventa picchi che non ci sono) e la fascia obiettivo. Periodo 1M / 3M / 6M / Tutto.
  Toccando o trascinando il dito sul grafico compare il valore di quel giorno con l'obiettivo; funziona anche con le frecce della
  tastiera e VoiceOver legge i valori. L'elenco "Pesate" sotto è la tabella con tutti i numeri.
- **Ritmo a settimana**: retta dei minimi quadrati sulle pesate delle ultime 4 settimane (più stabile di "ultima meno prima").
- **Colori dei grafici controllati** con un validatore di contrasto e daltonismo: blu per calorie e peso, verde acqua
  (#2AA897 scuro / #1D9886 chiaro) per le proteine, grigio neutro per la fascia obiettivo. Il verde acqua delle proteine
  è un po' più scuro di quello della seduta B perché quello chiaro non passava il controllo sul fondo scuro.
  I toni delle sedute restano tenui: non servono a distinguere i dati, c'è sempre la lettera (A, B, G, C, F) o il nome.
  I testi non sono mai colorati con il colore dei dati.
- **Forza stimata** (1RM, formula di Epley) per il grafico degli esercizi: unisce peso e ripetizioni in un solo numero
  che sale sia quando aggiungi ripetizioni sia quando aggiungi peso. Si può vedere anche il carico o le ripetizioni.
  Negli esercizi a corpo libero senza zavorra si vedono le ripetizioni. Le settimane di scarico sono punti vuoti.
- **Serie per muscolo**: conta il muscolo principale di ogni esercizio, settimana per settimana (da lunedì), con una fascia
  indicativa 10-20 serie. La scheda dà la priorità alla parte alta, quindi le gambe restano sotto: è scritto sotto il grafico.
- **Agenda**: per ogni giorno due mini anelli (calorie fuori, proteine dentro, come l'app Fitness), la lettera della seduta fatta,
  il peso se ti sei pesato e un puntino per le note. Da oggi in avanti si vede la seduta in programma (lettera vuota).
  Tocco un giorno e sotto c'è il dettaglio: allenamento (apre la seduta), peso (si modifica), cibo (apre quel giorno in Cibo),
  acqua e creatina, nota. Si cambia mese con le frecce o scorrendo.
- **Diario** ogni 4 settimane (1, 4, 8, 12…): si compila da solo con l'ultimo peso e la serie migliore delle ultime 4 settimane
  di panca, squat e rematore; si può correggere. Se il peso del diario è di oggi e non ti eri pesato, va anche tra le pesate.
- **Foto di progresso**: miniature, "prima e dopo" affiancate e a schermo intero con una linea da trascinare.
  Restano sul telefono e, con l'account, nello spazio privato di Supabase (passo 6).

## 8. Coach e Altro
- **Coach senza account**: in cima ci sono gli **spunti della settimana**, calcolati dall'app senza AI (peso, allenamenti
  fatti, record, esercizi fermi o pronti a salire, calorie e proteine medie, creatina). Funzionano sempre, anche offline.
  Possono dire di mangiare di più, mai di mangiare meno (c'è un test che lo controlla).
- **Chat con l'AI**: la domanda e un riassunto dei dati (allenamenti delle ultime 6 settimane, cibo di 7 giorni, peso,
  diario, note, consigli della progressione) vanno alla funzione `ai` di Supabase, che chiama Anthropic. La chiave
  resta sul server. Nel menu "..." c'è **"Cosa sa il Coach"**: mostra esattamente il testo che viene mandato.
  Le regole per il Coach (età, niente integratori a parte la creatina, niente diete, niente massimali, dolore = fermati)
  stanno nel server, non nell'app. La chat resta salvata (ultimi 60 messaggi). Se la risposta non arriva c'è "Riprova".
- **Altro** è fatto come le Impostazioni di iOS: righe con icone colorate, sotto-pagine che entrano da destra,
  si torna indietro con la freccia o **scorrendo dal bordo sinistro**. Toccare di nuovo "Altro" torna all'inizio.
- **Scheda e calendario**: per ogni giorno si sceglie la seduta; due calendari pronti (lun-mer-ven-sab, lun-mer-ven-dom);
  avviso se manca una seduta o se è doppia. Ogni seduta si modifica: cambiare esercizio, serie, ripetizioni, recuperi,
  superserie, drop set, spostare su/giù, aggiungere o togliere esercizi, ripristinare l'originale.
- **Notifiche**: ogni promemoria ha il suo interruttore e il suo orario; pranzo e merenda nei giorni di palestra si
  spostano da soli (prima/dopo l'allenamento), negli altri giorni usano l'orario scritto. In fondo si vedono i prossimi
  promemoria. Su iPhone le notifiche web funzionano solo con l'app aggiunta alla schermata Home (iOS 16.4+): la pagina lo spiega.
- **Obiettivi**: modificabili con − e +; se metti meno calorie di quelle di partenza della scheda compare un avviso
  (non un blocco: la scelta è tua). Si vedono le kcal che fanno i macro.
- **Backup**: esporta tutto in un file (con o senza foto) e importa sia i backup nuovi sia quelli della versione
  precedente. "Cancella tutti i dati" chiede di scrivere CANCELLA.

## 9. Salvataggio online, notifiche e AI (Supabase)
- **Supabase** (piano gratuito): database Postgres, account, spazio per le foto, funzioni del server, lavori programmati.
  Tutto con semplici richieste HTTP dall'app (nessuna libreria in più sul telefono).
- **Sincronizzazione record per record**: ogni allenamento, pasto, peso, giorno, impostazioni ecc. è un record con
  `updated` (ora della modifica). Vince sempre il più recente; gli id sono unici (uuid o il giorno), quindi niente doppioni;
  le cancellazioni viaggiano come "lapidi". Il server rimanda indietro i record che aveva già più nuovi, così tutti i
  telefoni finiscono uguali. Le novità si scaricano a pagine con un segnalibro, ripartendo 10 secondi prima per non perdere
  scritture arrivate in ritardo.
- **Un telefono nuovo non cancella mai i dati veri**: impostazioni iniziali, pesi di partenza e dati importati dalla vecchia
  app sono "deboli" (valgono meno di qualunque modifica vera); a ogni giro prima si riceve e poi si manda; al primo
  collegamento valgono le impostazioni salvate online.
- **Vecchia app**: se nel progetto c'è la tabella `stato` della versione precedente, al primo collegamento l'app la importa
  (una volta sola, senza doppioni).
- **Foto**: spazio privato `foto`, ogni utente solo nella sua cartella; le miniature si scaricano per prime; una foto
  cancellata su un telefono sparisce anche online e sugli altri telefoni.
- **Notifiche push**: il telefono calcola i promemoria dei prossimi 14 giorni e li manda al server (si aggiornano da soli
  quando cambi orari o segni creatina e acqua). Ogni 5 secondi il database (pg_cron) controlla se ce n'è una pronta e chiama
  la funzione `push` (pg_net), che la invia con lo standard Web Push. Cifratura (RFC 8291) e firma VAPID (RFC 8292) scritte con
  le funzioni crittografiche di Deno, senza librerie esterne; le chiavi VAPID si creano da sole e restano nel database.
  Il recupero ha priorità alta e sostituisce quello precedente (stesso "argomento").
- **AI**: funzione `ai` con l'SDK ufficiale di Anthropic (TypeScript, versione bloccata 1.3.0), modello `claude-opus-5-5`
  con i *fallback* del server attivi (se un controllo di sicurezza rifiuta, la richiesta passa al modello consigliato).
  Stima del cibo con uscita JSON a schema fisso e sforzo `low`; Coach con sforzo `medium`. Le regole del Coach (mai mangiare
  meno, solo creatina, niente massimali, dolore = fermati e parlane con un adulto) stanno nel server. Le emoji vengono tolte
  anche dalle risposte. Limite di 80 richieste al giorno.
- **Sicurezza**: nel codice ci sono solo l'indirizzo del progetto e la chiave pubblica (fatta per stare nelle app);
  la chiave di Anthropic e il segreto delle notifiche stanno solo sul server. Le funzioni verificano da sole l'utente.
- **Provato** con un Supabase locale completo (Postgres con pg_cron e pg_net, GoTrue, PostgREST, Storage, Edge Runtime):
  prove in `supabase/prove/`.

## 10. Rifinitura e pubblicazione
- Ho fatto un giro automatico di tutte le schermate (Oggi, allenamento con tastierino e recupero, Cibo e aggiunta, le quattro
  sezioni di Progressi, Coach, Altro) in tema scuro e chiaro, con dati realistici e con l'app vuota, e ho guardato ogni immagine.
- Contrasto controllato con un programma su ogni schermata: i pulsanti pieni usano un blu un po' più profondo (#2170E6) perché
  il testo bianco arrivi a 4,6:1; nel tema chiaro accento, rosso e lavanda sono leggermente più scuri. Il blu resta quello di prima a colpo d'occhio.
- Aree di tocco più grandi senza cambiare l'aspetto (interruttori, periodi del grafico, "Aggiungi" nei titoli delle sezioni).
- **Schermate di avvio** per tutti gli iPhone recenti, in scuro e chiaro: con una PWA, senza queste, iOS mostra un lampo bianco all'apertura.
- Il service worker nuovo cancella la cache della prima versione del sito (`palestra-v5`) e lascia quella della copia in `/v1/`.
- **Prepara il server** (Altro → Salvataggio online): dal telefono è scomodo copiare file da GitHub, quindi l'app scarica dal sito
  il codice del database e delle funzioni e lo copia con un tocco. Il codice è pubblico (nessun segreto dentro): le chiavi stanno solo su Supabase.
- La versione precedente in `/v1/` aveva emoji e un campo per incollare la chiave dell'AI nel telefono: li ho tolti, così anche lì
  la chiave non sta mai nell'app. Stima e Coach rimandano alla versione nuova.
- Pubblicazione: ho unito il ramo `palestra-app` con `main` (che nel frattempo aveva la chat in `chat/`, rimasta com'era) e l'ho pubblicato
  su GitHub Pages. Le cartelle `supabase/` e `PalestraApp/` sono finite anche sul sito: servono alla guida "Prepara il server".

## 11. Blocco delle app
- Una PWA non può usare Screen Time: nessuna API web lo permette. Non ho inventato soluzioni finte.
- In app c'è la guida con gli strumenti di iOS (Tempo di utilizzo, Comandi, Full immersion), che funzionano davvero e sono gratis.
- Il blocco vero resta nel codice Swift (`PalestraApp/`), che richiede l'account sviluppatore a pagamento per Family Controls.


## 12. Niente Coach e niente stima AI (richiesta)
- L'AI di Anthropic si paga a consumo e non serve: ho tolto la scheda Coach (ora le sezioni sono 4: Oggi, Cibo, Progressi, Altro)
  e la scheda "Foto AI" nell'aggiunta del cibo. Ho eliminato anche la funzione `ai` dal progetto Supabase.
- Il codice resta nel repository (`screens/coach.js`, `data/ai.js`, `supabase/functions/ai/`): se un giorno servisse si rimette in pochi minuti.
- I consigli importanti (calorie, scarico, pesata, diario) restano in Oggi, sezione "Per te".

## 13. Design da scegliere
- In Altro, Design: Sport (predefinito), iOS (lo stile di prima) e cinque design completamente diversi: Neon, Brutale, Vetro, Atleta, Giocoso.
  Ognuno cambia colori, caratteri, forme, barra in basso e animazione d'ingresso delle schermate. Tema e palette valgono solo per Sport e iOS.
- I caratteri (Space Grotesk, JetBrains Mono, Archivo, Plus Jakarta Sans, Bebas Neue, Barlow, Nunito) sono liberi (licenza SIL OFL),
  presi dai pacchetti Fontsource e inclusi nell'app (`palestra/fonts`, 270 KB): funzionano anche senza internet.
- La barra flottante di Sport ora sta più in basso, vicino al bordo dello schermo.

## 14. Ripartenza dopo la pausa (23 novembre 2026)
- **Carichi di partenza**: i carichi di Hevy (panca, rematore, military press manubri, lat machine, curl EZ) sono una seduta "di riferimento"
  del 22/11/2026 (`riferimento: true`). Serve solo come "serie precedente" e per calcolare i suggerimenti: non compare nello storico,
  nel calendario, nei grafici, nelle serie per muscolo né nelle settimane di fila. Il "Lat pulldown" è la "Lat machine presa larga" della scheda.
  Gli altri esercizi sono rimasti vuoti. Si importa una sola volta; se compare ancora una vecchia seduta con "0 ×", si toglie dallo Storico.
- **Ripartenza**: "Inizio programma" = lunedì 23/11/2026, settimana 1 di 8 (una volta sola, segnato nelle impostazioni).
- **Rampa dei carichi** (`rampaRientro` in `core/progression.js`): settimane 1, 2 e 3 dopo la partenza, il peso suggerito è circa il 70%,
  l'85-90% (87,5%) e il 100% del carico di prima della pausa (primo set dell'ultima seduta prima della ripartenza), arrotondato ai passi
  dell'attrezzo (bilanciere 2,5 kg, manubri 1 kg). Dalla settimana 4 torna la progressione normale. È un suggerimento in grigio
  sotto l'esercizio ("Oggi prova 25 kg"): si può sempre cambiare. Senza un carico di prima l'esercizio resta "prima volta".
- **Offline**: l'app era già offline-first (IndexedDB + service worker). Provato con un finto server: allenamento, cibo, acqua e peso fatti senza rete restano sul telefono
  anche chiudendo e riaprendo l'app, e partono da soli appena torna la rete, senza doppioni. Aggiunto un limite di 25 s alle richieste
  (con il segnale debole non restano appese) e il segno "fatto" dei dati importati si scrive solo dopo che i dati sono salvati su disco.

## 15. Notifiche che a volte non arrivano
- Cause trovate nel codice (non posso leggere i registri del server): (1) una notifica veniva segnata "inviata" anche se Apple rispondeva con
  un errore passeggero (429, 5xx, rete), quindi si perdeva; (2) ogni errore passeggero contava verso 20 "errori" dell'iscrizione, che poi
  veniva cancellata per sempre; (3) le notifiche non urgenti (pasti, creatina, acqua, pesata) usavano la priorità "normale", che iPhone può ritardare;
  (4) i promemoria della stessa categoria avevano lo stesso "tag" e potevano sostituirsi in silenzio.
- Correzioni: la funzione `push` riprova (ogni 2 minuti, fino alla scadenza) se l'errore è passeggero e non lo conta come errore dell'iscrizione;
  tutte con priorità alta e limite di 10 s verso Apple. Nell'app: ogni promemoria è una notifica a sé, e quando torni nell'app (o torna la rete)
  si controlla l'iscrizione e si rinnovano i promemoria (al massimo ogni 20 minuti).
- La funzione va **aggiornata a mano su Supabase** (token revocato): Altro, Salvataggio online, Aggiorna il server, "Copia la funzione push".

## 16. Upper C senza dip, Lat machine del 25/11, sostituzioni
- **Upper C**: i dip sono stati tolti dalla scheda (fastidio al petto) e al loro posto c'è la **panca presa stretta, 3 × 8-12**. Cambio fatto una sola volta
  (`schedaCSenzaDip` nelle impostazioni): se un giorno rimetti i dip dall'editor della scheda non vengono più tolti. Se l'Upper C di oggi era già aperto
  e i dip non erano iniziati, sono stati cambiati anche lì. I dip restano nel catalogo degli esercizi.
- **Lat machine del 25/11/2026** (35 × 10, 40 × 8, 40 × 8): è l'ultima volta, quindi la "serie precedente" (più recente dei 50 kg). Non cambia la rampa, che usa i carichi di prima della pausa (50 kg).
  Il 25/11 è segnato come giorno di allenamento nel calendario se non c'era già una seduta vera.
- **Sostituzione di un esercizio** (menu "…" dell'esercizio): vale solo per l'allenamento in corso (l'interruttore "Cambia anche nella scheda" è spento di default).
  Prima i simili (panca piana → panca con manubri; trazioni → lat machine; ecc.), poi gli altri dello stesso gruppo. Lo storico è per nome di esercizio: se hai già fatto
  qualche serie, restano all'esercizio di prima e le altre passano a quello nuovo (non si mescolano). Con i manubri il peso è "per manubrio".
- **Rampa**: per gli esercizi senza storico, nelle prime 3 settimane non c'è nessun suggerimento né nota.

## 17. "Cosa mangio?" e l'idea di colazione (2.15.0)

- **Le idee sono calcolate sul telefono, non da un'AI a pagamento.** Avevi deciso di non pagare l'AI (Coach e Foto AI tolti, funzione `ai` cancellata da Supabase). "Cosa mangio?" usa `core/suggerimenti.js`: ~36 idee (colazione, spuntino/merenda/prima di dormire, pranzo/cena) fatte di alimenti veri del database, con i grammi adattati a quanto ti serve per quel pasto. Funziona gratis, senza internet e senza nessuna chiave.
- **Cosa sa:** l'obiettivo del pasto (dall'obiettivo del giorno, come gli anelli dei pasti), quello che hai già messo in quel pasto e nella giornata (se sei indietro propone di più, mai di meno: minimo uno spuntino da 250 kcal), e gli alimenti mangiati negli ultimi 3 giorni (penalizzati, così non ti ripeti). "Altre idee" non ripropone quelle già viste.
- **Cosa capisce dalla frase:** il pasto ("a cena…"), cosa vuoi ("con il pollo"), cosa no ("senza latte", "non ho il pane", "niente uova"), dolce/salato, veloce, più proteine. È un riconoscimento di parole, non un'AI: per frasi strane risponde comunque con 3 idee del pasto scelto.
- **Aggiungi al diario:** ogni ingrediente diventa una voce con grammi e valori per 100 g, quindi la quantità si può cambiare dopo come per gli altri cibi. Nella descrizione resta "Idea: …", che serve anche a non riproporre la stessa idea nei giorni dopo.
- **Notifica della colazione:** interruttore "Idea per la colazione" (acceso di default). L'idea entra nel promemoria della colazione; se quel promemoria è spento arriva da sola alla stessa ora. Ogni giorno è diversa da quella del giorno prima (rotazione), per oggi salta quelle con alimenti mangiati da poco, e non arriva se la colazione è già segnata. Vale sia per le notifiche dal server sia per l'app iPhone. La stessa idea è la prima proposta in "Cosa mangio?" la mattina.
- **Chiave AI / Keychain:** nell'app non c'è e non c'è mai stata una chiave AI scritta nel codice. Se un giorno si vuole un'AI vera, la chiave va come segreto della funzione su Supabase (lato server, più sicuro del Keychain del telefono, perché dal telefono non si può estrarre), non nell'app.

## 18. AI vera per "Cosa mangio?" con Gemini (2.16.0)

- **Perché Gemini:** ha un piano gratuito. Claude (Anthropic) non ce l'ha. Il Coach e la Foto AI restano tolti: la funzione `ai` ora fa solo le idee per i pasti.
- **Dove sta la chiave:** nel segreto `GEMINI_API_KEY` delle Edge Functions di Supabase. Mai nell'app, mai su git, e non va incollata in chat. Le condizioni di Google per l'API chiedono la maggiore età, quindi la chiave la crea un genitore con il suo account (Altro, Salvataggio online, Prepara il server, punto 6).
- **Cosa arriva a Google:** il pasto, le kcal e le proteine che servono, il totale del giorno, i nomi dei cibi di oggi e degli ultimi 3 giorni, le idee già viste e quello che scrivi nella chat. Niente nome, email o peso. Con il piano gratuito Google può usare queste richieste per migliorare i suoi prodotti: è scritto anche nella pagina di preparazione.
- **Risposta controllata:** Gemini risponde in JSON con uno schema fisso (3 idee, ingredienti con grammi e valori). La funzione toglie le emoji, limita i numeri e i testi, e ha un massimo di 80 richieste al giorno (`ai_conta`). Nell'app ogni ingrediente viene cercato nel database: se i valori sono simili si usano quelli del database (e la voce si collega all'alimento), se no si tengono quelli di Gemini.
- **Modello:** `gemini-flash-latest` (si può cambiare con il segreto `GEMINI_MODEL`). Se non esiste prova `gemini-2.5-flash`.
- **Se l'AI non va** (account non collegato, funzione non creata, chiave mancante, limite raggiunto, internet lento) la chat lo dice in una riga e mostra le idee dell'app, quindi "Cosa mangio?" funziona sempre. Se manca la funzione o la chiave, nella stessa chat non riprova a ogni messaggio.
- La notifica della colazione resta calcolata sul telefono, così arriva anche senza AI.

## 19. Record personali (2.17.0)

- `recordPersonali(sessioni)` in core/progression.js calcola per ogni esercizio: serie col peso piu alto, 1RM stimato migliore (Epley) e, per gli esercizi a corpo libero, il massimo di ripetizioni. Usa tutte le sedute finite, compreso lo storico Hevy (`riferimento-hevy`).
- Un record conta solo se l'esercizio era gia stato fatto prima: la prima volta non e un record.
- Durante l'allenamento, appena spunti una serie che batte un record, compare un avviso (`A.recordSerie`). Il riepilogo finale elenca i record con il tipo (peso, forza, ripetizioni).
- Pagina in Progressi > Allenamenti > "Record personali", con ricerca, raggruppata per muscolo.
- Nessun dato nuovo da salvare: i record si ricalcolano dalle sedute, quindi funzionano offline e sono gia online con le sedute.

## 20. Figura del corpo (2.18.0)

- In Progressi > Allenamenti, sezione "Muscoli allenati": figura davanti e dietro (SVG disegnato a mano, screens/pr-figura.js) sopra le barre delle serie.
- Colore: 5 livelli dello stesso blu (nessuna, 1-4, 5-9, 10-14, 15+ serie). Si usa la stessa navigazione per settimana delle barre.
- Tocchi un muscolo: foglio con gli esercizi della settimana (giorno, kg x ripetizioni) e quelli della scheda per quel muscolo.
- "Indietro" (bordo ambra tratteggiato + riquadro "Da recuperare"): muscolo con almeno 3 serie previste dalla scheda nei giorni gia passati (oggi escluso) e meno della meta fatte. Si confronta con la scheda, non con una regola fissa, perche la scheda ha volutamente meno serie per le gambe.
- Nessun dato nuovo: tutto calcolato dalle sedute.

## 21. Cibo: ricette, pianificazione, lista della spesa, foto del piatto (2.19.0)

- Ricette mie: nuovo tipo di dato `ricetta` {nome, porzioni, ingredienti[{nome, quantita, unita, per100 | kcal/prot/carb/grassi}]}. I calcoli sono in core/ricette.js (testati). Una ricetta si aggiunge come un pasto con le porzioni (fonte 'ricetta', rif = id ricetta). Si trova in Aggiungi cibo > Pasti e nella ricerca.
- Pianificare: nel diario del cibo la freccia a destra va fino a 7 giorni avanti ("Pianifica domani" porta a domani). Quello che aggiungi per un giorno futuro è un normale cibo con `pianificato: true`: quel giorno lo trovi gia nel diario, con l'etichetta "Pianificato" e un tasto per confermare che l'hai mangiato. Conta nelle calorie del giorno come gli altri cibi (scelta semplice: e quello che hai deciso di mangiare).
- Lista della spesa: si calcola dai cibi pianificati da oggi in poi (le ricette si aprono negli ingredienti in proporzione alle porzioni, le voci uguali si sommano). Le spunte sono record `spesa` (uno per voce), quindi si sincronizzano.
- Foto del piatto: la funzione "ai" ha l'azione `stima` (Gemini con l'immagine). Risponde con gli ingredienti e i grammi: prima di salvare puoi cambiare i grammi di ogni ingrediente (i valori si ricalcolano), toglierne uno, o scrivere tutto a mano. Serve aggiornare la funzione "ai" su Supabase (Altro > Salvataggio online > Prepara il server, punto 6).
- Tutto funziona offline tranne la foto (serve internet) e la ricerca in Open Food Facts.

## 22. Widget, Live Activity, Apple Salute: non fattibili con firma gratuita + Sideloadly

- Apple Salute (HealthKit): l'entitlement HealthKit non viene dato ai "personal team" (account Apple gratuito): i profili generati non lo contengono e le chiamate falliscono con "Missing com.apple.developer.healthkit entitlement". Non costruito.
- Widget e Live Activity: servono estensioni dell'app (WidgetKit/ActivityKit) con App ID in piu e un App Group per leggere i dati dell'app; con l'account gratuito gli App Group non sono disponibili, ogni estensione consuma App ID (massimo 10 a settimana) e Sideloadly spesso le toglie o le firma male. Non verificabile senza un iPhone: non costruito.
- Alternative proposte (non ancora costruite): Comandi rapidi di iOS che leggono passi/peso/sonno da Salute e li passano all'app con un link; widget tramite l'app gratuita Scriptable; per il recupero resta la notifica a fine recupero (arriva anche a schermo bloccato).

## 23. Sonno (2.20.0)

- Ore dormite: campo `sonnoOre` nel record `giorno` (la mattina dopo la notte). Si segnano a mano: in Oggi compare "Quanto hai dormito stanotte?" la mattina finche non lo segni; in Progressi > Corpo c'e il grafico degli ultimi 7 giorni con la media e la linea dell'obiettivo.
- Promemoria "A letto tra 30 minuti": impostazioni `notifiche.sonno` {sveglia 06:20, letto 21:30, anticipo 30, soloScuola}. Con "solo scuola" arriva da domenica a giovedi sera.
- Le sere con il promemoria, lo spuntino "Prima di dormire" non puo arrivare dopo l'ora di letto: viene anticipato a 45 minuti prima (scritto sotto la sezione Sonno nelle notifiche).

## 24. Widget nell'app per iPhone (2.21.0) - tentativo

- Target WidgetKit "PalestraWidget" (iOS 17+, piccolo, medio e blocco schermo) aggiunto al progetto Xcode in CI da ios-app/widget/aggiungi-widget.rb (gemma xcodeproj), sorgente in ios-app/widget/PalestraWidget.swift.
- Niente App Group (non c'e con l'account gratuito): l'app manda un riassunto a Supabase (`widget_salva`, tabella `widget`, sezione 5 di setup.sql) e il widget lo legge con `widget_leggi(codice)` usando la chiave pubblica. Il codice da incollare in "Modifica widget" e "P1" + base64url di "url\nchiave\ncodice" (Altro > Widget).
- Il riassunto contiene anche gli allenamenti della settimana: se l'app non si apre per un giorno, il widget mostra comunque l'allenamento giusto e il cibo da zero.
- Non verificato su un iPhone: se Sideloadly toglie l'estensione, il widget non compare ma l'app funziona lo stesso.

## 25. Live Activity del recupero (2.22.0)

- Il widget e arrivato sul telefono con Sideloadly e l'account gratuito, quindi le estensioni funzionano. Le Live Activity non chiedono permessi speciali (solo `NSSupportsLiveActivities` nell'Info.plist dell'app) e senza push Apple si avviano e si fermano dall'app aperta: e proprio il caso del recupero.
- `RecuperoAttivita.swift` (dati in comune, compilato in app e widget), `RecuperoVista.swift` (schermata di blocco e Dynamic Island, nel widget), `RecuperoPlugin.swift` (plugin Capacitor locale "Recupero" con avvia/ferma, registrato da `PalestraViewController`, che prepara.sh mette nello storyboard al posto di CAPBridgeViewController). Il target App passa a iOS 16.2.
- Il conto alla rovescia lo fa iOS (`Text(timerInterval:)`), senza aggiornamenti dall'app. `staleDate` = fine: se il tempo finisce ad app chiusa la vista mostra "Tocca a te"; al ritorno nell'app la Live Activity viene tolta.
- Lato web: `N.attivitaRecupero(st)` in data/nativo.js, chiamato da `collegaRecupero` (data/push.js) a ogni avvio, +15/-15, salta e fine.

## 26. Allenamento flessibile (2.23.0)
- Durante l'allenamento: aggiungi, togli, sposta e sostituisci esercizi; aggiungi o togli serie.
- "Cambia scheda" prima o durante: gli esercizi con serie già fatte restano, poi si aggiungono quelli della nuova scheda.
- "Allenamento libero": parte vuoto (`codice: null`, `libero: true`); alla fine si può salvare come scheda tua (`mia: true`, codice `M...`), salvata nelle impostazioni e quindi sincronizzata.
- Scelta esercizio unica (ricerca, gruppi muscolari, crea nuovo) usata da allenamento e programma.
- Storico, record e progressi lavorano per nome esercizio, quindi contano anche gli allenamenti liberi. Dati già salvati non toccati.

## 27. Superserie spegnibile e pulldown (2.24.0)
- Sul primo esercizio di una superserie c'è l'interruttore "In superserie con ...": spento (`ssNo: true` sulle due voci) gli esercizi si fanno uno alla volta, con il recupero normale. Vale solo per quell'allenamento; la scheda non cambia.
- Aggiunto "Pulldown alla macchina (due maniglie)" (schiena, macchina), proposto tra i simili di trazioni e lat machine.

## 28. Codice a barre più affidabile e voto per la massa (2.25.0)
- Prima ogni errore di Open Food Facts diventava "Sei offline", anche il semplice "prodotto non trovato" (OFF risponde 404).
  Ora: 404 = non trovato; "offline" solo se il telefono è davvero senza rete; altrimenti "Il database non risponde" con Riprova.
- Nell'app iPhone la richiesta passa da CapacitorHttp (dal telefono, senza blocchi CORS del browser interno), con timeout
  e secondo tentativo su it.openfoodfacts.org. Un prodotto già mangiato si trova nel telefono anche senza internet.
- Voto da 1 a 10 "per la massa" nel dettaglio di ogni alimento (core/voto.js): proteine per 100 kcal, calorie utili,
  carboidrati da pasto; meno punti per zuccheri, grassi saturi, sale e cibi molto lavorati (NOVA 4).
  I consigli parlano solo di cosa abbinare, mai di mangiare meno.

## 29. Esercizi a secondi e atlante dei muscoli (2.26.0)
- Quando aggiungi un esercizio (allenamento, programma, crea nuovo) l'app chiede "Ripetizioni o secondi?".
  La scelta si salva sull'esercizio (record `esercizio` con `misura`) e su voce/riga (`misura: 'sec'`; se manca = ripetizioni,
  quindi i dati vecchi restano uguali). Nel campo `reps` della serie ci sono i secondi.
- Esercizi a tempo nel catalogo: Plank, Plank laterale, Hollow hold, Appeso alla sbarra (dead hang).
- Per le serie a secondi: cronometro con 3 secondi di preparazione, anello, suono e vibrazione al traguardo; progressione
  di +5 secondi; niente volume né 1RM, record "massimo N secondi"; storico separato tra ripetizioni e secondi.
- Figura del corpo nuova (core/anatomia.js): 15 muscoli davanti e dietro, colore per serie della settimana.
  Toccandola si apre l'atlante: figura grande, si tocca un muscolo (o un nome) e si vede un'animazione di come si
  accorcia quando lavora, cosa fa, gli esercizi che lo allenano (prima quelli della tua scheda) e cosa hai fatto in settimana.
- Corretto: la scena del trapezio mandava in errore l'atlante (nessun perno); test nuovi su scene e muscoli.

## 30. Animazioni dei muscoli con il manichino (2.27.0)
- Le vecchie animazioni (ossa a bastoncino e muscolo a foglia) erano brutte: sostituite da un manichino disegnato
  (core/manichino.js) che fa davvero l'esercizio, uno per muscolo: curl, pushdown al cavo, curl dei polsi, panca con
  manubri, crunch, iperestensioni, hip thrust, squat, leg curl, calf raise, alzate laterali, piegamenti laterali,
  trazioni, scrollate, alzate posteriori.
- Il manichino ha scheletro con angoli, piedi e mani fermi dove servono (panca, sbarra, gradino) e arti dal contorno
  morbido; il muscolo che lavora si accorcia, si gonfia e si accende di arancione, con un alone quando e contratto.
- Ciclo di 3,6 secondi: Pronto, Si accorcia, Contratto (con piccolo battito), Si allunga. Pulsante Ferma/Muovi;
  con "riduci movimento" attivo parte fermo sulla posizione contratta.
- Tutto in SVG calcolato nel codice, nessuna immagine da scaricare: funziona offline e segue tema chiaro e scuro.

## 31. Calcolatore dei dischi (2.28.0)
- Negli esercizi col bilanciere, sotto le serie, una riga mostra i dischi da mettere per lato per il peso della prossima
  serie (con un piccolo disegno). Toccandola si apre il calcolatore; c'è anche in Altro > Allenamento.
- Il peso scritto è il totale, bilanciere compreso. Si sceglie il bilanciere (20, 15, 10 kg) e quali dischi ci sono
  in palestra (25, 20, 15, 10, 5, 2,5, 1,25): se non si arriva preciso, dice il peso più vicino che si può fare.
- Le scelte si salvano nelle impostazioni (`dischi`), quindi si sincronizzano. Colori dei dischi come quelli olimpici.

## 32. Dodici aggiunte per allenamento, cibo e corpo (2.29.0)
- Allenamento: tasto "Occupato?" sugli esercizi non iniziati (apre gli esercizi simili); festa a schermo (coppa,
  raggi, coriandoli, vibrazione) quando una serie è un nuovo record, al posto del semplice avviso.
- Progressi > Allenamenti: la figura ha due modi, Serie e Recupero (verde recuperato, giallo quasi, rosso stanco;
  48 ore, 72 se 6 serie o più) con quando ogni muscolo torna pronto; sotto le barre un giudizio per muscolo
  (da aumentare, nella fascia 10-20, tante); dal grafico dell'esercizio si apre il calcolo del massimale (1RM) con i
  pesi per 1-12 ripetizioni (anche in Altro).
- Cibo: "Come arrivarci" quando mancano calorie (fino a 3 combinazioni veloci, al massimo circa 900 kcal per volta);
  "Mangio fuori" (bar, supermercato, fast food, distributore, valori indicativi); "Cucina in anticipo" (ricette e
  ingredienti da cuocere dai pasti pianificati dei prossimi 7 giorni); "Quanto spendi" (prezzi scritti a mano, record
  `prezzo`; costo medio al giorno e proteine che costano meno).
- Corpo: previsione del peso al ritmo attuale (tra 1 e 3 mesi, data del traguardo `pesoTraguardo`); se il peso non
  sale consiglia di mangiare di più, mai il contrario; misure del corpo (record `misura`, un giorno per record) con
  grafico; foto con la sagoma: fotocamera nell'app con la foto precedente in trasparenza, griglia e timer.
- Calcoli in core/extra.js con i test (test/extra.test.js).

## 33. Notifica di fine recupero che a volte non arrivava (2.29.1)
- Causa: se il recupero finiva con l'app ancora viva in sottofondo (schermo appena bloccato), l'app chiudeva il timer
  e annullava la notifica proprio quando doveva arrivare. Ora la annulla solo se l'app è davanti agli occhi (ha già suonato).
- La notifica del recupero ha una fila sua (non aspetta la riprogrammazione dei promemoria) e una sola chiamata
  (stesso id = sostituisce la precedente). Quando esci dall'app con il timer in corso viene riconfermata.

## 34. Errore "The database connection is closing" (2.29.2)
- iOS a volte chiude il database interno (IndexedDB) quando l'app va in sottofondo; tornando, l'app usava ancora la
  connessione chiusa e sincronizzazione e salvataggi fallivano. Ora data/idb.js se ne accorge, riapre e riprova.
- Se un salvataggio fallisce lo stesso, i dati tornano in coda e si riprova dopo 1,5 secondi (prima si perdevano
  dal telefono, restando solo in memoria fino alla chiusura dell'app).

## 35. Scheda 3 (2.30.0, 19/12/2026)

- Quattro sedute nuove fisse: L3 Schiena + bicipiti (lun), M3 Petto + spalle + tricipiti (mer), V3 Gambe (ven), S3 Schiena + petto + spalle (sab). Avambracci (F) a casa il giovedì, con le serie già salvate.
- La Scheda 2 (A, B, G, C) resta con `archivio: true`: tiene le tue modifiche, non è in calendario, si può ancora scegliere in "Scegli la seduta" e "Cambia scheda". Lo storico e i record non cambiano.
- Esercizi della Scheda 3 con lo stesso nome del catalogo (così storico e record restano collegati). Nuovo: "Pullover ai cavi (braccia dritte)" (schiena, cavi). "Pull-down con le due maniglie" = "Pulldown alla macchina (due maniglie)", peso caricato sulla macchina (nota fissa durante l'allenamento).
- Passaggio una volta sola (`passaAScheda3`, flag `scheda3`): calendario, avambracci giovedì, nuovo ciclo da lunedì 14/12 (oggi settimana 1, settimana 8 = scarico) senza la rampa del rientro (`senzaRampa`). Un allenamento aperto e non iniziato passa alla seduta nuova di oggi. Non parte su un telefono appena installato prima di ricevere le impostazioni online.
- Progressione: quella di sempre (minimo, +1 ripetizione, al massimo in tutte le serie si sale di peso; settimana 8 metà serie e -10%).

## 36. Consigli giusti, recupero modificabile, unire i dati del sito (2.31.0)

- Peso di riferimento = peso usato nella maggior parte delle serie (a parità il più alto), non quello della prima serie.
  Le serie più leggere (es. 40 × 8 prima di 45 × 10, 45 × 9) non contano per salire o aggiungere ripetizioni.
- Riepilogo: ogni serie con il suo peso ("40 kg × 8, 45 kg × 10, 45 kg × 9").
- Intervallo di ripetizioni: sempre quello dell'esercizio nella sua scheda (`rigaPropria`), anche se ha sostituito un altro
  esercizio. Si sale di peso solo con il massimo dell'intervallo in tutte le serie.
- Manubri: +1 kg per manubrio (il messaggio dice anche +2 kg se non c'è la via di mezzo).
- Recupero: si cambia toccando "recupero" sull'esercizio, dal menu, o dal timer (−15/+15 e tocco sul tempo). Resta salvato
  per l'esercizio (`impostazioni.recuperi`). In Scheda e calendario: recupero uguale per tutti (`recuperoBase`) e quello di
  ogni riga (`recMio`). Ordine: riga cambiata nella scheda > esercizio cambiato in allenamento > uguale per tutti > scheda.
- Esporta dati (file o testo) e Importa dati: unisce senza cancellare; per lo stesso record vince il più recente; allenamenti
  e cibi con la stessa impronta non si duplicano; allenamenti ancora aperti e impostazioni non si portano.
- Dopo ogni ricezione dal server gli allenamenti doppi (stessa impronta, id diversi) restano una volta sola (resta l'id più piccolo).
- Salvataggio online: "Collega il sito o un altro telefono" copia indirizzo e chiave pubblica; incollati nel primo campo si separano da soli.

## 37. Grafica più pulita (2.32.0)

- Allenamento: nome dell'esercizio su tutta la larghezza (il dettaglio tra parentesi più piccolo), sotto una riga sola con serie,
  recupero e "Occupato?". La prossima serie da fare è evidenziata, l'esercizio finito ha una spunta.
- Cibo: prima i pasti, poi acqua e creatina, poi gli strumenti in griglia (`StrumentiCibo`). Gli anelli del pasto solo se c'è cibo.
- Volume della settimana: conta anche le sedute che restano in calendario (`serieInProgramma`); barra piena = fatte, chiara = in programma.
- Anno: un semestre per riga, si nascondono i semestri senza allenamenti (tranne quello di oggi).
- Altro più corto: design, tema e colori in Aspetto (`al-aspetto.js`); avambracci e inizio programma in Scheda e calendario.
- Agenda: sigle SB, PS, G, SP anche nei giorni in programma. Acqua con due decimali (1,25 L).
- Corpo: il consiglio dice "nelle ultime due settimane" (il riquadro del peso usa 4 settimane). Riquadri vuoti bassi.
- Nessun dato salvato cambia formato.

## 38. "Sei offline" anche con internet (2.32.1)

- Ogni errore di rete verso le funzioni (anche solo Gemini lento oltre 25 s) diventava "nessuna connessione". Ora l'app aspetta
  60 s, riprova una volta e dice il motivo vero: senza internet, troppo lenta, funzione mancante, progetto Supabase in pausa.
- Sul server ogni modello ha 20 s, poi si passa al successivo (la funzione `ai` va ripubblicata su Supabase per averlo).

## 39. Piano dell'acqua (2.33.0)

- Problema: nei giorni di riposo non beve, perché manca l'abitudine della palestra. L'obiettivo è diviso in tappe (`core/acqua.js`)
  diverse tra scuola, palestra e riposo. Gli avambracci a casa valgono come riposo.
- Avviso solo se a quell'ora il totale segnato è sotto la tappa; mai più di 500 ml da bere in un colpo.
- Scuola: lunedì-venerdì fuori dalle vacanze (date indicative), correggibile per il singolo giorno (`giorno.scuola`).
- App per iPhone: tasto "Bevuto, segnalo" nella notifica; apre l'app per essere sicuri che il dato venga salvato.
- I vecchi orari fissi restano salvati e tornano spegnendo "Piano a tappe".

## 40. Rientro graduale solo dopo una pausa vera, e si può spegnere (2.34.0)

- Prima la rampa (70%, 85-90%, 100%) partiva nelle prime 3 settimane da "Inizio programma", salvo un segno (`senzaRampa`) uguale a
  quella data: bastava spostare la data per far tornare i pesi ridotti anche senza essersi fermati.
- Ora la pausa si cerca nei giorni di allenamento (almeno 14 giorni vuoti, `trovaRientro`); se un esercizio è già tornato al peso
  di prima la rampa non si usa. Interruttore `rientro` (spento di base) in Scheda e calendario e nel menu dell'allenamento.
- Spento: ultimo peso usato e doppia progressione. Anche da fermi per 3 sedute il peso resta quello: il -10% è solo un consiglio.
- Riepilogo e allenamento usano la stessa "volta prima" (`voltaPrima`) e la prossima seduta in calendario, scarico compreso.
- Gli allenamenti finiti non si toccano; in quello aperto cambiano solo le proposte, non le serie fatte o i numeri scritti.

## 41. Controllo generale (2.34.1)

- Scuola e avambracci: una regola sola per tutta l'app (`giornoDiScuola`, `sedutaInPalestra`). Nelle vacanze lo spuntino non è "a scuola"
  e non arriva l'avviso di andare a letto; il giovedì degli avambracci pranzo e merenda sono quelli di un giorno di riposo.
- Acqua: se sei indietro di più tappe, Oggi dice quanto bere adesso (massimo 500 ml) invece della tappa della mattina.
- Allenamento: un peso scritto più alto di quello proposto (o il primo, senza proposta) vale anche per le serie dopo.
- Coach: legge i consigli solo delle schede in uso, senza doppioni. Peso: con l'ultima pesata di oltre 3 settimane chiede di pesarsi.

## 42. Accesso da un'app appena installata (2.34.2)

- Un'app nuova segna da sola gli allenamenti di settembre-ottobre: al primo accesso quei giorni, più recenti, coprivano online acqua,
  creatina e note vere. Ora al primo collegamento i giorni si uniscono (`unisciGiorno`): vale quello online, di qui solo ciò che manca.

## 43. Scheda 4 (versioni A e B), menu della settimana, come si fa (2.35.0, 26/12/2026)

- Scheda 4: L4, M4, V4, S4 (versione A) e L4B, M4B, S4B (versione B, più prudente per braccia e spalle). Gambe e avambracci sono uguali.
  Si cambia in Scheda e calendario, "Quale scheda": stessi giorni, storico in comune. In calendario c'è la A.
- Nella B si sale di peso dopo 2 sedute di fila al massimo (`conferma: 2` nella riga).
- Passaggio una volta sola (`passaAScheda4`, flag `scheda4`), dopo il primo giro di sincronizzazione per non coprire le modifiche di un
  altro telefono. Scheda 3, Scheda 2 e avambracci di prima restano in archivio con le modifiche; storico, cibi e pesi non si toccano.
- Ciclo nuovo da lunedì 28/12 (settimana 8, 15-21 febbraio, di scarico). Oggi mostra quante ripetizioni lasciare di riserva.
- Pesi di partenza (`PARTENZA`): si usano solo se un esercizio non ha storico.
- "Come si fa" (`core/tecnica.js`): attrezzo, mani, altezza del cavo o della panca, movimento. Sostituisce le note fisse.
- Menu (`core/menu.js`): 12 pasti fissi a scelta, 7 pranzi e 7 cene con il giorno. Valori calcolati dagli ingredienti; la lista della spesa
  somma le quantità. "Metti in programma" riempie i prossimi 7 giorni senza toccare i pasti già pianificati.
- Obiettivi: 3100-3300 kcal, proteine almeno 120 g, carboidrati 430 g, grassi 95 g; se i tuoi erano più alti restano. Ritmo +0,25-0,35 kg a settimana.
- Orari: palestra 14:30, spuntino 10:45, prima di dormire 21:15, solo se erano ancora quelli iniziali.
- Creatina: la 2.35.0 aveva spento il promemoria; la 2.35.1 lo rimette com'era (`riaccendiCreatina`, una volta sola).

## 44. Ordine degli esercizi con i pallini (2.36.0)

- `BLOCCHI` in core/scheda.js: in ogni seduta della Scheda 4 gli esercizi dello stesso blocco hanno lo stesso colore e si possono scambiare;
  un blocco da un esercizio solo ha il lucchetto (squat, curl a martello, tenuta). I blocchi vanno finiti in ordine.
- "Occupato?" propone prima "Fai prima un altro" (solo dello stesso colore e non iniziati), poi le sostituzioni. Cambia solo l'allenamento di oggi.
- Chi sostituisce un esercizio tiene il suo pallino. Schede tue e archivio non hanno pallini.

## 45. Sabato: Scott con un manubrio (2.36.1)

- "Curl alla panca Scott (un braccio)" al posto del bilanciere EZ nella Scheda A, 3 × 8-12, 60 s, partenza 6 kg. Passaggio una volta sola (`scottConManubrio`);
  nell'allenamento aperto cambia solo se non è iniziato.

## 46. −15/+15 del timer solo per quella pausa (2.36.2)

- Prima −15/+15 salvavano il tempo per l'esercizio in tutte le schede (vedi 36): bastava accorciare una pausa per cambiarle tutte.
- Ora cambiano solo la pausa in corso. Toccando il tempo si sceglie tra "Solo questa pausa" e "Salva per questo esercizio".
- Scheda e calendario: "Rimetti i recuperi della scheda" (compare solo se ce ne sono di cambiati), vale anche nell'allenamento aperto.

## 47. Confronti a parità di serie (2.36.3)

- La Scheda 4 ha meno serie in alcuni esercizi: contando le ripetizioni totali l'app diceva "fermo" o "−5 ripetizioni" anche migliorando.
  Ora si confronta lo stesso numero di serie (`diffRip`), e "fermo" non esce se sei migliorato rispetto alla volta prima.
- Una serie con più peso conta come massimo se la forza stimata è almeno uguale (35 × 12, 40 × 7, 35 × 12, 35 × 12: si sale).
- Seduta del 26/12: la Scott con il manubrio passa sotto il suo nome (`aggiustaScott2612`).

## 48. La mia dieta (2.37.0)

- Un foglio solo (`screens/dieta.js`) da Oggi (riga del prossimo pasto) e da Cibo: pasti di oggi in ordine con orari e dosi, settimana con
  "Metti in programma", regole (scambi, peso, recupero). Il + segna il pasto nel diario; se il pranzo o la cena non c'è si sceglie un altro giorno.
- Orari dalle impostazioni, con le regole dei promemoria (`orariPasti`). Sostituisce "Menu della settimana".
- Il PDF non è nell'app: il repository è pubblico.

## 49. Tricipiti sopra la testa con la corda (2.37.1)

- Scheda A, mercoledì e sabato: "Estensione tricipiti sopra la testa" (corda, due mani, 90 s) al posto di un braccio alla volta. Passaggio una volta sola
  (`estensioneConCorda`); continua lo storico che c'era già con quel nome.

## 50. Controllo generale (2.37.2)

- Provati: aggiornamento da 2.34.2, 2.35.0, 2.36.0 e 2.37.0, due settimane di uso con tutte le sedute, tutte le schermate in chiaro e scuro, uso senza internet.
- Corretto: una serie più pesante in mezzo alle altre faceva proporre poche ripetizioni per quella serie (10/7/10/10).
