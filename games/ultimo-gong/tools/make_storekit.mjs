// Writes ios/OathOfTheRing.storekit: the counter of the till with which Xcode pretends to be the App Store, so that a purchase can be tried on a Mac without an account and without money.
// What is on it, and for how much, is in server/config.js; how a product begins is in ios/Config/App.xcconfig. Usage: node tools/make_storekit.mjs, after touching either of the two.
// With --list it only prints them: they are the products to make in App Store Connect.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../server/config.js';
import { ware } from '../web/src/wares.js';

export const FILE = new URL('../ios/OathOfTheRing.storekit', import.meta.url);
const M = CONFIG.market, BASE = new URL('../ios/Config/App.xcconfig', import.meta.url);
/** What costs real money in the shops. The server says it (market.till); as long as it does not, it is this. */
const TILL = M.till || [...M.gems, ...M.coins].map((p) => p.id).concat('noads', 'pk_casa', 'pk_pro', 'pk_elite', 'k_complete', 'wo_tempesta', 'wo_corallo', 'wo_meridiana', 'vulcano', 'falco', 'nessuno', 'diamante');
const many = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' });

/** The words of a product, and whether it is used up: Apple leaves 30 letters for the name and 45 for the rest. */
function words(id) {
  const g = M.gems.find((p) => p.id === id), c = M.coins.find((p) => p.id === id), w = ware(id);
  if (g) return { name: `${many(g.gems)} gemme`, say: `Pacchetto ${g.name}`, once: false, eur: g.eur };
  if (c) return { name: `${many(c.coins)} Coins`, say: 'Per comprare nel negozio del gioco', once: false, eur: c.eur };
  if (id === M.noads.id) return { name: 'Senza pubblicità', say: 'Niente annunci tra un incontro e l’altro', once: true, eur: M.noads.eur };
  const say = { fighter: 'Un pugile nuovo, tuo per sempre', kit: 'Tutte le qualità del 20% più alte' }[w.kind] || w.say;
  return { name: w.kind === 'outfit' ? `Completo ${w.name}` : w.name, say, once: true, eur: (M.prices[id] || M.prices[w.tier] || M.prices[w.kind]).eur };
}

/** [{ id, product, name, say, once, eur }] with the bundle id that is written in App.xcconfig. */
export function products() {
  const bundle = /^OATH_BUNDLE_ID\s*=\s*(\S+)/m.exec(fs.readFileSync(BASE, 'utf8'))[1];
  return TILL.map((id) => ({ id, product: `${bundle}.${id}`, ...words(id) }));
}

/** The whole file, as text. The numbers inside come from the names: the same till always gives the same file. */
export function made() {
  const number = (t) => createHash('sha256').update(t).digest('hex').slice(0, 8).toUpperCase();
  return JSON.stringify({
    appPolicies: { eula: '', policies: [{ locale: 'it', policyText: '', policyURL: '' }] },
    identifier: number('OathOfTheRing'), nonRenewingSubscriptions: [],
    products: products().map((p) => ({
      displayPrice: (p.eur / 100).toFixed(2), familyShareable: false, internalID: number(p.id),
      localizations: [{ description: p.say, displayName: p.name, locale: 'it' }],
      productID: p.product, referenceName: p.id, type: p.once ? 'NonConsumable' : 'Consumable',
    })),
    settings: { _failTransactionsEnabled: false, _locale: 'it', _storefront: 'ITA', _storeKitErrors: [], _timeRate: 0 },
    subscriptionGroups: [], version: { major: 4, minor: 0 },
  }, null, 2) + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--list')) for (const p of products()) console.log([p.product, p.once ? 'non-consumable' : 'consumable', `${(p.eur / 100).toFixed(2)} EUR`, p.name, p.say].join(' | '));
  else { fs.writeFileSync(FILE, made()); console.log(`${products().length} products`); }
}
