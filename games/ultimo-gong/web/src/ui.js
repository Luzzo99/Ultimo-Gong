// Screens around the fight. Each method fills #ui; clicks come back through app.do(name, arg). The main menu and its pages are in pages.js.
import { dots, sided, T } from './text.js';
import { ALL, CIRCUITS, FOES } from './roster.js';
import { flag, profile } from './profile.js';
import { recipe, tierOf } from './stats.js';
import { CODE } from './net.js';
import { COMBOS } from './sim.js';
import { fault, MOST, NAMES, PLACES, PUNCHES, places, worth } from './combos.js';
import { COST, costOf, FINISH, FINISHERS, LEARNED, MOVES, RUN, slotOf, SLOTS, waysTo } from './specials.js';
import { divisionOf } from './divisions.js';
import { CHOICES, rateOf } from './pacer.js';
import { LIMITS, pictureOf } from './career.js';
import { choices, parseSigns, SIGNS } from './thumbs.js';
import { ACTIONS, label } from './pads.js';
import { esc, KNOBS } from './hud.js';
import { VERSION } from './version.js';
import { drawn, gesture, icon, moveSign, star } from './icons.js';
import { TINT } from './signs.js';
import { LV } from './drills.js';
import { count, GOALS, LEVELS, PAY } from './games.js';
import { frame, hand } from './camera.js';
import { beat, own, seen, stop, TOUR } from './world.js';
import { read } from './life.js';
import { INSIDE, OTHERS, pieces, wordsOf } from './licences.js';
import { shell } from './bridge.js';
import { ALL_OF } from './season.js';
import { ada, btn, clock, comma, edges, face, FILM, G, glyph, grown, head, ico, levelNote, moveNums, myPoster, pick, picture, progress, punchSign, rankBadge, scores, seg, STEPS, tenBars, wayOf } from './bits.js';
import { eased, falls } from './falls.js';
import { Pages, sized } from './pages.js';
import { CareerPages } from './pages-career.js';
import { RingPages } from './pages-ring.js';

const card = picture, STUCK = 3; // how many times he has not beaten the same man before Ada names the softer setting
/** The moves that answer to each way in, the older one first; which ways are a defence and which a combination; what a master's move costs. */
const ANSWERS = Object.fromEntries(SLOTS.map((k) => [k, Object.keys(MOVES).filter((id) => slotOf(id) === k)])), DEFENCES = SLOTS.filter((k) => !MOVES[ANSWERS[k][0]].blows), CHAINS = SLOTS.filter((k) => !DEFENCES.includes(k)), DEAR = Math.max(...Object.keys(MOVES).map(costOf));
/** A punch as the glass wants it, and its name, for the hand he leads with. */
const blow = (x, south) => { const [t, s] = x.split(' '), side = south ? (s === 'L' ? 'R' : 'L') : s; return { sign: gesture(...drawn(t, side)), name: T.tech.punches[`${t} ${side}`] }; };

