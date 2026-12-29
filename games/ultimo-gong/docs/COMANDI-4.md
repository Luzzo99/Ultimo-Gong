# ULTIMO GONG 2.0 – Combattimento, controlli e prestazioni

![Pugno caricato, deviazione, arretramento, montante sinistro; la pagina Controlli, un controller collegato, la prova di fluidità](img/comandi4.jpg)

Questa fase risponde a due richieste: il documento «Aggiornamento completo del sistema di combattimento, controlli e
prestazioni» e la segnalazione, con un video dello schermo, di tre difetti: il pugile che vibra, il guantone non
infilato bene, la risoluzione che cala da sola. Il gioco non è stato rifatto: ogni cosa è entrata nel motore che c'era.

> **I gesti sono cambiati, 27 dicembre 2026.** Adesso ogni lato dello schermo è una mano: vale [COMANDI-5.md](COMANDI-5.md). Qui restano
> validi il pugno caricato, la deviazione, i controller, la telecamera e le prestazioni; i sei pugni in diagonale, corti e lunghi, non
> ci sono più.
>
> **Aggiornamento dello stesso giorno.** Le schivate a gesto descritte qui sotto (scorrere di lato, lanciare il pollice sinistro di lato o
> indietro) non ci sono più: sullo schermo si schiva solo con il suo pulsante. Vedi [FIGHTFLOW.md](FIGHTFLOW.md).

## Com'è fatto il gioco

| Parte | Dove | Che cosa fa |
| --- | --- | --- |
| Regole dell'incontro | `sim.js`, `moves.js`, `feet.js` | Simulazione a passo fisso, 120 volte al secondo, separata dal disegno |
| Gesti | `thumbs.js` | Posizioni e tempi delle dita in entrata, comandi in uscita: niente pagina, si prova come una mano |
| Ingressi | `input.js`, `pads.js` | Tocco, tastiera, controller (Gamepad API); chi sta giocando con che cosa |
| Animazione | `anim.js`, `rig.js`, `fighter.js` | Procedurale: pose calcolate a ogni immagine, braccia risolte sul bersaglio |
| Telecamera | `camera.js`, `bout.js` | Terza persona dietro il pugile; scene (colpo firma, atterramento, finale) |
| Disegno | `stage.js`, `gear.js` | three.js r187 (WebGL 2), quattro livelli di dettaglio |
| Ritmo | `pacer.js` | Quante immagini al secondo chiedere e a che risoluzione |
| Interfaccia | `hud.js`, `ui.js`, `text.js` | Barre, suggerimenti, pagine delle opzioni |

Niente da compilare: moduli del browser. Su iPhone gira in Safari, dalla schermata Home (PWA, anche senza rete) e
nell'app Xcode, che è una pagina web a tutto schermo (WKWebView).

## Che cosa era stato chiesto e che cosa c'è adesso

| Richiesta | Risultato |
| --- | --- |
| Touch senza pulsanti, «modalità B» | Nessun pulsante durante incontri, lezione ed esercizi. Metà sinistra: leva invisibile. Metà destra: gesti |
| Leva sinistra analogica, passi corti e scatti | La velocità segue quanto è lungo il trascinamento (tra 7 e 36 punti di schermo); lanciata di lato e staccata è la schivata, lanciata indietro l'arretramento |
| Sei pugni a gesti | Jab, diretto, gancio sinistro e destro, montante sinistro e destro: vedi la tabella sotto |
| Pressione prolungata che carica il pugno, senza rallentare | La guardia tenuta carica il prossimo pugno: da 0,24 a 0,80 secondi; si colpisce senza staccare il dito |
| Schivate laterali, parata, deviazione, arretramento rapido | Tutte e quattro. La deviazione è la guardia alzata all'ultimo istante |
| Niente schivata bassa | Non esiste, né per il giocatore né per gli avversari: tra le mosse non c'è. Una prova automatica controlla che nessun testo la chieda |
| Muoversi, attaccare e difendersi insieme | Due pollici indipendenti: uno cammina mentre l'altro colpisce, para o schiva |
| Risposta immediata | I pugni partono prima che il gesto finisca: fino a 117 ms prima (tabella sotto) |
| Potenza da forza, tecnica, fiato, equilibrio, distanza, rotazione | Sì: vedi «Quanto pesa un pugno» |
| Controller PS4, PS5, Xbox e altri | Riconosciuti dal nome, avviso di collegamento e scollegamento, mappa dei pulsanti modificabile |
| Passare da tocco a controller senza fermarsi | Si gioca con quello che si usa: premi un pulsante o tocchi lo schermo, l'incontro continua |
| Sezione CONTROLLI con quattro modalità | Touch invisibile, Touch su misura, Controller, Ibrida; regolazioni, ripristino, salvataggio automatico |
| Trovare le cause dei rallentamenti prima di intervenire | Misurate una per una: quattro trovate e corrette, il resto misurato e a posto. Quella del telefono del video non è nota: vedi «Che cosa non è verificato» |
| Telecamera in terza persona migliorata | Tiene conto anche della testa del giocatore, torna dalle scene con uno stacco; guadagno piccolo, misurato |

