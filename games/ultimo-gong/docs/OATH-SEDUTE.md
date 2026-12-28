# OATH OF THE RING – Sette sedute ogni 60 minuti: il server

Note per chi programma. Tutto è scritto e provato su questo computer, ma **spento**: finché in
`web/src/netcfg.js` `SERVER` è vuoto o `ACCOUNTS` è `false`, in palestra la voce «Allenamento online» non compare e la carriera continua ad avere le
sedute dei suoi incontri. **Nessun pagamento è collegato**: le gemme esistono solo come numeri sul server.

## Chi decide

| Cosa | Dove si decide |
| --- | --- |
| Quante sedute restano e quando torna la prossima | Sul server, con il suo orologio. Quello del telefono non viene mai letto |
| Quale esercizio, con quale sequenza | Sul server: ogni seduta apre un biglietto con il numero che genera l'esercizio e i valori del pugile |
| Punti, stelle, esperienza, miglioramento | Sul server: il telefono manda solo i gesti con il loro istante, e il server rifà l'esercizio da capo |
| Prezzi e saldo | Sul server: il telefono mostra il prezzo ricevuto e lo rimanda per conferma; se nel frattempo è cambiato, non si paga niente |

Il telefono fa vedere i secondi che mancano contandoli dall'ultima risposta, con un contatore che parte all'apertura
della pagina e non cambia se si sposta l'ora del dispositivo.

## Indirizzi

Tutti `POST`, JSON, sotto lo stesso server delle sfide. Dopo il primo, `Authorization: Bearer <chiave>`.

| Indirizzo | Si manda | Si riceve |
| --- | --- | --- |
| `/t/hello` | `boxer`, `south` | `token` (una volta sola) e `state`: crea un profilo ospite |
| `/t/state` | niente | `state`: sedute, tempi, gemme, prezzi, movimenti, pugile |
| `/t/start` | `kind`, `level`, `rules`, `boxer`, `south` | `ticket`: la seduta è spesa |
| `/t/finish` | `ticket`, `tape`, `seen` | `result`: stelle, punti, crescita. Ripetuto, risponde lo stesso risultato |
| `/t/drop` | `ticket` | `kept`: la seduta torna solo nei primi 10 secondi e una volta |
| `/t/quote` | `what`: `session` o `fast` | `quote`: prezzo, saldo, che cosa cambia |
| `/t/buy` | `what`, `price`, `key` | `bought`: la stessa `key` non si paga due volte |

Un rifiuto è `{ error }` più lo stato aggiornato: 409 per una regola, 401 chiave ignota, 400/413 richiesta sbagliata
o troppo lunga, 403 pagina non autorizzata, 429 troppe richieste.

## Dove sono le cose

| File | Che cosa contiene |
| --- | --- |
| `server/config.js` | Numero di sedute, minuti, prezzi, limiti. **I prezzi (10 e 25 gemme) sono inventati** |
| `server/training.js` | Le regole, senza rete e senza orologio: il tempo arriva da fuori |
| `server/turns.js`, `server/api.js` | Una richiesta alla volta per profilo; controllo di ciò che arriva, limiti |
| `server/store.js` | Profili in memoria o in una cartella, con il registro dei movimenti in sola aggiunta |
| `server/node.mjs`, `server/worker.js` | Le due forme del server: questo computer e Cloudflare (un oggetto per profilo) |
| `web/src/replay.js`, `web/src/tape.js` | L'esercizio rifatto dai gesti; i gesti registrati e controllati |
| `web/src/account.js` | La pagina del gioco, caricata solo quando si apre |

Quando cambiano le regole o i numeri di un esercizio: alzare `RULES` in `web/src/replay.js` e ripubblicare il server.
Un telefono con la versione vecchia riceve «chiudi e riapri la pagina» invece di un conto sbagliato.

## Provarlo

```sh
cd server && GEMS=200 DATA=/tmp/profili npm start   # 200 gemme finte a ogni profilo nuovo
```

Poi il gioco su `localhost` con `?server=ws://127.0.0.1:8787`. Prove: `node --test tests/training-server.test.mjs`.

## Che cosa manca per accenderlo davvero

- L'indirizzo pubblico: i passi sono in [server/README.md](../server/README.md).
- Il profilo è un ospite: la chiave sta sul dispositivo. Persa quella, il profilo è perso. Servono registrazione e
  recupero (Fase 5) e la cancellazione dei profili abbandonati. Copia e cancellazione a richiesta ci sono.
- Coins, gemme e negozio ci sono (vedi [OATH fase 4](OATH-FASE-4.md)): nessun indirizzo permette di assegnarseli. I
  pagamenti veri sono la Fase 8.
- Prezzi e tetti al giorno: da decidere.
- Velocità di crescita: la curva è quella della carriera, dove le sedute sono poche. Online, con sedute buone (lavoro 80),
  un pugile passa da 41 a 46 dopo 7 sedute, 68 dopo 40, 76 dopo 100, e **si ferma a 78**: il resto si impara sul ring.
  Una seduta lasciata scorrere senza toccare niente non fa crescere.
- Chi fa giocare un programma al suo posto non viene riconosciuto: può al massimo consumare le stesse sedute degli altri.
- Dopo una pausa lunga si possono fare le 7 sedute piene più quelle che tornano intanto: fino a circa 14 nella prima ora,
  poi 7 all'ora.
