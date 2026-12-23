# OATH OF THE RING – Fase 1: analisi del progetto e architettura

23 dicembre 2026. Il gioco si chiama ancora **ULTIMO GONG**: non l'ho rinominato (vedi le decisioni in fondo).

## In breve

- La parte di gioco c'è ed è solida: combattimento 3D, carriera, mappa del mondo, 7 allenamenti, 48 pugili
  originali, 284 prove automatiche.
- **Multiplayer, account, gemme, shop e pagamenti non esistono**: sono da costruire da zero, accanto al gioco.
- Non serve cambiare motore né framework. Le regole del combattimento girano senza grafica, quindi **lo stesso
  codice può decidere gli incontri su un server**.
- Il rischio tecnico principale è il ritardo di rete: va provato con un prototipo, prima di promettere fluidità.
- Tre scelte spettano a te (in fondo). Finché non rispondi non tocco salvataggi, regole del combattimento né
  server.

## 1. Piattaforme: che cosa funziona davvero

| Dove | Oggi |
| --- | --- |
| iPhone e iPad, dal web e dalla schermata Home | Funziona, anche senza rete. È la versione che giochi tu |
| iPhone, app nativa | Progetto Xcode pronto, mai compilato (serve un Mac) |
| Android, dal browser | Si avvia e si combatte (provato con un telefono simulato, non vero) |
| Android, Google Play | Non c'è |
| PC, dal browser | Si avvia e si combatte con la tastiera (provato in una finestra da computer) |
| Steam | Non c'è: serve un'applicazione desktop che contenga il gioco |

## 2. Com'è fatto

- Pagina web in JavaScript con three.js, circa 11.000 righe, senza passaggi di compilazione.
- Combattimento separato dalla grafica: 120 passi al secondo, casualità riproducibile, nessun orologio. Misurato
  qui senza grafica: un incontro dal vivo costa circa **0,5 millisecondi di processore al secondo** e pochi KB di
  memoria. La capacità di un server non sarà il problema; la rete sì.
- Carriera salvata sul telefono (una sola). Nessun account, nessuna comunicazione di rete oltre al
  caricamento del gioco, nessun dato personale raccolto.
- Primo scaricamento: circa 14 MB.

## 3. Che cosa c'è e che cosa manca

| Area del tuo documento | Oggi | Manca |
| --- | --- | --- |
| 1. Multiplayer | Niente. Si combatte solo contro il computer | Tutto |
| 2. Gradi e stagioni | Titoli della carriera | 7 gradi, punti, classifiche, tornei |
| 3. Pugili originali | 48, con volto, corpo, categoria, altezza, stile, guardia e ritmo propri, modo di ragionare, colpo firma | Punti forti e deboli scritti, combinazioni e abilità proprie, crescita di ognuno |
| 4. Statistiche 0–100 | 4 valori nelle schede; il tuo pugile allena 4 qualità (0–10) | Le 10 statistiche con effetto vero sul ring |
| 4. Stili | 9, che coprono i tuoi 6 | Vantaggi e svantaggi dichiarati |
| 5. Categorie e prezzi | Un «valore» 50–95 (quando lo incontri) | Da Rookie a Mythic, acquisto, tetto di partenza 75 |
| 6. Allenamento | Sacco, pera veloce, riflessi, corda, colpitori, gambe, difesa | 7 sedute ogni 60 minuti, sacco veloce, sparring, corsa, circuito, gemme |
| 7. Progressione online | Niente | Esperienza, obiettivi, storico |
| 8–10. Coins e gemme | Una moneta di gioco, mostrata come «€», solo guadagnata | Gemme, pacchetti, saldi sul server |
| 11. Kit +20% | Niente | 5 kit, tetto 100, anteprima prima/dopo |
| 12. Shop | Spogliatoio (guantoni, pantaloncini, scarpe) | Shop a sezioni, inventario, acquisti |
| 13. Carriera | 9 avversari di casa, 7 zone, 62 tappe, titoli, 25 sfide facoltative | Collegarla ai nuovi sistemi |
| 16. Pagamenti | Niente | Apple, Google, Steam, web |

Delle 10 statistiche il motore ha già potenza, velocità, fiato, recupero, guardia e tenuta. L'equilibrio esiste
ma è uguale per tutti; precisione, tecnica e schivata non sono ancora qualità a sé.

## 4. Architettura proposta per il multiplayer

```
 Telefono o PC: il gioco di oggi + schermate nuove
      |  invia solo comandi: "jab", "schivo a sinistra"
      v
 Server (Node.js)
   incontri     lo stesso codice di combattimento di oggi
   matchmaking  grado, categoria di peso, forza, regione
   economia     saldi e registro di ogni movimento
   allenamenti  timer con l'ora del server
      |
      v
 Database: account, pugili, oggetti, incontri, classifiche
```

- Il server decide colpi, punti, vincitore, ricompense e saldi. Il telefono non può dichiarare di aver vinto né
  assegnarsi gemme, e cambiare l'ora del telefono non serve a nulla.
- Durante l'incontro i due giocatori riceveranno lo stato del ring circa 30 volte al secondo; ognuno vede subito
  le proprie mosse.
- Server in Europa; comandi e risultati conservati per controllare i casi sospetti.
- Accesso con e-mail; cancellazione dell'account dall'app (Apple la richiede).

## 5. Il punto difficile: il ritardo di rete

