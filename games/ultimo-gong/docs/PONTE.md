# Il ponte tra il gioco e le app

Il gioco è una pagina. Le app per iPhone e Android la mostrano in una finestra propria e le prestano quello che una pagina non può fare:
annunci, acquisti, consenso, statistiche, vibrazione, un posto sicuro dove tenere la chiave dell'account. Questo documento è il contratto
tra le due parti. Vale uguale per Swift (`ios/`) e per Kotlin (`android/`); dalla parte del gioco lo conosce **solo** `web/src/bridge.js`.

Senza app non c'è ponte: il gioco nel browser continua a funzionare come prima.

## 1. Che cosa trova la pagina quando parte

L'app mette questo oggetto **prima** di ogni script della pagina:

```js
window.__oathHost = {
  v: 1,
  platform: 'ios' | 'android',
  app: { version: '1.0.0', build: '1', bundle: 'com.example.ultimogong', os: '18.2' },
  caps: ['save', 'haptic', 'keep', 'url', 'share', 'copy', 'review', 'ads', 'banner', 'consent', 'store', 'stats', 'heat'],
  keep: { token: '…' , receipts: '…', owed: '…' },   // solo le chiavi che esistono
  save: '<il salvataggio della carriera, come testo>' | null,
  insets: { t: 0, r: 0, b: 0, l: 0 },                // in pixel della pagina
  defaults: { blood: false },                        // valori di partenza delle opzioni, solo dove il salvataggio non ne ha
  heat: { k: 0, low: false },                        // quanto è caldo il telefono e se risparmia energia, solo con `heat` in caps
  fell: 'crash' | 'memory' | 'gone',                 // solo se la pagina di prima è sparita davanti a qualcuno
}
```

`caps` dice che cosa l'app sa fare **in questa versione e con questa configurazione**: senza un identificativo AdMob non c'è `ads`, senza il file
di Firebase non c'è `stats`. La pagina non mostra mai un pulsante per una cosa che non c'è.
`defaults` vale per una carriera nuova o per un'opzione che il salvataggio non ha mai avuto: quello che ha scelto il giocatore vince sempre. Nelle app
il sangue parte spento.
Su iPhone resta anche `window.__gongSave`, come prima.

`heat` c'è solo dove l'app lo sa leggere: su iPhone sempre, su Android dalla versione 10 (API 29). Dove non c'è mancano anche il campo e l'evento, e il gioco
si comporta come nel browser. `k` dice quanto è caldo il telefono: `0` fresco, `1` tiepido (niente da fare), `2` caldo (ha cominciato a rallentare o sta per
farlo), `3` molto caldo (sta rallentando). `low` è vero quando il giocatore ha acceso il risparmio energetico. Il campo dice com'è il telefono **mentre la pagina
si apre**, ogni volta che si apre; da lì in poi parla l'evento `app.heat`.

| | iPhone, `ProcessInfo` | Android, `PowerManager` |
| --- | --- | --- |
| `k` = 0 | `thermalState` `nominal` | stato termico `NONE` |
| `k` = 1 | `fair` | `LIGHT` |
| `k` = 2 | `serious` | `MODERATE` |
| `k` = 3 | `critical` | `SEVERE` e tutto quello che sta sopra |
| `low` | `isLowPowerModeEnabled` | `isPowerSaveMode` |

Il gioco se ne serve per alleggerire la grafica in tempo ([GRAFICA.md](GRAFICA.md)) e per il rapporto che il giocatore può copiare. Non lascia il telefono: non
va nelle statistiche, nel salvataggio o a un server.

`fell` c'è solo quando la pagina di prima è sparita da sola mentre l'app era davanti a qualcuno da almeno tre secondi: allora quella che si apre disegna una grafica
più leggera e lo dice al giocatore ([GRAFICA.md](GRAFICA.md)). Una pagina fermata mentre l'app era in secondo piano, o appena tornata davanti, non conta: i telefoni lo
fanno per abitudine. Vale **una volta**: resta finché una pagina ha detto `app.hello`, poi l'app lo toglie.

| | iPhone, `webViewWebContentProcessDidTerminate` | Android, `onRenderProcessGone` |
| --- | --- | --- |
| `crash` | — | `didCrash()` vero: la pagina è caduta |
| `memory` | — | `didCrash()` falso: l'ha fermata il telefono, di solito per riprendersi la memoria |
| `gone` | sempre: iOS non dice il perché | — |

