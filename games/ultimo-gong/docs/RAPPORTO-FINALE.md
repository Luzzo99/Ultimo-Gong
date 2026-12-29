# Oath of the Ring: rapporto finale

**Bozza del 28 dicembre 2026, sulla versione di lavoro `b9f73a2` più questo materiale.** È il rapporto chiesto dal capitolo 23 del tuo documento. Due parti del gioco sono ancora in lavorazione (vedi sotto): quando arrivano, le righe con il segno **[da rifare sulla versione finale]** vanno rifatte.

## In breve

- **Il gioco si gioca tutto**: carriera, allenamenti, negozio, missioni, salvataggi. Nessun incontro chiede di spendere: i 42 incontri che servono per arrivare all'ultimo li ha vinti tutti, entro sei tentativi ciascuno, un giocatore automatico di bravura normale, senza comprare niente e senza niente addosso.
- **Non è pronto per essere venduto.** Mancano cose essenziali: nessuna delle due app è mai stata su un telefono vero, nessun annuncio e nessun acquisto sono mai passati da Google, nessuno ha ascoltato i suoni nuovi, i testi della legge non li ha letti un avvocato, e il pacchetto firmato per Google Play non si può fare senza i tuoi dati.
- **Costruito e provato fino in fondo: <!-- pieno -->73%. Contando mezzo quello che è a metà: <!-- totale -->86%.** Il conto è spiegato in fondo.
- **Condizioni per dire «pronto per la vendita» (capitolo 22): ne sono rispettate <!-- condizioni -->6 su 16.** Le altre dieci sono a metà.
- La carriera nuova, il negozio, le ricompense e le due app non sono online e non sono in nessun negozio. Sul sito c'è la grafica nuova con la carriera di prima.

### Che cosa serve da te

| In ordine | Che cosa | Perché |
| --- | --- | --- |
| 1 | Un telefono Android, anche in prestito, e il tuo iPhone per un'ora | Velocità, calore, batteria, suoni, dita vere: da qui non si misurano. Sul tuo iPhone: un incontro, poi **Impostazioni > Prova di fluidità > Copia il rapporto**, e mandaci il testo |
| 2 | Ascoltare i suoni, con le cuffie e senza | Nessuno lo ha ancora fatto: sono stati controllati solo i numeri. Non serve giocare: il filmato `OATH-suoni.mp4`, meno di tre minuti, li fa sentire uno dopo l'altro, numerati; in un secondo, `OATH-musiche.mp4`, ci sono le altre musiche e i suoni più rari (li fa `tools/listen.mjs`). Scrivici i numeri che non ti piacciono, e perché |
| 3 | Conti di Google Play e AdMob, identificativo definitivo dell'app, chiave della firma, un server | Senza, il pacchetto per il negozio non si può costruire e niente si può comprare. Passo per passo: [NEGOZI.md](NEGOZI.md) |
| 4 | Una quindicina di persone con un telefono Android | Un conto personale nuovo di Google Play, prima di pubblicare, deve fare una prova chiusa con almeno 12 persone iscritte per 14 giorni di fila. Cercale adesso: due settimane non si accorciano. **CONTROLLA** su `support.google.com/googleplay/android-developer/answer/14151465` se la regola è ancora questa e se vale per il tuo tipo di conto |
| 5 | I tuoi dati per le pagine della legge, e un avvocato che le legga | Oggi c'è scritto che sono una bozza |
| 6 | Le decisioni aperte sulle licenze e sui diritti del gioco | Sono cinque, in fondo a [CREDITS.md](../CREDITS.md) |
| 7 | Il sì per mettere online questa versione | Senza il tuo permesso non parte niente |
| 8 | Due scelte sul gioco | Due potenziamenti per incontro, o uno solo: con tutti gli aiuti un giocatore di bravura normale vince gli incontri più importanti 73 volte su 100 invece di 47 senza attrezzatura, 98 invece di 88 con la migliore (capitolo 10). Il video per rialzarsi dopo un KO, che parte solo se lo chiedi e con il ring fermo: hai chiesto anche niente pubblicità durante l'incontro, quindi serve la tua conferma |

`node tools/ready.mjs`, dalla cartella del gioco, dice in ogni momento che cosa manca e in quale file va.

### In lavorazione adesso, in altre cartelle

- Le app che leggono il calore del telefono e il risparmio energetico, e la versione da negozio provata su un telefono simulato (capitoli 18, 20 e 21).

### Che cosa possiamo ancora fare noi, senza i tuoi conti

- Vedere un annuncio e un video con premio **di prova di Google** su un telefono Android simulato. I numeri di prova sono pubblici, il conto AdMob non serve. Finora non lo ha fatto nessuno.
- Riprovare l'app per iPhone nel simulatore, appena GitHub dà un Mac.
- Le immagini per Google Play e i numeri di questo rapporto, sulla versione finale.

Per le prime due il lavoro va mandato su GitHub: serve il tuo sì.

### Nel gioco, ma non nel tuo documento

- **Gioca con un amico**: con un messaggio funziona già, senza server. Dal vivo è pronto ma spento: provato tra due finestre del browser, mai tra due telefoni veri. Vedi [OATH-RETE.md](OATH-RETE.md).
- **Vetrina e allenamento online**: pronti e spenti insieme ai conti.

### Come si leggono le tabelle

**sì**: c'è, e una prova automatica o una partita nel browser lo ha mostrato funzionare. **a metà**: c'è ma non è stato provato come serve (telefono vero, conti veri, orecchio), oppure ne manca un pezzo. **no**: non c'è. «× 3» vuol dire che la riga raccoglie tre richieste del documento. La percentuale di un capitolo conta 1 per ogni sì, mezzo per ogni «a metà», 0 per ogni no.

