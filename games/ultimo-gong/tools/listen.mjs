// Every sound of the game, one after the other, each with a number: a film to be listened to by somebody who has a phone and ears, and no wish to play two hundred fights to hear them all, and who then writes which numbers are wrong. What is heard, in which order
// and what is written about it is the table CHAPTERS. How loud a sound is, its echo and where it comes from are not written here: the game plays it, by its own methods (main.js, app-ring.js, gym.js, lobbysound.js), in a page of its own with the volumes of a new
// phone, on the tape of film.mjs, and how hard a blow is the rules say (sim.js). What is too soft in the game is too soft here: the whole film is made louder or softer once, by one number, and nothing else is touched.
//   node tools/listen.mjs /some/folder                       OATH-suoni.mp4, 1080x1920, less than three minutes: all the sounds, the music of the menu, and ten seconds of a fight
//   node tools/listen.mjs /some/folder musiche               OATH-musiche.mp4: what does not fit in the first, that is all the other music, the two finishing moves that have sounds of their own, and a few rarer moments. Its numbers go on from those of the first
//   node tools/listen.mjs /some/folder musiche minutes=4.5   stops after that long, with 75, if there is still something to record: the same line again goes on from there. It may be stopped at any moment too
// Beside each film a sheet of its cards, and in elenco.txt the number, the second, the name, and in square brackets what the game calls the sounds that are heard there: what has to be looked for when somebody writes «il 14». Like film.mjs it needs Playwright, ffmpeg with ffprobe,
// and node tools/make_sw.mjs before: what has been recorded with another version of the game is recorded again. Never in the repository: neither the films nor their pictures.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CIRCUITS, foe } from '../web/src/roster.js';
import { familyOf } from '../web/src/signs.js';
import { DT, Match, playerSpec } from '../web/src/sim.js';
import { MOVES } from '../web/src/specials.js';
import { T } from '../web/src/text.js';
import { STOPS, ZONES } from '../web/src/world.js';
import { db, floats, join, loudness, RATE, reach, read, reel, sha, slow, src, tape, wrong } from './film.mjs';
import { CUTS, FPS, note, WELL } from './film_shots.mjs';
import { browse, CAREER, serve, stale, visit, WEB } from './shoot.mjs';
import { version } from './store_rules.mjs';

export const LOUD = -16, PEAK = -1, MOST = 180, WEIGHT = 16e6; // LUFS, dBTP; seconds and bytes of a film
/** Seconds: from a card to its sound; from the end of the sound to the next card; how short a sound is, without its echo, when it is heard twice, and how long after. */
export const BEFORE = 0.5, AFTER = 0.6, SHORT = 0.5, AGAIN = 1, LEAD = 0.6, KEY = 1; // LEAD: of every tape, before its first moment. KEY: to be changed when this file records the same line of the table in another way

// ---- how the game is asked for a sound ------------------------------------------------------------------------------------------------------------
/** What the rules say when somebody throws a blow at a man who waits for it: [second, event]… order: what his fingers ask for. Who throws is the boxer of the career that is shown, so a hook is as hard as one of his. */
export function said(order, { moves = Object.keys(MOVES), finish = null, sec = 3 } = {}) {
  const no = () => {}, m = new Match({ player: { ...playerSpec(CAREER.stats), moves, finish }, foe: { ...structuredClone(foe('bullone')), gap: [1e6, 1e6] }, seed: 4, size: { p: 1, f: 1 }, assist: false }), out = [];
  m.start(); m.stand(1.12); m.walkIn = 0; Object.assign(m.ai, { wait: 1e6, legs: no, reacts: no, covers: () => false }); m.f.guard = 1e6; m.drain(); order(m, m.p); for (let i = 0; i < sec / DT; i++) { for (const e of m.drain()) out.push([+(i * DT).toFixed(3), e]); m.step(); } return out;
}
/** An event of the ring, as the ring tells it to the game: [second, text of the act]. */
const tell = (e, t = 0) => [t, `g.fightEvent(${JSON.stringify(e)});`], only = (l, ...which) => l.filter(([, e]) => which.includes(e.ev)).map(([t, e]) => tell(e, t)), blow = (type, side, ...which) => only(said((m) => m.punch(type, side)), ...(which.length ? which : ['hit']));
/** A special move, from the order to where it lands: all that is heard of it, its call too. He throws it as in a fight, in the opening that a dodge which suits it has left (ready): it lands an eighth sooner, and its call makes haste. */
const move = (id) => only(said((m, p) => { const M = MOVES[id]; p.grit = 90; if (M.blows) { p.run = 1.2; p.runEnd = M.ends[0]; } else m.ready(p, 0.6, 1, M.after[0], 1); m.special(); }, { moves: [id] }), 'punch', 'hit');
/** The punch that he throws when his grit is full and he has learned no finishing move, pressed again at the right moment. */
const signature = () => only(said((m, p) => { p.grit = 100; m.special(); }, { moves: [] }), 'special', 'hit').concat([tell({ ev: 'tapped', who: 'p', quality: 1 }, 0.8)]).sort((a, b) => a[0] - b[0]);
/** The end of a fight, with nobody who writes it in the career. */
const over = (winner) => [[0, `Object.assign(Object.create(g), { over: false, host: { ended() {} }, ads: { fought() {} }, input: { enable() {} }, twice() {}, settled: () => ({}), filmed: () => false, curtain() {} }).finish({ winner: '${winner}', how: 'PUNTI', round: 3 });`]];
/** The special move, or the last one, that has just become possible: the button that comes and what is heard with it. */
const deed = (k, id) => [[0, `const say = (x) => g.deeds(Object.assign(Object.create(m), x)); g.offered = ''; say({ phase: 'fight', offers: () => (${JSON.stringify({ k, id })}), left: () => 1 }); say({ phase: 'wait' });`]];
/** What happens only now and then happens now. */
const sure = (act) => act.map(([t, f]) => [t, `const R = Math.random; Math.random = () => 0.3; try { ${f} } finally { Math.random = R; }`]);
const ui = (kind) => [[0, `g.sound.ui('${kind}');`]], play = (what) => [[0, `g.sound.play(${what});`]], cheer = (k) => [[0, `g.sound.alone = false; g.sound.cheer(${k}); g.sound.alone = true;`]];

