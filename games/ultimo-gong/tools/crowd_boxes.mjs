// Where each figure of the audience stands in its cell of the sheet: works it out from the bodies and writes it into web/src/crowd.js. To be run when a body, a pose of the crowd or the skeleton has
// changed; tests/picture.test.mjs says when. node tools/crowd_boxes.mjs, and then node tools/make_sw.mjs
import '../tests/three.mjs';
import fs from 'node:fs';
const { reach } = await import('../web/src/crowd.js'), at = new URL('../web/src/crowd.js', import.meta.url), s = fs.readFileSync(at, 'utf8');
const b = Buffer.from(Uint8Array.from(reach(), (v, i) => (i % 4 < 2 ? Math.floor(v * 255) : Math.ceil(v * 255)))).toString('base64'), t = s.replace(/const BOXES = '[^']*';/, `const BOXES = '${b}';`);
if (t !== s) fs.writeFileSync(at, t); console.log(t !== s ? 'written' : 'as they were', b.length);
