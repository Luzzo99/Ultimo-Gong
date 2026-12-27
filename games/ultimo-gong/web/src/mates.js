// Opponents who are always there, from the first minute of a career and without a line. The four mates of Ada's gym, less the one the player
// is: complete boxers like those of the roster, each with a way of his own, as strong as they are asked to be. Whoever can be described by
// ten stats can be one too (asFoe): a friend's boxer, for instance, see challenge.js. And "fight now" (quick): somebody fair, somewhere
// already open. These are free fights: half the experience, no purse, no record, nothing written in the career.
//
// Nobody's numbers are written by hand here. What is normal at a level comes from the boxers of the roster who fight over three rounds (NORM);
// each of the ten stats moves the numbers it is made of (MADE); so a mate is as hard as the career is at that point: tests/mates.test.mjs.
import { BODIES } from './bodies.js';
import { LOOKS } from './looks.js';
import { clamp } from './moves.js';
import { hurt, BARS } from './profile.js';
import { ALL, CIRCUITS } from './roster.js';
import { SCALE } from './scales.js';
import { rng } from './sim.js';
import { beat, homeOf, leveled, own, seen, stage, stop, TOP, TOUR, zone, zoneOpen } from './world.js';

/** [at level 0, each level more, how much two boxers of the same level differ, 1 where it is a logarithm because the fight multiplies]. hurt: what
 *  an ordinary punch of his takes away (profile.js), from which his power is found: a jab and a hook of the same power are not the same thing. */
const NORM = {
  hp: [5.459, 0.0843, 0.10, 1], hurt: [2.213, -0.0119, 0.18, 1], speed: [-0.020, 0.0246, 0.08, 1], chin: [-0.028, 0.0139, 0.11, 1], stamina: [4.698, 0.0594, 0.12, 1], tell: [6.507, -0.0571, 0.055, 1], gap: [6.933, -0.0256, 0.16, 1],
  heart: [0.608, 0.0284, 0.08, 0], poise: [10.04, 0.223, 2.2, 0], nerve: [5.99, -0.209, 0.5, 0], pace: [-0.028, 0.0216, 0.09, 1], turn: [5.235, 0.0309, 0.12, 1], lag: [-1.739, -0.0655, 0.14, 1], commit: [0.349, -0.0095, 0.011, 0],
  hi: [0.413, 0.0094, 0.05, 0], lo: [0.188, 0.0071, 0.04, 0], react: [0.250, 0.0213, 0.05, 0], slip: [0.087, 0.0223, 0.09, 0], adapt: [0.0447, 0.0054, 0.014, 0], counter: [0.055, 0.0397, 0.065, 0],
};
/** Which of the ten stats each number is made of. */
const MADE = {
  hp: { chin: 0.7, stamina: 0.3 }, hurt: { power: 1 }, speed: { speed: 1 }, chin: { chin: 1 }, stamina: { stamina: 0.7, recovery: 0.3 }, tell: { speed: -0.8, accuracy: -0.2 }, gap: { speed: -0.35, stamina: -0.35, recovery: -0.3 },
  heart: { recovery: 0.7, chin: 0.3 }, poise: { balance: 1 }, nerve: { defense: -1 }, pace: { speed: 0.6, evasion: 0.4 }, turn: { balance: 0.6, speed: 0.4 }, lag: { speed: -0.6, balance: -0.4 }, commit: { accuracy: -1 },
  hi: { defense: 1 }, lo: { defense: 1 }, react: { defense: 1 }, slip: { evasion: 1 }, adapt: { technique: 0.7, accuracy: 0.3 }, counter: { technique: 0.6, accuracy: 0.4 },
};
/** The line is drawn through whoever is met around the world. The first fights of a career are easier than that: who is met by a beginner is a beginner too. */
const LOW = { till: 2.5, down: 2.5, soft: 0.55, by: 3 };
const r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000, grown = (list, lv) => list.slice(0, clamp(Math.round(0.3 + 0.19 * lv), 0, list.length));

/** A complete opponent. lv: his level; z: how far each of the ten stats is from what is normal there (1 is a good deal); H: how he boxes, see WAYS;
 *  edge: levels more or less in the numbers alone, where his way of boxing is worth more or less than they say. */
