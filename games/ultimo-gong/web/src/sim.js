// The fight itself: no graphics, no clock, no randomness outside the seed.
// The page feeds commands and calls step(); everything that happens comes out as events.
export const DT = 1 / 120;

// hit = seconds from the start of the punch to contact, rec = recovery after it.
export const PUNCH = {
  straight: { lead: { hit: 0.17, rec: 0.20, dmg: 3.1, st: 5 }, rear: { hit: 0.22, rec: 0.27, dmg: 4.8, st: 7.5 }, tell: 0.92 },
  hook: { lead: { hit: 0.26, rec: 0.29, dmg: 5.6, st: 9.5 }, rear: { hit: 0.30, rec: 0.33, dmg: 6.6, st: 11 }, tell: 1.08 },
  upper: { lead: { hit: 0.27, rec: 0.33, dmg: 6.2, st: 11 }, rear: { hit: 0.31, rec: 0.37, dmg: 7.4, st: 12.5 }, tell: 1.12 },
  body: { lead: { hit: 0.21, rec: 0.25, dmg: 3.4, st: 7.5 }, rear: { hit: 0.25, rec: 0.29, dmg: 4.3, st: 8.5 }, tell: 1.0 },
};
const BLOCK = { straight: { leak: 0.08, wear: 1.0 }, hook: { leak: 0.34, wear: 1.5 }, upper: { leak: 0.45, wear: 3.0 }, body: { leak: 0.22, wear: 1.1 } };
const CODE = { L: ['straight', 'L'], R: ['straight', 'R'], HL: ['hook', 'L'], HR: ['hook', 'R'], UL: ['upper', 'L'], UR: ['upper', 'R'], BL: ['body', 'L'], BR: ['body', 'R'] };
const SLIP = { from: 0.05, to: 0.34, end: 0.46, perfect: 0.21 };

export const COMBOS = [
  { id: 'unodue', name: 'Uno-Due', seq: ['straight L', 'straight R'], bonus: 1.15 },
  { id: 'unoduegancio', name: 'Uno-Due-Gancio', seq: ['straight L', 'straight R', 'hook L'], bonus: 1.4 },
  { id: 'bassoalto', name: 'Basso-Alto', seq: ['body L', 'hook R'], bonus: 1.3 },
  { id: 'altobasso', name: 'Trivella', seq: ['body L', 'body R', 'upper L'], bonus: 1.5 },
  { id: 'montagna', name: 'Montagna Russa', seq: ['upper R', 'hook L', 'straight R'], bonus: 1.5 },
  { id: 'campana', name: 'Suona la Campana', seq: ['hook L', 'hook R', 'upper L', 'upper R'], bonus: 1.7 },
];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Global balance knobs, set by the numbers in tests/balance.mjs. */
export const TUNE = { hp: 1, power: 1, guard: 0, react: 0, gap: 1, tiredDmg: 0.45, tiredSlow: 1.4 };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const other = (s) => (s === 'L' ? 'R' : 'L');

/** Player numbers from training levels 0..10 and gear perks. */
export function playerSpec(stats, perks = {}) {
  return {
    hp: 100 + stats.chin * 7 + (perks.hp || 0), power: 1 + stats.power * 0.07 + (perks.power || 0), speed: 1 + stats.speed * 0.028 + (perks.speed || 0),
    chin: 1 + stats.chin * 0.06 + (perks.chin || 0), stamina: 100 + stats.wind * 8 + (perks.stamina || 0), regen: 1 + stats.wind * 0.05, grit: 1 + (perks.grit || 0), guardMax: 60 + stats.chin * 2.5 + (perks.guard || 0),
  };
}

function makeBoxer(s, south) {
  return {
    max: s.hp, hp: s.hp, cap: s.hp, st: s.stamina, stMax: s.stamina, power: s.power, speed: s.speed, chin: s.chin, regen: s.regen || 1, gritRate: s.grit || 1,
    guard: s.guardMax || 60, guardMax: s.guardMax || 60, lead: south ? 'R' : 'L', south: !!south,
    act: null, guardOn: false, guardLow: false, guardT: 9, stun: 0, daze: 0, counter: 0, open: 0, grit: 0, rest: 0, invul: 0, streak: 0, streakT: 0,
    downs: 0, downsRound: 0, getup: 0, chain: [], chainT: 0, armor: 0,
    stat: { thrown: 0, landed: 0, dmg: 0, power: 0, dodged: 0, parried: 0, best: 0 }, card: { dmg: 0, landed: 0, downs: 0 },
  };
}