/** The two places where a sound is played alone: the world stands still, nobody cheers and there is no music. In the ring at home, and in the hall of the menu. */
const PLACES = { ring: { fight: 'bullone', ring: { round: 2, time: 50, p: 0.8, f: 0.8, grit: 20 } }, hall: {} };
/** Somebody who fights with his own head, for as long as it is needed: of what comes he stops the first on his guard, gets out of the way of the second, takes the third, and then again; in between, three or four of his, and what his grit allows. */
const BOXER = `const p = m && m.p, f = m && m.f; if (!p || m.phase !== 'fight') return; const a = f.act, left = a && a.k === 'punch' && !a.done && !a.feint ? a.hit - a.t : 9, B = g.__boxer ||= { n: 0, k: 0, next: 0, was: null }, way = m.what();
  if (left < 0.17 && B.was !== a) { B.was = a; B.next = t + 0.24; const how = B.k++ % 4; if (!how) m.guard(true); else if (how !== 2) m.evade(how - 2); return; } if (left === 9) m.guard(false); if (t < B.next || left < 0.45 || p.act) return; if (way && way.k !== 'sign') { m.special(); B.next = t + 1; return; }
  const [k, s] = [['straight', 'L'], ['straight', 'R'], ['hook', 'L'], ['body', 'R'], ['straight', 'L'], ['upper', 'R'], ['hook', 'L']][B.n++ % 7]; m.punch(k, s); B.next = t + (B.n % 7 === 0 || B.n % 7 === 4 ? 0.75 : 0.28);`;
const exercise = (drill, sec, until, hears, more = {}) => ({ sec, hears, shot: { drill, every: WELL, until, ...more } }), first = 'n.j === 0';
/** The bag with the lights: as fast as two thumbs go while it is green, and still when it is red. */
const FAST = "const D = g.gym.game; if (!D || D.lamp !== 'green' || D.t < (g.__hit || 0)) return; g.__hit = D.t + 0.13; const n = D.next; g.__hand = !g.__hand; if (n) g.gym.command({ k: 'punch', type: n.type, side: n.side === 'A' ? (g.__hand ? 'L' : 'R') : n.side });";

// ---- what is heard, and what is written -------------------------------------------------------------------------------------------------------------
const KINDS = { straight: 'Diretto speciale', hook: 'Gancio speciale', upper: 'Montante speciale', body: 'Colpo speciale al corpo', blows: 'Serie speciale' };
/** One card for each family of the special moves, as the game knows them: its first one, the call and the blow. */
const families = () => { const seen = new Map(); for (const id of Object.keys(MOVES)) if (!seen.has(familyOf(id))) seen.set(familyOf(id), id); return Object.keys(KINDS).filter((k) => seen.has(k)).map((k) => { const id = seen.get(k), n = MOVES[id].blows?.length; return { say: KINDS[k], when: `${T.moves[id].name}: prima il suono che avvisa, poi ${n ? 'i colpi' : 'il colpo'}`, on: 'ring', act: move(id) }; }); };
const song = (name, heat, step, say, when, sec = 7) => ({ say, when, song: name, heat, step, sec }), RING = 0.74, zone = (id) => ZONES.find((z) => z.id === id), hall = (id) => STOPS.find((s) => s.song === id); // RING: how warm the music is in the last round, with a good series
/** A finishing move with sounds of its own (bout.js), in the ring and with the world that moves. */
const finisher = (id, hears) => ({ say: `${T.finishers[id].name}, la mossa finale`, when: 'una di quelle che si comprano', sec: 6.5, hears, shot: { fight: 'bullone', ring: { round: 2, time: 40, p: 0.8, f: 0.2, grit: 100 }, save: { finish: id, eco: { ...CAREER.eco, learnt: [...(CAREER.eco.learnt || []), id] } }, acts: [[-LEAD, 'g.sound.alone = true; g.sound.audience(0);'], [0, 'm.f.stun = 1.4; m.special();']] } });

/** say: the name, what happens and never what it is called in the code; when: when it is heard. on: where it is played alone, with act: [second, what is asked of the game]…, sec: how long it may last at most, lets: the only sounds that get through, for those that the game never plays alone (the steps of the boxers go on under the voices);
 *  live: for so many seconds the world moves. shot: a moment of the game with a tape of its own, as in film_shots.mjs. song: a piece of music, how warm, and from which sixteenth. hears: what is heard there, where only the tape can say it. */