function make({ id, lv, z, H, sig, edge = 0, ...words }) {
  const at = lv + edge - LOW.down * Math.max(0, 1 - lv / LOW.till), n = (k) => { const [a, b, sd, ln] = NORM[k]; let v = a + b * at; for (const s in MADE[k]) v += sd * MADE[k][s] * (z[s] || 0); return ln ? Math.exp(v) : v; };
  const [much, heavy] = H.k || [1, 1], gap = n('gap'), wide = 1.8 + 0.05 * lv, tell = Math.round(n('tell')), M = H.mind, mind = { ...M, reads: grown(M.reads || [], lv) }; if (lv < 6) delete mind.kill;
  const f = {
    id, first: '', nick: '', last: '', zone: 'italia', lv, from: 'Porto Cenere, Italia', cc: 'IT', nation: 'Italia', record: '', purse: 0, rounds: 3, ...words,
    hp: Math.round(n('hp') * much), power: 1, speed: r2(n('speed')), chin: r2(n('chin')), stamina: Math.round(n('stamina')), tell, gap: [Math.round((2 * gap) / (1 + wide)), Math.round((2 * gap * wide) / (1 + wide))], heart: r2(clamp(n('heart'), 0.3, 0.98)), poise: Math.round(n('poise')), nerve: clamp(Math.round(n('nerve')), 3, 7),
    size: SCALE[id] || 1, feet: { pace: r2(n('pace')), mass: r2(BODIES[id][1] / 74), turn: Math.round(n('turn')), lag: r2(n('lag')), commit: r3(n('commit')), range: H.range, press: H.press, circ: H.circ, out: H.out, moves: { ...H.moves } },
    guard: { hi: r2(clamp(n('hi'), 0.2, 0.72)), lo: r2(clamp(n('lo'), 0.08, 0.4)), react: r2(clamp(n('react'), 0.1, 0.62)), slip: r2(clamp(n('slip'), 0, 0.45)), adapt: r3(clamp(n('adapt'), 0.03, 0.13)), counter: r2(clamp(n('counter'), 0.04, 0.62)) },
    seqs: H.seqs.filter((q) => (q[2] || 0) <= lv).map(([w, s]) => [w, s]), sig: { tell: Math.round(tell * sig.slow), flow: 0.66, dmg: 1.5, open: 1400, ...sig }, style: H.style, mind,
  };
  delete f.sig.slow; f.power = r3((n('hurt') * heavy * (LOW.soft + (1 - LOW.soft) * Math.min(1, lv / LOW.by))) / hurt(f)); return f;
}

