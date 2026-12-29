// What in the game was made by others, for the page «Crediti e licenze» (ui.js). CREDITS.md says where each thing is used and which copy was taken; tests/licences.test.mjs keeps the page, the files, CREDITS.md and the build files of the apps together.

/** name, and the version that is here. text: its licence as it came with it, one of the files of the game, so that it can be read without the network too. What is CC0 asks for none. What each one is for: T.licences.what. */
export const OTHERS = [
  { id: 'three', name: 'three.js r187', lic: 'MIT', text: 'vendor/three-LICENSE.txt' },
  { id: 'human', name: 'MakeHuman', lic: 'CC0 1.0' },
  { id: 'earth', name: 'Natural Earth, world-atlas 2.0.2', lic: 'ISC', text: 'assets/LICENSE-world-atlas.txt' },
  { id: 'anton', name: 'Anton', lic: 'SIL Open Font License 1.1', text: 'fonts/LICENSE-anton.txt' },
  { id: 'barlow', name: 'Barlow Condensed', lic: 'SIL Open Font License 1.1', text: 'fonts/LICENSE-barlow-condensed.txt' },
  { id: 'bowlby', name: 'Oath Block', lic: 'SIL Open Font License 1.1', text: 'fonts/LICENSE-bowlby-one.txt' }, // Bowlby One, whose licence keeps that name for the original: tools/rename_font.py
  { id: 'ultra', name: 'Ultra', lic: 'Apache License 2.0', text: 'fonts/LICENSE-ultra.txt' },
];
/** What each app carries besides, one group for each licence. The packages are not in this repository: it is the machines of GitHub that read what each of them says of itself, and tools/app_licences.mjs writes it here, never a hand.
 *  An app that they have not read yet has one group only: lic '', with the names and the versions that its build files ask for. Then: lic, with 'not said' for those that say none; at: its address, where that is all it gives; text: its words, where it asks for them to go along with the library, because the build for Android takes them out of the app;
 *  and last, without a licence and without names, the words that the authors have left inside. CREDITS.md says what has to be done before anything is published. */
export const INSIDE = {
  android: [
    { lic: '', libs: [
      'androidx.activity:activity-ktx 1.13.1', 'androidx.core:core-ktx 1.19.1', 'androidx.fragment:fragment 1.9.2', 'androidx.webkit:webkit 1.18.0', 'com.android.billingclient:billing 9.2.1', 'com.google.android.gms:play-services-auth-blockstore 16.4.0',
      'com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk 1.7.0', 'com.google.android.play:review 2.0.2', 'com.google.android.ump:user-messaging-platform 4.0.0', 'com.google.firebase:firebase-analytics (firebase-bom 35.3.0)',
    ] },
  ],
  ios: [
    { lic: '', libs: ['firebase-ios-sdk 13.3.0', 'swift-package-manager-google-mobile-ads 13.13.0'] }, // these versions or later ones, up to the next major one
  ],
};
const LINE = `\n${'-'.repeat(60)}\n\n`, begins = (t, libs) => libs.some((l) => t.startsWith(`${l} (`)), own = (h) => !h.includes('#') || h.toLowerCase().endsWith(`#${h.split(' ')[0].split(':').pop().toLowerCase()})`);
/** Of the file with the words of all the libraries (notes in tools/app_licences.mjs), only those of these libs: one that is short would stay under a hundred pages of another. Above each text only their names, and first of all what is theirs: what they have inside from somebody else comes after. all: the names that can begin a part, because an author too can draw such a line. If there is nothing of theirs, the whole file. */
export const wordsOf = (t, libs, all) => { const parts = []; for (const p of t.split(LINE)) if (parts.length && !begins(p, all)) parts[parts.length - 1] += LINE + p; else parts.push(p); return parts.map((p) => { const i = p.indexOf('\n\n'), who = p.slice(0, i).split('\n').filter((h) => begins(h, libs)); return { who, mine: who.some(own), t: who.join('\n') + p.slice(i) }; }).filter((p) => p.who.length).sort((a, b) => b.mine - a.mine).map((p) => p.t).join(LINE) || t; };
/** A text cut for the screen, each time at the end of a line: in the app for Android the words of all the libraries are millions of letters, and a phone has to draw only those that it shows (pages.css). */
export const pieces = (t) => t.match(/[^]{1,20000}(?:\n|$)|[^]{1,20000}/gu) || [''];
