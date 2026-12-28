// The main menu, and the pages behind its eight entries. Whatever they say comes from the career; whatever they offer does what it says.
// An empty box in the markup, .sight, tells the camera which part of the page is left for the scene behind it: see aim() in ui.js.
import { dots, T } from './text.js';
import { ALL, CIRCUITS, FOES, foe as foeById } from './roster.js';
import { BODIES } from './bodies.js';
import { measure } from './maker.js';
import { flag, profile } from './profile.js';
import { DRILLS, GEAR, NEW, SLOTS, TABS, isFree, item } from './career.js';
import { beat, card as billOf, extras, levelOf, own, purseOf, seen, stop, suits, titles, TOUR, zone, BOOST } from './world.js';
import { CHAPTERS, chapter, HOME, read, SEASON } from './life.js';
import { ALL_OF, deal, open as seasons, PURSE } from './season.js';
import { division, DIVISIONS } from './divisions.js';
import { belts, byWeight, place, records, table, weightOf, weights } from './ranking.js';
import { MATES, matesOf } from './mates.js';
import { esc } from './hud.js';
import { icon, star } from './icons.js';
import { LEVELS } from './games.js';
import { ada, adaAsk, btn, clock, edges, face, head, lessonOf, levelNote, mug, myFace, n1, perks, pick, picture, pieceRow, rankBadge, seg, swatch, tenBars, today } from './bits.js';

export { swatch };

/** The wall of the gym in three parts: boxing, the body (legs and breath), and what is there for a change. Whatever is not named here is in the first one: no exercise is ever without a line. */
const BODY = ['run', 'rope', 'circuit'], REST = ['mitts', 'feet', 'block'], WALL = [DRILLS.filter((k) => !BODY.includes(k) && !REST.includes(k)), BODY, REST];
/** One line of a menu: what it is called, how things are there now, its picture. n: how many things wait there. */
const line = (i, a, t, s, ic, n = '', v = '') => `<button class="mi" data-a="${a}"${v ? ` data-v="${v}"` : ''} style="--i:${i}"><b>${t}${n ? `<u>${n}</u>` : ''}</b><span>${s}</span>${icon(ic)}</button>`;
export const menu = (rows, cls = '') => `<nav class="menu ${cls}" style="--n:${rows.length}">${rows.map((r, i) => line(i, ...r)).join('')}</nav>`;
/** 'Nino Ferraro' on a poster: the last name big, the first one under it. */
export const nameParts = (name) => { const w = String(name).trim().split(/\s+/); return w.length > 1 ? [w.slice(1).join(' '), w[0]] : [w[0] || '', '']; };
export const record = (r) => `${r.w}-${r.l}${r.d ? `-${r.d}` : ''}`, big = (n) => `<i${/^[\d-]{8,}$/.test(n) ? ' class="long"' : ''}>${n}</i>`; // (a long career: a hundred wins, and some draws)
/** What a boxer looks like on paper: whoever he is, one of the roster, a mate of the gym or somebody's own. */
const sheetOf = (f) => (BODIES[f.id] ? { cm: BODIES[f.id][0], kg: BODIES[f.id][1], reach: BODIES[f.id][2] } : null);
const ownSheet = (s) => { const [cm, kg, reach] = measure(s.id || 'p_nino', s.made); return { cm, kg, reach }; }; // the body he has, shaped or not
const num = (n) => String(n).replace('.', ',');

/** The next fight of the career, in the words of a poster. null: nothing is left to win. */
export function nextFight(c) {
  const s = c.s, g = c.goal; if (!g) return null; const f = g.foe, p = g.stop, half = !!(p && s.cup?.id === p.id && s.cup.step > 0);
  if (!p) { const h = CIRCUITS[f.circuit]; return { foe: f, stop: null, place: h.name, rounds: f.rounds, purse: f.purse, kind: '', half: false, away: false, id: f.id }; }
  const b = billOf(p, half ? s.cup.step : 0, levelOf(s, p)), home = p.zone === 'mondo' ? 'italia' : p.zone;
  return { foe: b.foe, stop: p, place: p.city, rounds: b.rounds, purse: purseOf(p), kind: p.kind, half, step: b.step, of: b.of, away: home !== s.at, id: p.id };
}
/** The chapter where the career is, in a word. */
export const called = (s) => T.life.chapters[CHAPTERS[chapter(s)].id][0];
/** What the seasons say of themselves on the page of the career. */
const seasonTile = (s) => { const N = s.season.now; return N ? T.season.tile.on(s.season.won + 1, N.i + 1, ALL_OF) : s.season.won ? T.season.wonAll(s.season.won) : T.season.tile.none; };
/** This shop has no shelf for the five sets and for what costs gems: until it has, they are not in it. */
const onSale = (g) => !NEW.includes(g);
/** What each entry of the main menu says of itself today. */
export function lines(c, { mail = null } = {}) {
  const s = c.s, M = T.menu.say, n = nextFight(c), known = ALL.filter((f) => beat(s, f.id)).length, buy = c.shelf().filter((g) => g.how === 'sale' && onSale(item(g.id)) && !g.now.off), can = buy.filter((g) => !c.hinder(g.id)).length, w = place(s);
  return {
    career: !n ? [called(s), s.season.now ? seasonTile(s) : M.rematch] : [n.kind === 'cup' ? M.cup(n.stop.name) : M.next(n.foe.nick), n.half ? M.half(T.map.round(n.step, n.of)) : n.kind === 'title' ? M.title(n.place) : n.place],
    quick: M.quick(matesOf(s).length + known), multi: mail ? T.menu.post.waits(mail.who?.name) : T.menu.post.title, train: s.sessions ? M.train(s.sessions) : M.trainFree(DRILLS.length), custom: M.custom, rank: M.rank(w.pos), shop: can ? M.shop(can) : buy.length ? M.save(Math.min(...buy.map((g) => g.short))) : M.owned, options: M.options,
  };
}
/** What there is to tell about this career, for the line that runs under the main menu. */
export function news(c) {
  const s = c.s, N = T.menu.news, r = s.rec, n = nextFight(c), w = place(s), won = belts(s).filter((b) => b.me).length, last = s.beaten.at(-1), paper = N.act[s.won.filter((id) => N.act[id]).at(-1)], p = c.prize, out = [];
  if (!s.fights) out.push(N.debut(s.name)); else out.push(N.record(r.w, r.l, r.d, r.ko));
  if (paper) out.push(paper); else if (last && foeById(last)) out.push(N.beaten(foeById(last).nick)); if (s.season.won) out.push(N.seasons(s.season.won)); if (n) out.push(N.waits(n.foe.nick, n.place));
  out.push(w.next ? N.rank(w.pos, w.next.nick, w.next.gap) : N.first); if (won) out.push(N.belts(won)); if (p) out.push(N.prize(p.stars - c.allStars, p.name)); return out;
}

