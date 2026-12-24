// The double-end ball: flurries with both thumbs, and stopping at once. No graphics here, so it can be tested alone.
import { Beat } from './beat.js';

/** One row for each level. len: seconds of work. */
export const BURSTS = [{ len: 30 }, { len: 32 }, { len: 34 }, { len: 36 }, { len: 38 }];

export class Fast extends Beat {
  constructor(kind = 'fast', o = {}) { super(kind, BURSTS[o.level || 0], o); }
  step(dt) { if (this.over) return; this.t += dt; if (this.t >= this.len) this.finish(); }
}
