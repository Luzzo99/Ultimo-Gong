# Oath of the Ring: rapporto finale

**Bozza del 29 dicembre 2026, sulla versione di lavoro `6534d18`.** È il rapporto chiesto dal capitolo 23 del tuo documento. Tutte le parti del gioco stanno insieme in questa versione. Si prova a un indirizzo a parte: sul sito non c'è, e non è in nessun negozio. Mancano gli ultimi giri di prove: le righe con il segno **[da rifare sulla versione finale]** vanno scritte di nuovo quando finiscono.

Due cose da sapere prima di leggere. I codici di sette lettere e numeri, come quello qui sopra, sono i nomi che il progetto dà alle copie del gioco: dicono quale copia è stata provata. I nomi come `tests/deck.test.mjs` sono i file dove guardare per controllare una frase. Servono a chi verifica: tu li puoi saltare.

## In breve

- **Il gioco si gioca tutto**: carriera, allenamenti, negozio, missioni, salvataggi. Nessun incontro chiede di spendere: i 42 incontri che servono per arrivare all'ultimo li ha vinti tutti, entro sei tentativi ciascuno, un giocatore automatico di bravura normale, senza comprare niente e senza niente addosso.
- **Non è pronto per essere venduto.** Mancano cose essenziali: nessuna delle due app è mai stata su un telefono vero, gli annunci visti finora sono solo quelli di prova di Google su un telefono simulato, nessun acquisto è mai passato da Google, il giudizio sui suoni nuovi manca, i testi della legge non li ha letti un avvocato, e il pacchetto firmato per Google Play non si può fare senza i tuoi dati.
- **Costruito e provato fino in fondo: <!-- pieno -->76%. Contando mezzo quello che è a metà: <!-- totale -->88%.** Il conto è spiegato in fondo.
- **Condizioni per dire «pronto per la vendita» (capitolo 22): ne sono rispettate <!-- condizioni -->7 su 16.** Le altre nove sono a metà.
- La carriera nuova, il negozio e le ricompense si provano solo all'indirizzo di prova che hai autorizzato il 29 dicembre: il collegamento è nella nostra conversazione. Le due app non sono in nessun negozio. Sul sito c'è la grafica nuova con la carriera di prima.

### Che cosa serve da te

| In ordine | Che cosa | Perché |
| --- | --- | --- |
| 1 | Un telefono Android, anche in prestito, e il tuo iPhone per un'ora | Velocità, calore, batteria, suoni, dita vere: da qui non si misurano. Sul tuo iPhone: un incontro, poi **Impostazioni > Prova di fluidità > Copia il rapporto**, e mandaci il testo. Se un telefono Android non lo trovi, Google ne presta di veri a distanza, gratis e senza carta, con un conto tuo: [TELEFONI-VERI.md](TELEFONI-VERI.md) |
| 2 | Ascoltare i suoni, con le cuffie e senza | Non serve giocare: il filmato `OATH-suoni.mp4`, meno di tre minuti, li fa sentire uno dopo l'altro, numerati; in un secondo, `OATH-musiche.mp4`, ci sono le altre musiche e i suoni più rari. Scrivici i numeri che non ti piacciono, e perché. Da soli abbiamo potuto controllare solo le misure |
| 3 | Conti di Google Play e AdMob, identificativo definitivo dell'app, chiave della firma, un server | Senza, il pacchetto per il negozio non si può costruire e niente si può comprare. Passo per passo: [NEGOZI.md](NEGOZI.md) |
| 4 | Una quindicina di persone con un telefono Android | Un conto personale nuovo di Google Play, prima di pubblicare, deve fare una prova chiusa con almeno 12 persone iscritte per 14 giorni di fila. Cercale adesso: due settimane non si accorciano. **CONTROLLA** su `support.google.com/googleplay/android-developer/answer/14151465` se la regola è ancora questa e se vale per il tuo tipo di conto |
| 5 | I tuoi dati per le pagine della legge, e un avvocato che le legga | Oggi c'è scritto che sono una bozza |
| 6 | Le decisioni aperte sulle licenze e sui diritti del gioco | Sono quattro, in fondo a [CREDITS.md](../CREDITS.md). La più urgente: oggi il progetto è pubblico e la sua licenza permette a chiunque di copiare il gioco, anche per venderlo. Poi il nome, mai cercato nei registri dei marchi, e di chi sono i diritti del gioco, che non è scritto da nessuna parte |
| 7 | Il sì per mettere questa versione sul sito | All'indirizzo di prova la carriera nuova c'è già, con il tuo permesso. Sul sito, senza il tuo sì, non va niente |
| 8 | Tre scelte sul gioco | Due potenziamenti per incontro, o uno solo: tutti e due insieme portano un giocatore di bravura normale da 47 vittorie su 100 a circa 50 senza attrezzatura, e da 88 a circa 95 con la migliore. La rialzata dopo il KO conta di più: 61 e 97 (capitolo 10). L'età che l'app chiede la prima volta: chi tocca la risposta sbagliata non la può più correggere, e con «Meno di 14» resta senza video e senza acquisti. Il video per rialzarsi dopo un KO, che parte solo se lo chiedi e con il ring fermo: hai chiesto anche niente pubblicità durante l'incontro, quindi serve la tua conferma |

L'elenco intero di quello che devi creare tu, in ordine e in italiano, è in [NEGOZI.md](NEGOZI.md): si legge anche dal telefono. Con un computer, `node tools/ready.mjs` nella cartella del gioco dice in ogni momento che cosa manca e in quale file va.

### Che cosa possiamo ancora fare noi, senza i tuoi conti

- Rifare le prove ogni volta che cambi qualcosa: sulle macchine gratuite di GitHub partono da sole, a ogni invio. Le immagini del negozio, il filmato, le carriere intere e i numeri di questo rapporto li rifacciamo noi quando serve.
- Tenere aggiornato l'indirizzo di prova della carriera nuova, e correggere quello che ci trovi. Il sito non è stato toccato.
- Trovare la causa della lentezza che si vede nel tuo video, appena arriva il testo della Prova di fluidità.

### Nel gioco, ma non nel tuo documento

- **Gioca con un amico**: con un messaggio funziona già, senza server. Dal vivo è pronto ma spento: provato tra due finestre del browser, mai tra due telefoni veri. Vedi [OATH-RETE.md](OATH-RETE.md).
- **Vetrina e allenamento online**: pronti e spenti insieme ai conti. Prima di accendere la Vetrina vanno rifatte due immagini delle sale, che mostrano ancora i pugili di prima.

