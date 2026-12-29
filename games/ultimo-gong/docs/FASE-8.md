# OATH OF THE RING 2.0 – Fase 8: da sconosciuto a leggenda

![Il menu di chi aveva già finito, l'ultimo incontro, la pagina finale, i capitoli, una stagione](img/fase8-leggenda.jpg)

La carriera non finisce più con il campione dei campioni. Dopo ci sono nove incontri, quattordici pugili nuovi, mosse nuove da
scegliere, un libro con tutti i numeri e le stagioni. Le carriere già iniziate restano valide: chi aveva finito trova l'ultimo
atto aperto, non perde niente, e Ada glielo dice una volta sola.

## Che cosa era stato chiesto e che cosa c'è adesso

| Richiesta | Risultato |
| --- | --- |
| Carriera più lunga | Da 62 a 83 incontri, senza contare le sfide speciali: 9 nell'ultimo atto, 10 sfidanti facoltativi e i 2 dell'[ultimo torneo](#lultimo-torneo) |
| Da sconosciuto a leggenda | Nove capitoli, ognuno con la sua condizione, e una storia con un finale |
| Più lottatori | 62 pugili invece di 48, di 42 paesi. Quattro sono Leggende |
| Statistiche, record, vittorie, sconfitte e KO | «Il tuo libro»: sedici numeri, il KO più veloce, la vittoria più grande, gli ultimi dieci incontri |
| Posto in classifica | Quello di adesso e il migliore di sempre |
| Qualcosa da fare dopo la fine | Le stagioni: sei incontri e una finale, senza scadenza |
| Mosse nuove | 11 mosse speciali e 4 finali in più, e la scelta di quale risponde a ogni occasione |

## L'atto della leggenda

Si apre dopo il campione dei campioni, nella pagina **Mondo** del giro del mondo. Ogni incontro apre quello dopo: cinque campioni
che rivogliono la cintura, e tra una difesa e l'altra le Leggende, a casa loro.

| Tappa | Dove | Contro | Che incontro è | Riprese | Borsa |
| --- | --- | --- | --- | --- | --- |
| Il cigno di carta | Parigi | Origami | Difesa | 5 | 12.000 pt |
| Il primo rintocco | Buenos Aires | Campana | Leggenda | 5 | 13.000 pt |
| Una notte in affitto | Marrakech | Falco | Difesa | 5 | 14.000 pt |
| Quattro ore di sole | Nuuk | Baleniere | Leggenda | 5 | 15.000 pt |
| Fuori misura | Genova | Vulcano | Difesa | 5 | 16.000 pt |
| Filo di vetro | Calcutta | Aquilone | Leggenda | 5 | 17.000 pt |
| Ricorso in tre copie | Zurigo | Il Notaio | Difesa | 5 | 18.000 pt |
| Mezzogiorno | Dakar | Eclissi | Difesa | 5 | 19.000 pt |
| L'ultimo gong | Porto Cenere, il vecchio Arsenale | Il Ritratto | La cintura «Leggenda» | 7 | 30.000 pt |

La storia va avanti con i testi delle tappe, le frasi di Ada e i titoli dei giornali nella striscia del menu. Sul muro della
palestra c'è una foto di cui Ada non parla: ogni Leggenda ne racconta un pezzo, e l'ultimo avversario è l'uomo della foto. La
vittoria dà la cintura «Leggenda», i calzoncini «Vecchia foto» e una pagina finale sua, con Ada e il pugile all'angolo in 3D. La
cintura si vede in Classifiche ma non dà punti.

### Quanto è difficile

`AT=11.5 node tests/ladder.mjs 200`: incontri vinti su 200 da quattro giocatori simulati, a carriera piena: con l'allenamento e
l'attrezzatura che si hanno di solito a quel punto, **senza mosse speciali**.

| Tappa | Chi pesta a caso | Principiante | Medio | Esperto |
| --- | --- | --- | --- | --- |
| *Campione dei campioni, per confronto* | 0% | 0% | 51% | 100% |
| Origami | 14% | 22% | 87% | 100% |
| Campana | 0% | 1% | 74% | 100% |
| Falco | 13% | 20% | 86% | 100% |
| Baleniere | 0% | 1% | 69% | 100% |
| Vulcano | 5% | 3% | 79% | 100% |
| Aquilone | 0% | 7% | 66% | 100% |
| Il Notaio | 5% | 7% | 76% | 100% |
| Eclissi | 1% | 2% | 71% | 100% |
| Il Ritratto | 0% | 1% | 54% | 100% |

Il margine è di circa 3 punti in più o in meno. Nessuno dei nove è più difficile del campione dei campioni, che c'era già: chi è
arrivato fin lì può finire.

### Comprare non serve

Gli stessi incontri, il giocatore medio, con le mosse che ha a quel punto: nessuna, tutte quelle che insegna la carriera, tutte
quelle da maestro comprate dal primo giorno.

| Tappa | Senza mosse | Insegnate dalla carriera | Comprate |
| --- | --- | --- | --- |
| Campana | 74% | 94% | 96% |
| Baleniere | 69% | 92% | 92% |
| Aquilone | 66% | 91% | 87% |
| Eclissi | 71% | 95% | 91% |
| Il Ritratto | 54% | 91% | 86% |

Le mosse aiutano molto, quelle comprate non aiutano di più. Chi non spende arriva alla fine con le stesse possibilità.

### Le tappe di prima

L'atto nuovo non le ha toccate: giocate 60 volte ciascuna con gli stessi semi dalla versione di prima e da questa, le 21 tappe
obbligatorie del giro del mondo davano le stesse percentuali in ogni casella.

Dopo è cambiata una regola, per tutti gli avversari guidati dal gioco: i colpi al corpo non gli tolgono più l'ultimo 15% del fiato.
Senza fiato si copriva e basta, e chi colpiva solo lì vinceva anche l'ultimo incontro (vedi [FIGHTFLOW](FIGHTFLOW.md#provato)).
Per questo i 486 incontri di controllo non sono più identici colpo per colpo a quelli di prima: ne vince 293 invece di 292.
Le tabelle di questa pagina sono rifatte con la regola nuova; le 150 stagioni simulate più sotto sono di prima.

## L'ultimo torneo

L'ultima divisione, i Campioni, era la sola senza un torneo. Adesso c'è il **Torneo del Secondo Giro**, a Vienna: si apre con il titolo
mondiale, e può iscriversi solo chi ha già perso con te. Semifinale contro Bolero, finale contro Nessuno, la stessa sera e con la vita che
resta, come negli altri sette. Si trova nella pagina **Tornei**, nella pagina **Mondo** e negli obiettivi della divisione.

**Non serve per andare avanti**: i 42 incontri necessari per arrivare all'ultimo sono quelli di prima. Né le cinque categorie né l'atto della
leggenda lo aspettano.

| La prima vittoria | Quanto dà |
| --- | --- |
| Monete | 11.000: 1.650 la semifinale, 9.350 la finale; il 15% in più a ogni KO |
| Gemme e palestra | 5 gemme e una seduta, come ogni torneo |
| Mossa | Portone, la stessa che si impara a Shanghai. Quella però è una sfida facoltativa: chi l'ha saltata la impara qui |
| Divisione | L'obiettivo «Vinci il torneo»: 2.000 Monete e 10 gemme |
| Classifica | Quanto ogni altro torneo. Chi arriva qui però è già il primo |

### Quanto è difficile

`node tests/ladder.mjs 200`: incontri vinti su 200, ognuno al livello della sua tappa, con l'allenamento e l'attrezzatura che si hanno di solito a
quel punto, **senza mosse speciali**. Il margine è di circa 7 punti in più o in meno.

| Tappa | Livello | Chi pesta a caso | Principiante | Medio | Esperto |
| --- | --- | --- | --- | --- | --- |
| *Coppa dei Due Oceani, il torneo di prima* | 9 | 1% | 6% | 92% | 100% |
| *Titolo mondiale* | 10,4 | 0% | 1% | 66% | 100% |
| *Titolo dei leggeri* | 10,6 | 1% | 4% | 57% | 100% |
| **Torneo del Secondo Giro** | 10,7 | 0% | 0% | 46% | 100% |
| *Titolo dei welter* | 10,8 | 0% | 3% | 52% | 100% |
| *Titolo dei medi* | 11 | 0% | 0% | 50% | 100% |
| *Titolo dei mediomassimi* | 11,2 | 1% | 3% | 50% | 100% |
| *Campione dei campioni* | 11,5 | 0% | 0% | 51% | 100% |

La semifinale il giocatore medio la vince sempre: quello che pesa è arrivare in finale già stanchi. Con le mosse che insegna la carriera vince il
torneo 88 volte su 100, tra le 83 dei leggeri e le 90 dei welter. Con le stesse mosse ma senza attrezzatura lo vince 68 volte, quante il titolo
mondiale. Una serata intera dura poco meno di quattro minuti di ring. Una seconda misura, rifatta da capo con altri incontri, ha dato 44 senza
mosse speciali e 82 con: dentro il margine.

### Giocato fino in fondo

Un giocatore automatico lo ha giocato nel browser tre volte, per intero, toccando lo schermo con un dito solo. Ogni volta, tra la semifinale e la
finale, il gioco è stato chiuso e riaperto: ha ripreso dalla finale, con la vita giusta. La terza volta lo schermo era il più piccolo, 320x568, e in
finale lo ha riportato il pulsante rosso della carriera.

| Il suo pugile | Semifinale | Finale |
| --- | --- | --- |
| 6 su 10 in ogni qualità, senza attrezzatura | Vinta per KO | Persa per KO tecnico |
| 9 o 10 su 10, con i pezzi vinti in carriera | Vinta per KO tecnico | Vinta per KO, con il 16% di vita |
| Lo stesso, sullo schermo più piccolo | Vinta per KO | Vinta per KO, con il 9% di vita |

A ogni vittoria sono arrivati, una volta sola, Monete, gemme, seduta, Portone e l'obiettivo della divisione. **Una persona non l'ha ancora provato.**

### Perché la semifinale vale poco

Negli altri sette la semifinale vale il 40% della borsa, anche per chi poi perde la finale. Lì va bene: quasi tutti servono per andare avanti, e
quei soldi aiutano chi è fermo. Qui no. Vincere la semifinale e arrendersi in finale, ogni sera, avrebbe reso al giocatore medio senza mosse speciali
3.650 Monete al minuto; rifare il titolo mondiale, l'incontro già vinto che gli rende di più, ne rende 1.970. Con il 15% la semifinale ne rende
1.370, e il resto va a chi vince. Con le mosse della carriera è lo stesso: 4.960 prima, 1.860 adesso, contro i 3.410 dell'ultimo incontro
rifatto. È l'unica regola diversa: `semi` in `web/src/world.js`.

### Chi aveva già vinto tutto

Trova un torneo in più, aperto, e non perde niente: posto in classifica, cinture e premi già presi restano suoi. La pagina dei Campioni dice 15 su
16 finché non lo vince, e la mappa dice che resta un torneo.

L'obiettivo di quella divisione era vincere una stagione. Il premio si prende una volta sola. Chi lo aveva già preso legge «Già preso»; chi aveva
vinto una stagione e non lo aveva ancora ritirato lo riceve lo stesso (`season.owed` nel salvataggio). Le stagioni restano come prima, con il loro
traguardo.

Il gioco che è online adesso non conosce questa tappa. Apre lo stesso un salvataggio che la contiene, e tornando qui la vittoria, il premio e il
torneo lasciato a metà ci sono ancora.

## I pugili nuovi

Dieci sfidanti, ognuno con la sua città. Non servono per andare avanti, e chi ha già vinto tutto li trova come incontri nuovi. Le
schede e le storie sono in [FASE-5](FASE-5.md).

| Zona | Pugile | Città | Principiante | Medio |
| --- | --- | --- | --- | --- |
| Europa | Marionetta | Praga | 54% | 96% |
| Messico | Talpa | Puebla | 63% | 100% |
| Messico | L'Ancora | Veracruz | 38% | 100% |
| Stati Uniti | Murale | Atlanta | 51% | 100% |
| Stati Uniti | Spazzaneve | Minneapolis | 43% | 100% |
| Medio Oriente | Gambetto | Erevan | 46% | 98% |
| Medio Oriente | Nodo | Isfahan | 58% | 98% |
| Asia | Arciere | Ulan Bator | 50% | 98% |
| Resto del mondo | Sarto | Dakar | 45% | 99% |
| Resto del mondo | Domino | San Juan | 43% | 99% |

Incontri vinti su 100, al livello della tappa. L'esperto li vince tutti.

Le quattro Leggende si incontrano solo nell'ultimo atto. Dopo averle battute tornano nelle finali delle stagioni e nel combattimento
rapido.

| Leggenda | Da dove viene | Categoria | Come combatte | Record |
| --- | --- | --- | --- | --- |
| Campana | Buenos Aires | massimi leggeri | picchiatore: parte con il gong, sempre con la stessa pausa | 63-3 |
| Baleniere | Nuuk | massimi | incassatore: li prende tutti e resta in piedi | 55-4 |
| Aquilone | Calcutta | leggeri | velocista | 58-2 |
| Il Ritratto | Montevideo | mediomassimi | completo: l'uomo della foto | 71-0 |

Tre tappe hanno una sala tutta loro: la miniera di Katowice, il casinò di Las Vegas e l'Arsenale dell'ultimo incontro. Le misure
sono in [GRAFICA](GRAFICA.md).

## Le mosse nuove

| Mosse | Quante | Come si imparano |
| --- | --- | --- |
| Seconda risposta per ogni occasione | 6: Forbice, Rimbalzo, Chiavistello, Banderuola, Chiodi, Zavorra | Lungo la carriera |
| Mosse speciali da maestro | 5: Maroso, Baionetta, Maglio, Portone, Girandola | Vincendo una tappa precisa e facoltativa o un torneo, oppure nella Vetrina |
| Mosse finali | 4: Altalena, Fondale e, da maestro, Faro e Uragano | Due con un titolo, due con una sfida, oppure nella Vetrina |

In **Allenamento > Tecniche** si sceglie quale mossa risponde a ogni occasione; l'altra resta di riserva. Quelle da maestro
colpiscono più forte ma costano più grinta e lasciano scoperti più a lungo. Numeri e misure sono in
[FIGHTFLOW](FIGHTFLOW.md#mosse-da-maestro).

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

- Sei pugili già battuti, tirati a sorte, e in finale uno che ha portato una cintura o una Leggenda. Nessuno due volte, e nessuno
  della stagione prima.
- Tornano al livello della carriera: un po' sotto nel primo incontro, alla pari in finale.
- Uno dei sei ha una delle sette regole speciali.
- 500 pt a incontro, 2.000 la finale, 100 a chi perde. Niente iscrizione e niente calendario. Chi perde riprova.
- Ogni stagione vinta lascia un distintivo nel libro, con il bordo d'oro se è senza sconfitte.

In 150 stagioni simulate il giocatore medio vince quasi sempre i primi sei incontri (98-100%) e 73 finali su 100. Le regole più dure
sono i colpi contati (77%) e i tre di fila (86%); queste due sono uscite solo 22 e 29 volte, quindi il numero è indicativo.

## La borsa

I premi della carriera erano scritti con il segno €. Adesso sono **punti borsa** (`1.200 pt`), dappertutto. L'euro resta solo
sui prezzi veri della Vetrina. Le quantità sono le stesse.

## Salvataggi

Cinque campi nuovi, ripuliti all'apertura come gli altri: `book`, `season` e `act` per libro, stagioni e ultimo atto; `deck` e `told`
per la mossa scelta e per l'avviso «Tecniche nuove», che si vede una volta. La versione del salvataggio è sempre la 2: nessuna
conversione.

Un gioco vecchio (una pagina rimasta aperta, un telefono non ancora aggiornato) apre ancora un salvataggio nuovo, ma al primo
salvataggio butta via quello che non conosce: le vittorie del nuovo atto e contro i pugili nuovi, i loro premi e la crescita,
la mossa finale scelta se è nuova, le risposte scelte, il libro, le stagioni. Restano borsa, record, allenamento e tutto il resto.
Per questo il gioco nuovo tiene accanto una seconda copia, `ultimo-gong-more`, che il vecchio non tocca. Quando la stessa carriera
torna senza libro, quello che manca rientra da lì e quello che il vecchio ha aggiunto resta (`whole()` in `web/src/career.js`),
anche se il salvataggio arriva dalla copia in rete. La copia è sul telefono dove si è giocato con la versione nuova.

Due pagine dello stesso browser aperte sulla stessa carriera (basta toccare due volte il collegamento al gioco) non si coprono più. Quella
rimasta indietro se ne accorge quando torna davanti, a ogni tocco e prima di scrivere: riprende dalla carriera andata avanti, torna alla
pagina principale e lo dice con una frase. Un incontro in corso non si interrompe, e il risultato va nella carriera più avanti; se di là
quello stesso incontro è già stato ripreso, finito o lasciato, qui si chiude e non conta niente. Più avanti è chi ha più incontri, poi chi ha
più esperienza, poi chi ha salvato più volte (`farther()` e `follow()` in `web/src/career.js`). Le copie adesso sono tre: `ultimo-gong`,
`ultimo-gong-3` (la seconda, che prima si chiamava `ultimo-gong-more`) e `ultimo-gong-last`, che serve quando la pagina rimasta aperta è di un
gioco vecchio, perché quello scrive sulle altre. Una carriera nuova, cominciata apposta, resta un'altra cosa: vince quella.

Se un giorno nessuna delle copie si può leggere, la più lunga viene messa da parte una volta sola, intera, con il nome
`ultimo-gong-broken`, prima che la carriera nuova ci scriva sopra; il titolo lo dice con una frase. Il gioco non la rilegge mai: serve a
chi volesse recuperarla a mano, da un computer. Una copia rovinata accanto a una buona non cambia niente: si riparte da quella buona.

L'ordine della lista `ACT` è l'ordine degli incontri. Dopo la pubblicazione non va più inserito niente in mezzo: chi fosse già
oltre quella riga tornerebbe indietro.

## Dove sta il codice

| File | Che cosa contiene |
| --- | --- |
| `web/src/world.js` | Le nove tappe (`ACT`), la catena, `actOf()`, che cosa viene dopo (`ahead()`) |
| `web/src/challengers.js` | I quattordici pugili nuovi |
| `web/src/halls.js` | Le tre sale di una tappa sola |
| `web/src/specials.js` | Le mosse, quando si imparano, quale risponde |
| `web/src/life.js` | I capitoli e il libro |
| `web/src/season.js` | Le stagioni: estrazione, livelli, pulizia |
| `web/src/career.js` | `settleSeason()`, `newSeason()`, i campi salvati |
| `web/src/pages.js` | Le pagine `life()` e `season()` |
| `web/src/text.js` | `T.life`, `T.season`, `T.legend`, `T.pt()` |
| `tests/life.test.mjs`, `tests/world.test.mjs`, `tests/lastcup.test.mjs` | Le prove |

## Prove

| Prova | Esito |
| --- | --- |
| `node --test tests/*.test.mjs` (59 file) | 807 prove, 0 fallite |
| Carriera finita con la versione pubblicata, riaperta con questa | Avviso, mappa, una difesa vinta: niente perso |
| Le tre Leggende e l'ultimo incontro | Vinti nel browser, il Ritratto fino alla pagina finale e ritorno nel menu |
| Carriera nuova, dal titolo al primo incontro vinto | Verticale e orizzontale, nessun errore |
| Tecniche, libro, stagione con il primo incontro, pagina Pugili, tre sfidanti sul ring | 390 × 844, 844 × 390 e 320 × 568, nessun errore |
| Pagina Carriera per ogni tappa della mappa | In orizzontale usciva dallo schermo con le scritte lunghe: corretta |

Tutto in Chromium, con dita simulate e un giocatore automatico che schiva meglio di una persona.

## Da sapere

- Il gioco intero passa da 12,9 a 14,6 MB. I corpi nuovi si scaricano al primo incontro con uno di loro.
- Con l'avversario alle corde o nell'angolo la mossa finale si guarda da dove c'è posto: più di lato, dall'altra parte, o da dietro
  chi colpisce. Prima la telecamera poteva finire dentro un braccio; adesso resta sempre a più di un metro dal centro dei due.
- Su uno schermo di 320 × 568 con la tacca, che nessun telefono in commercio ha, l'avviso di Ada copre ancora una parte di «Carriera».
  Sui telefoni piccoli veri adesso resta libera.
- I giocatori simulati servono a confrontare, non dicono quanto si diverte una persona: nessuno ha ancora giocato l'atto dall'inizio
  alla fine con le sue dita.
- Non ancora provato su un iPhone o un telefono Android vero. Nel motore di Safari, su Linux, solo una parte: titolo, menu e Stagioni.
