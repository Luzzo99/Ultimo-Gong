# Oath of the Ring

Fino al 23 dicembre 2026 il gioco si chiamava *Ultimo Gong*. Cartelle, chiavi dei salvataggi, progetto Xcode e
indirizzo del sito conservano quel nome, così le carriere già iniziate non si perdono.

Gioco di boxe 3D per iPhone, iPad e Android. Due pollici, due guantoni: la metà sinistra dello schermo è il sinistro, la destra è il destro. Si parte da una palestra di quartiere, nove avversari dopo c'è il titolo italiano, e poi il giro del mondo: sette zone, sette titoli e il mondiale. I pugili sono 62, tutti inventati, ognuno con la sua scheda e il suo modo di combattere.

È un gioco originale: nomi, personaggi, arene, musica e grafica sono stati fatti per questo progetto e non vengono da altri giochi. Nella versione pubblicata oggi non ci sono pubblicità, attese o acquisti con soldi veri: sono pronti per le app, e spenti ([docs/NEGOZI.md](docs/NEGOZI.md)). La carriera non chiederà mai di comprare qualcosa per finirla. I progressi restano sul dispositivo; se il gioco è pubblicato come pagina su claude.ai, anche nello spazio privato di chi gioca, e si ritrovano su ogni suo dispositivo.

## Sull'iPhone senza Mac: un sito che diventa app

Il gioco vive su un sito tuo e si aggiunge alla schermata Home: icona sua, schermo intero, e dopo la prima apertura funziona anche senza rete. Serve iOS 16.4 o successivo.

**Metterlo online con GitHub Pages** (gratis per un repository pubblico, una volta sola):

1. Nel repository apri **Settings > Pages**.
2. In **Build and deployment**, alla voce **Source**, scegli **Deploy from a branch**.
3. Scegli il ramo che contiene il gioco e la cartella **/ (root)**, poi **Save**.

Entro una decina di minuti il gioco risponde a `https://<utente>.github.io/<repository>/`. Il sito è pubblico: può giocare chiunque abbia l'indirizzo. Nella radice del repository servono i file `.nojekyll` e `index.html`: il primo dice a GitHub di pubblicare i file così come sono, il secondo porta dal primo indirizzo al gioco.

Va bene anche qualunque altro spazio per siti statici con `https`: basta caricare la cartella `web/`.

**Metterlo sulla schermata Home:**

1. Apri l'indirizzo in Safari, tocca **Condividi** (se non c'è, prima i tre puntini) e scegli **Aggiungi alla schermata Home**.
2. Lascia acceso **Apri come app web** e tocca **Aggiungi**.
3. Apri il gioco dalla nuova icona e aspetta, con la rete attiva, la scritta **Tutto pronto** in fondo al titolo. Da quel momento funziona anche in modalità aereo.

L'app sulla schermata Home tiene una carriera sua, separata da quella giocata in Safari: conviene aggiungerla prima di cominciare.

**Dopo ogni modifica in `web/`** lancia `node tools/make_sw.mjs`: aggiorna in `web/sw.js` l'elenco dei file con le loro impronte, e in `web/src/version.js` il numero di versione che si legge in **Impostazioni**. Senza, chi ha già il gioco resta alla versione vecchia. Chi ce l'ha scarica solo i file cambiati e trova la versione nuova alla prima apertura; se la rete è lenta (oltre 20 secondi) gioca con quella che ha e la nuova arriva all'apertura dopo. Durante un incontro non cambia mai niente; nel menu principale compare **Versione nuova · Aggiorna**.

## Come app nativa, con un Mac

Serve Xcode 26.2 o successivo: le librerie di Google non si compilano con uno più vecchio. L'app richiede iOS 17.