// ---- the mates of the gym ----------------------------------------------------------------------
// ten: what he is better and worse at. H: legs, dodges, what he throws ([how often, script, from which level]) and his head, in the words of roster.js and
// traits.js. stance: whose guard he borrows (poses.js). line: what one says of him in a word.
export const MATES = {
  p_nino: {
    first: 'Nino', nick: 'Scintilla', last: 'Ferraro', stance: 'scirocco', line: 'Ti sta addosso e non smette mai.',
    ten: { stamina: 1.3, recovery: 1.0, chin: 0.4, speed: 0.4, balance: 0, power: -0.4, accuracy: -0.4, technique: -0.4, evasion: -0.7, defense: -1.2 }, edge: 0,
    H: { style: 'incalzatore', k: [0.93, 0.78], range: 1.42, press: 0.92, circ: 0.25, out: 0, moves: { slip: 3, side: 1 }, seqs: [[4, 'L R'], [3, 'BL BR'], [3, 'L R BL'], [2, 'L BL HL', 1], [2, 'HL HR'], [2, 'BL BR HL', 3], [1, 'L R L R', 5], [1, 'UL HR HL', 8]], mind: { start: 'slow', hurt: 'rage', lead: 'press', reads: ['guard', 'step'], ropes: 'BL BR BL HR', kill: 'L R HL HR' } },
    sig: { name: 'Saldatura a Punti', tip: 'Una fila di scintille, una dietro l’altra. Guardia alta e pazienza: quello da schivare è il gancio in fondo.', script: 'L R L R w220 HL*', slow: 1.0, flow: 0.54, dmg: 1.25, open: 1400 },
    bio: 'Salda lamiere in cantiere fino alle sei, e alle sette è già in palestra. Dice che è lo stesso lavoro: si sta vicini e non si molla.',
    lines: { pre: 'Oggi non ti faccio respirare.', win: 'Domani, stessa ora?', lose: 'Va bene. L’acqua… la porto io.' },
    ada: 'Ti viene addosso e non si ferma. Tienilo lontano col sinistro, e quando entra puniscilo al corpo: la guardia non la tiene mai.',
    look: { gloves: { main: '#262a31', palm: '#17191d', strap: '#f08a24', trim: '#f08a24', stitch: '#ffd27a', rough: 0.42 }, shorts: { art: 'zigzag', main: '#22262d', side: '#f08a24', trim: '#ffd27a', band: '#f08a24', text: '#22262d', name: 'SCINTILLA' }, boots: { main: '#22262d', trim: '#f08a24', accent: '#ffd27a', sole: '#c9a36a' } },
  },
  p_malik: {
    first: 'Malik', nick: 'Antenna', last: 'Diallo', stance: 'grattacielo', line: 'Un sinistro lungo come il molo.',
    ten: { accuracy: 1.2, balance: 0.6, technique: 0.5, speed: 0.4, evasion: 0.4, defense: 0.2, stamina: 0, recovery: -0.5, chin: -1.3, power: -1.5 }, edge: 0,
    H: { style: 'stilista', k: [1.12, 1.35], range: 1.72, press: 0.18, circ: 0.6, out: 0.45, moves: { sway: 4, slip: 2, side: 1, pivot: 1 }, seqs: [[5, 'L'], [4, 'L L'], [3, 'L R'], [2, 'L L R', 1], [2, 'L BR'], [1, 'R HL', 3], [2, '~L w110 L R', 5], [1, 'L L R HL', 8]], mind: { start: 'study', hurt: 'flee', lead: 'coast', reads: ['step', 'side'], kill: 'L R HL' } },
    sig: { name: 'Segnale Orario', tip: 'Tre segnali brevi e uno lungo: è quello che conta. Guardia sui primi, poi schiva il destro.', script: 'L L L w300 R*', slow: 1.05, flow: 0.62, dmg: 1.6, open: 1400 },
    bio: 'Monta antenne sui tetti del porto. Prende il segnale prima degli altri: quando parti, il suo sinistro è già arrivato.',
    lines: { pre: 'Ti ricevo forte e chiaro.', win: 'C’era un po’ di disturbo. Il mio.', lose: 'Ho perso… il segnale.' },
    ada: 'Ha il braccio più lungo della palestra: da lontano comanda lui. Schiva il sinistro, vagli sotto e restaci.',
    look: { gloves: { main: '#f3f0e8', palm: '#1f5f8b', strap: '#1f5f8b', trim: '#1f5f8b', stitch: '#d9a441', rough: 0.36 }, shorts: { art: 'hoops', main: '#f3f0e8', side: '#1f5f8b', trim: '#d9a441', band: '#1f5f8b', text: '#f3f0e8', name: 'ANTENNA' }, boots: { main: '#f3f0e8', trim: '#1f5f8b', accent: '#d9a441', sole: '#d8c7a4' } },
  },
  p_kenji: {
    first: 'Kenji', nick: 'Virgola', last: 'Mori', stance: 'giada', south: true, line: 'Aspetta l’errore, poi lo segna in rosso.',
    ten: { technique: 1.4, evasion: 0.9, speed: 0.5, accuracy: 0.5, defense: 0.3, stamina: -0.5, recovery: -0.6, power: -0.6, balance: -0.7, chin: -1.2 }, edge: 0,
    H: { style: 'incontrista', k: [1.1, 1.45], range: 1.58, press: 0.2, circ: 0.45, out: 0.3, moves: { slip: 5, sway: 2, side: 2 }, seqs: [[4, 'R'], [3, 'L'], [3, 'R L'], [2, 'L HR', 1], [2, 'BL R'], [2, '~R w120 L', 2], [2, 'R BL HR', 4], [1, '~R w110 L HR', 7]], mind: { start: 'study', hurt: 'cold', lead: 'coast', reads: ['series', 'side', 'guard'], kill: 'R L HR' } },
    sig: { name: 'Errata Corrige', tip: 'Il primo è finto: serve a vedere dove scappi. Resta fermo, poi schiva il gancio in fondo.', script: '~R w170 L w240 HR*', slow: 1.0, flow: 0.8, dmg: 1.7, open: 1400 },
    bio: 'Corregge le bozze del giornale del porto. Sul ring fa lo stesso: aspetta che sbagli, e poi ti fa rileggere tutto da capo.',
    lines: { pre: 'Vediamo dove metti le virgole.', win: 'Da rifare. In bella copia.', lose: 'Questo… non l’avevo riletto.' },
    ada: 'È mancino e non comincia mai lui: aspetta i tuoi errori. Serie corte, e mai due volte la stessa.',
    look: { gloves: { main: '#17181c', palm: '#0e0f11', strap: '#f4f1e8', trim: '#f4f1e8', thumb: '#d23b3b', stitch: '#f4f1e8', rough: 0.32 }, shorts: { art: 'pinstripe', main: '#f4f1e8', side: '#17181c', trim: '#d23b3b', band: '#17181c', text: '#f4f1e8', name: 'VIRGOLA' }, boots: { main: '#17181c', trim: '#f4f1e8', accent: '#d23b3b', sole: '#f4f1e8' } },
  },
  p_rocco: {
    first: 'Rocco', nick: 'Incudine', last: 'Greco', stance: 'vulcano', line: 'Un pugno alla volta. Di solito basta.',
    ten: { power: 1.4, chin: 1.1, balance: 0.9, defense: 0.2, recovery: 0, accuracy: -0.2, stamina: -0.4, technique: -0.8, evasion: -1.0, speed: -1.2 }, edge: 0,
    H: { style: 'picchiatore', k: [1.02, 1.0], range: 1.46, press: 0.75, circ: 0.12, out: 0, moves: { slip: 2 }, seqs: [[4, 'L HR'], [3, 'R'], [3, 'HL'], [2, 'BL HR', 1], [2, 'HL HR', 2], [1, 'UR'], [1, 'BR HL', 4], [1, 'UL UR', 7]], mind: { start: 'slow', hurt: 'shell', trail: 'gamble', reads: ['guard'], ropes: 'BL HR', kill: 'HL HR' } },
    sig: { name: 'Ferro Caldo', tip: 'Alza il martello, aspetta, e cala il destro. È un colpo solo: non pararlo, schivalo di lato.', script: 'w500 HR*', slow: 1.35, dmg: 2.0, pierce: true, open: 1700 },
    bio: 'Batte il ferro in officina, turno dell’alba. Dice che i pugni presi non si contano: l’incudine non si è mai lamentata.',
    lines: { pre: 'Vieni. Uno tu, uno io.', win: 'Il mio pesava di più.', lose: 'Toh. Ha suonato… l’incudine.' },
    ada: 'Picchia forte e si muove poco. Non fermarti mai davanti a lui: colpisci e gira, e quando carica il destro esci di lato.',
    look: { gloves: { main: '#565b61', palm: '#2a2c30', strap: '#c4512d', trim: '#c4512d', stitch: '#e8b48a', metal: 0.25, rough: 0.4 }, shorts: { art: 'plain', main: '#5a2f1c', side: '#c4512d', trim: '#e8b48a', hem: '#c4512d', band: '#2a2c30', text: '#e8b48a', name: 'INCUDINE' }, boots: { main: '#2a2c30', trim: '#c4512d', accent: '#e8b48a', sole: '#c9a36a' } },
  },
};
/** The mates there are for whoever this career belongs to: everybody but himself. */
export const matesOf = (s) => Object.keys(MATES).filter((id) => id !== (s.id || 'p_nino'));
/** A mate as an opponent, at a level of the career (0 to 11.5). */
export function mate(id, lv = 0) { const { ten, look, ...m } = MATES[id]; return { ...make({ id, lv: r2(clamp(lv, 0, TOP)), z: ten, ...m }), look: { ...LOOKS[id], ...look } }; }

