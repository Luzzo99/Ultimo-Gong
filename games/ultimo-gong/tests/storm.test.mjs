// Two friends, two phones, a real server and the ring of the game, and everything that can go wrong on the way, drawn by lot: lines that fall for a moment or for long, one or both together, pages loaded again, another app in front, a guest who leaves before the bell, a server that begins again.
// Once things have been quiet for a while, what each glass shows must be what the server has. The same number makes the same evening. The six of every run are those that found faults which were on nobody's list. More of them: STORM=1-200 node --test tests/storm.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTS, FIGHTS, SITS, T, W, fall, floor, note, real } from './hall.mjs';

const { mulberry } = await import('../web/src/gear.js'), EVENINGS = (process.env.STORM || '1,4,7,9,11,13').split(',').flatMap((x) => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }), LONG = +(process.env.LONG || 60), all = {}, one = (k) => { all[k] = (all[k] || 0) + 1; };

/** So many seconds of them. What it gives back: each thing that was wrong, with what had happened just before. */
async function evening(t, seed) {
  const r = mulberry(seed), any = (l) => l[Math.floor(r() * l.length)], from = (a, b) => a + r() * (b - a), start = await real(t, { roundTime: any([12, 20, 40]), rounds: any([2, 3, 4]) }), { H, A, B } = start, code = A.F.s.code, t0 = T, told = [], wrong = [], both = [A, B], once = new Set();
  let R = start.R, phase = '', since = T; const at = () => ((T - t0) / 1000).toFixed(1), say = (x) => told.push(`${at()} ${x}`), bad = (P, what, got, want) => { const k = P.nick + what; if (!once.has(k) && once.add(k)) wrong.push(`evening ${seed}, ${at()} s, ${P.nick}: ${what}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}\n  ${told.slice(-12).join('\n  ')}`); };
  /** The words over the ring, and the next fight that he is given: they are written down. */
  const wear = (P) => { P.card = null; P.words = ''; P.ready_ = 0; P.stage = 'ring'; P.home = T; P.app.fight = (id, card) => { P.card = card; }; P.app.hud.hint = (x, ms) => { P.words = x; P.till = T + ms; }; P.app.hud.hush = () => { P.words = ''; }; };
  A.nick = 'Nino'; B.nick = 'Malik'; A.seat = 'p'; B.seat = 'f'; for (const P of both) { wear(P); P.home = P.wake = P.odd = P.tapped = 0; P.long = {}; }

  /** What a person does, and his phone by itself: the line comes back, the page opens again, the ring is put together, he gets up, chooses, wants the rematch. */
  const tend = (P) => {
    if (P.w.cut && T > P.mendAt) { P.mend(); P.home = T; say(`the line of ${P.nick} is back`); }
    if (P.wake) { if (T < P.wake) return; P.wake = 0; if (P.ring) delete P.ring.update; if (P.F.s) P.away(false); P.home = T; say(`${P.nick} has the game in front again`); }
    if (P.stage === 'out') { if (T > P.due) { P.stage = 'door'; P.card = null; P.due = T + 25000; P.join(code); } return; }
    if (P.card) { if (!P.F.s?.match) P.card = null; else if (!P.ready_) { P.ready_ = T + from(200, 2300); P.ring = null; } else if (T > P.ready_) { H.ring(P); wear(P); P.ready(); say(`${P.nick} is in the ring`); } return; }
    if (P.stage === 'door') { if (P.F.s?.phase === 'result') { P.stage = 'page'; P.home = T; say(`${P.nick} finds the page of the result`); } else if (T > P.due) { P.stage = 'lost'; if (R.state === 'playing') bad(P, 'does not get back in', P.page?.[0], 'the ring'); } return; }
    if (P.ring && P.F.s && !P.F.s.match) { P.ring = null; P.stage = 'alone'; say(`${P.nick} is alone`); if (P.F.s.phase !== 'lobby') bad(P, 'his guest has left', P.F.s.phase, 'lobby'); }
    const S = P.F.s; if (!S?.match) return; if (P.ring && P.rise && !P.lazy && S.match.phase === 'count' && T - P.tapped > 75) { P.tapped = T; P.side = !P.side; S.match.tap(P.side ? 'R' : 'L'); }
    if (S.phase === 'corner' && !S.choice && r() < 0.012) P.F.choose(any(['ice', 'water', 'grit'])); if (S.phase === 'result' && !S.again && R.state === 'over' && P.page?.[0] === 'result' && r() < 0.01) { say(`${P.nick} wants the rematch`); P.F.again(); } if (P.app.sheet && r() < 0.03) P.app.sheet = false;
  };
  const here = (P) => P.ring && !P.w.cut && !P.wake && T - P.home > 1700;
  /** This glass, against what the server has. */
  const look = (P) => {
    const m = R.match, S = P.F.s, calm = T - since; if (R.state === 'waiting' && P === A && S?.match && !(S.phase === 'result' && S.left) /* it is said there too */ && calm > 2000 && !P.w.cut && !P.wake && P.stage !== 'out' && T - P.home > 1700) bad(P, 'his guest has left', S.phase, 'the page where one waits'); if (!S || !here(A) || !here(B)) return; if (R.state === 'over') { if (calm > 9000 && T - P.home > 9000 && P.page?.[0] !== 'result') bad(P, 'it is over', P.page?.[0], 'the page of the result'); return; } if (R.state !== 'playing' || calm < 1300) return;
    const mine = m.count?.who === P.seat, want = { ...(m.phase === 'fight' ? FIGHTS : m.phase === 'break' ? calm > 2600 && { ...SITS, number: 0, rise: false, muffled: false } : m.phase === 'count' && !m.count.up && { ...COUNTS, mine: mine ? 'down' : 'up', his: mine ? 'up' : 'down', rise: mine && !m.count.tko }) }; if (P.app.sheet) delete want.hands; if (!want.rule) return; one('looks');
    const b = P.ring, M = S.match, man = (x) => (x.fall ? 'down' : x.hold === 'sit' ? 'sits' : 'up'), got = { number: P.said, rule: M.phase, page: S.phase, mode: P.app.mode, corner: P.page?.[0] === 'corner', ring: b.mode, scene: b.cine?.k || '', mine: man(b.a), his: man(b.b), rise: !!P.rise, hands: P.app.input.on, muffled: !!P.muffled, note: note(P) }, odd = Object.keys(want).filter((k) => got[k] !== want[k]), of = (o) => Object.fromEntries(odd.map((k) => [k, o[k]]));
    P.odd = odd.length ? P.odd + 1 : 0; if (P.odd === 15) bad(P, `the glass, in ${m.phase}`, of(got), of(want)); if (odd.length) return; const me = m[P.seat], foe = m[P.seat === 'p' ? 'f' : 'p'], long = (k, no, got, want) => { P.long[k] = no ? (P.long[k] || 0) + 1 : 0; if (P.long[k] === 20) bad(P, k, got, want); };
    long('the clock', m.phase === 'fight' && Math.abs(M.time - m.time) > 0.6, M.time, m.time); long('the round', M.round !== m.round, M.round, m.round); long('the strength of the two', Math.abs(M.p.hp - me.hp) > 12 || Math.abs(M.f.hp - foe.hp) > 12, [M.p.hp, M.f.hp], [me.hp, foe.hp]); long('the seconds of the corner', m.phase === 'break' && Math.abs(S.ends - R.until) > 600, S.ends - T, R.until - T); if (m.phase === 'fight' && P.words && P.till > T && P.words.startsWith(W.net.ready(P === A ? 'Malik' : 'Nino'))) bad(P, 'the words of before the bell', P.words, '');
  };
  /** Time goes on. false: the room is empty. */
  const run = (s) => { for (let i = 0; i < s * 20; i++) { H.run(0.05); const X = H.room(code); if (!X) return false; R = X; const m = R.match, k = `${R.state} ${m?.phase} ${m?.round} ${m?.count?.who || ''}${m?.count?.up ? ' up' : ''}`; if (k !== phase) { if (/count/.test(k) && !/count/.test(phase)) one('counts'); if (/break/.test(k)) one('corners'); if (/^over/.test(k)) one('ends'); phase = k; since = T; say(`the server: ${k}${R.end ? ` ${R.end.why}` : ''}`); } for (const P of both) { tend(P); look(P); } } return true; };
  const down = (P, ms) => { P.mendAt = T + ms; if (r() < 0.7) { one('falls'); say(`the line of ${P.nick} falls for ${Math.round(ms)} ms, and the server does not know it`); fall(P); } else { one('cuts'); say(`the line of ${P.nick} is cut for ${Math.round(ms)} ms`); P.cut(); } };

  for (run(0.5); T - t0 < LONG * 1000 && H.room(code); ) {
    const x = r(), P = any(both), O = P === A ? B : A, m = R.match, S = P.F.s, fights = R.state === 'playing' && m.phase === 'fight', in_ = P.ring && !P.w.cut && !P.wake && S?.match;
    if (R.state === 'loading' && B.F.s && !B.w.cut && !B.wake && B.stage !== 'out' && r() < 0.3) { one('leaves'); if (!A.w.cut && !A.wake && A.stage !== 'out' && r() < 0.5) { down(A, from(500, 2500)); run(0.2); } say('Malik leaves before the bell'); B.leave(); B.ring = B.card = null; B.ready_ = 0; B.stage = 'out'; B.due = T + from(500, 4500); }
    else if (P.wake) { /* he sleeps */ }
    else if (x < 0.33) { if (in_ && S.match.phase === 'fight') for (let i = 0; i < 3 && P.F.s?.match; i++) { P.F.s.match.punch(any(['straight', 'hook', 'upper']), any(['L', 'R'])); run(0.12); } }
    else if (x < 0.40) { if (in_) { S.match.guard(true); run(0.3); P.F.s?.match?.guard(false); } }
    else if (x < 0.52 && fights) { floor(R, P.seat); for (const Q of both) Q.lazy = r() < 0.18; run(0.15); if (O.ring) O.F.s?.match?.punch('straight', 'L'); say(`${P.nick} is about to fall`); }
    else if (x < 0.58 && fights) { m.time = from(0.2, 1); say('the round is about to end'); }
    else if (x < 0.71) { if (!P.w.cut && P.stage !== 'out') down(P, r() < 0.15 ? from(3500, 7500) : from(150, 2450)); }
    else if (x < 0.75) { if (!A.w.cut && !B.w.cut && A.ring && B.ring) { one('both'); for (const Q of r() < 0.5 ? [A, B] : [B, A]) { down(Q, from(150, 3150)); run(from(0, 0.7)); } } }
    else if (x < 0.81) { if (P.stage === 'ring' || P.stage === 'page') { one('loads'); say(`${P.nick} loads the page again`); H.phone(P.nick, P); P.stage = 'out'; P.card = null; P.ready_ = 0; P.due = T + from(400, 2400); } }
    else if (x < 0.83) { if (in_ && S.phase === 'fight') P.app.sheet = true; }
    else if (x < 0.89) { if (in_ && (S.phase === 'fight' || S.phase === 'corner')) { one('sleeps'); P.wake = T + (r() < 0.15 ? from(4000, 8000) : from(200, 2800)); say(`${P.nick} has another app in front for ${Math.round(P.wake - T)} ms`); P.away(true); P.ring.update = () => {}; if (r() < 0.3) { P.mendAt = P.wake; fall(P); } } }
    else if (x < 0.895) { one('restarts'); say('the server begins again'); H.restart(); }
    if (!run(r() < 0.3 ? from(0.1, 4.1) : from(0.1, 1))) break;
  }
  if (!H.room(code)) { say('the room is empty'); for (const P of both) { P.mend(); P.wake = 0; if (P.ring) delete P.ring.update; } H.run(12); for (const P of both) if (P.ring && P.F.s && P.F.s.match?.phase !== 'over' && P.F.s.phase !== 'result') bad(P, 'in a ring where nobody is left', P.F.s.phase, 'a page that says it'); }
  return wrong;
}
for (const seed of EVENINGS) test(`two friends and everything that goes wrong on the way, evening ${seed}: once things are quiet, each glass shows what the server has`, async (t) => { const wrong = await evening(t, seed); assert.equal(wrong.length, 0, wrong.join('\n')); });
test('and in those evenings all of it has happened', () => { for (const k of process.env.STORM ? [] : ['looks', 'falls', 'cuts', 'both', 'loads', 'sleeps', 'leaves', 'counts', 'corners', 'ends']) assert.ok(all[k] > 0, `${k}: never`); if (process.env.STORM) console.log(JSON.stringify(all)); });
