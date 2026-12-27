# Pubblicità e «Togli la pubblicità»

Pronta e **spenta**: nel gioco pubblicato non si vede niente e non viene caricato niente da fuori.

## Cosa fa quando sarà accesa

Le stesse regole valgono sul sito e nelle app.

- **Un annuncio breve dopo un incontro**, solo quando dal risultato si torna indietro. Mai prima di un incontro o di
  una rivincita, mai dopo una cintura, il titolo di campione, una zona nuova o la vittoria di una coppa, mai a metà di
  una coppa, mai durante un incontro, nella lezione o negli allenamenti, mai se si getta la spugna, mai dopo una sfida
  tra due telefoni.
- Non dopo i primi 2 incontri su quel dispositivo, non più di uno ogni 3 minuti, non più di 20 al giorno
  (`web/src/ads.js`: `FIRST`, `EVERY`, `DAY`). Il server può solo renderli più rari (`web/src/remote.js`).
- L'annuncio si prepara prima. Se non è pronto il gioco va avanti subito: nessuno aspetta davanti a uno schermo fermo.
  Mentre c'è, il gioco tace e non disegna; poi il suono torna.
- **Video facoltativi**, in tre posti: 120 Coins nella pagina Obiettivi, una seduta quando le sette sono finite, 120
  Coins alla fine di un allenamento online. In tutto 5 al giorno (`server/config.js`: `ads.reward`). Che cosa si prende
  e a quale condizione è scritto prima del tocco. Il premio lo decide e lo conta il server.
- **Una striscia in basso, solo nelle app**, solo con il telefono in verticale e solo su pagine ferme: pugili,
  quaderno, classifiche, comandi, crediti, inventario (`QUIET` in `web/src/ads.js`). Sparisce con un avviso aperto,
  con la tastiera, in orizzontale e in ogni altra pagina.
- **«Senza pubblicità» a 4,99 €**, una volta sola (`server/config.js`: `market.noads`). Solo in euro, non con Coins o
  gemme. Toglie annunci e striscia. Si rimborsa e si ritrova con «Ripristina gli acquisti» come gli altri ordini. I
  video facoltativi restano.
- Senza rete non compare nessun annuncio e il gioco va avanti come sempre; chi ha comprato non ne vede nemmeno prima
  che il profilo online sia caricato (il dispositivo se lo ricorda).

## Età e consenso, nelle app

Una volta sola, dopo il primo incontro o aprendo il negozio: l'età, poi la finestra di Google per il consenso, poi le
statistiche. Solo dopo parte la rete degli annunci. Sotto i 14 anni: niente pubblicità, niente statistiche, niente
acquisti con soldi veri. In Impostazioni la pagina **Privacy e dati** permette di cambiare idea, leggere l'informativa e
le condizioni, ripristinare gli acquisti, copiare i propri dati e cancellare il profilo online. Le parole di informativa
e condizioni stanno in `web/src/legal.js`; `node tools/make_legal.mjs` ne fa le pagine per il sito in `server/legale/`. Sono
una bozza: va riletta da un legale.

## Limiti da sapere

- **I video sul web non si possono controllare dal server**: la rete pubblicitaria non gli dice se il video è stato
  visto. Chi trucca il telefono potrebbe prendersi il premio senza guardare, fino al massimo del giorno. Nelle app c'è
  la verifica di Google dal server.
- L'adattatore per Google sul sito (Ad Placement API di AdSense) è scritto da quello che dice la documentazione e
  provato solo contro un sostituto: **mai con Google**. Quello per le app parla con il [ponte](PONTE.md) ed è provato
  contro un'app finta (`tests/host.mjs`): **mai con AdMob, mai su un telefono vero**.

## Per accenderla nelle app

Gli identificativi di AdMob non stanno nel gioco ma nelle due app. `node tools/ready.mjs` dice che cosa manca e dove
va messo, una riga per cosa.

## Per accenderla sul sito

1. Il server su internet e un sito che ammetta la vendita: GitHub Pages non la ammette, quindi lì il pacchetto da
   4,99 € non si può vendere (il gioco non lo propone).
2. Un account AdSense con il programma **H5 Games Ads**: si fa domanda, l'approvazione non è automatica.
3. Nello stesso account, il messaggio per il consenso in Europa (obbligatorio per gli annunci nello Spazio economico
   europeo, nel Regno Unito e in Svizzera), e una pagina con l'informativa sulla privacy.
4. Il numero dell'account (`ca-pub-…`) in `web/src/netcfg.js` (`ADS`), poi `node tools/make_sw.mjs` e pubblicazione.

IBAN e dati di pagamento si inseriscono solo sui siti dei servizi, mai nel gioco o nel codice.

## Per provarla sul proprio computer

`PAY=prova node server/node.mjs 8787`, poi il gioco servito da `localhost` con `?ads=prova&server=ws://127.0.0.1:8787`.
Gli annunci sono un cartello che lo dice e i pagamenti sono finti. Da un indirizzo pubblico il collegamento non
accende niente.

## Prove

`tests/ads.test.mjs` (quando compare, che il gioco va sempre avanti, gli adattatori contro un sostituto, il premio dei
video, l'acquisto con rimborso e ripristino, dove non si può comprare), `tests/privacy.test.mjs`, `tests/till.test.mjs`,
`tests/remote.test.mjs` e un percorso nel browser con l'app finta a 390×844, 844×390 e 320×568. Non provata su un
telefono vero.

## Fonti

- [Google: H5 Games Ads](https://adsense.google.com/start/h5-games-ads/)
- [Google: Ad Placement API](https://developers.google.com/ad-placement/apis/adbreak)
- [Google: consenso in Europa](https://support.google.com/adsense/answer/13554116)
- [Google: verifica dal server dei video premiati in AdMob](https://developers.google.com/admob/ios/ssv)
- [GitHub: limiti di Pages](https://docs.github.com/pages/getting-started-with-github-pages/github-pages-limits)

Lette attraverso un motore di ricerca: le pagine non erano apribili da dove è stato scritto il codice. Vanno
ricontrollate prima di accendere.
