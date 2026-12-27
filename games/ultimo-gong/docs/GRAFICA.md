# ULTIMO GONG 2.0 – Grafica e fluidità

> Questo è il rapporto com'era alla consegna. Il regolatore è stato poi rifatto: alleggerisce l'immagine solo se questo
> la fa arrivare in tempo e su un telefono non scende sotto la qualità Leggera. Per il ritmo vale
> [COMANDI-4.md](COMANDI-4.md); livelli, nitidezza e preparazione sono ancora questi.

![Lo stesso istante prima e dopo, sui punti veri di uno schermo da telefono](img/grafica.jpg)

Questo passaggio non aggiunge contenuti: rende l'immagine più definita e il movimento più regolare, senza
togliere niente ai telefoni meno potenti. Non cambia le regole del combattimento, i comandi o la carriera.

## Che cosa cambia

| Prima | Adesso |
| --- | --- |
| L'immagine era disegnata a una risoluzione più bassa di quella dello schermo e ingrandita dal browser, sfocandola | Il gioco riempie tutti i punti dello schermo. La scena viene portata a quella misura con un passaggio di nitidezza che non crea aloni: cuciture, scritte, barba e muscoli sono netti |
| Quattro livelli di dettaglio; in automatico si arrivava al terzo | In automatico si arriva anche al quarto, se il telefono lo regge |
| Se il telefono rallentava, il gioco scendeva di un livello intero: un piccolo scatto e un salto visibile | Prima cambia la **scala del disegno**, di poco per volta e senza ricostruire niente: non si vede. Il livello cambia solo quando serve davvero |
| I tentativi di tornare a una qualità più alta potevano cadere in mezzo a una ripresa | Si sale **solo quando nessuno combatte** (presentazione, angolo, conteggio, menu). In ripresa si può solo alleggerire |
| Con il risparmio energetico dell'iPhone, che ferma lo schermo a 30 immagini al secondo, il gioco credeva di essere lento e abbassava la grafica | Il gioco riconosce che è lo schermo a dare 30 immagini e lascia la grafica com'è |
| Il tempo tra un'immagine e l'altra arrivava al gioco con le piccole irregolarità dell'orologio | Il gioco avanza di passi uguali a quelli dello schermo: il movimento è uniforme |
| Sugli schermi a 120 immagini al secondo il ritmo poteva oscillare | Metà esatta delle immagini finché la grafica non è al massimo, poi tutte |
| Ogni incontro ripartiva dal livello medio | Il gioco ricorda, per palestra, incontri e mappa, il meglio che il telefono ha retto mentre si combatteva, e riparte da lì anche il giorno dopo |
| Al primo angolo il gioco costruiva l'allenatrice e preparava due programmi grafici in quel momento: una pausa | Tutto ciò che compare più tardi (angolo, scintille, scie dei guantoni, sacco, pera, corda) viene preparato sotto il cartellone, prima del gong |
| A ogni immagine il programma delle ombre veniva ricalcolato da 4 a 10 volte | Mai, dopo il caricamento |
| Il bordo delle ombre aveva una grana di puntini | Bordo morbido e pulito; ai livelli bassi costa meno di prima |

## I quattro livelli

| Livello | Punti disegnati per ogni punto della pagina | Punti sullo schermo | Ombre | Sfondo sfocato |
| --- | --- | --- | --- | --- |
| 1 | 1 | 1 | 1024, bordo stretto | no |
| 2 | 1,3 | fino a 1,8 | 1536, bordo stretto | sì |
| 3 | 1,7 | fino a 2,4 | 2048, bordo largo | sì |
| 4 | 2,2 | fino a 3 | 2048, bordo largo | sì |

Nessun livello supera i punti che lo schermo ha davvero. Dentro ogni livello la scala del disegno scende fino al 70 %
(fino al 50 % sugli schermi molto grandi).

In **Opzioni > Grafica** si sceglie **Automatica** (consigliata), **Leggera** (livello 1 fisso) o **Alta** (livello 4
fisso). Dopo un incontro, in **Opzioni**, la riga «Fluidità nell'ultimo incontro» dice quante immagini al secondo sono
arrivate, quante ne mostra lo schermo, il livello e le misure della scena e dell'immagine finita.

