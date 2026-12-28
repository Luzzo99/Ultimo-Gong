// The words of the economy of the career. Joined to T at the end of text.js: Object.assign(T.perks, MONEY.perks); Object.assign(T, { pt: MONEY.pt, gm: MONEY.gm, rarity: MONEY.rarity, money: MONEY.money }).
const dots = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), many = (n, one, more) => (n === 1 ? one : more);
const lack = (n) => many(n, 'Ti manca', 'Ti mancano'), pt = (n) => `${dots(n)}\u00a0${many(n, 'Moneta', 'Monete')}`, gm = (n) => `${dots(n)}\u00a0${many(n, 'gemma', 'gemme')}`, both = (o) => [o.coins ? pt(o.coins) : '', o.gems ? gm(o.gems) : ''].filter(Boolean).join(' e ');
export const MONEY = {
  pt, gm, rarity: { comune: 'Comune', raro: 'Raro', epico: 'Epico', leggendario: 'Leggendario' }, perks: { precision: 'Precisione', recovery: 'Recupero', dodge: 'Schivata', balance: 'Equilibrio' },
  money: {
    both, coins: 'Monete', gems: 'Gemme', what: { coins: 'Si guadagnano giocando: incontri, tornei, missioni, palestra.', gems: 'Arrivano con titoli, missioni, traguardi e video facoltativi.' }, less: (d) => `−${d}%`,
    full: 'Qui i progressi non si possono salvare: restano finché il gioco è aperto.',
    tasks: {
      in: () => 'Accesso di oggi', shut: { play: 'Si apre con un incontro o un allenamento', date: 'La data di questo telefono è molto più avanti di quanto ci aspettavamo: è giusta?' }, yes: 'Sì, è giusta', step: (i) => `${i + 1} di 7. Quando torni, il giro riprende da dove eri.`,
      fights: (n) => `Combatti ${n} incontri`, wins: (n) => many(n, 'Vinci un incontro', `Vinci ${n} incontri`), ko: (n) => many(n, 'Vinci prima del limite', `Vinci ${n} volte prima del limite`), dodged: (n) => `Schiva ${n} colpi`, parried: (n) => `Devia ${n} colpi`, combos: (n) => `Chiudi ${n} combinazioni`, landed: (n) => `Metti a segno ${n} colpi`,
      train: (n) => `Completa ${n} allenamenti`, stars: (n) => `Prendi ${n} stelle in palestra`, days: (n) => `Gioca in ${n} giorni diversi`, double: () => 'Il premio dell’ultimo incontro, un’altra volta', video: () => 'Guarda un video facoltativo',
    },
    feats: {
      primo: ['Il primo suono', 'Vinci il tuo primo incontro'], dieci: ['Mani alzate', 'Vinci 10 incontri'], venticinque: ['Uno di quartiere', 'Vinci 25 incontri'], cinquanta: ['Mestiere', 'Vinci 50 incontri'], cento: ['Cento volte', 'Vinci 100 incontri'], ko5: ['Luci spente', 'Vinci 5 volte prima del limite'], ko25: ['Mano pesante', 'Vinci 25 volte prima del limite'], ko50: ['Notte lunga', 'Vinci 50 volte prima del limite'],
      fila5: ['In fila', 'Vinci 5 incontri di seguito'], fila10: ['Senza inciampi', 'Vinci 10 incontri di seguito'], coppa: ['La prima coppa', 'Vinci un torneo'], coppe: ['Vetrina piena', 'Vinci tutti e 7 i tornei'], cintura: ['Cuoio e ottone', 'Vinci la prima cintura'], cinture: ['Non bastano i ganci', 'Vinci 5 cinture'], sfida: ['Regola strana', 'Vinci una sfida'], sfide: ['A modo loro', 'Vinci tutte e 7 le sfide'],
      stelle20: ['Gesso sulle mani', 'Prendi 20 stelle in palestra'], stelle80: ['La chiave della palestra', 'Prendi 80 stelle in palestra'], stelle150: ['Ada sorride', 'Prendi 150 stelle in palestra'], valore: ['Settanta', 'Porta il tuo pugile a valore 70'], mosse8: ['Repertorio', 'Impara 8 mosse speciali in carriera'], mosse17: ['Il quaderno intero', 'Impara tutte e 17 le mosse speciali in carriera'], completo: ['Tutto intonato', 'Prendi un completo intero'], stagione: ['Ancora una volta', 'Vinci una stagione'], ultimo: ['L’ultimo gong', 'Vinci l’ultimo incontro della Leggenda'],
    },
    page: { week: 'Questa settimana', feats: 'Traguardi', taken: 'Presi', moves: 'Movimenti', kept: (o) => `Premi dei giorni scorsi: ${both(o)}`, got: (o) => `Preso: ${both(o)}`, wait: (d) => `La data di questo telefono è più indietro dell’ultima volta. I premi del giorno tornano il ${d}.`, clock: 'La data di questo telefono non è giusta: i premi del giorno aspettano che torni a posto.', left: (n) => many(n, 'Oggi ne resta uno', `Oggi ne restano ${n}`), missed: 'Il video non è arrivato alla fine: niente premio.', gone: 'Il video non è partito. Riprova tra poco.' },
    log: { fight: 'Borse', title: 'Trofei', division: 'Divisioni', gym: 'Palestra', access: 'Accessi', mission: 'Missioni', feat: 'Traguardi', double: 'Premio doppio', video: 'Video', account: 'Dal profilo online', shop: 'Negozio', session: 'Sedute', boost: 'Potenziamenti', rescue: 'Rialzata', other: 'Altro' },
    shelves: { gear: 'Attrezzatura', moves: 'Mosse', packs: 'Pacchetti', bank: 'Monete e gemme' },
    shop: {
      offer: 'Offerta della settimana', until: 'Fino a domenica', was: (t) => `invece di ${t}`, bare: 'Togli', take: (t) => `Compra, ${t}`, or: 'oppure', ask: (n, t) => `Prendi ${n} per ${t}?`, yes: 'Sì', no: 'Non ora', got: (n) => `Hai preso ${n}`, inside: 'Dentro ci sono', rest: 'Paghi solo quello che ti manca.', sum: 'Tutto insieme', most: 'al massimo', now: 'Adesso', then: 'Con questo',
      div: (n) => `Si compra dalla divisione ${n}`, off: 'Per ora non si vende', short: (n) => `${lack(n)} ${pt(n)}`, shortGems: (n) => `${lack(n)} ${gm(n)}`, free: (how) => `Si impara anche gratis: ${how}`, only: 'Non si impara in carriera: solo qui.', known: 'La sai già', gift: 'Si vince, non si compra',
      session: 'Una seduta in più', sessionSay: (n) => `Oggi ancora ${n}. Mai oltre 12.`, full: 'Per oggi basta così', bank: ['Pacchetti con soldi veri', 'Monete e gemme, da portare qui'], none: 'Qui per ora non c’è niente da comprare.',
    },
    packs: { p_ottone: 'Completo Ottone', p_maestrale: 'Completo Maestrale', p_incudine: 'Completo Incudine', p_bora: 'Completo Bora', p_rintocco: 'Completo Ultimo rintocco', p_scuola: 'Tre mosse di mestiere', p_maestri: 'Le cinque da maestro' },
    /** What was bought and waits in the profile online, on its way here. */
    carry: {
      title: 'Da portare in carriera', name: 'Monete per la carriera', say: (o) => `Hai comprato ${both(o)} e non le hai ancora usate.`, take: (t) => `Porta ${t}`, ask: (t) => `Porti ${t} in carriera?`, go: 'Porta in carriera', later: 'Più tardi', leave: 'Lascia nel profilo online', there: 'Da portare', here: 'In carriera adesso', then: 'In carriera dopo',
      warn: 'Passano alla carriera di questo telefono. Non tornano indietro e contano come usate: dopo non si possono più restituire.', did: (o) => `In carriera: +${both(o)}`, lost: 'Il server non ha risposto. Riprova: se erano già partite arrivano lo stesso, una volta sola.', much: 'Quello che c’era da portare è cambiato: guarda di nuovo.', no: 'Qui i progressi non si possono salvare: per questo quello che hai comprato resta nel profilo online.',
      stay: 'Ferme per un rimborso', kept: (n) => `Un rimborso ha lasciato i Coins sotto zero di ${dots(n)}. Altrettante Monete restano nel profilo online finché non li recuperi.`,
    },
    again: { ask: 'Ricominci da capo?', say: (online) => `Ripartono da zero incontri, palestra, divisioni, Monete e pezzi comprati con le Monete. Restano le gemme${online ? ', quello che hai comprato con le gemme e le Monete arrivate dal profilo online che non hai ancora speso' : ' e quello che hai comprato con le gemme'}.` },
  },
};