Oggi un jab arriva in 0,17 secondi e un montante in circa 0,3. In rete il segnale impiega di solito qualche
centesimo di secondo ad andare e tornare, di più con poco campo: chi si difende ha meno tempo. Contromisure: il
telefono mostra subito le proprie mosse, il server giudica la schivata tenendo conto del ritardo (entro un
limite), e nel multiplayer i colpi possono avere un preavviso un poco più lungo. **Propongo di provarlo presto**,
con due telefoni e un server di prova, prima di costruire gemme e shop.

## 6. Interventi strutturali: servono il tuo via

1. **Combattimento a due persone.** Oggi le regole distinguono «giocatore» e «computer» (anche nel tempo di
   preavviso dei colpi). Vanno rese uguali per i due. È il cuore del gioco: le prove esistenti fanno da rete di
   sicurezza.
2. **Server e database.** Un componente nuovo, con un costo mensile (per le prove tra amici indicativamente pochi
   euro) e un account di hosting intestato a te.
3. **Salvataggio nuovo.** Per 10 statistiche e crescita di ogni pugile servono dati nuovi. Li aggiungo senza
   togliere i vecchi, con copia di sicurezza e prove su salvataggi veri.

## 7. Decisioni che spettano a te

1. **Carriera senza rete e multiplayer separati?** Saldi e timer controllati dal server non possono convivere con
   il gioco senza rete. Proposta: la carriera di oggi resta com'è, gratis e offline; Coins, gemme, pugili comprati,
   allenamenti a tempo e classifiche stanno nell'account online. Dall'offline non si trasferisce nulla (si potrebbe
   falsificare).
2. **Classificate alla pari?** Nel documento 2.0 gli oggetti a pagamento erano solo estetici; qui si vendono pugili
   forti e kit +20%. Proposta: nelle classificate tutti i pugili sono portati allo stesso livello complessivo
   (contano stile e bravura); pugili premium e kit valgono nelle partite libere e nella carriera online. Così il
   grado dipende solo da come giochi.
3. **Nome.** Cambio in «Oath of the Ring»? Una ricerca veloce non ha trovato giochi o marchi con questo nome
   esatto; non è una verifica legale.

## 8. Regole di negozi e leggi che toccano il progetto

- **Apple:** contenuti e valute solo con gli acquisti in-app; le valute comprate non scadono; ripristino degli
  acquisti; commissione 30%, 15% con il programma per piccole imprese (fino a 1 milione di dollari l'anno);
  iscrizione 99 dollari l'anno.
- **Google Play:** un account personale nuovo deve fare un test chiuso con almeno 12 persone per 14 giorni prima
  di pubblicare. Le commissioni sono cambiate nel 2026 (*).
- **Steam:** gli acquisti nel gioco passano dal Portafoglio Steam; 100 dollari per pubblicare un gioco (*).
- **Unione europea:** secondo linee guida non vincolanti del 2025, accanto al prezzo in gemme va mostrato quello
  in euro e non si deve costringere a comprare più valuta del necessario (*).
- **Età (PEGI):** dal giugno 2026 i premi casuali a pagamento portano a PEGI 16 (non ne metteremo) e le offerte a
  tempo o limitate a PEGI 12 (*).
- **Dati personali:** con gli account servono informativa privacy e condizioni d'uso; in Italia sotto i 14 anni
  serve il consenso dei genitori.
- Vendere sul web richiede un fornitore di pagamenti e una posizione fiscale: da chiedere a un commercialista.

(*) Da fonti trovate con una ricerca: le pagine ufficiali non sono raggiungibili da qui.

## 9. Che cosa puoi procurare solo tu

Account di hosting; iscrizione Apple Developer e un Mac (per l'app nativa); account Google Play e 12 persone per
il test; account Steam; fornitore di pagamenti; approvazione di privacy e condizioni (le bozze le preparo io).
Nessun pagamento vero sarà collegato o simulato come vero finché questi mancano.

## 10. Piano

| Fase | Contenuto | Aspetta |
| --- | --- | --- |
| 2 | Statistiche 0–100, stili, categorie, crescita | Decisioni 1 e 2, via al salvataggio |
| 3 | I 7 allenamenti; il timer di 60 minuti | Decisione 1; il timer aspetta il server |
| 5 + prova di rete | Server, account, combattimento a due | Via al server, hosting |
| 4 | Coins, gemme, shop in modalità di prova | Server |
| 6–7 | Matchmaking, inviti, gradi, stagioni, tornei | Fase 5 |
| 8 | Pagamenti veri | Account dei negozi |
| 9 | Prove e rifinitura su tutte le piattaforme | |

Consiglio di anticipare la Fase 5 rispetto alla 4: economia e shop hanno bisogno del server.

## Fonti

- [Apple: App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple: cosa include l'iscrizione](https://developer.apple.com/programs/whats-included/)
- [Apple: Small Business Program](https://developer.apple.com/app-store/small-business-program/)
- [Google: requisiti di test per account personali](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Android Developers: nuove commissioni 2026](https://android-developers.googleblog.com/2026/06/play-expanded-billing.html)
- [Steamworks: acquisti nel gioco](https://partner.steamgames.com/doc/features/microtransactions)
- [Steamworks: quota di pubblicazione](https://partner.steamgames.com/doc/gettingstarted/appfee)
- [Bird & Bird: valute di gioco e consumatori nell'UE](https://www.twobirds.com/en/insights/2025/global/regulatory-spotlight-virtual-currency-vs-consumer-law-part-2)
- [Reed Smith: i nuovi criteri PEGI](https://www.reedsmith.com/articles/pegi-launches-interactive-risk-categories-overhauls-age-ratings-for-loot-boxes-in-game-spending-and-communication-features/)
