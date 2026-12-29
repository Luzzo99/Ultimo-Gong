# Negozi, pubblicità e server: che cosa devi creare tu

Scritto il 27 dicembre 2026, aggiornato il 29. È l'elenco completo, in ordine, di quello che nessuno può fare al posto tuo: conti, contratti, chiavi, prezzi,
dichiarazioni. Per ogni cosa c'è scritto dove va nel progetto e se è segreta.

**Come stanno le cose oggi.** Il codice è pronto e spento, ed è stato provato solo in finto: gli annunci di prova di Google su un telefono Android simulato, il
negozio finto di Apple su un iPhone simulato, gli altri acquisti con negozi fatti da noi. Con i conti veri mai, e nessuna delle due app è mai stata aperta su un
telefono vero: com'è andata ogni prova è nel [rapporto finale](RAPPORTO-FINALE.md), capitoli 13, 14 e 20. Finché i dati qui sotto mancano, il gioco non mostra
pubblicità e non vende niente.

In ogni momento, dalla cartella del gioco, questo comando dice che cosa manca ancora e in quale file va:

```sh
node tools/ready.mjs
```

I siti cambiano spesso nomi e pulsanti, e i costi qui sotto sono quelli trovati in dicembre 2026: rileggi le regole prima di premere.

## La regola delle chiavi

Ci sono tre tipi di valori.

| Tipo | Esempi | Dove possono stare |
| --- | --- | --- |
| **Pubblici** | nome dell'app, codici AdMob, indirizzo del server, Issuer ID, Key ID | nei file del progetto: si leggono comunque dentro l'app |
| **File che restano sul tuo computer** | `GoogleService-Info.plist`, `google-services.json`, `keystore.properties` | nella cartella giusta, ma git li ignora: non partono con il progetto |
| **Segreti** | la chiave `.p8` di Apple, la chiave JSON di Google, `OWNER_KEY`, la firma di Android e le sue password | mai in un file del progetto, mai in chat, mai in una email |

I segreti del server si danno **solo** così, dal tuo computer, e finiscono direttamente a Cloudflare:

```sh
cd server
npx wrangler secret put NOME --env staging      # per il server di prova
npx wrangler secret put NOME --env=             # per quello vero
```

Il comando chiede il valore e non lo mostra. Se dice che quel server non c'è ancora e propone di crearlo, rispondi di sì. Se è un file, si passa con `<` (gli esempi sono più sotto). Poi il file va in un gestore di password, non
nella cartella dei download.

**Se una chiave finisce per sbaglio in una chat o nel progetto**, non basta cancellarla: va revocata sul sito dov'è nata e rifatta. Con la chiave di
Google si possono rimborsare ordini a nome tuo.

A chi lavora sul codice puoi dare tutti i valori pubblici. Dei segreti basta dire «l'ho messo».

## Passo 1. Decidere, prima di aprire i conti

| Decisione | Perché adesso |
| --- | --- |
| **Persona o società** | Apple e Google mostrano il nome di chi vende. In Europa chi vende e fa pubblicità è di solito un «professionista» (trader): nome, indirizzo o casella postale, telefono ed email diventano pubblici. Una società deve avere un numero D-U-N-S, che può richiedere fino a 30 giorni, e un sito |
| **Il nome dell'app nei sistemi** (bundle id su iPhone, pacchetto su Android), per esempio `it.tuostudio.oath` | Dopo il primo invio **non si cambia più**. Conviene lo stesso per tutti e due |
| **Un dominio tuo** | Serve per privacy, assistenza, `app-ads.txt` e server. La pagina di GitHub non va bene: non ammette la vendita e non può avere `app-ads.txt` nel posto giusto |
| **In quali Paesi vendere** | Dai 14 anni in su il gioco lascia scegliere da soli su annunci e statistiche: è la regola dell'Italia. Altri Paesi chiedono 15 o 16 anni. Finché l'avvocato non ha risposto, conviene scegliere solo l'Italia nella pagina dei Paesi di tutti e due i negozi |
| **I prezzi** | Quelli di oggi sono proposte. La tabella è al passo 9 |
| **Chi legge i testi** | Un avvocato per privacy e condizioni, compresi i giocatori tra 14 e 17 anni e il diritto di recesso, e per i due accordi di Google sulle librerie che stanno dentro l'app per Android (quali sono e dove si leggono: [CREDITS.md](../CREDITS.md)); un commercialista per partita IVA, fatture e anni di conservazione |