1. Apri `ios/UltimoGong.xcodeproj`. La prima volta Xcode scarica da solo le librerie degli annunci e delle statistiche: ci mette qualche minuto.
2. Scegli in alto un simulatore e premi **Run**. Non serve nessun account: gli annunci sono quelli di prova di Google, la cassa è finta (`ios/OathOfTheRing.storekit`) e non si paga niente.
3. Per provarla sul tuo iPhone scrivi il tuo nome dell'app e il tuo team in `ios/Config/App.xcconfig` (la tabella è qui sotto), collega il telefono, sceglilo in alto e premi **Run**.
4. La prima volta, sull'iPhone attiva **Impostazioni > Privacy e sicurezza > Modalità sviluppatore**, poi autorizza il tuo Apple ID in **Impostazioni > Generali > VPN e gestione dispositivi**.

Con un Apple ID gratuito l'app dura sette giorni, poi va reinstallata da Xcode. Per TestFlight, acquisti veri e App Store serve l'iscrizione all'Apple Developer Program.

Il progetto Xcode copia da solo tutta la cartella `web/`: se cambi il gioco, basta un nuovo **Run**. Dentro l'app una carriera nuova parte con il sangue spento, per l'età da dichiarare nello store: si accende dalle impostazioni.

### Dove va ogni cosa

Tutto quello che è solo tuo sta in `ios/Config`. Sono nomi, non password: possono stare nel repository. Finché manca qualcosa la versione **Release**, quella da negozio, non si compila e dice in italiano che cosa manca.

| Che cosa | Dove lo trovi | Dove va |
| --- | --- | --- |
| Nome dell'app (bundle id) | Lo scegli tu, per esempio `it.tuonome.oath`, e lo registri in App Store Connect | `ios/Config/App.xcconfig`, `OATH_BUNDLE_ID`. Dopo: `node tools/make_storekit.mjs` |
| Team Apple | developer.apple.com, **Membership details** | `ios/Config/App.xcconfig`, `DEVELOPMENT_TEAM` |
| Versione e numero di build | Li decidi tu; il numero di build cresce a ogni invio | `ios/Config/App.xcconfig`, `MARKETING_VERSION` e `CURRENT_PROJECT_VERSION` |
| L'app su AdMob (`ca-app-pub-…~…`) | AdMob, **Impostazioni app** | `ios/Config/Release.xcconfig`, `OATH_ADMOB_APP` |
| Annuncio tra due incontri: unità «interstitial» (`ca-app-pub-…/…`) | AdMob, **Unità pubblicitarie** | `ios/Config/Release.xcconfig`, `OATH_AD_INTER` |
| Video premiato: unità «con premio» | AdMob, **Unità pubblicitarie** | `ios/Config/Release.xcconfig`, `OATH_AD_REWARD` |
| Banner del menu: unità «banner». Può restare vuoto: niente banner | AdMob, **Unità pubblicitarie** | `ios/Config/Release.xcconfig`, `OATH_AD_BANNER` |
| Statistiche: `GoogleService-Info.plist` | Console di Firebase, app iOS con lo stesso bundle id | `ios/UltimoGong/GoogleService-Info.plist`. Non finisce nel repository; senza, l'app non ha statistiche |
| Prodotti in vendita | `node tools/make_storekit.mjs --list` li elenca con nome, tipo e prezzo | App Store Connect, **Acquisti in-app** |
| Messaggi del consenso | AdMob, **Privacy e messaggi**: quello europeo (GDPR) e quello «IDFA» per iOS | Solo sul sito di AdMob: l'app li mostra da sola. Senza quello IDFA iOS non chiede mai il permesso di tracciamento |

In `ios/Config/Debug.xcconfig` ci sono gli identificativi di prova pubblici di Google: lasciali lì. Toccare i propri annunci veri può far chiudere l'account.

Per provare gli acquisti con un account Sandbox invece che con la cassa finta: **Product > Scheme > Edit Scheme > Run > Options > StoreKit Configuration > None**.

`.github/workflows/oath-ios.yml` compila l'app su un Mac di GitHub, fa girare le prove e ne tiene le fotografie per sette giorni. Quattro prove guardano l'app da fuori, ognuna da sola e con i suoi minuti. Due la aprono, la chiudono e la girano; una gira il menu e ne controlla le misure; l'ultima gioca sull'iPhone simulato: menu, Carriera, Negozio, un incontro, il telefono girato e rimesso dritto, un'altra app davanti ([docs/PONTE.md](docs/PONTE.md), capitolo 6). Non firma e non spedisce niente.

