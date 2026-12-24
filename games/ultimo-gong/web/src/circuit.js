// The full circuit: one station after the other, without a rest, with one score. No graphics here, so it can be tested alone.
import { Beat } from './beat.js';

/** One row for each level. len: seconds of work. */
export const TOURS = [{ len: 30 }, { len: 32 }, { len: 34 }, { len: 36 }, { len: 38 }];

export class Circuit extends Beat {
  constructor(kind = 'circuit', o = {}) { super(kind, TOURS[o.level || 0], o); }
  step(dt) { if (this.over) return; this.t += dt; if (this.t >= this.len) this.finish(); }
}