/** Under the choice of the picture in the options: why it is lighter than that, and since when (falls.js). q: the choice. Nothing on a phone on which the game has never fallen. */
const fellLine = (q, s) => { const why = eased(q, s), d = new Date(s.at), z = (n) => String(n).padStart(2, '0'); return why ? `<p class="small pulse" data-o="fell" style="color:var(--gold)">${why === 'low' ? T.falls.low : T.falls.line(`${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`, s.kind, !!s.shut)}</p>` : ''; };

export class Ui {
  constructor(root, app) {
    this.host = root; this.app = app; this.root = this.layer(); this.sight = null; // root: the page on the screen. The one before it stays in the host until it has gone out
    if (window.ResizeObserver) this.sizes = new ResizeObserver(() => this.look());
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { this.by = b; app.do(b.dataset.a, b.dataset.v, b); this.by = null; } });
    root.addEventListener('input', (e) => { const b = e.target.closest('[data-i]'); if (!b || b.tagName === 'SELECT') return; if (b.style.getPropertyValue('--n')) b.style.setProperty('--n', Math.max(8, b.value.length)); app.input_(b.dataset.i, b.value); }); // --n: how many letters are in the field, which writes them smaller when they are many
    root.addEventListener('change', (e) => { const b = e.target.closest('select[data-i]'); if (b) app.input_(b.dataset.i, b.value); }); // a list says it once, when the choice is made
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset?.i === 'postCode') { e.preventDefault(); this.root.querySelector('[data-a="postOpen"]')?.click(); } }); // the keyboard of a phone has a key that says «Vai»
    root.addEventListener('focusin', (e) => { const i = e.target, was = i.value; if (was && i.dataset?.i === 'netCode') setTimeout(() => { if (document.activeElement === i && i.value === was) i.setSelectionRange(0, was.length); }, 0); }); // the code of before is all chosen: the new one takes its place. Unless he has begun to write already
    root.addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60)); // some iPhones leave the page shifted when the keyboard closes
    paper();
  }
  layer() { const l = document.createElement('div'); l.className = 'layer'; this.host.append(l); return l; }
  /** Puts a page on the screen. The same page drawn again changes in place; another one comes in while the old one goes out, and can be used at once. keep: a window that is open over the same page and is not touched: taken out and put back it would come up again from below, under the finger. */
  set(html, keep = null) {
    this.ctl = false; const t = document.createElement('template'); t.innerHTML = html; const name = (e) => (e ? e.dataset.page || e.classList[1] || e.classList[0] : ''), next = name(t.content.firstElementChild), was = name(this.root.firstElementChild), same = next === was;
    for (const g of this.host.querySelectorAll(':scope > .gone')) g.remove();
    this.host.classList.toggle('calm', !!this.app.set.calm); if (!same && was) { // pages.css says how the two of them move; what has been touched goes with the hand
      if (this.by && this.root.contains(this.by)) this.by.classList.add('hit');
      const old = this.root, rolls = [...old.querySelectorAll('.scroll, .lane')].map((e) => [e, e.scrollTop, e.scrollLeft]); if (old.contains(document.activeElement)) document.activeElement.blur(); old.inert = true; old.setAttribute('aria-hidden', 'true'); old.classList.add('gone'); this.root = this.layer();
      if (this.app.set.calm) old.remove(); else { for (const e of old.children) { e.classList.remove('enter'); e.classList.add('leave'); } for (const [e, y, x] of rolls) { e.scrollTop = y; e.scrollLeft = x; } setTimeout(() => old.remove(), 430); }
    }
    const page = t.content.firstElementChild; if (page && !same) page.classList.add('enter'); if (same && keep?.parentNode === this.root) { for (const e of [...this.root.children]) if (e !== keep) e.remove(); this.root.prepend(t.content); } else this.root.replaceChildren(t.content); if (!same) this.host.dataset.page = next;
    const s = this.root.querySelector('.scroll'); if (s) s.scrollTop = 0; this.aim();
  }
  /** The part of the page left free for the scene behind it: an empty box in the markup, .sight. The camera keeps its subject in there, whatever the shape of the screen. */
  aim() { const e = this.root.querySelector('.sight'); if (e === this.sight) return this.look(); if (this.sizes) { this.sizes.disconnect(); if (e) this.sizes.observe(e); } this.sight = e; this.look(); }
  look() {
    const e = this.sight, L = this.app.lobby; if (!e || !L || !e.isConnected) return; const P = e.parentElement, n = P.querySelector(':scope > .note1'), tall = n && `${n.offsetHeight}px`;
    if (n && P.style.getPropertyValue('--says1') !== tall) { P.style.setProperty('--says1', tall); if (this.sizes) { this.sizes.unobserve(e); requestAnimationFrame(() => { if (e === this.sight) this.sizes.observe(e); }); } } // her words are taller or shorter on a phone that is turned, and the box moves again while the browser is still telling its size: it would write a fault («ResizeObserver loop completed with undelivered notifications»), which the report of the game keeps. It is watched again from the next picture
    const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (r.width) L.frame(r.left / W, r.top / H, r.right / W, r.bottom / H);
  }
  add(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); this.root.append(t.content.firstElementChild); return this.root.lastElementChild; }
  /** A plate of black and gold crosses the screen, as on television before the fight. The promise is kept when nothing can be seen behind it. */
  wipe() { if (this.app.set.calm) return Promise.resolve(); const e = document.createElement('div'); e.className = 'wipe'; this.host.parentNode.append(e); setTimeout(() => e.remove(), 560); return new Promise((ok) => setTimeout(ok, 230)); }
  clear() { this.ctl = false; this.host.replaceChildren(); this.root = this.layer(); this.host.dataset.page = ''; this.aim(); }
  get c() { return this.app.career; }

  title() { this.set(`<button class="screen title" data-a="gong" aria-label="${T.tapStart}"><span class="sight" aria-hidden="true"></span><span class="logo"><b><i></i>ath</b><span>of the ring</span></span><span class="tap">${T.tapStart}</span></button>`); this.strip(); }

  /** One line under the title: that his save could not be read; the way to the Home Screen, a newer version, or how far the copy for playing without a network has got. */
  strip() {
    const home = this.root.querySelector('.home'); if (home) { const html = this.app.home.news ? this.stripOf('news') : this.app.host.strip(), was = home.querySelector('.strip, .crawl'); if (html && was && !(this.app.home.news && was.dataset.kind === 'news')) { const t = document.createElement('template'); t.innerHTML = html; was.replaceWith(t.content); } return; } // on the main page, in place of the news of the ring
    const page = this.root.querySelector('.title'), say = page && (this.c.broken ? ['broken'] : this.app.home.say()); let s = this.root.querySelector('.strip');
    if (!say) { if (s) { s.remove(); page.classList.remove('low'); } return; }
    const [kind, k] = say; if (!s || s.dataset.kind !== kind) { if (s) s.remove(); s = this.add(this.stripOf(kind, k)); page.after(s); page.classList.add('low'); }
    if (k !== undefined) s.querySelector('i').style.transform = `scaleX(${k})`;
  }
  stripOf(kind, k) {
    const [big, small, go] = T.home.strip[kind];
    return `<${go ? 'button data-a="home"' : 'div role="status"'} class="strip" data-kind="${kind}"><img src="assets/icon.png" alt=""><span class="grow"><b>${big}</b><span>${small}</span>${k === undefined ? '' : '<span class="ink"><i></i></span>'}</span>${go ? `<span class="cta">${go}</span>` : ''}</${go ? 'button' : 'div'}>`;
  }
  /** An iPhone has no button for this: only the way through the share menu. */
  homeSteps() {
    const H = T.home;
    this.add(`<div class="modal"><div class="sheet guide"><h2>${H.title}</h2><p>${H.why}</p><ol class="steps">${H.steps.map((t) => `<li><span>${t.replace('#', icon('share'))}</span></li>`).join('')}</ol><p class="small">${H.note}</p>${btn('homeShut', H.shut, 'red wide')}</div></div>`);
  }

  searching() { const b = this.root.querySelector('.title'); if (b) { b.disabled = true; b.querySelector('.tap').textContent = T.searching; } }

  /** The first page of a career, laid out like the one where he can change his mind later. */
  create(d) {
    this.set(`<section class="screen pg custom create" data-page="create"><div class="head"><h2>${T.create.title}</h2></div><div class="air sight" aria-hidden="true"></div>
      <label class="strap"><input data-i="name"${sized(d.name)} maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="${T.create.namePh}" value="${esc(d.name)}" aria-label="${T.create.name}">${icon('pen')}</label>
      <div class="desk"><div class="scroll"><div class="faces">${Object.keys(T.looks).map((id) => `<button data-a="look" data-v="${id}" class="${d.id === id ? 'on' : ''}" aria-pressed="${d.id === id}" aria-label="${T.looks[id]}"><i><img src="${face(id)}" alt=""></i></button>`).join('')}</div>
      ${seg('guard', [T.create.right, T.create.left], d.south ? 1 : 0)}<p class="small hintline">${d.south ? T.create.leftHint : T.create.rightHint}</p></div>${btn('born', T.create.go, 'red big wide')}</div></section>`);
  }

  /** Everybody there is to meet: a face and a name for those who have been seen, a shadow for the others. z: a zone, 'mondo' for the champions, '' for all. */
  roster(z = '') {
    const s = this.c.s, R = T.roster, all = ALL.map((f) => ({ f, at: f.zone || 'italia' })).sort((a, b) => own(a.f) - own(b.f)), n = all.filter((x) => seen(s, x.f.id)).length, list = all.filter((x) => !z || x.at === z);
    const chip = (id, l) => `<button data-a="roster" data-v="${id}" class="${id === z ? 'on' : ''}" aria-pressed="${id === z}">${l}</button>`;
    this.set(`<section class="screen solid" data-at="roster">${head(R.title, 'career')}<div class="chips">${chip('', R.all)}${TOUR.map((t) => chip(t.id, t.name)).join('')}${chip('mondo', R.champs)}</div><div class="scroll"><p class="small" style="margin-bottom:9px">${R.seen(n, all.length)}</p>
      <div class="mugs">${list.map(({ f, at }) => { const k = seen(s, f.id); return `<button data-a="boxer" data-v="${f.id}" class="${k ? '' : 'lock'}" ${k ? '' : 'disabled'} style="--g:var(--${at})" aria-label="${k ? esc(f.nick) : R.unknown}"><i><img src="${face(f.id)}" alt="" loading="lazy"></i><b>${k ? esc(f.nick) : '?'}</b><span class="small">${k ? `${flag(f.cc)} ${beat(s, f.id) ? R.beaten : R.todo}` : '&nbsp;'}</span></button>`; }).join('')}</div></div></section>`);
    const on = this.root.querySelector('.chips .on'), box = this.root.querySelector('.chips'); box.scrollLeft = on.offsetLeft - box.offsetLeft - box.clientWidth / 2 + on.clientWidth / 2;
  }
  /** The card of one boxer, under his model as it turns. flat: 'wait' while the model is on its way, 'late' when it has not come: his poster instead.
   *  view: once he has been beaten, 0 as he is met and 1 as he is in your corner. */
  boxer(f, flat = '', view = 0) {
    const s = this.c.s, R = T.roster, p = profile(f), won = beat(s, f.id), known = ALL.filter((x) => seen(s, x.id)).sort((a, b) => own(a) - own(b)), i = known.findIndex((x) => x.id === f.id), n = known.length;
    const fact = (l, v) => `<div><b>${v}</b>${l}</div>`, G = T.growth, me = won ? this.c.boxer(f.id) : null, mineView = !!(me && view), st = mineView ? me.stats : p.bars, rank = tierOf(f).id, own2 = mineView ? recipe(f) : null;
    const from = f.from.endsWith(p.nation) ? esc(f.from) : `${p.nation} · ${esc(f.from)}`;
    this.set(`<section class="screen boxer ${flat ? 'flat' : ''}" style="--g:var(--${f.zone || 'italia'})"><div class="head">${this.app.cardFrom === 'rank' ? ico('rank', 'back', T.back) : ico('roster', 'back', T.back, this.app.rosterZone || '')}<h2${sized(f.nick)}>${esc(f.nick)}</h2>${n > 1 ? `<span class="row">${ico('boxer', 'back', R.prev, known[(i + n - 1) % n].id)}<span class="flip">${ico('boxer', 'back', R.next, known[(i + 1) % n].id)}</span></span>` : ''}</div>
      <div class="spin sight" aria-hidden="true">${flat ? `<img src="${picture(f.id)}" alt="">` : ''}</div>
      <div class="card2"><div class="scroll"><div class="who2"><span class="worth"><b>${mineView ? me.overall : p.worth}</b>${R.worth}</span><span class="grow"><b>${esc(f.first)} ${esc(f.last)}</b><span class="small">${p.flag} ${from}</span></span><span class="tags">${rankBadge(rank)}<span class="badge ${won ? '' : 'off'}">${won ? R.beaten : R.todo}</span></span></div>
        <div class="facts">${fact(R.height, R.cm(p.cm))}${fact(R.weight, R.kg(p.kg))}${fact(R.reach, R.cm(p.reach))}${fact(R.class, R.classes[p.weight])}${fact(R.stance, R.stances[p.south ? 1 : 0])}${fact(R.record, f.record)}</div>
        <div class="note"><b>${R.styles[p.style]}</b>${R.styleSay[p.style]}</div>
        ${won ? `<div class="seg view">${[G.foe, G.mine].map((l, i) => `<button data-view="${i}" class="${i === +mineView ? 'on' : ''}" aria-pressed="${i === +mineView}">${l}</button>`).join('')}</div>` : ''}
        ${mineView ? levelNote(me, `${G.level(me.level)} · ${G.limit(me.max)}`) : ''}${tenBars(st, mineView ? me.cap : null)}${edges(st)}
        ${own2 ? `<div class="note"><b>${G.combo}: ${esc(own2.name)}</b>${own2.seq.map(punchSign(f.south)).join('')}<span class="small" style="display:block;margin-top:4px">${G.comboSay}</span></div>` : ''}
        <div class="note"><b>${R.think}</b><ul>${p.mind.map(([g, v]) => `<li>${R.mind[g][v]}</li>`).join('')}</ul></div><div class="note"><b>${R.sig}: ${esc(f.sig.name)}</b>${esc(f.sig.tip)}</div><div class="note">${esc(f.bio)}</div>
        ${flat === 'late' ? `<p class="small" style="margin-top:8px">${R.late}</p>` : ''}</div>
        ${won ? `<div class="row">${btn('freeFoe', R.dare, 'red grow', f.id)}${btn('freeMe', R.play, 'ghost grow', f.id)}</div>` : `<p class="small lockline">${icon('lock')}<span>${R.lock}</span></p>`}</div></section>`);
    const pad = this.root.querySelector('.spin'); let x = null; // a finger on him turns him round
    for (const b of this.root.querySelectorAll('[data-view]')) b.onclick = () => { const top = this.root.querySelector('.card2 .scroll').scrollTop; this.app.sound.play('tick'); this.boxer(f, flat, +b.dataset.view); this.root.querySelector('.card2 .scroll').scrollTop = top; };
    pad.onpointerdown = (e) => { x = e.clientX; try { pad.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } this.app.lobby.turn(0); };
    pad.onpointermove = (e) => { if (x !== null) { this.app.lobby.turn((e.clientX - x) * 0.012); x = e.clientX; } };
    pad.onpointerup = pad.onpointercancel = () => { x = null; this.app.lobby.turn(0, false); };
  }
  board() {
    const s = this.c.s;
    this.set(`<section class="screen solid" data-at="board">${head(T.board.title, 'career')}<div class="scroll">${CIRCUITS.map((c, ci) => `<div class="circuit" style="--g:var(--${c.id})"><header><b>${c.name}</b><span>${c.place}</span></header>${FOES.map((f, i) => ({ f, i })).filter((x) => x.f.circuit === ci).map(({ f, i }) => {
      const won = s.beaten.includes(f.id), now = i === this.c.index, open = this.c.open(i);
      return `<button class="foe ${open ? '' : 'lock'} ${now ? 'now' : ''}" ${open ? '' : 'disabled'} data-a="foe" data-v="${f.id}"><img src="${face(f.id)}" alt=""><span style="min-width:0"><b>${open ? esc(f.nick) : '?'}</b><span class="small">${open ? `${esc(f.first)} ${esc(f.last)}` : T.board.locked}</span></span><span class="st">${won ? T.board.beaten : now ? T.board.now : ''}${f.boss ? `<br>${f.final ? T.board.final : T.board.boss}` : ''}</span></button>`;
    }).join('')}</div>`).join('')}</div></section>`);
    const now = this.root.querySelector('.foe.now'), box = this.root.querySelector('.scroll'); if (now) box.scrollTop = Math.max(0, now.offsetTop - box.offsetTop - box.clientHeight * 0.42);
  }

  sheet(f) {
    const won = this.c.s.beaten.includes(f.id);
    this.set(`<section class="screen solid" data-at="sheet">${head(CIRCUITS[f.circuit].name, 'boardOrHub')}<div class="scroll"><div class="poster" style="${G(f)}"><div class="top">${T.presents}</div><div class="nm"${sized(f.nick)}>${esc(f.nick)}</div><div class="fl">${esc(f.first)} ${esc(f.last)}</div><img class="cut" src="${card(f.id)}" alt="">
      <div class="facts"><div><b>${f.record}</b>${T.board.record}</div><div><b>${f.rounds}</b>${T.board.rounds}</div><div><b>${T.pt(won ? Math.round(f.purse * 0.25 / 10) * 10 : f.purse)}</b>${T.board.purse}</div></div></div>
      <div class="note">${esc(f.bio)}${f.south ? ` <b style="display:inline;font-size:17px">${T.board.south}.</b>` : ''}</div><div class="note"><b>${T.board.sig}: ${esc(f.sig.name)}</b>${esc(f.sig.tip)}</div><div style="margin-top:6px">${ada(f.ada)}</div>${won ? `<p class="small" style="margin-top:10px">${T.board.free}</p>` : ''}</div>${btn('fight', T.board.up, 'red big wide', f.id)}</section>`);
  }

  /** c: the fight as the map or the season dealt it, or null for the circuits at home. */
  vs(me, f, c = null) {
    if (c?.net) this.had = null; else this.before(); if (me.key === 'me') this.app.studio.portrait(); // his poster shows what he wears today
    const h = CIRCUITS[f.circuit], p = c && c.stop, rule = c && c.rule && T.map.rules[c.rule.k] ? `. ${T.map.rules[c.rule.k][0].replace(/ /g, '\u00a0')}` : '', name = c && c.net ? T.net.title : c && c.free ? T.free.title : c && c.season ? T.season.name(c.season) : p ? p.name : h.name, d = !c || p ? divisionOf(p ? p.id : f.id) : null, class5 = d ? (d.boss === (p ? p.id : f.id) ? T.division.bossFight(T.division.names[d.id][2]) : T.division.names[d.id][0]) : '', where = c && c.free ? T.free.rounds(c.rounds) : c && c.season ? `${T.season.fight(c.i + 1, ALL_OF)}${c.of > 1 ? `, ${T.map.round(c.step, c.of)}` : ''}${rule}` : p ? `${esc(p.city)}${c.of > 1 ? `, ${T.map.round(c.step, c.of)}` : ''}${rule}` : h.place.toLowerCase();
    const big = (t) => { t = t.replace(/\u00a0/g, ' '); const n = Math.max(...t.split(' ').map((x) => x.length)); return `<b${n > 9 ? ` style="--k:${(9 / n).toFixed(2)}"` : ''}>${esc(t)}</b>`; };
    this.set(`<section class="screen versus" style="${p ? `--g:var(--${p.zone})` : G(f)}"><div class="half a"><img src="${me.key === 'me' ? myPoster(me.id) : card(me.id)}" alt=""><div>${big(me.name.split(' ')[0])}<span>${esc(me.name.split(' ').slice(1).join(' '))}</span></div></div><div class="mid"><div><b>${T.vs}</b><small>${class5 ? `<em>${class5}</em>` : ''}${esc(name)}<br>${where.replace(/ di (?=\d)/g, '\u00a0di\u00a0')}</small></div></div><div class="half b"><img src="${card(f.id)}" alt=""><div>${big(f.nick)}<span>${c && c.net ? esc(f.sub) : `${esc(f.first)} ${esc(f.last)}`}</span></div></div><div class="ink"><i id="vsbar"></i></div></section>`);
  }
  /** Who is there for the sparring today, while he puts his gloves on. */
  mate(id, f) { this.set(`<section class="screen ringmate"><img src="${card(id)}" alt=""><div><small>${T.sparring}</small><h1>${esc(f.nick)}</h1><p>${esc(f.first)} ${esc(f.last)}</p><q>${esc(f.line)}</q></div><div class="ink"><i id="vsbar"></i></div></section>`); }
  /** While another gym is being put together. */
  going(z) { const p = z.stops.find((x) => x.kind === 'gym'); this.set(`<section class="screen going" style="--g:var(--${z.id})"><div><small>${esc(p.city)}</small><h1>${esc(p.name)}</h1><p>${esc(p.text)}</p></div></section>`); }
  progress(k) { const b = document.getElementById('vsbar'); if (b) b.style.transform = `scaleX(${k})`; }

  /** Between two rounds. list: what can be bought there (career.boosts()), drawn by lifts() where there is one. */
  corner(m, foe, list) {
    // What he has understood of you comes before everything else: it is the one thing that can be changed in a minute.
    const R = m.ai.read, known = R.side !== undefined ? 'side' : R.guard || (R.series ? 'series' : R.step ? 'step' : '');
    const last = m.cards[m.cards.length - 1], d = m.p.hp / m.p.max - m.f.hp / m.f.max, line = known ? T.mind.ada[known] : m.round === 1 && Math.random() < 0.6 ? foe.ada : pick(d > 0.12 ? T.corner.good : d < -0.12 ? T.corner.bad : T.corner.even);
    const c = (k, t, h) => `<button class="card" data-a="corner" data-v="${k}">${icon(k)}<b>${t}</b>${h}</button>`;
    this.set(`<section class="screen corner"><div class="judges">${T.cards} ${last.map((j) => `<span>${j[0]}-${j[1]}</span>`).join('')}</div><div class="cols">${ada(line)}<div class="picks">${c('ice', T.corner.ice, T.corner.iceHint)}${c('water', T.corner.water, T.corner.waterHint)}${c('grit', T.corner.grit, T.corner.gritHint)}</div>${list?.length ? this.lifts?.(m, list) || '' : ''}</div></section>`); this.room7();
  }

  /** What Ada says to who has not won. r, out, foe: as in result(). The career counts how many times it has been by the same man, until he beats him (sore, in wallet.js). */
  consoles(r, out, foe) {
    const p = out.stop, n = out.free || out.season ? 0 : this.c.s.eco.sore[p ? p.id : foe.id] || 0;
    return n >= STUCK && this.c.ease < 1 ? T.adaStuck(p?.field?.length > 1) : pick(r.winner ? T.adaLose : T.adaLose.slice(1)); // a draw is not a fight lost
  }
  result(r, out, m, foe) {
    const w = r.winner === 'p', p = m.p.stat, f = m.f.stat, title = r.winner ? (w ? T.result.win : T.result.lose) : T.result.draw, p0 = out.stop;
    const row = (l, a, b) => `<span>${l}</span><span>${a}</span><span>${b}</span>`, cards = scores(r);
    // The purse and the prize of a goal are one sum of money, and what he has learned is never among the marks that roll: it is what he will look for tomorrow.
    const G = out.goals, sum = (out.purse || 0) + (out.purse && G?.coins || 0), paid = { ...out, gems: (out.gems || 0) + (G?.gems || 0), goals: G && { ...G, coins: out.purse ? 0 : G.coins, gems: 0 } }, L = out.learned, taught = L ? [...L.moves.map((id) => T.moves[id].name), ...L.finishers.map((id) => T.finishers[id].name)] : [];
    this.set(`<section class="screen result"><div class="cols"><div class="said"><div class="ttl ${w ? 'w' : ''}">${title}</div><div class="how">${T.result[r.how]}${cards}. ${T.result.at(r.round, clock(r.time))}</div>${w ? `<p>«${esc(foe.lines.lose)}» ${esc(foe.first)}</p>` : ada(this.consoles(r, out, foe))}${taught.length ? `<p class="new7">${icon('glove')}<span>${T.result.learned(taught)}${this.rivals(out.learned) ? `<small>${T.result.choose}</small>` : ''}</span></p>` : ''}</div><div class="sum">
      <div class="tally"><span></span><span class="hd">${esc(m.name.split(' ')[0])}</span><span class="hd">${esc(foe.nick)}</span>${row(T.result.landed, p.landed, f.landed)}${row(T.result.dodged, p.dodged + p.parried, f.dodged)}${row(T.result.best, p.best, f.best)}${row(T.result.downs, m.f.downs, m.p.downs)}${m.p.rose || m.f.rose ? row(T.result.rose, m.p.rose ? 1 : 0, m.f.rose ? 1 : 0) : ''}</div>
      <div class="gain">${p0 && w && out.first && !out.more && ['cup', 'dare', 'defence', 'legend'].includes(p0.kind) ? `<span class="alt">${icon(T.map.icons[p0.kind])}${T.result[p0.kind]}</span>` : ''}${sum ? `<span>+ ${T.pt(sum)}</span>` : ''}${grown(out.growth)}${out.title ? `<span class="alt">${icon('belt')}${esc(out.title)}</span>` : ''}${this.earned(paid)}${out.sessions ? `<span class="alt">+ ${out.sessions === 1 ? T.result.one : T.result.sessions}</span>` : ''}${out.badge ? `<span class="alt">${icon('cup')}${T.season.won(out.badge[0])}</span><span class="alt">${icon('book')}${T.season.badge}</span>` : ''}${out.circuit ? `<span class="alt">${T.result.newCircuit}</span>` : ''}${out.prize ? `<span class="alt">${T.prizeWon(esc(out.prize.name))}</span>` : ''}${(out.unlocked || []).map((g) => `<span class="alt">${T.locker.unlocked(T.locker.one[g.slot], esc(g.name))}</span>`).join('')}${out.more ? `<span class="alt">${T.result.through(T.map.round(out.step + 1, out.of))}</span>` : ''}${out.zones.map((z) => `<span class="alt">${T.result.newZone(esc(z.name))}</span>`).join('')}</div>${out.division ? `<p class="turned">${icon('cup')}${T.division.enter[out.division]}</p>` : ''}${out.chapter ? `<p class="turned book5">${icon('book')}${T.life.begins(T.life.chapters[out.chapter][0])}</p>` : ''}
      ${out.double && this.app.film ? `<button class="btn ghost wide film7" data-a="watch" data-v="double">${FILM}<span><small>${T.prizes.twice}</small>${T.prizes.more(T.pt(out.double.coins))}</span></button>` : ''}
      <div class="row">${out.free ? btn('again', T.free.again, 'ghost grow') + btn('after', T.free.out, 'red grow') : out.season ? (w ? '' : btn('again', T.result.retry, 'ghost grow')) + btn('after', out.more ? T.result.on(T.map.round(out.step + 1, out.of)) : w ? T.result.next : T.season.one, 'red grow') : p0 ? (out.more || (w && out.first) ? '' : btn('fight', w ? T.result.again : T.result.retry, 'ghost grow', p0.id)) + btn('after', out.more ? T.result.on(T.map.round(out.step + 1, out.of)) : w && out.first ? T.result.next : T.result.map, 'red grow') : (w && out.first ? '' : btn('fight', T.result.again, 'ghost grow', foe.id)) + btn('after', T.result.next, 'red grow')}</div></div></div></section>`); this.room7();
  }
  /**
   * A page over the ring says where the faces of the two can be, between which heights and beside what, and the camera does it (bout.js, page and edge). In the corner: under the cards, over or beside
   * what Ada says. The page of a result makes room, too. Upright, the face of whoever has won stays above it. When there is much to tell the
   * marks draw closer, then the words of the other one go; what still does not fit rolls, a whole row at a time, and a button says how many are below and leads there. Called for each page and each size.
   */
  room7() {
    const R = this.root.querySelector('.corner:not(.ko), .result:not(.worked)'), c = R?.querySelector('.cols'), g = R?.querySelector('.gain'), b = this.app.bout; if (!c || !b) return; if (R !== this.seen7) { this.seen7 = R; this.box7?.disconnect(); if (globalThis.ResizeObserver) (this.box7 ||= new ResizeObserver(() => this.room7())).observe(R); }
    const H = R.clientHeight, W = R.clientWidth, tall = H > W; if (R.matches('.corner')) { const j = R.querySelector('.judges'); b.page = [(j.offsetTop + j.offsetHeight) / H + 0.01, tall ? c.offsetTop / H - 0.012 : 1]; b.edge = tall ? 1 : c.offsetLeft / W; return; }
    const pad = parseFloat(getComputedStyle(R).paddingTop) || 0, much = (k) => (!!g && g.scrollHeight > g.clientHeight + 2) || (tall && c.offsetTop - pad < H * k); R.classList.remove('close7', 'bare7', 'full7'); this.rest7(g, true);
    if (much(0.17)) R.classList.add('close7'); if (tall && much(0.12)) R.classList.add('bare7'); if (tall && c.scrollHeight > c.clientHeight + 2) R.classList.add('full7'); this.rest7(g); b.page = tall ? [pad / H + 0.01, c.offsetTop / H - 0.012] : [0.03, 1];
  }
  /** What is still below in the list of what has been won: how many, and the button that leads there. bare: as if everything had room. */
  rest7(g, bare = false) {
    if (!g) return; let m = g.querySelector('.more7'); if (bare) { m?.remove(); g.classList.remove('deep7'); g.style.maxHeight = ''; return; }
    const l = () => [...g.children].filter((e) => e !== m), end = (e) => e.offsetTop + e.offsetHeight; if (g.scrollHeight <= g.clientHeight + 2) return;
    g.classList.add('deep7'); m = document.createElement('button'); m.className = 'more7'; m.dataset.a = 'below'; g.append(m); const h = g.clientHeight, fit = Math.max(0, ...l().map(end).filter((y) => y <= h + 1)); if (fit) g.style.maxHeight = `${fit}px`;
    const say = () => { const n = l().filter((e) => end(e) > g.scrollTop + g.clientHeight + 3).length; m.innerHTML = `+${n}<u></u>`; m.setAttribute('aria-label', T.result.below(n)); m.classList.toggle('off', !n); }; g.onscroll = say; say();
  }
  /** The marks that are below, a page of them at a time. */
  below() { const g = this.root.querySelector('.gain'), h = g ? g.scrollTop + g.clientHeight + 3 : 0, l = g ? [...g.children].filter((e) => !e.matches('.more7') && e.offsetTop + e.offsetHeight > h) : []; if (l.length) g.scrollTo({ top: Math.min(...l.map((e) => e.offsetTop)), behavior: this.app.set.calm ? 'auto' : 'smooth' }); }
  /** Of what he has just learned, something that answers where he had an answer already. */
  rivals(l) { const M = l?.moves.length ? this.c.techniques.moves : []; return !!l && (l.finishers.length > 0 || l.moves.some((id) => M.some((x) => x !== id && slotOf(x) === slotOf(id)))); }
  // ---- a friendly match with another phone ------------------------------------------------------
  /** choices: [{ id, img, name }] to go up with; sel: the one chosen; invite: the code of an invitation that opened the page; still: he is in that challenge already, with the boxer that he had chosen. */
  friend(o) {
    const N = T.net, was = this.root.querySelector('.net .lane')?.scrollLeft, top = this.root.querySelector('.net .scroll')?.scrollTop || 0;
    const field = (k, v, more) => `<label class="field grow"><input data-i="${k}" value="${esc(v)}" ${more} autocomplete="off" spellcheck="false" enterkeyhint="done"></label>`;
    this.set(`<section class="screen solid net">${head(N.title, 'netHome')}<div class="scroll"><p class="why">${o.still ? N.still(o.invite) : o.invite ? N.invited(o.invite) : N.say}</p>
      ${o.still ? '' : `<h4 class="lbl">${N.me}</h4><div class="lane">${o.choices.map((x) => `<button data-a="netMe" data-v="${x.id}" class="${x.id === o.sel ? 'on' : ''}" aria-pressed="${x.id === o.sel}"><i><img src="${face(x.img)}" alt="" loading="lazy"></i><b>${esc(x.name)}</b></button>`).join('')}</div>
      <div class="fields"><div><h4 class="lbl">${N.name}</h4>${field('netName', o.name, `maxlength="16" autocapitalize="words" placeholder="${N.namePh}" aria-label="${N.name}"`)}</div>
      ${o.invite ? '' : `<div><h4 class="lbl">${N.code}</h4><div class="row">${field('netCode', o.code, `maxlength="4000" autocapitalize="characters" placeholder="${N.codePh}" aria-label="${N.code}"`)}${btn('netJoin', N.join)}</div></div>`}</div>`}<p class="small sent">${N.sent}</p></div>
      <div class="set">${o.invite ? `${btn('netJoin', o.still ? N.rejoin : N.joinCode(o.invite), 'red big wide')}${btn('netCreate', N.create, 'ghost wide')}` : btn('netCreate', N.create, 'red big wide')}</div></section>`);
    const lane = this.root.querySelector('.net .lane');
    if (was !== undefined && lane) { lane.scrollLeft = was; this.root.querySelector('.net .scroll').scrollTop = top; this.root.firstElementChild.classList.add('still'); }
    this.friendCode(o.code, o.invite);
  }
  /** The join button answers only when there is a whole code to join. */
  friendCode(code, invite = '') {
    const i = this.root.querySelector('[data-i="netCode"]'), j = this.root.querySelector('[data-a="netJoin"]');
    if (i && i.value !== code) i.value = code;
    if (j) j.disabled = !invite && !CODE.test(code);
  }
  /** The room: the code to give, and how the fight is played, for whoever has never seen it. */
  lobby(o) {
    const N = T.net;
    this.set(`<section class="screen solid net">${head(N.title, 'netLeave')}<div class="scroll">${o.connecting ? `<p class="why">${N.connecting}</p>` : o.create ? `<p class="why">${N.give}</p><div class="code" aria-label="${o.code.split('').join(' ')}">${o.code.split('').map((c) => `<b>${c}</b>`).join('')}</div>${btn('netShare', `${icon('share')}${N.share}`, 'red big wide withico')}<p class="small pulse">${N.waiting}</p><p class="small">${N.open}</p>` : `<p class="why">${N.waiting}</p>`}
      <div class="note how"><b>${N.howTitle}</b>${sided(N.howText, this.app.input.thumbs.flip)}</div></div><div class="set">${btn('how', T.how.short, 'ghost wide', 'net')}</div></section>`);
  }
  netCorner(m, o) {
    const last = m.cards[m.cards.length - 1] || [], N = T.net;
    const c = (k, t, h) => `<button class="card ${o.choice === k ? 'on' : ''}" data-a="corner" data-v="${k}" ${o.choice && o.choice !== k ? 'disabled' : ''} aria-pressed="${o.choice === k}">${icon(k)}<b>${t}</b>${h}</button>`;
    this.set(`<section class="screen corner"><div class="judges">${T.cards} ${last.map((j) => `<span>${j[0]}-${j[1]}</span>`).join('')}</div><div class="cols"><p class="netsay">${esc(o.choice ? N.waitOther(o.name) : o.chose ? N.chose(o.name) : T.corner.pick)} <b class="netleft">${o.left}</b></p><div class="picks">${c('ice', T.corner.ice, T.corner.iceHint)}${c('water', T.corner.water, T.corner.waterHint)}${c('grit', T.corner.grit, T.corner.gritHint)}</div></div></section>`); this.room7();
  }
  netResult(r, m, o) {
    const w = r.winner === 'p', N = T.net, none = r.how === 'NULLO', title = r.winner ? (w ? T.result.win : T.result.lose) : none ? T.result.none : T.result.draw, p = m.p.stat, f = m.f.stat;
    const row = (l, a, b) => `<span>${l}</span><span>${a}</span><span>${b}</span>`, cards = scores(r);
    const again = o.left ? '' : o.again ? `<button class="btn ghost grow" disabled>${N.asked}</button>` : btn('netAgain', o.theirs ? N.accept : N.again, 'ghost grow');
    this.set(`<section class="screen result still vs7"><div class="cols"><div class="said"><div class="ttl ${w ? 'w' : ''}">${title}</div><div class="how">${T.result[r.how]}${cards}.${r.round ? ` ${T.result.at(r.round, clock(r.time))}` : ''}</div><p>${esc(o.shut ? N.errors[o.shut] : o.left ? (r.how === 'ABBANDONO' && !w ? N.gone : o.why === 'away' || o.why === 'all' ? N.missing(o.them) : N.left(o.them)) : none && !o.theirs && !o.again ? (o.why === 'server' ? N.renewed : N.nobody) : o.theirs && !o.again ? N.wants(o.them) : o.again ? N.waitOther(o.them) : N.friendly)}</p></div><div class="sum">
      <div class="tally"><span></span><span class="hd">${N.you}</span><span class="hd">${esc(o.them.split(' ')[0])}</span>${row(T.result.landed, p.landed, f.landed)}${row(T.result.dodged, p.dodged + p.parried, f.dodged + f.parried)}${row(T.result.best, p.best, f.best)}${row(T.result.downs, m.f.downs, m.p.downs)}</div>
      <div class="row">${again}${btn('netOut', N.leave, 'red grow')}</div></div></div></section>`); this.room7();
  }
  netPause() {
    this.set(`<div class="modal"><div class="sheet stop"><h2>${T.net.live}</h2>${btn('resume', T.net.back, 'red wide big')}${btn('how', T.how.short, 'ghost wide', 'stop')}${btn('camPage', `${icon('cam')}${T.camera.title}`, 'ghost wide withico', 'pause')}${btn('optionsPause', T.options.title, 'ghost wide')}${btn('quit', T.net.forfeit, 'ghost wide')}</div></div>`);
  }
  netFail(text) {
    this.set(`<section class="screen solid net">${head(T.net.title, 'netHome')}<div class="scroll"><div class="note">${esc(text)}</div></div><div class="set">${btn('online', T.net.retry, 'red big wide')}${btn('netHome', T.net.leave, 'ghost wide')}</div></section>`);
  }
  /** The end of a road. which: 'end' the national title, 'world' the title of the world, 'legend' the last of all, which looks back at the whole of it: the numbers of his book. */
  ending(name, which = 'end') {
    const E = T[which], N = T.life.cells, L = which === 'legend' && read(this.c.s), sum = L ? `<div class="nums">${[[L.fights, N.fights], [L.w, N.w], [L.ko, N.ko], [L.belts, N.belts]].map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</div>` : ''; this.set(`<section class="screen pg ending ${which}" data-page="ending"><div class="crowned"><h1${E.title.length > 9 ? ' class="long"' : ''}>${E.title}</h1><p>${esc(name)}</p>${sum}</div><div class="air sight" aria-hidden="true"></div><div class="desk"><div class="scroll">${E.text.map((t) => `<p>${t}</p>`).join('')}</div>${btn('hubNew', E.cont, 'red big wide')}</div></section>`);
  }

  /** One exercise: how it works, the levels, what the chosen one asks and pays. keys: is there a keyboard? */
  drillIntro(k, level, keys = '') {
    const d = T.drills[k], c = this.c, top = c.top(k), m = c.mark(k, level), L = k === 'bag' ? LV.bag[level] : null;
    this.set(`<section class="screen work"><div class="sheet"><div class="row"><span class="ic">${icon(k)}</span><h2 class="grow">${d.name}</h2>${m[0] ? `<span class="small" style="text-align:right">${T.record}<b class="d" style="display:block;font-size:24px">${dots(m[0])}</b></span>` : ''}</div><p>${sided(d.how, this.app.input.thumbs.flip)}${keys ? ` <span class="small">${esc(keys)}</span>` : ''}</p>
      <div class="lvs">${T.levels.map((name, i) => { const q = c.mark(k, i)[1]; return `<button data-a="drill" data-v="${k}:${i}" class="${i === level ? 'on' : ''}" aria-pressed="${i === level}" aria-label="${T.level} ${i + 1}, ${name}" ${i > top ? 'disabled' : ''}>${i > top ? icon('lock') : `<b>${i + 1}</b><span>${[0, 1, 2].map((j) => star(q >> j & 1)).join('')}</span>`}</button>`; }).join('')}</div>
      <div class="aims"><b class="d">${T.levels[level]}</b>${GOALS[k][level].map((g, i) => `<div>${star(m[1] >> i & 1)}<span class="grow">${T.goals[g[0]](g[1], k, L)}</span>${m[1] >> i & 1 ? '' : `<i>${T.pt(PAY[level])}</i>`}</div>`).join('')}</div>
      ${level === top && top < LEVELS - 1 ? `<p class="small">${T.passed}.</p>` : ''}<div class="row">${btn('train', T.back, 'ghost')}${btn('drillGo', c.s.sessions ? T.go : T.trainFree, 'red grow', `${k}:${level}`)}</div></div></section>`);
  }
  /** r: what the career made of it; y: the tally, for the goals. */
  drillEnd(k, level, y, r, why) {
    const c = this.c, n = c.s.sessions, bits = y.stars, more = !!(bits & 1) && level < LEVELS - 1, L = k === 'bag' ? LV.bag[level] : null, ceil = (w) => w === 'react' || w === 'taken' || w === 'breath';
    const chips = [r.local ? `<span class="alt">${T.map.local}</span>` : '', r.purse ? `<span>+${T.pt(r.purse)}</span>` : '', r.record ? `<span class="alt">${T.newRecord}</span>` : '', r.opened ? `<span class="alt">${T.opened(r.opened + 1)}</span>` : '', ...r.prizes.map((p) => `<span class="alt">${T.prizeWon(p.name)}</span>`)].join('');
    this.set(`<section class="screen result worked"><div class="cols"><div class="said"><div class="stars3" role="img" aria-label="${T.star(count(bits))}">${[0, 1, 2].map((i) => star(i < count(bits))).join('')}</div><h1>${why ? T.dropped : T.drillEnd[bits & 1 ? count(bits) : 0]}</h1><p class="how">${dots(y.points)} ${T.points}<br><span class="small">${T.drills[k].name}, ${T.level.toLowerCase()} ${level + 1}. ${T.work} ${y.score}%</span></p></div>
      <div class="sum"><div class="aims">${GOALS[k][level].map((g, i) => { const v = y.value(g[0]); return `<div class="${r.fresh >> i & 1 ? 'new' : ''}">${star(bits >> i & 1)}<span class="grow">${T.goals[g[0]](g[1], k, L)}</span><i>${ceil(g[0]) && g[0] !== 'breath' && !(bits >> i & 1) && v <= g[1] ? T.idleGoal : ceil(g[0]) ? dots(v) : `${dots(Math.min(v, g[1]))}/${dots(g[1])}`}</i></div>`; }).join('')}</div>${progress(r, this.c.nameOf(r.who))}${chips ? `<div class="gain">${chips}</div>` : ''}${r.session ? '' : `<p class="small">${T.trainFreeHint}</p>`}
      ${more ? `<div class="out"><div class="row">${btn('train', T.hub.train, 'ghost')}${btn('drillGo', T.again, 'ghost grow', `${k}:${level}`)}</div>${btn('drill', T.nextLevel, 'red wide', `${k}:${level + 1}`)}</div>` : `<div class="row">${btn('train', T.hub.train, 'ghost')}${btn('drillGo', `${T.again}${n ? ` (${n})` : ''}`, 'red grow', `${k}:${level}`)}</div>`}</div></div></section>`);
  }

  combos() {
    const s = this.c.s, k = punchSign(s.south), X = T.tech, has = this.c.techniques, top = this.listAt || this.root.querySelector('.tech[data-page="combos"] .scroll')?.scrollTop || 0; this.listAt = 0;
    // Every way there is, the shop of the career too, with its price.
    const lock = (w, id) => { const at = this.moveSale(id); return `<span class="small lk">${icon('lock')}<span>${X.learn(X.or([...waysTo(w).map(wayOf), ...(at ? [X.way.buy(at)] : [])]))}${w.maestro && this.app.accounts ? `. ${X.buy}` : ''}</span></span>`; }, known = (w) => { const l = waysTo(w).filter((id) => s.beaten.includes(id) || s.won.includes(id)); return !w.from ? X.known : l.length ? X.learnt(X.or(l.map(wayOf))) : ''; };
    // What it does, in figures: those of the rules, all its blows together; the time that he is left open is the one of the last blow.
    const data = (id) => { const N = moveNums(id), cell = (k, v) => `<div><dt>${X.nums[k]}</dt><dd>${v}</dd></div>`; return `<dl class="nums5">${cell('dmg', comma(N.dmg))}${cell('st', comma(N.st))}${cell('cost', N.cost)}${cell('rec', X.sec(comma(N.rec)))}</dl><p class="fx5">${N.fx.map((t) => `<span>${t}</span>`).join('')}</p>`; };
    const line = (on, sel, act, id, name, what, more, w, key = id, body = '') => { const how = on && known(w) ? `<small class="how5">${known(w)}</small>` : ''; return on && act ? `<li><button class="tq${sel ? ' on' : ''}" data-a="${act}" data-v="${id}" aria-pressed="${sel}"><b>${name}</b>${moveSign(key)}<span>${sel ? X.chosen : X.choose}</span>${more}<p>${what}</p>${body}${how}</button></li>` : `<li class="tq${on ? '' : ' off'}"><b>${name}</b>${moveSign(key)}${more}<p>${what}</p>${body}${how}${on ? '' : lock(w, key)}</li>`; };
    // Of the moves with the same way in one answers, and he says which: there is something to press only where he knows more than one.
    const ways = (l) => l.map((k) => { const L = ANSWERS[k], n = L.filter((id) => has.moves.includes(id)).length, now = this.c.answers(k); return `<h4 class="when">${T.moves[L[0]].when}</h4><ul class="tqs">${L.map((id) => line(has.moves.includes(id), id === now, n > 1 ? 'equip' : '', `${k}:${id}`, T.moves[id].name, T.moves[id].what, costOf(id) === COST ? '' : `<small>${X.master(costOf(id))}</small>`, MOVES[id], id, data(id))).join('')}</ul>`; }).join('');
    const fin = (id) => line(has.finishers.includes(id), has.finish === id, 'finisher', id, T.finishers[id].name, T.finishers[id].what, '', FINISHERS[id]);
    const done = (n) => `<span class="small" style="display:block;margin-top:4px">${s.combos[n] ? `${T.combos.done}: ${s.combos[n]}` : T.combos.todo}</span>`;
    const own3 = (wins, i) => { const q = s.mine[i]; return i >= places(s) ? `<li class="tq off"><b>${X.place(i + 1)}</b><span class="small lk">${icon('lock')}${X.places(wins)}</span></li>` : `<li><button class="tq${q ? ' on' : ''}" data-a="compose" data-v="${i}"><b>${q ? NAMES[q.n] : X.empty}</b>${q ? `<span>${X.edit}</span><p class="blows">${q.seq.map((x) => { const w = blow(x, s.south); return `<i>${w.sign}${w.name}</i>`; }).join('')}</p>${done(NAMES[q.n])}` : ''}</button></li>`; };
    this.set(`<section class="screen solid tech" data-page="combos">${head(X.title, this.app.movesFrom || 'train')}<div class="scroll"><p class="vee">${gesture(this.app.opt.tDeed ? 'deedB' : 'vee')}<span>${this.app.opt.tDeed ? X.how : X.bare}</span></p><p class="small" style="margin-top:8px">${X.tint((fx, word) => `<b style="color:${TINT[fx]}">${word}</b>`)}</p>
      <h3 class="lbl">${X.counters}</h3><p class="small">${X.countersSay(COST, DEAR)}</p>${SLOTS.some((k) => ANSWERS[k].filter((id) => has.moves.includes(id)).length > 1) ? `<p class="small">${X.pick}</p>` : ''}${ways(DEFENCES)}
      <h3 class="lbl">${X.series}</h3><p class="small">${X.seriesSay(RUN.long, COST, DEAR)}</p>${ways(CHAINS)}
      <h3 class="lbl">${X.finals}</h3><p class="small">${X.finalsSay(Math.round(FINISH.hp * 100), FINISH.cost)}</p><ul class="tqs">${[...LEARNED, ...has.finishers.filter((id) => !LEARNED.includes(id))].map(fin).join('')}</ul>
      <h3 class="lbl">${X.mine}</h3><p class="small">${X.combosSay}</p><ul class="tqs">${PLACES.map(own3).join('')}</ul>
      <h3 class="lbl">${X.combos}</h3><p class="small" style="margin-bottom:8px">${T.combos.hint}</p>${COMBOS.map((c) => `<div class="note"><b>${c.name}</b>${c.seq.map(k).join('')}<span class="small" style="display:block;margin-top:4px">${s.combos[c.name] ? `${T.combos.done}: ${s.combos[c.name]}` : T.combos.todo}</span></div>`).join('')}</div></section>`);
    if (top) this.root.querySelector('.tech .scroll').scrollTop = top;
  }

  /** Writing a combination: q, what is written so far, { i: place, n: name, seq }. */
  compose(q) {
    const list = this.root.querySelector('.tech[data-page="combos"] .scroll'); if (list) this.keptAt = list.scrollTop; // where to come back to
    const s = this.c.s, X = T.tech, C = X.compose, why = fault(q.seq, s.mine.filter((_, j) => j !== q.i)), full = q.seq.length >= MOST;
    this.set(`<section class="screen solid tech" data-page="compose">${head(C.title, 'combos')}<div class="scroll"><p class="small">${C.how}</p>
      <div class="note seq"><b>${NAMES[q.n]}</b><ol>${Array.from({ length: MOST }, (_, j) => { const w = q.seq[j] && blow(q.seq[j], s.south); return `<li class="${w ? 'on' : ''}">${w ? `${w.sign}<span>${w.name}</span>` : j + 1}</li>`; }).join('')}</ol><p class="small" aria-live="polite">${why ? C.fault[why] : X.worth(worth(q.seq))}</p></div>
      <div class="punches">${PUNCHES.map((x) => { const w = blow(x, s.south); return `<button data-a="cAdd" data-v="${x}"${full ? ' disabled' : ''}>${w.sign}<span>${w.name}</span></button>`; }).join('')}</div>
      <div class="duo">${btn('cUndo', C.undo, 'ghost wide')}${btn('cName', C.name, 'ghost wide')}</div>
      <div style="display:grid;gap:8px;margin-top:10px"><button class="btn wide" data-a="cSave"${why ? ' disabled' : ''}>${C.save}</button>${s.mine[q.i] ? btn('cDrop', C.drop, 'ghost wide') : ''}</div></div></section>`);
  }

  options(from = 'hub') {
    const o = this.c.s.set, O = T.options, tog = (k, l) => `<div class="opt"><span>${l}</span>${seg('set:' + k, [O.off, O.on], o[k] ? 1 : 0)}</div>`, sl = (k, l) => `<label class="opt"><span>${l}</span><input type="range" min="0" max="1" step="0.05" data-i="vol:${k}" value="${o[k]}"></label>`, ch = (k, l, list) => `<div class="opt"><span>${l}</span>${seg('set:' + k, list, Math.round(o[k]))}</div>`;
    this.set(`<section class="screen solid" data-at="options">${head(O.title, from === 'pause' ? 'pauseBack' : 'hub')}<div class="scroll"><div class="duo">${btn('controls', `${icon('pad')}${O.controls}`, 'wide withico', from)}${btn('camPage', `${icon('cam')}${T.camera.title}`, 'wide withico', from)}</div>${sl('music', O.music)}${sl('sfx', O.sfx)}${sl('amb', O.amb)}<p class="small pulse">${O.ambHint}</p>${from === 'pause' ? '' : ch('level', O.level, O.levels)}${ch('aid', O.aid, O.aids)}${ch('shake', O.shake, O.shakes)}${tog('flash', O.flash)}${tog('calm', O.calm)}${tog('blood', O.blood)}${this.app.canBuzz || this.app.input.padOn ? tog('haptics', O.haptics) : ''}<div class="opt"><span>${O.quality}</span><div class="seg">${[0, 3, 1, 2].map((i) => `<button data-a="set:quality" data-v="${i}" class="${i === pictureOf(o) ? 'on' : ''}" aria-pressed="${i === pictureOf(o)}">${O.qualities[i]}</button>`).join('')}</div></div><p class="small pulse">${O.qualityHint}</p>${fellLine(pictureOf(o), falls.s)}${this.app.heat?.line || ''}<div class="opt"><span>${O.rate}</span><div class="seg">${CHOICES.map((r, i) => `<button data-a="set:rate" data-v="${r}" class="${r === rateOf(o.rate) ? 'on' : ''}" aria-pressed="${r === rateOf(o.rate)}">${O.rates[i]}</button>`).join('')}</div></div><p class="small pulse">${O.rateHint}</p><p class="small pulse">${this.app.stage?.pulse ? O.pulse(this.app.stage.pulse) : O.noPulse}</p>
      <div style="display:grid;gap:8px;margin-top:16px">${btn('diag', T.diag.title, 'ghost wide', from)}${btn('how', O.how, 'ghost wide', from)}${from === 'pause' ? '' : `${this.app.home.way ? btn('home', T.home.title, 'ghost wide') : ''}${btn('lesson', T.lesson.title, 'ghost wide')}${btn('credits', O.credits, 'ghost wide')}${this.app.host.privacy.shown ? btn('privacy', T.privacy.title, 'ghost wide') : ''}<claude-share></claude-share>${btn('resetAsk', O.reset, 'ghost wide')}${this.app.home.kept ? `<p class="small" style="text-align:center">${T.home.kept}</p>` : ''}`}<p class="small" style="text-align:center">${T.home.version(VERSION)}</p></div></div></section>`);
  }
  /** What this device does with the game: figures of the last fight, the device, and what may be done about it. */
  diag(from = this.diagFrom || 'hub') {
    this.diagFrom = from; const D = T.diag, O = T.options, o = this.c.s.set;
    this.set(`<section class="screen solid" data-at="diag">${head(D.title, from === 'pause' ? 'optionsPause' : 'options')}<div class="scroll"><pre class="diag">${esc(this.app.report())}</pre><div style="display:grid;gap:8px;margin-top:12px">${btn('diagCopy', D.copy, 'wide')}</div>
      <div class="opt"><span>${O.fps}</span>${seg('set:fps', [O.off, O.on], o.fps ? 1 : 0)}</div><p class="small pulse">${D.fpsHint}</p></div></section>`);
  }
  /** How he plays: the four ways, the glass as he wants it, the controller and what each of its buttons does. keep: drawn again where it was. */
  controls(from = this.ctlFrom || 'hub', keep = false) {
    this.ctlFrom = from; const o = this.c.s.set, C = T.controls, O = T.options, I = this.app.input, mode = Math.round(o.ctrl), top = keep ? this.root.querySelector('.ctl .scroll')?.scrollTop || 0 : 0;
    const custom = mode === 1 || mode === 3, kind = I.kind || 'pad', M = I.device.map, signs = parseSigns(o.tMap), wait = this.app.binding || '';
    const sl = (k, l, show) => { const [a, b] = LIMITS[k]; return `<label class="opt"><span>${l}<b data-o="${k}">${show(o[k])}</b></span><input type="range" min="${a}" max="${b}" step="${STEPS[k]}" data-i="ctl:${k}" value="${o[k]}"></label>`; };
    const ch = (k, l, list) => `<div class="opt"><span>${l}</span>${seg('set:' + k, list, typeof o[k] === 'boolean' ? +o[k] : Math.round(o[k]))}</div>`;
    const touch = `<h3>${C.touchTitle}</h3><div class="kprev${custom && o.tSwap ? ' swap' : ''}" style="--k:${o.tKnob};--shade:${o.tShade};--split:${custom ? o.tSplit : 0.5};--strip:${custom ? o.tStrip : 0.25}" aria-hidden="true"><i class="zc">${icon('cam')}</i>${['L', 'R'].map((h, i) => `<i class="z${h}"><b>${C.hands[i]}</b>${gesture('hand', h)}</i>`).join('')}${KNOBS}</div>${sl('tKnob', C.knob, C.pct)}${sl('tShade', C.shade, C.pct)}${ch('tDeed', C.deed, C.deeds)}${ch('tAuto', C.auto, [O.off, O.on])}<p class="small">${C.autoNote}</p>${sl('tMove', C.move, C.pct)}${sl('tFlick', C.flick, C.pct)}${sl('tHold', C.hold, C.ms)}${custom ? `
      ${ch('tSwap', C.side, C.sides)}${sl('tSplit', C.split, C.pct)}${sl('tStrip', C.strip, C.pct)}${o.tSwap ? `<p class="small pulse">${C.swapNote}</p>` : ''}
      <h3>${C.signs}</h3><p class="small">${C.signsHint}</p><div class="binds">${Object.keys(SIGNS).map((s) => `<label class="bind">${glyph(s, o.tSwap)}<span>${sided(C.signNames[s], o.tSwap)}</span><select data-i="sign:${s}" aria-label="${esc(sided(C.signNames[s], o.tSwap))}">${choices(s).map((f) => `<option value="${f}"${f === (signs[s] || SIGNS[s]) ? ' selected' : ''}>${C.does[f]}</option>`).join('')}</select></label>`).join('')}</div><p class="small pulse">${C.fixed}</p>` : `<p class="small pulse">${C.onlyCustom}</p>`}`;
    const pad = `<h3>${C.padTitle}</h3><p class="padline${I.padOn ? ' on' : ''}">${!navigator.getGamepads ? C.noApi : I.padOn ? `${C.found(T.pads.names[kind])}${I.standard ? '' : ` ${C.odd}`}<small>${esc(I.name.slice(0, 90))}</small>` : C.none}</p>${I.padOn ? `<p class="small" data-o="padtest">${C.test}</p>` : ''}
      <p class="small">${C.sticks}</p>${sl('pSens', C.stick, C.pct)}${sl('pDead', C.dead, C.pct)}${sl('pTrig', C.trig, C.pct)}${sl('pCam', C.cam, C.pct)}${ch('pCamY', C.camY, C.camYs)}
      <h3>${C.buttons}</h3><p class="small">${I.padOn ? C.buttonsHint : C.needPad}</p><div class="binds">${ACTIONS.map((a) => `<button class="bind${wait === a ? ' wait' : ''}" data-a="bind" data-v="${a}"><span>${C.acts[a]}</span><kbd>${wait === a ? C.press : M[a] === undefined ? C.free : esc(label(kind, M[a]))}</kbd></button>`).join('')}</div>`;
    this.set(`<section class="screen solid ctl${keep ? ' still' : ''}">${head(C.title, from === 'pause' ? 'optionsPause' : 'options')}<div class="scroll"><div class="seg four">${C.modes.map((l, i) => `<button data-a="set:ctrl" data-v="${i}" class="${i === mode ? 'on' : ''}" aria-pressed="${i === mode}">${l}</button>`).join('')}</div><p class="about">${C.about[mode]}</p>
      ${mode === 2 ? '' : touch}${mode >= 2 || I.padOn ? pad : ''}<div style="display:grid;gap:8px;margin-top:18px">${btn('ctlReset', C.reset, 'ghost wide')}</div></div></section>`);
    this.ctl = true; if (top) this.root.querySelector('.scroll').scrollTop = top;
  }
  /** A value next to its slider, the picture of the glass, the last button seen: what changes on the page of the controls without drawing it again. */
  controlShow(k, v) {
    const C = T.controls, e = this.root.querySelector(`.ctl [data-o="${k}"]`); if (e) e.textContent = k === 'tHold' ? C.ms(v) : k === 'padtest' ? v : C.pct(v);
    const n = this.root.querySelector('.kprev'), q = { tKnob: '--k', tShade: '--shade', tSplit: '--split', tStrip: '--strip' }[k]; if (n && q) n.style.setProperty(q, v);
  }
  /** The camera: a plan of the ring to drag it on, the same things as sliders, and the real view behind the panel. */
  camera(from = 'hub') {
    this.camFrom = from; const o = this.c.s.set, C = T.camera, h = hand(Math.round(o.camSide), this.app.south), on = Math.round(o.cam);
    const sl = (k, l, a, b, v) => `<label><span>${l}</span><input type="range" min="${a}" max="${b}" step="${(b - a) / 100}" data-i="${k}" value="${v}"></label>`;
    this.set(`<section class="screen campage"><div class="panel"><div class="head">${ico(from === 'pause' ? 'optionsPause' : 'options', 'back', T.back)}<h2>${C.title}</h2>${btn('camReset', C.reset, 'ghost slim')}</div><div class="scroll">
      ${seg('camView', C.views, on)}<div class="camgrid"><svg class="plan" viewBox="0 0 120 120" role="img" aria-label="${C.map}"><path class="rg" d="M18 18h84v84H18z"/><path class="rg in" d="M22 22h76v76H22z"/><path class="cone"/><g class="foe"><ellipse cx="60" cy="50" rx="8" ry="3.6"/><circle cx="60" cy="50" r="3.4"/></g><g class="me"><ellipse cx="60" cy="70" rx="8" ry="3.6"/><circle cx="60" cy="70" r="3.4"/></g><g class="cam"><circle r="9"/><path d="M-4 -3h6v6h-6zM2 -1l4 -2v6l-4 -2"/></g></svg>
      <div class="sls">${sl('camTurn', C.turn, -60, 60, o.camTurn * h)}${sl('camZoom', C.zoom, -1, 1, -o.camZoom)}${sl('camRise', C.rise, -1, 1, o.camRise)}</div></div>
      <div class="pair"><div><span>${C.side}</span>${seg('set:camSide', C.sides, Math.round(o.camSide))}</div><div><span>${C.live}</span>${seg('set:camLive', [T.options.off, T.options.on], o.camLive ? 1 : 0)}</div></div><p class="small">${C.hint}</p></div></div></section>`);
    // While a finger is on a control the panel lets the picture through.
    const box = this.root.querySelector('.campage'), plan = box.querySelector('.plan');
    for (const e of box.querySelectorAll('input')) { e.addEventListener('pointerdown', () => box.classList.add('peek')); for (const k of ['pointerup', 'pointercancel', 'change']) e.addEventListener(k, () => box.classList.remove('peek')); }
    const drag = (e) => {
      const r = plan.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 120 - 60, y = ((e.clientY - r.top) / r.height) * 120 - 60, S = this.c.s.set, sd = hand(Math.round(S.camSide), this.app.south);
      const base = frame({ aspect: innerWidth / innerHeight, view: Math.round(S.cam), hand: sd }), az = Math.atan2(x, y) * 180 / Math.PI, d = Math.hypot(x, y) / 14 / Math.hypot(base.x, base.z);
      for (const [k, v] of [['camTurn', Math.abs(az) > 125 ? (az > 0 ? 60 : -60) : az - base.az], ['camZoom', Math.log2(Math.max(0.3, d)) / 0.42]]) { const i = box.querySelector(`[data-i=${k}]`); i.value = v; this.app.input_(k, i.value); }
    };
    plan.addEventListener('pointerdown', (e) => { e.preventDefault(); try { plan.setPointerCapture(e.pointerId); } catch { /* synthetic events */ } this.dragging = true; box.classList.add('peek'); drag(e); });
    plan.addEventListener('pointermove', (e) => { if (this.dragging) drag(e); }); for (const k of ['pointerup', 'pointercancel']) plan.addEventListener(k, () => { this.dragging = false; box.classList.remove('peek'); });
    this.cameraDraw();
  }
  /** Moves the camera on the plan of the ring. */
  cameraDraw() {
    const P = this.root.querySelector('.plan'); if (!P) return;
    const o = this.c.s.set, asp = innerWidth / innerHeight, f = frame({ aspect: asp, view: Math.round(o.cam), turn: o.camTurn, zoom: o.camZoom, rise: o.camRise, hand: hand(Math.round(o.camSide), this.app.south) });
    const x = 60 + f.x * 14, y = 60 + f.z * 14, a = Math.atan2(f.lx - f.x, f.z - f.lz), w = Math.min(0.75, Math.atan(Math.tan((f.fov * Math.PI) / 360) * asp)), end = (q) => `${(x + Math.sin(q) * 92).toFixed(1)} ${(y - Math.cos(q) * 92).toFixed(1)}`;
    P.querySelector('.cone').setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${end(a - w)}L${end(a + w)}z`);
    P.querySelector('.cam').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI - 90).toFixed(1)})`);
  }
  /** The gestures, one next to the other, in the order in which one needs them: punches, defence, legs, special moves. few: only those that a fight cannot do without. */
  signs(few) {
    const H = T.how, o = this.app.opt, flip = this.app.input.thumbs.flip, row = ([g, a, b, s]) => `<div>${gesture(g, g === 'walkH' && flip ? 'R' : s)}<span><b>${b}</b>${sided(a, flip)}</span></div>`;
    return [H.attack, H.defence, H.legs, H.more1].map(([name, rows, n]) => `<h3 class="lbl">${name}</h3>${rows === H.legs[1] && o.tAuto ? `<p class="small">${H.alone}</p>` : ''}<div class="howto${rows === H.attack[1] ? ' eight' : ''}">${rows.slice(0, few ? n : 99).map((r) => row(r[0] === 'deedB' && !o.tDeed ? H.vee : r)).join('')}</div>`).join('');
  }
  /** The glass has changed: what each half of it does now, before the first bell with it. a, v: where he was going. */
  news(a, v) { const first = this.c.newcomer; this.set(`<section class="screen solid" data-at="signs"><div class="head">${a === 'go' ? ico('mapAt', 'back', T.back, v) : ico('hub', 'back', T.back)}<h2>${first ? T.how.short : T.how.newTitle}</h2></div><div class="scroll"><p>${first ? T.how.firstText : T.how.newText}</p>${this.signs(true)}</div><div class="row pair" style="padding-top:8px">${btn('lessonHere', T.how.newTry, 'ghost')}<button class="btn red grow" data-a="known" data-then="${esc(`${a}|${v ?? ''}`)}">${T.how.newGo}</button></div></section>`); }
  /** Once, before the next bell: the techniques that the wins of before had taught already when they came into the game. */
  taught(a, v, ids) {
    const N = T.tech.news; this.set(`<section class="screen solid tech" data-page="taught" data-at="taught"><div class="head">${a === 'go' ? ico('mapAt', 'back', T.back, v) : ico('hub', 'back', T.back)}<h2>${N.title}</h2></div><div class="scroll"><p>${N.say}</p><ul class="tqs">${ids.map((id) => { const m = T.moves[id], w = m || T.finishers[id]; return `<li class="tq"><b>${w.name}</b><small>${m ? m.when : N.final}</small><p>${w.what}</p></li>`; }).join('')}</ul></div><div class="row pair" style="padding-top:8px">${btn('combos', N.go, 'ghost')}<button class="btn red grow" data-a="heard" data-then="${esc(`${a}|${v ?? ''}`)}">${N.ok}</button></div></section>`);
  }
  how(from) { this.set(`<section class="screen solid" data-at="how">${head(T.how.title, from === 'pause' ? 'optionsPause' : from === 'stop' ? 'pauseBack' : from === 'net' ? 'netBack' : 'options')}<div class="scroll"><p>${T.how.intro}</p>${this.signs()}<div style="margin-top:14px;display:grid;gap:9px">${T.how.more.map((t) => `<p>${t}</p>`).join('')}${T.how.keys.map((t) => `<p class="small">${t}</p>`).join('')}</div></div></section>`); }