### Come si leggono le tabelle

**sì**: c'è, e una prova automatica o una partita nel browser lo ha mostrato funzionare. **a metà**: c'è ma non è stato provato come serve (telefono vero, conti veri, orecchio), oppure ne manca un pezzo. **no**: non c'è. «× 3» vuol dire che la riga raccoglie tre richieste del documento. La percentuale di un capitolo conta 1 per ogni sì, mezzo per ogni «a metà», 0 per ogni no.

| Capitolo | Fatto | Che cosa manca di più | A chi tocca |
| --- | --- | --- | --- |
| 1. Modo di lavorare | 100% | Niente di quello che chiede il documento | |
| 2. Obiettivo del gioco | 86% | Annunci e acquisti veri, orecchio, fluidità | tu e noi |
| 3. Combattimento | 94% | Fluidità sul telefono, suoni da ascoltare | tu, poi noi |
| 4. Personaggi e animazioni | 97% | Le fotografie della pelle, da confermare | tu |
| 5. Carriera | 100% | Niente di quello che chiede il documento | |
| 6. Allenamento | 100% | Niente di quello che chiede il documento | |
| 7. Economia | 97% | Gemme comprate: servono il server e il negozio vero | tu |
| 8. Equipaggiamento | 100% | Niente di quello che chiede il documento | |
| 9. Mosse speciali | 100% | Niente di quello che chiede il documento. I suoni vanno ascoltati (capitolo 16) | tu |
| 10. Potenziamenti | 86% | Dire se aiutano troppo, provarli con dita vere | tu |
| 11. KO | 100% | Niente di quello che chiede il documento | |
| 12. Negozio | 91% | Gemme e Monete con soldi veri: spente | tu |
| 13. AdMob | 86% | Il tuo conto AdMob, e gli annunci su un telefono vero | tu |
| 14. Acquisti | 62% | Conto Google Play, server, prova di un pagamento | tu |
| 15. Interfaccia | 97% | Vederla fluida su un telefono Android | tu |
| 16. Audio | 59% | Qualcuno che ascolti | tu, poi noi |
| 17. Salvataggi | 100% | Niente di quello che chiede il documento | |
| 18. Prestazioni | 65% | Tutte le misure su telefoni veri | tu, poi noi |
| 19. Privacy e requisiti | 70% | I tuoi dati, un avvocato, i conti, i diritti del gioco, immagini e filmato della pagina | tu e noi |
| 20. Prove | 88% | Telefoni veri, annunci e acquisti veri, gli ultimi giri su GitHub | tu e noi |
| 21. Versione per il negozio | 79% | Pacchetto firmato, immagini e filmato della pagina, app di prova da rinnovare | tu e noi |
| 22. Condizioni per finire | 72% | Nove condizioni su sedici sono a metà | tu e noi |
| 23. Questo rapporto | 89% | Numeri e prove della versione finale | noi |

---

## 1. Modo di lavorare

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Analisi del progetto, del motore, dei sistemi e di quello che manca | sì × 4 | [RAPPORTO-TECNICO.md](RAPPORTO-TECNICO.md), [OATH-FASE-1.md](OATH-FASE-1.md), [COMMERCIALE.md](COMMERCIALE.md) |
| Prove esistenti eseguite prima e dopo | sì | Prima di cominciare erano 609, tutte riuscite: [COMMERCIALE.md](COMMERCIALE.md), capitolo 1. Quelle di adesso sono nel capitolo 20 |
| Punto di ripristino e ramo di lavoro | sì | Tutti e due i punti sono già su GitHub: quello del 27 dicembre è il ramo `claude/ultimo-gong-2.0`, quello del 28 è dentro `claude/oath-commerciale`. Solo i due segni con il nome, `ripristino-2026-12-27` e `ripristino-2026-12-28`, stanno nella copia di lavoro |
| Codice che funziona protetto, nessuna funzione tolta, motore non cambiato | sì × 3 | JavaScript e three.js, come prima. Le parti unite sono state confrontate riga per riga ([REGISTRO.md](REGISTRO.md)). Le carriere vecchie si aprono: `tests/saves.test.mjs` |
| Avanti senza fermarsi al piano | sì | I capitoli che seguono |
| Niente pulsanti finti o schermate dimostrative | sì | Quello che non può funzionare non si vede: senza rete pubblicitaria i pulsanti dei video non esistono, senza server la Vetrina non compare |
| Scritto che cosa non si può fare da qui | sì | Questo rapporto e `tools/ready.mjs` |

**Percentuale: 100%.** Se vuoi, su GitHub mandiamo anche i due segni con il nome: serve il tuo sì.

## 2. Obiettivo del gioco

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Carriera, combattimenti completi, tornei, allenamenti, crescita del pugile | sì × 5 | Capitoli 3, 5 e 6 |
| Avversari con intelligenza artificiale, difficoltà che cresce | sì × 2 | Capitolo 5 |
| Attrezzatura da comprare, mosse speciali, Monete e gemme, negozio | sì × 4 | Capitoli 7, 8, 9 e 12 |
| Salvataggio, interfaccia per il telefono | sì × 2 | Capitoli 15 e 17 |
| Pubblicità AdMob, acquisti nell'app | a metà × 2 | Scritti e spenti: capitoli 13 e 14 |
| Audio realistico | a metà | Va ascoltato: capitolo 16 |
| Animazioni fluide | a metà | Una misura sola, dal tuo video: circa 38-47 immagini al secondo invece di 60, con una versione di prima e mentre lo schermo veniva registrato |
| Divertente anche senza spendere | a metà | Senza comprare niente si arriva fino all'ultimo incontro: `tests/deck.test.mjs`. Se è divertente lo puoi dire solo tu |

**Percentuale: 86%.** È il riassunto degli altri capitoli e non entra nel totale.

