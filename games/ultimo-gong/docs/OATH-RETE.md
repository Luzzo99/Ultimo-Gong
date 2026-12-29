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
- Gli stessi pulsanti degli altri incontri: Parata, Schivata e, quando si può fare, la mossa speciale. In alto si legge il ritardo della rete.

## Chi decide

L'incontro vero si svolge sul server, con le stesse regole del gioco. Il telefono manda solo i comandi («gancio
sinistro», «schivata a destra») e riceve ciò che è successo. Colpi a segno, danni, cadute e vincitore non passano mai
dal telefono: chi lo modifica non può assegnarsi niente. Ogni comando viene controllato e riscritto dal server; più di
60 messaggi al secondo vengono scartati. Chi continua (300 di troppo, o 600 fuori dall’incontro) si trova la linea chiusa: può rientrare, e gli costa come una
linea caduta.

**Dell'avversario un telefono riceve solo quello che si vede.** Posizione, pugno in volo, guardia, vita, fiato, conteggio, come sta in piedi, se è stordito. Non
riceve i comandi che aspettano, la grinta, l'equilibrio, quanto dura uno sbilanciamento, tra quanto finisce uno stordimento, la serie in corso, né se i piedi li muove
lui o l'istinto. Di un colpo sulla guardia sa solo se era leggero, medio o pesante, quanto basta per il suono. La durata dello stordimento arriva in un caso solo: quando
si ha una mossa finale pronta, perché lì il pulsante sullo schermo mostra il tempo che resta. Al posto di quei valori il telefono mette un valore neutro (`CALM` e `view` in `web/src/net.js`). Chi legge la linea con un programma non
trova niente di più di quello che c'è sullo schermo. Resta possibile far giocare un programma al proprio posto: è un'amichevole, e non c'è niente da vincere.

**Il caso lo tira il server, un numero alla volta.** Prima mandava ai telefoni il seme con cui si potevano calcolare tutti i tiri dell'incontro; adesso
non c'è più nessun seme.

**Il server mette un limite a quello che due pollici non fanno.** Vale solo dal vivo: contro il computer non cambia niente.

- Una guardia rialzata entro 0,35 secondi dalla precedente copre, ma non devia. Alzarla e abbassarla di continuo non rende più intoccabili.
- Da terra contano quindici tocchi al secondo, con sei di scorta per una linea che li consegna tutti insieme.
- Un pugno già partito non si può cambiare in un altro. Nessun comando del gioco lo chiede.
- «Ho scelto» e «Rivincita» arrivano all'amico una volta sola, anche se vengono mandati cento volte.

Pugile e attrezzatura si prendono come li dice il telefono, senza controllare se sono stati sbloccati. L'attrezzatura cambia solo l'aspetto. Il pugile è a 60 di
media come tutti, ma con i suoi punti forti: un telefono modificato può sceglierne uno che non ha battuto. Andrà controllato il giorno in cui dal vivo si vincerà
qualcosa.

Le proprie mosse partono subito sullo schermo; il server le conferma poco dopo.

## Che cosa parte dal telefono

Nelle sfide dal vivo: il nome che si scrive (chi svuota il campo manda quello del pugile, non il suo), il pugile, la sua
attrezzatura, i comandi dell'incontro. L'amico vede nome e pugile. Il server li tiene finché la stanza è aperta, anche scritti, perché così può dormire
mentre si aspetta un amico; quando la stanza si chiude cancella tutto (`server/room.js`, `server/worker.js`; lo controllano `tests/multiplayer.test.mjs` e
`tests/rooms.test.mjs`). Per un giorno resta, per ogni indirizzo di rete, il conto delle sfide aperte e dei secondi in cui hanno tenuto sveglio il server
(`server/porter.js`): solo codici e numeri, nessun nome.

Sul telefono resta il **posto** nella sfida: codice, un segreto dato dal server, l'ora. Serve a rientrare. L'altro telefono non lo riceve mai, senza il segreto
il posto non si può prendere, e quando la sfida finisce viene cancellato.

