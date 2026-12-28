# Bozze delle risposte per Play Console

**Bozza: la conferma chi pubblica.** Sono risposte preparate guardando che cosa fa il codice, non dichiarazioni. Una dichiarazione falsa può far togliere l'app: rileggile il giorno in cui carichi, sulla versione che carichi, e
rifalle se si aggiunge una libreria o si accende una parte. Accanto a ogni risposta c'è il posto dove si vede; `node --test tests/store.test.mjs` controlla che quel posto esista ancora e dica quella cosa.

Le domande sono scritte a memoria: le pagine di Google da qui non si aprono. **CONTROLLA** il testo vero nel questionario e su `support.google.com/googleplay/android-developer/answer/9859655` (classificazione) e
`…/answer/10787469` (sicurezza dei dati). Quello che dichiarano le librerie degli annunci lo dice Google su `developers.google.com/admob/android/privacy/play-data-disclosure`.

## Prima di tutto: quale versione carichi

Le risposte cambiano con quello che è acceso. Oggi nel progetto:

| Parte | Com'è oggi | Dove si vede |
| --- | --- | --- |
| Sfide dal vivo | spente: non c'è l'indirizzo del server | `web/src/netcfg.js`: `SERVER = ''` |
| Profilo online, Vetrina e acquisti con soldi veri | spenti | `web/src/netcfg.js`: `ACCOUNTS = false` |
| Pubblicità | nel codice c'è; mancano i numeri di AdMob, e senza quelli una versione per il negozio non si costruisce: quella che carichi avrà gli annunci | `android/app/build.gradle.kts`: `if (name == "preReleaseBuild") dependsOn(checkIds)` |
| Statistiche | ci sono solo se l'app è fatta con il file di Firebase, e partono spente | `android/app/src/main/kotlin/oath/ring/Stats.kt`: `off until the player says yes` |

## 1. Classificazione dei contenuti (questionario IARC)

| Domanda | Bozza | Dove si vede |
| --- | --- | --- |
| Categoria | Gioco | `android/app/src/main/AndroidManifest.xml`: `android:appCategory="game"` |
| Violenza | **Sì**: due pugili con l'aspetto di persone vere si colpiscono a mani coperte dai guantoni, in uno sport con le sue regole. Niente armi, nessuno muore. Quando uno è al tappeto c'è il conteggio e nessuno può colpirlo. In questo gioco non si vede un arbitro: non scrivere che c'è | `web/src/sim.js`: `if (this.phase !== 'fight') return;` |
| Violenza insistita | **Da dire**: i colpi finali hanno una ripresa più vicina e rallentata, e sul viso restano rossori, lividi e gonfiori anche con il sangue spento | `web/src/skin.js`: `Bruise, blood or redness on the face` |
| Sangue | **Sì, si può accendere.** Nelle app parte spento; chi vuole lo accende dalle impostazioni. Rispondi che c'è | `android/app/src/main/kotlin/oath/ring/Host.kt`: `mapOf("blood" to false)`, `web/src/text.js`: `blood: 'Sangue'` |
| Paura, sesso, nudità | No. I pugili sono in calzoncini, come nello sport | `web/src/career.js`: `slot: 'shorts'` |
| Parolacce, odio, discriminazione | No. Nei testi del gioco non se ne sono trovate; rileggi le frasi degli avversari prima di rispondere | `web/src/text.js`, `web/src/world.js`, `web/src/challengers.js` |
| Droghe, tabacco | No | `web/src/text.js` |
| Alcol | Nessuno beve e non se ne parla. **Da dire se lo chiedono**: nella sala di Las Vegas, sul fondo, si vede un bancone con delle bottiglie | `web/src/halls.js`: `bottles in front of a lit mirror` |
| Gioco d'azzardo, vero o simulato | No: non si scommette e non si punta niente, neanche per finta. **Da dire se lo chiedono**: un avversario si chiama «Jackpot» e si affronta nella sala di un casinò, dove si vedono slot machine, tavoli e una ruota. È scenografia: non si toccano | `web/src/halls.js`: `the slot machines`, `web/src/challengers.js`: `nick: 'Jackpot'`, `web/src/world.js`: `Un ring in mezzo a un casinò` |
| Oggetti a sorpresa a pagamento | No: di ogni cosa si vede prima che cosa si riceve | `web/src/economy.js`, `web/src/legal.js`: `Non ci sono premi a caso a pagamento` |
| Acquisti con soldi veri | Oggi no. **Sì** se nella versione che carichi il negozio online è acceso: da 0,99 € a 49,99 €, con un limite di 100 € al mese per profilo | `web/src/netcfg.js`: `ACCOUNTS = false`, `server/config.js` |
| Chi gioca può incontrare altri o parlarci | Oggi no. **Sì** se le sfide dal vivo sono accese: solo con un codice dato a un amico, si vedono il nome del pugile e le mosse. Niente chat, voce o foto | `web/src/netcfg.js`: `SERVER = ''`, `web/src/friend.js` |
| Contenuti scritti da chi gioca | Il nome del pugile, fino a 18 lettere. Lo vede solo l'amico a cui si manda il messaggio (parte dalle app del telefono, non passa da noi) o che si sfida dal vivo. **Non c'è un filtro sulle parole** | `web/src/career.js`: `raw.name.slice(0, 18)`, `web/src/challenge.js` |
| Condivide la posizione | No: il gioco non chiede il permesso | `android/app/src/main/AndroidManifest.xml`: `android.permission.INTERNET` |
| Offerte a tempo | Nel negozio della carriera ogni settimana una cosa costa di meno, in Monete o in gemme, mai in euro e senza un tempo che scorre | `web/src/economy.js`: `offer` |

