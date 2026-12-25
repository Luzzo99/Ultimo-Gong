# Pubblicità e «Togli la pubblicità»

Pronta e **spenta**: nel gioco pubblicato non si vede niente e non viene caricato niente da fuori.

## Cosa fa quando sarà accesa

- **Un annuncio breve dopo un incontro**, quando si lascia la schermata del risultato (anche prima della rivincita).
  Mai durante l'incontro, mai nella lezione o negli allenamenti, mai se si getta la spugna, mai dopo una sfida tra
  due telefoni.
- Non dopo i primi 2 incontri su quel dispositivo, e non più di uno ogni 3 minuti (`web/src/ads.js`: `FIRST`,
  `EVERY`).
- **Video facoltativi per avere Coins**, nella pagina Obiettivi della Vetrina: 120 Coins, fino a 5 al giorno
  (`server/config.js`: `ads.reward`). Il premio lo decide e lo conta il server.
- **«Senza pubblicità» a 4,99 €**, una volta sola (`server/config.js`: `market.noads`). Solo in euro, non con Coins o
  gemme. Si rimborsa e si ritrova con «Ripristina gli acquisti» come gli altri ordini. I video facoltativi restano.
- Senza rete non compare nessun annuncio e il gioco va avanti come sempre; chi ha comprato non ne vede nemmeno prima
  che il profilo online sia caricato (il dispositivo se lo ricorda).

## Limiti da sapere

- **I video sul web non si possono controllare dal server**: la rete pubblicitaria non gli dice se il video è stato
  visto. Chi trucca il telefono potrebbe prendersi il premio senza guardare, fino al massimo del giorno (600 Coins).
  Con AdMob nell'app per iPhone esiste la verifica dal server: è da aggiungere quando ci sarà l'app.
- L'adattatore per Google (Ad Placement API di AdSense) è scritto da quello che dice la documentazione e provato solo
  contro un sostituto: **mai con Google**.
- Per l'app per iPhone serve un'altra integrazione (AdMob e l'acquisto di Apple): non è fatta.

## Per accenderla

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

`tests/ads.test.mjs` (quando compare, che il gioco va sempre avanti, l'adattatore di Google contro un sostituto, il
premio dei video, l'acquisto con rimborso e ripristino, dove non si può comprare) e un percorso nel browser a 390×844
e 844×390. Non provata su un telefono vero.

## Fonti

- [Google: H5 Games Ads](https://adsense.google.com/start/h5-games-ads/)
- [Google: Ad Placement API](https://developers.google.com/ad-placement/apis/adbreak)
- [Google: consenso in Europa](https://support.google.com/adsense/answer/13554116)
- [Google: verifica dal server dei video premiati in AdMob](https://developers.google.com/admob/ios/ssv)
- [GitHub: limiti di Pages](https://docs.github.com/pages/getting-started-with-github-pages/github-pages-limits)

Lette attraverso un motore di ricerca: le pagine non erano apribili da dove è stato scritto il codice. Vanno
ricontrollate prima di accendere.
