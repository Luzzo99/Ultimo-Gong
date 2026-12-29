# L'economia del gioco

Aggiornato il 29 dicembre 2026. Tutti i prezzi sono proposte. Oggi non si paga niente: i negozi sono spenti, e con `ACCOUNTS = false` nel gioco
non si vede nessun pacchetto.

## Tre nomi, due posti

| | Dove sta | Come arriva | Dove si spende |
| --- | --- | --- | --- |
| **Monete** | in carriera, sul telefono | incontri, tornei, missioni, accessi, traguardi, divisioni; oppure un pacchetto in euro | solo in carriera: attrezzatura, mosse, completi, potenziamenti per un incontro, sedute in palestra |
| **Gemme** | in carriera e nel profilo online: due saldi diversi | in carriera titoli, missioni, traguardi e video facoltativi; online gli obiettivi; oppure un pacchetto in euro | in carriera tutte le 24 mosse in vendita, i nove pezzi dei tre completi più cari, otto pezzi solo da vedere e la rialzata; online la Vetrina e le sedute |
| **Coins** | nel profilo online, sul server | solo allenandosi online, con gli obiettivi e con i video. **Non si comprano** | solo nella Vetrina online |

## Che cosa si compra con i soldi

- **Gemme**, da 100 a 8.500. Si usano nel profilo online, oppure si portano in carriera.
- **Monete per la carriera**, da 5.000 a 500.000. Non entrano nei Coins e online non si possono spendere: aspettano nel profilo finché non si portano
  in carriera. Nei negozi si chiamano ancora `coins_5`, `coins_15` e così via, perché un identificativo usato non si cambia più.
- Alcuni **pugili, completi e kit** della Vetrina, e **«Senza pubblicità»**. Mai premi a caso.

Dove si vendono gemme, sotto ogni prezzo in gemme c'è scritto quanto vale circa in euro, in carriera come nella Vetrina. Lo calcola `worth()` in `web/src/till.js`, sul prezzo
del pacchetto più piccolo. I casi in cui non compare sono in [NEGOZI.md](NEGOZI.md), passo 9.

**La stessa mossa può avere due prezzi.** Nove tra mosse e finali si vendono in gemme sia nella Vetrina sia nel negozio della carriera, e in carriera costano meno della metà:
il Maroso 300 gemme invece di 650. Chi lo prende nella Vetrina lo usa online e in carriera, chi lo prende in carriera lo usa solo lì. La Vetrina lo dice prima dell'acquisto.

«Porta in carriera» lo decide chi gioca, dopo l'acquisto, da **Vetrina > Gemme e Monete** o dallo scaffale **Monete** del
negozio della carriera, che lo dice solo quando c'è qualcosa che aspetta. È un viaggio di sola andata, e ogni viaggio ha la sua chiave: se la
rete cade o il gioco si chiude, le Monete arrivano alla prima occasione, una volta sola. Dove la carriera non si può salvare (una finestra privata del browser)
il pulsante non c'è, e quello che è stato pagato resta nel profilo.

**Se il negozio rimborsa.** Quello che non è ancora partito sparisce e basta. Dalla carriera nessuno toglie niente: se le Monete erano già lì, il profilo va
sotto zero di altrettanti Coins, che si recuperano allenandosi online, un po' alla volta. Intanto non si comprano altre Monete, e di quelle comprate con altri
ordini resta ferma solo la parte che manca: con 5.000 Coins sotto zero e 15.000 Monete che aspettano, 10.000 si possono portare subito. Per le gemme va sotto
zero il saldo delle gemme: quelle comprate dopo vanno prima a coprirlo, e la domanda dice quante sono e quante ne restano, prima di pagare. Nessuno chiede altri soldi.

**Se la parte online è ferma** (`stop.online`), la Vetrina non si apre ma quello che è pagato si porta in carriera lo stesso, da **Impostazioni > Privacy e dati**.
**Se si cancella il profilo**, la domanda dice quante Monete e quante gemme si perdono, e lascia portarle in carriera prima.
**Se qualcosa è ancora in viaggio**, prima di cambiare o cancellare il profilo il gioco chiede al server se è arrivato. Se il server non risponde lo dice, e il profilo resta quello.

## Perché non serve comprare niente

