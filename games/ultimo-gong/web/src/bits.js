// The pieces that the pages are made of: buttons, plates, tables, the faces and the numbers of the boxers. Only markup.
import { dots, T } from './text.js';
import { CIRCUITS } from './roster.js';
import { CRAFT, shares, STATS } from './stats.js';
import { esc } from './hud.js';
import { drawn, gesture, icon } from './icons.js';
import { faceOf } from './maker-rules.js';
import { OWN_FACE } from './own-face.js';

export const picture = (id) => `assets/cards/${faceOf(id)}.webp`, face = (id) => `assets/cards/${faceOf(id)}_f.webp`;
/** His own boxer: his portrait once he has been shaped, the card of the face he started from until then. */
export const myFace = (id) => OWN_FACE.url || face(id);
export const G = (f) => `--g:var(--${f.zone || CIRCUITS[f.circuit].id})`;
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const btn = (a, label, cls = '', arg = '') => `<button class="btn ${cls}" data-a="${a}"${arg !== '' ? ` data-v="${esc(arg)}"` : ''}>${label}</button>`;
export const ico = (a, name, label, arg = '') => `<button class="icon" data-a="${a}"${arg !== '' ? ` data-v="${esc(arg)}"` : ''} aria-label="${esc(label)}">${icon(name)}</button>`;
/** The header of a page: the way back, the title, and what is worth knowing at once. cls: 'long' for a title that needs smaller letters. */
export const head = (t, back = 'hub', more = '', cls = t.length > 15 ? 'long' : '') => `<div class="head">${ico(back, 'back', T.back)}<h2${cls ? ` class="${cls}"` : ''}>${t}</h2>${more}</div>`;
export const seg = (a, list, on) => `<div class="seg">${list.map((l, i) => `<button data-a="${a}" data-v="${i}" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}">${l}</button>`).join('')}</div>`;
export const ada = (text) => `<div class="say"><img src="${face('ada')}" alt="Ada"><p>${esc(text)}</p></div>`;
/** Ada has something to propose: her words are a button. */
export const adaAsk = (text, a, go, badge) => `<button class="say ask" data-a="${a}"><img src="${face('ada')}" alt="Ada"><p>${esc(text)}<b>${go}</b></p><span class="badge">${badge}</span></button>`;
/** What a piece of gear does, in words. */
export const perks = (g) => Object.entries(g.perks).map(([k, v]) => `+${v < 1 ? Math.round(v * 100) + '%' : v} ${T.perks[k]}`).join(', ') || T.locker.noPerk;
/** The ten stats two by two: the value, and behind it, fainter, how far it can get. */
export const tenBars = (st, cap = null) => `<div class="rates two">${Object.keys(T.stats).map((k) => `<div class="stat"><span>${T.stats[k]}</span><b>${Math.round(st[k])}</b><div class="ink">${cap ? `<s style="transform:scaleX(${cap[k] / 100})"></s>` : ''}<i style="transform:scaleX(${st[k] / 100})"></i></div></div>`).join('')}</div>`;
/** The two best and the two worst of the ten, when they are not all alike. */
export const edges = (st) => { const l = Object.keys(T.stats).sort((a, b) => st[b] - st[a]), names = (x) => x.map((k) => T.stats[k].toLowerCase()).join(' e '); return st[l[0]] - st[l.at(-1)] < 1 ? '' : `<p class="edges"><b>${T.growth.strong}</b> ${names(l.slice(0, 2))}<br><b>${T.growth.weak}</b> ${names(l.slice(-2).reverse())}</p>`; };
export const rankBadge = (id) => `<span class="badge rank ${id}">${T.ranks[id]}</span>`;
/** The level, the experience still missing and how far he can get. */
export const levelNote = (b, head) => `<div class="note level"><b>${head}</b><div class="ink"><i style="transform:scaleX(${Math.min(1, b.into / b.need)})"></i></div><span class="small">${T.growth.xp(b.into, b.need)}</span></div>`;
/** One punch of a combination, written for the orthodox: the sign of the thumb that throws it, for this stance. */
export const punchSign = (south) => (x) => { const [t, sd] = x.split(' '), side = south ? (sd === 'L' ? 'R' : 'L') : sd; return `<span style="display:inline-flex;align-items:center;gap:3px;margin-right:12px"><span style="width:30px;color:var(--gold)">${gesture(...drawn(t, side, south ? 'R' : 'L'))}</span>${T.punch[t]} ${T.side[side]}</span>`; };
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
/** The drawing of a sign of the thumbs, for the list of what each one does. */
export const glyph = (s) => ({ tap: gesture('tap'), up: gesture('up'), upleft: gesture('slant', 'L'), upright: gesture('slant', 'R'), long: gesture('long'), longleft: gesture('longslant', 'L'), longright: gesture('longslant', 'R'), left: gesture('aside', 'L'), right: gesture('aside', 'R'),
  down: gesture('down'), downleft: `<span class="tilt l">${gesture('down')}</span>`, downright: `<span class="tilt r">${gesture('down')}</span>`, fling: gesture('aside', 'R'), pull: gesture('pull') }[s] || '');
/** The three judges' totals, each kept on one line. */
export const scores = (r) => (r.totals ? ` (${r.totals.map((t) => `<span class="nw">${t.join('-')}</span>`).join(', ')})` : '');
/** An amount of one of the two currencies of the account online, with its picture: the career has money of its own, and is never written like this. */
export const coins = (n) => `${dots(n)}${icon('coin')}`, gems = (n) => `${dots(n)}${icon('gem')}`;
/** Both together. o: { coins, gems }; sign: before each. */
export const purses = (o, sign = '') => [o.coins ? sign + coins(o.coins) : '', o.gems ? sign + gems(o.gems) : ''].filter(Boolean).map((t) => `<span class="cur">${t}</span>`).join('');
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
