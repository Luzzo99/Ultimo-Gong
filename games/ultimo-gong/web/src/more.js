// The second wave of boxers. Their bodies weigh as much as all the others together, and most players meet the first of
// them after hours: so they are fetched the first time one is needed, and from then on they are where the others are.
import { PEOPLE } from '../assets/boxers.js';
import { SHORTS } from '../assets/shorts.js';
import { BOOT } from '../assets/boots.js';

let wave = null;
/** Is the body of this boxer already here? */
export const here = (id) => id in PEOPLE;
/** Brings them all. Safe to call again; after a failure the next call tries again. */
export function bring() {
  return (wave ||= import('../assets/boxers2.js').then(({ MORE }) => {
    for (const id in MORE) { const { shorts, boot, ...body } = MORE[id]; PEOPLE[id] = body; SHORTS.fit[id] = shorts; BOOT.fit[id] = boot; }
  }).catch((e) => { wave = null; throw e; }));
}
/** Makes sure that these boxers have a body before somebody builds them. */
export const need = (...ids) => (ids.every(here) ? Promise.resolve() : bring());
