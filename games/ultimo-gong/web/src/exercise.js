// Which rules play an exercise: one place for the gym, the tests and the server.
import { Drill } from './drills.js';
import { Fast } from './fast.js';
import { Run } from './run.js';
import { Circuit } from './circuit.js';
import { Work } from './floor.js';

/** The exercises that go by the clock (beat.js). */
export const CLOCK = { bag: Drill, fast: Fast, ball: Drill, run: Run, circuit: Circuit, rope: Drill, mitts: Drill };
/** The ones led by Ada on the rules of the ring (floor.js). Sparring is not here: it is a round with somebody, see sparring.js. */
export const FLOOR = { dodge: Work, feet: Work, block: Work };
/** An exercise ready to be played. o: { level, seed, south } and, for those on the floor, { player, size }. */
export const exercise = (kind, o = {}) => new (CLOCK[kind] || FLOOR[kind])(kind, o);
