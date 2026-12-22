// Keeps a complete copy of the game on the device, so that it opens without a network. src/home.js looks after it.
// The list is written by tools/make_sw.mjs: run it after every change in this folder, or players keep the old files.
const FILES = {
  "assets/body.png": "Rq6PC8srFuES2t58Tpv5ttRHuPBVNHuLuG6Lg9j+QfQ=",
  "assets/boots.js": "vhYfQactCOf8jiAwNySuRGuV80T6UJRZL2cdSoGQ7sU=",
  "assets/boxers.js": "9+domYVblsEXihkBR7oTFl+p4XFWh7O5ywC7E4m6D2A=",
  "assets/cards/ada.webp": "WUsVlT8VUf3dkVRjNrjpDLWkb1pnw3WHczFPKYweMMw=",
  "assets/cards/ada_f.webp": "D8mnAM4Tzy0ZNrD9iFiaOU7J5qX66Kh3qjxQpHl8kIk=",
  "assets/cards/bullone.webp": "2n8dwJM91GmuZYwzNwzkHnxGTzehz9qEfevOpoLPHJY=",
  "assets/cards/bullone_f.webp": "Qzn8Bg3piGL89OWa0E8EYeq52cnf2XDbaL/4KjxwoRQ=",
  "assets/cards/cemento.webp": "0w3BBYJrJgZKBqj44CVPMmxsDKcC1RuuMXVwL+6KIyE=",
  "assets/cards/cemento_f.webp": "Vo6tkde45aGIl4t4Ai6UseQGoQxEAL7nw8wiJD+Vvsw=",
  "assets/cards/fulmine.webp": "8+Fp5TIrFgSlnQLcHeB5r3ZK0pNvIw4UizAttzL7o58=",
  "assets/cards/fulmine_f.webp": "AmJ88qOj7Q0EKN7R0AuLoJXrxEveXyfCOlgDSxTL3rY=",
  "assets/cards/gru.webp": "jnFoHCnKtxdLjaj5KHWhPA4HiWmpzWsNv+wVyN/pt+U=",
  "assets/cards/gru_f.webp": "6Z1VZ29azqu4MXoLleCkYj984D2dKIgyUpzETDhCWOA=",
  "assets/cards/metronomo.webp": "qTw4KXa3DiaIZnvEdA2rNy+NKow7yG/0Ohk4+HUD3Oo=",
  "assets/cards/metronomo_f.webp": "XW2yeDIcO4gj+MHiNJ8C6zjXPexIqdeFKiTvyJWmcK4=",
  "assets/cards/p_kenji.webp": "feFWD8MEyzMn7D8cK+QNmZNVY+ViEfzBGTYJZMpbaVM=",
  "assets/cards/p_kenji_f.webp": "qxG6nxtlJVnAX8r4FZ+vKfSVYIKSEVcOwzxEueHe6UE=",
  "assets/cards/p_malik.webp": "3wP8ze74FfaAVicTRAqpxFY3dXOkyd5u4+ZZcTOqhfM=",
  "assets/cards/p_malik_f.webp": "dRDbXYTKOwlWFOk8/sCfLJBdOvpCoCwtEhbTnBwo59Y=",
  "assets/cards/p_nino.webp": "1o/Vg8IN3DM7OhQ7z2kYpJATKG7TwWgY8vEz6K15WvM=",
  "assets/cards/p_nino_f.webp": "gTSHdZGsw6SNj/JPi0X1agNZLeB3duJQizXWP3Iszws=",
  "assets/cards/p_rocco.webp": "7ebBR+dvxetm7UfH5E6YbCjmYKChcp8iowKThjnBRZw=",
  "assets/cards/p_rocco_f.webp": "fXVB+qZazPzFxvHoIgCgPxwKEcm3pleNr1i8MVz286o=",
  "assets/cards/santoro.webp": "+1StIJ+n+RThFBfAM8l3FrwAkmrAFKOIMC0P36q1EF8=",
  "assets/cards/santoro_f.webp": "kLnQ1iQHya5BVuA+APendIHktktwdmZd8vthQTs1ZEQ=",
  "assets/cards/specchio.webp": "NJvPHJWYL1a7tc/TnBsdqnWDxH9eXAXGcE34xFFsLGk=",
  "assets/cards/specchio_f.webp": "opu36oDhFVffPsL60meXmYsPaCPhzyJDrgoZNvvhl/M=",
  "assets/cards/tamburo.webp": "GiSjDGQKryCBy0/DrY5hH4vHXLqEuFLYyaSCgoCtyIo=",
  "assets/cards/tamburo_f.webp": "j5bEAi/b7XJrfE/D5j6+F2c3BOw7cj9Jl9Ye1Aitzfc=",
  "assets/cards/volpe.webp": "WKJMR+WWPqmQ4ed/uu7Ji5gfK7KfKsfisdQDBxMJPAY=",
  "assets/cards/volpe_f.webp": "7DbqngI5WvhUdRZyQ1aKM51mF/56fbGmW+eC8HBYzXo=",
  "assets/gloves.js": "DVSTRYNTSSiz402JeSJdQoiXcLhFoR90zQ1+G9yRQI4=",
  "assets/head_a.png": "uZ4cnnuu59gHV7PPAK2WSRXiR+jG7EqpQxKoPFiGzuA=",
  "assets/head_b.png": "e49dvuyzBT/SyBDSJVqZxHH8EpBAT9HcMtjDC02mmjM=",
  "assets/icon.png": "b5/LgVt3FxytW7dfK64Voabh80ELSG6osHZKCTAq6Q8=",
  "assets/shorts.js": "DNOdsWdjlTbHVllt4HhFIFTlhBndMnvaiPZr+71gLM0=",
  "css/style.css": "8SopNrgV6FQ/Swf8AZ2P4UwrW6Nqx80zrxFyXyZLVmo=",
  "fonts/LICENSE-anton.txt": "kme6ypK3p86dtt2ebMMsn+Pd8ayW5CHV+HxXRrkInWo=",
  "fonts/LICENSE-barlow-condensed.txt": "BG7ifYvdxrbuCO7lPJbb8+wfbfVhZE4BhQfdj/yxHTE=",
  "fonts/LICENSE-bowlby-one.txt": "ZCoGkgvuqcGMM85RisOxig9+s/CIJ5VatyaX0W1Nxys=",
  "fonts/LICENSE-ultra.txt": "U3qmSTUFe0i/VVArtWYiMKopFPyP0dWVWnhqO7IFaJQ=",
  "fonts/anton.woff2": "0PoH/2PdYMvA4vWOKcgC3KKlrgJ2yZn1nGERq3u67Ds=",
  "fonts/barlow-500.woff2": "Rg8UHsj2yaFRa/0r2f5xZWJG16nQSglV+vUxWNiXDEw=",
  "fonts/barlow-700.woff2": "N4elpBkXFjDmiQz6R8TaBnR00AXND/jcEewJD9w+4rg=",
  "fonts/bowlby-one.woff2": "4vPISybfhRLSzaSpWV4njmez78hsWGawqJrEWhZiXjU=",
  "fonts/ultra.woff2": "u4OgJoa+d41w0dSBy53it8M90Ut0y42bzulKiBiN6gI=",
  "index.html": "/lJyMQdZjVsV3/hdASOlwNLwLGhuoN+ILWZsW80c76s=",
  "manifest.json": "9SfjyQQ3ALlo7LPzrI+Lph8iqmb5JYElosdV5kgg5yU=",
  "src/anim.js": "l3+ZmUkGXtmHNShqeLxRWn/XdIZZShzXvDB1wgajqCA=",
  "src/arena.js": "c2KCgxV/H/sJvjjdjb4sOJk6VFehU2ZtxROdPDDkKn0=",
  "src/audio.js": "ck21e2ImADwuqmZtjp0JVbc4H4ZEHrPRMIZZQmKas5c=",
  "src/bout.js": "4M2xQ2ZGghD6Mp6uhZP4AgUaCkKugD28GS2ubXu0Wx0=",
  "src/career.js": "lhEqO6XqgUTuzTI2dngduoF62ta7wggWBu7XLAfZovI=",
  "src/cloud.js": "JPcPB/K9Wtj1Tg65vIv8Jhtlo1ecMon6l9I7ejPba6Q=",
  "src/crowd.js": "f0J5/NSsuzMNxpqCrob1pKDDU9gXUOpCBD2z03Q0SWs=",
  "src/drills.js": "esszHCrjAZk72ezdQrb8jfR1K74lUdqgl9xZ9nkzVag=",
  "src/fighter.js": "l5ZwbSqHnYPUuNiFV5t5ahSGbVIPuNXzhHytVZhG5WU=",
  "src/fx.js": "Uljl/A9ft69hbK8oPzoEl7+g5OOyo2KC4CR9rFH5INQ=",
  "src/gear.js": "+/GX6V5WzjFaFbbPuPZqFRQozm5w6RD8c84cl2fpFlA=",
  "src/gym.js": "Ahwbf4W+YdBsM8UJ3JYH4gPI3iyGYnrG8TiFtdKpzKI=",
  "src/home.js": "ph8eKAx0NEOJXuJluou/wDNfVaGKa5/GxtGv/p0pA/8=",
  "src/hud.js": "iV9gu8hEAoDE5DufiGN3F+Hnb2tc3J3PM6jecaxofow=",
  "src/icons.js": "WiPeKdecRPgaOyk59S+1Pp7KK1Jv2UNJuWFTuD1zIBE=",
  "src/input.js": "zDMCdNVDRUYI4UC4g0vpM37HTbphqHM71Okxm00LJLE=",
  "src/kit.js": "bHfQ4IqPSKbj13bve9SyTY/A+RHLH0IWZFKvQAoK1P0=",
  "src/looks.js": "xCCZcZRYdrrZ6DfdgWRQanwl5Y3GUSW/KGjEQCE6qS0=",
  "src/main.js": "J/PaF616Dl62UVVT23NDSJQTLHpvC0sqBjgfmEdvBfI=",
  "src/mesh.js": "NbwRXI/cbhaiGEeBgTkJSE+XZtlAOoy+oOHGq15F3jk=",
  "src/poses.js": "tHQ193sztSLevQbgl1O6U2DErfUJqiF0Etvh1Guv2oQ=",
  "src/ragdoll.js": "gG+a8m2kBcuCqd0Cu1xDEzFaMJHsUrE16OddxGULlPI=",
  "src/rig.js": "NQXHM4dTflc/LIYKdzq4B16wjzxZ4OIplzwZj6GmsJA=",
  "src/roster.js": "7FtE4iQS0HP1aVwt99FtRUBl6PiNDtSy3BogFsfEEdc=",
  "src/sim.js": "AfQbHjBiBZEZEodRuJ8Lsx63CNBD9TVeq3qfocJtrz4=",
  "src/skin.js": "1xU3lY0I8dzKoJkrS7GfYrDtfY3jtLbh67Wmi7HujU4=",
  "src/stage.js": "pfFOl9DAOsgqfpfO0euRH3Clde4ki6N6tgbHCaP6U2k=",
  "src/text.js": "2eZzG7ClUKjRvIp7HHvO+NPsWPDzScl5O46SaAfX9gs=",
  "src/ui.js": "jPBTfZrD/fGn9vsAw1o/rLpyektBwb0HsMtnEr1xmEg=",
  "vendor/three-LICENSE.txt": "izeOvmDi/lABWMsKxxy16LfZKVPCq8xjoOuQSZZTtbw=",
  "vendor/three.core.js": "YT43D3Zjj974OSZkK/JW3JYVaEki3hzh9jqFg+XXhXg=",
  "vendor/three.module.js": "EE9WFFiZciCUVWSQ14eq4GF8wvwzgvMd8C1yTqGu40E=",
};

