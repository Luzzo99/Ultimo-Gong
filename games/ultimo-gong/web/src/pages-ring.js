// The pages of a fight of the career that stand on their own: methods of Ui, joined in ui.js beside those of pages.js. None has the name of a page that is there already (tests/seams.test.mjs).
import { abt, btn } from './bits.js';
import { esc } from './hud.js';
import { icon } from './icons.js';
import { dots, T } from './text.js';

export const RingPages = {
  /** He has not beaten the count, and may choose. o: { video, gems, have, need, worth, none, foe, round, left }, see koPage() in app-ring.js. gems 0: not to be had, or he has not enough. worth: what those that it takes are worth in money; it may come later, in the place that is kept for it on the button. none: '' there is a way to stand up; if there is none, why: 'seek' a video may still come, 'gems' only
   *  they would do, 'off' nobody can now; then he may also leave, and the fight waits. The same page once more does not come in a second time. */
  ko(o) {
    const k = T.ko, go = (a, t, i, c) => btn(a, `${icon(i)}<span>${t}</span>`, `${c} wide withico`), again = !!this.root?.querySelector('.ko');
    this.set(`<section class="screen corner ko${again ? ' again' : ''}" data-page="ko"><div class="cols"><h2 class="ttl">${k.title}</h2><p class="how">${esc(k.how(o.foe, o.round))}</p>${o.none ? `<p role="status">${k.none[o.none](o.need, o.have, o.worth)} ${k.waits}</p>` : `<p>${k.say(o.left, o.gems ? o.have : 0)}</p>`}${o.video ? go('koVideo', k.video, 'play', 'red') : ''}${o.gems ? go('koGems', k.gems(o.gems) + abt(o.gems, o.worth), 'gem', o.video ? '' : 'red') : ''}${o.none ? btn('koLater', k.later, 'red wide') : ''}${btn('koEnd', k.end, 'ghost wide')}</div></section>`);
  },
  /** While it is seen what there is now, its buttons are not to be pressed. */
  busy() { for (const b of this.root?.querySelectorAll('.ko .btn') || []) b.disabled = true; },
  /** Whether they would listen: a button that would do nothing yet is dim. */
  deaf(on) { this.root?.querySelector('.ko')?.classList.toggle('deaf', on); },
  /** A fight is waiting. Three answers and not two: the button of Android and the B of a controller press the last one (walk('back') looks for .btn.ghost), and that must never be a defeat. */
  kept(nick) { const k = T.kept; this.add(`<div class="modal"><div class="sheet"><h2>${esc(k.ask(nick))}</h2>${btn('fightBack', k.go, 'red wide')}${btn('fightDrop', k.drop, 'wide')}${btn('keptStay', k.later, 'ghost wide')}</div></div>`); },

  /** What can be bought in the corner. list: career.boosts(). Why not stands where it says what it does. */
  lifts(m, list) {
    const A = T.aid, left = m.boosts - (m.p.boosted?.length || 0), own = this.c?.s.purse;
    return `<div class="lifts"><p><b>${A.title}</b><span>${A.left(Math.max(0, left))}</span>${own === undefined ? '' : `<i>${icon('coin')}${dots(own)}</i>`}</p>${list.map(({ id, coins, can }) => { const no = m.why(id) || (can ? '' : 'coins'); return `<button class="lift" data-a="boost" data-v="${id}"${no ? ' disabled' : ''} aria-label="${A.names[id]}. ${A.long[id]}. ${T.pt(coins)}${no ? `. ${A.why[no]}` : ''}">${icon(A.icons[id])}<b>${A.names[id]}</b><small>${no ? A.why[no] : A.does[id]}</small><span>${icon('coin')}${dots(coins)}</span></button>`; }).join('')}</div>`;
  },
  /** One has been taken: the same row, as it is now. */
  lifted(m, list) { const e = this.root.querySelector('.lifts'); if (e) e.outerHTML = this.lifts(m, list); },

  /** Who goes up to the ring: a for the player, b for the other one, '' for nobody any more. more: what a touch does, under it. */
  calls(side, where = '', name = '', line = '', more = '') { this.root?.querySelector('.calls')?.remove(); if (side) this.add(`<div class="calls ${side}"${more ? ` data-more="${esc(more)}"` : ''} role="status" aria-live="polite"><small>${where}</small><b>${esc(name)}</b><span>${esc(line)}</span></div>`); },
};