export class Match {
  constructor({ player, foe, seed = 1, rounds, roundTime = 60, playerSouth = false, ease = 0 }) {
    this.rnd = rng(seed);
    this.p = makeBoxer(player, playerSouth);
    this.f = makeBoxer({ hp: foe.hp * TUNE.hp * (1 - ease * 0.12), power: foe.power * TUNE.power * (1 - ease * 0.14), speed: foe.speed, chin: foe.chin, stamina: foe.stamina, guardMax: 62 + foe.guard.hi * 80 }, foe.south);
    this.p.foe = this.f; this.f.foe = this.p;
    this.p.who = 'p'; this.f.who = 'f';
    this.spec = foe;
    this.tellK = 1 + ease * 0.16;
    this.rounds = rounds || foe.rounds;
    this.roundTime = roundTime;
    this.round = 1;
    this.time = roundTime;
    this.clock = 0;
    this.phase = 'ready'; // ready, fight, count, break, over
    this.events = [];
    this.queue = [];
    this.ai = { wait: 1.2, plan: [], habit: [], sig: false, beatT: 0, wall: 0, last: '' };
    this.cards = [];
    this.count = null;
    this.result = null;
    this.combosSeen = {};
  }

  /** `ev` names the event; `type` stays free for the kind of punch. */
  emit(ev, data) { this.events.push({ ...data, ev }); }
  drain() { const e = this.events; this.events = []; return e; }

  start() {
    this.phase = 'fight';
    this.time = this.roundTime;
    for (const b of [this.p, this.f]) { b.downsRound = 0; b.act = null; b.guardOn = false; b.stun = b.daze = 0; b.guard = b.guardMax; b.card = { dmg: 0, landed: 0, downs: 0 }; }
    this.ai.wait = 0.9; this.ai.plan = []; this.queue = [];
    this.emit('bell', { round: this.round, start: true });
  }

  // ---- commands from the player -------------------------------------------------
  punch(type, side) { if (this.phase === 'fight') this.queue = [{ k: 'punch', type, side, t: this.clock }]; }
  slip(dir) { if (this.phase === 'fight') this.queue = [{ k: 'slip', dir, t: this.clock }]; }
  guard(on) { if (on !== this.p.guardOn) { this.p.guardOn = on; if (on) this.p.guardT = 0; } }
  special() { if (this.phase === 'fight' && this.p.grit >= 100) this.queue = [{ k: 'special', t: this.clock }]; }
  /** Alternate taps while down; also the timing tap of the signature punch. */
  tap(side) {
    const c = this.count;
    if (this.phase === 'count' && c && c.who === 'p' && !c.up) { c.fill += side !== c.last ? c.gain : c.gain * 0.35; c.last = side; }
    const a = this.p.act;
    if (a && a.k === 'special' && !a.tapped && a.t > 0.25) { a.tapped = true; a.quality = clamp(1 - Math.abs(a.t - a.sweet) / 0.22, 0, 1); this.emit('tapped', { quality: a.quality }); }
  }
  corner(choice) {
    if (this.phase !== 'break') return;
    const p = this.p, f = this.f;
    for (const b of [p, f]) { b.hp = Math.min(b.cap, b.hp + b.max * 0.12); b.st = b.stMax * 0.9; }
    if (choice === 'ice') { p.cap = Math.min(p.max, p.cap + p.max * 0.10); p.hp = Math.min(p.cap, p.hp + p.max * 0.16); }
    if (choice === 'water') { p.st = p.stMax; p.fresh = 1; } else p.fresh = 0;
    if (choice === 'grit') p.grit = Math.min(100, p.grit + 40);
    this.round++;
    this.start();
  }

  // ---- main step -------------------------------------------------------------------
  step() {
    this.clock += DT;
    if (this.phase === 'count') return this.stepCount();
    if (this.phase !== 'fight') return;
    this.time -= DT;
    this.stepBoxer(this.p);
    this.stepBoxer(this.f);
    this.stepInput();
    this.stepAi();
    if (this.phase === 'fight' && this.time <= 0) this.endRound();
  }