## I gesti

Conta la forma del gesto, non il punto in cui lo fai.

| Gesto | Effetto |
| --- | --- |
| Pollice destro: un tocco | Jab, con la mano davanti |
| Scorri in avanti, corto | Diretto, con la mano dietro |
| Scorri in diagonale, corto | Gancio della mano da quel lato |
| Scorri in avanti, lungo | Montante: la mano la sceglie il gioco (quella che continua la combinazione, o quella caricata dalla schivata) |
| Scorri in diagonale, lungo | Montante sinistro o destro: la mano la scegli tu |
| Scorri a sinistra o a destra | Schivata laterale |
| Scorri in giù, anche in diagonale | Colpo al corpo |
| Tieni premuto | Guardia. Mentre la tieni, il cerchio sotto il pollice si chiude: il prossimo pugno pesa di più |
| Tieni premuto e scendi | Guardia bassa |
| Dal dito fermo, un altro scatto | Pugno o schivata senza staccare |
| Pollice sinistro: trascina | Passi, piano o veloce, in ogni direzione |
| Pollice sinistro lanciato di lato e staccato | Schivata, con il destro già libero per rispondere |
| Pollice sinistro lanciato indietro e staccato | Arretramento rapido |
| Sinistro in avanti e schivata | Perno |
| Due dita insieme, a grinta piena | Colpo firma |

Corto e lungo si distinguono a 100, 130 o 165 punti di schermo (**Opzioni › Controlli › Montante**); la lezione di Ada
misura il diretto di chi gioca e sceglie da sola. Un gesto più corto di 13 punti è un tocco tremolante, cioè un jab.
Ogni direzione ha il suo spicchio: le schivate hanno il più largo (65 gradi), perché sono quelle che non devono mai
sbagliare.

### Quando parte il pugno

Prima un pugno partiva quando il dito si staccava. Ora un dito abbastanza veloce (0,6 punti al millisecondo) lo fa
partire subito; se il gesto continua e diventa un montante, il pugno cambia strada nei primi istanti.

| Gesto | Durata del gesto | Parte dopo: prima | Parte dopo: adesso |
| --- | --- | --- | --- |
| Diretto (60 punti) | 70 ms | 70 ms | 42–50 ms |
| Diretto (60 punti) | 100 ms | 100 ms | 58–100 ms |
| Gancio (70 punti) | 70 ms | 70 ms | 42–50 ms |
| Gancio (70 punti) | 100 ms | 100 ms | 50 ms |
| Montante lungo (170 punti) | 70–200 ms | 58–167 ms | 17–50 ms |
| Schivata (80 punti) | 70–200 ms | 25–67 ms | 25–67 ms |
| Guardia | dito fermo | 133 ms | 133 ms (regolabile: 90–260) |
| Arretramento | 84 ms | – | allo stacco |

I due valori di «adesso» sono per schermi che leggono il dito 120 e 60 volte al secondo. I gesti lenti (140 ms e più)
partono allo stacco, come prima.

## Pugno caricato, deviazione, arretramento