Costi del primo anno trovati in dicembre 2026: Apple 99 dollari l'anno, Google 25 dollari una volta, dominio circa 11 dollari, Cloudflare gratis per
provare o 5 dollari al mese. Avvocato e commercialista a parte.

## Passo 2. Aprire i conti

Aprili tutti subito: alcuni fanno aspettare giorni.

1. **Cloudflare** (cloudflare.com). Poi compra o porta lì il dominio. Con i negozi accesi conviene il piano Workers a pagamento.
2. **Apple Developer Program** (developer.apple.com/programs). Poi in App Store Connect, **Business**, con l'account che ha firmato:
   - accetta il **Paid Apps Agreement**. Senza, gli acquisti non funzionano nemmeno durante l'esame;
   - moduli fiscali e IBAN. L'IBAN si scrive solo lì;
   - dichiarazione di professionista per l'Europa (Digital Services Act);
   - chiedi lo **Small Business Program**: la commissione scende al 15%. Non è automatico.
3. **Google Play Console** (play.google.com/console). Profilo pagamenti, dichiarazione di professionista. Un conto personale nuovo deve fare un test chiuso
   con almeno 12 persone per 14 giorni di fila prima di pubblicare: cerca una quindicina di persone già adesso.
4. **AdMob** (admob.google.com). Uno solo per persona.
5. **Firebase** (console.firebase.google.com), che crea anche il progetto **Google Cloud** (console.cloud.google.com). Usa lo stesso account Google di AdMob.

## Passo 3. Il server di prova

Serve per primo perché gli altri siti chiedono i suoi indirizzi. I dettagli sono in [server/README.md](../server/README.md).

```sh
cd server
npm install
npx wrangler login
npm run deploy:staging
```

Wrangler scrive l'indirizzo di prova. Qui sotto `STAGING` è quell'indirizzo e `SERVER` quello vero, che avrà il tuo dominio: per esempio
`https://oath.tuodominio.it`. Il server vero si pubblica al passo 8, ma l'indirizzo si decide adesso.

## Passo 4. Chi sei: `web/src/owner.js`

Un file solo, che riempie le pagine del gioco e quelle della legge. Sono tutti dati pubblici.

| Riga | Che cosa scriverci |
| --- | --- |
| `name`, `address`, `phone`, `email` | gli stessi che hai dato ai negozi |
| `vat` | `P. IVA …` oppure `C.F. …` |
| `site` | dove si gioca con il browser: è il link che riceve un amico sfidato |
| `policy`, `terms`, `support` | `SERVER/privacy`, `SERVER/termini`, `SERVER/supporto` |
| `published` | il giorno in cui le pagine vanno online, per esempio `2027-01-31` |
| `answer` | entro quanti giorni rispondi a chi scrive |
| `notice` | quanti giorni prima avvisi, se un giorno chiudi le parti online |
| `stats` | `2` o `14`: i mesi scelti in Google Analytics al passo 6 |
| `books` | per quanti anni tieni i documenti delle vendite: lo sa il commercialista |
| `checked` | `yes`, **solo** quando un avvocato ha letto i testi. Toglie la scritta «bozza» |

Poi, dalla cartella del gioco: `node tools/make_legal.mjs` e `node tools/make_sw.mjs`. Il primo riempie le pagine in `server/legale/` e dice che cosa manca.

## Passo 5. AdMob

1. **App > Aggiungi app**, due volte: iPhone e Android. Rispondi che non sono ancora nel negozio.
2. In ognuna crea tre **unità pubblicitarie**: **Interstitial**, **Con premio** (premio `Coins`, quantità 120) e **Banner**. Lascia spenta ogni opzione su annunci
   più lunghi o «ad alto coinvolgimento».
3. **Privacy e messaggi**:
   - il messaggio per le **normative europee**, per tutte e due le app, con il pulsante per dire no in vista. Come indirizzo dell'informativa `SERVER/privacy`;
   - il messaggio **IDFA** per iPhone. Senza, iPhone non chiede mai il permesso di tracciamento.
4. **Blocco dei contenuti**: classificazione massima degli annunci non più alta di quella del gioco.
5. `server/legale/app-ads.txt`: copia la riga che AdMob mostra in **App > Visualizza tutte le app > app-ads.txt**, al posto del segnaposto.
6. La verifica dei video si fa al passo 8, quando il server è acceso.

