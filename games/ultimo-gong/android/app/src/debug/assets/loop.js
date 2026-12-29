// The «Game loop» of Firebase Test Lab (docs/TELEFONI-VERI.md), on the side of the page. Only in the copy to try: Loop.kt puts this text into the page once the game is ready, and then asks it things.
// It adds nothing to the game. It answers what the game asks, says where two thumbs go, and counts the pictures: gong.report() knows only those of the last fight, and nothing of the menu.
// Every answer is a plain object: whoever asks makes a text of it. Tried without a phone by tests/loop.test.mjs, and in a browser with the same thumbs.
(() => {
  const g = window.gong, S = g.stage, page = (s) => document.querySelector(s), r1 = (x) => Math.round(x * 10) / 10;
  if (window.oathLoop) return;

  // ---- the pictures, by what was on the screen ---------------------------------------------------------------
  // The time between one picture and the next, while the game stays in the same mode. A fight goes on over its corners: they are another mode, and not counted with it.
  // last: when the one before was drawn. 0: there is none to count from. What went by was a pause, a page behind another one, the graphics taken away by the phone, or the sums made here: of those nobody may say that a picture was slow.
  const seen = {}, all = {}, sum = {}, draw = S.render; let last = 0, was = '', from = 0, load = null, cuts = 0, off = false; // from: when a fight was asked for; load: how long it took to the first picture of the ring, ms; cuts: how many times the phone took the graphics away
  document.addEventListener('visibilitychange', () => { last = 0; });
  S.render = function (...a) {
    if (S.lost) { if (!off) cuts++; off = true; last = 0; return draw.apply(this, a); } off = false;
    const t = performance.now(), m = g.paused ? 'paused' : g.mode; if (m === was && last) { (seen[m] ||= []).push(t - last); (all[m] ||= []).push(t - last); sum[m] = (sum[m] || 0) + t - last; }
    if (load === null && from && (m === 'intro' || m === 'fight')) load = Math.round(t - from); was = m; last = t; return draw.apply(this, a);
  };
  /** What a list of times between pictures says: how many, for how many seconds, pictures a second on average and in the worst moments (1 in 50, as in the report), the longest wait in ms. */
  const sums = (l) => { const n = l.length; last = 0; if (!n) return null; const s = Float64Array.from(l).sort(), ms = s.reduce((a, b) => a + b, 0); return { n, s: r1(ms / 1000), fps: r1((n * 1000) / ms), low: r1(1000 / s[Math.min(n - 1, Math.floor(n * 0.98))]), worst: Math.round(s[n - 1]) }; };

  // ---- the thumbs ------------------------------------------------------------------------------------------------
  // Always the same, in pieces of two or three seconds: when (ms), what, which hand (or for how long the gloves stay up); at the end, how long the piece is. A straight is a tap, a hook goes level towards the middle,
  // the guard and the dodge are their buttons. Two touches a second or so, in bursts, as who plays does (tests/bots.mjs, average).
  const PLAY = [
    [[0, 'tap', 'L'], [250, 'tap', 'R'], [620, 'hook', 'L'], [1500, 'dodge'], [1880, 'tap', 'R'], 2600],
    [[0, 'guard', 900], [1080, 'hook', 'R'], [1460, 'tap', 'L'], [1720, 'tap', 'R'], 2600],
    [[0, 'tap', 'L'], [300, 'tap', 'L'], [900, 'dodge'], [1280, 'hook', 'R'], [1660, 'tap', 'L'], 2400],
    [[0, 'guard', 1300], [700, 'tap', 'R'], [1500, 'tap', 'L'], [1760, 'hook', 'R'], [2500, 'dodge'], 3000],
    [[0, 'hook', 'L'], [380, 'tap', 'R'], [640, 'tap', 'L'], [1500, 'guard', 600], 2400],
  ];
  const UP = [[0, 'tap', 'L'], [200, 'tap', 'R'], [400, 'tap', 'L'], [600, 'tap', 'R'], 800]; // on the floor, one side and then the other, until he is up
  let piece = 0;
  /** A piece: { ms, to: [[when, finger, 'd' | 'm' | 'u', x, y]] }, the places in shares of the glass: the app has pixels of its own. */
  function hands(L = PLAY[piece++ % PLAY.length]) {
    const T = g.input.thumbs, A = g.hud.at, W = T.w, H = T.h, to = [], put = (t, id, k, x, y) => to.push([Math.round(t), id, k, +(x / W).toFixed(4), +(y / H).toFixed(4)]);
    const long = Math.min(90, Math.max(60, Math.min(W, H) * 0.2)), still = (t, id, p, ms) => { put(t, id, 'd', p.x, p.y); put(t + ms * 0.5, id, 'm', p.x + 0.8, p.y + 0.6); put(t + ms, id, 'u', p.x + 0.8, p.y + 0.6); };
    for (const [t, what, how] of L.slice(0, -1)) {
      const id = what === 'dodge' || how === 'R' ? 1 : 0; // the right thumb is the second finger
      if (what === 'tap') still(t, id, id ? A.right : A.left, 70); else if (what === 'dodge') still(t, id, A.dodge, 70); else if (what === 'guard') still(t, id, A.guard, how);
      else { const p = id ? A.right : A.left, w = id ? -1 : 1, ms = 110; put(t, id, 'd', p.x, p.y); for (let i = 8; i < ms; i += 8) { const k = i / ms; put(t + i, id, 'm', p.x + w * long * k * k * (3 - 2 * k), p.y); } put(t + ms, id, 'u', p.x + w * long, p.y); }
    }
    return { ms: L.at(-1), to: to.sort((a, b) => a[0] - b[0]) };
  }

  // ---- the fights --------------------------------------------------------------------------------------------------
  const done = []; let hall = '', ended = null; // the figures of the last fight that ended: the one that is on may have just begun
  /** A fight without a purse, always the same two and always as long; in which hall, says whoever asks. Thumbs that do not look are down in half a minute: here the other one hits half as hard, and two minutes
   *  stay one fight, with a fall or two in it. If it ends all the same, another one begins: see look(). */
  function fight(arena) {
    hall = arena; load = null; from = performance.now();
    g.fight('', { free: true, foe: { ...g.rival('santoro'), power: 0.5 }, stop: null, step: 0, of: 1, rule: null, rounds: 3, time: 60, arena, song: arena, heal: 0, me: g.career.player(), back: 'quick' });
  }
  /** How light the picture is now. */
  const detail = () => ({ scale: Math.round(S.pacer.scale * 100), tier: S.tier + 1 });
  /** What there is to say of the fights: count is of all of them, the pulse and the report of the game are of the one that is on, or has just ended. */
  const tell = () => ({ ...(!S.pulse && ended ? ended : { pulse: S.pulse, report: g.report() }), env: g.env(), count: sums(all.fight || []), cuts, done, detail: detail() });
  /** Where the game is; and what it asks is answered. With a fight on, also what the thumbs do next. dead: it has given up, and those are the words that it leaves on the screen. */
  function look() {
    const ask = page('.modal'), o = { mode: g.paused ? 'paused' : g.mode, hidden: document.hidden, ask: '', s: r1((sum.fight || 0) / 1000), load }; if (g.mode === 'dead') return { ...o, dead: (page('#veil')?.textContent || '').trim() };
    if (ask) { const child = ask.querySelector('[data-v="say:child"]'); o.ask = (ask.innerText || ask.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120); if (child) child.click(); } // under fourteen: no advertisements, no form, no statistics
    if (!hall) return o;
    if (g.paused) { last = 0; g.resume(); }
    const m = g.bout?.match, down = m?.phase === 'count' && m.count?.who === 'p' && !m.count.up;
    if (o.mode === 'fight' || o.mode === 'intro') o.hands = down ? hands(UP) : hands();
    else if (o.mode === 'corner') g.leaveCorner('water');
    else if (o.mode === 'result') { const b = g.bout, R = b.result || {}; done.push({ how: R.how || '', won: R.winner === 'p', round: b.match.round, load, pulse: S.pulse }); if (S.pulse) ended = { pulse: S.pulse, report: g.report() }; fight(hall); }
    else if (o.mode === 'menu') fight(hall);
    return o;
  }

  window.oathLoop = {
    look, fight, tell, detail,
    /** The pictures of a mode since the last time that they were asked for. */
    count(mode) { const l = seen[mode] || []; seen[mode] = []; return sums(l); },
    /** Nothing of this stays: whoever plays after finds what was there before. */
    end() { g.career.save = () => true; g.hold = () => {}; try { localStorage.clear(); } catch { /* a page without a memory */ } return true; },
  };
})();