- **Pugno caricato.** Dopo 0,24 secondi di guardia i guantoni cominciano a caricare; a 0,80 sono pieni e compare
  «Caricato!». Il pugno caricato vale fino al 30% in più, costa fino al 45% di fiato in più e consuma di più la guardia
  di chi para. La carica resta per 0,32 secondi dopo che i guantoni scendono: il tempo di colpire. Non si resta fermi
  a caricare: è la guardia che lavora mentre ci si difende.
- **Deviazione.** Guardia alzata negli ultimi 0,15 secondi prima dell'impatto, dal lato giusto (alta per i pugni al
  viso, bassa per quelli al corpo): il pugno viene deviato («Deviato!»). L'avversario perde equilibrio, resta scoperto
  e recupera 0,34 secondi più tardi; il pugno che segue è un contrattacco e vale la metà in più, di più ancora con la
  mano di quel lato. I pugni che sfondano la guardia (guantone rosso) non si deviano.
- **Arretramento rapido.** 52 centimetri indietro in un quarto di secondo; dopo 0,15 secondi si può già colpire. Un
  pugno che arriva corto fa comparire «Fuori tiro!», e il diretto che segue è un contrattacco.

## Quanto pesa un pugno

| Che cosa conta | Come |
| --- | --- |
| Forza | La potenza del pugile, che cresce con l'allenamento |
| Tecnica | Quanto pulito arriva il guantone: un colpo di striscio pesa un terzo di uno pieno |
| Fiato | Dal 92% senza fiato al 102% a pieno fiato |
| Equilibrio | 74% senza equilibrio; torna in poco più di un secondo, più piano mentre si cammina |
| Distanza | Fino al 22% in meno a braccio finito, fino al 28% in meno troppo vicino |
| Peso del corpo | Chi avanza mentre colpisce: fino al 20% in più. Chi arretra: fino al 14% in meno |
| Rotazione del busto | 8% in più per la mano caricata dal pugno precedente; 6% in meno per la stessa mano due volte |
| Carica | Fino al 30% in più dopo la guardia tenuta |
| Contrattacco | Dopo una schivata che ha fatto andare a vuoto un pugno: 20% in più, 50% se era all'ultimo istante o una deviazione. In più: perno 12%, schivata laterale 10%, arretramento 5%; mano e pugno giusti 12%, tutti e due sbagliati 8% in meno |
| Come si trova l'altro | Viene incontro al guantone: 10% in più, 25% con il montante. Preso di fianco: 15% in più. Preso mentre fa partire un suo pugno: 30% in più |

Le collisioni sono quelle della Fase 2: il guantone è un corpo nello spazio e colpisce se incontra la testa o il busto.

## Controller

Funzionano i controller che iOS presenta alle pagine web: DualShock 4, DualSense, Xbox Wireless e gli altri Bluetooth
compatibili. Il gioco li legge con la Gamepad API, che su iPhone poggia sul GameController di Apple. È la stessa in
Safari, dalla schermata Home e nell'app; provata qui solo con controller simulati.

| Comando | PlayStation | Xbox |
| --- | --- | --- |
| Passi | Levetta sinistra | Levetta sinistra |
| Telecamera | Levetta destra | Levetta destra |
| Jab | Quadrato | X |
| Diretto | Triangolo | Y |
| Gancio sinistro, gancio destro | Croce, Cerchio | A, B |
| Montanti | R1 tenuto + un pugno | RB tenuto + un pugno |
| Al corpo, e guardia bassa | L2 tenuto | LT tenuto |
| Guardia, che carica il pugno | R2 | RT |
| Schivata verso la levetta; a levetta ferma, arretramento | L1 | LB |
| Schivate | Croce direzionale, sinistra e destra | uguale |
| Arretramento | Croce direzionale, giù | uguale |
| Colpo firma | Croce direzionale, su; oppure R1 + L2 | su; oppure RB + LT |
| Cambia vista, telecamera a posto | R3, L3 | Levetta destra e sinistra premute |
| Pausa | Options | Menu |

- **Riconoscimento.** Dal nome che il controller dichiara: DualSense, DualShock 4, Xbox, Switch; gli altri sono
  «Controller» e usano la disposizione standard. Se non la dichiarano, la pagina Controlli lo dice.
- **Avvisi.** «DualSense (PS5) collegato», «… scollegato». Se si scollega durante un incontro giocato con il
  controller, il gioco va in pausa.