| Capitolo | Fatto | Che cosa manca di più | A chi tocca |
| --- | --- | --- | --- |
| 1. Modo di lavorare | 96% | I punti di ripristino non sono su GitHub | noi, con il tuo sì |
| 2. Obiettivo del gioco | 86% | Annunci e acquisti veri, orecchio, fluidità | tu e noi |
| 3. Combattimento | 94% | Fluidità sul telefono, suoni da ascoltare | tu, poi noi |
| 4. Personaggi e animazioni | 100% | Niente di quello che chiede il documento | |
| 5. Carriera | 100% | Niente di quello che chiede il documento | |
| 6. Allenamento | 100% | Niente di quello che chiede il documento | |
| 7. Economia | 94% | Gemme da video e da acquisti: serve la rete | tu |
| 8. Equipaggiamento | 100% | Niente di quello che chiede il documento | |
| 9. Mosse speciali | 100% | Niente di quello che chiede il documento. I suoni vanno ascoltati (capitolo 16) | tu |
| 10. Potenziamenti | 86% | Dire se aiutano troppo, provarli con dita vere | tu |
| 11. KO | 92% | Il video vero | tu |
| 12. Negozio | 91% | Gemme e Monete con soldi veri: spente | tu |
| 13. AdMob | 68% | Conto AdMob, prova con annunci veri | tu |
| 14. Acquisti | 62% | Conto Google Play, server, prova di un pagamento | tu |
| 15. Interfaccia | 97% | Vederla fluida su un telefono Android | tu |
| 16. Audio | 59% | Qualcuno che ascolti | tu, poi noi |
| 17. Salvataggi | 96% | Un aggiornamento vero dell'app | tu e noi |
| 18. Prestazioni | 62% | Tutte le misure su telefoni veri | tu, poi noi |
| 19. Privacy e requisiti | 70% | Avvocato, licenze, diritti del gioco, immagini | tu e noi |
| 20. Prove | 88% | Telefoni veri, prove sulla versione finale, l'app per iPhone | tu e noi |
| 21. Versione per il negozio | 75% | Pacchetto firmato | tu |
| 22. Condizioni per finire | 69% | Dieci condizioni su sedici sono a metà | tu e noi |
| 23. Questo rapporto | 89% | Numeri della versione finale | noi |

---

## 1. Modo di lavorare

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Analisi del progetto, del motore, dei sistemi e di quello che manca | sì × 4 | [RAPPORTO-TECNICO.md](RAPPORTO-TECNICO.md), [OATH-FASE-1.md](OATH-FASE-1.md), [COMMERCIALE.md](COMMERCIALE.md) |
| Prove esistenti eseguite prima e dopo | sì | [REGISTRO.md](REGISTRO.md) |
| Punto di ripristino e ramo di lavoro | a metà | I segni `ripristino-2026-12-27` e `ripristino-2026-12-28` ci sono, ma solo nella copia di lavoro: su GitHub vanno mandati |
| Codice che funziona protetto, nessuna funzione tolta, motore non cambiato | sì × 3 | JavaScript e three.js, come prima. Le parti unite sono state confrontate riga per riga ([REGISTRO.md](REGISTRO.md)). Le carriere vecchie si aprono: `tests/saves.test.mjs` |
| Avanti senza fermarsi al piano | sì | I capitoli che seguono |
| Niente pulsanti finti o schermate dimostrative | sì | Quello che non può funzionare non si vede: senza rete pubblicitaria i pulsanti dei video non esistono, senza server la Vetrina non compare |
| Scritto che cosa non si può fare da qui | sì | Questo rapporto e `tools/ready.mjs` |

**Percentuale: 96%.** Manca di mandare i punti di ripristino su GitHub, e serve il tuo sì.

## 2. Obiettivo del gioco

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Carriera, combattimenti completi, tornei, allenamenti, crescita del pugile | sì × 5 | Capitoli 3, 5 e 6 |
| Avversari con intelligenza artificiale, difficoltà che cresce | sì × 2 | Capitolo 5 |
| Attrezzatura da comprare, mosse speciali, Monete e gemme, negozio | sì × 4 | Capitoli 7, 8, 9 e 12 |
| Salvataggio, interfaccia per il telefono | sì × 2 | Capitoli 15 e 17 |
| Pubblicità AdMob, acquisti nell'app | a metà × 2 | Scritti e spenti: capitoli 13 e 14 |
| Audio realistico | a metà | Nessuno lo ha ancora ascoltato |
| Animazioni fluide | a metà | Una misura sola, dal tuo video: circa 38-47 immagini al secondo invece di 60, con una versione di prima e mentre lo schermo veniva registrato |
| Divertente anche senza spendere | a metà | Senza comprare niente si arriva fino all'ultimo incontro: `tests/deck.test.mjs`. Se è divertente lo puoi dire solo tu |

**Percentuale: 86%.** È il riassunto degli altri capitoli e non entra nel totale.

