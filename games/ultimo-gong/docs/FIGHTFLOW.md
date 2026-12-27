# FightFlow Control

Richiesta del 24 dicembre 2026: due soli pulsanti sullo schermo, pugni a gesti, mosse speciali e mosse finali. Sostituisce la
regola precedente «nessun pulsante». Motore, regole del combattimento, camminata a 360°, telecamera e controller restano gli
stessi.

Aggiornamento dello stesso giorno: le mosse speciali hanno anche un pulsante che compare solo quando servono, e ci sono sequenze e
combinazioni personali. Vedi [Dual Thumb](DUAL-THUMB.md).

Aggiornamento del 27 dicembre 2026: ogni lato dello schermo è una mano, e la Guardia sul pulsante si chiama **Parata**. I pugni e i
passi sono descritti in [COMANDI-5.md](COMANDI-5.md); i due pulsanti, le mosse speciali e quelle finali sono ancora questi.

## I due pulsanti

| Pulsante | Dove | Come si usa |
| --- | --- | --- |
| Parata | In basso a sinistra | Tenuto premuto: guardia alta. Rilasciato: posizione normale. Trascinando il pollice si cammina con la guardia alta; con uno scatto parte il pugno di quel lato. Due tocchi, il secondo tenuto: guardia bassa |
| Schivata | In basso a destra | Un tocco: una schivata. Tenuto premuto non fa altro |

La direzione della schivata si decide in quest'ordine:

1. il pollice che cammina, se sta andando da qualche parte (indietro: arretramento; avanti e vicino: perno);
2. il pugno che sta arrivando: via dal guantone;
3. la posizione: verso il lato con più spazio, o indietro se siete petto contro petto.

Senza tocco non parte nessuna schivata: dal 27 dicembre 2026 il pulsante è **l'unico modo** di schivare sullo schermo. I gesti che
lo facevano (scorrere di lato con il destro, lanciare il sinistro di lato o indietro) non schivano più, e non si possono più
scegliere nelle impostazioni. Tastiera e controller non cambiano.

Tempi, fiato e recuperi sono quelli di prima. In **Impostazioni > Controlli** si
regolano grandezza e trasparenza; chi cammina con il pollice destro trova i due pulsanti scambiati. La guardia a
gesto, con il pollice fermo dall'altro lato, si può ancora scegliere in **Touch su misura**.

![Pulsanti, mosse speciali e una mossa finale](img/fightflow.jpg)

## Mosse speciali

Si chiedono con il pulsante che compare sopra la Schivata. Chi lo spegne in **Controlli > Mosse speciali** ha un gesto solo: **giù e
su con un pollice, senza staccare**. F sulla tastiera; croce direzionale in su o R1 + L2 sul controller. Quale mossa esce lo decide il momento. Il nome compare in un riquadro finché la mossa è
possibile, poi sparisce.

| Mossa | Quando | Che cosa fa | Si impara |
| --- | --- | --- | --- |
| Risacca | Dopo una schivata di lato | Gancio largo: più danno, stordisce più a lungo | Da subito, con Ada |
| Stoccata | Dopo un arretramento | Diretto che rientra da fuori tiro e lo spinge lontano | Battendo Bullone |
| Mannaia | Dopo un pugno deviato | Dall'alto: gli consuma la guardia e per 1,1 secondi non può coprirsi | Battendo La Gru |
| Cardine | Dopo il perno | Gancio al corpo: toglie il fiato | Battendo Cemento |

Costano 35 di grinta su 100, più il fiato. Non ridanno grinta e possono andare a vuoto. Chi non ha abbastanza grinta sente
«Serve più grinta» e non perde niente. La richiesta può arrivare un attimo prima: aspetta l'apertura per un terzo di secondo.

Con la grinta piena la stessa richiesta resta il colpo firma, come prima.

## Mosse finali