- **Passaggio.** Un controller compare a una pagina solo dopo che se ne preme un pulsante. Da quel momento comanda
  chi è stato usato per ultimo: i suggerimenti cambiano nome ai comandi da soli.
- **Mappa.** In **Impostazioni › Controlli**, tocca una funzione e premi il pulsante che vuoi darle. Un pulsante fa una
  cosa sola. Ci sono funzioni in più da assegnare: montante sinistro e destro, corpo sinistro e destro, guardia bassa,
  perni.
- **Regolazioni.** Sensibilità della levetta (60–160%), zona morta (8–40%), corsa dei grilletti (10–90%), velocità
  della telecamera (40–200%), levetta destra su e giù per distanza o altezza.
- **Vibrazione.** Quella del controller, dove il browser la offre; altrimenti quella del telefono, dove il sistema la concede.
- **Menu.** Si scorrono anche con il controller.
- **Limiti noti di Safari.** Il clic del touchpad e il tasto Share dei controller Sony non arrivano alle pagine web.

## Controlli: quattro modalità

| Modalità | Che cosa fa |
| --- | --- |
| Touch invisibile | I gesti come sono. Un controller collegato funziona appena lo usi |
| Touch su misura | In più: larghezza della metà delle gambe (35–65%), gambe a destra, fascia della telecamera (12–38%), funzione di ogni gesto |
| Controller | Finché è collegato, durante l'incontro lo schermo non risponde ai tocchi: niente pugni per sbaglio. Senza controller tornano i gesti |
| Ibrida | Schermo e controller insieme: per esempio gambe sulla levetta e pugni con il pollice |

Per tutte: sensibilità del movimento (60–160%), sensibilità dei gesti (70–140%), tempo della pressione prolungata
(90–260 ms), lunghezza del montante. **Ripristina i controlli predefiniti** rimette tutto com'era. Ogni scelta si salva
da sola con la carriera. La pressione prolungata resta sempre guardia e pugno caricato; il colpo firma resta a due dita.

## I difetti del video

Il video (16 secondi, iPhone, Safari, versione precedente) è stato guardato immagine per immagine.

| Difetto | Che cosa si vedeva | Causa | Dopo la correzione |
| --- | --- | --- | --- |
| Il pugile vibra | Tutto il corpo saltava di 2,5–2,8 cm tra un'immagine e l'altra | Respiro e molleggio erano calcolati come tempo × velocità, e la velocità cambia con la stanchezza: più l'incontro andava avanti, più ogni piccolo cambio spostava tutto il corpo da un'immagine all'altra | Fasi accumulate. Stesso incontro: salto più grande da 27,9 a 4,7 mm ai fianchi, inversioni da 90–100 a 0 su 240 immagini. In tre incontri a caso nel browser: 0, 0 e 1 episodi contro 24 e 21 |
| Il guantone non è infilato | Polsino come un anello vuoto attorno a un avambraccio sottile; polso piegato in modo innaturale | Il polsino era un tubo aperto e il polso non aveva limiti: all'impatto piegava da 43 a 123 gradi | Polsino con la sua fodera, che segue l'avambraccio di ogni corpo; polso entro 29–34 gradi in tutti gli otto pugni |
| La risoluzione cala da sola | Immagine a blocchi per tutto il video: 0,7 punti per punto di schermo | Il regolatore alleggeriva l'immagine a ogni ritardo, fino al fondo, senza controllare se serviva; e ricordava il fondo per la volta dopo | Regolatore nuovo: vedi sotto |
| La telecamera attraversa l'avversario | Dopo il colpo firma volava per 4,8 metri in 18–19 immagini, a 15–33 cm da un pugile | Il ritorno dalla scena era un volo, e la scena durava quasi un secondo dopo l'impatto | Uno stacco. La scena finisce un terzo di secondo dopo l'impatto: da 2,43–2,47 a 1,80–1,83 secondi. Punto più vicino a un pugile: 1,56–1,69 m |

Nel video le immagini nuove sono da 37 a 49 al secondo durante l'azione e 60 nelle scene, con la cadenza di immagini
che costano 25–33 millisecondi l'una (una su tre ripetuta, a tratti una su due). L'immagine era già al minimo: non era
la quantità di punti a rallentare.

