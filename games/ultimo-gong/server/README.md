# Il server di Oath of the Ring

Fa quattro cose: le stanze delle sfide tra due telefoni, il profilo online (sedute, Coins, gemme, oggetti), i negozi (App Store e Google Play) e
i video premiati. In più mostra le pagine che la legge e i negozi chiedono: privacy, condizioni, assistenza, cancellazione.

Quello di prova (staging) è già su internet; quello dei giocatori si accende con il Passo 7, e le sfide dal vivo si possono accendere da sole, senza
account e senza negozio. Questa pagina dice come, un passo alla volta. Dove c'è scritto `IL-TUO-INDIRIZZO` va
messo l'indirizzo vero del tuo server. L'elenco di tutto quello che serve, non solo per il server, è in
[docs/NEGOZI.md](../docs/NEGOZI.md): si comincia da lì.

> **Le chiavi non si scrivono mai in un file di questa cartella, e non si mandano in chat.** Il progetto è pubblico: chi le legge può rimborsare
> ordini o spendere a nome tuo. Entrano solo con `npx wrangler secret put`, dal tuo computer.

## Prima di cominciare

Queste cose le puoi creare solo tu, con il tuo nome:

| Che cosa | Dove | Costo |
| --- | --- | --- |
| Un account Cloudflare | cloudflare.com | gratis per provare; con i negozi accesi conviene il piano Workers a pagamento |
| Un dominio tuo | da Cloudflare o da un altro venditore | circa 10 euro all'anno |
| L'iscrizione ad Apple Developer | developer.apple.com | 99 dollari all'anno |
| Un account Google Play Console | play.google.com/console | 25 dollari una volta |
| Un progetto Google Cloud | console.cloud.google.com | gratis per questo uso |
| Un account AdMob | admob.google.com | gratis |

Serve anche un avvocato che legga i testi della cartella `legale/`, e un commercialista per la partita IVA.

Sul computer: Node 22 o più recente, e poi, in questa cartella:

```
npm install
npx wrangler login
```

## Passo 1. Provarlo su questo computer

```
npm start                       # senza Cloudflare: stanze e profilo online
PAY=prova TILL=1 npm start      # in più una banca finta: si compra per finta, come nelle app
npm run dev                     # sul motore di Cloudflare, sempre su questo computer
```

Nel gioco, aperto da questo computer, si aggiunge `?server=ws://localhost:8787` all'indirizzo, e si accende tutto; con `&accounts=no` in fondo restano
solo le sfide dal vivo. `npm run dev` usa i valori di prova e toglie
`JURISDICTION`, che sul computer non funziona.

## Passo 2. Metterlo online per provare (staging)

Ci sono due server, che non hanno niente in comune: **staging** per le prove e **production** per i giocatori. Si comincia dal primo.

```
npm run deploy:staging
```

Alla fine wrangler scrive l'indirizzo, che somiglia a `https://oath-of-the-ring-staging.QUALCOSA.workers.dev`. Aprilo nel browser: si deve
vedere la pagina con i collegamenti. `/config` deve rispondere con un testo tra parentesi graffe. Se wrangler aggiunge da solo una riga `id` in
`wrangler.toml`, sotto `LIVE`, lasciala: non è un segreto.

**Se si ferma con «Asset upload failed» e un errore 401**, sono le pagine della legge in `legale/` che non passano. Succede dove un programma in mezzo
riscrive la chiave a ogni richiesta, come nella sessione cloud del proprietario. Da lì il server va su senza la parte `[assets]` di `wrangler.toml`:
si toglie solo per quel caricamento e non si salva. Sfide e `/config` funzionano lo stesso, ma `/privacy`, `/termini`, `/supporto`,
`/cancella-account` e la prima pagina non ci sono. Da un computer normale va su intero, e per i negozi serve intero.

## Passo 3. Le pagine della legge

Sono in `legale/`, in italiano e in inglese:

