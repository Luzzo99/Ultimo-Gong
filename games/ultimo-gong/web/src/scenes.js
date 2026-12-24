// The exercises that bring a scene of their own to the gym, and what they add to the screen. The gym (gym.js) and the screen (hud.js) ask
// here by name; those that are not here are drawn by them.
import { FastScene, fastGauge } from './fastview.js';
import { RunScene, runGauge } from './runview.js';
import { circuitGauge } from './circuitview.js';

/** kind: class. A scene is made the first time it is wanted: see Plain below for what the gym asks of it. */
export const SCENES = { fast: FastScene, run: RunScene };
/** kind: (hud, game) => { frame(D, cue) }. It adds its own elements to hud.root, which hud.clear() empties. */
export const GAUGES = { fast: fastGauge, run: runGauge, circuit: circuitGauge };
