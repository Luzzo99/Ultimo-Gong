# Crediti e licenze

Codice, animazioni, musica, effetti sonori, attrezzatura, arene, manifesti, testi e personaggi sono originali di questo progetto e seguono la [licenza del repository](../../LICENSE). Di chi sono i diritti non è ancora scritto da nessuna parte: ultimo punto, in fondo. Persone e fatti sono inventati; Porto Cenere, palestre, arene e tornei anche. Le altre città sono vere.

Nel gioco le licenze si leggono in **Impostazioni > Crediti e licenze**, anche senza rete. `node --test tests/licences.test.mjs` controlla che quella pagina, i file e questo documento dicano le stesse cose.

## Materiale di altri autori, dentro il gioco

| Cosa | Dove | Licenza |
| --- | --- | --- |
| Corpo di base e forme del viso e del corpo di [MakeHuman](https://github.com/makehumancommunity/makehuman), rielaborati | `web/assets/boxers.js`, `boxers2.js`, `maker.js`, `hands.js`; maschere `head_a.png`, `head_b.png`, `head_c.png` | CC0 1.0. Lo scrive il programma stesso, nella versione 1.3.2: «The graphical assets bundled with MakeHuman have been released as CC0» (`makehuman/makehuman.py`) |
| Fotografie della pelle di MakeHuman (`skin_young_caucasian_male2`, `skin_young_african_male`), rielaborate. Pubblicate nel settembre 2020 da Data Collection AB, Joel Palmius e Jonas Hauquier; copia usata: pacchetto npm `ara3d-data` 1.4.0 | `web/assets/skin_l.webp`, `skin_d.webp`, `face_l.webp`, `face_d.webp`, `body.png` | CC0 1.0, scritto nel file `LICENSE.txt` di quel pacchetto |
| Coste e confini di [Natural Earth](https://www.naturalearthdata.com), semplificati e raggruppati per zona. Copia usata: pacchetto npm world-atlas 2.0.2 | `web/assets/world.js` | Pubblico dominio i contorni, ISC il pacchetto: testo in `web/assets/LICENSE-world-atlas.txt` |
| [three.js r187](https://threejs.org) | `web/vendor/` | MIT, testo in `web/vendor/three-LICENSE.txt` |
| Anton | `web/fonts/` | SIL Open Font License 1.1, testo in `LICENSE-anton.txt` |
| Barlow Condensed | `web/fonts/` | SIL Open Font License 1.1, testo in `LICENSE-barlow-condensed.txt` |
| Oath Block, ricavato da Bowlby One di Vernon Adams (copyright 2011) | `web/fonts/oath-block.woff2` | SIL Open Font License 1.1, testo in `LICENSE-bowlby-one.txt` |
| Ultra | `web/fonts/` | Apache License 2.0, testo in `LICENSE-ultra.txt` |

Del programma MakeHuman sono stati usati solo i dati pubblicati come CC0, non il codice. I file dei caratteri vengono dai pacchetti npm `@fontsource` 5.3.1 e contengono solo le lettere latine: il taglio non è stato fatto qui. Cinque su sei sono, byte per byte, quelli dei pacchetti.

Il sesto, Oath Block, è Bowlby One con un altro nome. La sua licenza riserva «Bowlby», «Bowlby One» e «Bowlby One SC» alla versione originale, e un file con le sole lettere latine è una versione modificata: il disegno si può usare, il nome no. `tools/rename_font.py` cambia solo i quattro posti in cui il
file dice come si chiama; la nota dell'autore, il disegno e le misure delle lettere restano uguali, e le stesse scritte fatte con i due file nel motore di Chrome e in quello di Safari non cambiano di un punto. Anton e Barlow Condensed non riservano nessun nome. La licenza di Ultra permette di usare il nome solo per dire da
dove viene il lavoro, ed è quello che facciamo: il file è quello del pacchetto, non è stato cambiato. Oath Block non è tra i caratteri di Google né tra quelli di `@fontsource`; esistono però caratteri a pagamento con «Oath» nel nome, e uno si chiama solo «Oath».

Il resto di `web/assets/` è fatto in questo progetto: guantoni, calzoncini, stivaletti, rilievo dei muscoli (`relief.webp`, `relief_h.png`), manifesti e icone, con i programmi di `tools/`.

Anche le due immagini delle sale della Vetrina, `web/assets/halls/alba.webp` e `web/assets/halls/nottedoro.webp`, sono nostre: sono fotografie del gioco stesso, fatte il 24 dicembre 2026 con un nostro programma. Si vede la sala da una telecamera messa in alto dietro un angolo,
con due pugili del gioco e senza le scritte dei comandi. Il 28 dicembre i due file sono stati confrontati con le fotografie di partenza: cambiano in media di 3 punti su 255, cioè di quello che toglie il formato webp; dalle altre fotografie della stessa serie sono lontani tra 7 e 13 punti.
Mostrano i pugili com'erano prima della grafica nuova del 28 dicembre: vanno rifatte prima di accendere la Vetrina online, che oggi è spenta. Il programma che le ha fatte non è in questa cartella: quando sarà il momento, chiedi di rifarle.

Il server non è dentro il gioco. Quando gira su un computer per le prove usa `ws` (MIT, testo nel pacchetto). `android/gradlew` e il suo `gradle-wrapper.jar` sono di Gradle, Apache License 2.0: servono a costruire l'app e non ne fanno parte.

## Le librerie delle due app

I file dell'app dicono solo nome e versione: le librerie le scarica il programma che la costruisce, e qui non ci sono. Nella pagina del gioco si vedono solo dentro l'app che le ha.

| App | Libreria | Dove è scritta |
| --- | --- | --- |
| Android | `androidx.activity:activity-ktx 1.13.1`, `androidx.core:core-ktx 1.19.1`, `androidx.fragment:fragment 1.9.2`, `androidx.webkit:webkit 1.18.0` | `android/gradle/libs.versions.toml` |
| Android | `com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk 1.7.0`, `com.google.android.ump:user-messaging-platform 4.0.0`, `com.android.billingclient:billing 9.2.1`, `com.google.android.gms:play-services-auth-blockstore 16.4.0`, `com.google.android.play:review 2.0.2`, `com.google.firebase:firebase-analytics (firebase-bom 35.3.0)` | lo stesso file |
| iPhone | `firebase-ios-sdk 13.3.0`, `swift-package-manager-google-mobile-ads 13.13.0`, o più recenti | `ios/UltimoGong.xcodeproj/project.pbxproj` |

Ognuna può portarne con sé altre, come la libreria di base di Kotlin: l'elenco intero lo hanno solo le macchine di GitHub, quando costruiscono le app. D'ora in poi, ogni volta che le costruiscono, leggono anche che cosa dice di sé ogni libreria finita dentro: la licenza che dichiara, i testi e le note che
porta con sé e, su iPhone, che cosa dichiara sulla privacy. Lo scrivono negli avvisi della prova, che chiunque può leggere, e da lì `tools/app_licences.mjs` lo porta nella pagina del gioco: come si fa è nel [README](README.md#licenze). Una libreria che non dice niente resta «Licenza non dichiarata»:
nessuno la indovina. «Con aggiunte», accanto al nome di una licenza, vuol dire che il testo di quella libreria dice qualcosa in più: va letto, e il programma dice di quali si tratta.

## Da confermare prima di pubblicare

Quello che i file da soli non provano. Finché una riga resta qui, non dire che le licenze sono a posto.

1. **Le licenze delle librerie delle app.** Quelle dell'app per Android ci sono: il 29 dicembre le macchine di GitHub le hanno lette sui pacchetti che finiscono davvero nell'app, sono 123 librerie, ognuna dichiara la sua licenza, e la pagina del gioco le ha tutte, con i testi che chiedono di portare con sé. Quelle dell'app per iPhone mancano ancora: le legge il Mac di GitHub quando costruisce l'app, e finché non ha risposto la pagina ha solo il nome di quelle scritte nel progetto. Come si portano lì è nel [README](README.md#licenze).
   Il punto si chiude quando la pagina è scritta per tutte e due le app e a nessuna libreria manca la licenza o il testo che quella licenza chiede di portare con sé; di quelle già compilate, qui sotto, una persona deve anche aver letto che cosa dice chi le ha fatte. `tests/licences.test.mjs` diventa rosso se si chiude prima, e anche se resta aperto dopo. Il testo va nella pagina perché in `android/app/build.gradle.kts` la riga `packaging` lo toglie dall'app.
   Per Android 28 librerie di Google non hanno una licenza libera ma un accordo tra Google e chi pubblica l'app, cioè tu. Gli accordi sono due, **LEGGILI**: «Android Software Development Kit License», `https://developer.android.com/studio/terms.html`, per 26 librerie (annunci, consenso, acquisti, statistiche e servizi di Google), e
   «Play Core Software Development Kit Terms of Service», `https://developer.android.com/guide/playcore/license`, per le 2 che chiedono un voto a chi gioca. Un pacchetto per iPhone può anche dichiarare una licenza libera e avere dentro
   una libreria di Google già compilata, con altre condizioni: il programma dice quali pacchetti sono fatti così. Nell'app costruita il 28 dicembre erano quattro, e per due è proprio così: i pacchetti degli annunci e del consenso dichiarano Apache 2.0, ma nella scheda della libreria che c'è dentro
   Google scrive solo «Copyright Google LLC».
2. **Le fotografie della pelle.** Sono di persone vere. Che siano CC0 lo dicono il pacchetto usato e il programma MakeHuman; la pagina originale da qui non si apre: **CONTROLLA** su `www.makehumancommunity.org`, alla voce sulla licenza. CC0 riguarda il diritto d'autore: del consenso di chi è stato fotografato non abbiamo trovato niente di scritto. Neanche la copia esatta
   dei dati del corpo è annotata: `tools/mh.py` dice solo da dove prenderli.
3. **Il nome Oath of the Ring.** Nessuno ha ancora cercato nei registri dei marchi (EUIPO, UIBM).
4. **Il progetto è pubblico e la sua licenza è Apache 2.0**: chiunque può copiare gioco, disegni e suoni, anche per venderli. Se non è quello che vuoi, va deciso prima di pubblicare le app.
5. **Di chi è il gioco.** Il progetto è una copia pubblica di una raccolta di un altro autore, e il file `LICENSE` porta il nome di quell'autore. Da nessuna parte c'è scritto di chi sono i diritti del gioco: va scritto prima di pubblicarlo, insieme al punto qui sopra, e conviene farlo vedere all'avvocato. Se lo vuoi privato, a quanto scrive GitHub una copia pubblica resta
   pubblica e serve un progetto nuovo: letto negli estratti di una ricerca, **CONTROLLA** su `docs.github.com/en/pull-requests/reference/forks`.
