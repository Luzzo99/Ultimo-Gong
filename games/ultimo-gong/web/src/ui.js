// Screens around the fight. Each method fills #ui; clicks come back through app.do(name, arg).
import { dots, T } from './text.js';
import { ALL, CIRCUITS, FOES } from './roster.js';
import { flag, profile } from './profile.js';
import { DRILL_SKILLS, recipe, tierOf } from './stats.js';
import { CODE } from './net.js';
import { COMBOS } from './sim.js';
import { DRILLS, GEAR, item, LIMITS } from './career.js';
import { DOES, parseSigns, SIGNS } from './thumbs.js';
import { ACTIONS, label } from './pads.js';
import { esc } from './hud.js';
import { VERSION } from './version.js';
import { drawn, gesture, icon, star } from './icons.js';
import { LV } from './drills.js';
import { count, GOALS, LEVELS, PAY, TRAINS } from './games.js';
import { frame, hand } from './camera.js';
import { beat, BOOST, doneOf, own, seen, stop, suits, titles, TOUR, zone, zoneOpen } from './world.js';

export const picture = (id) => `assets/cards/${id}.webp`, face = (id) => `assets/cards/${id}_f.webp`; const card = picture;
const G = (f) => `--g:var(--${f.zone || CIRCUITS[f.circuit].id})`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const btn = (a, label, cls = '', arg = '') => `<button class="btn ${cls}" data-a="${a}"${arg !== '' ? ` data-v="${esc(arg)}"` : ''}>${label}</button>`;
export const ico = (a, name, label, arg = '') => `<button class="icon" data-a="${a}"${arg !== '' ? ` data-v="${esc(arg)}"` : ''} aria-label="${esc(label)}">${icon(name)}</button>`;
const head = (t, back = 'hub') => `<div class="head">${ico(back, 'back', T.back)}<h2>${t}</h2></div>`;
const seg = (a, list, on) => `<div class="seg">${list.map((l, i) => `<button data-a="${a}" data-v="${i}" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}">${l}</button>`).join('')}</div>`;
export const ada = (text) => `<div class="say"><img src="${face('ada')}" alt="Ada"><p>${esc(text)}</p></div>`;
/** Ada has something to propose: her words are a button. */
const adaAsk = (text, a, go, badge) => `<button class="say ask" data-a="${a}"><img src="${face('ada')}" alt="Ada"><p>${esc(text)}<b>${go}</b></p><span class="badge">${badge}</span></button>`;
/** What a piece of gear does, in words. */
export const perks = (g) => Object.entries(g.perks).map(([k, v]) => `+${v < 1 ? Math.round(v * 100) + '%' : v} ${T.perks[k]}`).join(', ') || T.locker.noPerk;
/** The ten stats two by two: the value, and behind it, fainter, how far it can get. */
const tenBars = (st, cap = null) => `<div class="rates two">${Object.keys(T.stats).map((k) => `<div class="stat"><span>${T.stats[k]}</span><b>${Math.round(st[k])}</b><div class="ink">${cap ? `<s style="transform:scaleX(${cap[k] / 100})"></s>` : ''}<i style="transform:scaleX(${st[k] / 100})"></i></div></div>`).join('')}</div>`;
/** The two best and the two worst of the ten, when they are not all alike. */
const edges = (st) => { const l = Object.keys(T.stats).sort((a, b) => st[b] - st[a]), names = (x) => x.map((k) => T.stats[k].toLowerCase()).join(' e '); return st[l[0]] - st[l.at(-1)] < 1 ? '' : `<p class="edges"><b>${T.growth.strong}</b> ${names(l.slice(0, 2))}<br><b>${T.growth.weak}</b> ${names(l.slice(-2).reverse())}</p>`; };
const rankBadge = (id) => `<span class="badge rank ${id}">${T.ranks[id]}</span>`;
/** The level, the experience still missing and how far he can get. */
const levelNote = (b, head) => `<div class="note level"><b>${head}</b><div class="ink"><i style="transform:scaleX(${Math.min(1, b.into / b.need)})"></i></div><span class="small">${T.growth.xp(b.into, b.need)}</span></div>`;
/** One punch of a combination, written for the orthodox: the sign of the thumb that throws it, for this stance. */
const punchSign = (south) => (x) => { const [t, sd] = x.split(' '), side = south ? (sd === 'L' ? 'R' : 'L') : sd; return `<span style="display:inline-flex;align-items:center;gap:3px;margin-right:12px"><span style="width:30px;color:var(--gold)">${gesture(...drawn(t, side, south ? 'R' : 'L'))}</span>${T.punch[t]} ${T.side[side]}</span>`; };
/** The stats that an exercise raises, of the ten. */
const OLD = { power: ['power'], speed: ['speed'], wind: ['stamina', 'recovery'], chin: ['chin'] };
const teaches = (kind) => [...new Set([...Object.keys(TRAINS[kind]).flatMap((q) => OLD[q]), ...Object.keys(DRILL_SKILLS[kind])])];
/** What an exercise has just raised, on the scale of the ten (the four old qualities go from 0 to 10, a step is five points). */
const risen = (r) => { const out = { ...r.skills }; for (const [q, v] of Object.entries(r.gains)) for (const k of OLD[q]) out[k] = (out[k] || 0) + v * 5; return out; };
/** The experience of a fight and what a level has brought. */
const grown = (g) => (!g ? '' : `<span class="alt">${T.growth.gained(g.xp)}</span>${g.up > 0 ? `<span>${T.growth.up(g.level)}</span>` : ''}${Object.entries(g.gains).map(([k, v]) => `<span>${T.stats[k]} +${v}</span>`).join('')}`);
const STEPS = { tMove: 0.05, tFlick: 0.05, tHold: 10, tSplit: 0.01, tStrip: 0.01, pSens: 0.05, pDead: 0.01, pTrig: 0.05, pCam: 0.1 };
/** The drawing of a sign of the thumbs, for the list of what each one does. */
const glyph = (s) => ({ tap: gesture('tap'), up: gesture('up'), upleft: gesture('slant', 'L'), upright: gesture('slant', 'R'), long: gesture('long'), longleft: gesture('longslant', 'L'), longright: gesture('longslant', 'R'), left: gesture('aside', 'L'), right: gesture('aside', 'R'),
  down: gesture('down'), downleft: `<span class="tilt l">${gesture('down')}</span>`, downright: `<span class="tilt r">${gesture('down')}</span>`, fling: gesture('aside', 'R'), pull: gesture('pull') }[s] || '');