  stepBoxer(b) {
    b.guardT += DT;
    for (const k of ['stun', 'counter', 'open', 'invul', 'streakT', 'chainT', 'armor']) if (b[k] > 0) b[k] = Math.max(0, b[k] - DT);
    if (b.streakT === 0) b.streak = 0;
    if (b.chainT === 0) b.chain.length = 0;
    b.daze = Math.max(0, b.daze - 7 * DT);
    b.rest += DT;
    const busy = b.act && b.act.k !== 'hit';
    if (b.who === 'f') this.gain(b, 1.5 * DT); // every opponent shows his signature sooner or later
    const rate = (b.rest > 0.45 ? 22 : 3) * b.regen * (b.guardOn ? 0.5 : 1) * (b.fresh ? 1.25 : 1) * (busy ? 0.3 : 1);
    b.st = Math.min(b.stMax, b.st + rate * DT);
    if (!b.guardOn || b.guardT > 0.8) b.guard = Math.min(b.guardMax, b.guard + (b.guardOn ? 3 : 15) * DT);
    if (b.stun > 0) return;
    const a = b.act;
    if (!a) return;
    a.t += DT;
    if ((a.k === 'punch' || a.k === 'special') && !a.done && a.t >= a.hit) { a.done = true; if (a.feint) this.emit('feint', { who: b.who }); else this.resolve(b, a); }
    if (b.act === a && a.t >= a.end) {
      b.act = null;
      if (a.gasp) { b.act = { k: 'gasp', t: 0, end: 1.25 }; b.st = b.stMax * 0.12; this.queue = []; this.emit('gasp', { who: b.who }); } else this.emit('ready', { who: b.who });
    }
  }

  throwPunch(b, type, side, opt = {}) {
    const rear = side !== b.lead, base = PUNCH[type][rear ? 'rear' : 'lead'], tired = b.st < b.stMax * 0.18;
    const slow = (tired ? TUNE.tiredSlow : 1) / b.speed;
    const hit = opt.tell ? opt.tell : base.hit * slow;
    const a = { k: 'punch', type, side, rear, t: 0, hit, end: hit + base.rec * slow * (opt.rec || 1), done: false, dmg: base.dmg, st: base.st, tired, feint: !!opt.feint, opt };
    b.act = a;
    b.rest = 0;
    b.guardOn = b.who === 'p' ? b.guardOn : false;
    if (!a.feint) { b.st = Math.max(0, b.st - base.st * (b.who === 'f' ? 0.7 : 1)); b.stat.thrown++; }
    // Out of breath: the arms drop and you are open for more than a second.
    if (b.who === 'p' && b.st <= 0 && b.stun <= 0) a.gasp = true;
    if (b.who === 'f') this.ai.shaken = 0;
    this.emit('punch', { who: b.who, type, side, rear, hit, feint: a.feint, heavy: !!opt.heavy, pierce: !!opt.pierce, tell: !!opt.tell });
    if (b.who === 'p') this.foeReacts(a);
    return a;
  }

