// Everything drawn over the fight and the exercises. Plain DOM: transforms and text only.
import { T } from './text.js';
import { gesture, GESTURE, icon } from './icons.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const RING = 270; // length of the medallion's progress line

export class Hud {
  /** root: under the touch surface. top: above it, for the medallion and the pause button. */
  constructor(root, top, { pause, medal, cam }) {
    Object.assign(this, { root, top, last: {}, timers: new Set(), tipsLeft: {}, keys: '' });
    this.act = { pause, medal, cam };
  }
  clear() { this.root.innerHTML = this.top.innerHTML = ''; this.top.classList.remove('over'); this.root.hidden = true; this.last = {}; for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.f = null; this.bar = this.cueEl = this.riseEl = this.hintEl = null; }
  soon(ms, f) { const t = setTimeout(() => { this.timers.delete(t); f(); }, ms); this.timers.add(t); }
  flash(el, ms) { this.root.append(el); this.soon(ms, () => el.remove()); return el; }
  put(k, el, css, v) { if (this.last[k] !== v) { this.last[k] = v; el.style.setProperty(css, v); } }
  text(k, el, v) { if (this.last[k] !== v) { this.last[k] = v; el.textContent = v; } }
  cls(k, el, c, on) { if (this.last[k] !== on) { this.last[k] = on; el.classList.toggle(c, on); } }

  // ---- fight ------------------------------------------------------------------------------
  fight(me, foe, rounds, south = false) {
    this.clear(); this.root.hidden = false;
    for (const e of [this.root, this.top]) e.classList.toggle('south', south); // left-handers see the ring mirrored: words and medallion swap sides too
    const side = (c, n) => `<div class="bx ${c}"><div class="nm">${esc(n)}</div><div class="hp"><i class="cap"></i><i class="ghost"></i><i class="fill"></i></div><div class="st2"><i></i></div><div class="pips"></div></div>`;
    const b = node(`<div class="bars">${side('p', me)}<div class="clock"><b>60</b><span></span></div>${side('f', foe)}</div>`);
    this.root.append(b);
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
    this.top.append(this.pauseB, this.camB, this.medal, this.ringEl);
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
    const full = m.p.grit >= 100 && m.phase === 'fight', a = m.p.act;
    this.put('grit', this.pr, 'stroke-dashoffset', (RING * (1 - m.p.grit / 100)).toFixed(1)); this.cls('full', this.medal, 'full', full); this.cls('off', this.medal, 'off', m.phase === 'count'); this.cls('over', this.top, 'over', m.phase === 'over');
    this.text('disc', this.disc, full ? T.hud.ready : T.hud.grit);
    // Timing ring of the signature punch: closes on the sweet spot.
    const on = !!(a && a.k === 'special' && !a.tapped && a.t < a.hit);
    if (this.last.ring !== on) { this.last.ring = on; this.ringEl.toggleAttribute('hidden', !on); }
    if (on) { const k = clamp(a.t / a.sweet, 0, 1.25); this.ringEl.style.transform = `translate(${innerWidth / 2}px, ${innerHeight * 0.74}px) scale(1.25)`; this.ringO.setAttribute('r', String(Math.max(8, 56 - 30 * k))); }
  }

  pop(text, cls = '', small = '') { for (const e of this.root.querySelectorAll('.pop')) e.remove(); this.flash(node(`<div class="pop ${cls}">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</div>`), 1050); }
  big(text, small = '', ms = 1500, where = '') { for (const e of this.root.querySelectorAll('.shout')) e.remove(); this.flash(node(`<div class="shout ${where}" style="animation-duration:${ms}ms">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</div>`), ms); }
  sig(name, tip) { this.flash(node(`<div class="sig"><b>${esc(name)}</b>${esc(tip)}</div>`), 2500); }
  number(n) { for (const e of this.root.querySelectorAll('.num')) e.remove(); this.flash(node(`<div class="num">${n}<small>${T.count.numbers[n] || ''}</small></div>`), 950); }
  /** Name of the view just chosen. */
  view(name) { for (const e of this.root.querySelectorAll('.viewn')) e.remove(); this.flash(node(`<div class="viewn">${icon('cam')}${esc(name)}</div>`), 1400); }
  hint(text, ms = 3200) { if (this.hintEl) this.hintEl.remove(); this.hintEl = this.flash(node(`<div class="hint">${esc(text)}</div>`), ms); }
  /** Contextual advice, each one shown only a few times. */
  /** Takes the hint away at once: something bigger is happening. */
  hush() { if (this.hintEl) this.hintEl.remove(); this.hintEl = null; }
  /** keys: '' for thumbs, 'gloves' or 'legs' for a keyboard: some gestures have another name there. */
  tip(id, times = 2) { const n = this.tipsLeft[id] ?? times; if (n <= 0 || (this.hintEl && this.hintEl.isConnected)) return false; this.tipsLeft[id] = n - 1; this.hint(T.tipKeys[this.keys]?.[id] || T.tips[id]); return true; }