## 3. Sistema di combattimento

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Diretto, gancio, montante e pugno basso con le due mani, schivata in basso a destra, parata in basso a sinistra | sì × 8 | `web/src/thumbs.js`, `web/src/flow.js`, `web/src/input.js`. Il documento dice «diagonale» per il gancio: hai confermato che è orizzontale, e così è per tutti tranne uno: l'ultimo gancio della mossa finale Saracinesca, che si prende nel negozio, scende dall'alto apposta ([COMANDI-5.md](COMANDI-5.md)) |
| I due pollici insieme | sì | `tests/dual.test.mjs` prova tutto quello che può fare uno con tutto quello che può fare l'altro |
| Un'animazione per ogni pugno | sì | `web/src/poses.js`, `web/src/anim.js` |
| Collisioni precise, impatti riconosciuti | sì × 2 | `web/src/sim.js`: conta la distanza, la strada del guantone e l'altezza. `tests/moves.test.mjs`, `tests/sim.test.mjs` |
| Reazioni fisiche del corpo | sì | `web/src/ragdoll.js` |
| Parate, schivate, contrattacchi, combinazioni | sì × 4 | `web/src/sim.js`, `web/src/combos.js` |
| Fiato, danni alla testa e al corpo, barre della salute | sì × 3 | `web/src/sim.js`, `web/src/hud.js` |
| Atterramento e KO, rallentamenti | sì × 2 | `web/src/camera.js`, `web/src/bout.js` |
| Effetti visivi e sonori degli impatti | a metà | `web/src/fx.js`, `web/src/audio.js`. Gancio e montante hanno un suono loro, anche quelli leggeri. Se convincono lo dice solo chi li ascolta: capitolo 16 |
| Ogni pugno convincente da vedere e da sentire | a metà | Per la stessa ragione. È anche un giudizio, ed è tuo |
| Fluido e reattivo | a metà | Dopo le correzioni nessuno ha più misurato il gioco su un telefono: serve il testo della Prova di fluidità |
| Tenere il combattimento che c'era e migliorare quello che mancava | sì | Che cosa è stato corretto e che cosa è stato aggiunto: [REGISTRO.md](REGISTRO.md) |

**Percentuale: 94%.** Le regole ci sono tutte e sono provate da incontri interi giocati dal computer. Manca un telefono vero, con le orecchie e le dita di qualcuno.

## 4. Personaggi e animazioni

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Modelli in 3D, proporzioni credibili, volti e corporature diversi | sì × 3 | 62 pugili: `web/assets/boxers.js`, `web/assets/boxers2.js`. Sono tutti rielaborati dallo stesso corpo di base, con licenza libera |
| Abbigliamento, guantoni, scarpe, pantaloncini | sì × 4 | `web/src/gear.js`, `web/src/fighter.js`; `tests/body.test.mjs` |
| Animazioni di combattimento, vittoria e sconfitta, KO, rialzata, allenamento | sì × 5 | `web/src/anim.js`, `web/src/poses.js` |
| Ingresso sul ring | sì | I due escono dai loro angoli e arrivano camminando ai loro posti. Nelle grandi serate la sala è al buio e una lampada segue chi entra: `web/src/entrance.js`, `tests/entrance.test.mjs` |
| Niente movimenti meccanici, tic e scatti | sì | `tests/motion.test.mjs` controlla che nessuna giuntura salti, `tests/entrance.test.mjs` che chi aspetta sul ring non sia né fermo né pieno di tic. La scena del menu con Ada e il pugile sullo sgabello non ha ricevuto questi ultimi ritocchi |
| Passaggi morbidi, corpo e colpi sempre d'accordo | sì | `tests/motion.test.mjs`. Se ti muovi nello stesso istante in cui l'avversario colpisce, il suo guantone finisce dove sei tu: prima uno dei suoi colpi su otto arrivava ma si vedeva a più di 40 cm da te, adesso nessuno, su 600 contati |
| Nessun modello provvisorio | sì | I 62 pugili hanno ognuno il suo corpo e il suo ritratto: [GRAFICA.md](GRAFICA.md) |
| Materiali originali, o con una licenza che permette di vendere | a metà | Sono tutti annotati in [CREDITS.md](../CREDITS.md). Da confermare le fotografie della pelle, che sono di persone vere |

**Percentuale: 97%.** Due cose da sapere: i movimenti li calcola il programma, non sono ripresi da atleti veri; l'arbitro non si vede, e il documento non lo chiede.

## 5. Carriera

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Le cinque divisioni | sì | `web/src/divisions.js`: 82 incontri diversi in tutto |
| In ognuna avversari, schede, statistiche, obiettivi, premi, crescita, incontri speciali, un campione finale | sì × 8 | `web/src/pages-career.js`; `tests/divisions.test.mjs`, `tests/pages.test.mjs` |
| Tornei in ogni divisione | sì | Sono otto, almeno uno in ogni divisione. Quello dell'ultima si apre con il titolo mondiale: `tests/divisions.test.mjs`, `tests/lastcup.test.mjs` |
| Uno stile e una testa per ogni avversario | sì | `web/src/brain.js`, `web/src/traits.js`; `tests/mind.test.mjs` |
| L'avversario usa pugni, combinazioni, parate, schivate e contrattacchi | sì | `tests/mind.test.mjs`, `tests/moves.test.mjs` |
| Difficoltà che cresce | sì | Misurata con giocatori automatici di bravura diversa: `tests/ladder.mjs`, `tests/balance.mjs`. Gli avversari diventano sempre più forti fino alla quarta divisione, poi restano al massimo. Un giocatore di bravura normale cresce con loro: vince al primo tentativo circa nove incontri su dieci, o di più, in ogni divisione. Per chi è alle prime armi invece l'ultima è un muro: al primo tentativo ne vince uno o due su dieci, e quattro volte su dieci resta fermo sullo stesso avversario. Con la difficoltà «Morbida», nelle Impostazioni, ci arriva in fondo: dopo tre sconfitte con lo stesso avversario glielo dice Ada |
| Nessun acquisto obbligatorio | sì | I 42 incontri che servono per arrivare all'ultimo, uno per uno, vinti entro sei tentativi da un giocatore automatico di bravura normale. Non aveva niente addosso, neanche i pezzi che si vincono, e di mosse solo quelle imparate fin lì: `tests/deck.test.mjs` |
| Una crescita, non una lista di incontri | sì | Mappa del mondo, titoli, sfide, libro della carriera, stagioni: `tests/world.test.mjs`, `tests/life.test.mjs` |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Il torneo dell'ultima divisione è facoltativo, come le stagioni: per arrivare all'ultimo incontro non serve. Lo ha giocato fino in fondo solo un giocatore automatico: [FASE-8.md](FASE-8.md).

