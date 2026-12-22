# Ultimo Gong

Gioco di boxe 3D per iPhone e iPad. Due pollici, due guantoni: la metà sinistra dello schermo è il sinistro, la destra è il destro. Si parte da una palestra di quartiere e si sale fino al titolo, nove avversari dopo.

È un gioco originale: nomi, personaggi, arene, musica e grafica sono stati fatti per questo progetto e non vengono da altri giochi. Niente pubblicità, attese o acquisti con soldi veri. I progressi restano sul dispositivo; se il gioco è pubblicato come pagina su claude.ai, anche nello spazio privato di chi gioca, e si ritrovano su ogni suo dispositivo.

## Metterlo sull'iPhone

Serve un Mac con Xcode 15 o successivo.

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

## Comandi

| Gesto (su una metà dello schermo) | Tastiera: sinistro / destro | Effetto |
| --- | --- | --- |
| Tocca | F / J | Diretto |
| Scorri in su | W / ↑ | Montante |
| Scorri verso il centro | D / ← | Gancio |
| Scorri in giù | S / ↓ | Colpo al corpo |
| Scorri verso il bordo | A / → | Schivata |
| Tieni premuto | Spazio | Guardia |
| Medaglione pieno | Invio | Colpo firma, poi un secondo tocco a tempo |

Esc mette in pausa. Con un gamepad: levette per i guantoni, dorsali per i diretti, grilletti per la guardia, A per il colpo firma, Menu per la pausa. I menu si usano con il tocco.

Come leggere l'avversario: guantone arancio, schiva dal lato opposto o para; blu, colpo al corpo, alza la guardia; rosso, sfonda la guardia, schiva e basta. Le finte non si accendono.

## Cartelle

| Cartella | Contenuto |
| --- | --- |
| `web/` | Il gioco intero. `src/sim.js` è il combattimento, `src/roster.js` gli avversari, `src/text.js` tutti i testi |
| `ios/` | L'app Swift: mostra `web/` a schermo intero, salva la carriera, fa vibrare il telefono |
| `tests/` | Prove automatiche e simulatore per il bilanciamento |
| `tools/` | Programmi che generano modelli, maschere della pelle, manifesti e progetto Xcode |

## Prove e bilanciamento

```sh
node --test tests/*.test.mjs   # combattimento, esercizi, carriera, qualità grafica automatica
node tests/balance.mjs 60      # percentuali di vittoria per avversario e abilità
```

Le regole del combattimento non dipendono dalla grafica: `balance.mjs` fa giocare migliaia di incontri a pugili simulati e stampa una tabella. Vita, potenza e ritmo di ogni avversario sono in `src/roster.js`.

## Rigenerare i modelli

Serve solo per cambiare corpi, volti o attrezzatura. Occorrono Python con `numpy`, `scipy`, `Pillow` e `bpy` (Blender), più i dati CC0 di MakeHuman indicati in `tools/mh.py`.

```sh
python tools/build_boxers.py    # per primo: gli altri usano il corpo che produce
python tools/build_masks.py
python tools/build_gloves.py
python tools/build_shorts.py
python tools/build_boots.py
```

I manifesti nascono dai ritratti: `tools/portraits.mjs` li fotografa, `tools/build_cards.py` li trasforma in retino da stampa. Se aggiungi o togli file Swift, rilancia `ruby tools/make_xcodeproj.rb`.

## Cosa è stato verificato

Provato in Chromium: la carriera intera, dalla creazione del pugile al titolo, giocata da un bot attraverso l'interfaccia; lezione, gesti ed esercizi con tocchi veri; tastiera e gamepad; schermi da iPhone SE a iPad, in verticale e in orizzontale.

Provato anche nel visualizzatore delle pagine di claude.ai, con il suo archivio simulato: a memoria del browser svuotata la carriera torna.

Provato nel motore di Safari (WebKit, su Linux) con lo stesso schema dell'app: creazione del pugile, lezione, un incontro, salvataggio e riapertura. Il codice Swift è passato dal compilatore ufficiale, contro dichiarazioni dei framework Apple scritte a mano.

Non ancora provato: la compilazione in Xcode, l'app su un iPhone o iPad vero, la velocità su un telefono, l'ascolto di musica ed effetti (controllati solo con misure). Se il telefono fatica, il gioco abbassa da solo la qualità grafica; si può anche scegliere a mano in **Opzioni > Grafica**.

## Licenze

Vedi [CREDITS.md](CREDITS.md).
