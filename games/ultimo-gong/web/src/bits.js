// The pieces that the pages are made of: buttons, plates, tables, the faces and the numbers of the boxers. Only markup.
import { dots, T } from './text.js';
import { CIRCUITS, FOES } from './roster.js';
import { costOf, MOVES } from './specials.js';
import { CRAFT, shares, STATS } from './stats.js';
import { esc } from './hud.js';
import { drawn, gesture, icon } from './icons.js';
import { faceOf } from './maker-rules.js';
import { OWN_FACE } from './own-face.js';
import { stop } from './world.js';

export const picture = (id) => `assets/cards/${faceOf(id)}.webp`, face = (id) => `assets/cards/${faceOf(id)}_f.webp`;
/** His own boxer: his portrait once he has been shaped, the card of the face he started from until then. */
export const myFace = (id) => OWN_FACE.url || face(id);
export const myPoster = (id) => OWN_FACE.poster || picture(id);
export const G = (f) => `--g:var(--${f.zone || CIRCUITS[f.circuit].id})`;
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const btn = (a, label, cls = '', arg = '') => `<button class="btn ${cls}" data-a="${a}"${arg !== '' ? ` data-v="${esc(arg)}"` : ''}>${label}</button>`;
export const ico = (a, name, label, arg = '') => `<button class="icon" data-a="${a}"${arg !== '' ? ` data-v="${esc(arg)}"` : ''} aria-label="${esc(label)}">${icon(name)}</button>`;
/** The header of a page: the way back, the title, and what is worth knowing at once. cls: 'long' for a title that needs smaller letters. */
export const head = (t, back = 'hub', more = '', cls = t.length > 15 ? 'long' : '') => `<div class="head">${ico(back, 'back', T.back)}<h2${cls ? ` class="${cls}"` : ''}>${t}</h2>${more}</div>`;
export const seg = (a, list, on) => `<div class="seg">${list.map((l, i) => `<button data-a="${a}" data-v="${i}" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}">${l}</button>`).join('')}</div>`;
export const ada = (text, long = false) => `<div class="say${long ? ' long' : ''}"><img src="${face('ada')}" alt="Ada"><p>${esc(text)}</p></div>`;
/** Ada has something to propose: her words are a button. */
export const adaAsk = (text, a, go, badge) => `<button class="say ask${text.length > 160 ? ' long' : ''}" data-a="${a}"><img src="${face('ada')}" alt="Ada"><p>${esc(text)}<b>${go}</b></p><span class="badge">${badge}</span></button>`;
/** The same with more than one answer. acts: [action, words, class] of each button. */
export const adaWith = (text, acts) => `<div class="say with"><img src="${face('ada')}" alt="Ada"><div><p>${esc(text)}</p><div class="acts">${acts.map(([a, l, cls = '']) => btn(a, l, cls)).join('')}</div></div></div>`;
/** What a piece of gear does, in words. */
export const perks = (g) => Object.entries(g.perks).map(([k, v]) => `+${much(v)} ${T.perks[k]}`).join(', ') || T.locker.noPerk;
/** The value of a bonus as it is written: a share, with its half when it has one, or a number. */
export const much = (v) => (v && v < 1 ? `${String(Math.round(v * 1000) / 10).replace('.', ',')}%` : String(v));
/** The colours of a piece of gear, side by side. */
export const swatch = ({ look: k }) => { // a piece with no colours of its own (nothing worn) is crossed out
  const all = typeof k === 'string' ? [k] : k.none ? k.sw || [] : [k.main || k.cloth, k.side || k.palm || k.stripe || k.tab || k.knot || k.trim, k.trim, k.band || k.strap || k.accent].filter(Boolean);
  return `<span class="sw${all.length ? '' : ' none'}">${all.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
};
/** How rare a piece is: a word, and a colour that says it again. */
export const rare = (g) => `<span class="rare r-${g.rarity}">${T.rarity[g.rarity]}</span>`;
/** One piece of gear on a line: its colours, its name, how rare it is, what it does. a: the action of a touch on it; on: it is the one looked at; state: what is written on the right, its price or where it is; more: under all the rest, for the one looked at. */
export const pieceRow = (g, { a, on = false, state = '', more = '' }) => `<button class="rw piece${on ? ' on' : ''}" data-a="${a}" data-v="${g.id}" aria-pressed="${on}">${swatch(g)}<span class="grow"><b>${esc(g.name)}</b><small>${rare(g)} ${perks(g)}</small>${more}</span>${state}</button>`;
/** What each bonus of a piece does in the ring: engine() in stats.js, and the rules in sim.js. Only what is true there; '' for a piece that is only to be seen, whose line says so already. */
export const does = (g) => { const l = Object.keys(g.perks); return l.length ? `<span class="does5">${l.map((k) => `<i><u>${T.perks[k]}</u> ${T.does[k]}</i>`).join('')}</span>` : ''; };
/** All that is worn together does, one mark for each bonus. cap: the most that each can be (ECO.caps). */
export const boons = (P, cap = {}) => Object.entries(P).filter(([, v]) => v).map(([k, v]) => `<span class="boon${v >= (cap[k] ?? Infinity) ? ' most' : ''}">${T.perks[k]} <b>+${much(v)}</b>${v >= (cap[k] ?? Infinity) ? ` <small>${T.money.shop.most}</small>` : ''}</span>`).join('');
/** What changes when one thing is worn in place of another: was, now are what career.perks() says before and after. Only what moves is written, with an arrow and with words for whoever does not see it. '' when nothing does. */
export const trade = (was, now) => Object.keys(T.perks).filter((k) => (was[k] || 0) !== (now[k] || 0)).map((k) => { const a = was[k] || 0, b = now[k] || 0; return `<span class="${b > a ? 'more' : 'less'}" role="img" aria-label="${T.bag.trade(T.perks[k], much(a), much(b))}"><small>${T.perks[k]}</small>${much(a)}<u></u><b>${much(b)}</b></span>`; }).join('');
/** The ten stats two by two: the value, and behind it, fainter, how far it can get. */
export const tenBars = (st, cap = null) => `<div class="rates two">${Object.keys(T.stats).map((k) => `<div class="stat"><span>${T.stats[k]}</span><b>${Math.round(st[k])}</b><div class="ink">${cap ? `<s style="transform:scaleX(${cap[k] / 100})"></s>` : ''}<i style="transform:scaleX(${st[k] / 100})"></i></div></div>`).join('')}</div>`;
/** The two best and the two worst of the ten, when they are not all alike. */
export const edges = (st) => { const l = Object.keys(T.stats).sort((a, b) => st[b] - st[a]), names = (x) => x.map((k) => T.stats[k].toLowerCase()).join(' e '); return st[l[0]] - st[l.at(-1)] < 1 ? '' : `<p class="edges"><b>${T.growth.strong}</b> ${names(l.slice(0, 2))}<br><b>${T.growth.weak}</b> ${names(l.slice(-2).reverse())}</p>`; };
export const rankBadge = (id) => `<span class="badge rank ${id}">${T.ranks[id]}</span>`;
/** The level, the experience still missing and how far he can get. */
export const levelNote = (b, head) => `<div class="note level"><b>${head}</b><div class="ink"><i style="transform:scaleX(${Math.min(1, b.into / b.need)})"></i></div><span class="small">${T.growth.xp(b.into, b.need)}</span></div>`;
/** One punch of a combination, written for the orthodox: the sign of the thumb that throws it, for this stance. */
export const punchSign = (south) => (x) => { const [t, sd] = x.split(' '), side = south ? (sd === 'L' ? 'R' : 'L') : sd; return `<span style="display:inline-flex;align-items:center;gap:3px;margin-right:12px"><span style="width:30px;color:var(--gold)">${gesture(...drawn(t, side))}</span>${T.punch[t]} ${T.side[side]}</span>`; };
/** The stats that an exercise raises, of the ten, the one it works on most first; and in words, for the wall of the gym. */
export const teaches = (kind) => { const w = shares(kind), craft = (k) => +CRAFT.includes(k); return Object.keys(w).sort((a, b) => w[b] - w[a] || craft(b) - craft(a)); };
export const lessonOf = (kind) => { const l = teaches(kind); return l.length > 7 ? T.pupil.all : l.map((k) => T.stats[k]).join(', '); };
/** One face of a lane. img: whose portrait it is, '' for the dice. */
export const mug = (a, id, name, on, off = false, img = id, src = img && face(img)) => `<button data-a="${a}" data-v="${id}" class="${on ? 'on' : ''}" ${off ? 'disabled' : ''} aria-pressed="${on}"><i>${img ? `<img src="${src}" alt="" loading="lazy">` : icon('dice')}</i><b>${esc(name)}</b></button>`;
/** The day of today, on this device, as the notebook writes it: 20261224. */
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const n1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
/** A value that moves: from, to. */
export const step = (a, b) => `${a}<u></u><i>${b}</i>`;
/** What a training has left to whoever did it: experience and level, and each stat that has moved from what it was to what it is, on the scale of 100. r: what Career.train gave back. */
export function progress(r, name) {
  const { was, now, growth: g } = r, G = T.growth, up = g && g.up > 0, end = now.into / now.need, from = up ? 0 : was.into / was.need, bar = (a, b) => `<div class="ink"><i style="transform:scaleX(${a})"></i><s style="left:${a * 100}%;width:max(3px,${Math.max(0, b - a) * 100}%)"></s></div>`;
  const list = STATS.filter((k) => now.stats[k] - was.stats[k] >= 0.05).sort((a, b) => now.stats[b] - was.stats[b] - now.stats[a] + was.stats[a]); if (!g && !list.length) return '';
  const got = up ? Object.entries(g.gains) : [], say = g && !g.xp ? T.pupil.idle : g?.owed ? T.pupil.owed : got.length ? `${T.pupil.points(got.reduce((a, x) => a + x[1], 0))}: ${got.map(([k, v]) => `${T.stats[k]} +${v}`).join(', ')}` : g?.thin ? T.pupil.thin : g ? G.xp(now.into, now.need) : '';
  return `<div class="rose${list.length > 4 ? ' many' : ''}"><div class="top"><b>${esc(name)}</b><span>${T.roster.worth} <b class="mv">${was.overall === now.overall ? now.overall : step(was.overall, now.overall)}</b></span></div>
    ${g ? `<div class="top lv${up ? ' up' : ''}"><b>${up ? G.up(g.level) : G.level(g.level)}</b><span>${G.gained(g.xp)}</span></div>${bar(from, end)}<p>${say}</p>` : ''}
    ${list.length ? `<div class="ups">${list.map((k) => `<div><span>${T.stats[k]}</span><b class="mv" aria-label="${n1(was.stats[k])} ${n1(now.stats[k])}">${step(n1(was.stats[k]), n1(now.stats[k]))}</b>${bar(was.stats[k] / 100, now.stats[k] / 100)}</div>`).join('')}</div>` : ''}</div>`;
}
/** The experience of a fight and what a level has brought. */
export const grown = (g) => (!g ? '' : `<span class="alt">${T.growth.gained(g.xp)}</span>${g.up > 0 ? `<span>${T.growth.up(g.level)}</span>` : ''}${Object.entries(g.gains).map(([k, v]) => `<span>${T.stats[k]} +${v}</span>`).join('')}`);
export const STEPS = { tMove: 0.05, tFlick: 0.05, tHold: 10, tSplit: 0.01, tStrip: 0.01, tKnob: 0.05, tShade: 0.05, pSens: 0.05, pDead: 0.01, pTrig: 0.05, pCam: 0.1 };
/** The drawing of a sign of the thumbs, for the list of what each one does. flip: the thumb that stays is the left one. */
export const glyph = (s, flip) => gesture(`${s.slice(0, -1)}H`, s === 'stillR' && flip ? 'L' : s.at(-1));
/** The three judges' totals, each kept on one line. */
export const scores = (r) => (r.totals ? ` (${r.totals.map((t) => `<span class="nw">${t.join('-')}</span>`).join(', ')})` : '');
/** An amount of one of two currencies, with its picture: Coins and gems of the account online; the career writes its Monete and gems in words (T.pt, T.gm), and like this only where there is no room. */
export const coins = (n) => `${dots(n)}${icon('coin')}`, gems = (n) => `${dots(n)}${icon('gem')}`;
/** Both together. o: { coins, gems }; sign: before each. */
export const purses = (o, sign = '') => [o.coins ? sign + coins(o.coins) : '', o.gems ? sign + gems(o.gems) : ''].filter(Boolean).map((t) => `<span class="cur">${t}</span>`).join('');
/** What is in the pocket, both of them, for the header of a page where they come in or go out. */
export const wallet = (s) => `<span class="purse two" role="img" aria-label="${T.pt(s.purse)}, ${T.gm(s.gems)}" style="--n:${`${dots(s.purse)}${dots(s.gems)}`.length}"><span>${coins(s.purse)}</span><span>${gems(s.gems)}</span></span>`;
const down = (e) => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };
/** How far down a list something is, whatever its parent is placed on and wherever a page that is coming in has got to. */
export const topIn = (box, el) => down(el) - down(box);
/** Where to stop a list so that a row of it is well in sight, near the middle, with a whole row at the top and not the half of one. */
export const whole = (box, on) => {
  const at = topIn(box, on), h = box.clientHeight, want = Math.max(0, at - (h - on.clientHeight) / 2), last = Math.min(at, box.scrollHeight - h), l = [...box.querySelectorAll('.rw')].map((e) => topIn(box, e)).filter((t) => t <= last && t + h >= at + on.clientHeight);
  return l.sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0] ?? want;
};
const along = (e, o) => o.offsetLeft - (o.offsetParent === e ? 0 : e.offsetLeft);
/** A strip that is wider than the screen fades where it goes on, so that a word cut in two is not taken for a mistake: where a word is really cut, and not where only the empty space after the last one is missing. e: the strip, or nothing. */
export const edges5 = (e) => { if (!e?.addEventListener || !e.lastElementChild) return; const a = e.firstElementChild, z = e.lastElementChild, set = () => { e.classList.toggle('on-l', along(e, a) < e.scrollLeft - 2); e.classList.toggle('on-r', along(e, z) + z.offsetWidth > e.scrollLeft + e.clientWidth + 2); }; e.addEventListener('scroll', set, { passive: true }); set(); };
const SHADE = 48; // how much of a strip fades, .on-l and .on-r in pages.css
/** The chosen one of a strip is brought where it can be read whole, out of the part that fades too; one that is well in sight already does not move the strip. */
export const bring = (e, o = e?.querySelector('.on')) => { if (!o) return; const l = along(e, o), r = l + o.offsetWidth; if (l - (o === e.firstElementChild ? 0 : SHADE) < e.scrollLeft || r + (o === e.lastElementChild ? 0 : SHADE) > e.scrollLeft + e.clientWidth) e.scrollLeft = l - e.clientWidth / 2 + o.offsetWidth / 2; };
/** What so many gems are worth in money, small, under their price. t: what worth5() of app-career.js says of them; null: not a word of it. '': it is on its way, and this is its place: see priced() in pages-money.js. */
export const abt = (n, t) => (t == null ? '' : `<small class="abt" data-gems="${n}">${t}</small>`);
/** A price, or a prize, at the end of a line. full: what it was; far: he has not got that much; under: a word below it; cut: how much less it is; worth: what its gems are worth in money, for a price and never for a prize. */
export const sale = (p, { full = null, far = false, under = '', cut = '', worth = null } = {}) => {
  const was = full && (p.coins ? full.coins : full.gems), words = [...['coins', 'gems'].filter((k) => p[k]).map((k) => (k === 'gems' ? T.gm : T.pt)(p[k])), ...(p.gems && worth ? [worth] : []), ...(was ? [T.money.shop.was(dots(was))] : []), ...(under ? [under] : [])].join(', ');
  return `<em class="cost${far ? ' far' : ''}" role="img" aria-label="${words}">${was ? `<s>${dots(was)}</s>` : ''}${p.coins ? `<span>${coins(p.coins)}</span>` : ''}${p.gems ? `<span>${gems(p.gems)}</span>${abt(p.gems, worth)}` : ''}${cut ? `<small class="cut">${cut}</small>` : ''}${under ? `<small>${under}</small>` : ''}</em>`;
};
/** The sign of a video. */
export const FILM = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 9h36v30H6z"/><path d="M20 17v14l12-7z" fill="currentColor"/></svg>';
/** The numbers of a technique, those of the rules, all its blows together: st is the breath that it costs him, and rec, of the last blow, how long he is left open. fx: what it does besides, in words. */
export function moveNums(id) {
  const M = MOVES[id], B = M.blows || [M], r = (v, d) => Math.round(v * d) / d, sum = (k) => r(B.reduce((a, b) => a + b[k], 0), 10);
  return { dmg: sum('dmg'), st: sum('st'), cost: costOf(id), rec: r(B.at(-1).rec, 100), fx: [...(B.length > 1 ? [T.tech.blows(B.length)] : []), ...[...new Set(B.flatMap((b) => Object.keys(b.fx)))].map((k) => T.tech.fx[k])] };
}
/** A number of ours as it is written. */
export const comma = (v) => String(v).replace('.', ',');
/** Who, or what, teaches a technique: see waysTo() in specials.js. */
export const wayOf = (id) => { const X = T.tech.way, f = FOES.find((x) => x.id === id), p = stop(id); return f ? X.beat(esc(f.nick)) : X.win(esc(p ? `${p.name}, ${p.city}` : '')); };
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