## 6. Allenamento

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Sacco pesante, sacco veloce, corda, sparring, allenamento fisico | sì × 5 | Undici esercizi in tutto; corsa, corda e circuito stanno sotto «Allenamento fisico»: `web/src/pages.js` |
| Tutti giocabili, ognuno migliora qualità sue | sì × 2 | `tests/drills.test.mjs`, `tests/fast.test.mjs`, `tests/sparring.test.mjs`, `tests/run.test.mjs`, `tests/circuit.test.mjs` |
| Premi, esperienza, obiettivi, livelli | sì × 4 | `tests/training.test.mjs`, `tests/gym.test.mjs`. Chi non si impegna non prende niente: `tests/honest.test.mjs` |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Su un telefono Android vero non è stato provato: è contato nel capitolo 18.

## 7. Economia

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Monete: si guadagnano giocando, comprano oggetti e potenziamenti, sedute e mosse, si spendono durante l'incontro | sì × 4 | `web/src/economy.js` ha i numeri, `web/src/wallet.js` le regole |
| Gemme: valuta rara, arrivano da premi speciali, servono per oggetti, mosse e rialzate | sì × 3 | Come sopra |
| Gemme dai video premiati | sì | Viste con un video di prova di Google, su un telefono Android simulato: arrivano una volta sola e restano nel salvataggio. Con i tuoi annunci mai: capitolo 13 |
| Gemme comprate | a metà | Scritte e spente: servono il server e il negozio vero |
| Si va avanti senza pagare | sì | `tests/economy.test.mjs` |
| Missioni del giorno e della settimana, premi per vittorie, tornei e carriera, traguardi, accesso | sì × 7 | Pagina «Ricompense»: `web/src/pages-money.js`. Una volta sola ciascuno, anche con due tocchi veloci o cambiando la data. Se ricominci da capo, incontri, tornei e obiettivi delle divisioni pagano di nuovo; missioni, accesso e traguardi no |

**Percentuale: 97%.** Tutto in una pagina: [ECONOMIA.md](ECONOMIA.md).

## 8. Equipaggiamento

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Guantoni: potenza, precisione, velocità | sì × 3 | `web/src/career.js`; `tests/equipment.test.mjs`, `tests/career.test.mjs`, `tests/economy.test.mjs`, `tests/ring.test.mjs` |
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
| Effetti sonori | sì | Ogni famiglia di mosse ha due suoni suoi: uno la annuncia quando parte e finisce prima del colpo, l'altro è il colpo che arriva. `web/src/audio.js`, `web/src/app-ring.js`, `tests/calls.test.mjs`: [FIGHTFLOW.md](FIGHTFLOW.md#il-suono-di-ogni-mossa). Secondo le misure sono diversi tra loro, anche dall'altoparlante di un telefono |
| Danno, fiato, condizioni, tempo di recupero | sì × 4 | Si leggono nella pagina di ogni mossa: `tests/specials.test.mjs` |
| Si ottengono con Monete e gemme, e con sfide e tornei | sì × 2 | Con Monete e gemme: `tests/pages.test.mjs`, `tests/economy.test.mjs`. Con sfide e tornei: `tests/deck.test.mjs`, `tests/divisions.test.mjs` |
| Funzioni tattiche diverse | sì | Le occasioni sono sei: quattro difese e due modi di chiudere una combinazione. Per ognuna ci sono due o tre mosse con effetti diversi, e scegli tu quale usare: [FIGHTFLOW.md](FIGHTFLOW.md) |

**Percentuale: 100%.** C'è tutto quello che il documento chiede. Se i suoni sono belli, e se una persona riconosce la mossa a occhi chiusi, lo può dire solo un orecchio: quel giudizio è contato nel capitolo 16.

## 10. Potenziamenti durante l'incontro

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Vita, fiato, barra speciale, adrenalina | sì × 4 | `web/src/boosts.js` |
| Limitati e bilanciati | a metà | Due per incontro. Quanto aiutano è misurato qui sotto; se è troppo o va bene lo decidi tu |
| Non interrompono le animazioni | sì | Cambiano solo i numeri, e non partono durante un conteggio, una mossa speciale o una scena: `tests/ring.test.mjs` |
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
| Schermata cinematografica | sì | Il ring si ferma e si vede chi è a terra: `web/src/pages-ring.js`, `web/src/app-ring.js`. Arriva a ogni KO, una volta per incontro, anche se non c'è un video pronto e le gemme non bastano: `tests/kill.test.mjs` |
| Rialzata con un video | sì | Vista su un telefono Android simulato con un video di prova di Google: il pugile si rialza con poca vita e l'incontro va avanti, le gemme restano quelle. Con un'app finta: `tests/kill.test.mjs`, `tests/ringside.test.mjs`. Con i tuoi annunci mai: capitolo 13 |
| Rialzata con le gemme, rinuncia | sì × 2 | Come sopra |
| Una volta sola per incontro | sì | `tests/ring.test.mjs` |
| Lo stato dell'incontro si salva | sì | Si può chiudere il gioco sulla pagina del KO e riprendere: `tests/kill.test.mjs` |

**Percentuale: 100%.** Sul sito e all'indirizzo di prova la pubblicità non c'è: lì ci si rialza solo con le gemme.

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
| AdMob dentro l'app Android | a metà | `android/app/src/main/kotlin/oath/ring/Ads.kt`, con la libreria di Google. Il 29 dicembre, su un telefono Android 16 simulato, ha mostrato gli annunci di prova di Google: video, a tutto schermo e striscia. Con il tuo conto e su un telefono vero mai |
| Video per rialzarsi e per un premio | sì × 2 | `web/src/ads.js`, `web/src/clips.js`. Visti con un video di prova di Google fino in fondo: il premio arriva una volta sola ed è nel salvataggio. Con un'app finta: `tests/ends.test.mjs`, `tests/seams.test.mjs` |
| Video per raddoppiare | a metà | Dà di nuovo la borsa dell'incontro appena vinto, fino a 2.500 Monete. Passa dalla stessa strada degli altri due, ma con Google non l'ha visto nessuno: solo con un'app finta |
| Annuncio a tutto schermo solo nei passaggi giusti | sì | Dopo un incontro, tornando in palestra; mai nei primi due, mai dopo una cintura, mai dopo un video per rialzarsi: `tests/ads.test.mjs`. Visto con un annuncio di prova di Google, che si chiude anche con il tasto Indietro |
| Niente pubblicità durante il combattimento | sì | `tests/ads.test.mjs` |
| Numeri di prova in sviluppo, nessun numero inventato nel progetto, sostituzione pronta | sì × 3 | `android/gradle.properties`. Senza i numeri veri la versione da negozio si ferma da sola. La macchina di GitHub ne usa di finti, solo per provare a costruirla |
| Premio solo dopo la conferma | sì | Con un video di prova di Google, su un telefono Android simulato: visto fino in fondo, il premio arriva una volta sola; chiuso prima, non arriva. Con il tuo conto e su un telefono vero mai |
| Errori, rete assente, annuncio che non c'è | a metà | Provati con un'app finta; con Google solo quando il video arriva tardi. Se il gioco si apre senza rete, la domanda sul consenso arriva quando la rete torna, mai durante un incontro |

