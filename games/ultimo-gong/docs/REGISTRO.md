# Registro del progetto

Aggiornato il 27 dicembre 2026. Nome nel gioco: OATH OF THE RING (prima: ULTIMO GONG).

## Fatto e online

- Combattimento 3D in terza persona, sei pugni a gesti, schivate, parata, due soli pulsanti: guardia e schivata.
- Quattro contrattacchi speciali e tre mosse finali, da imparare in carriera. Vedi [FightFlow](FIGHTFLOW.md).
- Da pubblicare: altre 11 mosse speciali e 4 finali, e la scelta di quale mossa risponde a ogni occasione.
- Un terzo pulsante che compare solo quando una mossa è possibile, due sequenze dopo una combinazione, tre combinazioni da
  comporre, vibrazione. Vedi [Dual Thumb](DUAL-THUMB.md).
- Controller (PS4, PS5, Xbox, altri) e tastiera.
- Carriera: 9 avversari di casa, giro del mondo in 7 zone, 62 tappe, titoli, 25 sfide facoltative.
- 11 allenamenti con livelli, obiettivi e record. Quattro sono nuovi: sacco veloce, corsa, sparring, circuito.
- Esperienza da ogni allenamento, allenamento di ogni pugile sbloccato, qualità prima e dopo, quaderno. Vedi
  [OATH fase 3](OATH-FASE-3.md).
