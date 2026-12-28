import { shell } from './bridge.js';
import { OWNER } from './owner.js';

// Where the rooms of the live fights between two friends are: the address of the server in server/, as wss://name.somewhere. Empty: there is no server yet, and the game does not offer them.
// This line alone switches on nothing else: no account, no shop, no money.
export const SERVER = '';

// Whether that same server is asked for the accounts too: the training sessions online, Coins and gems, the shop «Vetrina online», what is bought. false: none of it is shown and none of it is asked for, whatever SERVER says.
// true only when the pages of the law are ready (owner.js) and the owner wants it.
export const ACCOUNTS = false;

// Who brings the advertising (ads.js). Empty: nobody, and the game shows none. 'ca-pub-…': an AdSense account that Google has approved for games, where the message that asks for consent in Europe is set up too.
export const ADS = '';

/** What a link says, only on a computer of one's own: nowhere else can it choose anything, and never inside an app, where the page is on a localhost of its own. */
const mine = (where, k) => (!shell.inside && /^(localhost|127\.0\.0\.1|\[::1\]|gong\.localhost)$/.test(where?.hostname) ? new URLSearchParams(where.search).get(k) : null);
/** The server in use, for the live fights. For trying: ?server=ws://127.0.0.1:8787, that has the accounts too; with &accounts=no after it, the live fights alone. ?server=no: as if there were none. */
export function serverUrl(where = location, server = SERVER) { const own = mine(where, 'server'); return own === 'no' ? '' : own || server; }
/** The same server where the accounts are kept, or '' while they are not offered. */
export function accountsUrl(where = location, server = SERVER, accounts = ACCOUNTS) { const at = serverUrl(where, accounts ? server : ''); return mine(where, 'accounts') === 'no' ? '' : at; }
/** The advertising in use. For trying: ?ads=prova, that only pretends. */
export function adsId(where = globalThis.location) { return mine(where, 'ads') === 'prova' ? 'prova' : ADS; }
/** The address that a friend can open: this page or, inside an app, whose page nobody else can reach, the public one of the game. '': there is none. */
export function pageUrl(here = globalThis.location?.href || '') { return shell.inside ? OWNER.site : here; }