| Valore | Dove va | Segreto |
| --- | --- | --- |
| ID app iPhone, `ca-app-pub-…~…` | `ios/Config/Release.xcconfig`, `OATH_ADMOB_APP` | no |
| Interstitial iPhone, `ca-app-pub-…/…` | stesso file, `OATH_AD_INTER` | no |
| Con premio iPhone | stesso file, `OATH_AD_REWARD` | no |
| Banner iPhone (può restare vuoto) | stesso file, `OATH_AD_BANNER` | no |
| ID app Android | `android/gradle.properties`, `oath.admob.app` | no |
| Interstitial, con premio, banner Android | stesso file, `oath.admob.inter`, `oath.admob.reward`, `oath.admob.banner` (o `no`) | no |
| I due codici **con premio**, separati da una virgola | `server/wrangler.toml`, `ADMOB_UNITS` | no |

Nelle versioni di prova le app usano gli annunci finti di Google: lasciali lì. Toccare i propri annunci veri può far chiudere il conto.

La pubblicità sul **sito** è un'altra cosa (AdSense) e non serve per le app: vedi [PUBBLICITA.md](PUBBLICITA.md).

## Passo 6. Firebase, per le statistiche

1. Nel progetto attiva Google Analytics: fuso orario Roma, valuta euro.
2. Aggiungi le due app con lo stesso nome del passo 1 e scarica i due file.
3. In Google Analytics, **Amministrazione > Conservazione dei dati**: 2 o 14 mesi. Lo stesso numero va in `owner.js`, `stats`.
4. Accetta i termini sul trattamento dei dati.

| File | Dove va | Segreto |
| --- | --- | --- |
| `GoogleService-Info.plist` | `ios/UltimoGong/` | resta sul tuo computer: git lo ignora |
| `google-services.json` | `android/app/` | resta sul tuo computer: git lo ignora |

Senza questi file le app si compilano lo stesso e non raccolgono statistiche. Con i file, partono solo dopo il sì di chi gioca, e mai sotto i 14 anni.

## Passo 7. Apple

1. **developer.apple.com > Identifiers**: registra il bundle id, con **In-App Purchase**. Scrivilo in `ios/Config/App.xcconfig`, `OATH_BUNDLE_ID`, insieme al
   **Team ID** (`DEVELOPMENT_TEAM`, lo trovi in Membership details). Poi `node tools/make_storekit.mjs`.
2. **App Store Connect > App > nuova app**. In **App Information** c'è l'**Apple ID**, un numero.
3. **In-App Purchases**: i 24 prodotti del passo 9. Ognuno vuole nome, descrizione, prezzo e un'immagine per l'esame. **Family Sharing** resta spento.
4. **Users and Access > Integrations > In-App Purchase**: crea la chiave. Il file `.p8` si scarica **una volta sola**. Nella stessa pagina ci sono Issuer ID e Key ID.
5. **App Information > App Store Server Notifications**, versione 2:
   - Production Server URL: `SERVER/n/apple`
   - Sandbox Server URL: `STAGING/n/apple`
6. **Users and Access > Sandbox**: un account di prova, per comprare senza pagare.
7. Se vuoi un filmato nella pagina (**App Previews**, facoltativo): è quello verticale, e come si fa lo dice il passo 8. Per gli iPhone di oggi Apple chiede `OATH-tall-886x1920.mp4`, per quelli grandi con il tasto rotondo `OATH-tall.mp4`: da 15 a 30 secondi, meno di 500 MB.

| Valore | Dove va | Segreto |
| --- | --- | --- |
| Bundle id | `ios/Config/App.xcconfig` e `server/wrangler.toml`, `APPLE_BUNDLE` | no |
| Team ID | `ios/Config/App.xcconfig`, `DEVELOPMENT_TEAM` | no |
| Apple ID dell'app (il numero) | `server/wrangler.toml`, `APPLE_APP_ID` | no |
| Issuer ID, Key ID | `server/wrangler.toml`, `APPLE_ISSUER`, `APPLE_KEY_ID` | no |
| Il file `AuthKey_….p8` | `npx wrangler secret put APPLE_KEY --env staging < AuthKey_….p8`, poi lo stesso con `--env=` | **sì** |

In `wrangler.toml` i valori si scrivono due volte: in alto per il server vero, in fondo per quello di prova.