| Pagina | A che serve |
| --- | --- |
| `/privacy`, `/en/privacy` | l'indirizzo dell'informativa, chiesto da Apple, da Google e da AdMob |
| `/termini`, `/en/terms` | le condizioni d'uso |
| `/supporto`, `/en/support` | l'indirizzo dell'assistenza, chiesto da Apple |
| `/cancella-account`, `/en/delete-account` | la pagina per cancellare il profilo, chiesta da Google Play |
| `/app-ads.txt` | chi può vendere la pubblicità del gioco, letto da AdMob |

**Sono bozze.** Ogni cosa che riguarda te è un segnaposto `[DA COMPLETARE: ...]`. I dati si scrivono **una volta sola**, in `web/src/owner.js`, e poi
dalla cartella del gioco si lancia:

```
node tools/make_legal.mjs
```

Il comando li mette in tutte le pagine, in italiano e in inglese, e dice che cosa manca ancora in ognuna. Si può ripetere quante volte serve. Il testo
italiano di informativa e condizioni sta in `web/src/legal.js`, lo stesso che si legge nel gioco; quello inglese è una traduzione e si cambia a mano.
Queste pagine sono sempre intere; il gioco lascia fuori le parti su quello che è spento in `web/src/netcfg.js`.
Quando un avvocato le ha lette, `checked: 'yes'` in `owner.js` toglie la riga della bozza. A mano resta solo `app-ads.txt`.

## Passo 4. Apple

