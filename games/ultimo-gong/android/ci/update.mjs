#!/usr/bin/env node
// update.mjs [seconds left]: on the emulator that is running, an update as a shop does it to whoever plays already. The app of an older version (ci/older.sh) is put on the phone and played through its own pages: a boxer, a fight, something bought, an option, the answer about the age. Then this one goes over it,
// is opened from its icon, and has to find the same person: nothing of the save may be missing, the age is not asked again, the next fight begins. From the android folder; ci/phone.sh calls it. In out/: the line of the table of the run (numbers.txt), all that was looked at (aggiornamento.txt), the career before and after, two pictures, the log.
// Neither app has anything in it for this: their pages are pressed from outside (ci/page.mjs), the older one as well.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Page } from './page.mjs';

const nap = (ms) => new Promise((r) => setTimeout(r, ms)), T0 = Date.now(), since = (t = T0) => Math.round((Date.now() - t) / 1000);
export const ORIGIN = 'https://appassets.androidplatform.net/', NAME = 'Nicolò Prova', SHORTS = 't_mare'; // his name is made up, with a letter that is not in every alphabet; the shorts are the first ones on sale, «Mare lungo»: they cost less than one fight pays, so what is left is not the nothing that a new boxer has
const OUT = 'out', PICTURES = `${OUT}/pictures`, LOG = `${OUT}/update-logcat.txt`, APKS = 'app/build/outputs/apk';

// ---- what is compared -------------------------------------------------------------------------------------
const flat = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const miss = (was, now, at) => {
  if (at === 'n') return now >= was ? [] : [[at, was, now]];
  if (Array.isArray(was)) { const left = Array.isArray(now) ? now.map(flat) : []; return was.filter((x) => { const i = left.indexOf(flat(x)); if (i >= 0) left.splice(i, 1); return i < 0; }).map((x) => [at, x, now]); }
  if (was && typeof was === 'object') return Object.keys(was).flatMap((k) => miss(was[k], now?.[k], at ? `${at}.${k}` : k));
  return Object.is(was, now) ? [] : [[at, was, now]];
};
/** Midnight has gone by between two saves: the game has begun again the counts of the day, and has paid what was earned in it. */
export const night = (was, now) => now?.eco?.day > was.eco?.day;
/** What was in the save of before and is not, the same, in the one of after: [where, before, after]. Whatever is only in the newer one is no loss, and neither is what midnight does. Of a list every piece has to be there, as many times. n counts how often it was written: it only goes up. */
export const lost = (was, now) => { const l = miss(was, now, ''); return night(was, now) ? l.filter(([k, a, b]) => !/^eco\b/.test(k) && !(/^(purse|gems)$/.test(k) && b > a)) : l; };
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
/** Who he is, for the table. s: a save; age: what the page remembers of the answer. */
export const person = (s, age) => `${s.name || 'nessun nome'}, ${s.south ? 'mancino' : 'destro'}, ${many(s.fights, 'incontro', 'incontri')} (${s.rec.w}-${s.rec.l}-${s.rec.d}), ${many(s.purse, 'moneta', 'monete')}, ${many(s.gems, 'gemma', 'gemme')}, pantaloncini ${s.gear.shorts === SHORTS ? '«Mare lungo»' : s.gear.shorts}${s.own.includes(SHORTS) ? ' comprati' : ''}, sangue ${s.set.blood ? 'acceso' : 'spento'}, età ${age === 'child' ? 'detta (meno di 14 anni)' : age || 'mai detta'}`;