## Il regolatore nuovo

Regola: **un'immagine più leggera deve dimostrare di servire.**

1. Al primo ritardo vero toglie poco: scala 90, 80, 70%.
2. Se con l'immagine più leggera il ritmo torna, la rimette piena una volta, per vedere se era davvero lei. Se il
   ritardo torna, scende di nuovo e resta («è servito»). Se non torna, era un ritardo passeggero.
3. Arrivato al 70% della scala, cioè a metà dei punti, confronta: se il ritardo non è calato almeno del 30%, non era
   l'immagine. La rimette piena («non è servito») e non ci riprova per tre minuti; poi sei, dodici, fino a trenta.
4. Su un telefono non scende mai sotto la qualità Leggera (un punto disegnato per ogni punto di schermo). Dal 29 dicembre 2026 c'è
   un'eccezione, ed è di un'altra regola: dopo un blocco del gioco si può arrivare alla Minima ([GRAFICA.md](GRAFICA.md)).
5. Se il lavoro del gioco stesso riempie più dell'80% del tempo di un'immagine, non tocca l'immagine: non è lei.
6. Con **Immagini al secondo: Automatico**, se non resta niente da togliere e il ritardo continua, passa a un passo
   regolare più lento (30 al secondo; 40 o 30 sugli schermi a 120): immagini tutte uguali invece di un passo che
   inciampa. Riprova con 60 nei momenti tranquilli, e lo tiene solo se regge 15 secondi di azione. Con **60** non lo
   fa mai.
7. Con **Grafica: Alta** l'immagine resta sempre al massimo. Con **Leggera** resta sempre leggera.
8. Quello che il gioco ricordava del vecchio regolatore viene buttato al primo avvio.

Provato su telefoni simulati, nel gioco vero dentro il browser (schermo 393 × 852, densità 3):

| Telefono simulato | Che cosa succede |
| --- | --- |
| In ritardo un'immagine su quattro, qualunque cosa si disegni | Scala 90% a 1,3 s, 80% a 2,2 s, 70% a 3,4 s; a 5,5 s torna piena: «non è servito». Più leggera per 4,2 secondi su 60 |
| In ritardo più di un'immagine su tre, qualunque cosa si disegni | Scala 90, 80, 70% in 2,5 s; piena a 4,1 s; passo regolare di 30 a 7,3 s; all'angolo riprova 60 e torna a 30 in meno di due secondi |
| Il costo dipende dall'immagine | 90% a 0,9 s; a 3,4 s torna piena per controllare; a 4,1 s di nuovo 90%: «è servito». Poi 60 al secondo |

## Prestazioni: che cosa è stato misurato

Qui non c'è un iPhone e nemmeno una scheda grafica: il disegno è fatto dal processore. Per questo valgono i conteggi
e i tempi del lavoro del gioco, non le immagini al secondo.

| Che cosa | Misura | Giudizio |
| --- | --- | --- |
| Lavoro del gioco per immagine, senza disegno (regole, avversario, animazione, interfaccia), motore di Chrome | 0,19–0,22 ms in media, 0,4–0,5 al 99%, 1,7 al massimo, su tre minuti | Non è un collo di bottiglia: ne sono disponibili 16,7 |
| Lo stesso sul motore di Safari (JavaScriptCore, Linux) | 0,09 ms in media, mai oltre 2 ms su 1800 immagini | Come sopra |
| Con gli ordini di disegno (senza scheda grafica) | 1,8 ms di solito, 2,6–3,1 al 95% | Come sopra |
| Memoria in un incontro di tre minuti | da 12,0 a 12,5 MB | Stabile |
| Create dopo il gong: programmi grafici, texture, geometrie | Niente; una sola rifinitura di texture all'inizio del secondo round | Nessuno scatto da caricamento |
| Riempite a ogni immagine | 1,8 KB (le ossa dei due pugili) | Trascurabile |
| Richieste di rete durante l'incontro | 0 | La rete non c'entra |
| Disegni per immagine | 53–57 | Pochi |
| Triangoli per immagine | 403–414 mila, uguali a ogni qualità | Reggibili da un telefono recente; la qualità cambia i punti, non i triangoli |
| Punti disegnati (schermo 393 × 852, densità 3) | Leggera 393 × 852; Auto 668 × 1448 portati a 943 × 2045; Alta 865 × 1874 portati a 1179 × 2556 | – |
| Tempo per leggere i segnali del dito | 0,0–0,1 ms per immagine, con 0,7–1,1 segnali per immagine | Non è un collo di bottiglia qui; quanti ne manda un iPhone lo dice il rapporto |
| Ricalcoli di disposizione della pagina causati dal tocco | 0–2 su 500 immagini (Chrome) | Ipotesi scartata: niente è stato cambiato |

