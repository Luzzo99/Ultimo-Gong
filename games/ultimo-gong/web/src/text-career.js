// The words of the career beyond its road: who goes up to the ring, and what the pages of the career say. Joined to T at the end of text.js. CAREER: blocks of their own, whose names nobody else has. MORE: words that go into blocks of
// text.js, one block at a time, or what is there already would be thrown away.
export const CAREER = {
  /** The five divisions. coins and gems arrive already written (T.pt, T.gm). */
  division: {
    title: 'Divisioni', at: (n) => `Divisione ${n} di 5`, see: 'Vediamo',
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
    found: (coins, gems, moves) => `Ho rimesso in ordine le carte: la carriera adesso ha cinque divisioni, e quello che hai già vinto conta. Ti spettano ${coins}${gems ? ` e ${gems}` : ''}.${moves.length ? ` Dai tornei arriva anche: ${moves.join(', ')}.` : ''}`,
  },
  /** What is written when the two go up to the ring, one after the other. */
  ring: { mine: 'In quest’angolo', his: 'E nell’altro angolo', first: 'al suo primo incontro', rec: (w, ko) => (w === 1 ? '1 vittoria' : `${w} vittorie`) + (ko ? `, ${ko} per KO` : '') },
};
export const MORE = {
  options: { amb: 'Ambiente', ambHint: 'Pubblico, palestra, mare' },
  tech: { or: (l) => l.join(', oppure ') }, // the ways to learn a move, see waysTo() in specials.js
};
