# OATH OF THE RING – Fase 4: la Vetrina (Coins, gemme, negozio)

Aggiornato il 27 dicembre 2026. Costruita e provata su un computer, **spenta**: come le sedute online, compare solo
quando in `web/src/netcfg.js` ci sono l'indirizzo del server (`SERVER`) e `ACCOUNTS = true`. Il codice per i pagamenti veri di App Store e
Google Play adesso c'è, nelle app e nel server, ma **nessun conto è collegato** e nessun soldo vero può entrare. Chi
gioca oggi non vede nulla di nuovo.

## Che cosa c'è

Dalla palestra, «Allenamento online» → «Vetrina»: 128 oggetti, ognuno collegato al gioco (132 con l'[equipaggiamento](EQUIPAGGIAMENTO.md)).

| Reparto | Cosa si trova |
| --- | --- |
| Pugili | i 62 pugili (i 4 esordienti sono di tutti) e tre gruppi da tre |
| Potenziamenti | 5 kit (+20%, mai oltre 100), sedute |
| Equipaggiamento | guantoni, calzoncini, stivaletti, fasce, paradenti, 3 completi |
| Stile | capelli, barba, tatuaggi, nome sui calzoncini |
| Tecniche | 8 mosse finali, 16 speciali, 2 raccolte di combinazioni |
| Arene | «Notte d'oro» e «Alba sul molo» |

Ogni scheda dice **dove vale e dove no**, prima del prezzo. Si vede l'oggetto sul pugile in 3D, si può «Guardare» una
mossa finale, e per un kit si vedono le dieci statistiche prima e dopo. Ogni spesa chiede conferma e mostra il saldo
che resta.

## Due monete

- **Coins**: si guadagnano giocando (allenamenti online e obiettivi di giorno e settimana). A pieno ritmo sono circa
  37.000 a settimana: guantoni in 2–3 giorni, un pugile Elite (75.000) in circa due settimane, un Mythic (180.000) in
  circa cinque. Non si comprano: i pacchetti in euro che si chiamavano così adesso sono **Monete per la carriera**, che
  online non si spendono ([ECONOMIA.md](ECONOMIA.md)).
- **Gemme**: dagli obiettivi (poche) o, quando i negozi saranno accesi, comprate. Servono anche per le sedute, e quelle comprate
  si possono portare in carriera.

Tutti i prezzi e i guadagni stanno in `server/config.js` (`market`): sono proposte, si cambiano senza toccare il gioco.

## Regole scelte

- La carriera resta gratuita e senza rete, e si finisce senza comprare niente. Gli oggetti valgono con il «pugile online»,
  nell'incontro libero (interruttore «Carriera | Online», che non dà premi) e, in parte, negli allenamenti online.
- **Un'eccezione, decisa a dicembre 2026**: le mosse da maestro e le finali comprate valgono anche in carriera e negli incontri
  liberi di chi le ha. Mai contro altre persone: sfida di un amico, incontro tra due telefoni, esercizi del server. La carriera
  insegna le stesse mosse a chi vince una tappa precisa, sempre facoltativa. Vedi [FightFlow](FIGHTFLOW.md#mosse-da-maestro).
- Nelle future classificate i pugili saranno alla pari: kit e pugili comprati non varranno.
- Le tecniche di scuola, che la carriera insegna gratis, online costano solo Coins: mai gemme né euro. Quelle da maestro costano
  Coins o gemme, mai euro.
- Nessun premio a caso a pagamento.

## Chi decide

Tutto sul server: prezzi, saldi, che cosa è di chi, offerte, obiettivi. Il telefono chiede e mostra; non esiste un
indirizzo con cui assegnarsi Coins o gemme. Ogni richiesta di acquisto ha una chiave: ripeterla non fa pagare due volte.
Un rimborso toglie ciò che era stato pagato con quell'ordine; se le gemme erano già spese, il saldo va sotto zero e ciò
che hanno comprato resta sospeso finché non torna in pari. Se erano già in carriera succede lo stesso; per le Monete il
debito va sui Coins, e finché c'è non se ne comprano e non se ne portano altre.

## Pagamenti veri: che cosa serve

Il gioco **non può incassare su un IBAN**. Serve un servizio che controlli ogni acquisto e poi vi versi i soldi:
Apple (App Store), Google Play, Steam o, per un sito, Stripe o simili. L'account lo aprite voi, l'IBAN lo scrivete
sul loro sito: non va scritto in chat né nel gioco.

Il server sa controllare gli acquisti di Apple e di Google (`server/apple.js`, `server/google.js`), ma finché non ha i
dati dei due conti non vende niente. Che cosa creare e dove scriverlo, dall'inizio alla fine, è in
[NEGOZI.md](NEGOZI.md). Per le prove
c'è una **banca finta** (`server/testbank.js`, solo sul server di casa con `PAY=prova`; non è nel server che si
pubblica). Sul web `CONFIG.sells` è vuoto, e lì il gioco non scrive mai un prezzo in euro.

**Fatto**, e provato con negozi finti:

- nelle app, la cassa vera: prezzi del negozio, pagamento, ricevuta al server, consegna una volta sola;
- pagamenti in attesa, pagina ricaricata a metà, server spento: quello che è pagato arriva sempre;
- avvisi dei negozi, rimborsi, tetto di spesa al mese, «Ripristina gli acquisti» anche su un profilo nuovo;
- copia e cancellazione del profilo, dal gioco e scrivendo all'assistenza;
- bozze di privacy e condizioni (`web/src/legal.js`, pubblicate da `server/legale/`), da far leggere a un avvocato;
- prezzi, eventi, avvisi e interruttori che si cambiano senza ripubblicare.

**Manca** ancora:

- tutto quello che può creare solo il proprietario ([NEGOZI.md](NEGOZI.md)), e una prova con i negozi veri;
- la compilazione delle due app e la prova su un telefono;
- il recupero di un profilo di cui si è persa la chiave: gli acquisti permanenti si ritrovano con «Ripristina gli
  acquisti», Coins, gemme e Monete ancora da portare in carriera no;
- i rimborsi parziali, che finiscono nei registri e si guardano a mano.

E due decisioni:

- i premi della carriera avevano il segno €: dalla [fase 8](FASE-8.md) sono «punti borsa» (`pt`), per non confonderli con soldi veri;
- il Kit Completo è a 19,99 € invece di 9,99 € come gli altri kit: da confermare.

La pubblicità è pronta e spenta, con le sue regole: [PUBBLICITA.md](PUBBLICITA.md).

## Dove sono le cose

| File | Che cosa contiene |
| --- | --- |
| `web/src/wares.js` | il catalogo: che cosa è ogni oggetto. Mai togliere una voce: qualcuno può averla |
| `server/config.js` → `market` | prezzi, pacchetti, offerte, guadagni, obiettivi |
| `server/ledger.js`, `server/shop.js`, `server/pay.js` | conti e registro, acquisti e ordini, fornitore di pagamento |
| `server/apple.js`, `server/google.js`, `server/ssv.js`, `server/links.js` | i due negozi, i video confermati da Google, di chi è un pagamento |
| `web/src/till.js`, `web/src/bridge.js` | la cassa delle app, e come la pagina parla con l'app ([PONTE.md](PONTE.md)) |
| `web/src/market.js`, `web/css/market.css` | le pagine, caricate solo quando si aprono |

## Provarlo

```sh
cd server && PAY=prova COINS=200000 GEMS=2000 npm start
```

Poi il gioco su `localhost` con `?server=ws://127.0.0.1:8787`. `OFFER=1` aggiunge un'offerta di prova.

## Provato

- 576 prove automatiche, 0 fallite (acquisti, rimborsi, risposte perse, ricevute false, duemila operazioni a caso,
  catalogo).
- In Chrome: tutti i reparti a 390×844, 375×667 e 844×390; cinque acquisti con i bottoni veri; pugile comprato in
  palestra e nell'incontro libero; mossa finale comprata eseguita in un incontro; dopo, la carriera salvata è la stessa.
- Nel motore di Safari: pagine, un acquisto, anteprima della mossa, senza errori.
- 486 incontri simulati: esito identico alla versione pubblicata.

- Con negozi finti e il codice vero del server, su iPhone e su Android finti: `tests/ends.test.mjs`, e nel browser
  `node tests/tour.mjs ios` oppure `android`.

Mai provato: su un telefono vero, con un server su internet, con un pagamento vero.
