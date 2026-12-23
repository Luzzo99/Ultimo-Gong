# ULTIMO GONG 2.0 – Comandi nuovi

> Questo è il rapporto com'era alla consegna. Dopo, joystick e pulsanti sono spariti e si gioca a gesti: per il tocco
> vale [COMANDI-3.md](COMANDI-3.md), e per i gesti aggiunti dopo e i controller [COMANDI-4.md](COMANDI-4.md). Tempi delle
> schivate, contrattacco e tastiera sono ancora questi.

![La schivata a destra e a sinistra, con il contrattacco](img/comandi-schivate.jpg)

## Che cosa era stato chiesto e che cosa c'è adesso

| Richiesta | Risultato |
| --- | --- |
| Joystick virtuale a sinistra | La leva nasce sotto il pollice sinistro, in qualsiasi punto della metà sinistra dello schermo, e segue il dito. Muove il pugile in tutte le direzioni, piano o veloce |
| Schivata laterale sinistra e destra | Due frecce sotto il pollice destro. Passo di 42 centimetri in 0,26 secondi, testa che esce di altri 17, busto che si piega e carica il colpo, ritorno in guardia |
| Stessa qualità dai due lati | Stessi tempi, stesse distanze, stesso costo. La posizione di guardia è asimmetrica: a destra le anche restano indietro più a lungo, così la piega del busto si vede quanto a sinistra |
| Via la schivata bassa | Tolta del tutto: abbassata, sotto i pugni e «due pollici in giù» non esistono più, né per il giocatore né per gli avversari. La guardia bassa si fa in piedi |
| Contrattacco immediato | Il pugno parte da dentro la schivata, 0,14 secondi dopo il tocco sulla freccia. Il guantone può essere toccato anche prima: aspetta il suo momento e nessuno dei due comandi cancella l'altro |
| Telecamera dietro il pugile | Durante la schivata segue più in fretta: le spalle restano nell'inquadratura e l'avversario resta visibile. Ora anche gli esercizi con Ada sono visti da dietro |

## Tocco

| Dove | Gesto | Effetto |
| --- | --- | --- |
| Metà sinistra | Trascina | Passi, in ogni direzione |
| Metà sinistra | Lancia di lato e lascia, in meno di 0,23 secondi | Schivata, per avere il pollice destro già sul guantone |
| Freccia ◀ o ▶ | Tocca | Schivata |
| Freccia, con la leva in avanti | Tocca | Perno: giri attorno all'avversario |
| Guantone | Tocca | Diretto di quella mano |
| Guantone | Scorri in su, in giù, di lato | Montante, colpo al corpo, gancio |
| Dalla freccia al guantone | Scivola senza staccare | Schivata e contrattacco in un gesto solo |
| Scudo | Tieni premuto | Guardia alta |
| Scudo | Tieni e scendi | Guardia bassa |
| Medaglione | Tocca quando è pieno, poi a tempo | Colpo firma |
| Quarto superiore dello schermo | Un dito, due dita | Gira e avvicina la telecamera |

I pulsanti si dispongono da soli secondo lo schermo e le zone coperte dell'iPhone (tacca, barra in
basso). Un tocco un po' fuori conta per il guantone più vicino. Con tastiera o gamepad spariscono.

## Tastiera e gamepad

Uno schema solo, con le stesse mosse.

| | Tastiera | Gamepad |
| --- | --- | --- |
| Passi | WASD | Levetta sinistra |
| Schivata | Q, E | Levetta destra, a sinistra e a destra |
| Perno | Z, X, oppure W + Q o E | Croce a sinistra e a destra |
| Diretti | J, L | X, Y |
| Ganci | U, O | A, B |
| Montanti | K, I | RB tenuto + un pugno |
| Al corpo | M, punto | LB tenuto + un pugno |
| Guardia alta, bassa | Spazio, Maiusc | RT, LT |
| Colpo firma | F o Invio | LB e RB insieme |
| Pausa | Esc o P | Menu |
| Telecamera | Frecce, C cambia vista, R e V distanza, Pag su e giù altezza, 0 a posto | Levetta destra premuta: vista; croce su e giù: distanza; levetta sinistra premuta: a posto |

## Come funziona la schivata

Il pugno dell'avversario ti segue finché il guantone è colorato. Quando **sbianca** la traiettoria è
decisa, e chi si sposta lo fa passare a vuoto.

Secondi prima del contatto in cui ogni difesa riesce, misurati sul motore a distanza media. In
grassetto la parte che vale una schivata perfetta.

| | Diretto | Gancio | Montante | Al corpo |
| --- | --- | --- | --- | --- |
| Schivata | 0,34–0,08 (**0,22**) | 0,34–0,08 (**0,22**), solo via dal guantone | 0,34–0,08 (**0,22**) | 0,34–0,14 (**0,22**) |
| Perno | 0,40–0,10 (**0,24**) | 0,40–0,10 (**0,24**), solo via dal guantone | 0,40–0,10 (**0,24**) | 0,34–0,14 (**0,24**) |
| Passo indietro | 0,40–0,08 (**0,24**) | 0,40–0,14 (**0,24**) | 0,40–0,14 (**0,24**) | 0,38–0,14 (**0,24**) |
| Guardia alta | sì | sì | sì | attutisce |
| Guardia bassa | attutisce | attutisce | attutisce | sì |

Alzare la guardia giusta negli ultimi 0,15 secondi è una **parata**.

### Dal tocco sulla freccia al colpo

