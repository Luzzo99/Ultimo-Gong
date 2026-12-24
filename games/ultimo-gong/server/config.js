// The numbers of the training sessions online, all in one place. EVERY PRICE HERE IS INVENTED, to have something to try with: they are to be decided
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
  /** What a new account finds. Gems come only from grant() in training.js, which no address of the server reaches. */
  welcome: { gems: 0 },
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