Il risultato lo decide IARC. Se esce 18, il pubblico va messo a 18 e oltre.

## 2. Sicurezza dei dati

**La carriera non si raccoglie.** Incontri, Monete, gemme, missioni, divisioni e nome del pugile stanno sul telefono, e nella copia di sicurezza di Google di chi gioca se l'ha accesa. A chi pubblica non arrivano
(`android/app/src/main/res/xml/backup.xml`, `web/src/legal.js`). Se un giorno una versione uscisse senza annunci, senza statistiche e senza server, la risposta sarebbe «nessun dato raccolto, nessun dato condiviso».

Ogni riga vale solo se è accesa la parte scritta nella seconda colonna:

| Dato | Solo se | Raccolto | Condiviso | Scopo | Obbligatorio | Dove si vede |
| --- | --- | --- | --- | --- | --- | --- |
| ID dispositivo o altri ID | annunci | sì | sì, con Google e i suoi partner | pubblicità | in Europa lo sceglie chi gioca, con la finestra del consenso; altrove no. Risposta prudente: sì | `android/app/src/main/AndroidManifest.xml`: `com.google.android.gms.permission.AD_ID` |
| Posizione approssimativa | annunci: la ricava Google dall'indirizzo di rete | sì | sì, con Google | pubblicità | sì: chi dice di no al consenso vede annunci meno mirati, ma li vede | `android/app/src/main/kotlin/oath/ring/Ads.kt`: `MobileAds.initialize` |
| Interazioni con l'app | annunci (quali si vedono e si toccano); statistiche, dopo il sì (pagine aperte, incontri e allenamenti finiti, Monete, gemme e Coins usati, video guardati) | sì | sì, con Google | pubblicità, statistiche | per gli annunci sì, per le statistiche no | `web/src/metrics.js`: `export const EVENTS` |
| Diagnostica | annunci | sì | sì, con Google | pubblicità | sì: chi dice di no al consenso vede annunci meno mirati, ma li vede | `android/app/src/main/kotlin/oath/ring/Ads.kt`: `MobileAds.initialize` |
| ID dispositivo o altri ID | statistiche, dopo il sì | sì | sì, con Google | statistiche | no | `android/app/src/main/kotlin/oath/ring/Stats.kt`: `setAnalyticsCollectionEnabled(yes)` |
| Nome o soprannome | sfide dal vivo: il nome del pugile passa dal server mentre la stanza è aperta e non si conserva | sì | all'amico sfidato | funzioni dell'app | no | `web/src/legal.js`: `Il server li tiene solo mentre la stanza è aperta` |
| ID utente | profilo online: un codice a caso, senza nome | sì | con Google, solo insieme a un video premiato delle pagine online, per confermarlo | funzioni dell'app | no | `server/ssv.js`, `web/src/legal.js`: `un codice a caso senza nome` |
| Cronologia acquisti | negozio online: che cosa, quando, a che prezzo, e quante Monete e gemme comprate sono state portate in carriera | sì | con Google, solo dopo il sì alle statistiche | funzioni dell'app, statistiche | no | `server/pay.js`, `web/src/legal.js`: `Se porti qualcosa in carriera` |
| Altre azioni nel gioco | profilo online: allenamenti, oggetti, Coins | sì | no | funzioni dell'app | no | `server/store.js`, `server/training.js` |

