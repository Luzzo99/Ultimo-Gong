// Where the accounts are on a computer: in memory, or in a folder with one file each and the ledger of the gems, a line for every movement, that is only ever added to.
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export class Memory {
  constructor() { this.all = new Map(); this.lines = []; }
  get(id) { return this.all.get(id) || null; }
  put(a, lines = []) { this.all.set(a.id, a); this.lines.push(...lines.map((e) => ({ id: a.id, ...e }))); }
}
/** id: made of letters and digits only, api.js has seen to it. */
export class Folder extends Memory {
  constructor(dir) { super(); this.dir = dir; mkdirSync(dir, { recursive: true }); }
  get(id) { const a = super.get(id); if (a) return a; try { const b = JSON.parse(readFileSync(join(this.dir, `${id}.json`), 'utf8')); this.all.set(id, b); return b; } catch { return null; } }
  put(a, lines = []) {
    const f = join(this.dir, `${a.id}.json`); writeFileSync(`${f}.new`, JSON.stringify(a)); renameSync(`${f}.new`, f); this.all.set(a.id, a); // never a file half written, and no line for something that has not happened
    if (lines.length) appendFileSync(join(this.dir, 'ledger.jsonl'), lines.map((e) => `${JSON.stringify({ id: a.id, ...e })}\n`).join(''));
  }
}
