// Who publishes the game, for the pages that have to say it: only public facts, and only here. All empty for now: what is empty is never written in the game, and `node tools/ready.mjs` says what is still missing for the stores.
// No key, no account and no advertising id goes in here: those are in the apps and on the server. After every change: node tools/make_legal.mjs, that writes them on the pages of the law too (server/legale/).
export const OWNER = {
  name: '', // the person or the company, as the stores show it
  email: '', // for questions about data and purchases
  address: '', // the postal address: the stores show it to whoever buys in Europe
  phone: '', // the stores show it too
  vat: '', // the number for the taxes: 'P. IVA …' or 'C.F. …'
  site: '', // where the game can be played in a browser, https://…/: the links to challenge a friend open this
  policy: '', // where the privacy policy can be read: https://, the address of the server, /privacy
  terms: '', // where the terms can be read: the same address, /termini
  support: '', // where to ask for help: the same address, /supporto
  published: '', // the day the pages of the law are put online: '2027-01-31'
  answer: '', // days within which whoever writes is answered: '5'
  notice: '', // days between saying that the online parts close for good and closing them: '60'
  stats: '', // months that the statistics are kept, as chosen in Google Analytics: '2' or '14'
  books: '', // years that the papers of the sales are kept: the accountant knows
  checked: '', // 'yes' when a lawyer has read the pages: the line that calls them a draft goes away
};