## 3. Sistema di combattimento

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Diretto, gancio, montante e pugno basso con le due mani, schivata in basso a destra, parata in basso a sinistra | sì × 8 | `web/src/thumbs.js`, `web/src/flow.js`, `web/src/input.js`. Il documento dice «diagonale» per il gancio: hai confermato che è orizzontale, e così è ([COMANDI-5.md](COMANDI-5.md)) |
| I due pollici insieme | sì | `tests/dual.test.mjs` prova tutto quello che può fare uno con tutto quello che può fare l'altro |
| Un'animazione per ogni pugno | sì | `web/src/moves.js`, `web/src/anim.js` |
| Collisioni precise, impatti riconosciuti | sì × 2 | `web/src/sim.js`: conta la distanza, la strada del guantone e l'altezza. `tests/moves.test.mjs`, `tests/sim.test.mjs` |
| Reazioni fisiche del corpo | sì | `web/src/ragdoll.js` |
| Parate, schivate, contrattacchi, combinazioni | sì × 4 | `web/src/sim.js`, `web/src/combos.js` |
| Fiato, danni alla testa e al corpo, barre della salute | sì × 3 | `web/src/sim.js`, `web/src/hud.js` |
| Atterramento e KO, rallentamenti | sì × 2 | `web/src/camera.js`, `web/src/bout.js` |
| Effetti visivi e sonori degli impatti | a metà | `web/src/fx.js`, `web/src/audio.js`. Gancio e montante hanno ora un suono loro, ma nessuno li ha ascoltati |
| Ogni pugno convincente da vedere e da sentire | a metà | Per la stessa ragione. È anche un giudizio, ed è tuo |
| Fluido e reattivo | a metà | Dopo le correzioni nessuno ha più misurato il gioco su un telefono: serve il testo della Prova di fluidità |

**Percentuale: 94%.** Le regole ci sono tutte e sono provate da incontri interi giocati dal computer. Manca un telefono vero, con le orecchie e le dita di qualcuno.

## 4. Personaggi e animazioni

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Modelli in 3D, proporzioni credibili, volti e corporature diversi | sì × 3 | 62 pugili: `web/assets/boxers.js`, `web/assets/boxers2.js`. Sono tutti rielaborati dallo stesso corpo di base, con licenza libera |
| Abbigliamento, guantoni, scarpe, pantaloncini | sì × 4 | `web/src/gear.js`, `web/src/kit.js`; `tests/body.test.mjs` |
| Animazioni di combattimento, vittoria e sconfitta, KO, rialzata, allenamento | sì × 5 | `web/src/anim.js`, `web/src/poses.js` |
| Ingresso sul ring | sì | I due escono dai loro angoli e arrivano camminando ai loro posti. Nelle grandi serate la sala è al buio e una lampada segue chi entra: `web/src/entrance.js`, `tests/entrance.test.mjs` |
| Niente movimenti meccanici, tic e scatti | sì | `tests/motion.test.mjs` controlla che nessuna giuntura salti, `tests/entrance.test.mjs` che chi aspetta sul ring non sia né fermo né pieno di tic. L'angolo che si vede nel menu è rimasto com'era |
| Passaggi morbidi, corpo e colpi sempre d'accordo | sì | `tests/motion.test.mjs`, `tests/view.test.mjs` |
| Nessun modello provvisorio | sì | [GRAFICA.md](GRAFICA.md) |

**Percentuale: 100%.** Due cose da sapere: i movimenti li calcola il programma, non sono ripresi da atleti veri; l'arbitro non si vede, e il documento non lo chiede.

## 5. Carriera

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Le cinque divisioni | sì | `web/src/divisions.js`: 82 incontri diversi in tutto |
| In ognuna avversari, schede, statistiche, obiettivi, premi, crescita, incontri speciali, un campione finale | sì × 8 | `web/src/pages-career.js`; `tests/divisions.test.mjs`, `tests/pages.test.mjs` |
| Tornei in ogni divisione | sì | Sono otto, almeno uno in ogni divisione. Quello dell'ultima si apre con il titolo mondiale: `tests/divisions.test.mjs`, `tests/lastcup.test.mjs` |
| Uno stile e una testa per ogni avversario | sì | `web/src/brain.js`, `web/src/traits.js`; `tests/mind.test.mjs` |
| L'avversario usa pugni, combinazioni, parate, schivate e contrattacchi | sì | `tests/mind.test.mjs`, `tests/moves.test.mjs` |
| Difficoltà che cresce | sì | Misurata con giocatori automatici di bravura diversa: `tests/ladder.mjs`, `tests/balance.mjs` |
| Nessun acquisto obbligatorio | sì | I 42 incontri che servono per arrivare all'ultimo, uno per uno, vinti entro sei tentativi da un giocatore automatico di bravura normale. Non aveva niente addosso, neanche i pezzi che si vincono, e di mosse solo quelle imparate fin lì: `tests/deck.test.mjs` |
| Una crescita, non una lista di incontri | sì | Mappa del mondo, titoli, sfide, libro della carriera, stagioni: `tests/world.test.mjs`, `tests/life.test.mjs` |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Il torneo dell'ultima divisione è facoltativo, come le stagioni: per arrivare all'ultimo incontro non serve. Lo ha giocato fino in fondo solo un giocatore automatico: [FASE-8.md](FASE-8.md).

## 6. Allenamento

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Sacco pesante, sacco veloce, corda, sparring, allenamento fisico | sì × 5 | Undici esercizi in tutto; corsa, corda e circuito stanno sotto «Allenamento fisico»: `web/src/games.js` |
| Tutti giocabili, ognuno migliora qualità sue | sì × 2 | `tests/drills.test.mjs`, `tests/fast.test.mjs`, `tests/sparring.test.mjs`, `tests/run.test.mjs`, `tests/circuit.test.mjs` |
| Premi, esperienza, obiettivi, livelli | sì × 4 | `tests/training.test.mjs`, `tests/gym.test.mjs`. Chi non si impegna non prende niente: `tests/honest.test.mjs` |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Su un telefono Android vero non è stato provato: è contato nel capitolo 18.