**Percentuale: 86%.** Il codice c'è, e gli annunci di prova di Google si sono visti su un telefono simulato. Con i tuoi annunci e su un telefono vero non è mai successo: serve il tuo conto AdMob. Guida: [NEGOZI.md](NEGOZI.md), passo 5.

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
| Pensata per il telefono, facile da girare | sì | Le macchine di GitHub aprono e toccano la carriera, il negozio, le ricompense, la lezione e l'incontro interrotto a sei misure di schermo, dal telefono più piccolo al tablet, in verticale e in orizzontale; la carriera anche nel motore di Safari, a due misure: `.github/workflows/oath-look.yml`. Le dita sono simulate. Il giro delle pagine che ci sono solo nelle app (consenso, annunci, acquisti) non è ancora passato tutto **[da rifare sulla versione finale]** |
| Fluida e leggibile | a metà | Leggibile sì; la fluidità dei menu su un Android vero non è mai stata misurata |
| Identità grafica originale | sì | [MENU.md](MENU.md), [GRAFICA.md](GRAFICA.md) |

**Percentuale: 97%.**

## 16. Audio e atmosfera

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Pugni, impatti su guantoni e corpo, passi, pubblico, le sue reazioni, campanella, musiche di menu e di ingresso, allenamenti | a metà × 9 | Ci sono tutti: `web/src/audio.js`, `web/src/lobbysound.js`. **Quelli nuovi aspettano il tuo giudizio**: sono nei due filmati numerati, insieme ai cinque annunci delle mosse speciali. `tests/sound.test.mjs` controlla solo che partano, dove vanno e quanto sono forti |
| Originali o con licenza | sì | Li genera il programma: nessuna registrazione di altri |
| Volumi separati per musica, effetti e ambiente | sì | Impostazioni; `tests/sound.test.mjs` |

**Percentuale: 59%.** Annunciatore: il documento lo chiede solo se esistono registrazioni autorizzate. Non ne abbiamo, quindi i nomi si leggono e basta, e la riga non è nel conto.

## 17. Salvataggi e affidabilità

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Profilo, Monete, gemme, statistiche, inventario, attrezzatura, carriera, allenamenti, mosse, premi, impostazioni | sì × 11 | `web/src/career.js`; `tests/career.test.mjs`, `tests/saves.test.mjs` |
| Chiusure improvvise, errori, ripresa | sì | Anche a metà di un incontro: `web/src/kept.js`, `tests/kill.test.mjs`. Una carriera rovinata si riprende dalla copia più avanti; se non se ne legge nessuna, il gioco lo dice e il testo rovinato resta da parte. Se il telefono è pieno e non riesce a salvare, lo dice, spiega che cosa fare e poi riprova: `tests/bridge.test.mjs`. Con il gioco aperto in due pagine dello stesso browser, quella rimasta indietro non cancella più i progressi dell'altra: `tests/saves.test.mjs` |
| Dati con un numero di versione, passaggio dalle versioni vecchie | sì | Versione 3; le carriere della 1 e della 2 si aprono |
| Niente perso dopo un aggiornamento | sì | Su un telefono Android simulato l'app del 28 dicembre è stata aggiornata davvero a quella della mattina del 29 (`3dfcbfc`), con una carriera giocata dentro: al suo posto c'era tutto (`.github/workflows/oath-android.yml`, lavoro `update`). Nel browser si può anche tornare indietro senza perdere niente: [REGISTRO.md](REGISTRO.md). Un aggiornamento passato da Google Play non lo può ancora vedere nessuno |

**Percentuale: 100%.**

## 18. Prestazioni e compatibilità

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Immagini al secondo | a metà | Una sola misura da un telefono vero, dal video del tuo iPhone, con una versione di prima: 38-47. Su Android nessuna |
| Memoria | a metà | Nel browser di un computer il gioco è stato chiuso e riaperto ogni venti incontri: in ogni gruppo di venti la memoria passa da 24-25 a 26-27 MB. Per più di venti incontri senza chiuderlo non è stata misurata. Su un telefono vero mai |
| Tempi di caricamento | a metà | Misurati al computer, senza scheda grafica: circa 10 secondi, come la versione che è sul sito. Su un telefono vero mai |
| Consumo della batteria | no | Serve un telefono |
| Temperatura | a metà | Le due app leggono il calore del telefono e il risparmio energetico, e il gioco si alleggerisce prima di rallentare: `web/src/heat.js`, `tests/heat.test.mjs`. Visto su telefoni simulati, a cui il calore è stato fatto credere. Quanto scalda davvero lo dice solo un telefono vero |
| Stabilità | a metà | Tre carriere intere giocate dalla prima all'ultima sulle macchine di GitHub da un giocatore automatico, in verticale, in orizzontale e nel motore di Safari (`3dfcbfc`): in tutte e tre vinti tutti gli 82 incontri diversi, con 62 avversari in 13 palazzetti, e nessun errore del gioco (`tests/whole.mjs`). Su un telefono vero mai |
| Risoluzioni e dimensioni diverse | sì × 2 | Dal telefono più piccolo al tablet, nel browser |
| Schermi con il taglio in alto | a metà | Su Android 16 simulato, con una tacca finta: nel menu, nell'incontro e con il telefono girato niente ci finisce sotto. Su un telefono vero mai |
| Tocco | a metà | Dita simulate dal browser: tutte le pagine, l'incontro e la prima lezione con due pollici, anche per mancini e con i pulsanti cambiati di posto (`tests/lesson.mjs`). Con dita vere mai |
| Qualità grafica che si sceglie | sì | Automatica, Leggera o Alta. I livelli dentro sono quattro e l'automatica li percorre da sola, alleggerendo solo se serve: `tests/pace.test.mjs`, `tests/quality.test.mjs` |
| I comandi vengono prima degli effetti | sì | [COMANDI-4.md](COMANDI-4.md) |
| Pronto per iPhone | sì | L'app c'è già in `ios/`, e non blocca quella Android |