/** The three judges' totals, each kept on one line. */
const scores = (r) => (r.totals ? ` (${r.totals.map((t) => `<span class="nw">${t.join('-')}</span>`).join(', ')})` : '');
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Ui {
  constructor(root, app) {
    this.root = root; this.app = app;
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) app.do(b.dataset.a, b.dataset.v, b); });
    root.addEventListener('input', (e) => { const b = e.target.closest('[data-i]'); if (b && b.tagName !== 'SELECT') app.input_(b.dataset.i, b.value); });
    root.addEventListener('change', (e) => { const b = e.target.closest('select[data-i]'); if (b) app.input_(b.dataset.i, b.value); }); // a list says it once, when the choice is made
    root.addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60)); // some iPhones leave the page shifted when the keyboard closes
    paper();
  }
  set(html) { this.ctl = false; this.root.innerHTML = html; const s = this.root.querySelector('.scroll'); if (s) s.scrollTop = 0; }
  add(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); this.root.append(t.content.firstElementChild); return this.root.lastElementChild; }
  clear() { this.ctl = false; this.root.innerHTML = ''; }
  get c() { return this.app.career; }

  title() { this.set(`<button class="screen title" data-a="gong" aria-label="${T.tapStart}"><span class="logo"><b><i></i>ath</b><span>of the ring</span></span><span class="tap">${T.tapStart}</span></button>`); this.strip(); }

  /** One line under the title: the way to the Home Screen, a newer version, or how far the copy for playing without a network has got. */
  strip() {
    const hub = this.root.querySelector('.hub .cols'); if (hub) { if (this.app.home.news && !hub.querySelector('.strip')) { hub.firstElementChild.remove(); hub.insertAdjacentHTML('afterbegin', this.stripOf('news')); } return; } // in the gym, in place of what Ada says
    const page = this.root.querySelector('.title'), say = page && this.app.home.say(); let s = this.root.querySelector('.strip');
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

  create(d) {
    this.set(`<section class="screen create"><div class="head"><h2>${T.create.title}</h2></div><div class="cols" style="margin-top:auto">
      <div class="faces">${Object.keys(T.looks).map((id) => `<button data-a="look" data-v="${id}" class="${d.id === id ? 'on' : ''}" aria-pressed="${d.id === id}"><img src="${face(id)}" alt="">${T.looks[id]}</button>`).join('')}</div>
      <label class="field"><input data-i="name" maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="${T.create.namePh}" value="${esc(d.name)}" aria-label="${T.create.name}"></label>
      ${seg('guard', [T.create.right, T.create.left], d.south ? 1 : 0)}<p class="small">${d.south ? T.create.leftHint : T.create.rightHint}</p>
      ${btn('born', T.create.go, 'red big wide')}</div></section>`);
  }

  hub(words) {
    const s = this.c.s, aim = this.c.goal, p = aim && aim.stop, f = aim && aim.foe, n = s.sessions, fresh = TOUR.some((z) => this.app.atlas.fresh(z)), say = words || (n > 0 && f && s.fights ? T.adaBefore : f && Math.random() < 0.6 ? f.ada : pick(T.adaHub));
    const next = p ? `<button class="next" data-a="mapAt" data-v="${p.id}" style="--g:var(--${p.zone})"><img src="${card(f.id)}" alt=""><span class="in"><span>${T.map.kind[p.kind]}<br><i>${esc(p.city)}</i></span><span class="nick ${p.kind === 'cup' && p.name.length > 15 ? 'long' : ''}">${esc(p.kind === 'cup' ? p.name : f.nick)}</span><span class="go">${s.cup?.id === p.id ? T.map.half : zone(p.zone).name}</span></span></button>`
      : f ? `<button class="next" data-a="foe" data-v="${f.id}" style="${G(f)}"><img src="${card(f.id)}" alt=""><span class="in"><span>${T.hub.next}<br><i>${CIRCUITS[f.circuit].name}</i></span><span class="nick">${esc(f.nick)}</span><span class="go">${T.board.up}</span></span></button>`
      : `<button class="next" data-a="map" style="--g:var(--mondo)"><img src="${card(s.id)}" alt=""><span class="in"><span>${T.hub.champion}</span><span class="nick">${esc(s.name)}</span><span class="go">${T.hub.rematch}</span></span></button>`;
    const tile = (a, i, l, b = '') => `<button class="tile" data-a="${a}">${icon(i)}${l}${b}</button>`;
    this.set(`<section class="screen hub"><div class="bar"><div class="who grow"><img src="${face(s.id)}" alt=""><div style="min-width:0"><b>${esc(s.name)}</b><span class="small">${s.rec.w}-${s.rec.l}${s.rec.d ? '-' + s.rec.d : ''}, ${s.rec.ko} KO</span></div></div><span class="purse">${T.euro(s.purse)}</span>${ico('options', 'gear', T.hub.options)}</div>
      <div class="cols">${this.app.home.news ? this.stripOf('news') : s.lesson && !s.swipe && !words ? adaAsk(T.lesson.ask, 'lesson', T.lesson.go, T.lesson.news) : ada(say)}${next}<div class="tiles"><button class="tile map" data-a="map">${icon('globe')}${T.map.tile}<span class="belts" role="img" aria-label="${T.map.titles(titles(s).length)}">${TOUR.map((z) => `<i class="${titles(s).includes(z.id) ? 'on' : ''}"></i>`).join('')}</span>${fresh ? `<span class="badge">${T.map.news}</span>` : ''}</button>${tile('train', 'train', T.hub.train, n ? `<span class="badge">${T.hub.sessions(n)}</span>` : '')}${tile('locker', 'locker', T.hub.locker)}${tile('board', 'board', T.hub.board)}${tile('combos', 'combos', T.hub.combos)}${tile('roster', 'faces', T.hub.roster)}${tile('free', 'glove', T.hub.free)}${this.app.friend.offered ? `<button class="tile net" data-a="online">${icon('share')}${T.net.tile}</button>` : ''}</div></div></section>`);
  }

  /** Everybody there is to meet: a face and a name for those who have been seen, a shadow for the others. z: a zone, 'mondo' for the champions, '' for all. */
  roster(z = '') {
    const s = this.c.s, R = T.roster, all = ALL.map((f) => ({ f, at: f.zone || 'italia' })).sort((a, b) => own(a.f) - own(b.f)), n = all.filter((x) => seen(s, x.f.id)).length, list = all.filter((x) => !z || x.at === z);
    const chip = (id, l) => `<button data-a="roster" data-v="${id}" class="${id === z ? 'on' : ''}" aria-pressed="${id === z}">${l}</button>`;
    this.set(`<section class="screen solid">${head(R.title)}<div class="chips">${chip('', R.all)}${TOUR.map((t) => chip(t.id, t.name)).join('')}${chip('mondo', R.champs)}</div><div class="scroll"><p class="small" style="margin-bottom:9px">${R.seen(n, all.length)}</p>
      <div class="mugs">${list.map(({ f, at }) => { const k = seen(s, f.id); return `<button data-a="boxer" data-v="${f.id}" class="${k ? '' : 'lock'}" ${k ? '' : 'disabled'} style="--g:var(--${at})" aria-label="${k ? esc(f.nick) : R.unknown}"><i><img src="${face(f.id)}" alt="" loading="lazy"></i><b>${k ? esc(f.nick) : '?'}</b><span class="small">${k ? `${flag(f.cc)} ${beat(s, f.id) ? R.beaten : R.todo}` : '&nbsp;'}</span></button>`; }).join('')}</div></div></section>`);
    const on = this.root.querySelector('.chips .on'), box = this.root.querySelector('.chips'); box.scrollLeft = on.offsetLeft - box.offsetLeft - box.clientWidth / 2 + on.clientWidth / 2;
  }
  /** The card of one boxer, under his model as it turns. flat: 'wait' while the model is on its way, 'late' when it has not come: his poster instead.
   *  view: once he has been beaten, 0 as he is met and 1 as he is in your corner. */
  boxer(f, flat = '', view = 0) {
    const s = this.c.s, R = T.roster, p = profile(f), won = beat(s, f.id), known = ALL.filter((x) => seen(s, x.id)).sort((a, b) => own(a) - own(b)), i = known.findIndex((x) => x.id === f.id), n = known.length;
    const fact = (l, v) => `<div><b>${v}</b>${l}</div>`, G = T.growth, me = won ? this.c.boxer(f.id) : null, mineView = !!(me && view), st = mineView ? me.stats : p.bars, rank = tierOf(f).id, own2 = mineView ? recipe(f) : null;
    const from = f.from.endsWith(p.nation) ? esc(f.from) : `${p.nation} · ${esc(f.from)}`;
    this.set(`<section class="screen boxer ${flat ? 'flat' : ''}" style="--g:var(--${f.zone || 'italia'})"><div class="head">${ico('roster', 'back', T.back, this.app.rosterZone || '')}<h2>${esc(f.nick)}</h2>${n > 1 ? `<span class="row">${ico('boxer', 'back', R.prev, known[(i + n - 1) % n].id)}<span class="flip">${ico('boxer', 'back', R.next, known[(i + 1) % n].id)}</span></span>` : ''}</div>
      <div class="spin" aria-hidden="true">${flat ? `<img src="${picture(f.id)}" alt="">` : ''}</div>
      <div class="card2"><div class="scroll"><div class="who2"><span class="worth"><b>${mineView ? me.overall : p.worth}</b>${R.worth}</span><span class="grow"><b>${esc(f.first)} ${esc(f.last)}</b><span class="small">${p.flag} ${from}</span></span><span class="tags">${rankBadge(rank)}<span class="badge ${won ? '' : 'off'}">${won ? R.beaten : R.todo}</span></span></div>
        <div class="facts">${fact(R.height, R.cm(p.cm))}${fact(R.weight, R.kg(p.kg))}${fact(R.reach, R.cm(p.reach))}${fact(R.class, R.classes[p.weight])}${fact(R.stance, R.stances[p.south ? 1 : 0])}${fact(R.record, f.record)}</div>
        <div class="note"><b>${R.styles[p.style]}</b>${R.styleSay[p.style]}</div>
        ${won ? `<div class="seg view">${[G.foe, G.mine].map((l, i) => `<button data-view="${i}" class="${i === +mineView ? 'on' : ''}" aria-pressed="${i === +mineView}">${l}</button>`).join('')}</div>` : ''}
        ${mineView ? levelNote(me, `${G.level(me.level)} · ${G.limit(me.max)}`) : ''}${tenBars(st, mineView ? me.cap : null)}${edges(st)}
        ${own2 ? `<div class="note"><b>${G.combo}: ${esc(own2.name)}</b>${own2.seq.map(punchSign(f.south)).join('')}<span class="small" style="display:block;margin-top:4px">${G.comboSay}</span></div>` : ''}
        <div class="note"><b>${R.think}</b><ul>${p.mind.map(([g, v]) => `<li>${R.mind[g][v]}</li>`).join('')}</ul></div><div class="note"><b>${R.sig}: ${esc(f.sig.name)}</b>${esc(f.sig.tip)}</div><div class="note">${esc(f.bio)}</div>
        ${flat === 'late' ? `<p class="small" style="margin-top:8px">${R.late}</p>` : ''}</div>
        ${won ? `<div class="row">${btn('freeFoe', R.dare, 'red grow', f.id)}${btn('freeMe', R.play, 'ghost grow', f.id)}</div>` : `<p class="small lockline">${icon('lock')}<span>${R.lock}</span></p>`}</div></section>`);
    // The camera puts him in the part of the screen that the card leaves free, and a finger on him turns him round.
    const pad = this.root.querySelector('.spin'), fit = () => { const r = pad.getBoundingClientRect(); if (r.width && pad.isConnected) this.app.gym.frame(r.left / innerWidth, r.top / innerHeight, r.right / innerWidth, r.bottom / innerHeight); }; let x = null;
    fit(); this.watch?.disconnect(); if (window.ResizeObserver) (this.watch = new ResizeObserver(fit)).observe(pad);
    for (const b of this.root.querySelectorAll('[data-view]')) b.onclick = () => { const top = this.root.querySelector('.card2 .scroll').scrollTop; this.app.sound.play('tick'); this.boxer(f, flat, +b.dataset.view); this.root.querySelector('.card2 .scroll').scrollTop = top; };
    pad.onpointerdown = (e) => { x = e.clientX; try { pad.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } this.app.gym.turn(0); };
    pad.onpointermove = (e) => { if (x !== null) { this.app.gym.turn((e.clientX - x) * 0.012); x = e.clientX; } };
    pad.onpointerup = pad.onpointercancel = () => { x = null; this.app.gym.turn(0, false); };
  }
  /** A fight outside the career. sel: { me: '' for the player's own boxer, foe, rounds }. Choosing redraws the page where it was. */
  free(sel) {
    const s = this.c.s, F = T.free, R = T.roster, open = ALL.filter((f) => beat(s, f.id)).sort((a, b) => own(a) - own(b)), foe = open.find((f) => f.id === sel.foe), me = open.find((f) => f.id === sel.me);
    const was = [...this.root.querySelectorAll('.free .lane')].map((e) => e.scrollLeft), top = this.root.querySelector('.free .scroll')?.scrollTop || 0;
    const mug = (a, id, img, name, on, off) => `<button data-a="${a}" data-v="${id}" class="${on ? 'on' : ''}" ${off ? 'disabled' : ''} aria-pressed="${on}"><i><img src="${face(img)}" alt="" loading="lazy"></i><b>${esc(name)}</b></button>`;
    const side = (img, name, small) => `<span><img src="${face(img)}" alt=""><b>${esc(name)}</b><span class="small">${small}</span></span>`, line = (f) => { const p = profile(f); return `${R.styles[p.style]} · ${R.worth.toLowerCase()} ${p.worth}`; };
    const mineLine = (id) => { const b = this.c.boxer(id); return `${T.ranks[b.rank.id]} · ${R.worth.toLowerCase()} ${b.overall} · ${T.growth.level(b.level).toLowerCase()}`; };
    this.set(`<section class="screen solid free">${head(F.title)}<div class="scroll"><p class="why">${F.say}</p>${open.length ? `
      <h4 class="lbl">${F.me}</h4><div class="lane">${mug('freeMe', '', s.id, s.name.split(' ')[0], !me)}${open.map((f) => mug('freeMe', f.id, f.id, f.nick, f === me, f === foe)).join('')}</div>
      <h4 class="lbl">${F.foe}</h4><div class="lane">${open.map((f) => mug('freeFoe', f.id, f.id, f.nick, f === foe, f === me)).join('')}</div>` : `<div class="note">${F.none}</div>`}</div>
      <div class="set">${open.length ? `<div class="duel">${side(me ? me.id : s.id, me ? me.nick : s.name.split(' ')[0], mineLine(me ? me.id : 'me') + (me ? '' : ` · ${s.rec.w}-${s.rec.l}${s.rec.d ? '-' + s.rec.d : ''}`))}<i>${T.vs}</i>${foe ? side(foe.id, foe.nick, line(foe)) : `<span class="small">${F.pick}</span>`}</div>
      ${seg('freeRounds', [F.rounds(3), F.rounds(5)], sel.rounds === 5 ? 1 : 0)}` : ''}<button class="btn red big wide" data-a="freeGo" ${foe ? '' : 'disabled'}>${F.go}</button></div></section>`);
    this.root.querySelectorAll('.free .lane').forEach((e, i) => { if (was[i] !== undefined) e.scrollLeft = was[i]; else { const on = e.querySelector('.on'); if (on) e.scrollLeft = on.offsetLeft - e.offsetLeft - e.clientWidth / 2 + on.clientWidth / 2; } });
    if (was.length) { this.root.querySelector('.free .scroll').scrollTop = top; this.root.firstElementChild.classList.add('still'); }
  }

  board() {
    const s = this.c.s;
    this.set(`<section class="screen solid">${head(T.board.title)}<div class="scroll">${CIRCUITS.map((c, ci) => `<div class="circuit" style="--g:var(--${c.id})"><header><b>${c.name}</b><span>${c.place}</span></header>${FOES.map((f, i) => ({ f, i })).filter((x) => x.f.circuit === ci).map(({ f, i }) => {
      const won = s.beaten.includes(f.id), now = i === this.c.index, open = this.c.open(i);
      return `<button class="foe ${open ? '' : 'lock'} ${now ? 'now' : ''}" ${open ? '' : 'disabled'} data-a="foe" data-v="${f.id}"><img src="${face(f.id)}" alt=""><span style="min-width:0"><b>${open ? esc(f.nick) : '?'}</b><span class="small">${open ? `${esc(f.first)} ${esc(f.last)}` : T.board.locked}</span></span><span class="st">${won ? T.board.beaten : now ? T.board.now : ''}${f.boss ? `<br>${f.final ? T.board.final : T.board.boss}` : ''}</span></button>`;
    }).join('')}</div>`).join('')}</div></section>`);
    const now = this.root.querySelector('.foe.now'), box = this.root.querySelector('.scroll'); if (now) box.scrollTop = Math.max(0, now.offsetTop - box.offsetTop - box.clientHeight * 0.42);
  }

  sheet(f) {
    const won = this.c.s.beaten.includes(f.id);
    this.set(`<section class="screen solid">${head(CIRCUITS[f.circuit].name, 'boardOrHub')}<div class="scroll"><div class="poster" style="${G(f)}"><div class="top">${T.presents}</div><div class="nm">${esc(f.nick)}</div><div class="fl">${esc(f.first)} ${esc(f.last)}</div><img class="cut" src="${card(f.id)}" alt="">
      <div class="facts"><div><b>${f.record}</b>${T.board.record}</div><div><b>${f.rounds}</b>${T.board.rounds}</div><div><b>${T.euro(won ? Math.round(f.purse * 0.25 / 10) * 10 : f.purse)}</b>${T.board.purse}</div></div></div>
      <div class="note">${esc(f.bio)}${f.south ? ` <b style="display:inline;font-size:17px">${T.board.south}.</b>` : ''}</div><div class="note"><b>${T.board.sig}: ${esc(f.sig.name)}</b>${esc(f.sig.tip)}</div><div style="margin-top:6px">${ada(f.ada)}</div>${won ? `<p class="small" style="margin-top:10px">${T.board.free}</p>` : ''}</div>${btn('fight', T.board.up, 'red big wide', f.id)}</section>`);
  }

  /** c: the fight as the map dealt it, or null for the circuits at home. */
  vs(me, f, c = null) {
    const h = CIRCUITS[f.circuit], p = c && c.stop, name = c && c.net ? T.net.title : c && c.free ? T.free.title : p ? p.name : h.name, where = c && c.free ? T.free.rounds(c.rounds) : p ? `${esc(p.city)}${c.of > 1 ? `, ${T.map.round(c.step, c.of)}` : ''}${p.rule && T.map.rules[p.rule.k] ? `. ${T.map.rules[p.rule.k][0]}` : ''}` : h.place.toLowerCase();
    const big = (t) => { t = t.replace(/\u00a0/g, ' '); const n = Math.max(...t.split(' ').map((x) => x.length)); return `<b${n > 9 ? ` style="--k:${(9 / n).toFixed(2)}"` : ''}>${esc(t)}</b>`; };
    this.set(`<section class="screen versus" style="${p ? `--g:var(--${p.zone})` : G(f)}"><div class="half a"><img src="${card(me.id)}" alt=""><div>${big(me.name.split(' ')[0])}<span>${esc(me.name.split(' ').slice(1).join(' '))}</span></div></div><div class="mid">${T.vs}<small>${esc(name)}, ${where}</small></div><div class="half b"><img src="${card(f.id)}" alt=""><div>${big(f.nick)}<span>${c && c.net ? esc(f.sub) : `${esc(f.first)} ${esc(f.last)}`}</span></div></div><div class="ink"><i id="vsbar"></i></div></section>`);
  }
  /** While another gym is being put together. */
  going(z) { const p = z.stops.find((x) => x.kind === 'gym'); this.set(`<section class="screen going" style="--g:var(--${z.id})"><div><small>${esc(p.city)}</small><h1>${esc(p.name)}</h1><p>${esc(p.text)}</p></div></section>`); }
  progress(k) { const b = document.getElementById('vsbar'); if (b) b.style.transform = `scaleX(${k})`; }

  corner(m, foe) {
    // What he has understood of you comes before everything else: it is the one thing that can be changed in a minute.
    const R = m.ai.read, known = R.side !== undefined ? 'side' : R.guard || (R.series ? 'series' : R.step ? 'step' : '');
    const last = m.cards[m.cards.length - 1], d = m.p.hp / m.p.max - m.f.hp / m.f.max, line = known ? T.mind.ada[known] : m.round === 1 && Math.random() < 0.6 ? foe.ada : pick(d > 0.12 ? T.corner.good : d < -0.12 ? T.corner.bad : T.corner.even);
    const c = (k, t, h) => `<button class="card" data-a="corner" data-v="${k}">${icon(k)}<b>${t}</b>${h}</button>`;
    this.set(`<section class="screen corner"><div class="judges">${T.cards} ${last.map((j) => `<span>${j[0]}-${j[1]}</span>`).join('')}</div><div class="cols">${ada(line)}<div class="picks">${c('ice', T.corner.ice, T.corner.iceHint)}${c('water', T.corner.water, T.corner.waterHint)}${c('grit', T.corner.grit, T.corner.gritHint)}</div></div></section>`);
  }

  result(r, out, m, foe) {
    const w = r.winner === 'p', p = m.p.stat, f = m.f.stat, title = r.winner ? (w ? T.result.win : T.result.lose) : T.result.draw, p0 = out.stop;
    const row = (l, a, b) => `<span>${l}</span><span>${a}</span><span>${b}</span>`, cards = scores(r);
    this.set(`<section class="screen result"><div class="cols"><div class="said"><div class="ttl ${w ? 'w' : ''}">${title}</div><div class="how">${T.result[r.how]}${cards}. ${T.result.at(r.round, clock(r.time))}</div>${w ? `<p>«${esc(foe.lines.lose)}» ${esc(foe.first)}</p>` : ada(pick(T.adaLose))}</div><div class="sum">
      <div class="tally"><span></span><span class="hd">${esc(m.name.split(' ')[0])}</span><span class="hd">${esc(foe.nick)}</span>${row(T.result.landed, p.landed, f.landed)}${row(T.result.dodged, p.dodged + p.parried, f.dodged)}${row(T.result.best, p.best, f.best)}${row(T.result.downs, m.f.downs, m.p.downs)}</div>
      <div class="gain">${p0 && w && out.first && !out.more && (p0.kind === 'cup' || p0.kind === 'dare') ? `<span class="alt">${icon(T.map.icons[p0.kind])}${T.result[p0.kind]}</span>` : ''}${grown(out.growth)}${out.title ? `<span class="alt">${icon('belt')}${esc(out.title)}</span>` : ''}${out.purse ? `<span>+ ${T.euro(out.purse)}</span>` : ''}${out.sessions ? `<span class="alt">+ ${out.sessions === 1 ? T.result.one : T.result.sessions}</span>` : ''}${out.circuit ? `<span class="alt">${T.result.newCircuit}</span>` : ''}${out.prize ? `<span class="alt">${T.prizeWon(esc(out.prize.name))}</span>` : ''}${out.more ? `<span class="alt">${T.result.through(T.map.round(out.step + 1, out.of))}</span>` : ''}${out.zones.map((z) => `<span class="alt">${T.result.newZone(esc(z.name))}</span>`).join('')}</div>
      <div class="row">${out.free ? btn('freeGo', T.free.again, 'ghost grow') + btn('after', T.free.out, 'red grow') : p0 ? (out.more || (w && out.first) ? '' : btn('fight', w ? T.result.again : T.result.retry, 'ghost grow', p0.id)) + btn('after', out.more ? T.result.on(T.map.round(out.step + 1, out.of)) : w && out.first ? T.result.next : T.result.map, 'red grow') : (w && out.first ? '' : btn('fight', T.result.again, 'ghost grow', foe.id)) + btn('after', w && (out.crown || out.zones.length) ? T.result.next : T.result.gym, 'red grow')}</div></div></div></section>`);
  }
  // ---- a friendly match with another phone ------------------------------------------------------
  /** choices: [{ id, img, name }] to go up with; sel: the one chosen; invite: the code of an invitation that opened the page. */
  friend(o) {
    const N = T.net, was = this.root.querySelector('.net .lane')?.scrollLeft, top = this.root.querySelector('.net .scroll')?.scrollTop || 0;
    const field = (k, v, more) => `<label class="field grow"><input data-i="${k}" value="${esc(v)}" ${more} autocomplete="off" spellcheck="false" enterkeyhint="done"></label>`;
    this.set(`<section class="screen solid net">${head(N.title, 'netHome')}<div class="scroll"><p class="why">${o.invite ? N.invited(o.invite) : N.say}</p>
      <h4 class="lbl">${N.me}</h4><div class="lane">${o.choices.map((x) => `<button data-a="netMe" data-v="${x.id}" class="${x.id === o.sel ? 'on' : ''}" aria-pressed="${x.id === o.sel}"><i><img src="${face(x.img)}" alt="" loading="lazy"></i><b>${esc(x.name)}</b></button>`).join('')}</div>
      <div class="fields"><div><h4 class="lbl">${N.name}</h4>${field('netName', o.name, `maxlength="16" autocapitalize="words" placeholder="${N.namePh}" aria-label="${N.name}"`)}</div>
      ${o.invite ? '' : `<div><h4 class="lbl">${N.code}</h4><div class="row">${field('netCode', o.code, `maxlength="4" autocapitalize="characters" placeholder="${N.codePh}" aria-label="${N.code}"`)}${btn('netJoin', N.join)}</div></div>`}</div></div>
      <div class="set">${o.invite ? `${btn('netJoin', N.joinCode(o.invite), 'red big wide')}${btn('netCreate', N.create, 'ghost wide')}` : btn('netCreate', N.create, 'red big wide')}</div></section>`);
    const lane = this.root.querySelector('.net .lane');
    if (was !== undefined) { lane.scrollLeft = was; this.root.querySelector('.net .scroll').scrollTop = top; this.root.firstElementChild.classList.add('still'); }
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
      <div class="note how"><b>${N.howTitle}</b>${N.howText}</div></div><div class="set">${btn('how', T.how.short, 'ghost wide', 'net')}</div></section>`);
  }
  netCorner(m, o) {
    const last = m.cards[m.cards.length - 1] || [], N = T.net;
    const c = (k, t, h) => `<button class="card ${o.choice === k ? 'on' : ''}" data-a="corner" data-v="${k}" ${o.choice && o.choice !== k ? 'disabled' : ''} aria-pressed="${o.choice === k}">${icon(k)}<b>${t}</b>${h}</button>`;
    this.set(`<section class="screen corner"><div class="judges">${T.cards} ${last.map((j) => `<span>${j[0]}-${j[1]}</span>`).join('')}</div><div class="cols"><p class="netsay">${esc(o.choice ? N.waitOther(o.name) : o.chose ? N.chose(o.name) : T.corner.pick)} <b class="netleft">${o.left}</b></p><div class="picks">${c('ice', T.corner.ice, T.corner.iceHint)}${c('water', T.corner.water, T.corner.waterHint)}${c('grit', T.corner.grit, T.corner.gritHint)}</div></div></section>`);
  }
  netResult(r, m, o) {
    const w = r.winner === 'p', N = T.net, title = r.winner ? (w ? T.result.win : T.result.lose) : T.result.draw, p = m.p.stat, f = m.f.stat;
    const row = (l, a, b) => `<span>${l}</span><span>${a}</span><span>${b}</span>`, cards = scores(r);
    const again = o.left ? '' : o.again ? `<button class="btn ghost grow" disabled>${N.asked}</button>` : btn('netAgain', o.theirs ? N.accept : N.again, 'ghost grow');
    this.set(`<section class="screen result still"><div class="cols"><div class="said"><div class="ttl ${w ? 'w' : ''}">${title}</div><div class="how">${T.result[r.how]}${cards}. ${T.result.at(r.round, clock(r.time))}</div><p>${esc(o.shut ? N.errors.late : o.left ? (r.how === 'ABBANDONO' && !w ? N.gone : N.left(o.them)) : o.theirs && !o.again ? N.wants(o.them) : o.again ? N.waitOther(o.them) : N.friendly)}</p></div><div class="sum">
      <div class="tally"><span></span><span class="hd">${N.you}</span><span class="hd">${esc(o.them.split(' ')[0])}</span>${row(T.result.landed, p.landed, f.landed)}${row(T.result.dodged, p.dodged + p.parried, f.dodged + f.parried)}${row(T.result.best, p.best, f.best)}${row(T.result.downs, m.f.downs, m.p.downs)}</div>
      <div class="row">${again}${btn('netOut', N.leave, 'red grow')}</div></div></div></section>`);
  }
  netPause() {
    this.set(`<div class="modal"><div class="sheet stop"><h2>${T.net.live}</h2>${btn('resume', T.net.back, 'red wide big')}${btn('how', T.how.short, 'ghost wide', 'stop')}${btn('camPage', `${icon('cam')}${T.camera.title}`, 'ghost wide withico', 'pause')}${btn('optionsPause', T.options.title, 'ghost wide')}${btn('quit', T.net.forfeit, 'ghost wide')}</div></div>`);
  }
  netFail(text) {
    this.set(`<section class="screen solid net">${head(T.net.title, 'netHome')}<div class="scroll"><div class="note">${esc(text)}</div></div><div class="set">${btn('online', T.net.retry, 'red big wide')}${btn('netHome', T.net.leave, 'ghost wide')}</div></section>`);
  }
  /** world: the last ending of all, after the world title. */
  ending(name, world = false) { const E = world ? T.world : T.end; this.set(`<section class="screen" style="background:var(--${world ? 'mondo' : 'teatro'});color:var(--ink);justify-content:space-between"><div style="text-align:center;padding-top:3vh"><h1 style="font-size:clamp(66px,23vmin,150px)">${E.title}</h1><p style="font:400 clamp(20px,6vmin,32px)/1.15 var(--slab)">${esc(name)}</p></div><img src="${card(this.c.s.id)}" alt="" style="height:min(44vh,420px);align-self:center"><div style="background:var(--ink);color:var(--paper);padding:16px var(--r) calc(16px + var(--b)) var(--l);margin:-12px calc(-1*var(--r)) calc(-1*var(--b)) calc(-1*var(--l))">${E.text.map((t) => `<p style="margin-bottom:8px">${t}</p>`).join('')}${btn('hubNew', E.cont, 'wide')}</div></section>`); }

  train() {
    const c = this.c, s = c.s, n = s.sessions, all = c.allStars, p = c.prize, b = c.boxer(), G = T.growth;
    this.set(`<section class="screen solid">${head(T.hub.train)}<div class="scroll"><p style="margin-bottom:10px">${n ? `<b class="badge">${T.hub.sessions(n)}</b> ${T.trainTitle}` : `${T.trainNone} ${T.trainFreeHint}`}</p>
      <div class="prize"><span class="row">${star(true)}<b>${all}</b>/${DRILLS.length * LEVELS * 3}</span><span class="grow">${p ? T.prize(p.stars - all, p.name) : T.prizeDone}<span class="ink"><i style="transform:scaleX(${p ? Math.min(1, all / p.stars) : 1})"></i></span></span></div>
      ${DRILLS.map((k) => { const top = c.top(k); return `<button class="drill" data-a="drill" data-v="${k}">${icon(k)}<span class="grow"><b>${T.drills[k].name}</b><span class="small">${teaches(k).map((x) => T.stats[x]).join(' · ')}${suits(s, k) ? ` <i class="plus">+${Math.round((BOOST - 1) * 100)}%</i>` : ''}</span></span><span class="best"><b class="row">${star(c.stars(k) > 0)}${c.stars(k)}</b>${T.levels[top]}</span></button>`; }).join('')}
      <h4 class="lbl">${T.growth.mine}</h4><div class="mine">${levelNote(b, `${T.ranks[b.rank.id]} · ${T.roster.worth} ${b.overall} · ${G.level(b.level)}`)}${tenBars(b.stats)}${edges(b.stats)}<p class="small">${G.how}</p></div></div></section>`);
  }
  /** One exercise: how it works, the levels, what the chosen one asks and pays. keys: is there a keyboard? */
  drillIntro(k, level, keys = '') {
    const d = T.drills[k], c = this.c, top = c.top(k), m = c.mark(k, level), L = k === 'bag' ? LV.bag[level] : null;
    this.set(`<section class="screen work"><div class="sheet"><div class="row"><span class="ic">${icon(k)}</span><h2 class="grow">${d.name}</h2>${m[0] ? `<span class="small" style="text-align:right">${T.record}<b class="d" style="display:block;font-size:24px">${dots(m[0])}</b></span>` : ''}</div><p>${d.how}${keys ? ` <span class="small">${esc(keys)}</span>` : ''}</p>
      <div class="lvs">${T.levels.map((name, i) => { const q = c.mark(k, i)[1]; return `<button data-a="drill" data-v="${k}:${i}" class="${i === level ? 'on' : ''}" aria-pressed="${i === level}" aria-label="${T.level} ${i + 1}, ${name}" ${i > top ? 'disabled' : ''}>${i > top ? icon('lock') : `<b>${i + 1}</b><span>${[0, 1, 2].map((j) => star(q >> j & 1)).join('')}</span>`}</button>`; }).join('')}</div>
      <div class="aims"><b class="d">${T.levels[level]}</b>${GOALS[k][level].map((g, i) => `<div>${star(m[1] >> i & 1)}<span class="grow">${T.goals[g[0]](g[1], k, L)}</span>${m[1] >> i & 1 ? '' : `<i>${PAY[level]} €</i>`}</div>`).join('')}</div>
      ${level === top && top < LEVELS - 1 ? `<p class="small">${T.passed}.</p>` : ''}<div class="row">${btn('train', T.back, 'ghost')}${btn('drillGo', c.s.sessions ? T.go : T.trainFree, 'red grow', `${k}:${level}`)}</div></div></section>`);
  }
  /** r: what the career made of it; y: the tally, for the goals. */
  drillEnd(k, level, y, r, why) {
    const c = this.c, n = c.s.sessions, bits = y.stars, more = !!(bits & 1) && level < LEVELS - 1, L = k === 'bag' ? LV.bag[level] : null, ceil = (w) => w === 'react' || w === 'taken' || w === 'breath';
    const chips = [r.local ? `<span class="alt">${T.map.local}</span>` : '', ...Object.entries(risen(r)).map(([q, v]) => `<span>${T.drillGain(T.stats[q], v)}</span>`), r.purse ? `<span>+${r.purse} €</span>` : '', r.record ? `<span class="alt">${T.newRecord}</span>` : '', r.opened ? `<span class="alt">${T.opened(r.opened + 1)}</span>` : '', ...r.prizes.map((p) => `<span class="alt">${T.prizeWon(p.name)}</span>`)].join('');
    this.set(`<section class="screen result"><div class="cols"><div class="said"><div class="stars3" role="img" aria-label="${T.star(count(bits))}">${[0, 1, 2].map((i) => star(i < count(bits))).join('')}</div><h1>${why ? T.dropped : T.drillEnd[bits & 1 ? count(bits) : 0]}</h1><p class="how">${dots(y.points)} ${T.points}<br><span class="small">${T.drills[k].name}, ${T.level.toLowerCase()} ${level + 1}. ${T.work} ${y.score}%</span></p></div>
      <div class="sum"><div class="aims">${GOALS[k][level].map((g, i) => { const v = y.value(g[0]); return `<div class="${r.fresh >> i & 1 ? 'new' : ''}">${star(bits >> i & 1)}<span class="grow">${T.goals[g[0]](g[1], k, L)}</span><i>${ceil(g[0]) ? dots(v) : `${dots(Math.min(v, g[1]))}/${dots(g[1])}`}</i></div>`; }).join('')}</div>${chips ? `<div class="gain">${chips}</div>` : ''}${r.session || Object.keys(r.gains).length ? '' : `<p class="small">${T.trainFreeHint}</p>`}
      ${more ? `<div class="row">${btn('train', T.hub.train, 'ghost')}${btn('drillGo', T.again, 'ghost grow', `${k}:${level}`)}</div>${btn('drill', T.nextLevel, 'red wide', `${k}:${level + 1}`)}` : `<div class="row">${btn('train', T.hub.train, 'ghost')}${btn('drillGo', `${T.again}${n ? ` (${n})` : ''}`, 'red grow', `${k}:${level}`)}</div>`}</div></div></section>`);
  }

  locker(slot, sel) {
    const s = this.c.s, L = T.locker, perk = perks;
    const sw = (g) => { const k = g.look; return [k.main, k.side || k.palm || k.trim, k.trim, k.band || k.strap || k.accent].filter(Boolean).map((c) => `<i style="background:${c}"></i>`).join(''); };
    const g = item(sel), own = s.own.includes(sel), worn = s.gear[slot] === sel;
    this.set(`<section class="screen locker"><div class="head">${ico('hub', 'back', T.back)}<h2>${T.hub.locker}</h2><span class="purse">${T.euro(s.purse)}</span></div><div class="cols" style="margin-top:auto"><div class="seg">${['gloves', 'shorts', 'boots'].map((k) => `<button data-a="slot" data-v="${k}" class="${k === slot ? 'on' : ''}" aria-pressed="${k === slot}">${L[k]}</button>`).join('')}</div>
      <div class="shelf">${GEAR.filter((x) => x.slot === slot).map((x) => `<button class="gear ${x.id === sel ? 'on' : ''}" data-a="try" data-v="${x.id}" aria-pressed="${x.id === sel}"><span class="sw">${sw(x)}</span><b>${x.name}</b><span class="small">${perk(x)}</span><span class="pr">${s.gear[slot] === x.id ? L.worn : s.own.includes(x.id) ? L.owned : x.stars ? `<span class="row">${x.stars}${star(true)}</span>` : x.stop ? `<span class="row">${icon(stop(x.stop).kind === 'title' ? 'belt' : 'dare')}${stop(x.stop).kind === 'title' ? T.map.kind.title : L.dare}</span>` : T.euro(x.price)}</span></button>`).join('')}</div>
      ${worn ? `<button class="btn wide" disabled>${L.worn}</button>` : own ? btn('wear', L.wear, 'wide', sel) : g.stars ? `<button class="btn wide" disabled>${T.star(this.c.allStars)}, ${L.need(g.stars)}</button>` : g.stop ? btn('mapAt', L.from(stop(g.stop).name, stop(g.stop).city), 'wide slim', g.stop) : s.purse >= g.price ? btn('buy', `${L.buy}, ${T.euro(g.price)}`, 'red wide', sel) : `<button class="btn wide" disabled>${L.poor}</button>`}
      <div class="row"><span style="font-weight:700">${L.guard}</span><div class="grow">${seg('guard2', [T.create.right, T.create.left], s.south ? 1 : 0)}</div></div></div></section>`);
    const on = this.root.querySelector('.gear.on'), sh = this.root.querySelector('.shelf'); if (on) sh.scrollLeft += on.getBoundingClientRect().left - sh.getBoundingClientRect().left - sh.clientWidth / 2 + on.clientWidth / 2;
  }

  combos() {
    const s = this.c.s, k = punchSign(s.south);
    this.set(`<section class="screen solid">${head(T.combos.title)}<div class="scroll"><p style="margin-bottom:8px">${T.combos.hint}</p>${COMBOS.map((c) => `<div class="note"><b>${c.name}</b>${c.seq.map(k).join('')}<span class="small" style="display:block;margin-top:4px">${s.combos[c.name] ? `${T.combos.done}: ${s.combos[c.name]}` : T.combos.todo}</span></div>`).join('')}</div></section>`);
  }

  options(from = 'hub') {
    const o = this.c.s.set, O = T.options, tog = (k, l) => `<div class="opt"><span>${l}</span>${seg('set:' + k, [O.off, O.on], o[k] ? 1 : 0)}</div>`, sl = (k, l) => `<label class="opt"><span>${l}</span><input type="range" min="0" max="1" step="0.05" data-i="vol:${k}" value="${o[k]}"></label>`, ch = (k, l, list) => `<div class="opt"><span>${l}</span>${seg('set:' + k, list, Math.round(o[k]))}</div>`;
    this.set(`<section class="screen solid">${head(O.title, from === 'pause' ? 'pauseBack' : 'hub')}<div class="scroll"><div class="duo">${btn('controls', `${icon('pad')}${O.controls}`, 'wide withico', from)}${btn('camPage', `${icon('cam')}${T.camera.title}`, 'wide withico', from)}</div>${sl('music', O.music)}${sl('sfx', O.sfx)}${from === 'pause' ? '' : ch('level', O.level, O.levels)}${ch('aid', O.aid, O.aids)}${ch('shake', O.shake, O.shakes)}${tog('flash', O.flash)}${tog('calm', O.calm)}${tog('blood', O.blood)}${this.app.canBuzz || this.app.input.padOn ? tog('haptics', O.haptics) : ''}${ch('quality', O.quality, O.qualities)}<p class="small pulse">${O.qualityHint}</p>${ch('rate', O.rate, O.rates)}<p class="small pulse">${O.rateHint}</p><p class="small pulse">${this.app.stage?.pulse ? O.pulse(this.app.stage.pulse) : O.noPulse}</p>
      <div style="display:grid;gap:8px;margin-top:16px">${btn('diag', T.diag.title, 'ghost wide', from)}${btn('how', O.how, 'ghost wide', from)}${from === 'pause' ? '' : `${this.app.home.way ? btn('home', T.home.title, 'ghost wide') : ''}${btn('lesson', T.lesson.title, 'ghost wide')}${btn('credits', O.credits, 'ghost wide')}<claude-share></claude-share>${btn('resetAsk', O.reset, 'ghost wide')}${this.app.home.kept ? `<p class="small" style="text-align:center">${T.home.kept}</p>` : ''}`}<p class="small" style="text-align:center">${T.home.version(VERSION)}</p></div></div></section>`);
  }
  /** What this device does with the game: figures of the last fight, the device, and what may be done about it. */
  diag(from = this.diagFrom || 'hub') {
    this.diagFrom = from; const D = T.diag, O = T.options, o = this.c.s.set;
    this.set(`<section class="screen solid">${head(D.title, from === 'pause' ? 'optionsPause' : 'options')}<div class="scroll"><pre class="diag">${esc(this.app.report())}</pre><div style="display:grid;gap:8px;margin-top:12px">${btn('diagCopy', D.copy, 'wide')}</div>
      <div class="opt"><span>${O.fps}</span>${seg('set:fps', [O.off, O.on], o.fps ? 1 : 0)}</div><p class="small pulse">${D.fpsHint}</p></div></section>`);
  }
  /** How he plays: the four ways, the glass as he wants it, the controller and what each of its buttons does. keep: drawn again where it was. */
  controls(from = this.ctlFrom || 'hub', keep = false) {
    this.ctlFrom = from; const o = this.c.s.set, C = T.controls, O = T.options, I = this.app.input, mode = Math.round(o.ctrl), top = keep ? this.root.querySelector('.ctl .scroll')?.scrollTop || 0 : 0;
    const custom = mode === 1 || mode === 3, kind = I.kind || 'pad', M = I.device.map, signs = parseSigns(o.tMap), wait = this.app.binding || '';
    const sl = (k, l, show) => { const [a, b] = LIMITS[k]; return `<label class="opt"><span>${l}<b data-o="${k}">${show(o[k])}</b></span><input type="range" min="${a}" max="${b}" step="${STEPS[k]}" data-i="ctl:${k}" value="${o[k]}"></label>`; };
    const ch = (k, l, list) => `<div class="opt"><span>${l}</span>${seg('set:' + k, list, typeof o[k] === 'boolean' ? +o[k] : Math.round(o[k]))}</div>`;
    const touch = `<h3>${C.touchTitle}</h3>${sl('tMove', C.move, C.pct)}${sl('tFlick', C.flick, C.pct)}${sl('tHold', C.hold, C.ms)}${ch('sweep', O.sweep, O.sweeps)}<p class="small pulse">${O.sweepHint}</p>${custom ? `
      <div class="zonebox"><div class="zones${o.tSwap ? ' swap' : ''}" style="--split:${o.tSplit};--strip:${o.tStrip}" aria-hidden="true"><i class="zc">${icon('cam')}</i><i class="zl">${gesture('drag')}</i><i class="zr">${gesture('up')}</i></div><div>${ch('tSwap', C.side, C.sides)}${sl('tSplit', C.split, C.pct)}${sl('tStrip', C.strip, C.pct)}</div></div>${o.tSwap ? `<p class="small pulse">${C.swapNote}</p>` : ''}
      <h3>${C.signs}</h3><p class="small">${C.signsHint}</p><div class="binds">${Object.keys(SIGNS).map((s) => `<label class="bind">${glyph(s)}<span>${C.signNames[s]}</span><select data-i="sign:${s}" aria-label="${esc(C.signNames[s])}">${Object.keys(DOES).filter((f) => f !== 'dodge' || s === 'fling').map((f) => `<option value="${f}"${f === (signs[s] || SIGNS[s]) ? ' selected' : ''}>${C.does[f]}</option>`).join('')}</select></label>`).join('')}</div><p class="small pulse">${C.fixed}</p>` : `<p class="small pulse">${C.onlyCustom}</p>`}`;
    const pad = `<h3>${C.padTitle}</h3><p class="padline${I.padOn ? ' on' : ''}">${!navigator.getGamepads ? C.noApi : I.padOn ? `${C.found(T.pads.names[kind])}${I.standard ? '' : ` ${C.odd}`}<small>${esc(I.name.slice(0, 90))}</small>` : C.none}</p>${I.padOn ? `<p class="small" data-o="padtest">${C.test}</p>` : ''}
      <p class="small">${C.sticks}</p>${sl('pSens', C.stick, C.pct)}${sl('pDead', C.dead, C.pct)}${sl('pTrig', C.trig, C.pct)}${sl('pCam', C.cam, C.pct)}${ch('pCamY', C.camY, C.camYs)}
      <h3>${C.buttons}</h3><p class="small">${I.padOn ? C.buttonsHint : C.needPad}</p><div class="binds">${ACTIONS.map((a) => `<button class="bind${wait === a ? ' wait' : ''}" data-a="bind" data-v="${a}"><span>${C.acts[a]}</span><kbd>${wait === a ? C.press : M[a] === undefined ? C.free : esc(label(kind, M[a]))}</kbd></button>`).join('')}</div>`;
    this.set(`<section class="screen solid ctl${keep ? ' still' : ''}">${head(C.title, from === 'pause' ? 'optionsPause' : 'options')}<div class="scroll"><div class="seg four">${C.modes.map((l, i) => `<button data-a="set:ctrl" data-v="${i}" class="${i === mode ? 'on' : ''}" aria-pressed="${i === mode}">${l}</button>`).join('')}</div><p class="about">${C.about[mode]}</p>
      ${mode === 2 ? '' : touch}${mode >= 2 || I.padOn ? pad : ''}<div style="display:grid;gap:8px;margin-top:18px">${btn('ctlReset', C.reset, 'ghost wide')}</div></div></section>`);
    this.ctl = true; if (top) this.root.querySelector('.scroll').scrollTop = top;
  }
  /** A value next to its slider, the plan of the zones, the last button seen: what changes on the page of the controls without drawing it again. */
  controlShow(k, v) {
    const C = T.controls, e = this.root.querySelector(`.ctl [data-o="${k}"]`); if (e) e.textContent = k === 'tHold' ? C.ms(v) : k === 'padtest' ? v : C.pct(v);
    const z = this.root.querySelector('.zones'); if (z && (k === 'tSplit' || k === 'tStrip')) z.style.setProperty(k === 'tSplit' ? '--split' : '--strip', v);
  }
  /** The camera: a plan of the ring to drag it on, the same things as sliders, and the real view behind the panel. */
  camera(from = 'hub') {
    this.camFrom = from; const o = this.c.s.set, C = T.camera, h = hand(Math.round(o.camSide), this.c.s.south), on = Math.round(o.cam);
    const sl = (k, l, a, b, v) => `<label><span>${l}</span><input type="range" min="${a}" max="${b}" step="${(b - a) / 100}" data-i="${k}" value="${v}"></label>`;
    this.set(`<section class="screen campage"><div class="panel"><div class="head">${ico(from === 'pause' ? 'optionsPause' : 'options', 'back', T.back)}<h2>${C.title}</h2>${btn('camReset', C.reset, 'ghost slim')}</div><div class="scroll">
      ${seg('camView', C.views, on)}<div class="camgrid"><svg class="plan" viewBox="0 0 120 120" role="img" aria-label="${C.map}"><path class="rg" d="M18 18h84v84H18z"/><path class="rg in" d="M22 22h76v76H22z"/><path class="cone"/><g class="foe"><ellipse cx="60" cy="50" rx="8" ry="3.6"/><circle cx="60" cy="50" r="3.4"/></g><g class="me"><ellipse cx="60" cy="70" rx="8" ry="3.6"/><circle cx="60" cy="70" r="3.4"/></g><g class="cam"><circle r="9"/><path d="M-4 -3h6v6h-6zM2 -1l4 -2v6l-4 -2"/></g></svg>
      <div class="sls">${sl('camTurn', C.turn, -60, 60, o.camTurn * h)}${sl('camZoom', C.zoom, -1, 1, -o.camZoom)}${sl('camRise', C.rise, -1, 1, o.camRise)}</div></div>
      <div class="pair"><div><span>${C.side}</span>${seg('set:camSide', C.sides, Math.round(o.camSide))}</div><div><span>${C.live}</span>${seg('set:camLive', [T.options.off, T.options.on], o.camLive ? 1 : 0)}</div></div><p class="small">${C.hint}</p></div></div></section>`);
    // While a finger is on a control the panel lets the picture through.
    const box = this.root.querySelector('.campage'), plan = box.querySelector('.plan');
    for (const e of box.querySelectorAll('input')) { e.addEventListener('pointerdown', () => box.classList.add('peek')); for (const k of ['pointerup', 'pointercancel', 'change']) e.addEventListener(k, () => box.classList.remove('peek')); }
    const drag = (e) => {
      const r = plan.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 120 - 60, y = ((e.clientY - r.top) / r.height) * 120 - 60, S = this.c.s.set, sd = hand(Math.round(S.camSide), this.c.s.south);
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
    const o = this.c.s.set, asp = innerWidth / innerHeight, f = frame({ aspect: asp, view: Math.round(o.cam), turn: o.camTurn, zoom: o.camZoom, rise: o.camRise, hand: hand(Math.round(o.camSide), this.c.s.south) });
    const x = 60 + f.x * 14, y = 60 + f.z * 14, a = Math.atan2(f.lx - f.x, f.z - f.lz), w = Math.min(0.75, Math.atan(Math.tan((f.fov * Math.PI) / 360) * asp)), end = (q) => `${(x + Math.sin(q) * 92).toFixed(1)} ${(y - Math.cos(q) * 92).toFixed(1)}`;
    P.querySelector('.cone').setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${end(a - w)}L${end(a + w)}z`);
    P.querySelector('.cam').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI - 90).toFixed(1)})`);
  }
  /** The gestures, one next to the other. few: only those that a fight cannot do without. */
  signs(few) { return `<div class="howto">${T.how.rows.slice(0, few ? 8 : 99).map(([g, a, b, s]) => `<div>${s === 'LR' ? `<span class="two">${gesture(g, 'L')}${gesture(g, 'R')}</span>` : gesture(g, s || 'L')}<span><b>${b}</b>${a}</span></div>`).join('')}</div>`; }
  /** The buttons have gone: what takes their place, before the first bell without them. a, v: where he was going. */
  news(a, v) { this.set(`<section class="screen solid"><div class="head">${a === 'go' ? ico('mapAt', 'back', T.back, v) : ico('hub', 'back', T.back)}<h2>${T.how.newTitle}</h2></div><div class="scroll"><p style="margin-bottom:10px">${T.how.newText}</p>${this.signs(true)}</div><div class="row pair" style="padding-top:8px">${btn('lessonHere', T.how.newTry, 'ghost')}<button class="btn red grow" data-a="known" data-then="${esc(`${a}|${v ?? ''}`)}">${T.how.newGo}</button></div></section>`); }
  how(from) { this.set(`<section class="screen solid">${head(T.how.title, from === 'pause' ? 'optionsPause' : from === 'stop' ? 'pauseBack' : from === 'net' ? 'netBack' : 'options')}<div class="scroll"><p style="margin-bottom:10px">${T.how.intro}</p>${this.signs()}<div style="margin-top:14px;display:grid;gap:9px">${T.how.more.map((t) => `<p>${t}</p>`).join('')}${T.how.keys.map((t) => `<p class="small">${t}</p>`).join('')}</div></div></section>`); }
  credits() { this.set(`<section class="screen solid">${head(T.options.credits, 'options')}<div class="scroll" style="display:grid;gap:12px;align-content:start">${T.credits.map((t) => `<p>${t}</p>`).join('')}</div></section>`); }
  confirm(text, yes, yesA, no, noA) { this.add(`<div class="modal"><div class="sheet"><h2>${text}</h2>${btn(yesA, yes, 'red wide')}${btn(noA, no, 'ghost wide')}</div></div>`); }
  pause(kind) { if (kind === 'net') return this.netPause(); this.set(`<div class="modal"><div class="sheet stop"><h2>${T.pause.title}</h2>${btn('resume', T.pause.resume, 'red wide big')}${btn('how', T.how.short, 'ghost wide', 'stop')}${kind === 'fight' ? btn('camPage', `${icon('cam')}${T.camera.title}`, 'ghost wide withico', 'pause') : ''}${btn('optionsPause', T.options.title, 'ghost wide')}${btn('quit', kind === 'fight' ? T.pause.leave : T.quit, 'ghost wide')}${kind === 'fight' ? `<p class="small">${T.pause.leaveHint}</p>` : ''}</div></div>`); }

  /** Ada's words. tap: this step goes on with a touch, anywhere: 'hello' or 'bye'; in the others her words are the way to stop. */
  lesson(text, tap) { this.set(tap ? `<div class="page" data-a="lessonTap"><div class="lesson">${ada(text)}</div><p class="tapon">${T.lesson.tap}</p>${tap === 'hello' ? `<button class="skip" data-a="lessonSkip">${T.lesson.skip}</button>` : ''}</div>` : `<div class="lesson" data-a="pause" role="button" aria-label="${T.hud.pause}">${ada(text)}</div>`); }
}

/** Ink and paper grain for the posters, made once. */
function paper() {
  const c = document.createElement('canvas'); c.width = c.height = 220; const g = c.getContext('2d'), d = g.createImageData(220, 220);
  for (let i = 0; i < d.data.length; i += 4) { const n = Math.random(), v = n < 0.02 ? 120 : 205 + Math.random() * 50; d.data[i] = v; d.data[i + 1] = v * 0.985; d.data[i + 2] = v * 0.95; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL('image/png')})`);
}
