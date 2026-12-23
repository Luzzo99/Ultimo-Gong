// Career data: opponents, their numbers, how they think and what they say.
// Attack scripts: L R straight, HL HR hook, UL UR uppercut, BL BR body (L/R = that boxer's
// own glove). "~" in front = feint. "wN" = wait N ms. "*" after = heavier version.
// Times in milliseconds: `tell` is how long you can see a punch coming.
// size: 1 = 1.80 m (the same as the model: a test compares them). feet: legs and defence, see brain.js. pace and mass 1 = average,
// turn in degrees a second, lag = seconds before he notices that you moved, commit = seconds before contact when his
// punch cannot follow you any more (longer = easier to dodge).

import { RIVALS } from './rivals.js';
import { CHALLENGERS } from './challengers.js';
import { TRAITS } from './traits.js';

export { RIVALS, CHALLENGERS };
export const CIRCUITS = [
  { id: 'porto', name: 'Porto Vecchio', place: 'Capannone 9, molo di levante', arena: 'porto', need: 0 },
  { id: 'mercato', name: 'Mercato Coperto', place: 'Dopo la chiusura, tra i banchi', arena: 'mercato', need: 3 },
  { id: 'teatro', name: 'Teatro Imperiale', place: 'Notte del titolo', arena: 'teatro', need: 6 },
];