export const CHAPTERS = [
  ['I pugni', [
    { say: 'Colpo leggero al volto', when: 'quando un pugno veloce tocca il viso', on: 'ring', act: blow('straight', 'L') },
    { say: 'Diretto pieno al volto', when: 'quando il diretto arriva pulito', on: 'ring', act: blow('straight', 'R') },
    { say: 'Gancio pieno al volto', when: 'quando il gancio arriva pulito', on: 'ring', act: blow('hook', 'R') },
    { say: 'Montante al mento', when: 'quando il pugno sale da sotto e arriva', on: 'ring', act: blow('upper', 'R') },
    { say: 'Colpo al corpo', when: 'quando il pugno arriva alle costole', on: 'ring', act: blow('body', 'L') },
    { say: 'Il pugno nell’aria', when: 'ogni volta che ne lanci uno, prima che arrivi', on: 'ring', act: blow('straight', 'R', 'punch') },
    { say: 'Il fiato di chi colpisce', when: 'ogni tanto, insieme a un gancio o a un montante', on: 'ring', act: sure(blow('hook', 'R', 'punch')), lets: ['grunt'] },
    { say: 'Il pugno è carico', when: 'quando tieni la guardia e il cerchio si chiude', on: 'ring', act: [tell({ ev: 'loaded', who: 'p', side: 'R' })] },
  ]],
  ['Difesa e passi', [
    { say: 'Pugno sulla guardia', when: 'quando ti colpiscono sui guantoni', on: 'ring', act: [tell({ ev: 'block', who: 'p', type: 'hook', side: 'L', power: 6 })] },
    { say: 'Guardia sfondata', when: 'quando la guardia non regge più', on: 'ring', act: [tell({ ev: 'guardbreak', who: 'f' })] },
    { say: 'Schivata', when: 'quando ti sposti di lato', on: 'ring', act: only(said((m) => m.evade(1)), 'dodge') },
    { say: 'Schivata perfetta', when: 'quando ti sposti all’ultimo momento', on: 'ring', act: [tell({ ev: 'slip', who: 'p', perfect: true, move: 'side' })] },
    { say: 'Pugno deviato', when: 'quando alzi la guardia proprio mentre arriva', on: 'ring', act: [tell({ ev: 'parry', who: 'p', type: 'straight', side: 'R' })] },
    { say: 'I passi sul ring', when: 'mentre ti muovi', on: 'ring', act: [0, 0.32, 0.66, 0.98].map((t) => tell({ ev: 'foot', who: 'p', v: 1.2 }, t)) },
    { say: 'Senza fiato', when: 'quando hai tirato troppi pugni di fila', on: 'ring', act: [tell({ ev: 'gasp', who: 'p' })] },
    { say: 'Il tuo cuore', when: 'quando ti resta poca vita', on: 'ring', act: [[0, 'g.sound.audience(0); m.p.hp = m.p.max * 0.2; g.beat = 0;'], [1.8, 'm.p.hp = m.p.max * 0.8;']], lets: ['heart'], live: 1.7, sec: 3, hears: ['heart'] },
  ]],
  ['Il ring', [
    { say: 'La campanella', when: 'tre colpi alla fine di ogni ripresa, uno solo all’inizio', on: 'ring', act: [[0, "const r = m.round; m.round = m.rounds; g.fightEvent({ ev: 'bell', start: false, round: r }); m.round = r;"]], sec: 4 },
    { say: 'Mancano dieci secondi', when: 'verso la fine di ogni ripresa', on: 'ring', act: [[0, "g.ten = 0; g.tenth({ phase: 'fight', time: 9, roundTime: 60, round: 1 });"]] },
    { say: 'Contro le corde', when: 'quando uno dei due finisce sulle corde', on: 'ring', act: [tell({ ev: 'ropes', who: 'f', speed: 0.8 })] },
    { say: 'Il pugno che manda giù', when: 'quando uno dei due va al tappeto', on: 'ring', act: [tell({ ev: 'knockdown', who: 'f', type: 'hook', side: 'R', power: 1 })], sec: 4 },
    { say: 'La caduta', when: 'quando il corpo tocca il tappeto', on: 'ring', act: [tell({ ev: 'thud', who: 'f' })] },
    { say: 'L’arbitro che conta', when: 'mentre uno dei due è a terra', on: 'ring', act: [1, 2].map((n) => tell({ ev: 'count', who: 'f', n }, (n - 1) * 0.95)), sec: 4 },
    { say: 'La grinta è piena', when: 'quando puoi lanciare il grande colpo', on: 'ring', act: [tell({ ev: 'grit', who: 'p' })] },
    { say: 'Il gong', when: 'quando l’incontro è finito', on: 'ring', act: over('p'), lets: ['gong'], sec: 7 },
    { say: 'Hai vinto', when: 'subito dopo il gong', on: 'ring', act: over('p'), lets: ['win'], sec: 5 },
    { say: 'Hai perso', when: 'subito dopo il gong', on: 'ring', act: over('f'), lets: ['lose'], sec: 5 },
  ]],
  ['Le mosse speciali', [
    ...families(),
    { say: T.special, when: 'il grande colpo, quando la grinta è piena', on: 'ring', act: signature(), sec: 5 },
  ]],
  ['Il pubblico', [
    { say: 'Il brusio della gente', when: 'sempre, durante l’incontro', on: 'ring', act: [[0, 'g.sound.audience(1);'], [2.5, 'g.sound.audience(0);']], lets: ['c_murmur'], live: 4, sec: 4.5, long: 2.5, hears: ['c_murmur'] },
    { say: 'Il boato', when: 'quando arriva un colpo molto forte', on: 'ring', act: sure(cheer(1)), sec: 6 },
    { say: 'Un «ooh» di paura', when: 'quando il colpo forte lo prendi tu', on: 'ring', act: cheer(0.5), sec: 4.5 },
    { say: 'La gente nella sala', when: 'nel menu: voci, fotografie, mani, un fischio', on: 'hall', act: [[0, 'const N = g.sound.night; N.next = { voice: N.clock + 0.2, photo: N.clock + 0.9, clap: N.clock + 1.5, whistle: N.clock + 2.8, ooh: 1e9 };'], [4, 'g.sound.arena(0);']], lets: ['a_voce', 'a_foto', 'a_mani', 'a_fischio'], live: 6.4, sec: 7, long: 4, hears: ['a_voce', 'a_foto', 'a_mani', 'a_fischio'] },
  ]],
  ['La palestra', [
    { say: 'Il sacco', when: 'quando colpisci il sacco pesante', ...exercise('bag:0', 2.2, note(0.2, first, LEAD + 0.3), ['a_aria', 'whoosh']) },
    { say: 'La pera veloce', when: 'quando la fai rimbalzare', ...exercise('ball:0', 2, note(0.1, 'true', LEAD + 0.3), ['a_aria', 'jab', 'board']) },
    { say: 'La corda', when: 'mentre la salti', ...exercise('rope:0', 2, note(-0.05, 'true', LEAD + 0.3), ['a_aria', 'swish', 'tick', 'step']) },
    { say: 'I colpitori', when: 'quando colpisci i cuscini di Ada', ...exercise('mitts:0', 2.2, note(0.2, first, LEAD + 0.3), ['a_aria', 'whoosh', 'block']) },
    { say: 'La corsa sul mare', when: 'le onde, i passi, il fiato, un gabbiano', ...exercise('run:0', 3.2, note(0, 'true', LEAD + 0.3), ['a_mare', 'step', 'fiato', 'a_gabbiano'], { acts: [[0.6, 'g.sound.soon = 0;']] }) },
    { say: 'Il sacco con le luci', when: 'verde colpisci, rosso fermati', ...exercise('fast:0', 2.6, "() => { const D = window.gong.gym.game, was = window.__lamp; window.__lamp = D?.lamp; return was === 'red' && D.lamp === 'amber' && !D.fake; }", ['a_aria', 'tick', 'tock', 'jab'], { every: FAST }) },
  ]],
  ['I menu e i premi', [
    { say: 'Un tasto', when: 'quando tocchi un tasto del menu', on: 'hall', act: ui('press') },
    { say: 'Una linguetta', when: 'quando passi da un elenco all’altro', on: 'hall', act: ui('tab') },
    { say: 'Si apre una pagina', when: 'quando entri in una pagina del menu', on: 'hall', act: ui('open') },
    { say: 'Si torna indietro', when: 'quando esci da una pagina', on: 'hall', act: ui('back') },
    { say: 'Non si può', when: 'quando il codice di un amico è sbagliato', on: 'hall', act: ui('no') },
    { say: 'Cambio di scena', when: 'quando la tenda passa sullo schermo', on: 'hall', act: ui('cut') },
    { say: 'Le luci della sala', when: 'quando si accendono, una fila alla volta', on: 'hall', act: [0, 1, 2, 3].map((i) => [i * 0.36, `g.gymEvent({ ev: 'bank', i: ${i} });`]), lets: ['u_light'], sec: 4 },
    { say: 'Il timbro', when: 'quando indossi una cosa nuova', on: 'hall', act: play("'stamp', { v: 0.6 }") },
    { say: 'Le monete', when: 'quando compri, o ricevi un premio', on: 'hall', act: play("'coins'") },
  ]],
  ['La musica', [
    song('lobby', 0.4, 552, 'La musica del menu', 'nella sala, quando suonano tutti gli strumenti', 9), // what climbs to the gong, and then all of them
  ]],
  ['Un incontro intero', [
    { say: 'Un incontro vero', when: 'dieci secondi con tutto insieme: qui si sente che cosa copre il resto', sec: 10, hears: ['c_murmur', 'bell', 'whoosh'], shot: { night: 'tamburo', then: 'await window.__run(0.5); g.bout.skip();', until: "() => { const B = window.gong.bout; return B.mode === 'intro' && B.t > B.show.ready + 0.6; }", every: BOXER, acts: [[-LEAD, "g.sound.setVolume('music', g.opt.music); m.f.hp = m.f.max * 0.35; m.p.grit = 60;"]] } }, // the bell is three tenths after its beginning
  ]],
];
/** What does not fit in three minutes. */
export const REST = [
  ['La musica', [
    song('lobby', 0.2, 0, 'I primi secondi di musica', 'quando apri il gioco: il gong, una campana, un cuore'),
    song('entrance', 0.6, 120, 'L’ingresso sul ring', 'nelle serate più importanti'),
    song('palestra', 0.75, 48, 'La musica della palestra', 'mentre ti alleni'),
    song('menu', 0.3, 0, 'La musica della mappa', 'mentre guardi il mondo e scegli dove andare'),
  ]],
  ['La musica dei ring', [
    ...CIRCUITS.map((c) => song(c.id, RING, 96, c.name, 'gli incontri di casa')),
    ...['europa', 'messico', 'usa', 'medio', 'asia', 'resto', 'mondo'].map((id) => song(id, RING, 96, zone(id).name, 'gli incontri del giro del mondo')),
    ...['miniera', 'casino', 'arsenale'].map((id) => song(id, RING, 96, hall(id).name, `l’incontro di ${hall(id).city}`)),
  ]],
  ['Gli altri suoni', [
    finisher('carillon', ['power', 'call_upper', 'key', 'tine']), finisher('saracinesca', ['power', 'call_hook', 'shutter', 'slam']),
    { say: 'Mossa speciale pronta', when: 'quando compare il suo pulsante', on: 'ring', act: deed('move', Object.keys(MOVES)[0]) },
    { say: 'Mossa finale pronta', when: 'quando puoi chiudere l’incontro', on: 'ring', act: deed('finish', 'carillon') },
    { say: 'Il colpo firma dell’avversario', when: 'poco prima che lo lanci', on: 'ring', act: [tell({ ev: 'signature', name: '', tip: '' })], sec: 7 },
    { say: 'Un potenziamento', when: 'quando ne usi uno durante l’incontro', on: 'ring', act: [tell({ ev: 'boost', who: 'p', id: 'vita' })] },
    { say: 'Un tasto in mezzo all’incontro', when: 'nella pausa, o all’angolo', on: 'hall', act: play("'press', { v: 0.45 }") },
    { say: 'Da un tasto all’altro', when: 'nel menu, con una tastiera o un controller', on: 'hall', act: ui('move') },
  ]],
];
/** The moments of a fight that have a sound and no card, because it is that of another one, a little louder, faster or slower: and of which. */
export const SAME = [[/^(enter|roar|stun|getup)$/, 'Il boato'], [/^faceoff$/, 'Il timbro'], [/^mind$/, 'Il pugno è carico'], [/^(shove|fizzle)$/, 'Schivata'], [/^(finisher|sealed)$/, REST.at(-1)[1][0].say]];
/** The sounds that are in neither film, and why. */
export const LEFT_OUT = [[/^(n_|i_|m\d)/, 'one note of one instrument: it is heard in the music'], [/^u_buy$/, 'nobody in the game asks for it: who buys hears the coins']];
/** The cards of a film, with their numbers. */
export const FILMS = { suoni: { name: 'OATH-suoni', chapters: CHAPTERS }, musiche: { name: 'OATH-musiche', chapters: REST, more: true } };
export const cards = (film) => { const list = (ch) => ch.flatMap(([chapter, l]) => l.map((c) => ({ chapter, ...c }))), k = FILMS[film].more ? list(CHAPTERS).length : 0, l = list(FILMS[film].chapters); return l.map((c, i) => ({ n: k + i + 1, of: k + l.length, ...c })); };
/** What is written on the first card and on the last one. */
export const WORDS = {
  first: { suoni: ['Tutti i suoni del gioco', 'Ascolta prima con le cuffie, poi senza.', 'Scrivimi i numeri che non ti piacciono, e perché: troppo forte, troppo piano, finto, fastidioso.'], musiche: ['Le altre musiche e gli altri suoni', 'Ascolta prima con le cuffie, poi senza.', 'Scrivimi i numeri che non ti piacciono, e perché.'] },
  last: ['Scrivimi i numeri', 'Se vanno bene tutti, scrivimi: tutti.'],
};

