// «Crea il tuo pugile»: the page where he is shaped, while he is looked at. What is changed there is a draft, seen at once
// on him and written in the career by «Salva». The shapes are in maker.js, what may be chosen in maker-rules.js.
import { T } from './text.js';
import { esc } from './hud.js';
import { btn, head, seg } from './bits.js';
import { BODIES } from './bodies.js';
import { LOOKS } from './looks.js';
import { OWN_FACE } from './own-face.js';
import { kept, keep, shoot } from './portrait.js';
import { weightOf } from './ranking.js';
import { bring, measure, ready } from './maker.js';
import { BEARDS, BODY, clean, EYE_COLOURS, HAIR_COLOURS, HAIRS, HEADS, HEIGHT, shaped, SKINS, STEPS } from './maker-rules.js';

export const TABS = ['body', 'head', 'hair', 'beard', 'skin'];
const REST = 110; // milliseconds left to the game between one body and the next, while a finger drags

export class Studio {
  constructor(app) { this.app = app; this.draft = {}; this.tab = 'body'; this.timer = 0; this.done = 0; }
  get career() { return this.app.career; }
  /** The face he started from. */
  get from() { return this.career.s.id || 'p_nino'; }
  get on() { return this.app.ui.root.firstElementChild?.dataset.page === 'maker'; }
  /** Something has been changed and not saved. */
  get dirty() { return JSON.stringify(clean({ ...this.draft, m: undefined })) !== this.was; }

  /** From the page of his boxer. */
  async open() {
    if (!this.career.started || this.opening) return;
    this.opening = true;
    try { await bring(); } catch { this.app.toast(T.maker.failed); return this.app.mirror(); } finally { this.opening = false; }
    const made = this.career.s.made;
    this.draft = { ...made, s: { ...made?.s } }; delete this.draft.m; this.tab = 'body'; this.was = JSON.stringify(clean(this.draft));
    this.seat(); this.draw();
  }
  /** The camera: the whole of him for the body, his head for the rest. */
  seat() { this.app.seat('maker', this.him(), { slot: this.tab === 'body' ? '' : 'head' }); }
  him() { return this.career.tryOn(clean(this.draft)); }

  // ---- the page ------------------------------------------------------------------------------------------------
  draw() {
    const M = T.maker, ui = this.app.ui, top = this.on ? ui.root.querySelector('.maker .scroll')?.scrollTop || 0 : 0;
    ui.set(`<section class="screen pg maker" data-page="maker">${head(M.title, 'makeBack')}<div class="air sight" aria-hidden="true"></div>
      <div class="desk"><p class="facts1" data-o="facts">${this.facts()}</p>${seg('makeTab', TABS.map((k) => M.tabs[k]), TABS.indexOf(this.tab))}<div class="scroll">${this[`${this.tab}Tab`]()}</div>
      <div class="row">${btn('makeReset', M.reset, 'ghost grow')}${btn('makeSave', M.save, 'red grow')}</div></div></section>`);
    const s = ui.root.querySelector('.maker .scroll'); if (s && this.kept === this.tab) s.scrollTop = top; this.kept = this.tab;
    const pad = ui.root.querySelector('.maker .sight'); let x = null; // a finger on him turns him round
    pad.onpointerdown = (e) => { x = e.clientX; try { pad.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } this.app.lobby.turn(0); };
    pad.onpointermove = (e) => { if (x !== null) { this.app.lobby.turn((e.clientX - x) * 0.012); x = e.clientX; } };
    pad.onpointerup = pad.onpointercancel = () => { x = null; this.app.lobby.turn(0, false); };
  }
  facts() {
    const made = clean(this.draft), [cm, kg, reach] = measure(this.from, made), R = T.roster;
    return `${R.classes[weightOf({ id: this.from, made: shaped(made) ? { m: [cm, kg, reach] } : undefined })]}<i>/</i>${R.cm(cm)}<i>/</i>${R.kg(kg)}<i>/</i>${T.maker.reach(reach)}`;
  }
  slider(k, label, v, lo = -STEPS, hi = STEPS) {
    return `<label class="opt"><span>${label}<b data-o="mk:${k}">${this.shown(k, v)}</b></span><input type="range" min="${lo}" max="${hi}" step="1" data-i="mk:${k}" value="${v}" aria-label="${esc(label)}"></label>`;
  }
  shown(k, v) { return k === 'h' ? T.roster.cm(+v) : +v > 0 ? `+${v}` : `${v}`.replace('-', '−'); }
  /** One of a list, or what the face he started from has. */
  choice(k, label, list, paint) {
    const on = this.draft[k], M = T.maker, one = (i, inner, name) => `<button data-a="makePick" data-v="${k}:${i}" class="${(on ?? '') === i ? 'on' : ''}" aria-pressed="${(on ?? '') === i}"${name ? ` aria-label="${esc(name)}"` : ''}>${inner}</button>`;
    if (paint) return `<h3 class="lbl">${label}</h3><div class="dots">${one('', `<i style="--c:${paint}"></i><small>${M.own}</small>`)}${list.map((c, i) => one(i, `<i style="--c:${c}"></i>`, `${label} ${i + 1}`)).join('')}</div>`;
    return `<h3 class="lbl">${label}</h3><div class="names7">${one('', M.own)}${list.map((name, i) => one(i, name)).join('')}</div>`;
  }
  bodyTab() {
    const M = T.maker;
    return `<div class="sls">${this.slider('h', M.height, this.draft.h ?? BODIES[this.from][0], ...HEIGHT)}${BODY.map((k) => this.slider(k, M.sliders[k], this.draft.s?.[k] || 0)).join('')}</div><p class="small">${M.fair}</p>`;
  }
  headTab() { const M = T.maker; return `<div class="sls">${HEADS.map((k) => this.slider(k, M.sliders[k], this.draft.s?.[k] || 0)).join('')}</div>` + this.choice('eyes', M.eyes, EYE_COLOURS, LOOKS[this.from].eyes); }
  hairTab() { const M = T.maker, L = LOOKS[this.from]; return this.choice('hair', M.cut, HAIRS.map(([s]) => M.cuts[s])) + this.choice('tint', M.tint, HAIR_COLOURS, L.hair.col); }
  beardTab() { const M = T.maker, L = LOOKS[this.from]; return this.choice('beard', M.beard, BEARDS.map((_, i) => M.beards[i])) + this.choice('tint', M.tint, HAIR_COLOURS, L.hair.col); }
  skinTab() { return this.choice('skin', T.maker.skin, SKINS, LOOKS[this.from].skin); }

