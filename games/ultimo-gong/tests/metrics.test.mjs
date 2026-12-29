// The statistics: a closed list, nothing before a yes, nothing that the player has written, and one door only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { page } from './host.mjs';
import { Bridge } from '../web/src/bridge.js';
import { EVENTS, Metrics, TRAITS } from '../web/src/metrics.js';
import { legal } from '../web/src/legal.js';
import { made } from '../tools/make_legal.mjs';
import { T } from '../web/src/text.js';

const SRC = new URL('../web/src/', import.meta.url), RESERVED = /^(ad_|firebase_|google_|ga_)|^(app_|session_start|first_open|in_app_purchase|os_update|user_engagement|error|notification_|dynamic_link_)/;
const world = (o = {}) => { const win = page(o), B = new Bridge(win); B.hello(); return { A: win.__app, M: new Metrics(B), logs: () => win.__app.log.filter((x) => x.op === 'stats.log').map((x) => x.a) }; };

test('nothing is put together before a yes, and nothing after a no', () => {
  const w = world(); assert.equal(w.M.log('tutorial_begin'), false); w.M.user('career_stage', 'eu-1'); assert.equal(w.A.count('stats.log') + w.A.count('stats.user'), 0); w.M.allow(true); assert.deepEqual(w.A.last('stats.consent'), { on: true }); assert.deepEqual(w.A.last('stats.user'), { k: 'career_stage', v: 'eu-1' }, 'what he is now');
  assert.equal(w.M.log('tutorial_begin'), true); w.M.user('career_stage', 'eu-1'); assert.equal(w.A.count('stats.user'), 1, 'only when it changes'); w.M.allow(false); assert.equal(w.M.log('tutorial_begin'), false); assert.equal(w.logs().length, 1); assert.deepEqual(w.A.faults, []);
  const web = new Metrics(new Bridge({})); web.allow(true); assert.equal(web.on, false); assert.equal(web.log('tutorial_begin'), false); const mute = world({ caps: ['ads'] }); mute.M.allow(true); assert.equal(mute.M.on, false, 'an app without statistics'); assert.equal(mute.A.count('stats.consent'), 0);
});

test('a closed list: an event or a detail that is not in it does not leave, and a name is never one of those that Google keeps', () => {
  const w = world(); w.M.allow(true); assert.equal(w.M.log('constructor'), false); assert.equal(w.M.log('nome', { a: 1 }), false); w.M.user('name', 'x'); w.M.log('level_end', { level_name: 'eu-1', success: true, method: 'ko', round: 2.4, name: 'Mario', save: '{}' }); assert.deepEqual(w.logs(), [{ name: 'level_end', p: { level_name: 'eu-1', success: 1, method: 'ko', round: 2 } }]); assert.equal(w.A.count('stats.user'), 0);
  for (const k in EVENTS) { assert.match(k, /^[a-z][a-z0-9_]{0,39}$/); assert.doesNotMatch(k, RESERVED, k); assert.ok(Object.keys(EVENTS[k]).length <= 25); for (const p in EVENTS[k]) { assert.match(p, /^[a-z][a-z0-9_]{0,39}$/); assert.ok(['id', 'int', 'yes'].includes(EVENTS[k][p])); } } for (const k in TRAITS) assert.match(k, /^[a-z][a-z0-9_]{0,23}$/);
});

test('words, addresses, keys and codes have not the form of an id: they stay here', () => {
  const w = world(); w.M.allow(true); for (const bad of ['Mario Rossi', 'mario@example.com', 'https://x.it/?a=1', 'a'.repeat(61), '{"a":1}', '', ' x', 'ciao!', null, undefined, {}, [], 7, NaN]) { w.M.log('screen_view', { screen_name: bad, screen_class: 'web' }); assert.deepEqual(w.logs().at(-1), { name: 'screen_view', p: { screen_class: 'web' } }, String(bad)); } w.M.log('training_end', { drill: 'bag', stars: '3' }); assert.deepEqual(w.logs().at(-1).p, { drill: 'bag' }); w.M.log('training_end', { drill: 'bag', stars: Infinity }); assert.deepEqual(w.logs().at(-1).p, { drill: 'bag' });
});

