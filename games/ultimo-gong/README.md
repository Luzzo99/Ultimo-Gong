# Ultimo Gong

Gioco di boxe 3D per iPhone e iPad. Due pollici, due guantoni: la metà sinistra dello schermo è il sinistro, la destra è il destro. Si parte da una palestra di quartiere e si sale fino al titolo, nove avversari dopo.

È un gioco originale: nomi, personaggi, arene, musica e grafica sono stati fatti per questo progetto e non vengono da altri giochi. Niente pubblicità, attese o acquisti con soldi veri. I progressi restano sul dispositivo; se il gioco è pubblicato come pagina su claude.ai, anche nello spazio privato di chi gioca, e si ritrovano su ogni suo dispositivo.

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

**Dopo ogni modifica in `web/`** lancia `node tools/make_sw.mjs`: aggiorna in `web/sw.js` l'elenco dei file e le loro impronte. Senza, chi ha già il gioco resta alla versione vecchia. Chi ce l'ha scarica solo i file cambiati e passa alla versione nuova all'apertura successiva, mai durante un incontro.

## Come app nativa, con un Mac

Serve Xcode 15 o successivo.

1. Apri `ios/UltimoGong.xcodeproj`.
2. Seleziona il progetto **UltimoGong**, poi **Signing & Capabilities**. In **Team** scegli il tuo Apple ID; in **Bundle Identifier** sostituisci `com.example.ultimogong` con un nome tuo, per esempio `it.tuonome.ultimogong`.
3. Collega l'iPhone, sceglilo in alto come destinazione e premi **Run**.
4. La prima volta, sull'iPhone attiva **Impostazioni > Privacy e sicurezza > Modalità sviluppatore**, poi autorizza il tuo Apple ID in **Impostazioni > Generali > VPN e gestione dispositivi**.

Con un Apple ID gratuito l'app dura sette giorni, poi va reinstallata da Xcode. Per TestFlight e App Store serve l'iscrizione all'Apple Developer Program.

L'app richiede iOS 17. Il progetto Xcode copia da solo tutta la cartella `web/`: se cambi il gioco, basta un nuovo **Run**.

## Provarlo nel browser

```sh
python3 -m http.server 8000 --directory web
```

Poi apri `http://localhost:8000`. Dall'iPhone, sulla stessa rete Wi-Fi, apri `http://<indirizzo del computer>:8000`. Non c'è niente da compilare o installare.

Su `localhost` la copia per giocare senza rete è spenta, così ogni modifica si vede subito. Per provarla apri `http://gong.localhost:8000` in Chrome.

## Comandi

| Gesto (su una metà dello schermo) | Tastiera «Guantoni» | Tastiera «Passi» | Effetto |
| --- | --- | --- | --- |
| Tocca | F / J | J / L | Diretto |
| Scorri in su | W / ↑ | K / I | Montante |
| Scorri verso il centro | D / ← | U / O | Gancio |
| Scorri in giù | S / ↓ | M / . | Colpo al corpo |
| Tieni premuto | Spazio | Spazio | Guardia alta |
| Scorri verso il bordo | A / → | Q / E | Schivata |
| Scorri lungo verso il bordo | A / → tenuto | Q / E tenuto | Passo di lato |
| Schiva da una parte e subito dall'altra | A e subito → | Q e subito E | Sotto i pugni |
| Due pollici in giù, insieme | X | Maiusc | Abbassata |
| Due pollici in giù, e restano giù | X tenuto | Maiusc tenuto | Guardia bassa |
| Due pollici dallo stesso lato, insieme | A + ← / D + → | Z / X | Perno |
| Tieni premuto, poi trascina piano | Maiusc + WASD | WASD | Passi |
| Medaglione pieno | Invio | F o Invio | Colpo firma, poi un secondo tocco a tempo |

Esc mette in pausa. Lo schema si sceglie in **Opzioni > Tastiera e gamepad**. I menu si usano con il tocco.

| Gamepad | «Guantoni» | «Passi» |
| --- | --- | --- |
| Pugni | Levette come i pollici, dorsali per i diretti | X e Y diretti, A e B ganci; LB tenuto: al corpo, RB tenuto: montanti |
| Schivate | Levette verso l'esterno, tutte e due in giù, tutte e due dallo stesso lato | Levetta destra, croce a destra e a sinistra per il perno |
| Guardia | Un grilletto alta, tutti e due bassa | Grilletto destro alta, sinistro bassa |
| Passi | Grilletto sinistro tenuto e levetta sinistra | Levetta sinistra |
| Colpo firma | A | LB e RB insieme |
| Pausa | Menu | Menu |