  // ---- contact ------------------------------------------------------------------------
  resolve(b, a) {
    const d = b.foe;
    if (this.phase !== 'fight') return;
    // From the defender's point of view a left glove comes from the right.
    const from = a.side === 'L' ? 1 : -1;
    if (a.k === 'special') return this.land(b, d, a, { special: true });
    const s = d.act;
    if (s && s.k === 'slip' && s.t >= SLIP.from && s.t <= SLIP.to && a.type !== 'body' && !(a.type === 'hook' && s.dir === from)) {
      const perfect = s.t <= SLIP.perfect;
      d.stat.dodged++;
      a.end += (perfect ? 0.42 : 0.18) + (a.opt.open || 0);
      if (a.opt.open) b.open = a.opt.open;
      if (perfect) { d.counter = 1.15; this.gain(d, 9); b.open = Math.max(b.open, 0.6); }
      s.end = Math.min(s.end, s.t + 0.10);
      return this.emit('slip', { who: d.who, perfect, dir: s.dir, type: a.type });
    }
    const guarding = d.who === 'p' ? d.guardOn && !(s && (s.k === 'punch' || s.k === 'special' || s.k === 'slip' || s.k === 'gasp')) && !d.stun : this.foeCovers(a);
    if (guarding && !(b.counter > 0 && b.who === 'p')) {
      if (d.who === 'p' && d.guardT < 0.15 && !a.opt.pierce) {
        d.stat.parried++;
        d.counter = 0.85;
        this.gain(d, 6);
        a.end += 0.34;
        b.open = Math.max(b.open, 0.5);
        return this.emit('parry', { who: d.who, type: a.type, side: a.side });
      }
      const B = BLOCK[a.type], pow = a.dmg * b.power * (a.opt.dmg || 1) * (a.tired ? TUNE.tiredDmg : 1);
      d.guard -= pow * B.wear * (a.opt.pierce ? 99 : 1) * (d.who === 'f' ? 1.15 : 1);
      d.st = Math.max(0, d.st - pow * 0.5);
      if (d.guard <= 0) {
        d.guard = d.guardMax * 0.6;
        d.guardOn = false;
        if (a.opt.pierce) { this.emit('guardbreak', { who: d.who }); return this.land(b, d, a, {}); }
        d.stun = Math.max(d.stun, d.who === 'p' ? 0.75 : 1.25);
        d.act = null;
        this.gain(b, 10);
        return this.emit('guardbreak', { who: d.who });
      }
      this.hurt(d, pow * B.leak, b);
      this.gain(d, 1.5);
      // Hitting gloves slows the puncher down: hammering a closed guard does not pay.
      if (b.who === 'p') { a.end += a.type === 'straight' ? 0.10 : 0.17; b.streak = 0; b.chain.length = 0; }
      this.emit('block', { who: d.who, type: a.type, side: a.side, power: pow });
      if (d.who === 'f') this.foeBlocked(a);
      if (d.hp <= 0) this.knockdown(d, a);
      return;
    }
    if (d.invul > 0) { a.end += 0.12; return this.emit('whiff', { who: b.who, type: a.type, side: a.side }); }
    if (d.who === 'f' && this.ai.dodge === a) { a.end += 0.20; this.ai.dodge = null; d.stat.dodged++; return this.emit('slip', { who: 'f', perfect: false, dir: this.ai.dodgeDir, type: a.type }); }
    this.land(b, d, a, {});
  }

