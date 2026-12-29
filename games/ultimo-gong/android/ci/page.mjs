// page.mjs: the page of an app on the phone, asked and touched from outside with the protocol of Chrome (chromedevtools.github.io/devtools-protocol). Only a build for whoever makes the game lets it in: WebView.setWebContentsDebuggingEnabled. The app does not know, and no package of other people is needed: the WebSocket is Node's own.
const inTime = (p, seconds, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what}: no answer in ${seconds} s`)), seconds * 1000); })]).finally(() => clearTimeout(t)); };

export class Page {
  #line = null; #n = 0; #waits = new Map();
  /** door(): the address where the web views of the app are listed, http://127.0.0.1:port; it throws when there is no app. ours: how the address of the page of the game begins, because the advertisements have web views of their own. */
  constructor(door, ours) { this.door = door; this.ours = ours; }

  /** A line that has fallen (the page was thrown away, or the app closed) is taken up again by the next question. */
  async #open() {
    if (this.#line?.readyState === 1) return this.#line; const at = await this.door(), list = await (await fetch(`${at}/json/list`, { signal: AbortSignal.timeout(15000) })).json(), one = list.find((x) => x.type === 'page' && x.url.startsWith(this.ours)); if (!one) throw new Error(`the page of the game is not there yet (${list.length} others)`);
    const w = new WebSocket(`${at.replace(/^http/, 'ws')}/devtools/page/${one.id}`); await inTime(new Promise((ok, no) => { w.onopen = ok; w.onerror = () => no(new Error('the page does not let anybody in')); }), 15, 'the line to the page');
    w.onmessage = ({ data }) => { const m = JSON.parse(data), f = this.#waits.get(m.id); this.#waits.delete(m.id); f?.(m); }; w.onclose = () => { for (const f of this.#waits.values()) f({ error: { message: 'the page has gone' } }); this.#waits.clear(); }; return (this.#line = w);
  }
  close() { this.#line?.close(); this.#line = null; }

  async send(method, params = {}, seconds = 90) {
    const w = await this.#open(), id = ++this.#n, m = await inTime(new Promise((ok) => { this.#waits.set(id, ok); w.send(JSON.stringify({ id, method, params })); }), seconds, method).finally(() => this.#waits.delete(id)); if (m.error) throw new Error(`${method}: ${m.error.message}`); return m.result;
  }
  /** f runs in the page, and sees nothing of here but args. What it gives back is copied. */
  async ask(f, ...args) { const { result, exceptionDetails: e } = await this.send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true }); if (e) throw new Error(`in the page: ${(e.exception?.description || e.text).split('\n')[0]}`); return result.value; }
  /** A finger, down and up at once. x, y: shares of the glass. It comes from the web view and not from the system, that would close an app too slow to take it. The two halves leave together: a page that draws twice a second would answer the first so late that the tap became a finger held down. */
  async touch(x, y) { const at = await this.ask((x, y) => [{ x: innerWidth * x, y: innerHeight * y }], x, y); await Promise.all([['touchStart', at], ['touchEnd', []]].map(([type, touchPoints]) => this.send('Input.dispatchTouchEvent', { type, touchPoints }))); }
}