// ---- the phone --------------------------------------------------------------------------------------------
class Stop extends Error {}
/** no: what goes in the table, in Italian. why: for whoever has to repair it. */
const stop = (no, why) => { throw Object.assign(new Stop(why), { no }); };
const adb = (args, { seconds = 60, input = '', raw = false } = {}) => new Promise((ok) => {
  const p = spawn('adb', args, { stdio: ['pipe', 'pipe', 'pipe'] }), out = [], t = setTimeout(() => p.kill('SIGKILL'), seconds * 1000); let err = '';
  p.stdout.on('data', (d) => out.push(d)); p.stderr.on('data', (d) => { err += d; }); p.on('error', (e) => { err += e.message; }); p.stdin.on('error', () => {}); p.stdin.end(input);
  p.on('close', (code) => { clearTimeout(t); const b = Buffer.concat(out); ok({ code, out: raw ? b : b.toString('utf8').replaceAll('\r', ''), err: err.trim() }); });
});
const sh = async (line, o) => (await adb(['shell', line], o)).out;
/** Puts an app on the phone, or says what the phone has said. One that has just awoken may take a package and never say yes or no (it has happened, for five minutes): it is asked again, three times in all, with more patience each time, and never beyond the time of the whole test. over: on top of what is there. */
export async function put(file, over = false, ask = adb) {
  for (const most of [120, 180, 300]) {
    const seconds = end ? Math.round(Math.max(20, Math.min(most, (end - Date.now()) / 1000))) : most, { out, err } = await ask(['install', ...(over || most > 120 ? ['-r'] : []), '-t', file], { seconds }), said = `${out} ${err}`.trim(), ok = /Success/.test(said); if (ok || /Failure \[/.test(said)) return { ok, said };
    const no = `${said} after ${seconds} s it had said neither yes nor no`.trim(); if (most === 300 || (end && Date.now() > end)) return { ok, said: no };
    console.log(`::warning::The update: ${file.split('/').at(-1)} is not on the phone yet, ${no}. Once more`); await ask(['wait-for-device']); for (const t = Date.now(); since(t) < 60 && !(await ask(['shell', 'pm path android'])).out.includes('package:');) await nap(2000);
  }
}
let pack = '', page = null, port = 0, of = '';
const inside = (line, o) => sh(`run-as ${pack} ${line}`, o); // with the hands of the app: only a copy to try lets in
/** The career as the app has written it on the disk, word for word. */
const disk = () => inside('cat files/career.json');
/** The memory of the page, as far as the web view has written it down: a folder of its own, or in the newer ones a file. Looked through here: the grep of a phone stops at the first zero of a line, and this is no text. */
const memory = () => inside(`sh -c 'cat app_webview/*/Local*Storage* app_webview/*/Local*Storage*/*/* 2> /dev/null'`, { raw: true });
const alive = async () => (await sh(`pidof ${pack}`)).trim().split(/\s+/)[0];
/** The door that a debug build opens for its web views has the number of its process. */
async function door() { const pid = await alive(); if (!pid) throw new Error('the app is not running'); if (pid !== of) { port = +(await adb(['forward', 'tcp:0', `localabstract:webview_devtools_remote_${pid}`])).out.trim(); of = pid; } if (!port) throw new Error('adb does not lead to the web view'); return `http://127.0.0.1:${port}`; }
const shot = async (name) => { const { out } = await adb(['exec-out', 'screencap -p 2> /dev/null'], { raw: true, seconds: 40 }); if (out.length) fs.writeFileSync(`${PICTURES}/${name}.png`, out); return out.length > 0; };
/** A pretended phone has troubles of its own: its graphics card stops for everybody, and some minutes later the system begins again. Then the update is not what has failed, or nobody can tell, and whoever reads has to know it. seen: it has just given a picture of its glass. */
let heart = ''; const system = async () => (await sh('pidof system_server', { seconds: 20 })).trim(), ill = async (seen) => { const now = await system(); return heart && now !== heart ? (now ? 'il telefono finto si è riavviato da solo' : 'il telefono finto non risponde più') : seen ? '' : 'si è fermato tutto il telefono finto, non solo il gioco'; };
const about = async () => { const t = await sh(`dumpsys package ${pack}`), one = (k) => t.match(new RegExp(`\\b${k}=([^\\n]*?)(?: minSdk.*)?$`, 'm'))?.[1].trim() || ''; return { first: one('firstInstallTime'), last: one('lastUpdateTime'), version: `${one('versionName')} (${one('versionCode')})` }; };

// ---- the page --------------------------------------------------------------------------------------------
let end = 0; const say = (t) => console.log(`[${String(since()).padStart(4)} s] ${t}`), facts = [];
/** One thing that has to be so, and what to call it when it is not. It goes on after a no: all that is missing is said together. */
const fact = (yes, no, ok, more = '') => { const what = ok ? yes : no; facts.push({ what, ok, more }); say(`${ok ? 'OK' : 'NO'} ${what}${more === '' ? '' : `: ${more}`}`); }, word = (x) => (x === '' || x === undefined || x === null ? 'niente' : `${x}`);
const note = (what, more) => { facts.push({ what, more }); say(`   ${what}: ${more}`); };
const LOOK = () => { const U = window.gong?.ui?.root, e = U?.firstElementChild; return `${window.gong?.mode || document.readyState}/${e?.dataset.page || e?.dataset.at || e?.className || ''}${window.gong?.mode === 'dead' ? `: ${document.getElementById('veil')?.innerText}` : ''}`; };
/** Asks the page until it says yes, and gives back what it said. meanwhile: what is done between one question and the next. The clock decides: a phone without a graphics card may take a minute to answer. If it is the time of the whole test that is over, what was being waited for may have done no wrong, and that is said. */
async function until(no, what, seconds, f, meanwhile = null, ...args) {
  const last = Math.min(Date.now() + seconds * 1000, end), t = Date.now(); let why = '', gone = 0;
  for (;;) {
    try { const v = await page.ask(f, ...args); gone = 0; if (v) return v; why = await page.ask(LOOK); if (why.startsWith('dead')) stop(no, `${what}: the page has given up, ${why}`); if (meanwhile) await meanwhile(); } catch (e) { if (e instanceof Stop) throw e; why = e.message; if (why.includes('is not running')) { gone ||= Date.now(); if (since(gone) > 40) stop(`${no}: l'app si è chiusa da sola`, `${what}: the app has closed by itself`); } }
    if (Date.now() > last) stop(last === end ? `${no}, ed è finito il tempo di tutta la prova` : no, `${what}: not in ${since(t)} s${last === end ? ', and the time of the whole test is over' : ''}. The page: ${why}`); await nap(700);
  }
}
/** Presses the button that is on the screen, the last one if there are more (a question lies over its page), and waits for what it does. If nothing comes of it (the scene was still moving) it is pressed again. */
const go = (no, what, button, seconds, done, ...args) => { let due = 0; return until(no, what, seconds, done, async () => { if (Date.now() > due && await page.ask((q) => { const b = [...document.querySelectorAll(q)].filter((e) => !e.disabled && e.getClientRects().length).at(-1); b?.click(); return !!b; }, button)) due = Date.now() + 12000; }, ...args); };
/** What the page says of itself, whenever it finds the time to say it. */
const tell = async (f, ...args) => (await until('la pagina non risponde più', 'an answer', 200, `async (...a) => [await (${f})(...a)]`, null, ...args))[0];
const save = () => tell(() => gong.career.s), drawers = () => tell(() => Object.keys(localStorage).sort()), age = () => tell(() => { try { return JSON.parse(localStorage.getItem('oath-privacy')).age; } catch { return ''; } });
const at = (p) => gong.mode === 'menu' && gong.ui.root.firstElementChild?.dataset.page === p;
/** As a finger does on its icon. */
async function open(no, what) {
  const t = Date.now(), said = await sh(`am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${pack}/oath.ring.MainActivity`); if (/^Error/m.test(said)) stop(no, `${what} does not start: ${said.replace(/\s+/g, ' ')}`);
  page?.close(); page = new Page(door, ORIGIN); await until(no, `${what}: its title`, 540, () => window.gong?.ready === true); say(`${what} is open after ${since(t)} s`); return since(t);
}
const still = (n) => tell((n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok(true)); f(); }), n); // the camera of the menu comes to rest
/** From the page of the career into the ring, by its button. If the page of the controls comes in between, it is read and closed. A touch cuts the entrance short; if after a minute of touches it still goes on, the game is asked to, and this is written. */
async function ring(no, what) { let hand = false; await go(no, `${what}: the ring`, '[data-page="career"] [data-a="fight"], [data-a="known"], [data-a="heard"]', 300, () => ['intro', 'fight'].includes(gong.mode)); const t = Date.now(); await until(no, `${what}: the bell`, 240, () => gong.mode === 'fight' && gong.bout.match.phase === 'fight', () => { if (since(t) < 60) return page.touch(0.5, 0.45); hand = true; return page.ask(() => { gong.bout?.skip(); }); }); if (hand) note('l\'ingresso dei pugili', 'saltato a mano: dopo un minuto di tocchi non era ancora finito'); }
/** The key of the house. The page puts everything in its place when it is hidden, and a slow one takes its time: the career on the disk is the one that says what has to be there, and three seconds later says still the same. */
async function aside(no, there) { await sh('input keyevent 3'); const t = Date.now(); for (let last = ''; ; ) {
  const text = await disk(); let s = null; try { s = JSON.parse(text); } catch { /* not there, or not yet */ } if (s && there(s)) { if (text === last || since(t) > 90) return { text, s }; last = text; await nap(3000); } else { if (since(t) > 60) stop(no, `sixty seconds after HOME the career on the disk is not the one of the page: ${text.slice(0, 200)}`); await nap(1000); }
} }