- Le borse di tutti gli incontri della strada, vinti una volta sola, fanno **435.800 Monete**. Quello che si può avere solo comprandolo, cioè l'attrezzatura e due finali, ne costa **309.550**.
  Le altre 22 mosse in vendita si vincono anche sul ring: contando pure quelle, il negozio intero costa **496.250** Monete, e borse, traguardi e premi delle divisioni
  insieme ne danno di più. Lo controlla una prova automatica: se un prezzo cambia e il conto non torna, la prova lo dice.
- I pezzi che costano solo gemme sono otto, fanno 165 gemme in tutto e cambiano solo l'aspetto. I traguardi da soli ne danno 250.
- Le mosse da maestro si vincono anche in un incontro preciso. L'attrezzatura ha un tetto uguale per tutti, anche comprandola tutta.
- La carriera si finisce senza rete e senza account.

**Se si ricomincia da capo**, le gemme e quello che si è comprato con le gemme restano. Incontri, tornei, titoli, sfide e divisioni ricominciano e pagano di nuovo, anche le
gemme: in cambio si perdono Monete, pezzi comprati con le Monete, palestra e risultati. Missioni, accessi e traguardi già presi non pagano una seconda volta.

Chi compra risparmia tempo. Dal vivo, contro un'altra persona, niente di tutto questo conta. Nella sfida con un messaggio si parte alla pari; se uno sceglie
«Così com'è» contano gli allenamenti fatti, anche con le sedute in più prese con le Monete, e mai i pezzi o le mosse.

## Dove stanno i numeri

| Che cosa | File |
| --- | --- |
| Prezzi del negozio, premi, missioni e limiti della carriera | `web/src/economy.js` |
| Quanto pagano gli incontri e la palestra | La borsa sta accanto a chi si affronta (`web/src/roster.js`, `rivals.js`, `challengers.js`) o alla tappa (`world.js`). Quanto se ne prende con un KO, una rivincita o una sconfitta è in `career.js` (`settle`, `settleStop`), le stagioni in `season.js` (`PURSE`), le stelle in palestra in `games.js` (`PAY`). Questi numeri non si cambiano da fuori |
| Pacchetti in euro, prezzi della Vetrina, Coins, video, limite di spesa al mese | `server/config.js` |
| Le regole della carriera: entrate, uscite, che cosa è già arrivato | `web/src/wallet.js` |
| Il registro del profilo: ogni movimento ha una riga | `server/ledger.js` |

## Cambiarli da fuori, senza pubblicare il gioco

Si scrive un testo e si manda a Cloudflare, come spiega il [README del server](../server/README.md#cambiare-i-numeri-senza-pubblicare). Per la carriera la voce è
`career`, con gli stessi nomi di `economy.js` e solo i numeri da cambiare. I tre numeri di un pezzo sono Monete, gemme e la divisione da cui si può comprare:

```json
{ "career": { "gear": { "g_incudine": [8000, 160, 2] }, "video": { "gems": 3 }, "off": ["offer"] } }
```

- Ogni numero può andare **da un quarto a quattro volte** quello scritto nel gioco. Quello che è zero resta zero.
- Tre limiti in più: la divisione va da 0 a 4, perché più su non ce ne sono; di un traguardo cambia il premio ma non **quanto** bisogna fare, perché il numero è scritto
  nel suo nome; i giorni della missione della settimana sono al massimo 7.
- I tetti dell'attrezzatura (`caps`) non si toccano, e i potenziamenti in un incontro possono solo diminuire: sono regole del ring.
- `off` toglie per un po' un pezzo, una mossa o un pacchetto, oppure spegne `offer`, `session`, `video`, `double`, `boosts`, `rescue`. Chi ha già una cosa la tiene.
- Il server è severo: un solo errore e il testo intero non vale, e lo scrive nei registri. Il telefono è prudente: quello che non capisce lo ignora.
- Il telefono chiede i numeri quando può e li usa quando si torna al menu, **mai durante un incontro** e mai sotto una pagina aperta: il prezzo sul pulsante è
  quello che si paga. Senza rete valgono quelli scritti nel gioco, e sul sito
  di oggi, che non ha un server, valgono sempre quelli.
- Togliere un prezzo in euro, o togliere una cosa dalla vendita, non tocca chi l'ha già pagata: arriva lo stesso, anche con «Ripristina gli acquisti» su un profilo nuovo.
- I prezzi in euro non si cambiano da soli: vanno cambiati anche nei due negozi. Vedi [NEGOZI.md](NEGOZI.md).