/** How hard: levels less or more than where the career is. */
export const HOW = { easy: -1.6, right: 0, hard: 1.6 };
export const levelFor = (s, how = 'right') => r2(clamp(stage(s) + (HOW[how] || 0), 0, TOP));

// ---- anybody with ten stats -------------------------------------------------------------------------
/** The ways of boxing, for somebody of whom only the ten stats are known: what each one is good at, and how such a boxer fights. Written the orthodox way round.
 *  k: how much health and how heavy a punch he has against the norm, as in the roster: who throws all the time hits softer, who waits hits harder. */
export const WAYS = {
  completo: { k: [0.98, 1.04], range: 1.53, press: 0.5, circ: 0.45, out: 0.2, moves: { slip: 3, side: 2, sway: 1 }, seqs: [[4, 'L'], [4, 'L R'], [3, 'L R HL', 1], [2, 'BL HR', 1], [2, 'L BR'], [1, 'HL UR', 4]], mind: { start: 'study', hurt: 'cold', lead: 'press', reads: ['side', 'guard', 'step'], kill: 'L R HL' } },
  picchiatore: { k: [1.05, 1.03], of: ['power'], range: 1.48, press: 0.75, circ: 0.18, out: 0, moves: { slip: 2, side: 1 }, seqs: [[4, 'L HR'], [3, 'R'], [3, 'HL'], [2, 'BL HR', 1], [2, 'HL HR', 2], [1, 'UR HL', 5]], mind: { start: 'slow', hurt: 'rage', reads: ['guard', 'step'], ropes: 'BL HR', kill: 'HL HR' } },
  velocista: { k: [1.03, 0.66], of: ['speed'], range: 1.55, press: 0.5, circ: 0.8, out: 0.45, moves: { slip: 3, side: 3, pivot: 1 }, seqs: [[4, 'L L'], [4, 'L R'], [3, 'L L R', 1], [2, 'L R HL', 2], [2, 'L BR'], [1, 'L R L R', 5]], mind: { start: 'rush', hurt: 'flee', reads: ['guard', 'series'] } },
  stilista: { k: [1.08, 1.1], of: ['accuracy', 'balance'], range: 1.66, press: 0.25, circ: 0.6, out: 0.4, moves: { sway: 3, slip: 2, side: 1, pivot: 1 }, seqs: [[5, 'L'], [3, 'L L'], [3, 'L R'], [2, 'L L R', 1], [2, 'L BR'], [1, 'R HL', 3]], mind: { start: 'study', hurt: 'flee', lead: 'coast', reads: ['step', 'side'] } },
  incontrista: { k: [1.02, 1.22], of: ['technique', 'defense'], range: 1.58, press: 0.25, circ: 0.45, out: 0.3, moves: { slip: 4, sway: 2, side: 1 }, seqs: [[4, 'L'], [3, 'R'], [3, 'L R'], [2, 'R HL', 1], [2, 'BL R'], [1, '~L w120 R', 3]], mind: { start: 'study', hurt: 'cold', lead: 'coast', reads: ['series', 'side', 'guard'], kill: 'L R HL' } },
  illusionista: { k: [0.98, 1.28], of: ['evasion'], range: 1.64, press: 0.25, circ: 0.7, out: 0.45, moves: { sway: 3, slip: 3, side: 2, pivot: 1 }, seqs: [[4, 'L'], [3, '~L w110 R'], [3, 'L R'], [2, '~R w120 HL', 2], [2, 'L BR'], [1, '~L w100 BR HL', 4]], mind: { start: 'study', hurt: 'flee', reads: ['side', 'series'] } },
  incalzatore: { k: [0.93, 0.84], of: ['stamina', 'recovery'], range: 1.44, press: 0.88, circ: 0.28, out: 0, moves: { slip: 3, side: 1 }, seqs: [[4, 'L R'], [3, 'BL BR'], [3, 'L R BL'], [2, 'HL HR'], [2, 'L BL HL', 1], [1, 'BL BR HL', 4]], mind: { start: 'slow', hurt: 'rage', lead: 'press', reads: ['guard', 'step'], ropes: 'BL BR BL' } },
  incassatore: { k: [0.96, 1.08], of: ['chin'], range: 1.45, press: 0.82, circ: 0.15, out: 0, moves: { slip: 2 }, seqs: [[4, 'L R'], [3, 'R'], [3, 'BL HR'], [2, 'HL'], [2, 'L BR HL', 3], [1, 'UL HR', 5]], mind: { start: 'slow', hurt: 'shell', reads: ['guard', 'side'], ropes: 'BL BR HL' } },
};
const STANCE = { completo: 'nessuno', picchiatore: 'vulcano', velocista: 'neon', stilista: 'grattacielo', incontrista: 'giada', illusionista: 'miraggio', incalzatore: 'catena', incassatore: 'carbone' };
const mirror = (script) => script.replace(/[LR]/g, (c) => (c === 'L' ? 'R' : 'L'));

