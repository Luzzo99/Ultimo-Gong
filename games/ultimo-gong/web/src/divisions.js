// The five divisions of the career: a reading of what has been won, never a lock. Nothing of it is saved but the prizes already taken (paid).
import { STOPS, stop, met } from './world.js';
import { FOES } from './roster.js';

const HOME = FOES.map((f) => f.id), of = (...zones) => STOPS.filter((p) => zones.includes(p.zone) && p.kind !== 'gym' && p.id !== 'it-bout' && p.id !== 'it-title').map((p) => p.id);
export const DIVISIONS = [
  { id: 'dilettanti', fights: [...HOME.slice(0, 6), 'it-roma', 'it-palermo', 'it-venezia', 'it-dare', 'it-cup'], boss: 'cemento' },
  { id: 'locale', fights: [...HOME.slice(6), 'it-milano', ...of('europa')], boss: 'santoro' },
  { id: 'professionisti', fights: of('messico', 'usa'), boss: 'us-title' },
  { id: 'contendenti', fights: of('medio', 'asia', 'resto'), boss: 're-title' },
  { id: 'campioni', fights: of('mondo'), boss: 'le-ultimo' },
];
export const GOALS = ['half', 'dare', 'cup', 'boss', 'all'];
const kind = (id) => stop(id)?.kind || 'bout', some = (d, ...k) => d.fights.filter((id) => k.includes(kind(id)));
export const cupsOf = (d) => some(d, 'cup'), daresOf = (d) => some(d, 'dare', 'legend');
/** The division a fight belongs to, or null: a season, a free fight, a friend. id: of a stop, or of an opponent at home. */
export const divisionOf = (id) => DIVISIONS.find((d) => d.fights.includes(id === 'it-title' ? 'santoro' : id)) || null;
/** The five goals of a division: [{ id, n, of, ok }], in the order of GOALS. */
export function goals(s, d) {
  const won = (l) => l.filter((id) => met(s, id)).length, row = (id, n, of) => ({ id, n: Math.min(n, of), of, ok: n >= of }), n = won(d.fights), dares = daresOf(d), cups = cupsOf(d);
  return [row('half', n, Math.ceil(d.fights.length / 2)), row('dare', won(dares), dares.length), cups.length ? row('cup', won(cups), cups.length) : row('cup', s.season.won, 1), row('boss', won([d.boss]), 1), row('all', n, d.fights.length)];
}
/** Where the career is, 0 to 4. It only goes up: a champion beaten opens the next one, and so does half of what is in it, for whoever left a champion behind. */
export const division = (s) => Math.min(DIVISIONS.length - 1, DIVISIONS.reduce((k, d, i) => Math.max(k, met(s, d.boss) ? i + 1 : goals(s, d)[0].ok ? i : 0), 0));
/** The prizes earned and not yet taken: ['dilettanti:cup', …]. */
export const due = (s) => DIVISIONS.flatMap((d) => goals(s, d).filter((g) => g.ok).map((g) => `${d.id}:${g.id}`)).filter((k) => !s.paid.includes(k));
export const isPrize = (k) => typeof k === 'string' && DIVISIONS.some((d) => GOALS.some((g) => k === `${d.id}:${g}`));