In [App Store Connect](https://appstoreconnect.apple.com):

1. **L'app.** Creala con il suo bundle ID definitivo. In *App Information*, *Apple ID* è un numero.
2. **I prodotti.** In *In-App Purchases*, uno per ogni riga della tabella in fondo. Il codice del prodotto è il bundle ID, un punto, e il codice
   della tabella: per esempio `IL-TUO-BUNDLE.gems_starter`. Family Sharing resta spento.
3. **La chiave.** *Users and Access*, *Integrations*, *In-App Purchase*: crea una chiave e scarica il file `.p8`. Si scarica una volta sola.
   Nella stessa pagina ci sono *Issuer ID* e *Key ID*.
4. **Gli avvisi.** Nell'app, *App Information*, *App Store Server Notifications*, versione 2:
   - *Production Server URL*: `https://IL-TUO-INDIRIZZO/n/apple`
   - *Sandbox Server URL*: `https://IL-TUO-INDIRIZZO-DI-STAGING/n/apple`

Nel server: in `wrangler.toml` scrivi `APPLE_BUNDLE`, `APPLE_APP_ID`, `APPLE_ISSUER`, `APPLE_KEY_ID`, una volta per production e una per staging.
Poi la chiave, che non va in nessun file del progetto:

```
npx wrangler secret put APPLE_KEY --env staging < AuthKey_XXXXXXXXXX.p8
npx wrangler secret put APPLE_KEY --env= < AuthKey_XXXXXXXXXX.p8
```

(In PowerShell: `Get-Content -Raw AuthKey_XXXXXXXXXX.p8 | npx wrangler secret put APPLE_KEY --env staging`.)

**Mentre Apple esamina l'app** compra con il suo negozio di prova, ma sul server vero. Perciò in production `SANDBOX` deve essere `"1"` quando mandi
l'app all'esame, e si può rimettere a `"0"` quando è approvata. Con `"1"` valgono anche gli acquisti di chi ha l'app da TestFlight, che non pagano:
sono segnati come prove e non contano nel limite di spesa.

## Passo 5. Google Play

In [Google Cloud](https://console.cloud.google.com), nel tuo progetto:

1. Attiva **Google Play Android Developer API** e **Cloud Pub/Sub API**.
2. *IAM & Admin*, *Service Accounts*: creane due.
   - Uno per il **negozio**. Crea una chiave JSON e scaricala. In Play Console, *Users and permissions*, invita il suo indirizzo con
     «View financial data» e «Manage orders and subscriptions».
   - Uno per gli **avvisi**. Niente chiave: serve solo il suo indirizzo.
3. *Pub/Sub*, *Topics*: crea un argomento. Tra i permessi dell'argomento aggiungi `google-play-developer-notifications@system.gserviceaccount.com`
   con il ruolo *Pub/Sub Publisher*.
4. Sull'argomento crea una *Subscription* di tipo **Push**:
   - *Endpoint URL*: `https://IL-TUO-INDIRIZZO/n/google`
   - *Enable authentication*: sì, con l'account degli avvisi
   - *Audience*: lo stesso indirizzo dell'endpoint, lettera per lettera
5. Per lo staging servono un altro argomento o un'altra subscription, con l'indirizzo di staging.

In [Play Console](https://play.google.com/console), nell'app:

6. Carica una prima versione nel canale interno: prima non si possono creare prodotti.
7. Crea i prodotti della tabella in fondo, come prodotti da comprare una volta. Il codice è quello della tabella, senza niente davanti.
8. *Monetization setup*, *Real-time developer notifications*: scrivi il nome dell'argomento, scegli anche gli acquisti singoli e quelli annullati, e
   premi *Send test notification*.
9. *Data safety*, cancellazione dell'account: `https://IL-TUO-INDIRIZZO/cancella-account`.

Nel server: in `wrangler.toml` scrivi `GOOGLE_PACKAGE` (il nome dell'app), `GOOGLE_PUSH_AUDIENCE` (l'indirizzo dell'endpoint) e
`GOOGLE_PUSH_EMAIL` (l'indirizzo dell'account degli avvisi). Poi il file JSON intero:

```
npx wrangler secret put GOOGLE_KEY --env staging < chiave-negozio.json
npx wrangler secret put GOOGLE_KEY --env= < chiave-negozio.json
```

Poi cancella il file dal computer, o mettilo in un gestore di password.

## Passo 6. AdMob

1. Per ogni blocco **con premio**, apri le impostazioni e trova *Server-side verification*. *Callback URL*: `https://IL-TUO-INDIRIZZO/ads/ssv`.
2. In `wrangler.toml` scrivi in `ADMOB_UNITS` i codici dei blocchi con premio, per iPhone e per Android, separati da una virgola. Pubblica di nuovo.
3. Solo adesso premi *Verify URL* e poi *Use verified URL*. Prima della pubblicazione risponde di no.
4. Copia in `legale/app-ads.txt` la riga che AdMob ti mostra, e in tutti e due i negozi indica il tuo dominio come sito.

Senza `ADMOB_UNITS` l'indirizzo dei video non esiste. In quel caso le app danno il premio una sola volta al giorno, sulla parola del telefono.

## Accendere solo le sfide dal vivo

Non servono negozi, AdMob e testi di account e acquisti: nel gioco non se ne parla.

1. `npm run deploy`: va su il server dei giocatori. La prima volta crea anche i «portieri» delle stanze (`PORTERS`, migrazione `v4` in `wrangler.toml`): non c'è niente da
   fare a mano, ma da quel momento la parte `[[migrations]]` non si cambia e non si toglie più.
2. In `web/src/netcfg.js` si scrive una riga sola: `export const SERVER = 'wss://IL-TUO-INDIRIZZO';`. `ACCOUNTS` resta `false`.
3. `node tools/make_sw.mjs`, e si pubblica il gioco.

Che cosa accende ognuna delle due righe:

| In `web/src/netcfg.js` | Nel gioco |
| --- | --- |
| `SERVER` vuoto | in Multiplayer si gioca con un amico solo con un messaggio |
| `SERVER` con l'indirizzo, `ACCOUNTS = false` | in più «Dal vivo». Il gioco chiama `/r/CODICE` per le sfide e `/config`, che legge aprendo Multiplayer |
| `SERVER` con l'indirizzo, `ACCOUNTS = true` | in più allenamento online, Coins, gemme, «Vetrina online», acquisti, Monete e gemme da portare in carriera |

L'interruttore è nel gioco: gli indirizzi degli account (`/t/…`) sul server rispondono comunque a chi li chiama a mano.

**Il server e il gioco devono essere della stessa versione.** Le regole dell'incontro sono in tutti e due: se cambiano, prima si ricarica il server e
subito dopo si pubblica il gioco. Quando è cambiato anche il numero `PROTOCOL` in `web/src/net.js`, chi ha il gioco vecchio legge «Il gioco è cambiato:
chiudilo e riaprilo»; se quel numero è lo stesso ma le regole no, i due telefoni vedono i colpi corretti di continuo.

Per fermare le sfide senza pubblicare niente: `stop.online`, più sotto. Chi apre Multiplayer dopo lo trova scritto. Ferma anche chi vuole **rientrare** in un incontro
in corso: gli incontri con la linea buona finiscono, gli altri si perdono. È un interruttore per le emergenze.

### Quando si carica una versione nuova del server

1. Se è cambiato `PROTOCOL`, si carica il server e **subito dopo** si pubblica il gioco. In mezzo, chi crea o entra in una sfida legge di aggiornare il gioco.
2. Gli incontri in corso continuano con la versione di prima fino alla fine, per un quarto d'ora al massimo (`code_update_strategy` in `wrangler.toml`).
3. Quelli che dopo un quarto d'ora non sono finiti vengono annullati. Nessuno perde, i due lo leggono sullo schermo e possono ricominciare.
4. Dopo: una sfida vera tra due telefoni, `/config` che risponde, e nei registri (`npx wrangler tail`) nessuna riga `porter` o rossa.

`code_update_strategy` è una voce recente di wrangler: qui è stata controllata solo a vuoto (`npx wrangler deploy --dry-run`). Se il caricamento la rifiuta, si tolgono le due parti che la
nominano: gli incontri in corso vengono annullati subito, sempre senza che nessuno perda. Il momento migliore resta la notte.

## Passo 7. Aprire ai giocatori (production)

1. `grep -rn "DA COMPLETARE" legale` non trova niente, e i testi li ha letti un avvocato.
2. In `config.js` i prezzi sono quelli decisi. **Quelli di oggi sono inventati**, e devono essere gli stessi dei negozi.
3. `npm run deploy`
4. Nel pannello di Cloudflare: *Workers & Pages*, `oath-of-the-ring`, *Settings*, *Domains & Routes*, aggiungi il tuo dominio.
5. Nel gioco, in `web/src/netcfg.js`: `SERVER` con l'indirizzo, nella forma `wss://IL-TUO-INDIRIZZO`, e `ACCOUNTS = true`, che accende account e
   negozio. Poi `node tools/make_sw.mjs`. Server e gioco della stessa versione, come spiegato sopra.
6. Una prova vera, con un telefono e pochi euro: compra, chiudi il gioco, riaprilo, ripristina, chiedi il rimborso al negozio, guarda che torni
   indietro. Finché non è stata fatta nessuno può dire che i pagamenti funzionano davvero.

**`JURISDICTION = "eu"` non si cambia più** dopo il primo giocatore. Dice a Cloudflare di tenere i profili nell'Unione Europea: cambiarlo vuol dire
cercarli in un altro posto e non trovarli.

## Cambiare i numeri senza pubblicare

Prezzi, offerte, eventi, avvisi, premi dei video, pubblicità, interruttori e numeri della carriera si cambiano con un testo, e in circa un minuto valgono per tutti.
Si scrive in un file, per esempio `live.json`:

```json
{
  "stop": { "shop": false, "ads": false, "online": false },
  "offers": [{ "id": "guanti-gennaio", "title": "Guantoni", "what": "gloves", "off": 20, "from": "2027-01-11T00:00Z", "to": "2027-01-18T00:00Z" }],
  "events": [{ "id": "settimana", "title": "Settimana del sacco", "words": "Dieci allenamenti entro domenica.", "count": "train", "n": 10, "coins": 500, "from": "2027-01-11T00:00Z", "to": "2027-01-18T00:00Z" }],
  "reward": { "coins": 150 },
  "career": { "gear": { "g_incudine": [8000, 160, 2] }, "off": ["offer"] }
}
```

`career` sono i numeri della carriera, con i nomi che hanno in `web/src/economy.js`: si scrivono solo quelli da cambiare, ognuno tra un quarto e quattro volte quello che c'è lì. `off` toglie per un po' dal
negozio della carriera un pezzo, una mossa o un pacchetto, oppure spegne `offer` (l'offerta della settimana), `session`, `video`, `double`, `boosts` o `rescue`. Che cosa vogliono dire è in
[ECONOMIA.md](../docs/ECONOMIA.md).

Si controlla su questo computer (se c'è un errore dice dov'è e non parte), e poi si manda:

```
LIVE=live.json npm start
npx wrangler kv namespace list
npx wrangler kv key put live --path live.json --namespace-id IL-CODICE-DELLA-LISTA --remote
```

- Quello che non scrivi resta com'è in `config.js`. Per tornare indietro: `npx wrangler kv key delete live --namespace-id ... --remote`.
- **Un solo valore sbagliato e il testo intero non vale**: il server va avanti con i numeri di `config.js` e lo scrive nei registri. Per questo si controlla prima.
  **Gli interruttori di `stop` fanno eccezione.** Da un testo sbagliato il server legge solo quelli scritti bene (`true` o `false`) e lascia gli altri com'erano: un errore
  in un prezzo non riaccende quello che avevi spento. Per riaccendere si scrive `false`, oppure un testo giusto senza `stop`.
  Il server si annota gli interruttori da solo in KV, alla chiave `live-stop`: così se li ricorda anche una copia che parte dopo. Quella chiave non si tocca a mano.
- `stop.shop` ferma ordini e acquisti nuovi con soldi veri, `stop.ads` pubblicità e video, `stop.online` chiude tutte le parti online del gioco: sfide, sedute,
  negozio. Quello che è già stato pagato arriva sempre e si può sempre portare in carriera, da «Privacy e dati», e chi vuole può sempre copiare o cancellare i suoi dati.
- Togliere il prezzo in euro a una cosa (`prices`), o toglierla con `off`, ferma le vendite nuove. Chi l'ha pagata prima la riceve e la ripristina lo stesso.
- Un prezzo in euro (`eur`, in centesimi) va cambiato **anche** nei due negozi: chi paga vede il prezzo del negozio.
- `min` dice la versione più vecchia dell'app che va ancora bene; `news` sono avvisi con `id`, `title`, `text` (al massimo 160 lettere) e, se serve, un `url` https; `cap` è il limite di spesa al mese
  in centesimi; `off` toglie dalla vendita; `till` è l'elenco di ciò che si vende in euro. L'elenco completo è in cima a `live.js`.

## Un giocatore ti scrive

Chi non ha più il gioco può chiederti una copia dei suoi dati o di cancellarli: la legge ti dà un mese. Ti manda il **codice cliente**, che è la prima
parte del codice del profilo, quella prima del punto.

Una volta sola, inventa una chiave tua di almeno 32 lettere e numeri, tienila in un gestore di password e dalla al server:

```
npx wrangler secret put OWNER_KEY --env=
```

Poi, quando serve (il comando chiede la chiave senza mostrarla):

```
read -s CHIAVE
curl -X POST https://IL-TUO-INDIRIZZO/o/export -H "Authorization: Bearer $CHIAVE" -d '{"who":"CODICE-CLIENTE"}'
curl -X POST https://IL-TUO-INDIRIZZO/o/erase  -H "Authorization: Bearer $CHIAVE" -d '{"who":"CODICE-CLIENTE"}'
```

Al posto del codice cliente va bene anche il codice lungo con i trattini che Apple e Google chiamano `appAccountToken` e `obfuscatedAccountId`.
Senza `OWNER_KEY` questi due indirizzi non esistono.

## Guardare che cosa succede

`npx wrangler tail --env=` mostra le righe mentre arrivano; nel pannello di Cloudflare restano per qualche giorno. Quelle da guardare:

| Riga | Che cosa vuol dire |
| --- | --- |
| `config` | manca qualcosa a un negozio, e quel negozio non vende |
| `live` | il testo dei numeri è sbagliato e non vale |
| `partial refund` | il negozio ha restituito solo una parte dei soldi: decidi tu che cosa fare |
| `unknown product` | qualcuno ha pagato un prodotto che qui non esiste: il codice nel negozio è diverso da quello della tabella |
| `not told` | un acquisto è stato consegnato ma Google non lo sa ancora: si riprova da solo ogni sei ore |
| `sweep` | il controllo ogni sei ore. `failed` maggiore di zero più volte di seguito: una chiave è scaduta o sbagliata. `there is more`: gli avvisi arretrati sono tanti, il resto si legge al giro dopo |
| `trust` | un video è stato pagato sulla parola del telefono, perché Google non ha confermato. Se sono tanti, l'indirizzo in AdMob è sbagliato |
| `quantity` | qualcuno ha comprato più pezzi in una volta sola: non è previsto, si rimborsa dal negozio |

## I limiti

Google risponde a circa 3.000 domande al minuto per tutta l'app. Perché uno sconosciuto non le consumi tutte, ogni profilo può far controllare 60
ricevute al minuto (`rate.asks` in `config.js`) e da ogni indirizzo di rete arrivano al massimo 30 richieste con ricevute al minuto (`PAPERS` in
`wrangler.toml`). Chi va oltre legge di riprovare tra poco, e non perde niente. Con IPv6 conta la prima metà dell'indirizzo, uguale per tutta la casa.
Se il gioco cresce, nella console di Google Cloud si chiede una quota più alta.

### Le stanze delle sfide

Il server si paga a secondi di veglia. Una stanza dove non si combatte dorme con le linee aperte. Ogni indirizzo di rete ha un «portiere» (`porter.js`) che conta le sue stanze:

| In `config.js`, `rate` | Che cosa vuol dire | Adesso |
| --- | --- | --- |
| `rooms.once` | stanze aperte insieme | 6 |
| `rooms.minute` | stanze create in un minuto | 6 |
| `rooms.day` | secondi al giorno (UTC) in cui possono tenere sveglio il server | 10.800, circa 35 incontri |
| `wrong` | codici inesistenti che si possono provare in un'ora | 45 |
| `gone` | lo stesso, per chi dice di avere già un posto in quella sfida: contati a parte, così gli errori degli altri non lo chiudono fuori | 15 |

Chi va oltre finisce l'incontro che sta facendo. Attenzione: molti telefoni sulla rete mobile, una scuola o un ufficio possono uscire dallo stesso indirizzo. Se qualcuno scrive che non
riesce a giocare, conta che cosa legge: «troppe sfide aperte» è `rooms.once`, «troppe richieste insieme» è `rooms.minute`, «abbastanza per oggi» è `rooms.day`, «troppi codici
sbagliati» è `wrong`. Si alza quel numero e si ricarica il server.

**Quello che questi limiti non fermano.** Ogni bussata conta come una richiesta, **anche quelle respinte**: succede prima che il server possa dire di no. Il piano gratuito ne ha 100.000 al giorno, e un computer solo, con il limite di 60 al minuto (`KNOCKS`),
può usarne 86.000 senza essere mai fermato, e oltre quel limite le respinte contano lo stesso. Contano anche i messaggi dentro una stanza, a quanto ci risulta venti per una richiesta: è un numero da ricontrollare nella pagina dei prezzi di Cloudflare. Finite quelle, il server si ferma fino al giorno dopo senza far pagare niente. Per i giocatori veri conviene il piano a pagamento, con un avviso di spesa nel pannello di Cloudflare
(*Notifications*, *Billing*). I codici sbagliati si contano nella memoria di ogni copia del server, quindi il limite vero può essere più alto. Chi ha molti indirizzi moltiplica tutto.

## I prodotti da creare nei due negozi

L'elenco è quello di `config.js`, `market.till`. «Consumabile» vuol dire che si può comprare più volte.

| Codice | Che cos'è | Prezzo (inventato) | Tipo |
| --- | --- | --- | --- |
| `gems_starter` | Starter, 100 gemme | 0,99 € | consumabile |
| `gems_fighter` | Fighter, 350 gemme | 2,99 € | consumabile |
| `gems_pro` | Pro, 650 gemme | 4,99 € | consumabile |
| `gems_champion` | Champion, 1.400 gemme | 9,99 € | consumabile |
| `gems_legend` | Legend, 3.000 gemme | 19,99 € | consumabile |
| `gems_ultimate` | Ultimate, 8.500 gemme | 49,99 € | consumabile |
| `coins_5` | 5.000 Monete per la carriera | 0,99 € | consumabile |
| `coins_15` | 15.000 Monete per la carriera | 2,99 € | consumabile |
| `coins_30` | 30.000 Monete per la carriera | 4,99 € | consumabile |
| `coins_75` | 75.000 Monete per la carriera | 9,99 € | consumabile |
| `coins_180` | 180.000 Monete per la carriera | 19,99 € | consumabile |
| `coins_500` | 500.000 Monete per la carriera | 49,99 € | consumabile |
| `noads` | Senza pubblicità | 4,99 € | non consumabile |
| `pk_casa` | Gente di casa | 5,99 € | non consumabile |
| `pk_pro` | Tre modi di vincere | 14,99 € | non consumabile |
| `pk_elite` | Prima serata | 24,99 € | non consumabile |
| `k_complete` | Kit Completo | 19,99 € | non consumabile |
| `wo_tempesta` | Tempesta | 4,99 € | non consumabile |
| `wo_corallo` | Corallo nero | 5,99 € | non consumabile |
| `wo_meridiana` | Meridiana | 7,99 € | non consumabile |
| `vulcano` | Vulcano | 6,99 € | non consumabile |
| `falco` | Falco | 9,99 € | non consumabile |
| `nessuno` | Nessuno | 14,99 € | non consumabile |
| `diamante` | Diamante | 19,99 € | non consumabile |

I sei `coins_…` danno Monete che si spendono solo in carriera: il nome nei negozi è quello scritto qui. Le altre cose del gioco si prendono con Monete, Coins o gemme, e nei negozi non ci sono.

## I file

| File | Che cosa fa |
| --- | --- |
| `worker.js`, `wrangler.toml` | il server su Cloudflare |
| `node.mjs`, `store.js`, `testbank.js` | il server su questo computer, e la banca finta. Non vengono pubblicati |
| `config.js`, `live.js` | i numeri, e quelli che si cambiano senza pubblicare |
| `api.js`, `turns.js`, `training.js`, `ledger.js`, `shop.js` | il profilo online |
| `pay.js`, `links.js` | come entra un pagamento, e di chi è |
| `apple.js`, `google.js`, `jws.js`, `banks.js` | i due negozi e le firme |
| `ssv.js` | i video confermati da Google |
| `doors.js` | gli indirizzi per i negozi, per AdMob e per te |
| `room.js`, `porter.js` | le sfide tra due telefoni, e quante ne può avere ogni indirizzo di rete |
| `legale/` | le pagine della legge |