// ---- the tapes --------------------------------------------------------------------------------------------------------------------------------------
const grid = (s) => Math.ceil(s * FPS - 1e-6) / FPS, SLOT = 3;
/** The picture of a tape from which is heard what has been asked for at second t: the one before it, because the recorder lets the game take the two steps of a picture, and only then the tape goes on. */
export const spot = (t) => Math.round((LEAD + t) * FPS) - 1;
const ONLY = (l) => [`const S = g.sound, P = S.play; S.play = (n, o) => (${JSON.stringify(l)}.includes(n) ? P.call(S, n, o) : null); S.__all = P;`, 'g.sound.play = g.sound.__all;'];
/** What is asked of the game while a card is played alone, from its moment on. */
export const acts = (c) => { const [on, off] = c.lets ? ONLY(c.lets) : [], sec = c.sec || SLOT; return [...(on ? [[0, on]] : []), ...(c.live ? [[0, 'g.paused = false;']] : []), ...c.act, ...(c.live ? [[c.live, 'g.paused = true;']] : []), ...(off ? [[sec - 1 / FPS, off]] : [])]; };
/** The tapes that a film needs, each a shot of film.mjs: one for each place, with all the cards that are played there one after the other, and one for every moment that is its own. In the order in which one goes through the game: the menu, the gym, the ring, another boxer. */
export function tapes(list) {
  const out = []; for (const id of Object.keys(PLACES)) { const mine = list.filter((c) => c.on === id); if (!mine.length) continue; let t = 0; const A = [[-LEAD, 'g.paused = true; g.sound.alone = true; g.sound.night.said = {};']], at = []; for (const c of mine) { at.push([c.n, t, c.sec || SLOT]); for (const [s, f] of acts(c)) A.push([+(t + s).toFixed(4), f]); t = grid(t + (c.sec || SLOT)); } out.push({ at, shot: { id: `${id}-${mine[0].n}`, ...PLACES[id], n: Math.round(t * FPS), lead: LEAD, tail: 0, acts: A } }); }
  for (const c of list) if (c.shot) out.push({ at: [[c.n, 0, c.sec]], shot: { id: `card-${c.n}`, lead: LEAD, tail: 0, ...c.shot, n: Math.round(c.sec * FPS) } }); const turn = ({ save, night, fight, drill }) => (save ? 4 : night ? 3 : fight ? 2 : drill ? 1 : 0); return out.sort((a, b) => turn(a.shot) - turn(b.shot));
}
/** The tapes, one after the other in one page of the game, because to open it takes longer than all the rest: another one only for another career, for a fight after a fight, or if the one that is there has broken. What does not come out goes to the end and is tried once more there.
 *  Gives what has not come out twice; null: there was no time for all of them. */
