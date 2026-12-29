# Equipaggiamento (progetto 2.0, fase 7)

Aggiornato il 29 dicembre 2026. Si trova in **Negozio** e in **Personalizzazione pugile**.

## Sei categorie

| Categoria | Pezzi | Con un vantaggio | Quale vantaggio |
| --- | --- | --- | --- |
| Guantoni | 16 | 14 | Potenza, precisione, velocità; alcuni anche grinta, guardia o mascella |
| Calzoncini | 18 | 16 | Vita, fiato, recupero; uno anche grinta |
| Stivaletti | 14 | 12 | Velocità, schivata, equilibrio; alcuni anche fiato o mascella |
| Calzettoni | 9 | 0 | Solo da vedere |
| Fasce | 7 | 0 | Solo da vedere |
| Accessori: paradenti e bracciale | 7 + 7 | 0 | Solo da vedere |

In tutto 78, in quattro rarità: **Comune**, **Raro**, **Epico** e **Leggendario**. La scheda di un pezzo dice la rarità e che cosa cambia rispetto a quello
che porti. Tutto insieme non può superare un tetto, uguale per tutti: per esempio 7% di potenza, 6% di velocità, 20 punti di vita (`caps` in
`web/src/economy.js`). Contro un'altra persona non conta niente di tutto questo.

Le fasce si vedono sulle mani nude nel negozio e in personalizzazione; sul ring stanno sotto i guantoni.

## Come si hanno

- **Gratis**: 15 pezzi, almeno due per categoria. Sono già tuoi, anche nelle carriere iniziate prima. Nessuno si indossa da solo.
- **Con le Monete** della carriera: 34 pezzi, da 100 a 64.000. I più forti si aprono con le divisioni.
- **Con le gemme**: i nove pezzi dei tre completi più cari, da 170 a 1.280, invece delle Monete; e otto pezzi piccoli da 15 a 25, che si prendono solo così e
  cambiano solo l'aspetto.
- **Vincendo**, e in nessun altro modo: 21 pezzi. Cinque con 3, 5, 8, 10 e 12 vittorie, sei con le stelle della palestra, sette con le sfide speciali, tre con il
  titolo mondiale, il campione dei campioni e l'ultimo gong. Le vittorie già fatte contano.
- **Premium**: stanno nella Vetrina, che si accende con il server. Solo estetica. Calzettoni e bracciale premium sono
  nuovi (0,99 €, 5.000 Coins o 100 gemme; prezzi inventati, nessun pagamento collegato).

Monete e gemme si guadagnano giocando. Quando i negozi saranno accesi si potranno anche comprare con soldi veri: allora anche un pezzo che dà un vantaggio si
potrà avere pagando, sempre sotto lo stesso tetto. Oggi non si paga niente: [ECONOMIA.md](ECONOMIA.md). Nella Vetrina le statistiche le cambiano solo i **kit**
del documento «Oath of the Ring»: non sono equipaggiamento, e sono spenti insieme al resto.

## Marchi

Nomi e disegni sono originali. Nessun logo, modello o marchio di produttori veri.

## La sfida a un amico

Il messaggio porta anche calzettoni, fasce, paradenti e bracciale. Se non ne indossi, il codice ha la forma di prima e lo
legge anche una versione vecchia. Se li indossi, una versione vecchia dice di aggiornare.

## Nei file

- `web/src/career.js`: catalogo, sblocchi, salvataggio.
- `web/src/skin.js`: calzettoni e bracciale disegnati sulla pelle del pugile (nessun modello in più da scaricare).
- `web/src/wares.js`, `server/config.js`: pezzi premium e prezzi.
- `tests/equipment.test.mjs`: le prove.