| Mossa | Colpi | Si impara |
| --- | --- | --- |
| Ultimo Gong | Corpo, montante, gancio del martello | Da subito |
| Mareggiata | Quattro colpi a onde e il montante | Vincendo il titolo europeo |
| Sipario | Una mano lunga che lo tiene fermo, poi il diretto | Battendo L'Ultimo Re |

Si può chiedere solo se l'avversario ha meno del 35% di vita **e** barcolla **e** è vicino, con almeno 50 di grinta.

- **Mai da sola**: se non la chiedi, l'incontro continua.
- **Si può rifiutare**: nel primo mezzo secondo una schivata o la guardia la fermano, e torna il 70% della grinta.
- **Può fallire**: se lui si riprende, se è fuori tiro o se suona la campana prima del primo colpo; torna metà della grinta.
- Dal mezzo secondo in poi è decisa: luci basse, tre inquadrature, rallentatore prima dell'ultimo colpo.
- Un tocco quando il cerchio si chiude rende più difficile rialzarsi. Non è un KO sicuro: l'avversario può farcela.

Quella da usare si sceglie in **Allenamento > Tecniche**. Le tecniche si ricavano dagli incontri già vinti: chi ha una carriera
avviata le trova subito.

## Come è fatto

| File | Contenuto |
| --- | --- |
| `web/src/thumbs.js` | Pulsanti e gesti, compreso «giù e su» |
| `web/src/flow.js` | Quale schivata esce da un tocco |
| `web/src/specials.js` | Numeri, condizioni e sblocchi di mosse e finali |
| `web/src/sim.js` | Le regole: quando si può, quanto costa, come fallisce |
| `web/src/poses.js`, `anim.js` | Animazioni proprie di ogni mossa |
| `web/src/bout.js` | Inquadrature, luci, rallentatore |
| `web/src/hud.js` | Pulsanti, riquadro con il nome, tacche sulla barra della grinta |

Nel combattimento tra due telefoni (ancora spento) le mosse passano dal server come ogni altro colpo; il protocollo è alla
versione 2 e tutti hanno le stesse tecniche.

## Provato

- 382 prove automatiche, 0 fallite. Venti riguardano solo mosse e finali, due le stesse mosse tra due telefoni con ritardi fino a 150 ms.
- Equilibrio, 90 incontri per casella. Le tecniche aiutano, senza decidere:

| Avversario | Giocatore alle prime armi, senza → con | Giocatore medio, senza → con |
| --- | --- | --- |
| Tamburo | 44% → 48% | 100% → 98% |
| Specchio | 51% → 63% | 98% → 99% |
| Fulmine | 46% → 71% | 98% → 100% |
| L'Ultimo Re | 14% → 11% | 68% → 66% |

- Nel gioco vero, con dita simulate: le quattro mosse, le tre finali, il rifiuto con schivata e con guardia, la lezione, la
  scelta della finale; telefono in verticale e in orizzontale, tablet, tastiera.
- Tutti i pulsanti dei menu premuti da una prova automatica su due forme di schermo: 0 errori.
- Un incontro intero e una mossa finale nel motore di Safari, su Linux: 0 errori.
- Calcolo per fotogramma durante un incontro, disegno escluso: 1,00 ms contro 1,04 della versione precedente.

## Difetti trovati e corretti durante le prove

- In lezione il gesto «giù e su» non arrivava alle regole: il passo nuovo non si poteva superare.
- Pollice sinistro tirato, tocco su Schivata e pollice staccato subito: partivano due arretramenti e il contrattacco arrivava in
  ritardo. Ora un tocco vale una schivata.
- Nell'ultima inquadratura del finale, in verticale, il pugile usciva dal bordo.
- Con tastiera e controller il riquadro mostrava il tasto giusto, ma il testo parlava del gesto.

## Non ancora provato

- Su un iPhone o iPad vero: posizione dei pulsanti sotto i pollici, vibrazione, fluidità durante la mossa finale.
- Con un controller vero e ad orecchio: i suoni nuovi sono controllati solo nel codice.
