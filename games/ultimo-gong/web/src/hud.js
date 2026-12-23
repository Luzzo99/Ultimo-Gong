// Everything drawn over the fight and the exercises. Plain DOM: transforms and text only.
import { dots, T } from './text.js';
import { BUTTON, FOOT, gesture, GESTURE, icon, star } from './icons.js';
import { HALVES, LIVE } from './games.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const RING = 270; // length of the medallion's progress line
export const ALL = ['L', 'R', 'left', 'right', 'guard'];

export class Hud {
  /** root: under the touch surface. top: above it, for the medallion and the pause button. */
  constructor(root, top, { pause, medal, cam }) {
    Object.assign(this, { root, top, last: {}, timers: new Set(), tipsLeft: {}, keys: false });
    this.act = { pause, medal, cam }; this.btn = {}; this.at = null;
  }
  clear() { this.root.innerHTML = this.top.innerHTML = ''; this.top.classList.remove('over'); this.root.hidden = true; this.last = {}; for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.f = null; this.game = this.zones = this.queueEl = this.breath = this.bar = this.cueEl = this.riseEl = this.hintEl = this.medal = this.padEl = this.askEl = this.badge = null; this.ruleMax = 0; this.btn = {}; }
  soon(ms, f) { const t = setTimeout(() => { this.timers.delete(t); f(); }, ms); this.timers.add(t); }
  flash(el, ms) { this.root.append(el); this.soon(ms, () => el.remove()); return el; }
  put(k, el, css, v) { if (this.last[k] !== v) { this.last[k] = v; el.style.setProperty(css, v); } }
  text(k, el, v) { if (this.last[k] !== v) { this.last[k] = v; el.textContent = v; } }
  cls(k, el, c, on) { if (this.last[k] !== on) { this.last[k] = on; el.classList.toggle(c, on); } }

