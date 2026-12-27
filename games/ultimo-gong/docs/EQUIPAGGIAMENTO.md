# Equipaggiamento (progetto 2.0, fase 7)

Aggiornato il 25 dicembre 2026. Si trova in **Negozio** e in **Personalizzazione pugile**.

## Sei categorie

| Categoria | Pezzi della carriera | Nuova | Cambia le statistiche |
| --- | --- | --- | --- |
| Guantoni | 11 | no (2 gratuiti, prima 1) | sì, 9 pezzi, come prima |
| Calzoncini | 12 | no (2 gratuiti, prima 1) | sì, 10 pezzi, come prima |
| Stivaletti | 9 | no (2 gratuiti, prima 1) | sì, 7 pezzi, come prima |
| Calzettoni | 7 | sì | no |
| Fasce | 5 | sì | no |
| Accessori: paradenti e bracciale | 5 + 5 | sì | no |

Le fasce si vedono sulle mani nude nel negozio e in personalizzazione; sul ring stanno sotto i guantoni.

## Tre modi per averli

- **Gratuiti**: sono già tuoi, anche nelle carriere iniziate prima. Nessuno si indossa da solo.
- **Dalla carriera**: si comprano con i punti borsa della carriera (`pt`, non sono soldi veri) oppure si vincono con stelle,
  sfide e, per i pezzi nuovi, con 3, 5, 8, 10 e 12 vittorie. Le vittorie già fatte contano.
- **Premium**: stanno nella Vetrina, che si accende con il server. Solo estetica. Calzettoni e bracciale premium sono
  nuovi (0,99 €, 5.000 Coins o 100 gemme; prezzi inventati, nessun pagamento collegato).

Gli unici oggetti a pagamento che cambiano le statistiche restano i **kit** del documento «Oath of the Ring»: non sono
equipaggiamento e sono spenti insieme alla Vetrina.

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