Un'app di prima non lo dice: la pagina se ne accorge da sola, dove può. Un'app nuova che lo dice a una pagina di prima: non succede niente.

## 2. La busta

Sempre un testo JSON, nei due versi.

| Verso | Forma |
| --- | --- |
| domanda, pagina → app | `{"v":1,"id":17,"op":"store.buy","a":{…}}`; `id: 0` = non serve risposta |
| risposta, app → pagina | `{"v":1,"id":17,"ok":true,"r":{…}}` oppure `{"v":1,"id":17,"ok":false,"e":{"code":"…","msg":"solo per il registro"}}` |
| evento, app → pagina | `{"v":1,"ev":"store.update","d":{…}}` |

Codici d'errore: `offline` `nofill` `busy` `cancelled` `consent` `unavailable` `unsupported` `bad` `timeout` `internal`.

- iPhone: `window.webkit.messageHandlers.oath.postMessage(testo)`; l'app risponde con `callAsyncJavaScript` e gli argomenti a parte
  (`window.__oathIn(m)`), mai incollando testo nel codice.
- Android: `window.oathNative.postMessage(testo)` (WebMessageListener, solo per l'origine del gioco); risposta con `JavaScriptReplyProxy`, letta da `window.oathNative.onmessage`.
- Un'operazione sconosciuta riceve `unsupported`. A ogni `id` si risponde **una volta sola**. L'app controlla ogni campo e non esegue mai testo.
- L'app accetta messaggi solo dal riquadro principale della pagina del gioco.
- La prima cosa che la pagina manda è `app.hello`: gli eventi arrivati prima aspettano in coda.

## 3. Operazioni

### app

| Operazione | Argomenti | Risposta |
| --- | --- | --- |
| `app.hello` | — | `{insets: {t,r,b,l}, keyboard: bool}` |
| `app.save` | `{data: testo}`, al massimo 200.000 caratteri | `{}` solo quando il telefono l'ha scritta davvero; errore `bad` se non è una carriera, o se è la stessa carriera (`born`) più vecchia (`n`) di quella già salvata; errore `internal` se il telefono non è riuscito a scriverla, di solito perché è pieno. La pagina aspetta la risposta: a `internal` lo dice una volta al giocatore, con quello che può fare, e riprova al salvataggio dopo e quando si torna nel gioco. Il conto `n` non torna mai indietro, da qualunque copia la pagina riparta |
| `app.haptic` | `{v: 'light'\|'medium'\|'heavy'\|'success'\|'error'}` | `{}` |
| `app.keep` | `{k: 'token'\|'receipts'\|'owed', v: testo\|null}` | `{}`; in Keychain su iPhone, in Block Store su Android. Se su un telefono nuovo Block Store risponde quando il gioco è già partito, l'app ricarica la pagina appena si torna al menu |
| `app.url` | `{url}` solo https, si apre fuori dal gioco | `{}` |
| `app.share` | `{title, text, url?}` | `{done}` |
| `app.copy` | `{text}` | `{}` |
| `app.review` | — | `{}`; decide il sistema se chiedere un voto |
| `app.reload` | — | l'app ricarica la pagina con il salvataggio **più recente** |
| `app.depth` | `{back: bool}` | `{}`; Android: il tasto indietro è del gioco |

Eventi: `app.back`, `app.pause`, `app.resume`, `app.insets {t,r,b,l,keyboard}`, `app.heat {k,low}`. `keyboard` è vero mentre la tastiera del telefono è aperta: la striscia
pubblicitaria sparisce. Su Android `app.insets` arriva anche quando cambia solo la densità dello schermo («dimensione dello schermo» nelle impostazioni, o un telefono che
si apre): i bordi sono gli stessi pixel, ma altri punti. `app.pause` può arrivare anche quando si apre un annuncio o la finestra del negozio: la pagina tace e ferma l'incontro,
e con `app.resume` torna com'era. `app.heat` arriva solo quando uno dei due valori è cambiato, li porta tutti e due, al massimo una volta al secondo (conta l'ultimo), e mai
mentre l'app è in secondo piano: al ritorno, se intanto è cambiato, una volta sola.

### consenso e annunci

