// The pages of the career beyond the ones of the main menu: methods of Ui, joined in ui.js beside those of pages.js. None has the name of a page that is there already (tests/seams.test.mjs).
import { DIVISIONS, goals } from './divisions.js';
import { icon } from './icons.js';
import { foe } from './roster.js';
import { T } from './text.js';
import { stop } from './world.js';

/** A goal of a division in words. s: the save, for how many there are; id: of the division, goal: one of GOALS. */
export function goalName(s, id, goal) {
  const D = T.division, d = DIVISIONS.find((x) => x.id === id), { of } = goals(s, d).find((g) => g.id === goal); if (goal === 'all') return D.goal.all; if (goal === 'boss') return D.goal.boss(foe(stop(d.boss)?.foe || d.boss).nick);
  return id === 'campioni' && goal === 'dare' ? D.goal.legends : id === 'campioni' && goal === 'cup' ? D.goal.season : D.goal[goal](of);
}
export const CareerPages = {
  /** What a fight has brought besides its purse, one mark after the other: the gems of a title or of a cup, the goals of the divisions and their prize. Nothing comes into the wallet without being said. More than two goals, or more than one on a screen lying down, are counted and not listed: the numbers of the fight have to stay in sight. */
  earned(out) {
    const D = T.division, g = out.goals, l = g?.list || [], few = (globalThis.innerHeight || 844) < 560 ? 1 : 2; return `${out.gems ? `<span>+ ${T.gm(out.gems)}</span>` : ''}${(l.length > few ? [D.many(l.length)] : l.map((x) => D.prize(goalName(this.c.s, x.division, x.goal), D.names[x.division][0]))).map((t) => `<span class="alt">${icon('cup')}${t}</span>`).join('')}${g?.coins ? `<span>+ ${T.pt(g.coins)}</span>` : ''}${g?.gems ? `<span>+ ${T.gm(g.gems)}</span>` : ''}`;
  },
};