**Percentuale: 65%.** È il capitolo che dipende di più da un telefono vero.

## 19. Privacy e requisiti commerciali

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Identificativo dell'app configurabile | sì | `android/gradle.properties`, `ios/Config/App.xcconfig`. Quello definitivo lo scegli tu |
| Icona, prima immagine all'apertura | sì × 2 | `store/play/img/icon-512.png`, `android/app/src/main/res` |
| Nome e descrizione | sì | `store/play`, in italiano e in inglese. Ogni numero, scritto in cifre o in lettere, è contato dal codice: `tests/store.test.mjs` |
| Immagini della pagina | a metà | Venti, per telefono e tablet, fatte dal gioco vero e guardate una per una. Sono su GitHub, nella bozza privata «OATH, le immagini per il negozio»; nel progetto, in `store/play/img`, per ora c'è solo l'icona **[da rifare sulla versione finale]** |
| Materiale promozionale | a metà | Un filmato di 30 secondi, verticale e orizzontale, in italiano e in inglese, con le immagini e i suoni veri del gioco. Lo fa `tools/film.mjs` sulle macchine di GitHub e resta in una bozza privata. Finora è venuto bene solo in piccolo, per prova («OATH, il filmato, in piccolo»): quello grande va rifatto, con i suoni nuovi **[da rifare sulla versione finale]** |
| Informativa sulla privacy | a metà | `web/src/legal.js`, `server/legale`. Bozza: mancano i tuoi dati e la lettura di un avvocato |
| Consenso alla pubblicità | a metà | `web/src/privacy.js`, `android/app/src/main/kotlin/oath/ring/Consent.kt`. La finestra europea di Google si è vista, con i suoi numeri di prova: si apre, si accetta, e si riapre da «Scelte sulla pubblicità». La tua la prepari tu, nel conto AdMob |
| Dichiarazioni sui dati, classificazione dei contenuti | a metà × 2 | Bozze in [risposte.md](../store/play/risposte.md), ognuna con il posto del codice che la rende vera. Le confermi tu |
| Configurazione di annunci e acquisti | a metà × 2 | Le guide ci sono: [NEGOZI.md](NEGOZI.md). I conti no |
| Licenze verificate | a metà | [CREDITS.md](../CREDITS.md): quello che si poteva provare è provato. La pagina «Crediti e licenze» ha il testo delle licenze che lo chiedono; delle librerie che stanno dentro le due app ci sono tutte le licenze, lette dalle macchine di GitHub il 29 dicembre. Restano quattro punti da confermare, tra cui di chi sono i diritti del gioco |
| Documentazione tecnica | sì | La cartella `docs/` e i tre README |
| Niente dichiarazioni inventate | sì | Quello che non è verificato è scritto come tale |

**Percentuale: 70%.**

## 20. Prove

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| Prove automatiche per combattimenti, tocco, animazioni, collisioni, avversari, KO, rialzata, Monete, gemme, inventario, attrezzatura, allenamenti, carriera, negozio, salvataggi | sì × 15 | Cartella `tests/`: **<!-- prove -->1581 prove, 0 fallite** **[da rifare sulla versione finale]** |
| Prove automatiche per pubblicità e acquisti | a metà × 2 | Ci sono, contro negozi e annunci finti. Gli annunci anche con quelli di prova di Google, su un telefono simulato |
| Eseguite tutte, errori corretti | a metà | Sul computer dove lavoriamo, su `6534d18`: tutte riuscite. Sulle macchine di GitHub, su `3dfcbfc`, la versione della mattina del 29: tutte le prove su un computer pulito (`.github/workflows/oath-tests.yml`) e tre carriere intere (`oath-whole.yml`), riuscite; le pagine toccate con il dito simulato a sei misure di schermo (`oath-look.yml`), bene la carriera, la lezione e l'incontro interrotto, mentre il giro delle pagine che ci sono solo nelle app si è fermato, per colpa delle nostre prove, in cinque lavori su sei. Mancano i telefoni veri **[da rifare sulla versione finale]** |
| Versione di prova e versione da negozio costruite | a metà | Le costruiscono le macchine di GitHub (`.github/workflows/oath-android.yml`), l'ultima volta su `3dfcbfc`: quella di prova, che si può installare, e il pacchetto `.aab` da negozio (15,1 MB; un telefono ne scarica 11,7). Quello da negozio ha numeri inventati e non è firmato: quello vero si può fare solo con i tuoi conti **[da rifare sulla versione finale]** |
| Provata su dispositivi Android | a metà | Solo su telefoni simulati. Android 16: si apre, si combatte, si gira lo schermo, si cambia la dimensione delle cose, si torna dopo una chiusura, si aggiorna senza perdere la carriera, si vedono gli annunci di prova di Google. Android 7: dice di aggiornare il componente che manca. Android 14 e 15 con circa 2,5 GB di memoria: si apre, si arriva all'incontro e resta aperto; la prova intera su Android 14 deve ancora arrivare in fondo, e con 2 GB soltanto non lo sa nessuno. Il 29 dicembre due prove si sono fermate, su Android 14 e su Android 16, per un difetto delle prove e non del gioco: sono corrette e vanno rifatte. Nessun telefono vero **[da rifare sulla versione finale]** |

**Percentuale: 88%.** L'app per iPhone c'è solo nel simulatore. Il 28 dicembre ha passato tutte le prove. Il 29 (`3dfcbfc`) si è costruita, il negozio finto di Apple ha funzionato, e le prove che girano il telefono e giocano un incontro sono riuscite; quelle che la aprono e la riaprono no, e sbagliavano loro: chiedevano fotografie che il Mac non faceva in tempo a fare, e aspettavano una pagina che il gioco, tornando da un'altra app, aveva già riaperto, come deve. Vanno rifatte **[da rifare sulla versione finale]**.

