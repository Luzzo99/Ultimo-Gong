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
  caps: ['save', 'haptic', 'keep', 'url', 'share', 'copy', 'review', 'ads', 'banner', 'consent', 'store', 'stats'],
  keep: { token: '…' , receipts: '…', owed: '…' },   // solo le chiavi che esistono
  save: '<il salvataggio della carriera, come testo>' | null,
  insets: { t: 0, r: 0, b: 0, l: 0 },                // in pixel della pagina
  defaults: { blood: false },                        // valori di partenza delle opzioni, solo dove il salvataggio non ne ha
}
```

`caps` dice che cosa l'app sa fare **in questa versione e con questa configurazione**: senza un identificativo AdMob non c'è `ads`, senza il file
di Firebase non c'è `stats`. La pagina non mostra mai un pulsante per una cosa che non c'è.
`defaults` vale per una carriera nuova o per un'opzione che il salvataggio non ha mai avuto: quello che ha scelto il giocatore vince sempre. Nelle app
il sangue parte spento.
Su iPhone resta anche `window.__gongSave`, come prima.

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
| `app.hello` | — | `{insets, keyboard}` |
| `app.save` | `{data: testo}` | `{}` |
| `app.haptic` | `{v: 'light'\|'medium'\|'heavy'\|'success'\|'error'}` | `{}` |
| `app.keep` | `{k: 'token'\|'receipts'\|'owed', v: testo\|null}` | `{}`; in Keychain su iPhone, in Block Store su Android |
| `app.url` | `{url}` solo https, si apre fuori dal gioco | `{}` |
| `app.share` | `{title, text, url?}` | `{done}` |
| `app.copy` | `{text}` | `{}` |
| `app.review` | — | `{}`; decide il sistema se chiedere un voto |
| `app.reload` | — | l'app ricarica la pagina con il salvataggio **più recente** |
| `app.depth` | `{back: bool}` | `{}`; Android: il tasto indietro è del gioco |

Eventi: `app.back`, `app.pause`, `app.resume`, `app.insets {t,r,b,l,keyboard}`.

### consenso e annunci

| Operazione | Argomenti | Risposta |
| --- | --- | --- |
| `consent.gather` | `{age: 'teen'\|'adult'}` | `{can: bool, options: 'required'\|'notRequired'\|'unknown', att: 'authorized'\|'denied'\|'restricted'\|'notDetermined'\|'none'}` |
| `consent.options` | — | come sopra, dopo aver riaperto le scelte |
| `ads.start` | `{age}` | `{ready: true}`; errore `consent` se `can` è falso |
| `ads.load` | `{kind: 'inter'\|'reward'}` | `{ready: bool}` |
| `ads.show` | `{kind, user?, data?}` | `{shown: bool, earned: bool}`, **quando l'annuncio si è chiuso** |
| `ads.banner` | `{on: bool}` | `{h: pixel}`; 0 se non si vede niente |

Eventi: `ads.state {kind, ready}`, `ads.open {kind}`, `ads.close {kind}`, `ads.banner {h}`.

- Con meno di 14 anni la pagina non chiede né il consenso né un annuncio: il ponte degli annunci non parte.
- `user` e `data` vanno all'annuncio premiato **prima** di mostrarlo: tornano al server nella conferma firmata da Google. `data` è `<id account>.<id video>`, 24+1+24 caratteri: la parte pubblica della chiave, mai quella segreta.
- Gli identificativi delle unità stanno nella configurazione dell'app. In sviluppo sono quelli **di prova** di Google. Una versione da negozio con un identificativo vuoto o di prova non si compila.
- Il modulo del consenso si apre solo sopra il menu.

### acquisti

| Operazione | Argomenti | Risposta |
| --- | --- | --- |
| `store.products` | `{ids: [sku]}` | `{items: [{id, price: '4,99 €', micros: 4990000, currency: 'EUR', title}], missing: [sku]}` |
| `store.buy` | `{id: sku, account: uuid, order: testo}` | `{state: 'paid'\|'pending'\|'cancelled', tx?, receipt?}` |
| `store.owed` | — | `{items: [{tx, id, receipt}]}`: tutto ciò che è pagato e non ancora chiuso |
| `store.finish` | `{tx}` | `{}`: **solo dopo** che il server ha registrato l'acquisto |
| `store.restore` | — | `{receipts: [testo]}`; solo dal pulsante |

Evento: `store.update {state: 'paid'\|'pending'\|'refunded', tx, id, receipt}`: acquisti approvati in ritardo, fatti fuori dal gioco, rimborsi.

- `sku` è sempre l'identificativo del nostro catalogo (`gems_starter`). Su Apple il prodotto si chiama `<bundle id>.<sku>`, su Google `<sku>`: il prefisso lo mette e lo toglie l'app.
- `account` è `ref`, un UUID che il server dà a ogni account; diventa `appAccountToken` e `obfuscatedAccountId`.
- `receipt` è un testo. Apple: la transazione firmata (JWS). Google: `{"google":{"token":"…","sku":"…"}}`. Al massimo 20.000 caratteri.
- iPhone: `store.finish` chiama `finish()`. Android: è il server che conferma e consuma; `store.finish` toglie solo l'acquisto dalla lista dell'app.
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
| Configurazione a distanza | `GET /config` → `{v, ads: {on, first, every, day, banner, reward}, min: {ios, android}, stop: {shop, ads, online}, events: [], offers: [], news: []}` |
| Account | `POST /t/<operazione>` come oggi; `state.ref` c'è sempre |
| Copia dei dati, cancellazione | `POST /t/export`, `POST /t/erase {sure: true}` |
| Video premiato | `POST /t/video` → `{video: {id, data}}`; `POST /t/watched {id}` → `wait` finché Google non ha confermato |
| Conferma di AdMob | `GET /ads/ssv` |
| Avvisi dei negozi | `POST /n/apple`, `POST /n/google` |

Un ordine aperto da un'app risponde con `go: {store: 'apple'|'google', product: sku, account: ref}`.

Origini: `gong://localhost` (iPhone), `https://appassets.androidplatform.net` (Android). L'origine sceglie il negozio e **non prova niente**: il denaro
poggia solo sulle ricevute verificate.