async function record(browser, address, list, K, late, say) {
  let v = null, own = '', fault = ''; const shut = async () => { const w = v; v = null; await w?.close(); }, bad = [], todo = list.map((R) => ({ ...R, again: true })), bout = (S) => S.fight || S.night;
  try {
    while (todo.length) {
      if (late()) return null; const R = todo.shift(), { dir, key, shot: S } = R, t = Date.now(), save = JSON.stringify(S.save || {}), lead = Math.round(LEAD * FPS); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      try {
        if (!v || own !== save || (bout(S) && v.fought)) { await shut(); fault = ''; own = save; v = await visit(browser, address, { ...K, save: S.save, own: [reel], exact: true, fail: (m) => { fault ||= m; } }); await v.open(); await v.G.until('all the sounds', () => window.gong.sound.ready, 60); await v.G.ev(() => { window.__calm = window.__each; }); }
        const { G } = v; v.fought = !!bout(S); if (S.drill) await G.page('train'); await reach(G, S); const there = (Date.now() - t) / 1000; await G.ev((o) => window.__reel.begin(o), { lead, n: S.n, tail: 0, seed: 7, acts: (S.acts || []).map(([s, f]) => [s, src(f)]), every: S.every ? src(S.every) : '' });
        for (let i = lead + S.n; i > 0; i -= 60) { await G.ev(async (k) => { while (k-- > 0) await window.__reel.next(false); }, Math.min(60, i)); if (fault) throw new Error(fault); }
        await tape(G, dir, { n: S.n, lead, tail: 0 }); await G.ev(() => { const g = window.gong; window.__each = window.__calm; g.paused = g.sound.alone = false; g.career.s.fight = null; delete g.fightEvent; delete g.gymEvent; delete g.sound.play; }); fs.writeFileSync(path.join(dir, 'key'), key); say(S, there, (Date.now() - t) / 1000);
      } catch (e) { const what = `${S.id}: ${e.message.split('\n')[0]}`; await shut(); if (R.again) { console.log(`${what}: once more at the end`); todo.push({ ...R, again: false }); } else bad.push(what); }
    }
    return bad;
  } finally { await shut(); }
}
/** When a piece of music is stopped for a moment while it is recorded, for the band to put down what comes next: every four hundredths of a second, and never at its very end, where the recorder would wait for ever. */
export const stops = (sec) => Array.from({ length: Math.ceil(sec / 0.04 - 1e-6) }, (_, i) => i * 0.04);
/** Pieces of music, each from the sixteenth where it has something to say, by the class of the game with the volumes that it is born with, that are those of a new phone: in an empty page, a tape for each. */
async function songs(browser, address, list) {
  const p = await (await browser.newContext({ serviceWorkers: 'block' })).newPage(), out = [];
  try {
    await p.goto(`${address}film`); await p.setContent(/<script type="importmap">.*?<\/script>/s.exec(fs.readFileSync(path.join(WEB, 'index.html'), 'utf8'))[0]);
    await p.evaluate(async () => { const { Sound } = await import('/src/audio.js'); let s = 56; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const S = (window.__S = new Sound()); await new Promise((r) => { S.onready = r; S.prepare(); }); });
    for (const { song, heat, step, sec } of list) out.push(Buffer.from(await p.evaluate(async ([song, heat, step, sec, RATE, at]) => {
      const S = window.__S, PRE = 0.25, c = new OfflineAudioContext(2, Math.round((PRE + sec) * RATE), RATE); Object.defineProperty(c, 'state', { get: () => 'running' }); S.ctx = c; if (S.raw.length) for (const [n, o] of S.raw.splice(0)) { S.ctx = c; if (n === 'c_murmur') continue; S.put(n, o); }
      S.night = new S.night.constructor(S); S.wire(c, c.destination); S.want = S.song = song; S.heat = S.target = heat; S.next = PRE; S.night.turn(null, song, PRE, 0); S.step = step;
      const stops = at.map((t) => c.suspend(PRE + t)); S.tickSong(); const tape = c.startRendering(); for (const here of stops) { await here; S.tickSong(); c.resume(); }
      const b = await tape, L = b.getChannelData(0).subarray(PRE * RATE), R = b.getChannelData(1).subarray(PRE * RATE), o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = L[i]; o[i * 2 + 1] = R[i]; } const u = new Uint8Array(o.buffer); let z = ''; for (let i = 0; i < u.length; i += 32768) z += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(z);
    }, [song, heat, step, sec, RATE, stops(sec)]), 'base64')); return out;
  } finally { await p.context().close(); }
}

