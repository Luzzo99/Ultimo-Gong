// The pages of the career beyond the ones of the main menu: methods of Ui, joined in ui.js beside those of pages.js. None has the name of a page that is there already (tests/seams.test.mjs).
// The shop and the rewards are in pages-money.js, and come in from here. earned() is where a fight says what it has brought; road5 is a row of steps for anything that has a few of them.
import { boons, btn, coins, edges, edges5, face, gems, head, picture, pieceRow, rankBadge, rare, swatch, tenBars, topIn, trade, whole } from './bits.js';
import { BASE, GEAR, item, SLOTS, TABS, tabOf } from './career.js';
import { read } from './life.js';
import { division, DIVISIONS, goals } from './divisions.js';
import { ECO } from './economy.js';
import { esc } from './hud.js';
import { icon, star } from './icons.js';
import { called, menu, nameParts, record } from './pages.js';
import { MoneyPages } from './pages-money.js';
import { records } from './ranking.js';
import { CIRCUITS, foe, FOES } from './roster.js';
import { ALL_OF, open as seasons } from './season.js';
import { FINISHERS, LEARNED, MOVES, SLOTS as WAYS, waysTo } from './specials.js';
import { dots, T } from './text.js';
import { baseOf, card, levelOf, purseOf, seen, stop, STOPS, stopOpen, stopWon } from './world.js';

const HALF = ['half', 'all'], RARE = ['leggendario', 'epico', 'raro', 'comune'], CUPS = STOPS.filter((p) => p.kind === 'cup');

/** A goal of a division in words. s: the save, for how many there are; id: of the division, goal: one of GOALS, or 'season' for the prize that was owed for one (see ONCE in divisions.js). */
export function goalName(s, id, goal) {
  const D = T.division; if (goal === 'all' || goal === 'season') return D.goal[goal]; const d = DIVISIONS.find((x) => x.id === id), { of } = goals(s, d).find((g) => g.id === goal); if (goal === 'boss') return D.goal.boss(foe(stop(d.boss)?.foe || d.boss).nick);
  return id === 'campioni' && goal === 'dare' ? D.goal.legends : D.goal[goal](of);
}
/** Won: a boxer at home by his name, everything else as a stop of the map. */
const done = (s, id) => s.beaten.includes(id) || s.won.includes(id), at = (id) => stop(id === 'santoro' ? 'it-title' : id), homeOpen = (s, id) => { const i = FOES.findIndex((f) => f.id === id); return i >= 0 && i <= s.beaten.length; };
/** Can he be fought today? */
const ready = (s, id) => (foe(id) ? homeOpen(s, id) : stopOpen(s, stop(id)));
/** Where a fight of a division is found, as an action and its value: the sheet of an opponent at home who can be met; for the others the place on the map, that says what opens it. */
export const wayTo = (s, id) => (foe(id) ? (homeOpen(s, id) ? ['foe', id] : ['mapAt', id === 'santoro' ? 'it-title' : 'it-bout']) : ['mapAt', id]);
/** The fight that a goal is waiting for: the first one that can be fought and is still to be won, or else the first one still to be won. null: none. */
export function nextFor(s, d, goal) {
  const l = (HALF.includes(goal) ? d.fights : goal === 'boss' ? [d.boss] : d.fights.filter((id) => (goal === 'cup' ? ['cup'] : ['dare', 'legend']).includes(stop(id)?.kind))).filter((id) => !done(s, id)); return l.find((id) => ready(s, id)) || l[0] || null;
}
/** The cup that the page of the cups opens on: the one left halfway, the first that can be won, the first still shut, or the last. */
export const cupNow = (s) => (CUPS.find((p) => p.id === s.cup?.id && s.cup.step > 0) || CUPS.find((p) => stopOpen(s, p) && !stopWon(s, p)) || CUPS.find((p) => !stopWon(s, p)) || CUPS.at(-1)).id;
/** What a cup or a stop teaches to whoever wins it, as [what, name]. */
const taught = (id) => [...Object.keys(MOVES).filter((k) => waysTo(MOVES[k]).includes(id)).map((k) => T.moves[k].name), ...LEARNED.filter((k) => waysTo(FINISHERS[k]).includes(id)).map((k) => T.finishers[k].name)];
const cost = ([c, g]) => `<em class="cost" role="img" aria-label="${T.money.both({ coins: c, gems: g })}"><span>${coins(c)}</span>${g ? `<span>${gems(g)}</span>` : ''}</em>`;
/** Steps in a row, all in sight: which is looked at, where he is, how much of each is done. list: [{ v, name, k: 0 to 1, now, full }]. */
const road5 = (a, list, on) => `<div class="road5" style="--n:${list.length}">${list.map((x, i) => `<button data-a="${a}" data-v="${x.v}" class="${x.v === on ? 'on' : ''}${x.now ? ' now' : ''}" aria-pressed="${x.v === on}" aria-label="${esc(x.name)}"><b>${x.full ? star(true) : i + 1}</b>${x.now ? `<small>${T.division.now}</small>` : ''}<u style="transform:scaleX(${x.k})"></u></button>`).join('')}</div>`;

