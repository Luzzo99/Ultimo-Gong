// The pages of the career, drawn without a browser: they have to come out whatever the save says, and every word they ask for has to exist. Run: node --test tests/pages.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { T } from '../web/src/text.js';
import { Career, GEAR, NEW, tabOf } from '../web/src/career.js';
import { DIVISIONS, goals, GOALS } from '../web/src/divisions.js';
import { ECO } from '../web/src/economy.js';
import { STOPS } from '../web/src/world.js';
import { FOES } from '../web/src/roster.js';

const { Atlas } = await import('../web/src/atlas.js'), { lines, Pages } = await import('../web/src/pages.js'), { CareerPages, goalName } = await import('../web/src/pages-career.js');
const SRC = new URL('../web/src/', import.meta.url), home = FOES.map((f) => f.id);
const career = (extra = {}) => { const m = { v: { v: 2, id: 'p_nino', name: 'Nino Ferraro', beaten: home, belt: true, fights: 12, ...extra }, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); }, keep() {} }; return new Career(m); };
const app = (c) => { const a = { career: c, opt: {}, busy: () => false, home: {}, host: { strip: () => '' } }; a.atlas = new Atlas(a); return a; };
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