const STORE = 'ultimo-gong', HOME = new URL('./', location).pathname;

/** Every file is kept under its fingerprint: a new version downloads only what changed, and a download that broke off goes on from there. */
const key = (file) => new URL(`${HOME}${file}?${encodeURIComponent(FILES[file])}`, location).href;

/** The fingerprint is checked on arrival: files of two versions never end up in the same copy. */
async function keep(store, file) {
  if (await store.match(key(file))) return;
  let r = await fetch(new Request(file, { cache: 'no-cache', integrity: `sha256-${FILES[file]}` }));
  if (!r.ok) throw new Error(`${file}: ${r.status}`);
  if (r.redirected) r = new Response(r.body, r); // browsers refuse to open a page with an answer that was redirected
  await store.put(key(file), r);
}

async function tell(k) { for (const page of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) page.postMessage({ k }); }

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const store = await caches.open(STORE), all = Object.keys(FILES), todo = all.slice(); let got = 0;
  const hand = async () => { for (let f = todo.shift(); f; f = todo.shift()) { await keep(store, f); tell(++got / all.length); } };
  await Promise.all(Array.from({ length: 6 }, hand));
})()));

// A new version waits until home.js says so, or until the game is closed: never in the middle of a fight.
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const store = await caches.open(STORE), mine = new Set(Object.keys(FILES).map(key));
  for (const old of await store.keys()) if (!mine.has(old.url)) await store.delete(old);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), file = url.pathname.slice(HOME.length) || 'index.html';
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(HOME) || typeof FILES[file] !== 'string') return;
  e.respondWith((async () => {
    const store = await caches.open(STORE), kept = await store.match(key(file)); if (kept) return kept;
    await keep(store, file); return store.match(key(file)); // the browser threw this one away
  })().catch(() => fetch(e.request)));
});