Serve un **Mac** con Xcode 26.2 o più recente. Da aprile 2027 servono anche il kit di iOS 27 e le schermate per il nuovo formato: se il lancio slitta oltre, ricontrolla.

## Passo 8. Google Play, Google Cloud e il server vero

L'ordine conta: la console lascia creare i prodotti solo dopo aver ricevuto un pacchetto.

**La firma.** In Android Studio, **Build > Generate Signed App Bundle > Create new**. Copia `android/keystore.properties.example` con il nome
`android/keystore.properties` e riempi le quattro righe. File e password sono **segreti**: tienine una copia in un posto sicuro, fuori dal progetto.

**Play Console.**

1. **Crea app**: gioco, gratis, italiano. Il nome del pacchetto è quello del passo 1, già scritto in `android/gradle.properties`, `oath.applicationId`.
2. `cd android && ./gradlew bundleRelease`, poi **Test > Test interno > Crea release** e carica il file `.aab`.
3. **Monetizza > Prodotti una tantum**: i 24 prodotti del passo 9, con un'opzione **Acquista** compatibile con le versioni precedenti.
4. **Impostazioni > Test delle licenze**: i Gmail di chi prova. Chi non è in questo elenco paga davvero, anche nei test.

**Il filmato della pagina**, facoltativo. Lo fanno le macchine gratuite di GitHub, con le immagini e i suoni del gioco e nient'altro: in `.github/workflows/oath-film.yml` cambia il numero di `# giro` e manda il cambiamento al ramo `claude/oath-commerciale`. Dopo circa mezz'ora i file sono in una bozza privata tra le **Releases** del progetto, «OATH, il filmato»: guardali e ascoltali prima di usarli.

Per Google Play serve quello orizzontale, `OATH-wide.mp4` (`OATH-wide-en.mp4` ha le parole in inglese). Si carica su YouTube, pubblico o non in elenco, senza annunci e senza limiti di età, e nella scheda dello Store si scrive il suo indirizzo intero. Le parole sul filmato sono in `tools/film_shots.mjs`. Si può fare anche su un computer proprio: `node tools/film.mjs CARTELLA wide`, oppure `tall` per quello verticale.

**Google Cloud**, nello stesso progetto:

5. Attiva **Google Play Android Developer API** e **Cloud Pub/Sub API**.
6. **IAM > Service Accounts**, due account:
   - *negozio*: crea una chiave JSON. In Play Console, **Utenti e autorizzazioni**, invita il suo indirizzo con i permessi per vedere i dati finanziari e gestire gli ordini, e nessun altro;
   - *avvisi*: nessuna chiave, serve solo il suo indirizzo.
7. **Pub/Sub > Topics**: crea un argomento e dai il ruolo *Pub/Sub Publisher* a `google-play-developer-notifications@system.gserviceaccount.com`.
8. Sull'argomento, una **Subscription** di tipo **Push**: indirizzo `SERVER/n/google`, autenticazione accesa con l'account *avvisi*, **Audience** uguale all'indirizzo, lettera per lettera.
   Un'altra per la prova, con `STAGING/n/google`.
9. Di nuovo in Play Console, **Configurazione della monetizzazione > Notifiche in tempo reale**: il nome dell'argomento, acquisti singoli e annullati compresi. Premi **Invia notifica di prova**.

| Valore | Dove va | Segreto |
| --- | --- | --- |
| Nome del pacchetto | `android/gradle.properties`, `oath.applicationId`, e `server/wrangler.toml`, `GOOGLE_PACKAGE` | no |
| Indirizzo della push | `server/wrangler.toml`, `GOOGLE_PUSH_AUDIENCE` | no |
| Indirizzo dell'account *avvisi* | `server/wrangler.toml`, `GOOGLE_PUSH_EMAIL` | no |
| La chiave JSON del *negozio* | `npx wrangler secret put GOOGLE_KEY --env staging < chiave.json`, poi con `--env=` | **sì** |
| Firma e password di Android | `android/keystore.properties`, solo sul tuo computer | **sì** |

**Il server vero.**

10. Inventa una frase di almeno 32 caratteri, tienila nel gestore di password, e dalla al server: `npx wrangler secret put OWNER_KEY --env=`. Serve per copiare o cancellare i
    dati di chi ti scrive senza avere più il gioco.