// ---- from the tapes to the film -----------------------------------------------------------------------------------------------------------------------
const HUSH = db(-62), LOW = db(-56), STEP = 240; // under this nothing is left of a sound; under this nobody hears it any more; how many samples are looked at together, five thousandths of a second
const crest = (a, i) => { let m = 0; for (let j = i * 2; j < Math.min(a.length, (i + STEP) * 2); j++) m = Math.max(m, Math.abs(a[j])); return m; };
/** What is heard of a card: of one that is played alone from its first moment to where nothing is left of it, of the others as long as it says, coming in and going away softly. a: the tape; from: the second of it where the card begins. */
export function piece(c, a, from, sec) {
  const s = Math.round(from * RATE), n = Math.round(sec * RATE), alone = c.on && !c.long; let b = a.slice(s * 2, (s + (alone ? n : Math.round((c.long || c.sec) * RATE))) * 2), into = 0.03, out = c.song ? 0.7 : 0.3;
  if (alone) { let i = 0, k = Math.floor(n / STEP) - 1; while (i < k && crest(b, i * STEP) < HUSH) i++; if (i === k) throw new Error(`${c.n}, «${c.say}»: nothing is heard`); if (crest(b, k * STEP) >= HUSH) throw new Error(`${c.n}, «${c.say}»: it goes on after its ${sec} s`); while (crest(b, k * STEP) < HUSH) k--; b = b.slice(i * STEP * 2, (k + 2) * STEP * 2); into = 0; out = 0.005; }
  const N = b.length / 2, I = into * RATE, O = out * RATE; for (let i = 0; i < N; i++) { const k = Math.min(1, into && !c.song ? i / I : 1, (N - 1 - i) / O); b[i * 2] *= k; b[i * 2 + 1] *= k; } return b;
}
const secs = (b) => b.length / 2 / RATE;
/** How long what is heard on a card is: dur, to where it is lost in the noise of a room, and what is left of it dies away in the silence that comes after; body, the sound itself, without what the hall sends back of it, that goes on for a second and says nothing new. */
export function measure(c, b) { if (!c.on || c.long) return { dur: secs(b), body: secs(b) }; const e = Array.from({ length: Math.floor(b.length / 2 / STEP) }, (_, i) => crest(b, i * STEP)), last = (v) => ((e.findLastIndex((x) => x > v) + 1) * STEP) / RATE; return { dur: Math.max(last(LOW), secs(b) - AFTER), body: last(Math.max(...e) * db(-30)) }; }
/** Where everything is, in pictures: from, len: the card; at: where its sound begins, twice if it is short; long: seconds from its first moment to its last one. */
export function lay(list, first = 4, last = 4) { let k = Math.round(first * FPS); const out = list.map((c) => { const twice = !c.live && !c.shot && !c.song && c.body < SHORT, long = c.dur + (twice ? AGAIN : 0), from = k, len = Math.round(BEFORE * FPS) + Math.ceil(long * FPS) + Math.round(AFTER * FPS), at = [from + Math.round(BEFORE * FPS)]; if (twice) at.push(at[0] + AGAIN * FPS); k += len; return { ...c, from, len, at, long }; }); return { list: out, total: k + Math.round(last * FPS) }; }

/** The wave of a card, in dots of the film: where it is, how tall, and its bars, with the step from one to the next. */
const WAVE = { x: 68, y: 1424, h: 300, bars: 63, step: 15, looks: 21 };
/** The shape of what is heard on a card: how tall each bar is, 0 to 1, on one scale of decibels for all the cards, so a soft sound is a low one. */
export const shape = (o, c) => { const i0 = Math.round((c.at[0] / FPS) * RATE), w = Math.max(1, Math.round((c.long * RATE) / WAVE.bars)); return Array.from({ length: WAVE.bars }, (_, k) => { let m = 0; for (let i = i0 + k * w; i < i0 + (k + 1) * w; i++) m = Math.max(m, Math.abs(o[i * 2] || 0), Math.abs(o[i * 2 + 1] || 0)); return Math.max(0, Math.min(1, (20 * Math.log10(m + 1e-9) + 60) / 60)); }); };
/** How many times the wave of a card changes while it is heard, its bars lighting up from the left; and how many of those there have been in its picture k. */
export const looks = (c) => Math.max(1, Math.min(WAVE.looks, Math.ceil(c.long * FPS))), lit = (c, k) => Math.max(0, Math.min(looks(c), Math.ceil(((k - (c.at[0] - c.from) + 1) / FPS / c.long) * looks(c) - 1e-6)));
const dots = (x) => `${x / CUTS.tall.scale}px`;
const LOOK = `html, body { background: #060403 !important; } main { position: absolute; inset: 0; padding: 4.6rem 2.72rem 0; overflow: hidden; background: radial-gradient(130% 62% at 12% 0%, #2b1b0d 0%, #0e0906 52%, #060403 100%); }
  h2 { position: relative; isolation: isolate; display: inline-block; margin-left: -2.72rem; padding: .5rem 2.4rem .8rem 2.72rem; font: 400 2.8rem/1 var(--disp); text-transform: uppercase; color: var(--ink); } h2::before { content: ''; position: absolute; z-index: -1; inset: 0 0 0 -4rem; background: var(--gilt); transform: skewX(var(--cut)); transform-origin: 0 100%; }
  .n { margin: 4.4rem 0 0 -.4rem; display: flex; align-items: flex-end; gap: 1.8rem; } .n b { font: 400 21rem/.76 var(--disp); color: var(--gold); letter-spacing: .015em; } .n span { font: 700 2.6rem/1 var(--txt); color: var(--dim); padding-bottom: .2rem; }
  h1 { margin-top: 3.2rem; font: 400 5rem/1 var(--disp); text-transform: uppercase; text-wrap: balance; color: var(--paper); } .when { margin-top: 1.2rem; font: 500 2.9rem/1.16 var(--txt); color: var(--dim); text-wrap: balance; }
  .wave { position: absolute; left: ${dots(WAVE.x)}; top: ${dots(WAVE.y)}; height: ${dots(WAVE.h)}; display: flex; align-items: center; } .wave i { flex: none; width: ${dots(WAVE.step - 4)}; margin-right: ${dots(4)}; height: calc(${dots(8)} + var(--h) * ${dots(WAVE.h - 8)}); background: #5b4520; } .on .wave i { background: var(--hi); }
  main.talk { display: flex; flex-direction: column; justify-content: center; gap: 2.8rem; padding: 0 3rem 3rem; } main.talk h1 { font-size: 7.2rem; line-height: .96; color: var(--gold); margin: 0; text-wrap: wrap; } main.talk p { font: 500 3.7rem/1.2 var(--txt); color: var(--paper); text-wrap: pretty; }`;