  land(b, d, a, { special }) {
    let k = b.power * (a.opt?.dmg || 1) * (a.tired ? TUNE.tiredDmg : 1), tag = '';
    const winding = d.act && d.act.k === 'punch' && !d.act.done && !d.act.feint;
    if (b.counter > 0) { k *= 1.55; b.counter = 0; tag = 'counter'; } else if (winding) { k *= b.who === 'p' ? 1.3 : 1.2; tag = b.who === 'p' ? 'counter' : 'caught'; }
    if (d.stun > 0) k *= 1.3;
    if (d.open > 0 && b.who === 'p') k *= 1.12;
    // Combinations of the player: fixed recipes pay more on the last punch.
    b.streak++;
    b.streakT = 1.25;
    b.stat.best = Math.max(b.stat.best, b.streak);
    k *= 1 + Math.min(0.4, (b.streak - 1) * 0.06);
    let combo = null;
    if (b.who === 'p' && !special) {
      b.chain.push(`${a.type} ${b.south ? other(a.side) : a.side}`);
      b.chainT = 1.0;
      if (b.chain.length > 4) b.chain.shift();
      for (const c of COMBOS) if (c.seq.length <= b.chain.length && c.seq.every((x, i) => x === b.chain[b.chain.length - c.seq.length + i]) && (!combo || c.seq.length > combo.seq.length)) combo = c;
      if (combo) { k *= combo.bonus; this.gain(b, 2 + combo.seq.length * 2); this.combosSeen[combo.id] = (this.combosSeen[combo.id] || 0) + 1; }
    }
    if (d.who === 'f') k *= this.ai.wall > 0 ? 0.35 : 1;
    const dmg = (special ? 24 + 14 * (a.quality ?? 0.35) : a.dmg) * k * (0.94 + this.rnd() * 0.12);
    const body = a.type === 'body';
    b.stat.landed++; b.card.landed++;
    b.stat.dmg += dmg; b.card.dmg += dmg;
    if (a.type !== 'straight') b.stat.power++;
    if (body) d.st = Math.max(0, d.st - dmg * 2.6);
    this.hurt(d, dmg * (body ? 0.85 : 1), b, body ? 0.6 : 0.36);
    if (!body) d.daze += (dmg * (a.type === 'straight' ? 0.8 : 1.15)) / d.chin;
    // Grit follows the share of health taken, so long fights do not hand out more of it.
    if (!special) this.gain(b, (dmg / d.max) * 190);
    this.gain(d, (dmg / d.max) * 80);
    if (this.ai.wall > 0 && d.who === 'f') this.ai.wallHit = true;
    const strong = dmg > 7.5 || special || !!combo;
    // Being hit breaks whatever the target was doing, unless it is set to walk through it.
    const ai = this.ai;
    let tough = false;
    if (d.who === 'f') {
      if (this.clock - (ai.tookT || 0) > 1.3) ai.took = 0;
      ai.took = (ai.took || 0) + 1; ai.tookT = this.clock;
      if (winding) { ai.shaken = (ai.shaken || 0) + dmg * (tag === 'counter' && a.type !== 'straight' ? 1.35 : 1); tough = ai.shaken < (this.spec.poise || 10) * (d.act.opt.heavy ? 1.5 : 1); }
      else ai.shaken = 0;
      if (special) tough = false;
      if (d.armor > 0 || ai.wall > 0) tough = true;
      // Too many clean shots in a row: he covers up, shoves you off and answers.
      if (!special && d.stun <= 0 && ai.took >= (this.spec.nerve || 5) && d.hp > 0) { ai.took = 0; d.armor = 1.1; tough = true; d.act = winding ? d.act : null; if (!winding) { ai.wait = 0.16; ai.plan = []; } b.act = b.act === a ? a : b.act; a.end += 0.22; b.chain.length = 0; b.streak = 0; this.emit('shove', { who: 'f' }); }
    }
    if (!tough) {
      d.act = { k: 'hit', t: 0, end: (d.who === 'p' ? 0.20 : 0.26) + (strong ? 0.16 : 0), type: a.type, side: a.side };
      if (d.who === 'f') { ai.plan = []; ai.sig = false; ai.wait = Math.max(ai.wait, 0.24 + this.rnd() * 0.30); }
    }
    this.emit('hit', { who: d.who, by: b.who, type: a.type, side: a.side, rear: a.rear, dmg, power: clamp(dmg / 13, 0.12, 1.3), tag, combo: combo && combo.name, streak: b.streak, special: !!special, body, quality: a.quality });
    if (d.hp <= 0) return this.knockdown(d, a, special);
    if (!body && d.daze > 24 && d.stun <= 0) { d.stun = d.who === 'p' ? 0.9 : 1.6; d.daze = 6; d.act = null; d.guardOn = d.who === 'p' && d.guardOn; if (d.who === 'f') this.ai.plan = []; this.emit('stun', { who: d.who }); }
  }

  hurt(d, x, by, scar = 0.3) { d.hp -= x; d.cap = Math.max(d.max * 0.25, d.cap - x * scar); }
  gain(b, x) { const was = b.grit; b.grit = Math.min(100, b.grit + x * b.gritRate); if (was < 100 && b.grit >= 100) this.emit('grit', { who: b.who }); }

  // ---- knockdowns and the count ----------------------------------------------------------
  knockdown(d, a, special) {
    const b = d.foe;
    d.hp = 0; d.downs++; d.downsRound++; d.act = null; d.stun = 0; d.daze = 0; d.guardOn = false;
    b.card.downs++;
    b.act = null;
    this.queue = []; this.ai.plan = []; this.ai.sig = false; this.ai.wall = 0;
    this.phase = 'count';
    const tko = d.downsRound >= 3;
    // How hard it is to beat the count.
    let up = 99;
    if (d.who === 'f') { const will = this.spec.heart * (1.35 - d.downs * 0.38) - (special ? 0.12 : 0); up = this.rnd() < will ? 3.5 + this.rnd() * 5 : 99; }
    this.count = { who: d.who, t: 0, n: 0, fill: 0, last: '', gain: [0.075, 0.058, 0.044, 0.034][Math.min(3, d.downs - 1)], up: false, at: up, tko, delay: 1.7 };
    this.emit('knockdown', { who: d.who, type: a.type, side: a.side, special: !!special, tko, power: 1 });
  }

