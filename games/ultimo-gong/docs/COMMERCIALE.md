# OATH OF THE RING · fase commerciale

Verifica del progetto, piano di lavoro e lista di quello che può creare soltanto il proprietario.
Verifica fatta il 27 dicembre 2026 sul codice del commit `c0be46d`. Dove una regola dei negozi è stata letta sulla pagina
ufficiale c'è **[U]**; dove è stata letta solo negli estratti di una ricerca c'è **[R]** e va riletta prima del lancio.

Regola di questa fase: **niente viene pubblicato e nessun acquisto vero viene fatto senza il permesso del proprietario**,
nemmeno sul sito che è già online.

---

## 0. A che punto siamo

I capitoli da 1 a 5 raccontano com'era il progetto **prima** di cominciare. Questo dice com'è adesso, nel ramo `claude/ultimo-gong-2.0`. Sul sito non c'è ancora niente di questo.

| Parte | Adesso |
| --- | --- |
| Carriera | 81 incontri invece di 62, 62 pugili di 42 paesi invece di 48, 10 sfidanti facoltativi, un ultimo atto di nove incontri, il libro della carriera, le stagioni. Vedi [fase 8](FASE-8.md) |
| Mosse | 17 speciali e 9 finali invece di 6 e 5. Quelle nuove si imparano in carriera; 5 speciali e 2 finali «maestro» si comprano oppure si vincono in un incontro preciso. Vedi [FightFlow](FIGHTFLOW.md) |
| Negozio | 132 articoli, prezzi configurabili a distanza, 24 prodotti in euro pronti da creare nei due negozi. Spento |
| Server | Verifica le ricevute di Apple e Google, riceve i rimborsi, conferma i video premiati, cancella e copia i dati. Non è ospitato da nessuna parte |
| App iPhone | Annunci, consenso, acquisti e statistiche scritti e compilati con le librerie vere di Google, in una macchina di GitHub |
| App Android | Come sopra. Nel telefono simulato (Android 16) si apre, si gioca, si gira, e riparte da sola con la carriera se il sistema la chiude; su Android 7 dice di aggiornare il componente che manca |
| Pagine legali | Informativa, condizioni, aiuto e cancellazione in italiano e inglese. **Bozze**: le deve leggere un avvocato |

**Mai provati, perché servono gli account del proprietario:** annunci veri, consenso vero di Google, acquisti veri o di prova dei negozi, Firebase, il server su internet.
**Mai provati, perché serve un telefono:** velocità, calore, suono, dita vere, tagli dello schermo.

Tutti gli otto problemi del capitolo 3 sono corretti. La revisione di pagamenti e app ne ha poi trovati altri, corretti anche quelli; i più seri:

- su iPhone un acquisto ripristinato ha un numero nuovo, e il server lo prendeva per un pagamento nuovo: gemme gratis a ogni «Ripristina»;
- un pagamento approvato da un genitore dopo la cancellazione del profilo era perso;
- chi aveva pagato «Senza pubblicità» la rivedeva dopo aver reinstallato il gioco;
- una risposta strana del server contava come «consegnato», e la ricevuta veniva buttata.

### Decisioni che restano al proprietario

1. **A che età si può dare il consenso da soli.** In Italia a 14 anni, in altri paesi a 15 o 16. O si pubblica all'inizio solo in Italia, o si alza l'età a 16 nel gioco.
2. **Correggere l'età.** Oggi si chiede una volta sola: chi tocca «Meno di 14» per sbaglio non può più comprare. Proposta: poterla correggere da «Privacy e dati».
3. **Con che base legale si mostrano annunci non personalizzati a chi ha detto no.** Lo dice un avvocato.
4. **Quando mostrare l'annuncio dopo un incontro.** Oggi compare tornando alla palestra, dopo il tocco sul pulsante.

---

## 1. Che cosa c'era già

| Parte | Stato |
| --- | --- |
| Motore | JavaScript a moduli e three.js r187, senza framework e senza passaggi di compilazione. 13 MB in tutto. Non va cambiato |
| Gioco | 48 pugili, 62 incontri per vincere tutto (71 con le sfide), 11 allenamenti, 6 mosse speciali, 5 finali, creazione del pugile, equipaggiamento, giocabile senza rete |
| Prove automatiche | 609 su 609 riuscite, in un minuto e mezzo |
| iPhone | Guscio nativo in Swift (`ios/`), **mai compilato in Xcode** |
| Android | **Non esiste** |
| Pubblicità | Regole pronte in `web/src/ads.js`: niente nei primi 2 incontri, almeno 3 minuti tra una e l'altra, mai durante la ripresa. Dopo un KO subito, a ring fermo, si può scegliere di guardare un video per rialzarsi. Oggi conosce solo AdSense, la rete per i siti |
| Negozio | 103 articoli, Coins, gemme, offerte a tempo, obiettivi, ripristino, rimborsi. Pronto e **spento** |
| Server | Scritto e provato (account, conti, ordini, contratto con i pagamenti). **Non ospitato da nessuna parte** |
| «Togli la pubblicità» | 4,99 €, pronto e spento |

