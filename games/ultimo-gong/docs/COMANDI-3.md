# ULTIMO GONG 2.0 – Solo gesti

> Questo è il rapporto com'era alla consegna. Dopo si sono aggiunti il montante con la mano scelta, il pugno caricato,
> la deviazione, l'arretramento rapido e i controller, e i pugni partono prima: vale [COMANDI-4.md](COMANDI-4.md).
> Dal 27 dicembre 2026 ogni lato dello schermo è una mano: [COMANDI-5.md](COMANDI-5.md).

![Lezione, incontro e colpo firma senza un solo pulsante](img/gesti.jpg)

## Che cosa era stato chiesto e che cosa c'è adesso

| Richiesta | Risultato |
| --- | --- |
| Via tutti i pulsanti visibili | Durante incontri, lezione ed esercizi non c'è niente da premere: via leva, guantoni, frecce, scudo, medaglione, pausa e cinepresa. Restano solo le barre di energia, fiato e grinta, il tempo e i punti |
| Pollice sinistro: movimento libero trascinando | La leva invisibile nasce dove appoggi il dito, nella metà sinistra, e lo segue. Piano o veloce, in ogni direzione |
| Tap rapido: jab | Con la mano davanti, sinistra o destra secondo la guardia del pugile |
| Swipe in avanti: diretto | Con la mano dietro |
| Swipe diagonale: gancio sinistro o destro | Verso sinistra il gancio sinistro, verso destra il destro |
| Swipe dal basso verso l'alto: montante | È lo scorrimento lungo verso l'alto. La mano la sceglie il gioco: quella che continua la combinazione, o quella caricata dalla schivata |
| Swipe a sinistra e a destra: schivata laterale | Parte appena la direzione è sicura, senza aspettare che il dito si stacchi |
| Pressione prolungata: guardia | Si alza dopo 0,13 secondi di dito fermo e resta finché lo tieni |
| Niente schivata bassa | Non esiste, né per il giocatore né per gli avversari |

## Diretto e montante

Sul vetro «in avanti» e «dal basso verso l'alto» sono la stessa direzione. Li distingue la lunghezza: corto è il
diretto, lungo è il montante. La lezione misura il diretto di chi gioca e sceglie da sola la soglia; in
**Opzioni > Montante** si cambia: 100, 130 o 165 punti di schermo.

## Quello che i pulsanti facevano e adesso fa un gesto

Non è sparita nessuna mossa.

| Gesto | Effetto |
| --- | --- |
| Destro: scorri in giù | Colpo al corpo. In diagonale verso il basso scegli la mano |
| Destro: tieni premuto e scendi | Guardia bassa, in piedi |
| Sinistro in avanti e destro di lato | Perno: giri attorno all'avversario |
| Grinta piena: due dita insieme | Colpo firma, poi un tocco quando il cerchio si chiude |
| Tocca il tempo, in alto al centro | Pausa. Uscendo dall'app arriva da sola |
| Parte alta: trascina, due dita, due tocchi | Gira la telecamera, la avvicina, cambia vista |
| Sinistro lanciato di lato e staccato | Schivata, per avere il destro già pronto a colpire |

Il dito può restare sullo schermo: fermo è la guardia, e da lì un altro scatto è un altro colpo o un'altra schivata.
Da tastiera e gamepad non cambia niente.

## Imparare senza pulsanti

- **La lezione di Ada è rifatta.** Un dito luminoso disegna il gesto dove sta il pollice, uno alla volta. Se il gesto è
  un altro, Ada dice in che cosa: più corto, più lungo, più in diagonale, dall'altra parte.
- **Chi ha già una carriera** vede una volta sola la pagina «Via i pulsanti» prima di salire sul ring, e può provare con
  Ada. La carriera resta com'è.
- **Nei primi incontri** si accende il bordo dello schermo dal lato in cui schivare, o in basso se serve la guardia. Si
  spegne in **Opzioni > Aiuti visivi**.
- **In palestra** il segno sul bersaglio è il gesto da fare.
- **In pausa** c'è la voce «Comandi» con tutti i gesti.

## Prove

- **194 test automatici**, tutti superati. Quelli sui gesti coprono sette schermi, mancini, dita storte, tremanti e
  curve (meno del 3 % di errori), gesti da 0,04 a 0,4 secondi, tutte le combinazioni disegnate davvero.
- **Tre incontri interi giocati solo a gesti**, in verticale, in orizzontale e su 320 punti di larghezza, con un mancino:
  oltre 800 gesti, tutti arrivati al motore per quello che erano. Tre vittorie.
- **La lezione intera** con tocchi simulati, in verticale da destro e in orizzontale da mancino.
- **WebKit**, il motore di Safari: gli stessi gesti nei due orientamenti, pausa e avviso.
- **Aggiornamento dalla versione precedente** con una carriera in corso: identica campo per campo, 15 file scaricati, poi
  aperta senza rete.

## Corretto durante le prove

| Problema | Soluzione |
| --- | --- |
| Due dita insieme mentre un pugno stava finendo davano due jab al posto del colpo firma | Il colpo firma aspetta la fine del pugno |
| Il consiglio sulla pausa poteva apparire sopra «Rialzati» | Appare solo mentre si combatte |
| Con la voce «Comandi» il pannello della pausa usciva dallo schermo in orizzontale | Due colonne |

## Da sapere

- **Non provato su un iPhone vero.** Le prove sono con dita simulate.
- Dal browser o dalla schermata Home, uno scorrimento che parte dal bordo più basso può essere preso da iOS come
  «torna alla Home»: conviene partire un po' più in alto. L'app per iOS chiede al sistema di aspettare un secondo gesto.
- Un gesto più lento di mezzo secondo comincia come guardia.