/** The ten stats are of two kinds: the body, that the gym builds, and the craft, that comes with the fights. Whoever trains has more of the first: what tells his way is what he has more of within each kind. */
const BODY = ['power', 'speed', 'stamina', 'recovery', 'chin'], SKILL = BARS.filter((k) => !BODY.includes(k)), avg = (t, l) => l.reduce((a, k) => a + t[k], 0) / l.length;
/** How a boxer with these ten stats fights: the way of what he does best, or the complete one if nothing stands out. */
export function styleOf(t) { const m = { body: avg(t, BODY), skill: avg(t, SKILL) }; let best = 'completo', top = 5; for (const w in WAYS) for (const k of WAYS[w].of || []) { const v = t[k] - (BODY.includes(k) ? m.body : m.skill); if (v > top) { top = v; best = w; } } return best; }
/** The level at which a career has a body like this: world.js, trained(), read backwards. */
export function levelOfStats(t) { const up = (k) => (t[k] - 40) / 5, q = up('power') + up('speed') + (up('stamina') + up('recovery')) / 2 + up('chin'); return r2(clamp(q <= 6.9 ? q / 2.3 : (q + 4.5) / 3.8, 0, TOP)); }
/** How far each stat is from what is normal: the body from his own middle, because the level is made of it; the craft from what fights have usually taught by that level. */
function shape(t) { const m = avg(t, BODY), c = 40 + 2.2 * levelOfStats(t); return Object.fromEntries(BARS.map((k) => [k, clamp((t[k] - (BODY.includes(k) ? m : c)) / 14, -1.5, 1.5)])); }
/**
 * An opponent made of a boxer that somebody has raised. name: what he is called; id: whose face and body; look: as Fighter wants it; stats: his ten, 0 to 100; south: his guard;
 * level: left out, the one his stats are worth; given, he is brought there with the same shape. record: 'won-lost', for the page. favourite: a script of his own (a combination he likes), written
 * the orthodox way round: he throws it often.
 */
