// Keeps a complete copy of the game on the device, so that it opens without a network. src/home.js looks after it.
// The list is written by tools/make_sw.mjs: run it after every change in this folder, or players keep the old files.
const FILES = {
  "assets/body.png": "OSn9byhFi1C/zOQHW8rfbX0EYbG1hFNsJabSupqBIlI=",
  "assets/boots.js": "vhYfQactCOf8jiAwNySuRGuV80T6UJRZL2cdSoGQ7sU=",
  "assets/boxers.js": "KayyIotT2RhB4TTcWmKIMkLdrMIjVymo8fDS4zoiRAE=",
  "assets/cards/ada.webp": "Mo1ScmpCoLmsNpzTEKt3//xLHJiYGmXjUXpQEE7RNzs=",
  "assets/cards/ada_f.webp": "3rb7tYcZElX3uOmvAM+Y73dCamCgt9nKIRbKvS2y4hk=",
  "assets/cards/bullone.webp": "Lfm0iVoNf5Gkb6q7CFCiN67+MtJN/MVtFa331CvVu1E=",
  "assets/cards/bullone_f.webp": "Vz98qG1vqJDxSgvosUKMIii2BO/vld7iXoKpE8fsNLY=",
  "assets/cards/cemento.webp": "guRIeD8pPXTN3SJiCtejSUBTu4T4KYT39Ht9aft0Z7I=",
  "assets/cards/cemento_f.webp": "9W2U8/gqJSR0KqIy/6vNotm+Tf0xri7jMnUWNr0tmgs=",
  "assets/cards/fulmine.webp": "UYCukQIj1ICi26UhAR4FdY8uEv+3BaJyVOjsj+Nlg74=",
  "assets/cards/fulmine_f.webp": "hjhnx00J4us0bPRHHfhmYM5jBp6SLte5ZF3p+BrNah0=",
  "assets/cards/gru.webp": "biwr6DAQe/X4doAuJ12a4SEOIQEPL96rheX7/oLe5TQ=",
  "assets/cards/gru_f.webp": "j1TgNfFz7wD0f4Cpv+JDNvBcbel7Sb49zF+gteRIiA8=",
  "assets/cards/metronomo.webp": "5EhklEhQ6O92tu/Ip70RDBwNLhutFZ+z/ElQLsCSNhg=",
  "assets/cards/metronomo_f.webp": "CZvVrhDgUUyllhbp3OKnQr34kmlvFOHvuSDHzvIFarE=",
  "assets/cards/p_kenji.webp": "UhXawlf5JZpe57jWZRzeQnPXOE4nh9Hfoj9SGs6u6+8=",
  "assets/cards/p_kenji_f.webp": "mRt6OkEjGy2kfMZG8B3c4Sg3ctsNJFUx7MVNQLTyK9g=",
  "assets/cards/p_malik.webp": "ZAwKQ3zkPufoCJ3YRRPhBjErf/KyYtylDbQC+SQYThc=",
  "assets/cards/p_malik_f.webp": "7GHzl2f8P9H/EHVJ1l43Wk0lLNx+c+UE6lwaKH5Mysc=",
  "assets/cards/p_nino.webp": "/owmetHHitYThJLgERbTY40uu89sTWqsY4rOk+GaaT4=",
  "assets/cards/p_nino_f.webp": "MoApYALDLklpt2eo2U5SYI6kAs2MTwBKF06wLynJjhk=",
  "assets/cards/p_rocco.webp": "Mg3CUxW1ggNmYDL3CcSmapG7so69dgKD2UzbU4DGk68=",
  "assets/cards/p_rocco_f.webp": "44oxMRCgNzvXa8Tff8XMquikwxBJDKQfdUQmmwfGnzw=",
  "assets/cards/santoro.webp": "TjJwa63YXko4xiUzKwt7z6ncjHp/F+eQ+4mnzeMnAU8=",
  "assets/cards/santoro_f.webp": "xXL7EKkOiEMcilaqyQET5tJKX356L8rQgCDt5jmeVw4=",
  "assets/cards/specchio.webp": "CrjkjPvjumk81u8idO/Cy6vtbdCNFyp/g9y6P3RZRKU=",
  "assets/cards/specchio_f.webp": "RICL2e0saQBz9Ld5LDZ5wNENkh5c02WsZT1KB0zZtZ8=",
  "assets/cards/tamburo.webp": "/UOKVUwx2mSMTHIPJLyy4l2CCkj3jxytbpR1L6MQQVo=",
  "assets/cards/tamburo_f.webp": "4O68kuvWh6TPPLioctOFx2qAFIml3E4eFhtZowGtLJQ=",
  "assets/cards/volpe.webp": "kE0Ge8jO899TuAmU1Ywr7AEfaONfBaEBXbjeQnDT/xo=",
  "assets/cards/volpe_f.webp": "Doq55taPEsgakJby5aeFE/H3tGSq9UBy0eZswi+25zQ=",
  "assets/face_d.webp": "cWliy+eWwKcJu2patpCSWQznzJhtAzjDLNbSR8WtaMU=",
  "assets/face_l.webp": "8DW62n6jD7vahvMsXzemwuCymsrHuTeMGetGPEDdo8U=",
  "assets/gloves.js": "DVSTRYNTSSiz402JeSJdQoiXcLhFoR90zQ1+G9yRQI4=",
  "assets/head_a.png": "uZ4cnnuu59gHV7PPAK2WSRXiR+jG7EqpQxKoPFiGzuA=",
  "assets/head_b.png": "e49dvuyzBT/SyBDSJVqZxHH8EpBAT9HcMtjDC02mmjM=",
  "assets/head_c.png": "KyjLSk5bwtn0ppvmG7E1VQ34o7hYa+Ts6oUUx41oIJs=",
  "assets/icon.png": "b5/LgVt3FxytW7dfK64Voabh80ELSG6osHZKCTAq6Q8=",
  "assets/relief.webp": "1dmM0lSrJQJAc2p/1+o9FNtA/RWWgelHdHTRRT8uoaE=",
  "assets/relief_h.png": "2lh4zVcwYwidF3oUsZv0oOJfF/Xyf+7B0utCzPedmCI=",
  "assets/shorts.js": "2ZbRuAnwh6QTTlLFnInWtSF5vK/GNctKs8pjRsT3OUY=",
  "assets/skin_d.webp": "2zv1hprq/Vs0ei9+WUqhk/qC262uySWkdQEiYdvQISs=",
  "assets/skin_l.webp": "pkeJjzQbcOgJjMzMxL+rHUFaQEZNY9Er7fEx0wY/lNw=",
  "css/style.css": "n+lU/1YjumcnkUg48ENFLNbrZa41QiE28pEvclcW7j8=",
  "fonts/LICENSE-anton.txt": "kme6ypK3p86dtt2ebMMsn+Pd8ayW5CHV+HxXRrkInWo=",
  "fonts/LICENSE-barlow-condensed.txt": "BG7ifYvdxrbuCO7lPJbb8+wfbfVhZE4BhQfdj/yxHTE=",
  "fonts/LICENSE-bowlby-one.txt": "ZCoGkgvuqcGMM85RisOxig9+s/CIJ5VatyaX0W1Nxys=",
  "fonts/LICENSE-ultra.txt": "U3qmSTUFe0i/VVArtWYiMKopFPyP0dWVWnhqO7IFaJQ=",
  "fonts/anton.woff2": "0PoH/2PdYMvA4vWOKcgC3KKlrgJ2yZn1nGERq3u67Ds=",
  "fonts/barlow-500.woff2": "Rg8UHsj2yaFRa/0r2f5xZWJG16nQSglV+vUxWNiXDEw=",
  "fonts/barlow-700.woff2": "N4elpBkXFjDmiQz6R8TaBnR00AXND/jcEewJD9w+4rg=",
  "fonts/bowlby-one.woff2": "4vPISybfhRLSzaSpWV4njmez78hsWGawqJrEWhZiXjU=",
  "fonts/ultra.woff2": "u4OgJoa+d41w0dSBy53it8M90Ut0y42bzulKiBiN6gI=",
  "index.html": "VMf1nLpve20IF5tZb7LGFt4cgg6DykMKsdKBCh1+++o=",
  "manifest.json": "zS/7Aw3PHZSfzcBDVVBH8UrB32xHvFxU0+HR5JQ9K3o=",
  "src/anim.js": "Kna+eBpTDKX7gOUbqZcwwEk8/d0wDv+BFB9ojQGkvRo=",
  "src/arena.js": "uTwywBciyvNnPUbL8+CwqwLlegmvCBba9yoRNZ07AmI=",
  "src/audio.js": "Vn4OW1G4HFSeotO2jhfceu96IJcC2NHmwiuaSVshp+s=",
  "src/bout.js": "V6v7gbQdK8wDUVob7xUFNysQKtPDs5/1JUKarVmJZyY=",
  "src/brain.js": "vJW4QDhNO84Rj+jbD203y4GpZSp7LRpzru9vW2mpWfI=",
  "src/camera.js": "b8ruSnpwM8F7Ay6/wrTMqvzh6PnuwlW0VYC6NYvFb48=",
  "src/career.js": "HWackrhCdhut1EAy59Wr+ZpieovqjWvh1s9CreXmzgU=",
  "src/cloud.js": "JPcPB/K9Wtj1Tg65vIv8Jhtlo1ecMon6l9I7ejPba6Q=",
  "src/crowd.js": "w6U97BsDn8l5hJys2srcbEUwH32eHCZWj1rN00BvAfc=",
  "src/drills.js": "lc648EPLod7K4u5bYrHjPrXnMqdA5rENtogXWB0MH44=",
  "src/feet.js": "tVWOwmL+8FNy1KIv/MD82v3ga1FLCXdeQWgaAeI+Tdk=",
  "src/fighter.js": "DhBYJd+dREgKHePqbDx+jkS18hwiIoXu7luZexEq+2I=",
  "src/floor.js": "WEeIVDsi4fJ26E7a152vCgEDBB21H84R3xp5hTytAdI=",
  "src/fx.js": "kf/eg1Kvt0rkABfKVNnSkOW/A3SyMt5JkguKV19WRT4=",
  "src/games.js": "aLRSP8L8K3hC3YdIw7BTz/YLRI+xVwybnBwY5aFFk2g=",
  "src/gear.js": "tSz9/KMwhxK+XmsP0D2f0pyn2X3tvZSneAJKOWXKDgQ=",
  "src/ground.js": "YB9kftsKr9Dj6Pi4jqopS1himIvjhZ6QbCKQWGrVGcg=",
  "src/gym.js": "7qQP+/vDxXTsHHrtE1GbyCxZvaP+Zg/dSXhEbIFzq3o=",
  "src/home.js": "ph8eKAx0NEOJXuJluou/wDNfVaGKa5/GxtGv/p0pA/8=",
  "src/hud.js": "wfHw4eOi9mwkzdOzKMKmCrf5LFAoWE6lJgPixRqfNMo=",
  "src/icons.js": "t6z2RUdBzkvHzspTR2J3i595RL+fv59glpUyl403bHw=",
  "src/input.js": "Q4vT4zrPq6F3W7kWkLVX37HamXACv6cVwU0HCY/v8JU=",
  "src/kit.js": "kPa2ymXU5ir8OmeMhaUrwy6nxFRx6pIIH+o98Py+69k=",
  "src/looks.js": "uOSZFv5fV8FWR84cb69AgUvOo1RD07xWEvf9L1YlexE=",
  "src/main.js": "XWMNpXJkf23gxHZHjg8h57eI0fHximEvGWj0b1M8+DY=",
  "src/mesh.js": "KeBxNnPO9DLOKIdtp8R53AW73AB7oIE+DPpI8LGlnQs=",
  "src/moves.js": "fgJSlIYqkT7jLg81ZPHolyj7WGBMPqMcka1pibuyEdc=",
  "src/pair.js": "cZ89E7StU7uux1+pC2InQXkkf5WADz/QJI300syQz7A=",
  "src/poses.js": "a9BYenDNBvc3uFGdECKV6b07iWtxG8aPJN7mQmVcj8I=",
  "src/props.js": "ZD18XDmW6d4FtcTCfiLEELS3PdmijSJy4NiVIRy98nM=",
  "src/ragdoll.js": "k30+3u1p0SsMiR8cRp1If+iaDG9UyaWwwERUyAnprXc=",
  "src/relief.js": "OydhwxWP0Z41NYXW+QAF/quBfJtqyAmRtIxzm4/OwSE=",
  "src/rig.js": "aPTnrG7vNYdvnAi6ipdPOM6DQ4pvhlQ9EAv//rj51PU=",
  "src/roster.js": "ppgzniqsnI77J/HWShdDD0HA8j4eZPxcqaJEXUKjNXM=",
  "src/sim.js": "EzX/mppBrvPRG2hZ2huo76qqxDrazxOJ1j0QRvwGIaM=",
  "src/skin.js": "zBoiOdlfADFPWjpl7GYBysrqjHKea99GkwU9CDtKARU=",
  "src/spar.js": "ktPMfDnhScAoVqjFG7xuRqdzWEuTNGo1RYI5aeMPvUg=",
  "src/stage.js": "6JaymqRFM/doDaPw4bhwdIC9rpfG7v/2LICf6Y3hhpM=",
  "src/text.js": "alSrSrtP41/Ggof9gemrLe2jZNjI7RZ/Phw+CY/fXDA=",
  "src/thumbs.js": "jSssWpafq7jdVPIj7fqAzsl3UiYi841QkD7aZ4NlVMI=",
  "src/ui.js": "28HRBXCeYl/s/IDyfzQP5cW+UFoxCut6C00+nO0zGGQ=",
  "src/venue.js": "pGvGgSZAljcXeauJ0FXnqTsMhVy9zCERsW9P0+H4rlE=",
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