Schivata 0,20 secondi prima del contatto, poi diretto con la mano dallo stesso lato.

| Guantone toccato dopo | Il pugno parte a | Arriva a destra | Arriva a sinistra |
| --- | --- | --- | --- |
| 0 s, insieme alla freccia | 0,14 s | 0,33 s | 0,28 s |
| 0,10 s | 0,14 s | 0,33 s | 0,28 s |
| 0,14 s | 0,15 s | 0,34 s | 0,29 s |
| 0,20 s | 0,21 s | 0,37 s | 0,33 s |

La mano sinistra è quella davanti, per questo arriva prima; la destra fa più male. Dopo una schivata
perfetta il contrattacco vale 1,65 volte, dopo una riuscita 1,3; con il diretto o il gancio del
guantone che si accende d'oro c'è un altro 12 %. Al rallentatore della schivata perfetta basta un tocco per tornare a velocità piena.

## Imparare

- **Una lezione sola**, al posto di due. I pulsanti compaiono uno alla volta, quando servono.
- Chi ha già una carriera trova in palestra l'invito «Comandi nuovi». La carriera resta com'è.
- Nei primi incontri la freccia giusta si accende al momento giusto. Si spegne in **Opzioni > Aiuti visivi**.
- La pagina **Come si gioca** mostra tutti i gesti con le stesse icone dei pulsanti.

## Difficoltà

Percentuale di vittorie di quattro giocatori simulati (cento incontri per casella): a sinistra la
Fase 2, a destra adesso.

| Avversario | Solo attacco | Principiante | Medio | Esperto |
| --- | --- | --- | --- | --- |
| Bullone | 100 → **100** | 100 → **100** | 100 → **100** | 100 → **100** |
| Metronomo | 83 → **79** | 100 → **100** | 100 → **100** | 100 → **100** |
| La Gru | 14 → **15** | 80 → **86** | 100 → **100** | 100 → **100** |
| Volpe | 60 → **46** | 100 → **100** | 100 → **100** | 100 → **100** |
| Tamburo | 8 → **6** | 47 → **65** | 95 → **100** | 100 → **100** |
| Cemento | 0 → **0** | 45 → **40** | 100 → **99** | 100 → **100** |
| Specchio | 9 → **3** | 40 → **51** | 99 → **99** | 100 → **100** |
| Fulmine | 8 → **16** | 48 → **58** | 99 → **94** | 100 → **100** |
| Santoro | 0 → **0** | 5 → **4** | 63 → **71** | 100 → **100** |

Premere a caso non basta, schivare e rispondere sì. Santoro resta l'ultimo ostacolo.

## Prove eseguite

- **113 test automatici su 113**: gesti, tempi della schivata nei due sensi, contrattacco immediato,
  lezione, esercizi, salvataggi, stabilità dell'immagine, volto dell'avversario in vista.
- **Incontri interi giocati con dita simulate sui pulsanti veri**: iPhone in verticale e in
  orizzontale, schermi piccoli (320 × 568 e 667 × 375), iPad, pugile destro e mancino.
- **La lezione intera** con tocchi (verticale, orizzontale), con tastiera e con gamepad.
- **Ogni mossa** di tastiera e gamepad in un incontro vero; pausa, conteggio, colpo firma; telecamera
  con tasti, un dito e due dita; leva e pugno usati insieme.
- **I quattro esercizi** con i pulsanti nuovi.
- **Carriera completa** giocata da un bot attraverso l'interfaccia: nove avversari, titolo, nessun errore.
- **Aggiornamento dalla versione precedente**: carriera identica, si riapre senza rete; 133 KB da scaricare.
- **Senza rete**: copia completa, rete che cade a metà.
- **Motore di Safari** (WebKit, su Linux): lezione, incontri nei due orientamenti, apertura senza rete.
- **Salvataggi su claude.ai** con archivio simulato: nessun problema.
- **Memoria** stabile dopo quattro incontri; calcolo per fotogramma invariato.

## Errori trovati e corretti

| Errore | Correzione |
| --- | --- |
| Freccia e guantone toccati insieme: il pugno cancellava la schivata | Restano tutti e due, in ordine |
| Nell'esercizio «Schivate» un secondo tocco annullava la schivata già riuscita | Una schivata alla volta, come sul ring |
| Schivando a destra il busto restava dritto e il pugile usciva dal bordo in verticale | Piega del busto rifatta, telecamera più pronta |
| Il cerchio della schivata perfetta copriva il volto dell'avversario | Più piccolo e più breve |
| In verticale le scritte passavano sulla fronte dell'avversario | Stanno sopra le teste |
| Negli esercizi con Ada il pugile era tagliato dal bordo sinistro | Vista da dietro, come nell'incontro |
| Con la tastiera, Invio non faceva avanzare la lezione | Corretto |

## Che cosa è cambiato rispetto a prima

- Non esistono più: abbassata, sotto i pugni, passo di lato come mossa separata (la schivata ora è un
  passo di lato), schema di tastiera e gamepad «Guantoni», lezione delle gambe separata.
- I gesti a metà schermo della Fase 2 sono sostituiti dai pulsanti.

## Che cosa resta aperto

- **Un iPhone vero.** Misure dei pulsanti, tempi del tocco e fluidità sono provati con dita simulate e
  nel motore di Safari su Linux, mai su un telefono in mano.
- Compilazione in Xcode e ascolto dell'audio: non verificati.

## Tornare indietro

La versione prima di questa è il commit `1cb728f`. I salvataggi restano validi in tutte le versioni.