| Operazione | Argomenti | Risposta |
| --- | --- | --- |
| `consent.gather` | `{age: 'teen'\|'adult', form?: bool}` | `{can: bool, form: bool, options: 'required'\|'notRequired'\|'unknown', att: 'authorized'\|'denied'\|'restricted'\|'notDetermined'\|'none'}`. Con `form: false` l'app guarda soltanto: se c'è un modulo da mostrare non lo apre e lo dice con `form: true`; la pagina lo chiede di nuovo, senza `form`, quando il menu è sullo schermo |
| `consent.options` | — | come sopra, dopo aver riaperto le scelte; se non c'è niente da scegliere, subito |
| `ads.start` | `{age, fresh?: true}` | `{ready: true}`; errore `consent` se `can` è falso. `fresh`: le scelte sono cambiate, e la pagina non conta più su quello che era pronto prima; l'app lo ha già buttato da sola quando il modulo si è chiuso (qui sotto) |
| `ads.load` | `{kind: 'inter'\|'reward'}` | `{ready: bool}`; errore `offline` se l'app sa che manca la rete. Per la pagina è lo stesso: riprova più tardi |
| `ads.show` | `{kind, user?, data?}` | `{shown: bool, earned: bool}`, **quando l'annuncio si è chiuso**; errore `nofill` se non ce n'è uno pronto, `busy` se ce n'è già uno aperto |
| `ads.banner` | `{on: bool}` | `{h: pixel}`: quanto è alta la striscia sopra il margine sicuro in basso; 0 se non si vede niente |

Eventi: `ads.state {kind, ready}`, `ads.open {kind}`, `ads.close {kind}`, `ads.banner {h}`.

- Con meno di 14 anni la pagina non chiede né il consenso né un annuncio: il ponte degli annunci non parte.
- `user` e `data` vanno all'annuncio premiato **prima** di mostrarlo: tornano al server nella conferma firmata da Google (`user_id` e `custom_data`). `data` è `<id account>.<id video>`,
  24+1+24 cifre esadecimali: la parte pubblica della chiave, mai quella segreta. `user` è lo stesso `<id account>`, **non** `ref`: il server rifiuta una conferma in cui i due non sono d'accordo.
- Gli identificativi delle unità stanno nella configurazione dell'app. In sviluppo sono quelli **di prova** di Google. Una versione da negozio con un identificativo vuoto o di prova non si compila.
- Il modulo del consenso si apre solo sopra il menu. Chiedere a Google come stanno le cose può durare molti secondi, e nel frattempo può cominciare un incontro: con `form: false` l'app chiede soltanto,
  e nella risposta `form` dice se c'è un modulo da mostrare. La pagina ripete `consent.gather` senza `form` quando il menu è sullo schermo. Senza `form` l'app chiede e mostra, come prima.
- Dopo un modulo del consenso, o quando cambia l'età, gli annunci già caricati con la scelta di prima si buttano, anche quelli ancora in arrivo: `ads.state` con `ready: false`, e la striscia si rifà.

### acquisti

| Operazione | Argomenti | Risposta |
| --- | --- | --- |
| `store.products` | `{ids: [sku]}` | `{items: [{id, price: '4,99 €', micros: 4990000, currency: 'EUR', title}], missing: [sku]}` |
| `store.buy` | `{id: sku, account: uuid, order: testo}` | `{state: 'paid'\|'pending'\|'cancelled', tx?, receipt?}`; `paid` li ha tutti e due. Errori `busy`, `offline`, `unavailable` |
| `store.owed` | — | `{items: [{tx, id, receipt}]}`: tutto ciò che è pagato e non ancora chiuso |
| `store.finish` | `{tx}` | `{}`: **solo dopo** che il server ha registrato l'acquisto |
| `store.restore` | — | `{receipts: [testo]}`; solo dal pulsante |

Evento: `store.update {state: 'paid'\|'pending'\|'refunded', tx, id, receipt}`: acquisti approvati in ritardo, fatti fuori dal gioco, rimborsi. Anche la fine di `store.buy` quando la
pagina che l'aveva chiesto non c'è più, perché il telefono l'ha chiusa sotto la finestra del pagamento.

- `sku` è sempre l'identificativo del nostro catalogo (`gems_starter`). Su Apple il prodotto si chiama `<bundle id>.<sku>`, su Google `<sku>`: il prefisso lo mette e lo toglie l'app.
- `account` è `ref`, un UUID che il server dà a ogni account; diventa `appAccountToken` e `obfuscatedAccountId`.
- `receipt` è un testo. Apple: la transazione firmata (JWS). Google: `{"google":{"token":"…","sku":"…"}}`. Al massimo 20.000 caratteri.
- iPhone: `store.finish` chiama `finish()`. Android: è il server che conferma e consuma; `store.finish` toglie solo l'acquisto dalla lista dell'app.
- `receipt` va anche con `pending` e `refunded`, dove l'app ce l'ha: il server la guarda lo stesso e decide lui.
- Una ricevuta che il server dice di un altro profilo (`other`) non si chiude con `store.finish`: resta nel negozio, e la trova «Ripristina gli acquisti».
- L'app non dà mai niente da sola: decide il server.

