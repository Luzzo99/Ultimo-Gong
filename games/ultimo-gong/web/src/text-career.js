// The words of the career beyond its road: who goes up to the ring, and what the pages of the career say. Joined to T at the end of text.js. CAREER: blocks of their own, whose names nobody else has. MORE: words that go into blocks of
// text.js, one block at a time, or what is there already would be thrown away.
export const CAREER = {
  /** The five divisions. coins and gems arrive already written (T.pt, T.gm). */
  division: {
    title: 'Divisioni', at: (n) => `Divisione ${n} di 5`, see: 'Vediamo', news: 'Divisioni',
    names: { // its name, what it is, and the name after "the champion"
      dilettanti: ['Dilettanti', 'Porto Cenere e i primi ring d’Italia. Nessuno ti conosce, e nessuno ti regala niente.', 'dei Dilettanti'],
      locale: ['Circuito locale', 'I tre più forti di casa e il giro d’Europa. Adesso il tuo nome sta sui manifesti.', 'del Circuito locale'],
      professionisti: ['Professionisti', 'Messico e Stati Uniti: borse più alte, colpi più pesanti, nessuna serata facile.', 'dei Professionisti'],
      contendenti: ['Contendenti', 'Medio Oriente, Asia e resto del mondo. Chi arriva in fondo può chiedere il titolo mondiale.', 'dei Contendenti'],
      campioni: ['Campioni', 'Il mondiale, le cinque categorie, le difese e le Leggende. Qui si resta o si scende.', 'dei Campioni'],
    },
    fights: (n, of) => `${n === 1 ? '1 incontro vinto' : `${n} incontri vinti`} su ${of}`, champ: 'Il campione', bossFight: (of) => `Il campione ${of}`, goals: 'Obiettivi', list: 'Incontri', taken: 'Preso', now: 'Sei qui',
    goal: {
      half: (of) => `Batti ${of} avversari`, dare: (of) => (of === 1 ? 'Vinci la sfida speciale' : `Vinci le ${of} sfide speciali`), cup: (of) => (of === 1 ? 'Vinci il torneo' : `Vinci i ${of} tornei`),
      boss: (nick) => `Batti il campione: ${nick}`, all: 'Batti tutti', legends: 'Batti le tre Leggende', season: 'Vinci una stagione',
    },
    need: 'Le stagioni si aprono con il titolo mondiale.', free: 'Le divisioni segnano la strada, non la chiudono: vai dove vuoi, i premi ti aspettano.',
    enter: { locale: 'Entri nel Circuito locale', professionisti: 'Entri tra i Professionisti', contendenti: 'Entri tra i Contendenti', campioni: 'Entri tra i Campioni' },
    prize: (goal, name) => `${name}: ${goal}`, many: (n) => `${n} obiettivi delle divisioni`,
    found: (coins, gems, moves) => `Ho rimesso in ordine le carte: la carriera adesso ha cinque divisioni, e quello che hai già vinto conta. In classifica sono entrati pugili nuovi. Ti ho già messo in borsa ${coins}${gems ? ` e ${gems}` : ''}.${moves.length ? ` Dai tornei arriva anche: ${moves.join(', ')}.` : ''}`,
  },
  /** His own page: what he is, what he can do, what he wears. open: the plate with his face on the home page. */
  me: {
    title: 'Profilo', open: (n) => `${n}. Apri il profilo`, cells: { w: 'vinti', l: 'persi', ko: 'per KO', share: 'vinti per KO', streak: 'record di fila', place: 'in classifica', belts: 'cinture', dares: 'sfide speciali' },
    stats: 'Le tue qualità', worn: 'Addosso', none: 'Quello che porti adesso non dà bonus.', moves: 'Le tue mosse', final: 'Mossa finale',
    look: ['Cambia aspetto', 'Volto, corpo, guardia'], bag: ['Inventario', (n) => (n === 1 ? '1 pezzo' : `${n} pezzi`)], tech: ['Mosse speciali', (n, of) => `${n} su ${of}, finali comprese`], life: ['Il tuo libro', 'Numeri, incontri, capitoli'],
  },
  /** The seven cups. */
  cups: { title: 'Tornei', tile: (n, of) => (n ? `Vinti: ${n} su ${of}` : 'Sette tornei, uno per zona'), won: 'vinti', all: 'I sette tornei', teaches: (m) => `Insegna: ${m}`, taught: (m) => `Ti ha insegnato: ${m}`, season: 'La stagione', say: 'Due incontri nella stessa sera: semifinale e finale.', again: 'L’hai già vinto: puoi rifarlo quando vuoi.', less: 'Un quarto della borsa' },
  /** What he owns to wear. */
  bag: { title: 'Inventario', n: (n) => (n === 1 ? '1 pezzo' : `${n} pezzi`), all: 'Tutto', sum: 'Bonus addosso', none: 'Nessun bonus addosso', wear: 'Indossa', off: 'Togli', on: 'Addosso', shop: 'Negozio', same: 'Come adesso', trade: (k, a, b) => `${k}: da ${a} a ${b}` },
  /** What each bonus does in the ring: engine() in stats.js and the rules in sim.js. Nothing that is not in there. */
  does: {
    power: 'Ogni colpo che entra fa più danno. In percentuale sulla forza di partenza', speed: 'Pugni e passi più svelti. In percentuale sulla velocità di partenza', hp: 'Punti di vita in più', stamina: 'Punti di fiato in più: tiri di più prima di stancarti', precision: 'Un colpo di striscio, o tirato da troppo lontano, perde meno forza', recovery: 'Il fiato torna più in fretta',
    dodge: 'Schivi più largo e con meno fiato, e hai un attimo in più per farlo al momento giusto', balance: 'Vacilli meno quando incassi e quando vai a vuoto', grit: 'La Grinta sale più in fretta', chin: 'È più difficile stordirti', guard: 'La guardia regge di più prima di aprirsi',
  },
  /** What the shop of the career says besides T.money.shop and T.menu.shopping. gems: where they come from when there is no video. */
  store: {
    then: 'Con questo addosso', from: (n) => `Divisione ${n}`, off: 'Non in vendita', soon: 'Cambia appena torni a giocare', later: 'Altri pezzi nelle prossime divisioni', onlyGems: 'Altri pezzi con le gemme', used: 'In uso', inUse: 'È quella che usi adesso', empty: 'Adesso qui non hai nessuna mossa', versus: (n) => `Invece di ${n}:`, same: (n) => `Fa finire l’incontro come ${n}: cambia solo il modo`,
    movesSay: 'Quello che compri è subito tuo e subito in uso. In «Mosse speciali» puoi sempre tornare a quella di prima.', packsSay: 'Più cose insieme, a meno. Quello che hai già non si paga di nuovo.', teach: (t, n) => (n ? `${t}, dalla divisione ${n}` : t),
    all: 'Hai già tutto', have: 'Ce l’hai', miss: (n) => (n === 1 ? 'Te ne manca 1' : `Te ne mancano ${n}`), n: (n, moves) => `${n} ${moves ? 'mosse' : 'pezzi'}`, set: 'Con tutto addosso', ways: 'Ognuna va al posto della mossa che usi adesso', ask: (l) => `Dentro: ${l}.`, earn: 'Come si guadagnano', gems: 'Arrivano con titoli, missioni e traguardi.', sessions: 'Hai già tutte le sedute che si possono tenere', moved: 'Il prezzo è cambiato: guarda di nuovo.',
  },
  /** The page of the rewards, what a fight says of it, and the prize that a video pays again. */
  prizes: {
    title: 'Ricompense', open: (t, n, asked) => `${t}. ${n > 1 ? `Ricompense pronte: ${n}` : n ? 'Ricompensa pronta' : asked ? 'Conferma la data' : 'Apri le ricompense'}`, some: (n) => (n === 1 ? 'una pronta' : `${n} pronte`), toTake: (n) => (n ? 'Da prendere' : 'Niente da prendere'), wait: 'Missioni e traguardi pronti non si perdono.', ready: 'Pronte', today: 'Oggi', video: 'Video facoltativi', take: 'Prendi', every: 'Prendi tutto', watch: 'Guarda', taken: 'Preso',
    others: (n) => (n === 1 ? 'Un altro traguardo' : `Altri ${n} traguardi`), yours: 'La tua divisione', next: 'Prossimi premi', none: 'Per oggi hai preso tutto.', play: 'Combatti e allenati: si riempiono da sole.', of: (n, of) => `${n}\u00a0su\u00a0${of}`, stars: (n) => (n === 1 ? 'Manca una stella in palestra' : `Mancano ${n} stelle in palestra`), mark: (n) => (n === 1 ? 'Ricompensa pronta' : 'Ricompense pronte'), date: 'Conferma la data', dateAt: 'Prima conferma la data, in «Ricompense»', one: (t) => `Ricompensa pronta: ${t}`, many: (n) => `${n} ricompense pronte`, twice: 'Guarda un video', more: (t) => `altre ${t}`,
  },
  /** What is written when the two go up to the ring, one after the other. */
  ring: { mine: 'In quest’angolo', his: 'E nell’altro angolo', first: 'al suo primo incontro', rec: (w, ko) => (w === 1 ? '1 vittoria' : `${w} vittorie`) + (ko ? `, ${ko} per KO` : '') },
};
export const MORE = {
  options: { amb: 'Ambiente', ambHint: 'Pubblico, palestra, mare' },
  /** or: the ways to learn a move, see waysTo() in specials.js; learn, learnt: before and after them. nums, fx: its numbers, and what it does besides the damage. */
  tech: {
    title: 'Mosse speciali', or: (l) => l.join(', oppure '), known: 'Dal primo giorno', learn: (l) => `Si impara ${l}`, learnt: (l) => `Imparata ${l}`, way: { beat: (n) => `battendo ${n}`, win: (p) => `vincendo: ${p}`, buy: (t) => `in negozio, per ${t}` }, nums: { dmg: 'Danno', st: 'Fiato speso', cost: 'Grinta', rec: 'In guardia dopo' }, sec: (n) => `${n} s`, blows: (n) => `${n} colpi`,
    fx: { daze: 'Stordisce', stun: 'Ferma per un attimo', shove: 'Spinge via', guard: 'Consuma la guardia', open: 'Lo lascia scoperto', breath: 'Toglie il respiro' },
    /** What the colours of the signs mean (TINT in signs.js), in one line; of: puts a word in its colour. */
    tint: (of) => `Il colore del segno dice che cosa fa il colpo: ${of('daze', 'viola')} stordisce, ${of('shove', 'bianco')} spinge via, ${of('guard', 'verde chiaro')} consuma la guardia, ${of('open', 'rosa')} lo lascia scoperto, ${of('breath', 'turchese')} toglie il respiro, ${of('end', 'oro')} è la mossa finale.`,
  },
  pupil: { body: 'Allenamento fisico' }, // run, rope and circuit, on the wall of the gym
  result: { rose: 'Rialzate' }, // how many times he has stood up again after the count, when he has
};
