// What only shows when the fight, its sounds and the pages of the career are together: the fight set aside on the pages, one video a fight, the sound when nobody is there. Run: node --test tests/joined.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
const { T } = await import('../web/src/text.js'), { Career } = await import('../web/src/career.js'), { Ui } = await import('../web/src/ui.js'), { Atlas } = await import('../web/src/atlas.js'), { RingApp } = await import('../web/src/app-ring.js'), { FOES, foe } = await import('../web/src/roster.js'), { deal } = await import('../web/src/season.js'), { stop, STOPS } = await import('../web/src/world.js');
const read = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), plain = (h) => h.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), home = FOES.map((f) => f.id);
const career = (extra = {}) => { const m = { v: { v: 2, id: 'p_nino', name: 'Nino Ferraro', lesson: true, swipe: true, flow: true, dual: true, halves: true, told: true, fights: 12, ...extra }, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); }, keep() {} }; return new Career(m); };
const app = (c) => { const a = { career: c, opt: {}, busy: () => false, home: {}, host: { strip: () => '' }, seasonCard: () => ({ ...deal(c.s), me: c.player() }), keptCard: RingApp.keptCard, keptFoe: RingApp.keptFoe }; a.atlas = new Atlas(a); return a; };
const draw = (name, c, ...args) => { let html = ''; const o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: app(c), set: (h) => { html = h; } }); Object.defineProperty(o, 'c', { value: c }); o[name](...args); return html; };
/** The button that a page wants to be pressed: its action, what it stands for, and its words. */
const red = (h, cls) => { const m = [...h.matchAll(/<button class="([^"]*)" data-a="(\w+)"(?: data-v="([^"]*)")?[^>]*>(.*?)<\/button>/gs)].find((x) => x[1].split(' ').includes(cls)); return m && { a: m[2], v: m[3] || '', t: plain(m[4]) }; };
/** Everything won but one cup, and that one left after the first fight. */
const cupHalf = () => career({ beaten: home, belt: true, won: STOPS.filter((x) => x.id !== 'eu-cup' && x.zone !== 'mondo').map((x) => x.id), at: stop('eu-cup').zone, cup: { id: 'eu-cup', step: 1, hp: 0.6 } });
const aside = (kind, id, step = 0, m = { phase: 'fight', round: 2 }) => ({ v: 1, kind, id, step, lv: null, stake: 300, spent: { coins: 0, gems: 0 }, pic: { m } });

test('a fight set aside is the first thing that the main page and the career say, before a cup half way and before what is next', () => {
  const c = cupHalf(); assert.match(red(draw('hub', c), 'prime').t, /Riprendi: /); assert.equal(red(draw('career', c), 'red').a, 'fight', 'the cup, when nothing waits');
  for (const [phase, words] of [['fight', /Riprendi: ripresa 2/], ['count', /Riprendi: ripresa 2/], ['lost', /Riprendi: sei al tappeto/], ['break', /Riprendi: dopo la ripresa 2/]]) {
    c.s.fight = aside('home', 'bullone', 0, { phase, round: 2 }); const h = draw('hub', c), p = draw('career', c), a = red(h, 'prime'), b = red(p, 'red');
    assert.match(a.t, words); assert.ok(a.t.includes(foe('bullone').nick)); assert.equal(a.a, 'career', 'the main page leads to the career, and the career to the ring: its other pages stay within reach'); assert.ok(h.match(/class="prime".*?<\/button>/s)[0].includes('bullone'), 'his face');
    assert.equal(b.a, 'fightBack'); assert.equal(b.t, T.kept.go); assert.ok(p.includes(`<b>${foe('bullone').nick}</b>`), 'who is on the poster is who is in the ring'); assert.ok(plain(p).includes(T.kept.waits(phase, 2, foe('bullone').nick)), 'Ada says how it stands'); assert.ok(plain(p).includes('300'), 'what that fight is worth'); assert.ok(!/undefined|NaN|\bnull\b/.test(h + p));
  }
  c.s.fight = null; assert.equal(red(draw('career', c), 'red').a, 'fight');
});
test('a fight of a cup or of a season set aside: the same, and one that cannot be read any more promises nothing', () => {
  const c = cupHalf(); c.s.fight = aside('stop', 'eu-cup', 1); let p = draw('career', c); assert.equal(red(p, 'red').a, 'fightBack'); assert.ok(p.includes(`<b>${app(c).keptFoe()}</b>`));
  const S = career({ beaten: home, belt: true, crowned: true, act: 2, at: 'asia', won: STOPS.filter((x) => x.kind !== 'gym' && !['it-bout', 'it-title'].includes(x.id)).map((x) => x.id) }); assert.ok(S.newSeason(5)); const d = deal(S.s);
  S.s.fight = aside('season', String(d.season), d.step); p = draw('career', S); assert.equal(red(p, 'red').a, 'fightBack'); assert.ok(p.includes(`<b>${d.foe.nick}</b>`)); assert.match(red(draw('hub', S), 'prime').t, /Riprendi: ripresa 2/);
  c.s.fight = aside('home', 'nobody'); assert.doesNotMatch(plain(draw('hub', c)), /ripresa 2/); assert.equal(red(draw('career', c), 'red').a, 'fight');
});
