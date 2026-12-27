// The pages of the career, drawn without a browser: they have to come out whatever the save says, and every word they ask for has to exist. Run: node --test tests/pages.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { T } from '../web/src/text.js';
import { Career } from '../web/src/career.js';
import { STOPS } from '../web/src/world.js';
import { FOES } from '../web/src/roster.js';

const { Atlas } = await import('../web/src/atlas.js'), { Pages } = await import('../web/src/pages.js');
const SRC = new URL('../web/src/', import.meta.url), home = FOES.map((f) => f.id);
const career = (extra = {}) => { const m = { v: { v: 2, id: 'p_nino', name: 'Nino Ferraro', beaten: home, belt: true, fights: 12, ...extra }, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); }, keep() {} }; return new Career(m); };
const app = (c) => { const a = { career: c, opt: {}, busy: () => false }; a.atlas = new Atlas(a); return a; };
const page = (name, c, ...args) => { let html = ''; const root = { querySelector: () => null, querySelectorAll: () => [] }; Pages[name].call({ ...Pages, c, app: app(c), root, set: (h) => { html = h; } }, ...args); return html; };

test('a cup or a chain left halfway: the page of the career and the one of the stop say where to start again', () => {
  let n = 0, told = 0; for (const p of STOPS.filter((x) => x.field?.length > 1)) for (let step = 1; step < p.field.length; step++) {
    const c = career({ won: STOPS.filter((x) => x !== p && x.zone !== 'mondo').map((x) => x.id), at: p.zone, cup: { id: p.id, step } }); assert.equal(c.s.cup?.id, p.id, `${p.id} ${step}`); n++;
    const at = T.map.round(step, p.field.length), a = app(c).atlas; assert.match(a.actions(p) + a.page(p), new RegExp(`Riprendi: ${at}`), `${p.id} ${step}`); assert.match(page('career', c), /class="screen pg career"/, `${p.id} ${step}`);
    if (p.kind !== 'dare') { assert.match(page('career', c), /Riprendi: /, p.id); told++; } // (a dare is never the next fight of the career)
  }
  assert.ok(n > 8 && told > 6, `${n} of them, ${told} on the page of the career`);
});
test('every word that a page asks for is there', () => {
  const lost = [], get = (p) => p.reduce((o, k) => (o == null ? undefined : o[k]), T); let seen = 0;
  for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.js') && x !== 'text.js')) {
    const s = fs.readFileSync(new URL(f, SRC), 'utf8'); if (!/import \{[^}]*\bT\b[^}]*\} from '\.\/text\.js'/.test(s)) continue;
    const glob = { T: [] }; let env = { ...glob };
    s.split('\n').forEach((l, n) => {
      if (/^ {0,2}(static |async |get )*[\w$]+\(.*\{|^(export )?(async )?function|^(export )?class/.test(l)) env = { ...glob };
      // Short names for a part of the texts (const M = T.menu, C = M.car), and short names that stop being one.
      for (const m of l.matchAll(/(?<=(?:const|let|,)\s+)([A-Z][A-Z0-9]?)\s*=\s*([A-Z][A-Z0-9]?)?((?:\.[A-Za-z_$][\w$]*)*)\s*(?=([,;)]|$)?)/g)) { const base = m[2] && m[4] !== undefined && env[m[2]]; if (base) { env[m[1]] = [...base, ...m[3].split('.').slice(1)]; if (/^(export )?const/.test(l)) glob[m[1]] = env[m[1]]; } else delete env[m[1]]; }
      for (const m of l.matchAll(/(?<![\w.$'"`])([A-Z][A-Z0-9]?)((?:\.[A-Za-z_$][\w$]*)+)/g)) {
        if (!env[m[1]]) continue; const p = [...env[m[1]], ...m[2].slice(1).split('.')]; seen++;
        for (let i = env[m[1]].length + 1; i <= p.length; i++) { const v = get(p.slice(0, i)); if (v === undefined) { lost.push(`${f}:${n + 1} T.${p.slice(0, i).join('.')}`); break; } if (typeof v !== 'object') break; }
      }
    });
  }
  assert.ok(seen > 900, `${seen} words asked for`); assert.deepEqual(lost, []);
});