  stepCount() {
    const c = this.count, d = c.who === 'p' ? this.p : this.f;
    c.t += DT;
    if (c.up) { if (c.t > c.back) this.resume(d); return; }
    if (c.tko && c.t > 2.6) return this.finish(d.foe.who, 'TKO');
    if (c.who === 'p') { c.fill = Math.max(0, c.fill - (0.05 + d.downs * 0.03) * DT); if (c.fill >= 1 && c.t > c.delay) return this.rise(c, d); }
    const n = Math.floor((c.t - c.delay) / 0.95) + 1;
    if (n > c.n && c.t > c.delay) { c.n = n; if (n <= 10) this.emit('count', { n, who: c.who }); }
    if (c.who === 'f' && !c.tko && c.t > c.delay + c.at * 0.95) return this.rise(c, d);
    if (c.n >= 10 && c.t > c.delay + 9.8 * 0.95) this.finish(d.foe.who, 'KO');
  }
  rise(c, d) { c.up = true; c.back = c.t + 1.7; this.emit('getup', { who: c.who, n: c.n }); d.hp = 1; }
  resume(d) {
    const k = [0.52, 0.40, 0.30, 0.24][Math.min(3, d.downs - 1)];
    d.cap = Math.max(d.cap, d.max * 0.34);
    d.hp = Math.min(d.cap, d.max * k);
    d.st = d.stMax * 0.75; d.invul = 0.8;
    d.foe.act = null;
    this.phase = 'fight';
    this.count = null;
    this.ai.wait = 1.1;
    this.emit('resume', {});
  }

  endRound() {
    const p = this.p, f = this.f, s = (b, w) => b.card.dmg * w[0] + b.card.landed * w[1] + b.card.downs * 30;
    // Three judges with different tastes: damage, volume, a bit of both.
    const judges = [[1, 0.4], [0.5, 2.0], [0.8, 1.2]].map((w) => {
      const a = s(p, w), b = s(f, w), even = Math.abs(a - b) < 3;
      let pa = 10, pb = 10;
      if (!even) { if (a > b) pb = 9; else pa = 9; }
      pb -= Math.min(2, p.card.downs); pa -= Math.min(2, f.card.downs);
      return [Math.max(6, pa), Math.max(6, pb)];
    });
    this.cards.push(judges);
    this.emit('bell', { round: this.round, start: false });
    p.act = f.act = null; p.guardOn = f.guardOn = false; p.stun = f.stun = 0; this.queue = []; this.ai.plan = []; this.ai.wall = 0; this.ai.sig = false;
    if (this.round >= this.rounds) return this.decision();
    this.phase = 'break';
  }
  decision() {
    const tot = [0, 1, 2].map((j) => this.cards.reduce((a, r) => [a[0] + r[j][0], a[1] + r[j][1]], [0, 0]));
    const v = tot.reduce((a, [x, y]) => a + Math.sign(x - y), 0);
    this.totals = tot;
    this.finish(v > 0 ? 'p' : v < 0 ? 'f' : null, 'PUNTI');
  }
  finish(winner, how) {
    this.phase = 'over';
    this.result = { winner, how, round: this.round, time: this.roundTime - this.time, totals: this.totals || null };
    this.emit('over', this.result);
  }