- **Dati cifrati in viaggio:** sì. L'app non accetta indirizzi senza cifratura (`android/app/src/main/AndroidManifest.xml`: `usesCleartextTraffic="false"`).
- **Si può chiedere la cancellazione:** serve solo se il profilo online è acceso. Allora sì: dal gioco, in **Impostazioni > Privacy e dati**, e dalla pagina `SERVER/cancella-account`.
- **I video della carriera** (rialzarsi dopo un KO, premio doppio, premio del giorno) passano da AdMob come gli altri annunci: nessuna riga in più, e senza codici di chi gioca.
- **L'età** che il gioco chiede resta sul telefono; a Google arriva solo come «adolescente» o niente, per la scelta degli annunci (`android/app/src/main/kotlin/oath/ring/Ads.kt`). Sotto i 14 anni niente annunci, statistiche o acquisti.

Se una riga cambia, cambia anche la tabella di Apple in [NEGOZI.md](../../docs/NEGOZI.md) e l'informativa in `web/src/legal.js`.

## 3. Le altre schede di «Contenuti dell'app»

| Scheda | Bozza | Dove si vede |
| --- | --- | --- |
| Annunci | sì, se carichi una versione con i numeri di AdMob | `android/gradle.properties`: `oath.admob.app` |
| ID pubblicità | sì, per la pubblicità. Le statistiche non lo usano | `android/app/src/main/AndroidManifest.xml`: `google_analytics_adid_collection_enabled` |
| Pubblico | nessuna fascia sotto i 13 anni. Se la classificazione esce 18, solo 18 e oltre | `web/src/privacy.js` |
| Accesso all'app | tutto si raggiunge senza credenziali | `web/src/netcfg.js`: `ACCOUNTS = false` |
| Funzioni finanziarie | nessuna: Monete, gemme e Coins valgono solo nel gioco e non si cambiano in denaro | `web/src/legal.js`: `Non sono denaro` |
| Salute | nessuna | `android/app/src/main/AndroidManifest.xml` |
| App di un ente pubblico | no | `web/src/owner.js` |
| Notizie | no | `android/app/src/main/AndroidManifest.xml`: `android:appCategory="game"` |
| Informativa sulla privacy | l'indirizzo `SERVER/privacy`, quando il server vero c'è: oggi non esiste | `server/legale/privacy.html` |

## 4. I testi e le immagini

- `it/` e `en/`: titolo, descrizione breve, descrizione lunga, note della versione. **Le righe tra parentesi quadre non sono testo per il negozio**: ognuna resta senza la parentesi, o se ne va, secondo quello che è acceso nella versione che carichi. I numeri li conta il test.
- Il gioco è solo in italiano. La pagina inglese lo dice due volte: non toglierlo.
- `img/`: le fa `node tools/store_shots.mjs`, l'icona la fa `python3 tools/build_icons.py`. Le misure stanno in `tools/store_rules.mjs`.
- `node tools/ready.mjs` dice che cosa manca ancora.