## 21. Versione per il negozio

| Richiesta | Stato | Dove, e come lo sappiamo |
| --- | --- | --- |
| 1. Progetto completo e funzionante | a metà | Funziona; quello che manca dipende da conti, dati e telefoni che non abbiamo |
| 2. Codice organizzato | sì | [README.md](../README.md), «Cartelle» |
| 3. Materiali e licenze documentati | a metà | [CREDITS.md](../CREDITS.md), con i suoi quattro punti aperti in fondo |
| 4. App Android di prova | a metà | La prepara GitHub in una bozza che vede solo chi può scrivere nel progetto: «OATH per Android, copia di prova», nella pagina **Releases**. Quella che c'è oggi è la `64d7d48`: si installa, ma non ha ancora la prova automatica che serve per i telefoni prestati da Google ([TELEFONI-VERI.md](TELEFONI-VERI.md)) **[da rifare sulla versione finale]** |
| 5. Pacchetto `.aab` per Google Play | a metà | Costruito e aperto su un telefono simulato, ma con numeri inventati e senza firma: quello da caricare nel negozio nasce solo con i tuoi numeri e la tua chiave. Esce nella cartella `android`, in `app/build/outputs/bundle/release/app-release.aab`. Quello di prova GitHub lo costruisce, lo controlla e poi non lo conserva |
| 6. Configurazione della versione da negozio | sì | `android/app/build.gradle.kts`, con le regole che la fermano se manca un dato |
| 7. Prove automatiche | sì | Capitolo 20 |
| 8. Istruzioni per installare e compilare | sì | [README.md](../README.md), [android/README.md](../android/README.md) |
| 9. Guida per AdMob | sì | [NEGOZI.md](NEGOZI.md), passo 5 |
| 10. Guida per gli acquisti | sì | [NEGOZI.md](NEGOZI.md), passi 8 e 9 |
| 11. Materiale per la pagina di Google Play | a metà | Testi in italiano e in inglese, risposte da confermare e icona: `store/play`. Immagini e filmato: per ora nelle bozze private su GitHub (capitolo 19) **[da rifare sulla versione finale]** |
| 12. Elenco preciso di quello che manca fuori da qui | sì | [NEGOZI.md](NEGOZI.md), in ordine e in italiano. Con un computer, `node tools/ready.mjs` conta quello che manca ancora |

**Percentuale: 79%.**

## 22. Quando si può dire finito

| Condizione | Stato | Perché |
| --- | --- | --- |
| La carriera è giocabile | sì | Capitolo 5 |
| I combattimenti funzionano | sì | Capitolo 3. A metà lì ci sono i suoni e la fluidità, non le regole |
| L'intelligenza degli avversari funziona | sì | Capitolo 5 |
| Allenamento e crescita funzionano | sì | Capitolo 6 |
| Monete e gemme funzionano | a metà | Quelle che si guadagnano giocando sì, e le gemme dei video con un video di prova di Google. Quelle comprate sono scritte e spente |
| Attrezzatura e bonus funzionano | sì | Capitolo 8 |
| Mosse speciali funzionano | sì | Capitolo 9. I suoni che le annunciano ci sono e vanno ascoltati |
| Il negozio funziona | a metà | Quello della carriera sì. Quello con soldi veri è spento e non è mai stato provato con un negozio vero |
| Salvataggi verificati | sì | Provati sul computer, nel browser e su un telefono Android simulato: aggiornamento vero, chiusura improvvisa, ritorno alla versione di prima |
| Pubblicità integrata e provata | a metà | Integrata, e vista con gli annunci di prova di Google su un telefono simulato. Con il tuo conto e su un telefono vero mai |
| Acquisti integrati e provabili | a metà | Integrati; si possono provare quando ci sono i conti |
| Nessun errore grave noto | a metà | Nel gioco non ne conosciamo. Sui telefoni Android simulati si era chiuso o fermato più volte, e le cause sono state trovate tutte: tre disegni nostri e le ombre della libreria grafica, corretti, e il modo in cui una nostra prova misurava la memoria. La lentezza del tuo video invece non ha ancora una spiegazione, e su un telefono vero non lo sa nessuno |
| Versione da negozio costruita | a metà | Con numeri inventati e senza firma: con i tuoi si fa in pochi minuti |
| Prove eseguite | a metà | Quelle del computer sì. Quelle con il dito simulato e con i telefoni simulati sono della mattina del 29, e non tutte sono arrivate in fondo (capitolo 20). Mancano i telefoni veri **[da rifare sulla versione finale]** |
| Materiali e licenze verificati | a metà | Quattro punti da confermare, in fondo a [CREDITS.md](../CREDITS.md) |
| Documenti e requisiti del negozio pronti | a metà | Bozze da confermare: i tuoi dati, le dichiarazioni a Google, la lettura di un avvocato |

**Percentuale: 72%.** Ma qui la percentuale conta poco: il documento chiede tutte e sedici, e nove sono a metà. Per questo il gioco **non è finito**. Qui una condizione è «sì» solo se quello che resta a metà nel suo capitolo è come si vede o si sente, e non se funziona.

## 23. Questo rapporto

| Richiesta | Stato | Dove |
| --- | --- | --- |
| Percentuale reale | sì | In alto, con il conto in fondo |
| Che cosa c'è, che cosa manca | sì × 2 | Capitoli da 1 a 22 |
| File creati e modificati | sì | Qui sotto |
| Prove e risultati | a metà | Capitolo 20. Mancano gli ultimi giri **[da rifare sulla versione finale]** |
| Versioni costruite e dove sono | a metà | Capitolo 21. L'app per iPhone si costruisce solo per il simulatore, e non viene conservata. Quella Android da provare va rinnovata **[da rifare sulla versione finale]** |
| Problemi ancora presenti | sì | Qui sotto |
| Che cosa dipende da altri | sì | «Che cosa serve da te», in alto |
| Passaggi per pubblicare su Google Play | sì | Tredici passi, in ordine: account, profilo pagamenti, app, primo pacchetto nel test interno, prodotti, chi prova gli acquisti, server, prova degli acquisti, dichiarazioni, scheda del negozio, AdMob, prova chiusa con 12 persone per 14 giorni, pubblicazione. Ognuno è spiegato in [android/README.md](../android/README.md), «Play Console, in quest'ordine» |

