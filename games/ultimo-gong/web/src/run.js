// Roadwork: one tap for every stride, at the pace that the road asks for. No graphics here, so it can be tested alone.
import { Beat } from './beat.js';

/** One row for each level. len: seconds of work. */
export const ROADS = [{ len: 30 }, { len: 32 }, { len: 34 }, { len: 36 }, { len: 38 }];

export class Run extends Beat {
  constructor(kind = 'run', o = {}) { super(kind, ROADS[o.level || 0], o); }
  step(dt) { if (this.over) return; this.t += dt; if (this.t >= this.len) this.finish(); }
}