Cause trovate e corrette: il tremolio, il regolatore che alleggeriva senza motivo, il volo della telecamera, il
ritardo tra gesto e pugno. Cause cercate e non trovate nel gioco: calcoli, memoria, caricamenti, rete, collisioni.

### La prova di fluidità

**Impostazioni › Prova di fluidità** scrive che cosa ha fatto il dispositivo nell'ultimo incontro, con un pulsante per
copiarlo. Serve a trovare la causa vera su un telefono vero, perché separa le possibilità:

| Riga del rapporto | Che cosa distingue |
| --- | --- |
| Immagini al secondo: in azione senza dita, con un dito, nelle scene | Se il ritardo viene dal tocco, o c'è solo quando si combatte |
| Puntuali, un aggiornamento dopo, due o più dopo | Ritardi piccoli e continui, o scatti rari |
| Lavoro del gioco per ogni immagine, e in quelle in ritardo | Il processore, o la scheda grafica che fa aspettare il gioco |
| Lavoro del browser dopo ogni immagine | L'interfaccia sopra la scena e la consegna dell'immagine |
| Segnali di tocco per immagine | Un telefono che manda più segnali di quante immagini disegna |
| Regolatore e passo regolare | Se alleggerire l'immagine è servito |

C'è anche un contatore da tenere in un angolo durante il gioco: immagini al secondo, la più lenta dell'ultimo mezzo
secondo, quota dell'immagine piena.

### 120 immagini al secondo

Su iPhone con schermo a 120 Hz Safari mostra le pagine a 60 per scelta di Apple. Il limite si toglie in Impostazioni ›
App › Safari › Avanzate › Feature Flags, spegnendo «Prefer Page Rendering Updates near 60fps»; poi nel gioco
**Immagini al secondo: Massime**. Questo vale per Safari; per il gioco aperto dalla schermata Home e per l'app non è
verificato. Il gioco è pronto: la simulazione gira a 120 passi al secondo comunque e il ritmo si adatta a schermi da
30 a 240.

## Telecamera

- Resta dietro il pugile, con schiena e spalle in vista.
- Oltre ai guantoni tiene conto della testa del giocatore, che in un gancio di destro passa proprio davanti al viso
  dell'altro; gira attorno piano, per la durata dello scambio, e non risponde al singolo pugno.
- Dalle scene torna con uno stacco, mai con un volo.
- Arretramento, montanti, pugni caricati e leva analogica sono nelle prove di stabilità.

Misura sugli stessi incontri (nove avversari, schermo verticale e orizzontale, 12 secondi ciascuno, tutti i pugni e
le schivate), cambiando solo la telecamera:

| | Prima | Adesso |
| --- | --- | --- |
| Viso dell'avversario in vista, in media | 94,6% | 95,3% |
| Tempo con più di metà del viso coperta | 3,7% | 3,2% |
| Quanto gira l'immagine, al 95% | 44,1 gradi al secondo | 45,0 |
| Quanto gira l'immagine, al massimo | 97,6 | 99,8 |

È un guadagno piccolo, e l'immagine gira quanto prima. Contro Bullone, Tamburo, Cemento e Fulmine più di metà del
viso resta coperta per il 5–6% del tempo.

## Prove

Superate:

- **260 test automatici** in 16 serie, 46 in più: gesti (22), regole delle mosse (23), controller (23), regolatore e
  rapporto di fluidità (32), movimento e guantoni (15), telecamera (10 + 4), più le serie che c'erano. Compresa quella
  del gioco senza rete.
