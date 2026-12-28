// The words of the career beyond its road: who goes up to the ring, and what the pages of the career say. Joined to T at the end of text.js. CAREER: blocks of their own, whose names nobody else has. MORE: words that go into blocks of
// text.js, one block at a time, or what is there already would be thrown away.
export const CAREER = {
  /** What is written when the two go up to the ring, one after the other. */
  ring: { mine: 'In quest’angolo', his: 'E nell’altro angolo', first: 'al suo primo incontro', rec: (w, ko) => (w === 1 ? '1 vittoria' : `${w} vittorie`) + (ko ? `, ${ko} per KO` : '') },
};
export const MORE = {
  options: { amb: 'Ambiente', ambHint: 'Pubblico, palestra, mare' },
  tech: { or: (l) => l.join(', oppure ') }, // the ways to learn a move, see waysTo() in specials.js
};
