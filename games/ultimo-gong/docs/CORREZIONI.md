# Segnalazioni e correzioni

Ogni voce: che cosa si vedeva, la causa misurata, che cosa è cambiato, come è stato verificato.

## 24 dicembre 2026 · Con poca resistenza il pugile trema e il gioco va a scatti

**La causa era nelle regole, non nella grafica.** Sotto il 18% di resistenza ogni pugno durava il 40% in più e, finito il
fiato, il pugile restava piegato 1,25 secondi senza rispondere a niente. Chi tocca in fretta passava così circa l'80%
del tempo in quella zona: il corpo si piegava e si rialzava 15 volte al minuto, e i comandi sembravano bloccati.

Misure fatte sul gioco che era online e su quello nuovo, toccando ogni 0,25–0,35 secondi:

| | Prima | Ora |
| --- | --- | --- |
| Tocchi che diventano un pugno, sotto il 18% di resistenza | 35–53% | 78–98% |
| Tempo senza alcuna risposta | 24–27% | 0% |
| «Senza fiato» al minuto | 15–16 | 6–8, senza blocco |
| Salti della testa o dei guantoni oltre 40 punti da un'immagine all'altra, con poca resistenza (4 incontri, circa 3.200 immagini) | 76 | 35: colpi dati e presi |

Quello che resta sotto il 100% è la durata del pugno stesso: a quattro tocchi al secondo il braccio non è ancora tornato.

**Che cosa non era.** Il costo di un'immagine è lo stesso a ogni livello di resistenza (ordini di disegno, triangoli,
calcoli). Le barre in alto che si muovono costano da 3 a 9 ms di processore in più nel motore di Safari su un computer:
poco, ma adesso ogni barra sta su un suo piccolo strato e non fa ridisegnare niente.

**Che cosa è cambiato**

- Ogni comando risponde sempre, anche a resistenza zero: pugni, schivate, guardia, passi.
- La stanchezza toglie forza: sotto il 30% i colpi pesano sempre meno, fino a un quarto. Un colpo senza forza non ferma
  più l'avversario.
- Finito il fiato il pugile sta in piedi male per un secondo e abbassa i guantoni, senza bloccarsi. L'avversario se ne
  accorge e attacca («Ti vede stanco»).
- Il respiro da stanco è più lento e profondo: da vicino il ritmo di prima sembrava un tremito.
- La barra rossa non lampeggia più a cavallo del 20%.

**Equilibrio.** Percentuali di vittoria medie sulle 53 tappe, prima e dopo: principiante 42,4 → 41,2; medio 91,4 → 91,3;
esperto 99,5 → 99,8; chi tocca a caso 10,5 → 12,2.

**Il tremolio di prima.** Quello del video (tutto il corpo su e giù a ogni immagine) è corretto online dal 23 dicembre alle
17:17 ora italiana. Chi lo vede ancora ha sul telefono una copia vecchia: vedi la voce seguente.

**Non verificato:** l'effetto su un iPhone vero. Le misure sono fatte su un computer, con i motori di Chrome e di Safari.

## 24 dicembre 2026 · Dopo un aggiornamento si giocava ancora con la versione vecchia

**Causa.** Una versione nuova veniva scaricata mentre si giocava e usata solo dall'apertura successiva; un'app lasciata
aperta non si aggiornava mai, e niente diceva quale versione fosse in uso.

**Ora** la versione nuova si scarica e parte alla prima apertura. Senza rete il gioco si apre subito; con una rete che
non risponde aspetta al massimo 2,5 secondi. In palestra compare «Versione nuova · Aggiorna». Il numero di versione è in
fondo a **Impostazioni** e nel testo di **Prova di fluidità**.

**Verificato** in Chrome e nel motore di Safari: dalla versione online a quella nuova con una carriera avviata, aggiornamento
alla prima apertura, annuncio in palestra, apertura con il server spento e in modalità aereo.