- **Ogni pulsante di ogni schermata**, premuto nel gioco vero: 683 pressioni su 43 schermate (menu, mappa, spogliatoio,
  opzioni, i sette esercizi fino alla pagina finale, incontro, pausa con tutte le sue pagine, angolo, risultato vinto e
  perso, partita nuova e lezione), in verticale e in orizzontale. Nessun errore.
- **Un giro di carriera con i pulsanti veri**: 17 incontri di fila tra Italia, Europa, Messico, Medio Oriente e Stati
  Uniti, tornei e titoli compresi. In WebKit: pugile nuovo, lezione, mappa, un titolo, «Continua», palestra, chiusura
  e riapertura con la carriera al suo posto.
- **I sette esercizi con i gesti**, uno per uno fino alla fine: 21 controlli.
- **Equilibrio del gioco** rifatto con le regole nuove, 60 incontri per casella: principianti, medi ed esperti vincono
  quanto prima contro ogni avversario (per esempio il principiante 100, 100, 80, 100, 52, 45, 50, 57 e 8%; il medio
  65% con Santoro); chi preme a caso perde come prima.
- **Tutti e sei i pugni, schivate, guardia, pugno caricato, due pollici insieme, arretramento** nel gioco vero: 12
  controlli in Chrome, 14 in WebKit, in verticale e in orizzontale. Nessun errore.
- **Latenza dei comandi**: la tabella sopra.
- **Controller**: quattro controller simulati con i nomi veri (Xbox, DualShock 4, DualSense, un 8BitDo generico), 31
  controlli ciascuno: collegamento, avviso, ogni pulsante, levette, montanti e corpo con i tasti tenuti, guardia,
  telecamera, pausa, scollegamento con pausa, ritorno al tocco. La lezione di Ada completata con il solo controller.
- **Cambio di modalità e salvataggio**: le quattro modalità, ogni regolazione, mappa dei gesti e dei pulsanti,
  ripristino, riapertura.
- **Lezione di Ada** a soli gesti con i due passi nuovi (carica e arretramento); i **sette esercizi** della palestra
  avviati uno per uno.
- **Incontro prolungato**: tre minuti, lavoro e memoria nella tabella sopra. Un incontro a caso di 150 secondi con il
  regolatore acceso: 6900 immagini, 12 colpi firma, nessun tremolio, nessun errore.
- **Atterramento**: conteggio, ritorno con un solo stacco, a 2,51 m dal pugile più vicino.
- **Rapporto di fluidità** in tempo reale su Chrome e su WebKit: i numeri tornano.

Non superate, o non fatte:

- **Un incontro di un minuto con il disegno acceso** non finisce nel tempo a disposizione senza scheda grafica: c'è
  solo il riscaldamento.
- **L'atterramento del giocatore**: nella prova ha chiuso l'incontro, il ritorno della telecamera non si è visto.
  È lo stesso codice di quello dell'avversario.

## Corretto durante le prove

- **La pagina alla fine di un esercizio in palestra non compariva.** L'errore era nella versione precedente, online
  dal passaggio «Grafica e fluidità»: finito un esercizio restava la palestra senza pulsanti e bisognava riaprire il
  gioco. Le ricompense venivano salvate lo stesso. Causa: un solo nome usato per due cose, la scena per il regolatore
  e l'esercizio in corso. Trovato premendo ogni pulsante; corretto.
- **Il pulsante dopo l'incontro** («Continua», e «Getta la spugna» dalla pausa) non rispondeva: la misura del lavoro del
  browser, aggiunta in questa fase, aveva preso il nome dell'azione. Mai andato online: trovato dal percorso completo
  su WebKit prima della consegna. Ora una prova automatica vieta a qualunque parte del gioco di coprire così una sua
  azione.
- **Il regolatore** ha cambiato regole più volte sui telefoni simulati prima di arrivare a quelle scritte sopra; le
  prove automatiche del ritmo, con quelle del rapporto, sono passate da 23 a 32.
- **Il consiglio del rapporto di fluidità** diceva «il limite è il processore, non la grafica» quando il gioco occupa
  più di metà del tempo: su un telefono quel tempo può essere anche la scheda grafica che fa aspettare. Ora lo dice.
