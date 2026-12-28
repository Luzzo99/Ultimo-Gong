// The pages of the career, drawn without a browser: they have to come out whatever the save says, and every word they ask for has to exist. Run: node --test tests/pages.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { T } from '../web/src/text.js';
import { BASE, Career, GEAR, SETS, TABS, tabOf } from '../web/src/career.js';
import { division, DIVISIONS, goals, GOALS } from '../web/src/divisions.js';
import { ECO } from '../web/src/economy.js';
import { STOPS } from '../web/src/world.js';
import { FOES } from '../web/src/roster.js';
import { costOf, FINISH, FINISHERS, LEARNED, MOVES, waysTo } from '../web/src/specials.js';

const { MoneyPages, SHELVES, shelfOf, wareName } = await import('../web/src/pages-money.js'), { does } = await import('../web/src/bits.js');
const { Atlas } = await import('../web/src/atlas.js'), { lines, Pages } = await import('../web/src/pages.js'), { CareerPages, cupNow, goalName, nextFor } = await import('../web/src/pages-career.js'), { Ui } = await import('../web/src/ui.js'), { PAGES } = await import('../web/src/director.js'), { CareerApp } = await import('../web/src/app-career.js'), { RingApp } = await import('../web/src/app-ring.js');
const SRC = new URL('../web/src/', import.meta.url), home = FOES.map((f) => f.id);
const career = (extra = {}) => { const m = { v: { v: 2, id: 'p_nino', name: 'Nino Ferraro', beaten: home, belt: true, fights: 12, ...extra }, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); }, keep() {} }; return new Career(m); };
const app = (c) => { const a = { career: c, opt: {}, busy: () => false, home: {}, host: { strip: () => '' } }; a.atlas = new Atlas(a); return a; };
/** The careers that every page has to stand: just begun, six wins at home, everything won with a season going on, one of before with no trace of the prizes, and one full of rubbish. */
const LIVES = () => {
  const all = STOPS.filter((x) => x.kind !== 'gym' && !['it-bout', 'it-title'].includes(x.id)).map((x) => x.id), done = career({ won: all, at: 'asia', act: 2, crowned: true }); done.newSeason(5);
  return { new: career({ beaten: [], belt: false, fights: 0, name: 'Bo' }), six: career({ beaten: home.slice(0, 6), belt: false, rec: { w: 6, l: 2, d: 0, ko: 3 }, purse: 900 }), half: career({ beaten: home.slice(0, 7), belt: false, at: 'italia', cup: { id: 'it-cup', step: 1, hp: 0.6 } }), done,
    old: career({ paid: undefined, eco: undefined, gems: undefined, name: 'Massimiliano Bonaventura', own: GEAR.map((g) => g.id) }), rubbish: career({ paid: [3, 'x', null], gear: { gloves: 'nobody', socks: 7 }, own: ['nobody', 'g_oro', null], beaten: ['x', ...home.slice(0, 3)], won: ['zz'], cup: { id: 'nowhere', step: 9 }, deck: 5, rec: 'x', name: '<b>Zz & Bo</b>' }) };
};
/** One of the pages of a class of the interface, drawn on nothing. */
const draw = (name, c, ...args) => { let html = ''; const o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: { ...app(c), listAt: 0 }, set: (h) => { html = h; } }); Object.defineProperty(o, 'c', { value: c }); o[name](...args); return html; };
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/** What is wrong with a page whatever it is about: a word that is not there, a tag left open, a button with nothing to say. */
const sound = (html, what) => {
  assert.ok(html.length > 200, what); { const bad = html.match(/.{40}(undefined|NaN|\[object|\bnull\b|Infinity).{20}/s); assert.equal(bad && bad[0], null, what); } for (const t of ['button', 'section', 'li', 'ol', 'div', 'span', 'p', 'b', 'small']) assert.equal((html.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (html.match(new RegExp(`</${t}>`, 'g')) || []).length, `${what}: <${t}>`);
  for (const [b] of html.matchAll(/<button.*?<\/button>/gs)) assert.ok(/aria-label="[^"]+"/.test(b) || plain(b).trim(), `${what}: a button without a word: ${b.slice(0, 90)}`);
};
/** Every action that the game knows, read from its text. */
const ACTIONS = (() => { const el = { closest: () => null, dataset: {} }, a = { career: career(), ui: {} }, main = fs.readFileSync(new URL('main.js', SRC), 'utf8'), body = main.slice(main.indexOf('const go = {'), main.indexOf('}[a] || this.doRing')); return new Set([...[...body.matchAll(/(?:^|[{,;}\s])(\w+): (?:async )?\(/g)].map((m) => m[1]), ...Object.keys(RingApp.doRing.call(a, '', el)), ...Object.keys(CareerApp.doCareer.call(a, '', el))]); })();
const page = (name, c, ...args) => { let html = ''; const root = { querySelector: () => null, querySelectorAll: () => [] }; Pages[name].call({ ...Pages, c, app: app(c), root, set: (h) => { html = h; } }, ...args); return html; };

test('a cup or a chain left halfway: the page of the career and the one of the stop say where to start again', () => {
  let n = 0, told = 0; for (const p of STOPS.filter((x) => x.field?.length > 1)) for (let step = 1; step < p.field.length; step++) {
    const c = career({ won: STOPS.filter((x) => x !== p && x.zone !== 'mondo').map((x) => x.id), at: p.zone, cup: { id: p.id, step } }); assert.equal(c.s.cup?.id, p.id, `${p.id} ${step}`); n++;
    const at = T.map.round(step, p.field.length), a = app(c).atlas; assert.match(a.actions(p) + a.page(p), new RegExp(`Riprendi: ${at}`), `${p.id} ${step}`); assert.match(page('career', c), /class="screen pg career"/, `${p.id} ${step}`);
    if (p.kind !== 'dare') { assert.match(page('career', c), /Riprendi: /, p.id); told++; } // (a dare is never the next fight of the career)
  }
  assert.ok(n > 8 && told > 6, `${n} of them, ${told} on the page of the career`);
});
/** A career in the last division, where everything that can be sold is on sale: nothing of the shop is his, nothing in his pocket. */
const rich = (extra = {}) => { const c = LIVES().done; Object.assign(c.s, { own: c.s.own.filter((id) => !ECO.gear[id]), purse: 0, gems: 0, ...extra }); for (const k in c.s.gear) if (!c.s.own.includes(c.s.gear[k])) c.bare(k); return c; };
const SALE = [...Object.keys(ECO.gear), ...Object.keys(ECO.moves), ...Object.keys(ECO.packs)], shelf = (c, id) => { const k = shelfOf(id); return k === 'gear' ? draw('locker', c, tabOf(GEAR.find((g) => g.id === id).slot), id) : k === 'bank' ? draw('bankShelf', c) : draw(`${k}Shelf`, c, id); }, till = (h) => [...h.matchAll(/<button[^>]*data-a="buy" data-v="([^"]+)"[^>]*>(.*?)<\/button>/gs)].map((m) => [m[1], plain(m[2]), m[2]]);
test('the shop: whatever is on sale, the number on the button is what is paid, in either money, and with that sum in the pocket it can be bought', () => {
  let n = 0, both = 0; const late = []; for (const id of SALE) for (const offer of ECO.offer.of.includes(id) ? [id, ''] : ['']) {
    const by0 = [rich, () => career({ beaten: home.slice(0, 7), belt: false }), () => LIVES().new].find((f) => { const c = f(), p = c.price(id); return p && p.div <= division(c.s); }); if (!by0) { late.push(id); continue; } const fresh = () => { const c = by0(); Object.assign(c.s, { purse: 0, gems: 0 }); c.s.eco.offer = offer; return c; }, p = fresh().price(id); n++; if (p.coins && p.gems) both++; assert.equal(!!p.full, !!p.cut, id); // (a finished career has been taught every technique but the two that are only sold: the others are tried on the ones that still lack them)
    for (const by of ['coins', 'gems'].filter((k) => p[k])) {
      const c = fresh(), key = by === 'gems' ? 'gems' : 'purse', v = by === 'gems' ? `${id}:gems` : id; c.s[key] = p[by] - 1; let h = shelf(c, id); assert.deepEqual(till(h), [], `${v}: one short, nothing to press`); assert.match(h, by === 'gems' ? /Ti manca 1\sgemma/ : /Ti manca 1\sMoneta/, v);
      c.s[key] = p[by]; h = shelf(c, id); const b = till(h); assert.deepEqual(b.map((x) => x[0]), [v]); assert.ok(b[0][1].includes(plain((by === 'gems' ? T.gm : T.pt)(p[by]))), `${v}: ${b[0][1]}`); assert.equal(b[0][2].includes('<s>'), !!p.full, v); if (offer) assert.ok(h.includes('Offerta della settimana'), v); assert.ok(c.buy(id, by), v); assert.equal(c.s[key], 0, `${v}: that, and not one more`); assert.deepEqual(till(shelf(c, id)), [], `${v}: his`);
    }
  } assert.ok(n > 60 && both > 20, `${n} things, ${both} in both`); assert.ok(late.every((id) => ECO.moves[id] || id === 'p_scuola' || id === 'p_maestri'), `${late}`); for (const id of SALE) assert.ok(wareName(id).length > 2, id);
});
test('the shop: every thing of every shelf is on its shelf, with its rarity, what it does and its price or the reason why not', () => {
  const c = rich(), young = LIVES().new, put = SALE.filter((id) => shelfOf(id) === 'gear'), seen = Object.entries(TABS).map(([t, l]) => draw('locker', c, t, BASE[l[0]])).join('');
  assert.deepEqual([...new Set([...seen.matchAll(/data-a="try" data-v="(\w+)"/g)].map((m) => m[1]))].filter((id) => put.includes(id)).sort(), [...put].sort(), 'the five sets and what costs gems too'); for (const g of GEAR) assert.ok(seen.includes(`>${g.name.replace(/&/g, '&amp;')}<`), g.id);
  for (const k of ['moves', 'packs']) { const h = draw(`${k}Shelf`, c, Object.keys(ECO[k])[0]); assert.deepEqual([...h.matchAll(/class="rw[^>]*data-v="(\w+)"/g)].map((m) => m[1]).sort(), Object.keys(ECO[k]).sort()); }
  for (const id of SALE) { const p = young.price(id), h = shelf(young, id); if (!p) continue; if (p.div) { assert.deepEqual(till(h), [], id); assert.ok(h.includes(T.money.shop.div(p.div + 1)) && h.includes(`data-a="division" data-v="${p.div}"`), `${id}: from which division`); } else assert.ok(!h.includes('data-a="division"'), id); }
  for (const id of ['g_bora', 'g_ottone', 'k_sale']) { const h = shelf(c, id), g = GEAR.find((x) => x.id === id); assert.ok(h.includes(T.rarity[g.rarity])); for (const k in g.perks) assert.ok(h.includes(T.does[k]), `${id} ${k}`); if (!Object.keys(g.perks).length) assert.ok(h.includes(T.locker.noPerk) && !does(g)); }
  for (const g of GEAR) for (const k in g.perks) assert.ok(T.does[k]?.length > 10 && does(g).includes(T.perks[k]), k); const was = ECO.off; ECO.off = ['g_notte', 'carillon', 'p_ottone', 'session']; try { for (const id of ECO.off) { c.s.purse = 1e6; const h = shelf(c, id); assert.deepEqual(till(h), [], id); assert.match(h, /Per ora non si vende/, id); } } finally { ECO.off = was; }
});
test('the shop says what would change before it changes, and takes off what is worn', () => {
  const c = rich({ purse: 1e6 }); let h = shelf(c, 'g_bora'); const P = GEAR.find((g) => g.id === 'g_bora').perks; for (const k in P) assert.ok(h.includes(`aria-label="${T.perks[k]}: da 0 a `), k); assert.ok(c.buy('g_bora')); h = shelf(c, 'g_bora'); assert.match(h, /data-a="bare" data-v="gloves"/); assert.doesNotMatch(draw('locker', c, 'gloves', 'g_bora', true), /data-a="bare"/, 'bought a moment ago: a second touch does not take it off'); assert.match(shelf(c, 'g_ottone'), /class="less"/);
  h = shelf(c, 'p_rintocco'); for (const id of ECO.packs.p_rintocco.of) assert.ok(h.includes(wareName(id)) && plain(h).includes(T.pt(c.price(id).coins).replace(/\sMonete/, '')), id); assert.equal((h.match(/class="(more|less)"/g) || []).length > 3, true); assert.ok(c.buy('t_rintocco')); h = shelf(c, 'p_rintocco'); assert.ok(h.includes(T.store.miss(2)) && h.includes(T.store.have) && h.includes(T.money.shop.rest)); assert.ok(c.buy('p_rintocco')); assert.ok(shelf(c, 'p_rintocco').includes(T.store.all)); assert.ok(SETS.rintocco.every((id) => c.s.own.includes(id)));
  const y = LIVES().six; h = shelf(y, 'stoccata'); assert.ok(h.includes(T.money.shop.known) || h.includes('Si impara anche gratis')); h = shelf(y, 'saracinesca'); assert.ok(h.includes(T.money.shop.only)); const n = LIVES().new; h = shelf(n, 'maroso'); assert.match(h, /Si impara anche gratis: vincendo/); assert.match(h, /aria-label="Danno: da [\d,]+ a 10,5"/, 'against the one that answers there now'); assert.match(shelf(n, 'stoccata'), new RegExp(T.store.empty));
});
test('the page of the moves says for how much the shop teaches each one; a move that he knows, or that is not to be had, says nothing of it', () => {
  const n = LIVES().new, h = draw('combos', n); for (const id of Object.keys(ECO.moves).filter((k) => MOVES[k])) { const li = plain(h.split('<li').find((x) => x.includes(`<b>${T.moves[id].name}</b>`))); assert.ok(li.includes(`in negozio, per ${plain(T.pt(ECO.moves[id][0]))}`), `${id}: ${li}`); } const d = LIVES().done; assert.ok(!plain(draw('combos', d)).includes('in negozio, per')); const was = ECO.off; ECO.off = ['stoccata']; try { assert.equal(draw('combos', n).split('<li').find((x) => x.includes(`<b>${T.moves.stoccata.name}</b>`)).includes('in negozio'), false); } finally { ECO.off = was; }
});
test('the line of the shop on the home page counts what can really be had, in either money, and never says that nothing is missing', () => {
  const c = rich(), only = (id, more) => { for (const g of GEAR) if (g.id !== id && ECO.gear[g.id] && !c.s.own.includes(g.id)) c.s.own.push(g.id); Object.assign(c.s, more); return lines(c).shop; }; const { coins } = c.price('g_oro'); assert.match(only('g_oro', { purse: coins - 1 }), /Ti manca 1\sMoneta/); assert.equal(only('g_oro', { purse: coins }), T.menu.say.shop(1)); c.s.own.push('g_oro'); assert.equal(lines(c).shop, T.menu.say.owned);
  c.s.own = c.s.own.filter((id) => id !== 'k_sale'); assert.equal(lines(c).shop, T.store.onlyGems, 'what is only for gems is not «0 Monete missing»'); c.s.gems = ECO.gear.k_sale[1]; assert.equal(lines(c).shop, T.menu.say.shop(1)); for (const [who, x] of Object.entries(LIVES())) assert.doesNotMatch(lines(x).shop, /mancano 0|Infinity|NaN/, who); const y = LIVES().new; y.s.own = [...y.s.own, ...GEAR.filter((g) => ECO.gear[g.id] && !g.div).map((g) => g.id)]; assert.equal(lines(y).shop, T.store.later);
});
test('the offer says until when only while it is true', () => {
  const c = rich(), day = 20815; c.today = () => day; c.tick({ doing: true }); c.s.eco.offer = 'g_notte'; let h = shelf(c, 'g_base'); assert.ok(h.includes(T.money.shop.offer) && h.includes('Notte fonda') && h.includes(T.money.shop.until)); c.today = () => day + 7; h = shelf(c, 'g_base'); assert.ok(h.includes(T.store.soon) && !h.includes(T.money.shop.until)); c.today = () => 0; h = shelf(c, 'g_base'); assert.ok(!h.includes(T.store.soon) && !h.includes(T.money.shop.until) && h.includes(T.money.shop.offer)); c.s.own.push('g_notte'); assert.ok(!shelf(c, 'g_base').includes(T.money.shop.offer)); assert.doesNotMatch(h, /\d+ ?(ore|h|min|giorni)\b/);
});
test('no money comes in without being said: what was already earned on the home page, what a fight brings on its page', () => {
  const m = { v: null, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); } }; m.v = { v: 2, id: 'p_nino', name: 'Nino', beaten: home, belt: true, at: 'usa', won: STOPS.filter((x) => ['italia', 'europa', 'messico', 'usa'].includes(x.zone) && x.id !== 'us-lasvegas').map((x) => x.id), fights: 12, purse: 100 };
  const c = new Career(m), got = c.arrears(); assert.ok(got.coins > 0 && got.list.length > 1); assert.equal(c.s.purse, 100 + got.coins); assert.deepEqual(got.moves, ['maroso'], 'the cup that was won before now teaches a technique');
  assert.equal(m.v.purse, c.s.purse, 'and it is saved'); assert.equal(c.arrears(), null, 'once'); assert.equal(new Career(m).arrears(), null, 'also after opening the game again');
  const say = T.division.found(T.pt(got.coins), got.gems ? T.gm(got.gems) : '', got.moves.map((id) => T.moves[id].name)); assert.ok(say.includes(T.pt(got.coins))); assert.ok(say.includes(T.moves.maroso.name)); assert.ok(page('hub', c, say).includes(say)); assert.equal(new Career({ read: () => null, write() {} }).arrears(), null, 'nothing for who has just arrived');
  const chips = (out) => CareerPages.earned.call({ ...CareerPages, c }, out).replace(/<svg.*?<\/svg>/g, ''); assert.equal(chips({ purse: 500 }), ''); assert.ok(chips({ gems: 5 }).includes(T.gm(5)));
  const two = chips({ goals: { list: [{ division: 'dilettanti', goal: 'half' }, { division: 'dilettanti', goal: 'boss' }], coins: 700, gems: 3 } }); assert.ok(two.includes(T.pt(700)) && two.includes(T.gm(3)) && two.includes('Dilettanti: ')); assert.equal((two.match(/<span/g) || []).length, 4);
  const four = chips({ goals: { list: ['half', 'dare', 'cup', 'boss'].map((goal) => ({ division: 'locale', goal })), coins: 700, gems: 0 } }); assert.ok(four.includes('4 obiettivi delle divisioni')); assert.equal((four.match(/<span/g) || []).length, 2);
  for (const d of DIVISIONS) for (const g of GOALS) { const w = goalName(c.s, d.id, g); assert.ok(typeof w === 'string' && w.length > 5 && !/undefined|\b1 (avversari|sfide|tornei)/.test(w), `${d.id} ${g}: ${w}`); } assert.equal(goalName(c.s, 'campioni', 'cup'), 'Vinci una stagione'); assert.equal(goals(c.s, DIVISIONS[4])[2].id, 'cup');
});
const NEWS = { me: [[]], division: [[], [0], [1], [2], [3], [4], [9]], cups: [[], ...STOPS.filter((x) => x.kind === 'cup').map((x) => [x.id]), ['nowhere']], mybag: [[], ['gloves'], ['acc'], ['', 'g_base'], ['gloves', 'g_oro', 'custom'], ['', 'k_none', 'me']], locker: [['gloves', 'g_base'], ['shorts', 't_bora'], ['acc', 'm_viola'], ['boots', 'b_corda'], ['socks', 'k_tre'], ['gloves', 'g_mondo']], movesShelf: [['stoccata'], ['girandola'], ['carillon'], ['']], packsShelf: [['p_ottone'], ['p_maestri'], ['']], bankShelf: [[], [true]], prizes: [[], [true]], career: [[]], hub: [[]], custom: [[]], train: [[]], life: [[0], [2]], rank: [[2]], season: [[]], combos: [[]] };
test('the pages of the career come out for every career, and each of their buttons does something', () => {
  const stops = new Set(STOPS.map((x) => x.id)); let n = 0, buttons = 0; assert.ok(ACTIONS.size > 100 && ACTIONS.has('mapAt') && ACTIONS.has('division'), `${ACTIONS.size}`);
  for (const [who, c] of Object.entries(LIVES())) for (const [name, calls] of Object.entries(NEWS)) for (const args of calls) {
    if (name === 'season' && !c.s.won.includes('mo-title')) continue; if (name === 'mybag' && args[1] && !c.s.own.includes(args[1])) continue;
    const what = `${who}: ${name}(${args})`, html = draw(name, c, ...args); sound(html, what); n++; assert.doesNotMatch(html, /<b>Zz/, what); assert.doesNotMatch(plain(html), /€|\u2014/, what); const at = html.match(/data-page="(\w+)"/)?.[1]; assert.ok(at === 'combos' || at in PAGES, `${what}: ${at} is not in PAGES`);
    for (const [, a, v] of html.matchAll(/data-a="([^"]*)"(?: data-v="([^"]*)")?/g)) { buttons++; assert.ok(ACTIONS.has(a), `${what}: nobody answers to ${a}`); if (a === 'mapAt') assert.ok(stops.has(v), `${what}: ${v} is not a stop`); if (a === 'cups' && v) assert.equal(STOPS.find((x) => x.id === v)?.kind, 'cup', what); if (a === 'foe') assert.ok(home.includes(v), what); if (a === 'fight') assert.ok(stops.has(v) || home.includes(v), what); }
    if (name !== 'hub') assert.match(html, /<div class="head"><button class="icon" data-a="\w+"[^>]*>/, `${what}: no way back`);
  }
  assert.ok(n > 120 && buttons > 2500, `${n} pages, ${buttons} buttons`);
});
test('to look at a page changes nothing in the career, however many times: no prize is paid twice, and nothing is worn', () => {
  for (const [who, c] of Object.entries(LIVES())) { const was = JSON.stringify(c.s); for (let k = 0; k < 2; k++) for (const [name, calls] of Object.entries(NEWS)) for (const args of calls) if (name !== 'season' || c.s.won.includes('mo-title')) draw(name, c, ...args); assert.equal(JSON.stringify(c.s), was, who); }
});
test('the page of a division: what is done, what it pays and where each goal leads are those of the career', () => {
  const L = LIVES(), nums = (c, i) => { const h = draw('division', c, i), got = goals(c.s, DIVISIONS[i]); return got.map((g) => `${g.n}/${g.of}${g.ok ? '*' : ''}`).join(' ') + (got.filter((g) => g.id !== 'boss').every((g) => h.includes(`<small>${g.n}/${g.of}`)) ? '' : ' NOT WRITTEN'); };
  assert.equal(nums(L.new, 0), '0/6 0/1 0/1 0/1 0/11'); assert.equal(nums(L.six, 0), '6/6* 0/1 0/1 1/1* 6/11'); assert.equal(division(L.six.s), 1); assert.match(draw('division', L.six), /data-at="locale"/, 'it opens where he is');
  for (const [who, c] of Object.entries(L)) DIVISIONS.forEach((d, i) => {
    const h = draw('division', c, i), p = plain(h); for (const g of goals(c.s, d)) { const [co, ge] = ECO.divisions[d.id][g.id], pays = T.money.both({ coins: co, gems: ge }); if (g.ok) assert.ok(h.includes(g.id === 'boss' ? T.roster.beaten : T.division.taken), `${who} ${d.id}`); else assert.ok(h.includes(`aria-label="${pays}"`), `${who} ${d.id} ${g.id}: ${pays}`); if (g.id !== 'boss') assert.ok(p.includes(goalName(c.s, d.id, g.id)), `${d.id} ${g.id}`); }
    assert.equal((h.match(/class="rw/g) || []).length, d.fights.length); assert.equal(p.includes(T.division.free), i > division(c.s), `${who} ${d.id}`); assert.equal((h.match(/ now"/g) || []).length, 1);
    for (const f of FOES) if (!c.s.beaten.includes(f.id) && f.id !== FOES[c.s.beaten.length]?.id && !Object.values(DIVISIONS).some((x) => x.boss === f.id)) assert.ok(!p.includes(f.nick), `${who}: ${f.nick} has not been met yet`);
  });
  const s = L.new.s; assert.equal(nextFor(s, DIVISIONS[0], 'half'), home[0]); assert.equal(nextFor(s, DIVISIONS[0], 'cup'), 'it-cup'); assert.equal(nextFor(s, DIVISIONS[1], 'boss'), 'santoro'); assert.equal(nextFor(L.done.s, DIVISIONS[3], 'all'), null);
  assert.match(draw('division', L.new, 4), new RegExp(T.division.need)); assert.match(draw('division', L.done, 4), /data-a="season"/, 'the cup of the last one is a season, once there are');
});
test('the page of the cups: the one left halfway first, a fight only where he is, a shut one says what opens it', () => {
  const L = LIVES(); assert.equal(cupNow(L.half.s), 'it-cup'); let h = draw('cups', L.half); assert.match(h, /data-a="fight" data-v="it-cup">Riprendi: finale/); assert.match(h, /Sali sul ring con il \d+% di vita/); assert.ok(h.includes('class="bracket"'));
  h = draw('cups', L.new); assert.equal(cupNow(L.new.s), 'it-cup'); assert.doesNotMatch(h, /data-a="(fight|mapAt|go)"/); assert.match(h, /class="need"/); h = draw('cups', L.done); assert.match(h, /7\/7/); assert.match(h, /data-a="season"/); assert.match(h, new RegExp(`data-a="mapAt" data-v="${cupNow(L.done.s)}"`)); assert.match(draw('cups', L.done, 'as-cup'), /data-a="fight" data-v="as-cup"/);
  for (const [who, c] of Object.entries(L)) for (const p of STOPS.filter((x) => x.kind === 'cup')) { h = draw('cups', c, p.id); assert.doesNotMatch(h, /data-a="go"/, `${who} ${p.id}: that one only flies from the globe`); const m = Object.keys(MOVES).filter((k) => MOVES[k].also === p.id); for (const k of m) assert.ok(h.includes(T.moves[k].name), `${p.id} ${k}`); }
  assert.match(draw('career', L.six), /data-a="cups"/); assert.ok(plain(draw('career', L.done)).includes('Vinti: 7 su 7'));
});
test('the career says its division, and the chapters are still in the book', () => {
  for (const [who, c] of Object.entries(LIVES())) { const h = draw('career', c), k = division(c.s), chap = h.match(/<button class="chap" data-a="division">.*?<\/button>/s)?.[0]; assert.ok(chap, who); assert.ok(chap.includes(T.division.names[DIVISIONS[k].id][0]) && chap.includes(T.division.at(k + 1)), who); assert.equal((chap.match(/<u/g) || []).length, 5); assert.equal((chap.match(/<u class="on"/g) || []).length, k + 1); assert.match(h, /data-a="life"/); assert.match(draw('hub', c), /<button class="strap" data-a="me"/); }
  const c = LIVES().six, A = app(c).atlas; assert.ok(plain(A.page(STOPS.find((p) => p.id === 'eu-cup'))[0]).includes('Circuito locale')); assert.ok(!A.page(STOPS.find((p) => p.kind === 'gym'))[0].includes(T.division.names.dilettanti[0]));
});
test('his own page: the numbers of the career, zeros and not dashes for who has just begun', () => {
  const L = LIVES(), h = draw('me', L.new), cells = [...h.matchAll(/<div><b>(.*?)<\/b>/g)].map((m) => plain(m[1]).replace(/ /g, '')); assert.equal(cells.length, 8); assert.deepEqual(cells.slice(0, 5), ['0', '0', '0', '0%', '0']); assert.ok(!h.includes('–'));
  assert.ok(plain(draw('me', L.six)).includes(plain(T.pt(900))) && plain(draw('me', L.six)).includes('50%')); assert.equal((draw('me', L.done).match(/data-a="bag" data-v="\w+"/g) || []).length, 7); assert.ok(draw('me', L.new).includes(T.me.none)); for (const a of ['custom', 'bag', 'combos', 'life']) assert.match(h, new RegExp(`data-a="${a}"`));
  const c = career({ own: ['g_notte', 't_velluto'], gear: { gloves: 'g_notte', shorts: 't_velluto', boots: 'b_base', socks: 'k_none', wraps: 'w_base', guard: 'm_base', band: 'a_none' } }), p = plain(draw('me', c)); assert.ok(p.includes('Potenza +5%') && p.includes('Vita +14'), p.slice(0, 900));
});
test('what he owns: every piece of his and no other, what would change before it changes, and it can be taken off', () => {
  for (const [who, c] of Object.entries(LIVES())) { const h = draw('mybag', c), ids = [...h.matchAll(/data-a="fit" data-v="(\w+)"/g)].map((m) => m[1]); assert.deepEqual([...ids].sort(), GEAR.filter((g) => c.s.own.includes(g.id)).map((g) => g.id).sort(), who); assert.equal((h.match(/<em class="t">Addosso/g) || []).length, 7, who); }
  const c = career({ own: ['g_notte', 'g_molo'], gear: { gloves: 'g_notte' } }), h = draw('mybag', c, 'gloves', 'g_molo'); assert.match(h, /aria-label="Potenza: da 5% a 0"/); assert.match(h, /aria-label="Guardia: da 0 a 8"/); assert.match(h, /aria-label="Precisione: da 0 a 1%"/); assert.match(h, /data-a="wear" data-v="g_molo"/); assert.ok(h.includes('r-raro') && h.includes('>Raro<'));
  assert.match(draw('mybag', c, 'gloves', 'g_notte'), /data-a="bare" data-v="gloves"/); assert.doesNotMatch(draw('mybag', c, 'boots', 'b_base'), /data-a="bare"/, 'under the plain ones there is nothing'); assert.ok(c.bare('gloves')); assert.equal(c.s.gear.gloves, 'g_base'); assert.match(draw('mybag', c), /Nessun bonus addosso/); assert.match(draw('mybag', c, '', 'm_rosso'), new RegExp(T.bag.same)); assert.match(draw('mybag', c, '', '', 'custom'), /<div class="head"><button class="icon" data-a="custom"/);
});
test('the special moves: their numbers are the ones of the rules, and every way to learn them is written', () => {
  const L = LIVES(), h = draw('combos', L.new); let n = 0; assert.match(h, /data-page="combos"/); assert.ok(h.includes('>Mosse speciali<'));
  for (const [id, M] of Object.entries(MOVES)) { const li = h.split('<li').find((x) => x.includes(`<b>${T.moves[id].name}</b>`)), dd = [...li.matchAll(/<dd>(.*?)<\/dd>/g)].map((m) => m[1]), B = M.blows || [M], sum = (k) => B.reduce((a, b) => a + b[k], 0); n++;
    assert.deepEqual(dd.map((x) => parseFloat(x.replace(',', '.'))), [Math.round(sum('dmg') * 10) / 10, Math.round(sum('st') * 10) / 10, costOf(id), B.at(-1).rec], id); for (const w of waysTo(M)) { const f = FOES.find((x) => x.id === w), p = STOPS.find((x) => x.id === w); assert.ok(plain(li).includes(f ? f.nick : p.name), `${id}: ${w}`); } if (waysTo(M).length > 1) assert.match(li, /Si impara .*, oppure (battendo|vincendo)/, id);
    for (const k of new Set(B.flatMap((b) => Object.keys(b.fx)))) assert.ok(li.includes(T.tech.fx[k]), `${id}: ${k}`); }
  assert.equal(n, 17); for (const id of LEARNED) assert.ok(h.includes(T.finishers[id].name)); assert.ok(FINISH.cost > 0 && FINISHERS.gong);
});
test('the page of a result: the goals, the new division, and nothing more than there is', () => {
  const f = FOES[2], base = { win: true, first: true, purse: 500, sessions: 1, zones: [], growth: null }, m = { name: 'Nino Ferraro', p: { stat: { landed: 9, dodged: 3, parried: 1, best: 4 }, downs: 1 }, f: { stat: { landed: 5, dodged: 2, best: 2 }, downs: 2 } }, r = { winner: 'p', how: 'KO', round: 2, time: 40, totals: null }, c = LIVES().six;
  const at = (o, mm = m) => { const h = draw('result', c, r, { ...base, ...o }, mm, f); sound(h, JSON.stringify(o)); return plain(h); }; let p = at({}); assert.ok(!p.includes('Entri') && !p.includes(T.result.rose)); p = at({ goals: { list: [{ division: 'dilettanti', goal: 'half' }], coins: 150, gems: 0 } }); assert.ok(p.includes('Dilettanti: Batti 6 avversari') && p.includes('+ 150'));
  p = at({ division: 'locale' }); assert.ok(p.includes(T.division.enter.locale)); p = at({ division: 'locale', chapter: 'promessa', goals: { list: ['half', 'dare', 'cup', 'boss'].map((goal) => ({ division: 'dilettanti', goal })), coins: 950, gems: 7 } }); assert.ok(p.indexOf(T.division.enter.locale) < p.indexOf('Nuovo capitolo')); assert.ok(p.includes('4 obiettivi'));
  p = at({}, { ...m, p: { ...m.p, rose: true } }); assert.ok(p.includes(T.result.rose), 'he stood up again'); assert.ok(c.s.paid.length >= 0);
});
// ---- the rewards, and what is paid by a touch --------------------------------------------------------------------------
/** A career on a day that has begun: day is any Monday. done: what has been counted today. */
const DAY = 20815, today = (done = {}, extra = {}) => { const c = career({ fights: 3, rec: { w: 2, l: 1, d: 0, ko: 1 }, ...extra }); c.today = () => DAY; c.tick({ doing: true }); Object.assign(c.s.eco.d.n, done); Object.assign(c.s.eco.w.n, done); return c; };
const rows = (h, a) => [...h.matchAll(new RegExp(`data-a="${a}" data-v="([^"]+)"`, 'g'))].map((m) => m[1]);
test('the rewards: each one of the wallet is on the page with its prize, what is ready can be taken, what is not says how far it is', () => {
  for (const done of [{}, { fights: 99, wins: 99, ko: 99, dodged: 999, parried: 99, combos: 99, landed: 999, train: 99, stars: 99 }, { fights: 1, dodged: 4, landed: 7 }]) {
    const c = today(done), h = draw('prizes', c), p = plain(h), all = c.claims(); assert.deepEqual(rows(h, 'claim').filter((x) => x !== 'all').sort(), all.filter((x) => x.ok).map((x) => x.id).sort()); assert.ok(all.some((x) => x.ok));
    for (const x of all) { assert.ok(p.includes(x.name), x.id); assert.ok(h.includes(`aria-label="${T.money.both(x).replace(' e ', ', ')}"`), `${x.id}: ${T.money.both(x)}`); if (!x.ok && !x.done && x.of > 1) assert.ok(p.includes(plain(T.prizes.of(x.n, x.of))), x.id); }
    assert.doesNotMatch(p, /\btra \d|scade|restano \d+ (ore|giorni)|\d\d:\d\d/i, 'nothing runs out while it is looked at'); assert.ok(h.includes('data-a="division"') && h.includes(T.money.page.week) && h.includes(T.money.page.feats)); assert.equal(rows(h, 'claim').includes('all'), all.filter((x) => x.ok).length > 2);
  }
  const c = today(), order = plain(draw('prizes', c)); const f = c.claims().filter((x) => x.kind === 'feat' && !x.ok && !x.done).sort((a, b) => b.n / b.of - a.n / a.of); let at = 0; for (const x of f) { const i = order.indexOf(` ${x.say}`, at); assert.ok(i > at, `${x.id}: the nearest first`); at = i; }
  c.claim('in'); let h = draw('prizes', c); assert.ok(!rows(h, 'claim').includes('in')); assert.ok(plain(h).includes('Accesso di oggi')); for (const x of c.claims().filter((y) => y.ok)) c.claim(x.id); h = draw('prizes', c); assert.deepEqual(rows(h, 'claim'), []); assert.match(h, /<details class="blk5" data-k="taken">/, 'the taken ones are closed'); assert.ok(h.includes(T.money.log.access));
});
test('the rewards: a day that has not begun, a clock that is wrong and a clock that has gone back say it, and nothing is there to be pressed for nothing', () => {
  const c = today(); c.today = () => DAY + 1; let h = draw('prizes', c), p = plain(h); assert.ok(p.includes(T.money.tasks.shut.play)); assert.doesNotMatch(p, /Oggi ne|Schiva|Metti a segno/); assert.ok(!rows(h, 'claim').includes('in') && !h.includes('data-a="trust"'));
  c.s.eco.did = 1; c.today = () => DAY + 200; h = draw('prizes', c); assert.ok(h.includes('data-a="trust"') && plain(h).includes(T.money.tasks.shut.date)); c.trust(); h = draw('prizes', c); assert.ok(!h.includes('data-a="trust"') && rows(h, 'claim').includes('in')); c.today = () => DAY; h = draw('prizes', c); assert.ok(plain(h).includes('tornano il 1')); assert.ok(!rows(h, 'claim').includes('in')); c.today = () => 0; assert.ok(plain(draw('prizes', c)).includes(T.money.page.clock));
});
test('without a network of advertisements no page has a button for a video, and none speaks of one', () => {
  const c = today({}, {}); c.s.eco.owed = { n: 500 }; for (const h of [draw('prizes', c), draw('bankShelf', c), draw('hub', c), draw('locker', c, 'gloves', 'g_base')]) { assert.doesNotMatch(h, /data-a="watch"/); assert.doesNotMatch(plain(h), /\bvideo\b/i); }
  assert.deepEqual(rows(draw('prizes', c, true), 'watch'), ['double', 'video']); assert.deepEqual(rows(draw('bankShelf', c, true), 'watch'), ['double', 'video']); assert.ok(plain(draw('prizes', c, true)).includes(T.money.page.left(ECO.video.day))); c.s.eco.clips = ECO.video.day; c.s.eco.owed = null; assert.deepEqual(rows(draw('prizes', c, true), 'watch'), [], 'three a day, and one for each fight');
});
test('the shelf of the money: where both come from, a session more, and what was bought online only where something waits there', () => {
  const c = today({}, { sessions: 3, purse: 5000 }), h = draw('bankShelf', c), p = plain(h); assert.ok(p.includes(T.money.what.coins) && p.includes(T.store.gems) && h.includes('data-a="prizes"')); assert.deepEqual(rows(h, 'buy'), ['session']); assert.doesNotMatch(p, /€|soldi veri|Coins|portare qui|Porta in carriera|Vetrina/);
  c.s.sessions = 12; assert.ok(plain(draw('bankShelf', c)).includes(T.store.sessions)); c.s.sessions = 3; c.s.eco.sold = ECO.session.day; assert.ok(plain(draw('bankShelf', c)).includes(T.money.shop.full)); c.today = () => DAY + 1; assert.ok(plain(draw('bankShelf', c)).includes(T.money.tasks.shut.play), 'yesterday’s two are not today’s'); assert.deepEqual(rows(draw('bankShelf', c), 'buy'), []);
  let html = ''; const o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: { ...app(c), accounts: true }, set: (x) => { html = x; } }); Object.defineProperty(o, 'c', { value: c }); o.bankShelf(); assert.match(html, /data-a="market"/); assert.doesNotMatch(plain(html), /€|soldi veri|portare qui/); for (const f of ['pages.js', 'pages-career.js', 'app-career.js', 'ui.js']) { const t = fs.readFileSync(new URL(f, SRC), 'utf8'); assert.doesNotMatch(t, /T\.money\.carry/, f); }
  const bank = (accounts, bought) => { html = ''; o.app = { ...app(c), accounts, acc: { state: { bought } } }; o.bankShelf(); sound(html, 'bankShelf'); return html; }, all = { coins: 5000, gems: 120 }; c.store.spare = () => c.store.v; assert.deepEqual(rows(bank(true, all), 'bring'), ['coins', 'gems']); assert.match(plain(html), /Hai comprato 5\.000.Monete e 120.gemme/); assert.deepEqual(rows(bank(true, { coins: 0, gems: 120 }), 'bring'), ['gems']);
  for (const h of [bank(true, { coins: 0, gems: 0 }), bank(true), bank(false, all)]) { assert.deepEqual(rows(h, 'bring'), []); assert.doesNotMatch(plain(h), /Da portare|Hai comprato/); } assert.doesNotMatch(plain(bank(false, all)), /Coins|Vetrina|profilo online/, 'with the online parts off, or shut, not a word of them');
});
/** The game around the pages, as far as the actions of the career need it. film: what the network has to show, or null. */
const game = (c, film = null) => {
  const log = [], ui = { root: { querySelector: (q) => (ui.at === q || (q === '.gain' && ui.at === '.film7') ? { remove() { log.push('gone'); }, insertAdjacentHTML: (_, h) => log.push(plain(h).trim()) } : null) }, at: '', confirm: (...a) => log.push(['ask', ...a]) }; for (const k of ['locker', 'movesShelf', 'packsShelf', 'bankShelf', 'prizes']) ui[k] = (...a) => log.push([k, ...a]);
  const A = { ...CareerApp, career: c, ui, log, mode: 'menu', out: null, asks: 0, seat() {}, buzz() {}, sound: { play: (k) => log.push(k) }, toast: (t) => log.push(['toast', t]), ads: { pending: true, offer: async () => { A.asks++; return film; } } }; A.press = (a, v, page = 'shop') => A.doCareer(v, { closest: () => ({ dataset: { page } }) })[a](); A.later = () => { A.paidAt = 0; }; return A;
};
test('a reward that has been taken stays in its row, without a button, until the page is opened again: nothing moves up under the finger', () => {
  const c = today({ wins: 1, kos: 5 }, { rec: { w: 10, l: 0, d: 0, ko: 5 } }); let html = '', up = false; const box = { querySelector: () => null, querySelectorAll: () => [] }, o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: (q) => (up && q === '.prizes' ? box : null), querySelectorAll: () => [] }, app: { ...app(c), listAt: 0 }, set: (h) => { html = h; } }); Object.defineProperty(o, 'c', { value: c });
  const block = () => html.slice(html.indexOf(`>${T.prizes.ready}<`)).match(/<ol class="rows">(.*?)<\/ol>/s)[1], names = () => [...block().matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
  o.prizes(); up = true; const was = names(), l = c.claims().filter((x) => x.ok); assert.ok(l.length > 2); c.claim(l[0].id); o.prizes(); sound(html, 'one taken'); assert.deepEqual(names(), was, 'the same rows in the same places'); assert.ok(!rows(html, 'claim').includes(l[0].id)); assert.ok(plain(block()).includes(T.prizes.taken)); assert.equal((html.match(new RegExp(`<b>${was[0]}</b>`, 'g')) || []).length, 1, 'said once');
  const every = () => html.indexOf('data-a="claim" data-v="all"'); assert.ok(every() > 0 && every() < html.indexOf('take5'), '«Prendi tutto» is above the rows, however many they are'); c.claim(l[1].id); c.claim(l[2].id); if (l.length > 3) { o.prizes(); assert.ok(every() > 0, 'and does not go away while something is left'); }
  for (const x of l) c.claim(x.id); o.prizes(); sound(html, 'all taken'); assert.deepEqual(names(), was); assert.deepEqual(rows(html, 'claim'), []); up = false; o.prizes(); assert.ok(!html.includes(`>${T.prizes.ready}<`), 'opened again, there is nothing to take'); assert.ok(plain(html).includes(was[0].replace(/<[^>]+>/g, '')));
});
test('no page writes over a method of the interface: what one page leaves behind, the next one would trip on', () => {
  for (const [who, c] of Object.entries(LIVES())) {
    let up = false; const box = { dataset: {}, querySelector: () => null, querySelectorAll: () => [] }, o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: (q) => (up && q === '.prizes' ? box : null), querySelectorAll: () => [] }, app: { ...app(c), listAt: 0 }, set() {} }); Object.defineProperty(o, 'c', { value: c }); const own = new Set(['set', ...Object.keys(o)]);
    for (const [name, l] of [...Object.entries(NEWS), ['prizes', [[], []]]]) for (const args of l) { if ((name === 'season' && !c.s.won.includes('mo-title')) || (name === 'mybag' && args[1] && !c.s.own.includes(args[1]))) continue; o[name](...args); up = name === 'prizes'; }
    for (const k of Object.keys(o)) if (!own.has(k)) assert.notEqual(typeof Ui.prototype[k], 'function', `${who}: ${k}`);
  }
});
test('on a slow phone the second touch comes after the page has been drawn again: it takes nothing that has come under the finger since', () => {
  const real = Date.now, frames = [], raf = globalThis.requestAnimationFrame; let t = real(); Date.now = performance.now = () => t; globalThis.requestAnimationFrame = (f) => frames.push(f); const paint = (ms) => { t += ms; for (const f of frames.splice(0)) f(t); };
  try {
    let c = today({ wins: 1, kos: 5 }, { rec: { w: 6, l: 0, d: 0, ko: 5 } }), A = game(c); const ready = () => c.claims().filter((x) => x.ok).map((x) => x.id), l = ready(); assert.ok(l.length > 1, l.join());
    A.press('claim', l[0], 'prizes'); paint(700); paint(700); t += 100; A.press('claim', l[1], 'prizes'); assert.deepEqual(ready(), l.slice(1), 'only the one that he touched'); t += 500; A.press('claim', l[1], 'prizes'); assert.deepEqual(ready(), l.slice(2), 'and the next one when he wants it');
    c = today({}, { purse: 5000, sessions: 3 }); A = game(c); A.press('buy', 'session'); paint(700); paint(700); t += 100; A.press('buy', 'session'); assert.equal(c.s.sessions, 4, 'one purchase');
  } finally { Date.now = real; delete performance.now; globalThis.requestAnimationFrame = raf; }
});
test('two quick touches pay once, on every button that pays; a moment later the second one is another purchase', () => {
  const c = today({}, { purse: 5000, sessions: 3 }), A = game(c); A.press('buy', 'g_molo'); A.press('buy', 'g_molo'); A.press('bare', 'gloves'); assert.equal(c.s.purse, 5000 - ECO.gear.g_molo[0]); assert.equal(c.s.gear.gloves, 'g_molo', 'and it is still on him'); assert.equal(A.log.filter((x) => x === 'coins').length, 1); assert.ok(A.log.some((x) => x[1] === T.money.shop.got('Banchina')));
  A.later(); const was = c.s.purse; A.press('buy', 'session'); A.press('buy', 'session'); assert.equal(c.s.purse, was - ECO.session.coins); assert.equal(c.s.sessions, 4); A.later(); A.press('buy', 'session'); assert.equal(c.s.sessions, 5); A.later(); A.press('buy', 'session'); assert.equal(c.s.sessions, 5, 'two a day'); A.later(); const p = c.s.purse; A.press('buy', 'nothing'); assert.equal(c.s.purse, p);
});
test('gems and packs are asked about first, with the price; no takes nothing, and a price that has moved meanwhile is not paid', () => {
  const c = today({}, { purse: 90000, gems: 500 }), A = game(c), last = () => A.log.at(-1); A.press('buy', 'k_sale:gems'); assert.deepEqual([last()[0], last()[3], last()[5]], ['ask', 'buyYes', 'buyNo']); assert.ok(last()[1].includes(T.gm(ECO.gear.k_sale[1])) && last()[1].includes('sale') === c.s.own.includes('x') || last()[1].includes(wareName('k_sale'))); assert.equal(c.s.gems, 500);
  A.press('buyNo'); assert.equal(last()[0], 'locker'); A.press('buyYes'); assert.equal(c.s.gems, 500, 'no was no'); A.press('buy', 'k_sale:gems'); A.press('buyYes'); assert.equal(c.s.gems, 500, 'a yes that comes with the question is the second of two quick touches: nobody has read it'); A.askAt = 0; A.press('buyYes'); A.press('buyYes'); assert.equal(c.s.gems, 500 - ECO.gear.k_sale[1]); assert.ok(c.s.own.includes('k_sale')); A.later();
  A.press('buy', 'p_ottone'); assert.equal(last()[0], 'ask'); assert.ok(last()[1].includes(T.pt(c.price('p_ottone').coins))); assert.ok(last()[6].includes('Banda d’ottone')); c.s.own.push('g_ottone'); const p = c.s.purse; A.askAt = 0; A.press('buyYes'); assert.equal(c.s.purse, p, 'the sum is another one now'); assert.ok(A.log.some((x) => x[1] === T.store.moved)); A.press('buy', 'p_ottone'); const n = c.price('p_ottone').coins; A.askAt = 0; A.press('buyYes'); assert.equal(c.s.purse, p - n); assert.ok(c.s.own.includes('b_ottone'));
  A.later(); c.s.gems = 0; A.press('buy', 'k_brace:gems'); assert.equal(last()[0], 'locker', 'what cannot be paid is not asked about');
});
test('back from the page of the moves to the shelf he was on; and a page that he has left is not drawn again by a video that comes late', async () => {
  const c = today({}, { purse: 9000 }), tick = () => new Promise((r) => setTimeout(r, 5)); let A = game(c); A.press('try', 'maroso'); A.press('shop', '', 'combos'); assert.deepEqual(A.log.at(-1).slice(0, 2), ['movesShelf', 'maroso']); A.press('shop', '', 'home'); assert.equal(A.log.at(-1)[0], 'locker', 'from the menu it opens on the gear');
  A = game(c, async () => true); A.press('shelf', 'bank'); assert.deepEqual(A.log.at(-1), ['bankShelf', false]); A.press('shelf', 'moves'); await tick(); assert.equal(A.log.filter((x) => x[0] === 'bankShelf').length, 1); assert.equal(A.log.at(-1)[0], 'movesShelf'); assert.equal(typeof A.film, 'function', 'kept for the next time'); A.press('shelf', 'bank'); assert.deepEqual(A.log.at(-1), ['bankShelf', true]);
});
test('a reward is taken once, all of them too, and it is said how much', () => {
  const c = today({ fights: 9, wins: 9, ko: 9 }), A = game(c), sum = (l) => l.reduce((a, x) => [a[0] + x.coins, a[1] + x.gems], [0, 0]); let w = [c.s.purse, c.s.gems]; const x = c.claims().find((y) => y.id === 'in'); A.press('claim', 'in', 'prizes'); A.press('claim', 'in', 'prizes'); assert.deepEqual([c.s.purse - w[0], c.s.gems - w[1]], [x.coins, x.gems]); assert.ok(A.log.some((y) => y[1] === T.money.page.got(x)));
  A.later(); A.press('claim', 'in', 'prizes'); assert.deepEqual([c.s.purse - w[0], c.s.gems - w[1]], [x.coins, x.gems]); w = [c.s.purse, c.s.gems]; const rest = sum(c.claims().filter((y) => y.ok)); assert.ok(rest[0] > 0); A.press('claim', 'all', 'prizes'); A.later(); A.press('claim', 'all', 'prizes'); assert.deepEqual([c.s.purse - w[0], c.s.gems - w[1]], rest); assert.equal(c.claims().filter((y) => y.ok).length, 0);
});
test('the prize of a fight once more: only for a video watched to the end, once, and never for one that is not ready', async () => {
  const won = () => { const c = today({}, { purse: 0 }); c.s.eco.owed = { n: 700 }; return c; }, tick = () => new Promise((r) => setTimeout(r, 5));
  for (const [seen, gets] of [[true, 700], [false, 0], [null, 0]]) { const c = won(), A = game(c, async () => seen); A.out = { win: true, purse: 700, double: { coins: 700 } }; A.ui.at = '.film7'; A.twice({ winner: 'p' }); await tick(); assert.equal(typeof A.film, 'function'); await Promise.all([A.press('watch', 'double', 'x'), A.press('watch', 'double', 'x')]); assert.equal(c.s.purse, gets, `${seen}`); assert.equal(A.ads.pending, !gets, 'no advertisement after a video'); assert.equal(!!A.out.double, !gets); if (gets) assert.ok(A.log.includes(plain(`+ ${T.pt(700)}`)) && A.log.includes('gone')); }
  const lost = game(won(), async () => true); lost.twice({ winner: 'f' }); lost.card = { free: true }; lost.twice({ winner: 'p' }); lost.card = null; lost.friend = { active: true }; lost.twice({ winner: 'p' }); await tick(); assert.equal(lost.asks, 0, 'a fight without a purse asks for nothing');
  const none = game(won(), null); none.twice({ winner: 'p' }); await tick(); assert.equal(none.film, null); await none.press('watch', 'double', 'x'); assert.equal(none.career.s.purse, 0);
  const c = won(), A = game(c, async () => true); A.ui.at = '.prizes'; A.rewards(); assert.deepEqual(A.log.filter((x) => x[0] === 'prizes'), [['prizes', false, 'hub']], 'at once, without'); await tick(); assert.deepEqual(A.log.filter((x) => x[0] === 'prizes'), [['prizes', false, 'hub'], ['prizes', true, 'hub']]); await A.press('watch', 'video', 'prizes'); assert.equal(c.s.gems, ECO.video.gems); assert.equal(c.s.eco.clips, 1); await tick(); for (let k = 0; k < 5; k++) { await A.press('watch', 'video', 'prizes'); await tick(); } assert.equal(c.s.gems, ECO.video.gems * ECO.video.day, 'so many a day');
});
test('the page of a result: a video only for a purse that can be doubled and when there is one; and what has become ready meanwhile', () => {
  const f = FOES[2], base = { win: true, first: true, purse: 500, sessions: 1, zones: [], growth: null }, m = { name: 'Nino Ferraro', p: { stat: { landed: 9, dodged: 3, parried: 1, best: 4 }, downs: 1 }, f: { stat: { landed: 5, dodged: 2, best: 2 }, downs: 2 } }, r = { winner: 'p', how: 'KO', round: 2, time: 40, totals: null }, c = today();
  const o = Object.create(Ui.prototype); let html = ''; Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: { ...app(c), film: null }, set: (h) => { html = h; } }); Object.defineProperty(o, 'c', { value: c }); const at = (out) => { o.result(r, { ...base, ...out }, m, f); sound(html, 'result'); return html; };
  assert.doesNotMatch(at({ double: { coins: 500 } }), /data-a="watch"/); o.app.film = async () => true; assert.match(at({ double: { coins: 480 } }), /data-a="watch" data-v="double"/); assert.ok(plain(html).includes(plain(T.pt(480)))); assert.doesNotMatch(at({}), /data-a="watch"/); assert.doesNotMatch(html, new RegExp(T.prizes.one('').trim()));
  o.vs({ id: 'p_nino', name: 'Nino' }, f); Object.assign(c.s.eco.d.n, { fights: 9, wins: 9, ko: 9 }); assert.match(plain(at({})), /ricompens[ae] pront/i); const p = plain(html), ready = c.claims().filter((x) => x.ok && !o.had.has(x.id)); assert.ok(p.includes(ready.length > 1 ? T.prizes.many(ready.length) : T.prizes.one(ready[0].name))); o.vs({ id: 'p_nino', name: 'Nino' }, f); assert.doesNotMatch(plain(at({})), /ricompens[ae] pront/i, 'the ones of before are not news');
});
test('the money on the home page is the way to the rewards, with a mark when there is something to take', () => {
  const c = today(); let b = draw('hub', c).match(/<button class="purse"[^>]*>.*?<\/button>/s)[0]; assert.ok(b.includes('data-a="prizes"') && b.includes('<u></u>') && b.includes(T.pt(c.s.purse))); for (const x of c.claims().filter((y) => y.ok)) c.claim(x.id); b = draw('hub', c).match(/<button class="purse"[^>]*>.*?<\/button>/s)[0]; assert.ok(!b.includes('<u>')); assert.match(b, /aria-label="[^"]*Apri le ricompense"/);
});
// ---- what a second pair of eyes has found on these pages --------------------------------------------------------------
test('the breath of a move is what he spends, not what the other one loses: in the shop more of it is a cost, and only more damage is an advantage', () => {
  assert.doesNotMatch(T.tech.nums.st, /tolto|toglie/i); let n = 0; for (const who of ['new', 'half', 'six']) for (const id of Object.keys(ECO.moves).filter((k) => MOVES[k])) {
    const c = LIVES()[who], h = draw('movesShelf', c, id), l = [...h.matchAll(/<span class="(more|less)" role="img" aria-label="([^:"]+): da ([\d,]+)(?: s)? a ([\d,]+)/g)].map((m) => [m[1], m[2], +m[3].replace(',', '.'), +m[4].replace(',', '.')]);
    for (const [k, word, a, b] of l) { n++; assert.equal(k, b > a === (word === T.tech.nums.dmg) ? 'more' : 'less', `${id}: ${word} ${a} ${b}`); }
  } assert.ok(n > 15, `${n}`); assert.match(draw('movesShelf', LIVES().new, 'maroso'), new RegExp(`class="less" role="img" aria-label="${T.tech.nums.st}: da 10 a 12"`));
});
test('«Sì, è giusta» is heard also by who has done nothing since the last day: the question goes, and the row says what opens the day; what the days before had left is said', () => {
  const c = today(); for (const x of c.claims().filter((y) => y.ok)) c.claim(x.id); Object.assign(c.s, { purse: 0, gems: 0 }); c.s.eco.did = 0; c.today = () => DAY + 200; let h = draw('prizes', c); assert.ok(h.includes('data-a="trust"') && plain(draw('hub', c)).includes(T.prizes.date), 'the home page says that something waits for him'); const A = game(c); A.press('trust', '', 'prizes'); h = draw('prizes', c); assert.ok(!h.includes('data-a="trust"'), 'not asked twice'); assert.ok(plain(h).includes(T.money.tasks.shut.play)); assert.deepEqual([c.s.purse, c.s.gems], [0, 0]); assert.ok(!plain(draw('hub', c)).includes(T.prizes.date));
  const d = today({ fights: 99, wins: 99, landed: 999, train: 99, stars: 99, dodged: 999, ko: 99, parried: 99, combos: 99 }, { purse: 0 }); d.s.eco.did = 1; d.s.eco.sold = ECO.session.day; d.today = () => DAY + 200; assert.ok(plain(draw('bankShelf', d)).includes(T.prizes.dateAt), 'the shop says the same'); const B = game(d); B.press('trust', '', 'prizes'); assert.ok(d.s.purse > 0); assert.ok(B.log.some((x) => x[1] === T.money.page.kept({ coins: d.s.purse, gems: d.s.gems })), 'no money in silence');
});
test('the home page names the rewards, and the page of a result leads to them; the arrow then goes on from where the fight had left him', () => {
  const c = today(), b = () => draw('hub', c).match(/<button class="purse"[^>]*>.*?<\/button>/s)[0]; assert.match(plain(b()), /Ricompens[ae] pront/); for (const x of c.claims().filter((y) => y.ok)) c.claim(x.id); assert.ok(plain(b()).trim().endsWith(T.prizes.title));
  const o = Object.create(Ui.prototype), A = game(c); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: { ...app(c), film: null }, had: new Set() }); Object.defineProperty(o, 'c', { value: c }); c.s.eco.d.n.landed = c.s.eco.d.n.wins = c.s.eco.d.n.fights = 999; const line = (out) => o.earned({ purse: 500, ...out });
  assert.match(line({}), /<button class="alt" data-a="prizes">/); for (const k of ['crown', 'world', 'legend']) assert.ok(!line({ [k]: true }).includes('<button') && /pront/.test(line({ [k]: true })), `${k}: something is to be seen first`); assert.ok(!line({ zones: [{}] }).includes('<button'));
  const went = []; Object.assign(A, { mode: 'result', dropBout: () => went.push('drop'), toHall: () => { went.push('hall'); }, part: () => went.push('part'), after: () => went.push('after') }); A.rewards = CareerApp.rewards; A.press('prizes', '', ''); assert.deepEqual(went, ['drop', 'hall'], 'the ring is put away'); assert.equal(A.mode, 'menu'); assert.deepEqual(A.log.at(-1), ['prizes', false, 'onward']); A.press('claim', 'day:x', 'prizes'); assert.deepEqual(A.log.at(-1), ['prizes', false, 'onward'], 'still, after a reward');
  A.press('onward', '', 'prizes'); assert.deepEqual(went, ['drop', 'hall', 'part', 'after']); A.press('prizes', '', 'home'); assert.deepEqual(A.log.at(-1), ['prizes', false, 'hub']); assert.match(draw('prizes', c, false, 'onward'), /<div class="head"><button class="icon" data-a="onward"/); assert.match(draw('prizes', c), /<div class="head"><button class="icon" data-a="hub"/);
});
test('what was not counted yet is a dash and never a zero, as in the book; what he has already been given is not promised', () => {
  const cell = (c) => plain([...draw('me', c).matchAll(/<div><b>(.*?)<\/b>/g)][4][1]); assert.equal(cell(career({ book: undefined, fights: 98, rec: { w: 90, l: 7, d: 1, ko: 60 } })), '–'); assert.equal(cell(LIVES().new), '0'); assert.equal(cell(career({ book: undefined, fights: 9, rec: { w: 9, l: 0, d: 0, ko: 6 } })), '9');
  assert.doesNotMatch(T.division.found('1', '2', []), /spettano/); assert.match(T.prizes.wait, /missioni.*traguardi/i, 'the access of a day, and the double prize, do go');
});
test('the words are those of the rest of the game: KO, who is left open, the time before the guard is back; and how many moves with the ones that close a fight', () => {
  const all = JSON.stringify(T, (k, v) => (typeof v === 'function' ? String(v) : v)); assert.doesNotMatch(all, /prima del limite/); assert.equal(T.tech.fx.open, 'Lo lascia scoperto'); assert.notEqual(T.tech.nums.rec, T.perks.recovery, 'one word, one thing'); assert.match(plain(draw('me', LIVES().six)), /50% ?vinti per KO/); assert.match(T.me.tech[1](8, 24), /finali/);
});
test('a thing is said once: a piece that is only to be seen, and a cup that is shut; one won before says how much of the purse is left', () => {
  const c = LIVES().new, h = draw('locker', c, 'gloves', 'g_base'), sel = plain(h.match(/<button class="rw piece on".*?<\/button>/s)[0]); assert.equal((plain(h).match(/Solo da vedere/g) || []).length, 0); assert.equal((sel.match(/Solo estetica/g) || []).length, 1); assert.equal((plain(h).match(/Addosso/g) || []).length, 1, 'and no dead button that says it again'); assert.ok(!h.includes('disabled'));
  assert.match(plain(draw('locker', c, 'gloves', 'g_molo')), /Guardia La guardia regge/, 'what a bonus does is still told'); const k = draw('cups', c, 'eu-cup'), need = plain(k.match(/<p class="need">(.*?)<\/p>/s)[1]).trim(); assert.equal(plain(k).split(need).length - 1, 1, need);
  const d = plain(draw('cups', LIVES().done).match(/<div class="first live">.*?<\/p>/s)[0]); assert.match(d, new RegExp(T.cups.less, 'i')); assert.doesNotMatch(plain(draw('cups', LIVES().half).match(/<div class="first live">.*?<\/p>/s)[0]), new RegExp(T.cups.less, 'i'));
});
test('no price is written in a page: every amount comes from the career', () => {
  const nums = new Set(JSON.stringify(ECO).match(/\d{3,}/g).filter((x) => +x > 180)); for (const f of ['pages.js', 'pages-career.js', 'pages-money.js', 'app-career.js', 'text-career.js']) { const s = fs.readFileSync(new URL(f, SRC), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*.*?\*\//gs, '').replace(/maxlength="\d+"/g, ''); for (const [x] of s.matchAll(/(?<![\w.#])\d{3,}(?![\w%])/g)) assert.ok(!nums.has(x), `${f}: ${x}`); }
});
test('every word that a page asks for is there', () => {
  const lost = [], get = (p) => p.reduce((o, k) => (o == null ? undefined : o[k]), T); let seen = 0;
  for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.js') && x !== 'text.js')) {
    const s = fs.readFileSync(new URL(f, SRC), 'utf8'); if (!/import \{[^}]*\bT\b[^}]*\} from '\.\/text\.js'/.test(s)) continue;
    const glob = { T: [] }; let env = { ...glob };
    s.split('\n').forEach((l, n) => {
      if (/^ {0,2}(static |async |get )*[\w$]+\(.*\{|^(export )?(async )?function|^(export )?class/.test(l)) env = { ...glob };
      // Short names for a part of the texts (const M = T.menu, C = M.car), and short names that stop being one.
      for (const m of l.matchAll(/(?<=(?:const|let|,)\s+)([A-Z][A-Z0-9]?)\s*=\s*([A-Z][A-Z0-9]?)?((?:\.[A-Za-z_$][\w$]*)*)\s*(?=([,;)]|$)?)/g)) { const base = m[2] && m[4] !== undefined && env[m[2]]; if (base) { env[m[1]] = [...base, ...m[3].split('.').slice(1)]; if (/^(export )?const/.test(l)) glob[m[1]] = env[m[1]]; } else delete env[m[1]]; }
      for (const m of l.matchAll(/(?<![\w.$'"`])([A-Z][A-Z0-9]?)((?:\.[A-Za-z_$][\w$]*)+)/g)) {
        if (!env[m[1]]) continue; const p = [...env[m[1]], ...m[2].slice(1).split('.')]; seen++;
        for (let i = env[m[1]].length + 1; i <= p.length; i++) { const v = get(p.slice(0, i)); if (v === undefined) { lost.push(`${f}:${n + 1} T.${p.slice(0, i).join('.')}`); break; } if (typeof v !== 'object') break; }
      }
    });
  }
  assert.ok(seen > 900, `${seen} words asked for`); assert.deepEqual(lost, []);
});