## 2. Che cosa mancava

| Richiesta | Manca |
| --- | --- |
| Carriera più lunga, più avversari | Un nuovo atto dopo il titolo di «campione dei campioni», altri pugili nelle zone che oggi si superano in fretta |
| Mosse da sbloccare e da comprare | Mosse nuove, la scelta di quale usare quando due hanno lo stesso comando, l'uso in carriera di quelle comprate |
| AdMob | Le librerie di Google nelle due app, il consenso europeo, la conferma del video premiato fatta da Google al server |
| Acquisti | StoreKit 2 su iPhone, Play Billing su Android, i due verificatori sul server, gli avvisi di rimborso dei negozi |
| Firebase Analytics | Tutto: elenco degli eventi, consenso, librerie |
| Prezzi configurabili | Ci sono sul server. Manca poterli cambiare senza rimettere in linea il programma e la lista di che cosa si vende in euro |
| Eventi e offerte | Ci sono obiettivi e offerte. Manca un indirizzo di configurazione che l'app legga all'avvio |
| GDPR e regole dei negozi | Cancellazione dell'account dentro l'app, copia dei propri dati, informativa, scelte sulla privacy |

## 3. Problemi trovati, dal più grave

1. **App iPhone: la carriera può tornare indietro.** Se la pagina si ricarica dentro l'app, rilegge il salvataggio di quando
   l'app è stata aperta e poi scrive sopra a quello nuovo. Riguarda solo l'app, mai uscita: il sito non ha questo difetto.
   Va corretto prima di tutto.
2. **Un pagamento vero senza ordine corrispondente viene rifiutato, e il telefono butta la ricevuta.** Succederebbe con i codici
   promozionali e con gli acquisti approvati in ritardo da un genitore.
3. **I rimborsi non arrivano al server**: manca l'indirizzo a cui Apple e Google li comunicano.
4. **Chi disinstalla perde l'account**, perché la chiave sta solo nella memoria del browser.
5. **Il video premiato è pagato sulla parola del telefono**: serve la conferma firmata da Google.
6. **L'annuncio parte anche toccando «Rivincita» e «Combatti»**: Google Play lo considera inaspettato **[R]**. Va mostrato solo quando
   si torna alla palestra, mai dopo una cintura o l'apertura di una zona.
7. **I premi della carriera hanno il simbolo dell'euro.** Accanto a prezzi veri possono sembrare denaro vero. Diventano «punti borsa».
8. **Le stanze delle sfide tra amici non hanno un limite**: si possono provare i codici a caso.

## 4. Compatibilità

| | Minimo | Da sapere |
| --- | --- | --- |
| iPhone e iPad | iOS 17 | Per caricare un'app oggi serve Xcode 26, da aprile 2027 l'SDK di iOS 27 **[U]** |
| Android | 7.0 (API 24), con Android System WebView 105 o più recente | Obbligatorio puntare ad Android 16 (API 36) **[U]**, da agosto 2027 al 17 **[U]** |
| Età | Pugilato con sangue leggero | Su Apple 13+ se la violenza è «poco frequente», 18+ se «frequente» **[U]**. Nell'app il sangue parte spento |
| Regola Apple 4.2 | — | Apple rifiuta i «siti impacchettati». Qui tutto è dentro l'app, funziona senza rete e usa acquisti e vibrazione nativi: è la risposta giusta, non una garanzia |

Non provato: un telefono Android vero e un iPhone vero.

## 5. Che cosa si installa

Le librerie vanno solo nelle due app native. Il gioco e il server restano senza dipendenze.

| Dove | Libreria | Versione vista |
| --- | --- | --- |
| iPhone | GoogleMobileAds, UserMessagingPlatform | 13.13.0 · 3.1.0 |
| iPhone | FirebaseAnalyticsCore | 13.3.0 |
| iPhone | StoreKit 2 | già nel sistema |
| Android | ads-mobile-sdk, user-messaging-platform | 1.7.0 · 4.0.0 |
| Android | billing-ktx | 9.2.1 |
| Android | firebase-analytics (BoM) | 35.3.0 |
| Android | androidx webkit, activity, core | 1.18.0 · 1.13.1 · 1.20.0 |

RevenueCat è stato valutato e scartato: gratuito fino a 2.500 $ al mese e poi l'1%, ma il conto di gemme e Coins resterebbe comunque sul nostro
server. Capacitor è stato scartato: sostituirebbe un guscio che c'è già.

## 6. Quanto costa

| Voce | Costo |
| --- | --- |
| Apple Developer Program | 99 $ l'anno **[U]** |
| Google Play Console | 25 $ una volta **[R]** |
| Dominio (serve per `app-ads.txt`, informativa e assistenza) | circa 10 € l'anno |
| Cloudflare, il server | 0; 5 $ al mese quando si superano i limiti gratuiti **[U]** |
| Firebase Analytics, AdMob, avvisi di Google | 0 |
| Compilare le app | 0 finché il repository è pubblico |
| **Primo anno** | **circa 135 $, o 195 $ con il piano a pagamento del server** |
| Commercialista | da chiedere |