const face = (c) => `<main><h2>${c.chapter}</h2><p class="n"><b>${c.n}</b><span>di ${c.of}</span></p><h1>${c.say}</h1><p class="when">${c.when}</p><div class="wave">${c.bars.map((h) => `<i style="--h:${h.toFixed(3)}"></i>`).join('')}</div></main>`, tied = (x) => x.replace(/(?<=^| )(\p{L}|troppo) /gu, '$1\u00a0'), says = ([h, ...p]) => `<main class="talk"><h1>${tied(h)}</h1>${p.map((x) => `<p>${tied(x)}</p>`).join('')}</main>`; // tied: a word of one letter does not stay alone at the end of a line
const drawn = (dir, html) => ['dark', 'light'].map((k) => path.join(dir, `${sha(JSON.stringify([LOOK, html, CUTS.tall]))}-${k}.png`));
/** The cards, by the browser, with the type and the colours of the menus: each of them with its wave dark, and alight. Those that are there are not made again. The words have to fit: over the wave, and in the width. */
async function draw(browser, address, pages, dir) {
  fs.mkdirSync(dir, { recursive: true }); const K = CUTS.tall, c = await browser.newContext({ viewport: { width: K.view[0], height: K.view[1] }, deviceScaleFactor: K.scale, serviceWorkers: 'block' }), p = await c.newPage(), bad = [];
  try {
    await p.goto(`${address}film`); await p.setContent(`<!DOCTYPE html><html><head><link rel="stylesheet" href="${address}css/style.css"><link rel="stylesheet" href="${address}css/menu.css"><style>${LOOK}</style></head><body><div id="ui"></div></body></html>`, { waitUntil: 'load' }); await p.evaluate(async () => { await Promise.all(['40px Punch', '500 20px "Barlow Condensed"', '700 20px "Barlow Condensed"'].map((f) => document.fonts.load(f))); await document.fonts.ready; });
    for (const html of pages) for (const [i, f] of drawn(dir, html).entries()) {
      if (fs.existsSync(f)) continue; const tight = await p.evaluate(([html, on]) => { const U = document.getElementById('ui'); U.innerHTML = html; U.className = on ? 'on' : ''; const W = U.querySelector('.wave'), low = W ? W.getBoundingClientRect().top - 8 : innerHeight - 64, all = [...U.querySelectorAll('h1, h2, p, span')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }); return all.some((r) => r.right > innerWidth - 12 || r.left < 0 || r.bottom > low || r.top < 36); }, [html, i]);
      if (tight && !i) bad.push(`the words do not fit: ${html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`); await p.screenshot({ path: `${f}~`, type: 'png' }); fs.renameSync(`${f}~`, f);
    } return bad;
  } finally { await c.close(); }
}
/** The pictures of a card, from the two that the browser has drawn: the wave dark, then alight up to a certain point, n times further. Beside those two; they are not made again. */
function light([dark, on], n) {
  const { x, y, h, step, bars } = WAVE, dir = `${dark.slice(0, -9)}-${n}`, ks = Array.from({ length: n + 1 }, (_, k) => k), file = (k) => path.join(dir, `${String(k).padStart(3, '0')}.jpg`); if (fs.existsSync(dir)) return ks.map(file); fs.rmSync(`${dir}~`, { recursive: true, force: true }); fs.mkdirSync(`${dir}~`, { recursive: true });
  slow(['-i', dark, '-i', on, '-filter_complex', ks.map((k) => (k ? `[1:v]crop=${Math.round((k * bars) / n) * step}:${h}:${x}:${y}[c${k}];[0:v][c${k}]overlay=${x}:${y}:format=gbrp[o${k}]` : '[0:v]null[o0]')).join(';'), ...ks.flatMap((k) => ['-map', `[o${k}]`, '-frames:v', 1, '-update', 1, '-q:v', 2, file(k).replace(dir, `${dir}~`)])]); fs.renameSync(`${dir}~`, dir); return ks.map(file);
}

const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** One number for all the film: as loud as films are, or as much as its highest crest allows once it is in there. AAC makes the crests higher, and by how much only trying says: the sound is made as the film will have it, alone. */
export const AAC = ['-c:a', 'aac', '-b:a', '256k'];
function level(o, file) {
  const raw = `${file}.f32`, wav = `${file}.wav`, trial = `${file}.m4a`, from = ['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', raw]; fs.writeFileSync(raw, Buffer.from(o.buffer)); const M = loudness(from); let gain = Math.min(LOUD - M.I, PEAK - M.peak);
  for (let i = 0, over = 1; i < 5 && over > 0; i++) { slow([...from, '-af', `volume=${gain.toFixed(2)}dB`, '-c:a', 'pcm_s24le', wav]); slow(['-i', wav, ...AAC, trial]); over = loudness(['-i', trial]).peak - PEAK; if (over > 0) gain -= over + 0.05; }
  fs.rmSync(raw); fs.rmSync(trial); return { wav, gain, less: LOUD - M.I - gain };
}