### statistiche

| Operazione | Argomenti |
| --- | --- |
| `stats.consent` | `{on: bool}` |
| `stats.log` | `{name, p: {chiave: testo\|numero}}` |
| `stats.user` | `{k, v}` |

Spente finché il giocatore non dice di sì. I nomi ammessi sono in `web/src/metrics.js`. Niente nomi scritti dal giocatore, niente chiavi, niente codici.

## 4. Il server, visto dal telefono

| Che cosa | Dove |
| --- | --- |
| Configurazione a distanza | `GET /config`, senza chiave: vedi sotto |
| Account | `POST /t/<operazione>` come oggi; `state.ref` c'è sempre |
| Copia dei dati, cancellazione | `POST /t/export` → `{data}`, `POST /t/erase {sure: true}` → `{erased: true}` |
| Ricevuta | `POST /t/receipt {receipt}` → `{order, got, again?}`: solo con `got` è un sì, e solo allora si chiude con il negozio; `202 {pending: true, order}` se il denaro deve ancora arrivare: si tiene la ricevuta e non si chiude niente |
| Ripristino | `POST /t/restore {receipts?}` → `{got: [ordini], known, down?: [negozi che non hanno risposto], rest?: quante ricevute sono rimaste fuori}`. La pagina ne manda al massimo 20 per volta. `429 {error: 'busy'}`, qui e per una ricevuta: troppe in un minuto, si riprova più tardi e la ricevuta si tiene |
| Porta in carriera | `POST /t/carry {key, cur: 'coins'\|'gems', n}` → `{carried: {cur, n}, again?}`. `coins` sono le Monete per la carriera. `key` è `<carriera>-<caratteri a caso>`: 8 cifre esadecimali che la carriera si dà una volta, un trattino, da 8 a 31 caratteri. La stessa chiave vale una volta sola: se la risposta si perde si chiede di nuovo con quella. `409 {error: 'much'}` se non c'è tutto |
| Video premiato | `POST /t/video {for: 'goals'\|'train'\|'session'}` → `{video: {id, data}}`; `POST /t/watched {id}` → `{coins}` o `{session: 1}`, con `again` se era già pagato; `409 {error: 'wait'}` finché Google non ha confermato (nel browser `early`): si chiede di nuovo, sempre più di rado |
| Conferma di AdMob | `GET /ads/ssv` |
| Avvisi dei negozi | `POST /n/apple`, `POST /n/google` |

