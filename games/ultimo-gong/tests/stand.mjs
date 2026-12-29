// A pretended page for the script of the «Game loop» (android/app/src/debug/assets/loop.js, docs/TELEFONI-VERI.md): the true career, the true thumbs, the true steps and the true rules of a fight, and around them just what the script asks of the page.
// It has a clock of its own, so ten minutes of fights take a moment: run(ms) lets the time go by, glass(piece) puts a piece of what the thumbs do on the glass, each touch in its moment, as Loop.kt does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Career } from '../web/src/career.js';
import { foe } from '../web/src/roster.js';
import { DT, Match, playerSpec, rng } from '../web/src/sim.js';
import { obey, room } from '../web/src/spar.js';
import { Steps } from '../web/src/steps.js';
import { knobs, rest, Thumbs } from '../web/src/thumbs.js';

const ASSETS = new URL('../android/app/src/debug/assets/', import.meta.url), text = (f) => readFileSync(new URL(f, ASSETS), 'utf8');
export const LOOP = text('loop.js'), CAREER = JSON.parse(text('loop.json'));

export class Stand {
  /** hz: pictures a second. harder: how much stronger than the script wants him the other one is. */
  constructor({ W = 390, H = 844, inset = { bottom: 34 }, hz = 60, seed = 1, harder = 1 } = {}) {
    this.W = W; this.H = H; this.hz = hz; this.seed = seed; this.now = this.due = 1000; this.heard = {}; this.pictures = 0; this.wait = 0; this.asks = null; this.words = ''; this.kept = 0; this.saved = []; this.up = []; const st = this, r = rng(seed * 77 + 5);
    const T = (this.T = new Thumbs((c) => { const k = c.k === 'punch' ? c.type + c.side : c.k; this.heard[k] = (this.heard[k] || 0) + 1; if (g.bout) obey(g.bout.match, c, 0); })); T.lay(W, H); T.knobs = knobs(W, H, inset); T.shown = { guard: true, dodge: true, deed: '' }; T.room = (s) => room(g.bout.match, s); this.steps = new Steps({ rnd: r });
    const g = (this.gong = {
      ready: true, mode: 'title', paused: false, bout: null, stage: { lost: false, render() { if (!this.lost) st.pictures++; }, pulse: null, pacer: { scale: 0.85 }, tier: 2 }, input: { thumbs: T }, hud: { at: { ...rest(W, H, inset), ...T.knobs } },
      career: new Career({ read: () => structuredClone(CAREER), write: (s) => { this.saved.push(s.n); } }), rival: foe, hold() { st.kept++; }, env: () => ({ gpu: 'finta', aim: 60 }), report: () => `rapporto dopo ${g.stage.pulse?.n || 0} immagini`,
      enter() { g.mode = 'menu'; }, resume() { g.paused = false; }, leaveCorner(v) { if (g.mode !== 'corner') return; g.drink = v; g.bout.match.corner(v); g.mode = 'fight'; },
      fight(id, free) { const me = free.me, m = new Match({ player: me.spec || playerSpec(me.stats, me.perks), foe: { ...free.foe, power: free.foe.power * harder }, seed: st.seed++, ease: g.career.ease, rounds: free.rounds, roundTime: free.time, playerSouth: me.south }); st.card = free; g.bout = { match: m, result: null }; g.stage.pulse = null; st.drawn = 0; g.mode = 'loading'; st.wait = 800; },
    });
    this.doc = { hidden: false, querySelector: (s) => (s === '.modal' ? this.asks : s === '#veil' ? { textContent: this.words } : null), addEventListener: (k, f) => { assert.equal(k, 'visibilitychange'); this.sight = f; } }; this.shelf = new Map([['ultimo-gong', '{}']]); this.win = { gong: g };
  }

  /** The script, put in as Loop.kt does. */
  load(src = LOOP) { new Function('window', 'document', 'performance', 'localStorage', src)(this.win, this.doc, { now: () => this.now }, { clear: () => this.shelf.clear() }); return this.win.oathLoop; }

  /** The page goes behind another one, or comes back. */
  hide(on) { this.doc.hidden = on; this.sight?.(); }

  /** A finger, in shares of the glass: d down, m moves, u up. */
  touch(k, id, x, y) {
    const g = this.gong, T = this.T, X = x * this.W, Y = y * this.H, m = g.bout?.match; if (g.paused || g.mode === 'corner') return;
    if (g.mode === 'intro') { if (k === 'd') this.wait = 0; return; } if (g.mode !== 'fight') return;
    if (m.phase === 'count' && m.count?.who === 'p' && !m.count.up) { if (k === 'd') m.tap(x < 0.5 ? 'L' : 'R'); else if (k === 'u') T.up(id, this.now, true); return; }
    if (k === 'd') T.down(id, X, Y, this.now); else { T.move(id, X, Y, this.now); if (k === 'u') T.up(id, this.now); }
  }

  /** One beat of the screen: a picture, if there is one. In a pause, behind another page, while a fight is being prepared and once it has given up the game draws nothing. */
  frame() {
    const g = this.gong, m = g.bout?.match, dt = 1 / this.hz; this.now += 1000 * dt; if (this.wait > 0) this.wait -= 1000 * dt;
    if (g.mode === 'loading' && this.wait <= 0) { g.mode = 'intro'; this.wait = 6000; } else if (g.mode === 'intro' && this.wait <= 0) { g.mode = 'fight'; m.start(); } else if (g.mode === 'fight' && !g.paused) {
      this.T.tick(this.now); const still = !this.T.go[0] && !this.T.go[1], s = !this.T.stick && still ? this.steps.step(dt, m) : this.steps.rest(); if (s && still) m.move(s.r, s.f); // nobody walks with a finger: he goes by himself, as in the game
      const lying = m.count?.who === 'p'; for (let i = 0, n = Math.round(dt / DT); i < n && m.phase !== 'over'; i++) m.step(); m.drain(); if (lying && m.phase === 'fight') this.up.push(this.now);
      if (++this.drawn >= 120) g.stage.pulse = { n: this.drawn, aim: 60 };
      if (m.phase === 'break') g.mode = 'corner'; else if (m.phase === 'over' && !g.bout.result) { g.bout.result = m.result; this.wait = 2500; } else if (g.bout.result && this.wait <= 0) g.mode = 'result';
    }
    if (!g.paused && !this.doc.hidden && !['loading', 'dead'].includes(g.mode)) g.stage.render(dt);
  }
  run(ms) { this.due += ms; while (this.now < this.due) this.frame(); } // due: a picture that is longer than ms is not drawn again at every call
  glass(h) { const from = this.due; for (const [t, id, k, x, y] of h.to) { this.run(from + t - this.due); this.touch(k, id, x, y); } this.run(from + h.ms - this.due); }
}