export const CareerPages = {
  ...MoneyPages,
  /** What a fight has brought besides its purse, one mark after the other: the gems of a title or of a cup, the goals of the divisions and their prize. Nothing comes into the wallet without being said. More than two goals, or more than one on a screen lying down, are counted and not listed: the numbers of the fight have to stay in sight. */
  earned(out) {
    const D = T.division, g = out.goals, l = g?.list || [], few = (globalThis.innerHeight || 844) < 560 ? 1 : 2; return `${out.gems ? `<span>+ ${T.gm(out.gems)}</span>` : ''}${(l.length > few ? [D.many(l.length)] : l.map((x) => D.prize(goalName(this.c.s, x.division, x.goal), D.names[x.division][0]))).map((t) => `<span class="alt">${icon('cup')}${t}</span>`).join('')}${g?.coins ? `<span>+ ${T.pt(g.coins)}</span>` : ''}${g?.gems ? `<span>+ ${T.gm(g.gems)}</span>` : ''}${this.ready5(!(out.crown || out.world || out.legend || out.zones?.length))}`;
  },
  /** The rewards that can be taken now and could not before the fight: before() is called on the way to the ring, ready5() on the page of the result. A reward is only taken on its own page: the mark leads there, unless something great is waiting behind this one, that has to be seen first (go: it does). */
  before() { this.had = new Set(this.c.claims().filter((x) => x.ok).map((x) => x.id)); },
  ready5(go = false) { const l = this.had ? this.c.claims().filter((x) => x.ok && !this.had.has(x.id)) : []; const t = l.length && `${icon('check')}${l.length > 1 ? T.prizes.many(l.length) : T.prizes.one(esc(l[0].name))}`; return !t ? '' : go ? `<button class="alt" data-a="prizes">${t}<u></u></button>` : `<span class="alt">${t}</span>`; },
  // ---- his own page -----------------------------------------------------------------------------------------
  /** What he is, what he can do, what he wears: everything is read from the career, and every part of it leads where it is changed. What was not counted when he began is a dash, as in his book. */
  me() {
    const c = this.c, s = c.s, M = T.me, N = M.cells, B = read(s), R = records(s), b = c.boxer(), P = c.perks(), has = c.techniques, [big, small] = nameParts(s.name), cell = (v, l) => `<div><b>${v}</b>${l}</div>`, of = (a, z) => `${a}<i>/${z}</i>`, keep = this.root.querySelector('.me .scroll')?.scrollTop || 0;
    const moves = WAYS.map((k) => c.answers(k)).filter(Boolean).map((id) => `<li><small>${T.moves[id].when}</small><b>${T.moves[id].name}</b></li>`).join(''), sum = boons(P, ECO.caps), own = GEAR.filter((g) => s.own.includes(g.id)).length;
    this.set(`<section class="screen pg train me" data-page="me">${head(M.title, 'hub', rankBadge(b.rank.id))}<div class="air sight" aria-hidden="true"></div><div class="names"><span><b${big.length > 9 ? ' class="long"' : ''}>${esc(big)}</b><small>${esc(small) || called(s)}</small></span><span><b>${record(s.rec)}</b><small>${T.division.names[DIVISIONS[division(s)].id][0]}, ${called(s).toLowerCase()}</small></span></div>
      <div class="desk"><p class="bill"><b>${T.pt(s.purse)}</b><i>/</i><b>${T.gm(s.gems)}</b><i>/</i><span>${T.roster.worth} ${b.overall}</span></p><div class="scroll"><div class="nums">${cell(dots(B.w), N.w)}${cell(dots(B.l), N.l)}${cell(dots(B.ko), N.ko)}${cell(`${Math.round((B.koShare || 0) * 100)}%`, N.share)}${cell(B.streak === null && B.fights ? '–' : dots(B.streak || 0), N.streak)}${cell(`${B.place}º`, N.place)}${cell(of(B.belts, B.beltsOf), N.belts)}${cell(R.dares, N.dares)}</div>
      ${menu([['custom', M.look[0], M.look[1], 'trunks'], ['bag', M.bag[0], M.bag[1](own), 'bag'], ['combos', M.tech[0], M.tech[1](has.moves.length + has.finishers.length, Object.keys(MOVES).length + new Set([...LEARNED, ...has.finishers]).size), 'combos'], ['life', M.life[0], M.life[1], 'book']], 'two')}
      <h3 class="lbl">${M.stats}</h3><div class="grown">${tenBars(b.stats, b.roof)}${edges(b.stats)}</div>
      <h3 class="lbl">${M.worn}</h3><div class="worn">${SLOTS.map((k) => { const g = item(s.gear[k]); return `<button data-a="bag" data-v="${tabOf(k)}" aria-label="${T.locker.one[k]}: ${esc(g.name)}, ${T.rarity[g.rarity].toLowerCase()}">${swatch(g)}<small>${T.locker.one[k]}</small></button>`; }).join('')}</div>${sum ? `<div class="boons">${sum}</div>` : `<p class="why">${M.none}</p>`}
      <h3 class="lbl">${M.moves}</h3><ul class="moves5">${moves}<li><small>${M.final}</small><b>${T.finishers[has.finish].name}</b></li></ul></div></div></section>`);
    if (keep) this.root.querySelector('.me .scroll').scrollTop = keep;
  },

  // ---- the divisions ------------------------------------------------------------------------------------------
  /** One of the five: how far he is in it, its champion, its goals with what each one pays, its fights. i: which one, 0 to 4; left out, the one where he is. A division shuts nothing: whatever is on this page leads to its place, open or not. */
  division(i) {
    const c = this.c, s = c.s, D = T.division, cur = division(s), k = DIVISIONS[i] ? i : cur, d = DIVISIONS[k], [name, say, whose] = D.names[d.id], G = goals(s, d), all = G.at(-1), pay = ECO.divisions[d.id], boss = foe(stop(d.boss)?.foe || d.boss), beaten = G.find((g) => g.id === 'boss').ok, was = this.root.querySelector('.division'), keep = was?.dataset.at === d.id ? was.querySelector('.scroll').scrollTop : 0;
    const steps = DIVISIONS.map((x, j) => { const a = goals(s, x).at(-1); return { v: j, name: `${D.names[x.id][0]}, ${D.fights(a.n, a.of)}`, k: Math.round((a.n / a.of) * 100) / 100, now: j === cur, full: a.ok }; });
    const goal = (g) => {
      const id = nextFor(s, d, g.id), word = goalName(s, d.id, g.id), had = !g.ok && s.paid.includes(`${d.id}:${g.id}`), go = g.ok ? null : g.id === 'cup' ? ['cups', id] : id && wayTo(s, id); // had: the prize was taken when the division asked for something else, or for less
      const body = `${icon({ half: 'glove', dare: T.map.icons.dare, cup: 'cup', all: 'belt' }[g.id])}<span class="grow"><b>${esc(word)}</b><span class="ink"><i style="transform:scaleX(${Math.round((g.n / g.of) * 100) / 100})"></i></span><small>${g.n}/${g.of}</small></span>${g.ok ? `<em class="t">${icon('check')}${D.taken}</em>` : had ? `<em class="t">${D.had}</em>` : cost(pay[g.id])}`;
      return go ? `<li><button class="goal" data-a="${go[0]}" data-v="${go[1]}">${body}</button></li>` : `<li class="goal${g.ok ? ' ok' : ''}">${body}</li>`;
    };
    const row = (id) => {
      const p = at(id), f = foe(foe(id) ? id : p.foe || p.field?.[0][0]), won = done(s, id), open = ready(s, id), known = won || seen(s, f.id), many = !foe(id) && p.field?.length > 1, [a, v] = wayTo(s, id), town = foe(id) ? CIRCUITS[f.circuit].name : p.city, next = id === nextFor(s, d, 'all');
      const word = many || !known ? (foe(id) && id !== 'santoro' ? '?' : p.name) : f.nick, kind = foe(id) ? '' : p.kind === 'bout' || p.kind === 'rival' ? '' : T.map.kind[p.kind];
      return `<li><button class="rw${open || won ? '' : known || many ? ' shut' : ' lock'}" data-a="${a}" data-v="${v}">${many ? icon(T.map.icons[p.kind]) : `<img src="${face(f.id)}" alt="" loading="lazy">`}<span class="grow"><b>${esc(word)}</b><small>${esc(town)}${kind ? `, ${kind.toLowerCase()}` : ''}</small></span>${won ? star(true) : !open ? icon('lock') : next ? `<em class="t">${T.board.now}</em>` : ''}</button></li>`;
    };
    const [a, v] = wayTo(s, d.boss);
    this.set(`<section class="screen pg rank division" data-page="division" data-at="${d.id}">${head(D.title, 'career')}${road5('division', steps, k)}<div class="first live"><p><i>${k + 1}<u>/${DIVISIONS.length}</u></i><b${name.length > 11 ? ' class="long"' : ''}>${name}</b><small>${D.fights(all.n, all.of)}</small></p><div class="sight" aria-hidden="true"></div></div>
      <div class="desk"><div class="scroll"><button class="boss5${beaten ? ' won' : ''}" data-a="${a}" data-v="${v}"><i></i><img src="${picture(boss.id)}" alt=""><small>${D.bossFight(whose)}</small><b>${esc(boss.nick)}</b>${beaten ? `<span>${star(true)}${T.roster.beaten}</span>` : cost(pay.boss)}</button><p class="why">${say}</p>
      <h3 class="lbl">${D.goals}</h3><ol class="rows goals5">${G.filter((g) => g.id !== 'boss').map(goal).join('')}</ol><h3 class="lbl">${D.list}</h3>${k > cur ? `<p class="why">${D.free}</p>` : ''}<ol class="rows">${d.fights.map(row).join('')}</ol></div></div></section>`);
    if (keep) this.root.querySelector('.division .scroll').scrollTop = keep;
  },

  // ---- the cups ---------------------------------------------------------------------------------------------------
  /** The eight cups: the board of one of them with who is in it, what it pays and what it teaches, and all of them under it. The way in is the one of the page of the career: from here a fight only where he is, otherwise the map that takes him there. */
  cups(id = '') {
    const c = this.c, s = c.s, C = T.cups, A = this.app.atlas, p = CUPS.find((x) => x.id === id) || CUPS.find((x) => x.id === cupNow(s)), won = stopWon(s, p), open = stopOpen(s, p), step = A.step(p), of = p.field.length, half = step > 0, b = card(p, step, levelOf(s, p)), list = this.root.querySelector('.cups .scroll')?.scrollTop, less = won ? 0.25 : 1, lore = taught(p.id), low = CUPS.indexOf(p) > 1; // low: the list rolls down to it, the line above goes out of sight, and its row says by itself what it teaches
    const row = (x) => { const w = stopWon(s, x), o = stopOpen(s, x), h = A.step(x) > 0; return `<li><button class="rw${x === p ? ' on' : o || w ? '' : ' lock'}" data-a="cups" data-v="${x.id}" aria-pressed="${x === p}">${icon('cup')}<span class="grow"><b>${esc(x.name)}</b><small>${o || w ? `${esc(x.city)}${taught(x.id).length && (x !== p || low) ? `. ${(w ? C.taught : C.teaches)(taught(x.id).join(', '))}` : ''}` : esc(x === p ? x.city : A.need(x))}</small></span>${w ? star(true) : h ? `<em class="t">${T.map.half}</em>` : o ? '' : icon('lock')}</button></li>`; };
    const N = s.season.now, last = seasons(s) ? `<li><button class="rw" data-a="season">${icon('belt')}<span class="grow"><b>${C.season}</b><small>${N ? T.season.tile.on(s.season.won + 1, N.i + 1, ALL_OF) : s.season.won ? T.season.wonAll(s.season.won) : T.season.tile.none}</small></span></button></li>` : '';
    const go = !open ? `<p class="need">${icon('lock')}<span>${esc(A.need(p))}</span></p>` : baseOf(p) === s.at ? btn('fight', half ? T.map.resume(T.map.round(step, of)) : T.map.enter, 'red big wide', p.id) : btn('mapAt', T.menu.car.trip(p.city), 'red big wide', p.id);
    this.set(`<section class="screen pg rank cups" data-page="cups" style="--g:var(--${p.zone})">${head(C.title, 'career', `<span class="count"><b>${records(s).cups}/${CUPS.length}</b>${C.won}</span>`)}<div class="first live"><p><i class="nm">${esc(p.name)}</i><b>${T.pt(Math.round((purseOf(p) * less) / 10) * 10)}</b><small>${won ? C.less : `${esc(p.city)}, ${T.menu.rounds(b.rounds)}`}</small></p><div class="sight" aria-hidden="true"></div></div>
      <div class="desk">${A.bracket(p)}<div class="scroll"><p class="why">${half ? T.map.left(Math.round(s.cup.hp * 100)) : won ? C.again : C.say}${lore.length ? ` <b>${(won ? C.taught : C.teaches)(lore.join(', '))}</b>` : ''}</p><h3 class="lbl">${C.all}</h3><ol class="rows">${CUPS.map(row).join('')}${last}</ol></div>${go}</div></section>`);
    const box = this.root.querySelector('.cups .scroll'), on = this.root.querySelector('.cups .rw.on'); if (box) box.scrollTop = list ?? (on && low ? whole(box, on) : 0);
  },

  // ---- what he owns -----------------------------------------------------------------------------------------------
  /** Everything he has to wear, by place, the rarest first. at: one of TABS, or '' for all; sel: the piece tried on, with what would change; back: the page it was opened from. */
  mybag(at = '', sel = '', back = 'me') {
    const c = this.c, s = c.s, I = T.bag, L = T.locker, mine = GEAR.filter((g) => s.own.includes(g.id)), slots = at ? TABS[at] : SLOTS, was = this.root.querySelector('.bag5'), box0 = was && was.dataset.tab === at ? was.querySelector('.scroll').scrollTop : 0, chips0 = was?.querySelector('.chips')?.scrollLeft || 0;
    const chip = (k, l) => `<button data-a="bag" data-v="${k || 'all'}" class="${k === at ? 'on' : ''}" aria-pressed="${k === at}">${l}</button>`, row = (g) => pieceRow(g, { a: 'fit', on: g.id === sel, state: s.gear[g.slot] === g.id ? `<em class="t">${I.on}</em>` : '' });
    const list = slots.map((k) => `<h3 class="lbl">${L.one[k]}</h3>${mine.filter((g) => g.slot === k).sort((a, b) => RARE.indexOf(a.rarity) - RARE.indexOf(b.rarity)).map(row).join('')}`).join(''), g = item(sel), sum = boons(c.perks(), ECO.caps); let foot = '';
    if (g) {
      const worn = s.gear[g.slot] === sel, then = worn ? null : trade(c.perks(), c.perks({ ...s.gear, [g.slot]: sel }));
      foot = `<div class="sheet7"><p><b>${esc(g.name)}</b>${rare(g)}<small>${L.one[g.slot]}</small></p><div class="trade">${worn ? boons(g.perks) : then || `<i>${I.same}</i>`}</div><div class="row">${worn ? (BASE[g.slot] === sel ? '' : btn('bare', I.off, 'red grow', g.slot)) : btn('wear', I.wear, 'red grow', sel)}${btn('slot', I.shop, worn && BASE[g.slot] === sel ? 'ghost grow' : 'ghost', tabOf(g.slot))}</div></div>`;
    }
    this.set(`<section class="screen pg train bag5" data-page="bag" data-at="mybag" data-tab="${at}">${head(I.title, back, `<span class="count"><b>${mine.length}</b>${I.n(mine.length).replace(/^\d+ /, '')}</span>`)}<div class="air sight" aria-hidden="true"></div><div class="boons over" role="group" aria-label="${I.sum}">${sum || `<span class="boon none">${I.none}</span>`}</div>
      <div class="desk"><div class="chips">${chip('', I.all)}${Object.keys(TABS).map((k) => chip(k, L[k])).join('')}</div><div class="scroll">${list}</div>${foot}</div></section>`);
    const box = this.root.querySelector('.bag5 .scroll'), on = this.root.querySelector('.bag5 .rw.on'), chips = this.root.querySelector('.bag5 .chips'); edges5(chips); if (chips) { const o = chips.querySelector('.on'); chips.scrollLeft = was ? chips0 : 0; if (o) { const l = o.offsetLeft - chips.offsetLeft; if (l < chips.scrollLeft || l + o.clientWidth > chips.scrollLeft + chips.clientWidth) chips.scrollLeft = l - chips.clientWidth / 2 + o.clientWidth / 2; } }
    if (box) { box.scrollTop = box0; if (on) { const t = topIn(box, on); if (t < box.scrollTop || t + on.clientHeight > box.scrollTop + box.clientHeight) box.scrollTop = whole(box, on); } }
  },
};