In `state`, oltre a quello di sempre: `ref`; `pay: null | {kind: 'apple'|'google'|'prova'}`; `videos: {coins, left, day, places}`, cioè dove se ne può guardare uno adesso;
`gem: {id, gems, eur}`, il pacchetto più piccolo, che serve a scrivere quanto valgono circa le gemme (i Coins non si vendono, e un valore in denaro non ce l'hanno);
`bought: {coins, gems}`, le Monete e le gemme comprate e non ancora usate, cioè quello che si può portare in carriera; `carried: [[key, cur, n]]`, gli ultimi trasporti di ogni carriera: il telefono prende i suoi, quelli con il suo
nome davanti, e solo le chiavi che non ha già avuto (le ricorda tutte, per sempre). `bought.coins` è già tolto di quello che manca se i Coins sono sotto zero; `month: {spent, cap}` in centesimi; negli ordini `career: true` se danno Monete per la carriera, `test: true` se è un
acquisto di prova di Apple o di Google, `wait: true` se il negozio ha detto che qualcun altro lo deve ancora pagare (gli ordini `open` senza `wait` nelle app non si mostrano).

```js
// GET /config. I tempi sono in millisecondi, now è l'orologio del server
{ v: 1, now, ads: { on, first, every, day, banner, reward: { coins, day } }, min: { ios: '1.0.0', android: '1.0.0' }, stop: { shop, ads, online },
  events: [{ id, title, text?, count, n, coins?, gems?, from, to }], offers: [{ id, title?, what, off, from, to }], news: [{ id, title, text, url?, from?, to? }],
  gem?: { id, gems },  // il pacchetto di gemme più piccolo, solo dove qualcuno vende. Senza prezzo: nelle app lo dice il negozio del telefono
  career?: { gear?, moves?, …, off? } }  // i numeri della carriera diversi da quelli scritti nel gioco: vedi ECONOMIA.md
```

- La pagina prende solo quello che ha la forma giusta. Sulla pubblicità può solo essere più severa dei numeri scritti nel gioco.
- `gem` serve solo nelle app, a chi non ha ancora un profilo online: così anche in carriera un prezzo in gemme dice quanto vale circa. Chi ha un profilo usa quello di `state`.
- `career`: di ogni numero si prende solo quello che sta tra un quarto e quattro volte quello scritto nel gioco. Cambia quando si torna al menu, mai durante un incontro.
- `stop.shop`: niente soldi veri. `stop.ads`: niente annunci e niente video. `stop.online`: chiuse sfide, sedute e negozio online; le Monete e le gemme già pagate si portano
  in carriera da «Privacy e dati». Nessuno dei tre ferma quello che è già pagato,
  né la copia e la cancellazione dei dati.

Un ordine aperto da un'app risponde con `go: {store: 'apple'|'google', product: sku, account: ref}`.

Origini: `gong://localhost` (iPhone), `https://appassets.androidplatform.net` (Android). L'origine sceglie il negozio e **non prova niente**: il denaro
poggia solo sulle ricevute verificate.

## 5. Che cosa è cambiato quando le quattro parti sono state messe insieme

Il contratto reggeva. Queste cose erano scritte a metà, e ognuno le aveva lette a modo suo:

| Che cosa | Come era | Come è |
| --- | --- | --- |
| `user` dell'annuncio premiato | non detto: la pagina mandava `ref`, il server aspettava l'id dell'account, e **nessun video sarebbe mai stato confermato** | l'id dell'account; corretta la pagina |
| `keyboard` | senza tipo: le app mandavano sì o no, la pagina aspettava un numero e lo perdeva | sì o no; corretta la pagina |
| `defaults` | Android lo mandava, iPhone no, la pagina lo ignorava e spegneva il sangue da sola | lo mandano tutte e due le app e la pagina lo legge |
| `ads.show` senza un annuncio pronto | iPhone `{shown: false}`, Android `nofill` | `nofill` |
| `consent.options` quando non c'è niente da scegliere | iPhone `unavailable`, Android la risposta normale | la risposta normale |
| `rest` del ripristino | per il server un numero, per la pagina un elenco: oltre le 20 ricevute si perdevano | un numero; la pagina le manda tutte, a gruppi |
| `stop.online` | per il server solo le sfide, per la pagina tutto, anche la consegna di ciò che era pagato | tutto tranne quello che è già pagato e i propri dati |
| `news` | il server lasciava 400 lettere e nessun indirizzo, la pagina ne mostrava 160 e sapeva aprirne uno | 160 lettere, `url` se serve |

## 6. Le parole delle prove, su iPhone

Queste non sono del contratto: ci sono solo nelle versioni di prova (Debug), e in una versione da negozio non resta niente (`tests/ios.test.mjs` lo controlla).

Una prova che guarda l'app da fuori non può leggere la finestra: prima di toccare qualunque cosa XCTest aspetta che la pagina stia ferma, e una pagina che disegna sempre
non sta mai ferma. L'app e le prove si parlano allora con parole dette a tutto il telefono, e a dire «ci sono» è sempre la pagina, mai l'orologio.
Mentre apre un'app o ne mette davanti un'altra la prova resta occupata per qualche secondo: l'app ripete la sua ultima parola ogni secondo, finché la prova non chiede altro.

| Parola | Chi la dice | Che cosa vuol dire |
| --- | --- | --- |
| `oath.hello` | l'app | la pagina ha salutato |
| `oath.here` | l'app | l'app è tornata davanti, e una pagina ha risposto: quella di prima, o quella che il gioco ha aperto al suo posto |
| `oath.do.<passo>` | la prova | vai lì |
| `oath.done.<passo>` | l'app | la pagina c'è, e da allora ha disegnato con la misura e la forma che lo schermo ha adesso |

I passi, in `ios/UltimoGong/Rehearsal.swift`: `title`, `menu` (alla domanda sull'età risponde «meno di 14 anni», come fa Android), `career`, `shop`, `fight` (la presentazione si salta con un
tocco), `edges` (quanto spazio chiede il telefono e quanto ne lascia la pagina, e che cosa finisce sotto l'isola e sulla barra in basso: le parole, e di ogni pulsante la zona che si tocca,
che è più grande di quello che si vede), `punches` (dieci secondi di incontro), `lay` e
`stand` (la finestra coricata, o rimessa dritta: lo fa l'app, e risponde quando la finestra ha la forma nuova), `lying` e `standing` (la pagina dopo che è stata girata: la risposta arriva dopo tre
immagini di fila con la forma giusta), `mend` (se la forma non è venuta giusta: la pagina si misura di nuovo), `pause`, `faults`
(i guasti che la pagina ha tenuto da parte), `stop`. Se un passo non arriva, la prova fallisce, scrive che cosa mancava e fotografa il telefono com'è: `mai-lying` è il telefono sdraiato con la pagina
rimasta sbagliata, `mai-lay` quello che non si è girato. Una fotografia che si chiama «orizzontale» c'è solo se il telefono si è sdraiato davvero. Se a mancare è il
saluto, la prova dice a che punto è rimasta la pagina: la scritta della prima schermata e da quanti secondi ci lavora, oppure che non risponde.

Altri due servono quando c'è qualcosa da chiedere al telefono stesso: chiudere l'app, metterne davanti un'altra, girare. Con `still` la pagina smette di disegnare, e risponde quando la scheda grafica
ha finito l'ultima immagine e per un secondo non ne è arrivata un'altra; resta ferma finché le si chiede un altro passo, e allora riprende da dov'era. `go` è quel passo, quando non c'è altro da
chiedere. Senza, un simulatore che disegna con il processore una volta non è riuscito a chiudere l'app. Se mentre è ferma cambia forma, la pagina può ridisegnarsi da sola: la prova conta quelle immagini come le prime della rotazione, e «prima» è quello che
la pagina credeva quando si è fermata.

`back` è il passo dopo un'altra app. Mentre ce n'è un'altra davanti il telefono può fermare la pagina, o toglierle la grafica, e allora il gioco si riapre da solo dal titolo, come deve. Va bene la pagina di prima, se
quindici secondi dopo è ancora lì, oppure quella nuova quando il suo titolo è disegnato e la scena è accesa, e la prova scrive quale delle due e perché. `pause` è lo stesso in mezzo a un incontro, in
`testPlays`: o è fermo sulla sua pagina, con l'orologio fermo, oppure il gioco si è riaperto e l'ha messo da parte, e chi giocava lo riprende. Se è andato perso è un errore.

Gli ultimi tre provano un telefono che si blocca, in fondo a `testPlays`. `fall` riprende l'incontro, che `pause` aveva lasciato fermo e già messo da parte, e toglie la scheda grafica alla pagina mentre si combatte, a chi ha un
dito sullo schermo da cinque secondi (nei primi tre è un'abitudine dell'iPhone, e il gioco non la conta). Da lì nessuno tocca più niente: `fallen` aspetta che il gioco si riapra da solo, con il titolo disegnato, la scena accesa,
un'immagine più leggera di quella di prima e l'incontro messo da parte com'era in quel momento, e scrive dopo quanti secondi. La scheda grafica se la toglie la pagina da sola: che cosa fa un iPhone vero quando la perde, qui non si vede.
`told` legge che cosa ne dice la pagina principale, e che ci siano «Riprendi l'incontro», «Va bene» e «Rimetti com'era». Come il gioco si comporta lo racconta [GRAFICA.md](GRAFICA.md), «Se il telefono si blocca».
Ogni prova comincia su un telefono dove il gioco non si è mai bloccato: una pagina tenuta ferma per una fotografia e poi chiusa, per lui, è qualcuno che ha buttato via un'immagine bloccata.

Quando la pagina di prima non c'è più, o la scheda grafica se n'è andata senza che nessuno l'avesse chiesto, gli altri passi non arriverebbero mai: la prova si ferma lì, e i minuti che restano servono a rifarla.

A girarsi è la finestra dell'app, e non il telefono intero. XCTest sa girare anche quello, ma su un Mac senza scheda grafica la richiesta non è tornata per mezz'ora, e nessuno la può
interrompere: gli si chiede solo se in due minuti la finestra non si è girata da sola, e mai nella prova che gioca, dove dopo c'è altro da fare. Dalla finestra in poi la strada è la stessa: la pagina riceve la misura e i bordi nuovi come quando si gira il telefono in mano.

| Parola d'ambiente | A chi | Che cosa vuol dire |
| --- | --- | --- |
| `OATH_LIGHT` | app | l'app ascolta queste parole; grafica leggera, e un'immagine al secondo quando nessuno aspetta |
| `OATH_CAREER` | app | la carriera con cui giocare. Vive in una cartella nuova: quella di chi ha giocato su quel telefono non viene toccata |
| `OATH_NOTES` | app | il file dove scrivere anche le righe della tabella; nel registro del telefono ci sono sempre (`subsystem == "oath"`, `category == "play"`) |
| `OATH_SHOTS` | prova | la cartella del Mac dove chiedere le fotografie del telefono, isola compresa: appare `nome.ask`, chi fotografa scrive `nome.png` e toglie l'altro. Se nessuno risponde fotografa la prova, e lì l'isola non si vede |
| `OATH_MINUTES` | prova | i minuti che ha: passati quelli non aspetta più niente, e finisce scrivendo che cosa mancava. Se nessuno lo dice sono 25 |

Le prove sono quattro: `OpeningTests/testComesBack` (l'app si apre, va dietro a un'altra e torna, si chiude e si riapre), `OpeningTests/testOpens` (si apre e si gira, solo per le fotografie),
`PlayTests/testTurns` (il menu girato, con le misure) e `PlayTests/testPlays` (l'iPhone simulato gioca). Il saluto arriva quando la pagina è montata, le sue prime immagini subito dopo:
tutte e quattro aspettano il titolo prima di chiedere qualcosa al telefono.

Su GitHub ognuna gira da sola, con `ios/ci/outside.sh` e con i suoi minuti, su un simulatore appena spento e riacceso: uno che lavora da tanto non fa più tutto quello che gli si chiede. La copia
dell'app rimasta aperta viene chiusa prima, con la forza se serve. Una prova che supera i suoi minuti viene fermata: le fotografie e le righe fatte fino a quel momento restano.

Una prova che fallisce viene rifatta una volta sola, e solo in due casi; il riepilogo lo scrive, e quello che il telefono aveva da dire della prima volta resta (`…-first-said.log`). Il primo: è fallita prima che l'app dicesse una
parola, perché il simulatore non è riuscito a chiuderla, ad aprirla o a lasciarsi guardare. Il secondo: mentre girava è caduto il programma che disegna per la pagina (`com.apple.WebKit.GPU`), o non ha più risposto. È successo
almeno tre volte il 29 dicembre. Di due c'è il rapporto, e non era il gioco: quel programma aveva chiesto l'audio, su un Mac che non ne ha, e nessuno gli aveva risposto. Della prima il rapporto manca, ma l'audio era cominciato
nove secondi prima. Una prova era passata lo stesso, le altre due aspettavano immagini che non arrivavano più.

Ma un'immagine nostra troppo pesante, che lo fa cadere una volta sì e una no, sembrerebbe la stessa cosa, e la seconda volta passerebbe. Perciò il riepilogo non dà la colpa a nessuno: scrive a che ora è caduto, che cosa stava
facendo e che cosa aveva detto la prova, anche quando la prova è passata lo stesso. Se non è l'audio, o se succede ancora, va guardato (`…-crash.log`). Se a cadere è la nostra app, o il programma della sua pagina, la prova non si
rifà; se invece il telefono l'ha fermata con la forza, come fa con chi è lento, il riepilogo lo scrive. Non si rifà nemmeno quando restano meno di venti minuti. Ogni altro fallimento resta tale, anche quello di una pagina
chiusa perché prendeva troppa memoria.
Quando i simulatori non servono più vengono spenti (`outside.sh off`): un'app rimasta aperta a disegnare toglie al Mac il tempo per portare a casa i risultati.

Un Mac in prestito può sparire prima della fine, e con lui spariscono il registro e le note. Per questo le fotografie partono subito dopo le quattro prove, prima dei passi lunghi, e un passo che fallisce
scrive il perché da solo, prima di finire (`ios/ci/notes.sh`).

Su un Mac: `xcodebuild test -project ios/UltimoGong.xcodeproj -scheme UltimoGong -destination 'platform=iOS Simulator,name=iPhone 17 Pro' -only-testing:UltimoGongUITests/PlayTests/testPlays`.
