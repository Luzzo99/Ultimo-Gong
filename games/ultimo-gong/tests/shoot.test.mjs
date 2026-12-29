// What the checks that need a browser have in common (tools/shoot.mjs), tried without one.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { entered, seldom } from '../tools/shoot.mjs';

/** A page where seldom() has been put before anything else, as Playwright does: with its text, and nothing of what is around it. */
const page = () => { const window = {}, c = vm.createContext({ window }), run = (f) => vm.runInContext(`(${f})()`, c); run(seldom); return { window, waitForFunction: async () => {}, evaluate: async (f) => run(f) }; };
const stage = () => ({ auto: true, canvas: { style: {} }, drawn: 0, render() { this.drawn++; } });

test('the scene behind the pages is drawn only when somebody is about to look: also when the game makes its stage after it has given itself a name, as it does', () => {
  for (const late of [true, false]) {
    const { window } = page(), s = stage(), game = late ? {} : { stage: s }; assert.equal(window.gong, undefined); window.gong = game; if (late) { assert.deepEqual([window.__quiet, window.gong.stage], [false, undefined]); game.stage = s; }
    assert.deepEqual([window.gong === game, game.stage === s, window.__quiet, s.auto, s.canvas.style.opacity], [true, true, true, false, 0], 'it is still the same game, and its canvas is not laid under the page');
    for (const [see, n] of [[false, 0], [true, 1], [false, 1]]) { window.__see = see; game.stage.render(); assert.equal(s.drawn, n, `${late}, ${see}`); }
  }
});

test('and if the stage is never found the check says so at once, instead of going on ten times as slowly', async () => {
  const p = page(); p.window.gong = {}; await assert.rejects(entered(p, 390, 844), /drawn all the time/);
});