- **Una modifica alla telecamera** (aspettare la fine della schivata prima di girare) non cambiava niente di
  misurabile in ciò che si vede: è stata tolta.
- **Questo documento**: i numeri sono stati ricontrollati sui registri delle prove e sul codice; il valore del
  contrattacco era scritto sbagliato ed è stato corretto.

## Che cosa non è verificato

- **La causa dei rallentamenti sul telefono del video.** Non è la quantità di punti (l'immagine era già al minimo) e
  non sono i calcoli del gioco misurati qui. Restano possibili, e non verificati: la registrazione dello schermo
  stessa, il calore, le dita sullo schermo, l'interfaccia sopra la scena, la scheda grafica. Il rapporto della Prova
  di fluidità è fatto per dirlo.
- **Le immagini al secondo su iPhone dopo le correzioni.** Le uniche misure su un telefono vero sono quelle del video,
  fatte sulla versione precedente e mentre lo schermo veniva registrato.
- **Controller veri.** Nessun DualShock, DualSense o Xbox è stato collegato: sono stati simulati con i nomi e la
  disposizione che dichiarano. Vibrazione e nomi dei pulsanti su iPhone vanno guardati dal vero.
- **L'app Xcode** non è stata compilata qui. Non ha un ponte suo verso GameController: usa la stessa Gamepad API
  della pagina.
- **Il Risparmio energetico** di iPhone porta le pagine a 30 immagini al secondo: è noto dalle segnalazioni, non
  provato qui. Il rapporto lo riconosce dallo schermo a 30.
- **Il polso limitato** cambia un poco l'aspetto di ogni pugno: guardato in immagini per il giocatore, La Gru, la
  lezione, quattro esercizi e WebKit, non per tutti i corpi.
- **Profili di controlli con un nome** non ci sono: si salva una configurazione, quella in uso.

## Fonti

- Safari a 60 immagini al secondo sugli schermi a 120: [WebKit 294338](https://bugs.webkit.org/show_bug.cgi?id=294338),
  [WebKit 272226](https://bugs.webkit.org/show_bug.cgi?id=272226),
  [MacRumors](https://www.macrumors.com/how-to/enable-smoother-120hz-browsing-in-safari/),
  [iDownloadBlog](https://www.idownloadblog.com/2026/05/04/120fps-browsing-safari/)
- Controller nelle pagine web: [Gamepad, W3C](https://w3.org/TR/gamepad),
  [WebKit 266293](https://bugs.webkit.org/show_bug.cgi?id=266293),
  [WebKit 288840](https://bugs.webkit.org/show_bug.cgi?id=288840),
  [WebKit 311151](https://bugs.webkit.org/show_bug.cgi?id=311151)
- Rallentamenti di WebGL su iPhone segnalati da altri, nessuno con una causa confermata che valga per questo gioco:
  [WebKit 255987](https://bugs.webkit.org/show_bug.cgi?id=255987),
  [WebKit 234303](https://bugs.webkit.org/show_bug.cgi?id=234303),
  [WebKit 205454](https://bugs.webkit.org/show_bug.cgi?id=205454),
  [WebKit 149578](https://bugs.webkit.org/show_bug.cgi?id=149578),
  [forum Babylon.js, iOS 18](https://forum.babylonjs.com/t/2x-fps-drop-after-spending-20-seconds-ios-18/54541),
  [Motion, quando i browser rallentano le animazioni](https://motion.dev/magazine/when-browsers-throttle-requestanimationframe)

## File

`web/src/thumbs.js` (gesti), `web/src/pads.js` (controller, nuovo), `web/src/input.js` (ingressi),
`web/src/sim.js` e `web/src/moves.js` (carica, deviazione, arretramento, peso del pugno), `web/src/pacer.js`
(regolatore), `web/src/stage.js` e `web/src/main.js` (misure, rapporto), `web/src/anim.js` (fasi), `web/src/gear.js`,
`web/src/fighter.js` e `web/src/rig.js` (guantone e polso), `web/src/camera.js` e `web/src/bout.js` (telecamera),
`web/src/ui.js`, `web/src/hud.js`, `web/src/text.js` (pagine e testi), `tests/pads.test.mjs` (nuovo) e le altre serie.