// ---- the story --------------------------------------------------------------------------------------------
async function story(older, newer) {
  const web = (apk, f) => execFileSync('unzip', ['-p', apk, `assets/web/${f}`], { encoding: 'utf8', maxBuffer: 1e8 }), version = (apk) => web(apk, 'src/version.js').match(/VERSION = '([^']+)'/)[1], WAS = version(older), IS = version(newer), FORM = +web(newer, 'src/career.js').match(/\bVERSION = (\d+)/)[1];
  if (WAS === IS) stop('i due pacchetti hanno le stesse pagine', `${older} and ${newer} both have the page ${WAS}`); say(`from the page ${WAS} (${older.split('/').at(-1)}) to the page ${IS}`);
  const tools = `${process.env.ANDROID_HOME}/build-tools`, aapt = fs.readdirSync(tools).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1), name = (apk) => execFileSync(`${tools}/${aapt}/aapt2`, ['dump', 'packagename', apk], { encoding: 'utf8' }).trim();
  pack = name(newer); if (name(older) !== pack) stop('i due pacchetti sono di due app diverse', `${name(older)} and ${pack}: a phone would keep both`);
  // A phone that stays awake, and that does not cover the game with its own explanations.
  for (const l of ['settings put secure immersive_mode_confirmations confirmed', 'svc power stayon true', `pm uninstall ${pack}`]) await sh(l); heart = await system();

  // ---- before: the older one, and a first day in it
  let given = await put(older); if (!given.ok) stop('la versione vecchia non si installa', given.said); const first = await about();
  // The light picture, that on a phone without a graphics card is the only one that can be waited for: as if he had chosen it already. There is no boxer in here: everything else is played.
  await sh(`run-as ${pack} sh -c 'mkdir -p files && cat > files/career.json'`, { input: '{"v":3,"set":{"quality":1}}' });
  const slow1 = await open('la versione vecchia non arriva al titolo', 'the older app'), env = await tell(() => gong.env().version); if (env !== WAS) stop('la versione vecchia non mostra le sue pagine', `the older app shows the page ${env}, and in its package there is ${WAS}`);
  await go('nella versione vecchia non si crea il pugile', 'the page of the new boxer', '[data-a="gong"]', 150, at, 'create');
  await go('nella versione vecchia non si crea il pugile', 'the left-handed guard', '[data-a="guard"][data-v="1"]', 60, () => !!document.querySelector('[data-a="guard"][data-v="1"].on')); // whatever is not as it comes: that is what can be lost without anybody noticing
  await tell((name) => { const i = document.querySelector('[data-i="name"]'); i.value = name; i.dispatchEvent(new Event('input', { bubbles: true })); }, NAME);
  await go('nella versione vecchia non si crea il pugile', 'the first lesson', '[data-a="born"]', 240, () => gong.career.started && gong.mode === 'lesson'); await go('nella versione vecchia non si arriva al menu', 'the lesson is put off', '[data-a="lessonSkip"]', 150, at, 'home');
  await go('nella versione vecchia non si arriva alla carriera', 'the page of the career', '[data-a="career"]', 150, at, 'career'); await ring('nella versione vecchia l\'incontro non comincia', 'the first fight'); say('the first fight has begun');
  // His hands are true touches. The other one is at the end of his strength from the beginning, and ours never gets tired: here what counts is what a fight leaves in the career. If in two minutes no glove has arrived, the fight is ended by hand, and this is written.
  const bell = Date.now(); let blows = 0, hand = false;
  await until('nella versione vecchia l\'incontro non finisce', 'the end of the first fight', 300, () => gong.mode === 'result', async () => {
    if (await page.ask(() => { const m = gong.bout?.match; if (!m || gong.over) return false; if (gong.mode === 'corner') gong.leaveCorner('water'); m.p.hp = m.p.max; if (m.phase === 'fight') { m.f.hp = 1; m.f.downsRound = 2; } return true; })) { if (since(bell) < 120) await page.touch(blows++ % 2 ? 0.28 : 0.72, 0.5); else if (!hand) { await page.ask(() => { gong.bout.match.finish('p', 'KO'); }); hand = true; } }
  });
  let s = await save(); if (s.fights !== 1 || s.rec.w !== 1) stop('nella versione vecchia l\'incontro non è entrato nella carriera', `fights ${s.fights}, won ${s.rec.w}`); note('il primo incontro', `vinto dopo ${since(bell)} s, ${hand ? `chiuso a mano: in due minuti, con ${blows} tocchi, nessun pugno ha fatto cadere l'avversario` : `con i pugni (${blows} tocchi)`}`);
  await go('nella versione vecchia non si torna alla carriera', 'back to the career', '[data-a="after"]', 150, at, 'career');
  await go('la versione vecchia non chiede l\'età', 'the age', '.modal.prv [data-v="say:child"]', 150, () => { try { return JSON.parse(localStorage.getItem('oath-privacy')).age === 'child'; } catch { return false; } });
  await go('nella versione vecchia non si torna al menu', 'the main page', '.head [data-a="hub"]', 150, at, 'home'); await go('nella versione vecchia non si apre il negozio', 'the shop', '[data-a="shop"]', 150, at, 'shop'); const had = (await save()).purse;
  await go('nella versione vecchia non si compra niente', 'the shorts of the shop', '[data-a="slot"][data-v="shorts"]', 150, () => !!document.querySelector('[data-page="shop"][data-slot="shorts"]')); await go('nella versione vecchia non si compra niente', 'a pair is tried on', `[data-a="try"][data-v="${SHORTS}"]`, 150, (id) => !!document.querySelector(`[data-a="buy"][data-v="${id}"]`), SHORTS);
  await go('nella versione vecchia non si compra niente', 'it is bought', `[data-a="buy"][data-v="${SHORTS}"]`, 60, (id) => gong.career.s.own.includes(id), SHORTS); s = await save(); if (!(s.purse > 0 && s.purse < had) || s.gear.shorts !== SHORTS) stop('nella versione vecchia non si compra niente', `coins ${had} and then ${s.purse}, shorts ${s.gear.shorts}`);
  await go('nella versione vecchia non si torna al menu', 'the main page', '.head [data-a="hub"]', 150, at, 'home'); await go('nella versione vecchia non si aprono le opzioni', 'the options', '[data-a="options"]', 150, () => !!document.querySelector('[data-a="set:blood"]'));
  if ((await save()).set.blood) stop('nella versione vecchia l\'opzione era già cambiata', 'the blood is on before anybody has asked for it'); await go('nella versione vecchia non si cambia un\'opzione', 'an option', '[data-a="set:blood"][data-v="1"]', 60, () => gong.career.s.set.blood === true);
  await go('nella versione vecchia non si torna al menu', 'the main page', '.head [data-a="hub"]', 150, at, 'home'); await still(8); await shot('51-prima-dell-aggiornamento');
  // The career is a file that the app writes at once. The answer about the age is in the memory of the page, and a web view takes its time to write that down (a minute or more): who updates his app has answered long before.
  const t = Date.now(); let deep = false; while (!deep && since(t) < 240 && Date.now() < end) { deep = (await memory()).includes('"age":"child"'); if (!deep) await nap(3000); } note('la risposta sull\'età era sul disco', deep ? `dopo ${since(t)} s sulla pagina del menu` : `non trovata in ${since(t)} s: si va avanti lo stesso`);
  const mind = await save(), told = await age(), kept = await drawers(), before = await aside('la versione vecchia non salva', (x) => lost(mind, x).length === 0); fs.writeFileSync(`${OUT}/prima.json`, before.text); note('prima', person(before.s, told)); page.close();

  // ---- the update
  given = await put(newer, true);
  if (!given.ok) stop(/UPDATE_INCOMPATIBLE|signatures/i.test(given.said) ? 'il telefono rifiuta la nuova sopra la vecchia: non hanno la stessa chiave' : 'la versione nuova non si installa sopra la vecchia', given.said);
  const then = await about(); if (first.first && then.last) fact('messa sopra, senza togliere l\'altra', 'non è stata messa sopra: per il telefono è un\'altra installazione', then.first === first.first && then.last > first.last, `installata ${then.first}, aggiornata ${then.last}`); else note('messa sopra, senza togliere l\'altra', 'questo telefono non dice le date'); note('numero di versione', `${first.version} e poi ${then.version}`);
  fact('il file della carriera non è stato toccato', 'il file della carriera non è più quello', (await disk()) === before.text);

  // ---- after: the same person?
  const slow2 = await open('dopo l\'aggiornamento il gioco non arriva al titolo', 'the new app'), now = await tell(() => gong.env().version); fact('le pagine sono quelle nuove', 'le pagine non sono quelle nuove', now === IS, `erano ${WAS}, ora ${now}`);
  // Two memories hold the career, the file of the app and the one of the page, and the game takes the one that is further on: if the new app no longer read its file, the page could find him all the same and nobody would notice, until the day in which a phone empties the memory of the page. It depends on whether the web view has already written its last saves down, which is a matter of minutes: so the file is asked for by itself.
  fact('l\'app ha dato alle sue pagine la carriera che era sul disco', 'l\'app non ha dato alle sue pagine la carriera che era sul disco', !lost(before.s, JSON.parse((await tell(() => window.__oathHost?.save)) || 'null')).length);
  const seen = await save(), knows = await age(), left = lost(before.s, seen), late = night(before.s, seen), midnight = () => note('è passata la mezzanotte', 'i conti del giorno ricominciano e le missioni fatte vengono pagate'); note('dopo', person(seen, knows)); if (late) midnight();
  for (const [yes, no, f, paid] of [['stesso nome', 'il nome non è più quello', (x) => x.name], ['stessi incontri', 'gli incontri non tornano', (x) => x.fights], ['stesse vittorie', 'le vittorie non tornano', (x) => x.rec.w], ['stesse monete', 'le monete non tornano', (x) => x.purse, 1], ['stesse gemme', 'le gemme non tornano', (x) => x.gems, 1],
    ['quello che ha comprato è suo e lo indossa', 'quello che ha comprato non è più suo, o non lo indossa', (x) => (x.own.includes(SHORTS) ? x.gear.shorts : '')], ['stessa opzione', 'l\'opzione è tornata indietro', (x) => (x.set.blood ? 'sangue acceso' : 'sangue spento')]]) { const a = f(before.s), b = f(seen); fact(yes, no, a === b || (late && !!paid && b > a), a === b ? b : `era ${word(a)}, ora ${word(b)}`); }
  fact('del salvataggio non manca niente', 'nel salvataggio qualcosa non torna', left.length === 0, left.length ? left.slice(0, 12).map(([k, a, b]) => `${k} era ${JSON.stringify(a)}, ora ${b === undefined ? 'non c\'è' : JSON.stringify(b)}`).join('; ').slice(0, 900) : 'confrontato voce per voce'); fact('la risposta sull\'età c\'è ancora', 'la risposta sull\'età si è persa', knows === told && told === 'child', knows || 'nessuna');
  const away = await drawers().then((l) => kept.filter((k) => !l.includes(k))); note('i cassetti della memoria della pagina', `${kept.join(', ')}: ${away.length ? `non ci sono più ${away.join(', ')}` : 'ci sono tutti'}`); if (!seen.name) stop('dopo l\'aggiornamento la carriera non c\'è più', 'the new app begins with nobody');

  await go('dopo l\'aggiornamento non si arriva al menu', 'the main page', '[data-a="gong"]', 150, at, 'home'); await still(8); await shot('52-dopo-l-aggiornamento');
  await until('dopo l\'aggiornamento il gioco non guarda la risposta sull\'età', 'what is asked about the age', 90, () => gong.host.privacy.done || !!document.querySelector('.modal.prv')); await still(4); fact('l\'età non viene chiesta di nuovo', 'l\'età viene chiesta di nuovo', !(await tell(() => !!document.querySelector('.modal.prv'))) && (await age()) === 'child');
  await go('dopo l\'aggiornamento non si arriva alla carriera', 'the page of the career', '[data-a="career"]', 150, at, 'career'); await ring('dopo l\'aggiornamento un incontro non comincia', 'the next fight'); const clock = await tell(() => gong.bout.match.time); await until('dopo l\'aggiornamento l\'incontro è fermo', 'the clock of the next fight', 60, (c) => gong.bout.match.time < c, null, clock); fact('il gioco continua: un altro incontro comincia', '', true);
  const after = await aside('la versione nuova non salva', (x) => x.n > before.s.n); fs.writeFileSync(`${OUT}/dopo.json`, after.text); const less = lost(before.s, after.s).filter(([k]) => !/^(at|fight)\b/.test(k)); // he may have travelled, and the fight that has just begun is put aside
  fact('il salvataggio sul disco è quello nuovo', 'il salvataggio sul disco non è come deve essere', after.s.v === FORM && after.s.born === before.s.born && less.length === 0, `forma ${after.s.v} (prima ${before.s.v}), scritto ${after.s.n} volte (prima ${before.s.n})${less.length ? `; non tornano: ${less.map(([k]) => k).join(', ')}` : ''}`); if (!late && night(before.s, after.s)) midnight();
  note('apertura', `${slow1} s la vecchia, ${slow2} s la nuova, su un telefono finto senza scheda grafica`); return `dalla pagina ${WAS} alla ${IS}: è la stessa persona (${person(seen, knows)}); l'età non viene chiesta di nuovo e un altro incontro comincia`;
}