- 48 pugili originali con scheda, modo di ragionare e incontro libero.
- Uso senza rete e salvataggio automatico. [Indirizzo](https://luzzo99.github.io/Ultimo-Gong/).
- Nuovo nome in titolo, caricamento, ring, palestra, manifesti, sacco e calzoncini. Indirizzo e salvataggi invariati.
- Dieci statistiche 0–100, sei categorie, esperienza e livelli per ogni pugile, 48 combinazioni firma.
- Stanchezza che toglie forza e non comandi; aggiornamento alla prima apertura; numero di versione nelle Impostazioni.
- Menu principale nuovo: palazzetto in 3D, sei scene con pugili, otto voci, classifiche, combattimento rapido, sfida a un
  amico con un messaggio. Vedi [il menu](MENU.md).
- **Crea il tuo pugile**: corpo, volto, capelli, barba e carnagione, con anteprima 3D. Vedi [il pugile](PUGILE.md).
- **Equipaggiamento**: guantoni, calzoncini, stivaletti, calzettoni, fasce e accessori; gratuiti o dalla carriera. Vedi
  [equipaggiamento](EQUIPAGGIAMENTO.md).

Rapporti: [FASE-1](FASE-1.md), [FASE-2](FASE-2.md), [FASE-3](FASE-3.md), [FASE-4](FASE-4.md), [FASE-5](FASE-5.md),
[FASE-8](FASE-8.md), [COMANDI-4](COMANDI-4.md), [COMANDI-5](COMANDI-5.md), [FIGHTFLOW](FIGHTFLOW.md), [DUAL-THUMB](DUAL-THUMB.md), [analisi OATH](OATH-FASE-1.md), [OATH fase 2](OATH-FASE-2.md),
[OATH fase 3](OATH-FASE-3.md), [prova di rete](OATH-RETE.md), [segnalazioni e correzioni](CORREZIONI.md).

## Fatto, non ancora online

- **Comandi nuovi sullo schermo**: lato sinistro la mano sinistra, lato destro la destra; un tocco e tre direzioni per otto pugni;
  Parata e Schivata fisse in basso. Passi automatici, che si possono spegnere. Lezione, esercizi, pagine e suggerimenti rifatti sui
  gesti nuovi; chi ha già una carriera li vede una volta. Vedi [COMANDI-5](COMANDI-5.md).
- **Gancio orizzontale**: il guantone gira in piano, con anca e busto; la testa di chi lo prende va dalla parte giusta.
- **Base di economia, divisioni, potenziamenti e ripresa di un incontro**: le regole, il salvataggio versione 3 e i punti dove le parti
  nuove si attaccano. Dal gioco si vedono poche cose: le borse si contano in Monete, le Impostazioni hanno un terzo volume
  («Ambiente»), alcuni pezzi già in vendita dicono anche Precisione, Recupero o Equilibrio, e il pezzo in offerta della settimana costa
  il 20% in meno, col prezzo di prima barrato. I premi delle divisioni si vedono arrivare: quelli già guadagnati li dice Ada nella pagina
  principale, una volta; quelli nuovi stanno sulla pagina del risultato. Missioni, gemme, completi nuovi e divisioni sono già contati nel
  salvataggio ma non hanno ancora una pagina: non va pubblicata da sola. Un salvataggio di prima si apre uguale, e la sua copia resta da
  parte.
- **Base, dopo due revisioni**: ricominciare da capo non fa più pagare due volte le missioni del giorno e della settimana, né qui né dal
  gioco di prima; una carriera rovinata si riprende dalla più avanti delle sue copie; un telefono con la data molto avanti alla prima
  apertura non regala giorni; le impostazioni nuove restano dopo una visita al gioco di prima. Il suggerimento non copre più il terzo
  pulsante, la scritta in orizzontale non copre più le barre, i bersagli piccoli sono a 44 punti, e la domanda prima di cancellare la
  carriera dice che cosa resta.

## Pronto, ma spento

- **Gioca con un amico, dal vivo**: incontro tra due telefoni deciso da un server. La voce compare quando in
  `web/src/netcfg.js` c'è l'indirizzo del server: vedi [prova di rete](OATH-RETE.md).
- **Allenamento online**: 7 sedute ogni 60 minuti, gemme per recuperarne una o fare più in fretta, risultati rifatti dal
  server. Compare insieme al server. Prezzi inventati, nessun pagamento collegato: vedi [le sedute](OATH-SEDUTE.md).
- **Vetrina**: Coins, gemme, 103 oggetti (pugili, guantoni, completi, mosse finali, arene, kit), compresi i pezzi premium
  dell'equipaggiamento. Compare insieme al server; nessun soldo vero. Vedi [OATH fase 4](OATH-FASE-4.md).
- **Pubblicità**: un annuncio dopo gli incontri, video facoltativi per avere Coins, «Senza pubblicità» a 4,99 €. Si
  accende con un account pubblicitario: vedi [pubblicità](PUBBLICITA.md).

## Provato

- 983 prove automatiche, 0 fallite.
- Incontro in rete tra due finestre di Chrome, nel motore di Safari e sul motore di Cloudflare in locale; mai tra due
  telefoni veri.
- I pulsanti del gioco premuti da prove automatiche in Chrome (711 pressioni, in verticale e in orizzontale): nessun errore.
- Passaggio dalla versione precedente a questa e uso senza rete dell'equipaggiamento: carriera conservata.
- Pagine nuove, percorso di carriera, schede, esperienza, i quattro allenamenti nuovi e l'equipaggiamento nel motore di
  Safari (non su un iPhone vero).
- Android e PC: solo avvio e combattimento, con dispositivi simulati.

## Ultimi ritocchi alla grafica, 28 dicembre 2026 (fatti, non ancora online)

- Trenta cose brutte da vedere, scritte da due persone che hanno giocato: 28 corrette, una a metà, una lasciata.
- **Incontro**: il manifesto mostra il tuo pugile; nome del colpo firma, numero del conto e «Si rialza» non si coprono più; colpo speciale visto
  di lato; il montante arriva al mento; tagli sottili al posto delle macchie rosse; chi si rialza poggia i piedi; nel conto chi aspetta non copre
  chi è a terra.
- **Palestra e pagine**: la corda non resta per aria, il pavimento dello sparring è nitido, gli stivaletti hanno l'ombra, e mentre scegli un pezzo
  o un esercizio il pugile si vede.
- Tempo per immagine dal 18% al 26% sotto la versione di partenza, come prima dei ritocchi. 1034 prove automatiche, 0 fallite, undici delle quali nuove.
  Regole e risultati degli incontri invariati. Aperto anche nel motore di Safari, in verticale e in orizzontale: nessun errore.
- Restano, solo in primissimo piano, un bordo a righe nei capelli e nella barba. **Mai visto su un telefono.** Vedi [grafica](GRAFICA.md).

## Corpi e telecamere, 28 dicembre 2026 (fatta, non ancora online)

- **Il braccio che non colpisce** non sembra più un moncone visto da dietro: gomito vicino alle costole, guantone alla guancia, in ogni guardia e
  per i mancini. Il gancio è identico a prima.
- **Vittoria**: posa meno rigida, e chi ha perso non copre più l'immagine. **Conta**: la telecamera sta di lato alla faccia di chi è a terra.
- Colpo forte e colpo speciale: meno sfocatura e meno bianco. Tolta la linguetta scura sotto il mento, anche da dieci figurine.
- Regole e risultati degli incontri invariati; sei prove nuove. **Mai visto su un telefono.** Vedi [grafica](GRAFICA.md).

## Grafica al massimo, 28 dicembre 2026 (fatta, non ancora online)

- **Pugili**: luce della pelle, sudore a isole, 59 facce diverse, capelli e barbe col contorno intero, guantoni con cuciture vere che
  riflettono la sala, pantaloncini chiusi. **Sale**: fasci di luce morbidi che partono da una lampada, buio più profondo, tela tessuta,
  pubblico al completo e con i piedi per terra (metà non era mai stata disegnata), ombre in palestra. **Colpi**: un lampo piccolo e caldo al
  posto della stella bianca, niente bordi colorati su ring e pugili. Tutte e 67 le figurine ridisegnate.
- Ogni immagine costa meno di prima a tutti e quattro i livelli: circa un quarto di tempo in meno in tre sale, 6 disegni in meno, fino a
  12 MB di memoria in meno, 0,4 MB in meno da scaricare. Misurato al computer senza scheda grafica, **mai su un telefono**.
- La revisione ha trovato una quindicina di difetti prima della pubblicazione. Il più grave fermava la corsa sul lungomare: corretto, con una
  prova che lo tiene fermo. Corretti anche gli altri, tranne quelli scritti in fondo alla pagina della grafica.
- Provato in Chrome e nel motore di Safari; 34 prove automatiche nuove. Gli incontri giocati dal computer finiscono
  come prima.
- Resta: il titolo arriva dal 3% al 14% più tardi; sapere sul tuo iPhone se le immagini al secondo salgono (**Opzioni › Prova di
  fluidità**). Vedi [grafica](GRAFICA.md), con il prima e il dopo.

## Da sviluppare (documento «Oath of the Ring»)

| Fase | Contenuto | Stato |
| --- | --- | --- |
| 1 | Analisi e architettura | Fatta |
| 2 | Statistiche 0–100, stili, categorie, crescita | Fatta |
| 3 | 7 allenamenti, sedute a tempo, gemme | Allenamenti e crescita fatti; sedute a tempo pronte, da accendere (hosting) |
| 4 | Coins, gemme, shop | Fatta e provata, da accendere (hosting); soldi veri in fase 8 |
| 5 | Server e account | Server dell'incontro pronto, da accendere (hosting); account da fare |
| 6 | Multiplayer in tempo reale, inviti | Prototipo pronto con invito; ricerca avversari da fare |
| 7 | Gradi, classifiche, stagioni, tornei | Da fare |
| 8 | Pagamenti veri | Aspetta gli account dei negozi |
| 9 | Prove e rifinitura multipiattaforma | Da fare |

Del progetto 2.0 restano: carriera estesa (fase 8), salvataggi (fase 9), qualità finale (fase 10).

## Decisioni prese

- Approvati: combattimento per due persone, server con account e database, nuovo formato di salvataggio con copia del
  vecchio.
- Carriera offline libera e gratuita; Coins, gemme e classificate in un account online separato.
- Mosse da maestro e finali comprate valgono anche in carriera, mai contro altre persone; la carriera le insegna tutte e si finisce
  senza comprare niente.
- Nelle classificate i pugili sono alla pari; pugili premium e kit valgono solo fuori dalle classificate.
- Nome: OATH OF THE RING.
- Pubblicità sì, mai durante un incontro; un pacchetto da 4,99 € la toglie.

## Mancano, e dipendono da te

- Hosting; Apple Developer e un Mac; Google Play; Steam; fornitore di pagamenti; account AdSense.

## Problemi aperti

- L'apertura del gioco è più lunga di prima (circa 9 s contro 6 nelle misure al computer, senza scheda grafica): il menu prepara tutte le scene.
- Sul tuo iPhone, dal video: circa 38–47 immagini al secondo durante l'incontro. La causa non è nota: serve il
  testo di **Opzioni › Prova di fluidità** dopo un incontro.
- App nativa mai compilata; controller provati solo simulati.

## Prossimi interventi

1. Accendere il server: incontro tra due telefoni veri e sedute online.
2. Fase 5: account veri, con registrazione e recupero.
