// The game finds three.js through the import map of its page; Node needs the same hint.
import { registerHooks } from 'node:module';
const at = new URL('../web/vendor/three.module.js', import.meta.url).href;
registerHooks({ resolve: (what, ctx, next) => (what === 'three' ? { url: at, shortCircuit: true } : next(what, ctx)) });
