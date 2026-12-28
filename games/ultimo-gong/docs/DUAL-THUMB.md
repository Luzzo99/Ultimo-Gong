# Dual Thumb Advanced

Richiesta del 24 dicembre 2026: due pollici, due comandi sempre presenti, pulsanti che compaiono solo quando una mossa è possibile.
Parte da [FightFlow](FIGHTFLOW.md): motore, regole, telecamera e gesti restano quelli. Una regola cambia: le mosse speciali non
sono più soltanto un gesto.

> **Aggiornamento, 27 dicembre 2026.** I pugni si tirano con tutti e due i pollici, uno per mano: vedi [COMANDI-5.md](COMANDI-5.md).
> Con il pulsante attivo nessun gesto chiede più una mossa speciale, e due dita insieme sono due pugni.

![Risacca, Grandine, mossa finale ed editor delle combinazioni](img/dual-thumb.jpg)

## Che cosa c'era già

Movimento libero, scatti e schivate con il pollice sinistro; sei pugni, colpi al corpo e pugno caricato con il destro; guardia e
schivata su due pulsanti; parata e schivata perfette; fiato, equilibrio, danni a testa e corpo, atterramenti e KO; quattro
contrattacchi speciali e tre finali; telecamera in terza persona; controller con tasti da scegliere; sensibilità dei gesti.
Niente di questo è stato rifatto.

## Il pulsante che va e viene

Compare sopra la Schivata, un po' più grande, con simbolo e nome. L'anello si svuota con il tempo che resta. Un tocco e la mossa
parte; quando non è più possibile, sparisce.

| Occasione | Che cosa compare |
| --- | --- |
| Dopo una schivata, un arretramento o un perno riusciti | Risacca, Stoccata, Cardine |
| Dopo un pugno deviato | Mannaia |
| Dopo una combinazione di almeno 3 pugni | Grandine o Argano |
| Con la grinta piena, da vicino | Il colpo firma (anello bianco) |
| Avversario che barcolla con meno del 35% di vita | La mossa finale (rosso, più grande) |

- Si vede solo se funziona davvero: grinta sufficiente, avversario a tiro, nessun colpo già in arrivo che userebbe l'apertura.
- Un solo pulsante alla volta, mai due.
- Chi stava già tirando pugni in quel punto non lo preme per sbaglio: per un attimo (da 0,12 a 0,42 secondi, secondo che cosa
  stava facendo il pollice) quel tocco resta un pugno. Uno scorrimento che parte dal pulsante resta un gesto.
- Il gesto «giù e su» funziona ancora. In **Controlli > Mosse speciali** si può tenere solo quello.
- Con il pulsante attivo, le due dita insieme valgono come gesto speciale solo se sono entrambe a destra: prima, un jab dato
  mentre si appoggiava il pollice sinistro poteva essere preso per una mossa speciale.
- Con tastiera e controller al suo posto c'è un'etichetta con il tasto. Il colpo firma vale da vicino anche lì: da lontano si legge «Troppo lontano» e la grinta resta.

## Sequenze

Dopo una combinazione di 3 o più pugni andata a segno restano 1,2 secondi.

| Sequenza | La combinazione finisce con | Colpi | Si impara |
| --- | --- | --- | --- |
| Grandine | Diretto o gancio | Quattro dall'alto; l'ultimo annebbia la vista | Battendo Metronomo |
| Argano | Montante o colpo al corpo | Fegato e montante; resta scoperto | Battendo Tamburo |

Costano 35 di grinta. Se un colpo va a vuoto, o l'avversario colpisce, la sequenza si ferma. Schivata e guardia la interrompono.

## Combinazioni tue

**Allenamento > Tecniche > Le tue**: tre o quattro pugni a scelta, dodici nomi, tre posti (il secondo dopo 3 vittorie in casa,
il terzo dopo 6). L'ultimo colpo pesa dal 35% al 50% in più, secondo lunghezza e varietà. Non si salvano combinazioni con un
pugno solo ripetuto, uguali a quelle note o già scritte. Aprono le sequenze come le altre.

