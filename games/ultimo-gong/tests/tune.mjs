// Quick sweep of the global knobs: node tests/tune.mjs '{"hp":1.6}' [N]
import { TUNE } from '../web/src/sim.js';
Object.assign(TUNE, JSON.parse(process.argv[2] || '{}'));
process.argv[2] = process.argv[3] || '24';
console.log(JSON.stringify(TUNE));
await import('./balance.mjs');
