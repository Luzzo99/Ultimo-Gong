# OATH OF THE RING per Android

L'app che mostra il gioco a schermo intero e gli presta quello che ha il telefono: il salvataggio, la vibrazione, il tasto Indietro, la pubblicità, gli acquisti. Il gioco resta in `web/`, uguale per tutti: qui dentro non ce n'è una copia, la prende da sola ogni compilazione. Che cosa si dicono la pagina e l'app è scritto in [docs/PONTE.md](../docs/PONTE.md).

Funziona da Android 7 (API 24). Serve anche un componente web recente (Android System WebView o Chrome, dalla versione 105): se manca, l'app lo dice e porta alla pagina per aggiornarlo.

## Aprirlo e provarlo

1. Installa [Android Studio](https://developer.android.com/studio). Serve una versione che conosca il plugin Android 9.5: se è vecchia, te lo dice lei e si aggiorna.
2. **Open**, e scegli la cartella `android` (questa, non quella del gioco intero).
3. La prima volta aspetta qualche minuto: scarica da sola Gradle, le librerie e Android 17.
4. Collega il telefono con il cavo. Sul telefono: **Impostazioni > Informazioni sul telefono**, sette tocchi su **Numero build**, poi **Opzioni sviluppatore > Debug USB**.
5. Scegli il telefono in alto e premi **Run**.

Dal terminale è lo stesso:

```sh
./gradlew assembleDebug        # l'app di prova: app/build/outputs/apk/debug/app-debug.apk
./gradlew installDebug         # la mette sul telefono collegato
```

L'app di prova mostra **sempre** annunci finti di Google, qualunque cosa tu abbia scritto nelle impostazioni. È giusto così: toccare gli annunci veri della propria app è vietato da AdMob, e può costare la chiusura dell'account.

## Dove va ogni cosa tua

Tre file, tutti in questa cartella. Che cosa creare prima, e in quale ordine, è in [docs/NEGOZI.md](../docs/NEGOZI.md).

### 1. `gradle.properties`

Non contiene segreti: questi valori si leggono dentro ogni app pubblicata.

| Riga | Che cosa scriverci | Dove si trova |
| --- | --- | --- |
| `oath.applicationId` | Il nome del pacchetto, per esempio `it.tuostudio.oath`. Dopo il primo caricamento **non si cambia più** | Lo scegli tu |
| `oath.versionCode` | Un numero intero, uno in più a ogni versione caricata | |
| `oath.versionName` | La versione che si legge nel negozio, per esempio `1.0.0` | |
| `oath.admob.app` | L'ID app di AdMob, quello con la tilde: `ca-app-pub-…~…` | AdMob > App > Impostazioni app |
| `oath.admob.inter` | L'unità **Interstitial**: `ca-app-pub-…/…` | AdMob > App > Unità pubblicitarie |
| `oath.admob.reward` | L'unità **Con premio** (Rewarded) | Come sopra |
| `oath.admob.banner` | L'unità **Banner**, oppure `no` se non lo vuoi | Come sopra |

Su AdMob l'app per Android è diversa da quella per iPhone: ha un ID e tre unità sue. Nell'unità con premio va attivata la **verifica lato server**, con l'indirizzo scritto nel [README del server](../server/README.md).

### 2. `app/google-services.json`

Serve solo per le statistiche. Lo scarichi dalla console di Firebase, dopo aver aggiunto un'app Android con lo stesso nome di pacchetto. Se il file non c'è, l'app si compila lo stesso e non raccoglie niente.

### 3. `keystore.properties`

La firma, cioè la prova che l'app è tua. In Android Studio: **Build > Generate Signed App Bundle > Create new**. Poi copia `keystore.properties.example` con il nome `keystore.properties` e riempi le quattro righe.

Questo file e la chiave non vanno mai in git né in una chat (sono già in `.gitignore`). Tienine una copia in un posto sicuro. Con la **firma dell'app di Google Play**, che è già attiva sulle app nuove, una chiave di caricamento persa si può sostituire chiedendolo a Google.

## Fare il pacchetto per il negozio

```sh
./gradlew bundleRelease        # app/build/outputs/bundle/release/app-release.aab
```

Se manca un identificativo, se ce n'è uno di prova o se il pacchetto si chiama ancora `com.example`, la compilazione si ferma e dice in italiano che cosa correggere. Solo per controllare: `./gradlew checkIds`.

Senza `keystore.properties` il pacchetto esce senza firma, e il negozio non lo accetta.

### La copia accorciata, per aprirla prima degli altri

La versione da negozio non è uguale a quella di prova. Uno strumento di Google (R8) toglie il codice che crede inutile e cambia i nomi di quello che resta. Poi il pacchetto che carichi (`.aab`) non arriva a nessun telefono: il negozio ne tira fuori le app, un pezzo per ogni tipo di telefono. Se in uno dei due passaggi si perde qualcosa che serviva, il gioco si apre qui e non si apre a chi lo scarica. Per accorgersene in tempo c'è una terza copia, accorciata e impacchettata nello stesso modo, ma con gli annunci di prova di Google e la chiave di prova:

```sh
./gradlew assembleDebug        # prima la copia di prova: la chiave deve essere la stessa
bash ci/bundle.sh              # fa il pacchetto e ne tira fuori l'app: app/build/outputs/apk/proof/app-proof.apk
adb install -r app/build/outputs/apk/proof/app-proof.apk   # si mette accanto all'app di prova, non al suo posto
bash ci/bundle.sh size         # dopo bundleRelease: quanto pesa il pacchetto, e quanto ne scarica un telefono
```

L'app la tira fuori il plugin di Android; se un giorno non sapesse più farlo, ci pensa lo strumento di Google che ha dentro (`./gradlew bundletool`). È l'app intera, buona per ogni telefono: dal negozio la stessa arriva a pezzi, solo quelli che servono.

Non è quella da mandare al negozio. Come quella del negozio, però, non si lascia guardare dentro: quando il titolo è sullo schermo scrive la sua versione nel registro del telefono, e da quella riga la prova capisce che è viva.

## Prove

```sh
./gradlew -p buildSrc test     # le regole sugli identificativi
./gradlew testDebugUnitTest    # messaggi tra pagina e app, scelta del salvataggio, ricevute
./gradlew lintDebug            # il controllo di Android
python3 ci/sixteen.py          # dopo aver costruito app e pacchetti: le librerie vanno bene anche su un telefono con pagine di memoria da 16 KB?
```

L'ultima è una regola di Google Play per le app fatte per Android 15 e successivi: dal 1° febbraio 2027 rifiuta gli aggiornamenti che non la rispettano. Il gioco ha una sola libreria di quel tipo, che arriva con quelle di Google, e va bene; si riguarda a ogni costruzione, perché con una loro versione nuova può arrivarne un'altra.

La prova sul telefono apre l'app, aspetta il gioco, controlla WebGL 2, combatte dieci secondi, preme Indietro, gira lo schermo e fa cadere la pagina per vedere se riparte con la carriera giusta. Poi finge altri telefoni, senza che il gioco riparta: uno che scalda e risparmia energia, uno piccolo, un tablet, uno con la tacca, dritto e girato. Di ognuno resta un'immagine, e alla fine lo schermo torna com'era. Sul tablet cambia anche la sola «dimensione dello schermo», prima con il gioco davanti e poi dalle impostazioni: lo schermo ha gli stessi pixel ma altri punti, il componente web da solo non se ne accorge, e l'app deve rimettere la pagina alla misura giusta. Se la pagina cade da sola, la prova si ferma subito e dice che cosa stava facendo, che cosa ne ha scritto il telefono e se l'app l'ha riaperta. **Usala su un emulatore o su un telefono di prova: scrive una carriera finta al posto di quella che c'è.**

```sh
./gradlew assembleDebug assembleDebugAndroidTest
bash ci/emulator.sh game       # con un emulatore acceso: immagini, numeri e registri in out/
bash ci/bundle.sh
bash ci/proof.sh               # subito dopo, sullo stesso emulatore: la copia accorciata, uscita dal pacchetto del negozio
bash ci/phone.sh 36 game       # su Linux: scarica Android 16, accende da solo un emulatore e poi fa le due prove
MEMORY=2048 bash ci/phone.sh 34 game   # Android 14 con poca memoria: solo la prima delle due
bash ci/phone.sh 36 loop       # lo stesso, con la prova per i telefoni di Google (qui sotto)
bash ci/older.sh               # dopo la copia di prova: costruisce anche quella di una versione vecchia
bash ci/phone.sh 36 update     # lo stesso, con la vecchia, una partita e poi la nuova sopra (qui sotto)
```

`ci/proof.sh` apre la copia accorciata da spenta, aspetta che il titolo sia sullo schermo, la manda in sottofondo e la richiama, poi le rovescia addosso una tempesta di tocchi a caso: dita che premono, strisciano e si allargano, tremila eventi in tutto, sempre gli stessi. Se cade, resta vuota, non risponde, non torna davanti o non dice mai la sua versione, si ferma e dice quale delle cinque. Lo guarda fino all'ultima immagine, anche dopo la tempesta.

Se nella tempesta l'app non risponde, prima di darle la colpa la prova guarda che cosa facevano gli altri (`ci/whose.awk`). La scheda grafica dell'emulatore è finta, e a volte si ferma per tutti: se nello stesso momento erano fermi anche i programmi del telefono, dell'app non si può dire né bene né male, e la stessa tempesta si rifà da capo. Di ognuno si guarda da quando ha cominciato ad aspettare un'immagine a quando l'ha avuta: chi si è fermato più di dieci secondi dopo l'app non la scusa. Vale lo stesso per un lavoro del sistema, o delle sue barre, rimasto fermo per quattro secondi o più: a volte il sistema chiude l'app prima che la scheda finta riparta, e di lei non resta scritta nessuna immagine. Se succede ancora, o se manca il tempo, la tabella dice «non giudicata»: non vuol dire superata. Se era ferma solo l'app, o se si è fermata insieme agli altri ma poi non ha più risposto, il difetto è suo. Che cosa stava aspettando in quel momento resta scritto in `out/proof-anr-1.txt`. Se invece il telefono non riparte più, vale quello che è scritto [qui sotto](#su-quali-telefoni-e-che-cosa-resta-fuori).

Su GitHub il lavoro del telefono si ferma dopo 45 minuti. Se alla fine della prima prova ne sono già passati 25, la copia accorciata resta chiusa: su una macchina così lenta il resto potrebbe non bastare. Lo dicono un avviso e una riga nella tabella dei numeri. È tempo che manca, non un difetto: l'altra copia è stata provata lo stesso.

### Su quali telefoni, e che cosa resta fuori

| Telefono finto | Che cosa ci si prova |
| --- | --- |
| Android 16, 4 GB di memoria | Tutta la strada con la copia di prova, poi la copia accorciata uscita dal pacchetto del negozio |
| Android 14, 2,5 GB | La stessa strada, senza la copia accorciata: si vede se il gioco ci sta, se il telefono gli toglie la pagina per fare posto, e se poi torna. Noi chiediamo 2 GB, ma con Android 14 l'emulatore ne dà almeno 2,5 |
| Android 7, 2 GB | Solo l'avviso: il suo componente web è troppo vecchio per il gioco |
| Android 16, 4 GB, con i servizi di Google | [Gli annunci di prova](#gli-annunci-di-prova-di-google) |
| Android 16, 4 GB, altri due | [L'aggiornamento](#laggiornamento-fatto-davvero) e [la prova che gioca da sola](#la-prova-che-gioca-da-sola) |

Restano fuori: i telefoni veri; Android da 8 a 13, il 15 e il 17; un telefono con 2 GB soltanto, e «Android Go», la versione fatta per loro; la copia accorciata su un Android diverso dal 16, o con poca memoria. Delle pagine di memoria da 16 KB si guardano i file, ma nessun telefono che le usa ha aperto il gioco. Che cosa è già girato davvero e che cosa non ancora lo dice [docs/REGISTRO.md](../docs/REGISTRO.md).

**Se a fermarsi non è l'app ma tutto il telefono finto.** Mentre prova il gioco, lo script chiede di continuo un'immagine dello schermo. Se per tre minuti non ne arriva nessuna, guarda a che cosa sta lavorando la scheda grafica finta (`ci/card.sh`) e lo scrive nella tabella. Non è una scusa: è già successo che a fermarla fosse un nostro disegno che non finiva mai. Perciò il risultato è rosso, con la frase «può essere un nostro disegno, guarda i registri». Se c'è ancora tempo la prova si rifà da capo su un altro telefono, una volta sola, per sapere se succede di nuovo: resta rossa anche se lì va tutto bene. Se si ferma anche il secondo, se non si accende, o se il tempo non basta, c'è scritto «è morto il telefono, dell'app non si sa niente». Per la copia accorciata, che viene dopo, il tempo di rifarla non c'è: è rossa con la stessa frase. Ma se prima di quel momento l'app era caduta, o se il telefono dava ancora immagini e ad aspettare era solo la prova, il difetto è dell'app, o della prova, e non si rifà niente.

### I numeri, e quanto valgono

Finiscono in `out/numbers.txt` e, su GitHub, nel riassunto del lavoro:

| Numero | Che cosa dice |
| --- | --- |
| Dal tocco al saluto della pagina | Quanto passa dal tocco sull'icona al titolo sullo schermo, con l'app spenta (copia accorciata) |
| Memoria | Quella dell'app e quella della pagina, che è un processo a parte: sul titolo, dopo dieci secondi d'incontro, alla fine e dopo la tempesta di tocchi. La conta il sistema, senza chiedere niente alla pagina |
| Memoria di questo telefono finto | Quanta ne vede Android, e quanti programmi ha chiuso per fare posto. Dice anche se fra quelli c'era il gioco, e chi non rispondeva più |
| La pagina del gioco tolta dal telefono | «Mai», oppure quante volte, perché, e se è tornata da sola o la prova è finita prima. «Gira in tondo» vuol dire che il telefono la toglie più volte prima ancora che arrivi al titolo: lì il gioco non ci sta |
| Calore e risparmio energetico | Che cosa ha sentito la pagina mentre il telefono fingeva di scaldarsi |
| Tempesta di tocchi | Quanti eventi, in quanti secondi, senza cadute. «Non giudicata»: si era fermata la scheda grafica finta, e quella volta la prova non vale |
| Telefono piccolo, tablet, «dimensione dello schermo» | Se la pagina riempie lo schermo |
| Tacca | Quanto spazio chiede il telefono, quanto ne lascia libero la pagina, che cosa resta scritto sotto |
| La prova | C'è solo se non è arrivata in fondo, e dice perché: si è fermato o chiuso il telefono, qualcosa ha aspettato per sempre, oppure è finito il tempo |
| La scheda grafica finta, in quel momento | C'è solo se il telefono si è fermato: a che cosa stava lavorando chi disegna |
| Prima di questo telefono | C'è solo se un altro si era fermato a metà, e allora il risultato è rosso in ogni caso |

Sono i numeri di un **telefono finto**: un emulatore senza scheda grafica, che disegna con il processore su uno schermo rimpicciolito. Servono solo a confrontare una prova con un'altra. Quanto il gioco scalda, quanta batteria consuma e quanto è fluido lo dice soltanto un telefono vero: chi non ne ha uno se lo fa prestare da Google, gratis ([docs/TELEFONI-VERI.md](../docs/TELEFONI-VERI.md)). Su quell'emulatore mancano anche i servizi di Google: gli acquisti e la chiave che torna dopo una reinstallazione vanno provati a mano, dal test interno. Per gli annunci c'è una prova a parte, [più sotto](#gli-annunci-di-prova-di-google).

Le stesse cose le fa GitHub da solo, a ogni modifica sul ramo di lavoro (`.github/workflows/oath-android.yml`): non usa segreti, non firma per il negozio e non pubblica. I resoconti, le immagini e i registri restano per sette giorni nella pagina del lavoro; le app no, perché il repository è pubblico.

Quando è andato tutto bene su Android 16 e su Android 7, la copia di prova (`OATH-prova-….apk`) finisce in una **bozza** nella pagina *Releases* del repository. Quella con poca memoria non la trattiene: se è rossa parla di telefoni come quello, e sul tuo può andare benissimo. La vede soltanto chi può scrivere nel repository, dopo essere entrato con il suo account: non è una pubblicazione. Ha gli annunci di prova di Google e gli acquisti spenti. Le copie successive si installano sopra la precedente senza perdere la carriera, finché GitHub conserva la chiave di prova; se un giorno il telefono dice che l'app non si può aggiornare, bisogna togliere la vecchia copia, e la carriera di prova si perde.

### Gli annunci di prova di Google

Google tiene degli [annunci per chi costruisce le app](https://developers.google.com/admob/android/next-gen/test-ads): portano la scritta «Test Ad» e nessuno ci guadagna. Una prova a parte li va a cercare su un emulatore che ha i servizi di Google e la rete, come li ha un telefono vero:

```sh
bash ci/phone.sh 36 ads        # su Linux: accende da solo quell'emulatore e guarda gli annunci
```

Alla domanda sull'età risponde da adulto. Poi, con un dito finto sui pulsanti veri del gioco, cerca queste cose, una dopo l'altra:

1. il consenso com'è fuori dall'Europa: annunci permessi, nessun modulo;
2. il video del giorno in **Ricompense**, guardato fino alla fine: il premio arriva una volta sola ed è nel salvataggio;
3. lo stesso video chiuso prima: niente premio, e la pagina lo dice;
4. **Rialzati con un video** dopo un KO: il pugile è in piedi e l'incontro va avanti;
5. l'annuncio fra due pagine, tornando da un incontro;
6. la striscia sotto una pagina ferma, che in un incontro non c'è;
7. il modulo europeo del consenso, e **Scelte sulla pubblicità** che lo riapre.

Di ognuna restano le immagini e una riga nella tabella; alla fine c'è anche un annuncio fotografato in grande, con la scritta che si legge bene. Se una non si vede, la sua riga dice **NON VISTO** e riporta la risposta di Google parola per parola; le altre si provano lo stesso. Lo dice anche quando per il gioco l'annuncio si è aperto, e il premio è arrivato, ma sullo schermo non c'era: davanti nessuna schermata di Google, una schermata vuota, o ancora la pagina di prima. Se invece è il telefono a chiudere la pagina del gioco nel mezzo, perché gli manca memoria, la tabella lo dice e quella cosa si prova una seconda volta. E se è l'emulatore a fermarsi del tutto o a chiudersi da solo, che qualche volta succede, la prova se ne accorge (dal silenzio ci mette sei minuti), scrive che cosa stava facendo, tiene le immagini fatte fino a lì e, se è ancora presto, ricomincia da capo su un altro. Un annuncio non viene mai toccato: per chiuderlo la prova usa il tasto Indietro del telefono e i pulsanti che si chiamano «Chiudi». Il video di prova di Google, però, non si lascia chiudere prima del premio: allora, per il punto 3, la prova gli toglie la pagina, come fa il telefono quando ha bisogno di memoria.

Per vedere il modulo europeo da una macchina che sta in America, la prova dice alla libreria di Google di [fingersi in Europa](https://developers.google.com/admob/ump/android/quick-start). Se poi Google non avesse un modulo per il suo identificativo di prova, la prova fa come se il permesso ci fosse, e lo scrive. Tutte e due le cose si possono fare soltanto nella copia di prova: in quella del negozio non ne resta niente, e la prova controlla anche questo.

Su GitHub è un lavoro a parte: un annuncio può mancare solo per colpa della rete, e in quel caso la copia per il tuo telefono esce lo stesso. Che cosa cambia con gli annunci veri lo dice soltanto il test interno, con il tuo account AdMob.

### L'aggiornamento, fatto davvero

Chi ha già il gioco non deve perdere niente quando lo aggiorna. `ci/older.sh` costruisce l'app com'era il 28 dicembre 2026, la prima data da provare: il suo codice, le sue pagine e la stessa chiave della copia di prova di adesso, senza la quale un telefono rifiuta di mettere l'una sopra l'altra. `ci/update.mjs` la installa su un telefono finto e vuoto e ci gioca premendo da fuori i pulsanti delle sue pagine: un pugile mancino, un incontro vinto, un paio di pantaloncini comprati, il sangue acceso, la domanda sull'età. La manda in sottofondo, legge che cosa ha salvato, ci mette sopra la nuova senza toglierla e la apre dall'icona. Deve essere la stessa persona: il salvataggio è confrontato voce per voce, l'età non va chiesta di nuovo, un altro incontro deve cominciare. La carriera sta in due posti, il file dell'app e la memoria della pagina, e il gioco prende la più avanti delle due: si guarda anche che l'app nuova abbia letto il suo file, perché l'altra memoria, se il telefono ha fatto in tempo a scriverla, nasconderebbe il guasto.

In `out/` restano `aggiornamento.txt` con tutto quello che è stato guardato, `prima.json` e `dopo.json` con i due salvataggi, e due immagini. Quattro cose sono aiutate, per non aspettare ore su un telefono senza scheda grafica: la grafica leggera è scelta prima di cominciare; l'avversario parte senza forze e il nostro non ne perde; se dopo un minuto di tocchi l'ingresso dei pugili non è finito, e se in due minuti nessun pugno fa cadere l'avversario, si va avanti a mano (e c'è scritto).

Le due versioni salvano con la stessa forma e hanno lo stesso numero, 1.0.0 (1): che l'app sia davvero quella nuova lo dicono la data dell'aggiornamento e la versione delle pagine, che stanno dentro il pacchetto. Nel negozio il numero deve salire ogni volta. Quando si vorrà partire da una versione più vicina, basta cambiare il commit scritto in `ci/older.sh`. Il nome del pacchetto è l'unica cosa che la vecchia prende dalla nuova: così la prova resta buona anche quando il gioco avrà il suo. Se a fermarsi è tutto il telefono finto, e non il gioco, c'è scritto. A volte un telefono finto appena acceso prende un'app e non risponde più: gliela si dà di nuovo, fino a tre volte.

### La prova che gioca da sola

La copia di prova, e solo quella, sa giocare da sola quando glielo chiede Firebase Test Lab, il servizio di Google che presta telefoni veri. Ci sono tre prove: un incontro, la sala più pesante, dieci minuti di fila. Mette da parte la carriera di chi gioca su quel telefono, combatte con tocchi veri, scrive una pagina in italiano con sotto gli stessi numeri in JSON, si chiude e rimette tutto a posto. Conta solo le immagini disegnate davvero: le pause, e i momenti in cui il telefono toglie la grafica al gioco, restano fuori e sono scritti a parte. Se il gioco si arrende, la pagina riporta le parole che ha lasciato sullo schermo. Se viene interrotta a metà, la carriera torna alla prima apertura normale. Chi tocca l'icona mentre una prova è in corso, o si sta ancora chiudendo, non vede aprirsi il gioco: in quei secondi leggerebbe la carriera della prova. Basta toccarla di nuovo un momento dopo. Sta tutta in `app/src/debug`: nella copia per il negozio non c'è, e la compilazione su GitHub lo controlla aprendo i pacchetti e cercandola anche nel codice (`ci/loop.sh packages`).

Si può chiamare anche a mano, su un telefono collegato con il cavo e con il gioco chiuso. La pagina finisce nel registro, con `loop |` davanti a ogni riga; dopo `-p` va il pacchetto scritto in `gradle.properties`:

```sh
adb shell am start -a com.google.intent.action.TEST_LOOP -t application/javascript -p com.example.ultimogong --ei scenario 1
adb logcat -s Oath
```

## Play Console, in quest'ordine

L'ordine conta: ogni passo ha bisogno di quello prima. Il primo costa 25 dollari, una volta sola. Prima di pubblicare rileggi le regole nella console, perché cambiano spesso.

1. **Account.** Personale o di un'azienda (per l'azienda servono un numero D-U-N-S e un sito). Google chiede subito se vendi come commerciante: in quel caso nome, indirizzo, telefono ed email si vedono nel negozio. Decidilo prima, con chi ti segue le tasse.
2. **Profilo pagamenti**, collegato all'account. Senza, niente acquisti.
3. **Crea app.** Nome, lingua italiana, tipo Gioco, gratis. Il nome del pacchetto è quello di `oath.applicationId`.
4. **Primo pacchetto nel test interno.** `./gradlew bundleRelease`, poi **Test > Test interno > Crea release**. Va fatto prima dei prodotti: la console li lascia creare solo dopo aver visto un pacchetto che sa vendere.
5. **Prodotti.** **Monetizza > Prodotti una tantum**. L'ID è identico a quello del catalogo del gioco (`server/config.js`), senza niente davanti: `noads`, i pacchetti `gems_…` e `coins_…` (nel nome e nella descrizione i `coins_…` si chiamano **Monete per la carriera**: vedi [ECONOMIA.md](../docs/ECONOMIA.md)). Un ID usato una volta non si può più riusare. Ognuno ha bisogno di un'opzione **Acquista** compatibile con le versioni precedenti. Il prezzo lo decide la console: il gioco mostra sempre quello.
6. **Tester delle licenze.** **Impostazioni > Test delle licenze**, con il Gmail di chi prova. Loro pagano con carte finte. Chi è in un test ma non in questo elenco paga davvero.
7. **Il server.** Account di servizio con i permessi per i dati finanziari e per gli ordini, e l'argomento Pub/Sub per gli avvisi in tempo reale: tutto spiegato nel [README del server](../server/README.md). Finché il server non è acceso il gioco non mostra niente in vendita. Un acquisto che il server non conferma entro tre giorni viene rimborsato da Google.
8. **Prova gli acquisti** dal test interno: compra, annulla, carta rifiutata, carta lenta, rimborso, disinstalla e reinstalla, rete staccata dopo il pagamento.
9. **Contenuti dell'app.** Classificazione, sicurezza dei dati, annunci, pubblico e il resto: le bozze delle risposte sono in [store/play/risposte.md](../store/play/risposte.md), ognuna con il posto del codice che la rende vera. Le confermi tu.
10. **Scheda del negozio.** I testi, in italiano e in inglese, sono in `store/play/it` e `store/play/en`: le righe tra parentesi quadre vanno decise prima di incollarli. Icona: `store/play/img/icon-512.png`. Schermate e immagine in evidenza: `node tools/store_shots.mjs store/play/img`, sulla versione che carichi. Da aprile 2027 può servire anche qualche schermata di un pieghevole: controlla nella console.
11. **AdMob.** Collega l'app alla scheda del negozio, prepara il messaggio per il consenso in **Privacy e messaggi** (Europa e Regno Unito) e pubblica `app-ads.txt` sul sito indicato nella scheda.
12. **Test chiuso.** Con un account personale nuovo servono almeno 12 persone iscritte per 14 giorni di fila: invitane qualcuna in più.
13. **Produzione.** Chiedi l'accesso, poi pubblica. La prima volta l'app esce subito per tutti, nei paesi che scegli: pubblicare un po' alla volta (10%, 50%, tutti) si può solo dagli aggiornamenti in poi. **CONTROLLA** su `support.google.com/googleplay/android-developer/answer/6346149`.

## Com'è fatto

| File | Che cosa fa |
| --- | --- |
| `MainActivity.kt` | L'unica schermata: vita dell'app, tasto Indietro, chi risponde a ogni messaggio |
| `Page.kt`, `Host.kt` | La pagina del gioco, i suoi file, quello che trova quando parte, la sua misura quando cambia la densità dello schermo |
| `Envelope.kt`, `Router.kt` | I messaggi di PONTE.md |
| `SaveStore.kt`, `Keep.kt` | La carriera, e la chiave del profilo online che resta dopo una reinstallazione |
| `Consent.kt`, `Ads.kt` | Il consenso, poi la pubblicità |
| `Store.kt` | Gli acquisti: qui si paga e basta, a consegnare è il server |
| `Heat.kt` | Quanto scalda il telefono e se risparmia energia (da Android 10): lo dice alla pagina, che così può alleggerire la grafica prima che il telefono rallenti. Non lo sa nessun altro |
| `Edges.kt`, `Notice.kt`, `Sound.kt`, `Haptics.kt`, `Outside.kt`, `Stats.kt` | Bordi dello schermo, avvisi, musica delle altre app, vibrazione, condivisione, statistiche |
| `buildSrc/` | Le regole che fermano una versione da negozio con gli identificativi sbagliati |
| `app/src/debug/` | La prova che gioca da sola, solo nella copia di prova: `Loop.kt` la guida, `Aside.kt` mette da parte la carriera, `Sheet.kt` scrive la pagina, `assets/loop.js` sta nella pagina del gioco e dice dove vanno i pollici |
| `ci/` | Le prove, quasi tutte su un telefono: `emulator.sh` l'app di prova, `bundle.sh` apre il pacchetto del negozio, `sixteen.py` guarda le librerie, `proof.sh` prova la copia accorciata (con `whose.awk`, che dice di chi è la colpa se nella tempesta non risponde), `card.sh` guarda che cosa fa la scheda grafica finta quando si ferma tutto, `loop.sh` la prova che gioca da sola, `give.sh` mette l'app sul telefono e, se lui non risponde, ci riprova, `older.sh` e `update.mjs` l'aggiornamento (`page.mjs` preme i pulsanti delle pagine da fuori); `phone.sh` accende un emulatore e le chiama |

Il sangue parte spento, come nell'app per iPhone: si accende dalle impostazioni del gioco.

Le icone si rifanno con `tools/icons.mjs` e `tools/build_icons.py`, da `tools/icon.html`.
