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
/** What each app carries besides, with the names and the versions of its build files. Only their names: nobody has read their licences yet, the packages are not in this repository and the build for Android takes the texts out of the app. The page promises nothing more than that; CREDITS.md, first point, says what has to be done before anything is published. */
export const INSIDE = {
  android: [
    'androidx.activity:activity-ktx 1.13.1', 'androidx.core:core-ktx 1.19.1', 'androidx.fragment:fragment 1.9.2', 'androidx.webkit:webkit 1.18.0', 'com.android.billingclient:billing 9.2.1', 'com.google.android.gms:play-services-auth-blockstore 16.4.0',
    'com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk 1.7.0', 'com.google.android.play:review 2.0.2', 'com.google.android.ump:user-messaging-platform 4.0.0', 'com.google.firebase:firebase-analytics (firebase-bom 35.3.0)',
  ],
  ios: ['firebase-ios-sdk 13.3.0', 'swift-package-manager-google-mobile-ads 13.13.0'], // these versions or later ones, up to the next major one
};