  /** The stick under the thumb that leads the feet. s: { x, y, dx, dy } on the page, or null. */
  stick(s) {
    if (!s) { if (this.last.stick) { this.last.stick = false; this.stickEl.classList.remove('on'); } return; }
    if (!this.stickEl || !this.stickEl.isConnected) { this.stickEl = node('<div class="stick"><i></i></div>'); this.root.append(this.stickEl); }
    if (!this.last.stick) { this.last.stick = true; this.stickEl.classList.add('on'); }
    this.stickEl.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; this.stickEl.firstChild.style.transform = `translate(${s.dx.toFixed(1)}px, ${s.dy.toFixed(1)}px)`;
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
  drill(name) {
    this.clear(); this.root.hidden = false;
    this.root.append(node(`<div class="bars drillbar"><div class="bx p"><div class="nm">${esc(name)}</div><div class="hp"><i class="fill"></i></div></div><div class="clock"><b>0</b><span>%</span></div><div class="bx f"><div class="nm">&nbsp;</div></div></div>`));
    this.bar = this.root.querySelector('.drillbar .fill'); this.pct = this.root.querySelector('.drillbar .clock b'); this.combo = this.root.querySelector('.drillbar .f .nm');
    this.pauseB = node(`<button class="icon" id="pauseb" aria-label="${T.hud.pause}">${icon('pause')}</button>`); this.pauseB.onclick = () => this.act.pause(); this.top.append(this.pauseB);
    this.cueEl = node('<div class="cue" hidden></div>'); this.root.append(this.cueEl);
  }
  drillFrame(D, cue) {
    if (!this.bar) return;
    this.put('left', this.bar, 'transform', `scaleX(${clamp(1 - D.p).toFixed(3)})`); this.text('pct', this.pct, String(D.score)); this.text('streak', this.combo, D.streak > 2 ? T.call.streak(D.streak) : '\u00a0');
    this.showCue(cue);
  }
  showCue(cue) {
    const on = !!(cue && cue.show && cue.side), e = this.cueEl; if (!e) return;
    if (this.last.cue !== on) { this.last.cue = on; e.toggleAttribute('hidden', !on); }
    if (!on) return;
    const k = cue.type + cue.side; if (this.last.cueK !== k) { this.last.cueK = k; e.innerHTML = gesture(GESTURE[cue.type], cue.side); }
    e.style.transform = `translate(${cue.x.toFixed(1)}px, ${cue.y.toFixed(1)}px)`; e.style.opacity = String(0.35 + 0.65 * cue.k);
  }

  /** Big gestures on the two halves of the screen, for the lessons. show: { L, R }, each [kind, side of the drawing, number], or null. key: what does it on a keyboard; how: a few words about it. */
  zones(show, key = '', how = '') {
    if (this.zoneEl) this.zoneEl.remove(); this.zoneEl = null;
    if (!show) return;
    const one = (z) => `<div>${z ? `<span>${gesture(z[0], z[1])}${z[2] && !key ? `<kbd>${z[2]}</kbd>` : ''}</span>` : ''}</div>`;
    this.zoneEl = node(`<div class="zones on ${show.L && show.R ? '' : show.L ? 'l' : 'r'}">${one(show.L)}${one(show.R)}${key ? `<kbd class="keys">${esc(key)}</kbd>` : how ? `<b class="keys">${esc(how)}</b>` : ''}</div>`); this.root.append(this.zoneEl);
  }
}
