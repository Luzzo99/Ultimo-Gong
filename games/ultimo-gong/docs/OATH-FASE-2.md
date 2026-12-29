# OATH OF THE RING – Fase 2: statistiche, categorie e crescita

> Questo è il rapporto di quella fase com'era alla consegna: i pugili erano 48. Oggi sono 62, e la tabella delle categorie conta quelli di allora.

![Scheda del pugile nel tuo angolo, combinazione firma, palestra, risultato con esperienza](img/oath-fase2.jpg)

## Che cosa c'è adesso

- **Dieci statistiche da 0 a 100**, ognuna con un effetto nell'incontro.
- **Sei categorie**, da Rookie a Mythic, per i 48 pugili.
- **Crescita di ogni pugile**: il tuo e quelli che usi con «Combatti con lui», ciascuno per conto suo.
- **Una combinazione firma** per ognuno dei 48.

Gli avversari combattono con i loro numeri di prima: le statistiche e la crescita valgono per chi guidi tu.

## Le dieci statistiche

| Statistica | Che cosa fa |
| --- | --- |
| Potenza | I colpi fanno più male |
| Velocità | Colpi e schivate arrivano prima |
| Precisione | Il pugno corregge la mira fino a più tardi; colpi più puliti, che stordiscono di più |
| Tecnica | Ogni colpo costa meno fiato; le combinazioni rendono di più |
| Difesa | Passa meno danno attraverso i guantoni; la guardia regge di più |
| Schivata | La testa va più lontano; più margine per la schivata perfetta e la parata |
| Resistenza | Più fiato |
| Recupero | Il fiato torna più in fretta |
| Equilibrio | Meno sbilanciamento quando incassi o manchi |
| Incasso | Più salute e testa più dura |

Il tuo pugile parte da 40 in tutto. Le quattro qualità di prima (potenza, velocità, fiato, mascella) diventano
potenza, velocità, resistenza con recupero, incasso: **con gli stessi allenamenti fa esattamente quello che faceva
prima**.

## Categorie

| Categoria | Pugili | Nel tuo angolo parte da | Può arrivare a |
| --- | --- | --- | --- |
| Rookie | 4 | 45 | 80 |
| Amateur | 8 | 52 | 84 |
| Pro | 12 | 60 | 88 |
| Elite | 14 | 66 | 92 |
| Legend | 6 | 71 | 96 |
| Mythic | 4 | 75 | 100 |

Il valore è la media delle dieci. Nessuno parte oltre 75: il resto si conquista. La forma di ognuno (dove è forte e
dove no) viene da come combatte e dal suo stile, e ogni stile toglie quanto dà.

Sulla scheda di un avversario battuto due linguette mostrano i due casi: **Da avversario** (come lo hai affrontato)
e **Nel tuo angolo** (come parte quando lo usi, con il margine che ha davanti).

## Come si cresce

**Esperienza** a ogni incontro finito:

| Risultato | Base |
| --- | --- |
| Vittoria per KO | 125 |
| Vittoria ai punti | 100 |
| Pareggio | 70 |
| Sconfitta | 50 |

La base sale o scende secondo il valore dell'avversario (tra 0,4 e 2 volte), nell'incontro libero vale la metà e chi
getta la spugna non prende niente. Il primo livello chiede 200 punti, poi sempre un po' di più.

**Ogni livello porta 3 punti**, divisi secondo quello che fai di più sul ring (chi schiva molto migliora in
schivata). Al tuo pugile vanno solo sul mestiere: precisione, tecnica, difesa, schivata, equilibrio. Il fisico si
costruisce in palestra, come prima. I pugili del roster li ricevono su tutte e dieci. Dalla
[fase 3](OATH-FASE-3.md) si allenano anche loro.

**In palestra** gli esercizi danno in più: sacco → tecnica, pera veloce → precisione e schivata, riflessi → schivata, corda →
equilibrio, colpitori → tecnica e precisione, gambe → equilibrio e schivata, difesa → difesa. La palestra da sola
porta queste statistiche al massimo a 65.

## Quanto cambia la carriera

Misura con pugili simulati, a parità di allenamento, prima senza e poi con tutta la crescita di una carriera in cui si
è vinto ogni incontro e usata ogni seduta (cento incontri per casella):

| Titolo | Giocatore medio | Principiante |
| --- | --- | --- |
| Europa | 87% → 88% | 20% → 27% |
| Medio Oriente | 90% → 94% | 15% → 21% |
| Asia | 91% → 96% | 14% → 29% |
| Mondiale | 67% → 87% | 1% → 3% |
| Mondiale dei massimi | 49% → 64% | 0% → 0% |

La prima versione rendeva il finale quasi scontato (55% → 95%): ho ridotto i punti, rallentato la palestra, dimezzato
quasi tutti gli effetti nuovi e tenuto il fisico fuori dai livelli.

## Due cambiamenti che noterai

- **«Combatti con lui» con un pugile forte è più difficile di prima.** Prima valeva quanto da avversario; ora un Elite
  parte da 66 e un Mythic da 75, e cresce. Nel confronto simulato, Falco contro Falco passa dal 96% al 59% di
  vittorie; con i Rookie non cambia nulla.
- **Corretto un errore che c'era già**: usando un pugile con la guardia diversa dalla tua, i gesti seguivano la tua
  e non la sua.

## Salvataggi

La carriera passa al formato 2. Il vecchio salvataggio viene copiato una volta, com'è, nella chiave
`ultimo-gong-v1` del telefono, e non viene più toccato. Soldi, vittorie, attrezzatura e record restano.

## Dove sta nel codice

- `web/src/stats.js`: statistiche, categorie, combinazioni, esperienza.
- `web/src/sim.js`: gli effetti nel combattimento (senza statistiche nuove non cambia niente: 354 incontri
  simulati identici a prima).
- `web/src/career.js`: salvataggio e crescita.
- `tests/stats.test.mjs`: le prove della fase.

## Che cosa non è provato

- Niente su un iPhone vero: schermate provate in Chrome (verticale e orizzontale) e nel motore di Safari su Linux
  (scheda, palestra, incontro con esperienza, salvataggio), senza errori.
- Il bilanciamento è misurato con pugili simulati, non con persone.
- Gli effetti di precisione, tecnica, difesa, schivata ed equilibrio sono piccoli di proposito: se sul telefono non si
  sentono, si alzano.