I negozi trattengono il 15% sotto il primo milione di dollari: Apple su richiesta (Small Business Program) **[U]**, Google in Europa 10% più 5% **[U]**.
Di un acquisto da 4,99 € in Italia restano circa **3,48 €** dopo IVA e negozio, prima delle tasse del proprietario.

**Pubblicità: una stima, non una promessa.** Non esistono dati pubblici affidabili per l'Italia. Con 1.000 giocatori al giorno,
un annuncio e 0,6 video a testa, il conto prudente è circa 230 € al mese. Con 100 giocatori al giorno servono circa tre mesi per raggiungere i 70 € minimi del primo pagamento.

## 7. Il piano

| Fase | Contenuto | Serve il proprietario? | Stato |
| --- | --- | --- | --- |
| C1 | Carriera più lunga: 14 pugili nuovi, difese del titolo, le Leggende, stagioni senza fine | No | Fatta |
| C2 | Mosse: 6 speciali e 2 finali insegnate dalla carriera, 5 mosse «maestro» e 2 finali che si comprano o si vincono | No | Fatta |
| C3 | Ponte tra gioco e app, pubblicità AdMob, consenso, acquisti, statistiche | Solo per gli identificativi veri | Fatta, senza identificativi veri |
| C4 | Server: Apple, Google, conferma dei video, avvisi di rimborso, configurazione a distanza, cancellazione dell'account | Solo per le chiavi | Fatta, da accendere |
| C5 | App iPhone e app Android compilate e provate nei simulatori | No | Android fatta; iPhone: si compila, manca l'ultima prova verde |
| C6 | Prove con account di prova dei negozi, poi test chiuso | **Sì** | Aspetta gli account |
| C7 | Pubblicazione | **Sì, con un permesso esplicito** | Aspetta il permesso |

### Le regole che non si toccano

- La carriera si finisce senza comprare niente. Ogni mossa in vendita si impara anche vincendo un incontro preciso.
- Le mosse comprate valgono in carriera e negli incontri liberi. **Mai contro altre persone.**
- Una mossa «maestro» colpisce più forte ma costa più grinta e lascia scoperti più a lungo. La differenza sulle vittorie va misurata e tenuta entro 3 punti su 100.
- Nessun annuncio durante la ripresa, all'angolo, in allenamento, prima di un incontro, dopo una cintura.
- I video premiati partono solo se il giocatore lo chiede. Uno solo si può chiedere a incontro aperto: quello per rialzarsi dopo un KO, a ring fermo, una volta per incontro.
- Nessun premio a caso a pagamento. Il prezzo in gemme mostra anche quanto vale in euro.
- Sotto i 14 anni: niente pubblicità, niente statistiche, niente acquisti in denaro.

## 8. Che cosa deve creare il proprietario

Niente di questo può essere inventato. Le chiavi segrete **non vanno mai scritte in chat né nel repository**, che è pubblico.

| # | Che cosa | Dove | Che cosa serve al progetto | È segreto? |
| --- | --- | --- | --- | --- |
| 1 | Decidere **persona o società**. Come venditore, indirizzo, telefono ed email diventano pubblici in Europa | — | nome, email e indirizzo da mostrare | No |
| 2 | Un dominio | qualunque registrar | l'indirizzo | No |
| 3 | Il nome definitivo dell'app, non modificabile dopo la prima uscita (forma `it.nomestudio.oathofthering`) | — | il nome | No |
| 4 | Account Apple Developer, accordo per le app a pagamento, dati fiscali e bancari, dichiarazione di venditore | developer.apple.com | Team ID, Apple ID dell'app | No |
| 5 | Chiave per gli acquisti Apple (`.p8`) | App Store Connect → Utenti e accessi → Integrazioni | Key ID, Issuer ID; il file va caricato sul server | **Sì, il file** |
| 6 | Account Google Play Console e profilo pagamenti | play.google.com/console | — | No |
| 7 | Progetto Google Cloud con account di servizio invitato in Play Console | console.cloud.google.com | email dell'account; la chiave JSON va caricata sul server | **Sì, la chiave** |
| 8 | Account AdMob: due app e due unità per ciascuna (interstitial e premio), più un banner se lo si vuole | admob.google.com | gli identificativi `ca-app-pub-…` | No |
| 9 | Progetto Firebase con Google Analytics e due app | console.firebase.google.com | `GoogleService-Info.plist`, `google-services.json` | No, ma restano fuori dal repository |
| 10 | Account Cloudflare | cloudflare.com | un token di accesso, inserito nel modulo sicuro | **Sì** |
| 11 | Un commercialista (partita IVA, INPS, fatture ad Apple e Google) e una rilettura legale di informativa e condizioni | — | — | — |

Un account **personale** di Google Play deve prima fare una prova chiusa con almeno 12 persone per 14 giorni di fila **[R]**. Conviene prepararla presto.

`node tools/ready.mjs` dice in ogni momento che cosa manca ancora per una versione da mettere nei negozi.