## Vibrazione

- Android: vibrazioni diverse per impatti, mossa disponibile e mossa finale.
- iPhone dal browser: Safari non permette ai siti di vibrare. Il gioco usa l'unico passaggio noto, l'interruttore di sistema
  nascosto (iOS 18 e successivi). Apple può toglierlo, e sulle versioni recenti potrebbe già non funzionare. Nell'app nativa la vibrazione è quella di iOS.
- Controller: vibrazione del controller, come prima.

## Controller

Nuova azione **Solo la mossa finale**, da assegnare a un tasto in **Controlli > Controller**. Non ha un tasto di partenza: chi non
la sceglie usa quello delle mosse speciali, che continua a fare tutto.

## Come è fatto

| File | Contenuto |
| --- | --- |
| `web/src/thumbs.js` | Terzo pulsante, posizione, regola contro i tocchi per sbaglio |
| `web/src/sim.js` | `offers()` dice quale mossa è davvero possibile; sequenze colpo per colpo |
| `web/src/specials.js` | Numeri di Grandine e Argano |
| `web/src/combos.js` | Combinazioni personali: regole, nomi, peso |
| `web/src/haptics.js` | Vibrazione secondo il telefono |
| `web/src/hud.js`, `icons.js`, `css/style.css` | Disegno del pulsante |
| `web/src/poses.js` | Sei colpi nuovi |
| `web/src/pads.js` | Azione «mossa finale» |
| `tests/dual.test.mjs` | Prove dei due pollici |

Il combattimento tra due telefoni (ancora spento) conosce le sequenze dal protocollo 3 (adesso è il 4).

## Provato

- 403 prove automatiche, 0 fallite. Tra queste, oltre 4000 combinazioni di gesti dei due pollici su quattro forme di schermo e
  con i lati scambiati: ogni comando arriva una volta sola.
- Incontri simulati con due pollici disordinati, sulla versione pubblicata: 76 tocchi su 78 sul pulsante fanno partire la mossa,
  in 2 casi no.
- Nel gioco vero, con dita simulate, telefono in verticale e in orizzontale, lati normali e scambiati: le quattro mosse mentre
  l'altro pollice cammina, le due sequenze, il colpo firma, la finale, la lezione, l'editor.
- Schermo e densità di un telefono Android, in Chrome: pulsante e sequenze.
- Motore di Safari, su Linux: Risacca, Grandine e finale con il pulsante, 0 errori.
- 217 pressioni sui pulsanti dei menu in 32 schermate: 0 errori.
- Sequenze tra due telefoni simulati, con ritardi da 20 a 110 ms: stessi colpi, stesso ordine.
- Calcolo per fotogramma, disegno escluso: 1,27 ms contro 1,19 della versione precedente.
- Equilibrio, 70 incontri per casella, giocatore che tira combinazioni, senza → con le sequenze:

| Avversario | Alle prime armi | Medio |
| --- | --- | --- |
| Tamburo | 60% → 57% | |
| Cemento | 67% → 60% | |
| Specchio | 73% → 70% | |
| Fulmine | 76% → 79% | 96% → 100% |
| L'Ultimo Re | 17% → 17% | 60% → 50% |

Con 70 incontri uno scarto di una decina di punti può essere caso: le sequenze non rendono la carriera più facile.

## Difetti trovati e corretti durante le prove

- 82 tocchi su 137 non facevano partire niente: il pulsante compariva mentre un pugno era ancora in volo o l'apertura stava per
  chiudersi.
- Il pulsante stava dove il pollice riposa e tira i jab: spostato più in alto.
- Una schivata chiesta a metà sequenza arrivava dopo il colpo seguente.
- Lo stile del pulsante era in conflitto con quello dell'etichetta da tastiera.

## Non ancora provato

- Su un iPhone, un iPad o un Android vero: posizione sotto i pollici, vibrazione, fluidità.
- Con un controller vero, e i suoni ad orecchio.
