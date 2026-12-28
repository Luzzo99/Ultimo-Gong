// Everything drawn over the fight and the exercises. Plain DOM: transforms and text only.
import { dots, sided, T } from './text.js';
import { deedSign, drawn, gesture, icon, star } from './icons.js';
import { HALVES, LIVE } from './games.js';
import { GAUGES } from './scenes.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const knob = (k, body) => `<div class="knob ${k}" data-w="R" aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="b" cx="50" cy="50" r="46"/>${body}</svg></div>`;
/** The two buttons as they are drawn, in the ring and on the page of the controls. */
export const KNOBS = knob('guard', '<circle class="a" cx="50" cy="50" r="46" pathLength="100"/><g class="ic"><path d="M50 27l18 6.500v15c0 13-8 20.500-18 25.500-10-5-18-12.500-18-25.500v-15z"/></g>')
  + knob('dodge', '<g class="go"><path d="M34 32l18 18-18 18"/><path d="M53 32l18 18-18 18"/></g><path class="turn" d="M70 69C72 42 53 29 29 38M40 27 28 38l14 9"/>');
const DEED = `<div class="knob once" hidden><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="b" cx="50" cy="50" r="46"/><circle class="a" cx="50" cy="50" r="46" pathLength="100"/><g class="ic"></g></svg><p aria-live="polite"><b></b><small></small></p></div>`;
const SLIP = 10; // px that a finger may move and still have only touched
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const named = (w) => (w.k === 'finish' ? T.finishers[w.id].name : w.k === 'sign' ? T.special : T.moves[w.id].name);
const place = (e, q, shade) => { const s = e.style; s.width = s.height = `${(q.r * 2).toFixed(1)}px`; s.left = `${(q.x - q.r).toFixed(1)}px`; s.top = `${(q.y - q.r).toFixed(1)}px`; s.setProperty('--shade', String(shade)); };

export class Hud {
  /** root: under the touch surface; nothing in there can be touched. top: above it, for the clock, that pauses. */
  constructor(root, top, { pause }) { Object.assign(this, { root, top, last: {}, timers: new Set(), tipsLeft: {}, keys: false, sign: '', at: null, act: { pause } }); }
  clear() { this.root.innerHTML = this.top.innerHTML = ''; this.top.classList.remove('over'); this.root.hidden = true; this.last = {}; for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.f = null; this.game = this.gauge = this.zones = this.queueEl = this.breath = this.bar = this.cueEl = this.riseEl = this.hintEl = this.gritEl = this.pauseB = this.glowEl = this.askEl = this.badge = this.knobEl = this.deedEl = this.thirdEl = this.aidEl = null; this.ruleMax = 0; this.root.classList.remove('aided', 'marked'); }
  soon(ms, f) { const t = setTimeout(() => { this.timers.delete(t); f(); }, ms); this.timers.add(t); }
  flash(el, ms) { this.root.append(el); this.soon(ms, () => el.remove()); return el; }
  put(k, el, css, v) { if (this.last[k] !== v) { this.last[k] = v; el.style.setProperty(css, v); } }
  text(k, el, v) { if (this.last[k] !== v) { this.last[k] = v; el.textContent = v; } }
  cls(k, el, c, on) { if (this.last[k] !== on) { this.last[k] = on; el.classList.toggle(c, on); } }