Come ogni server, vede l'indirizzo internet di chi si collega: Cloudflare può
tenerlo per qualche giorno nei suoi registri, perché in `server/wrangler.toml` sono accesi (`observability`). Il gioco dice
queste cose sulla pagina «Dal vivo» e in **Impostazioni › Privacy e dati**.

Con le sole sfide dal vivo, nel browser, chi non apre mai Multiplayer non chiama il server. Aprendo quella pagina il gioco
legge `/config`, senza mandare niente di suo: è così che `stop.online` ferma le sfide per tutti (la voce lascia il posto a una
riga che lo spiega, il messaggio resta) e che un'app troppo vecchia lo viene a sapere. Le app, e il browser quando ci sono
account o pubblicità, lo leggono già all'apertura del gioco. Anche allora il server vede l'indirizzo internet: **Privacy e
dati** lo dice.

## Misure

Con ritardo di rete aggiunto apposta, sugli stessi incontri: ogni telefono tiene due copie, una con tutti i numeri dell'avversario (com'era prima) e una
con solo ciò che si vede (com'è adesso). «Correzione» è di quanto il pugile viene spostato quando arriva l'immagine del server.

| Andata e ritorno | Il mio pugile, oltre 3 cm: prima → adesso | L'avversario, oltre 3 cm: prima → adesso | L'avversario, in media |
| --- | --- | --- | --- |
| circa 38 ms | 1,6% → 1,5% | 5,1% → 5,3% | 0,6 → 0,6 cm |
| circa 126 ms | 2,1% → 2,8% | 6,8% → 8,6% | 1,0 → 1,2 cm |
| circa 260 ms | 4,5% → 4,6% | 10,3% → 10,9% | 1,4 → 1,6 cm |
| circa 360 ms, che balla di 60 | 8,4% → 6,5% | 11,9% → 12,3% | 2,0 → 2,1 cm |
| circa 500 ms | 10,0% → 9,3% | 13,7% → 13,6% | 2,7 → 2,8 cm |

Togliere i numeri nascosti costa quindi qualche millimetro sull'avversario e niente sul proprio pugile. Le mosse mostrate e poi annullate dal server restano
dall'1% (38 ms) al 6% (500 ms), come prima.

Le correzioni vengono sfumate in circa due decimi di secondo. Fino a circa 150 ms i numeri sono buoni; oltre 250 ms si
dovrebbe notare. Quanto si senta davvero lo può dire solo una partita tra due telefoni.

| Consumo | Misura |
| --- | --- |
| Dati ricevuti da ogni telefono | circa 20 KB al secondo (prima 25): 4 MB per un incontro completo |
| Lavoro del server | 3–4 millisecondi di processore per ogni secondo di incontro |
| Programma del server | 752 KB, 232 compressi, con account e negozi |

### Quanto può consumare un computer solo

Il server si paga a secondi di veglia. Il piano gratuito ne dà 104.000 al giorno a tutti insieme (13.000 GB-s, 128 MB a stanza). Misurato con il server vero su
un Cloudflare finto (`tests/cloud.mjs`), contando dieci secondi per ogni risveglio, che è il massimo:

| Un computer solo, per un giorno intero | All’inizio | Adesso |
| --- | --- | --- |
| Apre 60 stanze al minuto e non dice niente | il giorno gratuito di tutti finito in **7,6 minuti**, 122 $ al giorno sul piano a pagamento | 13% del giorno gratuito, 0,02 $ |
| Le apre, ci parla e bussa due volte alla stessa porta | lo stesso | 11% |
| Prova 60 codici al minuto che nessuno ha creato | lo stesso | 14% |
| Tiene sei incontri insieme, con rivincite, per sempre | senza limite | 11% |

Una stanza dove si aspetta un amico **dorme**: dieci minuti di attesa costano al massimo venti secondi di veglia. Sul motore di Cloudflare, su questo computer, si è
visto il server addormentarsi con la linea aperta e svegliarsi all'arrivo dell'amico.

Ogni indirizzo di rete può avere 6 stanze aperte insieme, crearne 6 al minuto e tenere sveglio il server per 3 ore al giorno, circa 35 incontri interi (`rate.rooms` in
`server/config.js`). Una stanza dice quanto ha consumato ogni due minuti, non solo alla fine. Chi va oltre finisce l'incontro che sta facendo e legge di riprovare domani;
una stanza dove nessuno combatte viene chiusa.

Questi numeri contano i secondi di veglia. Le **richieste** sono un'altra cosa: anche una bussata respinta è una richiesta, e nessuna riga scritta nel server può
evitarlo. Vedi «Quello che questi limiti non fermano» in [server/README.md](../server/README.md).

## Quando qualcosa va storto

| Caso | Che cosa succede |
| --- | --- |
| Cade la linea o si apre un'altra app | L'incontro si ferma. Si può mancare **10 secondi alla volta e 20 in tutto l'incontro**; ogni volta conta almeno un secondo. Poi è sconfitta per abbandono. L'altro legge quanti secondi restano e che poi ha vinto; chi torna legge quanti secondi ha ancora |
| Linea muta senza che nessuno se ne accorga | Dopo 3 secondi il server ferma l'incontro |
| Mentre la linea di uno è giù si sceglie l'angolo, si chiede la rivincita, o il ring è pronto | Quando torna, il suo telefono lo ridice, e il server gli dice che cosa ha fatto intanto l'altro. Non va perso niente |
| Mentre la linea di uno è giù finisce l'angolo o la ripresa, o qualcuno cade o si rialza | Quando torna vede lo stesso momento che vede l'amico: il ring, l'angolo con i secondi che restano, o «Rialzati!» con il conteggio |
| L'amico ci mette tanto a montare il ring | Si legge che lo si aspetta, e come uscire, fino al gong |
| Mancano tutti e due insieme | Il tempo di nessuno dei due corre. Dopo 10 secondi l'incontro è annullato: nessuno ha vinto e nessuno ha perso. Chi torna entro un minuto lo legge e può chiedere la rivincita |
| Cade la linea a tutti e due quasi insieme, per esempio sullo stesso Wi-Fi | A chi torna il server dice ogni volta se l'altro c'è, manca o ha lasciato la sfida. Nessuno resta fermo ad aspettare chi è già tornato |
| Uno manca durante l'angolo | I secondi dell'angolo stanno fermi per il server e su tutti e due i telefoni |
| La pagina si ricarica, o l'app si chiude e si riapre, durante un incontro | Il gioco torna **da solo** al suo angolo. L'incontro aspetta che l'abbia di nuovo sullo schermo, dentro i 20 secondi. I pugni, la guardia e la rialzata valgono da subito |
| Lo stesso, prima del gong o mentre si manda l'invito | Si legge «Eri nella sfida…» e si torna al proprio posto. Chi aspetta un amico ha 10 minuti, chi ha già l'amico lì 3 |
| Lo stesso posto aperto da due finestre | Vale l'ultima che lo chiede; l'altra lo legge. Una seconda finestra non prende il posto di una che è in uso |
| Si pubblica una versione nuova del server | Gli incontri in corso hanno un quarto d'ora per finire. Quelli che restano sono annullati: nessuno ha perso, è scritto sullo schermo, e si può ricominciare subito |
| Sfida dimenticata aperta | Si chiude dopo un quarto d'ora |
| Codice sbagliato, sfida piena, server spento, gioco vecchio, troppe sfide aperte, troppi codici sbagliati, troppe richieste | Un messaggio dice quale, con la via d'uscita |
| Qualcuno con il codice occupa la porta mentre a uno dei due cade la linea | Chi ha un posto rientra lo stesso: se trova folla riprova da solo, e non perde il posto |
| Tante assenze brevissime, una dopo l'altra | Ognuna conta un secondo: dopo venti è abbandono, anche se in tutto è mancato pochissimo |

## Provato

- Prove automatiche in `tests/net.test.mjs` (la stanza), `tests/duo.test.mjs` (i due telefoni, con linee che cadono e pagine ricaricate),
  `tests/rooms.test.mjs` (il server su Cloudflare, con il sonno e i limiti) e `tests/server.test.mjs` (il server su un computer).
- Con il ring vero del gioco, senza disegnarlo: `tests/caught.test.mjs`, dove cade la linea in ogni momento dell'incontro, uno alla volta, e `tests/storm.test.mjs`, dove tutto
  capita a caso nella stessa serata (linee, pagine ricaricate, un'altra app davanti, l'ospite che se ne va, il server che riparte). Quando torna la calma, quello che mostra ogni
  schermo deve essere quello che ha il server.
- Il nastro di un incontro, rigiocato, è lo stesso incontro: 800 su 800 (`web/src/tape.js`, prova in `tests/ring.test.mjs`). I nastri degli allenamenti
  controllati dal server danno lo stesso punteggio del telefono (`tests/training-server.test.mjs`).
- Due pagine vere in Chrome e il server sul motore di Cloudflare, su questo computer: invito, incontro, uno sconosciuto con il codice (legge che la sfida è
  al completo e l'incontro non se ne accorge), pagina ricaricata a metà ripresa (di nuovo sul ring da sola dopo 5,7 secondi), linea tagliata dieci volte
  (l'incontro va avanti, gli restano 3 dei 20 secondi), via tutti e due (nessuno ha vinto), rivincita con 150 ms per direzione e due pacchetti su cento
  persi (nessuna interruzione, correzione media dell'avversario 2 cm), versione nuova del server a metà incontro (annullato, si ricomincia). Il ring
  non veniva disegnato, perché quel computer non ha una scheda grafica: si guardavano scritte e comportamento.
- Le stesse due pagine e il server su questo computer: dopo 109 tocchi e la pagina ricaricata, il primo pugno conta dopo 0,6 secondi e poi contano tutti (24 su 24).
  Con otto sconosciuti fermi alla porta, chi ha perso la linea rientra lo stesso. L'avviso di attesa non copre la mossa pronta su 844×390, 667×375, 568×320 e 320×568.
- Ancora due pagine vere in Chrome e il server su questo computer, con la linea tagliata nei momenti più difficili: a tutti e due quasi insieme, nel mezzo di una ripresa e
  all'angolo; a chi è a terra, a chi si rialza e a chi lo guarda, anche quando intanto la ripresa finisce; al creatore mentre l'ospite se ne va prima del gong. E la pagina
  ricaricata durante il conteggio, da chi è a terra e da chi lo guarda. Ogni volta, tornata la linea, i due schermi mostravano quello che aveva il server, e da lì l'incontro
  continuava. Con il computer molto carico la pagina ricaricata ci ha messo da 15 a 35 secondi a rimontare il ring, e il gioco ne concede 20: per guardare quel momento, nella
  prova il tempo dell'attesa era fermo.
- Pagina ricaricata a metà ripresa nel motore di Safari: di nuovo sul ring da sola dopo 6 secondi, e i pugni contano.
- Una carriera avviata resta identica dopo gli incontri in rete.
- Prima di queste modifiche, due giocatori simulati sul server di prova (staging) di Cloudflare, 40 secondi: colpi, due conteggi, andata e ritorno di
  circa 140 ms. Con il server di adesso su internet non è ancora stato fatto.

**Non provato:** due telefoni veri, una rete mobile vera.

## Come si accende

Consiglio **Cloudflare**, piano gratuito: il server sta vicino a chi crea la sfida, e finito il limite del giorno si
ferma senza far pagare niente. Dai limiti pubblicati e dai consumi misurati bastano per circa 330 incontri completi al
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
prima si ricarica il server e subito dopo si pubblica il gioco. Il numero `PROTOCOL` in `web/src/net.js` (adesso 4) dice la lingua che parlano: il telefono lo
dice già alla porta, e chi ha un gioco vecchio legge «Il gioco è cambiato: chiudilo e riaprilo».

## Che cosa manca per il multiplayer completo

Account e profilo, ricerca avversari, gradi, classifiche, stagioni, tornei, storico, ricompense; controllo di chi usa
programmi per giocare al posto suo; informativa sulla privacy letta da un avvocato. Sono le Fasi 5–7.

Il link d'invito apre il browser, non l'app nella schermata Home: chi gioca dall'app copia il messaggio e lo incolla in
Multiplayer. L'invito lo dice.
