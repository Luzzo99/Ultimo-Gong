// Keeps a complete copy of the game on the device, so that it opens without a network. src/home.js looks after it.
// The list is written by tools/make_sw.mjs: run it after every change in this folder, or players keep the old files.
const FILES = {
  "assets/body.png": "OSn9byhFi1C/zOQHW8rfbX0EYbG1hFNsJabSupqBIlI=",
  "assets/boots.js": "1BgvxzWaBY04AoeaJSRiIjOon5qrCRV3pfQw74lLgOE=",
  "assets/boxers.js": "Eg0J3IJC5X47MA5Dz6tWcR1an7j9fvQPJGXbE/bg9dg=",
  "assets/cards/ada.webp": "Mo1ScmpCoLmsNpzTEKt3//xLHJiYGmXjUXpQEE7RNzs=",
  "assets/cards/ada_f.webp": "3rb7tYcZElX3uOmvAM+Y73dCamCgt9nKIRbKvS2y4hk=",
  "assets/cards/bolero.webp": "lTQtGBhRyTc808zvyEF4Lu4b7ftyk6bN9XyWZGg9wxg=",
  "assets/cards/bolero_f.webp": "cdN5EM6cs9xayn0MQYpLgTQz7JT21I4muq8kaQCreKU=",
  "assets/cards/bullone.webp": "Lfm0iVoNf5Gkb6q7CFCiN67+MtJN/MVtFa331CvVu1E=",
  "assets/cards/bullone_f.webp": "Vz98qG1vqJDxSgvosUKMIii2BO/vld7iXoKpE8fsNLY=",
  "assets/cards/catena.webp": "ARh9iqmYeHjUkOIhP3JPXcr1Mdz2VlU+lzcgBVNnxoI=",
  "assets/cards/catena_f.webp": "xgmoYumnXN+ZWU0XMBJ+wiKReIA4YSRLvO+uQcjxKXA=",
  "assets/cards/cemento.webp": "guRIeD8pPXTN3SJiCtejSUBTu4T4KYT39Ht9aft0Z7I=",
  "assets/cards/cemento_f.webp": "9W2U8/gqJSR0KqIy/6vNotm+Tf0xri7jMnUWNr0tmgs=",
  "assets/cards/eclissi.webp": "goVGh2v8fk7xs0KL2qS3B2g6ML/ahX0yIo+cMwUMo/c=",
  "assets/cards/eclissi_f.webp": "lhyjG0o246gQwrlvydUb9kyKzqRSHCGWKkg2QG2rlZE=",
  "assets/cards/falco.webp": "wOCk79WZ0sfelIShhkCgw+vSvF6A7HVDvo9BsM5wpM8=",
  "assets/cards/falco_f.webp": "pE23LkNAWQ8SnoaUr8GY0EmW24TeUANxvuABZ2dzdvc=",
  "assets/cards/fegato.webp": "7ax4C3Zawub1yrTN1WwNfLiv4oI4ITMivFTkTMCA7U0=",
  "assets/cards/fegato_f.webp": "pXfXVfbumupyN9KtoFbaeNX9fRZgXqf2wFPyXkctxoA=",
  "assets/cards/fulmine.webp": "UYCukQIj1ICi26UhAR4FdY8uEv+3BaJyVOjsj+Nlg74=",
  "assets/cards/fulmine_f.webp": "hjhnx00J4us0bPRHHfhmYM5jBp6SLte5ZF3p+BrNah0=",
  "assets/cards/grattacielo.webp": "8SDoT7vBQHUu6LPGCOn0cU0+JEZJq2uAy7jmeKhsAlE=",
  "assets/cards/grattacielo_f.webp": "hxRHLSYjzS3ww2w0KOCa3WBBKuXg2J5JpjrI5BA1g44=",
  "assets/cards/gru.webp": "biwr6DAQe/X4doAuJ12a4SEOIQEPL96rheX7/oLe5TQ=",
  "assets/cards/gru_f.webp": "j1TgNfFz7wD0f4Cpv+JDNvBcbel7Sb49zF+gteRIiA8=",
  "assets/cards/metronomo.webp": "5EhklEhQ6O92tu/Ip70RDBwNLhutFZ+z/ElQLsCSNhg=",
  "assets/cards/metronomo_f.webp": "CZvVrhDgUUyllhbp3OKnQr34kmlvFOHvuSDHzvIFarE=",
  "assets/cards/miraggio.webp": "ppc/qJ3NhW2x/6uTx2ujc/+5dTFP7qmBZvtyMp7M19Y=",
  "assets/cards/miraggio_f.webp": "BVK1yxLus5Y1KF3LmbZOjpVJYZKmtb9gpKVUj+XhIbw=",
  "assets/cards/mistral.webp": "nhxz7qb7Y+Sn3nI6PalPlxwy7/JQQxLWeFu9FcuSr9w=",
  "assets/cards/mistral_f.webp": "fEf6k+vAMCuxOJ9VAWzJ5gbX6KIi4+5WxBAlmNvE4U0=",
  "assets/cards/nessuno.webp": "zkkB1RsD900F5r2x0uvpJccB2uqpmmu5T2xfYrWb//0=",
  "assets/cards/nessuno_f.webp": "pGrksrFwTK1WPmmcmei4TSdm7C73fz12/y9tllUqGIw=",
  "assets/cards/notaio.webp": "S/ox0zRNvYNNMKfUPzx4eY6PmqTPiq2y263/BQ52amU=",
  "assets/cards/notaio_f.webp": "DHxerC8CR1iRajaJXh8HFGblIEOsqLOCOibdpau+Iv4=",
  "assets/cards/origami.webp": "ZxDKfck044RpxA9sg72nx+/4tdV2pF1wXszd7N84mYw=",
  "assets/cards/origami_f.webp": "iYWKijw5jyXu7BpiIQbCF57gAFbiBnBrg3/5OQSmVTs=",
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
  "assets/cards/vespa.webp": "KHqtOvaGjlooaGijg4ZjQe3v9IRNEY2JlmtQswVkGzo=",
  "assets/cards/vespa_f.webp": "Khtp02TQEydz38tSzGhJix3nnfE101BdgrnEaKlBTho=",
  "assets/cards/volpe.webp": "kE0Ge8jO899TuAmU1Ywr7AEfaONfBaEBXbjeQnDT/xo=",
  "assets/cards/volpe_f.webp": "Doq55taPEsgakJby5aeFE/H3tGSq9UBy0eZswi+25zQ=",
  "assets/cards/vulcano.webp": "exLOXshcbZDL3eSBOHo0yHdBnyvQ5nSvpzFvB9hbv9s=",
  "assets/cards/vulcano_f.webp": "oD0i4Hn5Zfu5kGbyhVbL93ZBXf3vlFDmRCwKVRs+xSQ=",
  "assets/face_d.webp": "cWliy+eWwKcJu2patpCSWQznzJhtAzjDLNbSR8WtaMU=",
  "assets/face_l.webp": "8DW62n6jD7vahvMsXzemwuCymsrHuTeMGetGPEDdo8U=",
  "assets/gloves.js": "DVSTRYNTSSiz402JeSJdQoiXcLhFoR90zQ1+G9yRQI4=",
  "assets/head_a.png": "uZ4cnnuu59gHV7PPAK2WSRXiR+jG7EqpQxKoPFiGzuA=",
  "assets/head_b.png": "e49dvuyzBT/SyBDSJVqZxHH8EpBAT9HcMtjDC02mmjM=",
  "assets/head_c.png": "KyjLSk5bwtn0ppvmG7E1VQ34o7hYa+Ts6oUUx41oIJs=",
  "assets/icon.png": "b5/LgVt3FxytW7dfK64Voabh80ELSG6osHZKCTAq6Q8=",
  "assets/relief.webp": "1dmM0lSrJQJAc2p/1+o9FNtA/RWWgelHdHTRRT8uoaE=",
  "assets/relief_h.png": "2lh4zVcwYwidF3oUsZv0oOJfF/Xyf+7B0utCzPedmCI=",
  "assets/shorts.js": "1+ExVc5WccIrE6HFrt9k9ye9jyi/hI9kz3jDNxOGat4=",
  "assets/skin_d.webp": "2zv1hprq/Vs0ei9+WUqhk/qC262uySWkdQEiYdvQISs=",
  "assets/skin_l.webp": "pkeJjzQbcOgJjMzMxL+rHUFaQEZNY9Er7fEx0wY/lNw=",
  "assets/world.js": "+BawvI7IKveY0WDXfEKn+EkT97M5b6SEZbDfQvjRIx8=",
  "css/style.css": "nVKsdUs0bO++GPHErUak9rK+YiHLWCNHMe+YTrcuHh4=",
  "fonts/LICENSE-anton.txt": "kme6ypK3p86dtt2ebMMsn+Pd8ayW5CHV+HxXRrkInWo=",
  "fonts/LICENSE-barlow-condensed.txt": "BG7ifYvdxrbuCO7lPJbb8+wfbfVhZE4BhQfdj/yxHTE=",
  "fonts/LICENSE-bowlby-one.txt": "ZCoGkgvuqcGMM85RisOxig9+s/CIJ5VatyaX0W1Nxys=",
  "fonts/LICENSE-ultra.txt": "U3qmSTUFe0i/VVArtWYiMKopFPyP0dWVWnhqO7IFaJQ=",
  "fonts/anton.woff2": "0PoH/2PdYMvA4vWOKcgC3KKlrgJ2yZn1nGERq3u67Ds=",
  "fonts/barlow-500.woff2": "Rg8UHsj2yaFRa/0r2f5xZWJG16nQSglV+vUxWNiXDEw=",
  "fonts/barlow-700.woff2": "N4elpBkXFjDmiQz6R8TaBnR00AXND/jcEewJD9w+4rg=",
  "fonts/bowlby-one.woff2": "4vPISybfhRLSzaSpWV4njmez78hsWGawqJrEWhZiXjU=",
  "fonts/ultra.woff2": "u4OgJoa+d41w0dSBy53it8M90Ut0y42bzulKiBiN6gI=",
  "index.html": "a856arKXz6lq5x8VmHRV2XysGLVueO6gvux5jDoKP7k=",
  "manifest.json": "zS/7Aw3PHZSfzcBDVVBH8UrB32xHvFxU0+HR5JQ9K3o=",
  "src/anim.js": "1OdEgdiU+A8iDh7IMJwB8u+Loymke/lxtxMa6J27JmE=",
  "src/arena.js": "FU2rJIbv5UiOEnm5Vy66wTCI+AXE+z+LgXPoqVa63qg=",
  "src/atlas.js": "sX/fe2E2bkFGmI/V6zGdQtAXJq9/aQrttIN0jklfff8=",
  "src/atlasmath.js": "NuKHQ3bqwjtpzxB9msIS54A+8y+hP6A7ddJTJZ9sqr8=",
  "src/audio.js": "uGz1qh04QGH5H21kzeAllRUB8G40Zl5q2pxaOucsN+U=",
  "src/bout.js": "hk+ltLAM57gIh8sBN5bizQEKiemVlgWFCuibbRojgzM=",
  "src/brain.js": "vJW4QDhNO84Rj+jbD203y4GpZSp7LRpzru9vW2mpWfI=",
  "src/camera.js": "ZAcLq5BKNWFMYBuJ+iVyv/HI59Kq7yDLa/+20XpGAVI=",
  "src/career.js": "BAvZ1Gr0Fr+pG8k9dv/6v2q3QeKAcqShl36Osw90iuI=",
  "src/cloud.js": "JPcPB/K9Wtj1Tg65vIv8Jhtlo1ecMon6l9I7ejPba6Q=",
  "src/crowd.js": "w6U97BsDn8l5hJys2srcbEUwH32eHCZWj1rN00BvAfc=",
  "src/drills.js": "lc648EPLod7K4u5bYrHjPrXnMqdA5rENtogXWB0MH44=",
  "src/feet.js": "BaOKBn7q1IeW/3YgT5bJySlQ0U/XrG7Busw2OWVw+NU=",
  "src/fighter.js": "OU6iznvVQRM76UTuwECVx9uNIltmvalG27SAY3uP+38=",
  "src/floor.js": "5E1su32MhepeOu3gwTK9DsaunS2nMi0j0OAJo4IqVso=",
  "src/fx.js": "UMVz/8dvljdxjPa5CFnSR1cdYNT21YkecvH2mBKWg1U=",
  "src/games.js": "aLRSP8L8K3hC3YdIw7BTz/YLRI+xVwybnBwY5aFFk2g=",
  "src/gear.js": "fbroQpARFPmyO28ys6rjmunEPjuLYkF7cH6sIwDXqM0=",
  "src/globe.js": "EfvkhMEoA0Enz+BwYmNycOs3oUUaKhOrNKG9AuSeL+o=",
  "src/ground.js": "YB9kftsKr9Dj6Pi4jqopS1himIvjhZ6QbCKQWGrVGcg=",
  "src/gym.js": "joo3fVNY/+AwXsGiULjkbk8Y/KWNtgFUzSzfU/3Lw5k=",
  "src/halls.js": "2PHHUHpywrW0ipKAMvsoogWW05lNYzUxleyfnsaz38Y=",
  "src/home.js": "ph8eKAx0NEOJXuJluou/wDNfVaGKa5/GxtGv/p0pA/8=",
  "src/hud.js": "KVJk1AIfu47FFXWc8wiHIQURF+azXmuGsKAzCaIhe8k=",
  "src/icons.js": "QN3LZj3j/+FfzewS+b4rouEARjlfQBJoRozN7RhcgMA=",
  "src/input.js": "wxg/5rUNrK2lV+pR2vDJJ0nNjQuGcnS1HlfxVT4dqVE=",
  "src/kit.js": "kPa2ymXU5ir8OmeMhaUrwy6nxFRx6pIIH+o98Py+69k=",
  "src/looks.js": "JZ8hle7t9j9ABzL3604lsedHs7ivaCYekztE12bftPE=",
  "src/main.js": "7q6QmU1j/O9sP3aKJq5s1dkEwE4+QblId29Z1KrHaSE=",
  "src/mesh.js": "KeBxNnPO9DLOKIdtp8R53AW73AB7oIE+DPpI8LGlnQs=",
  "src/moves.js": "+29soGa3Z03c/iDSoYXCTqFWrhijNOwdWwmEFkF7kWs=",
  "src/pacer.js": "Jf0t+EKdGLXLIPJeLB0ClKuMRrK1eV94rZq6HflcayU=",
  "src/pads.js": "Lt6HYkUhyb9glvCFlZtNXbdX16g/CspSY/ihqtkwc7k=",
  "src/pair.js": "cZ89E7StU7uux1+pC2InQXkkf5WADz/QJI300syQz7A=",
  "src/poses.js": "9u2gOdbtNAam9mv0X9u4Md2T9gaJl3vvikPDUqkq9x4=",
  "src/props.js": "S4QBHgkzjtN2jR3aV2TJrJVPBfWOd5Y/8PN/fexOUgg=",
  "src/ragdoll.js": "k30+3u1p0SsMiR8cRp1If+iaDG9UyaWwwERUyAnprXc=",
  "src/relief.js": "OydhwxWP0Z41NYXW+QAF/quBfJtqyAmRtIxzm4/OwSE=",
  "src/rig.js": "x1Ci65eRaCgm6dzjsnOWwi4yBXQFwIdaDCx7a4ZvIBY=",
  "src/rivals.js": "hJGrOs8NjynYcZ215KYj3P8b2V9pwL9+sZiRKJWItBk=",
  "src/roster.js": "3ictvn+nAM4dFiszYtI7jgi1kd/gJP4vYfa98WvNjPI=",
  "src/scenery.js": "wJWa1/hG1CCnolLkXDx8EaR7hQjldwH9CP/aw88PI4k=",
  "src/shade.js": "rEFIb1Sv+DbNbxewpMPDPOn5Yk6kXGF/uPVFPGMXpGE=",
  "src/sim.js": "38HflMUeZiYEJXHLNpUgtjqDiQweAJRUwCkHe6oymsU=",
  "src/skin.js": "zBoiOdlfADFPWjpl7GYBysrqjHKea99GkwU9CDtKARU=",
  "src/spar.js": "bpbhhfNenwkpYqBo6r0qrCbd7hsmWtrfv64Yp9Y2EKg=",
  "src/stage.js": "rzGkL6vSZkWzeqjaREsnSF2kaH9r9wdgOsaVlqWfnmc=",
  "src/text.js": "cLOquVhHQYZlyI8xppeDQiq4d/3oooU2aXwE+efTpcI=",
  "src/thumbs.js": "TsYNOS6cQ/nRPkQvVZZLw1t0ToVVVGVvqBpXyaL7CoQ=",
  "src/ui.js": "Hij0vZJ7TyLdtZ+ZAC1Uhyc5zi3s5Fdxf1XFP58pnog=",
  "src/venue.js": "pMg/puLZTa89T6uDmVI4SZDMHoLsxioBe01lmdc4PiY=",
  "src/world.js": "mQf3M/eS5gwMQsglghNTAVxEdi/Fz+XwA7KkQtOsYvo=",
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