11. `npm run deploy`, poi nel pannello di Cloudflare, **Workers & Pages > oath-of-the-ring > Settings > Domains & Routes**, aggiungi il dominio.
12. L'indirizzo nel gioco: `web/src/netcfg.js`, `SERVER`, nella forma `wss://oath.tuodominio.it`. Nello stesso file `ACCOUNTS = true`: senza, il gioco ha le sfide dal vivo ma
    non account, negozio online e acquisti. Prima di accenderlo chiedi di rifare le due immagini delle sale in vendita, in `web/assets/halls`: mostrano ancora i
    pugili di prima ([CREDITS.md](../CREDITS.md)). Poi `node tools/make_sw.mjs`.
13. AdMob, in ognuna delle due unità **con premio**, **Verifica lato server**: `SERVER/ads/ssv`. Premi **Verifica URL**, poi **Usa URL verificato**. Prima del punto 11 risponde di no.

## Passo 9. I prodotti

24 prodotti, gli stessi nei due negozi. L'elenco vero è in `server/config.js`; con il bundle id giusto lo stampa `node tools/make_storekit.mjs --list`, con nome e descrizione.

- Su **Apple** il codice è il bundle id, un punto e il codice della tabella: `it.tuostudio.oath.gems_starter`.
- Su **Google** il codice è quello della tabella, senza niente davanti: `gems_starter`.
- Un codice usato una volta non si può più riusare, nemmeno se lo cancelli.

| Codice | Che cos'è | Prezzo proposto | Apple | Google |
| --- | --- | --- | --- | --- |
| `gems_starter` | 100 gemme | 0,99 € | Consumable | una tantum, si consuma |
| `gems_fighter` | 350 gemme | 2,99 € | Consumable | una tantum, si consuma |
| `gems_pro` | 650 gemme | 4,99 € | Consumable | una tantum, si consuma |
| `gems_champion` | 1.400 gemme | 9,99 € | Consumable | una tantum, si consuma |
| `gems_legend` | 3.000 gemme | 19,99 € | Consumable | una tantum, si consuma |
| `gems_ultimate` | 8.500 gemme | 49,99 € | Consumable | una tantum, si consuma |
| `coins_5` | 5.000 Monete per la carriera | 0,99 € | Consumable | una tantum, si consuma |
| `coins_15` | 15.000 Monete per la carriera | 2,99 € | Consumable | una tantum, si consuma |
| `coins_30` | 30.000 Monete per la carriera | 4,99 € | Consumable | una tantum, si consuma |
| `coins_75` | 75.000 Monete per la carriera | 9,99 € | Consumable | una tantum, si consuma |
| `coins_180` | 180.000 Monete per la carriera | 19,99 € | Consumable | una tantum, si consuma |
| `coins_500` | 500.000 Monete per la carriera | 49,99 € | Consumable | una tantum, si consuma |
| `noads` | Senza pubblicità | 4,99 € | Non-Consumable | una tantum, resta |
| `pk_casa` | Gente di casa, tre pugili | 5,99 € | Non-Consumable | una tantum, resta |
| `pk_pro` | Tre modi di vincere, tre pugili | 14,99 € | Non-Consumable | una tantum, resta |
| `pk_elite` | Prima serata, tre pugili | 24,99 € | Non-Consumable | una tantum, resta |
| `k_complete` | Kit Completo | 19,99 € | Non-Consumable | una tantum, resta |
| `wo_tempesta` | Completo Tempesta | 4,99 € | Non-Consumable | una tantum, resta |
| `wo_corallo` | Completo Corallo nero | 5,99 € | Non-Consumable | una tantum, resta |
| `wo_meridiana` | Completo Meridiana | 7,99 € | Non-Consumable | una tantum, resta |
| `vulcano` | Pugile Vulcano | 6,99 € | Non-Consumable | una tantum, resta |
| `falco` | Pugile Falco | 9,99 € | Non-Consumable | una tantum, resta |
| `nessuno` | Pugile Nessuno | 14,99 € | Non-Consumable | una tantum, resta |
| `diamante` | Pugile Diamante | 19,99 € | Non-Consumable | una tantum, resta |

I sei `coins_…` danno **Monete per la carriera**: è il nome da scrivere nei due negozi, e la descrizione è «Si spendono solo in carriera, non online». Gli identificativi restano quelli, perché i negozi non
li lasciano riusare. Che cosa si compra e dove si spende è in [ECONOMIA.md](ECONOMIA.md).

