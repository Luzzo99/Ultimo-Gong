// Everything drawn over the fight and the exercises. Plain DOM: transforms and text only.
import { dots, T } from './text.js';
import { drawn, gesture, icon, star } from './icons.js';
import { HALVES, LIVE } from './games.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export class Hud {
  /** root: under the touch surface; nothing in there can be touched. top: above it, for the clock, that pauses. */
  constructor(root, top, { pause }) { Object.assign(this, { root, top, last: {}, timers: new Set(), tipsLeft: {}, keys: false, at: null, lead: 'L', act: { pause } }); }
  clear() { this.root.innerHTML = this.top.innerHTML = ''; this.top.classList.remove('over'); this.root.hidden = true; this.last = {}; for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.f = null; this.game = this.zones = this.queueEl = this.breath = this.bar = this.cueEl = this.riseEl = this.hintEl = this.gritEl = this.pauseB = this.glowEl = this.askEl = this.badge = null; this.ruleMax = 0; }
  soon(ms, f) { const t = setTimeout(() => { this.timers.delete(t); f(); }, ms); this.timers.add(t); }
  flash(el, ms) { this.root.append(el); this.soon(ms, () => el.remove()); return el; }
  put(k, el, css, v) { if (this.last[k] !== v) { this.last[k] = v; el.style.setProperty(css, v); } }
  text(k, el, v) { if (this.last[k] !== v) { this.last[k] = v; el.textContent = v; } }
  cls(k, el, c, on) { if (this.last[k] !== on) { this.last[k] = on; el.classList.toggle(c, on); } }

  // ---- fight ------------------------------------------------------------------------------
  /** rule: { k, max } of tonight, or null; part: which fight of a tournament this is, in words. */
  fight(me, foe, rounds, south = false, rule = null, part = '') {
    this.clear(); this.root.hidden = false;
    this.root.classList.toggle('south', south); // left-handers see the ring mirrored: words swap sides too
    const side = (c, n) => `<div class="bx ${c}"><div class="nm">${esc(n)}</div><div class="hp"><i class="cap"></i><i class="ghost"></i><i class="fill"></i></div><div class="st2"><i></i></div>${c === 'p' ? `<div class="gr" role="img" aria-label="${T.hud.grit}"><i></i></div><em>${T.hud.ready}</em>` : ''}<div class="pips"></div>${c === 'f' ? '<div class="mind" aria-live="polite"></div>' : ''}</div>`;
    const b = node(`<div class="bars">${side('p', me)}<div class="clock"><b>60</b><span></span></div>${side('f', foe)}</div>`);
    this.root.append(b); const R = rule && T.map.rules[rule.k]; this.badge = null; this.ruleMax = rule?.max;
    if (R || part) { this.badge = node(`<div class="tonight">${esc(part || (typeof R[2] === 'function' ? R[2](0, rule.max) : R[2]))}</div>`); this.root.append(this.badge); }
    const g = (c) => { const e = b.querySelector('.bx.' + c); return { e, cap: e.querySelector('.cap'), ghost: e.querySelector('.ghost'), fill: e.querySelector('.fill'), st: e.querySelector('.st2 i'), pips: e.querySelector('.pips'), lag: 1, wait: 0, was: 1 }; };
    this.f = { p: g('p'), f: g('f'), t: b.querySelector('.clock b'), r: b.querySelector('.clock span'), rounds };
    this.gritEl = b.querySelector('.gr i'); this.clock();
    this.ringEl = node('<svg class="ring" viewBox="0 0 120 120" hidden><circle class="t" cx="60" cy="60" r="26"/><circle class="o" cx="60" cy="60" r="54"/></svg>'); this.ringO = this.ringEl.querySelector('.o');
    this.top.append(this.ringEl); this.glows();
  }
  /** What the opponent has made up his mind about, in a few words under his name: it stays a few seconds. hot: something he has understood of you. */
  mind(text, hot = false) { const e = this.f && this.f.f.e.querySelector('.mind'); if (!e || !text) return; const k = (this.mindK = (this.mindK || 0) + 1); e.textContent = text; e.classList.toggle('hot', hot); e.classList.add('on'); this.soon(4200, () => { if (this.mindK === k) e.classList.remove('on'); }); }
  /** The time at the top is also the way to stop it: nothing to see there, but it answers a touch, a keyboard and a screen reader. */
  clock() { this.pauseB = node(`<button id="pauseb" aria-label="${T.hud.pause}"></button>`); this.pauseB.onclick = () => this.act.pause(); this.top.append(this.pauseB); }

  /** Called every frame with the running match. */
  frame(m, dt) {
    const f = this.f; if (!f) return;
    for (const w of ['p', 'f']) {
      const b = f[w], x = m[w], hp = clamp(x.hp / x.max), q = (v) => v.toFixed(3);
      if (hp < b.was - 0.001) b.wait = 0.45; b.was = hp;
      if (hp > b.lag) b.lag = hp; else if ((b.wait -= dt) < 0) b.lag += (hp - b.lag) * (1 - Math.exp(-dt * 7));
      this.put(w + 'h', b.fill, 'transform', `scaleX(${q(hp)})`); this.put(w + 'g', b.ghost, 'transform', `scaleX(${q(Math.max(hp, b.lag))})`); this.put(w + 'c', b.cap, 'transform', `scaleX(${q(clamp(x.cap / x.max))})`);
      this.put(w + 's', b.st, 'transform', `scaleX(${q(clamp(x.st / x.stMax))})`);
      this.cls(w + 'low', b.e, 'low', hp < 0.28); this.cls(w + 'dry', b.e, 'dry', x.st < x.stMax * (this.last[w + 'dry'] ? 0.28 : 0.2)); // red until some air has come back: on the edge it would flicker at every punch
      if (this.last[w + 'd'] !== x.downs) { this.last[w + 'd'] = x.downs; b.pips.innerHTML = '<u></u>'.repeat(Math.min(6, x.downs)); }
    }
    this.text('t', f.t, String(Math.max(0, Math.ceil(m.time - 1e-6)))); this.text('r', f.r, `${m.round}/${f.rounds}`);
    if (this.ruleMax && this.last.taken !== m.taken) { this.last.taken = m.taken; this.badge.textContent = T.map.rules.clean[2](m.taken, this.ruleMax); this.badge.classList.toggle('hot', m.taken > this.ruleMax * 0.7); }
    const full = m.p.grit >= 100 && m.phase === 'fight', a = m.p.act;
    this.put('grit', this.gritEl, 'transform', `scaleX(${clamp(m.p.grit / 100).toFixed(3)})`); this.cls('full', f.p.e, 'full', full); this.cls('typed', f.p.e, 'typed', this.keys); this.cls('over', this.top, 'over', m.phase === 'over');
    // Timing ring of the signature punch: closes on the sweet spot.
    const on = !!(a && a.k === 'special' && !a.tapped && a.t < a.hit);
    if (this.last.ring !== on) { this.last.ring = on; this.ringEl.toggleAttribute('hidden', !on); }
    if (on) { const k = clamp(a.t / a.sweet, 0, 1.25); this.ringEl.style.transform = `translate(${innerWidth / 2}px, ${innerHeight * (innerWidth > innerHeight ? 0.74 : 0.60)}px) scale(1.25)`; this.ringO.setAttribute('r', String(Math.max(8, 56 - 30 * k))); }
  }

  pop(text, cls = '', small = '') { for (const e of this.root.querySelectorAll('.pop')) e.remove(); this.flash(node(`<div class="pop ${cls}">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</div>`), 1050); }
  big(text, small = '', ms = 1500, where = '') { for (const e of this.root.querySelectorAll('.shout')) e.remove(); this.flash(node(`<div class="shout ${where}" style="animation-duration:${ms}ms">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</div>`), ms); }
  sig(name, tip) { this.flash(node(`<div class="sig"><b>${esc(name)}</b>${esc(tip)}</div>`), 2500); }
  number(n) { for (const e of this.root.querySelectorAll('.num')) e.remove(); this.flash(node(`<div class="num">${n}<small>${T.count.numbers[n] || ''}</small></div>`), 950); }
  /** Name of the view just chosen. */
  view(name) { for (const e of this.root.querySelectorAll('.viewn')) e.remove(); this.flash(node(`<div class="viewn">${icon('cam')}${esc(name)}</div>`), 1400); }
  hint(text, ms = 3200) { if (this.hintEl) this.hintEl.remove(); this.hintEl = this.flash(node(`<div class="hint">${esc(text)}</div>`), ms); }
  /** Takes the hint away at once: something bigger is happening. */
  hush() { if (this.hintEl) this.hintEl.remove(); this.hintEl = null; }
  /** Contextual advice, each one shown only a few times. keys: whether the player has a keyboard, where some things have another name. */
  tip(id, times = 2) { const n = this.tipsLeft[id] ?? times; if (n <= 0 || (this.hintEl && this.hintEl.isConnected)) return false; const text = this.says ? this.says(id) : T.tips[id]; if (!text) return false; this.tipsLeft[id] = n - 1; this.hint(text); return true; } // says: the same advice for keys or for a controller

  /** The punch gathered behind the gloves: a ring that closes around the thumb that keeps the guard up. Seen from behind, the gloves
   *  are hidden by the head. load: 0…1; at: where that thumb is, or nothing for keys and gamepad. */
  charge(load, at) {
    const on = load > 0.02; if (!on && !this.last.loadOn) return;
    if (!this.loadEl || !this.loadEl.isConnected) { this.loadEl = node('<svg class="load" viewBox="0 0 120 120" aria-hidden="true" hidden><circle class="b" cx="60" cy="60" r="50"/><circle class="a" cx="60" cy="60" r="50" pathLength="100"/></svg>'); this.loadA = this.loadEl.querySelector('.a'); this.root.append(this.loadEl); for (const k of ['loadOn', 'loadK', 'loadFull', 'loadX']) delete this.last[k]; }
    if (this.last.loadOn !== on) { this.last.loadOn = on; this.loadEl.toggleAttribute('hidden', !on); } if (!on) return;
    const k = Math.round(load * 40) / 40, p = at || (this.at && this.at.right) || { x: innerWidth * 0.75, y: innerHeight * 0.7 }, x = `${p.x.toFixed(0)},${p.y.toFixed(0)}`;
    if (this.last.loadK !== k) { this.last.loadK = k; this.loadA.style.strokeDashoffset = String(100 - k * 100); } this.cls('loadFull', this.loadEl, 'full', load >= 1);
    if (this.last.loadX !== x) { this.last.loadX = x; this.loadEl.style.transform = `translate(${p.x.toFixed(0)}px, ${p.y.toFixed(0)}px)`; }
  }

  // ---- light instead of buttons ---------------------------------------------------------------
  /** A light on the edges of the glass: to the side where a beginner should go, or below when it is time for the guard. */
  glows() { for (const k of Object.keys(this.last)) if (/^glow/.test(k)) delete this.last[k]; this.glowEl = node('<div class="glow" aria-hidden="true"><i class="left"></i><i class="right"></i><i class="guard"></i></div>'); this.root.prepend(this.glowEl); }
  /** now: 'left', 'right', 'guard' or ''. */
  glow(now) { if (this.glowEl) for (const e of this.glowEl.children) this.cls('glow' + e.className.split(' ')[0], e, 'on', now === e.className.split(' ')[0]); }
  /** Where the thumbs rest: see rest() in thumbs.js. */
  lay(at) { this.at = at; if (this.askEl) for (const e of this.askEl.children) if (at[e.dataset.b]) Object.assign(e.style, { left: `${at[e.dataset.b].x}px`, top: `${at[e.dataset.b].y}px` }); }

  /** Getting up: a bar to fill by alternating thumbs. */
  rise(on) {
    if (this.riseEl) { this.riseEl.remove(); this.zones?.remove(); this.riseEl = this.zones = null; }
    this.root.classList.toggle('downed', on);
    if (!on) return;
    this.riseEl = node(`<div class="rise"><h2>${T.count.you}</h2><p>${T.count.how}</p><div class="ink"><i></i></div></div>`); this.halves();
    this.root.append(this.riseEl); this.riseBar = this.riseEl.querySelector('i');
  }
  riseStep(count) { if (!this.riseEl) return; this.riseBar.style.transform = `scaleX(${clamp(count.fill).toFixed(3)})`; const want = count.last === 'L' ? 1 : 0; this.zones.children[want].classList.add('on'); this.zones.children[1 - want].classList.remove('on'); }
  /** The two halves of the glass, one for each thumb: the one whose turn it is lights up. */
  halves() { this.zones = node('<div class="zones" aria-hidden="true"><div></div><div></div></div>'); this.root.prepend(this.zones); }

  // ---- exercises ------------------------------------------------------------------------------
  /** game: { kind, level, goals, L }, or nothing for the lesson, which has no score. */
  drill(name, game = null) {
    this.clear(); this.root.hidden = false; this.game = game;
    this.root.append(node(`<div class="bars drillbar"><div class="bx p"><div class="nm">${esc(name)}</div><div class="hp"><i class="fill"></i></div>${game && game.kind === 'rope' ? `<div class="st2"><i></i><u style="left:${game.goals.find((g) => g[0] === 'breath')[1]}%"></u></div>` : ''}<div class="lv">${game ? `${T.level} ${game.level + 1}` : ''}</div></div><div class="clock"><b>0</b><span class="mult"></span></div><div class="bx f goals">${game ? game.goals.map(() => `<div>${star(false)}<span></span></div>`).join('') : ''}</div></div>`));
    this.bar = this.root.querySelector('.drillbar .fill'); this.pct = this.root.querySelector('.drillbar .clock b'); this.combo = this.root.querySelector('.drillbar .mult'); this.goalEl = [...this.root.querySelectorAll('.goals > div')]; this.breath = this.root.querySelector('.drillbar .st2 i');
    this.clock(); this.glows();
    this.cueEl = node('<div class="cue" hidden></div>'); this.root.append(this.cueEl);
    if (game && HALVES.includes(game.kind)) this.halves();
    if (game && !LIVE.includes(game.kind)) { this.queueEl = node('<div class="queue" aria-hidden="true"></div>'); this.root.append(this.queueEl); }
  }
  drillFrame(D, cue) {
    if (!this.bar || !this.game) return; const y = D.y;
    this.put('left', this.bar, 'transform', `scaleX(${clamp(1 - D.p).toFixed(3)})`); this.text('pct', this.pct, dots(y.points)); this.text('streak', this.combo, `×${y.mult}`); this.put('rise', this.combo, '--k', y.rise.toFixed(2)); this.cls('hotm', this.combo, 'hot', y.mult > 1);
    this.game.goals.forEach((g, i) => { const [what, n] = g, v = y.value(what), e = this.goalEl[i], cap = what === 'react' || what === 'taken'; this.text('g' + i, e.lastChild, what === 'points' ? dots(n) : what === 'breath' ? `${T.goal.breath} ${n}%` : cap ? `${v}/${n} ${T.goal[what]}` : `${Math.min(v, n)}/${n} ${T.goal[what]}`); this.cls('gm' + i, e, 'met', y.met(g)); this.cls('gx' + i, e, 'gone', what === 'taken' && v > n); });
    if (this.breath) { this.put('air', this.breath, 'transform', `scaleX(${(D.breath / 100).toFixed(3)})`); this.cls('gasp', this.breath.parentNode.parentNode, 'dry', D.breath < 30); }
    if (this.queueEl) this.queue(D); if (this.zones) { const n = D.next, near = n && n.at - D.t < 0.62, s = near ? n.side : ''; for (const [i, k] of ['L', 'R'].entries()) { this.cls('z' + k, this.zones.children[i], 'on', s === k || s === 'A' || s === 'B'); this.cls('zz' + k, this.zones.children[i], 'two', s === 'B'); } }
    this.showCue(cue);
  }
  /** What comes next, one after the other. Written again only when it changes. */
  queue(D) {
    const L = D.ahead(6), key = L.map((n) => (n.act || n.type) + n.side + (n.done ? (n.q > 0.3 ? 1 : 0) : '')).join() + (D.next ? L.indexOf(D.next) : ''); if (this.last.queue === key) return; this.last.queue = key;
    this.queueEl.innerHTML = L.map((n) => `<i class="${n.done ? (n.q > 0.3 ? 'ok' : 'ko') : n === D.next ? 'now' : ''} ${n.act === 'slip' ? 'slip' : ''}">${n.act === 'slip' ? gesture('aside', n.side === 'L' ? 'L' : 'R') : n.of ? gesture(...drawn(n.type, n.side, this.lead)) : `<b>${n.side === 'B' ? '2' : n.side === 'A' ? '=' : T.hand[n.side]}</b>`}</i>`).join('');
  }
  showCue(cue) {
    const on = !!(cue && cue.show && cue.side), e = this.cueEl; if (!e) return;
    if (this.last.cue !== on) { this.last.cue = on; e.toggleAttribute('hidden', !on); }
    if (!on) return; this.cls('cueg', e, 'go', !!cue.go);
    const k = cue.type + cue.side; if (this.last.cueK !== k) { this.last.cueK = k; e.innerHTML = gesture(...drawn(cue.type, cue.side, this.lead)); }
    e.style.transform = `translate(${cue.x.toFixed(1)}px, ${cue.y.toFixed(1)}px)`; e.style.opacity = String(0.35 + 0.65 * cue.k);
  }

  /** What to do, shown by a finger that does it, where the thumb is. list: [thumb, gesture, side] or null; thumb: left or right. key: what does it on a keyboard. */
  ask(list, key = '') {
    if (this.askEl) this.askEl.remove(); this.askEl = null; if (!list) return;
    this.askEl = node(`<div class="ask" aria-hidden="true">${key ? `<kbd>${esc(key)}</kbd>` : list.map(([b, g, s]) => `<div data-b="${b}" class="${g} ${s || ''}"><s></s><i></i></div>`).join('')}</div>`); this.root.append(this.askEl); if (this.at) this.lay(this.at);
  }
}
