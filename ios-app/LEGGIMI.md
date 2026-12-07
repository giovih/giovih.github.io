# Palestra come app per iPhone (installazione dal PC Windows)

È la stessa app di prima, dentro un guscio nativo. La differenza importante: le **notifiche sono locali**, programmate sul telefono
(recupero tra le serie, allenamento, pasti, creatina, acqua, pesata). Non passano da un server, quindi arrivano anche senza internet
e con l'app chiusa.

Il file dell'app (`Palestra.ipa`) si costruisce da solo su un Mac del cloud di GitHub (non serve un Mac). Poi lo firmi e lo installi
sull'iPhone dal PC Windows con il tuo Apple ID gratuito.

## Cosa serve (una volta sola)
1. Sull'iPhone: **Modalità sviluppatore** attiva (Impostazioni, Privacy e sicurezza, Modalità sviluppatore). Già fatto.
2. Sul PC Windows, scaricati **dal sito di Apple** (non dal Microsoft Store): **iTunes** (serve per i driver del cavo).
3. Sul PC: **Sideloadly** (sideloadly.io), gratuito.
4. Un **Apple ID** (va bene quello normale, gratuito). Meglio non usare password importanti: Sideloadly può chiedere una password specifica per app
   (si crea su appleid.apple.com, "Password specifiche per app").

## Installare l'app
1. Costruisci il file: su GitHub, scheda **Actions**, "App per iPhone", **Run workflow** (aspetta circa 5 minuti). Aprendo l'esecuzione finita, in fondo, scarica l'artefatto
   **Palestra-ipa** (zip con dentro `Palestra.ipa`; serve il tuo account GitHub). Dopo 1 giorno si cancella da solo.
2. Collega l'iPhone al PC con il cavo, sbloccalo e tocca **Autorizza** quando lo chiede.
3. Apri Sideloadly, trascina dentro `Palestra.ipa`, scrivi il tuo Apple ID e premi **Start**.
4. Sull'iPhone: Impostazioni, Generali, **VPN e gestione dispositivo**, tocca il tuo Apple ID e **Autorizza** l'app.
5. Apri Palestra. Vai in **Altro, Salvataggio online**: scrivi indirizzo e chiave pubblica del progetto Supabase (sono gli stessi di prima),
   poi **Accedi** con la tua email e la password: tutti i dati e le foto arrivano da soli.
6. **Altro, Notifiche, Attiva le notifiche**, poi **Consenti** e prova con "Manda una notifica di prova".

## Ogni 7 giorni
Con l'Apple ID gratuito l'app scade dopo 7 giorni. Basta ripetere il passo 3 (cavo, Sideloadly, Start) **senza cancellare l'app**: i dati restano.
Se per sbaglio la cancelli, accedi di nuovo con l'account: tornano tutti.
(Alternativa: AltStore, che la rinnova da solo quando il PC è acceso e nella stessa rete Wi-Fi.
L'account sviluppatore Apple a pagamento, 99 euro l'anno, toglie il limite dei 7 giorni.)

## Per evitare le notifiche doppie
Se usavi l'app dalla schermata Home (Safari), spegni lì le notifiche: Altro, Notifiche, spegni gli interruttori, oppure toglila dalla Home.

## Aggiornare l'app
Quando c'è una versione nuova si ricostruisce il file (Actions, "App per iPhone", Run workflow) e si reinstalla con Sideloadly sopra la vecchia.

## Come è fatto
- `capacitor.config.json`, `package.json`: guscio Capacitor + plugin notifiche locali.
- `prepara.sh`: copia l'app web, crea il progetto Xcode, mette icona, schermata d'avvio e permessi.
- `.github/workflows/ios.yml`: compila su un Mac del cloud e pubblica il file `.ipa` tra le release.
- `palestra/data/nativo.js`: le notifiche locali (iPhone ne tiene al massimo 64: ne programma 56, le più vicine; si riprogrammano a ogni apertura e a ogni modifica).