  // ---- player input: one command is kept for a moment so chains feel fluid ---------------
  stepInput() {
    const c = this.queue[0], p = this.p;
    if (!c || p.stun > 0) return;
    if (this.clock - c.t > 0.32) { this.queue = []; return; }
    const a = p.act;
    if (a) {
      if (a.k === 'special' || a.k === 'gasp' || a.gasp) return;
      const rec = a.end - a.hit;
      if (a.k === 'punch' && !(a.done && a.t > a.hit + rec * (c.k === 'slip' ? 0.25 : c.side && c.side !== a.side ? 0.34 : 0.72))) return;
      if (a.k === 'slip' && a.t < SLIP.to - 0.10 && !(p.counter > 0 && a.t > 0.12)) return;
      if (a.k === 'hit' && a.t < a.end * (c.k === 'slip' ? 0.5 : 0.8)) return;
    }
    this.queue = [];
    if (c.k === 'punch') this.throwPunch(p, c.type, c.side);
    if (c.k === 'slip') {
      const again = p.lastSlip && this.clock - p.lastSlip < 0.75;
      p.lastSlip = this.clock;
      p.act = { k: 'slip', dir: c.dir, t: again ? -0.06 : 0, end: SLIP.end };
      p.st = Math.max(0, p.st - (again ? 11 : 5));
      this.emit('dodge', { who: 'p', dir: c.dir });
    }
    if (c.k === 'special') {
      p.grit = 0;
      p.act = { k: 'special', type: 'upper', side: other(p.lead), rear: true, t: 0, hit: 1.05, sweet: 0.80, end: 1.6, done: false, dmg: 0, opt: {} };
      p.invul = 1.7;
      this.f.act = null; this.ai.plan = []; this.ai.wait = 1.6; this.ai.sig = false; this.ai.wall = 0; this.f.guardOn = false;
      this.emit('special', { who: 'p', hit: 1.05, sweet: 0.80 });
    }
  }

  // ---- opponent --------------------------------------------------------------------------
  /** Does the opponent's current guard stop this punch? */
  foeCovers(a) {
    const f = this.f;
    if (f.stun > 0 || f.open > 0 || this.ai.wall > 0) return this.ai.wall > 0;
    if (f.act) return false;
    return f.guardOn && (a.type === 'body') === f.guardLow;
  }
  foeBlocked(a) { // may answer immediately from behind the guard
    if (this.rnd() < this.spec.guard.counter * 1.3 && !this.ai.plan.length && this.f.st > 25) { this.ai.plan = this.parse(this.rnd() < 0.5 ? (a.side === 'L' ? 'R' : 'L') : 'HL', 0.86); this.ai.wait = 0.05; }
  }
  /** Reads the player's habits: repeated punches get blocked more and more. */
  foeReacts(a) {
    const g = this.spec.guard, ai = this.ai, f = this.f, key = a.type + a.side;
    ai.habit.push(key);
    if (ai.habit.length > 8) ai.habit.shift();
    if (f.stun > 0 || f.open > 0 || ai.wall > 0 || (f.act && f.act.k !== 'hit')) return;
    if (this.clock - (ai.tookT || 0) > 1.2) ai.took = 0;
    const same = ai.habit.filter((h) => h === key).length - 1;
    const chance = g.react + TUNE.react + same * g.adapt + Math.min(0.5, (ai.took || 0) * 0.10) - (f.st < f.stMax * 0.2 ? 0.15 : 0);
    if (this.p.counter > 0 || this.rnd() > chance) return;
    if (f.act) f.act = null;
    if (this.rnd() < g.slip / (g.slip + 0.35) && a.type !== 'body') { ai.dodge = a; ai.dodgeDir = a.side === 'L' ? -1 : 1; f.guardOn = false; return; }
    f.guardOn = true; f.guardLow = a.type === 'body'; f.guardT = 0; ai.cover = this.clock + a.hit + 0.35;
  }

  /** Turns a script into timed actions. */
  parse(script, k = 1, extra = {}) {
    const S = this.spec, out = [];
    let first = true;
    for (let tok of script.split(' ')) {
      if (tok[0] === 'w') { out.push({ wait: +tok.slice(1) / 1000 }); continue; }
      if (tok[0] === 'W') { out.push({ wall: +tok.slice(1) / 1000 }); continue; }
      const feint = tok[0] === '~', heavy = tok.endsWith('*');
      tok = tok.replace(/[~*]/g, '');
      const [type, side] = CODE[tok];
      const lead = side === this.f.lead;
      let tell = ((extra.tell || S.tell) / 1000) * PUNCH[type].tell * (lead ? 0.92 : 1.05) * k * this.tellK;
      if (!first) tell *= extra.flow || 0.72; // follow-ups come quicker, but are announced by the first
      if (heavy) tell *= 1.12;
      out.push({ type, side, feint, tell: Math.max(0.27, tell), heavy, pierce: heavy && extra.pierce, dmg: extra.dmg && (heavy ? extra.dmg : 0.5 + extra.dmg * 0.5), open: heavy && extra.open ? extra.open / 1000 : 0 });
      first = false;
    }
    return out;
  }