export const FOES = [
  {
    id: 'bullone', first: 'Tonino', nick: 'Bullone', last: 'Ferri', circuit: 0, from: 'Officina Ferri, banchina sud', record: '9-11', purse: 300,
    hp: 165, power: 1.00, speed: 0.86, chin: 0.9, stamina: 90, tell: 800, gap: [1100, 2000], heart: 0.45, poise: 9, nerve: 6, rounds: 3,
    size: 0.970, feet: { pace: 0.80, mass: 1.10, turn: 150, lag: 0.20, commit: 0.36, range: 1.50, press: 0.55, circ: 0.15, out: 0.05, moves: { slip: 1 } },
    guard: { hi: 0.40, lo: 0.12, react: 0.20, slip: 0.02, adapt: 0.05, counter: 0.05 },
    seqs: [[4, 'R'], [3, 'L'], [3, 'HR'], [2, 'L R'], [1, 'BL w200 HR']],
    sig: { name: 'La Chiave Inglese', tip: 'Gancio largo che sfonda la guardia: schiva dal lato opposto al guantone, e rispondi subito.', script: 'w300 HR*', tell: 1150, pierce: true, dmg: 2.1, open: 1500 },
    bio: 'Aggiusta motori dal lunedì al venerdì e mascelle il sabato. Lento, ma quando arriva si sente.',
    lines: { pre: 'Ti smonto e poi vedo se avanza qualche pezzo.', win: 'Garanzia scaduta, ragazzino.', lose: 'Eh… mi sa che mi hai svitato qualcosa.' },
    ada: 'Carica ogni pugno come se dovesse stringere un dado. Guarda la spalla, schiva, e poi entra tu.',
  },
  {
    id: 'metronomo', first: 'Samir', nick: 'Metronomo', last: 'Haddad', circuit: 0, from: 'Conservatorio, terzo banco', record: '14-6', purse: 450,
    hp: 215, power: 0.98, speed: 1.0, chin: 0.95, stamina: 115, tell: 640, gap: [750, 750], beat: 0.75, heart: 0.5, poise: 9, nerve: 5, rounds: 3,
    size: 1.067, feet: { pace: 0.95, mass: 0.95, turn: 200, lag: 0.16, commit: 0.34, range: 1.58, press: 0.30, circ: 0.50, out: 0.25, moves: { slip: 2, sway: 2 } },
    guard: { hi: 0.50, lo: 0.14, react: 0.28, slip: 0.10, adapt: 0.06, counter: 0.08 },
    seqs: [[4, 'L'], [4, 'L L'], [3, 'L L R'], [2, 'L R'], [1, 'L L BL']],
    sig: { name: 'Cinque Quarti', tip: 'Quattro colpi a tempo e il quinto in ritardo. Non anticipare l’ultimo.', script: 'L L L R w420 HL*', tell: 620, flow: 0.72, dmg: 1.15, open: 1200 },
    bio: 'Batterista di giorno. Combatte a 80 battiti al minuto e non sbaglia mai un colpo di grancassa.',
    lines: { pre: 'Uno, due, tre, quattro. Tu cadi sul cinque.', win: 'A tempo. Come sempre.', lose: 'Hai suonato in controtempo. Bello.' },
    ada: 'Ascolta il ritmo: jab, jab, jab. Quando lo senti tuo, schiva a tempo e rispondi in levare.',
  },
  {
    id: 'gru', first: 'Bruno', nick: 'La Gru', last: 'Mastrangeli', circuit: 0, boss: true, from: 'Gru 4, molo di levante', record: '22-3', purse: 900,
    hp: 310, power: 1.80, speed: 0.88, chin: 1.25, stamina: 110, tell: 720, gap: [900, 1700], heart: 0.7, poise: 15, nerve: 6, rounds: 5,
    size: 1.130, feet: { pace: 0.74, mass: 1.50, turn: 135, lag: 0.22, commit: 0.34, range: 1.56, press: 0.70, circ: 0.10, out: 0, moves: { sway: 1 } },
    guard: { hi: 0.50, lo: 0.16, react: 0.28, slip: 0, adapt: 0.05, counter: 0.12 },
    seqs: [[3, 'R'], [3, 'HL'], [3, 'L R'], [2, 'BL BR'], [2, 'UR'], [2, 'L HR']],
    sig: { name: 'Sollevamento', tip: 'Montante a due tempi: spacca la guardia. Schiva di lato il secondo, poi colpisci.', script: 'BR w260 UL*', tell: 760, pierce: true, dmg: 1.9, open: 1500 },
    bio: 'Due metri e tre. Solleva container per lavoro e avversari per passione. Campione del Porto da sei anni.',
    lines: { pre: 'Ti metto giù piano. Dall’alto.', win: 'Carico consegnato.', lose: 'Troppo… peso… per oggi.' },
    ada: 'Non fare a chi picchia più forte. Lavora al corpo: anche una gru si ferma, se le togli la benzina.',
  },
  {
    id: 'volpe', first: 'Dario', nick: 'Volpe', last: 'Zanin', circuit: 1, from: 'Banco 12, frutta e verdura', record: '18-5', purse: 1100,
    hp: 265, power: 1.50, speed: 1.12, chin: 0.95, stamina: 120, tell: 540, gap: [650, 1500], heart: 0.6, poise: 10, nerve: 5, rounds: 3,
    size: 0.982, feet: { pace: 1.12, mass: 0.88, turn: 235, lag: 0.12, commit: 0.31, range: 1.62, press: 0.15, circ: 0.85, out: 0.55, moves: { slip: 3, side: 2, sway: 1, pivot: 1 } },
    guard: { hi: 0.50, lo: 0.20, react: 0.36, slip: 0.22, adapt: 0.08, counter: 0.22 },
    seqs: [[3, '~R w120 L'], [3, 'L R'], [3, '~HL w140 HR'], [2, 'L HL'], [2, '~L w100 BR'], [1, 'UR']],
    sig: { name: 'Finta e Morso', tip: 'Due finte, poi il gancio vero. Muoviti solo quando il guantone si accende.', script: '~R w160 ~HL w200 HR*', tell: 520, dmg: 1.8, open: 1200 },
    bio: 'Vende pesche e bugie. Metà dei suoi pugni non esiste; l’altra metà fa male.',
    lines: { pre: 'Occhio a destra. No, l’altra destra.', win: 'Tre euro al chilo, la furbizia.', lose: 'Questa… non l’avevo vista arrivare.' },
    ada: 'Le finte non brillano. Se il guantone non si accende, resta fermo e fallo sentire stupido.',
  },
  {
    id: 'tamburo', first: 'Kofi', nick: 'Tamburo', last: 'Mensah', circuit: 1, from: 'Scarico pesce, ore 4', record: '20-4', purse: 1300,
    hp: 250, power: 1.36, speed: 1.08, chin: 1.05, stamina: 145, tell: 500, gap: [600, 1300], heart: 0.7, poise: 12, nerve: 5, rounds: 3,
    size: 0.979, feet: { pace: 1.08, mass: 0.96, turn: 215, lag: 0.13, commit: 0.31, range: 1.38, press: 0.90, circ: 0.30, out: 0.05, moves: { slip: 4, side: 2 } },
    guard: { hi: 0.42, lo: 0.34, react: 0.34, slip: 0.08, adapt: 0.07, counter: 0.15 },
    seqs: [[4, 'BL BR'], [3, 'BL HR'], [3, 'L BR'], [2, 'BR BL UR'], [2, 'L R'], [1, 'HL HR']],
    sig: { name: 'Rullata', tip: 'Raffica al corpo: guardia bassa. Poi schiva di lato il montante finale.', script: 'BL BR BL BR BL w240 UR*', tell: 480, flow: 0.46, dmg: 1.0, open: 1300 },
    bio: 'Suona le costole. Non ti mette giù con un colpo: ti finisce il fiato, poi ti saluta.',
    lines: { pre: 'Senti che bel ritmo. È il tuo respiro che finisce.', win: 'Applausi al pubblico.', lose: 'Mi hai tolto… il tempo.' },
    ada: 'Al corpo la testa non basta: guardia bassa, o un passo di lato. Quando rallenta, punisci in alto.',
  },
  {
    id: 'cemento', first: 'Ivo', nick: 'Cemento', last: 'Radman', circuit: 1, boss: true, from: 'Cantiere sotto il mercato', record: '27-2', purse: 2200,
    hp: 390, power: 1.90, speed: 0.95, chin: 1.45, stamina: 130, tell: 560, gap: [900, 1800], heart: 0.8, poise: 17, nerve: 5, rounds: 5,
    size: 1.018, feet: { pace: 0.80, mass: 1.55, turn: 155, lag: 0.20, commit: 0.32, range: 1.42, press: 1, circ: 0.10, out: 0, moves: { slip: 1 } },
    guard: { hi: 0.64, lo: 0.24, react: 0.46, slip: 0, adapt: 0.06, counter: 0.34 },
    seqs: [[3, 'R'], [3, 'L HR'], [3, 'HL'], [2, 'BR HL'], [2, 'UR'], [1, 'L R HL']],
    sig: { name: 'Betoniera', tip: 'Si chiude a muro e aspetta. Se lo colpisci, ti travolge: fermati, poi schiva.', script: 'W1700 HR*', tell: 640, wall: true, pierce: true, dmg: 2.0, open: 1700 },
    bio: 'Muratore, muro. In ventinove incontri nessuno l’ha visto indietreggiare.',
    lines: { pre: 'Tu colpisci. Io aspetto.', win: 'Presa rapida.', lose: 'Una crepa. Finalmente.' },
    ada: 'La sua guardia si rompe con i montanti, si apre con i colpi al corpo e di lato non copre. Quando si chiude, NON toccarlo.',
  },
  {
    id: 'specchio', first: 'Leon', nick: 'Specchio', last: 'Varga', circuit: 2, south: true, from: 'Camerino 3', record: '31-3', purse: 2600,
    hp: 330, power: 2.041, speed: 1.16, chin: 1.0, stamina: 140, tell: 455, gap: [550, 1200], heart: 0.7, poise: 11, nerve: 4, rounds: 3,
    size: 1.023, feet: { pace: 1.10, mass: 0.92, turn: 235, lag: 0.12, commit: 0.29, range: 1.60, press: 0.30, circ: 0.65, out: 0.35, moves: { slip: 3, sway: 2, pivot: 2 } },
    guard: { hi: 0.54, lo: 0.26, react: 0.42, slip: 0.22, adapt: 0.09, counter: 0.30 },
    seqs: [[3, 'R L'], [3, 'R HL'], [3, 'L'], [2, 'R BL HR'], [2, 'UL'], [2, 'HR L']],
    sig: { name: 'Riflesso', tip: 'Ripete i tuoi ultimi tre pugni, allo specchio. Sai già cosa arriva.', script: 'MIRROR', tell: 470, flow: 0.72, dmg: 1.45, open: 1200 },
    bio: 'Mancino. Studia tre video a notte: tutti tuoi.',
    lines: { pre: 'So cosa farai. L’ho già fatto io.', win: 'Hai perso contro te stesso.', lose: 'Il riflesso… si è rotto.' },
    ada: 'È mancino: il pericolo arriva dall’altra parte. E ricordati cosa tiri, perché te lo restituisce.',
  },
  {
    id: 'fulmine', first: 'Mateo', nick: 'Fulmine', last: 'Quiroga', circuit: 2, from: 'Prima fila, galleria', record: '29-4', purse: 3000,
    hp: 320, power: 1.539, speed: 1.35, chin: 0.72, stamina: 175, tell: 390, gap: [450, 1050], heart: 0.65, poise: 8, nerve: 4, rounds: 3,
    size: 0.962, feet: { pace: 1.30, mass: 0.80, turn: 280, lag: 0.09, commit: 0.28, range: 1.66, press: 0.15, circ: 1, out: 0.65, moves: { slip: 3, sway: 3, side: 1, pivot: 2 } },
    guard: { hi: 0.46, lo: 0.20, react: 0.40, slip: 0.34, adapt: 0.09, counter: 0.26 },
    seqs: [[4, 'L L R'], [3, 'L R L R'], [3, 'L HL'], [2, 'R HL'], [2, 'L BR HL'], [1, 'UR HL']],
    sig: { name: 'Temporale', tip: 'Quattro lampi e un tuono. Guardia sui primi, schivata di lato sull’ultimo.', script: 'L R L R w200 UR*', tell: 400, flow: 0.60, dmg: 1.05, flash: true, open: 1200 },
    bio: 'Il più veloce del continente. Dicono che la sua ombra perda ai punti.',
    lines: { pre: 'Se batti le ciglia, è già finita.', win: 'L’hai visto? No, vero?', lose: 'Ero… troppo veloce… per stare in piedi.' },
    ada: 'Mascella di vetro, mani di seta. Non inseguirlo: fallo mancare una volta e mettici tutto.',
  },
  {
    id: 'santoro', first: 'Achille', nick: 'L’Ultimo Re', last: 'Santoro', circuit: 2, boss: true, final: true, from: 'Il trono', record: '44-0', purse: 10000,
    hp: 460, power: 1.44, speed: 1.2, chin: 1.35, stamina: 165, tell: 430, gap: [550, 1250], heart: 0.95, poise: 15, nerve: 4, rounds: 5,
    size: 1.052, feet: { pace: 1.12, mass: 1.10, turn: 230, lag: 0.11, commit: 0.27, range: 1.54, press: 0.50, circ: 0.50, out: 0.30, moves: { slip: 4, side: 2, sway: 3, pivot: 1 } },
    guard: { hi: 0.56, lo: 0.28, react: 0.46, slip: 0.20, adapt: 0.09, counter: 0.34 },
    seqs: [[3, 'L R'], [3, 'L HR'], [3, '~R w110 HL'], [2, 'BL HR'], [2, 'UR HL'], [2, 'L R HL'], [2, 'BR BL UR']],
    sig: { name: 'Sipario', tip: 'Si spengono le luci. Segui i guantoni accesi: sono l’unica cosa vera.', script: 'w700 L R HL w260 UR*', tell: 520, flow: 0.85, dowse: true, dmg: 1.5, open: 1700 },
    bio: 'Quarantaquattro vittorie. Allenava alla Oath of the Ring, prima di voltarle le spalle. Ada non ne parla volentieri.',
    lines: { pre: 'Ada ti ha detto chi ha appeso il primo gong, in quella palestra?', win: 'Il re è vivo. Salutami Ada.', lose: 'Quella campana… l’avevo quasi dimenticata.' },
    ada: 'Gli ho insegnato tutto io. Tutto, tranne a perdere. Stasera ci pensi tu.',
  },
];

/** Everybody who can be met in the ring, at home or abroad: the nine of the circuits, the thirteen of the zones, the challengers. */
export const ALL = [...FOES, ...RIVALS, ...CHALLENGERS];
for (const f of ALL) Object.assign(f, TRAITS[f.id]); // country, style and head: see traits.js
export const foe = (id) => ALL.find((f) => f.id === id);
export const fullName = (f) => `${f.first} «${f.nick}» ${f.last}`;