## Provarlo nel browser

```sh
python3 -m http.server 8000 --directory web
```

Poi apri `http://localhost:8000`. Dall'iPhone, sulla stessa rete Wi-Fi, apri `http://<indirizzo del computer>:8000`. Non c'è niente da compilare o installare.

Su `localhost` la copia per giocare senza rete è spenta, così ogni modifica si vede subito. Per provarla apri `http://gong.localhost:8000` in Chrome.

## Comandi

Ogni lato dello schermo è una mano: il pollice sinistro tira con la sinistra, il destro con la destra. In basso ci sono due pulsanti fissi, per difendersi: **Parata** a sinistra, da tenere premuta, e **Schivata** a destra, un tocco. La schivata parte solo da lì. In combattimento i piedi vanno da soli; quando vuoi, comandi tu.

| Tocco | Tastiera | Controller | Effetto |
| --- | --- | --- | --- |
| Tocca il lato sinistro | J | Quadrato / X (mano davanti) | Diretto sinistro |
| Tocca il lato destro | L | Triangolo / Y (l'altra mano) | Diretto destro |
| Lato sinistro, scorri verso destra | U | Croce / A | Gancio sinistro |
| Lato destro, scorri verso sinistra | O | Cerchio / B | Gancio destro |
| Lato sinistro, scorri in su | K | R1 / RB tenuto + un pugno | Montante sinistro |
| Lato destro, scorri in su | I | R1 / RB tenuto + un pugno | Montante destro |
| Lato sinistro, scorri in giù | M | L2 / LT tenuto + un pugno | Pugno basso sinistro |
| Lato destro, scorri in giù | . | L2 / LT tenuto + un pugno | Pugno basso destro |
| Pulsante Parata, tenuto premuto | Spazio | R2 / RT | Parata; tenuta, carica il prossimo pugno |
| Due tocchi sulla Parata, il secondo tenuto | Maiusc | L2 / LT | Guardia bassa |
| Pulsante Schivata; il lato lo dice il pollice che cammina, o il guantone che arriva | Q / E | Croce direzionale di lato, o L1 / LB con la levetta di lato | Schivata laterale |
| Pollice sinistro fermo un attimo, poi trascina | WASD | Levetta sinistra | Passi in ogni direzione, piano o veloce |
| Trascina indietro, e pulsante Schivata | B | Croce direzionale in giù, o L1 / LB a levetta ferma | Arretramento rapido |
| Trascina in avanti, e pulsante Schivata | Z / X, o W + Q / E | Levetta in avanti + L1 / LB | Perno |
| Il pulsante che compare sopra la Schivata | F o Invio | Croce direzionale in su, o R1 + L2 | Contrattacco speciale, mossa finale o, a grinta piena, colpo firma |
| Tocca il tempo, in alto al centro | Esc o P | Options / Menu | Pausa |

Parata alzata all'ultimo istante: il pugno viene deviato e l'avversario resta scoperto. I controller (DualShock 4, DualSense, Xbox e gli altri Bluetooth) si collegano dal dispositivo e funzionano appena premi un pulsante; in **Impostazioni > Controlli** scegli fra Touch invisibile, Touch su misura, Controller e Ibrida, cambi sensibilità, zone, funzione di ogni gesto e di ogni pulsante.

Verso il bordo dello schermo non c'è nessun pugno, e un pollice fermo non fa niente. I passi automatici si spengono in **Impostazioni > Controlli**. I menu si usano con il tocco, la tastiera o il controller.

**Telecamera**

| Azione | Tocco | Tastiera e mouse | Controller |
| --- | --- | --- | --- |
| Cambia vista: dietro, spalla, in alto, di lato | Due tocchi nella parte alta dello schermo | C | Levetta destra premuta |
| Gira attorno ai pugili | Un dito nella parte alta dello schermo | Frecce, o tasto destro del mouse | Levetta destra |
| Avvicina e allontana | Due dita | R e V, o rotella | Levetta destra su e giù |
| Alza e abbassa | **Impostazioni > Telecamera** | Pag su, Pag giù | |
| Rimetti a posto | **Impostazioni > Telecamera** | 0 | Levetta sinistra premuta |

In **Impostazioni > Telecamera** c'è anche il ring visto dall'alto, su cui trascinarla.

Come leggere l'avversario: guantone arancio, schiva dal lato opposto o para; blu, colpo al corpo, guardia bassa o schiva; rosso, sfonda la guardia, schiva e basta. Quando la luce sbianca il pugno è partito e non ti segue più. I ganci prendono chi schiva verso il guantone che arriva. Le finte non si accendono.

Dopo una bella schivata si accende il guantone giusto: quel contrattacco vale di più. Il pulsante che compare quando una mossa è possibile, le sequenze e le combinazioni personali sono in [docs/DUAL-THUMB.md](docs/DUAL-THUMB.md); guardia, schivata, mosse speciali e finali in [docs/FIGHTFLOW.md](docs/FIGHTFLOW.md). I comandi sullo schermo e le loro misure sono in [docs/COMANDI-5.md](docs/COMANDI-5.md); i controller in [docs/COMANDI-4.md](docs/COMANDI-4.md); la storia dei gesti in [docs/COMANDI-3.md](docs/COMANDI-3.md).

## Il menu principale

Un palazzetto in 3D con sei scene che si alternano e il tuo pugile in primo piano. Otto voci: Carriera, Combattimento rapido, Multiplayer (gioca con un amico, dal vivo o con un messaggio), Allenamento, Personalizzazione pugile, Classifiche, Negozio, Impostazioni. Scene, file e misure sono in [docs/MENU.md](docs/MENU.md).

## Il tuo pugile

Da **Personalizzazione pugile**, **Crea il tuo pugile** cambia altezza, peso, muscoli, proporzioni, volto, capelli, barba e carnagione, con il pugile in 3D davanti. Altezza e peso cambiano la categoria, non le statistiche. I dettagli sono in [docs/PUGILE.md](docs/PUGILE.md).

## L'equipaggiamento

Guantoni, calzoncini, stivaletti, calzettoni, fasce e accessori, con nomi e disegni originali: 78 pezzi. Alcuni sono gratuiti, altri si vincono, altri si prendono nel negozio della carriera, con le Monete o con le gemme. Quelli premium, solo estetici, sono spenti insieme alla Vetrina. I dettagli sono in [docs/EQUIPAGGIAMENTO.md](docs/EQUIPAGGIAMENTO.md).

## In palestra

Undici esercizi da cinque livelli. I sette principali: sacco pesante, sacco veloce, pera veloce, sparring, corsa, schivate, circuito completo; in più corda, colpitori, gambe, difesa. Ogni livello ha tre obiettivi, cioè tre stelle; il primo, il punteggio, apre il livello dopo. Le stelle valgono Monete e attrezzatura che non è in vendita. Ogni seduta porta esperienza e qualità a chi si allena: tu o un pugile che hai battuto. Le regole sono in [docs/FASE-3.md](docs/FASE-3.md) e in [docs/OATH-FASE-3.md](docs/OATH-FASE-3.md).

Sacco veloce, pera veloce, corda e corsa si giocano con due pollici, metà schermo ciascuno: da tastiera J o A a sinistra, L o D a destra.

## Il giro del mondo

Da **Carriera**, **Giro del mondo** apre un mappamondo con sette zone: Italia, Europa, Messico, Stati Uniti, Medio Oriente, Asia, resto del mondo. Ognuna ha una palestra, un incontro, un torneo, una sfida speciale e un titolo, e si apre vincendo; in giro ci sono anche 31 sfide facoltative, e quattro campioni di categoria che servono per arrivare al campione dei campioni. Un ottavo torneo si apre con il titolo mondiale. Regole, avversari e premi sono in [docs/FASE-4.md](docs/FASE-4.md).

Dopo il campione dei campioni comincia l'atto della leggenda: cinque difese del titolo, tre Leggende da battere a casa loro e l'ultimo gong. **Il tuo libro** tiene i numeri, gli ultimi dieci incontri e i capitoli della carriera; **Stagioni** si apre con il titolo mondiale e non finisce mai. Tutto è in [docs/FASE-8.md](docs/FASE-8.md).

Il globo si gira con un dito e si avvicina con due; con il mouse si trascina e si usa la rotella. Esc torna indietro.

## Pugili e incontro libero

Da **Carriera**, **Pugili** mostra chi hai già incontrato: modello che gira, misure, stile, valori e il suo modo di ragionare. **Combattimento rapido** mette sul ring i pugili che hai battuto, senza toccare la carriera. Come sono fatti è scritto in [docs/FASE-5.md](docs/FASE-5.md). Ogni pugile che guidi ha dieci statistiche, una categoria e una combinazione sua, e cresce combattendo: [docs/OATH-FASE-2.md](docs/OATH-FASE-2.md).

## Cartelle

| Cartella | Contenuto |
| --- | --- |
| `web/` | Il gioco intero. Il combattimento è in `src/sim.js`, `src/moves.js` (portata, tempi e forma di pugni e schivate), `src/feet.js` (passi, corde, corpi) e `src/brain.js` (come pensa un avversario); `src/games.js` contiene livelli e obiettivi degli esercizi, `src/roster.js` descrive gli avversari di casa, `src/rivals.js` quelli del mondo e `src/challengers.js` gli sfidanti; `src/profile.js` calcola le schede, `src/stats.js` statistiche, categorie ed esperienza, e `src/traits.js` il carattere di ognuno; `src/world.js` contiene zone, tappe e sblocchi, `src/text.js` tutti i testi |
| `ios/` | L'app Swift: mostra `web/` a schermo intero e le presta quello che una pagina non può fare: salvataggio, portachiavi, vibrazione, annunci, consenso, acquisti, statistiche (`docs/PONTE.md`). `Config/` ha gli identificativi, `OathOfTheRing.storekit` la cassa finta, `UltimoGongTests/` e `UltimoGongUITests/` le prove |
| `android/` | L'app Kotlin: lo stesso gioco su Android, con pubblicità e acquisti. Come si apre e come si pubblica è in [android/README.md](android/README.md) |
| `server/` | Il server degli incontri tra due telefoni, del profilo online, degli acquisti e dei video premiati. Su internet c'è solo quello di prova, per le sfide dal vivo: come si accende quello vero è in [server/README.md](server/README.md), com'è fatto in [docs/OATH-RETE.md](docs/OATH-RETE.md) e [docs/OATH-SEDUTE.md](docs/OATH-SEDUTE.md) |
| `store/` | La pagina di Google Play: testi in italiano e in inglese, bozze delle risposte alle domande di Google, icona, e la carriera con cui `tools/store_shots.mjs` fa le immagini |
| `docs/` | [RAPPORTO-FINALE.md](docs/RAPPORTO-FINALE.md): che cosa c'è, come è stato provato, che cosa manca. Rapporto tecnico, comandi, un rapporto per ogni fase e il registro del progetto (`REGISTRO.md`). [NEGOZI.md](docs/NEGOZI.md): che cosa deve creare il proprietario per vendere, passo per passo. [PONTE.md](docs/PONTE.md): che cosa si dicono pagina, app e server. [PUBBLICITA.md](docs/PUBBLICITA.md): gli annunci e le loro regole. [ECONOMIA.md](docs/ECONOMIA.md): Monete, gemme e Coins in una pagina |
| `tests/` | Prove automatiche e simulatore per il bilanciamento |
| `tools/` | Programmi che generano modelli, mappamondo, maschere della pelle, manifesti, icone, immagini e filmato per i negozi, filmato con tutti i suoni da ascoltare, elenco dei file per giocare senza rete e progetto Xcode |

## Prove e bilanciamento

```sh
node --test tests/*.test.mjs   # combattimento, esercizi, carriera, statistiche, mappa, movimento, telecamera, ritmo e qualità grafica, ombre, copia senza rete
node tests/balance.mjs 60      # percentuali di vittoria per avversario di casa e abilità (TECH=career: con le mosse che insegna la carriera; TECH=bought: anche con quelle da maestro)
node tests/ladder.mjs 40       # lo stesso per le tappe del giro del mondo e le sfide facoltative
node tests/stage.mjs ios 8788  # il gioco come dentro un'app, con negozi e annunci finti, da guardare nel browser (anche android)
node tests/tour.mjs ios        # lo stesso, da solo: acquisti, rimborsi, video, profilo, testi (serve Playwright, dura qualche minuto)
node tests/falls.mjs card      # il gioco fatto bloccare apposta e riaperto (serve Playwright): card la scheda grafica che smette, page la pagina che cade, ends le chiusure normali, least la grafica Minima, friend contro un amico
node tools/card_weight.mjs     # quanta memoria della scheda grafica tiene ogni luogo del gioco, a ogni qualità, senza un browser
node tools/ready.mjs           # che cosa manca ancora per i negozi, e in quale file va
node tools/store_shots.mjs     # le immagini per la pagina di Google Play, con le misure già controllate (serve Playwright). Le fanno anche le macchine di GitHub: .github/workflows/oath-store.yml
node tools/hall_shots.mjs      # le fotografie delle sale in vendita nella Vetrina, da rifare se cambiano i pugili o le luci (serve Playwright). Poi node tools/make_sw.mjs
node tools/film.mjs ~/film wide # il filmato per i negozi e per YouTube, fatto con il gioco: wide orizzontale, tall verticale, draft in piccolo (servono Playwright e ffmpeg). Quello buono lo fanno le macchine di GitHub: .github/workflows/oath-film.yml
node tools/listen.mjs ~/suoni  # tutti i suoni del gioco uno dopo l'altro, numerati, in un filmato di meno di tre minuti da ascoltare sul telefono; con «musiche» in fondo, le altre musiche e i suoni più rari. In elenco.txt, per ogni numero, il nome che ha nel codice (servono Playwright e ffmpeg)
```

`.github/workflows/oath-tests.yml` fa girare tutte le `*.test.mjs` su una macchina pulita di GitHub, a ogni push sul ramo di lavoro che tocca il gioco. Nel riepilogo dice quanti file, quante prove passate e quante fallite, e mette un segno accanto alla riga di ognuna che fallisce. Non pubblica e non spedisce niente.

`.github/workflows/oath-look.yml` tocca il gioco come farebbe un dito, in un browser vero, sulle stesse macchine gratuite: carriera, negozio, premi, incontro interrotto, telefono girato, acquisti finti. Lo fa in Chromium a sei misure di schermo (390x844, 360x640, 320x568, 844x390, 568x320 e 768x1024: tre telefoni in verticale, due in orizzontale e un tablet) e in WebKit, il motore di Safari, a 390x844 e 844x390. Le immagini delle pagine finiscono in una bozza privata, «OATH, le schermate». Quanto va fluido lì non si vede: la scheda grafica è finta.

Le regole del combattimento non dipendono dalla grafica: `balance.mjs` fa giocare migliaia di incontri a pugili simulati, che usano tutte le mosse, e stampa una tabella. Vita, potenza, ritmo, gambe e abitudini di ogni avversario sono in `src/roster.js`; le schivate, con tempi e distanze, in `src/moves.js`.

## Rigenerare i modelli

Serve solo per cambiare corpi, volti o attrezzatura. Occorrono Python con `numpy`, `scipy`, `Pillow` e `bpy` (Blender), i dati CC0 di MakeHuman indicati in `tools/mh.py` e le fotografie della pelle indicate in `CREDITS.md`.

```sh
export MAKEHUMAN_DATA=<cartella data di MakeHuman>  SKIN_PHOTOS=<cartella delle fotografie>
python tools/build_uv.py        # per primo: come la pelle si stende sulla texture
python tools/build_boxers.py    # corpi e volti: gli altri usano quelli che produce
python tools/build_masks.py
python tools/build_muscles.py
python tools/build_skin.py l
python tools/build_skin.py d
python tools/build_gloves.py
python tools/build_shorts.py
python tools/build_boots.py
```

I manifesti nascono dai ritratti: `tools/portraits.mjs` li fotografa con la luce dei manifesti, `tools/build_cards.py` li ritaglia a colori e ne ricava anche il volto piccolo (solo per i ritratti che trova nella cartella). Con `?studio` in fondo all'indirizzo della pagina e `halftone` in fondo al secondo comando tornano i primi manifesti, in retino da stampa. Un pugile nuovo passa da `tools/roster.py`, `tools/build_more.py`, `tools/weigh.py` e `tools/make_scales.mjs`; `tests/autotune.mjs` e `tools/retune.py` ne trovano salute e potenza. L'icona nasce allo stesso modo: `tools/icons.mjs`, poi `tools/build_icons.py`. Le terre del mappamondo vengono da `tools/build_map.mjs`; i pacchetti che gli servono sono indicati in cima al file. Il carattere Oath Block è Bowlby One con un altro nome: glielo dà `tools/rename_font.py`, che in cima dice da dove si parte. Se aggiungi o togli file Swift, rilancia `ruby tools/make_xcodeproj.rb`; con `PACKAGES=no` davanti fa un progetto senza le librerie di Google: niente annunci, consenso e statistiche, tutto il resto uguale. Se cambi i prezzi in `server/config.js`, rilancia `node tools/make_storekit.mjs`.

## Cosa è stato verificato

Com'è andata ogni prova, e su quale versione, è nel [rapporto finale](docs/RAPPORTO-FINALE.md), capitolo 20. Qui solo che cosa è stato guardato.

Il 29 dicembre 2026 tre carriere intere, dal primo giorno all'ultimo incontro, giocate da un giocatore automatico attraverso l'interfaccia: due in Chromium, in verticale e in orizzontale, e una nel motore di Safari.

Provato in Chromium: una carriera appena cominciata, una vecchia e una finita; la lezione, incontri interi, esercizi e telecamera con gesti simulati; tastiera, mouse e gamepad; schermi da iPhone SE a iPad, in verticale e in orizzontale.

Provato anche nel visualizzatore delle pagine di claude.ai, con il suo archivio simulato: a memoria del browser svuotata la carriera torna.

Provato nel motore di Safari (WebKit, su Linux) con lo stesso schema dell'app: creazione del pugile, lezione, un incontro, salvataggio e riapertura. Il codice Swift è passato dal compilatore ufficiale (6.1, su Linux) contro dichiarazioni scritte a mano dei framework di Apple e di Google, con e senza le librerie di Google; lì girano anche le prove che non hanno bisogno di un telefono: busta e messaggi, portachiavi, scelta del salvataggio, prefisso dei prodotti. Le due app si compilano anche con gli strumenti veri di Apple e di Google, sulle macchine di GitHub, e lì girano su telefoni simulati.

Provato come sito, in Chromium e in WebKit, su un server che imita GitHub Pages: copia completa, gioco riaperto a server spento con la sua carriera, un incontro avviato senza rete, passaggio a una versione nuova, rete caduta a metà copia, versione pubblicata solo in parte.

Non ancora provato: il server con conti e acquisti su internet; gli acquisti con i negozi veri (provati con negozi finti: `tests/ends.test.mjs`); annunci e consenso con un account AdMob vero (quelli di prova di Google si sono visti su un telefono Android simulato); le due app su un telefono o un iPad vero; i controller veri (provati con controller simulati). Musica ed effetti sono controllati con misure: a orecchio li giudica il proprietario. Sulla velocità c'è una sola misura da un telefono vero: un video della versione precedente. Il gioco alleggerisce l'immagine solo se questo la fa arrivare in tempo: toglie poco, controlla che serva e, se non serve, la rimette piena; su un telefono non scende sotto la qualità Leggera, se il gioco non si blocca. Se il dispositivo non tiene 60 immagini al secondo passa a un passo regolare più lento e riprova nei momenti tranquilli. Se si blocca, il gioco riparte da solo con una grafica più leggera, lo dice nella pagina principale e riporta all'incontro lasciato a metà; dopo un po' di partite senza problemi la grafica torna piena (provato con blocchi provocati nel browser, mai su un telefono vero). Si sceglie anche a mano, in **Impostazioni > Grafica** e **Immagini al secondo**. **Impostazioni > Prova di fluidità** scrive che cosa ha fatto il dispositivo nell'ultimo incontro, da copiare e mandare. I dettagli sono in [docs/COMANDI-4.md](docs/COMANDI-4.md) e in [docs/GRAFICA.md](docs/GRAFICA.md).

## Licenze

Vedi [CREDITS.md](CREDITS.md): c'è anche l'elenco di quello che resta da confermare. Nel gioco sono in **Impostazioni > Crediti e licenze**, con il testo di quelle che lo chiedono; delle librerie delle app ci sono il nome e la licenza di ognuna, come le hanno lette le macchine di GitHub: qui sotto c'è come si rifà quando una cambia.

Le librerie delle due app non sono in questo progetto: le hanno sul disco solo le macchine che le costruiscono. Quando un'app è costruita, le macchine leggono che cosa ogni libreria dice di sé e lo scrivono negli avvisi del lavoro, dieci per ogni passo: gli ultimi sono la stessa cosa impacchettata, da rimettere insieme qui. Per portarlo nella pagina, da questa cartella:

```sh
# gli avvisi di un lavoro di GitHub si leggono anche senza conto, quando il lavoro è finito: prima l'elenco è vuoto
# se il lavoro è stato interrotto prima della fine non ce n'è nessuno: allora si legge licences-record.log, come è scritto più sotto
# COMMIT, CONTO e PROGETTO sono i tuoi, NUMERO è l'«id» del lavoro
# il lavoro è «Build, unit tests, lint» per Android, «Build and test on …» per iPhone: di questi ce n'è uno per ogni Mac e dicono la stessa cosa, ne basta uno
# se una parte è stata rifatta, lo stesso nome compare due volte: gli avvisi li ha quello con «annotations_count» più grande di zero
curl -s "https://api.github.com/repos/CONTO/PROGETTO/commits/COMMIT/check-runs?per_page=100&filter=all"
curl -s "https://api.github.com/repos/CONTO/PROGETTO/check-runs/NUMERO/annotations?per_page=100" > avvisi.json
node tools/app_licences.mjs read avvisi.json   # li rimette insieme in android/licences.json o in ios/licences.json
node tools/app_licences.mjs page               # scrive la pagina e i testi, e dice che cosa manca ancora
node tools/make_sw.mjs && node --test tests/licences.test.mjs
```

`read` legge allo stesso modo anche `licences-record.log`, dove c'è tutto intero: è tra i file del lavoro (`oath-android-api-libraries`, `oath-ios-…`) e, insieme alle fotografie, nelle bozze private `oath-android-fotografie` e `oath-iphone-fotografie`, che vede solo chi può scrivere nel progetto.

Gli avvisi hanno un limite: se i testi sono troppi, `read` dice quanti sono rimasti fuori, e le macchine li dicono la volta dopo, quando trovano nel progetto il file con quelli già presi. Quello che nessuna macchina sa lo cerca una persona, da chi ha fatto la libreria, e lo scrive in quello stesso file sotto `"by"`, con l'indirizzo dove l'ha letto: `page` dice riga per riga che cosa scrivere. Vale per quella versione: con un'altra lo chiede di nuovo, e ricorda che cosa era stato scritto. Quando un'app cambia una libreria, le macchine avvisano che la pagina va rifatta.