  // ---- fight ------------------------------------------------------------------------------
  /** rule: { k, max } of tonight, or null; part: which fight of a tournament this is, in words. */
  fight(me, foe, rounds, south = false, rule = null, part = '') {
    this.clear(); this.root.hidden = false;
    for (const e of [this.root, this.top]) e.classList.toggle('south', south); // left-handers see the ring mirrored: words and medallion swap sides too
    const side = (c, n) => `<div class="bx ${c}"><div class="nm">${esc(n)}</div><div class="hp"><i class="cap"></i><i class="ghost"></i><i class="fill"></i></div><div class="st2"><i></i></div><div class="pips"></div></div>`;
    const b = node(`<div class="bars">${side('p', me)}<div class="clock"><b>60</b><span></span></div>${side('f', foe)}</div>`);
    this.root.append(b); const R = rule && T.map.rules[rule.k]; this.badge = null; this.ruleMax = rule?.max;
    if (R || part) { this.badge = node(`<div class="tonight">${esc(part || (typeof R[2] === 'function' ? R[2](0, rule.max) : R[2]))}</div>`); this.root.append(this.badge); }
    const g = (c) => { const e = b.querySelector('.bx.' + c); return { e, cap: e.querySelector('.cap'), ghost: e.querySelector('.ghost'), fill: e.querySelector('.fill'), st: e.querySelector('.st2 i'), pips: e.querySelector('.pips'), lag: 1, wait: 0, was: 1 }; };
    this.f = { p: g('p'), f: g('f'), t: b.querySelector('.clock b'), r: b.querySelector('.clock span'), rounds };
    this.pauseB = node(`<button class="icon" id="pauseb" aria-label="${T.hud.pause}">${icon('pause')}</button>`); this.pauseB.onclick = () => this.act.pause();
    this.medal = node(`<button class="medal" aria-label="${T.special}"><svg viewBox="0 0 92 92"><circle class="tr" cx="46" cy="46" r="40"/><circle class="pr" cx="46" cy="46" r="43" transform="matrix(.93 0 0 .93 3.2 3.2)"/></svg><span class="disc">${T.hud.grit}</span></button>`);
    this.medal.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.act.medal(); });
    this.disc = this.medal.querySelector('.disc'); this.pr = this.medal.querySelector('.pr');
    this.ringEl = node('<svg class="ring" viewBox="0 0 120 120" hidden><circle class="t" cx="60" cy="60" r="26"/><circle class="o" cx="60" cy="60" r="54"/></svg>'); this.ringO = this.ringEl.querySelector('.o');
    // A tap changes the view, a drag from the button turns it.
    this.camB = node(`<button class="icon" id="camb" aria-label="${T.camera.title}">${icon('cam')}</button>`); let from = null;
    this.camB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); from = { x: e.clientX, y: e.clientY, far: false }; try { this.camB.setPointerCapture(e.pointerId); } catch { /* synthetic events */ } });
    this.camB.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!from.far && Math.hypot(dx, dy) < 8) return; from.far = true; from.x = e.clientX; from.y = e.clientY; this.act.cam({ turn: -dx * 0.30, rise: dy / 150 }); });
    for (const k of ['pointerup', 'pointercancel']) this.camB.addEventListener(k, () => { if (from && !from.far && k === 'pointerup') this.act.cam({ next: true }); from = null; });
    this.camB.addEventListener('click', (e) => { if (e.detail === 0) this.act.cam({ next: true }); }); // from the keyboard or a screen reader
    this.top.append(this.pauseB, this.camB, this.medal, this.ringEl); this.buttons(rule?.k === 'bare' ? ALL.filter((k) => k !== 'guard') : ALL);
  }

  /** Called every frame with the running match. */
  frame(m, dt) {
    const f = this.f; if (!f) return;
    for (const w of ['p', 'f']) {
      const b = f[w], x = m[w], hp = clamp(x.hp / x.max), q = (v) => v.toFixed(3);
      if (hp < b.was - 0.001) b.wait = 0.45; b.was = hp;
      if (hp > b.lag) b.lag = hp; else if ((b.wait -= dt) < 0) b.lag += (hp - b.lag) * (1 - Math.exp(-dt * 7));
      this.put(w + 'h', b.fill, 'transform', `scaleX(${q(hp)})`); this.put(w + 'g', b.ghost, 'transform', `scaleX(${q(Math.max(hp, b.lag))})`); this.put(w + 'c', b.cap, 'transform', `scaleX(${q(clamp(x.cap / x.max))})`);
      this.put(w + 's', b.st, 'transform', `scaleX(${q(clamp(x.st / x.stMax))})`);
      this.cls(w + 'low', b.e, 'low', hp < 0.28); this.cls(w + 'dry', b.e, 'dry', x.st < x.stMax * 0.2);
      if (this.last[w + 'd'] !== x.downs) { this.last[w + 'd'] = x.downs; b.pips.innerHTML = '<u></u>'.repeat(Math.min(6, x.downs)); }
    }
    this.text('t', f.t, String(Math.max(0, Math.ceil(m.time - 1e-6)))); this.text('r', f.r, `${m.round}/${f.rounds}`);
    if (this.ruleMax && this.last.taken !== m.taken) { this.last.taken = m.taken; this.badge.textContent = T.map.rules.clean[2](m.taken, this.ruleMax); this.badge.classList.toggle('hot', m.taken > this.ruleMax * 0.7); }
    const full = m.p.grit >= 100 && m.phase === 'fight', a = m.p.act;
    this.put('grit', this.pr, 'stroke-dashoffset', (RING * (1 - m.p.grit / 100)).toFixed(1)); this.cls('full', this.medal, 'full', full); this.cls('off', this.medal, 'off', m.phase === 'count'); this.cls('over', this.top, 'over', m.phase === 'over');
    this.text('disc', this.disc, full ? T.hud.ready : T.hud.grit);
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
  tip(id, times = 2) { const n = this.tipsLeft[id] ?? times; if (n <= 0 || (this.hintEl && this.hintEl.isConnected)) return false; this.tipsLeft[id] = n - 1; this.hint((this.keys && T.tipKeys[id]) || T.tips[id]); return true; }

  // ---- under the thumbs ---------------------------------------------------------------------
  /** Draws the stick and the buttons: all of them, or those that an exercise needs. */
  buttons(which = ALL, stick = true) {
    for (const k of Object.keys(this.last)) if (/^(on|now|lit|ask|askg)(L|R|left|right|guard)$|^(glass|low|walk|stick)$/.test(k)) delete this.last[k];
    this.padEl = node(`<div class="pad" aria-hidden="true">${stick ? '<div class="stick"><i></i></div>' : ''}${which.map((k) => `<div class="b ${k.length > 1 ? k : 'glove ' + k}">${BUTTON[k]}</div>`).join('')}</div>`); this.root.prepend(this.padEl);
    this.stickEl = this.padEl.querySelector('.stick'); this.btn = {}; for (const e of this.padEl.querySelectorAll('.b')) this.btn[which[Object.keys(this.btn).length]] = e; if (this.at) this.lay(this.at);
  }
  /** Puts everything in its place: see pad() in thumbs.js. */
  lay(at) {
    this.at = at; const put = (e, p) => { if (e) Object.assign(e.style, { left: `${p.x - p.r}px`, top: `${p.y - p.r}px`, width: `${p.r * 2}px`, height: `${p.r * 2}px` }); };
    for (const k in this.btn) put(this.btn[k], at[k]); put(this.medal, at.medal); document.documentElement.style.setProperty('--pad', `${Math.round(innerHeight - at.medal.y + at.medal.r)}px`); // words stay above the buttons
    if (this.stickEl) { this.stickEl.style.width = this.stickEl.style.height = `${at.stick.r * 2}px`; this.last.stick = undefined; } if (this.askEl) for (const e of this.askEl.children) if (at[e.dataset.b]) put(e, at[e.dataset.b]);
  }
  /** Every frame. input: who plays, and with what; m: the match, to light the glove that answers best; now: the dodge that a beginner needs at this moment, 'left', 'right' or ''. */
  press(input, m = null, now = '') {
    if (!this.padEl) return; const T = input.thumbs, s = T.stick, p = m && m.p, on = p && p.counter > 0 && m.phase === 'fight';
    this.cls('glass', this.padEl, 'off', !input.glass || (m && m.phase !== 'fight' && m.phase !== 'ready')); if (!this.at) return;
    for (const k in this.btn) { this.cls('on' + k, this.btn[k], 'on', T.holds(k)); if (k.length > 1) this.cls('now' + k, this.btn[k], 'now', now === k); else this.cls('lit' + k, this.btn[k], 'lit', !!on && p.loaded.includes(k)); }
    if (this.askEl) this.askEl.classList.toggle('busy', !!s);
    if (this.btn.guard) this.cls('low', this.btn.guard, 'low', T.low);
    if (this.stickEl && (s || this.last.stick !== null)) { const q = s || { ...this.at.stick, dx: 0, dy: 0 }; this.last.stick = s; this.cls('walk', this.stickEl, 'on', !!s); this.stickEl.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -50%)`; this.stickEl.firstChild.style.transform = `translate(${q.dx.toFixed(1)}px, ${q.dy.toFixed(1)}px)`; }
  }

  /** Getting up: a bar to fill by alternating thumbs. */
  rise(on) {
    if (this.riseEl) { this.riseEl.remove(); this.riseEl = null; }
    this.root.classList.toggle('downed', on);
    if (this.medal) this.medal.hidden = on;
    if (!on) return;
    this.riseEl = node(`<div class="rise"><h2>${T.count.you}</h2><p>${T.count.how}</p><div class="ink"><i></i></div><div class="pads"><div>${T.count.left}</div><div>${T.count.right}</div></div></div>`);
    this.root.append(this.riseEl); this.riseBar = this.riseEl.querySelector('i'); this.pads = this.riseEl.querySelectorAll('.pads div');
  }
  riseStep(count) { if (!this.riseEl) return; this.riseBar.style.transform = `scaleX(${clamp(count.fill).toFixed(3)})`; const want = count.last === 'L' ? 1 : 0; this.pads[want].classList.add('on'); this.pads[1 - want].classList.remove('on'); }

  // ---- exercises ------------------------------------------------------------------------------
  /** game: { kind, level, goals, L }, or nothing for the lesson, which has no score. */
  drill(name, game = null) {
    this.clear(); this.root.hidden = false; this.game = game;
    this.root.append(node(`<div class="bars drillbar"><div class="bx p"><div class="nm">${esc(name)}</div><div class="hp"><i class="fill"></i></div>${game && game.kind === 'rope' ? `<div class="st2"><i></i><u style="left:${game.goals.find((g) => g[0] === 'breath')[1]}%"></u></div>` : ''}<div class="lv">${game ? `${T.level} ${game.level + 1}` : ''}</div></div><div class="clock"><b>0</b><span class="mult"></span></div><div class="bx f goals">${game ? game.goals.map(() => `<div>${star(false)}<span></span></div>`).join('') : ''}</div></div>`));
    this.bar = this.root.querySelector('.drillbar .fill'); this.pct = this.root.querySelector('.drillbar .clock b'); this.combo = this.root.querySelector('.drillbar .mult'); this.goalEl = [...this.root.querySelectorAll('.goals > div')]; this.breath = this.root.querySelector('.drillbar .st2 i');
    this.pauseB = node(`<button class="icon solo" id="pauseb" aria-label="${T.hud.pause}">${icon('pause')}</button>`); this.pauseB.onclick = () => this.act.pause(); this.top.append(this.pauseB);
    this.cueEl = node('<div class="cue" hidden></div>'); this.root.append(this.cueEl);
    if (game && HALVES.includes(game.kind)) { this.zones = node(`<div class="zones" aria-hidden="true">${['L', 'R'].map((s) => `<div class="z${s}">${game.kind === 'ball' ? BUTTON[s] : FOOT[s]}</div>`).join('')}</div>`); this.root.append(this.zones); }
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
    this.queueEl.innerHTML = L.map((n) => `<i class="${n.done ? (n.q > 0.3 ? 'ok' : 'ko') : n === D.next ? 'now' : ''} ${n.act === 'slip' ? 'slip' : ''}">${n.act === 'slip' ? BUTTON[n.side === 'L' ? 'left' : 'right'] : n.of && n.type !== 'straight' ? gesture(GESTURE[n.type], n.side) : ''}<b>${n.act === 'slip' ? '' : n.side === 'B' ? '2' : n.side === 'A' ? '=' : T.hand[n.side]}</b></i>`).join('');
  }
  showCue(cue) {
    const on = !!(cue && cue.show && cue.side), e = this.cueEl; if (!e) return;
    if (this.last.cue !== on) { this.last.cue = on; e.toggleAttribute('hidden', !on); }
    for (const b of 'LR') if (this.btn[b]) { this.cls('ask' + b, this.btn[b], 'now', on && !cue.go && cue.side === b); this.cls('askg' + b, this.btn[b], 'go', on && !!cue.go && cue.side === b); }
    if (!on) return; this.cls('cueg', e, 'go', !!cue.go);
    const k = cue.type + cue.side; if (this.last.cueK !== k) { this.last.cueK = k; e.innerHTML = gesture(GESTURE[cue.type], cue.side); }
    e.style.transform = `translate(${cue.x.toFixed(1)}px, ${cue.y.toFixed(1)}px)`; e.style.opacity = String(0.35 + 0.65 * cue.k);
  }

  /** What to do, drawn on the button that does it: the button itself for a touch, an arrow for a flick. list: [button, gesture] or null. key: what does it on a keyboard. */
  ask(list, key = '') {
    if (this.askEl) this.askEl.remove(); this.askEl = null; if (!list) return;
    this.askEl = node(`<div class="ask">${key ? `<kbd>${esc(key)}</kbd>` : list.map(([b, g]) => `<div data-b="${b}">${(g === 'tap' || g === 'hold') && BUTTON[b] ? BUTTON[b] : gesture(g, b === 'R' || b === 'right' ? 'R' : 'L')}</div>`).join('')}</div>`); this.root.append(this.askEl); if (this.at) this.lay(this.at);
  }
}
