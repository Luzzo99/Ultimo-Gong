// What a boost does in the ring, and what somebody stands up with who had not beaten the count. These are rules of the fight: what a boost costs and how
// many there are in a fight is in economy.js, and no configuration from outside reaches these numbers.
export const ADREN = { power: 1.12, t: 12 }, RESCUE = { hp: 0.20, st: 0.75 };
/** How much each gives: a share of the whole, points of the bar. The words on the page are made from these numbers. */
export const GIVES = { vita: 0.12, fiato: 0.20, grinta: 30 };
const { vita: VITA, fiato: FIATO, grinta: GRINTA } = GIVES;
/** full(b): not all of it would be of use now. does(b, m): gives it. */
export const BOOSTS = {
  vita: { full: (b) => b.hp > b.max * (1 - VITA), does: (b) => { const x = b.max * VITA; b.cap = Math.min(b.max, b.cap + x); b.hp = Math.min(b.cap, b.hp + x); } },
  fiato: { full: (b) => b.st > b.stMax * (1 - FIATO), does: (b) => { const x = b.stMax * FIATO; b.stCap = Math.min(b.stMax, b.stCap + x); b.st = Math.min(b.stCap, b.st + x); } },
  grinta: { full: (b) => b.grit > 100 - GRINTA, does: (b, m) => { b.grit = Math.min(100, b.grit + GRINTA); if (b.grit >= 100) m.emit('grit', { who: b.who }); } },
  adrenalina: { full: () => false, does: (b) => { b.adren = ADREN.t; } },
};
/** The one that would help most now, for the mark at the top of the glass; '' when none would. ids: those he can pay. */
export function handy(m, ids) {
  const p = m.p, low = p.hp < p.max * 0.45, ok = (id) => ids.includes(id) && !m.why(id);
  if (low && ok('vita')) return 'vita'; if (p.st < p.stMax * 0.30 && ok('fiato')) return 'fiato'; if (p.grit >= 40 && ok('grinta')) return 'grinta'; return (low || m.f.hp < m.f.max * 0.55) && ok('adrenalina') ? 'adrenalina' : '';
}
