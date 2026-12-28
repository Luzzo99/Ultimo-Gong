// The pages of the career, drawn without a browser: they have to come out whatever the save says, and every word they ask for has to exist. Run: node --test tests/pages.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { T } from '../web/src/text.js';
import { Career, GEAR, NEW, tabOf } from '../web/src/career.js';
import { division, DIVISIONS, goals, GOALS } from '../web/src/divisions.js';
import { ECO } from '../web/src/economy.js';
import { STOPS } from '../web/src/world.js';
import { FOES } from '../web/src/roster.js';
import { costOf, FINISH, FINISHERS, LEARNED, MOVES, waysTo } from '../web/src/specials.js';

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
const page = (name, c, ...args) => { let html = ''; const box = { querySelector: () => null }, root = { querySelector: (q) => (q === '.shop .scroll' ? box : null), querySelectorAll: () => [] }; Pages[name].call({ ...Pages, c, app: app(c), root, set: (h) => { html = h; } }, ...args); return html; };

test('a cup or a chain left halfway: the page of the career and the one of the stop say where to start again', () => {
  let n = 0, told = 0; for (const p of STOPS.filter((x) => x.field?.length > 1)) for (let step = 1; step < p.field.length; step++) {
    const c = career({ won: STOPS.filter((x) => x !== p && x.zone !== 'mondo').map((x) => x.id), at: p.zone, cup: { id: p.id, step } }); assert.equal(c.s.cup?.id, p.id, `${p.id} ${step}`); n++;
    const at = T.map.round(step, p.field.length), a = app(c).atlas; assert.match(a.actions(p) + a.page(p), new RegExp(`Riprendi: ${at}`), `${p.id} ${step}`); assert.match(page('career', c), /class="screen pg career"/, `${p.id} ${step}`);
    if (p.kind !== 'dare') { assert.match(page('career', c), /Riprendi: /, p.id); told++; } // (a dare is never the next fight of the career)
  }
  assert.ok(n > 8 && told > 6, `${n} of them, ${told} on the page of the career`);
});
test('the shop: the number on the button is what is paid, the offer of the week too, and with that sum in the pocket it can be bought', () => {
  const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' '), deep = GEAR.find((g) => ECO.offer.of.includes(g.id) && !NEW.includes(g)), tab = (g) => tabOf(g.slot); let n = 0; assert.ok(deep);
  for (const g of GEAR.filter((x) => !NEW.includes(x) && ECO.gear[x.id])) for (const offer of [g.id, '']) {
    const c = career({ own: [], purse: 0 }); c.s.eco.offer = offer; if (c.s.own.includes(g.id)) continue; const { coins, full } = c.price(g.id); assert.equal(!!full, offer === g.id && !!ECO.offer.cut, g.id); n++;
    c.s.purse = coins - 1; let html = page('locker', c, tab(g), g.id); assert.doesNotMatch(html, /data-a="buy"/, g.id); assert.match(html, /Ti manca 1\sMoneta/, g.id); // one short: it says so, and never offers what the till would refuse
    c.s.purse = coins; html = page('locker', c, tab(g), g.id); const b = html.match(/<button[^>]*data-a="buy"[^>]*>(.*?)<\/button>/)?.[1]; assert.ok(b, g.id); assert.ok(plain(b).includes(T.pt(coins)), `${g.id}: ${plain(b)}`);
    assert.equal(/<s>/.test(b), !!full, g.id); assert.equal(html.includes('Offerta della settimana'), !!full, g.id); assert.ok(c.buy(g.id), g.id); assert.equal(c.s.purse, 0, `${g.id}: that, and not one more`);
  }
  assert.ok(n > 30, `${n}`);
  const c = career({ purse: 0, own: [] }); c.s.eco.offer = deep.id; for (const g of GEAR) if (g.id !== deep.id && !NEW.includes(g) && ECO.gear[g.id]) c.s.own.push(g.id); const { coins } = c.price(deep.id);
  c.s.purse = coins - 1; assert.match(lines(c).shop, /Ti manca 1\sMoneta/); c.s.purse = coins; assert.equal(lines(c).shop, T.menu.say.shop(1), 'the home page counts with the same price');
  const was = ECO.off; ECO.off = [deep.id]; try { const h = page('locker', c, tab(deep), deep.id); assert.match(h, /Per ora non si vende/); assert.doesNotMatch(h, /data-a="buy"/); assert.equal(lines(c).shop, T.menu.say.owned); } finally { ECO.off = was; }
});
test('no money comes in without being said: what was already earned on the home page, what a fight brings on its page', () => {
  const m = { v: null, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); } }; m.v = { v: 2, id: 'p_nino', name: 'Nino', beaten: home, belt: true, at: 'usa', won: STOPS.filter((x) => ['italia', 'europa', 'messico', 'usa'].includes(x.zone) && x.id !== 'us-lasvegas').map((x) => x.id), fights: 12, purse: 100 };
  const c = new Career(m), got = c.arrears(); assert.ok(got.coins > 0 && got.list.length > 1); assert.equal(c.s.purse, 100 + got.coins); assert.deepEqual(got.moves, ['maroso'], 'the cup that was won before now teaches a technique');
  assert.equal(m.v.purse, c.s.purse, 'and it is saved'); assert.equal(c.arrears(), null, 'once'); assert.equal(new Career(m).arrears(), null, 'also after opening the game again');
  const say = T.division.found(T.pt(got.coins), got.gems ? T.gm(got.gems) : '', got.moves.map((id) => T.moves[id].name)); assert.ok(say.includes(T.pt(got.coins))); assert.ok(say.includes(T.moves.maroso.name)); assert.ok(page('hub', c, say).includes(say)); assert.equal(new Career({ read: () => null, write() {} }).arrears(), null, 'nothing for who has just arrived');
  const chips = (out) => CareerPages.earned.call({ c }, out).replace(/<svg.*?<\/svg>/g, ''); assert.equal(chips({ purse: 500 }), ''); assert.ok(chips({ gems: 5 }).includes(T.gm(5)));
  const two = chips({ goals: { list: [{ division: 'dilettanti', goal: 'half' }, { division: 'dilettanti', goal: 'boss' }], coins: 700, gems: 3 } }); assert.ok(two.includes(T.pt(700)) && two.includes(T.gm(3)) && two.includes('Dilettanti: ')); assert.equal((two.match(/<span/g) || []).length, 4);
  const four = chips({ goals: { list: ['half', 'dare', 'cup', 'boss'].map((goal) => ({ division: 'locale', goal })), coins: 700, gems: 0 } }); assert.ok(four.includes('4 obiettivi delle divisioni')); assert.equal((four.match(/<span/g) || []).length, 2);
  for (const d of DIVISIONS) for (const g of GOALS) { const w = goalName(c.s, d.id, g); assert.ok(typeof w === 'string' && w.length > 5 && !/undefined|\b1 (avversari|sfide|tornei)/.test(w), `${d.id} ${g}: ${w}`); } assert.equal(goalName(c.s, 'campioni', 'cup'), 'Vinci una stagione'); assert.equal(goals(c.s, DIVISIONS[4])[2].id, 'cup');
});
const NEWS = { me: [[]], division: [[], [0], [1], [2], [3], [4], [9]], cups: [[], ...STOPS.filter((x) => x.kind === 'cup').map((x) => [x.id]), ['nowhere']], mybag: [[], ['gloves'], ['acc'], ['', 'g_base'], ['gloves', 'g_oro', 'custom'], ['', 'k_none', 'me']], career: [[]], hub: [[]], custom: [[]], train: [[]], life: [[0], [2]], rank: [[2]], season: [[]], combos: [[]] };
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
test('no price is written in a page: every amount comes from the career', () => {
  const nums = new Set(JSON.stringify(ECO).match(/\d{3,}/g).filter((x) => +x > 180)); for (const f of ['pages.js', 'pages-career.js', 'app-career.js', 'text-career.js']) { const s = fs.readFileSync(new URL(f, SRC), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*.*?\*\//gs, '').replace(/maxlength="\d+"/g, ''); for (const [x] of s.matchAll(/(?<![\w.#])\d{3,}(?![\w%])/g)) assert.ok(!nums.has(x), `${f}: ${x}`); }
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
