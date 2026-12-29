// The words of what can happen in a fight of the career. Joined to T at the end of text.js: Object.assign(T, RING); no key of today has these names.
import { ADREN, GIVES } from './boosts.js';
const pc = (x) => Math.round(x * 100), extra = pc(ADREN.power - 1);
export const RING = {
  aid: {
    title: 'Potenziamenti', left: (n) => (n > 1 ? `Ancora ${n} in questo incontro` : n ? 'Ancora uno in questo incontro' : 'Finiti per questo incontro'), again: 'Tocca ancora',
    names: { vita: 'Vita', fiato: 'Fiato', grinta: 'Grinta', adrenalina: 'Adrenalina' }, icons: { vita: 'heart', fiato: 'lungs', grinta: 'grit', adrenalina: 'pulse' },
    does: { vita: `+${pc(GIVES.vita)}%`, fiato: `+${pc(GIVES.fiato)}%`, grinta: `+${GIVES.grinta}`, adrenalina: `+${extra}%, ${ADREN.t} s` },
    long: { vita: `Riprendi il ${pc(GIVES.vita)}% della vita`, fiato: `Riprendi il ${pc(GIVES.fiato)}% del fiato`, grinta: `${GIVES.grinta} punti di Grinta`, adrenalina: `I colpi che entrano fanno il ${extra}% di danno in più per ${ADREN.t} secondi` }, // on the guard it does nothing
    got: { vita: 'Vita ripresa', fiato: 'Fiato ripreso', grinta: 'Grinta su', adrenalina: 'Adrenalina!' },
    why: { used: 'Già usata', most: 'Bastano così', full: 'Non serve ora', coins: 'Poche Monete', now: 'Non adesso', never: 'Non qui' },
  },
  kept: {
    line: (phase, round) => `Riprendi: ${phase === 'lost' ? 'sei al tappeto' : phase === 'break' ? `dopo la ripresa ${round}` : `ripresa ${round}`}`, foe: (nick) => `Contro ${nick}`,
    waits: (phase, round, nick) => (phase === 'lost' ? `Sei al tappeto con ${nick}, alla ripresa ${round}. L’incontro ti aspetta così.` : phase === 'break' ? `Sei all’angolo dopo la ripresa ${round}. ${nick} ti aspetta.` : `L’incontro con ${nick} è fermo alla ripresa ${round}. Ti aspetta così com’è.`),
    ask: (nick) => `Hai un incontro a metà con ${nick}. Se rinunci conta come sconfitta.`, go: 'Riprendi', drop: 'Rinuncia', later: 'Non ora',
    gone: (back = '') => `Il gioco è cambiato e quell’incontro non si può riprendere. Non conta.${back ? ` Hai di nuovo ${back}.` : ''}`,
  },
  ko: {
    title: 'Sei al tappeto', how: (nick, round) => `${nick} ti ha messo giù alla ripresa ${round}`, say: (left, have) => `Puoi rialzarti una volta sola in questo incontro, con il ${left}% di vita.${have ? ` Hai\u00a0${have === 1 ? 'una\u00a0gemma' : `${have}\u00a0gemme`}.` : ''}`,
    video: 'Rialzati con un video', gems: (n) => `Rialzati con ${n === 1 ? 'una gemma' : `${n} gemme`}`, end: 'Finisce qui', later: 'Esci per ora',
    none: { seek: () => 'Adesso non c’è un video pronto: se arriva, il pulsante compare qui.', gems: (need, have, worth) => `Per rialzarti adesso ${need === 1 ? 'serve una\u00a0gemma' : `servono ${need}\u00a0gemme`}${worth ? ` (${worth.replace(' ', '\u00a0')})` : ''}: ${have ? `ne\u00a0hai\u00a0${have === 1 ? 'una' : have}` : 'non ne\u00a0hai'}.`, off: () => 'Per ora non ci si può rialzare.' },
    waits: 'Se esci, l’incontro ti aspetta così com’è.',
  },
};