## Misure

Fatte su un computer senza scheda grafica: valgono i conteggi, non i tempi.

| Che cosa | Prima | Adesso |
| --- | --- | --- |
| Programmi, texture e geometrie creati dopo il gong in un incontro intero, primo angolo compreso | 2, 9 e 16 | 0 |
| Lo stesso in palestra, all'inizio di ognuno dei sette esercizi e della lezione | non misurato | 0 |
| Ricalcoli di un programma grafico per ogni immagine: palestra, incontro, angolo | 10, 4, 8 | 0 |
| Disegni per ogni immagine in un incontro | 59–61 | 55–58 |
| Memoria usa e getta per ogni immagine, a regime | 119 KB | 97 KB |

Della memoria usa e getta che resta, la gran parte sono numeri che il motore di Chrome mette da parte uno a uno e
quello di Safari no: su iPhone è meno.

### Le tre sale di una tappa sola

Miniera, casinò e Arsenale confrontati con l'Europa e l'America: stesso incontro fermo, stessa telecamera, livello 3,
390 × 844. Cambia solo la sala, quindi i conteggi si possono confrontare.

| | Europa | America | Media | Miniera | Casinò | Arsenale |
| --- | --- | --- | --- | --- | --- | --- |
| Disegni per ogni immagine | 55,2 | 56,0 | 55,6 | 54,2 | 55,2 | 54,0 |
| Triangoli della sala | 35.028 | 25.980 | 30.504 | 30.426 | 30.434 | 23.691 |
| Memoria delle texture, MB | 63,2 | 57,4 | 60,3 | 54,1 | 57,5 | 54,9 |
| Tempo di un'immagine senza scheda grafica, ms | 410 | 430 | 420 | 419 | 416 | 413 |

I tempi sono di un computer condiviso e oscillano: le cinque sale sono alla pari. Su un telefono vero non sono stati
misurati. Ai livelli 1 e 4 i conteggi stanno nello stesso ordine.

## Prove

- **214 test automatici**, tutti superati; 20 in più.
- **23 sul ritmo**, con telefoni simulati: uno veloce sale al livello 4 e ci resta; uno medio si ferma appena sotto
  ciò che non regge; uno lento perde scala e non livello; uno debole arriva al livello 1 in meno di 8 secondi; uno che
  si scalda si alleggerisce subito e recupera all'angolo; un'immagine in ritardo non cambia niente; il risparmio
  energetico non alleggerisce mai l'immagine; schermi da 30 a 240 immagini al secondo; memoria tra scene e tra giorni.
- **3 sulle ombre**: il filtro entra nel programma del motore grafico, e avvisa se un aggiornamento del motore lo cambia.
- **Tutte le arene** dopo la preparazione sotto il cartellone: nessun errore, niente fuori posto, niente creato dopo.
- **Due incontri interi a soli gesti**, verticale e orizzontale con un mancino: gesti chiesti e ricevuti coincidono.
- **La lezione intera** su schermo piccolo (320 × 568), normale e orizzontale; esercizi, pausa, telecamera, opzioni con
  il cambio di qualità a incontro in corso.
- **WebKit**, il motore di Safari: palestra, incontro con gesti, pausa.
- **Aggiornamento** dalla versione precedente con una carriera già iniziata: resta com'è.

## Che cosa non è verificato

- **La fluidità su un iPhone vero.** Qui non c'è un telefono. Quello che è provato è il comportamento del regolatore
  con telefoni simulati e il fatto che niente venga più preparato a incontro iniziato. Il numero vero è nella riga
  «Fluidità nell'ultimo incontro» delle Opzioni.
- **Quanto pesa il livello 4 sui telefoni più vecchi.** In automatico il gioco lo prova solo a bocce ferme e torna
  indietro se non regge.

## File

`web/src/pacer.js` (il regolatore), `web/src/shade.js` (il bordo delle ombre), `web/src/stage.js` (risoluzione, nitidezza),
`web/src/main.js` (il ciclo delle immagini e la preparazione), `tests/pace.test.mjs`, `tests/shade.test.mjs`.