Su Google non c'è una scelta «si consuma»: ci pensa il server. Nel gioco si vede sempre il prezzo scritto nel negozio; quello in `server/config.js` serve al limite di spesa e deve
essere uguale. Se cambi un prezzo, cambialo in tutti e tre i posti.

### Quanto valgono le gemme in euro

Dove si vendono gemme, sotto ogni prezzo in gemme il gioco scrive quanto vale circa in euro: nella Vetrina, nel negozio della carriera, nella domanda prima di pagare e nella pagina del KO.
La cifra si calcola da sola sul prezzo di `gems_starter`, il pacchetto più piccolo, dove una gemma costa di più: così non è mai più bassa di quello che si spende davvero. Nelle app quel prezzo lo dice il
negozio del telefono, nella sua moneta. Se nel negozio 100 gemme costano 1,29 €, accanto a 10 gemme c'è scritto «circa 0,20 €».

- Se cambi i pacchetti, `gems_starter` deve restare il più piccolo e quello dove una gemma costa di più.
- Se `gems_starter` non è in vendita, o il negozio del telefono non ha ancora risposto, la cifra non compare. Al suo posto non ne compare mai una sbagliata.
- Non compare nemmeno sotto i 14 anni, e quando le vendite sono ferme (`stop.shop`): in questi casi le gemme non si possono comprare.
- Nelle app compare anche in carriera a chi non ha ancora un profilo online. **Nel browser** a lui no: lì il prezzo lo sa solo il profilo, e il gioco da solo non lo crea.

## Passo 10. Le dichiarazioni

Sono **proposte**, scritte guardando che cosa fa il codice. Le confermi tu: una dichiarazione falsa può far togliere l'app. Vanno rifatte se cambia una libreria o si aggiunge una funzione.

### Per Google

Le bozze delle risposte sono in [store/play/risposte.md](../store/play/risposte.md): classificazione dei contenuti, sicurezza dei dati, annunci, pubblico e le altre schede di Play Console. Accanto a ognuna c'è il posto
del codice che la rende vera, e una prova controlla che quel posto dica ancora quella cosa. Lì vicino ci sono anche i testi della pagina, in italiano e in inglese.

### Fascia di età (App Store Connect)

Alle domande che sono uguali si risponde come nella tabella «Classificazione dei contenuti» di quel documento. Solo queste sono di Apple o chiedono una tua scelta:

| Domanda | Risposta proposta |
| --- | --- |
| Violenza realistica | **Da decidere tu.** Apple porta come esempio proprio il combattimento tra persone: «rara» dà 13+, «frequente» dà 18+. Qui si combatte per tutto il gioco, quindi la risposta prudente è «frequente». Giochi simili risultano 13+; se vuoi quella fascia, chiedi prima ad Apple e tieni la risposta scritta |
| Offerte a tempo | **Sì**, ma nessuna con soldi veri. Se vuoi rispondere no va spenta: `"career": { "off": ["offer"] }` nel testo di `server/README.md`, e nessuna offerta in `offers`. In Europa possono alzare la fascia |
| Categoria per bambini | No |

### A quanti anni si può dire di sì da soli

Il gioco lascia rispondere da solo, su annunci e statistiche, a chi dice di avere 14 anni o più: è l'età dell'Italia (Codice privacy, art. 2-quinquies). Il regolamento europeo
(GDPR, art. 8) parte da 16 anni e lascia che ogni paese scenda fino a 13: dove l'età è più alta della nostra, il sì di chi ha 14 o 15 anni non basta. **Da decidere tu, con chi ti segue per la
legge, prima di vendere fuori dall'Italia.** Le strade sono due:

- pubblicare solo in Italia, scegliendo i paesi in App Store Connect e in Play Console. Non c'è niente da cambiare nel gioco;
- alzare a 16 anni l'età sotto la quale non si chiede niente. È una modifica al gioco (la domanda dell'età, i testi, l'informativa) e va chiesta.

### Privacy dell'app (App Store Connect)

Prima di rispondere, in Xcode: **Product > Archive**, poi **Generate Privacy Report**, che somma anche le librerie di Google. Un primo elenco c'è già: ogni volta che costruiscono l'app per iPhone le macchine di
GitHub scrivono, negli avvisi della prova, che cosa dichiara sulla privacy ogni pacchetto finito dentro. Il 29 dicembre la libreria degli annunci di Google dichiarava come collegati a chi gioca la posizione
approssimativa, i dati pubblicitari, l'ID del dispositivo (l'unico per il tracciamento) e l'interazione con il prodotto; come non collegati la diagnostica, le prestazioni e gli errori. Viene dalla versione di prova
dell'app: non sostituisce il rapporto di Xcode.

