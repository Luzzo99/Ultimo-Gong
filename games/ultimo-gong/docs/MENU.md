# Il menu principale

Richiesta del 24 dicembre 2026: un menu da videogioco di pugilato, con una scenografia viva al posto dello sfondo
fermo. Il motore resta lo stesso (three.js), il gioco non è stato riscritto e nessuna funzione è stata tolta.

## Cosa si vede

Un palazzetto con palestra: ring con corde, angoli e tappeto, sacchi, pera, rastrelliera, sgabello, spogliatoio con
armadietti e scaffali, portale d'ingresso, pubblico, telecamere, fari con fasci di luce, fumo e pulviscolo. Il
protagonista è il pugile della tua carriera, con volto, guantoni, calzoncini e stivaletti che porta davvero.

Nella schermata principale si alternano sei scene:

| Scena | Cosa succede |
| --- | --- |
| Sacco | Combinazioni al sacco pesante, che oscilla con i colpi |
| Corda | Salto della corda, mani fasciate |
| Ring | Due pugili si scambiano colpi, con schivate e guardia |
| Shadow boxing | Combinazioni a vuoto, mani fasciate |
| Angolo | Seduto sullo sgabello, il coach lo prepara |
| Ingresso | Camminata dal portale verso il ring |

## Le otto voci

| Voce | Dove porta |
| --- | --- |
| Carriera | Prossimo incontro, giro del mondo, tabellone, pugili |
| Combattimento rapido | Avversario, pugile e riprese a scelta, oppure a sorte |
| Multiplayer | Gioca con un amico: dal vivo, se c'è un server, oppure con un messaggio, e lui affronta il tuo pugile guidato dal gioco |
| Allenamento | Gli undici esercizi, la lezione, le tecniche, le combinazioni |
| Personalizzazione pugile | Volto, nome, guardia, attrezzatura addosso |
| Classifiche | Mondo per categoria di peso, cinture, record |
| Negozio | Attrezzatura, mosse e pacchetti, con le Monete e le gemme della carriera |
| Impostazioni | Comandi, telecamera, audio, grafica, accessibilità |

In **Multiplayer** l'incontro dal vivo tra due telefoni compare solo quando il gioco conosce l'indirizzo di un server
([prova di rete](OATH-RETE.md)); senza, resta il messaggio. Le classifiche sono quelle della carriera, non mondiali online.

## Come è fatto

| File | Compito |
| --- | --- |
| `web/src/palace.js` | Il luogo e le inquadrature (`SHOTS`) |
| `web/src/director.js` | Quale scena e quale inquadratura per ogni pagina; i tagli; il giro delle scene |
| `web/src/acts.js`, `moments.js` | I movimenti dei pugili |
| `web/src/lobby.js`, `cast.js` | Chi è in scena |
| `web/src/pages.js`, `bits.js`, `web/css/menu.css`, `pages.css` | Le pagine |
| `web/src/ranking.js`, `mates.js`, `challenge.js` | Classifiche, compagni di palestra, sfida con un messaggio |
| `web/src/shot.js` | Tiene il pugile nella parte di schermo che le scritte lasciano libera |

Ogni pagina ha un riquadro vuoto, `.sight`: la telecamera mette lì il suo soggetto, qualunque sia la forma dello
schermo. Se lo spazio è troppo basso escono dal quadro i piedi, non la testa.

All'angolo e alla fine di un incontro la pagina sta sopra il ring. Lì `room7()` in `ui.js` misura quanto spazio resta e la telecamera
(`between` e `beside` in `camera.js`) tiene le facce fuori dalle scritte.

## Misure

Con grafica calcolata dal processore, quindi buone per il confronto e non per dire quanti fotogrammi fa un iPhone.

| | Prima | Adesso |
| --- | --- | --- |
| Lavoro del processore per fotogramma, schermata principale | 5,2 ms | 6,0 ms |
| Costo dei pixel, schermata principale | circa 365 ms | 365–390 ms |
| Triangoli | 340 mila | 466 mila |
| Da scaricare | 6,9 MB | 7,3 MB |
| Apertura del gioco, tutto compreso | 6,1 s | circa 9,2 s |
| – di cui preparazione della scena | 2,6 s | 3,8 s |
| Avvio del primo incontro | 6,4 s | 4,9 s |

- Le scene sono preparate all'apertura: durante i cambi non si carica niente. È il motivo dell'apertura più lunga; una
  parte (il pubblico) è solo spostata dal primo incontro. Il resto del tempo in più è disegno fatto dal processore, che
  su un telefono tocca alla scheda grafica: quanto duri lì non è misurato.
- Nessun aumento di memoria dopo 28 cambi di pagina.

## Prove

- 347 prove automatiche, 0 fallite, il giorno in cui è nato questo menu. Quelle di oggi sono nel [rapporto finale](RAPPORTO-FINALE.md), capitolo 20.
- Pulsanti premuti a caso su telefono verticale, orizzontale, tablet e con un giocatore nuovo: nessun errore.
- Tutte le pagine, un giocatore nuovo, un incontro rapido e il giro delle scene nel motore di Safari. Qui è saltato fuori
  che il carattere dei titoli non si vedeva: corretto, con una prova che lo controlla.
- Aggiornamento dalla versione precedente con carriera intatta e gioco senza rete.
- Tastiera e controller (simulato) nel menu.

**Non provato**: un iPhone o iPad vero (fluidità, calore, batteria), un controller vero, l'ascolto di suoni e musica.