  // ---- fight ------------------------------------------------------------------------------
  /** marks: where on the line of the grit the special moves become possible, in hundredths. rule: { k, max } of tonight, or null; part: which fight of a tournament this is, in words. */
  fight(me, foe, rounds, south = false, rule = null, part = '', marks = []) {
    this.clear(); this.root.hidden = false;
    this.root.classList.toggle('south', south); // left-handers see the ring mirrored: words swap sides too
    const side = (c, n) => `<div class="bx ${c}"><div class="nm">${esc(n)}</div><div class="hp"><i class="cap"></i><i class="ghost"></i><i class="fill"></i></div><div class="st2"><i></i></div>${c === 'p' ? `<div class="gr" role="img" aria-label="${T.hud.grit}"><i></i>${marks.map((x) => `<u style="left:${x}%"></u>`).join('')}</div><em>${T.hud.ready}</em>` : ''}<div class="pips"></div>${c === 'f' ? '<div class="mind" aria-live="polite"></div>' : ''}</div>`;
    const b = node(`<div class="bars">${side('p', me)}<div class="clock"><b>60</b><span></span></div>${side('f', foe)}</div>`);
    this.root.append(b); const R = rule && T.map.rules[rule.k]; this.badge = null; this.ruleMax = rule?.max;
    if (R || part) { this.badge = node(`<div class="tonight">${esc(part || (typeof R[2] === 'function' ? R[2](0, rule.max) : R[2]))}</div>`); this.root.append(this.badge); }
    const g = (c) => { const e = b.querySelector('.bx.' + c); return { e, cap: e.querySelector('.cap'), ghost: e.querySelector('.ghost'), fill: e.querySelector('.fill'), st: e.querySelector('.st2 i'), pips: e.querySelector('.pips'), lag: 1, wait: 0, was: 1 }; };
    this.f = { p: g('p'), f: g('f'), t: b.querySelector('.clock b'), r: b.querySelector('.clock span'), rounds };
    this.gritEl = b.querySelector('.gr i'); this.clock();
    this.ringEl = node('<svg class="ring" viewBox="0 0 120 120" hidden><circle class="t" cx="60" cy="60" r="26"/><circle class="o" cx="60" cy="60" r="54"/></svg>'); this.ringO = this.ringEl.querySelector('.o');
    this.top.append(this.ringEl); this.glows(); this.buttons();
    this.moves();
  }
  /** The line that names the move that is possible: for the keyboard, a controller, or whoever keeps the gesture alone. */
  moves() { this.deedEl = node(`<div class="deed" aria-live="polite" hidden><span></span><div><b></b><small></small><div class="ink"><i></i></div></div></div>`); this.root.append(this.deedEl); this.deedI = this.deedEl.querySelector('i'); }
  /** What a special move would do now, by its name, as long as the moment lasts. w: see offers() in sim.js; left: share of the time still there. touch: it is a
   *  button, drawn where thumbs.js feels it; otherwise words to read, with the key that does it. */
  deed(w, left = 1, touch = false) {
    this.third(touch ? w : null, left); if (touch) w = null;
    const e = this.deedEl; if (!e) return; const k = w ? w.k + w.id : ''; if (this.last.deed !== k) { this.last.deed = k; e.hidden = !w; if (!w) return;
      e.className = `deed ${w.k}`; e.querySelector('span').innerHTML = this.sign ? `<kbd>${esc(this.sign)}</kbd>` : gesture('vee'); e.querySelector('b').textContent = named(w); e.querySelector('small').textContent = w.k === 'finish' ? (this.sign ? T.hud.finishKey : T.hud.finish) : ''; if (w.k === 'finish') this.hush(); }
    if (w) this.put('deedK', this.deedI, 'transform', `scaleX(${clamp(left).toFixed(2)})`);
  }
  /** The third button: it comes with a small leap, its ring empties with the time that is left, and it goes when that is over. */
  third(w, left) {
    const e = this.thirdEl; if (!e) return; const k = w ? w.k + w.id : '';
    if (this.last.third !== k) {
      this.last.third = k; e.hidden = !w; if (!w) return; const q = this.at && this.at[w.k === 'finish' ? 'last' : 'deed']; if (q) place(e, q, this.shade);
      e.className = `knob once ${w.k}${this.told.has(k) && w.k !== 'finish' ? ' told' : ''}`; this.told.add(k); /* its name the first time in a fight, then the sign is enough: the words lie on his legs */ e.querySelector('.ic').innerHTML = deedSign(w); e.querySelector('b').textContent = named(w); e.querySelector('small').textContent = w.k === 'finish' ? T.hud.finishKey : w.k === 'sign' ? T.hud.sign : ''; if (w.k === 'finish') this.hush();
      e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
    }
    if (w) { const n = Math.round(clamp(left) * 50) * 2; if (this.last.thirdQ !== n) { this.last.thirdQ = n; this.thirdA.style.strokeDashoffset = String(100 - n); } }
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
    const on = !!(a && a.k === 'special' && !a.tapped && a.t < a.hit && (!a.beats || (a.sure && a.t > a.from))), from = a?.from || 0;
    if (this.last.ring !== on) { this.last.ring = on; this.ringEl.toggleAttribute('hidden', !on); }
    if (on) { const k = clamp((a.t - from) / (a.sweet - from), 0, 1.25); this.ringEl.style.transform = `translate(${innerWidth / 2}px, ${innerHeight * (innerWidth > innerHeight ? 0.74 : 0.66)}px) scale(1.25)`; this.ringO.setAttribute('r', String(Math.max(8, 56 - 30 * k))); }
  }

