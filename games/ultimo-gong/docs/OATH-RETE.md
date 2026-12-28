# OATH OF THE RING – Prova di rete: due telefoni, un ring

![Scelta del pugile, codice della sfida, lo stesso momento visto dai due telefoni, risultato](img/oath-rete.jpg)

È il prototipo proposto nell'[analisi](OATH-FASE-1.md), punto 5: serve a scoprire se un incontro in rete è bello da
giocare, prima di costruire account, gemme e classifiche. Nel gioco si vede solo quando in `web/src/netcfg.js` c'è
l'indirizzo di un server: senza, la voce «Dal vivo» non compare.

## Che cosa si può fare

In **Multiplayer › Gioca con un amico** ci sono due modi, sulla stessa pagina:

- **Dal vivo**: due telefoni nello stesso ring. Si sceglie il pugile, si crea la sfida, si manda il codice di sei
  lettere o il link. L'altro tocca il link, anche se non ha mai giocato, oppure incolla il codice o tutto il messaggio
  nel campo «Ti è arrivato qualcosa?».
- **Con un messaggio**: l'amico riceve il tuo pugile e lo affronta quando vuole, guidato dal computer. Non usa il
  server, e c'è sempre.

Il campo è uno solo e capisce da sé che cosa gli si dà: un pugile, o il codice di una sfida dal vivo, anche dentro una frase
(«Il codice è KRTNBA»). Lo stesso vale per il campo «Hai un codice?» della pagina «Dal vivo». Uscendo dal vivo si
torna su questa pagina.

Dell'incontro dal vivo:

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

## Che cosa parte dal telefono

Nelle sfide dal vivo: il nome che si scrive (chi svuota il campo manda quello del pugile, non il suo), il pugile, la sua
attrezzatura, i comandi dell'incontro. L'amico vede nome e pugile. Il server li tiene solo in memoria e li perde quando la stanza si chiude (`server/room.js`; una prova in
`tests/multiplayer.test.mjs` lo controlla). Come ogni server, vede l'indirizzo internet di chi si collega: Cloudflare può
tenerlo per qualche giorno nei suoi registri, perché in `server/wrangler.toml` sono accesi (`observability`). Il gioco dice
queste cose sulla pagina «Dal vivo» e in **Impostazioni › Privacy e dati**.

Con le sole sfide dal vivo, nel browser, chi non apre mai Multiplayer non chiama il server. Aprendo quella pagina il gioco
legge `/config`, senza mandare niente di suo: è così che `stop.online` ferma le sfide per tutti (la voce lascia il posto a una
riga che lo spiega, il messaggio resta) e che un'app troppo vecchia lo viene a sapere. Le app, e il browser quando ci sono
account o pubblicità, lo leggono già all'apertura del gioco. Anche allora il server vede l'indirizzo internet: **Privacy e
dati** lo dice.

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
| Vanno via tutti e due nello stesso momento | Chi torna per ultimo riparte da solo: il telefono si fida dell'orologio del server, che si muove. Chi torna per primo legge che si aspetta l'altro |
| La pagina si ricarica, o il telefono la chiude mentre si manda l'invito | Riaprendola si legge «Eri nella sfida…» e si torna al proprio posto: entro 3 minuti prima del gong, entro 10 secondi in un incontro. Vale nella stessa finestra |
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
- Due giocatori simulati sul server di prova (staging) di Cloudflare, 40 secondi: colpi, due conteggi, andata e ritorno di
  circa 140 ms.

**Non provato:** due telefoni veri, una rete mobile vera.

## Come si accende

Consiglio **Cloudflare**, piano gratuito: il server sta vicino a chi crea la sfida, e finito il limite del giorno si
ferma senza far pagare niente. Dai limiti pubblicati e dai consumi misurati bastano per circa 350 incontri completi al
giorno.

1. Crea un account gratuito su `dash.cloudflare.com` (e-mail e password, poi conferma l'e-mail).
2. Apri **My Profile › API Tokens › Create Token**. Accanto a **Edit Cloudflare Workers** tocca **Use template**, scegli
   il tuo account e tutte le zone, crea il token e copialo.
3. Consegnalo solo nel modulo sicuro che si apre su richiesta, mai in chat.

Il resto (caricare il server, scriverne l'indirizzo, provarlo, pubblicare) lo faccio io. Il token si può revocare in
qualsiasi momento dalla stessa pagina.

In `web/src/netcfg.js` gli interruttori sono due, e il primo non accende il secondo:

| Riga | Che cosa accende |
| --- | --- |
| `SERVER = 'wss://…'` | solo le sfide dal vivo |
| `ACCOUNTS = true` | in più, sullo stesso server, account, allenamento online, Coins, gemme, «Vetrina online», acquisti |

Con il solo `SERVER` di account e negozio non si vede niente e non si chiede niente, e nessun account nasce. Dopo ogni
modifica: `node tools/make_sw.mjs`.

Per chi programma, dalla cartella `server/`:

```sh
npm install
npm start            # il server su questo computer, porta 8787
npm run dev          # lo stesso sul motore di Cloudflare
npm run deploy:staging   # lo pubblica per provarlo; `npm run deploy` per i giocatori
```

Tutti i passi, con i negozi e le chiavi, sono in [server/README.md](../server/README.md).

In locale il gioco lo usa con `?server=ws://127.0.0.1:8787`, e si accende tutto; con `?server=ws://127.0.0.1:8787&accounts=no`
solo le sfide dal vivo; con `?server=no` niente. Vale solo su `localhost`.

**Server e gioco devono essere della stessa versione**: le regole del combattimento sono in tutti e due. Quando cambiano,
prima si ricarica il server e subito dopo si pubblica il gioco.

## Che cosa manca per il multiplayer completo

Account e profilo, ricerca avversari, gradi, classifiche, stagioni, tornei, storico, ricompense; controllo di chi usa
programmi per giocare al posto suo; limite alle interruzioni ripetute; informativa sulla privacy. Sono le Fasi 5–7.

Il link d'invito apre il browser, non l'app nella schermata Home: chi gioca dall'app copia il messaggio e lo incolla in
Multiplayer. L'invito lo dice.