**Telecamera**

| Azione | Tocco | Tastiera e mouse | Gamepad |
| --- | --- | --- | --- |
| Cambia vista: dietro, spalla, in alto, di lato | Tasto con la cinepresa | C | Levetta destra premuta |
| Gira attorno ai pugili | Un dito nella parte alta dello schermo | Q ed E, o tasto destro del mouse | Croce a destra e a sinistra |
| Avvicina e allontana | Due dita | R e V, o rotella | Croce su e giù |
| Alza e abbassa | **Opzioni > Telecamera** | Pag su, Pag giù | |
| Rimetti a posto | **Opzioni > Telecamera** | 0 | Levetta sinistra premuta |

In **Opzioni > Telecamera** c'è anche il ring visto dall'alto, su cui trascinarla.

Come leggere l'avversario: guantone arancio, schiva dal lato opposto, abbassati o para; blu, colpo al corpo, guardia bassa o un passo via; rosso, sfonda la guardia, schiva e basta. Quando la luce sbianca il pugno è partito e non ti segue più. I montanti cercano chi si abbassa. Le finte non si accendono.

Dopo una bella schivata si accende il guantone giusto: quel contrattacco vale di più. Tutte le regole, con i tempi, sono in [docs/FASE-2.md](docs/FASE-2.md).

## Cartelle

| Cartella | Contenuto |
| --- | --- |
| `web/` | Il gioco intero. Il combattimento è in `src/sim.js`, `src/moves.js` (portata, tempi e forma di pugni e schivate), `src/feet.js` (passi, corde, corpi) e `src/brain.js` (come pensa un avversario); `src/roster.js` descrive gli avversari, `src/text.js` tutti i testi |
| `ios/` | L'app Swift: mostra `web/` a schermo intero, salva la carriera, fa vibrare il telefono |
| `docs/` | Rapporto tecnico e un rapporto per ogni fase del progetto 2.0 |
| `tests/` | Prove automatiche e simulatore per il bilanciamento |
| `tools/` | Programmi che generano modelli, maschere della pelle, manifesti, icone, elenco dei file per giocare senza rete e progetto Xcode |

## Prove e bilanciamento

```sh
node --test tests/*.test.mjs   # combattimento, esercizi, carriera, movimento, telecamera, qualità grafica, copia senza rete
node tests/balance.mjs 60      # percentuali di vittoria per avversario e abilità
```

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

I manifesti nascono dai ritratti: `tools/portraits.mjs` li fotografa, `tools/build_cards.py` li trasforma in retino da stampa. L'icona nasce allo stesso modo: `tools/icons.mjs`, poi `tools/build_icons.py`. Se aggiungi o togli file Swift, rilancia `ruby tools/make_xcodeproj.rb`.

## Cosa è stato verificato

Provato in Chromium: la carriera intera, dalla creazione del pugile al titolo, giocata da un bot attraverso l'interfaccia; le due lezioni, ogni mossa in un incontro, esercizi e telecamera con tocchi veri; tastiera, mouse e gamepad; schermi da iPhone SE a iPad, in verticale e in orizzontale.

Provato anche nel visualizzatore delle pagine di claude.ai, con il suo archivio simulato: a memoria del browser svuotata la carriera torna.

Provato nel motore di Safari (WebKit, su Linux) con lo stesso schema dell'app: creazione del pugile, lezione, un incontro, salvataggio e riapertura. Il codice Swift è passato dal compilatore ufficiale, contro dichiarazioni dei framework Apple scritte a mano.

Provato come sito, in Chromium e in WebKit, su un server che imita GitHub Pages: copia completa, gioco riaperto a server spento con la sua carriera, un incontro avviato senza rete, passaggio a una versione nuova, rete caduta a metà copia, versione pubblicata solo in parte.

Non ancora provato: la compilazione in Xcode, l'app o il sito su un iPhone o iPad vero, la velocità su un telefono, l'ascolto di musica ed effetti (controllati solo con misure). Se il telefono fatica, il gioco abbassa da solo la qualità grafica; si può anche scegliere a mano in **Opzioni > Grafica**. La riga **Fluidità nell'ultimo incontro**, sempre in Opzioni, dice quante immagini al secondo sono state mostrate.

## Licenze

Vedi [CREDITS.md](CREDITS.md).
