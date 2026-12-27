# OATH OF THE RING – Prova di rete: due telefoni, un ring

![Scelta del pugile, codice della sfida, lo stesso momento visto dai due telefoni, risultato](img/oath-rete.jpg)

È il prototipo proposto nell'[analisi](OATH-FASE-1.md), punto 5: serve a scoprire se un incontro in rete è bello da
giocare, prima di costruire account, gemme e classifiche. **È finito e provato qui, ma spento**: finché non c'è un
server su internet, nel gioco online il pulsante non compare.

## Che cosa si può fare

- In palestra, **Sfida un amico**: si sceglie il pugile, si crea la sfida, si manda il codice di sei lettere o il
  link. L'altro entra con il codice o toccando il link, anche se non ha mai giocato.
- Tre riprese da un minuto, angolo tra una ripresa e l'altra, conteggi, punti, KO, rivincita.
- Pugili alla pari: tutti portati a 60 di media. Restano forma, stile e combinazione firma di ognuno.
- È un'amichevole: niente borsa, record o esperienza.
- Nessun pulsante a schermo; in alto si legge il ritardo della rete.

## Chi decide

L'incontro vero si svolge sul server, con le stesse regole del gioco. Il telefono manda solo i comandi («gancio
sinistro», «schivata a destra») e riceve ciò che è successo. Colpi a segno, danni, cadute e vincitore non passano mai
dal telefono: chi lo modifica non può assegnarsi niente. Ogni comando viene controllato e riscritto dal server; più di
60 messaggi al secondo vengono scartati.

Le proprie mosse partono subito sullo schermo; il server le conferma poco dopo.

## Misure

Con ritardo di rete aggiunto apposta. «Andata e ritorno» è quello che si legge in alto durante l'incontro.

| Andata e ritorno | Mosse mostrate e poi annullate dal server | Immagini con una correzione oltre 3 cm |
| --- | --- | --- |
| circa 45 ms | 1% | 4% |
| circa 130 ms | 2% | 5% |
| circa 260 ms | 4% | 11% |
| circa 500 ms | 7% | 27% |

Le correzioni vengono sfumate in circa due decimi di secondo. Fino a circa 150 ms i numeri sono buoni; oltre 250 ms si
dovrebbe notare. Quanto si senta davvero lo può dire solo una partita tra due telefoni.

| Consumo | Misura |
| --- | --- |
| Dati ricevuti da ogni telefono | circa 25 KB al secondo: 5 MB per un incontro completo |
| Lavoro del server | 3–4 millisecondi di processore per ogni secondo di incontro |
| Programma del server | 131 KB |

## Quando qualcosa va storto

| Caso | Che cosa succede |
| --- | --- |
| Cade la linea o si apre un'altra app | L'incontro si ferma; 10 secondi per tornare, poi è sconfitta per abbandono |
| Linea muta senza che nessuno se ne accorga | Dopo 3 secondi il server ferma l'incontro |
| Chi ha creato la sfida esce per mandare l'invito | La sfida resta aperta 3 minuti |
| Sfida dimenticata aperta | Si chiude dopo un quarto d'ora |
| Codice sbagliato, sfida piena, server spento, gioco vecchio | Un messaggio dice quale dei quattro, con la via d'uscita |

## Provato

- 19 prove automatiche nuove: incontro intero su linea lenta, colpi decisi solo dal server, rientro, abbandono, rivincita,
  messaggi falsi o a raffica, sfide dimenticate. In tutto 323, nessuna fallita.
- Due finestre di Chrome e un server vero: dall'invito alla rivincita, più tutti i casi della tabella qui sopra.
- Un incontro nel motore di Safari.
- Il server sul motore di Cloudflare, in locale.
- Una carriera avviata resta identica dopo gli incontri in rete.

**Non provato:** due telefoni veri, una rete mobile vera, i server veri di Cloudflare.

## Come si accende

Consiglio **Cloudflare**, piano gratuito: il server sta vicino a chi crea la sfida, e finito il limite del giorno si
ferma senza far pagare niente. Dai limiti pubblicati e dai consumi misurati bastano per circa 350 incontri completi al
giorno.

1. Crea un account gratuito su `dash.cloudflare.com` (e-mail e password, poi conferma l'e-mail).
2. Apri **My Profile › API Tokens › Create Token**. Accanto a **Edit Cloudflare Workers** tocca **Use template**, scegli
   il tuo account e tutte le zone, crea il token e copialo.
3. Consegnalo solo nel modulo sicuro che si apre su richiesta, mai in chat.

Il resto (caricare il server, scriverne l'indirizzo in `web/src/netcfg.js`, provarlo, pubblicare) lo faccio io. Il token
si può revocare in qualsiasi momento dalla stessa pagina.

Per chi programma, dalla cartella `server/`:

```sh
npm install
npm start            # il server su questo computer, porta 8787
npm run dev          # lo stesso sul motore di Cloudflare
npm run deploy:staging   # lo pubblica per provarlo; `npm run deploy` per i giocatori
```

Tutti i passi, con i negozi e le chiavi, sono in [server/README.md](../server/README.md).

In locale il gioco lo usa con `?server=ws://127.0.0.1:8787`; quell'indirizzo vale solo su `localhost`.
Quando cambiano le regole del combattimento va ripubblicato anche il server.

## Che cosa manca per il multiplayer completo

Account e profilo, ricerca avversari, gradi, classifiche, stagioni, tornei, storico, ricompense; controllo di chi usa
programmi per giocare al posto suo; limite alle interruzioni ripetute; informativa sulla privacy. Sono le Fasi 5–7.

Il link d'invito apre il browser, non l'app nella schermata Home: chi gioca dall'app deve scrivere il codice.
