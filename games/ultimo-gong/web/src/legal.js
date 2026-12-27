// The privacy policy and the terms, in one place: the game shows them from here, and tools/make_legal.mjs writes from here the two pages for the site and for the stores (legale/). Who publishes the game is in owner.js: what
// is not there yet is not written, and the page says so. They are a draft until a lawyer has read them: docs/COMMERCIALE.md, section 8.
import { OWNER } from './owner.js';

export const DATED = '27 dicembre 2026';
/** { id: { title, parts: [[heading, [paragraph, …]], …] } }. A paragraph that begins with '- ' is a point of a list. */
export const legal = (O = OWNER) => {
  const who = [O.name, O.address, O.email && `Scrivi a ${O.email}.`].filter(Boolean), us = who.length ? who : ['Questa è una versione di prova: chi pubblica il gioco non è ancora indicato qui. Una versione dei negozi lo dirà.'], ask = O.email ? ` scrivendo a ${O.email}` : ' scrivendo a chi pubblica il gioco';
  return {
    policy: { title: 'Informativa sulla privacy', parts: [
      ['In breve', ['Il gioco funziona anche senza rete e senza dare nessun dato: la carriera resta sul tuo dispositivo. Non chiediamo nome vero, email o telefono. Quello che esce dal dispositivo esce solo per le cose scritte qui sotto.']],
      ['Chi risponde dei dati', us],
      ['Che cosa resta sul dispositivo', ['La carriera, il nome del pugile, le impostazioni, la fascia di età che hai scelto e le tue risposte sulla privacy. Se il telefono fa una copia di sicurezza, la carriera può finire nella copia: la gestisce Apple o Google, non noi.']],
      ['Il profilo online', ['Nasce solo se apri le pagine online. È un codice a caso, senza nome e senza email. Con lui il server tiene allenamenti, Coins, gemme, oggetti, ordini e movimenti: servono per far funzionare il servizio che hai chiesto. Restano finché non cancelli il profilo.', 'L’indirizzo di rete con cui ti colleghi si guarda per il tempo che serve a fermare abusi e troppe richieste.', 'Se sfidi un amico, il nome che scrivi e il tuo pugile arrivano al suo telefono: il server li fa solo passare.']],
      ['Gli acquisti', ['Si paga con Apple o con Google: i dati della carta li vedono loro, non noi. A noi arriva la ricevuta, che teniamo insieme all’ordine perché la legge lo chiede e per darti quello che hai comprato.']],
      ['La pubblicità', ['C’è solo nelle app, dopo alcuni incontri, sotto qualche pagina e nei video che scegli tu. La porta Google AdMob, che può usare l’identificativo pubblicitario del telefono, l’indirizzo di rete e dati sul dispositivo. Prima di tutto ti chiede il permesso, e puoi cambiare idea da Impostazioni, Privacy e dati. Chi compra «Senza pubblicità» vede solo i video che sceglie.']],
      ['Le statistiche', ['Solo se dici di sì. Ci dicono quali pagine si aprono, come finiscono incontri e allenamenti e dove si ferma un acquisto. Passano da Google Analytics for Firebase. Non contengono il nome del tuo pugile, codici o il salvataggio. Le spegni quando vuoi da Impostazioni, Privacy e dati.']],
      ['Chi ha meno di 14 anni', ['Nelle app chiediamo la fascia di età una volta sola, e la risposta resta sul telefono. Sotto i 14 anni non ci sono pubblicità, statistiche né acquisti con soldi veri.']],
      ['Chi altro li riceve', ['- Cloudflare, dove sta il server.', '- Google, per la pubblicità, le statistiche e il negozio Google Play.', '- Apple, per l’App Store.', 'Alcuni di loro possono trattare i dati fuori dall’Unione Europea, con le garanzie previste dalla legge. Non vendiamo dati a nessuno.']],
      ['Che cosa puoi fare', ['- Avere una copia dei dati del profilo online, da Impostazioni, Privacy e dati.', '- Cancellare il profilo online dallo stesso posto. Gli ordini pagati si tengono, senza legame con il gioco, solo per il tempo che la legge chiede.', '- Cambiare le scelte su pubblicità e statistiche.', `- Chiedere accesso, correzione, limitazione o opposizione${ask}.`, '- Rivolgerti al Garante per la protezione dei dati personali (garanteprivacy.it).']],
    ] },
    terms: { title: 'Condizioni d’uso', parts: [
      ['Il gioco', ['Oath of the Ring è un gioco di boxe. Personaggi, luoghi e fatti sono inventati. La carriera si gioca e si finisce senza comprare niente.']],
      ['Chi lo pubblica', us],
      ['Gemme, Coins e oggetti', ['Sono cose del gioco: valgono solo qui, non sono denaro, non si cambiano in soldi e non si passano ad altri. Accanto a un prezzo in gemme c’è scritto quanto vale circa in euro. Non ci sono premi a caso a pagamento.', 'Quello che compri per il profilo online vale dove dice la sua scheda, e non ti dà vantaggi contro altre persone.']],
      ['Pagare', ['Compri da Apple o da Google, al prezzo che vedi prima di confermare. Le regole di pagamento e di rimborso sono quelle del tuo negozio. Se paghi e la rete cade, l’acquisto arriva appena il gioco si ricollega; «Ripristina gli acquisti» lo cerca di nuovo.', 'Chi ha meno di 18 anni compra solo con il permesso di un genitore.']],
      ['Ripensarci', ['Per 14 giorni puoi ripensarci. Se chiedi di avere subito un contenuto digitale, sai che così perdi questo diritto; le gemme e i Coins che non hai usato invece si possono restituire. Se arriva un rimborso, quello che avevi ricevuto torna indietro.']],
      ['Il profilo online', ['Il codice del profilo è come una chiave: chi lo ha entra. Tienilo da parte. Se cancelli il profilo, quello che c’era dentro non torna più.', 'Non si può barare, attaccare il server o usare il gioco per disturbare altri. Chi lo fa può perdere l’accesso alle parti online.']],
      ['Se qualcosa non va', ['Facciamo il possibile perché tutto funzioni, ma le parti online possono fermarsi per lavori o guasti. I diritti che la legge dà a chi compra restano sempre validi.', O.support ? `Per avere aiuto: ${O.support}` : O.email ? `Per avere aiuto scrivi a ${O.email}.` : ''].filter(Boolean)],
      ['Legge', ['Vale la legge italiana. Se vivi in un altro paese dell’Unione Europea restano anche i diritti che la tua legge ti garantisce.']],
    ] },
  };
};
