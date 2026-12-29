// The map of the career: what is written over the globe, and what a finger does to it. The rules are in world.js, the globe
// in globe.js. Three pages: the whole world ('mondo'), a zone, a stop. Clicks come back through app.do, like in ui.js.
import { Globe, ORDER } from './globe.js';
import { gap } from './atlasmath.js';
import { ACT, actOf, ahead, BOOST, card, doneOf, extras, levelOf, met, missing, purseOf, stop, STOPS, stopOpen, stopWon, titles, TOUR, zone, zoneOpen, ZONES } from './world.js';
import { FOES, foe } from './roster.js';
import { item } from './career.js';
import { divisionOf } from './divisions.js';
import { icon, star } from './icons.js';
import { T } from './text.js';
import { esc } from './hud.js';
import { ada, btn, face, ico, myFace, perks, picture } from './bits.js';

const M = T.map, wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Where the name of a zone is written on the whole world: apart from its neighbours. */
const FLAG = { italia: [36, 8], europa: [60, 8], messico: [19, -104], usa: [42, -98], medio: [22, 54, 0.24], asia: [38, 104], resto: [-14, -36] }; // the third number: how much of half the board it stands to the right of its place, so that Italy is not behind it
/** The town of a zone's gym: where he stays while he is there. */
export const homeOf = (z) => z.stops.find((p) => p.kind === 'gym') || zone('italia').stops[0];
const pips = (n, of) => `<span class="pips4" role="img" aria-label="${M.done(n, of)}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
/** Whoever is met at a stop, in order. */
const rivals = (p) => (p.field ? p.field.map(([id]) => foe(id)) : p.foe ? [foe(p.foe)] : []);
const names = (p) => rivals(p).map((f) => f.nick);
/** The champions of the weights are challengers by the rules, but nobody would call them that. */
const kindOf = (p) => (p.zone === 'mondo' && p.kind === 'rival' && !p.act ? M.champ5 : M.kind[p.kind]);
/** A stop of the last zone that is somewhere else in the world: looked at like a town of its own. */
const away = (p) => p.zone === 'mondo' && p.id !== 'mo-title';

export class Atlas {
  constructor(app) { this.app = app; this.globe = null; this.zone = 'mondo'; this.stop = ''; this.pins = []; this.shown = {}; this.busy = 0; }
  get s() { return this.app.career.s; }
  get root() { return this.app.ui.root.querySelector('.atlas'); }
  /** The globe is made the first time somebody looks at it. */
  make() { return (this.globe ??= new Globe(this.app.stage)); }

  // ---- pages -------------------------------------------------------------------------------------------------
  /** at: { zone, stop, news: zones just opened }. */
  open({ zone: z = 'mondo', stop: p = '', news = [] } = {}) {
    const g = this.make(); this.news = news.map((x) => x.id); this.busy = 0;
    this.app.ui.set(`<section class="screen atlas"><div class="sphere"><div class="pins"></div></div><div class="head">${ico('mapBack', 'back', T.back)}<h2>${M.title}</h2><span class="belts"></span></div><div class="folio"><div class="tour" role="tablist"></div><div class="scroll"></div><div class="foot"></div></div></section>`);
    this.fingers(this.root.querySelector('.sphere')); this.tour = this.root.querySelector('.tour');
    const { lat, lon } = { lat: 30, lon: 12 }; if (!this.seen) { this.seen = true; this.layout(); g.goto(lat, lon, 150, true); }
    this.go(z, p);
    if (news.length) this.reveal(news);
  }
  go(z, p = '') {
    if (p) z = stop(p).zone; const was = this.zone; this.zone = z; this.stop = p; if (z === 'mondo' && !p) this.news = this.news || [];
    this.draw(was !== z); this.look();
  }
  back() { if (this.busy) return; if (this.stop && this.zone !== 'mondo') this.go(this.zone); else if (this.zone !== 'mondo' || this.stop) this.go('mondo'); else this.app.do('hub'); }
  /** Where to look: the whole zone, or closer to the town of the open stop. */
  view(z) {
    const p = this.stop && stop(this.stop); if (!p || (p.zone === 'mondo' && !away(p))) return z.view;
    const deg = away(p) ? 24 : z.view[2] * 0.62, f = this.globe.free; return [p.at[0] + (36 * deg) / Math.min(f.w, f.h), p.at[1], deg]; // in the middle goes the pin with its name, that rise 73 px over the town: on a short screen they went under the heading
  }
  /** Turns the globe to what is being read. */
  look(cut) {
    const g = this.globe, z = zone(this.zone); this.layout(); this.paint();
    const here = homeOf(zone(this.s.at)).at, p = this.stop && stop(this.stop);
    if (p && (p.zone !== 'mondo' || away(p))) { g.goto(...this.view(z), cut); g.line(here, p.at); } else if (p) { g.goto(...z.view, cut); g.line(null); } else if (this.zone === 'mondo') { const v = zone(this.s.at).view; g.goto(Math.max(8, Math.min(34, v[0])), v[1], 150, cut); g.line(null); } else { const v = g.fit(this.view(z), z.stops.filter((q) => !q.far).map((q) => q.at)); g.goto(v.lat, v.lon, v.deg, cut); const h = homeOf(z).at; g.line(z.id === this.s.at ? null : here, h); }
    if (cut) this.pin(); // the phone was turned: the names go where there is room now
  }
  paint() { const s = this.s, w = titles(s), st = {}; for (const z of ORDER) { const q = zone(z); if (q) st[z] = { open: zoneOpen(s, q) && !(this.dim || []).includes(z), gold: w.includes(z) }; } this.globe.paint(st, this.zone === 'mondo' ? '' : this.zone); }

  draw(turned = true) {
    const s = this.s, r = this.root; if (!r) return; const won = titles(s), p = this.stop && stop(this.stop);
    r.classList.toggle('one', !!p); r.style.setProperty('--g', `var(--${this.zone})`);
    r.querySelector('.belts').innerHTML = TOUR.map((z) => `<i class="${won.includes(z.id) ? 'on' : ''}" title="${esc(z.champ)}"></i>`).join(''); r.querySelector('.belts').setAttribute('aria-label', M.titles(won.length)); r.querySelector('.belts').setAttribute('role', 'img');
    this.tour.innerHTML = [{ id: 'mondo', name: M.all }, ...TOUR].map((z) => { const all = z.id === 'mondo', open = all || zoneOpen(s, z); return `<button role="tab" data-a="zone" data-v="${z.id}" class="${z.id === this.zone && !(p && all) ? 'on' : ''} ${open ? '' : 'lock'}" aria-selected="${z.id === this.zone}">${all ? icon('globe') : open ? '' : icon('lock')}${esc(z.name)}${!all && this.fresh(z) ? '<u></u>' : ''}</button>`; }).join('');
    const on = this.tour.querySelector('.on'); if (on) this.tour.scrollTo({ left: on.offsetLeft - (this.tour.clientWidth - on.offsetWidth) / 2, behavior: turned && this.shown.t ? 'smooth' : 'auto' }); this.shown.t = 1;
    const [body, foot] = p ? this.page(p) : [this.zone === 'mondo' ? this.world() : this.list(zone(this.zone)), '']; const box = r.querySelector('.folio .scroll'); box.innerHTML = body; box.scrollTop = 0; r.querySelector('.foot').innerHTML = foot; r.querySelector('.foot').hidden = !foot;
    const now = box.querySelector('.spot.now'), low = now ? now.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom : 0; if (low > 0) box.scrollTop = low + 4; // whose turn it is must be in sight
    this.pin();
  }
  /** Open, not visited, nothing won there yet. */
  fresh(z) { const s = this.s; return z.id !== 'italia' && z.id !== s.at && zoneOpen(s, z) && !z.stops.some((p) => s.won.includes(p.id)); }

  /** What is missing to open a zone or a stop, in words. */
  need(p) { const t = missing(this.s, p); if (!t) return ''; const q = stop(t); return q ? M.needStop(q.name, q.city) : t === 'fulmine' ? M.needAll : M.needFoe(foe(t).nick); }

  world() {
    const s = this.s, w = zone('mondo'), n = titles(s).length, last = stop('mo-title'), won = s.won.includes('mo-title'), cup = w.stops.find((p) => p.kind === 'cup'), five = w.stops.filter((p) => away(p) && !p.act && p !== cup), [got, of] = extras(s, w), [done, all] = actOf(s), next = ahead(s, 'mondo'), on = (p) => next && next.stop && next.stop.id === p.id;
    // The last tournament and the champions of the weights come out when there is a champion of the world, and not before; the act of the legend when he has beaten all five.
    const more = [won && [M.champs, got, of, M.champsSay, five], won && got === of && [M.act, done, all, M.actSay, ACT]].filter(Boolean).map(([name, n, m, say, l]) => `<div class="zn sub"><h4>${name}</h4><span class="small">${M.done(n, m)}</span></div><p class="lead">${say}</p>${l.map((p) => this.row(p, on(p))).join('')}`).join('');
    return `<p class="lead">${done === all ? (stopWon(s, cup) ? M.wonAll : M.wonAct(cup.city)) : got === of ? M.wonFive : won ? M.wonWorld : M.intro}</p>${TOUR.map((z) => { const open = zoneOpen(s, z), here = z.id === s.at; return `<button class="spot zone ${open ? '' : 'lock'}" style="--g:var(--${z.id})" data-a="zone" data-v="${z.id}"><span class="ic">${icon(open ? 'pin' : 'lock')}</span><span class="grow"><b>${esc(z.name)}</b><span class="small">${open ? (here ? M.here : this.fresh(z) ? M.fresh : titles(s).includes(z.id) ? esc(z.champ) : esc(this.towns(z))) : esc(this.need(z))}</span></span>${pips(doneOf(s, z), 4)}</button>`; }).join('')}
      <button class="spot zone last ${zoneOpen(s, w) ? '' : 'lock'}" style="--g:var(--mondo)" data-a="stop" data-v="mo-title"><span class="ic">${icon('belt')}</span><span class="grow"><b>${esc(last.name)}</b><span class="small">${won ? esc(w.champ) : zoneOpen(s, w) ? M.yours : M.needTitles(7 - n)}</span></span>${pips(n, 7)}</button>${won ? this.row(cup, on(cup)) : ''}${more}`;
  }
  towns(z) { return [...new Set(z.stops.map((p) => p.city))].join(', '); }

  list(z) {
    const s = this.s, open = zoneOpen(s, z), next = ahead(s, z.id), [got, of] = extras(s, z), row = (p) => this.row(p, open && next && (next.stop ? next.stop.id === p.id : z.id === 'italia' && p.id === (next.foe.final ? 'it-title' : 'it-bout')));
    return `<div class="zn"><h3>${esc(z.name)}</h3>${pips(doneOf(s, z), 4)}</div><p class="lead">${open ? esc(z.say) : `${icon('lock')}<span>${esc(this.need(z))}</span>`}</p>${z.stops.filter((p) => p.kind !== 'rival').map(row).join('')}
      <div class="zn sub"><h4>${M.rivals}</h4><span class="small">${M.done(got, of)}</span></div>${open ? `<p class="lead">${M.rivalsSay}</p>` : ''}${z.stops.filter((p) => p.kind === 'rival').map(row).join('')}`;
  }
  row(p, now) {
    const s = this.s, open = stopOpen(s, p), won = p.kind !== 'gym' && stopWon(s, p), half = s.cup && s.cup.id === p.id, who = p.kind === 'gym' ? '' : p.id === 'it-bout' ? `${Math.min(8, s.beaten.length)}/8` : open ? names(p).join(', ') : '';
    return `<button class="spot ${open ? '' : 'lock'} ${now && (!won || half) ? 'now' : ''} ${this.town === p.city ? 'lit' : ''}" data-a="stop" data-v="${p.id}"><span class="ic">${icon(M.icons[p.kind])}</span><span class="grow"><b>${esc(p.name)}</b><span class="small">${away(p) && p.kind !== 'cup' ? '' : `${kindOf(p)}, `}${esc(p.city)}${who ? `. ${esc(who)}` : ''}</span></span><span class="st">${half ? M.half : won ? star(true) : !open ? icon('lock') : p.kind === 'gym' ? (s.at === p.zone ? M.here : '') : now ? T.board.now : ''}</span></button>`;
  }

  // ---- one stop --------------------------------------------------------------------------------------------------
  /** The page of a stop, and the buttons under it. */
  page(p) {
    const s = this.s, z = zone(p.zone), open = stopOpen(s, p), won = p.kind !== 'gym' && stopWon(s, p), div = divisionOf(p.id), top = `<div class="zn">${ico('mapBack', 'back', T.back)}<span class="grow"><small>${kindOf(p)}, ${esc(p.city)}${div ? `. ${T.division.names[div.id][0]}` : ''}</small><h3>${esc(p.name)}</h3></span>${won ? star(true) : ''}</div>`, text = `<p class="lead">${esc(p.text)}</p>`;
    const shut = `<p class="need">${icon('lock')}<span>${esc(this.need(p))}</span></p>`;
    if (p.kind === 'gym') return [`${top}${text}${p.boost.length ? `<div class="note"><b>${M.boost}</b>${p.boost.map((k) => `<span class="tag">${icon(k)}${T.drills[k].name} +${Math.round((BOOST - 1) * 100)}%</span>`).join('')}</div>` : `<div class="note"><b>${M.kind.gym}</b>${M.homeGym}</div>`}`, open ? btn('camp', s.at === p.zone ? M.train : M.trainGo(p.city), 'red wide', p.id) : shut];
    if (p.id === 'it-bout') {
      const i = s.beaten.length, f = FOES[i];
      return [`${top}${text}<div class="nine">${FOES.map((x, k) => `<span class="${k < i ? 'won' : k === i ? 'now' : 'lock'}"><img src="${face(x.id)}" alt="${k <= i ? esc(x.nick) : ''}">${k < i ? star(true) : ''}</span>`).join('')}</div>`, `<div class="row">${btn('board', T.hub.board, 'ghost grow')}${f ? btn('foe', esc(f.nick), 'red grow', f.id) : ''}</div>`];
    }
    const home = p.id === 'it-title', c = home ? null : card(p, this.step(p), levelOf(s, p)), f = home ? foe('santoro') : c.foe, all = rivals(p), pay = home ? f.purse : purseOf(p);
    const show = all.length > 1 ? (p.kind === 'cup' ? this.bracket(p) : `<div class="chain">${all.map((x, i) => `<span class="${i < this.step(p) ? 'won' : ''}"><img src="${face(x.id)}" alt=""><b>${esc(x.nick)}</b></span>`).join('')}</div>`) : `<div class="hero" style="--g:var(--${p.zone})"><img src="${picture(f.id)}" alt=""><span><b>${esc(f.nick)}</b>${esc(f.first)} ${esc(f.last)}<br>${esc(f.from.split(',').pop().trim())}, ${f.record}</span></div>`;
    const prize = p.prize && item(p.prize), rule = p.rule && M.rules[p.rule.k];
    const facts = `<div class="facts"><div><b>${home ? f.rounds : c.rounds} × ${clockOf(home ? 60 : c.time)}</b>${T.board.rounds}</div><div><b>${T.pt(Math.round((pay * (won ? 0.25 : 1)) / 10) * 10)}</b>${T.board.purse}</div><div><b>${home ? f.record : M.lv[p.lv < 4.5 ? 0 : p.lv < 6.5 ? 1 : p.lv < 8.4 ? 2 : 3]}</b>${home ? T.board.record : M.hard}</div></div>`;
    const says = p.ada || (p.kind === 'cup' ? M.adaCup : f.ada);
    return [`${top}${show}${facts}${rule ? `<div class="note rule"><b>${rule[0]}</b>${typeof rule[1] === 'function' ? rule[1](p.rule.max) : rule[1]}</div>` : ''}${text}${prize ? `<div class="note"><b>${won ? M.prizeWon : M.prize}: ${esc(prize.name)}</b>${T.locker.one[prize.slot]}, ${perks(prize)}</div>` : ''}${p.kind === 'title' ? `<div class="note"><b>${M.belt}</b>${esc(p.belt || z.champ)}</div>` : ''}${ada(says)}${won ? `<p class="small">${T.board.free}</p>` : ''}`, open ? this.actions(p) : shut];
  }
  step(p) { const c = this.s.cup; return c && c.id === p.id ? c.step : 0; }
  actions(p) {
    const n = this.step(p), of = p.field?.length || 1;
    return btn('go', p.kind === 'cup' ? (n ? M.resume(M.round(n, of)) : M.enter) : n ? M.resume(M.round(n, of)) : p.kind === 'dare' ? M.dare : T.board.up, 'red wide', p.id) + (n ? `<p class="small">${M.left(Math.round(this.s.cup.hp * 100))}</p>` : '');
  }
  /** The board of a knock-out: two semi-finals and a final. */
  bracket(p) {
    const s = this.s, n = this.step(p), won = this.over === p.id, [a, b] = rivals(p), c = foe(p.side), me = { id: s.id, nick: s.name.split(' ')[0] }, one = (f, k = '') => `<span class="${k}">${f ? `<img src="${f === me ? myFace(f.id) : face(f.id)}" alt="">` : '<i>?</i>'}<b>${f ? esc(f.nick) : ''}</b></span>`, known = n > 0 || won;
    return `<div class="bracket"><div class="semi"><small>${M.semi}</small>${one(me, 'me')}${one(a, known ? 'out' : '')}</div><div class="semi"><small>${M.semi}</small>${one(b)}${one(c, known ? 'out' : '')}</div><div class="final"><small>${M.final}</small>${one(known ? me : null, known ? 'me' : '')}${one(known ? b : null, won ? 'out' : '')}</div></div>`;
  }

  // ---- pins --------------------------------------------------------------------------------------------------------
  /** Zones from afar, towns from near: one pin for each town, whatever there is to do in it. */
  pin() {
    const box = this.root.querySelector('.pins'), s = this.s, all = this.zone === 'mondo', one = this.stop && stop(this.stop);
    const out = [];
    if (all && one && away(one)) out.push({ at: one.at, html: `<button class="pin on ${stopOpen(s, one) ? '' : 'lock'} ${stopWon(s, one) ? 'done' : ''}" data-a="stop" data-v="${one.id}" aria-label="${esc(one.city)}"><span>${icon(stopOpen(s, one) ? M.icons[one.kind] : 'lock')}</span><b>${esc(one.city)}</b></button>` }); // a champion at home: his town and nothing else
    else if (all) for (const z of TOUR) out.push({ at: FLAG[z.id], html: `<button class="flag ${zoneOpen(s, z) ? '' : 'lock'}" data-a="zone" data-v="${z.id}" style="--c:var(--c-${z.id})">${zoneOpen(s, z) ? '' : icon('lock')}<b>${esc(z.name)}</b>${titles(s).includes(z.id) ? star(true) : ''}</button>` });
    else { const z = zone(this.zone), towns = new Map(); for (const p of z.stops) { if (!towns.has(p.city)) towns.set(p.city, []); towns.get(p.city).push(p); }
      const side = this.sides(z, [...towns].map(([city, l]) => ({ city, at: l[0].at, far: !!l[0].far, n: l.length, on: l.some((p) => p.id === this.stop) })));
      box.classList.toggle('near', side.near);
      for (const [city, list] of towns) {
        const at = list[0].at, open = list.some((p) => stopOpen(s, p)), done = list.every((p) => p.kind === 'gym' || stopWon(s, p)), here = z.id === s.at && list.some((p) => p.kind === 'gym'), main = list.find((p) => p.kind !== 'gym' && stopOpen(s, p) && !stopWon(s, p)) || list[list.length - 1];
        out.push({ at, html: `<button class="pin ${side[city].side} ${side[city].hid ? 'hid' : ''} ${open ? '' : 'lock'} ${done ? 'done' : ''} ${here ? 'here' : ''} ${list.some((p) => p.id === this.stop) ? 'on' : ''}" data-a="town" data-v="${main.id}" style="${side[city].css}" aria-label="${esc(city)}"><span>${icon(open ? M.icons[main.kind] : 'lock')}</span><b>${esc(city)}</b>${list.length > 1 ? `<u>${list.length}</u>` : ''}</button>` });
      } }
    box.innerHTML = out.map((o) => o.html).join(''); this.pins = out.map((o, i) => ({ at: o.at, el: box.children[i], k: -1, half: box.children[i].classList.contains('flag') ? box.children[i].offsetWidth / 2 : 0 })); this.place();
  }
  /** How each pin leans, so that near towns do not cover each other (its tip stays on the town), and on which side of it the name is
   *  written: '' right, 'l' left, 'd' below, 'u' above. Few towns: every way is tried. Gives { town: { side, css, hid } }, and .near: towns so close that the pins are made smaller. The number of a town with more than one
   *  thing to do (n) goes to the corner of its head that nothing covers. With a page open on one town (on) there is little room: of the others only those are drawn that are whole there (hid: not this one). */
  sides(z, towns) {
    this.layout(); const f = this.globe.free, roof = this.roof || [0, 0, 0, 0], out = {}; for (const t of towns) out[t.city] = { side: '', css: '' };
    if (!this.stop) towns = towns.filter((t) => !t.far); // the town on the other side of the globe is not in the picture: its pin is as it comes
    const q = this.globe.fit(this.view(z), towns.map((t) => t.at), this.stop ? 1 : undefined).spots, P = towns.map((t, i) => ({ city: t.city, x: q[i].x, y: q[i].y, w: t.city.length * 7 + 10, n: t.n || 1, on: !!t.on }));
    // Every way is tried while they are few; beyond that, one town at a time is moved to where it is best, until nothing moves, from more than one beginning; then two together, for the ones that are each in the way of the other.
    const all = (n, one) => {
      let best = 1e9, pick = null;
      if (n ** P.length <= 5000) { for (let i = 0; i < n ** P.length; i++) { const c = P.map((_, k) => Math.floor(i / n ** k) % n), v = one(c); if (v < best) { best = v; pick = c; } } return [pick, best]; }
      for (let from = 0; from < n; from++) { const c = P.map(() => from); let low = one(c);
        for (let turn = 0, moved = true; moved && turn < 8; turn++) { moved = false; for (let k = 0; k < P.length; k++) { const was = c[k]; let top = was; for (let o = 0; o < n; o++) { c[k] = o; const v = one(c); if (v < low - 1e-9) { low = v; top = o; } } c[k] = top; if (top !== was) moved = true; } }
        if (low < best) { best = low; pick = c; } }
      for (let turn = 0, moved = true; moved && turn < 6; turn++) { moved = false; for (let i = 0; i < P.length; i++) for (let k = 0; k < i; k++) { let a = pick[i], b = pick[k]; for (let o = 0; o < n * n; o++) { pick[i] = o % n; pick[k] = Math.floor(o / n); const v = one(pick); if (v < best - 1e-9) { best = v; a = pick[i]; b = pick[k]; moved = true; } } pick[i] = a; pick[k] = b; } }
      return [pick, best];
    };
    const head = (p, a, L) => [p.x + Math.sin(a) * L, p.y - Math.cos(a) * L], LEAN = [0, -0.7, 0.7, -1.25, 1.25], S = ['', 'l', 'd', 'u'], hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    /** Pins of one size, L from the tip to the middle of the head and r its half: how they lean and where the names go. bad: how much they are on each other (squared: two that touch a little are better than one on top of another), lost: how much the names cover, or miss of the picture. */
    const way = ([L, r]) => {
      const [lean, bad] = all(5, (c) => { const H = P.map((p, i) => head(p, LEAN[c[i]], L)); let v = 0; H.forEach((h, i) => { v += Math.abs(LEAN[c[i]]) * 2 + (h[0] < f.x + r || h[0] > f.x + f.w - r ? 300 : 0) + (hit([h[0] - r, h[1] - r, h[0] + r, h[1] + r], roof) ? 200 : 0); for (let k = 0; k < i; k++) { const d = Math.hypot(h[0] - H[k][0], h[1] - H[k][1]); v += Math.max(0, 2 * r + 2 - d) ** 2 * 7; } }); return v; });
      const Q = P.map((p, i) => { const a = LEAN[lean[i]], [hx, hy] = head(p, a, L); return { ...p, a, hx, hy }; });
      // What a name must not cover: the heads of the pins, and their stems down to the town.
      const used = [...Q.map((p) => [p.hx - r - 1, p.hy - r - 1, p.hx + r + 1, p.hy + r + 1]), ...Q.map((p) => [Math.min(p.hx, p.x) - 6, p.hy, Math.max(p.hx, p.x) + 6, p.y])];
      /** A name written under or over its pin slides sideways as much as it takes to stay in the picture. */
      const slide = (p, s) => { const c = s === 'd' ? p.x : p.hx; return s !== 'd' && s !== 'u' ? 0 : Math.max(0, f.x + 4 - (c - p.w / 2)) + Math.min(0, f.x + f.w - 4 - (c + p.w / 2)); };
      const box = (p, s) => { const k = slide(p, s); return s === 'l' ? [p.hx - r - 8 - p.w, p.hy - 11, p.hx - r - 6, p.hy + 11] : s === 'd' ? [p.x - p.w / 2 + k, p.y + 4, p.x + p.w / 2 + k, p.y + 25] : s ? [p.hx - p.w / 2 + k, p.hy - r - 23, p.hx + p.w / 2 + k, p.hy - r - 3] : [p.hx + r + 6, p.hy - 11, p.hx + r + 8 + p.w, p.hy + 11]; };
      const [pick, lost] = all(4, (c) => { let v = 0; const B = Q.map((p, i) => box(p, S[c[i]])); B.forEach((b, i) => { v += c[i] + (this.stop ? 0 : Math.max(0, b[2] - f.x - f.w, f.x - b[0], b[3] - f.y - f.h, f.y + 6 - b[1]) * 30) + hit(b, roof) * 4; for (const u of used) v += hit(b, u); for (let k = 0; k < i; k++) v += hit(b, B[k]) * 2; }); return v; });
      return { r, L, bad, lost, Q, at: Q.map((p, i) => ({ side: S[pick[i]], slide: slide(p, S[pick[i]]), name: box(p, S[pick[i]]) })) };
    };
    let w = way([28, 23]); if (!this.stop && (w.bad >= 60 || w.lost >= 300)) { const near = way([23, 17]); if (w.bad >= 60 || near.lost < w.lost * 0.6) w = near; } // smaller where the heads would be on each other, or where it makes room for the names
    out.near = w.r < 20; w.Q.forEach((p, i) => { const { side, slide } = w.at[i]; out[p.city] = { side, css: (p.a ? `--a:${p.a}rad;--x:${(p.hx - p.x).toFixed(1)}px;--y:${(p.hy - p.y + w.L).toFixed(1)}px;` : '') + (slide ? `--s:${slide.toFixed(1)}px;` : '') }; });
    const r = w.r < 20 ? 17 : 22, k = w.r < 20 ? 13 : 18, up = w.r < 20 ? 13 : 16, half = w.r < 20 ? 9 : 10, ball = (p) => [p.hx - r, p.hy - r, p.hx + r, p.hy + r], stem = (p) => [Math.min(p.hx, p.x) - 6, p.hy, Math.max(p.hx, p.x) + 6, p.y]; // the badge of style.css: how far its middle is from the middle of the head, and half its size
    w.Q.forEach((p, i) => { if (p.n < 2) return; const worst = ([x, y]) => { const b = [p.hx + x - half, p.hy + y - half, p.hx + x + half, p.hy + y + half]; let v = hit(b, roof); w.Q.forEach((o, j) => { if (j !== i) v += hit(b, ball(o)) + hit(b, stem(o)); if (!this.stop || o.on) v += hit(b, w.at[j].name); }); return v; };
      const [x, y] = [[k, -up], [-k, -up], [-k, up], [k, up]].map((c) => [c, worst(c)]).reduce((a, b) => (b[1] < a[1] ? b : a))[0]; if (x < 0) out[p.city].css += `--ux:${-2 * k}px;`; if (y > 0) out[p.city].css += `--uy:${2 * up}px;`; });
    if (this.stop) { const kept = []; for (const p of [...w.Q].sort((a, b) => b.on - a.on)) { const h = ball(p); if (!p.on && (hit(h, roof) || kept.some((o) => Math.hypot(o.hx - p.hx, o.hy - p.hy) < 2 * r || hit(h, stem(o)) || hit(stem(p), ball(o)) || (o.on && hit(h, w.at[w.Q.indexOf(o)].name))))) out[p.city].hid = true; else kept.push(p); } }
    return out;
  }
  /** A town with one thing to do opens it; with more, its lines light up in the list. */
  town_(id) { const p = stop(id), same = zone(p.zone).stops.filter((q) => q.city === p.city); if (same.length === 1 || this.town === p.city || this.stop) { this.town = ''; return this.go(p.zone, id); } this.town = p.city; this.go(p.zone); this.globe.goto(...p.at, zone(p.zone).view[2] * 0.7); const l = this.root.querySelector('.spot.lit'); if (l) l.scrollIntoView({ block: 'nearest' }); }
  place() { const r = this.root; if (!r || !this.globe || !this.pins.length) return; const f = this.globe.free, here = r.querySelector('.here'); if (here && !this.app.set.calm) here.style.setProperty('--k', ((this.globe.t / 1.8) % 1).toFixed(3)); // drawn by hand: a style sheet's own animation up here made the globe vanish in some browsers
    const at = this.pins.map(({ at: [lat, lon, by = 0], half: h }) => { const { x, y, k } = this.globe.spot(lat, lon); return { x: h ? Math.max(f.x + 4 + h, Math.min(f.x + f.w - 4 - h, x + by * h)) : x, y, k: k > 0.5 && y > f.y + 26 && y < f.y + f.h + 4 && x > f.x && x < f.x + f.w + 12 ? 1 : 0, h }; }); // the board of a zone in sight is whole in the picture,
    at.forEach((a, i) => { for (const b of at.slice(0, i)) { const d = a.h && b.h && a.k && b.k ? Math.min(46 - Math.abs(a.y - b.y), a.h + b.h - Math.abs(a.x - b.x)) : 0; if (d > 0) { const s = a.y < b.y ? -d / 2 : d / 2; a.y += s; b.y -= s; } } }); // and not on another one: they are 44 px high
    this.pins.forEach((p, i) => { const { x, y, k } = at[i]; p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; if (k !== p.k) { p.k = k; p.el.classList.toggle('gone', !k); p.el.tabIndex = k ? 0 : -1; } }); }
  /** The globe keeps to the part of the screen that is free, as it is when the page is still: this comes in from 24 px lower, and a rectangle measured meanwhile made room for pins that then ended up under it. */
  layout() {
    const r = this.root, g = this.globe; if (!r || !g) return; const W = g.stage.w, H = g.stage.h; if (this.air) return g.window(0, 0, W, H);
    const f = r.querySelector('.folio'), h = r.querySelector('.head'), t = r.querySelector('.head h2') || h, top = h.offsetTop + h.offsetHeight; this.roof = [0, 0, (t === h ? 0 : h.offsetLeft) + t.offsetLeft + t.offsetWidth + 12, top + 2]; // the title stands on the picture: no head and no name goes under it
    if (f.offsetLeft > W * 0.3) g.window(0, top - 20, f.offsetLeft, H - top + 20); else g.window(0, top - 6, W, f.offsetTop - top + 6);
  }

  // ---- fingers -----------------------------------------------------------------------------------------------------
  fingers(el) {
    const g = this.globe, F = new Map(); let moved = 0, last = 0, wide = 0;
    el.addEventListener('pointerdown', (e) => { if (this.busy) { this.hurry = true; return; } F.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (F.size === 1) { moved = 0; last = e.timeStamp; g.hold(); g.held = true; } else wide = 0; });
    el.addEventListener('pointermove', (e) => {
      const p = F.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (moved < 8 && F.size === 1) { moved = Math.hypot(dx, dy); if (moved < 8) return; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ } }
      p.x = e.clientX; p.y = e.clientY;
      if (F.size === 1) { g.drag(dx, dy, Math.max(0.004, (e.timeStamp - last) / 1000)); last = e.timeStamp; } else if (F.size === 2) { moved = 9; const [a, b] = [...F.values()], w = Math.hypot(a.x - b.x, a.y - b.y); if (wide) g.zoom(wide / Math.max(20, w)); wide = w; g.drag(dx / 2, dy / 2); g.spin.x = g.spin.y = 0; }
    });
    const up = (e) => { if (!F.delete(e.pointerId)) return; wide = 0; if (F.size) return; g.held = false; if (e.timeStamp - last > 90) g.spin.x = g.spin.y = 0; if (e.type === 'pointerup' && moved < 8 && e.target === el) this.tap(e.clientX, e.clientY); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', (e) => { if (moved >= 8) { e.stopPropagation(); e.preventDefault(); } }, true); // a drag that ends on a pin is not a touch
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.busy) g.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); }, { passive: false });
  }
  tap(x, y) { const p = this.globe.under(x, y); if (!p) return; const z = this.globe.zoneAt(p); if (zone(z) && (z !== this.zone || this.stop)) { this.town = ''; this.app.sound.play('press', { v: 0.4 }); this.app.do('zone', z); } }

  // ---- the show ------------------------------------------------------------------------------------------------------
  /** Zones that have just opened, one after the other. */
  async reveal(list) {
    const id = (this.busy = Math.random()), r = this.root, S = this.app.sound; this.dim = list.map((z) => z.id); r.classList.add('show'); this.paint(); this.hurry = false;
    const still = () => this.busy === id && r.isConnected, rest = async (ms) => { for (let t = 0; t < ms && still() && !this.hurry; t += 60) await wait(60); };
    await rest(450);
    for (const z of list) {
      if (!still()) return; this.hurry = false; this.zone = z.id; this.stop = ''; this.draw(); this.air = true; this.layout(); const v = z.id === 'mondo' ? homeOf(zone('italia')).at : z.view; this.globe.goto(v[0], v[1], z.id === 'mondo' ? 40 : z.view[2] * 1.5); await rest(900); if (!still()) return;
      this.dim = this.dim.filter((x) => x !== z.id); this.paint(); S.play('stamp', { v: 1 }); S.play('win', { v: 0.5, at: 0.15 }); this.app.buzz('success'); for (const e of r.querySelectorAll('.newz')) e.remove(); r.insertAdjacentHTML('beforeend', `<div class="newz" style="--g:var(--${z.id})"><small>${M.opens}</small><b>${esc(z.name)}</b></div>`); await rest(2100);
    }
    if (!still()) return; for (const e of r.querySelectorAll('.newz')) e.remove(); this.dim = []; this.air = false; this.busy = 0; r.classList.remove('show'); if (list[0].id === 'mondo') this.go('mondo', 'mo-title'); else this.go(list.length > 1 ? 'mondo' : list[0].id);
  }
  /** Flies to the town of a stop. A touch lands at once. */
  async fly(p) {
    const g = this.globe, here = homeOf(zone(this.s.at)).at, r = this.root; if (!r || this.app.set.calm || gap(here, p.at) < 1) return;
    const id = (this.busy = Math.random()); this.hurry = false; this.air = true; r.classList.add('show'); r.insertAdjacentHTML('beforeend', `<div class="newz trip"><small>${M.trip}</small><b>${esc(p.city)}</b></div>`); this.layout(); this.app.sound.play('swish', { v: 0.5, r: 0.5 });
    let there = false; g.fly(here, p.at, 2.1).then(() => { there = true; }); while (!there && !this.hurry && this.busy === id) await wait(40); if (!there) g.land_(); this.air = false; this.busy = 0; if (r.isConnected) { r.classList.remove('show'); for (const e of r.querySelectorAll('.newz')) e.remove(); }
  }
}
const clockOf = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export { met, STOPS, ZONES };