## 7. Economia

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Monete: si guadagnano giocando, comprano oggetti e potenziamenti, sedute e mosse, si spendono durante l'incontro | sì × 4 | `web/src/economy.js` ha i numeri, `web/src/wallet.js` le regole |
| Gemme: valuta rara, arrivano da premi speciali, servono per oggetti, mosse e rialzate | sì × 3 | Come sopra |
| Gemme dai video premiati, gemme comprate | a metà × 2 | Scritte e spente: serve la rete pubblicitaria e serve il negozio vero |
| Si va avanti senza pagare | sì | `tests/economy.test.mjs` |
| Missioni del giorno e della settimana, premi per vittorie, tornei e carriera, traguardi, accesso | sì × 7 | Pagina «Ricompense»: `web/src/pages-money.js`. Una volta sola ciascuno, anche con due tocchi veloci o cambiando la data |

**Percentuale: 94%.** Tutto in una pagina: [ECONOMIA.md](ECONOMIA.md).

## 8. Equipaggiamento

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Guantoni: potenza, precisione, velocità | sì × 3 | `web/src/career.js`; `tests/equipment.test.mjs` |
| Pantaloncini: salute, resistenza, recupero | sì × 3 | Come sopra |
| Stivali: velocità, schivata, equilibrio | sì × 3 | Come sopra |
| Quattro rarità | sì | Comune, raro, epico, leggendario |
| Modelli, materiali e colori | sì | La forma è una per tipo: cambiano materiali, colori e disegni. Le fasce si vedono solo nel negozio e in Personalizzazione: sul ring stanno sotto i guantoni |
| Bonus che funzionano davvero | sì | Ognuno cambia un numero dell'incontro, e chi non ha niente addosso combatte come prima: `tests/ring.test.mjs` |
| Si vede addosso al proprio pugile | sì | `tests/equipment.test.mjs`, `tests/body.test.mjs` |
| Confronto, inventario, indossare e togliere | sì × 4 | Prima di indossare un pezzo si legge che cosa cambia: `web/src/pages-career.js` |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Sagome diverse per lo stesso tipo di pezzo sarebbero un lavoro in più.

## 9. Mosse speciali

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Animazioni dedicate | sì | 17 mosse speciali e 9 finali: `web/src/specials.js`, `web/src/moves.js`. Alcune serie e quasi tutte le finali cominciano con i pugni normali; l'ultimo colpo è sempre solo loro |
| Effetti visivi | sì | Ogni famiglia lascia un segno suo, nel colore di quello che la mossa fa all'avversario: `web/src/signs.js`, `tests/signs.test.mjs`. Le finali hanno anche inquadrature loro |
| Effetti sonori | sì | Ogni famiglia di mosse ha due suoni suoi: uno la annuncia quando parte e finisce prima del colpo, l'altro è il colpo che arriva. `web/src/audio.js`, `web/src/app-ring.js`, `tests/calls.test.mjs`: [FIGHTFLOW.md](FIGHTFLOW.md#il-suono-di-ogni-mossa). **Gli annunci non li ha ancora ascoltati nessuno**: sono diversi secondo le misure, anche dall'altoparlante di un telefono |
| Danno, fiato, condizioni, tempo di recupero | sì × 4 | Si leggono nella pagina di ogni mossa: `tests/specials.test.mjs` |
| Si ottengono con Monete e gemme, e con sfide e tornei | sì × 2 | `tests/deck.test.mjs`, `tests/divisions.test.mjs` |
| Funzioni tattiche diverse | sì | Le occasioni sono sei: quattro difese e due modi di chiudere una combinazione. Per ognuna ci sono due o tre mosse con effetti diversi, e scegli tu quale usare: [FIGHTFLOW.md](FIGHTFLOW.md) |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Se i suoni sono belli, e se una persona riconosce la mossa a occhi chiusi, lo può dire solo un orecchio: quel giudizio è contato nel capitolo 16.

## 10. Potenziamenti durante l'incontro

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Vita, fiato, barra speciale, adrenalina | sì × 4 | `web/src/boosts.js` |
| Limitati e bilanciati | a metà | Due per incontro. Quanto aiutano è misurato qui sotto; se è troppo o va bene lo decidi tu |
| Non interrompono le animazioni | sì | `tests/ring.test.mjs` |
| Non disturbano i comandi | a metà | Il segno è fuori dalla zona dei pugni: provato a dieci misure di schermo ([REGISTRO.md](REGISTRO.md)) e in `tests/ringside.test.mjs`. Con dita vere mai |

**Percentuale: 86%.**