async function main() {
  if (!globalThis.WebSocket) { if (process.execArgv.includes('--experimental-websocket')) { console.log('::error::This Node has no WebSocket: 20.10 or newer'); return 1; } return spawnSync(process.execPath, ['--experimental-websocket', ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1; } // Node 20 has it only for who asks
  end = T0 + (+process.argv[2] || 2100) * 1000; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(PICTURES, { recursive: true });
  const one = (d, x) => { try { return fs.readdirSync(`${APKS}/${d}`).filter((f) => f.endsWith(x)).map((f) => `${APKS}/${d}/${f}`)[0]; } catch { return ''; } }, older = one('older', '.apk'), newer = one('debug', '-debug.apk'); let line = '', log = null, halt = '';
  const short = (x) => (`${x}`.length > 110 ? `${`${x}`.slice(0, 107)}...` : x), missing = () => [halt, ...facts.filter((f) => f.ok === false).map((f) => `${f.what}${f.more === '' ? '' : ` (${short(f.more)})`}`)].filter(Boolean).join('; ');
  try {
    if (!newer || !older) stop(`manca il pacchetto della versione ${newer ? 'vecchia' : 'nuova'}`, newer ? 'the older app is not there: bash ci/older.sh' : 'the copy to try is not there: ./gradlew assembleDebug');
    await adb(['logcat', '-c']); log = spawn('adb', ['logcat', '-v', 'time'], { stdio: ['ignore', fs.openSync(LOG, 'w'), 'ignore'] }); log.on('error', () => {}); line = await story(older, newer);
  } catch (e) {
    halt = e.no || 'la prova si è rotta'; console.log(`::error::The update: ${String(e instanceof Stop ? e.message : e.stack).replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 1200)}`); const phone = await ill(await shot('59-aggiornamento-errore')); if (phone) { halt += `; ${phone}`; say(phone); } await disk().then((t) => t && fs.writeFileSync(`${OUT}/ultimo.json`, t), () => {});
    try { console.log(fs.readFileSync(LOG, 'utf8').split('\n').filter((l) => /[ /](Oath|AndroidRuntime) *[(:]|ActivityManager.*(ANR|Process .*died|Killing)/.test(l)).slice(-60).join('\n')); } catch { /* no log: it had not begun */ }
  } finally { page?.close(); log?.kill(); }
  const bad = missing(); if (halt) facts.push({ what: 'la prova si è fermata qui', ok: false, more: halt }); else if (bad) console.log(`::error::After the update something is missing: ${bad.replace(/%/g, '%25').slice(0, 1200)}`);
  fs.writeFileSync(`${OUT}/aggiornamento.txt`, facts.map((f) => `${f.ok === undefined ? '  ' : f.ok ? 'sì' : 'NO'}  ${f.what}${f.more === '' ? '' : `: ${f.more}`}\n`).join('')); fs.writeFileSync(`${OUT}/numbers.txt`, `aggiornamento fatto davvero | ${bad ? `**non riuscito**: ${bad.replaceAll('|', '/').slice(0, 600)}` : line}\n`);
  say(bad ? `NO: ${bad}` : line); return bad ? 1 : 0;
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main());
