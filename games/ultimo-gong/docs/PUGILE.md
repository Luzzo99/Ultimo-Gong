# Crea il tuo pugile (progetto 2.0, fase 6)

Da **Personalizzazione pugile**, il pulsante **Crea il tuo pugile** apre l'editor. Il pugile in 3D cambia mentre si muovono
i cursori e si gira con un dito.

## Che cosa si cambia

| Scheda | Scelte |
| --- | --- |
| Corpo | altezza (165–195 cm), peso, muscolatura, corporatura, vita, collo, lunghezza di braccia e gambe |
| Volto | larghezza testa, mascella, mento, zigomi, naso (larghezza, lunghezza, gobba), sopracciglia, bocca, labbra, orecchie, colore degli occhi |
| Capelli | 8 tagli e 9 colori |
| Barba | 6 barbe |
| Pelle | 10 carnagioni |

Si parte da uno dei quattro volti. **Torna com'era** riporta quel volto com'è. Se si esce senza salvare, il gioco chiede.

## Che effetto ha sul gioco

- Il pugile salvato è quello che va sul ring, in palestra, in carriera, sul manifesto e nel menu.
- Altezza e peso cambiano la **categoria** e le misure mostrate (cm, kg, allungo).
- Le statistiche non cambiano: un pugile più alto o più pesante non è più forte. Con 1425 incontri simulati per altezza,
  da 165 a 195 cm, le vittorie vanno dal 47 al 50 % senza un verso.
- Nella palestra il compagno di sparring non ha mai il volto da cui sei partito.

## Dove non arriva

- Nella **sfida a un amico** con un messaggio viaggia solo il volto di partenza, non le modifiche. Lo stesso nel
  prototipo a due telefoni, ancora spento.
- Il ritratto del tuo pugile è disegnato sul telefono e resta lì. Su un altro apparecchio si rifà da solo.
- Il peso si muove più in alto che in basso (a 180 cm circa da 69 a 102 kg): i volti di partenza sono già asciutti.

## Come è fatto

| File | Cosa fa |
| --- | --- |
| `tools/build_maker.py` | dai dati CC0 di MakeHuman calcola quanto ogni cursore sposta la pelle, le articolazioni, gli occhi, i calzoncini e le scarpe |
| `web/assets/maker.js` | il risultato (circa 600 KB), caricato solo quando serve |
| `web/src/maker-rules.js` | le scelte possibili e come si salvano; non dipende dalla grafica |
| `web/src/maker.js` | compone il corpo e lo registra tra quelli del gioco |
| `web/src/studio.js` | la schermata |
| `web/src/portrait.js`, `web/src/own-face.js` | il ritratto |

Il salvataggio ha un campo nuovo, `made`, presente solo se si cambia qualcosa: i salvataggi di prima restano uguali.
Per ricreare `web/assets/maker.js`:

```sh
MAKEHUMAN_DATA=<cartella data di MakeHuman> python3 tools/build_maker.py
node tools/make_sw.mjs
```

## Provato

- `tests/maker.test.mjs` e il resto delle prove automatiche.
- In Chrome, in verticale, in orizzontale, su tablet e su uno schermo piccolo (320×568).
- Nel motore di Safari, fino al combattimento (non su un iPhone vero).
- Aggiornamento dalla versione online e uso dell'editor senza rete.
- Gli stessi incontri di prima finiscono allo stesso modo.
