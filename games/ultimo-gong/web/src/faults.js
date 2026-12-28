// The last faults of the game, kept on this device for the report «Prova di fluidità»: when, what and where, five of them and no more. Nothing is sent anywhere: whoever plays reads them, and copies them if he wants to.
const KEY = 'oath-faults', MOST = 5;
const read = (box) => { try { const a = JSON.parse(box().getItem(KEY)); return Array.isArray(a) ? a.filter((x) => x && typeof x.what === 'string' && typeof x.where === 'string' && Number.isFinite(x.at)).slice(-MOST) : []; } catch { return []; } };
/** The first place of our own files in the lines of an error, without the address of the site: «main.js:120». */
const place = (stack, file, line) => { const m = /([\w.-]+\.m?js)(?:\?[^:\s)]*)?:(\d+)/.exec(String(stack || '')); return m ? `${m[1]}:${m[2]}` : file ? `${String(file).split(/[?#]/)[0].split('/').pop() || '?'}:${line || 0}` : '?'; };

export class Faults {
  /** box: () => where they are kept; it may not be there. hide: () => the words that must never be in one: the name that he has chosen. */
  constructor({ box = () => localStorage, hide = () => [], now = () => Date.now() } = {}) { Object.assign(this, { box, hide, now, list: null }); }
  /** The last ones, the newest first. */
  get last() { return (this.list ||= read(this.box)).slice().reverse(); }
  /** One more. e: an Error, or whatever was thrown. The same one again only counts: a fault at every picture does not push the others out. */
  keep(e, file = '', line = 0) {
    this.list ||= read(this.box); let what = (e && e.message !== undefined ? `${e.name || 'Error'}: ${e.message}` : String(e ?? '?')).replace(/https?:\/\/\S+/g, (u) => u.split(/[?#]/)[0].split('/').pop() || '…').replace(/\s+/g, ' ').trim();
    for (const w of this.hide()) if (w && w.trim().length > 1) what = what.split(w).join('…');
    const x = { at: this.now(), what: what.slice(0, 140) || '?', where: place(e && e.stack, file, line), n: 1 }, i = this.list.findIndex((o) => o.what === x.what && o.where === x.where);
    if (i >= 0) x.n = (this.list.splice(i, 1)[0].n || 1) + 1; this.list.push(x); this.list = this.list.slice(-MOST);
    if (x.n < 4 || !(x.n % 100)) try { this.box().setItem(KEY, JSON.stringify(this.list)); } catch { /* no room, or private mode: only until the game is closed */ } // one at every picture must not write at every picture
  }
  /** From now on: what nobody caught, a promise that failed, and what the game caught and wrote in the console (a picture that could not be drawn, a place that did not open). */
  watch(win = window, out = console) {
    win.addEventListener('error', (ev) => { if (ev.error || ev.message) this.keep(ev.error || ev.message, ev.filename, ev.lineno); });
    win.addEventListener('unhandledrejection', (ev) => this.keep(ev.reason));
    const was = out.error; out.error = (...a) => { try { this.keep(a.find((x) => x instanceof Error) || a.map(String).join(' ')); } catch { /* the console must work all the same */ } was.apply(out, a); }; return this;
  }
}