| Dato | A che serve | Collegato a chi gioca | Tracciamento |
| --- | --- | --- | --- |
| ID utente (il codice del profilo online; arriva anche a Google insieme a un video premiato, per confermarlo, e al negozio, Apple o Google, con ogni acquisto) | far funzionare l'app | sì | no |
| Cronologia degli acquisti | far funzionare l'app; statistiche, solo dopo il sì (che cosa è stato comprato e a che prezzo) | sì | no |
| Contenuti di gioco (Coins, gemme, Monete comprate e portate in carriera, oggetti, allenamenti) | far funzionare l'app | sì | no |
| Interazione con il prodotto (pagine aperte, lezione cominciata e finita, incontri cominciati e finiti, allenamenti finiti, livelli saliti, obiettivi, mosse imparate, Monete, gemme e Coins guadagnati e usati, negozio aperto, offerte viste, acquisti iniziati e come finiscono, video proposti, guardati o chiusi prima, esito di una sfida, a che punto è la carriera, se la pubblicità è stata tolta) | statistiche, solo dopo il sì; pubblicità | sì, per gli annunci | no |
| ID del dispositivo | pubblicità di altri, statistiche | sì | **sì**, se pubblichi il messaggio IDFA |
| Dati pubblicitari | pubblicità di altri | sì | **sì**, come sopra |
| Posizione approssimativa | la ricava Google dall'indirizzo di rete, per gli annunci e, dopo il sì, per le statistiche (**CONTROLLA** su `support.google.com/analytics/answer/11582702`) | sì | come sopra |
| Diagnostica, prestazioni, errori | li raccoglie la libreria degli annunci | no | no |

Il file `ios/UltimoGong/PrivacyInfo.xcprivacy` dice solo quello che raccoglie il nostro codice: le prime quattro righe, e dell'interazione con il prodotto soltanto le statistiche, che non sono collegate a chi gioca.
Se cambia una di quelle righe, cambia anche il file. Quello che raccoglie la libreria degli annunci lo dichiara lei, e il rapporto di Xcode somma tutto.

Se scegli di **non** pubblicare il messaggio IDFA, il tracciamento è «no» in tutte le righe, e in `ios/UltimoGong/PrivacyInfo.xcprivacy` non cambia niente. Se lo pubblichi, controlla con il rapporto
di Xcode se quel file va aggiornato.

### Le altre schede

| Dove | Che cosa | Risposta proposta |
| --- | --- | --- |
| Tutti e due | Informativa sulla privacy | `SERVER/privacy` |
| Tutti e due | Sito dello sviluppatore | il tuo dominio, lo stesso di `app-ads.txt` |
| Google Play Console | Quanta memoria deve avere un telefono per scaricarlo: **Catalogo dei dispositivi > Gestisci le regole di esclusione > RAM** | per ora nessuna regola. Con 2,5 GB, il minimo dell'emulatore, la pagina del gioco ha retto dal titolo a un minuto intero d'incontro, su Android 14, 15 e 16; con 2 GB soltanto non lo sa ancora nessuno. **CONTROLLA** due cose: nel riassunto su GitHub («On an emulator (Android API 34)») la riga «la pagina del gioco tolta dal telefono» deve dire «mai»; e nel test interno, se c'è, un telefono da 2 GB. Se lì il gioco si chiude, qui si tolgono i telefoni sotto i 2.500 MB: Google conta la memoria vera, un po' meno di quella scritta sulla scatola (`support.google.com/googleplay/android-developer/answer/7353455`) |
| App Store Connect | Assistenza | `SERVER/supporto` |
| App Store Connect | Crittografia | solo quella normale di internet: è già scritto nell'app |
| App Store Connect | Note per l'esame | dove sono il negozio, «Ripristina gli acquisti», la cancellazione del profilo e l'interruttore del sangue; che la carriera non richiede acquisti; che il permesso di tracciamento compare dopo il consenso europeo; che il server è acceso |

## Passo 11. Provare, prima di pubblicare