export function asFoe({ name, id, look, stats, south = false, level = null, record = '', favourite = '' }) {
  const style = styleOf(stats), W = WAYS[style], z = shape(stats), way = (x) => (south ? mirror(x) : x), [first, ...rest] = String(name).split(' ');
  const lv = level ?? levelOfStats(stats), seqs = [...(favourite ? [[4, favourite]] : []), ...W.seqs.filter((q) => q[1] !== favourite)].map(([w, s, from]) => [w, way(s), from || 0]), mind = { ...W.mind }; for (const k of ['ropes', 'kill']) if (mind[k]) mind[k] = way(mind[k]);
  return {
    ...make({
      id, lv: r2(clamp(lv, 0, TOP)), z, H: { ...W, style, seqs, mind }, first, nick: first, last: rest.join(' '), south, record, cc: '', nation: '', from: '', stance: STANCE[style], guest: true, edge: 0.4,
      sig: { name: 'Dodicesimo Rintocco', tip: 'Lo conosci bene, è anche il tuo: due colpi per misurare e uno che pesa. Schiva l’ultimo.', script: way('w300 L R w260 HR*'), slow: 1.15, pierce: true, dmg: 1.7, open: 1600 },
      bio: 'Viene da un’altra palestra, con i suoi guantoni e i suoi numeri. Stasera lo guida il computer.', line: 'Il pugile di un amico.',
      lines: { pre: 'Mi manda un amico. Tuo, credo.', win: 'Glielo racconto io, o glielo dici tu?', lose: 'Questa… non gliela racconto.' }, ada: 'Non l’ho mai visto in faccia. Guardalo per trenta secondi, poi decidi tu.',
    }), look, ten: { ...stats },
  };
}

