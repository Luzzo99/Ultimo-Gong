// The pieces that the pages are made of: buttons, plates, tables, the faces and the numbers of the boxers. Only markup.
import { dots, T } from './text.js';
import { CIRCUITS } from './roster.js';
import { DRILL_SKILLS } from './stats.js';
import { esc } from './hud.js';
import { drawn, gesture, icon } from './icons.js';
import { TRAINS } from './games.js';

export const picture = (id) => `assets/cards/${id}.webp`, face = (id) => `assets/cards/${id}_f.webp`;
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
/** The stats that an exercise raises, of the ten. */
export const OLD = { power: ['power'], speed: ['speed'], wind: ['stamina', 'recovery'], chin: ['chin'] };
export const teaches = (kind) => [...new Set([...Object.keys(TRAINS[kind]).flatMap((q) => OLD[q]), ...Object.keys(DRILL_SKILLS[kind])])];
/** What an exercise has just raised, on the scale of the ten (the four old qualities go from 0 to 10, a step is five points). */
export const risen = (r) => { const out = { ...r.skills }; for (const [q, v] of Object.entries(r.gains)) for (const k of OLD[q]) out[k] = (out[k] || 0) + v * 5; return out; };
/** The experience of a fight and what a level has brought. */
export const grown = (g) => (!g ? '' : `<span class="alt">${T.growth.gained(g.xp)}</span>${g.up > 0 ? `<span>${T.growth.up(g.level)}</span>` : ''}${Object.entries(g.gains).map(([k, v]) => `<span>${T.stats[k]} +${v}</span>`).join('')}`);
export const STEPS = { tMove: 0.05, tFlick: 0.05, tHold: 10, tSplit: 0.01, tStrip: 0.01, tKnob: 0.05, tShade: 0.05, pSens: 0.05, pDead: 0.01, pTrig: 0.05, pCam: 0.1 };
/** The drawing of a sign of the thumbs, for the list of what each one does. */
export const glyph = (s) => ({ tap: gesture('tap'), up: gesture('up'), upleft: gesture('slant', 'L'), upright: gesture('slant', 'R'), long: gesture('long'), longleft: gesture('longslant', 'L'), longright: gesture('longslant', 'R'), left: gesture('aside', 'L'), right: gesture('aside', 'R'),
  down: gesture('down'), downleft: `<span class="tilt l">${gesture('down')}</span>`, downright: `<span class="tilt r">${gesture('down')}</span>`, fling: gesture('aside', 'R'), pull: gesture('pull') }[s] || '');
/** The three judges' totals, each kept on one line. */
export const scores = (r) => (r.totals ? ` (${r.totals.map((t) => `<span class="nw">${t.join('-')}</span>`).join(', ')})` : '');
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