test('one door: only metrics.js speaks to the app of statistics, every event that the game names is on the list with its own details, and every one on the list happens somewhere', () => {
  const seen = new Set(); for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.js') && x !== 'metrics.js')) {
    const t = fs.readFileSync(new URL(f, SRC), 'utf8'); assert.doesNotMatch(t, /stats\.(log|user|consent)'/, f);
    for (const m of t.matchAll(/metrics\.log\('(\w+)'(?:, \{([^}]*)\})?/g)) { assert.ok(EVENTS[m[1]], `${f}: ${m[1]}`); seen.add(m[1]); for (const p of (m[2] || '').matchAll(/(?:^|, )(\w+)(?=:|,|\s*$)/g)) assert.ok(p[1] in EVENTS[m[1]], `${f}: ${m[1]}.${p[1]}`); assert.doesNotMatch(m[2] || '', /token|\.name\b|\.text\b|\.title\b|textContent|\.value\b/, `${f}: ${m[0]}`); }
  }
  assert.deepEqual(Object.keys(EVENTS).filter((k) => !seen.has(k)), []);
});

/** What each of them is called by whoever reads: the same words in the policy, in the answers for Google Play and in those for the App Store. A new event has no words, and is not sent before it has them. */
const WORDS = {
  screen_view: 'pagine aperte', tutorial_begin: 'lezione cominciata', tutorial_complete: 'lezione cominciata e finita', level_start: 'incontri cominciati', level_end: 'incontri cominciati e finiti', level_up: 'livelli saliti', unlock_achievement: 'obiettivi', move_unlocked: 'mosse imparate', training_end: 'allenamenti finiti',
  earn_virtual_currency: 'Monete, gemme e Coins guadagnati', spend_virtual_currency: 'Monete, gemme e Coins guadagnati e usati', shop_open: 'negozio aperto', offer_view: 'offerte viste', checkout_start: 'acquisti iniziati', checkout_end: 'acquisti iniziati e come finiscono', video_offer: 'video proposti', video_reward: 'video proposti, guardati', video_skipped: 'video proposti, guardati o chiusi prima', duel_end: 'esito di una sfida',
  career_stage: 'a che punto è la carriera', no_ads: 'se la pubblicità è stata tolta',
};
test('whatever is sent is declared: every event has its words, and they are in the policy, in its translation, and in the answers for the two shops', () => {
  assert.deepEqual(Object.keys(WORDS).sort(), [...Object.keys(EVENTS), ...Object.keys(TRAITS)].sort()); const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), part = legal().policy.parts.find(([t]) => t === 'Le statistiche')[1], which = part.find((p) => p.startsWith('- **Quali dati**')), row = (f, start) => read(f).split('\n').filter((x) => x.startsWith(start) && x.includes('statistiche'));
  const play = row('store/play/risposte.md', "| Interazioni con l'app |"), apple = row('docs/NEGOZI.md', '| Interazione con il prodotto'); assert.deepEqual([play.length, apple.length], [1, 1]); for (const [k, w] of Object.entries(WORDS)) for (const [where, t] of [['policy', which], ['Play', play[0]], ['App Store', apple[0]]]) assert.ok(t.includes(w), `${where}: ${k}, «${w}»`);
  const list = (t) => /: (.*?)\. /.exec(t)[1].split(', ').length, en = /<b>Which data<\/b>(: pages opened.*?)<\/li>/.exec(made('en/privacy.html'))[1]; assert.equal(list(en), list(which.replace('- **Quali dati**', '')), 'as many of them in English');
});
test('the code that Google gives to a game, and the area it comes from, are said; and nobody says any more that there are no codes', () => {
  const part = legal().policy.parts.find(([t]) => t === 'Le statistiche')[1].join(' '); assert.match(part, /Google dà un codice a ogni gioco installato/); assert.match(part, /la zona da cui ti colleghi/); assert.match(made('en/privacy.html'), /Google gives a code to each installed game/); for (const f of ['say', 'what']) for (const trade of [false, true]) { const t = T.privacy.stats[f](trade); assert.match(t, /Google dà un codice a ogni gioco installato/); assert.doesNotMatch(t, /niente codici/i); }
});
