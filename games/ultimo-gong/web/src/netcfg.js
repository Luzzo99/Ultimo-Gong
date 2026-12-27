import { shell } from './bridge.js';
import { OWNER } from './owner.js';

// Where the rooms of the friendly matches are: the address of the server in server/, as wss://name.somewhere. Empty: there
// is no server yet, and the game does not offer them.
export const SERVER = '';

// Who brings the advertising (ads.js). Empty: nobody, and the game shows none. 'ca-pub-…': an AdSense account that Google has approved for games, where the message that asks for consent in Europe is set up too.
export const ADS = '';

/** What a link says, only on a computer of one's own: nowhere else can it choose anything, and never inside an app, where the page is on a localhost of its own. */
const mine = (where, k) => (!shell.inside && /^(localhost|127\.0\.0\.1|\[::1\]|gong\.localhost)$/.test(where?.hostname) ? new URLSearchParams(where.search).get(k) : null);
/** The server in use. For trying: ?server=ws://127.0.0.1:8787. */
export function serverUrl(where = location) { return mine(where, 'server') || SERVER; }
/** The advertising in use. For trying: ?ads=prova, that only pretends. */
export function adsId(where = globalThis.location) { return mine(where, 'ads') === 'prova' ? 'prova' : ADS; }
/** The address that a friend can open: this page or, inside an app, whose page nobody else can reach, the public one of the game. '': there is none. */
export function pageUrl(here = globalThis.location?.href || '') { return shell.inside ? OWNER.site : here; }