  pop(text, cls = '', small = '') { for (const e of this.root.querySelectorAll('.pop')) e.remove(); this.flash(node(`<div class="pop ${cls}${String(text).length > 12 ? ' long' : ''}">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</div>`), 1050); }
  big(text, small = '', ms = 1500, where = '') { for (const e of this.root.querySelectorAll('.shout')) e.remove(); this.flash(node(`<div class="shout ${where}" style="animation-duration:${ms}ms">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</div>`), ms); }
  /** What the other one is about to do. Standing up there is room for its name alone above the two heads: what it is goes where the advice goes. */
  sig(name, tip) { this.flash(node(`<div class="sig"><b>${esc(name)}</b><span>${esc(tip)}</span></div>`), 2500); if (innerHeight > innerWidth) this.hint(tip, 2500); }
  /** The count has the top of the screen for itself; 0: it is over. */
  number(n) { for (const e of this.root.querySelectorAll('.num, .shout, .pop')) e.remove(); if (n) this.flash(node(`<div class="num">${n}<small>${T.count.numbers[n] || ''}</small></div>`), 950); }
  /** Name of the view just chosen. */
  view(name) { for (const e of this.root.querySelectorAll('.viewn')) e.remove(); this.flash(node(`<div class="viewn">${icon('cam')}${esc(name)}</div>`), 1400); }
  hint(text, ms = 3200) { if (this.hintEl) this.hintEl.remove(); this.hintEl = this.flash(node(`<div class="hint">${esc(text)}</div>`), ms); }
  /** Takes the hint away at once: something bigger is happening. all: the name of what the other one was about to do goes too, where this one's name comes. */
  hush(all) { if (all) for (const e of this.root.querySelectorAll('.sig')) e.remove(); if (this.hintEl) this.hintEl.remove(); this.hintEl = null; }
  /** Contextual advice, each one shown only a few times. keys: whether the player has a keyboard, where some things have another name. */
  tip(id, times = 2) { const n = this.tipsLeft[id] ?? times; if (n <= 0 || (this.hintEl && this.hintEl.isConnected)) return false; const text = this.says ? this.says(id) : sided(T.tips[id], this.at?.flip); if (!text) return false; this.tipsLeft[id] = n - 1; this.hint(text); return true; } // says: the same advice for keys or for a controller

  /** The punch gathered behind the gloves: a ring that closes around the thumb that keeps the guard up. Seen from behind, the gloves
   *  are hidden by the head. load: 0…1; at: where that thumb is, or nothing for keys and gamepad. */
  charge(load, at) {
    const on = load > 0.02; if (!on && !this.last.loadOn) return;
    if (!this.loadEl || !this.loadEl.isConnected) { this.loadEl = node('<svg class="load" viewBox="0 0 120 120" aria-hidden="true" hidden><circle class="b" cx="60" cy="60" r="50"/><circle class="a" cx="60" cy="60" r="50" pathLength="100"/></svg>'); this.loadA = this.loadEl.querySelector('.a'); this.root.append(this.loadEl); for (const k of ['loadOn', 'loadK', 'loadFull', 'loadX']) delete this.last[k]; }
    if (this.last.loadOn !== on) { this.last.loadOn = on; this.loadEl.toggleAttribute('hidden', !on); } if (!on) return;
    const k = Math.round(load * 40) / 40, p = at || (this.at && this.at.right) || { x: innerWidth * 0.75, y: innerHeight * 0.7 }, x = `${p.x.toFixed(0)},${p.y.toFixed(0)}`;
    if (this.last.loadK !== k) { this.last.loadK = k; this.loadA.style.strokeDashoffset = String(100 - k * 100); } this.cls('loadFull', this.loadEl, 'full', load >= 1);
    if (this.last.loadX !== x) { this.last.loadX = x; this.loadEl.style.transform = `translate(${p.x.toFixed(0)}px, ${p.y.toFixed(0)}px)${p.r ? ` scale(${((p.r + 9) / 57.5).toFixed(3)})` : ''}`; } // around the button, when it is the button that is held
  }