1. **App di prova contro il server di prova.** Compra, annulla, chiudi il gioco a metà di un acquisto e riaprilo, stacca la rete dopo aver pagato, rimborsa, disinstalla e ripristina, guarda un video.
   Su iPhone con l'account Sandbox, su Android con i tester delle licenze.
2. **Una versione che non parla con il negozio** (senza dati nel server) non deve mostrare nessun prezzo in euro, nemmeno accanto alle gemme.
3. **Un acquisto vero**, pochi euro, sul server vero. Poi il rimborso, e guarda che torni indietro. Finché non è stato fatto, nessuno può dire che i pagamenti funzionano.
4. `node tools/ready.mjs` non deve più elencare niente nella prima parte.

**Non hai un telefono Android?** Google ne presta di veri, gratis e senza carta: il gioco ci combatte da solo e scrive come è andato. I passi, uno per uno, sono in [TELEFONI-VERI.md](TELEFONI-VERI.md).
Si può fare già adesso, prima di ogni altra cosa di questo elenco.

**Durante l'esame di Apple** gli acquisti sono di prova ma arrivano al server vero. In `server/wrangler.toml`, in alto, metti `SANDBOX = "1"` e pubblica il server **prima** di mandare l'app;
quando è approvata rimetti `"0"` e pubblica di nuovo.

## Passo 12. Dopo l'uscita

- Collega in AdMob le due app alle loro schede nei negozi. Nei primi giorni gli annunci sono pochi: è normale.
- Guarda i registri del server: che cosa significano le righe è scritto in [server/README.md](../server/README.md).
- Prezzi, premi, eventi e interruttori si cambiano senza ripubblicare: stesso documento, «Cambiare i numeri senza pubblicare». Se qualcosa va storto coi soldi, `stop.shop` ferma le vendite in un minuto; quello che è
  già pagato arriva lo stesso.
- Chi ti scrive ti dà il suo **codice cliente**, che trova in **Privacy e dati**. Da solo non apre niente.
- I rimborsi parziali non sono automatici: compaiono nei registri come `partial refund` e li valuti tu.

## Decisioni che restano tue

- I prezzi, e il Kit Completo a 19,99 € invece di 9,99 € come gli altri kit.
- La fascia di età su App Store (sopra).
- Se pubblicare il messaggio IDFA: più guadagno dagli annunci, una domanda in più e il tracciamento da dichiarare.
- A che età si può dire di sì da soli, e quindi in quali paesi uscire per primi (passo 10).
- **Se si può correggere l'età.** Il gioco la chiede una volta sola: chi tocca «Meno di 14» per sbaglio resta senza video e senza acquisti. Proposta: poterla correggere da «Privacy e dati». È una modifica al gioco e va chiesta.
- **Con che base legale mostrare annunci non personalizzati a chi ha detto no.** Lo dice l'avvocato.
- Quando mostrare l'annuncio dopo un incontro. Oggi compare solo quando chi gioca lascia la pagina del risultato per tornare indietro, e mai prima di un altro incontro.
- L'offerta della settimana, che è solo in Monete e in gemme: ha una scadenza e in Europa può alzare la fascia di età.

## Che cosa è stato provato, e che cosa no

| Provato, con negozi finti | Mai provato |
| --- | --- |
| Il vero codice del server con un'Apple finta (certificati fatti in casa) e una Google finta: pagato, annullato, in attesa, pagina ricaricata, server spento, rimborso, ripristino, profilo cancellato, video confermato subito, tardi o mai, numeri cambiati a distanza | Una transazione firmata davvero da Apple, un token vero di Google, una conferma vera di AdMob |
| Le stesse cose nel browser, toccando i bottoni veri, con un'app finta intorno | Le due app su un telefono vero. Si compilano sulle macchine di GitHub e lì girano su telefoni simulati, con i numeri pubblici di prova: com'è andata è nel [rapporto finale](RAPPORTO-FINALE.md), capitolo 20 |
| Le pagine della legge, la copia e la cancellazione dei dati | Il server con conti e pagamenti su Cloudflare. Là c'è solo un server di prova per le sfide dal vivo |

Si ripete con `node --test tests/ends.test.mjs` e, nel browser, con `node tests/tour.mjs ios` e `node tests/tour.mjs android`. Per guardare con i tuoi occhi il gioco come sarà dentro un'app, senza pagare:
`node tests/stage.mjs ios`, poi apri l'indirizzo che scrive.
