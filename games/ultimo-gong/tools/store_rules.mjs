// What Google Play asks of the texts and of the pictures of a page: one place for store_shots.mjs that makes them, ready.mjs that says what is missing, and tests/store.test.mjs.
// CHECK before uploading: these limits come from a search, Google's pages could not be opened from where this was written. Pictures: support.google.com/googleplay/android-developer/answer/9866151 (for the tablets too it seems to ask for 16:9 or 9:16, each side between 1080 and 7680 dots), texts: support.google.com/googleplay/android-developer/answer/9859152.

export const LANGS = ['it', 'en'];
/** Letters that each text may have. */
export const TEXTS = { title: 30, short: 80, full: 4000, notes: 500 };
const MB = 1048576, row = (dir, n) => Array.from({ length: n }, (_, i) => `${dir}/${i + 1}.png`);
/** files: under store/play/img; w, h: in dots; alpha: with transparency (32 bit) or without (24 bit); most: bytes; least: how many are needed. */
export const IMAGES = {
  icon: { files: ['icon-512.png'], w: 512, h: 512, alpha: true, most: MB, least: 1 },
  feature: { files: ['feature.png'], w: 1024, h: 500, alpha: false, most: 8 * MB, least: 1 },
  phone: { files: row('phone', 8), w: 1080, h: 1920, alpha: false, most: 8 * MB, least: 4 }, // two are enough to publish, four for a game to be proposed
  wide: { files: row('wide', 3), w: 1920, h: 1080, alpha: false, most: 8 * MB, least: 0 },
  tab7: { files: row('tab7', 4), w: 1080, h: 1920, alpha: false, most: 8 * MB, least: 0 },
  tab10: { files: row('tab10', 4), w: 1440, h: 2560, alpha: false, most: 8 * MB, least: 0 },
};

/** Beside the pictures: { file: the version of the game it was taken from }. store_shots.mjs writes it, ready.mjs compares it with the version of today. The icon is not in it: it is not a picture of the game. */
export const TAKEN = 'versione.json';
/** The version that a text of web/src/version.js names, '' if there is none. */
export const version = (t) => /VERSION = '([^']+)'/.exec(t || '')?.[1] || '';

/** What the first bytes of a PNG say of it: { w, h, type, bytes }, or null if it is not one. type: 2 colours, 6 colours and transparency. */
export function header(b) { return b?.length > 32 && b.readUInt32BE(0) === 0x89504e47 && b.toString('latin1', 12, 16) === 'IHDR' ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: b[24] === 8 ? b[25] : -1, bytes: b.length } : null; }
/** Why a picture cannot be uploaded, '' if it can. p: what header() says; R: one of IMAGES. */
export function off(p, R) {
  if (!p) return 'non è un PNG che si legge'; if (p.w !== R.w || p.h !== R.h) return `è ${p.w}x${p.h}, deve essere ${R.w}x${R.h}`;
  if (p.type !== (R.alpha ? 6 : 2)) return R.alpha ? 'deve essere a 32 bit, con la trasparenza' : 'deve essere a 24 bit, senza trasparenza'; return p.bytes > R.most ? `pesa ${p.bytes} byte, al massimo ${R.most}` : '';
}