  // ---- the two buttons: the only things on the glass that have a place ----------------------------
  /** Drawn here, felt by thumbs.js: nothing in this layer can be touched. */
  buttons() {
    const [guard, dodge] = node(`<div>${KNOBS}</div>`).children; guard.hidden = dodge.hidden = true; this.knobEl = { guard, dodge };
    this.knobA = this.knobEl.guard.querySelector('.a'); for (const k of ['guard', 'dodge']) this.root.append(this.knobEl[k]);
    this.thirdEl = node(DEED); this.thirdA = this.thirdEl.querySelector('.a'); this.root.append(this.thirdEl); this.told = new Set(); delete this.last.third; delete this.last.thirdQ;
    for (const k of Object.keys(this.last)) if (/^kn/.test(k)) delete this.last[k]; if (this.at) this.lay(this.at);
  }
  /** Which of the two are there. */
  offer(guard, dodge) { const E = this.knobEl; if (!E) return; if (this.last.knG !== guard) { this.last.knG = guard; E.guard.hidden = !guard; } if (this.last.knD !== dodge) { this.last.knD = dodge; E.dodge.hidden = !dodge; } }
  /** How they are now. on, low: the gloves; left: how much guard there is, 0 to 1; way: what the dodge would be (see sight() in flow.js), or ''; held: a thumb on it;
   *  ready: whether it would be answered at once; now: time to touch it, for whoever is learning. */
  press({ on, low, left = 1, way = '', held = false, ready = true, now = false }) {
    const E = this.knobEl; if (!E) return; const q = Math.round(clamp(left) * 50) * 2;
    this.cls('knOn', E.guard, 'on', on); this.cls('knLow', E.guard, 'low', low); if (this.last.knQ !== q) { this.last.knQ = q; this.knobA.style.strokeDashoffset = String(100 - q); } this.cls('knWeak', E.guard, 'weak', left < 0.3);
    if (this.last.knW !== way) { this.last.knW = way; E.dodge.dataset.w = way; } this.cls('knHeld', E.dodge, 'on', held); this.cls('knOff', E.dodge, 'off', !ready); this.cls('knNow', E.dodge, 'now', now);
  }

  // ---- light on the edges ---------------------------------------------------------------
  /** A light on the edges of the glass: to the side where a beginner should go, or below when it is time for the guard. */
  glows() { for (const k of Object.keys(this.last)) if (/^glow/.test(k)) delete this.last[k]; this.glowEl = node('<div class="glow" aria-hidden="true"><i class="left"></i><i class="right"></i><i class="guard"></i></div>'); this.root.prepend(this.glowEl); }
  /** now: 'left', 'right', 'guard' or ''. */
  glow(now) { if (this.glowEl) for (const e of this.glowEl.children) this.cls('glow' + e.className.split(' ')[0], e, 'on', now === e.className.split(' ')[0]); }
  /** Where the thumbs rest (leg: the one that walks), and the two buttons: see rest() and knobs() in thumbs.js; split: where one half of the glass ends; flip: the buttons have changed places. shade: how much of the buttons can be seen. */
  lay(at, shade = this.shade ?? 0.8) {
    delete this.last.aidAt; this.at = at; this.shade = shade; this.root.style.setProperty('--split', at.split ?? 0.5); if (at.last) this.root.style.setProperty('--third', `${Math.round(innerHeight - at.last.y + at.last.r + 12)}px`); if (this.knobEl) { for (const k of ['guard', 'dodge']) if (at[k]) place(this.knobEl[k], at[k], shade); if (this.thirdEl) { delete this.last.third; this.thirdEl.hidden = true; this.thirdEl.classList.toggle('flip', at.deed && at.deed.x < innerWidth / 2); } }
    if (this.askEl) for (const e of this.askEl.children) if (at[e.dataset.b]) Object.assign(e.style, { left: `${at[e.dataset.b].x}px`, top: `${at[e.dataset.b].y}px` });
  }