/** Added to Ui: `this` is the interface, see ui.js. */
export const Pages = {
  // ---- the main menu ------------------------------------------------------------------------------------
  /** words: what Ada has to say, or [her words, the action and the word of a button, the badge]; tell: that the career goes on, to whoever thought it was over. */
  hub(words, tell = false) {
    const c = this.c, s = c.s, M = T.menu, mail = this.app.mail?.waiting ? this.app.mail : null, say = lines(c, { mail }), n = nextFight(c), b = c.boxer(), told = news(c), H = this.app.home;
    const note = Array.isArray(words) ? adaAsk(...words) : words ? ada(words) : s.lesson && !s.swipe ? adaAsk(T.lesson.ask, 'lesson', T.lesson.go, T.lesson.news) : tell ? adaAsk(T.map.actAsk, 'map', T.map.actGo, T.map.actNew) : '';
    this.set(`<section class="screen home" data-page="home"><span class="logo" role="img" aria-label="Oath of the Ring"><b><i></i>ath</b><span>of the ring</span></span><span class="purse">${T.pt(s.purse)}</span><div class="sight" aria-hidden="true"></div><div class="note1">${note}</div>
      <button class="strap" data-a="me" aria-label="${esc(T.me.open(s.name))}"><img src="${myFace(s.id)}" alt=""><span><b>${esc(s.name)}</b><small>${T.menu.record(s.rec)}${rankBadge(b.rank.id)}</small></span></button>
      <button class="prime" data-a="career"><i></i>${n ? `<img src="${picture(n.foe.id)}" alt="">` : icon('belt')}<b>${M.career}</b>${say.career.map((t) => `<span>${esc(t)}</span>`).join('')}</button>
      ${menu([['quick', M.quick, say.quick, 'glove'], ['multi', M.multi, mail ? esc(say.multi) : say.multi, 'faces', mail ? 1 : ''], ['train', M.train, say.train, 'bag', s.sessions || ''], ['custom', M.custom, say.custom, 'trunks'], ['rank', M.rank, say.rank, 'cup'], ['shop', M.shop, say.shop, 'tag'], ['options', M.options, say.options, 'gear']])}
      ${H.news ? this.stripOf('news') : this.app.host.strip() || `<div class="crawl"><b>${M.crawl}</b><p style="--d:${Math.round(told.join('').length * 0.17)}s">${['', ' aria-hidden="true"'].map((x) => `<span${x}>${told.map((t) => `${esc(t)}<i>/</i>`).join('')}</span>`).join('')}</p></div>`}</section>`);
  },

  // ---- the career ----------------------------------------------------------------------------------------
  /** The next opponent, side by side with the player, the division where the career is, and the ways into its world. The seasons are one of them for whoever is champion of the world. */
  career() {
    const c = this.c, s = c.s, M = T.menu, C = M.car, n = nextFight(c), b = c.boxer(), z = zone(s.at), won = titles(s).length, fresh = TOUR.some((x) => this.app.atlas.fresh(x)), met = ALL.filter((f) => seen(s, f.id)).length, half = s.cup?.step > 0;
    const ways = menu([['map', T.map.title, `${z.name}. ${won ? C.titles(won) : C.noTitles}`, 'globe', fresh ? T.map.news : ''], ['cups', T.cups.title, half ? T.map.half : T.cups.tile(records(s).cups, 7), 'cup'], ['board', T.board.title, s.beaten.length >= FOES.length ? C.boardDone : C.board(s.beaten.length, FOES.length), 'board'], ['roster', T.roster.title, T.roster.seen(met, ALL.length), 'faces'], ['life', T.life.title, C.book(record(s.rec), s.rec.ko), 'book'], ...(seasons(s) ? [['season', T.season.title, seasonTile(s), 'belt', s.season.won || '']] : [])]), at = division(s), D = T.division;
    const chap = `<button class="chap" data-a="division"><b>${D.names[DIVISIONS[at].id][0]}</b><span>${D.at(at + 1)}</span><i class="bars9" aria-hidden="true">${DIVISIONS.map((_, i) => `<u${i <= at ? ' class="on"' : ''}></u>`).join('')}</i></button>`;
    const go = !n ? btn('season', T.season.name(s.season.won + 1), 'red big wide') : n.away ? btn('mapAt', C.trip(n.place), 'red big wide', n.id) : btn('fight', n.half ? C.resume(T.map.round(n.step, n.of)) : n.kind === 'cup' ? T.map.enter : C.go, 'red big wide', n.id);
    const words = s.lesson && !s.swipe ? T.lesson.ask : s.sessions > 0 && s.fights ? T.adaBefore : n ? n.stop?.ada || n.foe.ada : pick(T.adaHub);
    this.set(`<section class="screen pg career" data-page="career">${head(M.career, 'hub', rankBadge(b.rank.id))}${n ? this.tale({ foe: n.foe, tape: true, sheet: n.stop ? ['mapAt', n.id] : ['foe', n.foe.id], bill: [n.kind === 'cup' ? n.stop.name : n.kind === 'title' ? T.map.belt : T.map.short[n.kind] || '', n.place, T.menu.rounds(n.rounds), `<b>${T.pt(n.purse)}</b>`] }) : `<div class="tale crown"><div class="sight"></div><div class="names"><span><b>${esc(nameParts(s.name)[0])}</b><small>${record(s.rec)}</small></span></div></div>`}
      ${chap}<div class="scroll">${go}${s.lesson && !s.swipe ? adaAsk(words, 'lesson', T.lesson.go, T.lesson.news) : ada(words)}${ways}</div></section>`);
  },
  /** Two names on a poster: the live picture of the player on one side, whoever is in the other corner on the other. foe: null while it is to be drawn by lot.
   *  me: { id, name, sub, ... } when it is not the player's own boxer. tape: the numbers of both. bill: where, how long, for how much. both: the other one is in the live picture too.
   *  worths: the value of the two, when it is not the one of the roster. sheet: [action, value] of the page that tells everything about him. */
  tale({ foe, me = null, sub = '', tape = false, bill = null, both = false, sheet = null, worths = null }) {
    const c = this.c, s = c.s, own1 = me || { name: s.name, id: s.id, rec: record(s.rec), worth: c.boxer().overall }, [big, small] = me ? [me.name, me.sub] : nameParts(s.name), M = T.menu.tape;
    const a = me ? sheetOf(own1) : ownSheet(s), b = foe && sheetOf(foe), row = (l, x, y, u = '', up = 0) => `<div><dt>${l}</dt><dd${up < 0 ? ' class="up"' : ''}>${x}${u}</dd><dd${up > 0 ? ' class="up"' : ''}>${y}${u}</dd></div>`, unit = (u) => `<small>${u}</small>`, sign = (x, y) => Math.sign(y - x);
    const w = worths ? worths[1] : foe && profile(foe).worth, pic = foe && !both ? `<img src="${picture(foe.id)}" alt="">` : icon('dice');
    return `<div class="tale${both ? ' both' : ''}"><div class="sight" aria-hidden="true"></div>${both ? '' : sheet ? `<button class="him" data-a="${sheet[0]}" data-v="${sheet[1]}" aria-label="${esc(T.menu.car.sheet(foe.nick))}">${pic}</button>` : `<span class="him${foe ? '' : ' lot'}">${pic}</span>`}<div class="names"><span><b>${esc(big)}</b><small>${esc(small)}</small></span><span><b>${foe ? esc(foe.nick) : T.menu.quickly.lot}</b><small>${sub || (foe ? esc(`${foe.first} ${foe.last}`) : T.menu.quickly.lotSay)}</small></span></div>
      ${tape && foe ? `<dl class="tape">${row(M.record, own1.rec, foe.record)}${row(M.worth, own1.worth, w, '', sign(own1.worth, w))}${row(M.reach, a.reach, b.reach, unit('cm'), sign(a.reach, b.reach))}${row(M.weight, num(a.kg), num(b.kg), unit('kg'))}</dl>` : ''}${bill ? `<p class="bill">${bill.filter(Boolean).map((t) => (t.startsWith('<') ? t : `<span>${esc(t)}</span>`)).join('<i>/</i>')}</p>` : ''}</div>`;
  },

  // ---- a fight now ------------------------------------------------------------------------------------------
  /** sel: { me: '' for the player's own boxer, foe: '' to be drawn by lot, rounds }. live: the other one is there in the ring too. Choosing redraws the page where it was.
   *  on: the boxers of the account online go up from this corner, { id, known, who, foes }: see corner() in account.js. */
  free(sel, live = false, on = null) {
    const c = this.c, s = c.s, Q = T.menu.quickly, R = T.roster, known = on ? on.known : c.usable, foes = on ? on.foes : known, me = known.find((f) => f.id === (on ? on.id : sel.me)), foe = sel.foe ? this.app.rival(sel.foe) : null;
    const was = [...this.root.querySelectorAll('.quick .lane')].map((e) => e.scrollLeft);
    const mine = me && !on && c.boxer(me.id), who = on ? on.who : me ? { id: me.id, name: me.nick, sub: `${me.first} ${me.last}`, rec: me.record, worth: mine.overall } : null;
    this.set(`<section class="screen pg quick" data-page="quick">${head(T.menu.quick)}${this.tale({ me: who, foe, both: live, sub: foe ? `${R.styles[foe.style]}, ${R.worth.toLowerCase()} ${profile(foe).worth}` : '' })}
      <div class="desk"><div class="foes"><h3 class="lbl">${Q.foe}</h3><div class="lane">${mug('freeFoe', '', Q.lot, !foe, false, '')}${matesOf(s).map((id) => mug('freeFoe', id, MATES[id].nick, foe?.id === id)).join('')}${foes.map((f) => mug('freeFoe', f.id, f.nick, foe?.id === f.id, f === me)).join('')}</div></div>
      <div class="mine"><h3 class="lbl">${Q.me}</h3>${this.app.member && this.app.accounts ? `<div class="sway">${seg('freeSide', Q.sides, on ? 1 : 0)}${on ? `<p class="small">${Q.apart}</p>` : ''}</div>` : ''}<div class="lane">${mug('freeMe', '', s.name.split(' ')[0], !me, false, s.id)}${known.map((f) => mug('freeMe', f.id, f.nick, f === me, f.id === foe?.id)).join('')}${known.length ? '' : `<p>${on ? Q.moreOn : Q.more}</p>`}</div></div>
      <div class="rounds">${seg('freeRounds', [1, 3, 5].map((k) => T.menu.rounds(k)), Math.max(0, [1, 3, 5].indexOf(sel.rounds)))}</div></div>
      <button class="prime go" data-a="freeGo"><i></i><b>${Q.go}</b><span>${foe ? Q.against(foe.nick, this.app.ringOf(foe)) : Q.surprise}</span></button></section>`);
    const lanes = this.root.querySelectorAll('.quick .lane'); if (was.length) lanes.forEach((e, i) => { e.scrollLeft = was[i] || 0; }); else for (const e of lanes) { const on = e.querySelector('.on'); if (on) e.scrollLeft = on.offsetLeft - e.offsetLeft - e.clientWidth / 2 + on.clientWidth / 2; }
  },

  // ---- the gym -------------------------------------------------------------------------------------------------
  /** The wall of the gym: who trains, the exercises, the prizes, how far he has got. pick: the faces to choose from are open. */
  train(pick = false) {
    const c = this.c, s = c.s, n = s.sessions, all = c.allStars, p = c.prize, id = c.pupil, me = id === 'me', b = c.boxer(id), known = c.usable, G = T.growth, M = T.menu.gym, W = T.pupil, at = this.root.querySelector('.train .lane')?.scrollLeft;
    const row = (k) => { const top = c.top(k), st = c.stars(k); return `<li><button class="rw" data-a="drill" data-v="${k}">${icon(k)}<span class="grow"><b>${T.drills[k].name}</b><small>${lessonOf(k)}${suits(s, k) ? ` <i class="plus">+${Math.round((BOOST - 1) * 100)}%</i>` : ''}</small></span><span class="lv">${T.levels[top]}</span><em class="row">${st}${star(st > 0)}</em></button></li>`; };
    this.set(`<section class="screen pg train" data-page="train">${head(T.menu.train, 'hub', `<span class="count${n ? '' : ' off'}"><b>${n}</b>${M.left(n)}</span>`)}<div class="air sight" aria-hidden="true"></div><div class="desk"><div class="scroll">
      <div class="who"><button class="pupil" data-a="pupils" aria-expanded="${pick}" aria-label="${W.who}: ${esc(c.nameOf(id))}. ${W.change}"><img src="${me ? myFace(s.id) : face(id)}" alt=""><span class="grow"><small>${W.who}, ${G.level(b.level).toLowerCase()}</small><b>${esc(c.nameOf(id))}</b><span class="ink"><i style="transform:scaleX(${Math.min(1, b.into / b.need)})"></i></span></span><em>${b.overall}</em><u></u></button><button class="bk" data-a="book">${icon('book')}<b>${T.book.title}</b></button></div>
      ${pick ? `<div class="lane">${mug('pupil', 'me', s.name.split(' ')[0], me, false, s.id, myFace(s.id))}${known.map((f) => mug('pupil', f.id, f.nick, f.id === id)).join('')}${known.length ? '' : `<p>${W.lone}</p>`}</div>` : ''}
      <p class="why">${n ? T.trainTitle : `${T.trainNone} ${T.trainFreeHint}`}</p>
      <ol class="rows">${WALL[0].map(row).join('')}</ol><h3 class="lbl">${W.body}</h3><ol class="rows">${WALL[1].map(row).join('')}</ol><h3 class="lbl">${W.more}</h3><ol class="rows">${WALL[2].map(row).join('')}</ol>
      <div class="prize"><span class="row">${star(true)}<b>${all}</b>/${DRILLS.length * LEVELS * 3}</span><span class="grow">${p ? T.prize(p.stars - all, p.name) : T.prizeDone}<span class="ink"><i style="transform:scaleX(${p ? Math.min(1, all / p.stars) : 1})"></i></span></span></div>
      ${menu([...(this.app.accounts ? [['acc', T.online.title, T.online.tile, 'train']] : []), ['lesson', T.lesson.title, M.lesson, 'mitts'], ['combos', T.tech.title, M.combos, 'combos']], 'two')}
      <h3 class="lbl">${me ? G.mine : W.mine}</h3><div class="grown">${levelNote(b, `${T.ranks[b.rank.id]} · ${T.roster.worth} ${b.overall} · ${G.level(b.level)}`)}${tenBars(b.stats, b.roof)}<p class="small roof">${W.roof}</p>${edges(b.stats)}<p class="small">${me ? G.how : W.how}</p></div></div></div></section>`);
    const l = this.root.querySelector('.train .lane'); if (l) { const on = l.querySelector('.on'); l.scrollLeft = at ?? (on ? on.offsetLeft - l.offsetLeft - l.clientWidth / 2 + on.clientWidth / 2 : 0); }
  },
  /** The notebook: what the last trainings have left to whoever trains now, and all of them, day by day. */
  book() {
    const c = this.c, B = T.book, N = c.notebook(), name = esc(c.nameOf(c.pupil)), top = Math.max(1, ...Object.values(N.sum)), mixed = N.rows.some((x) => x.who !== N.rows[0].who), now = new Date(), t = today(now), y = today(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const day = (d) => (!d ? B.old : d === t ? B.days[0] : d === y ? B.days[1] : `${d % 100} ${B.months[(Math.floor(d / 100) % 100) - 1]}`), rows = []; let last = null;
    for (const x of N.rows) {
      const up = Object.entries(x.up).sort((a, b) => b[1] - a[1]), l = up.slice(0, 4).map(([k, v]) => `<span class="nw">${T.stats[k]} +${n1(v)}</span>`).join(', ') + (up.length > 4 ? '…' : ''); if (day(x.day) !== last) { rows.push(`${last === null ? '' : '</ol>'}<h3 class="lbl">${(last = day(x.day))}</h3><ol class="rows">`); }
      rows.push(`<li class="rw">${icon(x.kind)}<span class="grow"><b>${T.drills[x.kind].name}</b><small>${mixed ? `<u>${esc(c.nameOf(x.who))}</u>, ${T.level.toLowerCase()}` : T.level} ${x.level + 1}, ${T.work.toLowerCase()} ${x.score}%</small><small class="plus">${l || B.still}</small></span><span class="three"><span>${[0, 1, 2].map((i) => star(i < x.stars)).join('')}</span>${x.xp ? `<small>${T.growth.gained(x.xp)}</small>` : `<small>${T.trainFree}</small>`}</span></li>`);
    }
    this.set(`<section class="screen pg train book" data-page="book">${head(B.title, 'train', N.rows.length ? `<span class="count"><b>${N.rows.length}</b>${B.pages(N.rows.length)}</span>` : '')}<div class="air sight" aria-hidden="true"></div><div class="desk"><div class="scroll">${!N.rows.length ? `<div class="blank">${icon('book')}<h3>${B.empty}</h3><p>${B.emptySay}</p>${btn('train', B.go, 'red')}</div>`
      : `<div class="sums"><h3>${name}</h3>${N.n ? `<p>${B.last(N.n)}</p><div class="two"><span>${B.xp}<b>+${N.xp}</b></span><span>${B.work}<b>${N.score}%</b></span></div><div class="rates two">${Object.entries(N.sum).map(([k, v]) => `<div class="stat${v ? '' : ' off'}"><span>${T.stats[k]}</span><b>${v ? `+${n1(v)}` : '0'}</b><div class="ink"><i style="transform:scaleX(${v / top})"></i></div></div>`).join('')}</div>` : `<p>${B.none(name)}</p>`}</div>${rows.join('')}</ol>`}</div></div></section>`);
  },

  // ---- his own boxer ----------------------------------------------------------------------------------------------
  /** Name, face, guard, and what he wears of what he owns: everything is seen on him at once. */
  custom() {
    const c = this.c, s = c.s, M = T.menu.own, top = this.root.querySelector('.custom .scroll')?.scrollTop || 0, was = [...this.root.querySelectorAll('.custom .sws')].map((e) => e.scrollLeft), b = c.boxer(), [cm, kg] = measure(s.id || 'p_nino', s.made); // the body he has, shaped or not
    const slot = (k) => { const have = GEAR.filter((g) => g.slot === k && s.own.includes(g.id)), on = item(s.gear[k]); return `<div class="rw"><span><small>${T.locker.one[k]}</small><b>${on.name}</b>${Object.keys(on.perks).length ? `<small class="plus">${perks(on)}</small>` : ''}</span><div class="sws">${have.map((g) => `<button data-a="wear" data-v="${g.id}" class="${g === on ? 'on' : ''}" aria-pressed="${g === on}" aria-label="${esc(g.name)}, ${perks(g)}">${swatch(g)}</button>`).join('')}</div></div>`; };
    this.set(`<section class="screen pg custom" data-page="custom">${head(T.menu.custom, this.app.ownFrom || 'hub')}<div class="air sight" aria-hidden="true"></div><label class="strap"><input data-i="myname" value="${esc(s.name)}" maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="${T.create.name}">${icon('pen')}</label>
      <div class="desk"><div class="scroll"><div class="faces">${Object.keys(T.looks).map((id) => `<button data-a="myface" data-v="${id}" class="${id === s.id ? 'on' : ''}" aria-pressed="${id === s.id}" aria-label="${T.looks[id]}"><i><img src="${face(id)}" alt=""></i></button>`).join('')}</div>
      <p class="facts1">${T.roster.classes[weightOf(s)]}<i>/</i>${T.roster.cm(cm)}<i>/</i>${T.roster.kg(kg)}<i>/</i>${T.roster.worth} ${b.overall}</p>${btn('maker', T.maker.open, 'red wide')}${seg('guard2', [T.create.right, T.create.left], s.south ? 1 : 0)}<p class="small hintline">${s.south ? T.create.leftHint : T.create.rightHint}</p>
      ${SLOTS.map(slot).join('')}<div class="duo">${btn('bag', T.bag.title, 'ghost wide', 'all')}${btn('locker', M.shop, 'ghost wide')}</div></div></div></section>`);
    const sws = this.root.querySelectorAll('.custom .sws'); if (was.length) { sws.forEach((e, i) => { e.scrollLeft = was[i] || 0; }); this.root.querySelector('.custom .scroll').scrollTop = top; } else for (const e of sws) { const on = e.querySelector('.on'); if (on) e.scrollLeft = on.offsetLeft - e.offsetLeft - e.clientWidth / 2 + on.clientWidth / 2; }
  },

  // ---- the shop ----------------------------------------------------------------------------------------------------
  /** Gear for the money of the career. What is chosen is tried on at once; what cannot be bought says how it is won. tab: one of TABS; sel: the piece looked at. */
  locker(tab, sel) {
    const s = this.c.s, L = T.locker, M = T.menu.shopping, g = item(sel), P = this.c.price(sel), S = T.money.shop, have = s.own.includes(sel), worn = s.gear[g.slot] === sel, same = this.root.querySelector(`.shop[data-slot="${tab}"] .scroll`), top = same ? same.scrollTop : -1;
    const cost = (p, by = T.pt) => `${p.full ? `<s>${dots(p.full.coins)}</s> ` : ''}${by(p.coins)}`; // what is paid today, and what it was: never one number on the page and another at the till
    const state = (x, p = this.c.price(x.id)) => (s.gear[x.slot] === x.id ? `<em class="t">${L.worn}</em>` : s.own.includes(x.id) ? `<em class="t">${L.owned}</em>` : x.stars ? `<em class="row">${x.stars}${star(true)}</em>` : x.stop ? `<em class="t">${M.won}</em>` : x.wins ? `<em class="t">${L.wins(x.wins)}</em>` : p.off ? `<em class="t">${S.off}</em>` : `<em${p.coins > s.purse ? ' class="far"' : ''}>${cost(p)}</em>`);
    const no = (t) => `<button class="btn wide" disabled>${t}</button>`;
    const row = (x) => pieceRow(x, { a: 'try', on: x.id === sel, state: state(x), more: x.id === s.eco.offer && this.c.price(x.id)?.full ? `<small class="deal">${S.offer}</small>` : '' });
    const group = (title, list) => (list.length ? `<h3 class="lbl">${title}</h3>${list.map(row).join('')}` : ''), of = (k) => GEAR.filter((x) => x.slot === k && (onSale(x) || s.own.includes(x.id)));
    // What is free and what the career gives, in this order; the two little things that share a tab are told apart first of all.
    const list = TABS[tab].length > 1 ? TABS[tab].map((k) => group(L.one[k], of(k))).join('') : group(L.free, of(tab).filter(isFree)) + group(L.earned, of(tab).filter((x) => !isFree(x)));
    this.set(`<section class="screen pg shop" data-page="shop" data-slot="${tab}">${head(T.menu.shop, 'hub', `<span class="purse" style="--n:${T.pt(s.purse).length}">${T.pt(s.purse)}</span>`)}<div class="air sight" aria-hidden="true"></div><div class="desk"><div class="seg six">${Object.keys(TABS).map((k) => `<button data-a="slot" data-v="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${L[k]}</button>`).join('')}</div>
      ${this.app.accounts ? `<button class="way" data-a="market">${icon('gem')}<span><b>${M.online[0]}</b><small>${M.online[1]}</small></span></button>` : ''}<div class="scroll">${list}</div>
      ${worn ? no(L.worn) : have ? btn('wear', L.wear, 'red wide', sel) : g.stars ? btn('train', M.stars(g.stars - this.c.allStars), 'ghost wide') : g.stop ? btn('mapAt', L.from(stop(g.stop).name, stop(g.stop).city), 'ghost wide slim', g.stop) : g.wins ? no(L.needWins(g.wins - s.rec.w)) : P.off ? no(S.off) : this.c.hinder(sel) ? no(S.short(P.coins - s.purse)) : btn('buy', `${L.buy}, ${cost(P)}`, 'red wide', sel)}</div></section>`);
    const box = this.root.querySelector('.shop .scroll'), on = box.querySelector('.on'); if (top >= 0) box.scrollTop = top; else if (on) box.scrollTop = on.offsetTop - box.offsetTop - box.clientHeight / 2 + on.clientHeight / 2;
  },

  // ---- the rankings ----------------------------------------------------------------------------------------------------
  /** tab: 0 the world, 1 the belts, 2 the records. weight: only those of one weight, or '' for all. */
  rank(tab = 0, weight = '') {
    const c = this.c, s = c.s, M = T.menu.table, all = table(s), who = (r) => (r.me ? { nick: s.name, img: s.id } : { nick: r.nick, img: r.id }), rec = (r) => r.rec.filter((x, i) => i < 2 || x).join('-'); // the ranking is in all the papers: names and faces are there also of those he has not met yet
    const cls = (id) => T.roster.classes[id], tabs = seg('rankTab', M.tabs, tab), live = (n, t, more) => `<div class="first live"><p>${big(n)}<b>${t}</b><small>${more}</small></p><div class="sight" aria-hidden="true"></div></div>`; let first = '', body = '';
    if (tab === 0) {
      const rows = weight ? byWeight(all, weight) : all, top = rows[0], t = who(top), W = weights(all);
      first = `<div class="first${top.me ? ' me' : ''}"><span class="him"><img src="${picture(t.img)}" alt=""></span><p><i>1</i><b>${esc(t.nick)}</b><small>${flag(top.cc)} ${cls(top.weight)}, ${rec(top)}<br>${M.points(dots(top.points))}</small></p></div>`;
      const chip = (id, l) => `<button data-a="rankIn" data-v="${id}" class="${id === weight ? 'on' : ''}" aria-pressed="${id === weight}">${l}</button>`;
      body = `<div class="chips">${chip('', M.all)}${W.filter((w) => w.n).map((w) => chip(w.id, cls(w.id))).join('')}</div><div class="scroll"><ol class="rows">${rows.slice(1).map((r) => { const o = who(r); return `<li class="rw${r.me ? ' on' : ''}"${r.seen && !r.me ? ` data-a="rankBoxer" data-v="${r.id}" role="button" tabindex="0"` : ''}><b class="n">${r.pos}</b><img src="${face(o.img)}" alt="" loading="lazy"><span class="grow"><b>${esc(o.nick)}</b><small>${flag(r.cc)} ${cls(r.weight)}, ${rec(r)}</small></span><em>${dots(r.points)}</em></li>`; }).join('')}</ol></div>`;
    } else if (tab === 1) {
      const B = belts(s), mine = B.filter((b) => b.me).length;
      const goal = B.find((b) => b.open); first = live(`${mine}<u>/${B.length}</u>`, M.tabs[1], goal ? M.goal(goal.name, foeById(goal.foe).nick) : mine === B.length ? M.allBelts : M.closed);
      body = `<div class="scroll"><ol class="rows">${B.map((b) => { const f = foeById(b.foe), nick = b.me ? nameParts(s.name)[0] : f.nick; return `<li class="rw belt${b.me ? ' on' : ''}"${b.open ? ` data-a="mapAt" data-v="${b.id}" role="button" tabindex="0"` : ''}>${icon('belt')}<span class="grow"><b>${b.kind === 'weight' ? cls(b.weight) : esc(b.name)}</b><small>${b.kind === 'weight' ? M.ofWeight : b.kind === 'world' ? T.world.title : b.kind === 'legend' ? b.champ : zone(b.zone).name}</small></span><img src="${face(b.me ? s.id : b.foe)}" alt="" loading="lazy"><span class="holder">${esc(nick)}<small>${b.me ? M.yours : b.open ? M.open : M.shut}</small></span></li>`; }).join('')}</ol></div>`;
    } else {
      const R = records(s), N = M.rec, b1 = c.boxer(); first = live(record(s.rec), esc(nameParts(s.name)[0]), `${N.kos(R.ko)}<br>${T.roster.worth} ${b1.overall}, ${T.ranks[b1.rank.id]}`);
      const cell = (v, l, more = '') => `<div><b>${v}</b>${l}${more ? `<small>${more}</small>` : ''}</div>`, best = R.best && foeById(R.best);
      body = `<div class="scroll"><div class="nums">${cell(R.fights, N.fights)}${cell(R.w, N.w)}${cell(R.l, N.l)}${cell(R.d, N.d)}${cell(R.ko, N.ko)}${cell(`${R.beaten}<i>/${R.of}</i>`, N.beaten)}${cell(`${R.belts}<i>/${R.beltsOf}</i>`, N.belts)}${cell(`${R.tour}<i>/${R.tourOf}</i>`, N.tour)}</div>
        ${best ? `<div class="rw"><img src="${face(best.id)}" alt=""><span class="grow"><small>${N.best}</small><b>${esc(best.nick)}</b></span><em>${profile(best).worth}</em></div>` : ''}<h3 class="lbl">${N.gym}</h3><ol class="rows">${R.gym.map((g) => `<li class="rw">${icon(g.kind)}<span class="grow"><b>${T.drills[g.kind].name}</b><small>${g.level < 0 ? N.never : `${T.level} ${g.level + 1}, ${dots(g.points)} ${T.points}`}</small></span><em class="row">${g.stars}${star(g.stars > 0)}</em></li>`).join('')}</ol>${R.combo ? `<p class="why">${N.combo(R.combo, R.combosDone)}</p>` : ''}</div>`;
    }
    const was = this.root.querySelector(`.rank[data-tab="${tab}"]`), chips = was && this.root.querySelector('.rank .chips')?.scrollLeft;
    this.set(`<section class="screen pg rank" data-page="rank" data-tab="${tab}">${head(T.menu.rank)}${tabs}${first}<div class="desk">${body}</div></section>`);
    if (chips) this.root.querySelector('.rank .chips').scrollLeft = chips;
  },

  // ---- his book --------------------------------------------------------------------------------------------------------
  /** What the career is made of. tab: 0 the numbers, 1 the last ten fights, 2 the chapters. What was not being counted yet has a line in its place, and the page says since when it is. */
  life(tab = 0) {
    const c = this.c, s = c.s, L = T.life, N = L.cells, B = read(s), dash = (v) => (v === null ? '–' : dots(v)), cell = (v, l) => `<div><b>${v}</b>${l}</div>`, of = (a, b) => `${a}<i>/${b}</i>`; let body = '';
    const who = (id, l, v) => `<div class="rw"><img src="${face(id)}" alt=""><span class="grow"><small>${l}</small><b>${esc(foeById(id).nick)}</b></span><em>${v}</em></div>`, where = (at, f) => (at === SEASON ? T.season.one : at === HOME ? CIRCUITS[f.circuit]?.name || zone('italia').name : stop(at).city);
    if (tab === 0) body = `<div class="nums">${cell(dots(B.fights), N.fights)}${cell(dots(B.w), N.w)}${cell(dots(B.l), N.l)}${cell(dots(B.d), N.d)}${cell(dots(B.ko), N.ko)}${cell(dash(B.koed), N.koed)}${cell(B.w ? `${Math.round(B.koShare * 100)}%` : '–', N.share)}${cell(dash(B.rounds), N.rounds)}
        ${cell(dash(B.run), N.run)}${cell(dash(B.streak), N.streak)}${cell(of(B.belts, B.beltsOf), N.belts)}${cell(B.defences, N.defences)}${cell(`${B.place}º`, N.place)}${cell(`${B.placeBest}º`, N.placeBest)}${cell(dots(B.seasons), N.seasons)}${cell(of(B.tour, B.tourOf), N.tour)}</div>
        ${B.best ? who(B.best, L.best, profile(foeById(B.best)).worth) : ''}${B.fast ? who(B.fast[1], L.fast, clock(B.fast[0])) : ''}${B.late ? `<p class="why">${L.late(B.from)}</p>` : ''}
        ${B.badges.length ? `<h3 class="lbl">${L.badges}</h3><div class="medals">${[...B.badges].reverse().map(([n, id, lost]) => `<span class="${lost ? '' : 'clean'}" role="img" aria-label="${esc(L.badge(n, foeById(id).nick, lost))}" title="${esc(L.badge(n, foeById(id).nick, lost))}"><img src="${face(id)}" alt=""><b>${n}</b></span>`).join('')}</div><p class="why">${B.badges.some((b) => !b[2]) ? L.gold : L.goldNo}</p>` : ''}`;
    else if (tab === 1) body = B.ten.length ? `<h3 class="lbl">${L.ten}</h3><ol class="rows">${B.ten.map(([id, won, how, round, secs, at]) => { const f = foeById(id); return `<li class="rw"><img src="${face(id)}" alt="" loading="lazy"><span class="grow"><b>${esc(f.nick)}</b><small>${L.line(T.result[how], round, how === 'PUNTI' || how === 'ABBANDONO' ? '' : clock(secs))}. ${esc(where(at, f))}</small></span><em class="${won > 0 ? '' : 'far'}">${L.res[won]}</em></li>`; }).join('')}</ol>` : `<p class="why blank">${L.empty}</p>`;
    else body = `<ol class="rows">${CHAPTERS.map(({ id }, i) => { const [name, say, how] = L.chapters[id], now = i === B.chapter; return `<li class="rw${now ? ' on' : i > B.chapter ? ' shut' : ''}"${now ? ' aria-current="step"' : ''}><b class="n">${i + 1}</b><span class="grow"><b>${name}</b><small>${i > B.chapter ? how : say}</small></span>${i < B.chapter ? star(true) : i > B.chapter ? icon('lock') : ''}</li>`; }).join('')}</ol>`;
    this.set(`<section class="screen pg rank life" data-page="life" data-tab="${tab}">${head(L.title, this.app.lifeFrom || 'career')}${seg('life', L.tabs, tab)}<div class="first live"><p>${big(record(s.rec))}<b>${esc(nameParts(s.name)[0])}</b><small>${called(s)}<br>${L.at(B.chapter + 1, CHAPTERS.length)}</small></p><div class="sight" aria-hidden="true"></div></div><div class="desk"><div class="scroll">${body}</div></div></section>`);
    const on = this.root.querySelector('.life .rw.on'), box = this.root.querySelector('.life .scroll'); if (on) box.scrollTop = Math.max(0, on.offsetTop - box.offsetTop - box.clientHeight * 0.4);
  },
  // ---- the seasons ------------------------------------------------------------------------------------------------------
  /** The season going on, with everybody in it, and the next fight; or what a season is, and the way into a new one. */
  season() {
    const s = this.c.s, S = T.season, W = s.season, N = W.now, R = N && T.map.rules[N.rule], d = deal(s), n = W.won + 1; let first = '', body = '', go = '';
    if (N) {
      const f = d.foe, mine = N.i === N.at && N.rule === 'chain' ? [N.foes[N.i], ...N.more] : null;
      first = `<div class="first"><span class="him"><img src="${picture(f.id)}" alt=""></span><p><i>${N.i + 1}<u>/${ALL_OF}</u></i><b${f.nick.length > 9 ? ' class="long"' : ''}>${esc(f.nick)}</b><small>${S.fight(N.i + 1, ALL_OF)}, ${T.menu.rounds(d.rounds)}<br>${N.lost ? S.lost(N.lost) : S.clean}</small></p></div>`;
      const row = (id, i) => { const x = foeById(id), done = i < N.i, now = i === N.i; return `<li class="rw${now ? ' on' : ''}"${now ? ' aria-current="step"' : ''}><b class="n">${i + 1}</b><img src="${face(id)}" alt="" loading="lazy"><span class="grow"><b>${esc(x.nick)}</b><small>${i === ALL_OF - 1 ? S.final : i === N.at ? R[0] : `${esc(x.first)} ${esc(x.last)}`}</small></span>${done ? star(true) : ''}</li>`; };
      body = `${d.rule ? `<div class="note rule"><b>${R[0]}</b>${typeof R[1] === 'function' ? R[1](d.rule.max) : R[1]}${mine ? `<br>${mine.map((id, i) => `${i < N.leg ? '✓ ' : ''}${esc(foeById(id).nick)}`).join(', ')}` : ''}</div>` : ''}<ol class="rows">${N.foes.map(row).join('')}</ol>`;
      go = btn('seasonGo', d.step ? T.map.round(d.step, d.of) : S.go, 'red big wide');
    } else {
      first = `<div class="first live"><p><i>6+1</i><b>${S.name(n)}</b><small>${W.won ? S.wonAll(W.won) : S.tile.none}</small></p><div class="sight" aria-hidden="true"></div></div>`;
      body = `<p class="why">${S.say}</p><p class="why">${S.pay(T.pt(PURSE.fight), T.pt(PURSE.final))}. ${T.life.goldNo}</p>`; go = btn('seasonNew', S.start, 'red big wide');
    }
    this.set(`<section class="screen pg rank season" data-page="season">${head(N ? S.name(n) : S.title, 'career')}${first}<div class="desk"><div class="scroll">${body}</div>${go}</div></section>`);
    const on = this.root.querySelector('.season .rw.on'), box = this.root.querySelector('.season .scroll'); if (on && !d.rule) box.scrollTop = Math.max(0, on.offsetTop - box.offsetTop - box.clientHeight * 0.5);
  },

  // ---- a friend --------------------------------------------------------------------------------------------------------
  /** «Gioca con un amico», in two ways. Live, only where there is a server to do it through. And with a message: the friend gets this boxer and fights him led by the computer. One field for whatever a friend has sent: his boxer, or the code of a live fight.
   *  guest: the boxer that a friend has sent, as an opponent; sent: what judge() says of him; even: at the level of one's own; fought: how it has just ended.
   *  code: what has been pasted; bad: what is wrong with it. */
  multi({ guest = null, sent = null, even = false, fought = null, code = '', bad = '' } = {}) {
    const M = T.menu.post, F = this.app.friend, live = F.offered, name = sent && esc(sent.c.name), m = sent && sent.m, wrong = bad === 'none' && live ? 'neither' : bad;
    const field = `<h3 class="lbl">${M.got}</h3><div class="ask"><input class="field" data-i="postCode" value="${esc(code)}" placeholder="${live ? M.phLive : M.ph}" maxlength="4000" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="${M.got}">${btn('postOpen', M.open, 'slim')}</div>${wrong ? `<p class="why bad" role="alert">${M.bad[wrong]}</p>` : ''}`;
    const his = !guest ? '' : `${sent.answer && !fought ? `<p class="why"><b>${esc(M.answer(sent.c.name, sent.answer))}</b> ${M.yours}</p>` : ''}${fought ? `${btn('postReply', M.reply, 'red big wide')}<p class="why">${esc(M.replySay(sent.c.name))}</p>` : ''}${btn('postGo', fought ? T.free.again : M.fight, fought ? 'wide' : 'red big wide')}
      ${m.side === 'even' ? '' : seg('postEven', [M.as, M.even], even ? 1 : 0)}<p class="why">${sent.k === 'own' ? M.own : `${M.side[m.side](...m.overall)} ${M.led(name)}`}</p>${btn('postDrop', M.drop, 'ghost wide')}`;
    const way = (a, ic, [t, s]) => `<button class="way" data-a="${a}">${icon(ic)}<span><b>${t}</b><small>${s}</small></span></button>`;
    const ways = `<h3 class="lbl">${M.title}</h3>${live ? way('online', 'faces', M.liveWay) : F.closed ? `<p class="why"><b>${M.liveWay[0]}.</b> ${F.closed}</p>` : ''}${way('postSend', 'share', M.mailWay)}`;
    this.set(`<section class="screen pg multi" data-page="multi">${head(T.menu.multi)}${guest ? this.tale({ foe: guest, sub: esc(M.friend), tape: true, both: true, worths: [m.overall[0], even ? m.overall[0] : m.overall[1]] }) : '<div class="air sight" aria-hidden="true"></div>'}<div class="desk"><div class="scroll">
      ${his}${bad ? field + ways : ways + field}</div></div></section>`); // what is wrong with what he has pasted is said where he is looking
  },
  /** Where nothing can be shared nor copied by itself: the code, to be copied by hand. */
  postCode(code) { const e = document.createElement('div'); e.className = 'modal'; e.innerHTML = `<div class="paper-card"><h3>${T.menu.post.send}</h3><p class="small">${T.menu.post.byHand}</p><textarea readonly rows="5">${esc(code)}</textarea>${btn('homeShut', T.close || 'Chiudi', 'ghost wide')}</div>`; this.root.append(e); e.querySelector('textarea').select(); },
};