  stepAi() {
    const f = this.f, ai = this.ai, S = this.spec, p = this.p;
    if (ai.wall > 0) {
      ai.wall -= DT;
      if (ai.wallHit) { ai.wallHit = false; ai.wall = 0; ai.wait = 0; f.guardOn = false; if (ai.plan[0]) ai.plan[0].tell *= 0.62; this.emit('wallbreak', {}); }
      else if (ai.wall <= 0) { ai.wall = 0; f.guardOn = false; ai.wait = 0.05; }
      return;
    }
    if (f.stun > 0) { f.guardOn = false; ai.plan = []; return; }
    if (f.act) return;
    if (ai.dodge && ai.dodge.done) ai.dodge = null;
    ai.beatT += DT;
    ai.wait -= DT;
    if (ai.wait > 0) {
      // Between attacks: hands up, low, or open for a moment.
      if (this.clock > (ai.cover || 0)) {
        if (this.clock > (ai.shift || 0)) {
          const g = S.guard, r = this.rnd(), tired = f.st < f.stMax * 0.25 ? 0.6 : 1;
          const hi = Math.min(0.85, g.hi + TUNE.guard);
          f.guardOn = r < (hi + g.lo) * tired; f.guardLow = r > hi * tired;
          ai.shift = this.clock + 0.45 + this.rnd() * 0.8;
        }
      }
      return;
    }
    if (ai.plan.length) {
      const m = ai.plan.shift();
      if (m.wait) { ai.wait = m.wait; f.guardOn = false; return; }
      if (m.wall) { ai.wall = m.wall; ai.wallHit = false; f.guardOn = true; f.guardLow = false; this.emit('wall', { t: m.wall }); return; }
      this.throwPunch(f, m.type, m.side, { tell: m.tell, feint: m.feint, heavy: m.heavy, pierce: m.pierce, dmg: m.dmg || 1, open: m.open, rec: m.feint ? 0.25 : ai.plan.length ? 0.30 : 1.25 });
      if (ai.plan.length) ai.wait = 0.0; else { this.pause(); ai.sig = false; }
      return;
    }
    if (p.act && p.act.k === 'special') return;
    if (f.grit >= 100 && this.rnd() < 0.6) {
      f.grit = 0;
      ai.sig = true; ai.sigs = (ai.sigs || 0) + 1;
      let script = S.sig.script;
      if (script === 'MIRROR') {
        const h = ai.habit.slice(-3).map((x) => { const m = x.match(/(straight|hook|upper|body)(L|R)/), s = other(m[2]); return { straight: '', hook: 'H', upper: 'U', body: 'B' }[m[1]] + s; });
        while (h.length < 3) h.unshift(h.length % 2 ? 'L' : 'R');
        script = 'w350 ' + h.join(' ') + '*';
      }
      ai.plan = this.parse(script, 1, S.sig);
      ai.wait = 0.55;
      f.guardOn = false;
      this.emit('signature', { name: S.sig.name, tip: S.sig.tip, dowse: !!S.sig.dowse, flash: !!S.sig.flash, wall: !!S.sig.wall });
      return;
    }
    if (f.st < f.stMax * 0.14) { ai.wait = 0.8; f.guardOn = true; f.guardLow = false; return; }
    const hurry = f.hp < f.max * 0.3 ? 0.92 : 1;
    let total = 0;
    for (const [w, s] of S.seqs) total += s === ai.last ? w * 0.4 : w;
    let r = this.rnd() * total, pick = S.seqs[0][1];
    for (const [w, s] of S.seqs) { r -= s === ai.last ? w * 0.4 : w; if (r <= 0) { pick = s; break; } }
    ai.last = pick;
    ai.plan = this.parse(pick, hurry);
    ai.wait = 0;
  }
  pause() {
    const S = this.spec, ai = this.ai, tired = 1 + (1 - this.f.st / this.f.stMax) * 0.5;
    ai.wait = ((S.gap[0] + this.rnd() * (S.gap[1] - S.gap[0])) / 1000) * tired * TUNE.gap;
    if (S.beat) { const n = Math.ceil((ai.beatT + ai.wait) / S.beat); ai.wait = n * S.beat - ai.beatT; }
  }
}
