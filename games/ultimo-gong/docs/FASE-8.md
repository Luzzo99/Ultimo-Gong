# OATH OF THE RING 2.0 – Fase 8: da sconosciuto a leggenda

La carriera non finisce più con il campione dei campioni. Le carriere già iniziate restano valide: chi aveva finito trova
il nuovo atto aperto, non perde niente, e Ada glielo dice una volta sola.

## Che cosa c'è di nuovo

| Richiesta | Risultato |
| --- | --- |
| Carriera più lunga | L'atto della leggenda: cinque difese del titolo e l'ultimo gong, sei incontri uno dopo l'altro |
| Da sconosciuto a leggenda | Nove capitoli, ognuno con la sua condizione |
| Statistiche, record, vittorie, sconfitte e KO | «Il tuo libro»: sedici numeri, il KO più veloce, la vittoria più grande, gli ultimi dieci incontri |
| Posto in classifica | Quello di adesso e il migliore di sempre |
| Qualcosa da fare dopo la fine | Le stagioni: sei incontri e una finale, senza scadenza |

## L'atto della leggenda

Si apre dopo il campione dei campioni, nella pagina **Mondo** del giro del mondo. Ogni incontro apre quello dopo.

| Tappa | Dove | Contro | Riprese | Borsa |
| --- | --- | --- | --- | --- |
| Il cigno di carta | Parigi | Origami | 5 | 12.000 pt |
| Una notte in affitto | Marrakech | Falco | 5 | 13.000 pt |
| Fuori misura | Genova | Vulcano | 5 | 14.000 pt |
| Ricorso in tre copie | Zurigo | Il Notaio | 5 | 15.000 pt |
| Mezzogiorno | Dakar | Eclissi | 5 | 16.000 pt |
| L'ultimo gong | Porto Cenere | Nessuno (per ora) | 7 | 30.000 pt |

La storia va avanti con i testi delle tappe, le frasi di Ada e i titoli dei giornali nella striscia del menu: sul muro
della palestra c'è una foto di cui Ada non parla. L'ultima vittoria dà la cintura «Leggenda», i calzoncini «Vecchia foto»
e una pagina finale sua, con Ada e il pugile all'angolo in 3D. La cintura si vede in Classifiche ma non dà punti.

**Per aggiungere le Leggende** basta una riga per ognuna in `web/src/world.js`, tra una difesa e l'altra: `act: 'leggenda'`,
`kind: 'legend'`, `foe`. L'ordine della lista è l'ordine degli incontri; icone, testi e mappa sono già pronti. Va fatto
prima di pubblicare: dopo, chi fosse già oltre quella riga tornerebbe indietro.

### Quanto sono difficili

`AT=11.5 node tests/ladder.mjs 200`: incontri vinti su 200 da quattro giocatori simulati, a carriera piena.

| Tappa | Chi pesta a caso | Principiante | Medio | Esperto |
| --- | --- | --- | --- | --- |
| Titolo mondiale | 1% | 1% | 78% | 100% |
| Campione dei campioni | 0% | 0% | 48% | 100% |
| Difesa 1, Origami | 12% | 22% | 87% | 100% |
| Difesa 2, Falco | 11% | 19% | 86% | 100% |
| Difesa 3, Vulcano | 6% | 3% | 78% | 100% |
| Difesa 4, Il Notaio | 6% | 7% | 76% | 100% |
| Difesa 5, Eclissi | 3% | 2% | 73% | 100% |
| L'ultimo gong, Nessuno | 1% | 1% | 78% | 100% |

Nessuno è più difficile del campione dei campioni. Le percentuali hanno un margine di circa 3 punti in più o in meno.

## I capitoli

Sconosciuto, Esordiente (prima vittoria), Promessa (circuito di Porto Vecchio), Campione (un titolo), Pluricampione
(quattro), Pretendente (sette), Campione del mondo, Campione dei campioni, Leggenda.

Non sono salvati: si leggono da quello che è stato vinto, quindi valgono anche per le carriere vecchie. Il capitolo si vede
nella pagina Carriera e, quando cambia, in una riga nella pagina del risultato.

## Il tuo libro

Da **Carriera**, **Il tuo libro**: Numeri, Incontri, Capitoli. Una carriera nata prima del libro mostra vittorie, sconfitte,
KO dati e cinture, e un trattino dove il dato non esisteva; una riga dice da quale incontro si è cominciato a contare. Un
abbandono è una sconfitta, non un KO subito.

## Le stagioni

Da **Carriera**, **Stagioni**, dopo il titolo mondiale.

- Sei pugili già battuti, tirati a sorte, e in finale uno che ha portato una cintura. Nessuno due volte, e nessuno della
  stagione prima.
- Tornano al livello della carriera: un po' sotto nel primo incontro, alla pari in finale.
- Uno dei sei ha una delle sette regole speciali.
- 500 pt a incontro, 2.000 la finale, 100 a chi perde. Niente iscrizione e niente calendario. Chi perde riprova.
- Ogni stagione vinta lascia un distintivo nel libro, con il bordo d'oro se è senza sconfitte.

Il giocatore medio vince quasi sempre i primi sei (98-100%), 76% la finale, 78% i tre di fila e 53% la regola dei colpi
contati, che è la più dura.

## La borsa

I premi della carriera erano scritti con il segno €. Adesso sono **punti borsa** (`1.200 pt`), dappertutto. L'euro resta solo
sui prezzi veri della Vetrina. Le quantità sono le stesse.

## Salvataggi

Tre campi nuovi, `book`, `season` e `act`, ripuliti all'apertura come gli altri. La versione del salvataggio è sempre la 2:
nessuna conversione. Un gioco vecchio apre ancora un salvataggio nuovo, ma perde quello che non conosce: le vittorie
del nuovo atto, il libro e le stagioni.

## Dove sta il codice

| File | Che cosa contiene |
| --- | --- |
| `web/src/world.js` | Le sei tappe (`ACT`), la catena, `actOf()` |
| `web/src/life.js` | I capitoli e il libro |
| `web/src/season.js` | Le stagioni: estrazione, livelli, pulizia |
| `web/src/career.js` | `settleSeason()`, `newSeason()`, i campi salvati |
| `web/src/pages.js` | Le pagine `life()` e `season()` |
| `web/src/text.js` | `T.life`, `T.season`, `T.legend`, `T.pt()` |
| `tests/life.test.mjs` | Le prove |