Quante volte su 100 vince un giocatore automatico di bravura normale, senza mosse speciali, in sei degli incontri più importanti (i titoli di Europa, Stati Uniti e Asia, il mondiale, un campione di categoria e l'ultimo):

| Che cosa usa | Senza niente addosso | Con la migliore attrezzatura |
| --- | --- | --- |
| Niente | 47 | 88 |
| Due potenziamenti | circa 50 | circa 95 |
| La rialzata dopo il KO | 61 | 97 |
| Tutto insieme | 73 | 98 |

Sono almeno 180 incontri per ogni numero: qualche punto in più o in meno è caso. La prima colonna si rifà con `node tests/worth.mjs 30 titles average '{}'`; per la seconda al posto di `{}` si scrive il massimo che ogni bonus può dare, che sta in `web/src/economy.js` alla voce `caps`.

## 11. KO

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Schermata cinematografica | sì | `web/src/pages-ring.js`, `web/src/app-ring.js` |
| Rialzata con un video | a metà | Funziona con una rete finta: `tests/kill.test.mjs`, `tests/ringside.test.mjs`. Mai con un video vero |
| Rialzata con le gemme, rinuncia | sì × 2 | Come sopra |
| Una volta sola per incontro | sì | `tests/ring.test.mjs` |
| Lo stato dell'incontro si salva | sì | Si può chiudere il gioco sulla pagina del KO e riprendere: `tests/kill.test.mjs` |

**Percentuale: 92%.**

## 12. Negozio

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Guantoni, pantaloncini, stivali, mosse speciali | sì × 4 | `web/src/pages-money.js` |
| Monete e gemme con soldi veri | a metà × 2 | Pronte e spente: si accendono con il server e il conto di Google Play |
| Pacchetti, offerte | sì × 2 | In Monete o in gemme. Un'offerta a settimana, senza un tempo che scorre |
| Prezzo, contenuto e statistiche sempre visibili | sì | `tests/pages.test.mjs`. Dove si potranno comprare gemme, ogni prezzo in gemme dice anche quanto vale circa in euro, nella Vetrina, nel negozio della carriera e sulla pagina del KO: `tests/figure.test.mjs`. In un caso non lo dice: problema 9 |
| Prezzi in un posto solo | sì | `web/src/economy.js` per la carriera, `server/config.js` per i soldi veri. Quando ci sarà un server si potranno cambiare a distanza, con dei limiti |
| Niente acquisti a sorpresa | sì | Di ogni cosa si vede prima che cosa si riceve |

**Percentuale: 91%.**

## 13. Google AdMob

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| AdMob dentro l'app Android | a metà | `android/app/src/main/kotlin/oath/ring/Ads.kt`, con la libreria di Google. Si compila. Non ha mai mostrato nessun annuncio, neanche quelli di prova di Google: le prove sui telefoni simulati rispondono «meno di 14 anni», e così gli annunci non partono |
| Video per rialzarsi, per raddoppiare, per un premio | a metà × 3 | `web/src/ads.js`, `web/src/clips.js`, provati con un'app finta: `tests/ends.test.mjs`, `tests/seams.test.mjs` |
| Annuncio a tutto schermo solo nei passaggi giusti | a metà | Dopo un incontro, tornando in palestra; mai nei primi due, mai dopo una cintura: `tests/ads.test.mjs` |
| Niente pubblicità durante il combattimento | sì | `tests/ads.test.mjs` |
| Numeri di prova in sviluppo, nessun numero inventato nel progetto, sostituzione pronta | sì × 3 | `android/gradle.properties`. Senza i numeri veri la versione da negozio si ferma da sola. La macchina di GitHub ne usa di finti, solo per provare a costruirla |
| Premio solo dopo la conferma | a metà | Provato con l'app finta; mai con la risposta vera di Google |
| Errori, rete assente, annuncio che non c'è | a metà | Come sopra |

**Percentuale: 68%.** Il codice c'è, le prove che contano no. Un annuncio di prova di Google si può far comparire anche da qui; per quelli veri serve il tuo conto AdMob. Guida: [NEGOZI.md](NEGOZI.md), passo 5.

## 14. Acquisti nell'app

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Sistema ufficiale di Android | a metà | `android/app/src/main/kotlin/oath/ring/Store.kt`. Si compila; non ha mai parlato con Google Play |
| Pacchetti di gemme, di Monete, di attrezzatura, offerte premium | a metà × 4 | `server/config.js`, spenti. Per la carriera con soldi veri si comprano solo gemme e Monete: l'attrezzatura si paga poi con quelle |
| Verifica, conferma, interruzioni, ripristino, niente doppioni | a metà × 5 | Provati contro una Google finta: `tests/pay-google.test.mjs`, `tests/till.test.mjs`, `tests/ends.test.mjs`, `tests/links.test.mjs` |
| Nessun pagamento finto passato per vero, nessuna credenziale inventata | sì × 2 | I segreti non stanno in nessun file: [NEGOZI.md](NEGOZI.md), «La regola delle chiavi» |
| Server pronto, e scritto che cosa lo blocca | sì | [server/README.md](../server/README.md). Su internet c'è solo quello di prova, per le sfide dal vivo: conti e acquisti lì non sono mai stati provati |

**Percentuale: 62%.** Oggi non si può comprare niente. Servono Google Play, il server con i conti e un acquisto vero di pochi euro.

## 15. Interfaccia e grafica

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Pagina principale, Profilo, Carriera, Palestra, Equipaggiamento, Inventario, Negozio, Mosse speciali, Tornei, Risultati, Ricompense, KO, Impostazioni | sì × 13 | `web/src/pages.js`, `web/src/pages-career.js`, `web/src/pages-money.js`, `web/src/pages-ring.js`; `tests/pages.test.mjs` disegna quelle della carriera con salvataggi di ogni tipo. Nel gioco l'equipaggiamento si chiama «Attrezzatura» |
| Pensata per il telefono, facile da girare | sì | Guardata nel browser in verticale, in orizzontale, su tablet e su uno schermo piccolo |
| Fluida e leggibile | a metà | Leggibile sì; la fluidità dei menu su un Android vero non è mai stata misurata |
| Identità grafica originale | sì | [MENU.md](MENU.md), [GRAFICA.md](GRAFICA.md) |

**Percentuale: 97%.**

## 16. Audio e atmosfera

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Pugni, impatti su guantoni e corpo, passi, pubblico, le sue reazioni, campanella, musiche di menu e di ingresso, allenamenti | a metà × 9 | Ci sono tutti: `web/src/audio.js`, `web/src/lobbysound.js`. **Nessuno ha ancora ascoltato quelli nuovi**: `tests/sound.test.mjs` controlla solo che partano, dove vanno e quanto sono forti. Da ascoltare ci sono anche i cinque annunci delle mosse speciali (capitolo 9) |
| Originali o con licenza | sì | Li genera il programma: nessuna registrazione di altri |
| Volumi separati per musica, effetti e ambiente | sì | Impostazioni; `tests/sound.test.mjs` |

**Percentuale: 59%.** Annunciatore: il documento lo chiede solo se esistono registrazioni autorizzate. Non ne abbiamo, quindi i nomi si leggono e basta, e la riga non è nel conto.

## 17. Salvataggi e affidabilità

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Profilo, Monete, gemme, statistiche, inventario, attrezzatura, carriera, allenamenti, mosse, premi, impostazioni | sì × 11 | `web/src/career.js`; `tests/career.test.mjs`, `tests/saves.test.mjs` |
| Chiusure improvvise, errori, ripresa | sì | Anche a metà di un incontro: `web/src/kept.js`, `tests/kill.test.mjs`. Una carriera rovinata si riprende dalla copia più avanti |
| Dati con un numero di versione, passaggio dalle versioni vecchie | sì | Versione 3; le carriere della 1 e della 2 si aprono |
| Niente perso dopo un aggiornamento | a metà | Provato nel browser e nelle prove delle due app. Un'app aggiornata davvero dal negozio non l'ha mai vista nessuno |

**Percentuale: 96%.**

## 18. Prestazioni e compatibilità

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Immagini al secondo | a metà | Una sola misura da un telefono vero, dal video del tuo iPhone, con una versione di prima: 38-47. Su Android nessuna |
| Memoria | a metà | Misurata nel browser: [GRAFICA.md](GRAFICA.md). Su telefoni con poca memoria mai |
| Tempi di caricamento | a metà | Misurati al computer, senza scheda grafica: circa 9 secondi |
| Consumo della batteria | no | Serve un telefono |
| Temperatura | no | Serve un telefono. Oggi il gioco non la legge |
| Stabilità | a metà | Una carriera nuova, una vecchia e una finita percorse fino in fondo nel browser da un giocatore automatico, prima di unire la grafica ([REGISTRO.md](REGISTRO.md)). Su un telefono mai |
| Risoluzioni e dimensioni diverse | sì × 2 | Dal telefono più piccolo al tablet, nel browser |
| Schermi con il taglio in alto | a metà | Solo con margini simulati |
| Tocco | a metà | Dita simulate |
| Qualità grafica che si sceglie | sì | Automatica, Leggera o Alta. I livelli dentro sono quattro e l'automatica li percorre da sola, alleggerendo solo se serve: `tests/pace.test.mjs`, `tests/quality.test.mjs` |
| I comandi vengono prima degli effetti | sì | [COMANDI-4.md](COMANDI-4.md) |
| Pronto per iPhone | sì | L'app c'è già in `ios/`, e non blocca quella Android |

**Percentuale: 62%.** È il capitolo che dipende di più da un telefono vero.

## 19. Privacy e requisiti commerciali

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Identificativo dell'app configurabile | sì | `android/gradle.properties`, `ios/Config/App.xcconfig`. Quello definitivo lo scegli tu |
| Icona, prima immagine all'apertura | sì × 2 | `store/play/img/icon-512.png`, `android/app/src/main/res` |
| Nome e descrizione | sì | `store/play`, in italiano e in inglese. Ogni numero, scritto in cifre o in lettere, è contato dal codice: `tests/store.test.mjs` |
| Immagini della pagina | a metà | `tools/store_shots.mjs` le fa da solo e controlla le misure. **[da rifare sulla versione finale]**: oggi non ce n'è nessuna nel progetto |
| Materiale promozionale | a metà | L'immagine in evidenza la fa lo stesso programma. Il filmato, orizzontale e verticale, in italiano e in inglese, lo fa `tools/film.mjs` sulle macchine di GitHub (`.github/workflows/oath-film.yml`) e lo lascia in una bozza privata di nome `oath-film` **[da fare e da guardare sulla versione finale]** |
| Informativa sulla privacy | a metà | `web/src/legal.js`, `server/legale`. Bozza: mancano i tuoi dati e la lettura di un avvocato |
| Consenso alla pubblicità | a metà | `web/src/privacy.js`, `android/app/src/main/kotlin/oath/ring/Consent.kt`. La finestra vera di Google non si è mai vista |
| Dichiarazioni sui dati, classificazione dei contenuti | a metà × 2 | Bozze in [risposte.md](../store/play/risposte.md), ognuna con il posto del codice che la rende vera. Le confermi tu |
| Configurazione di annunci e acquisti | a metà × 2 | Le guide ci sono: [NEGOZI.md](NEGOZI.md). I conti no |
| Licenze verificate | a metà | [CREDITS.md](../CREDITS.md): quello che si poteva provare è provato. La pagina «Crediti e licenze» ha il testo delle licenze che lo chiedono; delle 123 librerie che stanno dentro l'app per Android c'è la licenza di ognuna, letta dalle macchine di GitHub il 29 dicembre; di quelle dell'app per iPhone c'è per ora solo il nome, perché il Mac di GitHub non ha ancora risposto. Restano cinque punti da confermare, tra cui di chi sono i diritti del gioco |
| Documentazione tecnica | sì | La cartella `docs/` e i tre README |
| Niente dichiarazioni inventate | sì | Quello che non è verificato è scritto come tale |

**Percentuale: 70%.**

## 20. Prove

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Prove automatiche per combattimenti, tocco, animazioni, collisioni, avversari, KO, rialzata, Monete, gemme, inventario, attrezzatura, allenamenti, carriera, negozio, salvataggi | sì × 15 | Cartella `tests/`: **<!-- prove -->1566 prove, 0 fallite** **[da rifare sulla versione finale]** |
| Prove automatiche per pubblicità e acquisti | a metà × 2 | Ci sono, contro negozi e annunci finti |
| Eseguite tutte, errori corretti | a metà | Quelle del computer sì, e [REGISTRO.md](REGISTRO.md) dice quali difetti hanno trovato. Una di quelle dell'app per iPhone è fallita, e la sua correzione non è mai stata provata: vedi sotto |
| Versione di prova e versione da negozio costruite | a metà | Le costruiscono le macchine di GitHub (`.github/workflows/oath-android.yml`), quella da negozio con numeri inventati, senza firma e senza il controllo finale di Android per le versioni da negozio. L'ultima volta è andato tutto bene: 28 dicembre, versione `93bb5a8`, che non aveva ancora la grafica e le pagine nuove, i potenziamenti e la rialzata sul ring, l'incontro ripreso e i suoni nuovi. Il pacchetto per il negozio si costruisce, e l'app che esce da uno fatto allo stesso modo si è aperta su un Android 16 simulato (29 dicembre, `3dfcbfc`). **[da rifare sulla versione finale]** |
| Provata su dispositivi Android | a metà | Solo su telefoni simulati, con la stessa versione `93bb5a8`: su Android 16 l'app di prova si apre, si combatte per dieci secondi, si gira lo schermo e il gioco riparte con la carriera; su Android 7 dice di aggiornare il componente che manca. Nessun telefono vero |

**Percentuale: 88%.** L'app per iPhone nel simulatore ha passato tutte le prove una volta, il 27 dicembre (`e64ddbb`). Il 28, sulla `93bb5a8`, è fallita due volte la stessa prova, quella che chiude e riapre l'app; il resto è passato. La causa probabile è il simulatore, che disegna senza scheda grafica. La correzione è scritta (`a1704a6`) ma non è mai stata provata: in sedici tentativi GitHub non ha dato un Mac.

## 21. Versione per il negozio

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| 1. Progetto completo e funzionante | a metà | Funziona; mancano le cose di questo rapporto |
| 2. Codice organizzato | sì | [README.md](../README.md), «Cartelle» |
| 3. Materiali e licenze documentati | a metà | [CREDITS.md](../CREDITS.md), con i suoi cinque punti aperti |
| 4. App Android di prova | a metà | La prepara GitHub in una bozza che vede solo chi può scrivere nel progetto, di nome `oath-android-prova`. L'ultima è della versione `93bb5a8`, senza le novità elencate al capitolo 20 **[da rifare sulla versione finale]** |
| 5. Pacchetto `.aab` per Google Play | no | Servono il nome definitivo, i numeri di AdMob e la tua chiave. Quello di prova, senza firma, si costruisce. L'app che esce da un pacchetto fatto allo stesso modo si è aperta su un Android 16 simulato (29 dicembre, `3dfcbfc`) |
| 6. Configurazione della versione da negozio | sì | `android/app/build.gradle.kts`, con le regole che la fermano se manca un dato |
| 7. Prove automatiche | sì | Capitolo 20 |
| 8. Istruzioni per installare e compilare | sì | [README.md](../README.md), [android/README.md](../android/README.md) |
| 9. Guida per AdMob | sì | [NEGOZI.md](NEGOZI.md), passo 5 |
| 10. Guida per gli acquisti | sì | [NEGOZI.md](NEGOZI.md), passi 8 e 9 |
| 11. Materiale per la pagina di Google Play | a metà | Testi, risposte e icona pronti; le immagini si fanno sulla versione finale |
| 12. Elenco preciso di quello che manca fuori da qui | sì | `node tools/ready.mjs` |

**Percentuale: 75%.**

## 22. Quando si può dire finito

| Condizione | Stato | Perché |
| --- | --- | --- |
| La carriera è giocabile | sì | Capitolo 5 |
| I combattimenti funzionano | sì | Capitolo 3. A metà lì ci sono i suoni e la fluidità, non le regole |
| L'intelligenza degli avversari funziona | sì | Capitolo 5 |
| Allenamento e crescita funzionano | sì | Capitolo 6 |
| Monete e gemme funzionano | a metà | Quelle che si guadagnano giocando sì. Le gemme dei video e quelle comprate sono scritte e spente |
| Attrezzatura e bonus funzionano | sì | Capitolo 8 |
| Mosse speciali funzionano | sì | Capitolo 9. I suoni che le annunciano ci sono e vanno ascoltati |
| Il negozio funziona | a metà | Quello della carriera sì. Quello con soldi veri è spento e non è mai stato provato con un negozio vero |
| Salvataggi verificati | a metà | Sì nel browser e nelle prove delle app. Un'app aggiornata davvero dal negozio non l'ha mai vista nessuno, e su iPhone la prova che chiude e riapre l'app non passa |
| Pubblicità integrata e provata | a metà | Integrata; mai provata con Google |
| Acquisti integrati e provabili | a metà | Integrati; si possono provare quando ci sono i conti |
| Nessun errore grave noto | a metà | Niente che fermi il gioco, che si sappia. La fluidità del tuo video non ha ancora una spiegazione; per la prova dell'app per iPhone che non passa c'è una causa probabile e una correzione mai provata |
| Versione da negozio costruita | a metà | Con numeri inventati e senza firma. Una fatta allo stesso modo si è aperta, ma solo su un Android 16 simulato |
| Prove eseguite | a metà | Quelle del computer sì. Mancano i telefoni veri, e le due app con la versione di adesso |
| Materiali e licenze verificati | a metà | Cinque punti da confermare |
| Documenti e requisiti del negozio pronti | a metà | Bozze da confermare, immagini da fare |

**Percentuale: 69%.** Ma qui la percentuale conta poco: il documento chiede tutte e sedici, e dieci sono a metà. Per questo il gioco **non è finito**. Qui una condizione è «sì» solo se quello che resta a metà nel suo capitolo è come si vede o si sente, e non se funziona.

## 23. Questo rapporto

| Richiesta | Stato | Dove |
| --- | --- | --- |
| Percentuale reale | sì | In alto, con il conto in fondo |
| Che cosa c'è, che cosa manca | sì × 2 | Capitoli da 1 a 22 |
| File creati e modificati | sì | Qui sotto |
| Prove e risultati | a metà | Capitolo 20 **[da rifare sulla versione finale]** |
| Versioni costruite e dove sono | a metà | Capitolo 21 **[da rifare sulla versione finale]** |
| Problemi ancora presenti | sì | Qui sotto |
| Che cosa dipende da altri | sì | «Che cosa serve da te», in alto |
| Passaggi per pubblicare su Google Play | sì | [android/README.md](../android/README.md), «Play Console, in quest'ordine» |

**Percentuale: 89%.**

---

## File creati e modificati

Dal punto di ripristino del 27 dicembre: **<!-- file -->73 file nuovi e 287 cambiati** **[da rifare sulla versione finale]**. L'elenco preciso lo dà `git diff --stat ripristino-2026-12-27 HEAD -- games/ultimo-gong`, e il perché di ogni parte è in [REGISTRO.md](REGISTRO.md).

| Cartella | Che cosa è cambiato |
| --- | --- |
| `web/src/` | Divisioni, economia, missioni, negozio e inventario della carriera, potenziamenti, KO con rialzata, incontro ripreso, sfida dal vivo, suoni, grafica di pugili, guantoni e sale, licenze |
| `web/assets/` | 134 manifesti rifatti, una maschera, una licenza. Pugili, guantoni e sale sono cambiati nel codice, in `web/src/` |
| `server/` | Stanze per le sfide dal vivo, Monete comprate portate in carriera, regole dei rimborsi, numeri della carriera che si cambiano a distanza. Conti, acquisti e il resto dei rimborsi erano già scritti prima |
| `android/`, `ios/` | Prove, istruzioni e nomi dei prodotti. Il codice di annunci, consenso, acquisti e salvataggio era già scritto prima di questo punto |
| `tests/` | Una prova per ogni parte |
| `store/`, `tools/` | Pagina di Google Play, immagini, icona, elenco di quello che manca |

## Problemi ancora presenti

1. Nel tuo video il gioco va a circa 38-47 immagini al secondo, e non sappiamo perché. Era una versione di prima e lo schermo veniva registrato: dopo le correzioni nessuno lo ha più misurato.
2. L'apertura è più lunga di prima: circa 9 secondi contro 6, misurati al computer senza scheda grafica.
3. I suoni nuovi non li ha ascoltati nessuno, e nessun controller vero è mai stato collegato.
4. L'app per iPhone nel simulatore: la prova che la chiude e la riapre è fallita due volte su due, il 28 dicembre. Tutte le altre sono passate. La causa probabile è il simulatore, che disegna senza scheda grafica; la correzione è scritta e non è mai stata provata (capitolo 20).
5. L'ingresso sul ring, i segni delle mosse speciali e chi aspetta fermo sono stati guardati solo al computer: su un telefono vero non li ha visti nessuno.
6. Le app non leggono ancora il calore del telefono: il gioco si alleggerisce solo quando è in ritardo.
7. Se carichi una versione senza conti e acquisti, l'informativa va riscritta per quella: i testi di oggi ne parlano.
8. Cinque punti sulle licenze da confermare, tra cui il nome del gioco mai cercato nei registri dei marchi, il progetto pubblico con una licenza che permette a tutti di copiarlo, e i diritti del gioco che non sono scritti da nessuna parte.
9. Dove si potranno comprare gemme, un prezzo in gemme dice anche quanto vale circa in euro: nella Vetrina, nel negozio della carriera, nella domanda prima di pagare e sulla pagina del KO. Nel browser, in carriera, non lo dice a chi non ha ancora un profilo online: lì il prezzo lo sa solo il profilo, e il gioco da solo non lo crea. Nelle app lo dice a tutti. **CONTROLLA** con l'avvocato se la legge chiede di più.
10. Nessun annuncio è mai comparso sullo schermo di un telefono, neanche simulato e neanche di prova (capitolo 13).

## Come è fatto il conto

- Ogni capitolo è diviso nelle richieste scritte nel tuo documento. Un sì vale 1, un «a metà» vale mezzo, un no vale 0. La percentuale è la somma divisa per il numero delle richieste.
- In alto i totali sono due. Il primo conta solo i sì: è quello da guardare per sapere che cosa c'è davvero. Il secondo aggiunge mezzo per ogni «a metà».
- «A metà» comprende tutto quello che è scritto e provato solo con sostituti: negozi finti, annunci finti, dita simulate. Per questo AdMob e acquisti sono bassi anche se il codice c'è.
- L'orecchio che manca è contato nei capitoli 3 e 16. Nel capitolo 9 gli annunci delle mosse valgono un sì, perché ci sono e le prove li mostrano al loro posto, e la riga dice che nessuno li ha ancora ascoltati.
- I due totali sono la media dei capitoli dal 3 al 21, con lo stesso peso. I capitoli 1, 2, 22 e 23 sono regole o riassunti e restano fuori, per non contare due volte.
- Il conto lo rifà `node --test tests/report.test.mjs`: se cambi uno stato, dice quale percentuale va corretta. Il numero delle prove e quello dei file invece sono copiati a mano dall'ultima volta: quella prova guarda solo che qui e in [REGISTRO.md](REGISTRO.md) ci sia lo stesso.
- Un totale alto non vuol dire che manca poco: quello che resta è proprio la parte che decide se il gioco può andare nei negozi, e in gran parte non dipende dal codice.