**Percentuale: 89%.**

---

## File creati e modificati

Dal punto di ripristino del 27 dicembre, nella cartella del gioco: **<!-- file -->152 file nuovi e 335 cambiati**, e uno tolto **[da rifare sulla versione finale]**. L'elenco si apre anche dal telefono, a `github.com/Luzzo99/Ultimo-Gong/compare/claude/ultimo-gong-2.0...claude/oath-commerciale` (GitHub ne mostra al massimo 300), e il perché di ogni parte è in [REGISTRO.md](REGISTRO.md).

| Cartella | Che cosa è cambiato |
| --- | --- |
| `web/src/` | Divisioni, economia, missioni, negozio e inventario della carriera, potenziamenti, KO con rialzata, incontro ripreso, sfida dal vivo, suoni, grafica di pugili, guantoni e sale, licenze |
| `web/assets/`, `web/fonts/` | 134 manifesti rifatti, una maschera, tre file di licenze. Un carattere ha cambiato nome, come vuole la sua licenza: per questo un file risulta tolto. Pugili, guantoni e sale sono cambiati nel codice, in `web/src/` |
| `server/` | Stanze per le sfide dal vivo, Monete comprate portate in carriera, regole dei rimborsi, numeri della carriera che si cambiano a distanza. Conti, acquisti e il resto dei rimborsi erano già scritti prima |
| `android/`, `ios/` | Il codice di tutte e due le app: calore e risparmio energetico, bordi dello schermo e, per Android, annunci e consenso. Poi prove, istruzioni e nomi dei prodotti. Acquisti e salvataggio erano già scritti prima di questo punto |
| `tests/` | Una prova per ogni parte |
| `docs/`, `.github/workflows/` | Questo rapporto e le guide; che cosa fanno le macchine di GitHub: le prove, le due app, le immagini, il filmato |
| `store/`, `tools/` | Pagina di Google Play, immagini, icona, elenco di quello che manca |

## Problemi ancora presenti

1. Nel tuo video il gioco va a circa 38-47 immagini al secondo, e non sappiamo perché. Era una versione di prima e lo schermo veniva registrato: dopo le correzioni nessuno lo ha più misurato.
2. L'apertura dura circa 10 secondi, come sulla versione che è sul sito: misurati al computer senza scheda grafica. Su un telefono vero non lo sa nessuno.
3. Il giudizio sui suoni nuovi manca (capitolo 16), e nessun controller vero è mai stato collegato.
4. L'app per iPhone è provata solo nel simulatore: su un iPhone vero nessuno l'ha mai aperta.
5. L'ingresso sul ring, i segni delle mosse speciali e chi aspetta fermo sono stati guardati solo al computer: su un telefono vero non li ha visti nessuno.
6. Le app leggono il calore del telefono, ma quanto scalda davvero il gioco non lo sa nessuno: non è mai stato misurato su un telefono vero.
7. L'informativa sulla privacy e le condizioni sono una bozza: mancano i tuoi dati, e nessun avvocato le ha lette. Finché conti e acquisti sono spenti, le app le mostrano senza le parti che ne parlano; quando si accendono, quelle parti tornano. L'avvocato deve leggere tutte e due le versioni: quella corta si apre dentro l'app, in «Privacy e dati»; quella intera è nella cartella `server/legale`.
8. Quattro punti sulle licenze da confermare, in fondo a [CREDITS.md](../CREDITS.md), tra cui il nome del gioco mai cercato nei registri dei marchi, il progetto pubblico con una licenza che permette a tutti di copiarlo e di venderlo, e i diritti del gioco che non sono scritti da nessuna parte.
9. Dove si potranno comprare gemme, un prezzo in gemme dice anche quanto vale circa in euro: nella Vetrina, nel negozio della carriera, nella domanda prima di pagare e sulla pagina del KO. Nel browser, in carriera, non lo dice a chi non ha ancora un profilo online: lì il prezzo lo sa solo il profilo, e il gioco da solo non lo crea. Nelle app lo dice a tutti. **CONTROLLA** con l'avvocato se la legge chiede di più.
10. Gli annunci visti finora sono solo quelli di prova di Google, su un telefono simulato: con il tuo conto AdMob e su un telefono vero può andare diversamente (capitolo 13).
11. Le sfide dal vivo con un amico sono pronte ma spente, e nessuno le ha provate con due telefoni veri: il server va acceso qualche giorno dopo l'uscita della versione nuova.
12. L'età che l'app chiede la prima volta non si può correggere: chi tocca «Meno di 14» per sbaglio resta senza video e senza acquisti. Se dici di sì, la rendiamo correggibile da «Privacy e dati».
13. Nella grafica restano piccole cose da rifinire. La più visibile è un bordo a righe nei capelli, quando guardi la testa da vicinissimo nella pagina in cui crei il pugile. L'elenco è in [GRAFICA.md](GRAFICA.md).

## Come è fatto il conto

- Ogni capitolo è diviso nelle richieste scritte nel tuo documento. Un sì vale 1, un «a metà» vale mezzo, un no vale 0. La percentuale è la somma divisa per il numero delle richieste.
- In alto i totali sono due. Il primo conta solo i sì: è quello da guardare per sapere che cosa c'è davvero. Il secondo aggiunge mezzo per ogni «a metà».
- «A metà» comprende tutto quello che è scritto e provato solo con sostituti: negozi finti, annunci finti, dita simulate. Per questo AdMob e acquisti sono bassi anche se il codice c'è.
- L'orecchio che manca è contato nei capitoli 3 e 16. Nel capitolo 9 gli annunci delle mosse valgono un sì, perché ci sono e le prove li mostrano al loro posto.
- I due totali sono la media dei capitoli dal 3 al 21, con lo stesso peso. I capitoli 1, 2, 22 e 23 sono regole o riassunti e restano fuori, per non contare due volte.
- Il conto lo rifà `node --test tests/report.test.mjs`: se cambi uno stato, dice quale percentuale va corretta. Il numero delle prove invece è copiato dall'ultima volta che sono state eseguite: quella prova guarda solo che qui e in [REGISTRO.md](REGISTRO.md) ci sia lo stesso.
- Un totale alto non vuol dire che manca poco: quello che resta è proprio la parte che decide se il gioco può andare nei negozi, e in gran parte non dipende dal codice.