  // ---- the mark: one boost, the one that would help now ---------------------------------------------
  /** A finger on the mark. Lifted where it went down, it has touched it; if it moves it is turning the view, as anywhere else up there, and spends nothing: the mark stands in the strip of the camera. Fingers and not clicks: with the other thumb on the glass a click may never come. */
  touch(e) {
    let at = null; const mine = (q) => !!at && q.pointerId === at.id, gone = (q) => at.gone || (at.gone = Math.hypot(q.clientX - at.x, q.clientY - at.y) > SLIP);
    e.onpointerdown = (q) => { if (q.button) return; q.preventDefault(); try { e.setPointerCapture(q.pointerId); } catch { /* synthetic events */ } at = { id: q.pointerId, x: q.clientX, y: q.clientY, gone: false }; };
    e.onpointermove = (q) => { if (mine(q) && gone(q)) this.act.gaze?.(q, at); };
    const up = (q, ok) => { if (!mine(q)) return; const a = at, moved = gone(q); at = null; if (moved) this.act.gaze?.(q, a, true); else if (ok) this.act.aid?.(); }; e.onpointerup = (q) => up(q, true); e.onpointercancel = e.onlostpointercapture = (q) => up(q, false); // taken away by the phone, or the mark has gone from under it: it has not touched
    e.onclick = (q) => { if (!q.detail) this.act.aid?.(); }; // a key, a screen reader
  }
  /** id: which one, '' none; coins: what it costs; on: it has been touched once, and says what it is; left: how much there is still of the one that lasts, 0 to 1; floor: where the strip of the camera ends, in pixels from the top. It is not drawn
   *  where it would come out of it: down there every point of the glass is a punch, and in the corner there are all four. How it is touched: touch(). */
  aid(id, coins, on, left = 0, floor = Infinity) {
    const run = !id && left > 0, k = id ? `${id} ${coins}` : run ? 'run' : ''; let e = this.aidEl;
    if (!e) { if (!k) return; e = this.aidEl = node('<div class="aid" role="button" hidden></div>'); this.touch(e); this.top.append(e); for (const x of ['aid', 'aidAt', 'aidOn', 'aidRun', 'aidK']) delete this.last[x]; }
    if (this.last.aid !== k) {
      this.last.aid = k; if (k) { const A = T.aid, n = run ? 'adrenalina' : id; e.innerHTML = icon(A.icons[n]) + (run ? '' : `<span>${A.names[n]} ${A.does[n]} <b>${icon('coin')}${dots(coins)}</b><small>${A.again}</small></span>`); e.setAttribute('aria-label', run ? A.names[n] : `${A.names[n]}. ${A.long[n]}. ${T.pt(coins)}`); }
      this.cls('aidRun', e, 'run', run);
    }
    const at = `${innerWidth} ${innerHeight} ${Math.round(floor)}`; if (k && this.last.aidAt !== at) { this.last.aidAt = at; e.hidden = false; this.last.aidIn = e.getBoundingClientRect().bottom <= floor; } const off = !k || !this.last.aidIn; if (e.hidden !== off) e.hidden = off; this.cls('aidSeen', this.root, 'marked', !off); // the big words leave it its corner
    this.cls('aidOn', e, 'on', !!on); if (run) this.put('aidK', e, '--k', left.toFixed(2));
  }
  /** The bars as they are, at once, without what a blow has just taken: a fight that is taken up again. */
  still(m) { if (!this.f) return; for (const w of ['p', 'f']) this.f[w].lag = this.f[w].was = clamp(m[w].hp / m[w].max); this.frame(m, 0); }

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
    this.clear(); this.root.hidden = false; this.game = game; const air = game && game.goals.find((g) => g[0] === 'breath'); // how much breath the third star wants at the end
    this.root.append(node(`<div class="bars drillbar"><div class="bx p"><div class="nm">${esc(name)}</div><div class="hp"><i class="fill"></i></div>${air || (game && game.kind === 'spar') ? `<div class="st2"><i></i>${air ? `<u style="left:${air[1]}%"></u>` : ''}</div>` : ''}<div class="lv">${game ? `${T.level} ${game.level + 1}` : ''}</div></div><div class="clock"><b>0</b><span class="mult"></span></div><div class="bx f goals">${game ? game.goals.map(() => `<div>${star(false)}<span></span></div>`).join('') : ''}</div></div>`));
    this.bar = this.root.querySelector('.drillbar .fill'); this.pct = this.root.querySelector('.drillbar .clock b'); this.combo = this.root.querySelector('.drillbar .mult'); this.goalEl = [...this.root.querySelectorAll('.goals > div')]; this.breath = this.root.querySelector('.drillbar .st2 i');
    this.clock(); this.glows(); this.buttons();
    this.cueEl = node('<div class="cue" hidden></div>'); this.root.append(this.cueEl);
    if (game && !LIVE.includes(game.kind)) { this.queueEl = node('<div class="queue" aria-hidden="true"></div>'); this.root.append(this.queueEl); }
    if (game && game.kind === 'spar') this.moves();
    if (game) { this.glass(game.kind); this.gauge = GAUGES[game.kind] ? GAUGES[game.kind](this, game) : null; }
  }
  /** The glass for this exercise, or for this station of a circuit: two halves where each thumb has its own. */
  glass(kind) { const on = HALVES.includes(kind); if (on === !!this.zones) return; if (on) return this.halves(); this.zones.remove(); this.zones = null; for (const k of ['zL', 'zR', 'zzL', 'zzR']) delete this.last[k]; }
  drillFrame(D, cue) {
    if (!this.bar || !this.game) return; const y = D.y, W = D.station || D;
    this.put('left', this.bar, 'transform', `scaleX(${clamp(1 - D.p).toFixed(3)})`); this.text('pct', this.pct, dots(y.points)); this.text('streak', this.combo, `×${y.mult}`); this.put('rise', this.combo, '--k', y.rise.toFixed(2)); this.cls('hotm', this.combo, 'hot', y.mult > 1);
    this.game.goals.forEach((g, i) => { const [what, n] = g, v = y.value(what), e = this.goalEl[i], cap = what === 'react' || what === 'taken'; this.text('g' + i, e.lastChild, what === 'points' ? dots(n) : what === 'breath' ? `${T.goal.breath} ${n}%` : cap ? `${v}/${n} ${T.goal[what]}` : `${Math.min(v, n)}/${n} ${T.goal[what]}`); this.cls('gm' + i, e, 'met', y.met(g)); this.cls('gx' + i, e, 'gone', what === 'taken' && v > n); });
    if (this.breath) { this.put('air', this.breath, 'transform', `scaleX(${(D.breath / 100).toFixed(3)})`); this.cls('gasp', this.breath.parentNode.parentNode, 'dry', D.breath < 30); }
    if (this.queueEl) this.queue(W); if (this.zones) { const n = W.next, near = n && n.at - W.t < 0.62, s = near ? n.side : ''; for (const [i, k] of ['L', 'R'].entries()) { this.cls('z' + k, this.zones.children[i], 'on', s === k || s === 'A' || s === 'B'); this.cls('zz' + k, this.zones.children[i], 'two', s === 'B'); } }
    if (this.gauge) this.gauge.frame(D, cue); this.showCue(cue);
  }
  /** What comes next, one after the other. Written again only when it changes. */
  queue(D) {
    const L = D.ahead(6), key = L.map((n) => (n.act || n.type) + n.side + (n.done ? (n.q > 0.3 ? 1 : 0) : '')).join() + (D.next ? L.indexOf(D.next) : ''); if (this.last.queue === key) return; this.last.queue = key;
    this.queueEl.innerHTML = L.map((n) => `<i class="${n.done ? (n.q > 0.3 ? 'ok' : 'ko') : n === D.next ? 'now' : ''} ${n.act === 'slip' ? 'slip' : ''}">${n.act === 'slip' ? gesture('slipB', n.side === 'L' ? 'L' : 'R') : n.of ? gesture(...drawn(n.type, n.side)) : `<b>${n.side === 'B' ? '2' : n.side === 'A' ? '=' : T.hand[n.side]}</b>`}</i>`).join('');
  }
  showCue(cue) {
    const on = !!(cue && cue.show && cue.side), e = this.cueEl; if (!e) return;
    if (this.last.cue !== on) { this.last.cue = on; e.toggleAttribute('hidden', !on); }
    if (!on) return; this.cls('cueg', e, 'go', !!cue.go);
    const k = cue.type + cue.side; if (this.last.cueK !== k) { this.last.cueK = k; e.innerHTML = gesture(...drawn(cue.type, cue.side)); }
    e.style.transform = `translate(${cue.x.toFixed(1)}px, ${cue.y.toFixed(1)}px)`; e.style.opacity = String(0.35 + 0.65 * cue.k);
  }

  /** What to do, shown by a finger that does it, where the thumb is. list: [thumb, gesture, side] or null; thumb: left or right, which are hands, and then that half of the glass is lit (name: and says whose it is); leg, guard, dodge, deed: a place, see lay().
   *  key: what does it on a keyboard. */
  ask(list, key = '') {
    if (this.askEl) this.askEl.remove(); this.askEl = null; if (!list) return; const lit = key ? [] : ['left', 'right'].filter((k) => list.some(([b]) => b === k));
    this.askEl = node(`<div class="ask" aria-hidden="true">${key ? `<kbd>${esc(key)}</kbd>` : lit.map((k) => `<u class="${k}"></u>`).join('') + list.map(([b, g, s]) => `<div data-b="${b}" class="${g} ${s || ''}">${g === 'name' ? `<b>${T.controls.hands[+(b === 'right')]}</b>` : '<s></s><i></i>'}</div>`).join('')}</div>`); this.root.append(this.askEl); if (this.at) this.lay(this.at);
  }
}