  // ---- what is done there --------------------------------------------------------------------------------------
  show(tab) { if (!TABS[tab] || TABS[tab] === this.tab) return; this.tab = TABS[tab]; this.seat(); this.draw(); }
  /** A slider moves: its number at once, the body a moment later. */
  slide(k, v) {
    const d = this.draft, n = Math.round(+v); if (!Number.isFinite(n)) return;
    if (k === 'h') { if (n === BODIES[this.from][0]) delete d.h; else d.h = n; } else { d.s ||= {}; if (n) d.s[k] = n; else delete d.s[k]; }
    const label = this.app.ui.root.querySelector(`[data-o="mk:${k}"]`); if (label) label.textContent = this.shown(k, n);
    this.later();
  }
  pick(at) {
    const [k, i] = at.split(':'); if (i === '') delete this.draft[k]; else this.draft[k] = +i;
    this.draw(); this.preview();
  }
  reset() { this.draft = { s: {} }; this.draw(); this.preview(); }
  later() { if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; this.preview(); }, Math.max(0, REST - (performance.now() - this.done))); }
  preview() {
    clearTimeout(this.timer); this.timer = 0; if (!this.on) return;
    const p = this.him(); this.app.lobby.reshape(p);
    const f = this.app.ui.root.querySelector('[data-o="facts"]'); if (f) f.innerHTML = this.facts();
    this.done = performance.now();
  }
  save() {
    clearTimeout(this.timer); this.timer = 0;
    const made = clean(this.draft); if (shaped(made)) made.m = measure(this.from, made);
    this.career.make(made); this.app.sound.play('stamp', { v: 0.6 }); this.close(); setTimeout(() => this.portrait(), 60);
  }
  /** The arrow at the top: nothing is lost without being asked. */
  back() {
    if (!this.dirty) return this.close(); const M = T.maker;
    this.app.ui.add(`<div class="modal"><div class="sheet"><h2>${M.unsaved}</h2>${btn('makeSave', M.save, 'red wide')}${btn('makeDrop', M.drop, 'ghost wide')}${btn('makeStay', M.stay, 'ghost wide')}</div></div>`);
  }
  close() { clearTimeout(this.timer); this.timer = 0; this.app.lobby.reshape(this.career.player()); this.app.mirror(); }

  // ---- his portrait --------------------------------------------------------------------------------------------
  /** The pictures of him, wherever the game shows them: taken again only when he, or what he wears on them, has changed. */
  portrait() {
    const made = this.career.s.made, put = (q) => { OWN_FACE.url = q.url; OWN_FACE.poster = q.poster; };
    if (!made) { put({ url: '', poster: '' }); keep('', null); return; }
    if (shaped(made) && !ready()) return; // not before his shapes are here
    const p = this.career.player(), g = this.career.s.gear, mark = JSON.stringify([this.from, made, g.gloves, g.shorts, p.south]); let pics = kept(mark);
    if (!pics && this.app.stage) { pics = shoot(this.app.stage.r, p.id, p.look, p.south); keep(mark, pics); }
    if (pics) put(pics);
  }
}