async function main() {
  const args = process.argv.slice(2), m = args.findIndex((x) => /^minutes=[\d.]+$/.test(x)), minutes = m < 0 ? 0 : +args.splice(m, 1)[0].slice(8), [out, film = 'suoni'] = args; if (!out || !FILMS[film]) { console.error(`listen.mjs <folder> [${Object.keys(FILMS).join('|')}] [minutes=4.5]`); return 1; } if (stale()) { console.error(stale()); return 1; }
  const V = version(fs.readFileSync(path.join(WEB, 'src/version.js'), 'utf8')), all = cards(film), base = path.join(out, 'tapes'), end = minutes ? Date.now() + minutes * 6e4 : Infinity, late = () => Date.now() > end, K = { view: CUTS.tall.view, scale: 1 }, bad = [], heard = new Map(), pieces = new Map(); fs.mkdirSync(base, { recursive: true });
  let B = null, host = null; const web = async () => { host ||= await serve(); B ||= await browse(); return [B, host.at]; }, shut = async () => { await B?.close(); host?.close(); B = host = null; }, more = (what) => { console.log(`${film}  ${what}: the same line again goes on from here`); return 75; };
  try {
    // what the game plays, a tape at a time
    const list = tapes(all); for (const R of list) Object.assign(R, { dir: path.join(base, R.shot.id), key: sha(JSON.stringify([KEY, V, K, R.shot])) }); const there = (R) => read(path.join(R.dir, 'key')) === R.key && fs.existsSync(path.join(R.dir, 'shot.json'));
    const need = list.filter((R) => !there(R)); if (need.length) { const l = await record(...(await web()), need, K, late, (S, a, b) => console.log(`${film}  ${S.id}: ${(S.n / FPS).toFixed(1)} s of sound, ${a.toFixed(0)} s to get there and ${(b - a).toFixed(0)} to record it`)); if (!l) return more('there are tapes to record'); if (l.length) { console.error(`NO  ${l.join('\n    ')}`); return 1; } }
    const tunes = all.filter((c) => c.song), tune = (c) => path.join(base, `song-${sha(JSON.stringify([KEY, V, c.song, c.heat, c.step, c.sec]))}.f32`), miss = tunes.filter((c) => !fs.existsSync(tune(c))); if (miss.length) { if (late()) return more('the music is not there'); const l = await songs(...(await web()), miss); miss.forEach((c, i) => fs.writeFileSync(tune(c), l[i])); console.log(`${film}  ${miss.length} pieces of music`); }
    // what is heard of each card, and what the game has called it
    for (const c of tunes) { pieces.set(c.n, piece(c, floats(tune(c)), 0, c.sec)); heard.set(c.n, [c.song]); }
    for (const R of list) {
      const a = floats(path.join(R.dir, 'sound.f32')), log = JSON.parse(read(path.join(R.dir, 'shot.json'))).log; for (const [n, t, sec] of R.at) {
        const c = all.find((x) => x.n === n), k0 = spot(t), k1 = k0 + Math.round((c.long || sec) * FPS), l = [...new Set(log.map(([k, ev]) => [k + LEAD * FPS, ev]).filter(([k, ev]) => ev[0] === '~' && k >= k0 - (c.on ? 0 : 8) && k < k1).map(([, ev]) => ev.slice(1)))], loops = (c.hears || []).filter((x) => /^(c_murmur|a_aria|a_mare)$/.test(x)); heard.set(n, [...l, ...loops]);
        for (const x of c.hears || []) if (!l.includes(x) && !loops.includes(x)) bad.push(`${n}, «${c.say}»: no ${x}`); try { pieces.set(n, piece(c, a, k0 / FPS, sec)); } catch (e) { bad.push(e.message); pieces.set(n, new Float32Array(960)); }
      }
    }
    const L = lay(all.map((c) => ({ ...c, ...measure(c, pieces.get(c.n)) }))), total = L.total / FPS, o = new Float32Array(Math.round(total * RATE) * 2); for (const c of L.list) for (const at of c.at) { const i0 = Math.round((at / FPS) * RATE) * 2, b = pieces.get(c.n); for (let i = 0; i < b.length; i++) o[i0 + i] += b[i]; } if (total > MOST) bad.push(`${total.toFixed(1)} s, more than ${MOST}`);
    // the pictures
    for (const c of L.list) c.html = face(Object.assign(c, { bars: shape(o, c) })); const ends = [says(WORDS.first[film]), says(WORDS.last)], pages = [ends[0], ...L.list.map((c) => c.html), ends[1]], dir = path.join(out, 'cards'), strip = path.join(out, 'strip'), files = []; if (pages.some((h) => drawn(dir, h).some((f) => !fs.existsSync(f)))) bad.push(...(await draw(...(await web()), pages, dir))); await shut();
    fs.rmSync(strip, { recursive: true, force: true }); fs.mkdirSync(path.join(strip, 'all'), { recursive: true }); const [head, foot] = ends.map((h) => light(drawn(dir, h), 0)[0]); for (const c of L.list) c.pics = light(drawn(dir, c.html), looks(c));
    for (let k = 0; k < L.total; k++) { const c = L.list.find((x) => k >= x.from && k < x.from + x.len), f = c ? c.pics[lit(c, k - c.from)] : k < L.list[0].from ? head : foot; files.push(f); fs.linkSync(f, path.join(strip, 'all', `${String(k + 1).padStart(5, '0')}.jpg`)); }
    const file = path.join(out, `${FILMS[film].name}.mp4`), { wav, gain, less } = level(o, file); join({ all: path.join(strip, 'all'), sound: wav, file }); fs.rmSync(wav);
    const e = wrong(file, CUTS.tall.size, L.total), size = e.q.format.size; bad.push(...e.filter((x) => !/LUFS/.test(x))); if (size > WEIGHT) bad.push(`${size} bytes, more than ${WEIGHT}`);
    // beside it: the cards on a sheet, and the list
    const cols = 10, pics = [files[0], ...L.list.map((c) => files[c.at[0] + Math.floor((c.long * FPS) / 2)]), files.at(-1)], tmp = path.join(strip, 'sheet'); fs.mkdirSync(tmp); pics.forEach((f, i) => fs.linkSync(f, path.join(tmp, `${String(i + 1).padStart(3, '0')}.jpg`)));
    slow(['-i', path.join(tmp, '%03d.jpg'), '-vf', `scale=324:576,pad=332:584:4:4:black,tile=${Math.min(cols, pics.length)}x${Math.ceil(pics.length / cols)}`, '-frames:v', 1, '-q:v', 3, path.join(out, film === 'suoni' ? 'cards.jpg' : `cards-${film}.jpg`)]); fs.rmSync(strip, { recursive: true });
    if (!bad.length) for (const d of new Set([head, foot, ...L.list.flatMap((c) => c.pics)].map((f) => path.dirname(f)))) fs.rmSync(d, { recursive: true }); // alight step by step they weigh, and are made again without a browser: of each card the two that it has drawn stay
    const rows = L.list.map((c) => `${String(c.n).padStart(3)}  ${clock(c.at[0] / FPS)}  ${c.say} (${c.when})  [${heard.get(c.n).join(' ')}]`), book = path.join(out, 'elenco.txt'), title = (f) => `${FILMS[f].name}.mp4`, was = read(book).split(/\n{2,}/).map((x) => x.trimEnd()).filter((x) => x && !x.startsWith(title(film))); fs.writeFileSync(book, [...was, `${title(film)}\n${rows.join('\n')}`].sort((a, b) => (a.startsWith(title('suoni')) ? -1 : b.startsWith(title('suoni')) ? 1 : 0)).join('\n\n') + '\n');
    console.log(`${bad.length ? 'NO ' : 'ok '} ${file}  ${all.length} sounds, ${total.toFixed(1)} s, ${(size / 1e6).toFixed(1)} MB, ${e.L.I} LUFS, ${e.L.peak} dBTP, all of it ${Math.abs(gain).toFixed(1)} dB ${gain < 0 ? 'softer' : 'louder'} than in the game${less > 0.05 ? `: ${less.toFixed(1)} less than ${LOUD} LUFS would want, for its highest crest` : ''}${bad.length ? `\n  ${bad.join('\n  ')}` : ''}`); return bad.length ? 1 : 0;
  } finally { await shut(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().then((c) => process.exit(c), (e) => { console.error(e.stack); process.exit(1); });
