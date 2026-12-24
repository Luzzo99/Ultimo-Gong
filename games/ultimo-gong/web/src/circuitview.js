// The full circuit on the screen: which stations, which one now, which ones were clean, and between two of them what comes next and how
// long there is to get ready. The stations themselves are drawn as the exercises they are.
import { TOURS } from './circuit.js';
import { fastGauge } from './fastview.js';
import { icon } from './icons.js';
import { T } from './text.js';

const node = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
const MARKS = '<svg class="yes" viewBox="0 0 24 24"><path d="M5 13l5 5L20 6"/></svg><svg class="no" viewBox="0 0 24 24"><path d="M6 12h12"/></svg>'; // a mark, not only a colour
const FIRST = 1.6; // seconds before the first station: until then the name of the exercise is on the screen

export function circuitGauge(hud, game) {
  const S = TOURS[game.level].stations.map(([kind]) => kind), bar = hud.root.querySelector('.drillbar'), title = bar.querySelector('.nm');
  const strip = node(`<div class="stops" role="img">${S.map((k) => `<i>${icon(k)}<em>${MARKS}</em></i>`).join('')}</div>`), tiles = [...strip.children];
  const card = node('<div class="nextup" aria-live="polite" hidden><span class="dial" aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="b" cx="50" cy="50" r="44"/><circle class="a" cx="50" cy="50" r="44" pathLength="100"/></svg><b></b></span><p><b></b><small></small></p></div>');
  const dial = card.querySelector('.dial'), arc = card.querySelector('.a'), num = card.querySelector('.dial b'), name = card.querySelector('p b'), ask = card.querySelector('small');
  bar.querySelector('.lv').replaceWith(strip); hud.root.append(card); let done = -1, due = -1, shown = false, dash = -1, sign = null; // the level gives its place to the stations
  return {
    frame(D) {
      const fast = D.station.kind === 'fast' && D.left <= 0; if (fast && !sign) sign = fastGauge(hud); else if (!fast && sign) { sign.remove(); sign = null; } if (sign) sign.frame(D); // go, wait, stop: in words, as in the exercise by itself
      if (due !== D.due) { due = D.due; const k = S[due]; title.textContent = name.textContent = T.drills[k].name; ask.textContent = T.tour.ask[k]; if (dial.children.length > 2) dial.lastElementChild.remove(); dial.insertAdjacentHTML('beforeend', icon(k)); strip.setAttribute('aria-label', T.station(due + 1, D.of)); done = -1; }
      if (done !== D.marks.length) { done = D.marks.length; tiles.forEach((e, i) => { e.className = i < done ? (D.marks[i] ? 'ok' : 'ko') : i === due ? 'now' : ''; }); }
      if (done <= due) hud.cls('tour' + due, tiles[due], 'neat', done === D.i && D.neat);
      const left = D.left, on = left > 0 && (due > 0 || left < FIRST); if (on !== shown) { shown = on; card.hidden = !on; } if (!on) return;
      hud.text('tourS', num, String(Math.ceil(left))); const q = Math.round((left / (due ? D.L.change : FIRST)) * 50) * 2; if (q !== dash) { dash = q; arc.style.strokeDashoffset = String(100 - q); }
    },
  };
}
