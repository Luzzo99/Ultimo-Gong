// What is still missing before the game can go in the shops of the apps: one line for each thing, and where it goes. It reads only the files of the project; what is secret is not in there, and is told apart.
// Usage: node tools/ready.mjs. It ends with 1 while something is missing.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { header, IMAGES, LANGS, off, TAKEN, TEXTS, version } from './store_rules.mjs';

const ROOT = new URL('../', import.meta.url), TRIAL = '3940256099942544', APP = /^ca-app-pub-\d{16}~\d{10}$/, UNIT = /^ca-app-pub-\d{16}\/\d{10}$/, NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i, HTTPS = /^https:\/\/[^\s/]+\.[^\s/]+/;
/** The text of a file of the project, or null if it is not there. */
const disk = (f) => { try { return fs.readFileSync(new URL(f, ROOT), 'utf8'); } catch { return null; } };
/** What a picture is, or null if there is none: see header() in store_rules.mjs. A file that is no PNG is { w: 0 }. */
const picture = (f) => { let b; try { b = fs.readFileSync(new URL(f, ROOT)); } catch { return null; } return header(b) || { w: 0, h: 0, type: -1, bytes: b.length }; };
/** `KEY = value` or `key=value`, one to a line; of a page of JavaScript, `key: 'value'` or `const KEY = 'value'`. */
const line = (t, k) => (t || '').match(new RegExp(`^[ \\t]*${k.replace(/\./g, '\\.')}[ \\t]*=[ \\t]*(.*)$`, 'm'))?.[1].replace(/^"(.*?)".*$/, '$1').replace(/\s+(#|\/\/).*$/, '').trim() || '', word = (t, k) => (t || '').match(new RegExp(`(?:^|[\\s{,])(?:const )?${k}(?: = |: )'([^']*)'`, 'm'))?.[1] || '';

/** [what is missing, where it goes], for each thing. read(path): the text of a file, or null; size(path): what a picture is, or null. */
export function missing(read = disk, size = picture) {
  const out = [], say = (ok, what, where) => { if (!ok) out.push([what, where]); return ok; }, owner = read('web/src/owner.js'), net = read('web/src/netcfg.js'), O = (k) => word(owner, k), W = 'web/src/owner.js';
  say(O('name'), 'Il nome di chi pubblica il gioco, persona o società', `${W}, name`); say(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(O('email')), 'L’email per le domande su dati e acquisti', `${W}, email`); say(O('address'), 'L’indirizzo postale di chi vende', `${W}, address`); say(O('phone'), 'Il telefono di chi vende', `${W}, phone`); say(O('vat'), 'La partita IVA o il codice fiscale', `${W}, vat`);
  say(HTTPS.test(O('site')), 'L’indirizzo pubblico del gioco, per i link delle sfide', `${W}, site`); say(HTTPS.test(O('policy')), 'L’indirizzo dell’informativa sulla privacy, cioè quello del server con /privacy', `${W}, policy`); say(HTTPS.test(O('terms')), 'L’indirizzo delle condizioni, cioè quello del server con /termini', `${W}, terms`); say(HTTPS.test(O('support')), 'L’indirizzo della pagina di aiuto, cioè quello del server con /supporto', `${W}, support`);
  say(/^\d{4}-\d\d-\d\d$/.test(O('published')), 'Il giorno in cui le pagine della legge vanno online, come 2027-01-31', `${W}, published`); for (const [k, what] of [['answer', 'Entro quanti giorni si risponde a chi scrive'], ['notice', 'Quanti giorni prima si dice che le parti online chiudono'], ['stats', 'Per quanti mesi Google Analytics tiene le statistiche, 2 o 14'], ['books', 'Per quanti anni si tengono i documenti delle vendite, lo sa il commercialista']]) say(/^\d+$/.test(O(k)), what, `${W}, ${k}`);
  say(O('checked') === 'yes', 'La rilettura delle pagine della legge da parte di un avvocato: finché manca c’è scritto che sono una bozza', `${W}, checked`);
  for (const [f, k] of [['server/legale/privacy.html', 'name'], ['server/legale/termini.html', 'email']]) say(read(f)?.includes('Oath of the Ring') && (!O(k) || read(f).includes(O(k).replace(/&/g, '&amp;'))), `La pagina ${f} con i dati di adesso`, 'node tools/make_legal.mjs'); say(/^google\.com, pub-\d{16}, DIRECT/m.test(read('server/legale/app-ads.txt') || ''), 'La riga di AdMob che dice chi può vendere la pubblicità del gioco', 'server/legale/app-ads.txt');
  say(/^wss:\/\/[^\s/]+\.[^\s/]+/.test(word(net, 'SERVER')), 'L’indirizzo del server', 'web/src/netcfg.js, SERVER'); const trade = /^export const ACCOUNTS = true;/m.test(net || ''); say(trade, 'L’accensione di account, negozio online e acquisti: finché è spenta il gioco non ne parla', 'web/src/netcfg.js, ACCOUNTS');
  say(trade, 'Un’informativa e delle condizioni senza account e acquisti, se le app escono con quelli spenti: i testi di adesso, che nelle app si leggono, ne parlano', 'web/src/legal.js, poi node tools/make_legal.mjs');

  // the numbers of AdMob: those that Google gives to everybody for trying must never go in a shop
  const id = (v, form, what, where) => say(form.test(v) && !v.includes(TRIAL), v.includes(TRIAL) ? `${what}: adesso c’è quello di prova di Google` : v ? `${what}: «${v}» non è scritto bene` : what, where), bundle = (v, what, where) => say(NAME.test(v) && !/^com\.example\b/.test(v), v ? `${what}: adesso c’è «${v}»` : what, where), rewards = [];
  const A = 'ios/Config/App.xcconfig', R = 'ios/Config/Release.xcconfig', a = read(A), r = read(R), G = 'android/gradle.properties', g = read(G); if (say(a !== null && r !== null, 'L’app per iPhone', 'ios/')) {
    bundle(line(a, 'OATH_BUNDLE_ID'), 'Il nome definitivo dell’app per iPhone (bundle id)', `${A}, OATH_BUNDLE_ID`); say(/^[A-Z0-9]{10}$/.test(line(a, 'DEVELOPMENT_TEAM')), 'Il Team ID di Apple', `${A}, DEVELOPMENT_TEAM`); id(line(r, 'OATH_ADMOB_APP'), APP, 'AdMob per iPhone, l’app', `${R}, OATH_ADMOB_APP`); id(line(r, 'OATH_AD_INTER'), UNIT, 'AdMob per iPhone, l’annuncio dopo gli incontri', `${R}, OATH_AD_INTER`); if (id(line(r, 'OATH_AD_REWARD'), UNIT, 'AdMob per iPhone, il video con premio', `${R}, OATH_AD_REWARD`)) rewards.push(line(r, 'OATH_AD_REWARD')); if (line(r, 'OATH_AD_BANNER')) id(line(r, 'OATH_AD_BANNER'), UNIT, 'AdMob per iPhone, la striscia', `${R}, OATH_AD_BANNER (si può anche lasciare vuoto)`);
    say(read('ios/UltimoGong/GoogleService-Info.plist') !== null, 'Il file di Firebase per iPhone', 'ios/UltimoGong/GoogleService-Info.plist');
  }
  if (say(g !== null, 'L’app per Android', 'android/')) {
    bundle(line(g, 'oath.applicationId'), 'Il nome definitivo dell’app per Android (pacchetto)', `${G}, oath.applicationId`); id(line(g, 'oath.admob.app'), APP, 'AdMob per Android, l’app', `${G}, oath.admob.app`); id(line(g, 'oath.admob.inter'), UNIT, 'AdMob per Android, l’annuncio dopo gli incontri', `${G}, oath.admob.inter`); if (id(line(g, 'oath.admob.reward'), UNIT, 'AdMob per Android, il video con premio', `${G}, oath.admob.reward`)) rewards.push(line(g, 'oath.admob.reward')); if (line(g, 'oath.admob.banner') !== 'no') id(line(g, 'oath.admob.banner'), UNIT, 'AdMob per Android, la striscia', `${G}, oath.admob.banner (oppure no)`);
    say(read('android/app/google-services.json') !== null, 'Il file di Firebase per Android', 'android/app/google-services.json'); const k = read('android/keystore.properties'); say(k !== null && ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'].every((x) => line(k, x)), 'La chiave con cui si firma l’app per Android', 'android/keystore.properties, partendo da keystore.properties.example');
  }

  const S = 'server/wrangler.toml', s = read(S), V = (k) => line(s, k), same = (k, is, what) => say(V(k) && (!is || V(k) === is), V(k) ? `${what}: «${V(k)}» non è quello dell’app` : what, `${S}, [vars], ${k}`); if (say(s !== null, 'Il server', 'server/')) {
    same('APPLE_BUNDLE', line(a, 'OATH_BUNDLE_ID'), 'Il nome dell’app per iPhone, per controllare gli acquisti'); say(/^\d{6,}$/.test(V('APPLE_APP_ID')), 'Il numero dell’app in App Store Connect (Apple ID)', `${S}, [vars], APPLE_APP_ID`); same('APPLE_ISSUER', '', 'L’Issuer ID di App Store Connect'); same('APPLE_KEY_ID', '', 'Il Key ID della chiave per gli acquisti'); same('GOOGLE_PACKAGE', line(g, 'oath.applicationId'), 'Il nome dell’app per Android, per controllare gli acquisti');
    same('GOOGLE_PUSH_AUDIENCE', '', 'L’indirizzo a cui Google avvisa dei rimborsi (audience)'); same('GOOGLE_PUSH_EMAIL', '', 'L’email dell’account di servizio che manda gli avvisi di Google'); const units = V('ADMOB_UNITS'); say(units && !units.includes(TRIAL) && rewards.every((u) => units.includes(u.split('/')[1])), units.includes(TRIAL) ? 'I video con premio che il server riconosce: adesso ci sono quelli di prova di Google' : 'I video con premio che il server riconosce, quello di iPhone e quello di Android', `${S}, [vars], ADMOB_UNITS`); say(V('SANDBOX') !== '1', 'Gli acquisti di prova sono accettati: serve solo finché Apple controlla l’app, poi togli SANDBOX', `${S}, [vars], SANDBOX`);
  }

  // the page of Google Play: the texts, then the pictures. Those that are not needed count only if they are there
  const TITLES = { title: 'Il titolo', short: 'La descrizione breve', full: 'La descrizione lunga', notes: 'Le note della versione' }, TONGUE = { it: 'in italiano', en: 'in inglese' }, P = 'store/play'; for (const l of LANGS) for (const k in TEXTS) {
    const f = `${P}/${l}/${k}.txt`, w = (read(f) || '').trim(), n = [...w].length, what = `${TITLES[k]} per Google Play, ${TONGUE[l]}`; say(n && n <= TEXTS[k] && !/BOXING CHAMPION/i.test(w), !n ? what : n > TEXTS[k] ? `${what}: ${n} lettere, al massimo ${TEXTS[k]}` : `${what}: c’è un nome che non è quello del gioco`, f); say(!/\[(SE|IF) /.test(w), `${what}: le righe tra parentesi quadre. Ognuna resta senza parentesi, o se ne va, secondo quello che è acceso nella versione che si carica`, `${f}, parentesi`);
  }
  const now = version(read('web/src/version.js')), taken = (() => { try { return JSON.parse(read(`${P}/img/${TAKEN}`)) || {}; } catch { return {}; } })();
  const SHOTS = { icon: 'L’icona per Google Play', feature: 'L’immagine in evidenza per Google Play', phone: 'Le schermate del telefono per Google Play', wide: 'Le schermate con il telefono girato', tab7: 'Le schermate del tablet piccolo', tab10: 'Le schermate del tablet grande' }; for (const [k, R] of Object.entries(IMAGES)) {
    const l = R.files.map((f) => [f, size(`${P}/img/${f}`)]).filter((x) => x[1]), made = k === 'icon' ? 'python3 tools/build_icons.py' : `node tools/store_shots.mjs, ${k}`; say(l.length >= R.least, R.least > 1 ? `${SHOTS[k]}: ne servono almeno ${R.least}, ce ne sono ${l.length}` : SHOTS[k], `${P}/img, ${made}`); for (const [f, p] of l) { const why = off(p, R); say(!why, `${SHOTS[k]}, ${f}: ${why}`, `${P}/img/${f}, ${made}`); }
    const old = k === 'icon' ? [] : l.filter(([f]) => !now || taken[f] !== now); say(!old.length, `${SHOTS[k]}: ${old.length} su ${l.length} ${old.length > 1 ? 'sono' : 'è'} di un’altra versione del gioco, adesso è la ${now || 'versione senza nome'}`, `${P}/img, ${made}`);
  }
  return out;
}
/** What cannot be seen from here: it is secret, or it is on the site of somebody else. */
export const UNSEEN = [
  ['APPLE_KEY, il file .p8 di App Store Connect', 'cd server && npx wrangler secret put APPLE_KEY'], ['GOOGLE_KEY, la chiave JSON dell’account di servizio', 'cd server && npx wrangler secret put GOOGLE_KEY'], ['OWNER_KEY, una parola segreta tua di almeno 32 caratteri, per aiutare chi scrive', 'cd server && npx wrangler secret put OWNER_KEY'], ['Gli avvisi dei negozi e la conferma dei video, che devono arrivare al server', 'App Store Connect, Google Cloud e Play Console, AdMob: docs/NEGOZI.md'], ['I prodotti da vendere, con i prezzi di server/config.js', 'App Store Connect e Play Console'], ['I messaggi per il consenso in Europa e per il permesso di iPhone', 'AdMob, Privacy e messaggi'],
  ['Le schede «Privacy dell’app» e «Sicurezza dei dati», la fascia di età, i dati di chi vende', 'App Store Connect e Play Console, dalle bozze di docs/NEGOZI.md e store/play/risposte.md'],
  ['Le licenze che dai file non si possono provare, una per una', 'CREDITS.md, «Da confermare prima di pubblicare»'], ['Se il nome Oath of the Ring è già un marchio di qualcuno', 'i registri dei marchi, EUIPO e UIBM'],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const l = missing(), show = ([what, where]) => console.log(`- ${what} → ${where}`);
  if (l.length) { console.log(l.length === 1 ? 'Manca ancora una cosa:' : `Mancano ancora ${l.length} cose:`); l.forEach(show); } else console.log('Nei file del progetto c’è tutto.');
  console.log('\nDa qui non si vede, controlla tu:'); UNSEEN.forEach(show); process.exitCode = l.length ? 1 : 0;
}
