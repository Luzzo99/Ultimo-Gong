// Where the accounts are on a computer: in memory, or in a folder with one file each and the ledger, a line for every movement of Coins, gems and euros, that is only ever added to.
import { appendFileSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export class Memory {
  constructor() { this.all = new Map(); this.refs = new Map(); this.lines = []; }
  get(id) { return this.all.get(id) || null; }
  /** The account of a customer, from what the providers call him: see order() in shop.js. */
  who(ref) { return this.refs.get(ref) || null; }
  put(a, lines = []) { this.all.set(a.id, a); if (a.ref) this.refs.set(a.ref, a.id); this.lines.push(...lines.map((e) => ({ id: a.id, ...e }))); }
}
/** id: made of letters and digits only, api.js has seen to it. */
export class Folder extends Memory {
  constructor(dir) { super(); this.dir = dir; mkdirSync(dir, { recursive: true }); }
  get(id) { const a = super.get(id); if (a) return a; try { const b = JSON.parse(readFileSync(join(this.dir, `${id}.json`), 'utf8')); this.all.set(id, b); return b; } catch { return null; } }
  who(ref) { const id = super.who(ref); if (id || !/^[0-9a-f-]{36}$/.test(ref)) return id; try { return readFileSync(join(this.dir, `${ref}.ref`), 'utf8') || null; } catch { return null; } }
  /** Every account that is kept, one at a time. */
  *each() { for (const f of readdirSync(this.dir)) if (/^[0-9a-f]{24}\.json$/.test(f)) yield JSON.parse(readFileSync(join(this.dir, f), 'utf8')); }
  put(a, lines = []) {
    if (a.ref && !this.refs.has(a.ref)) { writeFileSync(join(this.dir, `${a.ref}.ref`), a.id); this.refs.set(a.ref, a.id); } // before the account: nobody has been told that name yet
    const f = join(this.dir, `${a.id}.json`); writeFileSync(`${f}.new`, JSON.stringify(a)); renameSync(`${f}.new`, f); this.all.set(a.id, a); // never a file half written, and no line for something that has not happened
    if (lines.length) appendFileSync(join(this.dir, 'ledger.jsonl'), lines.map((e) => `${JSON.stringify({ id: a.id, ...e })}\n`).join(''));
  }
}