// ---- fight now --------------------------------------------------------------------------------------------
/** Stops with a hall of their own: it opens for a quick fight once the stop has been won. */
const OWN = ['eu-katowice', 'us-lasvegas', 'le-ultimo'];
/** The rings where this career has already been let in, nearest first: { arena, song, name }. The hall of the world title only for who has won it, and so the halls of a single stop (OWN). */
export function places(s) {
  return [
    ...CIRCUITS.filter((c) => s.beaten.length >= c.need).map((c) => ({ arena: c.arena, song: c.id, name: c.name })),
    ...TOUR.filter((z) => z.id !== 'italia' && zoneOpen(s, z)).map((z) => ({ arena: z.arena, song: z.song, name: z.name })),
    ...(s.won.includes('mo-title') ? [zone('mondo')] : []).map((z) => ({ arena: z.arena, song: z.song, name: z.name })),
    ...OWN.filter((id) => s.won.includes(id)).map(stop).filter((p) => p && p.arena).map((p) => ({ arena: p.arena, song: p.song || p.arena, name: p.name })),
  ];
}
/** A free fight as main.js wants it, less `me`, who goes up from the player's corner. */
export const free = (foe, at, rounds = 3, more = {}) => ({ free: true, foe, stop: null, step: 0, of: 1, rule: null, rounds, time: 60, arena: at.arena, song: at.song, heal: 0, ...more });
/**
 * Who can be met in a fight without waiting, near a level: { mate: ids, near, far, next: boxers of the roster }. A mate of the gym, always; somebody already beaten
 * (near), who has trained since then if he was too easy by now (far); and now and then the next one of the career, if he is not too strong.
 * here: (id) => whether his body is on this device, for when there is no line.
 */
export function pool(s, lv = levelFor(s), here = () => true) {
  const known = ALL.filter((f) => here(f.id)), won = known.filter((f) => beat(s, f.id)).sort((a, b) => own(b) - own(a));
  return { mate: matesOf(s), near: won.filter((f) => Math.abs(own(f) - lv) <= 1.2), far: won.filter((f) => own(f) < lv - 1.2 && own(f) >= lv - 4.5).slice(0, 8), next: known.filter((f) => !beat(s, f.id) && seen(s, f.id) && own(f) <= lv + 0.8 && own(f) >= lv - 1.5) };
}
const OFTEN = { mate: 4, near: 3, far: 2, next: 1 };
/**
 * "Fight now": somebody fair, near the level of the career, somewhere already open: a free card for main.js, less `me`. The same seed chooses the same fight.
 * last: who has just been met, one id or a list: not him again. how: easy, right or hard; lv: the level, when it is not the one of the career. here: see pool(). The card says from which of the four groups he comes (from).
 */
export function quick(s, seed, { last = [], here, how = 'right', lv = levelFor(s, how) } = {}) {
  const r = rng(seed), not = [last].flat(), one = (l) => l[Math.floor(r() * l.length)], all = pool(s, lv, here), P = places(s), wobble = (r() - 0.5) * 0.8;
  const groups = Object.entries(all).map(([k, l]) => [k, l.filter((f) => !not.includes(f.id || f))]).filter(([, l]) => l.length); if (!groups.length) groups.push(['mate', all.mate]);
  let x = r() * groups.reduce((a, [k]) => a + OFTEN[k], 0), g = groups[0]; for (const q of groups) { g = q; if ((x -= OFTEN[q[0]]) <= 0) break; }
  const pick = one(g[1]); if (g[0] === 'mate') return free(mate(pick, lv + wobble), one(P), 3, { quick: true, how, from: 'mate' });
  return free(g[0] === 'far' ? leveled(pick, r2(clamp(lv + wobble, 0, TOP))) : pick, homeOf(pick), 3, { quick: true, how, from: g[0] });
}
/** Somebody chosen by hand: a mate, or a boxer already beaten, who comes at the level that is asked if it is above his own. Null if this career cannot meet him yet. */
export function chosen(s, id, how = 'right', seed = 1) {
  const lv = levelFor(s, how), P = places(s); if (matesOf(s).includes(id)) return free(mate(id, lv), P[Math.floor(rng(seed)() * P.length)], 3, { quick: true, how, from: 'mate' });
  const f = ALL.find((x) => x.id === id); return f && beat(s, id) ? free(leveled(f, Math.max(own(f), lv)), homeOf(f), 3, { quick: true, how, from: lv > own(f) + 0.01 ? 'far' : 'near' }) : null;
}
