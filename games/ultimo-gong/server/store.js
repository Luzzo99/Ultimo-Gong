// Where the accounts are on a computer: in memory, or in a folder with one file each and the ledger, a line for every movement of Coins, gems and euros, that is only ever added to.
import { appendFileSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { turn } from './links.js';

export class Memory {
  constructor() { this.all = new Map(); this.refs = new Map(); this.lines = []; this.index = new Map(); }
  get(id) { return this.all.get(id) || null; }
  /** The account of a customer, from what the providers call him: see order() in shop.js. */
  who(ref) { return this.refs.get(ref) || null; }
  put(a, lines = []) { this.all.set(a.id, a); if (a.ref) this.refs.set(a.ref, a.id); this.lines.push(...lines.map((e) => ({ id: a.id, ...e }))); }
  /** Every movement of an account, from the first. */
  ledger(id) { return this.lines.filter((e) => e.id === id).map(({ id: _, ...e }) => e); }
  /** An account and all that it has left behind go away. */
  drop(id) { const a = this.get(id); this.all.delete(id); if (a?.ref) this.refs.delete(a.ref); this.lines = this.lines.filter((e) => e.id !== id); }
  /** One message to one name of the index (links.js). The names of the customers are written by put(). */
  link(name, m, now) { if (name.startsWith('ref:')) { const id = this.who(name.slice(4)); return id ? { id } : null; } const { out, v } = turn(this.kept(name), m, now); if (v !== undefined) this.keep(name, v); return structuredClone(out); }
  kept(name) { return this.index.get(name) || null; }
  keep(name, v) { this.index.set(name, v); }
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
    this.write(join(this.dir, `${a.id}.json`), JSON.stringify(a)); this.all.set(a.id, a); // never a file half written, and no line for something that has not happened
    if (lines.length) appendFileSync(join(this.dir, 'ledger.jsonl'), lines.map((e) => `${JSON.stringify({ id: a.id, ...e })}\n`).join(''));
  }
  ledger(id) { try { return readFileSync(join(this.dir, 'ledger.jsonl'), 'utf8').split('\n').filter((l) => l.includes(id)).map((l) => JSON.parse(l)).filter((e) => e.id === id).map(({ id: _, ...e }) => e); } catch { return []; } }
  drop(id) {
    const a = this.get(id); super.drop(id); for (const f of [`${id}.json`, ...(a?.ref ? [`${a.ref}.ref`] : [])]) rmSync(join(this.dir, f), { force: true }); const f = join(this.dir, 'ledger.jsonl'); let l; try { l = readFileSync(f, 'utf8').split('\n').filter((x) => x && JSON.parse(x).id !== id); } catch { return; } this.write(f, l.map((x) => `${x}\n`).join(''));
  }
  write(f, text) { writeFileSync(`${f}.new`, text); renameSync(`${f}.new`, f); }
  /** One file for each name: tx-… and todo-…, that are neither accounts nor customers. */
  path(name) { return join(this.dir, `${name.replace(/[^a-z0-9]+/g, '-')}.link`); }
  kept(name) { const v = super.kept(name); if (v) return v; try { return JSON.parse(readFileSync(this.path(name), 'utf8')); } catch { return null; } }
  keep(name, v) { this.write(this.path(name), JSON.stringify(v)); super.keep(name, v); }
}
