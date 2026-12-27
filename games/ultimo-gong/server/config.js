// The numbers of the online account, all in one place: training sessions, Coins, gems and the shop. EVERY PRICE HERE IS INVENTED, to have something to try with: they are to be decided
// before the shop opens. The phone never has them written anywhere: it shows what the server says, and the server charges only the price that was shown.
export const CONFIG = {
  /** size sessions every `minutes` minutes, given back one at a time: one every minutes / size. The first is spent, and the clock of the next one starts. */
  sessions: { size: 7, minutes: 60 },
  /** gems: the price. day: how many a day, for each account (days of UTC).
   *  session: one session at once. fast: for `minutes` the sessions come back `speed` times as fast; buying it again adds time, never speed, up to `ahead` minutes from now. */
  shop: {
    session: { gems: 10, day: 10 },
    fast: { gems: 25, day: 4, speed: 2, minutes: 60, ahead: 180 },
  },
  /** Videos that whoever wants can watch for Coins (the pages show them only where an ad network is written in web/src/netcfg.js). coins: for each; day: how many a day, for each account (days of UTC); seconds: not paid sooner
   *  than this after it was asked for; minutes: after these the request is no good any more. A network of the web does not tell the server whether a video was seen: the number a day is what holds the abuse. */
  ads: { reward: { coins: 120, day: 5, seconds: 5, minutes: 10 } },
  /** The shop: what its things are is in web/src/wares.js, what they cost is here and nowhere else. Coins and gems are whole numbers; eur is in CENTS, always, and only the page writes it as money. */
  market: {
    /** By id, or by rank of a boxer, or by kind: the first that is found counts. { coins, gems, eur }: a way that is not there does not exist. In gems and in Coins a thing costs what the pack of
     *  the same price gives (an Elite: 9,99 €, 1.400 gems, 75.000 Coins), so that no way is a trap; a technique that the career teaches for nothing has only Coins, whatever is written here. The masters' moves are never sold for money: Coins or gems, or the stop that teaches them. */
    prices: {
      amateur: { coins: 15000, gems: 350, eur: 299 }, pro: { coins: 50000, gems: 950, eur: 699 }, elite: { coins: 75000, gems: 1400, eur: 999 }, legend: { coins: 125000, gems: 2200, eur: 1499 }, mythic: { coins: 180000, gems: 3000, eur: 1999 },
      kit: { coins: 75000, gems: 1400, eur: 999 }, k_complete: { coins: 180000, gems: 3000, eur: 1999 },
      gloves: { coins: 15000, gems: 350, eur: 299 }, socks: { coins: 5000, gems: 100, eur: 99 }, band: { coins: 5000, gems: 100, eur: 99 }, wraps: { coins: 5000, gems: 100, eur: 99 }, guard: { coins: 5000, gems: 100, eur: 99 }, hair: { coins: 5000, gems: 100, eur: 99 }, beard: { coins: 5000, gems: 100, eur: 99 }, style: { coins: 5000, gems: 100, eur: 99 }, ink: { coins: 10000, gems: 220, eur: 199 },
      wo_tempesta: { coins: 30000, gems: 650, eur: 499 }, wo_corallo: { coins: 40000, gems: 800, eur: 599 }, wo_meridiana: { coins: 58000, gems: 1100, eur: 799 },
      recipes: { coins: 22000, gems: 500, eur: 399 }, finisher: { coins: 30000, gems: 650, eur: 499 }, arena: { coins: 40000, gems: 800, eur: 599 }, move: { coins: 10000 }, wf_mareggiata: { coins: 20000 }, wf_sipario: { coins: 20000 }, wf_altalena: { coins: 20000 }, wf_ancora: { coins: 20000 },
      wm_maroso: { coins: 30000, gems: 650 }, wm_baionetta: { coins: 30000, gems: 650 }, wm_maglio: { coins: 30000, gems: 650 }, wm_portone: { coins: 30000, gems: 650 }, wm_girandola: { coins: 40000, gems: 800 }, wf_faro: { coins: 40000, gems: 800 }, wf_uragano: { coins: 40000, gems: 800 },
      pk_casa: { coins: 40000, gems: 800, eur: 599 }, pk_pro: { coins: 125000, gems: 2200, eur: 1499 }, pk_elite: { coins: 190000, gems: 3300, eur: 2499 },
    },
    /** No advertising between fights, for ever, on this account: bought only with money, once. */
    noads: { id: 'noads', eur: 499 },
    /** Ids that are not sold any more: whoever has them keeps them. Nothing is ever taken out of wares.js instead. */
    off: [],
    /** What real money buys, where there is somebody to take it (sells): shown nowhere else. */
    gems: [{ id: 'gems_starter', name: 'Starter', gems: 100, eur: 99 }, { id: 'gems_fighter', name: 'Fighter', gems: 350, eur: 299 }, { id: 'gems_pro', name: 'Pro', gems: 650, eur: 499 }, { id: 'gems_champion', name: 'Champion', gems: 1400, eur: 999 }, { id: 'gems_legend', name: 'Legend', gems: 3000, eur: 1999 }, { id: 'gems_ultimate', name: 'Ultimate', gems: 8500, eur: 4999 }],
    coins: [{ id: 'coins_5', coins: 5000, eur: 99 }, { id: 'coins_15', coins: 15000, eur: 299 }, { id: 'coins_30', coins: 30000, eur: 499 }, { id: 'coins_75', coins: 75000, eur: 999 }, { id: 'coins_180', coins: 180000, eur: 1999 }, { id: 'coins_500', coins: 500000, eur: 4999 }],
    /** { id, what: a ware, a rank or a kind, as in prices; off: per cent, 5 to 80; from, to: ms of UTC }. On Coins and gems. Of two that fit the better one counts, never both. */
    offers: [],
    /** Coins of a training that the server has counted: worked × (base + star for each goal + level for each level above the first), and fresh for each goal reached for the first time ever. The first `full` of a day
     *  (UTC) are paid whole, then `part` of it up to `stop`, then nothing but what is fresh. A good session is worth about 260. */
    earn: { base: 120, star: 40, level: 30, fresh: 150, full: 14, part: 0.25, stop: 28 },
    /** Counted by the server and paid by themselves. every: 'day', 'week' (from Monday, UTC) or 'event', that also has from and to (ms of UTC). count: 'train' (trainings done with a mark of `least` or more), 'stars', 'kinds' (different exercises). Nothing is lost by whoever misses one. */
    least: 20,
    goals: [{ id: 'day3', every: 'day', count: 'train', n: 3, coins: 300, gems: 5 }, { id: 'stars', every: 'day', count: 'stars', n: 6, coins: 300, gems: 5 }, { id: 'week20', every: 'week', count: 'train', n: 20, coins: 1000, gems: 30 }, { id: 'kinds', every: 'week', count: 'kinds', n: 5, gems: 10 }],
    /** Orders in real money. open: how many can be waiting at once; keep: days in which a payment that comes late is still honoured; terms: which conditions of sale they were made under. */
    orders: { open: 5, keep: 90, terms: '2026-12' },
  },
  /** Who takes the money, for the pages of each origin: { 'https://…': id of a provider in pay.js }. Empty: nobody, and the game never speaks of euros. GitHub Pages does not allow it: there it is nobody whatever is written here. */
  sells: {},
  /** What a new account finds. Gems and Coins come only from entry() and grant() in ledger.js, which no address of the server reaches. */
  welcome: { gems: 0, coins: 0 },
  ticket: {
    spare: 300,   // seconds that a ticket is good for, besides those of the exercise: loading, a pause, a phone call
    slack: 1500,  // ms: an exercise may arrive this much sooner than it lasts, no more. The phone's clock and the server's do not run exactly alike
    grace: 10000, // ms: whoever gives a ticket back this soon has not trained: the session is not lost. Only once, and the next one is the same exercise again
    tries: 5,     // results that arrive too soon, before the ticket is torn up
  },
  /** Requests a minute, for each account and for each address on the network; new accounts an hour from the same address. */
  rate: { account: 90, address: 240, hello: 10 },
  /** Characters in a request: the longest tape measured is 45 thousand. */
  body: 200000,
  /** The pages that may call this server from a browser. On a computer of one's own node.mjs adds localhost by itself. */
  origins: ['https://luzzo99.github.io', 'gong://localhost'], // the second one is the app for iPhone (ios/)
};