/** What is ours, and what others have made with the licence of each (licences.js); inside an app also what that app carries besides. id: the text of one of them, whole, as it came with that thing; of a licence inside an app, the words of its own libraries. */
  credits(id) {
    const L = T.licences, own = (INSIDE[shell.platform] || []).map((g, i) => ({ ...g, id: `in${i}`, name: g.lic === 'not said' ? L.unsaid : esc(g.lic).replaceAll(', with more', L.more) || (g.text ? L.notes : ''), lic: '' })), x = [...OTHERS, ...own].find((o) => o.id === id && o.text); if (x) {
      this.set(`<section class="screen solid" data-at="credits">${head(x.name, 'credits', '', ...(x.name.length > 26 ? ['tall'] : []))}<div class="scroll">${x.lic ? `<p class="small">${x.lic}</p>` : ''}<pre class="diag" aria-live="polite">${L.wait}</pre></div></section>`); const at = this.root.querySelector('.diag');
      return fetch(x.text).then((r) => (r.ok ? r.text() : Promise.reject()), () => Promise.reject()).then((t) => (x.libs && x.text.startsWith('fonts/') ? t.replace(/(END OF TERMS AND CONDITIONS)[^]*/, '$1') : x.libs?.length ? wordsOf(t, x.libs, own.flatMap((g) => g.libs)) : t), () => L.no(x.text)).then((text) => { if (!at?.isConnected) return; const l = pieces(text); if (l.length > 1) at.removeAttribute('aria-live'); at.replaceChildren(...l.map((t) => Object.assign(document.createElement('div'), { textContent: t }))); }); // the terms are the same for everybody; what comes after them, in that file, is about the typeface. Who listens to the screen hears a short text as soon as it comes; one of many pages is there to be looked through
    }
    const row = (o, ...small) => { const s = `<span class="grow"><b>${o.name}</b>${small.filter(Boolean).map((t) => `<small>${t}</small>`).join('')}</span>`; return o.text ? `<button class="rw" data-a="credits" data-v="${o.id}" aria-label="${o.name}${o.lic && `, ${o.lic}`}: ${L.read}">${s}<em class="t">${L.read}</em></button>` : `<div class="rw">${s}</div>`; };
    this.set(`<section class="screen solid" data-at="credits">${head(T.options.credits, 'options')}<div class="scroll credits">${T.credits.map((t) => `<p>${t}</p>`).join('')}<h3 class="lbl">${L.title}</h3><p class="small">${L.say}</p><ol class="rows">${OTHERS.map((o) => `<li>${row(o, o.lic, L.what[o.id])}</li>`).join('')}</ol>${own.length ? `<h3 class="lbl">${L.inside}</h3><p class="small">${own.some((g) => g.name) ? L.insideAll : L.insideSay}</p>${own.map((g) => `${g.name ? row(g, esc(g.at || '')) : ''}${g.libs.length ? `<ul class="libs">${g.libs.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`).join('')}` : ''}</div></section>`);
  }
  confirm(text, yes, yesA, no, noA, more = '') { this.add(`<div class="modal"><div class="sheet"><h2>${text}</h2>${more ? `<p>${more}</p>` : ''}${btn(yesA, yes, 'red wide')}${btn(noA, no, 'ghost wide')}</div></div>`); }
  pause(kind) { if (kind === 'net') return this.netPause(); this.set(`<div class="modal"><div class="sheet stop"><h2>${T.pause.title}</h2>${btn('resume', T.pause.resume, 'red wide big')}${btn('how', T.how.short, 'ghost wide', 'stop')}${kind !== 'drill' ? btn('camPage', `${icon('cam')}${T.camera.title}`, 'ghost wide withico', 'pause') : ''}${btn('optionsPause', T.options.title, 'ghost wide')}${btn('quit', kind === 'fight' ? T.pause.leave : T.quit, 'ghost wide')}${kind === 'fight' ? `<p class="small">${T.pause.leaveHint}</p>` : ''}</div></div>`); }

  /** Ada's words. tap: this step goes on with a touch, anywhere: 'hello' or 'bye'; in the others her words are the way to stop. */
  lesson(text, tap) { this.set(tap ? `<div class="page" data-a="lessonTap"><div class="lesson">${ada(text)}</div><p class="tapon">${T.lesson.tap}</p>${tap === 'hello' ? `<button class="skip" data-a="lessonSkip">${T.lesson.skip}</button>` : ''}</div>` : `<div class="lesson" data-a="pause" role="button" aria-label="${T.hud.pause}">${ada(text)}</div>`); }
}

Object.assign(Ui.prototype, Pages, RingPages, CareerPages);

/** Ink and paper grain for the posters, made once. */
function paper() {
  const c = document.createElement('canvas'); c.width = c.height = 220; const g = c.getContext('2d'), d = g.createImageData(220, 220);
  for (let i = 0; i < d.data.length; i += 4) { const n = Math.random(), v = n < 0.02 ? 120 : 205 + Math.random() * 50; d.data[i] = v; d.data[i + 1] = v * 0.985; d.data[i + 2] = v * 0.95; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL('image/png')})`);
}
